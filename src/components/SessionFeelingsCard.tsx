import { useMemo, useState } from 'react';
import { ChevronRight, NotebookPen, Trash2 } from 'lucide-react';
import {
  deleteSessionFeeling,
  kgToDisplay,
  loadSessionFeelings,
  type SessionFeelingEntry,
  type WeightUnit,
} from '../utils/trainingTools';

interface SessionFeelingsCardProps {
  username: string;
  weightUnit: WeightUnit;
  refreshKey?: number;
}

const SENSATION_BADGE: Record<
  NonNullable<SessionFeelingEntry['sensation']>,
  { label: string; cls: string }
> = {
  liviano: {
    label: '⚡ Liviano',
    cls: 'bg-sky-500/15 border-sky-400/45 text-sky-200',
  },
  solido: {
    label: '💪 Sólido',
    cls: 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200',
  },
  pesado: {
    label: '🔥 Al límite',
    cls: 'bg-rose-500/15 border-rose-400/45 text-rose-200',
  },
};

export function SessionFeelingsCard({
  username,
  weightUnit,
  refreshKey = 0,
}: SessionFeelingsCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [localVersion, setLocalVersion] = useState(0);

  const entries = useMemo(() => {
    void refreshKey;
    void localVersion;
    return loadSessionFeelings(username);
  }, [username, refreshKey, localVersion]);

  if (entries.length === 0) return null;

  const counts = entries.reduce(
    (acc, e) => {
      if (e.sensation) acc[e.sensation] += 1;
      return acc;
    },
    { liviano: 0, solido: 0, pesado: 0 }
  );
  const moodEntries = entries.filter((e) => typeof e.mood === 'number' && e.mood >= 1);
  const avgMood =
    moodEntries.length > 0
      ? (
          moodEntries.reduce((sum, e) => sum + (e.mood || 0), 0) / moodEntries.length
        ).toFixed(1)
      : null;

  const handleDelete = (id: string) => {
    deleteSessionFeeling(username, id);
    setLocalVersion((v) => v + 1);
  };

  return (
    <div className="rounded-2xl bg-[linear-gradient(180deg,rgba(16,20,30,0.94)_0%,rgba(9,11,18,0.97)_100%)] border border-emerald-500/30 overflow-hidden shadow-[inset_0_1px_0_rgba(110,231,183,0.08)]">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-emerald-500/5 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 flex items-center justify-center shrink-0">
            <NotebookPen className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[11.5px] font-black uppercase tracking-wider text-emerald-200 truncate">
              Diario de Sensaciones ({entries.length})
            </div>
            <div className="text-[10px] text-slate-400 truncate tabular-nums">
              {counts.solido} sólidos · {counts.pesado} al límite · {counts.liviano} livianos
              {avgMood ? ` · Ánimo ${avgMood}/5` : ''}
            </div>
          </div>
        </div>
        <ChevronRight
          className={`w-4 h-4 text-emerald-300 shrink-0 transition-transform duration-200 ${
            expanded ? 'rotate-90' : ''
          }`}
        />
      </button>

      {expanded && (
        <div className="px-3.5 pb-3 pt-2 border-t border-[#1B2230] flex flex-col gap-2">
          {entries.slice(0, 8).map((entry) => {
            const d = new Date(entry.dateIso);
            const dateLabel = Number.isFinite(d.getTime())
              ? d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })
              : '—';
            const badge = entry.sensation ? SENSATION_BADGE[entry.sensation] : null;
            return (
              <div
                key={entry.id}
                className="rounded-xl bg-[#070A10] border border-[#1B2230] px-3 py-2 flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                    <span className="text-[10px] font-bold text-slate-400 tabular-nums shrink-0">
                      {dateLabel}
                    </span>
                    <span className="text-[11px] font-black text-white truncate">
                      {entry.workoutName || entry.focusTag || 'Sesión'}
                    </span>
                    {badge && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md border text-[9.5px] font-black whitespace-nowrap ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    )}
                    {typeof entry.mood === 'number' && entry.mood >= 1 && (
                      <span className="text-[10px] font-bold text-amber-300 tabular-nums">
                        Ánimo {entry.mood}/5
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="Borrar nota de sesión"
                    onClick={() => handleDelete(entry.id)}
                    className="p-1 text-slate-500 hover:text-rose-400 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-[10px] text-slate-400 tabular-nums">
                  {entry.setsCount} series ·{' '}
                  {Math.round(kgToDisplay(entry.volumeKg, weightUnit)).toLocaleString('es-AR')}{' '}
                  {weightUnit}
                </div>
                {entry.note && (
                  <p className="text-[10.5px] text-slate-200 leading-snug italic">
                    “{entry.note}”
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
