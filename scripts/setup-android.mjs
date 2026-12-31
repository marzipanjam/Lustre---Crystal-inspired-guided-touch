import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const ANDROID_DIR = path.join(ROOT, 'android');
const APP_DIR = path.join(ANDROID_DIR, 'app');
const MAIN_DIR = path.join(APP_DIR, 'src', 'main');
const RES_DIR = path.join(MAIN_DIR, 'res');
const ASSETS_DIR = path.join(ROOT, 'android-assets');

if (!fs.existsSync(ANDROID_DIR)) {
  console.error('Error: android/ directory not found. Run "npx cap add android" first.');
  process.exit(1);
}

const rawVersionCode = process.env.APP_VERSION_CODE ?? '1';
const parsedVersionCode = Number.parseInt(rawVersionCode, 10);
const versionCode = Number.isInteger(parsedVersionCode) && parsedVersionCode > 0 ? parsedVersionCode : 1;
const versionName = (process.env.APP_VERSION_NAME ?? '1.0.0').replace(/[^0-9A-Za-z._-]/g, '');

// 1. Harden AndroidManifest.xml: remove INTERNET permission & disable cloud auto-backup
const manifestPath = path.join(MAIN_DIR, 'AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');
manifest = manifest.replace(
  /\s*<uses-permission\s+android:name="android\.permission\.INTERNET"\s*\/>/g,
  ''
);
manifest = manifest.replace(/android:allowBackup="true"/g, 'android:allowBackup="false"');
fs.writeFileSync(manifestPath, manifest, 'utf8');

// 2. Remove Google Services Gradle plugin classpath from root android/build.gradle
const rootGradlePath = path.join(ANDROID_DIR, 'build.gradle');
let rootGradle = fs.readFileSync(rootGradlePath, 'utf8');
rootGradle = rootGradle.replace(
  /\s*classpath\s+['"]com\.google\.gms:google-services:[^'"]+['"]\s*/g,
  '\n'
);
fs.writeFileSync(rootGradlePath, rootGradle, 'utf8');

// 3. Configure android/app/build.gradle: strip google-services block, set version, safe release config, optional signing
const appGradlePath = path.join(APP_DIR, 'build.gradle');
let appGradle = fs.readFileSync(appGradlePath, 'utf8');

// Strip optional google-services.json apply block
appGradle = appGradle.replace(
  /\s*try\s*\{\s*def\s+servicesJSON[\s\S]*?catch\s*\([^)]*\)\s*\{[\s\S]*?\}\s*/g,
  '\n'
);

// Ensure release APK does not strip Capacitor JS bridge classes
appGradle = appGradle.replace(
  /(release\s*\{[\s\S]*?)minifyEnabled\s+true/,
  '$1minifyEnabled false'
);

// Stamp dynamic versionCode and versionName for CI builds
appGradle = appGradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
appGradle = appGradle.replace(/versionName\s+["'][^"']+["']/, `versionName "${versionName}"`);

// Inject conditional release signingConfig backed by env vars (idempotent)
if (!appGradle.includes('ANDROID_KEYSTORE_PATH')) {
  const signingBlock = `
    signingConfigs {
        release {
            def ksPath = System.getenv("ANDROID_KEYSTORE_PATH")
            if (ksPath) {
                storeFile file(ksPath)
                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias System.getenv("ANDROID_KEY_ALIAS")
                keyPassword System.getenv("ANDROID_KEY_PASSWORD")
            }
        }
    }
`;
  appGradle = appGradle.replace(
    /buildTypes\s*\{\s*release\s*\{/,
    `${signingBlock}\n    buildTypes {\n        release {\n            if (System.getenv("ANDROID_KEYSTORE_PATH")) {\n                signingConfig signingConfigs.release\n            }`
  );
}

fs.writeFileSync(appGradlePath, appGradle, 'utf8');

// 4. Tune gradle.properties for fast, deterministic CI builds
const gradlePropsPath = path.join(ANDROID_DIR, 'gradle.properties');
let gradleProps = fs.existsSync(gradlePropsPath) ? fs.readFileSync(gradlePropsPath, 'utf8') : '';
const ensureProp = (key, value) => {
  const re = new RegExp(`^${key.replace(/\./g, '\\.')}=.*$`, 'm');
  if (re.test(gradleProps)) {
    gradleProps = gradleProps.replace(re, `${key}=${value}`);
  } else {
    gradleProps = `${gradleProps.trimEnd()}\n${key}=${value}\n`;
  }
};
ensureProp('org.gradle.jvmargs', '-Xmx2048m -Dfile.encoding=UTF-8');
ensureProp('org.gradle.parallel', 'true');
ensureProp('org.gradle.caching', 'true');
ensureProp('android.useAndroidX', 'true');
fs.writeFileSync(gradlePropsPath, `${gradleProps.trim()}\n`, 'utf8');

// 5. Copy pre-rendered Lustre mipmap launcher icons & Material You monochrome icons
const densities = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];
for (const density of densities) {
  const srcDir = path.join(ASSETS_DIR, `mipmap-${density}`);
  const dstDir = path.join(RES_DIR, `mipmap-${density}`);
  if (!fs.existsSync(srcDir)) continue;
  fs.mkdirSync(dstDir, { recursive: true });
  for (const file of fs.readdirSync(srcDir)) {
    fs.copyFileSync(path.join(srcDir, file), path.join(dstDir, file));
  }
}

// 6. Write adaptive icon XMLs (with Material You monochrome themed layer)
const anyDpiDir = path.join(RES_DIR, 'mipmap-anydpi-v26');
fs.mkdirSync(anyDpiDir, { recursive: true });
const adaptiveIconXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
`;
fs.writeFileSync(path.join(anyDpiDir, 'ic_launcher.xml'), adaptiveIconXml, 'utf8');
fs.writeFileSync(path.join(anyDpiDir, 'ic_launcher_round.xml'), adaptiveIconXml, 'utf8');

// 7. Write adaptive icon background color & app display strings
const valuesDir = path.join(RES_DIR, 'values');
const valuesNightDir = path.join(RES_DIR, 'values-night');
fs.mkdirSync(valuesDir, { recursive: true });
fs.mkdirSync(valuesNightDir, { recursive: true });

fs.writeFileSync(
  path.join(valuesDir, 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#F5ECE9</color>
</resources>
`,
  'utf8'
);

const stringsPath = path.join(valuesDir, 'strings.xml');
fs.writeFileSync(
  stringsPath,
  `<?xml version='1.0' encoding='utf-8'?>
<resources>
    <string name="app_name">Lustre</string>
    <string name="title_activity_main">Lustre</string>
    <string name="package_name">app.lustre.studio</string>
    <string name="custom_url_scheme">app.lustre.studio</string>
</resources>
`,
  'utf8'
);

// 8. Copy light & dark splash screens and configure DayNight styles (zero white flash in dark mode)
const drawableDir = path.join(RES_DIR, 'drawable');
const drawableNightDir = path.join(RES_DIR, 'drawable-night');
fs.mkdirSync(drawableDir, { recursive: true });
fs.mkdirSync(drawableNightDir, { recursive: true });
fs.copyFileSync(path.join(ASSETS_DIR, 'splash-light.png'), path.join(drawableDir, 'splash.png'));
fs.copyFileSync(path.join(ASSETS_DIR, 'splash-dark.png'), path.join(drawableNightDir, 'splash.png'));

fs.writeFileSync(
  path.join(valuesDir, 'styles.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="colorPrimary">#935362</item>
        <item name="colorPrimaryDark">#FAF6F5</item>
        <item name="colorAccent">#935362</item>
        <item name="android:windowBackground">#FAF6F5</item>
        <item name="android:statusBarColor">#FAF6F5</item>
        <item name="android:navigationBarColor">#FAF6F5</item>
        <item name="android:windowLightStatusBar">true</item>
    </style>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">#FAF6F5</item>
        <item name="android:statusBarColor">#FAF6F5</item>
        <item name="android:navigationBarColor">#FAF6F5</item>
        <item name="android:windowLightStatusBar">true</item>
    </style>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
        <item name="windowSplashScreenBackground">#FAF6F5</item>
        <item name="android:statusBarColor">#FAF6F5</item>
        <item name="android:navigationBarColor">#FAF6F5</item>
        <item name="android:windowLightStatusBar">true</item>
    </style>
</resources>
`,
  'utf8'
);

fs.writeFileSync(
  path.join(valuesNightDir, 'styles.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="colorPrimary">#E7B2BE</item>
        <item name="colorPrimaryDark">#171314</item>
        <item name="colorAccent">#E7B2BE</item>
        <item name="android:windowBackground">#171314</item>
        <item name="android:statusBarColor">#171314</item>
        <item name="android:navigationBarColor">#171314</item>
        <item name="android:windowLightStatusBar">false</item>
    </style>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">#171314</item>
        <item name="android:statusBarColor">#171314</item>
        <item name="android:navigationBarColor">#171314</item>
        <item name="android:windowLightStatusBar">false</item>
    </style>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
        <item name="windowSplashScreenBackground">#171314</item>
        <item name="android:statusBarColor">#171314</item>
        <item name="android:navigationBarColor">#171314</item>
        <item name="android:windowLightStatusBar">false</item>
    </style>
</resources>
`,
  'utf8'
);

// 9. Remove legacy splash drawables so DayNight drawable/splash.png is used everywhere
for (const entry of fs.readdirSync(RES_DIR)) {
  if (entry.startsWith('drawable-land-') || entry.startsWith('drawable-port-')) {
    fs.rmSync(path.join(RES_DIR, entry), { recursive: true, force: true });
  }
}

// 10. Strict self-check: ensure zero Google Services and zero INTERNET permission remain
const checks = [
  { file: manifestPath, label: 'AndroidManifest.xml', forbidden: /android\.permission\.INTERNET|com\.google\.android\.gms|firebase/i },
  { file: rootGradlePath, label: 'android/build.gradle', forbidden: /com\.google\.gms|google-services|firebase/i },
  { file: appGradlePath, label: 'android/app/build.gradle', forbidden: /com\.google\.gms|google-services|firebase|com\.google\.android\.gms/i },
];
for (const check of checks) {
  const text = fs.readFileSync(check.file, 'utf8');
  if (check.forbidden.test(text)) {
    console.error(`Zero-Google verification failed in ${check.label} (matched ${check.forbidden}).`);
    process.exit(1);
  }
}

console.log(`Android project configured cleanly: Lustre v${versionName} (code ${versionCode}) — zero Google Services, zero INTERNET permission.`);
