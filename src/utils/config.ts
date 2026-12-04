import fs from "fs";
import path from "path";
import os from "os";
import type { DeployPlatform } from "../providers/types.js";

const CONFIG_DIR = path.join(os.homedir(), ".deploy-mcp");
const CONFIG_FILE = path.join(CONFIG_DIR, "config.json");

export interface PlatformCredentials {
  vercel?: { token?: string; teamId?: string };
  "cloudflare-pages"?: { token?: string; accountId?: string };
  "github-pages"?: { token?: string; username?: string };
  netlify?: { token?: string; siteId?: string };
  railway?: { token?: string; projectId?: string };
  render?: { token?: string; ownerId?: string; deployHookUrl?: string; serviceId?: string };
}

export interface ProjectPlatformConfig {
  platform: DeployPlatform;
  projectName: string;
  outputDir?: string;
  buildCommand?: string;
  branch?: string;
  url?: string;
  updatedAt?: string;
}

export interface Config {
  vercelToken?: string;
  vercelTeamId?: string;
  defaultPlatform?: DeployPlatform;
  credentials?: PlatformCredentials;
  projects: Record<string, string>; // projectPath -> vercelProjectId (legacy)
  projectConfigs?: Record<string, ProjectPlatformConfig>; // normalized projectPath -> saved target
}

function normalizeProjectKey(projectPath: string): string {
  return path.resolve(projectPath).toLowerCase();
}

async function ensureConfigDir() {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
}

export async function loadConfig(): Promise<Config> {
  await ensureConfigDir();

  if (!fs.existsSync(CONFIG_FILE)) {
    return { projects: {}, credentials: {}, projectConfigs: {} };
  }

  try {
    const content = fs.readFileSync(CONFIG_FILE, "utf-8");
    const parsed = JSON.parse(content) as Config;
    return {
      ...parsed,
      projects: parsed.projects || {},
      credentials: parsed.credentials || {},
      projectConfigs: parsed.projectConfigs || {}
    };
  } catch {
    return { projects: {}, credentials: {}, projectConfigs: {} };
  }
}

export async function saveConfig(config: Config): Promise<void> {
  await ensureConfigDir();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

export async function getVercelToken(): Promise<string | null> {
  const config = await loadConfig();
  return config.vercelToken || config.credentials?.vercel?.token || process.env.VERCEL_TOKEN || null;
}

export async function setVercelToken(token: string): Promise<void> {
  const config = await loadConfig();
  config.vercelToken = token;
  config.credentials = config.credentials || {};
  config.credentials.vercel = {
    ...(config.credentials.vercel || {}),
    token
  };
  await saveConfig(config);
}

export async function getPlatformCredentials<K extends DeployPlatform>(
  platform: K
): Promise<NonNullable<PlatformCredentials[K]>> {
  const config = await loadConfig();
  const stored = (config.credentials?.[platform] || {}) as NonNullable<PlatformCredentials[K]>;

  if (platform === "vercel") {
    const vercelStored = stored as NonNullable<PlatformCredentials["vercel"]>;
    return {
      ...vercelStored,
      token: vercelStored.token || config.vercelToken || process.env.VERCEL_TOKEN
    } as NonNullable<PlatformCredentials[K]>;
  }

  if (platform === "cloudflare-pages") {
    const cfStored = stored as NonNullable<PlatformCredentials["cloudflare-pages"]>;
    return {
      ...cfStored,
      token: cfStored.token || process.env.CLOUDFLARE_API_TOKEN,
      accountId: cfStored.accountId || process.env.CLOUDFLARE_ACCOUNT_ID
    } as NonNullable<PlatformCredentials[K]>;
  }

  if (platform === "github-pages") {
    const ghStored = stored as NonNullable<PlatformCredentials["github-pages"]>;
    return {
      ...ghStored,
      token: ghStored.token || process.env.GITHUB_TOKEN || process.env.GH_TOKEN
    } as NonNullable<PlatformCredentials[K]>;
  }

  if (platform === "netlify") {
    const nlStored = stored as NonNullable<PlatformCredentials["netlify"]>;
    return {
      ...nlStored,
      token: nlStored.token || process.env.NETLIFY_AUTH_TOKEN
    } as NonNullable<PlatformCredentials[K]>;
  }

  if (platform === "railway") {
    const rwStored = stored as NonNullable<PlatformCredentials["railway"]>;
    return {
      ...rwStored,
      token: rwStored.token || process.env.RAILWAY_TOKEN || process.env.RAILWAY_API_TOKEN
    } as NonNullable<PlatformCredentials[K]>;
  }

  if (platform === "render") {
    const rdStored = stored as NonNullable<PlatformCredentials["render"]>;
    return {
      ...rdStored,
      token: rdStored.token || process.env.RENDER_API_KEY
    } as NonNullable<PlatformCredentials[K]>;
  }

  return stored;
}

export async function setPlatformCredentials<K extends DeployPlatform>(
  platform: K,
  creds: NonNullable<PlatformCredentials[K]>
): Promise<void> {
  const config = await loadConfig();
  config.credentials = config.credentials || {};
  config.credentials[platform] = {
    ...(config.credentials[platform] || {}),
    ...creds
  } as any;

  if (platform === "vercel") {
    const vercelCreds = creds as NonNullable<PlatformCredentials["vercel"]>;
    if (vercelCreds.token) {
      config.vercelToken = vercelCreds.token;
    }
    if (vercelCreds.teamId) {
      config.vercelTeamId = vercelCreds.teamId;
    }
  }

  await saveConfig(config);
}

export async function getDefaultPlatform(): Promise<DeployPlatform | null> {
  const config = await loadConfig();
  return config.defaultPlatform || null;
}

export async function setDefaultPlatform(platform: DeployPlatform): Promise<void> {
  const config = await loadConfig();
  config.defaultPlatform = platform;
  await saveConfig(config);
}

export async function getProjectConfig(projectPath: string): Promise<ProjectPlatformConfig | null> {
  const config = await loadConfig();
  const key = normalizeProjectKey(projectPath);
  return config.projectConfigs?.[key] || null;
}

export async function setProjectConfig(
  projectPath: string,
  projectConfig: ProjectPlatformConfig
): Promise<void> {
  const config = await loadConfig();
  config.projectConfigs = config.projectConfigs || {};
  const key = normalizeProjectKey(projectPath);
  config.projectConfigs[key] = {
    ...projectConfig,
    updatedAt: new Date().toISOString()
  };
  await saveConfig(config);
}
