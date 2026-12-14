import { CHARACTERS } from './characters';
import {
  getSagaById,
  getSagaTierVisual,
  type ArenaPropStyle,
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
  | 'spiky_ssj'
  | 'ssj2_spiky'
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
  | 'topknot'
  | 'luffy_bangs'
  | 'sasuke_duckbutt'
  | 'gojo_tall'
  | 'jinwoo_monarch'
  | 'deku_curls'
  | 'tanjiro_swept'
  | 'ichigo_spiky'
  | 'levi_undercut'
  | 'megumi_urchin'
  | 'broly_wild'
  | 'killua_fluffy'
  | 'rengoku_flame'
  | 'hisoka_slick'
  | 'garou_horns'
  | 'trunks_parted'
  | 'mitsuri_braids'
  | 'gohan_beast_hair';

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
  | 'wings_ice'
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

export type ChibiEyeShape =
  | 'heroic'
  | 'fierce'
  | 'cool'
  | 'wide'
  | 'demon'
  | 'deadpan';

export type ChibiFacialMark =
  | 'none'
  | 'whiskers'
  | 'scar'
  | 'eye_scar'
  | 'luffy_scar'
  | 'tanjiro_mark'
  | 'todoroki_burn'
  | 'hollow_mask'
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
  | 'shark_grin'
  | 'sharingan'
  | 'rinnegan'
  | 'six_eyes'
  | 'sage_eyes'
  | 'kurama_whiskers'
  | 'widow_peak'
  | 'majin_m'
  | 'saitama_deadpan'
  | 'sharingan_tears'
  | 'zoro_scar'
  | 'shanks_scar'
  | 'byakugan'
  | 'byakugo_diamond'
  | 'gaara_kanji'
  | 'allmight_eyes'
  | 'power_eyes'
  | 'blind_tears'
  | 'tobi_swirl'
  | 'kakashi_scar'
  | 'heterochromia'
  | 'sasuke_rinnegan'
  | 'no_brow_ssj3'
  | 'skull_face'
  | 'chopper_nose'
  | 'sanji_brow'
  | 'rengoku_brows'
  | 'tengen_tattoo'
  | 'sanemi_scars'
  | 'mitsuri_moles'
  | 'hawks_mark'
  | 'freezer_face'
  | 'cell_face'
  | 'majin_eyes'
  | 'levi_eyes'
  | 'hoodie_red';

export type ChibiHeadShape = 'balanced' | 'sharp_v' | 'square_jaw' | 'slender_oval';

export type ChibiBodyBuild =
  | 'standard'
  | 'slender'
  | 'heroic_tall'
  | 'muscular'
  | 'compact';

export interface ChibiVisualProfile {
  charId: string;
  archetype: ChibiArchetype;
  eyeShape?: ChibiEyeShape;
  headShape?: ChibiHeadShape;
  bodyBuild?: ChibiBodyBuild;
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
  hasElectricSparks?: boolean;
  combatExpression?: 'fierce' | 'calm' | 'cheerful' | 'menacing';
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
  | 'dash_strike'
  | 'sweep_beam'
  | 'meteor_combo';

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
  propStyle?: ArenaPropStyle;
  waveBand?: number;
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
  horizonColor?: string;
  ambientColor?: string;
  keyLightColor?: string;
  rimLightColor?: string;
  moteColor?: string;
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

export type ArenaObstacleKind =
  | 'stone'
  | 'water'
  | 'quicksand'
  | 'lava'
  | 'wind'
  | 'ice'
  | 'shock';

export interface ArenaObstacle {
  id: string;
  kind: ArenaObstacleKind;
  x: number;
  y: number;
  w: number;
  h: number;
  windDirX?: number;
  windDirY?: number;
  phaseOffset?: number;
  seedVariant?: number;
  rotation?: number;
  morphSpeed?: number;
  morphAmp?: number;
  morphStyle?: 'pulse' | 'stretch' | 'drift';
  destructible?: boolean;
  hp?: number;
  maxHp?: number;
}

export interface DynamicObstacleBounds {
  cx: number;
  cy: number;
  w: number;
  h: number;
  halfW: number;
  halfH: number;
  rotRad: number;
  scaleX: number;
  scaleY: number;
  heightPulse: number;
}

export function evaluateDynamicObstacleBounds(
  obs: ArenaObstacle,
  animTime: number
): DynamicObstacleBounds {
  const baseCx = obs.x + obs.w * 0.5;
  const baseCy = obs.y + obs.h * 0.5;
  const phase = obs.phaseOffset ?? 0;
  const speed = obs.morphSpeed ?? 1.25;
  const amp = obs.morphAmp ?? (obs.kind === 'stone' ? 0.11 : 0.16);
  const style = obs.morphStyle ?? 'pulse';
  const t = animTime * speed + phase;

  let scaleX = 1;
  let scaleY = 1;
  let driftX = 0;
  let driftY = 0;
  let rotDelta = 0;

  if (style === 'stretch') {
    scaleX = 1 + Math.sin(t) * amp;
    scaleY = 1 - Math.sin(t) * (amp * 0.72);
    rotDelta = Math.cos(t * 0.55) * 0.14;
  } else if (style === 'drift') {
    const wave = Math.sin(t * 0.9);
    scaleX = 1 + wave * (amp * 0.75);
    scaleY = 1 + Math.cos(t * 1.15) * (amp * 0.75);
    const driftRange = obs.kind === 'stone' ? 6.5 : 10;
    driftX = Math.sin(t * 0.65) * driftRange;
    driftY = Math.cos(t * 0.52) * driftRange;
    rotDelta = Math.sin(t * 0.45) * 0.18;
  } else {
    const breath = Math.sin(t) * amp;
    scaleX = 1 + breath;
    scaleY = 1 + Math.cos(t * 0.85) * (amp * 0.85);
    rotDelta = Math.sin(t * 0.4) * 0.08;
  }

  const w = Math.max(44, obs.w * scaleX);
  const h = Math.max(44, obs.h * scaleY);
  return {
    cx: baseCx + driftX,
    cy: baseCy + driftY,
    w,
    h,
    halfW: w * 0.5,
    halfH: h * 0.5,
    rotRad: (obs.rotation ?? 0) + rotDelta,
    scaleX,
    scaleY,
    heightPulse: 1 + Math.sin(t * 1.35) * (obs.kind === 'stone' ? 0.16 : 0.22),
  };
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

const SLENDER_BUILD_IDS = new Set([
  'nezuko', 'sakura', 'nami', 'robin', 'mitsuri', 'shinobu', 'rukia',
  'mikasa', 'uraraka', 'tsunade', 'historia', 'maki', 'annie', 'power',
]);

const HEROIC_TALL_BUILD_IDS = new Set([
  'jotaro', 'gojo', 'aizen', 'jinwoo', 'shanks', 'byakuya', 'madara',
  'piccolo', 'erwin', 'netero', 'endeavor', 'sanji', 'kakashi', 'itachi',
  'minato', 'nanami', 'seiya', 'yami',
]);

const COMPACT_BUILD_IDS = new Set([
  'krilin', 'chopper', 'toshiro', 'gon', 'killua', 'zenitsu', 'armin',
  'edward', 'inumaki',
]);

const SHARP_HEAD_IDS = new Set<string>([]);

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
  eyeShape?: ChibiEyeShape;
  trimColor?: string;
};

// Explicit, hand-crafted 3D-chibi spec for EVERY SINGLE ONE of the 108 characters!
const CHARACTER_CHIBI_SPECS: Record<string, PartialChibiSpec> = {
  // === DRAGON BALL (14) ===
  goku: {
    eyeShape: 'heroic',
    hairStyle: 'spiky_saiyan',
    hairColor: '#0A0D14',
    hairSecondaryColor: '#141B29',
    skinColor: '#F3C39C',
    eyeColor: '#0B0F18',
    outfitStyle: 'gi_orange',
    primaryColor: '#FF6A00',
    secondaryColor: '#1D4ED8',
    trimColor: '#F59E0B',
    headgear: 'none',
    backGear: 'none',
    handItem: 'none',
    hover: false,
    facialMark: 'none',
  },
  vegeta: {
    eyeShape: 'fierce',
    hairStyle: 'vegeta_flame',
    hairColor: '#090D16',
    skinColor: '#EFC29B',
    eyeColor: '#0F172A',
    outfitStyle: 'saiyan_armor',
    primaryColor: '#1D4ED8',
    secondaryColor: '#F8FAFC',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'widow_peak',
  },
  gohan: {
    eyeShape: 'heroic',
    hairStyle: 'spiky_saiyan',
    hairColor: '#0B0F1A',
    skinColor: '#F1BC91',
    eyeColor: '#0F172A',
    outfitStyle: 'gi_purple',
    primaryColor: '#6D28D9',
    secondaryColor: '#DC2626',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  piccolo: {
    eyeShape: 'fierce',
    hairStyle: 'bald',
    hairColor: '#46B868',
    skinColor: '#46B868',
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
    eyeShape: 'cool',
    hairStyle: 'trunks_parted',
    hairColor: '#C084FC',
    skinColor: '#F3C7A4',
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
    eyeShape: 'fierce',
    hairStyle: 'freezer_dome',
    hairColor: '#7E22CE',
    skinColor: '#EAE6F3',
    eyeColor: '#DC2626',
    outfitStyle: 'bio_carapace',
    primaryColor: '#7E22CE',
    secondaryColor: '#F8FAFC',
    headgear: 'none',
    backGear: 'tail',
    handItem: 'aura_fist',
    hover: true,
    facialMark: 'freezer_face',
  },
  cell: {
    eyeShape: 'fierce',
    hairStyle: 'cell_crown',
    hairColor: '#14532D',
    skinColor: '#629E1E',
    eyeColor: '#EC4899',
    outfitStyle: 'bio_carapace',
    primaryColor: '#15803D',
    secondaryColor: '#1E1B4B',
    headgear: 'none',
    backGear: 'wings_cell',
    handItem: 'aura_fist',
    hover: true,
    facialMark: 'cell_face',
  },
  buu: {
    eyeShape: 'wide',
    hairStyle: 'buu_tentacle',
    hairColor: '#F078B6',
    skinColor: '#F078B6',
    eyeColor: '#EF4444',
    outfitStyle: 'gi_purple',
    primaryColor: '#1E293B',
    secondaryColor: '#FACC15',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'aura_fist',
    hover: true,
    facialMark: 'majin_eyes',
    bulky: true,
  },
  broly: {
    eyeShape: 'fierce',
    hairStyle: 'broly_wild',
    hairColor: '#0B0F1A',
    skinColor: '#EBB183',
    eyeColor: '#0F172A',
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
    eyeShape: 'wide',
    hairStyle: 'bald',
    hairColor: '#F2BF94',
    skinColor: '#F2BF94',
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
    eyeShape: 'fierce',
    hairStyle: 'bald',
    hairColor: '#E6A979',
    skinColor: '#E6A979',
    eyeColor: '#0F172A',
    outfitStyle: 'sage_robe',
    primaryColor: '#16A34A',
    secondaryColor: '#FACC15',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'third_eye',
    bulky: true,
  },
  roshi: {
    eyeShape: 'cool',
    hairStyle: 'bald',
    hairColor: '#F8FAFC',
    skinColor: '#DF9D6B',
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
    eyeShape: 'cool',
    hairStyle: 'bob_cut',
    hairColor: '#18181B',
    skinColor: '#F4C6A4',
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
    eyeShape: 'cool',
    hairStyle: 'freezer_dome',
    hairColor: '#957CE0',
    skinColor: '#957CE0',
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
    eyeShape: 'heroic',
    hairStyle: 'spiky_naruto',
    hairColor: '#FACC15',
    skinColor: '#F3C096',
    eyeColor: '#38BDF8',
    outfitStyle: 'naruto_track',
    primaryColor: '#FF6B00',
    secondaryColor: '#1E293B',
    headgear: 'headband',
    backGear: 'none',
    handItem: 'kunai',
    hover: false,
    facialMark: 'whiskers',
  },
  sasuke: {
    eyeShape: 'fierce',
    hairStyle: 'sasuke_duckbutt',
    hairColor: '#0B0F1A',
    hairSecondaryColor: '#312E81',
    skinColor: '#F2D8C4',
    eyeColor: '#EF4444',
    outfitStyle: 'sage_robe',
    primaryColor: '#F8FAFC',
    secondaryColor: '#7C3AED',
    headgear: 'none',
    backGear: 'sword',
    handItem: 'katana',
    hover: false,
    facialMark: 'sharingan',
  },
  sakura: {
    eyeShape: 'wide',
    hairStyle: 'bob_cut',
    hairColor: '#F472B6',
    skinColor: '#F5C7A3',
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
    eyeShape: 'cool',
    hairStyle: 'kakashi_slant',
    hairColor: '#E2E8F0',
    skinColor: '#F0C19A',
    eyeColor: '#EF4444',
    outfitStyle: 'konoha_vest',
    primaryColor: '#16A34A',
    secondaryColor: '#0F172A',
    headgear: 'headband',
    backGear: 'none',
    handItem: 'kunai',
    hover: false,
    facialMark: 'kakashi_scar',
  },
  rocklee: {
    eyeShape: 'wide',
    hairStyle: 'bowl_cut',
    hairColor: '#111827',
    skinColor: '#EEB78B',
    eyeColor: '#0F172A',
    outfitStyle: 'green_spandex',
    primaryColor: '#16A34A',
    secondaryColor: '#FF7A00',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'bushy_brows',
  },
  guy: {
    eyeShape: 'heroic',
    hairStyle: 'bowl_cut',
    hairColor: '#111827',
    hairSecondaryColor: '#334155',
    skinColor: '#E8AE7F',
    eyeColor: '#0F172A',
    outfitStyle: 'konoha_vest',
    primaryColor: '#15803D',
    secondaryColor: '#EF4444',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'bushy_brows',
    bulky: true,
  },
  gaara: {
    eyeShape: 'cool',
    hairStyle: 'tanjiro_swept',
    hairColor: '#DC2626',
    hairSecondaryColor: '#991B1B',
    skinColor: '#EED0BC',
    eyeColor: '#2DD4BF',
    outfitStyle: 'sage_robe',
    primaryColor: '#B91C1C',
    secondaryColor: '#F59E0B',
    headgear: 'none',
    backGear: 'gourd',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'gaara_kanji',
  },
  itachi: {
    eyeShape: 'cool',
    hairStyle: 'ponytail',
    hairColor: '#18181B',
    hairSecondaryColor: '#334155',
    skinColor: '#F0D3BF',
    eyeColor: '#EF4444',
    outfitStyle: 'akatsuki_cloak',
    primaryColor: '#0F172A',
    secondaryColor: '#EF4444',
    headgear: 'headband',
    backGear: 'none',
    handItem: 'kunai',
    hover: true,
    facialMark: 'sharingan_tears',
  },
  minato: {
    eyeShape: 'heroic',
    hairStyle: 'spiky_naruto',
    hairColor: '#FFE033',
    skinColor: '#F4C49D',
    eyeColor: '#00D4FF',
    outfitStyle: 'sage_robe',
    primaryColor: '#F8FAFC',
    secondaryColor: '#FF4D2D',
    headgear: 'headband',
    backGear: 'cape',
    handItem: 'kunai',
    hover: false,
    facialMark: 'none',
  },
  jiraiya: {
    eyeShape: 'fierce',
    hairStyle: 'madara_mane',
    hairColor: '#F8FAFC',
    skinColor: '#E2A06E',
    eyeColor: '#0F172A',
    outfitStyle: 'sage_robe',
    primaryColor: '#EF4444',
    secondaryColor: '#22C55E',
    headgear: 'headband',
    backGear: 'scroll',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'tear_lines',
    bulky: true,
  },
  tsunade: {
    eyeShape: 'heroic',
    hairStyle: 'twintails',
    hairColor: '#FFE033',
    skinColor: '#F4C39A',
    eyeColor: '#78350F',
    outfitStyle: 'sage_robe',
    primaryColor: '#22C55E',
    secondaryColor: '#60A5FA',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'byakugo_diamond',
  },
  shikamaru: {
    eyeShape: 'cool',
    hairStyle: 'topknot',
    hairColor: '#18181B',
    skinColor: '#EAB386',
    eyeColor: '#0F172A',
    outfitStyle: 'konoha_vest',
    primaryColor: '#16A34A',
    secondaryColor: '#F59E0B',
    headgear: 'none',
    backGear: 'none',
    handItem: 'kunai',
    hover: false,
    facialMark: 'none',
  },
  neji: {
    eyeShape: 'cool',
    hairStyle: 'long_wild',
    hairColor: '#3E2723',
    skinColor: '#F3DAC7',
    eyeColor: '#E9D5FF',
    outfitStyle: 'sage_robe',
    primaryColor: '#F8FAFC',
    secondaryColor: '#475569',
    headgear: 'headband',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'byakugan',
  },
  madara: {
    eyeShape: 'fierce',
    hairStyle: 'madara_mane',
    hairColor: '#0B0F1A',
    hairSecondaryColor: '#312E81',
    skinColor: '#EBB992',
    eyeColor: '#EF4444',
    outfitStyle: 'saiyan_armor',
    primaryColor: '#DC2626',
    secondaryColor: '#F8FAFC',
    headgear: 'none',
    backGear: 'none',
    handItem: 'staff',
    hover: true,
    facialMark: 'sharingan',
  },
  obito: {
    eyeShape: 'fierce',
    hairStyle: 'spiky_naruto',
    hairColor: '#18181B',
    hairSecondaryColor: '#334155',
    skinColor: '#ECBA92',
    eyeColor: '#EF4444',
    outfitStyle: 'akatsuki_cloak',
    primaryColor: '#0F172A',
    secondaryColor: '#FF6B00',
    headgear: 'tobi_mask',
    backGear: 'none',
    handItem: 'staff',
    hover: true,
    facialMark: 'tobi_swirl',
  },

  // === ONE PIECE (13) ===
  luffy: {
    eyeShape: 'wide',
    hairStyle: 'luffy_bangs',
    hairColor: '#0B0F1A',
    skinColor: '#EDB07E',
    eyeColor: '#0F172A',
    outfitStyle: 'pirate_vest',
    primaryColor: '#DC2626',
    secondaryColor: '#FACC15',
    headgear: 'straw_hat',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'luffy_scar',
  },
  zoro: {
    eyeShape: 'cool',
    hairStyle: 'moss_crop',
    hairColor: '#22C55E',
    skinColor: '#E4A372',
    eyeColor: '#0F172A',
    outfitStyle: 'sage_robe',
    primaryColor: '#14532D',
    secondaryColor: '#991B1B',
    headgear: 'none',
    backGear: 'katana_3',
    handItem: 'dual_katana',
    hover: false,
    facialMark: 'zoro_scar',
  },
  sanji: {
    eyeShape: 'cool',
    hairStyle: 'sanji_swoop',
    hairColor: '#FACC15',
    skinColor: '#F4C49D',
    eyeColor: '#38BDF8',
    outfitStyle: 'suit_dark',
    primaryColor: '#1E3A8A',
    secondaryColor: '#FACC15',
    headgear: 'none',
    backGear: 'none',
    handItem: 'none',
    hover: false,
    facialMark: 'sanji_brow',
  },
  nami: {
    eyeShape: 'wide',
    hairStyle: 'long_wild',
    hairColor: '#F97316',
    skinColor: '#F6C8A5',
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
    eyeShape: 'wide',
    hairStyle: 'afro',
    hairColor: '#18181B',
    skinColor: '#D59763',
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
    eyeShape: 'wide',
    hairStyle: 'moss_crop',
    hairColor: '#A16207',
    skinColor: '#C98A56',
    eyeColor: '#0F172A',
    outfitStyle: 'pirate_vest',
    primaryColor: '#EC4899',
    secondaryColor: '#38BDF8',
    headgear: 'chopper_hat',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'chopper_nose',
  },
  robin: {
    eyeShape: 'cool',
    hairStyle: 'long_wild',
    hairColor: '#1E1B4B',
    hairSecondaryColor: '#4338CA',
    skinColor: '#F3C29B',
    eyeColor: '#38BDF8',
    outfitStyle: 'pirate_vest',
    primaryColor: '#9333EA',
    secondaryColor: '#2DD4BF',
    headgear: 'sunglasses',
    backGear: 'none',
    handItem: 'none',
    hover: false,
    facialMark: 'none',
  },
  franky: {
    eyeShape: 'fierce',
    hairStyle: 'pompadour',
    hairColor: '#38BDF8',
    skinColor: '#E29E6B',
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
    eyeShape: 'wide',
    hairStyle: 'afro',
    hairColor: '#111827',
    hairSecondaryColor: '#312E81',
    skinColor: '#F1EFE8',
    eyeColor: '#0F172A',
    outfitStyle: 'suit_dark',
    primaryColor: '#7E22CE',
    secondaryColor: '#FACC15',
    headgear: 'crown',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'skull_face',
  },
  jinbe: {
    eyeShape: 'fierce',
    hairStyle: 'topknot',
    hairColor: '#18181B',
    skinColor: '#4E90E6',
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
    eyeShape: 'cool',
    hairStyle: 'spiky_naruto',
    hairColor: '#18181B',
    hairSecondaryColor: '#334155',
    skinColor: '#EBC099',
    eyeColor: '#FACC15',
    outfitStyle: 'shadow_coat',
    primaryColor: '#FACC15',
    secondaryColor: '#0F172A',
    headgear: 'spotted_hat',
    backGear: 'sword',
    handItem: 'katana',
    hover: false,
    facialMark: 'mustache_beard',
  },
  ace: {
    eyeShape: 'cool',
    hairStyle: 'luffy_bangs',
    hairColor: '#18181B',
    skinColor: '#E8AA7A',
    eyeColor: '#0F172A',
    outfitStyle: 'pirate_vest',
    primaryColor: '#FF6B00',
    secondaryColor: '#FACC15',
    headgear: 'pirate_hat',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'freckles',
  },
  shanks: {
    eyeShape: 'cool',
    hairStyle: 'luffy_bangs',
    hairColor: '#DC2626',
    skinColor: '#E3A170',
    eyeColor: '#78350F',
    outfitStyle: 'shadow_coat',
    primaryColor: '#F8FAFC',
    secondaryColor: '#DC2626',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'katana',
    hover: false,
    facialMark: 'shanks_scar',
  },

  // === DEMON SLAYER (12) ===
  tanjiro: {
    eyeShape: 'heroic',
    hairStyle: 'tanjiro_swept',
    hairColor: '#7F1D1D',
    hairSecondaryColor: '#0B0F1A',
    skinColor: '#F2BE94',
    eyeColor: '#EF4444',
    outfitStyle: 'haori_checker',
    primaryColor: '#10B981',
    secondaryColor: '#0B0F1A',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'tanjiro_mark',
  },
  nezuko: {
    eyeShape: 'wide',
    hairStyle: 'long_wild',
    hairColor: '#18181B',
    hairSecondaryColor: '#FF7A00',
    skinColor: '#F4DDD0',
    eyeColor: '#F472B6',
    outfitStyle: 'haori_checker',
    primaryColor: '#EC4899',
    secondaryColor: '#111827',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'bamboo',
  },
  zenitsu: {
    eyeShape: 'wide',
    hairStyle: 'spiky_naruto',
    hairColor: '#FFE033',
    hairSecondaryColor: '#F97316',
    skinColor: '#F3C29B',
    eyeColor: '#F59E0B',
    outfitStyle: 'haori_triangle',
    primaryColor: '#FFE033',
    secondaryColor: '#FF7A00',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  inosuke: {
    eyeShape: 'fierce',
    hairStyle: 'bald',
    hairColor: '#38BDF8',
    skinColor: '#F4C6A4',
    eyeColor: '#22C55E',
    outfitStyle: 'pirate_vest',
    primaryColor: '#0EA5E9',
    secondaryColor: '#D97706',
    headgear: 'boar_mask',
    backGear: 'dual_swords',
    handItem: 'dual_katana',
    hover: false,
    facialMark: 'none',
  },
  giyu: {
    eyeShape: 'cool',
    hairStyle: 'ponytail',
    hairColor: '#18181B',
    skinColor: '#F1D7C4',
    eyeColor: '#00D4FF',
    outfitStyle: 'haori_split',
    primaryColor: '#DC2626',
    secondaryColor: '#16A34A',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  rengoku: {
    eyeShape: 'fierce',
    hairStyle: 'rengoku_flame',
    hairColor: '#FACC15',
    hairSecondaryColor: '#EF4444',
    skinColor: '#F3C29B',
    eyeColor: '#F97316',
    outfitStyle: 'haori_flame',
    primaryColor: '#F8FAFC',
    secondaryColor: '#EF4444',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'katana',
    hover: false,
    facialMark: 'rengoku_brows',
  },
  tengen: {
    eyeShape: 'fierce',
    hairStyle: 'ponytail',
    hairColor: '#F8FAFC',
    skinColor: '#E5A778',
    eyeColor: '#EC4899',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#312E81',
    secondaryColor: '#EC4899',
    headgear: 'headband',
    backGear: 'dual_swords',
    handItem: 'dual_katana',
    hover: false,
    facialMark: 'tengen_tattoo',
    bulky: true,
  },
  muichiro: {
    eyeShape: 'cool',
    hairStyle: 'long_wild',
    hairColor: '#18181B',
    hairSecondaryColor: '#2DD4BF',
    skinColor: '#F2DDD0',
    eyeColor: '#2DD4BF',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#0F766E',
    secondaryColor: '#2DD4BF',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  mitsuri: {
    eyeShape: 'wide',
    hairStyle: 'mitsuri_braids',
    hairColor: '#F472B6',
    hairSecondaryColor: '#4ADE80',
    skinColor: '#F6C9A8',
    eyeColor: '#22C55E',
    outfitStyle: 'haori_flame',
    primaryColor: '#F8FAFC',
    secondaryColor: '#EC4899',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'mitsuri_moles',
  },
  shinobu: {
    eyeShape: 'cool',
    hairStyle: 'ponytail',
    hairColor: '#18181B',
    hairSecondaryColor: '#A855F7',
    skinColor: '#F4DFD3',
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
    eyeShape: 'fierce',
    hairStyle: 'megumi_urchin',
    hairColor: '#F8FAFC',
    skinColor: '#E7AE82',
    eyeColor: '#A855F7',
    outfitStyle: 'haori_flame',
    primaryColor: '#F8FAFC',
    secondaryColor: '#22C55E',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'sanemi_scars',
  },
  gyomei: {
    eyeShape: 'cool',
    hairStyle: 'moss_crop',
    hairColor: '#18181B',
    skinColor: '#D7925E',
    eyeColor: '#F8FAFC',
    outfitStyle: 'sage_robe',
    primaryColor: '#65A30D',
    secondaryColor: '#1E293B',
    headgear: 'none',
    backGear: 'none',
    handItem: 'hammer',
    hover: false,
    facialMark: 'blind_tears',
    bulky: true,
  },

  // === JUJUTSU KAISEN (10) ===
  yuji: {
    eyeShape: 'heroic',
    hairStyle: 'spiky_naruto',
    hairColor: '#FB7185',
    hairSecondaryColor: '#1E293B',
    skinColor: '#F2BF95',
    eyeColor: '#92400E',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#1E3A8A',
    secondaryColor: '#FF2E54',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'hoodie_red',
  },
  megumi: {
    eyeShape: 'cool',
    hairStyle: 'megumi_urchin',
    hairColor: '#0F172A',
    hairSecondaryColor: '#38BDF8',
    skinColor: '#F0D6C4',
    eyeColor: '#10B981',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#1E40AF',
    secondaryColor: '#2DD4BF',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  nobara: {
    eyeShape: 'fierce',
    hairStyle: 'bob_cut',
    hairColor: '#EA580C',
    skinColor: '#F4C5A1',
    eyeColor: '#92400E',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#1D4ED8',
    secondaryColor: '#FF7A00',
    headgear: 'none',
    backGear: 'none',
    handItem: 'hammer',
    hover: false,
    facialMark: 'none',
  },
  gojo: {
    eyeShape: 'cool',
    hairStyle: 'gojo_tall',
    hairColor: '#F8FAFC',
    skinColor: '#F4DFD0',
    eyeColor: '#00D4FF',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#1E1B4B',
    secondaryColor: '#00D4FF',
    headgear: 'blindfold',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: true,
    facialMark: 'none',
  },
  yuta: {
    eyeShape: 'cool',
    hairStyle: 'levi_undercut',
    hairColor: '#111827',
    hairSecondaryColor: '#475569',
    skinColor: '#EFE0D4',
    eyeColor: '#3B82F6',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#F8FAFC',
    secondaryColor: '#38BDF8',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  maki: {
    eyeShape: 'fierce',
    hairStyle: 'ponytail',
    hairColor: '#16A34A',
    skinColor: '#F0BF98',
    eyeColor: '#F59E0B',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#065F46',
    secondaryColor: '#4ADE80',
    headgear: 'glasses',
    backGear: 'none',
    handItem: 'staff',
    hover: false,
    facialMark: 'none',
  },
  nanami: {
    eyeShape: 'cool',
    hairStyle: 'sanji_swoop',
    hairColor: '#FDE047',
    skinColor: '#F2C59F',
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
    eyeShape: 'cool',
    hairStyle: 'bowl_cut',
    hairColor: '#E5E7EB',
    skinColor: '#F3DED2',
    eyeColor: '#A855F7',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#334155',
    secondaryColor: '#E2E8F0',
    headgear: 'none',
    backGear: 'none',
    handItem: 'none',
    hover: false,
    facialMark: 'high_collar',
  },
  todo: {
    eyeShape: 'fierce',
    hairStyle: 'topknot',
    hairColor: '#18181B',
    hairSecondaryColor: '#4C1D95',
    skinColor: '#D48D5A',
    eyeColor: '#0F172A',
    outfitStyle: 'pirate_vest',
    primaryColor: '#7C3AED',
    secondaryColor: '#FACC15',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'scar',
    bulky: true,
  },
  sukuna: {
    eyeShape: 'fierce',
    hairStyle: 'spiky_naruto',
    hairColor: '#F472B6',
    skinColor: '#EFC29E',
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
    eyeShape: 'wide',
    hairStyle: 'deku_curls',
    hairColor: '#14532D',
    hairSecondaryColor: '#0F172A',
    skinColor: '#F3C39B',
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
    eyeShape: 'fierce',
    hairStyle: 'spiky_naruto',
    hairColor: '#FDE047',
    skinColor: '#F4C59E',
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
    eyeShape: 'cool',
    hairStyle: 'split_half',
    hairColor: '#F8FAFC',
    hairSecondaryColor: '#DC2626',
    skinColor: '#F4DFD2',
    eyeColor: '#38BDF8',
    outfitStyle: 'hero_suit',
    primaryColor: '#1E3A8A',
    secondaryColor: '#CBD5E1',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'heterochromia',
  },
  allmight: {
    eyeShape: 'fierce',
    hairStyle: 'vegeta_flame',
    hairColor: '#FACC15',
    skinColor: '#E7A573',
    eyeColor: '#38BDF8',
    outfitStyle: 'hero_suit',
    primaryColor: '#1D4ED8',
    secondaryColor: '#DC2626',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'allmight_eyes',
    bulky: true,
  },
  uraraka: {
    eyeShape: 'wide',
    hairStyle: 'bob_cut',
    hairColor: '#92400E',
    skinColor: '#F6C9A7',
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
    eyeShape: 'cool',
    hairStyle: 'trunks_parted',
    hairColor: '#1E3A8A',
    skinColor: '#F2BF96',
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
    eyeShape: 'fierce',
    hairStyle: 'megumi_urchin',
    hairColor: '#DC2626',
    skinColor: '#E6A777',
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
    eyeShape: 'fierce',
    hairStyle: 'rengoku_flame',
    hairColor: '#DC2626',
    hairSecondaryColor: '#F97316',
    skinColor: '#DF9B68',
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
    eyeShape: 'cool',
    hairStyle: 'spiky_naruto',
    hairColor: '#FDE047',
    skinColor: '#EEBA8F',
    eyeColor: '#FACC15',
    outfitStyle: 'survey_corps',
    primaryColor: '#92400E',
    secondaryColor: '#111827',
    headgear: 'goggles',
    backGear: 'wings_crimson',
    handItem: 'katana',
    hover: true,
    facialMark: 'hawks_mark',
  },

  // === ATTACK ON TITAN (8) ===
  eren: {
    eyeShape: 'fierce',
    hairStyle: 'levi_undercut',
    hairColor: '#451A03',
    skinColor: '#F1BD94',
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
    eyeShape: 'cool',
    hairStyle: 'bob_cut',
    hairColor: '#111827',
    skinColor: '#F2DCD0',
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
    eyeShape: 'wide',
    hairStyle: 'bowl_cut',
    hairColor: '#FACC15',
    skinColor: '#F5C7A4',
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
    eyeShape: 'cool',
    hairStyle: 'levi_undercut',
    hairColor: '#0F172A',
    skinColor: '#EFE0D4',
    eyeColor: '#475569',
    outfitStyle: 'survey_corps',
    primaryColor: '#15803D',
    secondaryColor: '#F8FAFC',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'dual_katana',
    hover: false,
    facialMark: 'levi_eyes',
  },
  erwin: {
    eyeShape: 'heroic',
    hairStyle: 'sanji_swoop',
    hairColor: '#FDE047',
    skinColor: '#EFBA90',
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
    eyeShape: 'fierce',
    hairStyle: 'vegeta_flame',
    hairColor: '#FDE047',
    skinColor: '#E6AD80',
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
    eyeShape: 'cool',
    hairStyle: 'topknot',
    hairColor: '#FDE047',
    skinColor: '#F3DBD0',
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
    eyeShape: 'wide',
    hairStyle: 'long_wild',
    hairColor: '#FDE047',
    skinColor: '#F6DFD2',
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
    eyeShape: 'fierce',
    hairStyle: 'ichigo_spiky',
    hairColor: '#FF6B00',
    skinColor: '#F1BE94',
    eyeColor: '#78350F',
    outfitStyle: 'shihakusho',
    primaryColor: '#090D16',
    secondaryColor: '#DC2626',
    headgear: 'none',
    backGear: 'sword',
    handItem: 'great_sword',
    hover: false,
    facialMark: 'none',
  },
  rukia: {
    eyeShape: 'cool',
    hairStyle: 'bob_cut',
    hairColor: '#18181B',
    hairSecondaryColor: '#38BDF8',
    skinColor: '#F1DDD2',
    eyeColor: '#7E22CE',
    outfitStyle: 'shihakusho',
    primaryColor: '#1E293B',
    secondaryColor: '#38BDF8',
    headgear: 'none',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  renji: {
    eyeShape: 'fierce',
    hairStyle: 'ponytail',
    hairColor: '#DC2626',
    skinColor: '#E5A87A',
    eyeColor: '#78350F',
    outfitStyle: 'shihakusho',
    primaryColor: '#1E293B',
    secondaryColor: '#EF4444',
    headgear: 'goggles',
    backGear: 'none',
    handItem: 'katana',
    hover: false,
    facialMark: 'sukuna',
  },
  byakuya: {
    eyeShape: 'cool',
    hairStyle: 'long_wild',
    hairColor: '#18181B',
    skinColor: '#F0D6C6',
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
    eyeShape: 'cool',
    hairStyle: 'killua_fluffy',
    hairColor: '#F8FAFC',
    hairSecondaryColor: '#BAE6FD',
    skinColor: '#F3E0D4',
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
    eyeShape: 'fierce',
    hairStyle: 'madara_mane',
    hairColor: '#18181B',
    skinColor: '#DC9662',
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
    eyeShape: 'cool',
    hairStyle: 'trunks_parted',
    hairColor: '#1E293B',
    skinColor: '#F2DBCB',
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
    eyeShape: 'cool',
    hairStyle: 'kakashi_slant',
    hairColor: '#78350F',
    skinColor: '#F0D6C3',
    eyeColor: '#78350F',
    outfitStyle: 'captain_haori',
    primaryColor: '#F8FAFC',
    secondaryColor: '#A855F7',
    headgear: 'glasses',
    backGear: 'none',
    handItem: 'katana',
    hover: true,
    facialMark: 'none',
  },

  // === HUNTER X HUNTER (6) ===
  gon: {
    eyeShape: 'wide',
    hairStyle: 'tall_gon',
    hairColor: '#14532D',
    skinColor: '#EEB98C',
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
    eyeShape: 'cool',
    hairStyle: 'killua_fluffy',
    hairColor: '#F8FAFC',
    hairSecondaryColor: '#BAE6FD',
    skinColor: '#F5E1D4',
    eyeColor: '#00D4FF',
    outfitStyle: 'hero_suit',
    primaryColor: '#4F46E5',
    secondaryColor: '#F8FAFC',
    headgear: 'none',
    backGear: 'none',
    handItem: 'gauntlets',
    hover: false,
    facialMark: 'none',
  },
  kurapika: {
    eyeShape: 'cool',
    hairStyle: 'bob_cut',
    hairColor: '#FACC15',
    skinColor: '#F5DFD1',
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
    eyeShape: 'heroic',
    hairStyle: 'pompadour',
    hairColor: '#18181B',
    hairSecondaryColor: '#334155',
    skinColor: '#EBB588',
    eyeColor: '#0F172A',
    outfitStyle: 'suit_dark',
    primaryColor: '#2563EB',
    secondaryColor: '#F8FAFC',
    headgear: 'sunglasses',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'none',
  },
  hisoka: {
    eyeShape: 'demon',
    hairStyle: 'hisoka_slick',
    hairColor: '#EC4899',
    skinColor: '#ECE5E2',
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
    eyeShape: 'cool',
    hairStyle: 'topknot',
    hairColor: '#F8FAFC',
    skinColor: '#DEA072',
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
    eyeShape: 'cool',
    hairStyle: 'jinwoo_monarch',
    hairColor: '#090D16',
    hairSecondaryColor: '#818CF8',
    skinColor: '#EFE0D5',
    eyeColor: '#38BDF8',
    outfitStyle: 'shadow_coat',
    primaryColor: '#4338CA',
    secondaryColor: '#A855F7',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'dual_katana',
    hover: true,
    facialMark: 'none',
  },
  saitama: {
    eyeShape: 'deadpan',
    hairStyle: 'bald',
    hairColor: '#F2C198',
    skinColor: '#F2C198',
    eyeColor: '#0F172A',
    outfitStyle: 'hero_suit',
    primaryColor: '#FACC15',
    secondaryColor: '#DC2626',
    headgear: 'none',
    backGear: 'cape',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'saitama_deadpan',
  },
  genos: {
    eyeShape: 'cool',
    hairStyle: 'spiky_naruto',
    hairColor: '#FDE047',
    skinColor: '#F1DCD0',
    eyeColor: '#FACC15',
    outfitStyle: 'pirate_vest',
    primaryColor: '#334155',
    secondaryColor: '#FF6B00',
    headgear: 'none',
    backGear: 'none',
    handItem: 'gauntlets',
    hover: false,
    facialMark: 'cyborg_eyes',
  },
  garou: {
    eyeShape: 'fierce',
    hairStyle: 'garou_horns',
    hairColor: '#E2E8F0',
    skinColor: '#EED2BF',
    eyeColor: '#EF4444',
    outfitStyle: 'jujutsu_uniform',
    primaryColor: '#334155',
    secondaryColor: '#EF4444',
    headgear: 'none',
    backGear: 'none',
    handItem: 'aura_fist',
    hover: false,
    facialMark: 'eye_scar',
  },
  denji: {
    eyeShape: 'fierce',
    hairStyle: 'spiky_naruto',
    hairColor: '#FACC15',
    skinColor: '#F2C096',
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
    eyeShape: 'cool',
    hairStyle: 'topknot',
    hairColor: '#0F172A',
    hairSecondaryColor: '#38BDF8',
    skinColor: '#F0D8C8',
    eyeColor: '#38BDF8',
    outfitStyle: 'suit_dark',
    primaryColor: '#1E40AF',
    secondaryColor: '#F8FAFC',
    headgear: 'none',
    backGear: 'sword',
    handItem: 'katana',
    hover: false,
    facialMark: 'none',
  },
  power: {
    eyeShape: 'demon',
    hairStyle: 'long_wild',
    hairColor: '#FCA5A5',
    skinColor: '#F3DDD2',
    eyeColor: '#FACC15',
    outfitStyle: 'naruto_track',
    primaryColor: '#2563EB',
    secondaryColor: '#EF4444',
    headgear: 'horns',
    backGear: 'none',
    handItem: 'hammer',
    hover: false,
    facialMark: 'power_eyes',
  },
  asta: {
    eyeShape: 'heroic',
    hairStyle: 'spiky_naruto',
    hairColor: '#CBD5E1',
    skinColor: '#F1BD91',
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
    eyeShape: 'cool',
    hairStyle: 'levi_undercut',
    hairColor: '#18181B',
    skinColor: '#F1DDD0',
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
    eyeShape: 'heroic',
    hairStyle: 'ponytail',
    hairColor: '#FACC15',
    skinColor: '#F4C49C',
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
    eyeShape: 'fierce',
    hairStyle: 'pompadour',
    hairColor: '#18181B',
    skinColor: '#EEB88C',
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
    eyeShape: 'heroic',
    hairStyle: 'spiky_saiyan',
    hairColor: '#78350F',
    skinColor: '#F2BF94',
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
    eyeShape: 'cool',
    hairStyle: 'levi_undercut',
    hairColor: '#18181B',
    hairSecondaryColor: '#334155',
    skinColor: '#E9AF82',
    eyeColor: '#22C55E',
    outfitStyle: 'shadow_coat',
    primaryColor: '#312E81',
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
  const stageObj = char?.stages.find((s) => normalizeStage(s.phase) === st);
  const stageIdx = stageObj && char ? Math.max(0, char.stages.indexOf(stageObj)) : 0;
  const isFinalStage = Boolean(char && stageIdx > 0 && stageIdx >= char.stages.length - 1);
  const stageAura = auraOverride || char?.auraColor || '#38BDF8';
  const aura = stageAura;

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
  const resolvedBodyBuild: ChibiBodyBuild =
    baseSpec.bulky ||
    charId === 'broly' ||
    charId === 'allmight' ||
    charId === 'gyomei' ||
    charId === 'jinbe' ||
    charId === 'franky' ||
    charId === 'reiner' ||
    charId === 'kenpachi' ||
    charId === 'todo' ||
    charId === 'endeavor' ||
    charId === 'jotaro'
      ? 'muscular'
      : SLENDER_BUILD_IDS.has(charId)
      ? 'slender'
      : COMPACT_BUILD_IDS.has(charId)
      ? 'compact'
      : HEROIC_TALL_BUILD_IDS.has(charId)
      ? 'heroic_tall'
      : 'standard';

  const resolvedHeadShape: ChibiHeadShape =
    resolvedBodyBuild === 'muscular'
      ? 'square_jaw'
      : resolvedBodyBuild === 'slender'
      ? 'slender_oval'
      : SHARP_HEAD_IDS.has(charId)
      ? 'sharp_v'
      : 'balanced';

  const spec: ChibiVisualProfile = {
    charId,
    archetype: baseSpec.archetype || archetype,
    eyeShape:
      baseSpec.eyeShape ||
      (archetype === 'swordsman' || archetype === 'mystic'
        ? 'cool'
        : archetype === 'demon'
        ? 'demon'
        : archetype === 'martial' || archetype === 'titan'
        ? 'fierce'
        : 'heroic'),
    headShape: resolvedHeadShape,
    bodyBuild: resolvedBodyBuild,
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

  let matchedSpecificStage = false;

  // Phase evolution transformations across iconic characters
  if (charId === 'goku') {
    if (st.includes('ultra instinto dominado')) {
      spec.hairStyle = 'ssj2_spiky';
      spec.headShape = 'balanced';
      spec.hairColor = '#F8FAFC';
      spec.hairSecondaryColor = '#CBD5E1';
      spec.eyeColor = '#CBD5E1';
      spec.eyeShape = 'cool';
      spec.outfitStyle = 'pirate_vest';
      spec.primaryColor = '#1E3A8A';
      spec.secondaryColor = '#E0F2FE';
      spec.trimColor = '#E0F2FE';
      spec.auraColor = '#E0F2FE';
      spec.handItem = 'aura_fist';
      spec.hasElectricSparks = true;
      spec.combatExpression = 'calm';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('ultra instinto')) {
      spec.hairStyle = 'spiky_saiyan';
      spec.headShape = 'balanced';
      spec.hairColor = '#0E131D';
      spec.hairSecondaryColor = '#93C5FD';
      spec.eyeColor = '#CBD5E1';
      spec.eyeShape = 'cool';
      spec.trimColor = '#60A5FA';
      spec.auraColor = '#60A5FA';
      spec.handItem = 'aura_fist';
      spec.combatExpression = 'calm';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('blue')) {
      spec.hairStyle = 'ssj2_spiky';
      spec.headShape = 'balanced';
      spec.hairColor = '#00D4FF';
      spec.hairSecondaryColor = '#38BDF8';
      spec.eyeColor = '#38BDF8';
      spec.eyeShape = 'fierce';
      spec.trimColor = '#00D4FF';
      spec.auraColor = '#00D4FF';
      spec.handItem = 'aura_fist';
      spec.combatExpression = 'fierce';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('dios')) {
      spec.hairStyle = 'spiky_saiyan';
      spec.headShape = 'balanced';
      spec.hairColor = '#FF2E54';
      spec.hairSecondaryColor = '#FB7185';
      spec.eyeColor = '#FF2E54';
      spec.eyeShape = 'heroic';
      spec.bodyBuild = 'slender';
      spec.trimColor = '#FF2E54';
      spec.auraColor = '#FF2E54';
      spec.handItem = 'aura_fist';
      spec.combatExpression = 'calm';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('super saiyajin')) {
      spec.headShape = 'balanced';
      spec.hairColor = '#FACC15';
      spec.hairSecondaryColor = '#F59E0B';
      spec.eyeColor = '#14B8A6';
      spec.eyeShape = 'fierce';
      spec.trimColor = '#FFE033';
      spec.auraColor = '#FFE033';
      spec.handItem = 'aura_fist';
      spec.combatExpression = 'fierce';
      if (st.includes('3')) {
        spec.hairStyle = 'madara_mane';
        spec.facialMark = 'no_brow_ssj3';
        spec.hasElectricSparks = true;
        spec.hover = true;
      } else if (st.includes('2')) {
        spec.hairStyle = 'ssj2_spiky';
        spec.hairColor = '#FDE047';
        spec.hairSecondaryColor = '#FACC15';
        spec.trimColor = '#38BDF8';
        spec.hasElectricSparks = true;
        spec.hover = true;
      } else {
        spec.hairStyle = 'spiky_ssj';
      }
      matchedSpecificStage = true;
    } else if (st.includes('kaioken')) {
      spec.headShape = 'balanced';
      spec.eyeShape = 'fierce';
      spec.hairColor = '#0A0D14';
      spec.hairSecondaryColor = '#DC2626';
      spec.trimColor = '#FF3B30';
      spec.auraColor = '#FF3B30';
      spec.handItem = 'aura_fist';
      spec.combatExpression = 'fierce';
      matchedSpecificStage = true;
    } else {
      spec.auraColor = '#F59E0B';
      spec.trimColor = '#F59E0B';
      spec.combatExpression = 'cheerful';
      matchedSpecificStage = true;
    }
  } else if (charId === 'vegeta') {
    if (st.includes('ultra ego')) {
      spec.hairColor = '#A855F7';
      spec.hairSecondaryColor = '#E879F9';
      spec.eyeColor = '#E879F9';
      spec.eyeShape = 'fierce';
      spec.outfitStyle = 'green_spandex';
      spec.primaryColor = '#312E81';
      spec.secondaryColor = '#C04CFF';
      spec.trimColor = '#C04CFF';
      spec.auraColor = '#C04CFF';
      spec.facialMark = 'no_brow_ssj3';
      spec.hasElectricSparks = true;
      spec.combatExpression = 'menacing';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('evolution')) {
      spec.hairColor = '#2563EB';
      spec.hairSecondaryColor = '#60A5FA';
      spec.eyeColor = '#60A5FA';
      spec.eyeShape = 'fierce';
      spec.trimColor = '#3B82F6';
      spec.auraColor = '#3B82F6';
      spec.facialMark = 'widow_peak';
      spec.hasElectricSparks = true;
      spec.combatExpression = 'fierce';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('blue')) {
      spec.hairColor = '#00D4FF';
      spec.hairSecondaryColor = '#7DD3FC';
      spec.eyeColor = '#38BDF8';
      spec.eyeShape = 'fierce';
      spec.trimColor = '#00D4FF';
      spec.auraColor = '#00D4FF';
      spec.facialMark = 'widow_peak';
      spec.combatExpression = 'fierce';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('majin')) {
      spec.hairColor = '#FFE642';
      spec.hairSecondaryColor = '#FFF59D';
      spec.eyeColor = '#10B981';
      spec.eyeShape = 'fierce';
      spec.outfitStyle = 'green_spandex';
      spec.primaryColor = '#1E3A8A';
      spec.secondaryColor = '#FACC15';
      spec.trimColor = '#38BDF8';
      spec.auraColor = '#FFE033';
      spec.facialMark = 'majin_m';
      spec.hasElectricSparks = true;
      spec.combatExpression = 'menacing';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('super') || st.includes('ssj')) {
      spec.hairColor = st.includes('2') || st.includes('furioso') ? '#FFE642' : '#FFE033';
      spec.hairSecondaryColor = st.includes('2') || st.includes('furioso') ? '#FFF59D' : '#FACC15';
      spec.eyeColor = '#10B981';
      spec.eyeShape = 'fierce';
      spec.trimColor = st.includes('2') || st.includes('furioso') ? '#38BDF8' : '#FFE033';
      spec.auraColor = '#FFE033';
      spec.facialMark = 'widow_peak';
      if (st.includes('2') || st.includes('furioso')) {
        spec.hasElectricSparks = true;
        spec.hover = true;
      }
      spec.combatExpression = 'fierce';
      matchedSpecificStage = true;
    }
  } else if (charId === 'gohan') {
    if (st.includes('beast')) {
      spec.hairStyle = 'gohan_beast_hair';
      spec.hairColor = '#F1F5F9';
      spec.hairSecondaryColor = '#E879F9';
      spec.eyeColor = '#FF2E54';
      spec.eyeShape = 'fierce';
      spec.trimColor = '#D946EF';
      spec.auraColor = '#D946EF';
      spec.hasElectricSparks = true;
      spec.combatExpression = 'fierce';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('saiyaman')) {
      spec.outfitStyle = 'hero_suit';
      spec.primaryColor = '#16A34A';
      spec.secondaryColor = '#F8FAFC';
      spec.headgear = 'sunglasses';
      spec.backGear = 'cape';
      matchedSpecificStage = true;
    } else if (st.includes('definitivo') || st.includes('mistico')) {
      spec.hairStyle = 'gohan_beast_hair';
      spec.outfitStyle = 'gi_orange';
      spec.primaryColor = '#FF6B00';
      spec.secondaryColor = '#1D4ED8';
      spec.eyeShape = 'fierce';
      spec.trimColor = '#F8FAFC';
      spec.combatExpression = 'fierce';
      matchedSpecificStage = true;
    } else if (st.includes('ssj')) {
      spec.headShape = 'balanced';
      spec.hairStyle = st.includes('2') ? 'ssj2_spiky' : 'spiky_ssj';
      spec.hairColor = st.includes('2') ? '#FDE047' : '#FACC15';
      spec.hairSecondaryColor = st.includes('2') ? '#FACC15' : '#F59E0B';
      spec.eyeColor = '#14B8A6';
      spec.trimColor = st.includes('2') ? '#38BDF8' : '#FFE033';
      spec.auraColor = '#FFE033';
      if (st.includes('2')) {
        spec.eyeShape = 'fierce';
        spec.hasElectricSparks = true;
        spec.combatExpression = 'fierce';
        spec.hover = true;
      }
      matchedSpecificStage = true;
    }
  } else if (charId === 'piccolo' && stageIdx > 0) {
    if (st.includes('orange')) {
      spec.skinColor = '#FF8A2B';
      spec.hairColor = '#FF8A2B';
      spec.trimColor = '#FF7A00';
      spec.auraColor = '#FF7A00';
      spec.bulky = true;
      spec.combatExpression = 'fierce';
      matchedSpecificStage = true;
    } else if (st.includes('despertar')) {
      spec.skinColor = '#A3E635';
      spec.trimColor = '#FACC15';
      spec.auraColor = '#FACC15';
      matchedSpecificStage = true;
    }
  } else if (charId === 'trunks' && (st.includes('saiyajin') || st.includes('rage') || st.includes('ssj'))) {
    const isTrunks2 = st.includes('2') || st.includes('rage') || st.includes('ultra');
    spec.headShape = 'balanced';
    spec.hairStyle = isTrunks2 ? 'ssj2_spiky' : 'spiky_ssj';
    spec.hairColor = '#FDE047';
    spec.hairSecondaryColor = st.includes('rage') ? '#38BDF8' : '#FACC15';
    spec.eyeColor = '#14B8A6';
    spec.eyeShape = 'fierce';
    spec.trimColor = isTrunks2 ? '#38BDF8' : '#FFE033';
    spec.auraColor = st.includes('rage') ? '#38BDF8' : '#FFE033';
    spec.hasElectricSparks = st.includes('2') || st.includes('rage');
    spec.combatExpression = 'fierce';
    if (st.includes('rage') || st.includes('2')) {
      spec.hover = true;
    }
    matchedSpecificStage = true;
  } else if (charId === 'freezer') {
    if (st.includes('black')) {
      spec.skinColor = '#334155';
      spec.hairColor = '#0F172A';
      spec.primaryColor = '#312E81';
      spec.secondaryColor = '#C04CFF';
      spec.trimColor = '#C04CFF';
      spec.auraColor = '#C04CFF';
      matchedSpecificStage = true;
    } else if (st.includes('golden')) {
      spec.skinColor = '#FFE033';
      spec.hairColor = '#F59E0B';
      spec.primaryColor = '#FACC15';
      spec.trimColor = '#FFE033';
      spec.auraColor = '#FFE033';
      matchedSpecificStage = true;
    }
  } else if (charId === 'cell' && (st.includes('perfecto') || st.includes('super'))) {
    spec.primaryColor = '#22C55E';
    spec.secondaryColor = '#4338CA';
    spec.trimColor = st.includes('super') ? '#FACC15' : '#4ADE80';
    spec.auraColor = st.includes('super') ? '#FACC15' : '#22C55E';
    matchedSpecificStage = true;
  } else if (charId === 'buu' && (st.includes('super') || st.includes('kid') || st.includes('fit'))) {
    spec.backGear = st.includes('absorbido') ? 'cape' : 'none';
    if (st.includes('absorbido')) {
      spec.outfitStyle = 'gi_orange';
      spec.primaryColor = '#FF6B00';
      spec.secondaryColor = '#1D4ED8';
    }
    if (st.includes('kid')) {
      spec.bulky = false;
      spec.eyeShape = 'demon';
      spec.eyeColor = '#EF4444';
      spec.trimColor = '#F43F5E';
      spec.auraColor = '#F43F5E';
    }
    if (st.includes('fit')) {
      spec.bulky = false;
      spec.eyeShape = 'fierce';
      spec.eyeColor = '#EF4444';
      spec.primaryColor = '#DC2626';
      spec.secondaryColor = '#FACC15';
      spec.trimColor = '#FF4D88';
      spec.auraColor = '#FF4D88';
      spec.hover = true;
    }
    matchedSpecificStage = true;
  } else if (charId === 'broly' && stageIdx > 0) {
    if (st.includes('super saiyajin') || st.includes('legendario')) {
      spec.hairStyle = 'broly_wild';
      spec.hairColor = '#4ADE80';
      spec.hairSecondaryColor = '#BBF7D0';
      spec.eyeColor = '#FFFFFF';
      spec.secondaryColor = '#FACC15';
      spec.trimColor = '#22C55E';
      spec.auraColor = '#22C55E';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('ikari')) {
      spec.eyeColor = '#FACC15';
      spec.trimColor = '#4ADE80';
      spec.auraColor = '#4ADE80';
      matchedSpecificStage = true;
    }
  } else if (charId === 'naruto') {
    if (st.includes('seis') || st.includes('baryon')) {
      spec.outfitStyle = 'sage_robe';
      spec.primaryColor = st.includes('baryon') ? '#FF3B30' : '#FFE033';
      spec.secondaryColor = '#111827';
      spec.backGear = 'orbs_truth';
      spec.trimColor = '#FF7A00';
      spec.auraColor = st.includes('baryon') ? '#FF3B30' : '#FFE033';
      spec.facialMark = 'kurama_whiskers';
      spec.eyeShape = 'demon';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('sabio')) {
      spec.outfitStyle = 'sage_robe';
      spec.primaryColor = '#EF4444';
      spec.secondaryColor = '#111827';
      spec.backGear = 'scroll';
      spec.facialMark = 'sage_eyes';
      spec.auraColor = '#FF7A00';
      matchedSpecificStage = true;
    } else if (st.includes('kurama') || st.includes('chakra') || st.includes('kyubi')) {
      spec.primaryColor = '#FF9E00';
      spec.trimColor = '#FFE033';
      spec.facialMark = 'kurama_whiskers';
      spec.auraColor = '#FF9E00';
      matchedSpecificStage = true;
    } else if (st.includes('cola')) {
      spec.skinColor = st.includes('4') ? '#B91C1C' : spec.skinColor;
      spec.eyeColor = '#EF4444';
      spec.facialMark = 'kurama_whiskers';
      spec.eyeShape = 'demon';
      spec.trimColor = '#EF4444';
      spec.auraColor = '#EF4444';
      matchedSpecificStage = true;
    }
  } else if (charId === 'sasuke' && stageIdx > 0) {
    if (st.includes('maldicion') || st.includes('sello')) {
      spec.skinColor = '#94A3B8';
      spec.backGear = 'wings_devil';
      spec.eyeColor = '#FFE033';
      spec.trimColor = '#A855F7';
      spec.auraColor = '#A855F7';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('rinnegan') || st.includes('susanoo') || st.includes('mangekyo')) {
      spec.eyeColor = st.includes('rinnegan') ? '#C084FC' : '#EF4444';
      spec.outfitStyle = 'shadow_coat';
      spec.primaryColor = '#4338CA';
      spec.secondaryColor = '#C04CFF';
      spec.trimColor = '#C04CFF';
      spec.auraColor = '#C04CFF';
      spec.facialMark = st.includes('rinnegan') ? 'sasuke_rinnegan' : 'sharingan';
      spec.hover = true;
      matchedSpecificStage = true;
    }
  } else if (charId === 'sakura' && (st.includes('byakugo') || st.includes('sanin'))) {
    spec.facialMark = 'byakugo_diamond';
    spec.secondaryColor = '#F472B6';
    spec.trimColor = '#EC4899';
    spec.auraColor = '#EC4899';
    matchedSpecificStage = true;
  } else if (charId === 'kakashi' && stageIdx > 0) {
    if (st.includes('hokage')) {
      spec.outfitStyle = 'sage_robe';
      spec.primaryColor = '#F8FAFC';
      spec.secondaryColor = '#EF4444';
      spec.backGear = 'cape';
      matchedSpecificStage = true;
    } else if (st.includes('susanoo')) {
      spec.backGear = 'wings_devil';
      spec.trimColor = '#38BDF8';
      spec.auraColor = '#38BDF8';
      spec.hover = true;
      matchedSpecificStage = true;
    }
  } else if ((charId === 'guy' || charId === 'rocklee') && stageIdx > 0) {
    if (st.includes('8') || st.includes('nocturno') || st.includes('loto')) {
      spec.skinColor = '#DC2626';
      spec.hairColor = '#EF4444';
      spec.eyeColor = '#FACC15';
      spec.trimColor = '#FF2E54';
      spec.auraColor = '#FF2E54';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('7') || st.includes('6') || st.includes('puerta')) {
      spec.trimColor = st.includes('7') ? '#00D4FF' : '#4ADE80';
      spec.auraColor = spec.trimColor;
      spec.hover = true;
      matchedSpecificStage = true;
    }
  } else if (charId === 'gaara' && (st.includes('kazekage') || st.includes('dorada'))) {
    spec.outfitStyle = 'sage_robe';
    spec.primaryColor = '#DC2626';
    spec.secondaryColor = '#FACC15';
    spec.trimColor = '#FACC15';
    spec.auraColor = '#FACC15';
    matchedSpecificStage = true;
  } else if (charId === 'minato' && (st.includes('kurama') || st.includes('hokage'))) {
    if (st.includes('kurama')) {
      spec.primaryColor = '#FFE033';
      spec.secondaryColor = '#F97316';
      spec.trimColor = '#FFE033';
      spec.auraColor = '#FFE033';
      spec.hover = true;
      matchedSpecificStage = true;
    }
  } else if (charId === 'itachi' && (st.includes('susanoo') || st.includes('edo'))) {
    spec.trimColor = '#F97316';
    spec.auraColor = st.includes('edo') ? '#C084FC' : '#F97316';
    spec.secondaryColor = st.includes('edo') ? '#C084FC' : '#F97316';
    spec.backGear = 'cape';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'obito' && (st.includes('rinnegan') || st.includes('juubito'))) {
    if (st.includes('juubito')) {
      spec.hairColor = '#F1F5F9';
      spec.skinColor = '#E2E8F0';
      spec.headgear = 'horns';
      spec.backGear = 'orbs_truth';
      spec.facialMark = 'rinnegan';
      spec.auraColor = '#C084FC';
    } else {
      spec.headgear = 'none';
      spec.facialMark = 'sasuke_rinnegan';
      spec.auraColor = '#A855F7';
    }
    matchedSpecificStage = true;
  } else if (charId === 'madara' && (st.includes('diez colas') || st.includes('jinchuriki') || st.includes('rinnegan'))) {
    if (st.includes('diez colas') || st.includes('jinchuriki')) {
      spec.hairColor = '#F1F5F9';
      spec.skinColor = '#E2E8F0';
      spec.outfitStyle = 'sage_robe';
      spec.primaryColor = '#F8FAFC';
      spec.secondaryColor = '#4338CA';
      spec.backGear = 'orbs_truth';
      spec.headgear = 'horns';
    }
    spec.facialMark = 'rinnegan';
    spec.auraColor = '#C084FC';
    spec.trimColor = '#C084FC';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'luffy' && stageIdx > 0) {
    if (st.includes('fifth') || st.includes('nika')) {
      spec.hairStyle = 'cloud_nika';
      spec.hairColor = '#FFFFFF';
      spec.primaryColor = '#FFFFFF';
      spec.secondaryColor = '#C084FC';
      spec.eyeColor = '#F43F5E';
      spec.headgear = 'none';
      spec.backGear = 'nika_cloud';
      spec.trimColor = '#F8FAFC';
      spec.auraColor = '#E9D5FF';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('gear fourth')) {
      spec.trimColor = '#FF2E54';
      spec.auraColor = '#FF2E54';
      spec.secondaryColor = '#7C3AED';
      spec.bulky = true;
      spec.eyeShape = 'fierce';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('second') || st.includes('haki')) {
      spec.skinColor = '#FCA5A5';
      spec.trimColor = st.includes('haki') ? '#FACC15' : '#FB7185';
      spec.auraColor = spec.trimColor;
      matchedSpecificStage = true;
    }
  } else if (charId === 'zoro' && (st.includes('rey') || st.includes('asura') || st.includes('enma'))) {
    spec.headgear = 'bandana';
    spec.trimColor = st.includes('asura') ? '#A855F7' : '#22C55E';
    spec.auraColor = spec.trimColor;
    spec.hover = st.includes('rey');
    matchedSpecificStage = true;
  } else if (charId === 'sanji' && stageIdx > 0) {
    if (st.includes('ifrit')) {
      spec.secondaryColor = '#00D4FF';
      spec.trimColor = '#00D4FF';
      spec.auraColor = '#00D4FF';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('raid')) {
      spec.primaryColor = '#1E1B4B';
      spec.secondaryColor = '#FACC15';
      spec.headgear = 'sunglasses';
      spec.backGear = 'cape';
      matchedSpecificStage = true;
    } else if (st.includes('diable')) {
      spec.trimColor = '#FF6B00';
      spec.auraColor = '#FF6B00';
      matchedSpecificStage = true;
    }
  } else if (charId === 'usopp' && st.includes('sogeking')) {
    spec.backGear = 'cape';
    spec.secondaryColor = '#DC2626';
    spec.trimColor = '#F97316';
    spec.auraColor = '#F97316';
    matchedSpecificStage = true;
  } else if (charId === 'usopp' && (st.includes('god') || st.includes('haki') || st.includes('pop'))) {
    spec.backGear = 'cape';
    spec.primaryColor = '#16A34A';
    spec.secondaryColor = '#FACC15';
    spec.eyeColor = '#FACC15';
    spec.trimColor = '#FACC15';
    spec.auraColor = '#FACC15';
    matchedSpecificStage = true;
  } else if (charId === 'robin' && (st.includes('demonio') || st.includes('gigantesco') || st.includes('mil'))) {
    if (st.includes('demonio')) {
      spec.skinColor = '#BE123C';
      spec.headgear = 'horns';
      spec.backGear = 'wings_devil';
      spec.eyeShape = 'demon';
      spec.eyeColor = '#FEF08A';
      spec.primaryColor = '#881337';
      spec.secondaryColor = '#F43F5E';
      spec.trimColor = '#F43F5E';
      spec.auraColor = '#F43F5E';
      spec.hover = true;
    } else {
      spec.primaryColor = '#7E22CE';
      spec.secondaryColor = '#F472B6';
      spec.trimColor = '#C084FC';
      spec.auraColor = '#C084FC';
    }
    matchedSpecificStage = true;
  } else if (charId === 'chopper' && st.includes('monster')) {
    spec.bulky = true;
    spec.eyeShape = 'fierce';
    spec.eyeColor = '#EF4444';
    spec.trimColor = '#EF4444';
    spec.auraColor = '#EF4444';
    matchedSpecificStage = true;
  } else if (charId === 'franky' && st.includes('shogun')) {
    spec.outfitStyle = 'saint_cloth';
    spec.primaryColor = '#DC2626';
    spec.secondaryColor = '#FACC15';
    spec.backGear = 'cape';
    spec.bulky = true;
    matchedSpecificStage = true;
  } else if (charId === 'brook' && (st.includes('soul king') || st.includes('helada'))) {
    spec.backGear = 'cape';
    spec.trimColor = '#38BDF8';
    spec.auraColor = '#38BDF8';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'law' && (st.includes('k-room') || st.includes('gamma') || st.includes('room'))) {
    spec.trimColor = '#38BDF8';
    spec.auraColor = '#38BDF8';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'ace' && (st.includes('entei') || st.includes('comandante'))) {
    spec.hairSecondaryColor = '#FF6B00';
    spec.trimColor = '#FF6B00';
    spec.auraColor = '#FF6B00';
    spec.backGear = 'cape';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'shanks' && (st.includes('yonko') || st.includes('haki'))) {
    spec.trimColor = '#FF2E54';
    spec.auraColor = '#FF2E54';
    spec.secondaryColor = '#FACC15';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'nezuko' && (st.includes('adulta') || st.includes('sol') || st.includes('explosiva'))) {
    spec.headgear = st.includes('adulta') || st.includes('sol') ? 'horns' : 'none';
    spec.eyeColor = '#EC4899';
    spec.eyeShape = 'demon';
    spec.trimColor = '#EC4899';
    spec.auraColor = '#EC4899';
    matchedSpecificStage = true;
  } else if (charId === 'eren' && st.includes('titan')) {
    spec.hairStyle = 'long_wild';
    spec.hairColor = '#0F172A';
    spec.eyeColor = '#22C55E';
    spec.eyeShape = 'demon';
    spec.facialMark = 'tear_lines';
    spec.trimColor = '#22C55E';
    spec.auraColor = '#22C55E';
    if (st.includes('fundador')) {
      spec.skinColor = '#CBD5E1';
      spec.hover = true;
    }
    matchedSpecificStage = true;
  } else if (charId === 'armin' && st.includes('colosal')) {
    spec.hairStyle = 'bald';
    spec.skinColor = '#DC2626';
    spec.primaryColor = '#991B1B';
    spec.bulky = true;
    spec.trimColor = '#F97316';
    spec.auraColor = '#F97316';
    matchedSpecificStage = true;
  } else if (charId === 'ichigo' && stageIdx > 0) {
    if (st.includes('vasto')) {
      spec.headgear = 'horns';
      spec.skinColor = '#F8FAFC';
      spec.hairStyle = 'long_wild';
      spec.facialMark = 'hollow_mask';
      spec.eyeColor = '#FFE033';
      spec.eyeShape = 'demon';
      spec.trimColor = '#FF2E54';
      spec.auraColor = '#FF2E54';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('mugetsu')) {
      spec.hairStyle = 'long_wild';
      spec.hairColor = '#0F172A';
      spec.hairSecondaryColor = '#FF2E54';
      spec.outfitStyle = 'shadow_coat';
      spec.primaryColor = '#1E293B';
      spec.secondaryColor = '#FF2E54';
      spec.eyeColor = '#EF4444';
      spec.trimColor = '#FF2E54';
      spec.auraColor = '#FF2E54';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('bankai') || st.includes('horn') || st.includes('vizard')) {
      spec.outfitStyle = 'shadow_coat';
      spec.primaryColor = '#1E293B';
      spec.secondaryColor = '#EF4444';
      spec.trimColor = '#FF2E54';
      spec.auraColor = '#FF2E54';
      if (st.includes('vizard') || st.includes('hollow') || st.includes('mascara')) {
        spec.facialMark = 'hollow_mask';
        spec.eyeColor = '#FFE033';
      }
      if (st.includes('cuerno') || st.includes('horn')) {
        spec.headgear = 'horns';
      }
      matchedSpecificStage = true;
    }
  } else if (charId === 'rukia' && (st.includes('bankai') || st.includes('capitana'))) {
    spec.hairColor = st.includes('bankai') ? '#F8FAFC' : spec.hairColor;
    spec.outfitStyle = 'captain_haori';
    spec.primaryColor = '#F8FAFC';
    spec.secondaryColor = '#38BDF8';
    spec.trimColor = '#38BDF8';
    spec.auraColor = '#38BDF8';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'byakuya' && (st.includes('bankai') || st.includes('palacio'))) {
    spec.backGear = 'cape';
    spec.secondaryColor = '#F472B6';
    spec.trimColor = '#F472B6';
    spec.auraColor = '#F472B6';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'toshiro' && (st.includes('adulta') || st.includes('daiguren'))) {
    spec.backGear = 'wings_crimson';
    spec.trimColor = '#38BDF8';
    spec.auraColor = '#38BDF8';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'aizen' && (st.includes('hogyoku') || st.includes('mariposa') || st.includes('muken'))) {
    spec.headgear = 'none';
    spec.hairStyle = 'levi_undercut';
    spec.outfitStyle = 'sage_robe';
    spec.primaryColor = '#F8FAFC';
    spec.secondaryColor = '#C04CFF';
    spec.backGear = st.includes('mariposa') ? 'wings_butterfly' : 'halo_gold';
    spec.trimColor = '#C04CFF';
    spec.auraColor = '#C04CFF';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'gojo' && stageIdx > 0) {
    if (
      st.includes('azul') ||
      st.includes('rojo') ||
      st.includes('purpura') ||
      st.includes('vacio') ||
      st.includes('inconmensurable') ||
      st.includes('ilimitad') ||
      st.includes('dominio')
    ) {
      spec.headgear = 'none';
      spec.hairStyle = 'gojo_tall';
      spec.eyeColor = '#00D4FF';
      spec.facialMark = 'six_eyes';
      spec.trimColor = st.includes('purpura') ? '#C04CFF' : '#00D4FF';
      spec.auraColor = spec.trimColor;
      spec.hover = true;
      matchedSpecificStage = true;
    }
  } else if (charId === 'sukuna' && (st.includes('heian') || st.includes('relicario'))) {
    spec.bulky = true;
    spec.outfitStyle = 'sage_robe';
    spec.primaryColor = '#F8FAFC';
    spec.secondaryColor = '#DC2626';
    spec.trimColor = '#FF2E54';
    spec.auraColor = '#FF2E54';
    spec.eyeShape = 'demon';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'megumi' && (st.includes('mahoraga') || st.includes('jardin'))) {
    spec.backGear = st.includes('mahoraga') ? 'halo_gold' : 'cape';
    spec.trimColor = '#2DD4BF';
    spec.auraColor = '#2DD4BF';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'jinwoo' && stageIdx > 0) {
    if (st.includes('monarca') || st.includes('sombra') || st.includes('ashborn') || st.includes('nigromante')) {
      spec.eyeColor = '#C084FC';
      spec.trimColor = '#C04CFF';
      spec.auraColor = '#C04CFF';
      spec.primaryColor = '#312E81';
      spec.secondaryColor = '#C04CFF';
      spec.hover = true;
      matchedSpecificStage = true;
    }
  } else if (charId === 'saitama' && (st.includes('serio') || st.includes('jupiter'))) {
    spec.facialMark = 'none';
    spec.eyeShape = 'fierce';
    spec.eyeColor = '#0F172A';
    spec.trimColor = '#FACC15';
    spec.auraColor = '#EF4444';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'garou' && (st.includes('cosmico') || st.includes('monstruo'))) {
    spec.skinColor = st.includes('cosmico') ? '#1E1B4B' : spec.skinColor;
    spec.primaryColor = '#312E81';
    spec.secondaryColor = st.includes('cosmico') ? '#A855F7' : '#EF4444';
    spec.eyeColor = st.includes('cosmico') ? '#38BDF8' : '#EF4444';
    spec.trimColor = st.includes('cosmico') ? '#A855F7' : '#EF4444';
    spec.auraColor = spec.trimColor;
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'asta' && (st.includes('black') || st.includes('devil'))) {
    spec.hairSecondaryColor = '#0F172A';
    spec.headgear = 'horns';
    spec.eyeColor = '#EF4444';
    spec.trimColor = '#EF4444';
    spec.auraColor = '#EF4444';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'deku' && stageIdx > 0) {
    if (st.includes('vigilante') || st.includes('dark') || st.includes('latigo')) {
      spec.primaryColor = '#134E4A';
      spec.secondaryColor = '#2DD4BF';
      spec.trimColor = '#2DD4BF';
      spec.eyeColor = '#2DD4BF';
      spec.auraColor = '#2DD4BF';
      spec.hover = true;
      matchedSpecificStage = true;
    } else if (st.includes('full cowl') || st.includes('100') || st.includes('faux') || st.includes('overdrive') || st.includes('gearshift')) {
      spec.trimColor = '#2DD4BF';
      spec.eyeColor = '#2DD4BF';
      spec.auraColor = '#2DD4BF';
      spec.hover = true;
      matchedSpecificStage = true;
    }
  } else if (charId === 'bakugo' && (st.includes('cluster') || st.includes('velocidad') || st.includes('howitzer'))) {
    spec.hairSecondaryColor = '#FF6B00';
    spec.secondaryColor = '#FF6B00';
    spec.trimColor = '#FF6B00';
    spec.auraColor = '#FF6B00';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'todoroki' && (st.includes('phosphor') || st.includes('heatwave'))) {
    spec.trimColor = '#00D4FF';
    spec.auraColor = '#00D4FF';
    spec.secondaryColor = '#FF2E54';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'allmight' && st.includes('armored')) {
    spec.outfitStyle = 'saint_cloth';
    spec.primaryColor = '#1E293B';
    spec.secondaryColor = '#FACC15';
    spec.trimColor = '#38BDF8';
    spec.auraColor = '#38BDF8';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'tanjiro' && (st.includes('hinokami') || st.includes('marca') || st.includes('sol') || st.includes('dios') || st.includes('fuego'))) {
    spec.trimColor = '#FF7A00';
    spec.eyeColor = '#FF2E54';
    spec.secondaryColor = '#FF7A00';
    spec.auraColor = '#FF7A00';
    matchedSpecificStage = true;
  } else if (charId === 'shinobu' && stageIdx > 0) {
    spec.hairSecondaryColor = '#F472B6';
    spec.secondaryColor = st.includes('glicinia') || st.includes('ciempies') ? '#E879F9' : '#2DD4BF';
    spec.eyeColor = '#F472B6';
    spec.trimColor = '#E879F9';
    spec.auraColor = '#E879F9';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'gon' && st.includes('adulto')) {
    spec.hairStyle = 'tall_gon';
    spec.hairColor = '#0F172A';
    spec.trimColor = '#FACC15';
    spec.auraColor = '#FACC15';
    spec.bulky = true;
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'killua' && (st.includes('kanmuru') || st.includes('relampago') || st.includes('electrica'))) {
    spec.hairColor = '#E0F2FE';
    spec.hairSecondaryColor = '#00D4FF';
    spec.trimColor = '#00D4FF';
    spec.auraColor = '#00D4FF';
    spec.hasElectricSparks = true;
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'denji' && (st.includes('motosierra') || st.includes('pochita negro') || st.includes('infierno'))) {
    spec.headgear = 'horns';
    if (st.includes('pochita negro') || st.includes('infierno')) {
      spec.primaryColor = '#0F172A';
      spec.secondaryColor = '#FF2E54';
      spec.trimColor = '#FF2E54';
      spec.auraColor = '#FF2E54';
      spec.hover = true;
    }
    matchedSpecificStage = true;
  } else if (charId === 'seiya' && (st.includes('sagitario') || st.includes('divina'))) {
    spec.primaryColor = '#FFE033';
    spec.secondaryColor = '#F59E0B';
    spec.backGear = 'wings_crimson';
    spec.auraColor = '#FFE033';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'jotaro' && (st.includes('world') || st.includes('stardust'))) {
    spec.primaryColor = '#4338CA';
    spec.secondaryColor = '#FACC15';
    spec.trimColor = '#C04CFF';
    spec.auraColor = '#C04CFF';
    spec.hover = true;
  } else if (charId === 'kenpachi' && (st.includes('bankai') || st.includes('demonio'))) {
    spec.skinColor = '#DC2626';
    spec.eyeShape = 'demon';
    spec.eyeColor = '#FEF08A';
    spec.trimColor = '#EF4444';
    spec.auraColor = '#EF4444';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'toshiro' && (st.includes('adulta') || st.includes('daiguren'))) {
    spec.hairStyle = 'gojo_tall';
    spec.backGear = 'wings_ice';
    spec.eyeColor = '#38BDF8';
    spec.trimColor = '#38BDF8';
    spec.auraColor = '#38BDF8';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'power' && st.includes('demonio')) {
    spec.primaryColor = '#7F1D1D';
    spec.secondaryColor = '#EF4444';
    spec.eyeColor = '#FEF08A';
    spec.trimColor = '#EF4444';
    spec.auraColor = '#EF4444';
    spec.hover = true;
    matchedSpecificStage = true;
  } else if (charId === 'yusuke' && (st.includes('mazoku') || st.includes('sagrada'))) {
    if (st.includes('mazoku')) {
      spec.hairStyle = 'long_wild';
      spec.hairColor = '#1E1B4B';
      spec.hairSecondaryColor = '#EF4444';
      spec.eyeColor = '#EF4444';
      spec.trimColor = '#EF4444';
      spec.auraColor = '#EF4444';
    } else {
      spec.hairSecondaryColor = '#FACC15';
      spec.trimColor = '#FACC15';
      spec.auraColor = '#FACC15';
    }
    spec.hover = true;
    matchedSpecificStage = true;
  }

  // Universal phase visual evolution across ALL 108 characters when beyond Phase 1
  if (!matchedSpecificStage && stageIdx > 0) {
    if (/(ultra instinto|nika|divin|dios del trueno|cosmico|blanco|angel|serio|sol)/i.test(st)) {
      spec.hairColor = '#F8FAFC';
      spec.eyeColor = '#00D4FF';
      spec.trimColor = stageAura;
      spec.auraColor = '#E0F2FE';
      spec.hover = true;
    } else if (/(blue|azul|rayo|relampago|tormenta|agua|niebla|hielo|infinito|kanmuru|calma|estelar)/i.test(st)) {
      spec.eyeColor = '#00D4FF';
      spec.trimColor = '#38BDF8';
      spec.auraColor = '#00D4FF';
      if (/(super|blue|kanmuru|infinito|rayo|dios)/i.test(st)) {
        spec.hairColor = '#00D4FF';
      } else {
        spec.hairSecondaryColor = '#38BDF8';
      }
      spec.hover = true;
    } else if (/(monarca|sombra|vacio|rinnegan|oscur|abyss|hogyoku|demonio|demon|antithesis|mahoraga|maldicion|mazoku|dominio)/i.test(st)) {
      spec.eyeColor = '#C04CFF';
      spec.trimColor = '#C04CFF';
      spec.auraColor = '#C04CFF';
      spec.secondaryColor = '#C04CFF';
      spec.hairSecondaryColor = '#E879F9';
      spec.hover = true;
    } else if (/(bankai|sharingan|amaterasu|llama|fuego|infernal|carmes|red|kaioken|ifrit|hellflame|purgatorio|ardiente|incineracion)/i.test(st)) {
      spec.eyeColor = '#FF2E54';
      spec.trimColor = '#FF6B00';
      spec.auraColor = '#FF4D00';
      spec.secondaryColor = '#FF6B00';
      spec.hairSecondaryColor = '#FACC15';
      spec.hover = /(bankai|ifrit|hellflame|purgatorio|carmes|ardiente)/i.test(st);
    } else if (/(super|golden|dorad|solar|kurama|kyubi|overdrive|united states|sabio|seis|festival|zodiaco|reina)/i.test(st)) {
      spec.hairColor = '#FFE033';
      spec.eyeColor = '#10B981';
      spec.trimColor = '#FFE033';
      spec.auraColor = '#FFE033';
      spec.hover = true;
    } else {
      spec.trimColor = '#FACC15';
      spec.eyeColor = aura;
      spec.auraColor = isFinalStage
        ? aura.toUpperCase() === '#FACC15'
          ? '#38BDF8'
          : '#FACC15'
        : aura;
      spec.secondaryColor = stageIdx >= 2 ? aura : spec.secondaryColor;
      spec.hairSecondaryColor = stageIdx >= 2 ? '#FACC15' : aura;
      if (isFinalStage) {
        spec.hover = true;
      }
    }
  }

  // Sync headShape & bodyBuild if transformation turned character bulky/tall (e.g. Gon Adulto, Luffy G4, Monster Chopper)
  if (spec.bulky) {
    spec.bodyBuild = 'muscular';
    if (spec.headShape === 'balanced') spec.headShape = 'square_jaw';
  }
  if (charId === 'gon' && st.includes('adulto')) {
    spec.bodyBuild = 'muscular';
    spec.headShape = 'balanced';
  } else if (charId === 'toshiro' && (st.includes('adulta') || st.includes('daiguren'))) {
    spec.bodyBuild = 'heroic_tall';
    spec.headShape = 'slender_oval';
  }

  // Enable crackling 3D energy sparks for lightning / high-voltage forms across all anime
  if (
    !spec.hasElectricSparks &&
    stageIdx > 0 &&
    /(relampago|trueno|rayo|kanmuru|chidori|elec|rage|ssj2|ultra ego)/i.test(st)
  ) {
    spec.hasElectricSparks = true;
  }

  // Guarantee high-visibility back emblem/accent on final stage evolutions if character had no back gear yet
  if (isFinalStage && spec.backGear === 'none') {
    spec.backGear = 'halo_gold';
    spec.hover = true;
  }

  return spec;
}

export function resolvePlayerProjectileVisual(
  charId: string,
  stageName: string,
  _level: number,
  slot: RoomSkillSlot,
  moveset: PhaseMoveset,
  stageIndexArg?: number
): PlayerProjectileVisual {
  const char = CHAR_MAP.get(charId);
  const anime = char?.anime || '';
  const aura = moveset.accentColor || char?.auraColor || '#38BDF8';
  const skill = moveset[slot];
  const normalized = normalizeStage(skill.name);
  const matchedIdx =
    typeof stageIndexArg === 'number'
      ? Math.max(0, stageIndexArg)
      : Math.max(
          0,
          char?.stages.findIndex(
            (s) => normalizeStage(s.phase) === normalizeStage(stageName || moveset.stageName)
          ) ?? 0
        );
  const phaseDmgScale = Number((1 + Math.min(8, matchedIdx) * 0.05).toFixed(3));
  const phaseSpeedScale = Number((1 + Math.min(8, matchedIdx) * 0.025).toFixed(3));
  const phaseCdScale = Number(Math.max(0.86, 1 - Math.min(8, matchedIdx) * 0.015).toFixed(3));
  const phaseRadiusBonus = matchedIdx >= 4 ? 1.4 : matchedIdx >= 2 ? 0.7 : 0;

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
      speedMult: Number((1.08 * phaseSpeedScale).toFixed(3)),
      damageMult: Number((0.94 * phaseDmgScale).toFixed(3)),
      cooldownMult: Number((0.92 * phaseCdScale).toFixed(3)),
      radiusBonus: phaseRadiusBonus,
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
      speedMult: Number((0.96 * phaseSpeedScale).toFixed(3)),
      damageMult: Number((1.18 * phaseDmgScale).toFixed(3)),
      cooldownMult: Number((1.22 * phaseCdScale).toFixed(3)),
      radiusBonus: 2.5 + phaseRadiusBonus,
    };
  }
  return {
    style,
    slot,
    skillName: skill.name,
    color,
    coreColor,
    trailColor,
    speedMult: Number((1.0 * phaseSpeedScale).toFixed(3)),
    damageMult: Number((1.04 * phaseDmgScale).toFixed(3)),
    cooldownMult: Number((1.0 * phaseCdScale).toFixed(3)),
    radiusBonus: 1.0 + phaseRadiusBonus,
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

export function isDedicatedChibiAssetUrl(url?: string): boolean {
  return Boolean(url && url.startsWith('/assets/chibi/'));
}

export function getCharacterSpriteCandidates(
  _charId: string,
  _profile: ChibiVisualProfile,
  _isBoss: boolean,
  _stageIndex = 0,
  _stageName = '',
  _effectiveLevel = 1
): string[] {
  // All Salas fighters render directly via unified sculpted 3D Chibi PBR rigs
  return [];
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
    propStyle: tier.propStyle,
    waveBand: tier.waveBand,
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
    horizonColor: tier.horizonColor,
    ambientColor: tier.ambientColor,
    keyLightColor: tier.keyLightColor,
    rimLightColor: tier.rimLightColor,
    moteColor: tier.moteColor,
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
  hazardBias: 'balanced' | 'water' | 'lava' | 'stone' = 'balanced',
  isTorre = false,
  sagaOrder = 1
): ArenaObstacle[] {
  // Varied per-room/floor procedural placement across all 5 core environmental elements
  // (lava, ice, water, quicksand, stone) with guaranteed spawn safety & walkable corridors.
  const rockHp = Math.round(
    (isTorre ? 132 : 108) + Math.max(0, roomNumber - 1) * 11 + Math.max(0, sagaOrder - 1) * 18
  );
  const finalizeObstacles = (list: ArenaObstacle[]): ArenaObstacle[] =>
    list.map((obs) =>
      obs.kind === 'stone'
        ? {
            ...obs,
            destructible: true,
            hp: rockHp,
            maxHp: rockHp,
          }
        : obs
    );

  // Deterministic Mulberry32 PRNG seeded by room/floor, saga, mode, boss flag & bias
  const biasOffset =
    hazardBias === 'water'
      ? 101
      : hazardBias === 'lava'
      ? 211
      : hazardBias === 'stone'
      ? 307
      : 401;
  let state =
    ((roomNumber * 2654435761) ^
      (sagaOrder * 1597334677) ^
      (isTorre ? 0x9e3779b9 : 0x517cc1b7) ^
      (isBossRoom ? 0x85ebca6b : 0xc2b2ae35) ^
      biasOffset) >>>
    0;
  const rand = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const spawnX = arenaW * 0.5;
  const spawnY = arenaH - 82;
  const minPlayerDist = 122;
  const minCorridorGap = 44;

  const isPlacementSafe = (
    x: number,
    y: number,
    w: number,
    h: number,
    placed: ArenaObstacle[]
  ): boolean => {
    // Keep north portal/staircase corridor and south player spawn zone clear
    if (y < 142 || y + h > arenaH - 160) return false;
    if (y < 192 && x + w > arenaW * 0.5 - 54 && x < arenaW * 0.5 + 54) return false;

    const nearestX = Math.max(x, Math.min(spawnX, x + w));
    const nearestY = Math.max(y, Math.min(spawnY, y + h));
    if (Math.hypot(spawnX - nearestX, spawnY - nearestY) < minPlayerDist) {
      return false;
    }

    for (const other of placed) {
      const noOverlapX =
        x + w + minCorridorGap <= other.x || other.x + other.w + minCorridorGap <= x;
      const noOverlapY =
        y + h + minCorridorGap <= other.y || other.y + other.h + minCorridorGap <= y;
      if (!noOverlapX && !noOverlapY) return false;
    }
    return true;
  };

  const placeDynamicElement = (
    kind: ArenaObstacleKind,
    idx: number,
    placed: ArenaObstacle[]
  ): ArenaObstacle | null => {
    const baseSize = kind === 'stone' ? 76 : 84;
    const sizeVariance = Math.round(rand() * 34);
    const aspectJitter = 0.78 + rand() * 0.48;
    const w = Math.round((baseSize + sizeVariance) * aspectJitter);
    const h = Math.round((baseSize + Math.round(rand() * 30)) / Math.max(0.82, Math.min(1.22, aspectJitter)));
    const marginPad = 14;
    const minX = 40;
    const maxX = Math.max(minX + 10, arenaW - 40 - w);
    const minY = 144;
    const maxY = Math.max(minY + 10, arenaH - 166 - h);

    const morphStyles: Array<'pulse' | 'stretch' | 'drift'> = ['pulse', 'stretch', 'drift'];
    const buildNode = (rx: number, ry: number): ArenaObstacle => ({
      id: `r${roomNumber}_${kind}_${idx}`,
      kind,
      x: rx,
      y: ry,
      w,
      h,
      phaseOffset: Number((rand() * Math.PI * 2).toFixed(2)),
      seedVariant: Math.round(rand() * 10000),
      rotation: Number(((rand() - 0.5) * 0.95).toFixed(2)),
      morphSpeed: Number((1.05 + rand() * 0.95).toFixed(2)),
      morphAmp: Number(((kind === 'stone' ? 0.09 : 0.13) + rand() * 0.07).toFixed(2)),
      morphStyle: morphStyles[Math.floor(rand() * morphStyles.length)],
    });

    for (let attempt = 0; attempt < 56; attempt += 1) {
      const rx = Math.round(minX + rand() * (maxX - minX));
      const ry = Math.round(minY + rand() * (maxY - minY));
      if (isPlacementSafe(rx - marginPad * 0.5, ry - marginPad * 0.5, w + marginPad, h + marginPad, placed)) {
        return buildNode(rx, ry);
      }
    }

    // Deterministic grid scan fallback if random tries were tight
    for (let gy = minY; gy <= maxY; gy += 28) {
      for (let gx = minX; gx <= maxX; gx += 28) {
        if (isPlacementSafe(gx - marginPad * 0.5, gy - marginPad * 0.5, w + marginPad, h + marginPad, placed)) {
          return buildNode(gx, gy);
        }
      }
    }
    return null;
  };

  if (isRespiteRoom) {
    const respitePool: ArenaObstacleKind[] = ['water', 'ice', 'stone'];
    const aIdx = Math.floor(rand() * respitePool.length);
    const bIdx = (aIdx + 1 + Math.floor(rand() * 2)) % respitePool.length;
    const placed: ArenaObstacle[] = [];
    for (const [idx, kind] of [respitePool[aIdx], respitePool[bIdx]].entries()) {
      const obs = placeDynamicElement(kind, idx + 1, placed);
      if (obs) placed.push(obs);
    }
    return finalizeObstacles(placed);
  }

  // Dynamic subset selection across all 5 elements, gently weighted by biome bias
  const weightedBag: ArenaObstacleKind[] =
    hazardBias === 'water'
      ? ['water', 'water', 'ice', 'ice', 'stone', 'quicksand', 'lava']
      : hazardBias === 'lava'
      ? ['lava', 'lava', 'quicksand', 'stone', 'stone', 'ice', 'water']
      : hazardBias === 'stone'
      ? ['stone', 'stone', 'quicksand', 'lava', 'ice', 'water']
      : ['lava', 'ice', 'water', 'quicksand', 'stone'];

  const targetCount = isBossRoom
    ? rand() < 0.45
      ? 4
      : 3
    : isTorre
    ? rand() < 0.36
      ? 4
      : 3
    : roomNumber <= 2
    ? 2
    : rand() < 0.25
    ? 4
    : rand() < 0.8
    ? 3
    : 2;

  const chosenKinds: ArenaObstacleKind[] = [];
  const usedKinds = new Set<ArenaObstacleKind>();
  let guard = 0;
  while (chosenKinds.length < targetCount && guard < 36) {
    guard += 1;
    const pick = weightedBag[Math.floor(rand() * weightedBag.length)];
    // Prefer distinct environmental elements per room (allow 1 duplicate rock/hazard only if needed on 4-slot)
    if (!usedKinds.has(pick) || (chosenKinds.length >= 3 && pick === 'stone')) {
      usedKinds.add(pick);
      chosenKinds.push(pick);
    }
  }

  const placed: ArenaObstacle[] = [];
  for (let i = 0; i < chosenKinds.length; i += 1) {
    const obs = placeDynamicElement(chosenKinds[i], i + 1, placed);
    if (obs) placed.push(obs);
  }

  return finalizeObstacles(placed);
}

export function computeWaveEnemyStats(
  roomNumber: number,
  isBoss: boolean,
  sagaOrder = 1,
  isTorre = false
): {
  hp: number;
  atk: number;
  enemyCount: number;
  speedScale: number;
  bossVsNormalHpRatio: number;
} {
  const room = Math.max(1, Math.floor(roomNumber));
  const t = room - 1;
  const effectiveT = t <= 99 ? t : 99 + (t - 99) * 0.72;
  const sagaHpMult = 1 + Math.max(0, sagaOrder - 1) * 0.24;
  const sagaAtkMult = 1 + Math.max(0, sagaOrder - 1) * 0.16;
  const torreHpMult = isTorre ? 1.44 + Math.min(0.18, effectiveT * 0.0018) : 1;
  const torreAtkMult = isTorre ? 1.28 + Math.min(0.12, effectiveT * 0.0012) : 1;

  // Raised enemy durability so foes never evaporate in 2 basic hits
  const normalHp = Math.round(
    (210 + effectiveT * 29 + Math.pow(effectiveT, 1.38) * 2.95) *
      sagaHpMult *
      torreHpMult
  );
  // Meaningful enemy damage with smooth asymptotic curve on very high rooms
  const rawAtkCurve =
    18.5 + effectiveT * 1.45 + Math.pow(effectiveT, 1.08) * 0.42;
  const dampedAtkCurve =
    rawAtkCurve > 120
      ? 120 + (rawAtkCurve - 120) / (1 + (rawAtkCurve - 120) / 220)
      : rawAtkCurve;
  const normalAtk = Math.round(dampedAtkCurve * sagaAtkMult * torreAtkMult);

  // Strict max 5 active enemies per room/floor (Boss encounters integrate pets inside the 5-enemy cap)
  let enemyCount = 1;
  if (!isBoss) {
    if (isTorre) {
      enemyCount = room <= 2 ? 4 : 5;
    } else {
      if (room <= 3) enemyCount = 3;
      else if (room <= 10) enemyCount = 4;
      else enemyCount = 5;
    }
  }

  // Calibrated movement speed so telegraphs, projectiles, and positioning stay fair & readable
  const speedScale = Number(
    (
      (0.86 +
        Math.min(0.32, effectiveT * 0.0032) +
        Math.min(0.12, Math.max(0, sagaOrder - 1) * 0.02)) *
      (isTorre ? 1.06 : 1)
    ).toFixed(3)
  );

  // Hard damage ceiling prevents runaway spike values on floors/waves 70-100
  const maxEnemyAtkCeiling = isTorre ? 158 : 132;
  const cappedNormalAtk = Math.min(maxEnemyAtkCeiling, normalAtk);

  if (!isBoss) {
    return {
      hp: normalHp,
      atk: cappedNormalAtk,
      enemyCount,
      speedScale,
      bossVsNormalHpRatio: 1,
    };
  }

  const cappedRatioT = Math.min(130, effectiveT);
  const bossHpRatio = Math.min(14.5, 10.2 + (cappedRatioT / 99) * 3.2);
  const bossAtkRatio = Math.min(2.05, 1.65 + (cappedRatioT / 99) * 0.34);
  const bossHp = Math.round(normalHp * bossHpRatio);
  const bossAtk = Math.min(Math.round(maxEnemyAtkCeiling * 1.42), Math.round(cappedNormalAtk * bossAtkRatio));
  return {
    hp: bossHp,
    atk: bossAtk,
    enemyCount: 1,
    speedScale: Math.min(1.48, Number((speedScale * 1.1).toFixed(3))),
    bossVsNormalHpRatio: Number((bossHp / Math.max(1, normalHp)).toFixed(2)),
  };
}

export type WaveEncounterIdentityId = 'horda' | 'duelo_elite' | 'presion';

export interface WaveEncounterIdentity {
  id: WaveEncounterIdentityId;
  label: string;
  shortTag: string;
  icon: string;
  accent: string;
  enemyHpMult: number;
  enemyCountDelta: number;
  kiGainBonusPct: number;
  berryBonus: number;
}

export function getWaveEncounterIdentity(
  roomNumber: number,
  isBossRoom: boolean,
  isTorre: boolean
): WaveEncounterIdentity {
  if (isBossRoom) {
    return {
      id: 'duelo_elite',
      label: isTorre ? 'Duelo de Guardián' : 'Duelo de Jefe',
      shortTag: 'JEFE',
      icon: '👑',
      accent: '#FACC15',
      enemyHpMult: 1,
      enemyCountDelta: 0,
      kiGainBonusPct: 15,
      berryBonus: 2,
    };
  }
  const slot = Math.max(0, Math.floor(roomNumber) - 1) % 3;
  if (slot === 0) {
    return {
      id: 'horda',
      label: 'Oleada Horda',
      shortTag: 'HORDA',
      icon: '⚔️',
      accent: '#38BDF8',
      enemyHpMult: 0.92,
      enemyCountDelta: 1,
      kiGainBonusPct: 10,
      berryBonus: 0,
    };
  }
  if (slot === 1) {
    return {
      id: 'duelo_elite',
      label: 'Duelo de Élite',
      shortTag: 'ÉLITE',
      icon: '🔥',
      accent: '#A855F7',
      enemyHpMult: 1.18,
      enemyCountDelta: -1,
      kiGainBonusPct: 20,
      berryBonus: 1,
    };
  }
  return {
    id: 'presion',
    label: 'Asedio y Presión',
    shortTag: 'PRESIÓN',
    icon: '⚡',
    accent: '#F97316',
    enemyHpMult: 1.0,
    enemyCountDelta: 0,
    kiGainBonusPct: 15,
    berryBonus: 0,
  };
}

