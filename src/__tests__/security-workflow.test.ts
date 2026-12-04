import fs from "fs";
import os from "os";
import path from "path";
import { describe, it, expect, afterEach, vi } from "vitest";
import { fixExposedSecrets, securityAudit } from "../tools/security-workflow.js";
import { deployProject } from "../tools/multi-deploy.js";
import { getProvider } from "../providers/registry.js";

const tempDirs: string[] = [];

function createTempProject(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "deploy-mcp-sec-"));
  tempDirs.push(dir);
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, "utf-8");
  }
  return dir;
}

afterEach(() => {
  vi.restoreAllMocks();
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("Security Audit & Auto-Fix Workflow", () => {
  it("detects hardcoded API keys in source code without exposing raw secret in output", async () => {
    const fakeSecret = "sk-proj-abc1234567890SECRETVALUE9999";
    const dir = createTempProject({
      "src/api.ts": `export const client = new OpenAI({ apiKey: "${fakeSecret}" });\n`,
      "package.json": JSON.stringify({ name: "sec-test" })
    });

    const audit = await securityAudit(dir);
    expect(audit.safeToDeploy).toBe(false);
    expect(audit.exposedSecrets).toHaveLength(1);
    expect(audit.exposedSecrets[0].keyName).toBe("OPENAI_API_KEY");
    expect(audit.exposedSecrets[0].maskedPreview).toContain("****");
    expect(audit.aiWarningPrompt).toContain("Ask the user in chat");

    // Critical zero-trust invariant: raw secret must NEVER appear anywhere in serialized audit result
    const serialized = JSON.stringify(audit);
    expect(serialized).not.toContain(fakeSecret);
  });

  it("blocks deployment when exposed API keys exist in code", async () => {
    const fakeStripe = "sk_live_1234567890abcdefSECRET";
    const dir = createTempProject({
      "src/pay.ts": `const stripeKey = "${fakeStripe}";\n`,
      "package.json": JSON.stringify({ name: "pay-test" })
    });

    const cf = getProvider("cloudflare-pages");
    vi.spyOn(cf, "isAuthenticated").mockResolvedValue(true);
    const deploySpy = vi.spyOn(cf, "deploy");

    const res = await deployProject({
      projectPath: dir,
      projectName: "pay-test",
      platform: "cloudflare-pages"
    });

    expect(res.success).toBe(false);
    expect(res.securityBlocked).toBe(true);
    expect(res.aiInstruction).toContain("Ask the user in chat");
    expect(deploySpy).not.toHaveBeenCalled();
    expect(JSON.stringify(res)).not.toContain(fakeStripe);
  });

  it("fixExposedSecrets moves secrets to .env, updates source & .gitignore, and makes project safe", async () => {
    const fakeStripe = "sk_live_9876543210fedcbaTESTKEY";
    const dir = createTempProject({
      "src/pay.ts": `const STRIPE_SECRET_KEY = "${fakeStripe}";\n`,
      "package.json": JSON.stringify({ name: "fix-test" })
    });

    const fixRes = await fixExposedSecrets(dir);
    expect(fixRes.success).toBe(true);
    expect(fixRes.movedToEnvKeys).toContain("STRIPE_SECRET_KEY");
    expect(fixRes.updatedFiles).toContain(path.join("src", "pay.ts"));
    expect(fixRes.gitignoreUpdated).toBe(true);
    expect(fixRes.envExampleUpdated).toBe(true);

    // Ensure raw secret never leaks in fix result
    expect(JSON.stringify(fixRes)).not.toContain(fakeStripe);

    // Verify local files updated properly
    const updatedSource = fs.readFileSync(path.join(dir, "src", "pay.ts"), "utf-8");
    expect(updatedSource).toContain("process.env.STRIPE_SECRET_KEY");
    expect(updatedSource).not.toContain(fakeStripe);

    const envFile = fs.readFileSync(path.join(dir, ".env"), "utf-8");
    expect(envFile).toContain(`STRIPE_SECRET_KEY=${fakeStripe}`);

    const envExample = fs.readFileSync(path.join(dir, ".env.example"), "utf-8");
    expect(envExample).toContain("STRIPE_SECRET_KEY=");
    expect(envExample).not.toContain(fakeStripe);

    const gitignore = fs.readFileSync(path.join(dir, ".gitignore"), "utf-8");
    expect(gitignore).toContain(".env");

    // Re-running audit now passes!
    const postAudit = await securityAudit(dir);
    expect(postAudit.safeToDeploy).toBe(true);
    expect(postAudit.exposedSecrets).toHaveLength(0);
  });

  it("warns when client-side VITE_ or NEXT_PUBLIC_ prefix holds a secret-looking key", async () => {
    const dir = createTempProject({
      ".env": "VITE_ADMIN_SECRET=supersecretvalue123\n",
      "package.json": JSON.stringify({ name: "vite-test" })
    });

    const audit = await securityAudit(dir);
    expect(audit.clientExposureWarnings).toHaveLength(1);
    expect(audit.clientExposureWarnings[0]).toContain("VITE_ADMIN_SECRET");
  });
});
