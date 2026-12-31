import { CrystalCard, CrystalShape } from '../types';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Plane {
  nx: number;
  ny: number;
  nz: number;
  d: number;
}

interface Polyhedron {
  planes: Plane[];
  tint?: number;
  baseBias?: number;
}

type GeologyPattern =
  | 'clear-quartz'
  | 'smoky-quartz'
  | 'rose-quartz'
  | 'amethyst-geode'
  | 'citrine'
  | 'lapis-pyrite'
  | 'moonstone'
  | 'labradorite'
  | 'tigers-eye'
  | 'pietersite'
  | 'malachite'
  | 'rhodochrosite'
  | 'blue-lace-agate'
  | 'rainbow-fluorite'
  | 'turquoise-matrix'
  | 'howlite-vein'
  | 'rhodonite-vein'
  | 'sodalite-vein'
  | 'chrysocolla'
  | 'bloodstone'
  | 'leopardskin'
  | 'mahogany-obsidian'
  | 'sunstone-spangle'
  | 'aventurine-shimmer'
  | 'amber-resin'
  | 'moldavite-pitted'
  | 'lepidolite-mica'
  | 'selenite-silk'
  | 'striated-tourmaline'
  | 'striated-kyanite'
  | 'metallic-pyrite'
  | 'metallic-hematite'
  | 'obsidian-glass'
  | 'waxy-jasper'
  | 'translucent-calcite'
  | 'garnet-ruby'
  | 'azurite-cluster'
  | 'celestite-cluster'
  | 'apophyllite-cluster'
  | 'natrolite-cluster'
  | 'herkimer-diamond'
  | 'beryl-prism'
  | 'shungite-matte'
  | 'luminous-quartz';

interface MineralProfile {
  habit:
    | 'prism'
    | 'double-terminated'
    | 'cluster'
    | 'needle-cluster'
    | 'cube-cluster'
    | 'dodecahedron'
    | 'blade'
    | 'wand'
    | 'cabochon'
    | 'tumbled'
    | 'raw-chunk'
    | 'pitted-tektite';
  pattern: GeologyPattern;
  roughness: number; // 0.04 mirror glassy -> 0.45 satin/matte
  metallic: number; // 0 dielectric -> 0.92 metallic
  translucency: number; // 0 opaque -> 0.95 water-clear
  ior: number;
  striationStrength: number;
  internalVeils: number;
}

const spriteCache = new Map<string, string>();

// Deterministic seeded PRNG (Mulberry32)
function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0.7, 0.7, 0.75];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

// Fast 3D value noise for realistic mineral geology
function hash3(ix: number, iy: number, iz: number, seed: number): number {
  let n =
    Math.imul(ix, 374761393) +
    Math.imul(iy, 668265263) +
    Math.imul(iz, 2147483647) +
    Math.imul(seed, 1274126177);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise3(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const n000 = hash3(ix, iy, iz, seed);
  const n100 = hash3(ix + 1, iy, iz, seed);
  const n010 = hash3(ix, iy + 1, iz, seed);
  const n110 = hash3(ix + 1, iy + 1, iz, seed);
  const n001 = hash3(ix, iy, iz + 1, seed);
  const n101 = hash3(ix + 1, iy, iz + 1, seed);
  const n011 = hash3(ix, iy + 1, iz + 1, seed);
  const n111 = hash3(ix + 1, iy + 1, iz + 1, seed);

  const nx00 = n000 + (n100 - n000) * ux;
  const nx10 = n010 + (n110 - n010) * ux;
  const nx01 = n001 + (n101 - n001) * ux;
  const nx11 = n011 + (n111 - n011) * ux;

  const nxy0 = nx00 + (nx10 - nx00) * uy;
  const nxy1 = nx01 + (nx11 - nx01) * uy;
  return nxy0 + (nxy1 - nxy0) * uz;
}

function fbm3(x: number, y: number, z: number, seed: number, octaves = 3): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * noise3(x * freq, y * freq, z * freq, seed + i * 31);
    norm += amp;
    amp *= 0.5;
    freq *= 2.04;
  }
  return val / norm;
}

function norm3(x: number, y: number, z: number): Vec3 {
  const len = Math.hypot(x, y, z) || 1;
  return { x: x / len, y: y / len, z: z / len };
}

function rotatePoint(p: Vec3, rx: number, ry: number, rz: number): Vec3 {
  // X rotation
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y1 = p.y * cx - p.z * sx;
  const z1 = p.y * sx + p.z * cx;
  // Y rotation
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x2 = p.x * cy + z1 * sy;
  const z2 = -p.x * sy + z1 * cy;
  // Z rotation
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  return {
    x: x2 * cz - y1 * sz,
    y: x2 * sz + y1 * cz,
    z: z2,
  };
}

// Transform a convex polyhedron's planes by scale, rotation, and translation
function buildTransformedPolyhedron(
  localPlanes: Plane[],
  scale: Vec3,
  rot: Vec3,
  offset: Vec3,
  tint = 0,
  baseBias = 0
): Polyhedron {
  const planes: Plane[] = localPlanes.map((pl) => {
    // Inverse-transpose scaling for normal
    const sn = norm3(pl.nx / scale.x, pl.ny / scale.y, pl.nz / scale.z);
    // Distance scales along the normal direction
    const scaledOriginDist =
      pl.d /
      Math.hypot(pl.nx / scale.x, pl.ny / scale.y, pl.nz / scale.z);
    const rn = rotatePoint(sn, rot.x, rot.y, rot.z);
    const d = scaledOriginDist + (rn.x * offset.x + rn.y * offset.y + rn.z * offset.z);
    return { nx: rn.x, ny: rn.y, nz: rn.z, d };
  });
  return { planes, tint, baseBias };
}

function makeHexPrismPlanes(
  radius: number,
  halfHeight: number,
  tipHeight: number,
  doubleTerminated: boolean,
  rand: () => number
): Plane[] {
  const planes: Plane[] = [];
  // 6 slightly irregular prism walls
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + (rand() - 0.5) * 0.08;
    const r = radius * (0.91 + rand() * 0.18);
    planes.push({
      nx: Math.cos(angle),
      ny: 0.03 * (rand() - 0.5),
      nz: Math.sin(angle),
      d: r,
    });
  }
  // 6 upper pyramidal termination faces (natural quartz rhombohedral asymmetry)
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + (rand() - 0.5) * 0.07;
    const slope = i % 2 === 0 ? 0.68 : 0.76;
    const n = norm3(Math.cos(angle) * slope, -(1 - slope * 0.42), Math.sin(angle) * slope);
    const tipDist = (halfHeight + tipHeight * (i % 2 === 0 ? 0.96 : 1.03)) * -n.y;
    planes.push({ nx: n.x, ny: n.y, nz: n.z, d: tipDist * 0.88 + radius * 0.34 });
  }
  // Base termination (flat/fractured or double-terminated)
  if (doubleTerminated) {
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3 + (rand() - 0.5) * 0.07;
      const slope = i % 2 === 0 ? 0.68 : 0.76;
      const n = norm3(Math.cos(angle) * slope, 1 - slope * 0.42, Math.sin(angle) * slope);
      planes.push({
        nx: n.x,
        ny: n.y,
        nz: n.z,
        d: (halfHeight + tipHeight * 0.95) * n.y * 0.88 + radius * 0.34,
      });
    }
  } else {
    planes.push({ nx: 0.08 * (rand() - 0.5), ny: 0.99, nz: 0.08 * (rand() - 0.5), d: halfHeight });
    // Two subtle bottom fracture bevels
    for (let i = 0; i < 2; i++) {
      const a = rand() * Math.PI * 2;
      const n = norm3(Math.cos(a) * 0.52, 0.82, Math.sin(a) * 0.52);
      planes.push({ nx: n.x, ny: n.y, nz: n.z, d: halfHeight * 0.94 + radius * 0.25 });
    }
  }
  return planes;
}

function makeCubePlanes(halfSize: number): Plane[] {
  return [
    { nx: 1, ny: 0, nz: 0, d: halfSize },
    { nx: -1, ny: 0, nz: 0, d: halfSize },
    { nx: 0, ny: 1, nz: 0, d: halfSize },
    { nx: 0, ny: -1, nz: 0, d: halfSize },
    { nx: 0, ny: 0, nz: 1, d: halfSize },
    { nx: 0, ny: 0, nz: -1, d: halfSize },
  ];
}

function makeDodecahedronPlanes(radius: number, rand: () => number): Plane[] {
  const s = 1 / Math.SQRT2;
  const dirs: [number, number, number][] = [
    [s, s, 0], [-s, s, 0], [s, -s, 0], [-s, -s, 0],
    [s, 0, s], [-s, 0, s], [s, 0, -s], [-s, 0, -s],
    [0, s, s], [0, -s, s], [0, s, -s], [0, -s, -s],
  ];
  return dirs.map(([x, y, z]) => {
    const n = norm3(x + (rand() - 0.5) * 0.08, y + (rand() - 0.5) * 0.08, z + (rand() - 0.5) * 0.08);
    return { nx: n.x, ny: n.y, nz: n.z, d: radius * (0.93 + rand() * 0.14) };
  });
}

function makeRawCleavagePlanes(radius: number, count: number, rand: () => number): Plane[] {
  const planes: Plane[] = [];
  // Golden-angle sphere distribution with natural cleavage jitter
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i + (rand() - 0.5) * 0.5;
    const n = norm3(
      Math.cos(theta) * r + (rand() - 0.5) * 0.18,
      y + (rand() - 0.5) * 0.18,
      Math.sin(theta) * r + (rand() - 0.5) * 0.18
    );
    const dist = radius * (0.76 + rand() * 0.32);
    planes.push({ nx: n.x, ny: n.y, nz: n.z, d: dist });
  }
  return planes;
}

function resolveMineralProfile(card: CrystalCard): MineralProfile {
  const id = card.id;
  const shape: CrystalShape = card.crystalVisual.shape;

  const byId: Record<string, MineralProfile> = {
    'black-tourmaline': {
      habit: 'blade',
      pattern: 'striated-tourmaline',
      roughness: 0.14,
      metallic: 0.18,
      translucency: 0.04,
      ior: 1.64,
      striationStrength: 0.52,
      internalVeils: 0.1,
    },
    'smoky-quartz': {
      habit: 'prism',
      pattern: 'smoky-quartz',
      roughness: 0.07,
      metallic: 0.02,
      translucency: 0.74,
      ior: 1.55,
      striationStrength: 0.14,
      internalVeils: 0.42,
    },
    hematite: {
      habit: 'tumbled',
      pattern: 'metallic-hematite',
      roughness: 0.11,
      metallic: 0.86,
      translucency: 0,
      ior: 2.9,
      striationStrength: 0.03,
      internalVeils: 0,
    },
    jet: {
      habit: 'cabochon',
      pattern: 'obsidian-glass',
      roughness: 0.19,
      metallic: 0.08,
      translucency: 0.02,
      ior: 1.66,
      striationStrength: 0.08,
      internalVeils: 0,
    },
    shungite: {
      habit: 'raw-chunk',
      pattern: 'shungite-matte',
      roughness: 0.24,
      metallic: 0.34,
      translucency: 0,
      ior: 1.9,
      striationStrength: 0.06,
      internalVeils: 0,
    },
    'red-jasper': {
      habit: 'tumbled',
      pattern: 'waxy-jasper',
      roughness: 0.2,
      metallic: 0,
      translucency: 0.06,
      ior: 1.54,
      striationStrength: 0.02,
      internalVeils: 0.1,
    },
    'black-obsidian': {
      habit: 'cabochon',
      pattern: 'obsidian-glass',
      roughness: 0.05,
      metallic: 0.06,
      translucency: 0.08,
      ior: 1.5,
      striationStrength: 0.02,
      internalVeils: 0.05,
    },
    garnet: {
      habit: 'dodecahedron',
      pattern: 'garnet-ruby',
      roughness: 0.08,
      metallic: 0.04,
      translucency: 0.56,
      ior: 1.78,
      striationStrength: 0.05,
      internalVeils: 0.28,
    },
    bloodstone: {
      habit: 'tumbled',
      pattern: 'bloodstone',
      roughness: 0.18,
      metallic: 0,
      translucency: 0.08,
      ior: 1.54,
      striationStrength: 0.02,
      internalVeils: 0.08,
    },
    'mahogany-obsidian': {
      habit: 'cabochon',
      pattern: 'mahogany-obsidian',
      roughness: 0.06,
      metallic: 0.05,
      translucency: 0.08,
      ior: 1.51,
      striationStrength: 0.02,
      internalVeils: 0.06,
    },
    carnelian: {
      habit: 'tumbled',
      pattern: 'translucent-calcite',
      roughness: 0.14,
      metallic: 0,
      translucency: 0.54,
      ior: 1.54,
      striationStrength: 0.02,
      internalVeils: 0.25,
    },
    moonstone: {
      habit: 'cabochon',
      pattern: 'moonstone',
      roughness: 0.09,
      metallic: 0.02,
      translucency: 0.62,
      ior: 1.53,
      striationStrength: 0.04,
      internalVeils: 0.32,
    },
    'orange-calcite': {
      habit: 'raw-chunk',
      pattern: 'translucent-calcite',
      roughness: 0.16,
      metallic: 0,
      translucency: 0.52,
      ior: 1.65,
      striationStrength: 0.08,
      internalVeils: 0.36,
    },
    sunstone: {
      habit: 'cabochon',
      pattern: 'sunstone-spangle',
      roughness: 0.1,
      metallic: 0.04,
      translucency: 0.45,
      ior: 1.54,
      striationStrength: 0.03,
      internalVeils: 0.22,
    },
    amber: {
      habit: 'tumbled',
      pattern: 'amber-resin',
      roughness: 0.09,
      metallic: 0,
      translucency: 0.84,
      ior: 1.54,
      striationStrength: 0.01,
      internalVeils: 0.35,
    },
    citrine: {
      habit: 'prism',
      pattern: 'citrine',
      roughness: 0.06,
      metallic: 0.01,
      translucency: 0.82,
      ior: 1.55,
      striationStrength: 0.12,
      internalVeils: 0.38,
    },
    'tigers-eye': {
      habit: 'cabochon',
      pattern: 'tigers-eye',
      roughness: 0.11,
      metallic: 0.08,
      translucency: 0.08,
      ior: 1.55,
      striationStrength: 0.28,
      internalVeils: 0.1,
    },
    pyrite: {
      habit: 'cube-cluster',
      pattern: 'metallic-pyrite',
      roughness: 0.12,
      metallic: 0.92,
      translucency: 0,
      ior: 2.5,
      striationStrength: 0.18,
      internalVeils: 0,
    },
    'yellow-jasper': {
      habit: 'tumbled',
      pattern: 'waxy-jasper',
      roughness: 0.2,
      metallic: 0,
      translucency: 0.06,
      ior: 1.54,
      striationStrength: 0.02,
      internalVeils: 0.08,
    },
    'golden-calcite': {
      habit: 'raw-chunk',
      pattern: 'translucent-calcite',
      roughness: 0.14,
      metallic: 0,
      translucency: 0.62,
      ior: 1.65,
      striationStrength: 0.08,
      internalVeils: 0.35,
    },
    'rose-quartz': {
      habit: 'raw-chunk',
      pattern: 'rose-quartz',
      roughness: 0.11,
      metallic: 0,
      translucency: 0.68,
      ior: 1.55,
      striationStrength: 0.06,
      internalVeils: 0.48,
    },
    'green-aventurine': {
      habit: 'tumbled',
      pattern: 'aventurine-shimmer',
      roughness: 0.15,
      metallic: 0.02,
      translucency: 0.34,
      ior: 1.55,
      striationStrength: 0.02,
      internalVeils: 0.22,
    },
    'nephrite-jade': {
      habit: 'cabochon',
      pattern: 'translucent-calcite',
      roughness: 0.16,
      metallic: 0,
      translucency: 0.32,
      ior: 1.62,
      striationStrength: 0.04,
      internalVeils: 0.24,
    },
    rhodonite: {
      habit: 'raw-chunk',
      pattern: 'rhodonite-vein',
      roughness: 0.18,
      metallic: 0,
      translucency: 0.1,
      ior: 1.73,
      striationStrength: 0.04,
      internalVeils: 0.12,
    },
    malachite: {
      habit: 'cabochon',
      pattern: 'malachite',
      roughness: 0.13,
      metallic: 0.02,
      translucency: 0.04,
      ior: 1.85,
      striationStrength: 0.05,
      internalVeils: 0.06,
    },
    kunzite: {
      habit: 'blade',
      pattern: 'striated-kyanite',
      roughness: 0.08,
      metallic: 0,
      translucency: 0.78,
      ior: 1.66,
      striationStrength: 0.34,
      internalVeils: 0.32,
    },
    rhodochrosite: {
      habit: 'cabochon',
      pattern: 'rhodochrosite',
      roughness: 0.13,
      metallic: 0,
      translucency: 0.26,
      ior: 1.7,
      striationStrength: 0.04,
      internalVeils: 0.15,
    },
    morganite: {
      habit: 'prism',
      pattern: 'beryl-prism',
      roughness: 0.06,
      metallic: 0,
      translucency: 0.84,
      ior: 1.58,
      striationStrength: 0.1,
      internalVeils: 0.3,
    },
    'pink-tourmaline': {
      habit: 'blade',
      pattern: 'striated-tourmaline',
      roughness: 0.09,
      metallic: 0.02,
      translucency: 0.62,
      ior: 1.64,
      striationStrength: 0.44,
      internalVeils: 0.26,
    },
    'green-calcite': {
      habit: 'raw-chunk',
      pattern: 'translucent-calcite',
      roughness: 0.16,
      metallic: 0,
      translucency: 0.56,
      ior: 1.65,
      striationStrength: 0.08,
      internalVeils: 0.34,
    },
    'blue-lace-agate': {
      habit: 'cabochon',
      pattern: 'blue-lace-agate',
      roughness: 0.12,
      metallic: 0,
      translucency: 0.44,
      ior: 1.54,
      striationStrength: 0.03,
      internalVeils: 0.2,
    },
    turquoise: {
      habit: 'tumbled',
      pattern: 'turquoise-matrix',
      roughness: 0.2,
      metallic: 0,
      translucency: 0.04,
      ior: 1.62,
      striationStrength: 0.02,
      internalVeils: 0.05,
    },
    aquamarine: {
      habit: 'prism',
      pattern: 'beryl-prism',
      roughness: 0.06,
      metallic: 0,
      translucency: 0.86,
      ior: 1.58,
      striationStrength: 0.12,
      internalVeils: 0.32,
    },
    chrysocolla: {
      habit: 'tumbled',
      pattern: 'chrysocolla',
      roughness: 0.22,
      metallic: 0,
      translucency: 0.08,
      ior: 1.5,
      striationStrength: 0.03,
      internalVeils: 0.08,
    },
    sodalite: {
      habit: 'tumbled',
      pattern: 'sodalite-vein',
      roughness: 0.14,
      metallic: 0,
      translucency: 0.12,
      ior: 1.48,
      striationStrength: 0.02,
      internalVeils: 0.1,
    },
    labradorite: {
      habit: 'cabochon',
      pattern: 'labradorite',
      roughness: 0.08,
      metallic: 0.12,
      translucency: 0.16,
      ior: 1.56,
      striationStrength: 0.06,
      internalVeils: 0.2,
    },
    pietersite: {
      habit: 'cabochon',
      pattern: 'pietersite',
      roughness: 0.1,
      metallic: 0.08,
      translucency: 0.1,
      ior: 1.55,
      striationStrength: 0.18,
      internalVeils: 0.12,
    },
    dumortierite: {
      habit: 'tumbled',
      pattern: 'waxy-jasper',
      roughness: 0.18,
      metallic: 0,
      translucency: 0.12,
      ior: 1.68,
      striationStrength: 0.05,
      internalVeils: 0.12,
    },
    'blue-fluorite': {
      habit: 'prism',
      pattern: 'beryl-prism',
      roughness: 0.06,
      metallic: 0,
      translucency: 0.84,
      ior: 1.44,
      striationStrength: 0.06,
      internalVeils: 0.32,
    },
    angelite: {
      habit: 'tumbled',
      pattern: 'translucent-calcite',
      roughness: 0.22,
      metallic: 0,
      translucency: 0.24,
      ior: 1.57,
      striationStrength: 0.02,
      internalVeils: 0.16,
    },
    'lapis-lazuli': {
      habit: 'tumbled',
      pattern: 'lapis-pyrite',
      roughness: 0.15,
      metallic: 0.04,
      translucency: 0.04,
      ior: 1.5,
      striationStrength: 0.02,
      internalVeils: 0.06,
    },
    amethyst: {
      habit: 'cluster',
      pattern: 'amethyst-geode',
      roughness: 0.07,
      metallic: 0.02,
      translucency: 0.76,
      ior: 1.55,
      striationStrength: 0.12,
      internalVeils: 0.42,
    },
    'rainbow-fluorite': {
      habit: 'prism',
      pattern: 'rainbow-fluorite',
      roughness: 0.06,
      metallic: 0,
      translucency: 0.82,
      ior: 1.44,
      striationStrength: 0.06,
      internalVeils: 0.34,
    },
    iolite: {
      habit: 'raw-chunk',
      pattern: 'beryl-prism',
      roughness: 0.09,
      metallic: 0.02,
      translucency: 0.68,
      ior: 1.55,
      striationStrength: 0.06,
      internalVeils: 0.28,
    },
    azurite: {
      habit: 'cluster',
      pattern: 'azurite-cluster',
      roughness: 0.12,
      metallic: 0.06,
      translucency: 0.2,
      ior: 1.75,
      striationStrength: 0.1,
      internalVeils: 0.16,
    },
    'clear-quartz': {
      habit: 'prism',
      pattern: 'clear-quartz',
      roughness: 0.05,
      metallic: 0.01,
      translucency: 0.92,
      ior: 1.55,
      striationStrength: 0.14,
      internalVeils: 0.48,
    },
    lepidolite: {
      habit: 'raw-chunk',
      pattern: 'lepidolite-mica',
      roughness: 0.18,
      metallic: 0.14,
      translucency: 0.16,
      ior: 1.56,
      striationStrength: 0.08,
      internalVeils: 0.14,
    },
    howlite: {
      habit: 'tumbled',
      pattern: 'howlite-vein',
      roughness: 0.17,
      metallic: 0,
      translucency: 0.1,
      ior: 1.59,
      striationStrength: 0.01,
      internalVeils: 0.06,
    },
    sugilite: {
      habit: 'cabochon',
      pattern: 'waxy-jasper',
      roughness: 0.14,
      metallic: 0,
      translucency: 0.18,
      ior: 1.61,
      striationStrength: 0.03,
      internalVeils: 0.14,
    },
    celestite: {
      habit: 'cluster',
      pattern: 'celestite-cluster',
      roughness: 0.07,
      metallic: 0.01,
      translucency: 0.78,
      ior: 1.62,
      striationStrength: 0.1,
      internalVeils: 0.36,
    },
    'blue-kyanite': {
      habit: 'blade',
      pattern: 'striated-kyanite',
      roughness: 0.1,
      metallic: 0.06,
      translucency: 0.48,
      ior: 1.72,
      striationStrength: 0.54,
      internalVeils: 0.24,
    },
    apophyllite: {
      habit: 'cluster',
      pattern: 'apophyllite-cluster',
      roughness: 0.05,
      metallic: 0.02,
      translucency: 0.9,
      ior: 1.54,
      striationStrength: 0.1,
      internalVeils: 0.42,
    },
    'white-calcite': {
      habit: 'raw-chunk',
      pattern: 'translucent-calcite',
      roughness: 0.14,
      metallic: 0,
      translucency: 0.68,
      ior: 1.65,
      striationStrength: 0.08,
      internalVeils: 0.38,
    },
    'leopardskin-jasper': {
      habit: 'tumbled',
      pattern: 'leopardskin',
      roughness: 0.18,
      metallic: 0,
      translucency: 0.04,
      ior: 1.54,
      striationStrength: 0.02,
      internalVeils: 0.06,
    },
    'orange-kyanite': {
      habit: 'blade',
      pattern: 'striated-kyanite',
      roughness: 0.11,
      metallic: 0.05,
      translucency: 0.45,
      ior: 1.72,
      striationStrength: 0.52,
      internalVeils: 0.22,
    },
    selenite: {
      habit: 'wand',
      pattern: 'selenite-silk',
      roughness: 0.13,
      metallic: 0.04,
      translucency: 0.64,
      ior: 1.52,
      striationStrength: 0.58,
      internalVeils: 0.3,
    },
    'herkimer-diamond': {
      habit: 'double-terminated',
      pattern: 'herkimer-diamond',
      roughness: 0.04,
      metallic: 0.02,
      translucency: 0.94,
      ior: 1.55,
      striationStrength: 0.04,
      internalVeils: 0.36,
    },
    danburite: {
      habit: 'prism',
      pattern: 'luminous-quartz',
      roughness: 0.05,
      metallic: 0.01,
      translucency: 0.88,
      ior: 1.63,
      striationStrength: 0.16,
      internalVeils: 0.34,
    },
    petalite: {
      habit: 'blade',
      pattern: 'luminous-quartz',
      roughness: 0.09,
      metallic: 0.01,
      translucency: 0.78,
      ior: 1.51,
      striationStrength: 0.22,
      internalVeils: 0.36,
    },
    phenacite: {
      habit: 'prism',
      pattern: 'luminous-quartz',
      roughness: 0.05,
      metallic: 0.02,
      translucency: 0.9,
      ior: 1.66,
      striationStrength: 0.08,
      internalVeils: 0.36,
    },
    tanzanite: {
      habit: 'prism',
      pattern: 'beryl-prism',
      roughness: 0.06,
      metallic: 0.02,
      translucency: 0.82,
      ior: 1.69,
      striationStrength: 0.2,
      internalVeils: 0.28,
    },
    scolecite: {
      habit: 'wand',
      pattern: 'selenite-silk',
      roughness: 0.14,
      metallic: 0.03,
      translucency: 0.6,
      ior: 1.52,
      striationStrength: 0.54,
      internalVeils: 0.26,
    },
    moldavite: {
      habit: 'pitted-tektite',
      pattern: 'moldavite-pitted',
      roughness: 0.14,
      metallic: 0.02,
      translucency: 0.72,
      ior: 1.49,
      striationStrength: 0.04,
      internalVeils: 0.25,
    },
    natrolite: {
      habit: 'needle-cluster',
      pattern: 'natrolite-cluster',
      roughness: 0.06,
      metallic: 0.02,
      translucency: 0.86,
      ior: 1.49,
      striationStrength: 0.22,
      internalVeils: 0.34,
    },
    azeztulite: {
      habit: 'raw-chunk',
      pattern: 'luminous-quartz',
      roughness: 0.1,
      metallic: 0.01,
      translucency: 0.76,
      ior: 1.55,
      striationStrength: 0.06,
      internalVeils: 0.44,
    },
  };

  if (byId[id]) return byId[id];

  // Fallback for custom user-created cards so they also render with identical photorealistic quality
  const fallbackByShape: Record<CrystalShape, MineralProfile> = {
    prism: {
      habit: 'prism',
      pattern: 'beryl-prism',
      roughness: 0.07,
      metallic: 0.01,
      translucency: 0.78,
      ior: 1.55,
      striationStrength: 0.12,
      internalVeils: 0.34,
    },
    cluster: {
      habit: 'cluster',
      pattern: 'amethyst-geode',
      roughness: 0.08,
      metallic: 0.02,
      translucency: 0.72,
      ior: 1.55,
      striationStrength: 0.12,
      internalVeils: 0.36,
    },
    blade: {
      habit: 'blade',
      pattern: 'striated-kyanite',
      roughness: 0.1,
      metallic: 0.04,
      translucency: 0.56,
      ior: 1.65,
      striationStrength: 0.45,
      internalVeils: 0.24,
    },
    cabochon: {
      habit: 'cabochon',
      pattern: 'translucent-calcite',
      roughness: 0.11,
      metallic: 0.01,
      translucency: 0.42,
      ior: 1.55,
      striationStrength: 0.03,
      internalVeils: 0.22,
    },
    tumbled: {
      habit: 'tumbled',
      pattern: 'waxy-jasper',
      roughness: 0.14,
      metallic: 0,
      translucency: 0.24,
      ior: 1.54,
      striationStrength: 0.02,
      internalVeils: 0.16,
    },
    raw: {
      habit: 'raw-chunk',
      pattern: 'translucent-calcite',
      roughness: 0.13,
      metallic: 0.01,
      translucency: 0.58,
      ior: 1.58,
      striationStrength: 0.07,
      internalVeils: 0.34,
    },
  };
  return fallbackByShape[shape];
}

// Build exact 3D mineral geometry (polyhedra list for faceted habits)
function buildSpecimenPolyhedra(profile: MineralProfile, seed: number): Polyhedron[] {
  const rand = mulberry32(seed);
  const yaw = (rand() - 0.5) * 0.55;
  const pitch = 0.14 + (rand() - 0.5) * 0.16;
  const roll = (rand() - 0.5) * 0.22;

  if (profile.habit === 'prism') {
    const main = buildTransformedPolyhedron(
      makeHexPrismPlanes(0.37, 0.58, 0.3, false, rand),
      { x: 1, y: 1, z: 1 },
      { x: pitch, y: yaw, z: roll * 0.8 },
      { x: 0.02, y: 0.03, z: 0 },
      0,
      0
    );
    // Natural twin side point for organic realism
    const sideDir = rand() > 0.5 ? 1 : -1;
    const twin = buildTransformedPolyhedron(
      makeHexPrismPlanes(0.2, 0.36, 0.19, false, rand),
      { x: 1, y: 1, z: 1 },
      { x: pitch + 0.15, y: yaw + 0.4, z: sideDir * 0.38 },
      { x: sideDir * 0.32, y: 0.26, z: 0.06 },
      -0.06,
      0.15
    );
    return [main, twin];
  }

  if (profile.habit === 'double-terminated') {
    const main = buildTransformedPolyhedron(
      makeHexPrismPlanes(0.46, 0.36, 0.34, true, rand),
      { x: 1.04, y: 1.02, z: 0.96 },
      { x: 0.26, y: 0.42 + yaw * 0.5, z: 0.42 },
      { x: 0, y: 0, z: 0 },
      0,
      0
    );
    return [main];
  }

  if (profile.habit === 'dodecahedron') {
    const main = buildTransformedPolyhedron(
      makeDodecahedronPlanes(0.68, rand),
      { x: 1.02, y: 0.96, z: 1 },
      { x: 0.3 + pitch * 0.5, y: 0.5 + yaw, z: roll },
      { x: 0, y: 0.02, z: 0 },
      0,
      0
    );
    return [main];
  }

  if (profile.habit === 'cube-cluster') {
    // Interlocking Pyrite brassy cubes
    const specs: { s: number; rot: Vec3; off: Vec3; tint: number }[] = [
      { s: 0.38, rot: { x: 0.36, y: 0.58, z: 0.18 }, off: { x: -0.08, y: 0.05, z: 0.08 }, tint: 0 },
      { s: 0.32, rot: { x: 0.62, y: -0.45, z: -0.22 }, off: { x: 0.28, y: 0.16, z: -0.05 }, tint: -0.08 },
      { s: 0.28, rot: { x: -0.25, y: 0.92, z: 0.34 }, off: { x: -0.26, y: -0.24, z: -0.04 }, tint: 0.07 },
      { s: 0.26, rot: { x: 0.48, y: 0.2, z: -0.5 }, off: { x: 0.18, y: -0.26, z: 0.12 }, tint: 0.05 },
      { s: 0.22, rot: { x: 0.12, y: -0.78, z: 0.42 }, off: { x: -0.34, y: 0.26, z: 0.12 }, tint: -0.1 },
    ];
    return specs.map((sp) =>
      buildTransformedPolyhedron(
        makeCubePlanes(sp.s),
        { x: 1, y: 1, z: 1 },
        sp.rot,
        sp.off,
        sp.tint,
        0
      )
    );
  }

  if (profile.habit === 'cluster') {
    const polys: Polyhedron[] = [];
    // Granular mineral matrix cushion at base
    polys.push(
      buildTransformedPolyhedron(
        makeRawCleavagePlanes(0.58, 16, rand),
        { x: 1.24, y: 0.46, z: 0.92 },
        { x: 0.18, y: yaw * 0.4, z: 0 },
        { x: 0, y: 0.48, z: -0.02 },
        -0.18,
        1
      )
    );
    const pointConfigs = [
      { r: 0.25, h: 0.48, t: 0.24, rz: -0.06, rx: 0.14, x: 0.02, y: -0.04, z: 0.1, tint: 0.06 },
      { r: 0.21, h: 0.42, t: 0.22, rz: -0.44, rx: 0.22, x: -0.34, y: 0.08, z: 0.02, tint: 0.0 },
      { r: 0.22, h: 0.4, t: 0.21, rz: 0.42, rx: 0.18, x: 0.34, y: 0.1, z: 0.04, tint: -0.04 },
      { r: 0.18, h: 0.36, t: 0.18, rz: -0.22, rx: -0.14, x: -0.18, y: -0.12, z: -0.14, tint: -0.08 },
      { r: 0.19, h: 0.38, t: 0.19, rz: 0.22, rx: -0.12, x: 0.2, y: -0.1, z: -0.12, tint: 0.02 },
      { r: 0.16, h: 0.3, t: 0.16, rz: -0.68, rx: 0.28, x: -0.46, y: 0.28, z: 0.14, tint: -0.02 },
      { r: 0.16, h: 0.28, t: 0.15, rz: 0.64, rx: 0.26, x: 0.46, y: 0.28, z: 0.14, tint: 0.04 },
    ];
    for (const c of pointConfigs) {
      polys.push(
        buildTransformedPolyhedron(
          makeHexPrismPlanes(c.r, c.h, c.t, false, rand),
          { x: 1, y: 1, z: 1 },
          { x: c.rx, y: yaw + (rand() - 0.5) * 0.6, z: c.rz },
          { x: c.x, y: c.y, z: c.z },
          c.tint,
          0
        )
      );
    }
    return polys;
  }

  if (profile.habit === 'needle-cluster') {
    // Radiating acicular zeolite needles (Natrolite)
    const polys: Polyhedron[] = [];
    polys.push(
      buildTransformedPolyhedron(
        makeRawCleavagePlanes(0.42, 14, rand),
        { x: 1.15, y: 0.45, z: 0.85 },
        { x: 0.2, y: 0.2, z: 0 },
        { x: 0, y: 0.52, z: 0 },
        -0.14,
        1
      )
    );
    const needles = [
      { rz: -0.58, rx: 0.12, x: -0.34, y: 0.06, len: 0.62, r: 0.09 },
      { rz: -0.34, rx: 0.2, x: -0.22, y: -0.02, len: 0.72, r: 0.1 },
      { rz: -0.14, rx: 0.08, x: -0.08, y: -0.08, len: 0.78, r: 0.105 },
      { rz: 0.05, rx: 0.18, x: 0.04, y: -0.06, len: 0.76, r: 0.1 },
      { rz: 0.26, rx: -0.08, x: 0.18, y: -0.02, len: 0.72, r: 0.095 },
      { rz: 0.48, rx: 0.16, x: 0.32, y: 0.08, len: 0.64, r: 0.09 },
      { rz: 0.68, rx: 0.24, x: 0.42, y: 0.2, z: 0.1, len: 0.5, r: 0.085 },
    ];
    for (const n of needles) {
      polys.push(
        buildTransformedPolyhedron(
          makeHexPrismPlanes(n.r, n.len * 0.7, 0.14, false, rand),
          { x: 1, y: 1, z: 1 },
          { x: n.rx, y: rand() * 1.2, z: n.rz },
          { x: n.x, y: n.y, z: (n as { z?: number }).z ?? (rand() - 0.5) * 0.16 },
          (rand() - 0.5) * 0.08,
          0
        )
      );
    }
    return polys;
  }

  if (profile.habit === 'blade' || profile.habit === 'wand') {
    const isWand = profile.habit === 'wand';
    const main = buildTransformedPolyhedron(
      makeHexPrismPlanes(isWand ? 0.27 : 0.24, isWand ? 0.74 : 0.72, isWand ? 0.09 : 0.16, false, rand),
      { x: isWand ? 1.06 : 1.18, y: 1, z: isWand ? 0.85 : 0.58 },
      { x: 0.12 + (rand() - 0.5) * 0.1, y: 0.28 + yaw * 0.5, z: isWand ? 0.24 : 0.16 },
      { x: 0.04, y: 0, z: 0.06 },
      0,
      0
    );
    const companion = buildTransformedPolyhedron(
      makeHexPrismPlanes(isWand ? 0.18 : 0.19, isWand ? 0.54 : 0.58, 0.12, false, rand),
      { x: 1.08, y: 1, z: 0.56 },
      { x: 0.18, y: 0.1 + yaw * 0.4, z: isWand ? 0.34 : -0.14 },
      { x: isWand ? -0.16 : -0.24, y: 0.14, z: -0.04 },
      -0.06,
      0
    );
    const splinter = buildTransformedPolyhedron(
      makeHexPrismPlanes(0.12, 0.44, 0.1, false, rand),
      { x: 1.0, y: 1, z: 0.52 },
      { x: 0.08, y: -0.2, z: isWand ? 0.16 : 0.3 },
      { x: 0.24, y: 0.18, z: -0.06 },
      0.05,
      0
    );
    return [main, companion, splinter];
  }

  // Raw cleavage chunk
  return [
    buildTransformedPolyhedron(
      makeRawCleavagePlanes(0.76, 20, rand),
      { x: 1.05, y: 0.96, z: 0.86 },
      { x: pitch, y: yaw, z: roll },
      { x: 0, y: 0.02, z: 0 },
      0,
      0
    ),
  ];
}

// Ray-convex polyhedron intersection (returns entry t, exit t, entry normal, edge proximity)
function intersectPolyhedron(
  ox: number,
  oy: number,
  oz: number,
  planes: Plane[]
): {
  tNear: number;
  tFar: number;
  nx: number;
  ny: number;
  nz: number;
  edgeFactor: number;
} | null {
  // Orthographic ray along +Z? Actually slight perspective ray from (0,0,4) toward (ox,oy,0)
  // Using orthographic view ray (0, 0, -1) from z = +3 toward z = -3 is crisp, artifact-free & super fast!
  let tNear = -1e9;
  let tFar = 1e9;
  let secondNear = -1e9;
  let hitNx = 0;
  let hitNy = 0;
  let hitNz = 1;

  for (let i = 0; i < planes.length; i++) {
    const p = planes[i];
    // Ray P(t) = (ox, oy, 3 - t), dot(N, P(t)) <= d
    // p.nx*ox + p.ny*oy + p.nz*(3 - t) <= p.d
    const num = p.d - (p.nx * ox + p.ny * oy + p.nz * 3);
    const den = -p.nz; // dot(N, dir) where dir = (0, 0, -1)

    if (Math.abs(den) < 1e-6) {
      if (num < 0) return null;
      continue;
    }

    const t = num / den;
    if (den < 0) {
      // Entering face (plane faces camera: p.nz > 0)
      if (t > tNear) {
        secondNear = tNear;
        tNear = t;
        hitNx = p.nx;
        hitNy = p.ny;
        hitNz = p.nz;
      } else if (t > secondNear) {
        secondNear = t;
      }
    } else {
      // Exiting face (p.nz < 0)
      if (t < tFar) {
        tFar = t;
      }
    }
    if (tNear > tFar) return null;
  }

  if (tNear > tFar || tFar < 0) return null;
  // Measure proximity to a facet ridge edge for crisp real crystal micro-bevel specular glints
  const ridgeDelta = Math.abs(tNear - secondNear);
  const edgeFactor = 1 - smoothstep(0.0, 0.045, ridgeDelta);
  return { tNear, tFar, nx: hitNx, ny: hitNy, nz: hitNz, edgeFactor };
}

// Smooth organic 3D rounded dome (Cabochon, Tumbled pebble, or Sculpted Pitted Tektite)
function intersectOrganicStone(
  px: number,
  py: number,
  habit: 'cabochon' | 'tumbled' | 'pitted-tektite',
  seed: number
): {
  hit: boolean;
  alpha: number;
  nx: number;
  ny: number;
  nz: number;
  pz: number;
  thickness: number;
  edgeFactor: number;
} {
  // Subtle organic shape harmonic perturbation so each stone has a natural silhouette
  const angle = Math.atan2(py, px);
  const s1 = (seed % 97) * 0.065;
  const s2 = ((seed >>> 6) % 89) * 0.071;

  let rx = habit === 'cabochon' ? 0.64 : habit === 'pitted-tektite' ? 0.62 : 0.72;
  let ry = habit === 'cabochon' ? 0.8 : habit === 'pitted-tektite' ? 0.74 : 0.64;

  const wobbleAmp = habit === 'cabochon' ? 0.025 : habit === 'pitted-tektite' ? 0.12 : 0.075;
  const wobble =
    1 +
    wobbleAmp * Math.sin(angle * 2 + s1) +
    wobbleAmp * 0.72 * Math.cos(angle * 3 - s2) +
    wobbleAmp * 0.42 * Math.sin(angle * 5 + s1 * 1.7);

  if (habit === 'pitted-tektite') {
    const pitEdge = (noise3(px * 4.5, py * 4.5, 0.4, seed) - 0.5) * 0.14;
    rx += pitEdge;
    ry += pitEdge;
  }

  const u = px / (rx * wobble);
  const v = py / (ry * wobble);
  const r2 = u * u + v * v;

  // Smooth anti-aliased edge
  const radial = Math.sqrt(r2);
  if (radial >= 1.02) {
    return { hit: false, alpha: 0, nx: 0, ny: 0, nz: 1, pz: 0, thickness: 0, edgeFactor: 0 };
  }
  const alpha = 1 - smoothstep(0.975, 1.015, radial);
  const clampedR2 = Math.min(r2, 0.996);

  // Realistic dome profile (cabochons have steeper rounded crown, tumbled stones softer pillow dome)
  const domeExp = habit === 'cabochon' ? 0.62 : 0.55;
  const pz = Math.pow(1 - clampedR2, domeExp) * (habit === 'cabochon' ? 0.68 : 0.58);

  // Analytic dome gradient -> smooth 3D normal
  let gx = (2 * domeExp * u) / (rx * wobble * Math.pow(1 - clampedR2, 1 - domeExp) + 0.05);
  let gy = (2 * domeExp * v) / (ry * wobble * Math.pow(1 - clampedR2, 1 - domeExp) + 0.05);

  if (habit === 'pitted-tektite') {
    // Deep natural Moldavite etched tektite pitting
    const eps = 0.02;
    const p0 = fbm3(px * 6.5, py * 6.5, pz * 4.0, seed + 19, 3);
    const pxD = fbm3((px + eps) * 6.5, py * 6.5, pz * 4.0, seed + 19, 3);
    const pyD = fbm3(px * 6.5, (py + eps) * 6.5, pz * 4.0, seed + 19, 3);
    gx += ((pxD - p0) / eps) * 0.46;
    gy += ((pyD - p0) / eps) * 0.46;
  } else {
    // Micro-organic polish curvature
    const eps = 0.03;
    const p0 = noise3(px * 3.1, py * 3.1, 1.2, seed + 7);
    const pxD = noise3((px + eps) * 3.1, py * 3.1, 1.2, seed + 7);
    const pyD = noise3(px * 3.1, (py + eps) * 3.1, 1.2, seed + 7);
    gx += ((pxD - p0) / eps) * 0.045;
    gy += ((pyD - p0) / eps) * 0.045;
  }

  const n = norm3(gx, gy, 1.35);
  return {
    hit: true,
    alpha,
    nx: n.x,
    ny: n.y,
    nz: n.z,
    pz,
    thickness: pz * 2.15,
    edgeFactor: smoothstep(0.75, 0.99, radial),
  };
}

// Professional 3-point macro studio light tent reflection sampler
function sampleStudioEnvironment(rx: number, ry: number, rz: number, roughness: number): [number, number, number] {
  // Primary upper-left diffused studio softbox
  const keyDot = clamp(rx * -0.46 + ry * -0.62 + rz * 0.64, 0, 1);
  const softboxPower = mix(28, 3.2, clamp(roughness * 2.1, 0, 1));
  const softbox = Math.pow(keyDot, softboxPower) * mix(1.45, 0.52, roughness);

  // Secondary crisp highlight edge of softbox for glossy vitreous stones
  const crispWindow =
    roughness < 0.16
      ? smoothstep(0.84 - roughness * 1.4, 0.96, keyDot) * (1.25 - roughness * 5.2)
      : 0;

  // Lower-right warm fill bounce card
  const fillDot = clamp(rx * 0.64 + ry * 0.48 + rz * 0.6, 0, 1);
  const fillCard = Math.pow(fillDot, mix(10, 2.5, roughness)) * 0.42;

  // Upper-right cool rim strip light
  const rimDot = clamp(rx * 0.68 + ry * -0.58 + rz * 0.44, 0, 1);
  const rimStrip = Math.pow(rimDot, mix(18, 4, roughness)) * 0.56;

  // Dark studio negative-fill contrast band (critical for photorealistic glass & metal depth!)
  const horizonBand = 1 - Math.abs(ry);
  const baseAmbient = 0.09 + 0.12 * clamp(-ry * 0.5 + 0.5, 0, 1) - 0.05 * horizonBand * (1 - roughness);

  const r = baseAmbient + softbox * 1.0 + crispWindow * 1.02 + fillCard * 1.05 + rimStrip * 0.92;
  const g = baseAmbient + softbox * 0.99 + crispWindow * 1.0 + fillCard * 0.98 + rimStrip * 0.96;
  const b = baseAmbient + softbox * 0.97 + crispWindow * 0.98 + fillCard * 0.9 + rimStrip * 1.06;
  return [r, g, b];
}

// Compute authentic mineral base albedo + optical modifiers at 3D point (x, y, z)
function evaluateMineralGeology(
  px: number,
  py: number,
  pz: number,
  nx: number,
  ny: number,
  nz: number,
  thickness: number,
  baseBias: number,
  profile: MineralProfile,
  cPrimary: [number, number, number],
  cSecondary: [number, number, number],
  cHighlight: [number, number, number],
  cVein: [number, number, number],
  seed: number
): {
  albedo: [number, number, number];
  extraGlow: [number, number, number];
  localMetallic: number;
  localRoughness: number;
  nPerturbX: number;
  nPerturbY: number;
} {
  let r = cPrimary[0];
  let g = cPrimary[1];
  let b = cPrimary[2];
  let gr = 0;
  let gg = 0;
  let gb = 0;
  let localMetallic = profile.metallic;
  let localRoughness = profile.roughness;
  let nPerturbX = 0;
  let nPerturbY = 0;

  const n1 = fbm3(px * 3.4, py * 3.4, pz * 3.4, seed + 11, 3);
  const n2 = fbm3(px * 8.2 + n1 * 1.5, py * 8.2 - n1 * 1.2, pz * 6.5, seed + 47, 3);

  // Subtle macro tonal variation across all stones (prevents plastic flatness)
  const tonal = (n1 - 0.5) * 0.22;
  r = mix(r, tonal > 0 ? cHighlight[0] : cSecondary[0], Math.abs(tonal));
  g = mix(g, tonal > 0 ? cHighlight[1] : cSecondary[1], Math.abs(tonal));
  b = mix(b, tonal > 0 ? cHighlight[2] : cSecondary[2], Math.abs(tonal));

  switch (profile.pattern) {
    case 'amethyst-geode': {
      // Deep royal violet tips grading cleanly down into milky-white quartz root
      const tipToRoot = smoothstep(-0.35, 0.52, py + (n1 - 0.5) * 0.22 + baseBias * 0.45);
      r = mix(cSecondary[0] * 0.92, mix(cPrimary[0], 0.92, tipToRoot * 0.72), tipToRoot);
      g = mix(cSecondary[1] * 0.85, mix(cPrimary[1], 0.9, tipToRoot * 0.72), tipToRoot);
      b = mix(cSecondary[2] * 1.05, mix(cPrimary[2], 0.94, tipToRoot * 0.72), tipToRoot);
      if (baseBias > 0.5) {
        // Granular pale geode matrix base
        r = mix(r, 0.76, 0.52);
        g = mix(g, 0.73, 0.52);
        b = mix(b, 0.78, 0.52);
        localRoughness = 0.42;
      }
      break;
    }

    case 'smoky-quartz': {
      // Rich translucent espresso tips fading to warm tea-honey base
      const grad = smoothstep(-0.6, 0.6, py + (n1 - 0.5) * 0.24);
      r = mix(cSecondary[0] * 0.78, cHighlight[0] * 0.86, grad);
      g = mix(cSecondary[1] * 0.76, cHighlight[1] * 0.84, grad);
      b = mix(cSecondary[2] * 0.74, cHighlight[2] * 0.82, grad);
      break;
    }

    case 'citrine': {
      // Warm luminous honey-gold prism fading slightly paler toward root
      const grad = smoothstep(-0.55, 0.65, py + (n1 - 0.5) * 0.2);
      r = mix(cPrimary[0] * 1.04, cHighlight[0], grad * 0.55);
      g = mix(cPrimary[1] * 0.95, cHighlight[1], grad * 0.55);
      b = mix(cSecondary[2] * 0.7, cHighlight[2] * 0.92, grad * 0.65);
      break;
    }

    case 'rose-quartz': {
      // Soft rose pink with natural milky internal quartz cloud veils
      const veil = smoothstep(0.54, 0.76, n2);
      r = mix(r, 0.99, veil * 0.44);
      g = mix(g, 0.94, veil * 0.44);
      b = mix(b, 0.96, veil * 0.44);
      break;
    }

    case 'clear-quartz':
    case 'herkimer-diamond':
    case 'apophyllite-cluster':
    case 'natrolite-cluster':
    case 'luminous-quartz': {
      // Crystal-clear water-glass core with subtle cloudy quartz root & delicate internal rainbow shimmer
      const milkyRoot = smoothstep(0.05, 0.62, py + (n1 - 0.5) * 0.25 + baseBias * 0.5);
      const veil = smoothstep(0.58, 0.8, n2);
      r = mix(r, 0.97, milkyRoot * 0.4 + veil * 0.3);
      g = mix(g, 0.98, milkyRoot * 0.4 + veil * 0.3);
      b = mix(b, 1.0, milkyRoot * 0.4 + veil * 0.3);
      // Subtle internal prismatic dispersion glint on thin internal fractures
      const disp = smoothstep(0.7, 0.86, n2) * (1 - milkyRoot * 0.7);
      gr += disp * 0.14 * (0.5 + 0.5 * Math.sin(px * 18 + py * 12));
      gg += disp * 0.12 * (0.5 + 0.5 * Math.sin(px * 18 + py * 12 + 2.1));
      gb += disp * 0.18 * (0.5 + 0.5 * Math.sin(px * 18 + py * 12 + 4.2));
      break;
    }

    case 'lapis-pyrite': {
      // Deep royal ultramarine lazurite + soft white calcite wisps + sparkling gold pyrite flecks
      const calcite = smoothstep(0.68, 0.83, n2);
      r = mix(r, 0.9, calcite * 0.52);
      g = mix(g, 0.91, calcite * 0.52);
      b = mix(b, 0.94, calcite * 0.52);
      const pyriteNoise = noise3(px * 26, py * 26, pz * 26, seed + 101);
      if (pyriteNoise > 0.875) {
        const glint = smoothstep(0.875, 0.95, pyriteNoise);
        r = mix(r, 0.92, glint);
        g = mix(g, 0.78, glint);
        b = mix(b, 0.34, glint);
        localMetallic = mix(localMetallic, 0.92, glint);
        localRoughness = mix(localRoughness, 0.08, glint);
      }
      break;
    }

    case 'moonstone': {
      // Pearlescent orthoclase feldspar with floating blue-white adularescent glow
      const adular = Math.pow(
        clamp(1 - Math.hypot((px + 0.1) * 1.45, (py + 0.12) * 1.35) + (n1 - 0.5) * 0.28, 0, 1),
        1.8
      );
      gr += adular * 0.24;
      gg += adular * 0.34;
      gb += adular * 0.52;
      break;
    }

    case 'labradorite': {
      // Dark blue-grey feldspar erupting with electric teal, cyan & gold labradorescence
      const flashMask = smoothstep(0.32, 0.72, n1 * 0.65 + (1 - Math.hypot(px * 1.2, (py - 0.06) * 1.15)) * 0.55);
      const angleShift = clamp(px * 0.9 + py * 0.6 + n2 * 0.65, 0, 1);
      // Peacock teal -> aqua -> warm gold flash
      const fr = mix(0.12, 0.92, smoothstep(0.55, 0.95, angleShift));
      const fg = mix(0.76, 0.84, angleShift);
      const fb = mix(0.86, 0.36, smoothstep(0.55, 0.95, angleShift));
      gr += flashMask * fr * 0.55;
      gg += flashMask * fg * 0.55;
      gb += flashMask * fb * 0.55;
      break;
    }

    case 'tigers-eye': {
      // Silky fibrous horizontal golden-ochre & espresso bands with bright chatoyant sheen
      const warp = (n1 - 0.5) * 0.22;
      const band = Math.sin((py * 13 + warp * 9) * Math.PI);
      const t = band * 0.5 + 0.5;
      r = mix(cSecondary[0], cPrimary[0], t);
      g = mix(cSecondary[1], cPrimary[1], t);
      b = mix(cSecondary[2], cPrimary[2], t);
      const silk = noise3(px * 4, py * 55, pz * 8, seed + 77);
      const chatoyancy = Math.pow(clamp(1 - Math.abs(py + 0.14 + warp * 0.5) * 2.2, 0, 1), 2.4);
      gr += chatoyancy * (0.42 + silk * 0.16);
      gg += chatoyancy * (0.31 + silk * 0.12);
      gb += chatoyancy * (0.1 + silk * 0.05);
      nPerturbY += (silk - 0.5) * 0.12;
      break;
    }

    case 'pietersite': {
      // Tempestuous brecciated storm-blue, bronze & chatoyant gold swirls
      const swirl = fbm3(px * 4.5 + n2 * 2.2, py * 4.5 - n1 * 2.0, pz * 4.0, seed + 61, 3);
      const goldBand = smoothstep(0.56, 0.78, swirl);
      r = mix(cSecondary[0], cHighlight[0], goldBand);
      g = mix(cSecondary[1], cHighlight[1], goldBand);
      b = mix(cSecondary[2], cHighlight[2], goldBand);
      const shimmer = smoothstep(0.64, 0.84, swirl) * clamp(nz, 0, 1);
      gr += shimmer * 0.26;
      gg += shimmer * 0.2;
      gb += shimmer * 0.08;
      break;
    }

    case 'malachite': {
      // Iconic concentric emerald-to-forest green botryoidal rings
      const d1 = Math.hypot(px + 0.26, py + 0.18) + n1 * 0.22;
      const d2 = Math.hypot(px - 0.3, py - 0.24) + n1 * 0.22;
      const rings = Math.sin(Math.min(d1, d2) * 28) * 0.5 + 0.5;
      const bandT = smoothstep(0.18, 0.82, rings);
      r = mix(cSecondary[0], cHighlight[0], bandT * 0.72);
      g = mix(cSecondary[1], cHighlight[1], bandT * 0.82);
      b = mix(cSecondary[2], cHighlight[2], bandT * 0.72);
      break;
    }

    case 'rhodochrosite': {
      // Raspberry-pink with creamy white-rose wavy stalactitic banding
      const wave = Math.sin((py * 11 + px * 5 + n1 * 4.4) * Math.PI) * 0.5 + 0.5;
      const creamBand = smoothstep(0.64, 0.86, wave);
      r = mix(cPrimary[0], cHighlight[0], creamBand * 0.88);
      g = mix(cPrimary[1], cHighlight[1], creamBand * 0.88);
      b = mix(cPrimary[2], cHighlight[2], creamBand * 0.88);
      break;
    }

    case 'blue-lace-agate': {
      // Translucent pale sky-blue with delicate white & periwinkle lace waves
      const wave = Math.sin((py * 12 + px * 2.5 + n1 * 3.8) * Math.PI) * 0.5 + 0.5;
      const fine = Math.sin((py * 26 + n2 * 4.5) * Math.PI) * 0.5 + 0.5;
      const lace = smoothstep(0.58, 0.88, wave * 0.7 + fine * 0.3);
      r = mix(cPrimary[0], 0.96, lace * 0.78);
      g = mix(cPrimary[1], 0.98, lace * 0.78);
      b = mix(cPrimary[2], 1.0, lace * 0.78);
      break;
    }

    case 'rainbow-fluorite': {
      // Distinct translucent horizontal color bands: amethyst violet -> aqua teal -> soft seafoam
      const zBand = py + (n1 - 0.5) * 0.14;
      if (zBand < -0.1) {
        const t = smoothstep(-0.55, -0.1, zBand);
        r = mix(0.46, 0.3, t);
        g = mix(0.28, 0.52, t);
        b = mix(0.72, 0.68, t);
      } else {
        const t = smoothstep(-0.1, 0.52, zBand);
        r = mix(0.3, 0.42, t);
        g = mix(0.52, 0.76, t);
        b = mix(0.68, 0.66, t);
      }
      break;
    }

    case 'turquoise-matrix':
    case 'howlite-vein':
    case 'rhodonite-vein':
    case 'sodalite-vein': {
      // Sharp natural spiderweb mineral veins (ridge noise: 1 - |2*fbm - 1|)
      const ridge = 1 - Math.abs(n2 * 2 - 1);
      const threshold = profile.pattern === 'howlite-vein' ? 0.86 : 0.82;
      const veinMask = smoothstep(threshold, 0.96, ridge);
      const strength = profile.pattern === 'sodalite-vein' ? 0.78 : 0.88;
      r = mix(r, cVein[0], veinMask * strength);
      g = mix(g, cVein[1], veinMask * strength);
      b = mix(b, cVein[2], veinMask * strength);
      if (profile.pattern === 'turquoise-matrix' || profile.pattern === 'rhodonite-vein') {
        localRoughness = mix(localRoughness, 0.38, veinMask);
      }
      break;
    }

    case 'chrysocolla': {
      // Turquoise-cyan swirled with deep malachite-green copper patches
      const patch = smoothstep(0.44, 0.72, n1 * 0.6 + n2 * 0.4);
      r = mix(cPrimary[0], cVein[0], patch * 0.76);
      g = mix(cPrimary[1], cVein[1], patch * 0.76);
      b = mix(cPrimary[2], cVein[2], patch * 0.76);
      break;
    }

    case 'bloodstone': {
      // Deep mossy-green heliotrope dotted with crimson red jasper spots
      const spots = noise3(px * 13, py * 13, pz * 13, seed + 88);
      const redMask = smoothstep(0.77, 0.87, spots);
      r = mix(r, cVein[0], redMask * 0.92);
      g = mix(g, cVein[1], redMask * 0.92);
      b = mix(b, cVein[2], redMask * 0.92);
      break;
    }

    case 'leopardskin': {
      // Orbicular jasper spots with dark rim & warm ochre core
      const cell = noise3(px * 9.5, py * 9.5, pz * 9.5, seed + 53);
      const darkRing = smoothstep(0.66, 0.74, cell) * (1 - smoothstep(0.78, 0.86, cell));
      const paleCore = smoothstep(0.77, 0.86, cell);
      r = mix(r, cVein[0], darkRing * 0.88);
      g = mix(g, cVein[1], darkRing * 0.88);
      b = mix(b, cVein[2], darkRing * 0.88);
      r = mix(r, cHighlight[0], paleCore * 0.65);
      g = mix(g, cHighlight[1], paleCore * 0.65);
      b = mix(b, cHighlight[2], paleCore * 0.65);
      break;
    }

    case 'mahogany-obsidian': {
      // Rich mahogany-terracotta volcanic streaks suspended in glossy black obsidian
      const swirl = smoothstep(0.42, 0.64, n1 * 0.7 + n2 * 0.3);
      r = mix(0.08, cPrimary[0], swirl);
      g = mix(0.06, cPrimary[1], swirl);
      b = mix(0.07, cPrimary[2], swirl);
      break;
    }

    case 'sunstone-spangle':
    case 'aventurine-shimmer':
    case 'lepidolite-mica': {
      // Internal tiny crystalline mica/copper platelets catching bright micro-glints
      const spangle = noise3(px * 32, py * 32, pz * 32, seed + 131);
      if (spangle > 0.855) {
        const spark = smoothstep(0.855, 0.95, spangle);
        const sCol =
          profile.pattern === 'sunstone-spangle'
            ? [1.0, 0.76, 0.38]
            : profile.pattern === 'lepidolite-mica'
              ? [0.96, 0.9, 1.0]
              : [0.82, 0.98, 0.88];
        gr += spark * sCol[0] * 0.55;
        gg += spark * sCol[1] * 0.55;
        gb += spark * sCol[2] * 0.55;
      }
      break;
    }

    case 'amber-resin': {
      // Glowing warm honey-cognac resin with rich golden subsurface core
      const glow = smoothstep(0.15, 0.95, 1 - thickness * 0.45);
      r = mix(cSecondary[0], cHighlight[0], glow * 0.78);
      g = mix(cSecondary[1], cHighlight[1], glow * 0.72);
      b = mix(cSecondary[2], cHighlight[2] * 0.55, glow * 0.5);
      // Tiny organic amber flecks
      const fleck = noise3(px * 22, py * 22, pz * 22, seed + 141);
      if (fleck > 0.9) {
        r *= 0.45;
        g *= 0.38;
        b *= 0.25;
      }
      break;
    }

    case 'moldavite-pitted': {
      // Deep olive-forest tektite glowing rich chartreuse-emerald along thin edges
      const edgeGlow = smoothstep(0.25, 1.0, 1 - thickness * 0.55);
      r = mix(cSecondary[0], cHighlight[0] * 0.92, edgeGlow * 0.75);
      g = mix(cSecondary[1], cHighlight[1] * 1.02, edgeGlow * 0.85);
      b = mix(cSecondary[2], cHighlight[2] * 0.72, edgeGlow * 0.62);
      break;
    }

    case 'selenite-silk':
    case 'striated-tourmaline':
    case 'striated-kyanite': {
      // Crisp longitudinal mineral growth striations perturbing the 3D normal
      const axis = px * 0.94 + py * 0.22;
      const groove =
        Math.sin(axis * 85 + n1 * 3.5) * 0.5 +
        Math.sin(axis * 170 + n2 * 2.5) * 0.3 +
        (noise3(axis * 45, py * 4, pz * 8, seed + 93) - 0.5) * 0.6;
      nPerturbX += groove * profile.striationStrength * 0.45;
      if (profile.pattern === 'selenite-silk') {
        // Silky satin-spar perpendicular specular sheen across fibers
        const silkSheen = Math.pow(clamp(1 - Math.abs(py + 0.1) * 1.6, 0, 1), 2.1);
        gr += silkSheen * 0.22;
        gg += silkSheen * 0.23;
        gb += silkSheen * 0.26;
      } else if (profile.pattern === 'striated-kyanite') {
        const bladeBand = smoothstep(0.35, 0.78, Math.sin(axis * 24 + n1 * 2) * 0.5 + 0.5);
        r = mix(cSecondary[0], cHighlight[0], bladeBand * 0.48);
        g = mix(cSecondary[1], cHighlight[1], bladeBand * 0.48);
        b = mix(cSecondary[2], cHighlight[2], bladeBand * 0.48);
      }
      break;
    }

    case 'azurite-cluster': {
      // Velvety midnight-cobalt crystal tips with trace emerald malachite near base
      const malachiteTrace = smoothstep(0.28, 0.68, py + (n1 - 0.5) * 0.25 + baseBias * 0.45);
      r = mix(r, cVein[0], malachiteTrace * 0.55);
      g = mix(g, cVein[1], malachiteTrace * 0.55);
      b = mix(b, cVein[2], malachiteTrace * 0.55);
      break;
    }

    case 'celestite-cluster': {
      // Translucent pale sky-blue crystal tips emerging from pale limestone-grey matrix
      if (baseBias > 0.5) {
        r = 0.74;
        g = 0.76;
        b = 0.78;
        localRoughness = 0.44;
      }
      break;
    }

    case 'garnet-ruby': {
      // Deep wine-almadine core lighting up into glowing ruby-crimson at thin facets
      const ruby = smoothstep(0.2, 0.9, 1 - thickness * 0.62);
      gr += ruby * 0.34;
      gg += ruby * 0.04;
      gb += ruby * 0.08;
      break;
    }

    case 'metallic-pyrite': {
      // Fine pyrite cubic face striations
      const stria = Math.sin((px * 90 + py * 20) * 0.8) * 0.5;
      nPerturbX += stria * 0.07;
      break;
    }

    default:
      break;
  }

  return {
    albedo: [clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1)],
    extraGlow: [gr, gg, gb],
    localMetallic,
    localRoughness,
    nPerturbX,
    nPerturbY,
  };
}

/**
 * Generates a homogenized macro studio "stone resting on a matte warm neutral travertine table"
 * photograph data URL for any CrystalCard without a static photograph, matching the exact
 * shallow depth-of-field tabletop lighting and framing of the bundled studio stone photographs.
 */
export function renderPhotorealisticCrystal(card: CrystalCard, size = 320): string {
  const key = [
    'table-v2',
    card.id,
    size,
    card.crystalVisual.shape,
    card.crystalVisual.primaryHex,
    card.crystalVisual.secondaryHex,
    card.crystalVisual.highlightHex,
    card.crystalVisual.veinHex ?? '',
  ].join('|');

  const cached = spriteCache.get(key);
  if (cached) return cached;

  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  const seed = hashString(card.id + ':' + card.stoneName);
  const profile = resolveMineralProfile(card);
  const isOrganic =
    profile.habit === 'cabochon' ||
    profile.habit === 'tumbled' ||
    profile.habit === 'pitted-tektite';

  const polyhedra = isOrganic ? [] : buildSpecimenPolyhedra(profile, seed);

  const cPrimary = hexToRgb(card.crystalVisual.primaryHex);
  const cSecondary = hexToRgb(card.crystalVisual.secondaryHex);
  const cHighlight = hexToRgb(card.crystalVisual.highlightHex);
  const cVein = hexToRgb(card.crystalVisual.veinHex ?? card.crystalVisual.secondaryHex);

  // Consistent studio 3-point macro window light rig
  const keyLight = norm3(-0.52, -0.58, 0.62);
  const fillLight = norm3(0.62, 0.42, 0.66);
  const rimLight = norm3(0.55, -0.52, -0.35);

  const invHalf = 2 / size;
  // Slightly wider studio macro framing so the travertine tabletop & bokeh background breathe naturally
  const zoom = 1.46;
  // Rest the stone slightly lower-center on the tabletop just like the studio photographs
  const stoneOffsetY = -0.14;

  // Compute approximate resting base Y and shadow width per crystal habit
  const baseShadowY =
    profile.habit === 'prism' || profile.habit === 'blade' || profile.habit === 'wand'
      ? 0.66
      : profile.habit === 'cluster' || profile.habit === 'needle-cluster'
        ? 0.6
        : profile.habit === 'cabochon'
          ? 0.68
          : 0.58;
  const shadowRx =
    profile.habit === 'prism' || profile.habit === 'blade' || profile.habit === 'wand'
      ? 0.54
      : profile.habit === 'cluster' || profile.habit === 'needle-cluster'
        ? 0.82
        : 0.72;

  // Subtle backdrop warmth harmonized gently with the travertine stone tabletop
  const warmBgWallR = 0.73 + (cHighlight[0] - 0.85) * 0.04;
  const warmBgWallG = 0.69 + (cHighlight[1] - 0.85) * 0.04;
  const warmBgWallB = 0.65 + (cHighlight[2] - 0.85) * 0.04;

  const tone = (v: number) => {
    const xVal = Math.max(0, v);
    return xVal / (1 + xVal * 0.3);
  };

  for (let y = 0; y < size; y++) {
    const sy = y * invHalf - 1; // -1 (top) .. +1 (bottom)
    const py = (sy + stoneOffsetY) * zoom;

    for (let x = 0; x < size; x++) {
      const sx = x * invHalf - 1; // -1 (left) .. +1 (right)
      const px = sx * zoom;

      // ===== 1. RENDER MACRO STUDIO TRAVERTINE TABLETOP & BOKEH BACKDROP =====
      // Soft window light sweeping from upper-left to right across the studio backdrop
      const windowLight = smoothstep(0.95, -0.95, sx) * 0.16;
      const horizonY = 0.04;
      const tableBlend = smoothstep(horizonY - 0.14, horizonY + 0.16, sy);

      // Soft out-of-focus studio wall bokeh behind the tabletop
      const wallBlur = fbm3(sx * 1.4, sy * 1.4, 0.7, seed + 307, 2);
      const wallGrad = mix(0.84, 1.04, smoothstep(-1.0, 0.1, sy));
      const wallR = (warmBgWallR + windowLight * 0.9 + (wallBlur - 0.5) * 0.07) * wallGrad;
      const wallG = (warmBgWallG + windowLight * 0.86 + (wallBlur - 0.5) * 0.065) * wallGrad;
      const wallB = (warmBgWallB + windowLight * 0.8 + (wallBlur - 0.5) * 0.06) * wallGrad;

      // Perspective-foreshortened matte travertine stone tabletop
      const depth = Math.max(0.14, sy - (horizonY - 0.18));
      const tx = sx / (depth * 0.72 + 0.28);
      const tz = 0.55 / (depth + 0.16);
      // Macro lens plane of focus is right around the stone base (sy ~ 0.42); foreground & rear soften naturally
      const focusSharpness = 1 - clamp(Math.abs(sy - 0.42) * 1.65, 0, 0.88);
      const travMacro = fbm3(tx * 2.2, tz * 1.6, 1.1, seed + 401, 2);
      const travFine = noise3(tx * 11.5, tz * 9.5, 2.3, seed + 419);
      const travPore = smoothstep(0.76, 0.9, noise3(tx * 18, tz * 14, 3.7, seed + 433)) * focusSharpness;

      const tableTone =
        0.79 +
        windowLight * 0.65 +
        (travMacro - 0.5) * 0.08 +
        (travFine - 0.5) * 0.045 * focusSharpness -
        travPore * 0.11 -
        smoothstep(0.55, 1.05, sy) * 0.07;

      const tableR = tableTone * 1.03;
      const tableG = tableTone * 0.97;
      const tableB = tableTone * 0.89;

      let bgR = mix(wallR, tableR, tableBlend);
      let bgG = mix(wallG, tableG, tableBlend);
      let bgB = mix(wallB, tableB, tableBlend);

      // Grounded contact shadow + diffused studio window shadow cast onto the travertine table
      if (tableBlend > 0.02) {
        const contactDx = px / (shadowRx * 0.9);
        const contactDy = (py - baseShadowY) / 0.18;
        const contactDist = Math.hypot(contactDx, contactDy);
        const contactShadow = Math.exp(-contactDist * contactDist * 2.4) * 0.56 * tableBlend;

        const castDx = (px - 0.24) / (shadowRx * 1.38);
        const castDy = (py - (baseShadowY + 0.06)) / 0.28;
        const castDist = Math.hypot(castDx, castDy);
        const castShadow = Math.exp(-castDist * castDist * 1.65) * 0.3 * tableBlend;

        const totalShadow = clamp(contactShadow + castShadow, 0, 0.68);
        bgR *= 1 - totalShadow;
        bgG *= 1 - totalShadow * 1.02;
        bgB *= 1 - totalShadow * 1.04;

        // Subtle translucent mineral color bounce / caustic tint onto the table next to the shadow
        if (profile.translucency > 0.35) {
          const bounceDist = Math.hypot((px - 0.34) / (shadowRx * 1.15), (py - (baseShadowY + 0.08)) / 0.24);
          const causticBounce = Math.exp(-bounceDist * bounceDist * 2.6) * profile.translucency * 0.12 * tableBlend;
          bgR += cHighlight[0] * causticBounce;
          bgG += cHighlight[1] * causticBounce;
          bgB += cHighlight[2] * causticBounce;
        }
      }

      // Gentle optical macro lens vignette & ultra-fine film grain
      const vig = 1 - (sx * sx + sy * sy) * 0.075;
      const grain = (hash3(x, y, 1, seed + 509) - 0.5) * 0.014;
      bgR = bgR * vig + grain;
      bgG = bgG * vig + grain;
      bgB = bgB * vig + grain;

      // ===== 2. INTERSECT & SHADE 3D CRYSTAL SPECIMEN =====
      let hit = false;
      let alpha = 1;
      let nx = 0;
      let ny = 0;
      let nz = 1;
      let pz = 0;
      let thickness = 0.6;
      let edgeFactor = 0;
      let polyTint = 0;
      let baseBias = 0;
      let ao = 1;

      if (isOrganic) {
        const res = intersectOrganicStone(
          px,
          py,
          profile.habit as 'cabochon' | 'tumbled' | 'pitted-tektite',
          seed
        );
        if (res.hit) {
          hit = true;
          alpha = res.alpha;
          nx = res.nx;
          ny = res.ny;
          nz = res.nz;
          pz = res.pz;
          thickness = res.thickness;
          edgeFactor = res.edgeFactor;
        }
      } else {
        let bestT = 1e9;
        let secondBestT = 1e9;
        for (let pIdx = 0; pIdx < polyhedra.length; pIdx++) {
          const poly = polyhedra[pIdx];
          const res = intersectPolyhedron(px, py, 0, poly.planes);
          if (res) {
            if (res.tNear < bestT) {
              secondBestT = bestT;
              bestT = res.tNear;
              hit = true;
              nx = res.nx;
              ny = res.ny;
              nz = res.nz;
              pz = 3 - res.tNear;
              thickness = clamp(res.tFar - res.tNear, 0.08, 2.0);
              edgeFactor = res.edgeFactor;
              polyTint = poly.tint ?? 0;
              baseBias = poly.baseBias ?? 0;
            } else if (res.tNear < secondBestT) {
              secondBestT = res.tNear;
            }
          }
        }
        if (hit && secondBestT < 1e8) {
          const gap = secondBestT - bestT;
          ao = mix(0.62, 1.0, smoothstep(0.0, 0.24, gap));
        }
        if (hit && thickness < 0.14) {
          alpha = smoothstep(0.02, 0.14, thickness);
        }
      }

      let finalR = bgR;
      let finalG = bgG;
      let finalB = bgB;

      if (hit && alpha > 0.004) {
        const geo = evaluateMineralGeology(
          px,
          py,
          pz,
          nx,
          ny,
          nz,
          thickness,
          baseBias,
          profile,
          cPrimary,
          cSecondary,
          cHighlight,
          cVein,
          seed
        );

        const microN =
          (noise3(px * 18, py * 18, pz * 18, seed + 19) - 0.5) * (0.04 + geo.localRoughness * 0.14);
        const finalN = norm3(nx + geo.nPerturbX + microN, ny + geo.nPerturbY + microN * 0.7, nz);

        const ndotv = clamp(finalN.z, 0.001, 1);
        const rx = 2 * ndotv * finalN.x;
        const ry = 2 * ndotv * finalN.y;
        const rz = 2 * ndotv * finalN.z - 1;

        const env = sampleStudioEnvironment(rx, ry, rz, geo.localRoughness);

        const nDotKey = clamp(finalN.x * keyLight.x + finalN.y * keyLight.y + finalN.z * keyLight.z, 0, 1);
        const wrapKey = clamp(
          (finalN.x * keyLight.x + finalN.y * keyLight.y + finalN.z * keyLight.z + 0.45) / 1.45,
          0,
          1
        );
        const nDotFill = clamp(finalN.x * fillLight.x + finalN.y * fillLight.y + finalN.z * fillLight.z, 0, 1);
        const nDotRim = clamp(finalN.x * rimLight.x + finalN.y * rimLight.y + finalN.z * rimLight.z, 0, 1);

        // Warm tabletop bounce light reflected onto the lower underside of the stone (anchors stone physically to table!)
        const tableBounce = clamp(finalN.y * 0.75 + 0.25, 0, 1) * 0.22;

        const baseF0 = Math.pow((profile.ior - 1) / (profile.ior + 1), 2);
        const f0 = mix(clamp(baseF0 * 1.4, 0.04, 0.22), 0.88, geo.localMetallic);
        const fresnel = f0 + (1 - f0) * Math.pow(1 - ndotv, 4.2);

        const trans = profile.translucency * (1 - baseBias * 0.75);
        const thinGlow = Math.exp(-thickness * (1.7 - trans * 0.9)) * trans;

        let internalCaustic = 0;
        if (trans > 0.25 && profile.internalVeils > 0.05) {
          const refrX = px - finalN.x * 0.18;
          const refrY = py - finalN.y * 0.18;
          const veilNoise = fbm3(refrX * 6.4, refrY * 6.4, pz * 5.2, seed + 211, 2);
          const ridge = 1 - Math.abs(veilNoise * 2 - 1);
          internalCaustic = smoothstep(0.74, 0.96, ridge) * profile.internalVeils * trans * 0.55;
        }

        // Grounding occlusion where the stone's underside meets the tabletop
        const bottomAO = mix(0.74, 1.0, smoothstep(baseShadowY + 0.06, baseShadowY - 0.28, py));
        const diffScale =
          (0.24 + nDotKey * 0.62 + wrapKey * trans * 0.28 + nDotFill * 0.24) * ao * bottomAO;
        const tintMult = 1 + polyTint;

        let outR = geo.albedo[0] * diffScale * tintMult + tableBounce * 0.82 * geo.albedo[0];
        let outG = geo.albedo[1] * diffScale * tintMult + tableBounce * 0.76 * geo.albedo[1];
        let outB = geo.albedo[2] * diffScale * tintMult + tableBounce * 0.68 * geo.albedo[2];

        // Translucent refraction blending slightly with the warm studio backdrop behind thin edges
        if (trans > 0.05) {
          const backLit = (0.42 + nDotKey * 0.45 + nDotFill * 0.28) * thinGlow * ao;
          outR +=
            (cHighlight[0] * 0.62 + bgR * 0.38) * backLit * 0.64 + cHighlight[0] * internalCaustic;
          outG +=
            (cHighlight[1] * 0.62 + bgG * 0.38) * backLit * 0.64 + cHighlight[1] * internalCaustic;
          outB +=
            (cHighlight[2] * 0.62 + bgB * 0.38) * backLit * 0.64 + cHighlight[2] * internalCaustic;
        }

        outR += geo.extraGlow[0] * ao;
        outG += geo.extraGlow[1] * ao;
        outB += geo.extraGlow[2] * ao;

        const specTintR = mix(1.0, geo.albedo[0] * 1.25, geo.localMetallic);
        const specTintG = mix(1.0, geo.albedo[1] * 1.25, geo.localMetallic);
        const specTintB = mix(1.0, geo.albedo[2] * 1.25, geo.localMetallic);

        const diffKeep = 1 - geo.localMetallic * 0.78;
        outR = outR * diffKeep + env[0] * specTintR * fresnel * (1.26 - geo.localRoughness * 0.7);
        outG = outG * diffKeep + env[1] * specTintG * fresnel * (1.26 - geo.localRoughness * 0.7);
        outB = outB * diffKeep + env[2] * specTintB * fresnel * (1.26 - geo.localRoughness * 0.7);

        if (!isOrganic && edgeFactor > 0.05) {
          const edgeGlint = edgeFactor * (0.14 + nDotKey * 0.26) * (1.15 - geo.localRoughness);
          outR += mix(1, cHighlight[0], 0.5) * edgeGlint;
          outG += mix(1, cHighlight[1], 0.5) * edgeGlint;
          outB += mix(1, cHighlight[2], 0.5) * edgeGlint;
        }

        const rim = Math.pow(1 - ndotv, 2.8) * (0.16 + nDotRim * 0.22);
        outR += (cHighlight[0] * 0.6 + 0.4) * rim;
        outG += (cHighlight[1] * 0.6 + 0.4) * rim;
        outB += (cHighlight[2] * 0.6 + 0.4) * rim;

        finalR = mix(bgR, outR + grain * 0.6, alpha);
        finalG = mix(bgG, outG + grain * 0.6, alpha);
        finalB = mix(bgB, outB + grain * 0.6, alpha);
      }

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(clamp(tone(finalR), 0, 1) * 255);
      data[idx + 1] = Math.round(clamp(tone(finalG), 0, 1) * 255);
      data[idx + 2] = Math.round(clamp(tone(finalB), 0, 1) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  spriteCache.set(key, dataUrl);
  return dataUrl;
}
