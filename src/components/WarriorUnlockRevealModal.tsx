import { Sparkles, Swords, Zap } from 'lucide-react';
import { getPhaseVisualProfile } from '../data/characterImages';
import { getCharacterPhaseMoveset } from '../data/movesets';
import { getCharacterById } from '../utils/animefit';
import { CharacterAvatar } from './CharacterAvatar';

interface WarriorUnlockRevealCardProps {
  charId: string;
  stageName?: string;
  level?: number;
  badgeText?: string;
  isNewUnlock?: boolean;
  onEquipWarrior?: (charId: string) => void;
  onContinue: () => void;
  continueLabel?: string;
}

export function WarriorUnlockRevealCard({
  charId,
  stageName,
  level = 1,
  badgeText,
  isNewUnlock = true,
  onEquipWarrior,
  onContinue,
  continueLabel = 'Continuar',
}: WarriorUnlockRevealCardProps) {
  const ch = getCharacterById(charId);
  const resolvedStage = stageName || ch.stages[0]?.phase || 'Fase 1';
  const visual = getPhaseVisualProfile(ch.id, resolvedStage, level);
  const moveset = getCharacterPhaseMoveset(ch.id, level, resolvedStage);
  const accent = visual.auraColor || ch.auraColor || '#FACC15';

  return (
    <div
      className="relative overflow-hidden rounded-2xl border p-5 text-center bg-[#06080D]"
      style={{
        borderColor: `${accent}AA`,
        boxShadow: `0 0 36px ${accent}33`,
      }}
    >
      {/* Dynamic flash & radial aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bodega-burst-flash"
        style={{
          background: `radial-gradient(circle at 50% 34%, ${accent}66, transparent 68%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full blur-2xl opacity-35"
        style={{
          background: `radial-gradient(circle, ${accent}, transparent 65%)`,
        }}
      />

      <div className="relative z-10 flex flex-col items-center">
        <span
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-[11px] font-black uppercase tracking-wider mb-4"
          style={{
            backgroundColor: `${accent}18`,
            borderColor: `${accent}88`,
            color: accent,
          }}
        >
          <Sparkles className="w-3.5 h-3.5" />
          {badgeText || (isNewUnlock ? 'NUEVO GUERRERO DESBLOQUEADO' : 'GUERRERO DESTACADO')}
        </span>

        {/* Protagonist Real Anime Portrait with Animated Halo */}
        <div className="relative w-44 h-44 flex items-center justify-center my-1">
          <div
            aria-hidden="true"
            className="warrior-halo-spin pointer-events-none absolute inset-0 rounded-full border-2 border-dashed"
            style={{
              borderColor: `${accent}99`,
              boxShadow: `0 0 28px ${accent}55, inset 0 0 22px ${accent}33`,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-full blur-md opacity-70"
            style={{
              background: `radial-gradient(circle, ${accent}66 0%, transparent 72%)`,
            }}
          />
          <div
            className="warrior-reveal-bounce relative w-36 h-36 rounded-3xl overflow-hidden border-[3px] bg-[#030406] shadow-2xl"
            style={{
              borderColor: accent,
              boxShadow: `0 0 32px ${accent}66`,
            }}
          >
            <CharacterAvatar
              charId={ch.id}
              stageName={resolvedStage}
              level={level}
              size="xl"
              className="w-full h-full rounded-3xl border-0"
            />
          </div>
        </div>

        <div className="text-xs font-bold uppercase tracking-wider text-[#94A3B8] mt-3">
          {ch.anime} ·{' '}
          <span style={{ color: moveset.energy.color }}>{moveset.energy.name}</span>
        </div>
        <h3 className="text-2xl sm:text-3xl font-black text-[#F8FAFC] mt-0.5 tracking-tight">
          {ch.name}
        </h3>
        <div
          className="text-xs sm:text-sm font-extrabold mt-1 inline-flex items-center gap-1.5"
          style={{ color: accent }}
        >
          <Zap className="w-4 h-4" />
          <span>{resolvedStage}</span>
          <span className="text-[#94A3B8]">· {moveset.styleLabel}</span>
        </div>

        {/* Unlocked Skills / Bonuses */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4 text-left">
          <div className="rounded-xl bg-[#0B0F17] border border-[#1B1E26] p-2.5">
            <div className="text-[10px] font-black uppercase tracking-wider text-[#38BDF8]">
              Técnica Especial
            </div>
            <div className="text-xs font-black text-[#F1F5F9] mt-0.5">
              {moveset.special.name}
            </div>
            <div className="text-[11px] text-[#94A3B8] mt-0.5 leading-snug">
              {moveset.special.effect}
            </div>
          </div>
          <div className="rounded-xl bg-[#0B0F17] border border-[#1B1E26] p-2.5">
            <div className="text-[10px] font-black uppercase tracking-wider text-[#FACC15]">
              Técnica Definitiva
            </div>
            <div className="text-xs font-black text-[#F1F5F9] mt-0.5">
              {moveset.ultimate.name}
            </div>
            <div className="text-[11px] text-[#94A3B8] mt-0.5 leading-snug">
              {moveset.ultimate.effect}
            </div>
          </div>
        </div>

        <div className="w-full flex flex-col sm:flex-row gap-2 mt-4">
          {onEquipWarrior && (
            <button
              type="button"
              onClick={() => onEquipWarrior(ch.id)}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-gradient-to-br from-[#FACC15] to-[#D97706] text-[#030406] text-xs font-black inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <Swords className="w-4 h-4" />
              Equipar Guerrero
            </button>
          )}
          <button
            type="button"
            onClick={onContinue}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] text-xs font-black inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            {continueLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
