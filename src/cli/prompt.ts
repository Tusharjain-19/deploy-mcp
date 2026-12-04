import readline from "readline";
import { c } from "../utils/colors.js";
import { setPlatformCredentials } from "../utils/config.js";
import { getProvider } from "../providers/registry.js";
import type { DeployPlatform } from "../providers/types.js";
import type { VersionCheckResult } from "../utils/version-checker.js";

export interface TerminalPrompter {
  ask(prompt: string): Promise<string>;
  askWithDefault(prompt: string, defaultValue: string): Promise<string>;
  close(): void;
}

export function createPrompter(): TerminalPrompter {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const ask = (prompt: string): Promise<string> =>
    new Promise((resolve) => {
      rl.question(prompt, resolve);
    });

  const askWithDefault = async (prompt: string, defaultValue: string): Promise<string> => {
    const answer = await ask(`${prompt} ${c.gray(`[${defaultValue}]`)}: `);
    const trimmed = answer.trim();
    return trimmed.length > 0 ? trimmed : defaultValue;
  };

  return {
    ask,
    askWithDefault,
    close: () => rl.close()
  };
}

export function printBanner(updateInfo?: VersionCheckResult): void {
  const rawAsciiLines = [
    `  ██████╗ ███████╗██████╗ ██╗      ██████╗ ██╗   ██╗    ███╗   ███╗  ██████╗  ██████╗ `,
    `  ██╔══██╗██╔════╝██╔══██╗██║     ██╔═══██╗╚██╗ ██╔╝    ████╗ ████║ ██╔════╝  ██╔══██╗`,
    `  ██║  ██║█████╗  ██████╔╝██║     ██║   ██║ ╚████╔╝     ██╔████╔██║ ██║       ██████╔╝`,
    `  ██║  ██║██╔══╝  ██╔═══╝ ██║     ██║   ██║  ╚██╔╝      ██║╚██╔╝██║ ██║       ██╔═══╝ `,
    `  ██████╔╝███████╗██║     ███████╗╚██████╔╝   ██║       ██║ ╚═╝ ██║ ╚██████╗  ██║     `,
    `  ╚═════╝ ╚══════╝╚═╝     ╚══════╝ ╚═════╝    ╚═╝       ╚═╝     ╚═╝  ╚═════╝  ╚═╝     `
  ];

  const coloredLogo = rawAsciiLines.map((line) => c.brand(line)).join("\n");
  const divider = c.gray("─".repeat(78));

  console.log(`
${coloredLogo}

  ${c.bold(c.brandYellow("Deploy your website in seconds directly from your AI editor."))}
  ${c.gray("Documentation:")} ${c.underline(c.brandButter("https://github.com/Tusharjain-19/deploy-mcp#readme"))}

  ${divider}
  `);

  if (updateInfo?.hasUpdate) {
    console.log(
      `  ${c.badge(" UPDATE AVAILABLE ", 231, 186, 5, 0, 0, 0)} ${c.yellow(
        `Newer version is ready: v${updateInfo.latestVersion}`
      )}`
    );
    console.log(`  ${c.gray("Run update:")} ${c.code(updateInfo.updateCommand)}\n`);
  }
}

export async function configurePlatformInteractive(
  platform: DeployPlatform,
  prompter: TerminalPrompter
): Promise<boolean> {
  const provider = getProvider(platform);
  const info = provider.info;

  console.log(`\n  ${c.badge(` ${info.displayName.toUpperCase()} `, 231, 186, 5, 0, 0, 0)} ${c.bold("Account Setup")}`);
  console.log(`  ${c.gray("-> Open in browser:")} ${c.underline(c.brandYellow(info.tokenUrl))}`);
  console.log(`  ${c.gray("-> Create:")} ${c.bold(info.tokenName)}\n`);

  const token = await prompter.ask(`  ${c.highlight(`-> Paste your ${info.shortLabel} token/key (or leave empty to skip): `)}`);
  const cleanToken = token.trim();
  if (!cleanToken) {
    console.log(`  ${c.warn("[!]")} Skipped ${info.displayName} setup.\n`);
    return false;
  }

  let extra: Record<string, string> | undefined;
  if (platform === "cloudflare-pages") {
    const accountId = await prompter.ask(
      `  ${c.gray("-> Cloudflare Account ID (optional - press Enter to auto-detect): ")}`
    );
    if (accountId.trim()) {
      extra = { accountId: accountId.trim() };
    }
  }

  console.log(`  ${c.gray("[*]")} Verifying ${info.displayName} credentials...`);
  const verification = await provider.verifyToken(cleanToken, extra);

  if (!verification.valid) {
    console.log(`  ${c.error("[ERROR]")} ${verification.error || "Verification failed."}\n`);
    return false;
  }

  if (platform === "render" && verification.extra?.deployHookUrl) {
    await setPlatformCredentials("render", { deployHookUrl: verification.extra.deployHookUrl });
  } else {
    await setPlatformCredentials(platform, {
      token: cleanToken,
      ...(verification.extra || {})
    } as any);
  }

  console.log(
    `  ${c.success("[OK]")} ${c.bold(`${info.displayName} verified:`)} ${c.brandYellow(
      verification.accountName || "Authenticated"
    )}\n`
  );
  return true;
}
