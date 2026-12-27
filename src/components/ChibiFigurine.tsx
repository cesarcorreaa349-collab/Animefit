import type { Ref } from 'react';
import type { MiniPetDef } from '../data/petsCatalog';
import type { ChibiVisualProfile } from '../data/roomVisualCatalog';
import type { FighterRoleKind } from '../three/chibiBuilder3D';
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
  isElite?: boolean;
  isEnemyPet?: boolean;
  enemyPetRole?: 'harasser' | 'support' | 'flanker';
  enemyRole?: FighterRoleKind;
  bossPhase2?: boolean;
  isGoldenChest?: boolean;
  isBossClone?: boolean;
  bossShieldHits?: number;
  bossShieldMax?: number;
  wrapRef?: Ref<HTMLDivElement>;
  hpFillRef?: Ref<HTMLDivElement>;
  phase2BadgeRef?: Ref<HTMLSpanElement>;
}

export function ChibiHudBadge({
  levelLabel,
  initialHpPct,
  isPlayer,
  isBoss = false,
  isElite = false,
  isEnemyPet = false,
  enemyPetRole,
  enemyRole,
  bossPhase2 = false,
  isGoldenChest = false,
  isBossClone = false,
  bossShieldHits = 0,
  wrapRef,
  hpFillRef,
  phase2BadgeRef,
}: ChibiHudBadgeProps) {
  const clampedHp = Math.max(0, Math.min(100, Math.round(initialHpPct * 100)));
  const isEliteMob = !isPlayer && !isBoss && !isEnemyPet && isElite;
  const isShooter = !isPlayer && !isBoss && !isEnemyPet && enemyRole === 'shooter';
  const isDasher = !isPlayer && !isBoss && !isEnemyPet && enemyRole === 'dasher';
  const isChaser = !isPlayer && !isBoss && !isEnemyPet && enemyRole === 'chaser';

  const labelColor = isGoldenChest
    ? '#FDE047'
    : isBoss
    ? '#FCA5A5'
    : isPlayer
    ? '#FEF08A'
    : isEnemyPet
    ? enemyPetRole === 'support'
      ? '#6EE7B7'
      : enemyPetRole === 'flanker'
      ? '#FDBA74'
      : '#FCA5A5'
    : isEliteMob
    ? '#FDE047'
    : isShooter
    ? '#E9D5FF'
    : isDasher
    ? '#FDE68A'
    : '#FECDD3';

  const prefixIcon = isGoldenChest
    ? '💰 '
    : isBossClone
    ? '🪞 '
    : isBoss
    ? '👑 '
    : isEnemyPet
    ? '🐾 '
    : isEliteMob
    ? '★ '
    : isShooter
    ? '✦ '
    : isDasher
    ? '⚡ '
    : isChaser
    ? '⚔ '
    : '';

  const barBorder = isGoldenChest
    ? '1px solid rgba(250,204,21,0.95)'
    : isPlayer
    ? '1px solid rgba(52,211,153,0.6)'
    : isBoss
    ? '1px solid rgba(248,113,113,0.8)'
    : isEnemyPet
    ? enemyPetRole === 'support'
      ? '1px solid rgba(52,211,153,0.8)'
      : enemyPetRole === 'flanker'
      ? '1px solid rgba(251,146,60,0.82)'
      : '1px solid rgba(230,33,41,0.82)'
    : isEliteMob
    ? '1px solid rgba(250,204,21,0.88)'
    : isShooter
    ? '1px solid rgba(192,132,252,0.72)'
    : isDasher
    ? '1px solid rgba(251,191,36,0.72)'
    : '1px solid rgba(251,113,133,0.68)';

  const barGradient = isGoldenChest
    ? 'linear-gradient(90deg, #CA8A04, #FACC15, #FEF08A)'
    : isPlayer
    ? 'linear-gradient(90deg, #059669, #34D399)'
    : isBoss
    ? 'linear-gradient(90deg, #DC2626, #F97316, #FACC15)'
    : isEnemyPet
    ? enemyPetRole === 'support'
      ? 'linear-gradient(90deg, #059669, #34D399)'
      : enemyPetRole === 'flanker'
      ? 'linear-gradient(90deg, #EA580C, #FB923C)'
      : 'linear-gradient(90deg, #B91C1C, #E62129)'
    : isEliteMob
    ? 'linear-gradient(90deg, #E11D48, #F59E0B, #FACC15)'
    : isShooter
    ? 'linear-gradient(90deg, #9333EA, #C084FC)'
    : isDasher
    ? 'linear-gradient(90deg, #D97706, #FBBF24)'
    : 'linear-gradient(90deg, #E11D48, #FB7185)';

  return (
    <div
      ref={wrapRef}
      className="pointer-events-none absolute top-0 left-0 flex flex-col items-center gap-0.5 will-change-transform"
      style={{ display: 'none' }}
    >
      <div className="flex items-center gap-1 whitespace-nowrap rounded-full border border-white/15 bg-[#050811]/75 px-1.5 py-[1px] shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
        <span
          className="text-[9.5px] font-black leading-none tracking-tight tabular-nums"
          style={{
            color: labelColor,
            textShadow: '0 1px 2px #020617',
          }}
        >
          {`${prefixIcon}${levelLabel}`}
        </span>
        {isBoss && bossShieldHits > 0 && (
          <span
            className="text-[8px] font-black text-sky-300 uppercase tracking-tight"
            style={{
              textShadow: '0 1px 2px #020617, 0 0 6px rgba(56,189,248,0.8)',
            }}
          >
            🛡️×{bossShieldHits}
          </span>
        )}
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
        className="relative rounded-full overflow-hidden shadow-[0_2px_8px_rgba(0,0,0,0.92)]"
        style={{
          width: isBoss ? 84 : isEnemyPet ? 42 : isEliteMob ? 58 : isPlayer ? 54 : 50,
          height: isBoss ? 8 : isEnemyPet ? 5 : isEliteMob ? 6.5 : isPlayer ? 6.5 : 6,
          backgroundColor: '#04060D',
          border: barBorder,
          boxShadow: isBoss
            ? '0 0 12px rgba(249,115,22,0.55), 0 2px 6px rgba(0,0,0,0.9)'
            : isEliteMob
            ? '0 0 9px rgba(250,204,21,0.45), 0 2px 6px rgba(0,0,0,0.9)'
            : '0 2px 6px rgba(0,0,0,0.88)',
        }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 rounded-full"
          style={{
            width: `${clampedHp}%`,
            background: isPlayer
              ? 'linear-gradient(90deg, rgba(250,204,21,0.85), rgba(254,240,138,0.95))'
              : 'linear-gradient(90deg, rgba(251,146,60,0.9), rgba(254,226,226,0.92))',
            transition: 'width 520ms cubic-bezier(0.22, 1, 0.36, 1) 110ms',
          }}
        />
        <div
          ref={hpFillRef}
          className={`relative h-full rounded-full transition-[width] duration-75 ${
            isBoss ? 'af-boss-hp-shimmer' : ''
          }`}
          style={{
            width: `${clampedHp}%`,
            background: isBoss
              ? 'linear-gradient(90deg, #DC2626, #F97316, #FACC15, #F97316, #DC2626)'
              : barGradient,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[38%] rounded-t-full bg-white/25"
        />
      </div>
    </div>
  );
}

export type { MiniPetDef, ChibiVisualProfile, AnimeAccessoryDef };
