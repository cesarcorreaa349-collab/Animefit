import { useEffect, useState } from 'react';
import { ArrowLeft, Check, X } from 'lucide-react';
import { JOINT_META, type JointId } from '../utils/trainingTools';
import {
  CHECKIN_JOINT_OPTIONS,
  type DailyPreWorkoutCheckIn,
  type JointSeverity,
} from '../utils/preWorkoutCheckIn';
import { triggerHapticTap } from '../utils/haptics';

interface PreWorkoutCheckInModalProps {
  open: boolean;
  initialCheckIn: DailyPreWorkoutCheckIn | null;
  energyFallback?: number;
  sleepFallback?: number;
  onComplete: (result: {
    energy: number | null;
    sleepHours: number | null;
    joints: JointId[];
    jointSeverity: JointSeverity;
  }) => void;
  onSkip: () => void;
}

const ENERGY_OPTIONS: Array<{ value: number; label: string; hint: string }> = [
  { value: 5, label: 'Al máximo', hint: '5 / 5' },
  { value: 4, label: 'Buena', hint: '4 / 5' },
  { value: 3, label: 'Normal', hint: '3 / 5' },
  { value: 2, label: 'Baja', hint: '2 / 5' },
  { value: 1, label: 'Muy baja', hint: '1 / 5' },
];

const SLEEP_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 9, label: '9+ horas' },
  { value: 8, label: '8 horas' },
  { value: 7, label: '7 horas' },
  { value: 6, label: '6 horas' },
  { value: 5, label: '5 h o menos' },
];

export function PreWorkoutCheckInModal({
  open,
  initialCheckIn,
  energyFallback,
  sleepFallback,
  onComplete,
  onSkip,
}: PreWorkoutCheckInModalProps) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [energy, setEnergy] = useState<number | null>(null);
  const [sleepHours, setSleepHours] = useState<number | null>(null);
  const [joints, setJoints] = useState<JointId[]>([]);
  const [jointSeverity, setJointSeverity] = useState<JointSeverity>('leve');

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setEnergy(
      initialCheckIn?.energy ??
        (energyFallback && energyFallback > 0 ? energyFallback : null)
    );
    setSleepHours(
      initialCheckIn?.sleepHours ??
        (sleepFallback && sleepFallback > 0 ? sleepFallback : null)
    );
    setJoints(initialCheckIn?.joints ?? []);
    setJointSeverity(initialCheckIn?.jointSeverity ?? 'leve');
  }, [open, initialCheckIn, energyFallback, sleepFallback]);

  if (!open) return null;

  const finishWith = (nextJoints: JointId[], nextSeverity = jointSeverity) => {
    triggerHapticTap();
    onComplete({
      energy,
      sleepHours,
      joints: nextJoints,
      jointSeverity: nextSeverity,
    });
  };

  const handlePickEnergy = (val: number) => {
    triggerHapticTap();
    setEnergy(val);
    setStep(1);
  };

  const handlePickSleep = (val: number) => {
    triggerHapticTap();
    setSleepHours(val);
    setStep(2);
  };

  const toggleJoint = (jId: JointId) => {
    triggerHapticTap();
    setJoints((prev) =>
      prev.includes(jId) ? prev.filter((x) => x !== jId) : [...prev, jId]
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#04060A]/80 backdrop-blur-sm p-3 sm:p-4 af-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Check-in rápido antes de entrenar"
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#0E121B] border border-white/10 shadow-2xl p-5 space-y-5 af-modal-enter">
        {/* Top bar: step indicator & skip */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#94A3B8] tabular-nums">
              Paso {step + 1} de 3 · Check-in
            </div>
            <button
              type="button"
              onClick={onSkip}
              className="min-h-[34px] px-2.5 rounded-lg text-xs font-semibold text-[#94A3B8] hover:text-white inline-flex items-center gap-1 transition-colors"
            >
              <span>Omitir</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className={`h-1 rounded-full transition-colors duration-200 ${
                  idx <= step ? 'bg-[#E62129]' : 'bg-white/10'
                }`}
              />
            ))}
          </div>
        </div>

        {/* One question at a time */}
        <div key={step} className="af-step-enter space-y-4">
          {step === 0 && (
            <>
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-[#F8FAFC] leading-tight">
                  ¿Cómo está tu energía hoy?
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Adaptaremos tu carga sugerida y descansos.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                {ENERGY_OPTIONS.map((opt) => {
                  const selected = energy === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handlePickEnergy(opt.value)}
                      className={`min-h-[46px] px-4 rounded-xl border text-left flex items-center justify-between transition-colors ${
                        selected
                          ? 'bg-[#E62129]/16 border-[#E62129] text-white'
                          : 'bg-[#141925] border-white/[0.08] text-[#E2E8F0] hover:border-white/20'
                      }`}
                    >
                      <span className="text-sm font-semibold">{opt.label}</span>
                      <span className="text-xs font-medium text-[#94A3B8] tabular-nums">
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-[#F8FAFC] leading-tight">
                  ¿Cuántas horas dormiste?
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Ayuda a calibrar tu esfuerzo (RIR) y descanso entre series.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                {SLEEP_OPTIONS.map((opt) => {
                  const selected =
                    sleepHours !== null && Math.abs(sleepHours - opt.value) < 0.05;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handlePickSleep(opt.value)}
                      className={`min-h-[46px] px-4 rounded-xl border text-left flex items-center justify-between transition-colors ${
                        selected
                          ? 'bg-[#E62129]/16 border-[#E62129] text-white'
                          : 'bg-[#141925] border-white/[0.08] text-[#E2E8F0] hover:border-white/20'
                      }`}
                    >
                      <span className="text-sm font-semibold tabular-nums">
                        {opt.label}
                      </span>
                      {selected && <Check className="w-4 h-4 text-[#F8FAFC]" />}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-[#F8FAFC] leading-tight">
                  ¿Alguna molestia articular?
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Si marcas alguna, bajaremos la carga sugerida en esa zona.
                </p>
              </div>

              <button
                type="button"
                onClick={() => finishWith([])}
                className="w-full min-h-[46px] px-4 rounded-xl bg-emerald-500/14 border border-emerald-400/45 text-emerald-200 text-sm font-semibold hover:bg-emerald-500/20 transition-colors"
              >
                Ninguna · Empezar ahora
              </button>

              <div className="grid grid-cols-2 gap-2">
                {CHECKIN_JOINT_OPTIONS.map((jId) => {
                  const selected = joints.includes(jId);
                  return (
                    <button
                      key={jId}
                      type="button"
                      onClick={() => toggleJoint(jId)}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
                        selected
                          ? 'bg-amber-500/18 border-amber-400/70 text-amber-100'
                          : 'bg-[#141925] border-white/[0.08] text-[#CBD5E1] hover:border-white/20'
                      }`}
                    >
                      {JOINT_META[jId].label}
                    </button>
                  );
                })}
              </div>

              {joints.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    {(['leve', 'media'] as JointSeverity[]).map((sev) => (
                      <button
                        key={sev}
                        type="button"
                        onClick={() => {
                          triggerHapticTap();
                          setJointSeverity(sev);
                        }}
                        className={`min-h-[38px] rounded-xl border text-xs font-semibold transition-colors ${
                          jointSeverity === sev
                            ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                            : 'bg-[#141925] border-white/[0.08] text-[#94A3B8]'
                        }`}
                      >
                        {sev === 'leve' ? 'Leve (−10%)' : 'Media (−15%)'}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => finishWith(joints, jointSeverity)}
                    className="w-full min-h-[46px] rounded-xl af-crimson-btn text-sm font-bold text-white"
                  >
                    Empezar entrenamiento
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer back navigation on steps 2 & 3 */}
        {step > 0 && (
          <div className="pt-1 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={() => {
                triggerHapticTap();
                setStep((prev) => (prev === 2 ? 1 : 0));
              }}
              className="min-h-[36px] text-xs font-semibold text-[#94A3B8] hover:text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Atrás</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
