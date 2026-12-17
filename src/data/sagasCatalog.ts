export type SagaArenaBackdropKey =
  | 'konoha'
  | 'wastelands'
  | 'grandline'
  | 'wisteria'
  | 'domain'
  | 'stadium'
  | 'soulsociety'
  | 'monarch';

export type ArenaPropStyle =
  | 'konoha_trees'
  | 'desert_spires'
  | 'marine_fortress'
  | 'wisteria_lanterns'
  | 'domain_shrines'
  | 'tournament_lights'
  | 'soul_torii'
  | 'monarch_obelisks';

export interface SagaTierVisual {
  tierIndex: number; // 0..9 (Salas 1-10 .. 91-100)
  waveBand: number; // 0..19 (cambia sutilmente cada 5 salas)
  waveStart: number;
  waveEnd: number;
  title: string;
  modifierLabel: string;
  backdropKey: SagaArenaBackdropKey;
  propStyle: ArenaPropStyle;
  isTexturedFloor: boolean;
  tintOverlay: string;
  floorBase: string;
  floorAlt: string;
  wallTop: string;
  wallSide: string;
  horizonColor: string;
  ambientColor: string;
  keyLightColor: string;
  rimLightColor: string;
  moteColor: string;
  accentColor: string;
  portalColor: string;
  portalGlow: string;
  enemySpeedMult: number;
  projSpeedMult: number;
  hazardBias: 'balanced' | 'water' | 'lava' | 'stone';
}

export interface AnimeSagaDef {
  id: string;
  order: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  animeFocus: string;
  unlocksAfterSagaId: string | null;
  accentColor: string;
  secondaryColor: string;
  badgeIcon: string;
  enemyAnimePool: string[];
  bossRoster: string[]; // 10 bosses (for waves 10, 20, ..., 100)
  tierConfigs: Array<{
    title: string;
    modifierLabel: string;
    backdropKey: SagaArenaBackdropKey;
    accentColor: string;
    tintOverlay: string;
    hazardBias: 'balanced' | 'water' | 'lava' | 'stone';
  }>;
}

export const TOTAL_WAVES_PER_SAGA = 100;
export const SAGA_CHECKPOINTS = [26, 51, 76] as const;

export const ANIME_SAGAS: AnimeSagaDef[] = [
  {
    id: 'saga_01_konoha',
    order: 1,
    title: 'Saga 1 · Aldea de Konoha y Bosque',
    shortTitle: 'Konoha y Bosque',
    subtitle: 'Exámenes Chunin, Valle del Fin y Cuarta Guerra Ninja',
    animeFocus: 'Naruto',
    unlocksAfterSagaId: null,
    accentColor: '#22C55E',
    secondaryColor: '#F97316',
    badgeIcon: '🍃',
    enemyAnimePool: ['Naruto', 'Demon Slayer'],
    bossRoster: [
      'rocklee', 'gaara', 'sasuke', 'kakashi', 'itachi',
      'minato', 'obito', 'jiraiya', 'naruto', 'madara',
    ],
    tierConfigs: [
      { title: 'Puertas de Konoha', modifierLabel: 'Tramo 1 · Entrenamiento ninja', backdropKey: 'konoha', accentColor: '#4ADE80', tintOverlay: 'rgba(34,197,94,0.04)', hazardBias: 'balanced' },
      { title: 'Bosque de la Muerte', modifierLabel: 'Tramo 2 · Emboscadas veloces', backdropKey: 'konoha', accentColor: '#22C55E', tintOverlay: 'rgba(21,128,61,0.08)', hazardBias: 'water' },
      { title: 'Arena de los Exámenes', modifierLabel: 'Tramo 3 · +Proyectiles shuriken', backdropKey: 'wastelands', accentColor: '#F59E0B', tintOverlay: 'rgba(245,158,11,0.07)', hazardBias: 'stone' },
      { title: 'Río de la Cascada', modifierLabel: 'Tramo 4 · Corrientes y trampas', backdropKey: 'grandline', accentColor: '#38BDF8', tintOverlay: 'rgba(56,189,248,0.08)', hazardBias: 'water' },
      { title: 'Santuario Uchiha', modifierLabel: 'Tramo 5 · Genjutsu carmesí', backdropKey: 'domain', accentColor: '#EF4444', tintOverlay: 'rgba(239,68,68,0.10)', hazardBias: 'lava' },
      { title: 'Monte Myoboku', modifierLabel: 'Tramo 6 · Energía Sabia', backdropKey: 'konoha', accentColor: '#10B981', tintOverlay: 'rgba(16,185,129,0.09)', hazardBias: 'water' },
      { title: 'Guarida Akatsuki', modifierLabel: 'Tramo 7 · Lluvia y magma', backdropKey: 'wisteria', accentColor: '#F43F5E', tintOverlay: 'rgba(244,63,94,0.11)', hazardBias: 'lava' },
      { title: 'Ruinas del País del Fuego', modifierLabel: 'Tramo 8 · Cobertura densa', backdropKey: 'soulsociety', accentColor: '#F97316', tintOverlay: 'rgba(249,115,22,0.09)', hazardBias: 'stone' },
      { title: 'Frente de Alianza Shinobi', modifierLabel: 'Tramo 9 · Asalto de élite', backdropKey: 'wastelands', accentColor: '#EAB308', tintOverlay: 'rgba(234,179,8,0.11)', hazardBias: 'lava' },
      { title: 'Valle del Fin · Seis Caminos', modifierLabel: 'Tramo 10 · Madara 10x Final', backdropKey: 'monarch', accentColor: '#C084FC', tintOverlay: 'rgba(168,85,247,0.12)', hazardBias: 'lava' },
    ],
  },
  {
    id: 'saga_02_wastelands',
    order: 2,
    title: 'Saga 2 · Wastelands y Torneo Z',
    shortTitle: 'Wastelands y Torneo Z',
    subtitle: 'Tierras Áridas, Planeta Namek y Juegos de Cell',
    animeFocus: 'Dragon Ball',
    unlocksAfterSagaId: 'saga_01_konoha',
    accentColor: '#FACC15',
    secondaryColor: '#F97316',
    badgeIcon: '🐉',
    enemyAnimePool: ['Dragon Ball', 'One Punch Man'],
    bossRoster: [
      'vegeta', 'freezer', 'a17', 'cell', 'broly',
      'buu', 'hit', 'gohan', 'vegeta', 'cell',
    ],
    tierConfigs: [
      { title: 'Cañón Saiyajin', modifierLabel: 'Tramo 1 · Terreno árido', backdropKey: 'wastelands', accentColor: '#FACC15', tintOverlay: 'rgba(250,204,21,0.05)', hazardBias: 'stone' },
      { title: 'Páramos de Namek', modifierLabel: 'Tramo 2 · Ráfagas Ki', backdropKey: 'wastelands', accentColor: '#38BDF8', tintOverlay: 'rgba(56,189,248,0.08)', hazardBias: 'water' },
      { title: 'Meseta de Freezer', modifierLabel: 'Tramo 3 · Magma planetario', backdropKey: 'domain', accentColor: '#A855F7', tintOverlay: 'rgba(168,85,247,0.10)', hazardBias: 'lava' },
      { title: 'Laboratorio Androide', modifierLabel: 'Tramo 4 · Pilares tácticos', backdropKey: 'stadium', accentColor: '#22D3EE', tintOverlay: 'rgba(34,211,238,0.08)', hazardBias: 'stone' },
      { title: 'Arena de los Juegos de Cell', modifierLabel: 'Tramo 5 · Energía perfecta', backdropKey: 'wastelands', accentColor: '#22C55E', tintOverlay: 'rgba(34,197,94,0.09)', hazardBias: 'balanced' },
      { title: 'Templo Sagrado de Kami', modifierLabel: 'Tramo 6 · Gravedad aumentada', backdropKey: 'soulsociety', accentColor: '#FDE047', tintOverlay: 'rgba(253,224,71,0.08)', hazardBias: 'stone' },
      { title: 'Planeta Supremo Kaioshin', modifierLabel: 'Tramo 7 · Furia Majin', backdropKey: 'wisteria', accentColor: '#EC4899', tintOverlay: 'rgba(236,72,153,0.10)', hazardBias: 'lava' },
      { title: 'Arena Universo 6 vs 7', modifierLabel: 'Tramo 8 · Velocidad Dios', backdropKey: 'stadium', accentColor: '#3B82F6', tintOverlay: 'rgba(59,130,246,0.10)', hazardBias: 'stone' },
      { title: 'Cráter del Torneo del Poder', modifierLabel: 'Tramo 9 · Lava y choques', backdropKey: 'domain', accentColor: '#F97316', tintOverlay: 'rgba(249,115,22,0.11)', hazardBias: 'lava' },
      { title: 'Núcleo Ultra Instinto', modifierLabel: 'Tramo 10 · Ascenso Z 10x', backdropKey: 'monarch', accentColor: '#E2E8F0', tintOverlay: 'rgba(226,232,240,0.12)', hazardBias: 'lava' },
    ],
  },
  {
    id: 'saga_03_grandline',
    order: 3,
    title: 'Saga 3 · Grand Line y Marineford',
    shortTitle: 'Grand Line',
    subtitle: 'Mares del Nuevo Mundo, Onigashima y Haki Imperial',
    animeFocus: 'One Piece',
    unlocksAfterSagaId: 'saga_02_wastelands',
    accentColor: '#2DD4BF',
    secondaryColor: '#EF4444',
    badgeIcon: '🏴‍☠️',
    enemyAnimePool: ['One Piece', 'Naruto'],
    bossRoster: [
      'sanji', 'jinbe', 'ace', 'law', 'zoro',
      'shanks', 'luffy', 'ace', 'zoro', 'shanks',
    ],
    tierConfigs: [
      { title: 'Muelle del East Blue', modifierLabel: 'Tramo 1 · Olas costeras', backdropKey: 'grandline', accentColor: '#2DD4BF', tintOverlay: 'rgba(45,212,191,0.05)', hazardBias: 'water' },
      { title: 'Desierto de Arabasta', modifierLabel: 'Tramo 2 · Tormenta seca', backdropKey: 'wastelands', accentColor: '#F59E0B', tintOverlay: 'rgba(245,158,11,0.08)', hazardBias: 'stone' },
      { title: 'Enies Lobby Judicial', modifierLabel: 'Tramo 3 · Puente de acero', backdropKey: 'stadium', accentColor: '#38BDF8', tintOverlay: 'rgba(56,189,248,0.07)', hazardBias: 'water' },
      { title: 'Plaza de Marineford', modifierLabel: 'Tramo 4 · Caos naval', backdropKey: 'grandline', accentColor: '#0EA5E9', tintOverlay: 'rgba(14,165,233,0.10)', hazardBias: 'water' },
      { title: 'Coliseo Corrida', modifierLabel: 'Tramo 5 · Duelo de Haki', backdropKey: 'wastelands', accentColor: '#F97316', tintOverlay: 'rgba(249,115,22,0.08)', hazardBias: 'lava' },
      { title: 'Bosque Seductor', modifierLabel: 'Tramo 6 · Laberinto pirata', backdropKey: 'konoha', accentColor: '#EC4899', tintOverlay: 'rgba(236,72,153,0.09)', hazardBias: 'stone' },
      { title: 'Castillo de Wano', modifierLabel: 'Tramo 7 · Tajos samurái', backdropKey: 'soulsociety', accentColor: '#22C55E', tintOverlay: 'rgba(34,197,94,0.09)', hazardBias: 'stone' },
      { title: 'Cúpula de Onigashima', modifierLabel: 'Tramo 8 · Llamas de dragón', backdropKey: 'domain', accentColor: '#EF4444', tintOverlay: 'rgba(239,68,68,0.11)', hazardBias: 'lava' },
      { title: 'Mar Tormentoso del Nuevo Mundo', modifierLabel: 'Tramo 9 · Remolinos y magma', backdropKey: 'grandline', accentColor: '#38BDF8', tintOverlay: 'rgba(14,116,144,0.12)', hazardBias: 'water' },
      { title: 'Isla Final Laugh Tale', modifierLabel: 'Tramo 10 · Rey de los Piratas', backdropKey: 'monarch', accentColor: '#FACC15', tintOverlay: 'rgba(250,204,21,0.11)', hazardBias: 'lava' },
    ],
  },
  {
    id: 'saga_04_wisteria',
    order: 4,
    title: 'Saga 4 · Glicinias y Castillo Infinito',
    shortTitle: 'Castillo Infinito',
    subtitle: 'Respiraciones de Pilares y Lunas Demoníacas',
    animeFocus: 'Demon Slayer',
    unlocksAfterSagaId: 'saga_03_grandline',
    accentColor: '#F472B6',
    secondaryColor: '#A855F7',
    badgeIcon: '🦋',
    enemyAnimePool: ['Demon Slayer', 'Bleach'],
    bossRoster: [
      'inosuke', 'zenitsu', 'nezuko', 'giyu', 'shinobu',
      'rengoku', 'tengen', 'sanemi', 'gyomei', 'tanjiro',
    ],
    tierConfigs: [
      { title: 'Monte Fujikasane', modifierLabel: 'Tramo 1 · Flores de glicinia', backdropKey: 'wisteria', accentColor: '#C084FC', tintOverlay: 'rgba(192,132,252,0.06)', hazardBias: 'water' },
      { title: 'Pantano Nocturno', modifierLabel: 'Tramo 2 · Niebla cortante', backdropKey: 'konoha', accentColor: '#2DD4BF', tintOverlay: 'rgba(45,212,191,0.08)', hazardBias: 'water' },
      { title: 'Tren Infinito Ardiente', modifierLabel: 'Tramo 3 · Brasas de llama', backdropKey: 'domain', accentColor: '#F97316', tintOverlay: 'rgba(249,115,22,0.10)', hazardBias: 'lava' },
      { title: 'Distrito Nocturno', modifierLabel: 'Tramo 4 · Tajos sónicos', backdropKey: 'wisteria', accentColor: '#EC4899', tintOverlay: 'rgba(236,72,153,0.10)', hazardBias: 'balanced' },
      { title: 'Aldea de los Herreros', modifierLabel: 'Tramo 5 · Forja volcánica', backdropKey: 'domain', accentColor: '#EF4444', tintOverlay: 'rgba(239,68,68,0.10)', hazardBias: 'lava' },
      { title: 'Patio de los Pilares', modifierLabel: 'Tramo 6 · Disciplina total', backdropKey: 'soulsociety', accentColor: '#F8FAFC', tintOverlay: 'rgba(248,250,252,0.06)', hazardBias: 'stone' },
      { title: 'Salón Invertido Shoji', modifierLabel: 'Tramo 7 · Cuchillas en abanico', backdropKey: 'wisteria', accentColor: '#A855F7', tintOverlay: 'rgba(168,85,247,0.11)', hazardBias: 'stone' },
      { title: 'Pabellón de la Niebla', modifierLabel: 'Tramo 8 · Espejismos de agua', backdropKey: 'grandline', accentColor: '#38BDF8', tintOverlay: 'rgba(56,189,248,0.10)', hazardBias: 'water' },
      { title: 'Cámara de Sangre Demoníaca', modifierLabel: 'Tramo 9 · Lava y cortes', backdropKey: 'domain', accentColor: '#DC2626', tintOverlay: 'rgba(220,38,38,0.12)', hazardBias: 'lava' },
      { title: 'Alba Solar Definitiva', modifierLabel: 'Tramo 10 · Danza del Sol 10x', backdropKey: 'monarch', accentColor: '#FACC15', tintOverlay: 'rgba(250,204,21,0.11)', hazardBias: 'lava' },
    ],
  },
  {
    id: 'saga_05_shibuya',
    order: 5,
    title: 'Saga 5 · Relicario de Shibuya',
    shortTitle: 'Dominio Shibuya',
    subtitle: 'Energía Maldita, Seis Ojos y Expansión de Dominio',
    animeFocus: 'Jujutsu Kaisen',
    unlocksAfterSagaId: 'saga_04_wisteria',
    accentColor: '#EF4444',
    secondaryColor: '#38BDF8',
    badgeIcon: '⛩️',
    enemyAnimePool: ['Jujutsu Kaisen', 'Chainsaw Man'],
    bossRoster: [
      'nobara', 'megumi', 'nanami', 'maki', 'todo',
      'yuji', 'yuta', 'gojo', 'sukuna', 'sukuna',
    ],
    tierConfigs: [
      { title: 'Patio Colegio Jujutsu', modifierLabel: 'Tramo 1 · Barrera de velo', backdropKey: 'soulsociety', accentColor: '#38BDF8', tintOverlay: 'rgba(56,189,248,0.06)', hazardBias: 'stone' },
      { title: 'Estación Subterránea B5', modifierLabel: 'Tramo 2 · Columnas densas', backdropKey: 'stadium', accentColor: '#60A5FA', tintOverlay: 'rgba(96,165,250,0.08)', hazardBias: 'stone' },
      { title: 'Santuario Maldito', modifierLabel: 'Tramo 3 · Magma maldito', backdropKey: 'domain', accentColor: '#EF4444', tintOverlay: 'rgba(239,68,68,0.10)', hazardBias: 'lava' },
      { title: 'Jardín Diez Sombras', modifierLabel: 'Tramo 4 · Aguas oscuras', backdropKey: 'wisteria', accentColor: '#8B5CF6', tintOverlay: 'rgba(139,92,246,0.10)', hazardBias: 'water' },
      { title: 'Arena Destello Oscuro', modifierLabel: 'Tramo 5 · Críticos elevados', backdropKey: 'domain', accentColor: '#DC2626', tintOverlay: 'rgba(220,38,38,0.11)', hazardBias: 'lava' },
      { title: 'Colonia Sendai', modifierLabel: 'Tramo 6 · Duelos especiales', backdropKey: 'wastelands', accentColor: '#F59E0B', tintOverlay: 'rgba(245,158,11,0.09)', hazardBias: 'stone' },
      { title: 'Tumba de la Estrella', modifierLabel: 'Tramo 7 · Ráfagas inversas', backdropKey: 'monarch', accentColor: '#A855F7', tintOverlay: 'rgba(168,85,247,0.11)', hazardBias: 'balanced' },
      { title: 'Vacío Azul y Rojo', modifierLabel: 'Tramo 8 · Gravedad infinita', backdropKey: 'stadium', accentColor: '#38BDF8', tintOverlay: 'rgba(56,189,248,0.11)', hazardBias: 'water' },
      { title: 'Shinjuku Devastado', modifierLabel: 'Tramo 9 · Cortes invisibles', backdropKey: 'domain', accentColor: '#F43F5E', tintOverlay: 'rgba(244,63,94,0.13)', hazardBias: 'lava' },
      { title: 'Relicario Malévolo Abierto', modifierLabel: 'Tramo 10 · Rey de Maldiciones', backdropKey: 'monarch', accentColor: '#EF4444', tintOverlay: 'rgba(239,68,68,0.13)', hazardBias: 'lava' },
    ],
  },
  {
    id: 'saga_06_ua',
    order: 6,
    title: 'Saga 6 · Estadio Heroico Plus Ultra',
    shortTitle: 'Estadio U.A.',
    subtitle: 'Festival Deportivo, Agencia Endeavor y Guerra Final',
    animeFocus: 'My Hero Academia',
    unlocksAfterSagaId: 'saga_05_shibuya',
    accentColor: '#38BDF8',
    secondaryColor: '#FACC15',
    badgeIcon: '🦸',
    enemyAnimePool: ['My Hero Academia', 'One Punch Man'],
    bossRoster: [
      'uraraka', 'iida', 'kirishima', 'todoroki', 'bakugo',
      'hawks', 'endeavor', 'deku', 'allmight', 'deku',
    ],
    tierConfigs: [
      { title: 'Estadio Deportivo U.A.', modifierLabel: 'Tramo 1 · Acero limpio', backdropKey: 'stadium', accentColor: '#38BDF8', tintOverlay: 'rgba(56,189,248,0.05)', hazardBias: 'stone' },
      { title: 'USJ Zona Acuática', modifierLabel: 'Tramo 2 · Desaceleración azul', backdropKey: 'grandline', accentColor: '#0EA5E9', tintOverlay: 'rgba(14,165,233,0.08)', hazardBias: 'water' },
      { title: 'Campo Gamma Industrial', modifierLabel: 'Tramo 3 · Explosiones Nitro', backdropKey: 'wastelands', accentColor: '#F97316', tintOverlay: 'rgba(249,115,22,0.09)', hazardBias: 'lava' },
      { title: 'Pista Hielo y Llama', modifierLabel: 'Tramo 4 · Contraste térmico', backdropKey: 'domain', accentColor: '#EC4899', tintOverlay: 'rgba(236,72,153,0.09)', hazardBias: 'lava' },
      { title: 'Torre Kamino', modifierLabel: 'Tramo 5 · Impacto Smash', backdropKey: 'stadium', accentColor: '#FACC15', tintOverlay: 'rgba(250,204,21,0.08)', hazardBias: 'stone' },
      { title: 'Bosque de Entrenamiento', modifierLabel: 'Tramo 6 · Emboscadas rápidas', backdropKey: 'konoha', accentColor: '#22C55E', tintOverlay: 'rgba(34,197,94,0.09)', hazardBias: 'water' },
      { title: 'Fortaleza Gunga', modifierLabel: 'Tramo 7 · Ráfagas aéreas', backdropKey: 'wisteria', accentColor: '#A855F7', tintOverlay: 'rgba(168,85,247,0.10)', hazardBias: 'stone' },
      { title: 'Ataúd Celestial U.A.', modifierLabel: 'Tramo 8 · Escudos electromagnéticos', backdropKey: 'stadium', accentColor: '#22D3EE', tintOverlay: 'rgba(34,211,238,0.11)', hazardBias: 'lava' },
      { title: 'Zona Cero Hellflame', modifierLabel: 'Tramo 9 · Llamarada Prominence', backdropKey: 'domain', accentColor: '#EF4444', tintOverlay: 'rgba(239,68,68,0.12)', hazardBias: 'lava' },
      { title: 'Núcleo One For All 100%', modifierLabel: 'Tramo 10 · Símbolo Plus Ultra', backdropKey: 'monarch', accentColor: '#22C55E', tintOverlay: 'rgba(34,197,94,0.12)', hazardBias: 'lava' },
    ],
  },
  {
    id: 'saga_07_soulsociety',
    order: 7,
    title: 'Saga 7 · Sociedad de Almas y Seireitei',
    shortTitle: 'Seireitei',
    subtitle: 'Escuadrones Gotei 13, Las Noches y Guerra Sangrienta',
    animeFocus: 'Bleach',
    unlocksAfterSagaId: 'saga_06_ua',
    accentColor: '#FB923C',
    secondaryColor: '#F8FAFC',
    badgeIcon: '⚔️',
    enemyAnimePool: ['Bleach', 'Demon Slayer'],
    bossRoster: [
      'rukia', 'renji', 'uryu', 'toshiro', 'byakuya',
      'kenpachi', 'ichigo', 'aizen', 'kenpachi', 'aizen',
    ],
    tierConfigs: [
      { title: 'Puertas del Seireitei', modifierLabel: 'Tramo 1 · Reiatsu clásico', backdropKey: 'soulsociety', accentColor: '#FB923C', tintOverlay: 'rgba(251,146,60,0.05)', hazardBias: 'stone' },
      { title: 'Colina del Sokyoku', modifierLabel: 'Tramo 2 · Cortes Bankai', backdropKey: 'wastelands', accentColor: '#FACC15', tintOverlay: 'rgba(250,204,21,0.08)', hazardBias: 'stone' },
      { title: 'Palacio de Hielo Hyorinmaru', modifierLabel: 'Tramo 3 · Lagos gélidos', backdropKey: 'grandline', accentColor: '#38BDF8', tintOverlay: 'rgba(56,189,248,0.09)', hazardBias: 'water' },
      { title: 'Jardín de Pétalos Senbonzakura', modifierLabel: 'Tramo 4 · Lluvia cortante', backdropKey: 'wisteria', accentColor: '#F472B6', tintOverlay: 'rgba(244,114,182,0.10)', hazardBias: 'balanced' },
      { title: 'Desierto Hueco Mundo', modifierLabel: 'Tramo 5 · Ceros nocturnos', backdropKey: 'monarch', accentColor: '#A855F7', tintOverlay: 'rgba(168,85,247,0.10)', hazardBias: 'stone' },
      { title: 'Trono de Las Noches', modifierLabel: 'Tramo 6 · Ilusiones rápidas', backdropKey: 'soulsociety', accentColor: '#E2E8F0', tintOverlay: 'rgba(226,232,240,0.08)', hazardBias: 'lava' },
      { title: 'Cuartel Escuadrón 11', modifierLabel: 'Tramo 7 · Fuerza bruta', backdropKey: 'domain', accentColor: '#EF4444', tintOverlay: 'rgba(239,68,68,0.11)', hazardBias: 'lava' },
      { title: 'Falsa Karakura', modifierLabel: 'Tramo 8 · Choque espiritual', backdropKey: 'stadium', accentColor: '#F97316', tintOverlay: 'rgba(249,115,22,0.10)', hazardBias: 'lava' },
      { title: 'Palacio del Rey Espíritu', modifierLabel: 'Tramo 9 · Luz dorada', backdropKey: 'soulsociety', accentColor: '#FDE047', tintOverlay: 'rgba(253,224,71,0.11)', hazardBias: 'stone' },
      { title: 'Prisión Muken · Hogyoku', modifierLabel: 'Tramo 10 · Bankai Supremo 10x', backdropKey: 'monarch', accentColor: '#C084FC', tintOverlay: 'rgba(192,132,252,0.12)', hazardBias: 'lava' },
    ],
  },
  {
    id: 'saga_08_wallmaria',
    order: 8,
    title: 'Saga 8 · Muralla María y El Retumbar',
    shortTitle: 'Muralla María',
    subtitle: 'Legión de Reconocimiento, Shiganshina y Titanes Fundadores',
    animeFocus: 'Attack on Titan',
    unlocksAfterSagaId: 'saga_07_soulsociety',
    accentColor: '#84CC16',
    secondaryColor: '#D97706',
    badgeIcon: '🧱',
    enemyAnimePool: ['Attack on Titan', 'Fullmetal Alchemist'],
    bossRoster: [
      'historia', 'armin', 'annie', 'reiner', 'mikasa',
      'erwin', 'levi', 'eren', 'levi', 'eren',
    ],
    tierConfigs: [
      { title: 'Distrito Trost', modifierLabel: 'Tramo 1 · Murallas bajas', backdropKey: 'konoha', accentColor: '#84CC16', tintOverlay: 'rgba(132,204,22,0.06)', hazardBias: 'stone' },
      { title: 'Bosque de Árboles Gigantes', modifierLabel: 'Tramo 2 · Maniobra rápida', backdropKey: 'konoha', accentColor: '#22C55E', tintOverlay: 'rgba(34,197,94,0.08)', hazardBias: 'stone' },
      { title: 'Castillo Utgard', modifierLabel: 'Tramo 3 · Asedio nocturno', backdropKey: 'wisteria', accentColor: '#F59E0B', tintOverlay: 'rgba(245,158,11,0.09)', hazardBias: 'stone' },
      { title: 'Muralla Rose', modifierLabel: 'Tramo 4 · Titanes acorazados', backdropKey: 'wastelands', accentColor: '#D97706', tintOverlay: 'rgba(217,119,6,0.09)', hazardBias: 'lava' },
      { title: 'Ruinas de Shiganshina', modifierLabel: 'Tramo 5 · Lanzas relámpago', backdropKey: 'domain', accentColor: '#EF4444', tintOverlay: 'rgba(239,68,68,0.10)', hazardBias: 'lava' },
      { title: 'Puerto de Paradis', modifierLabel: 'Tramo 6 · Fuego naval', backdropKey: 'grandline', accentColor: '#38BDF8', tintOverlay: 'rgba(56,189,248,0.09)', hazardBias: 'water' },
      { title: 'Plaza de Liberio', modifierLabel: 'Tramo 7 · Bombardeo pesado', backdropKey: 'stadium', accentColor: '#F97316', tintOverlay: 'rgba(249,115,22,0.10)', hazardBias: 'lava' },
      { title: 'Tierra Arrasada', modifierLabel: 'Tramo 8 · Vapor colosal', backdropKey: 'domain', accentColor: '#DC2626', tintOverlay: 'rgba(220,38,38,0.12)', hazardBias: 'lava' },
      { title: 'Espina del Fundador', modifierLabel: 'Tramo 9 · Horda implacable', backdropKey: 'monarch', accentColor: '#A855F7', tintOverlay: 'rgba(168,85,247,0.11)', hazardBias: 'stone' },
      { title: 'Fuerte Salta · Retumbar', modifierLabel: 'Tramo 10 · Titán Fundador 10x', backdropKey: 'domain', accentColor: '#EF4444', tintOverlay: 'rgba(239,68,68,0.14)', hazardBias: 'lava' },
    ],
  },
  {
    id: 'saga_09_chimera',
    order: 9,
    title: 'Saga 9 · Torre del Cielo y Hormigas',
    shortTitle: 'Torre del Cielo',
    subtitle: 'Examen del Cazador, Yorknew y Palacio de NGL',
    animeFocus: 'Hunter x Hunter',
    unlocksAfterSagaId: 'saga_08_wallmaria',
    accentColor: '#38BDF8',
    secondaryColor: '#22C55E',
    badgeIcon: '⚡',
    enemyAnimePool: ['Hunter x Hunter', 'Yu Yu Hakusho'],
    bossRoster: [
      'leorio', 'kurapika', 'gon', 'killua', 'hisoka',
      'yusuke', 'netero', 'killua', 'hisoka', 'netero',
    ],
    tierConfigs: [
      { title: 'Pantano Numere', modifierLabel: 'Tramo 1 · Trampas de agua', backdropKey: 'konoha', accentColor: '#22C55E', tintOverlay: 'rgba(34,197,94,0.06)', hazardBias: 'water' },
      { title: 'Torre del Cielo Piso 200', modifierLabel: 'Tramo 2 · Energía Nen', backdropKey: 'stadium', accentColor: '#38BDF8', tintOverlay: 'rgba(56,189,248,0.07)', hazardBias: 'stone' },
      { title: 'Subastas de Yorknew', modifierLabel: 'Tramo 3 · Cadenas letales', backdropKey: 'wisteria', accentColor: '#EF4444', tintOverlay: 'rgba(239,68,68,0.09)', hazardBias: 'balanced' },
      { title: 'Bosque Greed Island', modifierLabel: 'Tramo 4 · Cartas rápidas', backdropKey: 'grandline', accentColor: '#2DD4BF', tintOverlay: 'rgba(45,212,191,0.09)', hazardBias: 'water' },
      { title: 'Frontera de NGL', modifierLabel: 'Tramo 5 · Hormigas veloces', backdropKey: 'wastelands', accentColor: '#F59E0B', tintOverlay: 'rgba(245,158,11,0.09)', hazardBias: 'stone' },
      { title: 'Palacio de Goruto Este', modifierLabel: 'Tramo 6 · Guardia Real', backdropKey: 'soulsociety', accentColor: '#FACC15', tintOverlay: 'rgba(250,204,21,0.08)', hazardBias: 'stone' },
      { title: 'Torre del Torneo Oscuro', modifierLabel: 'Tramo 7 · Reigan demoníaco', backdropKey: 'domain', accentColor: '#22C55E', tintOverlay: 'rgba(34,197,94,0.10)', hazardBias: 'lava' },
      { title: 'Cráter de la Rosa', modifierLabel: 'Tramo 8 · Magma nuclear', backdropKey: 'domain', accentColor: '#F97316', tintOverlay: 'rgba(249,115,22,0.12)', hazardBias: 'lava' },
      { title: 'Cámara Kanmuru', modifierLabel: 'Tramo 9 · Rayo supersónico', backdropKey: 'stadium', accentColor: '#38BDF8', tintOverlay: 'rgba(56,189,248,0.12)', hazardBias: 'stone' },
      { title: 'Bodhisattva Dorado 100', modifierLabel: 'Tramo 10 · Presidente Netero', backdropKey: 'monarch', accentColor: '#FACC15', tintOverlay: 'rgba(250,204,21,0.12)', hazardBias: 'lava' },
    ],
  },
  {
    id: 'saga_10_clover',
    order: 10,
    title: 'Saga 10 · Reino del Trébol y Alquimia',
    shortTitle: 'Trébol y Alquimia',
    subtitle: 'Grimorio de 5 Hojas, Puerta de la Verdad y Unión Demoníaca',
    animeFocus: 'Black Clover / FMA',
    unlocksAfterSagaId: 'saga_09_chimera',
    accentColor: '#A855F7',
    secondaryColor: '#FACC15',
    badgeIcon: '🍀',
    enemyAnimePool: ['Black Clover', 'Fullmetal Alchemist', "JoJo's Bizarre Adv."],
    bossRoster: [
      'edward', 'yuno', 'asta', 'jotaro', 'yuno',
      'edward', 'asta', 'jotaro', 'asta', 'asta',
    ],
    tierConfigs: [
      { title: 'Aldea de Hage', modifierLabel: 'Tramo 1 · Ráfagas de viento', backdropKey: 'konoha', accentColor: '#22C55E', tintOverlay: 'rgba(34,197,94,0.06)', hazardBias: 'balanced' },
      { title: 'Cuartel Toros Negros', modifierLabel: 'Tramo 2 · Magia caótica', backdropKey: 'wisteria', accentColor: '#A855F7', tintOverlay: 'rgba(168,85,247,0.08)', hazardBias: 'stone' },
      { title: 'Ciudad Central Amestris', modifierLabel: 'Tramo 3 · Círculos transmutados', backdropKey: 'soulsociety', accentColor: '#FACC15', tintOverlay: 'rgba(250,204,21,0.08)', hazardBias: 'stone' },
      { title: 'Mazmorra Submarina', modifierLabel: 'Tramo 4 · Presión oceánica', backdropKey: 'grandline', accentColor: '#38BDF8', tintOverlay: 'rgba(56,189,248,0.10)', hazardBias: 'water' },
      { title: 'Cámara del Volcán', modifierLabel: 'Tramo 5 · Magma alquímico', backdropKey: 'domain', accentColor: '#F97316', tintOverlay: 'rgba(249,115,22,0.11)', hazardBias: 'lava' },
      { title: 'Calles de El Cairo', modifierLabel: 'Tramo 6 · Impactos Stand', backdropKey: 'wastelands', accentColor: '#C084FC', tintOverlay: 'rgba(192,132,252,0.10)', hazardBias: 'stone' },
      { title: 'Reino de la Pica', modifierLabel: 'Tramo 7 · Hielo y sombras', backdropKey: 'stadium', accentColor: '#60A5FA', tintOverlay: 'rgba(96,165,250,0.10)', hazardBias: 'water' },
      { title: 'Árbol de Qliphoth', modifierLabel: 'Tramo 8 · Antimagia oscura', backdropKey: 'domain', accentColor: '#EF4444', tintOverlay: 'rgba(239,68,68,0.12)', hazardBias: 'lava' },
      { title: 'Puerta de la Verdad', modifierLabel: 'Tramo 9 · Runas supremas', backdropKey: 'monarch', accentColor: '#E2E8F0', tintOverlay: 'rgba(226,232,240,0.11)', hazardBias: 'stone' },
      { title: 'Unión Demoníaca Zetten', modifierLabel: 'Tramo 10 · Rey Mago Absoluto', backdropKey: 'monarch', accentColor: '#EF4444', tintOverlay: 'rgba(239,68,68,0.13)', hazardBias: 'lava' },
    ],
  },
  {
    id: 'saga_11_opm',
    order: 11,
    title: 'Saga 11 · Santuario Cósmico y Clase S',
    shortTitle: 'Santuario Clase S',
    subtitle: 'Doce Casas de Oro, Asociación de Monstruos y Puño Cósmico',
    animeFocus: 'One Punch Man / Saint Seiya',
    unlocksAfterSagaId: 'saga_10_clover',
    accentColor: '#F59E0B',
    secondaryColor: '#38BDF8',
    badgeIcon: '☄️',
    enemyAnimePool: ['One Punch Man', 'Saint Seiya', 'Dragon Ball'],
    bossRoster: [
      'genos', 'seiya', 'garou', 'saitama', 'seiya',
      'genos', 'garou', 'saitama', 'garou', 'saitama',
    ],
    tierConfigs: [
      { title: 'Ciudad Z Desierta', modifierLabel: 'Tramo 1 · Escombros', backdropKey: 'wastelands', accentColor: '#F59E0B', tintOverlay: 'rgba(245,158,11,0.06)', hazardBias: 'stone' },
      { title: 'Doce Casas de Bronce', modifierLabel: 'Tramo 2 · Meteoros rápidos', backdropKey: 'soulsociety', accentColor: '#38BDF8', tintOverlay: 'rgba(56,189,248,0.08)', hazardBias: 'stone' },
      { title: 'Base Subterránea Clase S', modifierLabel: 'Tramo 3 · Láseres cyborg', backdropKey: 'stadium', accentColor: '#F97316', tintOverlay: 'rgba(249,115,22,0.09)', hazardBias: 'lava' },
      { title: 'Templo del Acuario', modifierLabel: 'Tramo 4 · Frío absoluto', backdropKey: 'grandline', accentColor: '#22D3EE', tintOverlay: 'rgba(34,211,238,0.10)', hazardBias: 'water' },
      { title: 'Nave de Boros', modifierLabel: 'Tramo 5 · Acero alienígena', backdropKey: 'stadium', accentColor: '#A855F7', tintOverlay: 'rgba(168,85,247,0.10)', hazardBias: 'stone' },
      { title: 'Abismo Asociación Monstruos', modifierLabel: 'Tramo 6 · Magma profundo', backdropKey: 'domain', accentColor: '#EF4444', tintOverlay: 'rgba(239,68,68,0.12)', hazardBias: 'lava' },
      { title: 'Salón de Sagitario Dorado', modifierLabel: 'Tramo 7 · Séptimo Sentido', backdropKey: 'soulsociety', accentColor: '#FACC15', tintOverlay: 'rgba(250,204,21,0.10)', hazardBias: 'stone' },
      { title: 'Superficie de Ío (Júpiter)', modifierLabel: 'Tramo 8 · Tormentas de lava', backdropKey: 'domain', accentColor: '#F97316', tintOverlay: 'rgba(249,115,22,0.13)', hazardBias: 'lava' },
      { title: 'Campos Elíseos Kamei', modifierLabel: 'Tramo 9 · Cosmos divino', backdropKey: 'wisteria', accentColor: '#38BDF8', tintOverlay: 'rgba(56,189,248,0.12)', hazardBias: 'water' },
      { title: 'Cero Cósmico · Golpe Serio', modifierLabel: 'Tramo 10 · Limitador Roto 10x', backdropKey: 'monarch', accentColor: '#FACC15', tintOverlay: 'rgba(250,204,21,0.14)', hazardBias: 'lava' },
    ],
  },
  {
    id: 'saga_12_monarch',
    order: 12,
    title: 'Saga 12 · Trono del Monarca Absoluto',
    shortTitle: 'Palacio Monarca',
    subtitle: 'Doble Mazmorra Rango S, Isla Jeju y Ejército de Sombras',
    animeFocus: 'Solo Leveling · Élite Anime',
    unlocksAfterSagaId: 'saga_11_opm',
    accentColor: '#C084FC',
    secondaryColor: '#38BDF8',
    badgeIcon: '👑',
    enemyAnimePool: ['Solo Leveling', 'Jujutsu Kaisen', 'Dragon Ball', 'Bleach'],
    bossRoster: [
      'jinwoo', 'gojo', 'sukuna', 'madara', 'aizen',
      'cell', 'freezer', 'garou', 'goku', 'jinwoo',
    ],
    tierConfigs: [
      { title: 'Portal Azul Rango E', modifierLabel: 'Tramo 1 · Runas iniciales', backdropKey: 'monarch', accentColor: '#38BDF8', tintOverlay: 'rgba(56,189,248,0.07)', hazardBias: 'balanced' },
      { title: 'Cámara del Estatua Cartenon', modifierLabel: 'Tramo 2 · Rayos de juicio', backdropKey: 'stadium', accentColor: '#A855F7', tintOverlay: 'rgba(168,85,247,0.09)', hazardBias: 'stone' },
      { title: 'Portal Rojo Glacial', modifierLabel: 'Tramo 3 · Escarcha eterna', backdropKey: 'grandline', accentColor: '#22D3EE', tintOverlay: 'rgba(34,211,238,0.10)', hazardBias: 'water' },
      { title: 'Castillo del Demonio Baran', modifierLabel: 'Tramo 4 · Fuego infernal', backdropKey: 'domain', accentColor: '#EF4444', tintOverlay: 'rgba(239,68,68,0.12)', hazardBias: 'lava' },
      { title: 'Caverna de Isla Jeju', modifierLabel: 'Tramo 5 · Enjambre Rango S', backdropKey: 'wisteria', accentColor: '#EC4899', tintOverlay: 'rgba(236,72,153,0.11)', hazardBias: 'lava' },
      { title: 'Torre de Maná Carmesí', modifierLabel: 'Tramo 6 · Dagas y láseres', backdropKey: 'domain', accentColor: '#F43F5E', tintOverlay: 'rgba(244,63,94,0.12)', hazardBias: 'lava' },
      { title: 'Santuario del Arquitecto', modifierLabel: 'Tramo 7 · Ráfagas precisas', backdropKey: 'soulsociety', accentColor: '#C084FC', tintOverlay: 'rgba(192,132,252,0.11)', hazardBias: 'stone' },
      { title: 'Brecha Dimensional de Seúl', modifierLabel: 'Tramo 8 · Horda de Monarcas', backdropKey: 'monarch', accentColor: '#8B5CF6', tintOverlay: 'rgba(139,92,246,0.13)', hazardBias: 'lava' },
      { title: 'Dominio del Ejército Sombra', modifierLabel: 'Tramo 9 · Oscuridad total', backdropKey: 'monarch', accentColor: '#6366F1', tintOverlay: 'rgba(99,102,241,0.14)', hazardBias: 'lava' },
      { title: 'Trono ARISE · Monarca Final', modifierLabel: 'Tramo 10 · Desafío Definitivo 10x', backdropKey: 'monarch', accentColor: '#A855F7', tintOverlay: 'rgba(168,85,247,0.16)', hazardBias: 'lava' },
    ],
  },
];

const SAGA_BY_ID = new Map<string, AnimeSagaDef>(ANIME_SAGAS.map((s) => [s.id, s]));

export function getSagaById(sagaId?: string | null): AnimeSagaDef {
  if (sagaId && SAGA_BY_ID.has(sagaId)) {
    return SAGA_BY_ID.get(sagaId)!;
  }
  return ANIME_SAGAS[0];
}

export function getArenaAssetPath(backdropKey: SagaArenaBackdropKey): {
  src: string;
  isTexturedFloor: boolean;
} {
  switch (backdropKey) {
    case 'konoha':
      return { src: '/assets/chibi/arenas/arena_konoha.png', isTexturedFloor: false };
    case 'wastelands':
      return { src: '/assets/chibi/arenas/arena_wastelands.png', isTexturedFloor: false };
    case 'grandline':
      return { src: '/assets/chibi/arenas/arena_grandline.png', isTexturedFloor: false };
    case 'wisteria':
      return { src: '/assets/chibi/arenas/arena_wisteria.png', isTexturedFloor: false };
    case 'domain':
      return { src: '/assets/chibi/arenas/floor_domain.png', isTexturedFloor: true };
    case 'stadium':
      return { src: '/assets/chibi/arenas/floor_stadium.png', isTexturedFloor: true };
    case 'soulsociety':
      return { src: '/assets/chibi/arenas/floor_soulsociety.png', isTexturedFloor: true };
    case 'monarch':
      return { src: '/assets/chibi/arenas/floor_monarch.png', isTexturedFloor: true };
  }
}

function modulateHexColor(hex: string, deltaR: number, deltaG: number, deltaB: number): string {
  const clean = (hex || '#334155').replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(12, Math.min(242, ((num >> 16) & 0xff) + deltaR));
  const g = Math.max(12, Math.min(242, ((num >> 8) & 0xff) + deltaG));
  const b = Math.max(12, Math.min(242, (num & 0xff) + deltaB));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export function getSagaTierVisual(sagaId: string, waveNumber: number): SagaTierVisual {
  const saga = getSagaById(sagaId);
  const clampedWave = Math.max(1, Math.min(TOTAL_WAVES_PER_SAGA, Math.floor(waveNumber)));
  const tierIdx = Math.min(9, Math.floor((clampedWave - 1) / 10));
  const waveBand = Math.min(19, Math.floor((clampedWave - 1) / 5));
  const cfg = saga.tierConfigs[tierIdx] || saga.tierConfigs[0];
  const asset = getArenaAssetPath(cfg.backdropKey);

  const colorMap: Record<
    SagaArenaBackdropKey,
    {
      propStyle: ArenaPropStyle;
      floorBase: string;
      floorAlt: string;
      wallTop: string;
      wallSide: string;
      horizonColor: string;
      ambientColor: string;
      keyLightColor: string;
      rimLightColor: string;
      moteColor: string;
      portalColor: string;
      portalGlow: string;
    }
  > = {
    konoha: {
      propStyle: 'konoha_trees',
      floorBase: '#436839',
      floorAlt: '#33522B',
      wallTop: '#A89B74',
      wallSide: '#574E38',
      horizonColor: '#0F2918',
      ambientColor: '#ECFCCB',
      keyLightColor: '#FFF7E0',
      rimLightColor: '#4ADE80',
      moteColor: '#A7F3D0',
      portalColor: '#22C55E',
      portalGlow: '#86EFAC',
    },
    wastelands: {
      propStyle: 'desert_spires',
      floorBase: '#916B3E',
      floorAlt: '#78552E',
      wallTop: '#D4A86E',
      wallSide: '#78512D',
      horizonColor: '#26170D',
      ambientColor: '#FDE68A',
      keyLightColor: '#FFE8B8',
      rimLightColor: '#F59E0B',
      moteColor: '#FCD34D',
      portalColor: '#F59E0B',
      portalGlow: '#FEF08A',
    },
    grandline: {
      propStyle: 'marine_fortress',
      floorBase: '#506478',
      floorAlt: '#3D4F61',
      wallTop: '#AFC4D9',
      wallSide: '#394E66',
      horizonColor: '#0A2742',
      ambientColor: '#BAE6FD',
      keyLightColor: '#F8FAFC',
      rimLightColor: '#38BDF8',
      moteColor: '#7DD3FC',
      portalColor: '#38BDF8',
      portalGlow: '#BAE6FD',
    },
    wisteria: {
      propStyle: 'wisteria_lanterns',
      floorBase: '#413261',
      floorAlt: '#30244A',
      wallTop: '#8466B0',
      wallSide: '#3C285C',
      horizonColor: '#190E30',
      ambientColor: '#E9D5FF',
      keyLightColor: '#FCE7F3',
      rimLightColor: '#EC4899',
      moteColor: '#F5D0FE',
      portalColor: '#EC4899',
      portalGlow: '#FBCFE8',
    },
    domain: {
      propStyle: 'domain_shrines',
      floorBase: '#4A2229',
      floorAlt: '#36161C',
      wallTop: '#A6212E',
      wallSide: '#540D16',
      horizonColor: '#1F090E',
      ambientColor: '#FECACA',
      keyLightColor: '#FFE4E6',
      rimLightColor: '#EF4444',
      moteColor: '#FDA4AF',
      portalColor: '#EF4444',
      portalGlow: '#FCA5A5',
    },
    stadium: {
      propStyle: 'tournament_lights',
      floorBase: '#3B5273',
      floorAlt: '#2B3E59',
      wallTop: '#A3B6CC',
      wallSide: '#23344D',
      horizonColor: '#0F1C33',
      ambientColor: '#CFFAFE',
      keyLightColor: '#F0F9FF',
      rimLightColor: '#22D3EE',
      moteColor: '#67E8F9',
      portalColor: '#22D3EE',
      portalGlow: '#CFFAFE',
    },
    soulsociety: {
      propStyle: 'soul_torii',
      floorBase: '#786754',
      floorAlt: '#5E5040',
      wallTop: '#DDE6F0',
      wallSide: '#4F6075',
      horizonColor: '#191724',
      ambientColor: '#FEF3C7',
      keyLightColor: '#FFFBEB',
      rimLightColor: '#F59E0B',
      moteColor: '#FDE68A',
      portalColor: '#F59E0B',
      portalGlow: '#FEF08A',
    },
    monarch: {
      propStyle: 'monarch_obelisks',
      floorBase: '#2F254A',
      floorAlt: '#211936',
      wallTop: '#765FB0',
      wallSide: '#322152',
      horizonColor: '#0E0921',
      ambientColor: '#DDD6FE',
      keyLightColor: '#EDE9FE',
      rimLightColor: '#A855F7',
      moteColor: '#C084FC',
      portalColor: '#A855F7',
      portalGlow: '#E9D5FF',
    },
  };
  const pal = colorMap[cfg.backdropKey];

  // Subtle room-band atmospheric modulation (every 5 waves + saga order) so consecutive tiers stay fresh
  const isEveningBand = waveBand % 2 === 1;
  const tierShift = ((tierIdx % 4) - 1.5) * 6;
  const sagaShift = ((saga.order % 3) - 1) * 7;
  const floorBase = modulateHexColor(
    pal.floorBase,
    Math.round(tierShift + (isEveningBand ? -6 : 4)),
    Math.round(sagaShift * 0.6 + (isEveningBand ? -4 : 5)),
    Math.round(-tierShift * 0.5 + (isEveningBand ? 8 : -2))
  );
  const floorAlt = modulateHexColor(
    pal.floorAlt,
    Math.round(tierShift - 3),
    Math.round(sagaShift * 0.5 - 2),
    Math.round(-tierShift * 0.4 + (isEveningBand ? 6 : 0))
  );
  const wallTop = modulateHexColor(pal.wallTop, Math.round(sagaShift), Math.round(tierShift * 0.5), isEveningBand ? 8 : -4);
  const wallSide = modulateHexColor(pal.wallSide, Math.round(sagaShift * 0.5), Math.round(tierShift * 0.4), isEveningBand ? 6 : -2);
  const horizonColor = modulateHexColor(
    pal.horizonColor,
    isEveningBand ? -3 : 3,
    isEveningBand ? -2 : 2,
    isEveningBand ? 7 : -2
  );

  const sagaFactor = Math.min(0.05, (saga.order - 1) * 0.008);
  return {
    tierIndex: tierIdx,
    waveBand,
    waveStart: tierIdx * 10 + 1,
    waveEnd: (tierIdx + 1) * 10,
    title: cfg.title,
    modifierLabel: cfg.modifierLabel,
    backdropKey: cfg.backdropKey,
    propStyle: pal.propStyle,
    isTexturedFloor: asset.isTexturedFloor,
    tintOverlay: cfg.tintOverlay,
    floorBase,
    floorAlt,
    wallTop,
    wallSide,
    horizonColor,
    ambientColor: pal.ambientColor,
    keyLightColor: pal.keyLightColor,
    rimLightColor: pal.rimLightColor,
    moteColor: cfg.accentColor || pal.moteColor,
    accentColor: cfg.accentColor,
    portalColor: pal.portalColor,
    portalGlow: pal.portalGlow,
    enemySpeedMult: Number(Math.min(1.12, 1 + tierIdx * 0.008 + sagaFactor).toFixed(3)),
    projSpeedMult: Number(Math.min(1.12, 1 + tierIdx * 0.008 + sagaFactor).toFixed(3)),
    hazardBias: cfg.hazardBias,
  };
}
