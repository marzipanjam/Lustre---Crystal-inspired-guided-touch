import React from 'react';
import { ChakraId } from '../types';

interface ChakraSymbolProps {
  chakraId: ChakraId;
  className?: string;
  size?: number;
}

export const ChakraSymbol: React.FC<ChakraSymbolProps> = ({
  chakraId,
  className = '',
  size = 28,
}) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 48 48',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  };

  switch (chakraId) {
    case 'earth-star':
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="17" strokeOpacity="0.45" />
          <polygon points="24,9 36,28 12,28" />
          <polygon points="24,39 34,20 14,20" strokeOpacity="0.65" />
          <line x1="24" y1="39" x2="24" y2="45" />
          <circle cx="24" cy="24" r="2.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'root':
      // Muladhara: 4 petals + grounding square + downward triangle
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="18" strokeOpacity="0.35" />
          <path d="M24 4 C27 9, 27 12, 24 14 C21 12, 21 9, 24 4 Z" />
          <path d="M24 44 C27 39, 27 36, 24 34 C21 36, 21 39, 24 44 Z" />
          <path d="M4 24 C9 21, 12 21, 14 24 C12 27, 9 27, 4 24 Z" />
          <path d="M44 24 C39 21, 36 21, 34 24 C36 27, 39 27, 44 24 Z" />
          <rect x="15" y="15" width="18" height="18" rx="1" />
          <polygon points="18,19 30,19 24,30" />
        </svg>
      );
    case 'sacral':
      // Svadhisthana: 6-petal ring + lunar crescent
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="17" strokeOpacity="0.4" />
          <circle cx="24" cy="24" r="11" />
          <path d="M17.5 23.5 A7.5 7.5 0 0 0 30.5 23.5 A6 6 0 0 1 17.5 23.5 Z" fill="currentColor" fillOpacity="0.18" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <circle
              key={deg}
              cx={24 + 17 * Math.cos((deg * Math.PI) / 180)}
              cy={24 + 17 * Math.sin((deg * Math.PI) / 180)}
              r="2.2"
              fill="currentColor"
              fillOpacity="0.55"
              stroke="none"
            />
          ))}
        </svg>
      );
    case 'solar-plexus':
      // Manipura: 10 rays + inverted solar triangle
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="13" />
          <polygon points="15,18 33,18 24,33" />
          {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={24 + 15.5 * Math.cos(rad)}
                y1={24 + 15.5 * Math.sin(rad)}
                x2={24 + 20 * Math.cos(rad)}
                y2={24 + 20 * Math.sin(rad)}
                strokeOpacity="0.7"
              />
            );
          })}
        </svg>
      );
    case 'heart':
      // Anahata: 12-petal aura + intersecting triangles (hexagram)
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="18" strokeOpacity="0.4" />
          <polygon points="24,11 35,30 13,30" />
          <polygon points="24,37 35,18 13,18" />
          <circle cx="24" cy="24" r="2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'higher-heart':
      // Thymus / Higher Heart: vesica radiance + inner diamond
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="17" strokeOpacity="0.35" />
          <path d="M24 8 C31 15, 31 33, 24 40 C17 33, 17 15, 24 8 Z" />
          <path d="M8 24 C15 17, 33 17, 40 24 C33 31, 15 31, 8 24 Z" strokeOpacity="0.7" />
          <polygon points="24,18 30,24 24,30 18,24" fill="currentColor" fillOpacity="0.2" />
        </svg>
      );
    case 'throat':
      // Vishuddha: 16-dot ring + inverted triangle framing circle
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="18" strokeDasharray="2 4.5" strokeWidth="2" />
          <polygon points="14,16 34,16 24,35" />
          <circle cx="24" cy="22.5" r="5" />
        </svg>
      );
    case 'alta-major':
      // Base of skull bridge: twin wings + vertical spinal axis
      return (
        <svg {...common}>
          <line x1="24" y1="8" x2="24" y2="40" strokeOpacity="0.55" />
          <path d="M24 24 C18 16, 10 15, 6 24 C10 33, 18 32, 24 24 Z" />
          <path d="M24 24 C30 16, 38 15, 42 24 C38 33, 30 32, 24 24 Z" />
          <polygon points="24,16 30,24 24,32 18,24" fill="currentColor" fillOpacity="0.16" />
        </svg>
      );
    case 'third-eye':
      // Ajna: two-petal brow lotus + inner triangle + bindu
      return (
        <svg {...common}>
          <path d="M5 24 C11 16, 17 16, 24 24 C17 32, 11 32, 5 24 Z" strokeOpacity="0.6" />
          <path d="M43 24 C37 16, 31 16, 24 24 C31 32, 37 32, 43 24 Z" strokeOpacity="0.6" />
          <circle cx="24" cy="24" r="10.5" />
          <polygon points="18,20 30,20 24,31" />
          <circle cx="24" cy="23.5" r="1.8" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'crown':
      // Sahasrara: luminous multi-petal crown lotus
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="7" />
          <circle cx="24" cy="24" r="2.2" fill="currentColor" stroke="none" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <ellipse
              key={deg}
              cx="24"
              cy="12"
              rx="2.3"
              ry="6"
              transform={`rotate(${deg} 24 24)`}
              strokeOpacity="0.72"
            />
          ))}
        </svg>
      );
    case 'causal':
      // Causal vortex: crescent halo behind crown + nested rings
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="17" strokeOpacity="0.4" />
          <path d="M14 14 A14 14 0 1 1 14 34 A11 11 0 1 0 14 14 Z" fill="currentColor" fillOpacity="0.15" />
          <circle cx="26" cy="24" r="6" />
          <circle cx="26" cy="24" r="2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'soul-star':
      // Soul Star: 8-point radiant halo star
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="17" strokeOpacity="0.35" />
          <path d="M24 6 L27 21 L42 24 L27 27 L24 42 L21 27 L6 24 L21 21 Z" fill="currentColor" fillOpacity="0.14" />
          <line x1="13" y1="13" x2="35" y2="35" strokeOpacity="0.6" />
          <line x1="35" y1="13" x2="13" y2="35" strokeOpacity="0.6" />
        </svg>
      );
    case 'stellar-gateway':
      // Stellar Gateway: 12-ray cosmic star & portal circle
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="19" strokeOpacity="0.3" />
          <circle cx="24" cy="24" r="9" />
          <circle cx="24" cy="24" r="2.2" fill="currentColor" stroke="none" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const inner = deg % 90 === 0 ? 9 : 11;
            const outer = deg % 90 === 0 ? 21 : 17;
            return (
              <line
                key={deg}
                x1={24 + inner * Math.cos(rad)}
                y1={24 + inner * Math.sin(rad)}
                x2={24 + outer * Math.cos(rad)}
                y2={24 + outer * Math.sin(rad)}
              />
            );
          })}
        </svg>
      );
  }
};
