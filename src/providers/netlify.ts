import fs from "fs";
import path from "path";
import { getPlatformCredentials, setPlatformCredentials } from "../utils/config.js";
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
  ProviderStatusResult,
  TokenVerificationResult
} from "./types.js";

const NETLIFY_API_BASE = "https://api.netlify.com/api/v1";

export const NETLIFY_INFO: PlatformInfo = {
  id: "netlify",
  displayName: "Netlify",
  shortLabel: "Netlify",
  description: "Static, SPA, and serverless sites on Netlify Edge",
  category: "both",
  tokenUrl: "https://app.netlify.com/user/applications#personal-access-tokens",
  tokenName: "Netlify Personal Access Token",
  cliCommand: "netlify",
  supportsEnvSync: true,
  supportsDomains: true,
  requiresOutputDir: true,
  defaultOutputDirs: ["dist", "build", "out", "public"],
  defaultDomainSuffix: ".netlify.app"
};

export class NetlifyProvider implements DeployProvider {
  readonly id = "netlify" as const;
  readonly info = NETLIFY_INFO;

  private async netlifyRequest(method: string, endpoint: string, token: string, body?: any): Promise<any> {
    const res = await fetch(`${NETLIFY_API_BASE}${endpoint}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: body ? JSON.stringify(body) : undefined
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Netlify API error (${res.status}): ${text || res.statusText}`);
    }
    return res.json();
  }

  async isAuthenticated(): Promise<boolean> {
    const creds = await getPlatformCredentials("netlify");
    if (creds.token) return true;
    if (await isCliAvailable("netlify")) {
      const res = await execCli("netlify", ["status"], process.cwd(), undefined, 10_000);
      return res.code === 0 && res.combined.toLowerCase().includes("email");
    }
    return false;
  }

  async verifyToken(token: string): Promise<TokenVerificationResult> {
    try {
      const user = await this.netlifyRequest("GET", "/user", token.trim());
      return {
        valid: true,
        accountName: user.full_name || user.email || user.slug || "Netlify User"
      };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : "Invalid Netlify Personal Access Token."
      };
    }
  }

  private async ensureSiteId(projectName: string, token?: string, savedSiteId?: string): Promise<string | undefined> {
    if (!token) return savedSiteId;
    if (savedSiteId) return savedSiteId;

    const slug = slugifyProjectName(projectName);
    try {
      const sites = (await this.netlifyRequest("GET", "/sites?per_page=100", token)) as any[];
      const existing = sites.find((s) => s.name === slug || s.name === projectName);
      if (existing?.id) return existing.id;

      const created = await this.netlifyRequest("POST", "/sites", token, { name: slug });
      return created?.id;
    } catch {
      return undefined;
    }
  }

  async deploy(options: ProviderDeployOptions): Promise<ProviderDeployResult> {
    const creds = await getPlatformCredentials("netlify");
    const slug = slugifyProjectName(options.projectName);

    const buildRes = await ensureProjectBuilt(options.projectPath, options.buildCommand);
    if (!buildRes.ok) {
      return { success: false, platform: "netlify", error: buildRes.error };
    }

    const outputDir = await detectOutputDir(options.projectPath, options.outputDir);
    if (!fs.existsSync(outputDir)) {
      return {
        success: false,
        platform: "netlify",
        error: `Build output directory not found at '${outputDir}'.`
      };
    }

    const siteId = await this.ensureSiteId(slug, creds.token, creds.siteId);
    if (siteId && siteId !== creds.siteId) {
      await setPlatformCredentials("netlify", { siteId });
    }

    const hasCli = await isCliAvailable("netlify");
    const cmd = hasCli ? "netlify" : "npx";
    const relOutput = path.relative(options.projectPath, outputDir) || ".";
    const args = [
      ...(hasCli ? [] : ["--yes", "netlify-cli"]),
      "deploy",
      "--prod",
      `--dir=${relOutput}`,
      ...(siteId ? [`--site=${siteId}`] : [])
    ];

    try {
      const res = await execCli(
        cmd,
        args,
        options.projectPath,
        { NETLIFY_AUTH_TOKEN: creds.token },
        300_000
      );
      if (res.code !== 0) {
        return {
          success: false,
          platform: "netlify",
          error: `Netlify deploy failed:\n${res.combined}`
        };
      }

      const url =
        extractUrl(res.combined, /https:\/\/[a-zA-Z0-9-]+\.netlify\.app/) ||
        `https://${slug}.netlify.app`;

      return {
        success: true,
        platform: "netlify",
        deploymentId: siteId || slug,
        deploymentUrl: url,
        status: "READY",
        message: `[OK] Deployed '${slug}' to Netlify.`
      };
    } catch (err) {
      return {
        success: false,
        platform: "netlify",
        error: err instanceof Error ? err.message : "Netlify deployment failed"
      };
    }
  }

  async getStatus(projectName: string): Promise<ProviderStatusResult> {
    const creds = await getPlatformCredentials("netlify");
    if (!creds.token) {
      return {
        success: false,
        platform: "netlify",
        status: "UNAUTHENTICATED",
        error: "Netlify token is required to query deployment status."
      };
    }

    try {
      const siteId = await this.ensureSiteId(projectName, creds.token, creds.siteId);
      if (!siteId) {
        return { success: true, platform: "netlify", status: "NOT_FOUND" };
      }

      const deploys = (await this.netlifyRequest(
        "GET",
        `/sites/${siteId}/deploys?per_page=1`,
        creds.token
      )) as any[];
      if (!Array.isArray(deploys) || deploys.length === 0) {
        return { success: true, platform: "netlify", status: "NO_DEPLOYMENTS" };
      }
      const latest = deploys[0];
      const state = latest.state === "ready" ? "READY" : latest.state === "error" ? "ERROR" : "BUILDING";
      return {
        success: true,
        platform: "netlify",
        status: state,
        url: latest.ssl_url || latest.url,
        id: latest.id
      };
    } catch (err) {
      return {
        success: false,
        platform: "netlify",
        status: "ERROR",
        error: err instanceof Error ? err.message : "Netlify status check failed"
      };
    }
  }

  async checkDomain(domain: string): Promise<{ available: boolean; domainName: string }> {
    const creds = await getPlatformCredentials("netlify");
    if (!creds.token || !domain.endsWith(".netlify.app")) {
      return { available: true, domainName: domain };
    }
    const slug = domain.replace(/\.netlify\.app$/, "");
    try {
      const sites = (await this.netlifyRequest("GET", `/sites?name=${encodeURIComponent(slug)}`, creds.token)) as any[];
      const taken = sites.some((s) => s.name === slug);
      return { available: !taken, domainName: domain };
    } catch {
      return { available: true, domainName: domain };
    }
  }

  async addDomain(projectName: string, domain: string): Promise<ProviderDomainResult> {
    const creds = await getPlatformCredentials("netlify");
    if (!creds.token) {
      return { success: false, platform: "netlify", domain, action: "added", message: "Netlify token required.", error: "Unauthenticated" };
    }
    const siteId = await this.ensureSiteId(projectName, creds.token, creds.siteId);
    if (!siteId) {
      return { success: false, platform: "netlify", domain, action: "added", message: `Netlify site '${projectName}' not found.`, error: "Not found" };
    }
    const site = await this.netlifyRequest("GET", `/sites/${siteId}`, creds.token);
    if (domain.endsWith(".netlify.app")) {
      const newSubdomain = domain.replace(/\.netlify\.app$/, "");
      await this.netlifyRequest("PATCH", `/sites/${siteId}`, creds.token, { name: newSubdomain });
    } else {
      const aliases: string[] = Array.isArray(site.domain_aliases) ? site.domain_aliases : [];
      if (!site.custom_domain) {
        await this.netlifyRequest("PATCH", `/sites/${siteId}`, creds.token, { custom_domain: domain });
      } else if (site.custom_domain !== domain && !aliases.includes(domain)) {
        await this.netlifyRequest("PATCH", `/sites/${siteId}`, creds.token, {
          custom_domain: domain,
          domain_aliases: [...aliases, site.custom_domain]
        });
      }
    }
    return {
      success: true,
      platform: "netlify",
      domain,
      action: "added",
      dnsInstructions: domain.endsWith(".netlify.app") ? undefined : [`CNAME -> ${site.default_domain || `${slugifyProjectName(projectName)}.netlify.app`}`],
      message: `[OK] Assigned domain '${domain}' to Netlify site '${projectName}'.`
    };
  }

  async removeDomain(projectName: string, domain: string): Promise<ProviderDomainResult> {
    const creds = await getPlatformCredentials("netlify");
    if (!creds.token) {
      return { success: false, platform: "netlify", domain, action: "removed", message: "Netlify token required.", error: "Unauthenticated" };
    }
    const siteId = await this.ensureSiteId(projectName, creds.token, creds.siteId);
    if (!siteId) {
      return { success: false, platform: "netlify", domain, action: "removed", message: `Netlify site '${projectName}' not found.`, error: "Not found" };
    }
    const site = await this.netlifyRequest("GET", `/sites/${siteId}`, creds.token);
    const aliases = (Array.isArray(site.domain_aliases) ? site.domain_aliases : []).filter((a: string) => a !== domain);
    const patchBody: Record<string, any> = { domain_aliases: aliases };
    if (site.custom_domain === domain) patchBody.custom_domain = null;
    await this.netlifyRequest("PATCH", `/sites/${siteId}`, creds.token, patchBody);
    return {
      success: true,
      platform: "netlify",
      domain,
      action: "removed",
      message: `[OK] Removed domain '${domain}' from Netlify site '${projectName}'.`
    };
  }

  async listEnvKeys(projectName: string): Promise<ProviderEnvListResult> {
    const creds = await getPlatformCredentials("netlify");
    if (!creds.token) {
      return { success: false, platform: "netlify", keys: [], error: "Netlify token required." };
    }
    const siteId = await this.ensureSiteId(projectName, creds.token, creds.siteId);
    if (!siteId) {
      return { success: false, platform: "netlify", keys: [], error: `Site '${projectName}' not found.` };
    }
    const site = await this.netlifyRequest("GET", `/sites/${siteId}`, creds.token);
    const accountId = site.account_id;
    const envs = (await this.netlifyRequest(
      "GET",
      `/accounts/${accountId}/env?site_id=${siteId}`,
      creds.token
    )) as any[];
    return { success: true, platform: "netlify", keys: envs.map((e) => e.key) };
  }

  async upsertEnvVar(projectName: string, key: string, value: string): Promise<boolean> {
    const creds = await getPlatformCredentials("netlify");
    if (!creds.token) return false;
    const siteId = await this.ensureSiteId(projectName, creds.token, creds.siteId);
    if (!siteId) return false;
    const site = await this.netlifyRequest("GET", `/sites/${siteId}`, creds.token);
    const accountId = site.account_id;
    await this.netlifyRequest("POST", `/accounts/${accountId}/env?site_id=${siteId}`, creds.token, [
      { key, values: [{ value, context: "all" }] }
    ]);
    return true;
  }

  async deleteProject(projectName: string): Promise<ProviderDeleteResult> {
    const creds = await getPlatformCredentials("netlify");
    if (!creds.token) {
      return { success: false, platform: "netlify", message: "Netlify token required.", error: "Unauthenticated" };
    }
    const siteId = await this.ensureSiteId(projectName, creds.token, creds.siteId);
    if (!siteId) {
      return { success: false, platform: "netlify", message: `Netlify site '${projectName}' not found.`, error: "Not found" };
    }
    await this.netlifyRequest("DELETE", `/sites/${siteId}`, creds.token);
    return { success: true, platform: "netlify", message: `Deleted Netlify site '${projectName}'.` };
  }
}
