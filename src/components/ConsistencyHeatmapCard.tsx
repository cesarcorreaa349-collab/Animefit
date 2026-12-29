import { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import { kgToDisplay, type WeightUnit } from '../utils/trainingTools';

interface ConsistencyHeatmapCardProps {
  user: UserProfile;
  weightUnit: WeightUnit;
}

interface DayCell {
  dateKey: string;
  label: string;
  workouts: number;
  volumeKg: number;
  sets: number;
  isFuture: boolean;
  isToday: boolean;
}

const WEEKDAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MONTH_SHORT_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

function toLocalKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function ConsistencyHeatmapCard({
  user,
  weightUnit,
}: ConsistencyHeatmapCardProps) {
  const [metric, setMetric] = useState<'volume' | 'sets'>('volume');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const { weeks, monthLabels, stats, maxMetricVal, dayMap } = useMemo(() => {
    const totals = new Map<string, { workouts: number; volumeKg: number; sets: number }>();
    for (const entry of user.history || []) {
      const parsed = new Date(entry.date);
      if (Number.isNaN(parsed.getTime())) continue;
      const key = toLocalKey(parsed);
      const prev = totals.get(key) || { workouts: 0, volumeKg: 0, sets: 0 };
      prev.workouts += 1;
      prev.volumeKg += Math.max(0, Number(entry.volume) || 0);
      prev.sets += Math.max(0, Number(entry.sets) || 0);
      totals.set(key, prev);
    }

    const totalWeeks = 14;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayKey = toLocalKey(today);
    const mondayOffset = (today.getDay() + 6) % 7; // Mon=0..Sun=6
    const currentWeekMonday = new Date(today);
    currentWeekMonday.setDate(today.getDate() - mondayOffset);

    const startDate = new Date(currentWeekMonday);
    startDate.setDate(currentWeekMonday.getDate() - (totalWeeks - 1) * 7);

    const builtWeeks: DayCell[][] = [];
    const builtMonthLabels: Array<{ col: number; label: string }> = [];
    const map = new Map<string, DayCell>();
    let lastMonth = -1;
    let activeDays = 0;
    let totalSessions = 0;
    let totalVolumeKg = 0;
    let maxVal = 0;

    for (let w = 0; w < totalWeeks; w++) {
      const col: DayCell[] = [];
      for (let d = 0; d < 7; d++) {
        const cur = new Date(startDate);
        cur.setDate(startDate.getDate() + w * 7 + d);
        const key = toLocalKey(cur);
        const agg = totals.get(key);
        const isFuture = cur.getTime() > today.getTime();
        const isToday = key === todayKey;
        if (d === 0 && cur.getMonth() !== lastMonth) {
          builtMonthLabels.push({ col: w, label: MONTH_SHORT_ES[cur.getMonth()] });
          lastMonth = cur.getMonth();
        }
        const cell: DayCell = {
          dateKey: key,
          label: `${cur.getDate()} ${MONTH_SHORT_ES[cur.getMonth()]}`,
          workouts: agg?.workouts || 0,
          volumeKg: Math.round(agg?.volumeKg || 0),
          sets: agg?.sets || 0,
          isFuture,
          isToday,
        };
        if (!isFuture && cell.workouts > 0) {
          activeDays += 1;
          totalSessions += cell.workouts;
          totalVolumeKg += cell.volumeKg;
          const val = metric === 'volume' ? cell.volumeKg : cell.sets;
          if (val > maxVal) maxVal = val;
        }
        col.push(cell);
        map.set(key, cell);
      }
      builtWeeks.push(col);
    }

    const avgPerWeek = Math.round((totalSessions / totalWeeks) * 10) / 10;

    return {
      weeks: builtWeeks,
      monthLabels: builtMonthLabels,
      stats: { activeDays, totalSessions, totalVolumeKg, avgPerWeek },
      maxMetricVal: maxVal,
      dayMap: map,
    };
  }, [user.history, metric]);

  const getLevelClass = (cell: DayCell): string => {
    if (cell.isFuture) return 'bg-[#06070B] border-transparent opacity-30';
    if (cell.workouts === 0) return 'bg-[#10141F] border-[#1A2130]';
    const val = metric === 'volume' ? cell.volumeKg : cell.sets;
    if (maxMetricVal <= 0 || val <= 0) {
      return 'bg-[#5C1A22] border-[#991B1B]/60';
    }
    const ratio = val / maxMetricVal;
    if (ratio >= 0.78) return 'bg-[#FACC15] border-[#FEF08A] shadow-[0_0_6px_rgba(250,204,21,0.45)]';
    if (ratio >= 0.5) return 'bg-[#F97316] border-[#FDBA74]/70';
    if (ratio >= 0.25) return 'bg-[#E62129] border-[#FB7185]/60';
    return 'bg-[#7F1D1D] border-[#DC2626]/50';
  };

  const selectedCell = selectedKey ? dayMap.get(selectedKey) || null : null;

  return (
    <section className="rounded-2xl bg-[linear-gradient(180deg,rgba(14,16,26,0.95)_0%,rgba(8,10,16,0.98)_100%)] border border-rose-500/30 px-3.5 py-3 flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-rose-500/20 border border-rose-400/50 text-rose-200 flex items-center justify-center shrink-0">
            <CalendarDays className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[11.5px] font-black uppercase tracking-wider text-rose-100 truncate">
              Constancia (14 semanas)
            </h3>
            <p className="text-[10px] text-slate-400 tabular-nums truncate">
              {stats.activeDays} días activos · {stats.totalSessions} sesiones · ~{stats.avgPerWeek}/sem
            </p>
          </div>
        </div>
        <div className="inline-flex rounded-lg bg-[#070910] border border-[#1E2434] p-0.5 text-[9.5px] font-black">
          <button
            type="button"
            onClick={() => setMetric('volume')}
            className={`px-2 py-0.5 rounded-md transition-colors ${
              metric === 'volume' ? 'bg-rose-500/30 text-rose-100' : 'text-slate-400'
            }`}
          >
            Volumen
          </button>
          <button
            type="button"
            onClick={() => setMetric('sets')}
            className={`px-2 py-0.5 rounded-md transition-colors ${
              metric === 'sets' ? 'bg-rose-500/30 text-rose-100' : 'text-slate-400'
            }`}
          >
            Series
          </button>
        </div>
      </div>

      {/* Heatmap Grid */}
      <div className="overflow-x-auto no-scrollbar pb-0.5">
        <div className="inline-flex flex-col gap-1 min-w-full">
          {/* Month labels */}
          <div className="flex items-center pl-4 gap-[3px] h-3 relative">
            {weeks.map((_, colIdx) => {
              const found = monthLabels.find((m) => m.col === colIdx);
              return (
                <span
                  key={colIdx}
                  className="w-[14px] sm:w-[16px] text-[8.5px] font-bold text-slate-400 shrink-0 leading-none whitespace-nowrap overflow-visible"
                >
                  {found ? found.label : ''}
                </span>
              );
            })}
          </div>

          {/* 7 weekday rows */}
          <div className="flex gap-1">
            <div className="flex flex-col gap-[3px] w-3 shrink-0">
              {WEEKDAY_LABELS.map((lbl, idx) => (
                <span
                  key={lbl}
                  className="h-[14px] sm:h-[16px] flex items-center text-[8px] font-bold text-slate-500 leading-none"
                >
                  {idx % 2 === 0 ? lbl : ''}
                </span>
              ))}
            </div>
            <div className="flex gap-[3px]">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[3px]">
                  {week.map((cell) => {
                    const isSelected = selectedKey === cell.dateKey;
                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        disabled={cell.isFuture}
                        aria-label={`${cell.label}: ${cell.workouts} sesiones`}
                        onClick={() =>
                          setSelectedKey((prev) =>
                            prev === cell.dateKey ? null : cell.dateKey
                          )
                        }
                        className={`w-[14px] h-[14px] sm:w-[16px] sm:h-[16px] rounded-[3px] border transition-transform ${getLevelClass(
                          cell
                        )} ${
                          isSelected
                            ? 'ring-2 ring-white scale-110 z-10'
                            : cell.isToday
                            ? 'ring-1 ring-sky-400/80'
                            : ''
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer legend / selected day detail */}
      <div className="flex items-center justify-between gap-2 text-[10px] border-t border-[#171C29] pt-1.5">
        {selectedCell ? (
          <div className="text-slate-200 font-bold tabular-nums truncate">
            <span className="text-amber-300">{selectedCell.label}</span>
            {selectedCell.workouts > 0 ? (
              <>
                {' '}
                · {selectedCell.workouts} ses. · {selectedCell.sets} series ·{' '}
                {kgToDisplay(selectedCell.volumeKg, weightUnit).toLocaleString()} {weightUnit}
              </>
            ) : (
              <span className="text-slate-400 font-normal"> · Día de descanso</span>
            )}
          </div>
        ) : (
          <span className="text-slate-400 truncate">
            Toca un recuadro para ver detalle del día
          </span>
        )}
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[9px] text-slate-500">Menos</span>
          <span className="w-2.5 h-2.5 rounded-[2px] bg-[#10141F] border border-[#1A2130]" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-[#7F1D1D]" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-[#E62129]" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-[#F97316]" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-[#FACC15]" />
          <span className="text-[9px] text-slate-500">Más</span>
        </div>
      </div>
    </section>
  );
}
