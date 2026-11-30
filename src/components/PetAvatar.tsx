import { KNOWN_PET_PNGS, type MiniPetDef } from '../data/petsCatalog';
import { usePet3DSnapshot } from '../three/chibiStudioRenderer';

interface PetAvatarProps {
  pet: MiniPetDef;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const PET_SIZE_MAP = {
  xs: 18,
  sm: 36,
  md: 56,
  lg: 72,
};

export function PetAvatar({ pet, size = 'md', className = '' }: PetAvatarProps) {
  const hasPng = KNOWN_PET_PNGS.has(pet.id);
  const studioUrl = usePet3DSnapshot(!hasPng, pet);
  const src = hasPng ? pet.spritePath : studioUrl || pet.spritePath;
  const px = PET_SIZE_MAP[size];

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
