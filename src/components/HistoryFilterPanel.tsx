import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Search, Share2, X } from 'lucide-react';
import type {
  ExerciseMuscle,
  UserProfile,
  WorkoutHistoryEntry,
} from '../types/animefit';
import { getExerciseById } from '../utils/animefit';
import {
  TRACKED_MUSCLES,
  buildOneRmTrendSeries,
  kgToDisplay,
  type WeightUnit,
} from '../utils/trainingTools';
import { triggerHapticTap } from '../utils/haptics';

interface HistoryFilterPanelProps {
  user: UserProfile;
  weightUnit: WeightUnit;
  onShareHistoryEntry?: (entry: WorkoutHistoryEntry) => void;
}

function countEntryPrs(entry: WorkoutHistoryEntry): number {
  let prs = 0;
  for (const ex of entry.exercises || []) {
    for (const s of ex.sets || []) {
      if (s.done && (s.isPR || s.isOneRmPR)) prs += 1;
    }
  }
  return prs;
}

export function HistoryFilterPanel({
  user,
  weightUnit,
  onShareHistoryEntry,
}: HistoryFilterPanelProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'pr'>('all');
  const [muscleFilter, setMuscleFilter] = useState<ExerciseMuscle | 'all'>('all');
  const [query, setQuery] = useState('');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [selectedExId, setSelectedExId] = useState<string>('');
  const [showAllSessions, setShowAllSessions] = useState(false);

  const historyDesc = useMemo(() => {
    const raw = user.history || [];
    return raw.slice().reverse();
  }, [user.history]);

  // All exercises that appear in history (for the clean 1RM chart selector)
  const loggedExercises = useMemo(() => {
    const seen = new Map<string, { id: string; name: string; muscle: ExerciseMuscle; count: number }>();
    for (const entry of historyDesc) {
      for (const ex of entry.exercises || []) {
        const def = getExerciseById(ex.exId, user);
        if (!def || def.isCardio) continue;
        if (muscleFilter !== 'all' && def.muscle !== muscleFilter) continue;
        const curr = seen.get(def.id);
        if (curr) curr.count += 1;
        else seen.set(def.id, { id: def.id, name: def.name, muscle: def.muscle, count: 1 });
      }
    }
    return Array.from(seen.values()).sort((a, b) => b.count - a.count);
  }, [historyDesc, user, muscleFilter]);

  const activeEx = useMemo(() => {
    if (selectedExId) {
      const match = loggedExercises.find((e) => e.id === selectedExId);
      if (match) return match;
    }
    return loggedExercises[0] || null;
  }, [loggedExercises, selectedExId]);

  const oneRmPoints = useMemo(() => {
    if (!activeEx) return [];
    return buildOneRmTrendSeries(user, activeEx.id, activeEx.name, 180);
  }, [user, activeEx]);

  const chartData = useMemo(() => {
    if (oneRmPoints.length === 0) return null;
    const vals = oneRmPoints.map((p) => kgToDisplay(p.oneRmKg, weightUnit));
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const span = Math.max(1, maxV - minV);
    const padMin = Math.max(0, minV - span * 0.16);
    const padMax = maxV + span * 0.16;
    const denom = Math.max(1, padMax - padMin);

    const W = 320;
    const H = 112;
    const left = 10;
    const right = 10;
    const top = 12;
    const bottom = 22;

    const coords = oneRmPoints.map((p, idx) => {
      const val = kgToDisplay(p.oneRmKg, weightUnit);
      const x =
        oneRmPoints.length === 1
          ? W / 2
          : left + (idx / (oneRmPoints.length - 1)) * (W - left - right);
      const y = top + (1 - (val - padMin) / denom) * (H - top - bottom);
      return { x, y, val, label: p.label };
    });

    const line = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const area =
      coords.length > 1
        ? `${coords[0].x.toFixed(1)},${H - bottom} ${line} ${coords[coords.length - 1].x.toFixed(1)},${H - bottom}`
        : '';
    const last = vals[vals.length - 1];
    const best = maxV;
    const delta = Math.round((last - vals[0]) * 10) / 10;

    return { W, H, bottom, coords, line, area, last, best, delta };
  }, [oneRmPoints, weightUnit]);

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return historyDesc.filter((entry) => {
      const prCount = countEntryPrs(entry);
      if (filterMode === 'pr' && prCount === 0) return false;
      if (muscleFilter !== 'all') {
        const hasMuscle = (entry.exercises || []).some((ex) => {
          const def = getExerciseById(ex.exId, user);
          return def?.muscle === muscleFilter;
        });
        if (!hasMuscle) return false;
      }
      if (q) {
        const matchName = (entry.name || '').toLowerCase().includes(q);
        const matchEx = (entry.exercises || []).some((ex) => {
          const def = getExerciseById(ex.exId, user);
          return def?.name.toLowerCase().includes(q);
        });
        if (!matchName && !matchEx) return false;
      }
      return true;
    });
  }, [historyDesc, filterMode, muscleFilter, query, user]);

  const visibleSessions = showAllSessions
    ? filteredSessions
    : filteredSessions.slice(0, 6);

  return (
    <section className="af-card rounded-2xl p-4 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[#F8FAFC] af-primary-text">
            Historial y progresión 1RM
          </h3>
          <p className="text-xs text-[#94A3B8] tabular-nums af-muted-text">
            {filteredSessions.length} {filteredSessions.length === 1 ? 'sesión' : 'sesiones'} · Filtra por músculo o récord
          </p>
        </div>

        {/* All / PR segmented control */}
        <div className="inline-flex items-center p-0.5 rounded-lg bg-[#07090F] border border-white/[0.08] af-subsurface shrink-0">
          {(
            [
              { id: 'all', label: 'Todas' },
              { id: 'pr', label: 'Con PR' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                triggerHapticTap();
                setFilterMode(opt.id);
              }}
              className={`min-h-[30px] px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                filterMode === opt.id
                  ? 'bg-[#171D2B] text-[#F8FAFC] af-active-seg'
                  : 'text-[#94A3B8] hover:text-[#E2E8F0] af-muted-text'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Muscle filter row + search */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => {
              triggerHapticTap();
              setMuscleFilter('all');
            }}
            className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
              muscleFilter === 'all'
                ? 'bg-[#E62129]/14 border-[#E62129]/55 text-[#F8FAFC] af-accent-chip'
                : 'bg-transparent border-white/[0.08] text-[#94A3B8] hover:text-[#E2E8F0] af-control-surface'
            }`}
          >
            Todos
          </button>
          {TRACKED_MUSCLES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                triggerHapticTap();
                setMuscleFilter(m);
              }}
              className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                muscleFilter === m
                  ? 'bg-[#E62129]/14 border-[#E62129]/55 text-[#F8FAFC] af-accent-chip'
                  : 'bg-transparent border-white/[0.08] text-[#94A3B8] hover:text-[#E2E8F0] af-control-surface'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar sesión o ejercicio..."
            aria-label="Filtrar historial de entrenamientos"
            className="w-full min-h-[38px] pl-9 pr-8 rounded-xl bg-[#07090F] border border-white/[0.08] text-xs text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:border-[#E62129]/55 af-input-surface"
          />
          {query && (
            <button
              type="button"
              aria-label="Limpiar filtro"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#F1F5F9]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Clean 1RM Progression Chart */}
      {loggedExercises.length > 0 && activeEx && (
        <div className="pt-3 border-t border-white/[0.06] space-y-2.5 af-divider">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-[#CBD5E1] flex items-center gap-2 min-w-0 af-primary-text">
              <span className="shrink-0">1RM estimado:</span>
              <select
                value={activeEx.id}
                onChange={(e) => setSelectedExId(e.target.value)}
                className="min-h-[32px] max-w-[200px] rounded-lg bg-[#07090F] border border-white/10 px-2 text-xs font-semibold text-[#F8FAFC] focus:outline-none focus:border-[#E62129]/55 af-input-surface"
              >
                {loggedExercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </select>
            </label>

            {chartData && (
              <div className="text-xs font-semibold tabular-nums text-[#94A3B8] af-muted-text">
                Mejor: <strong className="text-[#F8FAFC] af-primary-text">{chartData.best} {weightUnit}</strong>
                {' · '}
                <span
                  className={
                    chartData.delta > 0
                      ? 'text-emerald-400'
                      : chartData.delta < 0
                        ? 'text-rose-400'
                        : ''
                  }
                >
                  {chartData.delta > 0 ? `+${chartData.delta}` : chartData.delta} {weightUnit}
                </span>
              </div>
            )}
          </div>

          {chartData ? (
            <svg
              viewBox={`0 0 ${chartData.W} ${chartData.H}`}
              className="w-full h-28"
              role="img"
              aria-label={`Progresión de 1RM para ${activeEx.name}`}
            >
              <line
                x1="10"
                y1={chartData.H - chartData.bottom}
                x2={chartData.W - 10}
                y2={chartData.H - chartData.bottom}
                stroke="rgba(148,163,184,0.22)"
                strokeWidth="1"
              />
              {chartData.area && (
                <polygon
                  points={chartData.area}
                  fill="rgba(230,33,41,0.10)"
                />
              )}
              {chartData.coords.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#E62129"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={chartData.line}
                />
              )}
              {chartData.coords.map((c, idx) => (
                <g key={`${c.label}_${idx}`}>
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r="3"
                    fill="#E62129"
                  />
                  {(idx === 0 ||
                    idx === chartData.coords.length - 1 ||
                    chartData.coords.length <= 5) && (
                    <text
                      x={c.x}
                      y={chartData.H - 6}
                      textAnchor="middle"
                      fontSize="8.5"
                      fill="#94A3B8"
                      fontWeight="600"
                    >
                      {c.label}
                    </text>
                  )}
                </g>
              ))}
            </svg>
          ) : (
            <p className="text-xs text-[#94A3B8] py-2 af-muted-text">
              Sin series completadas en los últimos 6 meses para este ejercicio.
            </p>
          )}
        </div>
      )}

      {/* Session List */}
      <div className="pt-2 border-t border-white/[0.06] divide-y divide-white/[0.06] af-divider">
        {visibleSessions.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#94A3B8] af-muted-text">
            {historyDesc.length === 0
              ? 'Todavía no hay entrenamientos guardados en tu historial.'
              : 'Ninguna sesión coincide con los filtros actuales.'}
          </div>
        ) : (
          visibleSessions.map((entry, idx) => {
            const key = `${entry.date}_${idx}`;
            const isOpen = expandedKey === key;
            const prCount = countEntryPrs(entry);
            const mins = Math.max(1, Math.round((entry.durationMs || 0) / 60000));
            const vol = Math.round(kgToDisplay(entry.volume || 0, weightUnit));
            const dateLabel = (() => {
              const dt = new Date(entry.date);
              if (Number.isNaN(dt.getTime())) return entry.date;
              return dt.toLocaleDateString('es-ES', {
                day: 'numeric',
                month: 'short',
              });
            })();

            return (
              <div key={key} className="py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => {
                      triggerHapticTap();
                      setExpandedKey((prev) => (prev === key ? null : key));
                    }}
                    className="min-w-0 flex-1 text-left space-y-0.5"
                  >
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-[#F8FAFC] truncate af-primary-text">
                        {entry.name || 'Entrenamiento'}
                      </span>
                      {prCount > 0 && (
                        <span className="text-[11px] font-semibold text-[#E62129] shrink-0">
                          · {prCount} PR{prCount > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#94A3B8] tabular-nums af-muted-text">
                      {dateLabel} · {vol.toLocaleString('es-ES')} {weightUnit} · {entry.sets} series · {mins} min
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {onShareHistoryEntry && (
                      <button
                        type="button"
                        aria-label={`Compartir ${entry.name}`}
                        onClick={() => {
                          triggerHapticTap();
                          onShareHistoryEntry(entry);
                        }}
                        className="min-h-[34px] min-w-[34px] rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] inline-flex items-center justify-center transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={isOpen ? 'Contraer sesión' : 'Ver detalle de sesión'}
                      onClick={() => setExpandedKey((prev) => (prev === key ? null : key))}
                      className="min-h-[34px] min-w-[34px] rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] inline-flex items-center justify-center transition-colors"
                    >
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="mt-2.5 pl-1 space-y-1.5 text-xs tabular-nums">
                    {(entry.exercises || []).map((exItem, exIdx) => {
                      const def = getExerciseById(exItem.exId, user);
                      const doneSets = (exItem.sets || []).filter((s) => s.done);
                      if (doneSets.length === 0) return null;
                      const best = doneSets.reduce((acc, s) => {
                        const score = (Number(s.weight) || 0) * (1 + (Number(s.reps) || 0) / 30);
                        const bestScore =
                          (Number(acc.weight) || 0) * (1 + (Number(acc.reps) || 0) / 30);
                        return score > bestScore ? s : acc;
                      }, doneSets[0]);
                      const exHasPr = doneSets.some((s) => s.isPR || s.isOneRmPR);
                      return (
                        <div
                          key={`${exItem.exId}_${exIdx}`}
                          className="flex items-center justify-between gap-2 text-[#CBD5E1] af-muted-text"
                        >
                          <span className="truncate">
                            {def?.name || exItem.exId}
                            {exHasPr ? ' · PR' : ''}
                          </span>
                          <span className="shrink-0 font-medium text-[#E2E8F0] af-primary-text">
                            {doneSets.length}s · {kgToDisplay(best.weight || 0, weightUnit)} {weightUnit} × {best.reps}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {filteredSessions.length > 6 && (
        <button
          type="button"
          onClick={() => setShowAllSessions((v) => !v)}
          className="w-full min-h-[38px] rounded-xl bg-transparent border border-white/[0.08] text-xs font-semibold text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors af-control-surface"
        >
          {showAllSessions
            ? 'Mostrar menos'
            : `Ver todas (${filteredSessions.length})`}
        </button>
      )}
    </section>
  );
}
