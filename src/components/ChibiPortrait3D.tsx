import { useState } from 'react';
import gokuBasePortraitUrl from '../assets/images/goku_base_portrait_torre_1797158786781.jpg';
import { useChibi3DSnapshot } from '../three/chibiStudioRenderer';

interface ChibiPortrait3DProps {
  charId: string;
  stageIndex: number;
  stageName: string;
  level: number;
  auraColor: string;
  size?: 'sm' | 'md';
  className?: string;
}

const SIZE_MAP = {
  sm: 56,
  md: 82,
};

/**
 * Torre & Salas character portrait.
 * Uses the dedicated cel-shaded illustration for Goku Base (stageIndex === 0)
 * strictly within Torre & Salas, and pure 3D studio snapshots for evolved phases
 * and all other fighters (with instant fallback if needed).
 */
export function ChibiPortrait3D({
  charId,
  stageIndex,
  stageName,
  level,
  auraColor,
  size = 'md',
  className = '',
}: ChibiPortrait3DProps) {
  const [portraitError, setPortraitError] = useState(false);
  const useGokuBasePortrait =
    charId === 'goku' && stageIndex === 0 && !portraitError;

  const studioUrl = useChibi3DSnapshot(
    !useGokuBasePortrait,
    charId,
    stageIndex,
    stageName,
    level,
    auraColor,
    'bust'
  );
  const px = SIZE_MAP[size];
  const frameBorderColor = useGokuBasePortrait
    ? 'rgba(249, 115, 22, 0.72)'
    : `${auraColor}77`;

  return (
    <div
      className={`relative shrink-0 rounded-xl border bg-[radial-gradient(circle_at_50%_32%,#172033_0%,#060911_86%)] flex items-center justify-center overflow-hidden select-none shadow-lg ${className}`}
      style={{
        width: px,
        height: px,
        borderColor: frameBorderColor,
        boxShadow: useGokuBasePortrait
          ? 'inset 0 0 14px rgba(249,115,22,0.28), 0 4px 14px rgba(0,0,0,0.72)'
          : `inset 0 0 14px ${auraColor}28, 0 4px 12px rgba(0,0,0,0.65)`,
      }}
    >
      {useGokuBasePortrait ? (
        <img
          src={gokuBasePortraitUrl}
          alt={stageName || 'Goku Base'}
          width={px}
          height={px}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setPortraitError(true)}
          className="w-full h-full object-cover object-top scale-[1.03] pointer-events-none"
        />
      ) : studioUrl ? (
        <img
          src={studioUrl}
          alt={`${charId} Chibi 3D`}
          width={px}
          height={px}
          decoding="async"
          className="w-full h-full object-contain scale-100 pointer-events-none"
          style={{
            filter: `drop-shadow(0 2px 6px ${auraColor}70)`,
          }}
        />
      ) : (
        <div
          className="w-4 h-4 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: `${auraColor}99`, borderTopColor: 'transparent' }}
        />
      )}
    </div>
  );
}
