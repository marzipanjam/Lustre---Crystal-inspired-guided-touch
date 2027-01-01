import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'archive', 'studio-photo-bank');
const OUT_DIR = path.join(ROOT, 'src', 'assets', 'swirl');
const PHOTOS_TS = path.join(ROOT, 'src', 'data', 'crystalPhotos.ts');

const TEST_MODE = process.argv.includes('--test');
const SHEET_MODE = process.argv.includes('--sheet');
const TEST_IDS = ['amethyst', 'clear-quartz', 'black-obsidian', 'selenite', 'labradorite', 'rose-quartz'];

// Read calibrated 3-color mineral palettes from crystalPhotos.ts
const photosSrc = fs.readFileSync(PHOTOS_TS, 'utf8');
const metaMatches = [
  ...photosSrc.matchAll(
    /'?([a-z0-9-]+)'?:\s*\{\s*avgBg:\s*'#[0-9A-Fa-f]{6}',\s*colors:\s*\['(#[0-9A-Fa-f]{6})',\s*'(#[0-9A-Fa-f]{6})',\s*'(#[0-9A-Fa-f]{6})'\]/g
  ),
];

if (metaMatches.length !== 65) {
  console.error(`Expected 65 crystal palettes in crystalPhotos.ts, found ${metaMatches.length}`);
  process.exit(1);
}

const PALETTES = new Map();
for (const m of metaMatches) {
  PALETTES.set(m[1], [m[2], m[3], m[4]]);
}

// Match archived photo files by ID
const archivedFiles = fs.readdirSync(SRC_DIR).filter((f) => /\.jpe?g$/i.test(f)).sort();
const ID_TO_FILE = new Map();
for (const file of archivedFiles) {
  const m = file.match(/^crystal_(.+)_\d+\.jpg$/i);
  if (!m) continue;
  const id = m[1].replace(/_/g, '-');
  ID_TO_FILE.set(id, path.join(SRC_DIR, file));
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

// Fast approximate CIE Lab (D65)
function rgbToLab(r, g, b) {
  let rl = r / 255;
  let gl = g / 255;
  let bl = b / 255;
  rl = rl > 0.04045 ? Math.pow((rl + 0.055) / 1.055, 2.4) : rl / 12.92;
  gl = gl > 0.04045 ? Math.pow((gl + 0.055) / 1.055, 2.4) : gl / 12.92;
  bl = bl > 0.04045 ? Math.pow((bl + 0.055) / 1.055, 2.4) : bl / 12.92;

  const x = (rl * 0.4124 + gl * 0.3576 + bl * 0.1805) / 0.95047;
  const y = rl * 0.2126 + gl * 0.7152 + bl * 0.0722;
  const z = (rl * 0.0193 + gl * 0.1192 + bl * 0.9505) / 1.08883;

  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function labDist2(a, b) {
  const dl = a[0] - b[0];
  const da = a[1] - b[1];
  const db = a[2] - b[2];
  return dl * dl + da * da * 1.4 + db * db * 1.4;
}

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

function kMeansLab(samples, k, iters = 8) {
  if (samples.length === 0) return [];
  const centers = [];
  const step = Math.max(1, Math.floor(samples.length / k));
  for (let i = 0; i < k; i++) {
    const s = samples[Math.min(samples.length - 1, i * step)];
    centers.push([s[0], s[1], s[2]]);
  }
  const counts = new Int32Array(k);
  const sums = Array.from({ length: k }, () => [0, 0, 0]);
  const vars = new Float32Array(k);

  for (let it = 0; it < iters; it++) {
    counts.fill(0);
    for (let c = 0; c < k; c++) {
      sums[c][0] = 0;
      sums[c][1] = 0;
      sums[c][2] = 0;
    }
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const d = labDist2(s, centers[c]);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      counts[best]++;
      sums[best][0] += s[0];
      sums[best][1] += s[1];
      sums[best][2] += s[2];
    }
    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        centers[c][0] = sums[c][0] / counts[c];
        centers[c][1] = sums[c][1] / counts[c];
        centers[c][2] = sums[c][2] / counts[c];
      }
    }
  }

  vars.fill(0);
  counts.fill(0);
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    let best = 0;
    let bestD = Infinity;
    for (let c = 0; c < k; c++) {
      const d = labDist2(s, centers[c]);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    counts[best]++;
    vars[best] += bestD;
  }

  const out = [];
  for (let c = 0; c < k; c++) {
    if (counts[c] === 0) continue;
    const sigma = Math.max(7.0, Math.min(24, Math.sqrt(vars[c] / counts[c]) * 1.15));
    out.push({ center: centers[c], sigma, weight: counts[c] / samples.length });
  }
  return out;
}

function minMahalanobis(lab, clusters) {
  let best = Infinity;
  for (let c = 0; c < clusters.length; c++) {
    const cl = clusters[c];
    const d2 = labDist2(lab, cl.center) / (cl.sigma * cl.sigma);
    if (d2 < best) best = d2;
  }
  return best;
}

function computeLabAndEdges(rgb, W, H) {
  const N = W * H;
  const lab = new Float32Array(N * 3);
  const lum = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const l = rgbToLab(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]);
    lab[i * 3] = l[0];
    lab[i * 3 + 1] = l[1];
    lab[i * 3 + 2] = l[2];
    lum[i] = l[0];
  }

  const grad = new Float32Array(N);
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      const gx =
        -lab[(i - W - 1) * 3] + lab[(i - W + 1) * 3] -
        2 * lab[(i - 1) * 3] + 2 * lab[(i + 1) * 3] -
        lab[(i + W - 1) * 3] + lab[(i + W + 1) * 3];
      const gy =
        -lab[(i - W - 1) * 3] - 2 * lab[(i - W) * 3] - lab[(i - W + 1) * 3] +
        lab[(i + W - 1) * 3] + 2 * lab[(i + W) * 3] + lab[(i + W + 1) * 3];
      const gxa = -lab[(i - 1) * 3 + 1] + lab[(i + 1) * 3 + 1];
      const gya = -lab[(i - W) * 3 + 1] + lab[(i + W) * 3 + 1];
      const gxb = -lab[(i - 1) * 3 + 2] + lab[(i + 1) * 3 + 2];
      const gyb = -lab[(i - W) * 3 + 2] + lab[(i + W) * 3 + 2];
      grad[i] = Math.hypot(gx, gy) + Math.hypot(gxa, gya) * 1.4 + Math.hypot(gxb, gyb) * 1.4;
    }
  }
  return { lab, lum, grad };
}

function morphPass(src, W, H, mode, rad) {
  const out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let hit = mode === 'erode' ? 1 : 0;
      outer: for (let dy = -rad; dy <= rad; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= H) {
          if (mode === 'erode') {
            hit = 0;
            break outer;
          }
          continue;
        }
        for (let dx = -rad; dx <= rad; dx++) {
          if (dx * dx + dy * dy > rad * rad + 1) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= W) {
            if (mode === 'erode') {
              hit = 0;
              break outer;
            }
            continue;
          }
          const v = src[ny * W + nx];
          if (mode === 'erode' && !v) {
            hit = 0;
            break outer;
          }
          if (mode === 'dilate' && v) {
            hit = 1;
            break outer;
          }
        }
      }
      out[y * W + x] = hit;
    }
  }
  return out;
}

/**
 * Min-heap for geodesic edge-barrier distance transform from the 4 borders.
 * Stops cleanly at crisp crystal facet/outline edges even for clear quartz & white selenite!
 */
function computeGeodesicBorderDist(lab, grad, W, H, edgeWeight = 1.65) {
  const N = W * H;
  const dist = new Float64Array(N);
  dist.fill(1e9);

  // Simple bucket/binary min-heap
  const heapIdx = [];
  const heapVal = [];
  const push = (idx, val) => {
    let i = heapIdx.length;
    heapIdx.push(idx);
    heapVal.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heapVal[p] <= heapVal[i]) break;
      const ti = heapIdx[p];
      heapIdx[p] = heapIdx[i];
      heapIdx[i] = ti;
      const tv = heapVal[p];
      heapVal[p] = heapVal[i];
      heapVal[i] = tv;
      i = p;
    }
  };
  const pop = () => {
    const topIdx = heapIdx[0];
    const topVal = heapVal[0];
    const lastIdx = heapIdx.pop();
    const lastVal = heapVal.pop();
    if (heapIdx.length > 0) {
      heapIdx[0] = lastIdx;
      heapVal[0] = lastVal;
      let i = 0;
      const len = heapIdx.length;
      while (true) {
        let s = i;
        const l = (i << 1) + 1;
        const r = l + 1;
        if (l < len && heapVal[l] < heapVal[s]) s = l;
        if (r < len && heapVal[r] < heapVal[s]) s = r;
        if (s === i) break;
        const ti = heapIdx[s];
        heapIdx[s] = heapIdx[i];
        heapIdx[i] = ti;
        const tv = heapVal[s];
        heapVal[s] = heapVal[i];
        heapVal[i] = tv;
        i = s;
      }
    }
    return [topIdx, topVal];
  };

  // Seed outer 2px frame
  for (let x = 0; x < W; x++) {
    for (const y of [0, 1, H - 2, H - 1]) {
      const idx = y * W + x;
      dist[idx] = 0;
      push(idx, 0);
    }
  }
  for (let y = 2; y < H - 2; y++) {
    for (const x of [0, 1, W - 2, W - 1]) {
      const idx = y * W + x;
      dist[idx] = 0;
      push(idx, 0);
    }
  }

  const dirs = [-1, 1, -W, W];
  while (heapIdx.length > 0) {
    const [u, d] = pop();
    if (d > dist[u]) continue;
    const uy = (u / W) | 0;
    const ux = u - uy * W;
    const l0 = lab[u * 3];
    const a0 = lab[u * 3 + 1];
    const b0 = lab[u * 3 + 2];

    for (let k = 0; k < 4; k++) {
      const v = u + dirs[k];
      if (k === 0 && ux === 0) continue;
      if (k === 1 && ux === W - 1) continue;
      if (k === 2 && uy === 0) continue;
      if (k === 3 && uy === H - 1) continue;

      const dl = lab[v * 3] - l0;
      const da = lab[v * 3 + 1] - a0;
      const db = lab[v * 3 + 2] - b0;
      const colorStep = Math.hypot(dl, da * 1.25, db * 1.25);
      // Crossing a sharp crystal outline costs disproportionately more than drifting across bokeh
      const g = grad[v];
      const edgeStep = g > 20 ? (g - 20) * edgeWeight * 0.22 : 0;
      const step = 0.08 + Math.max(0, colorStep - 2.2) * 0.42 + edgeStep;
      const nd = d + step;
      if (nd < dist[v]) {
        dist[v] = nd;
        push(v, nd);
      }
    }
  }
  return dist;
}

/**
 * Multi-cue background removal tailored to the 65 studio crystal macro photos.
 * Uses Lab clustering + geodesic edge-barrier distance + shadow suppression + morphological closing.
 */
function segmentCrystal(rgb, W, H) {
  const N = W * H;
  const { lab, lum, grad } = computeLabAndEdges(rgb, W, H);

  const upperBgSamples = [];
  const lowerBgSamples = [];
  const marginX = Math.floor(W * 0.12);
  const topBand = Math.floor(H * 0.14);
  const botStart = Math.floor(H * 0.82);

  for (let y = 0; y < H; y += 2) {
    for (let x = 0; x < W; x += 2) {
      const inOuterX = x < marginX || x >= W - marginX;
      const inTop = y < topBand;
      const inBot = y >= botStart;
      if (!inOuterX && !inTop && !inBot) continue;
      const i = (y * W + x) * 3;
      const p = [lab[i], lab[i + 1], lab[i + 2]];
      if (y < H * 0.56) upperBgSamples.push(p);
      else lowerBgSamples.push(p);
    }
  }

  const upperClusters = kMeansLab(upperBgSamples, 5, 8);
  const lowerClusters = kMeansLab(lowerBgSamples, 5, 8);
  const allBgClusters = [...upperClusters, ...lowerClusters];

  // Check if smooth uniform studio backdrop (amethyst, rose quartz, etc.)
  const upperStd = (() => {
    if (!upperBgSamples.length) return 99;
    let avgL = 0, avgA = 0, avgB = 0;
    for (const p of upperBgSamples) {
      avgL += p[0]; avgA += p[1]; avgB += p[2];
    }
    avgL /= upperBgSamples.length;
    avgA /= upperBgSamples.length;
    avgB /= upperBgSamples.length;
    let v = 0;
    for (const p of upperBgSamples) v += labDist2(p, [avgL, avgA, avgB]);
    return Math.sqrt(v / upperBgSamples.length);
  })();
  const isUniformStudio = upperStd < 11.5;

  // Compute border-seeded geodesic edge-barrier distance for EVERY image
  const geo = computeGeodesicBorderDist(lab, grad, W, H, isUniformStudio ? 1.0 : 1.35);

  // Measure median geodesic distance in the outer border ring vs central box
  const centerGeos = [];
  for (let y = Math.floor(H * 0.34); y < Math.floor(H * 0.66); y += 2) {
    for (let x = Math.floor(W * 0.34); x < Math.floor(W * 0.66); x += 2) {
      centerGeos.push(geo[y * W + x]);
    }
  }
  centerGeos.sort((a, b) => a - b);
  const geoMed = centerGeos[Math.floor(centerGeos.length * 0.55)] ?? 30;
  const geoThr = Math.max(12, Math.min(44, geoMed * 0.42));

  // Estimate row-aware border color for horizontal travertine table / cast shadow removal
  const rowBg = Array.from({ length: H }, () => [0, 0, 0]);
  const sideW = Math.max(10, Math.floor(W * 0.12));
  for (let y = 0; y < H; y++) {
    let sl = 0, sa = 0, sb = 0, cnt = 0;
    for (let x = 0; x < sideW; x++) {
      const i = (y * W + x) * 3;
      sl += lab[i]; sa += lab[i + 1]; sb += lab[i + 2]; cnt++;
    }
    for (let x = W - sideW; x < W; x++) {
      const i = (y * W + x) * 3;
      sl += lab[i]; sa += lab[i + 1]; sb += lab[i + 2]; cnt++;
    }
    rowBg[y] = [sl / cnt, sa / cnt, sb / cnt];
  }

  // Estimate foreground color clusters from tight central region
  const fgSamples = [];
  for (let y = Math.floor(H * 0.30); y < Math.floor(H * 0.68); y += 2) {
    for (let x = Math.floor(W * 0.30); x < Math.floor(W * 0.70); x += 2) {
      const idx = y * W + x;
      if (geo[idx] >= geoThr * 0.9 || grad[idx] > 32) {
        fgSamples.push([lab[idx * 3], lab[idx * 3 + 1], lab[idx * 3 + 2]]);
      }
    }
  }
  const fgClusters = fgSamples.length >= 25 ? kMeansLab(fgSamples, 4, 8) : [];

  const fgProb = new Float32Array(N);

  if (isUniformStudio) {
    const maxBgSigma = Math.max(...allBgClusters.map((c) => c.sigma));
    const thr = Math.max(8.5, maxBgSigma * 0.72);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const idx = y * W + x;
        const p = [lab[idx * 3], lab[idx * 3 + 1], lab[idx * 3 + 2]];
        const dMin = Math.sqrt(Math.min(...allBgClusters.map((c) => labDist2(p, c.center))));
        const dChromaRow = Math.hypot(p[1] - rowBg[y][1], p[2] - rowBg[y][2]);
        const isCastShadow =
          y > H * 0.56 &&
          p[0] < rowBg[y][0] - 4 &&
          p[0] > rowBg[y][0] - 34 &&
          dChromaRow < 6.5 &&
          grad[idx] < 24;
        const nx = (x - W * 0.5) / (W * 0.44);
        const ny = (y - H * 0.50) / (H * 0.40);
        const r = Math.hypot(nx, ny);
        if (r > 1.2 || isCastShadow) {
          fgProb[idx] = isCastShadow ? 0.08 : 0;
        } else {
          const geoBoost = Math.max(0, Math.min(0.65, (geo[idx] - geoThr * 0.65) / 22));
          const score = (dMin - thr) / 8.0 + geoBoost + (grad[idx] > 20 ? 0.35 : 0);
          fgProb[idx] = Math.max(0, Math.min(1, 0.45 + score * 0.55));
        }
      }
    }
  } else {
    // Non-uniform bokeh + travertine table studio photos
    for (let y = 0; y < H; y++) {
      const bgClusters = y < H * 0.50 ? upperClusters : lowerClusters;
      for (let x = 0; x < W; x++) {
        const idx = y * W + x;
        const p = [lab[idx * 3], lab[idx * 3 + 1], lab[idx * 3 + 2]];
        const bgM = Math.sqrt(minMahalanobis(p, bgClusters));
        const fgM = fgClusters.length > 0 ? Math.sqrt(minMahalanobis(p, fgClusters)) : 2.2;
        const dRow = Math.sqrt(labDist2(p, rowBg[y]));
        const dChromaRow = Math.hypot(p[1] - rowBg[y][1], p[2] - rowBg[y][2]);

        // Smooth center oval prior matching studio framing
        const nx = (x - W * 0.5) / (W * 0.34);
        const ny = (y - H * 0.50) / (H * 0.31);
        const r = Math.hypot(nx, ny);
        const spatialPrior = Math.max(-2.4, Math.min(1.15, 1.15 - r * 1.12));

        // Geodesic edge-barrier score (the star cue for clear quartz & white selenite!)
        const geoScore = Math.max(-1.2, Math.min(1.85, (geo[idx] - geoThr) / Math.max(8, geoThr * 0.55)));

        // Stronger outer border rejection (never keep wall frames or table slab edges)
        const edgePenalty =
          (y > H * 0.72 ? (y - H * 0.72) / (H * 0.08) : 0) * 2.4 +
          (y < H * 0.14 ? (H * 0.14 - y) / (H * 0.14) : 0) * 2.2 +
          (x < W * 0.11 || x > W * 0.89 ? 2.1 : 0);

        // Travertine table & flat cast shadow suppression (drops pitted stone-slab puddles right beneath crystals)
        const chroma = Math.hypot(p[1], p[2]);
        const lowChroma = chroma < 14;
        const isWarmTable =
          y > H * 0.56 && p[1] > -4 && p[1] < 14 && p[2] > 2 && p[2] < 30;
        const isFlatShadow =
          y > H * 0.58 && p[0] < rowBg[y][0] - 5 && dChromaRow < 7.5 && lowChroma;
        const tablePenalty =
          (isWarmTable && dChromaRow < 8.5 && dRow < 26 ? 1.55 : 0) +
          (isFlatShadow ? 1.75 : 0) +
          (y > H * 0.66 && dChromaRow < 6.5 && lowChroma ? 1.35 : 0);

        const colorScore =
          (bgM - 1.25) * 0.65 +
          (dRow - 16) * 0.024 +
          (dChromaRow - 6.0) * 0.045 +
          (fgClusters.length > 0 ? Math.max(-0.6, Math.min(0.95, (bgM - fgM) * 0.42)) : 0);

        const sharpScore = Math.max(-0.25, Math.min(0.85, (grad[idx] - 18) / 48));

        const logit =
          geoScore * 1.25 +
          colorScore * 0.82 +
          sharpScore * 0.55 +
          spatialPrior * 1.05 -
          edgePenalty -
          tablePenalty;
        fgProb[idx] = 1 / (1 + Math.exp(-logit * 1.8));
      }
    }
  }

  // Edge-aware bilateral relaxation to snap cleanly to stone edges
  let probA = fgProb;
  let probB = new Float32Array(N);
  const iters = isUniformStudio ? 3 : 5;
  for (let it = 0; it < iters; it++) {
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const idx = y * W + x;
        const l0 = lab[idx * 3];
        const a0 = lab[idx * 3 + 1];
        const b0 = lab[idx * 3 + 2];
        let wSum = 1.15;
        let pSum = probA[idx] * 1.15;
        const offs = [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1];
        for (let k = 0; k < 8; k++) {
          const n = idx + offs[k];
          const dl = lab[n * 3] - l0;
          const da = lab[n * 3 + 1] - a0;
          const db = lab[n * 3 + 2] - b0;
          const d2 = dl * dl + da * da + db * db;
          const w = Math.exp(-d2 / (2 * 8.5 * 8.5));
          wSum += w;
          pSum += probA[n] * w;
        }
        probB[idx] = pSum / wSum;
      }
    }
    const tmp = probA;
    probA = probB;
    probB = tmp;
  }

  // Binarize
  const bin0 = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    bin0[i] = probA[i] >= 0.50 ? 1 : 0;
  }

  // Closing seals tiny internal notches (rose quartz), opening strips 1-2px shadow/mullion tendrils (selenite/labradorite)
  const opened = morphPass(morphPass(bin0, W, H, 'erode', 2), W, H, 'dilate', 2);
  const bin = isUniformStudio
    ? morphPass(morphPass(bin0, W, H, 'dilate', 2), W, H, 'erode', 2)
    : morphPass(morphPass(opened, W, H, 'dilate', 2), W, H, 'erode', 2);

  // Connected component labeling — keep the primary central crystal specimen
  const labels = new Int32Array(N);
  let nextLabel = 1;
  const compStats = [];
  const queue = new Int32Array(N);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const start = y * W + x;
      if (!bin[start] || labels[start]) continue;
      let head = 0, tail = 0;
      queue[tail++] = start;
      labels[start] = nextLabel;
      let size = 0, sumX = 0, sumY = 0, touchesBorder = 0;
      while (head < tail) {
        const idx = queue[head++];
        const py = (idx / W) | 0;
        const px = idx - py * W;
        size++;
        sumX += px;
        sumY += py;
        if (px <= 1 || px >= W - 2 || py <= 1 || py >= H - 2) touchesBorder++;
        if (px > 0 && bin[idx - 1] && !labels[idx - 1]) { labels[idx - 1] = nextLabel; queue[tail++] = idx - 1; }
        if (px < W - 1 && bin[idx + 1] && !labels[idx + 1]) { labels[idx + 1] = nextLabel; queue[tail++] = idx + 1; }
        if (py > 0 && bin[idx - W] && !labels[idx - W]) { labels[idx - W] = nextLabel; queue[tail++] = idx - W; }
        if (py < H - 1 && bin[idx + W] && !labels[idx + W]) { labels[idx + W] = nextLabel; queue[tail++] = idx + W; }
      }
      const cx = sumX / size / W - 0.5;
      const cy = sumY / size / H - 0.5;
      const centerDist = Math.hypot(cx, cy);
      const borderRatio = touchesBorder / Math.max(1, size);
      const score = size * Math.exp(-centerDist * centerDist * 6.0) * (borderRatio > 0.025 ? 0.12 : 1);
      compStats.push({ label: nextLabel, size, score, borderCount: touchesBorder });
      nextLabel++;
    }
  }

  compStats.sort((a, b) => b.score - a.score);
  const keepLabel = compStats[0]?.label ?? 0;

  const mask = new Uint8Array(N);
  let area = 0;
  if (keepLabel > 0) {
    for (let i = 0; i < N; i++) {
      if (labels[i] === keepLabel) {
        mask[i] = 1;
        area++;
      }
    }
  }

  // Fill ALL interior holes (flood-fill exterior from frame edges)
  const exterior = new Uint8Array(N);
  let head = 0, tail = 0;
  for (let x = 0; x < W; x++) {
    if (!mask[x] && !exterior[x]) { exterior[x] = 1; queue[tail++] = x; }
    const b = (H - 1) * W + x;
    if (!mask[b] && !exterior[b]) { exterior[b] = 1; queue[tail++] = b; }
  }
  for (let y = 1; y < H - 1; y++) {
    const l = y * W;
    if (!mask[l] && !exterior[l]) { exterior[l] = 1; queue[tail++] = l; }
    const r = y * W + (W - 1);
    if (!mask[r] && !exterior[r]) { exterior[r] = 1; queue[tail++] = r; }
  }
  while (head < tail) {
    const idx = queue[head++];
    const py = (idx / W) | 0;
    const px = idx - py * W;
    if (px > 0 && !mask[idx - 1] && !exterior[idx - 1]) { exterior[idx - 1] = 1; queue[tail++] = idx - 1; }
    if (px < W - 1 && !mask[idx + 1] && !exterior[idx + 1]) { exterior[idx + 1] = 1; queue[tail++] = idx + 1; }
    if (py > 0 && !mask[idx - W] && !exterior[idx - W]) { exterior[idx - W] = 1; queue[tail++] = idx - W; }
    if (py < H - 1 && !mask[idx + W] && !exterior[idx + W]) { exterior[idx + W] = 1; queue[tail++] = idx + W; }
  }

  area = 0;
  for (let i = 0; i < N; i++) {
    mask[i] = exterior[i] ? 0 : 1;
    area += mask[i];
  }

  const coverage = area / N;
  let usedFallback = false;

  // Soft 3x3 feather + crisp edge ramp
  const alpha = new Float32Array(N);
  if (coverage < 0.07 || coverage > 0.72) {
    // Graceful soft editorial cutout fallback for extreme clear/full-bleed stones
    usedFallback = true;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const nx = (x - W * 0.5) / (W * 0.36);
        const ny = (y - H * 0.50) / (H * 0.34);
        const d = Math.hypot(nx, ny);
        alpha[y * W + x] = d < 0.78 ? 1 : d > 1.0 ? 0 : 1 - (d - 0.78) / 0.22;
      }
    }
  } else {
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const idx = y * W + x;
        const s =
          mask[idx] * 4 +
          (mask[idx - 1] + mask[idx + 1] + mask[idx - W] + mask[idx + W]) * 2 +
          mask[idx - W - 1] + mask[idx - W + 1] + mask[idx + W - 1] + mask[idx + W + 1];
        const a = Math.min(1, s / 16);
        alpha[idx] = a <= 0.25 ? 0 : a >= 0.85 ? 1 : (a - 0.25) / 0.60;
      }
    }
  }

  return { alpha, lum, coverage, usedFallback, isUniformStudio };
}

/**
 * Generates a crisp high-contrast B&W crystal layered with a smooth,
 * singularity-free 3-color fluid spiral swirl gradient.
 */
function renderSwirlCrystal(id, srcFile, colors, outSize = 440) {
  const W = 256;
  const H = 256;
  const rgb = execFileSync('convert', [
    srcFile,
    '-resize',
    `${W}x${H}!`,
    '-depth',
    '8',
    'rgb:-',
  ]);

  const { alpha, lum, coverage, usedFallback, isUniformStudio } = segmentCrystal(rgb, W, H);

  // Measure foreground bounding box to center & scale cleanly inside transparent canvas
  let minX = W, minY = H, maxX = 0, maxY = 0;
  const fgLums = [];

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      if (alpha[idx] > 0.35) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        fgLums.push(lum[idx]);
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    minX = Math.floor(W * 0.15); maxX = Math.floor(W * 0.85);
    minY = Math.floor(H * 0.15); maxY = Math.floor(H * 0.85);
  }

  // Percentile B&W contrast normalization (sculptural crystal facets!)
  fgLums.sort((a, b) => a - b);
  const pLow = fgLums.length > 10 ? fgLums[Math.floor(fgLums.length * 0.03)] : 5;
  const pHigh = fgLums.length > 10 ? fgLums[Math.floor(fgLums.length * 0.97)] : 95;
  const lSpan = Math.max(20, pHigh - pLow);

  const [c1, c2, c3] = colors.map(hexToRgb);
  const rng = makeRng(`fluid-swirl:${id}`);
  const phaseA = rng() * Math.PI * 2;
  const phaseB = rng() * Math.PI * 2;
  const rot = rng() * Math.PI * 2;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const sign = rng() > 0.5 ? 1 : -1;
  const twistStrength = sign * (1.85 + rng() * 0.85);

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const cxSrc = (minX + maxX) * 0.5;
  const cySrc = (minY + maxY) * 0.5;
  const targetSpan = outSize * 0.82;
  const scale = Math.max(bw, bh) / targetSpan;

  const outRgba = Buffer.alloc(outSize * outSize * 4);

  const sampleBilinear = (arr, fx, fy) => {
    const x0 = Math.max(0, Math.min(W - 1, Math.floor(fx)));
    const y0 = Math.max(0, Math.min(H - 1, Math.floor(fy)));
    const x1 = Math.min(W - 1, x0 + 1);
    const y1 = Math.min(H - 1, y0 + 1);
    const tx = fx - x0;
    const ty = fy - y0;
    const top = arr[y0 * W + x0] + (arr[y0 * W + x1] - arr[y0 * W + x0]) * tx;
    const bot = arr[y1 * W + x0] + (arr[y1 * W + x1] - arr[y1 * W + x0]) * tx;
    return top + (bot - top) * ty;
  };

  for (let oy = 0; oy < outSize; oy++) {
    for (let ox = 0; ox < outSize; ox++) {
      const fx = cxSrc + (ox - outSize * 0.5) * scale;
      const fy = cySrc + (oy - outSize * 0.5) * scale;
      if (fx < 0 || fx >= W - 1 || fy < 0 || fy >= H - 1) continue;

      const a = sampleBilinear(alpha, fx, fy);
      if (a <= 0.008) continue;

      // High-contrast B&W crystal luminance [0..1]
      const rawL = sampleBilinear(lum, fx, fy);
      let gray = Math.max(0, Math.min(1, (rawL - pLow) / lSpan));
      gray = gray * gray * (3 - 2 * gray);
      gray = 0.06 + gray * 0.92;

      // Singularity-free domain-warped fluid swirl field (NO center pinch point!)
      const nx = (ox - outSize * 0.5) / (outSize * 0.42);
      const ny = (oy - outSize * 0.5) / (outSize * 0.42);
      const rx = nx * cosR - ny * sinR;
      const ry = nx * sinR + ny * cosR;
      const r2 = rx * rx + ry * ry;
      const sw = twistStrength * Math.exp(-r2 * 0.38);
      const cs = Math.cos(sw);
      const sn = Math.sin(sw);
      const wx = rx * cs - ry * sn;
      const wy = rx * sn + ry * cs;

      // Marbled harmonic flow across rotated+twisted coordinates
      const u1 = wx + 0.36 * Math.sin(wy * 2.8 + phaseA);
      const v1 = wy + 0.36 * Math.cos(wx * 2.8 + phaseB);
      const flow =
        0.52 * u1 +
        0.48 * v1 +
        0.34 * Math.sin(u1 * 3.1 - v1 * 2.4 + phaseA * 0.7) +
        0.22 * Math.cos(Math.hypot(wx, wy) * 2.9 + phaseB * 0.5);

      // Wrap seamlessly into cyclic [0..1) 3-color gradient: c1 -> c2 -> c3 -> c1
      let t = (flow * 0.58 + 10.0) % 1;
      if (t < 0) t += 1;

      let sr, sg, sb;
      if (t < 1 / 3) {
        const u = t * 3;
        const s = u * u * (3 - 2 * u);
        sr = c1[0] + (c2[0] - c1[0]) * s;
        sg = c1[1] + (c2[1] - c1[1]) * s;
        sb = c1[2] + (c2[2] - c1[2]) * s;
      } else if (t < 2 / 3) {
        const u = (t - 1 / 3) * 3;
        const s = u * u * (3 - 2 * u);
        sr = c2[0] + (c3[0] - c2[0]) * s;
        sg = c2[1] + (c3[1] - c2[1]) * s;
        sb = c2[2] + (c3[2] - c2[2]) * s;
      } else {
        const u = (t - 2 / 3) * 3;
        const s = u * u * (3 - 2 * u);
        sr = c3[0] + (c1[0] - c3[0]) * s;
        sg = c3[1] + (c1[1] - c3[1]) * s;
        sb = c3[2] + (c1[2] - c3[2]) * s;
      }

      // Gently boost chroma so even pale/mineral tones read unmistakably as a 3-color swirl
      const sLum = sr * 0.299 + sg * 0.587 + sb * 0.114;
      const boost = 1.65;
      sr = Math.max(0, Math.min(255, sLum + (sr - sLum) * boost));
      sg = Math.max(0, Math.min(255, sLum + (sg - sLum) * boost));
      sb = Math.max(0, Math.min(255, sLum + (sb - sLum) * boost));

      const blendOverlay = (base, top) => {
        const tNorm = top / 255;
        return base < 0.5 ? 2 * base * tNorm : 1 - 2 * (1 - base) * (1 - tNorm);
      };

      const ovR = blendOverlay(gray, sr);
      const ovG = blendOverlay(gray, sg);
      const ovB = blendOverlay(gray, sb);

      // Luminous tint keeps very dark stones (black obsidian) rich with 3-color swirl bands
      const tintR = Math.min(1, gray * 0.44 + (sr / 255) * 0.56);
      const tintG = Math.min(1, gray * 0.44 + (sg / 255) * 0.56);
      const tintB = Math.min(1, gray * 0.44 + (sb / 255) * 0.56);

      const mixR = ovR * 0.56 + tintR * 0.44;
      const mixG = ovG * 0.56 + tintG * 0.44;
      const mixB = ovB * 0.56 + tintB * 0.44;

      const oi = (oy * outSize + ox) * 4;
      outRgba[oi] = Math.max(0, Math.min(255, Math.round(mixR * 255)));
      outRgba[oi + 1] = Math.max(0, Math.min(255, Math.round(mixG * 255)));
      outRgba[oi + 2] = Math.max(0, Math.min(255, Math.round(mixB * 255)));
      outRgba[oi + 3] = Math.max(0, Math.min(255, Math.round(a * 255)));
    }
  }

  return { outRgba, coverage, usedFallback, isUniformStudio };
}

fs.mkdirSync(OUT_DIR, { recursive: true });

const idsToProcess = TEST_MODE ? TEST_IDS : [...PALETTES.keys()];
let totalBytes = 0;
let fallbackCount = 0;

for (const id of idsToProcess) {
  const srcFile = ID_TO_FILE.get(id);
  const colors = PALETTES.get(id);
  if (!srcFile || !colors) {
    console.error(`Missing source or palette for ${id}`);
    process.exit(1);
  }
  const outSize = 440;
  const { outRgba, coverage, usedFallback, isUniformStudio } = renderSwirlCrystal(
    id,
    srcFile,
    colors,
    outSize
  );
  if (usedFallback) fallbackCount++;
  const outPath = path.join(OUT_DIR, `${id}.webp`);

  execFileSync(
    'convert',
    [
      '-size',
      `${outSize}x${outSize}`,
      '-depth',
      '8',
      'rgba:-',
      '-define',
      'webp:alpha-quality=86',
      '-quality',
      '82',
      outPath,
    ],
    { input: outRgba }
  );

  const sz = fs.statSync(outPath).size;
  totalBytes += sz;
  if (TEST_MODE) {
    console.log(
      `Test swirl: ${id}.webp (${Math.round(sz / 1024)} KB, cov=${(coverage * 100).toFixed(1)}%, uniform=${isUniformStudio}, fallback=${usedFallback})`
    );
  }
}

if (TEST_MODE || SHEET_MODE) {
  const previewIds = TEST_MODE
    ? TEST_IDS
    : ['amethyst', 'clear-quartz', 'black-obsidian', 'selenite', 'labradorite', 'rose-quartz'];
  const paths = previewIds.map((id) => path.join(OUT_DIR, `${id}.webp`));
  for (const [name, bg] of [
    ['.tmp_swirl_preview_dark.png', '#050505'],
    ['.tmp_swirl_preview_light.png', '#F5F2EB'],
  ]) {
    execFileSync('convert', [
      ...paths,
      '-background',
      bg,
      '-alpha',
      'remove',
      '-alpha',
      'off',
      '-geometry',
      '220x220+8+8',
      '(',
      '-clone',
      '0,1,2',
      '+append',
      ')',
      '(',
      '-clone',
      '3,4,5',
      '+append',
      ')',
      '-delete',
      '0-5',
      '-append',
      path.join(ROOT, name),
    ]);
  }
  console.log(`Wrote preview sheets (fallbacks=${fallbackCount}).`);
}

if (!TEST_MODE) {
  console.log(
    `Generated ${idsToProcess.length} transparent B&W 3-color swirl WebPs (${(totalBytes / (1024 * 1024)).toFixed(2)} MB total, ${fallbackCount} soft-vignette fallbacks).`
  );
}
