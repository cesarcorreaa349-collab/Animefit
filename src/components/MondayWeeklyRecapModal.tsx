import { useMemo } from 'react';
import { CalendarCheck, Check, Lightbulb, TrendingUp, Trophy } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import { buildMondayWeeklyRecap } from '../utils/weeklyRecap';
import { kgToDisplay, type WeightUnit } from '../utils/trainingTools';
import { Modal } from './Modal';

interface MondayWeeklyRecapModalProps {
  open: boolean;
  user: UserProfile;
  weightUnit: WeightUnit;
  onClose: () => void;
}

export function MondayWeeklyRecapModal({
  open,
  user,
  weightUnit,
  onClose,
}: MondayWeeklyRecapModalProps) {
  const recap = useMemo(() => buildMondayWeeklyRecap(user), [user]);
  const volDisp = kgToDisplay(recap.totalVolume, weightUnit);
  const prevVolDisp = kgToDisplay(recap.prevTotalVolume, weightUnit);
  const volDiff = Math.round((volDisp - prevVolDisp) * 10) / 10;

  return (
    <Modal
      open={open}
      title="Resumen semanal de progreso"
      onClose={onClose}
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col gap-3.5">
        <p className="text-xs af-muted-text -mt-1 tabular-nums">
          Periodo analizado: <strong className="af-primary-text">{recap.rangeLabel}</strong> ·{' '}
          {recap.sessionsCount} {recap.sessionsCount === 1 ? 'sesión' : 'sesiones'} ·{' '}
          {volDisp.toLocaleString('es-ES')} {weightUnit}
          {recap.prevSessionsCount > 0 && volDiff !== 0 ? (
            <span
              className={`ml-1 font-bold ${
                volDiff > 0 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              ({volDiff > 0 ? '+' : ''}
              {volDiff.toLocaleString('es-ES')} {weightUnit})
            </span>
          ) : null}
        </p>

        <div className="rounded-xl af-subsurface p-3.5 flex items-start gap-3">
          <span className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-400 flex items-center justify-center shrink-0">
            <Trophy className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-bold af-muted-text uppercase tracking-wider">
              Mejor récord de la semana
            </div>
            {recap.bestPr ? (
              <>
                <div className="text-sm font-extrabold af-primary-text mt-0.5 truncate">
                  {recap.bestPr.exerciseName}
                </div>
                <div className="text-xs af-muted-text tabular-nums mt-0.5">
                  {kgToDisplay(recap.bestPr.weight, weightUnit)} {weightUnit} × {recap.bestPr.reps} reps · Est. 1RM{' '}
                  <strong className="text-amber-400">
                    {kgToDisplay(recap.bestPr.est1Rm, weightUnit)} {weightUnit}
                  </strong>{' '}
                  ({recap.bestPr.dateLabel})
                </div>
              </>
            ) : (
              <div className="text-xs af-muted-text mt-0.5">
                Aún sin registros de fuerza esta semana. Registra tus series para ver tu próximo PR aquí.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl af-subsurface p-3.5 flex items-start gap-3">
          <span className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-bold af-muted-text uppercase tracking-wider">
              Grupo muscular que más creció
            </div>
            {recap.topGrowthMuscle ? (
              <>
                <div className="text-sm font-extrabold af-primary-text mt-0.5">
                  {recap.topGrowthMuscle.muscle}
                </div>
                <div className="text-xs af-muted-text tabular-nums mt-0.5">
                  {recap.topGrowthMuscle.currentSets} series completadas
                  {recap.topGrowthMuscle.deltaSets > 0
                    ? ` (+${recap.topGrowthMuscle.deltaSets} vs. semana previa)`
                    : recap.topGrowthMuscle.deltaSets === 0
                      ? ' (ritmo constante)'
                      : ` (${recap.topGrowthMuscle.deltaSets} vs. semana previa)`}
                </div>
              </>
            ) : (
              <div className="text-xs af-muted-text mt-0.5">
                Completa una sesión para identificar tu grupo líder.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl af-subsurface p-3.5 flex items-start gap-3">
          <span className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-400/35 text-sky-400 flex items-center justify-center shrink-0">
            <Lightbulb className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-bold af-muted-text uppercase tracking-wider">
              Consejo para esta semana
            </div>
            <p className="text-xs af-primary-text leading-relaxed mt-0.5">
              {recap.tip}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="af-crimson-btn min-h-[42px] w-full rounded-xl text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
        >
          <Check className="w-4 h-4" />
          ¡Listo para la semana!
        </button>
      </div>
    </Modal>
  );
}

interface MondayWeeklyRecapTriggerProps {
  user: UserProfile;
  onOpen: () => void;
}

export function MondayWeeklyRecapTrigger({
  user,
  onOpen,
}: MondayWeeklyRecapTriggerProps) {
  const recap = useMemo(() => buildMondayWeeklyRecap(user), [user]);
  const isMonday = new Date().getDay() === 1;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="w-full rounded-2xl af-card px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors hover:border-amber-400/45"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-8 h-8 rounded-lg af-subsurface text-amber-400 flex items-center justify-center shrink-0">
          <CalendarCheck className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <div className="text-xs font-extrabold af-primary-text truncate">
            {isMonday ? 'Tu resumen de lunes está listo' : 'Resumen semanal automático'}
          </div>
          <div className="text-[10.5px] af-muted-text truncate tabular-nums">
            {recap.bestPr
              ? `Mejor marca: ${recap.bestPr.exerciseName}`
              : recap.topGrowthMuscle
                ? `Líder: ${recap.topGrowthMuscle.muscle} (${recap.topGrowthMuscle.currentSets} series)`
                : 'Ver récord, músculo líder y consejo semanal'}
          </div>
        </div>
      </div>
      <span className="text-[11px] font-bold text-amber-400 whitespace-nowrap shrink-0">
        Ver resumen
      </span>
    </button>
  );
}
