import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import { triggerHaptic } from '../utils/haptics';

interface BreathingHaloTimerProps {
  defaultMinutes: number;
  hapticsEnabled: boolean;
  compact?: boolean;
  onComplete?: () => void;
}

const DURATION_OPTIONS = [1, 2, 3, 5];

// 4s inhale -> 2s hold -> 6s exhale (12s parasympathetic cycle)
function getBreathPhase(elapsedSeconds: number): {
  label: string;
  scale: number;
} {
  const mod = elapsedSeconds % 12;
  if (mod < 4) {
    return { label: 'Inhale gently', scale: 1.14 };
  }
  if (mod < 6) {
    return { label: 'Soft pause', scale: 1.14 };
  }
  return { label: 'Slow exhale', scale: 0.92 };
}

export const BreathingHaloTimer: React.FC<BreathingHaloTimerProps> = ({
  defaultMinutes,
  hapticsEnabled,
  compact = false,
  onComplete,
}) => {
  const [selectedMinutes, setSelectedMinutes] = useState(
    DURATION_OPTIONS.includes(defaultMinutes) ? defaultMinutes : 3
  );
  const [secondsLeft, setSecondsLeft] = useState(
    (DURATION_OPTIONS.includes(defaultMinutes) ? defaultMinutes : 3) * 60
  );
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(false);
  const elapsedRef = useRef(0);
  const lastPhaseRef = useRef<string>('');

  useEffect(() => {
    const valid = DURATION_OPTIONS.includes(defaultMinutes) ? defaultMinutes : 3;
    setSelectedMinutes(valid);
    setSecondsLeft(valid * 60);
    setRunning(false);
    setCompleted(false);
    elapsedRef.current = 0;
  }, [defaultMinutes]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      elapsedRef.current += 1;
      const phase = getBreathPhase(elapsedRef.current);
      if (phase.label !== lastPhaseRef.current) {
        lastPhaseRef.current = phase.label;
        if (phase.label === 'Inhale gently' || phase.label === 'Slow exhale') {
          triggerHaptic(hapticsEnabled, 'breath');
        }
      }

      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setCompleted(true);
          soundEngine.playGentleChime('complete');
          triggerHaptic(hapticsEnabled, 'complete');
          onComplete?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [running, hapticsEnabled, onComplete]);

  const totalSeconds = selectedMinutes * 60;
  const progress = totalSeconds > 0 ? (totalSeconds - secondsLeft) / totalSeconds : 0;
  const radius = compact ? 22 : 30;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${mins}:${secs.toString().padStart(2, '0')}`;
  const phase = running ? getBreathPhase(elapsedRef.current) : null;

  const handleSelectMinutes = (m: number) => {
    triggerHaptic(hapticsEnabled, 'tap');
    setSelectedMinutes(m);
    setSecondsLeft(m * 60);
    setRunning(false);
    setCompleted(false);
    elapsedRef.current = 0;
  };

  const handleToggle = () => {
    triggerHaptic(hapticsEnabled, 'tap');
    if (secondsLeft === 0) {
      setSecondsLeft(selectedMinutes * 60);
      elapsedRef.current = 0;
      setCompleted(false);
    }
    if (!running) {
      soundEngine.playGentleChime('soft');
    }
    setRunning((r) => !r);
  };

  const handleReset = () => {
    triggerHaptic(hapticsEnabled, 'tap');
    setRunning(false);
    setCompleted(false);
    setSecondsLeft(selectedMinutes * 60);
    elapsedRef.current = 0;
  };

  return (
    <div
      className="flex flex-col gap-3 rounded-2xl bg-[var(--surface-container)]/85 border border-[var(--outline-subtle)] p-3.5"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Breathing Halo Ring */}
          <div className="relative flex items-center justify-center shrink-0">
            <div
              className="absolute inset-0 rounded-full transition-transform duration-[4000ms] ease-in-out pointer-events-none"
              style={{
                background: 'radial-gradient(circle, var(--glow-tint) 0%, transparent 72%)',
                transform: `scale(${running && phase ? phase.scale * 1.15 : 1})`,
                opacity: running ? 0.95 : 0.35,
              }}
            />
            <svg
              width={compact ? 54 : 70}
              height={compact ? 54 : 70}
              className="-rotate-90"
            >
              <circle
                cx={compact ? 27 : 35}
                cy={compact ? 27 : 35}
                r={radius}
                fill="none"
                stroke="var(--outline-subtle)"
                strokeWidth="3"
              />
              <circle
                cx={compact ? 27 : 35}
                cy={compact ? 27 : 35}
                r={radius}
                fill="none"
                stroke="var(--primary)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-[stroke-dashoffset] duration-700 ease-out"
              />
            </svg>
            <span className="absolute text-xs font-semibold tabular-nums text-[var(--on-surface)]">
              {formatted}
            </span>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--on-surface)] truncate">
              {completed
                ? 'Chime complete — linger softly'
                : running && phase
                  ? phase.label
                  : 'Breathing Halo Timer'}
            </p>
            <p className="text-xs text-[var(--on-surface-muted)] truncate">
              {running ? '4s in · 2s pause · 6s out' : 'Optional timer with soft bowl chime'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggle}
            aria-label={running ? 'Pause breathing timer' : 'Start breathing timer'}
            className="min-h-[44px] min-w-[44px] rounded-full bg-[var(--primary)] text-[var(--on-primary)] flex items-center justify-center hover:opacity-90 active:scale-95 transition-transform"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset timer"
            className="min-h-[44px] min-w-[44px] rounded-full bg-[var(--surface-container-high)] text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] flex items-center justify-center active:scale-95 transition-transform"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Duration selector */}
      <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--outline-subtle)]">
        <span className="text-xs text-[var(--on-surface-muted)]">Duration</span>
        <div className="flex items-center gap-1">
          {DURATION_OPTIONS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => handleSelectMinutes(m)}
              className={`px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-medium tabular-nums whitespace-nowrap transition-colors ${
                selectedMinutes === m
                  ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                  : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-container-high)]'
              }`}
            >
              {m} min
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
