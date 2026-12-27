import { useEffect, useMemo, useState } from 'react';
import {
  getCharacterImageCandidates,
  getPhaseVisualProfile,
} from '../data/characterImages';
import { getProfileFrameVisual } from '../data/streakRewards';
import { getCharacterById } from '../utils/animefit';

export type CharacterAvatarPose = 'idle' | 'charge' | 'attack' | 'guard' | 'hit' | 'victory';
export type CharacterAuraStyle = 'auto' | 'flame' | 'electric' | 'ki' | 'petals' | 'none';

interface CharacterAvatarProps {
  charId: string;
  stageName?: string;
  level?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  frameId?: string | null;
  className?: string;
  pose?: CharacterAvatarPose;
  auraStyle?: CharacterAuraStyle;
  showContactShadow?: boolean;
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
  frameId,
  className = '',
  pose,
  auraStyle = 'none',
  showContactShadow = false,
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
  const frameVisual = useMemo(() => getProfileFrameVisual(frameId), [frameId]);
  const cornerRadius = size === 'xs' || size === 'sm' ? 'rounded-xl' : 'rounded-2xl';
  const showPhaseBadge = isTransformed && (size === 'md' || size === 'lg' || size === 'xl');
  const showFrameBadge =
    Boolean(frameVisual?.badgeIcon) &&
    (size === 'sm' || size === 'md' || size === 'lg' || size === 'xl');

  const resolvedAuraKind =
    auraStyle === 'auto'
      ? !isTransformed
        ? 'none'
        : phaseVisual.stageIndex % 4 === 1
        ? 'flame'
        : phaseVisual.stageIndex % 4 === 2
        ? 'electric'
        : phaseVisual.stageIndex % 4 === 3
        ? 'ki'
        : 'petals'
      : auraStyle;

  const auraClass =
    resolvedAuraKind === 'flame'
      ? 'af-avatar-aura-flame'
      : resolvedAuraKind === 'electric'
      ? 'af-avatar-aura-electric'
      : resolvedAuraKind === 'ki'
      ? 'af-avatar-aura-ki'
      : resolvedAuraKind === 'petals'
      ? 'af-avatar-aura-petals'
      : '';

  const poseClass =
    pose === 'idle'
      ? 'af-pose-idle'
      : pose === 'charge'
      ? 'af-pose-charge'
      : pose === 'victory'
      ? 'af-pose-victory'
      : pose === 'guard'
      ? 'af-pose-guard'
      : pose === 'attack'
      ? 'af-pose-attack'
      : pose === 'hit'
      ? 'af-pose-hit'
      : '';

  const baseBoxShadowValue =
    size === 'xl' || size === 'lg'
      ? `0 0 ${isTransformed ? 26 : 16}px ${phaseVisual.glowRgba}`
      : isTransformed
      ? `0 0 ${size === 'md' ? 14 : 9}px ${phaseVisual.glowRgba}`
      : undefined;

  const boxShadowValue = frameVisual
    ? baseBoxShadowValue
      ? `${frameVisual.boxShadow}, ${baseBoxShadowValue}`
      : frameVisual.boxShadow
    : baseBoxShadowValue;

  const avatarBox = (
    <div
      style={{
        width: px,
        height: px,
        border: frameVisual ? frameVisual.borderStyle : undefined,
        borderColor: frameVisual
          ? undefined
          : isTransformed
          ? ringColor
          : `${ringColor}80`,
        background: phaseVisual.backdropGradient,
        boxShadow: boxShadowValue,
      }}
      className={`relative ${cornerRadius} overflow-hidden border-2 shrink-0 select-none flex items-center justify-center transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${poseClass} ${className}`}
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

      {pose === 'guard' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-25 ${cornerRadius} border-2 border-emerald-400/80 bg-emerald-400/15`}
        />
      )}

      {pose === 'hit' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-25 ${cornerRadius} bg-white/30`}
        />
      )}

      {showFrameBadge && frameVisual?.badgeIcon && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 left-1 z-30 px-1 py-0.5 rounded-md bg-[#05070B]/90 border text-[9px] leading-none"
          style={{
            borderColor: `${frameVisual.badgeColor || '#FACC15'}99`,
          }}
        >
          {frameVisual.badgeIcon}
        </span>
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

  if (auraClass === '' && !showContactShadow) return avatarBox;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: px, height: px }}
    >
      {auraClass !== '' && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-1.5 ${cornerRadius} ${auraClass}`}
          style={{
            background:
              resolvedAuraKind === 'ki' || resolvedAuraKind === 'petals'
                ? `conic-gradient(from 0deg, ${ringColor}00, ${ringColor}B3, #FACC15D9, ${ringColor}00)`
                : resolvedAuraKind === 'electric'
                  ? `radial-gradient(circle, ${ringColor}99 0%, #FEF08A44 42%, ${ringColor}18 64%, transparent 78%)`
                  : `radial-gradient(circle, ${ringColor}73 0%, ${ringColor}28 56%, transparent 78%)`,
          }}
        />
      )}
      {showContactShadow && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 h-2.5 rounded-full"
          style={{
            width: Math.round(px * 0.84),
            background:
              'radial-gradient(ellipse at center, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.28) 48%, transparent 74%)',
          }}
        />
      )}
      {avatarBox}
    </div>
  );
}
