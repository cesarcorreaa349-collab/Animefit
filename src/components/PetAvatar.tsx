import { useState } from 'react';
import { KNOWN_PET_PNGS, type MiniPetDef } from '../data/petsCatalog';
import { usePet3DSnapshot } from '../three/chibiStudioRenderer';

interface PetAvatarProps {
  pet: MiniPetDef;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  force3DOnly?: boolean;
}

const PET_SIZE_MAP = {
  xs: 18,
  sm: 36,
  md: 56,
  lg: 72,
};

export function PetAvatar({
  pet,
  size = 'md',
  className = '',
  force3DOnly = false,
}: PetAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const hasPng = !force3DOnly && KNOWN_PET_PNGS.has(pet.id);
  const studioUrl = usePet3DSnapshot(force3DOnly || !hasPng, pet);
  const src = hasPng ? pet.spritePath : studioUrl || (force3DOnly ? null : pet.spritePath);
  const px = PET_SIZE_MAP[size];

  if (!src || imgFailed) {
    const initial = (pet.name || '?').slice(0, 1).toUpperCase();
    return (
      <div
        aria-label={pet.name}
        className={`rounded-lg shrink-0 flex items-center justify-center relative overflow-hidden border ${className}`}
        style={{
          width: px,
          height: px,
          borderColor: `${pet.accentColor}55`,
          background: `radial-gradient(circle at 35% 25%, ${pet.accentColor}45 0%, rgba(15,20,32,0.96) 72%)`,
        }}
      >
        <svg
          width={Math.max(12, Math.round(px * 0.62))}
          height={Math.max(12, Math.round(px * 0.62))}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="opacity-35 absolute"
        >
          <path
            d="M12 2L19.5 7V17L12 22L4.5 17V7L12 2Z"
            stroke={pet.accentColor}
            strokeWidth="1.6"
          />
        </svg>
        <span
          className="relative font-black leading-none select-none"
          style={{
            color: '#F8FAFC',
            fontSize: size === 'xs' ? 9 : size === 'sm' ? 12 : size === 'md' ? 16 : 22,
          }}
        >
          {initial}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={pet.name}
      width={px}
      height={px}
      loading="lazy"
      decoding="async"
      onError={() => setImgFailed(true)}
      style={{
        filter:
          size === 'xs'
            ? undefined
            : `drop-shadow(0 2px 6px ${pet.accentColor}55)`,
      }}
      className={`object-contain shrink-0 select-none ${className}`}
    />
  );
}
