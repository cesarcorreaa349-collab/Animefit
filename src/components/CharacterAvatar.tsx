import { useMemo } from 'react';
import {
  getKnownChibiAssetForPhase,
  getPhaseVisualProfile,
} from '../data/characterImages';
import {
  useChibi3DSnapshot,
  type ChibiSnapshotPreset,
} from '../three/chibiStudioRenderer';
import { getCharacterById } from '../utils/animefit';

interface CharacterAvatarProps {
  charId: string;
  stageName?: string;
  level?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: 30,
  sm: 46,
  md: 64,
  lg: 94,
  xl: 124,
};

export function CharacterAvatar({
  charId,
  stageName,
  level,
  size = 'md',
  className = '',
}: CharacterAvatarProps) {
  const char = getCharacterById(charId);
  const phaseVisual = useMemo(
    () => getPhaseVisualProfile(char.id, stageName, level),
    [char.id, stageName, level]
  );

  const exactLocalAsset = useMemo(
    () => getKnownChibiAssetForPhase(char.id, phaseVisual.stageIndex, false),
    [char.id, phaseVisual.stageIndex]
  );

  const preset: ChibiSnapshotPreset =
    size === 'lg' || size === 'xl' ? 'full' : 'bust';

  const studio3DSnapshot = useChibi3DSnapshot(
    !exactLocalAsset,
    char.id,
    phaseVisual.stageIndex,
    phaseVisual.stageName,
    level ?? 1,
    phaseVisual.auraColor,
    preset
  );

  const resolvedSrc = exactLocalAsset || studio3DSnapshot;
  const px = SIZE_MAP[size];
  const ringColor = phaseVisual.auraColor || char.auraColor;
  const isTransformed = phaseVisual.stageIndex > 0;
  const cornerRadius = size === 'xs' || size === 'sm' ? 'rounded-xl' : 'rounded-2xl';

  const boxShadowValue =
    size === 'xl' || size === 'lg'
      ? `0 0 ${isTransformed ? 26 : 16}px ${phaseVisual.glowRgba}`
      : isTransformed
      ? `0 0 ${size === 'md' ? 14 : 9}px ${phaseVisual.glowRgba}`
      : undefined;

  return (
    <div
      style={{
        width: px,
        height: px,
        borderColor: isTransformed ? ringColor : `${ringColor}80`,
        background: phaseVisual.backdropGradient,
        boxShadow: boxShadowValue,
      }}
      className={`relative ${cornerRadius} overflow-hidden border-2 shrink-0 select-none flex items-center justify-center ${className}`}
      title={`${char.name} · Fase ${phaseVisual.phaseNumber}: ${phaseVisual.stageName} (${char.anime})`}
    >
      {/* Subtle 3D studio floor glow beneath figurine */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1 bottom-0.5 h-1/4 rounded-full opacity-55"
        style={{
          background: `radial-gradient(ellipse at center, ${ringColor}66 0%, transparent 75%)`,
        }}
      />

      {resolvedSrc ? (
        <img
          src={resolvedSrc}
          alt={`${char.name} — ${phaseVisual.stageName} (Chibi 3D)`}
          width={px}
          height={px}
          decoding="async"
          style={{
            filter: isTransformed
              ? `drop-shadow(0 0 ${size === 'xl' || size === 'lg' ? 10 : 5}px ${phaseVisual.glowRgba})`
              : 'drop-shadow(0 3px 5px rgba(0,0,0,0.65))',
          }}
          className={`relative z-10 w-full h-full object-contain block ${
            size === 'xs' ? 'p-0.5' : 'p-1'
          }`}
        />
      ) : (
        <div
          aria-hidden="true"
          className="relative z-10 w-3/4 h-3/4 rounded-xl flex items-center justify-center font-black text-white/90"
          style={{
            background: `radial-gradient(circle at 35% 30%, ${ringColor}55, #07080B 82%)`,
            fontSize: Math.max(11, Math.round(px * 0.36)),
          }}
        >
          {char.name.slice(0, 1).toUpperCase()}
        </div>
      )}

      {isTransformed && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-[2px] z-20 ${cornerRadius} border opacity-55`}
          style={{ borderColor: ringColor }}
        />
      )}

      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-30 ${cornerRadius} ring-1 ring-inset ring-white/15`}
      />
    </div>
  );
}
