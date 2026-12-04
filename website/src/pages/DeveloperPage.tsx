import React from 'react';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBolt,
  IconCheck,
  IconExternalLink,
  IconGithub,
  IconGlobe,
  IconLock,
  IconShield,
  IconTerminal
} from '../components/CustomIcons';
import { DeploymentGlyph } from '../components/DeploymentGlyph';
import { DEVELOPER_PROFILE } from '../data/platformsData';
import { playClickSound } from '../utils/soundEffects';

interface DeveloperPageProps {
  onBackToHome: () => void;
  onOpenPlatforms?: () => void;
}

export const DeveloperPage: React.FC<DeveloperPageProps> = ({
  onBackToHome,
  onOpenPlatforms
}) => {
  return (
    <div className="min-h-screen bg-[#000000] text-[#F6E3B8] pt-8 pb-24 font-sans">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">

        {/* Back Nav */}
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
            <IconTerminal className="w-3.5 h-3.5" />
            <span>ABOUT THE DEVELOPER // OPEN SOURCE ARCHITECT</span>
          </div>
        </div>

        {/* Developer Identity Card */}
        <section className="p-8 sm:p-12 rounded-3xl bg-[#000000] border-2 border-[#E7BA05]/50 shadow-[10px_10px_0px_#E7BA05] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#6B9E5A]/15 border border-[#6B9E5A] text-xs font-mono font-bold text-[#6B9E5A]">
              <span className="w-2 h-2 rounded-full bg-[#6B9E5A] animate-pulse" />
              <span>{DEVELOPER_PROFILE.license.toUpperCase()} • {DEVELOPER_PROFILE.role.toUpperCase()}</span>
            </div>

            <h1 className="font-syne font-black text-4xl sm:text-6xl text-[#F6E3B8] uppercase tracking-tight leading-[1.02]">
              {DEVELOPER_PROFILE.name.split(' ')[0]}{' '}
              <span className="text-[#E7BA05]">{DEVELOPER_PROFILE.name.split(' ')[1]}</span>
            </h1>

            <p className="text-base sm:text-xl text-[#F6E3B8]/90 font-medium leading-relaxed">
              {DEVELOPER_PROFILE.tagline}
            </p>

            <p className="text-sm sm:text-base text-[#F6E3B8]/75 leading-relaxed max-w-2xl">
              {DEVELOPER_PROFILE.mission}
            </p>

            {/* Primary Links */}
            <div className="pt-3 flex flex-wrap items-center gap-3">
              <a
                href={DEVELOPER_PROFILE.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={playClickSound}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#E7BA05] hover:bg-[#C79F04] text-[#000000] font-mono font-extrabold text-xs uppercase tracking-wider transition-all shadow-sm"
              >
                <IconGlobe className="w-4 h-4" />
                <span>PORTFOLIO: TUSHARJAIN.IN</span>
                <IconExternalLink className="w-3.5 h-3.5" />
              </a>

              <a
                href={DEVELOPER_PROFILE.contactUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={playClickSound}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#000000] border border-[#F6E3B8]/30 hover:border-[#E7BA05] text-[#F6E3B8] hover:text-[#E7BA05] font-mono font-bold text-xs uppercase tracking-wider transition-all"
              >
                <span>CONTACT TUSHAR</span>
                <IconExternalLink className="w-3.5 h-3.5" />
              </a>

              <a
                href={DEVELOPER_PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={playClickSound}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#000000] border border-[#F6E3B8]/30 hover:border-[#E7BA05] text-[#F6E3B8] hover:text-[#E7BA05] font-mono font-bold text-xs uppercase tracking-wider transition-all"
              >
                <IconGithub className="w-4 h-4" />
                <span>GITHUB.COM/TUSHARJAIN-19</span>
              </a>
            </div>
          </div>

          {/* Geometric Emblem & Quick Metadata */}
          <div className="lg:col-span-4 p-6 rounded-2xl bg-[#050505] border border-[#F6E3B8]/20 space-y-5">
            <div className="flex items-center justify-center py-4">
              <DeploymentGlyph size={96} />
            </div>

            <div className="space-y-2.5 text-xs font-mono border-t border-[#F6E3B8]/15 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-[#F6E3B8]/55">WEBSITE</span>
                <a
                  href={DEVELOPER_PROFILE.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#E7BA05] font-bold hover:underline"
                >
                  tusharjain.in
                </a>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#F6E3B8]/55">GITHUB</span>
                <a
                  href={DEVELOPER_PROFILE.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#F6E3B8] hover:text-[#E7BA05]"
                >
                  @Tusharjain-19
                </a>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#F6E3B8]/55">PROJECT</span>
                <span className="text-[#6B9E5A] font-bold">deploymcp (MIT)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#F6E3B8]/55">CONTACT</span>
                <a
                  href={DEVELOPER_PROFILE.contactUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#E7BA05] hover:underline"
                >
                  tusharjain.in/contact
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Architecture Pillars */}
        <section className="space-y-6">
          <h2 className="font-syne font-black text-2xl sm:text-3xl text-[#F6E3B8] uppercase">
            ENGINEERING <span className="text-[#E7BA05]">PRINCIPLES</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {DEVELOPER_PROFILE.pillars.map((pillar, idx) => {
              const Icon = idx === 0 ? IconBolt : idx === 1 ? IconLock : IconShield;
              return (
                <div
                  key={pillar.title}
                  className="p-6 rounded-2xl bg-[#000000] border border-[#F6E3B8]/20 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#E7BA05]">
                    <Icon className="w-4 h-4" />
                    <span>{pillar.title}</span>
                  </div>
                  <p className="text-sm text-[#F6E3B8]/80 leading-relaxed">{pillar.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Stack & Open Source Repo CTA */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-[#000000] border border-[#F6E3B8]/20 space-y-4">
            <h3 className="font-syne font-black text-xl text-[#F6E3B8] uppercase">
              BUILT WITH
            </h3>
            <div className="flex flex-wrap gap-2">
              {DEVELOPER_PROFILE.stack.map((tech) => (
                <span
                  key={tech}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#050505] border border-[#F6E3B8]/20 text-xs font-mono text-[#F6E3B8]"
                >
                  <IconCheck className="w-3 h-3 text-[#6B9E5A]" />
                  <span>{tech}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 p-6 sm:p-8 rounded-2xl bg-[#000000] border border-[#E7BA05]/40 space-y-4 flex flex-col justify-between">
            <div className="space-y-2">
              <h3 className="font-syne font-black text-xl text-[#E7BA05] uppercase">
                EXPLORE MORE WORK
              </h3>
              <p className="text-sm text-[#F6E3B8]/80">
                Visit <span className="text-[#E7BA05] font-mono">tusharjain.in</span> to see more developer tools, AI experiments, and full-stack projects, or star Deploy MCP on GitHub.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={DEVELOPER_PROFILE.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E7BA05] text-[#000000] font-mono font-bold text-xs uppercase cursor-pointer"
              >
                <span>VISIT TUSHARJAIN.IN</span>
                <IconArrowRight className="w-3.5 h-3.5" />
              </a>
              {onOpenPlatforms && (
                <button
                  onClick={() => {
                    playClickSound();
                    onOpenPlatforms();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#F6E3B8]/25 hover:border-[#E7BA05] text-xs font-mono font-bold text-[#F6E3B8] cursor-pointer"
                >
                  <span>SEE 6 PLATFORMS</span>
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
