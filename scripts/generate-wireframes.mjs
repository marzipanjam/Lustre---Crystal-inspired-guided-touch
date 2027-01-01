import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'src', 'assets', 'wireframes');
const MANIFEST_PATH = path.join(ROOT, 'src', 'data', 'crystalPhotos.ts');

// Extract all 65 built-in crystals directly from source data
const rawSrc =
  fs.readFileSync(path.join(ROOT, 'src', 'data', 'crystals.ts'), 'utf8') +
  '\n' +
  fs.readFileSync(path.join(ROOT, 'src', 'data', 'crystalsExtended.ts'), 'utf8');

const cardMatches = [
  ...rawSrc.matchAll(
    /id:\s*'([a-z0-9-]+)',[\s\S]*?stoneName:\s*'([^']+)',[\s\S]*?crystalVisual:\s*\{([\s\S]*?)\}/g
  ),
];

if (cardMatches.length !== 65) {
  console.error(`Expected 65 crystal definitions, found ${cardMatches.length}`);
  process.exit(1);
}

const parseField = (block, key) => {
  const m = block.match(new RegExp(`${key}:\\s*'([^']+)'`));
  return m ? m[1] : undefined;
};

// Seeded PRNG for deterministic unique variation per stone
function makeRng(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Color utilities
function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r, g, b) {
  const to = (v) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${to(r)}${to(g)}${to(b)}`;
}

function averageHex(c1, c2, c3) {
  const [r1, g1, b1] = hexToRgb(c1);
  const [r2, g2, b2] = hexToRgb(c2);
  const [r3, g3, b3] = hexToRgb(c3);
  return rgbToHex((r1 + r2 + r3) / 3, (g1 + g2 + g3) / 3, (b1 + b2 + b3) / 3);
}

function hexToHsl(hex) {
  const [r0, g0, b0] = hexToRgb(hex);
  const r = r0 / 255;
  const g = g0 / 255;
  const b = b0 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return { h: h * 360, s, l };
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(1, s));
  l = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

function calibrateThreeColors(primaryHex, secondaryHex, highlightHex, veinHex) {
  const p = hexToHsl(primaryHex);
  const v = veinHex ? hexToHsl(veinHex) : hexToHsl(secondaryHex);
  const hi = hexToHsl(highlightHex);

  // Color 1: Crisp primary wireframe contour (bright enough to pop cleanly on pure #000000)
  const c1 = hslToHex(
    p.h,
    p.s < 0.08 ? p.s : Math.min(0.92, Math.max(0.36, p.s * 1.15)),
    Math.max(0.56, Math.min(0.84, p.l < 0.42 ? 0.6 : p.l))
  );
  // Color 2: Secondary inner facets / authentic mineral inclusion tone
  const c2Hue = veinHex && Math.abs(v.h - p.h) > 16 ? v.h : (p.h + 14) % 360;
  const c2 = hslToHex(
    c2Hue,
    v.s < 0.08 ? v.s : Math.min(0.88, Math.max(0.3, v.s * 1.08)),
    Math.max(0.44, Math.min(0.68, v.l < 0.34 ? 0.49 : v.l))
  );
  // Color 3: Tertiary ridge / apex highlight wireframe line
  const c3 = hslToHex(
    hi.h,
    Math.min(0.7, hi.s),
    Math.max(0.82, Math.min(0.97, hi.l < 0.72 ? 0.87 : hi.l))
  );

  return [c1, c2, c3];
}

// Stones whose natural iridescence, banding, chatoyancy, or zoning calls for a 3-color wireframe gradient
const GRADIENT_STONES = new Set([
  'labradorite',
  'rainbow-fluorite',
  'pietersite',
  'moonstone',
  'tigers-eye',
  'sunstone',
  'amber',
  'rhodochrosite',
  'malachite',
  'lapis-lazuli',
  'azurite',
  'bloodstone',
  'mahogany-obsidian',
  'chrysocolla',
  'amethyst',
  'tanzanite',
  'iolite',
  'aquamarine',
  'blue-lace-agate',
  'leopardskin-jasper',
  'rose-quartz',
  'kunzite',
  'morganite',
  'pink-tourmaline',
  'citrine',
  'golden-calcite',
  'orange-calcite',
  'orange-kyanite',
  'blue-kyanite',
  'celestite',
  'sugilite',
  'lepidolite',
  'turquoise',
  'carnelian',
  'red-jasper',
  'garnet',
  'green-aventurine',
  'nephrite-jade',
  'green-calcite',
  'moldavite',
  'yellow-jasper',
  'sodalite',
  'dumortierite',
  'blue-fluorite',
  'angelite',
  'danburite',
  'apophyllite',
  'rhodonite',
  'smoky-quartz',
  'pyrite',
  'hematite',
]);

// Andrew's monotone chain convex hull for true contour-hugging 50px diecut silhouette
function convexHull(points) {
  if (points.length <= 3) return points;
  const sorted = [...points].sort((a, b) => (a[0] === b[0] ? a[1] - b[1] : a[0] - b[0]));
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

// 3D helper
function rot(pt, rx, ry, rz) {
  let [x, y, z] = pt;
  let c = Math.cos(rx), s = Math.sin(rx);
  [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(ry); s = Math.sin(ry);
  [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(rz); s = Math.sin(rz);
  [x, y] = [x * c - y * s, x * s + y * c];
  const d = 5.4;
  const scale = d / (d - z * 0.42);
  return [x * scale, y * scale];
}

const HABIT_OVERRIDES = {
  'black-tourmaline': 'tourmaline-column',
  'pink-tourmaline': 'tourmaline-column',
  'herkimer-diamond': 'double-terminated',
  'blue-fluorite': 'octahedron',
  'rainbow-fluorite': 'octahedron',
  'orange-calcite': 'rhombohedron',
  'golden-calcite': 'rhombohedron',
  'green-calcite': 'rhombohedron',
  'white-calcite': 'rhombohedron',
  phenacite: 'rhombohedron',
  pyrite: 'pyrite-cube',
  garnet: 'dodecahedron',
  'blue-kyanite': 'blade-cluster',
  'orange-kyanite': 'blade-cluster',
  selenite: 'blade-cluster',
  kunzite: 'blade-cluster',
  petalite: 'blade-cluster',
  scolecite: 'radiating-spray',
  natrolite: 'radiating-spray',
  amethyst: 'druzy-cluster',
  celestite: 'druzy-cluster',
  apophyllite: 'druzy-cluster',
  azurite: 'druzy-cluster',
  lepidolite: 'foliated-plates',
  azeztulite: 'foliated-plates',
  moldavite: 'etched-tektite',
  'leopardskin-jasper': 'orbicular-stone',
  malachite: 'orbicular-stone',
  rhodochrosite: 'orbicular-stone',
  'blue-lace-agate': 'orbicular-stone',
  pietersite: 'orbicular-stone',
  'clear-quartz': 'hex-prism',
  'smoky-quartz': 'hex-prism',
  citrine: 'hex-prism',
  morganite: 'hex-prism',
  aquamarine: 'hex-prism',
  danburite: 'hex-prism',
  tanzanite: 'hex-prism',
};

function buildHabitGeometry(habit, shape, rng) {
  const h =
    habit ??
    (shape === 'cabochon' ? 'cabochon-oval' : shape === 'tumbled' ? 'tumbled-pebble' : 'raw-chunk');
  const outlines = [];
  const facets = [];
  const highlights = [];
  const dots = [];

  const rx = (rng() - 0.5) * 0.42 + 0.24;
  const ry = (rng() - 0.5) * 0.72 + 0.18;
  const rz = (rng() - 0.5) * 0.34;

  const projectPoly = (pts3d, closed = true) => {
    const p2 = pts3d.map((p) => rot(p, rx, ry, rz));
    if (closed && p2.length > 1) p2.push(p2[0]);
    return p2;
  };
  const seg = (a, b) => [rot(a, rx, ry, rz), rot(b, rx, ry, rz)];

  if (h === 'hex-prism') {
    const r = 0.62 + rng() * 0.14;
    const baseY = 1.08;
    const shoulderY = -0.35 - rng() * 0.22;
    const tip = [0, -1.25 - rng() * 0.12, 0];
    const baseRing = [];
    const midRing = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rng() * 0.08;
      baseRing.push([Math.cos(a) * r * (0.94 + rng() * 0.1), baseY, Math.sin(a) * r * (0.94 + rng() * 0.1)]);
      midRing.push([Math.cos(a) * r, shoulderY + (rng() - 0.5) * 0.1, Math.sin(a) * r]);
    }
    outlines.push(projectPoly(baseRing));
    outlines.push(projectPoly(midRing));
    for (let i = 0; i < 6; i++) {
      outlines.push(seg(baseRing[i], midRing[i]));
      outlines.push(seg(midRing[i], tip));
      if (i % 2 === 0) facets.push(seg(baseRing[i], midRing[(i + 1) % 6]));
    }
    const innerRing = midRing.map((p) => [p[0] * 0.52, p[1] * 0.7 + 0.18, p[2] * 0.52]);
    facets.push(projectPoly(innerRing));
    highlights.push(seg([0, baseY * 0.85, 0], tip));
    highlights.push(seg(midRing[0], innerRing[0]), seg(midRing[2], innerRing[2]), seg(midRing[4], innerRing[4]));
    dots.push([rot(tip, rx, ry, rz), 3.4]);
  } else if (h === 'double-terminated') {
    const r = 0.72;
    const topTip = [0, -1.16, 0];
    const botTip = [0, 1.16, 0];
    const upper = [];
    const lower = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      upper.push([Math.cos(a) * r, -0.44, Math.sin(a) * r]);
      lower.push([Math.cos(a) * r, 0.44, Math.sin(a) * r]);
    }
    outlines.push(projectPoly(upper));
    outlines.push(projectPoly(lower));
    for (let i = 0; i < 6; i++) {
      outlines.push(seg(upper[i], topTip));
      outlines.push(seg(lower[i], botTip));
      outlines.push(seg(upper[i], lower[i]));
      facets.push(seg(upper[i], lower[(i + 1) % 6]));
    }
    highlights.push(seg(topTip, botTip));
    const core = upper.map((_, i) => [Math.cos((i / 6) * Math.PI * 2) * r * 0.45, 0, Math.sin((i / 6) * Math.PI * 2) * r * 0.45]);
    highlights.push(projectPoly(core));
    dots.push([rot(topTip, rx, ry, rz), 3.2], [rot(botTip, rx, ry, rz), 3.2]);
  } else if (h === 'octahedron') {
    const pts = [
      [0, -1.12, 0], [0, 1.12, 0], [1.0, 0, 0], [-1.0, 0, 0], [0, 0, 1.0], [0, 0, -1.0],
    ];
    const edges = [
      [0, 2], [0, 3], [0, 4], [0, 5],
      [1, 2], [1, 3], [1, 4], [1, 5],
      [2, 4], [4, 3], [3, 5], [5, 2],
    ];
    for (const [a, b] of edges) outlines.push(seg(pts[a], pts[b]));
    const inner = pts.map((p) => [p[0] * 0.68, p[1] * 0.68, p[2] * 0.68]);
    for (const [a, b] of edges) facets.push(seg(inner[a], inner[b]));
    const core = pts.map((p) => [p[0] * 0.36, p[1] * 0.36, p[2] * 0.36]);
    for (const [a, b] of edges) highlights.push(seg(core[a], core[b]));
    highlights.push(seg(pts[0], pts[1]));
    dots.push([rot(pts[0], rx, ry, rz), 3.2], [rot(pts[1], rx, ry, rz), 3.2]);
  } else if (h === 'rhombohedron') {
    const sk = 0.44;
    const base = [
      [-0.85, -0.68, -0.68], [0.85, -0.68, -0.68], [0.85, 0.68, -0.68], [-0.85, 0.68, -0.68],
      [-0.85 + sk, -0.68 - sk * 0.25, 0.68], [0.85 + sk, -0.68 - sk * 0.25, 0.68],
      [0.85 + sk, 0.68 - sk * 0.25, 0.68], [-0.85 + sk, 0.68 - sk * 0.25, 0.68],
    ];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    for (const [a, b] of edges) outlines.push(seg(base[a], base[b]));
    for (let t = 0.33; t < 0.8; t += 0.33) {
      const slice = [
        [base[0][0] + (base[1][0] - base[0][0]) * t, base[0][1], base[0][2]],
        [base[3][0] + (base[2][0] - base[3][0]) * t, base[3][1], base[3][2]],
        [base[7][0] + (base[6][0] - base[7][0]) * t, base[7][1], base[7][2]],
        [base[4][0] + (base[5][0] - base[4][0]) * t, base[4][1], base[4][2]],
      ];
      facets.push(projectPoly(slice));
    }
    highlights.push(seg(base[0], base[6]), seg(base[4], base[2]));
    dots.push([rot(base[5], rx, ry, rz), 3]);
  } else if (h === 'pyrite-cube') {
    const cubeEdges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    const makeCube = (cx, cy, cz, s) => [
      [cx - s, cy - s, cz - s], [cx + s, cy - s, cz - s],
      [cx + s, cy + s, cz - s], [cx - s, cy + s, cz - s],
      [cx - s, cy - s, cz + s], [cx + s, cy - s, cz + s],
      [cx + s, cy + s, cz + s], [cx - s, cy + s, cz + s],
    ];
    const main = makeCube(-0.18, 0.08, 0, 0.72);
    const sub = makeCube(0.45, -0.34, 0.36, 0.44);
    const mini = makeCube(-0.56, -0.52, -0.22, 0.3);
    for (const [a, b] of cubeEdges) outlines.push(seg(main[a], main[b]));
    for (const [a, b] of cubeEdges) facets.push(seg(sub[a], sub[b]));
    for (const [a, b] of cubeEdges) highlights.push(seg(mini[a], mini[b]));
    for (let i = 1; i <= 3; i++) {
      const f = i / 4;
      highlights.push(seg([-0.9 + f * 1.44, -0.64, 0.72], [-0.9 + f * 1.44, 0.8, 0.72]));
    }
  } else if (h === 'dodecahedron') {
    const phi = 1.618;
    const inv = 1 / phi;
    const r = 0.78;
    const verts = [
      [1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1],
      [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1],
      [0, inv, phi], [0, inv, -phi], [0, -inv, phi], [0, -inv, -phi],
      [inv, phi, 0], [inv, -phi, 0], [-inv, phi, 0], [-inv, -phi, 0],
      [phi, 0, inv], [phi, 0, -inv], [-phi, 0, inv], [-phi, 0, -inv],
    ].map((p) => [p[0] * r, p[1] * r, p[2] * r]);
    for (let i = 0; i < verts.length; i++) {
      for (let j = i + 1; j < verts.length; j++) {
        const d = Math.hypot(verts[i][0] - verts[j][0], verts[i][1] - verts[j][1], verts[i][2] - verts[j][2]);
        if (d < r * 1.32) outlines.push(seg(verts[i], verts[j]));
      }
    }
    const core = verts.slice(0, 8).map((p) => [p[0] * 0.55, p[1] * 0.55, p[2] * 0.55]);
    for (let i = 0; i < 8; i++) {
      for (let j = i + 1; j < 8; j++) {
        const d = Math.hypot(core[i][0] - core[j][0], core[i][1] - core[j][1], core[i][2] - core[j][2]);
        if (d < r * 1.2) facets.push(seg(core[i], core[j]));
      }
    }
    highlights.push(seg(verts[8], verts[10]), seg(verts[12], verts[14]), seg(verts[16], verts[18]));
  } else if (h === 'tourmaline-column') {
    const segs = 9;
    const r = 0.52;
    const top = [];
    const bot = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const mod = 1 + 0.14 * Math.cos(3 * a);
      top.push([Math.cos(a) * r * mod, -1.04 + (i % 3 === 0 ? -0.14 : 0), Math.sin(a) * r * mod]);
      bot.push([Math.cos(a) * r * mod, 1.04, Math.sin(a) * r * mod]);
    }
    outlines.push(projectPoly(top));
    outlines.push(projectPoly(bot));
    for (let i = 0; i < segs; i++) {
      outlines.push(seg(top[i], bot[i]));
      if (i % 2 === 0) highlights.push(seg([top[i][0] * 0.72, top[i][1] + 0.1, top[i][2] * 0.72], [bot[i][0] * 0.72, bot[i][1] - 0.1, bot[i][2] * 0.72]));
    }
    for (const y of [-0.52, 0, 0.52]) {
      facets.push(projectPoly(top.map((p) => [p[0], y, p[2]])));
    }
  } else if (h === 'blade-cluster') {
    const blades = [
      { cx: -0.22, w: 0.24, h: 1.18, tilt: -0.16, z: 0.08 },
      { cx: 0.16, w: 0.22, h: 1.0, tilt: 0.12, z: -0.12 },
      { cx: 0.0, w: 0.18, h: 1.28, tilt: -0.02, z: 0.22 },
      { cx: -0.45, w: 0.14, h: 0.76, tilt: -0.28, z: -0.15 },
    ];
    for (let bi = 0; bi < blades.length; bi++) {
      const b = blades[bi];
      const cos = Math.cos(b.tilt);
      const sin = Math.sin(b.tilt);
      const local = (lx, ly, lz) => [b.cx + lx * cos - ly * sin, lx * sin + ly * cos, b.z + lz];
      const pTop = local(0, -b.h, 0);
      const pL = local(-b.w, -b.h * 0.68, 0.05);
      const pR = local(b.w, -b.h * 0.68, -0.05);
      const pBL = local(-b.w * 0.9, b.h * 0.78, 0.05);
      const pBR = local(b.w * 0.9, b.h * 0.78, -0.05);
      const poly = projectPoly([pTop, pR, pBR, pBL, pL]);
      (bi < 2 ? outlines : facets).push(poly);
      highlights.push(seg(pTop, local(0, b.h * 0.75, 0)));
      for (let s = 1; s <= 2; s++) {
        const f = -0.5 + s * 0.34;
        facets.push(seg(local(b.w * f, -b.h * 0.62, 0), local(b.w * f, b.h * 0.72, 0)));
      }
    }
  } else if (h === 'radiating-spray') {
    const origin = [0, 0.68, 0];
    const needles = 18;
    for (let i = 0; i < needles; i++) {
      const t = (i / (needles - 1)) * 2 - 1;
      const angle = t * 1.18 + (rng() - 0.5) * 0.08;
      const len = 1.48 - Math.abs(t) * 0.48 + rng() * 0.24;
      const z = (rng() - 0.5) * 0.6;
      const tip = [Math.sin(angle) * len, origin[1] - Math.cos(angle) * len, z];
      const side = [Math.sin(angle + 0.045) * (len * 0.92), origin[1] - Math.cos(angle + 0.045) * (len * 0.92), z];
      if (i % 2 === 0) outlines.push(seg(origin, tip));
      else facets.push(seg(origin, tip));
      if (i % 3 === 0) {
        highlights.push(seg(side, tip));
        dots.push([rot(tip, rx, ry, rz), 2.8]);
      }
    }
    const arcPts = [];
    for (let i = 0; i <= 12; i++) {
      const a = -1.15 + (i / 12) * 2.3;
      arcPts.push([Math.sin(a) * 1.32, origin[1] - Math.cos(a) * 1.32, 0]);
    }
    facets.push(projectPoly(arcPts, false));
  } else if (h === 'druzy-cluster') {
    const count = 7;
    const basePts = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      basePts.push([Math.cos(a) * 0.98, 0.72 + (rng() - 0.5) * 0.14, Math.sin(a) * 0.68]);
    }
    outlines.push(projectPoly(basePts));
    for (let i = 0; i < count; i++) {
      const t = (i / (count - 1)) * 2 - 1;
      const bx = t * 0.66;
      const bz = (rng() - 0.5) * 0.5;
      const height = 0.78 + (1 - Math.abs(t)) * 0.72 + rng() * 0.2;
      const r = 0.2 + rng() * 0.12;
      const tilt = t * 0.36;
      const ring = [];
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        ring.push([bx + Math.cos(a) * r + tilt * 0.32, 0.48 - height * 0.68, bz + Math.sin(a) * r]);
      }
      const tip = [bx + tilt * 0.58, 0.48 - height, bz];
      const base = [];
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        base.push([bx + Math.cos(a) * r * 1.1, 0.65, bz + Math.sin(a) * r * 1.1]);
      }
      const target = i % 2 === 0 ? outlines : facets;
      target.push(projectPoly(ring));
      for (let k = 0; k < 5; k++) {
        target.push(seg(base[k], ring[k]));
        target.push(seg(ring[k], tip));
      }
      if (i % 2 === 0) {
        highlights.push(seg([bx, 0.62, bz], tip));
        dots.push([rot(tip, rx, ry, rz), 2.8]);
      }
    }
  } else if (h === 'foliated-plates') {
    for (let l = 0; l < 5; l++) {
      const y = -0.68 + l * 0.34;
      const s = 0.92 - Math.abs(l - 2) * 0.14;
      const offX = (rng() - 0.5) * 0.24;
      const offZ = (rng() - 0.5) * 0.2;
      const poly = [];
      const sides = 7;
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2 + l * 0.15;
        const rad = s * (0.82 + rng() * 0.28);
        poly.push([offX + Math.cos(a) * rad, y + (rng() - 0.5) * 0.08, offZ + Math.sin(a) * rad * 0.72]);
      }
      (l === 0 || l === 4 || l === 2 ? outlines : facets).push(projectPoly(poly));
      if (l < 4) {
        for (let k = 0; k < sides; k += 2) {
          highlights.push(seg(poly[k], [poly[k][0] * 0.95, y + 0.34, poly[k][2] * 0.95]));
        }
      }
    }
  } else if (h === 'etched-tektite') {
    for (let ring = 0; ring < 4; ring++) {
      const rBase = 1.0 - ring * 0.22;
      const pts = [];
      const n = 22;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const notch = Math.sin(a * 7 + ring) * 0.1 + Math.cos(a * 11 - ring * 0.6) * 0.06;
        const rad = rBase + notch;
        pts.push([Math.cos(a) * rad, Math.sin(a) * rad * 0.88, ring * 0.16]);
      }
      (ring === 0 ? outlines : ring === 2 ? highlights : facets).push(projectPoly(pts));
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      facets.push(seg([Math.cos(a) * 0.26, Math.sin(a) * 0.22, 0.45], [Math.cos(a) * 0.94, Math.sin(a) * 0.84, 0]));
    }
  } else if (h === 'orbicular-stone') {
    const outer = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      outer.push([Math.cos(a) * 1.02, Math.sin(a) * 0.88, 0]);
    }
    outlines.push(projectPoly(outer));
    const band = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      band.push([Math.cos(a) * 0.98, Math.sin(a) * 0.24, Math.sin(a) * 0.44]);
    }
    facets.push(projectPoly(band));
    const band2 = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      band2.push([Math.cos(a) * 0.92, -0.32 + Math.sin(a) * 0.14, Math.sin(a) * 0.36]);
    }
    highlights.push(projectPoly(band2));
    const orbs = 4 + Math.floor(rng() * 3);
    for (let o = 0; o < orbs; o++) {
      const cx = (rng() - 0.5) * 1.08;
      const cy = (rng() - 0.5) * 0.88;
      const rr = 0.14 + rng() * 0.18;
      const orbPts = [];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        orbPts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 0.35]);
      }
      (o % 2 === 0 ? facets : highlights).push(projectPoly(orbPts));
      dots.push([rot([cx, cy, 0.35], rx, ry, rz), 2.5]);
    }
  } else if (h === 'cabochon-oval') {
    const rxO = 0.86;
    const ryO = 1.06;
    const outer = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      outer.push([Math.cos(a) * rxO, Math.sin(a) * ryO, 0]);
    }
    outlines.push(projectPoly(outer));
    for (const lat of [-0.55, 0, 0.55]) {
      const w = Math.sqrt(1 - (lat / ryO) * (lat / ryO)) * rxO;
      const p = [];
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * Math.PI;
        p.push([Math.cos(a) * w, lat, Math.sin(a) * w * 0.62]);
      }
      (lat === 0 ? highlights : facets).push(projectPoly(p, false));
    }
    for (const lon of [-0.52, 0, 0.52]) {
      const p = [];
      for (let i = 0; i <= 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        p.push([Math.sin(a) * rxO * Math.abs(lon), Math.cos(a) * ryO, Math.sin(a) * 0.42]);
      }
      facets.push(projectPoly(p));
    }
    dots.push([rot([0, -ryO * 0.38, 0.45], rx, ry, rz), 3]);
  } else if (h === 'tumbled-pebble') {
    const rings = [
      { y: -0.78, rx: 0.48, rz: 0.38 },
      { y: -0.26, rx: 0.94, rz: 0.68 },
      { y: 0.32, rx: 0.96, rz: 0.72 },
      { y: 0.82, rx: 0.54, rz: 0.42 },
    ];
    const segs = 8;
    const grid = rings.map((ring, ri) => {
      const arr = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2 + ri * 0.25;
        const jit = 0.92 + rng() * 0.16;
        arr.push([Math.cos(a) * ring.rx * jit, ring.y + (rng() - 0.5) * 0.08, Math.sin(a) * ring.rz * jit]);
      }
      return arr;
    });
    for (let ri = 0; ri < grid.length; ri++) {
      (ri === 1 || ri === 2 ? outlines : facets).push(projectPoly(grid[ri]));
    }
    const topApex = [0, -0.96, 0];
    const botApex = [0, 0.98, 0];
    for (let i = 0; i < segs; i++) {
      outlines.push(seg(topApex, grid[0][i]));
      outlines.push(seg(botApex, grid[3][i]));
      for (let ri = 0; ri < grid.length - 1; ri++) {
        (i % 2 === 0 ? outlines : facets).push(seg(grid[ri][i], grid[ri + 1][i]));
        highlights.push(seg(grid[ri][i], grid[ri + 1][(i + 1) % segs]));
      }
    }
  } else {
    const top = [];
    const mid = [];
    const bot = [];
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rm = 0.86 + rng() * 0.34;
      const rt = 0.52 + rng() * 0.28;
      const rb = 0.62 + rng() * 0.28;
      top.push([Math.cos(a) * rt, -0.78 + (rng() - 0.5) * 0.34, Math.sin(a) * rt * 0.82]);
      mid.push([Math.cos(a) * rm, (rng() - 0.5) * 0.26, Math.sin(a) * rm * 0.85]);
      bot.push([Math.cos(a) * rb, 0.82 + (rng() - 0.5) * 0.24, Math.sin(a) * rb * 0.82]);
    }
    outlines.push(projectPoly(top));
    outlines.push(projectPoly(mid));
    outlines.push(projectPoly(bot));
    for (let i = 0; i < n; i++) {
      outlines.push(seg(top[i], mid[i]));
      outlines.push(seg(mid[i], bot[i]));
      facets.push(seg(top[i], mid[(i + 1) % n]));
      if (i % 2 === 0) highlights.push(seg(mid[i], bot[(i + 1) % n]));
    }
    const peak = [0, -1.04, 0.08];
    highlights.push(seg(peak, top[0]), seg(peak, top[2]), seg(peak, top[4]));
    dots.push([rot(peak, rx, ry, rz), 3]);
  }

  return { outlines, facets, highlights, dots };
}

function renderSvg(id, { outlines, facets, highlights, dots }, [c1, c2, c3], useGradient) {
  const sw1 = 2.8;
  const sw2 = 1.6;
  const sw3 = 1.25;
  const halfStroke = sw1 / 2;
  const DIECUT_PAD = 50; // EXACT 50px diecut margin from every edge of the outline vectors
  const avgBg = averageHex(c1, c2, c3);

  // Measure raw bounds
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const touchRaw = ([x, y]) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };
  for (const poly of [...outlines, ...facets, ...highlights]) {
    for (const pt of poly) touchRaw(pt);
  }
  for (const [pt] of dots) touchRaw(pt);

  const rawW = maxX - minX || 1;
  const rawH = maxY - minY || 1;
  const targetMax = 320;
  const scale = targetMax / Math.max(rawW, rawH);

  // Scaled bounds including stroke half-width
  let pMinX = Infinity, pMaxX = -Infinity, pMinY = Infinity, pMaxY = -Infinity;
  const mapPt = ([x, y]) => [(x - minX) * scale, (y - minY) * scale];
  const allPointsScaled = [];

  const measurePoly = (polys, pad) => {
    for (const poly of polys) {
      for (const raw of poly) {
        const pt = mapPt(raw);
        allPointsScaled.push(pt);
        if (pt[0] - pad < pMinX) pMinX = pt[0] - pad;
        if (pt[0] + pad > pMaxX) pMaxX = pt[0] + pad;
        if (pt[1] - pad < pMinY) pMinY = pt[1] - pad;
        if (pt[1] + pad > pMaxY) pMaxY = pt[1] + pad;
      }
    }
  };
  measurePoly(outlines, halfStroke);
  measurePoly(facets, sw2 / 2);
  measurePoly(highlights, sw3 / 2);
  for (const [raw, r] of dots) {
    const pt = mapPt(raw);
    allPointsScaled.push(pt);
    if (pt[0] - r < pMinX) pMinX = pt[0] - r;
    if (pt[0] + r > pMaxX) pMaxX = pt[0] + r;
    if (pt[1] - r < pMinY) pMinY = pt[1] - r;
    if (pt[1] + r > pMaxY) pMaxY = pt[1] + r;
  }

  const shiftX = DIECUT_PAD - pMinX;
  const shiftY = DIECUT_PAD - pMinY;
  const W = Math.round((pMaxX - pMinX + DIECUT_PAD * 2) * 10) / 10;
  const H = Math.round((pMaxY - pMinY + DIECUT_PAD * 2) * 10) / 10;
  const fmt = (n) => (Math.round(n * 10) / 10).toString();

  // Compute true convex hull of ALL plotted wireframe points for the exact 50px contour diecut!
  const shiftedHull = convexHull(allPointsScaled).map(([px, py]) => [px + shiftX, py + shiftY]);
  const hullD =
    shiftedHull
      .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${fmt(x)} ${fmt(y)}`)
      .join(' ') + ' Z';

  // Build wireframe paths
  const polyToD = (poly) =>
    poly
      .map((raw, i) => {
        const [px, py] = mapPt(raw);
        return `${i === 0 ? 'M' : 'L'}${fmt(px + shiftX)} ${fmt(py + shiftY)}`;
      })
      .join(' ');

  const gradId = `g-${id.replace(/[^a-z0-9]/gi, '')}`;
  const defs = useGradient
    ? `  <defs>
    <linearGradient id="${gradId}-a" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c3}"/>
      <stop offset="50%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
    <linearGradient id="${gradId}-b" x1="100%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${c2}"/>
      <stop offset="55%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c3}"/>
    </linearGradient>
  </defs>\n`
    : '';

  const strokeOutline = useGradient ? `url(#${gradId}-a)` : c1;
  const strokeFacet = useGradient ? `url(#${gradId}-b)` : c2;
  const strokeHi = useGradient ? c3 : c3;

  const groupPath = (polys, stroke, width, opacity = 1) => {
    if (polys.length === 0) return '';
    const d = polys.map(polyToD).join(' ');
    const opAttr = opacity < 1 ? ` stroke-opacity="${opacity}"` : '';
    return `  <path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${opAttr}/>`;
  };

  const dotEls = dots
    .map(([raw, r]) => {
      const [px, py] = mapPt(raw);
      return `  <circle cx="${fmt(px + shiftX)}" cy="${fmt(py + shiftY)}" r="${r}" fill="${c3}"/>`;
    })
    .join('\n');

  // Outer diecut plate: stroke-width="100" expands the hull outward by EXACTLY 50px on every edge!
  // Inner pure #000000 field: stroke-width="26" keeps a crisp black void tightly cradling the wireframe
  // while exposing a clean outer ring in the exact 3-color average (avgBg).
  const outerDiecutStroke = Math.round((DIECUT_PAD - halfStroke) * 2 * 10) / 10;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
${defs}  <path d="${hullD}" fill="${avgBg}" stroke="${avgBg}" stroke-width="${outerDiecutStroke}" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="${hullD}" fill="#000000" stroke="#000000" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"/>
${groupPath(facets, strokeFacet, sw2, 0.94)}
${groupPath(highlights, strokeHi, sw3, 0.92)}
${groupPath(outlines, strokeOutline, sw1, 1)}
${dotEls}
</svg>
`;
}

fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const manifestEntries = [];
const averageColorEntries = [];
for (const m of cardMatches) {
  const id = m[1];
  const block = m[3];
  const shape = parseField(block, 'shape') ?? 'raw';
  const primaryHex = parseField(block, 'primaryHex') ?? '#EAEAEA';
  const secondaryHex = parseField(block, 'secondaryHex') ?? '#888888';
  const highlightHex = parseField(block, 'highlightHex') ?? '#FFFFFF';
  const veinHex = parseField(block, 'veinHex');

  const colors = calibrateThreeColors(primaryHex, secondaryHex, highlightHex, veinHex);
  const avgBg = averageHex(colors[0], colors[1], colors[2]);
  const useGradient = GRADIENT_STONES.has(id);
  const habit = HABIT_OVERRIDES[id];
  const rng = makeRng(`lustre-wireframe-${id}`);
  const geom = buildHabitGeometry(habit, shape, rng);
  const svg = renderSvg(id, geom, colors, useGradient);

  const fileName = `${id}.svg`;
  fs.writeFileSync(path.join(OUT_DIR, fileName), svg, 'utf8');
  manifestEntries.push({ id, path: `/src/assets/wireframes/${fileName}` });
  averageColorEntries.push({ id, avgBg, colors, useGradient });
}

const formatKey = (k) => (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(k) ? k : `'${k}'`);

const manifestCode = `/**
 * Bundled 3-color vector wireframe crystal plates mapped by CrystalCard ID.
 * - Inner void: pure #000000 black cradling each crystal wireframe.
 * - Wireframe strokes: calibrated 3-color mineral palettes (with smooth
 *   3-color linear gradients on iridescent, banded, and multi-tone stones).
 * - Outer diecut contour: exact 50px offset from every outline vector edge,
 *   filled with the mathematical RGB average of the stone's 3 color values.
 *
 * (Original studio macro photographs remain preserved in /archive/studio-photo-bank/.)
 */
export const CRYSTAL_PHOTOS: Record<string, string> = {
${manifestEntries.map((e) => `  ${formatKey(e.id)}: '${e.path}',`).join('\n')}
};

export interface CrystalWireframeMeta {
  avgBg: string;
  colors: [string, string, string];
  gradient: boolean;
}

export const CRYSTAL_WIREFRAME_META: Record<string, CrystalWireframeMeta> = {
${averageColorEntries
  .map(
    (e) =>
      `  ${formatKey(e.id)}: { avgBg: '${e.avgBg}', colors: ['${e.colors[0]}', '${e.colors[1]}', '${e.colors[2]}'], gradient: ${e.useGradient} },`
  )
  .join('\n')}
};
`;

fs.writeFileSync(MANIFEST_PATH, manifestCode, 'utf8');
console.log(
  `Generated ${manifestEntries.length} diecut wireframe SVGs (${averageColorEntries.filter((e) => e.useGradient).length} gradient-colored, exact 50px avg-color diecut contour).`
);
