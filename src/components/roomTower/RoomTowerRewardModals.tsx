import { ArrowRightLeft, Check, LogOut, Sparkles, Swords, Timer } from 'lucide-react';
import {
  SECONDARY_CURRENCY_ICON,
  SECONDARY_CURRENCY_NAME,
} from '../../data/accessoriesCatalog';
import type { RunAttackSlot, RunTechniqueCandidate } from '../../data/movesets';
import {
  BASIC_TECHNIQUES,
  SPECIAL_TECHNIQUES,
  ULTIMATE_TECHNIQUES,
  type RoomTowerTechniqueDef,
} from '../../data/roomTowerTechniques';
import {
  UPGRADE_CATEGORY_LABELS,
  UPGRADE_RARITY_LABELS,
  getActiveBoostSynergies,
  getSynergyLinksForUpgrade,
  type RunUpgradeDef,
  type TemporaryRunBuffDef,
} from '../../data/roomUpgrades';
import { getTowerAscentFloorInfo } from '../../data/towerAscentCatalog';
import type { BossMilestoneDropResult } from '../../types/animefit';

const SLOT_META: Record<
  RunAttackSlot,
  { stepNum: number; label: string; buttonName: string; badgeClass: string; borderHex: string }
> = {
  physical: {
    stepNum: 1,
    label: 'Ataque 1 (Básico)',
    buttonName: 'Básico',
    badgeClass: 'bg-sky-400 text-slate-950',
    borderHex: '#38BDF8',
  },
  special: {
    stepNum: 2,
    label: 'Ataque 2 (Especial)',
    buttonName: 'Especial',
    badgeClass: 'bg-teal-400 text-slate-950',
    borderHex: '#2DD4BF',
  },
  ultimate: {
    stepNum: 3,
    label: 'Ataque 3 (Definitiva)',
    buttonName: 'Definitiva',
    badgeClass: 'bg-amber-400 text-slate-950',
    borderHex: '#FACC15',
  },
};

const POOL_COUNT_BY_SLOT: Record<RunAttackSlot, number> = {
  physical: BASIC_TECHNIQUES.length,
  special: SPECIAL_TECHNIQUES.length,
  ultimate: ULTIMATE_TECHNIQUES.length,
};

export interface StarterLoadoutModalProps {
  isTorre: boolean;
  sagaShortTitle: string;
  stepSlot: RunAttackSlot;
  options: RoomTowerTechniqueDef[];
  pickedSlots: Partial<Record<RunAttackSlot, RoomTowerTechniqueDef>>;
  onSelectStepOption: (tech: RoomTowerTechniqueDef) => void;
  onJumpToStep: (slot: RunAttackSlot) => void;
  onExitToLobby: () => void;
}

export function StarterLoadoutModal({
  isTorre,
  sagaShortTitle,
  stepSlot,
  options,
  pickedSlots,
  onSelectStepOption,
  onJumpToStep,
  onExitToLobby,
}: StarterLoadoutModalProps) {
  const meta = SLOT_META[stepSlot];
  const orderedSlots: RunAttackSlot[] = ['physical', 'special', 'ultimate'];

  return (
    <div className="fixed inset-0 z-30 bg-[#030406]/94 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="salas-modal-enter w-full max-w-md rounded-2xl border border-amber-400/55 bg-[#0A0B0F] p-3.5 sm:p-4 space-y-3 shadow-2xl my-auto">
        <div className="text-center">
          <div className="text-[11px] font-black uppercase tracking-wider text-amber-300 inline-flex items-center gap-1.5">
            <Swords className="w-3.5 h-3.5" />
            {isTorre ? `Torre · ${sagaShortTitle}` : `Salas · ${sagaShortTitle}`}
          </div>
          <h4 className="text-sm sm:text-base font-black text-white mt-0.5 leading-snug">
            Paso {meta.stepNum}/3 · Elige tu {meta.label}
          </h4>
          <p className="text-[11px] text-slate-400 mt-0.5">
            3 técnicas sorteadas de {POOL_COUNT_BY_SLOT[stepSlot]} opciones anime
          </p>
        </div>

        {/* 3-Step Compact Progress Bar */}
        <div className="grid grid-cols-3 gap-1.5">
          {orderedSlots.map((slotKey) => {
            const sMeta = SLOT_META[slotKey];
            const picked = pickedSlots[slotKey];
            const isActive = stepSlot === slotKey;
            const canClick = Boolean(picked) && !isActive;
            return (
              <button
                key={slotKey}
                type="button"
                disabled={!canClick}
                onClick={() => canClick && onJumpToStep(slotKey)}
                className={`rounded-xl border px-2 py-1.5 text-left transition ${
                  isActive
                    ? 'border-amber-400 bg-amber-500/15'
                    : picked
                    ? 'border-emerald-500/45 bg-emerald-500/10 hover:border-emerald-400'
                    : 'border-[#1C2233] bg-[#07090F] opacity-75'
                }`}
              >
                <div className="text-[9.5px] font-black uppercase tracking-wide text-slate-300 flex items-center justify-between gap-1">
                  <span>
                    {sMeta.stepNum}. {sMeta.buttonName}
                  </span>
                  {picked && <Check className="w-3 h-3 text-emerald-300 shrink-0" />}
                </div>
                <div className="text-[10px] font-bold text-white leading-tight break-words mt-0.5">
                  {picked ? picked.name : isActive ? 'Eligiendo...' : 'Pendiente'}
                </div>
              </button>
            );
          })}
        </div>

        {/* Strictly 3 Random Options for Current Slot (Full Unwrapped Names + 1 Short Line + Key Chips) */}
        <div className="flex flex-col gap-2">
          {options.map((tech) => (
            <button
              key={tech.id}
              type="button"
              onClick={() => onSelectStepOption(tech)}
              className="min-h-[68px] w-full text-left rounded-xl border bg-[#07090F] hover:bg-[#101726] px-3.5 py-2.5 transition active:scale-[0.98] space-y-1.5"
              style={{ borderColor: `${tech.accentColor || meta.borderHex}77` }}
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className="text-xs sm:text-sm font-black leading-snug break-words"
                  style={{ color: tech.accentColor }}
                >
                  {tech.name}
                </span>
                <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#141D2F] border border-white/15 text-[10px] font-black text-amber-200 tabular-nums">
                  {tech.dmgPct}% DMG
                </span>
              </div>
              <p className="text-[11px] text-slate-200 leading-snug">
                {tech.effect}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 text-[9.5px] font-bold">
                <span className="px-1.5 py-0.5 rounded bg-[#0D1422] border border-white/10 text-slate-300">
                  {tech.anime}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#0D1422] border border-white/10 text-teal-300">
                  {tech.styleTag}
                </span>
              </div>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onExitToLobby}
          className="min-h-[42px] w-full rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-slate-300 inline-flex items-center justify-center gap-1.5 hover:border-slate-600 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          Volver al Vestíbulo
        </button>
      </div>
    </div>
  );
}

export type MilestoneRewardStep = 'temp_buff' | 'blessing' | 'tech_swap';

export interface MilestoneClearSummaryLight {
  totalSecondaryEarned: number;
  coinsEarned?: number;
  xpEarned?: number;
  newlyUnlockedCheckpoint?: number | null;
  isFirstBossMilestone?: boolean;
  bossMilestoneDrop?: BossMilestoneDropResult | null;
}

export interface MilestoneUpgradeModalProps {
  isTorre: boolean;
  room: number;
  step: MilestoneRewardStep;
  isMilestone5: boolean;
  upgradeIsTowerBlessing: boolean;
  lastClearSummary: MilestoneClearSummaryLight | null;
  upgradeCounts: Record<string, number>;
  tempChoices: TemporaryRunBuffDef[];
  upgradeChoices: RunUpgradeDef[];
  swapOffer: {
    slot: RunAttackSlot;
    current: RunTechniqueCandidate;
    candidate: RunTechniqueCandidate;
  } | null;
  onPickTempBuff: (buff: TemporaryRunBuffDef) => void;
  onPickUpgradeChoice: (choice: RunUpgradeDef) => void;
  onResolveTechSwap: (decision: 'keep' | 'equip') => void;
}

export function MilestoneUpgradeModal({
  isTorre,
  room,
  step,
  isMilestone5,
  upgradeIsTowerBlessing,
  lastClearSummary,
  upgradeCounts,
  tempChoices,
  upgradeChoices,
  swapOffer,
  onPickTempBuff,
  onPickUpgradeChoice,
  onResolveTechSwap,
}: MilestoneUpgradeModalProps) {
  const stepOrder: MilestoneRewardStep[] = isMilestone5
    ? ['temp_buff', 'blessing', 'tech_swap']
    : ['blessing'];
  const currentStepIdx = Math.max(0, stepOrder.indexOf(step));
  const rolledTempSlot = tempChoices[0]?.boostedSlot;

  return (
    <div className="fixed inset-0 z-30 bg-[#030406]/92 flex items-center justify-center p-3.5 sm:p-4 overflow-y-auto">
      <div className="salas-modal-enter w-full max-w-md rounded-2xl border border-[#2DD4BF]/50 bg-[#0A0B0F] p-4 space-y-3 shadow-2xl my-auto">
        {/* Compact Stage Header */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 text-[11px] font-black uppercase tracking-wider text-teal-300">
            <span>
              {isTorre
                ? upgradeIsTowerBlessing
                  ? room % 10 === 0
                    ? `👑 Torre ${getTowerAscentFloorInfo(room).towerRoman} · Piso ${room}`
                    : `🏛️ Bloque ${getTowerAscentFloorInfo(room).blockNumber} · Piso ${room}`
                  : `Piso ${room}/100 Superado`
                : `Sala ${room}/100 Completada`}
            </span>
            {isMilestone5 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-200 tabular-nums">
                Etapa {currentStepIdx + 1}/3
              </span>
            )}
          </div>

          {lastClearSummary && (
            <div className="text-xs font-bold text-slate-200 mt-0.5 tabular-nums">
              {SECONDARY_CURRENCY_ICON} +{lastClearSummary.totalSecondaryEarned}{' '}
              {SECONDARY_CURRENCY_NAME}
              {(lastClearSummary.coinsEarned || 0) > 0 && (
                <span className="text-amber-300 ml-1">
                  · 🪙 +{lastClearSummary.coinsEarned}
                </span>
              )}
              {(lastClearSummary.xpEarned || 0) > 0 && (
                <span className="text-emerald-300 ml-1">
                  · +{lastClearSummary.xpEarned} XP
                </span>
              )}
              {lastClearSummary.newlyUnlockedCheckpoint && (
                <span className="text-emerald-300 ml-1">
                  · Checkpoint {isTorre ? 'P.' : 'S.'}
                  {lastClearSummary.newlyUnlockedCheckpoint}
                </span>
              )}
            </div>
          )}

          {lastClearSummary?.bossMilestoneDrop && step === stepOrder[0] && (
            <div className="mt-2 rounded-xl border border-amber-400/50 bg-[#101624] px-3 py-2 text-left flex items-center gap-2">
              <span className="text-xl shrink-0">
                {lastClearSummary.bossMilestoneDrop.accessory.icon}
              </span>
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase text-amber-300">
                  💎 Botín Jefe Hito (×25)
                </div>
                <div className="text-xs font-black text-white break-words">
                  {lastClearSummary.bossMilestoneDrop.accessory.name} ·{' '}
                  <span className="capitalize text-teal-300">
                    {lastClearSummary.bossMilestoneDrop.accessory.rarity}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* STEP 1: STRICTLY TEMPORARY BUFF + ROLLED SLOT/TECH AFFINITY */}
        {step === 'temp_buff' && (
          <div className="space-y-2.5">
            <div className="text-center space-y-0.5">
              <h4 className="text-sm font-black text-amber-200 inline-flex items-center gap-1.5">
                <Timer className="w-4 h-4 text-amber-300" />
                Elige 1 Mejora Temporal
              </h4>
              {rolledTempSlot && (
                <div className="text-[11px] text-slate-300">
                  Categoría sorteada:{' '}
                  <strong className="text-sky-300">
                    {SLOT_META[rolledTempSlot].label}
                  </strong>{' '}
                  · expira por tiempo o rondas
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              {tempChoices.map((tb) => (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => onPickTempBuff(tb)}
                  className="min-h-[68px] w-full text-left rounded-xl border bg-[#07090F] hover:bg-[#101726] px-3.5 py-2.5 flex items-start gap-3 transition active:scale-[0.98]"
                  style={{ borderColor: `${tb.accent}77` }}
                >
                  <span className="text-xl shrink-0 mt-0.5">{tb.icon}</span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className="text-xs sm:text-sm font-black leading-snug break-words"
                        style={{ color: tb.accent }}
                      >
                        {tb.title}
                      </span>
                      <span className="shrink-0 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/45 text-[9.5px] font-black text-amber-200 tabular-nums">
                        {tb.durationSec}s · {tb.durationRooms}r
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-200 leading-snug">
                      {tb.shortEffect || tb.desc}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 text-[9.5px] font-bold">
                      {tb.boostedSlot && (
                        <span className="px-1.5 py-0.5 rounded bg-[#0E1627] border border-sky-400/35 text-sky-200">
                          +{tb.boostedTechDmgBonusPct || 16}% {SLOT_META[tb.boostedSlot].buttonName}
                          {tb.boostedTechName ? ` · Ref: ${tb.boostedTechName}` : ''}
                        </span>
                      )}
                      <span className="px-1.5 py-0.5 rounded bg-[#14141F] border border-white/10 text-slate-300 capitalize">
                        {UPGRADE_RARITY_LABELS[tb.rarity]} · Temporal
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2: BLESSING OR SALAS UPGRADE */}
        {step === 'blessing' && (
          <div className="space-y-2.5">
            <h4 className="text-xs sm:text-sm font-black text-white text-center inline-flex items-center justify-center gap-1.5 w-full">
              <Sparkles className="w-4 h-4 text-teal-300" />
              {upgradeIsTowerBlessing
                ? 'Elige 1 Bendición de Torre / Bloque:'
                : 'Elige 1 Mejora de Incursión:'}
            </h4>

            <div className="flex flex-col gap-2">
              {upgradeChoices.map((u) => {
                const curStacks = upgradeCounts[u.id] || 0;
                const synLinks = upgradeIsTowerBlessing
                  ? []
                  : getSynergyLinksForUpgrade(upgradeCounts, u.id);
                const topSyn = synLinks[0] || null;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => onPickUpgradeChoice(u)}
                    className="min-h-[64px] w-full text-left rounded-xl border bg-[#07080B] hover:bg-[#101622] px-3.5 py-2.5 flex items-start gap-3 transition active:scale-[0.98]"
                    style={{ borderColor: `${u.accent}66` }}
                  >
                    <span className="text-xl shrink-0 mt-0.5">{u.icon}</span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className="text-xs sm:text-sm font-black leading-snug break-words"
                          style={{ color: u.accent }}
                        >
                          {u.title}
                        </span>
                        <span className="shrink-0 text-[10px] font-black text-slate-300 tabular-nums">
                          Nv {curStacks + 1}/{u.maxStacks}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-snug">
                        {u.desc}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[9.5px] font-bold">
                        <span
                          className={`px-1.5 py-0.5 rounded bg-[#0D1320] border border-white/10 ${
                            u.rarity === 'mítico'
                              ? 'text-[#FCA5A5]'
                              : u.rarity === 'legendario'
                              ? 'text-amber-300'
                              : 'text-slate-300'
                          }`}
                        >
                          {UPGRADE_CATEGORY_LABELS[u.category]} · {UPGRADE_RARITY_LABELS[u.rarity]}
                        </span>
                        {topSyn && (
                          <span
                            className={`px-1.5 py-0.5 rounded border ${
                              topSyn.unlockedNow
                                ? 'bg-[#121A2A] border-amber-400/55 text-amber-200'
                                : 'bg-[#0C1919] border-teal-400/45 text-teal-200'
                            }`}
                          >
                            {topSyn.unlockedNow
                              ? `🔗 Activa: ${topSyn.synergy.title}`
                              : `✨ Sinergia: ${topSyn.synergy.title}`}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {(() => {
              const activeSyns = getActiveBoostSynergies(upgradeCounts);
              if (activeSyns.length === 0) return null;
              return (
                <div className="pt-1.5 border-t border-[#182032] text-left">
                  <div className="text-[10px] font-black text-amber-300 mb-1">
                    ✨ Sinergias activas ({activeSyns.length}):
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {activeSyns.map((syn) => (
                      <span
                        key={syn.id}
                        className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-[#141A29] border border-amber-400/55 text-amber-100"
                      >
                        {syn.icon} {syn.title}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* STEP 3: OPTIONAL TECHNIQUE COMPARISON (CURRENT VS ROLLED NEW) */}
        {step === 'tech_swap' && swapOffer && (() => {
          const sMeta = SLOT_META[swapOffer.slot];
          const powerDelta = swapOffer.candidate.dmgPct - swapOffer.current.dmgPct;
          const deltaText =
            powerDelta > 0
              ? `+${powerDelta}% vs actual`
              : powerDelta < 0
              ? `${powerDelta}% vs actual`
              : 'Mismo poder';
          const deltaBadge =
            powerDelta > 0
              ? 'bg-emerald-500/15 border-emerald-400/55 text-emerald-200'
              : powerDelta < 0
              ? 'bg-rose-500/15 border-rose-400/55 text-rose-200'
              : 'bg-slate-500/15 border-slate-400/40 text-slate-200';

          return (
            <div className="space-y-3">
              <div className="text-center space-y-1">
                <h4 className="text-sm font-black text-sky-200 inline-flex items-center gap-1.5">
                  <ArrowRightLeft className="w-4 h-4 text-sky-300" />
                  ¿Cambiar {sMeta.label}?
                </h4>
                <div className="flex items-center justify-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded border text-[10px] font-black tabular-nums ${deltaBadge}`}>
                    {deltaText}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    Categoría de {POOL_COUNT_BY_SLOT[swapOffer.slot]} técnicas
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 text-left">
                {/* Current Equipped */}
                <div className="rounded-xl border border-teal-400/45 bg-[#070B12] p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase text-teal-300">
                    <span>Actual Equipado</span>
                    <span className="tabular-nums">{swapOffer.current.dmgPct}% DMG</span>
                  </div>
                  <div className="text-xs sm:text-sm font-black text-white leading-snug break-words">
                    {swapOffer.current.name}
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    {swapOffer.current.effect}
                  </p>
                  <div className="flex flex-wrap gap-1.5 text-[9.5px] font-bold text-slate-400">
                    <span>{swapOffer.current.anime}</span>
                    <span>· {swapOffer.current.styleTag}</span>
                  </div>
                </div>

                {/* New Rolled Candidate */}
                <div className="rounded-xl border border-amber-400/60 bg-[#0D111B] p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase text-amber-300">
                    <span>Nueva Técnica Sorteada</span>
                    <span className="tabular-nums">{swapOffer.candidate.dmgPct}% DMG</span>
                  </div>
                  <div
                    className="text-xs sm:text-sm font-black leading-snug break-words"
                    style={{ color: swapOffer.candidate.accentColor || '#FACC15' }}
                  >
                    {swapOffer.candidate.name}
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug">
                    {swapOffer.candidate.effect}
                  </p>
                  <div className="flex flex-wrap gap-1.5 text-[9.5px] font-bold text-slate-300">
                    <span>{swapOffer.candidate.anime}</span>
                    <span>· {swapOffer.candidate.styleTag}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => onResolveTechSwap('keep')}
                  className="min-h-[46px] rounded-xl border border-teal-400/60 bg-[#0B151D] hover:bg-[#11222E] px-3 py-2 text-xs font-black text-teal-200 active:scale-95 transition"
                >
                  Mantener actual
                </button>
                <button
                  type="button"
                  onClick={() => onResolveTechSwap('equip')}
                  className="min-h-[46px] rounded-xl bg-amber-400 hover:bg-amber-300 px-3 py-2 text-xs font-black text-slate-950 active:scale-95 transition"
                >
                  Equipar nueva
                </button>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
