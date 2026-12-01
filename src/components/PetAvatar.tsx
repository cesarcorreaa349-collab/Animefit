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
  const hasPng = !force3DOnly && KNOWN_PET_PNGS.has(pet.id);
  const studioUrl = usePet3DSnapshot(force3DOnly || !hasPng, pet);
  const src = hasPng ? pet.spritePath : studioUrl || (force3DOnly ? null : pet.spritePath);
  const px = PET_SIZE_MAP[size];

  if (!src) {
    return (
      <div
        className={`rounded-lg shrink-0 flex items-center justify-center ${className}`}
        style={{
          width: px,
          height: px,
          background: `radial-gradient(circle, ${pet.accentColor}44 0%, transparent 72%)`,
        }}
      >
        <div
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: pet.accentColor }}
        />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={pet.name}
      width={px}
      height={px}
      decoding="async"
      style={{
        filter: `drop-shadow(0 2px ${size === 'xs' ? 3 : 8}px ${pet.accentColor}66)`,
      }}
      className={`object-contain shrink-0 select-none ${className}`}
    />
  );
}
