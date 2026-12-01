import { useEffect, useMemo, useState } from 'react';
import {
  getCharacterImageCandidates,
  getPhaseVisualProfile,
} from '../data/characterImages';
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

  const candidates = useMemo(
    () => getCharacterImageCandidates(char.id, phaseVisual.stageName, level),
    [char.id, phaseVisual.stageName, level]
  );

  const [candidateIdx, setCandidateIdx] = useState(0);
  useEffect(() => {
    setCandidateIdx(0);
  }, [char.id, phaseVisual.stageName, level]);

  const resolvedSrc = candidates[candidateIdx] || '';
  const px = SIZE_MAP[size];
  const ringColor = phaseVisual.auraColor || char.auraColor;
  const isTransformed = phaseVisual.stageIndex > 0;
  const cornerRadius = size === 'xs' || size === 'sm' ? 'rounded-xl' : 'rounded-2xl';
  const showPhaseBadge = isTransformed && (size === 'md' || size === 'lg' || size === 'xl');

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
      {resolvedSrc ? (
        <img
          src={resolvedSrc}
          alt={`${char.name} — ${phaseVisual.stageName}`}
          width={px}
          height={px}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => {
            setCandidateIdx((prev) => prev + 1);
          }}
          style={{
            filter: phaseVisual.imageFilter !== 'none' ? phaseVisual.imageFilter : undefined,
          }}
          className="relative z-10 w-full h-full object-cover object-top block"
        />
      ) : (
        <div
          aria-hidden="true"
          className="relative z-10 w-full h-full flex items-center justify-center font-black text-white/90"
          style={{
            background: `radial-gradient(circle at 35% 30%, ${ringColor}55, #07080B 82%)`,
            fontSize: Math.max(11, Math.round(px * 0.36)),
          }}
        >
          {char.name.slice(0, 1).toUpperCase()}
        </div>
      )}

      {isTransformed && phaseVisual.overlayGradient !== 'none' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-20 ${cornerRadius}`}
          style={{ background: phaseVisual.overlayGradient }}
        />
      )}

      {showPhaseBadge && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 right-1 z-30 px-1.5 py-0.5 rounded-md bg-[#05070B]/90 border text-[9px] font-black leading-none tracking-tight tabular-nums"
          style={{
            borderColor: `${ringColor}99`,
            color: ringColor,
            boxShadow: `0 0 8px ${phaseVisual.glowRgba}`,
          }}
        >
          F{phaseVisual.phaseNumber}
        </span>
      )}

      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-30 ${cornerRadius} ring-1 ring-inset ring-white/15`}
      />
    </div>
  );
}
