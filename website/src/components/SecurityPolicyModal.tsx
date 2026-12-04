import React from 'react';
import { IconClose, IconShield, IconLock, IconCheckCircle, IconServer, IconKey, IconEyeOff } from './CustomIcons';

interface SecurityPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SecurityPolicyModal: React.FC<SecurityPolicyModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-3xl max-h-[85vh] bg-[#000000] border border-[#F6E3B8]/20 rounded-3xl shadow-2xl flex flex-col overflow-hidden shadow-[#E7BA05]/10">

        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F6E3B8]/15 bg-[#000000] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#E7BA05] border border-[#E7BA05] flex items-center justify-center text-[#000000]">
              <IconShield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#F6E3B8] tracking-tight uppercase">Deploy MCP Security Policy</h2>
              <p className="text-xs text-[#F6E3B8]/70 font-mono">Code Secret Guard, Key Redaction &amp; Local Boundary</p>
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
              <h3 className="font-black text-[#6B9E5A] text-sm uppercase">Core Guarantee: Secret Redaction &amp; Pre-Push Guard</h3>
              <p className="text-xs text-[#F6E3B8]/90 mt-1">
                Environment variable values, API keys, and hosting tokens are masked locally before any response reaches AI prompt context windows, and hardcoded secrets block pushes until fixed.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconLock className="w-4 h-4 text-[#E7BA05]" />
              1. Code Secret Guard (Analyze, Warn, Ask, Auto-Fix)
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              Before deploying or pushing via <code>deploy_project</code>, <code>update_and_deploy</code>, <code>smart_deploy</code>, or the CLI, Deploy MCP scans source files for hardcoded API keys, verifies <code>.gitignore</code> rules, and inspects <code>git ls-files</code> for tracked <code>.env</code> files. When an exposure is found, deployment pauses and asks you before moving keys into local <code>.env</code>, replacing code literals with <code>process.env.&lt;KEY&gt;</code>, and untracking <code>.env</code>.
            </p>

            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconEyeOff className="w-4 h-4 text-[#E7BA05]" />
              2. Key-Only Parsing &amp; Masked Previews
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              <code>scan_env</code>, <code>compare_env</code>, and <code>security_audit</code> report only variable names and masked previews (such as <code>sk-p****9999</code>). Actual values stay strictly inside your local process memory and local <code>.env</code> files.
            </p>

            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconKey className="w-4 h-4 text-[#E7BA05]" />
              3. Local Credential Enclave &amp; Token Rotation
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              Hosting tokens for Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, and Render are stored locally in{' '}
              <code className="text-[#F6E3B8] font-mono bg-[#000000] px-2 py-0.5 rounded border border-[#F6E3B8]/20">~/.deploy-mcp/config.json</code>{' '}
              and passed via child-process environment variables rather than CLI command flags. If a key was ever pushed to Git history prior to scanning, you should immediately revoke and rotate it at the provider dashboard.
            </p>

            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconServer className="w-4 h-4 text-[#E7BA05]" />
              4. Direct Provider HTTPS &amp; Native OS Delete Confirmation
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              All remote syncs and deployments connect directly from your machine to official provider endpoints (<code>api.vercel.com</code>, <code>api.cloudflare.com</code>, <code>api.github.com</code>, <code>api.netlify.com</code>, <code>backboard.railway.app</code>, <code>api.render.com</code>) without proxy servers. Destructive deletions via <code>delete_project</code> require explicit approval through a native OS dialog that cannot be bypassed by AI prompts.
            </p>

            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconShield className="w-4 h-4 text-[#6B9E5A]" />
              5. Responsible Disclosure
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              To report a security vulnerability or audit finding, contact the maintainer directly at{' '}
              <a href="https://tusharjain.in/contact" target="_blank" rel="noopener noreferrer" className="text-[#E7BA05] hover:underline font-bold">
                tusharjain.in/contact
              </a>.
            </p>
          </div>

          <div className="pt-4 border-t border-[#F6E3B8]/15 text-xs text-[#F6E3B8]/50 text-center font-mono">
            LAST UPDATED: DECEMBER 2026 • DEPLOY MCP ZERO-TRUST RUNTIME
          </div>

        </div>

      </div>
    </div>
  );
};
