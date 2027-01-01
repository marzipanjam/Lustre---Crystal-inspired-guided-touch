export type ChakraId =
  | 'earth-star'
  | 'root'
  | 'sacral'
  | 'solar-plexus'
  | 'heart'
  | 'higher-heart'
  | 'throat'
  | 'alta-major'
  | 'third-eye'
  | 'crown'
  | 'causal'
  | 'soul-star'
  | 'stellar-gateway';

export type MeridianId =
  | 'kidney'
  | 'spleen'
  | 'liver'
  | 'heart'
  | 'pericardium'
  | 'lung'
  | 'ren-mai'
  | 'du-mai';

export type ConstraintCategory = 'none' | 'no-hands' | 'no-mouth' | 'sensory';
export type IntensityLevel = 'featherlight' | 'grounding' | 'restorative';
export type BodyArea =
  | 'feet-ankles'
  | 'spine-back'
  | 'abdomen-sacrum'
  | 'chest-sternum'
  | 'arms-hands'
  | 'neck-throat'
  | 'face-head';

export type CrystalShape =
  | 'prism'
  | 'cluster'
  | 'cabochon'
  | 'blade'
  | 'tumbled'
  | 'raw';

export type ThemeSeed =
  | 'bone-void'
  | 'monochrome-red'
  | 'warm-amber'
  | 'phosphor-green'
  | 'blueprint-blue'
  | 'ultraviolet-crt'
  | 'oxidized-rust'
  | 'thermal-paper'
  | 'system-dynamic'
  | 'dynamic-crystal';

export type ColorMode = 'light' | 'dark';
export type CrystalVisualStyle = 'wireframe' | 'swirl';
export type SoundscapeType = 'off' | 'rain' | 'bowls' | 'ocean' | 'drone';
export type AppTab = 'home' | 'deck' | 'journeys' | 'library' | 'journal' | 'references';

export interface ChakraDefinition {
  id: ChakraId;
  number: number;
  name: string;
  sanskritOrTraditional: string;
  location: string;
  tier: 'Sub-Personal' | 'Core Seven' | 'Extended & Transpersonal';
  accentLight: string;
  accentDark: string;
  summary: string;
  referenceIds: string[];
}

export interface MeridianDefinition {
  id: MeridianId;
  name: string;
  chineseName: string;
  elementOrVessel: string;
  anatomicalPath: string;
  somaticTheme: string;
}

export interface CrystalPalette {
  light: {
    surface: string;
    surfaceContainer: string;
    surfaceContainerHigh: string;
    surfaceElevated: string;
    primary: string;
    primaryContainer: string;
    onPrimaryContainer: string;
    glow: string;
  };
  dark: {
    surface: string;
    surfaceContainer: string;
    surfaceContainerHigh: string;
    surfaceElevated: string;
    primary: string;
    primaryContainer: string;
    onPrimaryContainer: string;
    glow: string;
  };
}

export interface StoneRitual {
  placement: string;
  durationMinutes: number;
  groundingNote?: string;
  steps: string[];
  affirmation: string;
}

export interface CrystalCard {
  id: string;
  stoneName: string;
  mineralClass: string;
  chakraId: ChakraId;
  secondaryChakraIds?: ChakraId[];
  meridianIds: MeridianId[];
  energyTrainPathway: string;
  somaticQuality: string;
  poeticTitle: string;
  prompt: string;
  breathCue: string;
  constraint: string | null;
  constraintCategory: ConstraintCategory;
  intensity: IntensityLevel;
  bodyAreas: BodyArea[];
  suggestedMinutes: number;
  referenceIds: string[];
  lineageNote: string;
  stoneRitual: StoneRitual;
  imageUrl?: string;
  crystalVisual: {
    shape: CrystalShape;
    primaryHex: string;
    secondaryHex: string;
    highlightHex: string;
    veinHex?: string;
  };
  palette: CrystalPalette;
  isCustom?: boolean;
}

export interface JourneyArc {
  id: string;
  title: string;
  subtitle: string;
  energeticProgression: string;
  estimatedMinutes: number;
  cardIds: string[];
  swapEachCard: boolean;
}

export interface ReferenceEntry {
  id: string;
  authors: string;
  title: string;
  subtitle?: string;
  publisher: string;
  year: string;
  isbn?: string;
  category: 'Crystal Healing' | '13-Chakra Subtle Anatomy' | 'TCM Stone Medicine';
  scopeNote: string;
}

export interface ReflectionEntry {
  id: string;
  createdAt: string;
  stoneId: string;
  stoneName: string;
  chakraId: ChakraId;
  partnersLabel: string;
  journeyTitle?: string;
  note: string;
}

export interface BoundaryFilters {
  chakraId: ChakraId | 'all';
  meridianId: MeridianId | 'all';
  intensities: IntensityLevel[];
  constraintFilter: 'all' | 'include-constraints' | 'only-constraints' | 'standard-only';
  excludedAreas: BodyArea[];
}

export interface SessionState {
  mode: 'open' | 'guided' | 'journey';
  phase: 'idle' | 'active' | 'swap' | 'complete';
  activeJourneyId: string | null;
  deckCardIds: string[];
  turnIndex: number;
  totalTurns: number;
  participants: string[];
  giverIndex: number;
  receiverIndex: number;
  swapEnabled: boolean;
}

export interface LocalArchiveData {
  version: number;
  userName: string;
  partnerNames: string[];
  desiredTouchAreas: BodyArea[];
  themeSeed: ThemeSeed;
  colorMode: ColorMode;
  crystalVisualStyle: CrystalVisualStyle;
  soundscape: SoundscapeType;
  soundVolume: number;
  hapticsEnabled: boolean;
  partnerA: string;
  partnerB: string;
  ownedStoneIds: string[];
  favoriteIds: string[];
  boundaries: BoundaryFilters;
  customCards: CrystalCard[];
  reflections: ReflectionEntry[];
}
