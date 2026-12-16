interface DcsEmblemProps {
  className?: string;
}

/**
 * Original geometric emblem for Digital Commerce Square of Planet America (DCS):
 * Faceted Champagne Gold (#D9B471) & Teal Accent (#00B7B3) square portal
 * enclosing the four-point Global Commerce Meridian Star.
 */
export function DcsEmblem({ className = 'h-9 w-9' }: DcsEmblemProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dcs-gold-a" x1="6" y1="6" x2="46" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5DDA6" />
          <stop offset="55%" stopColor="#D9B471" />
          <stop offset="100%" stopColor="#9A783C" />
        </linearGradient>
        <linearGradient id="dcs-teal-a" x1="20" y1="20" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4AF2EE" />
          <stop offset="55%" stopColor="#00B7B3" />
          <stop offset="100%" stopColor="#006D70" />
        </linearGradient>
        <radialGradient id="dcs-star-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF7DC" />
          <stop offset="55%" stopColor="#D9B471" />
          <stop offset="100%" stopColor="#D9B471" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Midnight Portal Backing */}
      <rect x="13" y="13" width="38" height="38" rx="4" fill="#060F22" />

      {/* Left & Top Champagne Gold Architectural Frame */}
      <path d="M8 6L21 17V47L8 58V6Z" fill="url(#dcs-gold-a)" />
      <path d="M8 6H56L43 17H21L8 6Z" fill="url(#dcs-gold-a)" opacity="0.92" />

      {/* Right & Bottom Teal Accent Prism Frame */}
      <path d="M56 16L43 24V47L56 58V16Z" fill="url(#dcs-teal-a)" />
      <path d="M21 47H43L56 58H8L21 47Z" fill="url(#dcs-teal-a)" opacity="0.9" />

      {/* Facet Highlight Lines */}
      <path d="M8 6L21 17H43L56 6" stroke="#FFF1CE" strokeWidth="1" strokeOpacity="0.6" />
      <path d="M21 47H43L56 58" stroke="#78FFF9" strokeWidth="1" strokeOpacity="0.55" />

      {/* Central Meridian Star Glow */}
      <circle cx="32" cy="32" r="10" fill="url(#dcs-star-glow)" opacity="0.45" />
      <path
        d="M32 19L34.7 29.3L45 32L34.7 34.7L32 45L29.3 34.7L19 32L29.3 29.3L32 19Z"
        fill="#FFF5D6"
      />
    </svg>
  );
}
