import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Scale } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import { calculateEstimated1RM, getExerciseById } from '../utils/animefit';
import { kgToDisplay, type WeightUnit } from '../utils/trainingTools';

interface ExerciseSessionSnapshot {
  key: string;
  dateMs: number;
  dateLabel: string;
  sets: Array<{ weight: number; reps: number }>;
  volume: number;
  best1Rm: number;
}

interface ExerciseOption {
  exId: string;
  exName: string;
  sessions: ExerciseSessionSnapshot[];
}

interface ExerciseCompareCardProps {
  user: UserProfile;
  weightUnit: WeightUnit;
}

function formatDateShort(ms: number): string {
  return new Date(ms).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
  });
}

export function ExerciseCompareCard({
  user,
  weightUnit,
}: ExerciseCompareCardProps) {
  const options = useMemo<ExerciseOption[]>(() => {
    const byId = new Map<string, ExerciseOption>();
    const sortedHist = [...(user.history || [])].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    for (let hIdx = 0; hIdx < sortedHist.length; hIdx++) {
      const entry = sortedHist[hIdx];
      const dateMs = new Date(entry.date).getTime();
      if (!Number.isFinite(dateMs)) continue;
      for (const exItem of entry.exercises || []) {
        const doneSets = (exItem.sets || [])
          .filter((s) => s.done && (Number(s.reps) || 0) > 0)
          .map((s) => ({
            weight: Number(s.weight) || 0,
            reps: Number(s.reps) || 0,
          }));
        if (doneSets.length === 0) continue;
        const def = getExerciseById(exItem.exId, user);
        if (def?.isCardio) continue;
        const exName = exItem.exName || def?.name || exItem.exId;
        const volume = doneSets.reduce((acc, s) => acc + s.weight * s.reps, 0);
        const best1Rm = doneSets.reduce((best, s) => {
          const est =
            s.weight > 0 ? calculateEstimated1RM(s.weight, s.reps) : s.reps;
          return est > best ? est : best;
        }, 0);
        const snap: ExerciseSessionSnapshot = {
          key: `${hIdx}_${entry.date}_${exItem.exId}`,
          dateMs,
          dateLabel: formatDateShort(dateMs),
          sets: doneSets,
          volume,
          best1Rm,
        };
        const existing = byId.get(exItem.exId);
        if (existing) {
          existing.sessions.push(snap);
        } else {
          byId.set(exItem.exId, {
            exId: exItem.exId,
            exName,
            sessions: [snap],
          });
        }
      }
    }
    return Array.from(byId.values()).filter((opt) => opt.sessions.length >= 2);
  }, [user]);

  const [selectedExId, setSelectedExId] = useState<string>('');
  const [compareKey, setCompareKey] = useState<string>('');

  const activeOpt = useMemo(() => {
    if (options.length === 0) return null;
    return options.find((o) => o.exId === selectedExId) || options[0];
  }, [options, selectedExId]);

  if (options.length === 0 || !activeOpt) {
    return (
      <section className="rounded-2xl af-card px-3.5 py-3 flex items-center gap-2.5">
        <span className="w-8 h-8 rounded-lg af-subsurface text-sky-400 flex items-center justify-center shrink-0">
          <Scale className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <h3 className="text-xs font-extrabold af-primary-text">
            Comparador de ejercicio entre fechas
          </h3>
          <p className="text-[11px] af-muted-text">
            Registra al menos 2 sesiones de un mismo ejercicio para compararlas lado a lado.
          </p>
        </div>
      </section>
    );
  }

  const latest = activeOpt.sessions[0];
  const priorList = activeOpt.sessions.slice(1);
  // Default comparison: session closest to 30 days ago, else previous session
  const targetMs = latest.dateMs - 30 * 24 * 3600 * 1000;
  const defaultPrior = priorList.reduce((best, cur) =>
    Math.abs(cur.dateMs - targetMs) < Math.abs(best.dateMs - targetMs)
      ? cur
      : best
  );
  const older = priorList.find((s) => s.key === compareKey) || defaultPrior;

  const latest1RmDisp = kgToDisplay(latest.best1Rm, weightUnit);
  const older1RmDisp = kgToDisplay(older.best1Rm, weightUnit);
  const rmDiff = Math.round((latest1RmDisp - older1RmDisp) * 10) / 10;
  const latestVolDisp = Math.round(kgToDisplay(latest.volume, weightUnit));
  const olderVolDisp = Math.round(kgToDisplay(older.volume, weightUnit));
  const volDiff = latestVolDisp - olderVolDisp;

  const DeltaIcon =
    rmDiff > 0 ? ArrowUpRight : rmDiff < 0 ? ArrowDownRight : ArrowRight;
  const deltaCls =
    rmDiff > 0
      ? 'text-emerald-400'
      : rmDiff < 0
        ? 'text-rose-400'
        : 'af-muted-text';

  return (
    <section className="rounded-2xl af-card px-3.5 py-3 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-lg af-subsurface text-sky-400 flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-xs font-extrabold af-primary-text truncate">
              Comparar ejercicio entre fechas
            </h3>
            <p className="text-[10.5px] af-muted-text tabular-nums">
              {latest.dateLabel} vs. {older.dateLabel}
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-0.5 text-xs font-extrabold tabular-nums ${deltaCls}`}
        >
          <DeltaIcon className="w-3.5 h-3.5" />
          {rmDiff > 0 ? `+${rmDiff}` : rmDiff} {weightUnit} 1RM
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <select
          aria-label="Ejercicio a comparar"
          value={activeOpt.exId}
          onChange={(e) => {
            setSelectedExId(e.target.value);
            setCompareKey('');
          }}
          className="h-9 px-2.5 rounded-xl af-input-surface text-xs font-semibold outline-none"
        >
          {options.map((opt) => (
            <option key={opt.exId} value={opt.exId}>
              {opt.exName} ({opt.sessions.length})
            </option>
          ))}
        </select>
        <select
          aria-label="Fecha anterior"
          value={older.key}
          onChange={(e) => setCompareKey(e.target.value)}
          className="h-9 px-2.5 rounded-xl af-input-surface text-xs font-semibold outline-none"
        >
          {priorList.map((s) => (
            <option key={s.key} value={s.key}>
              Comparar con {s.dateLabel}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2 tabular-nums">
        <div className="rounded-xl af-subsurface p-2.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-1 text-[10.5px]">
            <span className="font-bold af-muted-text">Anterior</span>
            <span className="af-muted-text">{older.dateLabel}</span>
          </div>
          <div className="text-sm font-black af-primary-text">
            1RM {older1RmDisp} {weightUnit}
          </div>
          <div className="text-[10.5px] af-muted-text">
            Vol: {olderVolDisp.toLocaleString('es-ES')} {weightUnit}
          </div>
          <div className="flex flex-col gap-0.5 pt-1 border-t af-divider text-[10.5px] af-muted-text">
            {older.sets.slice(0, 4).map((s, idx) => (
              <span key={idx}>
                S{idx + 1}:{' '}
                {s.weight > 0
                  ? `${kgToDisplay(s.weight, weightUnit)} ${weightUnit} × ${s.reps}`
                  : `${s.reps} reps`}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl af-subsurface border border-sky-500/35 p-2.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-1 text-[10.5px]">
            <span className="font-bold text-sky-400">Más reciente</span>
            <span className="af-muted-text">{latest.dateLabel}</span>
          </div>
          <div className="text-sm font-black af-primary-text">
            1RM {latest1RmDisp} {weightUnit}
          </div>
          <div className="text-[10.5px] af-muted-text">
            Vol: {latestVolDisp.toLocaleString('es-ES')} {weightUnit}
            {volDiff !== 0 && (
              <span
                className={`ml-1 font-bold ${
                  volDiff > 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                ({volDiff > 0 ? '+' : ''}
                {volDiff})
              </span>
            )}
          </div>
          <div className="flex flex-col gap-0.5 pt-1 border-t af-divider text-[10.5px] af-primary-text">
            {latest.sets.slice(0, 4).map((s, idx) => (
              <span key={idx}>
                S{idx + 1}:{' '}
                {s.weight > 0
                  ? `${kgToDisplay(s.weight, weightUnit)} ${weightUnit} × ${s.reps}`
                  : `${s.reps} reps`}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
