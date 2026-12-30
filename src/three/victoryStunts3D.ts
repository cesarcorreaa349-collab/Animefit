/**
 * Registro de piruetas / acrobacias de victoria 3D únicas y fieles al anime.
 * Cada personaje del roster (107 base + alias de formas / extras = 116 entradas)
 * tiene un `stuntId` y una firma cinemática EXCLUSIVA (cero repeticiones).
 */

export type VictoryHoldArchetype =
  | 'fist_sky'
  | 'arms_crossed'
  | 'peace_v'
  | 'thumbs_up'
  | 'two_finger_salute'
  | 'open_arms_regal'
  | 'weapon_shoulder'
  | 'hip_smirk'
  | 'prayer_bow'
  | 'double_flex'
  | 'suuuper_overhead'
  | 'hat_tip_bow'
  | 'finger_gun'
  | 'cloak_tuck'
  | 'heart_salute'
  | 'hair_slick'
  | 'glasses_push'
  | 'hands_pockets'
  | 'crouch_landing'
  | 'hover_serene'
  | 'kabuki_point'
  | 'collar_pull'
  | 'chin_rest_throne'
  | 'chop_salute'
  | 'fox_sign'
  | 'scarf_adjust'
  | 'clap_transmute'
  | 'hat_brim_point'
  | 'wave_shy'
  | 'bow_royal'
  | 'card_sway'
  | 'spirit_rise'
  | 'triangle_tribeam'
  | 'disc_raise'
  | 'meat_cheer'
  | 'chest_thump'
  | 'shadow_pup'
  | 'knuckle_crack'
  | 'behind_head'
  | 'boxing_guard'
  | 'ballet_curtsy'
  | 'blade_sheathe'
  | 'ok_deadpan'
  | 'claw_guard';

export type VictoryFlipCurve =
  | 'parabolic'
  | 'rocket'
  | 'float_arc'
  | 'double_hop'
  | 'dive_roll'
  | 'corkscrew'
  | 'bounce_slam'
  | 'blink_drop'
  | 'zigzag_snap'
  | 'pendulum'
  | 'skate_glide'
  | 'beyblade'
  | 'spring_tuck'
  | 'regal_descent';

export interface VictoryStuntDef {
  /** Identificador único global de la pirueta (cero duplicados) */
  stuntId: string;
  /** Etiqueta breve fiel al anime */
  label: string;
  /** Duración de la acrobacia principal en segundos */
  duration: number;
  /** Curva de altura/trayectoria */
  curve: VictoryFlipCurve;
  /** Vueltas en eje X (frontflip positivo / backflip negativo) */
  flipTurns: number;
  /** Giros en eje Y (pirueta/tornillo) */
  spinTurns: number;
  /** Vueltas en eje Z (rueda/barrel roll) */
  rollTurns: number;
  /** Altura máxima del salto/levitación */
  jumpHeight: number;
  /** Desplazamiento lateral máximo (eje X) */
  xArc: number;
  /** Desplazamiento profundidad máximo (eje Z) */
  zArc: number;
  /** Sesgo del encogimiento en el aire (0 = extendido, 1 = bolita) */
  airTuck: number;
  /** Pose final característica de victoria */
  holdPose: VictoryHoldArchetype;
  /** Leve inclinación/elevación persistente en pose final */
  holdHoverY?: number;
  /** Velocidad de pulso/respiración en la pose final */
  holdPulseSpeed?: number;
}

export interface VictoryStuntPoseOutput {
  bodyX: number;
  bodyY: number;
  bodyZ: number;
  bodyRotX: number;
  bodyRotY: number;
  bodyRotZ: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  torsoX: number;
  torsoY: number;
  torsoZ: number;
  headX: number;
  headY: number;
  headZ: number;
  lArmX: number;
  lArmY: number;
  lArmZ: number;
  lForeX: number;
  lForeY: number;
  lForeZ: number;
  rArmX: number;
  rArmY: number;
  rArmZ: number;
  rForeX: number;
  rForeY: number;
  rForeZ: number;
  lLegX: number;
  lLegY: number;
  lLegZ: number;
  lShinX: number;
  rLegX: number;
  rLegY: number;
  rLegZ: number;
  rShinX: number;
}

export const VICTORY_STUNTS_BY_ID: Record<string, VictoryStuntDef> = {
  // ======================= DRAGON BALL (14 + 7 formas) =======================
  goku: {
    stuntId: 'goku_joy_backflip_peace',
    label: 'Mortal atrás + Saludo V',
    duration: 1.02,
    curve: 'parabolic',
    flipTurns: -1,
    spinTurns: 1,
    rollTurns: 0,
    jumpHeight: 1.42,
    xArc: 0,
    zArc: -0.22,
    airTuck: 0.72,
    holdPose: 'peace_v',
    holdPulseSpeed: 4.8,
  },
  goku_ssj: {
    stuntId: 'goku_ssj_meteor_spin_fist',
    label: 'Giro Super Saiyajin + Puño',
    duration: 0.96,
    curve: 'rocket',
    flipTurns: -1,
    spinTurns: 1.5,
    rollTurns: 0,
    jumpHeight: 1.65,
    xArc: 0.14,
    zArc: -0.18,
    airTuck: 0.55,
    holdPose: 'fist_sky',
    holdPulseSpeed: 6.2,
  },
  goku_ssj3: {
    stuntId: 'goku_ssj3_dragon_spiral_slam',
    label: 'Espiral del Dragón SSJ3',
    duration: 1.18,
    curve: 'corkscrew',
    flipTurns: 1,
    spinTurns: 2,
    rollTurns: 0,
    jumpHeight: 1.9,
    xArc: 0.28,
    zArc: 0.12,
    airTuck: 0.35,
    holdPose: 'arms_crossed',
    holdHoverY: 0.08,
    holdPulseSpeed: 5.8,
  },
  goku_ui_sign: {
    stuntId: 'goku_ui_weightless_silver_twirl',
    label: 'Deslizamiento plateado UI',
    duration: 1.24,
    curve: 'float_arc',
    flipTurns: 0,
    spinTurns: 2,
    rollTurns: -0.25,
    jumpHeight: 1.18,
    xArc: -0.35,
    zArc: 0.08,
    airTuck: 0.15,
    holdPose: 'hover_serene',
    holdHoverY: 0.14,
    holdPulseSpeed: 2.6,
  },
  goku_kaioken: {
    stuntId: 'goku_kaioken_crimson_double_front',
    label: 'Doble mortal Kaioken',
    duration: 0.94,
    curve: 'bounce_slam',
    flipTurns: 2,
    spinTurns: 0.5,
    rollTurns: 0,
    jumpHeight: 1.52,
    xArc: 0,
    zArc: 0.36,
    airTuck: 0.88,
    holdPose: 'crouch_landing',
    holdPulseSpeed: 7.4,
  },
  vegeta: {
    stuntId: 'vegeta_royal_corkscrew_cross',
    label: 'Tirabuzón real Saiyajin',
    duration: 0.98,
    curve: 'corkscrew',
    flipTurns: -1,
    spinTurns: 1.5,
    rollTurns: 0.2,
    jumpHeight: 1.58,
    xArc: -0.22,
    zArc: -0.15,
    airTuck: 0.38,
    holdPose: 'arms_crossed',
    holdPulseSpeed: 3.4,
  },
  vegeta_ego: {
    stuntId: 'vegeta_ego_brutal_barrel_roar',
    label: 'Tonel destructivo Ultra Ego',
    duration: 1.06,
    curve: 'bounce_slam',
    flipTurns: -0.5,
    spinTurns: 1,
    rollTurns: -1.5,
    jumpHeight: 1.46,
    xArc: 0.3,
    zArc: 0.18,
    airTuck: 0.45,
    holdPose: 'double_flex',
    holdPulseSpeed: 6.5,
  },
  gohan: {
    stuntId: 'gohan_aerial_side_hero',
    label: 'Rueda aérea mística',
    duration: 1.04,
    curve: 'parabolic',
    flipTurns: 1,
    spinTurns: 0.5,
    rollTurns: 1,
    jumpHeight: 1.48,
    xArc: 0.38,
    zArc: 0.1,
    airTuck: 0.5,
    holdPose: 'glasses_push',
    holdPulseSpeed: 4.1,
  },
  piccolo: {
    stuntId: 'piccolo_namek_levitate_spin',
    label: 'Levitación Namekiana',
    duration: 1.32,
    curve: 'float_arc',
    flipTurns: 0,
    spinTurns: 1.5,
    rollTurns: 0,
    jumpHeight: 1.24,
    xArc: 0,
    zArc: -0.1,
    airTuck: 0.08,
    holdPose: 'arms_crossed',
    holdHoverY: 0.18,
    holdPulseSpeed: 2.2,
  },
  trunks: {
    stuntId: 'trunks_diagonal_sword_backflip',
    label: 'Mortal diagonal + envaine',
    duration: 1.0,
    curve: 'parabolic',
    flipTurns: -1,
    spinTurns: 2,
    rollTurns: -0.35,
    jumpHeight: 1.54,
    xArc: -0.4,
    zArc: -0.2,
    airTuck: 0.42,
    holdPose: 'blade_sheathe',
    holdPulseSpeed: 3.1,
  },
  freezer: {
    stuntId: 'freezer_emperor_descent_twirl',
    label: 'Pirueta imperial del espacio',
    duration: 1.34,
    curve: 'regal_descent',
    flipTurns: 0,
    spinTurns: -2,
    rollTurns: 0.15,
    jumpHeight: 1.45,
    xArc: 0.12,
    zArc: -0.08,
    airTuck: 0.05,
    holdPose: 'open_arms_regal',
    holdHoverY: 0.22,
    holdPulseSpeed: 2.4,
  },
  cell: {
    stuntId: 'cell_perfect_swan_backflip',
    label: 'Cisne de la perfección',
    duration: 1.2,
    curve: 'float_arc',
    flipTurns: -1,
    spinTurns: 1,
    rollTurns: 0,
    jumpHeight: 1.5,
    xArc: 0,
    zArc: 0.05,
    airTuck: 0.06,
    holdPose: 'open_arms_regal',
    holdHoverY: 0.1,
    holdPulseSpeed: 2.8,
  },
  buu: {
    stuntId: 'buu_rubber_double_cartwheel',
    label: 'Doble voltereta elástica Buu',
    duration: 1.08,
    curve: 'double_hop',
    flipTurns: 1,
    spinTurns: 0.5,
    rollTurns: 2,
    jumpHeight: 1.32,
    xArc: 0.44,
    zArc: 0.14,
    airTuck: 0.92,
    holdPose: 'wave_shy',
    holdPulseSpeed: 6.8,
  },
  buu_fat: {
    stuntId: 'buu_fat_belly_bounce_pop',
    label: 'Rebote alegre de Majin Buu',
    duration: 1.12,
    curve: 'bounce_slam',
    flipTurns: 0.5,
    spinTurns: 2,
    rollTurns: 1,
    jumpHeight: 1.26,
    xArc: -0.25,
    zArc: 0.2,
    airTuck: 0.96,
    holdPose: 'meat_cheer',
    holdPulseSpeed: 6.2,
  },
  buu_evil: {
    stuntId: 'buu_evil_erratic_cork_twist',
    label: 'Retorcimiento caótico Buu',
    duration: 0.92,
    curve: 'zigzag_snap',
    flipTurns: -2,
    spinTurns: -1.5,
    rollTurns: 1,
    jumpHeight: 1.62,
    xArc: 0.48,
    zArc: -0.18,
    airTuck: 0.78,
    holdPose: 'chest_thump',
    holdPulseSpeed: 8.2,
  },
  broly: {
    stuntId: 'broly_colossal_smash_sault',
    label: 'Salto sísmico legendario',
    duration: 1.16,
    curve: 'bounce_slam',
    flipTurns: 2,
    spinTurns: 0,
    rollTurns: 0.25,
    jumpHeight: 2.02,
    xArc: 0,
    zArc: 0.28,
    airTuck: 0.62,
    holdPose: 'chest_thump',
    holdPulseSpeed: 5.5,
  },
  krilin: {
    stuntId: 'krilin_scrappy_tuck_disc',
    label: 'Mortal doble + Kienzan',
    duration: 0.98,
    curve: 'spring_tuck',
    flipTurns: -2,
    spinTurns: 0.5,
    rollTurns: 0,
    jumpHeight: 1.38,
    xArc: -0.18,
    zArc: -0.12,
    airTuck: 0.94,
    holdPose: 'disc_raise',
    holdPulseSpeed: 5.2,
  },
  tenshinhan: {
    stuntId: 'tenshinhan_tribeam_horiz_spin',
    label: 'Rotación Kikoho aérea',
    duration: 1.14,
    curve: 'float_arc',
    flipTurns: 0.2,
    spinTurns: 3,
    rollTurns: 0,
    jumpHeight: 1.36,
    xArc: 0,
    zArc: 0,
    airTuck: 0.2,
    holdPose: 'triangle_tribeam',
    holdHoverY: 0.06,
    holdPulseSpeed: 3.0,
  },
  roshi: {
    stuntId: 'roshi_drunken_barrel_flex',
    label: 'Tonel acrobático Kame',
    duration: 1.15,
    curve: 'double_hop',
    flipTurns: 0,
    spinTurns: 1.5,
    rollTurns: -2,
    jumpHeight: 1.1,
    xArc: 0.34,
    zArc: 0.16,
    airTuck: 0.66,
    holdPose: 'peace_v',
    holdPulseSpeed: 5.4,
  },
  a17: {
    stuntId: 'a17_casual_pocket_backflip',
    label: 'Mortal casual Androide 17',
    duration: 0.96,
    curve: 'parabolic',
    flipTurns: -1,
    spinTurns: -0.5,
    rollTurns: 0,
    jumpHeight: 1.24,
    xArc: -0.15,
    zArc: -0.25,
    airTuck: 0.28,
    holdPose: 'hands_pockets',
    holdPulseSpeed: 2.5,
  },
  hit: {
    stuntId: 'hit_timeskip_blink_drop',
    label: 'Salto temporal invisible',
    duration: 0.88,
    curve: 'blink_drop',
    flipTurns: 0,
    spinTurns: 2.5,
    rollTurns: 0,
    jumpHeight: 1.05,
    xArc: 0.55,
    zArc: -0.12,
    airTuck: 0.12,
    holdPose: 'hands_pockets',
    holdPulseSpeed: 1.9,
  },

  // ======================= NARUTO (16 + boruto) =======================
  naruto: {
    stuntId: 'naruto_rasengan_cork_thumbs',
    label: 'Tirabuzón Dattebayo!',
    duration: 1.04,
    curve: 'double_hop',
    flipTurns: 2,
    spinTurns: 1,
    rollTurns: 0,
    jumpHeight: 1.62,
    xArc: 0.18,
    zArc: 0.24,
    airTuck: 0.82,
    holdPose: 'thumbs_up',
    holdPulseSpeed: 6.0,
  },
  boruto: {
    stuntId: 'boruto_misty_540_skate_flip',
    label: 'Giro 540° estilo Boruto',
    duration: 0.98,
    curve: 'skate_glide',
    flipTurns: 1,
    spinTurns: 1.5,
    rollTurns: -0.5,
    jumpHeight: 1.38,
    xArc: -0.36,
    zArc: 0.22,
    airTuck: 0.48,
    holdPose: 'peace_v',
    holdPulseSpeed: 5.1,
  },
  sasuke: {
    stuntId: 'sasuke_falcon_aerial_twist',
    label: 'Tornillo del halcón Uchiha',
    duration: 0.98,
    curve: 'corkscrew',
    flipTurns: -1,
    spinTurns: -1,
    rollTurns: 1,
    jumpHeight: 1.56,
    xArc: -0.44,
    zArc: -0.14,
    airTuck: 0.34,
    holdPose: 'cloak_tuck',
    holdPulseSpeed: 2.3,
  },
  sakura: {
    stuntId: 'sakura_cherry_punch_slam_flip',
    label: 'Salto rompesuelos Sakura',
    duration: 1.02,
    curve: 'bounce_slam',
    flipTurns: 1,
    spinTurns: 0.5,
    rollTurns: -0.5,
    jumpHeight: 1.64,
    xArc: 0.12,
    zArc: 0.3,
    airTuck: 0.58,
    holdPose: 'hip_smirk',
    holdPulseSpeed: 4.9,
  },
  kakashi: {
    stuntId: 'kakashi_lazy_handspring_shrug',
    label: 'Voltereta relajada Hatake',
    duration: 1.08,
    curve: 'parabolic',
    flipTurns: 1,
    spinTurns: -0.5,
    rollTurns: 0,
    jumpHeight: 1.16,
    xArc: 0.08,
    zArc: -0.14,
    airTuck: 0.36,
    holdPose: 'two_finger_salute',
    holdPulseSpeed: 2.4,
  },
  rocklee: {
    stuntId: 'rocklee_lotus_720_breakdance',
    label: 'Loto 720° breakdance',
    duration: 1.14,
    curve: 'beyblade',
    flipTurns: 0,
    spinTurns: 3.5,
    rollTurns: 1,
    jumpHeight: 1.44,
    xArc: 0.24,
    zArc: 0.18,
    airTuck: 0.72,
    holdPose: 'thumbs_up',
    holdPulseSpeed: 7.2,
  },
  guy: {
    stuntId: 'guy_youth_handstand_top',
    label: 'Trompo de la juventud',
    duration: 1.18,
    curve: 'double_hop',
    flipTurns: 2,
    spinTurns: 2,
    rollTurns: 0.5,
    jumpHeight: 1.5,
    xArc: -0.2,
    zArc: 0.22,
    airTuck: 0.68,
    holdPose: 'thumbs_up',
    holdPulseSpeed: 8.0,
  },
  gaara: {
    stuntId: 'gaara_sand_spiral_rise',
    label: 'Ascenso en espiral de arena',
    duration: 1.38,
    curve: 'float_arc',
    flipTurns: 0,
    spinTurns: -1.5,
    rollTurns: 0,
    jumpHeight: 1.32,
    xArc: 0,
    zArc: -0.05,
    airTuck: 0.04,
    holdPose: 'arms_crossed',
    holdHoverY: 0.24,
    holdPulseSpeed: 2.0,
  },
  itachi: {
    stuntId: 'itachi_crow_drift_poke',
    label: 'Descenso de cuervos Uchiha',
    duration: 1.26,
    curve: 'regal_descent',
    flipTurns: -0.25,
    spinTurns: 1.5,
    rollTurns: 0,
    jumpHeight: 1.28,
    xArc: -0.26,
    zArc: -0.06,
    airTuck: 0.08,
    holdPose: 'cloak_tuck',
    holdPulseSpeed: 1.8,
  },
  minato: {
    stuntId: 'minato_yellow_flash_zigzag',
    label: 'Destello amarillo en zigzag',
    duration: 0.86,
    curve: 'zigzag_snap',
    flipTurns: 1,
    spinTurns: 2.5,
    rollTurns: 0,
    jumpHeight: 1.38,
    xArc: 0.56,
    zArc: 0.12,
    airTuck: 0.32,
    holdPose: 'fist_sky',
    holdPulseSpeed: 4.5,
  },
  jiraiya: {
    stuntId: 'jiraiya_kabuki_tumble_point',
    label: 'Voltereta Kabuki del Ermitaño',
    duration: 1.22,
    curve: 'double_hop',
    flipTurns: 1,
    spinTurns: 1,
    rollTurns: -1,
    jumpHeight: 1.48,
    xArc: 0.3,
    zArc: 0.26,
    airTuck: 0.54,
    holdPose: 'kabuki_point',
    holdPulseSpeed: 4.6,
  },
  tsunade: {
    stuntId: 'tsunade_vault_backflip_knuckles',
    label: 'Mortal atrás + nudillos',
    duration: 1.06,
    curve: 'bounce_slam',
    flipTurns: -1,
    spinTurns: 0.5,
    rollTurns: 0,
    jumpHeight: 1.42,
    xArc: -0.14,
    zArc: 0.16,
    airTuck: 0.44,
    holdPose: 'knuckle_crack',
    holdPulseSpeed: 3.6,
  },
  shikamaru: {
    stuntId: 'shikamaru_lazy_hop_sigh',
    label: 'Saltito vago ("Qué fastidio")',
    duration: 1.12,
    curve: 'parabolic',
    flipTurns: 0,
    spinTurns: 0.5,
    rollTurns: 0.25,
    jumpHeight: 0.62,
    xArc: -0.12,
    zArc: -0.06,
    airTuck: 0.18,
    holdPose: 'behind_head',
    holdPulseSpeed: 1.8,
  },
  neji: {
    stuntId: 'neji_trigrams_vortex_spin',
    label: 'Rotación 8 Trigramas',
    duration: 1.08,
    curve: 'beyblade',
    flipTurns: 0,
    spinTurns: 4,
    rollTurns: 0,
    jumpHeight: 1.02,
    xArc: 0,
    zArc: 0,
    airTuck: 0.14,
    holdPose: 'two_finger_salute',
    holdPulseSpeed: 2.9,
  },
  madara: {
    stuntId: 'madara_imperial_god_rise',
    label: 'Ascenso imperial Madara',
    duration: 1.42,
    curve: 'float_arc',
    flipTurns: 0,
    spinTurns: 1,
    rollTurns: 0.18,
    jumpHeight: 1.72,
    xArc: 0,
    zArc: -0.2,
    airTuck: 0.02,
    holdPose: 'arms_crossed',
    holdHoverY: 0.26,
    holdPulseSpeed: 2.1,
  },
  obito: {
    stuntId: 'obito_kamui_phase_spiral',
    label: 'Espiral Kamui dimensional',
    duration: 1.18,
    curve: 'blink_drop',
    flipTurns: -0.5,
    spinTurns: -2,
    rollTurns: 0.35,
    jumpHeight: 1.14,
    xArc: -0.42,
    zArc: 0.08,
    airTuck: 0.26,
    holdPose: 'cloak_tuck',
    holdPulseSpeed: 2.5,
  },

  // ======================= ONE PIECE (13) =======================
  luffy: {
    stuntId: 'luffy_gear_rubber_cartwheel',
    label: 'Doble rueda elástica Luffy',
    duration: 1.06,
    curve: 'spring_tuck',
    flipTurns: 1,
    spinTurns: 1,
    rollTurns: 2,
    jumpHeight: 1.72,
    xArc: 0.32,
    zArc: 0.26,
    airTuck: 0.85,
    holdPose: 'meat_cheer',
    holdPulseSpeed: 6.4,
  },
  zoro: {
    stuntId: 'zoro_santoryu_tornado_spin',
    label: 'Torbellino Santoryu',
    duration: 1.0,
    curve: 'beyblade',
    flipTurns: -0.5,
    spinTurns: 3,
    rollTurns: -0.3,
    jumpHeight: 1.38,
    xArc: 0.22,
    zArc: 0.1,
    airTuck: 0.34,
    holdPose: 'arms_crossed',
    holdPulseSpeed: 2.6,
  },
  sanji: {
    stuntId: 'sanji_diable_headspin_flare',
    label: 'Flare Diable Jambe',
    duration: 1.12,
    curve: 'beyblade',
    flipTurns: 1,
    spinTurns: 3,
    rollTurns: 0.5,
    jumpHeight: 1.28,
    xArc: -0.18,
    zArc: 0.16,
    airTuck: 0.3,
    holdPose: 'hands_pockets',
    holdPulseSpeed: 3.4,
  },
  nami: {
    stuntId: 'nami_ballet_clima_pirouette',
    label: 'Pirueta Clima-Tact',
    duration: 1.16,
    curve: 'float_arc',
    flipTurns: 0,
    spinTurns: 2.5,
    rollTurns: 0.15,
    jumpHeight: 1.12,
    xArc: 0.28,
    zArc: 0.12,
    airTuck: 0.2,
    holdPose: 'hip_smirk',
    holdPulseSpeed: 4.2,
  },
  usopp: {
    stuntId: 'usopp_clumsy_hero_tumble',
    label: 'Voltereta heroica Sogeking',
    duration: 1.18,
    curve: 'dive_roll',
    flipTurns: 2,
    spinTurns: 0.5,
    rollTurns: 1.5,
    jumpHeight: 1.18,
    xArc: -0.4,
    zArc: 0.3,
    airTuck: 0.88,
    holdPose: 'kabuki_point',
    holdPulseSpeed: 6.2,
  },
  chopper: {
    stuntId: 'chopper_happy_ball_somersault',
    label: 'Bote kawaii de Chopper',
    duration: 0.96,
    curve: 'double_hop',
    flipTurns: 2,
    spinTurns: 1.5,
    rollTurns: 0,
    jumpHeight: 1.26,
    xArc: 0.18,
    zArc: 0.18,
    airTuck: 0.98,
    holdPose: 'wave_shy',
    holdPulseSpeed: 7.8,
  },
  robin: {
    stuntId: 'robin_hana_skater_spiral',
    label: 'Espiral floral de Nico Robin',
    duration: 1.32,
    curve: 'skate_glide',
    flipTurns: 0,
    spinTurns: -2,
    rollTurns: 0.1,
    jumpHeight: 0.98,
    xArc: -0.22,
    zArc: 0.08,
    airTuck: 0.08,
    holdPose: 'ballet_curtsy',
    holdPulseSpeed: 2.3,
  },
  franky: {
    stuntId: 'franky_suuuper_barrel_slam',
    label: 'Giro SUUUUPER!',
    duration: 1.14,
    curve: 'bounce_slam',
    flipTurns: 1,
    spinTurns: 1,
    rollTurns: 1,
    jumpHeight: 1.34,
    xArc: 0,
    zArc: 0.24,
    airTuck: 0.52,
    holdPose: 'suuuper_overhead',
    holdPulseSpeed: 5.8,
  },
  brook: {
    stuntId: 'brook_soul_lean_hat_bow',
    label: 'Reverencia Yohohoho!',
    duration: 1.22,
    curve: 'pendulum',
    flipTurns: -0.2,
    spinTurns: 2,
    rollTurns: 0.35,
    jumpHeight: 1.04,
    xArc: 0.36,
    zArc: 0.14,
    airTuck: 0.12,
    holdPose: 'hat_tip_bow',
    holdPulseSpeed: 4.0,
  },
  jinbe: {
    stuntId: 'jinbe_sumo_wave_vault',
    label: 'Onda Gyojin Karate',
    duration: 1.16,
    curve: 'bounce_slam',
    flipTurns: 1,
    spinTurns: 0,
    rollTurns: -1,
    jumpHeight: 1.24,
    xArc: 0.16,
    zArc: 0.22,
    airTuck: 0.6,
    holdPose: 'prayer_bow',
    holdPulseSpeed: 2.7,
  },
  law: {
    stuntId: 'law_room_tactical_backflip',
    label: 'Mortal quirúrgico ROOM',
    duration: 1.02,
    curve: 'blink_drop',
    flipTurns: -1,
    spinTurns: 0.5,
    rollTurns: 0,
    jumpHeight: 1.22,
    xArc: -0.28,
    zArc: -0.1,
    airTuck: 0.24,
    holdPose: 'weapon_shoulder',
    holdPulseSpeed: 2.2,
  },
  ace: {
    stuntId: 'ace_mera_flame_handspring',
    label: 'Espiral de fuego Mera Mera',
    duration: 1.04,
    curve: 'corkscrew',
    flipTurns: -1,
    spinTurns: 2,
    rollTurns: 0.25,
    jumpHeight: 1.54,
    xArc: 0.24,
    zArc: -0.18,
    airTuck: 0.44,
    holdPose: 'hat_tip_bow',
    holdPulseSpeed: 4.7,
  },
  shanks: {
    stuntId: 'shanks_yonko_heroic_vault',
    label: 'Salto sereno del Yonko',
    duration: 1.1,
    curve: 'regal_descent',
    flipTurns: 1,
    spinTurns: -0.5,
    rollTurns: 0,
    jumpHeight: 1.28,
    xArc: 0.12,
    zArc: -0.16,
    airTuck: 0.18,
    holdPose: 'fist_sky',
    holdPulseSpeed: 2.6,
  },

  // ======================= DEMON SLAYER (13) =======================
  tanjiro: {
    stuntId: 'tanjiro_water_wheel_arc',
    label: 'Rueda de agua fluida',
    duration: 1.08,
    curve: 'parabolic',
    flipTurns: 2,
    spinTurns: 0,
    rollTurns: 0,
    jumpHeight: 1.56,
    xArc: 0.08,
    zArc: 0.34,
    airTuck: 0.68,
    holdPose: 'blade_sheathe',
    holdPulseSpeed: 3.7,
  },
  nezuko: {
    stuntId: 'nezuko_bunny_twirl_cheer',
    label: 'Giro saltito de Nezuko',
    duration: 1.02,
    curve: 'double_hop',
    flipTurns: 0,
    spinTurns: 2,
    rollTurns: 1,
    jumpHeight: 1.22,
    xArc: -0.22,
    zArc: 0.18,
    airTuck: 0.86,
    holdPose: 'wave_shy',
    holdPulseSpeed: 6.0,
  },
  zenitsu: {
    stuntId: 'zenitsu_thunder_zigzag_skid',
    label: 'Destello del trueno Zenitsu',
    duration: 0.82,
    curve: 'zigzag_snap',
    flipTurns: 0.5,
    spinTurns: 2,
    rollTurns: 0.5,
    jumpHeight: 1.18,
    xArc: 0.62,
    zArc: 0.24,
    airTuck: 0.64,
    holdPose: 'crouch_landing',
    holdPulseSpeed: 7.6,
  },
  inosuke: {
    stuntId: 'inosuke_boar_double_barrel',
    label: 'Doble tonel salvaje del Jabalí',
    duration: 0.98,
    curve: 'dive_roll',
    flipTurns: 1,
    spinTurns: 1,
    rollTurns: 2,
    jumpHeight: 1.4,
    xArc: -0.34,
    zArc: 0.36,
    airTuck: 0.84,
    holdPose: 'double_flex',
    holdPulseSpeed: 7.0,
  },
  giyu: {
    stuntId: 'giyu_dead_calm_half_flip',
    label: 'Calma silenciosa del agua',
    duration: 1.06,
    curve: 'skate_glide',
    flipTurns: -0.5,
    spinTurns: 1.5,
    rollTurns: 0,
    jumpHeight: 1.1,
    xArc: -0.2,
    zArc: -0.1,
    airTuck: 0.12,
    holdPose: 'blade_sheathe',
    holdPulseSpeed: 1.9,
  },
  rengoku: {
    stuntId: 'rengoku_flame_heart_spiral',
    label: 'Espiral ardiente UMAI!',
    duration: 1.06,
    curve: 'rocket',
    flipTurns: 1,
    spinTurns: 2,
    rollTurns: 0.3,
    jumpHeight: 1.76,
    xArc: 0.16,
    zArc: 0.2,
    airTuck: 0.38,
    holdPose: 'fist_sky',
    holdPulseSpeed: 6.4,
  },
  tengen: {
    stuntId: 'tengen_flamboyant_triple_twist',
    label: 'Triple giro extravagante',
    duration: 1.12,
    curve: 'corkscrew',
    flipTurns: -1,
    spinTurns: 3,
    rollTurns: 1,
    jumpHeight: 1.66,
    xArc: 0.42,
    zArc: 0.14,
    airTuck: 0.42,
    holdPose: 'kabuki_point',
    holdPulseSpeed: 5.9,
  },
  muichiro: {
    stuntId: 'muichiro_mist_dreamy_drift',
    label: 'Deriva etérea de la niebla',
    duration: 1.36,
    curve: 'float_arc',
    flipTurns: 1,
    spinTurns: -1,
    rollTurns: 0.2,
    jumpHeight: 1.28,
    xArc: 0.24,
    zArc: -0.12,
    airTuck: 0.1,
    holdPose: 'hover_serene',
    holdHoverY: 0.08,
    holdPulseSpeed: 2.1,
  },
  mitsuri: {
    stuntId: 'mitsuri_ribbon_split_leap',
    label: 'Salto rítmico del amor',
    duration: 1.2,
    curve: 'pendulum',
    flipTurns: 0,
    spinTurns: 2.5,
    rollTurns: -0.5,
    jumpHeight: 1.46,
    xArc: -0.32,
    zArc: 0.14,
    airTuck: 0.24,
    holdPose: 'wave_shy',
    holdPulseSpeed: 5.6,
  },
  shinobu: {
    stuntId: 'shinobu_butterfly_gliding_spin',
    label: 'Vuelo doble de mariposa',
    duration: 1.24,
    curve: 'float_arc',
    flipTurns: 0.5,
    spinTurns: 2.5,
    rollTurns: 0.25,
    jumpHeight: 1.34,
    xArc: 0.36,
    zArc: -0.06,
    airTuck: 0.14,
    holdPose: 'two_finger_salute',
    holdHoverY: 0.1,
    holdPulseSpeed: 3.3,
  },
  sanemi: {
    stuntId: 'sanemi_wind_tornado_backflip',
    label: 'Torbellino cortante Sanemi',
    duration: 0.94,
    curve: 'corkscrew',
    flipTurns: -2,
    spinTurns: 1.5,
    rollTurns: -0.4,
    jumpHeight: 1.62,
    xArc: -0.28,
    zArc: -0.22,
    airTuck: 0.56,
    holdPose: 'open_arms_regal',
    holdPulseSpeed: 6.6,
  },
  gyomei: {
    stuntId: 'gyomei_stone_prayer_drop',
    label: 'Salto devoto de la roca',
    duration: 1.26,
    curve: 'bounce_slam',
    flipTurns: 0,
    spinTurns: 0.5,
    rollTurns: 0,
    jumpHeight: 1.4,
    xArc: 0,
    zArc: 0.06,
    airTuck: 0.16,
    holdPose: 'prayer_bow',
    holdPulseSpeed: 2.0,
  },

  // ======================= JUJUTSU KAISEN (10) =======================
  yuji: {
    stuntId: 'yuji_parkour_kong_vault',
    label: 'Parkour Black Flash Yuji',
    duration: 0.98,
    curve: 'spring_tuck',
    flipTurns: 1,
    spinTurns: 0.5,
    rollTurns: 0.5,
    jumpHeight: 1.58,
    xArc: 0.26,
    zArc: 0.34,
    airTuck: 0.78,
    holdPose: 'double_flex',
    holdPulseSpeed: 5.7,
  },
  megumi: {
    stuntId: 'megumi_shadow_dive_kneel',
    label: 'Rueda táctica de sombras',
    duration: 1.04,
    curve: 'dive_roll',
    flipTurns: 1,
    spinTurns: -0.5,
    rollTurns: 0.5,
    jumpHeight: 1.12,
    xArc: -0.32,
    zArc: 0.18,
    airTuck: 0.62,
    holdPose: 'shadow_pup',
    holdPulseSpeed: 2.6,
  },
  nobara: {
    stuntId: 'nobara_hammer_heel_click',
    label: 'Giro y taco de Kugisaki',
    duration: 1.02,
    curve: 'double_hop',
    flipTurns: 0,
    spinTurns: 1.5,
    rollTurns: 0.4,
    jumpHeight: 1.2,
    xArc: 0.24,
    zArc: 0.12,
    airTuck: 0.36,
    holdPose: 'hip_smirk',
    holdPulseSpeed: 4.8,
  },
  gojo: {
    stuntId: 'gojo_limitless_backbend_float',
    label: 'Levitación infinita Gojo',
    duration: 1.38,
    curve: 'float_arc',
    flipTurns: -1,
    spinTurns: 0.5,
    rollTurns: 0,
    jumpHeight: 1.48,
    xArc: 0,
    zArc: -0.12,
    airTuck: 0.04,
    holdPose: 'two_finger_salute',
    holdHoverY: 0.28,
    holdPulseSpeed: 3.0,
  },
  yuta: {
    stuntId: 'yuta_overhead_arc_resolve',
    label: 'Arco aéreo de Yuta',
    duration: 1.08,
    curve: 'parabolic',
    flipTurns: 1,
    spinTurns: 1,
    rollTurns: 0,
    jumpHeight: 1.42,
    xArc: -0.16,
    zArc: 0.2,
    airTuck: 0.42,
    holdPose: 'blade_sheathe',
    holdPulseSpeed: 2.8,
  },
  maki: {
    stuntId: 'maki_polevault_side_flip',
    label: 'Pértiga y mortal lateral Maki',
    duration: 0.96,
    curve: 'corkscrew',
    flipTurns: 1,
    spinTurns: 1,
    rollTurns: -1,
    jumpHeight: 1.6,
    xArc: 0.4,
    zArc: 0.14,
    airTuck: 0.46,
    holdPose: 'weapon_shoulder',
    holdPulseSpeed: 3.8,
  },
  nanami: {
    stuntId: 'nanami_overtime_clean_pivot',
    label: 'Giro preciso de Nanami',
    duration: 1.06,
    curve: 'parabolic',
    flipTurns: 0,
    spinTurns: -1,
    rollTurns: 0,
    jumpHeight: 0.72,
    xArc: 0.16,
    zArc: -0.06,
    airTuck: 0.1,
    holdPose: 'glasses_push',
    holdPulseSpeed: 1.9,
  },
  inumaki: {
    stuntId: 'inumaki_crouch_backhop_360',
    label: 'Salto ninja compacto',
    duration: 0.92,
    curve: 'spring_tuck',
    flipTurns: -1,
    spinTurns: 1,
    rollTurns: 0,
    jumpHeight: 1.18,
    xArc: -0.14,
    zArc: -0.26,
    airTuck: 0.76,
    holdPose: 'collar_pull',
    holdPulseSpeed: 3.2,
  },
  todo: {
    stuntId: 'todo_brother_clap_frontflip',
    label: 'Boogie Woogie frontflip!',
    duration: 1.04,
    curve: 'blink_drop',
    flipTurns: 2,
    spinTurns: 0.5,
    rollTurns: 0,
    jumpHeight: 1.56,
    xArc: 0.28,
    zArc: 0.2,
    airTuck: 0.64,
    holdPose: 'double_flex',
    holdPulseSpeed: 6.2,
  },
  sukuna: {
    stuntId: 'sukuna_malevolent_throne_flip',
    label: 'Vuelco invertido del Rey',
    duration: 1.3,
    curve: 'regal_descent',
    flipTurns: -1,
    spinTurns: -1,
    rollTurns: 0,
    jumpHeight: 1.58,
    xArc: 0,
    zArc: -0.18,
    airTuck: 0.08,
    holdPose: 'chin_rest_throne',
    holdHoverY: 0.12,
    holdPulseSpeed: 2.3,
  },

  // ======================= MY HERO ACADEMIA (9) =======================
  deku: {
    stuntId: 'deku_shoot_style_triple_ricochet',
    label: 'Rebote Full Cowling',
    duration: 1.02,
    curve: 'spring_tuck',
    flipTurns: 2,
    spinTurns: 1,
    rollTurns: -0.5,
    jumpHeight: 1.68,
    xArc: -0.3,
    zArc: 0.28,
    airTuck: 0.8,
    holdPose: 'crouch_landing',
    holdPulseSpeed: 5.8,
  },
  bakugo: {
    stuntId: 'bakugo_blast_540_barrel',
    label: 'Propulsión explosiva 540°',
    duration: 0.9,
    curve: 'rocket',
    flipTurns: 1,
    spinTurns: 1.5,
    rollTurns: 1.5,
    jumpHeight: 1.74,
    xArc: 0.42,
    zArc: 0.22,
    airTuck: 0.52,
    holdPose: 'knuckle_crack',
    holdPulseSpeed: 7.4,
  },
  todoroki: {
    stuntId: 'todoroki_ice_skate_pirouette',
    label: 'Deslizamiento hielo-fuego',
    duration: 1.18,
    curve: 'skate_glide',
    flipTurns: 0,
    spinTurns: 2,
    rollTurns: -0.15,
    jumpHeight: 0.92,
    xArc: -0.44,
    zArc: 0.16,
    airTuck: 0.12,
    holdPose: 'hands_pockets',
    holdPulseSpeed: 2.4,
  },
  allmight: {
    stuntId: 'allmight_symbol_peace_slam',
    label: 'Aterrizaje ¡YA ESTOY AQUÍ!',
    duration: 1.16,
    curve: 'bounce_slam',
    flipTurns: 0,
    spinTurns: 1,
    rollTurns: 0,
    jumpHeight: 2.08,
    xArc: 0,
    zArc: 0.18,
    airTuck: 0.22,
    holdPose: 'fist_sky',
    holdPulseSpeed: 4.9,
  },
  uraraka: {
    stuntId: 'uraraka_zerog_happy_somersault',
    label: 'Flotación gravedad cero',
    duration: 1.28,
    curve: 'float_arc',
    flipTurns: 2,
    spinTurns: 0.5,
    rollTurns: 0.25,
    jumpHeight: 1.52,
    xArc: 0.16,
    zArc: 0.08,
    airTuck: 0.72,
    holdPose: 'wave_shy',
    holdHoverY: 0.2,
    holdPulseSpeed: 4.6,
  },
  iida: {
    stuntId: 'iida_recipro_turbo_vault',
    label: 'Arranque Recipro + saludo',
    duration: 0.88,
    curve: 'zigzag_snap',
    flipTurns: 1,
    spinTurns: 0,
    rollTurns: 0,
    jumpHeight: 1.26,
    xArc: 0.48,
    zArc: 0.32,
    airTuck: 0.3,
    holdPose: 'chop_salute',
    holdPulseSpeed: 5.0,
  },
  kirishima: {
    stuntId: 'kirishima_unbreakable_cannonball',
    label: 'Bola de cañón varonil',
    duration: 1.08,
    curve: 'dive_roll',
    flipTurns: 3,
    spinTurns: 0,
    rollTurns: 0,
    jumpHeight: 1.32,
    xArc: 0,
    zArc: 0.32,
    airTuck: 0.98,
    holdPose: 'chest_thump',
    holdPulseSpeed: 6.2,
  },
  endeavor: {
    stuntId: 'endeavor_hellflame_jet_rise',
    label: 'Espiral de llamas infernal',
    duration: 1.18,
    curve: 'rocket',
    flipTurns: 0,
    spinTurns: -2,
    rollTurns: 0,
    jumpHeight: 1.88,
    xArc: 0.08,
    zArc: -0.1,
    airTuck: 0.14,
    holdPose: 'fist_sky',
    holdPulseSpeed: 5.2,
  },
  hawks: {
    stuntId: 'hawks_altitude_bank_glide',
    label: 'Planeo rasante de Hawks',
    duration: 1.26,
    curve: 'skate_glide',
    flipTurns: 0,
    spinTurns: 1,
    rollTurns: 1.2,
    jumpHeight: 1.62,
    xArc: 0.46,
    zArc: -0.14,
    airTuck: 0.16,
    holdPose: 'behind_head',
    holdHoverY: 0.24,
    holdPulseSpeed: 3.1,
  },

  // ======================= ATTACK ON TITAN (8) =======================
  eren: {
    stuntId: 'eren_titan_roar_backflip',
    label: 'Salto furioso de Eren',
    duration: 1.06,
    curve: 'bounce_slam',
    flipTurns: -1,
    spinTurns: 0,
    rollTurns: 0.35,
    jumpHeight: 1.56,
    xArc: 0.18,
    zArc: -0.24,
    airTuck: 0.54,
    holdPose: 'double_flex',
    holdPulseSpeed: 6.8,
  },
  mikasa: {
    stuntId: 'mikasa_odm_corkscrew_whip',
    label: 'Bucle ODM Ackerman',
    duration: 0.94,
    curve: 'corkscrew',
    flipTurns: 1,
    spinTurns: -2,
    rollTurns: 1,
    jumpHeight: 1.72,
    xArc: -0.46,
    zArc: 0.18,
    airTuck: 0.36,
    holdPose: 'scarf_adjust',
    holdPulseSpeed: 2.5,
  },
  armin: {
    stuntId: 'armin_brave_forward_salute',
    label: 'Salto valiente + saludo',
    duration: 1.1,
    curve: 'parabolic',
    flipTurns: 0.5,
    spinTurns: 0.5,
    rollTurns: 0,
    jumpHeight: 1.02,
    xArc: 0.14,
    zArc: 0.2,
    airTuck: 0.42,
    holdPose: 'heart_salute',
    holdPulseSpeed: 3.2,
  },
  levi: {
    stuntId: 'levi_beyblade_1080_buzzsaw',
    label: 'Sierra giratoria 1080° Levi',
    duration: 0.88,
    curve: 'beyblade',
    flipTurns: 0,
    spinTurns: 5,
    rollTurns: 0.3,
    jumpHeight: 1.46,
    xArc: 0.36,
    zArc: 0.18,
    airTuck: 0.4,
    holdPose: 'crouch_landing',
    holdPulseSpeed: 2.2,
  },
  erwin: {
    stuntId: 'erwin_cavalry_susume_leap',
    label: 'Salto comandante ¡SUSUME!',
    duration: 1.12,
    curve: 'rocket',
    flipTurns: 0,
    spinTurns: 1,
    rollTurns: 0,
    jumpHeight: 1.48,
    xArc: -0.1,
    zArc: 0.24,
    airTuck: 0.16,
    holdPose: 'heart_salute',
    holdPulseSpeed: 3.8,
  },
  reiner: {
    stuntId: 'reiner_armored_shoulder_ram',
    label: 'Embestida acorazada Reiner',
    duration: 1.12,
    curve: 'dive_roll',
    flipTurns: 1,
    spinTurns: 0,
    rollTurns: 0.5,
    jumpHeight: 1.04,
    xArc: 0.2,
    zArc: 0.36,
    airTuck: 0.72,
    holdPose: 'arms_crossed',
    holdPulseSpeed: 2.8,
  },
  annie: {
    stuntId: 'annie_muaythai_tornado_hook',
    label: 'Patada tornado de Annie',
    duration: 0.98,
    curve: 'beyblade',
    flipTurns: 0.25,
    spinTurns: -2.5,
    rollTurns: 0.6,
    jumpHeight: 1.24,
    xArc: -0.26,
    zArc: 0.14,
    airTuck: 0.28,
    holdPose: 'boxing_guard',
    holdPulseSpeed: 3.4,
  },
  historia: {
    stuntId: 'historia_royal_curtain_hop',
    label: 'Giro real de Historia',
    duration: 1.24,
    curve: 'pendulum',
    flipTurns: 0,
    spinTurns: 1.5,
    rollTurns: -0.2,
    jumpHeight: 1.08,
    xArc: 0.22,
    zArc: 0.08,
    airTuck: 0.15,
    holdPose: 'bow_royal',
    holdPulseSpeed: 2.9,
  },

  // ======================= BLEACH (8) =======================
  ichigo: {
    stuntId: 'ichigo_bankai_flash_backarc',
    label: 'Flash-step Bankai Ichigo',
    duration: 0.94,
    curve: 'blink_drop',
    flipTurns: -1,
    spinTurns: 1.5,
    rollTurns: 0.15,
    jumpHeight: 1.5,
    xArc: 0.38,
    zArc: -0.2,
    airTuck: 0.3,
    holdPose: 'weapon_shoulder',
    holdPulseSpeed: 3.1,
  },
  rukia: {
    stuntId: 'rukia_ice_ballet_fig8',
    label: 'Danza helada Sode no Shirayuki',
    duration: 1.24,
    curve: 'skate_glide',
    flipTurns: 0,
    spinTurns: -2.5,
    rollTurns: 0.25,
    jumpHeight: 1.16,
    xArc: 0.32,
    zArc: 0.1,
    airTuck: 0.16,
    holdPose: 'ballet_curtsy',
    holdPulseSpeed: 2.5,
  },
  renji: {
    stuntId: 'renji_baboon_handspring_roar',
    label: 'Doble giro salvaje Renji',
    duration: 1.02,
    curve: 'bounce_slam',
    flipTurns: -1,
    spinTurns: 2,
    rollTurns: 0.5,
    jumpHeight: 1.56,
    xArc: -0.24,
    zArc: -0.18,
    airTuck: 0.5,
    holdPose: 'knuckle_crack',
    holdPulseSpeed: 5.5,
  },
  byakuya: {
    stuntId: 'byakuya_senbon_calm_turn',
    label: 'Descenso noble de pétalos',
    duration: 1.38,
    curve: 'regal_descent',
    flipTurns: 0,
    spinTurns: -1.5,
    rollTurns: 0,
    jumpHeight: 1.36,
    xArc: 0,
    zArc: -0.06,
    airTuck: 0.03,
    holdPose: 'cloak_tuck',
    holdHoverY: 0.08,
    holdPulseSpeed: 1.7,
  },
  toshiro: {
    stuntId: 'toshiro_hyorinmaru_barrel_glide',
    label: 'Planeo helado Hyorinmaru',
    duration: 1.1,
    curve: 'skate_glide',
    flipTurns: 0,
    spinTurns: 1.5,
    rollTurns: -1,
    jumpHeight: 1.44,
    xArc: -0.34,
    zArc: 0.1,
    airTuck: 0.24,
    holdPose: 'arms_crossed',
    holdHoverY: 0.1,
    holdPulseSpeed: 2.6,
  },
  kenpachi: {
    stuntId: 'kenpachi_meteor_crush_flip',
    label: 'Impacto brutal Zaraki',
    duration: 1.12,
    curve: 'bounce_slam',
    flipTurns: 1,
    spinTurns: 0.5,
    rollTurns: -0.35,
    jumpHeight: 1.82,
    xArc: 0.14,
    zArc: 0.28,
    airTuck: 0.44,
    holdPose: 'open_arms_regal',
    holdPulseSpeed: 6.0,
  },
  uryu: {
    stuntId: 'uryu_quincy_bow_backflip',
    label: 'Retroceso preciso Quincy',
    duration: 1.0,
    curve: 'parabolic',
    flipTurns: -1,
    spinTurns: -1,
    rollTurns: 0,
    jumpHeight: 1.24,
    xArc: -0.22,
    zArc: -0.24,
    airTuck: 0.22,
    holdPose: 'glasses_push',
    holdPulseSpeed: 2.3,
  },
  aizen: {
    stuntId: 'aizen_omnipotent_hair_slick',
    label: 'Ascenso calculado Aizen',
    duration: 1.4,
    curve: 'float_arc',
    flipTurns: 0,
    spinTurns: 0.5,
    rollTurns: 0,
    jumpHeight: 1.38,
    xArc: 0,
    zArc: -0.1,
    airTuck: 0.02,
    holdPose: 'hair_slick',
    holdHoverY: 0.16,
    holdPulseSpeed: 1.6,
  },

  // ======================= HUNTER X HUNTER (6) =======================
  gon: {
    stuntId: 'gon_jajanken_spring_front',
    label: 'Mortal elástico Jajanken',
    duration: 0.98,
    curve: 'spring_tuck',
    flipTurns: 1,
    spinTurns: 0,
    rollTurns: 0,
    jumpHeight: 1.66,
    xArc: 0,
    zArc: 0.26,
    airTuck: 0.86,
    holdPose: 'fist_sky',
    holdPulseSpeed: 6.6,
  },
  killua: {
    stuntId: 'killua_godspeed_skate_blink',
    label: 'Parpadeo Godspeed Killua',
    duration: 0.84,
    curve: 'zigzag_snap',
    flipTurns: -1,
    spinTurns: 2,
    rollTurns: 0.4,
    jumpHeight: 1.34,
    xArc: -0.52,
    zArc: 0.16,
    airTuck: 0.46,
    holdPose: 'hands_pockets',
    holdPulseSpeed: 4.1,
  },
  kurapika: {
    stuntId: 'kurapika_chain_diagonal_sideflip',
    label: 'Voltereta de cadenas Kurapika',
    duration: 1.06,
    curve: 'parabolic',
    flipTurns: 0.5,
    spinTurns: 1.5,
    rollTurns: 1,
    jumpHeight: 1.32,
    xArc: 0.34,
    zArc: 0.08,
    airTuck: 0.34,
    holdPose: 'collar_pull',
    holdPulseSpeed: 2.5,
  },
  leorio: {
    stuntId: 'leorio_passionate_windmill_vault',
    label: 'Salto eufórico de Leorio',
    duration: 1.14,
    curve: 'double_hop',
    flipTurns: 1,
    spinTurns: 1.5,
    rollTurns: 0.5,
    jumpHeight: 1.24,
    xArc: -0.24,
    zArc: 0.28,
    airTuck: 0.62,
    holdPose: 'kabuki_point',
    holdPulseSpeed: 5.8,
  },
  hisoka: {
    stuntId: 'hisoka_trapeze_backbend_card',
    label: 'Trapecio elástico de Hisoka',
    duration: 1.24,
    curve: 'pendulum',
    flipTurns: -1,
    spinTurns: 1.5,
    rollTurns: -0.5,
    jumpHeight: 1.5,
    xArc: 0.38,
    zArc: -0.1,
    airTuck: 0.18,
    holdPose: 'card_sway',
    holdPulseSpeed: 3.9,
  },
  netero: {
    stuntId: 'netero_golden_100type_prayer',
    label: 'Elevación 100-Type Guanyin',
    duration: 1.34,
    curve: 'regal_descent',
    flipTurns: 0,
    spinTurns: 2.5,
    rollTurns: 0,
    jumpHeight: 1.62,
    xArc: 0,
    zArc: 0,
    airTuck: 0.1,
    holdPose: 'prayer_bow',
    holdHoverY: 0.18,
    holdPulseSpeed: 2.2,
  },

  // ======================= SOLO LEVELING (1) =======================
  jinwoo: {
    stuntId: 'jinwoo_arise_shadow_spiral',
    label: 'Espiral sombría ARISE',
    duration: 1.16,
    curve: 'blink_drop',
    flipTurns: -1,
    spinTurns: 1,
    rollTurns: -0.25,
    jumpHeight: 1.44,
    xArc: -0.3,
    zArc: -0.2,
    airTuck: 0.22,
    holdPose: 'spirit_rise',
    holdHoverY: 0.12,
    holdPulseSpeed: 2.4,
  },

  // ======================= ONE PUNCH MAN (3) =======================
  saitama: {
    stuntId: 'saitama_deadpan_tiny_ok_hop',
    label: 'Saltito aburrido ("OK")',
    duration: 0.94,
    curve: 'parabolic',
    flipTurns: 0,
    spinTurns: 1,
    rollTurns: 0,
    jumpHeight: 0.52,
    xArc: 0,
    zArc: 0,
    airTuck: 0.08,
    holdPose: 'ok_deadpan',
    holdPulseSpeed: 1.5,
  },
  genos: {
    stuntId: 'genos_jet_supersonic_barrel',
    label: 'Tonel supersónico a chorro',
    duration: 0.96,
    curve: 'rocket',
    flipTurns: 0,
    spinTurns: 2,
    rollTurns: 2,
    jumpHeight: 1.64,
    xArc: 0.34,
    zArc: 0.22,
    airTuck: 0.42,
    holdPose: 'heart_salute',
    holdPulseSpeed: 3.7,
  },
  garou: {
    stuntId: 'garou_wolf_flowing_cartwheel',
    label: 'Doble rueda del cazador Garou',
    duration: 1.0,
    curve: 'corkscrew',
    flipTurns: 1,
    spinTurns: 2,
    rollTurns: 1.5,
    jumpHeight: 1.48,
    xArc: -0.42,
    zArc: 0.2,
    airTuck: 0.58,
    holdPose: 'claw_guard',
    holdPulseSpeed: 4.5,
  },

  // ======================= CHAINSAW MAN (3) =======================
  denji: {
    stuntId: 'denji_chainsaw_wild_somersault',
    label: 'Mortal desquiciado Motosierra',
    duration: 0.96,
    curve: 'dive_roll',
    flipTurns: 2,
    spinTurns: 1,
    rollTurns: 1,
    jumpHeight: 1.46,
    xArc: 0.36,
    zArc: 0.38,
    airTuck: 0.86,
    holdPose: 'peace_v',
    holdPulseSpeed: 7.5,
  },
  aki: {
    stuntId: 'aki_kon_tactical_fox_roll',
    label: 'Rueda táctica + Zorro Kon',
    duration: 1.02,
    curve: 'dive_roll',
    flipTurns: 1,
    spinTurns: -0.5,
    rollTurns: 0,
    jumpHeight: 0.96,
    xArc: -0.22,
    zArc: 0.16,
    airTuck: 0.52,
    holdPose: 'fox_sign',
    holdPulseSpeed: 2.3,
  },
  power: {
    stuntId: 'power_noble_backflop_point',
    label: 'Salto imperial de Power!',
    duration: 1.08,
    curve: 'double_hop',
    flipTurns: -1,
    spinTurns: 1,
    rollTurns: 0.5,
    jumpHeight: 1.42,
    xArc: 0.28,
    zArc: 0.12,
    airTuck: 0.48,
    holdPose: 'open_arms_regal',
    holdPulseSpeed: 6.8,
  },

  // ======================= BLACK CLOVER (2) =======================
  asta: {
    stuntId: 'asta_antimagic_triple_flip',
    label: 'Triple mortal Antimagia!',
    duration: 1.06,
    curve: 'bounce_slam',
    flipTurns: 3,
    spinTurns: 0.5,
    rollTurns: 0,
    jumpHeight: 1.78,
    xArc: 0.12,
    zArc: 0.3,
    airTuck: 0.9,
    holdPose: 'double_flex',
    holdPulseSpeed: 7.8,
  },
  yuno: {
    stuntId: 'yuno_sylph_wind_spiral',
    label: 'Planeo sereno del viento',
    duration: 1.24,
    curve: 'float_arc',
    flipTurns: 0,
    spinTurns: -2,
    rollTurns: 0.3,
    jumpHeight: 1.42,
    xArc: -0.28,
    zArc: -0.08,
    airTuck: 0.12,
    holdPose: 'arms_crossed',
    holdHoverY: 0.2,
    holdPulseSpeed: 2.4,
  },

  // ======================= FULLMETAL ALCHEMIST (1) =======================
  edward: {
    stuntId: 'edward_alchemy_clap_slam',
    label: 'Salto y palmada alquímica',
    duration: 1.04,
    curve: 'spring_tuck',
    flipTurns: -1,
    spinTurns: 1,
    rollTurns: 0.5,
    jumpHeight: 1.38,
    xArc: 0.22,
    zArc: 0.22,
    airTuck: 0.74,
    holdPose: 'clap_transmute',
    holdPulseSpeed: 4.8,
  },

  // ======================= YU YU HAKUSHO (1) =======================
  yusuke: {
    stuntId: 'yusuke_delinquent_spirit_gun',
    label: 'Mortal callejero + Reigan',
    duration: 1.0,
    curve: 'skate_glide',
    flipTurns: 1,
    spinTurns: 1,
    rollTurns: 0.25,
    jumpHeight: 1.4,
    xArc: -0.26,
    zArc: 0.24,
    airTuck: 0.44,
    holdPose: 'finger_gun',
    holdPulseSpeed: 4.4,
  },

  // ======================= SAINT SEIYA (1) =======================
  seiya: {
    stuntId: 'seiya_pegasus_constellation_720',
    label: 'Meteoro Pegaso 720°',
    duration: 1.14,
    curve: 'rocket',
    flipTurns: -2,
    spinTurns: 2,
    rollTurns: 0,
    jumpHeight: 1.94,
    xArc: 0,
    zArc: -0.14,
    airTuck: 0.42,
    holdPose: 'fist_sky',
    holdPulseSpeed: 5.9,
  },

  // ======================= JOJO (EXTRA EN ATLAS) =======================
  jotaro: {
    stuntId: 'jotaro_yare_yare_hat_point',
    label: 'Giro imponente Yare Yare',
    duration: 1.12,
    curve: 'parabolic',
    flipTurns: 0,
    spinTurns: -1.5,
    rollTurns: 0,
    jumpHeight: 0.88,
    xArc: 0.14,
    zArc: 0.16,
    airTuck: 0.12,
    holdPose: 'hat_brim_point',
    holdPulseSpeed: 2.0,
  },
};

function _smooth01(x: number): number {
  const c = x < 0 ? 0 : x > 1 ? 1 : x;
  return c * c * (3 - 2 * c);
}

function _easeOutBack(x: number): number {
  const c = x < 0 ? 0 : x > 1 ? 1 : x;
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

function _evalCurveHeight(curve: VictoryFlipCurve, p: number): number {
  switch (curve) {
    case 'rocket': {
      const rise = p < 0.42 ? Math.pow(p / 0.42, 0.55) : 1 - Math.pow((p - 0.42) / 0.58, 1.85);
      return Math.max(0, rise);
    }
    case 'float_arc':
      return Math.sin(p * Math.PI) * 0.85 + Math.sin(p * Math.PI * 2) * 0.08 * (1 - p);
    case 'double_hop':
      return p < 0.52
        ? Math.sin((p / 0.52) * Math.PI) * 0.85
        : Math.sin(((p - 0.52) / 0.48) * Math.PI) * 1.0;
    case 'bounce_slam':
      if (p < 0.72) return Math.sin((p / 0.72) * Math.PI);
      return Math.sin(((p - 0.72) / 0.28) * Math.PI) * 0.22;
    case 'blink_drop':
      if (p < 0.24) return _smooth01(p / 0.24) * 0.9;
      if (p < 0.6) return 0.9 + Math.sin(((p - 0.24) / 0.36) * Math.PI) * 0.16;
      return Math.max(0, 1 - Math.pow((p - 0.6) / 0.4, 2.2)) * 0.9;
    case 'zigzag_snap':
      return Math.sin(p * Math.PI) * (0.85 + Math.abs(Math.sin(p * Math.PI * 3)) * 0.2);
    case 'pendulum':
      return Math.sin(p * Math.PI) * 0.92 + Math.sin(p * Math.PI * 2) * 0.12;
    case 'skate_glide':
      return Math.pow(Math.sin(p * Math.PI), 0.75) * 0.82;
    case 'beyblade':
      return Math.sin(p * Math.PI) * 0.78 + (p > 0.75 ? Math.sin(((p - 0.75) / 0.25) * Math.PI) * 0.12 : 0);
    case 'spring_tuck':
      return p < 0.16
        ? -Math.sin((p / 0.16) * Math.PI) * 0.14
        : Math.sin(((p - 0.16) / 0.84) * Math.PI);
    case 'regal_descent':
      return p < 0.2 ? _smooth01(p / 0.2) * 1.0 : Math.pow(1 - (p - 0.2) / 0.8, 1.35);
    case 'dive_roll':
      return Math.sin(p * Math.PI) * 0.74;
    case 'corkscrew':
      return Math.sin(p * Math.PI) * (0.94 + Math.sin(p * Math.PI * 3) * 0.06);
    case 'parabolic':
    default:
      return Math.sin(p * Math.PI);
  }
}

function _applyHoldPose(
  pose: VictoryHoldArchetype,
  t: number,
  pulseSpd: number,
  out: VictoryStuntPoseOutput
): void {
  const s = Math.sin(t * pulseSpd) * 0.055;
  const b = Math.cos(t * pulseSpd * 0.6) * 0.035;

  // Base relajada por defecto
  out.torsoX = -0.05;
  out.torsoY = 0;
  out.torsoZ = 0;
  out.headX = -0.08 + b;
  out.headY = 0;
  out.headZ = 0;
  out.lLegX = -0.14;
  out.lLegY = 0;
  out.lLegZ = -0.16;
  out.lShinX = 0.22;
  out.rLegX = 0.12;
  out.rLegY = 0;
  out.rLegZ = 0.16;
  out.rShinX = 0.16;
  out.lArmX = -0.32;
  out.lArmY = 0.18;
  out.lArmZ = -0.32;
  out.lForeX = -0.78;
  out.lForeY = 0.18;
  out.lForeZ = 0;
  out.rArmX = -0.32;
  out.rArmY = -0.18;
  out.rArmZ = 0.32;
  out.rForeX = -0.78;
  out.rForeY = -0.18;
  out.rForeZ = 0;

  switch (pose) {
    case 'fist_sky':
      out.torsoX = -0.1;
      out.torsoY = -0.18;
      out.headX = -0.16 + s * 0.4;
      out.headY = 0.14;
      out.rArmX = -2.68 + s;
      out.rArmY = -0.14;
      out.rArmZ = 0.2;
      out.rForeX = -0.26;
      out.lArmX = -0.38;
      out.lArmZ = -0.46;
      out.lForeX = -1.05;
      break;
    case 'arms_crossed':
      out.torsoX = -0.08;
      out.torsoY = 0.18;
      out.headX = -0.06;
      out.headY = -0.16;
      out.lArmX = -0.92;
      out.lArmY = 0.56;
      out.lArmZ = 0.24;
      out.lForeX = -1.28;
      out.lForeY = 0.42;
      out.rArmX = -0.98;
      out.rArmY = -0.58;
      out.rArmZ = -0.24;
      out.rForeX = -1.32;
      out.rForeY = -0.42;
      out.lLegZ = -0.2;
      out.rLegZ = 0.2;
      break;
    case 'peace_v':
      out.torsoY = -0.16;
      out.headZ = 0.14 + s * 0.5;
      out.headY = 0.12;
      out.rArmX = -2.18 + s * 0.8;
      out.rArmY = -0.26;
      out.rArmZ = 0.42;
      out.rForeX = -0.84;
      out.rForeY = -0.2;
      out.lArmX = -0.34;
      out.lArmZ = -0.56;
      out.lForeX = -1.1;
      break;
    case 'thumbs_up':
      out.torsoX = -0.06;
      out.headX = -0.1;
      out.headY = 0.08;
      out.rArmX = -1.48 + s * 0.6;
      out.rArmY = -0.18;
      out.rArmZ = 0.28;
      out.rForeX = -1.12;
      out.lArmX = -0.52;
      out.lArmZ = -0.48;
      out.lForeX = -1.18;
      out.lLegX = -0.22;
      out.rLegX = 0.18;
      break;
    case 'two_finger_salute':
      out.torsoY = 0.12;
      out.headZ = -0.06;
      out.headY = -0.1;
      out.rArmX = -2.1 + s * 0.4;
      out.rArmY = -0.18;
      out.rArmZ = 0.34;
      out.rForeX = -1.16;
      out.lArmX = -0.18;
      out.lArmZ = -0.26;
      out.lForeX = -0.42;
      break;
    case 'open_arms_regal':
      out.torsoX = -0.16;
      out.headX = -0.18 + b;
      out.lArmX = -1.1 + s * 0.5;
      out.lArmY = 0.2;
      out.lArmZ = -1.08;
      out.lForeX = -0.24;
      out.rArmX = -1.1 + s * 0.5;
      out.rArmY = -0.2;
      out.rArmZ = 1.08;
      out.rForeX = -0.24;
      out.lLegZ = -0.24;
      out.rLegZ = 0.24;
      break;
    case 'weapon_shoulder':
      out.torsoY = -0.28;
      out.headY = 0.28;
      out.headX = -0.04;
      out.rArmX = -1.62;
      out.rArmY = -0.34;
      out.rArmZ = 0.58;
      out.rForeX = -1.36;
      out.lArmX = -0.14;
      out.lArmZ = -0.28;
      out.lForeX = -0.5;
      break;
    case 'hip_smirk':
      out.torsoZ = -0.08;
      out.headZ = 0.1;
      out.headY = -0.12;
      out.lArmX = -0.36;
      out.lArmZ = -0.68;
      out.lForeX = -1.34;
      out.rArmX = -0.36;
      out.rArmZ = 0.68;
      out.rForeX = -1.34;
      out.lLegZ = -0.22;
      out.rLegX = -0.08;
      out.rShinX = 0.28;
      break;
    case 'prayer_bow':
      out.torsoX = 0.22 + b;
      out.headX = 0.18;
      out.lArmX = -1.24;
      out.lArmY = 0.44;
      out.lArmZ = 0.18;
      out.lForeX = -1.18;
      out.rArmX = -1.24;
      out.rArmY = -0.44;
      out.rArmZ = -0.18;
      out.rForeX = -1.18;
      out.lLegZ = -0.18;
      out.rLegZ = 0.18;
      break;
    case 'double_flex':
      out.torsoX = -0.12;
      out.headX = -0.1 + s * 0.4;
      out.lArmX = -1.52 + s;
      out.lArmZ = -1.04;
      out.lForeX = -1.62;
      out.rArmX = -1.52 + s;
      out.rArmZ = 1.04;
      out.rForeX = -1.62;
      out.lLegX = -0.3;
      out.lShinX = 0.48;
      out.rLegX = -0.3;
      out.rShinX = 0.48;
      break;
    case 'suuuper_overhead':
      out.torsoX = -0.18;
      out.headX = -0.22;
      out.lArmX = -2.42 + s;
      out.lArmY = 0.22;
      out.lArmZ = -0.62;
      out.lForeX = -0.62;
      out.rArmX = -2.42 + s;
      out.rArmY = -0.22;
      out.rArmZ = 0.62;
      out.rForeX = -0.62;
      out.lLegZ = -0.3;
      out.rLegZ = 0.3;
      break;
    case 'hat_tip_bow':
      out.torsoX = 0.14 + b;
      out.headX = 0.16;
      out.rArmX = -2.02;
      out.rArmZ = 0.28;
      out.rForeX = -1.04;
      out.lArmX = -0.18;
      out.lArmZ = -0.4;
      out.lForeX = -0.84;
      out.lLegX = -0.16;
      out.rLegX = 0.24;
      break;
    case 'finger_gun':
      out.torsoY = -0.3;
      out.headY = 0.26;
      out.rArmX = -1.56 + s * 0.4;
      out.rArmY = 0.12;
      out.rArmZ = 0.12;
      out.rForeX = -0.08;
      out.lArmX = -0.24;
      out.lArmZ = -0.46;
      out.lForeX = -1.08;
      break;
    case 'cloak_tuck':
      out.torsoY = 0.24;
      out.headY = -0.22;
      out.lArmX = -0.58;
      out.lArmY = 0.36;
      out.lArmZ = 0.12;
      out.lForeX = -1.1;
      out.rArmX = -0.48;
      out.rArmY = -0.34;
      out.rArmZ = -0.1;
      out.rForeX = -1.1;
      break;
    case 'heart_salute':
      out.torsoX = -0.06;
      out.headX = -0.08;
      out.rArmX = -1.32;
      out.rArmY = -0.44;
      out.rArmZ = 0.08;
      out.rForeX = -1.48;
      out.lArmX = 0.24;
      out.lArmZ = -0.28;
      out.lForeX = -0.92;
      break;
    case 'hair_slick':
      out.torsoX = -0.12;
      out.torsoY = 0.14;
      out.headX = -0.14;
      out.rArmX = -2.38;
      out.rArmZ = 0.18;
      out.rForeX = -1.18;
      out.lArmX = -0.12;
      out.lArmZ = -0.22;
      out.lForeX = -0.24;
      break;
    case 'glasses_push':
      out.torsoY = 0.1;
      out.headX = -0.06;
      out.rArmX = -1.86;
      out.rArmY = -0.32;
      out.rArmZ = 0.16;
      out.rForeX = -1.36;
      out.lArmX = -0.28;
      out.lArmZ = -0.36;
      out.lForeX = -0.92;
      break;
    case 'hands_pockets':
      out.torsoX = 0.04;
      out.torsoY = -0.16;
      out.headY = 0.16;
      out.lArmX = -0.2;
      out.lArmY = 0.24;
      out.lArmZ = -0.32;
      out.lForeX = -0.96;
      out.rArmX = -0.2;
      out.rArmY = -0.24;
      out.rArmZ = 0.32;
      out.rForeX = -0.96;
      out.lLegX = -0.08;
      out.rLegX = 0.16;
      break;
    case 'crouch_landing':
      out.torsoX = 0.34;
      out.headX = -0.36;
      out.lLegX = -0.92;
      out.lShinX = 1.24;
      out.rLegX = -0.56;
      out.rShinX = 0.92;
      out.rArmX = -0.78;
      out.rArmZ = 0.36;
      out.rForeX = -0.4;
      out.lArmX = 0.28;
      out.lArmZ = -0.54;
      out.lForeX = -0.9;
      break;
    case 'hover_serene':
      out.torsoX = -0.08 + b;
      out.headX = -0.02;
      out.lArmX = -0.44;
      out.lArmZ = -0.62;
      out.lForeX = -0.54;
      out.rArmX = -0.44;
      out.rArmZ = 0.62;
      out.rForeX = -0.54;
      out.lLegX = -0.18;
      out.lShinX = 0.36;
      out.rLegX = 0.14;
      out.rShinX = 0.28;
      break;
    case 'kabuki_point':
      out.torsoY = -0.22;
      out.torsoX = -0.1;
      out.headY = 0.18;
      out.headZ = -0.08;
      out.rArmX = -2.02 + s;
      out.rArmZ = 0.32;
      out.rForeX = -0.18;
      out.lArmX = -0.82;
      out.lArmZ = -0.78;
      out.lForeX = -1.24;
      out.lLegX = -0.34;
      out.lShinX = 0.56;
      out.rLegX = 0.2;
      out.rShinX = 0.28;
      break;
    case 'collar_pull':
      out.torsoY = 0.12;
      out.headX = 0.08;
      out.lArmX = -1.62;
      out.lArmZ = -0.22;
      out.lForeX = -1.24;
      out.rArmX = -0.22;
      out.rArmZ = 0.3;
      out.rForeX = -0.54;
      break;
    case 'chin_rest_throne':
      out.torsoX = 0.14;
      out.headX = 0.1;
      out.headZ = -0.12;
      out.rArmX = -1.58;
      out.rArmY = -0.38;
      out.rForeX = -1.42;
      out.lArmX = -0.32;
      out.lArmZ = -0.56;
      out.lForeX = -0.88;
      out.lLegX = -0.4;
      out.lShinX = 0.72;
      out.rLegX = -0.24;
      out.rShinX = 0.54;
      break;
    case 'chop_salute':
      out.torsoX = 0;
      out.headX = -0.04;
      out.rArmX = -1.54 + s * 1.4;
      out.rArmZ = 0.14;
      out.rForeX = -0.16;
      out.lArmX = -1.46 - s * 1.4;
      out.lArmZ = -0.14;
      out.lForeX = -0.16;
      break;
    case 'fox_sign':
      out.torsoY = -0.18;
      out.headY = 0.16;
      out.rArmX = -1.64;
      out.rArmZ = 0.16;
      out.rForeX = -0.18;
      out.lArmX = -0.18;
      out.lArmZ = -0.3;
      out.lForeX = -0.62;
      break;
    case 'scarf_adjust':
      out.torsoY = 0.14;
      out.headX = 0.06;
      out.headY = -0.1;
      out.rArmX = -1.78;
      out.rArmZ = 0.18;
      out.rForeX = -1.32;
      out.lArmX = -0.22;
      out.lArmZ = -0.28;
      out.lForeX = -0.38;
      break;
    case 'clap_transmute':
      out.torsoX = 0.24;
      out.headX = -0.26;
      out.lArmX = -1.16;
      out.lArmY = 0.42;
      out.lForeX = -0.92;
      out.rArmX = -1.16;
      out.rArmY = -0.42;
      out.rForeX = -0.92;
      out.lLegX = -0.58;
      out.lShinX = 0.88;
      out.rLegX = -0.28;
      out.rShinX = 0.56;
      break;
    case 'hat_brim_point':
      out.torsoY = -0.22;
      out.headX = 0.06;
      out.headY = 0.22;
      out.rArmX = -1.62;
      out.rArmZ = 0.12;
      out.rForeX = -0.1;
      out.lArmX = -1.96;
      out.lArmZ = -0.18;
      out.lForeX = -1.24;
      break;
    case 'wave_shy':
      out.headZ = 0.14 + s * 0.8;
      out.rArmX = -2.28 + s * 1.8;
      out.rArmZ = 0.44;
      out.rForeX = -0.68;
      out.lArmX = -2.28 - s * 1.8;
      out.lArmZ = -0.44;
      out.lForeX = -0.68;
      out.lLegZ = -0.14;
      out.rLegZ = 0.14;
      break;
    case 'bow_royal':
      out.torsoX = 0.26 + b;
      out.headX = 0.18;
      out.lArmX = -0.52;
      out.lArmY = 0.34;
      out.lForeX = -0.84;
      out.rArmX = -0.52;
      out.rArmY = -0.34;
      out.rForeX = -0.84;
      out.lLegX = -0.2;
      out.lShinX = 0.38;
      out.rLegX = 0.18;
      out.rShinX = 0.12;
      break;
    case 'card_sway':
      out.torsoZ = 0.16 + s * 1.1;
      out.headZ = -0.22;
      out.rArmX = -1.74;
      out.rArmZ = 0.48;
      out.rForeX = -0.92;
      out.lArmX = -0.38;
      out.lArmZ = -0.78;
      out.lForeX = -1.16;
      break;
    case 'spirit_rise':
      out.torsoX = -0.1;
      out.headX = -0.12;
      out.rArmX = -1.72 + s * 0.5;
      out.rArmZ = 0.22;
      out.rForeX = -0.28;
      out.lArmX = -0.2;
      out.lArmZ = -0.38;
      out.lForeX = -0.48;
      break;
    case 'triangle_tribeam':
      out.torsoX = -0.14;
      out.headX = -0.2;
      out.lArmX = -2.14;
      out.lArmY = 0.32;
      out.lForeX = -0.96;
      out.rArmX = -2.14;
      out.rArmY = -0.32;
      out.rForeX = -0.96;
      break;
    case 'disc_raise':
      out.torsoY = -0.14;
      out.rArmX = -2.54 + s * 0.6;
      out.rArmZ = 0.24;
      out.rForeX = -0.18;
      out.lArmX = -0.42;
      out.lArmZ = -0.5;
      out.lForeX = -1.04;
      break;
    case 'meat_cheer':
      out.torsoX = -0.14;
      out.headX = -0.2;
      out.lArmX = -2.58 + s * 1.4;
      out.lArmZ = -0.42;
      out.lForeX = -0.22;
      out.rArmX = -2.58 - s * 1.4;
      out.rArmZ = 0.42;
      out.rForeX = -0.22;
      out.lLegZ = -0.22;
      out.rLegZ = 0.22;
      break;
    case 'chest_thump':
      out.torsoX = -0.16;
      out.headX = -0.18;
      out.lArmX = -1.1 + s * 1.6;
      out.lArmY = 0.42;
      out.lForeX = -1.32;
      out.rArmX = -1.1 - s * 1.6;
      out.rArmY = -0.42;
      out.rForeX = -1.32;
      out.lLegZ = -0.28;
      out.rLegZ = 0.28;
      break;
    case 'shadow_pup':
      out.torsoX = 0.1;
      out.lArmX = -1.26;
      out.lArmY = 0.4;
      out.lForeX = -0.78;
      out.rArmX = -1.26;
      out.rArmY = -0.4;
      out.rForeX = -0.78;
      out.lLegX = -0.32;
      out.lShinX = 0.48;
      break;
    case 'knuckle_crack':
      out.torsoX = 0.06;
      out.headX = -0.1;
      out.lArmX = -1.02;
      out.lArmY = 0.48;
      out.lForeX = -1.12;
      out.rArmX = -1.02;
      out.rArmY = -0.48;
      out.rForeX = -1.12;
      out.lLegZ = -0.22;
      out.rLegZ = 0.22;
      break;
    case 'behind_head':
      out.torsoX = -0.1;
      out.headX = -0.12;
      out.lArmX = -2.22;
      out.lArmZ = -0.58;
      out.lForeX = -1.52;
      out.rArmX = -2.22;
      out.rArmZ = 0.58;
      out.rForeX = -1.52;
      break;
    case 'boxing_guard':
      out.torsoX = 0.12;
      out.torsoY = -0.2;
      out.headY = 0.2;
      out.lArmX = -1.18;
      out.lArmZ = -0.18;
      out.lForeX = -1.54;
      out.rArmX = -1.08;
      out.rArmZ = 0.18;
      out.rForeX = -1.62;
      break;
    case 'ballet_curtsy':
      out.torsoX = 0.16;
      out.headX = -0.06;
      out.headZ = -0.08;
      out.lArmX = -0.36;
      out.lArmZ = -0.82;
      out.lForeX = -0.44;
      out.rArmX = -0.36;
      out.rArmZ = 0.82;
      out.rForeX = -0.44;
      out.lLegX = -0.22;
      out.lShinX = 0.42;
      out.rLegX = 0.24;
      out.rShinX = 0.2;
      break;
    case 'blade_sheathe':
      out.torsoY = -0.24;
      out.headY = 0.22;
      out.lArmX = -0.48;
      out.lArmY = 0.34;
      out.lForeX = -0.96;
      out.rArmX = -0.78;
      out.rArmY = 0.32;
      out.rForeX = -1.18;
      break;
    case 'ok_deadpan':
      out.torsoX = 0;
      out.headX = 0;
      out.rArmX = -1.2;
      out.rArmZ = 0.18;
      out.rForeX = -1.16;
      out.lArmX = -0.08;
      out.lArmZ = -0.18;
      out.lForeX = -0.2;
      out.lLegZ = -0.12;
      out.rLegZ = 0.12;
      break;
    case 'claw_guard':
      out.torsoX = 0.28;
      out.headX = -0.28;
      out.lArmX = -1.04;
      out.lArmZ = -0.58;
      out.lForeX = -1.16;
      out.rArmX = -1.38;
      out.rArmZ = 0.48;
      out.rForeX = -0.82;
      out.lLegX = -0.42;
      out.lShinX = 0.68;
      out.rLegX = 0.28;
      out.rShinX = 0.46;
      break;
  }
}

export function getVictoryStuntDef(charId: string): VictoryStuntDef {
  return VICTORY_STUNTS_BY_ID[charId] || VICTORY_STUNTS_BY_ID.goku;
}

/**
 * Evalúa la pirueta única de victoria en tiempo local `t` (segundos desde que ganó).
 * Zero GC: escribe directamente en `out`.
 */
export function evaluateVictoryStunt3D(
  charId: string,
  t: number,
  baseBodyY: number,
  out: VictoryStuntPoseOutput,
  overrideHoldPose?: VictoryHoldArchetype
): VictoryStuntDef {
  const def = getVictoryStuntDef(charId);
  const resolvedHoldPose = overrideHoldPose || def.holdPose;
  const dur = Math.max(0.6, def.duration);
  const rawP = Math.max(0, Math.min(1, t / dur));
  const spinP = _smooth01(rawP);
  const airEnv = Math.sin(rawP * Math.PI);
  const hNorm = _evalCurveHeight(def.curve, rawP);
  const pulseSpd = def.holdPulseSpeed ?? 4.0;

  if (t < dur) {
    // Fase A: Pirueta acrobática aérea única del personaje
    out.bodyX = Math.sin(rawP * Math.PI) * def.xArc;
    out.bodyZ = Math.sin(rawP * Math.PI) * def.zArc;
    out.bodyY = baseBodyY + hNorm * def.jumpHeight;

    out.bodyRotX = def.flipTurns * Math.PI * 2 * spinP;
    out.bodyRotY = def.spinTurns * Math.PI * 2 * spinP;
    out.bodyRotZ = def.rollTurns * Math.PI * 2 * spinP;

    // Squash & stretch anime en despegue y aterrizaje
    const launchSq = rawP < 0.14 ? Math.sin((rawP / 0.14) * Math.PI) * 0.12 : 0;
    const landSq = rawP > 0.86 ? Math.sin(((rawP - 0.86) / 0.14) * Math.PI) * 0.14 : 0;
    const stretch = airEnv * 0.08 * (1 - def.airTuck * 0.5);
    out.scaleY = 1 + stretch - launchSq - landSq;
    out.scaleX = 1 - stretch * 0.45 + (launchSq + landSq) * 0.65;
    out.scaleZ = out.scaleX;

    // Encogimiento / extensión acrobática en el aire
    const tk = def.airTuck * airEnv;
    out.torsoX = tk * 0.52;
    out.torsoY = 0;
    out.torsoZ = 0;
    out.headX = tk * 0.28 - (1 - tk) * 0.12 * airEnv;
    out.headY = 0;
    out.headZ = 0;

    out.lLegX = -tk * 1.12 - (1 - tk) * 0.22 * airEnv;
    out.lLegY = 0;
    out.lLegZ = -0.18 - (1 - tk) * 0.14 * airEnv;
    out.lShinX = tk * 1.48 + 0.18;
    out.rLegX = -tk * 1.04 + (1 - tk) * 0.18 * airEnv;
    out.rLegY = 0;
    out.rLegZ = 0.18 + (1 - tk) * 0.14 * airEnv;
    out.rShinX = tk * 1.42 + 0.18;

    out.lArmX = -0.78 - tk * 0.52 - (1 - tk) * 0.72 * airEnv;
    out.lArmY = 0.16;
    out.lArmZ = -0.36 - (1 - tk) * 0.65 * airEnv;
    out.lForeX = -0.45 - tk * 0.85;
    out.lForeY = 0;
    out.lForeZ = 0;

    out.rArmX = -0.78 - tk * 0.52 - (1 - tk) * 0.72 * airEnv;
    out.rArmY = -0.16;
    out.rArmZ = 0.36 + (1 - tk) * 0.65 * airEnv;
    out.rForeX = -0.45 - tk * 0.85;
    out.rForeY = 0;
    out.rForeZ = 0;

    // Transición suave los últimos 22% de la pirueta hacia la pose final
    if (rawP > 0.78) {
      const m = _smooth01((rawP - 0.78) / 0.22);
      const tmpX = out.torsoX;
      const tmpHX = out.headX;
      const tmpLX = out.lArmX;
      const tmpRX = out.rArmX;
      const tmpLSk = out.lShinX;
      const tmpRSk = out.rShinX;
      _applyHoldPose(resolvedHoldPose, t, pulseSpd, out);
      out.torsoX = tmpX + (out.torsoX - tmpX) * m;
      out.headX = tmpHX + (out.headX - tmpHX) * m;
      out.lArmX = tmpLX + (out.lArmX - tmpLX) * m;
      out.rArmX = tmpRX + (out.rArmX - tmpRX) * m;
      out.lShinX = tmpLSk + (out.lShinX - tmpLSk) * m;
      out.rShinX = tmpRSk + (out.rShinX - tmpRSk) * m;
    }
    return def;
  }

  // Fase B: Aterrizaje asentado + pose icónica viva con respiración / levitación sutil
  const holdT = t - dur;
  const settle = _easeOutBack(Math.min(1, holdT / 0.24));
  const hoverBase = resolvedHoldPose === 'hover_serene' ? Math.max(0.28, def.holdHoverY ?? 0) : def.holdHoverY ?? 0;
  const breathe = Math.sin(holdT * (pulseSpd * 0.65)) * 0.032;

  out.bodyX = 0;
  out.bodyZ = 0;
  out.bodyY = baseBodyY + hoverBase * settle + breathe + (hoverBase > 0 ? Math.sin(holdT * 2.8) * 0.04 : 0);
  out.bodyRotX = 0;
  out.bodyRotY = 0;
  out.bodyRotZ = 0;
  out.scaleX = 1 + (1 - settle) * 0.06;
  out.scaleY = 1 - (1 - settle) * 0.06;
  out.scaleZ = out.scaleX;

  _applyHoldPose(resolvedHoldPose, holdT, pulseSpd, out);
  return def;
}
