import React, { useState } from 'react';
import { IconChevronDown, IconHelpCircle } from './CustomIcons';

interface FaqItem {
  question: string;
  answer: string;
}

export const FaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs: FaqItem[] = [
    {
      question: 'Which platforms can Deploy MCP deploy to?',
      answer: 'Deploy MCP supports 6 platforms out of the box: Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, and Render. Run "npx deploymcp deploy" in your terminal or ask your AI assistant. It asks where you want to deploy, verifies credentials locally, and returns your live URL.'
    },
    {
      question: 'Can I update my live code and change custom domains across platforms?',
      answer: 'Yes! Run "npx deploymcp update" (or call update_and_deploy) to safely check Git, block .env leaks, rebuild, and redeploy. Run "npx deploymcp domain" (or call manage_domain) to bind custom domains, write GitHub Pages CNAME files, or redirect/remove old domains.'
    },
    {
      question: 'Are my API tokens or .env secrets exposed to AI models?',
      answer: 'No. Local environment scanning parses variable key names only. Tokens stay in ~/.deploy-mcp/config.json and values transfer strictly via local HTTPS calls to your chosen hosting provider.'
    },
    {
      question: 'Which frameworks are supported?',
      answer: 'Deploy MCP automatically detects Next.js, React + Vite, Vue 3, Svelte, Remix, Astro, Static HTML/CSS/JS, Node backends, and custom npm build scripts.'
    },
    {
      question: 'Does Deploy MCP cost anything? Can I host for free?',
      answer: 'Deploy MCP is 100% free and MIT open source with zero server costs. You can deploy free static and full-stack apps using the free tiers of Cloudflare Pages (unlimited static bandwidth), GitHub Pages, Vercel Hobby, Netlify Starter, Render Free, and Railway.'
    },
    {
      question: 'Who built Deploy MCP?',
      answer: 'Deploy MCP was architected and built by Tushar Jain. Visit https://tusharjain.in or the Developer page (/developer) to learn more.'
    }
  ];

  return (
    <section id="faq" className="py-12 sm:py-16 bg-[#000000] border-t border-[#F6E3B8]/15 relative overflow-hidden">
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#000000] text-[#F6E3B8] text-xs font-bold mb-3 border border-[#E7BA05]/40">
            <IconHelpCircle className="w-3.5 h-3.5 text-[#E7BA05]" />
            <span className="font-mono text-[11px]">FREQUENTLY ASKED QUESTIONS</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-[#F6E3B8] tracking-tight">GOT QUESTIONS? WE HAVE ANSWERS.</h2>
        </div>

        {/* FAQ Accordion List in Signature Palette */}
        <div className="space-y-4">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="rounded-3xl bg-[#000000] border border-[#F6E3B8]/20 overflow-hidden transition-all duration-200 hover:border-[#E7BA05] shadow-xl"
              >
                <button
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full px-6 py-5 flex items-center justify-between text-left font-black text-[#F6E3B8] text-sm sm:text-base hover:text-[#E7BA05] transition-colors cursor-pointer"
                >
                  <span className="pr-4">{faq.question}</span>
                  <IconChevronDown className={`w-5 h-5 text-[#F6E3B8]/60 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180 text-[#E7BA05]' : ''}`} />
                </button>

                {isOpen && (
                  <div className="px-6 pb-6 text-[#F6E3B8]/80 text-xs sm:text-sm leading-relaxed border-t border-[#F6E3B8]/10 pt-4 animate-fadeIn">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
