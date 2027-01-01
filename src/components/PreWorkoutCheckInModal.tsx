import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Check, Flame, X } from 'lucide-react';
import { JOINT_META, type JointId } from '../utils/trainingTools';
import {
  CHECKIN_INTENT_LABELS,
  CHECKIN_JOINT_OPTIONS,
  buildPreWorkoutActionSummary,
  deriveCheckInIntent,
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
import { triggerHapticTap } from '../utils/haptics';

export interface PreWorkoutCheckInResult {
  energy: number | null;
  sleepHours: number | null;
  joints: JointId[];
  jointSeverity: JointSeverity;
  timeAvailable: CheckInTimeOption | null;
  stress: CheckInStressOption | null;
  fuel: CheckInFuelOption | null;
  equipmentMode: EquipmentMode | null;
  intent: CheckInIntentOption | null;
}

interface PreWorkoutCheckInModalProps {
  open: boolean;
  initialCheckIn: DailyPreWorkoutCheckIn | null;
  initialEquipmentMode?: EquipmentMode;
  energyFallback?: number;
  sleepFallback?: number;
  onComplete: (result: PreWorkoutCheckInResult) => void;
  onCompleteAndWarmup?: (result: PreWorkoutCheckInResult) => void;
  onSkip: () => void;
}

const TOTAL_QUESTION_STEPS = 7;
const SUMMARY_STEP = TOTAL_QUESTION_STEPS; // index 7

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

const TIME_OPTIONS: Array<{ value: CheckInTimeOption; label: string; hint: string }> = [
  { value: '30', label: '30 min', hint: 'Sesión rápida / superseries' },
  { value: '45', label: '45 min', hint: 'Básicos + accesorios clave' },
  { value: '60+', label: '60+ min', hint: 'Rutina completa' },
];

const STRESS_OPTIONS: Array<{ value: CheckInStressOption; label: string; hint: string }> = [
  { value: 'tranquilo', label: 'Tranquilo', hint: 'Mente despejada' },
  { value: 'normal', label: 'Normal', hint: 'Ritmo habitual' },
  { value: 'saturado', label: 'Saturado', hint: 'Día pesado / estrés alto' },
];

const FUEL_OPTIONS: Array<{ value: CheckInFuelOption; label: string; hint: string }> = [
  { value: 'bien', label: 'Bien comido e hidratado', hint: 'Listo para apretar' },
  { value: 'ligero', label: 'Algo ligero', hint: 'Mantén agua cerca' },
  { value: 'ayunas', label: 'En ayunas', hint: 'Cuida hidratación y ritmo' },
];

const INTENT_OVERRIDES: Array<{ value: CheckInIntentOption; shortLabel: string }> = [
  { value: 'marca', shortLabel: 'Marca' },
  { value: 'tecnica', shortLabel: 'Técnica' },
  { value: 'suave', shortLabel: 'Suave' },
];

export function PreWorkoutCheckInModal({
  open,
  initialCheckIn,
  initialEquipmentMode = 'normal',
  energyFallback,
  sleepFallback,
  onComplete,
  onCompleteAndWarmup,
  onSkip,
}: PreWorkoutCheckInModalProps) {
  const [step, setStep] = useState<number>(0);
  const [energy, setEnergy] = useState<number | null>(null);
  const [sleepHours, setSleepHours] = useState<number | null>(null);
  const [joints, setJoints] = useState<JointId[]>([]);
  const [jointSeverity, setJointSeverity] = useState<JointSeverity>('leve');
  const [timeAvailable, setTimeAvailable] = useState<CheckInTimeOption | null>(null);
  const [stress, setStress] = useState<CheckInStressOption | null>(null);
  const [fuel, setFuel] = useState<CheckInFuelOption | null>(null);
  const [equipmentMode, setEquipmentMode] = useState<EquipmentMode | null>('normal');
  const [intentOverride, setIntentOverride] = useState<CheckInIntentOption | null>(null);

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
    setTimeAvailable(initialCheckIn?.timeAvailable ?? null);
    setStress(initialCheckIn?.stress ?? null);
    setFuel(initialCheckIn?.fuel ?? null);
    setEquipmentMode(initialCheckIn?.equipmentMode ?? initialEquipmentMode);
    setIntentOverride(null);
  }, [open, initialCheckIn, initialEquipmentMode, energyFallback, sleepFallback]);

  const derivedIntent = useMemo(
    () =>
      deriveCheckInIntent({
        energy,
        sleepHours,
        joints,
        jointSeverity,
        timeAvailable,
        stress,
        fuel,
        equipmentMode,
      }),
    [energy, sleepHours, joints, jointSeverity, timeAvailable, stress, fuel, equipmentMode]
  );

  const effectiveIntent = intentOverride ?? derivedIntent.intent;

  const currentResult: PreWorkoutCheckInResult = useMemo(
    () => ({
      energy,
      sleepHours,
      joints,
      jointSeverity,
      timeAvailable,
      stress,
      fuel,
      equipmentMode,
      intent: effectiveIntent,
    }),
    [
      energy,
      sleepHours,
      joints,
      jointSeverity,
      timeAvailable,
      stress,
      fuel,
      equipmentMode,
      effectiveIntent,
    ]
  );

  const summary = useMemo(
    () => buildPreWorkoutActionSummary(currentResult),
    [currentResult]
  );

  if (!open) return null;

  const advance = (nextStep: number) => {
    triggerHapticTap();
    setStep(nextStep);
  };

  const toggleJoint = (jId: JointId) => {
    triggerHapticTap();
    setJoints((prev) =>
      prev.includes(jId) ? prev.filter((x) => x !== jId) : [...prev, jId]
    );
  };

  const progressPct =
    step >= SUMMARY_STEP
      ? 100
      : Math.round(((step + 1) / TOTAL_QUESTION_STEPS) * 100);

  const modalContent = (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#020305]/84 backdrop-blur-sm p-3 sm:p-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] af-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Check-in rápido antes de entrenar"
    >
      <div className="w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain rounded-2xl af-card shadow-2xl p-4 sm:p-5 space-y-4 af-modal-enter">
        {/* Top bar */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold af-muted-text tabular-nums">
              {step >= SUMMARY_STEP
                ? 'Resumen de hoy'
                : `Paso ${step + 1} de ${TOTAL_QUESTION_STEPS} · Check-in`}
            </div>
            <button
              type="button"
              onClick={onSkip}
              className="min-h-[34px] px-2.5 rounded-lg text-xs font-semibold af-muted-text hover:text-white inline-flex items-center gap-1 transition-colors"
            >
              <span>Omitir</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-1.5 rounded-full af-track overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                step >= SUMMARY_STEP ? 'bg-emerald-400' : 'bg-[#E62129]'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* One question at a time */}
        <div key={step} className="af-step-enter space-y-4">
          {step === 0 && (
            <>
              <div className="space-y-1">
                <h2 className="text-lg font-bold af-primary-text leading-tight">
                  ¿Cómo está tu energía hoy?
                </h2>
                <p className="text-xs af-muted-text">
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
                      onClick={() => {
                        setEnergy(opt.value);
                        advance(1);
                      }}
                      className={`min-h-[46px] px-4 rounded-xl border text-left flex items-center justify-between transition-colors ${
                        selected ? 'af-active-seg font-bold' : 'af-control-surface'
                      }`}
                    >
                      <span className="text-sm font-semibold">{opt.label}</span>
                      <span className="text-xs font-medium af-muted-text tabular-nums">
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
                <h2 className="text-lg font-bold af-primary-text leading-tight">
                  ¿Cuántas horas dormiste?
                </h2>
                <p className="text-xs af-muted-text">
                  Ayuda a calibrar tu esfuerzo (RIR) y descansos.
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
                      onClick={() => {
                        setSleepHours(opt.value);
                        advance(2);
                      }}
                      className={`min-h-[46px] px-4 rounded-xl border text-left flex items-center justify-between transition-colors ${
                        selected ? 'af-active-seg font-bold' : 'af-control-surface'
                      }`}
                    >
                      <span className="text-sm font-semibold tabular-nums">
                        {opt.label}
                      </span>
                      {selected && <Check className="w-4 h-4" />}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="space-y-1">
                <h2 className="text-lg font-bold af-primary-text leading-tight">
                  ¿Alguna molestia articular?
                </h2>
                <p className="text-xs af-muted-text">
                  Si marcas alguna, bajaremos la carga sugerida en esa zona.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setJoints([]);
                  advance(3);
                }}
                className="w-full min-h-[46px] px-4 rounded-xl bg-emerald-500/14 border border-emerald-400/45 text-emerald-300 text-sm font-semibold hover:bg-emerald-500/20 transition-colors"
              >
                Ninguna · Seguir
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
                          ? 'bg-amber-500/18 border-amber-400/70 text-amber-200'
                          : 'af-control-surface'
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
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'af-control-surface af-muted-text'
                        }`}
                      >
                        {sev === 'leve' ? 'Leve (−10%)' : 'Media (−15%)'}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => advance(3)}
                    className="w-full min-h-[46px] rounded-xl af-crimson-btn text-sm font-bold text-white"
                  >
                    Siguiente
                  </button>
                </div>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <div className="space-y-1">
                <h2 className="text-lg font-bold af-primary-text leading-tight">
                  ¿Cuánto tiempo tienes hoy?
                </h2>
                <p className="text-xs af-muted-text">
                  Ajusta el ritmo si vas justo de reloj.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                {TIME_OPTIONS.map((opt) => {
                  const selected = timeAvailable === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setTimeAvailable(opt.value);
                        advance(4);
                      }}
                      className={`min-h-[50px] px-4 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                        selected ? 'af-active-seg font-bold' : 'af-control-surface'
                      }`}
                    >
                      <span className="text-sm font-semibold tabular-nums">
                        {opt.label}
                      </span>
                      <span className="text-[11px] af-muted-text">{opt.hint}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <div className="space-y-1">
                <h2 className="text-lg font-bold af-primary-text leading-tight">
                  ¿Cómo va tu estrés o ánimo?
                </h2>
                <p className="text-xs af-muted-text">
                  Da contexto a tu rendimiento del día.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                {STRESS_OPTIONS.map((opt) => {
                  const selected = stress === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setStress(opt.value);
                        advance(5);
                      }}
                      className={`min-h-[50px] px-4 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                        selected ? 'af-active-seg font-bold' : 'af-control-surface'
                      }`}
                    >
                      <span className="text-sm font-semibold">{opt.label}</span>
                      <span className="text-[11px] af-muted-text">{opt.hint}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 5 && (
            <>
              <div className="space-y-1">
                <h2 className="text-lg font-bold af-primary-text leading-tight">
                  ¿Última comida e hidratación?
                </h2>
                <p className="text-xs af-muted-text">
                  Para darte un ajuste breve antes de la primera serie.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                {FUEL_OPTIONS.map((opt) => {
                  const selected = fuel === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setFuel(opt.value);
                        advance(6);
                      }}
                      className={`min-h-[50px] px-4 rounded-xl border text-left flex flex-col justify-center transition-colors ${
                        selected ? 'af-active-seg font-bold' : 'af-control-surface'
                      }`}
                    >
                      <span className="text-sm font-semibold">{opt.label}</span>
                      <span className="text-[11px] af-muted-text">{opt.hint}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 6 && (
            <>
              <div className="space-y-1">
                <h2 className="text-lg font-bold af-primary-text leading-tight">
                  ¿Dónde entrenas hoy?
                </h2>
                <p className="text-xs af-muted-text">
                  Conectado con el filtro y sustitutos rápidos.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                {EQUIPMENT_MODE_OPTIONS.map((opt) => {
                  const selected = equipmentMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setEquipmentMode(opt.id);
                        advance(7);
                      }}
                      className={`min-h-[50px] px-4 rounded-xl border text-left flex flex-col justify-center transition-colors ${
                        selected ? 'af-active-seg font-bold' : 'af-control-surface'
                      }`}
                    >
                      <span className="text-sm font-semibold">
                        {opt.id === 'normal' ? 'Gimnasio normal' : opt.label}
                      </span>
                      <span className="text-[11px] af-muted-text">{opt.hint}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step >= SUMMARY_STEP && (
            <div className="space-y-4">
              <div className="rounded-2xl af-subsurface border border-emerald-500/35 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    Plan sugerido para hoy
                  </span>
                  <span
                    className={`text-[11px] font-bold ${
                      effectiveIntent === 'marca'
                        ? 'text-emerald-300'
                        : effectiveIntent === 'suave'
                          ? 'text-orange-300'
                          : 'text-sky-300'
                    }`}
                  >
                    {CHECKIN_INTENT_LABELS[effectiveIntent]}
                    {intentOverride === null ? ' · auto' : ''}
                  </span>
                </div>
                <h2 className="text-base font-extrabold af-primary-text leading-snug">
                  {summary.headline}
                </h2>
                <p className="text-[11px] af-muted-text leading-snug">
                  {intentOverride === null
                    ? derivedIntent.reason
                    : 'Ajustado manualmente sobre la recomendación automática.'}
                </p>
                {summary.tags.length > 0 && (
                  <p className="text-[11px] af-muted-text tabular-nums">
                    {summary.tags.join(' · ')}
                  </p>
                )}
                {summary.fuelTip && (
                  <p className="text-xs af-primary-text/90 pt-1.5 border-t af-divider leading-relaxed">
                    {summary.fuelTip}
                  </p>
                )}
                <div className="pt-2 border-t af-divider flex items-center justify-between gap-2">
                  <span className="text-[10.5px] af-muted-text">
                    Ajustar enfoque
                  </span>
                  <div className="flex items-center gap-1">
                    {INTENT_OVERRIDES.map((opt) => {
                      const active = effectiveIntent === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            triggerHapticTap();
                            setIntentOverride(
                              opt.value === derivedIntent.intent ? null : opt.value
                            );
                          }}
                          className={`min-h-[28px] px-2.5 rounded-lg border text-[10.5px] font-bold transition-colors ${
                            active
                              ? 'af-active-seg'
                              : 'af-control-surface af-muted-text'
                          }`}
                        >
                          {opt.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHapticTap();
                    onComplete(currentResult);
                  }}
                  className="w-full min-h-[46px] rounded-xl af-crimson-btn text-sm font-extrabold text-white"
                >
                  Empezar entrenamiento
                </button>
                {onCompleteAndWarmup && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHapticTap();
                      onCompleteAndWarmup(currentResult);
                    }}
                    className="w-full min-h-[44px] rounded-xl af-control-surface text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:border-amber-400/55"
                  >
                    <Flame className="w-4 h-4 text-amber-400" />
                    <span>Calentamiento guiado (3–5 min)</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer back navigation */}
        {step > 0 && (
          <div className="pt-1 border-t af-divider flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                triggerHapticTap();
                setStep((prev) => Math.max(0, prev - 1));
              }}
              className="min-h-[34px] text-xs font-semibold af-muted-text hover:text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Atrás</span>
            </button>
            {step < SUMMARY_STEP && (
              <button
                type="button"
                onClick={() => advance(SUMMARY_STEP)}
                className="min-h-[34px] text-xs font-semibold af-muted-text hover:text-white transition-colors"
              >
                Ver resumen
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
