import React, { useMemo, useState } from 'react';
import { Scale, Plus, Trash2 } from 'lucide-react';

interface BodyweightEntry {
  date: string; // YYYY-MM-DD
  kg: number;
}

interface BodyweightEvolutionCardProps {
  username: string;
  initialWeightKg?: number;
}

function getStorageKey(username: string): string {
  return `animefit_bodyweight_v1_${username}`;
}

function loadEntries(username: string, initialWeightKg?: number): BodyweightEntry[] {
  try {
    const raw = localStorage.getItem(getStorageKey(username));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter(
            (e): e is BodyweightEntry =>
              e && typeof e.date === 'string' && typeof e.kg === 'number' && Number.isFinite(e.kg)
          )
          .sort((a, b) => a.date.localeCompare(b.date));
      }
    }
  } catch {
    // ignore storage read error
  }
  if (typeof initialWeightKg === 'number' && initialWeightKg > 20 && initialWeightKg < 300) {
    return [{ date: new Date().toISOString().slice(0, 10), kg: initialWeightKg }];
  }
  return [];
}

function saveEntries(username: string, list: BodyweightEntry[]): void {
  try {
    localStorage.setItem(getStorageKey(username), JSON.stringify(list));
  } catch {
    // ignore quota error
  }
}

export function BodyweightEvolutionCard({
  username,
  initialWeightKg,
}: BodyweightEvolutionCardProps) {
  const [entries, setEntries] = useState<BodyweightEntry[]>(() =>
    loadEntries(username, initialWeightKg)
  );
  const [inputKg, setInputKg] = useState(() => {
    const last = loadEntries(username, initialWeightKg).slice(-1)[0];
    return last ? String(last.kg) : initialWeightKg ? String(initialWeightKg) : '';
  });
  const [feedback, setFeedback] = useState('');

  const handleLog = () => {
    const val = Number(String(inputKg).replace(',', '.'));
    if (!Number.isFinite(val) || val < 25 || val > 300) {
      setFeedback('Ingresa un peso válido (25–300 kg).');
      return;
    }
    const clean = Math.round(val * 10) / 10;
    const today = new Date().toISOString().slice(0, 10);
    const next = [...entries.filter((e) => e.date !== today), { date: today, kg: clean }].sort(
      (a, b) => a.date.localeCompare(b.date)
    );
    setEntries(next);
    saveEntries(username, next);
    setFeedback(`Registrado: ${clean} kg (${today}).`);
  };

  const handleRemoveLast = () => {
    if (entries.length === 0) return;
    const next = entries.slice(0, -1);
    setEntries(next);
    saveEntries(username, next);
    setFeedback('Último registro eliminado.');
  };

  const chart = useMemo(() => {
    const visible = entries.slice(-14);
    if (visible.length === 0) return null;
    const w = 320;
    const h = 92;
    const padX = 16;
    const padY = 14;
    const kgs = visible.map((e) => e.kg);
    const minV = Math.min(...kgs);
    const maxV = Math.max(...kgs);
    const span = Math.max(0.5, maxV - minV);
    const pts = visible.map((e, i) => {
      const x =
        visible.length === 1
          ? w / 2
          : padX + (i / (visible.length - 1)) * (w - padX * 2);
      const y = h - padY - ((e.kg - minV) / span) * (h - padY * 2);
      return { x, y, ...e };
    });
    const polyline = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const area =
      pts.length > 1
        ? `${polyline} ${pts[pts.length - 1].x.toFixed(1)},${h - 6} ${pts[0].x.toFixed(1)},${h - 6}`
        : '';
    return { w, h, pts, polyline, area, minV, maxV };
  }, [entries]);

  const latest = entries[entries.length - 1];
  const first = entries[0];
  const delta = latest && first && entries.length >= 2 ? latest.kg - first.kg : null;

  return (
    <div className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4 text-sky-300" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-black text-white leading-tight">
              Evolución de peso corporal
            </h3>
            <p className="text-[11px] text-[#94A3B8]">
              {latest ? `Actual: ${latest.kg} kg` : 'Sin registros aún'}
              {delta !== null && (
                <span
                  className={`ml-1.5 font-extrabold ${
                    delta < 0 ? 'text-emerald-300' : delta > 0 ? 'text-amber-300' : 'text-slate-400'
                  }`}
                >
                  ({delta > 0 ? '+' : ''}
                  {delta.toFixed(1)} kg total)
                </span>
              )}
            </p>
          </div>
        </div>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={handleRemoveLast}
            title="Eliminar último registro"
            className="min-h-[32px] px-2 rounded-lg bg-[#12151E] border border-[#1E2430] hover:border-rose-400/50 text-[#94A3B8] hover:text-rose-300 inline-flex items-center gap-1 text-[10px] font-bold"
          >
            <Trash2 className="w-3 h-3" />
            Deshacer
          </button>
        )}
      </div>

      {chart && (
        <div className="rounded-xl bg-[#07090F] border border-[#1B2230] p-2">
          <svg
            viewBox={`0 0 ${chart.w} ${chart.h}`}
            className="w-full h-[92px] overflow-visible"
            role="img"
            aria-label="Gráfico de evolución de peso corporal"
          >
            <defs>
              <linearGradient id="bwAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {chart.area && <polygon points={chart.area} fill="url(#bwAreaGrad)" />}
            {chart.pts.length > 1 && (
              <polyline
                points={chart.polyline}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {chart.pts.map((pt, i) => (
              <g key={pt.date}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={i === chart.pts.length - 1 ? 4 : 2.6}
                  fill={i === chart.pts.length - 1 ? '#FACC15' : '#38BDF8'}
                  stroke="#07090F"
                  strokeWidth="1.2"
                />
              </g>
            ))}
          </svg>
          <div className="flex items-center justify-between text-[10px] text-[#64748B] font-bold tabular-nums px-1">
            <span>{chart.pts[0]?.date.slice(5)}</span>
            <span>
              Rango: {chart.minV.toFixed(1)}–{chart.maxV.toFixed(1)} kg
            </span>
            <span>{chart.pts[chart.pts.length - 1]?.date.slice(5)}</span>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2">
        <input
          type="number"
          inputMode="decimal"
          step="0.1"
          min="25"
          max="300"
          value={inputKg}
          onChange={(e) => setInputKg(e.target.value)}
          placeholder="Ej. 74.5"
          className="flex-1 min-w-0 h-9 rounded-xl bg-[#101218] border border-[#1E2430] px-3 text-xs font-bold text-white focus:outline-none focus:border-sky-400/60"
        />
        <button
          type="button"
          onClick={handleLog}
          className="h-9 px-3.5 rounded-xl bg-sky-500/20 border border-sky-400/50 hover:border-sky-300 text-sky-200 text-xs font-black inline-flex items-center gap-1 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Guardar kg
        </button>
      </div>
      {feedback && (
        <p className="text-[11px] font-bold text-emerald-300">{feedback}</p>
      )}
    </div>
  );
}
