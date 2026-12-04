import fs from "fs";
import os from "os";
import path from "path";
import { getPlatformCredentials } from "../utils/config.js";
import {
  detectOutputDir,
  ensureProjectBuilt,
  execCli,
  isCliAvailable
} from "./helpers.js";
import type {
  DeployProvider,
  PlatformInfo,
  ProviderDeleteResult,
  ProviderDeployOptions,
  ProviderDeployResult,
  ProviderDomainResult,
  ProviderStatusResult,
  TokenVerificationResult
} from "./types.js";

export const GITHUB_PAGES_INFO: PlatformInfo = {
  id: "github-pages",
  displayName: "GitHub Pages",
  shortLabel: "GitHub Pages",
  description: "Free static hosting directly from your GitHub repository (gh-pages branch)",
  category: "static",
  tokenUrl: "https://github.com/settings/tokens/new?scopes=repo&description=deploy-mcp",
  tokenName: "GitHub Personal Access Token (repo scope)",
  cliCommand: "gh",
  supportsEnvSync: false,
  supportsDomains: true,
  requiresOutputDir: true,
  defaultOutputDirs: ["dist", "build", "out", "_site", "public"],
  defaultDomainSuffix: ".github.io"
};

function parseGitHubRemote(remoteUrl: string): { owner: string; repo: string } | null {
  const cleaned = remoteUrl.trim().replace(/\.git$/, "");
  const httpsMatch = cleaned.match(/github\.com[/:]([^/]+)\/([^/]+)$/);
  if (!httpsMatch) return null;
  return { owner: httpsMatch[1], repo: httpsMatch[2] };
}

function redactToken(text: string, token?: string): string {
  if (!token) return text;
  return text.split(token).join("***");
}

export class GitHubPagesProvider implements DeployProvider {
  readonly id = "github-pages" as const;
  readonly info = GITHUB_PAGES_INFO;

  async isAuthenticated(projectPath?: string): Promise<boolean> {
    const creds = await getPlatformCredentials("github-pages");
    if (creds.token) return true;
    if (await isCliAvailable("gh")) {
      const status = await execCli("gh", ["auth", "status"], projectPath || process.cwd(), undefined, 10_000);
      if (status.code === 0) return true;
    }
    return false;
  }

  async verifyToken(token: string): Promise<TokenVerificationResult> {
    try {
      const cleanToken = token.trim();
      const res = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: `Bearer ${cleanToken}`,
          Accept: "application/vnd.github+json",
          "User-Agent": "deploy-mcp"
        }
      });
      if (!res.ok) {
        return { valid: false, error: "Invalid GitHub Personal Access Token." };
      }
      const user = (await res.json()) as { login?: string; name?: string };
      return {
        valid: true,
        accountName: user.login || user.name || "GitHub User",
        extra: user.login ? { username: user.login } : undefined
      };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : "Failed to verify GitHub token"
      };
    }
  }

  private async getRemoteInfo(projectPath: string): Promise<{ remoteUrl: string; owner: string; repo: string } | null> {
    const res = await execCli("git", ["remote", "get-url", "origin"], projectPath, undefined, 10_000);
    if (res.code !== 0 || !res.stdout.trim()) return null;
    const remoteUrl = res.stdout.trim();
    const parsed = parseGitHubRemote(remoteUrl);
    if (!parsed) return null;
    return { remoteUrl, ...parsed };
  }

  private async ensurePagesEnabled(owner: string, repo: string, branch: string, token?: string): Promise<void> {
    if (!token) return;
    try {
      await fetch(`https://api.github.com/repos/${owner}/${repo}/pages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
          "User-Agent": "deploy-mcp"
        },
        body: JSON.stringify({
          source: { branch, path: "/" }
        })
      });
    } catch {
      // Ignore if Pages is already enabled or token lacks admin scope
    }
  }

  async deploy(options: ProviderDeployOptions): Promise<ProviderDeployResult> {
    const creds = await getPlatformCredentials("github-pages");
    const targetBranch = options.branch || "gh-pages";

    // 1. Verify GitHub remote exists
    const remoteInfo = await this.getRemoteInfo(options.projectPath);
    if (!remoteInfo) {
      return {
        success: false,
        platform: "github-pages",
        error: "No GitHub 'origin' remote found in this repository. Add one with: git remote add origin https://github.com/<user>/<repo>.git"
      };
    }

    // 2. Build project
    const buildRes = await ensureProjectBuilt(options.projectPath, options.buildCommand);
    if (!buildRes.ok) {
      return { success: false, platform: "github-pages", error: buildRes.error };
    }

    // 3. Locate static output directory
    const outputDir = await detectOutputDir(options.projectPath, options.outputDir);
    if (!fs.existsSync(outputDir)) {
      return {
        success: false,
        platform: "github-pages",
        error: `Static build output directory not found at '${outputDir}'.`
      };
    }

    // 4. Stage built output in isolated temp directory and push to gh-pages branch
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "deploy-mcp-ghpages-"));
    try {
      fs.cpSync(outputDir, tmpDir, { recursive: true });
      const nojekyllPath = path.join(tmpDir, ".nojekyll");
      if (!fs.existsSync(nojekyllPath)) {
        fs.writeFileSync(nojekyllPath, "", "utf-8");
      }

      const pushRemote = creds.token
        ? `https://x-access-token:${creds.token}@github.com/${remoteInfo.owner}/${remoteInfo.repo}.git`
        : remoteInfo.remoteUrl;

      await execCli("git", ["init"], tmpDir);
      await execCli("git", ["config", "user.name", creds.username || "deploy-mcp"], tmpDir);
      await execCli("git", ["config", "user.email", "deploy-mcp@users.noreply.github.com"], tmpDir);
      await execCli("git", ["add", "-A"], tmpDir);
      await execCli("git", ["commit", "-m", "chore: deploy to GitHub Pages via Deploy MCP"], tmpDir);

      const pushRes = await execCli(
        "git",
        ["push", "--force", pushRemote, `HEAD:${targetBranch}`],
        tmpDir,
        undefined,
        180_000
      );

      if (pushRes.code !== 0) {
        return {
          success: false,
          platform: "github-pages",
          error: `Git push to '${targetBranch}' failed:\n${redactToken(pushRes.combined, creds.token)}`
        };
      }

      await this.ensurePagesEnabled(remoteInfo.owner, remoteInfo.repo, targetBranch, creds.token);

      const isUserSite = remoteInfo.repo.toLowerCase() === `${remoteInfo.owner.toLowerCase()}.github.io`;
      const pagesUrl = isUserSite
        ? `https://${remoteInfo.owner}.github.io/`
        : `https://${remoteInfo.owner}.github.io/${remoteInfo.repo}/`;

      return {
        success: true,
        platform: "github-pages",
        deploymentId: `${remoteInfo.owner}/${remoteInfo.repo}#${targetBranch}`,
        deploymentUrl: pagesUrl,
        status: "READY",
        message: `[OK] Pushed static bundle to '${targetBranch}'. GitHub Pages URL: ${pagesUrl}`
      };
    } catch (err) {
      return {
        success: false,
        platform: "github-pages",
        error: redactToken(
          err instanceof Error ? err.message : "GitHub Pages deployment failed",
          creds.token
        )
      };
    } finally {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      } catch {
        // Ignore temp cleanup failures
      }
    }
  }

  async getStatus(_projectName: string, projectPath?: string): Promise<ProviderStatusResult> {
    const creds = await getPlatformCredentials("github-pages");
    if (!projectPath) {
      return {
        success: false,
        platform: "github-pages",
        status: "UNKNOWN",
        error: "projectPath is required to inspect GitHub Pages status from git origin."
      };
    }

    const remoteInfo = await this.getRemoteInfo(projectPath);
    if (!remoteInfo) {
      return {
        success: false,
        platform: "github-pages",
        status: "NOT_FOUND",
        error: "No GitHub origin remote found."
      };
    }

    if (!creds.token) {
      return {
        success: true,
        platform: "github-pages",
        status: "UNKNOWN",
        url: `https://${remoteInfo.owner}.github.io/${remoteInfo.repo}/`
      };
    }

    try {
      const res = await fetch(
        `https://api.github.com/repos/${remoteInfo.owner}/${remoteInfo.repo}/pages`,
        {
          headers: {
            Authorization: `Bearer ${creds.token}`,
            Accept: "application/vnd.github+json",
            "User-Agent": "deploy-mcp"
          }
        }
      );
      if (!res.ok) {
        return { success: true, platform: "github-pages", status: "NOT_CONFIGURED" };
      }
      const data = (await res.json()) as { status?: string; html_url?: string };
      const mapped = data.status === "built" ? "READY" : data.status === "errored" ? "ERROR" : "BUILDING";
      return {
        success: true,
        platform: "github-pages",
        status: mapped,
        url: data.html_url || `https://${remoteInfo.owner}.github.io/${remoteInfo.repo}/`
      };
    } catch (err) {
      return {
        success: false,
        platform: "github-pages",
        status: "ERROR",
        error: err instanceof Error ? err.message : "GitHub Pages status check failed"
      };
    }
  }

  async addDomain(_projectName: string, domain: string, projectPath?: string): Promise<ProviderDomainResult> {
    const creds = await getPlatformCredentials("github-pages");
    if (!projectPath) {
      return { success: false, platform: "github-pages", domain, action: "added", message: "projectPath is required for GitHub Pages domain setup.", error: "Missing projectPath" };
    }
    const remoteInfo = await this.getRemoteInfo(projectPath);
    if (!remoteInfo) {
      return { success: false, platform: "github-pages", domain, action: "added", message: "No GitHub origin remote found.", error: "Missing remote" };
    }

    // Write CNAME in public/ (for future builds) if public exists, otherwise root
    const publicDir = path.join(projectPath, "public");
    const cnameTarget = fs.existsSync(publicDir)
      ? path.join(publicDir, "CNAME")
      : path.join(projectPath, "CNAME");
    fs.writeFileSync(cnameTarget, `${domain.trim()}\n`, "utf-8");

    if (creds.token) {
      await fetch(`https://api.github.com/repos/${remoteInfo.owner}/${remoteInfo.repo}/pages`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${creds.token}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
          "User-Agent": "deploy-mcp"
        },
        body: JSON.stringify({ cname: domain.trim() })
      });
    }

    return {
      success: true,
      platform: "github-pages",
      domain,
      action: "added",
      dnsInstructions: [
        `CNAME -> ${remoteInfo.owner}.github.io`,
        "Or A records -> 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153"
      ],
      message: `[OK] Configured custom domain '${domain}' (wrote ${path.relative(projectPath, cnameTarget)}) for ${remoteInfo.owner}/${remoteInfo.repo}.`
    };
  }

  async removeDomain(_projectName: string, domain: string, projectPath?: string): Promise<ProviderDomainResult> {
    const creds = await getPlatformCredentials("github-pages");
    if (projectPath) {
      for (const candidate of [path.join(projectPath, "public", "CNAME"), path.join(projectPath, "CNAME")]) {
        if (fs.existsSync(candidate)) fs.unlinkSync(candidate);
      }
      const remoteInfo = await this.getRemoteInfo(projectPath);
      if (remoteInfo && creds.token) {
        await fetch(`https://api.github.com/repos/${remoteInfo.owner}/${remoteInfo.repo}/pages`, {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${creds.token}`,
            Accept: "application/vnd.github+json",
            "Content-Type": "application/json",
            "User-Agent": "deploy-mcp"
          },
          body: JSON.stringify({ cname: null })
        });
      }
    }
    return {
      success: true,
      platform: "github-pages",
      domain,
      action: "removed",
      message: `[OK] Removed custom domain '${domain}' from GitHub Pages configuration.`
    };
  }

  async deleteProject(_projectName: string, projectPath?: string): Promise<ProviderDeleteResult> {
    const creds = await getPlatformCredentials("github-pages");
    if (!projectPath || !creds.token) {
      return {
        success: false,
        platform: "github-pages",
        message: "GitHub token and projectPath are required to disable GitHub Pages.",
        error: "Missing credentials or projectPath"
      };
    }
    const remoteInfo = await this.getRemoteInfo(projectPath);
    if (!remoteInfo) {
      return { success: false, platform: "github-pages", message: "No GitHub origin remote found.", error: "Missing remote" };
    }
    const res = await fetch(`https://api.github.com/repos/${remoteInfo.owner}/${remoteInfo.repo}/pages`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${creds.token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "deploy-mcp"
      }
    });
    if (!res.ok && res.status !== 404) {
      return { success: false, platform: "github-pages", message: `GitHub API returned ${res.status}`, error: res.statusText };
    }
    return {
      success: true,
      platform: "github-pages",
      message: `Disabled GitHub Pages site for '${remoteInfo.owner}/${remoteInfo.repo}'.`
    };
  }
}
