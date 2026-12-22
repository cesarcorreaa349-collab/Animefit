import { useEffect, useMemo, useState } from 'react';
import { Check, Clock, Gift, Lock, Trophy } from 'lucide-react';
import {
  BATTLE_PASS_MAX_TIER,
  BATTLE_PASS_SEASON_DAYS,
  BATTLE_PASS_TOKEN_ICON,
  BATTLE_PASS_TOKEN_LABEL,
  BATTLE_PASS_TOKEN_NAME,
  BATTLE_PASS_XP_PER_TIER,
  getBattlePassProgress,
} from '../data/battlePassCatalog';
import type { UserProfile } from '../types/animefit';
import { CharacterAvatar } from './CharacterAvatar';
import { Modal } from './Modal';

interface BattlePassPanelProps {
  user: UserProfile;
  onClaimTier?: (tier: number) => void;
  onClaimAllTiers?: () => void;
}

export function BattlePassPanel({
  user,
  onClaimTier,
  onClaimAllTiers,
}: BattlePassPanelProps) {
  const [open, setOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const progress = useMemo(() => getBattlePassProgress(user, nowMs), [user, nowMs]);
  const { season, countdown } = progress;

  const handleClaimAll = () => {
    if (onClaimAllTiers) {
      onClaimAllTiers();
      return;
    }
    if (!onClaimTier) return;
    for (const tier of progress.unclaimedTiers) {
      onClaimTier(tier.tier);
    }
  };

  return (
    <>
      <section
        className="rounded-2xl border bg-gradient-to-r from-[#14111D] via-[#0B0D14] to-[#121622] px-3.5 py-3 shadow-[0_10px_28px_rgba(0,0,0,0.42)]"
        style={{ borderColor: `${season.themeAccent}55` }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div
              className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
              style={{
                borderColor: `${season.themeAccent}80`,
                background: `radial-gradient(circle, ${season.themeAccent}35, rgba(17,12,28,0.9))`,
              }}
            >
              <Trophy className="w-5 h-5" style={{ color: season.themeAccent }} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="text-[11px] font-black uppercase tracking-wider truncate"
                  style={{ color: season.themeAccent }}
                >
                  {season.seasonName}
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-purple-500/20 border border-purple-400/40 text-[10px] font-black text-purple-200 tabular-nums">
                  Nv. {progress.unlockedTier}/{BATTLE_PASS_MAX_TIER}
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-[#0E1320] border border-white/15 text-[10px] font-bold text-slate-300 inline-flex items-center gap-1 tabular-nums">
                  <Clock className="w-2.5 h-2.5 text-cyan-300" />
                  {countdown}
                </span>
                {progress.unclaimedCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-black text-emerald-200">
                    🎁 {progress.unclaimedCount} por reclamar
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="af-progress-bar h-2 flex-1 max-w-[260px]">
                  <div
                    className="af-progress-fill bg-gradient-to-r from-cyan-400 via-purple-400 to-amber-300 text-amber-300"
                    style={{ width: `${Math.min(100, progress.progressPct)}%` }}
                  />
                </div>
                <span className="text-[10.5px] font-bold text-slate-300 tabular-nums whitespace-nowrap">
                  {BATTLE_PASS_TOKEN_ICON}{' '}
                  {progress.isMaxed
                    ? '¡Máximo!'
                    : `${progress.xpInCurrentLevel}/${BATTLE_PASS_XP_PER_TIER} ${BATTLE_PASS_TOKEN_NAME}`}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(true)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-black shrink-0 inline-flex items-center gap-1.5 transition ${
              progress.unclaimedCount > 0
                ? 'af-gold-btn'
                : 'bg-[#121726] border border-amber-400/40 text-amber-200 hover:border-amber-300'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            <span>{progress.unclaimedCount > 0 ? 'Reclamar premios' : 'Ver Pase'}</span>
          </button>
        </div>
      </section>

      <Modal
        open={open}
        title={`🏆 ${season.seasonName}`}
        onClose={() => setOpen(false)}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-3.5">
          {/* Summary Banner */}
          <div
            className="rounded-xl border bg-[#090B12] p-3 flex flex-wrap items-center justify-between gap-2.5"
            style={{ borderColor: `${season.themeAccent}55` }}
          >
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-black text-white">
                <span>
                  Nivel {progress.unlockedTier} / {BATTLE_PASS_MAX_TIER}
                </span>
                <span className="text-cyan-300 tabular-nums">
                  · {BATTLE_PASS_TOKEN_ICON} {progress.zeniXp} {BATTLE_PASS_TOKEN_LABEL}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#101624] border border-white/10 text-[10px] font-bold text-slate-300 inline-flex items-center gap-1 tabular-nums">
                  <Clock className="w-3 h-3 text-cyan-300" />
                  Cambia en {countdown}
                </span>
              </div>
              <div className="af-progress-bar h-2.5 w-full">
                <div
                  className="af-progress-fill bg-gradient-to-r from-cyan-400 via-purple-400 to-amber-300 text-amber-300"
                  style={{ width: `${Math.min(100, progress.progressPct)}%` }}
                />
              </div>
              <p className="text-[10.5px] text-slate-400">
                Cada <strong className="text-white">{BATTLE_PASS_SEASON_DAYS} días (2 semanas)</strong> se renuevan la temporada y todas las recompensas. Gana {BATTLE_PASS_TOKEN_ICON} {BATTLE_PASS_TOKEN_NAME} en{' '}
                <strong className="text-rose-300">Torre</strong> (+14) y{' '}
                <strong className="text-teal-300">Salas</strong> (+12) — jefes dan bonus extra.
              </p>
            </div>

            {progress.unclaimedCount > 1 && (onClaimAllTiers || onClaimTier) && (
              <button
                type="button"
                onClick={handleClaimAll}
                className="min-h-[38px] px-3.5 rounded-xl af-crimson-btn text-xs font-black text-white shrink-0"
              >
                Reclamar todo ({progress.unclaimedCount})
              </button>
            )}
          </div>

          {/* 20-Tier Reward Track */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[58vh] overflow-y-auto pr-0.5">
            {season.tiers.map((tier) => {
              const unlocked = progress.zeniXp >= tier.zeniRequired;
              const claimed = progress.claimedSet.has(tier.tier);
              const canClaim = unlocked && !claimed && Boolean(onClaimTier);
              const charReward = tier.rewards.find((r) => r.kind === 'character' && r.id);

              return (
                <div
                  key={tier.tier}
                  className={`rounded-xl border p-3 flex flex-col justify-between gap-2 transition ${
                    claimed
                      ? 'bg-[#070B09] border-emerald-500/40 opacity-85'
                      : canClaim
                        ? 'bg-[#12101D] border-amber-400/75 shadow-[0_0_16px_rgba(250,204,21,0.16)]'
                        : tier.isMilestone
                          ? 'bg-[#0E0B16] border-purple-500/45'
                          : 'bg-[#080A0F] border-[#1B1E26] opacity-80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {charReward?.id ? (
                        <CharacterAvatar charId={charReward.id} size="sm" />
                      ) : (
                        <div
                          className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center shrink-0 tabular-nums ${
                            tier.isMilestone
                              ? 'bg-purple-500/20 border-purple-400/60 text-purple-200'
                              : 'bg-[#0C1018] border-[#242C3F] text-amber-300'
                          }`}
                        >
                          <span className="text-[8px] font-bold uppercase leading-none opacity-80">
                            Nv
                          </span>
                          <span className="text-sm font-black leading-tight">
                            {tier.tier}
                          </span>
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-black text-white">
                            Nivel {tier.tier}
                          </span>
                          {tier.isMilestone && (
                            <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/45 text-purple-200">
                              Destacado
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] font-bold text-slate-400 truncate">
                          {tier.headline} · {BATTLE_PASS_TOKEN_ICON} {tier.zeniRequired}{' '}
                          {BATTLE_PASS_TOKEN_NAME}
                        </div>
                      </div>
                    </div>

                    {claimed ? (
                      <span className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-black text-emerald-300 inline-flex items-center gap-1 shrink-0">
                        <Check className="w-3 h-3" />
                        Listo
                      </span>
                    ) : !unlocked ? (
                      <span className="px-2 py-1 rounded-lg bg-[#0C1018] border border-[#1E2534] text-[10px] font-bold text-slate-500 inline-flex items-center gap-1 shrink-0">
                        <Lock className="w-3 h-3" />
                      </span>
                    ) : null}
                  </div>

                  {/* Reward Chips */}
                  <div className="flex flex-wrap gap-1">
                    {tier.rewards.map((r, idx) => (
                      <span
                        key={`${tier.tier}_${idx}_${r.label}`}
                        className="px-2 py-0.5 rounded-lg border bg-[#06080D] text-[10px] font-black inline-flex items-center gap-1"
                        style={{
                          borderColor: `${r.accentColor}55`,
                          color: r.accentColor,
                        }}
                      >
                        <span>{r.icon}</span>
                        <span>{r.label}</span>
                      </span>
                    ))}
                  </div>

                  {canClaim && (
                    <button
                      type="button"
                      onClick={() => onClaimTier?.(tier.tier)}
                      className="min-h-[34px] w-full rounded-xl af-gold-btn text-xs font-black inline-flex items-center justify-center gap-1.5"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      Reclamar Nivel {tier.tier}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Modal>
    </>
  );
}
