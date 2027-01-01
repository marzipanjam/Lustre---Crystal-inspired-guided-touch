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
        className="card-3d-inner relative w-full min-h-[560px] sm:min-h-[610px] cursor-pointer"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{
          type: 'spring',
          stiffness: 220,
          damping: 26,
          mass: 0.85,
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
        <div className="card-face corner-frame absolute inset-0 bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] flex flex-col justify-between p-5 sm:p-6 overflow-hidden">
          {/* Top Bar on Card Front */}
          <div className="relative z-10 grid grid-cols-3 items-center pb-3">
            {/* Top-Left: Owned Stone Ritual Trigger */}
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
                className={`min-h-[44px] min-w-[44px] border flex items-center justify-center transition-colors active:scale-95 ${
                  isOwned
                    ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                    : 'bg-transparent border-[var(--outline-subtle)] text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] hover:border-[var(--outline-strong)]'
                }`}
              >
                <Gem className="w-[18px] h-[18px]" strokeWidth={1.6} />
              </button>
            </div>

            {/* Top-Middle: Chakra Glyph + Index */}
            <div className="flex flex-col items-center justify-center">
              <div
                className="flex items-center justify-center w-9 h-9 text-[var(--primary)]"
                title={`Chakra ${chakra.number}: ${chakra.name} (${chakra.sanskritOrTraditional})`}
              >
                <ChakraSymbol chakraId={card.chakraId} size={28} />
              </div>
              <span className="font-mono-tech text-[11px] text-[var(--on-surface-muted)] whitespace-nowrap">
                {String(chakra.number).padStart(2, '0')} · {chakra.name}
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
                className={`min-h-[44px] min-w-[44px] border flex items-center justify-center transition-colors active:scale-95 ${
                  isFavorite
                    ? 'text-[var(--primary)] border-[var(--primary)] bg-[var(--primary-container)]'
                    : 'bg-transparent border-[var(--outline-subtle)] text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] hover:border-[var(--outline-strong)]'
                }`}
              >
                <Heart
                  className="w-[18px] h-[18px]"
                  fill={isFavorite ? 'currentColor' : 'none'}
                  strokeWidth={1.6}
                />
              </button>
            </div>
          </div>

          <div className="dot-rule w-full" aria-hidden="true" />

          {/* Optional Guided Session Role Cue */}
          {turnBanner && (
            <div className="relative z-10 mt-3 text-center">
              <p className="font-mono-tech text-[11px] text-[var(--on-surface-muted)]">
                {turnBanner.stepLabel} ·{' '}
                <span className="font-semibold text-[var(--on-surface)]">{turnBanner.giver}</span>{' '}
                →{' '}
                <span className="font-semibold text-[var(--on-surface)]">
                  {turnBanner.receiver}
                </span>
              </p>
            </div>
          )}

          {/* Centerpiece: Diecut 3-Color Vector Wireframe Plate */}
          <div className="relative z-10 flex-1 flex items-center justify-center my-3">
            <CrystalVisual card={card} mode="hero" />
          </div>

          <div className="dot-rule w-full mb-3" aria-hidden="true" />

          {/* Below Center Crystal: Stone Name & Quiet Flip Prompt */}
          <div className="relative z-10 text-center space-y-1.5">
            <h2 className="font-serif-display text-4xl sm:text-[44px] font-medium tracking-tight text-[var(--on-surface)] leading-[1.06] text-balance">
              {card.stoneName}
            </h2>
            <p className="font-mono-tech text-[11px] text-[var(--on-surface-muted)] flex items-center justify-center gap-2">
              <span>{card.mineralClass}</span>
              <span aria-hidden="true">/</span>
              <span>{card.suggestedMinutes} min</span>
              <span aria-hidden="true">/</span>
              <span>Tap to reveal</span>
            </p>
          </div>
        </div>

        {/* ==================== REVERSE FACE ==================== */}
        <div className="card-face card-face-back corner-frame absolute inset-0 bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] flex flex-col justify-between p-5 sm:p-6 overflow-hidden">
          {/* Subtle Wireframe Watermark in Background */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
            <CrystalVisual card={card} mode="backdrop" />
          </div>

          {/* Reverse Header */}
          <div className="relative z-10 flex items-start justify-between gap-3 pb-3 border-b border-[var(--outline-subtle)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="text-[var(--primary)] shrink-0">
                <ChakraSymbol chakraId={card.chakraId} size={22} />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif-display text-2xl font-medium text-[var(--on-surface)] leading-none truncate">
                  {card.stoneName}
                </h3>
                <p className="font-mono-tech text-[11px] text-[var(--on-surface-muted)] mt-1 truncate">
                  {chakra.name} · {meridianNames}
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
              className="min-h-[42px] min-w-[42px] border border-[var(--outline-subtle)] flex items-center justify-center text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] hover:border-[var(--outline-strong)] transition-colors shrink-0"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>

          {/* Reverse Main Content */}
          <div className="relative z-10 flex-1 overflow-y-auto py-4 space-y-5 pr-0.5">
            {turnBanner && (
              <p className="font-mono-tech text-[11px] font-medium text-[var(--primary)]">
                {turnBanner.giver} offers touch → {turnBanner.receiver} receives
              </p>
            )}

            <div className="space-y-2.5">
              <p className="font-serif-display italic text-xl text-[var(--primary)] leading-snug">
                {card.poeticTitle}
              </p>
              <p className="font-serif-display text-[23px] sm:text-[26px] leading-[1.38] text-[var(--on-surface)] text-balance">
                {card.prompt}
              </p>
            </div>

            {/* Mindful Hands / Mouth / Sensory Limitation */}
            {card.constraint && (
              <div className="border border-[var(--outline-strong)] bg-[var(--primary-container)] px-4 py-3">
                <p className="font-mono-tech text-[11px] font-medium text-[var(--on-primary-container)] mb-1">
                  Boundary
                </p>
                <p className="text-sm font-medium text-[var(--on-primary-container)] leading-snug">
                  {card.constraint}
                </p>
              </div>
            )}

            {/* Breath Cue */}
            <div className="space-y-1">
              <p className="font-mono-tech text-[11px] font-medium text-[var(--on-surface)]">
                Breath & Pace
              </p>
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
              className="pt-3 border-t border-[var(--outline-subtle)]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(hapticsEnabled, 'tap');
                  setShowLineage((s) => !s);
                }}
                className="w-full flex items-center justify-between py-1.5 font-mono-tech text-[11px] text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] transition-colors"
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
                    className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[var(--primary)] hover:underline pt-1"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Open cited sources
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
                className={`px-3.5 py-2 min-h-[44px] border font-mono-tech text-xs flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  showTimer
                    ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                    : 'bg-transparent border-[var(--outline-subtle)] text-[var(--on-surface)] hover:border-[var(--outline-strong)]'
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
                className="px-3.5 py-2 min-h-[44px] border border-[var(--outline-subtle)] bg-transparent text-[var(--on-surface)] hover:border-[var(--outline-strong)] font-mono-tech text-xs flex items-center gap-1.5 whitespace-nowrap transition-colors"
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
              className={`min-h-[44px] min-w-[44px] border flex items-center justify-center transition-colors ${
                isFavorite
                  ? 'text-[var(--primary)] border-[var(--primary)] bg-[var(--primary-container)]'
                  : 'border-[var(--outline-subtle)] text-[var(--on-surface-muted)] hover:border-[var(--outline-strong)]'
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
