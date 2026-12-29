import { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import {
  getEquivalenceComparisons,
  pickBestEquivalence,
} from '../utils/strengthEquivalences';
import { kgToDisplay, type WeightUnit } from '../utils/trainingTools';

interface RealLifeStrengthCardProps {
  user: UserProfile;
  weightUnit: WeightUnit;
}

export function RealLifeStrengthCard({
  user,
  weightUnit,
}: RealLifeStrengthCardProps) {
  const [scope, setScope] = useState<'total' | '30d'>('total');

  const volumeKg = useMemo(() => {
    const cutoff = Date.now() - 30 * 86400000;
    let sum = 0;
    for (const entry of user.history || []) {
      if (scope === '30d') {
        const ts = Date.parse(entry.date);
        if (!Number.isFinite(ts) || ts < cutoff) continue;
      }
      sum += Math.max(0, Number(entry.volume) || 0);
    }
    return Math.round(sum);
  }, [user.history, scope]);

  const hero = useMemo(() => pickBestEquivalence(volumeKg), [volumeKg]);
  const comparisons = useMemo(() => getEquivalenceComparisons(volumeKg, 3), [volumeKg]);

  return (
    <section className="rounded-2xl bg-[linear-gradient(180deg,rgba(18,16,28,0.95)_0%,rgba(8,10,16,0.98)_100%)] border border-fuchsia-500/35 px-3.5 py-3 flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-fuchsia-500/20 border border-fuchsia-400/50 text-fuchsia-200 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[11.5px] font-black uppercase tracking-wider text-fuchsia-100 truncate">
              Tu fuerza en la vida real
            </h3>
            <p className="text-[10px] text-slate-400 tabular-nums truncate">
              {kgToDisplay(volumeKg, weightUnit).toLocaleString()} {weightUnit} levantados
            </p>
          </div>
        </div>
        <div className="inline-flex rounded-lg bg-[#070910] border border-[#1E2434] p-0.5 text-[9.5px] font-black">
          <button
            type="button"
            onClick={() => setScope('total')}
            className={`px-2 py-0.5 rounded-md transition-colors ${
              scope === 'total' ? 'bg-fuchsia-500/30 text-fuchsia-100' : 'text-slate-400'
            }`}
          >
            Total
          </button>
          <button
            type="button"
            onClick={() => setScope('30d')}
            className={`px-2 py-0.5 rounded-md transition-colors ${
              scope === '30d' ? 'bg-fuchsia-500/30 text-fuchsia-100' : 'text-slate-400'
            }`}
          >
            30 días
          </button>
        </div>
      </div>

      {volumeKg <= 0 ? (
        <div className="rounded-xl bg-[#070910] border border-[#1B2230] px-3 py-3 text-center text-xs text-slate-400">
          Completa una sesión de gimnasio para descubrir a qué equivale tu fuerza.
        </div>
      ) : (
        <>
          <div className="rounded-xl bg-[linear-gradient(135deg,rgba(192,38,211,0.16),rgba(245,158,11,0.1))] border border-fuchsia-400/35 px-3 py-2.5 flex items-center gap-3">
            <span className="text-3xl leading-none shrink-0">{hero.item.emoji}</span>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-fuchsia-200">
                Has levantado el equivalente a
              </div>
              <div className="text-base font-black text-white leading-tight truncate">
                {hero.phrase}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {comparisons.map((c) => (
              <div
                key={c.item.id}
                className="rounded-lg bg-[#070910] border border-[#1C2334] px-2 py-1.5 text-center"
              >
                <div className="text-lg leading-none">{c.item.emoji}</div>
                <div className="text-[11px] font-black text-white tabular-nums mt-1">
                  {c.formattedCount}×
                </div>
                <div className="text-[9.5px] text-slate-400 truncate capitalize">
                  {c.item.plural}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
