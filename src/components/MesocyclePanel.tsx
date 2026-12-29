import { useMemo, useState } from 'react';
import { CalendarRange, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import {
  computeMuscleFatigueMap,
  createDefaultMesocycle,
  getMesocycleProgress,
  loadMesocycleState,
  type MesocycleFocus,
  type MesocycleState,
  saveMesocycleState,
  TRACKED_MUSCLES,
} from '../utils/trainingTools';

interface MesocyclePanelProps {
  user: UserProfile;
  onMesocycleChange?: () => void;
}

const FOCUS_LABELS: Record<MesocycleFocus, string> = {
  hipertrofia: 'Hipertrofia',
  fuerza: 'Fuerza',
  definicion: 'Definición',
};

export function MesocyclePanel({ user, onMesocycleChange }: MesocyclePanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [meso, setMeso] = useState<MesocycleState | null>(() =>
    loadMesocycleState(user.username)
  );
  const [draftFocus, setDraftFocus] = useState<MesocycleFocus>('hipertrofia');
  const [draftWeeks, setDraftWeeks] = useState<4 | 5 | 6>(4);
  const [draftDeloadWeek, setDraftDeloadWeek] = useState<number | null>(4);

  const fatigueMap = useMemo(() => computeMuscleFatigueMap(user), [user]);
  const progress = useMemo(() => getMesocycleProgress(meso), [meso]);

  const startBlock = () => {
    const validDeload =
      draftDeloadWeek !== null && draftDeloadWeek >= 1 && draftDeloadWeek <= draftWeeks
        ? draftDeloadWeek
        : null;
    const next = createDefaultMesocycle(draftFocus, draftWeeks, validDeload);
    setMeso(next);
    saveMesocycleState(user.username, next);
    onMesocycleChange?.();
  };

  const updateActiveDeloadWeek = (weekNum: number | null) => {
    if (!meso) return;
    const next: MesocycleState = { ...meso, deloadWeek: weekNum };
    setMeso(next);
    saveMesocycleState(user.username, next);
    onMesocycleChange?.();
  };

  const resetBlock = () => {
    setMeso(null);
    saveMesocycleState(user.username, null);
    onMesocycleChange?.();
  };

  const isDeloadActive = Boolean(progress?.isDeloadWeek);

  return (
    <section
      className={`rounded-2xl border p-3.5 flex flex-col gap-2.5 ${
        isDeloadActive
          ? 'bg-[#0B161B] border-cyan-400/50'
          : 'bg-[#0B0E15] border-[#1E2534]'
      }`}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-2 text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          <CalendarRange
            className={`w-4 h-4 shrink-0 ${
              isDeloadActive ? 'text-cyan-300' : 'text-[#FACC15]'
            }`}
          />
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-black uppercase tracking-wide text-[#F8FAFC] truncate flex items-center gap-1.5">
              <span>
                {meso
                  ? `${meso.name} · Sem. ${progress?.currentWeek}/${meso.durationWeeks}`
                  : 'Mesociclo / Bloque (4–6 sem.)'}
              </span>
              {isDeloadActive && (
                <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/50 text-[9px] font-black text-cyan-200 shrink-0">
                  🛌 Descarga
                </span>
              )}
            </h3>
            <p className="text-[10.5px] text-[#8A92A2] truncate">
              {meso
                ? isDeloadActive
                  ? 'Semana de descarga activa: metas -40% series y RIR 3–4'
                  : `Enfoque ${FOCUS_LABELS[meso.focus]} · ${progress?.pct ?? 0}% completado${
                      meso.deloadWeek ? ` · Descarga sem. ${meso.deloadWeek}` : ''
                    }`
                : 'Define un bloque y programa tu semana de descarga automática'}
            </p>
          </div>
        </div>
        <span className="w-7 h-7 rounded-lg bg-[#10131C] border border-[#1E2534] flex items-center justify-center text-[#94A3B8] shrink-0">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {expanded && (
        <div className="flex flex-col gap-3 pt-2 border-t border-[#1E2534]">
          {!meso ? (
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-3 gap-1.5">
                {(['hipertrofia', 'fuerza', 'definicion'] as MesocycleFocus[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setDraftFocus(f)}
                    className={`min-h-[34px] rounded-lg border text-[11px] font-bold transition-colors ${
                      draftFocus === f
                        ? 'bg-[#E62129]/18 border-[#E62129] text-[#FCA5A5]'
                        : 'bg-[#07080B] border-[#1B1E26] text-[#94A3B8]'
                    }`}
                  >
                    {FOCUS_LABELS[f]}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#94A3B8]">Duración:</span>
                <div className="flex items-center gap-1.5">
                  {([4, 5, 6] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => {
                        setDraftWeeks(w);
                        if (draftDeloadWeek !== null) setDraftDeloadWeek(w);
                      }}
                      className={`min-h-[32px] px-3 rounded-lg border text-[11px] font-black tabular-nums ${
                        draftWeeks === w
                          ? 'bg-[#FACC15]/15 border-[#FACC15] text-[#FACC15]'
                          : 'bg-[#07080B] border-[#1B1E26] text-[#94A3B8]'
                      }`}
                    >
                      {w} sem
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-cyan-200">
                  Semana descarga:
                </span>
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setDraftDeloadWeek(null)}
                    className={`min-h-[28px] px-2 rounded-lg border text-[10px] font-black ${
                      draftDeloadWeek === null
                        ? 'bg-slate-600/35 border-slate-400 text-white'
                        : 'bg-[#07080B] border-[#1B1E26] text-[#94A3B8]'
                    }`}
                  >
                    Off
                  </button>
                  {Array.from({ length: draftWeeks }, (_, i) => i + 1).map((wNum) => (
                    <button
                      key={wNum}
                      type="button"
                      onClick={() => setDraftDeloadWeek(wNum)}
                      className={`min-h-[28px] px-2 rounded-lg border text-[10px] font-black tabular-nums ${
                        draftDeloadWeek === wNum
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                          : 'bg-[#07080B] border-[#1B1E26] text-[#94A3B8]'
                      }`}
                    >
                      S{wNum}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={startBlock}
                className="af-crimson-btn min-h-[40px] rounded-xl text-xs font-black text-white"
              >
                Iniciar bloque de {draftWeeks} semanas
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <div className="af-progress-bar h-2 flex-1">
                  <div
                    className="af-progress-fill"
                    style={{
                      width: `${progress?.pct ?? 0}%`,
                      color: isDeloadActive ? '#22D3EE' : '#FACC15',
                      background: isDeloadActive
                        ? 'linear-gradient(90deg,#0891B2,#22D3EE)'
                        : 'linear-gradient(90deg,#E62129,#F97316,#FACC15)',
                    }}
                  />
                </div>
                <span className="text-[10.5px] font-black text-[#FACC15] tabular-nums shrink-0">
                  Sem. {progress?.currentWeek}/{meso.durationWeeks}
                </span>
              </div>

              {/* Deload week quick planner */}
              <div className="rounded-xl bg-[#070B10] border border-cyan-500/25 px-2.5 py-2 flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10.5px] font-bold text-cyan-200">
                  🛌 Descarga (-40% series):
                </span>
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => updateActiveDeloadWeek(null)}
                    className={`min-h-[24px] px-2 rounded-md border text-[10px] font-black ${
                      !meso.deloadWeek
                        ? 'bg-slate-600/35 border-slate-400 text-white'
                        : 'bg-[#0A0E16] border-[#1B1E26] text-slate-400'
                    }`}
                  >
                    Off
                  </button>
                  {Array.from({ length: meso.durationWeeks }, (_, i) => i + 1).map((wNum) => (
                    <button
                      key={wNum}
                      type="button"
                      onClick={() => updateActiveDeloadWeek(wNum)}
                      className={`min-h-[24px] px-2 rounded-md border text-[10px] font-black tabular-nums ${
                        meso.deloadWeek === wNum
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                          : 'bg-[#0A0E16] border-[#1B1E26] text-slate-400'
                      }`}
                    >
                      S{wNum}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {TRACKED_MUSCLES.map((m) => {
                  const baseTarget = meso.weeklyTargetSets[m] ?? 8;
                  const target = isDeloadActive
                    ? Math.max(2, Math.round(baseTarget * 0.6))
                    : baseTarget;
                  const done = fatigueMap[m].sets7d;
                  const pct = Math.min(100, Math.round((done / Math.max(1, target)) * 100));
                  return (
                    <div
                      key={m}
                      className="rounded-lg bg-[#07080B] border border-[#1B1E26] px-2.5 py-1.5 flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span className="font-bold text-[#CBD5E1]">{m}</span>
                        <span
                          className={`font-black tabular-nums ${
                            done >= target
                              ? 'text-[#4ADE80]'
                              : isDeloadActive
                              ? 'text-cyan-200'
                              : 'text-[#FDE68A]'
                          }`}
                        >
                          {done}/{target}
                          {isDeloadActive && (
                            <span className="ml-1 text-[9px] text-slate-500">
                              ({baseTarget})
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#131722] overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            done >= target
                              ? 'bg-[#22C55E]'
                              : isDeloadActive
                              ? 'bg-cyan-400'
                              : 'bg-[#F59E0B]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={resetBlock}
                  className="min-h-[30px] px-2.5 rounded-lg bg-[#10131C] border border-[#242B3D] text-[10.5px] font-bold text-[#94A3B8] hover:text-[#FCA5A5] inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reiniciar bloque</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

