import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { JointId } from '../utils/trainingTools';
import { JOINT_META } from '../utils/trainingTools';
import {
  CHECKIN_JOINT_OPTIONS,
  buildCheckInSummaryLine,
  type DailyPreWorkoutCheckIn,
  type JointSeverity,
} from '../utils/preWorkoutCheckIn';

interface PreWorkoutCheckInCardProps {
  checkIn: DailyPreWorkoutCheckIn | null;
  energyFallback?: number;
  sleepFallback?: number;
  defaultOpen?: boolean;
  compact?: boolean;
  onUpdate: (patch: {
    energy?: number | null;
    sleepHours?: number | null;
    joints?: JointId[];
    jointSeverity?: JointSeverity;
  }) => void;
  onOpenWizard?: () => void;
}

const SLEEP_PRESETS = [5, 6, 7, 7.5, 8, 9];

export function PreWorkoutCheckInCard({
  checkIn,
  energyFallback,
  sleepFallback,
  defaultOpen = false,
  compact = false,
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

  const toggleJoint = (id: JointId) => {
    const next = activeJoints.includes(id)
      ? activeJoints.filter((j) => j !== id)
      : [...activeJoints, id];
    onUpdate({ joints: next });
  };

  return (
    <section
      className={`rounded-2xl bg-[#0A0C12] border border-[#1E2536] ${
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
            <div className="text-xs font-bold text-[#F1F5F9]">
              Check-in rápido pre-entreno
            </div>
            <div className="text-[11px] text-[#94A3B8] truncate tabular-nums">
              {summaryLine}
            </div>
          </div>
          <span className="shrink-0 text-[#94A3B8] inline-flex items-center gap-1 text-[11px] font-semibold">
            <span>{open ? 'Ocultar' : checkIn ? 'Editar' : 'Abrir'}</span>
            {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>
        {onOpenWizard && (
          <button
            type="button"
            onClick={onOpenWizard}
            className="shrink-0 min-h-[34px] px-2.5 rounded-lg bg-[#141925] border border-white/10 text-[11px] font-semibold text-[#E2E8F0] hover:border-white/25 transition-colors whitespace-nowrap"
          >
            Asistente
          </button>
        )}
      </div>

      {open && (
        <div className="mt-3 pt-3 border-t border-[#1A2030] space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#CBD5E1]">Energía hoy</span>
              <span className="text-[#94A3B8] tabular-nums">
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
                    className={`min-h-[40px] rounded-xl border text-xs font-bold tabular-nums transition-colors ${
                      selected
                        ? lvl <= 2
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-[#E62129]/20 border-[#E62129] text-white'
                        : 'bg-[#07090F] border-[#1E2536] text-[#CBD5E1] hover:border-[#334155]'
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
              <span className="font-semibold text-[#CBD5E1]">Horas de sueño</span>
              <span className="text-[#94A3B8] tabular-nums">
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
                    className={`min-h-[40px] rounded-xl border text-[11px] font-bold tabular-nums transition-colors ${
                      selected
                        ? 'bg-[#E62129]/20 border-[#E62129] text-white'
                        : 'bg-[#07090F] border-[#1E2536] text-[#CBD5E1] hover:border-[#334155]'
                    }`}
                  >
                    {h}h
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-[#CBD5E1]">Molestias articulares</span>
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
                          : 'bg-[#07090F] border-[#1E2536] text-[#94A3B8]'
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
                className={`min-h-[38px] px-3 rounded-xl border text-[11px] font-bold whitespace-nowrap transition-colors ${
                  activeJoints.length === 0
                    ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                    : 'bg-[#07090F] border-[#1E2536] text-[#94A3B8]'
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
                    className={`min-h-[38px] px-3 rounded-xl border text-[11px] font-bold whitespace-nowrap transition-colors ${
                      selected
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-[#07090F] border-[#1E2536] text-[#CBD5E1] hover:border-[#334155]'
                    }`}
                  >
                    {JOINT_META[jId].label}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] text-[#94A3B8] leading-snug">
            {activeJoints.length > 0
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
