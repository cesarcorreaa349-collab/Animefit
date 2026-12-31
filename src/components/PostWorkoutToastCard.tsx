import { useEffect, useState } from 'react';
import {
  Download,
  Flame,
  Lightbulb,
  PackageOpen,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  WorkoutHistoryEntry,
  WorkoutSensationKey,
  WorkoutSummaryInfo,
} from '../types/animefit';
import { BODEGA_CHEST_META } from '../data/bodegaCatalog';
import { SECONDARY_CURRENCY_ICON } from '../data/accessoriesCatalog';
import { downloadWorkoutShareCardPng } from '../utils/appEnhancements';
import { kgToDisplay, saveSessionFeeling } from '../utils/trainingTools';
import { pickBestEquivalence } from '../utils/strengthEquivalences';
import { compareSessionWithPrevious } from '../utils/workoutComparison';
import { HydrationFuelTip } from './HydrationFuelTip';

interface PostWorkoutToastCardProps {
  summary: WorkoutSummaryInfo | null;
  history?: WorkoutHistoryEntry[];
  username?: string;
  weightUnit?: 'kg' | 'lb';
  bodyWeightKg?: number;
  onClose: () => void;
  onOpenBodega?: () => void;
  onFeelingsChanged?: () => void;
  onOpenShareModal?: () => void;
}

const SENSATION_OPTIONS: Array<{
  id: WorkoutSensationKey;
  label: string;
}> = [
  { id: 'liviano', label: '⚡ Liviano' },
  { id: 'solido', label: '💪 Sólido' },
  { id: 'pesado', label: '🔥 Al límite' },
];

const AUTO_CLOSE_SECONDS = 16;

export function PostWorkoutToastCard({
  summary,
  history,
  username,
  weightUnit = 'kg',
  bodyWeightKg,
  onClose,
  onOpenBodega,
  onFeelingsChanged,
  onOpenShareModal,
}: PostWorkoutToastCardProps) {
  const [selectedSensation, setSelectedSensation] =
    useState<WorkoutSensationKey | null>(null);
  const [selectedMood, setSelectedMood] = useState<number | null>(null);
  const [sessionNote, setSessionNote] = useState<string>('');
  const [feelingEntryId, setFeelingEntryId] = useState<string>('');
  const [feelingSaved, setFeelingSaved] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(AUTO_CLOSE_SECONDS);

  useEffect(() => {
    if (!summary) return;
    setSelectedSensation(null);
    setSelectedMood(null);
    setSessionNote('');
    setFeelingEntryId(`sf_${Date.now()}_${summary.completedSets}`);
    setFeelingSaved(false);
    setIsPaused(false);
    setSecondsLeft(AUTO_CLOSE_SECONDS);
  }, [summary]);

  const persistFeeling = (
    nextSensation: WorkoutSensationKey | null,
    nextMood: number | null,
    nextNote: string
  ) => {
    if (!summary || !username) return;
    if (!nextSensation && !nextMood && !nextNote.trim()) return;
    saveSessionFeeling(username, {
      id: feelingEntryId || `sf_${Date.now()}`,
      dateIso: new Date().toISOString(),
      workoutName: summary.completionFeedback?.focusTag || 'Sesión',
      focusTag: summary.completionFeedback?.focusTag || 'Entreno',
      sensation: nextSensation,
      mood: nextMood,
      note: nextNote.trim().slice(0, 140),
      volumeKg: Math.max(0, Math.round(summary.totalVolume || 0)),
      setsCount: Math.max(0, summary.completedSets || 0),
    });
    setFeelingSaved(true);
    onFeelingsChanged?.();
  };

  useEffect(() => {
    if (!summary || isPaused) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          onClose();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [summary, isPaused, onClose]);

  if (!summary) return null;

  const feedback = summary.completionFeedback || {
    focusTag: 'Entreno cerrado',
    summaryLine: `Completaste ${summary.completedSets} series (${summary.totalVolume.toLocaleString('es-ES')} kg totales).`,
    practicalTip:
      'Hidrátate, descansa 48 h el grupo muscular principal y mantén técnica limpia en tu próxima sesión.',
    motivatingInsight:
      'Cada sesión registrada suma consistencia real sobre tu progreso.',
  };

  const activeTip =
    selectedSensation && feedback.tipsBySensation?.[selectedSensation]
      ? feedback.tipsBySensation[selectedSensation]
      : feedback.practicalTip;

  const comparisons = feedback.exerciseComparisons || [];
  const vsLast = compareSessionWithPrevious(summary, history);
  const streakGrew = summary.streakCount > summary.prevStreakCount;

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setIsPaused(true)}
      onTouchStart={() => setIsPaused(true)}
      onClick={() => setIsPaused(true)}
      className="fixed bottom-20 md:bottom-5 right-3 left-3 sm:left-auto sm:w-[410px] z-[65] rounded-2xl border border-[#E62129]/55 bg-[rgba(9,11,16,0.98)] shadow-[0_18px_42px_rgba(0,0,0,0.72),0_0_24px_rgba(230,33,41,0.18)] overflow-hidden post-workout-slide-in"
    >
      {/* Top soft auto-dismiss progress bar */}
      <div className="h-1 w-full bg-[#151822]">
        <div
          className="h-full bg-gradient-to-r from-[#E62129] to-[#FACC15] transition-all duration-1000 ease-linear"
          style={{
            width: isPaused
              ? '100%'
              : `${Math.max(0, (secondsLeft / AUTO_CLOSE_SECONDS) * 100)}%`,
          }}
        />
      </div>

      <div className="p-3.5 space-y-2.5">
        {/* Header + Easy Close */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#E62129]">
                🏁 Sesión Guardada
              </span>
              <span className="text-[10px] font-bold text-[#94A3B8] px-1.5 py-0.5 rounded bg-[#10141E] border border-[#1E2433]">
                {feedback.focusTag}
              </span>
              {summary.streakCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#F97316] tabular-nums">
                  <Flame className="w-3 h-3" />
                  {summary.streakCount}d
                  {streakGrew && summary.prevStreakCount > 0 ? ' ↑' : ''}
                </span>
              )}
            </div>
            <p className="text-xs font-extrabold text-[#F1F5F9] leading-snug mt-1">
              {feedback.summaryLine}
            </p>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label="Cerrar resumen de entreno"
            className="min-h-[32px] min-w-[32px] rounded-lg bg-[#111520] border border-[#1E2433] hover:border-[#E62129]/60 text-[#94A3B8] hover:text-white inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Reward + Micro-comparison chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-black tabular-nums">
          <span className="px-2 py-0.5 rounded-md bg-[#FACC15]/12 border border-[#FACC15]/35 text-[#FACC15]">
            +{summary.earnedXp} XP
          </span>
          {(summary.earnedCoins || 0) > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-400/30 text-amber-300">
              🪙 +{summary.earnedCoins}
            </span>
          )}
          {(summary.prBonusSecondary || 0) > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-teal-500/12 border border-teal-400/35 text-teal-200">
              {SECONDARY_CURRENCY_ICON} +{summary.prBonusSecondary}
            </span>
          )}
          {summary.evolved && (
            <span className="px-2 py-0.5 rounded-md bg-[#E62129]/15 border border-[#E62129]/50 text-rose-200">
              ⚡ {summary.stageName}
            </span>
          )}
        </div>

        {/* Hoy vs última vez (volumen, duración y PRs) */}
        {vsLast && (
          <div className="rounded-xl border border-sky-400/30 bg-[#07101A] px-2.5 py-2 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-sky-300">
              <span>Hoy vs última vez</span>
              <span className="text-[9.5px] font-bold text-slate-400 normal-case truncate">
                {vsLast.matchedByName ? `Misma rutina · ${vsLast.prevDateLabel}` : vsLast.prevDateLabel}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] font-extrabold tabular-nums">
              <span
                className={
                  vsLast.volumeDeltaKg > 0
                    ? 'text-emerald-300'
                    : vsLast.volumeDeltaKg < 0
                    ? 'text-amber-300'
                    : 'text-slate-300'
                }
              >
                Vol:{' '}
                {vsLast.volumeDeltaKg >= 0 ? '+' : ''}
                {Math.round(kgToDisplay(vsLast.volumeDeltaKg, weightUnit)).toLocaleString('es-ES')}{' '}
                {weightUnit}
                {vsLast.volumeDeltaPct !== null
                  ? ` (${vsLast.volumeDeltaPct >= 0 ? '+' : ''}${vsLast.volumeDeltaPct}%)`
                  : ''}
              </span>
              {vsLast.prevDurationMin > 0 && vsLast.currDurationMin > 0 && (
                <span className="text-slate-200">
                  Tiempo: {vsLast.currDurationMin}m (
                  {vsLast.durationDeltaMin >= 0 ? '+' : ''}
                  {vsLast.durationDeltaMin}m)
                </span>
              )}
              {vsLast.prCount > 0 && (
                <span className="text-[#FACC15]">
                  PRs: {vsLast.prCount}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Quick Exercise Comparison vs Previous Session */}
        {comparisons.length > 0 && (
          <div className="rounded-xl border border-[#1B2230] bg-[#06080C] px-2.5 py-2 space-y-1">
            <div className="text-[10px] font-black uppercase tracking-wider text-[#FCA5A5] flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              <span>Comparación rápida</span>
            </div>
            <div className="flex flex-wrap gap-1.5 tabular-nums">
              {comparisons.map((cmp) => (
                <div
                  key={cmp.exId}
                  className="text-[10.5px] px-2 py-0.5 rounded-lg bg-[#0D1119] border border-[#1B2230] flex items-center gap-1.5 max-w-full"
                >
                  <span className="font-bold text-slate-200 truncate max-w-[125px]">
                    {cmp.exName}
                  </span>
                  <span
                    className={`font-black shrink-0 ${
                      cmp.improved ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    {cmp.currLabel} ({cmp.deltaLabel})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Practical Advice + Motivating Insight */}
        <div className="rounded-xl border border-[#1B2230] bg-[#0B0F17] p-2.5 space-y-1.5">
          <p className="text-[11px] text-[#E2E8F0] leading-snug flex items-start gap-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-[#FACC15] shrink-0 mt-0.5" />
            <span>
              <strong className="text-[#FACC15]">Consejo:</strong> {activeTip}
            </span>
          </p>
          {feedback.motivatingInsight && (
            <p className="text-[10.5px] text-[#94A3B8] leading-snug pt-1 border-t border-[#161C28] flex items-start gap-1.5">
              <Sparkles className="w-3 h-3 text-[#E62129] shrink-0 mt-0.5" />
              <span>{feedback.motivatingInsight}</span>
            </p>
          )}
        </div>

        <HydrationFuelTip
          phase="post"
          bodyWeightKg={bodyWeightKg}
          elapsedMinutes={Math.max(0, Math.round((summary.durationMs || 0) / 60000))}
          compact
        />

        {summary.totalVolume > 0 && (() => {
          const eq = pickBestEquivalence(summary.totalVolume);
          return (
            <div className="rounded-xl bg-fuchsia-950/35 border border-fuchsia-400/35 px-3 py-1.5 flex items-center gap-2 text-[10.5px] text-fuchsia-100">
              <span className="text-base leading-none shrink-0">{eq.item.emoji}</span>
              <span className="truncate">
                En esta sesión levantaste el equivalente a{' '}
                <strong className="text-white">{eq.phrase}</strong>.
              </span>
            </div>
          );
        })()}

        {/* Optional 1-Tap Sensation + Mood + Note */}
        <div className="space-y-1.5 pt-0.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <span className="text-[9.5px] font-bold text-slate-500 mr-0.5">
                Sensación:
              </span>
              {SENSATION_OPTIONS.map((opt) => {
                const active = selectedSensation === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsPaused(true);
                      const next = active ? null : opt.id;
                      setSelectedSensation(next);
                      persistFeeling(next, selectedMood, sessionNote);
                    }}
                    className={`min-h-[26px] px-2 rounded-lg border text-[10px] font-extrabold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#E62129]/20 border-[#E62129] text-white'
                        : 'bg-[#0D1018] border-[#1B2230] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1">
              <span className="text-[9.5px] font-bold text-slate-500">Ánimo:</span>
              {[1, 2, 3, 4, 5].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsPaused(true);
                    const next = selectedMood === score ? null : score;
                    setSelectedMood(next);
                    persistFeeling(selectedSensation, next, sessionNote);
                  }}
                  className={`min-h-[24px] min-w-[24px] rounded-md border text-[10px] font-black tabular-nums transition-colors ${
                    selectedMood === score
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-[#0D1018] border-[#1B2230] text-slate-400 hover:text-white'
                  }`}
                >
                  {score}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="text"
              maxLength={140}
              value={sessionNote}
              onClick={(e) => {
                e.stopPropagation();
                setIsPaused(true);
              }}
              onChange={(e) => {
                const next = e.target.value;
                setIsPaused(true);
                setSessionNote(next);
              }}
              onBlur={() => persistFeeling(selectedSensation, selectedMood, sessionNote)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  persistFeeling(selectedSensation, selectedMood, sessionNote);
                }
              }}
              placeholder="Nota breve (ej: dormí 8h, buen bombeo...)"
              aria-label="Nota rápida de la sesión"
              className="flex-1 min-h-[28px] px-2.5 rounded-lg bg-[#06080C] border border-[#1B2230] text-[10.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/60"
            />
            {feelingSaved && (
              <span className="text-[9.5px] font-black text-emerald-300 shrink-0">
                ✓ Guardado
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">

          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsPaused(true);
                if (onOpenShareModal) {
                  onOpenShareModal();
                } else {
                  downloadWorkoutShareCardPng({
                    username: username || 'Atleta',
                    summary,
                    unit: weightUnit,
                  });
                }
              }}
              className="min-h-[26px] px-2 rounded-lg border border-[#FACC15]/45 bg-[#FACC15]/10 text-[#FDE047] hover:bg-[#FACC15]/20 text-[10px] font-black inline-flex items-center gap-1 whitespace-nowrap transition-colors"
              title="Ver y compartir resumen minimalista"
            >
              <Download className="w-3 h-3" />
              <span>{onOpenShareModal ? 'Resumen' : 'Tarjeta PNG'}</span>
            </button>
            {summary.bodegaChestGranted && onOpenBodega ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                  onOpenBodega();
                }}
                className="min-h-[26px] px-2.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black inline-flex items-center gap-1 whitespace-nowrap"
              >
                <PackageOpen className="w-3 h-3" />
                <span>
                  {BODEGA_CHEST_META[summary.bodegaChestGranted.kind].badgeIcon} Bodega
                </span>
              </button>
            ) : (
              <span className="text-[9.5px] text-slate-500 tabular-nums">
                {isPaused ? 'Fijado' : `Cierra en ${secondsLeft}s`}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
