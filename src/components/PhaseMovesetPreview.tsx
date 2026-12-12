import { Flame, Shield, Sparkles, Swords } from 'lucide-react';
import type { PhaseMoveset } from '../types/animefit';

interface PhaseMovesetPreviewProps {
  moveset: PhaseMoveset;
  compact?: boolean;
  stageIndex?: number;
}

export function PhaseMovesetPreview({
  moveset,
  compact = false,
  stageIndex = 0,
}: PhaseMovesetPreviewProps) {
  const energy = moveset.energy;
  const phaseDmgBonusPct = Math.max(0, stageIndex) * 5;
  const phaseSpdBonusPct = Math.round(Math.max(0, stageIndex) * 2.5);
  const slots = [
    {
      key: 'physical',
      slotLabel: `Ataque físico · +30% ${energy.shortName}`,
      name: moveset.physical.name,
      effect: moveset.physical.effect,
      icon: Swords,
      accent: '#FCA5A5',
    },
    {
      key: 'special',
      slotLabel: `Técnica especial · 40% ${energy.shortName}`,
      name: moveset.special.name,
      effect: moveset.special.effect,
      icon: Sparkles,
      accent: moveset.accentColor || '#FACC15',
    },
    {
      key: 'guard',
      slotLabel: `Defensa · ${energy.chargeLabel} (+20%)`,
      name: moveset.guard.name,
      effect: moveset.guard.effect,
      icon: Shield,
      accent: '#22C55E',
    },
    {
      key: 'ultimate',
      slotLabel: `Definitiva · 100% ${energy.shortName}`,
      name: moveset.ultimate.name,
      effect: moveset.ultimate.effect,
      icon: Flame,
      accent: '#F97316',
    },
  ];

  return (
    <div className={compact ? 'pt-3 border-t border-[#1B1E26]' : 'pt-4 border-t border-[#1B1E26]'}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 mb-2.5 text-left">
        <div className="text-xs font-extrabold text-[#F1F5F9] flex flex-wrap items-center gap-1.5">
          <span>
            Movimientos de Fase ·{' '}
            <span style={{ color: moveset.accentColor }}>{moveset.stageName}</span>
          </span>
          {phaseDmgBonusPct > 0 && (
            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#140F04] border border-amber-400/50 text-amber-200 tabular-nums">
              +{phaseDmgBonusPct}% Poder · +{phaseSpdBonusPct}% Vel.
            </span>
          )}
        </div>
        <div className="text-[11px] font-semibold text-[#8A92A2]">
          {moveset.styleLabel} ·{' '}
          <span className="font-bold" style={{ color: energy.color }}>
            {energy.name}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
        {slots.map((slot) => {
          const Icon = slot.icon;
          return (
            <div
              key={slot.key}
              className="flex items-start gap-2.5 rounded-xl bg-[#07080B] border border-[#1B1E26] px-3 py-2"
            >
              <Icon
                className="w-4 h-4 shrink-0 mt-0.5"
                style={{ color: slot.accent }}
              />
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#8A92A2] leading-tight">
                  {slot.slotLabel}
                </div>
                <div className="text-xs font-extrabold text-[#F1F5F9] truncate mt-0.5">
                  {slot.name}
                </div>
                {!compact && (
                  <div className="text-[11px] text-[#8A92A2] leading-snug mt-0.5">
                    {slot.effect}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
