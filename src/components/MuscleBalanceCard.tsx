import { useMemo } from 'react';
import { Scale } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import { computeWeeklyMuscleBalance } from '../utils/trainingTools';

interface MuscleBalanceCardProps {
  user: UserProfile;
}

export function MuscleBalanceCard({ user }: MuscleBalanceCardProps) {
  const balance = useMemo(() => computeWeeklyMuscleBalance(user), [user]);

  return (
    <section className="rounded-2xl bg-[linear-gradient(180deg,rgba(14,19,32,0.94)_0%,rgba(8,11,18,0.97)_100%)] border border-indigo-500/35 px-3.5 py-3 flex flex-col gap-2.5 shadow-[inset_0_1px_0_rgba(165,180,252,0.08)]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-400/50 text-indigo-200 flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[11.5px] font-black uppercase tracking-wider text-indigo-100 truncate">
              Balance Muscular (7 días)
            </h3>
            <p className="text-[10px] text-slate-400 tabular-nums truncate">
              {balance.totalSets} series efectivas · Core: {balance.coreSets}
            </p>
          </div>
        </div>
        <span
          className={`px-2 py-0.5 rounded-full border text-[9.5px] font-black shrink-0 ${
            balance.totalSets === 0
              ? 'bg-slate-800 border-slate-700 text-slate-400'
              : balance.balanced
              ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200'
              : 'bg-amber-500/15 border-amber-400/45 text-amber-200'
          }`}
        >
          {balance.totalSets === 0
            ? 'Sin datos'
            : balance.balanced
            ? 'Equilibrado'
            : 'Ajustar'}
        </span>
      </div>

      {/* Push vs Pull */}
      <div className="flex flex-col gap-1 tabular-nums">
        <div className="flex items-center justify-between text-[10.5px] font-bold">
          <span className="text-rose-300">
            Empuje {balance.pushSets}s ({balance.pushPct}%)
          </span>
          <span className="text-sky-300">
            ({balance.pullPct}%) {balance.pullSets}s Jalón
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-[#060912] border border-[#1E2534] overflow-hidden flex">
          <div
            className="h-full bg-gradient-to-r from-[#E62129] to-[#F97316] transition-all duration-300"
            style={{ width: `${balance.pushPct}%` }}
          />
          <div
            className="h-full bg-gradient-to-r from-[#0284C7] to-[#38BDF8] transition-all duration-300"
            style={{ width: `${balance.pullPct}%` }}
          />
        </div>
      </div>

      {/* Upper vs Lower */}
      <div className="flex flex-col gap-1 tabular-nums">
        <div className="flex items-center justify-between text-[10.5px] font-bold">
          <span className="text-violet-300">
            Superior {balance.upperSets}s ({balance.upperPct}%)
          </span>
          <span className="text-emerald-300">
            ({balance.lowerPct}%) {balance.lowerSets}s Inferior
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-[#060912] border border-[#1E2534] overflow-hidden flex">
          <div
            className="h-full bg-gradient-to-r from-[#7C3AED] to-[#A78BFA] transition-all duration-300"
            style={{ width: `${balance.upperPct}%` }}
          />
          <div
            className="h-full bg-gradient-to-r from-[#059669] to-[#34D399] transition-all duration-300"
            style={{ width: `${balance.lowerPct}%` }}
          />
        </div>
      </div>

      <p className="text-[10.5px] text-slate-300 leading-snug">{balance.tip}</p>
    </section>
  );
}
