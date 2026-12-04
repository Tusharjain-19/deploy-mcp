import fs from "fs";
import path from "path";
import { getPlatformCredentials } from "../utils/config.js";
import {
  detectOutputDir,
  ensureProjectBuilt,
  execCli,
  extractUrl,
  isCliAvailable,
  slugifyProjectName
} from "./helpers.js";
import type {
  DeployProvider,
  PlatformInfo,
  ProviderDeleteResult,
  ProviderDeployOptions,
  ProviderDeployResult,
  ProviderDomainResult,
  ProviderEnvListResult,
  ProviderLogsResult,
  ProviderStatusResult,
  TokenVerificationResult
} from "./types.js";

const CF_API_BASE = "https://api.cloudflare.com/client/v4";

export const CLOUDFLARE_PAGES_INFO: PlatformInfo = {
  id: "cloudflare-pages",
  displayName: "Cloudflare Pages",
  shortLabel: "Cloudflare",
  description: "Global edge static & Pages Functions hosting via Cloudflare Pages",
  category: "both",
  tokenUrl: "https://dash.cloudflare.com/profile/api-tokens",
  tokenName: "Cloudflare API Token (Cloudflare Pages: Edit)",
  cliCommand: "wrangler",
  supportsEnvSync: true,
  supportsDomains: true,
  requiresOutputDir: true,
  defaultOutputDirs: ["dist", "build", "out", ".vercel/output/static", "public"],
  defaultDomainSuffix: ".pages.dev"
};

export class CloudflarePagesProvider implements DeployProvider {
  readonly id = "cloudflare-pages" as const;
  readonly info = CLOUDFLARE_PAGES_INFO;

  private async cfRequest(method: string, endpoint: string, token: string, body?: any): Promise<any> {
    const res = await fetch(`${CF_API_BASE}${endpoint}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: body ? JSON.stringify(body) : undefined
    });
    const data = (await res.json()) as any;
    if (!res.ok || data?.success === false) {
      const msg = data?.errors?.[0]?.message || res.statusText;
      throw new Error(`Cloudflare API error: ${msg}`);
    }
    return data.result;
  }

  async isAuthenticated(): Promise<boolean> {
    const creds = await getPlatformCredentials("cloudflare-pages");
    if (creds.token) return true;
    // Fallback: check if wrangler CLI is already logged in locally
    if (await isCliAvailable("wrangler")) {
      const who = await execCli("wrangler", ["whoami"], process.cwd(), undefined, 10_000);
      return who.code === 0 && !who.combined.toLowerCase().includes("not authenticated");
    }
    return false;
  }

  async verifyToken(token: string, extra?: Record<string, string>): Promise<TokenVerificationResult> {
    try {
      const cleanToken = token.trim();
      await this.cfRequest("GET", "/user/tokens/verify", cleanToken);

      let accountId = extra?.accountId?.trim();
      let accountName = "Cloudflare Account";

      try {
        const accounts = await this.cfRequest("GET", "/accounts?per_page=10", cleanToken);
        if (Array.isArray(accounts) && accounts.length > 0) {
          const matched = accountId
            ? accounts.find((a: any) => a.id === accountId) || accounts[0]
            : accounts[0];
          accountId = matched.id;
          accountName = matched.name || accountId || accountName;
        }
      } catch {
        // Token may be scoped strictly to Pages without Account:Read
      }

      return {
        valid: true,
        accountName,
        extra: accountId ? { accountId } : undefined
      };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : "Invalid Cloudflare API token."
      };
    }
  }

  private async ensurePagesProject(
    projectName: string,
    token?: string,
    accountId?: string,
    productionBranch: string = "main"
  ): Promise<void> {
    if (!token || !accountId) return;
    try {
      await this.cfRequest("GET", `/accounts/${accountId}/pages/projects/${projectName}`, token);
    } catch {
      await this.cfRequest("POST", `/accounts/${accountId}/pages/projects`, token, {
        name: projectName,
        production_branch: productionBranch
      });
    }
  }

  async deploy(options: ProviderDeployOptions): Promise<ProviderDeployResult> {
    const creds = await getPlatformCredentials("cloudflare-pages");
    const slug = slugifyProjectName(options.projectName);
    const branch = options.branch || "main";

    // 1. Build project if package.json has a build script
    const buildRes = await ensureProjectBuilt(options.projectPath, options.buildCommand);
    if (!buildRes.ok) {
      return {
        success: false,
        platform: "cloudflare-pages",
        error: buildRes.error
      };
    }

    // 2. Detect output directory
    const outputDir = await detectOutputDir(options.projectPath, options.outputDir);
    if (!fs.existsSync(outputDir)) {
      return {
        success: false,
        platform: "cloudflare-pages",
        error: `Build output directory not found at '${outputDir}'. Specify 'outputDir' or configure a build script.`
      };
    }

    // 3. Ensure project exists via Cloudflare API if token + accountId are available
    try {
      await this.ensurePagesProject(slug, creds.token, creds.accountId, branch);
    } catch {
      // Non-fatal: wrangler pages deploy can also deploy or report exact permissions error
    }

    // 4. Deploy via wrangler (local binary or npx fallback)
    const hasWrangler = await isCliAvailable("wrangler");
    const cmd = hasWrangler ? "wrangler" : "npx";
    const relOutput = path.relative(options.projectPath, outputDir) || ".";
    const args = [
      ...(hasWrangler ? [] : ["--yes", "wrangler"]),
      "pages",
      "deploy",
      relOutput,
      `--project-name=${slug}`,
      `--branch=${branch}`
    ];

    const env: Record<string, string | undefined> = {
      CLOUDFLARE_API_TOKEN: creds.token,
      CLOUDFLARE_ACCOUNT_ID: creds.accountId
    };

    try {
      const res = await execCli(cmd, args, options.projectPath, env, 300_000);
      if (res.code !== 0) {
        return {
          success: false,
          platform: "cloudflare-pages",
          error: `Cloudflare Pages deploy failed:\n${res.combined}`
        };
      }

      const url =
        extractUrl(res.combined, /https:\/\/[a-zA-Z0-9-]+\.[a-zA-Z0-9-]+\.pages\.dev/) ||
        extractUrl(res.combined, /https:\/\/[a-zA-Z0-9-]+\.pages\.dev/) ||
        `https://${slug}.pages.dev`;

      return {
        success: true,
        platform: "cloudflare-pages",
        deploymentId: slug,
        deploymentUrl: url,
        status: "READY",
        message: `[OK] Deployed '${slug}' to Cloudflare Pages.`
      };
    } catch (err) {
      return {
        success: false,
        platform: "cloudflare-pages",
        error: err instanceof Error ? err.message : "Cloudflare Pages deployment failed"
      };
    }
  }

  async getStatus(projectName: string): Promise<ProviderStatusResult> {
    const creds = await getPlatformCredentials("cloudflare-pages");
    const slug = slugifyProjectName(projectName);

    if (!creds.token || !creds.accountId) {
      return {
        success: false,
        platform: "cloudflare-pages",
        status: "UNAUTHENTICATED",
        error: "Cloudflare Pages API token and Account ID are required to query status."
      };
    }

    try {
      const deployments = await this.cfRequest(
        "GET",
        `/accounts/${creds.accountId}/pages/projects/${slug}/deployments`,
        creds.token
      );
      if (!Array.isArray(deployments) || deployments.length === 0) {
        return { success: true, platform: "cloudflare-pages", status: "NO_DEPLOYMENTS" };
      }
      const latest = deployments[0];
      const stageStatus = latest.latest_stage?.status;
      const mapped =
        stageStatus === "success"
          ? "READY"
          : stageStatus === "failure"
          ? "ERROR"
          : "BUILDING";
      return {
        success: true,
        platform: "cloudflare-pages",
        status: mapped,
        url: latest.url || `https://${slug}.pages.dev`,
        id: latest.id
      };
    } catch (err) {
      return {
        success: false,
        platform: "cloudflare-pages",
        status: "ERROR",
        error: err instanceof Error ? err.message : "Status check failed"
      };
    }
  }

  async getLogs(projectName: string): Promise<ProviderLogsResult> {
    const creds = await getPlatformCredentials("cloudflare-pages");
    const slug = slugifyProjectName(projectName);

    if (!creds.token || !creds.accountId) {
      return {
        success: false,
        platform: "cloudflare-pages",
        error: "Cloudflare Pages API token and Account ID are required to fetch logs."
      };
    }

    try {
      const deployments = await this.cfRequest(
        "GET",
        `/accounts/${creds.accountId}/pages/projects/${slug}/deployments`,
        creds.token
      );
      if (!Array.isArray(deployments) || deployments.length === 0) {
        return { success: false, platform: "cloudflare-pages", error: "No deployments found." };
      }
      const latest = deployments[0];
      const logRes = await this.cfRequest(
        "GET",
        `/accounts/${creds.accountId}/pages/projects/${slug}/deployments/${latest.id}/history/logs`,
        creds.token
      );
      const lines: string[] = Array.isArray(logRes?.data)
        ? logRes.data.map((entry: any) => `[${entry.ts || ""}] ${entry.line || ""}`)
        : [];
      const errorMessage = lines.find((l) => l.toLowerCase().includes("error"));
      return { success: true, platform: "cloudflare-pages", logs: lines.slice(-100), errorMessage };
    } catch (err) {
      return {
        success: false,
        platform: "cloudflare-pages",
        error: err instanceof Error ? err.message : "Failed to fetch Cloudflare Pages logs"
      };
    }
  }

  async checkDomain(domain: string): Promise<{ available: boolean; domainName: string }> {
    const creds = await getPlatformCredentials("cloudflare-pages");
    if (!creds.token || !creds.accountId || !domain.endsWith(".pages.dev")) {
      return { available: true, domainName: domain };
    }
    const slug = domain.replace(/\.pages\.dev$/, "");
    try {
      await this.cfRequest("GET", `/accounts/${creds.accountId}/pages/projects/${slug}`, creds.token);
      return { available: false, domainName: domain };
    } catch {
      return { available: true, domainName: domain };
    }
  }

  async addDomain(projectName: string, domain: string): Promise<ProviderDomainResult> {
    const creds = await getPlatformCredentials("cloudflare-pages");
    const slug = slugifyProjectName(projectName);
    if (!creds.token || !creds.accountId) {
      return {
        success: false,
        platform: "cloudflare-pages",
        domain,
        action: "added",
        message: "Cloudflare API token and Account ID are required.",
        error: "Unauthenticated"
      };
    }
    await this.cfRequest("POST", `/accounts/${creds.accountId}/pages/projects/${slug}/domains`, creds.token, {
      name: domain
    });
    return {
      success: true,
      platform: "cloudflare-pages",
      domain,
      action: "added",
      dnsInstructions: [`CNAME -> ${slug}.pages.dev`],
      message: `[OK] Domain '${domain}' bound to Cloudflare Pages project '${slug}'. Point CNAME to '${slug}.pages.dev'.`
    };
  }

  async removeDomain(projectName: string, domain: string): Promise<ProviderDomainResult> {
    const creds = await getPlatformCredentials("cloudflare-pages");
    const slug = slugifyProjectName(projectName);
    if (!creds.token || !creds.accountId) {
      return {
        success: false,
        platform: "cloudflare-pages",
        domain,
        action: "removed",
        message: "Cloudflare API token and Account ID are required.",
        error: "Unauthenticated"
      };
    }
    await this.cfRequest(
      "DELETE",
      `/accounts/${creds.accountId}/pages/projects/${slug}/domains/${encodeURIComponent(domain)}`,
      creds.token
    );
    return {
      success: true,
      platform: "cloudflare-pages",
      domain,
      action: "removed",
      message: `[OK] Removed domain '${domain}' from Cloudflare Pages project '${slug}'.`
    };
  }

  async listEnvKeys(projectName: string): Promise<ProviderEnvListResult> {
    const creds = await getPlatformCredentials("cloudflare-pages");
    const slug = slugifyProjectName(projectName);
    if (!creds.token || !creds.accountId) {
      return { success: false, platform: "cloudflare-pages", keys: [], error: "Unauthenticated" };
    }
    const project = await this.cfRequest("GET", `/accounts/${creds.accountId}/pages/projects/${slug}`, creds.token);
    const prodVars = project?.deployment_configs?.production?.env_vars || {};
    return { success: true, platform: "cloudflare-pages", keys: Object.keys(prodVars) };
  }

  async upsertEnvVar(projectName: string, key: string, value: string): Promise<boolean> {
    const creds = await getPlatformCredentials("cloudflare-pages");
    const slug = slugifyProjectName(projectName);
    if (!creds.token || !creds.accountId) return false;
    await this.cfRequest("PATCH", `/accounts/${creds.accountId}/pages/projects/${slug}`, creds.token, {
      deployment_configs: {
        production: {
          env_vars: {
            [key]: { type: "secret_text", value }
          }
        }
      }
    });
    return true;
  }

  async deleteProject(projectName: string): Promise<ProviderDeleteResult> {
    const creds = await getPlatformCredentials("cloudflare-pages");
    const slug = slugifyProjectName(projectName);
    if (!creds.token || !creds.accountId) {
      return { success: false, platform: "cloudflare-pages", message: "Cloudflare credentials required.", error: "Unauthenticated" };
    }
    await this.cfRequest("DELETE", `/accounts/${creds.accountId}/pages/projects/${slug}`, creds.token);
    return { success: true, platform: "cloudflare-pages", message: `Deleted Cloudflare Pages project '${slug}'.` };
  }
}
