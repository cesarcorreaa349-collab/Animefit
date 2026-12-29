import { useEffect, useMemo, useState } from 'react';
import { Check, Flame } from 'lucide-react';
import { Modal } from './Modal';
import {
  BAR_WEIGHT_PRESETS_KG,
  calculatePlatesPerSide,
} from '../utils/plateCalculator';
import {
  displayToKg,
  kgToDisplay,
  type WeightUnit,
} from '../utils/trainingTools';

interface WarmupGeneratorModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  initialTargetKg: number;
  isBarbell: boolean;
  weightUnit: WeightUnit;
}

interface GeneratedWarmupStep {
  step: number;
  pct: number;
  weightKg: number;
  repsLabel: string;
  note: string;
}

function roundToStep(val: number, step: number): number {
  if (step <= 0) return val;
  return Math.round(val / step) * step;
}

export function WarmupGeneratorModal({
  open,
  onClose,
  title,
  initialTargetKg,
  isBarbell,
  weightUnit,
}: WarmupGeneratorModalProps) {
  const [targetInput, setTargetInput] = useState('');
  const [stepCount, setStepCount] = useState<3 | 4>(3);
  const [barKg, setBarKg] = useState<number>(20);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!open) return;
    const baseKg = initialTargetKg > 0 ? initialTargetKg : 60;
    setTargetInput(String(kgToDisplay(baseKg, weightUnit)));
    setBarKg(isBarbell ? 20 : 0);
    setCheckedSteps({});
  }, [open, initialTargetKg, isBarbell, weightUnit]);

  const targetKg = useMemo(() => {
    const parsed = Number(targetInput.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) return 0;
    return displayToKg(parsed, weightUnit);
  }, [targetInput, weightUnit]);

  const steps = useMemo<GeneratedWarmupStep[]>(() => {
    if (targetKg <= 0) return [];
    const roundInc = targetKg >= 50 ? 5 : targetKg >= 20 ? 2.5 : 1;
    const minKg = isBarbell && barKg > 0 ? barKg : roundInc;

    const templates: Array<{ pct: number; repsLabel: string; note: string }> =
      stepCount === 3
        ? [
            { pct: 45, repsLabel: '8–10 reps', note: 'Movilidad y flujo sanguíneo' },
            { pct: 68, repsLabel: '4–5 reps', note: 'Velocidad y técnica firme' },
            { pct: 85, repsLabel: '2 reps', note: 'Activación nerviosa (sin fatiga)' },
          ]
        : [
            { pct: 35, repsLabel: '10 reps', note: 'Articulaciones y patrón limpio' },
            { pct: 55, repsLabel: '6 reps', note: 'Sube velocidad concéntrica' },
            { pct: 72, repsLabel: '3–4 reps', note: 'Bracing y postura de trabajo' },
            { pct: 88, repsLabel: '1–2 reps', note: 'Potenciación previa al peso real' },
          ];

    const built: GeneratedWarmupStep[] = [];
    let prevWeight = 0;
    for (let i = 0; i < templates.length; i++) {
      const t = templates[i];
      let w =
        i === 0 && isBarbell && barKg > 0 && targetKg >= barKg * 1.8
          ? barKg
          : roundToStep((targetKg * t.pct) / 100, roundInc);
      w = Math.max(minKg, w);
      if (w >= targetKg) {
        w = Math.max(minKg, targetKg - roundInc);
      }
      if (w <= prevWeight && prevWeight + roundInc < targetKg) {
        w = prevWeight + roundInc;
      }
      if (w >= targetKg || w <= 0) continue;
      if (w === prevWeight && i > 0) continue;
      prevWeight = w;
      built.push({
        step: built.length + 1,
        pct: Math.round((w / targetKg) * 100),
        weightKg: Math.round(w * 10) / 10,
        repsLabel: t.repsLabel,
        note: t.note,
      });
    }
    return built;
  }, [targetKg, stepCount, isBarbell, barKg]);

  return (
    <Modal open={open} title={`Calentamiento · ${title}`} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2.5">
          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Peso objetivo ({weightUnit})
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="0.5"
              min="1"
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              className="h-9 px-2.5 rounded-lg bg-[#05070C] border border-[#242B3D] text-sm font-black text-white tabular-nums outline-none focus:border-amber-400"
            />
          </label>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Series de aprox.
            </span>
            <div className="grid grid-cols-2 gap-1 h-9">
              {([3, 4] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => {
                    setStepCount(cnt);
                    setCheckedSteps({});
                  }}
                  className={`rounded-lg border text-xs font-black transition-colors ${
                    stepCount === cnt
                      ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                      : 'bg-[#080B12] border-[#1E2536] text-slate-400'
                  }`}
                >
                  {cnt} series
                </button>
              ))}
            </div>
          </div>
        </div>

        {isBarbell && (
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Peso de la barra:
            </span>
            <div className="flex gap-1">
              {BAR_WEIGHT_PRESETS_KG.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setBarKg(preset)}
                  className={`px-2 py-1 rounded-md border text-[10px] font-black tabular-nums ${
                    barKg === preset
                      ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                      : 'bg-[#080B12] border-[#1E2536] text-slate-400'
                  }`}
                >
                  {preset === 0 ? 'Sin barra' : `${preset} kg`}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          {steps.length === 0 ? (
            <div className="rounded-xl bg-[#070910] border border-[#1B2230] px-3 py-4 text-center text-xs text-slate-400">
              Ingresa tu peso efectivo para generar las series de aproximación.
            </div>
          ) : (
            steps.map((s) => {
              const checked = Boolean(checkedSteps[s.step]);
              const plateInfo =
                isBarbell && barKg >= 0
                  ? calculatePlatesPerSide(s.weightKg, barKg)
                  : null;
              return (
                <div
                  key={s.step}
                  className={`rounded-xl border px-3 py-2 flex items-start justify-between gap-2 transition-colors ${
                    checked
                      ? 'bg-amber-950/35 border-amber-400/50'
                      : 'bg-[#070910] border-[#1E2536]'
                  }`}
                >
                  <div className="min-w-0 flex flex-col gap-1">
                    <div className="flex items-center gap-2 flex-wrap tabular-nums">
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 text-[10px] font-black">
                        S{s.step} · {s.pct}%
                      </span>
                      <span className="text-sm font-black text-white">
                        {kgToDisplay(s.weightKg, weightUnit)} {weightUnit}
                      </span>
                      <span className="text-xs font-bold text-slate-300">
                        × {s.repsLabel}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-400">{s.note}</p>
                    {plateInfo && (
                      <div className="flex items-center flex-wrap gap-1 pt-0.5">
                        {plateInfo.barOnly || plateInfo.plates.length === 0 ? (
                          <span className="text-[9.5px] font-bold text-sky-300">
                            Solo barra ({barKg} kg)
                          </span>
                        ) : (
                          <>
                            <span className="text-[9.5px] font-bold text-slate-500">
                              Por lado:
                            </span>
                            {plateInfo.plates.map((p) => (
                              <span
                                key={p.weightKg}
                                className="px-1.5 py-0.5 rounded text-[9.5px] font-black text-[#050608] tabular-nums"
                                style={{ backgroundColor: p.color }}
                              >
                                {p.count > 1 ? `${p.count}×` : ''}
                                {p.weightKg}
                              </span>
                            ))}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={`Marcar serie ${s.step}`}
                    onClick={() =>
                      setCheckedSteps((prev) => ({ ...prev, [s.step]: !prev[s.step] }))
                    }
                    className={`min-h-[30px] min-w-[30px] rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                      checked
                        ? 'bg-amber-400 border-amber-300 text-[#050608]'
                        : 'bg-[#10141F] border-[#262F44] text-slate-400'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="rounded-lg bg-amber-500/10 border border-amber-400/25 px-2.5 py-1.5 flex items-center gap-2 text-[10.5px] text-amber-100/90">
          <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>
            Descansa 45–90 s entre aproximaciones. No cuentan como series efectivas ni alteran tus récords.
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-h-[42px] w-full rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-black text-[#F1F5F9]"
        >
          Listo
        </button>
      </div>
    </Modal>
  );
}
