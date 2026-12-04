export type DeployPlatform =
  | "vercel"
  | "cloudflare-pages"
  | "github-pages"
  | "netlify"
  | "railway"
  | "render";

export interface PlatformInfo {
  id: DeployPlatform;
  displayName: string;
  shortLabel: string;
  description: string;
  category: "static" | "fullstack" | "both";
  tokenUrl: string;
  tokenName: string;
  cliCommand?: string;
  supportsEnvSync: boolean;
  supportsDomains: boolean;
  requiresOutputDir: boolean;
  defaultOutputDirs: string[];
  defaultDomainSuffix: string;
}

export interface ProviderDeployOptions {
  projectPath: string;
  projectName: string;
  outputDir?: string;
  buildCommand?: string;
  branch?: string;
  production?: boolean;
}

export interface ProviderDeployResult {
  success: boolean;
  platform: DeployPlatform;
  deploymentId?: string;
  deploymentUrl?: string;
  status?: string;
  message?: string;
  error?: string;
}

export interface ProviderStatusResult {
  success: boolean;
  platform: DeployPlatform;
  status: string;
  url?: string;
  id?: string;
  error?: string;
}

export interface ProviderLogsResult {
  success: boolean;
  platform: DeployPlatform;
  logs?: string[];
  error?: string;
  errorMessage?: string;
}

export interface TokenVerificationResult {
  valid: boolean;
  accountName?: string;
  extra?: Record<string, string>;
  error?: string;
}

export interface ProviderDomainResult {
  success: boolean;
  platform: DeployPlatform;
  domain: string;
  action: "added" | "removed" | "redirected" | "checked";
  dnsInstructions?: string[];
  message: string;
  error?: string;
}

export interface ProviderEnvListResult {
  success: boolean;
  platform: DeployPlatform;
  keys: string[];
  error?: string;
}

export interface ProviderDeleteResult {
  success: boolean;
  platform: DeployPlatform;
  message: string;
  error?: string;
}

export interface DeployProvider {
  readonly id: DeployPlatform;
  readonly info: PlatformInfo;
  isAuthenticated(projectPath?: string): Promise<boolean>;
  verifyToken(token: string, extra?: Record<string, string>): Promise<TokenVerificationResult>;
  deploy(options: ProviderDeployOptions): Promise<ProviderDeployResult>;
  getStatus(projectName: string, projectPath?: string): Promise<ProviderStatusResult>;
  getLogs?(projectName: string, projectPath?: string): Promise<ProviderLogsResult>;
  checkDomain?(domain: string, projectName?: string): Promise<{ available: boolean; domainName: string }>;
  addDomain?(projectName: string, domain: string, projectPath?: string): Promise<ProviderDomainResult>;
  removeDomain?(projectName: string, domain: string, projectPath?: string): Promise<ProviderDomainResult>;
  redirectDomain?(projectName: string, oldDomain: string, newDomain: string): Promise<ProviderDomainResult>;
  listEnvKeys?(projectName: string): Promise<ProviderEnvListResult>;
  upsertEnvVar?(projectName: string, key: string, value: string): Promise<boolean>;
  deleteProject?(projectName: string, projectPath?: string): Promise<ProviderDeleteResult>;
}
