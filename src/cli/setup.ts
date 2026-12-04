import {
  getDefaultPlatform,
  setDefaultPlatform
} from "../utils/config.js";
import { checkForUpdates } from "../utils/version-checker.js";
import { c } from "../utils/colors.js";
import {
  ALL_PLATFORMS,
  getPlatformAuthStatuses,
  getProvider,
  normalizePlatform
} from "../providers/registry.js";
import type { DeployPlatform } from "../providers/types.js";
import {
  configurePlatformInteractive,
  createPrompter,
  printBanner,
  type TerminalPrompter
} from "./prompt.js";

function parseSelection(input: string, count: number): number[] {
  const cleaned = input.trim().toLowerCase();
  if (!cleaned) return [];
  if (cleaned === "all" || cleaned === "*") {
    return Array.from({ length: count }, (_, i) => i);
  }
  const indices = new Set<number>();
  for (const part of cleaned.split(/[,\s]+/)) {
    const num = Number.parseInt(part, 10);
    if (!Number.isNaN(num) && num >= 1 && num <= count) {
      indices.add(num - 1);
    } else {
      const aliased = normalizePlatform(part);
      if (aliased) {
        const idx = ALL_PLATFORMS.indexOf(aliased);
        if (idx >= 0) indices.add(idx);
      }
    }
  }
  return Array.from(indices);
}

export async function runSetup(existingPrompter?: TerminalPrompter): Promise<void> {
  const ownPrompter = !existingPrompter;
  const prompter = existingPrompter || createPrompter();
  const divider = c.gray("─".repeat(78));

  try {
    const updateInfo = await checkForUpdates();
    const defaultPlatform = await getDefaultPlatform();
    const statuses = await getPlatformAuthStatuses(process.cwd());

    if (ownPrompter) {
      printBanner(updateInfo);
    }

    console.log(`  ${c.badge(" MULTI-PLATFORM SETUP ", 231, 186, 5, 0, 0, 0)}  ${c.bold("Choose Platforms to Configure")}`);
    console.log(`  ${c.gray("[*]")}  ${c.bold("Directory:")} ${c.dim(process.cwd())}\n`);

    statuses.forEach((entry, idx) => {
      const statusBadge = entry.authenticated
        ? c.success("[OK] Configured")
        : c.warn("[!] Not configured");
      const defTag = defaultPlatform === entry.platform.id ? c.brandButter(" (default)") : "";
      const num = c.brandYellow(`${idx + 1}.`);
      const name = c.bold(entry.platform.displayName.padEnd(18));
      console.log(`    ${num} ${name} ${statusBadge}${defTag}`);
      console.log(`       ${c.dim(entry.platform.description)}`);
    });

    console.log(`\n  ${c.gray("-> Enter numbers (e.g. 1,2,4), 'all', or press Enter to skip:")}`);
    const selectionRaw = await prompter.ask(`  ${c.highlight("-> Platforms to configure: ")}`);
    const selectedIndices = parseSelection(selectionRaw, statuses.length);

    const configuredNow: DeployPlatform[] = [];
    for (const idx of selectedIndices) {
      const target = statuses[idx].platform.id;
      const ok = await configurePlatformInteractive(target, prompter);
      if (ok) configuredNow.push(target);
    }

    // Refresh auth status and pick default platform if desired
    const updatedStatuses = await getPlatformAuthStatuses(process.cwd());
    const readyPlatforms = updatedStatuses.filter((s) => s.authenticated);

    if (readyPlatforms.length > 0) {
      const currentDefault = (await getDefaultPlatform()) || readyPlatforms[0].platform.id;
      console.log(`  ${divider}\n`);
      console.log(`  ${c.badge(" DEFAULT PLATFORM ", 107, 158, 90, 0, 0, 0)}  ${c.bold("Select Your Default Platform")}\n`);
      updatedStatuses.forEach((entry, idx) => {
        const tag = entry.authenticated ? c.success("[OK]") : c.dim("[ ]");
        console.log(`    ${c.brandYellow(`${idx + 1}.`)} ${entry.platform.displayName.padEnd(18)} ${tag}`);
      });

      const defIdx = ALL_PLATFORMS.indexOf(currentDefault);
      const defChoice = await prompter.askWithDefault(
        `\n  ${c.highlight("-> Default platform number or name")}`,
        String(defIdx >= 0 ? defIdx + 1 : 1)
      );
      const parsedDef = parseSelection(defChoice, ALL_PLATFORMS.length);
      if (parsedDef.length > 0) {
        const chosen = ALL_PLATFORMS[parsedDef[0]];
        await setDefaultPlatform(chosen);
        console.log(
          `  ${c.success("[OK]")} Default platform set to ${c.brandYellow(getProvider(chosen).info.displayName)}.\n`
        );
      }
    }

    console.log(`  ${divider}\n`);
    console.log(`  ${c.badge(" IDE INTEGRATION ", 144, 99, 66, 246, 227, 184)}  ${c.bold("Add Deploy MCP to Your AI Editor")}\n`);

    console.log(`  ${c.badge(" CURSOR / CLAUDE DESKTOP ", 231, 186, 5, 0, 0, 0)}`);
    console.log(
      c.code(`
{
  "mcpServers": {
    "deploy": {
      "command": "npx",
      "args": ["-y", "deploymcp"]
    }
  }
}
      `)
    );

    console.log(`  ${divider}\n`);
    console.log(`  ${c.success("[OK] SETUP COMPLETE")}`);
    console.log(`  ${c.gray("-> Terminal deploy wizard:")} ${c.code("npx deploymcp deploy")}`);
    console.log(`  ${c.gray("-> Pre-flight check:")}       ${c.code("npx deploymcp check")}`);
    console.log(`  ${c.gray("-> Platform list:")}          ${c.code("npx deploymcp platforms")}\n`);
  } finally {
    if (ownPrompter) {
      prompter.close();
    }
  }
}
