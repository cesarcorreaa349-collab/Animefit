import { CHARACTERS } from './characters';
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
  | 'spiky_naruto'
  | 'kakashi_slant'
  | 'short_crop'
  | 'moss_crop'
  | 'sanji_swoop'
  | 'long_wild'
  | 'bob_cut'
  | 'ponytail'
  | 'bald'
  | 'horned'
  | 'cell_crown'
  | 'freezer_dome'
  | 'madara_mane'
  | 'cloud_nika'
  | 'blindfold'
  | 'hooded';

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
  | 'shihakusho'
  | 'jujutsu_uniform'
  | 'hero_suit'
  | 'survey_corps'
  | 'shadow_coat'
  | 'sage_robe'
  | 'bio_carapace';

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
  | 'pirate_hat';

export type ChibiBackGear =
  | 'none'
  | 'sword'
  | 'dual_swords'
  | 'katana_3'
  | 'cape'
  | 'wings_cell'
  | 'orbs_truth'
  | 'scroll'
  | 'nika_cloud'
  | 'kanabo'
  | 'chainsaw'
  | 'halo_enel';

export type ChibiHandItem =
  | 'none'
  | 'katana'
  | 'kunai'
  | 'staff'
  | 'aura_fist'
  | 'hook'
  | 'club'
  | 'cards'
  | 'scythe';

export interface ChibiVisualProfile {
  charId: string;
  archetype: ChibiArchetype;
  hairStyle: ChibiHairStyle;
  hairColor: string;
  skinColor: string;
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
  facialMark?: 'whiskers' | 'scar' | 'sukuna' | 'visor' | 'third_eye' | 'none';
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
  tierIndex: number;
  rangeLabel: string;
  name: string;
  modifierLabel: string;
  floorBase: string;
  floorAlt: string;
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
  'chopper', 'buu', 'saitama', 'tsunade', 'todo', 'garou',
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

export function getChibiVisualProfile(
  charId: string,
  stageName?: string,
  _level = 1,
  auraOverride?: string
): ChibiVisualProfile {
  const char = CHAR_MAP.get(charId);
  const st = normalizeStage(stageName);
  const aura = auraOverride || char?.auraColor || '#38BDF8';
  const anime = char?.anime || '';

  let archetype: ChibiArchetype = 'martial';
  if (SWORDSMAN_IDS.has(charId)) archetype = 'swordsman';
  else if (NINJA_IDS.has(charId)) archetype = 'ninja';
  else if (PIRATE_IDS.has(charId)) archetype = 'pirate';
  else if (TITAN_IDS.has(charId)) archetype = 'titan';
  else if (MYSTIC_IDS.has(charId)) archetype = 'mystic';
  if (charId === 'nezuko' || charId === 'sukuna' || charId === 'denji' || charId === 'power') {
    archetype = 'demon';
  }
  if (charId === 'seiya' || charId === 'reiner' || charId === 'franky') {
    archetype = 'armored';
  }

  // Base defaults from anime
  let hairStyle: ChibiHairStyle = 'spiky_saiyan';
  let hairColor = '#18181B';
  let skinColor = '#FDE2C4';
  let outfitStyle: ChibiOutfitStyle = 'gi_orange';
  let primaryColor = '#F97316';
  let secondaryColor = '#1E3A8A';
  let trimColor = aura;
  let headgear: ChibiHeadgear = 'none';
  let backGear: ChibiBackGear = 'none';
  let handItem: ChibiHandItem = 'none';
  let hover = false;
  let facialMark: ChibiVisualProfile['facialMark'] = 'none';

  switch (anime) {
    case 'Dragon Ball':
      hairStyle = 'spiky_saiyan';
      outfitStyle = 'gi_orange';
      primaryColor = '#F97316';
      secondaryColor = '#1D4ED8';
      break;
    case 'Naruto':
      hairStyle = 'spiky_naruto';
      outfitStyle = 'konoha_vest';
      primaryColor = '#1E3A5F';
      secondaryColor = '#365314';
      headgear = 'headband';
      handItem = 'kunai';
      break;
    case 'One Piece':
      hairStyle = 'short_crop';
      outfitStyle = 'pirate_vest';
      primaryColor = '#DC2626';
      secondaryColor = '#1E3A8A';
      break;
    case 'Demon Slayer':
      hairStyle = 'spiky_saiyan';
      outfitStyle = 'haori_checker';
      primaryColor = '#059669';
      secondaryColor = '#111827';
      handItem = 'katana';
      break;
    case 'Jujutsu Kaisen':
      hairStyle = 'short_crop';
      outfitStyle = 'jujutsu_uniform';
      primaryColor = '#1E293B';
      secondaryColor = '#334155';
      break;
    case 'Bleach':
      hairStyle = 'spiky_saiyan';
      outfitStyle = 'shihakusho';
      primaryColor = '#0F172A';
      secondaryColor = '#E2E8F0';
      handItem = 'katana';
      backGear = 'sword';
      break;
    case 'My Hero Academia':
      hairStyle = 'spiky_naruto';
      outfitStyle = 'hero_suit';
      primaryColor = '#15803D';
      secondaryColor = '#1E293B';
      break;
    case 'Attack on Titan':
      hairStyle = 'short_crop';
      outfitStyle = 'survey_corps';
      primaryColor = '#78350F';
      secondaryColor = '#166534';
      handItem = 'katana';
      break;
    case 'Solo Leveling':
      hairStyle = 'short_crop';
      outfitStyle = 'shadow_coat';
      primaryColor = '#1E1B4B';
      secondaryColor = '#6D28D9';
      handItem = 'katana';
      hover = true;
      break;
    default:
      hairStyle = 'spiky_naruto';
      outfitStyle = 'suit_dark';
      primaryColor = '#1E293B';
      secondaryColor = aura;
      break;
  }

  // Specific hero & villain visual overrides + evolution stage overrides!
  if (charId === 'goku') {
    hairStyle = 'spiky_saiyan';
    outfitStyle = 'gi_orange';
    primaryColor = '#F97316';
    secondaryColor = '#1D4ED8';
    handItem = 'aura_fist';
    if (st.includes('ultra instinto dominado')) {
      hairColor = '#E2E8F0';
      trimColor = '#E2E8F0';
      hover = true;
    } else if (st.includes('ultra instinto')) {
      hairColor = '#1F2937';
      trimColor = '#93C5FD';
      hover = true;
    } else if (st.includes('blue')) {
      hairColor = '#38BDF8';
      trimColor = '#38BDF8';
      hover = true;
    } else if (st.includes('dios')) {
      hairColor = '#EF4444';
      trimColor = '#EF4444';
      hover = true;
    } else if (st.includes('super saiyajin')) {
      hairColor = '#FACC15';
      trimColor = '#FACC15';
      hover = st.includes('3');
    } else if (st.includes('kaioken')) {
      hairColor = '#18181B';
      trimColor = '#EF4444';
    }
  } else if (charId === 'gohan') {
    hairStyle = 'spiky_saiyan';
    outfitStyle = 'gi_purple';
    primaryColor = '#7E22CE';
    secondaryColor = '#DC2626';
    handItem = 'aura_fist';
    if (st.includes('beast')) {
      hairColor = '#E2E8F0';
      trimColor = '#C084FC';
      hover = true;
    } else if (st.includes('ssj')) {
      hairColor = '#FACC15';
      trimColor = '#FACC15';
    } else if (st.includes('definitivo')) {
      hairColor = '#18181B';
      trimColor = '#E2E8F0';
    }
  } else if (charId === 'vegeta') {
    hairStyle = 'spiky_saiyan';
    outfitStyle = 'saiyan_armor';
    primaryColor = '#1D4ED8';
    secondaryColor = '#F8FAFC';
    handItem = 'aura_fist';
    if (st.includes('ultra ego')) {
      hairColor = '#A855F7';
      trimColor = '#A855F7';
      hover = true;
    } else if (st.includes('blue')) {
      hairColor = '#38BDF8';
      trimColor = '#38BDF8';
      hover = true;
    } else if (st.includes('super') || st.includes('majin') || st.includes('ssj')) {
      hairColor = '#FACC15';
      trimColor = '#FACC15';
    }
  } else if (charId === 'trunks') {
    hairStyle = 'bob_cut';
    hairColor = st.includes('saiyajin') || st.includes('rage') ? '#FACC15' : '#C084FC';
    outfitStyle = 'saiyan_armor';
    primaryColor = '#2563EB';
    secondaryColor = '#1F2937';
    backGear = 'sword';
    handItem = 'katana';
  } else if (charId === 'piccolo') {
    hairStyle = 'bald';
    skinColor = st.includes('orange') ? '#FB923C' : '#4ADE80';
    outfitStyle = 'gi_purple';
    primaryColor = '#6D28D9';
    secondaryColor = '#F8FAFC';
    backGear = 'cape';
    headgear = 'bandana';
  } else if (charId === 'freezer') {
    hairStyle = 'freezer_dome';
    hairColor = st.includes('black') ? '#1F2937' : st.includes('golden') ? '#FACC15' : '#9333EA';
    skinColor = st.includes('black') ? '#334155' : st.includes('golden') ? '#FDE047' : '#F8FAFC';
    outfitStyle = 'bio_carapace';
    primaryColor = st.includes('golden') ? '#EAB308' : '#7E22CE';
    secondaryColor = '#F8FAFC';
    hover = true;
  } else if (charId === 'cell') {
    hairStyle = 'cell_crown';
    hairColor = '#15803D';
    skinColor = '#84CC16';
    outfitStyle = 'bio_carapace';
    primaryColor = '#16A34A';
    secondaryColor = '#1E1B4B';
    backGear = 'wings_cell';
    hover = true;
  } else if (charId === 'buu') {
    hairStyle = 'bald';
    skinColor = '#F472B6';
    outfitStyle = 'gi_purple';
    primaryColor = '#F8FAFC';
    secondaryColor = '#1E293B';
    backGear = 'cape';
  } else if (charId === 'broly') {
    hairStyle = 'spiky_saiyan';
    hairColor = st.includes('saiyajin') ? '#4ADE80' : '#18181B';
    outfitStyle = 'saiyan_armor';
    primaryColor = '#15803D';
    secondaryColor = '#7E22CE';
  } else if (charId === 'krilin' || charId === 'roshi' || charId === 'tenshinhan') {
    hairStyle = 'bald';
    outfitStyle = 'gi_orange';
    primaryColor = '#EA580C';
    secondaryColor = '#1E3A8A';
    if (charId === 'tenshinhan') facialMark = 'third_eye';
  } else if (charId === 'a17') {
    hairStyle = 'bob_cut';
    hairColor = '#18181B';
    outfitStyle = 'konoha_vest';
    primaryColor = '#15803D';
    secondaryColor = '#1E293B';
  } else if (charId === 'hit') {
    hairStyle = 'bald';
    skinColor = '#A78BFA';
    outfitStyle = 'shadow_coat';
    primaryColor = '#3B0764';
    secondaryColor = '#1E1B4B';
  } else if (charId === 'naruto') {
    hairStyle = 'spiky_naruto';
    hairColor = '#FACC15';
    facialMark = 'whiskers';
    headgear = 'headband';
    if (st.includes('sabio') || st.includes('seis') || st.includes('baryon')) {
      outfitStyle = 'sage_robe';
      primaryColor = '#DC2626';
      secondaryColor = '#111827';
      backGear = 'scroll';
      if (st.includes('seis') || st.includes('baryon')) {
        backGear = 'orbs_truth';
        trimColor = '#F59E0B';
        hover = true;
      }
    } else if (st.includes('kurama') || st.includes('chakra')) {
      outfitStyle = 'naruto_track';
      primaryColor = '#F59E0B';
      secondaryColor = '#111827';
      trimColor = '#FACC15';
    } else {
      outfitStyle = 'naruto_track';
      primaryColor = '#F97316';
      secondaryColor = '#1D4ED8';
    }
    handItem = 'kunai';
  } else if (charId === 'kakashi') {
    hairStyle = 'kakashi_slant';
    hairColor = '#E2E8F0';
    outfitStyle = 'konoha_vest';
    primaryColor = '#3F6212';
    secondaryColor = '#1E293B';
    headgear = 'headband';
    facialMark = 'visor';
    handItem = 'kunai';
  } else if (charId === 'sasuke') {
    hairStyle = 'spiky_naruto';
    hairColor = '#18181B';
    outfitStyle = st.includes('susanoo') || st.includes('rinnegan') ? 'akatsuki_cloak' : 'konoha_vest';
    primaryColor = '#312E81';
    secondaryColor = '#9333EA';
    handItem = 'katana';
    backGear = 'sword';
  } else if (charId === 'sakura' || charId === 'tsunade') {
    hairStyle = charId === 'sakura' ? 'bob_cut' : 'ponytail';
    hairColor = charId === 'sakura' ? '#F472B6' : '#FDE047';
    outfitStyle = charId === 'tsunade' ? 'sage_robe' : 'naruto_track';
    primaryColor = charId === 'sakura' ? '#DC2626' : '#4ADE80';
    secondaryColor = '#1F2937';
    headgear = charId === 'sakura' ? 'headband' : 'none';
  } else if (charId === 'itachi' || charId === 'obito') {
    hairStyle = charId === 'itachi' ? 'ponytail' : 'spiky_naruto';
    hairColor = '#18181B';
    outfitStyle = 'akatsuki_cloak';
    primaryColor = '#111827';
    secondaryColor = '#DC2626';
    headgear = charId === 'obito' ? 'bandana' : 'headband';
    hover = true;
  } else if (charId === 'madara') {
    hairStyle = 'madara_mane';
    if (st.includes('diez colas') || st.includes('jinchuriki')) {
      hairColor = '#E2E8F0';
      skinColor = '#CBD5E1';
      outfitStyle = 'sage_robe';
      primaryColor = '#F8FAFC';
      secondaryColor = '#1E1B4B';
      backGear = 'orbs_truth';
      handItem = 'staff';
      headgear = 'horns';
      hover = true;
    } else {
      hairColor = '#111827';
      outfitStyle = 'saiyan_armor';
      primaryColor = '#991B1B';
      secondaryColor = '#1E293B';
      handItem = 'staff';
    }
  } else if (charId === 'minato') {
    hairStyle = 'spiky_naruto';
    hairColor = '#FACC15';
    outfitStyle = 'sage_robe';
    primaryColor = '#F8FAFC';
    secondaryColor = '#EF4444';
    headgear = 'headband';
    handItem = 'kunai';
  } else if (charId === 'gaara') {
    hairStyle = 'short_crop';
    hairColor = '#B91C1C';
    outfitStyle = 'sage_robe';
    primaryColor = '#7F1D1D';
    secondaryColor = '#D97706';
    backGear = 'scroll';
  } else if (charId === 'luffy') {
    hairStyle = st.includes('fifth') || st.includes('nika') ? 'cloud_nika' : 'short_crop';
    hairColor = st.includes('fifth') || st.includes('nika') ? '#F8FAFC' : '#18181B';
    outfitStyle = 'pirate_vest';
    primaryColor = st.includes('fifth') || st.includes('nika') ? '#F8FAFC' : '#DC2626';
    secondaryColor = st.includes('fifth') || st.includes('nika') ? '#A855F7' : '#1D4ED8';
    headgear = st.includes('fifth') || st.includes('nika') ? 'none' : 'straw_hat';
    backGear = st.includes('fifth') || st.includes('nika') ? 'nika_cloud' : 'none';
    handItem = 'aura_fist';
    hover = st.includes('fifth') || st.includes('gear fourth');
  } else if (charId === 'zoro') {
    hairStyle = 'moss_crop';
    hairColor = '#22C55E';
    outfitStyle = 'sage_robe';
    primaryColor = '#14532D';
    secondaryColor = '#991B1B';
    backGear = 'katana_3';
    handItem = 'katana';
    headgear = st.includes('rey') || st.includes('asura') ? 'bandana' : 'none';
  } else if (charId === 'sanji') {
    hairStyle = 'sanji_swoop';
    hairColor = '#FACC15';
    outfitStyle = 'suit_dark';
    primaryColor = '#0F172A';
    secondaryColor = '#F59E0B';
    trimColor = '#F97316';
  } else if (charId === 'ace' || charId === 'shanks') {
    hairStyle = 'short_crop';
    hairColor = charId === 'shanks' ? '#B91C1C' : '#18181B';
    outfitStyle = 'pirate_vest';
    primaryColor = charId === 'shanks' ? '#111827' : '#EA580C';
    secondaryColor = '#78350F';
    headgear = charId === 'ace' ? 'pirate_hat' : 'none';
    backGear = charId === 'shanks' ? 'cape' : 'none';
    if (charId === 'shanks') handItem = 'katana';
  } else if (charId === 'jinbe') {
    hairStyle = 'ponytail';
    hairColor = '#18181B';
    skinColor = '#60A5FA';
    outfitStyle = 'sage_robe';
    primaryColor = '#EA580C';
    secondaryColor = '#1E3A8A';
  } else if (charId === 'law') {
    hairStyle = 'short_crop';
    hairColor = '#18181B';
    outfitStyle = 'shadow_coat';
    primaryColor = '#111827';
    secondaryColor = '#FACC15';
    headgear = 'pirate_hat';
    handItem = 'katana';
  } else if (charId === 'nami' || charId === 'robin') {
    hairStyle = 'long_wild';
    hairColor = charId === 'nami' ? '#F97316' : '#1E1B4B';
    outfitStyle = 'pirate_vest';
    primaryColor = charId === 'nami' ? '#0EA5E9' : '#7E22CE';
    secondaryColor = '#1E293B';
    handItem = charId === 'nami' ? 'staff' : 'none';
  } else if (charId === 'tanjiro') {
    hairStyle = 'spiky_saiyan';
    hairColor = '#7F1D1D';
    outfitStyle = 'haori_checker';
    primaryColor = '#10B981';
    secondaryColor = '#0F172A';
    handItem = 'katana';
    facialMark = 'scar';
  } else if (charId === 'zenitsu') {
    hairStyle = 'spiky_naruto';
    hairColor = '#FACC15';
    outfitStyle = 'haori_triangle';
    primaryColor = '#FACC15';
    secondaryColor = '#F97316';
    handItem = 'katana';
  } else if (charId === 'rengoku') {
    hairStyle = 'spiky_saiyan';
    hairColor = '#F97316';
    outfitStyle = 'haori_flame';
    primaryColor = '#F8FAFC';
    secondaryColor = '#EF4444';
    handItem = 'katana';
  } else if (charId === 'giyu' || charId === 'shinobu' || charId === 'mitsuri' || charId === 'muichiro') {
    hairStyle = charId === 'mitsuri' || charId === 'shinobu' ? 'ponytail' : 'long_wild';
    hairColor =
      charId === 'mitsuri'
        ? '#F472B6'
        : charId === 'muichiro'
        ? '#2DD4BF'
        : charId === 'shinobu'
        ? '#A855F7'
        : '#18181B';
    outfitStyle = 'haori_flame';
    primaryColor = aura;
    secondaryColor = '#111827';
    handItem = 'katana';
  } else if (charId === 'inosuke') {
    hairStyle = 'bald';
    headgear = 'boar_mask';
    outfitStyle = 'pirate_vest';
    primaryColor = '#475569';
    secondaryColor = '#78350F';
    backGear = 'dual_swords';
    handItem = 'katana';
  } else if (charId === 'nezuko') {
    hairStyle = 'long_wild';
    hairColor = '#18181B';
    outfitStyle = 'haori_checker';
    primaryColor = '#F472B6';
    secondaryColor = '#111827';
    headgear = st.includes('adulta') ? 'horns' : 'none';
  } else if (charId === 'gojo') {
    hairStyle = 'blindfold';
    hairColor = '#F8FAFC';
    outfitStyle = 'jujutsu_uniform';
    primaryColor = '#0F172A';
    secondaryColor = '#38BDF8';
    headgear = 'blindfold';
    hover = true;
  } else if (charId === 'sukuna') {
    hairStyle = 'spiky_naruto';
    hairColor = '#F472B6';
    outfitStyle = 'sage_robe';
    primaryColor = '#F8FAFC';
    secondaryColor = '#991B1B';
    facialMark = 'sukuna';
    hover = true;
  } else if (charId === 'yuji') {
    hairStyle = 'spiky_naruto';
    hairColor = '#FB7185';
    outfitStyle = 'jujutsu_uniform';
    primaryColor = '#1E293B';
    secondaryColor = '#EF4444';
    handItem = 'aura_fist';
  } else if (charId === 'ichigo') {
    hairStyle = 'spiky_saiyan';
    hairColor = '#F97316';
    outfitStyle = 'shihakusho';
    primaryColor = '#0F172A';
    secondaryColor = '#EF4444';
    handItem = 'katana';
    backGear = 'sword';
  } else if (charId === 'aizen') {
    hairStyle = 'kakashi_slant';
    hairColor = '#78350F';
    outfitStyle = 'sage_robe';
    primaryColor = '#F8FAFC';
    secondaryColor = '#A855F7';
    hover = true;
    handItem = 'katana';
  } else if (charId === 'saitama') {
    hairStyle = 'bald';
    outfitStyle = 'hero_suit';
    primaryColor = '#FACC15';
    secondaryColor = '#DC2626';
    backGear = 'cape';
    handItem = 'aura_fist';
  } else if (charId === 'jinwoo') {
    hairStyle = 'short_crop';
    hairColor = '#0F172A';
    outfitStyle = 'shadow_coat';
    primaryColor = '#1E1B4B';
    secondaryColor = '#A855F7';
    handItem = 'katana';
    backGear = 'cape';
    hover = true;
  } else if (charId === 'deku' || charId === 'allmight' || charId === 'bakugo') {
    hairStyle = 'spiky_saiyan';
    hairColor =
      charId === 'deku' ? '#16A34A' : charId === 'bakugo' ? '#FDE047' : '#FACC15';
    outfitStyle = 'hero_suit';
    primaryColor =
      charId === 'deku' ? '#15803D' : charId === 'bakugo' ? '#1E293B' : '#1D4ED8';
    secondaryColor = charId === 'bakugo' ? '#F97316' : '#EF4444';
    handItem = 'aura_fist';
  } else if (charId === 'denji') {
    hairStyle = 'spiky_naruto';
    hairColor = '#FACC15';
    outfitStyle = 'suit_dark';
    primaryColor = '#F8FAFC';
    secondaryColor = '#DC2626';
    backGear = st.includes('motosierra') || st.includes('infierno') ? 'chainsaw' : 'none';
    handItem = 'katana';
  } else if (charId === 'hisoka') {
    hairStyle = 'spiky_saiyan';
    hairColor = '#EC4899';
    outfitStyle = 'sage_robe';
    primaryColor = '#F8FAFC';
    secondaryColor = '#EC4899';
    handItem = 'cards';
  } else if (charId === 'levi' || charId === 'mikasa' || charId === 'eren') {
    hairStyle = charId === 'mikasa' ? 'bob_cut' : 'short_crop';
    hairColor = '#18181B';
    outfitStyle = 'survey_corps';
    primaryColor = '#15803D';
    secondaryColor = '#78350F';
    backGear = 'dual_swords';
    handItem = 'katana';
  }

  return {
    charId,
    archetype,
    hairStyle,
    hairColor,
    skinColor,
    outfitStyle,
    primaryColor,
    secondaryColor,
    trimColor,
    auraColor: aura,
    headgear,
    backGear,
    handItem,
    hover,
    bobSpeed: archetype === 'ninja' || archetype === 'pirate' ? 8.4 : 6.2,
    bobAmp: hover ? 2.4 : 1.5,
    leanFactor: archetype === 'swordsman' ? 0.22 : 0.15,
    facialMark,
  };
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

export function getTowerBiomeTheme(roomNumber: number): ArenaBiomeTheme {
  const tierIdx = Math.floor((Math.max(1, roomNumber) - 1) / 10);
  const start = tierIdx * 10 + 1;
  const end = start + 9;
  const rangeLabel = `Salas ${start}–${end}`;

  const presets: Omit<ArenaBiomeTheme, 'tierIndex' | 'rangeLabel'>[] = [
    {
      id: 'konoha_forest',
      name: 'Aldea de Konoha y Bosque',
      modifierLabel: 'Tramo 1 · Obstáculos básicos y ninjas tácticos',
      floorBase: '#4B5542',
      floorAlt: '#3F4838',
      tileCrack: 'rgba(17, 24, 15, 0.45)',
      wallTop: '#6B7280',
      wallSide: '#374151',
      wallTrim: '#22C55E',
      accentColor: '#4ADE80',
      portalColor: '#F59E0B',
      portalGlow: '#FDE047',
      gateStyle: 'torii',
      emblemType: 'leaf',
      backdropType: 'konoha_cliff',
      enemySpeedMult: 1.0,
      projSpeedMult: 1.0,
      animePool: ['Naruto', 'Demon Slayer', 'My Hero Academia'],
    },
    {
      id: 'cell_wastelands',
      name: 'Yermo de Namek y Torneo',
      modifierLabel: 'Tramo 2 · +14% vel. enemigos · Láseres de energía',
      floorBase: '#6B5B45',
      floorAlt: '#5C4D3B',
      tileCrack: 'rgba(28, 22, 14, 0.48)',
      wallTop: '#9A8468',
      wallSide: '#574837',
      wallTrim: '#FACC15',
      accentColor: '#FACC15',
      portalColor: '#38BDF8',
      portalGlow: '#BAE6FD',
      gateStyle: 'cell_tech',
      emblemType: 'capsule_z',
      backdropType: 'city_cranes',
      enemySpeedMult: 1.14,
      projSpeedMult: 1.08,
      animePool: ['Dragon Ball', 'One Punch Man', 'Saint Seiya'],
    },
    {
      id: 'wano_grand_line',
      name: 'Grand Line · Marineford & Wano',
      modifierLabel: 'Tramo 3 · +20% ritmo · Oleadas piratas y agua',
      floorBase: '#5C5A52',
      floorAlt: '#4D4C45',
      tileCrack: 'rgba(15, 23, 42, 0.42)',
      wallTop: '#94A3B8',
      wallSide: '#475569',
      wallTrim: '#2DD4BF',
      accentColor: '#2DD4BF',
      portalColor: '#FBBF24',
      portalGlow: '#FEF08A',
      gateStyle: 'marine_fort',
      emblemType: 'pirate_marine',
      backdropType: 'ocean_ships',
      enemySpeedMult: 1.2,
      projSpeedMult: 1.18,
      animePool: ['One Piece', 'Black Clover', 'Hunter x Hunter'],
    },
    {
      id: 'wisteria_infinity',
      name: 'Bosque de Glicinias y Castillo',
      modifierLabel: 'Tramo 4 · +25% proyectiles · Cortes y lava maldita',
      floorBase: '#312A42',
      floorAlt: '#262034',
      tileCrack: 'rgba(9, 7, 16, 0.55)',
      wallTop: '#4C3D63',
      wallSide: '#2A1F3B',
      wallTrim: '#EC4899',
      accentColor: '#F472B6',
      portalColor: '#FB7185',
      portalGlow: '#FBCFE8',
      gateStyle: 'shoji_demon',
      emblemType: 'demon_ward',
      backdropType: 'wisteria_night',
      enemySpeedMult: 1.24,
      projSpeedMult: 1.24,
      animePool: ['Demon Slayer', 'Jujutsu Kaisen', 'Bleach', 'Chainsaw Man'],
    },
    {
      id: 'monarch_valley',
      name: 'Valle del Fin y Palacio Monarca',
      modifierLabel: 'Tramo Élite · Enemigos y jefes al máximo poder',
      floorBase: '#272936',
      floorAlt: '#1D1F2B',
      tileCrack: 'rgba(5, 6, 12, 0.6)',
      wallTop: '#475569',
      wallSide: '#1E293B',
      wallTrim: '#A855F7',
      accentColor: '#C084FC',
      portalColor: '#A855F7',
      portalGlow: '#E9D5FF',
      gateStyle: 'monarch_arch',
      emblemType: 'uchiha_rune',
      backdropType: 'storm_valley',
      enemySpeedMult: 1.28 + Math.min(0.28, Math.max(0, tierIdx - 4) * 0.05),
      projSpeedMult: 1.26 + Math.min(0.26, Math.max(0, tierIdx - 4) * 0.05),
      animePool: ['Solo Leveling', 'Naruto', 'Attack on Titan', 'Fullmetal Alchemist', "JoJo's Bizarre Adv."],
    },
  ];

  const picked = presets[tierIdx % presets.length];
  return {
    tierIndex: tierIdx,
    rangeLabel,
    ...picked,
  };
}

/**
 * Generates rotating obstacles after EVERY single wave (`roomNumber`):
 * - Combines solid `stone` blocks/pillars, slowing `water` pools, and hazardous `lava` fissures.
 * - Guarantees clear central spawn, portal entry, and wide navigable lanes so no fighter gets trapped.
 */
export function buildWaveObstacles(
  roomNumber: number,
  isBossRoom: boolean,
  isRespiteRoom: boolean,
  arenaW = 420,
  arenaH = 560
): ArenaObstacle[] {
  if (isRespiteRoom) {
    return [
      { id: `r${roomNumber}_wL`, kind: 'water', x: 54, y: 158, w: 68, h: 48 },
      { id: `r${roomNumber}_wR`, kind: 'water', x: arenaW - 122, y: 158, w: 68, h: 48 },
    ];
  }

  if (isBossRoom) {
    const tier = Math.floor(roomNumber / 10);
    const hazardKind: ArenaObstacleKind = tier % 2 === 1 ? 'water' : 'lava';
    return [
      { id: `b${roomNumber}_s1`, kind: 'stone', x: 64, y: 210, w: 40, h: 40 },
      { id: `b${roomNumber}_s2`, kind: 'stone', x: arenaW - 104, y: 210, w: 40, h: 40 },
      { id: `b${roomNumber}_h1`, kind: hazardKind, x: 58, y: 332, w: 66, h: 44 },
      { id: `b${roomNumber}_h2`, kind: hazardKind, x: arenaW - 124, y: 332, w: 66, h: 44 },
    ];
  }

  // Rotate cleanly every single wave!
  const pattern = (roomNumber - 1) % 6;
  const tier = Math.floor((roomNumber - 1) / 10);
  const secondaryHazard: ArenaObstacleKind =
    roomNumber % 3 === 0 || tier >= 3 ? 'lava' : 'water';

  if (pattern === 0) {
    // 4 symmetrical stone pillars + central side water pools
    return [
      { id: `w${roomNumber}_1`, kind: 'stone', x: 84, y: 185, w: 40, h: 40 },
      { id: `w${roomNumber}_2`, kind: 'stone', x: arenaW - 124, y: 185, w: 40, h: 40 },
      { id: `w${roomNumber}_3`, kind: 'water', x: 76, y: 318, w: 68, h: 44 },
      { id: `w${roomNumber}_4`, kind: 'water', x: arenaW - 144, y: 318, w: 68, h: 44 },
    ];
  }
  if (pattern === 1) {
    // Twin river bands + tactical corner stones
    return [
      { id: `w${roomNumber}_1`, kind: 'water', x: 42, y: 256, w: 108, h: 44 },
      { id: `w${roomNumber}_2`, kind: 'water', x: arenaW - 150, y: 256, w: 108, h: 44 },
      { id: `w${roomNumber}_3`, kind: 'stone', x: 96, y: 162, w: 38, h: 38 },
      { id: `w${roomNumber}_4`, kind: 'stone', x: arenaW - 134, y: 356, w: 38, h: 38 },
    ];
  }
  if (pattern === 2) {
    // Diagonal magma/water hazards + cover blocks (never blocking center corridor)
    return [
      { id: `w${roomNumber}_1`, kind: secondaryHazard, x: 56, y: 190, w: 72, h: 48 },
      { id: `w${roomNumber}_2`, kind: secondaryHazard, x: arenaW - 128, y: 318, w: 72, h: 48 },
      { id: `w${roomNumber}_3`, kind: 'stone', x: arenaW - 124, y: 190, w: 42, h: 42 },
      { id: `w${roomNumber}_4`, kind: 'stone', x: 82, y: 322, w: 42, h: 42 },
    ];
  }
  if (pattern === 3) {
    // Central stone barricade + flanking shallow water & lava pockets
    return [
      { id: `w${roomNumber}_1`, kind: 'stone', x: arenaW / 2 - 44, y: 254, w: 88, h: 34 },
      { id: `w${roomNumber}_2`, kind: 'water', x: 50, y: 248, w: 60, h: 52 },
      { id: `w${roomNumber}_3`, kind: secondaryHazard, x: arenaW - 110, y: 248, w: 60, h: 52 },
    ];
  }
  if (pattern === 4) {
    // Staggered stone walls + central-offset lava/water pools
    return [
      { id: `w${roomNumber}_1`, kind: 'stone', x: 92, y: 180, w: 36, h: 68 },
      { id: `w${roomNumber}_2`, kind: 'stone', x: arenaW - 128, y: 286, w: 36, h: 68 },
      { id: `w${roomNumber}_3`, kind: 'lava', x: arenaW - 142, y: 184, w: 74, h: 44 },
      { id: `w${roomNumber}_4`, kind: 'water', x: 68, y: 314, w: 74, h: 44 },
    ];
  }
  // pattern === 5: Twin vertical hazards + center-split pillars
  return [
    { id: `w${roomNumber}_1`, kind: 'stone', x: 100, y: 256, w: 42, h: 42 },
    { id: `w${roomNumber}_2`, kind: 'stone', x: arenaW - 142, y: 256, w: 42, h: 42 },
    { id: `w${roomNumber}_3`, kind: 'lava', x: 54, y: 172, w: 66, h: 40 },
    { id: `w${roomNumber}_4`, kind: 'lava', x: arenaW - 120, y: 344, w: 66, h: 40 },
  ];
}

export function computeWaveEnemyStats(roomNumber: number, isBoss: boolean): {
  hp: number;
  atk: number;
  enemyCount: number;
  speedScale: number;
  bossVsNormalHpRatio: number;
} {
  const room = Math.max(1, Math.floor(roomNumber));
  // Progressive per-wave normal enemy baseline
  const normalHp = Math.round(54 + room * 16 + Math.pow(room, 1.24) * 3.2);
  const normalAtk = Math.round(11 + room * 0.95);
  const enemyCount = isBoss ? 1 : Math.min(7, 3 + Math.floor((room - 1) / 3));
  const speedScale = 1 + Math.min(0.65, (room - 1) * 0.022);

  if (!isBoss) {
    return {
      hp: normalHp,
      atk: normalAtk,
      enemyCount,
      speedScale,
      bossVsNormalHpRatio: 1,
    };
  }

  // Boss is explicitly ~10x harder than a normal wave enemy in HP + formidable ATK
  const bossHp = Math.round(normalHp * 10.5);
  const bossAtk = Math.round(normalAtk * 2.1);
  return {
    hp: bossHp,
    atk: bossAtk,
    enemyCount: 1,
    speedScale: speedScale * 1.15,
    bossVsNormalHpRatio: Number((bossHp / Math.max(1, normalHp)).toFixed(2)),
  };
}
