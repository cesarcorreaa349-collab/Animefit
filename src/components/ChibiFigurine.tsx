import { useEffect, useMemo, useState, type Ref } from 'react';
import type { MiniPetDef } from '../data/petsCatalog';
import {
  getCharacterSpriteCandidates,
  isDedicatedChibiAssetUrl,
  type ChibiVisualProfile,
} from '../data/roomVisualCatalog';
import type { AnimeAccessoryDef } from '../types/animefit';

export interface ChibiFigurineProps {
  charId: string;
  name: string;
  stageName?: string;
  stageIndex?: number;
  effectiveLevel?: number;
  profile: ChibiVisualProfile;
  radius: number;
  levelLabel: string;
  initialHpPct: number;
  isPlayer: boolean;
  isBoss?: boolean;
  bossPhase2?: boolean;
  equippedAccessories?: AnimeAccessoryDef[];
  shieldCharges?: number;
  containerRef?: Ref<HTMLDivElement>;
  bodyRef?: Ref<HTMLDivElement>;
  shadowRef?: Ref<HTMLDivElement>;
  flashRef?: Ref<HTMLDivElement>;
  auraRef?: Ref<HTMLDivElement>;
  hpFillRef?: Ref<HTMLDivElement>;
  phase2BadgeRef?: Ref<HTMLSpanElement>;
}

function getPhaseVisualAuraFilter(
  profile: ChibiVisualProfile,
  stageName: string,
  isPlayer: boolean,
  isBoss?: boolean
): string {
  const aura = profile.auraColor || '#38BDF8';
  const stageLo = stageName.toLowerCase();
  const baseShadow = isBoss
    ? `drop-shadow(0 8px 12px rgba(0,0,0,0.72)) drop-shadow(0 0 14px ${aura}cc)`
    : isPlayer
    ? `drop-shadow(0 7px 10px rgba(0,0,0,0.68)) drop-shadow(0 0 11px ${aura}bb)`
    : `drop-shadow(0 6px 9px rgba(0,0,0,0.64)) drop-shadow(0 0 7px ${aura}77)`;

  if (!isPlayer) return baseShadow;
  if (stageLo.includes('blue') || stageLo.includes('ego')) {
    return `${baseShadow} saturate(1.16) hue-rotate(-14deg)`;
  }
  if (stageLo.includes('dios') || stageLo.includes('kaioken') || stageLo.includes('gear')) {
    return `${baseShadow} saturate(1.14)`;
  }
  if (stageLo.includes('ultra instinto') || stageLo.includes('nika') || stageLo.includes('quinto')) {
    return `${baseShadow} brightness(1.08) contrast(1.06)`;
  }
  return baseShadow;
}

export function ChibiFigurine({
  charId,
  name,
  stageName = '',
  stageIndex = 0,
  effectiveLevel = 1,
  profile,
  radius,
  levelLabel,
  initialHpPct,
  isPlayer,
  isBoss = false,
  bossPhase2 = false,
  equippedAccessories = [],
  shieldCharges = 0,
  containerRef,
  bodyRef,
  shadowRef,
  flashRef,
  auraRef,
  hpFillRef,
  phase2BadgeRef,
}: ChibiFigurineProps) {
  const candidates = useMemo(
    () =>
      getCharacterSpriteCandidates(
        charId,
        profile,
        isBoss,
        stageIndex,
        stageName,
        effectiveLevel
      ),
    [charId, profile, isBoss, stageIndex, stageName, effectiveLevel]
  );
  const [candIdx, setCandIdx] = useState(0);
  const [allFailed, setAllFailed] = useState(false);

  useEffect(() => {
    setCandIdx(0);
    setAllFailed(false);
  }, [candidates]);

  const activeSrc = candidates[candIdx];
  const isDedicatedChibi = isDedicatedChibiAssetUrl(activeSrc);
  const spriteSize = isBoss ? Math.round(radius * 3.55) : Math.round(radius * 3.25);
  const auraColor = bossPhase2 ? '#EF4444' : profile.auraColor || '#38BDF8';
  const imgFilter = useMemo(
    () => getPhaseVisualAuraFilter(profile, stageName, isPlayer, isBoss),
    [profile, stageName, isPlayer, isBoss]
  );
  const clampedHp = Math.max(0, Math.min(100, Math.round(initialHpPct * 100)));

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute top-0 left-0 will-change-transform"
      style={{
        width: 0,
        height: 0,
      }}
    >
      {/* 3D Soft Ground Contact Shadow */}
      <div
        ref={shadowRef}
        className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          left: 0,
          top: Math.round(radius * 0.72),
          width: Math.round(spriteSize * 0.78),
          height: Math.round(radius * 0.85),
          background:
            'radial-gradient(ellipse at center, rgba(2,6,23,0.72) 0%, rgba(2,6,23,0.34) 55%, rgba(2,6,23,0) 76%)',
        }}
      />

      {/* Ground Energy Aura Ring */}
      <div
        ref={auraRef}
        className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full chibi-aura-spin"
        style={{
          left: 0,
          top: Math.round(radius * 0.52),
          width: Math.round(spriteSize * (isBoss ? 1.02 : 0.88)),
          height: Math.round(radius * (isBoss ? 1.15 : 1.0)),
          background: `radial-gradient(ellipse at center, ${auraColor}44 0%, ${auraColor}18 55%, transparent 75%)`,
          boxShadow: isPlayer || isBoss ? `0 0 18px ${auraColor}55` : undefined,
        }}
      />

      {/* Shield Dome Indicator */}
      {isPlayer && shieldCharges > 0 && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-sky-300/70"
          style={{
            left: 0,
            top: -Math.round(radius * 0.2),
            width: Math.round(spriteSize * 1.08),
            height: Math.round(spriteSize * 1.08),
            background:
              'radial-gradient(circle at 35% 30%, rgba(186,230,253,0.18), rgba(56,189,248,0.06) 65%, transparent 80%)',
            boxShadow: 'inset 0 0 14px rgba(56,189,248,0.45)',
          }}
        />
      )}

      {/* Main 3D Animated Chibi Body */}
      <div
        ref={bodyRef}
        className="absolute -translate-x-1/2 will-change-transform"
        style={{
          left: 0,
          bottom: -Math.round(radius * 0.68),
          width: spriteSize,
          height: spriteSize,
        }}
      >
        {/* Vertical Energy Aura Flame Halo Behind Figure */}
        {(isPlayer || isBoss || profile.hover || profile.backGear !== 'none') && (
          <div
            className="absolute inset-x-1 -inset-y-1 rounded-full chibi-idle-bob"
            style={{
              background: `radial-gradient(ellipse at 50% 62%, ${auraColor}55 0%, ${auraColor}20 45%, transparent 74%)`,
              filter: 'blur(3px)',
            }}
          />
        )}

        {/* Dedicated Chibi 3D PNG/WebP OR 3D Chibi Figurine Standee Using Real Character Artwork */}
        {!allFailed ? (
          isDedicatedChibi ? (
            <img
              src={activeSrc}
              alt={name}
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => {
                if (candIdx + 1 < candidates.length) {
                  setCandIdx((prev) => prev + 1);
                } else {
                  setAllFailed(true);
                }
              }}
              className="relative w-full h-full object-contain select-none chibi-idle-bob"
              style={{
                filter: imgFilter,
              }}
            />
          ) : (
            <div className="relative w-full h-full flex flex-col items-center justify-end chibi-idle-bob select-none">
              {/* Large 3D Sculpted Chibi Head Sphere with Real Character Artwork */}
              <div
                className="relative rounded-full overflow-hidden"
                style={{
                  width: Math.round(spriteSize * 0.78),
                  height: Math.round(spriteSize * 0.78),
                  border: `2px solid ${auraColor}`,
                  boxShadow: `0 6px 12px rgba(2,6,23,0.8), 0 0 14px ${auraColor}88, inset 0 2px 6px rgba(255,255,255,0.45)`,
                  background: `radial-gradient(circle at 30% 25%, ${auraColor}44, #0F172A 85%)`,
                }}
              >
                <img
                  src={activeSrc}
                  alt={name}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() => {
                    if (candIdx + 1 < candidates.length) {
                      setCandIdx((prev) => prev + 1);
                    } else {
                      setAllFailed(true);
                    }
                  }}
                  className="w-full h-full object-cover object-top scale-110"
                  style={{
                    filter: isPlayer ? 'contrast(1.06) saturate(1.1)' : 'contrast(1.04)',
                  }}
                />
                {/* 3D Studio Top Specular Sheen & Chin Shading */}
                <div
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle at 32% 20%, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 36%, rgba(2,6,23,0.36) 100%)',
                  }}
                />
              </div>
              {/* Compact 3D Sculpted Chibi Torso Pedestal Matching Character Colors */}
              <div
                className="-mt-1.5 rounded-t-xl rounded-b-lg"
                style={{
                  width: Math.round(spriteSize * 0.52),
                  height: Math.round(spriteSize * 0.28),
                  background: `linear-gradient(155deg, ${profile.secondaryColor}cc 0%, ${profile.primaryColor} 52%, #090D16 100%)`,
                  border: `1.5px solid ${auraColor}aa`,
                  boxShadow: `0 5px 8px rgba(2,6,23,0.82), inset 0 2px 3px rgba(255,255,255,0.35)`,
                }}
              />
            </div>
          )
        ) : (
          <div
            className="relative w-full h-full rounded-full flex items-center justify-center font-black text-white text-sm shadow-xl chibi-idle-bob"
            style={{
              background: `radial-gradient(circle at 35% 28%, #FFFFFF44, ${profile.primaryColor} 58%, #0F172A 100%)`,
              boxShadow: `0 6px 14px rgba(0,0,0,0.6), 0 0 14px ${auraColor}77`,
            }}
          >
            {name.slice(0, 2).toUpperCase()}
          </div>
        )}

        {/* Hit Impact Flash Overlay */}
        <div
          ref={flashRef}
          className="absolute inset-1 rounded-full opacity-0 transition-opacity duration-75"
          style={{
            background:
              'radial-gradient(circle, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.35) 55%, transparent 78%)',
          }}
        />

        {/* Equipped Accessories Subtle Orbiting Relics on Player */}
        {isPlayer && equippedAccessories.length > 0 && (
          <div className="absolute -inset-1 pointer-events-none">
            {equippedAccessories.slice(0, 4).map((acc, idx) => {
              const positions = [
                { left: '-4px', top: '12%' },
                { right: '-4px', top: '12%' },
                { left: '-6px', bottom: '18%' },
                { right: '-6px', bottom: '18%' },
              ];
              const pos = positions[idx % positions.length];
              return (
                <span
                  key={acc.id}
                  className="absolute w-4 h-4 rounded-full flex items-center justify-center text-[9px] shadow-md"
                  style={{
                    ...pos,
                    background: `radial-gradient(circle at 30% 30%, #FFFFFF55, ${acc.accentColor || '#2DD4BF'}aa 65%, #020617 100%)`,
                    boxShadow: `0 0 6px ${acc.accentColor || '#2DD4BF'}`,
                  }}
                >
                  {acc.icon}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Level Label + HP Bar Above Figurine */}
      <div
        className="absolute -translate-x-1/2 flex flex-col items-center gap-0.5"
        style={{
          left: 0,
          bottom: Math.round(spriteSize - radius * 0.56),
        }}
      >
        <div className="flex items-center gap-1 whitespace-nowrap">
          <span
            className="text-[9px] font-black leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums"
            style={{
              color: isBoss ? '#FCA5A5' : isPlayer ? '#FEF08A' : '#E2E8F0',
            }}
          >
            {isBoss ? `👑 ${levelLabel}` : levelLabel}
          </span>
          {isBoss && (
            <span
              ref={phase2BadgeRef}
              className="text-[8px] font-black text-rose-300 uppercase tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
              style={{ display: bossPhase2 ? 'inline' : 'none' }}
            >
              FASE 2
            </span>
          )}
        </div>

        <div
          className="rounded-full overflow-hidden shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
          style={{
            width: isBoss ? 68 : isPlayer ? 42 : 36,
            height: isBoss ? 7 : 5,
            backgroundColor: '#05070C',
            border: '1px solid rgba(15,23,42,0.95)',
          }}
        >
          <div
            ref={hpFillRef}
            className="h-full rounded-full transition-[width] duration-75"
            style={{
              width: `${clampedHp}%`,
              background: isPlayer
                ? 'linear-gradient(90deg, #10B981, #34D399)'
                : isBoss
                ? 'linear-gradient(90deg, #DC2626, #F97316)'
                : 'linear-gradient(90deg, #EF4444, #FB7185)',
            }}
          />
        </div>
      </div>
    </div>
  );
}

export interface ChibiPetFigurineProps {
  pet: MiniPetDef;
  containerRef?: Ref<HTMLDivElement>;
  bodyRef?: Ref<HTMLDivElement>;
  flashRef?: Ref<HTMLDivElement>;
  shockwaveRef?: Ref<HTMLDivElement>;
}

export function ChibiPetFigurine({
  pet,
  containerRef,
  bodyRef,
  flashRef,
  shockwaveRef,
}: ChibiPetFigurineProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute top-0 left-0 will-change-transform"
      style={{ width: 0, height: 0 }}
    >
      {/* Expanding Ability Shockwave Ring */}
      <div
        ref={shockwaveRef}
        className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
        style={{
          left: 0,
          top: 0,
          width: 112,
          height: 112,
          border: `3px solid ${pet.accentColor}`,
          boxShadow: `0 0 18px ${pet.accentColor}99, inset 0 0 12px ${pet.secondaryColor}66`,
        }}
      />

      {/* Ground Shadow */}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          left: 0,
          top: 14,
          width: 26,
          height: 10,
          background:
            'radial-gradient(ellipse at center, rgba(2,6,23,0.68) 0%, transparent 75%)',
        }}
      />

      {/* Orbital Glow */}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          left: 0,
          top: -2,
          width: 34,
          height: 34,
          background: `radial-gradient(circle, ${pet.accentColor}55 0%, transparent 72%)`,
        }}
      />

      {/* Floating Pet Chibi Figurine */}
      <div
        ref={bodyRef}
        className="absolute -translate-x-1/2 -translate-y-1/2 w-9 h-9 will-change-transform"
        style={{ left: 0, top: -6 }}
      >
        {!imgFailed ? (
          <img
            src={pet.spritePath}
            alt={pet.name}
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain chibi-pet-float select-none"
            style={{
              filter: `drop-shadow(0 5px 8px rgba(0,0,0,0.68)) drop-shadow(0 0 8px ${pet.accentColor}aa)`,
            }}
          />
        ) : (
          <div
            className="w-full h-full rounded-full flex items-center justify-center text-[10px] font-black text-white chibi-pet-float"
            style={{
              background: `radial-gradient(circle at 35% 30%, #FFFFFF55, ${pet.accentColor} 65%, #0F172A 100%)`,
            }}
          >
            {pet.name.slice(0, 2).toUpperCase()}
          </div>
        )}

        <div
          ref={flashRef}
          className="absolute inset-0 rounded-full opacity-0 transition-opacity duration-75"
          style={{
            background: `radial-gradient(circle, #FFFFFF 0%, ${pet.accentColor}aa 60%, transparent 80%)`,
          }}
        />
      </div>
    </div>
  );
}
