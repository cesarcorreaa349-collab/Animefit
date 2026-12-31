import type { WorkoutHistoryEntry, WorkoutSummaryInfo } from '../types/animefit';

export interface SessionVsLastSummary {
  matchedByName: boolean;
  prevName: string;
  prevDateLabel: string;
  currVolumeKg: number;
  prevVolumeKg: number;
  volumeDeltaKg: number;
  volumeDeltaPct: number | null;
  currDurationMin: number;
  prevDurationMin: number;
  durationDeltaMin: number;
  prCount: number;
}

function normalizeTitle(raw: string | undefined): string {
  return (raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return 'anterior';
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

/**
 * Compares the just-finished workout summary against the previous session
 * (preferring the most recent session with the same routine name).
 */
export function compareSessionWithPrevious(
  summary: WorkoutSummaryInfo,
  history: WorkoutHistoryEntry[] | undefined
): SessionVsLastSummary | null {
  if (!history || history.length === 0) return null;

  // Exclude the very last entry if it matches the session that was just appended to history
  const currNameNorm = normalizeTitle(summary.workoutName);
  const currVol = Math.max(0, Math.round(summary.totalVolume || 0));
  const currDurMs = Math.max(0, summary.durationMs || 0);

  let startIdx = history.length - 1;
  const newest = history[startIdx];
  if (newest) {
    const newestAgeMs = Date.now() - new Date(newest.date).getTime();
    const sameVol = Math.abs((newest.volume || 0) - currVol) <= 2;
    const sameSets = newest.sets === summary.completedSets;
    const sameName = !currNameNorm || normalizeTitle(newest.name) === currNameNorm;
    if (Number.isFinite(newestAgeMs) && newestAgeMs < 180_000 && sameVol && sameSets && sameName) {
      startIdx -= 1;
    }
  }

  if (startIdx < 0) return null;

  let prev: WorkoutHistoryEntry | null = null;
  let matchedByName = false;

  if (currNameNorm) {
    for (let i = startIdx; i >= 0; i -= 1) {
      if (normalizeTitle(history[i].name) === currNameNorm) {
        prev = history[i];
        matchedByName = true;
        break;
      }
    }
  }

  if (!prev) {
    prev = history[startIdx];
  }
  if (!prev) return null;

  const prevVolumeKg = Math.max(0, Math.round(prev.volume || 0));
  const volumeDeltaKg = currVol - prevVolumeKg;
  const volumeDeltaPct =
    prevVolumeKg > 0 ? Math.round((volumeDeltaKg / prevVolumeKg) * 100) : null;

  const currDurationMin = Math.max(0, Math.round(currDurMs / 60000));
  const prevDurationMin = Math.max(0, Math.round((prev.durationMs || 0) / 60000));
  const durationDeltaMin = currDurationMin - prevDurationMin;

  return {
    matchedByName,
    prevName: prev.name || 'Sesión previa',
    prevDateLabel: formatShortDate(prev.date),
    currVolumeKg: currVol,
    prevVolumeKg,
    volumeDeltaKg,
    volumeDeltaPct,
    currDurationMin,
    prevDurationMin,
    durationDeltaMin,
    prCount: Math.max(0, summary.prCount || 0) + Math.max(0, summary.oneRmRecordCount || 0),
  };
}
