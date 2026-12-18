import React from 'react';

interface SpaceGunLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

/**
 * Custom metallic SPACE GUN emblem with the glowing electric-cyan crescent arc framing the "G".
 */
export const SpaceGunLogo: React.FC<SpaceGunLogoProps> = ({ size = 'lg', className = '' }) => {
  const heightClass =
    size === 'sm'
      ? 'h-7'
      : size === 'md'
        ? 'h-9'
        : size === 'xl'
          ? 'h-16 sm:h-20 lg:h-[92px]'
          : 'h-12 sm:h-14';

  return (
    <div className={`inline-flex items-center justify-center select-none ${className}`} aria-label="SPACE GUN">
      <svg
        viewBox="0 0 280 66"
        className={`${heightClass} w-auto drop-shadow-[0_0_22px_rgba(56,189,248,0.34)]`}
        role="img"
        aria-label="SPACE GUN"
      >
        <defs>
          <linearGradient id="sg-metal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="48%" stopColor="#CBD5E1" />
            <stop offset="52%" stopColor="#64748B" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>
          <linearGradient id="sg-cyan-arc" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="45%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <filter id="sg-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Left wordmark: SPACE */}
        <text
          x="6"
          y="46"
          fill="url(#sg-metal)"
          stroke="#0F172A"
          strokeWidth="1.4"
          fontFamily='"Outfit", system-ui, sans-serif'
          fontWeight="800"
          fontStyle="italic"
          fontSize="38"
          letterSpacing="3"
        >
          SPACE
        </text>

        {/* Glowing electric-cyan crescent ring behind G */}
        <path
          d="M 192 10 A 26 26 0 1 0 198 55"
          fill="none"
          stroke="url(#sg-cyan-arc)"
          strokeWidth="5.5"
          strokeLinecap="round"
          filter="url(#sg-glow)"
        />
        <path
          d="M 190 12 A 23 23 0 0 0 175 49"
          fill="none"
          stroke="#E0F2FE"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Right wordmark: GUN */}
        <text
          x="169"
          y="46"
          fill="url(#sg-metal)"
          stroke="#0F172A"
          strokeWidth="1.4"
          fontFamily='"Outfit", system-ui, sans-serif'
          fontWeight="800"
          fontStyle="italic"
          fontSize="38"
          letterSpacing="3"
        >
          GUN
        </text>

        {/* Subtle cyan energy flare on crescent crest */}
        <circle cx="177" cy="12" r="2.6" fill="#E0F2FE" filter="url(#sg-glow)" />
      </svg>
    </div>
  );
};
