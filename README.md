<div align="center">

```text
┌───────────────────────────────────────────────────────────────────────────────────────────┐
│  ● ● ● terminal : deploymcp                                                               │
├───────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                           │
│   ██████╗ ███████╗██████╗ ██╗      ██████╗ ██╗   ██╗    ███╗   ███╗  ██████╗  ██████╗     │
│   ██╔══██╗██╔════╝██╔══██╗██║     ██╔═══██╗╚██╗ ██╔╝    ████╗ ████║ ██╔════╝  ██╔══██╗    │
│   ██║  ██║█████╗  ██████╔╝██║     ██║   ██║ ╚████╔╝     ██╔████╔██║ ██║       ██████╔╝    │
│   ██║  ██║██╔══╝  ██╔═══╝ ██║     ██║   ██║  ╚██╔╝      ██║╚██╔╝██║ ██║       ██╔═══╝     │
│   ██████╔╝███████╗██║     ███████╗╚██████╔╝   ██║       ██║ ╚═╝ ██║ ╚██████╗  ██║         │
│   ╚═════╝ ╚══════╝╚═╝     ╚══════╝ ╚═════╝    ╚═╝       ╚═╝     ╚═╝  ╚═════╝  ╚═╝         │
│                                                                                           │
│         Multi-Platform Deployment Automation for AI Coding Editors & Terminal.            │
│         Live Showcase : https://deploymcp.vercel.app/                                     │
│         npm Package   : https://www.npmjs.com/package/deploymcp                           │
│         Repository    : https://github.com/Tusharjain-19/deploy-mcp                       │
│                                                                                           │
└───────────────────────────────────────────────────────────────────────────────────────────┘
```

# Deploy MCP

### Multi-platform deployment automation across 6 global cloud hosts directly from your AI coding editor or terminal.

[![Version 2.0](https://img.shields.io/badge/Deploy%20MCP-v2.0.0-E7BA05?style=for-the-badge&labelColor=000000)](https://github.com/Tusharjain-19/deploy-mcp)
[![Live Site](https://img.shields.io/badge/Live%20Site-deploymcp.vercel.app-6B9E5A?style=for-the-badge&labelColor=000000)](https://deploymcp.vercel.app/)
[![npm version](https://img.shields.io/npm/v/deploymcp?color=E7BA05&style=for-the-badge&logo=npm&logoColor=000000)](https://www.npmjs.com/package/deploymcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-E7BA05.svg?style=for-the-badge&labelColor=000000&color=E7BA05)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5%2F7-000000?style=for-the-badge&logo=typescript&logoColor=E7BA05)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-000000?style=for-the-badge&logo=nodedotjs&logoColor=6B9E5A)](https://nodejs.org/)
[![MCP Protocol](https://img.shields.io/badge/MCP-Protocol-000000?style=for-the-badge&logo=anthropic&logoColor=E7BA05)](https://modelcontextprotocol.io/)

**Free. Open source. Zero server costs. Zero credential leaks.**

[Live Website](https://deploymcp.vercel.app/) • [Platforms](#supported-platforms) • [Quickstart](#quickstart-guide) • [CLI Suite](#cli-command-suite) • [25 MCP Tools](#25-autonomous-mcp-tools) • [Security Guard](#zero-trust-security--code-secret-guard) • [Project Structure](#repository-structure) • [Local Development](#local-development--testing)

</div>

---

## Star This Project

> If Deploy MCP speeds up your shipping workflow, consider giving it a star on GitHub. It directly supports ongoing development across new hosting providers, diagnostics, and IDE integrations.

[![GitHub stars](https://img.shields.io/github/stars/Tusharjain-19/deploy-mcp?style=social)](https://github.com/Tusharjain-19/deploy-mcp)

---

## Overview

**Deploy MCP** (`deploymcp`) is an open-source Model Context Protocol (MCP) server and interactive CLI tool built for **Cursor**, **VS Code / Claude Extension**, **Antigravity AI**, **Windsurf**, **Claude Desktop**, and terminal-first workflows. It automates framework detection, pre-flight local builds, secret leak prevention, environment synchronization, custom domain routing, cloud log inspection, self-healing error diagnosis, and multi-platform deployments across **6 global hosting providers**.

```text
You:  "Scan for secrets, verify my build, and deploy this app."

AI:   [OK] Security Audit  : 0 hardcoded keys, 0 tracked .env files
      [OK] Framework       : Vite + React (npm run build -> dist/)
      [OK] Local Dry Run   : Passed (0 TypeScript errors, bundle ready)
      [OK] Environment Sync: Pushed keys locally over TLS (values redacted from AI)
      [OK] Deployment      : Published via Vercel / Cloudflare / GitHub / Netlify / Railway / Render
      [OK] Live URL        : https://my-app.vercel.app (READY)
```

---

## Supported Platforms

Deploy MCP unifies 6 major static, edge, and full-stack hosting providers under a single consistent MCP + CLI interface ([src/providers/registry.ts](src/providers/registry.ts)):

| Platform | Provider ID (`enum`) | Scope | Default Domain Suffix | Env Sync | Custom Domains | CLI / API Support | Token / Key Dashboard |
| -------- | -------------------- | ----- | --------------------- | -------- | -------------- | ----------------- | --------------------- |
| **Vercel** | `vercel` | Frontend + Serverless | `.vercel.app` | Yes | Yes | REST API + `vercel` | [Create Vercel Token](https://vercel.com/account/tokens) |
| **Cloudflare Pages** | `cloudflare-pages` | Global Edge Static + Functions | `.pages.dev` | Yes | Yes | API + `wrangler` | [Create Cloudflare Token](https://dash.cloudflare.com/profile/api-tokens) |
| **GitHub Pages** | `github-pages` | Static Sites via Branch/Repo | `.github.io` | N/A | Yes | GitHub API + `gh` | [Create GitHub PAT](https://github.com/settings/tokens/new?scopes=repo&description=deploy-mcp) |
| **Netlify** | `netlify` | Static + Edge Functions | `.netlify.app` | Yes | Yes | Netlify API + `netlify` | [Create Netlify Token](https://app.netlify.com/user/applications#personal-access-tokens) |
| **Railway** | `railway` | Full-Stack, APIs, Workers & DBs | `.up.railway.app` | Yes | Yes | Railway GraphQL + `railway` | [Create Railway Token](https://railway.com/account/tokens) |
| **Render** | `render` | Web Services, APIs & Static | `.onrender.com` | Yes | Yes | Render API + Deploy Hooks | [Create Render API Key](https://dashboard.render.com/u/settings#api-keys) |

Each project remembers its preferred target platform locally inside `~/.deploy-mcp/config.json` ([src/utils/config.ts](src/utils/config.ts)), while still allowing instant per-deploy switching (`deploy_project`, `update_and_deploy`, `smart_deploy`).

---

## Quickstart Guide

### Step 1: Run the Interactive Setup Wizard

Run in any terminal (no global installation required):

```bash
npx deploymcp setup
```

*(Also aliased as `npx deploy-mcp setup`)*

What the interactive wizard does ([src/cli/setup.ts](src/cli/setup.ts)):
1. **Configures Provider Tokens**: Guides you through setting API tokens for any combination of Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, or Render.
2. **Sets Global Default Host**: Lets you choose a default deployment platform and verify credentials against live API endpoints.
3. **Stores Config Locally**: Writes credentials exclusively to `~/.deploy-mcp/config.json` on your machine.
4. **Outputs Copy-Ready IDE JSON**: Prints ready-to-paste MCP server blocks for your AI editor.

### Step 2: Connect Your AI Editor

Add Deploy MCP to your AI editor's MCP configuration file:

#### Cursor IDE
- **Windows**: `%APPDATA%\Cursor\User\settings\cursor_settings.json`
- **macOS / Linux**: `~/.cursor/rules/cursor_settings.json`

```json
{
  "mcpServers": {
    "deploy": {
      "command": "npx",
      "args": ["-y", "deploymcp"]
    }
  }
}
```

#### VS Code / Claude Extension / Antigravity AI
- **Open Settings**: `Ctrl+Shift+P` (Windows/Linux) or `Cmd+Shift+P` (macOS) -> **Preferences: Open User Settings (JSON)**

```json
{
  "claude.mcp.servers": [
    {
      "name": "deploy",
      "command": "npx",
      "args": ["-y", "deploymcp"]
    }
  ]
}
```

#### Windsurf / Codeium
- **Windows**: `%USERPROFILE%\.codeium\windsurf\mcp_config.json`
- **macOS / Linux**: `~/.codeium/windsurf/mcp_config.json`

```json
{
  "mcpServers": {
    "deploy": {
      "command": "npx",
      "args": ["-y", "deploymcp"]
    }
  }
}
```

#### Claude Desktop
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "deploy": {
      "command": "npx",
      "args": ["-y", "deploymcp"]
    }
  }
}
```

### Step 3: Deploy From Chat

Open any web or backend repository and ask your AI assistant:

```text
"Audit secrets, check the local build, and deploy this project."
```

Or specify a host explicitly:

```text
"Deploy this site to Cloudflare Pages."
"Check domains and bind example.com with 308 redirect on Vercel."
"Update my code, commit cleanly, and redeploy on Railway."
```

---

## CLI Command Suite

Run interactive deployment and diagnostics directly from your terminal ([src/cli/index.ts](src/cli/index.ts), [src/cli/deploy-wizard.ts](src/cli/deploy-wizard.ts)):

| Command | Purpose |
| ------- | ------- |
| `npx deploymcp` | Launches interactive 7-option TTY launcher menu (when run without args in a terminal) |
| `npx deploymcp deploy [path]` | Interactive deployment wizard across all 6 supported platforms |
| `npx deploymcp update [path]` | Interactive update, git commit/push, and redeploy workflow |
| `npx deploymcp push [path]` | Securely commits/pushes to GitHub and asks whether to also update the live website |
| `npx deploymcp domain [path]` | Interactive custom domain availability, assignment, and redirect wizard |
| `npx deploymcp setup` | Guided setup wizard for platform API tokens, default host, and IDE JSON snippets |
| `npx deploymcp check` | Runs local framework detection, build dry-run, `.env` leak check, and Code Secret Guard scan |
| `npx deploymcp platforms` | Lists all 6 platforms with live local authentication status and default selection |
| `npx deploymcp version` | Displays the installed `deploymcp` version (`-v`, `--version`) |

---

## 25 Autonomous MCP Tools

Every tool registered in [src/index.ts](src/index.ts) ships with explicit MCP safety annotations (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`) and Zod/JSON schema validation:

### Multi-Platform Deployment & Lifecycle

| Tool Name | Access | Implementation | Description |
| --------- | ------ | -------------- | ----------- |
| `list_platforms` | Read-Only | [src/tools/multi-deploy.ts](src/tools/multi-deploy.ts) | Lists all 6 supported hosting platforms, auth status, and saved project preference |
| `deploy_project` | Write | [src/tools/multi-deploy.ts](src/tools/multi-deploy.ts) | Deploys to Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, or Render (prompts when target is unset) |
| `update_and_deploy` | Write | [src/tools/multi-deploy.ts](src/tools/multi-deploy.ts) | Optionally commits/pushes dirty git changes and redeploys to the project's chosen platform |
| `smart_deploy` | Write | [src/tools/smart-deploy.ts](src/tools/smart-deploy.ts) | Full deployment pipeline with status polling (`maxPollSeconds`) and automatic failure diagnosis |
| `deploy_to_vercel` | Write | [src/tools/deploy.ts](src/tools/deploy.ts) | Direct Vercel edge upload and deployment trigger |
| `get_deployment_status` | Read-Only | [src/tools/deploy.ts](src/tools/deploy.ts) | Checks live build state (`BUILDING`, `READY`, `ERROR`, etc.) on the target platform |
| `get_deployment_logs` | Read-Only | [src/tools/logs.ts](src/tools/logs.ts) | Retrieves remote build and serverless log output across platforms |
| `diagnose_build_failure` | Read-Only | [src/tools/diagnose.ts](src/tools/diagnose.ts) | Inspects failed cloud build logs and emits root-cause fix instructions for AI auto-repair |
| `delete_project` | Destructive | [src/tools/delete-project.ts](src/tools/delete-project.ts) | Deletes a remote project only after native OS confirmation dialog approval |

### Pre-Flight Readiness & Project Intelligence

| Tool Name | Access | Implementation | Description |
| --------- | ------ | -------------- | ----------- |
| `detect_project` | Read-Only | [src/utils/framework-detector.ts](src/utils/framework-detector.ts) | Identifies framework, package manager, build commands, and output directories |
| `check_project` | Read-Only | [src/tools/check-project.ts](src/tools/check-project.ts) | Validates deployment readiness and dry-run build verification |
| `project_report` | Read-Only | [src/tools/project-report.ts](src/tools/project-report.ts) | Produces comprehensive pre-flight report combining framework, build, env, and git state |
| `check_for_updates` | Read-Only | [src/utils/version-checker.ts](src/utils/version-checker.ts) | Checks npm registry (`deploymcp`) for newer releases |

### Zero-Trust Security & Environment Variables

| Tool Name | Access | Implementation | Description |
| --------- | ------ | -------------- | ----------- |
| `security_audit` | Read-Only | [src/tools/security-workflow.ts](src/tools/security-workflow.ts) | Scans codebase for hardcoded API keys/tokens, client-bundle leaks, `.gitignore` rules, and tracked `.env` files |
| `fix_exposed_secrets` | Write | [src/tools/security-workflow.ts](src/tools/security-workflow.ts) | Moves hardcoded secrets into local `.env`, rewrites source literals to `process.env.<KEY>`, updates `.env.example`/`.gitignore`, and untracks `.env` from Git |
| `validate_environment_variables` | Read-Only | [src/tools/env-vars.ts](src/tools/env-vars.ts) | Validates required `.env` keys against `.env.example` |
| `scan_env` | Read-Only | [src/tools/env-vars.ts](src/tools/env-vars.ts) | Extracts `.env` key names only; secret values are completely redacted from LLM responses |
| `compare_env` | Read-Only | [src/tools/env-vars.ts](src/tools/env-vars.ts) | Diffs local environment keys against remote cloud project configuration |
| `sync_env` | Write | [src/tools/env-vars.ts](src/tools/env-vars.ts) | Syncs environment variables directly from local disk to cloud provider over HTTPS without sending values through AI chat |
| `create_env_example` | Write | [src/tools/env-vars.ts](src/tools/env-vars.ts) | Generates safe `.env.example` templates with secret values stripped |

### Git Hygiene & Custom Domain Routing

| Tool Name | Access | Implementation | Description |
| --------- | ------ | -------------- | ----------- |
| `git_status` | Read-Only | [src/tools/git.ts](src/tools/git.ts) | Inspects working tree cleanliness, active branch, and pending commits |
| `git_commit_and_push` | Write | [src/tools/git.ts](src/tools/git.ts) | Commits and pushes to GitHub; optionally redeploys to the saved hosting platform (`deployToPlatform: true`) or prompts to ask the user whether to update the live website |
| `check_env_leak` | Read-Only | [src/tools/git.ts](src/tools/git.ts) | Checks `git ls-files` to catch accidentally tracked `.env` files prior to push/deploy |
| `check_domain_availability` | Read-Only | [src/tools/domains.ts](src/tools/domains.ts) | Verifies domain availability and suggests clean alternatives |
| `manage_domain` | Write | [src/tools/domains.ts](src/tools/domains.ts) | Binds custom domains, configures DNS targets, and switches redirects across supported hosts |

---

## Zero-Trust Security & Code Secret Guard

Deploy MCP treats local credentials and source secrets as strictly confidential:

1. **Zero Secret Echo to LLMs**: `scan_env`, `compare_env`, and `security_audit` return variable names or masked previews (e.g. first/last characters only) so raw API keys never enter your AI chat history or third-party model prompts.
2. **Code Secret Guard (`security_audit` + `fix_exposed_secrets`)**: Backed by [src/utils/secret-scanner.ts](src/utils/secret-scanner.ts), Deploy MCP detects hardcoded tokens (AWS, Stripe, OpenAI, Anthropic, GitHub, Vercel, Google/Firebase, database URIs, generic secret assignments) and frontend client-bundle exposure (e.g. secrets inside `NEXT_PUBLIC_*` / `VITE_*` client files), and can automatically refactor them into `.env` + `process.env.<KEY>` upon explicit confirmation.
3. **Direct Local TLS Transfer**: `sync_env` reads `.env` locally and pushes encrypted payloads straight to provider APIs without passing plaintext secret values back through MCP tool output.
4. **Native Destructive Confirmation**: `delete_project` prompts an interactive native OS confirmation dialog locally before touching remote infrastructure.
5. **Client-Side Rate Limiting**: Built-in sliding-window protection in [src/utils/rate-limiter.ts](src/utils/rate-limiter.ts) prevents runaway retry loops against cloud APIs.

---

## Repository Structure

```text
deploy-mcp/
├── .gitignore                        # Ignores node_modules, dist, .env, .vercel, website caches
├── LICENSE                           # MIT License
├── README.md                         # Project documentation (this file)
├── design.md                         # Canonical visual design tokens, typography & component architecture
├── package.json                      # MCP server package (`deploymcp` v2.0.0), CLI binaries & scripts
├── tsconfig.json                     # Node16/ES2020 TypeScript build configuration for server
├── vercel.json                       # Root Vercel build & SPA rewrite config (builds website/ -> website/dist)
├── vitest.config.ts                  # Vitest test runner configuration
│
├── src/                              # Deploy MCP server & CLI source
│   ├── index.ts                      # MCP server entry point & registration of all 25 MCP tools
│   ├── cli/
│   │   ├── index.ts                  # `deploymcp` CLI router & interactive 6-option TTY launcher
│   │   ├── setup.ts                  # Interactive token & IDE config setup wizard
│   │   ├── deploy-wizard.ts          # Guided deploy, update & custom domain CLI wizards
│   │   └── prompt.ts                 # Terminal UI banner & interactive prompt helpers
│   ├── providers/
│   │   ├── registry.ts               # Unified provider registry, aliases & auth checks
│   │   ├── types.ts                  # Provider interfaces & normalized deploy/log/domain contracts
│   │   ├── helpers.ts                # Shared HTTP/CLI provider helpers
│   │   ├── vercel.ts                 # Vercel provider adapter
│   │   ├── cloudflare-pages.ts       # Cloudflare Pages provider adapter
│   │   ├── github-pages.ts           # GitHub Pages provider adapter
│   │   ├── netlify.ts                # Netlify provider adapter
│   │   ├── railway.ts                # Railway provider adapter
│   │   └── render.ts                 # Render provider adapter
│   ├── tools/
│   │   ├── multi-deploy.ts           # `list_platforms`, `deploy_project`, `update_and_deploy`
│   │   ├── smart-deploy.ts           # Polling + self-healing orchestrator (`smart_deploy`)
│   │   ├── security-workflow.ts      # `security_audit`, `fix_exposed_secrets`
│   │   ├── check-project.ts          # Dry-run pre-flight build validator (`check_project`)
│   │   ├── project-report.ts         # Unified readiness auditor (`project_report`)
│   │   ├── deploy.ts                 # Vercel deploy & multi-platform status tools
│   │   ├── logs.ts                   # Build & runtime log fetcher (`get_deployment_logs`)
│   │   ├── diagnose.ts               # Build log error extractor (`diagnose_build_failure`)
│   │   ├── env-vars.ts               # Env validation, redacted scan, diff, sync & `.env.example`
│   │   ├── git.ts                    # Git status, safe commit/push & tracked `.env` leak detector
│   │   ├── domains.ts                # Availability check, binding & redirect manager
│   │   └── delete-project.ts         # Protected remote deletion with native OS prompt
│   ├── utils/
│   │   ├── secret-scanner.ts         # Regex/entropy secret detection & source refactoring engine
│   │   ├── framework-detector.ts     # Framework, package manager & output directory detection
│   │   ├── config.ts                 # Local config persistence (`~/.deploy-mcp/config.json`)
│   │   ├── errors.ts                 # Typed error & remediation classes
│   │   ├── filesystem.ts             # Safe path validation helpers
│   │   ├── scanner.ts                # Project file traversal helpers
│   │   ├── rate-limiter.ts           # Per-tool API rate limiter
│   │   ├── version-checker.ts        # npm version update check
│   │   └── colors.ts                 # ANSI terminal palette helpers
│   ├── vercel/
│   │   └── client.ts                 # Direct Vercel REST API client
│   └── __tests__/
│       ├── tools.test.ts             # Core tools, env redaction & version-check tests
│       ├── multi-platform.test.ts    # Multi-provider registry, config & routing tests
│       └── security-workflow.test.ts # Code Secret Guard & secret remediation tests
│
└── website/                          # Official Marketing, Playground & Docs Web App (deploymcp.vercel.app)
    ├── index.html                    # SEO, OpenGraph, GEO & pre-paint theme initialization
    ├── package.json                  # React 18, Vite 5, Three.js, Framer Motion, Lenis & @vercel/analytics
    ├── tailwind.config.js            # Brand color tokens (`#E7BA05`, `#F6E3B8`, `#6B9E5A`, `#906342`, `#000000`)
    ├── vercel.json                   # Standalone Vite SPA rewrite config for website-root deploys
    ├── vite.config.ts                # Vite bundler configuration
    ├── public/
    │   ├── favicon.svg               # Isometric deployment prism icon
    │   ├── robots.txt                # Search crawler rules
    │   ├── sitemap.xml               # Canonical URLs for all multipage routes
    │   ├── llms.txt & llms-full.txt  # AI / LLM discovery specifications
    │   ├── _redirects                # Static host fallback routing
    │   ├── logos/                    # Official SVG brand marks for all 6 supported platforms
    │   └── textures/                 # Three.js Earth albedo & night-lights textures
    └── src/
        ├── App.tsx                   # Multipage History API router, theme switcher & `<Analytics />`
        ├── index.css                 # Typography, Brutalist card system & Light/Dark color inversion rules
        ├── data/                     # `platformsData.ts`, `toolsData.ts`, `ideConfigs.ts`
        ├── pages/                    # `PlatformsPage`, `TerminalPage`, `ToolsPage`, `SecurityPage`, `DocsPage`, `DeveloperPage`, `ErrorPage`
        └── components/               # `Hero` (cycling platform showcase), `Navbar` (with Light/Dark toggle), `ThreeGlobe3D` (23 global edge PoPs), `TerminalSimulator`, `SelfHealingDemo`, `IdeConfigWizard`, `ToolExplorer`, `SecurityModel`, `HorizontalShowcaseRunway`, `CustomIcons` & `SvgLogos`
```

---

## Interactive Web Showcase (`deploymcp.vercel.app`)

The bundled Vite + React site inside [website/](website) powers **[https://deploymcp.vercel.app/](https://deploymcp.vercel.app/)**:

- **Multipage History API Routes**: [`/`](https://deploymcp.vercel.app/), [`/platforms`](https://deploymcp.vercel.app/platforms), [`/terminal`](https://deploymcp.vercel.app/terminal), [`/tools`](https://deploymcp.vercel.app/tools), [`/security`](https://deploymcp.vercel.app/security), [`/docs`](https://deploymcp.vercel.app/docs), [`/developer`](https://deploymcp.vercel.app/developer), and [`/error`](https://deploymcp.vercel.app/error).
- **Interactive 3D Edge Globe**: Powered by Three.js in [ThreeGlobe3D.tsx](website/src/components/ThreeGlobe3D.tsx), visualizing **23 edge nodes** across Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, and Render.
- **Light / Dark Color Inversion Toggle**: Built into [Navbar.tsx](website/src/components/Navbar.tsx) with custom CSS polarity inversion and `localStorage` persistence.
- **Zero-Icon-Bloat & Brand Compliance**: Bespoke inline SVG system ([CustomIcons.tsx](website/src/components/CustomIcons.tsx), [SvgLogos.tsx](website/src/components/SvgLogos.tsx)) and integrated `@vercel/analytics/react`.

---

## Local Development & Testing

### Prerequisites

- Node.js `>= 18`
- npm `>= 9`

### Install, Build & Test the MCP Server

```bash
git clone https://github.com/Tusharjain-19/deploy-mcp.git
cd deploy-mcp
npm install
npm run build
npm test
```

Running `npm test` executes Vitest across all 3 test suites (`tools.test.ts`, `multi-platform.test.ts`, `security-workflow.test.ts`).

### Run & Build the Showcase Website

```bash
# Build website from repo root
npm run build:website

# Build both MCP server and website
npm run build:all

# Start local Vite dev server for website UI work
cd website
npm install
npm run dev
```

---

## Documentation & Links

| Resource | Location |
| -------- | -------- |
| **Live Website** | [https://deploymcp.vercel.app/](https://deploymcp.vercel.app/) |
| **Online Docs** | [https://deploymcp.vercel.app/docs](https://deploymcp.vercel.app/docs) |
| **Platforms Directory** | [https://deploymcp.vercel.app/platforms](https://deploymcp.vercel.app/platforms) |
| **npm Package** | [https://www.npmjs.com/package/deploymcp](https://www.npmjs.com/package/deploymcp) |
| **GitHub Repository** | [https://github.com/Tusharjain-19/deploy-mcp](https://github.com/Tusharjain-19/deploy-mcp) |
| **Issue Tracker** | [https://github.com/Tusharjain-19/deploy-mcp/issues](https://github.com/Tusharjain-19/deploy-mcp/issues) |
| **Design Architecture** | [design.md](design.md) |
| **MCP Entry Point** | [src/index.ts](src/index.ts) |
| **Website Root** | [website/](website) |
| **Root Vercel Config** | [vercel.json](vercel.json) |
| **License (MIT)** | [LICENSE](LICENSE) |

---

## Contributing

Contributions, new provider adapters, diagnostic parsers, and UI refinements are welcome:

1. Fork [Tusharjain-19/deploy-mcp](https://github.com/Tusharjain-19/deploy-mcp).
2. Create a feature branch (`git checkout -b feat/your-feature`).
3. Ensure `npm run build`, `npm test`, and `npm run build:website` pass cleanly.
4. Open a Pull Request describing the change and verification steps.

---

## License

Distributed under the **MIT License**. Free for personal, open-source, and commercial usage. See [LICENSE](LICENSE) for complete terms.

<div align="center">

**Architected & Built by [Tushar Jain](https://tusharjain.in)**

[Website](https://deploymcp.vercel.app/) • [Portfolio](https://tusharjain.in) • [Contact](https://tusharjain.in/contact) • [GitHub](https://github.com/Tusharjain-19) • [npm](https://www.npmjs.com/package/deploymcp)

**If Deploy MCP saves you time, please give the repository a star on GitHub!**

[![GitHub stars](https://img.shields.io/github/stars/Tusharjain-19/deploy-mcp?style=social)](https://github.com/Tusharjain-19/deploy-mcp)

</div>
