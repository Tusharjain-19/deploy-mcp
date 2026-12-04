import fs from "fs";
import os from "os";
import path from "path";
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  ALL_PLATFORMS,
  getProvider,
  listPlatforms,
  normalizePlatform
} from "../providers/registry.js";
import { extractUrl, slugifyProjectName } from "../providers/helpers.js";
import { deployProject, listPlatformsTool, updateAndDeploy } from "../tools/multi-deploy.js";
import { checkDomainAvailability, formatDomainName, manageDomain } from "../tools/domains.js";
import { buildPostPushWebsiteFollowUp } from "../tools/git.js";
import { syncEnv } from "../tools/env-vars.js";
import { ProviderApiError, ValidationError } from "../utils/errors.js";
import * as configMod from "../utils/config.js";

describe("Multi-Platform Provider Registry", () => {
  it("lists all 6 supported platforms", () => {
    const platforms = listPlatforms();
    expect(platforms.map((p) => p.id)).toEqual([
      "vercel",
      "cloudflare-pages",
      "github-pages",
      "netlify",
      "railway",
      "render"
    ]);
    expect(ALL_PLATFORMS).toHaveLength(6);
  });

  it("normalizes platform names and aliases", () => {
    expect(normalizePlatform("vercel")).toBe("vercel");
    expect(normalizePlatform("cloudflare")).toBe("cloudflare-pages");
    expect(normalizePlatform("cf-pages")).toBe("cloudflare-pages");
    expect(normalizePlatform("github")).toBe("github-pages");
    expect(normalizePlatform("gh-pages")).toBe("github-pages");
    expect(normalizePlatform("Netlify")).toBe("netlify");
    expect(normalizePlatform("Railway")).toBe("railway");
    expect(normalizePlatform("Render")).toBe("render");
    expect(normalizePlatform("unknown-host")).toBeNull();
  });

  it("returns provider instances matching each platform id", () => {
    for (const id of ALL_PLATFORMS) {
      const provider = getProvider(id);
      expect(provider.id).toBe(id);
      expect(provider.info.displayName.length).toBeGreaterThan(0);
      expect(provider.info.tokenUrl).toMatch(/^https:\/\//);
    }
  });
});

describe("Provider Helpers & Errors", () => {
  it("slugifies project names safely", () => {
    expect(slugifyProjectName("My Cool Site!")).toBe("my-cool-site");
    expect(slugifyProjectName("  @scope/deploy-mcp  ")).toBe("scope-deploy-mcp");
  });

  it("extracts HTTPS deployment URLs from CLI output", () => {
    const out = "Success! Deployed to https://my-site-123.pages.dev in 2.4s";
    expect(extractUrl(out, /https:\/\/[a-zA-Z0-9-]+\.pages\.dev/)).toBe("https://my-site-123.pages.dev");
  });

  it("formats ProviderApiError as structured signal", () => {
    const err = new ProviderApiError("Cloudflare Pages", 403, "Forbidden");
    const signal = err.toStructuredSignal();
    expect(signal.code).toBe("ERR_PROVIDER_API_FAILURE");
    expect(signal.message).toContain("Cloudflare Pages");
  });
});

describe("Multi-Platform MCP Tools", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("listPlatformsTool returns all 6 platforms with auth flags", async () => {
    vi.spyOn(configMod, "getDefaultPlatform").mockResolvedValue("cloudflare-pages");
    vi.spyOn(configMod, "getProjectConfig").mockResolvedValue(null);

    const result = await listPlatformsTool(process.cwd());
    expect(result.platforms).toHaveLength(6);
    expect(result.defaultPlatform).toBe("cloudflare-pages");
    expect(result.projectSavedPlatform).toBeNull();
  });

  it("deployProject asks for platform selection when none is specified or saved", async () => {
    vi.spyOn(configMod, "getProjectConfig").mockResolvedValue(null);
    vi.spyOn(configMod, "getDefaultPlatform").mockResolvedValue(null);

    const res = await deployProject({
      projectPath: process.cwd(),
      projectName: "demo-site"
    });

    expect(res.success).toBe(false);
    expect(res.needsPlatformSelection).toBe(true);
    expect(res.availablePlatforms).toHaveLength(6);
    expect(res.aiInstruction).toContain("Ask the user");
  });

  it("deployProject throws ValidationError for unsupported platform", async () => {
    await expect(
      deployProject({
        projectPath: process.cwd(),
        projectName: "demo-site",
        platform: "heroku-invalid"
      })
    ).rejects.toThrow(ValidationError);
  });

  it("deployProject returns setup guidance when chosen platform is not authenticated", async () => {
    const provider = getProvider("render");
    vi.spyOn(provider, "isAuthenticated").mockResolvedValue(false);

    const res = await deployProject({
      projectPath: process.cwd(),
      projectName: "demo-site",
      platform: "render"
    });

    expect(res.success).toBe(false);
    expect(res.platform).toBe("render");
    expect(res.error).toContain("npx deploymcp setup");
  });

  it("formats default subdomains per platform", () => {
    expect(formatDomainName("my-site", "cloudflare-pages")).toBe("my-site.pages.dev");
    expect(formatDomainName("my-site", "netlify")).toBe("my-site.netlify.app");
    expect(formatDomainName("my-site", "github-pages")).toBe("my-site.github.io");
    expect(formatDomainName("my-site", "railway")).toBe("my-site.up.railway.app");
    expect(formatDomainName("my-site", "render")).toBe("my-site.onrender.com");
    expect(formatDomainName("custom.dev", "cloudflare-pages")).toBe("custom.dev");
  });

  it("checkDomainAvailability and manageDomain work for non-Vercel providers", async () => {
    const cf = getProvider("cloudflare-pages");
    vi.spyOn(cf, "checkDomain").mockResolvedValue({ available: true, domainName: "app.pages.dev" });
    vi.spyOn(cf, "addDomain").mockResolvedValue({
      success: true,
      platform: "cloudflare-pages",
      domain: "custom.example.com",
      action: "added",
      dnsInstructions: ["CNAME -> demo.pages.dev"],
      message: "[OK] Bound custom.example.com"
    });
    vi.spyOn(cf, "removeDomain").mockResolvedValue({
      success: true,
      platform: "cloudflare-pages",
      domain: "old.example.com",
      action: "removed",
      message: "[OK] Removed old.example.com"
    });

    const avail = await checkDomainAvailability("app", "cloudflare-pages");
    expect(avail.available).toBe(true);
    expect(avail.platform).toBe("cloudflare-pages");

    const res = await manageDomain("demo", "custom.example.com", "old.example.com", "remove", "cloudflare-pages");
    expect(res.success).toBe(true);
    expect(res.oldDomainActionTaken).toBe("removed");
    expect(res.dnsInstructions).toContain("CNAME -> demo.pages.dev");
  });

  it("syncEnv gracefully explains static-only limit on GitHub Pages", async () => {
    const res = await syncEnv(process.cwd(), "demo-site", ["API_KEY"], false, "github-pages");
    expect(res.success).toBe(false);
    expect(res.error).toContain("GitHub Pages");
  });

  it("updateAndDeploy delegates cleanly through deployProject", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "deploy-mcp-upd-"));
    fs.writeFileSync(path.join(tmpDir, "package.json"), JSON.stringify({ name: "demo-site" }));

    try {
      const cf = getProvider("cloudflare-pages");
      vi.spyOn(cf, "isAuthenticated").mockResolvedValue(true);
      vi.spyOn(cf, "deploy").mockResolvedValue({
        success: true,
        platform: "cloudflare-pages",
        deploymentId: "demo-site",
        deploymentUrl: "https://demo-site.pages.dev",
        status: "READY"
      });
      vi.spyOn(configMod, "setProjectConfig").mockResolvedValue(undefined);

      const res = await updateAndDeploy({
        projectPath: tmpDir,
        projectName: "demo-site",
        platform: "cloudflare-pages",
        autoCommit: false
      });
      expect(res.success).toBe(true);
      expect(res.deploymentUrl).toBe("https://demo-site.pages.dev");
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("buildPostPushWebsiteFollowUp prompts to update live website when a platform is saved", async () => {
    vi.spyOn(configMod, "getProjectConfig").mockResolvedValue({
      platform: "cloudflare-pages",
      projectName: "demo-site",
      url: "https://demo-site.pages.dev"
    });
    vi.spyOn(configMod, "getDefaultPlatform").mockResolvedValue(null);
    const cf = getProvider("cloudflare-pages");
    vi.spyOn(cf, "isAuthenticated").mockResolvedValue(true);

    const followUp = await buildPostPushWebsiteFollowUp(process.cwd(), "abc1234");
    expect(followUp.askUserToUpdateWebsite).toBe(true);
    expect(followUp.configuredPlatform?.platform).toBe("cloudflare-pages");
    expect(followUp.configuredPlatform?.authenticated).toBe(true);
    expect(followUp.aiInstruction).toContain("Do you want me to also update and deploy the live website");
    expect(followUp.aiInstruction).toContain("Cloudflare Pages");
  });

  it("buildPostPushWebsiteFollowUp asks user whether to deploy when no platform is configured", async () => {
    vi.spyOn(configMod, "getProjectConfig").mockResolvedValue(null);
    vi.spyOn(configMod, "getDefaultPlatform").mockResolvedValue(null);

    const followUp = await buildPostPushWebsiteFollowUp(process.cwd(), "def5678");
    expect(followUp.askUserToUpdateWebsite).toBe(true);
    expect(followUp.configuredPlatform).toBeNull();
    expect(followUp.aiInstruction).toContain("Ask the user");
    expect(followUp.aiInstruction).toContain("deploy or update the live website");
  });
});
