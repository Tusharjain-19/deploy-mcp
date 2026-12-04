import React, { useState } from 'react';
import {
  IconArrowLeft,
  IconCheck,
  IconCopy,
  IconExternalLink,
  IconGlobe,
  IconLock,
  IconShield,
  IconTerminal,
  IconBolt
} from '../components/CustomIcons';
import { PLATFORMS_DATA, FREE_SERVICES_INCLUDED, PlatformSpec } from '../data/platformsData';
import { PlatformLogo } from '../components/SvgLogos';
import { playClickSound, playSuccessSound } from '../utils/soundEffects';
import { triggerToast } from '../components/ToastNotification';

interface PlatformsPageProps {
  onBackToHome: () => void;
  onOpenDocs?: () => void;
}

type FilterType = 'all' | 'static' | 'fullstack' | 'env' | 'domains';

export const PlatformsPage: React.FC<PlatformsPageProps> = ({ onBackToHome, onOpenDocs }) => {
  const [filter, setFilter] = useState<FilterType>('all');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const filteredPlatforms = PLATFORMS_DATA.filter((p) => {
    if (filter === 'all') return true;
    if (filter === 'static') return p.category === 'static' || p.category === 'both';
    if (filter === 'fullstack') return p.category === 'fullstack' || p.category === 'both';
    if (filter === 'env') return p.supportsEnvSync;
    if (filter === 'domains') return p.supportsDomains;
    return true;
  });

  const handleCopy = (cmd: string) => {
    playSuccessSound();
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(cmd);
    triggerToast(`Copied: ${cmd}`, 'success');
    setTimeout(() => setCopiedCmd(null), 1800);
  };

  return (
    <div className="min-h-screen bg-[#000000] text-[#F6E3B8] pt-8 pb-24 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">

        {/* Top Back Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={() => {
              playClickSound();
              onBackToHome();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#000000] border border-[#F6E3B8]/25 hover:border-[#E7BA05] text-xs font-mono font-bold text-[#F6E3B8] hover:text-[#E7BA05] transition-all cursor-pointer"
          >
            <IconArrowLeft className="w-3.5 h-3.5" />
            <span>BACK TO OVERVIEW</span>
          </button>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E7BA05]/10 border border-[#E7BA05]/40 text-xs font-mono font-bold text-[#E7BA05]">
            <IconGlobe className="w-3.5 h-3.5" />
            <span>6 HOSTING PROVIDERS • $0 CORE TOOLING</span>
          </div>
        </div>

        {/* Hero Header */}
        <div className="space-y-4 max-w-4xl">
          <h1 className="font-syne font-black text-4xl sm:text-6xl text-[#F6E3B8] uppercase tracking-tight leading-[1.02]">
            DEPLOY EVERYWHERE. <br />
            <span className="text-[#E7BA05]">CHOOSE IN TERMINAL OR CHAT.</span>
          </h1>
          <p className="text-base sm:text-lg text-[#F6E3B8]/80 leading-relaxed">
            Run <code className="px-2 py-0.5 rounded bg-[#E7BA05]/15 text-[#E7BA05] font-mono text-sm">npx deploymcp deploy</code> or ask your AI assistant to deploy. Deploy MCP asks which platform you want, validates your build &amp; secrets locally, deploys safely, updates live code, and switches custom domains, completely free and open source.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'ALL 6 PLATFORMS' },
              { id: 'static', label: 'STATIC / SPA' },
              { id: 'fullstack', label: 'FULL-STACK / API' },
              { id: 'env', label: 'ENV SYNC' },
              { id: 'domains', label: 'CUSTOM DOMAINS' }
            ] as { id: FilterType; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => {
                playClickSound();
                setFilter(item.id);
              }}
              className={`px-4 py-2 rounded-full text-xs font-mono font-bold transition-all cursor-pointer border ${
                filter === item.id
                  ? 'bg-[#E7BA05] text-[#000000] border-[#E7BA05]'
                  : 'bg-[#000000] text-[#F6E3B8]/80 border-[#F6E3B8]/20 hover:border-[#E7BA05]/60'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* 6 Platforms Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPlatforms.map((platform: PlatformSpec) => (
            <div
              key={platform.id}
              className="p-6 rounded-2xl bg-[#000000] border-2 border-[#F6E3B8]/20 hover:border-[#E7BA05] transition-all flex flex-col justify-between gap-5 shadow-[6px_6px_0px_#000000]"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#050505] border border-[#E7BA05]/40 flex items-center justify-center shrink-0 text-[#E7BA05] mt-0.5">
                      <PlatformLogo platformId={platform.id} className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E7BA05]/15 border border-[#E7BA05]/40 text-[10px] font-mono font-bold text-[#E7BA05] uppercase tracking-wider mb-1.5">
                        {platform.categoryLabel}
                      </span>
                      <h2 className="font-syne font-black text-2xl text-[#F6E3B8]">{platform.name}</h2>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-[#6B9E5A] font-bold bg-[#6B9E5A]/10 border border-[#6B9E5A]/40 px-2.5 py-1 rounded-full shrink-0">
                    {platform.subdomain}
                  </span>
                </div>

                <p className="text-sm text-[#F6E3B8]/80 leading-relaxed">{platform.tagline}</p>

                <div className="p-3.5 rounded-xl bg-[#050505] border border-[#6B9E5A]/35 space-y-1">
                  <div className="text-[11px] font-mono font-bold text-[#6B9E5A] uppercase">FREE TIER INCLUDED BY HOST</div>
                  <div className="text-xs text-[#F6E3B8]/85 leading-relaxed">{platform.freeTier}</div>
                </div>

                <div className="space-y-2 text-xs font-mono">
                  <div className="flex items-center justify-between py-1.5 border-b border-[#F6E3B8]/10">
                    <span className="text-[#F6E3B8]/60">ENV SYNC</span>
                    <span className={platform.supportsEnvSync ? 'text-[#6B9E5A] font-bold' : 'text-[#906342] font-bold'}>
                      {platform.supportsEnvSync ? 'SUPPORTED (TLS)' : 'BUILD-TIME ONLY'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-[#F6E3B8]/10">
                    <span className="text-[#F6E3B8]/60">CUSTOM DOMAINS</span>
                    <span className="text-[#6B9E5A] font-bold">SUPPORTED</span>
                  </div>
                  <div className="pt-1 text-[#F6E3B8]/70 leading-relaxed">{platform.domainGuide}</div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#F6E3B8]/15 flex items-center justify-between gap-2">
                <a
                  href={platform.tokenUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={playClickSound}
                  className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#E7BA05] hover:underline"
                >
                  <span>GET FREE TOKEN</span>
                  <IconExternalLink className="w-3 h-3" />
                </a>

                <button
                  onClick={() => handleCopy(platform.cliCommand)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#000000] border border-[#F6E3B8]/25 hover:border-[#E7BA05] text-[11px] font-mono text-[#F6E3B8] cursor-pointer"
                >
                  <span>{platform.cliCommand}</span>
                  {copiedCmd === platform.cliCommand ? (
                    <IconCheck className="w-3 h-3 text-[#6B9E5A]" />
                  ) : (
                    <IconCopy className="w-3 h-3 text-[#F6E3B8]/60" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Free-Forever Services Section */}
        <section className="p-8 sm:p-10 rounded-3xl bg-[#000000] border-2 border-[#E7BA05]/50 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#6B9E5A]/15 border border-[#6B9E5A] text-xs font-mono font-bold text-[#6B9E5A]">
                <IconShield className="w-3.5 h-3.5" />
                <span>100% FREE &amp; OPEN SOURCE (MIT)</span>
              </div>
              <h2 className="font-syne font-black text-3xl sm:text-4xl text-[#F6E3B8] uppercase">
                EVERYTHING WE PROVIDE FOR <span className="text-[#E7BA05]">$0 FOREVER</span>
              </h2>
            </div>
            {onOpenDocs && (
              <button
                onClick={() => {
                  playClickSound();
                  onOpenDocs();
                }}
                className="px-5 py-2.5 rounded-full bg-[#E7BA05] text-[#000000] font-mono font-extrabold text-xs uppercase tracking-wider cursor-pointer hover:bg-[#C79F04] transition-colors"
              >
                READ SETUP GUIDE
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {FREE_SERVICES_INCLUDED.map((service) => (
              <div
                key={service.title}
                className="p-5 rounded-2xl bg-[#000000] border border-[#F6E3B8]/20 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-syne font-black text-lg text-[#E7BA05] flex items-center gap-2">
                    <IconBolt className="w-4 h-4" />
                    <span>{service.title}</span>
                  </h3>
                </div>
                <p className="text-sm text-[#F6E3B8]/80">{service.detail}</p>
                <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#050505] border border-[#F6E3B8]/15 font-mono text-xs">
                  <span className="text-[#F6E3B8]">
                    <span className="text-[#E7BA05] font-bold">$ </span>
                    {service.command}
                  </span>
                  <button
                    onClick={() => handleCopy(service.command)}
                    className="text-[#F6E3B8]/60 hover:text-[#E7BA05] cursor-pointer"
                    title="Copy command"
                  >
                    {copiedCmd === service.command ? (
                      <IconCheck className="w-3.5 h-3.5 text-[#6B9E5A]" />
                    ) : (
                      <IconCopy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Domain Switching & Code Update Workflow Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl border border-[#F6E3B8]/20 bg-[#000000] space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#E7BA05] uppercase">
              <IconTerminal className="w-4 h-4" />
              <span>UPDATE CODE &amp; REDEPLOY SAFELY</span>
            </div>
            <h3 className="font-syne font-black text-xl text-[#F6E3B8]">
              Auto-check Git, block secret leaks, rebuild &amp; push live
            </h3>
            <p className="text-sm text-[#F6E3B8]/75 leading-relaxed">
              Run <code className="text-[#E7BA05]">npx deploymcp update</code> or call <code className="text-[#E7BA05]">update_and_deploy</code> in chat. Deploy MCP checks for tracked <code className="text-[#E7BA05]">.env</code> files, offers to commit &amp; push, runs your build locally, redeploys, and returns the live URL.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-[#F6E3B8]/20 bg-[#000000] space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#6B9E5A] uppercase">
              <IconLock className="w-4 h-4" />
              <span>CUSTOM DOMAIN SWITCHING</span>
            </div>
            <h3 className="font-syne font-black text-xl text-[#F6E3B8]">
              Change domains across Vercel, Cloudflare, Netlify &amp; GitHub Pages
            </h3>
            <p className="text-sm text-[#F6E3B8]/75 leading-relaxed">
              Run <code className="text-[#E7BA05]">npx deploymcp domain</code> or call <code className="text-[#E7BA05]">manage_domain</code>. Binds custom domains, writes <code className="text-[#E7BA05]">CNAME</code> files on GitHub Pages, configures 308 redirects on Vercel, and prints exact DNS CNAME/A records.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
