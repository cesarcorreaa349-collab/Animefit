import { Coins, Gift, Sparkles } from 'lucide-react';
import { SECONDARY_CURRENCY_ICON, SECONDARY_CURRENCY_NAME } from '../data/accessoriesCatalog';
import type { ChestRewardSummary } from '../types/animefit';

interface ChestRewardCardProps {
  chest: ChestRewardSummary;
  compact?: boolean;
}

export function ChestRewardCard({ chest, compact = false }: ChestRewardCardProps) {
  const isSaga = chest.source === 'story_saga';
  const isMilestone = chest.source === 'tower_milestone';
  const isStreak = chest.source === 'training_streak';

  return (
    <div
      className="rounded-2xl border bg-[#07080B] text-left p-3.5 space-y-2.5 shadow-lg"
      style={{
        borderColor: `${chest.accentColor}66`,
        background: isSaga
          ? 'radial-gradient(circle at 15% 10%, rgba(168,85,247,0.16), #07080B 72%)'
          : isMilestone || isStreak
          ? `radial-gradient(circle at 15% 10%, ${chest.accentColor}26, #07080B 72%)`
          : 'radial-gradient(circle at 15% 10%, rgba(250,204,21,0.10), #07080B 72%)',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div
            className="text-[10px] font-black uppercase tracking-wider flex items-center gap-1"
            style={{ color: chest.accentColor }}
          >
            <Gift className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{chest.tierLabel}</span>
          </div>
          <h5 className="text-sm font-black text-[#F1F5F9] truncate mt-0.5">
            {isSaga ? '👑 ' : isMilestone ? '🏆 ' : isStreak ? '🎁 ' : '🧰 '}
            {chest.title}
          </h5>
        </div>

        {(chest.coinsEarned > 0 ||
          chest.secondaryEarned > 0 ||
          (chest.xpEarned ?? 0) > 0) && (
          <div className="shrink-0 flex flex-wrap justify-end items-center gap-1.5 tabular-nums">
            {chest.coinsEarned > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-400/45 text-xs font-black text-amber-300">
                <Coins className="w-3.5 h-3.5" />+{chest.coinsEarned}
              </span>
            )}
            {chest.secondaryEarned > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-teal-500/15 border border-teal-400/45 text-xs font-black text-teal-300">
                <span>{SECONDARY_CURRENCY_ICON}</span>+{chest.secondaryEarned}{' '}
                {SECONDARY_CURRENCY_NAME}
              </span>
            )}
            {(chest.xpEarned ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E62129]/15 border border-[#E62129]/45 text-xs font-black text-[#FCA5A5]">
                ⚡+{chest.xpEarned} XP
              </span>
            )}
          </div>
        )}
      </div>

      {chest.exclusivePrize && (
        <div className="rounded-xl border border-amber-400/50 bg-[#0D101B] px-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-lg shrink-0">{chest.exclusivePrize.icon}</span>
            <div className="min-w-0">
              <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Premio Exclusivo (50/50:{' '}
                {chest.exclusivePrize.kind === 'mini_pet' ? 'Mascota Mini' : 'Guerrero'})
              </div>
              <div className="text-xs font-black text-white truncate">
                {chest.exclusivePrize.name}
              </div>
              {chest.exclusivePrize.compensationText && (
                <div className="text-[11px] font-bold text-amber-200">
                  {chest.exclusivePrize.compensationText}
                </div>
              )}
            </div>
          </div>
          {!chest.exclusivePrize.isDuplicateCompensation && (
            <span className="shrink-0 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-black text-emerald-300">
              ¡NUEVO!
            </span>
          )}
        </div>
      )}

      <div
        className={`grid gap-1.5 ${
          compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
        } max-h-48 overflow-y-auto pr-0.5`}
      >
        {chest.items.map((item, idx) => (
          <div
            key={`${item.kind}_${item.id}_${idx}`}
            className="rounded-lg border border-[#1B2130] bg-[#0A0C12] px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm shrink-0">{item.icon}</span>
              <div className="min-w-0">
                <div className="font-bold text-[#F1F5F9] truncate">
                  {item.name}
                  {item.quantity && item.quantity > 1 ? ` ×${item.quantity}` : ''}
                </div>
                {item.compensationText ? (
                  <div className="text-[10px] font-semibold text-amber-300 truncate">
                    {item.compensationText}
                  </div>
                ) : (
                  <div className="text-[10px] text-[#8A92A2] truncate">
                    {item.anime || 'AnimeFit'}
                    {item.rarity ? ` · ${item.rarity}` : ''}
                  </div>
                )}
              </div>
            </div>
            {!item.isDuplicateCompensation &&
              (item.kind === 'character' || item.kind === 'accessory') && (
                <span className="shrink-0 text-[10px] font-black text-emerald-300">
                  ¡Nuevo!
                </span>
              )}
          </div>
        ))}
      </div>
    </div>
  );
}
