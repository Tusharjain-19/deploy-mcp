import { spawn } from "child_process";
import path from "path";
import { fileExists } from "../utils/filesystem.js";
import { getDefaultPlatform, getProjectConfig } from "../utils/config.js";
import { getProvider } from "../providers/registry.js";

export interface GitStatusResult {
  hasRepository: boolean;
  branch?: string;
  uncommittedChanges?: number;
  files?: string[];
  suggestedCommitMessage?: string;
}

export interface GitPushDeployOptions {
  deployToPlatform?: boolean;
  platform?: string;
  projectName?: string;
  outputDir?: string;
  buildCommand?: string;
  branch?: string;
}

export interface ConfiguredPlatformInfo {
  platform: string;
  displayName: string;
  projectName?: string;
  liveUrl?: string;
  authenticated: boolean;
}

export interface GitCommitPushResult {
  success: boolean;
  commitHash?: string;
  githubPushed?: boolean;
  platformDeployed?: boolean;
  askUserToUpdateWebsite?: boolean;
  configuredPlatform?: ConfiguredPlatformInfo | null;
  deploymentResult?: unknown;
  aiInstruction?: string;
  error?: string;
}

export async function buildPostPushWebsiteFollowUp(
  projectPath: string,
  commitHash?: string
): Promise<{
  askUserToUpdateWebsite: boolean;
  configuredPlatform: ConfiguredPlatformInfo | null;
  aiInstruction: string;
}> {
  const saved = await getProjectConfig(projectPath).catch(() => null);
  const globalDefault = await getDefaultPlatform().catch(() => null);
  const targetPlatform = saved?.platform || globalDefault || null;
  const commitTag = commitHash ? ` (${commitHash})` : "";

  if (targetPlatform) {
    const provider = getProvider(targetPlatform);
    const authenticated = await provider.isAuthenticated(projectPath).catch(() => false);
    const urlNote = saved?.url ? ` (${saved.url})` : "";
    return {
      askUserToUpdateWebsite: true,
      configuredPlatform: {
        platform: targetPlatform,
        displayName: provider.info.displayName,
        projectName: saved?.projectName,
        liveUrl: saved?.url,
        authenticated
      },
      aiInstruction: `Code was pushed to GitHub${commitTag}. Ask the user: "Code is pushed to GitHub. Do you want me to also update and deploy the live website on ${provider.info.displayName}${urlNote}?" If they agree, call update_and_deploy or git_commit_and_push with deployToPlatform: true.`
    };
  }

  return {
    askUserToUpdateWebsite: true,
    configuredPlatform: null,
    aiInstruction: `Code was pushed to GitHub${commitTag}. Ask the user: "Code is pushed to GitHub. Do you want me to also deploy or update the live website on a hosting platform (Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, or Render)?" If they say yes, ask which platform if needed and call deploy_project or update_and_deploy.`
  };
}

async function runGitCommand(args: string[], cwd: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn("git", args, { cwd });
    let output = "";
    
    child.stdout.on("data", data => { output += data.toString(); });
    
    child.on("close", code => {
      if (code === 0) resolve(output.trim());
      else reject(new Error(`Git command failed with code ${code}`));
    });
    
    child.on("error", err => reject(err));
  });
}

export function generateSuggestedCommitMessage(files: string[]): string {
  if (files.length === 0) return "feat: update website";

  const lowerFiles = files.map(f => f.toLowerCase());

  if (lowerFiles.some(f => f.includes("package.json") || f.includes("package-lock.json"))) {
    return "chore: update project configuration and dependencies";
  }
  if (lowerFiles.some(f => f.endsWith(".css") || f.endsWith(".scss") || f.includes("style") || f.includes("layout"))) {
    return "style: update website styling and UI layout";
  }
  if (lowerFiles.some(f => f.endsWith(".tsx") || f.endsWith(".jsx") || f.endsWith(".vue") || f.endsWith(".html"))) {
    return "feat: update website pages and UI components";
  }
  return `feat: update ${files.slice(0, 3).map(f => path.basename(f)).join(", ")}`;
}

export async function gitStatus(projectPath: string): Promise<GitStatusResult> {
  try {
    const gitPath = path.join(projectPath, ".git");
    if (!(await fileExists(gitPath))) {
      return { hasRepository: false };
    }

    const branch = await runGitCommand(["rev-parse", "--abbrev-ref", "HEAD"], projectPath);
    const statusOutput = await runGitCommand(["status", "--porcelain"], projectPath);
    
    const files = statusOutput.split('\n').filter(Boolean).map(line => line.substring(3));
    const suggestedCommitMessage = generateSuggestedCommitMessage(files);

    return {
      hasRepository: true,
      branch,
      uncommittedChanges: files.length,
      files,
      suggestedCommitMessage
    };
  } catch (error) {
    return { hasRepository: false };
  }
}

export async function gitCommitAndPush(
  projectPath: string,
  message: string,
  options?: GitPushDeployOptions
): Promise<GitCommitPushResult> {
  try {
    if (options?.deployToPlatform) {
      const [{ securityAudit, ensureSafeGitignore }, leak] = await Promise.all([
        import("./security-workflow.js"),
        checkEnvLeak(projectPath)
      ]);
      const audit = await securityAudit(projectPath);
      if (!audit.safeToDeploy) {
        return {
          success: false,
          githubPushed: false,
          platformDeployed: false,
          aiInstruction: audit.aiWarningPrompt,
          error: audit.summary
        };
      }
      if (audit.gitignoreMissingEnv) {
        await ensureSafeGitignore(projectPath);
      }
      if (leak.leakDetected) {
        return {
          success: false,
          githubPushed: false,
          platformDeployed: false,
          error: `Tracked .env file(s) detected in Git: ${leak.trackedFiles.join(", ")}. Remove them before pushing.`
        };
      }
    }

    const status = await gitStatus(projectPath);

    if (status.hasRepository && (!status.uncommittedChanges || status.uncommittedChanges === 0)) {
      // Nothing new to commit; push any pending local commits
      const commitHash = await runGitCommand(["rev-parse", "--short", "HEAD"], projectPath);
      await runGitCommand(["push"], projectPath);
      const followUp = await buildPostPushWebsiteFollowUp(projectPath, commitHash);

      if (options?.deployToPlatform) {
        const { deployProject } = await import("./multi-deploy.js");
        const projectName =
          options.projectName ||
          followUp.configuredPlatform?.projectName ||
          path.basename(path.resolve(projectPath));
        const deployRes = await deployProject({
          projectPath,
          projectName,
          platform: options.platform,
          outputDir: options.outputDir,
          buildCommand: options.buildCommand,
          branch: options.branch
        });
        return {
          success: deployRes.success,
          commitHash,
          githubPushed: true,
          platformDeployed: deployRes.success,
          askUserToUpdateWebsite: !deployRes.success,
          configuredPlatform: followUp.configuredPlatform,
          deploymentResult: deployRes,
          aiInstruction: deployRes.success
            ? `Code pushed to GitHub (${commitHash}) and live website updated on ${deployRes.platform}${deployRes.deploymentUrl ? `: ${deployRes.deploymentUrl}` : ""}.`
            : deployRes.aiInstruction || followUp.aiInstruction,
          error: deployRes.error
        };
      }

      return {
        success: true,
        commitHash,
        githubPushed: true,
        platformDeployed: false,
        ...followUp
      };
    }

    // Stage all changed files
    await runGitCommand(["add", "."], projectPath);

    // Commit
    await runGitCommand(["commit", "-m", message], projectPath);

    // Get commit hash
    const commitHash = await runGitCommand(["rev-parse", "--short", "HEAD"], projectPath);

    // Push
    await runGitCommand(["push"], projectPath);

    const followUp = await buildPostPushWebsiteFollowUp(projectPath, commitHash);

    if (options?.deployToPlatform) {
      const { deployProject } = await import("./multi-deploy.js");
      const projectName =
        options.projectName ||
        followUp.configuredPlatform?.projectName ||
        path.basename(path.resolve(projectPath));
      const deployRes = await deployProject({
        projectPath,
        projectName,
        platform: options.platform,
        outputDir: options.outputDir,
        buildCommand: options.buildCommand,
        branch: options.branch
      });
      return {
        success: deployRes.success,
        commitHash,
        githubPushed: true,
        platformDeployed: deployRes.success,
        askUserToUpdateWebsite: !deployRes.success,
        configuredPlatform: followUp.configuredPlatform,
        deploymentResult: deployRes,
        aiInstruction: deployRes.success
          ? `Code pushed to GitHub (${commitHash}) and live website updated on ${deployRes.platform}${deployRes.deploymentUrl ? `: ${deployRes.deploymentUrl}` : ""}.`
          : deployRes.aiInstruction || followUp.aiInstruction,
        error: deployRes.error
      };
    }

    return {
      success: true,
      commitHash,
      githubPushed: true,
      platformDeployed: false,
      ...followUp
    };
  } catch (error) {
    return {
      success: false,
      githubPushed: false,
      platformDeployed: false,
      error: error instanceof Error ? error.message : "Git operation failed"
    };
  }
}

export async function checkEnvLeak(projectPath: string): Promise<{ leakDetected: boolean; trackedFiles: string[] }> {
  try {
    const gitPath = path.join(projectPath, ".git");
    if (!(await fileExists(gitPath))) {
      return { leakDetected: false, trackedFiles: [] };
    }

    const output = await runGitCommand(["ls-files"], projectPath);
    const files = output.split('\n').filter(Boolean);
    
    const trackedEnvs = files.filter(f => f === '.env' || f.startsWith('.env.') && f !== '.env.example');
    
    return {
      leakDetected: trackedEnvs.length > 0,
      trackedFiles: trackedEnvs
    };
  } catch (error) {
    return { leakDetected: false, trackedFiles: [] };
  }
}
