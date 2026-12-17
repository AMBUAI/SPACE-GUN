import React from 'react';
import {
  EYE_COLOR_PALETTE,
  HAIR_COLOR_PALETTE,
  SKIN_TONE_PALETTE,
  SUIT_TRIM_PALETTE,
} from '../config/gameConfig';
import { AppearanceConfig } from '../types/game';

interface AstronautPortraitProps {
  appearance: AppearanceConfig;
  size?: number;
  withHelmet?: boolean;
  withWristComm?: boolean;
  commActive?: boolean;
  className?: string;
}

/**
 * Reusable 2D human character portrait component driven by AppearanceConfig.
 * Designed so the exact customized pilot identity can be rendered across
 * registration, HUD badges, spacesuit scenes, and future cinematics.
 */
export const AstronautPortrait: React.FC<AstronautPortraitProps> = ({
  appearance,
  size = 180,
  withHelmet = true,
  withWristComm,
  commActive = false,
  className = '',
}) => {
  const showWristComm = withWristComm ?? withHelmet;
  const skin = SKIN_TONE_PALETTE[appearance.skinTone];
  const hair = HAIR_COLOR_PALETTE[appearance.hairColor];
  const eye = EYE_COLOR_PALETTE[appearance.eyeColor];
  const suit = SUIT_TRIM_PALETTE[appearance.suitTrim];

  const renderBackHair = () => {
    switch (appearance.hairStyle) {
      case 'longStraight':
        return (
          <path
            d="M54 78 C50 112 49 148 56 172 L144 172 C151 148 150 112 146 78 C142 52 124 38 100 38 C76 38 58 52 54 78 Z"
            fill={hair.primary}
          />
        );
      case 'wavy':
        return (
          <path
            d="M52 82 C44 106 48 134 54 156 C62 162 138 162 146 156 C152 134 156 106 148 82 C142 50 124 36 100 36 C76 36 58 50 52 82 Z"
            fill={hair.primary}
          />
        );
      case 'curly':
        return (
          <g fill={hair.primary}>
            <circle cx="56" cy="84" r="16" />
            <circle cx="52" cy="108" r="15" />
            <circle cx="56" cy="130" r="13" />
            <circle cx="144" cy="84" r="16" />
            <circle cx="148" cy="108" r="15" />
            <circle cx="144" cy="130" r="13" />
            <circle cx="72" cy="54" r="18" />
            <circle cx="100" cy="46" r="20" />
            <circle cx="128" cy="54" r="18" />
          </g>
        );
      case 'highBun':
        return (
          <g>
            <circle cx="100" cy="30" r="18" fill={hair.primary} />
            <path
              d="M88 26 C94 19 106 19 112 26"
              stroke={hair.highlight}
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        );
      default:
        return null;
    }
  };

  const renderFrontHair = () => {
    switch (appearance.hairStyle) {
      case 'bald':
        return null;
      case 'buzz':
        return (
          <path
            d="M64 78 C64 50 80 39 100 39 C120 39 136 50 136 78 C132 64 118 57 100 57 C82 57 68 64 64 78 Z"
            fill={hair.primary}
            opacity="0.92"
          />
        );
      case 'shortCrop':
        return (
          <g>
            <path
              d="M60 84 C58 54 75 36 100 36 C125 36 142 54 140 84 C135 68 124 60 112 58 C101 56 89 59 78 65 C69 70 63 77 60 84 Z"
              fill={hair.primary}
            />
            <path
              d="M74 52 C88 45 112 45 124 53"
              stroke={hair.highlight}
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              opacity="0.7"
            />
          </g>
        );
      case 'sidePart':
        return (
          <g>
            <path
              d="M59 86 C57 52 75 35 101 35 C126 35 142 53 140 86 C134 69 121 59 103 58 C91 57 79 65 69 75 Z"
              fill={hair.primary}
            />
            <path
              d="M72 62 C88 50 110 47 128 57"
              stroke={hair.highlight}
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.65"
            />
          </g>
        );
      case 'wavy':
        return (
          <g>
            <path
              d="M57 90 C56 50 75 36 100 36 C125 36 144 50 143 90 C136 69 124 58 106 56 C94 55 81 62 71 74 C65 81 61 86 57 90 Z"
              fill={hair.primary}
            />
            <path
              d="M70 55 C86 44 114 44 130 56"
              stroke={hair.highlight}
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              opacity="0.65"
            />
          </g>
        );
      case 'curly':
        return (
          <g fill={hair.primary}>
            <circle cx="70" cy="64" r="11" />
            <circle cx="85" cy="54" r="12" />
            <circle cx="102" cy="52" r="12" />
            <circle cx="118" cy="55" r="11" />
            <circle cx="131" cy="65" r="10" />
            <path
              d="M78 52 C90 45 110 45 120 52"
              stroke={hair.highlight}
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.55"
            />
          </g>
        );
      case 'longStraight':
        return (
          <g>
            <path
              d="M56 96 C56 52 74 36 100 36 C126 36 144 52 144 96 C138 72 126 58 106 56 C96 55 84 58 72 68 C63 76 59 86 56 96 Z"
              fill={hair.primary}
            />
            <path
              d="M75 49 C90 43 110 43 125 49"
              stroke={hair.highlight}
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              opacity="0.6"
            />
          </g>
        );
      case 'highBun':
        return (
          <path
            d="M59 86 C59 52 76 38 100 38 C124 38 141 52 141 86 C136 69 122 57 100 57 C78 57 64 69 59 86 Z"
            fill={hair.primary}
          />
        );
    }
  };

  const renderFacialHair = () => {
    switch (appearance.facialHair) {
      case 'none':
        return null;
      case 'stubble':
        return (
          <path
            d="M68 108 C69 128 83 144 100 144 C117 144 131 128 132 108 C127 120 116 126 100 126 C84 126 73 120 68 108 Z"
            fill={hair.primary}
            opacity="0.24"
          />
        );
      case 'mustache':
        return (
          <path
            d="M84 120 C91 114 98 117 100 119 C102 117 109 114 116 120 C111 123 105 123 100 121 C95 123 89 123 84 120 Z"
            fill={hair.primary}
          />
        );
      case 'trimmedBeard':
        return (
          <g fill={hair.primary}>
            <path d="M66 104 C66 128 82 147 100 147 C118 147 134 128 134 104 C130 118 120 128 100 128 C80 128 70 118 66 104 Z" />
            <path d="M85 119 C92 115 98 117 100 119 C102 117 108 115 115 119 C110 122 104 122 100 121 C96 122 90 122 85 119 Z" />
          </g>
        );
    }
  };

  const uniqueId = React.useId();
  const helmetClipId = `helmet-clip-${uniqueId}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      className={className}
      role="img"
      aria-label="Customized pilot portrait"
    >
      <defs>
        <radialGradient id={`bg-${uniqueId}`} cx="50%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#162238" />
          <stop offset="100%" stopColor="#090D18" />
        </radialGradient>
        <linearGradient id={`visor-${uniqueId}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(186, 230, 253, 0.24)" />
          <stop offset="45%" stopColor="rgba(56, 189, 248, 0.04)" />
          <stop offset="100%" stopColor="rgba(15, 23, 42, 0.25)" />
        </linearGradient>
        <clipPath id={helmetClipId}>
          <circle cx="100" cy="96" r="68" />
        </clipPath>
      </defs>

      {/* Backdrop disc */}
      <circle cx="100" cy="100" r="98" fill={`url(#bg-${uniqueId})`} />

      {/* Outer EVA helmet shell (if helmet mode enabled) */}
      {withHelmet && (
        <g>
          <circle
            cx="100"
            cy="96"
            r="80"
            fill="#1E293B"
            stroke="#475569"
            strokeWidth="3"
          />
          <circle
            cx="100"
            cy="96"
            r="73"
            fill="#0F172A"
            stroke={suit.primary}
            strokeWidth="2.5"
          />
        </g>
      )}

      {/* Spacesuit Torso & Collar */}
      <path
        d="M32 196 C38 158 64 146 100 146 C136 146 162 158 168 196 Z"
        fill="#CBD5E1"
      />
      <path
        d="M44 196 C48 166 70 154 100 154 C130 154 152 166 156 196 Z"
        fill="#334155"
      />
      <path
        d="M66 154 L100 170 L134 154"
        fill="none"
        stroke={suit.primary}
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* Indian Tricolour Flag Patch on Suit Shoulder & ISRO Insignia */}
      <g pointerEvents="none">
        <rect x="47" y="167" width="16" height="10.5" rx="1.2" fill="#FFFFFF" stroke="#475569" strokeWidth="0.8" />
        <rect x="47.4" y="167.4" width="15.2" height="3.2" fill="#FF9933" />
        <rect x="47.4" y="173.9" width="15.2" height="3.2" fill="#138808" />
        <circle cx="55" cy="172.25" r="1.45" fill="none" stroke="#000080" strokeWidth="0.7" />
        <text
          x="100"
          y="185"
          textAnchor="middle"
          fill="#F97316"
          fontSize="7.5"
          fontWeight="700"
          letterSpacing="1.2"
          fontFamily="monospace"
        >
          ISRO
        </text>
      </g>
      {/* EVA neck ring */}
      <ellipse cx="100" cy="151" rx="34" ry="10" fill="#1E293B" stroke="#64748B" strokeWidth="2.5" />

      {/* Character Head & Face (clipped cleanly inside visor if helmet is worn) */}
      <g clipPath={withHelmet ? `url(#${helmetClipId})` : undefined}>
        {/* Neck */}
        <path
          d="M84 128 L84 152 C92 156 108 156 116 152 L116 128 Z"
          fill={skin.shadow}
        />

        {/* Back hair layer */}
        {renderBackHair()}

        {/* Ears */}
        <ellipse cx="62" cy="101" rx="6" ry="11" fill={skin.shadow} />
        <ellipse cx="138" cy="101" rx="6" ry="11" fill={skin.shadow} />

        {/* Cranium & realistic jaw contour */}
        <path
          d="M64 90 C64 56 80 44 100 44 C120 44 136 56 136 90 C136 116 121 140 100 142 C79 140 64 116 64 90 Z"
          fill={skin.base}
        />
        {/* Cheek & jawline volumetric shading */}
        <path
          d="M65 100 C66 120 81 139 100 141 C119 139 134 120 135 100 C130 119 116 133 100 135 C84 133 70 119 65 100 Z"
          fill={skin.shadow}
          opacity="0.35"
        />
        {/* Forehead soft highlight */}
        <ellipse cx="100" cy="70" rx="22" ry="10" fill={skin.highlight} opacity="0.28" />

        {/* Freckles */}
        {appearance.freckles && (
          <g fill={skin.shadow} opacity="0.65">
            <circle cx="77" cy="105" r="1.1" />
            <circle cx="82" cy="108" r="1.0" />
            <circle cx="74" cy="109" r="0.9" />
            <circle cx="123" cy="105" r="1.1" />
            <circle cx="118" cy="108" r="1.0" />
            <circle cx="126" cy="109" r="0.9" />
          </g>
        )}

        {/* Eyebrows */}
        <path
          d="M73 86 Q82 81 91 85"
          stroke={hair.primary}
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M109 85 Q118 81 127 86"
          stroke={hair.primary}
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />

        {/* Eyes */}
        <g>
          {/* Left eye */}
          <ellipse cx="83" cy="95" rx="8" ry="4.6" fill="#F8FAFC" />
          <circle cx="83.5" cy="95" r="3.6" fill={eye.iris} />
          <circle cx="83.5" cy="95" r="1.8" fill="#0F172A" />
          <circle cx="84.8" cy="93.7" r="1" fill="#FFFFFF" />
          <path
            d="M75 94 Q83 89 91 94"
            stroke="#1E293B"
            strokeWidth="1.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Right eye */}
          <ellipse cx="117" cy="95" rx="8" ry="4.6" fill="#F8FAFC" />
          <circle cx="116.5" cy="95" r="3.6" fill={eye.iris} />
          <circle cx="116.5" cy="95" r="1.8" fill="#0F172A" />
          <circle cx="117.8" cy="93.7" r="1" fill="#FFFFFF" />
          <path
            d="M109 94 Q117 89 125 94"
            stroke="#1E293B"
            strokeWidth="1.5"
            strokeLinecap="round"
            fill="none"
          />
        </g>

        {/* Nose */}
        <path
          d="M100 94 L97 109 Q100 112 103 109"
          stroke={skin.shadow}
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />

        {/* Facial Hair */}
        {renderFacialHair()}

        {/* Mouth */}
        <path
          d="M91 122 Q100 126 109 122"
          stroke="#7C3F38"
          strokeWidth="2.3"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M94 125 Q100 127 106 125"
          stroke={skin.shadow}
          strokeWidth="1.2"
          strokeLinecap="round"
          fill="none"
        />

        {/* Front hair layer */}
        {renderFrontHair()}
      </g>

      {/* Visor Glass Reflection & Helmet Rim */}
      {withHelmet && (
        <g pointerEvents="none">
          <circle cx="100" cy="96" r="68" fill={`url(#visor-${uniqueId})`} />
          <path
            d="M52 74 C60 48 82 36 106 36"
            stroke="rgba(224, 242, 254, 0.45)"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          <circle
            cx="100"
            cy="96"
            r="68"
            fill="none"
            stroke="rgba(148, 163, 184, 0.55)"
            strokeWidth="2"
          />
        </g>
      )}

      {/* Permanent Left-Wrist Communication Device (anatomical left forearm, lower-right of portrait) */}
      {showWristComm && (
        <g pointerEvents="none">
          {/* Spacesuit left sleeve cuff */}
          <path
            d="M138 196 L146 154 C148 147 156 144 164 146 L174 150 C180 153 182 162 178 172 L169 196 Z"
            fill="#E2E8F0"
            stroke="#475569"
            strokeWidth="1.6"
          />
          {/* Left EVA glove fingers */}
          <ellipse cx="163" cy="145" rx="9" ry="6.5" fill="#94A3B8" stroke="#475569" strokeWidth="1.4" />
          {/* Armored wrist communicator cuff housing */}
          <rect
            x="144"
            y="153"
            width="31"
            height="24"
            rx="5"
            transform="rotate(-14 159.5 165)"
            fill="#0F172A"
            stroke={commActive ? '#38BDF8' : suit.primary}
            strokeWidth="2"
          />
          {/* Micro OLED screen */}
          <rect
            x="148"
            y="157"
            width="19"
            height="11"
            rx="2.5"
            transform="rotate(-14 157.5 162.5)"
            fill={commActive ? '#0C4A6E' : '#082F49'}
            stroke={commActive ? '#7DD3FC' : '#38BDF8'}
            strokeWidth="1.1"
          />
          {/* Waveform / signal trace inside wrist display */}
          <path
            d="M150 163 L154 160 L157 165 L161 159 L164 163"
            transform="rotate(-14 157.5 162.5)"
            fill="none"
            stroke={commActive ? '#FDE047' : '#38BDF8'}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Active comm status LED + speaker vents */}
          <circle
            cx="170"
            cy="158"
            r="2.3"
            fill={commActive ? '#F59E0B' : '#34D399'}
          />
          <line x1="150" y1="173" x2="165" y2="169" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};
