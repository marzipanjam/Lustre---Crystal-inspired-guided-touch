import { ColorMode, CrystalPalette, ThemeSeed } from '../types';

export interface ThemeTokenSet {
  surface: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceElevated: string;
  onSurface: string;
  onSurfaceMuted: string;
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  outlineSubtle: string;
  outlineStrong: string;
  dotColor: string;
  glow: string;
}

export interface BrutalistPalette {
  light: ThemeTokenSet;
  dark: ThemeTokenSet;
}

export interface ThemeSeedPreset {
  id: ThemeSeed;
  index: string;
  label: string;
  description: string;
  swatches: [string, string, string];
  palette?: BrutalistPalette;
}

export const THEME_PRESETS: ThemeSeedPreset[] = [
  {
    id: 'bone-void',
    index: '01',
    label: 'Bone & Void',
    description: 'Stark high-contrast monochrome',
    swatches: ['#050505', '#F2EFE9', '#7A766E'],
    palette: {
      light: {
        surface: '#F5F2EB',
        surfaceContainer: '#EAE5DB',
        surfaceContainerHigh: '#DFD9CC',
        surfaceElevated: '#FAF8F3',
        onSurface: '#0A0A0A',
        onSurfaceMuted: '#524E47',
        primary: '#0A0A0A',
        onPrimary: '#F5F2EB',
        primaryContainer: '#E2DDD2',
        onPrimaryContainer: '#0A0A0A',
        secondary: '#3D3A34',
        outlineSubtle: 'rgba(10, 10, 10, 0.16)',
        outlineStrong: 'rgba(10, 10, 10, 0.48)',
        dotColor: 'rgba(10, 10, 10, 0.16)',
        glow: 'rgba(10, 10, 10, 0.06)',
      },
      dark: {
        surface: '#050505',
        surfaceContainer: '#0F0F0E',
        surfaceContainerHigh: '#191917',
        surfaceElevated: '#0B0B0A',
        onSurface: '#F2EFE9',
        onSurfaceMuted: '#9E998F',
        primary: '#F2EFE9',
        onPrimary: '#050505',
        primaryContainer: '#1F1E1C',
        onPrimaryContainer: '#F2EFE9',
        secondary: '#BEB8AD',
        outlineSubtle: 'rgba(242, 239, 233, 0.16)',
        outlineStrong: 'rgba(242, 239, 233, 0.46)',
        dotColor: 'rgba(242, 239, 233, 0.16)',
        glow: 'rgba(242, 239, 233, 0.08)',
      },
    },
  },
  {
    id: 'monochrome-red',
    index: '02',
    label: 'Monochrome Red',
    description: 'Crimson dot-matrix signal',
    swatches: ['#080404', '#E03A3A', '#F2D6D6'],
    palette: {
      light: {
        surface: '#FAF5F5',
        surfaceContainer: '#F1E6E6',
        surfaceContainerHigh: '#E6D6D6',
        surfaceElevated: '#FFFDFD',
        onSurface: '#1A0808',
        onSurfaceMuted: '#693B3B',
        primary: '#C42424',
        onPrimary: '#FFFFFF',
        primaryContainer: '#F7DCDC',
        onPrimaryContainer: '#4D0A0A',
        secondary: '#8F2929',
        outlineSubtle: 'rgba(196, 36, 36, 0.18)',
        outlineStrong: 'rgba(196, 36, 36, 0.5)',
        dotColor: 'rgba(196, 36, 36, 0.2)',
        glow: 'rgba(196, 36, 36, 0.1)',
      },
      dark: {
        surface: '#080404',
        surfaceContainer: '#140909',
        surfaceContainerHigh: '#210F0F',
        surfaceElevated: '#100707',
        onSurface: '#F5E1E1',
        onSurfaceMuted: '#B88484',
        primary: '#E03A3A',
        onPrimary: '#0D0202',
        primaryContainer: '#330E0E',
        onPrimaryContainer: '#FFD9D9',
        secondary: '#F07575',
        outlineSubtle: 'rgba(224, 58, 58, 0.22)',
        outlineStrong: 'rgba(224, 58, 58, 0.55)',
        dotColor: 'rgba(224, 58, 58, 0.22)',
        glow: 'rgba(224, 58, 58, 0.12)',
      },
    },
  },
  {
    id: 'warm-amber',
    index: '03',
    label: 'Warm Amber',
    description: 'Nixie filament & CRT warmth',
    swatches: ['#0A0703', '#F2A63B', '#F5E1BA'],
    palette: {
      light: {
        surface: '#FAF6EE',
        surfaceContainer: '#EFE8D8',
        surfaceContainerHigh: '#E3D9C3',
        surfaceElevated: '#FFFCF6',
        onSurface: '#1F160A',
        onSurfaceMuted: '#6E5531',
        primary: '#B86B0A',
        onPrimary: '#FFFDF8',
        primaryContainer: '#F5E3C2',
        onPrimaryContainer: '#472600',
        secondary: '#8F5914',
        outlineSubtle: 'rgba(184, 107, 10, 0.2)',
        outlineStrong: 'rgba(184, 107, 10, 0.5)',
        dotColor: 'rgba(184, 107, 10, 0.22)',
        glow: 'rgba(184, 107, 10, 0.1)',
      },
      dark: {
        surface: '#0A0703',
        surfaceContainer: '#171006',
        surfaceContainerHigh: '#241A0A',
        surfaceElevated: '#120C05',
        onSurface: '#F5E1BA',
        onSurfaceMuted: '#BA9B68',
        primary: '#F2A63B',
        onPrimary: '#170E00',
        primaryContainer: '#362308',
        onPrimaryContainer: '#FFE6BF',
        secondary: '#D98E26',
        outlineSubtle: 'rgba(242, 166, 59, 0.22)',
        outlineStrong: 'rgba(242, 166, 59, 0.52)',
        dotColor: 'rgba(242, 166, 59, 0.2)',
        glow: 'rgba(242, 166, 59, 0.12)',
      },
    },
  },
  {
    id: 'phosphor-green',
    index: '04',
    label: 'Phosphor Green',
    description: 'Oscilloscope trace monochrome',
    swatches: ['#030905', '#3CE674', '#CCF2D5'],
    palette: {
      light: {
        surface: '#F2F8F3',
        surfaceContainer: '#E2EEE5',
        surfaceContainerHigh: '#D3E3D7',
        surfaceElevated: '#FAFDFB',
        onSurface: '#081C0E',
        onSurfaceMuted: '#366144',
        primary: '#137A3A',
        onPrimary: '#F7FCF8',
        primaryContainer: '#CBEAD4',
        onPrimaryContainer: '#053819',
        secondary: '#1F6338',
        outlineSubtle: 'rgba(19, 122, 58, 0.2)',
        outlineStrong: 'rgba(19, 122, 58, 0.5)',
        dotColor: 'rgba(19, 122, 58, 0.22)',
        glow: 'rgba(19, 122, 58, 0.1)',
      },
      dark: {
        surface: '#030905',
        surfaceContainer: '#09140D',
        surfaceContainerHigh: '#102116',
        surfaceElevated: '#06100A',
        onSurface: '#CCF2D5',
        onSurfaceMuted: '#72AD82',
        primary: '#3CE674',
        onPrimary: '#021709',
        primaryContainer: '#0B3318',
        onPrimaryContainer: '#D4FFE1',
        secondary: '#69DB8E',
        outlineSubtle: 'rgba(60, 230, 116, 0.22)',
        outlineStrong: 'rgba(60, 230, 116, 0.52)',
        dotColor: 'rgba(60, 230, 116, 0.2)',
        glow: 'rgba(60, 230, 116, 0.11)',
      },
    },
  },
  {
    id: 'blueprint-blue',
    index: '05',
    label: 'Blueprint Blue',
    description: 'Cyanotype drafting grid',
    swatches: ['#060E1C', '#4A9EFF', '#D6E4FA'],
    palette: {
      light: {
        surface: '#F2F6FC',
        surfaceContainer: '#E2EAF6',
        surfaceContainerHigh: '#D3DFEF',
        surfaceElevated: '#FAFBFD',
        onSurface: '#081B38',
        onSurfaceMuted: '#3B5985',
        primary: '#1459B8',
        onPrimary: '#FFFFFF',
        primaryContainer: '#D2E2FA',
        onPrimaryContainer: '#062657',
        secondary: '#2B5B9E',
        outlineSubtle: 'rgba(20, 89, 184, 0.2)',
        outlineStrong: 'rgba(20, 89, 184, 0.5)',
        dotColor: 'rgba(20, 89, 184, 0.22)',
        glow: 'rgba(20, 89, 184, 0.1)',
      },
      dark: {
        surface: '#060E1C',
        surfaceContainer: '#0B182E',
        surfaceContainerHigh: '#122442',
        surfaceElevated: '#091426',
        onSurface: '#D6E4FA',
        onSurfaceMuted: '#7EA0D1',
        primary: '#4A9EFF',
        onPrimary: '#031229',
        primaryContainer: '#102B52',
        onPrimaryContainer: '#D6E8FF',
        secondary: '#7DB8FF',
        outlineSubtle: 'rgba(74, 158, 255, 0.22)',
        outlineStrong: 'rgba(74, 158, 255, 0.54)',
        dotColor: 'rgba(74, 158, 255, 0.22)',
        glow: 'rgba(74, 158, 255, 0.12)',
      },
    },
  },
  {
    id: 'ultraviolet-crt',
    index: '06',
    label: 'Ultraviolet CRT',
    description: 'Deep violet esoteric phosphor',
    swatches: ['#08050F', '#A772FF', '#E5D8FA'],
    palette: {
      light: {
        surface: '#F7F4FC',
        surfaceContainer: '#ECE5F6',
        surfaceContainerHigh: '#DFD4EF',
        surfaceElevated: '#FDFBFE',
        onSurface: '#1B0F33',
        onSurfaceMuted: '#5C4682',
        primary: '#6432B8',
        onPrimary: '#FFFFFF',
        primaryContainer: '#E6D9F8',
        onPrimaryContainer: '#2A0F5C',
        secondary: '#6944A6',
        outlineSubtle: 'rgba(100, 50, 184, 0.19)',
        outlineStrong: 'rgba(100, 50, 184, 0.5)',
        dotColor: 'rgba(100, 50, 184, 0.2)',
        glow: 'rgba(100, 50, 184, 0.1)',
      },
      dark: {
        surface: '#08050F',
        surfaceContainer: '#120C1F',
        surfaceContainerHigh: '#1D1430',
        surfaceElevated: '#0E0919',
        onSurface: '#E5D8FA',
        onSurfaceMuted: '#9E85C9',
        primary: '#A772FF',
        onPrimary: '#130626',
        primaryContainer: '#2D1A4D',
        onPrimaryContainer: '#EEDFFF',
        secondary: '#C09BFF',
        outlineSubtle: 'rgba(167, 114, 255, 0.22)',
        outlineStrong: 'rgba(167, 114, 255, 0.52)',
        dotColor: 'rgba(167, 114, 255, 0.22)',
        glow: 'rgba(167, 114, 255, 0.12)',
      },
    },
  },
  {
    id: 'oxidized-rust',
    index: '07',
    label: 'Oxidized Rust',
    description: 'Verdigris patina & terracotta',
    swatches: ['#0C0908', '#D46D47', '#5CA396'],
    palette: {
      light: {
        surface: '#F7F2EE',
        surfaceContainer: '#ECE3DC',
        surfaceContainerHigh: '#E0D3C9',
        surfaceElevated: '#FCF9F7',
        onSurface: '#211511',
        onSurfaceMuted: '#6A4E43',
        primary: '#9E4424',
        onPrimary: '#FFFBF9',
        primaryContainer: '#F2DDD3',
        onPrimaryContainer: '#421708',
        secondary: '#2E6E64',
        outlineSubtle: 'rgba(158, 68, 36, 0.18)',
        outlineStrong: 'rgba(46, 110, 100, 0.5)',
        dotColor: 'rgba(46, 110, 100, 0.22)',
        glow: 'rgba(212, 109, 71, 0.1)',
      },
      dark: {
        surface: '#0C0908',
        surfaceContainer: '#171210',
        surfaceContainerHigh: '#241C18',
        surfaceElevated: '#130E0C',
        onSurface: '#EADAD2',
        onSurfaceMuted: '#A88F84',
        primary: '#D46D47',
        onPrimary: '#1A0802',
        primaryContainer: '#361B12',
        onPrimaryContainer: '#FCDED2',
        secondary: '#5CA396',
        outlineSubtle: 'rgba(212, 109, 71, 0.22)',
        outlineStrong: 'rgba(92, 163, 150, 0.52)',
        dotColor: 'rgba(92, 163, 150, 0.22)',
        glow: 'rgba(212, 109, 71, 0.11)',
      },
    },
  },
  {
    id: 'thermal-paper',
    index: '08',
    label: 'Thermal Paper',
    description: 'High-contrast sepia receipt',
    swatches: ['#EFEADF', '#5A462C', '#C7A977'],
    palette: {
      light: {
        surface: '#EFEADF',
        surfaceContainer: '#E4DDD0',
        surfaceContainerHigh: '#D7CEBE',
        surfaceElevated: '#F6F2E9',
        onSurface: '#1E1B16',
        onSurfaceMuted: '#63594B',
        primary: '#5A462C',
        onPrimary: '#F7F3EA',
        primaryContainer: '#DFD4BF',
        onPrimaryContainer: '#261B0D',
        secondary: '#7A603E',
        outlineSubtle: 'rgba(30, 27, 22, 0.18)',
        outlineStrong: 'rgba(90, 70, 44, 0.52)',
        dotColor: 'rgba(90, 70, 44, 0.2)',
        glow: 'rgba(90, 70, 44, 0.08)',
      },
      dark: {
        surface: '#14120F',
        surfaceContainer: '#1F1C17',
        surfaceContainerHigh: '#2B261F',
        surfaceElevated: '#1A1713',
        onSurface: '#E8E1D3',
        onSurfaceMuted: '#A89E8B',
        primary: '#C7A977',
        onPrimary: '#1A140B',
        primaryContainer: '#332A1C',
        onPrimaryContainer: '#F5E7CE',
        secondary: '#D9C096',
        outlineSubtle: 'rgba(232, 225, 211, 0.18)',
        outlineStrong: 'rgba(199, 169, 119, 0.5)',
        dotColor: 'rgba(199, 169, 119, 0.2)',
        glow: 'rgba(199, 169, 119, 0.1)',
      },
    },
  },
  {
    id: 'system-dynamic',
    index: '09',
    label: 'System Dynamic',
    description: 'Matches wallpaper / OS accent',
    swatches: ['#0A0A0A', '#888888', '#F4F4F4'],
  },
  {
    id: 'dynamic-crystal',
    index: '10',
    label: 'Dynamic Crystal',
    description: 'Shifts gently with active stone',
    swatches: ['#C88496', '#7A689C', '#B8894A'],
  },
];

export function migrateLegacyThemeSeed(raw: unknown): ThemeSeed {
  if (typeof raw !== 'string') return 'bone-void';
  const validIds = new Set<string>(THEME_PRESETS.map((p) => p.id));
  if (validIds.has(raw)) return raw as ThemeSeed;
  // Seamless migration from previous Lustre theme identifiers
  if (raw === 'dynamic') return 'dynamic-crystal';
  if (raw === 'rose-sage') return 'bone-void';
  if (raw === 'amethyst-sand') return 'ultraviolet-crt';
  if (raw === 'amber-obsidian') return 'warm-amber';
  return 'bone-void';
}

function adaptCrystalPalette(p: CrystalPalette, colorMode: ColorMode): ThemeTokenSet {
  const src = colorMode === 'dark' ? p.dark : p.light;
  if (colorMode === 'dark') {
    return {
      surface: '#070707',
      surfaceContainer: '#111112',
      surfaceContainerHigh: '#1B1B1D',
      surfaceElevated: '#0C0C0D',
      onSurface: '#F2EFE9',
      onSurfaceMuted: '#A8A29C',
      primary: src.primary,
      onPrimary: '#080808',
      primaryContainer: src.primaryContainer,
      onPrimaryContainer: src.onPrimaryContainer,
      secondary: src.primary,
      outlineSubtle: 'rgba(242, 239, 233, 0.16)',
      outlineStrong: src.primary,
      dotColor: 'rgba(242, 239, 233, 0.16)',
      glow: src.glow,
    };
  }
  return {
    surface: src.surface,
    surfaceContainer: src.surfaceContainer,
    surfaceContainerHigh: src.surfaceContainerHigh,
    surfaceElevated: '#FFFFFF',
    onSurface: '#121010',
    onSurfaceMuted: '#574E50',
    primary: src.primary,
    onPrimary: '#FFFFFF',
    primaryContainer: src.primaryContainer,
    onPrimaryContainer: src.onPrimaryContainer,
    secondary: src.primary,
    outlineSubtle: 'rgba(18, 16, 16, 0.16)',
    outlineStrong: src.primary,
    dotColor: 'rgba(18, 16, 16, 0.15)',
    glow: src.glow,
  };
}

function getSystemDynamicTokens(colorMode: ColorMode): ThemeTokenSet {
  const supportsAccent =
    typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
      ? CSS.supports('color', 'AccentColor')
      : false;

  if (colorMode === 'dark') {
    const accent = supportsAccent ? 'AccentColor' : '#EDEDED';
    const accentText = supportsAccent ? 'AccentColorText' : '#050505';
    return {
      surface: '#050505',
      surfaceContainer: '#111111',
      surfaceContainerHigh: '#1B1B1B',
      surfaceElevated: '#0B0B0B',
      onSurface: '#F4F4F4',
      onSurfaceMuted: '#9F9F9F',
      primary: accent,
      onPrimary: accentText,
      primaryContainer: '#1F1F1F',
      onPrimaryContainer: '#F4F4F4',
      secondary: accent,
      outlineSubtle: 'rgba(244, 244, 244, 0.16)',
      outlineStrong: accent,
      dotColor: 'rgba(244, 244, 244, 0.16)',
      glow: 'rgba(244, 244, 244, 0.08)',
    };
  }

  const accent = supportsAccent ? 'AccentColor' : '#141414';
  const accentText = supportsAccent ? 'AccentColorText' : '#FAFAFA';
  return {
    surface: '#FAFAFA',
    surfaceContainer: '#EFEFEF',
    surfaceContainerHigh: '#E3E3E3',
    surfaceElevated: '#FFFFFF',
    onSurface: '#0A0A0A',
    onSurfaceMuted: '#525252',
    primary: accent,
    onPrimary: accentText,
    primaryContainer: '#E7E7E7',
    onPrimaryContainer: '#0A0A0A',
    secondary: accent,
    outlineSubtle: 'rgba(10, 10, 10, 0.16)',
    outlineStrong: accent,
    dotColor: 'rgba(10, 10, 10, 0.16)',
    glow: 'rgba(10, 10, 10, 0.06)',
  };
}

export function applyMaterialYouTheme(
  seed: ThemeSeed,
  colorMode: ColorMode,
  activeCardPalette?: CrystalPalette
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  if (colorMode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.setAttribute('data-theme', seed);

  let tokens: ThemeTokenSet;
  if (seed === 'system-dynamic') {
    tokens = getSystemDynamicTokens(colorMode);
  } else if (seed === 'dynamic-crystal' && activeCardPalette) {
    tokens = adaptCrystalPalette(activeCardPalette, colorMode);
  } else {
    const preset = THEME_PRESETS.find((p) => p.id === seed) ?? THEME_PRESETS[0];
    const pal = preset.palette ?? THEME_PRESETS[0].palette!;
    tokens = colorMode === 'dark' ? pal.dark : pal.light;
  }

  root.style.setProperty('--surface', tokens.surface);
  root.style.setProperty('--surface-container', tokens.surfaceContainer);
  root.style.setProperty('--surface-container-high', tokens.surfaceContainerHigh);
  root.style.setProperty('--surface-elevated', tokens.surfaceElevated);
  root.style.setProperty('--on-surface', tokens.onSurface);
  root.style.setProperty('--on-surface-muted', tokens.onSurfaceMuted);
  root.style.setProperty('--primary', tokens.primary);
  root.style.setProperty('--on-primary', tokens.onPrimary);
  root.style.setProperty('--primary-container', tokens.primaryContainer);
  root.style.setProperty('--on-primary-container', tokens.onPrimaryContainer);
  root.style.setProperty('--secondary', tokens.secondary);
  root.style.setProperty('--outline-subtle', tokens.outlineSubtle);
  root.style.setProperty('--outline-strong', tokens.outlineStrong);
  root.style.setProperty('--dot-color', tokens.dotColor);
  root.style.setProperty('--glow-tint', tokens.glow);

  // Sync browser/Android status bar theme-color meta tag
  const existingMeta = document.querySelector('meta[name="theme-color"]:not([media])');
  if (existingMeta) {
    existingMeta.setAttribute('content', tokens.surface);
  } else {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = tokens.surface;
    document.head.appendChild(meta);
  }
}
