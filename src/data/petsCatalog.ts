import type { UserProfile } from '../types/animefit';

export type PetFranchise = 'Pokémon' | 'Digimon' | 'Bakugan';
export type PetAbilityKind =
  | 'projectile'
  | 'shield_pulse'
  | 'shockwave'
  | 'tactical_aura';
export type PetRarity = 'común' | 'raro' | 'épico' | 'legendario' | 'mítico';
export type PetRole = 'ataque' | 'defensa' | 'apoyo' | 'utilidad';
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
  | 'baku_haos';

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

function makePet(seed: NewPetSeed): MiniPetDef {
  return {
    id: seed.id,
    name: seed.name,
    franchise: seed.franchise,
    rarity: seed.rarity,
    role: seed.role,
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
