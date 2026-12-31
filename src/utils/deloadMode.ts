export interface DeloadModeState {
  active: boolean;
  startedAt: number | null;
  loadPct: 85 | 90;
  setReduction: 1;
}

const DELOAD_DURATION_MS = 7 * 24 * 3600 * 1000;

function getStorageKey(username: string): string {
  return `animefit_deload_mode_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadDeloadMode(username: string): DeloadModeState {
  if (typeof window === 'undefined') {
    return { active: false, startedAt: null, loadPct: 90, setReduction: 1 };
  }
  try {
    const raw = window.localStorage.getItem(getStorageKey(username));
    if (!raw) {
      return { active: false, startedAt: null, loadPct: 90, setReduction: 1 };
    }
    const parsed = JSON.parse(raw) as Partial<DeloadModeState>;
    const startedAt =
      typeof parsed.startedAt === 'number' && Number.isFinite(parsed.startedAt)
        ? parsed.startedAt
        : null;
    const expired =
      startedAt !== null && Date.now() - startedAt > DELOAD_DURATION_MS;
    if (!parsed.active || expired || startedAt === null) {
      return { active: false, startedAt: null, loadPct: 90, setReduction: 1 };
    }
    return {
      active: true,
      startedAt,
      loadPct: parsed.loadPct === 85 ? 85 : 90,
      setReduction: 1,
    };
  } catch {
    return { active: false, startedAt: null, loadPct: 90, setReduction: 1 };
  }
}

export function saveDeloadMode(username: string, state: DeloadModeState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(username), JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function getDeloadDaysRemaining(state: DeloadModeState): number {
  if (!state.active || !state.startedAt) return 0;
  const remMs = Math.max(0, DELOAD_DURATION_MS - (Date.now() - state.startedAt));
  return Math.max(1, Math.ceil(remMs / (24 * 3600 * 1000)));
}
