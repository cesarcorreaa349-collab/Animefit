import type { Ref } from 'react';
import type { MiniPetDef } from '../data/petsCatalog';
import type { ChibiVisualProfile } from '../data/roomVisualCatalog';
import type { AnimeAccessoryDef } from '../types/animefit';

// Minimal projected screen-space HUD badge & HP bar for 3D Chibi entities.
// All 3D figurine geometry, lighting, sprites and shadows are rendered in Three.js
// via src/three/chibiBuilder3D.ts & src/three/arenaScene3D.ts (no 2D portrait circles).

export interface ChibiHudBadgeProps {
  name: string;
  levelLabel: string;
  initialHpPct: number;
  isPlayer: boolean;
  isBoss?: boolean;
  bossPhase2?: boolean;
  wrapRef?: Ref<HTMLDivElement>;
  hpFillRef?: Ref<HTMLDivElement>;
  phase2BadgeRef?: Ref<HTMLSpanElement>;
}

export function ChibiHudBadge({
  levelLabel,
  initialHpPct,
  isPlayer,
  isBoss = false,
  bossPhase2 = false,
  wrapRef,
  hpFillRef,
  phase2BadgeRef,
}: ChibiHudBadgeProps) {
  const clampedHp = Math.max(0, Math.min(100, Math.round(initialHpPct * 100)));

  return (
    <div
      ref={wrapRef}
      className="pointer-events-none absolute top-0 left-0 flex flex-col items-center gap-0.5 will-change-transform"
      style={{ display: 'none' }}
    >
      <div className="flex items-center gap-1 whitespace-nowrap">
        <span
          className="text-[10px] font-black leading-none tracking-tight tabular-nums"
          style={{
            color: isBoss ? '#FCA5A5' : isPlayer ? '#FEF08A' : '#F8FAFC',
            textShadow:
              '0 1px 2px #020617, 0 -1px 2px #020617, 1px 0 2px #020617, -1px 0 2px #020617',
          }}
        >
          {isBoss ? `👑 ${levelLabel}` : levelLabel}
        </span>
        {isBoss && (
          <span
            ref={phase2BadgeRef}
            className="text-[8px] font-black text-rose-300 uppercase tracking-tight"
            style={{
              display: bossPhase2 ? 'inline' : 'none',
              textShadow: '0 1px 2px #020617, 0 0 6px rgba(239,68,68,0.8)',
            }}
          >
            FASE 2
          </span>
        )}
      </div>

      <div
        className="rounded-full overflow-hidden shadow-[0_2px_6px_rgba(0,0,0,0.92)]"
        style={{
          width: isBoss ? 68 : isPlayer ? 46 : 38,
          height: isBoss ? 6.5 : 5,
          backgroundColor: '#030509',
          border: isPlayer
            ? '1px solid rgba(52,211,153,0.55)'
            : isBoss
            ? '1px solid rgba(248,113,113,0.7)'
            : '1px solid rgba(15,23,42,0.95)',
        }}
      >
        <div
          ref={hpFillRef}
          className="h-full rounded-full transition-[width] duration-75"
          style={{
            width: `${clampedHp}%`,
            background: isPlayer
              ? 'linear-gradient(90deg, #059669, #34D399)'
              : isBoss
              ? 'linear-gradient(90deg, #DC2626, #F97316, #FACC15)'
              : 'linear-gradient(90deg, #E11D48, #FB7185)',
          }}
        />
      </div>
    </div>
  );
}

export type { MiniPetDef, ChibiVisualProfile, AnimeAccessoryDef };
