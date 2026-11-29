import { CHARACTERS } from './characters';
import {
  getSagaById,
  getSagaTierVisual,
  type SagaArenaBackdropKey,
} from './sagasCatalog';
import type { CharacterDef, PhaseMoveset } from '../types/animefit';

export type RoomSkillSlot = 'physical' | 'special' | 'ultimate';

export type ChibiArchetype =
  | 'martial'
  | 'swordsman'
  | 'ninja'
  | 'pirate'
  | 'mystic'
  | 'titan'
  | 'demon'
  | 'armored';

export type ChibiHairStyle =
  | 'spiky_saiyan'
  | 'vegeta_flame'
  | 'spiky_naruto'
  | 'kakashi_slant'
  | 'bowl_cut'
  | 'short_crop'
  | 'moss_crop'
  | 'sanji_swoop'
  | 'long_wild'
  | 'bob_cut'
  | 'ponytail'
  | 'twintails'
  | 'bald'
  | 'tall_gon'
  | 'afro'
  | 'pompadour'
  | 'split_half'
  | 'cell_crown'
  | 'freezer_dome'
  | 'madara_mane'
  | 'cloud_nika'
  | 'buu_tentacle'
  | 'blindfold'
  | 'topknot';

export type ChibiOutfitStyle =
  | 'gi_orange'
  | 'gi_purple'
  | 'saiyan_armor'
  | 'konoha_vest'
  | 'naruto_track'
  | 'akatsuki_cloak'
  | 'pirate_vest'
  | 'suit_dark'
  | 'haori_checker'
  | 'haori_triangle'
  | 'haori_flame'
  | 'haori_split'
  | 'shihakusho'
  | 'captain_haori'
  | 'jujutsu_uniform'
  | 'hero_suit'
  | 'survey_corps'
  | 'shadow_coat'
  | 'sage_robe'
  | 'bio_carapace'
  | 'green_spandex'
  | 'alchemist_coat'
  | 'saint_cloth';

export type ChibiHeadgear =
  | 'none'
  | 'headband'
  | 'straw_hat'
  | 'bandana'
  | 'blindfold'
  | 'scouter'
  | 'horns'
  | 'crown'
  | 'boar_mask'
  | 'pirate_hat'
  | 'chopper_hat'
  | 'spotted_hat'
  | 'goggles'
  | 'eyepatch'
  | 'sunglasses'
  | 'glasses'
  | 'tobi_mask'
  | 'knight_helm'
  | 'student_cap'
  | 'tiara';

export type ChibiBackGear =
  | 'none'
  | 'sword'
  | 'dual_swords'
  | 'katana_3'
  | 'cape'
  | 'wings_cell'
  | 'wings_crimson'
  | 'wings_butterfly'
  | 'wings_devil'
  | 'orbs_truth'
  | 'scroll'
  | 'nika_cloud'
  | 'gourd'
  | 'chainsaw'
  | 'turtle_shell'
  | 'tail'
  | 'halo_gold';

export type ChibiHandItem =
  | 'none'
  | 'katana'
  | 'dual_katana'
  | 'great_sword'
  | 'kunai'
  | 'staff'
  | 'aura_fist'
  | 'hammer'
  | 'cards'
  | 'bow'
  | 'scythe'
  | 'gauntlets'
  | 'gun_finger'
  | 'automail';

export type ChibiFacialMark =
  | 'none'
  | 'whiskers'
  | 'scar'
  | 'eye_scar'
  | 'sukuna'
  | 'visor'
  | 'third_eye'
  | 'shaolin_dots'
  | 'beard_white'
  | 'beard_flame'
  | 'mustache_beard'
  | 'bamboo'
  | 'bushy_brows'
  | 'tear_lines'
  | 'jester_paint'
  | 'high_collar'
  | 'freckles'
  | 'long_nose'
  | 'cyborg_eyes'
  | 'shark_grin';

export interface ChibiVisualProfile {
  charId: string;
  archetype: ChibiArchetype;
  hairStyle: ChibiHairStyle;
  hairColor: string;
  hairSecondaryColor?: string;
  skinColor: string;
  eyeColor: string;
  outfitStyle: ChibiOutfitStyle;
  primaryColor: string;
  secondaryColor: string;
  trimColor: string;
  auraColor: string;
  headgear: ChibiHeadgear;
  backGear: ChibiBackGear;
  handItem: ChibiHandItem;
  hover: boolean;
  bobSpeed: number;
  bobAmp: number;
  leanFactor: number;
  facialMark: ChibiFacialMark;
  bulky?: boolean;
}

export type ProjectileVisualStyle =
  | 'ki_beam'
  | 'rasengan_kunai'
  | 'lightning_spear'
  | 'sword_crescent'
  | 'haki_fist'
  | 'flame_arc'
  | 'shadow_dagger'
  | 'meteor_orb';

export interface PlayerProjectileVisual {
  style: ProjectileVisualStyle;
  slot: RoomSkillSlot;
  skillName: string;
  color: string;
  coreColor: string;
  trailColor: string;
  speedMult: number;
  damageMult: number;
  cooldownMult: number;
  radiusBonus: number;
}

export type EnemyTelegraphPattern =
  | 'beam_line'
  | 'slash_fan'
  | 'aoe_blast'
  | 'radial_orbs'
  | 'dash_strike';

export interface EnemySignatureAttack {
  moveName: string;
  style: ProjectileVisualStyle;
  primaryColor: string;
  secondaryColor: string;
  telegraph: EnemyTelegraphPattern;
}

export type ArenaBiomeId =
  | 'konoha_forest'
  | 'cell_wastelands'
  | 'wano_grand_line'
  | 'wisteria_infinity'
  | 'monarch_valley';

export interface ArenaBiomeTheme {
  id: ArenaBiomeId;
  backdropKey?: SagaArenaBackdropKey;
  isTexturedFloor?: boolean;
  tintOverlay?: string;
  hazardBias?: 'balanced' | 'water' | 'lava' | 'stone';
  tierIndex: number;
  rangeLabel: string;
  name: string;
  modifierLabel: string;
  floorBase: string;
  floorAlt: string;
  floorHighlight: string;
  tileCrack: string;
  wallTop: string;
  wallSide: string;
  wallTrim: string;
  accentColor: string;
  portalColor: string;
  portalGlow: string;
  gateStyle: 'torii' | 'cell_tech' | 'marine_fort' | 'shoji_demon' | 'monarch_arch';
  emblemType: 'leaf' | 'capsule_z' | 'pirate_marine' | 'demon_ward' | 'uchiha_rune';
  backdropType: 'konoha_cliff' | 'city_cranes' | 'ocean_ships' | 'wisteria_night' | 'storm_valley';
  enemySpeedMult: number;
  projSpeedMult: number;
  animePool: string[];
}

export type ArenaObstacleKind = 'stone' | 'water' | 'lava';

export interface ArenaObstacle {
  id: string;
  kind: ArenaObstacleKind;
  x: number;
  y: number;
  w: number;
  h: number;
}

const CHAR_MAP = new Map<string, CharacterDef>(CHARACTERS.map((c) => [c.id, c]));

const SWORDSMAN_IDS = new Set([
  'trunks', 'zoro', 'tanjiro', 'zenitsu', 'inosuke', 'giyu', 'rengoku',
  'tengen', 'muichiro', 'mitsuri', 'shinobu', 'sanemi', 'ichigo', 'rukia',
  'renji', 'byakuya', 'toshiro', 'kenpachi', 'jinwoo', 'aki', 'asta',
  'yuno', 'law', 'shanks', 'maki', 'brook', 'levi', 'mikasa', 'erwin',
]);

const NINJA_IDS = new Set([
  'naruto', 'sasuke', 'sakura', 'kakashi', 'rocklee', 'guy', 'gaara',
  'itachi', 'minato', 'jiraiya', 'tsunade', 'shikamaru', 'neji', 'madara', 'obito',
]);

const PIRATE_IDS = new Set([
  'luffy', 'zoro', 'sanji', 'nami', 'usopp', 'chopper', 'robin',
  'franky', 'brook', 'jinbe', 'law', 'ace', 'shanks',
]);

const TITAN_IDS = new Set([
  'broly', 'gyomei', 'allmight', 'kirishima', 'reiner', 'jinbe',
  'chopper', 'buu', 'saitama', 'tsunade', 'todo', 'garou', 'endeavor',
]);

const MYSTIC_IDS = new Set([
  'gojo', 'sukuna', 'itachi', 'aizen', 'kurapika', 'hisoka', 'megumi',
  'yuta', 'freezer', 'hit', 'obito', 'madara', 'edward', 'law', 'robin',
]);

function normalizeStage(s?: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

type PartialChibiSpec = Omit<
  ChibiVisualProfile,
  'charId' | 'archetype' | 'auraColor' | 'trimColor' | 'bobSpeed' | 'bobAmp' | 'leanFactor'
> & {
  archetype?: ChibiArchetype;
  trimColor?: string;
};

// Explicit, hand-crafted 3D-chibi spec for EVERY SINGLE ONE of the 108 characters!
const CHARACTER_CHIBI_SPECS: Record<string, PartialChibiSpec> = {
  // === DRAGON BALL (14) ===
  goku: {
    hairStyle: 'spiky_saiyan',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'gi_orange',
    primaryColor: '#F97316',
    secondaryColor: '#1D4ED8',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  vegeta: {
    hairStyle: 'vegeta_flame',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'saiyan_armor',
    primaryColor: '#1D4ED8',
    secondaryColor: '#F8FAFC',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  gohan: {
    hairStyle: 'spiky_saiyan',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'gi_purple',
    primaryColor: '#7E22CE',
    secondaryColor: '#DC2626',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  piccolo: {
    hairStyle: 'bald',
    hairColor: '#4ADE80',
    skinColor: '#4ADE80',
    eyeColor: '#0F172A',
    outfitStyle: 'gi_purple',
    primaryColor: '#6D28D9',
    secondaryColor: '#F8FAFC',
    headgear: 'bandana',
    backGear: 'cape',
    handItem: 'aura_fist',
    hover: true,
    facialMark: 'none',
    bulky: true,
  },
  trunks: {
    hairStyle: 'bob_cut',
    hairColor: '#C084FC',
    skinColor: '#FDE2C4',
    eyeColor: '#38BDF8',
    outfitStyle: 'saiyan_armor',
    primaryColor: '#2563EB',
    secondaryColor: '#1E293B',
    headgear: 'none',
    backGear: 'sword',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  freezer: {
    hairStyle: 'freezer_dome',
    hairColor: '#9333EA',
    skinColor: '#F8FAFC',
    eyeColor: '#DC2626',
    outfitStyle: 'bio_carapace',
    primaryColor: '#9333EA',
    secondaryColor: '#F8FAFC',
    headgear: 'none',
    backGear: 'tail',
    handItem: 'aura_fist',
    hover: true,
    facialMark: 'none',
  },
  cell: {
    hairStyle: 'cell_crown',
    hairColor: '#15803D',
    skinColor: '#84CC16',
    eyeColor: '#EC4899',
    outfitStyle: 'bio_carapace',
    primaryColor: '#16A34A',
    secondaryColor: '#1E1B4B',
    headgear: 'none',
    backGear: 'wings_cell',
    handItem: 'aura_fist',
    hover: true,
    facialMark: 'none',
  },
  buu: {
    hairStyle: 'buu_tentacle',
    hairColor: '#F472B6',
    skinColor: '#F472B6',
    eyeColor: '#0F172A',
    outfitStyle: 'gi_purple',
    primaryColor: '#1E293B',
    secondaryColor: '#F8FAFC',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'aura_fist',
    hover: true,
    facialMark: 'none',
    bulky: true,
  },
  broly: {
    hairStyle: 'spiky_saiyan',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#22C55E',
    outfitStyle: 'saiyan_armor',
    primaryColor: '#15803D',
    secondaryColor: '#7E22CE',
    headgear: 'crown',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'scar',
    bulky: true,
  },
  krilin: {
    hairStyle: 'bald',
    hairColor: '#FDE2C4',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'gi_orange',
    primaryColor: '#EA580C',
    secondaryColor: '#1E3A8A',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'shaolin_dots',
  },
  tenshinhan: {
    hairStyle: 'bald',
    hairColor: '#FDE2C4',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'gi_orange',
    primaryColor: '#15803D',
    secondaryColor: '#F8FAFC',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'third_eye',
    bulky: true,
  },
  roshi: {
    hairStyle: 'bald',
    hairColor: '#F8FAFC',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'gi_orange',
    primaryColor: '#F97316',
    secondaryColor: '#1E293B',
    headgear: 'sunglasses',
    backGear: 'turtle_shell',
    handItem: 'staff',
    hover: false,
    facialMark: 'beard_white',
  },
  a17: {
    hairStyle: 'bob_cut',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#38BDF8',
    outfitStyle: 'konoha_vest',
    primaryColor: '#15803D',
    secondaryColor: '#F97316',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  hit: {
    hairStyle: 'freezer_dome',
    hairColor: '#A78BFA',
    skinColor: '#A78BFA',
    eyeColor: '#EF4444',
    outfitStyle: 'shadow_coat',
    primaryColor: '#3B0764',
    secondaryColor: '#1E1B4B',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },

  // === NARUTO (15) ===
  naruto: {
    hairStyle: 'spiky_naruto',
    hairColor: '#FACC15',
    skinColor: '#FDE2C4',
    eyeColor: '#38BDF8',
    outfitStyle: 'naruto_track',
    primaryColor: '#F97316',
    secondaryColor: '#1D4ED8',
    headgear: 'headband',
    backGear: 'none',
    handItem: 'kunai',
    hover: false,
    facialMark: 'whiskers',
  },
  sasuke: {
    hairStyle: 'spiky_naruto',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#EF4444',
    outfitStyle: 'konoha_vest',
    primaryColor: '#312E81',
    secondaryColor: '#9333EA',
    headgear: 'none',
    backGear: 'sword',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  sakura: {
    hairStyle: 'bob_cut',
    hairColor: '#F472B6',
    skinColor: '#FDE2C4',
    eyeColor: '#22C55E',
    outfitStyle: 'naruto_track',
    primaryColor: '#DC2626',
    secondaryColor: '#1F2937',
    headgear: 'headband',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  kakashi: {
    hairStyle: 'kakashi_slant',
    hairColor: '#E2E8F0',
    skinColor: '#FDE2C4',
    eyeColor: '#EF4444',
    outfitStyle: 'konoha_vest',
    primaryColor: '#3F6212',
    secondaryColor: '#1E293B',
    headgear: 'headband',
    backGear: 'none',
    handItem: 'kunai',
    hover: false,
    facialMark: 'visor',
  },
  rocklee: {
    hairStyle: 'bowl_cut',
    hairColor: '#111827',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'green_spandex',
    primaryColor: '#15803D',
    secondaryColor: '#F97316',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'bushy_brows',
  },
  guy: {
    hairStyle: 'bowl_cut',
    hairColor: '#111827',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'green_spandex',
    primaryColor: '#166534',
    secondaryColor: '#DC2626',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'bushy_brows',
    bulky: true,
  },
  gaara: {
    hairStyle: 'short_crop',
    hairColor: '#B91C1C',
    skinColor: '#FCE7D6',
    eyeColor: '#2DD4BF',
    outfitStyle: 'sage_robe',
    primaryColor: '#7F1D1D',
    secondaryColor: '#D97706',
    headgear: 'none',
    backGear: 'gourd',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  itachi: {
    hairStyle: 'ponytail',
    hairColor: '#18181B',
    skinColor: '#FCE7D6',
    eyeColor: '#EF4444',
    outfitStyle: 'akatsuki_cloak',
    primaryColor: '#111827',
    secondaryColor: '#DC2626',
    headgear: 'headband',
    backGear: 'none',
    handItem: 'kunai',
    hover: true,
    facialMark: 'tear_lines',
  },
  minato: {
    hairStyle: 'spiky_naruto',
    hairColor: '#FACC15',
    skinColor: '#FDE2C4',
    eyeColor: '#38BDF8',
    outfitStyle: 'sage_robe',
    primaryColor: '#F8FAFC',
    secondaryColor: '#EF4444',
    headgear: 'headband',
    backGear: 'cape',
    handItem: 'kunai',
    hover: false,
    facialMark: 'none',
  },
  jiraiya: {
    hairStyle: 'madara_mane',
    hairColor: '#F8FAFC',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'sage_robe',
    primaryColor: '#DC2626',
    secondaryColor: '#3F6212',
    headgear: 'headband',
    backGear: 'scroll',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'tear_lines',
    bulky: true,
  },
  tsunade: {
    hairStyle: 'twintails',
    hairColor: '#FDE047',
    skinColor: '#FDE2C4',
    eyeColor: '#78350F',
    outfitStyle: 'sage_robe',
    primaryColor: '#16A34A',
    secondaryColor: '#475569',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  shikamaru: {
    hairStyle: 'topknot',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'konoha_vest',
    primaryColor: '#3F6212',
    secondaryColor: '#1E293B',
    headgear: 'none',
    backGear: 'none',
    handItem: 'kunai',
    hover: false,
    facialMark: 'none',
  },
  neji: {
    hairStyle: 'long_wild',
    hairColor: '#3E2723',
    skinColor: '#FCE7D6',
    eyeColor: '#E9D5FF',
    outfitStyle: 'sage_robe',
    primaryColor: '#F8FAFC',
    secondaryColor: '#475569',
    headgear: 'headband',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  madara: {
    hairStyle: 'madara_mane',
    hairColor: '#111827',
    skinColor: '#FDE2C4',
    eyeColor: '#EF4444',
    outfitStyle: 'saiyan_armor',
    primaryColor: '#991B1B',
    secondaryColor: '#1E293B',
    headgear: 'none',
    backGear: 'none',
    handItem: 'staff',
    hover: true,
    facialMark: 'none',
  },
  obito: {
    hairStyle: 'spiky_naruto',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#EF4444',
    outfitStyle: 'akatsuki_cloak',
    primaryColor: '#111827',
    secondaryColor: '#F97316',
    headgear: 'tobi_mask',
    backGear: 'none',
    handItem: 'staff',
    hover: true,
    facialMark: 'none',
  },

  // === ONE PIECE (13) ===
  luffy: {
    hairStyle: 'short_crop',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'pirate_vest',
    primaryColor: '#DC2626',
    secondaryColor: '#1D4ED8',
    headgear: 'straw_hat',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'scar',
  },
  zoro: {
    hairStyle: 'moss_crop',
    hairColor: '#22C55E',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'sage_robe',
    primaryColor: '#14532D',
    secondaryColor: '#991B1B',
    headgear: 'none',
    backGear: 'katana_3',
    handItem: 'dual_katana',
    hover: false,
    facialMark: 'eye_scar',
  },
  sanji: {
    hairStyle: 'sanji_swoop',
    hairColor: '#FACC15',
    skinColor: '#FDE2C4',
    eyeColor: '#38BDF8',
    outfitStyle: 'suit_dark',
    primaryColor: '#0F172A',
    secondaryColor: '#FACC15',
    headgear: 'none',
    backGear: 'none',
    handItem: 'none',
    hover: false,
    facialMark: 'none',
  },
  nami: {
    hairStyle: 'long_wild',
    hairColor: '#F97316',
    skinColor: '#FDE2C4',
    eyeColor: '#92400E',
    outfitStyle: 'pirate_vest',
    primaryColor: '#0EA5E9',
    secondaryColor: '#1E3A8A',
    headgear: 'none',
    backGear: 'none',
    handItem: 'staff',
    hover: false,
    facialMark: 'none',
  },
  usopp: {
    hairStyle: 'afro',
    hairColor: '#18181B',
    skinColor: '#F6CBA0',
    eyeColor: '#0F172A',
    outfitStyle: 'pirate_vest',
    primaryColor: '#854D0E',
    secondaryColor: '#16A34A',
    headgear: 'goggles',
    backGear: 'none',
    handItem: 'staff',
    hover: false,
    facialMark: 'long_nose',
  },
  chopper: {
    hairStyle: 'short_crop',
    hairColor: '#A16207',
    skinColor: '#D99B66',
    eyeColor: '#0F172A',
    outfitStyle: 'pirate_vest',
    primaryColor: '#EC4899',
    secondaryColor: '#38BDF8',
    headgear: 'chopper_hat',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  robin: {
    hairStyle: 'long_wild',
    hairColor: '#1E1B4B',
    skinColor: '#FDE2C4',
    eyeColor: '#38BDF8',
    outfitStyle: 'pirate_vest',
    primaryColor: '#7E22CE',
    secondaryColor: '#1E293B',
    headgear: 'sunglasses',
    backGear: 'none',
    handItem: 'none',
    hover: false,
    facialMark: 'none',
  },
  franky: {
    hairStyle: 'pompadour',
    hairColor: '#38BDF8',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'pirate_vest',
    primaryColor: '#EF4444',
    secondaryColor: '#38BDF8',
    headgear: 'sunglasses',
    backGear: 'none',
    handItem: 'gauntlets',
    hover: false,
    facialMark: 'none',
    bulky: true,
  },
  brook: {
    hairStyle: 'afro',
    hairColor: '#111827',
    skinColor: '#F8FAFC',
    eyeColor: '#0F172A',
    outfitStyle: 'suit_dark',
    primaryColor: '#1E293B',
    secondaryColor: '#EC4899',
    headgear: 'crown',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  jinbe: {
    hairStyle: 'topknot',
    hairColor: '#18181B',
    skinColor: '#60A5FA',
    eyeColor: '#0F172A',
    outfitStyle: 'sage_robe',
    primaryColor: '#EA580C',
    secondaryColor: '#1E3A8A',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'beard_white',
    bulky: true,
  },
  law: {
    hairStyle: 'short_crop',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#FACC15',
    outfitStyle: 'shadow_coat',
    primaryColor: '#111827',
    secondaryColor: '#FACC15',
    headgear: 'spotted_hat',
    backGear: 'sword',
    handItem: 'katana',
    hover: false,
    facialMark: 'mustache_beard',
  },
  ace: {
    hairStyle: 'short_crop',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'pirate_vest',
    primaryColor: '#EA580C',
    secondaryColor: '#EF4444',
    headgear: 'pirate_hat',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'freckles',
  },
  shanks: {
    hairStyle: 'short_crop',
    hairColor: '#B91C1C',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'shadow_coat',
    primaryColor: '#111827',
    secondaryColor: '#F8FAFC',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'katana',
    hover: false,
    facialMark: 'eye_scar',
  },

  // === DEMON SLAYER (12) ===
  tanjiro: {
    hairStyle: 'spiky_saiyan',
    hairColor: '#7F1D1D',
    skinColor: '#FDE2C4',
    eyeColor: '#991B1B',
    outfitStyle: 'haori_checker',
    primaryColor: '#10B981',
    secondaryColor: '#0F172A',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'scar',
  },
  nezuko: {
    hairStyle: 'long_wild',
    hairColor: '#18181B',
    hairSecondaryColor: '#F97316',
    skinColor: '#FCE7D6',
    eyeColor: '#F472B6',
    outfitStyle: 'haori_checker',
    primaryColor: '#F472B6',
    secondaryColor: '#111827',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'bamboo',
  },
  zenitsu: {
    hairStyle: 'spiky_naruto',
    hairColor: '#FACC15',
    skinColor: '#FDE2C4',
    eyeColor: '#D97706',
    outfitStyle: 'haori_triangle',
    primaryColor: '#FACC15',
    secondaryColor: '#F97316',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  inosuke: {
    hairStyle: 'bald',
    hairColor: '#64748B',
    skinColor: '#FDE2C4',
    eyeColor: '#22C55E',
    outfitStyle: 'pirate_vest',
    primaryColor: '#64748B',
    secondaryColor: '#78350F',
    headgear: 'boar_mask',
    backGear: 'dual_swords',
    handItem: 'dual_katana',
    hover: false,
    facialMark: 'none',
  },
  giyu: {
    hairStyle: 'ponytail',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#38BDF8',
    outfitStyle: 'haori_split',
    primaryColor: '#991B1B',
    secondaryColor: '#16A34A',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  rengoku: {
    hairStyle: 'vegeta_flame',
    hairColor: '#FACC15',
    hairSecondaryColor: '#EF4444',
    skinColor: '#FDE2C4',
    eyeColor: '#F97316',
    outfitStyle: 'haori_flame',
    primaryColor: '#F8FAFC',
    secondaryColor: '#EF4444',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'katana',
    hover: false,
    facialMark: 'bushy_brows',
  },
  tengen: {
    hairStyle: 'spiky_saiyan',
    hairColor: '#F8FAFC',
    skinColor: '#FDE2C4',
    eyeColor: '#EC4899',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#0F172A',
    secondaryColor: '#EC4899',
    headgear: 'headband',
    backGear: 'dual_swords',
    handItem: 'dual_katana',
    hover: false,
    facialMark: 'eye_scar',
    bulky: true,
  },
  muichiro: {
    hairStyle: 'long_wild',
    hairColor: '#18181B',
    hairSecondaryColor: '#2DD4BF',
    skinColor: '#FCE7D6',
    eyeColor: '#2DD4BF',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#111827',
    secondaryColor: '#2DD4BF',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  mitsuri: {
    hairStyle: 'twintails',
    hairColor: '#F472B6',
    hairSecondaryColor: '#4ADE80',
    skinColor: '#FDE2C4',
    eyeColor: '#22C55E',
    outfitStyle: 'haori_flame',
    primaryColor: '#F8FAFC',
    secondaryColor: '#EC4899',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  shinobu: {
    hairStyle: 'ponytail',
    hairColor: '#18181B',
    hairSecondaryColor: '#A855F7',
    skinColor: '#FCE7D6',
    eyeColor: '#A855F7',
    outfitStyle: 'haori_flame',
    primaryColor: '#F8FAFC',
    secondaryColor: '#A855F7',
    headgear: 'none',
    backGear: 'wings_butterfly',
    handItem: 'katana',
    hover: true,
    facialMark: 'none',
  },
  sanemi: {
    hairStyle: 'spiky_saiyan',
    hairColor: '#F8FAFC',
    skinColor: '#FDE2C4',
    eyeColor: '#A855F7',
    outfitStyle: 'haori_flame',
    primaryColor: '#F8FAFC',
    secondaryColor: '#22C55E',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'scar',
  },
  gyomei: {
    hairStyle: 'short_crop',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#F8FAFC',
    outfitStyle: 'sage_robe',
    primaryColor: '#65A30D',
    secondaryColor: '#1E293B',
    headgear: 'none',
    backGear: 'none',
    handItem: 'hammer',
    hover: false,
    facialMark: 'scar',
    bulky: true,
  },

  // === JUJUTSU KAISEN (10) ===
  yuji: {
    hairStyle: 'spiky_naruto',
    hairColor: '#FB7185',
    skinColor: '#FDE2C4',
    eyeColor: '#92400E',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#1E293B',
    secondaryColor: '#EF4444',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  megumi: {
    hairStyle: 'spiky_saiyan',
    hairColor: '#0F172A',
    skinColor: '#FCE7D6',
    eyeColor: '#14532D',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#1E293B',
    secondaryColor: '#38BDF8',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  nobara: {
    hairStyle: 'bob_cut',
    hairColor: '#C2410C',
    skinColor: '#FDE2C4',
    eyeColor: '#92400E',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#1E3A8A',
    secondaryColor: '#F97316',
    headgear: 'none',
    backGear: 'none',
    handItem: 'hammer',
    hover: false,
    facialMark: 'none',
  },
  gojo: {
    hairStyle: 'blindfold',
    hairColor: '#F8FAFC',
    skinColor: '#FCE7D6',
    eyeColor: '#38BDF8',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#0F172A',
    secondaryColor: '#38BDF8',
    headgear: 'blindfold',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: true,
    facialMark: 'none',
  },
  yuta: {
    hairStyle: 'short_crop',
    hairColor: '#111827',
    skinColor: '#FCE7D6',
    eyeColor: '#1E3A8A',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#F8FAFC',
    secondaryColor: '#1E293B',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  maki: {
    hairStyle: 'ponytail',
    hairColor: '#166534',
    skinColor: '#FDE2C4',
    eyeColor: '#D97706',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#1E293B',
    secondaryColor: '#22C55E',
    headgear: 'glasses',
    backGear: 'none',
    handItem: 'staff',
    hover: false,
    facialMark: 'none',
  },
  nanami: {
    hairStyle: 'sanji_swoop',
    hairColor: '#FDE047',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'suit_dark',
    primaryColor: '#D6D3D1',
    secondaryColor: '#FACC15',
    headgear: 'sunglasses',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  inumaki: {
    hairStyle: 'bowl_cut',
    hairColor: '#E5E7EB',
    skinColor: '#FCE7D6',
    eyeColor: '#A855F7',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#1E293B',
    secondaryColor: '#94A3B8',
    headgear: 'none',
    backGear: 'none',
    handItem: 'none',
    hover: false,
    facialMark: 'high_collar',
  },
  todo: {
    hairStyle: 'topknot',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'pirate_vest',
    primaryColor: '#1E293B',
    secondaryColor: '#A855F7',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'scar',
    bulky: true,
  },
  sukuna: {
    hairStyle: 'spiky_naruto',
    hairColor: '#F472B6',
    skinColor: '#FDE2C4',
    eyeColor: '#EF4444',
    outfitStyle: 'sage_robe',
    primaryColor: '#F8FAFC',
    secondaryColor: '#991B1B',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: true,
    facialMark: 'sukuna',
  },

  // === MY HERO ACADEMIA (9) ===
  deku: {
    hairStyle: 'spiky_saiyan',
    hairColor: '#166534',
    skinColor: '#FDE2C4',
    eyeColor: '#22C55E',
    outfitStyle: 'hero_suit',
    primaryColor: '#15803D',
    secondaryColor: '#EF4444',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'freckles',
  },
  bakugo: {
    hairStyle: 'spiky_naruto',
    hairColor: '#FDE047',
    skinColor: '#FDE2C4',
    eyeColor: '#EF4444',
    outfitStyle: 'hero_suit',
    primaryColor: '#111827',
    secondaryColor: '#F97316',
    headgear: 'none',
    backGear: 'none',
    handItem: 'gauntlets',
    hover: false,
    facialMark: 'visor',
  },
  todoroki: {
    hairStyle: 'split_half',
    hairColor: '#F8FAFC',
    hairSecondaryColor: '#DC2626',
    skinColor: '#FCE7D6',
    eyeColor: '#38BDF8',
    outfitStyle: 'hero_suit',
    primaryColor: '#1E3A8A',
    secondaryColor: '#CBD5E1',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'eye_scar',
  },
  allmight: {
    hairStyle: 'vegeta_flame',
    hairColor: '#FACC15',
    skinColor: '#FDE2C4',
    eyeColor: '#38BDF8',
    outfitStyle: 'hero_suit',
    primaryColor: '#1D4ED8',
    secondaryColor: '#DC2626',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
    bulky: true,
  },
  uraraka: {
    hairStyle: 'bob_cut',
    hairColor: '#92400E',
    skinColor: '#FDE2C4',
    eyeColor: '#78350F',
    outfitStyle: 'hero_suit',
    primaryColor: '#F472B6',
    secondaryColor: '#1E293B',
    headgear: 'none',
    backGear: 'none',
    handItem: 'gauntlets',
    hover: true,
    facialMark: 'none',
  },
  iida: {
    hairStyle: 'short_crop',
    hairColor: '#1E3A8A',
    skinColor: '#FDE2C4',
    eyeColor: '#38BDF8',
    outfitStyle: 'saint_cloth',
    primaryColor: '#E2E8F0',
    secondaryColor: '#1D4ED8',
    headgear: 'knight_helm',
    backGear: 'none',
    handItem: 'none',
    hover: false,
    facialMark: 'none',
  },
  kirishima: {
    hairStyle: 'spiky_saiyan',
    hairColor: '#DC2626',
    skinColor: '#FDE2C4',
    eyeColor: '#EF4444',
    outfitStyle: 'pirate_vest',
    primaryColor: '#991B1B',
    secondaryColor: '#1E293B',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'shark_grin',
    bulky: true,
  },
  endeavor: {
    hairStyle: 'vegeta_flame',
    hairColor: '#DC2626',
    skinColor: '#FDE2C4',
    eyeColor: '#38BDF8',
    outfitStyle: 'hero_suit',
    primaryColor: '#1E3A8A',
    secondaryColor: '#F97316',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'beard_flame',
    bulky: true,
  },
  hawks: {
    hairStyle: 'spiky_naruto',
    hairColor: '#FDE047',
    skinColor: '#FDE2C4',
    eyeColor: '#FACC15',
    outfitStyle: 'survey_corps',
    primaryColor: '#92400E',
    secondaryColor: '#111827',
    headgear: 'goggles',
    backGear: 'wings_crimson',
    handItem: 'katana',
    hover: true,
    facialMark: 'none',
  },

  // === ATTACK ON TITAN (8) ===
  eren: {
    hairStyle: 'short_crop',
    hairColor: '#451A03',
    skinColor: '#FDE2C4',
    eyeColor: '#22C55E',
    outfitStyle: 'survey_corps',
    primaryColor: '#78350F',
    secondaryColor: '#166534',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'dual_katana',
    hover: false,
    facialMark: 'none',
  },
  mikasa: {
    hairStyle: 'bob_cut',
    hairColor: '#111827',
    skinColor: '#FCE7D6',
    eyeColor: '#334155',
    outfitStyle: 'survey_corps',
    primaryColor: '#78350F',
    secondaryColor: '#DC2626',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'dual_katana',
    hover: false,
    facialMark: 'high_collar',
  },
  armin: {
    hairStyle: 'bowl_cut',
    hairColor: '#FACC15',
    skinColor: '#FDE2C4',
    eyeColor: '#38BDF8',
    outfitStyle: 'survey_corps',
    primaryColor: '#78350F',
    secondaryColor: '#15803D',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  levi: {
    hairStyle: 'short_crop',
    hairColor: '#0F172A',
    skinColor: '#FCE7D6',
    eyeColor: '#475569',
    outfitStyle: 'survey_corps',
    primaryColor: '#15803D',
    secondaryColor: '#F8FAFC',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'dual_katana',
    hover: false,
    facialMark: 'none',
  },
  erwin: {
    hairStyle: 'sanji_swoop',
    hairColor: '#FDE047',
    skinColor: '#FDE2C4',
    eyeColor: '#38BDF8',
    outfitStyle: 'survey_corps',
    primaryColor: '#15803D',
    secondaryColor: '#78350F',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'katana',
    hover: false,
    facialMark: 'bushy_brows',
  },
  reiner: {
    hairStyle: 'short_crop',
    hairColor: '#FDE047',
    skinColor: '#FDE2C4',
    eyeColor: '#D97706',
    outfitStyle: 'saiyan_armor',
    primaryColor: '#D6D3D1',
    secondaryColor: '#78350F',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
    bulky: true,
  },
  annie: {
    hairStyle: 'topknot',
    hairColor: '#FDE047',
    skinColor: '#FCE7D6',
    eyeColor: '#38BDF8',
    outfitStyle: 'survey_corps',
    primaryColor: '#F8FAFC',
    secondaryColor: '#475569',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  historia: {
    hairStyle: 'long_wild',
    hairColor: '#FDE047',
    skinColor: '#FCE7D6',
    eyeColor: '#38BDF8',
    outfitStyle: 'survey_corps',
    primaryColor: '#15803D',
    secondaryColor: '#FACC15',
    headgear: 'crown',
    backGear: 'cape',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },

  // === BLEACH (8) ===
  ichigo: {
    hairStyle: 'spiky_saiyan',
    hairColor: '#F97316',
    skinColor: '#FDE2C4',
    eyeColor: '#78350F',
    outfitStyle: 'shihakusho',
    primaryColor: '#0F172A',
    secondaryColor: '#EF4444',
    headgear: 'none',
    backGear: 'sword',
    handItem: 'great_sword',
    hover: false,
    facialMark: 'none',
  },
  rukia: {
    hairStyle: 'bob_cut',
    hairColor: '#18181B',
    skinColor: '#FCE7D6',
    eyeColor: '#7E22CE',
    outfitStyle: 'shihakusho',
    primaryColor: '#0F172A',
    secondaryColor: '#BAE6FD',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  renji: {
    hairStyle: 'ponytail',
    hairColor: '#DC2626',
    skinColor: '#FDE2C4',
    eyeColor: '#78350F',
    outfitStyle: 'shihakusho',
    primaryColor: '#0F172A',
    secondaryColor: '#EF4444',
    headgear: 'goggles',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'sukuna',
  },
  byakuya: {
    hairStyle: 'long_wild',
    hairColor: '#18181B',
    skinColor: '#FCE7D6',
    eyeColor: '#475569',
    outfitStyle: 'captain_haori',
    primaryColor: '#F8FAFC',
    secondaryColor: '#EC4899',
    headgear: 'crown',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'high_collar',
  },
  toshiro: {
    hairStyle: 'spiky_saiyan',
    hairColor: '#F8FAFC',
    skinColor: '#FCE7D6',
    eyeColor: '#2DD4BF',
    outfitStyle: 'captain_haori',
    primaryColor: '#F8FAFC',
    secondaryColor: '#38BDF8',
    headgear: 'none',
    backGear: 'sword',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  kenpachi: {
    hairStyle: 'madara_mane',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'captain_haori',
    primaryColor: '#F8FAFC',
    secondaryColor: '#FACC15',
    headgear: 'eyepatch',
    backGear: 'none',
    handItem: 'great_sword',
    hover: false,
    facialMark: 'scar',
    bulky: true,
  },
  uryu: {
    hairStyle: 'short_crop',
    hairColor: '#1E293B',
    skinColor: '#FCE7D6',
    eyeColor: '#38BDF8',
    outfitStyle: 'sage_robe',
    primaryColor: '#F8FAFC',
    secondaryColor: '#38BDF8',
    headgear: 'glasses',
    backGear: 'none',
    handItem: 'bow',
    hover: false,
    facialMark: 'none',
  },
  aizen: {
    hairStyle: 'kakashi_slant',
    hairColor: '#78350F',
    skinColor: '#FCE7D6',
    eyeColor: '#78350F',
    outfitStyle: 'captain_haori',
    primaryColor: '#F8FAFC',
    secondaryColor: '#A855F7',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: true,
    facialMark: 'none',
  },

  // === HUNTER X HUNTER (6) ===
  gon: {
    hairStyle: 'tall_gon',
    hairColor: '#14532D',
    skinColor: '#FDE2C4',
    eyeColor: '#78350F',
    outfitStyle: 'naruto_track',
    primaryColor: '#16A34A',
    secondaryColor: '#EF4444',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  killua: {
    hairStyle: 'spiky_naruto',
    hairColor: '#F8FAFC',
    skinColor: '#FCE7D6',
    eyeColor: '#38BDF8',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#1E3A8A',
    secondaryColor: '#F8FAFC',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  kurapika: {
    hairStyle: 'bob_cut',
    hairColor: '#FACC15',
    skinColor: '#FCE7D6',
    eyeColor: '#EF4444',
    outfitStyle: 'sage_robe',
    primaryColor: '#2563EB',
    secondaryColor: '#F8FAFC',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  leorio: {
    hairStyle: 'pompadour',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'suit_dark',
    primaryColor: '#1E3A8A',
    secondaryColor: '#F8FAFC',
    headgear: 'sunglasses',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  hisoka: {
    hairStyle: 'vegeta_flame',
    hairColor: '#EC4899',
    skinColor: '#FCE7D6',
    eyeColor: '#FACC15',
    outfitStyle: 'sage_robe',
    primaryColor: '#F8FAFC',
    secondaryColor: '#EC4899',
    headgear: 'none',
    backGear: 'none',
    handItem: 'cards',
    hover: false,
    facialMark: 'jester_paint',
  },
  netero: {
    hairStyle: 'topknot',
    hairColor: '#F8FAFC',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'gi_purple',
    primaryColor: '#F8FAFC',
    secondaryColor: '#FACC15',
    headgear: 'none',
    backGear: 'halo_gold',
    handItem: 'aura_fist',
    hover: true,
    facialMark: 'beard_white',
  },

  // === OTROS SHONEN Y ANIME FAMOSOS (13) ===
  jinwoo: {
    hairStyle: 'short_crop',
    hairColor: '#0F172A',
    skinColor: '#FCE7D6',
    eyeColor: '#A855F7',
    outfitStyle: 'shadow_coat',
    primaryColor: '#1E1B4B',
    secondaryColor: '#A855F7',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'dual_katana',
    hover: true,
    facialMark: 'none',
  },
  saitama: {
    hairStyle: 'bald',
    hairColor: '#FDE2C4',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'hero_suit',
    primaryColor: '#FACC15',
    secondaryColor: '#DC2626',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  genos: {
    hairStyle: 'spiky_naruto',
    hairColor: '#FDE047',
    skinColor: '#FDE2C4',
    eyeColor: '#FACC15',
    outfitStyle: 'pirate_vest',
    primaryColor: '#1E293B',
    secondaryColor: '#F97316',
    headgear: 'none',
    backGear: 'none',
    handItem: 'gauntlets',
    hover: false,
    facialMark: 'cyborg_eyes',
  },
  garou: {
    hairStyle: 'vegeta_flame',
    hairColor: '#E2E8F0',
    skinColor: '#FDE2C4',
    eyeColor: '#EF4444',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#18181B',
    secondaryColor: '#EF4444',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'eye_scar',
  },
  denji: {
    hairStyle: 'spiky_naruto',
    hairColor: '#FACC15',
    skinColor: '#FDE2C4',
    eyeColor: '#D97706',
    outfitStyle: 'suit_dark',
    primaryColor: '#F8FAFC',
    secondaryColor: '#DC2626',
    headgear: 'none',
    backGear: 'chainsaw',
    handItem: 'dual_katana',
    hover: false,
    facialMark: 'shark_grin',
  },
  aki: {
    hairStyle: 'topknot',
    hairColor: '#0F172A',
    skinColor: '#FCE7D6',
    eyeColor: '#38BDF8',
    outfitStyle: 'suit_dark',
    primaryColor: '#0F172A',
    secondaryColor: '#38BDF8',
    headgear: 'none',
    backGear: 'sword',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  power: {
    hairStyle: 'long_wild',
    hairColor: '#FCA5A5',
    skinColor: '#FCE7D6',
    eyeColor: '#EF4444',
    outfitStyle: 'naruto_track',
    primaryColor: '#2563EB',
    secondaryColor: '#EF4444',
    headgear: 'horns',
    backGear: 'none',
    handItem: 'hammer',
    hover: false,
    facialMark: 'shark_grin',
  },
  asta: {
    hairStyle: 'spiky_naruto',
    hairColor: '#CBD5E1',
    skinColor: '#FDE2C4',
    eyeColor: '#22C55E',
    outfitStyle: 'shadow_coat',
    primaryColor: '#1E293B',
    secondaryColor: '#DC2626',
    headgear: 'headband',
    backGear: 'wings_devil',
    handItem: 'great_sword',
    hover: false,
    facialMark: 'none',
  },
  yuno: {
    hairStyle: 'short_crop',
    hairColor: '#18181B',
    skinColor: '#FCE7D6',
    eyeColor: '#FACC15',
    outfitStyle: 'captain_haori',
    primaryColor: '#F8FAFC',
    secondaryColor: '#22C55E',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'katana',
    hover: true,
    facialMark: 'none',
  },
  edward: {
    hairStyle: 'ponytail',
    hairColor: '#FACC15',
    skinColor: '#FDE2C4',
    eyeColor: '#FACC15',
    outfitStyle: 'alchemist_coat',
    primaryColor: '#DC2626',
    secondaryColor: '#111827',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'automail',
    hover: false,
    facialMark: 'none',
  },
  yusuke: {
    hairStyle: 'pompadour',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#0F172A',
    outfitStyle: 'green_spandex',
    primaryColor: '#15803D',
    secondaryColor: '#22C55E',
    headgear: 'none',
    backGear: 'none',
    handItem: 'gun_finger',
    hover: false,
    facialMark: 'none',
  },
  seiya: {
    hairStyle: 'spiky_saiyan',
    hairColor: '#78350F',
    skinColor: '#FDE2C4',
    eyeColor: '#38BDF8',
    outfitStyle: 'saint_cloth',
    primaryColor: '#F8FAFC',
    secondaryColor: '#DC2626',
    headgear: 'tiara',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: true,
    facialMark: 'none',
  },
  jotaro: {
    hairStyle: 'short_crop',
    hairColor: '#18181B',
    skinColor: '#FDE2C4',
    eyeColor: '#22C55E',
    outfitStyle: 'shadow_coat',
    primaryColor: '#0F172A',
    secondaryColor: '#FACC15',
    headgear: 'student_cap',
    backGear: 'cape',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
    bulky: true,
  },
};

export function getChibiVisualProfile(
  charId: string,
  stageName?: string,
  _level = 1,
  auraOverride?: string
): ChibiVisualProfile {
  const char = CHAR_MAP.get(charId);
  const st = normalizeStage(stageName);
  const aura = auraOverride || char?.auraColor || '#38BDF8';

  let archetype: ChibiArchetype = 'martial';
  if (SWORDSMAN_IDS.has(charId)) archetype = 'swordsman';
  else if (NINJA_IDS.has(charId)) archetype = 'ninja';
  else if (PIRATE_IDS.has(charId)) archetype = 'pirate';
  else if (TITAN_IDS.has(charId)) archetype = 'titan';
  else if (MYSTIC_IDS.has(charId)) archetype = 'mystic';
  if (charId === 'nezuko' || charId === 'sukuna' || charId === 'denji' || charId === 'power') {
    archetype = 'demon';
  }
  if (charId === 'seiya' || charId === 'reiner' || charId === 'franky' || charId === 'iida') {
    archetype = 'armored';
  }

  const baseSpec = CHARACTER_CHIBI_SPECS[charId] || CHARACTER_CHIBI_SPECS.goku;
  const spec: ChibiVisualProfile = {
    charId,
    archetype: baseSpec.archetype || archetype,
    hairStyle: baseSpec.hairStyle,
    hairColor: baseSpec.hairColor,
    hairSecondaryColor: baseSpec.hairSecondaryColor,
    skinColor: baseSpec.skinColor,
    eyeColor: baseSpec.eyeColor,
    outfitStyle: baseSpec.outfitStyle,
    primaryColor: baseSpec.primaryColor,
    secondaryColor: baseSpec.secondaryColor,
    trimColor: baseSpec.trimColor || aura,
    auraColor: aura,
    headgear: baseSpec.headgear,
    backGear: baseSpec.backGear,
    handItem: baseSpec.handItem,
    hover: baseSpec.hover,
    bobSpeed: archetype === 'ninja' || archetype === 'pirate' ? 8.2 : 6.2,
    bobAmp: baseSpec.hover ? 2.4 : 1.5,
    leanFactor: archetype === 'swordsman' ? 0.22 : 0.15,
    facialMark: baseSpec.facialMark,
    bulky: baseSpec.bulky,
  };

  // Phase evolution transformations!
  if (charId === 'goku') {
    if (st.includes('ultra instinto dominado')) {
      spec.hairColor = '#E2E8F0';
      spec.eyeColor = '#CBD5E1';
      spec.trimColor = '#E2E8F0';
      spec.hover = true;
    } else if (st.includes('ultra instinto')) {
      spec.hairColor = '#1F2937';
      spec.eyeColor = '#CBD5E1';
      spec.trimColor = '#93C5FD';
      spec.hover = true;
    } else if (st.includes('blue')) {
      spec.hairColor = '#38BDF8';
      spec.eyeColor = '#38BDF8';
      spec.trimColor = '#38BDF8';
      spec.hover = true;
    } else if (st.includes('dios')) {
      spec.hairColor = '#EF4444';
      spec.eyeColor = '#EF4444';
      spec.trimColor = '#EF4444';
      spec.hover = true;
    } else if (st.includes('super saiyajin')) {
      spec.hairColor = '#FACC15';
      spec.eyeColor = '#2DD4BF';
      spec.trimColor = '#FACC15';
      if (st.includes('3')) {
        spec.hairStyle = 'madara_mane';
        spec.hover = true;
      }
    } else if (st.includes('kaioken')) {
      spec.trimColor = '#EF4444';
    }
  } else if (charId === 'vegeta') {
    if (st.includes('ultra ego')) {
      spec.hairColor = '#A855F7';
      spec.eyeColor = '#A855F7';
      spec.trimColor = '#A855F7';
      spec.hover = true;
    } else if (st.includes('blue')) {
      spec.hairColor = '#38BDF8';
      spec.eyeColor = '#38BDF8';
      spec.trimColor = '#38BDF8';
      spec.hover = true;
    } else if (st.includes('super') || st.includes('majin') || st.includes('ssj')) {
      spec.hairColor = '#FACC15';
      spec.eyeColor = '#2DD4BF';
      spec.trimColor = '#FACC15';
    }
  } else if (charId === 'gohan') {
    if (st.includes('beast')) {
      spec.hairColor = '#E2E8F0';
      spec.eyeColor = '#EF4444';
      spec.trimColor = '#C084FC';
      spec.hover = true;
    } else if (st.includes('ssj')) {
      spec.hairColor = '#FACC15';
      spec.eyeColor = '#2DD4BF';
      spec.trimColor = '#FACC15';
    }
  } else if (charId === 'piccolo' && st.includes('orange')) {
    spec.skinColor = '#FB923C';
    spec.hairColor = '#FB923C';
    spec.trimColor = '#FB923C';
  } else if (charId === 'trunks' && (st.includes('saiyajin') || st.includes('rage'))) {
    spec.hairColor = '#FACC15';
    spec.eyeColor = '#2DD4BF';
    spec.trimColor = '#FACC15';
  } else if (charId === 'freezer') {
    if (st.includes('black')) {
      spec.skinColor = '#334155';
      spec.hairColor = '#0F172A';
      spec.primaryColor = '#0F172A';
      spec.trimColor = '#A855F7';
    } else if (st.includes('golden')) {
      spec.skinColor = '#FDE047';
      spec.hairColor = '#D97706';
      spec.primaryColor = '#EAB308';
      spec.trimColor = '#FACC15';
    }
  } else if (charId === 'broly' && st.includes('saiyajin')) {
    spec.hairColor = '#4ADE80';
    spec.eyeColor = '#F8FAFC';
    spec.trimColor = '#4ADE80';
  } else if (charId === 'naruto') {
    if (st.includes('seis') || st.includes('baryon')) {
      spec.outfitStyle = 'sage_robe';
      spec.primaryColor = st.includes('baryon') ? '#EF4444' : '#FACC15';
      spec.secondaryColor = '#111827';
      spec.backGear = 'orbs_truth';
      spec.trimColor = '#F97316';
      spec.hover = true;
    } else if (st.includes('sabio')) {
      spec.outfitStyle = 'sage_robe';
      spec.primaryColor = '#DC2626';
      spec.secondaryColor = '#111827';
      spec.backGear = 'scroll';
    } else if (st.includes('kurama') || st.includes('chakra')) {
      spec.primaryColor = '#F59E0B';
      spec.trimColor = '#FACC15';
    }
  } else if (charId === 'madara' && (st.includes('diez colas') || st.includes('jinchuriki'))) {
    spec.hairColor = '#E2E8F0';
    spec.skinColor = '#CBD5E1';
    spec.outfitStyle = 'sage_robe';
    spec.primaryColor = '#F8FAFC';
    spec.secondaryColor = '#1E1B4B';
    spec.backGear = 'orbs_truth';
    spec.headgear = 'horns';
    spec.hover = true;
  } else if (charId === 'luffy') {
    if (st.includes('fifth') || st.includes('nika')) {
      spec.hairStyle = 'cloud_nika';
      spec.hairColor = '#F8FAFC';
      spec.primaryColor = '#F8FAFC';
      spec.secondaryColor = '#A855F7';
      spec.headgear = 'none';
      spec.backGear = 'nika_cloud';
      spec.trimColor = '#F8FAFC';
      spec.hover = true;
    } else if (st.includes('gear fourth')) {
      spec.trimColor = '#EF4444';
      spec.bulky = true;
      spec.hover = true;
    }
  } else if (charId === 'zoro' && (st.includes('rey') || st.includes('asura'))) {
    spec.headgear = 'bandana';
    spec.trimColor = '#22C55E';
  } else if (charId === 'ichigo' && (st.includes('vasto') || st.includes('mugetsu'))) {
    if (st.includes('vasto')) {
      spec.headgear = 'horns';
      spec.skinColor = '#F8FAFC';
    }
    if (st.includes('mugetsu')) {
      spec.hairStyle = 'long_wild';
      spec.hairColor = '#0F172A';
    }
  } else if (charId === 'seiya' && (st.includes('sagitario') || st.includes('divina'))) {
    spec.primaryColor = '#FACC15';
    spec.secondaryColor = '#F59E0B';
    spec.backGear = 'wings_crimson';
  }

  return spec;
}

export function resolvePlayerProjectileVisual(
  charId: string,
  _stageName: string,
  _level: number,
  slot: RoomSkillSlot,
  moveset: PhaseMoveset
): PlayerProjectileVisual {
  const char = CHAR_MAP.get(charId);
  const anime = char?.anime || '';
  const aura = moveset.accentColor || char?.auraColor || '#38BDF8';
  const skill = moveset[slot];
  const normalized = normalizeStage(skill.name);

  let style: ProjectileVisualStyle = 'ki_beam';
  let color = aura;
  let coreColor = '#FEF9C3';
  let trailColor = aura;

  if (
    /rasengan|espiral|rasenshuriken/.test(normalized) ||
    (charId === 'naruto' && slot !== 'physical') ||
    charId === 'minato'
  ) {
    style = 'rasengan_kunai';
    color = '#38BDF8';
    coreColor = '#E0F2FE';
    trailColor = '#60A5FA';
  } else if (
    /chidori|raikiri|relampago|trueno|kaminari|kanmuru|thunder/.test(normalized) ||
    charId === 'kakashi' ||
    charId === 'zenitsu' ||
    charId === 'killua'
  ) {
    style = 'lightning_spear';
    color = charId === 'zenitsu' ? '#FACC15' : '#38BDF8';
    coreColor = '#FFFFFF';
    trailColor = charId === 'zenitsu' ? '#FDE047' : '#7DD3FC';
  } else if (
    /tajo|corte|espada|katana|postura|oni giri|asura|enma|getsuga|desmantelar|zangetsu/.test(
      normalized
    ) ||
    SWORDSMAN_IDS.has(charId)
  ) {
    style = 'sword_crescent';
    color =
      charId === 'zoro'
        ? '#22C55E'
        : charId === 'trunks'
        ? '#C084FC'
        : charId === 'ichigo'
        ? '#F97316'
        : charId === 'sukuna'
        ? '#EF4444'
        : aura;
    coreColor = '#FFFFFF';
    trailColor = color;
  } else if (
    /diable|ifrit|fuego|llama|entei|amaterasu|hellflame|incineracion|hinokami|purgatorio|explos/.test(
      normalized
    ) ||
    charId === 'sanji' ||
    charId === 'ace' ||
    charId === 'rengoku' ||
    charId === 'endeavor' ||
    charId === 'bakugo'
  ) {
    style = 'flame_arc';
    color = '#F97316';
    coreColor = '#FEF08A';
    trailColor = '#EF4444';
  } else if (
    /gomu|haki|smash|golpe|puno|ora|kong|bajrang|gear/.test(normalized) ||
    charId === 'luffy' ||
    charId === 'saitama' ||
    charId === 'allmight' ||
    charId === 'yuji' ||
    charId === 'jotaro'
  ) {
    style = 'haki_fist';
    color =
      charId === 'luffy' && normalizeStage(moveset.stageName).includes('fifth')
        ? '#F8FAFC'
        : charId === 'luffy'
        ? '#7C3AED'
        : aura;
    coreColor = charId === 'luffy' ? '#FACC15' : '#FFFFFF';
    trailColor = color;
  } else if (
    /sombra|arise|cuervo|tsukuyomi|vacio|bungee|muerte/.test(normalized) ||
    charId === 'jinwoo' ||
    charId === 'itachi' ||
    charId === 'gojo' ||
    anime === 'Solo Leveling'
  ) {
    style = 'shadow_dagger';
    color = aura;
    coreColor = '#F5D0FE';
    trailColor = '#7E22CE';
  } else if (
    /genkidama|supernova|bomba|meteoro|biju/.test(normalized) ||
    slot === 'ultimate'
  ) {
    style = 'meteor_orb';
    color = aura;
    coreColor = '#FFFFFF';
    trailColor = aura;
  } else {
    style = 'ki_beam';
    color = aura;
    coreColor = '#FEF9C3';
    trailColor = aura;
  }

  if (slot === 'physical') {
    return {
      style,
      slot,
      skillName: skill.name,
      color,
      coreColor,
      trailColor,
      speedMult: 1.08,
      damageMult: 0.94,
      cooldownMult: 0.85,
      radiusBonus: 0,
    };
  }
  if (slot === 'ultimate') {
    return {
      style,
      slot,
      skillName: skill.name,
      color,
      coreColor,
      trailColor,
      speedMult: 0.96,
      damageMult: 1.24,
      cooldownMult: 1.18,
      radiusBonus: 2.5,
    };
  }
  return {
    style,
    slot,
    skillName: skill.name,
    color,
    coreColor,
    trailColor,
    speedMult: 1.0,
    damageMult: 1.06,
    cooldownMult: 1.0,
    radiusBonus: 1.0,
  };
}

export function getEnemySignatureAttack(
  charId: string,
  anime: string,
  auraColor: string,
  isBoss: boolean
): EnemySignatureAttack {
  switch (charId) {
    case 'freezer':
      return {
        moveName: isBoss ? 'Supernova Emperador' : 'Rayo Mortal',
        style: isBoss ? 'meteor_orb' : 'ki_beam',
        primaryColor: '#A855F7',
        secondaryColor: '#F43F5E',
        telegraph: isBoss ? 'aoe_blast' : 'beam_line',
      };
    case 'cell':
      return {
        moveName: isBoss ? 'Kamehameha Celular Perfecto' : 'Rayo Bio-Mortal',
        style: 'ki_beam',
        primaryColor: '#22C55E',
        secondaryColor: '#FACC15',
        telegraph: 'beam_line',
      };
    case 'buu':
      return {
        moveName: isBoss ? 'Lluvia de Extinción' : 'Rayo Caramelo',
        style: 'meteor_orb',
        primaryColor: '#EC4899',
        secondaryColor: '#FDE047',
        telegraph: 'aoe_blast',
      };
    case 'broly':
      return {
        moveName: 'Cañón Borrador',
        style: 'meteor_orb',
        primaryColor: '#22C55E',
        secondaryColor: '#BEF264',
        telegraph: 'dash_strike',
      };
    case 'madara':
      return {
        moveName: isBoss ? 'Gudodama · Seis Caminos' : 'Katon: Gran Bola de Fuego',
        style: isBoss ? 'meteor_orb' : 'flame_arc',
        primaryColor: isBoss ? '#A855F7' : '#F97316',
        secondaryColor: isBoss ? '#0F172A' : '#EF4444',
        telegraph: isBoss ? 'radial_orbs' : 'aoe_blast',
      };
    case 'itachi':
      return {
        moveName: 'Amaterasu & Cuervos',
        style: 'shadow_dagger',
        primaryColor: '#EF4444',
        secondaryColor: '#0F172A',
        telegraph: 'aoe_blast',
      };
    case 'obito':
      return {
        moveName: 'Vórtice Kamui',
        style: 'rasengan_kunai',
        primaryColor: '#F97316',
        secondaryColor: '#7C3AED',
        telegraph: 'radial_orbs',
      };
    case 'sasuke':
    case 'kakashi':
      return {
        moveName: charId === 'sasuke' ? 'Kirin & Chidori' : 'Raikiri Relámpago',
        style: 'lightning_spear',
        primaryColor: '#38BDF8',
        secondaryColor: '#C084FC',
        telegraph: 'beam_line',
      };
    case 'naruto':
    case 'minato':
      return {
        moveName: 'Rasengan Espiral',
        style: 'rasengan_kunai',
        primaryColor: '#38BDF8',
        secondaryColor: '#FACC15',
        telegraph: 'dash_strike',
      };
    case 'ace':
    case 'rengoku':
    case 'endeavor':
      return {
        moveName: charId === 'ace' ? 'Entei Solar' : 'Purgatorio Llameante',
        style: 'flame_arc',
        primaryColor: '#F97316',
        secondaryColor: '#FACC15',
        telegraph: 'aoe_blast',
      };
    case 'zoro':
    case 'trunks':
    case 'ichigo':
    case 'shanks':
    case 'kenpachi':
      return {
        moveName: charId === 'ichigo' ? 'Getsuga Tensho' : 'Tajo Creciente',
        style: 'sword_crescent',
        primaryColor: auraColor,
        secondaryColor: '#FFFFFF',
        telegraph: 'slash_fan',
      };
    case 'sukuna':
      return {
        moveName: 'Desmantelar & Relicario',
        style: 'sword_crescent',
        primaryColor: '#EF4444',
        secondaryColor: '#FCA5A5',
        telegraph: 'slash_fan',
      };
    case 'gojo':
      return {
        moveName: 'Vacío Púrpura',
        style: 'meteor_orb',
        primaryColor: '#A855F7',
        secondaryColor: '#38BDF8',
        telegraph: 'beam_line',
      };
    case 'jinwoo':
      return {
        moveName: 'Colmillo del Monarca',
        style: 'shadow_dagger',
        primaryColor: '#8B5CF6',
        secondaryColor: '#38BDF8',
        telegraph: 'dash_strike',
      };
    case 'zenitsu':
    case 'killua':
      return {
        moveName: 'Destello del Relámpago',
        style: 'lightning_spear',
        primaryColor: '#FACC15',
        secondaryColor: '#38BDF8',
        telegraph: 'dash_strike',
      };
    case 'luffy':
    case 'saitama':
    case 'allmight':
      return {
        moveName: charId === 'luffy' ? 'Gomu Gomu Haki' : 'Impacto Sísmico',
        style: 'haki_fist',
        primaryColor: auraColor,
        secondaryColor: '#FACC15',
        telegraph: 'dash_strike',
      };
    default: {
      if (SWORDSMAN_IDS.has(charId) || anime === 'Demon Slayer' || anime === 'Bleach') {
        return {
          moveName: 'Corte Espiritual',
          style: 'sword_crescent',
          primaryColor: auraColor,
          secondaryColor: '#FFFFFF',
          telegraph: 'slash_fan',
        };
      }
      if (anime === 'Naruto') {
        return {
          moveName: 'Ráfaga Shuriken & Ninjutsu',
          style: 'rasengan_kunai',
          primaryColor: auraColor,
          secondaryColor: '#FACC15',
          telegraph: 'radial_orbs',
        };
      }
      if (anime === 'One Piece') {
        return {
          moveName: 'Oleada Haki',
          style: 'haki_fist',
          primaryColor: auraColor,
          secondaryColor: '#F97316',
          telegraph: 'aoe_blast',
        };
      }
      return {
        moveName: 'Descarga de Energía',
        style: 'ki_beam',
        primaryColor: auraColor,
        secondaryColor: '#FFFFFF',
        telegraph: isBoss ? 'radial_orbs' : 'beam_line',
      };
    }
  }
}

const FLAGSHIP_HERO_PNGS = new Set([
  'goku',
  'naruto',
  'luffy',
  'tanjiro',
  'gojo',
  'ichigo',
  'vegeta',
  'zoro',
  'jinwoo',
]);

const FLAGSHIP_BOSS_PNGS = new Set([
  'cell',
  'freezer',
  'madara',
  'kaido',
  'sukuna',
  'buu',
]);

const SVG_SPRITE_CACHE = new Map<string, string>();

function shadeHexColor(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (num & 0xff) + amount));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export function buildChibiSvgSpriteUrl(
  profile: ChibiVisualProfile,
  isBoss: boolean
): string {
  const key = `${profile.charId}:${profile.hairStyle}:${profile.hairColor}:${profile.primaryColor}:${profile.headgear}:${profile.backGear}:${profile.handItem}:${isBoss ? 'B' : 'H'}`;
  const existing = SVG_SPRITE_CACHE.get(key);
  if (existing) return existing;

  const pHi = shadeHexColor(profile.primaryColor, 36);
  const pLo = shadeHexColor(profile.primaryColor, -42);
  const sHi = shadeHexColor(profile.secondaryColor, 28);
  const hHi = shadeHexColor(profile.hairColor, 38);
  const hLo = shadeHexColor(profile.hairColor, -42);
  const skinHi = shadeHexColor(profile.skinColor, 20);
  const skinLo = shadeHexColor(profile.skinColor, -28);

  const backSvg = (() => {
    if (profile.backGear === 'wings_cell') {
      return `<path d="M50 82 L18 66 L26 112 L52 104 Z" fill="#15803D" stroke="#052E16" stroke-width="2.5"/><path d="M78 82 L110 66 L102 112 L76 104 Z" fill="#15803D" stroke="#052E16" stroke-width="2.5"/>`;
    }
    if (
      profile.backGear === 'wings_crimson' ||
      profile.backGear === 'wings_butterfly' ||
      profile.backGear === 'wings_devil'
    ) {
      const wc =
        profile.backGear === 'wings_butterfly'
          ? '#F472B6'
          : profile.backGear === 'wings_crimson'
          ? '#EF4444'
          : '#312E81';
      return `<path d="M48 80 Q14 58 20 104 Q36 106 50 96 Z" fill="${wc}" stroke="#0F172A" stroke-width="2.2"/><path d="M80 80 Q114 58 108 104 Q92 106 78 96 Z" fill="${wc}" stroke="#0F172A" stroke-width="2.2"/>`;
    }
    if (profile.backGear === 'orbs_truth') {
      return `<circle cx="24" cy="48" r="6.5" fill="#111827" stroke="#A855F7" stroke-width="2"/><circle cx="34" cy="24" r="6.5" fill="#111827" stroke="#A855F7" stroke-width="2"/><circle cx="64" cy="14" r="6.5" fill="#111827" stroke="#A855F7" stroke-width="2"/><circle cx="94" cy="24" r="6.5" fill="#111827" stroke="#A855F7" stroke-width="2"/><circle cx="104" cy="48" r="6.5" fill="#111827" stroke="#A855F7" stroke-width="2"/>`;
    }
    if (profile.backGear === 'nika_cloud') {
      return `<path d="M26 78 Q16 56 38 50 Q52 38 64 46 Q76 38 90 50 Q112 56 102 78" fill="none" stroke="#F8FAFC" stroke-width="8" stroke-linecap="round" opacity="0.92"/>`;
    }
    if (profile.backGear === 'cape') {
      return `<path d="M40 76 L26 116 L102 116 L88 76 Z" fill="${pLo}" stroke="#0F172A" stroke-width="2.5"/>`;
    }
    if (profile.backGear === 'katana_3' || profile.backGear === 'dual_swords' || profile.backGear === 'sword') {
      return `<line x1="30" y1="54" x2="98" y2="112" stroke="#CBD5E1" stroke-width="4.5" stroke-linecap="round"/><line x1="98" y1="54" x2="30" y2="112" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/>`;
    }
    if (profile.backGear === 'scroll') {
      return `<rect x="34" y="72" width="60" height="14" rx="7" fill="#DC2626" stroke="#1E293B" stroke-width="2"/>`;
    }
    return '';
  })();

  const outfitSvg = `
    <g>
      <path d="M44 102 L40 120 Q46 123 54 120 L56 106 Z" fill="${pLo}" stroke="#0F172A" stroke-width="2.5"/>
      <path d="M84 102 L88 120 Q82 123 74 120 L72 106 Z" fill="${pLo}" stroke="#0F172A" stroke-width="2.5"/>
      <rect x="40" y="73" width="48" height="36" rx="14" fill="url(#bodyG)" stroke="#0F172A" stroke-width="2.6"/>
      <path d="M48 75 L64 91 L80 75" fill="none" stroke="${sHi}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="41" y="92" width="46" height="7" rx="3" fill="${profile.trimColor}" stroke="#0F172A" stroke-width="1.6"/>
      <circle cx="34" cy="88" r="8" fill="url(#skinG)" stroke="#0F172A" stroke-width="2.3"/>
      <circle cx="94" cy="88" r="8" fill="url(#skinG)" stroke="#0F172A" stroke-width="2.3"/>
    </g>
  `;

  const handSvg = (() => {
    if (profile.handItem === 'katana' || profile.handItem === 'dual_katana' || profile.handItem === 'great_sword') {
      const bladeW = profile.handItem === 'great_sword' ? 7 : 4.5;
      return `<path d="M94 86 L118 46" stroke="#E2E8F0" stroke-width="${bladeW}" stroke-linecap="round"/><path d="M94 86 L118 46" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round"/><rect x="89" y="84" width="11" height="4" rx="2" fill="#FACC15" transform="rotate(-30 94 86)"/>`;
    }
    if (profile.handItem === 'aura_fist') {
      return `<circle cx="96" cy="88" r="11" fill="${profile.auraColor}" opacity="0.55"/><circle cx="96" cy="88" r="6" fill="#FFFFFF" opacity="0.8"/>`;
    }
    if (profile.handItem === 'kunai' || profile.handItem === 'scythe') {
      return `<path d="M95 86 L114 60" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/><polygon points="116,54 108,65 119,67" fill="#E2E8F0"/>`;
    }
    if (profile.handItem === 'staff') {
      return `<line x1="98" y1="36" x2="94" y2="116" stroke="#78350F" stroke-width="4.5" stroke-linecap="round"/><circle cx="98" cy="36" r="5" fill="#FACC15"/>`;
    }
    return '';
  })();

  const hairSvg = (() => {
    switch (profile.hairStyle) {
      case 'bald':
        return `<ellipse cx="55" cy="33" rx="9" ry="4" fill="#FFFFFF" opacity="0.38"/>`;
      case 'spiky_saiyan':
      case 'spiky_naruto':
      case 'vegeta_flame':
        return `<path d="M32 54 L22 36 L38 38 L34 18 L52 28 L64 10 L76 28 L94 18 L90 38 L106 36 L96 54 Q88 34 64 34 Q40 34 32 54 Z" fill="url(#hairG)" stroke="#0F172A" stroke-width="2.5" stroke-linejoin="round"/>`;
      case 'cell_crown':
        return `<path d="M34 50 L24 14 L48 28 L64 22 L80 28 L104 14 L94 50 Z" fill="#15803D" stroke="#052E16" stroke-width="2.5"/><path d="M52 24 L64 16 L76 24" fill="#111827"/>`;
      case 'freezer_dome':
        return `<ellipse cx="64" cy="33" rx="22" ry="12" fill="#9333EA" stroke="#0F172A" stroke-width="2.2"/><path d="M28 42 L16 26 L36 36 M100 42 L112 26 L92 36" fill="#F8FAFC" stroke="#0F172A" stroke-width="2.4"/>`;
      case 'madara_mane':
        return `<path d="M22 86 L20 42 L38 22 L64 14 L90 22 L108 42 L106 86 L92 70 L36 70 Z" fill="url(#hairG)" stroke="#0F172A" stroke-width="2.5"/>`;
      case 'buu_tentacle':
        return `<path d="M58 26 Q52 8 38 14 Q52 22 64 28 Z" fill="url(#hairG)" stroke="#0F172A" stroke-width="2.3"/>`;
      case 'moss_crop':
      case 'short_crop':
        return `<path d="M32 50 Q32 22 64 22 Q96 22 96 50 Q80 34 64 36 Q48 34 32 50 Z" fill="url(#hairG)" stroke="#0F172A" stroke-width="2.4"/>`;
      default:
        return `<path d="M30 56 Q28 20 64 20 Q100 20 98 56 L90 42 L78 48 L64 36 L50 48 L38 42 Z" fill="url(#hairG)" stroke="#0F172A" stroke-width="2.4" stroke-linejoin="round"/>`;
    }
  })();

  const headgearSvg = (() => {
    if (profile.headgear === 'straw_hat') {
      return `<ellipse cx="64" cy="30" rx="38" ry="10" fill="#FDE047" stroke="#0F172A" stroke-width="2.4"/><path d="M38 30 Q42 12 64 12 Q86 12 90 30 Z" fill="#FACC15" stroke="#0F172A" stroke-width="2.2"/><rect x="38" y="25" width="52" height="5" rx="2" fill="#EF4444"/>`;
    }
    if (profile.headgear === 'headband' || profile.headgear === 'bandana') {
      return `<rect x="35" y="33" width="58" height="8" rx="4" fill="#1E293B" stroke="#0F172A" stroke-width="1.8"/><rect x="52" y="34" width="24" height="6" rx="2" fill="#CBD5E1"/>`;
    }
    if (profile.headgear === 'blindfold') {
      return `<rect x="35" y="42" width="58" height="12" rx="5" fill="#090D16" stroke="#38BDF8" stroke-width="1.5"/>`;
    }
    if (profile.headgear === 'horns' || profile.headgear === 'crown') {
      return `<polygon points="44,30 38,14 54,26" fill="#FACC15" stroke="#0F172A" stroke-width="2"/><polygon points="84,30 90,14 74,26" fill="#FACC15" stroke="#0F172A" stroke-width="2"/>`;
    }
    return '';
  })();

  const faceSvg = (() => {
    if (profile.headgear === 'blindfold') return '';
    const mark =
      profile.facialMark === 'whiskers'
        ? `<line x1="38" y1="56" x2="45" y2="57" stroke="#1E293B" stroke-width="1.8"/><line x1="38" y1="60" x2="45" y2="60" stroke="#1E293B" stroke-width="1.8"/><line x1="83" y1="57" x2="90" y2="56" stroke="#1E293B" stroke-width="1.8"/><line x1="83" y1="60" x2="90" y2="60" stroke="#1E293B" stroke-width="1.8"/>`
        : profile.facialMark === 'sukuna'
        ? `<path d="M40 50 L44 54 M88 50 L84 54 M44 40 L52 44 M84 40 L76 44" stroke="#1E293B" stroke-width="2" stroke-linecap="round"/>`
        : profile.facialMark === 'scar' || profile.facialMark === 'eye_scar'
        ? `<line x1="47" y1="42" x2="53" y2="60" stroke="#991B1B" stroke-width="2" stroke-linecap="round"/>`
        : '';
    return `
      <ellipse cx="51" cy="51" rx="4.5" ry="5.5" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.4"/>
      <circle cx="52" cy="51" r="2.7" fill="${profile.eyeColor}"/>
      <circle cx="53" cy="49.5" r="1.1" fill="#FFFFFF"/>
      <ellipse cx="77" cy="51" rx="4.5" ry="5.5" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.4"/>
      <circle cx="76" cy="51" r="2.7" fill="${profile.eyeColor}"/>
      <circle cx="77" cy="49.5" r="1.1" fill="#FFFFFF"/>
      <path d="M44 43 L56 46 M84 43 L72 46" stroke="#0F172A" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M58 61 Q64 64 70 61" fill="none" stroke="#0F172A" stroke-width="2" stroke-linecap="round"/>
      ${mark}
    `;
  })();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs>
      <radialGradient id="skinG" cx="40%" cy="32%" r="65%"><stop offset="0%" stop-color="${skinHi}"/><stop offset="70%" stop-color="${profile.skinColor}"/><stop offset="100%" stop-color="${skinLo}"/></radialGradient>
      <linearGradient id="bodyG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${pHi}"/><stop offset="55%" stop-color="${profile.primaryColor}"/><stop offset="100%" stop-color="${pLo}"/></linearGradient>
      <linearGradient id="hairG" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="${hHi}"/><stop offset="60%" stop-color="${profile.hairColor}"/><stop offset="100%" stop-color="${hLo}"/></linearGradient>
    </defs>
    ${backSvg}
    ${outfitSvg}
    ${handSvg}
    <circle cx="64" cy="49" r="27" fill="url(#skinG)" stroke="#0F172A" stroke-width="2.8"/>
    ${faceSvg}
    ${hairSvg}
    ${headgearSvg}
  </svg>`;

  const url = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  SVG_SPRITE_CACHE.set(key, url);
  return url;
}

export function getCharacterSpriteCandidates(
  charId: string,
  profile: ChibiVisualProfile,
  isBoss: boolean
): string[] {
  const candidates: string[] = [];
  if (isBoss && FLAGSHIP_BOSS_PNGS.has(charId)) {
    candidates.push(`/assets/chibi/bosses/${charId}.png`);
  }
  if (FLAGSHIP_HERO_PNGS.has(charId)) {
    candidates.push(`/assets/chibi/heroes/${charId}.png`);
  }
  if (!isBoss && FLAGSHIP_BOSS_PNGS.has(charId)) {
    candidates.push(`/assets/chibi/bosses/${charId}.png`);
  }
  candidates.push(buildChibiSvgSpriteUrl(profile, isBoss));
  candidates.push(`/assets/chibi/fallbacks/${profile.archetype}.svg`);
  candidates.push('/assets/chibi/heroes/goku.png');
  return candidates;
}

export function getTowerBiomeTheme(
  roomNumber: number,
  sagaId = 'saga_01_konoha'
): ArenaBiomeTheme {
  const saga = getSagaById(sagaId);
  const tier = getSagaTierVisual(saga.id, roomNumber);
  const rangeLabel = `Salas ${tier.waveStart}–${tier.waveEnd}`;

  const backdropMap: Record<
    SagaArenaBackdropKey,
    {
      id: ArenaBiomeId;
      gateStyle: ArenaBiomeTheme['gateStyle'];
      emblemType: ArenaBiomeTheme['emblemType'];
      backdropType: ArenaBiomeTheme['backdropType'];
    }
  > = {
    konoha: {
      id: 'konoha_forest',
      gateStyle: 'torii',
      emblemType: 'leaf',
      backdropType: 'konoha_cliff',
    },
    wastelands: {
      id: 'cell_wastelands',
      gateStyle: 'cell_tech',
      emblemType: 'capsule_z',
      backdropType: 'city_cranes',
    },
    grandline: {
      id: 'wano_grand_line',
      gateStyle: 'marine_fort',
      emblemType: 'pirate_marine',
      backdropType: 'ocean_ships',
    },
    wisteria: {
      id: 'wisteria_infinity',
      gateStyle: 'shoji_demon',
      emblemType: 'demon_ward',
      backdropType: 'wisteria_night',
    },
    domain: {
      id: 'wisteria_infinity',
      gateStyle: 'shoji_demon',
      emblemType: 'demon_ward',
      backdropType: 'wisteria_night',
    },
    stadium: {
      id: 'cell_wastelands',
      gateStyle: 'cell_tech',
      emblemType: 'capsule_z',
      backdropType: 'city_cranes',
    },
    soulsociety: {
      id: 'konoha_forest',
      gateStyle: 'torii',
      emblemType: 'demon_ward',
      backdropType: 'storm_valley',
    },
    monarch: {
      id: 'monarch_valley',
      gateStyle: 'monarch_arch',
      emblemType: 'uchiha_rune',
      backdropType: 'storm_valley',
    },
  };

  const mapped = backdropMap[tier.backdropKey];
  return {
    id: mapped.id,
    backdropKey: tier.backdropKey,
    isTexturedFloor: tier.isTexturedFloor,
    tintOverlay: tier.tintOverlay,
    hazardBias: tier.hazardBias,
    tierIndex: tier.tierIndex,
    rangeLabel,
    name: tier.title,
    modifierLabel: tier.modifierLabel,
    floorBase: tier.floorBase,
    floorAlt: tier.floorAlt,
    floorHighlight: tier.accentColor,
    tileCrack: 'rgba(15, 23, 42, 0.45)',
    wallTop: tier.wallTop,
    wallSide: tier.wallSide,
    wallTrim: tier.accentColor,
    accentColor: tier.accentColor,
    portalColor: tier.portalColor,
    portalGlow: tier.portalGlow,
    gateStyle: mapped.gateStyle,
    emblemType: mapped.emblemType,
    backdropType: mapped.backdropType,
    enemySpeedMult: tier.enemySpeedMult,
    projSpeedMult: tier.projSpeedMult,
    animePool: saga.enemyAnimePool,
  };
}

export function buildWaveObstacles(
  roomNumber: number,
  isBossRoom: boolean,
  isRespiteRoom: boolean,
  arenaW = 420,
  arenaH = 660,
  hazardBias: 'balanced' | 'water' | 'lava' | 'stone' = 'balanced'
): ArenaObstacle[] {
  const midY = Math.round(arenaH * 0.48);
  const topBandY = Math.round(arenaH * 0.34);
  const botBandY = Math.round(arenaH * 0.62);

  if (isRespiteRoom) {
    return [
      { id: `r${roomNumber}_wL`, kind: 'water', x: 52, y: topBandY - 12, w: 68, h: 48 },
      { id: `r${roomNumber}_wR`, kind: 'water', x: arenaW - 120, y: topBandY - 12, w: 68, h: 48 },
    ];
  }

  const pickSecondary = (): ArenaObstacleKind => {
    if (hazardBias === 'lava') return 'lava';
    if (hazardBias === 'water') return 'water';
    if (hazardBias === 'stone') return roomNumber % 2 === 0 ? 'stone' : 'lava';
    const tier = Math.floor((roomNumber - 1) / 10);
    return roomNumber % 3 === 0 || tier >= 3 ? 'lava' : 'water';
  };

  if (isBossRoom) {
    const tier = Math.floor(roomNumber / 10);
    const hazardKind: ArenaObstacleKind =
      hazardBias === 'lava' || tier % 2 === 0 ? 'lava' : 'water';
    return [
      { id: `b${roomNumber}_s1`, kind: 'stone', x: 64, y: topBandY + 12, w: 42, h: 42 },
      { id: `b${roomNumber}_s2`, kind: 'stone', x: arenaW - 106, y: topBandY + 12, w: 42, h: 42 },
      { id: `b${roomNumber}_h1`, kind: hazardKind, x: 56, y: botBandY - 14, w: 72, h: 46 },
      { id: `b${roomNumber}_h2`, kind: hazardKind, x: arenaW - 128, y: botBandY - 14, w: 72, h: 46 },
    ];
  }

  const pattern = (roomNumber - 1) % 6;
  const sec = pickSecondary();

  if (pattern === 0) {
    return [
      { id: `w${roomNumber}_1`, kind: 'stone', x: 82, y: topBandY, w: 42, h: 42 },
      { id: `w${roomNumber}_2`, kind: 'stone', x: arenaW - 124, y: topBandY, w: 42, h: 42 },
      { id: `w${roomNumber}_3`, kind: 'water', x: 74, y: botBandY, w: 72, h: 46 },
      { id: `w${roomNumber}_4`, kind: 'water', x: arenaW - 146, y: botBandY, w: 72, h: 46 },
    ];
  }
  if (pattern === 1) {
    return [
      { id: `w${roomNumber}_1`, kind: 'water', x: 42, y: midY - 22, w: 108, h: 46 },
      { id: `w${roomNumber}_2`, kind: 'water', x: arenaW - 150, y: midY - 22, w: 108, h: 46 },
      { id: `w${roomNumber}_3`, kind: 'stone', x: 96, y: topBandY - 20, w: 40, h: 40 },
      { id: `w${roomNumber}_4`, kind: 'stone', x: arenaW - 136, y: botBandY + 18, w: 40, h: 40 },
    ];
  }
  if (pattern === 2) {
    return [
      { id: `w${roomNumber}_1`, kind: sec, x: 56, y: topBandY, w: 74, h: 48 },
      { id: `w${roomNumber}_2`, kind: sec, x: arenaW - 130, y: botBandY, w: 74, h: 48 },
      { id: `w${roomNumber}_3`, kind: 'stone', x: arenaW - 126, y: topBandY, w: 44, h: 44 },
      { id: `w${roomNumber}_4`, kind: 'stone', x: 82, y: botBandY, w: 44, h: 44 },
    ];
  }
  if (pattern === 3) {
    return [
      { id: `w${roomNumber}_1`, kind: 'stone', x: arenaW / 2 - 44, y: midY - 18, w: 88, h: 36 },
      { id: `w${roomNumber}_2`, kind: 'water', x: 48, y: midY - 26, w: 64, h: 52 },
      { id: `w${roomNumber}_3`, kind: sec, x: arenaW - 112, y: midY - 26, w: 64, h: 52 },
    ];
  }
  if (pattern === 4) {
    return [
      { id: `w${roomNumber}_1`, kind: 'stone', x: 90, y: topBandY - 8, w: 38, h: 68 },
      { id: `w${roomNumber}_2`, kind: 'stone', x: arenaW - 128, y: botBandY - 28, w: 38, h: 68 },
      { id: `w${roomNumber}_3`, kind: 'lava', x: arenaW - 144, y: topBandY, w: 74, h: 46 },
      { id: `w${roomNumber}_4`, kind: 'water', x: 68, y: botBandY, w: 74, h: 46 },
    ];
  }
  return [
    { id: `w${roomNumber}_1`, kind: 'stone', x: 96, y: midY - 22, w: 44, h: 44 },
    { id: `w${roomNumber}_2`, kind: 'stone', x: arenaW - 140, y: midY - 22, w: 44, h: 44 },
    { id: `w${roomNumber}_3`, kind: sec, x: 54, y: topBandY - 12, w: 68, h: 42 },
    { id: `w${roomNumber}_4`, kind: sec, x: arenaW - 122, y: botBandY + 12, w: 68, h: 42 },
  ];
}

export function computeWaveEnemyStats(
  roomNumber: number,
  isBoss: boolean,
  sagaOrder = 1
): {
  hp: number;
  atk: number;
  enemyCount: number;
  speedScale: number;
  bossVsNormalHpRatio: number;
} {
  const room = Math.max(1, Math.floor(roomNumber));
  const sagaMult = 1 + Math.max(0, sagaOrder - 1) * 0.24;
  const normalHp = Math.round(
    (54 + room * 15 + Math.pow(room, 1.24) * 3.1) * sagaMult
  );
  const normalAtk = Math.round((11 + room * 0.9) * (1 + Math.max(0, sagaOrder - 1) * 0.14));
  const enemyCount = isBoss ? 1 : Math.min(8, 3 + Math.floor((room - 1) / 4));
  const speedScale = 1 + Math.min(0.65, (room - 1) * 0.015) + Math.max(0, sagaOrder - 1) * 0.03;

  if (!isBoss) {
    return {
      hp: normalHp,
      atk: normalAtk,
      enemyCount,
      speedScale,
      bossVsNormalHpRatio: 1,
    };
  }

  // Bosses are strictly 10x+ harder than normal wave enemies of the same room
  const bossHp = Math.round(normalHp * 10.6);
  const bossAtk = Math.round(normalAtk * 2.15);
  return {
    hp: bossHp,
    atk: bossAtk,
    enemyCount: 1,
    speedScale: speedScale * 1.15,
    bossVsNormalHpRatio: Number((bossHp / Math.max(1, normalHp)).toFixed(2)),
  };
}
