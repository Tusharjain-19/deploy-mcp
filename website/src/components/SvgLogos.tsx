import React from 'react';

interface LogoProps {
  className?: string;
  size?: number;
}

// Official Vercel Triangle Logo SVG (transparent background)
export const VercelLogo: React.FC<LogoProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    width={size}
    height={size}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="m12 1.608 12 20.784H0Z" />
  </svg>
);

// Official Cloudflare Cloud Logo SVG (transparent background)
export const CloudflarePagesLogo: React.FC<LogoProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    width={size}
    height={size}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M16.5088 16.8447c.1475-.5068.0908-.9707-.1553-1.3154-.2246-.3164-.6045-.499-1.0615-.5205l-8.6592-.1123a.1559.1559 0 0 1-.1333-.0713c-.0283-.042-.0351-.0986-.021-.1553.0278-.084.1123-.1484.2036-.1562l8.7359-.1123c1.0351-.0489 2.1601-.8868 2.5537-1.9136l.499-1.3013c.0215-.0561.0293-.1128.0147-.168-.5625-2.5463-2.835-4.4453-5.5499-4.4453-2.5039 0-4.6284 1.6177-5.3876 3.8614-.4927-.3658-1.1187-.5625-1.794-.499-1.2026.119-2.1665 1.083-2.2861 2.2856-.0283.31-.0069.6128.0635.894C1.5683 13.171 0 14.7754 0 16.752c0 .1748.0142.3515.0352.5273.0141.083.0844.1475.1689.1475h15.9814c.0909 0 .1758-.0645.2032-.1553l.12-.4268zm2.7568-5.5634c-.0771 0-.1611 0-.2383.0112-.0566 0-.1054.0415-.127.0976l-.3378 1.1744c-.1475.5068-.0918.9707.1543 1.3164.2256.3164.6055.498 1.0625.5195l1.8437.1133c.0557 0 .1055.0263.1329.0703.0283.043.0351.1074.0214.1562-.0283.084-.1132.1485-.204.1553l-1.921.1123c-1.041.0488-2.1582.8867-2.5527 1.914l-.1406.3585c-.0283.0713.0215.1416.0986.1416h6.5977c.0771 0 .1474-.0489.169-.126.1122-.4082.1757-.837.1757-1.2803 0-2.6025-2.125-4.727-4.7344-4.727" />
  </svg>
);

// Official GitHub Octicons Mark SVG (transparent background)
export const GitHubPagesLogo: React.FC<LogoProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    width={size}
    height={size}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);

// Official Netlify Brand Mark SVG (transparent background)
export const NetlifyLogo: React.FC<LogoProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    width={size}
    height={size}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="m9.793 12.405 10.299 3.13c.347.106.561.053.775-.161l2.943-2.916a.616.616 0 0 0 0-.91l-2.943-2.915c-.214-.214-.428-.268-.776-.161l-10.298 3.13c-.428.133-.428.668 0 .802m-1.846 1.391L7.92 19.36c0 .562.107.855.374 1.123l3.29 3.316c.268.268.589.268.83 0l2.835-2.835c.268-.267.268-.562 0-.83l-6.607-6.606c-.294-.295-.695-.134-.695.267m0-3.585c-.027.402.401.562.696.268l6.607-6.607c.267-.268.267-.589 0-.83L12.415.18c-.24-.24-.562-.24-.83 0l-3.29 3.317c-.267.267-.374.481-.374.83zm-4.092 5.03c-.268.268-.562.268-.83 0L.19 12.405c-.267-.24-.267-.562 0-.83L3.025 8.74c.268-.267.562-.267.83 0l2.835 2.835c.267.268.267.589 0 .83z" />
  </svg>
);

// Official Railway Brand Mark SVG (transparent background)
export const RailwayLogo: React.FC<LogoProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    width={size}
    height={size}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M.113 10.27A13.026 13.026 0 000 11.48h18.23c-.064-.125-.15-.237-.235-.347-3.117-4.027-4.793-3.677-7.19-3.78-.8-.034-1.34-.048-4.524-.048-1.704 0-3.555.005-5.358.01-.234.63-.459 1.24-.567 1.737h9.342v1.216H.113v.002zm18.26 2.426H.009c.02.326.05.645.094.961h16.955c.754 0 1.179-.429 1.315-.96zm-17.318 4.28s2.81 6.902 10.93 7.024c4.855 0 9.027-2.883 10.92-7.024H1.056zM11.988 0C7.5 0 3.593 2.466 1.531 6.108l4.75-.005v-.002c3.71 0 3.849.016 4.573.047l.448.016c1.563.052 3.485.22 4.996 1.364.82.621 2.007 1.99 2.712 2.965.654.902.842 1.94.396 2.934-.408.914-1.289 1.458-2.353 1.458H.391s.099.42.249.886h22.748A12.026 12.026 0 0024 12.005C24 5.377 18.621 0 11.988 0z" />
  </svg>
);

// Official Render Brand Mark SVG (transparent background)
export const RenderLogo: React.FC<LogoProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    width={size}
    height={size}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M18.263.007c-3.121-.147-5.744 2.109-6.192 5.082-.018.138-.045.272-.067.405-.696 3.703-3.936 6.507-7.827 6.507-1.388 0-2.691-.356-3.825-.979a.2024.2024 0 0 0-.302.178V24H12v-8.999c0-1.656 1.338-3 2.987-3h2.988c3.382 0 6.103-2.817 5.97-6.244-.12-3.084-2.61-5.603-5.682-5.75" />
  </svg>
);

export const PlatformLogo: React.FC<
  LogoProps & { platformId: 'vercel' | 'cloudflare-pages' | 'github-pages' | 'netlify' | 'railway' | 'render' }
> = ({ platformId, className = 'w-5 h-5', size }) => {
  switch (platformId) {
    case 'vercel':
      return <VercelLogo className={className} size={size} />;
    case 'cloudflare-pages':
      return <CloudflarePagesLogo className={className} size={size} />;
    case 'github-pages':
      return <GitHubPagesLogo className={className} size={size} />;
    case 'netlify':
      return <NetlifyLogo className={className} size={size} />;
    case 'railway':
      return <RailwayLogo className={className} size={size} />;
    case 'render':
      return <RenderLogo className={className} size={size} />;
  }
};

// Cursor Editor Logo SVG
export const CursorLogo: React.FC<LogoProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M5 3L19 12L12 14L9 20L5 3Z"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

// Claude / Anthropic Asterisk Logo SVG
export const ClaudeLogo: React.FC<LogoProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M13.5 2h-3v7.5H3v3h7.5V20h3v-7.5H21v-3h-7.5V2z" />
  </svg>
);

// VS Code Logo SVG
export const VsCodeLogo: React.FC<LogoProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M17.5 1.5L6.8 9.5 2 6.5 0.5 7.8 4 12 0.5 16.2 2 17.5 6.8 14.5 17.5 22.5 23.5 20V4L17.5 1.5zM17.5 17.8L9.5 12 17.5 6.2V17.8z" />
  </svg>
);

// Next.js Logo SVG
export const NextjsLogo: React.FC<LogoProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 180 180"
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle cx="90" cy="90" r="85" stroke="currentColor" strokeWidth="10" />
    <path
      d="M125 130L70 58H58V122H70V82L116 142C119 138.5 122 134.5 125 130Z"
      fill="currentColor"
    />
    <rect x="110" y="58" width="12" height="42" fill="currentColor" />
  </svg>
);

// React Logo SVG
export const ReactLogo: React.FC<LogoProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="-11.5 -10.23174 23 20.46348"
    className={className}
    fill="none"
    stroke="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle cx="0" cy="0" r="2.05" fill="currentColor" />
    <g strokeWidth="1">
      <ellipse rx="11" ry="4.2" />
      <ellipse rx="11" ry="4.2" transform="rotate(60)" />
      <ellipse rx="11" ry="4.2" transform="rotate(120)" />
    </g>
  </svg>
);

// TypeScript Logo SVG
export const TypeScriptLogo: React.FC<LogoProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M1.5 0h21A1.5 1.5 0 0 1 24 1.5v21a1.5 1.5 0 0 1-1.5 1.5h-21A1.5 1.5 0 0 1 0 22.5v-21A1.5 1.5 0 0 1 1.5 0zm10.7 13.7h-2.9v8.5H6.9v-8.5H4v-2.3h8.2v2.3zm8.9 1.4c0-1.2-.5-2.2-1.5-2.8-.7-.4-1.8-.7-3.1-1-.8-.2-1.4-.4-1.7-.6-.3-.2-.5-.5-.5-.8 0-.4.2-.7.6-.9.4-.2 1-.3 1.7-.3 1 0 1.9.2 2.6.7.4.3.7.8.8 1.4h2.2c-.2-1.2-.7-2.1-1.6-2.7-1-.6-2.3-1-3.9-1-1.6 0-2.8.3-3.8 1-.9.7-1.4 1.6-1.4 2.7 0 1 .4 1.8 1.2 2.4.6.4 1.7.8 3.2 1.1 1 .2 1.7.5 2.1.8.4.3.6.7.6 1.2 0 .5-.2.9-.7 1.2-.5.3-1.2.4-2.1.4-1.2 0-2.2-.3-3-.9-.5-.4-.9-1.1-1-1.9H7.8c.1 1.4.7 2.4 1.8 3.1 1.1.7 2.5 1 4.2 1 1.8 0 3.2-.4 4.2-1.1 1.1-.8 1.6-1.8 1.6-3z" />
  </svg>
);
