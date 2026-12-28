/**
 * Bespoke, zero-duplicate anime face specifications for every single one of the
 * 109 AnimeFit characters. Every character defines its own exact parametric
 * eye contour, iris design, brow calligraphy, nose geometry, resting mouth,
 * temperament (driving meaningful 7-state combat expressions), and iconic marks.
 */

export type FaceSeriesId =
  | 'dbz'
  | 'naruto'
  | 'onepiece'
  | 'demonslayer'
  | 'jjk'
  | 'mha'
  | 'aot'
  | 'bleach'
  | 'hxh'
  | 'sololeveling'
  | 'opm'
  | 'chainsaw'
  | 'blackclover'
  | 'fma'
  | 'yuyu'
  | 'saintseiya'
  | 'jojo';

export type FaceTemperament =
  | 'hero_warm'
  | 'hero_fierce'
  | 'cocky_prince'
  | 'stoic_cold'
  | 'wild_maniac'
  | 'gentle_kind'
  | 'cheerful_goofy'
  | 'scared_nervous'
  | 'menacing_villain'
  | 'deadpan'
  | 'sage_calm'
  | 'sly_jester';

export type FaceIrisKind =
  | 'obsidian'
  | 'dbz_solid'
  | 'sapphire_radial'
  | 'sharingan'
  | 'rinnegan'
  | 'rinnegan_tomoe'
  | 'byakugan'
  | 'six_eyes'
  | 'sage_bar'
  | 'kurama_slit'
  | 'sage_kurama'
  | 'jewel_ufotable'
  | 'flame_ring'
  | 'power_cross'
  | 'contract_ring'
  | 'cat_slit'
  | 'tiny_dot'
  | 'star_sparkle'
  | 'hollow_gold'
  | 'shadow_glow'
  | 'deadpan_dot'
  | 'allmight_glow'
  | 'crimson_demon'
  | 'golden_hawk'
  | 'emerald_nen'
  | 'scarlet_kurta'
  | 'ice_crystal'
  | 'petal_pink'
  | 'mist_soft'
  | 'void_black'
  | 'shonen_rich'
  | 'demon_glow'
  | 'skull_hollow'
  | 'third_eye_orb'
  | 'spiral_red'
  | 'amber_fierce'
  | 'sky_noble'
  | 'steel_sharp'
  | 'violet_calm';

export type FaceBrowMode =
  | 'none'
  | 'ssj3_ridge'
  | 'taper'
  | 'flame'
  | 'spike'
  | 'caterpillar'
  | 'swirl'
  | 'arch'
  | 'flat'
  | 'fluffy'
  | 'worry'
  | 'notched'
  | 'villain_v'
  | 'double_curve'
  | 'razor';

export type FaceMouthKind =
  | 'goku_warm'
  | 'dbz_firm'
  | 'dbz_grit'
  | 'vegeta_smirk'
  | 'freezer_lips'
  | 'buu_goofy'
  | 'buu_maniac'
  | 'naruto_cheeky'
  | 'stoic_slash'
  | 'd_grin'
  | 'sharp_smirk'
  | 'allmight_beaming'
  | 'gentle_curve'
  | 'deep_frown'
  | 'cat_w'
  | 'poker_flat'
  | 'demon_fang'
  | 'shark_teeth'
  | 'wide_joy'
  | 'half_smirk'
  | 'grim_scowl'
  | 'serene_closed'
  | 'jojo_stern'
  | 'haughty_curve'
  | 'wild_cackle'
  | 'saitama_blank'
  | 'determined_set'
  | 'soft_smile'
  | 'tiny_oval'
  | 'angry_grit'
  | 'cheeky_fang'
  | 'tired_sigh'
  | 'masked_hidden';

export type FaceNoseKind =
  | 'dbz_wedge'
  | 'dbz_wide'
  | 'anime_v'
  | 'dot_soft'
  | 'dot_dark'
  | 'ridge_shadow'
  | 'jojo_chisel'
  | 'op_triangle'
  | 'tiny_dash'
  | 'sharp_blade'
  | 'round_button'
  | 'none';

export type FaceMarkId =
  | 'naruto_whiskers'
  | 'naruto_bridge_shadow'
  | 'luffy_scar'
  | 'zoro_eye_scar'
  | 'shanks_scar'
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
  | 'hawks_mark'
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
  | 'hisoka_paint'
  | 'kenpachi_scar'
  | 'renji_tattoos'
  | 'quincy_glasses'
  | 'nanami_goggles'
  | 'maki_glasses'
  | 'leorio_glasses'
  | 'jojo_cheek_lines'
  | 'jiraiya_tears'
  | 'shinobi_band_shade'
  | 'netero_wrinkles'
  | 'roshi_shades'
  | 'ace_freckles'
  | 'gojo_blindfold'
  | 'tobi_mask_crack'
  | 'obito_scar'
  | 'franky_shades'
  | 'law_underlash'
  | 'brook_cracks'
  | 'jinbe_fang_cheeks'
  | 'chopper_blush'
  | 'giyu_stoic_shadow'
  | 'gyomei_scar'
  | 'inosuke_girlish_lash'
  | 'zenitsu_sweat_tint'
  | 'todo_scar'
  | 'yuji_under_eyes'
  | 'aizen_soft_shade'
  | 'rukia_lash_sharp'
  | 'erwin_brow_shadow'
  | 'reiner_jaw_line'
  | 'armin_soft_blush'
  | 'mikasa_cheek_scar'
  | 'historia_lash'
  | 'annie_nose_shade'
  | 'garou_cheek_shadow'
  | 'genos_metal_lines'
  | 'denji_tire_bags'
  | 'aki_top_shadow'
  | 'power_cheek_flush'
  | 'asta_headband_shade'
  | 'yuno_calm_lash'
  | 'edward_gold_shine'
  | 'yusuke_smug_shadow'
  | 'seiya_hero_shine'
  | 'kurapika_glow_hint'
  | 'killua_cat_edge'
  | 'gon_wide_shine';

export interface EyeContourSpec {
  w: number;         // half-width px at 512
  h: number;         // half-height px at 512
  tiltOuter: number; // outer corner Y offset (- = lifted up, + = droopy)
  tiltInner: number; // inner corner Y offset (- = raised, + = fierce down)
  archTop: number;   // upper lid arch height multiplier (0.2..1.35)
  botCurve: number;  // lower lid fullness (0.3..1.2)
  lashTop: number;   // upper ink lash stroke width (5..22)
  lashWing: number;  // outer wing flick length (0..28)
  lowerLid: number;  // lower lid stroke weight (0..9)
  crease: boolean;   // crisp upper eyelid fold line
  round: boolean;    // circular Oda/chibi eye contour
  flatTop: boolean;  // Toriyama/Kubo straight angry upper edge
  innerHook: number; // sharpness of tear duct (0..18)
}

export interface IrisSpec {
  kind: FaceIrisKind;
  color: string;
  leftColor?: string;
  rightColor?: string;
  sclera?: string;
  rx: number;
  ry: number;
  pupilScale: number;
  catchStyle: 'single' | 'twin' | 'star' | 'slash' | 'ring' | 'none';
  glowRing?: boolean;
}

export interface BrowSpec {
  mode: FaceBrowMode;
  ox: number;
  oy: number;
  ix: number;
  iy: number;
  arch: number;
  thick: number;
  color: string;
  outline: string;
  split?: boolean;
}

export interface MouthSpec {
  kind: FaceMouthKind;
  w: number;
  yOff?: number;
  curve: number;
  fang?: 'left' | 'right' | 'both' | 'none';
  color?: string;
}

export interface CharacterFaceSpec {
  id: string;
  series: FaceSeriesId;
  temperament: FaceTemperament;
  eye: EyeContourSpec;
  iris: IrisSpec;
  brow: BrowSpec;
  mouth: MouthSpec;
  nose: FaceNoseKind;
  spread: number;
  eyeY: number;
  mouthY?: number;
  marks?: FaceMarkId[];
  blush?: boolean;
  closedLeftEye?: boolean;
  headbandShade?: boolean;
}

/**
 * Helper to keep every spec concise, readable, and strictly typed.
 */
function spec(s: CharacterFaceSpec): CharacterFaceSpec {
  return s;
}

// ============================================================================
// 109 UNIQUE, ANIME-FAITHFUL CHARACTER FACE SPECIFICATIONS (0 DUPLICATES!)
// ============================================================================
export const FACE_SPECS_109: Record<string, CharacterFaceSpec> = {
  // ---------------- DRAGON BALL Z / SUPER (14) ----------------
  goku: spec({
    id: 'goku',
    series: 'dbz',
    temperament: 'hero_warm',
    eye: { w: 72, h: 61, tiltOuter: -22, tiltInner: -2, archTop: 1.05, botCurve: 0.78, lashTop: 12, lashWing: 6, lowerLid: 4.5, crease: true, round: false, flatTop: false, innerHook: 6 },
    iris: { kind: 'obsidian', color: '#0A0E17', rx: 27, ry: 33, pupilScale: 1, catchStyle: 'single' },
    brow: { mode: 'arch', ox: -72, oy: -76, ix: 68, iy: -64, arch: -16, thick: 17, color: '#0B0F18', outline: '#090C12' },
    mouth: { kind: 'goku_warm', w: 54, curve: 14 },
    nose: 'dbz_wedge',
    spread: 110,
    eyeY: 236,
  }),
  vegeta: spec({
    id: 'vegeta',
    series: 'dbz',
    temperament: 'cocky_prince',
    eye: { w: 76, h: 52, tiltOuter: -34, tiltInner: 10, archTop: 0.72, botCurve: 0.62, lashTop: 13.5, lashWing: 14, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 12 },
    iris: { kind: 'obsidian', color: '#090D16', rx: 25, ry: 29, pupilScale: 0.92, catchStyle: 'single' },
    brow: { mode: 'spike', ox: -84, oy: -78, ix: 74, iy: -20, arch: -6, thick: 18, color: '#090D16', outline: '#05070B' },
    mouth: { kind: 'vegeta_smirk', w: 50, curve: -10 },
    nose: 'dbz_wedge',
    spread: 108,
    eyeY: 244,
    marks: ['widow_shadow'],
  }),
  gohan: spec({
    id: 'gohan',
    series: 'dbz',
    temperament: 'hero_fierce',
    eye: { w: 71, h: 57, tiltOuter: -24, tiltInner: 4, archTop: 0.94, botCurve: 0.72, lashTop: 11.5, lashWing: 8, lowerLid: 4, crease: true, round: false, flatTop: false, innerHook: 8 },
    iris: { kind: 'obsidian', color: '#0E172A', rx: 28, ry: 31, pupilScale: 0.96, catchStyle: 'twin' },
    brow: { mode: 'taper', ox: -74, oy: -68, ix: 70, iy: -38, arch: -10, thick: 17, color: '#0E172A', outline: '#090D16' },
    mouth: { kind: 'dbz_firm', w: 48, curve: 4 },
    nose: 'dbz_wedge',
    spread: 109,
    eyeY: 239,
  }),
  piccolo: spec({
    id: 'piccolo',
    series: 'dbz',
    temperament: 'stoic_cold',
    eye: { w: 80, h: 43, tiltOuter: -20, tiltInner: 14, archTop: 0.52, botCurve: 0.48, lashTop: 13, lashWing: 12, lowerLid: 5.5, crease: true, round: false, flatTop: true, innerHook: 14 },
    iris: { kind: 'obsidian', color: '#0A0D14', rx: 21, ry: 22, pupilScale: 0.85, catchStyle: 'single' },
    brow: { mode: 'flat', ox: -82, oy: -58, ix: 76, iy: -22, arch: -4, thick: 19, color: '#14532D', outline: '#052E16' },
    mouth: { kind: 'grim_scowl', w: 48, curve: -12 },
    nose: 'dbz_wide',
    spread: 113,
    eyeY: 245,
    marks: ['piccolo_brow_lines'],
  }),
  trunks: spec({
    id: 'trunks',
    series: 'dbz',
    temperament: 'stoic_cold',
    eye: { w: 72, h: 50, tiltOuter: -16, tiltInner: 6, archTop: 0.68, botCurve: 0.64, lashTop: 11.5, lashWing: 9, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 9 },
    iris: { kind: 'sky_noble', color: '#2563EB', rx: 29, ry: 31, pupilScale: 0.9, catchStyle: 'twin' },
    brow: { mode: 'taper', ox: -76, oy: -62, ix: 70, iy: -42, arch: -5, thick: 15, color: '#7C3AED', outline: '#2E1065' },
    mouth: { kind: 'determined_set', w: 44, curve: -4 },
    nose: 'dbz_wedge',
    spread: 111,
    eyeY: 241,
  }),
  freezer: spec({
    id: 'freezer',
    series: 'dbz',
    temperament: 'menacing_villain',
    eye: { w: 78, h: 46, tiltOuter: -28, tiltInner: 12, archTop: 0.56, botCurve: 0.78, lashTop: 12, lashWing: 18, lowerLid: 5.5, crease: true, round: false, flatTop: true, innerHook: 14 },
    iris: { kind: 'crimson_demon', color: '#DC2626', rx: 24, ry: 27, pupilScale: 0.65, catchStyle: 'single', glowRing: true },
    brow: { mode: 'villain_v', ox: -80, oy: -66, ix: 74, iy: -18, arch: -2, thick: 13, color: '#581C87', outline: '#2E1065' },
    mouth: { kind: 'freezer_lips', w: 48, curve: -8, color: '#6D28D9' },
    nose: 'dot_soft',
    spread: 112,
    eyeY: 246,
    marks: ['freezer_liner'],
  }),
  cell: spec({
    id: 'cell',
    series: 'dbz',
    temperament: 'menacing_villain',
    eye: { w: 77, h: 49, tiltOuter: -25, tiltInner: 14, archTop: 0.6, botCurve: 0.56, lashTop: 12.5, lashWing: 15, lowerLid: 6, crease: true, round: false, flatTop: true, innerHook: 13 },
    iris: { kind: 'cat_slit', color: '#EC4899', rx: 25, ry: 29, pupilScale: 0.72, catchStyle: 'single' },
    brow: { mode: 'spike', ox: -82, oy: -70, ix: 76, iy: -24, arch: -8, thick: 16, color: '#14532D', outline: '#052E16' },
    mouth: { kind: 'haughty_curve', w: 54, curve: 8 },
    nose: 'dbz_wide',
    spread: 114,
    eyeY: 243,
    marks: ['cell_lines'],
  }),
  buu: spec({
    id: 'buu',
    series: 'dbz',
    temperament: 'cheerful_goofy',
    eye: { w: 66, h: 36, tiltOuter: 10, tiltInner: 10, archTop: 0.9, botCurve: 0.4, lashTop: 13, lashWing: 4, lowerLid: 0, crease: false, round: false, flatTop: false, innerHook: 2 },
    iris: { kind: 'deadpan_dot', color: '#1C0D26', rx: 14, ry: 14, pupilScale: 1, catchStyle: 'none' },
    brow: { mode: 'double_curve', ox: -60, oy: -54, ix: 54, iy: -48, arch: -14, thick: 11, color: '#701A75', outline: '#4A044E' },
    mouth: { kind: 'buu_goofy', w: 72, curve: 26 },
    nose: 'none',
    spread: 116,
    eyeY: 248,
    marks: ['buu_cheeks'],
    blush: true,
  }),
  broly: spec({
    id: 'broly',
    series: 'dbz',
    temperament: 'wild_maniac',
    eye: { w: 74, h: 48, tiltOuter: -22, tiltInner: 16, archTop: 0.58, botCurve: 0.54, lashTop: 14, lashWing: 10, lowerLid: 6, crease: true, round: false, flatTop: true, innerHook: 14 },
    iris: { kind: 'demon_glow', color: '#4ADE80', rx: 24, ry: 25, pupilScale: 0.58, catchStyle: 'none', glowRing: true },
    brow: { mode: 'spike', ox: -84, oy: -72, ix: 78, iy: -16, arch: -4, thick: 23, color: '#090D16', outline: '#05070B' },
    mouth: { kind: 'dbz_grit', w: 62, curve: -6 },
    nose: 'dbz_wide',
    spread: 110,
    eyeY: 246,
  }),
  krilin: spec({
    id: 'krilin',
    series: 'dbz',
    temperament: 'hero_warm',
    eye: { w: 66, h: 64, tiltOuter: -4, tiltInner: -2, archTop: 1.15, botCurve: 1.05, lashTop: 11, lashWing: 2, lowerLid: 4, crease: false, round: true, flatTop: false, innerHook: 3 },
    iris: { kind: 'tiny_dot', color: '#0F172A', rx: 16, ry: 18, pupilScale: 1, catchStyle: 'single' },
    brow: { mode: 'arch', ox: -62, oy: -78, ix: 58, iy: -72, arch: -14, thick: 12, color: '#0F172A', outline: '#090C12' },
    mouth: { kind: 'wide_joy', w: 52, curve: 16 },
    nose: 'none',
    spread: 112,
    eyeY: 242,
    marks: ['shaolin_dots'],
  }),
  tenshinhan: spec({
    id: 'tenshinhan',
    series: 'dbz',
    temperament: 'sage_calm',
    eye: { w: 72, h: 45, tiltOuter: -16, tiltInner: 10, archTop: 0.56, botCurve: 0.52, lashTop: 12, lashWing: 8, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 10 },
    iris: { kind: 'steel_sharp', color: '#1E293B', rx: 22, ry: 25, pupilScale: 0.85, catchStyle: 'single' },
    brow: { mode: 'flat', ox: -76, oy: -58, ix: 70, iy: -34, arch: -3, thick: 15, color: '#0F172A', outline: '#05070B' },
    mouth: { kind: 'dbz_firm', w: 46, curve: -2 },
    nose: 'dbz_wedge',
    spread: 112,
    eyeY: 250,
    marks: ['third_eye'],
  }),
  roshi: spec({
    id: 'roshi',
    series: 'dbz',
    temperament: 'cheerful_goofy',
    eye: { w: 66, h: 48, tiltOuter: 6, tiltInner: 2, archTop: 0.82, botCurve: 0.72, lashTop: 11, lashWing: 4, lowerLid: 4, crease: true, round: false, flatTop: false, innerHook: 4 },
    iris: { kind: 'obsidian', color: '#0F172A', rx: 20, ry: 22, pupilScale: 0.9, catchStyle: 'single' },
    brow: { mode: 'caterpillar', ox: -74, oy: -72, ix: 68, iy: -62, arch: -16, thick: 26, color: '#F8FAFC', outline: '#334155' },
    mouth: { kind: 'cheeky_fang', w: 50, curve: 14, fang: 'none' },
    nose: 'round_button',
    spread: 112,
    eyeY: 242,
    marks: ['roshi_shades'],
  }),
  a17: spec({
    id: 'a17',
    series: 'dbz',
    temperament: 'cocky_prince',
    eye: { w: 72, h: 51, tiltOuter: -14, tiltInner: 4, archTop: 0.72, botCurve: 0.65, lashTop: 11.5, lashWing: 10, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 8 },
    iris: { kind: 'sky_noble', color: '#0284C7', rx: 27, ry: 29, pupilScale: 0.88, catchStyle: 'twin' },
    brow: { mode: 'flat', ox: -72, oy: -62, ix: 68, iy: -48, arch: -4, thick: 13, color: '#0F172A', outline: '#05070B' },
    mouth: { kind: 'half_smirk', w: 46, curve: 6 },
    nose: 'anime_v',
    spread: 111,
    eyeY: 240,
  }),
  hit: spec({
    id: 'hit',
    series: 'dbz',
    temperament: 'stoic_cold',
    eye: { w: 79, h: 38, tiltOuter: -12, tiltInner: 12, archTop: 0.42, botCurve: 0.46, lashTop: 11, lashWing: 12, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 14 },
    iris: { kind: 'crimson_demon', color: '#991B1B', rx: 19, ry: 20, pupilScale: 0.68, catchStyle: 'slash' },
    brow: { mode: 'none', ox: -70, oy: -54, ix: 68, iy: -26, arch: 0, thick: 0, color: '#581C87', outline: '#3B0764' },
    mouth: { kind: 'stoic_slash', w: 44, curve: -6 },
    nose: 'ridge_shadow',
    spread: 114,
    eyeY: 248,
  }),

  // ---------------- NARUTO / SHIPPUDEN (15) ----------------
  naruto: spec({
    id: 'naruto',
    series: 'naruto',
    temperament: 'hero_warm',
    eye: { w: 77, h: 66, tiltOuter: -14, tiltInner: -4, archTop: 1.16, botCurve: 0.96, lashTop: 14.5, lashWing: 8, lowerLid: 4.5, crease: true, round: false, flatTop: false, innerHook: 5 },
    iris: { kind: 'sapphire_radial', color: '#0EA5E9', rx: 41, ry: 46, pupilScale: 1.04, catchStyle: 'twin' },
    brow: { mode: 'arch', ox: -76, oy: -76, ix: 72, iy: -56, arch: -18, thick: 19, color: '#FACC15', outline: '#1E0F05' },
    mouth: { kind: 'naruto_cheeky', w: 62, curve: 18 },
    nose: 'dot_soft',
    spread: 112,
    eyeY: 238,
    marks: ['naruto_whiskers', 'naruto_bridge_shadow', 'shinobi_band_shade'],
    headbandShade: true,
  }),
  sasuke: spec({
    id: 'sasuke',
    series: 'naruto',
    temperament: 'stoic_cold',
    eye: { w: 78, h: 48, tiltOuter: -18, tiltInner: 8, archTop: 0.62, botCurve: 0.6, lashTop: 13, lashWing: 14, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 13 },
    iris: { kind: 'sharingan', color: '#DC2626', rx: 32, ry: 35, pupilScale: 0.85, catchStyle: 'single' },
    brow: { mode: 'razor', ox: -78, oy: -62, ix: 72, iy: -34, arch: -3, thick: 13, color: '#090D16', outline: '#04060A' },
    mouth: { kind: 'stoic_slash', w: 42, curve: -4 },
    nose: 'sharp_blade',
    spread: 112,
    eyeY: 242,
    headbandShade: true,
  }),
  sakura: spec({
    id: 'sakura',
    series: 'naruto',
    temperament: 'cheerful_goofy',
    eye: { w: 75, h: 66, tiltOuter: -6, tiltInner: -4, archTop: 1.24, botCurve: 1.0, lashTop: 14, lashWing: 11, lowerLid: 3.5, crease: true, round: false, flatTop: false, innerHook: 4 },
    iris: { kind: 'jewel_ufotable', color: '#10B981', rx: 40, ry: 45, pupilScale: 0.98, catchStyle: 'twin' },
    brow: { mode: 'double_curve', ox: -68, oy: -82, ix: 64, iy: -72, arch: -14, thick: 12, color: '#DB2777', outline: '#4A044E' },
    mouth: { kind: 'gentle_curve', w: 46, curve: 14 },
    nose: 'dot_soft',
    spread: 113,
    eyeY: 240,
    marks: ['byakugo_diamond'],
    blush: true,
  }),
  kakashi: spec({
    id: 'kakashi',
    series: 'naruto',
    temperament: 'stoic_cold',
    eye: { w: 76, h: 48, tiltOuter: 4, tiltInner: 2, archTop: 0.45, botCurve: 0.88, lashTop: 14, lashWing: 8, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 7 },
    iris: { kind: 'sharingan', leftColor: '#0F172A', rightColor: '#EF4444', color: '#EF4444', rx: 30, ry: 33, pupilScale: 0.88, catchStyle: 'single' },
    brow: { mode: 'taper', ox: -74, oy: -62, ix: 68, iy: -50, arch: -5, thick: 15, color: '#E2E8F0', outline: '#1E293B' },
    mouth: { kind: 'masked_hidden', w: 40, curve: 0 },
    nose: 'none',
    spread: 113,
    eyeY: 244,
    marks: ['kakashi_scar', 'kakashi_mask', 'shinobi_band_shade'],
    headbandShade: true,
  }),
  rocklee: spec({
    id: 'rocklee',
    series: 'naruto',
    temperament: 'hero_warm',
    eye: { w: 67, h: 66, tiltOuter: 0, tiltInner: 0, archTop: 1.22, botCurve: 1.18, lashTop: 14.5, lashWing: 2, lowerLid: 5.5, crease: false, round: true, flatTop: false, innerHook: 2 },
    iris: { kind: 'tiny_dot', color: '#0B1020', rx: 18, ry: 21, pupilScale: 1, catchStyle: 'single' },
    brow: { mode: 'caterpillar', ox: -80, oy: -76, ix: 74, iy: -62, arch: -18, thick: 34, color: '#090C14', outline: '#04060A' },
    mouth: { kind: 'allmight_beaming', w: 62, curve: 18 },
    nose: 'dot_dark',
    spread: 112,
    eyeY: 242,
    blush: true,
  }),
  guy: spec({
    id: 'guy',
    series: 'naruto',
    temperament: 'hero_fierce',
    eye: { w: 71, h: 62, tiltOuter: -8, tiltInner: 4, archTop: 1.0, botCurve: 0.96, lashTop: 14, lashWing: 4, lowerLid: 6, crease: true, round: true, flatTop: false, innerHook: 4 },
    iris: { kind: 'tiny_dot', color: '#090C14', rx: 19, ry: 21, pupilScale: 0.95, catchStyle: 'star' },
    brow: { mode: 'caterpillar', ox: -84, oy: -78, ix: 76, iy: -50, arch: -12, thick: 38, color: '#07090F', outline: '#020408' },
    mouth: { kind: 'wide_joy', w: 68, curve: 22 },
    nose: 'op_triangle',
    spread: 111,
    eyeY: 242,
  }),
  gaara: spec({
    id: 'gaara',
    series: 'naruto',
    temperament: 'stoic_cold',
    eye: { w: 73, h: 52, tiltOuter: -10, tiltInner: 6, archTop: 0.62, botCurve: 0.72, lashTop: 12, lashWing: 6, lowerLid: 8, crease: false, round: false, flatTop: true, innerHook: 8 },
    iris: { kind: 'mist_soft', color: '#0D9488', rx: 22, ry: 24, pupilScale: 0.62, catchStyle: 'none' },
    brow: { mode: 'none', ox: -70, oy: -60, ix: 68, iy: -40, arch: 0, thick: 0, color: '#991B1B', outline: '#450A0A' },
    mouth: { kind: 'poker_flat', w: 38, curve: -2 },
    nose: 'tiny_dash',
    spread: 114,
    eyeY: 248,
    marks: ['gaara_rings', 'gaara_kanji'],
  }),
  itachi: spec({
    id: 'itachi',
    series: 'naruto',
    temperament: 'sage_calm',
    eye: { w: 78, h: 47, tiltOuter: -8, tiltInner: 4, archTop: 0.56, botCurve: 0.66, lashTop: 12.5, lashWing: 12, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 11 },
    iris: { kind: 'sharingan', color: '#B91C1C', rx: 29, ry: 31, pupilScale: 0.78, catchStyle: 'single' },
    brow: { mode: 'flat', ox: -74, oy: -62, ix: 68, iy: -44, arch: -4, thick: 12, color: '#090C14', outline: '#030408' },
    mouth: { kind: 'serene_closed', w: 42, curve: 3 },
    nose: 'ridge_shadow',
    spread: 114,
    eyeY: 242,
    marks: ['itachi_tears'],
  }),
  minato: spec({
    id: 'minato',
    series: 'naruto',
    temperament: 'sage_calm',
    eye: { w: 74, h: 57, tiltOuter: -12, tiltInner: -2, archTop: 0.94, botCurve: 0.78, lashTop: 12.5, lashWing: 9, lowerLid: 4, crease: true, round: false, flatTop: false, innerHook: 6 },
    iris: { kind: 'sky_noble', color: '#0284C7', rx: 35, ry: 39, pupilScale: 0.96, catchStyle: 'twin' },
    brow: { mode: 'taper', ox: -74, oy: -72, ix: 68, iy: -58, arch: -10, thick: 15, color: '#FACC15', outline: '#1E0F05' },
    mouth: { kind: 'soft_smile', w: 48, curve: 10 },
    nose: 'anime_v',
    spread: 111,
    eyeY: 239,
    marks: ['shinobi_band_shade'],
    headbandShade: true,
  }),
  jiraiya: spec({
    id: 'jiraiya',
    series: 'naruto',
    temperament: 'cheerful_goofy',
    eye: { w: 71, h: 54, tiltOuter: -6, tiltInner: 6, archTop: 0.78, botCurve: 0.72, lashTop: 13, lashWing: 7, lowerLid: 5, crease: true, round: false, flatTop: false, innerHook: 6 },
    iris: { kind: 'obsidian', color: '#1E1B4B', rx: 24, ry: 27, pupilScale: 0.85, catchStyle: 'single' },
    brow: { mode: 'arch', ox: -76, oy: -74, ix: 70, iy: -56, arch: -14, thick: 18, color: '#E2E8F0', outline: '#334155' },
    mouth: { kind: 'wide_joy', w: 58, curve: 16 },
    nose: 'op_triangle',
    spread: 112,
    eyeY: 243,
    marks: ['jiraiya_tears'],
  }),
  tsunade: spec({
    id: 'tsunade',
    series: 'naruto',
    temperament: 'cocky_prince',
    eye: { w: 75, h: 58, tiltOuter: -14, tiltInner: 2, archTop: 0.96, botCurve: 0.82, lashTop: 14.5, lashWing: 16, lowerLid: 3.5, crease: true, round: false, flatTop: false, innerHook: 7 },
    iris: { kind: 'amber_fierce', color: '#D97706', rx: 33, ry: 37, pupilScale: 0.92, catchStyle: 'twin' },
    brow: { mode: 'double_curve', ox: -74, oy: -74, ix: 68, iy: -56, arch: -10, thick: 12.5, color: '#CA8A04', outline: '#422006' },
    mouth: { kind: 'half_smirk', w: 48, curve: 8, color: '#E11D48' },
    nose: 'tiny_dash',
    spread: 112,
    eyeY: 240,
    marks: ['byakugo_diamond'],
  }),
  shikamaru: spec({
    id: 'shikamaru',
    series: 'naruto',
    temperament: 'deadpan',
    eye: { w: 76, h: 42, tiltOuter: 8, tiltInner: -2, archTop: 0.36, botCurve: 0.68, lashTop: 11.5, lashWing: 5, lowerLid: 4, crease: true, round: false, flatTop: true, innerHook: 6 },
    iris: { kind: 'obsidian', color: '#1E293B', rx: 22, ry: 22, pupilScale: 0.9, catchStyle: 'single' },
    brow: { mode: 'flat', ox: -74, oy: -60, ix: 70, iy: -54, arch: -4, thick: 14, color: '#090D16', outline: '#04060A' },
    mouth: { kind: 'tired_sigh', w: 40, curve: -6 },
    nose: 'tiny_dash',
    spread: 113,
    eyeY: 246,
  }),
  neji: spec({
    id: 'neji',
    series: 'naruto',
    temperament: 'sage_calm',
    eye: { w: 74, h: 52, tiltOuter: -10, tiltInner: 2, archTop: 0.72, botCurve: 0.72, lashTop: 12, lashWing: 11, lowerLid: 4.5, crease: true, round: false, flatTop: false, innerHook: 9 },
    iris: { kind: 'byakugan', color: '#E0E7FF', rx: 32, ry: 34, pupilScale: 0.8, catchStyle: 'ring' },
    brow: { mode: 'razor', ox: -72, oy: -68, ix: 68, iy: -48, arch: -6, thick: 12, color: '#1E1B4B', outline: '#090C14' },
    mouth: { kind: 'serene_closed', w: 42, curve: -1 },
    nose: 'anime_v',
    spread: 113,
    eyeY: 242,
    headbandShade: true,
  }),
  madara: spec({
    id: 'madara',
    series: 'naruto',
    temperament: 'menacing_villain',
    eye: { w: 80, h: 49, tiltOuter: -22, tiltInner: 12, archTop: 0.56, botCurve: 0.58, lashTop: 14, lashWing: 16, lowerLid: 6, crease: true, round: false, flatTop: true, innerHook: 14 },
    iris: { kind: 'rinnegan', color: '#A78BFA', rx: 31, ry: 34, pupilScale: 0.75, catchStyle: 'none', glowRing: true },
    brow: { mode: 'villain_v', ox: -84, oy: -72, ix: 76, iy: -22, arch: -6, thick: 16, color: '#090C14', outline: '#030407' },
    mouth: { kind: 'haughty_curve', w: 54, curve: 10 },
    nose: 'ridge_shadow',
    spread: 112,
    eyeY: 243,
  }),
  obito: spec({
    id: 'obito',
    series: 'naruto',
    temperament: 'menacing_villain',
    eye: { w: 76, h: 52, tiltOuter: -16, tiltInner: 10, archTop: 0.68, botCurve: 0.64, lashTop: 13, lashWing: 10, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 10 },
    iris: { kind: 'rinnegan', leftColor: '#DC2626', rightColor: '#A78BFA', color: '#DC2626', rx: 31, ry: 34, pupilScale: 0.8, catchStyle: 'single' },
    brow: { mode: 'spike', ox: -76, oy: -68, ix: 72, iy: -32, arch: -6, thick: 15, color: '#0F172A', outline: '#05070B' },
    mouth: { kind: 'deep_frown', w: 46, curve: -10 },
    nose: 'dot_dark',
    spread: 113,
    eyeY: 244,
    marks: ['obito_scar'],
  }),

  // ---------------- ONE PIECE (13) ----------------
  luffy: spec({
    id: 'luffy',
    series: 'onepiece',
    temperament: 'cheerful_goofy',
    eye: { w: 69, h: 68, tiltOuter: 0, tiltInner: 0, archTop: 1.2, botCurve: 1.2, lashTop: 12.5, lashWing: 0, lowerLid: 4.5, crease: false, round: true, flatTop: false, innerHook: 0 },
    iris: { kind: 'tiny_dot', color: '#090C14', rx: 16, ry: 16, pupilScale: 1, catchStyle: 'none' },
    brow: { mode: 'arch', ox: -68, oy: -78, ix: 64, iy: -66, arch: -16, thick: 13, color: '#090C14', outline: '#04060A' },
    mouth: { kind: 'd_grin', w: 72, curve: 22 },
    nose: 'op_triangle',
    spread: 110,
    eyeY: 236,
    marks: ['luffy_scar'],
  }),
  zoro: spec({
    id: 'zoro',
    series: 'onepiece',
    temperament: 'stoic_cold',
    eye: { w: 77, h: 48, tiltOuter: -18, tiltInner: 12, archTop: 0.56, botCurve: 0.58, lashTop: 13.5, lashWing: 10, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 12 },
    iris: { kind: 'steel_sharp', color: '#1E293B', rx: 24, ry: 26, pupilScale: 0.78, catchStyle: 'single' },
    brow: { mode: 'spike', ox: -78, oy: -66, ix: 74, iy: -28, arch: -4, thick: 17, color: '#16A34A', outline: '#052E16' },
    mouth: { kind: 'sharp_smirk', w: 50, curve: 8 },
    nose: 'op_triangle',
    spread: 111,
    eyeY: 243,
    marks: ['zoro_eye_scar'],
    closedLeftEye: true,
  }),
  sanji: spec({
    id: 'sanji',
    series: 'onepiece',
    temperament: 'cocky_prince',
    eye: { w: 72, h: 52, tiltOuter: -10, tiltInner: 2, archTop: 0.74, botCurve: 0.7, lashTop: 11.5, lashWing: 9, lowerLid: 4, crease: true, round: false, flatTop: false, innerHook: 8 },
    iris: { kind: 'obsidian', color: '#0F172A', rx: 24, ry: 26, pupilScale: 0.85, catchStyle: 'single' },
    brow: { mode: 'swirl', ox: -66, oy: -72, ix: 60, iy: -60, arch: -10, thick: 13, color: '#EAB308', outline: '#422006' },
    mouth: { kind: 'half_smirk', w: 48, curve: 10 },
    nose: 'anime_v',
    spread: 112,
    eyeY: 241,
  }),
  nami: spec({
    id: 'nami',
    series: 'onepiece',
    temperament: 'cheerful_goofy',
    eye: { w: 76, h: 66, tiltOuter: -10, tiltInner: -4, archTop: 1.28, botCurve: 1.0, lashTop: 15, lashWing: 15, lowerLid: 3.5, crease: true, round: false, flatTop: false, innerHook: 4 },
    iris: { kind: 'amber_fierce', color: '#EA580C', rx: 38, ry: 44, pupilScale: 1, catchStyle: 'twin' },
    brow: { mode: 'double_curve', ox: -66, oy: -82, ix: 62, iy: -70, arch: -15, thick: 11, color: '#EA580C', outline: '#431407' },
    mouth: { kind: 'cheeky_fang', w: 50, curve: 16, fang: 'right' },
    nose: 'tiny_dash',
    spread: 112,
    eyeY: 238,
    blush: true,
  }),
  usopp: spec({
    id: 'usopp',
    series: 'onepiece',
    temperament: 'scared_nervous',
    eye: { w: 68, h: 64, tiltOuter: 6, tiltInner: -4, archTop: 1.15, botCurve: 1.05, lashTop: 12, lashWing: 4, lowerLid: 4, crease: false, round: true, flatTop: false, innerHook: 3 },
    iris: { kind: 'tiny_dot', color: '#090C14', rx: 14, ry: 15, pupilScale: 0.9, catchStyle: 'single' },
    brow: { mode: 'worry', ox: -66, oy: -58, ix: 64, iy: -80, arch: -12, thick: 13, color: '#0F172A', outline: '#04060A' },
    mouth: { kind: 'wide_joy', w: 56, curve: 12 },
    nose: 'none', // 3D long nose mesh already handles Usopp!
    spread: 114,
    eyeY: 238,
  }),
  chopper: spec({
    id: 'chopper',
    series: 'onepiece',
    temperament: 'scared_nervous',
    eye: { w: 72, h: 70, tiltOuter: 0, tiltInner: -2, archTop: 1.25, botCurve: 1.2, lashTop: 12, lashWing: 0, lowerLid: 4, crease: false, round: true, flatTop: false, innerHook: 0 },
    iris: { kind: 'star_sparkle', color: '#1E293B', rx: 32, ry: 34, pupilScale: 1.1, catchStyle: 'star' },
    brow: { mode: 'arch', ox: -60, oy: -82, ix: 54, iy: -76, arch: -12, thick: 10, color: '#451A03', outline: '#270F02' },
    mouth: { kind: 'cat_w', w: 46, curve: 12 },
    nose: 'none', // 3D blue nose mesh already handles Chopper!
    spread: 114,
    eyeY: 236,
    marks: ['chopper_blush'],
    blush: true,
  }),
  robin: spec({
    id: 'robin',
    series: 'onepiece',
    temperament: 'sage_calm',
    eye: { w: 78, h: 52, tiltOuter: -10, tiltInner: 0, archTop: 0.72, botCurve: 0.84, lashTop: 14, lashWing: 15, lowerLid: 4, crease: true, round: false, flatTop: false, innerHook: 9 },
    iris: { kind: 'sky_noble', color: '#06B6D4', rx: 30, ry: 32, pupilScale: 0.85, catchStyle: 'twin' },
    brow: { mode: 'razor', ox: -72, oy: -72, ix: 68, iy: -60, arch: -8, thick: 10, color: '#0F172A', outline: '#04060A' },
    mouth: { kind: 'soft_smile', w: 48, curve: 11, color: '#BE123C' },
    nose: 'sharp_blade',
    spread: 112,
    eyeY: 242,
  }),
  franky: spec({
    id: 'franky',
    series: 'onepiece',
    temperament: 'wild_maniac',
    eye: { w: 74, h: 50, tiltOuter: -16, tiltInner: 8, archTop: 0.65, botCurve: 0.55, lashTop: 13, lashWing: 10, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 8 },
    iris: { kind: 'star_sparkle', color: '#0EA5E9', rx: 24, ry: 26, pupilScale: 0.9, catchStyle: 'star' },
    brow: { mode: 'caterpillar', ox: -82, oy: -76, ix: 76, iy: -48, arch: -10, thick: 22, color: '#0284C7', outline: '#082F49' },
    mouth: { kind: 'shark_teeth', w: 66, curve: 14 },
    nose: 'op_triangle',
    spread: 114,
    eyeY: 242,
    marks: ['franky_shades'],
  }),
  brook: spec({
    id: 'brook',
    series: 'onepiece',
    temperament: 'cheerful_goofy',
    eye: { w: 70, h: 66, tiltOuter: 0, tiltInner: 0, archTop: 1.15, botCurve: 1.15, lashTop: 14, lashWing: 0, lowerLid: 6, crease: false, round: true, flatTop: false, innerHook: 0 },
    iris: { kind: 'skull_hollow', color: '#090C14', rx: 44, ry: 44, pupilScale: 1, catchStyle: 'none' },
    brow: { mode: 'none', ox: 0, oy: 0, ix: 0, iy: 0, arch: 0, thick: 0, color: '#000000', outline: '#000000' },
    mouth: { kind: 'masked_hidden', w: 52, curve: 0 }, // 3D skull teeth handles Brook!
    nose: 'dot_dark',
    spread: 112,
    eyeY: 238,
    marks: ['brook_cracks'],
  }),
  jinbe: spec({
    id: 'jinbe',
    series: 'onepiece',
    temperament: 'hero_fierce',
    eye: { w: 76, h: 48, tiltOuter: -12, tiltInner: 12, archTop: 0.54, botCurve: 0.58, lashTop: 13.5, lashWing: 8, lowerLid: 5.5, crease: true, round: false, flatTop: true, innerHook: 10 },
    iris: { kind: 'obsidian', color: '#1E293B', rx: 22, ry: 24, pupilScale: 0.85, catchStyle: 'single' },
    brow: { mode: 'flame', ox: -84, oy: -76, ix: 74, iy: -34, arch: -16, thick: 22, color: '#FACC15', outline: '#1E0F05' },
    mouth: { kind: 'shark_teeth', w: 68, curve: 6 },
    nose: 'dbz_wide',
    spread: 116,
    eyeY: 246,
    marks: ['jinbe_fang_cheeks'],
  }),
  law: spec({
    id: 'law',
    series: 'onepiece',
    temperament: 'cocky_prince',
    eye: { w: 77, h: 44, tiltOuter: -8, tiltInner: 6, archTop: 0.48, botCurve: 0.62, lashTop: 12, lashWing: 10, lowerLid: 6.5, crease: true, round: false, flatTop: true, innerHook: 11 },
    iris: { kind: 'amber_fierce', color: '#CA8A04', rx: 25, ry: 27, pupilScale: 0.76, catchStyle: 'single' },
    brow: { mode: 'flat', ox: -74, oy: -60, ix: 70, iy: -42, arch: -2, thick: 12, color: '#090D16', outline: '#030408' },
    mouth: { kind: 'half_smirk', w: 46, curve: 7 },
    nose: 'sharp_blade',
    spread: 113,
    eyeY: 245,
    marks: ['law_underlash'],
  }),
  ace: spec({
    id: 'ace',
    series: 'onepiece',
    temperament: 'hero_warm',
    eye: { w: 72, h: 55, tiltOuter: -12, tiltInner: 2, archTop: 0.86, botCurve: 0.76, lashTop: 12, lashWing: 8, lowerLid: 4.5, crease: true, round: false, flatTop: false, innerHook: 7 },
    iris: { kind: 'obsidian', color: '#0F172A', rx: 26, ry: 29, pupilScale: 0.92, catchStyle: 'single' },
    brow: { mode: 'taper', ox: -72, oy: -68, ix: 68, iy: -48, arch: -8, thick: 14, color: '#0F172A', outline: '#04060A' },
    mouth: { kind: 'd_grin', w: 58, curve: 18 },
    nose: 'op_triangle',
    spread: 111,
    eyeY: 240,
    marks: ['ace_freckles'],
  }),
  shanks: spec({
    id: 'shanks',
    series: 'onepiece',
    temperament: 'cocky_prince',
    eye: { w: 75, h: 49, tiltOuter: -12, tiltInner: 6, archTop: 0.62, botCurve: 0.66, lashTop: 12.5, lashWing: 10, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 9 },
    iris: { kind: 'steel_sharp', color: '#334155', rx: 25, ry: 27, pupilScale: 0.82, catchStyle: 'single' },
    brow: { mode: 'notched', ox: -78, oy: -68, ix: 72, iy: -40, arch: -6, thick: 15, color: '#B91C1C', outline: '#450A0A', split: true },
    mouth: { kind: 'sharp_smirk', w: 52, curve: 9 },
    nose: 'ridge_shadow',
    spread: 112,
    eyeY: 243,
    marks: ['shanks_scar'],
  }),

  // ---------------- DEMON SLAYER (12) ----------------
  tanjiro: spec({
    id: 'tanjiro',
    series: 'demonslayer',
    temperament: 'gentle_kind',
    eye: { w: 75, h: 64, tiltOuter: -8, tiltInner: -2, archTop: 1.12, botCurve: 0.96, lashTop: 14, lashWing: 8, lowerLid: 4, crease: true, round: false, flatTop: false, innerHook: 5 },
    iris: { kind: 'jewel_ufotable', color: '#991B1B', rx: 40, ry: 44, pupilScale: 0.94, catchStyle: 'twin' },
    brow: { mode: 'taper', ox: -74, oy: -74, ix: 70, iy: -46, arch: -10, thick: 18, color: '#7F1D1D', outline: '#3B0707' },
    mouth: { kind: 'gentle_curve', w: 48, curve: 12 },
    nose: 'dot_soft',
    spread: 112,
    eyeY: 240,
    marks: ['tanjiro_scar'],
  }),
  nezuko: spec({
    id: 'nezuko',
    series: 'demonslayer',
    temperament: 'gentle_kind',
    eye: { w: 76, h: 70, tiltOuter: 4, tiltInner: -6, archTop: 1.32, botCurve: 1.16, lashTop: 15, lashWing: 10, lowerLid: 3.5, crease: true, round: true, flatTop: false, innerHook: 2 },
    iris: { kind: 'petal_pink', color: '#F472B6', rx: 44, ry: 48, pupilScale: 1.08, catchStyle: 'twin' },
    brow: { mode: 'double_curve', ox: -64, oy: -82, ix: 58, iy: -76, arch: -14, thick: 11, color: '#1E1B4B', outline: '#090C14' },
    mouth: { kind: 'masked_hidden', w: 44, curve: 0 }, // 3D bamboo muzzle!
    nose: 'none',
    spread: 114,
    eyeY: 238,
    blush: true,
  }),
  zenitsu: spec({
    id: 'zenitsu',
    series: 'demonslayer',
    temperament: 'scared_nervous',
    eye: { w: 71, h: 61, tiltOuter: 10, tiltInner: -8, archTop: 1.08, botCurve: 0.94, lashTop: 12.5, lashWing: 4, lowerLid: 4, crease: true, round: false, flatTop: false, innerHook: 4 },
    iris: { kind: 'amber_fierce', color: '#EAB308', rx: 36, ry: 40, pupilScale: 1.02, catchStyle: 'twin' },
    brow: { mode: 'worry', ox: -72, oy: -52, ix: 68, iy: -86, arch: -14, thick: 16, color: '#FACC15', outline: '#1E0F05' },
    mouth: { kind: 'tiny_oval', w: 32, curve: -6 },
    nose: 'dot_soft',
    spread: 113,
    eyeY: 242,
    marks: ['zenitsu_sweat_tint'],
  }),
  inosuke: spec({
    id: 'inosuke',
    series: 'demonslayer',
    temperament: 'wild_maniac',
    eye: { w: 74, h: 62, tiltOuter: -8, tiltInner: -2, archTop: 1.1, botCurve: 0.98, lashTop: 15.5, lashWing: 16, lowerLid: 4, crease: true, round: false, flatTop: false, innerHook: 6 },
    iris: { kind: 'jewel_ufotable', color: '#10B981', rx: 38, ry: 42, pupilScale: 0.94, catchStyle: 'twin' },
    brow: { mode: 'double_curve', ox: -68, oy: -76, ix: 64, iy: -58, arch: -12, thick: 11, color: '#0F172A', outline: '#05070B' },
    mouth: { kind: 'wild_cackle', w: 56, curve: 14 },
    nose: 'tiny_dash',
    spread: 112,
    eyeY: 240,
    marks: ['inosuke_girlish_lash'],
  }),
  giyu: spec({
    id: 'giyu',
    series: 'demonslayer',
    temperament: 'stoic_cold',
    eye: { w: 77, h: 52, tiltOuter: -6, tiltInner: 4, archTop: 0.68, botCurve: 0.72, lashTop: 13.5, lashWing: 11, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 10 },
    iris: { kind: 'jewel_ufotable', color: '#1D4ED8', rx: 31, ry: 34, pupilScale: 0.84, catchStyle: 'twin' },
    brow: { mode: 'flat', ox: -74, oy: -66, ix: 68, iy: -50, arch: -3, thick: 13, color: '#090D16', outline: '#030408' },
    mouth: { kind: 'poker_flat', w: 38, curve: -2 },
    nose: 'sharp_blade',
    spread: 113,
    eyeY: 243,
    marks: ['giyu_stoic_shadow'],
  }),
  rengoku: spec({
    id: 'rengoku',
    series: 'demonslayer',
    temperament: 'hero_warm',
    eye: { w: 76, h: 68, tiltOuter: -6, tiltInner: 0, archTop: 1.24, botCurve: 1.12, lashTop: 15, lashWing: 6, lowerLid: 5, crease: true, round: true, flatTop: false, innerHook: 3 },
    iris: { kind: 'flame_ring', color: '#F97316', rx: 41, ry: 45, pupilScale: 0.88, catchStyle: 'ring', glowRing: true },
    brow: { mode: 'flame', ox: -84, oy: -82, ix: 74, iy: -40, arch: -20, thick: 24, color: '#F97316', outline: '#450A0A' },
    mouth: { kind: 'wide_joy', w: 62, curve: 18 },
    nose: 'anime_v',
    spread: 111,
    eyeY: 238,
    marks: ['rengoku_flare'],
  }),
  tengen: spec({
    id: 'tengen',
    series: 'demonslayer',
    temperament: 'cocky_prince',
    eye: { w: 78, h: 52, tiltOuter: -18, tiltInner: 6, archTop: 0.72, botCurve: 0.68, lashTop: 14, lashWing: 15, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 10 },
    iris: { kind: 'crimson_demon', color: '#E11D48', rx: 30, ry: 33, pupilScale: 0.9, catchStyle: 'star' },
    brow: { mode: 'razor', ox: -78, oy: -70, ix: 72, iy: -40, arch: -8, thick: 14, color: '#F8FAFC', outline: '#1E293B' },
    mouth: { kind: 'sharp_smirk', w: 54, curve: 10 },
    nose: 'sharp_blade',
    spread: 113,
    eyeY: 242,
    marks: ['tengen_tattoo'],
  }),
  muichiro: spec({
    id: 'muichiro',
    series: 'demonslayer',
    temperament: 'deadpan',
    eye: { w: 74, h: 60, tiltOuter: 6, tiltInner: -2, archTop: 0.98, botCurve: 0.92, lashTop: 12.5, lashWing: 6, lowerLid: 3.5, crease: false, round: false, flatTop: false, innerHook: 4 },
    iris: { kind: 'mist_soft', color: '#14B8A6', rx: 38, ry: 42, pupilScale: 0.76, catchStyle: 'none' },
    brow: { mode: 'double_curve', ox: -66, oy: -74, ix: 62, iy: -68, arch: -10, thick: 10, color: '#0F172A', outline: '#04060A' },
    mouth: { kind: 'tiny_oval', w: 28, curve: 0 },
    nose: 'dot_soft',
    spread: 113,
    eyeY: 241,
    marks: ['muichiro_mist'],
  }),
  mitsuri: spec({
    id: 'mitsuri',
    series: 'demonslayer',
    temperament: 'cheerful_goofy',
    eye: { w: 77, h: 68, tiltOuter: 8, tiltInner: -6, archTop: 1.28, botCurve: 1.12, lashTop: 15, lashWing: 12, lowerLid: 4, crease: true, round: true, flatTop: false, innerHook: 3 },
    iris: { kind: 'jewel_ufotable', color: '#22C55E', rx: 42, ry: 46, pupilScale: 1.04, catchStyle: 'twin' },
    brow: { mode: 'double_curve', ox: -68, oy: -82, ix: 62, iy: -78, arch: -16, thick: 11, color: '#EC4899', outline: '#4A044E' },
    mouth: { kind: 'soft_smile', w: 46, curve: 18 },
    nose: 'dot_soft',
    spread: 112,
    eyeY: 238,
    marks: ['mitsuri_moles'],
    blush: true,
  }),
  shinobu: spec({
    id: 'shinobu',
    series: 'demonslayer',
    temperament: 'sly_jester',
    eye: { w: 76, h: 60, tiltOuter: 4, tiltInner: -2, archTop: 1.08, botCurve: 0.94, lashTop: 14.5, lashWing: 14, lowerLid: 3.5, crease: true, round: false, flatTop: false, innerHook: 5 },
    iris: { kind: 'violet_calm', color: '#8B5CF6', rx: 40, ry: 44, pupilScale: 0.45, catchStyle: 'ring' },
    brow: { mode: 'razor', ox: -66, oy: -80, ix: 62, iy: -70, arch: -14, thick: 9.5, color: '#1E1B4B', outline: '#090C14' },
    mouth: { kind: 'gentle_curve', w: 44, curve: 13 },
    nose: 'tiny_dash',
    spread: 113,
    eyeY: 240,
  }),
  sanemi: spec({
    id: 'sanemi',
    series: 'demonslayer',
    temperament: 'wild_maniac',
    eye: { w: 78, h: 55, tiltOuter: -26, tiltInner: 14, archTop: 0.72, botCurve: 0.62, lashTop: 14, lashWing: 12, lowerLid: 6.5, crease: true, round: false, flatTop: true, innerHook: 14 },
    iris: { kind: 'crimson_demon', color: '#475569', rx: 20, ry: 22, pupilScale: 0.55, catchStyle: 'none' },
    brow: { mode: 'none', ox: -76, oy: -70, ix: 72, iy: -22, arch: 0, thick: 0, color: '#E2E8F0', outline: '#1E293B' },
    mouth: { kind: 'wild_cackle', w: 64, curve: 12 },
    nose: 'dbz_wedge',
    spread: 111,
    eyeY: 244,
    marks: ['sanemi_scars'],
  }),
  gyomei: spec({
    id: 'gyomei',
    series: 'demonslayer',
    temperament: 'sage_calm',
    eye: { w: 72, h: 52, tiltOuter: 10, tiltInner: -4, archTop: 0.85, botCurve: 0.82, lashTop: 12, lashWing: 2, lowerLid: 4, crease: true, round: false, flatTop: false, innerHook: 4 },
    iris: { kind: 'byakugan', color: '#F1F5F9', sclera: '#E2E8F0', rx: 0, ry: 0, pupilScale: 0, catchStyle: 'none' },
    brow: { mode: 'worry', ox: -78, oy: -60, ix: 72, iy: -84, arch: -10, thick: 19, color: '#090C14', outline: '#030407' },
    mouth: { kind: 'deep_frown', w: 50, curve: -12 },
    nose: 'dbz_wide',
    spread: 115,
    eyeY: 248,
    marks: ['gyomei_scar'],
  }),

  // ---------------- JUJUTSU KAISEN (10) ----------------
  yuji: spec({
    id: 'yuji',
    series: 'jjk',
    temperament: 'hero_warm',
    eye: { w: 74, h: 58, tiltOuter: -10, tiltInner: 2, archTop: 0.94, botCurve: 0.82, lashTop: 13.5, lashWing: 6, lowerLid: 5, crease: true, round: false, flatTop: false, innerHook: 6 },
    iris: { kind: 'amber_fierce', color: '#B45309', rx: 32, ry: 35, pupilScale: 0.94, catchStyle: 'twin' },
    brow: { mode: 'taper', ox: -74, oy: -70, ix: 70, iy: -50, arch: -10, thick: 16, color: '#0F172A', outline: '#05070B' },
    mouth: { kind: 'naruto_cheeky', w: 56, curve: 14 },
    nose: 'anime_v',
    spread: 111,
    eyeY: 240,
    marks: ['yuji_under_eyes'],
  }),
  megumi: spec({
    id: 'megumi',
    series: 'jjk',
    temperament: 'stoic_cold',
    eye: { w: 76, h: 51, tiltOuter: -12, tiltInner: 4, archTop: 0.68, botCurve: 0.66, lashTop: 12.5, lashWing: 10, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 10 },
    iris: { kind: 'steel_sharp', color: '#047857', rx: 28, ry: 31, pupilScale: 0.86, catchStyle: 'single' },
    brow: { mode: 'flat', ox: -74, oy: -66, ix: 70, iy: -44, arch: -4, thick: 13, color: '#090D16', outline: '#030408' },
    mouth: { kind: 'stoic_slash', w: 42, curve: -3 },
    nose: 'sharp_blade',
    spread: 112,
    eyeY: 242,
  }),
  nobara: spec({
    id: 'nobara',
    series: 'jjk',
    temperament: 'cocky_prince',
    eye: { w: 73, h: 59, tiltOuter: -14, tiltInner: 2, archTop: 1.0, botCurve: 0.84, lashTop: 14, lashWing: 12, lowerLid: 4, crease: true, round: false, flatTop: false, innerHook: 7 },
    iris: { kind: 'amber_fierce', color: '#D97706', rx: 34, ry: 37, pupilScale: 0.94, catchStyle: 'twin' },
    brow: { mode: 'taper', ox: -72, oy: -74, ix: 68, iy: -50, arch: -10, thick: 13, color: '#9A3412', outline: '#431407' },
    mouth: { kind: 'cheeky_fang', w: 50, curve: 12, fang: 'left' },
    nose: 'dot_soft',
    spread: 111,
    eyeY: 240,
  }),
  gojo: spec({
    id: 'gojo',
    series: 'jjk',
    temperament: 'sly_jester',
    eye: { w: 79, h: 57, tiltOuter: -10, tiltInner: 2, archTop: 0.9, botCurve: 0.86, lashTop: 13.5, lashWing: 14, lowerLid: 4, crease: true, round: false, flatTop: false, innerHook: 9 },
    iris: { kind: 'six_eyes', color: '#38BDF8', rx: 36, ry: 38, pupilScale: 0.72, catchStyle: 'ring', glowRing: true },
    brow: { mode: 'razor', ox: -76, oy: -74, ix: 70, iy: -62, arch: -10, thick: 11, color: '#F1F5F9', outline: '#1E293B' },
    mouth: { kind: 'half_smirk', w: 54, curve: 14 },
    nose: 'sharp_blade',
    spread: 112,
    eyeY: 241,
  }),
  yuta: spec({
    id: 'yuta',
    series: 'jjk',
    temperament: 'gentle_kind',
    eye: { w: 75, h: 56, tiltOuter: 6, tiltInner: 2, archTop: 0.82, botCurve: 0.88, lashTop: 12.5, lashWing: 6, lowerLid: 5.5, crease: true, round: false, flatTop: false, innerHook: 6 },
    iris: { kind: 'sky_noble', color: '#1E3A8A', rx: 34, ry: 38, pupilScale: 0.96, catchStyle: 'twin' },
    brow: { mode: 'worry', ox: -70, oy: -66, ix: 66, iy: -78, arch: -8, thick: 12, color: '#0F172A', outline: '#04060A' },
    mouth: { kind: 'tired_sigh', w: 40, curve: 2 },
    nose: 'tiny_dash',
    spread: 112,
    eyeY: 242,
    marks: ['levi_undereye'],
  }),
  maki: spec({
    id: 'maki',
    series: 'jjk',
    temperament: 'hero_fierce',
    eye: { w: 74, h: 51, tiltOuter: -18, tiltInner: 8, archTop: 0.68, botCurve: 0.64, lashTop: 13.5, lashWing: 14, lowerLid: 4, crease: true, round: false, flatTop: true, innerHook: 10 },
    iris: { kind: 'amber_fierce', color: '#B45309', rx: 28, ry: 31, pupilScale: 0.84, catchStyle: 'single' },
    brow: { mode: 'spike', ox: -74, oy: -68, ix: 70, iy: -38, arch: -6, thick: 13.5, color: '#065F46', outline: '#022C22' },
    mouth: { kind: 'sharp_smirk', w: 48, curve: 7 },
    nose: 'anime_v',
    spread: 112,
    eyeY: 242,
    marks: ['maki_glasses'],
  }),
  nanami: spec({
    id: 'nanami',
    series: 'jjk',
    temperament: 'stoic_cold',
    eye: { w: 75, h: 43, tiltOuter: -4, tiltInner: 4, archTop: 0.44, botCurve: 0.52, lashTop: 12, lashWing: 8, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 9 },
    iris: { kind: 'steel_sharp', color: '#475569', rx: 22, ry: 24, pupilScale: 0.8, catchStyle: 'single' },
    brow: { mode: 'flat', ox: -76, oy: -60, ix: 72, iy: -48, arch: -2, thick: 15, color: '#EAB308', outline: '#422006' },
    mouth: { kind: 'poker_flat', w: 44, curve: -3 },
    nose: 'ridge_shadow',
    spread: 114,
    eyeY: 244,
    marks: ['nanami_goggles'],
  }),
  inumaki: spec({
    id: 'inumaki',
    series: 'jjk',
    temperament: 'sage_calm',
    eye: { w: 73, h: 61, tiltOuter: 2, tiltInner: -2, archTop: 1.04, botCurve: 0.94, lashTop: 13, lashWing: 6, lowerLid: 3.5, crease: true, round: false, flatTop: false, innerHook: 4 },
    iris: { kind: 'violet_calm', color: '#7C3AED', rx: 37, ry: 41, pupilScale: 0.96, catchStyle: 'twin' },
    brow: { mode: 'double_curve', ox: -66, oy: -76, ix: 62, iy: -70, arch: -10, thick: 11, color: '#CBD5E1', outline: '#334155' },
    mouth: { kind: 'masked_hidden', w: 40, curve: 0 },
    nose: 'dot_soft',
    spread: 112,
    eyeY: 240,
    marks: ['inumaki_seal'],
  }),
  todo: spec({
    id: 'todo',
    series: 'jjk',
    temperament: 'wild_maniac',
    eye: { w: 75, h: 48, tiltOuter: -16, tiltInner: 12, archTop: 0.56, botCurve: 0.54, lashTop: 13.5, lashWing: 8, lowerLid: 5.5, crease: true, round: false, flatTop: true, innerHook: 10 },
    iris: { kind: 'obsidian', color: '#090D16', rx: 22, ry: 24, pupilScale: 0.78, catchStyle: 'single' },
    brow: { mode: 'caterpillar', ox: -82, oy: -72, ix: 76, iy: -34, arch: -10, thick: 23, color: '#090D16', outline: '#030407' },
    mouth: { kind: 'wide_joy', w: 64, curve: 14 },
    nose: 'dbz_wide',
    spread: 115,
    eyeY: 244,
    marks: ['todo_scar'],
  }),
  sukuna: spec({
    id: 'sukuna',
    series: 'jjk',
    temperament: 'menacing_villain',
    eye: { w: 79, h: 48, tiltOuter: -26, tiltInner: 14, archTop: 0.56, botCurve: 0.56, lashTop: 14.5, lashWing: 18, lowerLid: 6, crease: true, round: false, flatTop: true, innerHook: 15 },
    iris: { kind: 'crimson_demon', color: '#EF4444', rx: 26, ry: 29, pupilScale: 0.56, catchStyle: 'slash', glowRing: true },
    brow: { mode: 'villain_v', ox: -84, oy: -74, ix: 76, iy: -20, arch: -4, thick: 15, color: '#090C14', outline: '#030407' },
    mouth: { kind: 'buu_maniac', w: 66, curve: 18 },
    nose: 'sharp_blade',
    spread: 112,
    eyeY: 242,
    marks: ['sukuna_marks'],
  }),

  // ---------------- MY HERO ACADEMIA (9) ----------------
  deku: spec({
    id: 'deku',
    series: 'mha',
    temperament: 'hero_warm',
    eye: { w: 78, h: 70, tiltOuter: -2, tiltInner: -4, archTop: 1.24, botCurve: 1.12, lashTop: 15, lashWing: 6, lowerLid: 4.5, crease: true, round: true, flatTop: false, innerHook: 3 },
    iris: { kind: 'emerald_nen', color: '#16A34A', rx: 41, ry: 45, pupilScale: 1.0, catchStyle: 'twin' },
    brow: { mode: 'fluffy', ox: -72, oy: -82, ix: 68, iy: -64, arch: -16, thick: 15, color: '#16A34A', outline: '#052E16' },
    mouth: { kind: 'naruto_cheeky', w: 54, curve: 14 },
    nose: 'dot_soft',
    spread: 112,
    eyeY: 238,
    marks: ['freckles'],
  }),
  bakugo: spec({
    id: 'bakugo',
    series: 'mha',
    temperament: 'wild_maniac',
    eye: { w: 77, h: 49, tiltOuter: -32, tiltInner: 14, archTop: 0.58, botCurve: 0.58, lashTop: 14.5, lashWing: 16, lowerLid: 6, crease: true, round: false, flatTop: true, innerHook: 14 },
    iris: { kind: 'crimson_demon', color: '#DC2626', rx: 24, ry: 27, pupilScale: 0.65, catchStyle: 'single' },
    brow: { mode: 'spike', ox: -84, oy: -76, ix: 78, iy: -16, arch: -6, thick: 19, color: '#FACC15', outline: '#1E0F05' },
    mouth: { kind: 'buu_maniac', w: 62, curve: -2 },
    nose: 'dbz_wedge',
    spread: 110,
    eyeY: 244,
    marks: ['bakugo_glare'],
  }),
  todoroki: spec({
    id: 'todoroki',
    series: 'mha',
    temperament: 'stoic_cold',
    eye: { w: 74, h: 53, tiltOuter: -8, tiltInner: 4, archTop: 0.72, botCurve: 0.72, lashTop: 12.5, lashWing: 9, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 9 },
    iris: { kind: 'shonen_rich', leftColor: '#475569', rightColor: '#0EA5E9', color: '#0EA5E9', rx: 32, ry: 35, pupilScale: 0.88, catchStyle: 'twin' },
    brow: { mode: 'flat', ox: -72, oy: -66, ix: 68, iy: -50, arch: -3, thick: 13, color: '#E2E8F0', outline: '#334155' },
    mouth: { kind: 'poker_flat', w: 40, curve: -2 },
    nose: 'anime_v',
    spread: 112,
    eyeY: 242,
    marks: ['todoroki_burn'],
  }),
  allmight: spec({
    id: 'allmight',
    series: 'mha',
    temperament: 'hero_warm',
    eye: { w: 74, h: 54, tiltOuter: -10, tiltInner: 8, archTop: 0.7, botCurve: 0.65, lashTop: 14, lashWing: 6, lowerLid: 6, crease: false, round: false, flatTop: true, innerHook: 6 },
    iris: { kind: 'allmight_glow', color: '#38BDF8', sclera: '#090C14', rx: 18, ry: 20, pupilScale: 0.7, catchStyle: 'star', glowRing: true },
    brow: { mode: 'spike', ox: -84, oy: -76, ix: 76, iy: -28, arch: -14, thick: 22, color: '#FACC15', outline: '#1E0F05' },
    mouth: { kind: 'allmight_beaming', w: 80, curve: 18 },
    nose: 'dbz_wide',
    spread: 112,
    eyeY: 240,
    marks: ['allmight_shadow'],
  }),
  uraraka: spec({
    id: 'uraraka',
    series: 'mha',
    temperament: 'cheerful_goofy',
    eye: { w: 77, h: 72, tiltOuter: 6, tiltInner: -4, archTop: 1.32, botCurve: 1.18, lashTop: 14, lashWing: 8, lowerLid: 4, crease: true, round: true, flatTop: false, innerHook: 2 },
    iris: { kind: 'amber_fierce', color: '#92400E', rx: 43, ry: 48, pupilScale: 1.06, catchStyle: 'twin' },
    brow: { mode: 'arch', ox: -62, oy: -82, ix: 58, iy: -76, arch: -16, thick: 12, color: '#78350F', outline: '#270F02' },
    mouth: { kind: 'wide_joy', w: 48, curve: 18 },
    nose: 'round_button',
    spread: 114,
    eyeY: 238,
    blush: true,
  }),
  iida: spec({
    id: 'iida',
    series: 'mha',
    temperament: 'hero_fierce',
    eye: { w: 74, h: 48, tiltOuter: -12, tiltInner: 6, archTop: 0.6, botCurve: 0.56, lashTop: 12.5, lashWing: 6, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 8 },
    iris: { kind: 'sky_noble', color: '#1E3A8A', rx: 25, ry: 27, pupilScale: 0.85, catchStyle: 'single' },
    brow: { mode: 'flat', ox: -76, oy: -66, ix: 72, iy: -42, arch: -2, thick: 18, color: '#0F172A', outline: '#030407' },
    mouth: { kind: 'determined_set', w: 48, curve: -2 },
    nose: 'ridge_shadow',
    spread: 112,
    eyeY: 242,
    marks: ['quincy_glasses'],
  }),
  kirishima: spec({
    id: 'kirishima',
    series: 'mha',
    temperament: 'hero_fierce',
    eye: { w: 73, h: 55, tiltOuter: -18, tiltInner: 6, archTop: 0.84, botCurve: 0.72, lashTop: 13.5, lashWing: 9, lowerLid: 5, crease: true, round: false, flatTop: false, innerHook: 8 },
    iris: { kind: 'crimson_demon', color: '#DC2626', rx: 31, ry: 34, pupilScale: 0.9, catchStyle: 'single' },
    brow: { mode: 'spike', ox: -76, oy: -74, ix: 72, iy: -34, arch: -10, thick: 18, color: '#DC2626', outline: '#450A0A' },
    mouth: { kind: 'shark_teeth', w: 60, curve: 14 },
    nose: 'op_triangle',
    spread: 111,
    eyeY: 240,
    marks: ['kirishima_scar'],
  }),
  endeavor: spec({
    id: 'endeavor',
    series: 'mha',
    temperament: 'hero_fierce',
    eye: { w: 76, h: 46, tiltOuter: -22, tiltInner: 14, archTop: 0.5, botCurve: 0.5, lashTop: 14, lashWing: 10, lowerLid: 6, crease: true, round: false, flatTop: true, innerHook: 12 },
    iris: { kind: 'flame_ring', color: '#38BDF8', rx: 22, ry: 24, pupilScale: 0.72, catchStyle: 'single', glowRing: true },
    brow: { mode: 'flame', ox: -84, oy: -74, ix: 76, iy: -22, arch: -12, thick: 22, color: '#F97316', outline: '#7C2D12' },
    mouth: { kind: 'grim_scowl', w: 54, curve: -10 },
    nose: 'dbz_wide',
    spread: 114,
    eyeY: 245,
    marks: ['endeavor_flame_mask'],
  }),
  hawks: spec({
    id: 'hawks',
    series: 'mha',
    temperament: 'sly_jester',
    eye: { w: 78, h: 48, tiltOuter: -16, tiltInner: 8, archTop: 0.62, botCurve: 0.68, lashTop: 13.5, lashWing: 14, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 11 },
    iris: { kind: 'golden_hawk', color: '#F59E0B', rx: 28, ry: 31, pupilScale: 0.7, catchStyle: 'slash' },
    brow: { mode: 'notched', ox: -78, oy: -66, ix: 72, iy: -40, arch: -6, thick: 14, color: '#CA8A04', outline: '#422006' },
    mouth: { kind: 'half_smirk', w: 50, curve: 12 },
    nose: 'sharp_blade',
    spread: 113,
    eyeY: 243,
    marks: ['hawks_mark'],
  }),

  // ---------------- ATTACK ON TITAN (8) ----------------
  eren: spec({
    id: 'eren',
    series: 'aot',
    temperament: 'hero_fierce',
    eye: { w: 76, h: 58, tiltOuter: -14, tiltInner: 6, archTop: 0.88, botCurve: 0.8, lashTop: 13.5, lashWing: 10, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 9 },
    iris: { kind: 'emerald_nen', color: '#10B981', rx: 33, ry: 36, pupilScale: 0.82, catchStyle: 'twin' },
    brow: { mode: 'taper', ox: -76, oy: -68, ix: 72, iy: -34, arch: -8, thick: 16, color: '#271A11', outline: '#0F0A06' },
    mouth: { kind: 'dbz_firm', w: 46, curve: -4 },
    nose: 'ridge_shadow',
    spread: 111,
    eyeY: 242,
  }),
  mikasa: spec({
    id: 'mikasa',
    series: 'aot',
    temperament: 'stoic_cold',
    eye: { w: 75, h: 54, tiltOuter: -8, tiltInner: 2, archTop: 0.76, botCurve: 0.78, lashTop: 14, lashWing: 12, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 9 },
    iris: { kind: 'steel_sharp', color: '#334155', rx: 30, ry: 33, pupilScale: 0.84, catchStyle: 'twin' },
    brow: { mode: 'razor', ox: -72, oy: -66, ix: 68, iy: -50, arch: -5, thick: 12.5, color: '#090D16', outline: '#030408' },
    mouth: { kind: 'determined_set', w: 40, curve: -2 },
    nose: 'tiny_dash',
    spread: 112,
    eyeY: 242,
    marks: ['mikasa_cheek_scar'],
  }),
  armin: spec({
    id: 'armin',
    series: 'aot',
    temperament: 'gentle_kind',
    eye: { w: 76, h: 66, tiltOuter: 6, tiltInner: -4, archTop: 1.2, botCurve: 1.06, lashTop: 12.5, lashWing: 5, lowerLid: 3.5, crease: true, round: true, flatTop: false, innerHook: 3 },
    iris: { kind: 'sky_noble', color: '#0EA5E9', rx: 40, ry: 44, pupilScale: 1.0, catchStyle: 'twin' },
    brow: { mode: 'worry', ox: -66, oy: -70, ix: 62, iy: -80, arch: -10, thick: 11.5, color: '#EAB308', outline: '#422006' },
    mouth: { kind: 'soft_smile', w: 42, curve: 8 },
    nose: 'dot_soft',
    spread: 113,
    eyeY: 240,
    marks: ['armin_soft_blush'],
    blush: true,
  }),
  levi: spec({
    id: 'levi',
    series: 'aot',
    temperament: 'stoic_cold',
    eye: { w: 80, h: 39, tiltOuter: -6, tiltInner: 8, archTop: 0.38, botCurve: 0.56, lashTop: 14, lashWing: 12, lowerLid: 6.5, crease: true, round: false, flatTop: true, innerHook: 12 },
    iris: { kind: 'steel_sharp', color: '#1E293B', rx: 22, ry: 22, pupilScale: 0.72, catchStyle: 'none' },
    brow: { mode: 'flat', ox: -78, oy: -56, ix: 74, iy: -40, arch: -2, thick: 13.5, color: '#090C14', outline: '#030407' },
    mouth: { kind: 'grim_scowl', w: 38, curve: -6 },
    nose: 'ridge_shadow',
    spread: 114,
    eyeY: 246,
    marks: ['levi_undereye'],
  }),
  erwin: spec({
    id: 'erwin',
    series: 'aot',
    temperament: 'hero_fierce',
    eye: { w: 74, h: 49, tiltOuter: -10, tiltInner: 6, archTop: 0.6, botCurve: 0.58, lashTop: 12, lashWing: 8, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 9 },
    iris: { kind: 'sky_noble', color: '#0284C7', rx: 25, ry: 27, pupilScale: 0.8, catchStyle: 'single' },
    brow: { mode: 'caterpillar', ox: -82, oy: -72, ix: 76, iy: -38, arch: -10, thick: 25, color: '#FACC15', outline: '#1E0F05' },
    mouth: { kind: 'dbz_firm', w: 48, curve: -3 },
    nose: 'jojo_chisel',
    spread: 112,
    eyeY: 244,
    marks: ['erwin_brow_shadow'],
  }),
  reiner: spec({
    id: 'reiner',
    series: 'aot',
    temperament: 'hero_fierce',
    eye: { w: 74, h: 48, tiltOuter: 2, tiltInner: 6, archTop: 0.58, botCurve: 0.6, lashTop: 12.5, lashWing: 5, lowerLid: 5.5, crease: true, round: false, flatTop: true, innerHook: 8 },
    iris: { kind: 'amber_fierce', color: '#CA8A04', rx: 24, ry: 26, pupilScale: 0.82, catchStyle: 'single' },
    brow: { mode: 'flat', ox: -78, oy: -66, ix: 72, iy: -42, arch: -4, thick: 18, color: '#EAB308', outline: '#422006' },
    mouth: { kind: 'deep_frown', w: 48, curve: -8 },
    nose: 'dbz_wide',
    spread: 114,
    eyeY: 244,
    marks: ['reiner_jaw_line'],
  }),
  annie: spec({
    id: 'annie',
    series: 'aot',
    temperament: 'stoic_cold',
    eye: { w: 76, h: 52, tiltOuter: 4, tiltInner: 4, archTop: 0.62, botCurve: 0.72, lashTop: 13, lashWing: 10, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 8 },
    iris: { kind: 'ice_crystal', color: '#38BDF8', rx: 30, ry: 32, pupilScale: 0.72, catchStyle: 'single' },
    brow: { mode: 'flat', ox: -70, oy: -66, ix: 66, iy: -54, arch: -4, thick: 11, color: '#FDE047', outline: '#422006' },
    mouth: { kind: 'poker_flat', w: 38, curve: -4 },
    nose: 'op_triangle',
    spread: 113,
    eyeY: 244,
    marks: ['annie_nose_shade'],
  }),
  historia: spec({
    id: 'historia',
    series: 'aot',
    temperament: 'gentle_kind',
    eye: { w: 77, h: 68, tiltOuter: 2, tiltInner: -4, archTop: 1.26, botCurve: 1.12, lashTop: 14.5, lashWing: 12, lowerLid: 3.5, crease: true, round: true, flatTop: false, innerHook: 3 },
    iris: { kind: 'sky_noble', color: '#38BDF8', rx: 41, ry: 45, pupilScale: 1.0, catchStyle: 'twin' },
    brow: { mode: 'double_curve', ox: -64, oy: -82, ix: 60, iy: -76, arch: -14, thick: 10, color: '#FACC15', outline: '#422006' },
    mouth: { kind: 'gentle_curve', w: 42, curve: 14 },
    nose: 'dot_soft',
    spread: 112,
    eyeY: 238,
    marks: ['historia_lash'],
    blush: true,
  }),

  // ---------------- BLEACH (8) ----------------
  ichigo: spec({
    id: 'ichigo',
    series: 'bleach',
    temperament: 'hero_fierce',
    eye: { w: 78, h: 48, tiltOuter: -24, tiltInner: 12, archTop: 0.56, botCurve: 0.56, lashTop: 13.5, lashWing: 16, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 14 },
    iris: { kind: 'amber_fierce', color: '#D97706', rx: 26, ry: 29, pupilScale: 0.84, catchStyle: 'single' },
    brow: { mode: 'spike', ox: -80, oy: -68, ix: 74, iy: -26, arch: -5, thick: 16, color: '#F97316', outline: '#431407' },
    mouth: { kind: 'deep_frown', w: 50, curve: -9 },
    nose: 'sharp_blade',
    spread: 111,
    eyeY: 243,
  }),
  rukia: spec({
    id: 'rukia',
    series: 'bleach',
    temperament: 'stoic_cold',
    eye: { w: 74, h: 62, tiltOuter: -4, tiltInner: 0, archTop: 1.08, botCurve: 0.96, lashTop: 14, lashWing: 13, lowerLid: 3.5, crease: true, round: false, flatTop: false, innerHook: 5 },
    iris: { kind: 'violet_calm', color: '#4338CA', rx: 36, ry: 40, pupilScale: 0.94, catchStyle: 'twin' },
    brow: { mode: 'razor', ox: -68, oy: -76, ix: 64, iy: -64, arch: -8, thick: 10, color: '#090D16', outline: '#04060A' },
    mouth: { kind: 'determined_set', w: 40, curve: 1 },
    nose: 'tiny_dash',
    spread: 112,
    eyeY: 240,
    marks: ['rukia_lash_sharp'],
  }),
  renji: spec({
    id: 'renji',
    series: 'bleach',
    temperament: 'wild_maniac',
    eye: { w: 76, h: 51, tiltOuter: -22, tiltInner: 12, archTop: 0.62, botCurve: 0.6, lashTop: 13.5, lashWing: 12, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 11 },
    iris: { kind: 'amber_fierce', color: '#B45309', rx: 26, ry: 28, pupilScale: 0.8, catchStyle: 'single' },
    brow: { mode: 'spike', ox: -80, oy: -72, ix: 74, iy: -26, arch: -8, thick: 17, color: '#DC2626', outline: '#450A0A' },
    mouth: { kind: 'shark_teeth', w: 58, curve: 12 },
    nose: 'sharp_blade',
    spread: 112,
    eyeY: 244,
    marks: ['renji_tattoos'],
  }),
  byakuya: spec({
    id: 'byakuya',
    series: 'bleach',
    temperament: 'stoic_cold',
    eye: { w: 80, h: 46, tiltOuter: -16, tiltInner: 6, archTop: 0.56, botCurve: 0.66, lashTop: 13, lashWing: 16, lowerLid: 4, crease: true, round: false, flatTop: true, innerHook: 13 },
    iris: { kind: 'steel_sharp', color: '#334155', rx: 24, ry: 26, pupilScale: 0.78, catchStyle: 'single' },
    brow: { mode: 'razor', ox: -78, oy: -66, ix: 72, iy: -44, arch: -4, thick: 10.5, color: '#090D16', outline: '#04060A' },
    mouth: { kind: 'serene_closed', w: 40, curve: -2 },
    nose: 'sharp_blade',
    spread: 114,
    eyeY: 243,
  }),
  toshiro: spec({
    id: 'toshiro',
    series: 'bleach',
    temperament: 'cocky_prince',
    eye: { w: 75, h: 55, tiltOuter: -18, tiltInner: 6, archTop: 0.82, botCurve: 0.72, lashTop: 13, lashWing: 12, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 10 },
    iris: { kind: 'ice_crystal', color: '#0D9488', rx: 31, ry: 34, pupilScale: 0.84, catchStyle: 'twin' },
    brow: { mode: 'spike', ox: -74, oy: -68, ix: 70, iy: -34, arch: -4, thick: 12, color: '#E2E8F0', outline: '#334155' },
    mouth: { kind: 'determined_set', w: 42, curve: -4 },
    nose: 'tiny_dash',
    spread: 112,
    eyeY: 242,
  }),
  kenpachi: spec({
    id: 'kenpachi',
    series: 'bleach',
    temperament: 'wild_maniac',
    eye: { w: 78, h: 52, tiltOuter: -28, tiltInner: 14, archTop: 0.6, botCurve: 0.54, lashTop: 14.5, lashWing: 15, lowerLid: 6, crease: true, round: false, flatTop: true, innerHook: 14 },
    iris: { kind: 'hollow_gold', color: '#FACC15', rx: 21, ry: 24, pupilScale: 0.5, catchStyle: 'none', glowRing: true },
    brow: { mode: 'villain_v', ox: -84, oy: -74, ix: 76, iy: -18, arch: -6, thick: 19, color: '#090C14', outline: '#030407' },
    mouth: { kind: 'buu_maniac', w: 68, curve: 18 },
    nose: 'dbz_wide',
    spread: 112,
    eyeY: 244,
    marks: ['kenpachi_scar'],
  }),
  uryu: spec({
    id: 'uryu',
    series: 'bleach',
    temperament: 'sage_calm',
    eye: { w: 73, h: 50, tiltOuter: -8, tiltInner: 2, archTop: 0.66, botCurve: 0.68, lashTop: 12, lashWing: 9, lowerLid: 4, crease: true, round: false, flatTop: true, innerHook: 8 },
    iris: { kind: 'sky_noble', color: '#1E40AF', rx: 27, ry: 29, pupilScale: 0.86, catchStyle: 'single' },
    brow: { mode: 'razor', ox: -72, oy: -66, ix: 68, iy: -50, arch: -5, thick: 10.5, color: '#1E293B', outline: '#090C14' },
    mouth: { kind: 'half_smirk', w: 42, curve: 3 },
    nose: 'sharp_blade',
    spread: 113,
    eyeY: 242,
    marks: ['quincy_glasses'],
  }),
  aizen: spec({
    id: 'aizen',
    series: 'bleach',
    temperament: 'menacing_villain',
    eye: { w: 79, h: 48, tiltOuter: -12, tiltInner: 6, archTop: 0.56, botCurve: 0.72, lashTop: 12.5, lashWing: 15, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 12 },
    iris: { kind: 'amber_fierce', color: '#78350F', rx: 26, ry: 28, pupilScale: 0.72, catchStyle: 'single' },
    brow: { mode: 'double_curve', ox: -76, oy: -70, ix: 70, iy: -46, arch: -8, thick: 12, color: '#451A03', outline: '#1C0A02' },
    mouth: { kind: 'haughty_curve', w: 50, curve: 12 },
    nose: 'sharp_blade',
    spread: 113,
    eyeY: 243,
    marks: ['aizen_soft_shade'],
  }),

  // ---------------- HUNTER X HUNTER (6) ----------------
  gon: spec({
    id: 'gon',
    series: 'hxh',
    temperament: 'hero_warm',
    eye: { w: 76, h: 68, tiltOuter: -4, tiltInner: -2, archTop: 1.24, botCurve: 1.12, lashTop: 14, lashWing: 4, lowerLid: 4.5, crease: true, round: true, flatTop: false, innerHook: 2 },
    iris: { kind: 'emerald_nen', color: '#92400E', rx: 41, ry: 45, pupilScale: 1.05, catchStyle: 'twin' },
    brow: { mode: 'arch', ox: -70, oy: -82, ix: 66, iy: -66, arch: -16, thick: 15, color: '#090D16', outline: '#04060A' },
    mouth: { kind: 'wide_joy', w: 56, curve: 18 },
    nose: 'dot_soft',
    spread: 112,
    eyeY: 238,
    marks: ['gon_wide_shine'],
  }),
  killua: spec({
    id: 'killua',
    series: 'hxh',
    temperament: 'cocky_prince',
    eye: { w: 78, h: 55, tiltOuter: -16, tiltInner: 4, archTop: 0.78, botCurve: 0.82, lashTop: 13.5, lashWing: 15, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 11 },
    iris: { kind: 'cat_slit', color: '#2563EB', rx: 33, ry: 36, pupilScale: 0.88, catchStyle: 'twin' },
    brow: { mode: 'taper', ox: -76, oy: -70, ix: 70, iy: -48, arch: -8, thick: 12, color: '#E2E8F0', outline: '#334155' },
    mouth: { kind: 'cat_w', w: 50, curve: 10 },
    nose: 'tiny_dash',
    spread: 112,
    eyeY: 241,
    marks: ['killua_cat_edge'],
  }),
  kurapika: spec({
    id: 'kurapika',
    series: 'hxh',
    temperament: 'stoic_cold',
    eye: { w: 75, h: 56, tiltOuter: -10, tiltInner: 2, archTop: 0.86, botCurve: 0.82, lashTop: 13.5, lashWing: 12, lowerLid: 4, crease: true, round: false, flatTop: false, innerHook: 8 },
    iris: { kind: 'scarlet_kurta', color: '#DC2626', rx: 34, ry: 37, pupilScale: 0.82, catchStyle: 'ring', glowRing: true },
    brow: { mode: 'razor', ox: -72, oy: -72, ix: 68, iy: -50, arch: -8, thick: 11, color: '#FACC15', outline: '#422006' },
    mouth: { kind: 'determined_set', w: 42, curve: -2 },
    nose: 'tiny_dash',
    spread: 112,
    eyeY: 241,
    marks: ['kurapika_glow_hint'],
  }),
  leorio: spec({
    id: 'leorio',
    series: 'hxh',
    temperament: 'hero_warm',
    eye: { w: 72, h: 53, tiltOuter: -10, tiltInner: 4, archTop: 0.78, botCurve: 0.72, lashTop: 12.5, lashWing: 7, lowerLid: 4.5, crease: true, round: false, flatTop: false, innerHook: 6 },
    iris: { kind: 'obsidian', color: '#1E293B', rx: 24, ry: 27, pupilScale: 0.9, catchStyle: 'single' },
    brow: { mode: 'arch', ox: -74, oy: -72, ix: 70, iy: -50, arch: -12, thick: 16, color: '#0F172A', outline: '#04060A' },
    mouth: { kind: 'd_grin', w: 58, curve: 16 },
    nose: 'op_triangle',
    spread: 113,
    eyeY: 242,
    marks: ['leorio_glasses'],
  }),
  hisoka: spec({
    id: 'hisoka',
    series: 'hxh',
    temperament: 'sly_jester',
    eye: { w: 78, h: 48, tiltOuter: -22, tiltInner: 12, archTop: 0.62, botCurve: 0.7, lashTop: 13.5, lashWing: 18, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 14 },
    iris: { kind: 'cat_slit', color: '#F59E0B', rx: 26, ry: 29, pupilScale: 0.68, catchStyle: 'star', glowRing: true },
    brow: { mode: 'double_curve', ox: -80, oy: -82, ix: 72, iy: -48, arch: -18, thick: 12, color: '#EC4899', outline: '#4A044E' },
    mouth: { kind: 'haughty_curve', w: 62, curve: 20 },
    nose: 'sharp_blade',
    spread: 113,
    eyeY: 243,
    marks: ['hisoka_paint'],
  }),
  netero: spec({
    id: 'netero',
    series: 'hxh',
    temperament: 'sage_calm',
    eye: { w: 70, h: 38, tiltOuter: 8, tiltInner: 4, archTop: 0.4, botCurve: 0.52, lashTop: 11.5, lashWing: 6, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 5 },
    iris: { kind: 'obsidian', color: '#1E293B', rx: 18, ry: 18, pupilScale: 0.78, catchStyle: 'none' },
    brow: { mode: 'caterpillar', ox: -80, oy: -70, ix: 74, iy: -58, arch: -14, thick: 22, color: '#F8FAFC', outline: '#334155' },
    mouth: { kind: 'gentle_curve', w: 50, curve: 14 },
    nose: 'dbz_wide',
    spread: 113,
    eyeY: 246,
    marks: ['netero_wrinkles'],
  }),

  // ---------------- SOLO LEVELING (1) ----------------
  jinwoo: spec({
    id: 'jinwoo',
    series: 'sololeveling',
    temperament: 'stoic_cold',
    eye: { w: 80, h: 49, tiltOuter: -20, tiltInner: 10, archTop: 0.58, botCurve: 0.62, lashTop: 13.5, lashWing: 16, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 14 },
    iris: { kind: 'shadow_glow', color: '#60A5FA', rx: 28, ry: 31, pupilScale: 0.72, catchStyle: 'slash', glowRing: true },
    brow: { mode: 'razor', ox: -80, oy: -66, ix: 74, iy: -34, arch: -4, thick: 13, color: '#090D16', outline: '#030408' },
    mouth: { kind: 'sharp_smirk', w: 46, curve: 5 },
    nose: 'sharp_blade',
    spread: 112,
    eyeY: 242,
  }),

  // ---------------- ONE PUNCH MAN (3) ----------------
  saitama: spec({
    id: 'saitama',
    series: 'opm',
    temperament: 'deadpan',
    eye: { w: 66, h: 42, tiltOuter: 2, tiltInner: 2, archTop: 0.9, botCurve: 0.9, lashTop: 9.5, lashWing: 0, lowerLid: 7, crease: false, round: true, flatTop: false, innerHook: 0 },
    iris: { kind: 'deadpan_dot', color: '#090C14', rx: 10, ry: 10, pupilScale: 1, catchStyle: 'none' },
    brow: { mode: 'arch', ox: -62, oy: -68, ix: 58, iy: -64, arch: -10, thick: 9.5, color: '#090C14', outline: '#030408' },
    mouth: { kind: 'saitama_blank', w: 42, curve: 2 },
    nose: 'dot_soft',
    spread: 114,
    eyeY: 244,
    marks: ['saitama_cheek_line'],
  }),
  genos: spec({
    id: 'genos',
    series: 'opm',
    temperament: 'stoic_cold',
    eye: { w: 77, h: 49, tiltOuter: -18, tiltInner: 8, archTop: 0.58, botCurve: 0.6, lashTop: 13, lashWing: 14, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 12 },
    iris: { kind: 'hollow_gold', color: '#FACC15', sclera: '#0B0F18', rx: 24, ry: 26, pupilScale: 0.62, catchStyle: 'ring', glowRing: true },
    brow: { mode: 'spike', ox: -76, oy: -68, ix: 72, iy: -34, arch: -5, thick: 14, color: '#FACC15', outline: '#422006' },
    mouth: { kind: 'stoic_slash', w: 42, curve: -3 },
    nose: 'sharp_blade',
    spread: 112,
    eyeY: 243,
    marks: ['genos_metal_lines'],
  }),
  garou: spec({
    id: 'garou',
    series: 'opm',
    temperament: 'wild_maniac',
    eye: { w: 80, h: 47, tiltOuter: -28, tiltInner: 14, archTop: 0.54, botCurve: 0.56, lashTop: 14, lashWing: 18, lowerLid: 6, crease: true, round: false, flatTop: true, innerHook: 14 },
    iris: { kind: 'amber_fierce', color: '#F59E0B', rx: 24, ry: 26, pupilScale: 0.52, catchStyle: 'slash', glowRing: true },
    brow: { mode: 'villain_v', ox: -84, oy: -72, ix: 76, iy: -18, arch: -6, thick: 16, color: '#E2E8F0', outline: '#1E293B' },
    mouth: { kind: 'buu_maniac', w: 62, curve: 14 },
    nose: 'dbz_wedge',
    spread: 112,
    eyeY: 244,
    marks: ['garou_cheek_shadow'],
  }),

  // ---------------- CHAINSAW MAN (3) ----------------
  denji: spec({
    id: 'denji',
    series: 'chainsaw',
    temperament: 'wild_maniac',
    eye: { w: 74, h: 52, tiltOuter: 2, tiltInner: 6, archTop: 0.72, botCurve: 0.74, lashTop: 12.5, lashWing: 5, lowerLid: 6.5, crease: true, round: false, flatTop: true, innerHook: 7 },
    iris: { kind: 'amber_fierce', color: '#B45309', rx: 22, ry: 24, pupilScale: 0.68, catchStyle: 'single' },
    brow: { mode: 'arch', ox: -72, oy: -66, ix: 68, iy: -54, arch: -10, thick: 13.5, color: '#FACC15', outline: '#1E0F05' },
    mouth: { kind: 'shark_teeth', w: 60, curve: 16 },
    nose: 'dot_dark',
    spread: 112,
    eyeY: 244,
    marks: ['denji_tire_bags'],
  }),
  aki: spec({
    id: 'aki',
    series: 'chainsaw',
    temperament: 'stoic_cold',
    eye: { w: 76, h: 50, tiltOuter: -8, tiltInner: 4, archTop: 0.64, botCurve: 0.72, lashTop: 13, lashWing: 12, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 10 },
    iris: { kind: 'steel_sharp', color: '#1E3A8A', rx: 27, ry: 30, pupilScale: 0.8, catchStyle: 'single' },
    brow: { mode: 'flat', ox: -74, oy: -64, ix: 70, iy: -48, arch: -4, thick: 12, color: '#0F172A', outline: '#04060A' },
    mouth: { kind: 'serene_closed', w: 40, curve: -3 },
    nose: 'sharp_blade',
    spread: 113,
    eyeY: 243,
    marks: ['aki_top_shadow'],
  }),
  power: spec({
    id: 'power',
    series: 'chainsaw',
    temperament: 'wild_maniac',
    eye: { w: 76, h: 64, tiltOuter: -12, tiltInner: -2, archTop: 1.12, botCurve: 0.98, lashTop: 14.5, lashWing: 14, lowerLid: 4, crease: true, round: false, flatTop: false, innerHook: 6 },
    iris: { kind: 'power_cross', color: '#FACC15', rx: 38, ry: 42, pupilScale: 1.0, catchStyle: 'none', glowRing: true },
    brow: { mode: 'double_curve', ox: -74, oy: -82, ix: 68, iy: -62, arch: -14, thick: 13, color: '#FB7185', outline: '#4C0519' },
    mouth: { kind: 'demon_fang', w: 56, curve: 14, fang: 'both' },
    nose: 'dot_soft',
    spread: 112,
    eyeY: 239,
    marks: ['power_cheek_flush'],
  }),

  // ---------------- BLACK CLOVER (2) ----------------
  asta: spec({
    id: 'asta',
    series: 'blackclover',
    temperament: 'hero_warm',
    eye: { w: 77, h: 64, tiltOuter: -12, tiltInner: 2, archTop: 1.08, botCurve: 0.94, lashTop: 14.5, lashWing: 9, lowerLid: 5, crease: true, round: false, flatTop: false, innerHook: 7 },
    iris: { kind: 'emerald_nen', color: '#22C55E', rx: 38, ry: 42, pupilScale: 0.95, catchStyle: 'twin' },
    brow: { mode: 'spike', ox: -78, oy: -78, ix: 74, iy: -42, arch: -12, thick: 18, color: '#E2E8F0', outline: '#1E293B' },
    mouth: { kind: 'naruto_cheeky', w: 64, curve: 20 },
    nose: 'op_triangle',
    spread: 111,
    eyeY: 239,
    marks: ['asta_headband_shade'],
    headbandShade: true,
  }),
  yuno: spec({
    id: 'yuno',
    series: 'blackclover',
    temperament: 'stoic_cold',
    eye: { w: 76, h: 52, tiltOuter: -12, tiltInner: 4, archTop: 0.72, botCurve: 0.7, lashTop: 13, lashWing: 12, lowerLid: 4.5, crease: true, round: false, flatTop: true, innerHook: 10 },
    iris: { kind: 'amber_fierce', color: '#EAB308', rx: 32, ry: 35, pupilScale: 0.85, catchStyle: 'twin' },
    brow: { mode: 'razor', ox: -74, oy: -68, ix: 70, iy: -44, arch: -4, thick: 12, color: '#090D16', outline: '#04060A' },
    mouth: { kind: 'half_smirk', w: 42, curve: 2 },
    nose: 'sharp_blade',
    spread: 112,
    eyeY: 242,
    marks: ['yuno_calm_lash'],
  }),

  // ---------------- FULLMETAL ALCHEMIST (1) ----------------
  edward: spec({
    id: 'edward',
    series: 'fma',
    temperament: 'cocky_prince',
    eye: { w: 75, h: 58, tiltOuter: -14, tiltInner: 4, archTop: 0.9, botCurve: 0.8, lashTop: 13.5, lashWing: 10, lowerLid: 4.5, crease: true, round: false, flatTop: false, innerHook: 8 },
    iris: { kind: 'amber_fierce', color: '#F59E0B', rx: 35, ry: 39, pupilScale: 0.88, catchStyle: 'twin' },
    brow: { mode: 'taper', ox: -76, oy: -72, ix: 70, iy: -40, arch: -8, thick: 15, color: '#FACC15', outline: '#1E0F05' },
    mouth: { kind: 'cheeky_fang', w: 50, curve: 10, fang: 'left' },
    nose: 'anime_v',
    spread: 111,
    eyeY: 240,
    marks: ['edward_gold_shine'],
  }),

  // ---------------- YU YU HAKUSHO (1) ----------------
  yusuke: spec({
    id: 'yusuke',
    series: 'yuyu',
    temperament: 'cocky_prince',
    eye: { w: 76, h: 51, tiltOuter: -20, tiltInner: 10, archTop: 0.64, botCurve: 0.64, lashTop: 13.5, lashWing: 12, lowerLid: 5, crease: true, round: false, flatTop: true, innerHook: 11 },
    iris: { kind: 'obsidian', color: '#451A03', rx: 27, ry: 29, pupilScale: 0.88, catchStyle: 'single' },
    brow: { mode: 'spike', ox: -80, oy: -72, ix: 74, iy: -32, arch: -8, thick: 17, color: '#090D16', outline: '#030408' },
    mouth: { kind: 'sharp_smirk', w: 54, curve: 14 },
    nose: 'dbz_wedge',
    spread: 111,
    eyeY: 242,
    marks: ['yusuke_smug_shadow'],
  }),

  // ---------------- SAINT SEIYA (1) ----------------
  seiya: spec({
    id: 'seiya',
    series: 'saintseiya',
    temperament: 'hero_warm',
    eye: { w: 76, h: 63, tiltOuter: -12, tiltInner: 0, archTop: 1.08, botCurve: 0.9, lashTop: 14, lashWing: 11, lowerLid: 4.5, crease: true, round: false, flatTop: false, innerHook: 7 },
    iris: { kind: 'shonen_rich', color: '#78350F', rx: 38, ry: 42, pupilScale: 0.98, catchStyle: 'star' },
    brow: { mode: 'arch', ox: -76, oy: -76, ix: 72, iy: -50, arch: -14, thick: 16, color: '#451A03', outline: '#1C0A02' },
    mouth: { kind: 'dbz_firm', w: 50, curve: 8 },
    nose: 'anime_v',
    spread: 111,
    eyeY: 239,
    marks: ['seiya_hero_shine'],
  }),

  // ---------------- JOJO'S BIZARRE ADVENTURE (1) ----------------
  jotaro: spec({
    id: 'jotaro',
    series: 'jojo',
    temperament: 'stoic_cold',
    eye: { w: 80, h: 48, tiltOuter: -18, tiltInner: 12, archTop: 0.56, botCurve: 0.54, lashTop: 15.5, lashWing: 14, lowerLid: 6.5, crease: true, round: false, flatTop: true, innerHook: 14 },
    iris: { kind: 'ice_crystal', color: '#06B6D4', rx: 26, ry: 28, pupilScale: 0.78, catchStyle: 'slash' },
    brow: { mode: 'flat', ox: -84, oy: -66, ix: 76, iy: -26, arch: -4, thick: 22, color: '#090C14', outline: '#030407' },
    mouth: { kind: 'jojo_stern', w: 50, curve: -8 },
    nose: 'jojo_chisel',
    spread: 113,
    eyeY: 244,
    marks: ['jojo_cheek_lines'],
  }),
};

// ============================================================================
// STAGE / TRANSFORMATION-SPECIFIC FACE OVERRIDES (Toriyama, Kishimoto, Oda...)
// ============================================================================
function isDarkHair(hex?: string): boolean {
  if (!hex || !hex.startsWith('#')) return true;
  const raw = hex.slice(1);
  if (raw.length !== 6) return true;
  const r = parseInt(raw.slice(0, 2), 16);
  const g = parseInt(raw.slice(2, 4), 16);
  const b = parseInt(raw.slice(4, 6), 16);
  return r * 0.299 + g * 0.587 + b * 0.114 < 78;
}

export function resolveCharacterFaceSpec(
  charId: string,
  stageIndex: number,
  facialMark: string,
  eyeShape: string | undefined,
  hairColor: string | undefined
): CharacterFaceSpec {
  const id = (charId || 'goku').toLowerCase();
  const baseId = id === 'frieza' ? 'freezer' : id;
  const base = FACE_SPECS_109[baseId] || FACE_SPECS_109.goku;
  const lowHair = (hairColor || '').toLowerCase();
  const transformed = !isDarkHair(hairColor);
  const isBlond = /facc|fde0|fbbf|eab3|f59e/.test(lowHair);
  const isBlue = /00d4|38bd|2563|0ea5/.test(lowHair);
  const isWhite = /f8fa|e2e8|cbd5|f1f5/.test(lowHair);
  const isRed = /ff2e|ef44|dc26/.test(lowHair);
  const isGreen = /4ade|22c5|84cc/.test(lowHair);
  const isPurple = /a855|9333|c084/.test(lowHair);

  const browTint = (origColor: string, origOutline: string): { color: string; outline: string } => {
    if (isBlond) return { color: '#FACC15', outline: '#1E0F05' };
    if (isBlue) return { color: '#0EA5E9', outline: '#082F49' };
    if (isWhite) return { color: '#F1F5F9', outline: '#1E293B' };
    if (isRed) return { color: '#EF4444', outline: '#450A0A' };
    if (isGreen) return { color: '#4ADE80', outline: '#052E16' };
    if (isPurple) return { color: '#A855F7', outline: '#2E1065' };
    return { color: origColor, outline: origOutline };
  };

  // ---- Goku forms ----
  if (baseId === 'goku') {
    if (facialMark === 'no_brow_ssj3') {
      return {
        ...base,
        id: 'goku_ssj3',
        temperament: 'hero_fierce',
        eye: { ...base.eye, w: 78, h: 48, tiltOuter: -28, tiltInner: 14, archTop: 0.54, botCurve: 0.62, lashTop: 15, lashWing: 16, flatTop: true, innerHook: 14 },
        iris: { kind: 'dbz_solid', color: '#10B981', rx: 28, ry: 31, pupilScale: 0.72, catchStyle: 'single', glowRing: true },
        brow: { mode: 'ssj3_ridge', ox: -84, oy: -66, ix: 78, iy: -16, arch: 0, thick: 0, color: '#000000', outline: '#000000' },
        mouth: { kind: 'dbz_grit', w: 56, curve: -6 },
        eyeY: 248,
        marks: ['ssj3_brow_ridge'],
      };
    }
    if (eyeShape === 'cool' && !transformed) {
      // Ultra Instinct Sign
      return {
        ...base,
        id: 'goku_ui_sign',
        temperament: 'sage_calm',
        eye: { ...base.eye, w: 75, h: 52, tiltOuter: -24, tiltInner: 8, archTop: 0.66, botCurve: 0.68, lashTop: 13.5, lashWing: 12, flatTop: true, innerHook: 10 },
        iris: { kind: 'demon_glow', color: '#CBD5E1', rx: 27, ry: 30, pupilScale: 0.8, catchStyle: 'ring', glowRing: true },
        mouth: { kind: 'stoic_slash', w: 46, curve: -2 },
      };
    }
    if (!transformed) {
      if (eyeShape === 'fierce' && stageIndex > 0) {
        // Kaioken
        return {
          ...base,
          id: 'goku_kaioken',
          temperament: 'hero_fierce',
          eye: { ...base.eye, h: 54, tiltOuter: -28, tiltInner: 8, flatTop: true, lashTop: 14 },
          mouth: { kind: 'dbz_firm', w: 52, curve: -4 },
        };
      }
      return base;
    }
    const bt = browTint('#FACC15', '#1E0F05');
    return {
      ...base,
      id: isWhite ? 'goku_mui' : isBlue ? 'goku_ssb' : isRed ? 'goku_ssg' : 'goku_ssj',
      temperament: isWhite ? 'sage_calm' : 'hero_fierce',
      eye: { ...base.eye, w: 76, h: 52, tiltOuter: -30, tiltInner: 12, archTop: 0.64, botCurve: 0.62, lashTop: 14.5, lashWing: 15, flatTop: true, innerHook: 12 },
      iris: {
        kind: isWhite ? 'demon_glow' : 'dbz_solid',
        color: isWhite ? '#E2E8F0' : isBlue ? '#38BDF8' : isRed ? '#EF4444' : '#10B981',
        rx: 28,
        ry: 32,
        pupilScale: 0.78,
        catchStyle: 'single',
        glowRing: isWhite || isBlue || isRed,
      },
      brow: { mode: 'spike', ox: -82, oy: -66, ix: 76, iy: -20, arch: -6, thick: 20, color: bt.color, outline: bt.outline },
      mouth: { kind: isWhite ? 'stoic_slash' : isRed ? 'soft_smile' : 'dbz_firm', w: 50, curve: isRed ? 8 : -4 },
      eyeY: 242,
    };
  }

  // ---- Vegeta forms ----
  if (baseId === 'vegeta') {
    const marks = new Set<FaceMarkId>(base.marks || []);
    if (facialMark === 'majin_m') marks.add('majin_m');
    if (facialMark === 'no_brow_ssj3') {
      marks.add('ssj3_brow_ridge');
      return {
        ...base,
        id: 'vegeta_ego',
        temperament: 'wild_maniac',
        iris: { kind: 'demon_glow', color: '#C084FC', rx: 25, ry: 28, pupilScale: 0.6, catchStyle: 'slash', glowRing: true },
        brow: { mode: 'ssj3_ridge', ox: -84, oy: -68, ix: 76, iy: -16, arch: 0, thick: 0, color: '#000000', outline: '#000000' },
        mouth: { kind: 'buu_maniac', w: 58, curve: 12 },
        marks: Array.from(marks),
      };
    }
    if (stageIndex > 0 && transformed) {
      const bt = browTint('#FACC15', '#1E0F05');
      return {
        ...base,
        id: isBlue ? 'vegeta_ssb' : 'vegeta_ssj',
        iris: {
          kind: 'dbz_solid',
          color: isBlue ? '#38BDF8' : isRed ? '#EF4444' : '#10B981',
          rx: 26,
          ry: 29,
          pupilScale: 0.78,
          catchStyle: 'single',
          glowRing: isBlue,
        },
        brow: { ...base.brow, color: bt.color, outline: bt.outline },
        marks: Array.from(marks),
      };
    }
    return { ...base, marks: Array.from(marks) };
  }

  // ---- Majin Buu stages ----
  if (baseId === 'buu' && stageIndex > 0) {
    return {
      ...base,
      id: 'buu_evil',
      temperament: 'wild_maniac',
      eye: { w: 78, h: 48, tiltOuter: -28, tiltInner: 14, archTop: 0.54, botCurve: 0.58, lashTop: 14, lashWing: 14, lowerLid: 6, crease: true, round: false, flatTop: true, innerHook: 14 },
      iris: { kind: 'crimson_demon', color: '#EF4444', sclera: '#0F0718', rx: 21, ry: 23, pupilScale: 0.55, catchStyle: 'single', glowRing: true },
      brow: { mode: 'villain_v', ox: -80, oy: -70, ix: 74, iy: -18, arch: -4, thick: 17, color: '#701A75', outline: '#3B0764' },
      mouth: { kind: 'buu_maniac', w: 66, curve: 18 },
      marks: ['buu_cheeks'],
    };
  }

  // ---- Dynamic marks & iris upgrades for Naruto, Sasuke, Gohan, Trunks, Broly, etc. ----
  const marks = new Set<FaceMarkId>(base.marks || []);
  let iris = base.iris;
  let brow = base.brow;
  let specId = base.id;

  if (facialMark === 'sage_eyes') {
    marks.add('sage_eyeshadow');
    iris = { ...iris, kind: 'sage_bar', color: '#F59E0B', glowRing: true };
    specId = `${baseId}_sage`;
  }
  if (facialMark === 'kurama_whiskers') {
    marks.add('naruto_whiskers');
    const sixPaths = baseId === 'naruto' && (eyeShape === 'demon' || stageIndex >= 3);
    iris = {
      ...iris,
      kind: sixPaths ? 'sage_kurama' : 'kurama_slit',
      color: sixPaths ? '#FACC15' : '#EF4444',
      glowRing: true,
    };
    specId = sixPaths ? 'naruto_sixpaths' : `${baseId}_kurama`;
  }
  if (facialMark === 'sasuke_rinnegan') {
    marks.delete('itachi_tears');
    iris = { ...iris, kind: 'rinnegan_tomoe', leftColor: '#DC2626', rightColor: '#A78BFA', color: '#A78BFA', glowRing: true };
    specId = `${baseId}_rinnegan`;
  }
  if (facialMark === 'majin_m') marks.add('majin_m');
  if (facialMark === 'no_brow_ssj3') {
    marks.add('ssj3_brow_ridge');
    brow = { mode: 'ssj3_ridge', ox: -84, oy: -66, ix: 78, iy: -16, arch: 0, thick: 0, color: '#000000', outline: '#000000' };
  }
  if ((baseId === 'gohan' || baseId === 'trunks' || baseId === 'broly') && stageIndex > 0 && transformed) {
    const bt = browTint(brow.color, brow.outline);
    brow = { ...brow, color: bt.color, outline: bt.outline };
    iris = {
      ...iris,
      kind: 'dbz_solid',
      color: isRed ? '#EF4444' : isBlue ? '#38BDF8' : isGreen ? '#4ADE80' : isWhite ? '#F8FAFC' : '#10B981',
      glowRing: isRed || isWhite,
    };
    specId = `${baseId}_s${stageIndex}`;
  }

  return {
    ...base,
    id: specId,
    iris,
    brow,
    marks: marks.size > 0 ? Array.from(marks) : undefined,
  };
}
