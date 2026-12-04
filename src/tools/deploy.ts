import { getVercelClient } from "../vercel/client.js";
import { getVercelToken } from "../utils/config.js";
import { getProvider, normalizePlatform } from "../providers/registry.js";

export interface DeploymentResult {
  success: boolean;
  platform?: string;
  deploymentId?: string;
  deploymentUrl?: string;
  status?: string;
  error?: string;
}

export async function deployToVercel(
  projectPath: string,
  projectName: string
): Promise<DeploymentResult> {
  try {
    // Check if token exists
    const token = await getVercelToken();
    if (!token) {
      return {
        success: false,
        error: "Vercel not authenticated. Run 'npx deploy-mcp setup' first."
      };
    }

    // Get Vercel client
    const client = await getVercelClient();
    if (!client) {
      return {
        success: false,
        error: "Failed to initialize Vercel client"
      };
    }

    // Deploy
    const result = await client.deployProject(projectPath, projectName);

    return {
      success: true,
      deploymentId: result.deploymentId,
      deploymentUrl: result.url
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Deployment failed"
    };
  }
}

export async function getDeploymentStatus(
  projectName: string,
  platform?: string,
  projectPath?: string
): Promise<DeploymentResult> {
  if (platform) {
    const resolved = normalizePlatform(platform);
    if (!resolved) {
      return {
        success: false,
        error: `Unsupported platform '${platform}'.`
      };
    }
    if (resolved !== "vercel") {
      const provider = getProvider(resolved);
      const status = await provider.getStatus(projectName, projectPath);
      return {
        success: status.success,
        platform: resolved,
        deploymentId: status.id,
        status: status.status,
        deploymentUrl: status.url,
        error: status.error
      };
    }
  }

  try {
    const client = await getVercelClient();
    if (!client) {
      return {
        success: false,
        error: "Vercel not authenticated"
      };
    }

    const result = await client.getDeploymentStatus(projectName);

    return {
      success: true,
      platform: "vercel",
      status: result.status,
      deploymentUrl: result.url
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Status check failed"
    };
  }
}
