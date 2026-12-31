import React, { useRef, useState } from 'react';
import { Download, Heart, PenLine, Trash2, Upload } from 'lucide-react';
import { CrystalCard, ReflectionEntry } from '../types';
import { getChakraById } from '../data/references';
import { ChakraSymbol } from './ChakraSymbol';
import { CrystalVisual } from './CrystalVisual';
import { triggerHaptic } from '../utils/haptics';

interface JournalViewProps {
  reflections: ReflectionEntry[];
  favoriteCards: CrystalCard[];
  hapticsEnabled: boolean;
  onDeleteReflection: (id: string) => void;
  onSelectCard: (cardId: string) => void;
  onOpenNewReflection: () => void;
  onExportArchive: () => void;
  onImportArchive: (rawJson: string) => { ok: boolean; message: string };
}

export const JournalView: React.FC<JournalViewProps> = ({
  reflections,
  favoriteCards,
  hapticsEnabled,
  onDeleteReflection,
  onSelectCard,
  onOpenNewReflection,
  onExportArchive,
  onImportArchive,
}) => {
  const [tab, setTab] = useState<'reflections' | 'favorites'>('reflections');
  const [importStatus, setImportStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = onImportArchive(String(reader.result ?? ''));
      setImportStatus(result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-serif-display text-4xl sm:text-5xl font-medium text-[var(--on-surface)] tracking-tight">
            Private Reflections & Keepsakes
          </h1>
          <p className="text-sm text-[var(--on-surface-muted)]">
            Stored strictly on this device — export anytime to back up or carry between personal devices.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(hapticsEnabled, 'tap');
            onOpenNewReflection();
          }}
          className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-[var(--primary)] text-[var(--on-primary)] text-sm font-medium flex items-center gap-2 whitespace-nowrap self-start sm:self-auto"
        >
          <PenLine className="w-4 h-4" />
          Write Reflection
        </button>
      </div>

      {/* Segmented Switcher & Local Backup Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-2xl bg-[var(--surface-container)] self-start">
          <button
            type="button"
            onClick={() => setTab('reflections')}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === 'reflections'
                ? 'bg-[var(--surface-elevated)] text-[var(--on-surface)] shadow-xs'
                : 'text-[var(--on-surface-muted)]'
            }`}
          >
            Reflections ({reflections.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('favorites')}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === 'favorites'
                ? 'bg-[var(--surface-elevated)] text-[var(--on-surface)] shadow-xs'
                : 'text-[var(--on-surface-muted)]'
            }`}
          >
            Favorites ({favoriteCards.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(hapticsEnabled, 'tap');
              onExportArchive();
            }}
            className="min-h-[42px] px-3.5 rounded-xl bg-[var(--surface-container)] hover:bg-[var(--surface-container-high)] text-xs font-medium text-[var(--on-surface)] flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Backup
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[42px] px-3.5 rounded-xl bg-[var(--surface-container)] hover:bg-[var(--surface-container-high)] text-xs font-medium text-[var(--on-surface)] flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>

      {importStatus && (
        <div className="rounded-2xl bg-[var(--surface-container)] border border-[var(--outline-subtle)] px-4 py-3 text-xs text-[var(--on-surface)]">
          {importStatus.message}
        </div>
      )}

      {/* Reflections Tab */}
      {tab === 'reflections' && (
        <div className="space-y-4">
          {reflections.length === 0 ? (
            <div className="rounded-3xl bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] p-10 text-center space-y-2">
              <p className="font-serif-display text-2xl text-[var(--on-surface)]">
                Your reflection journal is quiet
              </p>
              <p className="text-sm text-[var(--on-surface-muted)] max-w-md mx-auto">
                After any crystal card or partner-swap session, capture a brief note on what softened,
                shifted, or felt tender.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reflections.map((entry) => {
                const chakra = getChakraById(entry.chakraId);
                const dateText = new Date(entry.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });

                return (
                  <article
                    key={entry.id}
                    className="rounded-3xl bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] p-5 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <ChakraSymbol
                            chakraId={entry.chakraId}
                            size={18}
                            className="text-[var(--primary)] shrink-0"
                          />
                          <div className="min-w-0">
                            <h3 className="font-serif-display text-xl font-medium text-[var(--on-surface)] truncate">
                              {entry.stoneName}
                            </h3>
                            <p className="text-xs text-[var(--on-surface-muted)] truncate">
                              {dateText} · {chakra.name} · {entry.partnersLabel}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onDeleteReflection(entry.id)}
                          aria-label="Delete reflection"
                          className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-[var(--on-surface-muted)] hover:text-red-500 hover:bg-[var(--surface-container)] shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {entry.journeyTitle && (
                        <p className="text-xs font-medium text-[var(--primary)]">
                          Journey: {entry.journeyTitle}
                        </p>
                      )}

                      <p className="text-sm text-[var(--on-surface)] leading-relaxed whitespace-pre-wrap">
                        {entry.note}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectCard(entry.stoneId)}
                      className="text-xs font-medium text-[var(--primary)] hover:underline self-start pt-1"
                    >
                      Revisit {entry.stoneName} card
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Favorites Tab */}
      {tab === 'favorites' && (
        <div>
          {favoriteCards.length === 0 ? (
            <div className="rounded-3xl bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] p-10 text-center space-y-2">
              <Heart className="w-6 h-6 mx-auto text-[var(--on-surface-muted)]" />
              <p className="font-serif-display text-2xl text-[var(--on-surface)]">
                No favorite crystals yet
              </p>
              <p className="text-sm text-[var(--on-surface-muted)]">
                Tap the heart icon on any crystal card to keep your most resonant rituals close.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {favoriteCards.map((card) => {
                const chakra = getChakraById(card.chakraId);
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => onSelectCard(card.id)}
                    className="text-left rounded-3xl bg-[var(--surface-elevated)] border border-[var(--outline-subtle)] p-4 flex items-center gap-3.5 hover:shadow-md transition-shadow"
                  >
                    <CrystalVisual
                      card={card}
                      mode="thumb"
                      className="w-16 h-16 shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="font-serif-display text-2xl font-medium text-[var(--on-surface)] truncate">
                        {card.stoneName}
                      </h3>
                      <p className="text-xs text-[var(--on-surface-muted)] truncate">
                        {chakra.name} Chakra · {card.poeticTitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
