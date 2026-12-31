# Lustre

A private, 100% offline 13-chakra crystal & TCM meridian connection studio built with React, Vite, Tailwind CSS, and Capacitor Android — with **zero Google runtime dependencies**.

- **65 bundled macro studio crystal photographs** (optimized to crisp 720×720 JPEGs — ~3.7 MB total)
- **Self-hosted typography** (`Cormorant Garamond` & `Plus Jakarta Sans` bundled locally via `@fontsource`)
- **Zero runtime dependencies on Google** (no `@google/genai`, no Firebase, no Google Play Services, no Google Fonts CDN, no analytics)
- **Zero network permission** in the compiled Android APK (`android.permission.INTERNET` is stripped and verified in CI)
- **Local-only data** (reflections, partner names, favorites, and custom cards remain exclusively in device `localStorage`, with JSON backup export/import)

## Automated Android APK Builds (GitHub Actions)

Every push to GitHub automatically runs `.github/workflows/build-android-apk.yml`:

1. Installs dependencies and runs TypeScript checks (`npm run lint`).
2. Builds the web bundle (`npm run build`).
3. Verifies zero Google dependencies, zero external font/API URLs, and all 65 bundled crystal photos (`node scripts/verify-zero-google.mjs`).
4. Generates a fresh Capacitor 9 Android project, strips `INTERNET` permission and `com.google.gms:google-services`, applies Lustre icons (including Material You Android 13+ monochrome themed icons) and DayNight splash screens (`node scripts/setup-android.mjs`).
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
