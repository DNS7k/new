/**
 * Lightweight haptic feedback helper.
 * Uses the Vibration API where available (Android, some Linux browsers).
 * iOS Safari ignores navigator.vibrate but still feels native via UI motion.
 */

type HapticPattern = 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error';

const PATTERNS: Record<HapticPattern, number | number[]> = {
  light: 10,
  medium: 20,
  heavy: 35,
  success: [15, 40, 15],
  warning: [25, 60, 25],
  error: [40, 60, 40, 60, 40],
};

export function haptic(pattern: HapticPattern = 'light'): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(PATTERNS[pattern]);
  } catch {
    // ignore — some browsers throw if vibration is disabled
  }
}
