import { ColorMode, CrystalPalette, ThemeSeed } from '../types';

export interface ThemeSeedPreset {
  id: ThemeSeed;
  label: string;
  description: string;
  swatches: [string, string, string];
  palette?: CrystalPalette;
}

export const THEME_PRESETS: ThemeSeedPreset[] = [
  {
    id: 'dynamic',
    label: 'Dynamic Crystal',
    description: 'Tonal palette shifts softly with the active crystal',
    swatches: ['#C88496', '#7A689C', '#B8894A'],
  },
  {
    id: 'rose-sage',
    label: 'Rose Quartz & Sage',
    description: 'Soft blush rose paired with serene botanical sage',
    swatches: ['#FAF6F5', '#935362', '#687B6C'],
    palette: {
      light: {
        surface: '#FAF6F5',
        surfaceContainer: '#F2EAE8',
        surfaceContainerHigh: '#E8DDDA',
        surfaceElevated: '#FFFDFC',
        primary: '#935362',
        primaryContainer: '#F5DCE1',
        onPrimaryContainer: '#3E1520',
        glow: 'rgba(147, 83, 98, 0.16)',
      },
      dark: {
        surface: '#171314',
        surfaceContainer: '#221C1E',
        surfaceContainerHigh: '#2E2629',
        surfaceElevated: '#261F22',
        primary: '#E7B2BE',
        primaryContainer: '#562A36',
        onPrimaryContainer: '#FCE4E9',
        glow: 'rgba(231, 178, 190, 0.14)',
      },
    },
  },
  {
    id: 'amethyst-sand',
    label: 'Amethyst & Warm Sand',
    description: 'Dusty twilight plum balanced with quiet linen warmth',
    swatches: ['#F8F5FA', '#725385', '#B99F84'],
    palette: {
      light: {
        surface: '#F8F5FA',
        surfaceContainer: '#EFEAF3',
        surfaceContainerHigh: '#E4DCEB',
        surfaceElevated: '#FDFCFE',
        primary: '#725385',
        primaryContainer: '#EADDF4',
        onPrimaryContainer: '#2E1A3D',
        glow: 'rgba(114, 83, 133, 0.16)',
      },
      dark: {
        surface: '#151218',
        surfaceContainer: '#201B24',
        surfaceContainerHigh: '#2C2532',
        surfaceElevated: '#241F29',
        primary: '#D4B6E8',
        primaryContainer: '#493259',
        onPrimaryContainer: '#F3E6FC',
        glow: 'rgba(212, 182, 232, 0.15)',
      },
    },
  },
  {
    id: 'amber-obsidian',
    label: 'Amber & Obsidian',
    description: 'Honeyed resin warmth against deep volcanic stillness',
    swatches: ['#F9F6F1', '#95612D', '#3D352E'],
    palette: {
      light: {
        surface: '#F9F6F1',
        surfaceContainer: '#F0EAE0',
        surfaceContainerHigh: '#E5DDD0',
        surfaceElevated: '#FFFEFB',
        primary: '#95612D',
        primaryContainer: '#F5E2CC',
        onPrimaryContainer: '#3B230A',
        glow: 'rgba(149, 97, 45, 0.16)',
      },
      dark: {
        surface: '#141210',
        surfaceContainer: '#1F1B18',
        surfaceContainerHigh: '#2B2621',
        surfaceElevated: '#231F1B',
        primary: '#E6B885',
        primaryContainer: '#543718',
        onPrimaryContainer: '#FAE8D4',
        glow: 'rgba(230, 184, 133, 0.14)',
      },
    },
  },
];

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

  const preset = THEME_PRESETS.find((p) => p.id === seed);
  const chosenPalette =
    seed === 'dynamic' && activeCardPalette
      ? activeCardPalette
      : preset?.palette ?? THEME_PRESETS[1].palette!;

  const tokens = colorMode === 'dark' ? chosenPalette.dark : chosenPalette.light;

  root.style.setProperty('--surface', tokens.surface);
  root.style.setProperty('--surface-container', tokens.surfaceContainer);
  root.style.setProperty('--surface-container-high', tokens.surfaceContainerHigh);
  root.style.setProperty('--surface-elevated', tokens.surfaceElevated);
  root.style.setProperty('--primary', tokens.primary);
  root.style.setProperty('--primary-container', tokens.primaryContainer);
  root.style.setProperty('--on-primary-container', tokens.onPrimaryContainer);
  root.style.setProperty('--glow-tint', tokens.glow);
}
