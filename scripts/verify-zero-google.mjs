import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const errors = [];

// 1. Check package.json dependencies for any Google/Firebase/Gemini packages
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const allDeps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
const forbiddenDepRe = /(@google\/|firebase|googleapis|google-auth|gtag|analytics|sentry)/i;
for (const dep of Object.keys(allDeps)) {
  if (forbiddenDepRe.test(dep)) {
    errors.push(`Forbidden dependency found in package.json: ${dep}`);
  }
}

// 2. Scan built web bundle (dist/) and index.html for external Google URLs
const forbiddenContentRe = /(fonts\.googleapis\.com|fonts\.gstatic\.com|firebaseio\.com|googleapis\.com|googletagmanager\.com|google-analytics\.com|com\.google\.android\.gms)/i;

const scanFile = (filePath) => {
  const content = fs.readFileSync(filePath, 'utf8');
  const match = content.match(forbiddenContentRe);
  if (match) {
    errors.push(`Forbidden external Google reference "${match[0]}" in ${path.relative(ROOT, filePath)}`);
  }
};

const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (/\.(html|js|mjs|css|webmanifest|json)$/i.test(entry.name)) {
      scanFile(full);
    }
  }
};

scanFile(path.join(ROOT, 'index.html'));
const distDir = path.join(ROOT, 'dist');
if (!fs.existsSync(distDir)) {
  errors.push('dist/ directory is missing. Run "npm run build" first.');
} else {
  walk(distDir);

  // 3. Verify all 65 mapped crystal wireframe SVGs AND 65 processed B&W swirl WebPs exist in dist/
  const photosSource = fs.readFileSync(path.join(ROOT, 'src', 'data', 'crystalPhotos.ts'), 'utf8');
  const matches = [...photosSource.matchAll(/:\s*'(\/src\/assets\/wireframes\/[^']+\.svg)'/g)];
  for (const match of matches) {
    const rel = match[1].replace(/^\//, '');
    if (!fs.existsSync(path.join(distDir, rel))) {
      errors.push(`Missing bundled crystal wireframe SVG in dist: ${rel}`);
    }
    const id = path.basename(rel, '.svg');
    const swirlRel = `src/assets/swirl/${id}.webp`;
    if (!fs.existsSync(path.join(distDir, swirlRel))) {
      errors.push(`Missing bundled crystal swirl WebP in dist: ${swirlRel}`);
    }
  }
  if (matches.length !== 65) {
    errors.push(`Expected 65 crystal wireframe mappings, found ${matches.length}.`);
  }

  // 4. Verify archived studio photo bank stays out of dist/ while preserved in repo
  const archiveDir = path.join(ROOT, 'archive', 'studio-photo-bank');
  if (fs.existsSync(archiveDir)) {
    const archivedJpgs = fs.readdirSync(archiveDir).filter((f) => /\.jpe?g$/i.test(f));
    if (archivedJpgs.length !== 65) {
      errors.push(`Expected 65 archived studio photos in archive/studio-photo-bank/, found ${archivedJpgs.length}.`);
    }
  } else {
    errors.push('Archived photo bank directory archive/studio-photo-bank/ is missing.');
  }
  if (fs.existsSync(path.join(distDir, 'archive'))) {
    errors.push('Archived photo bank must NOT be bundled into dist/archive.');
  }
  if (fs.existsSync(path.join(distDir, 'src', 'assets', 'images'))) {
    errors.push('Legacy studio JPEGs in src/assets/images must NOT be bundled into dist.');
  }

  // 5. Verify PWA manifest & icons exist in dist/
  for (const asset of ['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png']) {
    if (!fs.existsSync(path.join(distDir, asset))) {
      errors.push(`Missing PWA asset in dist: ${asset}`);
    }
  }
}

if (errors.length > 0) {
  console.error('Verification failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

console.log('Zero-Google & offline asset verification passed (0 Google deps, 0 external font/API refs, 65/65 wireframe SVGs + 65/65 swirl WebPs bundled, 65 archived photos excluded from dist).');
