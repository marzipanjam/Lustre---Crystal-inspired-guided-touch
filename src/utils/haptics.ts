export type HapticPattern = 'tap' | 'flip' | 'swap' | 'breath' | 'complete';

const PATTERNS: Record<HapticPattern, number | number[]> = {
  tap: 12,
  flip: [14, 30, 10],
  swap: [24, 65, 24],
  breath: 18,
  complete: [28, 70, 20, 70, 35],
};

export function triggerHaptic(enabled: boolean, pattern: HapticPattern = 'tap'): void {
  if (!enabled || typeof navigator === 'undefined') return;
  if (typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(PATTERNS[pattern]);
    } catch {
      // Gracefully ignore restricted browser environments
    }
  }
}
