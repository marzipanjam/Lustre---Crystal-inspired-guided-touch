import React from 'react';
import { Moon, SlidersHorizontal, Sun, Vibrate, Volume2, VolumeX, X } from 'lucide-react';
import {
  BodyArea,
  BoundaryFilters,
  ColorMode,
  CrystalVisualStyle,
  IntensityLevel,
  SoundscapeType,
  ThemeSeed,
} from '../types';
import { THEME_PRESETS } from '../utils/themes';
import { triggerHaptic } from '../utils/haptics';

interface SensoryPanelProps {
  themeSeed: ThemeSeed;
  onChangeThemeSeed: (seed: ThemeSeed) => void;
  colorMode: ColorMode;
  onChangeColorMode: (mode: ColorMode) => void;
  crystalVisualStyle: CrystalVisualStyle;
  onChangeCrystalVisualStyle: (style: CrystalVisualStyle) => void;
  soundscape: SoundscapeType;
  onChangeSoundscape: (s: SoundscapeType) => void;
  soundVolume: number;
  onChangeSoundVolume: (v: number) => void;
  hapticsEnabled: boolean;
  onToggleHaptics: () => void;
  boundaries: BoundaryFilters;
  onChangeBoundaries: (next: BoundaryFilters) => void;
  filteredCount: number;
  totalCount: number;
  onCloseMobile?: () => void;
}

const SOUNDSCAPES: { id: SoundscapeType; label: string; detail: string }[] = [
  { id: 'off', label: 'Silence', detail: 'Quiet room' },
  { id: 'rain', label: 'Warm Rain', detail: 'Soft rainfall' },
  { id: 'bowls', label: 'Singing Bowls', detail: 'Resonant swell' },
  { id: 'ocean', label: 'Ocean Drift', detail: 'Slow surf tide' },
  { id: 'drone', label: 'Velvet Pad', detail: 'Open fifths' },
];

const INTENSITIES: { id: IntensityLevel; label: string }[] = [
  { id: 'featherlight', label: 'Feather' },
  { id: 'grounding', label: 'Ground' },
  { id: 'restorative', label: 'Restore' },
];

const BODY_ZONES: { id: BodyArea; label: string }[] = [
  { id: 'face-head', label: 'Face & Head' },
  { id: 'neck-throat', label: 'Neck & Throat' },
  { id: 'chest-sternum', label: 'Chest & Sternum' },
  { id: 'abdomen-sacrum', label: 'Belly & Sacrum' },
  { id: 'spine-back', label: 'Back & Spine' },
  { id: 'arms-hands', label: 'Arms & Hands' },
  { id: 'feet-ankles', label: 'Feet & Ankles' },
];

export const SensoryPanel: React.FC<SensoryPanelProps> = ({
  themeSeed,
  onChangeThemeSeed,
  colorMode,
  onChangeColorMode,
  crystalVisualStyle,
  onChangeCrystalVisualStyle,
  soundscape,
  onChangeSoundscape,
  soundVolume,
  onChangeSoundVolume,
  hapticsEnabled,
  onToggleHaptics,
  boundaries,
  onChangeBoundaries,
  filteredCount,
  totalCount,
  onCloseMobile,
}) => {
  const toggleIntensity = (level: IntensityLevel) => {
    triggerHaptic(hapticsEnabled, 'tap');
    const exists = boundaries.intensities.includes(level);
    const next = exists
      ? boundaries.intensities.filter((i) => i !== level)
      : [...boundaries.intensities, level];
    if (next.length === 0) return;
    onChangeBoundaries({ ...boundaries, intensities: next });
  };

  const toggleExcludedArea = (area: BodyArea) => {
    triggerHaptic(hapticsEnabled, 'tap');
    const exists = boundaries.excludedAreas.includes(area);
    const next = exists
      ? boundaries.excludedAreas.filter((a) => a !== area)
      : [...boundaries.excludedAreas, area];
    onChangeBoundaries({ ...boundaries, excludedAreas: next });
  };

  const resetBoundaries = () => {
    triggerHaptic(hapticsEnabled, 'tap');
    onChangeBoundaries({
      chakraId: 'all',
      meridianId: 'all',
      intensities: ['featherlight', 'grounding', 'restorative'],
      constraintFilter: 'all',
      excludedAreas: [],
    });
  };

  return (
    <div className="space-y-6">
      {onCloseMobile && (
        <div className="flex items-center justify-between pb-3 border-b border-[var(--outline-subtle)]">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[var(--primary)]" />
            <h3 className="font-serif-display text-2xl font-medium text-[var(--on-surface)]">
              Atmosphere & Themes
            </h3>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close atmosphere settings"
            className="min-h-[44px] min-w-[44px] border border-[var(--outline-subtle)] flex items-center justify-center text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] hover:border-[var(--outline-strong)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Crystal Visual Style (Wireframe vs Macro Swirl) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-mono-tech text-[11px] font-medium text-[var(--on-surface)]">
            Crystal Visuals
          </h4>
          <span className="font-mono-tech text-[10px] text-[var(--on-surface-muted)]">
            {crystalVisualStyle === 'wireframe' ? '3-color diecut' : 'B&W macro swirl'}
          </span>
        </div>
        <div className="grid grid-cols-2 border border-[var(--outline-subtle)]">
          {(
            [
              { id: 'wireframe', index: '01', label: 'Wireframe', detail: 'Diecut vector' },
              { id: 'swirl', index: '02', label: 'Macro Swirl', detail: 'B&W + 3-color' },
            ] as const
          ).map((opt, idx) => {
            const active = crystalVisualStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  triggerHaptic(hapticsEnabled, 'tap');
                  onChangeCrystalVisualStyle(opt.id);
                }}
                className={`min-h-[50px] px-3 py-2 text-left transition-colors ${
                  idx > 0 ? 'border-l border-[var(--outline-subtle)]' : ''
                } ${
                  active
                    ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                    : 'bg-transparent text-[var(--on-surface)] hover:bg-[var(--surface-container)]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-medium whitespace-nowrap">
                  <span className="font-mono-tech text-[10px] opacity-65">{opt.index}</span>
                  <span>{opt.label}</span>
                </div>
                <div className="font-mono-tech text-[10px] opacity-70 truncate mt-0.5">
                  {opt.detail}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="dot-rule w-full" aria-hidden="true" />

      {/* Themes (10) & Toggleable Light / Dark Mode */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-mono-tech text-[11px] font-medium text-[var(--on-surface)]">
            Theme · 10
          </h4>
          <div className="flex items-center border border-[var(--outline-subtle)]">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(hapticsEnabled, 'tap');
                onChangeColorMode('light');
              }}
              aria-label="Light mode"
              className={`min-h-[34px] px-2.5 font-mono-tech text-[11px] flex items-center gap-1 whitespace-nowrap transition-colors ${
                colorMode === 'light'
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Light
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(hapticsEnabled, 'tap');
                onChangeColorMode('dark');
              }}
              aria-label="Dark mode"
              className={`min-h-[34px] px-2.5 font-mono-tech text-[11px] flex items-center gap-1 whitespace-nowrap border-l border-[var(--outline-subtle)] transition-colors ${
                colorMode === 'dark'
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Dark
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 border-t border-l border-[var(--outline-subtle)]">
          {THEME_PRESETS.map((preset) => {
            const active = themeSeed === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  triggerHaptic(hapticsEnabled, 'tap');
                  onChangeThemeSeed(preset.id);
                }}
                className={`w-full min-h-[46px] px-3 py-2 border-r border-b border-[var(--outline-subtle)] flex items-center justify-between gap-3 text-left transition-colors ${
                  active
                    ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                    : 'bg-transparent text-[var(--on-surface)] hover:bg-[var(--surface-container)]'
                }`}
              >
                <div className="min-w-0 flex items-center gap-2.5">
                  <span className="font-mono-tech text-[10px] opacity-60 shrink-0">
                    {preset.index}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">{preset.label}</div>
                    <div className="font-mono-tech text-[10px] opacity-70 truncate">
                      {preset.description}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {preset.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="w-2.5 h-2.5 border border-black/30 dark:border-white/25"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="dot-rule w-full" aria-hidden="true" />

      {/* Soundscapes */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-mono-tech text-[11px] font-medium text-[var(--on-surface)]">
            Soundscape
          </h4>
          <span className="font-mono-tech text-[11px] text-[var(--on-surface-muted)]">
            {soundscape === 'off' ? 'Muted' : `${Math.round(soundVolume * 100)}%`}
          </span>
        </div>

        <div className="grid grid-cols-2 border-t border-l border-[var(--outline-subtle)]">
          {SOUNDSCAPES.map((s) => {
            const active = soundscape === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  triggerHaptic(hapticsEnabled, 'tap');
                  onChangeSoundscape(s.id);
                }}
                className={`min-h-[46px] px-3 py-2 border-r border-b border-[var(--outline-subtle)] text-left transition-colors ${
                  active
                    ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                    : 'bg-transparent text-[var(--on-surface)] hover:bg-[var(--surface-container)]'
                }`}
              >
                <div className="text-xs font-medium whitespace-nowrap">{s.label}</div>
                <div className="font-mono-tech text-[10px] opacity-70 truncate">{s.detail}</div>
              </button>
            );
          })}
        </div>

        {soundscape !== 'off' && (
          <div className="flex items-center gap-3 pt-1">
            <VolumeX className="w-4 h-4 text-[var(--on-surface-muted)] shrink-0" />
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.01}
              value={soundVolume}
              aria-label="Soundscape volume"
              onChange={(e) => onChangeSoundVolume(Number(e.target.value))}
              className="w-full accent-[var(--primary)] cursor-pointer h-1.5"
            />
            <Volume2 className="w-4 h-4 text-[var(--primary)] shrink-0" />
          </div>
        )}

        <button
          type="button"
          onClick={onToggleHaptics}
          className="w-full min-h-[44px] px-3 border border-[var(--outline-subtle)] hover:border-[var(--outline-strong)] flex items-center justify-between transition-colors"
        >
          <span className="flex items-center gap-2 text-xs font-medium text-[var(--on-surface)]">
            <Vibrate className="w-4 h-4 text-[var(--primary)]" />
            Haptic Feedback
          </span>
          <span
            className={`font-mono-tech text-[11px] font-medium ${
              hapticsEnabled ? 'text-[var(--primary)]' : 'text-[var(--on-surface-muted)]'
            }`}
          >
            {hapticsEnabled ? 'On' : 'Off'}
          </span>
        </button>
      </section>

      <div className="dot-rule w-full" aria-hidden="true" />

      {/* Comfort & Boundary Filters */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-mono-tech text-[11px] font-medium text-[var(--on-surface)]">
            Comfort & Boundaries
          </h4>
          <button
            type="button"
            onClick={resetBoundaries}
            className="font-mono-tech text-[11px] text-[var(--primary)] hover:underline"
          >
            Reset ({filteredCount}/{totalCount})
          </button>
        </div>

        <div className="space-y-1.5">
          <p className="font-mono-tech text-[10px] text-[var(--on-surface-muted)]">Intensity</p>
          <div className="grid grid-cols-3 border border-[var(--outline-subtle)]">
            {INTENSITIES.map((item, idx) => {
              const active = boundaries.intensities.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleIntensity(item.id)}
                  className={`min-h-[38px] px-2 font-mono-tech text-[11px] whitespace-nowrap transition-colors ${
                    idx > 0 ? 'border-l border-[var(--outline-subtle)]' : ''
                  } ${
                    active
                      ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'bg-transparent text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="font-mono-tech text-[10px] text-[var(--on-surface-muted)]">
            Hands & Mouth Limits
          </p>
          <div className="grid grid-cols-3 border border-[var(--outline-subtle)]">
            {[
              { id: 'all', label: 'All' },
              { id: 'only-constraints', label: 'Limited' },
              { id: 'standard-only', label: 'Open' },
            ].map((opt, idx) => {
              const active = boundaries.constraintFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic(hapticsEnabled, 'tap');
                    onChangeBoundaries({
                      ...boundaries,
                      constraintFilter: opt.id as BoundaryFilters['constraintFilter'],
                    });
                  }}
                  className={`min-h-[38px] px-2 font-mono-tech text-[11px] whitespace-nowrap transition-colors ${
                    idx > 0 ? 'border-l border-[var(--outline-subtle)]' : ''
                  } ${
                    active
                      ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'bg-transparent text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="font-mono-tech text-[10px] text-[var(--on-surface-muted)]">
            Skip areas tonight
          </p>
          <div className="flex flex-wrap gap-1.5">
            {BODY_ZONES.map((zone) => {
              const skipped = boundaries.excludedAreas.includes(zone.id);
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => toggleExcludedArea(zone.id)}
                  className={`min-h-[36px] px-2.5 border font-mono-tech text-[11px] whitespace-nowrap transition-colors ${
                    skipped
                      ? 'bg-[var(--on-surface)] text-[var(--surface)] border-[var(--on-surface)] line-through'
                      : 'bg-transparent border-[var(--outline-subtle)] text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] hover:border-[var(--outline-strong)]'
                  }`}
                >
                  {zone.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
