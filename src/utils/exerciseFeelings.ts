export type ExerciseFeelingKey = 'ligera' | 'justa' | 'pesada' | 'pr';

export interface ExerciseFeelingMeta {
  key: ExerciseFeelingKey;
  label: string;
  shortLabel: string;
  activeClass: string;
  idleTextClass: string;
  badgeTextClass: string;
  rowTintClass: string;
  rowDoneTintClass: string;
}

export const EXERCISE_FEELING_ORDER: ExerciseFeelingKey[] = [
  'ligera',
  'justa',
  'pesada',
  'pr',
];

export const EXERCISE_FEELING_META: Record<ExerciseFeelingKey, ExerciseFeelingMeta> = {
  ligera: {
    key: 'ligera',
    label: 'Ligera',
    shortLabel: 'Ligera',
    activeClass: 'bg-sky-500/20 border-sky-400/70 text-sky-200',
    idleTextClass: 'text-sky-400',
    badgeTextClass: 'text-sky-400',
    rowTintClass: 'bg-sky-500/8 border-sky-400/45',
    rowDoneTintClass: 'bg-sky-500/12 border-sky-400/55',
  },
  justa: {
    key: 'justa',
    label: 'Justa',
    shortLabel: 'Justa',
    activeClass: 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200',
    idleTextClass: 'text-emerald-400',
    badgeTextClass: 'text-emerald-400',
    rowTintClass: 'bg-emerald-500/8 border-emerald-400/45',
    rowDoneTintClass: 'bg-emerald-500/12 border-emerald-400/55',
  },
  pesada: {
    key: 'pesada',
    label: 'Pesada',
    shortLabel: 'Pesada',
    activeClass: 'bg-orange-500/20 border-orange-400/70 text-orange-200',
    idleTextClass: 'text-orange-400',
    badgeTextClass: 'text-orange-400',
    rowTintClass: 'bg-orange-500/10 border-orange-400/55',
    rowDoneTintClass: 'bg-orange-500/14 border-orange-400/65',
  },
  pr: {
    key: 'pr',
    label: 'PR roto',
    shortLabel: 'PR',
    activeClass: 'bg-amber-400/25 border-amber-300/80 text-amber-100',
    idleTextClass: 'text-amber-400',
    badgeTextClass: 'text-amber-300',
    rowTintClass: 'bg-amber-400/12 border-amber-300/70',
    rowDoneTintClass: 'bg-amber-400/18 border-amber-300/80',
  },
};

export interface AutoSetLoadResult {
  key: ExerciseFeelingKey;
  label: string;
  pct: number | null;
}

/**
 * Classifies a single set's load automatically from the user's recorded history.
 * Uses estimated 1RM ratio when reps are known, otherwise compares weight to PR / last max.
 */
export function classifySetLoadZone(params: {
  weightKg: number;
  reps: number;
  isWarmup?: boolean;
  isCardio?: boolean;
  isDone?: boolean;
  isPR?: boolean;
  isOneRmPR?: boolean;
  liveOneRm: number;
  bestOneRm: number;
  prBestKg: number;
  prevMaxWeightKg: number;
}): AutoSetLoadResult | null {
  const {
    weightKg,
    reps,
    isWarmup = false,
    isCardio = false,
    isDone = false,
    isPR = false,
    isOneRmPR = false,
    liveOneRm,
    bestOneRm,
    prBestKg,
    prevMaxWeightKg,
  } = params;

  if (isWarmup || isCardio) return null;
  if (!(weightKg > 0)) return null;

  // Explicit PR broken (either flagged on confirm or beating historical PR / 1RM live)
  if (
    (isDone && (isPR || isOneRmPR)) ||
    (bestOneRm > 0 && reps > 0 && liveOneRm > bestOneRm + 0.05) ||
    (prBestKg > 0 && weightKg > prBestKg + 0.05)
  ) {
    const baseRef = bestOneRm > 0 && reps > 0 ? bestOneRm : prBestKg > 0 ? prBestKg : prevMaxWeightKg;
    const rawPct = baseRef > 0 ? Math.round(((bestOneRm > 0 && reps > 0 ? liveOneRm : weightKg) / baseRef) * 100) : null;
    return { key: 'pr', label: EXERCISE_FEELING_META.pr.shortLabel, pct: rawPct };
  }

  let ratio: number | null = null;
  if (bestOneRm > 0 && reps > 0 && liveOneRm > 0) {
    ratio = liveOneRm / bestOneRm;
  } else if (prBestKg > 0) {
    ratio = weightKg / prBestKg;
  } else if (prevMaxWeightKg > 0) {
    ratio = weightKg / prevMaxWeightKg;
  }

  if (ratio === null || !Number.isFinite(ratio) || ratio <= 0) return null;
  const pct = Math.round(ratio * 100);

  if (ratio >= 0.92) {
    return { key: 'pesada', label: EXERCISE_FEELING_META.pesada.label, pct };
  }
  if (ratio >= 0.72) {
    return { key: 'justa', label: EXERCISE_FEELING_META.justa.label, pct };
  }
  return { key: 'ligera', label: EXERCISE_FEELING_META.ligera.label, pct };
}
