export interface PlatformSpec {
  id: 'vercel' | 'cloudflare-pages' | 'github-pages' | 'netlify' | 'railway' | 'render';
  name: string;
  tagline: string;
  category: 'static' | 'fullstack' | 'both';
  categoryLabel: string;
  subdomain: string;
  freeTier: string;
  bestFor: string;
  authMethod: string;
  tokenUrl: string;
  supportsEnvSync: boolean;
  supportsDomains: boolean;
  domainGuide: string;
  cliCommand: string;
}

export const PLATFORMS_DATA: PlatformSpec[] = [
  {
    id: 'vercel',
    name: 'Vercel',
    tagline: 'Zero-config edge network for Next.js, Vite, React, and serverless APIs.',
    category: 'both',
    categoryLabel: 'STATIC + SERVERLESS',
    subdomain: '*.vercel.app',
    freeTier: 'Hobby Plan ($0): 100 GB bandwidth/mo, auto HTTPS, serverless functions, preview URLs.',
    bestFor: 'Next.js, full-stack frontend + API routes, instant previews & 308 domain redirects.',
    authMethod: 'Personal Access Token + Vercel CLI',
    tokenUrl: 'https://vercel.com/account/tokens',
    supportsEnvSync: true,
    supportsDomains: true,
    domainGuide: 'Supports instant domain binding + 308 permanent redirects via manage_domain.',
    cliCommand: 'npx deploymcp deploy'
  },
  {
    id: 'cloudflare-pages',
    name: 'Cloudflare Pages',
    tagline: 'Global Anycast static & Pages Functions hosting with unlimited static bandwidth.',
    category: 'both',
    categoryLabel: 'STATIC + EDGE FUNCTIONS',
    subdomain: '*.pages.dev',
    freeTier: 'Free Plan ($0): Unlimited static bandwidth & requests, 500 builds/mo, Pages Functions.',
    bestFor: 'High-traffic Vite/React/Astro static sites and global edge workers.',
    authMethod: 'Cloudflare API Token + Account ID + Wrangler',
    tokenUrl: 'https://dash.cloudflare.com/profile/api-tokens',
    supportsEnvSync: true,
    supportsDomains: true,
    domainGuide: 'Binds custom domains via Cloudflare Pages API & configures CNAME -> <project>.pages.dev.',
    cliCommand: 'npx deploymcp deploy'
  },
  {
    id: 'github-pages',
    name: 'GitHub Pages',
    tagline: 'Free static hosting published directly to an isolated gh-pages branch.',
    category: 'static',
    categoryLabel: 'STATIC ONLY',
    subdomain: '*.github.io',
    freeTier: '100% Free ($0): Hosted directly from your GitHub repo with free HTTPS & custom CNAME.',
    bestFor: 'Portfolios, docs, Vite/React/Astro SPAs, and open-source project sites.',
    authMethod: 'GitHub Personal Access Token (or gh CLI)',
    tokenUrl: 'https://github.com/settings/tokens/new?scopes=repo&description=deploy-mcp',
    supportsEnvSync: false,
    supportsDomains: true,
    domainGuide: 'Writes CNAME file automatically & updates GitHub Pages API + DNS A/CNAME instructions.',
    cliCommand: 'npx deploymcp deploy'
  },
  {
    id: 'netlify',
    name: 'Netlify',
    tagline: 'Modern Jamstack hosting with forms, edge middleware, and instant rollbacks.',
    category: 'both',
    categoryLabel: 'STATIC + FUNCTIONS',
    subdomain: '*.netlify.app',
    freeTier: 'Starter Plan ($0): 100 GB bandwidth/mo, 300 build minutes/mo, serverless functions.',
    bestFor: 'SPAs, marketing sites, static builds, and serverless Jamstack apps.',
    authMethod: 'Netlify Personal Access Token + Netlify CLI',
    tokenUrl: 'https://app.netlify.com/user/applications#personal-access-tokens',
    supportsEnvSync: true,
    supportsDomains: true,
    domainGuide: 'Updates primary custom_domain & domain_aliases via Netlify REST API.',
    cliCommand: 'npx deploymcp deploy'
  },
  {
    id: 'railway',
    name: 'Railway',
    tagline: 'Full-stack containers, Node/Python backends, workers, and managed databases.',
    category: 'fullstack',
    categoryLabel: 'FULL-STACK + BACKEND',
    subdomain: '*.up.railway.app',
    freeTier: 'Free Trial / Hobby tier for containers, Node/Python APIs, background workers & DBs.',
    bestFor: 'Full-stack web apps, Express/FastAPI servers, Discord/Telegram bots, and databases.',
    authMethod: 'Railway API Token + Railway CLI',
    tokenUrl: 'https://railway.com/account/tokens',
    supportsEnvSync: true,
    supportsDomains: true,
    domainGuide: 'Attaches custom domains via Railway CLI/GraphQL and outputs CNAME targets.',
    cliCommand: 'npx deploymcp deploy'
  },
  {
    id: 'render',
    name: 'Render',
    tagline: 'Static sites, web services, and background workers via REST API or Deploy Hooks.',
    category: 'both',
    categoryLabel: 'STATIC + WEB SERVICES',
    subdomain: '*.onrender.com',
    freeTier: 'Free Static Sites ($0, 100 GB bandwidth) + Free Web Services (with idle spin-down).',
    bestFor: 'Static SPAs, Docker/Node web services, and instant webhook-triggered deploys.',
    authMethod: 'Render API Key or Deploy Hook URL',
    tokenUrl: 'https://dashboard.render.com/u/settings#api-keys',
    supportsEnvSync: true,
    supportsDomains: true,
    domainGuide: 'Binds custom domains via Render REST API (/v1/services/:id/custom-domains).',
    cliCommand: 'npx deploymcp deploy'
  }
];

export const FREE_SERVICES_INCLUDED = [
  {
    title: 'Multi-Platform Terminal Wizard',
    detail: 'Interactive CLI asks where to deploy, verifies tokens locally, and prints your live HTTPS link.',
    command: 'npx deploymcp deploy'
  },
  {
    title: 'Safe Code Updates & Redeploys',
    detail: 'Checks git status, scans for .env leaks, runs local build dry-run, and redeploys safely.',
    command: 'npx deploymcp update'
  },
  {
    title: 'Cross-Platform Domain Switching',
    detail: 'Check availability, bind custom domains, write GitHub CNAMEs, or redirect old domains.',
    command: 'npx deploymcp domain'
  },
  {
    title: 'Zero-Trust Secret Isolation',
    detail: 'Credentials stay in ~/.deploy-mcp/config.json and transfer strictly over local HTTPS.',
    command: 'npx deploymcp setup'
  }
];

export const DEVELOPER_PROFILE = {
  name: 'Tushar Jain',
  role: 'Creator & Lead Architect, Deploy MCP',
  tagline: 'Building zero-trust, open-source developer tools and AI-native workflows.',
  portfolioUrl: 'https://tusharjain.in',
  contactUrl: 'https://tusharjain.in/contact',
  githubUrl: 'https://github.com/Tusharjain-19',
  repoUrl: 'https://github.com/Tusharjain-19/deploy-mcp',
  license: 'MIT Open Source',
  mission:
    'Deploy MCP was built so any developer can go from local code to a live production URL across Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, or Render without paying for middleware servers, without exposing .env secrets to AI prompts, and with complete control in both terminal and editor.',
  pillars: [
    {
      title: 'ZERO SERVER COSTS',
      description: '100% client-side local execution via stdio MCP and Node.js CLI. No hosted proxy, no subscription, MIT licensed.'
    },
    {
      title: 'SECURITY FIRST',
      description: 'Environment secrets are redacted from AI context, tracked .env files are blocked before push, and deletions require native OS approval.'
    },
    {
      title: 'MULTI-PLATFORM FREEDOM',
      description: 'Never get locked into one host. Switch between Vercel, Cloudflare Pages, GitHub Pages, Netlify, Railway, and Render anytime.'
    }
  ],
  stack: [
    'TypeScript',
    'Node.js',
    'Model Context Protocol (MCP)',
    'React 18',
    'Tailwind CSS',
    'Framer Motion',
    'Three.js',
    'Vite',
    'Vitest'
  ]
};
