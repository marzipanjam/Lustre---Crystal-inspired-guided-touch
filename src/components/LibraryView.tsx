import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Gem, Heart, Plus, Search, Trash2, X } from 'lucide-react';
import {
  BodyArea,
  ChakraId,
  ConstraintCategory,
  CrystalCard,
  CrystalShape,
  IntensityLevel,
  MeridianId,
} from '../types';
import { CHAKRAS, MERIDIANS, getChakraById, getMeridianById } from '../data/references';
import { CrystalVisual } from './CrystalVisual';
import { ChakraSymbol } from './ChakraSymbol';
import { triggerHaptic } from '../utils/haptics';

interface LibraryViewProps {
  allCrystals: CrystalCard[];
  favoriteIds: string[];
  ownedStoneIds: string[];
  hapticsEnabled: boolean;
  onSelectCard: (cardId: string) => void;
  onToggleFavorite: (cardId: string) => void;
  onToggleOwned: (cardId: string) => void;
  onSaveCustomCard: (card: CrystalCard) => void;
  onDeleteCustomCard: (cardId: string) => void;
}

const CUSTOM_COLOR_OPTIONS = [
  { label: 'Rose Quartz', primary: '#D48C9C', secondary: '#8E495A', highlight: '#FBE6EB' },
  { label: 'Amethyst', primary: '#7E5A9E', secondary: '#4B2E68', highlight: '#E2CCF5' },
  { label: 'Citrine', primary: '#CF9A3C', secondary: '#8A5D16', highlight: '#F9E3AE' },
  { label: 'Jade', primary: '#568567', secondary: '#2E523C', highlight: '#B7DBC4' },
  { label: 'Sky Agate', primary: '#6999BD', secondary: '#3B6485', highlight: '#D2E8F8' },
  { label: 'Smoky Earth', primary: '#6E5849', secondary: '#3E2F25', highlight: '#CBB8A9' },
];

export const LibraryView: React.FC<LibraryViewProps> = ({
  allCrystals,
  favoriteIds,
  ownedStoneIds,
  hapticsEnabled,
  onSelectCard,
  onToggleFavorite,
  onToggleOwned,
  onSaveCustomCard,
  onDeleteCustomCard,
}) => {
  const [search, setSearch] = useState('');
  const [chakraFilter, setChakraFilter] = useState<ChakraId | 'all'>('all');
  const [meridianFilter, setMeridianFilter] = useState<MeridianId | 'all'>('all');
  const [onlyOwned, setOnlyOwned] = useState(false);
  const [onlyConstraints, setOnlyConstraints] = useState(false);
  const [showCreator, setShowCreator] = useState(false);

  // Custom Card Creator State
  const [stoneName, setStoneName] = useState('');
  const [mineralClass, setMineralClass] = useState('');
  const [chakraId, setChakraId] = useState<ChakraId>('heart');
  const [meridianId, setMeridianId] = useState<MeridianId>('heart');
  const [poeticTitle, setPoeticTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [breathCue, setBreathCue] = useState('');
  const [constraint, setConstraint] = useState('');
  const [constraintCategory, setConstraintCategory] = useState<ConstraintCategory>('none');
  const [intensity, setIntensity] = useState<IntensityLevel>('featherlight');
  const [shape, setShape] = useState<CrystalShape>('prism');
  const [colorIdx, setColorIdx] = useState(0);
  const [ritualPlacement, setRitualPlacement] = useState('');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCrystals.filter((card) => {
      if (chakraFilter !== 'all' && card.chakraId !== chakraFilter) return false;
      if (meridianFilter !== 'all' && !card.meridianIds.includes(meridianFilter)) return false;
      if (onlyOwned && !ownedStoneIds.includes(card.id)) return false;
      if (onlyConstraints && card.constraintCategory === 'none') return false;
      if (!q) return true;
      const ch = getChakraById(card.chakraId);
      const meridians = card.meridianIds.map((m) => getMeridianById(m).name).join(' ');
      return (
        card.stoneName.toLowerCase().includes(q) ||
        card.poeticTitle.toLowerCase().includes(q) ||
        card.prompt.toLowerCase().includes(q) ||
        ch.name.toLowerCase().includes(q) ||
        meridians.toLowerCase().includes(q)
      );
    });
  }, [allCrystals, search, chakraFilter, meridianFilter, onlyOwned, onlyConstraints, ownedStoneIds]);

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stoneName.trim() || !prompt.trim()) {
      setFormError('Please provide at least a crystal name and a touch prompt.');
      return;
    }

    const chosenColor = CUSTOM_COLOR_OPTIONS[colorIdx];
    const ch = getChakraById(chakraId);
    const mer = getMeridianById(meridianId);

    const areaByChakra: Record<ChakraId, BodyArea[]> = {
      'earth-star': ['feet-ankles'],
      root: ['spine-back', 'feet-ankles'],
      sacral: ['abdomen-sacrum'],
      'solar-plexus': ['abdomen-sacrum'],
      heart: ['chest-sternum', 'arms-hands'],
      'higher-heart': ['chest-sternum'],
      throat: ['neck-throat'],
      'alta-major': ['neck-throat', 'face-head'],
      'third-eye': ['face-head'],
      crown: ['face-head'],
      causal: ['face-head'],
      'soul-star': ['face-head'],
      'stellar-gateway': ['face-head', 'feet-ankles'],
    };

    const newCard: CrystalCard = {
      id: `custom-${Date.now()}`,
      stoneName: stoneName.trim(),
      mineralClass: mineralClass.trim() || 'Personal Crystal Specimen',
      chakraId,
      meridianIds: [meridianId],
      energyTrainPathway: mer.anatomicalPath,
      somaticQuality: `Personal correspondence aligned with ${ch.name} and ${mer.name}`,
      poeticTitle: poeticTitle.trim() || `${stoneName.trim()} Presence`,
      prompt: prompt.trim(),
      breathCue: breathCue.trim() || 'Breathe slowly together, letting each exhale soften the touch.',
      constraint: constraint.trim() || null,
      constraintCategory: constraint.trim() ? (constraintCategory === 'none' ? 'sensory' : constraintCategory) : 'none',
      intensity,
      bodyAreas: areaByChakra[chakraId],
      suggestedMinutes: 3,
      referenceIds: ['hall-cb1', 'franks-sm'],
      lineageNote: `Custom personal crystal card aligned to the ${ch.name} Chakra (${ch.sanskritOrTraditional}) and ${mer.name} (${mer.chineseName}).`,
      stoneRitual: {
        placement: ritualPlacement.trim() || `Rest ${stoneName.trim()} gently near ${ch.location.toLowerCase()}.`,
        durationMinutes: 3,
        steps: [
          `Warm ${stoneName.trim()} lightly between your palms while anchoring your breath.`,
          `Place the stone near ${ch.location.toLowerCase()} and relax your jaw and shoulders.`,
          'Linger in quiet stillness for three slow breaths before closing.',
        ],
        affirmation: `I welcome the quiet steadiness of ${stoneName.trim()}.`,
      },
      crystalVisual: {
        shape,
        primaryHex: chosenColor.primary,
        secondaryHex: chosenColor.secondary,
        highlightHex: chosenColor.highlight,
      },
      palette: {
        light: {
          surface: '#FAF6F5',
          surfaceContainer: '#F2EAE8',
          surfaceContainerHigh: '#E8DDDA',
          surfaceElevated: '#FFFDFC',
          primary: chosenColor.secondary,
          primaryContainer: chosenColor.highlight,
          onPrimaryContainer: '#261E20',
          glow: `${chosenColor.primary}29`,
        },
        dark: {
          surface: '#161315',
          surfaceContainer: '#221C20',
          surfaceContainerHigh: '#2E262B',
          surfaceElevated: '#262024',
          primary: chosenColor.highlight,
          primaryContainer: chosenColor.secondary,
          onPrimaryContainer: '#FAF6F5',
          glow: `${chosenColor.primary}26`,
        },
      },
      isCustom: true,
    };

    triggerHaptic(hapticsEnabled, 'swap');
    onSaveCustomCard(newCard);
    setStoneName('');
    setMineralClass('');
    setPoeticTitle('');
    setPrompt('');
    setBreathCue('');
    setConstraint('');
    setRitualPlacement('');
    setFormError('');
    setShowCreator(false);
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-serif-display text-4xl sm:text-5xl font-medium text-[var(--on-surface)] tracking-tight">
            13-Chakra Crystal Library
          </h1>
          <p className="text-sm text-[var(--on-surface-muted)]">
            {allCrystals.length} stones mapped across the 13-chakra column and Classical Chinese meridians ·{' '}
            {ownedStoneIds.length} marked in your collection
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(hapticsEnabled, 'tap');
            setShowCreator(true);
          }}
          className="min-h-[46px] px-5 py-2.5 bg-[var(--primary)] text-[var(--on-primary)] border border-[var(--primary)] font-mono-tech text-xs uppercase tracking-[0.06em] font-medium flex items-center justify-center gap-2 whitespace-nowrap self-start sm:self-auto hover:opacity-90 active:scale-[0.99] transition-all"
        >
          <Plus className="w-4 h-4" />
          Custom Card
        </button>
      </div>

      {/* Search & Filter Controls */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--on-surface-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search crystals, chakras, meridians, or prompts..."
              className="w-full min-h-[46px] pl-10 pr-4 bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] focus:border-[var(--primary)] text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-muted)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by TCM meridian"
              value={meridianFilter}
              onChange={(e) => setMeridianFilter(e.target.value as MeridianId | 'all')}
              className="min-h-[46px] px-3.5 bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] font-mono-tech text-[11px] text-[var(--on-surface)] focus:outline-none focus:border-[var(--primary)]"
            >
              <option value="all">All Meridians</option>
              {MERIDIANS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.chineseName})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyOwned((v) => !v)}
              className={`min-h-[46px] px-3.5 border font-mono-tech text-[11px] uppercase tracking-[0.04em] flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                onlyOwned
                  ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'border-[var(--outline-subtle)] bg-[var(--surface-elevated)] text-[var(--on-surface-muted)] hover:border-[var(--outline-strong)] hover:text-[var(--on-surface)]'
              }`}
            >
              <Gem className="w-3.5 h-3.5" />
              Owned ({ownedStoneIds.length})
            </button>

            <button
              type="button"
              onClick={() => setOnlyConstraints((v) => !v)}
              className={`min-h-[46px] px-3.5 border font-mono-tech text-[11px] uppercase tracking-[0.04em] whitespace-nowrap transition-colors ${
                onlyConstraints
                  ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'border-[var(--outline-subtle)] bg-[var(--surface-elevated)] text-[var(--on-surface-muted)] hover:border-[var(--outline-strong)] hover:text-[var(--on-surface)]'
              }`}
            >
              Guided Limits
            </button>
          </div>
        </div>

        {/* 13-Chakra Horizontal Scroll Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setChakraFilter('all')}
            className={`min-h-[38px] px-3.5 border font-mono-tech text-[11px] whitespace-nowrap shrink-0 transition-colors ${
              chakraFilter === 'all'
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
              onClick={() => setChakraFilter(ch.id)}
              className={`min-h-[38px] px-3 border font-mono-tech text-[11px] whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors ${
                chakraFilter === ch.id
                  ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'border-[var(--outline-subtle)] bg-[var(--surface-elevated)] text-[var(--on-surface-muted)] hover:border-[var(--outline-strong)] hover:text-[var(--on-surface)]'
              }`}
            >
              <ChakraSymbol chakraId={ch.id} size={13} />
              <span>
                {String(ch.number).padStart(2, '0')} {ch.name}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="dot-rule w-full" aria-hidden="true" />

      {/* Crystal Grid */}
      {filtered.length === 0 ? (
        <div className="corner-frame bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] p-10 text-center space-y-2">
          <p className="font-serif-display text-2xl text-[var(--on-surface)]">
            No crystals match these filters
          </p>
          <p className="text-sm text-[var(--on-surface-muted)]">
            Try clearing your search or switching back to all 13 chakras.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-[var(--outline-subtle)]">
          {filtered.map((card) => {
            const chakra = getChakraById(card.chakraId);
            const isFav = favoriteIds.includes(card.id);
            const isOwned = ownedStoneIds.includes(card.id);

            return (
              <div
                key={card.id}
                onClick={() => {
                  triggerHaptic(hapticsEnabled, 'tap');
                  onSelectCard(card.id);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCard(card.id);
                  }
                }}
                className="group cursor-pointer bg-[var(--surface-elevated)] hover:bg-[var(--surface-container)] border-r border-b border-[var(--outline-subtle)] p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <CrystalVisual
                        card={card}
                        mode="thumb"
                        className="w-16 h-16 shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="font-serif-display text-2xl font-medium text-[var(--on-surface)] leading-tight truncate">
                          {card.stoneName}
                        </h3>
                        <p className="font-mono-tech text-[11px] text-[var(--on-surface-muted)] flex items-center gap-1 mt-1 truncate">
                          <ChakraSymbol chakraId={card.chakraId} size={12} className="text-[var(--primary)] shrink-0" />
                          <span className="truncate">
                            {String(chakra.number).padStart(2, '0')} · {chakra.name}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(hapticsEnabled, 'tap');
                          onToggleOwned(card.id);
                        }}
                        title={isOwned ? 'Owned crystal (click to remove)' : 'Mark stone as owned'}
                        aria-label={isOwned ? 'Owned crystal' : 'Mark crystal as owned'}
                        className={`min-h-[36px] min-w-[36px] border flex items-center justify-center transition-colors ${
                          isOwned
                            ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                            : 'border-transparent text-[var(--on-surface-muted)] hover:border-[var(--outline-subtle)] hover:text-[var(--on-surface)]'
                        }`}
                      >
                        <Gem className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(hapticsEnabled, 'tap');
                          onToggleFavorite(card.id);
                        }}
                        aria-label={isFav ? 'Remove favorite' : 'Favorite stone'}
                        className={`min-h-[36px] min-w-[36px] border flex items-center justify-center transition-colors ${
                          isFav
                            ? 'border-[var(--primary)] text-[var(--primary)]'
                            : 'border-transparent text-[var(--on-surface-muted)] hover:border-[var(--outline-subtle)] hover:text-[var(--on-surface)]'
                        }`}
                      >
                        <Heart className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                      {card.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomCard(card.id)}
                          aria-label={`Delete custom ${card.stoneName} card`}
                          className="min-h-[36px] min-w-[36px] border border-transparent hover:border-[var(--outline-subtle)] flex items-center justify-center text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-[var(--on-surface-muted)] line-clamp-2 leading-relaxed">
                    {card.prompt}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--outline-subtle)] flex items-center justify-between font-mono-tech text-[10px] text-[var(--on-surface-muted)]">
                  <span className="truncate">
                    {card.meridianIds.map((m) => getMeridianById(m).name).join(' · ')}
                  </span>
                  {card.constraint && (
                    <span className="text-[var(--primary)] uppercase tracking-[0.04em] whitespace-nowrap ml-2">
                      Limit
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Custom Crystal Card Studio Modal */}
      {showCreator && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-[2px]"
          onClick={() => setShowCreator(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="corner-frame w-full sm:max-w-xl max-h-[90vh] overflow-y-auto bg-[var(--surface-elevated)] border border-[var(--outline-strong)] p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-serif-display text-3xl font-medium text-[var(--on-surface)]">
                  Create Custom Crystal Card
                </h3>
                <p className="font-mono-tech text-[11px] text-[var(--on-surface-muted)] mt-1">
                  Saved privately on this device · aligned to 13-chakra & TCM lineage.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreator(false)}
                aria-label="Close custom card creator"
                className="min-h-[44px] min-w-[44px] border border-[var(--outline-subtle)] hover:border-[var(--outline-strong)] flex items-center justify-center text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] transition-colors"
              >
                <X className="w-5 h-5" strokeWidth={1.6} />
              </button>
            </div>

            <div className="dot-rule w-full" aria-hidden="true" />

            <form onSubmit={handleCreateCustom} className="space-y-4">
              {formError && (
                <p className="font-mono-tech text-xs text-[var(--primary)] border border-[var(--primary)] px-3 py-2">
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1.5 block">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)]">
                    Crystal Name *
                  </span>
                  <input
                    type="text"
                    required
                    value={stoneName}
                    onChange={(e) => setStoneName(e.target.value)}
                    placeholder="e.g., Lepidolite or Chrysocolla"
                    className="w-full min-h-[44px] px-3.5 bg-[var(--surface-container)] border border-[var(--outline-subtle)] focus:border-[var(--primary)] text-sm text-[var(--on-surface)] focus:outline-none"
                  />
                </label>

                <label className="space-y-1.5 block">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)]">
                    Mineral Family
                  </span>
                  <input
                    type="text"
                    value={mineralClass}
                    onChange={(e) => setMineralClass(e.target.value)}
                    placeholder="e.g., Lithium Mica"
                    className="w-full min-h-[44px] px-3.5 bg-[var(--surface-container)] border border-[var(--outline-subtle)] focus:border-[var(--primary)] text-sm text-[var(--on-surface)] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1.5 block">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)]">
                    13-Chakra Alignment
                  </span>
                  <select
                    value={chakraId}
                    onChange={(e) => setChakraId(e.target.value as ChakraId)}
                    className="w-full min-h-[44px] px-3 bg-[var(--surface-container)] border border-[var(--outline-subtle)] focus:border-[var(--primary)] text-sm text-[var(--on-surface)] focus:outline-none"
                  >
                    {CHAKRAS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.number}. {c.name} ({c.sanskritOrTraditional})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5 block">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)]">
                    TCM Meridian / Vessel
                  </span>
                  <select
                    value={meridianId}
                    onChange={(e) => setMeridianId(e.target.value as MeridianId)}
                    className="w-full min-h-[44px] px-3 bg-[var(--surface-container)] border border-[var(--outline-subtle)] focus:border-[var(--primary)] text-sm text-[var(--on-surface)] focus:outline-none"
                  >
                    {MERIDIANS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.chineseName})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="space-y-1.5 block">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)]">
                  Poetic Title
                </span>
                <input
                  type="text"
                  value={poeticTitle}
                  onChange={(e) => setPoeticTitle(e.target.value)}
                  placeholder="e.g., Lavender Stillness at the Shoulders"
                  className="w-full min-h-[44px] px-3.5 bg-[var(--surface-container)] border border-[var(--outline-subtle)] focus:border-[var(--primary)] text-sm text-[var(--on-surface)] focus:outline-none"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)]">
                  Poetic Touch Prompt *
                </span>
                <textarea
                  required
                  rows={3}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe the gentle, meditative touch invitation..."
                  className="w-full p-3.5 bg-[var(--surface-container)] border border-[var(--outline-subtle)] focus:border-[var(--primary)] text-sm text-[var(--on-surface)] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1.5 block">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)]">
                    Hands / Mouth Limitation
                  </span>
                  <input
                    type="text"
                    value={constraint}
                    onChange={(e) => setConstraint(e.target.value)}
                    placeholder="e.g., No hands — only warm breath"
                    className="w-full min-h-[44px] px-3.5 bg-[var(--surface-container)] border border-[var(--outline-subtle)] focus:border-[var(--primary)] text-sm text-[var(--on-surface)] focus:outline-none"
                  />
                </label>

                <label className="space-y-1.5 block">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)]">
                    Constraint Type
                  </span>
                  <select
                    value={constraintCategory}
                    onChange={(e) => setConstraintCategory(e.target.value as ConstraintCategory)}
                    className="w-full min-h-[44px] px-3 bg-[var(--surface-container)] border border-[var(--outline-subtle)] focus:border-[var(--primary)] text-sm text-[var(--on-surface)] focus:outline-none"
                  >
                    <option value="none">Standard Touch</option>
                    <option value="no-hands">Hands-Free</option>
                    <option value="no-mouth">Lips-Free</option>
                    <option value="sensory">Sensory / Stillness</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1.5 block">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)]">
                    Breath Cue
                  </span>
                  <input
                    type="text"
                    value={breathCue}
                    onChange={(e) => setBreathCue(e.target.value)}
                    placeholder="Optional breath cadence"
                    className="w-full min-h-[44px] px-3.5 bg-[var(--surface-container)] border border-[var(--outline-subtle)] focus:border-[var(--primary)] text-sm text-[var(--on-surface)] focus:outline-none"
                  />
                </label>

                <label className="space-y-1.5 block">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)]">
                    Touch Intensity
                  </span>
                  <select
                    value={intensity}
                    onChange={(e) => setIntensity(e.target.value as IntensityLevel)}
                    className="w-full min-h-[44px] px-3 bg-[var(--surface-container)] border border-[var(--outline-subtle)] focus:border-[var(--primary)] text-sm text-[var(--on-surface)] focus:outline-none"
                  >
                    <option value="featherlight">Feather-light</option>
                    <option value="grounding">Grounding</option>
                    <option value="restorative">Restorative</option>
                  </select>
                </label>
              </div>

              {/* Stone Shape & Color Render */}
              <div className="space-y-2.5">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)] block">
                  Wireframe Shape & Mineral Palette
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(['prism', 'cluster', 'cabochon', 'blade', 'tumbled', 'raw'] as CrystalShape[]).map(
                    (s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setShape(s)}
                        className={`min-h-[36px] px-3 border font-mono-tech text-[11px] uppercase transition-colors ${
                          shape === s
                            ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                            : 'border-[var(--outline-subtle)] bg-[var(--surface-container)] text-[var(--on-surface-muted)]'
                        }`}
                      >
                        {s}
                      </button>
                    )
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {CUSTOM_COLOR_OPTIONS.map((c, idx) => (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() => setColorIdx(idx)}
                      className={`min-h-[36px] px-3 border font-mono-tech text-[11px] flex items-center gap-2 transition-colors ${
                        colorIdx === idx
                          ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                          : 'border-[var(--outline-subtle)] bg-[var(--surface-container)] text-[var(--on-surface-muted)]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 border border-black/30"
                        style={{ backgroundColor: c.primary }}
                      />
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="space-y-1.5 block">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)]">
                  Owned-Stone Placement Note (optional)
                </span>
                <input
                  type="text"
                  value={ritualPlacement}
                  onChange={(e) => setRitualPlacement(e.target.value)}
                  placeholder="Where to rest the physical stone during meditation"
                  className="w-full min-h-[44px] px-3.5 bg-[var(--surface-container)] border border-[var(--outline-subtle)] focus:border-[var(--primary)] text-sm text-[var(--on-surface)] focus:outline-none"
                />
              </label>

              <button
                type="submit"
                className="w-full min-h-[48px] bg-[var(--primary)] text-[var(--on-primary)] border border-[var(--primary)] font-mono-tech text-xs uppercase tracking-[0.06em] font-medium hover:opacity-90 transition-opacity"
              >
                Save to Personal Library
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};
