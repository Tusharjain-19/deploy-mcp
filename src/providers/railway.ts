import { getPlatformCredentials } from "../utils/config.js";
import { execCli, extractUrl, isCliAvailable } from "./helpers.js";
import type {
  DeployProvider,
  PlatformInfo,
  ProviderDeleteResult,
  ProviderDeployOptions,
  ProviderDeployResult,
  ProviderDomainResult,
  ProviderLogsResult,
  ProviderStatusResult,
  TokenVerificationResult
} from "./types.js";

const RAILWAY_GRAPHQL = "https://backboard.railway.app/graphql/v2";

export const RAILWAY_INFO: PlatformInfo = {
  id: "railway",
  displayName: "Railway",
  shortLabel: "Railway",
  description: "Full-stack apps, APIs, workers, and static sites on Railway",
  category: "fullstack",
  tokenUrl: "https://railway.com/account/tokens",
  tokenName: "Railway API Token",
  cliCommand: "railway",
  supportsEnvSync: true,
  supportsDomains: true,
  requiresOutputDir: false,
  defaultOutputDirs: ["dist", "build"],
  defaultDomainSuffix: ".up.railway.app"
};

export class RailwayProvider implements DeployProvider {
  readonly id = "railway" as const;
  readonly info = RAILWAY_INFO;

  private async graphql(query: string, token: string, variables?: Record<string, any>): Promise<any> {
    const res = await fetch(RAILWAY_GRAPHQL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ query, variables })
    });
    const json = (await res.json()) as { data?: any; errors?: { message: string }[] };
    if (!res.ok || (json.errors && json.errors.length > 0)) {
      throw new Error(json.errors?.[0]?.message || `Railway API error (${res.status})`);
    }
    return json.data;
  }

  async isAuthenticated(): Promise<boolean> {
    const creds = await getPlatformCredentials("railway");
    if (creds.token) return true;
    if (await isCliAvailable("railway")) {
      const res = await execCli("railway", ["whoami"], process.cwd(), undefined, 10_000);
      return res.code === 0;
    }
    return false;
  }

  async verifyToken(token: string): Promise<TokenVerificationResult> {
    try {
      const data = await this.graphql("{ me { name email } }", token.trim());
      return {
        valid: true,
        accountName: data?.me?.name || data?.me?.email || "Railway User"
      };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : "Invalid Railway API token."
      };
    }
  }

  async deploy(options: ProviderDeployOptions): Promise<ProviderDeployResult> {
    const creds = await getPlatformCredentials("railway");
    const hasCli = await isCliAvailable("railway");
    const cmd = hasCli ? "railway" : "npx";

    const env: Record<string, string | undefined> = {
      RAILWAY_TOKEN: creds.token,
      RAILWAY_API_TOKEN: creds.token
    };

    try {
      const args = [
        ...(hasCli ? [] : ["--yes", "@railway/cli"]),
        "up",
        "--detach",
        ...(options.projectName ? ["--service", options.projectName] : [])
      ];

      let res = await execCli(cmd, args, options.projectPath, env, 300_000);
      if (res.code !== 0 && options.projectName) {
        // Retry without --service in case service flag isn't linked/initialized yet
        const fallbackArgs = [...(hasCli ? [] : ["--yes", "@railway/cli"]), "up", "--detach"];
        res = await execCli(cmd, fallbackArgs, options.projectPath, env, 300_000);
      }

      if (res.code !== 0) {
        return {
          success: false,
          platform: "railway",
          error: `Railway deploy failed:\n${res.combined}`
        };
      }

      const url =
        extractUrl(res.combined, /https:\/\/[a-zA-Z0-9-]+\.up\.railway\.app/) ||
        extractUrl(res.combined, /https:\/\/railway\.com\/project\/[^\s]+/);

      return {
        success: true,
        platform: "railway",
        deploymentId: options.projectName,
        deploymentUrl: url,
        status: "BUILDING",
        message: `[OK] Uploaded '${options.projectName}' to Railway.`
      };
    } catch (err) {
      return {
        success: false,
        platform: "railway",
        error: err instanceof Error ? err.message : "Railway deployment failed"
      };
    }
  }

  async getStatus(_projectName: string, projectPath?: string): Promise<ProviderStatusResult> {
    const creds = await getPlatformCredentials("railway");
    const hasCli = await isCliAvailable("railway");
    if (!hasCli && !creds.token) {
      return {
        success: false,
        platform: "railway",
        status: "UNAUTHENTICATED",
        error: "Railway token or CLI login required."
      };
    }

    try {
      const cmd = hasCli ? "railway" : "npx";
      const res = await execCli(
        cmd,
        [...(hasCli ? [] : ["--yes", "@railway/cli"]), "status", "--json"],
        projectPath || process.cwd(),
        { RAILWAY_TOKEN: creds.token, RAILWAY_API_TOKEN: creds.token },
        15_000
      );
      if (res.code !== 0) {
        return {
          success: false,
          platform: "railway",
          status: "UNKNOWN",
          error: res.combined
        };
      }
      return {
        success: true,
        platform: "railway",
        status: "READY",
        url: extractUrl(res.stdout, /https:\/\/[a-zA-Z0-9-]+\.up\.railway\.app/)
      };
    } catch (err) {
      return {
        success: false,
        platform: "railway",
        status: "ERROR",
        error: err instanceof Error ? err.message : "Railway status check failed"
      };
    }
  }

  async getLogs(_projectName: string, projectPath?: string): Promise<ProviderLogsResult> {
    const creds = await getPlatformCredentials("railway");
    const hasCli = await isCliAvailable("railway");
    try {
      const cmd = hasCli ? "railway" : "npx";
      const res = await execCli(
        cmd,
        [...(hasCli ? [] : ["--yes", "@railway/cli"]), "logs", "--deployment"],
        projectPath || process.cwd(),
        { RAILWAY_TOKEN: creds.token, RAILWAY_API_TOKEN: creds.token },
        20_000
      );
      const logs = res.combined.split("\n").filter(Boolean).slice(-100);
      return {
        success: res.code === 0,
        platform: "railway",
        logs,
        error: res.code === 0 ? undefined : res.combined
      };
    } catch (err) {
      return {
        success: false,
        platform: "railway",
        error: err instanceof Error ? err.message : "Failed to fetch Railway logs"
      };
    }
  }

  async addDomain(_projectName: string, domain: string, projectPath?: string): Promise<ProviderDomainResult> {
    const creds = await getPlatformCredentials("railway");
    const hasCli = await isCliAvailable("railway");
    const cmd = hasCli ? "railway" : "npx";
    const res = await execCli(
      cmd,
      [...(hasCli ? [] : ["--yes", "@railway/cli"]), "domain", domain],
      projectPath || process.cwd(),
      { RAILWAY_TOKEN: creds.token, RAILWAY_API_TOKEN: creds.token },
      30_000
    );
    if (res.code !== 0) {
      return {
        success: false,
        platform: "railway",
        domain,
        action: "added",
        message: `Railway domain command failed: ${res.combined}`,
        error: res.combined
      };
    }
    return {
      success: true,
      platform: "railway",
      domain,
      action: "added",
      dnsInstructions: ["Verify the CNAME target printed in Railway dashboard/CLI."],
      message: `[OK] Added domain '${domain}' on Railway.\n${res.stdout}`.trim()
    };
  }

  async upsertEnvVar(_projectName: string, key: string, value: string): Promise<boolean> {
    const creds = await getPlatformCredentials("railway");
    const hasCli = await isCliAvailable("railway");
    const cmd = hasCli ? "railway" : "npx";
    const res = await execCli(
      cmd,
      [...(hasCli ? [] : ["--yes", "@railway/cli"]), "variables", "--set", `${key}=${value}`],
      process.cwd(),
      { RAILWAY_TOKEN: creds.token, RAILWAY_API_TOKEN: creds.token },
      20_000
    );
    return res.code === 0;
  }

  async deleteProject(projectName: string): Promise<ProviderDeleteResult> {
    const creds = await getPlatformCredentials("railway");
    if (!creds.token) {
      return { success: false, platform: "railway", message: "Railway API token required.", error: "Unauthenticated" };
    }
    const data = await this.graphql("{ projects { edges { node { id name } } } }", creds.token);
    const match = data?.projects?.edges?.find((e: any) => e.node?.name?.toLowerCase() === projectName.toLowerCase());
    if (!match?.node?.id) {
      return { success: false, platform: "railway", message: `Railway project '${projectName}' not found.`, error: "Not found" };
    }
    await this.graphql(
      "mutation($id: String!) { projectDelete(id: $id) }",
      creds.token,
      { id: match.node.id }
    );
    return { success: true, platform: "railway", message: `Deleted Railway project '${projectName}'.` };
  }
}
