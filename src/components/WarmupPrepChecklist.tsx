import { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Flame } from 'lucide-react';
import type { ExerciseMuscle } from '../types/animefit';
import { buildWarmupChecklistForMuscles } from '../utils/trainingTools';

interface WarmupPrepChecklistProps {
  sessionKey: string;
  muscles: ExerciseMuscle[];
  onOpenGuided?: () => void;
}

export function WarmupPrepChecklist({
  sessionKey,
  muscles,
  onOpenGuided,
}: WarmupPrepChecklistProps) {
  const [open, setOpen] = useState(false);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});

  const steps = useMemo(
    () => buildWarmupChecklistForMuscles(muscles),
    [muscles]
  );

  const doneCount = steps.filter((s) => checkedMap[`${sessionKey}_${s.id}`]).length;
  const allDone = steps.length > 0 && doneCount === steps.length;

  return (
    <div
      className={`rounded-xl border transition-colors overflow-hidden ${
        allDone
          ? 'bg-[#08130D] border-[#22C55E]/50'
          : 'bg-[#0A0B0F] border-[#1B1E26]'
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Flame
            className={`w-3.5 h-3.5 shrink-0 ${
              allDone ? 'text-[#4ADE80]' : 'text-[#F59E0B]'
            }`}
          />
          <span className="text-[11px] font-extrabold text-[#F1F5F9] truncate">
            {allDone
              ? 'Preparación lista para tirar'
              : 'Checklist rápido: movilidad y activación (3–5 min)'}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`text-[10px] font-black tabular-nums px-1.5 py-0.5 rounded-md ${
              allDone
                ? 'bg-[#22C55E]/20 text-[#4ADE80]'
                : 'bg-[#101218] text-[#94A3B8]'
            }`}
          >
            {doneCount}/{steps.length}
          </span>
          {open ? (
            <ChevronUp className="w-3.5 h-3.5 text-[#94A3B8]" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" />
          )}
        </div>
      </button>

      {open && (
        <div className="px-3 pb-3 pt-1 flex flex-col gap-1.5 border-t border-[#1B1E26]/70">
          {onOpenGuided && (
            <button
              type="button"
              onClick={onOpenGuided}
              className="af-crimson-btn min-h-[36px] w-full rounded-lg text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 mb-0.5"
            >
              <Flame className="w-3.5 h-3.5" />
              Iniciar secuencia guiada (3–5 min)
            </button>
          )}
          {steps.map((step) => {
            const key = `${sessionKey}_${step.id}`;
            const checked = Boolean(checkedMap[key]);
            return (
              <button
                key={step.id}
                type="button"
                onClick={() =>
                  setCheckedMap((prev) => ({ ...prev, [key]: !prev[key] }))
                }
                className={`w-full text-left rounded-lg border px-2.5 py-2 flex items-center gap-2 transition-colors ${
                  checked
                    ? 'bg-[#22C55E]/10 border-[#22C55E]/40 text-[#86EFAC]'
                    : 'bg-[#07080B] border-[#1B1E26] text-[#CBD5E1] hover:border-[#F59E0B]/40'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                    checked
                      ? 'bg-[#22C55E] border-[#22C55E] text-[#030406]'
                      : 'border-[#334155]'
                  }`}
                >
                  {checked && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
                <span
                  className={`text-[11px] font-semibold flex-1 leading-snug ${
                    checked ? 'line-through opacity-80' : ''
                  }`}
                >
                  {step.label}
                </span>
                <span className="text-[10px] font-black text-[#FACC15] tabular-nums shrink-0">
                  {step.duration}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
