import fs from "fs";
import path from "path";
import { c } from "../utils/colors.js";
import {
  getDefaultPlatform,
  getProjectConfig,
  setProjectConfig
} from "../utils/config.js";
import { detectProject } from "../utils/framework-detector.js";
import { checkEnvLeak, gitCommitAndPush, gitStatus } from "../tools/git.js";
import { checkDomainAvailability, manageDomain } from "../tools/domains.js";
import { ensureSafeGitignore, fixExposedSecrets, securityAudit } from "../tools/security-workflow.js";
import { checkForUpdates } from "../utils/version-checker.js";
import {
  ALL_PLATFORMS,
  getPlatformAuthStatuses,
  getProvider,
  normalizePlatform
} from "../providers/registry.js";
import { slugifyProjectName } from "../providers/helpers.js";
import type { DeployPlatform } from "../providers/types.js";
import {
  configurePlatformInteractive,
  createPrompter,
  printBanner,
  type TerminalPrompter
} from "./prompt.js";

function inferDefaultProjectName(projectPath: string): string {
  try {
    const pkgPath = path.join(projectPath, "package.json");
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
      if (pkg?.name && typeof pkg.name === "string") {
        return slugifyProjectName(pkg.name);
      }
    }
  } catch {
    // Fallback to folder name
  }
  return slugifyProjectName(path.basename(projectPath));
}

function inferDefaultOutputDir(projectPath: string, framework: string | null): string {
  if (framework === "Next.js") return "out";
  for (const dir of ["dist", "build", "out", "public"]) {
    if (fs.existsSync(path.join(projectPath, dir))) return dir;
  }
  return "dist";
}

export async function runDeployWizard(
  targetPath: string = process.cwd(),
  existingPrompter?: TerminalPrompter
): Promise<void> {
  const ownPrompter = !existingPrompter;
  const prompter = existingPrompter || createPrompter();
  const projectPath = path.resolve(targetPath);
  const divider = c.gray("─".repeat(78));

  try {
    const updateInfo = await checkForUpdates();
    if (ownPrompter) {
      printBanner(updateInfo);
    }

    console.log(`  ${c.badge(" DEPLOY WIZARD ", 231, 186, 5, 0, 0, 0)}  ${c.bold("Interactive Multi-Platform Deployment")}`);
    console.log(`  ${c.gray("[*]")}  ${c.bold("Directory:")} ${c.dim(projectPath)}\n`);

    // 1. Inspect project locally + run code secret & .env security audit
    const [detected, git, audit, savedProject, globalDefault, statuses] = await Promise.all([
      detectProject(projectPath),
      gitStatus(projectPath),
      securityAudit(projectPath),
      getProjectConfig(projectPath),
      getDefaultPlatform(),
      getPlatformAuthStatuses(projectPath)
    ]);

    console.log(`  ${c.gray("[*]")}  ${c.bold("Framework:")}       ${c.brandButter(detected.framework || "Static / Custom")}`);
    console.log(`  ${c.gray("[*]")}  ${c.bold("Package Manager:")} ${c.brandButter(detected.packageManager)}`);
    if (git.hasRepository) {
      console.log(
        `  ${c.gray("[*]")}  ${c.bold("Git Branch:")}      ${c.brandButter(git.branch || "unknown")} ${
          git.uncommittedChanges
            ? c.warn(`(${git.uncommittedChanges} uncommitted change(s))`)
            : c.success("(clean)")
        }`
      );
    }

    if (!audit.safeToDeploy || audit.gitignoreMissingEnv || audit.clientExposureWarnings.length > 0) {
      console.log(`\n  ${c.error("[!] SECURITY WARNING:")} ${audit.summary}`);
      for (const s of audit.exposedSecrets) {
        console.log(
          `    ${c.warn("->")} ${c.bold(`${s.relativePath}:${s.line}`)} [${s.secretType}] ${c.brandYellow(s.keyName)} (${s.maskedPreview})`
        );
      }
      for (const tracked of audit.trackedEnvFiles) {
        console.log(`    ${c.warn("->")} Git-tracked env file: ${c.bold(tracked)}`);
      }
      if (audit.gitignoreMissingEnv) {
        console.log(`    ${c.warn("->")} .gitignore is missing .env rules`);
      }
      for (const w of audit.clientExposureWarnings) {
        console.log(`    ${c.warn("->")} ${w}`);
      }

      const fixNow = await prompter.askWithDefault(
        `\n  ${c.highlight("-> Fix exposed secrets (move to .env, update code & .gitignore)? (Y/n)")}`,
        "y"
      );
      if (fixNow.toLowerCase() === "y" || fixNow.toLowerCase() === "yes") {
        const fixRes = await fixExposedSecrets(projectPath);
        console.log(`  ${c.success("[OK]")} ${fixRes.message}`);
        for (const note of fixRes.notes) {
          console.log(`  ${c.gray("->")} ${note}`);
        }
        if (fixRes.manualReviewRequired.length > 0) {
          console.log(`  ${c.warn("[!]")} ${fixRes.manualReviewRequired.length} item(s) still require manual review before deploying.`);
          return;
        }
      } else if (!audit.safeToDeploy) {
        console.log(`\n  ${c.error("[ERROR]")} Deployment aborted to prevent secret exposure.\n`);
        return;
      }
    } else {
      console.log(`  ${c.gray("[*]")}  ${c.bold("Secret Scan:")}     ${c.success("[OK] 0 exposed API keys or tracked .env files")}`);
    }

    console.log(`\n  ${divider}\n`);
    console.log(`  ${c.bold(c.brandYellow("[?] Where would you like to deploy?"))} \n`);

    const suggestedPlatform: DeployPlatform =
      savedProject?.platform || globalDefault || "vercel";
    const suggestedIndex = Math.max(0, ALL_PLATFORMS.indexOf(suggestedPlatform));

    statuses.forEach((entry, idx) => {
      const isSaved = savedProject?.platform === entry.platform.id;
      const isGlobal = !savedProject && globalDefault === entry.platform.id;
      const badge = entry.authenticated
        ? c.success("[OK] Ready")
        : c.warn("[!] Needs auth");
      const marker = isSaved
        ? c.brandYellow(" (saved for this project)")
        : isGlobal
        ? c.brandButter(" (default)")
        : "";
      console.log(
        `    ${c.brandYellow(`${idx + 1}.`)} ${c.bold(entry.platform.displayName.padEnd(18))} ${badge}${marker}`
      );
      console.log(`       ${c.dim(entry.platform.description)}`);
    });

    const platformInput = await prompter.askWithDefault(
      `\n  ${c.highlight("-> Select platform (1-6 or name)")}`,
      String(suggestedIndex + 1)
    );

    let chosenPlatform: DeployPlatform | null = null;
    const asNumber = Number.parseInt(platformInput, 10);
    if (!Number.isNaN(asNumber) && asNumber >= 1 && asNumber <= ALL_PLATFORMS.length) {
      chosenPlatform = ALL_PLATFORMS[asNumber - 1];
    } else {
      chosenPlatform = normalizePlatform(platformInput);
    }

    if (!chosenPlatform) {
      console.log(`\n  ${c.error("[ERROR]")} Unknown platform '${platformInput}'. Deployment cancelled.\n`);
      return;
    }

    const provider = getProvider(chosenPlatform);
    console.log(`\n  ${c.success("[OK]")} Selected platform: ${c.brandYellow(provider.info.displayName)}`);

    // 2. Check authentication & prompt inline if needed
    const isAuthed = await provider.isAuthenticated(projectPath);
    if (!isAuthed) {
      console.log(`  ${c.warn("[!]")} ${provider.info.displayName} is not authenticated yet.`);
      const setupNow = await prompter.askWithDefault(
        `  ${c.highlight(`-> Configure ${provider.info.displayName} now? (y/n)`)}`,
        "y"
      );
      if (setupNow.toLowerCase() === "y" || setupNow.toLowerCase() === "yes") {
        const ok = await configurePlatformInteractive(chosenPlatform, prompter);
        if (!ok) {
          console.log(`\n  ${c.error("[ERROR]")} Cannot deploy without ${provider.info.displayName} authentication.\n`);
          return;
        }
      } else {
        console.log(`\n  ${c.warn("[!]")} Continuing with local CLI/environment credentials if available...\n`);
      }
    }

    // 3. Gather project details interactively
    const defaultName = savedProject?.projectName || inferDefaultProjectName(projectPath);
    const projectName = await prompter.askWithDefault(
      `  ${c.highlight("-> Project / site name")}`,
      defaultName
    );

    let buildCommand = savedProject?.buildCommand || detected.buildCommand || undefined;
    let outputDir = savedProject?.outputDir;
    let branch = savedProject?.branch;

    if (provider.info.requiresOutputDir) {
      const defaultOut = outputDir || inferDefaultOutputDir(projectPath, detected.framework);
      if (buildCommand) {
        buildCommand = await prompter.askWithDefault(
          `  ${c.highlight("-> Build command")}`,
          buildCommand
        );
      }
      outputDir = await prompter.askWithDefault(
        `  ${c.highlight("-> Build output directory")}`,
        defaultOut
      );
    }

    if (chosenPlatform === "github-pages") {
      branch = await prompter.askWithDefault(
        `  ${c.highlight("-> Target GitHub Pages branch")}`,
        branch || "gh-pages"
      );
    }

    // 4. Confirm before launching deployment
    console.log(`\n  ${divider}\n`);
    console.log(`  ${c.bold("Deployment Summary:")}`);
    console.log(`    ${c.gray("Platform:")}    ${c.brandYellow(provider.info.displayName)}`);
    console.log(`    ${c.gray("Project:")}     ${c.brandButter(projectName)}`);
    if (buildCommand && provider.info.requiresOutputDir) {
      console.log(`    ${c.gray("Build:")}       ${c.dim(buildCommand)}`);
    }
    if (outputDir) {
      console.log(`    ${c.gray("Output Dir:")}  ${c.dim(outputDir)}`);
    }
    if (branch) {
      console.log(`    ${c.gray("Branch:")}      ${c.dim(branch)}`);
    }

    const confirm = await prompter.askWithDefault(
      `\n  ${c.highlight("-> Start deployment now? (Y/n)")}`,
      "y"
    );
    if (confirm.toLowerCase() !== "y" && confirm.toLowerCase() !== "yes") {
      console.log(`\n  ${c.warn("[!]")} Deployment cancelled.\n`);
      return;
    }

    // 5. Execute deployment
    console.log(`\n  ${c.gray("[*]")} Deploying '${projectName}' to ${provider.info.displayName}...`);
    const result = await provider.deploy({
      projectPath,
      projectName,
      outputDir,
      buildCommand,
      branch,
      production: true
    });

    if (!result.success) {
      console.log(`\n  ${c.error("[ERROR] Deployment failed:")}`);
      console.log(`  ${c.brandButter(result.error || "Unknown error")}\n`);
      return;
    }

    // Save project config for future runs
    await setProjectConfig(projectPath, {
      platform: chosenPlatform,
      projectName,
      outputDir,
      buildCommand,
      branch,
      url: result.deploymentUrl
    });

    console.log(`\n  ${divider}\n`);
    console.log(`  ${c.success("[OK] DEPLOYMENT COMPLETE")}`);
    console.log(`  ${c.gray("-> Platform:")} ${c.brandYellow(provider.info.displayName)}`);
    if (result.deploymentUrl) {
      console.log(`  ${c.gray("-> Live URL:")} ${c.underline(c.brandLeaf(result.deploymentUrl))}`);
    }
    if (result.status) {
      console.log(`  ${c.gray("-> Status:")}   ${c.brandButter(result.status)}`);
    }
    console.log(`  ${c.dim("Saved platform preference for this project in ~/.deploy-mcp/config.json")}\n`);
  } finally {
    if (ownPrompter) {
      prompter.close();
    }
  }
}

export async function runUpdateWizard(
  targetPath: string = process.cwd(),
  existingPrompter?: TerminalPrompter
): Promise<void> {
  const ownPrompter = !existingPrompter;
  const prompter = existingPrompter || createPrompter();
  const projectPath = path.resolve(targetPath);

  try {
    const updateInfo = await checkForUpdates();
    if (ownPrompter) {
      printBanner(updateInfo);
    }

    console.log(`  ${c.badge(" UPDATE & REDEPLOY ", 231, 186, 5, 0, 0, 0)}  ${c.bold("Push Code Updates Safely")}`);
    console.log(`  ${c.gray("[*]")}  ${c.bold("Directory:")} ${c.dim(projectPath)}\n`);

    const [git, audit] = await Promise.all([gitStatus(projectPath), securityAudit(projectPath)]);
    if (!audit.safeToDeploy) {
      console.log(`  ${c.error("[!] SECURITY WARNING:")} ${audit.summary}`);
      for (const s of audit.exposedSecrets) {
        console.log(`    ${c.warn("->")} ${s.relativePath}:${s.line} (${s.keyName}: ${s.maskedPreview})`);
      }
      const fixNow = await prompter.askWithDefault(
        `  ${c.highlight("-> Fix exposed secrets before committing & pushing? (Y/n)")}`,
        "y"
      );
      if (fixNow.toLowerCase() !== "y" && fixNow.toLowerCase() !== "yes") {
        console.log(`  ${c.error("[ERROR]")} Update aborted to protect secrets.\n`);
        return;
      }
      const fixRes = await fixExposedSecrets(projectPath);
      console.log(`  ${c.success("[OK]")} ${fixRes.message}\n`);
    } else if (audit.gitignoreMissingEnv) {
      await ensureSafeGitignore(projectPath);
    }

    if (git.hasRepository && git.uncommittedChanges && git.uncommittedChanges > 0) {
      console.log(`  ${c.warn("[!]")} Detected ${git.uncommittedChanges} uncommitted file(s): ${(git.files || []).slice(0, 5).join(", ")}`);
      const commitChoice = await prompter.askWithDefault(
        `  ${c.highlight("-> Commit & push changes before redeploying? (y/n)")}`,
        "y"
      );
      if (commitChoice.toLowerCase() === "y" || commitChoice.toLowerCase() === "yes") {
        const msg = await prompter.askWithDefault(
          `  ${c.highlight("-> Commit message")}`,
          git.suggestedCommitMessage || "chore: update and redeploy"
        );
        const pushRes = await gitCommitAndPush(projectPath, msg);
        if (!pushRes.success) {
          console.log(`  ${c.error("[ERROR]")} Git push failed: ${pushRes.error}\n`);
          return;
        }
        console.log(`  ${c.success("[OK]")} Committed & pushed to GitHub (${pushRes.commitHash}).\n`);
      }
    }

    await runDeployWizard(projectPath, prompter);
  } finally {
    if (ownPrompter) {
      prompter.close();
    }
  }
}

export async function runGitPushWizard(
  targetPath: string = process.cwd(),
  existingPrompter?: TerminalPrompter
): Promise<void> {
  const ownPrompter = !existingPrompter;
  const prompter = existingPrompter || createPrompter();
  const projectPath = path.resolve(targetPath);

  try {
    const updateInfo = await checkForUpdates();
    if (ownPrompter) {
      printBanner(updateInfo);
    }

    console.log(`  ${c.badge(" GIT PUSH & SYNC ", 231, 186, 5, 0, 0, 0)}  ${c.bold("Push to GitHub & Optionally Update Live Site")}`);
    console.log(`  ${c.gray("[*]")}  ${c.bold("Directory:")} ${c.dim(projectPath)}\n`);

    const [git, audit, savedProject, globalDefault] = await Promise.all([
      gitStatus(projectPath),
      securityAudit(projectPath),
      getProjectConfig(projectPath),
      getDefaultPlatform()
    ]);

    if (!git.hasRepository) {
      console.log(`  ${c.error("[ERROR]")} No .git repository found in ${projectPath}\n`);
      return;
    }

    if (!audit.safeToDeploy) {
      console.log(`  ${c.error("[!] SECURITY WARNING:")} ${audit.summary}`);
      for (const s of audit.exposedSecrets) {
        console.log(`    ${c.warn("->")} ${s.relativePath}:${s.line} (${s.keyName}: ${s.maskedPreview})`);
      }
      const fixNow = await prompter.askWithDefault(
        `  ${c.highlight("-> Fix exposed secrets before pushing to GitHub? (Y/n)")}`,
        "y"
      );
      if (fixNow.toLowerCase() !== "y" && fixNow.toLowerCase() !== "yes") {
        console.log(`  ${c.error("[ERROR]")} Push aborted to protect secrets.\n`);
        return;
      }
      const fixRes = await fixExposedSecrets(projectPath);
      console.log(`  ${c.success("[OK]")} ${fixRes.message}\n`);
    } else if (audit.gitignoreMissingEnv) {
      await ensureSafeGitignore(projectPath);
    }

    const msg =
      git.uncommittedChanges && git.uncommittedChanges > 0
        ? await prompter.askWithDefault(
            `  ${c.highlight("-> Commit message for GitHub push")}`,
            git.suggestedCommitMessage || "feat: update project"
          )
        : "chore: push pending commits";

    const pushRes = await gitCommitAndPush(projectPath, msg);
    if (!pushRes.success) {
      console.log(`  ${c.error("[ERROR]")} Git push failed: ${pushRes.error}\n`);
      return;
    }

    console.log(`  ${c.success("[OK]")} Pushed to GitHub (${pushRes.commitHash}).\n`);

    const targetPlatform = savedProject?.platform || globalDefault;
    const platformHint = targetPlatform ? getProvider(targetPlatform).info.displayName : "your hosting platform";
    const updateChoice = await prompter.askWithDefault(
      `  ${c.highlight(`-> Code pushed to GitHub. Do you also want to update the live website on ${platformHint}? (Y/n)`)}`,
      "y"
    );

    if (updateChoice.toLowerCase() === "y" || updateChoice.toLowerCase() === "yes") {
      await runDeployWizard(projectPath, prompter);
    } else {
      console.log(`  ${c.gray("->")} GitHub updated. Skipped live website redeploy.\n`);
    }
  } finally {
    if (ownPrompter) {
      prompter.close();
    }
  }
}

export async function runDomainWizard(
  targetPath: string = process.cwd(),
  existingPrompter?: TerminalPrompter
): Promise<void> {
  const ownPrompter = !existingPrompter;
  const prompter = existingPrompter || createPrompter();
  const projectPath = path.resolve(targetPath);

  try {
    const updateInfo = await checkForUpdates();
    if (ownPrompter) {
      printBanner(updateInfo);
    }

    console.log(`  ${c.badge(" DOMAIN MANAGER ", 231, 186, 5, 0, 0, 0)}  ${c.bold("Bind or Switch Custom Domain")}`);
    console.log(`  ${c.gray("[*]")}  ${c.bold("Directory:")} ${c.dim(projectPath)}\n`);

    const [savedProject, globalDefault, statuses] = await Promise.all([
      getProjectConfig(projectPath),
      getDefaultPlatform(),
      getPlatformAuthStatuses(projectPath)
    ]);

    const suggested = savedProject?.platform || globalDefault || "vercel";
    const suggestedIndex = Math.max(0, ALL_PLATFORMS.indexOf(suggested));

    statuses.forEach((entry, idx) => {
      const badge = entry.authenticated ? c.success("[OK]") : c.warn("[!]");
      console.log(`    ${c.brandYellow(`${idx + 1}.`)} ${c.bold(entry.platform.displayName.padEnd(18))} ${badge}`);
    });

    const platInput = await prompter.askWithDefault(
      `\n  ${c.highlight("-> Select platform (1-6 or name)")}`,
      String(suggestedIndex + 1)
    );
    const asNumber = Number.parseInt(platInput, 10);
    const chosenPlatform =
      !Number.isNaN(asNumber) && asNumber >= 1 && asNumber <= ALL_PLATFORMS.length
        ? ALL_PLATFORMS[asNumber - 1]
        : normalizePlatform(platInput);

    if (!chosenPlatform) {
      console.log(`\n  ${c.error("[ERROR]")} Unknown platform '${platInput}'.\n`);
      return;
    }

    const projectName = await prompter.askWithDefault(
      `  ${c.highlight("-> Project / site name")}`,
      savedProject?.projectName || inferDefaultProjectName(projectPath)
    );

    const newDomain = await prompter.ask(`  ${c.highlight("-> New domain or subdomain (e.g. myapp.com or my-app): ")}`);
    if (!newDomain.trim()) {
      console.log(`\n  ${c.warn("[!]")} Domain cannot be empty.\n`);
      return;
    }

    console.log(`  ${c.gray("[*]")} Checking domain availability...`);
    const avail = await checkDomainAvailability(newDomain.trim(), chosenPlatform, projectPath);
    if (!avail.available) {
      console.log(`  ${c.warn("[!]")} ${avail.message}`);
      if (avail.bestAlternatives?.length) {
        console.log(`  ${c.gray("-> Alternatives:")} ${avail.bestAlternatives.map((a) => a.domainName).join(", ")}`);
      }
      return;
    }

    const oldDomain = await prompter.ask(
      `  ${c.gray("-> Previous domain to remove/redirect (optional - press Enter to skip): ")}`
    );
    let oldAction: "remove" | "redirect" = "redirect";
    if (oldDomain.trim()) {
      const act = await prompter.askWithDefault(
        `  ${c.highlight("-> Action for old domain (redirect/remove)")}`,
        "redirect"
      );
      oldAction = act.toLowerCase() === "remove" ? "remove" : "redirect";
    }

    const res = await manageDomain(
      projectName,
      newDomain.trim(),
      oldDomain.trim() || undefined,
      oldAction,
      chosenPlatform,
      projectPath
    );

    console.log(`\n  ${c.success("[OK]")} ${res.message}`);
    if (res.dnsInstructions?.length) {
      console.log(`  ${c.bold("DNS Setup:")}`);
      for (const line of res.dnsInstructions) {
        console.log(`    ${c.brandYellow("->")} ${line}`);
      }
    }
    console.log("");
  } catch (err) {
    console.log(`\n  ${c.error("[ERROR]")} ${err instanceof Error ? err.message : String(err)}\n`);
  } finally {
    if (ownPrompter) {
      prompter.close();
    }
  }
}
