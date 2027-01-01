import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, PenLine, Plus, Shuffle, SlidersHorizontal, Trash2 } from 'lucide-react';
import { BodyArea, CrystalCard } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { CrystalDotGlyph } from './CrystalDotGlyph';

interface HomeViewProps {
  userName: string;
  partnerNames: string[];
  desiredTouchAreas: BodyArea[];
  allCrystals: CrystalCard[];
  hapticsEnabled: boolean;
  onUpdateProfile: (userName: string, partnerNames: string[]) => void;
  onToggleDesiredArea: (area: BodyArea) => void;
  onClearDesiredAreas: () => void;
  onDrawWeightedCard: () => void;
  onOpenDeck: () => void;
  onOpenGuidedSession: () => void;
}

const TOUCH_AREA_OPTIONS: {
  id: BodyArea;
  index: string;
  label: string;
  somaticHint: string;
}[] = [
  { id: 'face-head', index: '01', label: 'Face & Head', somaticHint: 'Brow, temples, crown' },
  { id: 'neck-throat', index: '02', label: 'Neck & Throat', somaticHint: 'Jawline, nape, collar' },
  { id: 'chest-sternum', index: '03', label: 'Chest & Sternum', somaticHint: 'Heart center, ribs' },
  { id: 'arms-hands', index: '04', label: 'Arms & Hands', somaticHint: 'Inner arms, wrists, palms' },
  { id: 'spine-back', index: '05', label: 'Back & Spine', somaticHint: 'Shoulders, spine, sacrum' },
  { id: 'abdomen-sacrum', index: '06', label: 'Belly & Sacrum', somaticHint: 'Solar plexus, hips' },
  { id: 'feet-ankles', index: '07', label: 'Feet & Ankles', somaticHint: 'Soles, arches, heels' },
];

export const HomeView: React.FC<HomeViewProps> = ({
  userName,
  partnerNames,
  desiredTouchAreas,
  allCrystals,
  hapticsEnabled,
  onUpdateProfile,
  onToggleDesiredArea,
  onClearDesiredAreas,
  onDrawWeightedCard,
  onOpenDeck,
  onOpenGuidedSession,
}) => {
  const hasSavedName = userName.trim().length > 0;
  const [editingNames, setEditingNames] = useState(!hasSavedName);
  const [draftUser, setDraftUser] = useState(userName);
  const [draftPartners, setDraftPartners] = useState<string[]>(
    partnerNames.length > 0 ? partnerNames : ['']
  );

  const activePartners = partnerNames.map((p) => p.trim()).filter(Boolean);

  const matchingResonanceCount =
    desiredTouchAreas.length === 0
      ? allCrystals.length
      : allCrystals.filter((c) => c.bodyAreas.some((area) => desiredTouchAreas.includes(area)))
          .length;

  const handleSaveNames = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedUser = draftUser.trim();
    if (!cleanedUser) return;
    const cleanedPartners = draftPartners.map((p) => p.trim()).filter(Boolean);
    triggerHaptic(hapticsEnabled, 'tap');
    onUpdateProfile(cleanedUser, cleanedPartners);
    setDraftPartners(cleanedPartners.length > 0 ? cleanedPartners : ['']);
    setEditingNames(false);
  };

  const handleAddPartnerBox = () => {
    triggerHaptic(hapticsEnabled, 'tap');
    setDraftPartners((prev) => [...prev, '']);
  };

  const handlePartnerChange = (index: number, value: string) => {
    setDraftPartners((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const handleRemovePartnerBox = (index: number) => {
    triggerHaptic(hapticsEnabled, 'tap');
    setDraftPartners((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length > 0 ? next : [''];
    });
  };

  const partnerLine =
    activePartners.length === 0
      ? null
      : activePartners.length === 1
        ? `with ${activePartners[0]}`
        : `with ${activePartners.slice(0, -1).join(', ')} & ${activePartners[activePartners.length - 1]}`;

  return (
    <div className="max-w-2xl mx-auto py-3 sm:py-8">
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="corner-frame bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] p-6 sm:p-10"
      >
        {!editingNames && hasSavedName ? (
          <div className="space-y-8">
            {/* Brand Lockup + Greeting */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-[var(--primary)]">
                  <CrystalDotGlyph size={20} label="Lustre crystal glyph" />
                  <span className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[var(--on-surface)]">
                    Lustre
                  </span>
                </div>
                <h1 className="font-serif-display text-4xl sm:text-5xl font-medium text-[var(--on-surface)] tracking-tight leading-[1.06] text-balance">
                  Welcome, {userName}.
                </h1>
                {partnerLine && (
                  <p className="font-mono-tech text-xs text-[var(--on-surface-muted)]">
                    {partnerLine}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic(hapticsEnabled, 'tap');
                  setDraftUser(userName);
                  setDraftPartners(activePartners.length > 0 ? activePartners : ['']);
                  setEditingNames(true);
                }}
                aria-label="Edit names"
                className="min-h-[42px] px-3.5 border border-[var(--outline-subtle)] hover:border-[var(--outline-strong)] font-mono-tech text-xs text-[var(--on-surface)] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <PenLine className="w-3.5 h-3.5" />
                Edit
              </button>
            </div>

            <div className="dot-rule w-full" aria-hidden="true" />

            {/* Touch Weighting Check-In */}
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <h2 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--on-surface)] leading-snug text-balance">
                    Is there somewhere you want or need to be touched right now?
                  </h2>
                  <p className="font-mono-tech text-[11px] text-[var(--on-surface-muted)]">
                    {desiredTouchAreas.length > 0
                      ? `${matchingResonanceCount} crystals weighted 4x on random draws`
                      : `Optional · weights draws across ${allCrystals.length} crystals`}
                  </p>
                </div>

                {desiredTouchAreas.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(hapticsEnabled, 'tap');
                      onClearDesiredAreas();
                    }}
                    className="font-mono-tech text-[11px] text-[var(--primary)] hover:underline whitespace-nowrap shrink-0 pt-1"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-l border-[var(--outline-subtle)]">
                {TOUCH_AREA_OPTIONS.map((area) => {
                  const selected = desiredTouchAreas.includes(area.id);
                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic(hapticsEnabled, 'tap');
                        onToggleDesiredArea(area.id);
                      }}
                      className={`min-h-[60px] px-4 py-3 text-left border-r border-b border-[var(--outline-subtle)] transition-colors ${
                        selected
                          ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                          : 'bg-transparent text-[var(--on-surface)] hover:bg-[var(--surface-container)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium flex items-center gap-2">
                          <span className="font-mono-tech text-[11px] opacity-65">{area.index}</span>
                          {area.label}
                        </span>
                        {selected && <Check className="w-4 h-4 shrink-0" />}
                      </div>
                      <p className="font-mono-tech text-[11px] opacity-70 mt-1 truncate">
                        {area.somaticHint}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(hapticsEnabled, 'flip');
                    onDrawWeightedCard();
                  }}
                  className="min-h-[48px] px-6 bg-[var(--primary)] text-[var(--on-primary)] border border-[var(--primary)] font-mono-tech text-xs font-medium flex items-center gap-2 whitespace-nowrap hover:opacity-90 active:scale-[0.99] transition-all"
                >
                  <Shuffle className="w-4 h-4" />
                  {desiredTouchAreas.length > 0 ? 'Draw Weighted Crystal' : 'Draw a Crystal'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(hapticsEnabled, 'tap');
                    onOpenGuidedSession();
                  }}
                  className="min-h-[48px] px-4 border border-[var(--outline-subtle)] hover:border-[var(--outline-strong)] text-[var(--on-surface)] font-mono-tech text-xs flex items-center gap-2 whitespace-nowrap transition-colors"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--primary)]" />
                  Guided Session
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* First Home Card: Welcome. Who is here? */
          <form onSubmit={handleSaveNames} className="space-y-7">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5 text-[var(--primary)]">
                <CrystalDotGlyph size={24} label="Lustre crystal glyph" />
                <span className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[var(--on-surface)]">
                  Lustre
                </span>
              </div>
              <p className="font-serif-display italic text-2xl sm:text-3xl text-[var(--primary)] leading-tight pt-1">
                Welcome.
              </p>
              <h1 className="font-serif-display text-4xl sm:text-5xl font-medium text-[var(--on-surface)] tracking-tight leading-[1.06]">
                Who is here?
              </h1>
            </div>

            <div className="dot-rule w-full" aria-hidden="true" />

            <div className="space-y-5">
              <div>
                <label
                  htmlFor="lustre-user-name"
                  className="block font-mono-tech text-[11px] text-[var(--on-surface-muted)] mb-1.5"
                >
                  Your name
                </label>
                <input
                  id="lustre-user-name"
                  type="text"
                  required
                  value={draftUser}
                  onChange={(e) => setDraftUser(e.target.value)}
                  placeholder="Enter name"
                  className="w-full min-h-[48px] px-0 bg-transparent border-0 border-b border-[var(--outline-strong)] text-base text-[var(--on-surface)] placeholder:text-[var(--on-surface-muted)]/60 focus:outline-none focus:border-[var(--primary)]"
                />
              </div>

              <div className="space-y-3">
                {draftPartners.map((pName, idx) => (
                  <div key={idx} className="flex items-end gap-2">
                    <div className="flex-1">
                      <label
                        htmlFor={`lustre-partner-${idx}`}
                        className="block font-mono-tech text-[11px] text-[var(--on-surface-muted)] mb-1.5"
                      >
                        {idx === 0 ? 'Partner (optional)' : `Partner ${idx + 1} (optional)`}
                      </label>
                      <input
                        id={`lustre-partner-${idx}`}
                        type="text"
                        value={pName}
                        onChange={(e) => handlePartnerChange(idx, e.target.value)}
                        placeholder="Enter name"
                        className="w-full min-h-[46px] px-0 bg-transparent border-0 border-b border-[var(--outline-subtle)] text-base text-[var(--on-surface)] placeholder:text-[var(--on-surface-muted)]/60 focus:outline-none focus:border-[var(--primary)]"
                      />
                    </div>
                    {draftPartners.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemovePartnerBox(idx)}
                        aria-label={`Remove partner ${idx + 1}`}
                        className="min-h-[44px] min-w-[44px] border border-[var(--outline-subtle)] text-[var(--on-surface-muted)] hover:border-[var(--outline-strong)] hover:text-[var(--on-surface)] flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={handleAddPartnerBox}
                  className="min-h-[40px] pr-3 font-mono-tech text-[11px] text-[var(--primary)] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add another partner
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={!draftUser.trim()}
                className="min-h-[48px] px-6 bg-[var(--primary)] text-[var(--on-primary)] border border-[var(--primary)] font-mono-tech text-xs font-medium flex items-center gap-2 hover:opacity-90 active:scale-[0.99] transition-all disabled:opacity-40"
              >
                <Check className="w-4 h-4" />
                {hasSavedName ? 'Save' : 'Continue'}
              </button>

              {hasSavedName ? (
                <button
                  type="button"
                  onClick={() => setEditingNames(false)}
                  className="min-h-[48px] px-4 border border-[var(--outline-subtle)] hover:border-[var(--outline-strong)] font-mono-tech text-xs text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]"
                >
                  Cancel
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenDeck}
                  className="min-h-[48px] px-4 font-mono-tech text-xs text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] hover:underline"
                >
                  Skip to deck
                </button>
              )}
            </div>
          </form>
        )}
      </motion.section>
    </div>
  );
};
