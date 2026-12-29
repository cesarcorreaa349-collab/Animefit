import { useMemo } from 'react';
import { Ghost, Trophy } from 'lucide-react';
import type { ActiveWorkout, UserProfile } from '../types/animefit';
import { kgToDisplay, type WeightUnit } from '../utils/trainingTools';

interface GhostDuelBannerProps {
  activeWorkout: ActiveWorkout;
  user: UserProfile;
  weightUnit: WeightUnit;
}

export function GhostDuelBanner({
  activeWorkout,
  user,
  weightUnit,
}: GhostDuelBannerProps) {
  const ghost = useMemo(() => {
    const hist = user.history || [];
    if (hist.length === 0) return null;

    const curName = (activeWorkout.name || '').trim().toLowerCase();
    // Exact name match first (most recent)
    let matched = [...hist]
      .reverse()
      .find(
        (h) =>
          (h.name || '').trim().toLowerCase() === curName &&
          (Number(h.volume) || 0) > 0
      );

    // Fallback: most recent session sharing >= 2 exercises
    if (!matched && activeWorkout.exercises.length > 0) {
      const curIds = new Set(activeWorkout.exercises.map((e) => e.exId));
      matched = [...hist].reverse().find((h) => {
        if ((Number(h.volume) || 0) <= 0) return false;
        let overlap = 0;
        for (const ex of h.exercises || []) {
          if (curIds.has(ex.exId)) overlap += 1;
        }
        return overlap >= Math.min(2, curIds.size);
      });
    }

    if (!matched) return null;

    const ghostVolKg = Math.round(Number(matched.volume) || 0);
    const ghostSets = Math.max(0, Number(matched.sets) || 0);
    const ghostDate = new Date(matched.date).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
    });

    let curVolKg = 0;
    let curDoneSets = 0;
    let curTotalSets = 0;
    for (const ex of activeWorkout.exercises) {
      for (const s of ex.sets) {
        curTotalSets += 1;
        if (s.done) {
          curDoneSets += 1;
          curVolKg += Math.max(0, (Number(s.weight) || 0) * (Number(s.reps) || 0));
        }
      }
    }
    curVolKg = Math.round(curVolKg);

    // Expected pace proportional to completed sets
    const paceGhostKg =
      ghostSets > 0 && curDoneSets > 0
        ? Math.round((ghostVolKg / ghostSets) * Math.min(curDoneSets, ghostSets))
        : 0;
    const paceDeltaKg = curVolKg - paceGhostKg;
    const pctVsTotal = Math.min(100, Math.round((curVolKg / Math.max(1, ghostVolKg)) * 100));
    const surpassed = curVolKg >= ghostVolKg;

    return {
      name: matched.name,
      ghostDate,
      ghostVolKg,
      ghostSets,
      curVolKg,
      curDoneSets,
      curTotalSets,
      paceGhostKg,
      paceDeltaKg,
      pctVsTotal,
      surpassed,
    };
  }, [activeWorkout, user.history]);

  if (!ghost) return null;

  const curDisp = kgToDisplay(ghost.curVolKg, weightUnit);
  const totalDisp = kgToDisplay(ghost.ghostVolKg, weightUnit);
  const deltaDisp = kgToDisplay(Math.abs(ghost.paceDeltaKg), weightUnit);
  const ahead = ghost.paceDeltaKg >= 0;

  return (
    <div
      className={`rounded-xl border px-3 py-2 flex flex-col gap-1.5 transition-colors ${
        ghost.surpassed
          ? 'bg-emerald-950/40 border-emerald-400/50'
          : 'bg-[#090C15] border-indigo-400/35'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span
          className={`font-black inline-flex items-center gap-1.5 truncate ${
            ghost.surpassed ? 'text-emerald-200' : 'text-indigo-200'
          }`}
        >
          {ghost.surpassed ? (
            <Trophy className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
          ) : (
            <Ghost className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
          )}
          <span className="truncate">
            {ghost.surpassed
              ? '¡Fantasma superado!'
              : `Contra tu Fantasma (${ghost.ghostDate})`}
          </span>
        </span>
        <span
          className={`text-[10px] font-black tabular-nums px-1.5 py-0.5 rounded border shrink-0 ${
            ghost.curDoneSets === 0
              ? 'bg-slate-800 border-slate-700 text-slate-300'
              : ahead
              ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
              : 'bg-rose-500/20 border-rose-400/45 text-rose-200'
          }`}
        >
          {ghost.curDoneSets === 0
            ? `Meta: ${totalDisp.toLocaleString()} ${weightUnit}`
            : ahead
            ? `+${deltaDisp.toLocaleString()} ${weightUnit} arriba`
            : `-${deltaDisp.toLocaleString()} ${weightUnit} atrás`}
        </span>
      </div>

      <div className="h-2 rounded-full bg-[#04060A] border border-[#1B2232] overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${
            ghost.surpassed
              ? 'bg-gradient-to-r from-emerald-400 to-lime-300'
              : ahead
              ? 'bg-gradient-to-r from-indigo-500 to-cyan-400'
              : 'bg-gradient-to-r from-rose-500 to-amber-400'
          }`}
          style={{ width: `${ghost.pctVsTotal}%` }}
        />
      </div>

      <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
        <span>
          Hoy: <strong className="text-slate-100">{curDisp.toLocaleString()} {weightUnit}</strong> ({ghost.curDoneSets}s)
        </span>
        <span>
          Fantasma: {totalDisp.toLocaleString()} {weightUnit} ({ghost.ghostSets}s) · {ghost.pctVsTotal}%
        </span>
      </div>
    </div>
  );
}
