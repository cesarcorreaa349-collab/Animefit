import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import {
  TRACKED_MUSCLES,
  computeMuscleFatigueMap,
  computeWeeklyMuscleBalance,
} from '../utils/trainingTools';
import { computeWeeklyVolumeAlerts } from '../utils/weeklyVolumeAlerts';

interface MuscleBalanceCardProps {
  user: UserProfile;
}

export function MuscleBalanceCard({ user }: MuscleBalanceCardProps) {
  const balance = useMemo(() => computeWeeklyMuscleBalance(user), [user]);
  const alerts = useMemo(() => computeWeeklyVolumeAlerts(user), [user]);
  const readySummary = useMemo(() => {
    const fatigue = computeMuscleFatigueMap(user);
    const rested: Array<{ muscle: string; hours: number | null }> = [];
    let recoveringCount = 0;
    for (const m of TRACKED_MUSCLES) {
      const info = fatigue[m];
      if (!info) continue;
      if (info.hoursSinceLast === null || info.hoursSinceLast >= 48) {
        rested.push({ muscle: m, hours: info.hoursSinceLast });
      } else {
        recoveringCount += 1;
      }
    }
    const restedNames = rested.slice(0, 4).map((r) => r.muscle);
    const extraCount = Math.max(0, rested.length - restedNames.length);
    return { rested, restedNames, extraCount, recoveringCount };
  }, [user]);
  const [showMuscles, setShowMuscles] = useState(false);

  const statusTone =
    balance.totalSets === 0
      ? 'text-[#94A3B8]'
      : balance.balanced && alerts.highMuscles.length === 0
        ? 'text-emerald-400'
        : 'text-amber-400';

  const statusText =
    balance.totalSets === 0
      ? 'Sin datos'
      : balance.balanced && alerts.highMuscles.length === 0
        ? 'Equilibrado'
        : 'Revisar';

  return (
    <section className="af-card rounded-2xl px-4 py-3.5 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[#F8FAFC] leading-tight af-primary-text">
            Balance y volumen semanal
          </h3>
          <p className="text-xs text-[#94A3B8] tabular-nums mt-0.5 af-muted-text">
            {balance.totalSets} series efectivas (7 días) · Core {balance.coreSets}
          </p>
        </div>
        <span className={`text-xs font-semibold shrink-0 ${statusTone}`}>
          {statusText}
        </span>
      </div>

      {/* Discreet line: muscles rested 48–72h+ and ready to train */}
      <p className="text-xs text-[#CBD5E1] leading-snug af-muted-text">
        <span className="font-semibold text-emerald-400">Listos (48–72h+): </span>
        {readySummary.rested.length === 0
          ? 'Ningún grupo lleva aún 48 h de descanso.'
          : readySummary.rested.length === TRACKED_MUSCLES.length
            ? 'Todos los grupos recuperados para entrenar fuerte.'
            : `${readySummary.restedNames.join(' · ')}${readySummary.extraCount > 0 ? ` y ${readySummary.extraCount} más` : ''}`}
      </p>

      {/* Soft Volume Alert Line */}
      <p className="text-xs text-[#94A3B8] leading-snug af-muted-text">
        {alerts.headline}
      </p>

      {/* Push vs Pull */}
      <div className="flex flex-col gap-1 tabular-nums">
        <div className="flex items-center justify-between text-[11px] font-medium text-[#94A3B8] af-muted-text">
          <span>
            Empuje {balance.pushSets}s ({balance.pushPct}%)
          </span>
          <span>
            Jalón {balance.pullSets}s ({balance.pullPct}%)
          </span>
        </div>
        <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden flex af-track">
          <div
            className="h-full bg-[#E62129] transition-all duration-200"
            style={{ width: `${balance.pushPct}%` }}
          />
          <div
            className="h-full bg-[#38BDF8] transition-all duration-200"
            style={{ width: `${balance.pullPct}%` }}
          />
        </div>
      </div>

      {/* Upper vs Lower */}
      <div className="flex flex-col gap-1 tabular-nums">
        <div className="flex items-center justify-between text-[11px] font-medium text-[#94A3B8] af-muted-text">
          <span>
            Superior {balance.upperSets}s ({balance.upperPct}%)
          </span>
          <span>
            Inferior {balance.lowerSets}s ({balance.lowerPct}%)
          </span>
        </div>
        <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden flex af-track">
          <div
            className="h-full bg-[#94A3B8] transition-all duration-200"
            style={{ width: `${balance.upperPct}%` }}
          />
          <div
            className="h-full bg-[#10B981] transition-all duration-200"
            style={{ width: `${balance.lowerPct}%` }}
          />
        </div>
      </div>

      {/* Collapsible Per-Muscle Weekly Alert Breakdown */}
      <button
        type="button"
        aria-expanded={showMuscles}
        onClick={() => setShowMuscles((v) => !v)}
        className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs font-semibold text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors af-divider af-primary-text"
      >
        <span>Detalle por grupo muscular</span>
        {showMuscles ? (
          <ChevronUp className="w-4 h-4 text-[#94A3B8]" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#94A3B8]" />
        )}
      </button>

      {showMuscles && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 pt-1 tabular-nums">
          {alerts.items.map((item) => {
            const barColor =
              item.status === 'alto'
                ? 'bg-amber-400'
                : item.status === 'optimo'
                  ? 'bg-emerald-500'
                  : 'bg-[#64748B]';
            const labelTone =
              item.status === 'alto'
                ? 'text-amber-400'
                : item.status === 'optimo'
                  ? 'text-emerald-400'
                  : 'text-[#94A3B8]';
            return (
              <div key={item.muscle} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#E2E8F0] af-primary-text">
                    {item.muscle}
                  </span>
                  <span className="text-[11px] text-[#94A3B8] af-muted-text">
                    {item.sets} / {item.minSets}–{item.maxSets}s ·{' '}
                    <strong className={`font-semibold ${labelTone}`}>
                      {item.statusLabel}
                    </strong>
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden af-track">
                  <div
                    className={`h-full rounded-full ${barColor}`}
                    style={{ width: `${Math.max(item.sets > 0 ? 6 : 0, item.pctOfMax)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
