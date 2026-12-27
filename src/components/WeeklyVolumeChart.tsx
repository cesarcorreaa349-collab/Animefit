import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';
import { WorkoutHistoryEntry } from '../types/animefit';

type RangeKey = '6w' | '12w' | 'all';
type ChartMode = 'area' | 'bar';

interface WeeklyVolumePoint {
  weekKey: string;
  label: string;
  rangeLabel: string;
  volume: number;
  workouts: number;
  sets: number;
  deltaPct: number | null;
  isCurrentWeek: boolean;
  isBestWeek: boolean;
}

function getMondayStart(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatIsoDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatShortDayMonth(d: Date): string {
  return d.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  });
}

function formatAxisVolume(val: number): string {
  if (val >= 1000) {
    return `${(val / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(Math.round(val));
}

function computeSafeEntryVolume(entry: WorkoutHistoryEntry): number {
  if (Number.isFinite(entry.volume) && entry.volume >= 0) {
    return Math.round(Number(entry.volume));
  }
  return 0;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: WeeklyVolumePoint }>;
}

function WeeklyVolumeTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;

  return (
    <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-3 py-2.5 shadow-xl text-xs min-w-[170px]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-[#F1F5F9]">{pt.rangeLabel}</span>
        {pt.isCurrentWeek && (
          <span className="text-[10px] font-black uppercase tracking-wide text-[#FCA5A5]">
            Actual
          </span>
        )}
      </div>
      <div className="text-[#FCA5A5] font-black tabular-nums text-sm mt-1">
        {pt.volume.toLocaleString('es-ES')} kg
      </div>
      <div className="text-[#8A92A2] tabular-nums mt-0.5">
        {pt.workouts} {pt.workouts === 1 ? 'sesión' : 'sesiones'} · {pt.sets}{' '}
        {pt.sets === 1 ? 'serie' : 'series'}
      </div>
      {pt.deltaPct !== null && (
        <div
          className={`tabular-nums font-bold mt-1 ${
            pt.deltaPct > 0
              ? 'text-emerald-400'
              : pt.deltaPct < 0
                ? 'text-rose-400'
                : 'text-[#8A92A2]'
          }`}
        >
          {pt.deltaPct > 0 ? `+${pt.deltaPct}%` : `${pt.deltaPct}%`} vs semana anterior
        </div>
      )}
      {pt.isBestWeek && pt.volume > 0 && (
        <div className="text-[#FACC15] font-black mt-1">★ Mejor semana del periodo</div>
      )}
    </div>
  );
}

interface WeeklyVolumeChartProps {
  history: WorkoutHistoryEntry[];
}

export function WeeklyVolumeChart({ history }: WeeklyVolumeChartProps) {
  const [range, setRange] = useState<RangeKey>('12w');
  const [chartMode, setChartMode] = useState<ChartMode>('area');

  const {
    points,
    totalVolume,
    currentWeekVolume,
    currentWeekDeltaPct,
    bestWeekVolume,
    avgWeeklyVolume,
    activeWeeksCount,
    hasAnyHistory,
  } = useMemo(() => {
    const validEntries = (history || []).filter((h) => {
      if (!h || typeof h.date !== 'string') return false;
      const parsed = new Date(h.date);
      return !Number.isNaN(parsed.getTime());
    });

    if (validEntries.length === 0) {
      return {
        points: [] as WeeklyVolumePoint[],
        totalVolume: 0,
        currentWeekVolume: 0,
        currentWeekDeltaPct: null as number | null,
        bestWeekVolume: 0,
        avgWeeklyVolume: 0,
        activeWeeksCount: 0,
        hasAnyHistory: false,
      };
    }

    const weekMap = new Map<
      string,
      { monday: Date; volume: number; workouts: number; sets: number }
    >();

    let earliestMondayMs = Infinity;

    for (const entry of validEntries) {
      const monday = getMondayStart(new Date(entry.date));
      const key = formatIsoDateKey(monday);
      if (monday.getTime() < earliestMondayMs) {
        earliestMondayMs = monday.getTime();
      }

      const vol = computeSafeEntryVolume(entry);
      const setsCount = Number.isFinite(entry.sets)
        ? Math.max(0, Math.round(Number(entry.sets)))
        : 0;

      const prev = weekMap.get(key);
      if (prev) {
        prev.volume += vol;
        prev.workouts += 1;
        prev.sets += setsCount;
      } else {
        weekMap.set(key, {
          monday,
          volume: vol,
          workouts: 1,
          sets: setsCount,
        });
      }
    }

    const currentMonday = getMondayStart(new Date());
    const minWindowStart = new Date(currentMonday);
    minWindowStart.setDate(minWindowStart.getDate() - 7 * 5); // mínimo 6 semanas para lectura clara

    let startTime: number;
    if (range === '6w') {
      startTime = minWindowStart.getTime();
    } else if (range === '12w') {
      const twelveAgo = new Date(currentMonday);
      twelveAgo.setDate(twelveAgo.getDate() - 7 * 11);
      startTime = Math.max(
        Math.min(earliestMondayMs, minWindowStart.getTime()),
        twelveAgo.getTime()
      );
    } else {
      // 'all': cap de seguridad en 52 semanas para mantener legibilidad táctil
      const fiftyTwoAgo = new Date(currentMonday);
      fiftyTwoAgo.setDate(fiftyTwoAgo.getDate() - 7 * 51);
      startTime = Math.max(
        Math.min(earliestMondayMs, minWindowStart.getTime()),
        fiftyTwoAgo.getTime()
      );
    }

    const rawSeries: Array<Omit<WeeklyVolumePoint, 'deltaPct' | 'isBestWeek'>> = [];
    const cursor = new Date(startTime);
    cursor.setHours(0, 0, 0, 0);

    let bestVol = 0;
    let totalVol = 0;
    let activeCount = 0;
    const currKey = formatIsoDateKey(currentMonday);

    while (cursor.getTime() <= currentMonday.getTime()) {
      const key = formatIsoDateKey(cursor);
      const sunday = new Date(cursor);
      sunday.setDate(sunday.getDate() + 6);

      const agg = weekMap.get(key);
      const vol = agg ? agg.volume : 0;
      totalVol += vol;
      if (vol > 0) activeCount += 1;
      if (vol > bestVol) bestVol = vol;

      rawSeries.push({
        weekKey: key,
        label: formatShortDayMonth(cursor),
        rangeLabel: `${formatShortDayMonth(cursor)} – ${formatShortDayMonth(sunday)}`,
        volume: vol,
        workouts: agg ? agg.workouts : 0,
        sets: agg ? agg.sets : 0,
        isCurrentWeek: key === currKey,
      });

      cursor.setDate(cursor.getDate() + 7);
    }

    const series: WeeklyVolumePoint[] = rawSeries.map((pt, idx) => {
      const prevVol = idx > 0 ? rawSeries[idx - 1].volume : 0;
      const deltaPct =
        idx > 0 && prevVol > 0
          ? Math.round(((pt.volume - prevVol) / prevVol) * 100)
          : null;
      return {
        ...pt,
        deltaPct,
        isBestWeek: bestVol > 0 && pt.volume === bestVol,
      };
    });

    const currPoint = series[series.length - 1];
    const currWeekVol = currPoint ? currPoint.volume : 0;
    const currDelta = currPoint ? currPoint.deltaPct : null;
    const avgVol = activeCount > 0 ? Math.round(totalVol / activeCount) : 0;

    return {
      points: series,
      totalVolume: totalVol,
      currentWeekVolume: currWeekVol,
      currentWeekDeltaPct: currDelta,
      bestWeekVolume: bestVol,
      avgWeeklyVolume: avgVol,
      activeWeeksCount: activeCount,
      hasAnyHistory: true,
    };
  }, [history, range]);

  return (
    <section
      id="guerrero-volumen-semanal"
      className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5 min-w-0"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#101218] border border-[#1B1E26] flex items-center justify-center text-[#E62129] shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-[#F1F5F9] truncate">
              Volumen semanal de entreno
            </h3>
            <p className="text-xs text-[#8A92A2]">
              Evolución de carga total acumulada por semana (kg)
            </p>
          </div>
        </div>

        {hasAnyHistory && (
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="inline-flex rounded-lg border border-[#1B1E26] bg-[#07080B] p-0.5">
              {(
                [
                  { id: '6w', label: '6S' },
                  { id: '12w', label: '12S' },
                  { id: 'all', label: 'Todo' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`min-h-[28px] px-2.5 rounded-md text-[11px] font-black transition-colors ${
                    range === opt.id
                      ? 'bg-[#E62129] text-white'
                      : 'text-[#8A92A2] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="inline-flex rounded-lg border border-[#1B1E26] bg-[#07080B] p-0.5">
              <button
                type="button"
                aria-label="Ver como área"
                title="Área"
                onClick={() => setChartMode('area')}
                className={`min-h-[28px] w-8 rounded-md inline-flex items-center justify-center transition-colors ${
                  chartMode === 'area'
                    ? 'bg-[#1B1E26] text-[#F1F5F9]'
                    : 'text-[#8A92A2] hover:text-white'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Ver como barras"
                title="Barras"
                onClick={() => setChartMode('bar')}
                className={`min-h-[28px] w-8 rounded-md inline-flex items-center justify-center transition-colors ${
                  chartMode === 'bar'
                    ? 'bg-[#1B1E26] text-[#F1F5F9]'
                    : 'text-[#8A92A2] hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {hasAnyHistory && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-3 py-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8A92A2]">
              Esta semana
            </div>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-sm font-black text-[#FCA5A5]">
                {currentWeekVolume.toLocaleString('es-ES')} kg
              </span>
              {currentWeekDeltaPct !== null && (
                <span
                  className={`text-[10px] font-black ${
                    currentWeekDeltaPct > 0
                      ? 'text-emerald-400'
                      : currentWeekDeltaPct < 0
                        ? 'text-rose-400'
                        : 'text-[#8A92A2]'
                  }`}
                >
                  {currentWeekDeltaPct > 0
                    ? `+${currentWeekDeltaPct}%`
                    : `${currentWeekDeltaPct}%`}
                </span>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-3 py-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8A92A2]">
              Mejor semana
            </div>
            <div className="text-sm font-black text-[#FACC15] mt-0.5">
              {bestWeekVolume.toLocaleString('es-ES')} kg
            </div>
          </div>

          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-3 py-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8A92A2]">
              Promedio activo
            </div>
            <div className="text-sm font-black text-[#F1F5F9] mt-0.5">
              {avgWeeklyVolume.toLocaleString('es-ES')} kg
            </div>
          </div>

          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-3 py-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8A92A2]">
              Total periodo
            </div>
            <div className="text-sm font-black text-[#F1F5F9] mt-0.5">
              {totalVolume.toLocaleString('es-ES')} kg
            </div>
          </div>
        </div>
      )}

      {!hasAnyHistory ? (
        <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-4 py-8 text-center">
          <p className="text-sm font-semibold text-[#8A92A2]">
            Todavía no hay sesiones registradas en tu historial.
          </p>
          <p className="text-xs text-[#8A92A2] mt-1">
            Finaliza tu primer entrenamiento en{' '}
            <strong className="text-[#F1F5F9]">Entrenar</strong> para visualizar la evolución de tu volumen semanal.
          </p>
        </div>
      ) : (
        <div className="w-full h-[230px] sm:h-[255px] min-w-0 pt-1">
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={210}>
            {chartMode === 'area' ? (
              <AreaChart
                data={points}
                margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="afWeeklyVolumeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E62129" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#E62129" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="#1B1E26"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  stroke="#8A92A2"
                  tick={{ fill: '#8A92A2', fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: '#1B1E26' }}
                  minTickGap={16}
                />
                <YAxis
                  stroke="#8A92A2"
                  tick={{ fill: '#8A92A2', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={46}
                  tickFormatter={formatAxisVolume}
                />
                {activeWeeksCount >= 2 && avgWeeklyVolume > 0 && (
                  <ReferenceLine
                    y={avgWeeklyVolume}
                    stroke="#FACC15"
                    strokeDasharray="4 4"
                    strokeOpacity={0.55}
                  />
                )}
                <Tooltip
                  content={<WeeklyVolumeTooltip />}
                  cursor={{ stroke: '#E62129', strokeOpacity: 0.35, strokeWidth: 1 }}
                />
                <Area
                  type="monotone"
                  dataKey="volume"
                  name="Volumen (kg)"
                  stroke="#E62129"
                  strokeWidth={2.5}
                  fill="url(#afWeeklyVolumeFill)"
                  dot={(dotProps) => {
                    const { cx, cy, payload } = dotProps as {
                      cx?: number;
                      cy?: number;
                      payload?: WeeklyVolumePoint;
                    };
                    if (typeof cx !== 'number' || typeof cy !== 'number') {
                      return <g key={`empty-${String(dotProps.index)}`} />;
                    }
                    const isBest = Boolean(payload?.isBestWeek);
                    const isCurr = Boolean(payload?.isCurrentWeek);
                    return (
                      <circle
                        key={`dot-${payload?.weekKey ?? dotProps.index}`}
                        cx={cx}
                        cy={cy}
                        r={isBest ? 5 : isCurr ? 4.5 : 3.5}
                        fill={isBest ? '#FACC15' : isCurr ? '#FCA5A5' : '#0A0B0F'}
                        stroke={isBest ? '#0A0B0F' : '#E62129'}
                        strokeWidth={2}
                      />
                    );
                  }}
                  activeDot={{
                    r: 6,
                    fill: '#FACC15',
                    stroke: '#030406',
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            ) : (
              <BarChart
                data={points}
                margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="#1B1E26"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  stroke="#8A92A2"
                  tick={{ fill: '#8A92A2', fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: '#1B1E26' }}
                  minTickGap={16}
                />
                <YAxis
                  stroke="#8A92A2"
                  tick={{ fill: '#8A92A2', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={46}
                  tickFormatter={formatAxisVolume}
                />
                {activeWeeksCount >= 2 && avgWeeklyVolume > 0 && (
                  <ReferenceLine
                    y={avgWeeklyVolume}
                    stroke="#FACC15"
                    strokeDasharray="4 4"
                    strokeOpacity={0.55}
                  />
                )}
                <Tooltip
                  content={<WeeklyVolumeTooltip />}
                  cursor={{ fill: 'rgba(230, 33, 41, 0.08)' }}
                />
                <Bar dataKey="volume" name="Volumen (kg)" radius={[6, 6, 0, 0]} maxBarSize={38}>
                  {points.map((pt) => (
                    <Cell
                      key={`bar-${pt.weekKey}`}
                      fill={
                        pt.isBestWeek
                          ? '#FACC15'
                          : pt.isCurrentWeek
                            ? '#E62129'
                            : pt.volume > 0
                              ? '#B91C1C'
                              : '#1B1E26'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}

      {hasAnyHistory && activeWeeksCount >= 2 && avgWeeklyVolume > 0 && (
        <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-[10.5px] text-[#8A92A2]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#FACC15]" />
            Mejor semana
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0 border-t border-dashed border-[#FACC15]/70" />
            Promedio activo
          </span>
        </div>
      )}
    </section>
  );
}
