import React, { useState } from 'react';
import {
  IconBook,
  IconTerminal,
  IconCpu,
  IconShield,
  IconBolt,
  IconCopy,
  IconCheck,
  IconArrowLeft,
  IconGlobe,
  IconExternalLink
} from '../components/CustomIcons';
import { HaikeiContourBackground } from '../components/HaikeiDecorations';
import { FadeIn } from '../components/motion/MotionPrimitives';
import { MCP_TOOLS } from '../data/toolsData';
import { PLATFORMS_DATA } from '../data/platformsData';
import { IDE_CONFIGS } from '../data/ideConfigs';
import { PlatformLogo } from '../components/SvgLogos';
import { playClickSound, playSuccessSound } from '../utils/soundEffects';

interface DocsPageProps {
  onBackToHome: () => void;
}

export const DocsPage: React.FC<DocsPageProps> = ({ onBackToHome }) => {
  const [activeTab, setActiveTab] = useState<
    'quickstart' | 'platforms' | 'tools' | 'cli' | 'ide' | 'security' | 'faq'
  >('quickstart');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const handleCopy = (text: string) => {
    playSuccessSound();
    navigator.clipboard.writeText(text);
    setCopiedCmd(text);
    setTimeout(() => setCopiedCmd(null), 2000);
  };

  const navItems = [
    { id: 'quickstart', label: 'Quickstart Guide', icon: IconBook },
    { id: 'platforms', label: '6 Platforms Setup', icon: IconGlobe },
    { id: 'tools', label: `${MCP_TOOLS.length} MCP Tools Reference`, icon: IconBolt },
    { id: 'cli', label: 'CLI Commands Suite', icon: IconTerminal },
    { id: 'ide', label: 'IDE & Agent Config', icon: IconCpu },
    { id: 'security', label: 'Secret Guard & Security', icon: IconShield },
    { id: 'faq', label: 'Troubleshooting & FAQ', icon: IconBook },
  ];

  return (
    <div className="min-h-screen bg-[#000000] text-[#F6E3B8] pt-8 pb-20 relative overflow-hidden">
      <HaikeiContourBackground strokeColor="rgba(246, 227, 184, 0.04)" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* Navigation Breadcrumb */}
        <FadeIn direction="down">
          <div className="flex items-center justify-between pb-6 mb-8 border-b border-[#F6E3B8]/15 text-xs font-mono">
            <button
              onClick={() => { playClickSound(); onBackToHome(); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#000000] border border-[#F6E3B8]/20 hover:border-[#E7BA05] text-[#F6E3B8] transition-all cursor-pointer"
            >
              <IconArrowLeft className="w-3.5 h-3.5" />
              <span>BACK TO OVERVIEW</span>
            </button>
            <div className="flex items-center gap-2 text-[#E7BA05]">
              <span className="w-2 h-2 rounded-full bg-[#E7BA05] animate-pulse" />
              <span>DOCUMENTATION // MULTI-PLATFORM DEPLOYMENT AUTOMATION</span>
            </div>
          </div>
        </FadeIn>

        {/* Docs Container */}
        <div className="rounded-3xl bg-[#000000] border border-[#F6E3B8]/20 shadow-2xl overflow-hidden flex flex-col md:flex-row min-h-[760px]">

          {/* Docs Navigation Sidebar */}
          <div className="w-full md:w-64 bg-[#000000] border-b md:border-b-0 md:border-r border-[#F6E3B8]/15 p-4 space-y-1.5 shrink-0 font-mono text-xs">
            {navItems.map(item => {
              const IconComp = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => { playClickSound(); setActiveTab(item.id as typeof activeTab); }}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#E7BA05] text-[#000000] shadow-sm font-black'
                      : 'text-[#F6E3B8]/70 hover:text-[#E7BA05] hover:bg-[#E7BA05]/10'
                  }`}
                >
                  <IconComp className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Docs Main Content Panel */}
          <div className="flex-1 p-6 sm:p-10 overflow-y-auto max-h-[820px] space-y-8 font-sans">

            {/* TAB 1: QUICKSTART GUIDE */}
            {activeTab === 'quickstart' && (
              <div className="space-y-6">
                <div>
                  <div className="flex items-center gap-2.5 mb-2 flex-wrap">
                    <h2 className="font-syne font-black text-2xl sm:text-3xl text-[#F6E3B8] uppercase">
                      QUICKSTART GUIDE
                    </h2>
                    <span className="text-[10px] font-mono font-bold bg-[#E7BA05] text-[#000000] px-2 py-0.5 rounded-full">
                      6 PLATFORMS • $0 FREE
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#F6E3B8]/80 leading-relaxed">
                    Go from local code to a live HTTPS URL on Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, or Render in under 60 seconds, with automatic secret leak protection and local build validation.
                  </p>
                </div>

                {[
                  {
                    step: 'STEP 1: CONFIGURE ONE OR MORE PLATFORMS',
                    cmd: 'npx deploymcp setup',
                    desc: 'Interactive wizard: pick any of the 6 platforms, paste your token (verified live), set a default host, and save credentials locally in ~/.deploy-mcp/config.json.'
                  },
                  {
                    step: 'STEP 2: RUN PRE-FLIGHT BUILD & CODE SECRET AUDIT',
                    cmd: 'npx deploymcp check',
                    desc: 'Detects your framework (Next.js, Vite, React, Vue, Astro, Remix), runs a local test build, scans source files for hardcoded API keys, and verifies no .env files are tracked in Git.'
                  },
                  {
                    step: 'STEP 3: PICK YOUR HOST & DEPLOY',
                    cmd: 'npx deploymcp deploy',
                    desc: 'Asks where you want to deploy in your terminal, configures auth inline if needed, builds, uploads safely, remembers your platform preference, and prints your live HTTPS URL.'
                  },
                  {
                    step: 'STEP 4: UPDATE CODE OR SWITCH CUSTOM DOMAINS',
                    cmd: 'npx deploymcp update',
                    desc: 'Safely commits/pushes code updates (after secret scan) and redeploys. Use "npx deploymcp domain" anytime to bind or redirect custom domains and GitHub Pages CNAME files.'
                  }
                ].map((item) => (
                  <div key={item.cmd} className="p-5 rounded-2xl bg-[#000000] border border-[#F6E3B8]/20 space-y-3 font-mono text-xs">
                    <span className="text-[#E7BA05] font-bold">{item.step}</span>
                    <div className="p-3 bg-[#000000] border border-[#F6E3B8]/20 rounded-xl flex items-center justify-between text-[#F6E3B8]">
                      <span>$ {item.cmd}</span>
                      <button onClick={() => handleCopy(item.cmd)} className="p-1 hover:text-[#E7BA05] cursor-pointer">
                        {copiedCmd === item.cmd ? <IconCheck className="w-4 h-4 text-[#6B9E5A]" /> : <IconCopy className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="text-[#F6E3B8]/75 text-xs font-sans leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 2: 6 PLATFORMS SETUP */}
            {activeTab === 'platforms' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-syne font-black text-2xl sm:text-3xl text-[#F6E3B8] uppercase mb-2">
                    6 SUPPORTED HOSTING PLATFORMS
                  </h2>
                  <p className="text-xs sm:text-sm text-[#F6E3B8]/80">
                    Token requirements, free-tier capabilities, env sync support, and custom domain rules for every provider.
                  </p>
                </div>

                <div className="space-y-4">
                  {PLATFORMS_DATA.map((p) => (
                    <div key={p.id} className="p-5 rounded-2xl bg-[#000000] border border-[#F6E3B8]/20 space-y-3">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2.5">
                          <PlatformLogo platformId={p.id} className="w-5 h-5 text-[#E7BA05]" />
                          <h3 className="font-syne font-black text-lg text-[#F6E3B8]">{p.name}</h3>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#E7BA05]/15 text-[#E7BA05] border border-[#E7BA05]/30">
                            {p.subdomain}
                          </span>
                        </div>
                        <a
                          href={p.tokenUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[#E7BA05] hover:underline"
                        >
                          <span>Create Token</span>
                          <IconExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      <p className="text-xs text-[#F6E3B8]/80">{p.tagline}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono pt-1">
                        <div className="p-2.5 rounded-xl bg-[#050505] border border-[#F6E3B8]/10">
                          <span className="text-[#F6E3B8]/50">AUTH: </span>
                          <span className="text-[#F6E3B8]">{p.authMethod}</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#050505] border border-[#F6E3B8]/10">
                          <span className="text-[#F6E3B8]/50">ENV SYNC: </span>
                          <span className={p.supportsEnvSync ? 'text-[#6B9E5A] font-bold' : 'text-[#906342] font-bold'}>
                            {p.supportsEnvSync ? 'Supported over local HTTPS' : 'Static build-time only'}
                          </span>
                        </div>
                      </div>
                      <div className="text-xs text-[#6B9E5A] font-mono">
                        Free Tier: <span className="text-[#F6E3B8]/80 font-sans">{p.freeTier}</span>
                      </div>
                      <div className="text-xs text-[#F6E3B8]/70 font-sans">
                        Domains: {p.domainGuide}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: 25 TOOLS REFERENCE */}
            {activeTab === 'tools' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-syne font-black text-2xl sm:text-3xl text-[#F6E3B8] uppercase mb-2">
                    {MCP_TOOLS.length} MCP TOOLS SPECIFICATION
                  </h2>
                  <p className="text-xs sm:text-sm text-[#F6E3B8]/80">
                    Complete catalog of all {MCP_TOOLS.length} Model Context Protocol tools with parameter schemas and usage examples.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 font-mono text-xs">
                  {MCP_TOOLS.map(tool => (
                    <div key={tool.id} className="p-4 rounded-xl bg-[#000000] border border-[#F6E3B8]/15 hover:border-[#E7BA05] transition-colors space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-[#F6E3B8] font-bold text-sm">{tool.name}()</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] bg-[#000000] text-[#E7BA05] px-2 py-0.5 rounded border border-[#E7BA05]/40 font-semibold">
                            {tool.category.toUpperCase()}
                          </span>
                          <span className={`text-[10px] px-2 py-0.5 rounded border font-semibold ${
                            tool.destructive
                              ? 'text-[#906342] border-[#906342]/50'
                              : tool.readOnly
                              ? 'text-[#6B9E5A] border-[#6B9E5A]/40'
                              : 'text-[#F6E3B8] border-[#F6E3B8]/25'
                          }`}>
                            {tool.destructive ? 'DESTRUCTIVE' : tool.readOnly ? 'READ-ONLY' : 'WRITE / DEPLOY'}
                          </span>
                        </div>
                      </div>
                      <p className="text-[#F6E3B8]/75 text-xs font-sans leading-relaxed">
                        {tool.description}
                      </p>
                      <div className="p-2.5 rounded-lg bg-[#050505] border border-[#F6E3B8]/10 flex items-center justify-between gap-2">
                        <code className="text-[11px] text-[#E7BA05] truncate">{tool.exampleUsage}</code>
                        <button onClick={() => handleCopy(tool.exampleUsage)} className="p-1 hover:text-[#E7BA05] shrink-0 cursor-pointer">
                          {copiedCmd === tool.exampleUsage ? <IconCheck className="w-3.5 h-3.5 text-[#6B9E5A]" /> : <IconCopy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: CLI COMMANDS SUITE */}
            {activeTab === 'cli' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-syne font-black text-2xl sm:text-3xl text-[#F6E3B8] uppercase mb-2">
                    CLI COMMAND REFERENCE
                  </h2>
                  <p className="text-xs sm:text-sm text-[#F6E3B8]/80">
                    Interactive terminal commands for deployment automation, security audits, updates, and domain switching.
                  </p>
                </div>

                <div className="space-y-4 font-mono text-xs">
                  {[
                    { cmd: 'npx deploymcp', desc: 'Interactive terminal menu when run without arguments in a TTY (Deploy, Update, Domain, Setup, Check, Platforms).' },
                    { cmd: 'npx deploymcp deploy', desc: 'Runs Code Secret Guard, asks where you want to deploy (1-6), sets up auth inline if needed, builds, deploys, and prints the live URL.' },
                    { cmd: 'npx deploymcp update', desc: 'Scans for exposed API keys and tracked .env files, offers to commit/push Git changes, rebuilds, and redeploys.' },
                    { cmd: 'npx deploymcp domain', desc: 'Checks availability, binds custom domains across any of the 6 platforms, writes GitHub Pages CNAMEs, or configures 308 redirects.' },
                    { cmd: 'npx deploymcp setup', desc: 'Multi-platform credential setup wizard for Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, and Render.' },
                    { cmd: 'npx deploymcp check', desc: 'Runs framework detection, dry-run build validation, Git leak check, and Code Secret Guard locally.' },
                    { cmd: 'npx deploymcp platforms', desc: 'Lists all 6 supported platforms with live authentication status.' },
                    { cmd: 'npx deploymcp version', desc: 'Prints the installed Deploy MCP CLI version.' },
                  ].map((c, i) => (
                    <div key={i} className="p-4 rounded-xl bg-[#000000] border border-[#F6E3B8]/15 space-y-2">
                      <div className="flex items-center justify-between text-[#F6E3B8]">
                        <span className="text-[#E7BA05] font-bold">$ {c.cmd}</span>
                        <button onClick={() => handleCopy(c.cmd)} className="p-1 hover:text-[#E7BA05] cursor-pointer">
                          {copiedCmd === c.cmd ? <IconCheck className="w-3.5 h-3.5 text-[#6B9E5A]" /> : <IconCopy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <p className="text-[#F6E3B8]/75 text-xs font-sans leading-relaxed">{c.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: IDE CONFIGURATION GUIDES */}
            {activeTab === 'ide' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-syne font-black text-2xl sm:text-3xl text-[#F6E3B8] uppercase mb-2">
                    IDE &amp; AI AGENT INTEGRATIONS
                  </h2>
                  <p className="text-xs sm:text-sm text-[#F6E3B8]/80">
                    Connect Cursor, Claude Desktop, Google Antigravity, VS Code, or Windsurf using stdio JSON-RPC.
                  </p>
                </div>

                {IDE_CONFIGS.map((cfg) => (
                  <div key={cfg.id} className="p-5 rounded-2xl bg-[#000000] border border-[#F6E3B8]/15 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <h3 className="font-syne font-bold text-base text-[#F6E3B8]">{cfg.name}</h3>
                      <span className="text-[10px] font-mono text-[#E7BA05] bg-[#000000] px-2 py-0.5 rounded border border-[#E7BA05]/30">
                        {cfg.badge}
                      </span>
                    </div>
                    <p className="text-xs text-[#F6E3B8]/75 font-mono">
                      Path (Win): {cfg.filePathWindows} | Path (Mac/Linux): {cfg.filePathMacLinux}
                    </p>
                    <div className="relative">
                      <pre className="p-3 bg-[#050505] border border-[#F6E3B8]/15 rounded-xl text-xs font-mono text-[#F6E3B8] overflow-x-auto">
                        {cfg.configJson}
                      </pre>
                      <button
                        onClick={() => handleCopy(cfg.configJson)}
                        className="absolute top-2 right-2 p-1.5 rounded bg-[#000000] border border-[#F6E3B8]/20 hover:border-[#E7BA05] cursor-pointer"
                        title="Copy config"
                      >
                        {copiedCmd === cfg.configJson ? <IconCheck className="w-3.5 h-3.5 text-[#6B9E5A]" /> : <IconCopy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 6: SECRET GUARD & SECURITY */}
            {activeTab === 'security' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-syne font-black text-2xl sm:text-3xl text-[#F6E3B8] uppercase mb-2">
                    CODE SECRET GUARD &amp; ZERO-TRUST SECURITY
                  </h2>
                  <p className="text-xs sm:text-sm text-[#F6E3B8]/80">
                    How Deploy MCP protects API keys, .env files, and cloud accounts across every stage of deployment automation.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-5 rounded-2xl bg-[#000000] border border-[#F6E3B8]/15 space-y-2">
                    <h3 className="font-syne font-bold text-sm text-[#E7BA05]">1. ANALYZE SOURCE &amp; GIT</h3>
                    <p className="text-xs text-[#F6E3B8]/80 font-sans leading-relaxed">
                      <code>security_audit</code> scans source files for hardcoded tokens (OpenAI, Anthropic, GitHub, Gemini, Stripe, AWS, Slack, private keys) and checks <code>git ls-files</code> plus <code>.gitignore</code>.
                    </p>
                  </div>
                  <div className="p-5 rounded-2xl bg-[#000000] border border-[#F6E3B8]/15 space-y-2">
                    <h3 className="font-syne font-bold text-sm text-[#E7BA05]">2. WARN &amp; ASK BEFORE FIXING</h3>
                    <p className="text-xs text-[#F6E3B8]/80 font-sans leading-relaxed">
                      If exposed secrets are detected, push and deploy halt immediately. Masked previews (e.g. <code>sk-p****9999</code>) are shown in chat or terminal and you confirm before auto-fixing.
                    </p>
                  </div>
                  <div className="p-5 rounded-2xl bg-[#000000] border border-[#F6E3B8]/15 space-y-2">
                    <h3 className="font-syne font-bold text-sm text-[#6B9E5A]">3. AUTO-FIX INTO .ENV &amp; .GITIGNORE</h3>
                    <p className="text-xs text-[#F6E3B8]/80 font-sans leading-relaxed">
                      <code>fix_exposed_secrets</code> moves values locally into <code>.env</code>, rewrites literals to <code>process.env.&lt;KEY&gt;</code>, updates <code>.env.example</code> and <code>.gitignore</code>, and untracks <code>.env</code> via <code>git rm --cached</code>.
                    </p>
                  </div>
                  <div className="p-5 rounded-2xl bg-[#000000] border border-[#F6E3B8]/15 space-y-2">
                    <h3 className="font-syne font-bold text-sm text-[#6B9E5A]">4. DIRECT HTTPS SYNC &amp; OS DELETE GUARD</h3>
                    <p className="text-xs text-[#F6E3B8]/80 font-sans leading-relaxed">
                      Tokens stay in <code>~/.deploy-mcp/config.json</code>. Variables sync straight to provider APIs over local HTTPS, and <code>delete_project</code> requires manual native OS dialog approval.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 7: TROUBLESHOOTING & FAQ */}
            {activeTab === 'faq' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-syne font-black text-2xl sm:text-3xl text-[#F6E3B8] uppercase mb-2">
                    TROUBLESHOOTING &amp; FAQ
                  </h2>
                  <p className="text-xs sm:text-sm text-[#F6E3B8]/80">
                    Answers for multi-platform setup, secret rotation, custom domains, and build recovery.
                  </p>
                </div>

                <div className="space-y-4">
                  {[
                    {
                      q: 'Why did deploy_project ask me which platform to deploy to?',
                      a: 'When no platform parameter is passed and no default is saved for that project in ~/.deploy-mcp/config.json, Deploy MCP lists all 6 hosts so you can pick Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, or Render.'
                    },
                    {
                      q: 'My Vite app on GitHub Pages loads a blank page under /<repo>/. How do I fix it?',
                      a: 'Set base: "/<repo>/" in vite.config.ts (or bind a custom domain with npx deploymcp domain, which writes a CNAME file so the site serves from "/").'
                    },
                    {
                      q: 'What should I do if an API key was already committed to Git history before running security_audit?',
                      a: 'fix_exposed_secrets untracks .env and removes keys from your working files, but Git history still contains older commits. You should immediately revoke and rotate that key in the provider dashboard.'
                    },
                    {
                      q: 'How does Cloudflare Pages find my Account ID?',
                      a: 'During "npx deploymcp setup", Deploy MCP queries Cloudflare /accounts using your API token and saves the Account ID automatically, or lets you paste it manually if your token is scoped only to Pages.'
                    },
                    {
                      q: 'Can I deploy to Render using a Deploy Hook instead of a full API Key?',
                      a: 'Yes. Paste either a Render API Key or a Render Deploy Hook URL (https://api.render.com/deploy/...) during "npx deploymcp setup".'
                    },
                    {
                      q: 'How do I contact the developer or report an issue?',
                      a: 'Contact Tushar Jain at https://tusharjain.in/contact or open an issue at https://github.com/Tusharjain-19/deploy-mcp.'
                    }
                  ].map((faq, i) => (
                    <div key={i} className="p-5 rounded-2xl bg-[#000000] border border-[#F6E3B8]/15 space-y-2">
                      <h3 className="font-syne font-bold text-sm text-[#F6E3B8]">{faq.q}</h3>
                      <p className="text-xs text-[#F6E3B8]/80 font-sans leading-relaxed">{faq.a}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
};
