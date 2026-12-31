import React, { useState } from 'react';
import { ArrowRight, Clock, Repeat } from 'lucide-react';
import { CrystalCard, JourneyArc } from '../types';
import { JOURNEY_ARCS } from '../data/journeys';
import { getChakraById } from '../data/references';
import { CrystalVisual } from './CrystalVisual';
import { ChakraSymbol } from './ChakraSymbol';
import { triggerHaptic } from '../utils/haptics';

interface JourneysViewProps {
  allCrystals: CrystalCard[];
  participantsLabel: string;
  hapticsEnabled: boolean;
  onLaunchJourney: (journey: JourneyArc, swapEnabled: boolean) => void;
}

export const JourneysView: React.FC<JourneysViewProps> = ({
  allCrystals,
  participantsLabel,
  hapticsEnabled,
  onLaunchJourney,
}) => {
  const [swapEnabled, setSwapEnabled] = useState(true);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-serif-display text-4xl sm:text-5xl font-medium text-[var(--on-surface)] tracking-tight text-balance">
            Curated Energetic Journeys
          </h1>
          <p className="text-sm sm:text-base text-[var(--on-surface-muted)] leading-relaxed">
            Multi-card sequences arranged along authentic 13-chakra progressions and Classical Chinese
            meridian arcs, guiding {participantsLabel} from grounding arrival to closing stillness.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(hapticsEnabled, 'tap');
            setSwapEnabled((s) => !s);
          }}
          className={`min-h-[44px] px-4 py-2.5 rounded-2xl border border-[var(--outline-subtle)] text-xs font-medium flex items-center gap-2 self-start md:self-auto whitespace-nowrap transition-colors ${
            swapEnabled
              ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
              : 'bg-[var(--surface-container)] text-[var(--on-surface-muted)]'
          }`}
        >
          <Repeat className="w-3.5 h-3.5" />
          Partner swaps: {swapEnabled ? 'On' : 'Off'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {JOURNEY_ARCS.map((arc, index) => {
          const cards = arc.cardIds
            .map((id) => allCrystals.find((c) => c.id === id))
            .filter((c): c is CrystalCard => Boolean(c));

          return (
            <article
              key={arc.id}
              className="rounded-3xl bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] p-6 sm:p-7 flex flex-col justify-between gap-6 transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(0,0,0,0.18)]"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 text-xs text-[var(--on-surface-muted)]">
                  <span>
                    0{index + 1}. Curated Arc · {cards.length} stones
                  </span>
                  <span className="flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    ~{arc.estimatedMinutes} min
                  </span>
                </div>

                <div>
                  <h2 className="font-serif-display text-3xl font-medium text-[var(--on-surface)] text-balance">
                    {arc.title}
                  </h2>
                  <p className="text-sm text-[var(--on-surface-muted)] mt-1.5 leading-relaxed">
                    {arc.subtitle}
                  </p>
                </div>

                <p className="text-xs font-medium text-[var(--primary)]">
                  {arc.energeticProgression}
                </p>

                {/* Stone Sequence Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2">
                  {cards.map((stone) => {
                    const ch = getChakraById(stone.chakraId);
                    return (
                      <div
                        key={stone.id}
                        className="rounded-2xl bg-[var(--surface-container)]/80 p-2.5 flex flex-col items-center text-center gap-1.5"
                      >
                        <CrystalVisual card={stone} mode="thumb" className="w-12 h-12 rounded-xl" />
                        <span className="text-xs font-medium text-[var(--on-surface)] leading-tight line-clamp-1">
                          {stone.stoneName}
                        </span>
                        <span className="text-[10px] text-[var(--on-surface-muted)] flex items-center gap-1">
                          <ChakraSymbol chakraId={stone.chakraId} size={11} className="text-[var(--primary)]" />
                          <span className="truncate max-w-[74px]">{ch.name}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic(hapticsEnabled, 'swap');
                  onLaunchJourney(arc, swapEnabled);
                }}
                className="w-full min-h-[48px] px-5 rounded-2xl bg-[var(--primary)] text-[var(--on-primary)] text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.99] transition-all"
              >
                Begin Journey
                <ArrowRight className="w-4 h-4" />
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
};
