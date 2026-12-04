import { CloudflarePagesProvider } from "./cloudflare-pages.js";
import { GitHubPagesProvider } from "./github-pages.js";
import { NetlifyProvider } from "./netlify.js";
import { RailwayProvider } from "./railway.js";
import { RenderProvider } from "./render.js";
import { VercelProvider } from "./vercel.js";
import type { DeployPlatform, DeployProvider, PlatformInfo } from "./types.js";

const PROVIDERS: Record<DeployPlatform, DeployProvider> = {
  vercel: new VercelProvider(),
  "cloudflare-pages": new CloudflarePagesProvider(),
  "github-pages": new GitHubPagesProvider(),
  netlify: new NetlifyProvider(),
  railway: new RailwayProvider(),
  render: new RenderProvider()
};

const PLATFORM_ALIASES: Record<string, DeployPlatform> = {
  vercel: "vercel",
  "cloudflare-pages": "cloudflare-pages",
  cloudflare: "cloudflare-pages",
  cf: "cloudflare-pages",
  "cf-pages": "cloudflare-pages",
  pages: "cloudflare-pages",
  "github-pages": "github-pages",
  github: "github-pages",
  "gh-pages": "github-pages",
  ghpages: "github-pages",
  netlify: "netlify",
  railway: "railway",
  render: "render"
};

export const ALL_PLATFORMS: DeployPlatform[] = [
  "vercel",
  "cloudflare-pages",
  "github-pages",
  "netlify",
  "railway",
  "render"
];

export function normalizePlatform(input?: string | null): DeployPlatform | null {
  if (!input) return null;
  const key = input.trim().toLowerCase();
  return PLATFORM_ALIASES[key] || null;
}

export function getProvider(platform: DeployPlatform): DeployProvider {
  return PROVIDERS[platform];
}

export function listPlatforms(): PlatformInfo[] {
  return ALL_PLATFORMS.map((id) => PROVIDERS[id].info);
}

export async function getPlatformAuthStatuses(projectPath?: string): Promise<
  {
    platform: PlatformInfo;
    authenticated: boolean;
  }[]
> {
  return Promise.all(
    ALL_PLATFORMS.map(async (id) => {
      const provider = PROVIDERS[id];
      let authenticated = false;
      try {
        authenticated = await provider.isAuthenticated(projectPath);
      } catch {
        authenticated = false;
      }
      return {
        platform: provider.info,
        authenticated
      };
    })
  );
}
