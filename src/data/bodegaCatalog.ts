import type {
  BodegaChestItem,
  BodegaChestKind,
  BodegaChestRarity,
  ChestRewardSource,
} from '../types/animefit';

export interface BodegaChestMeta {
  kind: BodegaChestKind;
  name: string;
  shortDesc: string;
  rarity: BodegaChestRarity;
  rarityLabel: string;
  accentColor: string;
  secondaryColor: string;
  glowRgba: string;
  badgeIcon: string;
  typicalOrigin: string;
  warriorChancePct: number;
  accessoryGuaranteed: number;
}

export const BODEGA_CHEST_META: Record<BodegaChestKind, BodegaChestMeta> = {
  dojo: {
    kind: 'dojo',
    name: 'Cofre del Dojo',
    shortDesc: 'Botín clásico de entrenamiento diario y capítulos iniciales.',
    rarity: 'común',
    rarityLabel: 'Común',
    accentColor: '#E2E8F0',
    secondaryColor: '#E62129',
    glowRgba: 'rgba(230, 33, 41, 0.28)',
    badgeIcon: '🥋',
    typicalOrigin: 'Al cerrar entrenamiento · 1.ª partida en Torre o Salas',
    warriorChancePct: 8,
    accessoryGuaranteed: 0,
  },
  ki: {
    kind: 'ki',
    name: 'Cofre del Ki',
    shortDesc: 'Energía concentrada con mayor probabilidad de ítems raros y accesorios.',
    rarity: 'raro',
    rarityLabel: 'Raro',
    accentColor: '#2DD4BF',
    secondaryColor: '#0D9488',
    glowRgba: 'rgba(45, 212, 191, 0.4)',
    badgeIcon: '🌀',
    typicalOrigin: 'Entreno con PR · 1.ª partida (10+ oleadas)',
    warriorChancePct: 16,
    accessoryGuaranteed: 1,
  },
  arena: {
    kind: 'arena',
    name: 'Cofre de la Arena',
    shortDesc: 'Forjado al superar tu récord en el hito 25 de Salas o Torre.',
    rarity: 'épico',
    rarityLabel: 'Épico',
    accentColor: '#A855F7',
    secondaryColor: '#7C3AED',
    glowRgba: 'rgba(168, 85, 247, 0.42)',
    badgeIcon: '⚔️',
    typicalOrigin: 'Hito Récord 25 · 1.ª partida (25+ oleadas)',
    warriorChancePct: 24,
    accessoryGuaranteed: 1,
  },
  racha: {
    kind: 'racha',
    name: 'Cofre de Racha',
    shortDesc: 'Cofre especial de colección en Bodega.',
    rarity: 'épico',
    rarityLabel: 'Épico · Constancia',
    accentColor: '#22C55E',
    secondaryColor: '#16A34A',
    glowRgba: 'rgba(34, 197, 94, 0.42)',
    badgeIcon: '🔥',
    typicalOrigin: 'Bodega · Recompensa especial',
    warriorChancePct: 28,
    accessoryGuaranteed: 1,
  },
  despertar: {
    kind: 'despertar',
    name: 'Cofre del Despertar',
    shortDesc: 'Reliquia superior otorgada al romper tu récord en el hito 50 de Salas o Torre.',
    rarity: 'legendario',
    rarityLabel: 'Legendario',
    accentColor: '#FACC15',
    secondaryColor: '#EA580C',
    glowRgba: 'rgba(250, 204, 21, 0.46)',
    badgeIcon: '⚡',
    typicalOrigin: 'Hito Récord 50 · 1.ª partida (50+ oleadas)',
    warriorChancePct: 45,
    accessoryGuaranteed: 2,
  },
  legendario: {
    kind: 'legendario',
    name: 'Cofre Legendario',
    shortDesc: 'Tesoro supremo al romper tu récord en los hitos 75 y 100 de Salas o Torre.',
    rarity: 'mítico',
    rarityLabel: 'Mítico · Supremo',
    accentColor: '#FB7185',
    secondaryColor: '#FACC15',
    glowRgba: 'rgba(251, 113, 133, 0.5)',
    badgeIcon: '👑',
    typicalOrigin: 'Hitos Récord 75 y 100 (Salas / Torre)',
    warriorChancePct: 60,
    accessoryGuaranteed: 3,
  },
};

export const BODEGA_CHEST_ORDER: BodegaChestKind[] = [
  'legendario',
  'despertar',
  'racha',
  'arena',
  'ki',
  'dojo',
];

export const BODEGA_RARITY_LABELS: Record<BodegaChestRarity, string> = {
  común: 'Común',
  raro: 'Raro',
  épico: 'Épico',
  legendario: 'Legendario',
  mítico: 'Mítico',
};

export function createBodegaChestItem(params: {
  kind: BodegaChestKind;
  origin: string;
  milestoneValue?: number;
  sagaName?: string;
  sourceTag?: ChestRewardSource;
  uid?: string;
}): BodegaChestItem {
  const meta = BODEGA_CHEST_META[params.kind] || BODEGA_CHEST_META.dojo;
  return {
    uid:
      params.uid ||
      `chest_${params.kind}_${Date.now()}_${Math.floor(Math.random() * 100000)}`,
    kind: meta.kind,
    name: meta.name,
    rarity: meta.rarity,
    origin: params.origin,
    obtainedAt: new Date().toISOString(),
    accentColor: meta.accentColor,
    milestoneValue: params.milestoneValue,
    sagaName: params.sagaName,
    sourceTag: params.sourceTag,
  };
}

export function resolveTowerRunChestKind(clearedRooms: number): BodegaChestKind {
  if (clearedRooms >= 50) return 'despertar';
  if (clearedRooms >= 25) return 'arena';
  if (clearedRooms >= 10) return 'ki';
  return 'dojo';
}

export function resolveRoomMilestoneChestKind(roomNum: number): BodegaChestKind {
  if (roomNum >= 75) return 'legendario';
  if (roomNum >= 50) return 'despertar';
  if (roomNum >= 25) return 'arena';
  return 'ki';
}
