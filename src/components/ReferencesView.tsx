import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { CrystalCard, ReferenceEntry } from '../types';
import { CHAKRAS, MERIDIANS, REFERENCES } from '../data/references';
import { ChakraSymbol } from './ChakraSymbol';
import { triggerHaptic } from '../utils/haptics';

interface ReferencesViewProps {
  allCrystals: CrystalCard[];
  highlightedRefId?: string | null;
  hapticsEnabled: boolean;
  onSelectCard: (cardId: string) => void;
}

type CategoryFilter = 'all' | ReferenceEntry['category'];

export const ReferencesView: React.FC<ReferencesViewProps> = ({
  allCrystals,
  highlightedRefId,
  hapticsEnabled,
  onSelectCard,
}) => {
  const [category, setCategory] = useState<CategoryFilter>('all');

  const filteredRefs =
    category === 'all' ? REFERENCES : REFERENCES.filter((r) => r.category === category);

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="space-y-2.5 max-w-3xl">
        <h1 className="font-serif-display text-4xl sm:text-5xl font-medium text-[var(--on-surface)] tracking-tight text-balance">
          Published Sources & Subtle-Body Lineage
        </h1>
        <p className="text-sm sm:text-base text-[var(--on-surface-muted)] leading-relaxed">
          Every crystal correspondence, 13-chakra placement, and Classical Chinese meridian pathway in
          Lustre is grounded directly in the published literature documented below—no crystals, chakras,
          or meridians have been invented.
        </p>
      </div>

      {/* Category Segmented Controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(['all', 'Crystal Healing', '13-Chakra Subtle Anatomy', 'TCM Stone Medicine'] as const).map(
          (cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                triggerHaptic(hapticsEnabled, 'tap');
                setCategory(cat);
              }}
              className={`min-h-[42px] px-4 border font-mono-tech text-[11px] uppercase tracking-[0.04em] whitespace-nowrap transition-colors ${
                category === cat
                  ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'border-[var(--outline-subtle)] bg-[var(--surface-elevated)] text-[var(--on-surface-muted)] hover:border-[var(--outline-strong)] hover:text-[var(--on-surface)]'
              }`}
            >
              {cat === 'all' ? `All (${REFERENCES.length})` : cat}
            </button>
          )
        )}
      </div>

      {/* Bibliographic Registry */}
      <section className="space-y-4">
        {filteredRefs.map((ref, idx) => {
          const citedCrystals = allCrystals.filter(
            (c) => !c.isCustom && c.referenceIds.includes(ref.id)
          );
          const isHighlighted = highlightedRefId === ref.id;

          return (
            <article
              key={ref.id}
              id={`ref-${ref.id}`}
              className={`corner-frame bg-[var(--surface-elevated)] border p-6 sm:p-7 space-y-4 transition-colors ${
                isHighlighted
                  ? 'border-[var(--primary)]'
                  : 'border-[var(--outline-subtle)]'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="space-y-1">
                  <p className="font-mono-tech text-[11px] text-[var(--on-surface-muted)]">
                    {String(idx + 1).padStart(2, '0')} · {ref.category} · {ref.year}
                    {ref.isbn ? ` · ISBN ${ref.isbn}` : ''}
                  </p>
                  <h2 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--on-surface)]">
                    {ref.title}
                    {ref.subtitle ? (
                      <span className="italic font-normal text-[var(--on-surface-muted)]">
                        {' '}
                        — {ref.subtitle}
                      </span>
                    ) : null}
                  </h2>
                  <p className="text-sm font-medium text-[var(--primary)]">
                    {ref.authors} · <span className="text-[var(--on-surface-muted)] font-normal">{ref.publisher}</span>
                  </p>
                </div>

                <BookOpen className="w-5 h-5 text-[var(--on-surface-muted)] shrink-0 hidden sm:block mt-1" strokeWidth={1.5} />
              </div>

              <p className="text-sm text-[var(--on-surface-muted)] leading-relaxed">
                {ref.scopeNote}
              </p>

              {citedCrystals.length > 0 && (
                <div className="pt-3 border-t border-[var(--outline-subtle)] space-y-2.5">
                  <p className="font-mono-tech text-[11px] uppercase tracking-[0.04em] text-[var(--on-surface)]">
                    Crystals referencing this work ({citedCrystals.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {citedCrystals.map((stone) => (
                      <button
                        key={stone.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic(hapticsEnabled, 'tap');
                          onSelectCard(stone.id);
                        }}
                        className="min-h-[34px] px-3 border border-[var(--outline-subtle)] bg-[var(--surface-container)] hover:border-[var(--primary)] hover:bg-[var(--primary)] hover:text-[var(--on-primary)] font-mono-tech text-[11px] text-[var(--on-surface)] transition-colors whitespace-nowrap"
                      >
                        {stone.stoneName}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </section>

      <div className="dot-rule w-full" aria-hidden="true" />

      {/* 13-Chakra Column Architecture Reference */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-serif-display text-3xl font-medium text-[var(--on-surface)]">
            The 13-Chakra Subtle-Body Column
          </h2>
          <p className="text-sm text-[var(--on-surface-muted)]">
            Sequential mapping from sub-personal Earth Star anchoring through the core seven centers
            and higher transpersonal gateways.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[var(--outline-subtle)]">
          {CHAKRAS.map((ch) => (
            <div
              key={ch.id}
              className="bg-[var(--surface-elevated)] border-r border-b border-[var(--outline-subtle)] p-4 space-y-2"
            >
              <div className="flex items-center gap-2.5">
                <div className="text-[var(--primary)] shrink-0">
                  <ChakraSymbol chakraId={ch.id} size={22} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[var(--on-surface)] truncate">
                    <span className="font-mono-tech text-[11px] text-[var(--on-surface-muted)] mr-1.5">
                      {String(ch.number).padStart(2, '0')}
                    </span>
                    {ch.name}
                  </h3>
                  <p className="font-mono-tech text-[10px] text-[var(--on-surface-muted)] truncate">
                    {ch.sanskritOrTraditional} · {ch.tier}
                  </p>
                </div>
              </div>
              <p className="text-xs text-[var(--on-surface-muted)]">
                <strong className="text-[var(--on-surface)] font-medium">Location: </strong>
                {ch.location}
              </p>
              <p className="text-xs text-[var(--on-surface-muted)] leading-relaxed">{ch.summary}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="dot-rule w-full" aria-hidden="true" />

      {/* TCM Meridians & Extraordinary Vessels Reference */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-serif-display text-3xl font-medium text-[var(--on-surface)]">
            TCM Meridians & Extraordinary Vessels
          </h2>
          <p className="text-sm text-[var(--on-surface-muted)]">
            Anatomical energy trains traced during partner touch, drawn from Classical Chinese Medicine
            Stone Medicine (Leslie Franks / Dr. Jeffrey C. Yuen).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[var(--outline-subtle)]">
          {MERIDIANS.map((m) => (
            <div
              key={m.id}
              className="bg-[var(--surface-elevated)] border-r border-b border-[var(--outline-subtle)] p-4 space-y-1.5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--on-surface)]">{m.name}</h3>
                <span className="font-mono-tech text-[11px] text-[var(--primary)]">{m.chineseName}</span>
              </div>
              <p className="font-mono-tech text-[10px] text-[var(--on-surface-muted)]">{m.elementOrVessel}</p>
              <p className="text-xs text-[var(--on-surface)] leading-relaxed pt-1">
                {m.anatomicalPath}
              </p>
              <p className="text-xs text-[var(--on-surface-muted)] leading-relaxed">
                {m.somaticTheme}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
