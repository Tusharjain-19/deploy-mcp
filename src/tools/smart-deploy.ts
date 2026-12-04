import { getVercelClient } from "../vercel/client.js";
import { getDefaultPlatform, getProjectConfig, getVercelToken } from "../utils/config.js";
import { diagnoseBuildFailure } from "./diagnose.js";
import { gitStatus } from "./git.js";
import { deployProject } from "./multi-deploy.js";
import { securityAudit } from "./security-workflow.js";
import { normalizePlatform } from "../providers/registry.js";
import type { DeployPlatform } from "../providers/types.js";

export interface SmartDeployResult {
  success: boolean;
  platform?: DeployPlatform;
  deploymentId?: string;
  deploymentUrl?: string;
  status?: string;
  versionControlSummary?: {
    uncommittedChangesCount: number;
    changedFiles: string[];
    suggestedCommitMessage?: string;
    aiPromptSuggestion?: string;
  };
  // Populated only on failure
  failed?: boolean;
  failureLogs?: string[];
  diagnosis?: {
    errorType: string;
    file?: string;
    line?: number;
    issue: string;
    suggestion: string;
    relevantLogs?: string[];
  };
  aiInstruction?: string;
  error?: string;
}

/**
 * Smart Deploy: Deploys to the chosen platform (Vercel, Cloudflare Pages, GitHub Pages,
 * Netlify, Railway, or Render), polls until terminal state when supported,
 * inspects uncommitted git changes, and on failure diagnoses the error
 * so the AI model can understand and fix it.
 *
 * Secret values are NEVER included in the response.
 */
export async function smartDeploy(
  projectPath: string,
  projectName: string,
  maxPollSeconds: number = 180,
  platform?: string,
  outputDir?: string,
  buildCommand?: string,
  branch?: string
): Promise<SmartDeployResult> {
  try {
    // 0. Inspect Git Status & Uncommitted Changes
    let versionControlSummary: SmartDeployResult["versionControlSummary"] = undefined;
    try {
      const gitRes = await gitStatus(projectPath);
      if (gitRes.hasRepository && gitRes.uncommittedChanges && gitRes.uncommittedChanges > 0) {
        versionControlSummary = {
          uncommittedChangesCount: gitRes.uncommittedChanges,
          changedFiles: gitRes.files || [],
          suggestedCommitMessage: gitRes.suggestedCommitMessage,
          aiPromptSuggestion: `Ask user: "I noticed you modified ${gitRes.files?.length || 0} file(s) (${(gitRes.files || []).slice(0, 3).join(", ")}). Should I commit these updates with message '${gitRes.suggestedCommitMessage}'?"`
        };
      }
    } catch {
      // Ignore git errors if directory isn't a git repo
    }

    // Resolve target platform (explicit -> project saved -> global default -> vercel)
    let resolvedPlatform: DeployPlatform | null = null;
    if (platform) {
      resolvedPlatform = normalizePlatform(platform);
      if (!resolvedPlatform) {
        return {
          success: false,
          error: `Unsupported platform '${platform}'. Supported: vercel, cloudflare-pages, github-pages, netlify, railway, render.`
        };
      }
    } else {
      const saved = await getProjectConfig(projectPath);
      resolvedPlatform = saved?.platform || (await getDefaultPlatform()) || "vercel";
    }

    // Route non-Vercel platforms through the multi-platform provider pipeline
    if (resolvedPlatform !== "vercel") {
      const res = await deployProject({
        projectPath,
        projectName,
        platform: resolvedPlatform,
        outputDir,
        buildCommand,
        branch
      });

      if (res.securityBlocked) {
        return {
          success: false,
          failed: true,
          platform: resolvedPlatform,
          versionControlSummary,
          aiInstruction: res.aiInstruction,
          error: res.error
        };
      }

      if (res.success) {
        return {
          success: true,
          platform: resolvedPlatform,
          deploymentId: res.deploymentId,
          deploymentUrl: res.deploymentUrl,
          status: res.status || "READY",
          versionControlSummary
        };
      }

      const errorLines = (res.error || "Deployment failed").split("\n").filter(Boolean);
      const diagnosis = await diagnoseBuildFailure(errorLines);
      return {
        success: false,
        failed: true,
        platform: resolvedPlatform,
        failureLogs: errorLines.slice(-50),
        diagnosis,
        versionControlSummary,
        aiInstruction: buildAiInstruction(diagnosis, errorLines, projectName),
        error: res.error
      };
    }

    // For Vercel, also enforce security audit (code secret scan + .env tracking) before upload
    const vercelAudit = await securityAudit(projectPath);
    if (!vercelAudit.safeToDeploy) {
      return {
        success: false,
        failed: true,
        platform: "vercel",
        versionControlSummary,
        aiInstruction: vercelAudit.aiWarningPrompt,
        error: vercelAudit.summary
      };
    }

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
      return { success: false, platform: "vercel", error: "Failed to initialize Vercel client." };
    }

    // 1. Trigger the deployment
    let deploymentId: string;
    let deploymentUrl: string;
    try {
      const result = await client.deployProject(projectPath, projectName);
      deploymentId = result.deploymentId;
      deploymentUrl = result.url;
    } catch (err) {
      return {
        success: false,
        failed: true,
        versionControlSummary,
        error: err instanceof Error ? err.message : "Deployment trigger failed."
      };
    }

    // 2. Poll for terminal state (READY or ERROR)
    const pollInterval = 5000; // 5s
    const maxPolls = Math.ceil((maxPollSeconds * 1000) / pollInterval);
    let status = "BUILDING";

    for (let i = 0; i < maxPolls; i++) {
      await new Promise(r => setTimeout(r, pollInterval));
      try {
        const statusResult = await client.getDeploymentStatus(projectName);
        status = statusResult.status;
        if (statusResult.url) deploymentUrl = statusResult.url;
        if (status === "READY") break;
        if (status === "ERROR" || status === "CANCELLED") break;
      } catch {
        // Swallow poll errors, keep trying
      }
    }

    // 3. SUCCESS path
    if (status === "READY") {
      return {
        success: true,
        deploymentId,
        deploymentUrl,
        status: "READY",
        versionControlSummary
      };
    }

    // 4. FAILURE path: auto-fetch logs and diagnose
    let failureLogs: string[] = [];
    try {
      const events = await client.getDeploymentLogs(deploymentId);
      failureLogs = events
        .map((e: any) => e.text || JSON.stringify(e))
        .filter(Boolean);
    } catch {
      failureLogs = ["(Could not retrieve deployment logs)"];
    }

    const diagnosis = await diagnoseBuildFailure(failureLogs);

    // Build a rich AI instruction prompt
    const aiInstruction = buildAiInstruction(diagnosis, failureLogs, projectName);

    return {
      success: false,
      failed: true,
      deploymentId,
      status,
      failureLogs: failureLogs.slice(-50), // Last 50 lines for context
      diagnosis,
      versionControlSummary,
      aiInstruction
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Smart deploy failed unexpectedly."
    };
  }
}

/**
 * Builds a clear, actionable message for the AI model to act on.
 */
function buildAiInstruction(
  diagnosis: Awaited<ReturnType<typeof diagnoseBuildFailure>>,
  logs: string[],
  projectName: string
): string {
  const lines = [
    `[FAILED] Deployment of "${projectName}" failed.`,
    ``,
    `[ERROR TYPE] ${diagnosis.errorType}`,
    `[ISSUE] ${diagnosis.issue}`,
    `[SUGGESTION] ${diagnosis.suggestion}`,
    ``
  ];

  if (diagnosis.file) {
    lines.push(`[FILE] ${diagnosis.file}${diagnosis.line ? ` (line ${diagnosis.line})` : ""}`);
  }

  if (diagnosis.relevantLogs && diagnosis.relevantLogs.length > 0) {
    lines.push(``, `[LOGS] Relevant Log Lines:`);
    diagnosis.relevantLogs.slice(0, 10).forEach(l => lines.push(`  ${l}`));
  }

  lines.push(
    ``,
    `[ACTION] AI Remediation Required:`,
    `  1. Inspect the file(s) mentioned above`,
    `  2. Apply the suggested fix`,
    `  3. Call smart_deploy again to redeploy`,
    ``,
    `[SECURITY] Do NOT expose any secret values when fixing this issue.`
  );

  return lines.join("\n");
}
