import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, PenLine, Plus, Shuffle, Sparkles, Trash2 } from 'lucide-react';
import { BodyArea, CrystalCard } from '../types';
import { triggerHaptic } from '../utils/haptics';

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
  label: string;
  somaticHint: string;
}[] = [
  { id: 'face-head', label: 'Face & Head', somaticHint: 'Brow, temples & crown' },
  { id: 'neck-throat', label: 'Neck & Throat', somaticHint: 'Jawline, nape & collarbones' },
  { id: 'chest-sternum', label: 'Chest & Sternum', somaticHint: 'Heart center & ribs' },
  { id: 'arms-hands', label: 'Arms & Hands', somaticHint: 'Inner arms, wrists & palms' },
  { id: 'spine-back', label: 'Back & Spine', somaticHint: 'Shoulders, spine & sacrum' },
  { id: 'abdomen-sacrum', label: 'Belly & Sacrum', somaticHint: 'Solar plexus, waist & hips' },
  { id: 'feet-ankles', label: 'Feet & Ankles', somaticHint: 'Soles, arches & heels' },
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
    <div className="max-w-2xl mx-auto py-2 sm:py-6">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-[28px] bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] p-6 sm:p-10 shadow-[0_22px_54px_-28px_rgba(0,0,0,0.14)]"
      >
        {!editingNames && hasSavedName ? (
          <div className="space-y-8">
            {/* Simple Warm Greeting */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h1 className="font-serif-display text-4xl sm:text-5xl font-medium text-[var(--on-surface)] tracking-tight leading-[1.1] text-balance">
                  Welcome, {userName}.
                </h1>
                {partnerLine && (
                  <p className="text-sm text-[var(--on-surface-muted)]">{partnerLine}</p>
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
                className="min-h-[42px] px-3.5 rounded-2xl bg-[var(--surface-container)] hover:bg-[var(--surface-container-high)] text-xs font-medium text-[var(--on-surface)] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <PenLine className="w-3.5 h-3.5" />
                Edit
              </button>
            </div>

            {/* Touch Weighting Check-In (Unified inside the single Home card) */}
            <div className="pt-7 border-t border-[var(--outline-subtle)] space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--on-surface)] leading-snug text-balance">
                    Is there somewhere you want or need to be touched right now?
                  </h2>
                  <p className="text-xs text-[var(--on-surface-muted)]">
                    {desiredTouchAreas.length > 0
                      ? `${matchingResonanceCount} crystals weighted 4× on random draws`
                      : `Optional — weights random draws across all ${allCrystals.length} crystals`}
                  </p>
                </div>

                {desiredTouchAreas.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(hapticsEnabled, 'tap');
                      onClearDesiredAreas();
                    }}
                    className="text-xs font-medium text-[var(--primary)] hover:underline whitespace-nowrap shrink-0 pt-1"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                      className={`min-h-[56px] px-4 py-3 rounded-2xl text-left border transition-all active:scale-[0.98] ${
                        selected
                          ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)] border-[var(--primary)]/40'
                          : 'bg-[var(--surface-container)]/75 text-[var(--on-surface)] border-transparent hover:bg-[var(--surface-container-high)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">{area.label}</span>
                        {selected && <Check className="w-4 h-4 shrink-0" />}
                      </div>
                      <p className="text-xs opacity-75 mt-0.5 truncate">{area.somaticHint}</p>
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
                  className="min-h-[48px] px-6 rounded-2xl bg-[var(--primary)] text-[var(--on-primary)] text-sm font-semibold flex items-center gap-2 whitespace-nowrap hover:opacity-95 active:scale-[0.98] transition-all"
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
                  className="min-h-[48px] px-4 rounded-2xl bg-[var(--surface-container)] hover:bg-[var(--surface-container-high)] text-[var(--on-surface)] text-sm font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-[var(--primary)]" />
                  Guided Session
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Simplified First Home Card: Welcome. Who is here? */
          <form onSubmit={handleSaveNames} className="space-y-6">
            <div className="space-y-1">
              <p className="font-serif-display text-2xl sm:text-3xl text-[var(--primary)] leading-tight">
                Welcome.
              </p>
              <h1 className="font-serif-display text-4xl sm:text-5xl font-medium text-[var(--on-surface)] tracking-tight leading-[1.08]">
                Who is here?
              </h1>
            </div>

            <div className="space-y-4">
              <input
                type="text"
                required
                aria-label="Your name"
                value={draftUser}
                onChange={(e) => setDraftUser(e.target.value)}
                placeholder="Your name"
                className="w-full min-h-[50px] px-4 rounded-2xl bg-[var(--surface-container)] border border-[var(--outline-subtle)] text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />

              <div className="space-y-2.5">
                {draftPartners.map((pName, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      aria-label={idx === 0 ? 'Partner name (optional)' : `Partner ${idx + 1} name (optional)`}
                      value={pName}
                      onChange={(e) => handlePartnerChange(idx, e.target.value)}
                      placeholder={
                        idx === 0
                          ? 'Partner’s name (optional)'
                          : `Partner ${idx + 1} (optional)`
                      }
                      className="flex-1 min-h-[48px] px-4 rounded-2xl bg-[var(--surface-container)] border border-[var(--outline-subtle)] text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                    />
                    {draftPartners.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemovePartnerBox(idx)}
                        aria-label={`Remove partner ${idx + 1}`}
                        className="min-h-[48px] min-w-[48px] rounded-2xl bg-[var(--surface-container)] text-[var(--on-surface-muted)] hover:text-red-500 flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={handleAddPartnerBox}
                  className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[var(--primary)] hover:bg-[var(--surface-container)] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add another partner
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={!draftUser.trim()}
                className="min-h-[48px] px-6 rounded-2xl bg-[var(--primary)] text-[var(--on-primary)] text-sm font-semibold flex items-center gap-2 hover:opacity-95 active:scale-[0.98] transition-all disabled:opacity-40"
              >
                <Check className="w-4 h-4" />
                {hasSavedName ? 'Save' : 'Continue'}
              </button>

              {hasSavedName ? (
                <button
                  type="button"
                  onClick={() => setEditingNames(false)}
                  className="min-h-[48px] px-4 rounded-2xl bg-[var(--surface-container)] text-sm font-medium text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]"
                >
                  Cancel
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenDeck}
                  className="min-h-[48px] px-4 rounded-2xl text-sm font-medium text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]"
                >
                  Skip
                </button>
              )}
            </div>
          </form>
        )}
      </motion.section>
    </div>
  );
};
