#!/usr/bin/env node
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { runSetup } from "./setup.js";
import { runDeployWizard, runDomainWizard, runGitPushWizard, runUpdateWizard } from "./deploy-wizard.js";
import { createPrompter, printBanner } from "./prompt.js";
import { c } from "../utils/colors.js";
import { getDefaultPlatform } from "../utils/config.js";
import { getPlatformAuthStatuses } from "../providers/registry.js";
import { projectReport } from "../tools/project-report.js";
import { securityAudit } from "../tools/security-workflow.js";
import { checkForUpdates } from "../utils/version-checker.js";

function readPackageVersion(): string {
  try {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const pkgPath = path.resolve(__dirname, "../../package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
    return pkg.version || "2.0.0";
  } catch {
    return "2.0.0";
  }
}

async function printPlatforms(): Promise<void> {
  const defaultPlatform = await getDefaultPlatform();
  const statuses = await getPlatformAuthStatuses(process.cwd());
  console.log(`\n  ${c.badge(" SUPPORTED PLATFORMS ", 231, 186, 5, 0, 0, 0)}\n`);
  statuses.forEach((entry, idx) => {
    const statusText = entry.authenticated
      ? c.success("[OK] Configured")
      : c.warn("[!] Not configured");
    const defTag = defaultPlatform === entry.platform.id ? c.brandButter(" (default)") : "";
    console.log(
      `    ${c.brandYellow(`${idx + 1}.`)} ${c.bold(entry.platform.displayName.padEnd(18))} ${statusText}${defTag}`
    );
    console.log(`       ${c.dim(entry.platform.description)}`);
  });
  console.log(`\n  ${c.gray("-> Run")} ${c.code("npx deploymcp deploy")} ${c.gray("to choose a platform and deploy.")}`);
  console.log(`  ${c.gray("-> Run")} ${c.code("npx deploymcp setup")}  ${c.gray("to configure platform tokens.")}\n`);
}

async function runCheckCommand(): Promise<void> {
  const cwd = process.cwd();
  console.log(`\n  ${c.badge(" PRE-FLIGHT CHECK ", 231, 186, 5, 0, 0, 0)}  ${c.dim(cwd)}\n`);
  const [report, audit] = await Promise.all([projectReport(cwd), securityAudit(cwd)]);

  console.log(`  ${c.gray("[*]")} ${c.bold("Framework:")}       ${c.brandButter(report.projectDetails.framework || "Unknown")}`);
  console.log(`  ${c.gray("[*]")} ${c.bold("Package Manager:")} ${c.brandButter(report.projectDetails.packageManager)}`);
  console.log(
    `  ${c.gray("[*]")} ${c.bold("Build Check:")}     ${
      report.buildCheck.buildSucceeds ? c.success("[OK] Passed") : c.error("[ERROR] Failed")
    }`
  );
  console.log(
    `  ${c.gray("[*]")} ${c.bold("Git Secrets:")}     ${
      report.git.leakDetected
        ? c.error(`[ERROR] Tracked .env files: ${report.git.leakedFiles.join(", ")}`)
        : c.success("[OK] No leaked .env files")
    }`
  );
  console.log(
    `  ${c.gray("[*]")} ${c.bold("Code Secret Scan:")} ${
      audit.exposedSecrets.length > 0
        ? c.error(`[!] ${audit.exposedSecrets.length} hardcoded secret(s) detected`)
        : c.success("[OK] 0 hardcoded API keys found")
    }`
  );
  for (const s of audit.exposedSecrets) {
    console.log(`      ${c.warn("->")} ${s.relativePath}:${s.line} (${s.keyName}: ${s.maskedPreview})`);
  }

  if (report.buildCheck.warnings?.length) {
    console.log(`\n  ${c.warn("[!] Warnings:")}`);
    for (const w of report.buildCheck.warnings) {
      console.log(`    - ${w}`);
    }
  }
  console.log("");
}

async function runInteractiveMenu(): Promise<void> {
  const prompter = createPrompter();
  try {
    const updateInfo = await checkForUpdates();
    printBanner(updateInfo);

    const statuses = await getPlatformAuthStatuses(process.cwd());
    const anyAuthed = statuses.some((s) => s.authenticated);
    const hasPkg = fs.existsSync(path.join(process.cwd(), "package.json")) || fs.existsSync(path.join(process.cwd(), "index.html"));
    const defaultChoice = anyAuthed && hasPkg ? "1" : "2";

    console.log(`  ${c.bold(c.brandYellow("[?] What would you like to do?"))} \n`);
    console.log(`    ${c.brandYellow("1.")} ${c.bold("Deploy project")}        ${c.dim("(Choose Vercel, Cloudflare, GitHub Pages, Netlify, Railway, Render)")}`);
    console.log(`    ${c.brandYellow("2.")} ${c.bold("Update & redeploy")}     ${c.dim("(Commit/push changes safely and redeploy)")}`);
    console.log(`    ${c.brandYellow("3.")} ${c.bold("Push to GitHub (+ ask)")} ${c.dim("(Commit/push to GitHub & ask whether to update live site)")}`);
    console.log(`    ${c.brandYellow("4.")} ${c.bold("Manage custom domain")}  ${c.dim("(Bind, switch, or redirect domains on any platform)")}`);
    console.log(`    ${c.brandYellow("5.")} ${c.bold("Setup platforms")}       ${c.dim("(Configure API tokens & default platform)")}`);
    console.log(`    ${c.brandYellow("6.")} ${c.bold("Check readiness")}       ${c.dim("(Pre-flight build, git & secret scan)")}`);
    console.log(`    ${c.brandYellow("7.")} ${c.bold("List platforms")}        ${c.dim("(Show auth status for all 6 platforms)")}`);

    const choice = await prompter.askWithDefault(
      `\n  ${c.highlight("-> Select option (1-7)")}`,
      defaultChoice === "1" ? "1" : "5"
    );

    if (choice === "1" || choice.toLowerCase() === "deploy") {
      await runDeployWizard(process.cwd(), prompter);
    } else if (choice === "2" || choice.toLowerCase() === "update") {
      await runUpdateWizard(process.cwd(), prompter);
    } else if (choice === "3" || choice.toLowerCase() === "push") {
      await runGitPushWizard(process.cwd(), prompter);
    } else if (choice === "4" || choice.toLowerCase() === "domain") {
      await runDomainWizard(process.cwd(), prompter);
    } else if (choice === "5" || choice.toLowerCase() === "setup") {
      await runSetup(prompter);
    } else if (choice === "6" || choice.toLowerCase() === "check") {
      prompter.close();
      await runCheckCommand();
      return;
    } else if (choice === "7" || choice.toLowerCase() === "platforms") {
      prompter.close();
      await printPlatforms();
      return;
    } else {
      console.log(`\n  ${c.warn("[!]")} Unknown option '${choice}'.\n`);
    }
  } finally {
    prompter.close();
  }
}

const args = process.argv.slice(2);
const cmd = args[0]?.toLowerCase();

if (cmd === "deploy") {
  runDeployWizard(args[1] || process.cwd()).catch(console.error);
} else if (cmd === "update") {
  runUpdateWizard(args[1] || process.cwd()).catch(console.error);
} else if (cmd === "push") {
  runGitPushWizard(args[1] || process.cwd()).catch(console.error);
} else if (cmd === "domain") {
  runDomainWizard(args[1] || process.cwd()).catch(console.error);
} else if (cmd === "setup") {
  runSetup().catch(console.error);
} else if (cmd === "check") {
  runCheckCommand().catch(console.error);
} else if (cmd === "platforms") {
  printPlatforms().catch(console.error);
} else if (cmd === "version" || cmd === "-v" || cmd === "--version") {
  console.log(`deploymcp v${readPackageVersion()}`);
} else if (process.stdin.isTTY && args.length === 0) {
  runInteractiveMenu().catch(console.error);
} else {
  // If invoked via stdio pipe (IDE MCP integration), run the MCP server
  await import("../index.js");
}
