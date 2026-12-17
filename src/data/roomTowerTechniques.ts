import type { ProjectileVisualStyle } from './roomVisualCatalog.ts';
import type { RunAttackLoadout, RunAttackSlot, RunTechniqueCandidate } from './movesets.ts';

export type TechPoseId =
  | 'kamehameha_cup_thrust'
  | 'twin_palm_cannon'
  | 'one_hand_cannon'
  | 'finger_beam_snap'
  | 'overhead_gather_orb'
  | 'rasengan_lunge'
  | 'chidori_sprint'
  | 'katana_iaijutsu'
  | 'twin_blade_x'
  | 'hand_seal_summon'
  | 'rapid_fist_barrage'
  | 'heavy_hook_slam'
  | 'bow_draw_arrow'
  | 'domain_mudra'
  | 'scythe_chain_whirl';

export type TechVisualPattern =
  | 'kamehameha_beam'
  | 'twin_rail_beam'
  | 'shadow_clones'
  | 'crescent_slash_wave'
  | 'cross_cleave_barrage'
  | 'spiral_sphere_rush'
  | 'lightning_piercer'
  | 'fist_flurry_cone'
  | 'dragon_helix_surge'
  | 'petal_storm_orbit'
  | 'void_domain_collapse'
  | 'meteor_sky_drop'
  | 'homing_barrage';

export type TechImpactKind =
  | 'kamehameha_flare'
  | 'clone_poof'
  | 'slash_cross'
  | 'black_void'
  | 'flame_pillar'
  | 'lightning_arc'
  | 'petal_scatter'
  | 'frost_shatter'
  | 'shock_dome'
  | 'dragon_flare';

export type TechSoundArch =
  | 'beam_wave'
  | 'blade_slash'
  | 'lightning_pierce'
  | 'spiral_vortex'
  | 'heavy_punch'
  | 'fire_flame'
  | 'kaioken_surge';

export interface RoomTowerTechniqueDef extends RunTechniqueCandidate {
  coreColor: string;
  poseId: TechPoseId;
  visualPattern: TechVisualPattern;
  impactKind: TechImpactKind;
  projStyle: ProjectileVisualStyle;
  soundArch: TechSoundArch;
  castSec: number;
  projCount: number;
  spreadRad: number;
  speedMult: number;
  radiusBonus: number;
  pierce: number;
  bounce: number;
  beamWidth: number;
  beamLength: number;
  cloneCount: number;
  aoeRadius: number;
  variantSeed: number;
}

type CompactTechTuple = readonly [
  id: string,
  name: string,
  anime: string,
  charId: string,
  styleTag: string,
  effect: string,
  dmgPct: number,
  accentColor: string,
  coreColor: string,
  poseId: TechPoseId,
  visualPattern: TechVisualPattern,
  impactKind: TechImpactKind,
  projStyle: ProjectileVisualStyle,
  soundArch: TechSoundArch,
  projCount: number,
  speedMult: number,
  pierce: number,
  bounce: number,
  beamWidth?: number,
  cloneCount?: number,
  aoeRadius?: number,
  castSec?: number
];

function hydrateTech(
  slot: RunAttackSlot,
  t: CompactTechTuple,
  index: number
): RoomTowerTechniqueDef {
  const defaultBeamW = slot === 'ultimate' ? 26 : slot === 'special' ? 18 : 11;
  const defaultAoe = slot === 'ultimate' ? 235 : slot === 'special' ? 120 : 0;
  const defaultCast =
    t[10] === 'kamehameha_beam' || t[9] === 'kamehameha_cup_thrust'
      ? slot === 'ultimate'
        ? 0.28
        : 0.16
      : t[10] === 'meteor_sky_drop'
      ? 0.42
      : slot === 'ultimate'
      ? 0.24
      : slot === 'special'
      ? 0.14
      : 0.06;
  return {
    id: t[0],
    slot,
    name: t[1],
    anime: t[2],
    charId: t[3],
    styleTag: t[4],
    effect: t[5],
    dmgPct: t[6],
    accentColor: t[7],
    coreColor: t[8],
    poseId: t[9],
    visualPattern: t[10],
    impactKind: t[11],
    projStyle: t[12],
    soundArch: t[13],
    projCount: t[14],
    spreadRad: t[14] > 1 ? 0.13 + (index % 5) * 0.025 : 0,
    speedMult: t[15],
    radiusBonus: slot === 'ultimate' ? 7 : slot === 'special' ? 3.5 : (index % 3) * 0.8,
    pierce: t[16],
    bounce: t[17],
    beamWidth: t[18] ?? defaultBeamW,
    beamLength: slot === 'ultimate' ? 420 : slot === 'special' ? 340 : 250,
    cloneCount: t[19] ?? (t[10] === 'shadow_clones' ? (slot === 'ultimate' ? 5 : slot === 'special' ? 3 : 2) : 0),
    aoeRadius: t[20] ?? defaultAoe,
    castSec: t[21] ?? defaultCast,
    variantSeed: index,
  };
}

// ============================================================================
// 54 TÉCNICAS ÚNICAS EN BÁSICO (ATAQUE 1)
// ============================================================================
const RAW_BASIC_TUPLES: CompactTechTuple[] = [
  ['b_rafaga_ki', 'Ráfaga de Ki Rápida', 'Dragon Ball', 'goku', 'Artes Marciales Ki', 'Proyectiles celestes ágiles en cadencia fluida', 102, '#38BDF8', '#E0F2FE', 'rapid_fist_barrage', 'homing_barrage', 'kamehameha_flare', 'ki_beam', 'beam_wave', 1, 1.08, 0, 0],
  ['b_golpe_meteoro', 'Golpe Meteoro Saiyan', 'Dragon Ball', 'goku', 'Combate Saiyan', 'Impacto frontal dorado con onda expansiva corta', 108, '#FACC15', '#FFFFFF', 'heavy_hook_slam', 'fist_flurry_cone', 'shock_dome', 'haki_fist', 'heavy_punch', 1, 1.02, 0, 0],
  ['b_canon_galick_pulso', 'Pulso Galick Violáceo', 'Dragon Ball', 'vegeta', 'Orgullo Príncipe', 'Descarga púrpura concentrada de alta velocidad', 106, '#A855F7', '#F3E8FF', 'one_hand_cannon', 'twin_rail_beam', 'kamehameha_flare', 'ki_beam', 'beam_wave', 1, 1.12, 1, 0, 10],
  ['b_death_beam_finger', 'Rayo Letal de Dedo', 'Dragon Ball', 'freezer', 'Emperador Cósmico', 'Láser perforante ultrafino desde el índice', 105, '#EC4899', '#FDF2F8', 'finger_beam_snap', 'lightning_piercer', 'lightning_arc', 'lightning_spear', 'lightning_pierce', 1, 1.24, 1, 0],
  ['b_corte_espada_z', 'Tajo Brillante del Futuro', 'Dragon Ball', 'trunks', 'Espadachín Ki', 'Media luna celeste afilada con alcance medio', 107, '#60A5FA', '#EFF6FF', 'katana_iaijutsu', 'crescent_slash_wave', 'slash_cross', 'sword_crescent', 'blade_slash', 1, 1.06, 1, 0],
  ['b_masenko_rapido', 'Pulso Masenko Dorado', 'Dragon Ball', 'gohan', 'Potencial Místico', 'Onda dorada lanzada sobre la frente con choque sónico', 104, '#FBBF24', '#FEF9C3', 'twin_palm_cannon', 'fist_flurry_cone', 'shock_dome', 'ki_beam', 'beam_wave', 2, 1.04, 0, 0],
  ['b_kunai_clone_slash', 'Finta Kage Bunshin', 'Naruto', 'naruto', 'Ninjutsu Sombra', 'Invoca un clon que embiste y lanza kunai táctico', 108, '#F97316', '#FFEDD5', 'hand_seal_summon', 'shadow_clones', 'clone_poof', 'shadow_dagger', 'blade_slash', 1, 1.1, 0, 0, 0, 2],
  ['b_rasengan_mini', 'Esfera Espiral Compacta', 'Naruto', 'naruto', 'Chakra Espiral', 'Orbe rotatorio de viento que empuja al impactar', 109, '#38BDF8', '#FFFFFF', 'rasengan_lunge', 'spiral_sphere_rush', 'shock_dome', 'rasengan_kunai', 'spiral_vortex', 1, 1.05, 0, 1],
  ['b_shuriken_chidori', 'Agujas Chidori Senbon', 'Naruto', 'sasuke', 'Rayo Uchiha', 'Descarga eléctrica lineal que atraviesa el frente', 106, '#60A5FA', '#E0F2FE', 'chidori_sprint', 'lightning_piercer', 'lightning_arc', 'lightning_spear', 'lightning_pierce', 2, 1.16, 1, 0],
  ['b_shuriken_cuervo', 'Lanzamiento Cuervo Ilusorio', 'Naruto', 'itachi', 'Genjutsu Carmesí', 'Abanico de proyectiles oscuros con estela de plumas', 105, '#EF4444', '#18181B', 'hand_seal_summon', 'petal_storm_orbit', 'petal_scatter', 'shadow_dagger', 'blade_slash', 2, 1.08, 0, 1],
  ['b_relampago_kunai', 'Destello Amarillo Kunai', 'Naruto', 'minato', 'Hiraishin Veloz', 'Kunai marcado de teletransporte a velocidad máxima', 104, '#FDE047', '#FFFFFF', 'chidori_sprint', 'lightning_piercer', 'lightning_arc', 'rasengan_kunai', 'lightning_pierce', 1, 1.28, 0, 1],
  ['b_loto_patada', 'Ráfaga Loto de Konoha', 'Naruto', 'rocklee', 'Taijutsu Puro', 'Onda de choque física verde con retroceso directo', 110, '#22C55E', '#DCFCE7', 'rapid_fist_barrage', 'fist_flurry_cone', 'shock_dome', 'haki_fist', 'heavy_punch', 2, 1.04, 0, 0],
  ['b_arena_balas', 'Balas de Arena Compacta', 'Naruto', 'gaara', 'Desierto Absoluto', 'Disparo mineral pesado con rebote en arena', 103, '#D97706', '#FEF3C7', 'one_hand_cannon', 'homing_barrage', 'shock_dome', 'meteor_orb', 'heavy_punch', 2, 0.98, 0, 1],
  ['b_gomu_pistol', 'Gomu Gomu no Pistol', 'One Piece', 'luffy', 'Goma Haki', 'Puñetazo elástico extendido de impacto seco', 109, '#FB7185', '#FFE4E6', 'heavy_hook_slam', 'fist_flurry_cone', 'shock_dome', 'haki_fist', 'heavy_punch', 1, 1.14, 0, 0],
  ['b_santoryu_ponto', '36 Pound Phoenix', 'One Piece', 'zoro', 'Santoryu', 'Tajo aéreo esmeralda que perfora en línea recta', 108, '#10B981', '#D1FAE5', 'katana_iaijutsu', 'crescent_slash_wave', 'slash_cross', 'sword_crescent', 'blade_slash', 1, 1.06, 1, 0],
  ['b_diable_shoot', 'Diable Jambe Spectre', 'One Piece', 'sanji', 'Pierna Negra', 'Patadas ardientes en abanico rápido', 106, '#FB923C', '#FEF08A', 'rapid_fist_barrage', 'fist_flurry_cone', 'flame_pillar', 'flame_arc', 'fire_flame', 2, 1.08, 0, 0],
  ['b_hiken_chispas', 'Puño de Fuego Corto', 'One Piece', 'ace', 'Mera Mera', 'Proyectil ígneo ardiente con estela volcánica', 107, '#F97316', '#FFFBEB', 'heavy_hook_slam', 'homing_barrage', 'flame_pillar', 'flame_arc', 'fire_flame', 1, 1.06, 0, 0],
  ['b_room_takt', 'Takt Cortante de Sala', 'One Piece', 'law', 'Ope Ope', 'Cortes espaciales cian que atraviesan coberturas', 106, '#2DD4BF', '#F0FDFA', 'finger_beam_snap', 'cross_cleave_barrage', 'slash_cross', 'sword_crescent', 'blade_slash', 1, 1.15, 1, 0],
  ['b_haki_griffin', 'Corte Haki de Gryphon', 'One Piece', 'shanks', 'Haki del Rey', 'Estocada carmesí con onda de presión imperial', 112, '#DC2626', '#FEE2E2', 'katana_iaijutsu', 'crescent_slash_wave', 'shock_dome', 'sword_crescent', 'kaioken_surge', 1, 1.09, 1, 0],
  ['b_aka_infinito', 'Pulso Azul Repulsivo', 'Jujutsu Kaisen', 'gojo', 'Infinito', 'Orbe azul de atracción espacial de alta precisión', 108, '#38BDF8', '#FFFFFF', 'domain_mudra', 'void_domain_collapse', 'black_void', 'meteor_orb', 'spiral_vortex', 1, 1.08, 0, 1],
  ['b_divergent_fist', 'Puño Divergente Maldito', 'Jujutsu Kaisen', 'yuji', 'Energía Maldita', 'Golpe doble con eco retardado azul celeste', 110, '#3B82F6', '#DBEAFE', 'heavy_hook_slam', 'fist_flurry_cone', 'shock_dome', 'haki_fist', 'heavy_punch', 2, 1.02, 0, 0],
  ['b_dismantle_cut', 'Desmantelar Lineal', 'Jujutsu Kaisen', 'sukuna', 'Santuario Maldito', 'Corte invisible instantáneo carmesí de doble filo', 111, '#EF4444', '#FECACA', 'twin_blade_x', 'cross_cleave_barrage', 'slash_cross', 'sword_crescent', 'blade_slash', 2, 1.18, 1, 0],
  ['b_perros_divinos', 'Zarpazo Perros de Sombra', 'Jujutsu Kaisen', 'megumi', 'Diez Sombras', 'Invoca sombras gemelas que muerden al objetivo', 106, '#6366F1', '#E0E7FF', 'hand_seal_summon', 'shadow_clones', 'clone_poof', 'shadow_dagger', 'blade_slash', 1, 1.1, 0, 0, 0, 2],
  ['b_espiral_rika', 'Lanza Maldita Rika', 'Jujutsu Kaisen', 'yuta', 'Katana Maldita', 'Corte violeta cargado con presencia espectral', 109, '#C084FC', '#FAF5FF', 'katana_iaijutsu', 'crescent_slash_wave', 'slash_cross', 'sword_crescent', 'blade_slash', 1, 1.08, 1, 0],
  ['b_agua_primer_corte', '1ª Postura: Tajo Superficie', 'Demon Slayer', 'tanjiro', 'Respiración Agua', 'Arco fluido azul cobalto de trazo limpio', 105, '#0EA5E9', '#E0F2FE', 'katana_iaijutsu', 'crescent_slash_wave', 'frost_shatter', 'sword_crescent', 'blade_slash', 1, 1.08, 1, 0],
  ['b_valse_solar', 'Vals del Dios del Fuego', 'Demon Slayer', 'tanjiro', 'Hinokami Kagura', 'Círculo llameante solar de corto enfriamiento', 109, '#F97316', '#FEF08A', 'scythe_chain_whirl', 'dragon_helix_surge', 'flame_pillar', 'flame_arc', 'fire_flame', 1, 1.06, 1, 0],
  ['b_rayo_destello', 'Destello del Relámpago Base', 'Demon Slayer', 'zenitsu', 'Respiración Rayo', 'Estocada eléctrica relámpago ultra veloz', 106, '#FACC15', '#FFFFFF', 'chidori_sprint', 'lightning_piercer', 'lightning_arc', 'lightning_spear', 'lightning_pierce', 1, 1.26, 1, 0],
  ['b_colmillo_bestia', '1er Colmillo: Perforar', 'Demon Slayer', 'inosuke', 'Respiración Bestia', 'Doble tajo dentado en X con impulso salvaje', 108, '#94A3B8', '#F8FAFC', 'twin_blade_x', 'cross_cleave_barrage', 'slash_cross', 'sword_crescent', 'blade_slash', 2, 1.05, 0, 0],
  ['b_flama_tigre', '2ª Postura: Cielo Ascendente', 'Demon Slayer', 'rengoku', 'Respiración Llama', 'Arco vertical incandescente con chispa de brasa', 110, '#FB923C', '#FEF3C7', 'katana_iaijutsu', 'crescent_slash_wave', 'flame_pillar', 'flame_arc', 'fire_flame', 1, 1.05, 1, 0],
  ['b_calma_acuatica', '4ª Postura: Golpe Marea', 'Demon Slayer', 'giyu', 'Respiración Agua', 'Triple corte sereno encadenado de agua', 106, '#38BDF8', '#F0F9FF', 'katana_iaijutsu', 'crescent_slash_wave', 'frost_shatter', 'sword_crescent', 'blade_slash', 2, 1.09, 0, 0],
  ['b_getsuga_corto', 'Estocada Lunar Zangetsu', 'Bleach', 'ichigo', 'Shinigami Hollow', 'Onda creciente negra-azul de filo directo', 108, '#38BDF8', '#0F172A', 'katana_iaijutsu', 'crescent_slash_wave', 'slash_cross', 'sword_crescent', 'blade_slash', 1, 1.1, 1, 0],
  ['b_senbon_petalos', 'Cuchillas Pétalo Inicial', 'Bleach', 'byakuya', 'Senbonzakura', 'Torrente de micro-hojas rosadas giratorias', 104, '#F472B6', '#FCE7F3', 'hand_seal_summon', 'petal_storm_orbit', 'petal_scatter', 'sword_crescent', 'blade_slash', 3, 1.12, 0, 1],
  ['b_cero_rapido', 'Bala Cero Carmesí', 'Bleach', 'ulquiorra', 'Espada Hollow', 'Disparo espiritual verde-carmesí de alta cadencia', 106, '#10B981', '#ECFEFF', 'finger_beam_snap', 'twin_rail_beam', 'kamehameha_flare', 'ki_beam', 'beam_wave', 1, 1.18, 0, 0, 10],
  ['b_sode_hielo', 'Danza de Hielo Blanco', 'Bleach', 'rukia', 'Hakka no Togame', 'Estela gélida cristalina que ralentiza al roce', 105, '#BAE6FD', '#FFFFFF', 'katana_iaijutsu', 'crescent_slash_wave', 'frost_shatter', 'sword_crescent', 'blade_slash', 1, 1.06, 0, 1],
  ['b_daga_monarca', 'Colmillo de Kasaka', 'Solo Leveling', 'jinwoo', 'Monarca Sombras', 'Lanzamiento de dagas gemelas violetas con sangrado oscuro', 109, '#8B5CF6', '#EDE9FE', 'twin_blade_x', 'shadow_clones', 'clone_poof', 'shadow_dagger', 'blade_slash', 2, 1.16, 0, 0, 0, 2],
  ['b_sombra_igris', 'Emboscada Soldado Sombra', 'Solo Leveling', 'jinwoo', 'Ejército Sombras', 'Un guerrero sombra surge y golpea en diagonal', 110, '#6366F1', '#1E1B4B', 'hand_seal_summon', 'shadow_clones', 'clone_poof', 'shadow_dagger', 'blade_slash', 1, 1.12, 0, 0, 0, 2],
  ['b_janken_piedra', 'Jajanken: Piedra Corta', 'Hunter x Hunter', 'gon', 'Nen Refuerzo', 'Puño dorado concentrado de gran empuje', 111, '#EAB308', '#FEF9C3', 'heavy_hook_slam', 'fist_flurry_cone', 'shock_dome', 'haki_fist', 'heavy_punch', 1, 1.02, 0, 0],
  ['b_yoyo_electrico', 'Chispa Kanmuru Relámpago', 'Hunter x Hunter', 'killua', 'Nen Transmutador', 'Arcos eléctricos veloces con rebote eléctrico', 105, '#7DD3FC', '#FFFFFF', 'chidori_sprint', 'lightning_piercer', 'lightning_arc', 'lightning_spear', 'lightning_pierce', 2, 1.22, 0, 1],
  ['b_goma_bungee', 'Carta Nen Cortante', 'Hunter x Hunter', 'hisoka', 'Goma Bungee', 'Naipes cortantes magenta que rebotan en muro', 104, '#EC4899', '#FDF2F8', 'finger_beam_snap', 'homing_barrage', 'petal_scatter', 'shadow_dagger', 'blade_slash', 2, 1.14, 0, 2],
  ['b_delaware_air', 'Delaware Air Flick', 'My Hero Academia', 'deku', 'One For All', 'Chasquido de dedo que dispara onda de aire esmeralda', 106, '#34D399', '#ECFDF5', 'finger_beam_snap', 'fist_flurry_cone', 'shock_dome', 'ki_beam', 'heavy_punch', 1, 1.15, 0, 0],
  ['b_ap_shot', 'AP Shot Concentrado', 'My Hero Academia', 'bakugo', 'Explosión Táctica', 'Disparo explosivo focalizado de chispa naranja', 108, '#FB923C', '#FFF7ED', 'one_hand_cannon', 'fist_flurry_cone', 'flame_pillar', 'flame_arc', 'fire_flame', 1, 1.12, 1, 0],
  ['b_mitad_hielo', 'Onda Escarcha Derecha', 'My Hero Academia', 'todoroki', 'Mitad Frío/Calor', 'Ráfaga de esquirlas glaciares de rango medio', 105, '#7DD3FC', '#F0F9FF', 'one_hand_cannon', 'crescent_slash_wave', 'frost_shatter', 'lightning_spear', 'blade_slash', 2, 1.08, 0, 0],
  ['b_odm_giro', 'Giro Relámpago ODM', 'Attack on Titan', 'levi', 'Cuerpo Exploración', 'Tajo doble giratorio con acero ultraduro', 110, '#94A3B8', '#FFFFFF', 'twin_blade_x', 'cross_cleave_barrage', 'slash_cross', 'sword_crescent', 'blade_slash', 2, 1.16, 0, 0],
  ['b_acero_mikasa', 'Estocada Acero Carmesí', 'Attack on Titan', 'mikasa', 'Ackerman', 'Embiste lineal con estela roja y corte limpio', 108, '#E11D48', '#FFE4E6', 'katana_iaijutsu', 'crescent_slash_wave', 'slash_cross', 'sword_crescent', 'blade_slash', 1, 1.14, 1, 0],
  ['b_antimagia_tajo', 'Tajo Antimagia Danma', 'Black Clover', 'asta', 'Grimorio 5 Hojas', 'Corte negro-carmesí que anula proyectiles débiles', 110, '#1E293B', '#EF4444', 'katana_iaijutsu', 'crescent_slash_wave', 'black_void', 'sword_crescent', 'blade_slash', 1, 1.06, 1, 0],
  ['b_espada_viento', 'Espada de Viento Céfiro', 'Black Clover', 'yuno', 'Grimorio 4 Hojas', 'Lanza esmeralda de viento veloz y perforante', 106, '#34D399', '#ECFDF5', 'katana_iaijutsu', 'lightning_piercer', 'shock_dome', 'lightning_spear', 'spiral_vortex', 1, 1.18, 1, 0],
  ['b_motosierra_corte', 'Sierra Carmesí Pochita', 'Chainsaw Man', 'denji', 'Demonio Motosierra', 'Ráfaga dentada brutal de sierra a corto-medio alcance', 111, '#F97316', '#FEF08A', 'twin_blade_x', 'cross_cleave_barrage', 'slash_cross', 'flame_arc', 'heavy_punch', 2, 1.05, 0, 0],
  ['b_zorro_kon', 'Mordida Espiritual Kon', 'Chainsaw Man', 'aki', 'Pacto Zorro', 'Clavo espiritual que corta en línea precisa', 105, '#38BDF8', '#E0F2FE', 'finger_beam_snap', 'crescent_slash_wave', 'slash_cross', 'sword_crescent', 'blade_slash', 1, 1.14, 1, 0],
  ['b_reigan_dedo', 'Reigan Básico de Espíritu', 'Yu Yu Hakusho', 'yusuke', 'Energía Astral', 'Disparo espiritual concentrado desde la punta del dedo', 107, '#38BDF8', '#FFFFFF', 'finger_beam_snap', 'twin_rail_beam', 'kamehameha_flare', 'ki_beam', 'beam_wave', 1, 1.18, 1, 0, 10],
  ['b_espada_reikai', 'Rei-Ken Corto', 'Yu Yu Hakusho', 'kuwabara', 'Espada Espiritual', 'Látigo luminoso naranja con arco ampliado', 106, '#FB923C', '#FEF3C7', 'katana_iaijutsu', 'crescent_slash_wave', 'shock_dome', 'sword_crescent', 'blade_slash', 1, 1.04, 1, 0],
  ['b_meteoros_pegaso', 'Meteoros de Pegaso', 'Saint Seiya', 'seiya', 'Cosmos Dorado', 'Triple ráfaga cósmica luminosa de puños estelares', 106, '#60A5FA', '#FFFFFF', 'rapid_fist_barrage', 'fist_flurry_cone', 'shock_dome', 'ki_beam', 'heavy_punch', 3, 1.16, 0, 0],
  ['b_polvo_diamantes', 'Destello Polvo Diamante', 'Saint Seiya', 'hyoga', 'Cosmos Glacial', 'Cristales helados veloces con estela azul ártica', 104, '#BAE6FD', '#FFFFFF', 'one_hand_cannon', 'crescent_slash_wave', 'frost_shatter', 'lightning_spear', 'spiral_vortex', 2, 1.12, 0, 1],
  ['b_pulso_psiquico', 'Onda Psíquica 45%', 'Mob Psycho 100', 'mob', 'Esper Puro', 'Proyectil telequinético neón que rebota al chocar', 105, '#A855F7', '#F5F3FF', 'domain_mudra', 'void_domain_collapse', 'black_void', 'meteor_orb', 'spiral_vortex', 1, 1.1, 0, 2],
  ['b_golpe_normal', 'Puño Normal Casual', 'One Punch Man', 'saitama', 'Fuerza Absoluta', 'Onda de presión de viento puro con alto retroceso', 114, '#FACC15', '#FFFFFF', 'heavy_hook_slam', 'fist_flurry_cone', 'shock_dome', 'haki_fist', 'heavy_punch', 1, 1.12, 1, 0],
];

// ============================================================================
// 54 TÉCNICAS ÚNICAS EN ESPECIAL (ATAQUE 2)
// ============================================================================
const RAW_SPECIAL_TUPLES: CompactTechTuple[] = [
  ['s_kamehameha', 'Kamehameha', 'Dragon Ball', 'goku', 'Escuela Tortuga', 'Carga con manos en copa a la cadera y dispara rayo celeste con núcleo blanco', 116, '#38BDF8', '#FFFFFF', 'kamehameha_cup_thrust', 'kamehameha_beam', 'kamehameha_flare', 'ki_beam', 'beam_wave', 1, 1.25, 4, 0, 20, 0, 95, 0.18],
  ['s_galick_ho', 'Cañón Galick', 'Dragon Ball', 'vegeta', 'Élite Saiyan', 'Haz púrpura concentrado de gran calibre que perfora filas', 115, '#A855F7', '#F3E8FF', 'one_hand_cannon', 'twin_rail_beam', 'kamehameha_flare', 'ki_beam', 'beam_wave', 1, 1.22, 4, 0, 19],
  ['s_makankosappo', 'Makankosappo Espiral', 'Dragon Ball', 'piccolo', 'Guerrero Namek', 'Rayo perforador dorado en hélice desde dos dedos', 118, '#FACC15', '#FEF08A', 'finger_beam_snap', 'twin_rail_beam', 'lightning_arc', 'lightning_spear', 'lightning_pierce', 1, 1.32, 5, 0, 14],
  ['s_kienzan', 'Kienzan Disco Mortal', 'Dragon Ball', 'krillin', 'Ki Cortante', 'Disco solar zumbante que atraviesa enemigos y rebota', 114, '#FDE047', '#FFFFFF', 'overhead_gather_orb', 'crescent_slash_wave', 'slash_cross', 'sword_crescent', 'spiral_vortex', 2, 1.16, 4, 1],
  ['s_burning_attack', 'Ataque Ardiente', 'Dragon Ball', 'trunks', 'Espadachín Futuro', 'Sellos rápidos seguidos de esfera explosiva solar', 115, '#F97316', '#FEF9C3', 'hand_seal_summon', 'dragon_helix_surge', 'flame_pillar', 'flame_arc', 'fire_flame', 2, 1.14, 2, 0],
  ['s_supernova_bolt', 'Bola Mortal Concentrada', 'Dragon Ball', 'freezer', 'Tirano Galáctico', 'Orbe escarlata comprimido que detona en plasma', 116, '#EC4899', '#FDF2F8', 'finger_beam_snap', 'meteor_sky_drop', 'flame_pillar', 'meteor_orb', 'fire_flame', 1, 1.06, 2, 0, 0, 0, 130],
  ['s_kage_bunshin_combo', 'Jutsu Multiclones de Sombra', 'Naruto', 'naruto', 'Hokage Naranja', 'Despliega 3 clones físicos que asaltan y explotan en humo', 117, '#F97316', '#FFEDD5', 'hand_seal_summon', 'shadow_clones', 'clone_poof', 'shadow_dagger', 'blade_slash', 1, 1.18, 1, 0, 0, 3, 110],
  ['s_oodama_rasengan', 'Odama Rasengan', 'Naruto', 'naruto', 'Sabio Sapo', 'Esfera gigante de viento rotatorio con impacto sísmico', 118, '#38BDF8', '#FFFFFF', 'rasengan_lunge', 'spiral_sphere_rush', 'shock_dome', 'rasengan_kunai', 'spiral_vortex', 1, 1.12, 2, 0, 0, 0, 135],
  ['s_chidori_lanza', 'Lanza Chidori Relámpago', 'Naruto', 'sasuke', 'Sharingan Eterno', 'Rayo eléctrico azul extendido que atraviesa y paraliza', 117, '#60A5FA', '#E0F2FE', 'chidori_sprint', 'lightning_piercer', 'lightning_arc', 'lightning_spear', 'lightning_pierce', 1, 1.3, 4, 0, 16],
  ['s_katon_dragon', 'Katon: Gran Dragón de Fuego', 'Naruto', 'sasuke', 'Clan Uchiha', 'Dragón de llamas serpenteante que incinera el trayecto', 115, '#EF4444', '#FEF08A', 'hand_seal_summon', 'dragon_helix_surge', 'flame_pillar', 'flame_arc', 'fire_flame', 1, 1.1, 3, 0],
  ['s_tsukuyomi_cuervos', 'Tormenta de Cuervos Tsukuyomi', 'Naruto', 'itachi', 'Akatsuki', 'Nube de clones ilusorios y cuervos carmesí perforantes', 116, '#DC2626', '#18181B', 'hand_seal_summon', 'petal_storm_orbit', 'clone_poof', 'shadow_dagger', 'blade_slash', 3, 1.15, 2, 1, 0, 2],
  ['s_hirashin_rasengan', 'Destello Hiraishin Rasengan', 'Naruto', 'minato', 'Relámpago Amarillo', 'Golpe teletransportado dorado con estallido espiral', 118, '#FACC15', '#FFFFFF', 'rasengan_lunge', 'lightning_piercer', 'lightning_arc', 'rasengan_kunai', 'lightning_pierce', 1, 1.32, 2, 0],
  ['s_ataud_arena', 'Marea Funeral de Arena', 'Naruto', 'gaara', 'Kazekage', 'Oleada pesada de arena trituradora con choque radial', 114, '#D97706', '#FEF3C7', 'domain_mudra', 'void_domain_collapse', 'shock_dome', 'meteor_orb', 'heavy_punch', 2, 1.0, 2, 0, 0, 0, 125],
  ['s_red_hawk', 'Gomu Gomu no Red Hawk', 'One Piece', 'luffy', 'Gear 2 Haki', 'Puño en llamas a velocidad sónica con detonación ígnea', 119, '#EF4444', '#FEF08A', 'heavy_hook_slam', 'dragon_helix_surge', 'flame_pillar', 'haki_fist', 'heavy_punch', 1, 1.24, 3, 0],
  ['s_oni_giri', 'Santoryu: Oni Giri', 'One Piece', 'zoro', 'Rey del Infierno', 'Triple corte demoníaco cruzado con aura verde oscura', 117, '#10B981', '#ECFDF5', 'twin_blade_x', 'cross_cleave_barrage', 'slash_cross', 'sword_crescent', 'blade_slash', 3, 1.22, 2, 0],
  ['s_ifrit_jambe', 'Ifrit Jambe: Boeuf Burst', 'One Piece', 'sanji', 'Llama Azul', 'Ráfaga de patadas de plasma azul con choque explosivo', 116, '#38BDF8', '#FFFFFF', 'rapid_fist_barrage', 'fist_flurry_cone', 'flame_pillar', 'flame_arc', 'fire_flame', 3, 1.18, 1, 0],
  ['s_hiken_puño', 'Puño de Fuego Hiken', 'One Piece', 'ace', 'Piratas Barbablanca', 'Columna horizontal de fuego ardiente de gran radio', 116, '#F97316', '#FFFBEB', 'kamehameha_cup_thrust', 'kamehameha_beam', 'flame_pillar', 'flame_arc', 'fire_flame', 1, 1.15, 3, 0, 22],
  ['s_gamma_knife', 'Bisturí Gamma', 'One Piece', 'law', 'Cirujano Muerte', 'Hoja de radiación verde que perfora defensas internas', 117, '#2DD4BF', '#ECFDF5', 'chidori_sprint', 'lightning_piercer', 'lightning_arc', 'sword_crescent', 'lightning_pierce', 1, 1.26, 4, 0],
  ['s_kamusari', 'Kamusari (Partida Divina)', 'One Piece', 'shanks', 'Yonko Pelirrojo', 'Tajo haki carmesí-negro masivo de largo alcance', 122, '#DC2626', '#18181B', 'katana_iaijutsu', 'crescent_slash_wave', 'dragon_flare', 'sword_crescent', 'kaioken_surge', 1, 1.24, 4, 0],
  ['s_aka_rojo', 'Ritual Inverso: Rojo', 'Jujutsu Kaisen', 'gojo', 'Seis Ojos', 'Esfera carmesí comprimida que explota con repulsión brutal', 120, '#EF4444', '#FFFFFF', 'finger_beam_snap', 'void_domain_collapse', 'shock_dome', 'meteor_orb', 'kaioken_surge', 1, 1.28, 3, 0, 0, 0, 140],
  ['s_destello_negro', 'Destello Negro (Kokusen)', 'Jujutsu Kaisen', 'yuji', 'Golpe Maldito', 'Impacto espacial distorsionado negro y carmesí al 2.5x visual', 121, '#DC2626', '#09090B', 'heavy_hook_slam', 'fist_flurry_cone', 'black_void', 'haki_fist', 'kaioken_surge', 1, 1.24, 2, 0],
  ['s_telarana_cleave', 'Telaraña Cortante (Hender)', 'Jujutsu Kaisen', 'sukuna', 'Rey Maldiciones', 'Malla de tajos cruzados rojos que desgarran el área', 119, '#EF4444', '#FECACA', 'twin_blade_x', 'cross_cleave_barrage', 'slash_cross', 'sword_crescent', 'blade_slash', 3, 1.22, 3, 0],
  ['s_nue_rayo', 'Invocación Nue: Descarga', 'Jujutsu Kaisen', 'megumi', 'Diez Sombras', 'Búho sombrío que barre con relámpagos violetas', 115, '#8B5CF6', '#FDE047', 'hand_seal_summon', 'shadow_clones', 'lightning_arc', 'lightning_spear', 'lightning_pierce', 2, 1.18, 2, 0, 0, 2],
  ['s_discurso_maldito', 'Discurso Maldito: ¡Explota!', 'Jujutsu Kaisen', 'yuta', 'Grado Especial', 'Onda sónica violeta que revienta enemigos al frente', 116, '#A855F7', '#F3E8FF', 'domain_mudra', 'void_domain_collapse', 'shock_dome', 'meteor_orb', 'beam_wave', 1, 1.18, 3, 0, 0, 0, 130],
  ['s_decima_agua', '10ª Postura: Dragón de Cambio', 'Demon Slayer', 'tanjiro', 'Cazador Demonios', 'Dragón de agua espiralado que gana fuerza al girar', 118, '#0EA5E9', '#E0F2FE', 'katana_iaijutsu', 'dragon_helix_surge', 'frost_shatter', 'sword_crescent', 'blade_slash', 1, 1.16, 4, 0],
  ['s_sol_llameante', 'Sol Abrazador Hinokami', 'Demon Slayer', 'tanjiro', 'Danza Solar', 'Tajo circular flameante que barre proyectiles enemigos', 117, '#F97316', '#FEF08A', 'scythe_chain_whirl', 'crescent_slash_wave', 'flame_pillar', 'flame_arc', 'fire_flame', 2, 1.14, 2, 0],
  ['s_destello_seis', 'Destello Relámpago x6', 'Demon Slayer', 'zenitsu', 'Respiración Rayo', 'Relámpagos en zigzag dorado que perforan en cadena', 118, '#FACC15', '#FFFFFF', 'chidori_sprint', 'lightning_piercer', 'lightning_arc', 'lightning_spear', 'lightning_pierce', 2, 1.34, 3, 1],
  ['s_rengoku_novena', '9ª Postura: Purgatorio', 'Demon Slayer', 'rengoku', 'Pilar de Llama', 'Embiste de dragón ígneo carmesí con estela de fuego', 120, '#EF4444', '#FEF08A', 'katana_iaijutsu', 'dragon_helix_surge', 'flame_pillar', 'flame_arc', 'fire_flame', 1, 1.24, 4, 0],
  ['s_nagi_calma', '11ª Postura: Calma Muerta', 'Demon Slayer', 'giyu', 'Pilar del Agua', 'Cortes imperceptibles celestes que anulan ataques cercanos', 116, '#38BDF8', '#FFFFFF', 'twin_blade_x', 'cross_cleave_barrage', 'frost_shatter', 'sword_crescent', 'blade_slash', 3, 1.25, 2, 0],
  ['s_partitura_sonido', '4ª Postura: Golpes Resonantes', 'Demon Slayer', 'tengen', 'Pilar del Sonido', 'Explosiones sonoras rítmicas de doble cuchilla dorada', 115, '#F59E0B', '#FEF3C7', 'twin_blade_x', 'fist_flurry_cone', 'flame_pillar', 'flame_arc', 'heavy_punch', 3, 1.15, 1, 0],
  ['s_getsuga_tensho', 'Getsuga Tensho Negro', 'Bleach', 'ichigo', 'Bankai Tensa', 'Gigantesca media luna negra con borde carmesí cortante', 119, '#EF4444', '#09090B', 'katana_iaijutsu', 'crescent_slash_wave', 'slash_cross', 'sword_crescent', 'blade_slash', 1, 1.22, 4, 0],
  ['s_senbonzakura_oleada', 'Oleada de Mil Cerezos', 'Bleach', 'byakuya', 'Capitán 6ª Div', 'Enjambre continuo de pétalos afilados que rebota', 116, '#F472B6', '#FCE7F3', 'hand_seal_summon', 'petal_storm_orbit', 'petal_scatter', 'sword_crescent', 'blade_slash', 3, 1.18, 2, 1],
  ['s_cero_oscuras', 'Cero Oscuras', 'Bleach', 'ulquiorra', 'Resurrección', 'Haz oscuro bordado en verde esmeralda de gran grosor', 119, '#10B981', '#09090B', 'one_hand_cannon', 'twin_rail_beam', 'black_void', 'ki_beam', 'beam_wave', 1, 1.26, 4, 0, 21],
  ['s_hyorinmaru_dragon', 'Dragón Glacial Hyorinmaru', 'Bleach', 'toshiro', 'Capitán 10ª Div', 'Dragón de hielo brillante que congela y atraviesa', 117, '#7DD3FC', '#FFFFFF', 'katana_iaijutsu', 'dragon_helix_surge', 'frost_shatter', 'lightning_spear', 'spiral_vortex', 1, 1.14, 3, 0],
  ['s_mutilacion_sombra', 'Mutilación Vital de Sombras', 'Solo Leveling', 'jinwoo', 'Asesino Sombras', '3 clones sombríos aparecen en triángulo y cortan al blanco', 119, '#8B5CF6', '#EDE9FE', 'hand_seal_summon', 'shadow_clones', 'clone_poof', 'shadow_dagger', 'blade_slash', 1, 1.22, 1, 0, 0, 3],
  ['s_aliento_kaisel', 'Carga de Igris y Sombras', 'Solo Leveling', 'jinwoo', 'Monarca Nocturno', 'Tajo caballeresco rojo-violeta seguido de sombras', 118, '#6366F1', '#EF4444', 'katana_iaijutsu', 'shadow_clones', 'slash_cross', 'sword_crescent', 'blade_slash', 2, 1.2, 2, 0, 0, 2],
  ['s_janken_tijeras', 'Jajanken: Tijeras Áureas', 'Hunter x Hunter', 'gon', 'Cazador Nen', 'Espada de aura dorada alargada con tajo penetrante', 115, '#FACC15', '#FFFFFF', 'katana_iaijutsu', 'crescent_slash_wave', 'slash_cross', 'sword_crescent', 'blade_slash', 1, 1.18, 4, 0],
  ['s_narukami_rayo', 'Narukami (Trueno Caído)', 'Hunter x Hunter', 'killua', 'Asesino Zoldyck', 'Descarga fulminante azul celeste desde arriba con arco', 117, '#38BDF8', '#FFFFFF', 'chidori_sprint', 'lightning_piercer', 'lightning_arc', 'lightning_spear', 'lightning_pierce', 2, 1.3, 3, 0],
  ['s_cadena_juicio', 'Cadena Dowsing Nen', 'Hunter x Hunter', 'kurapika', 'Ojos Escarlata', 'Latigazo dorado espiralado que aprisiona y golpea', 114, '#FBBF24', '#FEF9C3', 'scythe_chain_whirl', 'spiral_sphere_rush', 'shock_dome', 'lightning_spear', 'spiral_vortex', 2, 1.16, 2, 1],
  ['s_detroit_smash', 'Detroit Smash 100%', 'My Hero Academia', 'deku', 'Símbolo de Paz', 'Puñetazo huracanado esmeralda con rayos Full Cowl', 118, '#22C55E', '#DCFCE7', 'heavy_hook_slam', 'fist_flurry_cone', 'shock_dome', 'haki_fist', 'heavy_punch', 2, 1.18, 2, 0],
  ['s_howitzer_impact', 'Howitzer Impact Aéreo', 'My Hero Academia', 'bakugo', 'Rey Explosión', 'Tornillo ígneo giratorio que detona en gran onda térmica', 119, '#F97316', '#FEF08A', 'scythe_chain_whirl', 'dragon_helix_surge', 'flame_pillar', 'flame_arc', 'fire_flame', 1, 1.16, 2, 0, 0, 0, 145],
  ['s_muro_glacial', 'Glaciar Celestial Perforante', 'My Hero Academia', 'todoroki', 'Hielo y Fuego', 'Cordillera helada ascendente con ráfaga térmica', 116, '#7DD3FC', '#F97316', 'one_hand_cannon', 'crescent_slash_wave', 'frost_shatter', 'flame_arc', 'fire_flame', 2, 1.12, 3, 0],
  ['s_molino_Ackerman', 'Torbellino Letal Ackerman', 'Attack on Titan', 'levi', 'Capitán Escuadrón', 'Giro continuo de cuchillas gemelas en remolino mortal', 119, '#CBD5E1', '#FFFFFF', 'scythe_chain_whirl', 'cross_cleave_barrage', 'slash_cross', 'sword_crescent', 'blade_slash', 3, 1.24, 2, 0],
  ['s_lanza_trueno', 'Lanza Relámpago Doble', 'Attack on Titan', 'mikasa', 'Muralla María', 'Proyectiles explosivos guiados con detonación de impacto', 116, '#E11D48', '#FDE047', 'one_hand_cannon', 'homing_barrage', 'flame_pillar', 'lightning_spear', 'fire_flame', 2, 1.18, 1, 0],
  ['s_black_slash', 'Corte Negro Antimagia', 'Black Clover', 'asta', 'Toros Negros', 'Tajo perseguidor de energía negativa oscura-roja', 117, '#EF4444', '#09090B', 'katana_iaijutsu', 'crescent_slash_wave', 'black_void', 'sword_crescent', 'blade_slash', 1, 1.22, 3, 0],
  ['s_tormenta_silfo', 'Aliento de Espíritu Sylph', 'Black Clover', 'yuno', 'Amanecer Dorado', 'Rayo de viento esmeralda en espiral perforante', 116, '#34D399', '#ECFDF5', 'kamehameha_cup_thrust', 'kamehameha_beam', 'shock_dome', 'ki_beam', 'spiral_vortex', 1, 1.26, 4, 0, 18],
  ['s_corte_motosierra', 'Desgarro Motosierra Dual', 'Chainsaw Man', 'denji', 'Seguridad Pública', 'Embestida feroz con dobles sierras chispeantes', 118, '#FB7185', '#FEF08A', 'twin_blade_x', 'cross_cleave_barrage', 'flame_pillar', 'sword_crescent', 'heavy_punch', 2, 1.16, 2, 0],
  ['s_reigan_potente', 'Reigan Cargado', 'Yu Yu Hakusho', 'yusuke', 'Detective Astral', 'Haz celeste concentrado desde el dedo con estela eléctrica', 118, '#38BDF8', '#FFFFFF', 'finger_beam_snap', 'kamehameha_beam', 'kamehameha_flare', 'ki_beam', 'beam_wave', 1, 1.3, 4, 0, 17],
  ['s_jigen_to', 'Jigen-Tou Corta Dimensiones', 'Yu Yu Hakusho', 'kuwabara', 'Espada Dimensional', 'Corte que rasga el espacio en onda naranja-blanca', 116, '#F97316', '#FFFFFF', 'katana_iaijutsu', 'crescent_slash_wave', 'slash_cross', 'sword_crescent', 'blade_slash', 1, 1.14, 4, 0],
  ['s_cometa_pegaso', 'Cometa de Pegaso', 'Saint Seiya', 'seiya', 'Caballero Bronce', 'Cien meteoros comprimidos en un cometa azul fulgurante', 119, '#60A5FA', '#FFFFFF', 'heavy_hook_slam', 'spiral_sphere_rush', 'shock_dome', 'meteor_orb', 'kaioken_surge', 1, 1.24, 3, 0],
  ['s_ejecucion_aurora', 'Ejecución de Aurora', 'Saint Seiya', 'hyoga', 'Caballero Cisne', 'Rayo absoluto de cero grados con cristales fracturados', 117, '#7DD3FC', '#FFFFFF', 'twin_palm_cannon', 'kamehameha_beam', 'frost_shatter', 'ki_beam', 'beam_wave', 1, 1.2, 4, 0, 19],
  ['s_tormenta_psiquica', 'Vórtice Telequinético 80%', 'Mob Psycho 100', 'mob', 'Cien Por Ciento', 'Orbes gravitatorios violetas que aplastan en línea', 116, '#A855F7', '#F5F3FF', 'domain_mudra', 'void_domain_collapse', 'black_void', 'meteor_orb', 'spiral_vortex', 3, 1.12, 2, 1],
  ['s_puños_consecutivos', 'Puños Normales Consecutivos', 'One Punch Man', 'saitama', 'Héroe Calvo', 'Abanico veloz de impactos sónicos con onda expansiva', 120, '#FACC15', '#FFFFFF', 'rapid_fist_barrage', 'fist_flurry_cone', 'shock_dome', 'haki_fist', 'heavy_punch', 3, 1.24, 2, 0],
  ['s_flecha_fuga', 'Fuga: Flecha de Llama Abierta', 'Jujutsu Kaisen', 'sukuna', 'Cocina Infernal', 'Tensa arco de fuego blanco-naranja y lanza flecha devastadora', 121, '#F97316', '#FFFFFF', 'bow_draw_arrow', 'kamehameha_beam', 'flame_pillar', 'flame_arc', 'fire_flame', 1, 1.28, 4, 0, 18],
];

// ============================================================================
// 54 TÉCNICAS ÚNICAS EN DEFINITIVA (ATAQUE 3)
// ============================================================================
const RAW_ULTIMATE_TUPLES: CompactTechTuple[] = [
  ['u_super_kamehameha', 'Super Kamehameha', 'Dragon Ball', 'goku', 'Súper Saiyan', 'Doble copa en cadera + gigantesco rayo azul celeste con núcleo blanco y onda sísmica', 126, '#38BDF8', '#FFFFFF', 'kamehameha_cup_thrust', 'kamehameha_beam', 'kamehameha_flare', 'ki_beam', 'beam_wave', 1, 1.32, 8, 0, 32, 0, 260, 0.28],
  ['u_genkidama', 'Genkidama Universal', 'Dragon Ball', 'goku', 'Energía Vital', 'Eleva los brazos al cielo reuniendo esfera celeste monumental de área total', 128, '#38BDF8', '#FFFFFF', 'overhead_gather_orb', 'meteor_sky_drop', 'shock_dome', 'meteor_orb', 'kaioken_surge', 1, 0.96, 8, 0, 0, 0, 290, 0.5],
  ['u_final_flash', 'Resplandor Final (Final Flash)', 'Dragon Ball', 'vegeta', 'Orgullo Dorado', 'Abre brazos y converge enorme cañón dorado capaz de partir la arena', 127, '#FACC15', '#FFFFFF', 'twin_palm_cannon', 'twin_rail_beam', 'kamehameha_flare', 'ki_beam', 'beam_wave', 1, 1.3, 8, 0, 32, 0, 255, 0.28],
  ['u_golpe_dragon', 'Puño del Dragón Dorado', 'Dragon Ball', 'goku', 'SSJ3 Leyenda', 'Embestida de puño envuelto en un gigantesco dragón dorado de energía', 126, '#F59E0B', '#FEF9C3', 'heavy_hook_slam', 'dragon_helix_surge', 'dragon_flare', 'haki_fist', 'kaioken_surge', 1, 1.24, 6, 0, 0, 0, 250, 0.24],
  ['u_final_kamehameha', 'Final Kamehameha', 'Dragon Ball', 'vegito', 'Fusión Potara', 'Fusión definitiva de Final Flash y Kamehameha en rayo azul-oro masivo', 129, '#38BDF8', '#FACC15', 'kamehameha_cup_thrust', 'kamehameha_beam', 'kamehameha_flare', 'ki_beam', 'beam_wave', 1, 1.34, 9, 0, 34, 0, 275, 0.3],
  ['u_supernova_freezer', 'Supernova Imperial', 'Dragon Ball', 'freezer', 'Forma Dorada', 'Estrella solar gigante desde un dedo que arrasa el campo de batalla', 125, '#F97316', '#FFFFFF', 'overhead_gather_orb', 'meteor_sky_drop', 'flame_pillar', 'meteor_orb', 'fire_flame', 1, 1.0, 6, 0, 0, 0, 270, 0.42],
  ['u_father_son_kamehameha', 'Kamehameha Padre e Hijo', 'Dragon Ball', 'gohan', 'SSJ2 Desatado', 'Rayo celeste-blanco de un brazo con eco dorado imparable', 128, '#60A5FA', '#FFFFFF', 'one_hand_cannon', 'kamehameha_beam', 'kamehameha_flare', 'ki_beam', 'beam_wave', 1, 1.32, 8, 0, 30, 0, 265, 0.28],
  ['u_rasenshuriken', 'Fuuton: Rasenshuriken', 'Naruto', 'naruto', 'Modo Sabio', 'Lanza shuriken gigante de viento que explota en vórtice cortante', 126, '#38BDF8', '#FFFFFF', 'overhead_gather_orb', 'spiral_sphere_rush', 'slash_cross', 'rasengan_kunai', 'spiral_vortex', 1, 1.18, 6, 0, 0, 0, 265, 0.26],
  ['u_tajuu_kage_bunshin', 'Asalto Tajuu Kage Bunshin', 'Naruto', 'naruto', 'Hokage Uzumaki', 'Despliega 5 clones de sombra que rodean y asestan combo final en humo', 125, '#F97316', '#FEF08A', 'hand_seal_summon', 'shadow_clones', 'clone_poof', 'shadow_dagger', 'kaioken_surge', 1, 1.24, 4, 0, 0, 5, 250, 0.24],
  ['u_flecha_indra', 'Flecha de Indra Susanoo', 'Naruto', 'sasuke', 'Rinnegan Supremo', 'Tensa arco de rayo celestial violeta y dispara lanza eléctrica divina', 127, '#8B5CF6', '#E0E7FF', 'bow_draw_arrow', 'lightning_piercer', 'lightning_arc', 'lightning_spear', 'lightning_pierce', 1, 1.38, 8, 0, 26, 0, 255, 0.26],
  ['u_amaterasu_llamas', 'Infierno Amaterasu', 'Naruto', 'itachi', 'Mangekyo', 'Fuego negro eterno que incinera en vórtice violeta-carmesí', 124, '#7C3AED', '#09090B', 'domain_mudra', 'void_domain_collapse', 'flame_pillar', 'flame_arc', 'fire_flame', 3, 1.15, 5, 0, 0, 0, 255, 0.26],
  ['u_chibaku_tensei', 'Chibaku Tensei (Catástrofe)', 'Naruto', 'pain', 'Seis Caminos', 'Núcleo gravitatorio negro que colapsa rocas sobre los enemigos', 126, '#A855F7', '#09090B', 'overhead_gather_orb', 'meteor_sky_drop', 'black_void', 'meteor_orb', 'kaioken_surge', 1, 1.0, 6, 0, 0, 0, 280, 0.44],
  ['u_polilla_nocturna', 'Polilla Nocturna (8 Puertas)', 'Naruto', 'guy', 'Bestia Carmesí', 'Dragón de sangre llameante que distorsiona el espacio al impactar', 128, '#EF4444', '#FEF08A', 'heavy_hook_slam', 'dragon_helix_surge', 'dragon_flare', 'haki_fist', 'kaioken_surge', 1, 1.3, 6, 0, 0, 0, 260, 0.24],
  ['u_bajrang_gun', 'Gomu Gomu no Bajrang Gun', 'One Piece', 'luffy', 'Gear 5 Nika', 'Puño colosal blanco-dorado del tamaño del cielo que hunde la arena', 129, '#F8FAFC', '#FACC15', 'overhead_gather_orb', 'meteor_sky_drop', 'shock_dome', 'haki_fist', 'heavy_punch', 1, 0.98, 7, 0, 0, 0, 290, 0.44],
  ['u_asura_nueve_espadas', 'Kiki Kyutoryu: Asura Bakkei', 'One Piece', 'zoro', 'Rey del Infierno', 'Desata ilusión de 9 espadas con tajo esmeralda-negro devastador', 126, '#10B981', '#09090B', 'twin_blade_x', 'cross_cleave_barrage', 'slash_cross', 'sword_crescent', 'blade_slash', 3, 1.28, 6, 0, 0, 3, 255, 0.24],
  ['u_dai_enkai_entei', 'Dai Enkai: Entei (Emperador Sol)', 'One Piece', 'ace', 'Comandante 2ª', 'Sol de fuego colosal elevado sobre la arena con detonación nuclear', 126, '#F97316', '#FFFFFF', 'overhead_gather_orb', 'meteor_sky_drop', 'flame_pillar', 'flame_arc', 'fire_flame', 1, 1.02, 6, 0, 0, 0, 275, 0.4],
  ['u_puncture_wille', 'Puncture Wille (Despertar)', 'One Piece', 'law', 'Cirujano Supremo', 'Espada extendida que atraviesa el suelo con onda sísmica cian', 125, '#2DD4BF', '#FFFFFF', 'chidori_sprint', 'kamehameha_beam', 'lightning_arc', 'sword_crescent', 'lightning_pierce', 1, 1.28, 8, 0, 24, 0, 260, 0.26],
  ['u_bajar_kaido', 'Boro Breath Imperial', 'One Piece', 'kaido', 'Dragón Azul', 'Aliento dracónico incandescente continuo que arrasa en línea', 126, '#FB923C', '#FEF08A', 'kamehameha_cup_thrust', 'kamehameha_beam', 'dragon_flare', 'flame_arc', 'fire_flame', 1, 1.26, 7, 0, 30, 0, 260, 0.28],
  ['u_muryokusho', 'Expansión de Dominio: Vacío Inconmensurable', 'Jujutsu Kaisen', 'gojo', 'Infinito Absoluto', 'Sello de dedos que colapsa el espacio cósmico en parálisis total', 129, '#38BDF8', '#E0F2FE', 'domain_mudra', 'void_domain_collapse', 'black_void', 'meteor_orb', 'spiral_vortex', 1, 1.12, 8, 0, 0, 0, 295, 0.32],
  ['u_murasaki', 'Técnica Vacía: Púrpura (Murasaki)', 'Jujutsu Kaisen', 'gojo', 'Límite Infinito', 'Converge Azul y Rojo en esfera de borrado violeta gigante perforante', 128, '#A855F7', '#FFFFFF', 'finger_beam_snap', 'kamehameha_beam', 'black_void', 'meteor_orb', 'kaioken_surge', 1, 1.32, 9, 0, 30, 0, 265, 0.28],
  ['u_santuario_maldito', 'Expansión: Santuario Maldito', 'Jujutsu Kaisen', 'sukuna', 'Rey Maldiciones', 'Lluvia implacable de cientos de cortes carmesí en toda la sala', 129, '#EF4444', '#09090B', 'domain_mudra', 'cross_cleave_barrage', 'slash_cross', 'sword_crescent', 'blade_slash', 3, 1.32, 7, 0, 0, 0, 285, 0.28],
  ['u_kokusen_combo', 'Cadena Triple Destello Negro', 'Jujutsu Kaisen', 'yuji', 'Itadori Desatado', 'Tres impactos oscuros-carmesí encadenados con chispa espacial', 124, '#DC2626', '#09090B', 'rapid_fist_barrage', 'fist_flurry_cone', 'black_void', 'haki_fist', 'kaioken_surge', 3, 1.26, 4, 0, 0, 0, 240, 0.22],
  ['u_amor_autentico', 'Expansión: Amor Auténtico Mutuo', 'Jujutsu Kaisen', 'yuta', 'Rika Desatada', 'Campo de katanas luminosas con rayo puro de Rika', 126, '#C084FC', '#FFFFFF', 'domain_mudra', 'kamehameha_beam', 'petal_scatter', 'ki_beam', 'beam_wave', 1, 1.28, 7, 0, 28, 0, 260, 0.28],
  ['u_hinokami_dragon', 'Danza del Sol: Dragón Solar de Halo', 'Demon Slayer', 'tanjiro', 'Respiración Solar', 'Dragón de fuego brillante girando en halo cortante continuo', 127, '#F97316', '#FEF08A', 'katana_iaijutsu', 'dragon_helix_surge', 'dragon_flare', 'flame_arc', 'fire_flame', 1, 1.24, 7, 0, 0, 0, 265, 0.26],
  ['u_dios_fuego_trueno', '7ª Postura: Dios de Fuego y Trueno', 'Demon Slayer', 'zenitsu', 'Rayo Dorado', 'Dragón eléctrico dorado a velocidad relámpago absoluta', 127, '#FACC15', '#FFFFFF', 'chidori_sprint', 'lightning_piercer', 'lightning_arc', 'lightning_spear', 'lightning_pierce', 1, 1.44, 8, 0, 26, 0, 255, 0.22],
  ['u_rengoku_esencia', 'Esotérica: Purgatorio Infinito', 'Demon Slayer', 'rengoku', 'Llama Eterna', 'Embiste de fuego puro que alza pilares incandescentes al chocar', 126, '#EF4444', '#FEF08A', 'katana_iaijutsu', 'dragon_helix_surge', 'flame_pillar', 'flame_arc', 'fire_flame', 1, 1.24, 6, 0, 0, 0, 265, 0.26],
  ['u_luna_creciente', '16ª Postura: Arco Iris Lunar', 'Demon Slayer', 'kokushibo', 'Luna Superior 1', 'Oleada múltiple de lunas púrpuras con cuchillas caóticas', 126, '#A855F7', '#F3E8FF', 'scythe_chain_whirl', 'crescent_slash_wave', 'slash_cross', 'sword_crescent', 'blade_slash', 3, 1.24, 6, 0, 0, 0, 260, 0.24],
  ['u_mugetsu', 'Saigo no Getsuga: Mugetsu', 'Bleach', 'ichigo', 'Forma Final', 'Cuchilla negra absoluta que parte el cielo en dos con corte vertical', 129, '#1E293B', '#EF4444', 'katana_iaijutsu', 'crescent_slash_wave', 'black_void', 'sword_crescent', 'kaioken_surge', 1, 1.32, 9, 0, 0, 0, 275, 0.28],
  ['u_gran_rey_cero', 'Gran Rey Cero', 'Bleach', 'grimmjow', 'Espada Hollow', 'Rayo espacial celeste-azul que rasga la realidad en onda masiva', 126, '#38BDF8', '#FFFFFF', 'one_hand_cannon', 'kamehameha_beam', 'kamehameha_flare', 'ki_beam', 'beam_wave', 1, 1.3, 8, 0, 28, 0, 255, 0.26],
  ['u_senkei_senbonzakura', 'Bankai: Senkei Senbonzakura', 'Bleach', 'byakuya', 'Escena Asesina', 'Cúpula de mil espadas y pétalos rosados que convergen en masa', 125, '#F472B6', '#FFFFFF', 'domain_mudra', 'petal_storm_orbit', 'petal_scatter', 'sword_crescent', 'blade_slash', 3, 1.2, 5, 1, 0, 0, 265, 0.26],
  ['u_zanka_no_tachi', 'Bankai: Zanka no Tachi (Norte)', 'Bleach', 'yamamoto', 'Comandante Gotei', 'Corte solar de ceniza incandescente que vaporiza todo en línea', 128, '#F97316', '#FFFFFF', 'katana_iaijutsu', 'kamehameha_beam', 'flame_pillar', 'flame_arc', 'fire_flame', 1, 1.28, 8, 0, 28, 0, 270, 0.28],
  ['u_hakka_no_togame', 'Bankai: Hakka no Togame', 'Bleach', 'rukia', 'Niebla Blanca', 'Columna de cero absoluto blanca que cristaliza toda la arena', 124, '#E0F2FE', '#FFFFFF', 'domain_mudra', 'void_domain_collapse', 'frost_shatter', 'lightning_spear', 'spiral_vortex', 1, 1.1, 6, 0, 0, 0, 275, 0.3],
  ['u_arise_legion', '¡Surge! Legión de Sombras', 'Solo Leveling', 'jinwoo', 'Monarca Sombras', 'Convoca 5 guerreros sombra elite + aura violeta de mando total', 128, '#8B5CF6', '#1E1B4B', 'hand_seal_summon', 'shadow_clones', 'clone_poof', 'shadow_dagger', 'kaioken_surge', 1, 1.26, 4, 0, 0, 5, 275, 0.26],
  ['u_dominio_monarca', 'Dominio del Monarca: Mando', 'Solo Leveling', 'jinwoo', 'Rey de Sombras', 'Expande territorio oscuro potenciando ejército y destrozando escudos', 127, '#6366F1', '#EDE9FE', 'domain_mudra', 'void_domain_collapse', 'black_void', 'shadow_dagger', 'kaioken_surge', 2, 1.22, 6, 0, 0, 3, 280, 0.28],
  ['u_aliento_kamish', 'Ira de Kamish + Sombras', 'Solo Leveling', 'jinwoo', 'Dagas Kamish', 'Cortes dobles relámpago violeta en X con detonación dracónica', 126, '#A855F7', '#FDE047', 'twin_blade_x', 'dragon_helix_surge', 'dragon_flare', 'sword_crescent', 'blade_slash', 2, 1.28, 6, 0, 0, 2, 255, 0.24],
  ['u_janken_final', 'Jajanken Final Desatado', 'Hunter x Hunter', 'gon', 'Transformación', 'Puñetazo áureo colosal que erige un pilar dorado en el frente', 128, '#FACC15', '#FFFFFF', 'heavy_hook_slam', 'kamehameha_beam', 'shock_dome', 'haki_fist', 'kaioken_surge', 1, 1.26, 7, 0, 26, 0, 265, 0.26],
  ['u_kanmuru_juicio', 'Kanmuru: Tempestad Divina', 'Hunter x Hunter', 'killua', 'Velocidad Dios', 'Relámpagos blancos encadenados con golpes sónicos en serie', 125, '#7DD3FC', '#FFFFFF', 'chidori_sprint', 'lightning_piercer', 'lightning_arc', 'lightning_spear', 'lightning_pierce', 3, 1.38, 6, 1, 0, 0, 250, 0.22],
  ['u_mano_guanyin', '100-Tipo Guanyin Bodhisattva', 'Hunter x Hunter', 'netero', 'Presidente Nen', 'Miríada de palmas doradas seguido del Cero Hand destructivo', 129, '#FDE047', '#FFFFFF', 'twin_palm_cannon', 'kamehameha_beam', 'shock_dome', 'ki_beam', 'kaioken_surge', 1, 1.32, 8, 0, 30, 0, 275, 0.28],
  ['u_united_states_smash', 'United States of Smash', 'My Hero Academia', 'allmight', 'Símbolo de Paz', 'Tornado ascendente con impacto de puño que despeja toda la arena', 128, '#FACC15', '#FFFFFF', 'heavy_hook_slam', 'meteor_sky_drop', 'shock_dome', 'haki_fist', 'kaioken_surge', 1, 1.14, 7, 0, 0, 0, 285, 0.34],
  ['u_gearshift_smash', 'Gearshift: Quintuple Smash', 'My Hero Academia', 'deku', 'One For All 120%', 'Cadena de 5 puñetazos esmeralda sónicos con descarga negra', 126, '#22C55E', '#38BDF8', 'rapid_fist_barrage', 'fist_flurry_cone', 'shock_dome', 'haki_fist', 'heavy_punch', 3, 1.3, 5, 0, 0, 0, 250, 0.22],
  ['u_cluster_howitzer', 'Cluster Howitzer Explosion', 'My Hero Academia', 'bakugo', 'Dynamight', 'Explosiones en cadena de plasma blanco-naranja de radio masivo', 126, '#F97316', '#FFFFFF', 'scythe_chain_whirl', 'dragon_helix_surge', 'flame_pillar', 'flame_arc', 'fire_flame', 2, 1.22, 4, 0, 0, 0, 270, 0.24],
  ['u_prominence_burn', 'Prominence Burn / Phosphor', 'My Hero Academia', 'todoroki', 'Llama y Escarcha', 'Torrente combinado de fuego blanco y hielo azul en haz total', 125, '#FB923C', '#BAE6FD', 'twin_palm_cannon', 'kamehameha_beam', 'flame_pillar', 'flame_arc', 'fire_flame', 1, 1.24, 7, 0, 28, 0, 260, 0.26],
  ['u_furor_levi', 'Corte Relámpago vs Bestia', 'Attack on Titan', 'levi', 'Humanidad Más Fuerte', 'Espiral aérea ultrarrápida de tajos plateados y chispas', 126, '#E2E8F0', '#FFFFFF', 'twin_blade_x', 'cross_cleave_barrage', 'slash_cross', 'sword_crescent', 'blade_slash', 3, 1.34, 6, 0, 0, 0, 255, 0.22],
  ['u_divisor_negro', 'Black Divider Gigante', 'Black Clover', 'asta', 'Unión Demoníaca', 'Espada colosal negra-carmesí que barre todo el frente en arco', 127, '#EF4444', '#09090B', 'katana_iaijutsu', 'crescent_slash_wave', 'black_void', 'sword_crescent', 'kaioken_surge', 1, 1.24, 8, 0, 0, 0, 270, 0.26],
  ['s_u_spirit_of_boreas', 'Espíritu de Bóreas (Hacha Viento)', 'Black Clover', 'yuno', 'Saint Stage', 'Alabarda de viento esmeralda gigante con rayo perforante', 125, '#34D399', '#FFFFFF', 'katana_iaijutsu', 'kamehameha_beam', 'shock_dome', 'lightning_spear', 'spiral_vortex', 1, 1.28, 7, 0, 24, 0, 255, 0.24],
  ['u_pochita_hero', 'Héroe del Infierno: Motosierra Total', 'Chainsaw Man', 'denji', 'Demonio Negro', 'Cadenas de sierras ardientes que despedazan en torno al jugador', 126, '#EF4444', '#FEF08A', 'scythe_chain_whirl', 'cross_cleave_barrage', 'flame_pillar', 'sword_crescent', 'heavy_punch', 3, 1.24, 5, 0, 0, 0, 260, 0.24],
  ['u_reigan_mazoku', 'Reigan Demoníaco Total', 'Yu Yu Hakusho', 'yusuke', 'Despertar Mazoku', 'Cañón astral dorado-celeste disparado desde el dedo con cráter', 127, '#38BDF8', '#FACC15', 'finger_beam_snap', 'kamehameha_beam', 'kamehameha_flare', 'ki_beam', 'beam_wave', 1, 1.34, 8, 0, 28, 0, 265, 0.26],
  ['u_dragon_negro_hiei', 'Dragón de las Llamas Negras Mortales', 'Yu Yu Hakusho', 'hiei', 'Jagan', 'Gigantesco dragón de fuego negro-púrpura que consume todo a su paso', 128, '#7C3AED', '#09090B', 'one_hand_cannon', 'dragon_helix_surge', 'black_void', 'flame_arc', 'kaioken_surge', 1, 1.26, 8, 0, 0, 0, 270, 0.26],
  ['u_explosion_galactica', 'Explosión Galáctica (Galaxian)', 'Saint Seiya', 'saga', 'Caballero Géminis', 'Choque de planetas cósmicos dorados-violeta sobre toda la sala', 129, '#FACC15', '#A855F7', 'overhead_gather_orb', 'meteor_sky_drop', 'black_void', 'meteor_orb', 'kaioken_surge', 1, 1.05, 7, 0, 0, 0, 290, 0.42],
  ['u_excalibur_athena', 'Exclamación de Athena / Excalibur', 'Saint Seiya', 'seiya', 'Armadura Divina', 'Haz dorado divino de tres estrellas que purifica y destruye', 128, '#FDE047', '#FFFFFF', 'twin_palm_cannon', 'kamehameha_beam', 'kamehameha_flare', 'ki_beam', 'beam_wave', 1, 1.32, 8, 0, 30, 0, 270, 0.28],
  ['u_mob_100_unknown', '100% Explosión Telequinética', 'Mob Psycho 100', 'mob', '???%', 'Distorsión cósmica neón que levita e impacta toda la arena', 127, '#C084FC', '#FFFFFF', 'domain_mudra', 'void_domain_collapse', 'black_void', 'meteor_orb', 'kaioken_surge', 1, 1.15, 7, 0, 0, 0, 285, 0.3],
  ['u_golpe_serio', 'Serie Asesina: Golpe Serio', 'One Punch Man', 'saitama', 'Sin Límites', 'Partición atmosférica masiva que borra proyectiles y enemigos en línea', 130, '#FACC15', '#FFFFFF', 'heavy_hook_slam', 'kamehameha_beam', 'shock_dome', 'haki_fist', 'kaioken_surge', 1, 1.4, 10, 0, 34, 0, 285, 0.24],
  ['u_shishi_sonson_final', 'Shin Shishi Sonson Supremo', 'One Piece', 'zoro', 'Haki Avanzado', 'Relámpago de espada en desenfunde instantáneo de impacto letal', 125, '#22C55E', '#FFFFFF', 'katana_iaijutsu', 'lightning_piercer', 'slash_cross', 'sword_crescent', 'blade_slash', 1, 1.38, 7, 0, 22, 0, 245, 0.2],
  ['u_shinra_tensei', 'Shinra Tensei (Empuje Divino)', 'Naruto', 'pain', 'Rinnegan', 'Onda repulsiva esférica absoluta desde las palmas hacia toda la sala', 127, '#A855F7', '#FFFFFF', 'twin_palm_cannon', 'void_domain_collapse', 'shock_dome', 'meteor_orb', 'kaioken_surge', 1, 1.2, 7, 0, 0, 0, 290, 0.24],
];

export const BASIC_TECHNIQUES: RoomTowerTechniqueDef[] = RAW_BASIC_TUPLES.map((t, idx) =>
  hydrateTech('physical', t, idx)
);

export const SPECIAL_TECHNIQUES: RoomTowerTechniqueDef[] = RAW_SPECIAL_TUPLES.map((t, idx) =>
  hydrateTech('special', t, idx)
);

export const ULTIMATE_TECHNIQUES: RoomTowerTechniqueDef[] = RAW_ULTIMATE_TUPLES.map((t, idx) =>
  hydrateTech('ultimate', t, idx)
);

export const ALL_ROOM_TOWER_TECHNIQUES: RoomTowerTechniqueDef[] = [
  ...BASIC_TECHNIQUES,
  ...SPECIAL_TECHNIQUES,
  ...ULTIMATE_TECHNIQUES,
];

const TECH_BY_ID = new Map<string, RoomTowerTechniqueDef>(
  ALL_ROOM_TOWER_TECHNIQUES.map((t) => [t.id, t])
);

const TECH_BY_NAME = new Map<string, RoomTowerTechniqueDef>(
  ALL_ROOM_TOWER_TECHNIQUES.map((t) => [t.name.trim().toLowerCase(), t])
);

export function getRoomTowerTechniquesBySlot(slot: RunAttackSlot): RoomTowerTechniqueDef[] {
  if (slot === 'physical') return BASIC_TECHNIQUES;
  if (slot === 'special') return SPECIAL_TECHNIQUES;
  return ULTIMATE_TECHNIQUES;
}

export function resolveRoomTowerTechnique(
  candidateOrIdOrName?: RunTechniqueCandidate | string | null,
  slotHint?: RunAttackSlot
): RoomTowerTechniqueDef {
  if (candidateOrIdOrName && typeof candidateOrIdOrName === 'object') {
    const byId = TECH_BY_ID.get(candidateOrIdOrName.id);
    if (byId) return byId;
    const byName = TECH_BY_NAME.get(candidateOrIdOrName.name.trim().toLowerCase());
    if (byName) return byName;

    // Infer faithful choreography from move name/charId when a character native preset is used
    const n = candidateOrIdOrName.name.toLowerCase();
    const slot = slotHint || candidateOrIdOrName.slot;
    const pool = getRoomTowerTechniquesBySlot(slot);

    if (/kamehameha/i.test(n)) {
      return (
        TECH_BY_ID.get(slot === 'ultimate' ? 'u_super_kamehameha' : 's_kamehameha') || pool[0]
      );
    }
    if (/genkidama|spirit bomb/i.test(n)) {
      return TECH_BY_ID.get('u_genkidama') || pool[0];
    }
    if (/clon|bunshin|sombra|arise|surge/i.test(n)) {
      const cloneMatch = pool.find((t) => t.visualPattern === 'shadow_clones');
      if (cloneMatch) return cloneMatch;
    }
    if (/rasenshuriken|rasengan/i.test(n)) {
      const rasenMatch = pool.find((t) => t.visualPattern === 'spiral_sphere_rush');
      if (rasenMatch) return rasenMatch;
    }
    if (/chidori|raikiri|relámpago|rayo|trueno/i.test(n)) {
      const lightMatch = pool.find((t) => t.visualPattern === 'lightning_piercer');
      if (lightMatch) return lightMatch;
    }
    if (/getsuga|espada|corte|tajo|katana|respiraci|agua|luna|bankai/i.test(n)) {
      const slashMatch = pool.find(
        (t) =>
          t.charId === candidateOrIdOrName.charId ||
          t.visualPattern === 'crescent_slash_wave'
      );
      if (slashMatch) return slashMatch;
    }
    if (/murasaki|púrpura|vacío|infinito|dominio|santuario|amaterasu/i.test(n)) {
      const voidMatch = pool.find(
        (t) =>
          t.charId === candidateOrIdOrName.charId ||
          t.visualPattern === 'void_domain_collapse'
      );
      if (voidMatch) return voidMatch;
    }
    const charMatch = pool.find((t) => t.charId === candidateOrIdOrName.charId);
    if (charMatch) {
      return {
        ...charMatch,
        id: candidateOrIdOrName.id,
        name: candidateOrIdOrName.name,
        effect: candidateOrIdOrName.effect,
        dmgPct: candidateOrIdOrName.dmgPct,
        accentColor: candidateOrIdOrName.accentColor || charMatch.accentColor,
      };
    }
    return {
      ...pool[0],
      id: candidateOrIdOrName.id,
      name: candidateOrIdOrName.name,
      effect: candidateOrIdOrName.effect,
      dmgPct: candidateOrIdOrName.dmgPct,
      accentColor: candidateOrIdOrName.accentColor || pool[0].accentColor,
    };
  }

  if (typeof candidateOrIdOrName === 'string') {
    const byId = TECH_BY_ID.get(candidateOrIdOrName);
    if (byId) return byId;
    const byName = TECH_BY_NAME.get(candidateOrIdOrName.trim().toLowerCase());
    if (byName) return byName;
  }

  return getRoomTowerTechniquesBySlot(slotHint || 'physical')[0];
}

export function rollRoomTowerTechniques(
  slot: RunAttackSlot,
  count: number,
  excludeNames: string[] = []
): RoomTowerTechniqueDef[] {
  const pool = getRoomTowerTechniquesBySlot(slot);
  const blocked = new Set(excludeNames.map((n) => n.trim().toLowerCase()));
  const filtered = pool.filter((t) => !blocked.has(t.name.trim().toLowerCase()));
  const src = filtered.length >= count ? [...filtered] : [...pool];
  // Fisher-Yates partial shuffle for varied selection across all 54+ options
  for (let i = src.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = src[i];
    src[i] = src[j];
    src[j] = tmp;
  }
  return src.slice(0, count);
}

export function buildCatalogLoadoutPresets(
  charId: string,
  basePreset: RunAttackLoadout
): RunAttackLoadout[] {
  const nativeBasic = resolveRoomTowerTechnique(basePreset.physical, 'physical');
  const nativeSpecial = resolveRoomTowerTechnique(basePreset.special, 'special');
  const nativeUlt = resolveRoomTowerTechnique(basePreset.ultimate, 'ultimate');

  const preset1: RunAttackLoadout = {
    ...basePreset,
    physical: nativeBasic,
    special: nativeSpecial,
    ultimate: nativeUlt,
  };

  const kame = TECH_BY_ID.get('s_kamehameha') || SPECIAL_TECHNIQUES[0];
  const superKame = TECH_BY_ID.get('u_super_kamehameha') || ULTIMATE_TECHNIQUES[0];
  const bunshin = TECH_BY_ID.get('s_kage_bunshin_combo') || SPECIAL_TECHNIQUES[6];
  const arise = TECH_BY_ID.get('u_arise_legion') || ULTIMATE_TECHNIQUES[32];
  const getsugaB = TECH_BY_ID.get('b_getsuga_corto') || BASIC_TECHNIQUES[30];
  const mugetsu = TECH_BY_ID.get('u_mugetsu') || ULTIMATE_TECHNIQUES[27];
  const murasaki = TECH_BY_ID.get('u_murasaki') || ULTIMATE_TECHNIQUES[19];
  const kageBasic = TECH_BY_ID.get('b_kunai_clone_slash') || BASIC_TECHNIQUES[6];
  const hinokamiS = TECH_BY_ID.get('s_rengoku_novena') || SPECIAL_TECHNIQUES[27];

  const preset2: RunAttackLoadout = {
    setId: `catalog_kame_${charId}`,
    setLabel: 'Senda Kamehameha & Sombras',
    styleTag: 'Rayo Ki + Clones',
    accentColor: '#38BDF8',
    animeLabel: 'Dragon Ball · Naruto',
    physical: kageBasic,
    special: kame,
    ultimate: superKame,
  };

  const preset3: RunAttackLoadout = {
    setId: `catalog_blade_${charId}`,
    setLabel: 'Filo Espiritual & Vacío',
    styleTag: 'Katana + Dominio',
    accentColor: '#A855F7',
    animeLabel: 'Bleach · JJK · Solo Leveling',
    physical: getsugaB,
    special: charId === 'naruto' ? bunshin : hinokamiS,
    ultimate: charId === 'jinwoo' ? mugetsu : arise.id === nativeUlt.id ? murasaki : arise,
  };

  return [preset1, preset2, preset3];
}
