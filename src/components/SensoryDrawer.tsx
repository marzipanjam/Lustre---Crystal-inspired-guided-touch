import React from 'react';
import { Moon, SlidersHorizontal, Sun, Vibrate, Volume2, VolumeX, X } from 'lucide-react';
import {
  BodyArea,
  BoundaryFilters,
  ColorMode,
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
  { id: 'featherlight', label: 'Feather-light' },
  { id: 'grounding', label: 'Grounding' },
  { id: 'restorative', label: 'Restorative' },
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
    if (next.length === 0) return; // keep at least one active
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
        <div className="flex items-center justify-between pb-2 border-b border-[var(--outline-subtle)]">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[var(--primary)]" />
            <h3 className="font-serif-display text-2xl font-medium text-[var(--on-surface)]">
              Atmosphere & Comfort
            </h3>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close atmosphere settings"
            className="min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center text-[var(--on-surface-muted)] hover:bg-[var(--surface-container)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Soundscapes */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold text-[var(--on-surface)]">Calming Soundscape</h4>
          <span className="text-xs text-[var(--on-surface-muted)]">
            {soundscape === 'off' ? 'Muted' : `${Math.round(soundVolume * 100)}%`}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-1.5">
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
                className={`min-h-[44px] px-3 py-2 rounded-xl text-left transition-colors ${
                  active
                    ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                    : 'bg-[var(--surface-container)] text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]'
                }`}
              >
                <div className="text-xs font-semibold whitespace-nowrap">{s.label}</div>
                <div className="text-[11px] opacity-75 truncate">{s.detail}</div>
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
              className="w-full accent-[var(--primary)] cursor-pointer h-2 rounded-lg"
            />
            <Volume2 className="w-4 h-4 text-[var(--primary)] shrink-0" />
          </div>
        )}
      </section>

      {/* Material You Theme & Dark Mode */}
      <section className="space-y-3 pt-4 border-t border-[var(--outline-subtle)]">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-semibold text-[var(--on-surface)]">Material You Palette</h4>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-container)]">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(hapticsEnabled, 'tap');
                onChangeColorMode('light');
              }}
              aria-label="Light mode"
              className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium flex items-center gap-1 whitespace-nowrap transition-colors ${
                colorMode === 'light'
                  ? 'bg-[var(--surface-elevated)] text-[var(--on-surface)] shadow-xs'
                  : 'text-[var(--on-surface-muted)]'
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
              className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium flex items-center gap-1 whitespace-nowrap transition-colors ${
                colorMode === 'dark'
                  ? 'bg-[var(--surface-elevated)] text-[var(--on-surface)] shadow-xs'
                  : 'text-[var(--on-surface-muted)]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Dark
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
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
                className={`w-full min-h-[46px] px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-left transition-colors ${
                  active
                    ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                    : 'bg-[var(--surface-container)] text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{preset.label}</div>
                  <div className="text-[11px] opacity-75 truncate">{preset.description}</div>
                </div>
                <div className="flex items-center -space-x-1 shrink-0">
                  {preset.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="w-4 h-4 rounded-full ring-1 ring-black/15"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Haptic Feedback Toggle */}
        <button
          type="button"
          onClick={() => {
            onToggleHaptics();
          }}
          className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[var(--surface-container)] hover:bg-[var(--surface-container-high)] flex items-center justify-between transition-colors"
        >
          <span className="flex items-center gap-2.5 text-xs font-medium text-[var(--on-surface)]">
            <Vibrate className="w-4 h-4 text-[var(--primary)]" />
            Haptic Feedback
          </span>
          <span
            className={`text-xs font-semibold ${
              hapticsEnabled ? 'text-[var(--primary)]' : 'text-[var(--on-surface-muted)]'
            }`}
          >
            {hapticsEnabled ? 'On' : 'Off'}
          </span>
        </button>
      </section>

      {/* Comfort & Boundary Filters */}
      <section className="space-y-3 pt-4 border-t border-[var(--outline-subtle)]">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold text-[var(--on-surface)]">
            Comfort & Boundaries
          </h4>
          <button
            type="button"
            onClick={resetBoundaries}
            className="text-xs text-[var(--primary)] hover:underline font-medium"
          >
            Reset ({filteredCount}/{totalCount})
          </button>
        </div>

        {/* Intensity */}
        <div className="space-y-1.5">
          <p className="text-[11px] text-[var(--on-surface-muted)]">Touch Intensity</p>
          <div className="grid grid-cols-3 gap-1.5">
            {INTENSITIES.map((item) => {
              const active = boundaries.intensities.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleIntensity(item.id)}
                  className={`min-h-[38px] px-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                      : 'bg-[var(--surface-container)] text-[var(--on-surface-muted)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hands / Mouth Constraint Filter */}
        <div className="space-y-1.5">
          <p className="text-[11px] text-[var(--on-surface-muted)]">Hands & Mouth Limitations</p>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'all', label: 'All Mix' },
              { id: 'only-constraints', label: 'Guided Limits' },
              { id: 'standard-only', label: 'No Limits' },
            ].map((opt) => {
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
                  className={`min-h-[38px] px-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                      : 'bg-[var(--surface-container)] text-[var(--on-surface-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sensitive Areas to Skip */}
        <div className="space-y-1.5">
          <p className="text-[11px] text-[var(--on-surface-muted)]">Tap any area to skip tonight</p>
          <div className="flex flex-wrap gap-1.5">
            {BODY_ZONES.map((zone) => {
              const skipped = boundaries.excludedAreas.includes(zone.id);
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => toggleExcludedArea(zone.id)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                    skipped
                      ? 'bg-[var(--on-surface)] text-[var(--surface)] line-through opacity-85'
                      : 'bg-[var(--surface-container)] text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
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
