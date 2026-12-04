import fs from "fs";
import path from "path";
import { execCli } from "../providers/helpers.js";
import { fileExists, readFile } from "../utils/filesystem.js";
import {
  checkGitignoreHasEnv,
  runSecurityAudit,
  scanSourceCodeSecretsInternal,
  type SecurityAuditResult
} from "../utils/secret-scanner.js";
import { createEnvExample } from "./env-vars.js";
import { checkEnvLeak } from "./git.js";

export interface FixExposedSecretsResult {
  success: boolean;
  movedToEnvKeys: string[];
  updatedFiles: string[];
  untrackedEnvFiles: string[];
  gitignoreUpdated: boolean;
  envExampleUpdated: boolean;
  manualReviewRequired: {
    relativePath: string;
    line: number;
    keyName: string;
    secretType: string;
    maskedPreview: string;
  }[];
  notes: string[];
  message: string;
}

function appendEnvEntries(envPath: string, entries: Map<string, string>): void {
  let existing = "";
  if (fs.existsSync(envPath)) {
    existing = fs.readFileSync(envPath, "utf-8");
  }

  const existingKeys = new Set<string>();
  for (const line of existing.split("\n")) {
    const m = line.trim().match(/^([a-zA-Z_][a-zA-Z0-9_]*)=/);
    if (m) existingKeys.add(m[1]);
  }

  const linesToAppend: string[] = [];
  for (const [key, val] of entries.entries()) {
    if (!existingKeys.has(key)) {
      const safeVal = /[\s#]/.test(val) ? `"${val.replace(/"/g, '\\"')}"` : val;
      linesToAppend.push(`${key}=${safeVal}`);
    }
  }

  if (linesToAppend.length > 0) {
    const prefix = existing.length > 0 && !existing.endsWith("\n") ? "\n" : "";
    fs.writeFileSync(envPath, `${existing}${prefix}${linesToAppend.join("\n")}\n`, "utf-8");
  }
}

export async function ensureSafeGitignore(projectPath: string): Promise<boolean> {
  const gitignorePath = path.join(projectPath, ".gitignore");
  const requiredRules = [".env", ".env.local", ".env.*.local", "!.env.example"];
  let content = (await fileExists(gitignorePath)) ? await readFile(gitignorePath) : "";

  const missing = requiredRules.filter((rule) => {
    const escaped = rule.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return !new RegExp(`^\\s*${escaped}\\s*$`, "m").test(content);
  });

  if (missing.length === 0) return false;

  const prefix = content.length > 0 && !content.endsWith("\n") ? "\n" : "";
  const block = `${prefix}\n# Environment secrets (added by Deploy MCP)\n${missing.join("\n")}\n`;
  fs.writeFileSync(gitignorePath, `${content}${block}`, "utf-8");
  return true;
}

export async function securityAudit(projectPath: string): Promise<SecurityAuditResult> {
  return runSecurityAudit(projectPath);
}

/**
 * Automatically moves hardcoded API keys/secrets from source files into .env,
 * replaces literals with process.env.<KEY>, updates .gitignore & .env.example,
 * and untracks any .env files from Git. Never exposes raw secret values in output.
 */
export async function fixExposedSecrets(projectPath: string): Promise<FixExposedSecretsResult> {
  const internalMatches = await scanSourceCodeSecretsInternal(projectPath);
  const envEntries = new Map<string, string>();
  const matchesByFile = new Map<string, typeof internalMatches>();
  const manualReviewRequired: FixExposedSecretsResult["manualReviewRequired"] = [];

  for (const match of internalMatches) {
    if (!match.fixable || !match.rawLiteral) {
      manualReviewRequired.push({
        relativePath: match.relativePath,
        line: match.line,
        keyName: match.keyName,
        secretType: match.secretType,
        maskedPreview: match.maskedPreview
      });
      continue;
    }

    if (!envEntries.has(match.keyName)) {
      envEntries.set(match.keyName, match.rawValue);
    }

    const arr = matchesByFile.get(match.file) || [];
    arr.push(match);
    matchesByFile.set(match.file, arr);
  }

  // 1. Write extracted secrets locally into .env (never logged/returned)
  const envPath = path.join(projectPath, ".env");
  if (envEntries.size > 0) {
    appendEnvEntries(envPath, envEntries);
  }

  // 2. Replace hardcoded literals in source code
  const updatedFiles: string[] = [];
  for (const [filePath, fileMatches] of matchesByFile.entries()) {
    let content = fs.readFileSync(filePath, "utf-8");
    const ext = path.extname(filePath).toLowerCase();
    let changed = false;

    for (const m of fileMatches) {
      if (!m.rawLiteral || !content.includes(m.rawLiteral)) continue;
      const replacement =
        ext === ".py"
          ? `os.environ.get("${m.keyName}", "")`
          : `process.env.${m.keyName}`;
      content = content.split(m.rawLiteral).join(replacement);
      changed = true;
    }

    if (changed) {
      fs.writeFileSync(filePath, content, "utf-8");
      updatedFiles.push(path.relative(projectPath, filePath));
    }
  }

  // 3. Harden .gitignore
  const hasEnvRule = await checkGitignoreHasEnv(projectPath);
  const gitignoreUpdated = !hasEnvRule ? await ensureSafeGitignore(projectPath) : false;

  // 4. Untrack any git-tracked .env files
  const leak = await checkEnvLeak(projectPath);
  const untrackedEnvFiles: string[] = [];
  if (leak.leakDetected) {
    for (const tracked of leak.trackedFiles) {
      const res = await execCli("git", ["rm", "--cached", tracked], projectPath, undefined, 15_000);
      if (res.code === 0) {
        untrackedEnvFiles.push(tracked);
      }
    }
  }

  // 5. Refresh .env.example (keys only, no values)
  let envExampleUpdated = false;
  if (envEntries.size > 0 || fs.existsSync(envPath)) {
    const ex = await createEnvExample(projectPath);
    envExampleUpdated = ex.success;
  }

  const notes: string[] = [];
  if (updatedFiles.length > 0) {
    notes.push(
      "Replaced hardcoded literals with process.env.<KEY>. Keep private API keys in server/API routes, and never expose secret keys in client browser bundles."
    );
  }
  if (untrackedEnvFiles.length > 0) {
    notes.push(
      `Untracked ${untrackedEnvFiles.join(", ")} from Git index. If already pushed to remote history, rotate those keys immediately.`
    );
  }

  return {
    success: manualReviewRequired.length === 0,
    movedToEnvKeys: Array.from(envEntries.keys()),
    updatedFiles,
    untrackedEnvFiles,
    gitignoreUpdated,
    envExampleUpdated,
    manualReviewRequired,
    notes,
    message: `[OK] Secured ${envEntries.size} key(s) into .env, updated ${updatedFiles.length} file(s), and hardened .gitignore.`
  };
}
