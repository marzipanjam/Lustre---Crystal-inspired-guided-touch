import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeftRight, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { BodyArea } from '../types';
import { triggerHaptic } from '../utils/haptics';

interface GuidedSessionModalProps {
  userName: string;
  partnerNames: string[];
  desiredTouchAreas: BodyArea[];
  availableCardCount: number;
  hapticsEnabled: boolean;
  onStart: (config: {
    userName: string;
    partnerNames: string[];
    participants: string[];
    turns: number;
    firstGiverIndex: number;
    swapEnabled: boolean;
    focus: 'all' | 'grounding-heart' | 'upper-transpersonal';
  }) => void;
  onClose: () => void;
}

export const GuidedSessionModal: React.FC<GuidedSessionModalProps> = ({
  userName,
  partnerNames,
  desiredTouchAreas,
  availableCardCount,
  hapticsEnabled,
  onStart,
  onClose,
}) => {
  const [selfName, setSelfName] = useState(userName || '');
  const [partners, setPartners] = useState<string[]>(
    partnerNames.length > 0 ? partnerNames : ['']
  );
  const [turns, setTurns] = useState(4);
  const [firstGiverIndex, setFirstGiverIndex] = useState(0);
  const [swapEnabled, setSwapEnabled] = useState(true);
  const [focus, setFocus] = useState<'all' | 'grounding-heart' | 'upper-transpersonal'>('all');

  const resolvedParticipants = [
    selfName.trim() || 'Partner One',
    ...partners.map((p, idx) => p.trim() || (idx === 0 ? 'Partner Two' : '')).filter(Boolean),
  ];

  const safeFirstGiver = Math.min(firstGiverIndex, resolvedParticipants.length - 1);

  const handleAddPartner = () => {
    triggerHaptic(hapticsEnabled, 'tap');
    setPartners((prev) => [...prev, '']);
  };

  const handleRemovePartner = (index: number) => {
    triggerHaptic(hapticsEnabled, 'tap');
    setPartners((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length > 0 ? next : [''];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerHaptic(hapticsEnabled, 'swap');
    const cleanedPartners = partners.map((p) => p.trim()).filter(Boolean);
    const finalParticipants = [
      selfName.trim() || 'Partner One',
      ...(cleanedPartners.length > 0 ? cleanedPartners : ['Partner Two']),
    ];

    onStart({
      userName: selfName.trim(),
      partnerNames: cleanedPartners,
      participants: finalParticipants,
      turns,
      firstGiverIndex: Math.min(safeFirstGiver, finalParticipants.length - 1),
      swapEnabled,
      focus,
    });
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
        className="corner-frame w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-[var(--surface-elevated)] border border-[var(--outline-strong)] p-6 space-y-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-serif-display text-3xl font-medium text-[var(--on-surface)]">
              Guided Turn-Based Session
            </h3>
            <p className="font-mono-tech text-[11px] text-[var(--on-surface-muted)] mt-1">
              {availableCardCount} stones ready
              {desiredTouchAreas.length > 0 ? ' · weighted to touch check-in' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close session setup"
            className="min-h-[44px] min-w-[44px] border border-[var(--outline-subtle)] hover:border-[var(--outline-strong)] flex items-center justify-center text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.6} />
          </button>
        </div>

        <div className="dot-rule w-full" aria-hidden="true" />

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Your Name + Multi-Partner Inputs */}
          <div className="space-y-3">
            <label className="space-y-1.5 block">
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)]">
                Your Name
              </span>
              <input
                type="text"
                value={selfName}
                onChange={(e) => setSelfName(e.target.value)}
                placeholder="Partner One"
                className="w-full min-h-[46px] px-3.5 bg-[var(--surface-container)] border border-[var(--outline-subtle)] focus:border-[var(--primary)] text-sm text-[var(--on-surface)] focus:outline-none"
              />
            </label>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)]">
                  Partner{partners.length > 1 ? 's' : ''}
                </span>
                <button
                  type="button"
                  onClick={handleAddPartner}
                  className="min-h-[34px] px-2.5 border border-[var(--outline-subtle)] hover:border-[var(--outline-strong)] bg-[var(--surface-container)] font-mono-tech text-[11px] text-[var(--primary)] flex items-center gap-1 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>

              {partners.map((pName, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={pName}
                    onChange={(e) =>
                      setPartners((prev) =>
                        prev.map((item, i) => (i === idx ? e.target.value : item))
                      )
                    }
                    placeholder={idx === 0 ? 'Partner Two' : `Partner ${idx + 2}`}
                    className="flex-1 min-h-[44px] px-3.5 bg-[var(--surface-container)] border border-[var(--outline-subtle)] focus:border-[var(--primary)] text-sm text-[var(--on-surface)] focus:outline-none"
                  />
                  {partners.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemovePartner(idx)}
                      aria-label={`Remove partner ${idx + 1}`}
                      className="min-h-[44px] min-w-[44px] border border-[var(--outline-subtle)] bg-[var(--surface-container)] text-[var(--on-surface-muted)] hover:border-[var(--outline-strong)] hover:text-[var(--on-surface)] flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Who offers touch first */}
          <div className="space-y-2">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)] block">
              First to offer touch
            </span>
            <div className="flex flex-wrap gap-1.5">
              {resolvedParticipants.map((label, idx) => (
                <button
                  key={`${label}-${idx}`}
                  type="button"
                  onClick={() => setFirstGiverIndex(idx)}
                  className={`min-h-[40px] px-3.5 border font-mono-tech text-xs truncate transition-colors ${
                    safeFirstGiver === idx
                      ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'border-[var(--outline-subtle)] bg-[var(--surface-container)] text-[var(--on-surface-muted)] hover:border-[var(--outline-strong)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Number of turns */}
          <div className="space-y-2">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)] block">
              Session Length
            </span>
            <div className="grid grid-cols-3 border-t border-l border-[var(--outline-subtle)]">
              {[4, 6, 8].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setTurns(count)}
                  className={`min-h-[44px] border-r border-b border-[var(--outline-subtle)] font-mono-tech text-xs transition-colors ${
                    turns === count
                      ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'bg-[var(--surface-container)] text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
                  }`}
                >
                  {count} Cards
                </button>
              ))}
            </div>
          </div>

          {/* Energetic Range Focus */}
          <div className="space-y-2">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface-muted)] block">
              Chakra Focus
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-l border-[var(--outline-subtle)]">
              {[
                { id: 'all', label: 'Full 13' },
                { id: 'grounding-heart', label: 'Earth → Heart' },
                { id: 'upper-transpersonal', label: 'Throat → Stars' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFocus(opt.id as typeof focus)}
                  className={`min-h-[44px] px-3 border-r border-b border-[var(--outline-subtle)] font-mono-tech text-[11px] whitespace-nowrap transition-colors ${
                    focus === opt.id
                      ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'bg-[var(--surface-container)] text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Partner Swap Interludes */}
          <button
            type="button"
            onClick={() => setSwapEnabled((s) => !s)}
            className="w-full min-h-[50px] px-4 py-3 border border-[var(--outline-subtle)] hover:border-[var(--outline-strong)] bg-[var(--surface-container)] flex items-center justify-between gap-3 text-left transition-colors"
          >
            <div className="flex items-center gap-3">
              <ArrowLeftRight className="w-4 h-4 text-[var(--primary)] shrink-0" />
              <div>
                <div className="text-xs font-semibold text-[var(--on-surface)]">
                  Pause & Partner Swap Prompts
                </div>
                <div className="font-mono-tech text-[10px] text-[var(--on-surface-muted)]">
                  Rotate giver & receiver between every card
                </div>
              </div>
            </div>
            <span
              className={`font-mono-tech text-xs ${
                swapEnabled ? 'text-[var(--primary)]' : 'text-[var(--on-surface-muted)]'
              }`}
            >
              {swapEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="submit"
            disabled={availableCardCount === 0}
            className="w-full min-h-[50px] bg-[var(--primary)] text-[var(--on-primary)] border border-[var(--primary)] font-mono-tech text-xs uppercase tracking-[0.06em] font-medium flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99] transition-all disabled:opacity-40"
          >
            <Sparkles className="w-4 h-4" />
            Begin Guided Session
          </button>
        </form>
      </motion.div>
    </div>
  );
};
