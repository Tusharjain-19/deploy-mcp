import {
  getDefaultPlatform,
  getProjectConfig,
  setProjectConfig
} from "../utils/config.js";
import { ValidationError } from "../utils/errors.js";
import { checkEnvLeak, gitCommitAndPush, gitStatus } from "./git.js";
import { ensureSafeGitignore, securityAudit } from "./security-workflow.js";
import type { SecurityAuditResult } from "../utils/secret-scanner.js";
import {
  ALL_PLATFORMS,
  getPlatformAuthStatuses,
  getProvider,
  normalizePlatform
} from "../providers/registry.js";
import type { DeployPlatform, ProviderDeployResult } from "../providers/types.js";

export interface ListPlatformsResult {
  platforms: {
    id: DeployPlatform;
    displayName: string;
    description: string;
    category: string;
    authenticated: boolean;
    tokenUrl: string;
    supportsEnvSync: boolean;
    supportsDomains: boolean;
  }[];
  defaultPlatform: DeployPlatform | null;
  projectSavedPlatform: DeployPlatform | null;
}

export async function listPlatformsTool(projectPath?: string): Promise<ListPlatformsResult> {
  const [statuses, defaultPlatform, savedProject] = await Promise.all([
    getPlatformAuthStatuses(projectPath),
    getDefaultPlatform(),
    projectPath ? getProjectConfig(projectPath) : Promise.resolve(null)
  ]);

  return {
    platforms: statuses.map((s) => ({
      id: s.platform.id,
      displayName: s.platform.displayName,
      description: s.platform.description,
      category: s.platform.category,
      authenticated: s.authenticated,
      tokenUrl: s.platform.tokenUrl,
      supportsEnvSync: s.platform.supportsEnvSync,
      supportsDomains: s.platform.supportsDomains
    })),
    defaultPlatform,
    projectSavedPlatform: savedProject?.platform || null
  };
}

export interface MultiDeployInput {
  projectPath: string;
  projectName: string;
  platform?: string;
  outputDir?: string;
  buildCommand?: string;
  branch?: string;
}

export interface MultiDeployResult extends Partial<ProviderDeployResult> {
  success: boolean;
  needsPlatformSelection?: boolean;
  securityBlocked?: boolean;
  securityAudit?: SecurityAuditResult;
  availablePlatforms?: ListPlatformsResult["platforms"];
  aiInstruction?: string;
  error?: string;
}

export async function deployProject(input: MultiDeployInput): Promise<MultiDeployResult> {
  const { projectPath, projectName, outputDir, buildCommand, branch } = input;

  let resolvedPlatform: DeployPlatform | null = null;

  if (input.platform) {
    resolvedPlatform = normalizePlatform(input.platform);
    if (!resolvedPlatform) {
      throw new ValidationError(
        "platform",
        `Unsupported platform '${input.platform}'. Supported: ${ALL_PLATFORMS.join(", ")}`
      );
    }
  } else {
    const saved = await getProjectConfig(projectPath);
    resolvedPlatform = saved?.platform || (await getDefaultPlatform());
  }

  if (!resolvedPlatform) {
    const overview = await listPlatformsTool(projectPath);
    return {
      success: false,
      needsPlatformSelection: true,
      availablePlatforms: overview.platforms,
      aiInstruction:
        "No deployment platform was specified or saved for this project. Ask the user which platform they want to deploy to (vercel, cloudflare-pages, github-pages, netlify, railway, or render) and call deploy_project again with their chosen 'platform'.",
      error: "Platform selection required."
    };
  }

  const provider = getProvider(resolvedPlatform);
  const authed = await provider.isAuthenticated(projectPath);
  if (!authed) {
    return {
      success: false,
      platform: resolvedPlatform,
      error: `${provider.info.displayName} is not authenticated. Ask the user to run 'npx deploymcp setup' or 'npx deploymcp deploy' in their terminal (token URL: ${provider.info.tokenUrl}).`
    };
  }

  // Security Gate: scan code for hardcoded API keys + tracked .env files before any upload
  const audit = await securityAudit(projectPath);
  if (!audit.safeToDeploy) {
    return {
      success: false,
      platform: resolvedPlatform,
      securityBlocked: true,
      securityAudit: audit,
      aiInstruction: audit.aiWarningPrompt,
      error: audit.summary
    };
  }

  // Ensure .gitignore protects .env files if a git repo exists
  if (audit.gitignoreMissingEnv) {
    await ensureSafeGitignore(projectPath);
  }

  const result = await provider.deploy({
    projectPath,
    projectName,
    outputDir,
    buildCommand,
    branch,
    production: true
  });

  if (result.success) {
    await setProjectConfig(projectPath, {
      platform: resolvedPlatform,
      projectName,
      outputDir,
      buildCommand,
      branch,
      url: result.deploymentUrl
    });
  }

  return result;
}

export interface UpdateAndDeployInput extends MultiDeployInput {
  autoCommit?: boolean;
  commitMessage?: string;
}

export interface UpdateAndDeployResult extends MultiDeployResult {
  gitCommitted?: boolean;
  commitHash?: string;
}

export async function updateAndDeploy(input: UpdateAndDeployInput): Promise<UpdateAndDeployResult> {
  const { projectPath, autoCommit = false, commitMessage } = input;

  // 1. Security Gate: scan source code for hardcoded API keys & tracked .env BEFORE committing/pushing
  const audit = await securityAudit(projectPath);
  if (!audit.safeToDeploy) {
    return {
      success: false,
      securityBlocked: true,
      securityAudit: audit,
      aiInstruction: audit.aiWarningPrompt,
      error: audit.summary
    };
  }

  if (audit.gitignoreMissingEnv) {
    await ensureSafeGitignore(projectPath);
  }

  const leak = await checkEnvLeak(projectPath);
  if (leak.leakDetected) {
    return {
      success: false,
      error: `Tracked .env file(s) detected in Git: ${leak.trackedFiles.join(", ")}. Remove them before updating.`
    };
  }

  let gitCommitted = false;
  let commitHash: string | undefined;

  if (autoCommit) {
    const status = await gitStatus(projectPath);
    if (status.hasRepository && status.uncommittedChanges && status.uncommittedChanges > 0) {
      const msg = commitMessage || status.suggestedCommitMessage || "chore: update and redeploy";
      const pushRes = await gitCommitAndPush(projectPath, msg);
      if (!pushRes.success) {
        return {
          success: false,
          error: `Git commit/push failed before redeploy: ${pushRes.error}`
        };
      }
      gitCommitted = true;
      commitHash = pushRes.commitHash;
    }
  }

  const deployRes = await deployProject(input);
  return {
    ...deployRes,
    gitCommitted,
    commitHash
  };
}
