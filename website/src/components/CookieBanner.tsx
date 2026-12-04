import React, { useState, useEffect } from 'react';
import { IconCookie } from './CustomIcons';
import { playClickSound } from '../utils/soundEffects';

interface CookieBannerProps {
  onOpenCookiePolicy: () => void;
}

export const CookieBanner: React.FC<CookieBannerProps> = ({ onOpenCookiePolicy }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('deploymcp_cookie_consent');
    if (!consent) {
      const timer = setTimeout(() => setVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = (choice: 'all' | 'essential') => {
    playClickSound();
    localStorage.setItem('deploymcp_cookie_consent', choice);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-[90] animate-fadeIn">
      <div className="p-4 rounded-2xl bg-[#000000]/95 backdrop-blur-xl border border-[#F6E3B8]/20 shadow-2xl flex flex-col gap-3 font-sans text-xs">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#000000] border border-[#F6E3B8]/20 flex items-center justify-center text-[#E7BA05] shrink-0 mt-0.5">
            <IconCookie className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h4 className="font-syne font-bold text-xs text-[#F6E3B8]">DEVELOPER COOKIE PREFERENCES</h4>
            <p className="text-[#F6E3B8]/75 text-[11px] leading-relaxed">
              We only store functional preferences (terminal framework, audio settings). No advertising trackers or secret tokens are ever persisted.{' '}
              <button
                onClick={() => { playClickSound(); onOpenCookiePolicy(); }}
                className="text-[#E7BA05] hover:underline font-semibold"
              >
                Cookie Policy
              </button>
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F6E3B8]/20 font-mono text-[11px]">
          <button
            onClick={() => handleAccept('essential')}
            className="px-3 py-1.5 rounded-lg bg-[#000000] hover:bg-[#E7BA05]/15 border border-[#F6E3B8]/20 text-[#F6E3B8] transition-colors"
          >
            ESSENTIAL ONLY
          </button>
          <button
            onClick={() => handleAccept('all')}
            className="px-3.5 py-1.5 rounded-lg bg-[#E7BA05] hover:bg-[#F6E3B8] text-[#000000] font-bold transition-all shadow-sm"
          >
            ACCEPT
          </button>
        </div>
      </div>
    </div>
  );
};
