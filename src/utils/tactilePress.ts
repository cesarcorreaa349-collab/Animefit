const INTERACTIVE_SELECTOR =
  'button, [role="button"], a[href], summary, [data-af-interactive="true"]';

const PRESS_ATTR = 'data-af-pressed';
const HIDDEN_ATTR = 'data-af-doc-hidden';
const FAILSAFE_MS = 260;

let activeEl: HTMLElement | null = null;
let releaseTimer: number | null = null;

function isDisabled(el: HTMLElement): boolean {
  if (el.hasAttribute('disabled')) return true;
  if (el.getAttribute('aria-disabled') === 'true') return true;
  return false;
}

export function clearAllTactilePress(): void {
  if (releaseTimer !== null) {
    window.clearTimeout(releaseTimer);
    releaseTimer = null;
  }
  if (activeEl) {
    activeEl.removeAttribute(PRESS_ATTR);
    activeEl = null;
  }
  if (typeof document !== 'undefined') {
    const stale = document.querySelectorAll(`[${PRESS_ATTR}="true"]`);
    stale.forEach((node) => node.removeAttribute(PRESS_ATTR));
  }
}

export function installGlobalTactilePress(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const syncVisibility = () => {
    const hidden = document.hidden;
    document.documentElement.setAttribute(HIDDEN_ATTR, hidden ? 'true' : 'false');
    if (hidden) {
      clearAllTactilePress();
    }
  };

  const applyPress = (target: EventTarget | null) => {
    if (!(target instanceof Element)) return;
    const interactive = target.closest(INTERACTIVE_SELECTOR);
    if (!(interactive instanceof HTMLElement)) return;
    if (isDisabled(interactive)) return;

    if (activeEl && activeEl !== interactive) {
      activeEl.removeAttribute(PRESS_ATTR);
    }
    if (releaseTimer !== null) {
      window.clearTimeout(releaseTimer);
    }

    activeEl = interactive;
    interactive.setAttribute(PRESS_ATTR, 'true');
    releaseTimer = window.setTimeout(() => {
      clearAllTactilePress();
    }, FAILSAFE_MS);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    applyPress(e.target);
  };

  const onPointerUpOrCancel = () => {
    if (!activeEl) return;
    const el = activeEl;
    if (releaseTimer !== null) {
      window.clearTimeout(releaseTimer);
    }
    // Keep the tactile pulse just long enough to feel responsive on quick taps.
    releaseTimer = window.setTimeout(() => {
      el.removeAttribute(PRESS_ATTR);
      if (activeEl === el) activeEl = null;
      releaseTimer = null;
    }, 110);
  };

  const onScroll = () => {
    clearAllTactilePress();
  };

  const onBlur = () => {
    clearAllTactilePress();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') clearAllTactilePress();
  };

  syncVisibility();

  document.addEventListener('pointerdown', onPointerDown, { passive: true, capture: true });
  document.addEventListener('pointerup', onPointerUpOrCancel, { passive: true, capture: true });
  document.addEventListener('pointercancel', clearAllTactilePress, { passive: true, capture: true });
  document.addEventListener('pointerleave', clearAllTactilePress, { passive: true, capture: true });
  document.addEventListener('scroll', onScroll, { passive: true, capture: true });
  document.addEventListener('visibilitychange', syncVisibility);
  window.addEventListener('blur', onBlur);
  window.addEventListener('pagehide', onBlur);
  window.addEventListener('keydown', onKeyDown, { passive: true });

  return () => {
    clearAllTactilePress();
    document.documentElement.removeAttribute(HIDDEN_ATTR);
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('pointerup', onPointerUpOrCancel, true);
    document.removeEventListener('pointercancel', clearAllTactilePress, true);
    document.removeEventListener('pointerleave', clearAllTactilePress, true);
    document.removeEventListener('scroll', onScroll, true);
    document.removeEventListener('visibilitychange', syncVisibility);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('pagehide', onBlur);
    window.removeEventListener('keydown', onKeyDown);
  };
}
