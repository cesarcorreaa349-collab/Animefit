import { useEffect, useMemo, useState } from 'react';
import {
  BAR_WEIGHT_PRESETS_KG,
  calculatePlatesPerSide,
  type PlateSideItem,
} from '../utils/plateCalculator';
import { Modal } from './Modal';

export interface PlateCalculatorModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  initialTotalKg: number;
  initialBarKg?: number;
  onApplyWeightKg?: (weightKg: number) => void;
  applyLabel?: string;
}

function getPlateHeightPx(weightKg: number): number {
  if (weightKg >= 25) return 76;
  if (weightKg >= 20) return 72;
  if (weightKg >= 15) return 60;
  if (weightKg >= 10) return 50;
  if (weightKg >= 5) return 40;
  if (weightKg >= 2.5) return 32;
  return 26;
}

function getPlateWidthPx(weightKg: number): number {
  if (weightKg >= 25) return 15;
  if (weightKg >= 20) return 13;
  if (weightKg >= 15) return 12;
  if (weightKg >= 10) return 11;
  if (weightKg >= 5) return 9;
  if (weightKg >= 2.5) return 8;
  return 7;
}

function expandPlates(items: PlateSideItem[]): Array<{ weightKg: number; color: string }> {
  const list: Array<{ weightKg: number; color: string }> = [];
  for (const item of items) {
    for (let i = 0; i < item.count; i += 1) {
      list.push({ weightKg: item.weightKg, color: item.color });
    }
  }
  return list.slice(0, 10);
}

export function PlateCalculatorModal({
  open,
  onClose,
  title = 'Calculadora de Discos',
  initialTotalKg,
  initialBarKg = 20,
  onApplyWeightKg,
  applyLabel,
}: PlateCalculatorModalProps) {
  const [barKg, setBarKg] = useState<number>(initialBarKg);
  const [targetStr, setTargetStr] = useState<string>(
    String(Math.max(0, Math.round(initialTotalKg * 100) / 100))
  );

  useEffect(() => {
    if (!open) return;
    setBarKg(initialBarKg);
    setTargetStr(String(Math.max(0, Math.round(initialTotalKg * 100) / 100)));
  }, [open, initialTotalKg, initialBarKg]);

  const parsedTargetKg = Math.max(0, Number(targetStr) || 0);
  const calc = useMemo(
    () => calculatePlatesPerSide(parsedTargetKg, barKg),
    [parsedTargetKg, barKg]
  );
  const flatPlates = useMemo(() => expandPlates(calc.plates), [calc.plates]);

  const nudge = (delta: number) => {
    const next = Math.max(0, Math.round((parsedTargetKg + delta) * 100) / 100);
    setTargetStr(String(next));
  };

  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      {/* Input + quick nudges */}
      <div className="rounded-xl bg-[#0D111A] border border-[#1E2534] p-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="plate-calc-target-input"
            className="text-[11px] font-black uppercase tracking-wider text-slate-300"
          >
            Peso objetivo (kg)
          </label>
          <input
            id="plate-calc-target-input"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.5"
            value={targetStr}
            onChange={(e) => setTargetStr(e.target.value)}
            className="w-24 min-h-[38px] px-2.5 rounded-lg bg-[#05070B] border border-[#A855F7]/50 text-right text-sm font-black text-white tabular-nums focus:outline-none focus:border-[#C084FC]"
          />
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {[-5, -2.5, 2.5, 5].map((delta) => (
            <button
              key={delta}
              type="button"
              onClick={() => nudge(delta)}
              className={`min-h-[32px] rounded-lg border text-xs font-black tabular-nums transition-colors ${
                delta > 0
                  ? 'bg-[#A855F7]/15 border-[#A855F7]/45 text-[#E9D5FF] hover:border-[#C084FC]'
                  : 'bg-[#10141F] border-[#1E2534] text-slate-200 hover:border-slate-500'
              }`}
            >
              {delta > 0 ? `+${delta}` : delta} kg
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#1B2230]">
          <span className="text-[11px] font-bold text-slate-400">Peso de barra</span>
          <div className="flex items-center gap-1">
            {BAR_WEIGHT_PRESETS_KG.map((bw) => (
              <button
                key={bw}
                type="button"
                onClick={() => setBarKg(bw)}
                className={`min-h-[28px] px-2.5 rounded-lg border text-[11px] font-black tabular-nums transition-colors ${
                  barKg === bw
                    ? 'bg-[#A855F7] text-slate-950 border-[#A855F7]'
                    : 'bg-[#070A10] border-[#1E2534] text-slate-300 hover:border-slate-500'
                }`}
              >
                {bw === 0 ? 'Sin barra' : `${bw} kg`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Visual symmetrical barbell sleeve diagram */}
      <div className="rounded-xl bg-[radial-gradient(circle_at_50%_50%,rgba(168,85,247,0.12),rgba(7,9,14,0.96)_72%)] border border-[#1E2534] px-3 py-4 flex flex-col items-center gap-3">
        <div className="w-full h-[88px] flex items-center justify-center overflow-hidden">
          <div className="flex items-center justify-center min-w-0">
            {/* Left sleeve end */}
            <div className="w-3 h-2.5 rounded-l bg-slate-500 shrink-0" />
            {/* Left plates (reversed so heaviest touches collar) */}
            <div className="flex items-center gap-[2px] justify-end">
              {[...flatPlates].reverse().map((p, idx) => (
                <div
                  key={`l-${idx}`}
                  title={`${p.weightKg} kg`}
                  className="rounded-[3px] border border-black/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] shrink-0"
                  style={{
                    width: getPlateWidthPx(p.weightKg),
                    height: getPlateHeightPx(p.weightKg),
                    backgroundColor: p.color,
                  }}
                />
              ))}
            </div>
            {/* Left collar */}
            <div className="w-2 h-6 rounded-sm bg-slate-300 border border-slate-600 mx-[1px] shrink-0" />
            {/* Bar center shaft */}
            <div className="h-3 w-16 sm:w-24 bg-gradient-to-b from-slate-200 via-slate-400 to-slate-600 border-y border-slate-700 flex items-center justify-center shrink-0">
              <span className="text-[8px] font-black text-slate-950 tracking-tighter tabular-nums leading-none">
                {barKg > 0 ? `${barKg}kg` : '0kg'}
              </span>
            </div>
            {/* Right collar */}
            <div className="w-2 h-6 rounded-sm bg-slate-300 border border-slate-600 mx-[1px] shrink-0" />
            {/* Right plates */}
            <div className="flex items-center gap-[2px]">
              {flatPlates.map((p, idx) => (
                <div
                  key={`r-${idx}`}
                  title={`${p.weightKg} kg`}
                  className="rounded-[3px] border border-black/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] shrink-0"
                  style={{
                    width: getPlateWidthPx(p.weightKg),
                    height: getPlateHeightPx(p.weightKg),
                    backgroundColor: p.color,
                  }}
                />
              ))}
            </div>
            {/* Right sleeve end */}
            <div className="w-3 h-2.5 rounded-r bg-slate-500 shrink-0" />
          </div>
        </div>

        <div className="w-full flex items-center justify-between text-[11px] font-bold tabular-nums px-1">
          <span className="text-slate-300">
            Por lado: <strong className="text-white">{calc.loadedPerSideKg} kg</strong>
          </span>
          <span className="text-[#D8B4FE]">
            Total cargado: <strong className="text-white">{calc.loadedTotalKg} kg</strong>
          </span>
        </div>
      </div>

      {/* Breakdown chips */}
      <div className="rounded-xl bg-[#0D111A] border border-[#1E2534] p-3 flex flex-col gap-2">
        <div className="text-[11px] font-black uppercase tracking-wider text-slate-300">
          Qué cargar en cada lado
        </div>
        {calc.plates.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 tabular-nums">
            {calc.plates.map((pl) => (
              <div
                key={pl.weightKg}
                className="px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 text-xs font-black text-white"
                style={{
                  borderColor: `${pl.color}99`,
                  backgroundColor: `${pl.color}22`,
                }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/30"
                  style={{ backgroundColor: pl.color }}
                />
                <span>
                  {pl.count} × {pl.weightKg} kg
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            {calc.barOnly
              ? `Solo barra (${barKg} kg) — no necesitas agregar discos.`
              : 'Ingresa un peso mayor al peso de la barra para calcular los discos.'}
          </p>
        )}

        {calc.remainderPerSideKg > 0 && (
          <p className="text-[11px] font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
            Resto sin cubrir por lado: {calc.remainderPerSideKg} kg (disco estándar mínimo 1.25 kg).
            Total real más cercano: {calc.loadedTotalKg} kg.
          </p>
        )}
      </div>

      {onApplyWeightKg && calc.loadedTotalKg > 0 && (
        <button
          type="button"
          onClick={() => {
            onApplyWeightKg(calc.loadedTotalKg);
            onClose();
          }}
          className="af-lightning-gold-btn min-h-[42px] w-full rounded-xl text-xs font-black uppercase tracking-wide"
        >
          {applyLabel || `Aplicar ${calc.loadedTotalKg} kg a esta serie`}
        </button>
      )}
    </Modal>
  );
}
