import type { UserProfile } from '../types/animefit.ts';
import { getWeeklyWorkoutsCount } from '../utils/trainingDailyBonus.ts';

export type StreakRewardCategory = 'frame' | 'aura' | 'title' | 'impact';

export interface StreakRewardDef {
  id: string;
  category: StreakRewardCategory;
  name: string;
  label: string;
  icon: string;
  accentColor: string;
  secondaryColor: string;
  description: string;
  requirementLabel: string;
  minBestStreak?: number;
  minWorkouts?: number;
  minWeeklyWorkouts?: number;
  minPrs?: number;
}

export const STREAK_REWARDS_CATALOG: StreakRewardDef[] = [
  // === MARCOS DE PERFIL ===
  {
    id: 'stk_frame_spark',
    category: 'frame',
    name: 'Marco Chispa Inicial',
    label: 'Chispa Inicial',
    icon: '💠',
    accentColor: '#E62129',
    secondaryColor: '#FB7185',
    description: 'Borde luminoso carmesí para tu avatar por dar el primer paso.',
    requirementLabel: '1 entrenamiento o 1 día de racha',
    minBestStreak: 1,
    minWorkouts: 1,
  },
  {
    id: 'stk_frame_flame',
    category: 'frame',
    name: 'Marco Llama Constante',
    label: 'Llama Constante',
    icon: '🔥',
    accentColor: '#F97316',
    secondaryColor: '#FACC15',
    description: 'Contorno ígneo dorado que celebra tu constancia seguida.',
    requirementLabel: '2 días seguidos de racha o 5 entrenos',
    minBestStreak: 2,
    minWorkouts: 5,
  },
  {
    id: 'stk_frame_weekly',
    category: 'frame',
    name: 'Marco Semana Constante',
    label: 'Semana Constante',
    icon: '📆',
    accentColor: '#2DD4BF',
    secondaryColor: '#38BDF8',
    description: 'Marco turquesa para guerreros que cumplen 3 sesiones en la semana.',
    requirementLabel: '3 entrenos en los últimos 7 días',
    minWeeklyWorkouts: 3,
  },
  {
    id: 'stk_frame_shonen',
    category: 'frame',
    name: 'Marco Voluntad Shonen',
    label: 'Voluntad Shonen',
    icon: '⚡',
    accentColor: '#FACC15',
    secondaryColor: '#EF4444',
    description: 'Doble filo eléctrico dorado y carmesí alrededor de tu guerrero.',
    requirementLabel: '5 días seguidos de racha o 15 entrenos',
    minBestStreak: 5,
    minWorkouts: 15,
  },
  {
    id: 'stk_frame_monarch',
    category: 'frame',
    name: 'Marco Leyenda Eterna',
    label: 'Leyenda Eterna',
    icon: '👑',
    accentColor: '#A855F7',
    secondaryColor: '#FACC15',
    description: 'Marco abisal violeta y oro reservado para atletas imparables.',
    requirementLabel: '10 días seguidos de racha o 30 entrenos',
    minBestStreak: 10,
    minWorkouts: 30,
  },

  // === AURAS DE CONSTANCIA ===
  {
    id: 'stk_aura_ember',
    category: 'aura',
    name: 'Aura Brasa Diaria',
    label: 'Aura Brasa Diaria',
    icon: '🟠',
    accentColor: '#FB923C',
    secondaryColor: '#F97316',
    description: 'Halo cálido naranja alrededor de tu ficha de Guerrero y duelos.',
    requirementLabel: '3 días seguidos de racha o 6 entrenos',
    minBestStreak: 3,
    minWorkouts: 6,
  },
  {
    id: 'stk_aura_pr_blaze',
    category: 'aura',
    name: 'Aura Récord Carmesí',
    label: 'Aura Récord Carmesí',
    icon: '💥',
    accentColor: '#F43F5E',
    secondaryColor: '#FACC15',
    description: 'Halo carmesí dorado forjado al romper tus marcas personales.',
    requirementLabel: '3 récords personales (PR o 1RM)',
    minPrs: 3,
  },
  {
    id: 'stk_aura_azure',
    category: 'aura',
    name: 'Aura Ki Carmesí',
    label: 'Aura Ki Carmesí',
    icon: '🌀',
    accentColor: '#FB7185',
    secondaryColor: '#E62129',
    description: 'Resplandor de energía carmesí cristalina de entrenamiento continuo.',
    requirementLabel: '7 días seguidos de racha o 20 entrenos',
    minBestStreak: 7,
    minWorkouts: 20,
  },
  {
    id: 'stk_aura_zenith',
    category: 'aura',
    name: 'Aura Cenit Divino',
    label: 'Aura Cenit Divino',
    icon: '🌟',
    accentColor: '#FDE047',
    secondaryColor: '#F59E0B',
    description: 'Aura radiante dorada de máxima disciplina física.',
    requirementLabel: '14 días seguidos de racha o 45 entrenos',
    minBestStreak: 14,
    minWorkouts: 45,
  },

  // === TÍTULOS DE CONSTANCIA ===
  {
    id: 'stk_title_disciplined',
    category: 'title',
    name: 'Disciplina de Hierro',
    label: 'Disciplina de Hierro',
    icon: '🛡️',
    accentColor: '#F43F5E',
    secondaryColor: '#94A3B8',
    description: 'Título honorífico visible en tu ficha de Guerrero y sala PvP.',
    requirementLabel: '2 días seguidos de racha o 3 entrenos',
    minBestStreak: 2,
    minWorkouts: 3,
  },
  {
    id: 'stk_title_pr_hunter',
    category: 'title',
    name: 'Cazador de Marcas',
    label: 'Cazador de Marcas',
    icon: '🏆',
    accentColor: '#FACC15',
    secondaryColor: '#FB923C',
    description: 'Título para atletas que superan sus marcas personales.',
    requirementLabel: '5 récords personales (PR o 1RM)',
    minPrs: 5,
  },
  {
    id: 'stk_title_unstoppable',
    category: 'title',
    name: 'Voluntad Inquebrantable',
    label: 'Voluntad Inquebrantable',
    icon: '⚔️',
    accentColor: '#F97316',
    secondaryColor: '#FACC15',
    description: 'Distintivo para quienes no abandonan su rutina semanal.',
    requirementLabel: '5 días seguidos de racha o 12 entrenos',
    minBestStreak: 5,
    minWorkouts: 12,
  },
  {
    id: 'stk_title_pillar',
    category: 'title',
    name: 'Pilar de la Constancia',
    label: 'Pilar de la Constancia',
    icon: '🏛️',
    accentColor: '#2DD4BF',
    secondaryColor: '#10B981',
    description: 'Título de élite que demuestra hábitos sostenidos en el tiempo.',
    requirementLabel: '10 días seguidos de racha o 25 entrenos',
    minBestStreak: 10,
    minWorkouts: 25,
  },
  {
    id: 'stk_title_immortal',
    category: 'title',
    name: 'Maestro Sin Días Libres',
    label: 'Maestro Sin Días Libres',
    icon: '🔱',
    accentColor: '#C084FC',
    secondaryColor: '#FACC15',
    description: 'Máximo emblema de constancia atlética de AnimeFit.',
    requirementLabel: '21 días seguidos de racha o 50 entrenos',
    minBestStreak: 21,
    minWorkouts: 50,
  },

  // === EFECTOS DE IMPACTO ===
  {
    id: 'stk_impact_spark',
    category: 'impact',
    name: 'Impacto Chispa Semanal',
    label: 'Chispa Semanal',
    icon: '⚡',
    accentColor: '#38BDF8',
    secondaryColor: '#E0F2FE',
    description: 'Tiñe los chispazos de golpe en Torre, Salas y PvP 3D de azul eléctrico.',
    requirementLabel: '2 entrenos en los últimos 7 días o 2 PRs',
    minWeeklyWorkouts: 2,
    minPrs: 2,
  },
  {
    id: 'stk_impact_crimson',
    category: 'impact',
    name: 'Impacto Pulso PR',
    label: 'Pulso PR',
    icon: '💥',
    accentColor: '#FB7185',
    secondaryColor: '#FEF08A',
    description: 'Destellos carmesí dorado en cada impacto ofensivo.',
    requirementLabel: '4 récords personales (PR o 1RM)',
    minPrs: 4,
  },
  {
    id: 'stk_impact_gold',
    category: 'impact',
    name: 'Destello Dorado',
    label: 'Destello Dorado',
    icon: '✨',
    accentColor: '#FACC15',
    secondaryColor: '#FFFFFF',
    description: 'Onda expansiva áurea al conectar ataques en combate.',
    requirementLabel: '4 entrenos esta semana o 7 días de racha',
    minWeeklyWorkouts: 4,
    minBestStreak: 7,
  },
  {
    id: 'stk_impact_void',
    category: 'impact',
    name: 'Ruptura Estelar',
    label: 'Ruptura Estelar',
    icon: '🌌',
    accentColor: '#C084FC',
    secondaryColor: '#67E8F9',
    description: 'Estallido dimensional violeta y cian en cada golpe.',
    requirementLabel: '10 récords personales o 14 días de racha',
    minPrs: 10,
    minBestStreak: 14,
  },
];

const STREAK_REWARD_MAP = new Map<string, StreakRewardDef>(
  STREAK_REWARDS_CATALOG.map((r) => [r.id, r])
);

export function getStreakRewardById(id?: string | null): StreakRewardDef | undefined {
  if (!id) return undefined;
  return STREAK_REWARD_MAP.get(id);
}

type StreakUserLike = Pick<
  UserProfile,
  'dailyStreakCount' | 'dailyStreakBest' | 'workoutsDone'
> &
  Partial<Pick<UserProfile, 'prs' | 'oneRmRecords' | 'history' | 'dailyStreakLastDate'>>;

export function getStreakProgressStats(user: StreakUserLike): {
  bestStreak: number;
  currentStreak: number;
  workoutsDone: number;
  weeklyWorkouts: number;
  prCount: number;
} {
  const currentStreak = Math.max(0, Math.floor(Number(user.dailyStreakCount || 0)));
  const bestStreak = Math.max(
    currentStreak,
    Math.floor(Number(user.dailyStreakBest || 0))
  );
  const workoutsDone = Math.max(0, Math.floor(Number(user.workoutsDone || 0)));
  const weeklyWorkouts = getWeeklyWorkoutsCount(user as UserProfile);
  const prCount =
    Object.keys(user.prs || {}).length + Object.keys(user.oneRmRecords || {}).length;
  return { bestStreak, currentStreak, workoutsDone, weeklyWorkouts, prCount };
}

export function isStreakRewardUnlocked(
  reward: StreakRewardDef,
  user: StreakUserLike
): boolean {
  const { bestStreak, workoutsDone, weeklyWorkouts, prCount } =
    getStreakProgressStats(user);
  const hitStreak =
    reward.minBestStreak !== undefined && bestStreak >= reward.minBestStreak;
  const hitWorkouts =
    reward.minWorkouts !== undefined && workoutsDone >= reward.minWorkouts;
  const hitWeekly =
    reward.minWeeklyWorkouts !== undefined && weeklyWorkouts >= reward.minWeeklyWorkouts;
  const hitPrs = reward.minPrs !== undefined && prCount >= reward.minPrs;
  return Boolean(hitStreak || hitWorkouts || hitWeekly || hitPrs);
}

export function getUnlockedStreakRewardIds(user: StreakUserLike): string[] {
  return STREAK_REWARDS_CATALOG.filter((r) => isStreakRewardUnlocked(r, user)).map(
    (r) => r.id
  );
}

export function getProfileFrameVisual(frameId?: string | null): {
  borderStyle: string;
  boxShadow: string;
  badgeIcon?: string;
  badgeColor?: string;
} | null {
  const def = getStreakRewardById(frameId);
  if (!def || def.category !== 'frame') return null;
  if (def.id === 'stk_frame_monarch') {
    return {
      borderStyle: `2px solid ${def.accentColor}`,
      boxShadow: `0 0 0 2px ${def.secondaryColor}88, 0 0 18px ${def.accentColor}99`,
      badgeIcon: def.icon,
      badgeColor: def.accentColor,
    };
  }
  if (def.id === 'stk_frame_shonen' || def.id === 'stk_frame_weekly') {
    return {
      borderStyle: `2px solid ${def.accentColor}`,
      boxShadow: `0 0 0 2px ${def.secondaryColor}66, 0 0 14px ${def.accentColor}88`,
      badgeIcon: def.icon,
      badgeColor: def.accentColor,
    };
  }
  return {
    borderStyle: `2px solid ${def.accentColor}`,
    boxShadow: `0 0 12px ${def.accentColor}77`,
    badgeIcon: def.icon,
    badgeColor: def.accentColor,
  };
}

export function getStreakImpactVisual(impactId?: string | null): {
  id: string;
  label: string;
  icon: string;
  color: string;
  coreColor: string;
} | null {
  const def = getStreakRewardById(impactId);
  if (!def || def.category !== 'impact') return null;
  return {
    id: def.id,
    label: def.label,
    icon: def.icon,
    color: def.accentColor,
    coreColor: def.secondaryColor,
  };
}
