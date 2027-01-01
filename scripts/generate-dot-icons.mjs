import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const PUBLIC_ICONS = path.join(ROOT, 'public', 'icons');
const ANDROID_ASSETS = path.join(ROOT, 'android-assets');

fs.mkdirSync(PUBLIC_ICONS, { recursive: true });
fs.mkdirSync(ANDROID_ASSETS, { recursive: true });

// Exact same 11x11 symmetrical dot-matrix crystal prism as src/components/CrystalDotGlyph.tsx
const ROWS = [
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

const DOT_GRID = [];
for (const [gy, xs] of ROWS) {
  for (const gx of xs) {
    const isApex = (gx === 5 && (gy === 0 || gy === 10)) || (gy === 5 && (gx === 2 || gx === 8));
    const isCore = gx === 5 && gy === 5;
    const rScale = isCore ? 1.18 : isApex ? 1.08 : 0.92;
    DOT_GRID.push([gx, gy, rScale]);
  }
}

/**
 * Generates ImageMagick `-draw` circle commands centering the dot crystal glyph
 * at (cx, cy) with overall grid span = glyphSize.
 */
function buildGlyphDrawOps(cx, cy, glyphSize, fillHex, accentHex = null) {
  const step = glyphSize / 10;
  const startX = cx - glyphSize / 2;
  const startY = cy - glyphSize / 2;
  const baseR = step * 0.355;
  const ops = [];

  for (const [gx, gy, rScale] of DOT_GRID) {
    const px = +(startX + gx * step).toFixed(2);
    const py = +(startY + gy * step).toFixed(2);
    const r = +(baseR * rScale).toFixed(2);
    const isCore = gx === 5 && gy === 5;
    const color = accentHex && isCore ? accentHex : fillHex;
    ops.push(`fill ${color} circle ${px},${py} ${+(px + r).toFixed(2)},${py}`);
  }
  return ops.join(' ');
}

function renderIcon(outPath, size, { bgHex = '#09090B', fgHex = '#F5F2EB', accentHex = '#D71921', glyphRatio = 0.56, round = false, frameHairline = true, grayscale = false } = {}) {
  const args = ['-size', `${size}x${size}`];

  if (bgHex === 'none') {
    args.push('xc:none');
  } else if (round) {
    args.push('xc:none');
    const c = size / 2;
    const r = size / 2 - 1;
    args.push('-fill', bgHex, '-draw', `circle ${c},${c} ${c + r},${c}`);
  } else {
    args.push(`xc:${bgHex}`);
  }

  // Subtle Nothing OS registration corner ticks on square icons >= 144px
  if (frameHairline && !round && bgHex !== 'none' && size >= 144) {
    const m = Math.round(size * 0.085);
    const t = Math.max(2, Math.round(size * 0.055));
    const sw = Math.max(1, Math.round(size * 0.008));
    const col = fgHex === '#09090B' ? 'rgba(9,9,11,0.22)' : 'rgba(245,242,235,0.22)';
    const lines = [
      `line ${m},${m} ${m + t},${m}`, `line ${m},${m} ${m},${m + t}`,
      `line ${size - m},${m} ${size - m - t},${m}`, `line ${size - m},${m} ${size - m},${m + t}`,
      `line ${m},${size - m} ${m + t},${size - m}`, `line ${m},${size - m} ${m},${size - m - t}`,
      `line ${size - m},${size - m} ${size - m - t},${size - m}`, `line ${size - m},${size - m} ${size - m},${size - m - t}`,
    ].join(' ');
    args.push('-stroke', col, '-strokewidth', `${sw}`, '-draw', lines, '-stroke', 'none');
  }

  const glyphSize = size * glyphRatio;
  args.push('-draw', buildGlyphDrawOps(size / 2, size / 2, glyphSize, fgHex, accentHex));

  if (grayscale) {
    args.push('-colorspace', 'Gray');
  }

  args.push(outPath);
  execFileSync('convert', args);
}

function renderSplash(outPath, { bgHex, fgHex, accentHex, mutedHex }) {
  const W = 1080;
  const H = 1920;
  const cx = W / 2;
  const cy = H / 2 - 48;
  const glyphSize = 240;

  // Fine dotted horizontal rule beneath the dot crystal glyph
  const ruleY = Math.round(cy + glyphSize / 2 + 88);
  const dotRuleOps = [];
  for (let x = cx - 96; x <= cx + 96; x += 16) {
    dotRuleOps.push(`fill ${mutedHex} circle ${x},${ruleY} ${x + 2.2},${ruleY}`);
  }

  // Minimal corner reticle around splash center
  const m = 84;
  const tick = 32;
  const reticleOps = [
    `line ${m},${m} ${m + tick},${m}`, `line ${m},${m} ${m},${m + tick}`,
    `line ${W - m},${m} ${W - m - tick},${m}`, `line ${W - m},${m} ${W - m},${m + tick}`,
    `line ${m},${H - m} ${m + tick},${H - m}`, `line ${m},${H - m} ${m},${H - m - tick}`,
    `line ${W - m},${H - m} ${W - m - tick},${H - m}`, `line ${W - m},${H - m} ${W - m},${H - m - tick}`,
  ].join(' ');

  execFileSync('convert', [
    '-size', `${W}x${H}`,
    `xc:${bgHex}`,
    '-stroke', mutedHex,
    '-strokewidth', '2',
    '-draw', reticleOps,
    '-stroke', 'none',
    '-draw', buildGlyphDrawOps(cx, cy, glyphSize, fgHex, accentHex),
    '-draw', dotRuleOps.join(' '),
    outPath,
  ]);
}

// 1. PWA icons
renderIcon(path.join(PUBLIC_ICONS, 'icon-512.png'), 512, { glyphRatio: 0.56 });
renderIcon(path.join(PUBLIC_ICONS, 'icon-512-maskable.png'), 512, { glyphRatio: 0.44, frameHairline: false });
renderIcon(path.join(PUBLIC_ICONS, 'icon-192.png'), 192, { glyphRatio: 0.56 });
renderIcon(path.join(PUBLIC_ICONS, 'apple-touch-icon.png'), 180, { glyphRatio: 0.54 });

// 2. Android master + adaptive foreground & Material You monochrome
renderIcon(path.join(ANDROID_ASSETS, 'icon-master.png'), 1024, { glyphRatio: 0.56 });
renderIcon(path.join(ANDROID_ASSETS, 'ic_launcher_foreground.png'), 432, { bgHex: 'none', fgHex: '#F5F2EB', accentHex: '#D71921', glyphRatio: 0.44, frameHairline: false });
renderIcon(path.join(ANDROID_ASSETS, 'ic_launcher_monochrome.png'), 432, { bgHex: 'none', fgHex: '#FFFFFF', accentHex: null, glyphRatio: 0.44, frameHairline: false, grayscale: true });

// 3. Android density mipmaps
const DENSITIES = [
  ['mipmap-mdpi', 48, 108],
  ['mipmap-hdpi', 72, 162],
  ['mipmap-xhdpi', 96, 216],
  ['mipmap-xxhdpi', 144, 324],
  ['mipmap-xxxhdpi', 192, 432],
];

for (const [dir, iconSz, fgSz] of DENSITIES) {
  const outDir = path.join(ANDROID_ASSETS, dir);
  fs.mkdirSync(outDir, { recursive: true });
  renderIcon(path.join(outDir, 'ic_launcher.png'), iconSz, { glyphRatio: 0.56 });
  renderIcon(path.join(outDir, 'ic_launcher_round.png'), iconSz, { glyphRatio: 0.52, round: true, frameHairline: false });
  renderIcon(path.join(outDir, 'ic_launcher_foreground.png'), fgSz, { bgHex: 'none', fgHex: '#F5F2EB', accentHex: '#D71921', glyphRatio: 0.44, frameHairline: false });
  renderIcon(path.join(outDir, 'ic_launcher_monochrome.png'), fgSz, { bgHex: 'none', fgHex: '#FFFFFF', accentHex: null, glyphRatio: 0.44, frameHairline: false, grayscale: true });
}

// 4. DayNight splash screens
renderSplash(path.join(ANDROID_ASSETS, 'splash-dark.png'), {
  bgHex: '#09090B',
  fgHex: '#F5F2EB',
  accentHex: '#D71921',
  mutedHex: 'rgba(245,242,235,0.28)',
});
renderSplash(path.join(ANDROID_ASSETS, 'splash-light.png'), {
  bgHex: '#F5F2EB',
  fgHex: '#09090B',
  accentHex: '#D71921',
  mutedHex: 'rgba(9,9,11,0.24)',
});

console.log('Regenerated all PWA icons, Android mipmaps, monochrome themed icon, and DayNight splashes with dot-matrix crystal glyph.');
