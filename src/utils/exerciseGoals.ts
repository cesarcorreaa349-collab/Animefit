export type CustomExerciseGoalMetric = '1rm' | 'reps';

export interface CustomExerciseGoal {
  id: string;
  exId: string;
  exName: string;
  metric: CustomExerciseGoalMetric;
  target: number; // kg for '1rm', integer reps for 'reps'
  createdAt: string;
}

export function getOneRmGoalsStorageKey(username: string): string {
  return `animefit_1rm_goals_v1_${(username || 'guest').toLowerCase()}`;
}

export function getCustomExerciseGoalsStorageKey(username: string): string {
  return `animefit_custom_ex_goals_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadOneRmGoals(username: string): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(getOneRmGoalsStorageKey(username));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: Record<string, number> = {};
    for (const [key, val] of Object.entries(parsed)) {
      const n = Number(val);
      if (Number.isFinite(n) && n > 0 && n <= 1000) {
        clean[key] = Math.round(n * 10) / 10;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveOneRmGoals(username: string, goals: Record<string, number>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getOneRmGoalsStorageKey(username),
      JSON.stringify(goals)
    );
  } catch {
    // ignore storage errors
  }
}

export function sanitizeCustomExerciseGoals(raw: unknown): CustomExerciseGoal[] {
  if (!Array.isArray(raw)) return [];
  const out: CustomExerciseGoal[] = [];
  const seenIds = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<CustomExerciseGoal>;
    const exId = typeof obj.exId === 'string' ? obj.exId.trim() : '';
    const exName = typeof obj.exName === 'string' ? obj.exName.trim() : '';
    const metric: CustomExerciseGoalMetric =
      obj.metric === 'reps' ? 'reps' : '1rm';
    const targetNum = Number(obj.target);
    if (!exId || !exName || !Number.isFinite(targetNum) || targetNum <= 0) {
      continue;
    }
    const maxAllowed = metric === 'reps' ? 500 : 1000;
    const clamped =
      metric === 'reps'
        ? Math.min(maxAllowed, Math.max(1, Math.round(targetNum)))
        : Math.min(maxAllowed, Math.round(targetNum * 10) / 10);
    const id =
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim()
        : `${exId}_${metric}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    out.push({
      id,
      exId,
      exName,
      metric,
      target: clamped,
      createdAt:
        typeof obj.createdAt === 'string' && obj.createdAt
          ? obj.createdAt
          : new Date().toISOString(),
    });
  }
  return out;
}

export function loadCustomExerciseGoals(username: string): CustomExerciseGoal[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(
      getCustomExerciseGoalsStorageKey(username)
    );
    if (!raw) return [];
    return sanitizeCustomExerciseGoals(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveCustomExerciseGoals(
  username: string,
  goals: CustomExerciseGoal[]
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getCustomExerciseGoalsStorageKey(username),
      JSON.stringify(goals)
    );
  } catch {
    // ignore storage errors
  }
}
