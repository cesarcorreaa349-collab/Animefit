import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Modal } from './Modal';
import { displayToKg, kgToDisplay, type WeightUnit } from '../utils/trainingTools';
import { triggerHapticTap } from '../utils/haptics';

interface OneRmPercentModalProps {
  open: boolean;
  exerciseName: string;
  initialOneRmKg: number;
  weightUnit: WeightUnit;
  onClose: () => void;
  onApplyWeightKg?: (weightKg: number) => void;
}

const PERCENT_ROWS = [
  { pct: 60, repsHint: '12–15+ reps · Técnica / volumen' },
  { pct: 70, repsHint: '10–12 reps · Hipertrofia' },
  { pct: 75, repsHint: '8–10 reps · Hipertrofia' },
  { pct: 80, repsHint: '6–8 reps · Fuerza / hipertrofia' },
  { pct: 85, repsHint: '4–6 reps · Fuerza' },
  { pct: 90, repsHint: '3–4 reps · Fuerza alta' },
  { pct: 95, repsHint: '1–2 reps · Pico / aproximación' },
  { pct: 100, repsHint: '1RM estimado' },
];

export function OneRmPercentModal({
  open,
  exerciseName,
  initialOneRmKg,
  weightUnit,
  onClose,
  onApplyWeightKg,
}: OneRmPercentModalProps) {
  const [oneRmDisplay, setOneRmDisplay] = useState<string>('');

  useEffect(() => {
    if (!open) return;
    const baseKg = initialOneRmKg > 0 ? initialOneRmKg : 60;
    const disp = kgToDisplay(baseKg, weightUnit);
    setOneRmDisplay(String(Math.round(disp * 2) / 2));
  }, [open, initialOneRmKg, weightUnit]);

  const parsedDisplay = Number(oneRmDisplay);
  const validDisplay =
    Number.isFinite(parsedDisplay) && parsedDisplay > 0 ? parsedDisplay : 0;
  const oneRmKg = displayToKg(validDisplay, weightUnit);

  const nudgeOneRm = (deltaDisplay: number) => {
    triggerHapticTap();
    const cur = Number.isFinite(parsedDisplay) && parsedDisplay > 0 ? parsedDisplay : 60;
    const next = Math.max(5, Math.round((cur + deltaDisplay) * 2) / 2);
    setOneRmDisplay(String(next));
  };

  return (
    <Modal
      open={open}
      title={`Porcentajes 1RM · ${exerciseName}`}
      onClose={onClose}
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col gap-3">
        <div className="rounded-xl af-subsurface p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold af-muted-text">1RM estimado base ({weightUnit})</span>
            {initialOneRmKg > 0 && (
              <span className="text-[11px] af-muted-text tabular-nums">
                Historial: {Math.round(kgToDisplay(initialOneRmKg, weightUnit) * 2) / 2} {weightUnit}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => nudgeOneRm(weightUnit === 'lb' ? -5 : -2.5)}
              aria-label="Restar 1RM base"
              className="min-h-[40px] min-w-[40px] rounded-lg af-control-surface flex items-center justify-center shrink-0"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="number"
              inputMode="decimal"
              min="1"
              step="0.5"
              value={oneRmDisplay}
              onChange={(e) => setOneRmDisplay(e.target.value)}
              aria-label={`1RM base en ${weightUnit}`}
              className="flex-1 min-h-[40px] rounded-lg af-input-surface px-3 text-center text-base font-extrabold tabular-nums focus:outline-none"
            />
            <button
              type="button"
              onClick={() => nudgeOneRm(weightUnit === 'lb' ? 5 : 2.5)}
              aria-label="Sumar 1RM base"
              className="min-h-[40px] min-w-[40px] rounded-lg af-control-surface flex items-center justify-center shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-col divide-y af-divider rounded-xl af-subsurface overflow-hidden">
          {PERCENT_ROWS.map((row) => {
            const rawKg = (oneRmKg * row.pct) / 100;
            const roundedKg = Math.round(rawKg * 2) / 2;
            const shownVal =
              validDisplay > 0
                ? Math.round(kgToDisplay(roundedKg, weightUnit) * 2) / 2
                : 0;

            return (
              <div
                key={row.pct}
                className="px-3 py-2 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-black text-amber-400 tabular-nums w-10">
                      {row.pct}%
                    </span>
                    <span className="font-extrabold af-primary-text tabular-nums">
                      {shownVal > 0 ? `${shownVal} ${weightUnit}` : '—'}
                    </span>
                  </div>
                  <div className="text-[10.5px] af-muted-text truncate">
                    {row.repsHint}
                  </div>
                </div>
                {onApplyWeightKg && shownVal > 0 && row.pct < 100 && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHapticTap();
                      onApplyWeightKg(roundedKg);
                      onClose();
                    }}
                    className="min-h-[34px] px-3 rounded-lg af-control-surface text-[11px] font-bold shrink-0 whitespace-nowrap"
                  >
                    Usar
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <p className="text-[10.5px] af-muted-text leading-snug">
          Al tocar &ldquo;Usar&rdquo; se rellenan únicamente las series pendientes (sin marcar como completadas).
        </p>
      </div>
    </Modal>
  );
}
