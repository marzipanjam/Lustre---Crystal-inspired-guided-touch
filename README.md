# Lustre

A private, 100% offline 13-chakra crystal & TCM meridian connection studio built with React, Vite, Tailwind CSS, and Capacitor Android — with **zero Google runtime dependencies**.

- **Dual crystal visual styles** (switchable in Settings):
  - **65 bundled 3-color vector wireframe SVGs** (~199 KB total) with fixed per-stone mineral colors (gradients where appropriate), pure `#000000` inner void, and 50 px outer diecuts filled with the exact RGB average of each stone's 3 colors — rendered with no black square background
  - **65 processed B&W + 3-color macro swirl WebPs** (~0.83 MB total) derived directly from the archived macro photographs with transparent backgrounds, high-contrast black-and-white facets, and each stone's 3-color mineral swirl gradient
- **Dot-matrix crystal glyph** used as the Lustre logo on the home screen and header, PWA icons, Android adaptive/monochrome icons, and DayNight splash screens
- **10 dual-mode Retro / esoteric-brutalist themes** (Light & Dark toggle on all 10 = 20 palettes): *Bone & Void*, *Monochrome Red*, *Warm Amber*, *Phosphor Green*, *Blueprint Blue*, *Ultraviolet CRT*, *Oxidized Rust*, *Thermal Paper*, *System Dynamic* (CSS `AccentColor` + system light/dark), and *Dynamic Crystal*
- **Self-hosted typography** (`Cormorant Garamond`, `IBM Plex Mono`, & `Plus Jakarta Sans` bundled locally via `@fontsource`)
- **Archived studio photo bank**: Original 65 macro studio JPEGs are preserved in `archive/studio-photo-bank/` for GitHub pushes and excluded from the built web bundle and Android APK
- **Zero runtime dependencies on Google** (no `@google/genai`, no Firebase, no Google Play Services, no Google Fonts CDN, no analytics)
- **Zero network permission** in the compiled Android APK (`android.permission.INTERNET` is stripped and verified in CI)
- **Local-only data** (reflections, partner names, favorites, and custom cards remain exclusively in device `localStorage`, with JSON backup export/import)

## Automated Android APK Builds (GitHub Actions)

Every push to GitHub automatically runs `.github/workflows/build-android-apk.yml`:

1. Installs dependencies and runs TypeScript checks (`npm run lint`).
2. Builds the web bundle (`npm run build`).
3. Verifies zero Google dependencies, zero external font/API URLs, all 65 wireframe SVGs + 65 swirl WebPs, and exclusion of `archive/studio-photo-bank/` from `dist/` (`node scripts/verify-zero-google.mjs`).
4. Generates a fresh Capacitor 9 Android project, strips `INTERNET` permission and `com.google.gms:google-services`, applies dot-matrix crystal glyph icons (including Material You Android 13+ themed icons) and DayNight splash screens (`node scripts/setup-android.mjs`).
5. Compiles a signed, directly installable `.apk` and verifies its SHA-256 checksum and permissions.
6. Uploads the APK as:
   - A **GitHub Releases** asset under **`latest`** (on pushes to `main`/`master`) — **direct raw `.apk` download for 1-tap installation on Android phones** (no ZIP extraction needed).
   - A **GitHub Actions Artifact** on every branch push and pull request.

### Installing on Your Android Device

1. Open your GitHub repository on your Android phone and go to **Releases → Latest**.
2. Tap the `Lustre-v*.apk` file to download it directly.
3. Open the downloaded file and approve installation from your browser or file manager if prompted.

### Optional: Permanent Release Signing Key

Out of the box, CI builds an installable debug-signed APK with **zero setup required**. If you want to sign production release APKs with your own permanent key (recommended for seamless in-place updates over time), add these 4 repository secrets under **Settings → Secrets and variables → Actions**:

| Secret | Description |
| --- | --- |
| `KEYSTORE_BASE64` | Base64-encoded `.jks`/`.keystore` file (`base64 -w 0 release.keystore`) |
| `KEYSTORE_PASSWORD` | Password for the keystore |
| `KEY_ALIAS` | Key alias inside the keystore |
| `KEY_PASSWORD` | Password for the key alias |

## Local Development

```bash
npm install
npm run dev
```

### Local Verification & Android Sync

```bash
npm run lint
npm run build
node scripts/verify-zero-google.mjs

# Optional (requires Node.js 24+, Java 21 + Android SDK 37):
npx cap add android
npm run android:sync
```

## Exporting & Backups

All personal data lives strictly on-device. Use the JSON export/import controls inside the app to back up or transfer your sanctuary archive between devices.
