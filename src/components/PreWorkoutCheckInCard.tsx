import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { JointId } from '../utils/trainingTools';
import { JOINT_META } from '../utils/trainingTools';
import {
  CHECKIN_FUEL_LABELS,
  CHECKIN_INTENT_LABELS,
  CHECKIN_JOINT_OPTIONS,
  CHECKIN_STRESS_LABELS,
  CHECKIN_TIME_LABELS,
  buildCheckInSummaryLine,
  buildPreWorkoutActionSummary,
  evaluateCheckInPrReadiness,
  type CheckInFuelOption,
  type CheckInIntentOption,
  type CheckInStressOption,
  type CheckInTimeOption,
  type DailyPreWorkoutCheckIn,
  type JointSeverity,
} from '../utils/preWorkoutCheckIn';
import {
  EQUIPMENT_MODE_OPTIONS,
  type EquipmentMode,
} from '../utils/equipmentMode';

export interface PreWorkoutCheckInPatch {
  energy?: number | null;
  sleepHours?: number | null;
  joints?: JointId[];
  jointSeverity?: JointSeverity;
  timeAvailable?: CheckInTimeOption | null;
  stress?: CheckInStressOption | null;
  fuel?: CheckInFuelOption | null;
  equipmentMode?: EquipmentMode | null;
  intent?: CheckInIntentOption | null;
}

interface PreWorkoutCheckInCardProps {
  checkIn: DailyPreWorkoutCheckIn | null;
  energyFallback?: number;
  sleepFallback?: number;
  defaultOpen?: boolean;
  compact?: boolean;
  suggestedLoadPct?: number | null;
  onApplyLoadPct?: (loadPct: number) => void;
  canUndoLoadPct?: boolean;
  onUndoLoadPct?: () => void;
  suggestedRestBonusSec?: number | null;
  restBonusAppliedSec?: number | null;
  onApplyRestBonus?: (bonusSec: number) => void;
  deloadActive?: boolean;
  onUpdate: (patch: PreWorkoutCheckInPatch) => void;
  onOpenWizard?: () => void;
}

const SLEEP_PRESETS = [5, 6, 7, 7.5, 8, 9];
const TIME_KEYS: CheckInTimeOption[] = ['30', '45', '60+'];
const STRESS_KEYS: CheckInStressOption[] = ['tranquilo', 'normal', 'saturado'];
const FUEL_KEYS: CheckInFuelOption[] = ['bien', 'ligero', 'ayunas'];
const INTENT_KEYS: CheckInIntentOption[] = ['marca', 'tecnica', 'suave'];

export function PreWorkoutCheckInCard({
  checkIn,
  energyFallback,
  sleepFallback,
  defaultOpen = false,
  compact = false,
  suggestedLoadPct = null,
  onApplyLoadPct,
  canUndoLoadPct = false,
  onUndoLoadPct,
  suggestedRestBonusSec = null,
  restBonusAppliedSec = null,
  onApplyRestBonus,
  deloadActive = false,
  onUpdate,
  onOpenWizard,
}: PreWorkoutCheckInCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  const activeEnergy =
    checkIn?.energy ?? (energyFallback && energyFallback > 0 ? energyFallback : null);
  const activeSleep =
    checkIn?.sleepHours ?? (sleepFallback && sleepFallback > 0 ? sleepFallback : null);
  const activeJoints = checkIn?.joints || [];
  const severity: JointSeverity = checkIn?.jointSeverity || 'leve';
  const summaryLine = buildCheckInSummaryLine(checkIn, energyFallback, sleepFallback);
  const actionSummary = buildPreWorkoutActionSummary(checkIn);
  const prReadiness = evaluateCheckInPrReadiness({
    checkIn,
    energyFallback,
    sleepFallback,
    deloadActive,
  });

  const toggleJoint = (id: JointId) => {
    const next = activeJoints.includes(id)
      ? activeJoints.filter((j) => j !== id)
      : [...activeJoints, id];
    onUpdate({ joints: next });
  };

  return (
    <section
      className={`rounded-2xl af-card ${
        compact ? 'px-3 py-2.5' : 'px-4 py-3.5'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="min-w-0 flex-1 min-h-[40px] flex items-center justify-between gap-3 text-left"
        >
          <div className="min-w-0">
            <div className="text-xs font-bold af-primary-text">
              Check-in rápido pre-entreno
            </div>
            <div className="text-[11px] af-muted-text truncate tabular-nums">
              {summaryLine}
            </div>
            {(checkIn || deloadActive) && (
              <div className={`text-[10.5px] font-bold truncate mt-0.5 ${prReadiness.textClass}`}>
                {prReadiness.badgeLabel}
              </div>
            )}
          </div>
          <span className="shrink-0 af-muted-text inline-flex items-center gap-1 text-[11px] font-semibold">
            <span>{open ? 'Ocultar' : checkIn ? 'Editar' : 'Abrir'}</span>
            {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>
        {onOpenWizard && (
          <button
            type="button"
            onClick={onOpenWizard}
            className="shrink-0 min-h-[34px] px-2.5 rounded-lg af-control-surface text-[11px] font-semibold transition-colors whitespace-nowrap"
          >
            Asistente
          </button>
        )}
      </div>

      {((suggestedLoadPct !== null && suggestedLoadPct < 100 && onApplyLoadPct) ||
        (canUndoLoadPct && onUndoLoadPct) ||
        (suggestedRestBonusSec !== null && suggestedRestBonusSec > 0 && onApplyRestBonus) ||
        restBonusAppliedSec !== null) && (
        <div className="mt-2 pt-2 border-t af-divider flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] af-muted-text">
            {canUndoLoadPct
              ? 'Carga ajustada en series pendientes (editable).'
              : suggestedLoadPct !== null && suggestedLoadPct < 100
                ? `Sugerencia: ${suggestedLoadPct}% de carga hoy.`
                : restBonusAppliedSec
                  ? `Descanso base extendido +${restBonusAppliedSec}s.`
                  : `Sugerencia: +${suggestedRestBonusSec}s de descanso por fatiga.`}
          </span>
          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            {suggestedLoadPct !== null &&
              suggestedLoadPct < 100 &&
              onApplyLoadPct &&
              !canUndoLoadPct && (
                <button
                  type="button"
                  onClick={() => onApplyLoadPct(suggestedLoadPct)}
                  className="min-h-[30px] px-2.5 rounded-lg af-control-surface text-[10.5px] font-bold text-amber-300 border-amber-500/40 whitespace-nowrap"
                >
                  Aplicar −{100 - suggestedLoadPct}%
                </button>
              )}
            {suggestedRestBonusSec !== null &&
              suggestedRestBonusSec > 0 &&
              onApplyRestBonus &&
              !restBonusAppliedSec && (
                <button
                  type="button"
                  onClick={() => onApplyRestBonus(suggestedRestBonusSec)}
                  className="min-h-[30px] px-2.5 rounded-lg af-control-surface text-[10.5px] font-bold text-sky-300 border-sky-400/45 whitespace-nowrap"
                >
                  +{suggestedRestBonusSec}s descanso
                </button>
              )}
            {canUndoLoadPct && onUndoLoadPct && (
              <button
                type="button"
                onClick={onUndoLoadPct}
                className="min-h-[30px] px-2.5 rounded-lg af-control-surface text-[10.5px] font-bold whitespace-nowrap"
              >
                Deshacer
              </button>
            )}
          </div>
        </div>
      )}

      {open && (
        <div className="mt-3 pt-3 border-t af-divider space-y-3">
          <div className="rounded-xl af-subsurface px-3 py-2 space-y-0.5">
            <div className="text-[10.5px] font-bold text-emerald-400">
              {actionSummary.headline}
            </div>
            {actionSummary.fuelTip && (
              <p className="text-[10.5px] af-muted-text leading-snug">
                {actionSummary.fuelTip}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold af-primary-text">Energía hoy</span>
              <span className="af-muted-text tabular-nums">
                {activeEnergy ? `${activeEnergy} / 5` : 'Sin elegir'}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((lvl) => {
                const selected = activeEnergy === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    aria-label={`Energía ${lvl} de 5`}
                    onClick={() => onUpdate({ energy: lvl })}
                    className={`min-h-[38px] rounded-xl border text-xs font-bold tabular-nums transition-colors ${
                      selected
                        ? lvl <= 2
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'af-active-seg'
                        : 'af-control-surface'
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold af-primary-text">Horas de sueño</span>
              <span className="af-muted-text tabular-nums">
                {activeSleep ? `${activeSleep} h` : 'Sin registrar'}
              </span>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {SLEEP_PRESETS.map((h) => {
                const selected = activeSleep !== null && Math.abs(activeSleep - h) < 0.05;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => onUpdate({ sleepHours: h })}
                    className={`min-h-[36px] rounded-xl border text-[11px] font-bold tabular-nums transition-colors ${
                      selected ? 'af-active-seg' : 'af-control-surface'
                    }`}
                  >
                    {h}h
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold af-primary-text">Tiempo</span>
              <div className="grid grid-cols-3 gap-1">
                {TIME_KEYS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() =>
                      onUpdate({ timeAvailable: checkIn?.timeAvailable === t ? null : t })
                    }
                    className={`min-h-[34px] rounded-lg border text-[10.5px] font-bold tabular-nums transition-colors ${
                      checkIn?.timeAvailable === t
                        ? 'af-active-seg'
                        : 'af-control-surface af-muted-text'
                    }`}
                  >
                    {CHECKIN_TIME_LABELS[t]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-semibold af-primary-text">Ánimo / estrés</span>
              <div className="grid grid-cols-3 gap-1">
                {STRESS_KEYS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() =>
                      onUpdate({ stress: checkIn?.stress === s ? null : s })
                    }
                    className={`min-h-[34px] rounded-lg border text-[10.5px] font-bold transition-colors ${
                      checkIn?.stress === s
                        ? 'af-active-seg'
                        : 'af-control-surface af-muted-text'
                    }`}
                  >
                    {CHECKIN_STRESS_LABELS[s]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-semibold af-primary-text">Comida / agua</span>
              <div className="grid grid-cols-3 gap-1">
                {FUEL_KEYS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() =>
                      onUpdate({ fuel: checkIn?.fuel === f ? null : f })
                    }
                    className={`min-h-[34px] rounded-lg border text-[10.5px] font-bold transition-colors ${
                      checkIn?.fuel === f
                        ? 'af-active-seg'
                        : 'af-control-surface af-muted-text'
                    }`}
                  >
                    {CHECKIN_FUEL_LABELS[f]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-semibold af-primary-text">Intención</span>
              <div className="grid grid-cols-3 gap-1">
                {INTENT_KEYS.map((it) => (
                  <button
                    key={it}
                    type="button"
                    onClick={() =>
                      onUpdate({ intent: checkIn?.intent === it ? null : it })
                    }
                    className={`min-h-[34px] rounded-lg border text-[10px] font-bold transition-colors ${
                      checkIn?.intent === it
                        ? 'af-active-seg'
                        : 'af-control-surface af-muted-text'
                    }`}
                  >
                    {it === 'marca' ? 'Marca' : it === 'tecnica' ? 'Técnica' : 'Suave'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-semibold af-primary-text">Equipo de hoy</span>
            <div className="grid grid-cols-4 gap-1">
              {EQUIPMENT_MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdate({ equipmentMode: opt.id })}
                  className={`min-h-[34px] rounded-lg border text-[10.5px] font-bold transition-colors ${
                    checkIn?.equipmentMode === opt.id
                      ? 'af-active-seg'
                      : 'af-control-surface af-muted-text'
                  }`}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold af-primary-text">Molestias articulares</span>
              {activeJoints.length > 0 && (
                <div className="flex items-center gap-1">
                  {(['leve', 'media'] as JointSeverity[]).map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => onUpdate({ jointSeverity: sev })}
                      className={`min-h-[28px] px-2 rounded-lg border text-[10px] font-bold transition-colors ${
                        severity === sev
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'af-control-surface af-muted-text'
                      }`}
                    >
                      {sev === 'leve' ? 'Leve (-10%)' : 'Media (-15%)'}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onUpdate({ joints: [] })}
                className={`min-h-[36px] px-3 rounded-xl border text-[11px] font-bold whitespace-nowrap transition-colors ${
                  activeJoints.length === 0
                    ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300'
                    : 'af-control-surface af-muted-text'
                }`}
              >
                Ninguna
              </button>
              {CHECKIN_JOINT_OPTIONS.map((jId) => {
                const selected = activeJoints.includes(jId);
                return (
                  <button
                    key={jId}
                    type="button"
                    onClick={() => toggleJoint(jId)}
                    className={`min-h-[36px] px-3 rounded-xl border text-[11px] font-bold whitespace-nowrap transition-colors ${
                      selected
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'af-control-surface'
                    }`}
                  >
                    {JOINT_META[jId].label}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] af-muted-text leading-snug">
            {checkIn?.intent === 'marca'
              ? `${CHECKIN_INTENT_LABELS.marca} · Empuja progresión respetando buena técnica.`
              : checkIn?.intent === 'tecnica'
                ? `${CHECKIN_INTENT_LABELS.tecnica} · Controla bajada y pausa en cada serie.`
                : checkIn?.intent === 'suave'
                  ? `${CHECKIN_INTENT_LABELS.suave} · Sugeriremos -10% de carga para recuperar ritmo.`
                  : activeJoints.length > 0
                    ? `Carga sugerida ajustada a ${severity === 'media' ? '85%' : '90%'} en ejercicios que involucran ${activeJoints
                        .map((j) => JOINT_META[j].label)
                        .join(', ')} y +15s de descanso.`
                    : activeEnergy !== null && activeEnergy <= 2
                      ? 'Energía baja: sugeriremos -10% de carga y +30s de descanso hoy.'
                      : 'Sin ajustes defensivos: progresión y descansos adaptativos normales.'}
          </p>
        </div>
      )}
    </section>
  );
}
