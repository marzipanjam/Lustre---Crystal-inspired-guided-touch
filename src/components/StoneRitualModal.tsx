import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronLeft, ChevronRight, Gem, ShieldCheck, X } from 'lucide-react';
import { CrystalCard } from '../types';
import { getChakraById } from '../data/references';
import { ChakraSymbol } from './ChakraSymbol';
import { CrystalVisual } from './CrystalVisual';
import { BreathingHaloTimer } from './BreathingHaloTimer';
import { triggerHaptic } from '../utils/haptics';
import { soundEngine } from '../utils/soundEngine';

interface StoneRitualModalProps {
  card: CrystalCard | null;
  isOwned: boolean;
  onSetOwned: (stoneId: string, owned: boolean) => void;
  onClose: () => void;
  hapticsEnabled: boolean;
}

export const StoneRitualModal: React.FC<StoneRitualModalProps> = ({
  card,
  isOwned,
  onSetOwned,
  onClose,
  hapticsEnabled,
}) => {
  const [stage, setStage] = useState<'confirm' | 'ritual' | 'visualize'>('confirm');
  const [stepIndex, setStepIndex] = useState(0);

  if (!card) return null;

  const chakra = getChakraById(card.chakraId);
  const steps = card.stoneRitual.steps;

  const handleConfirmYes = () => {
    triggerHaptic(hapticsEnabled, 'swap');
    soundEngine.playGentleChime('soft');
    onSetOwned(card.id, true);
    setStepIndex(0);
    setStage('ritual');
  };

  const handleConfirmNo = () => {
    triggerHaptic(hapticsEnabled, 'tap');
    setStage('visualize');
  };

  const handleClose = () => {
    setStage('confirm');
    setStepIndex(0);
    onClose();
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-sm"
        onClick={handleClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.98 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] shadow-2xl p-5 sm:p-7 space-y-5"
        >
          {/* Sheet Drag Handle (mobile) + Header */}
          <div className="sm:hidden w-10 h-1.5 rounded-full bg-[var(--outline-subtle)] mx-auto -mt-1 mb-2" />

          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[var(--primary-container)] text-[var(--on-primary-container)] flex items-center justify-center shrink-0">
                <Gem className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif-display text-2xl font-medium text-[var(--on-surface)] leading-tight">
                  {card.stoneName} Ritual
                </h3>
                <p className="text-xs text-[var(--on-surface-muted)] flex items-center gap-1.5 mt-0.5">
                  <ChakraSymbol chakraId={card.chakraId} size={14} className="text-[var(--primary)]" />
                  <span>
                    {chakra.name} Chakra · {card.stoneRitual.durationMinutes} min guided meditation
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close stone meditation"
              className="min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center text-[var(--on-surface-muted)] hover:bg-[var(--surface-container)] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* STAGE 1: Ask if user owns the physical stone */}
          {stage === 'confirm' && (
            <div className="space-y-5">
              <div className="flex flex-col items-center text-center py-2">
                <CrystalVisual card={card} mode="thumb" className="w-32 h-32 mb-4" />
                <h4 className="font-serif-display text-2xl text-[var(--on-surface)] text-balance">
                  Do you have a physical {card.stoneName} with you?
                </h4>
                <p className="text-sm text-[var(--on-surface-muted)] mt-2 max-w-sm leading-relaxed">
                  If you own this stone, we can guide you through a short crystal placement and breath
                  meditation before or alongside your partner touch ritual.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleConfirmYes}
                  className="min-h-[48px] px-4 py-3 rounded-2xl bg-[var(--primary)] text-[var(--on-primary)] text-sm font-medium flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.98] transition-all"
                >
                  <Check className="w-4 h-4" />
                  Yes, start stone ritual
                </button>
                <button
                  type="button"
                  onClick={handleConfirmNo}
                  className="min-h-[48px] px-4 py-3 rounded-2xl bg-[var(--surface-container)] text-[var(--on-surface)] text-sm font-medium hover:bg-[var(--surface-container-high)] active:scale-[0.98] transition-all"
                >
                  Not right now
                </button>
              </div>

              {isOwned && (
                <div className="flex items-center justify-between pt-2 border-t border-[var(--outline-subtle)] text-xs text-[var(--on-surface-muted)]">
                  <span>Saved in your personal crystal collection</span>
                  <button
                    type="button"
                    onClick={() => onSetOwned(card.id, false)}
                    className="text-[var(--primary)] hover:underline font-medium"
                  >
                    Mark as not owned
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STAGE 2: Short Guided Crystal Healing Meditation */}
          {stage === 'ritual' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[var(--surface-container)] p-4 space-y-1.5">
                <p className="text-xs font-semibold text-[var(--primary)]">Stone Placement</p>
                <p className="text-sm text-[var(--on-surface)] leading-relaxed">
                  {card.stoneRitual.placement}
                </p>
              </div>

              {card.stoneRitual.groundingNote && (
                <div className="rounded-2xl bg-[var(--secondary-container)]/70 p-4 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[var(--on-secondary-container)] shrink-0 mt-0.5" />
                  <p className="text-xs text-[var(--on-secondary-container)] leading-relaxed">
                    {card.stoneRitual.groundingNote}
                  </p>
                </div>
              )}

              {/* Stepper */}
              <div className="rounded-2xl border border-[var(--outline-subtle)] bg-[var(--surface)]/70 p-5 space-y-4">
                <div className="flex items-center justify-between text-xs text-[var(--on-surface-muted)]">
                  <span>
                    Step {stepIndex + 1} of {steps.length}
                  </span>
                  <div className="flex gap-1.5">
                    {steps.map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === stepIndex
                            ? 'w-5 bg-[var(--primary)]'
                            : idx < stepIndex
                              ? 'w-2 bg-[var(--primary)]/50'
                              : 'w-2 bg-[var(--outline-subtle)]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <p className="font-serif-display text-2xl leading-relaxed text-[var(--on-surface)] text-balance">
                  {steps[stepIndex]}
                </p>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    disabled={stepIndex === 0}
                    onClick={() => {
                      triggerHaptic(hapticsEnabled, 'tap');
                      setStepIndex((i) => Math.max(0, i - 1));
                    }}
                    className="min-h-[42px] px-3.5 rounded-xl text-xs font-medium text-[var(--on-surface-muted)] hover:bg-[var(--surface-container)] disabled:opacity-35 flex items-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>

                  {stepIndex < steps.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(hapticsEnabled, 'tap');
                        setStepIndex((i) => i + 1);
                      }}
                      className="min-h-[42px] px-4 rounded-xl text-xs font-medium bg-[var(--primary)] text-[var(--on-primary)] flex items-center gap-1"
                    >
                      Next Step
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playGentleChime('complete');
                        triggerHaptic(hapticsEnabled, 'complete');
                        handleClose();
                      }}
                      className="min-h-[42px] px-4 rounded-xl text-xs font-medium bg-[var(--primary)] text-[var(--on-primary)]"
                    >
                      Complete Ritual
                    </button>
                  )}
                </div>
              </div>

              <div className="text-center px-2">
                <p className="font-serif-display italic text-lg text-[var(--on-surface-muted)]">
                  “{card.stoneRitual.affirmation}”
                </p>
              </div>

              <BreathingHaloTimer
                defaultMinutes={card.stoneRitual.durationMinutes}
                hapticsEnabled={hapticsEnabled}
                compact
              />
            </div>
          )}

          {/* STAGE 3: Gentle fallback when stone is not owned */}
          {stage === 'visualize' && (
            <div className="space-y-4 text-center py-2">
              <p className="font-serif-display text-2xl text-[var(--on-surface)] text-balance">
                No physical stone is needed to begin.
              </p>
              <p className="text-sm text-[var(--on-surface-muted)] leading-relaxed">
                Simply rest warm palms where {card.stoneName} belongs ({chakra.location.toLowerCase()})
                and invite its somatic quality: <span className="text-[var(--on-surface)]">{card.somaticQuality.toLowerCase()}</span>.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 min-h-[46px] rounded-2xl bg-[var(--primary)] text-[var(--on-primary)] text-sm font-medium"
                >
                  Return to Touch Card
                </button>
                <button
                  type="button"
                  onClick={() => setStage('ritual')}
                  className="flex-1 min-h-[46px] rounded-2xl bg-[var(--surface-container)] text-[var(--on-surface)] text-sm font-medium hover:bg-[var(--surface-container-high)]"
                >
                  Preview Guided Steps
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
