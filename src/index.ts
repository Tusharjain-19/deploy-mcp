import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import { detectProject } from "./utils/framework-detector.js";
import { checkProject } from "./tools/check-project.js";
import { deployToVercel, getDeploymentStatus } from "./tools/deploy.js";
import { listPlatformsTool, deployProject, updateAndDeploy } from "./tools/multi-deploy.js";
import { securityAudit, fixExposedSecrets } from "./tools/security-workflow.js";
import { getDeploymentLogs } from "./tools/logs.js";
import { validateEnvironmentVariables, scanEnv, compareEnv, syncEnv, createEnvExample } from "./tools/env-vars.js";
import { gitStatus, gitCommitAndPush, checkEnvLeak } from "./tools/git.js";
import { diagnoseBuildFailure } from "./tools/diagnose.js";
import { projectReport } from "./tools/project-report.js";
import { smartDeploy } from "./tools/smart-deploy.js";
import { deleteProject } from "./tools/delete-project.js";
import { rateLimiter } from "./utils/rate-limiter.js";
import { DeployMcpError, ValidationError } from "./utils/errors.js";
import { checkForUpdates } from "./utils/version-checker.js";
import { checkDomainAvailability, manageDomain } from "./tools/domains.js";

const server = new McpServer({
  name: "deploy-mcp",
  version: "1.0.0"
});

server.server.setRequestHandler(
  "tools/list",
  async () => {
    return {
      tools: [
        {
          name: "security_audit",
          description: "Analyze source code for hardcoded API keys/secrets, check git-tracked .env files, verify .gitignore rules, and detect client-bundle secret exposure (returns redacted previews only).",
          inputSchema: {
            type: "object",
            properties: {
              projectPath: { type: "string", description: "Absolute path to the project" }
            },
            required: ["projectPath"]
          } as any,
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false
        },
        {
          name: "fix_exposed_secrets",
          description: "Move hardcoded API keys from source files into local .env, replace literals with process.env.<KEY>, update .env.example and .gitignore, and untrack .env from Git. Only run after warning the user and receiving confirmation.",
          inputSchema: {
            type: "object",
            properties: {
              projectPath: { type: "string", description: "Absolute path to the project" }
            },
            required: ["projectPath"]
          } as any,
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false
        },
        {
          name: "list_platforms",
          description: "List all supported deployment platforms (Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, Render) along with their authentication status and saved project preference.",
          inputSchema: {
            type: "object",
            properties: {
              projectPath: { type: "string", description: "Optional absolute path to the project" }
            }
          } as any,
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false
        },
        {
          name: "deploy_project",
          description: "Deploy a project to any supported platform (vercel, cloudflare-pages, github-pages, netlify, railway, render). If platform is omitted and none is saved, returns available platforms so the AI can ask the user where to deploy.",
          inputSchema: {
            type: "object",
            properties: {
              projectPath: { type: "string", description: "Absolute path to the project" },
              projectName: { type: "string", description: "Project / site name" },
              platform: {
                type: "string",
                enum: ["vercel", "cloudflare-pages", "github-pages", "netlify", "railway", "render"],
                description: "Target deployment platform"
              },
              outputDir: { type: "string", description: "Build output directory (e.g., dist, build, out)" },
              buildCommand: { type: "string", description: "Custom build command" },
              branch: { type: "string", description: "Target branch (e.g., gh-pages for GitHub Pages)" }
            },
            required: ["projectPath", "projectName"]
          } as any,
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: false,
          openWorldHint: true
        },
        {
          name: "update_and_deploy",
          description: "Safely commit/push updated code (optional) and redeploy to the project's chosen platform (Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, or Render), returning the live URL.",
          inputSchema: {
            type: "object",
            properties: {
              projectPath: { type: "string", description: "Absolute path to the project" },
              projectName: { type: "string", description: "Project / site name" },
              platform: {
                type: "string",
                enum: ["vercel", "cloudflare-pages", "github-pages", "netlify", "railway", "render"],
                description: "Target deployment platform (optional if saved for this project)"
              },
              autoCommit: { type: "boolean", description: "Commit and push uncommitted git changes before deploying" },
              commitMessage: { type: "string", description: "Optional git commit message" },
              outputDir: { type: "string" },
              buildCommand: { type: "string" },
              branch: { type: "string" }
            },
            required: ["projectPath", "projectName"]
          } as any,
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: false,
          openWorldHint: true
        },
        {
          name: "smart_deploy",
          description: "Deploy to the chosen platform (Vercel by default, or cloudflare-pages, github-pages, netlify, railway, render) with auto-polling and build error diagnosis.",
          inputSchema: {
            type: "object",
            properties: {
              projectPath: { type: "string", description: "Absolute path to the project" },
              projectName: { type: "string", description: "Project name" },
              maxPollSeconds: { type: "number", description: "Max seconds to wait for deployment (default 180)" },
              platform: {
                type: "string",
                enum: ["vercel", "cloudflare-pages", "github-pages", "netlify", "railway", "render"],
                description: "Optional target platform (defaults to saved project platform, global default, or vercel)"
              },
              outputDir: { type: "string", description: "Build output directory for static hosts" },
              buildCommand: { type: "string", description: "Custom build command" },
              branch: { type: "string", description: "Target branch (e.g., gh-pages)" }
            },
            required: ["projectPath", "projectName"]
          } as any,
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: false,
          openWorldHint: true
        },
        {
          name: "detect_project",
          description: "Detect framework and build configuration",
          inputSchema: {
            type: "object",
            properties: { projectPath: { type: "string" } },
            required: ["projectPath"]
          } as any,
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false
        },
        {
          name: "check_project",
          description: "Validate project can be deployed",
          inputSchema: {
            type: "object",
            properties: { projectPath: { type: "string" } },
            required: ["projectPath"]
          } as any,
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: true
        },
        {
          name: "delete_project",
          description: "Permanently delete a project from Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, or Render. Triggers a secure native OS prompt that the user MUST manually click to approve.",
          inputSchema: {
            type: "object",
            properties: {
              projectName: { type: "string" },
              platform: {
                type: "string",
                enum: ["vercel", "cloudflare-pages", "github-pages", "netlify", "railway", "render"]
              },
              projectPath: { type: "string" }
            },
            required: ["projectName"]
          } as any,
          readOnlyHint: false,
          destructiveHint: true,
          idempotentHint: true,
          openWorldHint: true
        },
        {
          name: "deploy_to_vercel",
          description: "Deploy project to Vercel",
          inputSchema: {
            type: "object",
            properties: { projectPath: { type: "string" }, projectName: { type: "string" } },
            required: ["projectPath", "projectName"]
          } as any,
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: false,
          openWorldHint: true
        },
        {
          name: "get_deployment_status",
          description: "Check deployment status on Vercel or another supported platform",
          inputSchema: {
            type: "object",
            properties: {
              projectName: { type: "string" },
              platform: {
                type: "string",
                enum: ["vercel", "cloudflare-pages", "github-pages", "netlify", "railway", "render"]
              },
              projectPath: { type: "string" }
            },
            required: ["projectName"]
          } as any,
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: true
        },
        {
          name: "get_deployment_logs",
          description: "Get deployment logs for a project on Vercel or another supported platform",
          inputSchema: {
            type: "object",
            properties: {
              projectName: { type: "string" },
              platform: {
                type: "string",
                enum: ["vercel", "cloudflare-pages", "github-pages", "netlify", "railway", "render"]
              },
              projectPath: { type: "string" }
            },
            required: ["projectName"]
          } as any,
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: true
        },
        {
          name: "scan_env",
          description: "Scan local environment variables (redacted for security)",
          inputSchema: {
            type: "object",
            properties: { projectPath: { type: "string" } },
            required: ["projectPath"]
          } as any,
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false
        },
        {
          name: "compare_env",
          description: "Compare local environment variables against the remote deployment platform",
          inputSchema: {
            type: "object",
            properties: {
              projectPath: { type: "string" },
              projectName: { type: "string" },
              platform: {
                type: "string",
                enum: ["vercel", "cloudflare-pages", "github-pages", "netlify", "railway", "render"]
              }
            },
            required: ["projectPath", "projectName"]
          } as any,
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: true
        },
        {
          name: "sync_env",
          description: "Safely sync missing environment variables directly from local .env to the target platform over local HTTPS",
          inputSchema: {
            type: "object",
            properties: {
              projectPath: { type: "string" },
              projectName: { type: "string" },
              keysToSync: { type: "array", items: { type: "string" } },
              overwrite: { type: "boolean" },
              platform: {
                type: "string",
                enum: ["vercel", "cloudflare-pages", "github-pages", "netlify", "railway", "render"]
              }
            },
            required: ["projectPath", "projectName", "keysToSync"]
          } as any,
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: true
        },
        {
          name: "create_env_example",
          description: "Automatically generate a .env.example file",
          inputSchema: {
            type: "object",
            properties: { projectPath: { type: "string" } },
            required: ["projectPath"]
          } as any,
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false
        },
        {
          name: "check_env_leak",
          description: "Check if .env files are accidentally tracked by Git",
          inputSchema: {
            type: "object",
            properties: { projectPath: { type: "string" } },
            required: ["projectPath"]
          } as any,
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false
        },
        {
          name: "project_report",
          description: "Get a comprehensive pre-flight project report",
          inputSchema: {
            type: "object",
            properties: { projectPath: { type: "string" }, projectName: { type: "string" } },
            required: ["projectPath"]
          } as any,
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: true
        },
        {
          name: "validate_environment_variables",
          description: "Validate required environment variables for a project",
          inputSchema: {
            type: "object",
            properties: { projectPath: { type: "string" } },
            required: ["projectPath"]
          } as any,
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false
        },
        {
          name: "git_status",
          description: "Check the git status of a project",
          inputSchema: {
            type: "object",
            properties: { projectPath: { type: "string" } },
            required: ["projectPath"]
          } as any,
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false
        },
        {
          name: "git_commit_and_push",
          description: "Commit and push changes to GitHub. Optionally also deploy/update the live website on the project's hosting platform (set deployToPlatform: true), or return an instruction so the AI asks the user whether to also update the live website.",
          inputSchema: {
            type: "object",
            properties: {
              projectPath: { type: "string", description: "Absolute path to the project" },
              message: { type: "string", description: "Git commit message" },
              deployToPlatform: {
                type: "boolean",
                description: "Set true to also deploy/update the live website on the hosting platform right after pushing to GitHub. When omitted, prompts the AI to ask the user if they want the live website updated."
              },
              platform: {
                type: "string",
                enum: ["vercel", "cloudflare-pages", "github-pages", "netlify", "railway", "render"],
                description: "Optional target hosting platform for post-push deploy"
              },
              projectName: { type: "string", description: "Optional site/project name if deploying after push" },
              outputDir: { type: "string", description: "Optional build output directory" },
              buildCommand: { type: "string", description: "Optional custom build command" },
              branch: { type: "string", description: "Optional target branch for Git-based hosts" }
            },
            required: ["projectPath", "message"]
          } as any,
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: false,
          openWorldHint: true
        },
        {
          name: "diagnose_build_failure",
          description: "Diagnose a build failure from logs",
          inputSchema: {
            type: "object",
            properties: { logs: { type: "array", items: { type: "string" } } },
            required: ["logs"]
          } as any,
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false
        },
        {
          name: "check_for_updates",
          description: "Check npm registry for Deploy MCP server updates and new features",
          inputSchema: {
            type: "object",
            properties: {}
          } as any,
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: true
        },
        {
          name: "check_domain_availability",
          description: "Check if a domain or subdomain is available on Vercel, Cloudflare Pages, Netlify, or another supported platform.",
          inputSchema: {
            type: "object",
            properties: {
              domainName: { type: "string" },
              platform: {
                type: "string",
                enum: ["vercel", "cloudflare-pages", "github-pages", "netlify", "railway", "render"]
              },
              projectPath: { type: "string" }
            },
            required: ["domainName"]
          } as any,
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: true
        },
        {
          name: "manage_domain",
          description: "Assign or switch a custom domain on Vercel, Cloudflare Pages, GitHub Pages (CNAME), Netlify, Railway, or Render, with options to remove or redirect the old domain.",
          inputSchema: {
            type: "object",
            properties: {
              projectName: { type: "string" },
              newDomain: { type: "string" },
              oldDomain: { type: "string" },
              oldDomainAction: { type: "string", enum: ["remove", "redirect"] },
              platform: {
                type: "string",
                enum: ["vercel", "cloudflare-pages", "github-pages", "netlify", "railway", "render"]
              },
              projectPath: { type: "string" }
            },
            required: ["projectName", "newDomain"]
          } as any,
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: true
        }
      ]
    };
  }
);

server.server.setRequestHandler(
  "tools/call",
  async (request) => {
    const { name, arguments: args } = request as any;

    try {
      // 1. Enforce rate limits
      rateLimiter.checkRateLimit(name);

      // Helper for path/string validation
      const requireStringParam = (paramName: string, val: any): string => {
        if (typeof val !== "string" || val.trim().length === 0) {
          throw new ValidationError(paramName, `Must be a non-empty string.`);
        }
        return val.trim();
      };

      if (name === "security_audit") {
        const { projectPath } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const result = await securityAudit(validPath);
        const text = result.aiWarningPrompt
          ? result.aiWarningPrompt + "\n\n--- Audit Result ---\n" + JSON.stringify(result, null, 2)
          : JSON.stringify(result, null, 2);
        return { content: [{ type: "text", text }] };
      }

      if (name === "fix_exposed_secrets") {
        const { projectPath } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const result = await fixExposedSecrets(validPath);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "list_platforms") {
        const { projectPath } = args || {};
        const result = await listPlatformsTool(typeof projectPath === "string" ? projectPath : undefined);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "deploy_project") {
        const { projectPath, projectName, platform, outputDir, buildCommand, branch } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const validName = requireStringParam("projectName", projectName);
        const result = await deployProject({
          projectPath: validPath,
          projectName: validName,
          platform: typeof platform === "string" ? platform : undefined,
          outputDir: typeof outputDir === "string" ? outputDir : undefined,
          buildCommand: typeof buildCommand === "string" ? buildCommand : undefined,
          branch: typeof branch === "string" ? branch : undefined
        });
        const text = result.aiInstruction
          ? result.aiInstruction + "\n\n--- Full Result ---\n" + JSON.stringify(result, null, 2)
          : JSON.stringify(result, null, 2);
        return { content: [{ type: "text", text }] };
      }

      if (name === "update_and_deploy") {
        const { projectPath, projectName, platform, autoCommit, commitMessage, outputDir, buildCommand, branch } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const validName = requireStringParam("projectName", projectName);
        const result = await updateAndDeploy({
          projectPath: validPath,
          projectName: validName,
          platform: typeof platform === "string" ? platform : undefined,
          autoCommit: Boolean(autoCommit),
          commitMessage: typeof commitMessage === "string" ? commitMessage : undefined,
          outputDir: typeof outputDir === "string" ? outputDir : undefined,
          buildCommand: typeof buildCommand === "string" ? buildCommand : undefined,
          branch: typeof branch === "string" ? branch : undefined
        });
        const text = result.aiInstruction
          ? result.aiInstruction + "\n\n--- Full Result ---\n" + JSON.stringify(result, null, 2)
          : JSON.stringify(result, null, 2);
        return { content: [{ type: "text", text }] };
      }

      if (name === "smart_deploy") {
        const { projectPath, projectName, maxPollSeconds, platform, outputDir, buildCommand, branch } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const validName = requireStringParam("projectName", projectName);
        const result = await smartDeploy(
          validPath,
          validName,
          maxPollSeconds,
          typeof platform === "string" ? platform : undefined,
          typeof outputDir === "string" ? outputDir : undefined,
          typeof buildCommand === "string" ? buildCommand : undefined,
          typeof branch === "string" ? branch : undefined
        );
        const text = result.failed && result.aiInstruction
          ? result.aiInstruction + "\n\n--- Full Result ---\n" + JSON.stringify(result, null, 2)
          : JSON.stringify(result, null, 2);
        return { content: [{ type: "text", text }] };
      }

      if (name === "detect_project") {
        const { projectPath } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const result = await detectProject(validPath);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "check_project") {
        const { projectPath } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const result = await checkProject(validPath);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "delete_project") {
        const { projectName, platform, projectPath } = args || {};
        const validName = requireStringParam("projectName", projectName);
        const result = await deleteProject(
          validName,
          typeof platform === "string" ? platform : undefined,
          typeof projectPath === "string" ? projectPath : undefined
        );
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "deploy_to_vercel") {
        const { projectPath, projectName } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const validName = requireStringParam("projectName", projectName);
        const result = await deployToVercel(validPath, validName);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "get_deployment_status") {
        const { projectName, platform, projectPath } = args || {};
        const validName = requireStringParam("projectName", projectName);
        const result = await getDeploymentStatus(
          validName,
          typeof platform === "string" ? platform : undefined,
          typeof projectPath === "string" ? projectPath : undefined
        );
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "get_deployment_logs") {
        const { projectName, platform, projectPath } = args || {};
        const validName = requireStringParam("projectName", projectName);
        const result = await getDeploymentLogs(
          validName,
          typeof platform === "string" ? platform : undefined,
          typeof projectPath === "string" ? projectPath : undefined
        );
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "scan_env") {
        const { projectPath } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const result = await scanEnv(validPath);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "compare_env") {
        const { projectPath, projectName, platform } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const validName = requireStringParam("projectName", projectName);
        const result = await compareEnv(validPath, validName, typeof platform === "string" ? platform : undefined);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "sync_env") {
        const { projectPath, projectName, keysToSync, overwrite, platform } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const validName = requireStringParam("projectName", projectName);
        if (!Array.isArray(keysToSync)) {
          throw new ValidationError("keysToSync", "Must be an array of string key names.");
        }
        const result = await syncEnv(
          validPath,
          validName,
          keysToSync,
          overwrite,
          typeof platform === "string" ? platform : undefined
        );
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "create_env_example") {
        const { projectPath } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const result = await createEnvExample(validPath);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "check_env_leak") {
        const { projectPath } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const result = await checkEnvLeak(validPath);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "project_report") {
        const { projectPath, projectName } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const result = await projectReport(validPath, projectName);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "validate_environment_variables") {
        const { projectPath } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const result = await validateEnvironmentVariables(validPath);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "git_status") {
        const { projectPath } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const result = await gitStatus(validPath);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "git_commit_and_push") {
        const { projectPath, message, deployToPlatform, platform, projectName, outputDir, buildCommand, branch } = args || {};
        const validPath = requireStringParam("projectPath", projectPath);
        const validMsg = requireStringParam("message", message);
        const result = await gitCommitAndPush(validPath, validMsg, {
          deployToPlatform: Boolean(deployToPlatform),
          platform: typeof platform === "string" ? platform : undefined,
          projectName: typeof projectName === "string" ? projectName : undefined,
          outputDir: typeof outputDir === "string" ? outputDir : undefined,
          buildCommand: typeof buildCommand === "string" ? buildCommand : undefined,
          branch: typeof branch === "string" ? branch : undefined
        });
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "diagnose_build_failure") {
        const { logs } = args || {};
        if (!Array.isArray(logs)) {
          throw new ValidationError("logs", "Must be an array of log string lines.");
        }
        const result = await diagnoseBuildFailure(logs);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "check_for_updates") {
        const result = await checkForUpdates();
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "check_domain_availability") {
        const { domainName, platform, projectPath } = args || {};
        const validDomain = requireStringParam("domainName", domainName);
        const result = await checkDomainAvailability(
          validDomain,
          typeof platform === "string" ? platform : undefined,
          typeof projectPath === "string" ? projectPath : undefined
        );
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      if (name === "manage_domain") {
        const { projectName, newDomain, oldDomain, oldDomainAction, platform, projectPath } = args || {};
        const validProject = requireStringParam("projectName", projectName);
        const validNewDomain = requireStringParam("newDomain", newDomain);
        const action = oldDomainAction === "remove" ? "remove" : "redirect";
        const result = await manageDomain(
          validProject,
          validNewDomain,
          oldDomain,
          action,
          typeof platform === "string" ? platform : undefined,
          typeof projectPath === "string" ? projectPath : undefined
        );
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      throw new ValidationError("toolName", `Unknown tool: ${name}`);
    } catch (err: any) {
      if (err instanceof DeployMcpError) {
        return {
          content: [{ type: "text", text: JSON.stringify(err.toStructuredSignal(), null, 2) }],
          isError: true
        };
      }
      const genericError = new DeployMcpError(
        "ERR_INTERNAL_FAILURE",
        err instanceof Error ? err.message : String(err),
        "Review tool arguments and check system logs."
      );
      return {
        content: [{ type: "text", text: JSON.stringify(genericError.toStructuredSignal(), null, 2) }],
        isError: true
      };
    }
  }
);

export async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("\x1b[38;2;231;186;5m\x1b[1m[OK] Deploy MCP server running on stdio\x1b[0m");
}

main().catch(console.error);
