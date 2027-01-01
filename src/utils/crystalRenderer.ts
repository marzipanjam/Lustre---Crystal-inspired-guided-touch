import { CrystalCard } from '../types';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [220, 220, 220];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${to(r)}${to(g)}${to(b)}`;
}

/**
 * Generates a matching 3-color vector wireframe SVG data URI for custom user-created cards:
 * - Outer 50px contour diecut filled with the exact RGB average of the stone's 3 colors.
 * - Pure #000000 inner void cradling the wireframe structure.
 */
export function renderPhotorealisticCrystal(card: CrystalCard, _size = 340): string {
  const { primaryHex, secondaryHex, highlightHex, shape } = card.crystalVisual;
  const [r1, g1, b1] = hexToRgb(primaryHex);
  const [r2, g2, b2] = hexToRgb(secondaryHex);
  const [r3, g3, b3] = hexToRgb(highlightHex);
  const avgBg = rgbToHex((r1 + r2 + r3) / 3, (g1 + g2 + g3) / 3, (b1 + b2 + b3) / 3);

  let hull = 'M150 54 L230 132 L212 290 L150 328 L88 290 L70 132 Z';
  let inner =
    'M150 54 L150 328 M70 132 L230 132 M88 290 L212 290 M150 54 L112 162 L188 162 Z M112 162 L150 328 M188 162 L150 328';
  let hi = 'M112 162 L188 162 L150 220 Z';

  if (shape === 'cabochon' || shape === 'tumbled') {
    hull = 'M150 58 L224 108 L244 192 L218 282 L150 322 L82 282 L56 192 L76 108 Z';
    inner = 'M76 108 L224 108 M56 192 L244 192 M82 282 L218 282 M150 58 L150 322';
    hi = 'M112 128 L188 128 L198 192 L188 256 L112 256 L102 192 Z';
  } else if (shape === 'blade') {
    hull = 'M162 52 L210 110 L186 322 L114 328 L94 118 Z';
    inner = 'M162 52 L148 325 M94 118 L210 110 M114 328 L186 322 M130 114 L132 326 M174 112 L166 324';
    hi = 'M162 52 L130 198 L166 324';
  } else if (shape === 'cluster') {
    hull = 'M60 282 L88 128 L152 54 L224 116 L246 276 L152 316 Z';
    inner = 'M88 128 L152 286 L224 116 M116 296 L152 54 L190 294 M60 282 L246 276';
    hi = 'M152 54 L152 316 M122 146 L186 146';
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 380" width="300" height="380">
  <defs>
    <linearGradient id="cg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${highlightHex}"/>
      <stop offset="50%" stop-color="${primaryHex}"/>
      <stop offset="100%" stop-color="${secondaryHex}"/>
    </linearGradient>
  </defs>
  <path d="${hull}" fill="${avgBg}" stroke="${avgBg}" stroke-width="97" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="${hull}" fill="#000000" stroke="#000000" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="${inner}" fill="none" stroke="${secondaryHex}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${hi}" fill="none" stroke="${highlightHex}" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${hull}" fill="none" stroke="url(#cg)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
