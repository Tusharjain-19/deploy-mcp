import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { fileExists, readJsonFile } from "../utils/filesystem.js";

export interface CommandOutput {
  code: number;
  stdout: string;
  stderr: string;
  combined: string;
}

function quoteWinArg(arg: string): string {
  if (/^[a-zA-Z0-9_./:=@-]+$/.test(arg)) return arg;
  return `"${arg.replace(/"/g, '\\"')}"`;
}

/**
 * Execute a CLI command with optional environment overrides (secrets stay in env, never in args).
 */
export function execCli(
  command: string,
  args: string[],
  cwd: string,
  extraEnv?: Record<string, string | undefined>,
  timeoutMs: number = 300_000
): Promise<CommandOutput> {
  return new Promise((resolve, reject) => {
    const mergedEnv: NodeJS.ProcessEnv = { ...process.env };
    if (extraEnv) {
      for (const [k, v] of Object.entries(extraEnv)) {
        if (v !== undefined && v !== "") {
          mergedEnv[k] = v;
        }
      }
    }

    const isWin = process.platform === "win32";
    const child = isWin
      ? spawn([command, ...args.map(quoteWinArg)].join(" "), [], {
          cwd,
          env: mergedEnv,
          shell: true,
          stdio: ["ignore", "pipe", "pipe"]
        })
      : spawn(command, args, {
          cwd,
          env: mergedEnv,
          shell: false,
          stdio: ["ignore", "pipe", "pipe"]
        });

    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
      reject(new Error(`Command '${command} ${args.join(" ")}' timed out after ${Math.round(timeoutMs / 1000)}s`));
    }, timeoutMs);

    child.stdout?.on("data", (d) => {
      stdout += d.toString();
    });

    child.stderr?.on("data", (d) => {
      stderr += d.toString();
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      if (!timedOut) reject(err);
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      if (timedOut) return;
      resolve({
        code: code ?? 1,
        stdout,
        stderr,
        combined: `${stdout}\n${stderr}`.trim()
      });
    });
  });
}

/**
 * Check if a CLI binary is available on PATH.
 */
export async function isCliAvailable(bin: string): Promise<boolean> {
  try {
    const checker = process.platform === "win32" ? "where" : "which";
    const res = await execCli(checker, [bin], process.cwd(), undefined, 5000);
    return res.code === 0;
  } catch {
    return false;
  }
}

/**
 * Run project build command if package.json defines a build script (or custom buildCommand is passed).
 */
export async function ensureProjectBuilt(
  projectPath: string,
  customBuildCommand?: string
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const pkgPath = path.join(projectPath, "package.json");
  if (!(await fileExists(pkgPath))) {
    return { ok: true, skipped: true };
  }

  const pkg = await readJsonFile(pkgPath);
  const buildCmd = customBuildCommand || (pkg.scripts?.build ? "npm run build" : "");
  if (!buildCmd) {
    return { ok: true, skipped: true };
  }

  const parts = buildCmd.trim().split(/\s+/);
  const cmd = parts[0];
  const args = parts.slice(1);

  const res = await execCli(cmd, args, projectPath, undefined, 240_000);
  if (res.code !== 0) {
    const tail = res.combined.split("\n").slice(-15).join("\n");
    return { ok: false, error: `Build failed (${buildCmd}):\n${tail}` };
  }

  return { ok: true };
}

/**
 * Resolve the static build output directory for static-capable hosts.
 */
export async function detectOutputDir(
  projectPath: string,
  explicitDir?: string
): Promise<string> {
  if (explicitDir) {
    const resolved = path.resolve(projectPath, explicitDir);
    if (fs.existsSync(resolved)) {
      return resolved;
    }
  }

  const candidates = [
    "dist",
    "build",
    "out",
    ".output/public",
    "_site",
    "public"
  ];

  for (const dir of candidates) {
    const full = path.join(projectPath, dir);
    if (fs.existsSync(full) && fs.statSync(full).isDirectory()) {
      return full;
    }
  }

  if (fs.existsSync(path.join(projectPath, "index.html"))) {
    return projectPath;
  }

  // Fallback to dist if expected
  return path.join(projectPath, "dist");
}

/**
 * Extract the first HTTPS URL matching an optional pattern from CLI output.
 */
export function extractUrl(output: string, pattern?: RegExp): string | undefined {
  const regex = pattern || /https:\/\/[a-zA-Z0-9._-]+\.[a-zA-Z]{2,}(?:\/[^\s)"']*)?/;
  const match = output.match(regex);
  return match ? match[0] : undefined;
}

/**
 * Sanitize a project name into a lowercase URL-safe slug.
 */
export function slugifyProjectName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "deploy-mcp-app";
}
