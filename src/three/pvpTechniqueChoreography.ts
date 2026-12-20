import type { TechPoseId } from '../data/roomTowerTechniques';
import type { SemiChibiRig3D } from './semiChibiAnime3D';
import type { PvpFighterRig3D } from './pvpFighterMaterials3D';

export type PvpVfxStyle =
  | 'beam'
  | 'orb'
  | 'slash'
  | 'rush'
  | 'barrage'
  | 'domain'
  | 'summon'
  | 'lightning'
  | 'spiral'
  | 'heavy_slam';

export type PvpPostPoseKind =
  | 'none'
  | 'kick_high'
  | 'kick_spin'
  | 'sword_flash'
  | 'sword_cross'
  | 'santoryu'
  | 'stand_flurry'
  | 'domain_levitate'
  | 'kaioken_burst'
  | 'ui_counter'
  | 'one_finger'
  | 'saitama_serious';

export interface PvpTechniqueChoreography {
  poseId: TechPoseId;
  vfxStyle: PvpVfxStyle;
  postPoseKind: PvpPostPoseKind;
  totalDuration: number;
  windupRatio: number;
  lungeSpeed: number;
  screenShake: number;
  isGenkidama: boolean;
  overheadOrb: boolean;
  hasDomainSigil: boolean;
  secondaryColor: string;
}

export interface PvpCharSignature {
  strikePose: TechPoseId;
  specialPose: TechPoseId;
  ultimatePose: TechPoseId;
  strikeStyle: PvpVfxStyle;
  specialStyle: PvpVfxStyle;
  ultimateStyle: PvpVfxStyle;
  strikePost?: PvpPostPoseKind;
  specialPost?: PvpPostPoseKind;
  ultimatePost?: PvpPostPoseKind;
  secondaryColor?: string;
}

const CHAR_SIGNATURES: Record<string, PvpCharSignature> = {
  // Dragon Ball
  goku: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'kamehameha_cup_thrust',
    ultimatePose: 'overhead_gather_orb',
    strikeStyle: 'rush',
    specialStyle: 'beam',
    ultimateStyle: 'orb',
    strikePost: 'kaioken_burst',
    specialPost: 'kaioken_burst',
    ultimatePost: 'ui_counter',
    secondaryColor: '#38BDF8',
  },
  vegeta: {
    strikePose: 'heavy_hook_slam',
    specialPose: 'twin_palm_cannon',
    ultimatePose: 'one_hand_cannon',
    strikeStyle: 'rush',
    specialStyle: 'beam',
    ultimateStyle: 'orb',
    specialPost: 'kaioken_burst',
    ultimatePost: 'kaioken_burst',
    secondaryColor: '#FACC15',
  },
  gohan: {
    strikePose: 'heavy_hook_slam',
    specialPose: 'one_hand_cannon',
    ultimatePose: 'kamehameha_cup_thrust',
    strikeStyle: 'rush',
    specialStyle: 'beam',
    ultimateStyle: 'beam',
    ultimatePost: 'kaioken_burst',
    secondaryColor: '#A855F7',
  },
  piccolo: {
    strikePose: 'heavy_hook_slam',
    specialPose: 'finger_beam_snap',
    ultimatePose: 'one_hand_cannon',
    strikeStyle: 'rush',
    specialStyle: 'spiral',
    ultimateStyle: 'beam',
    specialPost: 'one_finger',
    secondaryColor: '#22C55E',
  },
  trunks: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'twin_blade_x',
    ultimatePose: 'overhead_gather_orb',
    strikeStyle: 'slash',
    specialStyle: 'slash',
    ultimateStyle: 'slash',
    strikePost: 'sword_flash',
    specialPost: 'sword_cross',
    ultimatePost: 'sword_flash',
    secondaryColor: '#38BDF8',
  },
  freezer: {
    strikePose: 'finger_beam_snap',
    specialPose: 'finger_beam_snap',
    ultimatePose: 'overhead_gather_orb',
    strikeStyle: 'lightning',
    specialStyle: 'beam',
    ultimateStyle: 'orb',
    strikePost: 'one_finger',
    specialPost: 'one_finger',
    secondaryColor: '#C084FC',
  },
  cell: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'kamehameha_cup_thrust',
    ultimatePose: 'overhead_gather_orb',
    strikeStyle: 'rush',
    specialStyle: 'beam',
    ultimateStyle: 'beam',
    secondaryColor: '#4ADE80',
  },
  buu: {
    strikePose: 'heavy_hook_slam',
    specialPose: 'one_hand_cannon',
    ultimatePose: 'overhead_gather_orb',
    strikeStyle: 'heavy_slam',
    specialStyle: 'barrage',
    ultimateStyle: 'orb',
    secondaryColor: '#F472B6',
  },
  broly: {
    strikePose: 'heavy_hook_slam',
    specialPose: 'twin_palm_cannon',
    ultimatePose: 'overhead_gather_orb',
    strikeStyle: 'heavy_slam',
    specialStyle: 'barrage',
    ultimateStyle: 'beam',
    strikePost: 'saitama_serious',
    ultimatePost: 'kaioken_burst',
    secondaryColor: '#4ADE80',
  },
  krilin: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'one_hand_cannon',
    ultimatePose: 'overhead_gather_orb',
    strikeStyle: 'rush',
    specialStyle: 'slash',
    ultimateStyle: 'slash',
    secondaryColor: '#FACC15',
  },
  tenshinhan: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'twin_palm_cannon',
    ultimatePose: 'twin_palm_cannon',
    strikeStyle: 'rush',
    specialStyle: 'beam',
    ultimateStyle: 'beam',
    secondaryColor: '#FACC15',
  },
  roshi: {
    strikePose: 'heavy_hook_slam',
    specialPose: 'kamehameha_cup_thrust',
    ultimatePose: 'kamehameha_cup_thrust',
    strikeStyle: 'rush',
    specialStyle: 'beam',
    ultimateStyle: 'beam',
    secondaryColor: '#F97316',
  },
  a17: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'one_hand_cannon',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'rush',
    specialStyle: 'barrage',
    ultimateStyle: 'domain',
    secondaryColor: '#38BDF8',
  },
  hit: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'chidori_sprint',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'rush',
    specialStyle: 'lightning',
    ultimateStyle: 'domain',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#A855F7',
  },

  // Naruto
  naruto: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'rasengan_lunge',
    ultimatePose: 'hand_seal_summon',
    strikeStyle: 'rush',
    specialStyle: 'spiral',
    ultimateStyle: 'orb',
    ultimatePost: 'kaioken_burst',
    secondaryColor: '#38BDF8',
  },
  sasuke: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'chidori_sprint',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'slash',
    specialStyle: 'lightning',
    ultimateStyle: 'domain',
    strikePost: 'sword_flash',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#A855F7',
  },
  sakura: {
    strikePose: 'heavy_hook_slam',
    specialPose: 'heavy_hook_slam',
    ultimatePose: 'heavy_hook_slam',
    strikeStyle: 'rush',
    specialStyle: 'heavy_slam',
    ultimateStyle: 'heavy_slam',
    specialPost: 'saitama_serious',
    ultimatePost: 'saitama_serious',
    secondaryColor: '#F472B6',
  },
  kakashi: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'chidori_sprint',
    ultimatePose: 'hand_seal_summon',
    strikeStyle: 'rush',
    specialStyle: 'lightning',
    ultimateStyle: 'domain',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#38BDF8',
  },
  rocklee: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'chidori_sprint',
    ultimatePose: 'heavy_hook_slam',
    strikeStyle: 'rush',
    specialStyle: 'rush',
    ultimateStyle: 'heavy_slam',
    strikePost: 'kick_high',
    specialPost: 'kick_spin',
    ultimatePost: 'kick_high',
    secondaryColor: '#22C55E',
  },
  guy: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'rapid_fist_barrage',
    ultimatePose: 'chidori_sprint',
    strikeStyle: 'rush',
    specialStyle: 'barrage',
    ultimateStyle: 'rush',
    strikePost: 'kick_high',
    specialPost: 'kick_spin',
    ultimatePost: 'kick_high',
    secondaryColor: '#EF4444',
  },
  gaara: {
    strikePose: 'hand_seal_summon',
    specialPose: 'one_hand_cannon',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'barrage',
    specialStyle: 'summon',
    ultimateStyle: 'domain',
    secondaryColor: '#F59E0B',
  },
  itachi: {
    strikePose: 'hand_seal_summon',
    specialPose: 'finger_beam_snap',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'barrage',
    specialStyle: 'domain',
    ultimateStyle: 'domain',
    specialPost: 'one_finger',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#EF4444',
  },
  minato: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'rasengan_lunge',
    ultimatePose: 'chidori_sprint',
    strikeStyle: 'slash',
    specialStyle: 'spiral',
    ultimateStyle: 'lightning',
    strikePost: 'sword_flash',
    secondaryColor: '#FACC15',
  },
  jiraiya: {
    strikePose: 'hand_seal_summon',
    specialPose: 'rasengan_lunge',
    ultimatePose: 'overhead_gather_orb',
    strikeStyle: 'rush',
    specialStyle: 'spiral',
    ultimateStyle: 'orb',
    secondaryColor: '#EF4444',
  },
  tsunade: {
    strikePose: 'heavy_hook_slam',
    specialPose: 'heavy_hook_slam',
    ultimatePose: 'hand_seal_summon',
    strikeStyle: 'rush',
    specialStyle: 'heavy_slam',
    ultimateStyle: 'heavy_slam',
    specialPost: 'saitama_serious',
    secondaryColor: '#22C55E',
  },
  shikamaru: {
    strikePose: 'hand_seal_summon',
    specialPose: 'hand_seal_summon',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'summon',
    specialStyle: 'domain',
    ultimateStyle: 'domain',
    secondaryColor: '#94A3B8',
  },
  neji: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'twin_palm_cannon',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'barrage',
    specialStyle: 'spiral',
    ultimateStyle: 'domain',
    secondaryColor: '#38BDF8',
  },
  madara: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'hand_seal_summon',
    ultimatePose: 'overhead_gather_orb',
    strikeStyle: 'slash',
    specialStyle: 'beam',
    ultimateStyle: 'domain',
    strikePost: 'sword_flash',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#EF4444',
  },
  obito: {
    strikePose: 'hand_seal_summon',
    specialPose: 'one_hand_cannon',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'rush',
    specialStyle: 'spiral',
    ultimateStyle: 'domain',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#F97316',
  },

  // One Piece
  luffy: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'heavy_hook_slam',
    ultimatePose: 'overhead_gather_orb',
    strikeStyle: 'barrage',
    specialStyle: 'rush',
    ultimateStyle: 'heavy_slam',
    specialPost: 'saitama_serious',
    ultimatePost: 'saitama_serious',
    secondaryColor: '#EF4444',
  },
  zoro: {
    strikePose: 'twin_blade_x',
    specialPose: 'katana_iaijutsu',
    ultimatePose: 'scythe_chain_whirl',
    strikeStyle: 'slash',
    specialStyle: 'slash',
    ultimateStyle: 'slash',
    strikePost: 'santoryu',
    specialPost: 'santoryu',
    ultimatePost: 'sword_cross',
    secondaryColor: '#22C55E',
  },
  sanji: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'chidori_sprint',
    ultimatePose: 'scythe_chain_whirl',
    strikeStyle: 'rush',
    specialStyle: 'rush',
    ultimateStyle: 'spiral',
    strikePost: 'kick_high',
    specialPost: 'kick_spin',
    ultimatePost: 'kick_spin',
    secondaryColor: '#FACC15',
  },
  law: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'domain_mudra',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'slash',
    specialStyle: 'domain',
    ultimateStyle: 'domain',
    strikePost: 'sword_flash',
    specialPost: 'domain_levitate',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#FACC15',
  },
  ace: {
    strikePose: 'one_hand_cannon',
    specialPose: 'one_hand_cannon',
    ultimatePose: 'overhead_gather_orb',
    strikeStyle: 'barrage',
    specialStyle: 'beam',
    ultimateStyle: 'orb',
    secondaryColor: '#F97316',
  },
  shanks: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'katana_iaijutsu',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'slash',
    specialStyle: 'slash',
    ultimateStyle: 'domain',
    strikePost: 'sword_flash',
    specialPost: 'sword_flash',
    secondaryColor: '#EF4444',
  },

  // Demon Slayer
  tanjiro: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'scythe_chain_whirl',
    ultimatePose: 'katana_iaijutsu',
    strikeStyle: 'slash',
    specialStyle: 'spiral',
    ultimateStyle: 'slash',
    strikePost: 'sword_flash',
    specialPost: 'sword_cross',
    ultimatePost: 'sword_flash',
    secondaryColor: '#F97316',
  },
  zenitsu: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'chidori_sprint',
    ultimatePose: 'chidori_sprint',
    strikeStyle: 'lightning',
    specialStyle: 'lightning',
    ultimateStyle: 'lightning',
    strikePost: 'sword_flash',
    specialPost: 'sword_flash',
    ultimatePost: 'sword_flash',
    secondaryColor: '#FACC15',
  },
  inosuke: {
    strikePose: 'twin_blade_x',
    specialPose: 'twin_blade_x',
    ultimatePose: 'scythe_chain_whirl',
    strikeStyle: 'slash',
    specialStyle: 'slash',
    ultimateStyle: 'barrage',
    strikePost: 'sword_cross',
    specialPost: 'sword_cross',
    secondaryColor: '#38BDF8',
  },
  giyu: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'katana_iaijutsu',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'slash',
    specialStyle: 'slash',
    ultimateStyle: 'domain',
    strikePost: 'sword_flash',
    specialPost: 'sword_flash',
    secondaryColor: '#38BDF8',
  },
  rengoku: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'heavy_hook_slam',
    ultimatePose: 'katana_iaijutsu',
    strikeStyle: 'slash',
    specialStyle: 'slash',
    ultimateStyle: 'beam',
    strikePost: 'sword_flash',
    ultimatePost: 'sword_flash',
    secondaryColor: '#F97316',
  },
  tengen: {
    strikePose: 'twin_blade_x',
    specialPose: 'twin_blade_x',
    ultimatePose: 'scythe_chain_whirl',
    strikeStyle: 'slash',
    specialStyle: 'barrage',
    ultimateStyle: 'slash',
    strikePost: 'sword_cross',
    specialPost: 'sword_cross',
    secondaryColor: '#EC4899',
  },
  shinobu: {
    strikePose: 'chidori_sprint',
    specialPose: 'katana_iaijutsu',
    ultimatePose: 'chidori_sprint',
    strikeStyle: 'rush',
    specialStyle: 'spiral',
    ultimateStyle: 'lightning',
    specialPost: 'sword_flash',
    secondaryColor: '#A855F7',
  },

  // Jujutsu Kaisen
  yuji: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'heavy_hook_slam',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'rush',
    specialStyle: 'heavy_slam',
    ultimateStyle: 'domain',
    specialPost: 'saitama_serious',
    secondaryColor: '#EF4444',
  },
  megumi: {
    strikePose: 'hand_seal_summon',
    specialPose: 'hand_seal_summon',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'summon',
    specialStyle: 'summon',
    ultimateStyle: 'domain',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#38BDF8',
  },
  gojo: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'finger_beam_snap',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'rush',
    specialStyle: 'orb',
    ultimateStyle: 'domain',
    strikePost: 'ui_counter',
    specialPost: 'one_finger',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#A855F7',
  },
  yuta: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'one_hand_cannon',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'slash',
    specialStyle: 'beam',
    ultimateStyle: 'domain',
    strikePost: 'sword_flash',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#A855F7',
  },
  sukuna: {
    strikePose: 'finger_beam_snap',
    specialPose: 'twin_blade_x',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'slash',
    specialStyle: 'slash',
    ultimateStyle: 'domain',
    strikePost: 'one_finger',
    specialPost: 'sword_cross',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#EF4444',
  },

  // My Hero Academia
  deku: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'chidori_sprint',
    ultimatePose: 'heavy_hook_slam',
    strikeStyle: 'rush',
    specialStyle: 'lightning',
    ultimateStyle: 'heavy_slam',
    strikePost: 'kick_high',
    ultimatePost: 'saitama_serious',
    secondaryColor: '#22C55E',
  },
  bakugo: {
    strikePose: 'one_hand_cannon',
    specialPose: 'twin_palm_cannon',
    ultimatePose: 'scythe_chain_whirl',
    strikeStyle: 'barrage',
    specialStyle: 'beam',
    ultimateStyle: 'orb',
    secondaryColor: '#F97316',
  },
  todoroki: {
    strikePose: 'one_hand_cannon',
    specialPose: 'twin_palm_cannon',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'spiral',
    specialStyle: 'beam',
    ultimateStyle: 'domain',
    secondaryColor: '#38BDF8',
  },
  allmight: {
    strikePose: 'heavy_hook_slam',
    specialPose: 'heavy_hook_slam',
    ultimatePose: 'heavy_hook_slam',
    strikeStyle: 'rush',
    specialStyle: 'heavy_slam',
    ultimateStyle: 'heavy_slam',
    strikePost: 'saitama_serious',
    specialPost: 'saitama_serious',
    ultimatePost: 'saitama_serious',
    secondaryColor: '#FACC15',
  },

  // Attack on Titan
  eren: {
    strikePose: 'heavy_hook_slam',
    specialPose: 'heavy_hook_slam',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'rush',
    specialStyle: 'heavy_slam',
    ultimateStyle: 'domain',
    secondaryColor: '#22C55E',
  },
  levi: {
    strikePose: 'twin_blade_x',
    specialPose: 'scythe_chain_whirl',
    ultimatePose: 'scythe_chain_whirl',
    strikeStyle: 'slash',
    specialStyle: 'slash',
    ultimateStyle: 'slash',
    strikePost: 'sword_cross',
    specialPost: 'sword_cross',
    ultimatePost: 'sword_cross',
    secondaryColor: '#38BDF8',
  },
  annie: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'heavy_hook_slam',
    ultimatePose: 'scythe_chain_whirl',
    strikeStyle: 'rush',
    specialStyle: 'rush',
    ultimateStyle: 'heavy_slam',
    strikePost: 'kick_high',
    specialPost: 'kick_spin',
    secondaryColor: '#38BDF8',
  },

  // Bleach
  ichigo: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'katana_iaijutsu',
    ultimatePose: 'twin_blade_x',
    strikeStyle: 'slash',
    specialStyle: 'slash',
    ultimateStyle: 'beam',
    strikePost: 'sword_flash',
    specialPost: 'sword_flash',
    ultimatePost: 'sword_flash',
    secondaryColor: '#F97316',
  },
  rukia: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'one_hand_cannon',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'slash',
    specialStyle: 'spiral',
    ultimateStyle: 'domain',
    strikePost: 'sword_flash',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#38BDF8',
  },
  byakuya: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'hand_seal_summon',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'slash',
    specialStyle: 'barrage',
    ultimateStyle: 'domain',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#EC4899',
  },
  kenpachi: {
    strikePose: 'heavy_hook_slam',
    specialPose: 'katana_iaijutsu',
    ultimatePose: 'katana_iaijutsu',
    strikeStyle: 'slash',
    specialStyle: 'heavy_slam',
    ultimateStyle: 'slash',
    specialPost: 'sword_flash',
    ultimatePost: 'sword_flash',
    secondaryColor: '#FACC15',
  },
  uryu: {
    strikePose: 'bow_draw_arrow',
    specialPose: 'bow_draw_arrow',
    ultimatePose: 'bow_draw_arrow',
    strikeStyle: 'lightning',
    specialStyle: 'barrage',
    ultimateStyle: 'beam',
    secondaryColor: '#38BDF8',
  },
  aizen: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'hand_seal_summon',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'slash',
    specialStyle: 'domain',
    ultimateStyle: 'domain',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#A855F7',
  },

  // Hunter x Hunter
  gon: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'heavy_hook_slam',
    ultimatePose: 'heavy_hook_slam',
    strikeStyle: 'rush',
    specialStyle: 'heavy_slam',
    ultimateStyle: 'heavy_slam',
    specialPost: 'saitama_serious',
    ultimatePost: 'saitama_serious',
    secondaryColor: '#22C55E',
  },
  killua: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'chidori_sprint',
    ultimatePose: 'chidori_sprint',
    strikeStyle: 'lightning',
    specialStyle: 'lightning',
    ultimateStyle: 'lightning',
    secondaryColor: '#38BDF8',
  },
  kurapika: {
    strikePose: 'scythe_chain_whirl',
    specialPose: 'hand_seal_summon',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'slash',
    specialStyle: 'summon',
    ultimateStyle: 'domain',
    secondaryColor: '#EF4444',
  },
  hisoka: {
    strikePose: 'finger_beam_snap',
    specialPose: 'scythe_chain_whirl',
    ultimatePose: 'hand_seal_summon',
    strikeStyle: 'barrage',
    specialStyle: 'spiral',
    ultimateStyle: 'domain',
    strikePost: 'one_finger',
    secondaryColor: '#EC4899',
  },
  netero: {
    strikePose: 'twin_palm_cannon',
    specialPose: 'rapid_fist_barrage',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'barrage',
    specialStyle: 'barrage',
    ultimateStyle: 'beam',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#FACC15',
  },

  // Otros Shonen
  jinwoo: {
    strikePose: 'twin_blade_x',
    specialPose: 'hand_seal_summon',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'slash',
    specialStyle: 'summon',
    ultimateStyle: 'domain',
    strikePost: 'sword_cross',
    specialPost: 'domain_levitate',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#A855F7',
  },
  saitama: {
    strikePose: 'heavy_hook_slam',
    specialPose: 'heavy_hook_slam',
    ultimatePose: 'heavy_hook_slam',
    strikeStyle: 'rush',
    specialStyle: 'heavy_slam',
    ultimateStyle: 'beam',
    strikePost: 'saitama_serious',
    specialPost: 'saitama_serious',
    ultimatePost: 'saitama_serious',
    secondaryColor: '#FACC15',
  },
  genos: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'twin_palm_cannon',
    ultimatePose: 'twin_palm_cannon',
    strikeStyle: 'rush',
    specialStyle: 'beam',
    ultimateStyle: 'beam',
    secondaryColor: '#F97316',
  },
  garou: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'scythe_chain_whirl',
    ultimatePose: 'overhead_gather_orb',
    strikeStyle: 'spiral',
    specialStyle: 'barrage',
    ultimateStyle: 'domain',
    strikePost: 'ui_counter',
    secondaryColor: '#EF4444',
  },
  denji: {
    strikePose: 'twin_blade_x',
    specialPose: 'chidori_sprint',
    ultimatePose: 'scythe_chain_whirl',
    strikeStyle: 'slash',
    specialStyle: 'slash',
    ultimateStyle: 'barrage',
    strikePost: 'sword_cross',
    secondaryColor: '#EF4444',
  },
  asta: {
    strikePose: 'katana_iaijutsu',
    specialPose: 'twin_blade_x',
    ultimatePose: 'katana_iaijutsu',
    strikeStyle: 'slash',
    specialStyle: 'slash',
    ultimateStyle: 'slash',
    strikePost: 'sword_flash',
    specialPost: 'sword_cross',
    ultimatePost: 'sword_flash',
    secondaryColor: '#EF4444',
  },
  yuno: {
    strikePose: 'bow_draw_arrow',
    specialPose: 'katana_iaijutsu',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'spiral',
    specialStyle: 'slash',
    ultimateStyle: 'domain',
    secondaryColor: '#22C55E',
  },
  edward: {
    strikePose: 'heavy_hook_slam',
    specialPose: 'hand_seal_summon',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'rush',
    specialStyle: 'summon',
    ultimateStyle: 'heavy_slam',
    secondaryColor: '#FACC15',
  },
  yusuke: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'finger_beam_snap',
    ultimatePose: 'finger_beam_snap',
    strikeStyle: 'rush',
    specialStyle: 'beam',
    ultimateStyle: 'beam',
    specialPost: 'one_finger',
    ultimatePost: 'one_finger',
    secondaryColor: '#22C55E',
  },
  seiya: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'rapid_fist_barrage',
    ultimatePose: 'bow_draw_arrow',
    strikeStyle: 'barrage',
    specialStyle: 'barrage',
    ultimateStyle: 'lightning',
    secondaryColor: '#38BDF8',
  },
  jotaro: {
    strikePose: 'rapid_fist_barrage',
    specialPose: 'rapid_fist_barrage',
    ultimatePose: 'domain_mudra',
    strikeStyle: 'barrage',
    specialStyle: 'barrage',
    ultimateStyle: 'domain',
    strikePost: 'stand_flurry',
    specialPost: 'stand_flurry',
    ultimatePost: 'domain_levitate',
    secondaryColor: '#A855F7',
  },
};

function inferStyleFromSkillName(
  skillName: string | undefined,
  fallback: PvpVfxStyle,
  isUlt: boolean
): PvpVfxStyle {
  const s = (skillName || '').toLowerCase();
  if (!s) return fallback;
  if (/genkidama|biju|spirit|esfera|bomba|orb|nova|sol|planeta|hollow|púrpura|purpura|supernova/.test(s)) {
    return 'orb';
  }
  if (/dominio|domain|relicario|vacío|vacio|room|tsukuyomi|mugen|sombra|arise|monarca|prisión|prision/.test(s)) {
    return 'domain';
  }
  if (/relámpago|relampago|chidori|raikiri|trueno|rayo|volt|kanmuru|flash|velocidad luz/.test(s)) {
    return 'lightning';
  }
  if (/rasengan|espiral|vortex|remolino|rotación|rotacion|tornado|torbellino|tifón|tifon/.test(s)) {
    return 'spiral';
  }
  if (/getsuga|corte|espada|filo|slash|santoryu|bankai|katana|blade|tajo|hoja|postura|desmantelar|zangetsu/.test(s)) {
    return 'slash';
  }
  if (/ora|muda|ráfaga|rafaga|lluvia|meteoro|mil|enloquecid|barrage|gatling|cluster|senbonzakura/.test(s)) {
    return 'barrage';
  }
  if (/kamehameha|galick|resplandor|final|makankosappo|reigan|beam|cañón|canon|cero|incineración|incineracion|prominence/.test(s)) {
    return 'beam';
  }
  if (/smash|serio|jajanken|impact|martillo|aplast|terremoto|titan|gigant/.test(s)) {
    return isUlt ? 'heavy_slam' : 'rush';
  }
  return fallback;
}

function inferPoseFromSkill(
  skillName: string | undefined,
  style: PvpVfxStyle,
  fallback: TechPoseId
): TechPoseId {
  const s = (skillName || '').toLowerCase();
  if (/genkidama|spirit|biju|planeta|supernova/.test(s)) return 'overhead_gather_orb';
  if (/kamehameha|resplandor|galick/.test(s)) return 'kamehameha_cup_thrust';
  if (/makankosappo|reigan|death beam|dedo/.test(s)) return 'finger_beam_snap';
  if (/rasengan/.test(s)) return 'rasengan_lunge';
  if (/chidori|raikiri|relámpago|relampago/.test(s)) return 'chidori_sprint';
  if (/arco|flecha|arrow|sagitario|quincy/.test(s)) return 'bow_draw_arrow';
  if (/dominio|domain|room|vacío|vacio|relicario|arise|sombra/.test(s)) return 'domain_mudra';
  if (/santoryu|doble|x|gemel|twin/.test(s)) return 'twin_blade_x';
  if (/katana|bankai|getsuga|espada|tajo|postura/.test(s)) return 'katana_iaijutsu';
  if (style === 'domain') return 'domain_mudra';
  if (style === 'slash') return 'katana_iaijutsu';
  if (style === 'orb') return 'overhead_gather_orb';
  if (style === 'barrage') return 'rapid_fist_barrage';
  if (style === 'heavy_slam') return 'heavy_hook_slam';
  return fallback;
}

export function resolvePvpTechniqueChoreography(
  charId: string,
  stageName: string,
  kind: 'strike' | 'special' | 'ultimate' | 'clash_win' | 'guard' | 'dash',
  skillName?: string
): PvpTechniqueChoreography {
  const sig = CHAR_SIGNATURES[charId];
  const isUlt = kind === 'ultimate' || kind === 'clash_win';
  const isSpecial = kind === 'special';

  if (kind === 'guard') {
    return {
      poseId: 'domain_mudra',
      vfxStyle: 'domain',
      postPoseKind: 'ui_counter',
      totalDuration: 0.34,
      windupRatio: 0.1,
      lungeSpeed: 0,
      screenShake: 0,
      isGenkidama: false,
      overheadOrb: false,
      hasDomainSigil: false,
      secondaryColor: sig?.secondaryColor || '#A855F7',
    };
  }

  if (kind === 'dash') {
    return {
      poseId: 'chidori_sprint',
      vfxStyle: 'rush',
      postPoseKind: 'none',
      totalDuration: 0.26,
      windupRatio: 0.05,
      lungeSpeed: 0,
      screenShake: 0,
      isGenkidama: false,
      overheadOrb: false,
      hasDomainSigil: false,
      secondaryColor: sig?.secondaryColor || '#38BDF8',
    };
  }

  const baseStyle: PvpVfxStyle = isUlt
    ? sig?.ultimateStyle || 'beam'
    : isSpecial
    ? sig?.specialStyle || 'beam'
    : sig?.strikeStyle || 'rush';

  const basePose: TechPoseId = isUlt
    ? sig?.ultimatePose || 'kamehameha_cup_thrust'
    : isSpecial
    ? sig?.specialPose || 'one_hand_cannon'
    : sig?.strikePose || 'rapid_fist_barrage';

  const vfxStyle = inferStyleFromSkillName(skillName, baseStyle, isUlt);
  const poseId = sig
    ? basePose
    : inferPoseFromSkill(skillName, vfxStyle, basePose);

  const postPoseKind: PvpPostPoseKind = isUlt
    ? sig?.ultimatePost || 'none'
    : isSpecial
    ? sig?.specialPost || 'none'
    : sig?.strikePost || 'none';

  const sLow = (skillName || '').toLowerCase();
  const stageLow = (stageName || '').toLowerCase();
  const isGenkidama =
    /genkidama|spirit|biju|planeta|supernova/.test(sLow) ||
    (vfxStyle === 'orb' && isUlt && (charId === 'goku' || charId === 'naruto' || charId === 'freezer'));

  const totalDuration = isUlt
    ? vfxStyle === 'domain' || isGenkidama
      ? 0.98
      : 0.86
    : isSpecial
    ? 0.58
    : 0.36;

  // Brief deliberate windup tension on specials & ultimates before unleashing impact/beam
  const windupRatio = isUlt
    ? 0.34
    : isSpecial
    ? 0.26
    : 0.12;

  const isCloseQuarter =
    vfxStyle === 'rush' || vfxStyle === 'heavy_slam' || (vfxStyle === 'slash' && !isUlt);
  const lungeSpeed = isCloseQuarter ? (isUlt ? 6.4 : isSpecial ? 5.2 : 4.4) : 0;

  // Stage-aware flair boost (e.g., Ultra Instinct counter posture at top Goku phases)
  const finalPost: PvpPostPoseKind =
    charId === 'goku' && /instinto/i.test(stageLow) && !isSpecial
      ? 'ui_counter'
      : postPoseKind;

  return {
    poseId,
    vfxStyle,
    postPoseKind: finalPost,
    totalDuration,
    windupRatio,
    lungeSpeed,
    screenShake: isUlt ? 0.24 : isSpecial ? 0.14 : 0.06,
    isGenkidama,
    overheadOrb: vfxStyle === 'orb' || isGenkidama,
    hasDomainSigil: vfxStyle === 'domain' || vfxStyle === 'summon',
    secondaryColor: sig?.secondaryColor || '#FACC15',
  };
}

/**
 * Applies character-signature semi-chibi joint refinements purely inside PvP 3D
 * after `animateSemiChibiRig3D`, keeping Torre & Salas untouched.
 */
export function applyPvpCharacterPostPose(
  rig: SemiChibiRig3D,
  kind: PvpPostPoseKind,
  phase: 'windup' | 'release',
  prog: number,
  time: number
): void {
  if (kind === 'none') return;
  const isWindup = phase === 'windup';

  if (kind === 'kick_high' || kind === 'kick_spin') {
    const spin = kind === 'kick_spin' && !isWindup ? prog * Math.PI * 2 : 0;
    rig.torsoGroup.rotation.x = isWindup ? 0.12 : -0.34;
    rig.torsoGroup.rotation.y += spin;
    rig.torsoGroup.rotation.z = isWindup ? 0.12 : -0.28;
    rig.headGroup.rotation.y = isWindup ? 0.2 : -0.22;
    rig.rightLegPivot.rotation.set(isWindup ? 0.45 : -1.58, 0, isWindup ? 0.18 : 0.48);
    rig.rightShinPivot.rotation.set(isWindup ? 0.85 : 0.08, 0, 0);
    rig.leftLegPivot.rotation.set(-0.22, 0, -0.14);
    rig.leftShinPivot.rotation.set(0.32, 0, 0);
    rig.leftArmPivot.rotation.set(-0.62, 0.25, -0.52);
    rig.rightArmPivot.rotation.set(0.42, -0.2, 0.56);
    return;
  }

  if (kind === 'sword_flash' || kind === 'santoryu') {
    const slash = isWindup ? -1.05 : -1.05 + Math.min(1, prog * 1.45) * 2.25;
    rig.torsoGroup.rotation.set(isWindup ? 0.14 : 0.34, slash * 0.72, -0.18);
    rig.rightArmPivot.rotation.set(-1.38, slash, 0.36);
    rig.rightForearmPivot.rotation.set(-0.18, 0, 0);
    if (kind === 'santoryu') {
      rig.leftArmPivot.rotation.set(-1.26, -slash * 0.65, -0.42);
      rig.headGroup.rotation.set(-0.12, -slash * 0.4, 0.08);
    }
    return;
  }

  if (kind === 'sword_cross') {
    const cross = isWindup ? 0.72 : -1.05 * Math.min(1, prog * 1.35);
    rig.torsoGroup.rotation.set(0.28, Math.sin(time * 22) * 0.08, 0);
    rig.leftArmPivot.rotation.set(-1.35, cross, -0.42 - prog * 0.55);
    rig.rightArmPivot.rotation.set(-1.35, -cross, 0.42 + prog * 0.55);
    return;
  }

  if (kind === 'stand_flurry') {
    if (isWindup) {
      // Iconic point forward + cap brim lean before ORA barrage
      rig.torsoGroup.rotation.set(0.18, -0.28, 0);
      rig.rightArmPivot.rotation.set(-1.52, -0.1, 0.12);
      rig.rightForearmPivot.rotation.set(-0.08, 0, 0);
      rig.leftArmPivot.rotation.set(0.24, 0.2, -0.26);
    } else {
      const flurry = Math.sin(time * 54);
      rig.torsoGroup.rotation.set(0.26, flurry * 0.28, 0);
      rig.leftArmPivot.rotation.set(-1.32 + flurry * 0.62, 0.1, -0.14);
      rig.rightArmPivot.rotation.set(-1.32 - flurry * 0.62, -0.1, 0.14);
    }
    return;
  }

  if (kind === 'domain_levitate') {
    rig.bodyGroup.position.y += 0.18 + Math.sin(time * 10) * 0.035;
    rig.torsoGroup.rotation.set(-0.06, 0, 0);
    rig.headGroup.rotation.set(-0.1, 0, 0);
    rig.rightArmPivot.rotation.set(-1.68, -0.18, 0.14);
    rig.rightForearmPivot.rotation.set(-1.12, 0.16, 0);
    rig.leftArmPivot.rotation.set(-0.92, 0.28, -0.24);
    rig.leftForearmPivot.rotation.set(-0.78, -0.22, 0);
    if ('isPvpHeroRig' in rig && rig.isPvpHeroRig) {
      const hero = rig as PvpFighterRig3D;
      hero.leftHand.setPose('palm');
      hero.rightHand.setPose('palm');
    }
    return;
  }

  if (kind === 'one_finger') {
    rig.torsoGroup.rotation.set(0.12, isWindup ? -0.32 : 0.12, 0);
    rig.rightArmPivot.rotation.set(-1.56, 0.08, 0.06);
    rig.rightForearmPivot.rotation.set(-0.05, 0, 0);
    rig.leftArmPivot.rotation.set(0.15, 0, -0.32);
    if ('isPvpHeroRig' in rig && rig.isPvpHeroRig) {
      const hero = rig as PvpFighterRig3D;
      hero.rightHand.setPose('point');
      hero.leftHand.setPose('fist');
    }
    return;
  }

  if (kind === 'saitama_serious') {
    if (isWindup) {
      rig.bodyGroup.position.y -= 0.07;
      rig.torsoGroup.rotation.set(0.14, -0.92, 0.08);
      rig.headGroup.rotation.set(-0.1, 0.68, 0);
      rig.rightArmPivot.rotation.set(0.55, -0.52, 0.68);
      rig.rightForearmPivot.rotation.set(-0.88, 0, 0);
    } else {
      const snap = Math.min(1, prog * 3.2);
      rig.torsoGroup.rotation.set(0.38, -0.55 + snap * 1.32, 0);
      rig.rightArmPivot.rotation.set(-1.58, -0.06 + snap * 0.22, 0.08);
      rig.rightForearmPivot.rotation.set(-0.04, 0, 0);
    }
    if ('isPvpHeroRig' in rig && rig.isPvpHeroRig) {
      const hero = rig as PvpFighterRig3D;
      hero.rightHand.setPose('fist');
    }
    return;
  }

  if (kind === 'ui_counter') {
    rig.torsoGroup.rotation.set(0.16, isWindup ? -0.35 : 0.35, isWindup ? -0.1 : 0.08);
    rig.headGroup.rotation.set(-0.14, isWindup ? 0.24 : -0.22, 0);
    if ('isPvpHeroRig' in rig && rig.isPvpHeroRig) {
      const hero = rig as PvpFighterRig3D;
      hero.leftHand.setPose('palm');
      hero.rightHand.setPose('palm');
    }
    return;
  }

  if (kind === 'kaioken_burst') {
    rig.bodyGroup.position.x += Math.sin(time * 48) * 0.014;
    rig.torsoGroup.rotation.x += 0.08;
  }
}
