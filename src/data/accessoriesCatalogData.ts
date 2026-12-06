import type {
  AccessorySetDef,
  AccessorySlot,
  AccessoryStats,
  AccessoryVisualStyle,
  AnimeAccessoryDef,
  OrbActiveKind,
  ShopItemRarity,
} from '../types/animefit';

export const ACCESSORY_SETS: AccessorySetDef[] = [
  {
    id: 'set_saiyan',
    name: 'Linaje Saiyajin',
    anime: 'Dragon Ball',
    accentColor: '#FACC15',
    icon: '🐉',
    description: 'Despierta el Ki guerrero, la furia de combate y golpes críticos devastadores.',
    tiers: [
      {
        piecesRequired: 2,
        label: '+12 ATK · +15 Ki',
        stats: { atk: 12, kiBonus: 15 },
      },
      {
        piecesRequired: 3,
        label: '+8% Crítico · +10% Vel. Ataque',
        stats: { critPct: 8, atkSpeedPct: 10 },
      },
      {
        piecesRequired: 4,
        label: '+24 ATK · +15% Daño en Oleadas',
        stats: { atk: 24, roomWaveDmgPct: 15 },
      },
    ],
  },
  {
    id: 'set_shinobi',
    name: 'Senda Shinobi',
    anime: 'Naruto',
    accentColor: '#38BDF8',
    icon: '🍃',
    description: 'Movilidad relámpago, menor enfriamiento de Dash y ataques quirúrgicos.',
    tiers: [
      {
        piecesRequired: 2,
        label: '+8% Vel. Mov. · -8% Enfriamiento',
        stats: { moveSpeedPct: 8, cooldownPct: 8 },
      },
      {
        piecesRequired: 3,
        label: '+14 ATK · +8% Crítico',
        stats: { atk: 14, critPct: 8 },
      },
      {
        piecesRequired: 4,
        label: '+12% Vel. Ataque · -14% Enfriamiento',
        stats: { atkSpeedPct: 12, cooldownPct: 14 },
      },
    ],
  },
  {
    id: 'set_pirata',
    name: 'Voluntad del Rey Pirata',
    anime: 'One Piece',
    accentColor: '#F59E0B',
    icon: '👒',
    description: 'Vitalidad de Gran Línea, Haki defensivo y escudos en cada sala.',
    tiers: [
      {
        piecesRequired: 2,
        label: '+90 HP · +4% DEF',
        stats: { hp: 90, def: 4 },
      },
      {
        piecesRequired: 3,
        label: '+16 ATK · +1 Escudo Sala',
        stats: { atk: 16, roomShield: 1 },
      },
      {
        piecesRequired: 4,
        label: '+140 HP · +14% Daño en Oleadas',
        stats: { hp: 140, roomWaveDmgPct: 14 },
      },
    ],
  },
  {
    id: 'set_cazador_demonios',
    name: 'Respiración Solar',
    anime: 'Demon Slayer',
    accentColor: '#10B981',
    icon: '🌅',
    description: 'Cadencia de corte veloz, precisión mortal y recuperación al limpiar oleadas.',
    tiers: [
      {
        piecesRequired: 2,
        label: '+10% Vel. Ataque · +6% Crítico',
        stats: { atkSpeedPct: 10, critPct: 6 },
      },
      {
        piecesRequired: 3,
        label: '+15 ATK · +4% Cura/Sala',
        stats: { atk: 15, roomHealPct: 4 },
      },
      {
        piecesRequired: 4,
        label: '+20 ATK · +14% Vel. Ataque',
        stats: { atk: 20, atkSpeedPct: 14 },
      },
    ],
  },
  {
    id: 'set_maldicion',
    name: 'Energía Maldita Infinita',
    anime: 'Jujutsu Kaisen',
    accentColor: '#60A5FA',
    icon: '🌀',
    description: 'Potencia técnicas de Ki, reduce enfriamientos y multiplica daño de área.',
    tiers: [
      {
        piecesRequired: 2,
        label: '+22 Ki · -8% Enfriamiento',
        stats: { kiBonus: 22, cooldownPct: 8 },
      },
      {
        piecesRequired: 3,
        label: '+16 ATK · +12% Daño en Oleadas',
        stats: { atk: 16, roomWaveDmgPct: 12 },
      },
      {
        piecesRequired: 4,
        label: '+28 Ki · +12% Crítico',
        stats: { kiBonus: 28, critPct: 12 },
      },
    ],
  },
  {
    id: 'set_segador',
    name: 'Bankai Espiritual',
    anime: 'Bleach',
    accentColor: '#F97316',
    icon: '⚔️',
    description: 'Presión Reiatsu ofensiva con cortes veloces y críticos letales.',
    tiers: [
      {
        piecesRequired: 2,
        label: '+14 ATK · +8% Vel. Ataque',
        stats: { atk: 14, atkSpeedPct: 8 },
      },
      {
        piecesRequired: 3,
        label: '+10% Crítico · +8% Vel. Mov.',
        stats: { critPct: 10, moveSpeedPct: 8 },
      },
      {
        piecesRequired: 4,
        label: '+26 ATK · +16% Daño en Oleadas',
        stats: { atk: 26, roomWaveDmgPct: 16 },
      },
    ],
  },
  {
    id: 'set_monarca',
    name: 'Ejército de Sombras',
    anime: 'Solo Leveling',
    accentColor: '#8B5CF6',
    icon: '🖤',
    description: 'Asesino de mazmorras con críticos sombríos y enfriamientos ultrarrápidos.',
    tiers: [
      {
        piecesRequired: 2,
        label: '+8% Crítico · -10% Enfriamiento',
        stats: { critPct: 8, cooldownPct: 10 },
      },
      {
        piecesRequired: 3,
        label: '+18 ATK · +10% Vel. Mov.',
        stats: { atk: 18, moveSpeedPct: 10 },
      },
      {
        piecesRequired: 4,
        label: '+14% Crítico · +16% Daño en Oleadas',
        stats: { critPct: 14, roomWaveDmgPct: 16 },
      },
    ],
  },
  {
    id: 'set_alquimia',
    name: 'Alquimia & Reconocimiento',
    anime: 'FMA / Attack on Titan',
    accentColor: '#15803D',
    icon: '⚙️',
    description: 'Blindaje táctico, HP elevado y maniobras aéreas de alta agilidad.',
    tiers: [
      {
        piecesRequired: 2,
        label: '+6% DEF · +80 HP',
        stats: { def: 6, hp: 80 },
      },
      {
        piecesRequired: 3,
        label: '+10% Vel. Mov. · -10% Enfriamiento',
        stats: { moveSpeedPct: 10, cooldownPct: 10 },
      },
      {
        piecesRequired: 4,
        label: '+10% DEF · +150 HP',
        stats: { def: 10, hp: 150 },
      },
    ],
  },
  {
    id: 'set_cosmos',
    name: 'Armadura del Santuario',
    anime: 'Saint Seiya / Dioses',
    accentColor: '#FDE047',
    icon: '🛡️',
    description: 'Cosmos dorado que protege con escudos y eleva energía al máximo.',
    tiers: [
      {
        piecesRequired: 2,
        label: '+20 Ki · +5% DEF',
        stats: { kiBonus: 20, def: 5 },
      },
      {
        piecesRequired: 3,
        label: '+120 HP · +1 Escudo Sala',
        stats: { hp: 120, roomShield: 1 },
      },
      {
        piecesRequired: 4,
        label: '+22 ATK · +30 Ki',
        stats: { atk: 22, kiBonus: 30 },
      },
    ],
  },
  {
    id: 'set_antimagia',
    name: 'Grimorio & Héroes',
    anime: 'Black Clover / MHA / OPM',
    accentColor: '#EF4444',
    icon: '💥',
    description: 'Fuerza bruta implacable y resistencia sobrehumana frente a oleadas.',
    tiers: [
      {
        piecesRequired: 2,
        label: '+14 ATK · +65 HP',
        stats: { atk: 14, hp: 65 },
      },
      {
        piecesRequired: 3,
        label: '+6% DEF · +10% Vel. Ataque',
        stats: { def: 6, atkSpeedPct: 10 },
      },
      {
        piecesRequired: 4,
        label: '+24 ATK · +15% Daño en Oleadas',
        stats: { atk: 24, roomWaveDmgPct: 15 },
      },
    ],
  },
  {
    id: 'set_nen_stand',
    name: 'Aura Nen & Stand',
    anime: 'HxH / JoJo / Chainsaw',
    accentColor: '#C084FC',
    icon: '⭐',
    description: 'Combos precisos, cadencia de ráfaga y control de energía espiritual.',
    tiers: [
      {
        piecesRequired: 2,
        label: '+16 Ki · +6% Crítico',
        stats: { kiBonus: 16, critPct: 6 },
      },
      {
        piecesRequired: 3,
        label: '+14 ATK · +8% Vel. Mov.',
        stats: { atk: 14, moveSpeedPct: 8 },
      },
      {
        piecesRequired: 4,
        label: '+12% Vel. Ataque · +12% Crítico',
        stats: { atkSpeedPct: 12, critPct: 12 },
      },
    ],
  },
  {
    id: 'set_celestial',
    name: 'Ángeles, Demonios y Orbes',
    anime: 'Multiverso Espiritual',
    accentColor: '#2DD4BF',
    icon: '💠',
    description: 'Sustento divino, regeneración entre salas, barreras y Ki puro.',
    tiers: [
      {
        piecesRequired: 2,
        label: '+24 Ki · +3% Cura/Sala',
        stats: { kiBonus: 24, roomHealPct: 3 },
      },
      {
        piecesRequired: 3,
        label: '-10% Enfriamiento · +7% DEF',
        stats: { cooldownPct: 10, def: 7 },
      },
      {
        piecesRequired: 4,
        label: '+1 Escudo Sala · +32 Ki · +15 ATK',
        stats: { roomShield: 1, kiBonus: 32, atk: 15 },
      },
    ],
  },
];

const SET_BY_ID = new Map(ACCESSORY_SETS.map((s) => [s.id, s]));

interface CompactAccessoryTuple {
  id: string;
  name: string;
  anime: string;
  slot: AccessorySlot;
  rarity: ShopItemRarity;
  price: number;
  icon: string;
  accentColor: string;
  secondaryColor: string;
  visualShape: AccessoryVisualStyle;
  setId: string;
  stats: AccessoryStats;
  description: string;
  roomVisualNote: string;
  roomEffectLabel?: string;
  orbActiveKind?: OrbActiveKind;
  orbActiveValue?: number;
}

const ACCESSORY_PRICE_TIER_MULT: Record<ShopItemRarity, number> = {
  común: 2.0,      // +100%
  raro: 2.15,      // +115%
  épico: 2.3,      // +130%
  legendario: 2.5, // +150%
  mítico: 2.8,     // +180%
};

function scaleAccessoryPriceByRarity(
  basePrice: number,
  rarity: ShopItemRarity
): number {
  const mult = ACCESSORY_PRICE_TIER_MULT[rarity] ?? 2.0;
  return Math.max(10, Math.round(basePrice * mult));
}

function buildEntry(t: CompactAccessoryTuple): AnimeAccessoryDef {
  const setDef = SET_BY_ID.get(t.setId);
  return {
    id: t.id,
    name: t.name,
    anime: t.anime,
    slot: t.slot,
    rarity: t.rarity,
    price: scaleAccessoryPriceByRarity(t.price, t.rarity),
    icon: t.icon,
    accentColor: t.accentColor,
    secondaryColor: t.secondaryColor,
    visualShape: t.visualShape,
    description: t.description,
    roomVisualNote: t.roomVisualNote,
    setId: t.setId,
    setName: setDef?.name || 'Reliquia Anime',
    stats: { ...t.stats },
    roomEffectLabel: t.roomEffectLabel,
    orbActiveKind: t.orbActiveKind,
    orbActiveValue: t.orbActiveValue,
  };
}

// =========================================================================
// 32 PRESERVED ORIGINAL IDS (enriched with setId + concrete stats)
// =========================================================================
const LEGACY_ACCESSORIES: AnimeAccessoryDef[] = [
  // HELM (8 legacy)
  buildEntry({
    id: 'acc_helm_konoha_band',
    name: 'Bandana Ninja de Konoha',
    anime: 'Naruto',
    slot: 'helm',
    rarity: 'común',
    price: 38,
    icon: '🥷',
    accentColor: '#38BDF8',
    secondaryColor: '#94A3B8',
    visualShape: 'band',
    setId: 'set_shinobi',
    stats: { hp: 45, def: 3, moveSpeedPct: 4 },
    description: 'Protector frontal metálico grabado con la hoja oculta de Konoha.',
    roomVisualNote: 'Cinta frontal azul-acero sobre tu miniatura en salas.',
  }),
  buildEntry({
    id: 'acc_helm_luffy_strawhat',
    name: 'Sombrero de Paja del Rey Pirata',
    anime: 'One Piece',
    slot: 'helm',
    rarity: 'legendario',
    price: 92,
    icon: '👒',
    accentColor: '#F59E0B',
    secondaryColor: '#EF4444',
    visualShape: 'straw_hat',
    setId: 'set_pirata',
    stats: { hp: 165, atk: 18, def: 7, critPct: 6 },
    description: 'El legendario sombrero dorado con cinta carmesí heredado de Shanks.',
    roomVisualNote: 'Sombrero dorado con cinta roja visible sobre tu guerrero.',
  }),
  buildEntry({
    id: 'acc_helm_saiyan_scouter',
    name: 'Rastreador Scouter Saiyajin',
    anime: 'Dragon Ball',
    slot: 'helm',
    rarity: 'raro',
    price: 54,
    icon: '📟',
    accentColor: '#22C55E',
    secondaryColor: '#86EFAC',
    visualShape: 'visor',
    setId: 'set_saiyan',
    stats: { hp: 65, critPct: 6, kiBonus: 14 },
    description: 'Visor táctico de élite usado para medir niveles de poder en combate.',
    roomVisualNote: 'Visor verde luminoso lateral en el sprite de sala.',
  }),
  buildEntry({
    id: 'acc_helm_gojo_blindfold',
    name: 'Venda de los Seis Ojos',
    anime: 'Jujutsu Kaisen',
    slot: 'helm',
    rarity: 'épico',
    price: 74,
    icon: '🕶️',
    accentColor: '#60A5FA',
    secondaryColor: '#1E293B',
    visualShape: 'visor',
    setId: 'set_maldicion',
    stats: { hp: 110, kiBonus: 26, critPct: 8, cooldownPct: 6 },
    description: 'Banda oscura de Satoru Gojo impregnada con energía del Infinito.',
    roomVisualNote: 'Banda azul-noche con brillo infinito en la frente.',
  }),
  buildEntry({
    id: 'acc_helm_ichigo_mask',
    name: 'Máscara Hollow Carmesí',
    anime: 'Bleach',
    slot: 'helm',
    rarity: 'épico',
    price: 78,
    icon: '🎭',
    accentColor: '#F8FAFC',
    secondaryColor: '#DC2626',
    visualShape: 'mask',
    setId: 'set_segador',
    stats: { atk: 16, hp: 95, critPct: 9, def: 4 },
    description: 'Fragmento de máscara Hollow de Ichigo Kurosaki con franjas rojas.',
    roomVisualNote: 'Cresta marfil y carmesí en el rostro de la miniatura.',
  }),
  buildEntry({
    id: 'acc_helm_pegasus_crown',
    name: 'Diadema de Pegaso Dorado',
    anime: 'Saint Seiya',
    slot: 'helm',
    rarity: 'legendario',
    price: 96,
    icon: '👑',
    accentColor: '#FDE047',
    secondaryColor: '#38BDF8',
    visualShape: 'crown',
    setId: 'set_cosmos',
    stats: { hp: 155, def: 9, kiBonus: 32, roomShield: 1 },
    roomEffectLabel: '+1 Escudo inicial en Sala',
    description: 'Corona alada forjada con polvo estelar del Santuario de Atena.',
    roomVisualNote: 'Diadema dorada con destello cósmico alado.',
  }),
  buildEntry({
    id: 'acc_helm_jotaro_cap',
    name: 'Gorra Estrella Platino',
    anime: "JoJo's Bizarre Adv.",
    slot: 'helm',
    rarity: 'raro',
    price: 56,
    icon: '🧢',
    accentColor: '#8B5CF6',
    secondaryColor: '#FACC15',
    visualShape: 'band',
    setId: 'set_nen_stand',
    stats: { hp: 70, atk: 8, def: 4, atkSpeedPct: 5 },
    description: 'Inconfundible gorra con insignia dorada de la familia Joestar.',
    roomVisualNote: 'Visera violeta con insignia dorada frontal.',
  }),
  buildEntry({
    id: 'acc_helm_pochita_crest',
    name: 'Cresta Motosierra Pochita',
    anime: 'Chainsaw Man',
    slot: 'helm',
    rarity: 'raro',
    price: 58,
    icon: '🪚',
    accentColor: '#F97316',
    secondaryColor: '#94A3B8',
    visualShape: 'crown',
    setId: 'set_nen_stand',
    stats: { atk: 11, hp: 60, critPct: 5 },
    description: 'Cuerda de arranque y filo naranja inspirado en el demonio motosierra.',
    roomVisualNote: 'Asta metálica naranja sobre el perfil en salas.',
  }),

  // ARMOR (8 legacy)
  buildEntry({
    id: 'acc_armor_saiyan_plate',
    name: 'Armadura Real Saiyajin',
    anime: 'Dragon Ball',
    slot: 'armor',
    rarity: 'épico',
    price: 76,
    icon: '🛡️',
    accentColor: '#2563EB',
    secondaryColor: '#FACC15',
    visualShape: 'vest',
    setId: 'set_saiyan',
    stats: { hp: 130, def: 8, atk: 10 },
    description: 'Coraza de combate del príncipe Vegeta diseñada para resistir gravedad extrema.',
    roomVisualNote: 'Hombreras azul-dorado rodeando tu guerrero en salas.',
  }),
  buildEntry({
    id: 'acc_armor_tanjiro_haori',
    name: 'Haori a Cuadros de Tanjiro',
    anime: 'Demon Slayer',
    slot: 'armor',
    rarity: 'raro',
    price: 52,
    icon: '👘',
    accentColor: '#10B981',
    secondaryColor: '#0F172A',
    visualShape: 'cape',
    setId: 'set_cazador_demonios',
    stats: { hp: 85, def: 5, moveSpeedPct: 4 },
    description: 'Tradicional haori esmeralda y negro del Cuerpo de Exterminadores.',
    roomVisualNote: 'Manto verde esmeralda tras tu miniatura al moverte.',
  }),
  buildEntry({
    id: 'acc_armor_survey_cloak',
    name: 'Capa Alas de la Libertad',
    anime: 'Attack on Titan',
    slot: 'armor',
    rarity: 'raro',
    price: 50,
    icon: '🧥',
    accentColor: '#15803D',
    secondaryColor: '#E2E8F0',
    visualShape: 'cape',
    setId: 'set_alquimia',
    stats: { hp: 75, def: 4, moveSpeedPct: 6, cooldownPct: 4 },
    description: 'Capa verde oliva de la Legión de Reconocimiento para maniobras rápidas.',
    roomVisualNote: 'Capa verde bosque con emblema alado detrás del sprite.',
  }),
  buildEntry({
    id: 'acc_armor_akatsuki_cloak',
    name: 'Capa Nubes Rojas Akatsuki',
    anime: 'Naruto',
    slot: 'armor',
    rarity: 'legendario',
    price: 94,
    icon: '☁️',
    accentColor: '#DC2626',
    secondaryColor: '#111827',
    visualShape: 'cape',
    setId: 'set_shinobi',
    stats: { hp: 150, atk: 16, def: 8, kiBonus: 20 },
    description: 'Túnica negra adornada con nubes carmesí de los ninjas renegados.',
    roomVisualNote: 'Manto oscuro con aura carmesí flotante.',
  }),
  buildEntry({
    id: 'acc_armor_blackbulls_cape',
    name: 'Manto de los Toros Negros',
    anime: 'Black Clover',
    slot: 'armor',
    rarity: 'raro',
    price: 55,
    icon: '🐂',
    accentColor: '#1E293B',
    secondaryColor: '#F59E0B',
    visualShape: 'cape',
    setId: 'set_antimagia',
    stats: { hp: 80, atk: 7, def: 5 },
    description: 'Capa corta de la orden mágica más indomable del Reino del Trébol.',
    roomVisualNote: 'Capa oscura con ribete dorado antimagia.',
  }),
  buildEntry({
    id: 'acc_armor_saitama_cape',
    name: 'Capa Blanca de Héroe Calvo',
    anime: 'One Punch Man',
    slot: 'armor',
    rarity: 'común',
    price: 42,
    icon: '🦸',
    accentColor: '#F8FAFC',
    secondaryColor: '#EF4444',
    visualShape: 'cape',
    setId: 'set_antimagia',
    stats: { hp: 55, def: 4, atk: 5 },
    description: 'Capa blanca impecable y traje amarillo de entrenamiento extremo.',
    roomVisualNote: 'Estela blanca limpia tras cada desplazamiento.',
  }),
  buildEntry({
    id: 'acc_armor_edward_coat',
    name: 'Abrigo Carmesí de Flamel',
    anime: 'Fullmetal Alchemist',
    slot: 'armor',
    rarity: 'épico',
    price: 72,
    icon: '⚗️',
    accentColor: '#B91C1C',
    secondaryColor: '#FDE047',
    visualShape: 'cape',
    setId: 'set_alquimia',
    stats: { hp: 120, def: 8, cooldownPct: 5 },
    description: 'Abrigo rojo de Edward Elric con la cruz de Flamel estampada en la espalda.',
    roomVisualNote: 'Manto rojo alquímico envolviendo el contorno.',
  }),
  buildEntry({
    id: 'acc_armor_shanks_coat',
    name: 'Abrigo de Capitán Pelirrojo',
    anime: 'One Piece',
    slot: 'armor',
    rarity: 'legendario',
    price: 95,
    icon: '🏴‍☠️',
    accentColor: '#0F172A',
    secondaryColor: '#F43F5E',
    visualShape: 'vest',
    setId: 'set_pirata',
    stats: { hp: 170, def: 9, atk: 15, roomShield: 1 },
    roomEffectLabel: '+1 Escudo inicial en Sala',
    description: 'Capa de los Cuatro Emperadores llevada sobre los hombros con Haki del Rey.',
    roomVisualNote: 'Capa imperial oscura con chispas rojas.',
  }),

  // RING (8 legacy)
  buildEntry({
    id: 'acc_ring_akatsuki_seal',
    name: 'Anillo Escarlata de Itachi',
    anime: 'Naruto',
    slot: 'ring',
    rarity: 'épico',
    price: 68,
    icon: '💍',
    accentColor: '#EF4444',
    secondaryColor: '#FCA5A5',
    visualShape: 'aura_ring',
    setId: 'set_shinobi',
    stats: { atk: 14, critPct: 8, kiBonus: 16 },
    description: 'Anillo con el kanji Bermellón usado por los miembros de Akatsuki.',
    roomVisualNote: 'Anillo orbital escarlata girando en torno al personaje.',
  }),
  buildEntry({
    id: 'acc_ring_shadow_monarch',
    name: 'Sello del Monarca de las Sombras',
    anime: 'Solo Leveling',
    slot: 'ring',
    rarity: 'legendario',
    price: 98,
    icon: '🖤',
    accentColor: '#8B5CF6',
    secondaryColor: '#38BDF8',
    visualShape: 'orb_orbit',
    setId: 'set_monarca',
    stats: { atk: 20, critPct: 12, cooldownPct: 8, roomWaveDmgPct: 10 },
    roomEffectLabel: '+10% Daño en Oleadas',
    description: 'Anillo de Sung Jin-Woo que resuena con el ejército de sombras.',
    roomVisualNote: 'Orbe violeta oscuro orbitando tu miniatura.',
  }),
  buildEntry({
    id: 'acc_ring_hunter_badge',
    name: 'Anillo Licencia de Cazador',
    anime: 'Hunter x Hunter',
    slot: 'ring',
    rarity: 'común',
    price: 36,
    icon: '🪪',
    accentColor: '#38BDF8',
    secondaryColor: '#FACC15',
    visualShape: 'aura_ring',
    setId: 'set_nen_stand',
    stats: { atk: 6, critPct: 4, kiBonus: 8 },
    description: 'Sello de acero reservado para quienes superaron el Examen del Cazador.',
    roomVisualNote: 'Aro celeste giratorio alrededor del guerrero.',
  }),
  buildEntry({
    id: 'acc_ring_sukuna_curse',
    name: 'Sello del Relicario Maldito',
    anime: 'Jujutsu Kaisen',
    slot: 'ring',
    rarity: 'épico',
    price: 75,
    icon: '🩸',
    accentColor: '#DC2626',
    secondaryColor: '#A855F7',
    visualShape: 'aura_ring',
    setId: 'set_maldicion',
    stats: { atk: 16, critPct: 9, roomWaveDmgPct: 8 },
    roomEffectLabel: '+8% Daño en Oleadas',
    description: 'Tatuaje anular de energía maldita concentrada del Rey de las Maldiciones.',
    roomVisualNote: 'Aro de runas oscuras y carmesí en órbita.',
  }),
  buildEntry({
    id: 'acc_ring_alchemist_watch',
    name: 'Reloj de Alquimista Estatal',
    anime: 'Fullmetal Alchemist',
    slot: 'ring',
    rarity: 'raro',
    price: 54,
    icon: '⌚',
    accentColor: '#CBD5E1',
    secondaryColor: '#38BDF8',
    visualShape: 'orb_orbit',
    setId: 'set_alquimia',
    stats: { atk: 9, cooldownPct: 7, kiBonus: 12 },
    description: 'Emblema de plata de la milicia de Amestris grabado con la fecha del juramento.',
    roomVisualNote: 'Relicario plateado orbitando suave al guerrero.',
  }),
  buildEntry({
    id: 'acc_ring_shinigami_badge',
    name: 'Insignia de Shinigami Sustituto',
    anime: 'Bleach',
    slot: 'ring',
    rarity: 'raro',
    price: 52,
    icon: '💀',
    accentColor: '#F97316',
    secondaryColor: '#F8FAFC',
    visualShape: 'aura_ring',
    setId: 'set_segador',
    stats: { atk: 10, atkSpeedPct: 6, kiBonus: 10 },
    description: 'Medallón espiritual de Karakura que condensa el Reiatsu del portador.',
    roomVisualNote: 'Aura espiritual naranja girando en órbita.',
  }),
  buildEntry({
    id: 'acc_ring_spirit_yusuke',
    name: 'Anillo de Energía Espiritual',
    anime: 'Yu Yu Hakusho',
    slot: 'ring',
    rarity: 'común',
    price: 40,
    icon: '🧿',
    accentColor: '#0EA5E9',
    secondaryColor: '#2DD4BF',
    visualShape: 'orb_orbit',
    setId: 'set_celestial',
    stats: { atk: 7, kiBonus: 12 },
    description: 'Concentrador de Reigun usado por el Detective Espiritual Yusuke Urameshi.',
    roomVisualNote: 'Esfera turquesa de energía espiritual en órbita.',
  }),
  buildEntry({
    id: 'acc_ring_potara_z',
    name: 'Pendiente Sello Kaio-shin',
    anime: 'Dragon Ball',
    slot: 'ring',
    rarity: 'legendario',
    price: 90,
    icon: '✨',
    accentColor: '#FACC15',
    secondaryColor: '#22C55E',
    visualShape: 'orb_orbit',
    setId: 'set_cosmos',
    stats: { atk: 19, critPct: 11, kiBonus: 28, atkSpeedPct: 8 },
    description: 'Reliquia dorada de los dioses de la creación que simboliza la unión de poder.',
    roomVisualNote: 'Destello dorado-esmeralda orbitando junto al sprite.',
  }),

  // AMULET (8 legacy)
  buildEntry({
    id: 'acc_amulet_4star_ball',
    name: 'Esfera del Dragón de 4 Estrellas',
    anime: 'Dragon Ball',
    slot: 'amulet',
    rarity: 'legendario',
    price: 96,
    icon: '🟠',
    accentColor: '#F97316',
    secondaryColor: '#EF4444',
    visualShape: 'star_crest',
    setId: 'set_saiyan',
    stats: { hp: 140, atk: 16, kiBonus: 30, roomHealPct: 5 },
    roomEffectLabel: '+5% Curación al limpiar Sala',
    description: 'El tesoro más querido de Goku, irradiando luz ámbar con cuatro estrellas.',
    roomVisualNote: 'Emblema esférico naranja brillante en tu pecho/halo.',
  }),
  buildEntry({
    id: 'acc_amulet_hanafuda',
    name: 'Pendiente Hanafuda del Sol',
    anime: 'Demon Slayer',
    slot: 'amulet',
    rarity: 'épico',
    price: 70,
    icon: '🌅',
    accentColor: '#F43F5E',
    secondaryColor: '#F8FAFC',
    visualShape: 'star_crest',
    setId: 'set_cazador_demonios',
    stats: { atk: 13, hp: 90, critPct: 7, roomHealPct: 4 },
    roomEffectLabel: '+4% Curación al limpiar Sala',
    description: 'Talismán solar heredado por los portadores de la Respiración del Sol.',
    roomVisualNote: 'Destello solar nacarado pulsando en sala.',
  }),
  buildEntry({
    id: 'acc_amulet_grimoire5',
    name: 'Grimorio del Trébol de 5 Hojas',
    anime: 'Black Clover',
    slot: 'amulet',
    rarity: 'épico',
    price: 76,
    icon: '📕',
    accentColor: '#EF4444',
    secondaryColor: '#1E293B',
    visualShape: 'star_crest',
    setId: 'set_antimagia',
    stats: { atk: 16, hp: 85, roomWaveDmgPct: 10 },
    roomEffectLabel: '+10% Daño en Oleadas',
    description: 'Tomo prohibido donde habita la antimagia carmesí de Asta.',
    roomVisualNote: 'Runa oscura y roja proyectada junto al personaje.',
  }),
  buildEntry({
    id: 'acc_amulet_allmight_emblem',
    name: 'Medalla Símbolo de la Paz',
    anime: 'My Hero Academia',
    slot: 'amulet',
    rarity: 'raro',
    price: 54,
    icon: '🏅',
    accentColor: '#3B82F6',
    secondaryColor: '#FACC15',
    visualShape: 'star_crest',
    setId: 'set_antimagia',
    stats: { hp: 80, atk: 9, def: 4 },
    description: 'Emblema dorado inspirado en el legado heroico de One For All.',
    roomVisualNote: 'Chispa azul-dorada estilo One For All.',
  }),
  buildEntry({
    id: 'acc_amulet_kurapika_chain',
    name: 'Cadena del Juicio de Kurapika',
    anime: 'Hunter x Hunter',
    slot: 'amulet',
    rarity: 'raro',
    price: 58,
    icon: '⛓️',
    accentColor: '#94A3B8',
    secondaryColor: '#EF4444',
    visualShape: 'star_crest',
    setId: 'set_nen_stand',
    stats: { atk: 10, hp: 65, critPct: 6 },
    description: 'Eslabón de Nen materializado por el último superviviente del clan Kurta.',
    roomVisualNote: 'Brillo plateado con núcleo escarlata.',
  }),
  buildEntry({
    id: 'acc_amulet_kasaka_fang',
    name: 'Colgante Colmillo de Kasaka',
    anime: 'Solo Leveling',
    slot: 'amulet',
    rarity: 'común',
    price: 44,
    icon: '🗡️',
    accentColor: '#06B6D4',
    secondaryColor: '#A855F7',
    visualShape: 'star_crest',
    setId: 'set_monarca',
    stats: { atk: 7, hp: 45, critPct: 4 },
    description: 'Reliquia de mazmorra forjada del primer jefe derrotado por Jin-Woo.',
    roomVisualNote: 'Destello cian-violeta en el aura de sala.',
  }),
  buildEntry({
    id: 'acc_amulet_mera_fruit',
    name: 'Talismán Mera Mera de Ace',
    anime: 'One Piece',
    slot: 'amulet',
    rarity: 'épico',
    price: 78,
    icon: '🔥',
    accentColor: '#FB923C',
    secondaryColor: '#EF4444',
    visualShape: 'star_crest',
    setId: 'set_pirata',
    stats: { atk: 15, hp: 95, roomWaveDmgPct: 9 },
    roomEffectLabel: '+9% Daño en Oleadas',
    description: 'Fruta espiral ardiente en miniatura que honra la voluntad del Puño de Fuego.',
    roomVisualNote: 'Llama espiral cálida danzando junto al sprite.',
  }),
  buildEntry({
    id: 'acc_amulet_joestar_star',
    name: 'Estrella Dorada Joestar',
    anime: "JoJo's Bizarre Adv.",
    slot: 'amulet',
    rarity: 'común',
    price: 42,
    icon: '⭐',
    accentColor: '#C084FC',
    secondaryColor: '#FDE047',
    visualShape: 'star_crest',
    setId: 'set_nen_stand',
    stats: { hp: 50, kiBonus: 10, critPct: 3 },
    description: 'La icónica marca estelar del destino heredada de generación en generación.',
    roomVisualNote: 'Estrella dorada brillante sobre tu aura.',
  }),
];

// =========================================================================
// COMPACT STRUCTURED CATALOG DATA: +184 NEW ANIME PIECES (TOTAL 216 = 24 x 9)
// =========================================================================
type BlueprintRow = [
  id: string,
  name: string,
  anime: string,
  rarity: ShopItemRarity,
  icon: string,
  accentColor: string,
  secondaryColor: string,
  setId: string,
  description: string,
  roomEffectLabel?: string,
  orbActiveKind?: OrbActiveKind,
  orbActiveValue?: number,
];

const RARITY_PRICE_MAP: Record<ShopItemRarity, number> = {
  común: 34,
  raro: 52,
  épico: 72,
  legendario: 96,
  mítico: 132,
};

function computeStatsForRow(
  slot: AccessorySlot,
  rarity: ShopItemRarity,
  idx: number,
  orbKind?: OrbActiveKind
): AccessoryStats {
  const tierMult =
    rarity === 'mítico'
      ? 3.25
      : rarity === 'legendario'
      ? 2.6
      : rarity === 'épico'
      ? 1.95
      : rarity === 'raro'
      ? 1.4
      : 1.0;
  const v = (idx % 3) - 1; // -1, 0, +1 subtle variety
  switch (slot) {
    case 'helm':
      return {
        hp: Math.round((50 + v * 6) * tierMult),
        def: Math.max(2, Math.round(3.2 * tierMult)),
        critPct: Math.max(2, Math.round((2.6 + (idx % 2)) * tierMult)),
        kiBonus: Math.round(8 * tierMult),
      };
    case 'armor':
      return {
        hp: Math.round((62 + v * 8) * tierMult),
        def: Math.max(3, Math.round(3.8 * tierMult)),
        atk: Math.round(4 * tierMult),
        ...(rarity === 'mítico'
          ? { roomShield: 2 }
          : rarity === 'legendario'
          ? { roomShield: 1 }
          : {}),
      };
    case 'ring':
      return {
        atk: Math.round((7 + (idx % 2)) * tierMult),
        critPct: Math.max(3, Math.round(4 * tierMult)),
        kiBonus: Math.round(8 * tierMult),
        atkSpeedPct: Math.round(3 * tierMult),
      };
    case 'amulet':
      return {
        hp: Math.round(45 * tierMult),
        atk: Math.round(6 * tierMult),
        kiBonus: Math.round(10 * tierMult),
        roomHealPct:
          rarity === 'mítico'
            ? 7
            : rarity === 'legendario'
            ? 5
            : rarity === 'épico'
            ? 4
            : rarity === 'raro'
            ? 3
            : 2,
      };
    case 'gloves':
      return {
        atk: Math.round((7 + (idx % 3)) * tierMult),
        atkSpeedPct: Math.round((5 + (idx % 2)) * tierMult),
        critPct: Math.max(3, Math.round(3.8 * tierMult)),
      };
    case 'boots':
      return {
        moveSpeedPct: Math.round((5 + (idx % 2)) * tierMult),
        cooldownPct: Math.round((4 + (idx % 2)) * tierMult),
        def: Math.max(2, Math.round(2.4 * tierMult)),
        hp: Math.round(28 * tierMult),
      };
    case 'weapon':
      return {
        atk: Math.round((11 + (idx % 3)) * tierMult),
        critPct: Math.max(3, Math.round(3.5 * tierMult)),
        roomWaveDmgPct: Math.round(4.5 * tierMult),
      };
    case 'halo':
      return {
        kiBonus: Math.round((14 + (idx % 3) * 2) * tierMult),
        def: Math.max(2, Math.round(2.8 * tierMult)),
        hp: Math.round(42 * tierMult),
        roomHealPct:
          rarity === 'mítico'
            ? 7
            : rarity === 'legendario'
            ? 5
            : rarity === 'épico'
            ? 4
            : rarity === 'raro'
            ? 3
            : 2,
      };
    case 'orb': {
      const shieldBonus =
        rarity === 'mítico'
          ? 2
          : orbKind === 'shield' || orbKind === 'barrier' || rarity === 'legendario'
          ? 1
          : 0;
      return {
        kiBonus: Math.round(11 * tierMult),
        atk: Math.round(5 * tierMult),
        roomWaveDmgPct: Math.round(4 * tierMult),
        roomHealPct: orbKind === 'heal' ? Math.max(3, Math.round(2.2 * tierMult)) : 2,
        ...(shieldBonus > 0 ? { roomShield: shieldBonus } : {}),
      };
    }
  }
}

function buildRowsForSlot(
  slot: AccessorySlot,
  visualShape: AccessoryVisualStyle,
  rows: BlueprintRow[]
): AnimeAccessoryDef[] {
  return rows.map((row, idx) => {
    const [
      id,
      name,
      anime,
      rarity,
      icon,
      accentColor,
      secondaryColor,
      setId,
      description,
      roomEffectLabel,
      orbActiveKind,
      orbActiveValue,
    ] = row;
    const price = RARITY_PRICE_MAP[rarity] + ((idx % 4) * 2 - 2);
    const stats = computeStatsForRow(slot, rarity, idx, orbActiveKind);
    return buildEntry({
      id,
      name,
      anime,
      slot,
      rarity,
      price,
      icon,
      accentColor,
      secondaryColor,
      visualShape,
      setId,
      stats,
      description,
      roomVisualNote: `Aura ${name} activa durante incursiones en Salas.`,
      roomEffectLabel:
        roomEffectLabel ||
        (stats.roomShield
          ? `+${stats.roomShield} Escudo inicial en Sala`
          : stats.roomHealPct
          ? `+${stats.roomHealPct}% Curación al limpiar Sala`
          : stats.roomWaveDmgPct
          ? `+${stats.roomWaveDmgPct}% Daño en Oleadas`
          : undefined),
      orbActiveKind,
      orbActiveValue,
    });
  });
}

// 16 additional HELM items (8 + 16 = 24)
const EXTRA_HELM_ROWS: BlueprintRow[] = [
  ['acc_helm_naruto_sage', 'Cinta Modo Sabio Monte Myoboku', 'Naruto', 'épico', '🐸', '#F97316', '#FACC15', 'set_shinobi', 'Diadema que canaliza energía natural equilibrada en la frente.'],
  ['acc_helm_kakashi_band', 'Protector Ojo Sharingan', 'Naruto', 'raro', '👁️', '#EF4444', '#1E293B', 'set_shinobi', 'Bandana inclinada que agudiza los reflejos ante ataques sorpresa.'],
  ['acc_helm_vegeta_scouter_red', 'Visor Imperial Carmesí', 'Dragon Ball', 'común', '🔴', '#EF4444', '#94A3B8', 'set_saiyan', 'Modelo clásico de rastreador rojo de exploración planetaria.'],
  ['acc_helm_piccolo_turban', 'Turbante Blanco Namekiano', 'Dragon Ball', 'raro', '👳', '#F8FAFC', '#7C3AED', 'set_cosmos', 'Prenda pesada de entrenamiento mental usada por Piccolo.'],
  ['acc_helm_zoro_bandana', 'Pañuelo Negro del Espadachín', 'One Piece', 'épico', '🏴‍☠️', '#0F172A', '#22C55E', 'set_pirata', 'Zoro se lo ata en la frente antes de liberar cortes serios.'],
  ['acc_helm_chopper_hat', 'Gorro Rosa de Drum', 'One Piece', 'común', '🎩', '#EC4899', '#38BDF8', 'set_pirata', 'Sombrero con cruz médica que fortalece resistencia física.'],
  ['acc_helm_inosuke_mask', 'Máscara Jabalí de la Montaña', 'Demon Slayer', 'raro', '🐗', '#94A3B8', '#38BDF8', 'set_cazador_demonios', 'Casco salvaje que potencia instinto y ataques cuerpo a cuerpo.'],
  ['acc_helm_sabito_fox', 'Máscara Zorro Protectora', 'Demon Slayer', 'común', '🦊', '#F8FAFC', '#FB7185', 'set_cazador_demonios', 'Máscara tallada de Urokodaki para proteger a jóvenes cazadores.'],
  ['acc_helm_itadori_hood', 'Capucha Carmesí de Jujutsu', 'Jujutsu Kaisen', 'común', '🥋', '#EF4444', '#0F172A', 'set_maldicion', 'Cuello alto deportivo reforzado contra golpes malditos.'],
  ['acc_helm_geto_band', 'Diadema del Manipulador', 'Jujutsu Kaisen', 'raro', '📿', '#8B5CF6', '#FACC15', 'set_maldicion', 'Cinta mística que estabiliza grandes reservas de energía oscura.'],
  ['acc_helm_kenpachi_eyepatch', 'Parche Supresor de Reiatsu', 'Bleach', 'épico', '🏴', '#1E293B', '#FACC15', 'set_segador', 'Al llevarlo contiene energía inmensa lista para estallar.'],
  ['acc_helm_urahara_hat', 'Sombrero a Rayas de Urahara', 'Bleach', 'raro', '👒', '#22C55E', '#F8FAFC', 'set_segador', 'Sombrero pescador táctico de mente estratégica brillante.'],
  ['acc_helm_igris_plume', 'Yelmo de Pluma Carmesí Igris', 'Solo Leveling', 'legendario', '🪖', '#DC2626', '#1E1B4B', 'set_monarca', 'Casco del caballero sombrío fiel al Monarca de las Sombras.'],
  ['acc_helm_tusk_hood', 'Corona Chamánica de Sombras', 'Solo Leveling', 'épico', '🔮', '#7C3AED', '#38BDF8', 'set_monarca', 'Yelmo rúnico que amplifica el daño crítico de hechizos.'],
  ['acc_helm_alphonse_helm', 'Yelmo de Acero Alquimista', 'Fullmetal Alchemist', 'legendario', '🤖', '#CBD5E1', '#EF4444', 'set_alquimia', 'Casco sellado con runa de sangre que otorga defensa titánica.'],
  ['acc_helm_kaneki_mask', 'Máscara de Parche Oscuro', 'Tokyo Ghoul', 'épico', '😷', '#0F172A', '#EF4444', 'set_celestial', 'Máscara de cuero negro que despierta reflejos voraces.'],
];

// 16 additional ARMOR items (8 + 16 = 24)
const EXTRA_ARMOR_ROWS: BlueprintRow[] = [
  ['acc_armor_goku_gi', 'Dogi Naranja Maestro Kame', 'Dragon Ball', 'épico', '🥋', '#FF6B00', '#1D4ED8', 'set_saiyan', 'Traje de artes marciales liviano pero resistente a impactos de Ki.'],
  ['acc_armor_whis_garb', 'Túnica de Entrenamiento Divino', 'Dragon Ball', 'legendario', '✨', '#DC2626', '#38BDF8', 'set_celestial', 'Vestimenta angélica con insignia de Whis para dominar el Ultra Instinto.'],
  ['acc_armor_minato_coat', 'Capa Blanca del Relámpago Amarillo', 'Naruto', 'legendario', '⚡', '#F8FAFC', '#FACC15', 'set_shinobi', 'Abrigo de Hokage con llamas doradas en el borde inferior.'],
  ['acc_armor_gaara_gourd', 'Armadura de Arena Compacta', 'Naruto', 'raro', '🏜️', '#D97706', '#92400E', 'set_shinobi', 'Capa protectora de arena mineralizada que absorbe golpes.'],
  ['acc_armor_zoro_haramaki', 'Faja Verde y Haori de Wano', 'One Piece', 'raro', '🟢', '#16A34A', '#0F172A', 'set_pirata', 'Atuendo de samurái errante ideal para duelos de espada.'],
  ['acc_armor_doflamingo_coat', 'Abrigo de Plumas Flamenco', 'One Piece', 'épico', '🦩', '#EC4899', '#F8FAFC', 'set_pirata', 'Capa vistosa que intimida enemigos e incrementa resistencia.'],
  ['acc_armor_rengoku_haori', 'Haori Llamas del Pilar', 'Demon Slayer', 'legendario', '🔥', '#F97316', '#FACC15', 'set_cazador_demonios', 'Manto ardiente blanco y rojo de Kyojuro Rengoku.'],
  ['acc_armor_giyu_haori', 'Haori Bicolor del Agua', 'Demon Slayer', 'épico', '🌊', '#0EA5E9', '#B91C1C', 'set_cazador_demonios', 'Prenda dividida en calma acuática y patrón geométrico carmesí.'],
  ['acc_armor_zenitsu_haori', 'Haori Triángulos del Trueno', 'Demon Slayer', 'común', '⚡', '#FACC15', '#F97316', 'set_cazador_demonios', 'Haori amarillo brillante que acompaña embestidas eléctricas.'],
  ['acc_armor_megumi_uniform', 'Uniforme de Sombras Ten', 'Jujutsu Kaisen', 'común', '🌑', '#1E293B', '#38BDF8', 'set_maldicion', 'Saco azul oscuro de la Escuela de Hechicería de Tokio.'],
  ['acc_armor_toji_shirt', 'Malla Táctica Restricción Celestial', 'Jujutsu Kaisen', 'épico', '🖤', '#0F172A', '#94A3B8', 'set_maldicion', 'Prenda ajustada de combate físico sin ataduras mágicas.'],
  ['acc_armor_byakuya_haori', 'Haori Blanco de Capitán', 'Bleach', 'épico', '🌸', '#F8FAFC', '#F472B6', 'set_segador', 'Capa ceremonial de la 6.ª División con bufanda plateada.'],
  ['acc_armor_shinigami_shihakusho', 'Shihakusho Tradicional', 'Bleach', 'común', '👘', '#0F172A', '#F8FAFC', 'set_segador', 'Uniforme clásico negro de los Segadores de Almas.'],
  ['acc_armor_jinwoo_monarch_coat', 'Abrigo Largo del Monarca', 'Solo Leveling', 'legendario', '🧥', '#1E1B4B', '#8B5CF6', 'set_monarca', 'Gabardina oscura envuelta en neblina violeta abisal.'],
  ['acc_armor_mustang_uniform', 'Uniforme Alquimista de Fuego', 'Fullmetal Alchemist', 'raro', '🔥', '#1D4ED8', '#F8FAFC', 'set_alquimia', 'Casaca militar de Amestris resistente a explosiones térmicas.'],
  ['acc_armor_golden_cloth', 'Armadura Dorada del Santuario', 'Saint Seiya', 'legendario', '🌟', '#FACC15', '#F59E0B', 'set_cosmos', 'Armadura sagrada bañada por luz solar eterna y cosmos dorado.'],
];

// 16 additional RING items (8 + 16 = 24)
const EXTRA_RING_ROWS: BlueprintRow[] = [
  ['acc_ring_time_ring', 'Anillo del Tiempo Kaioshin', 'Dragon Ball', 'épico', '⏳', '#94A3B8', '#22C55E', 'set_cosmos', 'Sortija plateada capaz de distorsionar líneas temporales en batalla.'],
  ['acc_ring_dragon_crest', 'Sello de Shenlong Dorado', 'Dragon Ball', 'raro', '🐲', '#22C55E', '#FACC15', 'set_saiyan', 'Anillo tallado con escamas esmeralda que amplifica el Ki.'],
  ['acc_ring_uchiha_fan', 'Anillo Abanico Uchiha', 'Naruto', 'raro', '🪭', '#EF4444', '#F8FAFC', 'set_shinobi', 'Emblema del clan maestro del fuego y genjutsu.'],
  ['acc_ring_minato_kunai', 'Sello Hiraishin Marcado', 'Naruto', 'legendario', '⚡', '#FACC15', '#38BDF8', 'set_shinobi', 'Runa espacial grabada para teletransportes y golpes veloces.'],
  ['acc_ring_log_pose', 'Anillo Log Pose del Nuevo Mundo', 'One Piece', 'raro', '🧭', '#38BDF8', '#F59E0B', 'set_pirata', 'Brújula triple de muñeca que orienta golpes hacia jefes.'],
  ['acc_ring_haki_band', 'Aro de Haki de Armadura', 'One Piece', 'épico', '🥊', '#1E293B', '#EF4444', 'set_pirata', 'Concentra energía invisible negra-carmesí en cada impacto.'],
  ['acc_ring_wisteria_seal', 'Anillo Flor de Glicinia', 'Demon Slayer', 'común', '🪻', '#A855F7', '#E9D5FF', 'set_cazador_demonios', 'Talismán aromático que debilita a criaturas demoníacas.'],
  ['acc_ring_muichiro_mist', 'Anillo de la Niebla', 'Demon Slayer', 'épico', '🌫️', '#38BDF8', '#CBD5E1', 'set_cazador_demonios', 'Sortija ligera que acelera cortes y evasiones.'],
  ['acc_ring_gojo_hollow', 'Aro Púrpura Vacío', 'Jujutsu Kaisen', 'legendario', '🟣', '#A855F7', '#EF4444', 'set_maldicion', 'Convergencia de rojo y azul en una esfera aniquiladora.'],
  ['acc_ring_nanami_ratio', 'Anillo Proporción 7:3', 'Jujutsu Kaisen', 'raro', '📐', '#FACC15', '#38BDF8', 'set_maldicion', 'Marca el punto débil exacto del enemigo para golpes críticos.'],
  ['acc_ring_hollow_chain', 'Eslabón Espiritual Espada', 'Bleach', 'raro', '⛓️', '#E2E8F0', '#22C55E', 'set_segador', 'Fragmento de cadena espiritual con gran densidad de Reiatsu.'],
  ['acc_ring_aizen_hogyoku', 'Anillo Cristal Hogyoku', 'Bleach', 'legendario', '💎', '#38BDF8', '#A855F7', 'set_celestial', 'Gema cristalina que adapta tu poder al límite de la sala.'],
  ['acc_ring_beru_mandible', 'Anillo Quijada de Beru', 'Solo Leveling', 'épico', '🐜', '#7C3AED', '#2DD4BF', 'set_monarca', 'Trofeo del Rey Hormiga que multiplica cadencia y letalidad.'],
  ['acc_ring_crimson_clover', 'Sortija Trébol Carmesí', 'Black Clover', 'común', '🍀', '#EF4444', '#FACC15', 'set_antimagia', 'Símbolo mágico sencillo para aprendices del reino.'],
  ['acc_ring_killua_yoyo', 'Anillo Eléctrico Godspeed', 'Hunter x Hunter', 'épico', '⚡', '#38BDF8', '#F8FAFC', 'set_nen_stand', 'Conduce corriente Nen por tus dedos acelerando ataques.'],
  ['acc_ring_dio_arrow', 'Sortija Flecha Réquiem', "JoJo's Bizarre Adv.", 'legendario', '🏹', '#FACC15', '#8B5CF6', 'set_nen_stand', 'Reliquia dorada capaz de despertar el potencial máximo del Stand.'],
];

// 16 additional AMULET items (8 + 16 = 24)
const EXTRA_AMULET_ROWS: BlueprintRow[] = [
  ['acc_amulet_senzu_pouch', 'Saquito de Semillas del Ermitaño', 'Dragon Ball', 'épico', '🫘', '#22C55E', '#D97706', 'set_saiyan', 'Reserva curativa mística que recupera vitalidad tras cada sala.'],
  ['acc_amulet_radar_dragon', 'Radar del Dragón Portátil', 'Dragon Ball', 'común', '📡', '#F8FAFC', '#22C55E', 'set_saiyan', 'Localizador de frecuencias que optimiza energía en incursiones.'],
  ['acc_amulet_tsunade_necklace', 'Collar del Primer Hokage', 'Naruto', 'legendario', '💚', '#10B981', '#FACC15', 'set_shinobi', 'Cristal legendario que revitaliza chakra y vida al vencer oleadas.'],
  ['acc_amulet_naruto_toad', 'Monedero Gama-chan de Suerte', 'Naruto', 'común', '🐸', '#22C55E', '#FACC15', 'set_shinobi', 'Amuleto simpático que trae buena fortuna en cada incursión.'],
  ['acc_amulet_vivre_card', 'Vivre Card del Vínculo', 'One Piece', 'raro', '📜', '#F8FAFC', '#F59E0B', 'set_pirata', 'Papel indestructible que señala aliados y fortalece la voluntad.'],
  ['acc_amulet_gomu_heart', 'Talismán Tambor de Liberación', 'One Piece', 'legendario', '🥁', '#F8FAFC', '#C084FC', 'set_pirata', 'Late con ritmo blanco celestial elevando energía y curación.'],
  ['acc_amulet_nezuko_bamboo', 'Bambú Protector Esmeralda', 'Demon Slayer', 'común', '🎋', '#22C55E', '#FB7185', 'set_cazador_demonios', 'Talismán de autocontrol y calma ante hordas agresivas.'],
  ['acc_amulet_shinobu_pin', 'Broche Mariposa de Shinobu', 'Demon Slayer', 'raro', '🦋', '#A855F7', '#2DD4BF', 'set_cazador_demonios', 'Adorno delicado imbuido con toxina de glicinia.'],
  ['acc_amulet_sukuna_finger_seal', 'Talismán Sellado de Ryomen', 'Jujutsu Kaisen', 'épico', '📜', '#DC2626', '#F8FAFC', 'set_maldicion', 'Pergamino protector que canaliza energía maldita sin desbordar.'],
  ['acc_amulet_yuta_ring_pendant', 'Colgante Promesa de Rika', 'Jujutsu Kaisen', 'legendario', '💍', '#38BDF8', '#E2E8F0', 'set_maldicion', 'Reliquia sentimental que desata inmenso caudal de energía.'],
  ['acc_amulet_rukia_ribbon', 'Colgante Hielo Sode no Shirayuki', 'Bleach', 'raro', '❄️', '#BAE6FD', '#F8FAFC', 'set_segador', 'Listón níveo de poder glacial elegante.'],
  ['acc_amulet_urahara_fan', 'Talismán Benihime Carmesí', 'Bleach', 'épico', '🪭', '#EF4444', '#FDE047', 'set_segador', 'Reliquia escarlata que potencia ondas cortantes.'],
  ['acc_amulet_system_heart', 'Corazón Negro del Arquitecto', 'Solo Leveling', 'legendario', '💜', '#7C3AED', '#0F172A', 'set_monarca', 'Fuente oculta que multiplica maná sombrío y curación por baja.'],
  ['acc_amulet_stone_philosopher', 'Piedra Filosofal Sintética', 'Fullmetal Alchemist', 'legendario', '🔴', '#DC2626', '#FACC15', 'set_alquimia', 'Núcleo alquímico carmesí de transmutación sin límites.'],
  ['acc_amulet_athena_shield_charm', 'Medallón Égida de Atena', 'Saint Seiya', 'raro', '🛡️', '#FACC15', '#38BDF8', 'set_cosmos', 'Dije dorado que refuerza escudo y estabilidad de cosmos.'],
  ['acc_amulet_meliodas_dragon', 'Emblema Ira del Dragón', 'Seven Deadly Sins', 'épico', '🐉', '#EF4444', '#7C3AED', 'set_celestial', 'Símbolo demoníaco que responde con contraataque feroz.'],
];

// =========================================================================
// 5 NEW SLOTS — 24 ANIME ITEMS PER SLOT (120 ITEMS)
// =========================================================================

// SLOT 5: Guantes / Brazaletes (gloves) — 24 items
const GLOVES_ROWS: BlueprintRow[] = [
  ['acc_gloves_saiyan_weighted', 'Muñequeras Pesadas de Kame', 'Dragon Ball', 'común', '🥊', '#1D4ED8', '#F8FAFC', 'set_saiyan', 'Brazaletes pesados de entrenamiento que aumentan velocidad al soltarse.'],
  ['acc_gloves_vegeta_white', 'Guantes Blancos Real Saiyajin', 'Dragon Ball', 'raro', '🧤', '#F8FAFC', '#2563EB', 'set_saiyan', 'Guantes clásicos de combate diseñados para ráfagas rápidas de Ki.'],
  ['acc_gloves_broly_restraint', 'Brazaletes Dorados Desatados', 'Dragon Ball', 'épico', '⚡', '#22C55E', '#FACC15', 'set_saiyan', 'Contienen poder berserker listos para liberar golpes críticos.'],
  ['acc_gloves_ultrainstinct_wraps', 'Vendas Plateadas Ultra Instinto', 'Dragon Ball', 'legendario', '✨', '#E2E8F0', '#38BDF8', 'set_celestial', 'Permiten reaccionar y golpear de forma autónoma a máxima cadencia.'],
  ['acc_gloves_naruto_chakra', 'Guantes de Chakra Nueve Colas', 'Naruto', 'legendario', '🦊', '#F97316', '#FACC15', 'set_shinobi', 'Envuelven los puños en manto dorado de Kurama.'],
  ['acc_gloves_rocklee_bandages', 'Vendas de Loto de Konoha', 'Naruto', 'común', '🩹', '#F8FAFC', '#16A34A', 'set_shinobi', 'Vendaje firme para encadenar golpes de Taijutsu veloz.'],
  ['acc_gloves_sakura_gauntlet', 'Guantes Impacto Chakra', 'Naruto', 'raro', '💥', '#EC4899', '#F8FAFC', 'set_shinobi', 'Concentran chakra en los nudillos para impactos demoledores.'],
  ['acc_gloves_luffy_haki', 'Brazales Goma Haki del Rey', 'One Piece', 'legendario', '👊', '#EF4444', '#1E293B', 'set_pirata', 'Puños recubiertos en relámpagos negros-carmesí de Haki avanzado.'],
  ['acc_gloves_franky_iron', 'Guanteletes Súper Acero BF-37', 'One Piece', 'épico', '🦾', '#38BDF8', '#EF4444', 'set_pirata', 'Brazos acorazados de carpintero ciborg para impactos pesados.'],
  ['acc_gloves_sabo_dragonclaw', 'Garra del Dragón Ardiente', 'One Piece', 'épico', '🐉', '#FB923C', '#1E293B', 'set_pirata', 'Guantes de técnica Ryusoken que encuentran el núcleo del objetivo.'],
  ['acc_gloves_tengen_wraps', 'Vendas Musicales de Tengen', 'Demon Slayer', 'raro', '🎵', '#F43F5E', '#FACC15', 'set_cazador_demonios', 'Brazaletes extravagantes que sincronizan el ritmo de ataque.'],
  ['acc_gloves_rengoku_guards', 'Protectores Flama Carmesí', 'Demon Slayer', 'épico', '🔥', '#F97316', '#DC2626', 'set_cazador_demonios', 'Guanteletes ardientes que aceleran cortes encadenados.'],
  ['acc_gloves_itadori_blackflash', 'Vendas Destello Negro', 'Jujutsu Kaisen', 'legendario', '⚡', '#0F172A', '#DC2626', 'set_maldicion', 'Impactos consecutivos cargados con chispa negra-roja maldita.'],
  ['acc_gloves_todo_clap', 'Muñequeras Boogie Woogie', 'Jujutsu Kaisen', 'raro', '👏', '#8B5CF6', '#38BDF8', 'set_maldicion', 'Refuerzan el choque de palmas y precisión táctica.'],
  ['acc_gloves_yoriichi_wraps', 'Vendas del Primer Cazador', 'Demon Slayer', 'legendario', '☀️', '#F59E0B', '#DC2626', 'set_cazador_demonios', 'Tejido ancestral que eleva cadencia y maestría crítica.'],
  ['acc_gloves_ichigo_tensa', 'Vendas Negras Getsuga', 'Bleach', 'épico', '🖤', '#111827', '#EF4444', 'set_segador', 'Guantelete espiritual que canaliza energía cortante en cada golpe.'],
  ['acc_gloves_chad_brazo', 'Brazalete Brazo del Gigante', 'Bleach', 'común', '🛡️', '#1E293B', '#F97316', 'set_segador', 'Guardabrazo pesado que añade contundencia física.'],
  ['acc_gloves_jinwoo_assassin', 'Guantes del Asesino Nocturno', 'Solo Leveling', 'épico', '🗡️', '#7C3AED', '#06B6D4', 'set_monarca', 'Aumentan la velocidad al empuñar dagas en mazmorras.'],
  ['acc_gloves_edward_automail', 'Guantelete Automail Norte', 'Fullmetal Alchemist', 'épico', '⚙️', '#CBD5E1', '#DC2626', 'set_alquimia', 'Prótesis de aleación ligera con círculo de transmutación en palma.'],
  ['acc_gloves_mustang_ignition', 'Guantes Tela Ignición Alquímica', 'Fullmetal Alchemist', 'raro', '🔥', '#F8FAFC', '#F97316', 'set_alquimia', 'Generan chispas precisas al chasquear los dedos.'],
  ['acc_gloves_deku_airforce', 'Guantes Air Force Full Cowling', 'My Hero Academia', 'épico', '💨', '#22C55E', '#EF4444', 'set_antimagia', 'Disparan ráfagas de presión de aire con cada movimiento.'],
  ['acc_gloves_bakugo_grenade', 'Brazaletes Explosión Nitro', 'My Hero Academia', 'raro', '💣', '#F97316', '#16A34A', 'set_antimagia', 'Almacenan sudor explosivo para ráfagas rápidas.'],
  ['acc_gloves_saitama_red', 'Guantes Rojos de Goma Heroica', 'One Punch Man', 'común', '🥊', '#EF4444', '#FACC15', 'set_antimagia', 'Sencillos guantes rojos capaces de soportar golpes serios.'],
  ['acc_gloves_star_platinum', 'Guanteletes Ora Ora Estelares', "JoJo's Bizarre Adv.", 'legendario', '🌟', '#8B5CF6', '#FACC15', 'set_nen_stand', 'Desatan lluvias de puñetazos a velocidad imposible.'],
];

// SLOT 6: Botas / Grebas (boots) — 24 items
const BOOTS_ROWS: BlueprintRow[] = [
  ['acc_boots_ninja_sandals', 'Sandalias Shinobi de Madera', 'Naruto', 'común', '🩴', '#1E293B', '#38BDF8', 'set_shinobi', 'Calzado clásico ligero para correr sobre árboles y agua.'],
  ['acc_boots_lee_weights', 'Polainas con Pesas de Konoha', 'Naruto', 'raro', '🏋️', '#16A34A', '#FACC15', 'set_shinobi', 'Al quitarlas multiplicas explosivamente tu velocidad y dash.'],
  ['acc_boots_minato_flash', 'Botas Paso Relámpago', 'Naruto', 'legendario', '⚡', '#FACC15', '#38BDF8', 'set_shinobi', 'Reducen drásticamente el enfriamiento de desplazamientos rápidos.'],
  ['acc_boots_saiyan_white', 'Botas Blancas de Combate Z', 'Dragon Ball', 'raro', '🥾', '#F8FAFC', '#FACC15', 'set_saiyan', 'Calzado flexible saiyajin con puntera amarilla reforzada.'],
  ['acc_boots_gogeta_steps', 'Botas Fusión Metamor', 'Dragon Ball', 'legendario', '🌀', '#38BDF8', '#FACC15', 'set_saiyan', 'Deslizamiento veloz de fusión para esquivar lluvias de meteoros.'],
  ['acc_boots_sanji_diable', 'Zapatos Diable Jambe', 'One Piece', 'épico', '🔥', '#0F172A', '#F97316', 'set_pirata', 'Zapatos de etiqueta envueltos en chispas de patada ígnea.'],
  ['acc_boots_luffy_sandals', 'Sandalias Gear Second', 'One Piece', 'común', '💨', '#D97706', '#EF4444', 'set_pirata', 'Sandalias resistentes que impulsan el paso Sora.'],
  ['acc_boots_brook_agile', 'Botas Zancada Tarareante', 'One Piece', 'raro', '🎵', '#F8FAFC', '#A855F7', 'set_pirata', 'Permiten correr sobre cualquier superficie a gran velocidad.'],
  ['acc_boots_zenitsu_thunder', 'Sandalias Destello Trueno', 'Demon Slayer', 'épico', '⚡', '#FACC15', '#38BDF8', 'set_cazador_demonios', 'Primera postura concentrada en un dash fulminante.'],
  ['acc_boots_tanjiro_zori', 'Zori Trenzadas de Cazador', 'Demon Slayer', 'común', '🥋', '#10B981', '#0F172A', 'set_cazador_demonios', 'Calzado tradicional equilibrado para postura firme.'],
  ['acc_boots_mikasa_3d', 'Botas Maniobra Tridimensional', 'Attack on Titan', 'épico', '🪝', '#15803D', '#CBD5E1', 'set_alquimia', 'Equipadas con anclajes ágiles para reposicionarse al instante.'],
  ['acc_boots_levi_squad', 'Grebas Capitán Ackerman', 'Attack on Titan', 'legendario', '⚔️', '#1E293B', '#2DD4BF', 'set_alquimia', 'Movilidad letal y recorte agresivo de enfriamiento en giros.'],
  ['acc_boots_shunpo_tabi', 'Tabi Blancas de Shunpo', 'Bleach', 'épico', '💨', '#F8FAFC', '#0F172A', 'set_segador', 'Permiten ejecutar pasos instantáneos entre enemigos.'],
  ['acc_boots_yoruichi_step', 'Botas Diosa del Relámpago', 'Bleach', 'legendario', '⚡', '#F59E0B', '#A855F7', 'set_segador', 'Máxima agilidad Shunko para esquivar sin perder ritmo ofensivo.'],
  ['acc_boots_jinwoo_shadowstep', 'Grebas Paso de Sombra', 'Solo Leveling', 'legendario', '🌑', '#7C3AED', '#06B6D4', 'set_monarca', 'Permiten deslizarse entre sombras con enfriamiento mínimo.'],
  ['acc_boots_hunter_light', 'Botas de Asalto Rango S', 'Solo Leveling', 'raro', '🥾', '#38BDF8', '#1E293B', 'set_monarca', 'Calzado ligero diseñado para despejar salas con rapidez.'],
  ['acc_boots_gojo_airstep', 'Zapatos Paso Infinito', 'Jujutsu Kaisen', 'épico', '🌀', '#60A5FA', '#0F172A', 'set_maldicion', 'Flotan milímetros sobre el suelo evitando fricción.'],
  ['acc_boots_yuji_sprint', 'Tenis Rojos de Asalto', 'Jujutsu Kaisen', 'común', '👟', '#EF4444', '#F8FAFC', 'set_maldicion', 'Zapatillas deportivas reforzadas con energía maldita.'],
  ['acc_boots_pegasus_greaves', 'Grebas Aladas de Pegaso', 'Saint Seiya', 'legendario', '🪽', '#FDE047', '#38BDF8', 'set_cosmos', 'Armadura dorada para piernas con alas de luz cósmica.'],
  ['acc_boots_golden_stomp', 'Grebas de Tauro Titanes', 'Saint Seiya', 'raro', '🛡️', '#F59E0B', '#94A3B8', 'set_cosmos', 'Aportan firmeza defensiva sin sacrificar empuje.'],
  ['acc_boots_deku_shootstyle', 'Botas Acorazadas Shoot Style', 'My Hero Academia', 'épico', '🦿', '#DC2626', '#22C55E', 'set_antimagia', 'Suelas de hierro que absorben el retroceso de saltos extremos.'],
  ['acc_boots_yuno_wind', 'Botas Brisa de Espíritu Sylph', 'Black Clover', 'raro', '🌪️', '#10B981', '#FACC15', 'set_antimagia', 'Ráfagas de viento que impulsan velocidad y esquiva.'],
  ['acc_boots_killua_skate', 'Botas Velocidad Relámpago', 'Hunter x Hunter', 'raro', '⚡', '#38BDF8', '#8B5CF6', 'set_nen_stand', 'Calzado adaptable de asesino ágil.'],
  ['acc_boots_angel_sandals', 'Grebas Etéreas de Serafín', 'Multiverso Espiritual', 'común', '🪽', '#2DD4BF', '#F8FAFC', 'set_celestial', 'Ligeras como pluma, agilizan el ritmo de movimiento en sala.'],
];

// SLOT 7: Arma / Hoja (weapon) — 24 items
const WEAPON_ROWS: BlueprintRow[] = [
  ['acc_weapon_power_pole', 'Báculo Sagrado Nyoibo', 'Dragon Ball', 'épico', '🪄', '#EF4444', '#FACC15', 'set_saiyan', 'Bastón mágico extensible heredado por Goku desde su infancia.'],
  ['acc_weapon_trunks_sword', 'Espada del Futuro de Trunks', 'Dragon Ball', 'legendario', '🗡️', '#38BDF8', '#FACC15', 'set_saiyan', 'Hoja legendaria capaz de partir acero espacial y enemigos de élite.'],
  ['acc_weapon_z_sword', 'Espada Z Ancestral', 'Dragon Ball', 'raro', '⚔️', '#F59E0B', '#94A3B8', 'set_cosmos', 'Espada pesada del Reino Kaio-shin que fortalece cada golpe.'],
  ['acc_weapon_kunai_minato', 'Kunai Triple Hiraishin', 'Naruto', 'épico', '🗡️', '#FACC15', '#38BDF8', 'set_shinobi', 'Daga shinobi marcada con sello espacial para ataques letales.'],
  ['acc_weapon_samehada', 'Hoja Escamada Samehada', 'Naruto', 'legendario', '🦈', '#1D4ED8', '#2DD4BF', 'set_shinobi', 'Gran espada viviente que devora energía y castiga oleadas.'],
  ['acc_weapon_enma_katana', 'Katana Enma Rey del Infierno', 'One Piece', 'legendario', '⚔️', '#A855F7', '#FACC15', 'set_pirata', 'Espada legendaria de Oden que canaliza Haki en tajos profundos.'],
  ['acc_weapon_shusui_blade', 'Hoja Negra Shusui', 'One Piece', 'épico', '🖤', '#1E293B', '#EC4899', 'set_pirata', 'Katana nacional endurecida en incontables batallas.'],
  ['acc_weapon_usopp_slingshot', 'Kabuto Tirachinas Táctico', 'One Piece', 'común', '🎯', '#22C55E', '#D97706', 'set_pirata', 'Arma de largo alcance precisa y confiable entre oleadas.'],
  ['acc_weapon_nichirin_black', 'Katana Nichirin Negra', 'Demon Slayer', 'épico', '🗡️', '#111827', '#F97316', 'set_cazador_demonios', 'Espada forjada con hierro solar que cambia a negro azabache.'],
  ['acc_weapon_nichirin_flame', 'Hoja Nichirin Llameante', 'Demon Slayer', 'legendario', '🔥', '#EF4444', '#FACC15', 'set_cazador_demonios', 'Katana de Rengoku grabada con "Destruye Demonios".'],
  ['acc_weapon_inosuke_blades', 'Hojas Gemelas Dentadas', 'Demon Slayer', 'raro', '⚔️', '#94A3B8', '#38BDF8', 'set_cazador_demonios', 'Katanas melladas que desgarran objetivos en combate cercano.'],
  ['acc_weapon_inverted_spear', 'Lanza Invertida del Cielo', 'Jujutsu Kaisen', 'legendario', '🔱', '#38BDF8', '#DC2626', 'set_maldicion', 'Arma maldita de rango especial que anula defensas enemigas.'],
  ['acc_weapon_playful_cloud', 'Nunchaku Nube Juguetona', 'Jujutsu Kaisen', 'épico', '🪵', '#EF4444', '#FACC15', 'set_maldicion', 'Herramienta de fuerza bruta pura que multiplica impactos.'],
  ['acc_weapon_zangetsu_cleaver', 'Zangetsu Gran Hoja Negra', 'Bleach', 'legendario', '⚔️', '#0F172A', '#38BDF8', 'set_segador', 'Zanpakuto colosal que lanza arcos espirituales Getsuga Tensho.'],
  ['acc_weapon_senbonzakura', 'Hoja Pétalos Senbonzakura', 'Bleach', 'épico', '🌸', '#F472B6', '#F8FAFC', 'set_segador', 'Katana cuya hoja se dispersa en miles de filos rosados.'],
  ['acc_weapon_kasaka_venom_dagger', 'Daga Colmillo Venenoso', 'Solo Leveling', 'raro', '🗡️', '#06B6D4', '#8B5CF6', 'set_monarca', 'Daga ligera de mazmorra con alto índice crítico.'],
  ['acc_weapon_kamish_wrath', 'Dagas Ira de Kamish', 'Solo Leveling', 'legendario', '🐉', '#DC2626', '#8B5CF6', 'set_monarca', 'Hojas gemelas forjadas de colmillo de dragón, cima del daño.'],
  ['acc_weapon_levi_blades', 'Cuchillas Ultraduras Dobles', 'Attack on Titan', 'raro', '🔪', '#CBD5E1', '#15803D', 'set_alquimia', 'Acero reemplazable afiladísimo para cortes rápidos.'],
  ['acc_weapon_asta_danma', 'Espada Mata-Demonios Danma', 'Black Clover', 'legendario', '🗡️', '#1E293B', '#EF4444', 'set_antimagia', 'Espadón negro que disipa hechizos y parte oleadas enteras.'],
  ['acc_weapon_asta_shukuma', 'Espada Habitante del Demonio', 'Black Clover', 'épico', '⚔️', '#334155', '#DC2626', 'set_antimagia', 'Absorbe energía para devolver tajos concentrados.'],
  ['acc_weapon_gon_fishing', 'Vara Táctica de Gon', 'Hunter x Hunter', 'común', '🎣', '#22C55E', '#FACC15', 'set_nen_stand', 'Arma ágil e impredecible usada desde la Isla Ballena.'],
  ['acc_weapon_denji_chainblade', 'Filo Motosierra Carmesí', 'Chainsaw Man', 'épico', '🪚', '#F97316', '#DC2626', 'set_nen_stand', 'Cadena dentada giratoria que tritura hordas en salas.'],
  ['acc_weapon_lostvayne', 'Espada Sagrada Lostvayne', 'Seven Deadly Sins', 'raro', '🗡️', '#22C55E', '#EF4444', 'set_celestial', 'Tesoro sagrado capaz de reflejar y multiplicar estocadas.'],
  ['acc_weapon_rookie_kunai', 'Kunai de Entrenamiento Acero', 'Naruto', 'común', '🗡️', '#94A3B8', '#38BDF8', 'set_shinobi', 'Cuchilla balanceada inicial para practicar puntería.'],
];

// SLOT 8: Aureola / Núcleo (halo) — 24 items
const HALO_ROWS: BlueprintRow[] = [
  ['acc_halo_otherworld', 'Aureola Dorada del Otro Mundo', 'Dragon Ball', 'raro', '😇', '#FACC15', '#FEF08A', 'set_saiyan', 'Aro celestial sobre la cabeza que estabiliza el consumo de Ki.'],
  ['acc_halo_ssj_god_flame', 'Núcleo Llama Roja Saiyajin', 'Dragon Ball', 'épico', '🔥', '#EF4444', '#F97316', 'set_saiyan', 'Corona ardiente divina que regenera energía entre oleadas.'],
  ['acc_halo_ui_sign_ring', 'Aureola Plateada del Instinto', 'Dragon Ball', 'legendario', '🌌', '#E2E8F0', '#38BDF8', 'set_celestial', 'Resplandor sereno plateado de maestría corporal absoluta.'],
  ['acc_halo_truthseeker_orbs', 'Corona Esferas Buscadoras', 'Naruto', 'legendario', '⚫', '#1E293B', '#FACC15', 'set_shinobi', 'Aro dorsal de seis esferas de Chakra de los Seis Caminos.'],
  ['acc_halo_sage_chakra_core', 'Núcleo Chakra Senjutsu', 'Naruto', 'épico', '🌀', '#F97316', '#38BDF8', 'set_shinobi', 'Reserva armónica de energía natural que cura tras combatir.'],
  ['acc_halo_joyboy_cloud', 'Aureola Nube Blanca Nika', 'One Piece', 'legendario', '☁️', '#F8FAFC', '#C084FC', 'set_pirata', 'Halo de vapor celestial alrededor de los hombros del guerrero.'],
  ['acc_halo_conqueror_spark', 'Núcleo Haki Conquistador', 'One Piece', 'épico', '⚡', '#DC2626', '#111827', 'set_pirata', 'Pulso constante de ambición real que protege y energiza.'],
  ['acc_halo_sun_mark', 'Núcleo Marca del Cazador', 'Demon Slayer', 'épico', '☀️', '#EF4444', '#F97316', 'set_cazador_demonios', 'Resonancia térmica corporal que eleva resistencia y Ki.'],
  ['acc_halo_water_surface', 'Aro Calma del Agua', 'Demon Slayer', 'común', '💧', '#38BDF8', '#BAE6FD', 'set_cazador_demonios', 'Corona serena que mantiene estable la respiración en sala.'],
  ['acc_halo_domain_core', 'Núcleo Expansión de Dominio', 'Jujutsu Kaisen', 'legendario', '🌀', '#60A5FA', '#A855F7', 'set_maldicion', 'Satura el entorno con energía maldita pura y regeneración.'],
  ['acc_halo_reversed_curse', 'Núcleo Técnica Inversa', 'Jujutsu Kaisen', 'épico', '💚', '#10B981', '#38BDF8', 'set_maldicion', 'Convierte energía negativa en curación positiva por sala.'],
  ['acc_halo_reiatsu_halo', 'Aureola Reiatsu Carmesí', 'Bleach', 'raro', '✨', '#F97316', '#DC2626', 'set_segador', 'Brillo espiritual constante que fortalece el aguante.'],
  ['acc_halo_quincy_heiligenschein', 'Halo Letzt Stil Estelar', 'Bleach', 'épico', '✴️', '#38BDF8', '#F8FAFC', 'set_segador', 'Corona luminosa azul que reúne partículas espirituales.'],
  ['acc_halo_monarch_crown_aura', 'Núcleo Sombra del Monarca', 'Solo Leveling', 'legendario', '👑', '#8B5CF6', '#38BDF8', 'set_monarca', 'Aureola abisal que alimenta la resistencia del ejército sombrío.'],
  ['acc_halo_gate_core', 'Núcleo Portal Rango A', 'Solo Leveling', 'común', '💠', '#06B6D4', '#1E293B', 'set_monarca', 'Cristal flotante con energía de grieta estabilizada.'],
  ['acc_halo_transmutation_halo', 'Aro Círculo de Transmutación', 'Fullmetal Alchemist', 'raro', '🔯', '#38BDF8', '#CBD5E1', 'set_alquimia', 'Anillo geométrico dorado-azul que equilibra cuerpo y energía.'],
  ['acc_halo_athena_cosmos', 'Aureola Octavo Sentido', 'Saint Seiya', 'legendario', '🌟', '#FDE047', '#F59E0B', 'set_cosmos', 'Luz cósmica infinita que supera el séptimo sentido.'],
  ['acc_halo_saint_bronze', 'Núcleo Polvo Estelar', 'Saint Seiya', 'común', '🌠', '#38BDF8', '#F8FAFC', 'set_cosmos', 'Chispa cósmica básica del santuario griego.'],
  ['acc_halo_anti_magic_wing', 'Aureola Ala Antimagia', 'Black Clover', 'épico', '🦇', '#1E293B', '#EF4444', 'set_antimagia', 'Medio halo oscuro que neutraliza proyectiles enemigos.'],
  ['acc_halo_oneforall_sparks', 'Núcleo Rayos Full Cowl', 'My Hero Academia', 'raro', '⚡', '#22C55E', '#38BDF8', 'set_antimagia', 'Arcos bioeléctricos verdes que revitalizan al avanzar de sala.'],
  ['acc_halo_nen_ten', 'Aro Disciplina Nen Ten', 'Hunter x Hunter', 'común', '🫧', '#0EA5E9', '#2DD4BF', 'set_nen_stand', 'Envuelve el cuerpo con flujo constante de aura protectora.'],
  ['acc_halo_golden_experience', 'Aureola Réquiem Dorado', "JoJo's Bizarre Adv.", 'legendario', '🌻', '#FACC15', '#C084FC', 'set_nen_stand', 'Resplandor vital que restaura energía y reduce daño recibido.'],
  ['acc_halo_goddess_ark', 'Aureola Arca de la Diosa', 'Seven Deadly Sins', 'épico', '☀️', '#FACC15', '#2DD4BF', 'set_celestial', 'Esfera sagrada de luz que purifica y repara vida.'],
  ['acc_halo_reikai_core', 'Núcleo Energía Reikai', 'Yu Yu Hakusho', 'raro', '🔮', '#2DD4BF', '#38BDF8', 'set_celestial', 'Centro espiritual azulado del Mundo Espiritual.'],
];

// SLOT 9: Orbes / Cristales / Consumibles de Sala (orb) — 24 items
const ORB_ROWS: BlueprintRow[] = [
  ['acc_orb_genkidama_mini', 'Orbe Genkidama Condensado', 'Dragon Ball', 'legendario', '🔵', '#38BDF8', '#F8FAFC', 'set_saiyan', 'Esfera de energía reunida. En Salas activa sobrecarga de daño y velocidad.', '+30% Ataque y Vel. por 6s (Sala)', 'overdrive', 30],
  ['acc_orb_ki_barrier_crystal', 'Cristal Barrera de Ki Dorado', 'Dragon Ball', 'común', '🟡', '#FACC15', '#F97316', 'set_saiyan', 'Cristal portátil que proyecta un escudo protector en mitad de oleada.', '+2 Escudos al activar (Sala)', 'shield', 2],
  ['acc_orb_senzu_elixir', 'Cristal Elixir de Senzu', 'Dragon Ball', 'épico', '🟢', '#22C55E', '#86EFAC', 'set_saiyan', 'Cápsula cristalina regeneradora para emergencias en combate.', '+28% HP instantáneo (Sala)', 'heal', 28],
  ['acc_orb_rasenshuriken_orb', 'Orbe Viento Rasen-Shuriken', 'Naruto', 'legendario', '🌀', '#38BDF8', '#F8FAFC', 'set_shinobi', 'Núcleo giratorio de viento que desata ráfaga de ataque veloz.', '+32% Ataque y Vel. por 6s (Sala)', 'overdrive', 32],
  ['acc_orb_mud_wall_crystal', 'Cristal Muro Doton Protector', 'Naruto', 'raro', '🪨', '#D97706', '#94A3B8', 'set_shinobi', 'Activa barrera mineral contra proyectiles y meteoros.', 'Barrera 5s + 1 Escudo (Sala)', 'barrier', 5],
  ['acc_orb_logia_ice_orb', 'Orbe Escarcha Hie Hie', 'One Piece', 'épico', '🧊', '#38BDF8', '#BAE6FD', 'set_pirata', 'Cristal helado que blinda tu cuerpo temporalmente frente a impactos.', 'Barrera 6s + 1 Escudo (Sala)', 'barrier', 6],
  ['acc_orb_cola_super_bottle', 'Orbe Súper Cola Energética', 'One Piece', 'común', '🥤', '#06B6D4', '#EF4444', 'set_pirata', 'Impulsa tus sistemas y restaura vigor de combate en Salas.', '+18% HP instantáneo (Sala)', 'heal', 18],
  ['acc_orb_wisteria_incense', 'Cristal Incienso Glicinia', 'Demon Slayer', 'raro', '🪻', '#A855F7', '#22C55E', 'set_cazador_demonios', 'Purifica el aire de la sala curando heridas ligeras.', '+22% HP instantáneo (Sala)', 'heal', 22],
  ['acc_orb_hinokami_ember', 'Orbe Brasa Hinokami', 'Demon Slayer', 'épico', '🔥', '#F97316', '#FACC15', 'set_cazador_demonios', 'Desata calor solar en tu hoja durante 6 segundos.', '+26% Ataque y Vel. por 6s (Sala)', 'overdrive', 26],
  ['acc_orb_infinity_prism', 'Prisma Azul del Infinito', 'Jujutsu Kaisen', 'legendario', '🔷', '#60A5FA', '#F8FAFC', 'set_maldicion', 'Distorsiona el espacio alrededor creando barrera impenetrable.', 'Barrera 6.5s + 2 Escudos (Sala)', 'barrier', 7],
  ['acc_orb_cursed_elixir', 'Vial Cristalizado Maldito', 'Jujutsu Kaisen', 'común', '🧪', '#EF4444', '#7C3AED', 'set_maldicion', 'Aumenta ritmo ofensivo brevemente en oleadas densas.', '+18% Ataque y Vel. por 5s (Sala)', 'overdrive', 18],
  ['acc_orb_hogyoku_shard', 'Fragmento Cristal Hogyoku', 'Bleach', 'legendario', '💎', '#A855F7', '#38BDF8', 'set_segador', 'Acelera evolución en sala desatando poder espiritual máximo.', '+34% Ataque y Vel. por 6.5s (Sala)', 'overdrive', 34],
  ['acc_orb_kidou_barrier', 'Orbe Escudo Bakudo #81', 'Bleach', 'raro', '💠', '#F97316', '#FACC15', 'set_segador', 'Levanta una pared invisible de Kidou frente a proyectiles.', '+2 Escudos al activar (Sala)', 'shield', 2],
  ['acc_orb_mana_stone_red', 'Piedra de Maná Carmesí', 'Solo Leveling', 'común', '🔴', '#EF4444', '#8B5CF6', 'set_monarca', 'Cristal común de mazmorra que otorga un escudo rápido.', '+1 Escudo al activar (Sala)', 'shield', 1],
  ['acc_orb_shadow_elixir', 'Orbe Elixir del Monarca', 'Solo Leveling', 'legendario', '🖤', '#8B5CF6', '#38BDF8', 'set_monarca', 'Restaura gran parte de HP y envuelve en armadura de sombras.', '+32% HP instantáneo (Sala)', 'heal', 32],
  ['acc_orb_red_stone_alch', 'Cristal Piedra Roja Purificada', 'Fullmetal Alchemist', 'épico', '🔺', '#DC2626', '#FDE047', 'set_alquimia', 'Cataliza alquimia defensiva regenerando vida y escudos.', '+25% HP instantáneo (Sala)', 'heal', 25],
  ['acc_orb_flare_green', 'Orbe Bengala Verde Táctica', 'Attack on Titan', 'común', '🟢', '#22C55E', '#CBD5E1', 'set_alquimia', 'Señal táctica de la Legión que coordina ráfaga veloz.', '+18% Ataque y Vel. por 5s (Sala)', 'overdrive', 18],
  ['acc_orb_cosmos_starlight', 'Cristal Estrella de Atena', 'Saint Seiya', 'épico', '⭐', '#FDE047', '#38BDF8', 'set_cosmos', 'Alumbra la sala creando un escudo dorado protector.', 'Barrera 5.5s + 1 Escudo (Sala)', 'barrier', 6],
  ['acc_orb_anti_magic_gem', 'Orbe Núcleo Antimagia', 'Black Clover', 'raro', '♦️', '#DC2626', '#1E293B', 'set_antimagia', 'Absorbe hechizos entrantes convirtiéndolos en barrera.', '+2 Escudos al activar (Sala)', 'shield', 2],
  ['acc_orb_recovery_kiss_crystal', 'Cristal Recuperación Heroica', 'My Hero Academia', 'raro', '💖', '#EC4899', '#22C55E', 'set_antimagia', 'Sana contusiones en plena oleada sin frenar el paso.', '+22% HP instantáneo (Sala)', 'heal', 22],
  ['acc_orb_nen_crystal', 'Orbe Cristal de Agua Nen', 'Hunter x Hunter', 'común', '💧', '#38BDF8', '#2DD4BF', 'set_nen_stand', 'Vaso cristalizado que mide y potencia tu aura ofensiva.', '+16% Ataque y Vel. por 5s (Sala)', 'overdrive', 16],
  ['acc_orb_aja_red_stone', 'Piedra Roja de Aja', "JoJo's Bizarre Adv.", 'épico', '♦️', '#F43F5E', '#FACC15', 'set_nen_stand', 'Amplifica energía Hamon en un pulso de sobrecarga.', '+28% Ataque y Vel. por 6s (Sala)', 'overdrive', 28],
  ['acc_orb_pochita_heart_orb', 'Orbe Motor de Sangre', 'Chainsaw Man', 'raro', '❤️', '#F97316', '#DC2626', 'set_nen_stand', 'Tira del cordón de emergencia para recuperar salud en sala.', '+24% HP instantáneo (Sala)', 'heal', 24],
  ['acc_orb_spirit_orb_master', 'Orbe Sagrado de Genkai', 'Yu Yu Hakusho', 'legendario', '🔮', '#2DD4BF', '#A855F7', 'set_celestial', 'Transmite energía espiritual pura en forma de barrera total.', 'Barrera 7s + 2 Escudos (Sala)', 'barrier', 7],
];

const MYTHIC_BOSS_ACCESSORIES: AnimeAccessoryDef[] = [
  ...buildRowsForSlot('helm', 'crown', [
    ['acc_helm_zeno_crest', 'Corona Suprema del Rey del Todo', 'Dragon Ball', 'mítico', '👑', '#FB7185', '#FACC15', 'set_saiyan', 'Reliquia mítica forjada tras vencer a los grandes jefes de las 25 oleadas.'],
  ]),
  ...buildRowsForSlot('armor', 'cape', [
    ['acc_armor_six_paths_robe', 'Manto Divino de los Seis Caminos', 'Naruto', 'mítico', '🌀', '#FB7185', '#F8FAFC', 'set_shinobi', 'Túnica mítica tejida con chakra primordial y esferas de verdad.'],
  ]),
  ...buildRowsForSlot('ring', 'aura_ring', [
    ['acc_ring_nika_sun_seal', 'Sello Mítico del Dios del Sol', 'One Piece', 'mítico', '☀️', '#FB7185', '#F8FAFC', 'set_pirata', 'Aro solar de liberación absoluta obtenido de los botines de jefes supremos.'],
  ]),
  ...buildRowsForSlot('amulet', 'star_crest', [
    ['acc_amulet_sukuna_shrine', 'Relicario Relicto de Malevolencia', 'Jujutsu Kaisen', 'mítico', '⛩️', '#FB7185', '#DC2626', 'set_maldicion', 'Santuario en miniatura que condensa energía maldita pura e inagotable.'],
  ]),
  ...buildRowsForSlot('gloves', 'aura_ring', [
    ['acc_gloves_shadow_sovereign', 'Guanteletes Soberanos de Ashborn', 'Solo Leveling', 'mítico', '🖤', '#FB7185', '#8B5CF6', 'set_monarca', 'Brazales míticos envueltos en la autoridad absoluta del Monarca de las Sombras.'],
  ]),
  ...buildRowsForSlot('boots', 'band', [
    ['acc_boots_mugetsu_stride', 'Grebas Míticas del Corte Final', 'Bleach', 'mítico', '⚡', '#FB7185', '#0F172A', 'set_segador', 'Calzado trascendental que funde Shunpo y Reiatsu al límite mítico.'],
  ]),
  ...buildRowsForSlot('weapon', 'star_crest', [
    ['acc_weapon_yoriichi_sunblade', 'Katana Solar Ancestral Carmesí', 'Demon Slayer', 'mítico', '🗡️', '#FB7185', '#FACC15', 'set_cazador_demonios', 'Hoja mítica carmesí del primer espadachín que corta el aliento de los jefes.'],
  ]),
  ...buildRowsForSlot('halo', 'aura_ring', [
    ['acc_halo_athena_divine_kamui', 'Aureola Kamui del Olimpo Eterno', 'Saint Seiya', 'mítico', '🌟', '#FB7185', '#FDE047', 'set_cosmos', 'Luz divina mítica que envuelve al portador con el cosmos de un dios.'],
  ]),
  ...buildRowsForSlot('orb', 'orb_orbit', [
    ['acc_orb_celestial_omni', 'Orbe Omnipotente del Multiverso', 'Multiverso Espiritual', 'mítico', '🔮', '#FB7185', '#38BDF8', 'set_celestial', 'Núcleo mítico de energía celestial que protege y libera poder supremo en Salas.', 'Barrera 8s + 2 Escudos (Sala)', 'barrier', 8],
  ]),
];

export const GENERATED_ANIME_ACCESSORIES: AnimeAccessoryDef[] = [
  ...LEGACY_ACCESSORIES,
  ...buildRowsForSlot('helm', 'crown', EXTRA_HELM_ROWS),
  ...buildRowsForSlot('armor', 'cape', EXTRA_ARMOR_ROWS),
  ...buildRowsForSlot('ring', 'aura_ring', EXTRA_RING_ROWS),
  ...buildRowsForSlot('amulet', 'star_crest', EXTRA_AMULET_ROWS),
  ...buildRowsForSlot('gloves', 'aura_ring', GLOVES_ROWS),
  ...buildRowsForSlot('boots', 'band', BOOTS_ROWS),
  ...buildRowsForSlot('weapon', 'star_crest', WEAPON_ROWS),
  ...buildRowsForSlot('halo', 'aura_ring', HALO_ROWS),
  ...buildRowsForSlot('orb', 'orb_orbit', ORB_ROWS),
  ...MYTHIC_BOSS_ACCESSORIES,
];
