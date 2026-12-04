import fs from "fs";
import path from "path";
import { checkEnvLeak } from "../tools/git.js";
import { fileExists, readFile } from "./filesystem.js";

export interface SecretFinding {
  id: string;
  file: string;
  relativePath: string;
  line: number;
  keyName: string;
  secretType: string;
  maskedPreview: string;
  severity: "critical" | "warning";
  fixable: boolean;
}

export interface SecurityAuditResult {
  safeToDeploy: boolean;
  exposedSecrets: SecretFinding[];
  trackedEnvFiles: string[];
  gitignoreMissingEnv: boolean;
  clientExposureWarnings: string[];
  summary: string;
  aiWarningPrompt?: string;
}

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  "out",
  ".vercel",
  ".netlify",
  ".wrangler",
  "coverage"
]);

const IGNORED_FILES = new Set([
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "bun.lockb",
  ".env",
  ".env.local",
  ".env.production",
  ".env.development",
  ".env.test",
  ".env.example"
]);

const SCANNABLE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".html",
  ".py",
  ".go",
  ".yml",
  ".yaml",
  ".toml"
]);

const PLACEHOLDER_RE = /^(your[_-]|example|placeholder|changeme|replace|dummy|test[_-]|mock|xxx+|\*+|<[^>]+>|\$\{)/i;

interface TokenPattern {
  type: string;
  defaultKey: string;
  regex: RegExp;
}

const TOKEN_PATTERNS: TokenPattern[] = [
  { type: "OpenAI API Key", defaultKey: "OPENAI_API_KEY", regex: /\b(sk-(?:proj-)?[a-zA-Z0-9_-]{20,})\b/g },
  { type: "Anthropic API Key", defaultKey: "ANTHROPIC_API_KEY", regex: /\b(sk-ant-[a-zA-Z0-9_-]{20,})\b/g },
  { type: "GitHub Token", defaultKey: "GITHUB_TOKEN", regex: /\b((?:ghp|gho|ghu|ghs)_[a-zA-Z0-9]{20,}|github_pat_[a-zA-Z0-9_]{20,})\b/g },
  { type: "Google / Gemini API Key", defaultKey: "GEMINI_API_KEY", regex: /\b(AIza[0-9A-Za-z_-]{35})\b/g },
  { type: "Stripe Live Secret Key", defaultKey: "STRIPE_SECRET_KEY", regex: /\b([rs]k_live_[0-9a-zA-Z]{16,})\b/g },
  { type: "AWS Access Key ID", defaultKey: "AWS_ACCESS_KEY_ID", regex: /\b(AKIA[0-9A-Z]{16})\b/g },
  { type: "Slack Token", defaultKey: "SLACK_TOKEN", regex: /\b(xox[baprs]-[0-9A-Za-z-]{10,})\b/g },
  { type: "Private Key Block", defaultKey: "PRIVATE_KEY", regex: /(-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/g }
];

const ASSIGNMENT_RE =
  /(?:export\s+(?:const|let|var)\s+)?([a-zA-Z_][a-zA-Z0-9_]*(?:API_KEY|APIKEY|SECRET_KEY|SECRET|ACCESS_TOKEN|AUTH_TOKEN|PRIVATE_KEY|PASSWORD|DATABASE_URL|GEMINI_API_KEY|OPENAI_API_KEY|STRIPE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY|VERCEL_TOKEN|CLOUDFLARE_API_TOKEN|NETLIFY_AUTH_TOKEN|RAILWAY_TOKEN|RENDER_API_KEY))\s*[:=]\s*(["'`])([^"'`\r\n]{10,})\2/gi;

export function maskSecretValue(secret: string): string {
  const clean = secret.trim();
  if (clean.length <= 8) return "****";
  return `${clean.slice(0, 4)}****${clean.slice(-4)}`;
}

function toScreamingSnake(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .toUpperCase()
    .replace(/^_+|_+$/g, "");
}

function isPlaceholder(val: string): boolean {
  const trimmed = val.trim();
  if (PLACEHOLDER_RE.test(trimmed)) return true;
  if (trimmed.includes("process.env.") || trimmed.includes("import.meta.env.")) return true;
  if (trimmed.startsWith("http://localhost") || trimmed.startsWith("https://example")) return true;
  return false;
}

async function collectFiles(dir: string): Promise<string[]> {
  const results: string[] = [];

  async function walk(current: string) {
    let entries: fs.Dirent[];
    try {
      entries = await fs.promises.readdir(current, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (!IGNORED_DIRS.has(entry.name)) {
          await walk(path.join(current, entry.name));
        }
      } else if (entry.isFile()) {
        if (IGNORED_FILES.has(entry.name)) continue;
        const ext = path.extname(entry.name).toLowerCase();
        if (SCANNABLE_EXTENSIONS.has(ext)) {
          results.push(path.join(current, entry.name));
        }
      }
    }
  }

  await walk(dir);
  return results;
}

export interface InternalSecretMatch extends SecretFinding {
  rawValue: string;
  rawLiteral?: string;
}

/**
 * Internal scanner returning raw values strictly for local auto-remediation (NEVER return rawValue to AI!).
 */
export async function scanSourceCodeSecretsInternal(projectPath: string): Promise<InternalSecretMatch[]> {
  const files = await collectFiles(projectPath);
  const findings: InternalSecretMatch[] = [];
  let counter = 0;

  for (const filePath of files) {
    let content: string;
    try {
      const stat = await fs.promises.stat(filePath);
      if (stat.size > 1024 * 1024) continue; // Skip >1MB generated files
      content = await readFile(filePath);
    } catch {
      continue;
    }

    const lines = content.split("\n");
    const relPath = path.relative(projectPath, filePath);

    lines.forEach((lineText, idx) => {
      const lineNum = idx + 1;
      const trimmed = lineText.trim();
      if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;

      const matchedRanges = new Set<string>();

      // 1. Named assignment secrets (e.g. const OPENAI_API_KEY = "...")
      ASSIGNMENT_RE.lastIndex = 0;
      let assignMatch: RegExpExecArray | null;
      while ((assignMatch = ASSIGNMENT_RE.exec(lineText)) !== null) {
        const varName = assignMatch[1];
        const quote = assignMatch[2];
        const secretVal = assignMatch[3];
        if (isPlaceholder(secretVal)) continue;

        counter += 1;
        const keyName = toScreamingSnake(varName);
        matchedRanges.add(secretVal);
        findings.push({
          id: `sec_${counter}`,
          file: filePath,
          relativePath: relPath,
          line: lineNum,
          keyName,
          secretType: "Hardcoded Secret Assignment",
          maskedPreview: maskSecretValue(secretVal),
          severity: "critical",
          fixable: !filePath.endsWith(".json"),
          rawValue: secretVal,
          rawLiteral: `${quote}${secretVal}${quote}`
        });
      }

      // 2. Known token prefixes (OpenAI, GitHub, Gemini, Stripe, AWS, Slack, Private Keys)
      for (const pat of TOKEN_PATTERNS) {
        pat.regex.lastIndex = 0;
        let tokMatch: RegExpExecArray | null;
        while ((tokMatch = pat.regex.exec(lineText)) !== null) {
          const secretVal = tokMatch[1];
          if (matchedRanges.has(secretVal) || isPlaceholder(secretVal)) continue;

          counter += 1;
          const isPrivateBlock = pat.type === "Private Key Block";
          const quotedLiteral = [`"${secretVal}"`, `'${secretVal}'`, `\`${secretVal}\``].find((lit) =>
            lineText.includes(lit)
          );

          findings.push({
            id: `sec_${counter}`,
            file: filePath,
            relativePath: relPath,
            line: lineNum,
            keyName: pat.defaultKey,
            secretType: pat.type,
            maskedPreview: maskSecretValue(secretVal),
            severity: "critical",
            fixable: Boolean(quotedLiteral) && !isPrivateBlock && !filePath.endsWith(".json"),
            rawValue: secretVal,
            rawLiteral: quotedLiteral
          });
        }
      }
    });
  }

  return findings;
}

export async function checkGitignoreHasEnv(projectPath: string): Promise<boolean> {
  const gitignorePath = path.join(projectPath, ".gitignore");
  if (!(await fileExists(gitignorePath))) return false;
  const content = await readFile(gitignorePath);
  return /^\s*\.env\b/m.test(content);
}

async function scanClientBundleExposure(projectPath: string): Promise<string[]> {
  const warnings: string[] = [];
  for (const envFile of [".env", ".env.local", ".env.production"]) {
    const full = path.join(projectPath, envFile);
    if (!(await fileExists(full))) continue;
    const content = await readFile(full);
    for (const line of content.split("\n")) {
      const m = line.trim().match(/^([A-Z0-9_]+)=/);
      if (!m) continue;
      const key = m[1];
      if (
        (key.startsWith("VITE_") || key.startsWith("NEXT_PUBLIC_")) &&
        /(SECRET|PRIVATE_KEY|SERVICE_ROLE|ADMIN_TOKEN|PASSWORD)/i.test(key)
      ) {
        warnings.push(
          `${envFile}: '${key}' uses a public client prefix (${key.startsWith("VITE_") ? "VITE_" : "NEXT_PUBLIC_"}) and will be bundled publicly into browser JavaScript.`
        );
      }
    }
  }
  return warnings;
}

export async function runSecurityAudit(projectPath: string): Promise<SecurityAuditResult> {
  const [internalFindings, leakCheck, hasGitignoreEnv, clientExposureWarnings] = await Promise.all([
    scanSourceCodeSecretsInternal(projectPath),
    checkEnvLeak(projectPath),
    checkGitignoreHasEnv(projectPath),
    scanClientBundleExposure(projectPath)
  ]);

  const exposedSecrets: SecretFinding[] = internalFindings.map(({ rawValue: _r, rawLiteral: _l, ...pub }) => pub);
  const hasGit = await fileExists(path.join(projectPath, ".git"));
  const gitignoreMissingEnv = hasGit && !hasGitignoreEnv;

  const safeToDeploy =
    exposedSecrets.length === 0 &&
    !leakCheck.leakDetected;

  const summaryParts: string[] = [];
  if (exposedSecrets.length > 0) {
    summaryParts.push(`${exposedSecrets.length} hardcoded secret/API key(s) found in source code`);
  }
  if (leakCheck.leakDetected) {
    summaryParts.push(`${leakCheck.trackedFiles.length} tracked .env file(s) in Git`);
  }
  if (gitignoreMissingEnv) {
    summaryParts.push(`.gitignore does not exclude .env`);
  }
  if (clientExposureWarnings.length > 0) {
    summaryParts.push(`${clientExposureWarnings.length} client-bundle secret prefix warning(s)`);
  }

  const summary =
    summaryParts.length === 0
      ? "[OK] Security audit passed: 0 exposed API keys and 0 tracked .env files."
      : `[!] Security issues detected: ${summaryParts.join("; ")}.`;

  let aiWarningPrompt: string | undefined;
  if (!safeToDeploy || gitignoreMissingEnv || clientExposureWarnings.length > 0) {
    const issueLines = [
      ...exposedSecrets.map((s) => `- ${s.relativePath}:${s.line} (${s.secretType}, key '${s.keyName}', preview ${s.maskedPreview})`),
      ...leakCheck.trackedFiles.map((f) => `- Git-tracked env file: ${f}`),
      ...(gitignoreMissingEnv ? ["- .gitignore is missing '.env' rules"] : []),
      ...clientExposureWarnings.map((w) => `- ${w}`)
    ];
    aiWarningPrompt = [
      "[SECURITY WARNING] Potential secret/API key exposure detected before push/deploy:",
      ...issueLines,
      "",
      "Ask the user in chat: 'I found exposed API keys / unsafe .env configuration listed above. Should I move the hardcoded keys to .env, update .gitignore, untrack .env from Git, and fix the code before pushing and deploying?'",
      "If the user confirms, call 'fix_exposed_secrets' first, then proceed with push & deploy."
    ].join("\n");
  }

  return {
    safeToDeploy,
    exposedSecrets,
    trackedEnvFiles: leakCheck.trackedFiles,
    gitignoreMissingEnv,
    clientExposureWarnings,
    summary,
    aiWarningPrompt
  };
}
