/**
 * Subtle cross-platform haptic feedback helper.
 * Gracefully no-ops on devices/browsers without Vibration API support.
 */
function safeVibrate(pattern: number | number[]): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // ignore unsupported or blocked vibration calls
  }
}

export function triggerHapticTap(): void {
  safeVibrate(12);
}

export function triggerHapticSetDone(): void {
  safeVibrate(20);
}

export function triggerHapticPr(): void {
  safeVibrate([24, 42, 36]);
}

export function triggerHapticRestDone(): void {
  safeVibrate([35, 60, 35, 60, 50]);
}
