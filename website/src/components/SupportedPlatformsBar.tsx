import React from 'react';
import { PLATFORMS_DATA, PlatformSpec } from '../data/platformsData';
import { PlatformLogo } from './SvgLogos';
import { IconArrowRight, IconShield } from './CustomIcons';
import { playClickSound } from '../utils/soundEffects';

interface SupportedPlatformsBarProps {
  onOpenPlatforms?: (platformId?: PlatformSpec['id']) => void;
}

export const SupportedPlatformsBar: React.FC<SupportedPlatformsBarProps> = ({
  onOpenPlatforms
}) => {
  return (
    <section
      aria-label="Supported Deployment Platforms"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 pt-2 relative z-10"
    >
      <div className="rounded-3xl bg-[#000000] border-2 border-[#F6E3B8]/20 p-5 sm:p-6 shadow-[8px_8px_0px_#000000] space-y-4">
        {/* Bar Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F6E3B8]/15">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E7BA05] text-[#000000] font-mono font-black text-[11px] uppercase tracking-wider">
              WE DEPLOY HERE
            </span>
            <span className="text-xs sm:text-sm font-mono text-[#F6E3B8]/85">
              Pick your host in terminal (<code className="text-[#E7BA05]">npx deploymcp deploy</code>) or AI chat
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#6B9E5A]">
              <IconShield className="w-3.5 h-3.5" />
              <span>$0 FREE TIERS READY</span>
            </span>
            {onOpenPlatforms && (
              <button
                onClick={() => {
                  playClickSound();
                  onOpenPlatforms();
                }}
                className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[#E7BA05] hover:underline cursor-pointer"
              >
                <span>COMPARE ALL 6</span>
                <IconArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Horizontal Platform Logo Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
          {PLATFORMS_DATA.map((platform) => (
            <button
              key={platform.id}
              onClick={() => {
                playClickSound();
                onOpenPlatforms?.(platform.id);
              }}
              className="group flex items-center gap-2.5 px-3 py-3 rounded-2xl bg-[#050505] border border-[#F6E3B8]/15 hover:border-[#E7BA05] hover:bg-[#E7BA05]/10 transition-all text-left cursor-pointer"
              title={`Deploy to ${platform.name} (${platform.subdomain})`}
            >
              <div className="w-8 h-8 rounded-xl bg-[#000000] border border-[#F6E3B8]/20 group-hover:border-[#E7BA05] flex items-center justify-center shrink-0 text-[#F6E3B8] group-hover:text-[#E7BA05] transition-colors">
                <PlatformLogo platformId={platform.id} className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-syne font-extrabold text-[13px] leading-tight text-[#F6E3B8] group-hover:text-[#E7BA05] whitespace-nowrap transition-colors">
                  {platform.name}
                </div>
                <div className="font-mono text-[10px] text-[#F6E3B8]/55 whitespace-nowrap">
                  {platform.subdomain}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
