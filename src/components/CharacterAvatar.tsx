import { useMemo, useState } from 'react';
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
  xs: 28,
  sm: 44,
  md: 64,
  lg: 92,
  xl: 120,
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
    () => getPhaseVisualProfile(charId, stageName, level),
    [charId, stageName, level]
  );
  const candidates = useMemo(
    () => getCharacterImageCandidates(charId, stageName, level),
    [charId, stageName, level]
  );
  const candidatesKey = candidates.join('|');
  const px = SIZE_MAP[size];

  const [resolvedState, setResolvedState] = useState<{
    key: string;
    idx: number;
  }>({
    key: candidatesKey,
    idx: 0,
  });

  // Reset synchronously during render whenever charId, stageName, or level changes
  const candidateIdx =
    resolvedState.key === candidatesKey ? resolvedState.idx : 0;

  const currentSrc =
    candidateIdx < candidates.length ? candidates[candidateIdx] : null;
  const ringColor = phaseVisual.auraColor || char.auraColor;
  const isExactPhaseAsset = Boolean(
    currentSrc && currentSrc.includes('/assets/chibi/phases/')
  );
  const isTransformed = phaseVisual.stageIndex > 0;
  const showFallbackPhaseAura = isTransformed && !isExactPhaseAsset;

  const boxShadowValue =
    size === 'xl' || size === 'lg'
      ? `0 0 ${isTransformed ? 28 : 18}px ${phaseVisual.glowRgba}${
          showFallbackPhaseAura
            ? `, inset 0 0 18px ${phaseVisual.glowRgba}`
            : ''
        }`
      : isTransformed
      ? `0 0 ${size === 'md' ? 16 : 10}px ${phaseVisual.glowRgba}`
      : undefined;

  return (
    <div
      style={{
        width: px,
        height: px,
        borderColor: isTransformed ? ringColor : `${ringColor}B3`,
        background: phaseVisual.backdropGradient,
        boxShadow: boxShadowValue,
      }}
      className={`relative rounded-full overflow-hidden border-2 shrink-0 select-none ${
        showFallbackPhaseAura && (size === 'lg' || size === 'xl' || size === 'md')
          ? 'aura-pulse'
          : ''
      } ${className}`}
      title={`${char.name} · Fase ${phaseVisual.phaseNumber}: ${phaseVisual.stageName} (${char.anime})`}
    >
      {currentSrc ? (
        <img
          key={`${candidatesKey}_${candidateIdx}`}
          src={currentSrc}
          alt={`${char.name} — ${phaseVisual.stageName}`}
          width={px}
          height={px}
          referrerPolicy="no-referrer"
          loading={size === 'xl' || size === 'lg' ? 'eager' : 'lazy'}
          decoding="async"
          onError={() =>
            setResolvedState((prev) => ({
              key: candidatesKey,
              idx: (prev.key === candidatesKey ? prev.idx : 0) + 1,
            }))
          }
          style={
            showFallbackPhaseAura && phaseVisual.imageFilter !== 'none'
              ? { filter: phaseVisual.imageFilter }
              : undefined
          }
          className="relative z-10 w-full h-full object-cover object-top block transition-transform duration-300"
        />
      ) : (
        <div
          className="relative z-10 w-full h-full flex items-center justify-center font-black text-[#F1F5F9]"
          style={{
            background: `radial-gradient(circle at 35% 30%, ${ringColor}55, #07080B 78%)`,
            fontSize: Math.max(12, Math.round(px * 0.4)),
          }}
        >
          {char.name.slice(0, 1).toUpperCase()}
        </div>
      )}

      {showFallbackPhaseAura && phaseVisual.overlayGradient !== 'none' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-full"
          style={{ background: phaseVisual.overlayGradient }}
        />
      )}

      {showFallbackPhaseAura && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[2px] z-20 rounded-full border opacity-75"
          style={{ borderColor: ringColor }}
        />
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 rounded-full ring-1 ring-inset ring-white/20"
      />
    </div>
  );
}
