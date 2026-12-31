import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Gem,
  Heart,
  PenLine,
  RotateCw,
  Timer,
} from 'lucide-react';
import { CrystalCard } from '../types';
import { getChakraById, getMeridianById } from '../data/references';
import { ChakraSymbol } from './ChakraSymbol';
import { CrystalVisual } from './CrystalVisual';
import { BreathingHaloTimer } from './BreathingHaloTimer';
import { triggerHaptic } from '../utils/haptics';

interface CrystalFlipCardProps {
  card: CrystalCard;
  isFlipped: boolean;
  onToggleFlip: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  isOwned: boolean;
  onOpenStoneRitual: () => void;
  onOpenReflection: () => void;
  onOpenReferences: (refId?: string) => void;
  hapticsEnabled: boolean;
  turnBanner?: {
    giver: string;
    receiver: string;
    stepLabel: string;
  };
}

export const CrystalFlipCard: React.FC<CrystalFlipCardProps> = ({
  card,
  isFlipped,
  onToggleFlip,
  isFavorite,
  onToggleFavorite,
  isOwned,
  onOpenStoneRitual,
  onOpenReflection,
  onOpenReferences,
  hapticsEnabled,
  turnBanner,
}) => {
  const [showTimer, setShowTimer] = useState(false);
  const [showLineage, setShowLineage] = useState(false);

  const chakra = getChakraById(card.chakraId);
  const meridianNames = card.meridianIds.map((id) => getMeridianById(id).name).join(' · ');

  const handleCardFlip = () => {
    triggerHaptic(hapticsEnabled, 'flip');
    onToggleFlip();
  };

  return (
    <div className="perspective-stage w-full max-w-[460px] mx-auto">
      <motion.div
        className="card-3d-inner relative w-full min-h-[550px] sm:min-h-[600px] cursor-pointer"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{
          type: 'spring',
          stiffness: 190,
          damping: 24,
          mass: 0.9,
        }}
        onClick={handleCardFlip}
        role="button"
        tabIndex={0}
        aria-pressed={isFlipped}
        aria-label={
          isFlipped
            ? `${card.stoneName} touch prompt side. Tap to flip back to crystal face.`
            : `${card.stoneName} crystal face. Tap to reveal the somatic touch prompt.`
        }
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleCardFlip();
          }
        }}
      >
        {/* ==================== FRONT FACE ==================== */}
        <div className="card-face absolute inset-0 rounded-[28px] bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.16)] flex flex-col justify-between p-5 sm:p-7 overflow-hidden">
          {/* Subtle top ambient radial aura */}
          <div
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-64 rounded-full blur-3xl opacity-50 transition-colors duration-700"
            style={{ background: 'var(--glow-tint)' }}
          />

          {/* Top Bar on Card Front: Top-Left Stone Ritual Icon | Top-Middle Chakra Icon | Top-Right Favorite */}
          <div className="relative z-10 grid grid-cols-3 items-center">
            {/* Top-Left Corner: Owned Stone Guided Ritual Trigger */}
            <div className="flex justify-start">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerHaptic(hapticsEnabled, 'tap');
                  onOpenStoneRitual();
                }}
                title={
                  isOwned
                    ? `Open guided ${card.stoneName} meditation (In your collection)`
                    : `Do you own ${card.stoneName}? Open guided stone ritual`
                }
                aria-label={`Guided ${card.stoneName} crystal healing ritual`}
                className={`min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center transition-all active:scale-95 ${
                  isOwned
                    ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                    : 'bg-[var(--surface-container)] text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]'
                }`}
              >
                <Gem className="w-[19px] h-[19px]" strokeWidth={1.7} />
              </button>
            </div>

            {/* Top-Middle: Chakra Icon */}
            <div className="flex flex-col items-center justify-center">
              <div
                className="flex items-center justify-center w-11 h-11 rounded-full text-[var(--primary)]"
                title={`Chakra ${chakra.number}: ${chakra.name} (${chakra.sanskritOrTraditional})`}
              >
                <ChakraSymbol chakraId={card.chakraId} size={32} />
              </div>
              <span className="text-[11px] text-[var(--on-surface-muted)] whitespace-nowrap tracking-wide">
                {chakra.name}
              </span>
            </div>

            {/* Top-Right: Favorite Toggle */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerHaptic(hapticsEnabled, 'tap');
                  onToggleFavorite();
                }}
                aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
                className={`min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center transition-colors active:scale-95 ${
                  isFavorite
                    ? 'text-[var(--primary)] bg-[var(--primary-container)]/60'
                    : 'text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] hover:bg-[var(--surface-container)]'
                }`}
              >
                <Heart
                  className="w-[19px] h-[19px]"
                  fill={isFavorite ? 'currentColor' : 'none'}
                  strokeWidth={1.7}
                />
              </button>
            </div>
          </div>

          {/* Optional Guided Session Role Cue */}
          {turnBanner && (
            <div className="relative z-10 mt-2 text-center">
              <p className="text-xs text-[var(--on-surface-muted)]">
                {turnBanner.stepLabel} ·{' '}
                <span className="font-semibold text-[var(--on-surface)]">{turnBanner.giver}</span>{' '}
                offers to{' '}
                <span className="font-semibold text-[var(--on-surface)]">
                  {turnBanner.receiver}
                </span>
              </p>
            </div>
          )}

          {/* Centerpiece: Crystal Render */}
          <div className="relative z-10 flex-1 flex items-center justify-center my-4">
            <CrystalVisual card={card} mode="hero" />
          </div>

          {/* Below Center Crystal: Stone Name & Quiet Flip Prompt */}
          <div className="relative z-10 text-center space-y-2 pb-1">
            <h2 className="font-serif-display text-4xl sm:text-[42px] font-medium tracking-tight text-[var(--on-surface)] leading-tight text-balance">
              {card.stoneName}
            </h2>
            <p className="text-xs text-[var(--on-surface-muted)] flex items-center justify-center gap-1.5">
              <span>{card.mineralClass}</span>
              <span aria-hidden="true">·</span>
              <span>Tap to reveal prompt</span>
            </p>
          </div>
        </div>

        {/* ==================== REVERSE FACE ==================== */}
        <div className="card-face card-face-back absolute inset-0 rounded-[28px] bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.16)] flex flex-col justify-between p-5 sm:p-7 overflow-hidden">
          {/* 30% Transparency Crystal Render in Background */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
            <CrystalVisual card={card} mode="backdrop" />
            <div className="absolute inset-0 bg-[var(--surface-elevated)]/30 pointer-events-none" />
          </div>

          {/* Reverse Header */}
          <div className="relative z-10 flex items-start justify-between gap-3 pb-3 border-b border-[var(--outline-subtle)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="text-[var(--primary)] shrink-0">
                <ChakraSymbol chakraId={card.chakraId} size={24} />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif-display text-2xl font-medium text-[var(--on-surface)] leading-none truncate">
                  {card.stoneName}
                </h3>
                <p className="text-xs text-[var(--on-surface-muted)] mt-1 truncate">
                  {chakra.name} Chakra · {meridianNames}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleCardFlip();
              }}
              aria-label="Flip back to crystal face"
              className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] hover:bg-[var(--surface-container)]/80 transition-colors shrink-0"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>

          {/* Reverse Main Content (Scrollable if timer/lineage expanded) */}
          <div className="relative z-10 flex-1 overflow-y-auto py-4 space-y-4 pr-0.5">
            {turnBanner && (
              <p className="text-xs font-medium text-[var(--primary)]">
                {turnBanner.giver} offers touch · {turnBanner.receiver} receives
              </p>
            )}

            <div className="space-y-2.5">
              <p className="font-serif-display italic text-lg text-[var(--primary)]">
                {card.poeticTitle}
              </p>
              <p className="font-serif-display text-[22px] sm:text-[24px] leading-[1.42] text-[var(--on-surface)] text-balance">
                {card.prompt}
              </p>
            </div>

            {/* Mindful Hands / Mouth / Sensory Limitation */}
            {card.constraint && (
              <div className="rounded-2xl bg-[var(--primary-container)]/75 border border-[var(--outline-subtle)] px-4 py-3">
                <p className="text-[11px] font-semibold tracking-wide text-[var(--on-primary-container)]/80 mb-0.5">
                  Mindful Boundary
                </p>
                <p className="text-sm font-medium text-[var(--on-primary-container)] leading-snug">
                  {card.constraint}
                </p>
              </div>
            )}

            {/* Breath Cue */}
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[var(--on-surface)]">Breath & Pace</p>
              <p className="text-sm text-[var(--on-surface-muted)] leading-relaxed">
                {card.breathCue}
              </p>
            </div>

            {/* Optional Breathing Halo Timer */}
            {showTimer && (
              <BreathingHaloTimer
                defaultMinutes={card.suggestedMinutes}
                hapticsEnabled={hapticsEnabled}
                compact
              />
            )}

            {/* Collapsible Energy Train & Source Lineage */}
            <div
              className="pt-2 border-t border-[var(--outline-subtle)]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(hapticsEnabled, 'tap');
                  setShowLineage((s) => !s);
                }}
                className="w-full flex items-center justify-between py-1.5 text-xs font-medium text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] transition-colors"
              >
                <span>Energy Train & Published Lineage</span>
                {showLineage ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {showLineage && (
                <div className="pt-2 space-y-2 text-xs text-[var(--on-surface-muted)] leading-relaxed">
                  <p>
                    <strong className="text-[var(--on-surface)] font-medium">Pathway: </strong>
                    {card.energyTrainPathway}
                  </p>
                  <p>{card.lineageNote}</p>
                  <button
                    type="button"
                    onClick={() => onOpenReferences(card.referenceIds[0])}
                    className="inline-flex items-center gap-1.5 text-[var(--primary)] font-medium hover:underline pt-1"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    View cited sources in References
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Reverse Action Footer */}
          <div
            className="relative z-10 pt-3 border-t border-[var(--outline-subtle)] flex items-center justify-between gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(hapticsEnabled, 'tap');
                  setShowTimer((v) => !v);
                }}
                className={`px-3.5 py-2 min-h-[42px] rounded-xl text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  showTimer
                    ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                    : 'bg-[var(--surface-container)] text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]'
                }`}
              >
                <Timer className="w-3.5 h-3.5" />
                {showTimer ? 'Hide Timer' : `Timer · ${card.suggestedMinutes}m`}
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic(hapticsEnabled, 'tap');
                  onOpenReflection();
                }}
                className="px-3.5 py-2 min-h-[42px] rounded-xl text-xs font-medium bg-[var(--surface-container)] text-[var(--on-surface)] hover:bg-[var(--surface-container-high)] flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <PenLine className="w-3.5 h-3.5" />
                Reflect
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic(hapticsEnabled, 'tap');
                onToggleFavorite();
              }}
              aria-label={isFavorite ? 'Remove favorite' : 'Favorite card'}
              className={`min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center transition-colors ${
                isFavorite
                  ? 'text-[var(--primary)] bg-[var(--primary-container)]/70'
                  : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-container)]'
              }`}
            >
              <Heart className="w-4 h-4" fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
