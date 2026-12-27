import * as THREE from 'three';
import type {
  ChibiEyeShape,
  ChibiFacialMark,
  ChibiVisualProfile,
} from '../data/roomVisualCatalog';

export type FaceAtlasExpression =
  | 'idle'
  | 'charging'
  | 'attack'
  | 'special'
  | 'hurt'
  | 'ko'
  | 'victory';

export type CharacterFaceEyeStyle =
  | 'goku_base_toriyama'
  | 'goku_ssj_toriyama'
  | 'goku_ssj3_ridge'
  | 'vegeta_prince'
  | 'gohan_sharp'
  | 'trunks_cool'
  | 'piccolo_namek'
  | 'freezer_emperor'
  | 'cell_bio'
  | 'buu_sleepy'
  | 'buu_maniac'
  | 'naruto_fox'
  | 'sasuke_uchiha'
  | 'itachi_uchiha'
  | 'kakashi_lazy'
  | 'rocklee_bold'
  | 'gaara_desert'
  | 'luffy_oda'
  | 'zoro_ronin'
  | 'sanji_swirl'
  | 'chopper_star'
  | 'tanjiro_ufotable'
  | 'nezuko_cute'
  | 'rengoku_blaze'
  | 'zenitsu_soft'
  | 'gojo_sixeyes'
  | 'sukuna_king'
  | 'allmight_hero'
  | 'deku_mha'
  | 'bakugo_mha'
  | 'todoroki_mha'
  | 'levi_aot'
  | 'ichigo_bleach'
  | 'saitama_opm'
  | 'jinwoo_monarch'
  | 'shonen_bold'
  | 'kawaii_big'
  | 'mature_cool';

export type CharacterFaceBrowStyle =
  | 'none_ssj3'
  | 'none'
  | 'goku_base_arch'
  | 'saiyan_gold_lock'
  | 'vegeta_spike'
  | 'piccolo_ridge'
  | 'naruto_arch'
  | 'caterpillar'
  | 'rengoku_flame'
  | 'slim_katana'
  | 'stoic_flat'
  | 'soft_curved'
  | 'villain_v'
  | 'sanji_curl'
  | 'deku_fluff'
  | 'zenitsu_worry'
  | 'hero_bold';

export type CharacterFaceMouthStyle =
  | 'goku_smile'
  | 'dbz_serious'
  | 'dbz_grit'
  | 'vegeta_smirk'
  | 'freezer_lips'
  | 'buu_goofy'
  | 'maniac_teeth'
  | 'naruto_grin'
  | 'stoic_flat'
  | 'd_grin'
  | 'shark_smirk'
  | 'allmight_smile'
  | 'gentle_smile'
  | 'frown_intense'
  | 'cat_w'
  | 'poker_line'
  | 'demon_fang';

export type CharacterFaceIrisStyle =
  | 'dbz_solid'
  | 'obsidian_dot'
  | 'naruto_sapphire'
  | 'sharingan'
  | 'rinnegan'
  | 'byakugan'
  | 'six_eyes'
  | 'sage_bar'
  | 'kurama_slit'
  | 'sage_kurama_cross'
  | 'ring_contract'
  | 'cat_slit'
  | 'ring_flame'
  | 'jewel_gradient'
  | 'power_cross'
  | 'demon_glow'
  | 'shonen_rich'
  | 'tiny_dot';

export type CharacterFaceFixedMark =
  | 'naruto_whiskers'
  | 'luffy_scar'
  | 'zoro_eye_scar'
  | 'tanjiro_scar'
  | 'ssj3_brow_ridge'
  | 'majin_m'
  | 'shaolin_dots'
  | 'third_eye'
  | 'byakugo_diamond'
  | 'gaara_kanji'
  | 'gaara_rings'
  | 'itachi_tears'
  | 'sukuna_marks'
  | 'todoroki_burn'
  | 'freezer_liner'
  | 'cell_lines'
  | 'piccolo_brow_lines'
  | 'levi_undereye'
  | 'allmight_shadow'
  | 'kakashi_mask'
  | 'kakashi_scar'
  | 'inumaki_seal'
  | 'saitama_cheek_line'
  | 'sanji_swirl'
  | 'hawks_mark'
  | 'shanks_scar'
  | 'sanemi_scars'
  | 'tengen_tattoo'
  | 'freckles'
  | 'mitsuri_moles'
  | 'sage_eyeshadow'
  | 'bakugo_glare'
  | 'rengoku_flare'
  | 'muichiro_mist'
  | 'kirishima_scar'
  | 'endeavor_flame_mask'
  | 'buu_cheeks'
  | 'widow_shadow'
  | 'naruto_bridge_shadow'
  | 'hisoka_paint'
  | 'kenpachi_scar'
  | 'renji_tattoos'
  | 'quincy_glasses';

export interface CharacterFaceProfile {
  id: string;
  eyeStyle: CharacterFaceEyeStyle;
  browStyle: CharacterFaceBrowStyle;
  mouthStyle: CharacterFaceMouthStyle;
  irisStyle: CharacterFaceIrisStyle;
  irisColorOverride?: string;
  leftIrisColorOverride?: string;
  rightIrisColorOverride?: string;
  scleraColor?: string;
  browColorOverride?: string;
  browOutlineColor?: string;
  lashWeight: number;
  eyeSizeScale: [number, number];
  eyeSpreadScale: number;
  eyeYOffset: number;
  noseStyle: 'anime_v' | 'dbz_notch' | 'dot' | 'shadow_line' | 'none';
  fixedMarks?: CharacterFaceFixedMark[];
  blush?: boolean;
  closedLeftEyeScar?: boolean;
  headbandShadeHint?: boolean;
  skinTintBoost?: string;
  mouthColor?: string;
}

/**
 * Registro oficial de perfiles faciales distintos por personaje (atlas 512x512).
 * Ningún arquetipo principal comparte silueta de ojos, cejas, iris ni boca genérica.
 */
export const characterFaceProfiles: Record<string, CharacterFaceProfile> = {
  // ---- Dragon Ball Z / Super ----
  goku: {
    id: 'goku',
    eyeStyle: 'goku_base_toriyama',
    browStyle: 'goku_base_arch',
    mouthStyle: 'goku_smile',
    irisStyle: 'obsidian_dot',
    irisColorOverride: '#0B0F18',
    browColorOverride: '#0B0F18',
    lashWeight: 1.18,
    eyeSizeScale: [1.04, 1.08],
    eyeSpreadScale: 0.96,
    eyeYOffset: -4,
    noseStyle: 'dbz_notch',
  },
  goku_ssj: {
    id: 'goku_ssj',
    eyeStyle: 'goku_ssj_toriyama',
    browStyle: 'saiyan_gold_lock',
    mouthStyle: 'dbz_serious',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#10B981',
    browColorOverride: '#FACC15',
    browOutlineColor: '#0F172A',
    lashWeight: 1.32,
    eyeSizeScale: [1.08, 0.98],
    eyeSpreadScale: 0.95,
    eyeYOffset: 2,
    noseStyle: 'dbz_notch',
  },
  goku_ssj3: {
    id: 'goku_ssj3',
    eyeStyle: 'goku_ssj3_ridge',
    browStyle: 'none_ssj3',
    mouthStyle: 'dbz_grit',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#10B981',
    lashWeight: 1.4,
    eyeSizeScale: [1.08, 0.92],
    eyeSpreadScale: 0.93,
    eyeYOffset: 10,
    noseStyle: 'dbz_notch',
    fixedMarks: ['ssj3_brow_ridge'],
  },
  vegeta: {
    id: 'vegeta',
    eyeStyle: 'vegeta_prince',
    browStyle: 'vegeta_spike',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'obsidian_dot',
    irisColorOverride: '#090D16',
    browColorOverride: '#090D16',
    lashWeight: 1.28,
    eyeSizeScale: [1.04, 0.92],
    eyeSpreadScale: 0.95,
    eyeYOffset: 4,
    noseStyle: 'dbz_notch',
    fixedMarks: ['widow_shadow'],
  },
  gohan: {
    id: 'gohan',
    eyeStyle: 'gohan_sharp',
    browStyle: 'hero_bold',
    mouthStyle: 'dbz_serious',
    irisStyle: 'obsidian_dot',
    irisColorOverride: '#0F172A',
    browColorOverride: '#0F172A',
    lashWeight: 1.2,
    eyeSizeScale: [1.05, 1.0],
    eyeSpreadScale: 0.96,
    eyeYOffset: 0,
    noseStyle: 'dbz_notch',
  },
  trunks: {
    id: 'trunks',
    eyeStyle: 'trunks_cool',
    browStyle: 'slim_katana',
    mouthStyle: 'stoic_flat',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#0284C7',
    browColorOverride: '#6D28D9',
    browOutlineColor: '#1E1B4B',
    lashWeight: 1.2,
    eyeSizeScale: [1.04, 0.94],
    eyeSpreadScale: 0.97,
    eyeYOffset: 2,
    noseStyle: 'dbz_notch',
  },
  piccolo: {
    id: 'piccolo',
    eyeStyle: 'piccolo_namek',
    browStyle: 'piccolo_ridge',
    mouthStyle: 'frown_intense',
    irisStyle: 'obsidian_dot',
    irisColorOverride: '#052E16',
    browColorOverride: '#14532D',
    lashWeight: 1.28,
    eyeSizeScale: [1.06, 0.9],
    eyeSpreadScale: 0.95,
    eyeYOffset: 6,
    noseStyle: 'dbz_notch',
    fixedMarks: ['piccolo_brow_lines'],
  },
  freezer: {
    id: 'freezer',
    eyeStyle: 'freezer_emperor',
    browStyle: 'villain_v',
    mouthStyle: 'freezer_lips',
    irisStyle: 'cat_slit',
    irisColorOverride: '#DC2626',
    browColorOverride: '#581C87',
    browOutlineColor: '#1E1B4B',
    lashWeight: 1.24,
    eyeSizeScale: [1.04, 0.92],
    eyeSpreadScale: 0.98,
    eyeYOffset: 4,
    noseStyle: 'shadow_line',
    fixedMarks: ['freezer_liner'],
  },
  cell: {
    id: 'cell',
    eyeStyle: 'cell_bio',
    browStyle: 'villain_v',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'cat_slit',
    irisColorOverride: '#DB2777',
    browColorOverride: '#1E1B4B',
    lashWeight: 1.26,
    eyeSizeScale: [1.08, 0.9],
    eyeSpreadScale: 0.96,
    eyeYOffset: 4,
    noseStyle: 'shadow_line',
    fixedMarks: ['cell_lines'],
  },
  buu_fat: {
    id: 'buu_fat',
    eyeStyle: 'buu_sleepy',
    browStyle: 'none',
    mouthStyle: 'buu_goofy',
    irisStyle: 'tiny_dot',
    irisColorOverride: '#111827',
    lashWeight: 1.28,
    eyeSizeScale: [1.02, 0.84],
    eyeSpreadScale: 1.06,
    eyeYOffset: 4,
    noseStyle: 'none',
    fixedMarks: ['buu_cheeks'],
  },
  buu_evil: {
    id: 'buu_evil',
    eyeStyle: 'buu_maniac',
    browStyle: 'villain_v',
    mouthStyle: 'maniac_teeth',
    irisStyle: 'demon_glow',
    scleraColor: '#0F0A18',
    irisColorOverride: '#EF4444',
    browColorOverride: '#831843',
    lashWeight: 1.32,
    eyeSizeScale: [1.08, 0.82],
    eyeSpreadScale: 0.98,
    eyeYOffset: 4,
    noseStyle: 'none',
  },
  broly: {
    id: 'broly',
    eyeStyle: 'goku_ssj_toriyama',
    browStyle: 'vegeta_spike',
    mouthStyle: 'dbz_grit',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#84CC16',
    browColorOverride: '#14532D',
    lashWeight: 1.34,
    eyeSizeScale: [1.1, 0.88],
    eyeSpreadScale: 0.94,
    eyeYOffset: 6,
    noseStyle: 'dbz_notch',
  },
  krilin: {
    id: 'krilin',
    eyeStyle: 'luffy_oda',
    browStyle: 'goku_base_arch',
    mouthStyle: 'goku_smile',
    irisStyle: 'tiny_dot',
    irisColorOverride: '#111827',
    lashWeight: 1.02,
    eyeSizeScale: [1.04, 1.02],
    eyeSpreadScale: 1.04,
    eyeYOffset: -2,
    noseStyle: 'none',
    fixedMarks: ['shaolin_dots'],
  },
  tenshinhan: {
    id: 'tenshinhan',
    eyeStyle: 'trunks_cool',
    browStyle: 'vegeta_spike',
    mouthStyle: 'dbz_serious',
    irisStyle: 'obsidian_dot',
    lashWeight: 1.18,
    eyeSizeScale: [1.02, 0.92],
    eyeSpreadScale: 0.98,
    eyeYOffset: 4,
    noseStyle: 'dbz_notch',
    fixedMarks: ['third_eye'],
  },
  roshi: {
    id: 'roshi',
    eyeStyle: 'shonen_bold',
    browStyle: 'caterpillar',
    mouthStyle: 'd_grin',
    irisStyle: 'tiny_dot',
    browColorOverride: '#F1F5F9',
    browOutlineColor: '#334155',
    lashWeight: 1.02,
    eyeSizeScale: [0.96, 0.92],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    noseStyle: 'dot',
  },
  a17: {
    id: 'a17',
    eyeStyle: 'trunks_cool',
    browStyle: 'slim_katana',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#0EA5E9',
    lashWeight: 1.16,
    eyeSizeScale: [1.02, 0.92],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'dbz_notch',
  },
  hit: {
    id: 'hit',
    eyeStyle: 'levi_aot',
    browStyle: 'villain_v',
    mouthStyle: 'poker_line',
    irisStyle: 'cat_slit',
    irisColorOverride: '#EF4444',
    browColorOverride: '#4C1D95',
    lashWeight: 1.22,
    eyeSizeScale: [1.04, 0.84],
    eyeSpreadScale: 0.98,
    eyeYOffset: 6,
    noseStyle: 'shadow_line',
  },

  // ---- Naruto / Shippuden ----
  naruto: {
    id: 'naruto',
    eyeStyle: 'naruto_fox',
    browStyle: 'naruto_arch',
    mouthStyle: 'naruto_grin',
    irisStyle: 'naruto_sapphire',
    irisColorOverride: '#0EA5E9',
    browColorOverride: '#FACC15',
    browOutlineColor: '#713F12',
    lashWeight: 1.28,
    eyeSizeScale: [1.1, 1.12],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'dot',
    fixedMarks: ['naruto_whiskers', 'naruto_bridge_shadow'],
    headbandShadeHint: true,
  },
  boruto: {
    id: 'boruto',
    eyeStyle: 'naruto_fox',
    browStyle: 'naruto_arch',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'naruto_sapphire',
    irisColorOverride: '#38BDF8',
    browColorOverride: '#FACC15',
    browOutlineColor: '#713F12',
    lashWeight: 1.22,
    eyeSizeScale: [1.08, 1.06],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'dot',
    fixedMarks: ['naruto_whiskers'],
    headbandShadeHint: true,
  },
  minato: {
    id: 'minato',
    eyeStyle: 'naruto_fox',
    browStyle: 'naruto_arch',
    mouthStyle: 'gentle_smile',
    irisStyle: 'naruto_sapphire',
    irisColorOverride: '#0284C7',
    browColorOverride: '#FACC15',
    browOutlineColor: '#713F12',
    lashWeight: 1.16,
    eyeSizeScale: [1.06, 1.02],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
    headbandShadeHint: true,
  },
  sasuke: {
    id: 'sasuke',
    eyeStyle: 'sasuke_uchiha',
    browStyle: 'slim_katana',
    mouthStyle: 'stoic_flat',
    irisStyle: 'sharingan',
    irisColorOverride: '#DC2626',
    browColorOverride: '#090D16',
    lashWeight: 1.26,
    eyeSizeScale: [1.06, 0.88],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
  },
  itachi: {
    id: 'itachi',
    eyeStyle: 'itachi_uchiha',
    browStyle: 'slim_katana',
    mouthStyle: 'poker_line',
    irisStyle: 'sharingan',
    irisColorOverride: '#DC2626',
    browColorOverride: '#090D16',
    lashWeight: 1.28,
    eyeSizeScale: [1.04, 0.88],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
    fixedMarks: ['itachi_tears'],
  },
  madara: {
    id: 'madara',
    eyeStyle: 'sasuke_uchiha',
    browStyle: 'vegeta_spike',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'sharingan',
    irisColorOverride: '#DC2626',
    lashWeight: 1.32,
    eyeSizeScale: [1.08, 0.86],
    eyeSpreadScale: 0.96,
    eyeYOffset: 4,
    noseStyle: 'anime_v',
  },
  obito: {
    id: 'obito',
    eyeStyle: 'sasuke_uchiha',
    browStyle: 'hero_bold',
    mouthStyle: 'dbz_serious',
    irisStyle: 'sharingan',
    lashWeight: 1.2,
    eyeSizeScale: [1.05, 0.92],
    eyeSpreadScale: 0.97,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
  },
  sakura: {
    id: 'sakura',
    eyeStyle: 'kawaii_big',
    browStyle: 'soft_curved',
    mouthStyle: 'gentle_smile',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#10B981',
    browColorOverride: '#DB2777',
    browOutlineColor: '#831843',
    lashWeight: 1.32,
    eyeSizeScale: [1.1, 1.12],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    blush: true,
    noseStyle: 'dot',
    fixedMarks: ['byakugo_diamond'],
  },
  kakashi: {
    id: 'kakashi',
    eyeStyle: 'kakashi_lazy',
    browStyle: 'stoic_flat',
    mouthStyle: 'poker_line',
    irisStyle: 'sharingan',
    browColorOverride: '#CBD5E1',
    browOutlineColor: '#334155',
    lashWeight: 1.24,
    eyeSizeScale: [1.06, 0.86],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'none',
    fixedMarks: ['kakashi_mask', 'kakashi_scar'],
    headbandShadeHint: true,
  },
  rocklee: {
    id: 'rocklee',
    eyeStyle: 'rocklee_bold',
    browStyle: 'caterpillar',
    mouthStyle: 'naruto_grin',
    irisStyle: 'tiny_dot',
    browColorOverride: '#090D16',
    lashWeight: 1.18,
    eyeSizeScale: [1.1, 1.12],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    noseStyle: 'dot',
  },
  guy: {
    id: 'guy',
    eyeStyle: 'rocklee_bold',
    browStyle: 'caterpillar',
    mouthStyle: 'allmight_smile',
    irisStyle: 'tiny_dot',
    browColorOverride: '#090D16',
    lashWeight: 1.22,
    eyeSizeScale: [1.08, 1.08],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
  },
  gaara: {
    id: 'gaara',
    eyeStyle: 'gaara_desert',
    browStyle: 'none',
    mouthStyle: 'poker_line',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#2DD4BF',
    lashWeight: 1.2,
    eyeSizeScale: [1.04, 0.96],
    eyeSpreadScale: 1.0,
    eyeYOffset: 4,
    noseStyle: 'shadow_line',
    fixedMarks: ['gaara_kanji', 'gaara_rings'],
  },
  jiraiya: {
    id: 'jiraiya',
    eyeStyle: 'shonen_bold',
    browStyle: 'caterpillar',
    mouthStyle: 'naruto_grin',
    irisStyle: 'shonen_rich',
    browColorOverride: '#F1F5F9',
    browOutlineColor: '#475569',
    lashWeight: 1.14,
    eyeSizeScale: [1.02, 0.98],
    eyeSpreadScale: 0.99,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
    fixedMarks: ['itachi_tears'],
  },
  tsunade: {
    id: 'tsunade',
    eyeStyle: 'mature_cool',
    browStyle: 'soft_curved',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#D97706',
    browColorOverride: '#FACC15',
    browOutlineColor: '#713F12',
    lashWeight: 1.24,
    eyeSizeScale: [1.05, 0.98],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    blush: true,
    noseStyle: 'dot',
    fixedMarks: ['byakugo_diamond'],
  },
  shikamaru: {
    id: 'shikamaru',
    eyeStyle: 'levi_aot',
    browStyle: 'stoic_flat',
    mouthStyle: 'poker_line',
    irisStyle: 'obsidian_dot',
    lashWeight: 1.08,
    eyeSizeScale: [1.02, 0.84],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
  },
  neji: {
    id: 'neji',
    eyeStyle: 'mature_cool',
    browStyle: 'slim_katana',
    mouthStyle: 'stoic_flat',
    irisStyle: 'byakugan',
    irisColorOverride: '#E2E8F0',
    lashWeight: 1.18,
    eyeSizeScale: [1.04, 0.92],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
  },

  // ---- One Piece ----
  luffy: {
    id: 'luffy',
    eyeStyle: 'luffy_oda',
    browStyle: 'goku_base_arch',
    mouthStyle: 'd_grin',
    irisStyle: 'tiny_dot',
    irisColorOverride: '#0F172A',
    browColorOverride: '#0F172A',
    lashWeight: 1.18,
    eyeSizeScale: [1.14, 1.16],
    eyeSpreadScale: 0.96,
    eyeYOffset: -2,
    noseStyle: 'dot',
    fixedMarks: ['luffy_scar'],
  },
  zoro: {
    id: 'zoro',
    eyeStyle: 'zoro_ronin',
    browStyle: 'vegeta_spike',
    mouthStyle: 'shark_smirk',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#16A34A',
    browColorOverride: '#16A34A',
    browOutlineColor: '#052E16',
    lashWeight: 1.24,
    eyeSizeScale: [1.06, 0.88],
    eyeSpreadScale: 0.97,
    eyeYOffset: 4,
    closedLeftEyeScar: true,
    noseStyle: 'anime_v',
    fixedMarks: ['zoro_eye_scar'],
  },
  sanji: {
    id: 'sanji',
    eyeStyle: 'sanji_swirl',
    browStyle: 'sanji_curl',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'naruto_sapphire',
    irisColorOverride: '#0284C7',
    browColorOverride: '#FACC15',
    browOutlineColor: '#713F12',
    lashWeight: 1.18,
    eyeSizeScale: [1.02, 0.92],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
    fixedMarks: ['sanji_swirl'],
  },
  nami: {
    id: 'nami',
    eyeStyle: 'kawaii_big',
    browStyle: 'soft_curved',
    mouthStyle: 'cat_w',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#EA580C',
    browColorOverride: '#F97316',
    browOutlineColor: '#7C2D12',
    lashWeight: 1.32,
    eyeSizeScale: [1.1, 1.12],
    eyeSpreadScale: 0.99,
    eyeYOffset: 2,
    blush: true,
    noseStyle: 'dot',
  },
  usopp: {
    id: 'usopp',
    eyeStyle: 'luffy_oda',
    browStyle: 'goku_base_arch',
    mouthStyle: 'naruto_grin',
    irisStyle: 'tiny_dot',
    lashWeight: 1.12,
    eyeSizeScale: [1.1, 1.1],
    eyeSpreadScale: 1.0,
    eyeYOffset: 0,
    noseStyle: 'none',
  },
  robin: {
    id: 'robin',
    eyeStyle: 'mature_cool',
    browStyle: 'soft_curved',
    mouthStyle: 'gentle_smile',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#1D4ED8',
    lashWeight: 1.26,
    eyeSizeScale: [1.06, 0.98],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    noseStyle: 'shadow_line',
  },
  franky: {
    id: 'franky',
    eyeStyle: 'goku_ssj_toriyama',
    browStyle: 'caterpillar',
    mouthStyle: 'allmight_smile',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#0EA5E9',
    browColorOverride: '#0284C7',
    browOutlineColor: '#0C4A6E',
    lashWeight: 1.24,
    eyeSizeScale: [1.04, 0.92],
    eyeSpreadScale: 1.0,
    eyeYOffset: 4,
    noseStyle: 'shadow_line',
  },
  brook: {
    id: 'brook',
    eyeStyle: 'buu_maniac',
    browStyle: 'none',
    mouthStyle: 'allmight_smile',
    irisStyle: 'tiny_dot',
    scleraColor: '#090D16',
    irisColorOverride: '#F8FAFC',
    lashWeight: 1.2,
    eyeSizeScale: [1.04, 1.04],
    eyeSpreadScale: 1.02,
    eyeYOffset: 2,
    noseStyle: 'none',
  },
  jinbe: {
    id: 'jinbe',
    eyeStyle: 'piccolo_namek',
    browStyle: 'rengoku_flame',
    mouthStyle: 'shark_smirk',
    irisStyle: 'obsidian_dot',
    browColorOverride: '#1E293B',
    lashWeight: 1.26,
    eyeSizeScale: [1.04, 0.9],
    eyeSpreadScale: 1.0,
    eyeYOffset: 4,
    noseStyle: 'shadow_line',
  },
  shanks: {
    id: 'shanks',
    eyeStyle: 'mature_cool',
    browStyle: 'hero_bold',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'obsidian_dot',
    browColorOverride: '#991B1B',
    browOutlineColor: '#450A0A',
    lashWeight: 1.2,
    eyeSizeScale: [1.04, 0.94],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
    fixedMarks: ['shanks_scar'],
  },
  ace: {
    id: 'ace',
    eyeStyle: 'shonen_bold',
    browStyle: 'hero_bold',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'obsidian_dot',
    lashWeight: 1.18,
    eyeSizeScale: [1.04, 1.0],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
    fixedMarks: ['freckles'],
  },
  law: {
    id: 'law',
    eyeStyle: 'levi_aot',
    browStyle: 'slim_katana',
    mouthStyle: 'stoic_flat',
    irisStyle: 'shonen_rich',
    irisColorOverride: '#F59E0B',
    lashWeight: 1.24,
    eyeSizeScale: [1.04, 0.9],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
    fixedMarks: ['levi_undereye'],
  },
  chopper: {
    id: 'chopper',
    eyeStyle: 'chopper_star',
    browStyle: 'soft_curved',
    mouthStyle: 'cat_w',
    irisStyle: 'tiny_dot',
    lashWeight: 1.08,
    eyeSizeScale: [1.14, 1.16],
    eyeSpreadScale: 1.0,
    eyeYOffset: -2,
    blush: true,
    noseStyle: 'none',
  },

  // ---- Demon Slayer ----
  tanjiro: {
    id: 'tanjiro',
    eyeStyle: 'tanjiro_ufotable',
    browStyle: 'hero_bold',
    mouthStyle: 'gentle_smile',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#991B1B',
    browColorOverride: '#7F1D1D',
    browOutlineColor: '#450A0A',
    lashWeight: 1.28,
    eyeSizeScale: [1.08, 1.08],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'dot',
    fixedMarks: ['tanjiro_scar'],
  },
  nezuko: {
    id: 'nezuko',
    eyeStyle: 'nezuko_cute',
    browStyle: 'soft_curved',
    mouthStyle: 'cat_w',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#F472B6',
    lashWeight: 1.32,
    eyeSizeScale: [1.12, 1.14],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    blush: true,
    noseStyle: 'dot',
  },
  zenitsu: {
    id: 'zenitsu',
    eyeStyle: 'zenitsu_soft',
    browStyle: 'zenitsu_worry',
    mouthStyle: 'naruto_grin',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#F59E0B',
    browColorOverride: '#FACC15',
    browOutlineColor: '#78350F',
    lashWeight: 1.2,
    eyeSizeScale: [1.08, 1.08],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'dot',
  },
  inosuke: {
    id: 'inosuke',
    eyeStyle: 'kawaii_big',
    browStyle: 'slim_katana',
    mouthStyle: 'shark_smirk',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#10B981',
    lashWeight: 1.32,
    eyeSizeScale: [1.08, 1.06],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'dot',
  },
  giyu: {
    id: 'giyu',
    eyeStyle: 'levi_aot',
    browStyle: 'stoic_flat',
    mouthStyle: 'poker_line',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#1D4ED8',
    lashWeight: 1.2,
    eyeSizeScale: [1.04, 0.94],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
  },
  rengoku: {
    id: 'rengoku',
    eyeStyle: 'rengoku_blaze',
    browStyle: 'rengoku_flame',
    mouthStyle: 'd_grin',
    irisStyle: 'ring_flame',
    irisColorOverride: '#EF4444',
    browColorOverride: '#1E293B',
    browOutlineColor: '#DC2626',
    lashWeight: 1.3,
    eyeSizeScale: [1.12, 1.14],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
    fixedMarks: ['rengoku_flare'],
  },
  tengen: {
    id: 'tengen',
    eyeStyle: 'tanjiro_ufotable',
    browStyle: 'vegeta_spike',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#EC4899',
    browColorOverride: '#F1F5F9',
    browOutlineColor: '#334155',
    lashWeight: 1.28,
    eyeSizeScale: [1.06, 0.98],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
    fixedMarks: ['tengen_tattoo'],
  },
  muichiro: {
    id: 'muichiro',
    eyeStyle: 'levi_aot',
    browStyle: 'soft_curved',
    mouthStyle: 'poker_line',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#2DD4BF',
    lashWeight: 1.18,
    eyeSizeScale: [1.06, 1.0],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    noseStyle: 'dot',
    fixedMarks: ['muichiro_mist'],
  },
  mitsuri: {
    id: 'mitsuri',
    eyeStyle: 'nezuko_cute',
    browStyle: 'soft_curved',
    mouthStyle: 'd_grin',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#84CC16',
    browColorOverride: '#EC4899',
    browOutlineColor: '#831843',
    lashWeight: 1.34,
    eyeSizeScale: [1.1, 1.12],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    blush: true,
    noseStyle: 'dot',
    fixedMarks: ['mitsuri_moles'],
  },
  shinobu: {
    id: 'shinobu',
    eyeStyle: 'nezuko_cute',
    browStyle: 'slim_katana',
    mouthStyle: 'gentle_smile',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#7C3AED',
    lashWeight: 1.3,
    eyeSizeScale: [1.06, 1.06],
    eyeSpreadScale: 0.99,
    eyeYOffset: 2,
    noseStyle: 'dot',
  },
  sanemi: {
    id: 'sanemi',
    eyeStyle: 'bakugo_mha',
    browStyle: 'vegeta_spike',
    mouthStyle: 'maniac_teeth',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#94A3B8',
    browColorOverride: '#F1F5F9',
    browOutlineColor: '#334155',
    lashWeight: 1.28,
    eyeSizeScale: [1.08, 0.94],
    eyeSpreadScale: 0.96,
    eyeYOffset: 4,
    noseStyle: 'anime_v',
    fixedMarks: ['sanemi_scars'],
  },
  gyomei: {
    id: 'gyomei',
    eyeStyle: 'gaara_desert',
    browStyle: 'caterpillar',
    mouthStyle: 'stoic_flat',
    irisStyle: 'byakugan',
    scleraColor: '#F1F5F9',
    browColorOverride: '#0F172A',
    lashWeight: 1.2,
    eyeSizeScale: [1.04, 0.92],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    noseStyle: 'shadow_line',
  },

  // ---- Jujutsu Kaisen ----
  gojo: {
    id: 'gojo',
    eyeStyle: 'gojo_sixeyes',
    browStyle: 'slim_katana',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'six_eyes',
    irisColorOverride: '#38BDF8',
    browColorOverride: '#F8FAFC',
    browOutlineColor: '#334155',
    lashWeight: 1.34,
    eyeSizeScale: [1.1, 1.06],
    eyeSpreadScale: 0.98,
    eyeYOffset: 0,
    noseStyle: 'shadow_line',
  },
  yuji: {
    id: 'yuji',
    eyeStyle: 'shonen_bold',
    browStyle: 'hero_bold',
    mouthStyle: 'naruto_grin',
    irisStyle: 'shonen_rich',
    irisColorOverride: '#D97706',
    lashWeight: 1.2,
    eyeSizeScale: [1.06, 1.04],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
  },
  megumi: {
    id: 'megumi',
    eyeStyle: 'sasuke_uchiha',
    browStyle: 'slim_katana',
    mouthStyle: 'stoic_flat',
    irisStyle: 'shonen_rich',
    irisColorOverride: '#0369A1',
    lashWeight: 1.2,
    eyeSizeScale: [1.04, 0.9],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
  },
  nobara: {
    id: 'nobara',
    eyeStyle: 'tanjiro_ufotable',
    browStyle: 'hero_bold',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#D97706',
    browColorOverride: '#9A3412',
    lashWeight: 1.28,
    eyeSizeScale: [1.06, 1.02],
    eyeSpreadScale: 0.99,
    eyeYOffset: 2,
    blush: true,
    noseStyle: 'dot',
  },
  yuta: {
    id: 'yuta',
    eyeStyle: 'levi_aot',
    browStyle: 'soft_curved',
    mouthStyle: 'gentle_smile',
    irisStyle: 'shonen_rich',
    irisColorOverride: '#1E3A8A',
    lashWeight: 1.18,
    eyeSizeScale: [1.04, 0.94],
    eyeSpreadScale: 0.99,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
    fixedMarks: ['levi_undereye'],
  },
  maki: {
    id: 'maki',
    eyeStyle: 'zoro_ronin',
    browStyle: 'slim_katana',
    mouthStyle: 'shark_smirk',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#D97706',
    browColorOverride: '#166534',
    lashWeight: 1.24,
    eyeSizeScale: [1.04, 0.9],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
  },
  nanami: {
    id: 'nanami',
    eyeStyle: 'trunks_cool',
    browStyle: 'stoic_flat',
    mouthStyle: 'poker_line',
    irisStyle: 'obsidian_dot',
    browColorOverride: '#FACC15',
    browOutlineColor: '#713F12',
    lashWeight: 1.16,
    eyeSizeScale: [1.0, 0.88],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    noseStyle: 'shadow_line',
  },
  todo: {
    id: 'todo',
    eyeStyle: 'piccolo_namek',
    browStyle: 'caterpillar',
    mouthStyle: 'allmight_smile',
    irisStyle: 'obsidian_dot',
    lashWeight: 1.24,
    eyeSizeScale: [1.02, 0.88],
    eyeSpreadScale: 1.0,
    eyeYOffset: 4,
    noseStyle: 'shadow_line',
    fixedMarks: ['sanemi_scars'],
  },
  sukuna: {
    id: 'sukuna',
    eyeStyle: 'sukuna_king',
    browStyle: 'villain_v',
    mouthStyle: 'demon_fang',
    irisStyle: 'demon_glow',
    irisColorOverride: '#EF4444',
    lashWeight: 1.32,
    eyeSizeScale: [1.08, 0.88],
    eyeSpreadScale: 0.96,
    eyeYOffset: 4,
    noseStyle: 'anime_v',
    fixedMarks: ['sukuna_marks'],
  },
  inumaki: {
    id: 'inumaki',
    eyeStyle: 'mature_cool',
    browStyle: 'stoic_flat',
    mouthStyle: 'poker_line',
    irisStyle: 'shonen_rich',
    irisColorOverride: '#7C3AED',
    lashWeight: 1.16,
    eyeSizeScale: [1.02, 0.94],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    noseStyle: 'none',
    fixedMarks: ['inumaki_seal'],
  },

  // ---- My Hero Academia / AOT / Bleach / OPM / Solo Leveling ----
  deku: {
    id: 'deku',
    eyeStyle: 'deku_mha',
    browStyle: 'deku_fluff',
    mouthStyle: 'naruto_grin',
    irisStyle: 'shonen_rich',
    irisColorOverride: '#16A34A',
    browColorOverride: '#16A34A',
    browOutlineColor: '#052E16',
    lashWeight: 1.26,
    eyeSizeScale: [1.12, 1.12],
    eyeSpreadScale: 0.98,
    eyeYOffset: 0,
    noseStyle: 'dot',
    fixedMarks: ['freckles'],
  },
  bakugo: {
    id: 'bakugo',
    eyeStyle: 'bakugo_mha',
    browStyle: 'vegeta_spike',
    mouthStyle: 'maniac_teeth',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#DC2626',
    browColorOverride: '#FACC15',
    browOutlineColor: '#713F12',
    lashWeight: 1.32,
    eyeSizeScale: [1.08, 0.92],
    eyeSpreadScale: 0.95,
    eyeYOffset: 4,
    noseStyle: 'dbz_notch',
    fixedMarks: ['bakugo_glare'],
  },
  todoroki: {
    id: 'todoroki',
    eyeStyle: 'todoroki_mha',
    browStyle: 'slim_katana',
    mouthStyle: 'stoic_flat',
    irisStyle: 'shonen_rich',
    leftIrisColorOverride: '#475569',
    rightIrisColorOverride: '#0EA5E9',
    browColorOverride: '#CBD5E1',
    browOutlineColor: '#334155',
    lashWeight: 1.2,
    eyeSizeScale: [1.05, 0.96],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
    fixedMarks: ['todoroki_burn'],
  },
  allmight: {
    id: 'allmight',
    eyeStyle: 'allmight_hero',
    browStyle: 'hero_bold',
    mouthStyle: 'allmight_smile',
    irisStyle: 'tiny_dot',
    scleraColor: '#0B1120',
    irisColorOverride: '#38BDF8',
    browColorOverride: '#FACC15',
    browOutlineColor: '#0F172A',
    lashWeight: 1.36,
    eyeSizeScale: [1.1, 0.9],
    eyeSpreadScale: 0.96,
    eyeYOffset: 4,
    noseStyle: 'shadow_line',
    fixedMarks: ['allmight_shadow'],
  },
  uraraka: {
    id: 'uraraka',
    eyeStyle: 'kawaii_big',
    browStyle: 'soft_curved',
    mouthStyle: 'd_grin',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#9A3412',
    browColorOverride: '#7C2D12',
    lashWeight: 1.3,
    eyeSizeScale: [1.12, 1.14],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    blush: true,
    noseStyle: 'dot',
  },
  iida: {
    id: 'iida',
    eyeStyle: 'trunks_cool',
    browStyle: 'hero_bold',
    mouthStyle: 'dbz_serious',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#1D4ED8',
    lashWeight: 1.18,
    eyeSizeScale: [1.04, 0.94],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
  },
  kirishima: {
    id: 'kirishima',
    eyeStyle: 'bakugo_mha',
    browStyle: 'hero_bold',
    mouthStyle: 'shark_smirk',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#DC2626',
    browColorOverride: '#DC2626',
    browOutlineColor: '#450A0A',
    lashWeight: 1.24,
    eyeSizeScale: [1.06, 0.96],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'dbz_notch',
    fixedMarks: ['kirishima_scar'],
  },
  endeavor: {
    id: 'endeavor',
    eyeStyle: 'piccolo_namek',
    browStyle: 'rengoku_flame',
    mouthStyle: 'dbz_grit',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#0EA5E9',
    browColorOverride: '#F97316',
    browOutlineColor: '#7C2D12',
    lashWeight: 1.28,
    eyeSizeScale: [1.06, 0.88],
    eyeSpreadScale: 0.98,
    eyeYOffset: 4,
    noseStyle: 'shadow_line',
    fixedMarks: ['endeavor_flame_mask'],
  },
  hawks: {
    id: 'hawks',
    eyeStyle: 'sanji_swirl',
    browStyle: 'slim_katana',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'shonen_rich',
    irisColorOverride: '#F59E0B',
    browColorOverride: '#CA8A04',
    browOutlineColor: '#713F12',
    lashWeight: 1.2,
    eyeSizeScale: [1.04, 0.9],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
    fixedMarks: ['hawks_mark'],
  },
  levi: {
    id: 'levi',
    eyeStyle: 'levi_aot',
    browStyle: 'stoic_flat',
    mouthStyle: 'poker_line',
    irisStyle: 'obsidian_dot',
    irisColorOverride: '#334155',
    lashWeight: 1.3,
    eyeSizeScale: [1.06, 0.84],
    eyeSpreadScale: 1.0,
    eyeYOffset: 4,
    noseStyle: 'shadow_line',
    fixedMarks: ['levi_undereye'],
  },
  eren: {
    id: 'eren',
    eyeStyle: 'shonen_bold',
    browStyle: 'vegeta_spike',
    mouthStyle: 'dbz_serious',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#14B8A6',
    lashWeight: 1.24,
    eyeSizeScale: [1.06, 1.0],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
  },
  mikasa: {
    id: 'mikasa',
    eyeStyle: 'mature_cool',
    browStyle: 'slim_katana',
    mouthStyle: 'stoic_flat',
    irisStyle: 'shonen_rich',
    irisColorOverride: '#334155',
    lashWeight: 1.28,
    eyeSizeScale: [1.04, 0.94],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'dot',
  },
  armin: {
    id: 'armin',
    eyeStyle: 'zenitsu_soft',
    browStyle: 'goku_base_arch',
    mouthStyle: 'gentle_smile',
    irisStyle: 'naruto_sapphire',
    irisColorOverride: '#0EA5E9',
    browColorOverride: '#FACC15',
    browOutlineColor: '#713F12',
    lashWeight: 1.18,
    eyeSizeScale: [1.08, 1.06],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    noseStyle: 'dot',
  },
  erwin: {
    id: 'erwin',
    eyeStyle: 'trunks_cool',
    browStyle: 'caterpillar',
    mouthStyle: 'dbz_serious',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#0284C7',
    browColorOverride: '#FACC15',
    browOutlineColor: '#713F12',
    lashWeight: 1.22,
    eyeSizeScale: [1.04, 0.94],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'shadow_line',
  },
  reiner: {
    id: 'reiner',
    eyeStyle: 'piccolo_namek',
    browStyle: 'hero_bold',
    mouthStyle: 'frown_intense',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#D97706',
    browColorOverride: '#FACC15',
    browOutlineColor: '#713F12',
    lashWeight: 1.2,
    eyeSizeScale: [1.04, 0.92],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'shadow_line',
  },
  annie: {
    id: 'annie',
    eyeStyle: 'levi_aot',
    browStyle: 'stoic_flat',
    mouthStyle: 'poker_line',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#38BDF8',
    browColorOverride: '#FACC15',
    browOutlineColor: '#713F12',
    lashWeight: 1.22,
    eyeSizeScale: [1.04, 0.9],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    noseStyle: 'shadow_line',
  },
  historia: {
    id: 'historia',
    eyeStyle: 'kawaii_big',
    browStyle: 'soft_curved',
    mouthStyle: 'gentle_smile',
    irisStyle: 'naruto_sapphire',
    irisColorOverride: '#38BDF8',
    browColorOverride: '#FACC15',
    browOutlineColor: '#713F12',
    lashWeight: 1.26,
    eyeSizeScale: [1.08, 1.1],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    blush: true,
    noseStyle: 'dot',
  },
  ichigo: {
    id: 'ichigo',
    eyeStyle: 'ichigo_bleach',
    browStyle: 'vegeta_spike',
    mouthStyle: 'frown_intense',
    irisStyle: 'shonen_rich',
    irisColorOverride: '#D97706',
    browColorOverride: '#F97316',
    browOutlineColor: '#7C2D12',
    lashWeight: 1.28,
    eyeSizeScale: [1.08, 0.92],
    eyeSpreadScale: 0.96,
    eyeYOffset: 4,
    noseStyle: 'dbz_notch',
  },
  rukia: {
    id: 'rukia',
    eyeStyle: 'mature_cool',
    browStyle: 'slim_katana',
    mouthStyle: 'stoic_flat',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#6366F1',
    lashWeight: 1.26,
    eyeSizeScale: [1.06, 1.04],
    eyeSpreadScale: 0.99,
    eyeYOffset: 2,
    noseStyle: 'dot',
  },
  renji: {
    id: 'renji',
    eyeStyle: 'ichigo_bleach',
    browStyle: 'rengoku_flame',
    mouthStyle: 'shark_smirk',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#B45309',
    browColorOverride: '#DC2626',
    browOutlineColor: '#450A0A',
    lashWeight: 1.26,
    eyeSizeScale: [1.06, 0.92],
    eyeSpreadScale: 0.98,
    eyeYOffset: 4,
    noseStyle: 'dbz_notch',
    fixedMarks: ['renji_tattoos'],
  },
  byakuya: {
    id: 'byakuya',
    eyeStyle: 'itachi_uchiha',
    browStyle: 'slim_katana',
    mouthStyle: 'poker_line',
    irisStyle: 'obsidian_dot',
    lashWeight: 1.22,
    eyeSizeScale: [1.04, 0.88],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    noseStyle: 'shadow_line',
  },
  toshiro: {
    id: 'toshiro',
    eyeStyle: 'ichigo_bleach',
    browStyle: 'slim_katana',
    mouthStyle: 'frown_intense',
    irisStyle: 'dbz_solid',
    irisColorOverride: '#2DD4BF',
    browColorOverride: '#F1F5F9',
    browOutlineColor: '#334155',
    lashWeight: 1.22,
    eyeSizeScale: [1.04, 0.94],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
  },
  kenpachi: {
    id: 'kenpachi',
    eyeStyle: 'bakugo_mha',
    browStyle: 'none',
    mouthStyle: 'maniac_teeth',
    irisStyle: 'cat_slit',
    irisColorOverride: '#FACC15',
    lashWeight: 1.32,
    eyeSizeScale: [1.06, 0.86],
    eyeSpreadScale: 0.98,
    eyeYOffset: 4,
    noseStyle: 'shadow_line',
    fixedMarks: ['kenpachi_scar'],
  },
  uryu: {
    id: 'uryu',
    eyeStyle: 'mature_cool',
    browStyle: 'slim_katana',
    mouthStyle: 'stoic_flat',
    irisStyle: 'shonen_rich',
    irisColorOverride: '#0284C7',
    lashWeight: 1.16,
    eyeSizeScale: [1.02, 0.9],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
    fixedMarks: ['quincy_glasses'],
  },
  aizen: {
    id: 'aizen',
    eyeStyle: 'itachi_uchiha',
    browStyle: 'soft_curved',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'obsidian_dot',
    irisColorOverride: '#78350F',
    lashWeight: 1.2,
    eyeSizeScale: [1.04, 0.9],
    eyeSpreadScale: 1.0,
    eyeYOffset: 2,
    noseStyle: 'shadow_line',
  },
  gon: {
    id: 'gon',
    eyeStyle: 'luffy_oda',
    browStyle: 'goku_base_arch',
    mouthStyle: 'd_grin',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#84CC16',
    browColorOverride: '#14532D',
    lashWeight: 1.24,
    eyeSizeScale: [1.14, 1.16],
    eyeSpreadScale: 0.98,
    eyeYOffset: 0,
    noseStyle: 'dot',
  },
  saitama: {
    id: 'saitama',
    eyeStyle: 'saitama_opm',
    browStyle: 'stoic_flat',
    mouthStyle: 'poker_line',
    irisStyle: 'tiny_dot',
    lashWeight: 1.0,
    eyeSizeScale: [1.08, 0.88],
    eyeSpreadScale: 0.98,
    eyeYOffset: 4,
    noseStyle: 'shadow_line',
    fixedMarks: ['saitama_cheek_line'],
  },
  jinwoo: {
    id: 'jinwoo',
    eyeStyle: 'jinwoo_monarch',
    browStyle: 'slim_katana',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'demon_glow',
    irisColorOverride: '#38BDF8',
    lashWeight: 1.28,
    eyeSizeScale: [1.08, 0.88],
    eyeSpreadScale: 0.97,
    eyeYOffset: 4,
    noseStyle: 'anime_v',
  },
  // ---- Hunter x Hunter (faltantes en atlas previo) ----
  killua: {
    id: 'killua',
    eyeStyle: 'mature_cool',
    browStyle: 'slim_katana',
    mouthStyle: 'cat_w',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#00D4FF',
    browColorOverride: '#CBD5E1',
    browOutlineColor: '#334155',
    lashWeight: 1.24,
    eyeSizeScale: [1.08, 0.96],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'dot',
  },
  kurapika: {
    id: 'kurapika',
    eyeStyle: 'mature_cool',
    browStyle: 'soft_curved',
    mouthStyle: 'stoic_flat',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#EF4444',
    browColorOverride: '#FACC15',
    browOutlineColor: '#713F12',
    lashWeight: 1.26,
    eyeSizeScale: [1.06, 0.98],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
  },
  leorio: {
    id: 'leorio',
    eyeStyle: 'shonen_bold',
    browStyle: 'hero_bold',
    mouthStyle: 'naruto_grin',
    irisStyle: 'obsidian_dot',
    lashWeight: 1.18,
    eyeSizeScale: [1.04, 0.96],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
  },
  hisoka: {
    id: 'hisoka',
    eyeStyle: 'freezer_emperor',
    browStyle: 'villain_v',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'cat_slit',
    irisColorOverride: '#FACC15',
    browColorOverride: '#EC4899',
    browOutlineColor: '#831843',
    lashWeight: 1.3,
    eyeSizeScale: [1.08, 0.88],
    eyeSpreadScale: 0.97,
    eyeYOffset: 3,
    noseStyle: 'shadow_line',
    fixedMarks: ['hisoka_paint'],
  },
  netero: {
    id: 'netero',
    eyeStyle: 'itachi_uchiha',
    browStyle: 'caterpillar',
    mouthStyle: 'gentle_smile',
    irisStyle: 'obsidian_dot',
    browColorOverride: '#F8FAFC',
    browOutlineColor: '#475569',
    lashWeight: 1.1,
    eyeSizeScale: [1.02, 0.84],
    eyeSpreadScale: 0.99,
    eyeYOffset: 4,
    noseStyle: 'shadow_line',
  },
  // ---- One Punch Man / Chainsaw Man / Black Clover / FMA / Classic ----
  genos: {
    id: 'genos',
    eyeStyle: 'jinwoo_monarch',
    browStyle: 'slim_katana',
    mouthStyle: 'stoic_flat',
    irisStyle: 'demon_glow',
    scleraColor: '#090D16',
    irisColorOverride: '#FACC15',
    browColorOverride: '#FDE047',
    browOutlineColor: '#713F12',
    lashWeight: 1.24,
    eyeSizeScale: [1.06, 0.88],
    eyeSpreadScale: 0.97,
    eyeYOffset: 3,
    noseStyle: 'shadow_line',
  },
  garou: {
    id: 'garou',
    eyeStyle: 'bakugo_mha',
    browStyle: 'vegeta_spike',
    mouthStyle: 'maniac_teeth',
    irisStyle: 'cat_slit',
    irisColorOverride: '#EF4444',
    browColorOverride: '#CBD5E1',
    browOutlineColor: '#334155',
    lashWeight: 1.3,
    eyeSizeScale: [1.08, 0.88],
    eyeSpreadScale: 0.96,
    eyeYOffset: 4,
    noseStyle: 'dbz_notch',
    fixedMarks: ['kakashi_scar'],
  },
  denji: {
    id: 'denji',
    eyeStyle: 'buu_maniac',
    browStyle: 'hero_bold',
    mouthStyle: 'shark_smirk',
    irisStyle: 'ring_contract',
    irisColorOverride: '#F59E0B',
    browColorOverride: '#FACC15',
    browOutlineColor: '#713F12',
    lashWeight: 1.24,
    eyeSizeScale: [1.06, 0.92],
    eyeSpreadScale: 0.97,
    eyeYOffset: 3,
    noseStyle: 'dot',
  },
  aki: {
    id: 'aki',
    eyeStyle: 'levi_aot',
    browStyle: 'slim_katana',
    mouthStyle: 'stoic_flat',
    irisStyle: 'shonen_rich',
    irisColorOverride: '#38BDF8',
    lashWeight: 1.2,
    eyeSizeScale: [1.04, 0.88],
    eyeSpreadScale: 0.98,
    eyeYOffset: 3,
    noseStyle: 'anime_v',
  },
  power: {
    id: 'power',
    eyeStyle: 'buu_maniac',
    browStyle: 'villain_v',
    mouthStyle: 'demon_fang',
    irisStyle: 'power_cross',
    irisColorOverride: '#FACC15',
    browColorOverride: '#FCA5A5',
    browOutlineColor: '#7F1D1D',
    lashWeight: 1.28,
    eyeSizeScale: [1.08, 0.94],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'dot',
  },
  asta: {
    id: 'asta',
    eyeStyle: 'naruto_fox',
    browStyle: 'hero_bold',
    mouthStyle: 'd_grin',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#22C55E',
    browColorOverride: '#CBD5E1',
    browOutlineColor: '#334155',
    lashWeight: 1.26,
    eyeSizeScale: [1.12, 1.1],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    noseStyle: 'dot',
    headbandShadeHint: true,
  },
  yuno: {
    id: 'yuno',
    eyeStyle: 'mature_cool',
    browStyle: 'slim_katana',
    mouthStyle: 'poker_line',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#F59E0B',
    lashWeight: 1.22,
    eyeSizeScale: [1.05, 0.9],
    eyeSpreadScale: 0.98,
    eyeYOffset: 3,
    noseStyle: 'anime_v',
  },
  edward: {
    id: 'edward',
    eyeStyle: 'shonen_bold',
    browStyle: 'vegeta_spike',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'jewel_gradient',
    irisColorOverride: '#F59E0B',
    browColorOverride: '#FACC15',
    browOutlineColor: '#713F12',
    lashWeight: 1.22,
    eyeSizeScale: [1.06, 0.98],
    eyeSpreadScale: 0.97,
    eyeYOffset: 2,
    noseStyle: 'anime_v',
  },
  yusuke: {
    id: 'yusuke',
    eyeStyle: 'goku_ssj_toriyama',
    browStyle: 'hero_bold',
    mouthStyle: 'vegeta_smirk',
    irisStyle: 'obsidian_dot',
    lashWeight: 1.24,
    eyeSizeScale: [1.06, 0.94],
    eyeSpreadScale: 0.97,
    eyeYOffset: 2,
    noseStyle: 'dbz_notch',
  },
  seiya: {
    id: 'seiya',
    eyeStyle: 'shonen_bold',
    browStyle: 'goku_base_arch',
    mouthStyle: 'naruto_grin',
    irisStyle: 'shonen_rich',
    irisColorOverride: '#0284C7',
    browColorOverride: '#78350F',
    browOutlineColor: '#451A03',
    lashWeight: 1.24,
    eyeSizeScale: [1.08, 1.06],
    eyeSpreadScale: 0.97,
    eyeYOffset: 1,
    noseStyle: 'anime_v',
  },
  jotaro: {
    id: 'jotaro',
    eyeStyle: 'piccolo_namek',
    browStyle: 'vegeta_spike',
    mouthStyle: 'dbz_serious',
    irisStyle: 'shonen_rich',
    irisColorOverride: '#14B8A6',
    browColorOverride: '#090D16',
    lashWeight: 1.38,
    eyeSizeScale: [1.08, 0.84],
    eyeSpreadScale: 0.96,
    eyeYOffset: 5,
    noseStyle: 'shadow_line',
    headbandShadeHint: true,
  },
};

function isDarkHex(hex?: string): boolean {
  if (!hex) return true;
  const h = hex.replace('#', '').trim();
  if (h.length < 6) return true;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return true;
  return r * 0.299 + g * 0.587 + b * 0.114 < 78;
}

export function resolveCharacterFaceProfile(
  charId: string,
  stageIndex: number,
  facialMark: ChibiFacialMark,
  eyeShape?: ChibiEyeShape,
  hairColor?: string
): CharacterFaceProfile {
  const id = (charId || '').toLowerCase();
  const lowHair = (hairColor || '').toLowerCase();
  const hairIsTransformed = !isDarkHex(hairColor);
  const isBlond =
    lowHair.includes('facc') ||
    lowHair.includes('fde0') ||
    lowHair.includes('fbbf') ||
    lowHair.includes('eab3') ||
    lowHair.includes('f59e');
  const isBlueHair =
    lowHair.includes('00d4') || lowHair.includes('38bd') || lowHair.includes('2563') || lowHair.includes('0ea5');
  const isWhiteHair =
    lowHair.includes('f8fa') || lowHair.includes('e2e8') || lowHair.includes('cbd5') || lowHair.includes('f1f5');
  const isRedHair =
    lowHair.includes('ff2e') || lowHair.includes('ef44') || lowHair.includes('dc26');
  const isGreenHair =
    lowHair.includes('4ade') || lowHair.includes('22c5') || lowHair.includes('84cc');
  const isPurpleHair =
    lowHair.includes('a855') || lowHair.includes('9333') || lowHair.includes('c084');

  const resolveTransformedBrow = (base: CharacterFaceProfile): Pick<CharacterFaceProfile, 'browColorOverride' | 'browOutlineColor'> => {
    if (isBlond) return { browColorOverride: '#FACC15', browOutlineColor: '#713F12' };
    if (isBlueHair) return { browColorOverride: hairColor || '#0EA5E9', browOutlineColor: '#0C4A6E' };
    if (isWhiteHair) return { browColorOverride: '#F1F5F9', browOutlineColor: '#334155' };
    if (isRedHair) return { browColorOverride: '#EF4444', browOutlineColor: '#7F1D1D' };
    if (isGreenHair) return { browColorOverride: '#4ADE80', browOutlineColor: '#14532D' };
    if (isPurpleHair) return { browColorOverride: '#A855F7', browOutlineColor: '#4C1D95' };
    return { browColorOverride: base.browColorOverride, browOutlineColor: base.browOutlineColor };
  };

  if (id === 'goku') {
    if (facialMark === 'no_brow_ssj3') return characterFaceProfiles.goku_ssj3;
    // Ultra Instinct Sign mantiene pelo oscuro pero ojos serenos plateados
    if (eyeShape === 'cool' && !hairIsTransformed) {
      return {
        ...characterFaceProfiles.goku_ssj,
        id: 'goku_ui_sign',
        mouthStyle: 'stoic_flat',
        browColorOverride: '#0B0F18',
        browOutlineColor: undefined,
        irisColorOverride: undefined,
        irisStyle: 'demon_glow',
      };
    }
    // Kaioken mantiene pelo y cejas negras con mirada feroz (NO SSJ amarillo!)
    if (!hairIsTransformed) {
      if (eyeShape === 'fierce' && stageIndex > 0) {
        return {
          ...characterFaceProfiles.goku,
          id: 'goku_kaioken',
          eyeStyle: 'goku_ssj_toriyama',
          mouthStyle: 'dbz_serious',
        };
      }
      return characterFaceProfiles.goku;
    }
    const browPatch = resolveTransformedBrow(characterFaceProfiles.goku_ssj);
    return {
      ...characterFaceProfiles.goku_ssj,
      id: isWhiteHair ? 'goku_mui' : isBlueHair ? 'goku_ssb' : isRedHair ? 'goku_ssg' : 'goku_ssj',
      mouthStyle: isWhiteHair ? 'stoic_flat' : isRedHair ? 'gentle_smile' : 'dbz_serious',
      irisStyle: isWhiteHair ? 'demon_glow' : 'dbz_solid',
      irisColorOverride: undefined,
      ...browPatch,
    };
  }
  if (id === 'buu') {
    return stageIndex === 0 ? characterFaceProfiles.buu_fat : characterFaceProfiles.buu_evil;
  }
  if (id === 'vegeta') {
    const base = characterFaceProfiles.vegeta;
    if (facialMark === 'no_brow_ssj3') {
      return {
        ...base,
        id: 'vegeta_ego',
        browStyle: 'none_ssj3',
        browColorOverride: undefined,
        browOutlineColor: undefined,
        irisStyle: 'demon_glow',
        irisColorOverride: undefined,
        fixedMarks: ['ssj3_brow_ridge'],
      };
    }
    if (stageIndex > 0 && hairIsTransformed) {
      return {
        ...base,
        id: isBlueHair ? 'vegeta_ssb' : isRedHair ? 'vegeta_ssg' : 'vegeta_ssj',
        irisStyle: 'dbz_solid',
        irisColorOverride: undefined,
        ...resolveTransformedBrow(base),
      };
    }
    return base;
  }
  if (id === 'gogeta' || id === 'vegito') {
    const base = stageIndex > 0 ? characterFaceProfiles.goku_ssj : characterFaceProfiles.vegeta;
    if (stageIndex > 0 && hairIsTransformed) {
      return {
        ...base,
        id: `${id}_s${stageIndex}`,
        irisStyle: 'dbz_solid',
        irisColorOverride: undefined,
        ...resolveTransformedBrow(base),
      };
    }
    return base;
  }
  if (id === 'frieza') return characterFaceProfiles.freezer;
  if (characterFaceProfiles[id]) {
    const base = characterFaceProfiles[id];
    const extraMarks = new Set<CharacterFaceFixedMark>(base.fixedMarks || []);
    if (facialMark === 'sage_eyes') extraMarks.add('sage_eyeshadow');
    if (facialMark === 'majin_m') extraMarks.add('majin_m');
    if (facialMark === 'kurama_whiskers') extraMarks.add('naruto_whiskers');
    if (facialMark === 'no_brow_ssj3') extraMarks.add('ssj3_brow_ridge');
    if (facialMark === 'sasuke_rinnegan') extraMarks.delete('itachi_tears');

    const dynamicBrowStyle = facialMark === 'no_brow_ssj3' ? 'none_ssj3' : base.browStyle;
    const isNarutoSixPaths =
      id === 'naruto' && facialMark === 'kurama_whiskers' && (eyeShape === 'demon' || stageIndex >= 3);
    const dynamicIrisStyle: CharacterFaceIrisStyle = isNarutoSixPaths
      ? 'sage_kurama_cross'
      : facialMark === 'kurama_whiskers'
      ? 'kurama_slit'
      : facialMark === 'sage_eyes'
      ? 'sage_bar'
      : facialMark === 'rinnegan'
      ? 'rinnegan'
      : facialMark === 'six_eyes'
      ? 'six_eyes'
      : (id === 'gohan' || id === 'trunks' || id === 'broly') && stageIndex > 0 && hairIsTransformed
      ? 'dbz_solid'
      : base.irisStyle;

    const saiyanStagePatch =
      (id === 'gohan' || id === 'trunks' || id === 'broly') && stageIndex > 0 && hairIsTransformed
        ? {
            irisColorOverride: undefined,
            ...resolveTransformedBrow(base),
          }
        : {};

    return {
      ...base,
      ...saiyanStagePatch,
      browStyle: dynamicBrowStyle,
      irisStyle: dynamicIrisStyle,
      fixedMarks: extraMarks.size > 0 ? Array.from(extraMarks) : undefined,
    };
  }

  // Fallback personalizado (nunca idéntico para todos)
  const marks: CharacterFaceFixedMark[] = [];
  if (facialMark === 'whiskers' || facialMark === 'kurama_whiskers') marks.push('naruto_whiskers');
  if (facialMark === 'sage_eyes') marks.push('sage_eyeshadow');
  if (facialMark === 'no_brow_ssj3') marks.push('ssj3_brow_ridge');
  if (facialMark === 'majin_m') marks.push('majin_m');
  if (facialMark === 'tanjiro_mark') marks.push('tanjiro_scar');
  if (facialMark === 'sharingan_tears' || facialMark === 'tear_lines') marks.push('itachi_tears');
  if (facialMark === 'levi_eyes') marks.push('levi_undereye');
  if (facialMark === 'sukuna') marks.push('sukuna_marks');
  if (facialMark === 'todoroki_burn') marks.push('todoroki_burn');
  if (facialMark === 'freckles') marks.push('freckles');
  if (facialMark === 'jester_paint') marks.push('hisoka_paint');

  const isCute = id === 'hinata' || id === 'uraraka' || id === 'anya' || id === 'nobara';
  return {
    id: id || 'shonen_custom',
    eyeStyle:
      facialMark === 'no_brow_ssj3'
        ? 'goku_ssj3_ridge'
        : eyeShape === 'fierce'
        ? 'goku_ssj_toriyama'
        : eyeShape === 'demon'
        ? 'sasuke_uchiha'
        : eyeShape === 'cool'
        ? 'mature_cool'
        : eyeShape === 'deadpan'
        ? 'saitama_opm'
        : eyeShape === 'wide' || isCute
        ? 'kawaii_big'
        : 'shonen_bold',
    browStyle:
      facialMark === 'no_brow_ssj3'
        ? 'none_ssj3'
        : facialMark === 'bushy_brows'
        ? 'caterpillar'
        : facialMark === 'rengoku_brows'
        ? 'rengoku_flame'
        : eyeShape === 'fierce' || eyeShape === 'demon'
        ? 'vegeta_spike'
        : isCute
        ? 'soft_curved'
        : 'hero_bold',
    mouthStyle:
      eyeShape === 'fierce'
        ? 'dbz_serious'
        : eyeShape === 'demon'
        ? 'vegeta_smirk'
        : eyeShape === 'deadpan'
        ? 'poker_line'
        : isCute
        ? 'gentle_smile'
        : 'naruto_grin',
    irisStyle:
      facialMark === 'sharingan' || facialMark === 'sharingan_tears' || facialMark === 'sasuke_rinnegan'
        ? 'sharingan'
        : facialMark === 'rinnegan'
        ? 'rinnegan'
        : facialMark === 'byakugan'
        ? 'byakugan'
        : facialMark === 'six_eyes'
        ? 'six_eyes'
        : facialMark === 'sage_eyes'
        ? 'sage_bar'
        : facialMark === 'kurama_whiskers'
        ? 'kurama_slit'
        : facialMark === 'power_eyes'
        ? 'power_cross'
        : eyeShape === 'fierce'
        ? 'dbz_solid'
        : 'shonen_rich',
    browColorOverride: isBlond ? '#FACC15' : undefined,
    browOutlineColor: isBlond ? '#713F12' : undefined,
    lashWeight: isCute ? 1.28 : eyeShape === 'fierce' ? 1.24 : 1.18,
    eyeSizeScale: isCute ? [1.08, 1.1] : [1.04, 1.0],
    eyeSpreadScale: 0.98,
    eyeYOffset: 2,
    blush: isCute,
    noseStyle: isCute ? 'dot' : eyeShape === 'fierce' ? 'dbz_notch' : 'anime_v',
    fixedMarks: marks,
  };
}

// ============================================================================
// CONFORMING CURVED 512x512 FACE SHIELD (NEAR-1:1 PROPORTION, ZERO DISTORTION)
// ============================================================================

function sampleHeadRing(
  profile: Array<{ y: number; rx: number; rz: number; zOff?: number }>,
  y: number
): { rx: number; rz: number; zOff: number } {
  if (y <= profile[0].y) {
    return { rx: profile[0].rx, rz: profile[0].rz, zOff: profile[0].zOff ?? 0 };
  }
  const last = profile[profile.length - 1];
  if (y >= last.y) {
    return { rx: last.rx, rz: last.rz, zOff: last.zOff ?? 0 };
  }
  for (let i = 0; i < profile.length - 1; i += 1) {
    const a = profile[i];
    const b = profile[i + 1];
    if (y >= a.y && y <= b.y) {
      const t = (y - a.y) / Math.max(0.0001, b.y - a.y);
      return {
        rx: a.rx + (b.rx - a.rx) * t,
        rz: a.rz + (b.rz - a.rz) * t,
        zOff: (a.zOff ?? 0) + ((b.zOff ?? 0) - (a.zOff ?? 0)) * t,
      };
    }
  }
  return { rx: last.rx, rz: last.rz, zOff: last.zOff ?? 0 };
}

export function createConformingFaceShieldGeo(
  headShape: ChibiVisualProfile['headShape'] = 'balanced',
  isFatBuu = false
): THREE.BufferGeometry {
  const jawWidth = isFatBuu
    ? 0.97
    : headShape === 'sharp_v'
    ? 0.84
    : headShape === 'square_jaw'
    ? 1.05
    : headShape === 'slender_oval'
    ? 0.9
    : 0.97;
  const chinZ = headShape === 'sharp_v' && !isFatBuu ? 0.048 : 0.028;

  const rings: Array<{ y: number; rx: number; rz: number; zOff?: number }> = [
    { y: -0.272, rx: 0.018, rz: 0.018, zOff: chinZ * 0.8 },
    { y: -0.25, rx: 0.095 * jawWidth, rz: 0.092, zOff: chinZ * 0.95 },
    { y: -0.21, rx: 0.16 * jawWidth, rz: 0.15, zOff: chinZ * 0.82 },
    { y: -0.155, rx: 0.212 * jawWidth, rz: 0.194, zOff: 0.024 },
    { y: -0.095, rx: 0.244 * jawWidth, rz: 0.222, zOff: 0.018 },
    { y: -0.028, rx: 0.262, rz: 0.24, zOff: 0.011 },
    { y: 0.04, rx: 0.27, rz: 0.248, zOff: 0.004 },
    { y: 0.105, rx: 0.268, rz: 0.246, zOff: -0.002 },
    { y: 0.165, rx: 0.254, rz: 0.236, zOff: -0.008 },
  ];

  // Proporción frente casi 1:1 -> evita ojos estirados/aplastados y da nitidez real en 2.5D
  const yMin = -0.22;
  const yMax = 0.145; // height = 0.365
  const halfTheta = Math.PI * 0.295; // projected width ≈ 0.43 -> ratio ≈ 1.17:1 (antes era 1.80:1!)
  const segX = 24;
  const segY = 18;
  const radialOffset = 0.015;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const scaleX = isFatBuu ? 1.09 : 1.0;
  const scaleY = isFatBuu ? 0.96 : 1.0;
  const scaleZ = isFatBuu ? 1.06 : 1.0;

  for (let iy = 0; iy <= segY; iy += 1) {
    const v = iy / segY;
    const y = yMin + (yMax - yMin) * v;
    const ring = sampleHeadRing(rings, y);
    for (let ix = 0; ix <= segX; ix += 1) {
      const u = ix / segX;
      const theta = -halfTheta + u * halfTheta * 2;
      const x = Math.sin(theta) * ring.rx;
      let z = Math.cos(theta) * ring.rz + ring.zOff;
      if (z > 0.06 && y < 0.075 && y > -0.21) {
        z *= 0.955;
        const cheekBump = Math.exp(
          -Math.pow((Math.abs(x) - 0.13) / 0.07, 2) - Math.pow((y + 0.09) / 0.075, 2)
        );
        z += cheekBump * 0.014;
      }
      if (z > 0.12 && y >= 0.045 && y <= 0.125 && Math.abs(x) < 0.18) {
        z += 0.009;
      }
      const len = Math.max(0.001, Math.hypot(x, z));
      const nx = x / len;
      const nz = z / len;
      positions.push((x + nx * radialOffset) * scaleX, y * scaleY, (z + nz * radialOffset) * scaleZ);
      uvs.push(u, v);
    }
  }

  for (let iy = 0; iy < segY; iy += 1) {
    for (let ix = 0; ix < segX; ix += 1) {
      const a = iy * (segX + 1) + ix;
      const b = a + 1;
      const c = a + (segX + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// HIGH-RES 512x512 LAYERED FACE ATLAS CACHE (LRU + REFCOUNT SAFE DISPOSE)
// ============================================================================

const MAX_FACE_ATLAS_CACHE = 220;
const MAX_BASE_LAYER_CACHE = 64;
const FACE_ATLAS_CACHE = new Map<string, THREE.Texture>();
const FACE_ATLAS_REFCOUNTS = new Map<THREE.Texture, number>();
const FACE_BASE_LAYER_CACHE = new Map<string, HTMLCanvasElement>();
let FACE_ATLAS_ANISOTROPY = 8;

/** Configura la anisotropía real según capacidades WebGL del renderer activo. */
export function setFaceAtlasMaxAnisotropy(maxAnisotropy: number): void {
  const clamped = Math.max(1, Math.min(16, Math.floor(maxAnisotropy || 8)));
  if (clamped === FACE_ATLAS_ANISOTROPY) return;
  FACE_ATLAS_ANISOTROPY = clamped;
  for (const tex of FACE_ATLAS_CACHE.values()) {
    tex.anisotropy = clamped;
    tex.needsUpdate = true;
  }
}

export function isCachedFaceAtlasTexture(tex: THREE.Texture): boolean {
  return FACE_ATLAS_REFCOUNTS.has(tex) || Array.from(FACE_ATLAS_CACHE.values()).includes(tex);
}

export function retainFaceAtlasTextures(textures: THREE.Texture[]): void {
  const unique = new Set(textures);
  for (const t of unique) {
    FACE_ATLAS_REFCOUNTS.set(t, (FACE_ATLAS_REFCOUNTS.get(t) ?? 0) + 1);
  }
}

export function releaseFaceAtlasTextures(textures: THREE.Texture[]): void {
  const unique = new Set(textures);
  for (const t of unique) {
    const next = (FACE_ATLAS_REFCOUNTS.get(t) ?? 0) - 1;
    if (next <= 0) FACE_ATLAS_REFCOUNTS.delete(t);
    else FACE_ATLAS_REFCOUNTS.set(t, next);
  }
}

function getCachedAtlas(key: string): THREE.Texture | undefined {
  const tex = FACE_ATLAS_CACHE.get(key);
  if (tex) {
    FACE_ATLAS_CACHE.delete(key);
    FACE_ATLAS_CACHE.set(key, tex);
  }
  return tex;
}

function setCachedAtlas(key: string, tex: THREE.Texture): THREE.Texture {
  FACE_ATLAS_CACHE.set(key, tex);
  if (FACE_ATLAS_CACHE.size > MAX_FACE_ATLAS_CACHE) {
    for (const [oldKey, oldTex] of FACE_ATLAS_CACHE.entries()) {
      if (FACE_ATLAS_CACHE.size <= MAX_FACE_ATLAS_CACHE) break;
      if ((FACE_ATLAS_REFCOUNTS.get(oldTex) ?? 0) <= 0) {
        FACE_ATLAS_CACHE.delete(oldKey);
        FACE_ATLAS_REFCOUNTS.delete(oldTex);
        oldTex.dispose();
      }
    }
  }
  return tex;
}

function getOrCreateBaseLayerCanvas(
  baseKey: string,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void
): HTMLCanvasElement {
  const existing = FACE_BASE_LAYER_CACHE.get(baseKey);
  if (existing) {
    FACE_BASE_LAYER_CACHE.delete(baseKey);
    FACE_BASE_LAYER_CACHE.set(baseKey, existing);
    return existing;
  }
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    draw(ctx, size);
  }
  FACE_BASE_LAYER_CACHE.set(baseKey, c);
  if (FACE_BASE_LAYER_CACHE.size > MAX_BASE_LAYER_CACHE) {
    const oldestKey = FACE_BASE_LAYER_CACHE.keys().next().value;
    if (oldestKey) FACE_BASE_LAYER_CACHE.delete(oldestKey);
  }
  return c;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

// ============================================================================
// DISTINCT ANIME EYE PATH BUILDERS (side === -1 is viewer-left; +X is inner nose)
// ============================================================================

function traceEyeShape(
  ctx: CanvasRenderingContext2D,
  style: CharacterFaceEyeStyle,
  halfW: number,
  halfH: number,
  isIntense: boolean,
  topSq: number
): void {
  ctx.beginPath();
  switch (style) {
    case 'goku_base_toriyama': {
      // Clásico Toriyama base: arco superior alto/redondeado, caída exterior recta, base plana
      ctx.moveTo(-halfW * 0.88, -halfH * 0.14 + topSq * 0.6);
      ctx.quadraticCurveTo(-halfW * 0.72, -halfH * 1.18 + topSq, halfW * 0.08, -halfH * 1.06 + topSq);
      ctx.quadraticCurveTo(halfW * 0.78, -halfH * 0.9, halfW * 0.92, -halfH * (isIntense ? 0.25 : 0.42) + topSq);
      ctx.lineTo(halfW * 0.82, halfH * 0.78);
      ctx.lineTo(-halfW * 0.76, halfH * 0.76);
      break;
    }
    case 'goku_ssj_toriyama': {
      // Icónico trapezoide recto SSJ: esquina exterior muy alta, caída diagonal agresiva al entrecejo
      const outerY = -halfH * 0.94 + topSq * 0.7;
      const innerY = -halfH * (isIntense ? 0.0 : 0.16) + topSq;
      ctx.moveTo(-halfW * 0.98, outerY + 6);
      ctx.lineTo(-halfW * 0.56, outerY - 8);
      ctx.lineTo(halfW * 0.98, innerY);
      ctx.lineTo(halfW * 0.84, halfH * 0.72);
      ctx.lineTo(-halfW * 0.76, halfH * 0.68);
      break;
    }
    case 'goku_ssj3_ridge': {
      // Ojos hundidos muy feroces bajo el hueso de la frente SSJ3
      ctx.moveTo(-halfW * 1.02, -halfH * 0.84 + topSq);
      ctx.lineTo(halfW * 0.98, halfH * (isIntense ? 0.14 : 0.04) + topSq);
      ctx.lineTo(halfW * 0.8, halfH * 0.82);
      ctx.lineTo(-halfW * 0.74, halfH * 0.76);
      break;
    }
    case 'vegeta_prince': {
      // Ojos estrechos y afilados con punta exterior levantada hacia las sienes
      ctx.moveTo(-halfW * 1.06, -halfH * 1.02 + topSq);
      ctx.lineTo(-halfW * 0.26, -halfH * 0.68 + topSq);
      ctx.lineTo(halfW * 0.98, (isIntense ? 6 : -4) + topSq);
      ctx.lineTo(halfW * 0.74, halfH * 0.68);
      ctx.lineTo(-halfW * 0.68, halfH * 0.56);
      break;
    }
    case 'gohan_sharp': {
      ctx.moveTo(-halfW * 0.94, -halfH * 0.72 + topSq);
      ctx.quadraticCurveTo(-halfW * 0.15, -halfH * 1.02 + topSq, halfW * 0.94, -halfH * 0.2 + topSq);
      ctx.lineTo(halfW * 0.8, halfH * 0.8);
      ctx.lineTo(-halfW * 0.72, halfH * 0.76);
      break;
    }
    case 'trunks_cool': {
      ctx.moveTo(-halfW * 0.98, -halfH * 0.54 + topSq);
      ctx.lineTo(halfW * 0.94, -halfH * 0.34 + topSq);
      ctx.lineTo(halfW * 0.78, halfH * 0.68);
      ctx.lineTo(-halfW * 0.74, halfH * 0.64);
      break;
    }
    case 'piccolo_namek': {
      ctx.moveTo(-halfW * 1.04, -halfH * 0.66 + topSq);
      ctx.lineTo(halfW * 0.98, -halfH * 0.08 + topSq);
      ctx.lineTo(halfW * 0.86, halfH * 0.58);
      ctx.lineTo(-halfW * 0.82, halfH * 0.52);
      break;
    }
    case 'freezer_emperor': {
      ctx.moveTo(-halfW * 1.04, -halfH * 0.78 + topSq);
      ctx.quadraticCurveTo(0, -halfH * 0.32 + topSq, halfW * 0.96, -halfH * 0.06 + topSq);
      ctx.quadraticCurveTo(halfW * 0.52, halfH * 0.88, -halfW * 0.58, halfH * 0.74);
      break;
    }
    case 'cell_bio': {
      ctx.moveTo(-halfW * 1.04, -halfH * 0.7 + topSq);
      ctx.lineTo(-halfW * 0.3, -halfH * 0.88 + topSq);
      ctx.lineTo(halfW * 0.98, -halfH * 0.04 + topSq);
      ctx.lineTo(halfW * 0.72, halfH * 0.78);
      ctx.lineTo(-halfW * 0.86, halfH * 0.44);
      break;
    }
    case 'buu_maniac': {
      ctx.moveTo(-halfW * 1.04, -halfH * 0.82 + topSq);
      ctx.lineTo(halfW * 0.98, halfH * 0.02 + topSq);
      ctx.quadraticCurveTo(halfW * 0.48, halfH * 0.72, -halfW * 0.78, halfH * 0.6);
      break;
    }
    case 'naruto_fox': {
      // Grandes ojos expresivos redondeados Kishimoto con curva superior gruesa
      const topY = -halfH * (isIntense ? 0.88 : 1.06) + topSq;
      ctx.moveTo(-halfW * 0.92, 4);
      ctx.bezierCurveTo(-halfW * 0.84, topY, halfW * 0.64, topY - 4, halfW * 0.92, -halfH * (isIntense ? 0.14 : 0.3) + topSq);
      ctx.bezierCurveTo(halfW * 0.86, halfH * 0.92, -halfW * 0.72, halfH * 0.98, -halfW * 0.92, 4);
      break;
    }
    case 'sasuke_uchiha': {
      // Corte horizontal afilado tipo katana Uchiha
      ctx.moveTo(-halfW * 1.04, -halfH * 0.52 + topSq);
      ctx.lineTo(halfW * 0.15, -halfH * 0.64 + topSq);
      ctx.lineTo(halfW * 0.98, (isIntense ? 4 : -6) + topSq);
      ctx.quadraticCurveTo(halfW * 0.42, halfH * 0.76, -halfW * 0.68, halfH * 0.62);
      break;
    }
    case 'itachi_uchiha': {
      // Ojos serenos semicaídos de Itachi
      ctx.moveTo(-halfW * 0.98, -halfH * 0.32 + topSq);
      ctx.quadraticCurveTo(0, -halfH * 0.66 + topSq, halfW * 0.96, -halfH * 0.28 + topSq);
      ctx.quadraticCurveTo(halfW * 0.54, halfH * 0.7, -halfW * 0.68, halfH * 0.66);
      break;
    }
    case 'kakashi_lazy': {
      ctx.moveTo(-halfW * 0.98, -halfH * 0.22 + topSq);
      ctx.lineTo(halfW * 0.96, -halfH * 0.22 + topSq);
      ctx.quadraticCurveTo(halfW * 0.72, halfH * 0.82, 0, halfH * 0.84);
      ctx.quadraticCurveTo(-halfW * 0.72, halfH * 0.82, -halfW * 0.98, -halfH * 0.22 + topSq);
      break;
    }
    case 'luffy_oda':
    case 'rocklee_bold':
    case 'chopper_star': {
      // Ojos perfectamente circulares icónicos (Luffy / Rock Lee / Chopper)
      const rX = halfW * 0.86;
      const rY = halfH * (isIntense ? 0.92 : 1.08);
      ctx.ellipse(0, 0, rX, rY, 0, 0, Math.PI * 2);
      break;
    }
    case 'zoro_ronin': {
      ctx.moveTo(-halfW * 1.0, -halfH * 0.66 + topSq);
      ctx.lineTo(halfW * 0.96, -halfH * 0.04 + topSq);
      ctx.lineTo(halfW * 0.72, halfH * 0.66);
      ctx.lineTo(-halfW * 0.78, halfH * 0.54);
      break;
    }
    case 'sanji_swirl': {
      ctx.moveTo(-halfW * 0.94, -halfH * 0.42 + topSq);
      ctx.quadraticCurveTo(0, -halfH * 0.8 + topSq, halfW * 0.94, -halfH * 0.1 + topSq);
      ctx.quadraticCurveTo(halfW * 0.54, halfH * 0.72, -halfW * 0.68, halfH * 0.6);
      break;
    }
    case 'gaara_desert': {
      ctx.ellipse(0, 2, halfW * 0.84, halfH * 0.78, -0.08, 0, Math.PI * 2);
      break;
    }
    case 'tanjiro_ufotable': {
      // Forma almendrada-cuadrada característica de Demon Slayer (esquinas marcadas)
      ctx.moveTo(-halfW * 0.9, -halfH * 0.3 + topSq * 0.5);
      ctx.bezierCurveTo(-halfW * 0.68, -halfH * 1.08 + topSq, halfW * 0.62, -halfH * 1.06 + topSq, halfW * 0.9, -halfH * 0.24 + topSq);
      ctx.lineTo(halfW * 0.8, halfH * 0.76);
      ctx.quadraticCurveTo(0, halfH * 0.98, -halfW * 0.8, halfH * 0.76);
      break;
    }
    case 'nezuko_cute':
    case 'kawaii_big': {
      ctx.moveTo(-halfW * 0.88, -halfH * 0.16);
      ctx.bezierCurveTo(-halfW * 0.7, -halfH * 1.16 + topSq, halfW * 0.68, -halfH * 1.14 + topSq, halfW * 0.9, -halfH * 0.18 + topSq);
      ctx.bezierCurveTo(halfW * 0.84, halfH * 1.06, -halfW * 0.84, halfH * 1.06, -halfW * 0.88, -halfH * 0.16);
      break;
    }
    case 'rengoku_blaze': {
      // Ojos MUY abiertos circulares-hexagonales de Rengoku (mirada ardiente)
      ctx.moveTo(-halfW * 0.9, -halfH * 0.52);
      ctx.lineTo(-halfW * 0.44, -halfH * 1.14);
      ctx.lineTo(halfW * 0.48, -halfH * 1.12);
      ctx.lineTo(halfW * 0.92, -halfH * 0.42);
      ctx.lineTo(halfW * 0.78, halfH * 0.88);
      ctx.lineTo(0, halfH * 1.08);
      ctx.lineTo(-halfW * 0.78, halfH * 0.86);
      break;
    }
    case 'zenitsu_soft': {
      // Esquina exterior suavemente caída (preocupado/valiente)
      ctx.moveTo(-halfW * 0.9, 6 + topSq * 0.5);
      ctx.bezierCurveTo(-halfW * 0.58, -halfH * 1.08 + topSq, halfW * 0.6, -halfH * 1.02 + topSq, halfW * 0.88, -halfH * 0.54 + topSq);
      ctx.quadraticCurveTo(halfW * 0.82, halfH * 0.92, -halfW * 0.78, halfH * 0.88);
      break;
    }
    case 'gojo_sixeyes': {
      ctx.moveTo(-halfW * 0.98, -halfH * 0.4 + topSq);
      ctx.bezierCurveTo(-halfW * 0.5, -halfH * 1.06 + topSq, halfW * 0.52, -halfH * 1.02 + topSq, halfW * 0.96, -halfH * 0.24 + topSq);
      ctx.quadraticCurveTo(halfW * 0.72, halfH * 0.88, 0, halfH * 0.94);
      ctx.quadraticCurveTo(-halfW * 0.74, halfH * 0.88, -halfW * 0.98, -halfH * 0.4 + topSq);
      break;
    }
    case 'sukuna_king': {
      ctx.moveTo(-halfW * 1.06, -halfH * 0.78 + topSq);
      ctx.lineTo(halfW * 0.98, (isIntense ? 8 : 0) + topSq);
      ctx.lineTo(halfW * 0.68, halfH * 0.64);
      ctx.lineTo(-halfW * 0.8, halfH * 0.5);
      break;
    }
    case 'allmight_hero': {
      // Cuencas oscuras dramáticas estilo cómic de All Might
      ctx.moveTo(-halfW * 1.04, -halfH * 0.66);
      ctx.lineTo(halfW * 0.98, -halfH * 0.14);
      ctx.lineTo(halfW * 0.82, halfH * 0.68);
      ctx.lineTo(-halfW * 0.78, halfH * 0.62);
      break;
    }
    case 'deku_mha': {
      // Ojos grandes cuadrado-redondeados clásicos de Horikoshi
      drawRoundedRectPath(ctx, -halfW * 0.88, -halfH * 0.94 + topSq, halfW * 1.76, halfH * 1.88 - topSq, halfH * 0.58);
      return;
    }
    case 'bakugo_mha': {
      ctx.moveTo(-halfW * 1.06, -halfH * 1.06 + topSq);
      ctx.lineTo(-halfW * 0.2, -halfH * 0.72 + topSq);
      ctx.lineTo(halfW * 1.0, (isIntense ? 10 : 2) + topSq);
      ctx.lineTo(halfW * 0.74, halfH * 0.7);
      ctx.lineTo(-halfW * 0.76, halfH * 0.58);
      break;
    }
    case 'todoroki_mha': {
      ctx.moveTo(-halfW * 0.98, -halfH * 0.42 + topSq);
      ctx.quadraticCurveTo(0, -halfH * 0.82 + topSq, halfW * 0.94, -halfH * 0.22 + topSq);
      ctx.lineTo(halfW * 0.78, halfH * 0.76);
      ctx.lineTo(-halfW * 0.74, halfH * 0.72);
      break;
    }
    case 'levi_aot': {
      // Párpado superior completamente recto y cansado (Levi / Shikamaru / Law)
      ctx.moveTo(-halfW * 1.0, -halfH * 0.34 + topSq);
      ctx.lineTo(halfW * 0.98, -halfH * 0.3 + topSq);
      ctx.quadraticCurveTo(halfW * 0.74, halfH * 0.76, 0, halfH * 0.78);
      ctx.quadraticCurveTo(-halfW * 0.74, halfH * 0.76, -halfW * 1.0, -halfH * 0.34 + topSq);
      break;
    }
    case 'ichigo_bleach': {
      ctx.moveTo(-halfW * 1.04, -halfH * 0.86 + topSq);
      ctx.lineTo(halfW * 0.98, -halfH * 0.04 + topSq);
      ctx.lineTo(halfW * 0.76, halfH * 0.64);
      ctx.lineTo(-halfW * 0.84, halfH * 0.52);
      break;
    }
    case 'saitama_opm': {
      ctx.ellipse(0, 4, halfW * 0.9, halfH * 0.58, 0.04, 0, Math.PI * 2);
      break;
    }
    case 'jinwoo_monarch': {
      ctx.moveTo(-halfW * 1.06, -halfH * 0.72 + topSq);
      ctx.lineTo(halfW * 0.98, -halfH * 0.08 + topSq);
      ctx.lineTo(halfW * 0.74, halfH * 0.66);
      ctx.lineTo(-halfW * 0.76, halfH * 0.56);
      break;
    }
    case 'mature_cool': {
      ctx.moveTo(-halfW * 0.96, -halfH * 0.44 + topSq);
      ctx.quadraticCurveTo(0, -halfH * 0.88 + topSq, halfW * 0.94, -halfH * 0.16 + topSq);
      ctx.lineTo(halfW * 0.74, halfH * 0.74);
      ctx.quadraticCurveTo(0, halfH * 0.84, -halfW * 0.74, halfH * 0.68);
      break;
    }
    default: {
      // shonen_bold
      const topDip = -halfH * (isIntense ? 0.78 : 0.98) + topSq;
      ctx.moveTo(-halfW * 0.94, -halfH * 0.12 + topSq);
      ctx.bezierCurveTo(-halfW * 0.52, topDip, halfW * 0.48, topDip + 6, halfW * 0.92, -halfH * (isIntense ? 0.18 : 0.36) + topSq);
      ctx.quadraticCurveTo(halfW * 0.8, halfH * 0.88, 0, halfH * 0.92);
      ctx.quadraticCurveTo(-halfW * 0.76, halfH * 0.86, -halfW * 0.82, halfH * 0.3);
      break;
    }
  }
  ctx.closePath();
}

function drawSingleEye(
  ctx: CanvasRenderingContext2D,
  profile: CharacterFaceProfile,
  side: -1 | 1,
  expression: FaceAtlasExpression,
  irisHex: string,
  facialMark: ChibiFacialMark
): void {
  const isSpecial = expression === 'special';
  const isCharging = expression === 'charging';
  const isAttack = expression === 'attack';
  const isIntense = isCharging || isAttack || isSpecial;
  const ink = '#090C14';
  const [sx, sy] = profile.eyeSizeScale;
  const halfW = 72 * sx;
  const halfH = 58 * sy;

  ctx.save();
  // Normalizamos para que el ojo izquierdo (side === -1) mire hacia +X (puente nasal)
  if (side === 1) ctx.scale(-1, 1);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // ---- Zoro: ojo izquierdo cerrado con cicatriz vertical ----
  if (profile.closedLeftEyeScar && side === 1) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.86, 4);
    ctx.quadraticCurveTo(0, 14, halfW * 0.84, -4);
    ctx.stroke();

    ctx.strokeStyle = '#9A3412';
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(-4, -halfH * 1.18);
    ctx.lineTo(4, halfH * 1.24);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // ---- HURT: ojos apretados tipo anime "> <" ----
  if (expression === 'hurt') {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.72, -halfH * 0.62);
    ctx.quadraticCurveTo(10, -4, halfW * 0.68, 2);
    ctx.quadraticCurveTo(10, 12, -halfW * 0.72, halfH * 0.66);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.56, halfH * 0.78);
    ctx.quadraticCurveTo(8, 24, halfW * 0.45, 16);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // ---- KO: ojos en cruz clásicos de anime (X X) sin alterar la identidad facial ----
  if (expression === 'ko') {
    const xW = halfW * 0.68;
    const xH = halfH * 0.58;
    const cy = 6;

    // Halo de sombra sutil alrededor de la cruz para lectura nítida sobre cualquier piel
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-xW, cy - xH);
    ctx.lineTo(xW, cy + xH);
    ctx.moveTo(xW, cy - xH);
    ctx.lineTo(-xW, cy + xH);
    ctx.stroke();

    // Cruz blanca de contraste interior (estilo anime clásico)
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(-xW, cy - xH);
    ctx.lineTo(xW, cy + xH);
    ctx.moveTo(xW, cy - xH);
    ctx.lineTo(-xW, cy + xH);
    ctx.stroke();

    // Trazos negros firmes en X
    ctx.strokeStyle = ink;
    ctx.lineWidth = 11.5;
    ctx.beginPath();
    ctx.moveTo(-xW, cy - xH);
    ctx.lineTo(xW, cy + xH);
    ctx.moveTo(xW, cy - xH);
    ctx.lineTo(-xW, cy + xH);
    ctx.stroke();

    // Ojera / línea de impacto bajo la X
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.52)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.58, cy + xH + 14);
    ctx.quadraticCurveTo(0, cy + xH + 24, halfW * 0.58, cy + xH + 12);
    ctx.stroke();

    ctx.restore();
    return;
  }

  // ---- Majin Buu gordo en reposo/victoria: rendijas alegres cerradas ----
  if (profile.eyeStyle === 'buu_sleepy' && !isIntense) {
    ctx.strokeStyle = '#1C0D26';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.84, 12);
    ctx.quadraticCurveTo(0, expression === 'victory' ? -28 : -16, halfW * 0.84, 14);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // ---- Saitama deadpan en reposo ----
  if (profile.eyeStyle === 'saitama_opm' && expression === 'idle') {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.ellipse(0, 4, halfW * 0.88, halfH * 0.58, 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(4, 4, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const isRinnegan =
    profile.irisStyle === 'rinnegan' ||
    facialMark === 'rinnegan' ||
    (facialMark === 'sasuke_rinnegan' && side === 1);
  const isSharingan =
    !isRinnegan &&
    (profile.irisStyle === 'sharingan' ||
      facialMark === 'sharingan' ||
      facialMark === 'sharingan_tears' ||
      facialMark === 'sasuke_rinnegan' ||
      (profile.id === 'kakashi' && side === 1));
  const isByakugan = profile.irisStyle === 'byakugan' || facialMark === 'byakugan';
  const isSixEyes = profile.irisStyle === 'six_eyes' || facialMark === 'six_eyes';
  const isSage =
    profile.irisStyle === 'sage_bar' ||
    profile.irisStyle === 'sage_kurama_cross' ||
    facialMark === 'sage_eyes';
  const isKurama =
    profile.irisStyle === 'kurama_slit' ||
    profile.irisStyle === 'sage_kurama_cross' ||
    facialMark === 'kurama_whiskers';
  const isPower = profile.irisStyle === 'power_cross' || facialMark === 'power_eyes';
  const isRingContract = profile.irisStyle === 'ring_contract';

  const isToriyama =
    profile.eyeStyle === 'goku_base_toriyama' ||
    profile.eyeStyle === 'goku_ssj_toriyama' ||
    profile.eyeStyle === 'goku_ssj3_ridge' ||
    profile.eyeStyle === 'vegeta_prince' ||
    profile.eyeStyle === 'gohan_sharp' ||
    profile.eyeStyle === 'trunks_cool' ||
    profile.eyeStyle === 'piccolo_namek';

  const topSq = isCharging ? 10 : isSpecial ? 8 : isAttack ? 6 : 0;

  // Esclerótica
  traceEyeShape(ctx, profile.eyeStyle, halfW, halfH, isIntense, topSq);
  ctx.fillStyle = profile.scleraColor || '#FFFFFF';
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Sombra de párpado superior para profundidad 3D
  const lidGrad = ctx.createLinearGradient(0, -halfH, 0, halfH * 0.28);
  lidGrad.addColorStop(0, profile.browStyle === 'none_ssj3' ? 'rgba(15, 23, 42, 0.68)' : 'rgba(15, 23, 42, 0.22)');
  lidGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = lidGrad;
  ctx.fillRect(-halfW * 1.2, -halfH * 1.2, halfW * 2.4, halfH * 1.6);

  // Dimensiones e iris por arquetipo
  const ix = isAttack ? 7 : profile.eyeStyle === 'goku_ssj3_ridge' ? 8 : 3;
  const iy = profile.eyeStyle === 'goku_ssj3_ridge' ? 14 : profile.eyeStyle === 'goku_base_toriyama' ? 8 : 4;

  // Kakashi: ojo derecho negro tranquilo, izquierdo Sharingan
  const effectiveIrisStyle =
    profile.id === 'kakashi' && side === -1 ? 'obsidian_dot' : profile.irisStyle;
  const effectiveIrisHex =
    profile.id === 'kakashi' && side === -1
      ? '#0F172A'
      : isSharingan
      ? '#EF4444'
      : isRinnegan
      ? '#A78BFA'
      : irisHex;

  if (effectiveIrisStyle === 'tiny_dot') {
    // Luffy / Rock Lee / Chopper / Krilin / All Might glow dot / Saitama angry
    const dotR = profile.eyeStyle === 'allmight_hero' ? 15 : profile.eyeStyle === 'luffy_oda' ? 24 : 21;
    ctx.fillStyle = profile.eyeStyle === 'allmight_hero' ? '#38BDF8' : effectiveIrisHex;
    ctx.beginPath();
    ctx.arc(ix, iy + 2, dotR * sx, 0, Math.PI * 2);
    ctx.fill();
    if (profile.eyeStyle === 'allmight_hero' || profile.eyeStyle === 'chopper_star') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ix - 6, iy - 5, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (profile.eyeStyle === 'chopper_star') {
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(ix + 6, iy + 8, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effectiveIrisStyle === 'obsidian_dot') {
    // Goku base / Vegeta / Gohan: iris negro Toriyama limpio con brillo nítido
    const irx = (isToriyama ? 26 : 30) * sx;
    const iry = (isToriyama ? 32 : 34) * sy;
    ctx.fillStyle = '#090C14';
    ctx.beginPath();
    ctx.ellipse(ix, iy, irx, iry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(ix - irx * 0.34, iy - iry * 0.32, 7.5, 6.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Iris grande y vívido de alta lectura 2.5D
    const irx = (
      profile.eyeStyle === 'goku_ssj_toriyama' || profile.eyeStyle === 'goku_ssj3_ridge'
        ? 30
        : profile.eyeStyle === 'naruto_fox' || profile.eyeStyle === 'rengoku_blaze'
        ? 40
        : profile.eyeStyle === 'kawaii_big' || profile.eyeStyle === 'nezuko_cute' || profile.eyeStyle === 'gojo_sixeyes'
        ? 42
        : profile.eyeStyle === 'buu_maniac'
        ? 24
        : 35
    ) * sx;
    const iry = (
      profile.eyeStyle === 'goku_ssj_toriyama' || profile.eyeStyle === 'goku_ssj3_ridge'
        ? 34
        : profile.eyeStyle === 'naruto_fox' || profile.eyeStyle === 'rengoku_blaze'
        ? 44
        : profile.eyeStyle === 'kawaii_big' || profile.eyeStyle === 'nezuko_cute' || profile.eyeStyle === 'gojo_sixeyes'
        ? 47
        : profile.eyeStyle === 'buu_maniac'
        ? 26
        : 39
    ) * sy;

    const baseCol = new THREE.Color(effectiveIrisHex);
    const darkCol = `#${baseCol.clone().multiplyScalar(0.38).getHexString()}`;
    const lightCol = `#${baseCol
      .clone()
      .lerp(new THREE.Color(isSixEyes ? '#F0F9FF' : '#E0F2FE'), isSixEyes ? 0.72 : 0.45)
      .getHexString()}`;

    const ig = ctx.createLinearGradient(ix, iy - iry, ix, iy + iry);
    if (effectiveIrisStyle === 'dbz_solid') {
      // Toriyama SSJ: color esmeralda/turquesa sólido muy nítido
      ig.addColorStop(0, effectiveIrisHex);
      ig.addColorStop(0.75, effectiveIrisHex);
      ig.addColorStop(1, lightCol);
    } else if (effectiveIrisStyle === 'ring_flame') {
      // Rengoku: anillo dorado-rojo concéntrico de llamas
      ig.addColorStop(0, '#FACC15');
      ig.addColorStop(0.5, '#F97316');
      ig.addColorStop(1, '#DC2626');
    } else {
      ig.addColorStop(0, darkCol);
      ig.addColorStop(0.52, effectiveIrisHex);
      ig.addColorStop(1, lightCol);
    }

    ctx.beginPath();
    ctx.ellipse(ix, iy, irx, iry, 0, 0, Math.PI * 2);
    ctx.fillStyle = ig;
    ctx.fill();
    ctx.lineWidth = isSpecial ? 6.5 : 6;
    ctx.strokeStyle = isSpecial ? '#FEF08A' : isSixEyes ? '#E0F2FE' : ink;
    ctx.stroke();

    if (effectiveIrisStyle === 'ring_flame') {
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(ix, iy, irx * 0.64, iry * 0.64, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isRinnegan) {
      ctx.strokeStyle = '#2E1065';
      ctx.lineWidth = 4;
      for (const rr of [0.28, 0.56, 0.8]) {
        ctx.beginPath();
        ctx.ellipse(ix, iy, irx * rr, iry * rr, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Auténtico Rinnegan de 6 tomoe en Sasuke cuando side === 1
      if (profile.id === 'sasuke' && facialMark === 'sasuke_rinnegan') {
        for (const ringMul of [0.34, 0.62]) {
          for (let k = 0; k < 3; k += 1) {
            const a = (k / 3) * Math.PI * 2 + (ringMul > 0.5 ? 0.55 : -0.2);
            const tx = ix + Math.cos(a) * irx * ringMul;
            const ty = iy + Math.sin(a) * iry * ringMul;
            ctx.save();
            ctx.translate(tx, ty);
            ctx.rotate(a + Math.PI * 0.52);
            ctx.fillStyle = '#0B0617';
            ctx.beginPath();
            ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(0, -4.4);
            ctx.quadraticCurveTo(8, -3.5, 7.5, 5);
            ctx.quadraticCurveTo(3, 1, 0, 4);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
      }
    } else if (isRingContract) {
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.ellipse(ix, iy, irx * 0.64, iry * 0.64, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(ix, iy, irx * 0.38, iry * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isSharingan) {
      ctx.strokeStyle = '#1A0505';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(ix, iy, irx * 0.58, iry * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Auténtico tomoe curvo en coma del Sharingan (NO puntos simples)
      for (let k = 0; k < 3; k += 1) {
        const a = (k / 3) * Math.PI * 2 + 0.35;
        const tx = ix + Math.cos(a) * irx * 0.58;
        const ty = iy + Math.sin(a) * iry * 0.58;
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(a + Math.PI * 0.52);
        ctx.fillStyle = '#090202';
        ctx.beginPath();
        ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.quadraticCurveTo(13, -6, 12, 8);
        ctx.quadraticCurveTo(5, 2, 0, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (isSixEyes) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(ix, iy, irx * 0.62, iry * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 8; k += 1) {
        const a = (k / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(ix + Math.cos(a) * irx * 0.35, iy + Math.sin(a) * iry * 0.35);
        ctx.lineTo(ix + Math.cos(a) * irx * 0.92, iy + Math.sin(a) * iry * 0.92);
        ctx.strokeStyle = 'rgba(255,255,255,0.58)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
    }

    if (isSpecial || isCharging) {
      ctx.strokeStyle = isSpecial ? 'rgba(255,255,255,0.95)' : 'rgba(254,240,138,0.72)';
      ctx.lineWidth = isSpecial ? 4.2 : 3;
      ctx.beginPath();
      ctx.ellipse(ix, iy, irx * 0.8, iry * 0.8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Pupila
    const pScale = isSpecial ? 0.66 : isCharging ? 0.8 : isAttack ? 0.86 : expression === 'victory' ? 1.08 : 1.0;
    ctx.fillStyle = '#07090F';
    if (isSage && isKurama) {
      // Cruz icónica Modo Sabio de los Seis Caminos (barra horizontal + hendidura vertical Kurama)
      drawRoundedRectPath(ctx, ix - irx * 0.72, iy - 6.5, irx * 1.44, 13, 3.5);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(ix, iy, 6.2 * pScale, iry * 0.74, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (isSage) {
      drawRoundedRectPath(ctx, ix - irx * 0.72, iy - 7.5, irx * 1.44, 15, 4);
      ctx.fill();
    } else if (isKurama || effectiveIrisStyle === 'cat_slit') {
      ctx.beginPath();
      ctx.ellipse(ix, iy, 6 * pScale, iry * 0.76, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (isPower) {
      ctx.fillRect(ix - 5, iy - iry * 0.58, 10, iry * 1.16);
      ctx.fillRect(ix - irx * 0.58, iy - 5, irx * 1.16, 10);
    } else if (!isByakugan && !isRinnegan) {
      const pR = (effectiveIrisStyle === 'dbz_solid' ? 10 : effectiveIrisStyle === 'naruto_sapphire' ? 17 : 13.5) * pScale;
      ctx.beginPath();
      ctx.ellipse(ix, iy + 1, pR, pR * 1.08, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brillos nítidos y fibras radiales por estilo de estudio anime
    if (!isRinnegan && !isByakugan) {
      if (effectiveIrisStyle === 'naruto_sapphire' || effectiveIrisStyle === 'jewel_gradient' || effectiveIrisStyle === 'shonen_rich') {
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2;
        for (let k = 0; k < 10; k += 1) {
          const ang = (k / 10) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(ix + Math.cos(ang) * irx * 0.42, iy + Math.sin(ang) * iry * 0.42);
          ctx.lineTo(ix + Math.cos(ang) * irx * 0.88, iy + Math.sin(ang) * iry * 0.88);
          ctx.stroke();
        }
      }
      if (effectiveIrisStyle === 'jewel_gradient') {
        // Destello inferior luminoso estilo Demon Slayer / Ufotable
        ctx.fillStyle = 'rgba(255,255,255,0.52)';
        ctx.beginPath();
        ctx.ellipse(ix, iy + iry * 0.48, irx * 0.52, iry * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.82)';
        ctx.lineWidth = isToriyama ? 4 : 5.5;
        ctx.beginPath();
        ctx.arc(ix, iy + 4, irx * 0.62, Math.PI * 0.2, Math.PI * 0.8);
        ctx.stroke();
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ix - irx * 0.34, iy - iry * 0.34, isToriyama ? 8.5 : 12, isToriyama ? 7 : 10, -0.32, 0, Math.PI * 2);
      ctx.fill();
      if (!isToriyama && profile.eyeStyle !== 'buu_maniac') {
        ctx.beginPath();
        ctx.arc(ix + irx * 0.34, iy + iry * 0.28, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore(); // end clip

  // Contorno completo de tinta anime (Toriyama exige borde inferior y lateral firme)
  traceEyeShape(ctx, profile.eyeStyle, halfW, halfH, isIntense, topSq);
  ctx.strokeStyle = isSixEyes ? '#E2E8F0' : ink;
  ctx.lineWidth = isToriyama ? 8 : 5.5;
  ctx.stroke();

  // Pestaña superior gruesa afilada (estilo key-animation japonés)
  ctx.strokeStyle = isSixEyes ? '#F8FAFC' : ink;
  ctx.lineWidth = 12.5 * profile.lashWeight;
  ctx.beginPath();
  if (profile.eyeStyle === 'goku_ssj_toriyama' || profile.eyeStyle === 'goku_ssj3_ridge') {
    const outerY = -halfH * (profile.eyeStyle === 'goku_ssj3_ridge' ? 0.84 : 0.94) + topSq * 0.7;
    const innerY = -halfH * (isIntense ? 0.0 : 0.16) + topSq;
    ctx.moveTo(-halfW * 1.04, outerY + 6);
    ctx.lineTo(-halfW * 0.56, outerY - 8);
    ctx.lineTo(halfW * 1.02, innerY);
  } else if (profile.eyeStyle === 'luffy_oda' || profile.eyeStyle === 'rocklee_bold' || profile.eyeStyle === 'chopper_star') {
    const rX = halfW * 0.86;
    const rY = halfH * (isIntense ? 0.92 : 1.08);
    ctx.ellipse(0, 0, rX, rY, 0, Math.PI * 1.08, Math.PI * 1.92);
  } else if (profile.eyeStyle === 'naruto_fox') {
    const topY = -halfH * (isIntense ? 0.88 : 1.06) + topSq;
    ctx.moveTo(-halfW * 0.96, 4);
    ctx.bezierCurveTo(-halfW * 0.84, topY, halfW * 0.64, topY - 4, halfW * 0.96, -halfH * (isIntense ? 0.14 : 0.3) + topSq);
  } else if (profile.eyeStyle === 'sasuke_uchiha' || profile.eyeStyle === 'sukuna_king' || profile.eyeStyle === 'bakugo_mha' || profile.eyeStyle === 'vegeta_prince') {
    ctx.moveTo(-halfW * 1.08, -halfH * 0.88 + topSq);
    ctx.lineTo(-halfW * 0.2, -halfH * 0.68 + topSq);
    ctx.lineTo(halfW * 1.02, (isIntense ? 8 : -2) + topSq);
  } else if (profile.eyeStyle === 'levi_aot' || profile.eyeStyle === 'kakashi_lazy') {
    ctx.moveTo(-halfW * 1.02, -halfH * 0.32 + topSq);
    ctx.lineTo(halfW * 0.98, -halfH * 0.28 + topSq);
  } else if (profile.eyeStyle === 'goku_base_toriyama') {
    ctx.moveTo(-halfW * 0.92, -halfH * 0.14 + topSq * 0.6);
    ctx.quadraticCurveTo(-halfW * 0.72, -halfH * 1.18 + topSq, halfW * 0.08, -halfH * 1.06 + topSq);
    ctx.quadraticCurveTo(halfW * 0.78, -halfH * 0.9, halfW * 0.96, -halfH * (isIntense ? 0.25 : 0.42) + topSq);
  } else {
    ctx.moveTo(-halfW * 0.96, -halfH * 0.3 + topSq * 0.6);
    ctx.bezierCurveTo(-halfW * 0.56, -halfH * 1.06 + topSq, halfW * 0.56, -halfH * 1.02 + topSq, halfW * 0.96, -halfH * 0.22 + topSq);
  }
  ctx.stroke();

  // Pliegue de doble párpado anime (futae) + pestaña exterior inferior fina
  if (profile.eyeStyle !== 'buu_sleepy' && profile.eyeStyle !== 'saitama_opm' && profile.eyeStyle !== 'luffy_oda') {
    ctx.strokeStyle = isSixEyes ? 'rgba(226,232,240,0.8)' : 'rgba(15, 23, 42, 0.48)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.62, -halfH * 0.92 + topSq);
    ctx.quadraticCurveTo(0, -halfH * 1.16 + topSq, halfW * 0.58, -halfH * 0.78 + topSq);
    ctx.stroke();
    // Piquito fino de esquina exterior
    ctx.strokeStyle = isSixEyes ? '#F8FAFC' : ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.92, -halfH * 0.1 + topSq * 0.5);
    ctx.lineTo(-halfW * 1.08, -halfH * 0.28 + topSq * 0.5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawEyebrow(
  ctx: CanvasRenderingContext2D,
  profile: CharacterFaceProfile,
  side: -1 | 1,
  expression: FaceAtlasExpression,
  browHex: string
): void {
  if (profile.browStyle === 'none' || profile.browStyle === 'none_ssj3') return;

  ctx.save();
  if (side === 1) ctx.scale(-1, 1);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const isHurt = expression === 'hurt';
  const isKo = expression === 'ko';
  const isCharge = expression === 'charging';
  const isAttack = expression === 'attack';
  const isSpecial = expression === 'special';
  const isVictory = expression === 'victory';

  const thick =
    profile.browStyle === 'caterpillar'
      ? 32
      : profile.browStyle === 'rengoku_flame'
      ? 24
      : profile.browStyle === 'saiyan_gold_lock' || profile.browStyle === 'vegeta_spike'
      ? 20
      : profile.browStyle === 'naruto_arch' || profile.browStyle === 'hero_bold' || profile.browStyle === 'goku_base_arch'
      ? 16
      : 12;

  let outerX = -76;
  let outerY = -72;
  let innerX = 72;
  let innerY = -62;

  switch (profile.browStyle) {
    case 'saiyan_gold_lock':
      outerX = -82;
      outerY = -64;
      innerX = 76;
      innerY = -20; // pegada al borde del ojo estilo Goku SSJ
      break;
    case 'vegeta_spike':
      outerX = -86;
      outerY = -80;
      innerX = 74;
      innerY = -18;
      break;
    case 'goku_base_arch':
      outerX = -72;
      outerY = -76;
      innerX = 68;
      innerY = -68;
      break;
    case 'naruto_arch':
      outerX = -76;
      outerY = -76;
      innerX = 72;
      innerY = -58;
      break;
    case 'zenitsu_worry':
      outerX = -74;
      outerY = -52;
      innerX = 68;
      innerY = -86;
      break;
    case 'piccolo_ridge':
      outerX = -80;
      outerY = -66;
      innerX = 74;
      innerY = -26;
      break;
    case 'stoic_flat':
      outerX = -72;
      outerY = -58;
      innerX = 68;
      innerY = -54;
      break;
    case 'soft_curved':
      outerX = -68;
      outerY = -80;
      innerX = 64;
      innerY = -74;
      break;
    case 'sanji_curl':
      outerX = -62;
      outerY = -74;
      innerX = 56;
      innerY = -64;
      break;
    case 'rengoku_flame':
      outerX = -84;
      outerY = -82;
      innerX = 76;
      innerY = -42;
      break;
    case 'villain_v':
      outerX = -80;
      outerY = -76;
      innerX = 72;
      innerY = -24;
      break;
    default:
      outerY = -72;
      innerY = -56;
      break;
  }

  if (isSpecial) {
    outerY -= 16;
    innerY += 18;
  } else if (isCharge) {
    outerY -= 10;
    innerY += 18;
  } else if (isAttack) {
    outerY -= 8;
    innerY += 14;
  } else if (isHurt) {
    outerY += 10;
    innerY -= 26;
  } else if (isKo) {
    outerY += 20;
    innerY -= 16;
  } else if (isVictory) {
    outerY -= 6;
    innerY -= 4;
  }

  // Trazo caligráfico afilado (grueso en el centro/entrecejo, punta aguda exterior estilo manga)
  const buildTaperedBrow = () => {
    const midX = (outerX + innerX) * 0.48;
    const isArched =
      profile.browStyle === 'soft_curved' ||
      profile.browStyle === 'goku_base_arch' ||
      profile.browStyle === 'naruto_arch' ||
      profile.browStyle === 'caterpillar';
    const isFlame = profile.browStyle === 'rengoku_flame';
    const midY = isArched ? Math.min(outerY, innerY) - 22 : (outerY + innerY) * 0.5;
    ctx.beginPath();
    if (isFlame) {
      ctx.moveTo(outerX, outerY);
      ctx.lineTo(-28, outerY - 28 - thick * 0.4);
      ctx.lineTo(14, outerY - 12 - thick * 0.35);
      ctx.lineTo(innerX, innerY - thick * 0.55);
      ctx.lineTo(innerX + 2, innerY + thick * 0.52);
      ctx.lineTo(12, outerY - 4 + thick * 0.3);
      ctx.lineTo(-24, outerY - 12 + thick * 0.28);
    } else {
      ctx.moveTo(outerX, outerY + 2);
      ctx.quadraticCurveTo(midX, midY - thick * 0.66, innerX, innerY - thick * 0.56);
      ctx.lineTo(innerX + 3, innerY + thick * 0.52);
      ctx.quadraticCurveTo(midX, midY + thick * 0.48, outerX, outerY + 2);
    }
    ctx.closePath();
  };

  if (profile.browOutlineColor) {
    buildTaperedBrow();
    ctx.strokeStyle = profile.browOutlineColor;
    ctx.lineWidth = 7.5;
    ctx.stroke();
  }

  buildTaperedBrow();
  ctx.fillStyle = browHex;
  ctx.fill();

  // Rizo característico de Sanji en el extremo interior
  if (profile.browStyle === 'sanji_curl') {
    ctx.strokeStyle = profile.browOutlineColor || '#713F12';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(innerX - 6, innerY - 10, 12, 0.2, Math.PI * 1.8);
    ctx.stroke();
  }

  // Líneas de tensión en el entrecejo al cargar / atacar / definitiva
  if (isCharge || isAttack || isSpecial) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(innerX + 8, innerY - 14);
    ctx.lineTo(innerX + 6, innerY + 14);
    ctx.stroke();
  }

  ctx.restore();
}

function drawMouthLayer(
  ctx: CanvasRenderingContext2D,
  profile: CharacterFaceProfile,
  expression: FaceAtlasExpression,
  facialMark?: ChibiFacialMark
): void {
  // Ocultar boca 2D cuando el personaje lleva máscara opaca, bambú 3D o calavera 3D
  if (
    profile.fixedMarks?.includes('kakashi_mask') ||
    facialMark === 'bamboo' ||
    facialMark === 'skull_face'
  ) {
    return;
  }
  const ink = '#1A0B0E';
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (expression === 'ko') {
    // Boca entreabierta mareada/KO clásica de anime
    ctx.fillStyle = '#4C0519';
    ctx.beginPath();
    ctx.ellipse(0, 12, 34, 18, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDA4AF';
    ctx.beginPath();
    ctx.ellipse(4, 21, 18, 9, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 9.5;
    ctx.beginPath();
    ctx.ellipse(0, 12, 34, 18, 0.08, 0, Math.PI * 2);
    ctx.stroke();
  } else if (expression === 'hurt') {
    ctx.beginPath();
    ctx.moveTo(-80, 0);
    ctx.quadraticCurveTo(0, -34, 80, 0);
    ctx.quadraticCurveTo(0, 40, -80, 0);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 9.5;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-70, 2);
    ctx.lineTo(70, 2);
    for (let tx = -42; tx <= 42; tx += 21) {
      ctx.moveTo(tx, -16);
      ctx.lineTo(tx, 18);
    }
    ctx.stroke();
  } else if (expression === 'charging' || expression === 'attack' || expression === 'special') {
    const isSpecial = expression === 'special';
    const isAttack = expression === 'attack';

    if (expression === 'charging' && (profile.eyeStyle === 'goku_ssj_toriyama' || profile.eyeStyle === 'goku_ssj3_ridge' || profile.eyeStyle === 'vegeta_prince')) {
      // Clásico grito/dientes apretados de Dragon Ball al cargar Ki
      ctx.beginPath();
      ctx.moveTo(-74, -16);
      ctx.quadraticCurveTo(0, -24, 74, -16);
      ctx.lineTo(68, 22);
      ctx.quadraticCurveTo(0, 30, -68, 22);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 9;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-68, 3);
      ctx.lineTo(68, 3);
      for (let tx = -44; tx <= 44; tx += 22) {
        ctx.moveTo(tx, -16);
        ctx.lineTo(tx, 22);
      }
      ctx.stroke();
    } else {
      ctx.beginPath();
      if (isSpecial) {
        ctx.moveTo(-88, -28);
        ctx.quadraticCurveTo(0, -52, 88, -28);
        ctx.bezierCurveTo(84, 58, -84, 58, -88, -28);
      } else if (isAttack) {
        ctx.moveTo(-76, -20);
        ctx.quadraticCurveTo(0, -38, 76, -20);
        ctx.bezierCurveTo(70, 48, -70, 48, -76, -20);
      } else {
        ctx.moveTo(-62, -18);
        ctx.quadraticCurveTo(0, -30, 62, -18);
        ctx.bezierCurveTo(64, 36, -64, 36, -62, -18);
      }
      ctx.closePath();
      ctx.fillStyle = '#5B0E1D';
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-94, -46, 188, isSpecial ? 32 : 28);
      if (!isAttack) ctx.fillRect(-70, isSpecial ? 32 : 18, 140, 22);
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.ellipse(0, isSpecial ? 34 : 26, isSpecial ? 48 : 38, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      if (isSpecial || profile.mouthStyle === 'demon_fang' || profile.mouthStyle === 'maniac_teeth' || profile.id === 'naruto') {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(-52, -22);
        ctx.lineTo(-42, 0);
        ctx.lineTo(-32, -22);
        ctx.moveTo(32, -22);
        ctx.lineTo(42, 0);
        ctx.lineTo(52, -22);
        ctx.fill();
      }
      ctx.restore();
      ctx.lineWidth = isSpecial ? 10.5 : 9;
      ctx.strokeStyle = ink;
      ctx.stroke();
    }
  } else if (expression === 'victory') {
    if (profile.mouthStyle === 'd_grin' || profile.mouthStyle === 'naruto_grin' || profile.mouthStyle === 'allmight_smile' || profile.mouthStyle === 'buu_goofy') {
      ctx.beginPath();
      ctx.moveTo(-80, -18);
      ctx.quadraticCurveTo(0, -10, 80, -18);
      ctx.quadraticCurveTo(68, 42, 0, 42);
      ctx.quadraticCurveTo(-68, 42, -80, -18);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 9;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-64, 10);
      ctx.lineTo(64, 10);
      ctx.stroke();
    } else {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 9.5;
      ctx.beginPath();
      ctx.moveTo(-54, 10);
      ctx.quadraticCurveTo(10, 24, 64, -14);
      ctx.stroke();
    }
  } else {
    switch (profile.mouthStyle) {
      case 'd_grin':
      case 'buu_goofy': {
        ctx.beginPath();
        ctx.moveTo(-78, -20);
        ctx.quadraticCurveTo(0, -8, 78, -20);
        ctx.quadraticCurveTo(66, 40, 0, 40);
        ctx.quadraticCurveTo(-66, 40, -78, -20);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 9;
        ctx.strokeStyle = ink;
        ctx.stroke();
        if (profile.mouthStyle === 'd_grin') {
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-64, 8);
          ctx.lineTo(64, 8);
          ctx.stroke();
        }
        break;
      }
      case 'allmight_smile': {
        ctx.beginPath();
        ctx.moveTo(-90, -24);
        ctx.quadraticCurveTo(0, -6, 90, -24);
        ctx.quadraticCurveTo(78, 36, 0, 36);
        ctx.quadraticCurveTo(-78, 36, -90, -24);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 9.5;
        ctx.strokeStyle = ink;
        ctx.stroke();
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (let tx = -54; tx <= 54; tx += 27) {
          ctx.moveTo(tx, -12);
          ctx.lineTo(tx, 30);
        }
        ctx.stroke();
        break;
      }
      case 'naruto_grin': {
        // Sonrisa energética icónica de Naruto (curva ancha luminosa)
        ctx.strokeStyle = ink;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(-66, -6);
        ctx.quadraticCurveTo(0, 34, 66, -10);
        ctx.stroke();
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-72, -12);
        ctx.lineTo(-62, -2);
        ctx.moveTo(72, -16);
        ctx.lineTo(62, -6);
        ctx.stroke();
        break;
      }
      case 'goku_smile': {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 9.5;
        ctx.beginPath();
        ctx.moveTo(-54, -2);
        ctx.quadraticCurveTo(4, 24, 58, -10);
        ctx.stroke();
        break;
      }
      case 'dbz_grit': {
        ctx.beginPath();
        ctx.moveTo(-68, -14);
        ctx.lineTo(68, -14);
        ctx.lineTo(62, 18);
        ctx.lineTo(-62, 18);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 8.5;
        ctx.strokeStyle = ink;
        ctx.stroke();
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-62, 2);
        ctx.lineTo(62, 2);
        for (let tx = -38; tx <= 38; tx += 19) {
          ctx.moveTo(tx, -12);
          ctx.lineTo(tx, 16);
        }
        ctx.stroke();
        break;
      }
      case 'maniac_teeth':
      case 'shark_smirk': {
        ctx.beginPath();
        ctx.moveTo(-78, -12);
        ctx.quadraticCurveTo(0, -28, 78, -12);
        ctx.quadraticCurveTo(56, 30, 0, 28);
        ctx.quadraticCurveTo(-56, 30, -78, -12);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 8.5;
        ctx.strokeStyle = ink;
        ctx.stroke();
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let tx = -46; tx <= 46; tx += 22) {
          ctx.moveTo(tx, -18);
          ctx.lineTo(tx + 8, 22);
        }
        ctx.stroke();
        break;
      }
      case 'demon_fang': {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 9.5;
        ctx.beginPath();
        ctx.moveTo(-62, 6);
        ctx.quadraticCurveTo(10, 22, 66, -16);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(28, 2);
        ctx.lineTo(38, 22);
        ctx.lineTo(48, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'freezer_lips': {
        ctx.strokeStyle = '#6B21A8';
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(-48, 8);
        ctx.quadraticCurveTo(12, 16, 56, -10);
        ctx.stroke();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 5;
        ctx.stroke();
        break;
      }
      case 'cat_w': {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(-42, 0);
        ctx.quadraticCurveTo(-22, 22, 0, 0);
        ctx.quadraticCurveTo(22, 22, 42, 0);
        ctx.stroke();
        break;
      }
      case 'vegeta_smirk': {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(-48, 12);
        ctx.quadraticCurveTo(14, 14, 62, -14);
        ctx.stroke();
        break;
      }
      case 'frown_intense': {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 9.5;
        ctx.beginPath();
        ctx.moveTo(-48, 14);
        ctx.quadraticCurveTo(0, -6, 48, 14);
        ctx.stroke();
        break;
      }
      case 'poker_line':
      case 'stoic_flat': {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 8.5;
        ctx.beginPath();
        ctx.moveTo(-38, 4);
        ctx.lineTo(38, 4);
        ctx.stroke();
        break;
      }
      case 'dbz_serious': {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(-52, 6);
        ctx.quadraticCurveTo(0, -2, 52, 6);
        ctx.stroke();
        break;
      }
      default: {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(-50, -2);
        ctx.quadraticCurveTo(0, 18, 50, -4);
        ctx.stroke();
        break;
      }
    }
  }

  ctx.restore();
}

function drawFixedMarksLayer(
  ctx: CanvasRenderingContext2D,
  profile: CharacterFaceProfile,
  leftEyeX: number,
  rightEyeX: number,
  eyeY: number,
  mouthY: number,
  skinColor: string
): void {
  const marks = profile.fixedMarks;
  if (!marks || marks.length === 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const m of marks) {
    if (m === 'naruto_whiskers') {
      // 3 bigotes GRUESOS, oscuros y bien separados por mejilla -> lectura instantánea en 2.5D!
      ctx.strokeStyle = '#2B150B';
      ctx.lineWidth = 13.5;
      for (const s of [-1, 1] as const) {
        const cx = s === -1 ? leftEyeX - 18 : rightEyeX + 18;
        for (let k = -1; k <= 1; k += 1) {
          ctx.beginPath();
          ctx.moveTo(cx - s * 46, eyeY + 84 + k * 28);
          ctx.lineTo(cx + s * 44, eyeY + 82 + k * 34);
          ctx.stroke();
        }
      }
    } else if (m === 'naruto_bridge_shadow') {
      ctx.fillStyle = 'rgba(180, 83, 9, 0.14)';
      ctx.beginPath();
      ctx.ellipse(256, eyeY + 60, 42, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (m === 'buu_cheeks') {
      for (const bx of [leftEyeX - 30, rightEyeX + 30]) {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
        ctx.beginPath();
        ctx.ellipse(bx, eyeY + 76, 38, 22, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (m === 'widow_shadow') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
      ctx.beginPath();
      ctx.moveTo(212, eyeY - 120);
      ctx.lineTo(256, eyeY - 72);
      ctx.lineTo(300, eyeY - 120);
      ctx.closePath();
      ctx.fill();
    } else if (m === 'luffy_scar') {
      ctx.strokeStyle = '#7F1D1D';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(rightEyeX - 38, eyeY + 62);
      ctx.quadraticCurveTo(rightEyeX + 2, eyeY + 82, rightEyeX + 42, eyeY + 58);
      ctx.stroke();
      for (const dx of [-15, 15]) {
        ctx.beginPath();
        ctx.moveTo(rightEyeX + dx, eyeY + 52);
        ctx.lineTo(rightEyeX + dx, eyeY + 82);
        ctx.stroke();
      }
    } else if (m === 'tanjiro_scar') {
      // Marca de fuego en la frente izquierda de Tanjiro (derecha del espectador)
      ctx.fillStyle = '#991B1B';
      ctx.beginPath();
      ctx.moveTo(rightEyeX - 30, eyeY - 94);
      ctx.lineTo(rightEyeX - 10, eyeY - 148);
      ctx.lineTo(rightEyeX + 12, eyeY - 114);
      ctx.lineTo(rightEyeX + 34, eyeY - 138);
      ctx.lineTo(rightEyeX + 38, eyeY - 82);
      ctx.lineTo(rightEyeX + 12, eyeY - 64);
      ctx.lineTo(rightEyeX - 18, eyeY - 68);
      ctx.closePath();
      ctx.fill();
    } else if (m === 'hisoka_paint') {
      // Estrella carmesí en mejilla derecha (izq. espectador) y lágrima turquesa en izquierda (der. espectador)
      ctx.fillStyle = '#E11D48';
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
        const r = i % 2 === 0 ? 22 : 9;
        const px = leftEyeX - 12 + Math.cos(a) * r;
        const py = eyeY + 86 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#06B6D4';
      ctx.beginPath();
      ctx.moveTo(rightEyeX + 12, eyeY + 64);
      ctx.bezierCurveTo(rightEyeX + 30, eyeY + 90, rightEyeX + 26, eyeY + 110, rightEyeX + 12, eyeY + 112);
      ctx.bezierCurveTo(rightEyeX - 2, eyeY + 110, rightEyeX - 6, eyeY + 90, rightEyeX + 12, eyeY + 64);
      ctx.closePath();
      ctx.fill();
    } else if (m === 'ssj3_brow_ridge') {
      // Auténtico arco óseo sombreado de Goku SSJ3 en tono piel oscuro (NO cejas dibujadas!)
      const darkSkin = `#${new THREE.Color(skinColor || '#F3C39C').multiplyScalar(0.68).getHexString()}`;
      const deeperSkin = `#${new THREE.Color(skinColor || '#F3C39C').multiplyScalar(0.45).getHexString()}`;
      const g = ctx.createLinearGradient(0, eyeY - 72, 0, eyeY + 12);
      g.addColorStop(0, darkSkin);
      g.addColorStop(0.55, deeperSkin);
      g.addColorStop(1, 'rgba(120, 53, 15, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 88, eyeY - 68);
      ctx.quadraticCurveTo(256, eyeY - 4, rightEyeX + 88, eyeY - 68);
      ctx.lineTo(rightEyeX + 82, eyeY + 12);
      ctx.quadraticCurveTo(256, eyeY + 28, leftEyeX - 82, eyeY + 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = deeperSkin;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(234, eyeY - 38);
      ctx.lineTo(256, eyeY - 6);
      ctx.lineTo(278, eyeY - 38);
      ctx.stroke();
    } else if (m === 'majin_m') {
      ctx.strokeStyle = '#0B0F1A';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(216, eyeY - 134);
      ctx.lineTo(230, eyeY - 76);
      ctx.lineTo(256, eyeY - 112);
      ctx.lineTo(282, eyeY - 76);
      ctx.lineTo(296, eyeY - 134);
      ctx.stroke();
    } else if (m === 'shaolin_dots') {
      ctx.fillStyle = '#78350F';
      for (let r = 0; r < 2; r += 1) {
        for (let c = -1; c <= 1; c += 1) {
          ctx.beginPath();
          ctx.arc(256 + c * 30, eyeY - 106 - r * 26, 8.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (m === 'third_eye') {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(256, eyeY - 104, 17, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.ellipse(256, eyeY - 104, 8, 17, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (m === 'byakugo_diamond') {
      ctx.fillStyle = '#7C3AED';
      ctx.beginPath();
      ctx.moveTo(256, eyeY - 136);
      ctx.lineTo(276, eyeY - 108);
      ctx.lineTo(256, eyeY - 80);
      ctx.lineTo(236, eyeY - 108);
      ctx.closePath();
      ctx.fill();
    } else if (m === 'gaara_kanji') {
      // Kanji 愛 en la frente izquierda de Gaara (derecha del espectador)
      ctx.fillStyle = '#DC2626';
      ctx.font = 'bold 54px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('愛', rightEyeX + 4, eyeY - 82);
    } else if (m === 'gaara_rings') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      for (const ex of [leftEyeX, rightEyeX]) {
        ctx.beginPath();
        ctx.ellipse(ex, eyeY + 8, 72, 58, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (m === 'itachi_tears' || m === 'levi_undereye' || m === 'hawks_mark') {
      ctx.strokeStyle = m === 'levi_undereye' ? '#334155' : '#0F172A';
      ctx.lineWidth = m === 'levi_undereye' ? 5.5 : 7.5;
      for (const s of [-1, 1] as const) {
        const ex = s === -1 ? leftEyeX : rightEyeX;
        if (m === 'levi_undereye') {
          ctx.beginPath();
          ctx.moveTo(ex - 46, eyeY + 50);
          ctx.quadraticCurveTo(ex, eyeY + 62, ex + 46, eyeY + 50);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(ex - s * 18, eyeY + 42);
          ctx.lineTo(ex - s * 4, eyeY + 118);
          ctx.stroke();
        }
      }
    } else if (m === 'sukuna_marks') {
      ctx.strokeStyle = '#090C14';
      ctx.lineWidth = 10.5;
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 50, eyeY + 62);
      ctx.lineTo(leftEyeX + 18, eyeY + 78);
      ctx.moveTo(rightEyeX + 50, eyeY + 62);
      ctx.lineTo(rightEyeX - 18, eyeY + 78);
      ctx.moveTo(leftEyeX + 14, eyeY + 38);
      ctx.lineTo(rightEyeX - 14, eyeY + 38);
      ctx.moveTo(206, eyeY - 108);
      ctx.quadraticCurveTo(256, eyeY - 76, 306, eyeY - 108);
      ctx.stroke();
      ctx.fillStyle = '#090C14';
      for (const ex of [leftEyeX, rightEyeX]) {
        ctx.beginPath();
        ctx.ellipse(ex, eyeY + 48, 38, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (m === 'todoroki_burn') {
      const g = ctx.createRadialGradient(rightEyeX + 12, eyeY - 6, 12, rightEyeX + 12, eyeY - 6, 76);
      g.addColorStop(0, 'rgba(153, 27, 27, 0.92)');
      g.addColorStop(0.65, 'rgba(220, 38, 38, 0.7)');
      g.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(rightEyeX + 12, eyeY - 6, 78, 0, Math.PI * 2);
      ctx.fill();
    } else if (m === 'freezer_liner') {
      ctx.strokeStyle = '#6B21A8';
      ctx.lineWidth = 8.5;
      for (const s of [-1, 1] as const) {
        const ex = s === -1 ? leftEyeX : rightEyeX;
        ctx.beginPath();
        ctx.moveTo(ex - s * 22, eyeY + 46);
        ctx.lineTo(ex - s * 4, mouthY - 2);
        ctx.stroke();
      }
    } else if (m === 'cell_lines') {
      ctx.strokeStyle = '#1E1B4B';
      ctx.lineWidth = 12;
      for (const s of [-1, 1] as const) {
        const ex = s === -1 ? leftEyeX : rightEyeX;
        ctx.beginPath();
        ctx.moveTo(ex + s * 36, eyeY + 34);
        ctx.lineTo(ex + s * 10, mouthY + 28);
        ctx.stroke();
      }
    } else if (m === 'piccolo_brow_lines') {
      ctx.strokeStyle = '#14532D';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(232, eyeY - 66);
      ctx.lineTo(246, eyeY - 34);
      ctx.moveTo(280, eyeY - 66);
      ctx.lineTo(266, eyeY - 34);
      ctx.stroke();
    } else if (m === 'shanks_scar') {
      // Tres cicatrices verticales sobre el ojo IZQUIERDO de Shanks (derecha del espectador)
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 7.5;
      for (const dx of [-18, 0, 18]) {
        ctx.beginPath();
        ctx.moveTo(rightEyeX + dx - 4, eyeY - 52);
        ctx.lineTo(rightEyeX + dx + 4, eyeY + 62);
        ctx.stroke();
      }
    } else if (m === 'sanemi_scars' || m === 'kenpachi_scar') {
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(148, eyeY + 4);
      ctx.lineTo(364, eyeY + 70);
      ctx.moveTo(212, eyeY + 108);
      ctx.lineTo(352, eyeY + 86);
      ctx.stroke();
    } else if (m === 'kirishima_scar') {
      // Cicatriz pequeña sobre el ojo DERECHO de Kirishima (izquierda del espectador)
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 18, eyeY - 62);
      ctx.lineTo(leftEyeX - 22, eyeY + 20);
      ctx.stroke();
    } else if (m === 'tengen_tattoo') {
      // Maquillaje llamativo alrededor del ojo IZQUIERDO de Tengen (derecha del espectador)
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(rightEyeX + 42, eyeY + 2, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(rightEyeX + 42, eyeY + 2, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (m === 'freckles') {
      ctx.fillStyle = '#451A03';
      for (const ex of [leftEyeX, rightEyeX]) {
        for (const [dx, dy] of [[-24, 64], [0, 74], [24, 64], [-10, 82], [10, 82]]) {
          ctx.beginPath();
          ctx.arc(ex + dx, eyeY + dy, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (m === 'mitsuri_moles') {
      ctx.fillStyle = '#451A03';
      for (const ex of [leftEyeX, rightEyeX]) {
        ctx.beginPath();
        ctx.arc(ex, eyeY + 64, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (m === 'kakashi_mask') {
      // Máscara ninja azul marino opaca de alta lectura cubriendo nariz y boca
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.moveTo(10, eyeY + 38);
      ctx.quadraticCurveTo(256, eyeY + 56, 502, eyeY + 38);
      ctx.lineTo(502, 512);
      ctx.lineTo(10, 512);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0B1120';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(10, eyeY + 38);
      ctx.quadraticCurveTo(256, eyeY + 56, 502, eyeY + 38);
      ctx.stroke();
    } else if (m === 'kakashi_scar') {
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(rightEyeX, eyeY - 66);
      ctx.lineTo(rightEyeX, eyeY + 56);
      ctx.stroke();
    } else if (m === 'inumaki_seal') {
      ctx.fillStyle = '#1E1B4B';
      for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.arc(256 + s * 88, mouthY + 4, 15, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (m === 'sage_eyeshadow') {
      ctx.fillStyle = 'rgba(234, 88, 12, 0.85)';
      for (const ex of [leftEyeX, rightEyeX]) {
        ctx.beginPath();
        ctx.ellipse(ex, eyeY - 2, 74, 54, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (m === 'allmight_shadow') {
      // Cuencas oscuras cónicas estilo cómic de All Might
      ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
      for (const s of [-1, 1] as const) {
        const ex = s === -1 ? leftEyeX : rightEyeX;
        ctx.beginPath();
        ctx.moveTo(ex - s * 78, eyeY - 38);
        ctx.lineTo(ex + s * 64, eyeY - 14);
        ctx.lineTo(ex + s * 46, eyeY + 44);
        ctx.lineTo(ex - s * 68, eyeY + 34);
        ctx.closePath();
        ctx.fill();
      }
    } else if (m === 'endeavor_flame_mask') {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.78)';
      for (const ex of [leftEyeX, rightEyeX]) {
        ctx.beginPath();
        ctx.ellipse(ex, eyeY + 2, 76, 42, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (m === 'rengoku_flare') {
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 7.5;
      for (const s of [-1, 1] as const) {
        const ex = s === -1 ? leftEyeX : rightEyeX;
        ctx.beginPath();
        ctx.moveTo(ex + s * 46, eyeY - 40);
        ctx.lineTo(ex + s * 82, eyeY - 62);
        ctx.stroke();
      }
    } else if (m === 'renji_tattoos') {
      ctx.strokeStyle = '#090C14';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 48, eyeY - 102);
      ctx.lineTo(leftEyeX + 34, eyeY - 122);
      ctx.moveTo(rightEyeX - 34, eyeY - 122);
      ctx.lineTo(rightEyeX + 48, eyeY - 102);
      ctx.stroke();
    } else if (m === 'saitama_cheek_line') {
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.38)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 18, eyeY + 84);
      ctx.quadraticCurveTo(leftEyeX, eyeY + 102, leftEyeX + 18, eyeY + 96);
      ctx.stroke();
    } else if (m === 'zoro_eye_scar') {
      // Continuación de la cicatriz vertical de Zoro (ceja izquierda hasta mejilla, visible incluso en hurt/ko)
      ctx.strokeStyle = '#9A3412';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.moveTo(rightEyeX + 6, eyeY - 96);
      ctx.lineTo(rightEyeX - 2, eyeY + 88);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 228, 214, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(rightEyeX + 10, eyeY - 92);
      ctx.lineTo(rightEyeX + 2, eyeY + 84);
      ctx.stroke();
    } else if (m === 'sanji_swirl') {
      // Barba sutil en la barbilla de Sanji para distinguir su silueta inferior junto a la ceja rizada
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(234, mouthY + 46);
      ctx.lineTo(240, mouthY + 62);
      ctx.moveTo(256, mouthY + 48);
      ctx.lineTo(256, mouthY + 66);
      ctx.moveTo(278, mouthY + 46);
      ctx.lineTo(272, mouthY + 62);
      ctx.stroke();
    } else if (m === 'muichiro_mist') {
      // Halo suave de niebla turquesa bajo los ojos de Muichiro
      for (const ex of [leftEyeX, rightEyeX]) {
        const mg = ctx.createRadialGradient(ex, eyeY + 26, 8, ex, eyeY + 26, 72);
        mg.addColorStop(0, 'rgba(45, 212, 191, 0.28)');
        mg.addColorStop(1, 'rgba(45, 212, 191, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(ex, eyeY + 26, 72, 34, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (m === 'bakugo_glare') {
      // Pliegues agresivos de ceño/ojera de Bakugo (expresión explosiva permanente)
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.56)';
      ctx.lineWidth = 4.5;
      for (const s of [-1, 1] as const) {
        const ex = s === -1 ? leftEyeX : rightEyeX;
        ctx.beginPath();
        ctx.moveTo(ex - s * 56, eyeY + 54);
        ctx.quadraticCurveTo(ex, eyeY + 62, ex + s * 48, eyeY + 44);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(244, eyeY - 46);
      ctx.lineTo(248, eyeY - 12);
      ctx.moveTo(268, eyeY - 46);
      ctx.lineTo(264, eyeY - 12);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function getFaceAtlasTexture512(
  profile: CharacterFaceProfile,
  expression: FaceAtlasExpression,
  eyeColor: string,
  skinColor: string,
  hairColor: string,
  facialMark: ChibiFacialMark,
  stageIndex: number
): THREE.Texture {
  const key = `atlas512_v6_${profile.id}_s${stageIndex}_${facialMark}_${eyeColor}_${skinColor}_${hairColor}_${expression}`;
  const cached = getCachedAtlas(key);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const empty = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat);
    empty.needsUpdate = true;
    return empty;
  }

  ctx.clearRect(0, 0, size, size);

  const eyeSpreadPx = 114 * profile.eyeSpreadScale;
  const leftEyeX = size * 0.5 - eyeSpreadPx;
  const rightEyeX = size * 0.5 + eyeSpreadPx;
  // Ojos ligeramente más bajos para dejar aire limpio bajo vinchas ninja y flequillos 3D
  const eyeY = 242 + profile.eyeYOffset;
  const mouthY = 406;

  // ---- CAPA 1 CACHEADA: Identidad fija (rubor tierno, sombra vincha, cicatrices, bigotes, máscara, nariz) ----
  const baseKey = `base512_v5_${profile.id}_s${stageIndex}_${facialMark}_${skinColor}`;
  const baseCanvas = getOrCreateBaseLayerCanvas(baseKey, (bctx) => {
    if (profile.blush) {
      for (const bx of [leftEyeX - 42, rightEyeX + 42]) {
        const bg = bctx.createRadialGradient(bx, eyeY + 72, 6, bx, eyeY + 72, 42);
        bg.addColorStop(0, 'rgba(251, 113, 133, 0.46)');
        bg.addColorStop(1, 'rgba(251, 113, 133, 0)');
        bctx.fillStyle = bg;
        bctx.beginPath();
        bctx.ellipse(bx, eyeY + 72, 42, 22, 0, 0, Math.PI * 2);
        bctx.fill();
      }
    }

    if (profile.headbandShadeHint) {
      const hg = bctx.createLinearGradient(0, 30, 0, 126);
      hg.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
      hg.addColorStop(1, 'rgba(15, 23, 42, 0)');
      bctx.fillStyle = hg;
      bctx.fillRect(28, 30, 456, 96);
    }

    drawFixedMarksLayer(bctx, profile, leftEyeX, rightEyeX, eyeY, mouthY, skinColor);

    const noseShade = `#${new THREE.Color(skinColor || '#F2C094').multiplyScalar(0.62).getHexString()}`;
    if (profile.noseStyle === 'dbz_notch') {
      bctx.strokeStyle = '#1E1108';
      bctx.lineWidth = 6;
      bctx.lineCap = 'round';
      bctx.lineJoin = 'round';
      bctx.beginPath();
      bctx.moveTo(254, eyeY + 56);
      bctx.lineTo(244, eyeY + 84);
      bctx.lineTo(260, eyeY + 84);
      bctx.stroke();
    } else if (profile.noseStyle === 'anime_v') {
      bctx.strokeStyle = noseShade;
      bctx.lineWidth = 6;
      bctx.lineCap = 'round';
      bctx.beginPath();
      bctx.moveTo(256, eyeY + 60);
      bctx.lineTo(248, eyeY + 86);
      bctx.lineTo(262, eyeY + 88);
      bctx.stroke();
    } else if (profile.noseStyle === 'dot') {
      bctx.fillStyle = noseShade;
      bctx.beginPath();
      bctx.ellipse(256, eyeY + 80, 6.5, 5, 0, 0, Math.PI * 2);
      bctx.fill();
    } else if (profile.noseStyle === 'shadow_line') {
      bctx.strokeStyle = noseShade;
      bctx.lineWidth = 5;
      bctx.beginPath();
      bctx.moveTo(256, eyeY + 54);
      bctx.lineTo(252, eyeY + 88);
      bctx.stroke();
    }
  });

  ctx.drawImage(baseCanvas, 0, 0);

  // ---- CAPA 2 DINÁMICA: Sombras y trazos de emoción, ojos, cejas, boca y FX por estado ----
  if (expression === 'ko') {
    const kg = ctx.createLinearGradient(0, 30, 0, 246);
    kg.addColorStop(0, 'rgba(30, 41, 59, 0.44)');
    kg.addColorStop(1, 'rgba(30, 41, 59, 0)');
    ctx.fillStyle = kg;
    ctx.fillRect(28, 30, 456, 216);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.lineWidth = 4;
    for (let gx = 92; gx <= 420; gx += 36) {
      ctx.beginPath();
      ctx.moveTo(gx, 46);
      ctx.lineTo(gx, 140 + (gx % 3) * 14);
      ctx.stroke();
    }
  }

  // Saitama "Modo Serio": sombreado dramático vertical en frente durante carga/ataque/definitiva
  if (
    profile.eyeStyle === 'saitama_opm' &&
    (expression === 'charging' || expression === 'attack' || expression === 'special')
  ) {
    const sg = ctx.createLinearGradient(0, 48, 0, eyeY + 12);
    sg.addColorStop(0, 'rgba(15, 23, 42, 0.38)');
    sg.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(64, 48, 384, eyeY - 36);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(234, eyeY - 32);
    ctx.lineTo(246, eyeY + 4);
    ctx.moveTo(278, eyeY - 32);
    ctx.lineTo(266, eyeY + 4);
    ctx.stroke();
  }

  // Líneas de tensión sutiles en pómulos durante carga/ataque/definitiva/daño
  if (expression === 'charging' || expression === 'attack' || expression === 'special' || expression === 'hurt') {
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.3)';
    ctx.lineWidth = 3.5;
    for (const s of [-1, 1] as const) {
      const cx = s === -1 ? leftEyeX - 24 : rightEyeX + 24;
      for (let t = 0; t < 2; t += 1) {
        ctx.beginPath();
        ctx.moveTo(cx - s * 12, eyeY + 74 + t * 14);
        ctx.lineTo(cx + s * 18, eyeY + 64 + t * 14);
        ctx.stroke();
      }
    }
  }

  const lowerHair = (hairColor || '').toLowerCase();
  const isBlond =
    lowerHair.includes('facc') ||
    lowerHair.includes('fde0') ||
    lowerHair.includes('fbbf') ||
    lowerHair.includes('eab3') ||
    lowerHair.includes('f59e');
  const browHex =
    profile.browColorOverride ||
    (isBlond ? '#FACC15' : lowerHair.includes('38bd') || lowerHair.includes('00d4') ? '#0EA5E9' : '#0B0F18');

  let defaultIris = profile.irisColorOverride || eyeColor || '#1E293B';
  if (
    (profile.irisStyle === 'kurama_slit' || profile.irisStyle === 'sage_kurama_cross') &&
    (expression === 'charging' || expression === 'attack' || expression === 'special')
  ) {
    defaultIris = '#EF4444';
  }
  if (
    profile.id === 'goku_ssj' ||
    profile.id === 'goku_ssj3' ||
    profile.id === 'goku_ssb' ||
    profile.id === 'goku_ssg' ||
    profile.id === 'goku_mui' ||
    profile.id === 'goku_ui_sign'
  ) {
    const low = (eyeColor || '').toLowerCase();
    if (
      low.includes('ef44') ||
      low.includes('dc26') ||
      low.includes('ff2e') ||
      low.includes('38bd') ||
      low.includes('00d4') ||
      low.includes('60a5') ||
      low.includes('e2e8') ||
      low.includes('cbd5') ||
      low.includes('f8fa')
    ) {
      defaultIris = eyeColor;
    } else {
      defaultIris = '#14B8A6';
    }
  }

  const leftIris = profile.leftIrisColorOverride || defaultIris;
  const rightIris = profile.rightIrisColorOverride || defaultIris;

  ctx.save();
  ctx.translate(leftEyeX, eyeY);
  drawSingleEye(ctx, profile, -1, expression, leftIris, facialMark);
  drawEyebrow(ctx, profile, -1, expression, browHex);
  ctx.restore();

  ctx.save();
  ctx.translate(rightEyeX, eyeY);
  drawSingleEye(ctx, profile, 1, expression, rightIris, facialMark);
  drawEyebrow(ctx, profile, 1, expression, browHex);
  ctx.restore();

  // Gafas rectangulares Quincy de Uryu dibujadas sobre los ojos para lectura nítida
  if (profile.fixedMarks?.includes('quincy_glasses')) {
    ctx.save();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 7;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.18)';
    for (const ex of [leftEyeX, rightEyeX]) {
      drawRoundedRectPath(ctx, ex - 86, eyeY - 52, 172, 108, 16);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(leftEyeX + 86, eyeY - 12);
    ctx.lineTo(rightEyeX - 86, eyeY - 12);
    ctx.moveTo(leftEyeX - 86, eyeY - 22);
    ctx.lineTo(leftEyeX - 116, eyeY - 28);
    ctx.moveTo(rightEyeX + 86, eyeY - 22);
    ctx.lineTo(rightEyeX + 116, eyeY - 28);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.lineWidth = 3.5;
    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.beginPath();
      ctx.moveTo(ex - 62, eyeY - 34);
      ctx.lineTo(ex - 36, eyeY - 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(256, mouthY);
  drawMouthLayer(ctx, profile, expression, facialMark);
  ctx.restore();

  // Gota de sudor anime SOLO en hurt / ko (NO en charging para no restar epicidad)
  if (expression === 'hurt' || expression === 'ko') {
    ctx.save();
    ctx.translate(446, 174);
    ctx.rotate(0.18);
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.bezierCurveTo(20, 6, 16, 28, 0, 30);
    ctx.bezierCurveTo(-16, 28, -20, 6, 0, -26);
    ctx.closePath();
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0C4A6E';
    ctx.stroke();
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.ellipse(-4.5, 7, 4, 8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Destellos de concentración / energía en charging (reemplaza gota cómica)
  if (expression === 'charging') {
    ctx.save();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.lineWidth = 4.5;
    for (const s of [-1, 1] as const) {
      const gx = s === -1 ? leftEyeX - 78 : rightEyeX + 78;
      ctx.beginPath();
      ctx.moveTo(gx, eyeY - 36);
      ctx.lineTo(gx + s * 16, eyeY - 54);
      ctx.moveTo(gx + s * 4, eyeY - 12);
      ctx.lineTo(gx + s * 22, eyeY - 18);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (expression === 'special') {
    ctx.save();
    ctx.translate(432, 138);
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-13, -4);
    ctx.quadraticCurveTo(-4, -4, -4, -13);
    ctx.moveTo(13, -4);
    ctx.quadraticCurveTo(4, -4, 4, -13);
    ctx.moveTo(-13, 4);
    ctx.quadraticCurveTo(-4, 4, -4, 13);
    ctx.moveTo(13, 4);
    ctx.quadraticCurveTo(4, 4, 4, 13);
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = FACE_ATLAS_ANISOTROPY;
  tex.needsUpdate = true;

  return setCachedAtlas(key, tex);
}
