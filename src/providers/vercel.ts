import { getVercelClient } from "../vercel/client.js";
import { getVercelToken } from "../utils/config.js";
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

export const VERCEL_INFO: PlatformInfo = {
  id: "vercel",
  displayName: "Vercel",
  shortLabel: "Vercel",
  description: "Full-stack & static edge deployments (Next.js, Vite, React, Astro, APIs)",
  category: "both",
  tokenUrl: "https://vercel.com/account/tokens",
  tokenName: "Vercel Personal Access Token",
  cliCommand: "vercel",
  supportsEnvSync: true,
  supportsDomains: true,
  requiresOutputDir: false,
  defaultOutputDirs: [".next", "dist", "build", "out"],
  defaultDomainSuffix: ".vercel.app"
};

export class VercelProvider implements DeployProvider {
  readonly id = "vercel" as const;
  readonly info = VERCEL_INFO;

  async isAuthenticated(): Promise<boolean> {
    const token = await getVercelToken();
    return Boolean(token);
  }

  async verifyToken(token: string): Promise<TokenVerificationResult> {
    try {
      const response = await fetch("https://api.vercel.com/v2/user", {
        headers: { Authorization: `Bearer ${token.trim()}` }
      });
      if (!response.ok) {
        return { valid: false, error: "Invalid Vercel Personal Access Token." };
      }
      const data = (await response.json()) as { user?: { username?: string; email?: string } };
      return {
        valid: true,
        accountName: data.user?.username || data.user?.email || "Vercel User"
      };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : "Failed to verify Vercel token"
      };
    }
  }

  async deploy(options: ProviderDeployOptions): Promise<ProviderDeployResult> {
    const token = await getVercelToken();
    if (!token) {
      return {
        success: false,
        platform: "vercel",
        error: "Vercel not authenticated. Run 'npx deploymcp setup' first."
      };
    }

    const client = await getVercelClient();
    if (!client) {
      return {
        success: false,
        platform: "vercel",
        error: "Failed to initialize Vercel client."
      };
    }

    try {
      const result = await client.deployProject(options.projectPath, options.projectName);
      return {
        success: true,
        platform: "vercel",
        deploymentId: result.deploymentId,
        deploymentUrl: result.url,
        status: "READY",
        message: `[OK] Deployed '${options.projectName}' to Vercel.`
      };
    } catch (err) {
      return {
        success: false,
        platform: "vercel",
        error: err instanceof Error ? err.message : "Vercel deployment failed"
      };
    }
  }

  async getStatus(projectName: string): Promise<ProviderStatusResult> {
    const client = await getVercelClient();
    if (!client) {
      return {
        success: false,
        platform: "vercel",
        status: "UNAUTHENTICATED",
        error: "Vercel not authenticated."
      };
    }
    try {
      const res = await client.getDeploymentStatus(projectName);
      return {
        success: true,
        platform: "vercel",
        status: res.status,
        url: res.url,
        id: res.id
      };
    } catch (err) {
      return {
        success: false,
        platform: "vercel",
        status: "ERROR",
        error: err instanceof Error ? err.message : "Status check failed"
      };
    }
  }

  async getLogs(projectName: string): Promise<ProviderLogsResult> {
    const client = await getVercelClient();
    if (!client) {
      return { success: false, platform: "vercel", error: "Vercel not authenticated." };
    }
    try {
      const status = await client.getDeploymentStatus(projectName);
      if (!status?.id) {
        return { success: false, platform: "vercel", error: "No deployment found." };
      }
      const events = await client.getDeploymentLogs(status.id);
      const logs = events.map((e: any) => e.text || JSON.stringify(e)).slice(-100);
      const errorMessage = logs.find((l: string) => l.toLowerCase().includes("error:"));
      return { success: true, platform: "vercel", logs, errorMessage };
    } catch (err) {
      return {
        success: false,
        platform: "vercel",
        error: err instanceof Error ? err.message : "Log fetch failed"
      };
    }
  }

  private async resolveProjectId(projectName: string): Promise<string | null> {
    const client = await getVercelClient();
    if (!client) return null;
    try {
      const project = await client["request"]("GET", `/v9/projects/${projectName}`);
      return project?.id || null;
    } catch {
      return null;
    }
  }

  async checkDomain(domain: string): Promise<{ available: boolean; domainName: string }> {
    const client = await getVercelClient();
    if (!client) return { available: true, domainName: domain };
    const status = await client.checkDomainStatus(domain);
    return { available: status.available, domainName: domain };
  }

  async addDomain(projectName: string, domain: string): Promise<ProviderDomainResult> {
    const client = await getVercelClient();
    if (!client) {
      return { success: false, platform: "vercel", domain, action: "added", message: "Vercel not authenticated.", error: "Unauthenticated" };
    }
    const projectId = await this.resolveProjectId(projectName);
    if (!projectId) {
      return { success: false, platform: "vercel", domain, action: "added", message: `Project '${projectName}' not found on Vercel.`, error: "Not found" };
    }
    await client.addProjectDomain(projectId, domain);
    return {
      success: true,
      platform: "vercel",
      domain,
      action: "added",
      dnsInstructions: domain.endsWith(".vercel.app") ? undefined : [`CNAME -> cname.vercel-dns.com`],
      message: `[OK] Domain '${domain}' added to Vercel project '${projectName}'.`
    };
  }

  async removeDomain(projectName: string, domain: string): Promise<ProviderDomainResult> {
    const client = await getVercelClient();
    if (!client) {
      return { success: false, platform: "vercel", domain, action: "removed", message: "Vercel not authenticated.", error: "Unauthenticated" };
    }
    const projectId = await this.resolveProjectId(projectName);
    if (!projectId) {
      return { success: false, platform: "vercel", domain, action: "removed", message: `Project '${projectName}' not found.`, error: "Not found" };
    }
    await client.removeProjectDomain(projectId, domain);
    return {
      success: true,
      platform: "vercel",
      domain,
      action: "removed",
      message: `[OK] Removed domain '${domain}' from Vercel project '${projectName}'.`
    };
  }

  async redirectDomain(projectName: string, oldDomain: string, newDomain: string): Promise<ProviderDomainResult> {
    const client = await getVercelClient();
    if (!client) {
      return { success: false, platform: "vercel", domain: oldDomain, action: "redirected", message: "Vercel not authenticated.", error: "Unauthenticated" };
    }
    const projectId = await this.resolveProjectId(projectName);
    if (!projectId) {
      return { success: false, platform: "vercel", domain: oldDomain, action: "redirected", message: `Project '${projectName}' not found.`, error: "Not found" };
    }
    await client.updateDomainRedirect(projectId, oldDomain, newDomain);
    return {
      success: true,
      platform: "vercel",
      domain: oldDomain,
      action: "redirected",
      message: `[OK] Redirected '${oldDomain}' (308) to '${newDomain}'.`
    };
  }

  async listEnvKeys(projectName: string): Promise<ProviderEnvListResult> {
    const client = await getVercelClient();
    if (!client) {
      return { success: false, platform: "vercel", keys: [], error: "Vercel not authenticated." };
    }
    const projectId = await this.resolveProjectId(projectName);
    if (!projectId) {
      return { success: false, platform: "vercel", keys: [], error: `Project '${projectName}' not found.` };
    }
    const envs = await client.getEnvironmentVariables(projectId);
    return { success: true, platform: "vercel", keys: envs.map((e: any) => e.key) };
  }

  async upsertEnvVar(projectName: string, key: string, value: string): Promise<boolean> {
    const client = await getVercelClient();
    if (!client) return false;
    const projectId = await this.resolveProjectId(projectName);
    if (!projectId) return false;
    await client.createEnvironmentVariable(projectId, key, value);
    return true;
  }

  async deleteProject(projectName: string): Promise<ProviderDeleteResult> {
    const client = await getVercelClient();
    if (!client) {
      return { success: false, platform: "vercel", message: "Vercel not authenticated.", error: "Unauthenticated" };
    }
    const projectId = await this.resolveProjectId(projectName);
    if (!projectId) {
      return { success: false, platform: "vercel", message: `Project '${projectName}' not found on Vercel.`, error: "Not found" };
    }
    await client.deleteProject(projectId);
    return { success: true, platform: "vercel", message: `Successfully deleted project '${projectName}' from Vercel.` };
  }
}
