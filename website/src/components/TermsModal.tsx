import React from 'react';
import { IconClose, IconFileText, IconCheckCircle, IconScale, IconCode } from './CustomIcons';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TermsModal: React.FC<TermsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-3xl max-h-[85vh] bg-[#000000] border border-[#F6E3B8]/20 rounded-3xl shadow-2xl flex flex-col overflow-hidden shadow-[#E7BA05]/10">

        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F6E3B8]/15 bg-[#000000] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#E7BA05] border border-[#E7BA05] flex items-center justify-center text-[#000000]">
              <IconScale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#F6E3B8] tracking-tight uppercase">Deploy MCP Terms of Service</h2>
              <p className="text-xs text-[#F6E3B8]/70 font-mono">MIT License, User Responsibilities &amp; Liability Protection</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#000000] hover:bg-[#E7BA05] hover:text-[#000000] border border-[#F6E3B8]/20 text-[#F6E3B8] flex items-center justify-center transition-all cursor-pointer"
          >
            <IconClose className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 sm:p-8 overflow-y-auto font-sans text-[#F6E3B8] text-sm leading-relaxed space-y-6 bg-[#000000]">

          <div className="p-5 rounded-2xl bg-[#6B9E5A]/15 text-[#F6E3B8] border border-[#6B9E5A]/40 flex items-start gap-3">
            <IconCheckCircle className="w-5 h-5 text-[#6B9E5A] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-black text-[#6B9E5A] text-sm uppercase">MIT Open-Source License</h3>
              <p className="text-xs text-[#F6E3B8]/90 mt-1">
                Deploy MCP is free, open-source software licensed under the MIT License. You may use, copy, modify, merge, publish, and distribute it freely for personal or commercial projects.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconCode className="w-4 h-4 text-[#E7BA05]" />
              1. Third-Party Hosting Accounts, Billing &amp; Quotas
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              Deploy MCP acts strictly as a local automation interface between your machine and third-party hosting platforms (Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, and Render). You are solely responsible for complying with each platform's Terms of Service, managing your API tokens, and monitoring free-tier quotas or paid usage charges incurred on your own hosting accounts.
            </p>

            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconFileText className="w-4 h-4 text-[#E7BA05]" />
              2. Security Scanning, Code Edits &amp; Destructive Actions
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              Automated tools such as <code>security_audit</code>, <code>fix_exposed_secrets</code>, <code>git_commit_and_push</code>, <code>manage_domain</code>, and <code>delete_project</code> are provided as developer aids. Pattern-based secret scanning cannot guarantee detection of every credential format. You remain solely responsible for reviewing code changes, DNS/domain modifications, rotating any keys ever committed to Git history, and verifying native OS confirmation prompts before deleting cloud projects.
            </p>

            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconFileText className="w-4 h-4 text-[#E7BA05]" />
              3. Disclaimer of Warranty
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              THE SOFTWARE AND DOCUMENTATION ARE PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, NON-INFRINGEMENT, AVAILABILITY, OR SECURITY COMPLETENESS.
            </p>

            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconScale className="w-4 h-4 text-[#E7BA05]" />
              4. Limitation of Liability &amp; Indemnification
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              IN NO EVENT SHALL THE AUTHORS, MAINTAINERS, OR COPYRIGHT HOLDERS (INCLUDING TUSHAR JAIN) BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES, LOSS OF DATA, CLOUD BILLING CHARGES, DOMAIN DOWNTIME, OR SECURITY INCIDENTS ARISING OUT OF OR IN CONNECTION WITH THE USE OR INABILITY TO USE THIS SOFTWARE. You agree to hold the maintainers harmless from claims resulting from your deployments, tokens, or hosted content.
            </p>

            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconCode className="w-4 h-4 text-[#6B9E5A]" />
              5. Inquiries &amp; Contact
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              Direct licensing, legal, or usage inquiries to{' '}
              <a href="https://tusharjain.in/contact" target="_blank" rel="noopener noreferrer" className="text-[#E7BA05] hover:underline font-bold">
                tusharjain.in/contact
              </a>.
            </p>
          </div>

          <div className="pt-4 border-t border-[#F6E3B8]/15 text-xs text-[#F6E3B8]/50 text-center font-mono">
            COPYRIGHT 2026 TUSHAR JAIN • LICENSED UNDER MIT
          </div>

        </div>

      </div>
    </div>
  );
};
