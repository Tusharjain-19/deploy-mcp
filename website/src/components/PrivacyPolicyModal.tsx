import React from 'react';
import { IconClose, IconShield, IconCheckCircle, IconLock, IconEye, IconDatabase, IconGlobe } from './CustomIcons';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({ isOpen, onClose }) => {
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
              <h2 className="text-lg font-black text-[#F6E3B8] tracking-tight uppercase">Deploy MCP Privacy Policy</h2>
              <p className="text-xs text-[#F6E3B8]/70 font-mono">Zero Telemetry &amp; 100% Local Execution Architecture</p>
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
              <h3 className="font-black text-[#6B9E5A] text-sm uppercase">Zero Telemetry &amp; Zero Intermediary Servers</h3>
              <p className="text-xs text-[#F6E3B8]/90 mt-1">
                Deploy MCP operates no backend servers, collects zero personal analytics, and never transmits your source code, API tokens, or .env values to any developer-owned infrastructure.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconEye className="w-4 h-4 text-[#E7BA05]" />
              1. Information Processed Locally
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              When executed on your machine, the CLI and MCP server inspect local workspace files strictly to perform user-requested automation: framework manifests (<code>package.json</code>), Git status/remotes, build output directories (<code>dist</code>, <code>build</code>, <code>out</code>), environment key names, and static pattern scans for exposed secrets. Raw secret values and tokens are redacted (masked previews only) before returning responses to AI editor contexts.
            </p>

            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconDatabase className="w-4 h-4 text-[#E7BA05]" />
              2. Local Credential &amp; Browser Storage
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              Provider tokens, optional account IDs, default platform settings, and per-project deployment preferences are stored exclusively on your local filesystem at{' '}
              <code className="text-[#F6E3B8] font-mono bg-[#000000] px-2 py-0.5 rounded border border-[#F6E3B8]/20">~/.deploy-mcp/config.json</code>.
              On this documentation website, only functional UI preferences (such as cookie banner dismissal and sound toggles) are saved in browser <code>localStorage</code>. No advertising cookies or cross-site trackers are used.
            </p>

            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconGlobe className="w-4 h-4 text-[#E7BA05]" />
              3. Direct Third-Party APIs &amp; User Authorization
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              Deploy MCP connects directly from your machine over HTTPS only to the third-party services you explicitly invoke: Vercel (<code>api.vercel.com</code>), Cloudflare Pages (<code>api.cloudflare.com</code>), GitHub (<code>api.github.com</code> / <code>github.com</code>), Netlify (<code>api.netlify.com</code>), Railway (<code>backboard.railway.app</code>), Render (<code>api.render.com</code>), and the public npm registry (<code>registry.npmjs.org</code>) for optional CLI update checks. Each third-party host and your chosen AI editor (Cursor, Claude, Antigravity, VS Code) processes data under its own independent privacy policy.
            </p>

            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconLock className="w-4 h-4 text-[#E7BA05]" />
              4. Client-Side Variables &amp; User Responsibility
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              Frontend build tools (such as Vite and Next.js) inline variables prefixed with <code>VITE_</code> or <code>NEXT_PUBLIC_</code> into public browser JavaScript bundles, and static hosts (such as GitHub Pages) serve all deployed assets publicly. Deploy MCP warns against placing private secrets in public client prefixes, but you remain solely responsible for reviewing code, rotating keys previously committed to Git history, and verifying access scopes on your tokens.
            </p>

            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconDatabase className="w-4 h-4 text-[#E7BA05]" />
              5. Data Retention, Deletion &amp; Open-Source Auditability
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              Because Deploy MCP stores zero user data on remote maintainer servers, you retain full ownership and control. Deleting <code>~/.deploy-mcp/config.json</code> and clearing browser <code>localStorage</code> immediately erases all stored configuration. All source code is publicly auditable under the MIT License on GitHub.
            </p>

            <h4 className="text-base font-black text-[#F6E3B8] flex items-center gap-2">
              <IconGlobe className="w-4 h-4 text-[#6B9E5A]" />
              6. Contact &amp; Privacy Inquiries
            </h4>
            <p className="text-xs text-[#F6E3B8]/75">
              For privacy, compliance, or architecture questions, contact the maintainer directly at{' '}
              <a href="https://tusharjain.in/contact" target="_blank" rel="noopener noreferrer" className="text-[#E7BA05] hover:underline font-bold">
                tusharjain.in/contact
              </a>.
            </p>
          </div>

          <div className="pt-4 border-t border-[#F6E3B8]/15 text-xs text-[#F6E3B8]/50 text-center font-mono">
            LAST UPDATED: DECEMBER 2026 • DEPLOY MCP ZERO-TELEMETRY RUNTIME
          </div>

        </div>

      </div>
    </div>
  );
};
