import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { CrystalCard } from '../types';
import { getChakraById } from '../data/references';
import { ChakraSymbol } from './ChakraSymbol';
import { triggerHaptic } from '../utils/haptics';

interface ReflectionModalProps {
  card: CrystalCard;
  partnersLabel: string;
  journeyTitle?: string;
  hapticsEnabled: boolean;
  onSave: (note: string) => void;
  onClose: () => void;
}

export const ReflectionModal: React.FC<ReflectionModalProps> = ({
  card,
  partnersLabel,
  journeyTitle,
  hapticsEnabled,
  onSave,
  onClose,
}) => {
  const [note, setNote] = useState('');
  const chakra = getChakraById(card.chakraId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    triggerHaptic(hapticsEnabled, 'tap');
    onSave(note.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="corner-frame w-full sm:max-w-lg bg-[var(--surface-elevated)] border border-[var(--outline-strong)] p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ChakraSymbol chakraId={card.chakraId} size={22} className="text-[var(--primary)]" />
            <div>
              <h3 className="font-serif-display text-2xl font-medium text-[var(--on-surface)]">
                Private Reflection
              </h3>
              <p className="font-mono-tech text-[11px] text-[var(--on-surface-muted)]">
                {card.stoneName} · {chakra.name} · {partnersLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reflection"
            className="min-h-[44px] min-w-[44px] border border-[var(--outline-subtle)] hover:border-[var(--outline-strong)] flex items-center justify-center text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.6} />
          </button>
        </div>

        <div className="dot-rule w-full" aria-hidden="true" />

        <form onSubmit={handleSubmit} className="space-y-4">
          {journeyTitle && (
            <p className="font-mono-tech text-[11px] text-[var(--primary)]">Journey: {journeyTitle}</p>
          )}
          <textarea
            rows={4}
            autoFocus
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What softened, felt surprising, or stayed with you after this touch?"
            className="w-full p-4 bg-[var(--surface-container)] border border-[var(--outline-subtle)] focus:border-[var(--primary)] text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-muted)] focus:outline-none leading-relaxed"
          />

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 border border-[var(--outline-subtle)] hover:border-[var(--outline-strong)] font-mono-tech text-xs text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!note.trim()}
              className="min-h-[44px] px-5 bg-[var(--primary)] text-[var(--on-primary)] border border-[var(--primary)] font-mono-tech text-xs uppercase tracking-[0.06em] font-medium disabled:opacity-40"
            >
              Save to Device
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
