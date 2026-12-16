import type { UserProfile } from '../types/animefit';
import type { ProjectileVisualStyle } from './roomVisualCatalog';
import type { TechImpactKind, TechVisualPattern } from './roomTowerTechniques';

export type PetFranchise = 'Pokémon' | 'Digimon' | 'Bakugan';
export type PetAbilityKind =
  | 'projectile'
  | 'shield_pulse'
  | 'shockwave'
  | 'tactical_aura';
export type PetRarity = 'común' | 'raro' | 'épico' | 'legendario' | 'mítico';
export type PetRole = 'ataque' | 'defensa' | 'apoyo' | 'utilidad';
export type PetTacticalRole = 'hostigamiento' | 'apoyo' | 'control';
export type PetElementEffect =
  | 'none'
  | 'burn'
  | 'chill'
  | 'shock'
  | 'poison';

export type PetSilhouette =
  | 'electric_ears'
  | 'flame_dragon'
  | 'aqua_shell'
  | 'leaf_bud'
  | 'shadow_wisp'
  | 'psychic_orb'
  | 'cyber_dino'
  | 'frost_wolf'
  | 'angel_wing'
  | 'knight_crest'
  | 'baku_pyrus'
  | 'baku_darkus'
  | 'baku_aquos'
  | 'baku_ventus'
  | 'baku_subterra'
  | 'baku_haos'
  | 'mecha_striker'
  | 'celestial_fox'
  | 'aqua_serpent'
  | 'geo_golem'
  | 'phantom_reaper'
  | 'nova_phoenix';

export const PET_TACTICAL_ROLE_META: Record<
  PetTacticalRole,
  {
    label: string;
    shortLabel: string;
    enemyRole: 'harasser' | 'support' | 'flanker';
    color: string;
    hint: string;
  }
> = {
  hostigamiento: {
    label: 'Hostigamiento',
    shortLabel: 'Ráfaga ágil',
    enemyRole: 'harasser',
    color: '#FB7185',
    hint: 'Movilidad veloz y ráfagas continuas a media distancia.',
  },
  apoyo: {
    label: 'Apoyo',
    shortLabel: 'Escudo / Aura',
    enemyRole: 'support',
    color: '#34D399',
    hint: 'Aura táctica, escudo regenerativo y soporte al equipo.',
  },
  control: {
    label: 'Control',
    shortLabel: 'Presión / Área',
    enemyRole: 'flanker',
    color: '#FB923C',
    hint: 'Ondas de choque, presión zonal y emboscada lateral.',
  },
};

export const KNOWN_PET_PNGS = new Set([
  'pet_voltchu',
  'pet_ignisaur',
  'pet_agurex',
  'pet_gabuwolf',
  'pet_drago_orb',
  'pet_hydra_orb',
]);

export interface MiniPetDef {
  id: string;
  name: string;
  franchise: PetFranchise;
  rarity: PetRarity;
  role: PetRole;
  tacticalRole?: PetTacticalRole;
  wave?: 1 | 2;
  elementEffect: PetElementEffect;
  title: string;
  description: string;
  abilityLabel: string;
  abilityKind: PetAbilityKind;
  shotCount?: number;
  pierceCount?: number;
  silhouette?: PetSilhouette;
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

const PET_SVG_CACHE = new Map<string, string>();

function shadeHex(hex: string, delta: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + delta));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + delta));
  const b = Math.max(0, Math.min(255, (num & 0xff) + delta));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function buildMiniPetSpriteUrl(
  id: string,
  silhouette: PetSilhouette,
  accent: string,
  secondary: string
): string {
  const cached = PET_SVG_CACHE.get(id);
  if (cached) return cached;

  const hi = shadeHex(accent, 52);
  const lo = shadeHex(accent, -62);
  const sHi = shadeHex(secondary, 45);
  const sLo = shadeHex(secondary, -50);

  const earsOrWings = (() => {
    if (silhouette === 'electric_ears') {
      return `
        <path d="M36 44 L22 14 L48 30 Z" fill="url(#mainG)"/>
        <path d="M22 14 L32 23 L27 29 Z" fill="#0F172A"/>
        <path d="M92 44 L106 14 L80 30 Z" fill="url(#mainG)"/>
        <path d="M106 14 L96 23 L101 29 Z" fill="#0F172A"/>
      `;
    }
    if (silhouette === 'flame_dragon' || silhouette === 'baku_pyrus') {
      return `
        <path d="M32 58 Q10 26 24 22 Q40 28 46 48 Z" fill="url(#secG)"/>
        <path d="M96 58 Q118 26 104 22 Q88 28 82 48 Z" fill="url(#secG)"/>
        <polygon points="46,32 38,14 54,26" fill="url(#secG)"/>
        <polygon points="82,32 90,14 74,26" fill="url(#secG)"/>
      `;
    }
    if (silhouette === 'angel_wing' || silhouette === 'baku_ventus' || silhouette === 'baku_haos') {
      return `
        <path d="M34 62 Q8 34 18 18 Q36 28 44 50 Z" fill="url(#secG)"/>
        <path d="M94 62 Q120 34 110 18 Q92 28 84 50 Z" fill="url(#secG)"/>
      `;
    }
    if (silhouette === 'cyber_dino' || silhouette === 'knight_crest' || silhouette === 'baku_darkus') {
      return `
        <polygon points="44,36 30,12 56,28" fill="url(#secG)"/>
        <polygon points="84,36 98,12 72,28" fill="url(#secG)"/>
        <polygon points="64,14 56,30 72,30" fill="#F8FAFC"/>
      `;
    }
    if (silhouette === 'frost_wolf' || silhouette === 'shadow_wisp') {
      return `
        <path d="M38 40 L28 14 L52 30 Z" fill="url(#secG)"/>
        <path d="M90 40 L100 14 L76 30 Z" fill="url(#secG)"/>
      `;
    }
    if (silhouette === 'leaf_bud') {
      return `
        <path d="M64 28 Q44 6 28 22 Q48 34 64 28 Z" fill="#22C55E"/>
        <path d="M64 28 Q84 6 100 22 Q80 34 64 28 Z" fill="#4ADE80"/>
      `;
    }
    return `
      <circle cx="34" cy="40" r="10" fill="url(#secG)"/>
      <circle cx="94" cy="40" r="10" fill="url(#secG)"/>
    `;
  })();

  const coreOverlay = silhouette.startsWith('baku_')
    ? `
      <ellipse cx="64" cy="66" rx="34" ry="34" fill="none" stroke="${sHi}" stroke-width="4" opacity="0.72"/>
      <path d="M30 66 Q64 78 98 66" fill="none" stroke="${sLo}" stroke-width="4" opacity="0.75"/>
      <circle cx="64" cy="52" r="8.5" fill="url(#secG)"/>
      <circle cx="61.5" cy="49.5" r="3" fill="#FFFFFF" opacity="0.75"/>
    `
    : silhouette === 'knight_crest' || silhouette === 'cyber_dino'
    ? `
      <path d="M40 50 Q64 40 88 50 L82 60 Q64 54 46 60 Z" fill="url(#secG)"/>
      <ellipse cx="52" cy="64" rx="5.5" ry="6.2" fill="#F8FAFC"/>
      <circle cx="52.5" cy="64.5" r="3.2" fill="#0F172A"/>
      <circle cx="51" cy="62.5" r="1.4" fill="#FFFFFF"/>
      <ellipse cx="76" cy="64" rx="5.5" ry="6.2" fill="#F8FAFC"/>
      <circle cx="75.5" cy="64.5" r="3.2" fill="#0F172A"/>
      <circle cx="74" cy="62.5" r="1.4" fill="#FFFFFF"/>
    `
    : `
      <ellipse cx="51" cy="62" rx="5.8" ry="6.6" fill="#F8FAFC"/>
      <circle cx="52" cy="62.5" r="3.6" fill="${sLo}"/>
      <circle cx="52" cy="63" r="1.8" fill="#0F172A"/>
      <circle cx="50.5" cy="60.5" r="1.5" fill="#FFFFFF"/>
      <ellipse cx="77" cy="62" rx="5.8" ry="6.6" fill="#F8FAFC"/>
      <circle cx="76" cy="62.5" r="3.6" fill="${sLo}"/>
      <circle cx="76" cy="63" r="1.8" fill="#0F172A"/>
      <circle cx="74.5" cy="60.5" r="1.5" fill="#FFFFFF"/>
      <ellipse cx="42" cy="72" rx="4.5" ry="2.4" fill="${sHi}" opacity="0.65"/>
      <ellipse cx="86" cy="72" rx="4.5" ry="2.4" fill="${sHi}" opacity="0.65"/>
      <path d="M58 75 Q64 80 70 75" fill="none" stroke="${lo}" stroke-width="2.4" stroke-linecap="round"/>
    `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs>
      <radialGradient id="mainG" cx="36%" cy="28%" r="74%">
        <stop offset="0%" stop-color="${hi}"/>
        <stop offset="56%" stop-color="${accent}"/>
        <stop offset="100%" stop-color="${lo}"/>
      </radialGradient>
      <linearGradient id="secG" x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stop-color="${sHi}"/>
        <stop offset="58%" stop-color="${secondary}"/>
        <stop offset="100%" stop-color="${sLo}"/>
      </linearGradient>
      <filter id="petGlow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="4" stdDeviation="3" flood-color="${accent}" flood-opacity="0.45"/>
      </filter>
    </defs>
    <g filter="url(#petGlow)">
      ${earsOrWings}
      <ellipse cx="64" cy="94" rx="22" ry="18" fill="url(#secG)"/>
      <circle cx="64" cy="64" r="32" fill="url(#mainG)"/>
      <ellipse cx="52" cy="46" rx="13" ry="7" fill="#FFFFFF" opacity="0.28" transform="rotate(-18 52 46)"/>
      ${coreOverlay}
    </g>
  </svg>`;

  const url = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  PET_SVG_CACHE.set(id, url);
  return url;
}

interface NewPetSeed {
  id: string;
  name: string;
  franchise: PetFranchise;
  rarity: PetRarity;
  role: PetRole;
  tacticalRole?: PetTacticalRole;
  wave?: 1 | 2;
  elementEffect: PetElementEffect;
  title: string;
  description: string;
  abilityLabel: string;
  abilityKind: PetAbilityKind;
  shotCount?: number;
  pierceCount?: number;
  silhouette: PetSilhouette;
  accentColor: string;
  secondaryColor: string;
  priceCoins: number;
  priceSecondary: number;
  orbitRadius: number;
  orbitSpeed: number;
  cooldownSec: number;
  powerFactor: number;
}

function inferPetTacticalRole(seed: {
  role: PetRole;
  abilityKind: PetAbilityKind;
  tacticalRole?: PetTacticalRole;
}): PetTacticalRole {
  if (seed.tacticalRole) return seed.tacticalRole;
  if (seed.abilityKind === 'shield_pulse' || seed.abilityKind === 'tactical_aura' || seed.role === 'apoyo') {
    return 'apoyo';
  }
  if (seed.abilityKind === 'shockwave' || seed.role === 'defensa') {
    return 'control';
  }
  return 'hostigamiento';
}

function makePet(seed: NewPetSeed): MiniPetDef {
  return {
    id: seed.id,
    name: seed.name,
    franchise: seed.franchise,
    rarity: seed.rarity,
    role: seed.role,
    tacticalRole: inferPetTacticalRole(seed),
    wave: seed.wave ?? 1,
    elementEffect: seed.elementEffect,
    title: seed.title,
    description: seed.description,
    abilityLabel: seed.abilityLabel,
    abilityKind: seed.abilityKind,
    shotCount: seed.shotCount,
    pierceCount: seed.pierceCount,
    silhouette: seed.silhouette,
    spritePath: buildMiniPetSpriteUrl(
      seed.id,
      seed.silhouette,
      seed.accentColor,
      seed.secondaryColor
    ),
    accentColor: seed.accentColor,
    secondaryColor: seed.secondaryColor,
    priceCoins: seed.priceCoins,
    priceSecondary: seed.priceSecondary,
    orbitRadius: seed.orbitRadius,
    orbitSpeed: seed.orbitSpeed,
    cooldownSec: seed.cooldownSec,
    powerFactor: seed.powerFactor,
  };
}

export const MINI_PETS_CATALOG: MiniPetDef[] = [
  // ================= 6 MASCOTAS ORIGINALES (IDs PRESERVADOS, PRECIOS EXIGENTES) =================
  {
    id: 'pet_voltchu',
    name: 'Voltchu Chibi',
    franchise: 'Pokémon',
    rarity: 'común',
    role: 'ataque',
    elementEffect: 'shock',
    title: 'Chispa Eléctrica',
    description:
      'Compañero eléctrico veloz que orbita a tu lado y dispara rayos paralizantes al enemigo más cercano.',
    abilityLabel: 'Descarga Eléctrica cada 1.5s',
    abilityKind: 'projectile',
    shotCount: 1,
    silhouette: 'electric_ears',
    spritePath: '/assets/chibi/pets/voltchu.png',
    accentColor: '#FACC15',
    secondaryColor: '#38BDF8',
    priceCoins: 4200,
    priceSecondary: 520,
    orbitRadius: 34,
    orbitSpeed: 1.9,
    cooldownSec: 1.5,
    powerFactor: 0.42,
  },
  {
    id: 'pet_ignisaur',
    name: 'Ignisaur Llama',
    franchise: 'Pokémon',
    rarity: 'raro',
    role: 'ataque',
    elementEffect: 'burn',
    title: 'Cola Ardiente',
    description:
      'Pequeño dragón ígneo que lanza bolas de fuego perforantes con quemadura continua.',
    abilityLabel: 'Bola Ígnea Perforante cada 1.8s',
    abilityKind: 'projectile',
    shotCount: 1,
    pierceCount: 1,
    silhouette: 'flame_dragon',
    spritePath: '/assets/chibi/pets/ignisaur.png',
    accentColor: '#F97316',
    secondaryColor: '#FEF08A',
    priceCoins: 7400,
    priceSecondary: 940,
    orbitRadius: 36,
    orbitSpeed: 1.75,
    cooldownSec: 1.8,
    powerFactor: 0.52,
  },
  {
    id: 'pet_agurex',
    name: 'Agurex Cyber',
    franchise: 'Digimon',
    rarity: 'épico',
    role: 'ataque',
    elementEffect: 'burn',
    title: 'Garra Digital',
    description:
      'Compañero digital acorazado que libera ondas expansivas circulares cuando los enemigos se acercan.',
    abilityLabel: 'Onda Cyber-Garra en área cada 4.2s',
    abilityKind: 'shockwave',
    silhouette: 'cyber_dino',
    spritePath: '/assets/chibi/pets/agurex.png',
    accentColor: '#FB923C',
    secondaryColor: '#22D3EE',
    priceCoins: 12400,
    priceSecondary: 1680,
    orbitRadius: 37,
    orbitSpeed: 1.65,
    cooldownSec: 4.2,
    powerFactor: 0.88,
  },
  {
    id: 'pet_gabuwolf',
    name: 'Gabuwolf Glacial',
    franchise: 'Digimon',
    rarity: 'épico',
    role: 'defensa',
    elementEffect: 'chill',
    title: 'Aullido Protector',
    description:
      'Lobo digital plateado que restaura vida periódicamente y genera un escudo protector en sala.',
    abilityLabel: 'Pulso Vital + Escudo cada 9.5s',
    abilityKind: 'shield_pulse',
    silhouette: 'frost_wolf',
    spritePath: '/assets/chibi/pets/gabuwolf.png',
    accentColor: '#38BDF8',
    secondaryColor: '#E2E8F0',
    priceCoins: 13800,
    priceSecondary: 1850,
    orbitRadius: 38,
    orbitSpeed: 2.05,
    cooldownSec: 9.5,
    powerFactor: 0.08,
  },
  {
    id: 'pet_drago_orb',
    name: 'Drago Esfera Pyrus',
    franchise: 'Bakugan',
    rarity: 'legendario',
    role: 'ataque',
    elementEffect: 'burn',
    title: 'Núcleo Carmesí',
    description:
      'Bestia esférica carmesí-dorada que dispara ráfagas dobles Pyrus de alta velocidad en combate.',
    abilityLabel: 'Doble Disparo Pyrus cada 1.6s',
    abilityKind: 'projectile',
    shotCount: 2,
    silhouette: 'baku_pyrus',
    spritePath: '/assets/chibi/pets/drago_orb.png',
    accentColor: '#EF4444',
    secondaryColor: '#FACC15',
    priceCoins: 21500,
    priceSecondary: 2950,
    orbitRadius: 39,
    orbitSpeed: 2.1,
    cooldownSec: 1.6,
    powerFactor: 0.44,
  },
  {
    id: 'pet_hydra_orb',
    name: 'Hydra Abisal Darkus',
    franchise: 'Bakugan',
    rarity: 'mítico',
    role: 'ataque',
    elementEffect: 'poison',
    title: 'Tri-Núcleo Oscuro',
    description:
      'Guardián legendario de tres cabezas que combina descargas Darkus y ondas expansivas de choque.',
    abilityLabel: 'Onda Darkus + Disparo cada 3.6s',
    abilityKind: 'shockwave',
    silhouette: 'baku_darkus',
    spritePath: '/assets/chibi/pets/hydra_orb.png',
    accentColor: '#A855F7',
    secondaryColor: '#C084FC',
    priceCoins: 34500,
    priceSecondary: 4900,
    orbitRadius: 40,
    orbitSpeed: 2.25,
    cooldownSec: 3.6,
    powerFactor: 1.05,
  },

  // ================= POKÉMON (15 NUEVOS -> 17 TOTAL) =================
  makePet({
    id: 'pet_aquatle',
    name: 'Aquatle Caparazón',
    franchise: 'Pokémon',
    rarity: 'común',
    role: 'defensa',
    elementEffect: 'chill',
    title: 'Chorro Escarcha',
    description: 'Tortuga acuática compacta que dispara chorros helados que ralentizan al enemigo.',
    abilityLabel: 'Chorros Ralentizantes cada 1.85s',
    abilityKind: 'projectile',
    shotCount: 1,
    silhouette: 'aqua_shell',
    accentColor: '#38BDF8',
    secondaryColor: '#F59E0B',
    priceCoins: 4400,
    priceSecondary: 540,
    orbitRadius: 34,
    orbitSpeed: 1.8,
    cooldownSec: 1.85,
    powerFactor: 0.4,
  }),
  makePet({
    id: 'pet_bulbaflor',
    name: 'Bulbaflor Espora',
    franchise: 'Pokémon',
    rarity: 'común',
    role: 'apoyo',
    elementEffect: 'poison',
    title: 'Látigo Veneno',
    description: 'Lanza esporas tóxicas de hoja que corroen lentamente a los rivales.',
    abilityLabel: 'Espora Tóxica cada 1.95s',
    abilityKind: 'projectile',
    shotCount: 1,
    silhouette: 'leaf_bud',
    accentColor: '#22C55E',
    secondaryColor: '#A855F7',
    priceCoins: 4600,
    priceSecondary: 580,
    orbitRadius: 35,
    orbitSpeed: 1.7,
    cooldownSec: 1.95,
    powerFactor: 0.39,
  }),
  makePet({
    id: 'pet_eevolux',
    name: 'Eevolux Estelar',
    franchise: 'Pokémon',
    rarity: 'común',
    role: 'utilidad',
    elementEffect: 'none',
    title: 'Vínculo Ágil',
    description: 'Zorro adaptable que impulsa tu agilidad y libera un pulso táctico.',
    abilityLabel: 'Impulso Ágil + Orbe cada 5.5s',
    abilityKind: 'tactical_aura',
    silhouette: 'electric_ears',
    accentColor: '#D97706',
    secondaryColor: '#FEF3C7',
    priceCoins: 5100,
    priceSecondary: 640,
    orbitRadius: 35,
    orbitSpeed: 2.2,
    cooldownSec: 5.5,
    powerFactor: 0.52,
  }),
  makePet({
    id: 'pet_gengashadow',
    name: 'Gengashadow Umbra',
    franchise: 'Pokémon',
    rarity: 'raro',
    role: 'ataque',
    elementEffect: 'poison',
    title: 'Bola Sombra',
    description: 'Espíritu travieso que atraviesa defensas con esferas espectrales oscuras.',
    abilityLabel: 'Esfera Espectral cada 1.75s',
    abilityKind: 'projectile',
    shotCount: 1,
    pierceCount: 1,
    silhouette: 'shadow_wisp',
    accentColor: '#7C3AED',
    secondaryColor: '#F43F5E',
    priceCoins: 7800,
    priceSecondary: 980,
    orbitRadius: 36,
    orbitSpeed: 2.0,
    cooldownSec: 1.75,
    powerFactor: 0.48,
  }),
  makePet({
    id: 'pet_lucaaura',
    name: 'Lucaaura Guardián',
    franchise: 'Pokémon',
    rarity: 'épico',
    role: 'ataque',
    elementEffect: 'shock',
    title: 'Esfera Aural',
    description: 'Luchador de aura azul que lanza ráfagas certeras y empujes cercanos.',
    abilityLabel: 'Esfera Aural Doble cada 1.7s',
    abilityKind: 'projectile',
    shotCount: 2,
    silhouette: 'knight_crest',
    accentColor: '#2563EB',
    secondaryColor: '#38BDF8',
    priceCoins: 12900,
    priceSecondary: 1750,
    orbitRadius: 37,
    orbitSpeed: 2.05,
    cooldownSec: 1.7,
    powerFactor: 0.36,
  }),
  makePet({
    id: 'pet_greninshuri',
    name: 'Greninshuri Ninja',
    franchise: 'Pokémon',
    rarity: 'épico',
    role: 'ataque',
    elementEffect: 'chill',
    title: 'Shuriken de Agua',
    description: 'Shinobi anfibio veloz que arroja shurikens de agua perforantes.',
    abilityLabel: 'Shuriken Perforante cada 1.4s',
    abilityKind: 'projectile',
    shotCount: 2,
    pierceCount: 1,
    silhouette: 'aqua_shell',
    accentColor: '#0284C7',
    secondaryColor: '#F472B6',
    priceCoins: 14600,
    priceSecondary: 2050,
    orbitRadius: 36,
    orbitSpeed: 2.35,
    cooldownSec: 1.4,
    powerFactor: 0.34,
  }),
  makePet({
    id: 'pet_gardeluz',
    name: 'Gardeluz Custodia',
    franchise: 'Pokémon',
    rarity: 'épico',
    role: 'apoyo',
    elementEffect: 'none',
    title: 'Barrera Psíquica',
    description: 'Emite un pulso psíquico protector que restaura HP y otorga escudo.',
    abilityLabel: 'Pulso Sanador + Escudo cada 9s',
    abilityKind: 'shield_pulse',
    silhouette: 'psychic_orb',
    accentColor: '#EC4899',
    secondaryColor: '#E2E8F0',
    priceCoins: 15200,
    priceSecondary: 2150,
    orbitRadius: 38,
    orbitSpeed: 1.85,
    cooldownSec: 9.0,
    powerFactor: 0.09,
  }),
  makePet({
    id: 'pet_charizrex',
    name: 'Charizrex Infernal',
    franchise: 'Pokémon',
    rarity: 'legendario',
    role: 'ataque',
    elementEffect: 'burn',
    title: 'Llamarada Alfa',
    description: 'Dragón alado de fuego que descarga triple aliento ardiente sobre oleadas.',
    abilityLabel: 'Triple Flama cada 1.75s',
    abilityKind: 'projectile',
    shotCount: 3,
    silhouette: 'flame_dragon',
    accentColor: '#EA580C',
    secondaryColor: '#FACC15',
    priceCoins: 23500,
    priceSecondary: 3250,
    orbitRadius: 39,
    orbitSpeed: 1.95,
    cooldownSec: 1.75,
    powerFactor: 0.34,
  }),
  makePet({
    id: 'pet_mewpsy',
    name: 'Mewpsy Cósmico',
    franchise: 'Pokémon',
    rarity: 'mítico',
    role: 'ataque',
    elementEffect: 'shock',
    title: 'Onda Mental X',
    description: 'Entidad psíquica suprema que detona ondas telequinéticas y rayos dobles.',
    abilityLabel: 'Onda Psíquica + Rayo cada 3.5s',
    abilityKind: 'shockwave',
    silhouette: 'psychic_orb',
    accentColor: '#C084FC',
    secondaryColor: '#38BDF8',
    priceCoins: 36500,
    priceSecondary: 5200,
    orbitRadius: 40,
    orbitSpeed: 2.3,
    cooldownSec: 3.5,
    powerFactor: 1.08,
  }),
  makePet({
    id: 'pet_snorrock',
    name: 'Snorrock Bastión',
    franchise: 'Pokémon',
    rarity: 'raro',
    role: 'defensa',
    elementEffect: 'none',
    title: 'Siesta Férrea',
    description: 'Guardián robusto que regenera vida y otorga un escudo resistente.',
    abilityLabel: 'Escudo Férreo cada 10.5s',
    abilityKind: 'shield_pulse',
    silhouette: 'aqua_shell',
    accentColor: '#1E3A8A',
    secondaryColor: '#FDE68A',
    priceCoins: 8200,
    priceSecondary: 1050,
    orbitRadius: 36,
    orbitSpeed: 1.45,
    cooldownSec: 10.5,
    powerFactor: 0.08,
  }),
  makePet({
    id: 'pet_umbreonox',
    name: 'Umbreonox Lunar',
    franchise: 'Pokémon',
    rarity: 'raro',
    role: 'utilidad',
    elementEffect: 'poison',
    title: 'Pulso Nocturno',
    description: 'Bestia lunar que debilita a enemigos cercanos con ondas sombrías.',
    abilityLabel: 'Onda Lunar cada 4.4s',
    abilityKind: 'shockwave',
    silhouette: 'frost_wolf',
    accentColor: '#1E293B',
    secondaryColor: '#FACC15',
    priceCoins: 8600,
    priceSecondary: 1120,
    orbitRadius: 36,
    orbitSpeed: 2.1,
    cooldownSec: 4.4,
    powerFactor: 0.78,
  }),
  makePet({
    id: 'pet_sylvia',
    name: 'Sylvia Ninfal',
    franchise: 'Pokémon',
    rarity: 'raro',
    role: 'apoyo',
    elementEffect: 'none',
    title: 'Lazo de Hada',
    description: 'Compañera encantada que acelera tu movimiento y recarga tu Dash.',
    abilityLabel: 'Aura Veloz cada 5.2s',
    abilityKind: 'tactical_aura',
    silhouette: 'electric_ears',
    accentColor: '#F472B6',
    secondaryColor: '#38BDF8',
    priceCoins: 8900,
    priceSecondary: 1180,
    orbitRadius: 36,
    orbitSpeed: 2.15,
    cooldownSec: 5.2,
    powerFactor: 0.56,
  }),
  makePet({
    id: 'pet_rayquazel',
    name: 'Rayquazel Celeste',
    franchise: 'Pokémon',
    rarity: 'mítico',
    role: 'ataque',
    elementEffect: 'shock',
    title: 'Ascenso Esmeralda',
    description: 'Dragón celeste que dispara triple ráfaga dracónica perforante.',
    abilityLabel: 'Triple Rayo Esmeralda cada 1.55s',
    abilityKind: 'projectile',
    shotCount: 3,
    pierceCount: 1,
    silhouette: 'flame_dragon',
    accentColor: '#10B981',
    secondaryColor: '#FACC15',
    priceCoins: 42000,
    priceSecondary: 6100,
    orbitRadius: 42,
    orbitSpeed: 2.35,
    cooldownSec: 1.55,
    powerFactor: 0.39,
  }),
  makePet({
    id: 'pet_garchoblade',
    name: 'Garchoblade Terra',
    franchise: 'Pokémon',
    rarity: 'legendario',
    role: 'ataque',
    elementEffect: 'none',
    title: 'Tajo Dracónico',
    description: 'Tiburón terrestre que libera ondas sísmicas de choque alrededor tuyo.',
    abilityLabel: 'Terremoto en área cada 3.7s',
    abilityKind: 'shockwave',
    silhouette: 'cyber_dino',
    accentColor: '#1D4ED8',
    secondaryColor: '#EF4444',
    priceCoins: 22800,
    priceSecondary: 3150,
    orbitRadius: 38,
    orbitSpeed: 2.05,
    cooldownSec: 3.7,
    powerFactor: 0.96,
  }),
  makePet({
    id: 'pet_gyarastorm',
    name: 'Gyarastorm Abisal',
    franchise: 'Pokémon',
    rarity: 'legendario',
    role: 'ataque',
    elementEffect: 'chill',
    title: 'Hidrobomba Glacial',
    description: 'Serpiente marina feroz que lanza ráfagas heladas de alto impacto.',
    abilityLabel: 'Doble Hidrobomba cada 1.65s',
    abilityKind: 'projectile',
    shotCount: 2,
    silhouette: 'aqua_shell',
    accentColor: '#0EA5E9',
    secondaryColor: '#F8FAFC',
    priceCoins: 20500,
    priceSecondary: 2850,
    orbitRadius: 39,
    orbitSpeed: 1.9,
    cooldownSec: 1.65,
    powerFactor: 0.45,
  }),

  // ================= DIGIMON (15 NUEVOS -> 17 TOTAL) =================
  makePet({
    id: 'pet_patamon_air',
    name: 'Patawing Aéreo',
    franchise: 'Digimon',
    rarity: 'común',
    role: 'apoyo',
    elementEffect: 'none',
    title: 'Bomba de Aire',
    description: 'Pequeño digimon alado que dispara ráfagas de aire limpio con alta cadencia.',
    abilityLabel: 'Disparo Aéreo cada 1.55s',
    abilityKind: 'projectile',
    shotCount: 1,
    silhouette: 'angel_wing',
    accentColor: '#FB923C',
    secondaryColor: '#FEF3C7',
    priceCoins: 3900,
    priceSecondary: 490,
    orbitRadius: 34,
    orbitSpeed: 2.0,
    cooldownSec: 1.55,
    powerFactor: 0.38,
  }),
  makePet({
    id: 'pet_gatomon_holy',
    name: 'Gatoheil Anillo',
    franchise: 'Digimon',
    rarity: 'raro',
    role: 'apoyo',
    elementEffect: 'none',
    title: 'Anillo Sagrado',
    description: 'Felina digital que concede escudo sagrado y curación moderada.',
    abilityLabel: 'Bendición Sagrada cada 9.8s',
    abilityKind: 'shield_pulse',
    silhouette: 'electric_ears',
    accentColor: '#F8FAFC',
    secondaryColor: '#FACC15',
    priceCoins: 7600,
    priceSecondary: 960,
    orbitRadius: 35,
    orbitSpeed: 2.05,
    cooldownSec: 9.8,
    powerFactor: 0.08,
  }),
  makePet({
    id: 'pet_tentospark',
    name: 'Tentospark Volt',
    franchise: 'Digimon',
    rarity: 'común',
    role: 'ataque',
    elementEffect: 'shock',
    title: 'Súper Shocker',
    description: 'Escarabajo cibernético que lanza rayos eléctricos dirigidos.',
    abilityLabel: 'Rayo Cyber cada 1.65s',
    abilityKind: 'projectile',
    shotCount: 1,
    silhouette: 'baku_darkus',
    accentColor: '#EF4444',
    secondaryColor: '#38BDF8',
    priceCoins: 4500,
    priceSecondary: 560,
    orbitRadius: 35,
    orbitSpeed: 1.85,
    cooldownSec: 1.65,
    powerFactor: 0.41,
  }),
  makePet({
    id: 'pet_palmon_ivy',
    name: 'Palmy Hiedra',
    franchise: 'Digimon',
    rarity: 'común',
    role: 'utilidad',
    elementEffect: 'poison',
    title: 'Hiedra Venenosa',
    description: 'Lanza dardos vegetales venenosos desde el aire.',
    abilityLabel: 'Dardo Tóxico cada 1.75s',
    abilityKind: 'projectile',
    shotCount: 1,
    silhouette: 'leaf_bud',
    accentColor: '#4ADE80',
    secondaryColor: '#EC4899',
    priceCoins: 4300,
    priceSecondary: 530,
    orbitRadius: 34,
    orbitSpeed: 1.8,
    cooldownSec: 1.75,
    powerFactor: 0.39,
  }),
  makePet({
    id: 'pet_gomamon_wave',
    name: 'Gomawave Polar',
    franchise: 'Digimon',
    rarity: 'común',
    role: 'defensa',
    elementEffect: 'chill',
    title: 'Marcha de Peces',
    description: 'Foca ártica que ralentiza enemigos cercanos con olas frías.',
    abilityLabel: 'Oleaje Polar cada 4.6s',
    abilityKind: 'shockwave',
    silhouette: 'aqua_shell',
    accentColor: '#E2E8F0',
    secondaryColor: '#38BDF8',
    priceCoins: 4800,
    priceSecondary: 610,
    orbitRadius: 35,
    orbitSpeed: 1.75,
    cooldownSec: 4.6,
    powerFactor: 0.68,
  }),
  makePet({
    id: 'pet_veemon_v',
    name: 'Veemon Fuerza-V',
    franchise: 'Digimon',
    rarity: 'raro',
    role: 'ataque',
    elementEffect: 'none',
    title: 'Cabezazo-V',
    description: 'Pequeño dragón azul que impulsa tu velocidad y lanza energía-V.',
    abilityLabel: 'Pulso Fuerza-V cada 5.0s',
    abilityKind: 'tactical_aura',
    silhouette: 'cyber_dino',
    accentColor: '#2563EB',
    secondaryColor: '#FACC15',
    priceCoins: 7900,
    priceSecondary: 1020,
    orbitRadius: 36,
    orbitSpeed: 2.15,
    cooldownSec: 5.0,
    powerFactor: 0.58,
  }),
  makePet({
    id: 'pet_guilmon_red',
    name: 'Guilrex Carmesí',
    franchise: 'Digimon',
    rarity: 'raro',
    role: 'ataque',
    elementEffect: 'burn',
    title: 'Pyro Esfera',
    description: 'Dinosaurio digital feroz que escupe esferas de plasma ardiente.',
    abilityLabel: 'Pyro Esfera cada 1.6s',
    abilityKind: 'projectile',
    shotCount: 1,
    pierceCount: 1,
    silhouette: 'flame_dragon',
    accentColor: '#DC2626',
    secondaryColor: '#FDE047',
    priceCoins: 8400,
    priceSecondary: 1080,
    orbitRadius: 36,
    orbitSpeed: 1.9,
    cooldownSec: 1.6,
    powerFactor: 0.49,
  }),
  makePet({
    id: 'pet_terriermon_jet',
    name: 'Terrijet Espiral',
    franchise: 'Digimon',
    rarity: 'raro',
    role: 'utilidad',
    elementEffect: 'none',
    title: 'Tornado Blanco',
    description: 'Dispara ráfagas gemelas rápidas mientras acelera tus reflejos.',
    abilityLabel: 'Ráfaga Gemela cada 1.5s',
    abilityKind: 'projectile',
    shotCount: 2,
    silhouette: 'electric_ears',
    accentColor: '#86EFAC',
    secondaryColor: '#F8FAFC',
    priceCoins: 8800,
    priceSecondary: 1140,
    orbitRadius: 35,
    orbitSpeed: 2.25,
    cooldownSec: 1.5,
    powerFactor: 0.3,
  }),
  makePet({
    id: 'pet_renamon_fox',
    name: 'Renafox Diamante',
    franchise: 'Digimon',
    rarity: 'épico',
    role: 'ataque',
    elementEffect: 'chill',
    title: 'Tormenta Diamante',
    description: 'Zorra ágil que arroja cristales afilados perforantes en abanico.',
    abilityLabel: 'Cristales Dobles cada 1.45s',
    abilityKind: 'projectile',
    shotCount: 2,
    pierceCount: 1,
    silhouette: 'frost_wolf',
    accentColor: '#FACC15',
    secondaryColor: '#38BDF8',
    priceCoins: 14200,
    priceSecondary: 1920,
    orbitRadius: 37,
    orbitSpeed: 2.2,
    cooldownSec: 1.45,
    powerFactor: 0.35,
  }),
  makePet({
    id: 'pet_angemon_seraph',
    name: 'Seraphwing Luz',
    franchise: 'Digimon',
    rarity: 'legendario',
    role: 'apoyo',
    elementEffect: 'none',
    title: 'Puño del Destino',
    description: 'Ángel digital que purifica con escudo frecuente y curación sólida.',
    abilityLabel: 'Escudo Celestial cada 8.4s',
    abilityKind: 'shield_pulse',
    silhouette: 'angel_wing',
    accentColor: '#FEF08A',
    secondaryColor: '#38BDF8',
    priceCoins: 22000,
    priceSecondary: 3050,
    orbitRadius: 39,
    orbitSpeed: 1.95,
    cooldownSec: 8.4,
    powerFactor: 0.1,
  }),
  makePet({
    id: 'pet_wargrey_mini',
    name: 'Wargrey Terra-Force',
    franchise: 'Digimon',
    rarity: 'legendario',
    role: 'ataque',
    elementEffect: 'burn',
    title: 'Fuerza Gaia',
    description: 'Guerrero dracónico con escudo frontal que detona esferas solares.',
    abilityLabel: 'Onda Gaia en área cada 3.5s',
    abilityKind: 'shockwave',
    silhouette: 'knight_crest',
    accentColor: '#F97316',
    secondaryColor: '#FACC15',
    priceCoins: 24800,
    priceSecondary: 3450,
    orbitRadius: 39,
    orbitSpeed: 1.85,
    cooldownSec: 3.5,
    powerFactor: 0.98,
  }),
  makePet({
    id: 'pet_metalgaru_x',
    name: 'Metalgaru Cero',
    franchise: 'Digimon',
    rarity: 'legendario',
    role: 'ataque',
    elementEffect: 'chill',
    title: 'Aliento Cocytus',
    description: 'Lobo acorazado con misiles criogénicos triples de alta precisión.',
    abilityLabel: 'Triple Misil Glacial cada 1.65s',
    abilityKind: 'projectile',
    shotCount: 3,
    silhouette: 'frost_wolf',
    accentColor: '#2563EB',
    secondaryColor: '#94A3B8',
    priceCoins: 25600,
    priceSecondary: 3600,
    orbitRadius: 40,
    orbitSpeed: 2.15,
    cooldownSec: 1.65,
    powerFactor: 0.34,
  }),
  makePet({
    id: 'pet_beelzemon_dark',
    name: 'Beelzeblast Corona',
    franchise: 'Digimon',
    rarity: 'épico',
    role: 'ataque',
    elementEffect: 'poison',
    title: 'Doble Impacto',
    description: 'Pistolero oscuro que descarga tiros perforantes gemelos.',
    abilityLabel: 'Tiros Dobles Oscuros cada 1.5s',
    abilityKind: 'projectile',
    shotCount: 2,
    silhouette: 'shadow_wisp',
    accentColor: '#4C1D95',
    secondaryColor: '#EF4444',
    priceCoins: 15500,
    priceSecondary: 2200,
    orbitRadius: 37,
    orbitSpeed: 2.1,
    cooldownSec: 1.5,
    powerFactor: 0.38,
  }),
  makePet({
    id: 'pet_omnimon_royal',
    name: 'Omegaknight Garuru',
    franchise: 'Digimon',
    rarity: 'mítico',
    role: 'ataque',
    elementEffect: 'burn',
    title: 'Espada Trascendente',
    description: 'Caballero Real supremo que combina ráfagas triples y cañón de plasma.',
    abilityLabel: 'Triple Cañón Supremo cada 1.5s',
    abilityKind: 'projectile',
    shotCount: 3,
    pierceCount: 1,
    silhouette: 'knight_crest',
    accentColor: '#F8FAFC',
    secondaryColor: '#F97316',
    priceCoins: 44000,
    priceSecondary: 6400,
    orbitRadius: 42,
    orbitSpeed: 2.3,
    cooldownSec: 1.5,
    powerFactor: 0.4,
  }),
  makePet({
    id: 'pet_alphamon_oryu',
    name: 'Alphamon Ouryu',
    franchise: 'Digimon',
    rarity: 'mítico',
    role: 'utilidad',
    elementEffect: 'shock',
    title: 'Fuerza Alfa',
    description: 'Caballero legendario que acelera tu ritmo de combate y libera ondas de choque.',
    abilityLabel: 'Pulso Alfa + Haste cada 4.4s',
    abilityKind: 'tactical_aura',
    silhouette: 'knight_crest',
    accentColor: '#1E293B',
    secondaryColor: '#FACC15',
    priceCoins: 39000,
    priceSecondary: 5600,
    orbitRadius: 41,
    orbitSpeed: 2.2,
    cooldownSec: 4.4,
    powerFactor: 0.85,
  }),

  // ================= BAKUGAN (14 NUEVOS -> 16 TOTAL) =================
  makePet({
    id: 'pet_tigrerra_haos',
    name: 'Tigrerra Esfera Haos',
    franchise: 'Bakugan',
    rarity: 'raro',
    role: 'ataque',
    elementEffect: 'shock',
    title: 'Colmillo Solar',
    description: 'Bakugan felina de luz que corta enemigos con ráfagas dobles rápidas.',
    abilityLabel: 'Corte Haos Doble cada 1.6s',
    abilityKind: 'projectile',
    shotCount: 2,
    silhouette: 'baku_haos',
    accentColor: '#E2E8F0',
    secondaryColor: '#38BDF8',
    priceCoins: 8100,
    priceSecondary: 1040,
    orbitRadius: 36,
    orbitSpeed: 2.15,
    cooldownSec: 1.6,
    powerFactor: 0.34,
  }),
  makePet({
    id: 'pet_gorem_sub',
    name: 'Gorem Esfera Subterra',
    franchise: 'Bakugan',
    rarity: 'raro',
    role: 'defensa',
    elementEffect: 'none',
    title: 'Escudo Megalítico',
    description: 'Coloso esférico de tierra que genera escudo protector periódico.',
    abilityLabel: 'Barrera Subterra cada 9.6s',
    abilityKind: 'shield_pulse',
    silhouette: 'baku_subterra',
    accentColor: '#B45309',
    secondaryColor: '#FDE047',
    priceCoins: 8500,
    priceSecondary: 1100,
    orbitRadius: 36,
    orbitSpeed: 1.55,
    cooldownSec: 9.6,
    powerFactor: 0.08,
  }),
  makePet({
    id: 'pet_skyress_ven',
    name: 'Skyress Esfera Ventus',
    franchise: 'Bakugan',
    rarity: 'épico',
    role: 'utilidad',
    elementEffect: 'none',
    title: 'Vendaval Verde',
    description: 'Fénix esférico del viento que impulsa velocidad y dispara cuchillas de aire.',
    abilityLabel: 'Vendaval + Velocidad cada 4.8s',
    abilityKind: 'tactical_aura',
    silhouette: 'baku_ventus',
    accentColor: '#10B981',
    secondaryColor: '#FEF08A',
    priceCoins: 13200,
    priceSecondary: 1790,
    orbitRadius: 37,
    orbitSpeed: 2.35,
    cooldownSec: 4.8,
    powerFactor: 0.68,
  }),
  makePet({
    id: 'pet_preyas_aquos',
    name: 'Preyas Esfera Aquos',
    franchise: 'Bakugan',
    rarity: 'común',
    role: 'ataque',
    elementEffect: 'chill',
    title: 'Camaleón Acuático',
    description: 'Bakugan ágil que dispara orbes de agua helada que ralentizan.',
    abilityLabel: 'Orbe Aquos cada 1.7s',
    abilityKind: 'projectile',
    shotCount: 1,
    silhouette: 'baku_aquos',
    accentColor: '#0284C7',
    secondaryColor: '#22D3EE',
    priceCoins: 4900,
    priceSecondary: 620,
    orbitRadius: 34,
    orbitSpeed: 2.0,
    cooldownSec: 1.7,
    powerFactor: 0.42,
  }),
  makePet({
    id: 'pet_sirenoid_aquos',
    name: 'Sirenoid Esfera Aquos',
    franchise: 'Bakugan',
    rarity: 'raro',
    role: 'apoyo',
    elementEffect: 'chill',
    title: 'Canto Abisal',
    description: 'Emite ondas armónicas de agua que curan y protegen al portador.',
    abilityLabel: 'Armonía Aquos + Escudo cada 9.4s',
    abilityKind: 'shield_pulse',
    silhouette: 'baku_aquos',
    accentColor: '#06B6D4',
    secondaryColor: '#F472B6',
    priceCoins: 9100,
    priceSecondary: 1200,
    orbitRadius: 36,
    orbitSpeed: 1.85,
    cooldownSec: 9.4,
    powerFactor: 0.08,
  }),
  makePet({
    id: 'pet_reaper_darkus',
    name: 'Reaper Esfera Darkus',
    franchise: 'Bakugan',
    rarity: 'común',
    role: 'ataque',
    elementEffect: 'poison',
    title: 'Guadaña Sombría',
    description: 'Esfera Darkus clásica que lanza proyectiles corrosivos oscuros.',
    abilityLabel: 'Hoz Darkus cada 1.75s',
    abilityKind: 'projectile',
    shotCount: 1,
    silhouette: 'baku_darkus',
    accentColor: '#6D28D9',
    secondaryColor: '#F43F5E',
    priceCoins: 5000,
    priceSecondary: 650,
    orbitRadius: 35,
    orbitSpeed: 1.9,
    cooldownSec: 1.75,
    powerFactor: 0.43,
  }),
  makePet({
    id: 'pet_griffon_pyrus',
    name: 'Griffon Esfera Pyrus',
    franchise: 'Bakugan',
    rarity: 'común',
    role: 'ataque',
    elementEffect: 'burn',
    title: 'Garra Ígnea',
    description: 'Bestia alada Pyrus que lanza chispas incendiarias al frente.',
    abilityLabel: 'Chispa Pyrus cada 1.65s',
    abilityKind: 'projectile',
    shotCount: 1,
    silhouette: 'baku_pyrus',
    accentColor: '#DC2626',
    secondaryColor: '#FB923C',
    priceCoins: 4700,
    priceSecondary: 590,
    orbitRadius: 34,
    orbitSpeed: 1.95,
    cooldownSec: 1.65,
    powerFactor: 0.41,
  }),
  makePet({
    id: 'pet_cycloid_sub',
    name: 'Cycloid Esfera Subterra',
    franchise: 'Bakugan',
    rarity: 'común',
    role: 'defensa',
    elementEffect: 'none',
    title: 'Martillo Sísmico',
    description: 'Golpea el suelo a su alrededor repeliendo enemigos cercanos.',
    abilityLabel: 'Choque Sísmico cada 4.5s',
    abilityKind: 'shockwave',
    silhouette: 'baku_subterra',
    accentColor: '#92400E',
    secondaryColor: '#F59E0B',
    priceCoins: 5200,
    priceSecondary: 670,
    orbitRadius: 35,
    orbitSpeed: 1.65,
    cooldownSec: 4.5,
    powerFactor: 0.74,
  }),
  makePet({
    id: 'pet_harpy_ventus',
    name: 'Harpus Esfera Ventus',
    franchise: 'Bakugan',
    rarity: 'raro',
    role: 'utilidad',
    elementEffect: 'none',
    title: 'Pluma Cortante',
    description: 'Dispara plumas veloces de viento sin perder movilidad.',
    abilityLabel: 'Plumas Gemelas cada 1.5s',
    abilityKind: 'projectile',
    shotCount: 2,
    silhouette: 'baku_ventus',
    accentColor: '#22C55E',
    secondaryColor: '#BAE6FD',
    priceCoins: 7700,
    priceSecondary: 990,
    orbitRadius: 36,
    orbitSpeed: 2.3,
    cooldownSec: 1.5,
    powerFactor: 0.31,
  }),
  makePet({
    id: 'pet_helios_mk2',
    name: 'Helios MK-II Pyrus',
    franchise: 'Bakugan',
    rarity: 'legendario',
    role: 'ataque',
    elementEffect: 'burn',
    title: 'Cañón Ragnarök',
    description: 'Dragón cíborg Pyrus que descarga ráfagas triples perforantes.',
    abilityLabel: 'Triple Ragnarök cada 1.65s',
    abilityKind: 'projectile',
    shotCount: 3,
    pierceCount: 1,
    silhouette: 'baku_pyrus',
    accentColor: '#B91C1C',
    secondaryColor: '#22D3EE',
    priceCoins: 24200,
    priceSecondary: 3350,
    orbitRadius: 39,
    orbitSpeed: 2.1,
    cooldownSec: 1.65,
    powerFactor: 0.36,
  }),
  makePet({
    id: 'pet_percival_dark',
    name: 'Percival Esfera Darkus',
    franchise: 'Bakugan',
    rarity: 'épico',
    role: 'ataque',
    elementEffect: 'poison',
    title: 'Tormenta Negra',
    description: 'Caballero oscuro esférico que desata ondas corrosivas en área.',
    abilityLabel: 'Tormenta Darkus cada 3.9s',
    abilityKind: 'shockwave',
    silhouette: 'baku_darkus',
    accentColor: '#7E22CE',
    secondaryColor: '#FDE047',
    priceCoins: 14900,
    priceSecondary: 2080,
    orbitRadius: 37,
    orbitSpeed: 2.05,
    cooldownSec: 3.9,
    powerFactor: 0.88,
  }),
  makePet({
    id: 'pet_nemus_haos',
    name: 'Nemus Esfera Haos',
    franchise: 'Bakugan',
    rarity: 'épico',
    role: 'apoyo',
    elementEffect: 'shock',
    title: 'Báculo Prisma',
    description: 'Hechicero luminoso que potencia velocidad y libera destellos eléctricos.',
    abilityLabel: 'Destello Prisma cada 4.6s',
    abilityKind: 'tactical_aura',
    silhouette: 'baku_haos',
    accentColor: '#FDE047',
    secondaryColor: '#8B5CF6',
    priceCoins: 14400,
    priceSecondary: 1980,
    orbitRadius: 38,
    orbitSpeed: 1.95,
    cooldownSec: 4.6,
    powerFactor: 0.72,
  }),
  makePet({
    id: 'pet_elfin_aquos',
    name: 'Elfin Esfera Aquos',
    franchise: 'Bakugan',
    rarity: 'épico',
    role: 'utilidad',
    elementEffect: 'chill',
    title: 'Doble Ráfaga Dual',
    description: 'Lanza esferas de agua gemelas que frenan el avance enemigo.',
    abilityLabel: 'Doble Aquos cada 1.5s',
    abilityKind: 'projectile',
    shotCount: 2,
    silhouette: 'baku_aquos',
    accentColor: '#38BDF8',
    secondaryColor: '#EC4899',
    priceCoins: 13600,
    priceSecondary: 1840,
    orbitRadius: 37,
    orbitSpeed: 2.2,
    cooldownSec: 1.5,
    powerFactor: 0.35,
  }),
  makePet({
    id: 'pet_naga_silent',
    name: 'Naga Esfera Infinita',
    franchise: 'Bakugan',
    rarity: 'mítico',
    role: 'ataque',
    elementEffect: 'shock',
    title: 'Núcleo Silencioso',
    description: 'Guardián blanco del Núcleo Silencioso que emite ondas de choque supremas.',
    abilityLabel: 'Onda Infinita cada 3.35s',
    abilityKind: 'shockwave',
    silhouette: 'baku_haos',
    accentColor: '#F1F5F9',
    secondaryColor: '#A855F7',
    priceCoins: 41000,
    priceSecondary: 5900,
    orbitRadius: 41,
    orbitSpeed: 2.25,
    cooldownSec: 3.35,
    powerFactor: 1.06,
  }),
  // ================= 50 NUEVAS MASCOTAS CHIBI 3D (EXPANSIÓN DESPERTAR CHIBI & TORRE) =================
  // --- 17 POKÉMON CHIBI 3D NUEVOS ---
  makePet({
    id: 'pet_pikabolt_dx',
    name: 'Pikachu Volt-DX',
    franchise: 'Pokémon',
    rarity: 'raro',
    role: 'ataque',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'shock',
    title: 'Cola Relámpago DX',
    description: 'Chibi eléctrico velocísimo que dispara descargas en abanico con chispa continua.',
    abilityLabel: 'Ráfaga Volt-DX cada 1.38s',
    abilityKind: 'projectile',
    shotCount: 2,
    silhouette: 'electric_ears',
    accentColor: '#FDE047',
    secondaryColor: '#0EA5E9',
    priceCoins: 7600,
    priceSecondary: 980,
    orbitRadius: 36,
    orbitSpeed: 2.38,
    cooldownSec: 1.38,
    powerFactor: 0.34,
  }),
  makePet({
    id: 'pet_blazikick',
    name: 'Blaziken Chibi Ígneo',
    franchise: 'Pokémon',
    rarity: 'épico',
    role: 'ataque',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'burn',
    title: 'Patada Ígnea',
    description: 'Luchador emplumado que proyecta estelas ardientes perforantes en carrera.',
    abilityLabel: 'Doble Ígnea cada 1.5s',
    abilityKind: 'projectile',
    shotCount: 2,
    pierceCount: 1,
    silhouette: 'nova_phoenix',
    accentColor: '#EA580C',
    secondaryColor: '#FACC15',
    priceCoins: 14200,
    priceSecondary: 1920,
    orbitRadius: 37,
    orbitSpeed: 2.25,
    cooldownSec: 1.5,
    powerFactor: 0.37,
  }),
  makePet({
    id: 'pet_scizor_edge',
    name: 'Scizor Filo Carmesí',
    franchise: 'Pokémon',
    rarity: 'épico',
    role: 'ataque',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'none',
    title: 'Puño Bala Acero',
    description: 'Mantis blindada que lanza cuchillas gemelas de alta cadencia sobre el flanco.',
    abilityLabel: 'Filos Gemelos cada 1.32s',
    abilityKind: 'projectile',
    shotCount: 2,
    silhouette: 'mecha_striker',
    accentColor: '#DC2626',
    secondaryColor: '#E2E8F0',
    priceCoins: 13800,
    priceSecondary: 1860,
    orbitRadius: 36,
    orbitSpeed: 2.4,
    cooldownSec: 1.32,
    powerFactor: 0.36,
  }),
  makePet({
    id: 'pet_dragapult_jet',
    name: 'Dragapult Fantasma',
    franchise: 'Pokémon',
    rarity: 'legendario',
    role: 'ataque',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'poison',
    title: 'Dracoflechas Stealth',
    description: 'Dragón supersónico que dispara tríos de proyectiles espectrales con perforación.',
    abilityLabel: 'Triple Dracoflecha cada 1.48s',
    abilityKind: 'projectile',
    shotCount: 3,
    pierceCount: 1,
    silhouette: 'phantom_reaper',
    accentColor: '#0F766E',
    secondaryColor: '#F43F5E',
    priceCoins: 24500,
    priceSecondary: 3420,
    orbitRadius: 39,
    orbitSpeed: 2.35,
    cooldownSec: 1.48,
    powerFactor: 0.35,
  }),
  makePet({
    id: 'pet_zeraora_volt',
    name: 'Zeraora Plasma Chibi',
    franchise: 'Pokémon',
    rarity: 'mítico',
    role: 'ataque',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'shock',
    title: 'Puños de Plasma',
    description: 'Bestia eléctrica mítica que descarga ráfagas triples de plasma con parálisis.',
    abilityLabel: 'Trío Plasma cada 1.35s',
    abilityKind: 'projectile',
    shotCount: 3,
    pierceCount: 2,
    silhouette: 'celestial_fox',
    accentColor: '#FACC15',
    secondaryColor: '#22D3EE',
    priceCoins: 42000,
    priceSecondary: 6100,
    orbitRadius: 40,
    orbitSpeed: 2.5,
    cooldownSec: 1.35,
    powerFactor: 0.38,
  }),
  makePet({
    id: 'pet_garde_lunar',
    name: 'Gardevoir Lunar',
    franchise: 'Pokémon',
    rarity: 'raro',
    role: 'apoyo',
    tacticalRole: 'apoyo',
    wave: 2,
    elementEffect: 'chill',
    title: 'Velo Astral',
    description: 'Guardián psíquico que restaura escudo y acelera la energía defensiva en combate.',
    abilityLabel: 'Velo Astral cada 5.0s',
    abilityKind: 'shield_pulse',
    silhouette: 'psychic_orb',
    accentColor: '#34D399',
    secondaryColor: '#C084FC',
    priceCoins: 8200,
    priceSecondary: 1080,
    orbitRadius: 38,
    orbitSpeed: 1.9,
    cooldownSec: 5.0,
    powerFactor: 0.8,
  }),
  makePet({
    id: 'pet_togekiss_grace',
    name: 'Togekiss Jubileo',
    franchise: 'Pokémon',
    rarity: 'común',
    role: 'apoyo',
    tacticalRole: 'apoyo',
    wave: 2,
    elementEffect: 'none',
    title: 'Brisa Dichosa',
    description: 'Espíritu alado que emite auras de ligereza, velocidad y pulso táctico.',
    abilityLabel: 'Aura Dichosa cada 5.1s',
    abilityKind: 'tactical_aura',
    silhouette: 'angel_wing',
    accentColor: '#F8FAFC',
    secondaryColor: '#38BDF8',
    priceCoins: 5100,
    priceSecondary: 660,
    orbitRadius: 36,
    orbitSpeed: 2.0,
    cooldownSec: 5.1,
    powerFactor: 0.68,
  }),
  makePet({
    id: 'pet_blissey_pulse',
    name: 'Blissey Corazón',
    franchise: 'Pokémon',
    rarity: 'raro',
    role: 'apoyo',
    tacticalRole: 'apoyo',
    wave: 2,
    elementEffect: 'none',
    title: 'Pulso Vital',
    description: 'Compañero protector que refuerza el escudo del guerrero en momentos críticos.',
    abilityLabel: 'Escudo Vital cada 4.8s',
    abilityKind: 'shield_pulse',
    silhouette: 'leaf_bud',
    accentColor: '#F472B6',
    secondaryColor: '#FEF3C7',
    priceCoins: 7900,
    priceSecondary: 1020,
    orbitRadius: 36,
    orbitSpeed: 1.75,
    cooldownSec: 4.8,
    powerFactor: 0.84,
  }),
  makePet({
    id: 'pet_cresselia_crescent',
    name: 'Cresselia Creciente',
    franchise: 'Pokémon',
    rarity: 'legendario',
    role: 'apoyo',
    tacticalRole: 'apoyo',
    wave: 2,
    elementEffect: 'chill',
    title: 'Danza Lunar',
    description: 'Entidad lunar que irradia auras protectoras y recarga escudo con escarcha suave.',
    abilityLabel: 'Aura Lunar cada 4.3s',
    abilityKind: 'tactical_aura',
    silhouette: 'nova_phoenix',
    accentColor: '#EC4899',
    secondaryColor: '#67E8F9',
    priceCoins: 23800,
    priceSecondary: 3250,
    orbitRadius: 40,
    orbitSpeed: 2.05,
    cooldownSec: 4.3,
    powerFactor: 0.9,
  }),
  makePet({
    id: 'pet_espeon_prism',
    name: 'Espeon Prisma Solar',
    franchise: 'Pokémon',
    rarity: 'común',
    role: 'apoyo',
    tacticalRole: 'apoyo',
    wave: 2,
    elementEffect: 'shock',
    title: 'Reflejo Solar',
    description: 'Zorro psíquico que amplifica la cadencia de ataque y genera destellos solares.',
    abilityLabel: 'Aura Prisma cada 5.0s',
    abilityKind: 'tactical_aura',
    silhouette: 'celestial_fox',
    accentColor: '#C084FC',
    secondaryColor: '#FDE047',
    priceCoins: 5400,
    priceSecondary: 700,
    orbitRadius: 36,
    orbitSpeed: 2.1,
    cooldownSec: 5.0,
    powerFactor: 0.66,
  }),
  makePet({
    id: 'pet_tyranitar_crag',
    name: 'Tyranitar Titán Roca',
    franchise: 'Pokémon',
    rarity: 'épico',
    role: 'defensa',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'none',
    title: 'Terremoto Titán',
    description: 'Coloso blindado que desata ondas sísmicas de control para frenar hordas enteras.',
    abilityLabel: 'Sismo Titán cada 3.9s',
    abilityKind: 'shockwave',
    silhouette: 'geo_golem',
    accentColor: '#4D7C0F',
    secondaryColor: '#F59E0B',
    priceCoins: 14800,
    priceSecondary: 2040,
    orbitRadius: 37,
    orbitSpeed: 1.72,
    cooldownSec: 3.9,
    powerFactor: 0.89,
  }),
  makePet({
    id: 'pet_metagross_x',
    name: 'Metagross Núcleo-X',
    franchise: 'Pokémon',
    rarity: 'legendario',
    role: 'defensa',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'shock',
    title: 'Puño Meteoro X',
    description: 'Supercomputadora metálica con ondas gravitacionales de alto impacto y control.',
    abilityLabel: 'Onda Gravedad cada 3.55s',
    abilityKind: 'shockwave',
    silhouette: 'mecha_striker',
    accentColor: '#3B82F6',
    secondaryColor: '#F8FAFC',
    priceCoins: 24900,
    priceSecondary: 3480,
    orbitRadius: 38,
    orbitSpeed: 1.85,
    cooldownSec: 3.55,
    powerFactor: 0.96,
  }),
  makePet({
    id: 'pet_aegislash_shield',
    name: 'Aegislash Real',
    franchise: 'Pokémon',
    rarity: 'raro',
    role: 'defensa',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'none',
    title: 'Escudo Real',
    description: 'Espada y escudo espectrales que barren a los enemigos cercanos con pulso férreo.',
    abilityLabel: 'Barrido Real cada 4.2s',
    abilityKind: 'shockwave',
    silhouette: 'knight_crest',
    accentColor: '#F59E0B',
    secondaryColor: '#7C3AED',
    priceCoins: 8600,
    priceSecondary: 1120,
    orbitRadius: 36,
    orbitSpeed: 1.9,
    cooldownSec: 4.2,
    powerFactor: 0.81,
  }),
  makePet({
    id: 'pet_toxtricity_bass',
    name: 'Toxtricity Volt-Punk',
    franchise: 'Pokémon',
    rarity: 'común',
    role: 'utilidad',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'poison',
    title: 'Amplificador Tóxico',
    description: 'Emite ondas de veneno y estática que desgastan a los rivales en área.',
    abilityLabel: 'Onda Punk cada 4.35s',
    abilityKind: 'shockwave',
    silhouette: 'shadow_wisp',
    accentColor: '#A855F7',
    secondaryColor: '#FACC15',
    priceCoins: 5200,
    priceSecondary: 680,
    orbitRadius: 36,
    orbitSpeed: 2.0,
    cooldownSec: 4.35,
    powerFactor: 0.74,
  }),
  makePet({
    id: 'pet_gyarados_red',
    name: 'Gyarados Carmesí',
    franchise: 'Pokémon',
    rarity: 'legendario',
    role: 'ataque',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'chill',
    title: 'Torbellino Rojo',
    description: 'Sierpe marina legendaria que controla el campo con remolinos helados en área.',
    abilityLabel: 'Remolino Carmesí cada 3.6s',
    abilityKind: 'shockwave',
    silhouette: 'aqua_serpent',
    accentColor: '#EF4444',
    secondaryColor: '#38BDF8',
    priceCoins: 23600,
    priceSecondary: 3200,
    orbitRadius: 39,
    orbitSpeed: 2.05,
    cooldownSec: 3.6,
    powerFactor: 0.94,
  }),
  makePet({
    id: 'pet_latios_aero',
    name: 'Latios Aero-Jet',
    franchise: 'Pokémon',
    rarity: 'épico',
    role: 'utilidad',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'chill',
    title: 'Resplandor Jet',
    description: 'Dragón psíquico veloz que dispara lanzas gemelas perforantes de energía azul.',
    abilityLabel: 'Lanza Jet cada 1.42s',
    abilityKind: 'projectile',
    shotCount: 2,
    pierceCount: 1,
    silhouette: 'aqua_serpent',
    accentColor: '#2563EB',
    secondaryColor: '#E2E8F0',
    priceCoins: 14500,
    priceSecondary: 1960,
    orbitRadius: 38,
    orbitSpeed: 2.45,
    cooldownSec: 1.42,
    powerFactor: 0.36,
  }),
  makePet({
    id: 'pet_marshadow_shade',
    name: 'Marshadow Sombra',
    franchise: 'Pokémon',
    rarity: 'mítico',
    role: 'ataque',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'poison',
    title: 'Robasombra Supremo',
    description: 'Espíritu marcial de las sombras que castiga con ondas espectrales de máxima presión.',
    abilityLabel: 'Pulso Umbrío cada 3.3s',
    abilityKind: 'shockwave',
    silhouette: 'phantom_reaper',
    accentColor: '#334155',
    secondaryColor: '#22C55E',
    priceCoins: 43000,
    priceSecondary: 6200,
    orbitRadius: 39,
    orbitSpeed: 2.35,
    cooldownSec: 3.3,
    powerFactor: 1.07,
  }),

  // --- 17 DIGIMON CHIBI 3D NUEVOS ---
  makePet({
    id: 'pet_ulforce_v',
    name: 'UlforceVeedramon Chibi',
    franchise: 'Digimon',
    rarity: 'mítico',
    role: 'ataque',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'shock',
    title: 'V-Sabre Sónico',
    description: 'Caballero Real azul ultrarrápido que descarga ráfagas triples con velocidad divina.',
    abilityLabel: 'Triple V-Sabre cada 1.3s',
    abilityKind: 'projectile',
    shotCount: 3,
    pierceCount: 2,
    silhouette: 'mecha_striker',
    accentColor: '#0284C7',
    secondaryColor: '#FDE047',
    priceCoins: 44000,
    priceSecondary: 6350,
    orbitRadius: 41,
    orbitSpeed: 2.55,
    cooldownSec: 1.3,
    powerFactor: 0.39,
  }),
  makePet({
    id: 'pet_gallant_crimson',
    name: 'Gallantmon Carmesí',
    franchise: 'Digimon',
    rarity: 'legendario',
    role: 'ataque',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'burn',
    title: 'Lanza Gram',
    description: 'Paladín carmesí alado que perfora hordas con lanzas de energía sagrada y fuego.',
    abilityLabel: 'Doble Lanza Gram cada 1.48s',
    abilityKind: 'projectile',
    shotCount: 2,
    pierceCount: 2,
    silhouette: 'knight_crest',
    accentColor: '#DC2626',
    secondaryColor: '#F8FAFC',
    priceCoins: 25200,
    priceSecondary: 3500,
    orbitRadius: 39,
    orbitSpeed: 2.28,
    cooldownSec: 1.48,
    powerFactor: 0.42,
  }),
  makePet({
    id: 'pet_magnamon_gold',
    name: 'Magnamon Dorado',
    franchise: 'Digimon',
    rarity: 'épico',
    role: 'defensa',
    tacticalRole: 'apoyo',
    wave: 2,
    elementEffect: 'shock',
    title: 'Armadura Milagro',
    description: 'Guerrero de Chrome Digizoid dorado que regenera escudo firme en combate intenso.',
    abilityLabel: 'Escudo Milagro cada 4.4s',
    abilityKind: 'shield_pulse',
    silhouette: 'mecha_striker',
    accentColor: '#FACC15',
    secondaryColor: '#2563EB',
    priceCoins: 15200,
    priceSecondary: 2100,
    orbitRadius: 37,
    orbitSpeed: 2.0,
    cooldownSec: 4.4,
    powerFactor: 0.9,
  }),
  makePet({
    id: 'pet_imperial_dragon',
    name: 'Imperialdramon Chibi',
    franchise: 'Digimon',
    rarity: 'legendario',
    role: 'ataque',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'burn',
    title: 'Mega Muerte',
    description: 'Dragón imperial armado con cañón dorsal de ráfaga triple perforante.',
    abilityLabel: 'Mega Ráfaga cada 1.52s',
    abilityKind: 'projectile',
    shotCount: 3,
    pierceCount: 1,
    silhouette: 'flame_dragon',
    accentColor: '#1D4ED8',
    secondaryColor: '#F97316',
    priceCoins: 24800,
    priceSecondary: 3450,
    orbitRadius: 40,
    orbitSpeed: 2.15,
    cooldownSec: 1.52,
    powerFactor: 0.37,
  }),
  makePet({
    id: 'pet_mirage_gaoga',
    name: 'MirageGaogamon Chibi',
    franchise: 'Digimon',
    rarity: 'raro',
    role: 'ataque',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'chill',
    title: 'Garra Espejismo',
    description: 'Lobo cibernético veloz que lanza cuchillas lunares en abanico con efecto frío.',
    abilityLabel: 'Doble Luna cada 1.44s',
    abilityKind: 'projectile',
    shotCount: 2,
    silhouette: 'frost_wolf',
    accentColor: '#0EA5E9',
    secondaryColor: '#FDE047',
    priceCoins: 8400,
    priceSecondary: 1100,
    orbitRadius: 37,
    orbitSpeed: 2.38,
    cooldownSec: 1.44,
    powerFactor: 0.33,
  }),
  makePet({
    id: 'pet_angewomon_celest',
    name: 'Angewomon Celestial',
    franchise: 'Digimon',
    rarity: 'épico',
    role: 'apoyo',
    tacticalRole: 'apoyo',
    wave: 2,
    elementEffect: 'shock',
    title: 'Flecha Celestial',
    description: 'Arcángel luminoso que envuelve al usuario en aura curativa y destellos sagrados.',
    abilityLabel: 'Aura Celestial cada 4.5s',
    abilityKind: 'tactical_aura',
    silhouette: 'angel_wing',
    accentColor: '#F8FAFC',
    secondaryColor: '#EC4899',
    priceCoins: 14900,
    priceSecondary: 2020,
    orbitRadius: 39,
    orbitSpeed: 2.05,
    cooldownSec: 4.5,
    powerFactor: 0.85,
  }),
  makePet({
    id: 'pet_ophanimon_halo',
    name: 'Ophanimon Halo',
    franchise: 'Digimon',
    rarity: 'legendario',
    role: 'apoyo',
    tacticalRole: 'apoyo',
    wave: 2,
    elementEffect: 'none',
    title: 'Sefirot Sagrado',
    description: 'Serafín blindado en esmeralda que otorga escudo sagrado de alta resistencia.',
    abilityLabel: 'Escudo Sefirot cada 4.2s',
    abilityKind: 'shield_pulse',
    silhouette: 'angel_wing',
    accentColor: '#10B981',
    secondaryColor: '#FDE047',
    priceCoins: 23400,
    priceSecondary: 3180,
    orbitRadius: 39,
    orbitSpeed: 1.98,
    cooldownSec: 4.2,
    powerFactor: 0.96,
  }),
  makePet({
    id: 'pet_marineangemon',
    name: 'MarineAngemon Chibi',
    franchise: 'Digimon',
    rarity: 'común',
    role: 'apoyo',
    tacticalRole: 'apoyo',
    wave: 2,
    elementEffect: 'chill',
    title: 'Amor Oceánico',
    description: 'Pequeño espíritu marino que genera escudos constantes y aura apacible.',
    abilityLabel: 'Burbuja Escudo cada 5.2s',
    abilityKind: 'shield_pulse',
    silhouette: 'aqua_shell',
    accentColor: '#F9A8D4',
    secondaryColor: '#38BDF8',
    priceCoins: 5000,
    priceSecondary: 650,
    orbitRadius: 35,
    orbitSpeed: 2.0,
    cooldownSec: 5.2,
    powerFactor: 0.72,
  }),
  makePet({
    id: 'pet_lilymon_bloom',
    name: 'Lilymon Flor Real',
    franchise: 'Digimon',
    rarity: 'raro',
    role: 'apoyo',
    tacticalRole: 'apoyo',
    wave: 2,
    elementEffect: 'poison',
    title: 'Cañón Floral',
    description: 'Hada botánica que combina aura de velocidad táctica con esporas debilitantes.',
    abilityLabel: 'Aura Floral cada 4.8s',
    abilityKind: 'tactical_aura',
    silhouette: 'leaf_bud',
    accentColor: '#22C55E',
    secondaryColor: '#F43F5E',
    priceCoins: 8100,
    priceSecondary: 1050,
    orbitRadius: 37,
    orbitSpeed: 2.15,
    cooldownSec: 4.8,
    powerFactor: 0.78,
  }),
  makePet({
    id: 'pet_sakuyamon_kitsune',
    name: 'Sakuyamon Kitsune',
    franchise: 'Digimon',
    rarity: 'épico',
    role: 'apoyo',
    tacticalRole: 'apoyo',
    wave: 2,
    elementEffect: 'burn',
    title: 'Talismanes Dorados',
    description: 'Zorro místico dorado que potencia ritmo de combate y proyecta llamas sagradas.',
    abilityLabel: 'Aura Kitsune cada 4.35s',
    abilityKind: 'tactical_aura',
    silhouette: 'celestial_fox',
    accentColor: '#F59E0B',
    secondaryColor: '#A855F7',
    priceCoins: 14700,
    priceSecondary: 1990,
    orbitRadius: 38,
    orbitSpeed: 2.2,
    cooldownSec: 4.35,
    powerFactor: 0.86,
  }),
  makePet({
    id: 'pet_machinedra_cannon',
    name: 'Machinedramon Mini',
    franchise: 'Digimon',
    rarity: 'épico',
    role: 'defensa',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'shock',
    title: 'Giga Cañón Infinito',
    description: 'Bestia mecánica pesada que barre la arena con ondas de choque electromagnéticas.',
    abilityLabel: 'Giga Onda cada 3.85s',
    abilityKind: 'shockwave',
    silhouette: 'mecha_striker',
    accentColor: '#64748B',
    secondaryColor: '#EF4444',
    priceCoins: 15100,
    priceSecondary: 2060,
    orbitRadius: 38,
    orbitSpeed: 1.7,
    cooldownSec: 3.85,
    powerFactor: 0.91,
  }),
  makePet({
    id: 'pet_blackwargrey',
    name: 'BlackWarGreymon Chibi',
    franchise: 'Digimon',
    rarity: 'legendario',
    role: 'ataque',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'burn',
    title: 'Terra Destructora',
    description: 'Guerrero oscuro que detona una esfera de energía negra con daño expansivo.',
    abilityLabel: 'Terra Oscura cada 3.5s',
    abilityKind: 'shockwave',
    silhouette: 'knight_crest',
    accentColor: '#1E293B',
    secondaryColor: '#F97316',
    priceCoins: 24700,
    priceSecondary: 3400,
    orbitRadius: 39,
    orbitSpeed: 2.05,
    cooldownSec: 3.5,
    powerFactor: 0.98,
  }),
  makePet({
    id: 'pet_piedmon_trump',
    name: 'Piedmon Espada Trío',
    franchise: 'Digimon',
    rarity: 'raro',
    role: 'utilidad',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'poison',
    title: 'Espadas Triunfo',
    description: 'Bufón sombrío que despliega ondas cortantes y venenosas para controlar grupos.',
    abilityLabel: 'Onda Triunfo cada 4.1s',
    abilityKind: 'shockwave',
    silhouette: 'phantom_reaper',
    accentColor: '#7C3AED',
    secondaryColor: '#F43F5E',
    priceCoins: 8700,
    priceSecondary: 1140,
    orbitRadius: 37,
    orbitSpeed: 2.1,
    cooldownSec: 4.1,
    powerFactor: 0.8,
  }),
  makePet({
    id: 'pet_craniummon_wall',
    name: 'Craniummon Bastión',
    franchise: 'Digimon',
    rarity: 'común',
    role: 'defensa',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'none',
    title: 'Vals del Fin',
    description: 'Caballero oscuro con escudo Avalon que repele agresores en corta distancia.',
    abilityLabel: 'Pulso Bastión cada 4.4s',
    abilityKind: 'shockwave',
    silhouette: 'geo_golem',
    accentColor: '#312E81',
    secondaryColor: '#38BDF8',
    priceCoins: 5500,
    priceSecondary: 710,
    orbitRadius: 35,
    orbitSpeed: 1.75,
    cooldownSec: 4.4,
    powerFactor: 0.76,
  }),
  makePet({
    id: 'pet_jesmon_blade',
    name: 'Jesmon Espada Real',
    franchise: 'Digimon',
    rarity: 'mítico',
    role: 'ataque',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'burn',
    title: 'OS Generics',
    description: 'Caballero blanco de filos cristalinos que dispara tríos perforantes de altísima cadencia.',
    abilityLabel: 'Filos OS cada 1.28s',
    abilityKind: 'projectile',
    shotCount: 3,
    pierceCount: 2,
    silhouette: 'knight_crest',
    accentColor: '#F8FAFC',
    secondaryColor: '#EF4444',
    priceCoins: 44500,
    priceSecondary: 6400,
    orbitRadius: 41,
    orbitSpeed: 2.5,
    cooldownSec: 1.28,
    powerFactor: 0.4,
  }),
  makePet({
    id: 'pet_susanoomon_zero',
    name: 'Susanoomon Zero',
    franchise: 'Digimon',
    rarity: 'mítico',
    role: 'ataque',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'shock',
    title: 'Espada Celestial Zero',
    description: 'Deidad digital que desata ondas eléctricas masivas capaces de quebrar la arena.',
    abilityLabel: 'Tormenta Zero cada 3.25s',
    abilityKind: 'shockwave',
    silhouette: 'nova_phoenix',
    accentColor: '#B91C1C',
    secondaryColor: '#FDE047',
    priceCoins: 45000,
    priceSecondary: 6500,
    orbitRadius: 42,
    orbitSpeed: 2.25,
    cooldownSec: 3.25,
    powerFactor: 1.1,
  }),
  makePet({
    id: 'pet_dorugora_alpha',
    name: 'Dorugoramon Alpha',
    franchise: 'Digimon',
    rarity: 'común',
    role: 'utilidad',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'none',
    title: 'Pulso Anticuerpo X',
    description: 'Dragón acorazado ágil que lanza proyectiles frontales con ritmo constante.',
    abilityLabel: 'Disparo Alpha cada 1.55s',
    abilityKind: 'projectile',
    shotCount: 1,
    silhouette: 'cyber_dino',
    accentColor: '#7C3AED',
    secondaryColor: '#FACC15',
    priceCoins: 5300,
    priceSecondary: 690,
    orbitRadius: 36,
    orbitSpeed: 2.1,
    cooldownSec: 1.55,
    powerFactor: 0.39,
  }),

  // --- 16 BAKUGAN CHIBI 3D NUEVOS ---
  makePet({
    id: 'pet_appollonir_pyrus',
    name: 'Apollonir Esfera Pyrus',
    franchise: 'Bakugan',
    rarity: 'legendario',
    role: 'ataque',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'burn',
    title: 'Dragón Solar Pyrus',
    description: 'Guerrero legendario Pyrus que dispara tríos de fuego perforante a gran velocidad.',
    abilityLabel: 'Triple Solar cada 1.5s',
    abilityKind: 'projectile',
    shotCount: 3,
    pierceCount: 1,
    silhouette: 'baku_pyrus',
    accentColor: '#DC2626',
    secondaryColor: '#FDE047',
    priceCoins: 24400,
    priceSecondary: 3360,
    orbitRadius: 39,
    orbitSpeed: 2.25,
    cooldownSec: 1.5,
    powerFactor: 0.37,
  }),
  makePet({
    id: 'pet_cross_drago',
    name: 'Cross Dragonoid Pyrus',
    franchise: 'Bakugan',
    rarity: 'mítico',
    role: 'ataque',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'burn',
    title: 'Cañón Máximo Drago',
    description: 'Evolución suprema con alas en cruz que descarga ráfagas triples incinerantes.',
    abilityLabel: 'Cruz Máxima cada 1.32s',
    abilityKind: 'projectile',
    shotCount: 3,
    pierceCount: 2,
    silhouette: 'nova_phoenix',
    accentColor: '#EF4444',
    secondaryColor: '#FACC15',
    priceCoins: 43500,
    priceSecondary: 6250,
    orbitRadius: 41,
    orbitSpeed: 2.42,
    cooldownSec: 1.32,
    powerFactor: 0.4,
  }),
  makePet({
    id: 'pet_farbros_pyrus',
    name: 'Farbros Esfera Mecánica',
    franchise: 'Bakugan',
    rarity: 'épico',
    role: 'ataque',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'burn',
    title: 'Sistema FARBAS',
    description: 'Dragón mecánico blindado que libera ondas térmicas de control zonal.',
    abilityLabel: 'Onda FARBAS cada 3.85s',
    abilityKind: 'shockwave',
    silhouette: 'mecha_striker',
    accentColor: '#991B1B',
    secondaryColor: '#38BDF8',
    priceCoins: 14600,
    priceSecondary: 1980,
    orbitRadius: 38,
    orbitSpeed: 1.88,
    cooldownSec: 3.85,
    powerFactor: 0.9,
  }),
  makePet({
    id: 'pet_rubanoid_crimson',
    name: 'Rubanoid Rubí Pyrus',
    franchise: 'Bakugan',
    rarity: 'raro',
    role: 'ataque',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'burn',
    title: 'Dardo Rubí',
    description: 'Esfera de cristal rojo que dispara haces dobles con quemadura continua.',
    abilityLabel: 'Haces Rubí cada 1.52s',
    abilityKind: 'projectile',
    shotCount: 2,
    silhouette: 'baku_pyrus',
    accentColor: '#E11D48',
    secondaryColor: '#FDE047',
    priceCoins: 8300,
    priceSecondary: 1090,
    orbitRadius: 36,
    orbitSpeed: 2.22,
    cooldownSec: 1.52,
    powerFactor: 0.34,
  }),
  makePet({
    id: 'pet_brontes_haos',
    name: 'Brontes Esfera Haos',
    franchise: 'Bakugan',
    rarity: 'común',
    role: 'apoyo',
    tacticalRole: 'apoyo',
    wave: 2,
    elementEffect: 'shock',
    title: 'Ilusión Prisma',
    description: 'Esfera ilusionista Haos que refuerza el aura táctica y acelera la movilidad.',
    abilityLabel: 'Aura Ilusión cada 5.05s',
    abilityKind: 'tactical_aura',
    silhouette: 'baku_haos',
    accentColor: '#E2E8F0',
    secondaryColor: '#A855F7',
    priceCoins: 5250,
    priceSecondary: 675,
    orbitRadius: 36,
    orbitSpeed: 2.05,
    cooldownSec: 5.05,
    powerFactor: 0.69,
  }),
  makePet({
    id: 'pet_saint_nemus',
    name: 'Saint Nemus Haos',
    franchise: 'Bakugan',
    rarity: 'legendario',
    role: 'apoyo',
    tacticalRole: 'apoyo',
    wave: 2,
    elementEffect: 'shock',
    title: 'Santuario Haos',
    description: 'Evolución celestial de Nemus que concede escudos radiantes de alto aguante.',
    abilityLabel: 'Escudo Santuario cada 4.25s',
    abilityKind: 'shield_pulse',
    silhouette: 'angel_wing',
    accentColor: '#FEF08A',
    secondaryColor: '#38BDF8',
    priceCoins: 23900,
    priceSecondary: 3260,
    orbitRadius: 39,
    orbitSpeed: 2.05,
    cooldownSec: 4.25,
    powerFactor: 0.94,
  }),
  makePet({
    id: 'pet_aranaut_haos',
    name: 'Aranaut Esfera Haos',
    franchise: 'Bakugan',
    rarity: 'raro',
    role: 'apoyo',
    tacticalRole: 'apoyo',
    wave: 2,
    elementEffect: 'none',
    title: 'Aurora Táctica',
    description: 'Guerrero luminoso que proyecta escudo brillante y protege el flanco del aliado.',
    abilityLabel: 'Escudo Aurora cada 4.75s',
    abilityKind: 'shield_pulse',
    silhouette: 'baku_haos',
    accentColor: '#FDE047',
    secondaryColor: '#0EA5E9',
    priceCoins: 8450,
    priceSecondary: 1110,
    orbitRadius: 37,
    orbitSpeed: 2.0,
    cooldownSec: 4.75,
    powerFactor: 0.83,
  }),
  makePet({
    id: 'pet_lumagrowl_haos',
    name: 'Lumagrowl Lobo Haos',
    franchise: 'Bakugan',
    rarity: 'épico',
    role: 'utilidad',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'shock',
    title: 'Colmillo Destello',
    description: 'Lobo blanco dorado que persigue objetivos disparando ráfagas eléctricas gemelas.',
    abilityLabel: 'Doble Destello cada 1.4s',
    abilityKind: 'projectile',
    shotCount: 2,
    pierceCount: 1,
    silhouette: 'celestial_fox',
    accentColor: '#F8FAFC',
    secondaryColor: '#F59E0B',
    priceCoins: 14300,
    priceSecondary: 1940,
    orbitRadius: 38,
    orbitSpeed: 2.4,
    cooldownSec: 1.4,
    powerFactor: 0.36,
  }),
  makePet({
    id: 'pet_minx_elfin',
    name: 'Minx Elfin Aquos',
    franchise: 'Bakugan',
    rarity: 'común',
    role: 'apoyo',
    tacticalRole: 'apoyo',
    wave: 2,
    elementEffect: 'chill',
    title: 'Burbuja Estrella',
    description: 'Compañera Aquos alegre que envuelve al usuario en burbujas protectoras.',
    abilityLabel: 'Escudo Burbuja cada 5.1s',
    abilityKind: 'shield_pulse',
    silhouette: 'baku_aquos',
    accentColor: '#38BDF8',
    secondaryColor: '#F472B6',
    priceCoins: 5150,
    priceSecondary: 665,
    orbitRadius: 36,
    orbitSpeed: 2.15,
    cooldownSec: 5.1,
    powerFactor: 0.74,
  }),
  makePet({
    id: 'pet_akwimos_aquos',
    name: 'Akwimos Esfera Aquos',
    franchise: 'Bakugan',
    rarity: 'raro',
    role: 'utilidad',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'chill',
    title: 'Marea Abisal',
    description: 'Cazador acuático con gafas de buceo que ralentiza enemigos con pulsos gélidos.',
    abilityLabel: 'Pulso Abisal cada 4.1s',
    abilityKind: 'shockwave',
    silhouette: 'aqua_serpent',
    accentColor: '#0284C7',
    secondaryColor: '#2DD4BF',
    priceCoins: 8550,
    priceSecondary: 1125,
    orbitRadius: 37,
    orbitSpeed: 2.05,
    cooldownSec: 4.1,
    powerFactor: 0.81,
  }),
  makePet({
    id: 'pet_phosphos_aquos',
    name: 'Phosphos Tricéfalo Aquos',
    franchise: 'Bakugan',
    rarity: 'épico',
    role: 'ataque',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'poison',
    title: 'Veneno Tri-Cabeza',
    description: 'Hidra acuática venenosa que impregna el terreno con ondas corrosivas continuas.',
    abilityLabel: 'Onda Venenosa cada 3.8s',
    abilityKind: 'shockwave',
    silhouette: 'aqua_serpent',
    accentColor: '#0EA5E9',
    secondaryColor: '#22C55E',
    priceCoins: 14750,
    priceSecondary: 2010,
    orbitRadius: 38,
    orbitSpeed: 2.0,
    cooldownSec: 3.8,
    powerFactor: 0.89,
  }),
  makePet({
    id: 'pet_altair_ventus',
    name: 'Altair Ciber-Ventus',
    franchise: 'Bakugan',
    rarity: 'raro',
    role: 'ataque',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'shock',
    title: 'Láser Aéreo',
    description: 'Halcón cibernético Ventus que dispara dardos triples ligeros a alta velocidad.',
    abilityLabel: 'Dardos Altair cada 1.44s',
    abilityKind: 'projectile',
    shotCount: 3,
    silhouette: 'baku_ventus',
    accentColor: '#10B981',
    secondaryColor: '#FACC15',
    priceCoins: 8800,
    priceSecondary: 1150,
    orbitRadius: 38,
    orbitSpeed: 2.48,
    cooldownSec: 1.44,
    powerFactor: 0.3,
  }),
  makePet({
    id: 'pet_master_ingram',
    name: 'Master Ingram Ventus',
    franchise: 'Bakugan',
    rarity: 'épico',
    role: 'utilidad',
    tacticalRole: 'hostigamiento',
    wave: 2,
    elementEffect: 'none',
    title: 'Ciclón Ninja',
    description: 'Ninja alado Ventus que lanza shurikens gemelos perforantes desde ángulos cerrados.',
    abilityLabel: 'Shurikens Ninja cada 1.35s',
    abilityKind: 'projectile',
    shotCount: 2,
    pierceCount: 1,
    silhouette: 'baku_ventus',
    accentColor: '#059669',
    secondaryColor: '#E2E8F0',
    priceCoins: 14400,
    priceSecondary: 1960,
    orbitRadius: 38,
    orbitSpeed: 2.5,
    cooldownSec: 1.35,
    powerFactor: 0.37,
  }),
  makePet({
    id: 'pet_vulcan_subterra',
    name: 'Vulcan Esfera Subterra',
    franchise: 'Bakugan',
    rarity: 'común',
    role: 'defensa',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'none',
    title: 'Puño Titánico',
    description: 'Titán de bronce y roca que castiga a los enemigos cercanos con choques pesados.',
    abilityLabel: 'Choque Bronce cada 4.45s',
    abilityKind: 'shockwave',
    silhouette: 'geo_golem',
    accentColor: '#B45309',
    secondaryColor: '#FBBF24',
    priceCoins: 5450,
    priceSecondary: 705,
    orbitRadius: 35,
    orbitSpeed: 1.68,
    cooldownSec: 4.45,
    powerFactor: 0.77,
  }),
  makePet({
    id: 'pet_rex_vulcan',
    name: 'Rex Vulcan Subterra',
    franchise: 'Bakugan',
    rarity: 'épico',
    role: 'defensa',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'burn',
    title: 'Martillo Magma',
    description: 'Gólem acorazado de magma que fractura el suelo con ondas ardientes expansivas.',
    abilityLabel: 'Impacto Magma cada 3.78s',
    abilityKind: 'shockwave',
    silhouette: 'geo_golem',
    accentColor: '#78350F',
    secondaryColor: '#F97316',
    priceCoins: 15000,
    priceSecondary: 2050,
    orbitRadius: 37,
    orbitSpeed: 1.72,
    cooldownSec: 3.78,
    powerFactor: 0.92,
  }),
  makePet({
    id: 'pet_phantom_dharak',
    name: 'Phantom Dharak Darkus',
    franchise: 'Bakugan',
    rarity: 'mítico',
    role: 'ataque',
    tacticalRole: 'control',
    wave: 2,
    elementEffect: 'poison',
    title: 'Cañón Caos Fantasma',
    description: 'Emperador Darkus alado que desata ondas de oscuridad pura sobre todo el cuadrante.',
    abilityLabel: 'Onda Dharak cada 3.25s',
    abilityKind: 'shockwave',
    silhouette: 'phantom_reaper',
    accentColor: '#4C1D95',
    secondaryColor: '#F43F5E',
    priceCoins: 44800,
    priceSecondary: 6450,
    orbitRadius: 42,
    orbitSpeed: 2.3,
    cooldownSec: 3.25,
    powerFactor: 1.09,
  }),
];

const PET_BY_ID = new Map<string, MiniPetDef>(MINI_PETS_CATALOG.map((p) => [p.id, p]));

export const PET_WAVE_2_IDS = new Set<string>(
  MINI_PETS_CATALOG.filter((p) => p.wave === 2).map((p) => p.id)
);

export function getPetTacticalRole(pet: MiniPetDef): PetTacticalRole {
  return inferPetTacticalRole(pet);
}

export function toEnemyPetRole(
  pet: MiniPetDef
): 'harasser' | 'support' | 'flanker' {
  return PET_TACTICAL_ROLE_META[getPetTacticalRole(pet)].enemyRole;
}

export function getMiniPetById(petId?: string | null): MiniPetDef | undefined {
  if (!petId) return undefined;
  return PET_BY_ID.get(petId);
}

export type PetAnimStyle =
  | 'volt_ear_hop'
  | 'dragon_breath_recoil'
  | 'shell_hydro_spin'
  | 'petal_twirl_bloom'
  | 'wisp_phase_blink'
  | 'psychic_levitate_pulse'
  | 'dino_jaw_lunge'
  | 'wolf_moon_pounce'
  | 'angel_halo_ascend'
  | 'knight_lance_thrust'
  | 'baku_sphere_slam'
  | 'mecha_rail_lock'
  | 'fox_tails_fan'
  | 'serpent_coil_strike'
  | 'golem_quake_stomp'
  | 'phoenix_solar_dive';

export interface PetUniqueSignature {
  animStyle: PetAnimStyle;
  projStyle: ProjectileVisualStyle;
  visualPattern: TechVisualPattern;
  impactKind: TechImpactKind;
  pitchOffset: number;
  lungeDist: number;
  castDuration: number;
  signatureSeed: number;
  abilityVerb: string;
}

const PET_SIGNATURE_CACHE = new Map<string, PetUniqueSignature>();

function hashPetKey(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const SILHOUETTE_TO_ANIM: Record<PetSilhouette, PetAnimStyle> = {
  electric_ears: 'volt_ear_hop',
  flame_dragon: 'dragon_breath_recoil',
  aqua_shell: 'shell_hydro_spin',
  leaf_bud: 'petal_twirl_bloom',
  shadow_wisp: 'wisp_phase_blink',
  psychic_orb: 'psychic_levitate_pulse',
  cyber_dino: 'dino_jaw_lunge',
  frost_wolf: 'wolf_moon_pounce',
  angel_wing: 'angel_halo_ascend',
  knight_crest: 'knight_lance_thrust',
  baku_pyrus: 'baku_sphere_slam',
  baku_darkus: 'wisp_phase_blink',
  baku_aquos: 'shell_hydro_spin',
  baku_ventus: 'phoenix_solar_dive',
  baku_subterra: 'golem_quake_stomp',
  baku_haos: 'angel_halo_ascend',
  mecha_striker: 'mecha_rail_lock',
  celestial_fox: 'fox_tails_fan',
  aqua_serpent: 'serpent_coil_strike',
  geo_golem: 'golem_quake_stomp',
  phantom_reaper: 'wisp_phase_blink',
  nova_phoenix: 'phoenix_solar_dive',
};

const ALL_ANIM_STYLES: PetAnimStyle[] = [
  'volt_ear_hop',
  'dragon_breath_recoil',
  'shell_hydro_spin',
  'petal_twirl_bloom',
  'wisp_phase_blink',
  'psychic_levitate_pulse',
  'dino_jaw_lunge',
  'wolf_moon_pounce',
  'angel_halo_ascend',
  'knight_lance_thrust',
  'baku_sphere_slam',
  'mecha_rail_lock',
  'fox_tails_fan',
  'serpent_coil_strike',
  'golem_quake_stomp',
  'phoenix_solar_dive',
];

const ALL_PET_PROJ_STYLES: ProjectileVisualStyle[] = [
  'lightning_spear',
  'flame_arc',
  'sword_crescent',
  'rasengan_kunai',
  'ki_beam',
  'shadow_dagger',
  'meteor_orb',
];

const ALL_PET_PATTERNS: TechVisualPattern[] = [
  'lightning_piercer',
  'dragon_helix_surge',
  'spiral_sphere_rush',
  'crescent_slash_wave',
  'petal_storm_orbit',
  'cross_cleave_barrage',
  'homing_barrage',
];

export function getPetUniqueSignature(pet: MiniPetDef): PetUniqueSignature {
  const cached = PET_SIGNATURE_CACHE.get(pet.id);
  if (cached) return cached;

  const seed = hashPetKey(pet.id);
  const sil = pet.silhouette || 'angel_wing';
  // Combine silhouette identity with per-pet deterministic hash so every pet feels distinct
  const baseAnim = SILHOUETTE_TO_ANIM[sil] || ALL_ANIM_STYLES[seed % ALL_ANIM_STYLES.length];
  const altAnim = ALL_ANIM_STYLES[(seed + (pet.wave || 1) * 5) % ALL_ANIM_STYLES.length];
  const animStyle = seed % 5 === 0 ? altAnim : baseAnim;

  let projStyle: ProjectileVisualStyle;
  let visualPattern: TechVisualPattern;
  let impactKind: TechImpactKind;

  if (pet.elementEffect === 'shock') {
    projStyle = seed % 2 === 0 ? 'lightning_spear' : 'ki_beam';
    visualPattern = 'lightning_piercer';
    impactKind = 'lightning_arc';
  } else if (pet.elementEffect === 'burn') {
    projStyle = seed % 2 === 0 ? 'flame_arc' : 'meteor_orb';
    visualPattern = 'dragon_helix_surge';
    impactKind = seed % 3 === 0 ? 'dragon_flare' : 'flame_pillar';
  } else if (pet.elementEffect === 'chill') {
    projStyle = seed % 2 === 0 ? 'sword_crescent' : 'rasengan_kunai';
    visualPattern = 'crescent_slash_wave';
    impactKind = 'frost_shatter';
  } else if (pet.elementEffect === 'poison') {
    projStyle = seed % 2 === 0 ? 'shadow_dagger' : 'meteor_orb';
    visualPattern = sil === 'leaf_bud' ? 'petal_storm_orbit' : 'cross_cleave_barrage';
    impactKind = sil === 'leaf_bud' ? 'petal_scatter' : 'black_void';
  } else {
    projStyle = ALL_PET_PROJ_STYLES[seed % ALL_PET_PROJ_STYLES.length];
    visualPattern = ALL_PET_PATTERNS[seed % ALL_PET_PATTERNS.length];
    impactKind =
      pet.abilityKind === 'shield_pulse'
        ? sil === 'leaf_bud'
          ? 'petal_scatter'
          : 'shock_dome'
        : pet.abilityKind === 'shockwave'
        ? 'shock_dome'
        : pet.abilityKind === 'tactical_aura'
        ? 'kamehameha_flare'
        : 'slash_cross';
  }

  const pitchOffset = Number((0.88 + (seed % 29) * 0.01).toFixed(2));
  const lungeDist =
    pet.abilityKind === 'shockwave'
      ? 18 + (seed % 10)
      : pet.abilityKind === 'projectile'
      ? 10 + (seed % 8)
      : 8 + (seed % 6);
  const castDuration = Number((0.28 + (seed % 14) * 0.01).toFixed(2));
  const abilityVerb = pet.title || pet.abilityLabel || pet.name;

  const sig: PetUniqueSignature = {
    animStyle,
    projStyle,
    visualPattern,
    impactKind,
    pitchOffset,
    lungeDist,
    castDuration,
    signatureSeed: seed,
    abilityVerb,
  };
  PET_SIGNATURE_CACHE.set(pet.id, sig);
  return sig;
}

export function getOwnedPetIds(user: Pick<UserProfile, 'ownedPets'>): string[] {
  if (!Array.isArray(user.ownedPets)) return [];
  return Array.from(
    new Set(user.ownedPets.map(String).filter((id) => PET_BY_ID.has(id)))
  );
}

export function getFavoritePetIds(
  user: Pick<UserProfile, 'favoritePets' | 'ownedPets'>
): string[] {
  if (!Array.isArray(user.favoritePets)) return [];
  const ownedSet = new Set(getOwnedPetIds(user));
  return Array.from(
    new Set(
      user.favoritePets
        .map(String)
        .filter((id) => PET_BY_ID.has(id) && ownedSet.has(id))
    )
  );
}

export function getPetDuplicateCount(
  user: Pick<UserProfile, 'petDuplicates'>,
  petId?: string | null
): number {
  if (!petId || !user.petDuplicates) return 0;
  return Math.max(0, Math.floor(Number(user.petDuplicates[petId] || 0)));
}

export function getPetMasteryLevel(duplicateCount: number): number {
  return Math.min(5, 1 + Math.max(0, Math.floor(duplicateCount)));
}

export function getPetMasteryBonus(duplicateCount: number): {
  level: number;
  powerBonusPct: number;
  cooldownReductionPct: number;
  isMaxed: boolean;
} {
  const level = getPetMasteryLevel(duplicateCount);
  const rankUps = level - 1;
  return {
    level,
    powerBonusPct: rankUps * 6,
    cooldownReductionPct: rankUps * 3,
    isMaxed: level >= 5,
  };
}

export function getEquippedPet(
  user: Pick<UserProfile, 'ownedPets' | 'equippedPetId'>
): MiniPetDef | null {
  if (!user.equippedPetId) return null;
  const owned = getOwnedPetIds(user);
  if (!owned.includes(user.equippedPetId)) return null;
  return PET_BY_ID.get(user.equippedPetId) || null;
}

export type PetPackId =
  | 'pokemon'
  | 'digimon'
  | 'bakugan'
  | 'pvp_elite'
  | 'torre_elite';

export interface PetPackRarityOdds {
  rarity: PetRarity;
  label: string;
  pct: number;
}

export interface PetPackDefinition {
  id: PetPackId;
  title: string;
  subtitle: string;
  franchiseFilter: PetFranchise | 'all';
  costCoins: number;
  costSecondary?: number;
  accentColor: string;
  badgeText: string;
  poolSummary: string;
  includesNewWave: boolean;
  newWaveChancePct: number;
  rarityOdds: PetPackRarityOdds[];
  eligiblePetIds: string[];
}

const ALL_POKEMON_POOL = MINI_PETS_CATALOG.filter(
  (p) => p.franchise === 'Pokémon'
);
const ALL_DIGIMON_POOL = MINI_PETS_CATALOG.filter(
  (p) => p.franchise === 'Digimon'
);
const ALL_BAKUGAN_POOL = MINI_PETS_CATALOG.filter(
  (p) => p.franchise === 'Bakugan'
);
const PVP_ELITE_POOL = MINI_PETS_CATALOG.filter((p) => p.rarity !== 'común');
const TORRE_ELITE_POOL = MINI_PETS_CATALOG.filter(
  (p) => p.rarity === 'épico' || p.rarity === 'legendario' || p.rarity === 'mítico'
);

export const PET_PACK_DEFINITIONS: PetPackDefinition[] = [
  {
    id: 'pokemon',
    title: 'Sobre Pokémon',
    subtitle:
      'Incluye las 17 mascotas clásicas y las 17 nuevas Chibi 3D de Pokémon (hostigamiento, apoyo y control).',
    franchiseFilter: 'Pokémon',
    costCoins: 320,
    costSecondary: 0,
    accentColor: '#FACC15',
    badgeText: '34 · 50% Nuevas',
    poolSummary: 'Pokémon completo: 17 clásicas + 17 nuevas Chibi 3D',
    includesNewWave: true,
    newWaveChancePct: 50,
    rarityOdds: [
      { rarity: 'mítico', label: 'Mítico', pct: 5 },
      { rarity: 'legendario', label: 'Legendario', pct: 12 },
      { rarity: 'épico', label: 'Épico', pct: 25 },
      { rarity: 'raro', label: 'Raro', pct: 32 },
      { rarity: 'común', label: 'Común', pct: 26 },
    ],
    eligiblePetIds: ALL_POKEMON_POOL.map((p) => p.id),
  },
  {
    id: 'digimon',
    title: 'Sobre Digimon',
    subtitle:
      'Incluye las 17 mascotas clásicas y las 17 nuevas Chibi 3D de Digimon con variantes digitales.',
    franchiseFilter: 'Digimon',
    costCoins: 340,
    costSecondary: 0,
    accentColor: '#F59E0B',
    badgeText: '34 · 50% Nuevas',
    poolSummary: 'Digimon completo: 17 clásicas + 17 nuevas Chibi 3D',
    includesNewWave: true,
    newWaveChancePct: 50,
    rarityOdds: [
      { rarity: 'mítico', label: 'Mítico', pct: 5 },
      { rarity: 'legendario', label: 'Legendario', pct: 13 },
      { rarity: 'épico', label: 'Épico', pct: 25 },
      { rarity: 'raro', label: 'Raro', pct: 32 },
      { rarity: 'común', label: 'Común', pct: 25 },
    ],
    eligiblePetIds: ALL_DIGIMON_POOL.map((p) => p.id),
  },
  {
    id: 'bakugan',
    title: 'Sobre Bakugan',
    subtitle:
      'Incluye las 16 esferas clásicas y las 16 nuevas mascotas Chibi 3D de Bakugan listas para arena.',
    franchiseFilter: 'Bakugan',
    costCoins: 340,
    costSecondary: 0,
    accentColor: '#FB7185',
    badgeText: '32 · 50% Nuevas',
    poolSummary: 'Bakugan completo: 16 clásicas + 16 nuevas Chibi 3D',
    includesNewWave: true,
    newWaveChancePct: 50,
    rarityOdds: [
      { rarity: 'mítico', label: 'Mítico', pct: 5 },
      { rarity: 'legendario', label: 'Legendario', pct: 13 },
      { rarity: 'épico', label: 'Épico', pct: 26 },
      { rarity: 'raro', label: 'Raro', pct: 31 },
      { rarity: 'común', label: 'Común', pct: 25 },
    ],
    eligiblePetIds: ALL_BAKUGAN_POOL.map((p) => p.id),
  },
  {
    id: 'pvp_elite',
    title: 'Sobre PvP Élite',
    subtitle:
      'Pool Raro+ garantizado con mascotas clásicas y nuevas de las 3 franquicias para arena y duelos.',
    franchiseFilter: 'all',
    costCoins: 520,
    costSecondary: 0,
    accentColor: '#A855F7',
    badgeText: 'Élite Raro+',
    poolSummary: '50% Nuevas Raro+ · 50% Clásicas Raro+ (3 franquicias)',
    includesNewWave: true,
    newWaveChancePct: 50,
    rarityOdds: [
      { rarity: 'mítico', label: 'Mítico', pct: 14 },
      { rarity: 'legendario', label: 'Legendario', pct: 24 },
      { rarity: 'épico', label: 'Épico', pct: 36 },
      { rarity: 'raro', label: 'Raro', pct: 26 },
    ],
    eligiblePetIds: PVP_ELITE_POOL.map((p) => p.id),
  },
  {
    id: 'torre_elite',
    title: 'Sobre Guardianes de Torre',
    subtitle:
      'Canjeable con Berries: garantiza rareza Épico+ con 60% de probabilidad de las nuevas mascotas Chibi 3D.',
    franchiseFilter: 'all',
    costCoins: 0,
    costSecondary: 210,
    accentColor: '#F97316',
    badgeText: 'Torre Épico+',
    poolSummary: '60% Nuevas Épico+ · 40% Clásicas Épico+ (Berries)',
    includesNewWave: true,
    newWaveChancePct: 60,
    rarityOdds: [
      { rarity: 'mítico', label: 'Mítico', pct: 16 },
      { rarity: 'legendario', label: 'Legendario', pct: 32 },
      { rarity: 'épico', label: 'Épico', pct: 52 },
    ],
    eligiblePetIds: TORRE_ELITE_POOL.map((p) => p.id),
  },
];

export function getPetPackDefinition(
  packId: PetPackId | string
): PetPackDefinition {
  return (
    PET_PACK_DEFINITIONS.find((p) => p.id === packId) || PET_PACK_DEFINITIONS[0]
  );
}


