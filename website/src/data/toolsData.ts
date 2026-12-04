export interface McpTool {
  id: string;
  name: string;
  category: 'smart' | 'domains' | 'secrets' | 'git' | 'vercel' | 'system';
  categoryLabel: string;
  description: string;
  readOnly: boolean;
  destructive: boolean;
  inputSchema: Record<string, string>;
  exampleUsage: string;
}

export const MCP_TOOLS: McpTool[] = [
  {
    id: 'list_platforms',
    name: 'list_platforms',
    category: 'smart',
    categoryLabel: 'Smart Control & Build',
    description: 'Lists all 6 supported platforms (Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, Render), auth status, and saved project defaults.',
    readOnly: true,
    destructive: false,
    inputSchema: {
      projectPath: 'string (optional project directory)'
    },
    exampleUsage: 'list_platforms({ projectPath: "/projects/my-app" })'
  },
  {
    id: 'deploy_project',
    name: 'deploy_project',
    category: 'smart',
    categoryLabel: 'Smart Control & Build',
    description: 'Unified multi-platform deployment tool. Prompts for platform selection if omitted, checks git/env leaks, builds locally, deploys safely, and returns the live URL.',
    readOnly: false,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)',
      projectName: 'string (Target site or project name)',
      platform: 'vercel | cloudflare-pages | github-pages | netlify | railway | render (optional)',
      outputDir: 'string (optional build output dir, e.g. dist)'
    },
    exampleUsage: 'deploy_project({ projectPath: "/projects/my-app", projectName: "my-app", platform: "cloudflare-pages" })'
  },
  {
    id: 'update_and_deploy',
    name: 'update_and_deploy',
    category: 'smart',
    categoryLabel: 'Smart Control & Build',
    description: 'Safely commits/pushes updated code (optional), runs pre-flight secret & build checks, and redeploys to the saved or chosen platform.',
    readOnly: false,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)',
      projectName: 'string (Target site or project name)',
      platform: 'string (optional platform override)',
      autoCommit: 'boolean (optional git commit & push before deploy)'
    },
    exampleUsage: 'update_and_deploy({ projectPath: "/projects/my-app", projectName: "my-app", autoCommit: true })'
  },
  {
    id: 'smart_deploy',
    name: 'smart_deploy',
    category: 'smart',
    categoryLabel: 'Smart Control & Build',
    description: 'Master Deployment Pipeline: detects framework, checks local build, routes to Vercel or any supported platform, polls status, and auto-diagnoses build errors.',
    readOnly: false,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)',
      projectName: 'string (Target project name)',
      platform: 'string (optional: vercel, cloudflare-pages, github-pages, netlify, railway, render)',
      maxPollSeconds: 'number (optional, default: 180s)'
    },
    exampleUsage: 'smart_deploy({ projectPath: "/projects/my-app", projectName: "my-app", platform: "netlify" })'
  },
  {
    id: 'detect_project',
    name: 'detect_project',
    category: 'smart',
    categoryLabel: 'Smart Control & Build',
    description: 'Inspects package.json and directory markers to determine project framework (Next.js, Vite, React, Vue, HTML, etc.) and build scripts.',
    readOnly: true,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)'
    },
    exampleUsage: 'detect_project({ projectPath: "/projects/my-app" })'
  },
  {
    id: 'check_project',
    name: 'check_project',
    category: 'smart',
    categoryLabel: 'Smart Control & Build',
    description: 'Runs dry-run compilation locally (e.g. npm run build) to catch syntax and dependency issues prior to uploading to Vercel.',
    readOnly: true,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)'
    },
    exampleUsage: 'check_project({ projectPath: "/projects/my-app" })'
  },
  {
    id: 'project_report',
    name: 'project_report',
    category: 'smart',
    categoryLabel: 'Smart Control & Build',
    description: 'Generates a master pre-flight audit report covering Git status, local build check, and Vercel environment synchronization.',
    readOnly: true,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)',
      projectName: 'string (optional Vercel project name)'
    },
    exampleUsage: 'project_report({ projectPath: "/projects/my-app" })'
  },
  {
    id: 'delete_project',
    name: 'delete_project',
    category: 'smart',
    categoryLabel: 'Smart Control & Build',
    description: 'Permanently deletes a project on Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, or Render (triggers native OS approval dialog).',
    readOnly: false,
    destructive: true,
    inputSchema: {
      projectName: 'string (Target project name)',
      platform: 'string (optional target platform)'
    },
    exampleUsage: 'delete_project({ projectName: "old-test-app", platform: "netlify" })'
  },
  {
    id: 'check_domain_availability',
    name: 'check_domain_availability',
    category: 'domains',
    categoryLabel: 'Domain Management',
    description: 'Checks domain or subdomain availability across Vercel, Cloudflare Pages, Netlify, and other supported hosts, returning top alternatives if taken.',
    readOnly: true,
    destructive: false,
    inputSchema: {
      domainName: 'string (Desired domain or subdomain)',
      platform: 'string (optional target platform)'
    },
    exampleUsage: 'check_domain_availability({ domainName: "my-portfolio", platform: "cloudflare-pages" })'
  },
  {
    id: 'manage_domain',
    name: 'manage_domain',
    category: 'domains',
    categoryLabel: 'Domain Management',
    description: 'Assigns or switches custom domains across Vercel, Cloudflare Pages, GitHub Pages (CNAME), Netlify, Railway, or Render with redirect/remove and DNS instructions.',
    readOnly: false,
    destructive: false,
    inputSchema: {
      projectName: 'string (Target project)',
      newDomain: 'string (New custom domain/alias)',
      oldDomain: 'string (optional old domain to remove/redirect)',
      oldDomainAction: '"remove" | "redirect" (default: "redirect")',
      platform: 'string (optional target platform)'
    },
    exampleUsage: 'manage_domain({ projectName: "my-app", newDomain: "my-app.com", platform: "cloudflare-pages" })'
  },
  {
    id: 'security_audit',
    name: 'security_audit',
    category: 'secrets',
    categoryLabel: 'Environment & Secrets',
    description: 'Scans source files for hardcoded API keys/tokens, checks git-tracked .env files, verifies .gitignore rules, and flags client-bundle secret prefixes (redacted previews only).',
    readOnly: true,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)'
    },
    exampleUsage: 'security_audit({ projectPath: "/projects/my-app" })'
  },
  {
    id: 'fix_exposed_secrets',
    name: 'fix_exposed_secrets',
    category: 'secrets',
    categoryLabel: 'Environment & Secrets',
    description: 'Moves hardcoded API keys into local .env, replaces code literals with process.env.<KEY>, updates .env.example & .gitignore, and untracks .env from Git after user confirmation.',
    readOnly: false,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)'
    },
    exampleUsage: 'fix_exposed_secrets({ projectPath: "/projects/my-app" })'
  },
  {
    id: 'scan_env',
    name: 'scan_env',
    category: 'secrets',
    categoryLabel: 'Environment & Secrets',
    description: 'Audits local .env files and returns sanitized variable key names (redacting all confidential secret values).',
    readOnly: true,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)'
    },
    exampleUsage: 'scan_env({ projectPath: "/projects/my-app" })'
  },
  {
    id: 'compare_env',
    name: 'compare_env',
    category: 'secrets',
    categoryLabel: 'Environment & Secrets',
    description: 'Performs key diffing between local .env declarations and target Vercel project settings.',
    readOnly: true,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)',
      projectName: 'string (Vercel target project name)'
    },
    exampleUsage: 'compare_env({ projectPath: "/projects/my-app", projectName: "my-app" })'
  },
  {
    id: 'sync_env',
    name: 'sync_env',
    category: 'secrets',
    categoryLabel: 'Environment & Secrets',
    description: 'Securely transmits missing environment variables directly from local storage to Vercel REST endpoints without exposing values to AI LLMs.',
    readOnly: false,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)',
      projectName: 'string (Vercel target project name)',
      keysToSync: 'array of string key names',
      overwrite: 'boolean (optional, default: false)'
    },
    exampleUsage: 'sync_env({ projectPath: "/projects/my-app", projectName: "my-app", keysToSync: ["API_KEY"] })'
  },
  {
    id: 'create_env_example',
    name: 'create_env_example',
    category: 'secrets',
    categoryLabel: 'Environment & Secrets',
    description: 'Automatically synthesizes a sanitized .env.example template with blanked default values for Git tracking.',
    readOnly: false,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)'
    },
    exampleUsage: 'create_env_example({ projectPath: "/projects/my-app" })'
  },
  {
    id: 'validate_environment_variables',
    name: 'validate_environment_variables',
    category: 'secrets',
    categoryLabel: 'Environment & Secrets',
    description: 'Cross-checks runtime environment variables against expected project schema definitions.',
    readOnly: true,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)'
    },
    exampleUsage: 'validate_environment_variables({ projectPath: "/projects/my-app" })'
  },
  {
    id: 'check_env_leak',
    name: 'check_env_leak',
    category: 'secrets',
    categoryLabel: 'Environment & Secrets',
    description: 'Audits Git index via git ls-files to flag accidentally committed .env files before deployment.',
    readOnly: true,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)'
    },
    exampleUsage: 'check_env_leak({ projectPath: "/projects/my-app" })'
  },
  {
    id: 'git_status',
    name: 'git_status',
    category: 'git',
    categoryLabel: 'Git Safety & Control',
    description: 'Returns git repository state, modified file count, current branch, and uncommitted change summary.',
    readOnly: true,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)'
    },
    exampleUsage: 'git_status({ projectPath: "/projects/my-app" })'
  },
  {
    id: 'git_commit_and_push',
    name: 'git_commit_and_push',
    category: 'git',
    categoryLabel: 'Git Safety & Control',
    description: 'Stages modified files, commits, pushes to GitHub, and optionally redeploys the live website (deployToPlatform: true) or prompts the AI to ask if the live site should be updated too.',
    readOnly: false,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)',
      message: 'string (Commit message)',
      deployToPlatform: 'boolean (optional: redeploy live site right after GitHub push)',
      platform: 'string (optional target platform)'
    },
    exampleUsage: 'git_commit_and_push({ projectPath: "/projects/my-app", message: "feat: update UI", deployToPlatform: true })'
  },
  {
    id: 'deploy_to_vercel',
    name: 'deploy_to_vercel',
    category: 'vercel',
    categoryLabel: 'Vercel Telemetry',
    description: 'Initiates direct cloud deployment via native Vercel REST deployment API endpoints.',
    readOnly: false,
    destructive: false,
    inputSchema: {
      projectPath: 'string (Absolute path to project directory)',
      projectName: 'string (Vercel project name)'
    },
    exampleUsage: 'deploy_to_vercel({ projectPath: "/projects/my-app", projectName: "my-app" })'
  },
  {
    id: 'get_deployment_status',
    name: 'get_deployment_status',
    category: 'vercel',
    categoryLabel: 'Vercel Telemetry',
    description: 'Polls current deployment pipeline status (BUILDING, READY, ERROR).',
    readOnly: true,
    destructive: false,
    inputSchema: {
      projectName: 'string (Vercel project name)'
    },
    exampleUsage: 'get_deployment_status({ projectName: "my-app" })'
  },
  {
    id: 'get_deployment_logs',
    name: 'get_deployment_logs',
    category: 'vercel',
    categoryLabel: 'Vercel Telemetry',
    description: 'Fetches raw build log stdout/stderr stream from Vercel build nodes.',
    readOnly: true,
    destructive: false,
    inputSchema: {
      projectName: 'string (Vercel project name)'
    },
    exampleUsage: 'get_deployment_logs({ projectName: "my-app" })'
  },
  {
    id: 'diagnose_build_failure',
    name: 'diagnose_build_failure',
    category: 'vercel',
    categoryLabel: 'Vercel Telemetry',
    description: 'Parses raw error output lines and generates structured, machine-actionable repair instructions for the AI assistant.',
    readOnly: true,
    destructive: false,
    inputSchema: {
      logs: 'array of log lines string'
    },
    exampleUsage: 'diagnose_build_failure({ logs: ["Error: Module not found..."] })'
  },
  {
    id: 'check_for_updates',
    name: 'check_for_updates',
    category: 'system',
    categoryLabel: 'System Control',
    description: 'Queries npm registry for new Deploy MCP releases, features, and performance enhancements.',
    readOnly: true,
    destructive: false,
    inputSchema: {},
    exampleUsage: 'check_for_updates({})'
  }
];
