import { getPlatformCredentials } from "../utils/config.js";
import { slugifyProjectName } from "./helpers.js";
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

const RENDER_API_BASE = "https://api.render.com/v1";

export const RENDER_INFO: PlatformInfo = {
  id: "render",
  displayName: "Render",
  shortLabel: "Render",
  description: "Web services, static sites, and background workers via Render API / Deploy Hook",
  category: "both",
  tokenUrl: "https://dashboard.render.com/u/settings#api-keys",
  tokenName: "Render API Key (or Deploy Hook URL)",
  supportsEnvSync: true,
  supportsDomains: true,
  requiresOutputDir: false,
  defaultOutputDirs: ["dist", "build", "out"],
  defaultDomainSuffix: ".onrender.com"
};

export class RenderProvider implements DeployProvider {
  readonly id = "render" as const;
  readonly info = RENDER_INFO;

  private async renderRequest(method: string, endpoint: string, token: string, body?: any): Promise<any> {
    const res = await fetch(`${RENDER_API_BASE}${endpoint}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: body ? JSON.stringify(body) : undefined
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Render API error (${res.status}): ${text || res.statusText}`);
    }
    if (res.status === 204) return {};
    return res.json();
  }

  async isAuthenticated(): Promise<boolean> {
    const creds = await getPlatformCredentials("render");
    return Boolean(creds.token || creds.deployHookUrl);
  }

  async verifyToken(token: string, extra?: Record<string, string>): Promise<TokenVerificationResult> {
    const clean = token.trim();
    if (clean.startsWith("https://api.render.com/deploy/")) {
      return {
        valid: true,
        accountName: "Render Deploy Hook",
        extra: { deployHookUrl: clean }
      };
    }

    try {
      const owners = (await this.renderRequest("GET", "/owners?limit=5", clean)) as any[];
      const firstOwner = owners?.[0]?.owner || owners?.[0];
      return {
        valid: true,
        accountName: firstOwner?.name || firstOwner?.email || "Render Account",
        extra: {
          ...(extra || {}),
          ...(firstOwner?.id ? { ownerId: firstOwner.id } : {})
        }
      };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : "Invalid Render API Key."
      };
    }
  }

  private async findService(projectName: string, token: string, savedServiceId?: string): Promise<any | null> {
    if (savedServiceId) {
      try {
        return await this.renderRequest("GET", `/services/${savedServiceId}`, token);
      } catch {
        // Fallback to list search
      }
    }
    const slug = slugifyProjectName(projectName);
    const services = (await this.renderRequest("GET", `/services?limit=50`, token)) as any[];
    const match = services.find((item) => {
      const svc = item.service || item;
      return (
        svc.name?.toLowerCase() === projectName.toLowerCase() ||
        svc.name?.toLowerCase() === slug
      );
    });
    return match ? match.service || match : null;
  }

  async deploy(options: ProviderDeployOptions): Promise<ProviderDeployResult> {
    const creds = await getPlatformCredentials("render");

    if (creds.deployHookUrl && !creds.token) {
      try {
        const res = await fetch(creds.deployHookUrl, { method: "POST" });
        if (!res.ok) {
          return {
            success: false,
            platform: "render",
            error: `Render deploy hook returned HTTP ${res.status}`
          };
        }
        return {
          success: true,
          platform: "render",
          status: "BUILDING",
          message: `[OK] Triggered Render Deploy Hook for '${options.projectName}'.`
        };
      } catch (err) {
        return {
          success: false,
          platform: "render",
          error: err instanceof Error ? err.message : "Render deploy hook failed"
        };
      }
    }

    if (!creds.token) {
      return {
        success: false,
        platform: "render",
        error: "Render not authenticated. Run 'npx deploymcp setup' and enter your Render API Key or Deploy Hook URL."
      };
    }

    try {
      const service = await this.findService(options.projectName, creds.token, creds.serviceId);
      if (!service) {
        return {
          success: false,
          platform: "render",
          error: `Render service '${options.projectName}' not found on your Render account. Create the service once in Render Dashboard (or configure a Render Deploy Hook URL via 'npx deploymcp setup') and re-run deploy.`
        };
      }

      const deploy = await this.renderRequest("POST", `/services/${service.id}/deploys`, creds.token, {
        clearCache: "do_not_clear"
      });
      const serviceUrl = service.serviceDetails?.url || `https://${service.slug || service.name}.onrender.com`;

      return {
        success: true,
        platform: "render",
        deploymentId: deploy?.id || service.id,
        deploymentUrl: serviceUrl,
        status: "BUILDING",
        message: `[OK] Triggered Render deployment for '${service.name}'.`
      };
    } catch (err) {
      return {
        success: false,
        platform: "render",
        error: err instanceof Error ? err.message : "Render deployment failed"
      };
    }
  }

  async getStatus(projectName: string): Promise<ProviderStatusResult> {
    const creds = await getPlatformCredentials("render");
    if (!creds.token) {
      return {
        success: false,
        platform: "render",
        status: "UNAUTHENTICATED",
        error: "Render API Key required to check deployment status."
      };
    }

    try {
      const service = await this.findService(projectName, creds.token, creds.serviceId);
      if (!service) {
        return { success: true, platform: "render", status: "NOT_FOUND" };
      }

      const deploys = (await this.renderRequest(
        "GET",
        `/services/${service.id}/deploys?limit=1`,
        creds.token
      )) as any[];
      const latest = deploys?.[0]?.deploy || deploys?.[0];
      if (!latest) {
        return { success: true, platform: "render", status: "NO_DEPLOYMENTS" };
      }

      const mapped =
        latest.status === "live"
          ? "READY"
          : latest.status === "build_failed" || latest.status === "update_failed" || latest.status === "canceled"
          ? "ERROR"
          : "BUILDING";

      return {
        success: true,
        platform: "render",
        status: mapped,
        url: service.serviceDetails?.url || `https://${service.slug || service.name}.onrender.com`,
        id: latest.id
      };
    } catch (err) {
      return {
        success: false,
        platform: "render",
        status: "ERROR",
        error: err instanceof Error ? err.message : "Render status check failed"
      };
    }
  }

  async getLogs(projectName: string): Promise<ProviderLogsResult> {
    const creds = await getPlatformCredentials("render");
    if (!creds.token) {
      return { success: false, platform: "render", error: "Render API Key required to fetch logs." };
    }

    try {
      const service = await this.findService(projectName, creds.token, creds.serviceId);
      if (!service) {
        return { success: false, platform: "render", error: `Render service '${projectName}' not found.` };
      }
      const res = await this.renderRequest(
        "GET",
        `/logs?ownerId=${encodeURIComponent(service.ownerId)}&resource=${encodeURIComponent(service.id)}&limit=100`,
        creds.token
      );
      const logs: string[] = Array.isArray(res?.logs)
        ? res.logs.map((entry: any) => entry.message || JSON.stringify(entry))
        : [];
      return { success: true, platform: "render", logs };
    } catch (err) {
      return {
        success: false,
        platform: "render",
        error: err instanceof Error ? err.message : "Render log fetch failed"
      };
    }
  }

  async addDomain(projectName: string, domain: string): Promise<ProviderDomainResult> {
    const creds = await getPlatformCredentials("render");
    if (!creds.token) {
      return { success: false, platform: "render", domain, action: "added", message: "Render API Key required.", error: "Unauthenticated" };
    }
    const service = await this.findService(projectName, creds.token, creds.serviceId);
    if (!service) {
      return { success: false, platform: "render", domain, action: "added", message: `Render service '${projectName}' not found.`, error: "Not found" };
    }
    await this.renderRequest("POST", `/services/${service.id}/custom-domains`, creds.token, { name: domain });
    return {
      success: true,
      platform: "render",
      domain,
      action: "added",
      dnsInstructions: [`CNAME -> ${service.slug || service.name}.onrender.com`],
      message: `[OK] Added custom domain '${domain}' to Render service '${service.name}'.`
    };
  }

  async removeDomain(projectName: string, domain: string): Promise<ProviderDomainResult> {
    const creds = await getPlatformCredentials("render");
    if (!creds.token) {
      return { success: false, platform: "render", domain, action: "removed", message: "Render API Key required.", error: "Unauthenticated" };
    }
    const service = await this.findService(projectName, creds.token, creds.serviceId);
    if (!service) {
      return { success: false, platform: "render", domain, action: "removed", message: `Render service '${projectName}' not found.`, error: "Not found" };
    }
    await this.renderRequest("DELETE", `/services/${service.id}/custom-domains/${encodeURIComponent(domain)}`, creds.token);
    return {
      success: true,
      platform: "render",
      domain,
      action: "removed",
      message: `[OK] Removed custom domain '${domain}' from Render service '${service.name}'.`
    };
  }

  async listEnvKeys(projectName: string): Promise<ProviderEnvListResult> {
    const creds = await getPlatformCredentials("render");
    if (!creds.token) {
      return { success: false, platform: "render", keys: [], error: "Render API Key required." };
    }
    const service = await this.findService(projectName, creds.token, creds.serviceId);
    if (!service) {
      return { success: false, platform: "render", keys: [], error: `Service '${projectName}' not found.` };
    }
    const envVars = (await this.renderRequest("GET", `/services/${service.id}/env-vars`, creds.token)) as any[];
    return {
      success: true,
      platform: "render",
      keys: envVars.map((item) => (item.envVar || item).key)
    };
  }

  async upsertEnvVar(projectName: string, key: string, value: string): Promise<boolean> {
    const creds = await getPlatformCredentials("render");
    if (!creds.token) return false;
    const service = await this.findService(projectName, creds.token, creds.serviceId);
    if (!service) return false;
    await this.renderRequest("PUT", `/services/${service.id}/env-vars/${encodeURIComponent(key)}`, creds.token, {
      value
    });
    return true;
  }

  async deleteProject(projectName: string): Promise<ProviderDeleteResult> {
    const creds = await getPlatformCredentials("render");
    if (!creds.token) {
      return { success: false, platform: "render", message: "Render API Key required.", error: "Unauthenticated" };
    }
    const service = await this.findService(projectName, creds.token, creds.serviceId);
    if (!service) {
      return { success: false, platform: "render", message: `Render service '${projectName}' not found.`, error: "Not found" };
    }
    await this.renderRequest("DELETE", `/services/${service.id}`, creds.token);
    return { success: true, platform: "render", message: `Deleted Render service '${service.name}'.` };
  }
}
