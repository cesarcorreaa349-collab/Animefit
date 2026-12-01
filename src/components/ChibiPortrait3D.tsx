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
  sm: 44,
  md: 58,
};

/**
 * Pure 3D Chibi studio portrait for Salas HUD & Lobby.
 * Never renders 2D anime portraits or circular 2D medallions.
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
  const studioUrl = useChibi3DSnapshot(
    true,
    charId,
    stageIndex,
    stageName,
    level,
    auraColor,
    'bust'
  );
  const px = SIZE_MAP[size];

  return (
    <div
      className={`relative shrink-0 rounded-xl border bg-[radial-gradient(circle_at_50%_35%,#172033_0%,#060911_86%)] flex items-center justify-center overflow-hidden select-none shadow-lg ${className}`}
      style={{
        width: px,
        height: px,
        borderColor: `${auraColor}77`,
        boxShadow: `inset 0 0 14px ${auraColor}28, 0 4px 12px rgba(0,0,0,0.65)`,
      }}
    >
      {studioUrl ? (
        <img
          src={studioUrl}
          alt={`${charId} Chibi 3D`}
          width={px}
          height={px}
          decoding="async"
          className="w-full h-full object-contain scale-110 translate-y-0.5 pointer-events-none"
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
