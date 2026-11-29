import type { UserProfile } from '../types/animefit';

export type PetFranchise = 'Pokémon' | 'Digimon' | 'Bakugan';
export type PetAbilityKind = 'projectile' | 'shield_pulse' | 'shockwave';

export interface MiniPetDef {
  id: string;
  name: string;
  franchise: PetFranchise;
  title: string;
  description: string;
  abilityLabel: string;
  abilityKind: PetAbilityKind;
  spritePath: string;
  accentColor: string;
  secondaryColor: string;
  priceCoins: number;
  priceSecondary: number;
  orbitRadius: number;
  orbitSpeed: number;
  cooldownSec: number;
  powerFactor: number;
}

export const MINI_PETS_CATALOG: MiniPetDef[] = [
  {
    id: 'pet_voltchu',
    name: 'Voltchu Chibi',
    franchise: 'Pokémon',
    title: 'Chispa Eléctrica',
    description:
      'Compañero eléctrico veloz que orbita a tu lado y dispara rayos dirigidos al enemigo más cercano.',
    abilityLabel: 'Descarga Eléctrica cada 1.45s',
    abilityKind: 'projectile',
    spritePath: '/assets/chibi/pets/voltchu.png',
    accentColor: '#FACC15',
    secondaryColor: '#38BDF8',
    priceCoins: 1850,
    priceSecondary: 280,
    orbitRadius: 34,
    orbitSpeed: 1.9,
    cooldownSec: 1.45,
    powerFactor: 0.44,
  },
  {
    id: 'pet_ignisaur',
    name: 'Ignisaur Llama',
    franchise: 'Pokémon',
    title: 'Cola Ardiente',
    description:
      'Pequeño dragón ígneo con alta potencia crítica que lanza bolas de fuego perforantes contra jefes.',
    abilityLabel: 'Bola Ígnea Potente cada 1.75s',
    abilityKind: 'projectile',
    spritePath: '/assets/chibi/pets/ignisaur.png',
    accentColor: '#F97316',
    secondaryColor: '#FEF08A',
    priceCoins: 2450,
    priceSecondary: 380,
    orbitRadius: 36,
    orbitSpeed: 1.75,
    cooldownSec: 1.75,
    powerFactor: 0.56,
  },
  {
    id: 'pet_agurex',
    name: 'Agurex Cyber',
    franchise: 'Digimon',
    title: 'Garra Digital',
    description:
      'Compañero digital acorazado que libera ondas expansivas circulares cuando los enemigos se acercan.',
    abilityLabel: 'Onda Cyber-Garra en área cada 4.2s',
    abilityKind: 'shockwave',
    spritePath: '/assets/chibi/pets/agurex.png',
    accentColor: '#FB923C',
    secondaryColor: '#22D3EE',
    priceCoins: 3200,
    priceSecondary: 490,
    orbitRadius: 37,
    orbitSpeed: 1.65,
    cooldownSec: 4.2,
    powerFactor: 0.92,
  },
  {
    id: 'pet_gabuwolf',
    name: 'Gabuwolf Glacial',
    franchise: 'Digimon',
    title: 'Aullido Protector',
    description:
      'Lobo digital plateado que restaura vida periódicamente y genera un escudo protector en sala.',
    abilityLabel: 'Pulso Vital + Escudo cada 9.5s',
    abilityKind: 'shield_pulse',
    spritePath: '/assets/chibi/pets/gabuwolf.png',
    accentColor: '#38BDF8',
    secondaryColor: '#E2E8F0',
    priceCoins: 3600,
    priceSecondary: 540,
    orbitRadius: 38,
    orbitSpeed: 2.05,
    cooldownSec: 9.5,
    powerFactor: 0.1,
  },
  {
    id: 'pet_drago_orb',
    name: 'Drago Esfera Pyrus',
    franchise: 'Bakugan',
    title: 'Núcleo Carmesí',
    description:
      'Bestia esférica carmesí-dorada que dispara ráfagas dobles Pyrus de alta velocidad en combate.',
    abilityLabel: 'Doble Disparo Pyrus cada 1.55s',
    abilityKind: 'projectile',
    spritePath: '/assets/chibi/pets/drago_orb.png',
    accentColor: '#EF4444',
    secondaryColor: '#FACC15',
    priceCoins: 4600,
    priceSecondary: 690,
    orbitRadius: 39,
    orbitSpeed: 2.1,
    cooldownSec: 1.55,
    powerFactor: 0.48,
  },
  {
    id: 'pet_hydra_orb',
    name: 'Hydra Abisal Darkus',
    franchise: 'Bakugan',
    title: 'Tri-Núcleo Oscuro',
    description:
      'Guardián legendario de tres cabezas que combina descargas Darkus y ondas expansivas de choque.',
    abilityLabel: 'Onda Darkus + Disparo cada 3.6s',
    abilityKind: 'shockwave',
    spritePath: '/assets/chibi/pets/hydra_orb.png',
    accentColor: '#A855F7',
    secondaryColor: '#C084FC',
    priceCoins: 5900,
    priceSecondary: 850,
    orbitRadius: 40,
    orbitSpeed: 2.25,
    cooldownSec: 3.6,
    powerFactor: 1.15,
  },
];

const PET_BY_ID = new Map<string, MiniPetDef>(MINI_PETS_CATALOG.map((p) => [p.id, p]));

export function getMiniPetById(petId?: string | null): MiniPetDef | undefined {
  if (!petId) return undefined;
  return PET_BY_ID.get(petId);
}

export function getOwnedPetIds(user: Pick<UserProfile, 'ownedPets'>): string[] {
  if (!Array.isArray(user.ownedPets)) return [];
  return Array.from(
    new Set(user.ownedPets.map(String).filter((id) => PET_BY_ID.has(id)))
  );
}

export function getEquippedPet(
  user: Pick<UserProfile, 'ownedPets' | 'equippedPetId'>
): MiniPetDef | null {
  if (!user.equippedPetId) return null;
  const owned = getOwnedPetIds(user);
  if (!owned.includes(user.equippedPetId)) return null;
  return PET_BY_ID.get(user.equippedPetId) || null;
}
