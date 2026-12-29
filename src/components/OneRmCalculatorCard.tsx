import { useMemo, useState } from 'react';
import { Calculator, ChevronRight, Disc, Percent, TrendingUp } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import {
  calculateEstimated1RM,
  getBestOneRmForExercise,
} from '../utils/animefit';
import {
  calculateBrzycki1RM,
  computeRelativeStrength,
  displayToKg,
  kgToDisplay,
  ONE_RM_PERCENT_PRESETS,
  type WeightUnit,
} from '../utils/trainingTools';

interface BasicLiftDef {
  id: string;
  label: string;
  shortLabel: string;
  exId: string;
  exNameHint: string;
}

const BASIC_LIFTS: BasicLiftDef[] = [
  {
    id: 'bench',
    label: 'Press Banca',
    shortLabel: 'Banca',
    exId: 'f_bench_flat',
    exNameHint: 'Press de banca plano con barra',
  },
  {
    id: 'squat',
    label: 'Sentadilla',
    shortLabel: 'Sentadilla',
    exId: 'f_back_squat',
    exNameHint: 'Sentadilla trasera con barra (Back Squat)',
  },
  {
    id: 'deadlift',
    label: 'Peso Muerto',
    shortLabel: 'P. Muerto',
    exId: 'f_deadlift',
    exNameHint: 'Peso muerto convencional con barra',
  },
  {
    id: 'ohp',
    label: 'Press Militar',
    shortLabel: 'Militar',
    exId: 'f_ohp_bar',
    exNameHint: 'Press militar de pie con barra',
  },
  {
    id: 'row',
    label: 'Remo c/ Barra',
    shortLabel: 'Remo',
    exId: 'f_bar_row',
    exNameHint: 'Remo con barra (Pendlay / inclinado)',
  },
  {
    id: 'hip_thrust',
    label: 'Hip Thrust',
    shortLabel: 'Hip Thrust',
    exId: 'f_hip_thrust_bar',
    exNameHint: 'Hip Thrust con barra libre',
  },
  {
    id: 'custom',
    label: 'Libre',
    shortLabel: 'Libre',
    exId: '',
    exNameHint: '',
  },
];

interface OneRmCalculatorCardProps {
  user: UserProfile;
  weightUnit: WeightUnit;
  onOpenPlateCalc: (weightKg: number, label?: string) => void;
}

function roundToStep(value: number, step: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value / step) * step;
}

export function OneRmCalculatorCard({
  user,
  weightUnit,
  onOpenPlateCalc,
}: OneRmCalculatorCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<'estimate' | 'percent'>('estimate');
  const [selectedLiftId, setSelectedLiftId] = useState<string>('bench');
  const [weightInput, setWeightInput] = useState<string>('60');
  const [repsInput, setRepsInput] = useState<string>('8');
  const [rmInput, setRmInput] = useState<string>('80');
  const [customPct, setCustomPct] = useState<number>(80);
  const [roundStepKg, setRoundStepKg] = useState<1.25 | 2.5>(2.5);

  const savedRmByLift = useMemo(() => {
    const out: Record<string, number> = {};
    for (const lift of BASIC_LIFTS) {
      if (!lift.exId) {
        out[lift.id] = 0;
        continue;
      }
      out[lift.id] = getBestOneRmForExercise(user, lift.exId, false, lift.exNameHint);
    }
    return out;
  }, [user]);

  const activeLift =
    BASIC_LIFTS.find((l) => l.id === selectedLiftId) || BASIC_LIFTS[0];
  const savedLiftRmKg = savedRmByLift[activeLift.id] || 0;

  const handleSelectLift = (lift: BasicLiftDef) => {
    setSelectedLiftId(lift.id);
    const savedKg = savedRmByLift[lift.id] || 0;
    if (savedKg > 0) {
      setRmInput(String(kgToDisplay(savedKg, weightUnit)));
    }
  };

  // Mode 1: Estimate 1RM from weight × reps
  const inputWeightNum = Math.max(0, Number(weightInput) || 0);
  const inputWeightKg = displayToKg(inputWeightNum, weightUnit);
  const inputReps = Math.max(0, Math.min(36, Math.round(Number(repsInput) || 0)));
  const epleyRmKg = calculateEstimated1RM(inputWeightKg, inputReps);
  const brzyckiRmKg = calculateBrzycki1RM(inputWeightKg, inputReps);
  const relStrengthEst =
    epleyRmKg > 0 && activeLift.id !== 'custom'
      ? computeRelativeStrength(epleyRmKg, user.profileSetup?.weightKg, activeLift.exNameHint)
      : null;

  // Mode 2: Percentage calculator from 1RM
  const inputRmNum = Math.max(0, Number(rmInput) || 0);
  const baseRmKg = displayToKg(inputRmNum, weightUnit);
  const customPctWeightKg = roundToStep((baseRmKg * customPct) / 100, roundStepKg);
  const customPctDisplay = kgToDisplay(customPctWeightKg, weightUnit);
  const relStrengthBase =
    baseRmKg > 0 && activeLift.id !== 'custom'
      ? computeRelativeStrength(baseRmKg, user.profileSetup?.weightKg, activeLift.exNameHint)
      : null;

  const epleyDisplay = kgToDisplay(epleyRmKg, weightUnit);
  const brzyckiDisplay = kgToDisplay(brzyckiRmKg, weightUnit);
  const diffFromSavedKg =
    savedLiftRmKg > 0 && epleyRmKg > 0
      ? Math.round((epleyRmKg - savedLiftRmKg) * 10) / 10
      : null;

  return (
    <div className="rounded-2xl bg-[linear-gradient(180deg,rgba(15,23,42,0.92)_0%,rgba(9,12,20,0.97)_100%)] border border-sky-500/35 overflow-hidden shadow-[inset_0_1px_0_rgba(125,211,252,0.1)]">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-sky-500/5 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-300 flex items-center justify-center shrink-0">
            <Calculator className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[11.5px] font-black uppercase tracking-wider text-sky-200 truncate">
              Calculadora de 1RM y Porcentajes
            </div>
            <div className="text-[10px] font-semibold text-slate-400 truncate">
              Estima tu RM con peso × reps o saca tus % en los básicos
            </div>
          </div>
        </div>
        <ChevronRight
          className={`w-4 h-4 text-sky-300 shrink-0 transition-transform duration-200 ${
            expanded ? 'rotate-90' : ''
          }`}
        />
      </button>

      {expanded && (
        <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[#1E293B] flex flex-col gap-3">
          {/* Mode switcher */}
          <div className="grid grid-cols-2 gap-1.5 bg-[#060911] border border-[#1E2534] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('estimate')}
              className={`min-h-[34px] rounded-lg text-[11px] font-black inline-flex items-center justify-center gap-1.5 transition-colors ${
                mode === 'estimate'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Estimar 1RM</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('percent');
                if (inputRmNum <= 0 && savedLiftRmKg > 0) {
                  setRmInput(String(kgToDisplay(savedLiftRmKg, weightUnit)));
                }
              }}
              className={`min-h-[34px] rounded-lg text-[11px] font-black inline-flex items-center justify-center gap-1.5 transition-colors ${
                mode === 'percent'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Percent className="w-3.5 h-3.5" />
              <span>% de tu RM</span>
            </button>
          </div>

          {/* Basic lifts quick selector */}
          <div className="flex flex-wrap gap-1.5">
            {BASIC_LIFTS.map((lift) => {
              const savedKg = savedRmByLift[lift.id] || 0;
              const isSelected = selectedLiftId === lift.id;
              return (
                <button
                  key={lift.id}
                  type="button"
                  onClick={() => handleSelectLift(lift)}
                  className={`min-h-[28px] px-2.5 py-1 rounded-lg border text-[10.5px] font-black transition-colors inline-flex items-center gap-1 tabular-nums ${
                    isSelected
                      ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                      : 'bg-[#080B13] border-[#1E2534] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <span>{lift.shortLabel}</span>
                  {savedKg > 0 && (
                    <span className="text-[9.5px] text-sky-300/90 font-bold">
                      {Math.round(kgToDisplay(savedKg, weightUnit))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {mode === 'estimate' ? (
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Peso levantado ({weightUnit})
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.5"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="min-h-[40px] px-3 rounded-xl bg-[#05080F] border border-[#1E293B] text-sm font-black text-white tabular-nums focus:outline-none focus:border-sky-400"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Repeticiones (1–30)
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="30"
                    step="1"
                    value={repsInput}
                    onChange={(e) => setRepsInput(e.target.value)}
                    className="min-h-[40px] px-3 rounded-xl bg-[#05080F] border border-[#1E293B] text-sm font-black text-white tabular-nums focus:outline-none focus:border-sky-400"
                  />
                </label>
              </div>

              <div className="rounded-xl bg-[radial-gradient(circle_at_85%_20%,rgba(56,189,248,0.16),transparent_60%),#070B14] border border-sky-400/35 p-3 flex flex-col gap-2 tabular-nums">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-wider text-sky-300">
                      1RM Estimado · {activeLift.label}
                    </div>
                    <div className="text-2xl font-black text-white leading-tight mt-0.5">
                      {epleyDisplay > 0 ? `${epleyDisplay} ${weightUnit}` : '—'}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Fórmula Epley
                      {brzyckiDisplay > 0 && inputReps >= 2 && inputReps <= 12
                        ? ` · Brzycki: ${brzyckiDisplay} ${weightUnit}`
                        : ''}
                    </div>
                  </div>
                  {relStrengthEst && (
                    <div className="px-2 py-1 rounded-lg bg-sky-500/15 border border-sky-400/40 text-right shrink-0">
                      <div className="text-[11px] font-black text-sky-200">
                        {relStrengthEst.label}
                      </div>
                      {relStrengthEst.tierLabel && (
                        <div className="text-[9px] font-bold text-slate-300">
                          {relStrengthEst.tierLabel}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {savedLiftRmKg > 0 && (
                  <div className="text-[10.5px] font-bold text-slate-300 border-t border-slate-800 pt-1.5 flex items-center justify-between gap-2 flex-wrap">
                    <span>
                      Récord guardado: {kgToDisplay(savedLiftRmKg, weightUnit)} {weightUnit}
                    </span>
                    {diffFromSavedKg !== null && (
                      <span
                        className={
                          diffFromSavedKg > 0.2
                            ? 'text-emerald-300 font-black'
                            : 'text-slate-400'
                        }
                      >
                        {diffFromSavedKg > 0.2
                          ? `+${kgToDisplay(diffFromSavedKg, weightUnit)} ${weightUnit} sobre tu récord`
                          : 'Dentro de tu marca actual'}
                      </span>
                    )}
                  </div>
                )}

                {epleyRmKg > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setRmInput(String(epleyDisplay));
                      setMode('percent');
                    }}
                    className="min-h-[34px] w-full rounded-lg bg-sky-500/20 border border-sky-400/50 text-[11px] font-black text-sky-100 hover:bg-sky-500/30 transition-colors"
                  >
                    Calcular % con este 1RM ({epleyDisplay} {weightUnit}) →
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <label className="flex flex-col gap-1 flex-1 min-w-[140px]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Tu 1RM base ({weightUnit})
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.5"
                    value={rmInput}
                    onChange={(e) => setRmInput(e.target.value)}
                    className="min-h-[40px] px-3 rounded-xl bg-[#05080F] border border-[#1E293B] text-sm font-black text-white tabular-nums focus:outline-none focus:border-sky-400"
                  />
                </label>

                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Redondeo
                  </span>
                  <div className="flex items-center gap-1">
                    {([2.5, 1.25] as const).map((step) => (
                      <button
                        key={step}
                        type="button"
                        onClick={() => setRoundStepKg(step)}
                        className={`min-h-[40px] px-2.5 rounded-xl border text-[11px] font-black tabular-nums ${
                          roundStepKg === step
                            ? 'bg-sky-500 text-slate-950 border-sky-400'
                            : 'bg-[#070A12] border-[#1E293B] text-slate-300'
                        }`}
                      >
                        {step} kg
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {savedLiftRmKg > 0 && (
                <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-400 px-0.5 tabular-nums">
                  <span>
                    Guardado en {activeLift.label}:{' '}
                    <strong className="text-sky-200">
                      {kgToDisplay(savedLiftRmKg, weightUnit)} {weightUnit}
                    </strong>
                    {relStrengthBase ? ` · ${relStrengthBase.label}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setRmInput(String(kgToDisplay(savedLiftRmKg, weightUnit)))
                    }
                    className="text-sky-300 font-bold hover:underline"
                  >
                    Usar récord
                  </button>
                </div>
              )}

              {/* Interactive custom % highlight */}
              <div className="rounded-xl bg-[#070B14] border border-sky-400/35 p-3 flex flex-col gap-2 tabular-nums">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-sky-300">
                      Porcentaje rápido: {customPct}%
                    </span>
                    <div className="text-xl font-black text-white leading-tight">
                      {baseRmKg > 0 ? `${customPctDisplay} ${weightUnit}` : '—'}
                    </div>
                  </div>
                  {customPctWeightKg > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPlateCalc(
                          customPctWeightKg,
                          `${activeLift.label} · ${customPct}% RM`
                        )
                      }
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#A855F7]/20 border border-[#A855F7]/55 text-[11px] font-black text-[#E9D5FF] inline-flex items-center gap-1 hover:bg-[#A855F7]/30"
                    >
                      <Disc className="w-3.5 h-3.5" />
                      <span>Discos</span>
                    </button>
                  )}
                </div>
                <input
                  type="range"
                  min={40}
                  max={105}
                  step={5}
                  value={customPct}
                  onChange={(e) => setCustomPct(Number(e.target.value))}
                  aria-label="Seleccionar porcentaje del 1RM"
                  className="w-full accent-sky-400"
                />
              </div>

              {/* Percentage table */}
              <div className="rounded-xl bg-[#060911] border border-[#1E2534] overflow-hidden divide-y divide-[#151C2A] tabular-nums">
                {ONE_RM_PERCENT_PRESETS.map((row) => {
                  const rowKg = roundToStep((baseRmKg * row.pct) / 100, roundStepKg);
                  const rowDisplay = kgToDisplay(rowKg, weightUnit);
                  const isActiveRow = customPct === row.pct;
                  return (
                    <div
                      key={row.pct}
                      className={`px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs ${
                        isActiveRow ? 'bg-sky-500/12' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setCustomPct(row.pct)}
                        className="flex items-center gap-2 min-w-0 text-left flex-1"
                      >
                        <span className="w-10 font-black text-sky-300 shrink-0">
                          {row.pct}%
                        </span>
                        <span className="font-black text-white shrink-0">
                          {baseRmKg > 0 ? `${rowDisplay} ${weightUnit}` : '—'}
                        </span>
                        <span className="text-[10px] text-slate-400 truncate">
                          {row.repRange} · {row.goal}
                        </span>
                      </button>
                      {rowKg > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPlateCalc(
                              rowKg,
                              `${activeLift.label} · ${row.pct}% RM`
                            )
                          }
                          aria-label={`Ver discos para ${rowDisplay} ${weightUnit}`}
                          className="min-h-[26px] px-2 rounded-md bg-[#A855F7]/15 border border-[#A855F7]/40 text-[10px] font-black text-[#E9D5FF] shrink-0"
                        >
                          Discos
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
