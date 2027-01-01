import React from 'react';

interface CrystalDotGlyphProps {
  size?: number;
  className?: string;
  label?: string;
}

/**
 * Symmetrical Nothing OS-inspired dot-matrix crystal glyph (11x11 integer grid).
 * Mirrors the exact dot coordinates rendered into the PWA & Android launcher icons.
 */
export const CRYSTAL_DOT_GRID: ReadonlyArray<readonly [number, number, number]> = (() => {
  // [gx, gy, radiusScale] on an 11x11 grid (0..10), centered at (5, 5)
  const dots: Array<[number, number, number]> = [];
  // Vertical double-terminated prism silhouette
  const rows: Array<[number, number[]]> = [
    [0, [5]],
    [1, [4, 5, 6]],
    [2, [3, 5, 7]],
    [3, [2, 4, 6, 8]],
    [4, [2, 5, 8]],
    [5, [2, 3, 5, 7, 8]],
    [6, [2, 5, 8]],
    [7, [2, 4, 6, 8]],
    [8, [3, 5, 7]],
    [9, [4, 5, 6]],
    [10, [5]],
  ];

  for (const [gy, xs] of rows) {
    for (const gx of xs) {
      // Slightly larger focal dots on outer apexes & center core for unmistakable prism geometry
      const isApex = (gx === 5 && (gy === 0 || gy === 10)) || (gy === 5 && (gx === 2 || gx === 8));
      const isCore = gx === 5 && gy === 5;
      const rScale = isCore ? 1.18 : isApex ? 1.08 : 0.92;
      dots.push([gx, gy, rScale]);
    }
  }
  return dots;
})();

export const CrystalDotGlyph: React.FC<CrystalDotGlyphProps> = ({
  size = 24,
  className = '',
  label,
}) => {
  const step = 10;
  const pad = 10;
  const viewSize = pad * 2 + step * 10; // 120x120
  const baseR = 3.55;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      fill="currentColor"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {CRYSTAL_DOT_GRID.map(([gx, gy, rScale], idx) => (
        <circle
          key={idx}
          cx={pad + gx * step}
          cy={pad + gy * step}
          r={+(baseR * rScale).toFixed(2)}
        />
      ))}
    </svg>
  );
};
