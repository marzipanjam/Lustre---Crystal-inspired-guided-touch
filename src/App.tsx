import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Heart,
  Home,
  Layers,
  Library,
  PenLine,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  AppTab,
  BodyArea,
  BoundaryFilters,
  ColorMode,
  CrystalCard,
  CrystalVisualStyle,
  JourneyArc,
  LocalArchiveData,
  ReflectionEntry,
  SessionState,
  SoundscapeType,
  ThemeSeed,
} from './types';
import { BUILT_IN_CRYSTALS } from './data/crystals';
import { JOURNEY_ARCS } from './data/journeys';
import { CHAKRAS, getChakraById } from './data/references';
import { applyMaterialYouTheme, migrateLegacyThemeSeed } from './utils/themes';
import { soundEngine } from './utils/soundEngine';
import { triggerHaptic } from './utils/haptics';
import { HomeView } from './components/HomeView';
import { CrystalFlipCard } from './components/CrystalFlipCard';
import { StoneRitualModal } from './components/StoneRitualModal';
import { SensoryPanel } from './components/SensoryDrawer';
import { GuidedSessionModal } from './components/GuidedSessionModal';
import { JourneysView } from './components/JourneysView';
import { LibraryView } from './components/LibraryView';
import { JournalView } from './components/JournalView';
import { ReferencesView } from './components/ReferencesView';
import { ReflectionModal } from './components/ReflectionModal';
import { ChakraSymbol } from './components/ChakraSymbol';
import { CrystalDotGlyph } from './components/CrystalDotGlyph';
import { CrystalVisualContext } from './context/CrystalVisualContext';

const STORAGE_KEY = 'lustre-personal-sanctuary-v1';

const DEFAULT_BOUNDARIES: BoundaryFilters = {
  chakraId: 'all',
  meridianId: 'all',
  intensities: ['featherlight', 'grounding', 'restorative'],
  constraintFilter: 'all',
  excludedAreas: [],
};

const DEFAULT_ARCHIVE: LocalArchiveData = {
  version: 2,
  userName: '',
  partnerNames: [],
  desiredTouchAreas: [],
  themeSeed: 'bone-void',
  colorMode: 'dark',
  crystalVisualStyle: 'wireframe',
  soundscape: 'off',
  soundVolume: 0.42,
  hapticsEnabled: true,
  partnerA: 'Partner One',
  partnerB: 'Partner Two',
  ownedStoneIds: [],
  favoriteIds: ['rose-quartz'],
  boundaries: DEFAULT_BOUNDARIES,
  customCards: [],
  reflections: [],
};

function loadArchive(): LocalArchiveData {
  if (typeof window === 'undefined') return DEFAULT_ARCHIVE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ARCHIVE;
    const parsed = JSON.parse(raw) as Partial<LocalArchiveData>;
    const legacyPartners =
      Array.isArray(parsed.partnerNames)
        ? parsed.partnerNames
        : parsed.partnerB && parsed.partnerB !== 'Partner Two'
          ? [parsed.partnerB]
          : [];
    const legacyUser =
      typeof parsed.userName === 'string'
        ? parsed.userName
        : parsed.partnerA && parsed.partnerA !== 'Partner One'
          ? parsed.partnerA
          : '';

    return {
      ...DEFAULT_ARCHIVE,
      ...parsed,
      themeSeed: migrateLegacyThemeSeed(parsed.themeSeed),
      crystalVisualStyle: parsed.crystalVisualStyle === 'swirl' ? 'swirl' : 'wireframe',
      userName: legacyUser,
      partnerNames: legacyPartners,
      desiredTouchAreas: Array.isArray(parsed.desiredTouchAreas) ? parsed.desiredTouchAreas : [],
      boundaries: {
        ...DEFAULT_BOUNDARIES,
        ...(parsed.boundaries ?? {}),
      },
      ownedStoneIds: Array.isArray(parsed.ownedStoneIds) ? parsed.ownedStoneIds : [],
      favoriteIds: Array.isArray(parsed.favoriteIds) ? parsed.favoriteIds : [],
      customCards: Array.isArray(parsed.customCards) ? parsed.customCards : [],
      reflections: Array.isArray(parsed.reflections) ? parsed.reflections : [],
    };
  } catch {
    return DEFAULT_ARCHIVE;
  }
}

/**
 * Computes draw weight for a crystal based on the user's desired touch areas.
 * Matching areas receive 4x weighting (plus a gentle bonus for multi-area overlap).
 */
function getCardDrawWeight(card: CrystalCard, desiredAreas: BodyArea[]): number {
  if (desiredAreas.length === 0) return 1;
  const matches = card.bodyAreas.filter((area) => desiredAreas.includes(area)).length;
  return matches > 0 ? 1 + matches * 3 : 1;
}

function pickWeightedIndex(
  cards: CrystalCard[],
  desiredAreas: BodyArea[],
  excludeIndex?: number
): number {
  if (cards.length <= 1) return 0;
  const entries = cards
    .map((card, index) => ({
      index,
      weight: index === excludeIndex ? 0 : getCardDrawWeight(card, desiredAreas),
    }))
    .filter((entry) => entry.weight > 0);

  const totalWeight = entries.reduce((sum, e) => sum + e.weight, 0);
  if (totalWeight <= 0) return 0;

  let roll = Math.random() * totalWeight;
  for (const entry of entries) {
    roll -= entry.weight;
    if (roll <= 0) return entry.index;
  }
  return entries[entries.length - 1].index;
}

function sampleWeightedUniqueIds(
  pool: CrystalCard[],
  count: number,
  desiredAreas: BodyArea[]
): string[] {
  const remaining = [...pool];
  const chosen: string[] = [];
  const target = Math.min(count, remaining.length);

  for (let i = 0; i < target; i++) {
    const pickedIdx = pickWeightedIndex(remaining, desiredAreas);
    chosen.push(remaining[pickedIdx].id);
    remaining.splice(pickedIdx, 1);
  }
  return chosen;
}

function formatParticipantsLabel(userName: string, partnerNames: string[]): string {
  const self = userName.trim();
  const partners = partnerNames.map((p) => p.trim()).filter(Boolean);
  const all = [self, ...partners].filter(Boolean);
  if (all.length === 0) return 'Partner One & Partner Two';
  if (all.length === 1) return all[0];
  if (all.length === 2) return `${all[0]} & ${all[1]}`;
  return `${all.slice(0, -1).join(', ')} & ${all[all.length - 1]}`;
}

export default function App() {
  const [archive, setArchive] = useState<LocalArchiveData>(() => loadArchive());
  const [activeTab, setActiveTab] = useState<AppTab>('home');

  // Deck state — default starting crystal is Rose Quartz
  const [deckIndex, setDeckIndex] = useState(() => {
    const idx = BUILT_IN_CRYSTALS.findIndex((c) => c.id === 'rose-quartz');
    return idx >= 0 ? idx : 0;
  });
  const [cardDirection, setCardDirection] = useState(1);
  const [isFlipped, setIsFlipped] = useState(false);

  // Session state (Open vs Guided Turn-Based vs Curated Journey)
  const [session, setSession] = useState<SessionState>({
    mode: 'open',
    phase: 'idle',
    activeJourneyId: null,
    deckCardIds: [],
    turnIndex: 0,
    totalTurns: 4,
    participants: ['Partner One', 'Partner Two'],
    giverIndex: 0,
    receiverIndex: 1,
    swapEnabled: true,
  });

  // Modals & Drawers
  const [showMobileSensory, setShowMobileSensory] = useState(false);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [ritualCard, setRitualCard] = useState<CrystalCard | null>(null);
  const [reflectionTarget, setReflectionTarget] = useState<CrystalCard | null>(null);
  const [highlightedRefId, setHighlightedRefId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const allCrystals = useMemo(
    () => [...BUILT_IN_CRYSTALS, ...archive.customCards],
    [archive.customCards]
  );

  // Apply comfort & boundary filters for open deck
  const filteredOpenDeck = useMemo(() => {
    const b = archive.boundaries;
    return allCrystals.filter((card) => {
      if (b.chakraId !== 'all' && card.chakraId !== b.chakraId) return false;
      if (b.meridianId !== 'all' && !card.meridianIds.includes(b.meridianId)) return false;
      if (!b.intensities.includes(card.intensity)) return false;
      if (b.constraintFilter === 'only-constraints' && card.constraintCategory === 'none') {
        return false;
      }
      if (b.constraintFilter === 'standard-only' && card.constraintCategory !== 'none') {
        return false;
      }
      if (
        b.excludedAreas.length > 0 &&
        card.bodyAreas.some((area) => b.excludedAreas.includes(area))
      ) {
        return false;
      }
      return true;
    });
  }, [allCrystals, archive.boundaries]);

  // Active card resolution
  const activeDeck = useMemo(() => {
    if (session.mode !== 'open' && session.deckCardIds.length > 0) {
      return session.deckCardIds
        .map((id) => allCrystals.find((c) => c.id === id))
        .filter((c): c is CrystalCard => Boolean(c));
    }
    return filteredOpenDeck;
  }, [session.mode, session.deckCardIds, allCrystals, filteredOpenDeck]);

  const safeIndex =
    activeDeck.length === 0
      ? 0
      : session.mode !== 'open'
        ? Math.min(session.turnIndex, activeDeck.length - 1)
        : deckIndex % activeDeck.length;

  const currentCard: CrystalCard | undefined = activeDeck[safeIndex];
  const featuredHomeCard =
    currentCard ?? allCrystals.find((c) => c.id === 'rose-quartz') ?? allCrystals[0];

  const participantsLabel = formatParticipantsLabel(archive.userName, archive.partnerNames);

  // Persist archive to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(archive));
    } catch {
      // Ignore storage restrictions
    }
  }, [archive]);

  // Sync Material You theme tokens & dark mode class
  useEffect(() => {
    applyMaterialYouTheme(archive.themeSeed, archive.colorMode, featuredHomeCard?.palette);
  }, [archive.themeSeed, archive.colorMode, featuredHomeCard]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  // Profile & Somatic Touch Weighting Handlers
  const handleUpdateProfile = (userName: string, partnerNames: string[]) => {
    setArchive((prev) => ({
      ...prev,
      userName,
      partnerNames,
      partnerA: userName || 'Partner One',
      partnerB: partnerNames[0] || 'Partner Two',
    }));
    showToast(`Welcome, ${userName}. Saved privately on this device.`);
  };

  const handleToggleDesiredArea = (area: BodyArea) => {
    setArchive((prev) => {
      const exists = prev.desiredTouchAreas.includes(area);
      const next = exists
        ? prev.desiredTouchAreas.filter((a) => a !== area)
        : [...prev.desiredTouchAreas, area];
      return { ...prev, desiredTouchAreas: next };
    });
  };

  const handleClearDesiredAreas = () => {
    setArchive((prev) => ({ ...prev, desiredTouchAreas: [] }));
  };

  // Soundscape handlers
  const handleSoundscapeChange = (next: SoundscapeType) => {
    setArchive((prev) => ({ ...prev, soundscape: next }));
    soundEngine.setSoundscape(next, archive.soundVolume);
  };

  const handleVolumeChange = (v: number) => {
    setArchive((prev) => ({ ...prev, soundVolume: v }));
    soundEngine.setVolume(v);
  };

  const handleThemeSeedChange = (seed: ThemeSeed) => {
    setArchive((prev) => ({ ...prev, themeSeed: seed }));
  };

  const handleColorModeChange = (mode: ColorMode) => {
    setArchive((prev) => ({ ...prev, colorMode: mode }));
  };

  const handleCrystalVisualStyleChange = (style: CrystalVisualStyle) => {
    setArchive((prev) => ({ ...prev, crystalVisualStyle: style }));
  };

  const handleToggleHaptics = () => {
    setArchive((prev) => {
      const next = !prev.hapticsEnabled;
      if (next) triggerHaptic(true, 'tap');
      return { ...prev, hapticsEnabled: next };
    });
  };

  const handleToggleFavorite = (cardId: string) => {
    setArchive((prev) => {
      const exists = prev.favoriteIds.includes(cardId);
      const next = exists
        ? prev.favoriteIds.filter((id) => id !== cardId)
        : [...prev.favoriteIds, cardId];
      return { ...prev, favoriteIds: next };
    });
  };

  const handleSetOwned = (cardId: string, owned: boolean) => {
    setArchive((prev) => {
      const exists = prev.ownedStoneIds.includes(cardId);
      if (owned && !exists) {
        return { ...prev, ownedStoneIds: [...prev.ownedStoneIds, cardId] };
      }
      if (!owned && exists) {
        return { ...prev, ownedStoneIds: prev.ownedStoneIds.filter((id) => id !== cardId) };
      }
      return prev;
    });
  };

  const handleToggleOwned = (cardId: string) => {
    const owned = archive.ownedStoneIds.includes(cardId);
    handleSetOwned(cardId, !owned);
  };

  // Open Deck Navigation & Weighted Random Draw
  const goToNextOpenCard = () => {
    if (activeDeck.length <= 1) return;
    triggerHaptic(archive.hapticsEnabled, 'tap');
    setCardDirection(1);
    setIsFlipped(false);
    setDeckIndex((idx) => (idx + 1) % activeDeck.length);
  };

  const goToPrevOpenCard = () => {
    if (activeDeck.length <= 1) return;
    triggerHaptic(archive.hapticsEnabled, 'tap');
    setCardDirection(-1);
    setIsFlipped(false);
    setDeckIndex((idx) => (idx - 1 + activeDeck.length) % activeDeck.length);
  };

  const handleShuffleDraw = (navigateToDeck = false) => {
    const pool = filteredOpenDeck.length > 0 ? filteredOpenDeck : allCrystals;
    if (pool.length === 0) return;

    triggerHaptic(archive.hapticsEnabled, 'flip');
    const nextIdx = pickWeightedIndex(
      pool,
      archive.desiredTouchAreas,
      navigateToDeck ? undefined : safeIndex
    );

    if (navigateToDeck) {
      setSession((s) => ({ ...s, mode: 'open', phase: 'idle', activeJourneyId: null }));
      setActiveTab('deck');
    }

    setCardDirection(1);
    setIsFlipped(false);
    setDeckIndex(nextIdx);

    if (archive.desiredTouchAreas.length > 0) {
      const drawn = pool[nextIdx];
      if (drawn && drawn.bodyAreas.some((a) => archive.desiredTouchAreas.includes(a))) {
        showToast(`${drawn.stoneName} drawn — aligned with where you asked to be touched.`);
      }
    }
  };

  const handleJumpToCard = (cardId: string) => {
    setSession((s) => ({ ...s, mode: 'open', phase: 'idle', activeJourneyId: null }));
    setIsFlipped(false);
    setActiveTab('deck');

    const idxInFiltered = filteredOpenDeck.findIndex((c) => c.id === cardId);
    if (idxInFiltered >= 0) {
      setDeckIndex(idxInFiltered);
    } else {
      setArchive((prev) => ({ ...prev, boundaries: DEFAULT_BOUNDARIES }));
      const idxInAll = allCrystals.findIndex((c) => c.id === cardId);
      setDeckIndex(idxInAll >= 0 ? idxInAll : 0);
      showToast('Comfort filters relaxed to display this crystal.');
    }
  };

  // Guided Turn-Based Session Launch (supports multiple partners + weighted touch selection)
  const handleStartGuidedSession = (config: {
    userName: string;
    partnerNames: string[];
    participants: string[];
    turns: number;
    firstGiverIndex: number;
    swapEnabled: boolean;
    focus: 'all' | 'grounding-heart' | 'upper-transpersonal';
  }) => {
    setArchive((prev) => ({
      ...prev,
      userName: config.userName || prev.userName,
      partnerNames: config.partnerNames,
      partnerA: config.participants[0] || 'Partner One',
      partnerB: config.participants[1] || 'Partner Two',
    }));

    const pool = filteredOpenDeck.filter((c) => {
      const num = getChakraById(c.chakraId).number;
      if (config.focus === 'grounding-heart') return num <= 6;
      if (config.focus === 'upper-transpersonal') return num >= 7;
      return true;
    });

    const usable = pool.length > 0 ? pool : filteredOpenDeck;
    const pickedIds = sampleWeightedUniqueIds(usable, config.turns, archive.desiredTouchAreas);
    const totalPeople = config.participants.length;
    const giverIdx = config.firstGiverIndex % totalPeople;
    const receiverIdx = (giverIdx + 1) % totalPeople;

    setShowSessionModal(false);
    setIsFlipped(false);
    setActiveTab('deck');
    setSession({
      mode: 'guided',
      phase: 'active',
      activeJourneyId: null,
      deckCardIds: pickedIds,
      turnIndex: 0,
      totalTurns: pickedIds.length,
      participants: config.participants,
      giverIndex: giverIdx,
      receiverIndex: receiverIdx,
      swapEnabled: config.swapEnabled,
    });
    soundEngine.playGentleChime('soft');
  };

  // Curated Multi-Card Journey Launch
  const handleLaunchJourney = (journey: JourneyArc, swapEnabled: boolean) => {
    const excluded = archive.boundaries.excludedAreas;
    const safeIds = journey.cardIds.filter((id) => {
      const found = allCrystals.find((c) => c.id === id);
      if (!found) return false;
      if (excluded.length === 0) return true;
      return !found.bodyAreas.some((area) => excluded.includes(area));
    });

    const finalIds = safeIds.length > 0 ? safeIds : journey.cardIds;
    const activePartners = archive.partnerNames.map((p) => p.trim()).filter(Boolean);
    const participants = [
      archive.userName.trim() || archive.partnerA || 'Partner One',
      ...(activePartners.length > 0 ? activePartners : [archive.partnerB || 'Partner Two']),
    ];

    setIsFlipped(false);
    setActiveTab('deck');
    setSession({
      mode: 'journey',
      phase: 'active',
      activeJourneyId: journey.id,
      deckCardIds: finalIds,
      turnIndex: 0,
      totalTurns: finalIds.length,
      participants,
      giverIndex: 0,
      receiverIndex: participants.length > 1 ? 1 : 0,
      swapEnabled,
    });
    soundEngine.playGentleChime('soft');
  };

  // Advance Turn in Guided Session / Journey with Multi-Partner Rotation
  const handleCompleteTurn = () => {
    const isLast = session.turnIndex >= session.totalTurns - 1;
    if (isLast) {
      soundEngine.playGentleChime('complete');
      triggerHaptic(archive.hapticsEnabled, 'complete');
      setSession((prev) => ({ ...prev, phase: 'complete' }));
      return;
    }

    if (session.swapEnabled) {
      soundEngine.playGentleChime('swap');
      triggerHaptic(archive.hapticsEnabled, 'swap');
      setSession((prev) => {
        const len = Math.max(1, prev.participants.length);
        const nextGiver = (prev.giverIndex + 1) % len;
        const nextReceiver = len > 1 ? (nextGiver + 1) % len : 0;
        return {
          ...prev,
          phase: 'swap',
          giverIndex: nextGiver,
          receiverIndex: nextReceiver,
        };
      });
    } else {
      triggerHaptic(archive.hapticsEnabled, 'tap');
      setCardDirection(1);
      setIsFlipped(false);
      setSession((prev) => ({
        ...prev,
        turnIndex: prev.turnIndex + 1,
      }));
    }
  };

  const handleContinueAfterSwap = () => {
    triggerHaptic(archive.hapticsEnabled, 'tap');
    setCardDirection(1);
    setIsFlipped(false);
    setSession((prev) => ({
      ...prev,
      phase: 'active',
      turnIndex: prev.turnIndex + 1,
    }));
  };

  const handleEndSession = () => {
    triggerHaptic(archive.hapticsEnabled, 'tap');
    setIsFlipped(false);
    setSession((prev) => ({
      ...prev,
      mode: 'open',
      phase: 'idle',
      activeJourneyId: null,
      deckCardIds: [],
      turnIndex: 0,
    }));
  };

  const handleSaveReflection = (note: string) => {
    const target = reflectionTarget ?? currentCard ?? allCrystals[0];
    if (!target) return;

    const activeJourney = session.activeJourneyId
      ? JOURNEY_ARCS.find((j) => j.id === session.activeJourneyId)
      : undefined;

    const entry: ReflectionEntry = {
      id: `ref-${Date.now()}`,
      createdAt: new Date().toISOString(),
      stoneId: target.id,
      stoneName: target.stoneName,
      chakraId: target.chakraId,
      partnersLabel: participantsLabel,
      journeyTitle: activeJourney?.title,
      note,
    };

    setArchive((prev) => ({
      ...prev,
      reflections: [entry, ...prev.reflections],
    }));
    setReflectionTarget(null);
    showToast('Reflection saved privately on this device.');
  };

  const handleExportArchive = () => {
    const blob = new Blob([JSON.stringify(archive, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lustre-sanctuary-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Personal sanctuary backup exported.');
  };

  const handleImportArchive = (rawJson: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<LocalArchiveData>;
      if (!parsed || typeof parsed !== 'object') {
        return {
          ok: false,
          message: 'Could not read backup file. Please choose a valid Lustre JSON export.',
        };
      }
      setArchive((prev) => ({
        ...prev,
        ...parsed,
        themeSeed: migrateLegacyThemeSeed(parsed.themeSeed ?? prev.themeSeed),
        crystalVisualStyle:
          parsed.crystalVisualStyle === 'swirl' || parsed.crystalVisualStyle === 'wireframe'
            ? parsed.crystalVisualStyle
            : prev.crystalVisualStyle,
        userName: typeof parsed.userName === 'string' ? parsed.userName : prev.userName,
        partnerNames: Array.isArray(parsed.partnerNames) ? parsed.partnerNames : prev.partnerNames,
        desiredTouchAreas: Array.isArray(parsed.desiredTouchAreas)
          ? parsed.desiredTouchAreas
          : prev.desiredTouchAreas,
        boundaries: {
          ...DEFAULT_BOUNDARIES,
          ...(parsed.boundaries ?? {}),
        },
        ownedStoneIds: Array.isArray(parsed.ownedStoneIds) ? parsed.ownedStoneIds : prev.ownedStoneIds,
        favoriteIds: Array.isArray(parsed.favoriteIds) ? parsed.favoriteIds : prev.favoriteIds,
        customCards: Array.isArray(parsed.customCards) ? parsed.customCards : prev.customCards,
        reflections: Array.isArray(parsed.reflections) ? parsed.reflections : prev.reflections,
      }));
      return { ok: true, message: 'Personal sanctuary backup restored successfully.' };
    } catch {
      return { ok: false, message: 'Invalid JSON file. No existing notes were changed.' };
    }
  };

  const activeJourney = session.activeJourneyId
    ? JOURNEY_ARCS.find((j) => j.id === session.activeJourneyId)
    : undefined;

  const giverName = session.participants[session.giverIndex] ?? 'Partner One';
  const receiverName = session.participants[session.receiverIndex] ?? 'Partner Two';

  const favoriteCards = useMemo(
    () => allCrystals.filter((c) => archive.favoriteIds.includes(c.id)),
    [allCrystals, archive.favoriteIds]
  );

  // Desktop nav places Home in the balanced visual center of the navigation bar
  const desktopNavItems: { id: AppTab; label: string }[] = [
    { id: 'deck', label: 'Deck' },
    { id: 'journeys', label: 'Journeys' },
    { id: 'library', label: 'Library' },
    { id: 'home', label: 'Home' },
    { id: 'journal', label: 'Journal' },
    { id: 'references', label: 'References' },
  ];

  // Mobile bottom bar places Home in the exact middle slot (3 of 5)
  const mobileTabItems: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'deck', label: 'Deck', icon: <Layers className="w-[21px] h-[21px]" /> },
    { id: 'journeys', label: 'Journeys', icon: <Compass className="w-[21px] h-[21px]" /> },
    { id: 'home', label: 'Home', icon: <Home className="w-[21px] h-[21px]" /> },
    { id: 'library', label: 'Library', icon: <Library className="w-[21px] h-[21px]" /> },
    { id: 'journal', label: 'Journal', icon: <Heart className="w-[21px] h-[21px]" /> },
  ];

  return (
    <CrystalVisualContext.Provider value={archive.crystalVisualStyle}>
    <div className="min-h-screen flex flex-col bg-[var(--surface)] text-[var(--on-surface)]">
      {/* ==================== TOP BAR ==================== */}
      <header className="sticky top-0 z-30 h-[56px] md:h-[64px] bg-[var(--surface)]/92 backdrop-blur-md border-b border-[var(--outline-subtle)]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic(archive.hapticsEnabled, 'tap');
              setActiveTab('home');
            }}
            className="font-serif-display text-2xl md:text-[28px] font-medium tracking-tight text-[var(--on-surface)] whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <CrystalDotGlyph size={20} className="text-[var(--primary)] shrink-0" />
            <span>Lustre</span>
            <span className="font-mono-tech text-[10px] text-[var(--on-surface-muted)] hidden sm:inline self-baseline">
              XIII
            </span>
          </button>

          {/* Zone 2: Desktop Single-Line Text Nav Links */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
            {desktopNavItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic(archive.hapticsEnabled, 'tap');
                    setActiveTab(item.id);
                  }}
                  className={`relative py-2 font-mono-tech text-xs uppercase tracking-[0.06em] whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'text-[var(--on-surface)]'
                      : 'text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-underline"
                      className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[var(--primary)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action (Desktop) / Compact Actions (Mobile) */}
          <div className="flex items-center gap-2 shrink-0">
            {session.mode !== 'open' ? (
              <button
                type="button"
                onClick={handleEndSession}
                className="hidden md:inline-flex min-h-[40px] px-4 py-2 border border-[var(--outline-strong)] bg-[var(--surface-container)] text-[var(--on-surface)] font-mono-tech text-[11px] uppercase tracking-[0.06em] whitespace-nowrap shrink-0 hover:bg-[var(--surface-container-high)] transition-colors"
              >
                End Session
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(archive.hapticsEnabled, 'tap');
                  setShowSessionModal(true);
                }}
                className="hidden md:inline-flex min-h-[40px] px-5 py-2 border border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)] font-mono-tech text-[11px] uppercase tracking-[0.06em] font-medium whitespace-nowrap shrink-0 hover:opacity-90 active:scale-[0.99] transition-all"
              >
                Begin Session
              </button>
            )}

            {/* Mobile References Shortcut */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic(archive.hapticsEnabled, 'tap');
                setActiveTab('references');
              }}
              aria-label="Open published references and sources"
              className={`md:hidden min-h-[44px] min-w-[44px] border flex items-center justify-center transition-colors ${
                activeTab === 'references'
                  ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'border-[var(--outline-subtle)] bg-[var(--surface-container)] text-[var(--on-surface-muted)]'
              }`}
            >
              <BookOpen className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>

            {/* Mobile Atmosphere & Comfort Sheet Trigger */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic(archive.hapticsEnabled, 'tap');
                setShowMobileSensory(true);
              }}
              aria-label="Open soundscapes, themes, and comfort settings"
              className="md:hidden min-h-[44px] min-w-[44px] border border-[var(--outline-subtle)] bg-[var(--surface-container)] text-[var(--on-surface)] flex items-center justify-center"
            >
              {archive.soundscape !== 'off' ? (
                <Volume2 className="w-[18px] h-[18px] text-[var(--primary)]" strokeWidth={1.6} />
              ) : (
                <SlidersHorizontal className="w-[18px] h-[18px]" strokeWidth={1.6} />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ==================== MAIN CONTENT CANVAS ==================== */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:py-10">
        {activeTab === 'home' && (
          <HomeView
            userName={archive.userName}
            partnerNames={archive.partnerNames}
            desiredTouchAreas={archive.desiredTouchAreas}
            allCrystals={allCrystals}
            hapticsEnabled={archive.hapticsEnabled}
            onUpdateProfile={handleUpdateProfile}
            onToggleDesiredArea={handleToggleDesiredArea}
            onClearDesiredAreas={handleClearDesiredAreas}
            onDrawWeightedCard={() => handleShuffleDraw(true)}
            onOpenDeck={() => setActiveTab('deck')}
            onOpenGuidedSession={() => setShowSessionModal(true)}
          />
        )}

        {activeTab === 'deck' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* PRIMARY SANCTUARY STAGE */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-6">
              {session.mode !== 'open' ? (
                <div className="max-w-[460px] mx-auto flex items-center justify-between gap-3 border-b border-[var(--outline-subtle)] pb-2.5">
                  <div className="min-w-0">
                    <p className="font-mono-tech text-[11px] uppercase tracking-[0.06em] text-[var(--primary)] truncate">
                      {activeJourney ? activeJourney.title : 'Guided Partner Session'}
                    </p>
                    <p className="font-mono-tech text-[11px] text-[var(--on-surface-muted)]">
                      {String(Math.min(session.turnIndex + 1, session.totalTurns)).padStart(2, '0')} / {String(session.totalTurns).padStart(2, '0')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleEndSession}
                    className="md:hidden min-h-[38px] px-3 border border-[var(--outline-subtle)] bg-[var(--surface-container)] text-[var(--on-surface)] font-mono-tech text-[11px] uppercase whitespace-nowrap"
                  >
                    End
                  </button>
                </div>
              ) : (
                <div className="max-w-[460px] mx-auto flex items-center justify-between gap-3">
                  <div className="font-mono-tech text-[11px] text-[var(--on-surface-muted)]">
                    {activeDeck.length > 0
                      ? `${String(safeIndex + 1).padStart(2, '0')} / ${String(activeDeck.length).padStart(2, '0')} crystals`
                      : '00 matching boundaries'}
                    {archive.desiredTouchAreas.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('home')}
                        className="ml-2 text-[var(--primary)] hover:underline"
                      >
                        · Touch weighted
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(archive.hapticsEnabled, 'tap');
                        setShowMobileSensory(true);
                      }}
                      className="hidden md:inline-flex lg:hidden min-h-[38px] px-3 border border-[var(--outline-subtle)] bg-[var(--surface-container)] text-[var(--on-surface)] font-mono-tech text-[11px] items-center gap-1.5 whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--primary)]" />
                      Themes
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(archive.hapticsEnabled, 'tap');
                        setShowSessionModal(true);
                      }}
                      className="md:hidden min-h-[38px] px-3 border border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)] font-mono-tech text-[11px] flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Guided
                    </button>
                  </div>
                </div>
              )}

              {/* PARTNER SWAP INTERLUDE */}
              {session.mode !== 'open' && session.phase === 'swap' && (
                <motion.div
                  key="swap-interlude"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="corner-frame max-w-[460px] mx-auto min-h-[540px] bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] p-8 flex flex-col items-center justify-center text-center space-y-6"
                >
                  <div className="w-14 h-14 border border-[var(--outline-strong)] bg-[var(--surface-container)] text-[var(--primary)] flex items-center justify-center">
                    <ArrowLeftRight className="w-6 h-6" strokeWidth={1.5} />
                  </div>
                  <div className="dot-rule w-24" aria-hidden="true" />
                  <div className="space-y-2.5 max-w-xs">
                    <p className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[var(--primary)]">
                      Pause · One Slow Breath
                    </p>
                    <h2 className="font-serif-display text-4xl font-medium text-[var(--on-surface)] text-balance">
                      Gently Trade Places
                    </h2>
                    <p className="text-sm text-[var(--on-surface-muted)] leading-relaxed">
                      On the next crystal,{' '}
                      <strong className="text-[var(--on-surface)] font-semibold">{giverName}</strong>{' '}
                      will offer touch while{' '}
                      <strong className="text-[var(--on-surface)] font-semibold">{receiverName}</strong>{' '}
                      receives.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleContinueAfterSwap}
                    className="min-h-[48px] px-7 bg-[var(--primary)] text-[var(--on-primary)] border border-[var(--primary)] font-mono-tech text-xs uppercase tracking-[0.06em] font-medium hover:opacity-90 active:scale-[0.99] transition-all"
                  >
                    Reveal Next Crystal
                  </button>
                </motion.div>
              )}

              {/* SESSION COMPLETE SCREEN */}
              {session.mode !== 'open' && session.phase === 'complete' && (
                <motion.div
                  key="session-complete"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="corner-frame max-w-[460px] mx-auto min-h-[540px] bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] p-8 flex flex-col items-center justify-center text-center space-y-6"
                >
                  <div className="w-14 h-14 border border-[var(--outline-strong)] bg-[var(--surface-container)] text-[var(--primary)] flex items-center justify-center">
                    <Heart className="w-6 h-6" strokeWidth={1.5} />
                  </div>
                  <div className="dot-rule w-24" aria-hidden="true" />
                  <div className="space-y-2.5 max-w-xs">
                    <p className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[var(--primary)]">
                      Ritual Complete
                    </p>
                    <h2 className="font-serif-display text-4xl font-medium text-[var(--on-surface)] text-balance">
                      Linger in the Quiet
                    </h2>
                    <p className="text-sm text-[var(--on-surface-muted)] leading-relaxed">
                      {participantsLabel}, rest close together for a few slow breaths before reaching
                      for anything else.
                    </p>
                  </div>
                  <div className="flex flex-col w-full max-w-xs gap-2.5">
                    {currentCard && (
                      <button
                        type="button"
                        onClick={() => setReflectionTarget(currentCard)}
                        className="min-h-[48px] px-5 bg-[var(--primary)] text-[var(--on-primary)] border border-[var(--primary)] font-mono-tech text-xs uppercase tracking-[0.06em] font-medium flex items-center justify-center gap-2"
                      >
                        <PenLine className="w-4 h-4" />
                        Save Private Reflection
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleEndSession}
                      className="min-h-[46px] px-5 border border-[var(--outline-subtle)] hover:border-[var(--outline-strong)] bg-[var(--surface-container)] text-[var(--on-surface)] font-mono-tech text-xs uppercase tracking-[0.06em]"
                    >
                      Return to Open Deck
                    </button>
                  </div>
                </motion.div>
              )}

              {/* EMPTY DECK STATE */}
              {session.phase !== 'swap' && session.phase !== 'complete' && !currentCard && (
                <div className="corner-frame max-w-[460px] mx-auto min-h-[440px] bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] p-8 flex flex-col items-center justify-center text-center space-y-4">
                  <h2 className="font-serif-display text-3xl text-[var(--on-surface)]">
                    No crystals match these boundaries
                  </h2>
                  <p className="text-sm text-[var(--on-surface-muted)] max-w-xs">
                    Your current combination of skipped areas and filters leaves zero stones in the
                    open deck.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setArchive((prev) => ({ ...prev, boundaries: DEFAULT_BOUNDARIES }))
                    }
                    className="min-h-[46px] px-5 bg-[var(--primary)] text-[var(--on-primary)] border border-[var(--primary)] font-mono-tech text-xs uppercase tracking-[0.06em] font-medium"
                  >
                    Restore All 65 Crystals
                  </button>
                </div>
              )}

              {/* ACTIVE TWO-SIDED FLIP CARD */}
              {session.phase !== 'swap' && session.phase !== 'complete' && currentCard && (
                <>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={currentCard.id}
                      initial={{ opacity: 0, x: cardDirection * 36 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: cardDirection * -36 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      drag={session.mode === 'open' ? 'x' : false}
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.22}
                      onDragEnd={(_, info) => {
                        if (session.mode !== 'open') return;
                        if (info.offset.x < -70) goToNextOpenCard();
                        else if (info.offset.x > 70) goToPrevOpenCard();
                      }}
                    >
                      <CrystalFlipCard
                        card={currentCard}
                        isFlipped={isFlipped}
                        onToggleFlip={() => setIsFlipped((f) => !f)}
                        isFavorite={archive.favoriteIds.includes(currentCard.id)}
                        onToggleFavorite={() => handleToggleFavorite(currentCard.id)}
                        isOwned={archive.ownedStoneIds.includes(currentCard.id)}
                        onOpenStoneRitual={() => setRitualCard(currentCard)}
                        onOpenReflection={() => setReflectionTarget(currentCard)}
                        onOpenReferences={(refId) => {
                          setHighlightedRefId(refId ?? null);
                          setActiveTab('references');
                        }}
                        hapticsEnabled={archive.hapticsEnabled}
                        turnBanner={
                          session.mode !== 'open'
                            ? {
                                giver: giverName,
                                receiver: receiverName,
                                stepLabel: `Turn ${session.turnIndex + 1} of ${session.totalTurns}`,
                              }
                            : undefined
                        }
                      />
                    </motion.div>
                  </AnimatePresence>

                  {/* Card Navigation Controls */}
                  {session.mode === 'open' ? (
                    <div className="max-w-[460px] mx-auto space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={goToPrevOpenCard}
                          aria-label="Previous crystal"
                          className="min-h-[46px] px-3.5 bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] hover:border-[var(--outline-strong)] font-mono-tech text-xs text-[var(--on-surface)] flex items-center gap-1 active:scale-[0.98] transition-all"
                        >
                          <ChevronLeft className="w-4 h-4" />
                          Prev
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShuffleDraw(false)}
                          aria-label="Draw weighted random crystal"
                          className="flex-1 min-h-[46px] px-4 bg-[var(--primary)] text-[var(--on-primary)] border border-[var(--primary)] font-mono-tech text-xs uppercase tracking-[0.06em] font-medium flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all"
                        >
                          <Shuffle className="w-3.5 h-3.5" />
                          {archive.desiredTouchAreas.length > 0 ? 'Weighted Draw' : 'Draw Stone'}
                        </button>

                        <button
                          type="button"
                          onClick={goToNextOpenCard}
                          aria-label="Next crystal"
                          className="min-h-[46px] px-3.5 bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] hover:border-[var(--outline-strong)] font-mono-tech text-xs text-[var(--on-surface)] flex items-center gap-1 active:scale-[0.98] transition-all"
                        >
                          Next
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Quick 13-Chakra Jump Strip */}
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic(archive.hapticsEnabled, 'tap');
                            setIsFlipped(false);
                            setDeckIndex(0);
                            setArchive((prev) => ({
                              ...prev,
                              boundaries: { ...prev.boundaries, chakraId: 'all' },
                            }));
                          }}
                          className={`min-h-[36px] px-3 border font-mono-tech text-[11px] whitespace-nowrap shrink-0 transition-colors ${
                            archive.boundaries.chakraId === 'all'
                              ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                              : 'border-[var(--outline-subtle)] bg-[var(--surface-elevated)] text-[var(--on-surface-muted)] hover:border-[var(--outline-strong)] hover:text-[var(--on-surface)]'
                          }`}
                        >
                          All 13
                        </button>
                        {CHAKRAS.map((ch) => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => {
                              triggerHaptic(archive.hapticsEnabled, 'tap');
                              setIsFlipped(false);
                              setDeckIndex(0);
                              setArchive((prev) => ({
                                ...prev,
                                boundaries: { ...prev.boundaries, chakraId: ch.id },
                              }));
                            }}
                            className={`min-h-[36px] px-2.5 border font-mono-tech text-[11px] whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors ${
                              archive.boundaries.chakraId === ch.id
                                ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                                : 'border-[var(--outline-subtle)] bg-[var(--surface-elevated)] text-[var(--on-surface-muted)] hover:border-[var(--outline-strong)] hover:text-[var(--on-surface)]'
                            }`}
                          >
                            <ChakraSymbol chakraId={ch.id} size={13} />
                            <span>{ch.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="max-w-[460px] mx-auto">
                      <button
                        type="button"
                        onClick={handleCompleteTurn}
                        className="w-full min-h-[50px] px-6 bg-[var(--primary)] text-[var(--on-primary)] border border-[var(--primary)] font-mono-tech text-xs uppercase tracking-[0.06em] font-medium flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99] transition-all"
                      >
                        {session.turnIndex >= session.totalTurns - 1
                          ? 'Complete Ritual'
                          : session.swapEnabled
                            ? 'Complete Turn & Swap'
                            : 'Next Crystal'}
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* DESKTOP COMPANION SANCTUARY RAIL */}
            <aside className="hidden lg:block lg:col-span-5 xl:col-span-4 space-y-5">
              <div className="corner-frame bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[var(--on-surface)]">
                    Sanctuary Controls
                  </h2>
                  <span className="font-mono-tech text-[11px] text-[var(--on-surface-muted)] truncate max-w-[160px]">
                    {participantsLabel}
                  </span>
                </div>
                <div className="dot-rule w-full" aria-hidden="true" />
                <p className="text-xs text-[var(--on-surface-muted)] leading-relaxed">
                  Tap any crystal plate to flip and reveal its touch prompt. Tap the gem button if
                  you hold the physical stone for a guided meditation.
                </p>
              </div>

              <div className="bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] p-5">
                <SensoryPanel
                  themeSeed={archive.themeSeed}
                  onChangeThemeSeed={handleThemeSeedChange}
                  colorMode={archive.colorMode}
                  onChangeColorMode={handleColorModeChange}
                  crystalVisualStyle={archive.crystalVisualStyle}
                  onChangeCrystalVisualStyle={handleCrystalVisualStyleChange}
                  soundscape={archive.soundscape}
                  onChangeSoundscape={handleSoundscapeChange}
                  soundVolume={archive.soundVolume}
                  onChangeSoundVolume={handleVolumeChange}
                  hapticsEnabled={archive.hapticsEnabled}
                  onToggleHaptics={handleToggleHaptics}
                  boundaries={archive.boundaries}
                  onChangeBoundaries={(next) => {
                    setDeckIndex(0);
                    setArchive((prev) => ({ ...prev, boundaries: next }));
                  }}
                  filteredCount={filteredOpenDeck.length}
                  totalCount={allCrystals.length}
                />
              </div>
            </aside>
          </div>
        )}

        {activeTab === 'journeys' && (
          <JourneysView
            allCrystals={allCrystals}
            participantsLabel={participantsLabel}
            hapticsEnabled={archive.hapticsEnabled}
            onLaunchJourney={handleLaunchJourney}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            allCrystals={allCrystals}
            favoriteIds={archive.favoriteIds}
            ownedStoneIds={archive.ownedStoneIds}
            hapticsEnabled={archive.hapticsEnabled}
            onSelectCard={handleJumpToCard}
            onToggleFavorite={handleToggleFavorite}
            onToggleOwned={handleToggleOwned}
            onSaveCustomCard={(card) => {
              setArchive((prev) => ({
                ...prev,
                customCards: [card, ...prev.customCards],
              }));
              showToast(`${card.stoneName} added to your personal library.`);
            }}
            onDeleteCustomCard={(id) => {
              setArchive((prev) => ({
                ...prev,
                customCards: prev.customCards.filter((c) => c.id !== id),
                favoriteIds: prev.favoriteIds.filter((f) => f !== id),
                ownedStoneIds: prev.ownedStoneIds.filter((o) => o !== id),
              }));
              showToast('Custom crystal card removed.');
            }}
          />
        )}

        {activeTab === 'journal' && (
          <JournalView
            reflections={archive.reflections}
            favoriteCards={favoriteCards}
            hapticsEnabled={archive.hapticsEnabled}
            onDeleteReflection={(id) => {
              setArchive((prev) => ({
                ...prev,
                reflections: prev.reflections.filter((r) => r.id !== id),
              }));
            }}
            onSelectCard={handleJumpToCard}
            onOpenNewReflection={() => setReflectionTarget(currentCard ?? allCrystals[0])}
            onExportArchive={handleExportArchive}
            onImportArchive={handleImportArchive}
          />
        )}

        {activeTab === 'references' && (
          <ReferencesView
            allCrystals={allCrystals}
            highlightedRefId={highlightedRefId}
            hapticsEnabled={archive.hapticsEnabled}
            onSelectCard={handleJumpToCard}
          />
        )}
      </main>

      {/* ==================== MOBILE BOTTOM TAB BAR ==================== */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--surface-elevated)]/96 backdrop-blur-md border-t border-[var(--outline-subtle)]"
      >
        <div className="grid grid-cols-5 items-center h-16 px-0.5">
          {mobileTabItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  triggerHaptic(archive.hapticsEnabled, 'tap');
                  setActiveTab(item.id);
                }}
                className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[var(--primary)]' : 'text-[var(--on-surface-muted)]'
                }`}
              >
                {active && (
                  <span className="absolute top-0 left-3 right-3 h-[1.5px] bg-[var(--primary)]" />
                )}
                {item.icon}
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.04em] leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ==================== ATMOSPHERE & COMFORT DRAWER (Mobile, Tablet & Home shortcut) ==================== */}
      <AnimatePresence>
        {showMobileSensory && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-end bg-black/60 backdrop-blur-[2px]"
            onClick={() => setShowMobileSensory(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 280, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md max-h-[88vh] sm:h-full sm:max-h-none overflow-y-auto bg-[var(--surface-elevated)] border-t sm:border-t-0 sm:border-l border-[var(--outline-strong)] p-5 pb-8 sm:p-6"
            >
              <div className="sm:hidden w-12 h-[2px] bg-[var(--outline-strong)] mx-auto mb-4" />
              <SensoryPanel
                themeSeed={archive.themeSeed}
                onChangeThemeSeed={handleThemeSeedChange}
                colorMode={archive.colorMode}
                onChangeColorMode={handleColorModeChange}
                crystalVisualStyle={archive.crystalVisualStyle}
                onChangeCrystalVisualStyle={handleCrystalVisualStyleChange}
                soundscape={archive.soundscape}
                onChangeSoundscape={handleSoundscapeChange}
                soundVolume={archive.soundVolume}
                onChangeSoundVolume={handleVolumeChange}
                hapticsEnabled={archive.hapticsEnabled}
                onToggleHaptics={handleToggleHaptics}
                boundaries={archive.boundaries}
                onChangeBoundaries={(next) => {
                  setDeckIndex(0);
                  setArchive((prev) => ({ ...prev, boundaries: next }));
                }}
                filteredCount={filteredOpenDeck.length}
                totalCount={allCrystals.length}
                onCloseMobile={() => setShowMobileSensory(false)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ==================== MODALS ==================== */}
      {showSessionModal && (
        <GuidedSessionModal
          userName={archive.userName}
          partnerNames={archive.partnerNames}
          desiredTouchAreas={archive.desiredTouchAreas}
          availableCardCount={filteredOpenDeck.length}
          hapticsEnabled={archive.hapticsEnabled}
          onStart={handleStartGuidedSession}
          onClose={() => setShowSessionModal(false)}
        />
      )}

      {ritualCard && (
        <StoneRitualModal
          card={ritualCard}
          isOwned={archive.ownedStoneIds.includes(ritualCard.id)}
          onSetOwned={handleSetOwned}
          onClose={() => setRitualCard(null)}
          hapticsEnabled={archive.hapticsEnabled}
        />
      )}

      {reflectionTarget && (
        <ReflectionModal
          card={reflectionTarget}
          partnersLabel={participantsLabel}
          journeyTitle={activeJourney?.title}
          hapticsEnabled={archive.hapticsEnabled}
          onSave={handleSaveReflection}
          onClose={() => setReflectionTarget(null)}
        />
      )}

      {/* Subtle Toast Confirmation */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 border border-[var(--outline-strong)] bg-[var(--on-surface)] text-[var(--surface)] font-mono-tech text-[11px] uppercase tracking-[0.04em] whitespace-nowrap"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    </CrystalVisualContext.Provider>
  );
}
