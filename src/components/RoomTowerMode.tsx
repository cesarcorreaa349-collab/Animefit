import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  CheckCircle2,
  Coins,
  Compass,
  Crown,
  Flame,
  HeartPulse,
  Lock,
  LogOut,
  Maximize2,
  Minimize2,
  PackageOpen,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  Swords,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { BODEGA_CHEST_META } from '../data/bodegaCatalog';
import {
  ANIME_ACCESSORIES,
  computeAccessoryLoadoutSummary,
  formatAccessoryStatChips,
  getAccessoryById,
  getEquippedAccessoriesList,
  SECONDARY_CURRENCY_COLOR,
  SECONDARY_CURRENCY_ICON,
  SECONDARY_CURRENCY_NAME,
} from '../data/accessoriesCatalog';
import { getPhaseVisualProfile } from '../data/characterImages';
import { CHARACTERS } from '../data/characters';
import {
  getCharacterPhaseMoveset,
  getStarterAttackLoadoutPresets,
  rollTechniqueSwapCandidate,
  type RunAttackLoadout,
  type RunAttackSlot,
  type RunTechniqueCandidate,
} from '../data/movesets';
import {
  getEquippedPet,
  getFavoritePetIds,
  getOwnedPetIds,
  getPetDuplicateCount,
  getPetMasteryBonus,
  getPetTacticalRole,
  MINI_PETS_CATALOG,
  PET_TACTICAL_ROLE_META,
  PET_WAVE_2_IDS,
  toEnemyPetRole,
  type MiniPetDef,
  type PetElementEffect,
  type PetFranchise,
  type PetPackId,
  type PetRarity,
  type PetRole,
  type PetTacticalRole,
} from '../data/petsCatalog';
import {
  BOOST_SYNERGIES,
  getActiveBoostSynergies,
  getSynergiesUnlockedBy,
  getSynergyLinksForUpgrade,
  RUN_CAPS,
  RUN_UPGRADES_CATALOG,
  rollRunUpgradeChoices,
  rollTemporaryRunBuffChoices,
  UPGRADE_CATEGORY_LABELS,
  UPGRADE_RARITY_LABELS,
  type ActiveTemporaryRunBuff,
  type PlayerRunUpgradeStats,
  type RunUpgradeCategory,
  type RunUpgradeDef,
  type TemporaryRunBuffDef,
  type TemporaryRunBuffKind,
} from '../data/roomUpgrades';
import {
  buildWaveObstacles,
  computeWaveEnemyStats,
  evaluateDynamicObstacleBounds,
  getChibiVisualProfile,
  getEnemySignatureAttack,
  getTowerBiomeTheme,
  getWaveEncounterIdentity,
  resolvePlayerProjectileVisual,
  type ArenaObstacle,
  type ChibiVisualProfile,
  type EnemySignatureAttack,
  type EnemyTelegraphPattern,
  type ProjectileVisualStyle,
  type RoomSkillSlot,
  type WaveEncounterIdentity,
} from '../data/roomVisualCatalog';
import {
  ANIME_SAGAS,
  getSagaById,
  SAGA_CHECKPOINTS,
  TOTAL_WAVES_PER_SAGA,
} from '../data/sagasCatalog';
import {
  getNextEvolutionUnlockWave,
  getSteppedPhaseCapForWave,
  getTowerAscentFloorInfo,
  rollTowerBlessingChoices,
  TOWER_BLESSINGS_CATALOG,
  TOWER_CHECKPOINTS,
  type TowerBlessingDef,
  type TowerFloorModifier,
} from '../data/towerAscentCatalog';
import type {
  SyncBerryInput,
  SyncFlankThreatInput,
  SyncTerrainContactInput,
} from '../three/arenaScene3D';
import type {
  AccessorySlot,
  AnimeAccessoryDef,
  BodegaChestItem,
  BossMilestoneDropResult,
  ChestRewardSummary,
  NewContentIndicators,
  UserProfile,
} from '../types/animefit';
import {
  computeCrossSagaCarryover,
  computeEffectiveWarriorStatsSummary,
  computePlayerCombatScaling,
  computeTowerCrossSagaCarryover,
  formatFuryCountdown,
  getActiveCharacterStage,
  getLevelInfo,
  getNextBossWaveAfter,
  getNormalizedSagaProgress,
  getNormalizedTowerProgress,
  isTowerBossWave,
  isTowerRespiteWave,
  playRoomTowerSound,
  stopAllCombatAudio,
  triggerCombatHaptic,
  unlockPvpAudio,
  type AccessoryTransactionResult,
} from '../utils/animefit';
import { loadDailyMissionsState } from '../utils/dailyMissions';
import { AccessoryShopPanel } from './AccessoryShopPanel';
import { ChestRewardCard } from './ChestRewardCard';
import { ChibiPortrait3D } from './ChibiPortrait3D';
import { PetAvatar } from './PetAvatar';
import {
  PetPackOpenerSection,
  type PetPackOpenResult,
} from './PetPackOpenerSection';
import {
  ChibiArenaStage,
  type ArenaDomRegistry,
  type ArenaFighterSnapshot,
} from './ChibiArenaStage';

export interface RoomClearRewardResult {
  totalSecondaryEarned: number;
  baseSecondary: number;
  firstBossBonus: number;
  isBossRoom: boolean;
  isFirstBossMilestone: boolean;
  isNewBestFloor: boolean;
  nextBestFloor: number;
  nextBossMilestones: number[];
  sagaId?: string;
  sagaBestWave?: number;
  unlockedCheckpoints?: number[];
  newlyUnlockedCheckpoint?: number | null;
  sagaCompletedNow?: boolean;
  unlockedNextSagaId?: string | null;
  unlockedNextSagaTitle?: string | null;
  milestoneChest?: ChestRewardSummary | null;
  bodegaMilestoneChest?: BodegaChestItem | null;
  bossMilestoneDrop?: BossMilestoneDropResult | null;
}

export interface RunMissionRewardPayload {
  missionId: string;
  title: string;
  coins: number;
  secondary: number;
  xp: number;
}

export interface RunAwardedChestResult {
  summary?: ChestRewardSummary | null;
  bodegaChest?: BodegaChestItem | null;
}

export interface TowerFloorClearResult extends RoomClearRewardResult {
  xpEarned?: number;
  coinsEarned?: number;
  towerCompletedNow?: boolean;
  blockCompletedNow?: boolean;
}

interface RoomTowerModeProps {
  mode?: 'salas' | 'torre';
  user: UserProfile;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onRoomCleared: (
    clearedRoom: number,
    sagaId?: string,
    rewardMult?: number,
    clearedOnTime?: boolean
  ) => RoomClearRewardResult | TowerFloorClearResult;
  onAwardRunChest?: (
    clearedRooms: number,
    sagaId: string,
    reason: 'end' | 'exit'
  ) => RunAwardedChestResult | ChestRewardSummary | null;
  onOpenBodega?: () => void;
  onAcknowledgeNewContent?: (kind: keyof NewContentIndicators) => void;
  onBuyAccessory: (accessoryId: string, opts?: { fromCatalog?: boolean }) => void;
  onEquipAccessory: (
    accessoryId: string | null,
    slotOverride?: keyof NonNullable<UserProfile['equippedAccessories']>
  ) => void;
  onEquipBestAccessories?: (targetSlot?: AccessorySlot) => void;
  onOpenAccessorySupplyBox?: () => AccessoryTransactionResult | null | void;
  onBuyPet?: (petId: string, currency: 'coins' | 'secondary') => void;
  onEquipPet?: (petId: string | null) => void;
  onToggleFavoritePet?: (petId: string) => void;
  onOpenPetPack?: (packId: PetPackId) => PetPackOpenResult | null | void;
  onDiscoverRoomCodex?: (upgradeIds: string[], synergyIds: string[]) => void;
  onAwardRunMissionReward?: (reward: RunMissionRewardPayload) => void;
  onConsumeSalasWorkoutBoost?: () => boolean;
}

type TowerScreenState =
  | 'LOBBY'
  | 'CHECKPOINT_BOOST_PICK'
  | 'STARTER_LOADOUT_PICK'
  | 'PLAYING'
  | 'PAUSED'
  | 'UPGRADE_PICK'
  | 'PATH_CHOICE'
  | 'RESPITE'
  | 'SAGA_VICTORY'
  | 'GAME_OVER';

type RiskPactId = 'normal' | 'tormenta' | 'temerario';

interface RiskPactDef {
  id: RiskPactId;
  label: string;
  badge: string;
  desc: string;
  color: string;
  rewardMult: number;
  enemyHpMult: number;
  enemyAtkMult: number;
  extraMeteors: boolean;
  rarityBoost: boolean;
  startMaxHpMult: number;
  startShieldBonus: number;
}

const RISK_PACT_OPTIONS: RiskPactDef[] = [
  {
    id: 'normal',
    label: 'Estándar (Normal)',
    badge: '×1.0 🍇',
    desc: 'Dificultad inicial normal y equilibrada.',
    color: '#2DD4BF',
    rewardMult: 1,
    enemyHpMult: 1,
    enemyAtkMult: 1,
    extraMeteors: false,
    rarityBoost: false,
    startMaxHpMult: 1,
    startShieldBonus: 0,
  },
  {
    id: 'tormenta',
    label: 'Tormenta Meteórica',
    badge: '+45% 🍇 · Mejoras raras',
    desc: 'Meteoritos con aviso 2.4s y +15% ATK enemigo a cambio de +45% recompensas.',
    color: '#F97316',
    rewardMult: 1.45,
    enemyHpMult: 1.08,
    enemyAtkMult: 1.15,
    extraMeteors: true,
    rarityBoost: true,
    startMaxHpMult: 1,
    startShieldBonus: 0,
  },
  {
    id: 'temerario',
    label: 'Pacto Temerario',
    badge: '+75% 🍇 · +1 🛡️ inicial',
    desc: '-12% HP máx. inicial y enemigos +20% HP/ATK por +75% botín y mejoras de élite.',
    color: '#EF4444',
    rewardMult: 1.75,
    enemyHpMult: 1.2,
    enemyAtkMult: 1.2,
    extraMeteors: true,
    rarityBoost: true,
    startMaxHpMult: 0.88,
    startShieldBonus: 1,
  },
];

const RISK_PACT_MAP: Record<RiskPactId, RiskPactDef> = {
  normal: RISK_PACT_OPTIONS[0],
  tormenta: RISK_PACT_OPTIONS[1],
  temerario: RISK_PACT_OPTIONS[2],
};

interface RoomPathOption {
  id: string;
  title: string;
  tag: string;
  desc: string;
  tradeoff: string;
  accent: string;
  icon: string;
  rewardMult: number;
  enemyHpMult: number;
  enemyAtkMult: number;
  extraEnemies: number;
  forceMeteors: boolean;
  rarityBoost: boolean;
  healPct: number;
  grantShield: number;
  atkRateBoost: number;
}

function buildRoomPathPair(nextRoom: number): [RoomPathOption, RoomPathOption] {
  const variant = Math.floor(nextRoom / 3) % 2;
  const safePath: RoomPathOption =
    variant === 0
      ? {
          id: 'path_sanctuary',
          title: 'Senda del Santuario',
          tag: 'Recuperación y Cadencia',
          desc: 'Recuperas +18% HP al instante y obtienes +14% velocidad de ataque en la sala.',
          tradeoff: 'Enemigos estándar (×1.0 botín)',
          accent: '#34D399',
          icon: '🌿',
          rewardMult: 1,
          enemyHpMult: 1,
          enemyAtkMult: 1,
          extraEnemies: 0,
          forceMeteors: false,
          rarityBoost: false,
          healPct: 0.18,
          grantShield: 0,
          atkRateBoost: 0.14,
        }
      : {
          id: 'path_guardian',
          title: 'Senda de Vanguardia',
          tag: 'Escudo y Ritmo',
          desc: 'Recibes +1 🛡️ Escudo inmediato y +10% HP antes de entrar.',
          tradeoff: 'Presión estándar (×1.0 botín)',
          accent: '#34D399',
          icon: '🛡️',
          rewardMult: 1,
          enemyHpMult: 1,
          enemyAtkMult: 1,
          extraEnemies: 0,
          forceMeteors: false,
          rarityBoost: false,
          healPct: 0.1,
          grantShield: 1,
          atkRateBoost: 0.08,
        };

  const riskyPath: RoomPathOption =
    variant === 0
      ? {
          id: 'path_ambush',
          title: 'Senda de Emboscada',
          tag: '+55% Botín y Mejoras Raras',
          desc: '+55% Frutas del Diablo al superar la sala y mayor probabilidad de boosts épicos/legendarios.',
          tradeoff: '+1 enemigo en sala · Meteoritos con aviso 2.4s',
          accent: '#F97316',
          icon: '🔥',
          rewardMult: 1.55,
          enemyHpMult: 1.08,
          enemyAtkMult: 1.12,
          extraEnemies: 1,
          forceMeteors: true,
          rarityBoost: true,
          healPct: 0,
          grantShield: 0,
          atkRateBoost: 0,
        }
      : {
          id: 'path_bounty',
          title: 'Senda del Desafío',
          tag: '+70% Botín y Poder',
          desc: '+70% Frutas del Diablo en la sala, mejoras de élite y +18% cadencia tras resistir.',
          tradeoff: 'Enemigos +16% HP/ATK · Meteoritos avisados 2.4s',
          accent: '#FACC15',
          icon: '⚡',
          rewardMult: 1.7,
          enemyHpMult: 1.16,
          enemyAtkMult: 1.16,
          extraEnemies: 1,
          forceMeteors: true,
          rarityBoost: true,
          healPct: 0,
          grantShield: 0,
          atkRateBoost: 0.18,
        };

  return [safePath, riskyPath];
}

function rollSalasUpgradeChoices(
  playerState: PlayerRunUpgradeStats,
  count = 3,
  rarityBoost = false
): RunUpgradeDef[] {
  return rollRunUpgradeChoices(playerState, count, { synergyFocus: rarityBoost });
}

const ARENA_W = 420;
const ARENA_H = 660;
const WALL_PAD = 20;
const WALL_TOP = WALL_PAD + 22;
const PLAYER_RADIUS = 17;
const MAX_ROOM_ENEMIES = 5;
const HARD_MIN_SHOT_COOLDOWN = 0.38;
const MAX_PROJECTILES_PER_BURST = 3;
const ENEMY_MIN_ACTION_CD = 1.04;
const BOSS_MIN_ACTION_CD = 0.86;
const ENEMY_MAX_PROJ_SPEED = 264;
const MAX_ENEMY_PROJECTILES_ON_SCREEN = 12;

interface PlayerRunState extends PlayerRunUpgradeStats {
  x: number;
  y: number;
  vx: number;
  vy: number;
  attackTimer: number;
  invulnTimer: number;
  lavaBurnTimer: number;
  quicksandTimer: number;
  terrainVfxCooldown: number;
  shockZapCooldown: number;
  playerSinkY: number;
  dashCooldown: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  facingAngle: number;
  walkPhase: number;
  isMoving: boolean;
  attackAnimTimer: number;
  hitFlashTimer: number;
  stationaryTimer: number;
  tacticalBuffTimer: number;
  roomOpeningTimer: number;
  auraPulseTimer: number;
  hitCounter: number;
  postDashKillTimer: number;
  justDodgeFlashTimer: number;
  justDodgeCooldown: number;
  justDodgeMaxCooldown: number;
  justDodgeEmpowerTimer: number;
  justDodgeReadyAlertTimer: number;
  ultimateCharge: number;
  ultimateBlastTimer: number;
  ultimateFlashColor: string;
  isChargingKi: boolean;
  specialCharge: number;
  specialChargeVfxCooldown: number;
  terrainComboKind: 'water' | 'wind' | 'ice' | null;
  terrainComboTimer: number;
  attackTier: 0 | 1 | 2 | 3;
  manualAttackCooldown: number;
  manualHitStreak: number;
  manualHitStreakTimer: number;
  overheadOrbTimer: number;
  isGenkidamaCast: boolean;
  justDodgeActiveTimer: number;
}

function createInitialPlayerRunState(startMaxHp: number, startDmg: number): PlayerRunState {
  return {
    x: ARENA_W / 2,
    y: ARENA_H - 82,
    vx: 0,
    vy: 0,
    hp: startMaxHp,
    maxHp: startMaxHp,
    baseDmg: startDmg,
    damageMult: 1,
    moveSpeed: 182,
    attackRate: 1.35,
    attackTimer: 0.28,
    multiShot: 1,
    sideShot: 0,
    rearShot: 0,
    pierce: 0,
    bounce: 0,
    projSpeedMult: 1,
    critChance: 0.1,
    critMult: 1.6,
    ambushCrit: false,
    dashCritReady: false,
    dashCritEnabled: false,
    dashCooldownMult: 1,
    dashDistanceMult: 1,
    dashSlashDmg: 0,
    damageReduction: 0,
    dodgeChance: 0,
    thornsPct: 0,
    emergencyBarrierReady: false,
    emergencyBarrierEnabled: false,
    shieldCharges: 0,
    shieldPerRoomCap: 0,
    vampiricHeal: 0,
    portalHealPct: 0,
    lavaResist: 0,
    waterMastery: false,
    respiteBonusPct: 0,
    burnLevel: 0,
    chillLevel: 0,
    chainLightningLevel: 0,
    poisonLevel: 0,
    killBlastLevel: 0,
    knockbackBonus: 0,
    petPowerBonus: 0,
    petCooldownMult: 1,
    petDashSync: false,
    auraPulseLevel: 0,
    roomOpeningBoost: 0,
    bossSlayerBonus: 0,
    upgradeCounts: {},
    invulnTimer: 0.8,
    lavaBurnTimer: 0,
    quicksandTimer: 0,
    terrainVfxCooldown: 0,
    shockZapCooldown: 0,
    playerSinkY: 0,
    dashCooldown: 0,
    dashTimer: 0,
    dashDirX: 0,
    dashDirY: -1,
    facingAngle: -Math.PI / 2,
    walkPhase: 0,
    isMoving: false,
    attackAnimTimer: 0,
    hitFlashTimer: 0,
    stationaryTimer: 0,
    tacticalBuffTimer: 0,
    roomOpeningTimer: 0,
    auraPulseTimer: 2.0,
    hitCounter: 0,
    postDashKillTimer: 0,
    justDodgeFlashTimer: 0,
    justDodgeCooldown: 0,
    justDodgeMaxCooldown: 4.5,
    justDodgeEmpowerTimer: 0,
    justDodgeReadyAlertTimer: 0,
    ultimateCharge: 0,
    ultimateBlastTimer: 0,
    ultimateFlashColor: '#FACC15',
    isChargingKi: false,
    specialCharge: 0,
    specialChargeVfxCooldown: 0,
    terrainComboKind: null,
    terrainComboTimer: 0,
    attackTier: 0,
    manualAttackCooldown: 0,
    manualHitStreak: 0,
    manualHitStreakTimer: 0,
    overheadOrbTimer: 0,
    isGenkidamaCast: false,
    justDodgeActiveTimer: 0,
  };
}

type EnemyBehavior = 'chaser' | 'shooter' | 'dasher' | 'boss';

interface RoomEnemy {
  id: number;
  charId: string;
  name: string;
  stageName: string;
  stageIndex: number;
  effectiveLevel: number;
  anime: string;
  levelDisplay: string;
  auraColor: string;
  profile: ChibiVisualProfile;
  signature: EnemySignatureAttack;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  atk: number;
  behavior: EnemyBehavior;
  actionTimer: number;
  telegraphKind: 'none' | EnemyTelegraphPattern;
  telegraphTimer: number;
  telegraphMax: number;
  targetX: number;
  targetY: number;
  aoePoints: Array<{ x: number; y: number; r: number }>;
  bossPhase2Triggered: boolean;
  bossPhaseLevel?: 0 | 1 | 2;
  walkPhase: number;
  attackAnimTimer: number;
  hitFlashTimer: number;
  facingAngle: number;
  burnTimer: number;
  burnDps: number;
  chillTimer: number;
  poisonStacks: number;
  poisonTimer: number;
  poisonDps: number;
  sweepAngle: number;
  sweepEndAngle: number;
  sweepActiveTimer: number;
  sweepMaxTimer: number;
  sweepHitCooldown: number;
  punishTimer: number;
  patternCursor: number;
  isElite?: boolean;
  isEnemyPet?: boolean;
  enemyPetDef?: MiniPetDef;
  enemyPetRole?: 'harasser' | 'support' | 'flanker';
  aiFlankSign?: 1 | -1;
  staggerTimer?: number;
  shooterShots?: number;
  recoilVx?: number;
  recoilVy?: number;
  hazardBurnTimer?: number;
  terrainVfxCooldown?: number;
}

interface RunQuickMission {
  id: 'm_no_hit' | 'm_dash_kills' | 'm_synergy' | 'm_clear_3' | 'm_boss_slayer';
  icon: string;
  title: string;
  desc: string;
  target: number;
  progress: number;
  completed: boolean;
  coins: number;
  secondary: number;
  xp: number;
}

function buildQuickRunMissions(startWave: number): RunQuickMission[] {
  const mNoHit: RunQuickMission = {
    id: 'm_no_hit',
    icon: '🛡️',
    title: 'Sala Intacta',
    desc: 'Supera 1 oleada de combate sin recibir daño',
    target: 1,
    progress: 0,
    completed: false,
    coins: 8,
    secondary: 10,
    xp: 25,
  };
  const mDashKills: RunQuickMission = {
    id: 'm_dash_kills',
    icon: '⚡',
    title: 'Impulso de Ki',
    desc: 'Derrota 2 enemigos con Especial o Definitiva',
    target: 2,
    progress: 0,
    completed: false,
    coins: 10,
    secondary: 10,
    xp: 30,
  };
  const nearBoss = isTowerBossWave(startWave) || getNextBossWaveAfter(startWave) - startWave <= 4;
  const third: RunQuickMission = nearBoss
    ? {
        id: 'm_boss_slayer',
        icon: '👑',
        title: 'Cazador de Jefes',
        desc: 'Derrota al Jefe de oleada (×10 / ×25) y castiga su apertura',
        target: 1,
        progress: 0,
        completed: false,
        coins: 14,
        secondary: 16,
        xp: 45,
      }
    : {
        id: 'm_synergy',
        icon: '🔗',
        title: 'Despertar Sinérgico',
        desc: 'Activa al menos 1 sinergia de boosts en esta run',
        target: 1,
        progress: 0,
        completed: false,
        coins: 11,
        secondary: 14,
        xp: 35,
      };
  return [mNoHit, mDashKills, third];
}

function distPointToRaySegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const wx = px - x1;
  const wy = py - y1;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 0.0001 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq)) : 0;
  const projX = x1 + t * vx;
  const projY = y1 + t * vy;
  return Math.hypot(px - projX, py - projY);
}

interface RoomProjectile {
  fromPlayer: boolean;
  fromPet?: boolean;
  elementEffect?: PetElementEffect;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  style: ProjectileVisualStyle;
  color: string;
  coreColor: string;
  pierceLeft: number;
  bounceLeft: number;
  hitEnemyIds: Set<number>;
  isCrit?: boolean;
  isSpecialKi?: boolean;
  attackTier?: 1 | 2 | 3;
  isGenkidama?: boolean;
  isBreakable?: boolean;
  isBossHeavy?: boolean;
  isEliteShot?: boolean;
  life: number;
}

interface ArenaHazardTelegraph {
  id: number;
  x: number;
  y: number;
  r: number;
  timer: number;
  maxTimer: number;
  damage: number;
  color: string;
}

interface RoomParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  vy?: number;
  isPlayerDamage?: boolean;
}

interface PetRuntimeState {
  x: number;
  y: number;
  angle: number;
  cooldownTimer: number;
  castFlashTimer: number;
  shockwaveTimer: number;
  shockwaveX: number;
  shockwaveY: number;
}

interface RoomBerry {
  id: number;
  x: number;
  y: number;
  z: number;
  vz: number;
  vx: number;
  vy: number;
  healPct: number;
  kiGain: number;
  fruitBonus: number;
  color: string;
  glowColor: string;
  life: number;
  absorbedScale: number;
}

const PET_RARITY_LABELS: Record<PetRarity, { label: string; color: string }> = {
  común: { label: 'Común', color: '#94A3B8' },
  raro: { label: 'Raro', color: '#34D399' },
  épico: { label: 'Épico', color: '#A855F7' },
  legendario: { label: 'Legendario', color: '#FACC15' },
  mítico: { label: 'Mítico', color: '#FB7185' },
};

const PET_ROLE_LABELS: Record<PetRole, string> = {
  ataque: 'Ataque',
  defensa: 'Defensa',
  apoyo: 'Apoyo',
  utilidad: 'Utilidad',
};

interface WaveBracketModifier {
  id:
    | 'standard'
    | 'wind_rush'
    | 'meteor_shower'
    | 'crit_surge'
    | 'elemental_charge'
    | 'meteor_blitz';
  label: string;
  color: string;
  hasMeteors: boolean;
  playerSpeedMult: number;
  enemySpeedMult: number;
  projSpeedMult: number;
  critBonus: number;
  elementalBonus: number;
}

function getWaveBracketModifier(room: number): WaveBracketModifier {
  const bracket = Math.floor((Math.max(1, room) - 1) / 5);
  if (bracket === 0) {
    return {
      id: 'standard',
      label: 'Combate Estándar',
      color: '#2DD4BF',
      hasMeteors: false,
      playerSpeedMult: 1,
      enemySpeedMult: 1,
      projSpeedMult: 1,
      critBonus: 0,
      elementalBonus: 0,
    };
  }
  const cycle = bracket % 6;
  if (cycle === 1) {
    return {
      id: 'meteor_shower',
      label: '☄️ Lluvia de Meteoros',
      color: '#F97316',
      hasMeteors: true,
      playerSpeedMult: 1,
      enemySpeedMult: 1,
      projSpeedMult: 1,
      critBonus: 0,
      elementalBonus: 0,
    };
  }
  if (cycle === 2) {
    return {
      id: 'wind_rush',
      label: '💨 Vientos Veloz',
      color: '#E2E8F0',
      hasMeteors: false,
      playerSpeedMult: 1.09,
      enemySpeedMult: 1.06,
      projSpeedMult: 1.08,
      critBonus: 0,
      elementalBonus: 0,
    };
  }
  if (cycle === 3) {
    return {
      id: 'crit_surge',
      label: '⚡ Furia Crítica',
      color: '#FACC15',
      hasMeteors: false,
      playerSpeedMult: 1,
      enemySpeedMult: 1,
      projSpeedMult: 1,
      critBonus: 0.08,
      elementalBonus: 0,
    };
  }
  if (cycle === 4) {
    return {
      id: 'meteor_blitz',
      label: '🔥 Tormenta Ígnea',
      color: '#FB7185',
      hasMeteors: true,
      playerSpeedMult: 1,
      enemySpeedMult: 1,
      projSpeedMult: 1.06,
      critBonus: 0,
      elementalBonus: 0.14,
    };
  }
  if (cycle === 5) {
    return {
      id: 'elemental_charge',
      label: '🌀 Sobrecarga Elemental',
      color: '#A855F7',
      hasMeteors: false,
      playerSpeedMult: 1,
      enemySpeedMult: 1,
      projSpeedMult: 1,
      critBonus: 0,
      elementalBonus: 0.18,
    };
  }
  return {
    id: 'standard',
    label: '⚔️ Tramo Clásico',
    color: '#2DD4BF',
    hasMeteors: false,
    playerSpeedMult: 1,
    enemySpeedMult: 1,
    projSpeedMult: 1,
    critBonus: 0,
    elementalBonus: 0,
  };
}

function circleRectResolve(
  cx: number,
  cy: number,
  r: number,
  rect: ArenaObstacle,
  animTime = 0
): { x: number; y: number; hit: boolean } {
  const dyn = evaluateDynamicObstacleBounds(rect, animTime);
  const dx = cx - dyn.cx;
  const dy = cy - dyn.cy;
  const cos = Math.cos(-dyn.rotRad);
  const sin = Math.sin(-dyn.rotRad);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;

  const closestX = Math.max(-dyn.halfW, Math.min(lx, dyn.halfW));
  const closestY = Math.max(-dyn.halfH, Math.min(ly, dyn.halfH));
  const offX = lx - closestX;
  const offY = ly - closestY;
  const distSq = offX * offX + offY * offY;
  if (distSq >= r * r) return { x: cx, y: cy, hit: false };

  let resolvedLx = lx;
  let resolvedLy = ly;
  const dist = Math.sqrt(distSq);
  if (dist < 0.001) {
    const penX = dyn.halfW - Math.abs(lx);
    const penY = dyn.halfH - Math.abs(ly);
    if (penX < penY) {
      resolvedLx = (lx >= 0 ? 1 : -1) * (dyn.halfW + r);
    } else {
      resolvedLy = (ly >= 0 ? 1 : -1) * (dyn.halfH + r);
    }
  } else {
    const push = r - dist;
    resolvedLx += (offX / dist) * push;
    resolvedLy += (offY / dist) * push;
  }

  const wCos = Math.cos(dyn.rotRad);
  const wSin = Math.sin(dyn.rotRad);
  return {
    x: dyn.cx + resolvedLx * wCos - resolvedLy * wSin,
    y: dyn.cy + resolvedLx * wSin + resolvedLy * wCos,
    hit: true,
  };
}

function isSolidObstacle(obs: ArenaObstacle): boolean {
  return obs.kind === 'stone' || obs.kind === 'mini_wall' || obs.kind === 'low_pillar';
}

function doesBlockProjectiles(obs: ArenaObstacle): boolean {
  return obs.kind === 'stone' || obs.kind === 'mini_wall' || obs.kind === 'low_pillar';
}

function rayClipToSolidObstacles(
  ox: number,
  oy: number,
  ang: number,
  maxDist: number,
  obstacles: ArenaObstacle[],
  animTime = 0
): number {
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  let bestDist = maxDist;
  for (const obs of obstacles) {
    if (!doesBlockProjectiles(obs)) continue;
    const dyn = evaluateDynamicObstacleBounds(obs, animTime);
    const relX = ox - dyn.cx;
    const relY = oy - dyn.cy;
    const cos = Math.cos(-dyn.rotRad);
    const sin = Math.sin(-dyn.rotRad);
    const lx = relX * cos - relY * sin;
    const ly = relX * sin + relY * cos;
    const ldx = dx * cos - dy * sin;
    const ldy = dx * sin + dy * cos;

    let tx1 = -Infinity;
    let tx2 = Infinity;
    if (Math.abs(ldx) < 1e-6) {
      if (Math.abs(lx) > dyn.halfW) continue;
    } else {
      tx1 = (-dyn.halfW - lx) / ldx;
      tx2 = (dyn.halfW - lx) / ldx;
      if (tx1 > tx2) {
        const tmp = tx1;
        tx1 = tx2;
        tx2 = tmp;
      }
    }

    let ty1 = -Infinity;
    let ty2 = Infinity;
    if (Math.abs(ldy) < 1e-6) {
      if (Math.abs(ly) > dyn.halfH) continue;
    } else {
      ty1 = (-dyn.halfH - ly) / ldy;
      ty2 = (dyn.halfH - ly) / ldy;
      if (ty1 > ty2) {
        const tmp = ty1;
        ty1 = ty2;
        ty2 = tmp;
      }
    }

    const tEnter = Math.max(tx1, ty1);
    const tExit = Math.min(tx2, ty2);
    if (tExit >= Math.max(0, tEnter) && tEnter >= 0 && tEnter < bestDist) {
      bestDist = tEnter;
    }
  }
  return bestDist;
}

function angleDiffRad(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function pointInRect(
  px: number,
  py: number,
  rect: ArenaObstacle,
  pad = 0,
  animTime = 0
): boolean {
  const dyn = evaluateDynamicObstacleBounds(rect, animTime);
  const dx = px - dyn.cx;
  const dy = py - dyn.cy;
  const cos = Math.cos(-dyn.rotRad);
  const sin = Math.sin(-dyn.rotRad);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  return Math.abs(lx) <= dyn.halfW + pad && Math.abs(ly) <= dyn.halfH + pad;
}

const SKILL_SLOT_LABELS: Record<RoomSkillSlot, string> = {
  physical: 'Básica',
  special: 'Especial',
  ultimate: 'Definitiva',
};

function toEnemySnapshots(enemies: RoomEnemy[]): ArenaFighterSnapshot[] {
  return enemies.map((e) => ({
    id: e.id,
    charId: e.charId,
    name: e.name,
    stageName: e.stageName,
    stageIndex: e.stageIndex,
    effectiveLevel: e.effectiveLevel,
    profile: e.profile,
    radius: e.radius,
    levelDisplay: e.levelDisplay,
    hpPct: e.hp / Math.max(1, e.maxHp),
    x: e.x,
    y: e.y,
    isBoss: e.behavior === 'boss',
    isElite: Boolean(e.isElite),
    isEnemyPet: Boolean(e.isEnemyPet),
    enemyPetDef: e.enemyPetDef,
    enemyPetRole: e.enemyPetRole,
    enemyRole: e.behavior,
    bossPhase2: e.bossPhase2Triggered,
  }));
}

export function RoomTowerMode({
  mode = 'salas',
  user,
  soundEnabled,
  onToggleSound,
  onRoomCleared,
  onAwardRunChest,
  onOpenBodega,
  onAcknowledgeNewContent,
  onBuyAccessory,
  onEquipAccessory,
  onEquipBestAccessories,
  onOpenAccessorySupplyBox,
  onBuyPet,
  onEquipPet,
  onToggleFavoritePet,
  onOpenPetPack,
  onDiscoverRoomCodex,
  onAwardRunMissionReward,
  onConsumeSalasWorkoutBoost,
}: RoomTowerModeProps) {
  const isTorre = mode === 'torre';
  const [screen, setScreen] = useState<TowerScreenState>('LOBBY');
  const [pauseSubView, setPauseSubView] = useState<'menu' | 'synergies'>('menu');
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [lobbyDrawer, setLobbyDrawer] = useState<
    'none' | 'technique' | 'pets' | 'accessories' | 'checkpoints' | 'missions'
  >('none');
  const [codexOpen, setCodexOpen] = useState(false);
  const [codexTab, setCodexTab] = useState<'synergies' | 'boosts'>('synergies');
  const [codexCatFilter, setCodexCatFilter] = useState<'all' | RunUpgradeCategory>('all');
  const [petFranchiseFilter, setPetFranchiseFilter] = useState<'Todas' | PetFranchise>('Todas');
  const [petRoleFilter, setPetRoleFilter] = useState<'Todas' | PetTacticalRole>('Todas');
  const [petFavOnly, setPetFavOnly] = useState(false);
  const [petNewOnly, setPetNewOnly] = useState(false);
  const [petShowPacks, setPetShowPacks] = useState(false);
  const [selectedSagaId, setSelectedSagaId] = useState<string>('saga_01_konoha');
  const [selectedRiskPact, setSelectedRiskPact] = useState<RiskPactId>('normal');
  const [pathChoices, setPathChoices] = useState<RoomPathOption[]>([]);
  const [finisherFlashKey, setFinisherFlashKey] = useState(0);
  const [finisherOverlay, setFinisherOverlay] = useState<{
    active: boolean;
    isBoss: boolean;
    label: string;
  }>({ active: false, isBoss: false, label: '' });
  const [runMissions, setRunMissions] = useState<RunQuickMission[]>(() =>
    buildQuickRunMissions(1)
  );

  const [selectedSkillSlot, setSelectedSkillSlot] = useState<RoomSkillSlot>(() => {
    if (typeof window === 'undefined') return 'special';
    try {
      const saved = window.localStorage.getItem(
        `animefit_room_skill_${user.username}`
      );
      if (saved === 'physical' || saved === 'special' || saved === 'ultimate') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'special';
  });

  const handleChangeSkillSlot = (slot: RoomSkillSlot) => {
    setSelectedSkillSlot(slot);
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(`animefit_room_skill_${user.username}`, slot);
      }
    } catch {
      // ignore storage errors
    }
  };

  const lv = getLevelInfo(user.xp);
  const profileStage = getActiveCharacterStage(user);
  const warrior = profileStage.char;
  const [runStageIndex, setRunStageIndex] = useState<number>(0);

  useEffect(() => {
    setRunStageIndex(0);
  }, [selectedSagaId]);

  const activeStage = useMemo(() => {
    const maxStageIdx = Math.max(0, warrior.stages.length - 1);
    if (screen === 'LOBBY') {
      const lobbySt = warrior.stages[0];
      return {
        ...profileStage,
        stageIndex: 0,
        stageName: lobbySt.phase,
        stageLevel: lobbySt.levelReq,
        effectiveLevel: Math.max(1, lobbySt.levelReq),
        nextStage: warrior.stages[1] || null,
      };
    }
    const clampedIdx = Math.max(0, Math.min(maxStageIdx, runStageIndex));
    const stObj = warrior.stages[clampedIdx] || warrior.stages[0];
    return {
      ...profileStage,
      stageIndex: clampedIdx,
      stageName: stObj.phase,
      stageLevel: stObj.levelReq,
      effectiveLevel: Math.max(profileStage.effectiveLevel, stObj.levelReq),
      nextStage: warrior.stages[clampedIdx + 1] || null,
    };
  }, [profileStage, runStageIndex, screen, warrior.stages]);

  const warriorMoveset = getCharacterPhaseMoveset(
    warrior.id,
    activeStage.effectiveLevel,
    activeStage.stageName
  );
  const playerProjVisual = useMemo(
    () =>
      resolvePlayerProjectileVisual(
        warrior.id,
        activeStage.stageName,
        activeStage.effectiveLevel,
        selectedSkillSlot,
        warriorMoveset,
        activeStage.stageIndex
      ),
    [
      warrior.id,
      activeStage.stageName,
      activeStage.stageIndex,
      activeStage.effectiveLevel,
      selectedSkillSlot,
      warriorMoveset,
    ]
  );
  const playerPhaseVisual = useMemo(
    () =>
      getPhaseVisualProfile(
        warrior.id,
        activeStage.stageName,
        activeStage.effectiveLevel
      ),
    [warrior.id, activeStage.stageName, activeStage.effectiveLevel]
  );
  const playerChibiProfile = useMemo(
    () =>
      getChibiVisualProfile(
        warrior.id,
        activeStage.stageName,
        activeStage.effectiveLevel,
        playerPhaseVisual.auraColor || warriorMoveset.accentColor || warrior.auraColor
      ),
    [
      warrior.id,
      activeStage.stageName,
      activeStage.effectiveLevel,
      playerPhaseVisual.auraColor,
      warriorMoveset.accentColor,
      warrior.auraColor,
    ]
  );

  const equippedAccessories = useMemo(
    () => getEquippedAccessoriesList(user.equippedAccessories),
    [user.equippedAccessories]
  );
  const accessoryLoadoutSummary = useMemo(
    () => computeAccessoryLoadoutSummary(user.equippedAccessories, user),
    [user]
  );
  const ownedPetIds = useMemo(() => getOwnedPetIds(user), [user]);
  const favoritePetIds = useMemo(() => getFavoritePetIds(user), [user]);
  const favoritePetSet = useMemo(() => new Set(favoritePetIds), [favoritePetIds]);
  const equippedPet = useMemo(() => getEquippedPet(user), [user]);
  const equippedPetMastery = useMemo(
    () =>
      getPetMasteryBonus(
        getPetDuplicateCount(user, equippedPet?.id)
      ),
    [user, equippedPet?.id]
  );

  const activeCheckpointsList = isTorre ? TOWER_CHECKPOINTS : SAGA_CHECKPOINTS;
  const sagaProgressMap = useMemo(
    () => (isTorre ? getNormalizedTowerProgress(user) : getNormalizedSagaProgress(user)),
    [isTorre, user]
  );
  const roomSagaProgressForCarry = useMemo(
    () => getNormalizedSagaProgress(user),
    [user]
  );
  const selectedSaga = useMemo(() => getSagaById(selectedSagaId), [selectedSagaId]);
  const selectedSagaEntry = sagaProgressMap[selectedSaga.id] || {
    unlocked: selectedSaga.order === 1,
    bestWave: 0,
    completed: false,
    checkpoints: [],
    bossMilestones: [],
  };

  const bestFloor = isTorre
    ? Math.max(
        0,
        Math.floor(Number(user.towerBestFloor || user.survivalBestWave || 0))
      )
    : Math.max(0, Math.floor(Number(user.roomBestFloor || 0)));
  const secondaryBalance = Math.max(
    0,
    Math.floor(Number(user.secondaryCoins || 0))
  );
  const primaryCoinsBalance = Math.max(0, Math.floor(Number(user.coins || 0)));

  const [hudState, setHudState] = useState({
    sagaId: 'saga_01_konoha',
    room: 1,
    hp: 200,
    maxHp: 200,
    shield: 0,
    dashReadyPct: 100,
    dashCdLeft: 0,
    justDodgeReady: true,
    justDodgeReadyPct: 100,
    justDodgeCdLeft: 0,
    justDodgeEmpowered: false,
    justDodgeReadyAlert: false,
    ultimateCharge: 0,
    ultimateName: warriorMoveset.ultimate.name,
    ultimateEffect: warriorMoveset.ultimate.effect,
    basicName: warriorMoveset.physical.name,
    isChargingKi: false,
    specialCharge: 0,
    specialName: warriorMoveset.special.name,
    isJustDodging: false,
    petBoostLabel: equippedPet ? `🐾 ${equippedPet.name}` : '',
    petReady: true,
    petCdLeft: 0,
    terrainComboKind: null as 'water' | 'wind' | 'ice' | null,
    orbCharges: 0,
    orbName: '',
    orbIcon: '💠',
    portalOpen: false,
    bossName: '' as string,
    bossStage: '' as string,
    bossMove: '' as string,
    bossHp: 0,
    bossMaxHp: 0,
    bossPhase2: false,
    enemiesLeft: 0,
    enemiesTotal: 0,
    runSecondaryEarned: 0,
    activeSynergyIds: [] as string[],
    activeBlessingIds: [] as string[],
    pauseReason: 'manual' as 'manual' | 'blur',
    bannerText: '',
    stageIndex: 0,
    stageName: warrior.stages[0]?.phase || 'Base',
    nextStageName: warrior.stages[1]?.phase || '',
    evolutionKi: 0,
    evolutionReady: false,
    isTransforming: false,
    transformLabel: '',
    evolutionMastery: 0,
    towerTimeLeft: 0,
    towerTimeLimit: 0,
    towerTimedExpired: false,
    towerModNotice: null as {
      floorTag: string;
      label: string;
      shortRule: string;
      color: string;
    } | null,
    obstacleNotice: null as {
      id: string;
      icon: string;
      label: string;
      desc: string;
      color: string;
    } | null,
    playerTerrainStatus: {
      wet: false,
      sinking: false,
      sinkingPct: 0,
      burning: false,
      slidingIce: false,
    },
    activeTempBuffs: [] as Array<{
      id: string;
      icon: string;
      title: string;
      remainingSec: number;
      remainingRooms: number;
      accent: string;
    }>,
    expiredBuffTitle: null as string | null,
    encounterTag: '' as string,
    encounterIcon: '' as string,
    encounterAccent: '#38BDF8',
    specialThreshold: 35,
  });
  const [clashOverlay, setClashOverlay] = useState<{
    playerPower: number;
    timeLeft: number;
    maxDuration: number;
    playerMoveName: string;
    bossMoveName: string;
    color: string;
  } | null>(null);
  const [upgradeChoices, setUpgradeChoices] = useState<RunUpgradeDef[]>([]);
  const [upgradeIsTowerBlessing, setUpgradeIsTowerBlessing] = useState(false);
  const [checkpointBoostChoices, setCheckpointBoostChoices] = useState<RunUpgradeDef[]>([]);
  const [starterLoadoutChoices, setStarterLoadoutChoices] = useState<RunAttackLoadout[]>([]);
  const [milestoneTempChoices, setMilestoneTempChoices] = useState<TemporaryRunBuffDef[]>([]);
  const [milestoneSwapOffer, setMilestoneSwapOffer] = useState<{
    slot: RunAttackSlot;
    current: RunTechniqueCandidate;
    candidate: RunTechniqueCandidate;
  } | null>(null);
  const [milestoneSwapDecision, setMilestoneSwapDecision] = useState<'keep' | 'equip'>('keep');
  const [milestoneTempPicked, setMilestoneTempPicked] = useState<TemporaryRunBuffDef | null>(null);
  const [lastClearSummary, setLastClearSummary] =
    useState<TowerFloorClearResult | null>(null);
  const [runReport, setRunReport] = useState({
    sagaId: 'saga_01_konoha',
    startWave: 1,
    reachedRoom: 1,
    clearedRooms: 0,
    enemiesDefeated: 0,
    secondaryEarned: 0,
    bossesDefeatedThisRun: [] as number[],
    isNewPersonalRecord: false,
    previousBest: 0,
    activeBlessingIds: [] as string[],
  });
  const [runChest, setRunChest] = useState<ChestRewardSummary | null>(null);
  const [bodegaRunChest, setBodegaRunChest] = useState<BodegaChestItem | null>(null);
  const [exitChestSummary, setExitChestSummary] =
    useState<ChestRewardSummary | null>(null);
  const [bodegaExitChest, setBodegaExitChest] =
    useState<BodegaChestItem | null>(null);
  const [milestoneChestModal, setMilestoneChestModal] = useState<{
    chest: ChestRewardSummary;
    resumeTo: 'UPGRADE_PICK' | 'NEXT_ROOM';
  } | null>(null);
  const [bodegaMilestoneModal, setBodegaMilestoneModal] = useState<{
    chest: BodegaChestItem;
    resumeTo: 'UPGRADE_PICK' | 'NEXT_ROOM';
  } | null>(null);
  const [victoryMilestoneChest, setVictoryMilestoneChest] =
    useState<ChestRewardSummary | null>(null);
  const [bodegaVictoryMilestoneChest, setBodegaVictoryMilestoneChest] =
    useState<BodegaChestItem | null>(null);
  const [runBossDrops, setRunBossDrops] = useState<BossMilestoneDropResult[]>([]);
  const [milestoneFlashKey, setMilestoneFlashKey] = useState(0);
  const [lobbyNowTick, setLobbyNowTick] = useState(() => Date.now());
  useEffect(() => {
    if (screen !== 'LOBBY') return;
    const t = window.setInterval(() => setLobbyNowTick(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [screen]);
  const lobbyCombatScaling = useMemo(
    () => computePlayerCombatScaling(user, lobbyNowTick),
    [user, lobbyNowTick]
  );
  const lobbyEffectiveStats = useMemo(
    () => computeEffectiveWarriorStatsSummary(user, lobbyNowTick),
    [user, lobbyNowTick]
  );
  const dailyMissionsSnapshot = useMemo(
    () => loadDailyMissionsState(user.username),
    [
      user.username,
      user.workoutsDone,
      user.roomBestFloor,
      user.secondaryCoins,
      screen,
    ]
  );
  const [activeWaveMeta, setActiveWaveMeta] = useState<{
    waveKey: number;
    enemies: ArenaFighterSnapshot[];
    obstacles: ArenaObstacle[];
    portalOpen: boolean;
    room: number;
    sagaId: string;
  }>({
    waveKey: 0,
    enemies: [],
    obstacles: [],
    portalOpen: false,
    room: 1,
    sagaId: 'saga_01_konoha',
  });

  const fullscreenRootRef = useRef<HTMLDivElement | null>(null);
  const domRegistryRef = useRef<ArenaDomRegistry>({
    stageRoot: null,
    playerBarWrap: null,
    playerHpFill: null,
    hurtVignette: null,
    floatLayer: null,
    joystickWrap: null,
    joystickKnob: null,
    flankIndicators: [null, null],
    enemyBars: new Map(),
    syncThreeFrame: null,
  });
  const runChestAwardedRef = useRef(false);
  const waveKeyCounterRef = useRef(0);
  const lastRenderedEnemyIdsRef = useRef('');
  const lastRenderedPortalOpenRef = useRef(false);
  const screenRef = useRef<TowerScreenState>('LOBBY');
  screenRef.current = screen;

  const nextEnemyIdRef = useRef(1);

  const playerRef = useRef<PlayerRunState>(createInitialPlayerRunState(200, 28));

  const petStateRef = useRef<PetRuntimeState>({
    x: ARENA_W / 2 - 34,
    y: ARENA_H - 82,
    angle: Math.PI,
    cooldownTimer: 0.8,
    castFlashTimer: 0,
    shockwaveTimer: 0,
    shockwaveX: ARENA_W / 2,
    shockwaveY: ARENA_H - 82,
  });

  const roomStateRef = useRef({
    sagaId: 'saga_01_konoha',
    startWave: 1,
    room: 1,
    clearedRooms: 0,
    enemiesDefeated: 0,
    runSecondaryEarned: 0,
    bossesDefeatedThisRun: [] as number[],
    portalOpen: false,
    roomHandledClear: false,
    obstacles: [] as ArenaObstacle[],
    allObstacles: [] as ArenaObstacle[],
    terrainContacts: [] as SyncTerrainContactInput[],
    shockPads: [] as Array<{ id: string; charge: number; discharging: boolean }>,
    stairClimbProgress: 0,
    prevBestBeforeRun: 0,
    enemies: [] as RoomEnemy[],
    enemiesTotal: 0,
    projectiles: [] as RoomProjectile[],
    meteorStrikes: [] as ArenaHazardTelegraph[],
    meteorCooldown: 2.0,
    particles: [] as RoomParticle[],
    floats: [] as FloatingText[],
    bannerText: '',
    bannerTimer: 0,
    shakeTimer: 0,
    hitStopTimer: 0,
    animTime: 0,
    roomTookDamage: false,
    missions: buildQuickRunMissions(1) as RunQuickMission[],
    riskPact: 'normal' as RiskPactId,
    activeRoomPath: null as RoomPathOption | null,
    workoutBoostActive: false,
    finisherTimer: 0,
    finisherTriggered: false,
    finisherIsBoss: false,
    lastKillX: ARENA_W / 2,
    lastKillY: ARENA_H / 2,
    lastKillColor: '#FACC15',
    orbCharges: 0,
    orbActiveKind: null as AnimeAccessoryDef['orbActiveKind'] | null,
    orbActiveValue: 0,
    orbName: '',
    orbIcon: '💠',
    stageIndex: 0,
    evolutionKi: 0,
    evolutionReady: false,
    transformTimer: 0,
    transformDuration: 1.45,
    transformTargetStage: 0,
    transformSwapped: false,
    transformWaveTimer: 0,
    transformColor: '#FACC15',
    transformLabel: '',
    autoTransformDelay: 0,
    evolutionMastery: 0,
    towerModifier: null as TowerFloorModifier | null,
    towerModNotice: null as {
      floorTag: string;
      label: string;
      shortRule: string;
      color: string;
    } | null,
    towerModNoticeTimer: 0,
    towerTimeLeft: 0,
    towerTimeLimit: 0,
    towerTimedExpired: false,
    towerClearedOnTime: false,
    obstacleNotice: null as {
      id: string;
      icon: string;
      label: string;
      desc: string;
      color: string;
    } | null,
    obstacleNoticeTimer: 0,
    seenHazardKinds: new Set<string>(),
    slowMoTimer: 0,
    clash: {
      active: false,
      x: ARENA_W / 2,
      y: ARENA_H / 2,
      playerPower: 50,
      elapsed: 0,
      maxDuration: 3.8,
      lastTapTs: 0,
      drainRate: 18,
      tapGain: 12,
      bossId: -1,
      color: '#38BDF8',
      playerMoveName: 'Definitiva',
      bossMoveName: 'Impacto Jefe',
      playerDmg: 100,
      bossDmg: 24,
    },
    playerTerrainStatus: {
      wet: false,
      sinking: false,
      sinkingPct: 0,
      burning: false,
      slidingIce: false,
    },
    runLoadout: null as RunAttackLoadout | null,
    berries: [] as RoomBerry[],
    activeTempBuffs: [] as ActiveTemporaryRunBuff[],
    expiredBuffNotice: null as { id: string; title: string; timer: number } | null,
    encounterIdentity: null as WaveEncounterIdentity | null,
    ultCoverFloatCooldown: 0,
    obstacleRicochetCounts: {} as Record<string, number>,
  });

  const keysRef = useRef<Set<string>>(new Set());
  const basicHoldRef = useRef<{ active: boolean; pointerId: number | null }>({
    active: false,
    pointerId: null,
  });
  const joyRef = useRef<{
    active: boolean;
    source: 'stage' | null;
    pointerId: number | null;
    originX: number;
    originY: number;
    curX: number;
    curY: number;
    dx: number;
    dy: number;
  }>({
    active: false,
    source: null,
    pointerId: null,
    originX: 0,
    originY: 0,
    curX: 0,
    curY: 0,
    dx: 0,
    dy: 0,
  });

  const onRoomClearedRef = useRef(onRoomCleared);
  onRoomClearedRef.current = onRoomCleared;
  const onAwardRunChestRef = useRef(onAwardRunChest);
  onAwardRunChestRef.current = onAwardRunChest;
  const onDiscoverRoomCodexRef = useRef(onDiscoverRoomCodex);
  onDiscoverRoomCodexRef.current = onDiscoverRoomCodex;
  const onAwardRunMissionRewardRef = useRef(onAwardRunMissionReward);
  onAwardRunMissionRewardRef.current = onAwardRunMissionReward;
  const onConsumeSalasWorkoutBoostRef = useRef(onConsumeSalasWorkoutBoost);
  onConsumeSalasWorkoutBoostRef.current = onConsumeSalasWorkoutBoost;
  const userRef = useRef(user);
  userRef.current = user;
  const activeStageRef = useRef(activeStage);
  activeStageRef.current = activeStage;
  const warriorMovesetRef = useRef(warriorMoveset);
  warriorMovesetRef.current = warriorMoveset;
  const playerProjVisualRef = useRef(playerProjVisual);
  playerProjVisualRef.current = playerProjVisual;
  const playerChibiRef = useRef(playerChibiProfile);
  playerChibiRef.current = playerChibiProfile;
  const equippedRef = useRef<AnimeAccessoryDef[]>(equippedAccessories);
  equippedRef.current = equippedAccessories;
  const equippedPetRef = useRef<MiniPetDef | null>(equippedPet);
  equippedPetRef.current = equippedPet;
  const equippedPetMasteryRef = useRef(equippedPetMastery);
  equippedPetMasteryRef.current = equippedPetMastery;

  const advanceRunMission = useCallback(
    (missionId: RunQuickMission['id'], delta = 1) => {
      const rs = roomStateRef.current;
      let changed = false;
      rs.missions = rs.missions.map((m) => {
        if (m.id !== missionId || m.completed) return m;
        const nextProgress = Math.min(m.target, m.progress + delta);
        const nowDone = nextProgress >= m.target;
        changed = true;
        if (nowDone) {
          rs.runSecondaryEarned += m.secondary;
          rs.bannerText = `🎯 Misión: ${m.title} (+${m.coins} 🪙 · +${m.secondary} 🍇)`;
          rs.bannerTimer = 2.1;
          onAwardRunMissionRewardRef.current?.({
            missionId: m.id,
            title: m.title,
            coins: m.coins,
            secondary: m.secondary,
            xp: m.xp,
          });
          playRoomTowerSound('upgrade', {
            charId: activeStageRef.current.char.id,
            anime: activeStageRef.current.char.anime,
          });
        }
        return {
          ...m,
          progress: nextProgress,
          completed: nowDone,
        };
      });
      if (changed) {
        setRunMissions([...rs.missions]);
      }
    },
    []
  );

  const grantRunChestOnce = useCallback(
    (
      clearedRooms: number,
      sagaId: string,
      reason: 'end' | 'exit'
    ): RunAwardedChestResult | null => {
      if (runChestAwardedRef.current || clearedRooms <= 0 || !onAwardRunChestRef.current) {
        return null;
      }
      runChestAwardedRef.current = true;
      const raw = onAwardRunChestRef.current(clearedRooms, sagaId, reason);
      if (!raw) return null;
      const normalized: RunAwardedChestResult =
        'summary' in raw || 'bodegaChest' in raw
          ? raw
          : { summary: raw as ChestRewardSummary, bodegaChest: null };
      if (normalized.summary) {
        setRunChest(normalized.summary);
      }
      if (normalized.bodegaChest) {
        setBodegaRunChest(normalized.bodegaChest);
      }
      return normalized;
    },
    []
  );

  // All Salas fighters & pets render procedurally in 3D Chibi (no 2D asset preloading needed)

  const hasTempBuff = useCallback((kind: TemporaryRunBuffKind): boolean => {
    return roomStateRef.current.activeTempBuffs.some(
      (b) => b.kind === kind && b.remainingSec > 0 && b.remainingRooms > 0
    );
  }, []);

  const spawnBerriesAt = useCallback(
    (cx: number, cy: number, count: number, isBossDrop = false) => {
      const rs = roomStateRef.current;
      for (let i = 0; i < count; i += 1) {
        const ang = (Math.PI * 2 * i) / Math.max(1, count) + (Math.random() - 0.5) * 0.55;
        const speed = (isBossDrop ? 88 : 66) + Math.random() * 44;
        rs.berries.push({
          id: nextEnemyIdRef.current++,
          x: Math.max(WALL_PAD + 18, Math.min(ARENA_W - WALL_PAD - 18, cx)),
          y: Math.max(WALL_TOP + 22, Math.min(ARENA_H - WALL_PAD - 22, cy)),
          z: 8,
          vz: (isBossDrop ? 132 : 104) + Math.random() * 28,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          healPct: isBossDrop ? 0.14 : 0.1,
          kiGain: isBossDrop ? 15 : 10,
          fruitBonus: isBossDrop ? 3 : 2,
          color: isBossDrop ? '#FB7185' : '#34D399',
          glowColor: isBossDrop ? '#FACC15' : '#5EEAD4',
          life: 16,
          absorbedScale: 1,
        });
      }
      if (rs.berries.length > 24) {
        rs.berries.splice(0, rs.berries.length - 24);
      }
    },
    []
  );

  const clearInputs = useCallback(() => {
    keysRef.current.clear();
    basicHoldRef.current = { active: false, pointerId: null };
    const stageEl = domRegistryRef.current.stageRoot;
    const activePid = joyRef.current.pointerId;
    if (stageEl && activePid !== null) {
      try {
        if (stageEl.hasPointerCapture(activePid)) {
          stageEl.releasePointerCapture(activePid);
        }
      } catch {
        // Safe cleanup fallback
      }
    }
    joyRef.current.active = false;
    joyRef.current.source = null;
    joyRef.current.pointerId = null;
    joyRef.current.dx = 0;
    joyRef.current.dy = 0;
    playerRef.current.isChargingKi = false;
  }, []);

  const enterImmersiveFullscreen = useCallback((targetEl?: HTMLElement | null) => {
    if (typeof document === 'undefined') return;
    const el = targetEl || document.documentElement;
    if (!el) return;
    try {
      const fsDoc = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      if (document.fullscreenElement || fsDoc.webkitFullscreenElement) return;
      const req =
        el.requestFullscreen ||
        (
          el as HTMLElement & {
            webkitRequestFullscreen?: () => Promise<void> | void;
          }
        ).webkitRequestFullscreen;
      if (typeof req === 'function') {
        Promise.resolve(req.call(el)).catch(() => {
          // Safe CSS portal fullscreen fallback on iOS/WebViews
        });
      }
    } catch {
      // Safe fallback
    }
  }, []);

  const exitImmersiveFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    try {
      const fsDoc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void> | void;
      };
      if (document.fullscreenElement || fsDoc.webkitFullscreenElement) {
        const exitFn = document.exitFullscreen || fsDoc.webkitExitFullscreen;
        if (typeof exitFn === 'function') {
          Promise.resolve(exitFn.call(document)).catch(() => {
            // ignore
          });
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleImmersiveFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    const fsDoc = document as Document & {
      webkitFullscreenElement?: Element | null;
    };
    if (document.fullscreenElement || fsDoc.webkitFullscreenElement) {
      exitImmersiveFullscreen();
    } else {
      enterImmersiveFullscreen(
        fullscreenRootRef.current || document.documentElement
      );
    }
  }, [enterImmersiveFullscreen, exitImmersiveFullscreen]);

  const resetPooledDomLayers = useCallback(() => {
    const reg = domRegistryRef.current;
    if (reg.floatLayer) {
      for (let i = 0; i < reg.floatLayer.children.length; i += 1) {
        (reg.floatLayer.children[i] as HTMLElement).style.display = 'none';
      }
    }
    if (reg.playerBarWrap) reg.playerBarWrap.style.display = 'none';
    if (reg.hurtVignette) reg.hurtVignette.style.opacity = '0';
    if (reg.joystickWrap) reg.joystickWrap.style.display = 'none';
    if (reg.flankIndicators) {
      for (let i = 0; i < reg.flankIndicators.length; i += 1) {
        const el = reg.flankIndicators[i];
        if (el) el.style.display = 'none';
      }
    }
    reg.enemyBars.clear();
  }, []);

  const clearTransientArenaState = useCallback(() => {
    stopAllCombatAudio();
    const rs = roomStateRef.current;
    rs.portalOpen = false;
    rs.roomHandledClear = false;
    rs.enemies = [];
    rs.projectiles = [];
    rs.berries = [];
    rs.meteorStrikes = [];
    rs.meteorCooldown = 2.0;
    rs.particles = [];
    rs.floats = [];
    rs.obstacles = [];
    rs.allObstacles = [];
    rs.terrainContacts = [];
    rs.shockPads = [];
    rs.stairClimbProgress = 0;
    rs.bannerText = '';
    rs.bannerTimer = 0;
    rs.shakeTimer = 0;
    rs.hitStopTimer = 0;
    rs.finisherTimer = 0;
    rs.finisherTriggered = false;
    rs.finisherIsBoss = false;
    rs.activeRoomPath = null;
    rs.transformTimer = 0;
    rs.transformWaveTimer = 0;
    rs.transformSwapped = false;
    rs.transformLabel = '';
    rs.autoTransformDelay = 0;
    rs.towerModifier = null;
    rs.towerModNotice = null;
    rs.towerModNoticeTimer = 0;
    rs.towerTimeLeft = 0;
    rs.towerTimeLimit = 0;
    rs.towerTimedExpired = false;
    rs.towerClearedOnTime = false;
    rs.obstacleNotice = null;
    rs.obstacleNoticeTimer = 0;
    rs.seenHazardKinds.clear();
    rs.slowMoTimer = 0;
    rs.clash.active = false;
    rs.clash.elapsed = 0;
    rs.expiredBuffNotice = null;
    rs.ultCoverFloatCooldown = 0;
    rs.obstacleRicochetCounts = {};
    rs.playerTerrainStatus = {
      wet: false,
      sinking: false,
      sinkingPct: 0,
      burning: false,
      slidingIce: false,
    };
    petStateRef.current.castFlashTimer = 0;
    petStateRef.current.shockwaveTimer = 0;
    playerRef.current.dashTimer = 0;
    playerRef.current.justDodgeFlashTimer = 0;
    playerRef.current.justDodgeReadyAlertTimer = 0;
    playerRef.current.justDodgeEmpowerTimer = 0;
    playerRef.current.justDodgeActiveTimer = 0;
    playerRef.current.ultimateBlastTimer = 0;
    playerRef.current.overheadOrbTimer = 0;
    playerRef.current.isGenkidamaCast = false;
    playerRef.current.attackTier = 0;
    playerRef.current.manualAttackCooldown = 0;
    playerRef.current.manualHitStreak = 0;
    playerRef.current.manualHitStreakTimer = 0;
    playerRef.current.terrainComboTimer = 0;
    playerRef.current.terrainComboKind = null;
    setFinisherOverlay({ active: false, isBoss: false, label: '' });
    setClashOverlay(null);
    setHudState((prev) => ({
      ...prev,
      portalOpen: false,
      enemiesLeft: 0,
      bannerText: '',
      activeSynergyIds: [],
      activeBlessingIds: [],
      towerModNotice: null,
      obstacleNotice: null,
      justDodgeEmpowered: false,
      justDodgeReadyAlert: false,
      isJustDodging: false,
      terrainComboKind: null,
      expiredBuffTitle: null,
      playerTerrainStatus: {
        wet: false,
        sinking: false,
        sinkingPct: 0,
        burning: false,
        slidingIce: false,
      },
    }));
    lastRenderedEnemyIdsRef.current = '';
    lastRenderedPortalOpenRef.current = false;
    resetPooledDomLayers();
  }, [resetPooledDomLayers]);

  const finishExitToLobby = useCallback(() => {
    clearInputs();
    clearTransientArenaState();
    roomStateRef.current.activeTempBuffs = [];
    roomStateRef.current.runLoadout = null;
    playerRef.current.upgradeCounts = {};
    setActiveWaveMeta((prev) => ({
      ...prev,
      enemies: [],
      obstacles: [],
      portalOpen: false,
    }));
    setUpgradeChoices([]);
    setPathChoices([]);
    setCheckpointBoostChoices([]);
    setStarterLoadoutChoices([]);
    setMilestoneTempChoices([]);
    setMilestoneSwapOffer(null);
    setMilestoneTempPicked(null);
    setUpgradeIsTowerBlessing(false);
    setPauseSubView('menu');
    setExitChestSummary(null);
    setBodegaExitChest(null);
    setMilestoneChestModal(null);
    setBodegaMilestoneModal(null);
    setVictoryMilestoneChest(null);
    setBodegaVictoryMilestoneChest(null);
    exitImmersiveFullscreen();
    setScreen('LOBBY');
  }, [clearInputs, clearTransientArenaState, exitImmersiveFullscreen]);

  const exitTowerRun = useCallback(() => {
    clearInputs();
    const rs = roomStateRef.current;
    if (
      screenRef.current !== 'GAME_OVER' &&
      screenRef.current !== 'SAGA_VICTORY' &&
      !runChestAwardedRef.current &&
      rs.clearedRooms > 0
    ) {
      const awarded = grantRunChestOnce(rs.clearedRooms, rs.sagaId, 'exit');
      if (awarded && (awarded.summary || awarded.bodegaChest)) {
        clearTransientArenaState();
        playerRef.current.upgradeCounts = {};
        setActiveWaveMeta((prev) => ({
          ...prev,
          enemies: [],
          portalOpen: false,
        }));
        if (awarded.summary) setExitChestSummary(awarded.summary);
        if (awarded.bodegaChest) setBodegaExitChest(awarded.bodegaChest);
        return;
      }
    }
    finishExitToLobby();
  }, [clearInputs, clearTransientArenaState, finishExitToLobby, grantRunChestOnce]);

  const spawnRoom = useCallback(
    (roomNum: number, sagaIdArg?: string) => {
      const rs = roomStateRef.current;
      const activeSagaId = sagaIdArg || rs.sagaId;
      const saga = getSagaById(activeSagaId);
      const p = playerRef.current;
      const theme = getTowerBiomeTheme(roomNum, saga.id);
      const towerFloorInfo = isTorre ? getTowerAscentFloorInfo(roomNum) : null;
      const isBossRoom = isTorre
        ? Boolean(towerFloorInfo?.isTowerBoss || towerFloorInfo?.isBlockGuardian)
        : isTowerBossWave(roomNum);
      const isRespiteRoom = isTorre ? false : isTowerRespiteWave(roomNum);

      rs.sagaId = saga.id;
      rs.room = roomNum;
      rs.portalOpen = false;
      rs.roomHandledClear = false;
      rs.roomTookDamage = false;
      rs.hitStopTimer = 0;
      rs.finisherTimer = 0;
      rs.finisherTriggered = false;
      rs.finisherIsBoss = false;
      rs.transformTimer = 0;
      rs.transformWaveTimer = 0;
      rs.transformSwapped = false;
      rs.autoTransformDelay = 0;
      rs.towerModifier = towerFloorInfo ? towerFloorInfo.modifier : null;
      rs.towerTimeLimit = towerFloorInfo?.modifier.timeLimitSec || 0;
      rs.towerTimeLeft = rs.towerTimeLimit;
      rs.towerTimedExpired = false;
      rs.towerClearedOnTime = false;
      rs.towerModNotice = towerFloorInfo
        ? {
            floorTag: `Torre ${towerFloorInfo.towerRoman} · Bloque ${towerFloorInfo.blockInTower} · Piso ${roomNum}`,
            label: towerFloorInfo.modifier.label,
            shortRule: towerFloorInfo.modifier.shortRule,
            color: towerFloorInfo.modifier.color,
          }
        : null;
      rs.towerModNoticeTimer = towerFloorInfo ? 1.65 : 0;
      rs.obstacleNotice = null;
      rs.obstacleNoticeTimer = 0;
      rs.seenHazardKinds.clear();
      rs.slowMoTimer = 0;
      rs.clash.active = false;
      rs.clash.elapsed = 0;
      setClashOverlay(null);
      rs.playerTerrainStatus = {
        wet: false,
        sinking: false,
        sinkingPct: 0,
        burning: false,
        slidingIce: false,
      };
      setFinisherOverlay({ active: false, isBoss: false, label: '' });
      rs.projectiles = [];
      rs.berries = [];
      rs.meteorStrikes = [];
      rs.meteorCooldown = 1.6;
      rs.particles = [];
      rs.floats = [];
      rs.enemies = [];
      rs.terrainContacts = [];
      rs.shockPads = [];
      rs.stairClimbProgress = 0;
      rs.ultCoverFloatCooldown = 0;
      rs.obstacleRicochetCounts = {};
      rs.encounterIdentity = isRespiteRoom
        ? null
        : getWaveEncounterIdentity(roomNum, isBossRoom, isTorre);
      rs.obstacles = buildWaveObstacles(
        roomNum,
        isBossRoom,
        isRespiteRoom,
        ARENA_W,
        ARENA_H,
        theme.hazardBias || 'balanced',
        isTorre,
        saga.order
      );
      rs.allObstacles = [...rs.obstacles];

      p.x = ARENA_W / 2;
      p.y = ARENA_H - 82;
      p.vx = 0;
      p.vy = 0;
      p.dashTimer = 0;
      p.dashCooldown = 0;
      p.justDodgeCooldown = 0;
      p.justDodgeFlashTimer = 0;
      p.justDodgeEmpowerTimer = 0;
      p.justDodgeReadyAlertTimer = 0;
      p.justDodgeActiveTimer = 0;
      p.ultimateBlastTimer = 0;
      p.overheadOrbTimer = 0;
      p.isGenkidamaCast = false;
      p.attackTier = 0;
      p.manualAttackCooldown = 0;
      p.manualHitStreak = 0;
      p.manualHitStreakTimer = 0;
      p.isChargingKi = false;
      p.specialCharge = 0;
      p.specialChargeVfxCooldown = 0;
      p.terrainComboKind = null;
      p.terrainComboTimer = 0;
      p.attackTimer = 0.22;
      p.invulnTimer = 0.75;
      p.lavaBurnTimer = 0;
      p.quicksandTimer = 0;
      p.terrainVfxCooldown = 0;
      p.shockZapCooldown = 0;
      p.playerSinkY = 0;
      p.stationaryTimer = 0;
      rs.shakeTimer = 0;
      p.roomOpeningTimer = p.roomOpeningBoost > 0 ? 3.5 : 0;
      p.auraPulseTimer = 1.6;
      p.emergencyBarrierReady = p.emergencyBarrierEnabled;
      if (p.shieldPerRoomCap > 0) {
        p.shieldCharges = Math.min(
          RUN_CAPS.maxShieldPerRoomCap + 1,
          Math.max(p.shieldCharges, p.shieldPerRoomCap)
        );
      }

      const charNow = activeStageRef.current.char;
      const maxStageIdx = Math.max(0, charNow.stages.length - 1);
      const minStageForRoom = getSteppedPhaseCapForWave(roomNum, maxStageIdx);
      if (!isRespiteRoom) {
        if (rs.stageIndex < minStageForRoom && rs.stageIndex < maxStageIdx) {
          rs.evolutionKi = 100;
          rs.evolutionReady = true;
          rs.autoTransformDelay = 0.3;
        } else if (
          rs.evolutionKi >= 100 &&
          (rs.stageIndex < minStageForRoom || (isTorre && roomNum >= 90 && rs.stageIndex >= maxStageIdx))
        ) {
          rs.evolutionReady = true;
          rs.autoTransformDelay = 0.3;
        } else {
          rs.evolutionReady = false;
        }
      }

      const pet = equippedPetRef.current;
      petStateRef.current.x = p.x - (pet?.orbitRadius || 34);
      petStateRef.current.y = p.y;
      petStateRef.current.cooldownTimer = pet
        ? Math.min(0.9, pet.cooldownSec * p.petCooldownMult * 0.5)
        : 1;
      petStateRef.current.castFlashTimer = 0;
      petStateRef.current.shockwaveTimer = 0;

      if (isRespiteRoom) {
        rs.activeRoomPath = null;
        rs.bannerText = `Santuario · Sala ${roomNum}/${TOTAL_WAVES_PER_SAGA}`;
        rs.bannerTimer = 1.45;
        lastRenderedEnemyIdsRef.current = '';
        lastRenderedPortalOpenRef.current = false;
        resetPooledDomLayers();
        waveKeyCounterRef.current += 1;
        setActiveWaveMeta({
          waveKey: waveKeyCounterRef.current,
          enemies: [],
          obstacles: [...rs.obstacles],
          portalOpen: false,
          room: roomNum,
          sagaId: saga.id,
        });
        setScreen('RESPITE');
        playRoomTowerSound('respite', {
          charId: activeStageRef.current.char.id,
          anime: activeStageRef.current.char.anime,
        });
        return;
      }

      const tierCandidates = CHARACTERS.filter(
        (c) =>
          c.id !== activeStageRef.current.char.id &&
          saga.enemyAnimePool.includes(c.anime)
      );
      const fallbackCandidates = CHARACTERS.filter(
        (c) => c.id !== activeStageRef.current.char.id
      );
      const pool = tierCandidates.length > 0 ? tierCandidates : fallbackCandidates;
      const pactDef = RISK_PACT_MAP[rs.riskPact] || RISK_PACT_MAP.normal;
      const pathDef = rs.activeRoomPath;
      const encounterId = rs.encounterIdentity;
      const rawWaveStats = computeWaveEnemyStats(roomNum, isBossRoom, saga.order, isTorre);
      const towerHpMult = towerFloorInfo
        ? towerFloorInfo.isBlockGuardian
          ? 0.84 * towerFloorInfo.modifier.enemyHpMult
          : towerFloorInfo.modifier.enemyHpMult
        : 1;
      const towerExtra = towerFloorInfo ? towerFloorInfo.modifier.extraEnemies : 0;
      const combinedHpMult =
        pactDef.enemyHpMult *
        (pathDef?.enemyHpMult || 1) *
        towerHpMult *
        (encounterId?.enemyHpMult || 1);
      const combinedAtkMult = pactDef.enemyAtkMult * (pathDef?.enemyAtkMult || 1);
      const waveStats = {
        ...rawWaveStats,
        hp: Math.round(rawWaveStats.hp * combinedHpMult),
        atk: Math.round(rawWaveStats.atk * combinedAtkMult),
        enemyCount: isBossRoom
          ? Math.min(MAX_ROOM_ENEMIES, Math.max(1, rawWaveStats.enemyCount))
          : Math.min(
              MAX_ROOM_ENEMIES,
              Math.max(
                2,
                rawWaveStats.enemyCount +
                  (pathDef?.extraEnemies || 0) +
                  towerExtra +
                  (encounterId?.enemyCountDelta || 0)
              )
            ),
      };

      const petPool = MINI_PETS_CATALOG.filter((mp) => mp.id !== pet?.id);
      const wave2PetPool = petPool.filter((mp) => PET_WAVE_2_IDS.has(mp.id));
      const spawnHostilePet = (
        petIdx: number,
        sx: number,
        sy: number,
        hpBase: number,
        atkBase: number,
        forcedRole?: 'harasser' | 'support' | 'flanker'
      ) => {
        const useWave2Pool =
          wave2PetPool.length > 0 &&
          (isTorre ? (roomNum + petIdx) % 3 !== 0 : (roomNum + petIdx) % 2 === 1);
        const activePool = useWave2Pool ? wave2PetPool : petPool;
        const chosenPet =
          activePool[(roomNum * 7 + petIdx * 11 + saga.order * 3) % activePool.length] ||
          MINI_PETS_CATALOG[0];
        const role = forcedRole || toEnemyPetRole(chosenPet);
        const petHp = Math.max(24, Math.round(hpBase * (isTorre ? 0.56 : 0.46)));
        const petAtk = Math.max(6, Math.round(atkBase * (isTorre ? 0.82 : 0.74)));
        const roleLabel =
          role === 'support' ? 'Apoyo' : role === 'flanker' ? 'Control' : 'Hostigador';
        const sigColor = chosenPet.accentColor || '#A855F7';
        const entryAng = Math.atan2(p.y - sy, p.x - sx);
        let px = sx;
        let py = sy;
        for (const obs of rs.obstacles) {
          if (!isSolidObstacle(obs)) continue;
          const res = circleRectResolve(px, py, 16, obs, rs.animTime);
          px = res.x;
          py = res.y;
        }
        rs.enemies.push({
          id: nextEnemyIdRef.current++,
          charId: chosenPet.id,
          name: chosenPet.name,
          stageName: roleLabel,
          stageIndex: 0,
          effectiveLevel: Math.max(1, roomNum),
          anime: chosenPet.franchise,
          levelDisplay: `🐾 ${roleLabel}`,
          auraColor: sigColor,
          profile: getChibiVisualProfile(
            activeStageRef.current.char.id,
            'Base',
            1,
            sigColor
          ),
          signature: {
            moveName: chosenPet.abilityLabel,
            telegraph: role === 'flanker' ? 'dash_strike' : role === 'support' ? 'aoe_blast' : 'beam_line',
            style:
              chosenPet.elementEffect === 'shock'
                ? 'lightning_spear'
                : chosenPet.elementEffect === 'burn'
                ? 'flame_arc'
                : 'meteor_orb',
            primaryColor: sigColor,
            secondaryColor: chosenPet.secondaryColor || '#F8FAFC',
          },
          x: px,
          y: py,
          vx: Math.cos(entryAng) * 38,
          vy: Math.sin(entryAng) * 38,
          radius: 14,
          hp: petHp,
          maxHp: petHp,
          atk: petAtk,
          behavior: role === 'flanker' ? 'dasher' : 'shooter',
          actionTimer: 0.95 + petIdx * 0.32,
          telegraphKind: 'none',
          telegraphTimer: 0,
          telegraphMax: 0.5,
          targetX: px,
          targetY: py,
          aoePoints: [],
          bossPhase2Triggered: false,
          walkPhase: petIdx * 1.4,
          attackAnimTimer: 0,
          hitFlashTimer: 0.12,
          facingAngle: entryAng,
          burnTimer: 0,
          burnDps: 0,
          chillTimer: 0,
          poisonStacks: 0,
          poisonTimer: 0,
          poisonDps: 0,
          sweepAngle: 0,
          sweepEndAngle: 0,
          sweepActiveTimer: 0,
          sweepMaxTimer: 0.8,
          sweepHitCooldown: 0,
          punishTimer: 0,
          patternCursor: 0,
          isElite: false,
          isEnemyPet: true,
          enemyPetDef: chosenPet,
          enemyPetRole: role,
          aiFlankSign: petIdx % 2 === 0 ? 1 : -1,
          staggerTimer: 0,
          shooterShots: role === 'harasser' ? 2 : 1,
        });
      };

      if (isBossRoom) {
        const bossSlotIdx = Math.max(
          0,
          Math.min(saga.bossRoster.length - 1, Math.round(roomNum / 10) - 1)
        );
        const rosterId = saga.bossRoster[bossSlotIdx];
        const bossChar =
          CHARACTERS.find((c) => c.id === rosterId) ||
          pool[bossSlotIdx % pool.length] ||
          CHARACTERS[0];
        const stageIdx = Math.min(
          bossChar.stages.length - 1,
          Math.floor(roomNum / 18)
        );
        const stageObj = bossChar.stages[stageIdx] || bossChar.stages[0];
        const signature = getEnemySignatureAttack(
          bossChar.id,
          bossChar.anime,
          bossChar.auraColor,
          true
        );
        const profile = getChibiVisualProfile(
          bossChar.id,
          stageObj.phase,
          stageObj.levelReq,
          bossChar.auraColor
        );

        rs.enemies.push({
          id: nextEnemyIdRef.current++,
          charId: bossChar.id,
          name: bossChar.name,
          stageName: stageObj.phase,
          stageIndex: stageIdx,
          effectiveLevel: stageObj.levelReq,
          anime: bossChar.anime,
          levelDisplay: `Lv ??`,
          auraColor: bossChar.auraColor,
          profile,
          signature,
          x: ARENA_W / 2,
          y: 132,
          vx: 0,
          vy: 0,
          radius: 29,
          hp: waveStats.hp,
          maxHp: waveStats.hp,
          atk: waveStats.atk,
          behavior: 'boss',
          actionTimer: 1.05,
          telegraphKind: 'none',
          telegraphTimer: 0,
          telegraphMax: 0.88,
          targetX: ARENA_W / 2,
          targetY: ARENA_H / 2,
          aoePoints: [],
          bossPhase2Triggered: false,
          bossPhaseLevel: 0,
          walkPhase: 0,
          attackAnimTimer: 0,
          hitFlashTimer: 0,
          facingAngle: Math.PI / 2,
          burnTimer: 0,
          burnDps: 0,
          chillTimer: 0,
          poisonStacks: 0,
          poisonTimer: 0,
          poisonDps: 0,
          sweepAngle: Math.PI / 2,
          sweepEndAngle: Math.PI / 2,
          sweepActiveTimer: 0,
          sweepMaxTimer: 0.9,
          sweepHitCooldown: 0,
          punishTimer: 0,
          patternCursor: 0,
          aiFlankSign: 1,
        });

        // Boss / Guardian companion enemy pets (always within MAX_ROOM_ENEMIES = 5 cap)
        const bossPetCount = isTorre
          ? roomNum >= 20
            ? 2
            : 1
          : roomNum >= 10
          ? 1
          : 0;
        const bossPetSlots = [
          { x: ARENA_W / 2 - 94, y: 158 },
          { x: ARENA_W / 2 + 94, y: 158 },
        ];
        const basePetRefHp = Math.round(waveStats.hp * 0.42);
        for (let bp = 0; bp < bossPetCount && rs.enemies.length < MAX_ROOM_ENEMIES; bp += 1) {
          const slot = bossPetSlots[bp % bossPetSlots.length];
          spawnHostilePet(
            bp,
            slot.x,
            slot.y,
            basePetRefHp,
            waveStats.atk,
            bp === 0 ? 'support' : 'flanker'
          );
        }

        rs.bannerText = isTorre
          ? towerFloorInfo?.isTowerBoss
            ? `👑 JEFE TORRE ${towerFloorInfo.towerRoman} (Piso ${roomNum}) · ${bossChar.name}`
            : `🛡️ GUARDIÁN BLOQUE ${towerFloorInfo?.blockNumber} (Piso ${roomNum}) · ${bossChar.name}`
          : roomNum % 25 === 0
          ? `👑 JEFE HITO ${roomNum}/100 · ${bossChar.name} · Drop Épico/Legendario/Mítico`
          : roomNum >= 20
          ? `👑 JEFE ${roomNum}/100 · ${bossChar.name} · ¡Esquiva y castiga!`
          : `👑 JEFE ${roomNum}/100 · ${bossChar.name}`;
        rs.bannerTimer = 1.9;
        playRoomTowerSound('boss_warn', {
          charId: bossChar.id,
          anime: bossChar.anime,
        });
      } else {
        const totalCount = Math.min(
          MAX_ROOM_ENEMIES,
          Math.max(isTorre ? 3 : 2, waveStats.enemyCount)
        );
        const petCount = isTorre
          ? roomNum >= 10 && totalCount >= 4
            ? 2
            : totalCount >= 3
            ? 1
            : 0
          : roomNum >= 12 && totalCount >= 4
          ? 2
          : roomNum >= 2 && totalCount >= 3
          ? 1
          : 0;
        const humanCount = Math.max(1, totalCount - petCount);
        const formations = [
          {
            id: 'vanguard',
            label: '',
            slots: [
              { x: 86, y: 126 },
              { x: ARENA_W - 86, y: 126 },
              { x: ARENA_W / 2, y: 112 },
              { x: 74, y: 214 },
              { x: ARENA_W - 74, y: 214 },
            ],
          },
          {
            id: 'flank_pincer',
            label: 'Pinza Lateral',
            slots: [
              { x: 58, y: 152 },
              { x: ARENA_W - 58, y: 152 },
              { x: 58, y: 238 },
              { x: ARENA_W - 58, y: 238 },
              { x: ARENA_W / 2, y: 118 },
            ],
          },
          {
            id: 'crescent_arc',
            label: 'Arco de Emboscada',
            slots: [
              { x: ARENA_W / 2, y: 112 },
              { x: ARENA_W / 2 - 78, y: 138 },
              { x: ARENA_W / 2 + 78, y: 138 },
              { x: 64, y: 204 },
              { x: ARENA_W - 64, y: 204 },
            ],
          },
          {
            id: 'wedge',
            label: 'Cuña de Asalto',
            slots: [
              { x: ARENA_W / 2, y: 236 },
              { x: ARENA_W / 2 - 64, y: 184 },
              { x: ARENA_W / 2 + 64, y: 184 },
              { x: 64, y: 124 },
              { x: ARENA_W - 64, y: 124 },
            ],
          },
          {
            id: 'corner_surround',
            label: 'Cerco por Flancos',
            slots: [
              { x: 64, y: 118 },
              { x: ARENA_W - 64, y: 118 },
              { x: 60, y: 282 },
              { x: ARENA_W - 60, y: 282 },
              { x: ARENA_W / 2, y: 148 },
            ],
          },
        ];
        const formation =
          roomNum === 1
            ? formations[0]
            : formations[(roomNum + saga.order) % formations.length];
        const spawnSlots = formation.slots;
        const behaviors: EnemyBehavior[] = ['chaser', 'shooter', 'dasher'];

        const hexRgbDist = (aHex: string, bHex: string) => {
          const pa = parseInt((aHex || '#000000').replace('#', ''), 16) || 0;
          const pb = parseInt((bHex || '#000000').replace('#', ''), 16) || 0;
          const dr = ((pa >> 16) & 0xff) - ((pb >> 16) & 0xff);
          const dg = ((pa >> 8) & 0xff) - ((pb >> 8) & 0xff);
          const db = (pa & 0xff) - (pb & 0xff);
          return Math.sqrt(dr * dr + dg * dg + db * db);
        };

        const pickedIds = new Set<string>();
        const pickedProfiles: ChibiVisualProfile[] = [
          activeStageRef.current
            ? getChibiVisualProfile(
                activeStageRef.current.char.id,
                activeStageRef.current.stageName,
                activeStageRef.current.effectiveLevel,
                activeStageRef.current.char.auraColor
              )
            : getChibiVisualProfile('goku'),
        ];

        for (let i = 0; i < humanCount; i += 1) {
          const unused = pool.filter((c) => !pickedIds.has(c.id));
          const candidates = unused.length > 0 ? unused : pool;
          const startIdx = (roomNum * 5 + i * 3 + saga.order * 2) % candidates.length;
          let picked = candidates[startIdx] || CHARACTERS[0];
          let bestScore = -1;

          const stageBonus = i === 0 && roomNum >= 6 && roomNum % 2 === 0 ? 1 : 0;
          const scanCount = candidates.length;
          for (let k = 0; k < scanCount; k += 1) {
            const cand = candidates[(startIdx + k) % candidates.length];
            const candStageIdx = Math.min(
              cand.stages.length - 1,
              Math.floor(roomNum / 18) + stageBonus
            );
            const candStage = cand.stages[candStageIdx] || cand.stages[0];
            const prof = getChibiVisualProfile(
              cand.id,
              candStage.phase,
              candStage.levelReq,
              cand.auraColor
            );
            let minDist = 9999;
            for (const prev of pickedProfiles) {
              const colDist =
                hexRgbDist(prof.primaryColor, prev.primaryColor) * 1.05 +
                hexRgbDist(prof.hairColor, prev.hairColor) * 0.95 +
                hexRgbDist(prof.secondaryColor, prev.secondaryColor) * 0.55;
              const shapeBonus =
                (prof.hairStyle !== prev.hairStyle ? 110 : 0) +
                (prof.headgear !== prev.headgear ? 80 : 0) +
                (prof.outfitStyle !== prev.outfitStyle ? 75 : 0) +
                (prof.backGear !== prev.backGear ? 55 : 0) +
                (prof.handItem !== prev.handItem ? 45 : 0);
              minDist = Math.min(minDist, colDist + shapeBonus);
            }
            if (minDist > bestScore) {
              bestScore = minDist;
              picked = cand;
            }
          }
          pickedIds.add(picked.id);

          const stageIdx = Math.min(
            picked.stages.length - 1,
            Math.floor(roomNum / 18) + stageBonus
          );
          const stageObj = picked.stages[stageIdx] || picked.stages[0];
          const rawPos = spawnSlots[i % spawnSlots.length];
          let sx = rawPos.x;
          let sy = rawPos.y;
          const distFromPlayer = Math.hypot(sx - p.x, sy - p.y);
          if (distFromPlayer < 135) {
            sy = Math.max(WALL_TOP + 52, Math.min(sy, p.y - 138));
          }
          for (const obs of rs.obstacles) {
            if (!isSolidObstacle(obs)) continue;
            const res = circleRectResolve(sx, sy, 18, obs, rs.animTime);
            sx = res.x;
            sy = res.y;
          }

          const behavior =
            roomNum === 1 && i === 0
              ? 'chaser'
              : behaviors[(roomNum + i) % behaviors.length];

          const signature = getEnemySignatureAttack(
            picked.id,
            picked.anime,
            picked.auraColor,
            false
          );
          const profile = getChibiVisualProfile(
            picked.id,
            stageObj.phase,
            stageObj.levelReq,
            picked.auraColor
          );
          pickedProfiles.push(profile);

          const isEliteEnemy =
            roomNum >= 7 &&
            (i === 0 || (roomNum >= 40 && humanCount >= 3 && i === 2));
          const enemyHpFinal = isEliteEnemy
            ? Math.round(waveStats.hp * 1.38)
            : waveStats.hp;
          const enemyAtkFinal = isEliteEnemy
            ? Math.round(waveStats.atk * 1.15)
            : waveStats.atk;
          const entryAngle = Math.atan2(p.y - sy, p.x - sx);
          rs.enemies.push({
            id: nextEnemyIdRef.current++,
            charId: picked.id,
            name: picked.name,
            stageName: stageObj.phase,
            stageIndex: stageIdx,
            effectiveLevel: stageObj.levelReq,
            anime: picked.anime,
            levelDisplay: `${isEliteEnemy ? '★ ' : ''}Lv ${10 + roomNum + (saga.order - 1) * 15}`,
            auraColor: picked.auraColor,
            profile,
            signature,
            x: sx,
            y: sy,
            vx: Math.cos(entryAngle) * 32,
            vy: Math.sin(entryAngle) * 32,
            radius: isEliteEnemy ? 18 : 16,
            hp: enemyHpFinal,
            maxHp: enemyHpFinal,
            atk: enemyAtkFinal,
            behavior,
            actionTimer: 0.78 + i * 0.22,
            telegraphKind: 'none',
            telegraphTimer: 0,
            telegraphMax: 0.65,
            targetX: sx,
            targetY: sy,
            aoePoints: [],
            bossPhase2Triggered: false,
            walkPhase: i * 1.1,
            attackAnimTimer: 0,
            hitFlashTimer: 0.14,
            facingAngle: entryAngle,
            burnTimer: 0,
            burnDps: 0,
            chillTimer: 0,
            poisonStacks: 0,
            poisonTimer: 0,
            poisonDps: 0,
            sweepAngle: 0,
            sweepEndAngle: 0,
            sweepActiveTimer: 0,
            sweepMaxTimer: 0.9,
            sweepHitCooldown: 0,
            punishTimer: 0,
            patternCursor: 0,
            isElite: isEliteEnemy,
            aiFlankSign: i % 2 === 0 ? 1 : -1,
            staggerTimer: 0,
            shooterShots: 1,
          });
          for (let sp = 0; sp < 5; sp += 1) {
            const ang = (Math.PI * 2 * sp) / 5 + i * 0.4;
            rs.particles.push({
              x: sx,
              y: sy,
              vx: Math.cos(ang) * 72,
              vy: Math.sin(ang) * 72,
              radius: 3.4,
              life: 0.28,
              maxLife: 0.28,
              color: picked.auraColor || '#38BDF8',
            });
          }
        }

        // Spawn 3D Enemy Pets up to the 5-enemy cap
        for (let pi = 0; pi < petCount && rs.enemies.length < MAX_ROOM_ENEMIES; pi += 1) {
          const slot = spawnSlots[(humanCount + pi) % spawnSlots.length];
          spawnHostilePet(
            pi,
            slot.x,
            slot.y,
            waveStats.hp,
            waveStats.atk
          );
        }

        rs.bannerText = isTorre
          ? `${towerFloorInfo?.modifier.label || '⚔️ Ascenso'} · Piso ${roomNum}/100`
          : pathDef
          ? `${pathDef.icon} ${pathDef.title} · Sala ${roomNum}/100`
          : rs.workoutBoostActive && roomNum === rs.startWave
          ? `🔥 ¡Impulso de Entreno Activo! · Sala ${roomNum}/100`
          : formation.label
          ? `Sala ${roomNum}/100 · ${formation.label} · ${theme.name}`
          : `Sala ${roomNum}/100 · ${theme.name}`;
        rs.bannerTimer =
          isTorre || pathDef || formation.label || (rs.workoutBoostActive && roomNum === rs.startWave)
            ? 1.75
            : 1.15;
      }

      // Pre-combat relaxation passes so enemies & hostile pets never overlap solid obstacles or crowd player
      for (let pass = 0; pass < 3; pass += 1) {
        for (let i = 0; i < rs.enemies.length; i += 1) {
          const ei = rs.enemies[i];
          for (let j = i + 1; j < rs.enemies.length; j += 1) {
            const ej = rs.enemies[j];
            const dx = ej.x - ei.x;
            const dy = ej.y - ei.y;
            const d = Math.hypot(dx, dy);
            const minSep = ei.radius + ej.radius + 10;
            if (d < minSep) {
              const overlap = minSep - d;
              const wi = ei.behavior === 'boss' ? 0.1 : ej.behavior === 'boss' ? 0.9 : 0.5;
              const wj = 1 - wi;
              const nx = d > 0.01 ? dx / d : Math.cos(i + j + 0.7);
              const ny = d > 0.01 ? dy / d : Math.sin(i + j + 0.7);
              ei.x -= nx * overlap * wi;
              ei.y -= ny * overlap * wi;
              ej.x += nx * overlap * wj;
              ej.y += ny * overlap * wj;
            }
          }
          const pdx = ei.x - p.x;
          const pdy = ei.y - p.y;
          const pDist = Math.hypot(pdx, pdy);
          if (pDist < 142) {
            const pnx = pDist > 0.01 ? pdx / pDist : 0;
            const pny = pDist > 0.01 ? pdy / pDist : -1;
            ei.x += pnx * (142 - pDist);
            ei.y += pny * (142 - pDist);
          }
          ei.x = Math.max(WALL_PAD + ei.radius, Math.min(ARENA_W - WALL_PAD - ei.radius, ei.x));
          ei.y = Math.max(WALL_TOP + ei.radius, Math.min(ARENA_H - WALL_PAD - ei.radius, ei.y));
          for (const obs of rs.obstacles) {
            if (!isSolidObstacle(obs)) continue;
            const res = circleRectResolve(ei.x, ei.y, ei.radius + 2, obs, rs.animTime);
            ei.x = res.x;
            ei.y = res.y;
          }
        }
      }

      resetPooledDomLayers();
      waveKeyCounterRef.current += 1;
      lastRenderedEnemyIdsRef.current = rs.enemies.map((e) => e.id).join(',');
      lastRenderedPortalOpenRef.current = false;
      setActiveWaveMeta({
        waveKey: waveKeyCounterRef.current,
        enemies: toEnemySnapshots(rs.enemies),
        obstacles: [...rs.obstacles],
        portalOpen: false,
        room: roomNum,
        sagaId: saga.id,
      });

      rs.enemiesTotal = rs.enemies.length;
      const activeSynsNow = getActiveBoostSynergies(p.upgradeCounts).map((s) => s.id);
      const curCharObj = activeStageRef.current.char;
      const curStObj = curCharObj.stages[rs.stageIndex] || curCharObj.stages[0];
      const nextStObj = curCharObj.stages[rs.stageIndex + 1] || null;
      const activeLoadoutNow = rs.runLoadout;
      const activeMovesetNow = warriorMovesetRef.current;
      const hasDiscountNow = rs.activeTempBuffs.some(
        (b) => b.kind === 'ki_charge_discount' && b.remainingSec > 0 && b.remainingRooms > 0
      );
      setHudState((prev) => ({
        ...prev,
        sagaId: saga.id,
        room: roomNum,
        hp: p.hp,
        maxHp: p.maxHp,
        shield: p.shieldCharges,
        portalOpen: false,
        enemiesLeft: rs.enemies.length,
        enemiesTotal: rs.enemiesTotal,
        activeSynergyIds: activeSynsNow,
        bossName: isBossRoom ? rs.enemies[0]?.name || '' : '',
        bossStage: isBossRoom ? rs.enemies[0]?.stageName || '' : '',
        bossMove: isBossRoom ? rs.enemies[0]?.signature.moveName || '' : '',
        bossHp: isBossRoom ? rs.enemies[0]?.hp || 0 : 0,
        bossMaxHp: isBossRoom ? rs.enemies[0]?.maxHp || 0 : 0,
        bossPhase2: false,
        bannerText: rs.bannerText,
        stageIndex: rs.stageIndex,
        stageName: curStObj?.phase || prev.stageName,
        nextStageName: nextStObj?.phase || '',
        evolutionKi: Math.round(rs.evolutionKi),
        evolutionReady: rs.evolutionReady,
        isTransforming: rs.transformTimer > 0,
        transformLabel: rs.transformLabel,
        evolutionMastery: rs.evolutionMastery,
        towerTimeLeft: Math.ceil(rs.towerTimeLeft),
        towerTimeLimit: rs.towerTimeLimit,
        towerTimedExpired: rs.towerTimedExpired,
        dashReadyPct: 100,
        dashCdLeft: 0,
        justDodgeReady: true,
        justDodgeReadyPct: 100,
        justDodgeCdLeft: 0,
        justDodgeEmpowered: false,
        justDodgeReadyAlert: false,
        ultimateCharge: Math.round(p.ultimateCharge),
        ultimateName: activeLoadoutNow?.ultimate.name || activeMovesetNow.ultimate.name,
        ultimateEffect: activeLoadoutNow?.ultimate.effect || activeMovesetNow.ultimate.effect,
        basicName: activeLoadoutNow?.physical.name || activeMovesetNow.physical.name,
        isChargingKi: false,
        specialCharge: Math.round(p.specialCharge),
        specialName: activeLoadoutNow?.special.name || activeMovesetNow.special.name,
        isJustDodging: false,
        petBoostLabel: equippedPetRef.current
          ? `🐾 ${equippedPetRef.current.name}`
          : '',
        petReady: petStateRef.current.cooldownTimer <= 0,
        petCdLeft: Number(Math.max(0, petStateRef.current.cooldownTimer).toFixed(1)),
        terrainComboKind: null,
        towerModNotice: rs.towerModNotice,
        obstacleNotice: null,
        playerTerrainStatus: rs.playerTerrainStatus,
        activeTempBuffs: rs.activeTempBuffs.map((b) => ({
          id: b.id,
          icon: b.icon,
          title: b.title,
          remainingSec: Math.ceil(b.remainingSec),
          remainingRooms: b.remainingRooms,
          accent: b.accent,
        })),
        expiredBuffTitle: rs.expiredBuffNotice?.title || null,
        encounterTag: rs.encounterIdentity?.label || '',
        encounterIcon: rs.encounterIdentity?.icon || '',
        encounterAccent: rs.encounterIdentity?.accent || '#38BDF8',
        specialThreshold: hasDiscountNow ? 22 : 35,
      }));
    },
    [isTorre, resetPooledDomLayers]
  );

  // IMPORTANT CHECKPOINT RULE:
  // Starting ANY new run (whether Wave 1 or from a saved post-boss checkpoint 26/51/76)
  // ALWAYS resets temporary run boosts to character/phase base values.
  // When entering from a checkpoint (26/51/76), the player picks 1 of 3 boosts right before entering!
  const startNewTowerRun = useCallback(
    (sagaIdArg = selectedSagaId, startWaveArg = 1) => {
      const saga = getSagaById(sagaIdArg);
      const startWave = Math.max(1, Math.min(TOTAL_WAVES_PER_SAGA, Math.floor(startWaveArg)));
      const cpList = isTorre ? TOWER_CHECKPOINTS : SAGA_CHECKPOINTS;
      const isCheckpointStart = (cpList as readonly number[]).includes(startWave);

      unlockPvpAudio();
      clearInputs();
      enterImmersiveFullscreen(
        fullscreenRootRef.current ||
          (typeof document !== 'undefined' ? document.documentElement : null)
      );

      const u = userRef.current;
      const st = profileStage;
      const maxStageIdx = Math.max(0, st.char.stages.length - 1);
      const towerCarry = isTorre
        ? computeTowerCrossSagaCarryover(
            getNormalizedTowerProgress(u),
            getNormalizedSagaProgress(u),
            saga.id
          )
        : null;
      const sagaCarry = isTorre
        ? {
            carryoverKiPct: towerCarry?.carryoverKiPct || 0,
            carryoverDmgBonusPct: towerCarry?.carryoverDmgBonusPct || 0,
          }
        : computeCrossSagaCarryover(getNormalizedSagaProgress(u), saga.id);

      const checkpointStageIdx =
        startWave <= 1 ? 0 : getSteppedPhaseCapForWave(startWave, maxStageIdx);
      const initialStageIdx = Math.min(maxStageIdx, checkpointStageIdx);
      const initialMastery = isTorre
        ? (towerCarry?.inheritedMastery || 0) + Math.floor((startWave - 1) / 10)
        : 0;
      const initialStageObj = st.char.stages[initialStageIdx] || st.char.stages[0];
      const nextStageAfterInit = st.char.stages[initialStageIdx + 1] || null;

      const combatScaling = computePlayerCombatScaling(u);
      const pact = RISK_PACT_MAP[selectedRiskPact] || RISK_PACT_MAP.normal;
      const accSummary = computeAccessoryLoadoutSummary(u.equippedAccessories, u);
      const accStats = accSummary.totalStats;

      const startMaxHp = Math.max(
        110,
        Math.round(
          (combatScaling.maxHp * 0.72 +
            initialStageIdx * 18 +
            initialMastery * 10 +
            accStats.hp) *
            pact.startMaxHpMult
        )
      );
      const baseSalasDmg =
        (16 +
          Math.max(0, combatScaling.atkWithoutFury - 24) * 0.36 +
          initialStageIdx * 4 +
          initialMastery * 2.5 +
          accStats.atk +
          accStats.kiBonus * 0.16) *
        (1 + sagaCarry.carryoverDmgBonusPct / 100);
      const startDmg = Math.round(
        baseSalasDmg *
          (combatScaling.furyActive ? 1 + combatScaling.furyAtkBonusPct / 100 : 1)
      );

      const nextPlayer = createInitialPlayerRunState(startMaxHp, startDmg);
      if (initialMastery > 0) {
        nextPlayer.damageMult = Math.min(
          RUN_CAPS.maxDamageMult,
          Number((nextPlayer.damageMult + initialMastery * 0.05).toFixed(3))
        );
        nextPlayer.critChance = Math.min(
          0.65,
          Number((nextPlayer.critChance + initialMastery * 0.015).toFixed(3))
        );
      }
      if (accStats.def > 0) {
        nextPlayer.damageReduction = Math.min(
          0.26,
          Number((nextPlayer.damageReduction + accStats.def / 100).toFixed(3))
        );
      }
      if (accStats.moveSpeedPct > 0) {
        nextPlayer.moveSpeed = Math.round(
          nextPlayer.moveSpeed * (1 + accStats.moveSpeedPct / 100)
        );
      }
      if (accStats.atkSpeedPct > 0) {
        nextPlayer.attackRate = Number(
          (nextPlayer.attackRate * (1 + accStats.atkSpeedPct / 100)).toFixed(3)
        );
      }
      if (accStats.critPct > 0) {
        nextPlayer.critChance = Math.min(
          0.65,
          Number((nextPlayer.critChance + accStats.critPct / 100).toFixed(3))
        );
      }
      if (accStats.cooldownPct > 0) {
        nextPlayer.dashCooldownMult = Math.max(
          0.55,
          Number(
            (
              nextPlayer.dashCooldownMult *
              (1 - Math.min(35, accStats.cooldownPct) / 100)
            ).toFixed(3)
          )
        );
      }
      if (accStats.roomWaveDmgPct > 0) {
        nextPlayer.damageMult = Number(
          (nextPlayer.damageMult + accStats.roomWaveDmgPct / 100).toFixed(3)
        );
      }
      if (accStats.roomHealPct > 0) {
        nextPlayer.portalHealPct = Math.min(
          0.2,
          Number((nextPlayer.portalHealPct + accStats.roomHealPct / 100).toFixed(3))
        );
      }
      if (accStats.roomShield > 0) {
        const clampedRoomShield = Math.min(1, accStats.roomShield);
        nextPlayer.shieldPerRoomCap = Math.min(
          RUN_CAPS.maxShieldPerRoomCap,
          nextPlayer.shieldPerRoomCap + clampedRoomShield
        );
        nextPlayer.shieldCharges += Math.min(2, accStats.roomShield);
      }
      if (pact.startShieldBonus > 0) {
        nextPlayer.shieldCharges += pact.startShieldBonus;
      }

      const consumedBoost = isCheckpointStart
        ? false
        : Boolean(onConsumeSalasWorkoutBoostRef.current?.());
      if (consumedBoost) {
        nextPlayer.maxHp += 25;
        nextPlayer.hp = nextPlayer.maxHp;
        nextPlayer.damageMult = Number((nextPlayer.damageMult + 0.12).toFixed(3));
        nextPlayer.shieldCharges += 1;
        nextPlayer.roomOpeningBoost = Math.min(2, nextPlayer.roomOpeningBoost + 1);
      }
      playerRef.current = nextPlayer;

      const equippedOrb = getAccessoryById(u.equippedAccessories?.orbId);
      const initialOrbCharges = equippedOrb
        ? equippedOrb.rarity === 'mítico'
          ? 4
          : equippedOrb.rarity === 'legendario'
          ? 3
          : 2
        : 0;
      roomStateRef.current.orbCharges = initialOrbCharges;
      roomStateRef.current.orbActiveKind = equippedOrb?.orbActiveKind || null;
      roomStateRef.current.orbActiveValue = equippedOrb?.orbActiveValue || 0;
      roomStateRef.current.orbName = equippedOrb?.name || '';
      roomStateRef.current.orbIcon = equippedOrb?.icon || '💠';

      const pet = equippedPetRef.current;
      petStateRef.current = {
        x: ARENA_W / 2 - (pet?.orbitRadius || 34),
        y: ARENA_H - 82,
        angle: Math.PI,
        cooldownTimer: pet ? Math.min(1.0, pet.cooldownSec * 0.5) : 1.0,
        castFlashTimer: 0,
        shockwaveTimer: 0,
        shockwaveX: ARENA_W / 2,
        shockwaveY: ARENA_H - 82,
      };

      const activeProgressMap = isTorre
        ? getNormalizedTowerProgress(u)
        : getNormalizedSagaProgress(u);
      roomStateRef.current.prevBestBeforeRun = Math.max(
        0,
        activeProgressMap[saga.id]?.bestWave || 0
      );
      roomStateRef.current.stairClimbProgress = 0;
      roomStateRef.current.allObstacles = [];
      roomStateRef.current.terrainContacts = [];
      roomStateRef.current.shockPads = [];
      roomStateRef.current.sagaId = saga.id;
      roomStateRef.current.startWave = startWave;
      roomStateRef.current.room = startWave;
      roomStateRef.current.riskPact = selectedRiskPact;
      roomStateRef.current.activeRoomPath = null;
      roomStateRef.current.workoutBoostActive = consumedBoost;
      roomStateRef.current.hitStopTimer = 0;
      roomStateRef.current.finisherTimer = 0;
      roomStateRef.current.finisherTriggered = false;
      roomStateRef.current.finisherIsBoss = false;
      roomStateRef.current.stageIndex = initialStageIdx;
      roomStateRef.current.evolutionMastery = initialMastery;
      roomStateRef.current.evolutionKi =
        initialStageIdx >= maxStageIdx && !isTorre
          ? 100
          : sagaCarry.carryoverKiPct;
      roomStateRef.current.evolutionReady = false;
      roomStateRef.current.transformTimer = 0;
      roomStateRef.current.transformDuration = 1.45;
      roomStateRef.current.transformTargetStage = initialStageIdx;
      roomStateRef.current.transformSwapped = false;
      roomStateRef.current.transformWaveTimer = 0;
      roomStateRef.current.transformLabel = '';
      roomStateRef.current.autoTransformDelay = 0;
      roomStateRef.current.towerModifier = null;
      roomStateRef.current.towerModNotice = null;
      roomStateRef.current.towerModNoticeTimer = 0;
      roomStateRef.current.towerTimeLeft = 0;
      roomStateRef.current.towerTimeLimit = 0;
      roomStateRef.current.towerTimedExpired = false;
      roomStateRef.current.towerClearedOnTime = false;
      setRunStageIndex(initialStageIdx);
      roomStateRef.current.runSecondaryEarned = 0;
      roomStateRef.current.clearedRooms = 0;
      roomStateRef.current.enemiesDefeated = 0;
      roomStateRef.current.bossesDefeatedThisRun = [];
      roomStateRef.current.meteorStrikes = [];
      roomStateRef.current.meteorCooldown = 2.0;
      roomStateRef.current.roomTookDamage = false;
      const freshMissions = buildQuickRunMissions(startWave);
      roomStateRef.current.missions = freshMissions;
      setRunMissions(freshMissions);
      setPathChoices([]);
      setUpgradeIsTowerBlessing(false);
      setFinisherOverlay({ active: false, isBoss: false, label: '' });
      runChestAwardedRef.current = false;
      setRunChest(null);
      setBodegaRunChest(null);
      setExitChestSummary(null);
      setBodegaExitChest(null);
      setMilestoneChestModal(null);
      setBodegaMilestoneModal(null);
      setVictoryMilestoneChest(null);
      setBodegaVictoryMilestoneChest(null);
      setRunBossDrops([]);
      setSelectedSagaId(saga.id);
      setLastClearSummary(null);
      setPauseSubView('menu');
      setLobbyDrawer('none');
      setCodexOpen(false);

      roomStateRef.current.activeTempBuffs = [];
      roomStateRef.current.expiredBuffNotice = null;
      roomStateRef.current.berries = [];
      const presets = getStarterAttackLoadoutPresets(
        st.char.id,
        st.effectiveLevel,
        initialStageObj.phase
      );
      roomStateRef.current.runLoadout = presets[0] || null;
      setStarterLoadoutChoices(presets);
      setMilestoneTempChoices([]);
      setMilestoneSwapOffer(null);
      setMilestoneTempPicked(null);

      if (isCheckpointStart) {
        const theme = getTowerBiomeTheme(startWave, saga.id);
        const isBossCp = isTorre
          ? startWave % 5 === 0
          : isTowerBossWave(startWave);
        const isRespiteCp = isTorre ? false : isTowerRespiteWave(startWave);
        const preObstacles = buildWaveObstacles(
          startWave,
          isBossCp,
          isRespiteCp,
          ARENA_W,
          ARENA_H,
          theme.hazardBias || 'balanced',
          isTorre,
          saga.order
        );
        roomStateRef.current.enemies = [];
        roomStateRef.current.obstacles = preObstacles;
        roomStateRef.current.allObstacles = [...preObstacles];
        roomStateRef.current.portalOpen = false;
        resetPooledDomLayers();
        waveKeyCounterRef.current += 1;
        lastRenderedEnemyIdsRef.current = '';
        lastRenderedPortalOpenRef.current = false;
        setActiveWaveMeta({
          waveKey: waveKeyCounterRef.current,
          enemies: [],
          obstacles: preObstacles,
          portalOpen: false,
          room: startWave,
          sagaId: saga.id,
        });
        setHudState((prev) => ({
          ...prev,
          sagaId: saga.id,
          room: startWave,
          hp: nextPlayer.hp,
          maxHp: nextPlayer.maxHp,
          shield: nextPlayer.shieldCharges,
          dashReadyPct: 100,
          dashCdLeft: 0,
          justDodgeReady: true,
          justDodgeReadyPct: 100,
          justDodgeCdLeft: 0,
          justDodgeEmpowered: false,
          justDodgeReadyAlert: false,
          ultimateCharge: 0,
          ultimateName: presets[0]?.ultimate.name || warriorMovesetRef.current.ultimate.name,
          ultimateEffect: presets[0]?.ultimate.effect || warriorMovesetRef.current.ultimate.effect,
          basicName: presets[0]?.physical.name || warriorMovesetRef.current.physical.name,
          terrainComboKind: null,
          orbCharges: initialOrbCharges,
          orbName: equippedOrb?.name || '',
          orbIcon: equippedOrb?.icon || '💠',
          portalOpen: false,
          enemiesLeft: 0,
          enemiesTotal: 0,
          activeSynergyIds: [],
          activeBlessingIds: [],
          bossName: '',
          bossStage: '',
          bossMove: '',
          bossHp: 0,
          bossMaxHp: 0,
          bossPhase2: false,
          runSecondaryEarned: 0,
          bannerText: '',
          stageIndex: initialStageIdx,
          stageName: initialStageObj.phase,
          nextStageName: nextStageAfterInit?.phase || '',
          evolutionKi: Math.round(roomStateRef.current.evolutionKi),
          evolutionReady: roomStateRef.current.evolutionReady,
          isTransforming: false,
          transformLabel: '',
          evolutionMastery: initialMastery,
          towerTimeLeft: 0,
          towerTimeLimit: 0,
          towerTimedExpired: false,
          towerModNotice: null,
          obstacleNotice: null,
          isChargingKi: false,
          specialCharge: 0,
          specialName: presets[0]?.special.name || warriorMovesetRef.current.special.name,
          isJustDodging: false,
          petBoostLabel: equippedPetRef.current
            ? `🐾 ${equippedPetRef.current.name}`
            : '',
          petReady: true,
          petCdLeft: 0,
          activeTempBuffs: [],
          expiredBuffTitle: null,
          encounterTag: '',
          encounterIcon: '',
          encounterAccent: '#38BDF8',
          specialThreshold: 35,
          playerTerrainStatus: {
            wet: false,
            sinking: false,
            sinkingPct: 0,
            burning: false,
            slidingIce: false,
          },
        }));
        setCheckpointBoostChoices(
          rollSalasUpgradeChoices(nextPlayer, 3, pact.rarityBoost)
        );
        setScreen('CHECKPOINT_BOOST_PICK');
        return;
      }

      setCheckpointBoostChoices([]);
      setScreen('STARTER_LOADOUT_PICK');
    },
    [
      clearInputs,
      enterImmersiveFullscreen,
      isTorre,
      profileStage,
      resetPooledDomLayers,
      selectedRiskPact,
      selectedSagaId,
    ]
  );

  const handlePickStarterLoadout = useCallback(
    (loadout: RunAttackLoadout) => {
      unlockPvpAudio();
      triggerCombatHaptic(16);
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
      const rs = roomStateRef.current;
      rs.runLoadout = loadout;
      setStarterLoadoutChoices([]);
      setHudState((prev) => ({
        ...prev,
        basicName: loadout.physical.name,
        specialName: loadout.special.name,
        ultimateName: loadout.ultimate.name,
        ultimateEffect: loadout.ultimate.effect,
      }));
      setScreen('PLAYING');
      spawnRoom(rs.startWave, rs.sagaId);
    },
    [spawnRoom]
  );

  const handlePickCheckpointBoost = useCallback(
    (choice: RunUpgradeDef) => {
      unlockPvpAudio();
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });

      const rs = roomStateRef.current;
      const p = playerRef.current;
      p.upgradeCounts[choice.id] = (p.upgradeCounts[choice.id] || 0) + 1;
      choice.apply(p);

      const consumedNow = Boolean(onConsumeSalasWorkoutBoostRef.current?.());
      if (consumedNow) {
        p.maxHp += 25;
        p.hp = Math.min(p.maxHp, p.hp + 25);
        p.damageMult = Number((p.damageMult + 0.12).toFixed(3));
        p.shieldCharges += 1;
        p.roomOpeningBoost = Math.min(2, p.roomOpeningBoost + 1);
        rs.workoutBoostActive = true;
      }

      const activeSyns = getActiveBoostSynergies(p.upgradeCounts);
      if (activeSyns.length > 0) {
        advanceRunMission('m_synergy', 1);
      }
      setHudState((prev) => ({
        ...prev,
        hp: Math.round(p.hp),
        maxHp: Math.round(p.maxHp),
        shield: p.shieldCharges,
        activeSynergyIds: activeSyns.map((s) => s.id),
      }));
      onDiscoverRoomCodexRef.current?.(
        [choice.id],
        activeSyns.map((s) => s.id)
      );

      setCheckpointBoostChoices([]);
      setScreen('STARTER_LOADOUT_PICK');
    },
    [advanceRunMission]
  );

  const handleRoomClearedTransition = useCallback(() => {
    const rs = roomStateRef.current;
    if (rs.roomHandledClear) return;
    rs.roomHandledClear = true;

    const p = playerRef.current;
    if (p.portalHealPct > 0 && p.hp > 0) {
      const rawPortalHeal = Math.max(4, Math.round(p.maxHp * p.portalHealPct));
      const portalHeal = isTorre
        ? Math.max(2, Math.round(rawPortalHeal * 0.55))
        : rawPortalHeal;
      p.hp = Math.min(p.maxHp, p.hp + portalHeal);
    }

    const clearedRoom = rs.room;
    const isRespiteWave = isTorre ? false : isTowerRespiteWave(clearedRoom);
    if (!isRespiteWave && !rs.roomTookDamage) {
      advanceRunMission('m_no_hit', 1);
    }
    const pactDef = RISK_PACT_MAP[rs.riskPact] || RISK_PACT_MAP.normal;
    const activePath = rs.activeRoomPath;
    const torreMod = rs.towerModifier;
    const timedDoneOnTime =
      isTorre && rs.towerTimeLimit > 0 && !rs.towerTimedExpired && rs.towerTimeLeft > 0;
    rs.towerClearedOnTime = timedDoneOnTime;
    const combinedRewardMult =
      pactDef.rewardMult *
      (activePath?.rewardMult || 1) *
      (torreMod?.bonusRewardMult || 1);
    const reward = onRoomClearedRef.current(
      clearedRoom,
      rs.sagaId,
      combinedRewardMult,
      timedDoneOnTime
    ) as TowerFloorClearResult;
    rs.clearedRooms += 1;
    rs.runSecondaryEarned += reward.totalSecondaryEarned;

    const maxStageIdx = Math.max(0, activeStageRef.current.char.stages.length - 1);
    const steppedCap = getSteppedPhaseCapForWave(clearedRoom, maxStageIdx);
    const nextRoomCap = getSteppedPhaseCapForWave(Math.min(TOTAL_WAVES_PER_SAGA, clearedRoom + 1), maxStageIdx);
    if (isTorre || rs.stageIndex < maxStageIdx) {
      const timedKiBonus = timedDoneOnTime ? 18 : 0;
      const encounterKiBonus = rs.encounterIdentity?.kiGainBonusPct || 0;
      const waveKiBonus =
        Math.round(
          (reward.isBossRoom ? 28 : 18) *
            (torreMod?.kiGainMult || 1) *
            (1 + encounterKiBonus / 100)
        ) + timedKiBonus;
      rs.evolutionKi = Math.min(100, rs.evolutionKi + waveKiBonus);
      if (
        rs.evolutionKi >= 100 &&
        (rs.stageIndex < Math.max(steppedCap, nextRoomCap) || (isTorre && clearedRoom >= 90 && rs.stageIndex >= maxStageIdx))
      ) {
        rs.evolutionReady = true;
      }
    }

    // Decrement room-based temporary buff duration and notify on expiration
    if (rs.activeTempBuffs.length > 0) {
      const stillActive: ActiveTemporaryRunBuff[] = [];
      let expiredNowTitle: string | null = null;
      for (const b of rs.activeTempBuffs) {
        const nextRooms = b.remainingRooms - 1;
        if (nextRooms <= 0 || b.remainingSec <= 0) {
          expiredNowTitle = b.title;
        } else {
          stillActive.push({ ...b, remainingRooms: nextRooms });
        }
      }
      rs.activeTempBuffs = stillActive;
      if (expiredNowTitle) {
        rs.expiredBuffNotice = {
          id: `exp_${Date.now()}`,
          title: expiredNowTitle,
          timer: 2.8,
        };
        playRoomTowerSound('buff_expire');
      }
    }
    rs.berries = [];
    if (isTorre && (clearedRoom % 5 === 0 || clearedRoom % 10 === 0)) {
      const mGain = clearedRoom % 10 === 0 ? 1 : 0;
      if (mGain > 0) {
        rs.evolutionMastery += mGain;
        p.damageMult = Math.min(
          RUN_CAPS.maxDamageMult,
          Number((p.damageMult + mGain * 0.05).toFixed(3))
        );
      }
    }

    if (reward.isBossRoom) {
      rs.bossesDefeatedThisRun = [...rs.bossesDefeatedThisRun, clearedRoom];
      advanceRunMission('m_boss_slayer', 1);
      playRoomTowerSound('boss_defeat', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
    } else {
      playRoomTowerSound('room_clear', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
    }

    setLastClearSummary(reward);
    if (reward.bossMilestoneDrop) {
      setRunBossDrops((prev) => [...prev, reward.bossMilestoneDrop!]);
    }
    clearInputs();

    if (clearedRoom >= TOTAL_WAVES_PER_SAGA) {
      grantRunChestOnce(rs.clearedRooms, rs.sagaId, 'end');
      setVictoryMilestoneChest(reward.milestoneChest || null);
      setBodegaVictoryMilestoneChest(reward.bodegaMilestoneChest || null);
      const earnedBlessings = TOWER_BLESSINGS_CATALOG.filter(
        (b) => (playerRef.current.upgradeCounts[b.id] || 0) > 0
      ).map((b) => b.id);
      setRunReport({
        sagaId: rs.sagaId,
        startWave: rs.startWave,
        reachedRoom: clearedRoom,
        clearedRooms: rs.clearedRooms,
        enemiesDefeated: rs.enemiesDefeated,
        secondaryEarned: rs.runSecondaryEarned,
        bossesDefeatedThisRun: [...rs.bossesDefeatedThisRun],
        isNewPersonalRecord: clearedRoom > rs.prevBestBeforeRun,
        previousBest: rs.prevBestBeforeRun,
        activeBlessingIds: earnedBlessings,
      });
      setScreen('SAGA_VICTORY');
      return;
    }

    const isMilestone5 = clearedRoom % 5 === 0;
    if (isMilestone5) {
      const slots: RunAttackSlot[] = ['physical', 'special', 'ultimate'];
      const slot = slots[Math.floor(Math.random() * slots.length)];
      const loadout = rs.runLoadout;
      const curMoves = warriorMovesetRef.current;
      const curCandidate: RunTechniqueCandidate =
        loadout?.[slot] || {
          id: `cur_${slot}`,
          slot,
          name: curMoves[slot].name,
          effect: curMoves[slot].effect,
          dmgPct: 100,
          styleTag: curMoves.styleLabel,
          anime: activeStageRef.current.char.anime,
          accentColor: curMoves.accentColor,
          charId: activeStageRef.current.char.id,
        };
      const rolledCandidate = rollTechniqueSwapCandidate(
        slot,
        curCandidate.name,
        clearedRoom,
        curCandidate.charId
      );
      setMilestoneSwapOffer({
        slot,
        current: curCandidate,
        candidate: rolledCandidate,
      });
      setMilestoneSwapDecision('keep');
      const tmpChoices = rollTemporaryRunBuffChoices(3, Boolean(equippedPetRef.current));
      setMilestoneTempChoices(tmpChoices);
      setMilestoneTempPicked(tmpChoices[0] || null);
    } else {
      setMilestoneSwapOffer(null);
      setMilestoneTempChoices([]);
      setMilestoneTempPicked(null);
    }

    const isBlockOrTowerReward = isTorre && clearedRoom % 5 === 0;
    if (isBlockOrTowerReward) {
      setUpgradeIsTowerBlessing(true);
      setUpgradeChoices(rollTowerBlessingChoices(playerRef.current.upgradeCounts, 3));
    } else {
      setUpgradeIsTowerBlessing(false);
      const useRarityBoost = Boolean(pactDef.rarityBoost || activePath?.rarityBoost);
      setUpgradeChoices(rollSalasUpgradeChoices(playerRef.current, 3, useRarityBoost));
    }
    if (reward.bodegaMilestoneChest) {
      setMilestoneFlashKey((k) => k + 1);
      setBodegaMilestoneModal({
        chest: reward.bodegaMilestoneChest,
        resumeTo: 'UPGRADE_PICK',
      });
    } else if (reward.milestoneChest) {
      setMilestoneFlashKey((k) => k + 1);
      setMilestoneChestModal({
        chest: reward.milestoneChest,
        resumeTo: 'UPGRADE_PICK',
      });
    }
    setScreen('UPGRADE_PICK');
  }, [advanceRunMission, clearInputs, grantRunChestOnce, isTorre]);

  const handlePickUpgrade = useCallback(
    (choice: RunUpgradeDef) => {
      unlockPvpAudio();
      triggerCombatHaptic(12);
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
      const rs = roomStateRef.current;
      const p = playerRef.current;
      p.upgradeCounts[choice.id] = (p.upgradeCounts[choice.id] || 0) + 1;
      choice.apply(p);

      // Apply 5-round milestone technique swap & finite temporary buff if offered
      if (milestoneSwapOffer && milestoneSwapDecision === 'equip' && rs.runLoadout) {
        rs.runLoadout = {
          ...rs.runLoadout,
          [milestoneSwapOffer.slot]: milestoneSwapOffer.candidate,
        };
      }
      if (milestoneTempPicked) {
        const filtered = rs.activeTempBuffs.filter((b) => b.kind !== milestoneTempPicked.kind);
        rs.activeTempBuffs = [
          ...filtered,
          {
            ...milestoneTempPicked,
            remainingSec: milestoneTempPicked.durationSec,
            remainingRooms: milestoneTempPicked.durationRooms,
          },
        ].slice(0, 3);
      }
      setMilestoneSwapOffer(null);
      setMilestoneTempChoices([]);
      setMilestoneTempPicked(null);

      const maybeBlessing = choice as Partial<TowerBlessingDef>;
      if (isTorre && maybeBlessing.masteryBonus !== undefined) {
        const mBonus = Math.max(0, maybeBlessing.masteryBonus || 0);
        if (mBonus > 0) {
          rs.evolutionMastery += mBonus;
          p.damageMult = Math.min(
            RUN_CAPS.maxDamageMult,
            Number((p.damageMult + mBonus * 0.04).toFixed(3))
          );
        }
        if ((maybeBlessing.healPct || 0) > 0 && p.hp > 0) {
          p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * (maybeBlessing.healPct || 0)));
        }
        if ((maybeBlessing.evolutionKiGrant || 0) > 0) {
          rs.evolutionKi = Math.min(100, rs.evolutionKi + (maybeBlessing.evolutionKiGrant || 0));
          if (rs.evolutionKi >= 100) {
            rs.evolutionReady = true;
          }
        }
      }

      const activeSyns = getActiveBoostSynergies(p.upgradeCounts);
      const activeBlessingsNow = TOWER_BLESSINGS_CATALOG.filter(
        (b) => (p.upgradeCounts[b.id] || 0) > 0
      ).map((b) => b.id);
      if (activeSyns.length > 0) {
        advanceRunMission('m_synergy', 1);
      }
      setHudState((prev) => ({
        ...prev,
        activeSynergyIds: activeSyns.map((s) => s.id),
        activeBlessingIds: activeBlessingsNow,
        evolutionMastery: rs.evolutionMastery,
        evolutionKi: Math.round(rs.evolutionKi),
        evolutionReady: rs.evolutionReady,
        basicName: rs.runLoadout?.physical.name || prev.basicName,
        specialName: rs.runLoadout?.special.name || prev.specialName,
        ultimateName: rs.runLoadout?.ultimate.name || prev.ultimateName,
        ultimateEffect: rs.runLoadout?.ultimate.effect || prev.ultimateEffect,
      }));
      onDiscoverRoomCodexRef.current?.(
        [choice.id],
        activeSyns.map((s) => s.id)
      );

      const nextRoom = Math.min(TOTAL_WAVES_PER_SAGA, rs.room + 1);
      rs.activeRoomPath = null;
      const shouldOfferTwoPaths =
        !isTorre &&
        nextRoom % 3 === 0 &&
        nextRoom % 5 !== 0 &&
        nextRoom < TOTAL_WAVES_PER_SAGA;
      if (shouldOfferTwoPaths) {
        setPathChoices(buildRoomPathPair(nextRoom));
        setScreen('PATH_CHOICE');
        return;
      }
      setScreen('PLAYING');
      spawnRoom(nextRoom, rs.sagaId);
    },
    [advanceRunMission, isTorre, milestoneSwapDecision, milestoneSwapOffer, milestoneTempPicked, spawnRoom]
  );

  const handleChooseRoomPath = useCallback(
    (path: RoomPathOption) => {
      unlockPvpAudio();
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
      const p = playerRef.current;
      if (path.healPct > 0 && p.hp > 0) {
        const healAmt = Math.max(4, Math.round(p.maxHp * path.healPct));
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
      }
      if (path.grantShield > 0) {
        p.shieldCharges += path.grantShield;
      }
      roomStateRef.current.activeRoomPath = path;
      const nextRoom = Math.min(TOTAL_WAVES_PER_SAGA, roomStateRef.current.room + 1);
      setPathChoices([]);
      setScreen('PLAYING');
      spawnRoom(nextRoom, roomStateRef.current.sagaId);
    },
    [spawnRoom]
  );

  const handleRespiteChoice = useCallback(
    (mode: 'heal' | 'focus') => {
      unlockPvpAudio();
      const rs = roomStateRef.current;
      const p = playerRef.current;
      const healMult = 1 + p.respiteBonusPct;
      if (mode === 'heal') {
        const healAmt = Math.round(p.maxHp * 0.32 * healMult);
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
      } else {
        const healAmt = Math.round(p.maxHp * 0.14 * healMult);
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
        const step = p.damageMult > 1.4 ? 0.06 : 0.09;
        p.damageMult = Math.min(
          RUN_CAPS.maxDamageMult,
          Number((p.damageMult + step).toFixed(3))
        );
      }
      const pactDef = RISK_PACT_MAP[rs.riskPact] || RISK_PACT_MAP.normal;
      const reward = onRoomClearedRef.current(rs.room, rs.sagaId, pactDef.rewardMult);
      rs.clearedRooms += 1;
      rs.runSecondaryEarned += reward.totalSecondaryEarned;
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
      if (reward.bodegaMilestoneChest) {
        setMilestoneFlashKey((k) => k + 1);
        setBodegaMilestoneModal({
          chest: reward.bodegaMilestoneChest,
          resumeTo: 'NEXT_ROOM',
        });
        return;
      }
      if (reward.milestoneChest) {
        setMilestoneFlashKey((k) => k + 1);
        setMilestoneChestModal({
          chest: reward.milestoneChest,
          resumeTo: 'NEXT_ROOM',
        });
        return;
      }
      const nextRoom = Math.min(TOTAL_WAVES_PER_SAGA, rs.room + 1);
      setScreen('PLAYING');
      spawnRoom(nextRoom, rs.sagaId);
    },
    [spawnRoom]
  );

  const findConeTargetEnemy = useCallback(
    (p: PlayerRunState, enemies: RoomEnemy[]): RoomEnemy | null => {
      let bestInCone: RoomEnemy | null = null;
      let bestConeScore = Infinity;
      let nearestAny: RoomEnemy | null = null;
      let nearestAnyDist = Infinity;
      const coneHalfRad = Math.PI * 0.44;

      for (const e of enemies) {
        if (e.hp <= 0) continue;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < nearestAnyDist) {
          nearestAnyDist = d;
          nearestAny = e;
        }
        const angDiff = Math.abs(angleDiffRad(Math.atan2(dy, dx), p.facingAngle));
        if (angDiff <= coneHalfRad) {
          const score = angDiff * 140 + d * 0.45;
          if (score < bestConeScore) {
            bestConeScore = score;
            bestInCone = e;
          }
        }
      }
      return bestInCone || nearestAny;
    },
    []
  );

  const getActiveMoveDirection = useCallback((p: PlayerRunState) => {
    if (joyRef.current.active && Math.hypot(joyRef.current.dx, joyRef.current.dy) > 0.1) {
      const mag = Math.hypot(joyRef.current.dx, joyRef.current.dy);
      return { x: joyRef.current.dx / mag, y: joyRef.current.dy / mag };
    }
    const keys = keysRef.current;
    let kx = 0;
    let ky = 0;
    if (keys.has('w') || keys.has('arrowup')) ky -= 1;
    if (keys.has('s') || keys.has('arrowdown')) ky += 1;
    if (keys.has('a') || keys.has('arrowleft')) kx -= 1;
    if (keys.has('d') || keys.has('arrowright')) kx += 1;
    const km = Math.hypot(kx, ky);
    if (km > 0.1) {
      return { x: kx / km, y: ky / km };
    }
    return { x: Math.cos(p.facingAngle), y: Math.sin(p.facingAngle) };
  }, []);

  const triggerManualBasicAttack = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const rs = roomStateRef.current;
    const p = playerRef.current;
    if (rs.transformTimer > 0 || rs.clash.active || p.manualAttackCooldown > 0) return;

    unlockPvpAudio();
    triggerCombatHaptic(8);
    if (p.isChargingKi) {
      p.isChargingKi = false;
      p.specialChargeVfxCooldown = 0;
    }

    const target = findConeTargetEnemy(p, rs.enemies);
    if (target) {
      p.facingAngle = Math.atan2(target.y - p.y, target.x - p.x);
    }

    const projVis = playerProjVisualRef.current;
    const effRate = Math.min(RUN_CAPS.maxAttackRate, Math.max(0.7, p.attackRate));
    p.manualAttackCooldown = Math.max(0.18, 0.32 / effRate);
    p.attackTimer = Math.max(0.24, p.attackTimer);
    p.attackTier = 1;
    p.attackAnimTimer = 0.24;

    const loadoutMult = (rs.runLoadout?.physical.dmgPct || 100) / 100;
    const hasBounceTemp = hasTempBuff('basic_burst_bounce');
    const hasSyncEmpower = hasTempBuff('just_dodge_dash_sync');
    const count = Math.min(RUN_CAPS.maxMultiShot, p.multiShot);
    const spread = 0.15;
    const forcedDashCrit = p.dashCritReady;
    p.dashCritReady = false;
    const usedJustDodgeEmpower = !forcedDashCrit && p.justDodgeEmpowerTimer > 0;
    if (usedJustDodgeEmpower) {
      p.justDodgeEmpowerTimer = 0;
    }
    const isCrit =
      forcedDashCrit || usedJustDodgeEmpower || Math.random() < p.critChance;
    const dmg = Math.max(
      8,
      Math.round(
        p.baseDmg *
          p.damageMult *
          projVis.damageMult *
          loadoutMult *
          (isCrit ? p.critMult : 1) *
          (usedJustDodgeEmpower ? (hasSyncEmpower ? 1.32 : 1.24) : 1)
      )
    );
    const projSpeed =
      425 *
      projVis.speedMult *
      p.projSpeedMult *
      (hasBounceTemp ? 1.22 : 1);

    for (let i = 0; i < count; i += 1) {
      const offset = (i - (count - 1) / 2) * spread;
      const ang = p.facingAngle + offset;
      rs.projectiles.push({
        fromPlayer: true,
        fromPet: false,
        attackTier: 1,
        x: p.x + Math.cos(ang) * 16,
        y: p.y + Math.sin(ang) * 16,
        vx: Math.cos(ang) * projSpeed,
        vy: Math.sin(ang) * projSpeed,
        radius: (isCrit ? 6.8 : 5.4) + projVis.radiusBonus,
        damage: dmg,
        style: projVis.style,
        color: isCrit ? '#FACC15' : projVis.color,
        coreColor: projVis.coreColor,
        pierceLeft: Math.min(RUN_CAPS.maxPierce, p.pierce),
        bounceLeft: Math.min(RUN_CAPS.maxBounce + (hasBounceTemp ? 1 : 0), p.bounce + (hasBounceTemp ? 1 : 0)),
        hitEnemyIds: new Set(),
        isCrit,
        life: hasBounceTemp ? 2.6 : 2.3,
      });
    }

    // Strict charge rule: Attack 1 casting NEVER grants Especial or Definitiva charge!
    playRoomTowerSound('shot', {
      charId: activeStageRef.current.char.id,
      stageName: activeStageRef.current.stageName,
      anime: activeStageRef.current.char.anime,
      skillName: rs.runLoadout?.physical.name || warriorMovesetRef.current.physical.name,
    });
  }, [findConeTargetEnemy, hasTempBuff]);

  const triggerPlayerDash = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const rs = roomStateRef.current;
    const p = playerRef.current;
    if (rs.transformTimer > 0 || rs.clash.active || p.dashCooldown > 0) return;

    unlockPvpAudio();
    triggerCombatHaptic(12);
    if (p.isChargingKi) {
      p.isChargingKi = false;
      p.specialChargeVfxCooldown = 0;
    }

    const dir = getActiveMoveDirection(p);
    const hasSyncBuff = hasTempBuff('just_dodge_dash_sync');
    const hasAuraBarrier = hasTempBuff('aura_ki_barrier');
    p.dashDirX = dir.x;
    p.dashDirY = dir.y;
    p.facingAngle = Math.atan2(dir.y, dir.x);
    p.dashTimer = 0.2 * Math.max(0.85, p.dashDistanceMult || 1);
    p.dashCooldown = Math.max(0.55, 2.9 * p.dashCooldownMult * (hasSyncBuff ? 0.72 : 1));
    p.invulnTimer = Math.max(p.invulnTimer, 0.24);
    p.postDashKillTimer = 1.8;
    if (p.dashCritEnabled || hasSyncBuff) {
      p.dashCritReady = true;
    }
    if (hasAuraBarrier && rs.enemies.length > 0) {
      p.specialCharge = Math.min(100, p.specialCharge + 16);
    }

    const dashColor =
      playerChibiRef.current.trimColor ||
      playerChibiRef.current.auraColor ||
      '#2DD4BF';
    for (let i = 0; i < 8; i += 1) {
      const a = p.facingAngle + Math.PI + (Math.random() - 0.5) * 0.9;
      rs.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * (95 + Math.random() * 65),
        vy: Math.sin(a) * (95 + Math.random() * 65),
        radius: 3.4,
        color: dashColor,
        life: 0.3,
        maxLife: 0.3,
      });
    }
    playRoomTowerSound('dash', {
      charId: activeStageRef.current.char.id,
      anime: activeStageRef.current.char.anime,
    });
  }, [getActiveMoveDirection, hasTempBuff]);

  const triggerPlayerJustDodge = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const rs = roomStateRef.current;
    const p = playerRef.current;
    if (rs.transformTimer > 0 || rs.clash.active || p.justDodgeCooldown > 0) return;

    unlockPvpAudio();
    triggerCombatHaptic(16);
    if (p.isChargingKi) {
      p.isChargingKi = false;
      p.specialChargeVfxCooldown = 0;
    }

    const dir = getActiveMoveDirection(p);
    const hasSyncBuff = hasTempBuff('just_dodge_dash_sync');
    p.dashDirX = dir.x;
    p.dashDirY = dir.y;
    p.facingAngle = Math.atan2(dir.y, dir.x);
    p.dashTimer = 0.16;
    p.justDodgeActiveTimer = 0.28;
    p.justDodgeFlashTimer = 0.48;
    p.justDodgeCooldown = (p.justDodgeMaxCooldown || 4.5) * (hasSyncBuff ? 0.72 : 1);
    if (hasSyncBuff && p.dashCooldown > 0) {
      p.dashCooldown = Math.max(0, p.dashCooldown * 0.5);
    }
    p.justDodgeReadyAlertTimer = 0;
    p.invulnTimer = Math.max(p.invulnTimer, 0.54);
    p.justDodgeEmpowerTimer = 3.2;
    rs.slowMoTimer = Math.max(rs.slowMoTimer, 0.48);

    rs.floats.push({
      x: p.x,
      y: p.y - 30,
      text: '⚡ ¡ESQUIVA JUSTA!',
      color: '#2DD4BF',
      life: 0.85,
      vy: 30,
    });
    for (let i = 0; i < 12; i += 1) {
      const a = (Math.PI * 2 * i) / 12;
      rs.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 140,
        vy: Math.sin(a) * 140,
        radius: 3.6,
        color: i % 2 === 0 ? '#2DD4BF' : '#FACC15',
        life: 0.38,
        maxLife: 0.38,
      });
    }
    playRoomTowerSound('dash', {
      charId: activeStageRef.current.char.id,
      anime: activeStageRef.current.char.anime,
    });
  }, [getActiveMoveDirection, hasTempBuff]);

  const triggerOrbActive = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const rs = roomStateRef.current;
    const p = playerRef.current;
    if (rs.transformTimer > 0 || rs.clash.active || rs.orbCharges <= 0) return;

    unlockPvpAudio();
    triggerCombatHaptic(18);
    rs.orbCharges = Math.max(0, rs.orbCharges - 1);
    const kind = rs.orbActiveKind || 'shockwave';
    const val = rs.orbActiveValue || 20;

    if (kind === 'heal') {
      const healAmt = Math.max(16, Math.round(p.maxHp * Math.max(0.18, val / 100)));
      p.hp = Math.min(p.maxHp, p.hp + healAmt);
      rs.floats.push({ x: p.x, y: p.y - 26, text: `${rs.orbIcon} +${healAmt} HP`, color: '#34D399', life: 0.9, vy: 28 });
      spawnParticles(p.x, p.y, '#34D399', 12, 130);
    } else if (kind === 'shield') {
      p.shieldCharges = Math.min(RUN_CAPS.maxShieldPerRoomCap + 2, p.shieldCharges + 1);
      p.invulnTimer = Math.max(p.invulnTimer, 0.85);
      rs.floats.push({ x: p.x, y: p.y - 26, text: `${rs.orbIcon} +1 ESCUDO`, color: '#38BDF8', life: 0.9, vy: 28 });
      spawnParticles(p.x, p.y, '#38BDF8', 12, 130);
    } else if (kind === 'overdrive') {
      p.tacticalBuffTimer = Math.max(p.tacticalBuffTimer, 5.2);
      rs.floats.push({ x: p.x, y: p.y - 26, text: `${rs.orbIcon} +OVERDRIVE`, color: '#FACC15', life: 0.9, vy: 28 });
      spawnParticles(p.x, p.y, '#FACC15', 14, 145);
    } else if (kind === 'barrier') {
      p.shieldCharges = Math.min(RUN_CAPS.maxShieldPerRoomCap + 2, p.shieldCharges + 1);
      p.specialCharge = Math.min(100, p.specialCharge + Math.max(24, val));
      rs.floats.push({ x: p.x, y: p.y - 26, text: `${rs.orbIcon} BARRERA +KI`, color: '#2DD4BF', life: 0.9, vy: 28 });
      spawnParticles(p.x, p.y, '#2DD4BF', 14, 145);
    } else {
      const blastDmg = Math.max(24, Math.round(p.baseDmg * p.damageMult * 1.85));
      for (const e of rs.enemies) {
        if (e.hp <= 0) continue;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 165 + e.radius) {
          e.hp = Math.max(0, e.hp - blastDmg);
          e.hitFlashTimer = 0.22;
          p.specialCharge = Math.min(100, p.specialCharge + 8);
          if (dist > 1) {
            const push = e.behavior === 'boss' ? 60 : 210;
            e.recoilVx = (e.recoilVx || 0) + (dx / dist) * push;
            e.recoilVy = (e.recoilVy || 0) + (dy / dist) * push;
          }
          rs.floats.push({ x: e.x, y: e.y - e.radius - 8, text: `💠 ${blastDmg}`, color: '#38BDF8', life: 0.7, vy: 28 });
        }
      }
      spawnParticles(p.x, p.y, '#38BDF8', 18, 175);
      rs.shakeTimer = Math.max(rs.shakeTimer, 0.16);
    }
    playRoomTowerSound('transform_wave', {
      charId: activeStageRef.current.char.id,
      anime: activeStageRef.current.char.anime,
    });

    function spawnParticles(x: number, y: number, color: string, count: number, speed: number) {
      for (let i = 0; i < count; i += 1) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = speed * (0.5 + Math.random() * 0.65);
        rs.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 3.2,
          color,
          life: 0.38,
          maxLife: 0.38,
        });
      }
    }
  }, []);

  const fireSpecialKiBlast = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const rs = roomStateRef.current;
    const p = playerRef.current;
    if (rs.transformTimer > 0 || rs.clash.active) return;
    const threshold = hasTempBuff('ki_charge_discount') ? 22 : 35;
    if (p.specialCharge < threshold) {
      rs.floats.push({
        x: p.x,
        y: p.y - 26,
        text: `⚡ Haz daño (${Math.round(p.specialCharge)}/${threshold}%)`,
        color: '#34D399',
        life: 0.75,
        vy: 26,
      });
      return;
    }

    unlockPvpAudio();
    triggerCombatHaptic(14);
    const chargeRatio = Math.max(threshold / 100, Math.min(1, p.specialCharge / 100));
    p.specialCharge = 0;
    p.isChargingKi = false;
    p.attackTier = 2;
    p.attackAnimTimer = 0.4;

    const target = findConeTargetEnemy(p, rs.enemies);
    if (target) {
      p.facingAngle = Math.atan2(target.y - p.y, target.x - p.x);
    }

    const moveset = warriorMovesetRef.current;
    const chibiNow = playerChibiRef.current;
    const projVis = playerProjVisualRef.current;
    const specMoveName = rs.runLoadout?.special.name || moveset.special.name;
    const specLoadoutMult = (rs.runLoadout?.special.dmgPct || 100) / 100;
    const hasRapidSurge = hasTempBuff('special_rapid_surge');
    const specColor =
      rs.runLoadout?.special.accentColor ||
      moveset.accentColor ||
      chibiNow.auraColor ||
      chibiNow.trimColor ||
      '#10B981';
    const specCore = chibiNow.trimColor || '#FACC15';
    const dmgScale = (1.55 + chargeRatio * 1.55) * specLoadoutMult * (hasRapidSurge ? 1.15 : 1);
    const specDmg = Math.max(24, Math.round(p.baseDmg * p.damageMult * dmgScale));
    const baseBoltCount = chargeRatio >= 0.85 ? 3 : chargeRatio >= 0.6 ? 2 : 1;
    const boltCount = Math.min(4, baseBoltCount + (hasRapidSurge ? 1 : 0));
    const spread = 0.14;
    const specSpeed = 475 * projVis.speedMult * p.projSpeedMult;

    for (let i = 0; i < boltCount; i += 1) {
      const offset = (i - (boltCount - 1) / 2) * spread;
      const ang = p.facingAngle + offset;
      rs.projectiles.push({
        fromPlayer: true,
        fromPet: false,
        isSpecialKi: true,
        attackTier: 2,
        x: p.x + Math.cos(ang) * 18,
        y: p.y + Math.sin(ang) * 18,
        vx: Math.cos(ang) * specSpeed,
        vy: Math.sin(ang) * specSpeed,
        radius: 9.2 + chargeRatio * 3.8,
        damage: i === Math.floor(boltCount / 2) ? specDmg : Math.round(specDmg * 0.74),
        style: projVis.style,
        color: specColor,
        coreColor: specCore,
        pierceLeft: chargeRatio >= 0.75 ? 2 : 1,
        bounceLeft: Math.min(1, p.bounce),
        hitEnemyIds: new Set(),
        isCrit: chargeRatio >= 0.8,
        life: 2.3,
      });
    }

    // Strict charge rule: Casting Especial NEVER grants Definitiva charge!
    for (let i = 0; i < 12; i += 1) {
      const ang = (Math.PI * 2 * i) / 12;
      rs.particles.push({
        x: p.x + Math.cos(ang) * 12,
        y: p.y + Math.sin(ang) * 12,
        vx: Math.cos(ang) * 145,
        vy: Math.sin(ang) * 145,
        radius: 3.8,
        color: specColor,
        life: 0.36,
        maxLife: 0.36,
      });
    }
    rs.floats.push({
      x: p.x,
      y: p.y - 28,
      text: `⚡ ${specMoveName}`,
      color: specColor,
      life: 0.85,
      vy: 30,
    });
    rs.shakeTimer = Math.max(rs.shakeTimer, 0.14);
    playRoomTowerSound('shot', {
      charId: activeStageRef.current.char.id,
      anime: activeStageRef.current.char.anime,
      skillName: specMoveName,
    });
  }, [findConeTargetEnemy, hasTempBuff]);

  const handleKiChargeStart = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const p = playerRef.current;
    const rs = roomStateRef.current;
    if (rs.transformTimer > 0 || rs.clash.active) return;
    if (rs.enemies.length === 0 || rs.portalOpen) {
      rs.floats.push({
        x: p.x,
        y: p.y - 26,
        text: '⚡ Sin enemigos vivos',
        color: '#94A3B8',
        life: 0.65,
        vy: 24,
      });
      return;
    }
    unlockPvpAudio();
    p.isChargingKi = true;
    p.stationaryTimer = 0;
    if (p.quicksandTimer > 0 || p.playerSinkY > 0.08) {
      p.quicksandTimer = Math.max(0, p.quicksandTimer - 0.5);
    }
  }, []);

  const handleKiChargeEnd = useCallback(() => {
    const p = playerRef.current;
    p.isChargingKi = false;
    p.specialChargeVfxCooldown = 0;
  }, []);

  const triggerUltimate = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const rs = roomStateRef.current;
    const p = playerRef.current;
    if (
      rs.transformTimer > 0 ||
      rs.clash.active ||
      p.ultimateCharge < 100 ||
      rs.enemies.length === 0
    ) {
      return;
    }

    unlockPvpAudio();
    triggerCombatHaptic(24);
    p.isChargingKi = false;
    p.ultimateCharge = 0;
    p.invulnTimer = Math.max(p.invulnTimer, 1.08);
    p.attackTier = 3;

    const target = findConeTargetEnemy(p, rs.enemies);
    if (target) {
      p.facingAngle = Math.atan2(target.y - p.y, target.x - p.x);
    }

    const moveset = warriorMovesetRef.current;
    const ultMoveName = rs.runLoadout?.ultimate.name || moveset.ultimate.name;
    const ultLoadoutMult = (rs.runLoadout?.ultimate.dmgPct || 100) / 100;
    const isGenkidama = /genkidama|spirit\s*bomb/i.test(ultMoveName);
    p.isGenkidamaCast = isGenkidama;
    p.overheadOrbTimer = isGenkidama ? 0.55 : 0;
    p.attackAnimTimer = isGenkidama ? 0.62 : 0.52;
    p.ultimateBlastTimer = 0.78;

    const chibiNow = playerChibiRef.current;
    const ultColor = isGenkidama
      ? '#38BDF8'
      : rs.runLoadout?.ultimate.accentColor ||
        moveset.accentColor ||
        chibiNow.trimColor ||
        chibiNow.auraColor ||
        '#FACC15';
    p.ultimateFlashColor = ultColor;

    let ultMult = 4.4 * (1 + rs.stageIndex * 0.14) * ultLoadoutMult;
    let ultRadius = isGenkidama ? 255 : 235;
    let forceCrit = false;
    let applyChill = 0;
    const comboTags: string[] = [];

    if (p.justDodgeEmpowerTimer > 0) {
      ultMult *= 1.35;
      forceCrit = true;
      p.justDodgeEmpowerTimer = 0;
      comboTags.push('⚡ CONTRAATAQUE');
    } else if (p.postDashKillTimer > 0 || p.dashCritReady) {
      ultMult *= 1.18;
      p.dashCritReady = false;
      comboTags.push('💨 IMPULSO');
    }

    if (p.terrainComboTimer > 0 && p.terrainComboKind) {
      if (p.terrainComboKind === 'water') {
        ultMult *= 1.24;
        applyChill = 2.8;
        comboTags.push('🌊 MAREA');
      } else if (p.terrainComboKind === 'wind') {
        ultMult *= 1.22;
        ultRadius = 290;
        comboTags.push('💨 CICLÓN');
      } else if (p.terrainComboKind === 'ice') {
        ultMult *= 1.26;
        forceCrit = true;
        applyChill = 3.2;
        comboTags.push('❄️ CERO ABSOLUTO');
      }
      p.terrainComboTimer = 0;
      p.terrainComboKind = null;
    }

    const totalBaseDmg = p.baseDmg * p.damageMult * ultMult;
    const critFactor = forceCrit ? Math.max(1.45, p.critMult) : 1;
    const finalDmg = Math.max(52, Math.round(totalBaseDmg * critFactor));

    let hitCount = 0;
    for (const e of rs.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= ultRadius + e.radius) {
        hitCount += 1;
        const bossScale = e.behavior === 'boss' ? 0.85 : 1;
        const dmg = Math.max(32, Math.round(finalDmg * bossScale));
        e.hp = Math.max(0, e.hp - dmg);
        e.hitFlashTimer = 0.28;
        const specGain = Math.min(20, Math.max(5, (dmg / Math.max(18, e.maxHp)) * 36 + 5));
        p.specialCharge = Math.min(100, p.specialCharge + specGain);
        if (applyChill > 0) {
          e.chillTimer = Math.max(e.chillTimer, applyChill);
        }
        if (dist > 0.5) {
          const push = e.behavior === 'boss' ? 85 : 265;
          e.recoilVx = (e.recoilVx || 0) + (dx / dist) * push;
          e.recoilVy = (e.recoilVy || 0) + (dy / dist) * push;
        }
        const stagTime = e.behavior === 'boss' ? 0.55 : e.isElite ? 0.72 : 0.88;
        e.staggerTimer = Math.max(e.staggerTimer || 0, stagTime);
        if (e.hp <= 0) {
          advanceRunMission('m_dash_kills', 1);
        }
        rs.floats.push({
          x: e.x,
          y: e.y - e.radius - 10,
          text: forceCrit ? `🔥 CRIT ${dmg}!` : `💥 ${dmg}!`,
          color: forceCrit ? '#FACC15' : ultColor,
          life: 0.78,
          vy: 36,
        });
      }
    }

    // Definitiva ONLY can shatter mini_wall, low_pillar, and stone cover obstacles within blast radius!
    const shatteredIds = new Set<string>();
    for (const obs of rs.obstacles) {
      if (!obs.destructible) continue;
      const ocx = obs.x + obs.w / 2;
      const ocy = obs.y + obs.h / 2;
      if (Math.hypot(ocx - p.x, ocy - p.y) <= ultRadius + 38) {
        obs.hp = 0;
        shatteredIds.add(obs.id);
        rs.floats.push({
          x: ocx,
          y: ocy - 14,
          text: obs.ultimateOnlyDestructible ? '💥 ¡MURO DESTRUIDO!' : '💥 ¡ROCA DESTRUIDA!',
          color: '#FDE047',
          life: 0.88,
          vy: 26,
        });
        if (obs.ultimateOnlyDestructible) {
          spawnBerriesAt(ocx, ocy, 1, false);
        }
      }
    }
    if (shatteredIds.size > 0) {
      rs.obstacles = rs.obstacles.filter((o) => !shatteredIds.has(o.id));
    }

    // Launch visible Attack 3 projectile (giant celeste/white 3D Genkidama or Definitive blast) toward sight-cone target
    const ultProjSpeed = isGenkidama ? 290 : 440;
    const ang = p.facingAngle;
    rs.projectiles.push({
      fromPlayer: true,
      fromPet: false,
      isSpecialKi: true,
      attackTier: 3,
      isGenkidama,
      x: p.x + Math.cos(ang) * 20,
      y: p.y + Math.sin(ang) * 20,
      vx: Math.cos(ang) * ultProjSpeed,
      vy: Math.sin(ang) * ultProjSpeed,
      radius: isGenkidama ? 22 : 14,
      damage: Math.max(40, Math.round(finalDmg * (isGenkidama ? 0.85 : 0.65))),
      style: isGenkidama ? 'meteor_orb' : playerProjVisualRef.current.style,
      color: ultColor,
      coreColor: '#FFFFFF',
      pierceLeft: 6,
      bounceLeft: 0,
      hitEnemyIds: new Set(),
      isCrit: true,
      life: 2.2,
    });

    // Shatter close breakable enemy projectiles inside core shockwave (keep boss-heavy outside clash intact)
    rs.projectiles = rs.projectiles.filter(
      (pr) =>
        pr.fromPlayer ||
        pr.isBossHeavy ||
        Math.hypot(pr.x - p.x, pr.y - p.y) > 165
    );

    const ringCount = 24;
    for (let i = 0; i < ringCount; i += 1) {
      const rAng = (Math.PI * 2 * i) / ringCount;
      const spd = 165 + (i % 3) * 45;
      rs.particles.push({
        x: p.x + Math.cos(rAng) * 14,
        y: p.y + Math.sin(rAng) * 14,
        vx: Math.cos(rAng) * spd,
        vy: Math.sin(rAng) * spd,
        radius: isGenkidama ? 5.2 : 4.4,
        color: i % 2 === 0 ? ultColor : '#FFFFFF',
        life: 0.56,
        maxLife: 0.56,
      });
    }

    const comboSuffix = comboTags.length > 0 ? ` · ${comboTags.join(' + ')}` : '';
    rs.floats.push({
      x: p.x,
      y: p.y - 34,
      text: `🔥 ${ultMoveName.toUpperCase()}${comboTags.length > 0 ? ` (${comboTags[0]})` : ''}`,
      color: ultColor,
      life: 1.05,
      vy: 30,
    });
    rs.bannerText = `🔥 ${ultMoveName.toUpperCase()}${comboSuffix}${hitCount > 0 ? ` · ${hitCount} imp.` : ''}`;
    rs.bannerTimer = 2.0;
    rs.shakeTimer = Math.max(rs.shakeTimer, 0.34);
    rs.hitStopTimer = Math.max(rs.hitStopTimer, 0.08);

    playRoomTowerSound('transform_wave', {
      charId: activeStageRef.current.char.id,
      anime: activeStageRef.current.char.anime,
    });
  }, [advanceRunMission, findConeTargetEnemy, spawnBerriesAt]);

  const handleClashTap = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (!e.isTrusted || screenRef.current !== 'PLAYING') return;
      e.stopPropagation();
      const rs = roomStateRef.current;
      if (!rs.clash.active) return;
      const now = performance.now();
      if (now - rs.clash.lastTapTs < 45) return;
      rs.clash.lastTapTs = now;
      rs.clash.playerPower = Math.min(100, rs.clash.playerPower + rs.clash.tapGain);
      rs.shakeTimer = Math.max(rs.shakeTimer, 0.08);
      for (let i = 0; i < 4; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        rs.particles.push({
          x: rs.clash.x,
          y: rs.clash.y,
          vx: Math.cos(ang) * 140,
          vy: Math.sin(ang) * 140,
          radius: 3.4,
          color: i % 2 === 0 ? rs.clash.color : '#FFFFFF',
          life: 0.28,
          maxLife: 0.28,
        });
      }
      setClashOverlay({
        playerPower: Math.round(rs.clash.playerPower),
        timeLeft: Math.max(0, Number((rs.clash.maxDuration - rs.clash.elapsed).toFixed(1))),
        maxDuration: rs.clash.maxDuration,
        playerMoveName: rs.clash.playerMoveName,
        bossMoveName: rs.clash.bossMoveName,
        color: rs.clash.color,
      });
    },
    []
  );

  const triggerLiveTransformation = useCallback(
    (forcedTargetStage?: number): boolean => {
      if (screenRef.current !== 'PLAYING') return false;
      const rs = roomStateRef.current;
      const p = playerRef.current;
      const char = activeStageRef.current.char;
      const maxStageIdx = Math.max(0, char.stages.length - 1);
      if (rs.transformTimer > 0) return false;
      const steppedCap = getSteppedPhaseCapForWave(rs.room, maxStageIdx);
      const isOverloadMastery = isTorre && rs.stageIndex >= maxStageIdx && rs.room >= 90;
      if (!isOverloadMastery && rs.stageIndex >= steppedCap) return false;

      const targetIdx = isOverloadMastery
        ? maxStageIdx
        : Math.min(
            steppedCap,
            Math.max(rs.stageIndex + 1, forcedTargetStage ?? rs.stageIndex + 1)
          );
      const targetStageObj = char.stages[targetIdx] || char.stages[maxStageIdx];
      const targetVis = getChibiVisualProfile(
        char.id,
        targetStageObj.phase,
        targetStageObj.levelReq,
        char.auraColor
      );

      unlockPvpAudio();
      rs.transformDuration = 1.45;
      rs.transformTimer = 1.45;
      rs.transformTargetStage = targetIdx;
      rs.transformSwapped = false;
      rs.autoTransformDelay = 0;
      rs.transformColor =
        targetVis.trimColor || targetVis.auraColor || char.auraColor || '#FACC15';
      rs.transformLabel = isOverloadMastery
        ? `⚡ ¡ASCENSIÓN DE MAESTRÍA Nv.${rs.evolutionMastery + 1}: ${targetStageObj.phase}!`
        : `✨ ¡EVOLUCIÓN: ${targetStageObj.phase}!`;

      p.invulnTimer = Math.max(p.invulnTimer, 1.9);
      p.dashTimer = 0;
      p.vx = 0;
      p.vy = 0;
      p.isMoving = false;
      rs.shakeTimer = Math.max(rs.shakeTimer, 0.22);
      rs.bannerText = rs.transformLabel;
      rs.bannerTimer = 1.9;

      for (let i = 0; i < 16; i += 1) {
        const ang = (Math.PI * 2 * i) / 16;
        rs.particles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(ang) * 145,
          vy: Math.sin(ang) * 145,
          radius: 4.0,
          color: rs.transformColor,
          life: 0.55,
          maxLife: 0.55,
        });
      }
      rs.floats.push({
        x: p.x,
        y: p.y - 34,
        text: isOverloadMastery
          ? `⚡ Maestría +1`
          : `✨ ${targetStageObj.phase}`,
        color: rs.transformColor,
        life: 1.2,
        vy: 28,
      });
      playRoomTowerSound('transform', {
        charId: char.id,
        anime: char.anime,
        stageName: targetStageObj.phase,
      });
      return true;
    },
    [isTorre]
  );

  useEffect(() => {
    const onBlur = () => {
      if (screenRef.current === 'PLAYING') {
        clearInputs();
        setHudState((prev) => ({ ...prev, pauseReason: 'blur' }));
        setScreen('PAUSED');
      }
    };
    const onVisibility = () => {
      if (document.hidden && screenRef.current === 'PLAYING') {
        clearInputs();
        setHudState((prev) => ({ ...prev, pauseReason: 'blur' }));
        setScreen('PAUSED');
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(
          key
        )
      ) {
        if (screenRef.current === 'PLAYING') {
          e.preventDefault();
          unlockPvpAudio();
        }
        keysRef.current.add(key);
      } else if (key === 'q' || key === 'f') {
        if (screenRef.current === 'PLAYING') {
          e.preventDefault();
          unlockPvpAudio();
          triggerUltimate();
        }
      } else if (key === 'e') {
        if (screenRef.current === 'PLAYING' && roomStateRef.current.evolutionReady) {
          e.preventDefault();
          triggerLiveTransformation();
        }
      } else if (key === 'escape') {
        if (screenRef.current === 'PLAYING') {
          clearInputs();
          setHudState((prev) => ({ ...prev, pauseReason: 'manual' }));
          setScreen('PAUSED');
        } else if (screenRef.current === 'PAUSED') {
          setScreen('PLAYING');
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      clearInputs();
    };
  }, [clearInputs, triggerLiveTransformation, triggerUltimate]);

  useEffect(() => {
    if (screen !== 'PLAYING') {
      clearInputs();
    }
    if (screen === 'LOBBY') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [clearInputs, screen]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncFullscreen = () => {
      const fsDoc = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      setIsNativeFullscreen(
        Boolean(document.fullscreenElement || fsDoc.webkitFullscreenElement)
      );
      window.dispatchEvent(new Event('resize'));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  useEffect(() => {
    return () => {
      stopAllCombatAudio();
      exitImmersiveFullscreen();
      clearInputs();
    };
  }, [clearInputs, exitImmersiveFullscreen]);

  useEffect(() => {
    if (screen !== 'PLAYING') {
      if (domRegistryRef.current.hurtVignette) {
        domRegistryRef.current.hurtVignette.style.opacity = '0';
      }
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncAccum = 0;

    const spawnParticles = (
      x: number,
      y: number,
      color: string,
      count: number,
      speed = 110
    ) => {
      const rs = roomStateRef.current;
      for (let i = 0; i < count; i += 1) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const spd = speed * (0.4 + Math.random() * 0.8);
        rs.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 2.2 + Math.random() * 2.2,
          color,
          life: 0.32 + Math.random() * 0.2,
          maxLife: 0.45,
        });
      }
      if (rs.particles.length > 96) {
        rs.particles.splice(0, rs.particles.length - 96);
      }
    };

    const applyElementalToEnemy = (
      e: RoomEnemy,
      effect: PetElementEffect | undefined,
      fromPlayerShot: boolean,
      hitDmg: number,
      activeSynSet?: Set<string>,
      elemMult = 1
    ) => {
      const p = playerRef.current;
      const rs = roomStateRef.current;
      const effDmgScale = p.baseDmg * p.damageMult * elemMult;

      if ((fromPlayerShot && p.burnLevel > 0) || effect === 'burn') {
        e.burnTimer = 2.6;
        e.burnDps = Math.max(
          e.burnDps,
          Math.max(4, Math.round(effDmgScale * (0.14 + p.burnLevel * 0.14)))
        );
      }
      if ((fromPlayerShot && p.chillLevel > 0) || effect === 'chill') {
        e.chillTimer = Math.max(e.chillTimer, 2.0 + p.chillLevel * 0.45);
      }
      if ((fromPlayerShot && p.poisonLevel > 0) || effect === 'poison') {
        e.poisonStacks = Math.min(3, e.poisonStacks + 1);
        e.poisonTimer = 3.2;
        e.poisonDps = Math.max(
          e.poisonDps,
          Math.max(3, Math.round(effDmgScale * (0.09 + p.poisonLevel * 0.08)))
        );
      }

      if (fromPlayerShot) {
        p.hitCounter += 1;
      }
      const stormCombo = Boolean(activeSynSet?.has('syn_tormenta_voltaica'));
      const chainFreq = stormCombo ? 2 : 3;
      const triggerChain =
        (fromPlayerShot && p.chainLightningLevel > 0 && p.hitCounter % chainFreq === 0) ||
        (effect === 'shock' && Math.random() < 0.45);
      if (triggerChain) {
        let chainTarget: RoomEnemy | null = null;
        let minChainDist = stormCombo ? 175 : 148;
        for (const other of rs.enemies) {
          if (other.id === e.id || other.hp <= 0) continue;
          const d = Math.hypot(other.x - e.x, other.y - e.y);
          if (d < minChainDist) {
            minChainDist = d;
            chainTarget = other;
          }
        }
        if (chainTarget) {
          const arcDmg = Math.max(
            6,
            Math.round(
              hitDmg *
                (0.42 + p.chainLightningLevel * 0.12) *
                elemMult *
                (stormCombo ? 1.25 : 1)
            )
          );
          chainTarget.hp = Math.max(0, chainTarget.hp - arcDmg);
          chainTarget.hitFlashTimer = 0.12;
          spawnParticles(chainTarget.x, chainTarget.y, '#FACC15', 5, 110);
          rs.floats.push({
            x: chainTarget.x,
            y: chainTarget.y - chainTarget.radius - 8,
            text: `⚡ ${arcDmg}`,
            color: '#FACC15',
            life: 0.52,
          });
        }
      }
    };

    const damagePlayer = (
      rawDmg: number,
      bypassShield = false,
      labelOverride?: string,
      lethalForce = false
    ) => {
      const p = playerRef.current;
      const rs = roomStateRef.current;
      if ((!lethalForce && p.invulnTimer > 0) || screenRef.current !== 'PLAYING') return;

      if (!lethalForce && !bypassShield && p.dodgeChance > 0 && Math.random() < p.dodgeChance) {
        p.invulnTimer = 0.44;
        rs.floats.push({
          x: p.x,
          y: p.y - 24,
          text: '💨 ESQUIVA',
          color: '#A5F3FC',
          life: 0.65,
        });
        spawnParticles(p.x, p.y, '#BAE6FD', 6, 95);
        return;
      }

      if (!lethalForce && !bypassShield && p.shieldCharges > 0) {
        p.shieldCharges -= 1;
        p.invulnTimer = 0.75;
        rs.floats.push({
          x: p.x,
          y: p.y - 24,
          text: '🛡️ ESCUDO',
          color: '#38BDF8',
          life: 0.75,
        });
        spawnParticles(p.x, p.y, '#38BDF8', 10, 130);
        playRoomTowerSound('dash', {
          charId: activeStageRef.current.char.id,
          anime: activeStageRef.current.char.anime,
        });
        return;
      }

      const synDefBonus = getActiveBoostSynergies(p.upgradeCounts).some(
        (s) => s.id === 'syn_voluntad_inmortal'
      )
        ? 0.05
        : 0;
      const auraBarrierBonus = hasTempBuff('aura_ki_barrier') ? 0.18 : 0;
      const afterDef = Math.max(
        3,
        rawDmg * (1 - Math.min(0.48, p.damageReduction + synDefBonus + auraBarrierBonus))
      );
      const isEnvHazard = labelOverride === '🔥 LAVA' || labelOverride === '⚡ DESCARGA';
      const isHeavyTelegraphed =
        labelOverride === '💥 EXPLOSIÓN' ||
        labelOverride === '⚡ BARRIDO' ||
        labelOverride === '☄️ METEORO';
      const maxCapPct = isEnvHazard ? 0.18 : isHeavyTelegraphed ? 0.35 : 0.24;
      const safeMaxHp = Math.max(90, p.maxHp);
      const hardCap = Math.max(16, Math.round(safeMaxHp * maxCapPct));
      const knee = hardCap * 0.58;
      const softCapped =
        afterDef > knee
          ? knee +
            (hardCap - knee) *
              ((afterDef - knee) / (afterDef - knee + (hardCap - knee) * 1.25))
          : afterDef;
      const dmg = lethalForce
        ? Math.max(1, Math.round(p.hp))
        : Math.max(3, Math.round(softCapped));
      p.hp = lethalForce ? 0 : Math.max(0, p.hp - dmg);
      rs.roomTookDamage = true;
      p.invulnTimer = 0.68;
      p.hitFlashTimer = 0.24;
      rs.shakeTimer = Math.max(rs.shakeTimer, 0.22);
      rs.hitStopTimer = Math.min(0.042, Math.max(rs.hitStopTimer, 0.04));
      if (rs.floats.length >= 24) {
        const dropIdx = rs.floats.findIndex((fl) => !fl.isPlayerDamage);
        if (dropIdx >= 0) {
          rs.floats.splice(dropIdx, 1);
        } else {
          rs.floats.shift();
        }
      }
      rs.floats.push({
        x: p.x,
        y: p.y - 22,
        text: labelOverride ? `${labelOverride} -${dmg}` : `-${dmg}`,
        color: '#FF4D4F',
        life: 0.9,
        vy: 44,
        isPlayerDamage: true,
      });
      spawnParticles(p.x, p.y, '#FF4D4F', 12, 155);
      playRoomTowerSound(labelOverride ? 'lava' : 'damage', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });

      if (p.hp > 0 && p.hp <= p.maxHp * 0.3 && p.emergencyBarrierReady) {
        p.emergencyBarrierReady = false;
        p.shieldCharges = Math.min(RUN_CAPS.maxShieldPerRoomCap + 1, p.shieldCharges + 1);
        p.invulnTimer = Math.max(p.invulnTimer, 0.92);
        rs.floats.push({
          x: p.x,
          y: p.y - 40,
          text: '🆘 BARRERA',
          color: '#F59E0B',
          life: 0.85,
        });
        spawnParticles(p.x, p.y, '#F59E0B', 12, 135);
      }

      if (p.thornsPct > 0 && !bypassShield) {
        const thornDmg = Math.max(6, Math.round(dmg * p.thornsPct));
        for (const e of rs.enemies) {
          if (Math.hypot(e.x - p.x, e.y - p.y) <= 118) {
            e.hp = Math.max(0, e.hp - thornDmg);
            e.hitFlashTimer = 0.12;
            rs.floats.push({
              x: e.x,
              y: e.y - e.radius - 6,
              text: `🌵 ${thornDmg}`,
              color: '#EC4899',
              life: 0.5,
            });
          }
        }
      }

      if (p.hp <= 0) {
        clearInputs();
        grantRunChestOnce(rs.clearedRooms, rs.sagaId, 'end');
        const earnedBlessings = TOWER_BLESSINGS_CATALOG.filter(
          (b) => (playerRef.current.upgradeCounts[b.id] || 0) > 0
        ).map((b) => b.id);
        setRunReport({
          sagaId: rs.sagaId,
          startWave: rs.startWave,
          reachedRoom: rs.room,
          clearedRooms: rs.clearedRooms,
          enemiesDefeated: rs.enemiesDefeated,
          secondaryEarned: rs.runSecondaryEarned,
          bossesDefeatedThisRun: [...rs.bossesDefeatedThisRun],
          isNewPersonalRecord: rs.room > rs.prevBestBeforeRun,
          previousBest: rs.prevBestBeforeRun,
          activeBlessingIds: earnedBlessings,
        });
        setScreen('GAME_OVER');
      }
    };

    const stepSimulation = (dt: number) => {
      const rs = roomStateRef.current;
      const p = playerRef.current;
      const baseTheme = getTowerBiomeTheme(rs.room, rs.sagaId);
      const tMod = isTorre ? rs.towerModifier : null;
      const theme = tMod
        ? {
            ...baseTheme,
            enemySpeedMult:
              baseTheme.enemySpeedMult *
              tMod.enemySpeedMult *
              (rs.towerTimedExpired ? 1.2 : 1),
            projSpeedMult: baseTheme.projSpeedMult * tMod.projSpeedMult,
          }
        : baseTheme;
      const waveMod = isTorre && tMod
        ? {
            id: tMod.id,
            label: tMod.label,
            color: tMod.color,
            hasMeteors: tMod.hasMeteors,
            playerSpeedMult: tMod.playerSpeedMult,
            enemySpeedMult: tMod.enemySpeedMult,
            projSpeedMult: tMod.projSpeedMult,
            critBonus: tMod.critBonus,
            elementalBonus: Math.min(0.22, rs.evolutionMastery * 0.025),
          }
        : getWaveBracketModifier(rs.room);
      const activeSynSet = new Set(
        getActiveBoostSynergies(p.upgradeCounts).map((s) => s.id)
      );
      const elemMult = 1 + waveMod.elementalBonus;
      const projVis = playerProjVisualRef.current;
      const actorMeta = {
        charId: activeStageRef.current.char.id,
        stageName: activeStageRef.current.stageName,
        anime: activeStageRef.current.char.anime,
        skillName: projVis.skillName,
      };

      rs.animTime += dt;
      if (rs.bannerTimer > 0) rs.bannerTimer = Math.max(0, rs.bannerTimer - dt);
      if (rs.shakeTimer > 0) rs.shakeTimer = Math.max(0, rs.shakeTimer - dt);
      if (rs.ultCoverFloatCooldown > 0) {
        rs.ultCoverFloatCooldown = Math.max(0, rs.ultCoverFloatCooldown - dt);
      }
      if (rs.expiredBuffNotice && rs.expiredBuffNotice.timer > 0) {
        rs.expiredBuffNotice.timer = Math.max(0, rs.expiredBuffNotice.timer - dt);
        if (rs.expiredBuffNotice.timer <= 0) {
          rs.expiredBuffNotice = null;
        }
      }
      if (
        rs.activeTempBuffs.length > 0 &&
        rs.enemies.length > 0 &&
        !rs.portalOpen &&
        rs.transformTimer <= 0 &&
        !rs.clash.active
      ) {
        const nextBuffs: ActiveTemporaryRunBuff[] = [];
        let expiredTitle: string | null = null;
        for (const b of rs.activeTempBuffs) {
          const nextSec = Math.max(0, b.remainingSec - dt);
          if (nextSec <= 0) {
            expiredTitle = b.title;
          } else {
            nextBuffs.push({ ...b, remainingSec: nextSec });
          }
        }
        rs.activeTempBuffs = nextBuffs;
        if (expiredTitle) {
          rs.expiredBuffNotice = {
            id: `exp_t_${Date.now()}`,
            title: expiredTitle,
            timer: 2.8,
          };
          rs.floats.push({
            x: p.x,
            y: p.y - 38,
            text: `⏰ Expiró: ${expiredTitle}`,
            color: '#F59E0B',
            life: 1.0,
            vy: 28,
          });
          playRoomTowerSound('buff_expire');
        }
      }
      if (rs.towerModNoticeTimer > 0) {
        rs.towerModNoticeTimer = Math.max(0, rs.towerModNoticeTimer - dt);
        if (rs.towerModNoticeTimer <= 0) {
          rs.towerModNotice = null;
        }
      }
      if (rs.obstacleNoticeTimer > 0) {
        rs.obstacleNoticeTimer = Math.max(0, rs.obstacleNoticeTimer - dt);
        if (rs.obstacleNoticeTimer <= 0) {
          rs.obstacleNotice = null;
        }
      }
      if (
        isTorre &&
        rs.towerTimeLimit > 0 &&
        !rs.towerTimedExpired &&
        rs.transformTimer <= 0 &&
        !rs.portalOpen &&
        rs.enemies.length > 0
      ) {
        rs.towerTimeLeft = Math.max(0, rs.towerTimeLeft - dt);
        if (rs.towerTimeLeft <= 0) {
          rs.towerTimedExpired = true;
          rs.bannerText = '⏱️ Contrarreloj expirado · Enemigos +20% vel.';
          rs.bannerTimer = 1.85;
        }
      }
      if (rs.transformWaveTimer > 0) {
        rs.transformWaveTimer = Math.max(0, rs.transformWaveTimer - dt);
      }

      if (rs.transformTimer > 0) {
        rs.transformTimer = Math.max(0, rs.transformTimer - dt);
        p.vx = 0;
        p.vy = 0;
        p.isMoving = false;
        p.invulnTimer = Math.max(p.invulnTimer, 0.55);

        if (Math.random() < 0.65) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 14 + Math.random() * 14;
          rs.particles.push({
            x: p.x + Math.cos(ang) * rad,
            y: p.y + Math.sin(ang) * rad,
            vx: -Math.cos(ang) * 28,
            vy: -55 - Math.random() * 55,
            radius: 3.2,
            color: rs.transformColor,
            life: 0.42,
            maxLife: 0.42,
          });
        }

        const charNow = activeStageRef.current.char;
        const maxStageIdx = Math.max(0, charNow.stages.length - 1);
        if (!rs.transformSwapped && rs.transformTimer <= rs.transformDuration * 0.6) {
          rs.transformSwapped = true;
          const prevStage = rs.stageIndex;
          const nextStage = Math.min(maxStageIdx, rs.transformTargetStage);
          const isOverload = isTorre && prevStage >= maxStageIdx && nextStage >= maxStageIdx;
          const deltaStages = isOverload ? 1 : Math.max(1, nextStage - prevStage);
          rs.stageIndex = nextStage;
          rs.evolutionKi = isTorre ? 0 : nextStage >= maxStageIdx ? 100 : 0;
          rs.evolutionReady = false;
          if (isTorre) {
            rs.evolutionMastery += deltaStages;
          }

          p.baseDmg += deltaStages * (isTorre ? 5 : 4);
          const hpGain = deltaStages * 18;
          p.maxHp += hpGain;
          p.hp = Math.min(p.maxHp, p.hp + hpGain + Math.round(p.maxHp * 0.12));
          p.damageMult = Math.min(
            RUN_CAPS.maxDamageMult,
            Number((p.damageMult + deltaStages * (isTorre ? 0.06 : 0.04)).toFixed(3))
          );
          if (isTorre) {
            p.attackRate = Math.min(
              RUN_CAPS.maxAttackRate,
              Number((p.attackRate + deltaStages * 0.04).toFixed(3))
            );
            p.critChance = Math.min(
              0.68,
              Number((p.critChance + deltaStages * 0.015).toFixed(3))
            );
          }
          setRunStageIndex(nextStage);
          spawnParticles(p.x, p.y, rs.transformColor, 22, 195);
        }

        if (rs.transformTimer <= 0) {
          // Climax short separation shockwave + clear close hostile projectiles + safe enemy recovery buffer
          rs.transformWaveTimer = 0.55;
          rs.shakeTimer = Math.max(rs.shakeTimer, 0.2);
          rs.transformLabel = '';
          p.invulnTimer = Math.max(p.invulnTimer, 0.95);
          const waveRadius = 158;
          for (const e of rs.enemies) {
            e.sweepActiveTimer = 0;
            e.sweepHitCooldown = Math.max(e.sweepHitCooldown, 0.65);
            e.actionTimer = Math.max(e.actionTimer, 0.88 + Math.random() * 0.24);
            if (e.telegraphKind !== 'none') {
              e.telegraphTimer = Math.max(e.telegraphTimer, 0.58);
            }
            const dx = e.x - p.x;
            const dy = e.y - p.y;
            const d = Math.hypot(dx, dy);
            if (d <= waveRadius) {
              const nx = d > 0.5 ? dx / d : 0;
              const ny = d > 0.5 ? dy / d : -1;
              const pushAmt = e.behavior === 'boss' ? 16 : 38;
              let ex = Math.max(
                WALL_PAD + e.radius,
                Math.min(ARENA_W - WALL_PAD - e.radius, e.x + nx * pushAmt)
              );
              let ey = Math.max(
                WALL_TOP + e.radius,
                Math.min(ARENA_H - WALL_PAD - e.radius, e.y + ny * pushAmt)
              );
              for (const obs of rs.obstacles) {
                if (!isSolidObstacle(obs)) continue;
                const res = circleRectResolve(ex, ey, e.radius, obs, rs.animTime);
                ex = res.x;
                ey = res.y;
              }
              e.x = ex;
              e.y = ey;
              e.vx = nx * (e.behavior === 'boss' ? 40 : 110);
              e.vy = ny * (e.behavior === 'boss' ? 40 : 110);
              e.staggerTimer = Math.max(
                e.staggerTimer || 0,
                e.behavior === 'boss' ? 0.36 : 0.62
              );
            } else {
              e.staggerTimer = Math.max(e.staggerTimer || 0, 0.35);
            }
          }
          rs.projectiles = rs.projectiles.filter((proj) => {
            if (proj.fromPlayer) return true;
            if (Math.hypot(proj.x - p.x, proj.y - p.y) <= 175) {
              spawnParticles(proj.x, proj.y, rs.transformColor, 4, 80);
              return false;
            }
            return true;
          });
          spawnParticles(p.x, p.y, rs.transformColor, 20, 210);
          playRoomTowerSound('transform_wave', {
            charId: charNow.id,
            anime: charNow.anime,
          });
        }

        rs.particles = rs.particles.filter((pt) => {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
          return pt.life > 0;
        });
        rs.floats = rs.floats.filter((fl) => {
          fl.y -= (fl.vy ?? 30) * dt;
          fl.life -= dt;
          return fl.life > 0;
        });
        return;
      }

      if (rs.autoTransformDelay > 0 && rs.enemies.length > 0 && !rs.portalOpen) {
        rs.autoTransformDelay = Math.max(0, rs.autoTransformDelay - dt);
        if (rs.autoTransformDelay <= 0) {
          const maxChSt = Math.max(0, activeStageRef.current.char.stages.length - 1);
          const minRoomSt = getSteppedPhaseCapForWave(rs.room, maxChSt);
          const targetSt = Math.max(rs.stageIndex + 1, minRoomSt);
          if (triggerLiveTransformation(targetSt)) {
            return;
          }
        }
      }

      if (rs.slowMoTimer > 0) {
        rs.slowMoTimer = Math.max(0, rs.slowMoTimer - dt);
      }
      const enemySlowMult = rs.clash.active
        ? 0.12
        : rs.slowMoTimer > 0
        ? 0.28
        : 1;
      const enemyDt = dt * enemySlowMult;

      if (rs.clash.active) {
        rs.clash.elapsed += dt;
        rs.clash.playerPower = Math.max(
          0,
          Math.min(100, rs.clash.playerPower - rs.clash.drainRate * dt)
        );
        p.vx = 0;
        p.vy = 0;
        p.isMoving = false;
        p.invulnTimer = Math.max(p.invulnTimer, 0.45);
        const bossTarget = rs.enemies.find((e) => e.id === rs.clash.bossId) || rs.enemies.find((e) => e.behavior === 'boss');
        const wonClash =
          rs.clash.playerPower >= 100 ||
          (rs.clash.elapsed >= rs.clash.maxDuration && rs.clash.playerPower >= 52);
        const lostClash =
          rs.clash.playerPower <= 0 ||
          (rs.clash.elapsed >= rs.clash.maxDuration && rs.clash.playerPower < 52);

        if (wonClash) {
          const cx = rs.clash.x;
          const cy = rs.clash.y;
          const winColor = rs.clash.color;
          const winDmg = Math.max(45, Math.round(rs.clash.playerDmg * 1.45));
          if (bossTarget && bossTarget.hp > 0) {
            bossTarget.hp = Math.max(0, bossTarget.hp - winDmg);
            bossTarget.hitFlashTimer = 0.34;
            bossTarget.staggerTimer = Math.max(bossTarget.staggerTimer || 0, 1.25);
            bossTarget.telegraphKind = 'none';
            bossTarget.aoePoints = [];
            bossTarget.punishTimer = 1.1;
            rs.floats.push({
              x: bossTarget.x,
              y: bossTarget.y - bossTarget.radius - 16,
              text: `💥 ¡CHOQUE +${winDmg}! · ¡STAGGER!`,
              color: '#FACC15',
              life: 1.05,
              vy: 36,
            });
          }
          spawnParticles(cx, cy, winColor, 26, 210);
          spawnParticles(cx, cy, '#FFFFFF', 14, 165);
          rs.shakeTimer = Math.max(rs.shakeTimer, 0.32);
          rs.bannerText = '⚡ ¡DISPUTA GANADA · JEFE ATURDIDO!';
          rs.bannerTimer = 1.9;
          playRoomTowerSound('transform_wave', actorMeta);
          rs.clash.active = false;
          setClashOverlay(null);
        } else if (lostClash) {
          const cx = rs.clash.x;
          const cy = rs.clash.y;
          spawnParticles(cx, cy, '#EF4444', 18, 170);
          rs.clash.active = false;
          setClashOverlay(null);
          p.invulnTimer = 0;
          damagePlayer(Math.max(12, Math.round(rs.clash.bossDmg * 0.95)), true, '⚡ CHOQUE');
        }
      }

      if (rs.meteorCooldown > 0) {
        rs.meteorCooldown = Math.max(0, rs.meteorCooldown - enemyDt);
      }
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.lavaBurnTimer > 0) p.lavaBurnTimer = Math.max(0, p.lavaBurnTimer - dt);
      if (p.terrainVfxCooldown > 0) p.terrainVfxCooldown = Math.max(0, p.terrainVfxCooldown - dt);
      if (p.shockZapCooldown > 0) p.shockZapCooldown = Math.max(0, p.shockZapCooldown - dt);
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.manualAttackCooldown > 0) {
        p.manualAttackCooldown = Math.max(0, p.manualAttackCooldown - dt);
      }
      if (p.manualHitStreakTimer > 0) {
        p.manualHitStreakTimer = Math.max(0, p.manualHitStreakTimer - dt);
        if (p.manualHitStreakTimer <= 0) {
          p.manualHitStreak = 0;
        }
      }
      if (p.overheadOrbTimer > 0) {
        p.overheadOrbTimer = Math.max(0, p.overheadOrbTimer - dt);
        if (p.overheadOrbTimer <= 0) {
          p.isGenkidamaCast = false;
        }
      }
      if (p.justDodgeActiveTimer > 0) {
        p.justDodgeActiveTimer = Math.max(0, p.justDodgeActiveTimer - dt);
      }
      if (p.justDodgeCooldown > 0) {
        const prevJd = p.justDodgeCooldown;
        p.justDodgeCooldown = Math.max(0, p.justDodgeCooldown - dt);
        if (prevJd > 0 && p.justDodgeCooldown <= 0) {
          p.justDodgeReadyAlertTimer = 1.45;
          rs.floats.push({
            x: p.x,
            y: p.y - 26,
            text: '🛡️ ¡Esquiva Justa READY!',
            color: '#2DD4BF',
            life: 0.9,
            vy: 26,
          });
        }
      }
      if (p.justDodgeEmpowerTimer > 0) {
        p.justDodgeEmpowerTimer = Math.max(0, p.justDodgeEmpowerTimer - dt);
      }
      if (p.justDodgeReadyAlertTimer > 0) {
        p.justDodgeReadyAlertTimer = Math.max(0, p.justDodgeReadyAlertTimer - dt);
      }
      if (p.ultimateBlastTimer > 0) {
        p.ultimateBlastTimer = Math.max(0, p.ultimateBlastTimer - dt);
      }
      if (p.terrainComboTimer > 0) {
        p.terrainComboTimer = Math.max(0, p.terrainComboTimer - dt);
        if (p.terrainComboTimer <= 0) {
          p.terrainComboKind = null;
        }
      }
      if (p.postDashKillTimer > 0) p.postDashKillTimer = Math.max(0, p.postDashKillTimer - dt);
      if (p.justDodgeFlashTimer > 0) p.justDodgeFlashTimer = Math.max(0, p.justDodgeFlashTimer - dt);
      if (p.attackAnimTimer > 0) {
        p.attackAnimTimer = Math.max(0, p.attackAnimTimer - dt);
        if (p.attackAnimTimer <= 0) {
          p.attackTier = 0;
        }
      }
      if (p.hitFlashTimer > 0) p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);
      if (p.tacticalBuffTimer > 0) {
        p.tacticalBuffTimer = Math.max(0, p.tacticalBuffTimer - dt);
      }
      if (p.roomOpeningTimer > 0) {
        p.roomOpeningTimer = Math.max(0, p.roomOpeningTimer - dt);
      }
      // Strict rule: Ultimate charges ONLY while actively holding Cargar Ki with living enemies (never passive trickle!)
      if (p.isChargingKi && (rs.enemies.length === 0 || rs.portalOpen || rs.transformTimer > 0 || rs.clash.active)) {
        p.isChargingKi = false;
        p.specialChargeVfxCooldown = 0;
      } else if (p.isChargingKi && rs.enemies.length > 0 && !rs.portalOpen) {
        const ultRateMult =
          (hasTempBuff('ki_charge_discount') ? 1.5 : 1) *
          (hasTempBuff('special_rapid_surge') ? 1.35 : 1);
        const prevUlt = p.ultimateCharge;
        p.ultimateCharge = Math.min(100, p.ultimateCharge + 26 * ultRateMult * dt);
        if (prevUlt < 100 && p.ultimateCharge >= 100) {
          const ultTitle =
            rs.runLoadout?.ultimate.name || warriorMovesetRef.current.ultimate.name;
          rs.bannerText = `🔥 ¡${ultTitle.toUpperCase()} READY!`;
          rs.bannerTimer = 1.9;
          rs.floats.push({
            x: p.x,
            y: p.y - 30,
            text: '🔥 ¡DEFINITIVA READY!',
            color: '#FACC15',
            life: 1.0,
            vy: 28,
          });
          triggerCombatHaptic(16);
        }
        p.specialChargeVfxCooldown = Math.max(0, p.specialChargeVfxCooldown - dt);
        if (p.specialChargeVfxCooldown <= 0) {
          p.specialChargeVfxCooldown = 0.085;
          const auraCol =
            playerChibiRef.current.auraColor ||
            playerChibiRef.current.trimColor ||
            '#38BDF8';
          spawnParticles(p.x, p.y, auraCol, 2, 72);
        }
      }

      // 0. Interactive Arena Terrain Obstacles (water, quicksand, wind, ice, shock, lava)
      rs.shockPads = [];
      let terrainSpeedMult = 1;
      let windPushX = 0;
      let windPushY = 0;
      let onIce = false;
      let inQuicksand = false;
      let quicksandObs: ArenaObstacle | null = null;
      let inWater = false;
      let inLava = false;
      let targetSinkY = 0;

      for (const obs of rs.obstacles) {
        if (obs.kind === 'shock') {
          const cycle = (rs.animTime + (obs.phaseOffset || 0)) % 4.0;
          const charge = Math.min(1, cycle / 3.4);
          const discharging = cycle >= 3.4;
          rs.shockPads.push({ id: obs.id, charge, discharging });
          if (pointInRect(p.x, p.y, obs, 3, rs.animTime) && discharging && p.dashTimer <= 0 && p.shockZapCooldown <= 0) {
            p.shockZapCooldown = 1.05;
            rs.terrainContacts.push({ kind: 'shock', x: p.x, y: p.y, color: '#38BDF8' });
            damagePlayer(
              Math.max(6, Math.round((isTorre ? 13 : 10) * (1 - p.lavaResist))),
              true,
              '⚡ DESCARGA'
            );
          }
        } else if (obs.kind === 'water' && pointInRect(p.x, p.y, obs, 2, rs.animTime)) {
          inWater = true;
          terrainSpeedMult = Math.min(terrainSpeedMult, p.waterMastery ? 1.08 : 0.72);
          targetSinkY = Math.max(targetSinkY, 0.16);
        } else if (obs.kind === 'quicksand' && pointInRect(p.x, p.y, obs, 2, rs.animTime)) {
          inQuicksand = true;
          quicksandObs = obs;
          terrainSpeedMult = Math.min(terrainSpeedMult, p.waterMastery ? 0.9 : 0.66);
        } else if (obs.kind === 'lava' && pointInRect(p.x, p.y, obs, 3, rs.animTime)) {
          inLava = true;
          terrainSpeedMult = Math.min(terrainSpeedMult, 0.88);
        } else if (obs.kind === 'wind' && pointInRect(p.x, p.y, obs, 2, rs.animTime)) {
          windPushX += (obs.windDirX ?? 0) * 118;
          windPushY += (obs.windDirY ?? -1) * 118;
          if (p.terrainVfxCooldown <= 0) {
            rs.terrainContacts.push({ kind: 'wind', x: p.x, y: p.y, color: '#5EEAD4' });
            p.terrainVfxCooldown = 0.22;
          }
        } else if (obs.kind === 'ice' && pointInRect(p.x, p.y, obs, 2, rs.animTime)) {
          onIce = true;
          if (p.terrainVfxCooldown <= 0 && (Math.hypot(p.vx, p.vy) > 18 || p.dashTimer > 0)) {
            rs.terrainContacts.push({ kind: 'ice', x: p.x, y: p.y, color: '#BAE6FD' });
            p.terrainVfxCooldown = 0.14;
          }
        }
      }

      // 1. Player Movement (uninterrupted mid-movement Dash + seamless transition + wall-slide)
      let moveX = 0;
      let moveY = 0;
      const prevVx = p.vx;
      const prevVy = p.vy;
      if (joyRef.current.active) {
        moveX = joyRef.current.dx;
        moveY = joyRef.current.dy;
      } else {
        const keys = keysRef.current;
        if (keys.has('w') || keys.has('arrowup')) moveY -= 1;
        if (keys.has('s') || keys.has('arrowdown')) moveY += 1;
        if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
        if (keys.has('d') || keys.has('arrowright')) moveX += 1;
        const mag = Math.hypot(moveX, moveY);
        if (mag > 1) {
          moveX /= mag;
          moveY /= mag;
        }
      }
      if (p.isChargingKi && Math.hypot(moveX, moveY) > 0.14) {
        // Clean Ki-charge cancellation when starting movement: preserves 100% of specialCharge & ultimateCharge
        p.isChargingKi = false;
        p.specialChargeVfxCooldown = 0;
      }

      const buffSpeedMult =
        (p.tacticalBuffTimer > 0 ? 1.16 : 1) *
        (p.roomOpeningTimer > 0 && p.roomOpeningBoost > 0
          ? 1 + 0.12 * p.roomOpeningBoost
          : 1) *
        waveMod.playerSpeedMult *
        terrainSpeedMult *
        (p.isChargingKi ? 0.46 : 1);
      const effSpeed = Math.min(288, p.moveSpeed * buffSpeedMult);
      const targetVx = moveX * effSpeed;
      const targetVy = moveY * effSpeed;
      const inputVx =
        onIce && !p.waterMastery
          ? prevVx * 0.9 + targetVx * 0.16 + windPushX * 0.25
          : targetVx + windPushX;
      const inputVy =
        onIce && !p.waterMastery
          ? prevVy * 0.9 + targetVy * 0.16 + windPushY * 0.25
          : targetVy + windPushY;

      const wasDashing = p.dashTimer > 0;
      if (wasDashing) {
        const dashDt = Math.min(dt, p.dashTimer);
        const remDt = Math.max(0, dt - dashDt);
        p.dashTimer = Math.max(0, p.dashTimer - dt);
        const dashSpeed =
          445 *
          (p.terrainComboTimer > 0 && p.terrainComboKind === 'wind' ? 1.15 : 1);
        const dvx = p.dashDirX * dashSpeed;
        const dvy = p.dashDirY * dashSpeed;
        p.x += dvx * dashDt + inputVx * remDt;
        p.y += dvy * dashDt + inputVy * remDt;
        if (p.dashTimer > 0) {
          p.vx = dvx;
          p.vy = dvy;
        } else {
          // Seamless post-dash continuation on the exact frame Dash ends (zero stutter)
          p.vx = inputVx;
          p.vy = inputVy;
        }
      } else {
        p.vx = inputVx;
        p.vy = inputVy;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      // Subtle funnel center pull when standing inside quicksand
      if (inQuicksand && quicksandObs && p.dashTimer <= 0 && Math.hypot(moveX, moveY) < 0.08) {
        const qcx = quicksandObs.x + quicksandObs.w * 0.5;
        const qcy = quicksandObs.y + quicksandObs.h * 0.5;
        const qdx = qcx - p.x;
        const qdy = qcy - p.y;
        const qd = Math.hypot(qdx, qdy);
        if (qd > 3) {
          p.x += (qdx / qd) * 20 * dt;
          p.y += (qdy / qd) * 20 * dt;
        }
      }

      p.x = Math.max(
        WALL_PAD + PLAYER_RADIUS,
        Math.min(ARENA_W - WALL_PAD - PLAYER_RADIUS, p.x)
      );
      const nearNorthStairMouth =
        isTorre && rs.portalOpen && Math.abs(p.x - ARENA_W / 2) <= 52;
      const minClampY = nearNorthStairMouth ? WALL_TOP - 28 : WALL_TOP + PLAYER_RADIUS;
      p.y = Math.max(
        minClampY,
        Math.min(ARENA_H - WALL_PAD - PLAYER_RADIUS, p.y)
      );
      if (isTorre && rs.portalOpen && p.y < WALL_TOP + PLAYER_RADIUS) {
        p.x = Math.max(ARENA_W / 2 - 44, Math.min(ARENA_W / 2 + 44, p.x));
      }
      rs.stairClimbProgress =
        isTorre && rs.portalOpen && Math.abs(p.x - ARENA_W / 2) <= 52
          ? Math.max(0, Math.min(1, (WALL_TOP + 12 - p.y) / 30))
          : 0;
      for (let pass = 0; pass < 2; pass += 1) {
        for (const obs of rs.obstacles) {
          if (!isSolidObstacle(obs)) continue;
          const prevX = p.x;
          const prevY = p.y;
          const res = circleRectResolve(p.x, p.y, PLAYER_RADIUS, obs, rs.animTime);
          p.x = res.x;
          p.y = res.y;
          if (pass === 0 && res.hit && wasDashing) {
            const pushDx = res.x - prevX;
            const pushDy = res.y - prevY;
            const pLen = Math.hypot(pushDx, pushDy);
            if (pLen > 0.001) {
              const nx = pushDx / pLen;
              const ny = pushDy / pLen;
              const dot = p.dashDirX * nx + p.dashDirY * ny;
              const slideX = p.dashDirX - dot * nx;
              const slideY = p.dashDirY - dot * ny;
              p.x += slideX * 140 * dt;
              p.y += slideY * 140 * dt;
            }
          }
        }
      }

      if (inWater) {
        p.terrainComboKind = 'water';
        p.terrainComboTimer = 2.6;
      } else if (onIce) {
        p.terrainComboKind = 'ice';
        p.terrainComboTimer = 2.6;
      } else if (Math.abs(windPushX) > 1 || Math.abs(windPushY) > 1) {
        p.terrainComboKind = 'wind';
        p.terrainComboTimer = 2.6;
      }

      const playerSpeed = Math.hypot(p.vx, p.vy);
      const hasActiveMoveInput =
        (joyRef.current.active && Math.hypot(joyRef.current.dx, joyRef.current.dy) > 0.08) ||
        Math.hypot(moveX, moveY) > 0.08 ||
        p.dashTimer > 0;
      p.isMoving = playerSpeed > 10 || p.dashTimer > 0;
      if (p.isMoving) {
        p.facingAngle = Math.atan2(p.vy, p.vx);
        p.walkPhase += dt * 13;
      }

      // Interactive contact VFX & exact terrain rules
      if (inLava) {
        if (p.terrainVfxCooldown <= 0) {
          rs.terrainContacts.push({ kind: 'lava', x: p.x, y: p.y, color: '#F97316' });
          p.terrainVfxCooldown = 0.16;
        }
        if (p.dashTimer <= 0) {
          // Keep visual burn aura intense while standing on lava & tick continuous fire DoT
          if (p.lavaBurnTimer <= 0) {
            p.lavaBurnTimer = 0.78;
            damagePlayer(
              Math.max(6, Math.round((isTorre ? 16 : 12) * (1 - p.lavaResist))),
              true,
              '🔥 LAVA'
            );
          } else {
            p.lavaBurnTimer = Math.max(p.lavaBurnTimer, 0.35);
          }
        }
      }
      if (inQuicksand) {
        if (!hasActiveMoveInput && playerSpeed < 22) {
          const prevQs = p.quicksandTimer;
          p.quicksandTimer += dt;
          if (prevQs < 0.5 && p.quicksandTimer >= 0.5) {
            rs.floats.push({
              x: p.x,
              y: p.y - 26,
              text: '⏳ ¡HUNDIÉNDOSE!',
              color: '#F59E0B',
              life: 0.75,
              vy: 24,
            });
          }
          if (p.quicksandTimer >= 0.5) {
            const sinkProg = Math.min(1, (p.quicksandTimer - 0.5) / 1.5);
            targetSinkY = Math.max(targetSinkY, 0.14 + sinkProg * 0.96);
            if (p.terrainVfxCooldown <= 0) {
              rs.terrainContacts.push({ kind: 'quicksand', x: p.x, y: p.y, color: '#D97706' });
              p.terrainVfxCooldown = 0.18;
            }
          } else {
            targetSinkY = Math.max(targetSinkY, 0.06);
          }
          if (p.quicksandTimer >= 2.0) {
            p.playerSinkY = 1.15;
            damagePlayer(p.hp + 9999, true, '⏳ ¡TRAGADO!', true);
            return;
          }
        } else {
          // Moving immediately stops sinking and resets lethal timer
          p.quicksandTimer = 0;
          targetSinkY = Math.max(targetSinkY, 0.08);
          if (p.terrainVfxCooldown <= 0 && playerSpeed > 18) {
            rs.terrainContacts.push({ kind: 'quicksand', x: p.x, y: p.y, color: '#F59E0B' });
            p.terrainVfxCooldown = 0.22;
          }
        }
      } else {
        p.quicksandTimer = 0;
      }
      if (inWater && p.terrainVfxCooldown <= 0 && (playerSpeed > 16 || p.dashTimer > 0)) {
        rs.terrainContacts.push({ kind: 'water', x: p.x, y: p.y, color: '#38BDF8' });
        p.terrainVfxCooldown = 0.16;
      }
      p.playerSinkY += (targetSinkY - p.playerSinkY) * Math.min(1, dt * 13);

      const triggerHazardBrief = (
        id: string,
        icon: string,
        label: string,
        desc: string,
        color: string
      ) => {
        if (rs.seenHazardKinds.has(id)) return;
        rs.seenHazardKinds.add(id);
        rs.obstacleNotice = { id, icon, label, desc, color };
        rs.obstacleNoticeTimer = 2.0;
      };
      if (inQuicksand) {
        triggerHazardBrief(
          'quicksand',
          '⏳',
          'Arena Movediza',
          '0.5s Hunde · 2s Letal (muévete para salir)',
          '#F59E0B'
        );
      } else if (inLava) {
        triggerHazardBrief(
          'lava',
          '🔥',
          'Lava',
          'Quema intensamente al pisarla',
          '#F97316'
        );
      } else if (inWater) {
        triggerHazardBrief(
          'water',
          '💧',
          'Agua',
          'Ralentiza · Salpica al caminar',
          '#38BDF8'
        );
      } else if (onIce) {
        triggerHazardBrief(
          'ice',
          '❄️',
          'Hielo',
          'Desliza con inercia al girar o frenar',
          '#BAE6FD'
        );
      } else if (Math.abs(windPushX) > 1 || Math.abs(windPushY) > 1) {
        triggerHazardBrief(
          'wind',
          '💨',
          'Túnel de Viento',
          'Corriente direccional · Impulsa o desvía el paso',
          '#5EEAD4'
        );
      }

      rs.playerTerrainStatus = {
        wet: inWater,
        sinking: inQuicksand && p.quicksandTimer >= 0.5,
        sinkingPct:
          inQuicksand && p.quicksandTimer >= 0.5
            ? Math.min(100, Math.round(((p.quicksandTimer - 0.5) / 1.5) * 100))
            : 0,
        burning: inLava || p.lavaBurnTimer > 0,
        slidingIce: onIce,
      };

      const waveRatio = Math.max(0, Math.min(1, (rs.room - 1) / 99));
      const tRoom = Math.max(0, rs.room - 1);

      // 1b. Periodic Falling Meteorites on Selected Waves (always 2.0-3.0s ground warning first)
      const isBossWave = isTorre ? rs.room % 5 === 0 : isTowerBossWave(rs.room);
      const isRespiteWave = isTorre ? false : isTowerRespiteWave(rs.room);
      const activePact = RISK_PACT_MAP[rs.riskPact] || RISK_PACT_MAP.normal;
      const meteorWaveActive =
        !isRespiteWave &&
        (waveMod.hasMeteors ||
          activePact.extraMeteors ||
          Boolean(rs.activeRoomPath?.forceMeteors) ||
          (!isTorre && rs.room >= 4 && rs.room % 4 === 0) ||
          (isBossWave && rs.room >= 20));

      if (
        meteorWaveActive &&
        rs.enemies.length > 0 &&
        !rs.portalOpen &&
        rs.meteorCooldown <= 0 &&
        rs.meteorStrikes.length < 2
      ) {
        const dropCount = isBossWave || rs.room >= 30 ? 2 : 1;
        for (let m = 0; m < dropCount; m += 1) {
          if (rs.meteorStrikes.length >= 2) break;
          let mx = Math.max(
            WALL_PAD + 46,
            Math.min(ARENA_W - WALL_PAD - 46, p.x + (Math.random() - 0.5) * 180)
          );
          let my = Math.max(
            WALL_TOP + 54,
            Math.min(ARENA_H - WALL_PAD - 48, p.y + (Math.random() - 0.5) * 170)
          );
          for (const obs of rs.obstacles) {
            if (!isSolidObstacle(obs)) continue;
            const res = circleRectResolve(mx, my, 24, obs, rs.animTime);
            mx = res.x;
            my = res.y;
          }
          const refAtk =
            rs.enemies[0]?.atk ||
            Math.round(11 + tRoom * 0.92 + Math.pow(tRoom, 1.08) * 0.32);
          const meteorDmg = Math.max(11, Math.round(refAtk * 1.12));
          const fallDuration = 2.3 + Math.random() * 0.45;
          rs.meteorStrikes.push({
            id: nextEnemyIdRef.current++,
            x: mx,
            y: my,
            r: 38,
            timer: fallDuration,
            maxTimer: fallDuration,
            damage: meteorDmg,
            color: '#F97316',
          });
        }
        rs.meteorCooldown = isBossWave ? 3.8 : 4.2;
      }

      if (rs.meteorStrikes.length > 0) {
        const activeMeteors: ArenaHazardTelegraph[] = [];
        for (const st of rs.meteorStrikes) {
          st.timer -= enemyDt;
          if (st.timer <= 0) {
            spawnParticles(st.x, st.y, '#F97316', 16, 155);
            spawnParticles(st.x, st.y, '#FACC15', 8, 105);
            rs.shakeTimer = Math.max(rs.shakeTimer, 0.14);
            playRoomTowerSound('lava', actorMeta);
            if (Math.hypot(p.x - st.x, p.y - st.y) <= st.r + PLAYER_RADIUS * 0.5) {
              damagePlayer(st.damage, false, '☄️ METEORO');
            }
            const splashEnemyDmg = Math.max(10, Math.round(p.baseDmg * 1.25));
            for (const e of rs.enemies) {
              if (e.hp > 0 && Math.hypot(e.x - st.x, e.y - st.y) <= st.r + e.radius * 0.4) {
                e.hp = Math.max(0, e.hp - splashEnemyDmg);
                e.hitFlashTimer = 0.14;
                rs.floats.push({
                  x: e.x,
                  y: e.y - e.radius - 8,
                  text: `☄️ ${splashEnemyDmg}`,
                  color: '#FB923C',
                  life: 0.6,
                });
              }
            }
          } else {
            activeMeteors.push(st);
          }
        }
        rs.meteorStrikes = activeMeteors;
      }

      // 1c. Aura Pulse Upgrade
      if (p.auraPulseLevel > 0 && rs.enemies.length > 0) {
        p.auraPulseTimer -= dt;
        if (p.auraPulseTimer <= 0) {
          p.auraPulseTimer = 3.5;
          const pulseDmg = Math.max(
            8,
            Math.round(p.baseDmg * p.damageMult * (0.42 + p.auraPulseLevel * 0.24))
          );
          for (const e of rs.enemies) {
            const dx = e.x - p.x;
            const dy = e.y - p.y;
            const d = Math.hypot(dx, dy);
            if (d <= 98) {
              e.hp = Math.max(0, e.hp - pulseDmg);
              e.hitFlashTimer = 0.16;
              if (d > 1) {
                const pushSpd = e.behavior === 'boss' ? 42 : 210;
                e.recoilVx = (e.recoilVx || 0) + (dx / d) * pushSpd;
                e.recoilVy = (e.recoilVy || 0) + (dy / d) * pushSpd;
                if (e.behavior !== 'boss') {
                  e.staggerTimer = Math.max(e.staggerTimer || 0, 0.2);
                }
              }
              rs.floats.push({
                x: e.x,
                y: e.y - e.radius - 6,
                text: `💫 ${pulseDmg}`,
                color: '#A855F7',
                life: 0.55,
              });
            }
          }
          spawnParticles(p.x, p.y, '#8B5CF6', 8, 95);
        }
      }

      // 2. Manual Sight-Cone Reference + Hold-to-Burst for Ataque 1 (Zero auto-fire)
      const nearestEnemy = findConeTargetEnemy(p, rs.enemies);
      p.attackTimer = Math.max(0, p.attackTimer - dt);
      if (
        basicHoldRef.current.active &&
        rs.enemies.length > 0 &&
        !p.isChargingKi &&
        !rs.clash.active &&
        rs.transformTimer <= 0 &&
        rs.finisherTimer <= 0 &&
        p.manualAttackCooldown <= 0
      ) {
        triggerManualBasicAttack();
      }

      // 2b. Autonomous 3D Companion Pet AI (Lava avoidance + Boss/Threat Targeting + Overdrive)
      const activePet = equippedPetRef.current;
      const petRt = petStateRef.current;
      if (petRt.castFlashTimer > 0) {
        petRt.castFlashTimer = Math.max(0, petRt.castFlashTimer - dt);
      }
      if (petRt.shockwaveTimer > 0) {
        petRt.shockwaveTimer = Math.max(0, petRt.shockwaveTimer - dt);
      }

      if (activePet) {
        const petOverdrive = hasTempBuff('pet_overdrive_boost');
        petRt.angle += dt * activePet.orbitSpeed * (petOverdrive ? 1.25 : 1);
        let targetPetX = p.x + Math.cos(petRt.angle) * activePet.orbitRadius;
        let targetPetY = p.y + Math.sin(petRt.angle) * activePet.orbitRadius * 0.7;
        for (const obs of rs.obstacles) {
          if (obs.kind !== 'lava') continue;
          if (pointInRect(targetPetX, targetPetY, obs, 14, rs.animTime)) {
            const safeAng = Math.atan2(p.y - (obs.y + obs.h / 2), p.x - (obs.x + obs.w / 2));
            targetPetX = p.x + Math.cos(safeAng) * (activePet.orbitRadius * 0.65);
            targetPetY = p.y + Math.sin(safeAng) * (activePet.orbitRadius * 0.65);
            break;
          }
        }
        targetPetX = Math.max(WALL_PAD + 14, Math.min(ARENA_W - WALL_PAD - 14, targetPetX));
        targetPetY = Math.max(WALL_TOP + 14, Math.min(ARENA_H - WALL_PAD - 14, targetPetY));
        const followRate = Math.min(1, dt * 11.5);
        petRt.x += (targetPetX - petRt.x) * followRate;
        petRt.y += (targetPetY - petRt.y) * followRate;

        const petTarget =
          rs.enemies.find((e) => e.behavior === 'boss' && e.hp > 0) || nearestEnemy;

        if (rs.enemies.length > 0) {
          const petBeastCombo = activeSynSet.has('syn_vinculo_bestial');
          const petMastery = equippedPetMasteryRef.current;
          const masteryPowerMult = 1 + petMastery.powerBonusPct / 100;
          const masteryCdMult = Math.max(0.75, 1 - petMastery.cooldownReductionPct / 100);
          const petPowerMult =
            (1 + p.petPowerBonus) *
            (petBeastCombo ? 1.22 : 1) *
            masteryPowerMult *
            (petOverdrive ? 1.4 : 1);
          const petCd =
            activePet.cooldownSec *
            p.petCooldownMult *
            masteryCdMult *
            (petOverdrive ? 0.65 : 1);
          petRt.cooldownTimer -= dt;
          if (petRt.cooldownTimer <= 0) {
            if (petBeastCombo && p.hp > 0 && p.hp < p.maxHp) {
              p.hp = Math.min(p.maxHp, p.hp + 2);
            }
            if (activePet.abilityKind === 'projectile' && petTarget) {
              petRt.cooldownTimer = petCd;
              petRt.castFlashTimer = 0.24;
              const baseAng = Math.atan2(petTarget.y - petRt.y, petTarget.x - petRt.x);
              const shotCount = activePet.shotCount || (activePet.id === 'pet_drago_orb' ? 2 : 1);
              const pierceCount = activePet.pierceCount ?? (activePet.id === 'pet_ignisaur' ? 1 : 0);
              const petDmg = Math.max(
                7,
                Math.round(p.baseDmg * p.damageMult * activePet.powerFactor * petPowerMult)
              );
              const projStyle: ProjectileVisualStyle =
                activePet.elementEffect === 'shock'
                  ? 'lightning_spear'
                  : activePet.elementEffect === 'burn'
                  ? 'flame_arc'
                  : 'meteor_orb';
              for (let s = 0; s < shotCount; s += 1) {
                const ang = baseAng + (s - (shotCount - 1) / 2) * 0.14;
                rs.projectiles.push({
                  fromPlayer: true,
                  fromPet: true,
                  elementEffect: activePet.elementEffect,
                  x: petRt.x,
                  y: petRt.y,
                  vx: Math.cos(ang) * 395,
                  vy: Math.sin(ang) * 395,
                  radius: 5.2,
                  damage: petDmg,
                  style: projStyle,
                  color: activePet.accentColor,
                  coreColor: activePet.secondaryColor,
                  pierceLeft: pierceCount,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  life: 2.0,
                });
              }
              spawnParticles(petRt.x, petRt.y, activePet.accentColor, 5, 85);
              playRoomTowerSound('pet');
            } else if (activePet.abilityKind === 'shockwave') {
              const closeEnemy = rs.enemies.some(
                (e) => Math.hypot(e.x - p.x, e.y - p.y) <= 165
              );
              if (closeEnemy || activePet.id === 'pet_hydra_orb' || activePet.id === 'pet_mewpsy') {
                petRt.cooldownTimer = petCd;
                petRt.castFlashTimer = 0.3;
                petRt.shockwaveTimer = 0.4;
                petRt.shockwaveX = petRt.x;
                petRt.shockwaveY = petRt.y;

                const waveDmg = Math.max(
                  10,
                  Math.round(p.baseDmg * p.damageMult * activePet.powerFactor * petPowerMult)
                );
                for (const e of rs.enemies) {
                  const dx = e.x - petRt.x;
                  const dy = e.y - petRt.y;
                  const d = Math.hypot(dx, dy);
                  if (d <= 128) {
                    e.hp = Math.max(0, e.hp - waveDmg);
                    e.hitFlashTimer = 0.14;
                    applyElementalToEnemy(
                      e,
                      activePet.elementEffect,
                      false,
                      waveDmg,
                      activeSynSet,
                      elemMult
                    );
                    if (d > 1) {
                      const pushSpd = e.behavior === 'boss' ? 36 : 165;
                      e.recoilVx = (e.recoilVx || 0) + (dx / d) * pushSpd;
                      e.recoilVy = (e.recoilVy || 0) + (dy / d) * pushSpd;
                    }
                    rs.floats.push({
                      x: e.x,
                      y: e.y - e.radius - 6,
                      text: `🐾 ${waveDmg}`,
                      color: activePet.accentColor,
                      life: 0.6,
                    });
                  }
                }
                if (
                  (activePet.id === 'pet_hydra_orb' || activePet.id === 'pet_mewpsy') &&
                  petTarget
                ) {
                  const ang = Math.atan2(petTarget.y - petRt.y, petTarget.x - petRt.x);
                  rs.projectiles.push({
                    fromPlayer: true,
                    fromPet: true,
                    elementEffect: activePet.elementEffect,
                    x: petRt.x,
                    y: petRt.y,
                    vx: Math.cos(ang) * 380,
                    vy: Math.sin(ang) * 380,
                    radius: 6,
                    damage: Math.round(waveDmg * 0.65),
                    style: 'meteor_orb',
                    color: activePet.accentColor,
                    coreColor: activePet.secondaryColor,
                    pierceLeft: 0,
                    bounceLeft: 0,
                    hitEnemyIds: new Set(),
                    life: 2.0,
                  });
                }
                spawnParticles(petRt.x, petRt.y, activePet.accentColor, 10, 120);
                playRoomTowerSound('pet');
              } else {
                petRt.cooldownTimer = 0.3;
              }
            } else if (activePet.abilityKind === 'shield_pulse') {
              petRt.cooldownTimer = petCd;
              petRt.castFlashTimer = 0.3;
              petRt.shockwaveTimer = 0.42;
              petRt.shockwaveX = p.x;
              petRt.shockwaveY = p.y;

              const healAmt = Math.max(
                5,
                Math.round(p.maxHp * activePet.powerFactor * petPowerMult * 0.85)
              );
              p.hp = Math.min(p.maxHp, p.hp + healAmt);
              const maxShields = Math.max(1, Math.min(2, p.shieldPerRoomCap + 1));
              if (p.shieldCharges < maxShields) {
                p.shieldCharges += 1;
              }
              rs.floats.push({
                x: p.x,
                y: p.y - 26,
                text: `🐾 +${healAmt} HP 🛡️`,
                color: '#38BDF8',
                life: 0.85,
              });
              spawnParticles(p.x, p.y, '#38BDF8', 10, 110);
              playRoomTowerSound('pet');
            } else if (activePet.abilityKind === 'tactical_aura') {
              petRt.cooldownTimer = petCd;
              petRt.castFlashTimer = 0.28;
              petRt.shockwaveTimer = 0.38;
              petRt.shockwaveX = p.x;
              petRt.shockwaveY = p.y;
              p.tacticalBuffTimer = 2.6;
              p.dashCooldown = Math.max(0, p.dashCooldown - 0.55);

              if (petTarget) {
                const ang = Math.atan2(petTarget.y - petRt.y, petTarget.x - petRt.x);
                const tacDmg = Math.max(
                  9,
                  Math.round(p.baseDmg * p.damageMult * activePet.powerFactor * petPowerMult)
                );
                rs.projectiles.push({
                  fromPlayer: true,
                  fromPet: true,
                  elementEffect: activePet.elementEffect,
                  x: petRt.x,
                  y: petRt.y,
                  vx: Math.cos(ang) * 405,
                  vy: Math.sin(ang) * 405,
                  radius: 5.5,
                  damage: tacDmg,
                  style: 'ki_beam',
                  color: activePet.accentColor,
                  coreColor: activePet.secondaryColor,
                  pierceLeft: 0,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  life: 2.0,
                });
              }
              rs.floats.push({
                x: p.x,
                y: p.y - 26,
                text: '🐾 +VELOCIDAD',
                color: activePet.accentColor,
                life: 0.75,
              });
              spawnParticles(p.x, p.y, activePet.accentColor, 8, 105);
              playRoomTowerSound('pet');
            }
          }
        }
      }

      // 2c. Collectible 3D Berries Physics, Magnet Pull & Pickup (HP + Evolution Ki + Fruits — NEVER Ultimate)
      if (rs.berries.length > 0) {
        const maxChB = Math.max(0, activeStageRef.current.char.stages.length - 1);
        const stepCapB = getSteppedPhaseCapForWave(rs.room, maxChB);
        const nextBerries: RoomBerry[] = [];
        for (const b of rs.berries) {
          b.life -= dt;
          if (b.life <= 0) continue;
          b.x = Math.max(WALL_PAD + 14, Math.min(ARENA_W - WALL_PAD - 14, b.x + b.vx * dt));
          b.y = Math.max(WALL_TOP + 16, Math.min(ARENA_H - WALL_PAD - 16, b.y + b.vy * dt));
          b.vx *= Math.pow(0.06, dt);
          b.vy *= Math.pow(0.06, dt);
          b.vz -= 360 * dt;
          b.z += b.vz * dt;
          if (b.z < 0) {
            b.z = 0;
            b.vz = Math.abs(b.vz) > 35 ? Math.abs(b.vz) * 0.45 : 0;
          }

          const bDx = p.x - b.x;
          const bDy = p.y - b.y;
          const bDist = Math.hypot(bDx, bDy);
          if ((bDist <= 95 || rs.enemies.length === 0) && bDist > 1) {
            const pullSpd = rs.enemies.length === 0 ? 290 : 210;
            b.x += (bDx / bDist) * pullSpd * dt;
            b.y += (bDy / bDist) * pullSpd * dt;
          }
          if (bDist <= 42) {
            b.absorbedScale = Math.max(0.25, b.absorbedScale - dt * 5.2);
          } else if (b.absorbedScale < 1) {
            b.absorbedScale = Math.min(1, b.absorbedScale + dt * 3.0);
          }
          const postDist = Math.hypot(p.x - b.x, p.y - b.y);
          if (postDist <= 20 || (postDist <= 28 && b.absorbedScale <= 0.35)) {
            const healAmt = Math.max(8, Math.round(p.maxHp * b.healPct));
            p.hp = Math.min(p.maxHp, p.hp + healAmt);
            rs.runSecondaryEarned += b.fruitBonus;
            if (isTorre || rs.stageIndex < maxChB) {
              rs.evolutionKi = Math.min(100, rs.evolutionKi + b.kiGain);
              if (
                rs.evolutionKi >= 100 &&
                (rs.stageIndex < stepCapB || (isTorre && rs.room >= 90 && rs.stageIndex >= maxChB))
              ) {
                rs.evolutionReady = true;
              }
            }
            playRoomTowerSound('berry_pickup');
            triggerCombatHaptic(14);
            spawnParticles(b.x, b.y, b.glowColor || '#FACC15', 8, 110);
            rs.floats.push({
              x: b.x,
              y: b.y - 18,
              text: `🍇 +${healAmt} HP · +${b.kiGain}% Evo`,
              color: '#34D399',
              life: 0.85,
              vy: 28,
            });
            continue;
          }
          nextBerries.push(b);
        }
        rs.berries = nextBerries;
      }

      // 3. Enemies & Bosses (Smooth Scaling + Telegraphed Shots + Anti-Stacking + Anti-Corner Pin)
      let activeEnemyProjCount = 0;
      for (let pi = 0; pi < rs.projectiles.length; pi += 1) {
        if (!rs.projectiles[pi].fromPlayer) activeEnemyProjCount += 1;
      }

      for (const e of rs.enemies) {
        if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
        if (e.attackAnimTimer > 0) e.attackAnimTimer = Math.max(0, e.attackAnimTimer - enemyDt);
        if ((e.staggerTimer || 0) > 0) e.staggerTimer = Math.max(0, (e.staggerTimer || 0) - dt);
        if ((e.hazardBurnTimer || 0) > 0) e.hazardBurnTimer = Math.max(0, (e.hazardBurnTimer || 0) - enemyDt);
        if ((e.terrainVfxCooldown || 0) > 0) e.terrainVfxCooldown = Math.max(0, (e.terrainVfxCooldown || 0) - enemyDt);

        if (e.recoilVx || e.recoilVy) {
          const decay = Math.pow(0.008, dt);
          e.recoilVx = Math.abs(e.recoilVx || 0) < 3 ? 0 : (e.recoilVx || 0) * decay;
          e.recoilVy = Math.abs(e.recoilVy || 0) < 3 ? 0 : (e.recoilVy || 0) * decay;
        }

        if (e.burnTimer > 0) {
          e.burnTimer = Math.max(0, e.burnTimer - enemyDt);
          e.hp = Math.max(0, e.hp - e.burnDps * enemyDt);
          if (Math.random() < 0.18) spawnParticles(e.x, e.y - 6, '#F97316', 1, 35);
        }
        if (e.chillTimer > 0) {
          e.chillTimer = Math.max(0, e.chillTimer - enemyDt);
        }
        if (e.poisonTimer > 0) {
          e.poisonTimer = Math.max(0, e.poisonTimer - enemyDt);
          e.hp = Math.max(0, e.hp - e.poisonDps * Math.max(1, e.poisonStacks) * enemyDt);
          if (Math.random() < 0.16) spawnParticles(e.x, e.y - 6, '#A855F7', 1, 32);
          if (e.poisonTimer <= 0) e.poisonStacks = 0;
        }
        if (e.hp <= 0) continue;

        // Interactive arena terrain & obstacle effects for enemies
        let enemyTerrainSpeedMult = 1;
        let enemyWindX = 0;
        let enemyWindY = 0;
        let enemyOnIce = false;
        for (const obs of rs.obstacles) {
          if (obs.kind === 'water' && pointInRect(e.x, e.y, obs, 2, rs.animTime)) {
            enemyTerrainSpeedMult = Math.min(enemyTerrainSpeedMult, e.behavior === 'boss' ? 0.92 : 0.8);
            if ((e.terrainVfxCooldown || 0) <= 0 && Math.hypot(e.vx, e.vy) > 18) {
              rs.terrainContacts.push({ kind: 'water', x: e.x, y: e.y, color: '#38BDF8' });
              e.terrainVfxCooldown = 0.42;
            }
          } else if (obs.kind === 'quicksand' && pointInRect(e.x, e.y, obs, 2, rs.animTime)) {
            enemyTerrainSpeedMult = Math.min(enemyTerrainSpeedMult, e.behavior === 'boss' ? 0.9 : 0.78);
            if ((e.terrainVfxCooldown || 0) <= 0 && Math.hypot(e.vx, e.vy) > 16) {
              rs.terrainContacts.push({ kind: 'quicksand', x: e.x, y: e.y, color: '#F59E0B' });
              e.terrainVfxCooldown = 0.48;
            }
          } else if (obs.kind === 'wind' && pointInRect(e.x, e.y, obs, 2, rs.animTime)) {
            enemyWindX += (obs.windDirX ?? 0) * (e.behavior === 'boss' ? 45 : 108);
            enemyWindY += (obs.windDirY ?? -1) * (e.behavior === 'boss' ? 45 : 108);
          } else if (obs.kind === 'ice' && pointInRect(e.x, e.y, obs, 2, rs.animTime)) {
            enemyOnIce = true;
          } else if (obs.kind === 'lava') {
            const rimHit = circleRectResolve(e.x, e.y, e.radius + 3, obs, rs.animTime);
            if (rimHit.hit && (e.hazardBurnTimer || 0) <= 0) {
              e.hazardBurnTimer = 0.9;
              const burnDmg = Math.max(4, Math.round(e.maxHp * 0.035));
              e.hp = Math.max(0, e.hp - burnDmg);
              e.hitFlashTimer = Math.max(e.hitFlashTimer, 0.14);
              const outDx = rimHit.x - e.x;
              const outDy = rimHit.y - e.y;
              const outLen = Math.hypot(outDx, outDy);
              if (outLen > 0.01 && e.behavior !== 'boss') {
                e.recoilVx = (e.recoilVx || 0) + (outDx / outLen) * 140;
                e.recoilVy = (e.recoilVy || 0) + (outDy / outLen) * 140;
              }
              rs.terrainContacts.push({ kind: 'lava', x: e.x, y: e.y, color: '#F97316' });
              rs.floats.push({
                x: e.x,
                y: e.y - e.radius - 8,
                text: `🌋 ${burnDmg}`,
                color: '#FB923C',
                life: 0.62,
              });
            }
          } else if (obs.kind === 'shock' && pointInRect(e.x, e.y, obs, 2, rs.animTime)) {
            const padState = rs.shockPads.find((sp) => sp.id === obs.id);
            if (padState?.discharging && (e.hazardBurnTimer || 0) <= 0) {
              e.hazardBurnTimer = 1.0;
              const zapDmg = Math.max(5, Math.round(e.maxHp * 0.045));
              e.hp = Math.max(0, e.hp - zapDmg);
              e.hitFlashTimer = 0.2;
              e.staggerTimer = Math.max(e.staggerTimer || 0, e.behavior === 'boss' ? 0.16 : 0.36);
              if (e.behavior !== 'boss' && e.telegraphKind !== 'none') {
                e.telegraphKind = 'none';
                e.aoePoints = [];
              }
              rs.terrainContacts.push({ kind: 'shock', x: e.x, y: e.y, color: '#38BDF8' });
              rs.floats.push({
                x: e.x,
                y: e.y - e.radius - 8,
                text: `⚡ ${zapDmg}`,
                color: '#38BDF8',
                life: 0.66,
              });
            }
          }
        }
        if (e.hp <= 0) continue;

        const chillMult =
          (e.chillTimer > 0 ? (p.chillLevel >= 2 ? 0.65 : 0.76) : 1.0) * enemyTerrainSpeedMult;

        const toPlayerX = p.x - e.x;
        const toPlayerY = p.y - e.y;
        const distToPlayer = Math.max(1, Math.hypot(toPlayerX, toPlayerY));
        const dirX = toPlayerX / distToPlayer;
        const dirY = toPlayerY / distToPlayer;
        e.facingAngle = Math.atan2(dirY, dirX);

        if (e.behavior === 'boss') {
          const curPhaseLv = e.bossPhaseLevel ?? (e.bossPhase2Triggered ? 1 : 0);
          if (curPhaseLv < 1 && e.hp <= e.maxHp * 0.6) {
            e.bossPhaseLevel = 1;
            e.bossPhase2Triggered = true;
            rs.bannerText = `⚡ ${e.name} Fase 2 · ${e.signature.moveName}`;
            rs.bannerTimer = 1.65;
            rs.shakeTimer = 0.28;
            spawnParticles(e.x, e.y, '#EF4444', 20, 185);
            playRoomTowerSound('boss_phase2', { charId: e.charId, anime: e.anime });
          } else if (curPhaseLv < 2 && e.hp <= e.maxHp * 0.3) {
            e.bossPhaseLevel = 2;
            e.bossPhase2Triggered = true;
            e.actionTimer = Math.min(e.actionTimer, 0.35);
            rs.bannerText = `🔥 ${e.name} · ¡FURIA FINAL! · ${e.signature.moveName}`;
            rs.bannerTimer = 1.9;
            rs.shakeTimer = 0.34;
            spawnParticles(e.x, e.y, '#F97316', 24, 210);
            playRoomTowerSound('boss_phase2', { charId: e.charId, anime: e.anime });
          }
        }

        if (e.sweepHitCooldown > 0) e.sweepHitCooldown = Math.max(0, e.sweepHitCooldown - enemyDt);

        if ((e.staggerTimer || 0) > 0) {
          e.vx *= 0.85;
          e.vy *= 0.85;
        } else if (e.punishTimer > 0) {
          e.punishTimer = Math.max(0, e.punishTimer - enemyDt);
          e.vx *= 0.8;
          e.vy *= 0.8;
        } else if (e.sweepActiveTimer > 0) {
          e.sweepActiveTimer = Math.max(0, e.sweepActiveTimer - enemyDt);
          e.vx *= 0.78;
          e.vy *= 0.78;
          const sweepProg = 1 - e.sweepActiveTimer / Math.max(0.1, e.sweepMaxTimer);
          const curAng = e.sweepAngle + (e.sweepEndAngle - e.sweepAngle) * sweepProg;
          e.facingAngle = curAng;
          const beamDist = rayClipToSolidObstacles(e.x, e.y, curAng, 380, rs.obstacles, rs.animTime);
          const beamEndX = e.x + Math.cos(curAng) * beamDist;
          const beamEndY = e.y + Math.sin(curAng) * beamDist;
          if (beamDist < 378 && Math.random() < 0.35) {
            spawnParticles(beamEndX, beamEndY, '#38BDF8', 2, 75);
          } else if (Math.random() < 0.45) {
            spawnParticles(
              e.x + Math.cos(curAng) * Math.min(140, beamDist * 0.55),
              e.y + Math.sin(curAng) * Math.min(140, beamDist * 0.55),
              e.signature.primaryColor,
              1,
              65
            );
          }
          if (
            p.dashTimer <= 0 &&
            e.sweepHitCooldown <= 0 &&
            distPointToRaySegment(p.x, p.y, e.x, e.y, beamEndX, beamEndY) <=
              PLAYER_RADIUS + 11
          ) {
            e.sweepHitCooldown = 0.48;
            damagePlayer(Math.round(e.atk * 1.1), false, '⚡ BARRIDO');
          }
          if (e.sweepActiveTimer <= 0) {
            const isPhase3 = (e.bossPhaseLevel || 0) >= 2;
            e.punishTimer = isPhase3 ? 0.85 : e.bossPhase2Triggered ? 0.96 : 1.05;
            e.actionTimer = Math.max(
              BOSS_MIN_ACTION_CD,
              isPhase3 ? 0.88 : e.bossPhase2Triggered ? 1.04 : 1.35
            );
            rs.floats.push({
              x: e.x,
              y: e.y - e.radius - 12,
              text: '💥 ¡CASTIGA!',
              color: '#2DD4BF',
              life: 0.85,
            });
          }
        } else if (e.telegraphKind !== 'none') {
          e.telegraphTimer -= enemyDt;
          if (e.telegraphTimer <= 0) {
            e.attackAnimTimer = 0.22;
            const sig = e.signature;
            const isPhase3 = (e.bossPhaseLevel || 0) >= 2;
            if (e.telegraphKind === 'sweep_beam') {
              e.sweepMaxTimer = isPhase3 ? 0.76 : e.bossPhase2Triggered ? 0.85 : 0.94;
              e.sweepActiveTimer = e.sweepMaxTimer;
              e.sweepHitCooldown = 0;
              playRoomTowerSound('boss_phase2', {
                charId: e.charId,
                anime: e.anime,
                skillName: sig.moveName,
              });
            } else if (e.telegraphKind === 'meteor_combo') {
              const comboDrops = (e.bossPhaseLevel || 0) >= 2 ? 3 : e.bossPhase2Triggered ? 3 : 2;
              for (let m = 0; m < comboDrops; m += 1) {
                if (rs.meteorStrikes.length >= 3) break;
                const offsetAng = (Math.PI * 2 * m) / comboDrops + Math.random() * 0.6;
                const spreadR = m === 0 ? 18 : 72;
                let mx = Math.max(
                  WALL_PAD + 46,
                  Math.min(ARENA_W - WALL_PAD - 46, p.x + Math.cos(offsetAng) * spreadR)
                );
                let my = Math.max(
                  WALL_TOP + 54,
                  Math.min(ARENA_H - WALL_PAD - 48, p.y + Math.sin(offsetAng) * spreadR)
                );
                for (const obs of rs.obstacles) {
                  if (!isSolidObstacle(obs)) continue;
                  const res = circleRectResolve(mx, my, 24, obs, rs.animTime);
                  mx = res.x;
                  my = res.y;
                }
                const fallDuration = 2.35 + Math.random() * 0.45;
                rs.meteorStrikes.push({
                  id: nextEnemyIdRef.current++,
                  x: mx,
                  y: my,
                  r: 38,
                  timer: fallDuration,
                  maxTimer: fallDuration,
                  damage: Math.max(11, Math.round(e.atk * 1.1)),
                  color: '#F97316',
                });
              }
              const ringCount = (e.bossPhaseLevel || 0) >= 2 ? 10 : e.bossPhase2Triggered ? 8 : 6;
              const ringBase = Math.atan2(p.y - e.y, p.x - e.x);
              const ringSpd = Math.min(ENEMY_MAX_PROJ_SPEED, 178 * theme.projSpeedMult);
              for (let k = 0; k < ringCount; k += 1) {
                const a = ringBase + (Math.PI * 2 * k) / ringCount;
                const isBossMainShot = e.behavior === 'boss' && k === 0;
                rs.projectiles.push({
                  fromPlayer: false,
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(a) * ringSpd,
                  vy: Math.sin(a) * ringSpd,
                  radius: isBossMainShot ? 10.2 : 6.2,
                  damage: isBossMainShot ? Math.round(e.atk * 1.15) : e.atk,
                  style: 'meteor_orb',
                  color: '#F97316',
                  coreColor: '#FDE047',
                  pierceLeft: 0,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  isBossHeavy: isBossMainShot,
                  isEliteShot: !isBossMainShot && (e.behavior === 'boss' || Boolean(e.isElite)),
                  isBreakable: e.behavior !== 'boss' && !e.isElite,
                  life: 3.4,
                });
                activeEnemyProjCount += 1;
              }
              playRoomTowerSound('shot', {
                charId: e.charId,
                anime: e.anime,
                skillName: sig.moveName,
              });
              e.punishTimer = isPhase3 ? 0.82 : 0.92;
              e.actionTimer = Math.max(
                BOSS_MIN_ACTION_CD,
                isPhase3 ? 0.92 : e.bossPhase2Triggered ? 1.06 : 1.35
              );
            } else if (e.telegraphKind === 'dash_strike') {
              const ang = Math.atan2(e.targetY - e.y, e.targetX - e.x);
              const dashSpd = (e.behavior === 'boss' ? (isPhase3 ? 328 : 308) : 265) * chillMult;
              e.vx = Math.cos(ang) * dashSpd;
              e.vy = Math.sin(ang) * dashSpd;
              if (
                e.behavior === 'dasher' &&
                rs.room >= 18 &&
                activeEnemyProjCount < MAX_ENEMY_PROJECTILES_ON_SCREEN
              ) {
                const sparkAngles = rs.room >= 55 ? [-0.28, 0, 0.28] : [-0.26, 0.26];
                const spdSpark = Math.min(
                  ENEMY_MAX_PROJ_SPEED,
                  (165 + waveRatio * 68) * theme.projSpeedMult
                );
                for (const dAng of sparkAngles) {
                  const a = ang + dAng;
                  rs.projectiles.push({
                    fromPlayer: false,
                    x: e.x,
                    y: e.y,
                    vx: Math.cos(a) * spdSpark,
                    vy: Math.sin(a) * spdSpark,
                    radius: 4.8,
                    damage: Math.round(e.atk * 0.72),
                    style: sig.style,
                    color: sig.primaryColor,
                    coreColor: sig.secondaryColor,
                    pierceLeft: 0,
                    bounceLeft: 0,
                    hitEnemyIds: new Set(),
                    isEliteShot: Boolean(e.isElite),
                    isBreakable: !e.isElite,
                    life: 2.6,
                  });
                  activeEnemyProjCount += 1;
                }
              }
              if (e.behavior === 'boss') {
                e.punishTimer = isPhase3 ? 0.66 : 0.75;
              }
              e.actionTimer =
                e.behavior === 'boss'
                  ? Math.max(BOSS_MIN_ACTION_CD, isPhase3 ? 0.78 : e.bossPhase2Triggered ? 0.92 : 1.12)
                  : e.isEnemyPet
                  ? isTorre
                    ? 1.48
                    : 1.85
                  : Math.max(ENEMY_MIN_ACTION_CD + 0.14, 1.54 - waveRatio * 0.5);
            } else if (e.telegraphKind === 'beam_line') {
              const baseAng = Math.atan2(e.targetY - e.y, e.targetX - e.x);
              const burstCount =
                e.behavior === 'boss'
                  ? isPhase3
                    ? 6
                    : e.bossPhase2Triggered
                    ? 5
                    : 3
                  : e.shooterShots || 1;
              const spreadGap =
                e.behavior === 'boss'
                  ? isPhase3
                    ? 0.14
                    : 0.16
                  : e.isEnemyPet
                  ? 0.2
                  : burstCount === 2
                  ? 0.26
                  : 0.24;
              const spd = Math.min(
                ENEMY_MAX_PROJ_SPEED,
                (e.behavior === 'boss' ? (isPhase3 ? 242 : 226) : e.isEnemyPet ? 222 : 182 + waveRatio * 74) *
                  theme.projSpeedMult
              );
              for (let b = 0; b < burstCount; b += 1) {
                const a = baseAng + (b - (burstCount - 1) / 2) * spreadGap;
                const isBossCenter = e.behavior === 'boss' && b === Math.floor(burstCount / 2);
                rs.projectiles.push({
                  fromPlayer: false,
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(a) * spd,
                  vy: Math.sin(a) * spd,
                  radius: isBossCenter ? 10.5 : e.behavior === 'boss' ? 7.2 : e.isEnemyPet ? 4.8 : 5.6,
                  damage: burstCount >= 3 && e.behavior !== 'boss' ? Math.round(e.atk * 0.88) : e.atk,
                  style: sig.style,
                  color: sig.primaryColor,
                  coreColor: sig.secondaryColor,
                  pierceLeft: 0,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  isBossHeavy: isBossCenter,
                  isEliteShot: !isBossCenter && (e.behavior === 'boss' || Boolean(e.isElite)),
                  isBreakable: e.behavior !== 'boss' && !e.isElite,
                  life: 3.4,
                });
                activeEnemyProjCount += 1;
              }
              playRoomTowerSound('shot', {
                charId: e.charId,
                anime: e.anime,
                skillName: sig.moveName,
              });
              if (e.behavior === 'boss') {
                e.punishTimer = isPhase3 ? 0.64 : 0.72;
              }
              e.actionTimer =
                e.behavior === 'boss'
                  ? Math.max(BOSS_MIN_ACTION_CD, isPhase3 ? 0.82 : e.bossPhase2Triggered ? 0.94 : 1.15)
                  : e.isEnemyPet
                  ? isTorre
                    ? 1.42
                    : 1.76
                  : Math.max(ENEMY_MIN_ACTION_CD + 0.08, 1.48 - waveRatio * 0.5);
            } else if (e.telegraphKind === 'radial_orbs' || e.telegraphKind === 'slash_fan') {
              const isFan = e.telegraphKind === 'slash_fan';
              const count = isFan
                ? isPhase3
                  ? 7
                  : e.bossPhase2Triggered
                  ? 6
                  : 5
                : isPhase3
                ? 10
                : e.bossPhase2Triggered
                ? 8
                : 6;
              const baseAng = Math.atan2(e.targetY - e.y, e.targetX - e.x);
              const spd = Math.min(
                ENEMY_MAX_PROJ_SPEED,
                (isPhase3 ? 218 : e.bossPhase2Triggered ? 198 : 182) * theme.projSpeedMult
              );
              for (let k = 0; k < count; k += 1) {
                const a = isFan
                  ? baseAng + (k - (count - 1) / 2) * 0.22
                  : baseAng + (Math.PI * 2 * k) / count;
                const isBossCenter =
                  e.behavior === 'boss' && k === (isFan ? Math.floor(count / 2) : 0);
                rs.projectiles.push({
                  fromPlayer: false,
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(a) * spd,
                  vy: Math.sin(a) * spd,
                  radius: isBossCenter ? 9.8 : e.behavior === 'boss' ? 6.8 : 5.5,
                  damage: e.atk,
                  style: sig.style,
                  color: sig.primaryColor,
                  coreColor: sig.secondaryColor,
                  pierceLeft: 0,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  isBossHeavy: isBossCenter,
                  isEliteShot: !isBossCenter && (e.behavior === 'boss' || Boolean(e.isElite)),
                  isBreakable: e.behavior !== 'boss' && !e.isElite,
                  life: 3.4,
                });
                activeEnemyProjCount += 1;
              }
              playRoomTowerSound('shot', {
                charId: e.charId,
                anime: e.anime,
                skillName: sig.moveName,
              });
              e.punishTimer = e.behavior === 'boss' ? 0.62 : 0;
              e.actionTimer = Math.max(
                BOSS_MIN_ACTION_CD,
                e.bossPhase2Triggered ? 0.92 : 1.2
              );
            } else if (e.telegraphKind === 'aoe_blast') {
              if (e.isEnemyPet && e.enemyPetRole === 'support') {
                // Support pet pulse: heals most injured ally & hastens nearby allies
                let injuredAlly: RoomEnemy | null = null;
                let lowestRatio = 0.98;
                for (const ally of rs.enemies) {
                  if (ally.hp <= 0) continue;
                  const ratio = ally.hp / Math.max(1, ally.maxHp);
                  if (ratio < lowestRatio) {
                    lowestRatio = ratio;
                    injuredAlly = ally;
                  }
                  if (ally.id !== e.id && Math.hypot(ally.x - e.x, ally.y - e.y) <= 170) {
                    ally.actionTimer = Math.max(0.25, ally.actionTimer - 0.3);
                  }
                }
                if (injuredAlly) {
                  const healAmt = Math.max(
                    10,
                    Math.round(injuredAlly.maxHp * (isTorre ? 0.16 : 0.12))
                  );
                  injuredAlly.hp = Math.min(injuredAlly.maxHp, injuredAlly.hp + healAmt);
                  spawnParticles(injuredAlly.x, injuredAlly.y, '#22C55E', 10, 110);
                  rs.floats.push({
                    x: injuredAlly.x,
                    y: injuredAlly.y - injuredAlly.radius - 8,
                    text: `+${healAmt} 🐾`,
                    color: '#4ADE80',
                    life: 0.72,
                    vy: 24,
                  });
                }
                spawnParticles(e.x, e.y, '#4ADE80', 12, 120);
                playRoomTowerSound('pet', {
                  charId: e.charId,
                  anime: e.anime,
                  skillName: sig.moveName,
                });
                e.actionTimer = isTorre ? 3.2 : 3.9;
              } else {
                for (const zone of e.aoePoints) {
                  spawnParticles(zone.x, zone.y, sig.primaryColor, 14, 140);
                  if (
                    p.dashTimer <= 0 &&
                    Math.hypot(p.x - zone.x, p.y - zone.y) <=
                      zone.r + PLAYER_RADIUS * 0.65
                  ) {
                    damagePlayer(Math.round(e.atk * 1.18), false, '💥 EXPLOSIÓN');
                  }
                }
                playRoomTowerSound('hit', {
                  charId: e.charId,
                  anime: e.anime,
                  skillName: sig.moveName,
                });
                e.punishTimer = 0.78;
                e.actionTimer = Math.max(
                  BOSS_MIN_ACTION_CD,
                  e.bossPhase2Triggered ? 0.94 : 1.2
                );
              }
            }
            e.telegraphKind = 'none';
            e.aoePoints = [];
          } else {
            e.vx *= 0.84;
            e.vy *= 0.84;
          }
        } else {
          e.actionTimer -= enemyDt;
          const flankSign = e.aiFlankSign || (e.id % 2 === 0 ? 1 : -1);
          if (e.isEnemyPet) {
            if (e.enemyPetRole === 'support') {
              let anchor: RoomEnemy | null = null;
              let bestRatio = 1.01;
              for (const ally of rs.enemies) {
                if (ally.id === e.id || ally.hp <= 0) continue;
                const r = ally.hp / Math.max(1, ally.maxHp);
                if (ally.behavior === 'boss' || r < bestRatio) {
                  bestRatio = r;
                  anchor = ally;
                  if (ally.behavior === 'boss') break;
                }
              }
              const spd = (90 + waveRatio * 34) * theme.enemySpeedMult * chillMult;
              if (anchor) {
                const ax = anchor.x - dirX * 52 - dirY * flankSign * 38 - e.x;
                const ay = anchor.y - dirY * 52 + dirX * flankSign * 38 - e.y;
                const ad = Math.max(1, Math.hypot(ax, ay));
                e.vx = ad > 14 ? (ax / ad) * spd : -dirY * flankSign * spd * 0.45;
                e.vy = ad > 14 ? (ay / ad) * spd : dirX * flankSign * spd * 0.45;
              } else {
                const desiredDist = 175;
                e.vx =
                  (distToPlayer < desiredDist - 24 ? -dirX : distToPlayer > desiredDist + 24 ? dirX : 0) *
                    spd *
                    0.7 -
                  dirY * flankSign * spd * 0.72;
                e.vy =
                  (distToPlayer < desiredDist - 24 ? -dirY : distToPlayer > desiredDist + 24 ? dirY : 0) *
                    spd *
                    0.7 +
                  dirX * flankSign * spd * 0.72;
              }
              if (e.actionTimer <= 0) {
                const someoneHurt = rs.enemies.some(
                  (ally) => ally.hp > 0 && ally.hp < ally.maxHp * 0.88
                );
                if (someoneHurt) {
                  e.telegraphKind = 'aoe_blast';
                  e.telegraphMax = 0.68;
                  e.telegraphTimer = 0.68;
                  e.aoePoints = [{ x: e.x, y: e.y, r: 44 }];
                } else if (activeEnemyProjCount < MAX_ENEMY_PROJECTILES_ON_SCREEN) {
                  e.shooterShots = 1;
                  e.telegraphKind = 'beam_line';
                  e.telegraphMax = 0.42;
                  e.telegraphTimer = 0.42;
                  e.targetX = p.x + p.vx * 0.22;
                  e.targetY = p.y + p.vy * 0.22;
                } else {
                  e.actionTimer = 0.4;
                }
              }
            } else if (e.enemyPetRole === 'flanker') {
              const targetAng = p.facingAngle + Math.PI + flankSign * 0.65;
              const goalX = Math.max(WALL_PAD + 20, Math.min(ARENA_W - WALL_PAD - 20, p.x + Math.cos(targetAng) * 102));
              const goalY = Math.max(WALL_TOP + 20, Math.min(ARENA_H - WALL_PAD - 20, p.y + Math.sin(targetAng) * 102));
              const gx = goalX - e.x;
              const gy = goalY - e.y;
              const gd = Math.max(1, Math.hypot(gx, gy));
              const spd = (130 + waveRatio * 56) * theme.enemySpeedMult * chillMult;
              e.vx = (gx / gd) * spd;
              e.vy = (gy / gd) * spd;
              if (e.actionTimer <= 0 && distToPlayer <= 185) {
                e.telegraphKind = 'dash_strike';
                e.telegraphMax = 0.58;
                e.telegraphTimer = 0.58;
                e.targetX = p.x + p.vx * 0.22;
                e.targetY = p.y + p.vy * 0.22;
              }
            } else {
              // 'harasser' enemy pet: agile diagonal strafe-kiting + telegraphed bolts
              const desiredDist = 172;
              const radialBias =
                distToPlayer < desiredDist - 24 ? -0.58 : distToPlayer > desiredDist + 24 ? 0.58 : 0;
              const spd = (104 + waveRatio * 36) * theme.enemySpeedMult * chillMult;
              e.vx = (dirX * radialBias - dirY * flankSign * 0.85) * spd;
              e.vy = (dirY * radialBias + dirX * flankSign * 0.85) * spd;
              if (e.actionTimer <= 0) {
                if (activeEnemyProjCount < MAX_ENEMY_PROJECTILES_ON_SCREEN) {
                  e.shooterShots =
                    isTorre && rs.room >= 24 ? 3 : isTorre || rs.room >= 12 ? 2 : 1;
                  e.telegraphKind = 'beam_line';
                  e.telegraphMax = isTorre ? 0.44 : 0.48;
                  e.telegraphTimer = e.telegraphMax;
                  e.targetX = p.x + p.vx * 0.26;
                  e.targetY = p.y + p.vy * 0.26;
                } else {
                  e.actionTimer = 0.35;
                }
              }
            }
          } else if (e.behavior === 'chaser') {
            // Heavy brawler chaser: steady firm advance + telegraphed heavy strike / bolt
            const spd =
              (74 + waveRatio * 42) *
              theme.enemySpeedMult *
              waveMod.enemySpeedMult *
              chillMult;
            const predX = p.x + p.vx * 0.26 - e.x;
            const predY = p.y + p.vy * 0.26 - e.y;
            const predD = Math.max(1, Math.hypot(predX, predY));
            const pDirX = predX / predD;
            const pDirY = predY / predD;
            const flankBias = distToPlayer > 74 ? flankSign * 0.44 : flankSign * 0.14;
            e.vx = (pDirX - pDirY * flankBias) * spd;
            e.vy = (pDirY + pDirX * flankBias) * spd;
            if (e.actionTimer <= 0 && distToPlayer < 225) {
              if (distToPlayer <= 135 && rs.room >= 5) {
                e.telegraphKind = 'dash_strike';
                e.telegraphMax = 0.56;
                e.telegraphTimer = 0.56;
                e.targetX = p.x + p.vx * 0.18;
                e.targetY = p.y + p.vy * 0.18;
              } else if (
                rs.room >= 12 &&
                distToPlayer > 78 &&
                activeEnemyProjCount < MAX_ENEMY_PROJECTILES_ON_SCREEN
              ) {
                e.shooterShots = 1;
                e.telegraphKind = 'beam_line';
                e.telegraphMax = 0.52;
                e.telegraphTimer = 0.52;
                e.targetX = p.x + p.vx * 0.2;
                e.targetY = p.y + p.vy * 0.2;
              } else {
                e.actionTimer = 0.45;
              }
            }
          } else if (e.behavior === 'shooter') {
            // Nimble ranged kiter: distinctly faster lateral repositioning than heavy brawlers
            const desiredDist = 185;
            const spd = (86 + waveRatio * 26) * theme.enemySpeedMult * chillMult;
            const radialBias =
              distToPlayer < desiredDist - 25 ? -0.78 : distToPlayer > desiredDist + 30 ? 0.72 : 0;
            e.vx = (dirX * radialBias - dirY * flankSign * 0.78) * spd;
            e.vy = (dirY * radialBias + dirX * flankSign * 0.78) * spd;
            if (e.actionTimer <= 0) {
              if (activeEnemyProjCount >= MAX_ENEMY_PROJECTILES_ON_SCREEN) {
                e.actionTimer = 0.35;
              } else {
                const shots =
                  rs.room >= 55 || (e.isElite && rs.room >= 28)
                    ? 3
                    : rs.room >= 14
                    ? 2
                    : 1;
                e.shooterShots = shots;
                e.telegraphKind = 'beam_line';
                e.telegraphMax = 0.5;
                e.telegraphTimer = 0.5;
                const leadScale = 0.28;
                e.targetX = p.x + p.vx * leadScale;
                e.targetY = p.y + p.vy * leadScale;
              }
            }
          } else if (e.behavior === 'dasher') {
            if (e.actionTimer <= 0) {
              e.telegraphKind = 'dash_strike';
              e.telegraphMax = 0.58;
              e.telegraphTimer = 0.58;
              e.targetX = p.x + p.vx * 0.22;
              e.targetY = p.y + p.vy * 0.22;
            } else {
              // Fast flank hunter weave before lunging
              const weaveSpd = (92 + waveRatio * 36) * theme.enemySpeedMult * chillMult;
              const goalVx = (dirX * 0.76 - dirY * flankSign * 0.65) * weaveSpd;
              const goalVy = (dirY * 0.76 + dirX * flankSign * 0.65) * weaveSpd;
              e.vx = e.vx * 0.86 + goalVx * 0.14;
              e.vy = e.vy * 0.86 + goalVy * 0.14;
            }
          } else if (e.behavior === 'boss') {
            const isPhase3 = (e.bossPhaseLevel || 0) >= 2;
            const spd =
              (isPhase3 ? 98 : e.bossPhase2Triggered ? 82 : 68) *
              theme.enemySpeedMult *
              chillMult;
            const bossOrbitSign = e.patternCursor % 2 === 0 ? 1 : -1;
            const bossRadial = distToPlayer < 130 ? -0.45 : distToPlayer > 210 ? 0.68 : 0.12;
            const goalVx = (dirX * bossRadial - dirY * bossOrbitSign * 0.74) * spd;
            const goalVy = (dirY * bossRadial + dirX * bossOrbitSign * 0.74) * spd;
            e.vx = e.vx * 0.9 + goalVx * 0.1;
            e.vy = e.vy * 0.9 + goalVy * 0.1;
            if (e.actionTimer <= 0) {
              const isKeyBossWave = rs.room >= 20;
              const cycle: EnemyTelegraphPattern[] = isKeyBossWave
                ? [
                    'sweep_beam',
                    'beam_line',
                    'meteor_combo',
                    'slash_fan',
                    'aoe_blast',
                    'radial_orbs',
                  ]
                : [
                    'sweep_beam',
                    e.signature.telegraph,
                    'slash_fan',
                    'aoe_blast',
                    'dash_strike',
                  ];
              const chosen = cycle[e.patternCursor % cycle.length];
              e.patternCursor += 1;
              e.telegraphKind = chosen;
              e.telegraphMax =
                chosen === 'sweep_beam'
                  ? isPhase3
                    ? 0.96
                    : e.bossPhase2Triggered
                    ? 1.06
                    : 1.18
                  : chosen === 'meteor_combo'
                  ? isPhase3
                    ? 0.86
                    : 0.96
                  : chosen === 'beam_line'
                  ? isPhase3
                    ? 0.72
                    : e.bossPhase2Triggered
                    ? 0.82
                    : 0.94
                  : chosen === 'dash_strike'
                  ? isPhase3
                    ? 0.56
                    : e.bossPhase2Triggered
                    ? 0.64
                    : 0.74
                  : isPhase3
                  ? 0.66
                  : e.bossPhase2Triggered
                  ? 0.74
                  : 0.84;
              e.telegraphTimer = e.telegraphMax;
              e.targetX = p.x + p.vx * 0.2;
              e.targetY = p.y + p.vy * 0.2;

              if (chosen === 'sweep_beam') {
                const aimAng = Math.atan2(p.y - e.y, p.x - e.x);
                const sweepDir = e.patternCursor % 2 === 0 ? 1 : -1;
                e.sweepAngle = aimAng - sweepDir * 0.68;
                e.sweepEndAngle = aimAng + sweepDir * 0.68;
              } else if (chosen === 'aoe_blast') {
                e.aoePoints = [
                  { x: p.x, y: p.y, r: 42 },
                  {
                    x: Math.max(
                      60,
                      Math.min(ARENA_W - 60, p.x + (Math.random() > 0.5 ? 78 : -78))
                    ),
                    y: Math.max(92, Math.min(ARENA_H - 76, p.y - 52)),
                    r: 36,
                  },
                  ...(e.bossPhase2Triggered
                    ? [
                        {
                          x: Math.max(60, Math.min(ARENA_W - 60, p.x)),
                          y: Math.max(92, Math.min(ARENA_H - 76, p.y + 62)),
                          r: 35,
                        },
                      ]
                    : []),
                  ...(isPhase3
                    ? [
                        {
                          x: Math.max(
                            60,
                            Math.min(ARENA_W - 60, p.x + (Math.random() > 0.5 ? -84 : 84))
                          ),
                          y: Math.max(92, Math.min(ARENA_H - 76, p.y + 44)),
                          r: 34,
                        },
                      ]
                    : []),
                ];
              }
              playRoomTowerSound('boss_warn', { charId: e.charId, anime: e.anime });
            }
          }
        }

        const prevEx = e.x;
        const prevEy = e.y;
        const recoilSpeedMag = Math.hypot(e.recoilVx || 0, e.recoilVy || 0);
        const effVx = (enemyOnIce ? e.vx * 1.16 : e.vx) + enemyWindX + (e.recoilVx || 0);
        const effVy = (enemyOnIce ? e.vy * 1.16 : e.vy) + enemyWindY + (e.recoilVy || 0);
        e.x += effVx * enemyDt;
        e.y += effVy * enemyDt;
        const hitSideWall =
          e.x <= WALL_PAD + e.radius || e.x >= ARENA_W - WALL_PAD - e.radius;
        e.x = Math.max(
          WALL_PAD + e.radius,
          Math.min(ARENA_W - WALL_PAD - e.radius, e.x)
        );
        e.y = Math.max(
          WALL_TOP + e.radius,
          Math.min(ARENA_H - WALL_PAD - e.radius, e.y)
        );
        let hitSolidObs = false;
        for (const obs of rs.obstacles) {
          if (!isSolidObstacle(obs)) continue;
          const res = circleRectResolve(e.x, e.y, e.radius, obs, rs.animTime);
          if (res.hit) {
            hitSolidObs = true;
            const pushDx = res.x - e.x;
            const pushDy = res.y - e.y;
            e.x = res.x;
            e.y = res.y;
            if (recoilSpeedMag > 110 && obs.kind === 'stone') {
              e.recoilVx = (e.recoilVx || 0) * -0.25;
              e.recoilVy = (e.recoilVy || 0) * -0.25;
              spawnParticles(e.x, e.y, '#CBD5E1', 5, 95);
              if (e.behavior !== 'boss') {
                e.staggerTimer = Math.max(e.staggerTimer || 0, 0.22);
              }
              const wallSlamDmg = Math.max(4, Math.round(e.maxHp * 0.03));
              e.hp = Math.max(0, e.hp - wallSlamDmg);
              e.hitFlashTimer = Math.max(e.hitFlashTimer, 0.14);
              rs.floats.push({
                x: e.x,
                y: e.y - e.radius - 6,
                text: `🪨 ${wallSlamDmg}`,
                color: '#CBD5E1',
                life: 0.52,
              });
            }
            const pLen = Math.hypot(pushDx, pushDy);
            if (pLen > 0.001) {
              const nx = pushDx / pLen;
              const ny = pushDy / pLen;
              const tx = -ny;
              const ty = nx;
              const sideSign = tx * dirX + ty * dirY >= 0 ? 1 : -1;
              e.x += tx * sideSign * 46 * enemyDt;
              e.y += ty * sideSign * 46 * enemyDt;
            }
          }
        }
        if ((hitSideWall || hitSolidObs) && (e.behavior === 'shooter' || e.isEnemyPet)) {
          e.aiFlankSign = (e.aiFlankSign || 1) === 1 ? -1 : 1;
        }
        if (Math.hypot(e.x - prevEx, e.y - prevEy) > 0.1 || Math.hypot(e.vx, e.vy) > 10) {
          e.walkPhase += enemyDt * 10;
        }
      }

      // 3b. Soft Pairwise Enemy Separation (prevents stacking & keeps silhouettes readable)
      for (let i = 0; i < rs.enemies.length; i += 1) {
        const ei = rs.enemies[i];
        if (ei.hp <= 0) continue;
        for (let j = i + 1; j < rs.enemies.length; j += 1) {
          const ej = rs.enemies[j];
          if (ej.hp <= 0) continue;
          const dx = ej.x - ei.x;
          const dy = ej.y - ei.y;
          const d = Math.hypot(dx, dy);
          const minSep = ei.radius + ej.radius + 9;
          if (d < minSep) {
            const overlap = minSep - d;
            const nx = d > 0.01 ? dx / d : Math.cos(i + j);
            const ny = d > 0.01 ? dy / d : Math.sin(i + j);
            const wi = ei.behavior === 'boss' ? 0.12 : ej.behavior === 'boss' ? 0.88 : 0.5;
            const wj = 1 - wi;
            ei.x -= nx * overlap * wi;
            ei.y -= ny * overlap * wi;
            ej.x += nx * overlap * wj;
            ej.y += ny * overlap * wj;
          }
        }
      }

      // Re-clamp & check fair melee contact with anti-corner pinning recoil
      for (const e of rs.enemies) {
        if (e.hp <= 0) continue;
        e.x = Math.max(
          WALL_PAD + e.radius,
          Math.min(ARENA_W - WALL_PAD - e.radius, e.x)
        );
        e.y = Math.max(
          WALL_TOP + e.radius,
          Math.min(ARENA_H - WALL_PAD - e.radius, e.y)
        );
        for (const obs of rs.obstacles) {
          if (!isSolidObstacle(obs)) continue;
          const res = circleRectResolve(e.x, e.y, e.radius, obs, rs.animTime);
          e.x = res.x;
          e.y = res.y;
        }

        const cDx = e.x - p.x;
        const cDy = e.y - p.y;
        const cDist = Math.hypot(cDx, cDy);
        if (
          p.dashTimer <= 0 &&
          (e.staggerTimer || 0) <= 0 &&
          cDist < PLAYER_RADIUS + e.radius - 2
        ) {
          damagePlayer(e.atk);
          if (e.behavior !== 'boss') {
            const pnx = cDist > 0.5 ? cDx / cDist : 0;
            const pny = cDist > 0.5 ? cDy / cDist : -1;
            e.x = Math.max(
              WALL_PAD + e.radius,
              Math.min(ARENA_W - WALL_PAD - e.radius, e.x + pnx * 14)
            );
            e.y = Math.max(
              WALL_TOP + e.radius,
              Math.min(ARENA_H - WALL_PAD - e.radius, e.y + pny * 14)
            );
            e.staggerTimer = 0.28;
          }
        }
      }

      // 4. Projectiles update & collisions (with Ataque 2/3 projectile shattering & Attack 3 vs Boss Heavy Clash)
      const survivingProj: RoomProjectile[] = [];
      const consumedEnemyProj = new Set<RoomProjectile>();
      for (const proj of rs.projectiles) {
        if (!proj.fromPlayer && consumedEnemyProj.has(proj)) continue;
        const projDt = proj.fromPlayer ? dt : enemyDt;
        proj.x += proj.vx * projDt;
        proj.y += proj.vy * projDt;
        proj.life -= projDt;
        if (proj.life <= 0) continue;

        let bouncedOrDead = false;
        if (
          proj.x - proj.radius < WALL_PAD ||
          proj.x + proj.radius > ARENA_W - WALL_PAD
        ) {
          if (proj.bounceLeft > 0) {
            proj.vx *= -1;
            proj.x = Math.max(
              WALL_PAD + proj.radius,
              Math.min(ARENA_W - WALL_PAD - proj.radius, proj.x)
            );
            proj.bounceLeft -= 1;
          } else {
            bouncedOrDead = true;
          }
        }
        if (
          proj.y - proj.radius < WALL_TOP ||
          proj.y + proj.radius > ARENA_H - WALL_PAD
        ) {
          if (proj.bounceLeft > 0) {
            proj.vy *= -1;
            proj.y = Math.max(
              WALL_TOP + proj.radius,
              Math.min(ARENA_H - WALL_PAD - proj.radius, proj.y)
            );
            proj.bounceLeft -= 1;
          } else {
            bouncedOrDead = true;
          }
        }
        if (bouncedOrDead) continue;

        const hitObs = rs.obstacles.find(
          (o) => doesBlockProjectiles(o) && pointInRect(proj.x, proj.y, o, 0, rs.animTime)
        );
        if (hitObs) {
          if (hitObs.ultimateOnlyDestructible) {
            if (proj.fromPlayer && proj.attackTier === 3) {
              hitObs.hp = 0;
              rs.obstacles = rs.obstacles.filter((o) => o.id !== hitObs.id);
              spawnParticles(proj.x, proj.y, '#FACC15', 18, 170);
              rs.shakeTimer = Math.max(rs.shakeTimer, 0.2);
              spawnBerriesAt(hitObs.x + hitObs.w / 2, hitObs.y + hitObs.h / 2, 1, false);
              rs.floats.push({
                x: hitObs.x + hitObs.w / 2,
                y: hitObs.y + hitObs.h / 2 - 14,
                text: '💥 ¡MURO DESTRUIDO!',
                color: '#FDE047',
                life: 0.9,
                vy: 28,
              });
              survivingProj.push(proj);
              continue;
            }
            rs.obstacleRicochetCounts[hitObs.id] =
              (rs.obstacleRicochetCounts[hitObs.id] || 0) + 1;
            spawnParticles(proj.x, proj.y, '#38BDF8', 4, 85);
            spawnParticles(proj.x, proj.y, proj.color, 3, 70);
            if (proj.fromPlayer && !proj.fromPet && rs.ultCoverFloatCooldown <= 0) {
              rs.ultCoverFloatCooldown = 1.4;
              rs.floats.push({
                x: proj.x,
                y: proj.y - 12,
                text: '🛡️ Solo Definitiva',
                color: '#94A3B8',
                life: 0.65,
                vy: 20,
              });
            }
          } else if (hitObs.destructible && typeof hitObs.hp === 'number') {
            if (proj.fromPlayer && !rs.seenHazardKinds.has('stone')) {
              rs.seenHazardKinds.add('stone');
              rs.obstacleNotice = {
                id: 'stone',
                icon: '🪨',
                label: 'Roca (Rompible)',
                desc: 'Ataca para agrietarla y romperla en fragmentos',
                color: '#CBD5E1',
              };
              rs.obstacleNoticeTimer = 1.95;
            }
            const rockDmg = Math.max(
              14,
              Math.round(proj.damage * (proj.fromPlayer ? 0.55 : 0.95))
            );
            hitObs.hp = Math.max(0, hitObs.hp - rockDmg);
            spawnParticles(
              proj.x,
              proj.y,
              hitObs.hp <= 0 ? '#CBD5E1' : '#94A3B8',
              hitObs.hp <= 0 ? 16 : 6,
              hitObs.hp <= 0 ? 150 : 95
            );
            if (hitObs.hp <= 0) {
              rs.obstacles = rs.obstacles.filter((o) => o.id !== hitObs.id);
              rs.shakeTimer = Math.max(rs.shakeTimer, 0.16);
              rs.floats.push({
                x: hitObs.x + hitObs.w / 2,
                y: hitObs.y + hitObs.h / 2 - 14,
                text: '💥 ¡ROCA DESTRUIDA!',
                color: '#FDE047',
                life: 0.85,
                vy: 26,
              });
            }
          } else {
            spawnParticles(proj.x, proj.y, proj.color, 4, 70);
          }
          if (proj.bounceLeft > 0) {
            const dynHit = evaluateDynamicObstacleBounds(hitObs, rs.animTime);
            const dx = proj.x - dynHit.cx;
            const dy = proj.y - dynHit.cy;
            const c = Math.cos(-dynHit.rotRad);
            const s = Math.sin(-dynHit.rotRad);
            const lx = dx * c - dy * s;
            const ly = dx * s + dy * c;
            const lvx = proj.vx * c - proj.vy * s;
            const lvy = proj.vx * s + proj.vy * c;
            const penX = Math.max(0, dynHit.halfW - Math.abs(lx));
            const penY = Math.max(0, dynHit.halfH - Math.abs(ly));
            let nLx = lx;
            let nLy = ly;
            let nVx = lvx;
            let nVy = lvy;
            if (penX < penY) {
              nVx *= -1;
              nLx = (lx >= 0 ? 1 : -1) * (dynHit.halfW + proj.radius + 1);
            } else {
              nVy *= -1;
              nLy = (ly >= 0 ? 1 : -1) * (dynHit.halfH + proj.radius + 1);
            }
            const wc = Math.cos(dynHit.rotRad);
            const ws = Math.sin(dynHit.rotRad);
            proj.x = dynHit.cx + nLx * wc - nLy * ws;
            proj.y = dynHit.cy + nLx * ws + nLy * wc;
            proj.vx = nVx * wc - nVy * ws;
            proj.vy = nVx * ws + nVy * wc;
            proj.bounceLeft -= 1;
            survivingProj.push(proj);
            continue;
          }
          continue;
        }

        if (proj.fromPlayer) {
          let clashedIntoDispute = false;
          if (proj.attackTier === 2 || proj.attackTier === 3) {
            for (const other of rs.projectiles) {
              if (other.fromPlayer || consumedEnemyProj.has(other)) continue;
              const hitDist = Math.hypot(proj.x - other.x, proj.y - other.y);
              if (other.isBreakable && hitDist <= proj.radius + other.radius + 7) {
                consumedEnemyProj.add(other);
                spawnParticles(other.x, other.y, other.color, 6, 95);
                if (Math.random() < 0.35) {
                  rs.floats.push({
                    x: other.x,
                    y: other.y - 10,
                    text: '💥 ANULADO',
                    color: '#6EE7B7',
                    life: 0.45,
                    vy: 24,
                  });
                }
              } else if (
                proj.attackTier === 3 &&
                other.isBossHeavy &&
                !rs.clash.active &&
                hitDist <= proj.radius + other.radius + 14
              ) {
                consumedEnemyProj.add(other);
                clashedIntoDispute = true;
                const boss = rs.enemies.find((e) => e.behavior === 'boss') || rs.enemies[0];
                const clashX = (proj.x + other.x) * 0.5;
                const clashY = (proj.y + other.y) * 0.5;
                const clashColor = proj.isGenkidama ? '#38BDF8' : proj.color || '#FACC15';
                rs.clash = {
                  active: true,
                  x: clashX,
                  y: clashY,
                  playerPower: 48,
                  elapsed: 0,
                  maxDuration: 3.8,
                  lastTapTs: performance.now(),
                  drainRate:
                    16.5 +
                    Math.min(18, rs.room * 0.22) +
                    (boss?.bossPhase2Triggered ? 4 : 0),
                  tapGain: 12,
                  bossId: boss ? boss.id : -1,
                  color: clashColor,
                  playerMoveName: warriorMovesetRef.current.ultimate.name,
                  bossMoveName: boss?.signature.moveName || 'Poder Oscuro',
                  playerDmg: proj.damage,
                  bossDmg: other.damage,
                };
                p.invulnTimer = Math.max(p.invulnTimer, 0.9);
                spawnParticles(clashX, clashY, clashColor, 18, 175);
                rs.bannerText = '⚔️ ¡CHOQUE DE PODER · TOCA RÁPIDO!';
                rs.bannerTimer = 1.8;
                setClashOverlay({
                  playerPower: 48,
                  timeLeft: 3.8,
                  maxDuration: 3.8,
                  playerMoveName: rs.clash.playerMoveName,
                  bossMoveName: rs.clash.bossMoveName,
                  color: clashColor,
                });
                playRoomTowerSound('boss_warn', actorMeta);
                break;
              }
            }
          }
          if (clashedIntoDispute) continue;

          let consumed = false;
          for (const e of rs.enemies) {
            if (proj.hitEnemyIds.has(e.id)) continue;
            if (Math.hypot(proj.x - e.x, proj.y - e.y) <= proj.radius + e.radius) {
              proj.hitEnemyIds.add(e.id);
              let hitDmg = proj.damage;
              let hitCrit = Boolean(proj.isCrit);

              if (!proj.fromPet && (e.behavior === 'boss' || e.isElite) && p.bossSlayerBonus > 0) {
                hitDmg = Math.round(hitDmg * (1 + p.bossSlayerBonus));
              }
              if (e.punishTimer > 0) {
                hitDmg = Math.round(hitDmg * 1.2);
              }
              if (!proj.fromPet && !hitCrit && p.ambushCrit && e.hp > e.maxHp * 0.85) {
                hitCrit = true;
                hitDmg = Math.round(hitDmg * p.critMult);
              }
              if (e.poisonStacks > 0) {
                hitDmg = Math.round(hitDmg * (1 + e.poisonStacks * 0.08));
              }
              if (
                activeSynSet.has('syn_fusion_termica') &&
                e.burnTimer > 0 &&
                e.chillTimer > 0
              ) {
                hitDmg = Math.round(hitDmg * 1.16);
              }

              if (!proj.fromPet && proj.attackTier === 1) {
                p.manualHitStreak = Math.min(5, p.manualHitStreak + 1);
                p.manualHitStreakTimer = 2.6;
                if (p.manualHitStreak >= 2) {
                  hitDmg = Math.round(hitDmg * (1 + p.manualHitStreak * 0.025));
                }
              }

              e.hp = Math.max(0, e.hp - hitDmg);
              if (proj.isSpecialKi && e.hp <= 0) {
                advanceRunMission('m_dash_kills', 1);
              }
              e.hitFlashTimer = hitCrit ? 0.22 : 0.16;
              applyElementalToEnemy(
                e,
                proj.elementEffect,
                !proj.fromPet,
                hitDmg,
                activeSynSet,
                elemMult
              );

              if (!proj.fromPet) {
                // Strict rule: Damage charges Especial ONLY (Definitiva charges ONLY with Cargar Ki)
                if (!proj.isSpecialKi && proj.attackTier !== 3) {
                  const specThreshold = hasTempBuff('ki_charge_discount') ? 22 : 35;
                  const specSurgeMult = hasTempBuff('special_rapid_surge') ? 1.55 : 1;
                  const prevSpec = p.specialCharge;
                  const manualSynergyBonus = proj.attackTier === 1 ? 2.5 : 0;
                  const specGain = Math.min(
                    26,
                    Math.max(4, (hitDmg / Math.max(18, e.maxHp)) * 42 + 4.5) * specSurgeMult +
                      manualSynergyBonus
                  );
                  p.specialCharge = Math.min(100, p.specialCharge + specGain);
                  if (prevSpec < specThreshold && p.specialCharge >= specThreshold) {
                    rs.floats.push({
                      x: p.x,
                      y: p.y - 30,
                      text: '⚡ ¡ESPECIAL READY!',
                      color: '#34D399',
                      life: 0.8,
                      vy: 26,
                    });
                  }
                }
                const spdMag = Math.max(1, Math.hypot(proj.vx, proj.vy));
                const impulse =
                  e.behavior === 'boss'
                    ? hitCrit
                      ? 42
                      : 22
                    : 105 + p.knockbackBonus * 14 + (hitCrit ? 78 : 0);
                e.recoilVx = (e.recoilVx || 0) + (proj.vx / spdMag) * impulse;
                e.recoilVy = (e.recoilVy || 0) + (proj.vy / spdMag) * impulse;
                if (proj.attackTier === 3) {
                  const stag = e.behavior === 'boss' ? 0.65 : 1.05;
                  e.staggerTimer = Math.max(e.staggerTimer || 0, stag);
                  rs.floats.push({
                    x: e.x,
                    y: e.y - e.radius - 22,
                    text: '¡STAGGER!',
                    color: '#38BDF8',
                    life: 0.72,
                    vy: 28,
                  });
                } else if (hitCrit && e.behavior !== 'boss') {
                  e.staggerTimer = Math.max(e.staggerTimer || 0, e.isElite ? 0.12 : 0.22);
                }
              }

              rs.floats.push({
                x: e.x + (Math.random() * 14 - 7),
                y: e.y - e.radius - 8,
                text: e.punishTimer > 0 ? `💥 ${hitDmg}` : hitCrit ? `CRIT ${hitDmg}!` : `${hitDmg}`,
                color: e.punishTimer > 0 ? '#2DD4BF' : hitCrit ? '#FACC15' : '#F8FAFC',
                life: 0.55,
              });
              spawnParticles(proj.x, proj.y, proj.color, proj.attackTier === 3 ? 12 : 6, proj.attackTier === 3 ? 150 : 110);
              playRoomTowerSound('hit', actorMeta);

              if (proj.pierceLeft > 0) {
                proj.pierceLeft -= 1;
                proj.damage = Math.max(5, Math.round(proj.damage * (proj.attackTier === 3 ? 0.85 : 0.6)));
              } else {
                consumed = true;
                break;
              }
            }
          }
          if (!consumed) survivingProj.push(proj);
        } else {
          if (
            Math.hypot(proj.x - p.x, proj.y - p.y) <=
            proj.radius + PLAYER_RADIUS - 2
          ) {
            damagePlayer(proj.damage);
            continue;
          }
          survivingProj.push(proj);
        }
      }
      rs.projectiles = survivingProj.filter(
        (pr) => pr.fromPlayer || !consumedEnemyProj.has(pr)
      );

      const remainingEnemies: RoomEnemy[] = [];
      const maxStageForChar = Math.max(0, activeStageRef.current.char.stages.length - 1);
      let killsThisStep = 0;
      for (const e of rs.enemies) {
        if (e.hp <= 0) {
          killsThisStep += 1;
          rs.enemiesDefeated += 1;
          rs.lastKillX = e.x;
          rs.lastKillY = e.y;
          rs.lastKillColor = e.auraColor || '#FACC15';
          const steppedCapKill = getSteppedPhaseCapForWave(rs.room, maxStageForChar);
          const canReadyNext =
            rs.stageIndex < steppedCapKill ||
            (isTorre && rs.room >= 90 && rs.stageIndex >= maxStageForChar);
          if (isTorre || rs.stageIndex < maxStageForChar) {
            const baseKillKi =
              e.behavior === 'boss'
                ? 45
                : e.isElite
                ? 28
                : rs.room <= 25
                ? 20
                : 15;
            const killKi = Math.round(
              baseKillKi * (isTorre && rs.towerModifier ? rs.towerModifier.kiGainMult : 1)
            );
            rs.evolutionKi = Math.min(100, rs.evolutionKi + killKi);
            if (rs.evolutionKi >= 100 && canReadyNext) {
              rs.evolutionReady = true;
            }
          }
          if (e.behavior === 'boss') {
            spawnBerriesAt(e.x, e.y, 4, true);
          } else if (e.isElite) {
            spawnBerriesAt(e.x, e.y, 1, false);
          }
          if (p.postDashKillTimer > 0) {
            advanceRunMission('m_dash_kills', 1);
          }
          spawnParticles(
            e.x,
            e.y,
            e.auraColor || '#FACC15',
            e.behavior === 'boss' ? 24 : 13,
            175
          );
          spawnParticles(e.x, e.y, '#FFFFFF', e.behavior === 'boss' ? 10 : 5, 130);
          playRoomTowerSound('enemy_defeat', {
            charId: e.charId,
            anime: e.anime,
          });
          const killHeal =
            p.vampiricHeal + (activeSynSet.has('syn_voluntad_inmortal') ? 2 : 0);
          if (killHeal > 0) {
            p.hp = Math.min(p.maxHp, p.hp + killHeal);
          }
          const plagueCombo =
            activeSynSet.has('syn_plaga_explosiva') && e.poisonStacks > 0;
          if (p.killBlastLevel > 0 || plagueCombo) {
            const blastRadius = plagueCombo ? 124 : 92;
            const blastDmg = Math.max(
              10,
              Math.round(
                p.baseDmg *
                  p.damageMult *
                  (0.34 + Math.max(1, p.killBlastLevel) * 0.2) *
                  (plagueCombo ? 1.38 : 1)
              )
            );
            for (const other of rs.enemies) {
              if (other.id !== e.id && other.hp > 0) {
                if (Math.hypot(other.x - e.x, other.y - e.y) <= blastRadius) {
                  other.hp = Math.max(0, other.hp - blastDmg);
                  other.hitFlashTimer = 0.14;
                  rs.floats.push({
                    x: other.x,
                    y: other.y - other.radius - 6,
                    text: plagueCombo ? `☣️ ${blastDmg}` : `💣 ${blastDmg}`,
                    color: plagueCombo ? '#C084FC' : '#FB7185',
                    life: 0.55,
                  });
                }
              }
            }
            spawnParticles(e.x, e.y, plagueCombo ? '#A855F7' : '#FB7185', 10, 130);
          }
        } else {
          remainingEnemies.push(e);
        }
      }
      rs.enemies = remainingEnemies.filter((e) => e.hp > 0);
      if (
        killsThisStep > 0 &&
        rs.evolutionReady &&
        rs.enemies.length > 0 &&
        rs.transformTimer <= 0 &&
        rs.autoTransformDelay <= 0
      ) {
        rs.autoTransformDelay = 0.24;
      }

      if (rs.enemies.length === 0 && !rs.portalOpen && !rs.finisherTriggered) {
        rs.finisherTriggered = true;
        const wasBossFinisher = isTorre ? rs.room % 5 === 0 : isTowerBossWave(rs.room);
        rs.finisherIsBoss = wasBossFinisher;
        rs.finisherTimer = wasBossFinisher ? 0.92 : 0.72;
        rs.projectiles = [];
        rs.meteorStrikes = [];
        rs.shakeTimer = Math.max(rs.shakeTimer, wasBossFinisher ? 0.28 : 0.16);
        spawnParticles(
          rs.lastKillX,
          rs.lastKillY,
          wasBossFinisher ? '#FACC15' : rs.lastKillColor,
          wasBossFinisher ? 30 : 20,
          210
        );
        spawnParticles(rs.lastKillX, rs.lastKillY, '#2DD4BF', 12, 145);
        rs.floats.push({
          x: rs.lastKillX,
          y: rs.lastKillY - 22,
          text: wasBossFinisher ? '👑 ¡GOLPE DE GRACIA!' : '⚡ ¡REMATE!',
          color: '#FACC15',
          life: 0.9,
        });
        rs.bannerText = wasBossFinisher
          ? '👑 ¡GOLPE DE GRACIA!'
          : '⚡ ¡ÚLTIMO ALIENTO · REMATE!';
        rs.bannerTimer = 1.1;
        setFinisherFlashKey((k) => k + 1);
        setFinisherOverlay({
          active: true,
          isBoss: wasBossFinisher,
          label: wasBossFinisher ? '👑 ¡GOLPE DE GRACIA!' : '⚡ ¡REMATE FINAL!',
        });
      }

      if (rs.portalOpen) {
        const portalDist = Math.hypot(p.x - ARENA_W / 2, p.y - (WALL_TOP + 10));
        const climbedTorreStairs =
          isTorre && Math.abs(p.x - ARENA_W / 2) <= 46 && p.y <= WALL_TOP - 14;
        if ((!isTorre && portalDist <= 36) || climbedTorreStairs) {
          handleRoomClearedTransition();
          return;
        }
      }

      rs.particles = rs.particles.filter((pt) => {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        return pt.life > 0;
      });
      rs.floats = rs.floats.filter((fl) => {
        fl.y -= (fl.vy ?? 30) * dt;
        fl.life -= dt;
        return fl.life > 0;
      });
      while (rs.floats.length > 24) {
        const dropIdx = rs.floats.findIndex((fl) => !fl.isPlayerDamage);
        if (dropIdx >= 0) {
          rs.floats.splice(dropIdx, 1);
        } else {
          rs.floats.shift();
        }
      }
    };

    const renderArenaDom = () => {
      const reg = domRegistryRef.current;
      const rs = roomStateRef.current;
      const p = playerRef.current;

      let lockTargetId: number | null = null;
      let minD = Infinity;
      for (const e of rs.enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < minD) {
          minD = d;
          lockTargetId = e.id;
        }
      }

      if (reg.syncThreeFrame) {
        const activePet = equippedPetRef.current;
        const petRt = petStateRef.current;
        const flankThreats: SyncFlankThreatInput[] = [];
        for (const e of rs.enemies) {
          if (e.hp <= 0) continue;
          const dx = e.x - p.x;
          const dy = e.y - p.y;
          const dist = Math.hypot(dx, dy);
          const ang = Math.atan2(dy, dx);
          const offAxis = Math.abs(angleDiffRad(ang, p.facingAngle)) > 0.95;
          const isFlankRush =
            (offAxis && dist <= 235) ||
            (e.telegraphKind === 'dash_strike' && offAxis && dist <= 290) ||
            (e.enemyPetRole === 'flanker' && dist <= 210);
          if (isFlankRush) {
            const urgency = Math.max(
              0.35,
              Math.min(
                1,
                1 - dist / 285 + (e.telegraphKind === 'dash_strike' ? 0.32 : 0)
              )
            );
            flankThreats.push({
              angle: ang,
              urgency,
              color: e.telegraphKind !== 'none' ? '#EF4444' : '#FB923C',
            });
          }
        }
        for (const proj of rs.projectiles) {
          if (proj.fromPlayer) continue;
          const dx = proj.x - p.x;
          const dy = proj.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= 170) {
            const ang = Math.atan2(dy, dx);
            if (Math.abs(angleDiffRad(ang, p.facingAngle)) > 0.95) {
              flankThreats.push({
                angle: ang,
                urgency: 0.95,
                color: '#F87171',
              });
            }
          }
        }
        flankThreats.sort((a, b) => b.urgency - a.urgency);
        const topFlankThreats = flankThreats.slice(0, 2);

        reg.syncThreeFrame({
          animTime: rs.animTime,
          shakeTimer: rs.shakeTimer,
          portalOpen: rs.portalOpen,
          player: {
            x: p.x,
            y: p.y,
            vx: p.vx,
            vy: p.vy,
            facingAngle: p.facingAngle,
            walkPhase: p.walkPhase,
            isMoving: p.isMoving,
            attackAnimTimer: p.attackAnimTimer,
            hitFlashTimer: p.hitFlashTimer,
            invulnTimer: p.invulnTimer,
            dashTimer: p.dashTimer,
            hp: p.hp,
            maxHp: p.maxHp,
            shieldCharges: p.shieldCharges,
            inWater: rs.playerTerrainStatus.wet,
            inQuicksand: rs.playerTerrainStatus.sinking,
            burning: rs.playerTerrainStatus.burning,
            isSlidingIce: Boolean(rs.playerTerrainStatus.slidingIce),
            isChargingKi: p.isChargingKi,
            specialChargePct: Math.round(p.specialCharge),
            attackTier: p.attackTier,
            overheadOrbTimer: p.overheadOrbTimer,
            isJustDodging: p.justDodgeActiveTimer > 0,
            isGenkidama: p.isGenkidamaCast,
          },
          pet: activePet
            ? {
                x: petRt.x,
                y: petRt.y,
                angle: petRt.angle,
                castFlashTimer: petRt.castFlashTimer,
                shockwaveTimer: petRt.shockwaveTimer,
                shockwaveX: petRt.shockwaveX,
                shockwaveY: petRt.shockwaveY,
              }
            : null,
          enemies: rs.enemies.map((e) => ({
            id: e.id,
            x: e.x,
            y: e.y,
            vx: e.vx,
            vy: e.vy,
            radius: e.radius,
            hp: e.hp,
            maxHp: e.maxHp,
            facingAngle: e.facingAngle,
            walkPhase: e.walkPhase,
            attackAnimTimer: e.attackAnimTimer,
            hitFlashTimer: e.hitFlashTimer,
            isBoss: e.behavior === 'boss',
            isElite: Boolean(e.isElite),
            isEnemyPet: Boolean(e.isEnemyPet),
            enemyPetRole: e.enemyPetRole,
            bossPhase2: e.bossPhase2Triggered,
            telegraphKind: e.telegraphKind,
            telegraphTimer: e.telegraphTimer,
            telegraphMax: e.telegraphMax,
            targetX: e.targetX,
            targetY: e.targetY,
            aoePoints: e.aoePoints,
            telegraphColor: e.bossPhase2Triggered ? '#EF4444' : e.signature.primaryColor,
            sweepAngle:
              e.sweepActiveTimer > 0
                ? e.sweepAngle +
                  (e.sweepEndAngle - e.sweepAngle) *
                    (1 - e.sweepActiveTimer / Math.max(0.1, e.sweepMaxTimer))
                : e.sweepAngle,
            sweepEndAngle: e.sweepEndAngle,
            sweepActive: e.sweepActiveTimer > 0,
            sweepLength:
              e.sweepActiveTimer > 0
                ? rayClipToSolidObstacles(
                    e.x,
                    e.y,
                    e.sweepAngle +
                      (e.sweepEndAngle - e.sweepAngle) *
                        (1 - e.sweepActiveTimer / Math.max(0.1, e.sweepMaxTimer)),
                    380,
                    rs.obstacles,
                    rs.animTime
                  )
                : 380,
            punishWindow: e.punishTimer > 0,
            frozen: rs.transformTimer > 0,
            staggerTimer: e.staggerTimer || 0,
          })),
          projectiles: rs.projectiles,
          berries: rs.berries.map((b) => ({
            id: b.id,
            x: b.x,
            y: b.y,
            z: b.z,
            color: b.color,
            glowColor: b.glowColor,
            magnetic: Math.hypot(b.x - p.x, b.y - p.y) <= 95 || rs.enemies.length === 0,
            absorbedScale: b.absorbedScale,
          })),
          meteorStrikes: rs.meteorStrikes,
          particles: rs.particles,
          floats: rs.floats,
          lockTargetId,
          dashTrailColor:
            playerChibiRef.current.trimColor ||
            playerChibiRef.current.auraColor ||
            '#2DD4BF',
          justDodgeFlashTimer: p.justDodgeFlashTimer,
          justDodgeEmpowerTimer: p.justDodgeEmpowerTimer,
          ultimateFlashTimer: p.ultimateBlastTimer,
          ultimateFlashMaxTimer: 0.72,
          ultimateFlashColor: p.ultimateFlashColor,
          stairClimbProgress: rs.stairClimbProgress,
          playerSinkY: p.playerSinkY,
          terrainContacts: rs.terrainContacts,
          shockPads: rs.shockPads,
          flankThreats: topFlankThreats,
          obstaclesState: rs.allObstacles
            .filter((o) => o.destructible)
            .map((o) => ({
              id: o.id,
              hpPct: o.maxHp ? Math.max(0, (o.hp ?? 0) / o.maxHp) : 1,
              destroyed: (o.hp ?? 0) <= 0,
              ricochetCount: rs.obstacleRicochetCounts[o.id] || 0,
            })),
          transform: {
            active: rs.transformTimer > 0,
            progress:
              rs.transformTimer > 0
                ? 1 - Math.max(0, Math.min(1, rs.transformTimer / Math.max(0.1, rs.transformDuration)))
                : 0,
            color: rs.transformColor,
            waveTimer: rs.transformWaveTimer,
          },
          clashState: rs.clash.active
            ? {
                active: true,
                x: rs.clash.x,
                y: rs.clash.y,
                playerRatio: Math.max(0, Math.min(1, rs.clash.playerPower / 100)),
                color: rs.clash.color,
              }
            : null,
          hudOverlay: {
            playerHpFill: reg.playerHpFill,
            playerBarWrap: reg.playerBarWrap,
            hurtVignette: reg.hurtVignette,
            enemyBars: reg.enemyBars,
            floatLayer: reg.floatLayer,
            flankIndicators: reg.flankIndicators,
          },
        });
        rs.terrainContacts = [];
      }

      // Virtual Dynamic Floating Touch Joystick Indicator (Screen Coordinates)
      if (reg.joystickWrap && reg.joystickKnob) {
        if (joyRef.current.active && joyRef.current.source === 'stage') {
          reg.joystickWrap.style.display = 'block';
          reg.joystickWrap.style.left = `${joyRef.current.originX.toFixed(1)}px`;
          reg.joystickWrap.style.top = `${joyRef.current.originY.toFixed(1)}px`;
          reg.joystickKnob.style.transform = `translate(calc(-50% + ${(
            joyRef.current.dx * 28
          ).toFixed(1)}px), calc(-50% + ${(joyRef.current.dy * 28).toFixed(1)}px))`;
        } else {
          reg.joystickWrap.style.display = 'none';
        }
      }
    };

    const tick = (now: number) => {
      if (screenRef.current !== 'PLAYING') return;
      const dt = Math.min(0.04, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const rsPre = roomStateRef.current;
      let simDt = dt;
      if (rsPre.transformTimer > 0) {
        simDt = dt;
      } else if (rsPre.finisherTimer > 0) {
        rsPre.finisherTimer = Math.max(0, rsPre.finisherTimer - dt);
        simDt = dt * 0.24;
        if (rsPre.finisherTimer <= 0) {
          rsPre.portalOpen = true;
          rsPre.bannerText = isTorre
            ? 'Escalinata Norte iluminada ▲'
            : 'Portal superior abierto ▲';
          rsPre.bannerTimer = 1.75;
          setFinisherOverlay({ active: false, isBoss: false, label: '' });
          playRoomTowerSound('room_clear', {
            charId: activeStageRef.current.char.id,
            anime: activeStageRef.current.char.anime,
          });
        }
      } else if (rsPre.hitStopTimer > 0) {
        rsPre.hitStopTimer = Math.max(0, rsPre.hitStopTimer - dt);
        simDt = dt * 0.14;
      }

      stepSimulation(simDt);
      renderArenaDom();

      const rs = roomStateRef.current;
      const enemyIdsKey = rs.enemies.map((e) => e.id).join(',');
      if (
        enemyIdsKey !== lastRenderedEnemyIdsRef.current ||
        rs.portalOpen !== lastRenderedPortalOpenRef.current
      ) {
        lastRenderedEnemyIdsRef.current = enemyIdsKey;
        lastRenderedPortalOpenRef.current = rs.portalOpen;
        const aliveSet = new Set(rs.enemies.map((e) => e.id));
        for (const id of Array.from(domRegistryRef.current.enemyBars.keys())) {
          if (!aliveSet.has(id)) {
            domRegistryRef.current.enemyBars.delete(id);
          }
        }
        setActiveWaveMeta((prev) => ({
          ...prev,
          enemies: toEnemySnapshots(rs.enemies),
          portalOpen: rs.portalOpen,
        }));
      }

      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.09) {
        hudSyncAccum = 0;
        const p = playerRef.current;
        const boss = rs.enemies.find((e) => e.behavior === 'boss');
        const curCharObj = activeStageRef.current.char;
        const curStObj = curCharObj.stages[rs.stageIndex] || curCharObj.stages[0];
        const nextStObj = curCharObj.stages[rs.stageIndex + 1] || null;
        setHudState((prev) => ({
          ...prev,
          sagaId: rs.sagaId,
          room: rs.room,
          hp: Math.max(0, Math.round(p.hp)),
          maxHp: Math.round(p.maxHp),
          shield: p.shieldCharges,
          dashReadyPct: (() => {
            const totalCd = Math.max(0.6, 2.9 * p.dashCooldownMult);
            return p.dashCooldown <= 0
              ? 100
              : Math.min(99, Math.round(((totalCd - p.dashCooldown) / totalCd) * 100));
          })(),
          dashCdLeft: Number(Math.max(0, p.dashCooldown).toFixed(1)),
          justDodgeReady: p.justDodgeCooldown <= 0,
          justDodgeReadyPct: (() => {
            const maxJd = Math.max(1.5, p.justDodgeMaxCooldown || 4.5);
            return p.justDodgeCooldown <= 0
              ? 100
              : Math.min(99, Math.round(((maxJd - p.justDodgeCooldown) / maxJd) * 100));
          })(),
          justDodgeCdLeft: Number(Math.max(0, p.justDodgeCooldown).toFixed(1)),
          justDodgeEmpowered: p.justDodgeEmpowerTimer > 0,
          justDodgeReadyAlert: p.justDodgeReadyAlertTimer > 0,
          ultimateCharge: Math.round(p.ultimateCharge),
          ultimateName:
            rs.runLoadout?.ultimate.name || warriorMovesetRef.current.ultimate.name,
          ultimateEffect:
            rs.runLoadout?.ultimate.effect || warriorMovesetRef.current.ultimate.effect,
          basicName:
            rs.runLoadout?.physical.name || warriorMovesetRef.current.physical.name,
          isChargingKi: p.isChargingKi,
          specialCharge: Math.round(p.specialCharge),
          specialName:
            rs.runLoadout?.special.name || warriorMovesetRef.current.special.name,
          specialThreshold: hasTempBuff('ki_charge_discount') ? 22 : 35,
          isJustDodging: p.justDodgeActiveTimer > 0,
          petBoostLabel: equippedPetRef.current
            ? `🐾 ${equippedPetRef.current.name}`
            : '',
          petReady: petStateRef.current.cooldownTimer <= 0,
          petCdLeft: Number(Math.max(0, petStateRef.current.cooldownTimer).toFixed(1)),
          terrainComboKind: p.terrainComboTimer > 0 ? p.terrainComboKind : null,
          orbCharges: rs.orbCharges,
          orbName: rs.orbName,
          orbIcon: rs.orbIcon,
          portalOpen: rs.portalOpen,
          enemiesLeft: rs.enemies.length,
          enemiesTotal: rs.enemiesTotal,
          activeBlessingIds: TOWER_BLESSINGS_CATALOG.filter(
            (b) => (p.upgradeCounts[b.id] || 0) > 0
          ).map((b) => b.id),
          bossName: boss ? boss.name : '',
          bossStage: boss ? boss.stageName : '',
          bossMove: boss ? boss.signature.moveName : '',
          bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
          bossMaxHp: boss ? Math.round(boss.maxHp) : 0,
          bossPhase2: Boolean(boss?.bossPhase2Triggered),
          runSecondaryEarned: rs.runSecondaryEarned,
          bannerText: rs.bannerTimer > 0 ? rs.bannerText : '',
          stageIndex: rs.stageIndex,
          stageName: curStObj?.phase || prev.stageName,
          nextStageName: nextStObj?.phase || '',
          evolutionKi: Math.round(rs.evolutionKi),
          evolutionReady: rs.evolutionReady,
          isTransforming: rs.transformTimer > 0,
          transformLabel: rs.transformLabel,
          evolutionMastery: rs.evolutionMastery,
          towerTimeLeft: Math.ceil(rs.towerTimeLeft),
          towerTimeLimit: rs.towerTimeLimit,
          towerTimedExpired: rs.towerTimedExpired,
          towerModNotice: rs.towerModNoticeTimer > 0 ? rs.towerModNotice : null,
          obstacleNotice: rs.obstacleNoticeTimer > 0 ? rs.obstacleNotice : null,
          playerTerrainStatus: rs.playerTerrainStatus,
          activeTempBuffs: rs.activeTempBuffs.map((b) => ({
            id: b.id,
            icon: b.icon,
            title: b.title,
            remainingSec: Math.ceil(b.remainingSec),
            remainingRooms: b.remainingRooms,
            accent: b.accent,
          })),
          expiredBuffTitle:
            rs.expiredBuffNotice && rs.expiredBuffNotice.timer > 0
              ? rs.expiredBuffNotice.title
              : null,
          encounterTag: rs.encounterIdentity?.shortTag || '',
          encounterIcon: rs.encounterIdentity?.icon || '',
          encounterAccent: rs.encounterIdentity?.accent || '#38BDF8',
        }));
        if (rs.clash.active) {
          setClashOverlay({
            playerPower: Math.round(rs.clash.playerPower),
            timeLeft: Math.max(0, Number((rs.clash.maxDuration - rs.clash.elapsed).toFixed(1))),
            maxDuration: rs.clash.maxDuration,
            playerMoveName: rs.clash.playerMoveName,
            bossMoveName: rs.clash.bossMoveName,
            color: rs.clash.color,
          });
        } else {
          setClashOverlay((prev) => (prev ? null : prev));
        }
      }

      if (screenRef.current === 'PLAYING') {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    renderArenaDom();
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [
    screen,
    advanceRunMission,
    clearInputs,
    findConeTargetEnemy,
    grantRunChestOnce,
    handleRoomClearedTransition,
    hasTempBuff,
    isTorre,
    spawnBerriesAt,
    triggerLiveTransformation,
    triggerManualBasicAttack,
  ]);

  const toStageCoords = (clientX: number, clientY: number) => {
    const stageEl = domRegistryRef.current.stageRoot;
    if (!stageEl) return { x: clientX, y: clientY };
    const rect = stageEl.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (screenRef.current !== 'PLAYING' || roomStateRef.current.clash.active) return;
    unlockPvpAudio();
    const stageEl = domRegistryRef.current.stageRoot;
    const rect = stageEl?.getBoundingClientRect();
    const pt = toStageCoords(e.clientX, e.clientY);
    const maxJoyX = rect ? Math.max(240, rect.width * 0.56) : 380;
    if (pt.x > maxJoyX || pt.y < 64) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture issues on simulated pointers
    }
    joyRef.current = {
      active: true,
      source: 'stage',
      pointerId: e.pointerId,
      originX: pt.x,
      originY: pt.y,
      curX: pt.x,
      curY: pt.y,
      dx: 0,
      dy: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      !joyRef.current.active ||
      joyRef.current.source !== 'stage' ||
      joyRef.current.pointerId !== e.pointerId
    ) {
      return;
    }
    const pt = toStageCoords(e.clientX, e.clientY);
    const rx = pt.x - joyRef.current.originX;
    const ry = pt.y - joyRef.current.originY;
    const dist = Math.hypot(rx, ry);
    const maxR = 38;
    const clamped = Math.min(1, dist / maxR);
    joyRef.current.curX = pt.x;
    joyRef.current.curY = pt.y;
    if (dist > 3) {
      joyRef.current.dx = (rx / dist) * clamped;
      joyRef.current.dy = (ry / dist) * clamped;
    } else {
      joyRef.current.dx = 0;
      joyRef.current.dy = 0;
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyRef.current.source === 'stage' && joyRef.current.pointerId === e.pointerId) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Safe cleanup
      }
      joyRef.current.active = false;
      joyRef.current.source = null;
      joyRef.current.pointerId = null;
      joyRef.current.dx = 0;
      joyRef.current.dy = 0;
    }
  };

  const activeTier = getTowerBiomeTheme(hudState.room, hudState.sagaId);
  const activeSagaObj = getSagaById(hudState.sagaId);

  const activePlayerSnapshot = useMemo(
    () => ({
      charId: warrior.id,
      name: warrior.name,
      stageName: activeStage.stageName,
      stageIndex: activeStage.stageIndex,
      effectiveLevel: activeStage.effectiveLevel,
      profile: playerChibiProfile,
      radius: PLAYER_RADIUS,
      levelLabel: activeStage.stageName
        ? `Lv.${activeStage.effectiveLevel} ${activeStage.stageName}`
        : `Lv.${activeStage.effectiveLevel} ${warrior.name}`,
      hpPct: hudState.hp / Math.max(1, hudState.maxHp),
      shieldCharges: hudState.shield,
      equippedAccessories,
    }),
    [
      warrior.id,
      warrior.name,
      activeStage.stageName,
      activeStage.stageIndex,
      activeStage.effectiveLevel,
      playerChibiProfile,
      hudState.hp,
      hudState.maxHp,
      hudState.shield,
      equippedAccessories,
    ]
  );

  // ================= LOBBY VIEW =================
  if (screen === 'LOBBY') {
    const unlockedCount = ANIME_SAGAS.filter(
      (s) => sagaProgressMap[s.id]?.unlocked
    ).length;

    const unlockedCheckpoints = selectedSagaEntry.checkpoints || [];
    const latestCheckpoint =
      unlockedCheckpoints.length > 0 ? Math.max(...unlockedCheckpoints) : null;
    const completedDailyCount = dailyMissionsSnapshot.missions.filter(
      (m) => m.completed
    ).length;
    const sagaCarryover = isTorre
      ? computeTowerCrossSagaCarryover(
          sagaProgressMap,
          roomSagaProgressForCarry,
          selectedSaga.id
        )
      : computeCrossSagaCarryover(sagaProgressMap, selectedSaga.id);

    const previewFloorNum = Math.max(1, selectedSagaEntry.bestWave || 1);
    const previewBiome = getTowerBiomeTheme(previewFloorNum, selectedSaga.id);
    const previewAscent = isTorre ? getTowerAscentFloorInfo(previewFloorNum) : null;

    return (
      <div className="flex flex-col gap-3">
        {/* Compact Hero & Currency Header */}
        <section
          className={`rounded-2xl border p-3.5 sm:p-4 shadow-[0_14px_34px_rgba(0,0,0,0.45)] ${
            isTorre
              ? 'bg-[radial-gradient(circle_at_15%_15%,rgba(230,33,41,0.16),#090B10_72%)]'
              : 'bg-[radial-gradient(circle_at_15%_15%,rgba(45,212,191,0.11),#090B10_72%)]'
          }`}
          style={{
            borderColor: isTorre ? 'rgba(230,33,41,0.55)' : `${SECONDARY_CURRENCY_COLOR}55`,
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <ChibiPortrait3D
                charId={warrior.id}
                stageIndex={activeStage.stageIndex}
                stageName={activeStage.stageName}
                level={activeStage.effectiveLevel}
                auraColor={playerChibiProfile.trimColor || warrior.auraColor}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="text-[10.5px] font-black uppercase tracking-wider leading-tight"
                    style={{ color: isTorre ? '#E62129' : SECONDARY_CURRENCY_COLOR }}
                  >
                    {isTorre
                      ? 'Modo Torre · Ascenso Extremo · Bloques ×5 y Jefes ×10'
                      : 'Modo Salas · 12 Sagas × 100 Oleadas · Jefes ×10 y ×25'}
                  </span>
                  {isTorre && (
                    <span className="px-1.5 py-0.5 rounded bg-[#E62129]/15 border border-[#E62129]/45 text-[9.5px] font-black uppercase text-rose-200">
                      Alta exigencia
                    </span>
                  )}
                </div>
                <h2 className="text-base sm:text-lg font-black text-[#F1F5F9] leading-tight flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mt-0.5">
                  <span>{warrior.name}</span>
                  <span
                    className="text-xs sm:text-sm font-extrabold"
                    style={{ color: playerChibiProfile.trimColor || warrior.auraColor }}
                  >
                    {activeStage.stageName}
                  </span>
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#8A92A2] mt-0.5 tabular-nums">
                  <span>Nv.{lv.level}</span>
                  <span>·</span>
                  <span>Sagas {unlockedCount}/12</span>
                  <span>·</span>
                  <span className="text-amber-300 font-bold">
                    {isTorre ? `Récord: Piso ${bestFloor}/100` : `Récord: Sala ${bestFloor}/100`}
                  </span>
                  <span>·</span>
                  <span className="text-teal-300 font-bold">
                    ATK {lobbyEffectiveStats.totalAtkWithEquip} · HP {lobbyEffectiveStats.totalHpWithEquip}
                  </span>
                  {lobbyEffectiveStats.activeSets.length > 0 && (
                    <span className="text-amber-300 font-bold">
                      · {lobbyEffectiveStats.activeSets.length} set(s)
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-start lg:self-center">
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Silenciar efectos' : 'Activar efectos'}
                className="min-h-[42px] px-3 rounded-xl bg-[#07080B] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9] inline-flex items-center gap-1.5"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#2DD4BF]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#8A92A2]" />
                )}
              </button>
              <div className="rounded-xl border border-[#FACC15]/40 bg-[#07080B] px-3 py-1.5 text-right tabular-nums">
                <div className="text-[9px] font-bold uppercase text-[#FACC15]">Monedas</div>
                <div className="text-xs sm:text-sm font-black text-[#FACC15]">
                  🪙 {primaryCoinsBalance.toLocaleString('es-ES')}
                </div>
              </div>
              <div
                className="rounded-xl border bg-[#07080B] px-3 py-1.5 text-right tabular-nums"
                style={{ borderColor: `${SECONDARY_CURRENCY_COLOR}55` }}
              >
                <div
                  className="text-[9px] font-bold uppercase"
                  style={{ color: SECONDARY_CURRENCY_COLOR }}
                >
                  {SECONDARY_CURRENCY_NAME}
                </div>
                <div
                  className="text-xs sm:text-sm font-black"
                  style={{ color: SECONDARY_CURRENCY_COLOR }}
                >
                  {SECONDARY_CURRENCY_ICON} {secondaryBalance.toLocaleString('es-ES')}
                </div>
              </div>
            </div>
          </div>

          {/* 12-Saga Selector Carousel */}
          <div className="mt-3.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-black text-white uppercase tracking-wider">
                {isTorre
                  ? 'Torres de Ascenso · 10 Torres (100 Pisos)'
                  : 'Zona de Combate · Sagas (100 Oleadas)'}
              </span>
              <span className="text-[10.5px] text-slate-400">
                {isTorre
                  ? 'Reglas por piso/bloque · Bendiciones cada 5 pisos y Cofre por récord cada 25'
                  : 'Botín garantizado Épico/Legendario/Mítico cada 25 salas'}
              </span>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1.5 snap-x">
              {ANIME_SAGAS.map((saga) => {
                const entry = sagaProgressMap[saga.id];
                const isUnlocked = Boolean(entry?.unlocked);
                const isCompleted = Boolean(entry?.completed);
                const isSelected = selectedSagaId === saga.id;
                const best = entry?.bestWave || 0;
                return (
                  <button
                    key={saga.id}
                    type="button"
                    onClick={() => setSelectedSagaId(saga.id)}
                    className={`snap-start shrink-0 w-[154px] rounded-xl border p-2 text-left transition ${
                      isSelected
                        ? isTorre
                          ? 'bg-[#180B10] ring-1 ring-[#E62129]/70'
                          : 'bg-[#101827] ring-1 ring-teal-400/60'
                        : isUnlocked
                        ? 'bg-[#07080B] border-[#1B1E26] hover:border-slate-600'
                        : 'bg-[#050609] border-[#141720] opacity-70'
                    }`}
                    style={
                      isSelected ? { borderColor: isTorre ? '#E62129' : saga.accentColor } : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-base">{saga.badgeIcon}</span>
                      {isCompleted ? (
                        <span className="text-[10px] font-black text-emerald-400 inline-flex items-center gap-0.5">
                          <CheckCircle2 className="w-3 h-3" /> 100%
                        </span>
                      ) : isUnlocked ? (
                        <span
                          className="text-[10px] font-black tabular-nums"
                          style={{ color: saga.accentColor }}
                        >
                          {best}/100
                        </span>
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-slate-500" />
                      )}
                    </div>
                    <div className="text-xs font-black text-white truncate mt-0.5">
                      {saga.order}. {saga.shortTitle}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {saga.animeFocus}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Combat Card: Tactical Preview + Risk Pact + Boost Banners + Launch */}
          <div
            className="mt-2 rounded-xl border bg-[#07080B] p-3.5 space-y-3"
            style={{
              borderColor: isTorre ? 'rgba(230,33,41,0.45)' : `${selectedSaga.accentColor}44`,
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{selectedSaga.badgeIcon}</span>
                  <h3 className="text-sm sm:text-base font-black text-white truncate">
                    {selectedSaga.title}
                  </h3>
                </div>
                <p className="text-[11px] text-slate-400">{selectedSaga.subtitle}</p>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs font-black tabular-nums text-teal-300">
                  {isTorre
                    ? `Mejor piso: ${selectedSagaEntry.bestWave}/100`
                    : `Mejor oleada: ${selectedSagaEntry.bestWave}/100`}
                </div>
                <div className="text-[10px] font-bold text-slate-400 tabular-nums">
                  Récord global: {isTorre ? 'Piso' : 'Sala'} {bestFloor}/100
                </div>
                {(sagaCarryover.carryoverKiPct > 0 || sagaCarryover.carryoverDmgBonusPct > 0) && (
                  <div className="text-[10px] font-bold text-amber-300 tabular-nums">
                    Conservación: +{sagaCarryover.carryoverKiPct}% Ki inicial
                    {sagaCarryover.carryoverDmgBonusPct > 0
                      ? ` · +${sagaCarryover.carryoverDmgBonusPct}% Poder`
                      : ''}
                    {isTorre && 'inheritedMastery' in sagaCarryover && sagaCarryover.inheritedMastery > 0
                      ? ` · Maestría +${sagaCarryover.inheritedMastery}`
                      : ''}
                  </div>
                )}
              </div>
            </div>

            {/* Vista Previa Táctica del Piso / Sala */}
            <div
              className="rounded-xl border p-2.5 flex flex-wrap items-center justify-between gap-2"
              style={{
                borderColor: `${previewBiome.accentColor}55`,
                background: `linear-gradient(125deg, ${previewBiome.floorBase}88, #06080D 78%)`,
              }}
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-300">
                  Vista Previa Táctica · {isTorre ? `Piso ${previewFloorNum}` : `Sala ${previewFloorNum}`}
                </div>
                <div className="text-xs font-black text-white flex flex-wrap items-center gap-1.5">
                  <span style={{ color: previewBiome.accentColor }}>{previewBiome.name}</span>
                  <span className="text-slate-400 font-bold">· {previewBiome.modifierLabel}</span>
                </div>
                {previewAscent && (
                  <div className="text-[10.5px] font-bold" style={{ color: previewAscent.modifier.color }}>
                    Torre {previewAscent.towerRoman} · Modificador: {previewAscent.modifier.label} —{' '}
                    <span className="text-slate-300 font-normal">{previewAscent.modifier.shortRule}</span>
                  </div>
                )}
              </div>
              <div className="text-[10px] font-black px-2.5 py-1 rounded-lg bg-[#05070B]/90 border border-[#1E2534] text-slate-200 tabular-nums shrink-0">
                {isTorre
                  ? 'Max 5 enemigos · Mascotas élite · Jefes ×5/×10'
                  : 'Max 5 enemigos · Escala fase c/10 oleadas'}
              </div>
            </div>

            {!selectedSagaEntry.unlocked ? (
              <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                <Lock className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  {isTorre ? (
                    <>
                      Torre bloqueada. Alcanza el <strong>Piso 20</strong> de{' '}
                      <strong>{getSagaById(selectedSaga.unlocksAfterSagaId).shortTitle}</strong> para desbloquearla.
                    </>
                  ) : (
                    <>
                      Saga bloqueada. Completa la <strong>Sala 100</strong> de{' '}
                      <strong>{getSagaById(selectedSaga.unlocksAfterSagaId).shortTitle}</strong> para desbloquearla.
                    </>
                  )}
                </span>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {RISK_PACT_OPTIONS.map((pact) => {
                    const isSel = selectedRiskPact === pact.id;
                    return (
                      <button
                        key={pact.id}
                        type="button"
                        onClick={() => setSelectedRiskPact(pact.id)}
                        className={`min-h-[52px] rounded-xl border px-3 py-2 text-left transition ${
                          isSel
                            ? 'bg-[#101625] text-white'
                            : 'bg-[#05070B] border-[#181D29] text-slate-300 hover:border-slate-600'
                        }`}
                        style={
                          isSel
                            ? {
                                borderColor: pact.color,
                                boxShadow: `0 0 14px ${pact.color}24`,
                              }
                            : undefined
                        }
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className="text-xs font-black truncate"
                            style={{ color: isSel ? pact.color : '#E2E8F0' }}
                          >
                            {pact.label}
                          </span>
                          <span className="text-[10px] font-black text-amber-300 shrink-0">
                            {pact.badge}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
                          {pact.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {(lobbyCombatScaling.furyActive || (user.salasWorkoutBoost?.charges || 0) > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {lobbyCombatScaling.furyActive && (
                      <div className="rounded-xl border border-rose-500/55 bg-gradient-to-r from-[#22090D] to-[#120A10] px-3 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-black text-rose-300 flex items-center gap-1">
                            <Flame className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                            <span>Furia +{lobbyCombatScaling.furyAtkBonusPct}% ATK</span>
                          </div>
                          <div className="text-[10px] text-rose-100/75 truncate">
                            Activa en combate
                          </div>
                        </div>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/45 text-rose-200 tabular-nums shrink-0">
                          {formatFuryCountdown(lobbyCombatScaling.furyRemainingMs)}
                        </span>
                      </div>
                    )}
                    {(user.salasWorkoutBoost?.charges || 0) > 0 && (
                      <div className="rounded-xl border border-[#FACC15]/55 bg-[#161306] px-3 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-black text-[#FACC15] flex items-center gap-1">
                            <Flame className="w-3.5 h-3.5 shrink-0" />
                            <span>Impulso Entreno ×{user.salasWorkoutBoost?.charges}</span>
                          </div>
                          <div className="text-[10px] text-amber-100/75 truncate">
                            +25 HP, +12% daño, +1 Escudo
                          </div>
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-[#FACC15] text-slate-950 shrink-0">
                          Listo
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => startNewTowerRun(selectedSaga.id, 1)}
                    className="af-crimson-btn sm:col-span-2 min-h-[48px] px-4 rounded-xl text-white font-black text-sm inline-flex items-center justify-center gap-2 transition active:scale-[0.98]"
                  >
                    <Swords className="w-4 h-4" />
                    <span className="truncate">
                      {isTorre
                        ? `INICIAR PISO 1 · ${selectedSaga.shortTitle}`
                        : `INICIAR SALA 1 · ${selectedSaga.shortTitle}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!latestCheckpoint}
                    onClick={() =>
                      latestCheckpoint && startNewTowerRun(selectedSaga.id, latestCheckpoint)
                    }
                    className={`min-h-[48px] px-3 rounded-xl border font-black text-xs inline-flex items-center justify-center gap-1.5 transition ${
                      latestCheckpoint
                        ? isTorre
                          ? 'bg-[#190B0E] border-[#E62129]/60 text-rose-200 hover:bg-[#260E14] active:scale-[0.98]'
                          : 'bg-[#0E1726] border-[#2DD4BF]/60 text-teal-200 hover:bg-[#15243A] active:scale-[0.98]'
                        : 'bg-[#050609] border-[#161922] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {latestCheckpoint ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>
                          {isTorre
                            ? `Checkpoint Piso ${latestCheckpoint}`
                            : `Checkpoint Sala ${latestCheckpoint}`}
                        </span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>{isTorre ? 'Checkpoint P.11+' : 'Checkpoint S.26+'}</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Clean Aligned 6-Control Loadout & Extras Grid */}
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() =>
                setLobbyDrawer((d) => (d === 'technique' ? 'none' : 'technique'))
              }
              className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 transition truncate ${
                lobbyDrawer === 'technique'
                  ? isTorre
                    ? 'bg-[#180B0E] border-[#E62129] text-white'
                    : 'bg-[#0C1919] border-[#2DD4BF] text-teal-200'
                  : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-slate-600'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" />
              <span className="truncate">Técnica: {SKILL_SLOT_LABELS[selectedSkillSlot]}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLobbyDrawer((d) => (d === 'pets' ? 'none' : 'pets'));
                if ((user.newContentIndicators?.pets?.length || 0) > 0) {
                  onAcknowledgeNewContent?.('pets');
                }
              }}
              className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 transition truncate ${
                lobbyDrawer === 'pets'
                  ? 'bg-[#1A1408] border-[#FACC15] text-amber-200'
                  : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-amber-400/50'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">
                Mascota{equippedPet ? `: ${equippedPet.name}` : ` (${ownedPetIds.length})`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLobbyDrawer((d) => (d === 'accessories' ? 'none' : 'accessories'));
                if ((user.newContentIndicators?.accessories?.length || 0) > 0) {
                  onAcknowledgeNewContent?.('accessories');
                }
              }}
              className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 transition truncate ${
                lobbyDrawer === 'accessories'
                  ? 'bg-[#0C1919] border-[#2DD4BF] text-teal-200'
                  : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-teal-400/50'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" />
              <span className="truncate">Equipo ({equippedAccessories.length}/9)</span>
              {(user.newContentIndicators?.accessories?.length || 0) > 0 && (
                <span className="px-1 rounded bg-emerald-500/20 text-[9px] text-emerald-300 shrink-0">
                  Nuevo
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setLobbyDrawer((d) => (d === 'checkpoints' ? 'none' : 'checkpoints'))
              }
              className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 transition truncate ${
                lobbyDrawer === 'checkpoints'
                  ? isTorre
                    ? 'bg-[#180B0E] border-[#E62129] text-white'
                    : 'bg-[#0C1919] border-teal-400 text-teal-200'
                  : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-slate-600'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-teal-300 shrink-0" />
              <span className="truncate">
                Checkpoints ({unlockedCheckpoints.length}/{activeCheckpointsList.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCodexTab('synergies');
                setCodexOpen(true);
              }}
              className="min-h-[40px] px-2.5 rounded-xl border border-[#1B1E26] bg-[#07080B] hover:border-[#FACC15]/50 text-xs font-black text-slate-300 inline-flex items-center justify-center gap-1.5 transition truncate"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
              <span className="truncate">
                Boosts y Sinergias ({(user.discoveredRoomUpgrades || []).length}/
                {RUN_UPGRADES_CATALOG.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setLobbyDrawer((d) => (d === 'missions' ? 'none' : 'missions'))
              }
              className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 transition truncate ${
                lobbyDrawer === 'missions'
                  ? 'bg-emerald-950/35 border-emerald-400 text-emerald-200'
                  : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-emerald-400/50'
              }`}
            >
              <Target className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="truncate">Misiones ({completedDailyCount}/3)</span>
            </button>
          </div>
        </section>

        {lobbyDrawer === 'technique' && (
          <section className="rounded-2xl border border-[#2DD4BF]/35 bg-[#0A0B0F] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-white">
                Técnica de Auto-Ataque ({activeStage.stageName})
              </span>
              <span
                className="text-[11px] font-bold"
                style={{ color: playerProjVisual.color }}
              >
                {playerProjVisual.skillName}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(['physical', 'special', 'ultimate'] as RoomSkillSlot[]).map((slot) => {
                const skill = warriorMoveset[slot];
                const isSelected = selectedSkillSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => handleChangeSkillSlot(slot)}
                    className={`min-h-[48px] text-left rounded-xl border px-3 py-2 transition ${
                      isSelected
                        ? 'bg-[#101827] border-[#2DD4BF] text-white'
                        : 'bg-[#07080B] border-[#1B1E26] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                      {SKILL_SLOT_LABELS[slot]}
                    </div>
                    <div className="text-xs font-black leading-tight mt-0.5">
                      {skill.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {lobbyDrawer === 'checkpoints' && (
          <section className="rounded-2xl border border-[#2DD4BF]/35 bg-[#0A0B0F] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="text-xs font-black text-white">
                {isTorre
                  ? `Checkpoints de Torre · ${selectedSaga.shortTitle} (Pisos 11–91)`
                  : `Checkpoints post-jefe de ${selectedSaga.shortTitle} (26 / 51 / 76)`}
              </span>
              <span className="text-[10.5px] text-slate-400">
                {isTorre
                  ? 'Tras cada Jefe de Torre (×10) · Entras con fase y 1 de 3 boosts'
                  : 'Tras Jefe 25/50/75 · Eliges 1 de 3 boosts y cofres cada 25 salas'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {activeCheckpointsList.map((cp) => {
                const unlockedCp = selectedSagaEntry.checkpoints.includes(cp);
                return (
                  <button
                    key={cp}
                    type="button"
                    disabled={!unlockedCp}
                    onClick={() => startNewTowerRun(selectedSaga.id, cp)}
                    className={`min-h-[46px] rounded-xl border px-2.5 py-2 text-xs font-black flex flex-col items-center justify-center transition ${
                      unlockedCp
                        ? 'bg-[#0E1726] border-[#2DD4BF]/55 text-teal-200 hover:bg-[#15243A] active:scale-95'
                        : 'bg-[#050609] border-[#161922] text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {!unlockedCp && <Lock className="w-3 h-3" />}
                      {isTorre ? `Piso ${cp}` : `Sala ${cp}`}
                    </span>
                    <span className="text-[9.5px] font-semibold opacity-75">
                      {unlockedCp ? 'Entrar ahora' : 'Bloqueado'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {lobbyDrawer === 'missions' && (
          <section className="rounded-2xl border border-emerald-400/35 bg-[#0A0B0F] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-white flex items-center gap-1.5">
                <Target className="w-4 h-4 text-emerald-300" />
                Misiones Diarias ({completedDailyCount}/3)
              </span>
              <span className="text-[10.5px] text-slate-400">
                Se reinician automáticamente cada día
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {dailyMissionsSnapshot.missions.map((m) => {
                const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
                return (
                  <div
                    key={m.id}
                    className={`rounded-xl border p-2.5 space-y-1.5 ${
                      m.completed
                        ? 'bg-emerald-950/20 border-emerald-400/45'
                        : 'bg-[#07080B] border-[#1B1E26]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-black">
                      <span className="text-white truncate">
                        {m.icon} {m.title}
                      </span>
                      <span className={m.completed ? 'text-emerald-300' : 'text-slate-400'}>
                        {m.progress}/{m.target}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#151822] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: m.completed ? '#34D399' : '#2DD4BF',
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                      <span>
                        {SECONDARY_CURRENCY_ICON} +{m.rewardSecondary} · 🪙 +{m.rewardCoins} · +{m.rewardXp} XP
                      </span>
                      <span className={m.completed ? 'text-emerald-300 font-bold' : 'text-slate-500'}>
                        {m.completed ? '✓ Listo' : 'Activa'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Boosts & Synergies Collection Modal */}
        {codexOpen && (
          <div className="fixed inset-0 z-[130] bg-[#030406]/88 flex items-center justify-center p-3 sm:p-4">
            <div className="w-full max-w-2xl max-h-[88dvh] rounded-2xl border border-[#2DD4BF]/45 bg-[#0A0B0F] flex flex-col overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#1B1E26]">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#FACC15]" />
                    Colección de Boosts y Sinergias
                  </h3>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    Descubiertos en Salas: {(user.discoveredRoomUpgrades || []).length}/
                    {RUN_UPGRADES_CATALOG.length} boosts ·{' '}
                    {(user.discoveredRoomSynergies || []).length}/
                    {BOOST_SYNERGIES.length} sinergias
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCodexOpen(false)}
                  aria-label="Cerrar colección"
                  className="min-h-[38px] min-w-[38px] rounded-xl border border-[#1B1E26] bg-[#07080B] text-slate-300 hover:text-white flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-4 pt-3 pb-2 flex flex-wrap items-center gap-2 border-b border-[#151822]">
                <button
                  type="button"
                  onClick={() => setCodexTab('synergies')}
                  className={`min-h-[36px] px-3 rounded-xl border text-xs font-black transition ${
                    codexTab === 'synergies'
                      ? 'bg-[#FACC15] text-slate-950 border-[#FACC15]'
                      : 'bg-[#07080B] border-[#1B1E26] text-slate-300'
                  }`}
                >
                  🔗 Sinergias ({(user.discoveredRoomSynergies || []).length}/
                  {BOOST_SYNERGIES.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCodexTab('boosts')}
                  className={`min-h-[36px] px-3 rounded-xl border text-xs font-black transition ${
                    codexTab === 'boosts'
                      ? 'bg-[#2DD4BF] text-slate-950 border-[#2DD4BF]'
                      : 'bg-[#07080B] border-[#1B1E26] text-slate-300'
                  }`}
                >
                  ⚡ Boosts ({(user.discoveredRoomUpgrades || []).length}/
                  {RUN_UPGRADES_CATALOG.length})
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-3">
                {codexTab === 'synergies' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {BOOST_SYNERGIES.map((syn) => {
                      const discoveredSyns = new Set(user.discoveredRoomSynergies || []);
                      const discoveredUps = new Set(user.discoveredRoomUpgrades || []);
                      const isDiscovered = discoveredSyns.has(syn.id);
                      return (
                        <div
                          key={syn.id}
                          className={`rounded-xl border p-3 space-y-2 ${
                            isDiscovered
                              ? 'bg-[#0D1320] border-amber-400/50'
                              : 'bg-[#06080C] border-[#1B1E26] opacity-85'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-xs font-black inline-flex items-center gap-1.5"
                              style={{ color: isDiscovered ? syn.accent : '#94A3B8' }}
                            >
                              <span>{syn.icon}</span>
                              <span>{syn.title}</span>
                            </span>
                            <span
                              className={`text-[10px] font-black px-1.5 py-0.5 rounded border ${
                                isDiscovered
                                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                                  : 'bg-[#0A0B0F] border-[#1B1E26] text-slate-400'
                              }`}
                            >
                              {isDiscovered ? '✓ Descubierta' : 'Por descubrir'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-snug">
                            {isDiscovered
                              ? syn.desc
                              : 'Combina un boost de cada grupo requerido en la misma run.'}
                          </p>
                          <div className="space-y-1 pt-1 border-t border-[#171C28]">
                            {syn.requiredGroups.map((grp, gIdx) => (
                              <div key={gIdx} className="text-[10px] text-slate-400 flex flex-wrap items-center gap-1">
                                <span className="font-bold text-slate-500">
                                  Grupo {gIdx + 1}:
                                </span>
                                {grp.map((upId, uIdx) => {
                                  const upDef = RUN_UPGRADES_CATALOG.find((u) => u.id === upId);
                                  const hasUp = discoveredUps.has(upId);
                                  return (
                                    <span
                                      key={upId}
                                      className={hasUp ? 'text-teal-300 font-bold' : 'text-slate-500'}
                                    >
                                      {hasUp && upDef ? `${upDef.icon} ${upDef.title}` : '???'}
                                      {uIdx < grp.length - 1 ? ' / ' : ''}
                                    </span>
                                  );
                                })}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'all', label: 'Todos' },
                          { id: 'ataque', label: UPGRADE_CATEGORY_LABELS.ataque },
                          { id: 'movilidad', label: UPGRADE_CATEGORY_LABELS.movilidad },
                          { id: 'defensa', label: UPGRADE_CATEGORY_LABELS.defensa },
                          { id: 'elemental', label: UPGRADE_CATEGORY_LABELS.elemental },
                          { id: 'mascota', label: UPGRADE_CATEGORY_LABELS.mascota },
                        ] as const
                      ).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCodexCatFilter(cat.id)}
                          className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-bold transition ${
                            codexCatFilter === cat.id
                              ? 'bg-teal-400/20 border-teal-400 text-teal-200'
                              : 'bg-[#07080B] border-[#1B1E26] text-slate-400'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {RUN_UPGRADES_CATALOG.filter(
                        (u) => codexCatFilter === 'all' || u.category === codexCatFilter
                      ).map((u) => {
                        const isDiscovered = (user.discoveredRoomUpgrades || []).includes(u.id);
                        return (
                          <div
                            key={u.id}
                            className={`rounded-xl border p-2.5 flex items-start gap-2.5 ${
                              isDiscovered
                                ? 'bg-[#0B101B]'
                                : 'bg-[#06070B] border-[#161922] opacity-75'
                            }`}
                            style={
                              isDiscovered ? { borderColor: `${u.accent}55` } : undefined
                            }
                          >
                            <span className="text-lg shrink-0">
                              {isDiscovered ? u.icon : '🔒'}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2 text-[9.5px] font-black uppercase tracking-wider text-slate-400">
                                <span>
                                  {UPGRADE_CATEGORY_LABELS[u.category]} ·{' '}
                                  {UPGRADE_RARITY_LABELS[u.rarity]}
                                </span>
                                <span
                                  className={
                                    isDiscovered ? 'text-emerald-300' : 'text-slate-500'
                                  }
                                >
                                  {isDiscovered ? 'Descubierto' : 'Bloqueado'}
                                </span>
                              </div>
                              <div
                                className="text-xs font-black truncate mt-0.5"
                                style={{ color: isDiscovered ? u.accent : '#64748B' }}
                              >
                                {isDiscovered ? u.title : '??? · Boost por descubrir'}
                              </div>
                              <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                                {isDiscovered
                                  ? u.desc
                                  : 'Elígelo al superar salas para registrarlo en tu colección.'}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Mini Pets Shop & Equip Panel */}
        {lobbyDrawer === 'pets' && (
          <section className="rounded-2xl border border-amber-400/35 bg-[#0A0B0F] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-300" />
                  Mascotas Chibi 3D ({ownedPetIds.length}/{MINI_PETS_CATALOG.length})
                </h3>
                <p className="text-xs text-slate-400">
                  100 compañeros Pokémon, Digimon y Bakugan con rol táctico, favoritas y rango de vínculo.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onOpenPetPack && (
                  <button
                    type="button"
                    onClick={() => setPetShowPacks((v) => !v)}
                    className={`min-h-[38px] px-3 rounded-xl border text-xs font-black inline-flex items-center gap-1.5 transition ${
                      petShowPacks
                        ? 'bg-[#E62129] border-[#E62129] text-white'
                        : 'bg-[#120A0E] border-[#E62129]/60 text-[#FCA5A5] hover:bg-[#E62129]/20'
                    }`}
                  >
                    <PackageOpen className="w-3.5 h-3.5" />
                    {petShowPacks ? 'Ocultar Sobres' : 'Abrir Sobres'}
                  </button>
                )}
                {equippedPet && onEquipPet && (
                  <button
                    type="button"
                    onClick={() => onEquipPet(null)}
                    className="min-h-[38px] px-3 rounded-xl border border-[#1B1E26] bg-[#07080B] text-xs font-bold text-slate-300"
                  >
                    Guardar Mascota
                  </button>
                )}
              </div>
            </div>

            {petShowPacks && onOpenPetPack && (
              <div className="rounded-2xl border border-[#E62129]/35 bg-[#06080D] p-3">
                <PetPackOpenerSection
                  user={user}
                  onEquipPet={onEquipPet}
                  onToggleFavoritePet={onToggleFavoritePet}
                  onOpenPetPack={onOpenPetPack}
                  showCollectionGrid={false}
                  title="Sobres de Mascotas Chibi 3D"
                  subtitle="Consigue las 50 nuevas mascotas en Despertar Chibi, Torre Élite o PvP Élite."
                />
              </div>
            )}

            {/* Franchise + Quick Favorites / Wave 2 Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(['Todas', 'Pokémon', 'Digimon', 'Bakugan'] as const).map((tab) => {
                  const activeTab = petFranchiseFilter === tab;
                  const count =
                    tab === 'Todas'
                      ? MINI_PETS_CATALOG.length
                      : MINI_PETS_CATALOG.filter((p) => p.franchise === tab).length;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setPetFranchiseFilter(tab)}
                      className={`min-h-[34px] px-2.5 rounded-xl border text-xs font-black transition ${
                        activeTab
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-amber-400/50'
                      }`}
                    >
                      {tab} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setPetFavOnly((v) => !v)}
                  className={`min-h-[34px] px-2.5 rounded-xl border text-xs font-black inline-flex items-center gap-1 transition ${
                    petFavOnly
                      ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                      : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-amber-400/40'
                  }`}
                >
                  <Star
                    className="w-3.5 h-3.5"
                    fill={petFavOnly ? 'currentColor' : 'none'}
                  />
                  <span>Favoritas ({favoritePetIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPetNewOnly((v) => !v)}
                  className={`min-h-[34px] px-2.5 rounded-xl border text-xs font-black transition ${
                    petNewOnly
                      ? 'bg-[#E62129] border-[#E62129] text-white'
                      : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-[#E62129]/50'
                  }`}
                >
                  50 Nuevas
                </button>
              </div>
            </div>

            {/* Quick Role Filters */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'Todas', label: 'Todos los roles', color: '#CBD5E1' },
                  {
                    id: 'hostigamiento',
                    label: '⚡ Hostigamiento',
                    color: PET_TACTICAL_ROLE_META.hostigamiento.color,
                  },
                  {
                    id: 'apoyo',
                    label: '🛡️ Apoyo',
                    color: PET_TACTICAL_ROLE_META.apoyo.color,
                  },
                  {
                    id: 'control',
                    label: '💥 Control',
                    color: PET_TACTICAL_ROLE_META.control.color,
                  },
                ] as const
              ).map((rf) => {
                const active = petRoleFilter === rf.id;
                return (
                  <button
                    key={rf.id}
                    type="button"
                    onClick={() => setPetRoleFilter(rf.id)}
                    className="min-h-[32px] px-2.5 rounded-xl border text-[11px] font-black transition"
                    style={{
                      borderColor: active ? rf.color : '#1B1E26',
                      backgroundColor: active ? `${rf.color}22` : '#07080B',
                      color: active ? rf.color : '#94A3B8',
                    }}
                  >
                    {rf.label}
                  </button>
                );
              })}
            </div>

            {(() => {
              const filteredLobbyPets = MINI_PETS_CATALOG.filter((pet) => {
                if (
                  petFranchiseFilter !== 'Todas' &&
                  pet.franchise !== petFranchiseFilter
                ) {
                  return false;
                }
                if (
                  petRoleFilter !== 'Todas' &&
                  getPetTacticalRole(pet) !== petRoleFilter
                ) {
                  return false;
                }
                if (petFavOnly && !favoritePetSet.has(pet.id)) {
                  return false;
                }
                if (petNewOnly && !PET_WAVE_2_IDS.has(pet.id)) {
                  return false;
                }
                return true;
              }).sort((a, b) => {
                const aFav = favoritePetSet.has(a.id) ? 1 : 0;
                const bFav = favoritePetSet.has(b.id) ? 1 : 0;
                if (aFav !== bFav) return bFav - aFav;
                const aOwn = ownedPetIds.includes(a.id) ? 1 : 0;
                const bOwn = ownedPetIds.includes(b.id) ? 1 : 0;
                if (aOwn !== bOwn) return bOwn - aOwn;
                return 0;
              });

              if (filteredLobbyPets.length === 0) {
                return (
                  <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] p-4 text-center text-xs text-slate-400">
                    No hay mascotas que coincidan con los filtros activos.
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[520px] overflow-y-auto pr-1">
                  {filteredLobbyPets.map((pet) => {
                    const owned = ownedPetIds.includes(pet.id);
                    const isFav = favoritePetSet.has(pet.id);
                    const isEq = equippedPet?.id === pet.id;
                    const canCoins = primaryCoinsBalance >= pet.priceCoins;
                    const canSec = secondaryBalance >= pet.priceSecondary;
                    const rarityMeta = PET_RARITY_LABELS[pet.rarity];
                    const tRole = getPetTacticalRole(pet);
                    const tMeta = PET_TACTICAL_ROLE_META[tRole];
                    const dupCount = getPetDuplicateCount(user, pet.id);
                    const mastery = getPetMasteryBonus(dupCount);
                    const isWave2 = PET_WAVE_2_IDS.has(pet.id);

                    return (
                      <div
                        key={pet.id}
                        className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${
                          isEq
                            ? 'bg-[#121926] border-amber-400'
                            : 'bg-[#07080B] border-[#1B1E26]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className="w-16 h-16 rounded-xl border bg-[radial-gradient(circle_at_50%_40%,#141B29_0%,#04060A_85%)] flex items-center justify-center shrink-0 p-1"
                            style={{
                              borderColor: `${pet.accentColor}66`,
                              boxShadow: `inset 0 0 14px ${pet.accentColor}26`,
                            }}
                          >
                            <PetAvatar
                              pet={pet}
                              size="md"
                              className="w-full h-full"
                              force3DOnly
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <div className="text-[10px] font-black uppercase tracking-wider flex flex-wrap items-center gap-1">
                                <span style={{ color: pet.accentColor }}>
                                  {pet.franchise}
                                </span>
                                <span className="text-slate-600">·</span>
                                <span style={{ color: rarityMeta.color }}>
                                  {rarityMeta.label}
                                </span>
                              </div>
                              {owned && onToggleFavoritePet && (
                                <button
                                  type="button"
                                  onClick={() => onToggleFavoritePet(pet.id)}
                                  className={`p-1 rounded-lg transition ${
                                    isFav
                                      ? 'text-amber-300 bg-amber-400/15'
                                      : 'text-slate-500 hover:text-amber-200'
                                  }`}
                                  title={isFav ? 'Quitar favorita' : 'Marcar favorita'}
                                >
                                  <Star
                                    className="w-3.5 h-3.5"
                                    fill={isFav ? 'currentColor' : 'none'}
                                  />
                                </button>
                              )}
                            </div>
                            <div className="text-sm font-black text-white truncate">
                              {pet.name}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] mt-0.5">
                              <span
                                className="font-black uppercase"
                                style={{ color: tMeta.color }}
                              >
                                {tMeta.label}
                              </span>
                              <span className="text-slate-600">·</span>
                              <span className="text-slate-400">
                                {PET_ROLE_LABELS[pet.role]}
                              </span>
                              {isWave2 && (
                                <span className="px-1 rounded bg-[#E62129]/20 text-[#FCA5A5] text-[9px] font-black">
                                  NUEVA
                                </span>
                              )}
                              {owned && dupCount > 0 && (
                                <span className="text-amber-300 font-black">
                                  Nv.{mastery.level} (+{mastery.powerBonusPct}%)
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-bold text-teal-300 mt-0.5 truncate">
                              {pet.abilityLabel}
                            </div>
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-400 leading-snug">
                          {pet.description}
                        </p>

                        {owned ? (
                          <button
                            type="button"
                            onClick={() => onEquipPet?.(pet.id)}
                            className={`min-h-[40px] w-full rounded-xl text-xs font-black transition ${
                              isEq
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-[#111827] border border-teal-400/50 text-teal-200 hover:bg-teal-500/15'
                            }`}
                          >
                            {isEq ? '✓ Equipada en Combate' : 'Equipar Mascota'}
                          </button>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={!canCoins || !onBuyPet}
                              onClick={() => onBuyPet?.(pet.id, 'coins')}
                              className={`min-h-[40px] px-2 rounded-xl border text-[11px] font-black inline-flex items-center justify-center gap-1 tabular-nums transition ${
                                canCoins
                                  ? 'bg-amber-400/15 border-amber-400/60 text-amber-200 hover:bg-amber-400/25'
                                  : 'bg-[#050609] border-[#171A23] text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              <Coins className="w-3.5 h-3.5" />
                              {pet.priceCoins.toLocaleString('es-ES')}
                            </button>
                            <button
                              type="button"
                              disabled={!canSec || !onBuyPet}
                              onClick={() => onBuyPet?.(pet.id, 'secondary')}
                              className={`min-h-[40px] px-2 rounded-xl border text-[11px] font-black inline-flex items-center justify-center gap-1 tabular-nums transition ${
                                canSec
                                  ? 'bg-teal-400/15 border-teal-400/60 text-teal-200 hover:bg-teal-400/25'
                                  : 'bg-[#050609] border-[#171A23] text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              <span>{SECONDARY_CURRENCY_ICON}</span>
                              {pet.priceSecondary.toLocaleString('es-ES')}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </section>
        )}

        {lobbyDrawer === 'accessories' && (
          <AccessoryShopPanel
            user={user}
            onBuyAccessory={onBuyAccessory}
            onEquipAccessory={onEquipAccessory}
            onEquipBestAccessories={onEquipBestAccessories}
            onOpenAccessorySupplyBox={onOpenAccessorySupplyBox}
            compact
          />
        )}
      </div>
    );
  }

  // ================= ACTIVE PLAY / PAUSED / UPGRADE / RESPITE / SAGA_VICTORY / GAME_OVER (TRUE FULLSCREEN) =================
  const fullscreenContent = (
    <div
      ref={fullscreenRootRef}
      className="fixed inset-0 z-[120] h-[100dvh] w-screen bg-[#04060A] overflow-hidden select-none"
    >
      {/* Persistent Fullscreen Three.js 3D Chibi Arena (No teardown between waves) */}
      <ChibiArenaStage
        arenaW={ARENA_W}
        arenaH={ARENA_H}
        wallPad={WALL_PAD}
        wallTop={WALL_TOP}
        theme={activeTier}
        mode={isTorre ? 'torre' : 'salas'}
        roomNumber={hudState.room}
        obstacles={activeWaveMeta.obstacles}
        portalOpen={activeWaveMeta.portalOpen}
        waveKey={activeWaveMeta.waveKey}
        isBossRoom={isTorre ? hudState.room % 5 === 0 : isTowerBossWave(hudState.room)}
        milestoneFlashKey={milestoneFlashKey}
        finisherFlashKey={finisherFlashKey}
        finisherIsBoss={finisherOverlay.isBoss}
        playerMeta={activePlayerSnapshot}
        enemies={activeWaveMeta.enemies}
        equippedPet={equippedPet}
        domRegistryRef={domRegistryRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      />

      {isTorre && hudState.towerModNotice && screen === 'PLAYING' && !hudState.isTransforming && (
        <div className="pointer-events-none fixed inset-x-0 top-[15%] z-20 flex justify-center px-4">
          <div
            className="salas-modal-enter max-w-xs w-full rounded-xl border-2 bg-[#070A12]/95 px-3.5 py-2 text-center shadow-2xl"
            style={{ borderColor: hudState.towerModNotice.color }}
          >
            <div className="text-[9.5px] font-black uppercase tracking-wider text-slate-300">
              {hudState.towerModNotice.floorTag}
            </div>
            <div
              className="text-xs sm:text-sm font-black mt-0.5"
              style={{ color: hudState.towerModNotice.color }}
            >
              {hudState.towerModNotice.label}
            </div>
            <div className="text-[10.5px] text-slate-200 leading-snug mt-0.5">
              {hudState.towerModNotice.shortRule}
            </div>
          </div>
        </div>
      )}

      {hudState.obstacleNotice &&
        screen === 'PLAYING' &&
        !hudState.isTransforming &&
        !(isTorre && hudState.towerModNotice) && (
          <div className="pointer-events-none fixed inset-x-0 top-[15%] z-20 flex justify-center px-4">
            <div
              className="salas-modal-enter max-w-[270px] w-full rounded-xl border bg-[#060912]/92 px-3 py-1.5 text-center shadow-xl"
              style={{ borderColor: `${hudState.obstacleNotice.color}99` }}
            >
              <div
                className="text-[11px] font-black tracking-wide flex items-center justify-center gap-1"
                style={{ color: hudState.obstacleNotice.color }}
              >
                <span>{hudState.obstacleNotice.icon}</span>
                <span>{hudState.obstacleNotice.label}</span>
              </div>
              <div className="text-[10px] text-slate-200 leading-tight mt-0.5">
                {hudState.obstacleNotice.desc}
              </div>
            </div>
          </div>
        )}

      {hudState.isTransforming && screen === 'PLAYING' && (
        <div className="pointer-events-none fixed inset-x-0 top-[21%] z-20 flex justify-center px-4">
          <div className="px-4 py-2 rounded-xl border-2 border-[#FACC15] bg-[#140F04]/95 text-xs sm:text-sm font-black uppercase tracking-wider text-[#FEF08A] shadow-2xl">
            {hudState.transformLabel || `✨ ¡TRANSFORMACIÓN: ${hudState.stageName}!`}
          </div>
        </div>
      )}

      {finisherOverlay.active && screen === 'PLAYING' && !hudState.isTransforming && (
        <div className="pointer-events-none fixed inset-x-0 top-[24%] z-20 flex justify-center px-4">
          <div
            className={`px-4 py-2 rounded-xl border-2 text-xs sm:text-sm font-black uppercase tracking-wider shadow-2xl ${
              finisherOverlay.isBoss
                ? 'bg-[#171104]/95 border-[#FACC15] text-[#FACC15]'
                : 'bg-[#07151C]/95 border-[#2DD4BF] text-[#E0F2FE]'
            }`}
          >
            {finisherOverlay.label}
          </div>
        </div>
      )}

      {/* Smooth Compositor Room Transition Veil */}
      {activeWaveMeta.waveKey > 0 && screen === 'PLAYING' && (
        <div
          key={`veil_${activeWaveMeta.waveKey}`}
          className="salas-room-veil pointer-events-none fixed inset-0 z-[15]"
          style={{
            background: `radial-gradient(circle at 50% 42%, ${activeTier.accentColor}22 0%, #030408 82%)`,
          }}
        />
      )}

      {/* Clean Floating Top HUD Matching Visual Hierarchy (1797300662372.jpg) */}
      <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 max-w-[680px] mx-auto px-2 sm:px-3 pt-[max(5px,env(safe-area-inset-top))] pb-0.5 flex flex-col gap-1">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-1.5 sm:gap-2">
          {/* Top-Left: HP Bar + Sala/Floor & Saga + Mini Portrait */}
          <div className="min-w-0 flex items-start gap-1.5">
            <div className="hidden sm:block scale-75 origin-top-left shrink-0 -mr-2 -mt-1">
              <ChibiPortrait3D
                charId={warrior.id}
                stageIndex={activeStage.stageIndex}
                stageName={activeStage.stageName}
                level={activeStage.effectiveLevel}
                auraColor={playerChibiProfile.trimColor || warrior.auraColor}
                size="sm"
              />
            </div>
            <div className="min-w-0 flex-1 max-w-[168px] flex flex-col gap-0.5">
              <div className="relative h-4 sm:h-[18px] rounded-full bg-[#060910]/90 border border-[#324056] overflow-hidden shadow-md">
                <div
                  className="h-full bg-gradient-to-r from-[#16A34A] via-[#22C55E] to-[#4ADE80] transition-[width] duration-150"
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, (hudState.hp / Math.max(1, hudState.maxHp)) * 100)
                    )}%`,
                  }}
                />
                <div
                  className="absolute inset-0 flex items-center justify-center text-[10px] sm:text-[10.5px] font-black text-white tabular-nums tracking-tight"
                  style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                >
                  {hudState.hp}/{hudState.maxHp}
                  {hudState.shield > 0 ? ` 🛡️${hudState.shield}` : ''}
                </div>
              </div>
              <div
                className="text-[10px] sm:text-[10.5px] font-extrabold text-slate-100 leading-tight truncate tabular-nums"
                style={{ textShadow: '0 1px 3px rgba(0,0,0,0.95)' }}
              >
                {isTorre ? `Piso ${hudState.room}/100` : `Sala ${hudState.room}/100`}
              </div>
              <div
                className="text-[9.5px] font-bold text-slate-300 leading-none truncate"
                style={{ textShadow: '0 1px 3px rgba(0,0,0,0.95)' }}
              >
                {activeSagaObj.shortTitle} · {hudState.stageName}
              </div>
              {(hudState.playerTerrainStatus.wet ||
                hudState.playerTerrainStatus.sinking ||
                hudState.playerTerrainStatus.burning ||
                hudState.evolutionReady) && (
                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                  {hudState.playerTerrainStatus.wet && (
                    <span className="px-1 py-px rounded bg-teal-500/25 border border-teal-400/60 text-[8.5px] font-black text-teal-200">
                      💧
                    </span>
                  )}
                  {hudState.playerTerrainStatus.sinking && (
                    <span className="px-1 py-px rounded bg-amber-500/30 border border-amber-400/80 text-[8.5px] font-black text-amber-200">
                      ⏳{hudState.playerTerrainStatus.sinkingPct}%
                    </span>
                  )}
                  {hudState.playerTerrainStatus.burning && (
                    <span className="px-1 py-px rounded bg-orange-500/30 border border-orange-400/80 text-[8.5px] font-black text-orange-200">
                      🔥
                    </span>
                  )}
                  {hudState.evolutionReady && !hudState.isTransforming && (
                    <button
                      type="button"
                      onClick={() => triggerLiveTransformation()}
                      className="pointer-events-auto px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[8.5px] active:scale-95 transition shadow"
                    >
                      ✨ Evolucionar
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Top-Center: Enemigos X/Y + Sinergia(N) + Floor/Room Pill + Encounter/Buffs */}
          <div className="flex flex-col items-center text-center leading-tight tabular-nums">
            <span
              className="text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider text-rose-400"
              style={{ textShadow: '0 1px 3px rgba(0,0,0,0.95)' }}
            >
              {hudState.portalOpen
                ? isTorre
                  ? 'ESCALINATA'
                  : 'PORTAL'
                : 'Enemigos'}
            </span>
            <span
              className={`text-sm sm:text-base font-black leading-none mt-0.5 ${
                hudState.portalOpen ? 'text-teal-300' : 'text-white'
              }`}
              style={{ textShadow: '0 1px 3px rgba(0,0,0,0.95)' }}
            >
              {hudState.portalOpen
                ? '▲ LISTO'
                : `${hudState.enemiesLeft}/${Math.max(1, hudState.enemiesTotal || hudState.enemiesLeft)}`}
            </span>
            {hudState.activeSynergyIds.length > 0 && screen === 'PLAYING' ? (
              <button
                type="button"
                onClick={() => {
                  clearInputs();
                  setPauseSubView('synergies');
                  setHudState((prev) => ({ ...prev, pauseReason: 'manual' }));
                  setScreen('PAUSED');
                }}
                aria-label="Ver sinergias activas de la run"
                className="pointer-events-auto text-[10px] font-black text-emerald-300 hover:text-emerald-200 active:scale-95 transition mt-0.5"
                style={{ textShadow: '0 1px 3px rgba(0,0,0,0.95)' }}
              >
                Sinergia ({hudState.activeSynergyIds.length})
              </button>
            ) : (
              <span
                className="text-[9.5px] font-bold text-emerald-300/90 mt-0.5 truncate max-w-[130px]"
                style={{ textShadow: '0 1px 3px rgba(0,0,0,0.95)' }}
              >
                {activeTier.name}
              </span>
            )}
            <div className="mt-0.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#070B14]/88 border border-[#3B475E]/85 text-[9.5px] sm:text-[10px] font-black text-white shadow-md whitespace-nowrap">
              <span>
                {isTorre
                  ? `PISO ${hudState.room} · TORRE ${getTowerAscentFloorInfo(hudState.room).towerRoman}`
                  : `SALA ${hudState.room}`}
              </span>
              {hudState.towerTimeLimit > 0 && isTorre && (
                <span className="text-amber-300">
                  · {hudState.towerTimedExpired ? '⚡' : `${hudState.towerTimeLeft}s`}
                </span>
              )}
            </div>
            {hudState.encounterTag && (
              <div
                className="mt-0.5 text-[9px] font-black tracking-wide truncate max-w-[165px]"
                style={{
                  color: hudState.encounterAccent,
                  textShadow: '0 1px 2px rgba(0,0,0,0.95)',
                }}
              >
                {hudState.encounterIcon} {hudState.encounterTag}
              </div>
            )}
          </div>

          {/* Top-Right: Circular Pause, Sound, Fullscreen + Secondary Currency */}
          <div className="flex flex-col items-end gap-1 shrink-0 tabular-nums">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (screen === 'PLAYING') {
                    clearInputs();
                    setPauseSubView('menu');
                    setHudState((prev) => ({ ...prev, pauseReason: 'manual' }));
                    setScreen('PAUSED');
                  } else if (screen === 'PAUSED') {
                    setPauseSubView('menu');
                    setScreen('PLAYING');
                  }
                }}
                aria-label={screen === 'PAUSED' ? 'Reanudar juego' : 'Pausar juego'}
                className="pointer-events-auto h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#090D16]/90 border border-[#475569] hover:border-[#2DD4BF] text-white flex items-center justify-center shadow-md active:scale-90 transition"
              >
                {screen === 'PAUSED' ? (
                  <Play className="w-3.5 h-3.5 text-[#2DD4BF]" />
                ) : (
                  <Pause className="w-3.5 h-3.5 text-white" />
                )}
              </button>

              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Silenciar audio' : 'Activar audio'}
                className="pointer-events-auto h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#090D16]/90 border border-[#475569] flex items-center justify-center text-slate-100 shadow-md active:scale-90 transition"
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

              {typeof document !== 'undefined' &&
                Boolean(
                  document.fullscreenEnabled ||
                    (document as Document & { webkitFullscreenEnabled?: boolean })
                      .webkitFullscreenEnabled
                ) && (
                  <button
                    type="button"
                    onClick={toggleImmersiveFullscreen}
                    aria-label={
                      isNativeFullscreen
                        ? 'Salir de pantalla completa'
                        : 'Pantalla completa'
                    }
                    className="pointer-events-auto h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#090D16]/90 border border-[#475569] hover:border-[#2DD4BF] flex items-center justify-center text-slate-100 shadow-md active:scale-90 transition"
                  >
                    {isNativeFullscreen ? (
                      <Minimize2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    ) : (
                      <Maximize2 className="w-3.5 h-3.5 text-slate-200" />
                    )}
                  </button>
                )}
            </div>

            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#090D16]/88 border border-[#3B475E]/85 text-[10px] font-black shadow-md">
              <span style={{ color: SECONDARY_CURRENCY_COLOR }}>
                {SECONDARY_CURRENCY_ICON} +{hudState.runSecondaryEarned}
              </span>
            </div>
          </div>
        </div>

        {/* Active Temp Buff Timers + Terrain Combo Badge */}
        {(hudState.activeTempBuffs.length > 0 || hudState.terrainComboKind) && (
          <div className="flex flex-wrap items-center justify-center gap-1">
            {hudState.activeTempBuffs.map((tb) => (
              <span
                key={tb.id}
                className="px-2 py-0.5 rounded-full bg-[#070B14]/90 border text-[9px] font-black text-slate-100 shadow tabular-nums"
                style={{ borderColor: `${tb.accent}99` }}
              >
                {tb.icon} {tb.title} · {tb.remainingSec}s / {tb.remainingRooms}r
              </span>
            ))}
            {hudState.terrainComboKind && (
              <span className="px-2 py-0.5 rounded-full border border-teal-400/65 bg-[#061414]/92 text-[9px] font-black text-teal-200 shadow">
                {hudState.terrainComboKind === 'water'
                  ? '🌊 Combo Agua'
                  : hudState.terrainComboKind === 'wind'
                  ? '💨 Combo Viento'
                  : '❄️ Combo Hielo'}
              </span>
            )}
          </div>
        )}

        {/* Boss HP Strip */}
        {hudState.bossName && hudState.bossMaxHp > 0 && (
          <div className="mx-auto w-full max-w-[340px] rounded-lg border border-rose-500/45 bg-[#080B12]/90 px-2.5 py-1 shadow-lg">
            <div className="flex items-center justify-between text-[9.5px] font-black leading-none mb-0.5">
              <span className="text-rose-300 truncate">
                👑 {hudState.bossName.toUpperCase()} ({hudState.bossStage})
              </span>
              <span className="text-rose-200 shrink-0 ml-2 tabular-nums">
                {hudState.bossPhase2 ? '⚡F2+ · ' : ''}
                {hudState.bossHp}/{hudState.bossMaxHp}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#030406] border border-rose-900/60 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#E62129] via-[#F97316] to-[#FACC15] transition-[width] duration-150"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, (hudState.bossHp / hudState.bossMaxHp) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        )}
      </header>

      {/* Elevated Animated Notice when Temporary Buff Expires */}
      {screen === 'PLAYING' && hudState.expiredBuffTitle && (
        <div
          key={`exp_${hudState.expiredBuffTitle}`}
          className={`salas-banner-enter pointer-events-none fixed left-1/2 -translate-x-1/2 z-20 max-w-[88%] px-3 py-1 rounded-xl border border-amber-400/90 bg-[#241208]/95 text-[10.5px] font-black text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.4)] animate-pulse truncate ${
            hudState.bossName && hudState.bossMaxHp > 0 ? 'top-[100px]' : 'top-[76px]'
          }`}
        >
          ⏰ Mejora temporal expirada: {hudState.expiredBuffTitle}
        </div>
      )}

      {/* Upper-Center Relocated Portal / Staircase Button (never overlaps combat controls) */}
      {screen === 'PLAYING' && hudState.portalOpen && (
        <div
          className={`pointer-events-none fixed left-1/2 -translate-x-1/2 z-20 flex justify-center ${
            hudState.bossName && hudState.bossMaxHp > 0 ? 'top-[128px]' : 'top-[104px]'
          }`}
        >
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleRoomClearedTransition}
            className="pointer-events-auto min-h-[36px] landscape:min-h-[30px] px-4 rounded-full border-2 border-teal-200 bg-teal-400 text-slate-950 font-black text-xs shadow-[0_0_22px_rgba(45,212,191,0.75)] active:scale-95 transition whitespace-nowrap animate-pulse"
          >
            {isTorre ? 'Subir Escalinata ▲' : 'Entrar al Portal ▲'}
          </button>
        </div>
      )}

      {hudState.bannerText && screen === 'PLAYING' && (
        <div
          key={`banner_${hudState.bannerText}`}
          className={`salas-banner-enter pointer-events-none fixed left-1/2 z-20 max-w-[82%] truncate px-2.5 py-0.5 rounded-md bg-[#05080F]/82 border text-[10px] font-bold tracking-wide text-slate-200 ${
            hudState.bossName && hudState.bossMaxHp > 0
              ? 'top-[96px]'
              : 'top-[74px]'
          }`}
          style={{ borderColor: `${activeTier.accentColor}44` }}
        >
          {hudState.bannerText}
        </div>
      )}

      {/* Bottom Controls Matching Screenshot Layout (1797300662372.jpg) + Safe-Area + Dynamic Floating Joystick */}
      {screen === 'PLAYING' && (
        <div className="pointer-events-none fixed bottom-[max(10px,env(safe-area-inset-bottom))] landscape:bottom-[max(6px,env(safe-area-inset-bottom))] left-[max(12px,env(safe-area-inset-left))] right-[max(14px,env(safe-area-inset-right))] sm:left-4 sm:right-4 z-20 flex items-end justify-between gap-1.5 sm:gap-2">
          {/* Bottom-Left Cluster: Companion Chip + CARGAR KI + Dynamic Left-Zone Hint */}
          <div className="pointer-events-none flex flex-col items-start gap-2 landscape:gap-1 shrink-0 pb-1">
            {equippedPet && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="pointer-events-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#060A13]/90 border border-teal-400/45 text-[9.5px] shadow-md"
              >
                <PetAvatar
                  pet={equippedPet}
                  size="xs"
                  className="w-4 h-4 shrink-0"
                  force3DOnly
                />
                <span
                  className={`font-black tabular-nums ${
                    hudState.petReady ? 'text-teal-300' : 'text-amber-300'
                  }`}
                >
                  {hudState.petReady ? '🐾 LISTO' : `🐾 ${hudState.petCdLeft}s`}
                </span>
              </div>
            )}

            {/* CARGAR KI Button directly above floating left joystick zone */}
            {(() => {
              const kiLocked =
                hudState.enemiesLeft <= 0 || hudState.portalOpen || hudState.isTransforming;
              return (
                <button
                  type="button"
                  disabled={kiLocked}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    handleKiChargeStart();
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    handleKiChargeEnd();
                  }}
                  onPointerCancel={() => handleKiChargeEnd()}
                  onPointerLeave={() => {
                    if (playerRef.current.isChargingKi) {
                      handleKiChargeEnd();
                    }
                  }}
                  onLostPointerCapture={() => {
                    if (playerRef.current.isChargingKi) {
                      handleKiChargeEnd();
                    }
                  }}
                  title={
                    kiLocked
                      ? 'Bloqueado: requiere enemigos vivos en combate'
                      : 'Mantén para cargar Energía Definitiva'
                  }
                  className={`pointer-events-auto relative w-[64px] h-[64px] sm:w-[70px] sm:h-[70px] landscape:w-[50px] landscape:h-[50px] rounded-full border-2 flex flex-col items-center justify-center transition-transform select-none touch-none ${
                    kiLocked
                      ? 'bg-[#0C121D]/90 border-slate-700/80 text-slate-400 opacity-65 cursor-not-allowed'
                      : hudState.isChargingKi
                      ? 'bg-[radial-gradient(circle_at_50%_40%,#38BDF8,#0369A1_78%)] border-[#BAE6FD] text-white shadow-[0_0_24px_rgba(56,189,248,0.85)] scale-95'
                      : 'bg-[radial-gradient(circle_at_50%_40%,#0EA5E9,#0B2742_82%)] border-[#7DD3FC] text-white shadow-[0_0_16px_rgba(14,165,233,0.55)] active:scale-95'
                  }`}
                >
                  <span className="text-[10px] sm:text-[11px] landscape:text-[8.5px] font-black uppercase leading-tight tracking-tight text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    CARGAR
                    <br />
                    KI
                  </span>
                  {kiLocked && (
                    <span className="text-[7px] font-black text-slate-300 mt-0.5 leading-none">
                      🔒 BLOQ
                    </span>
                  )}
                </button>
              );
            })()}

            {/* Non-blocking Dynamic Floating Joystick Hint */}
            <div
              className="pointer-events-none select-none text-left leading-tight pl-0.5 pt-0.5"
              style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
            >
              <div className="text-[9.5px] sm:text-[10px] landscape:text-[8.5px] font-black text-white/90">
                Joystick Móvil
              </div>
              <div className="text-[8px] landscape:hidden font-bold text-slate-300/85">
                Toca y desliza
              </div>
            </div>
          </div>

          {/* Bottom-Right Arched Staggered Cluster + Utility Column */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="pointer-events-auto shrink-0 flex flex-col items-end gap-1.5 landscape:gap-1 touch-none"
          >
            <div className="flex items-end gap-1 sm:gap-2 landscape:gap-1.5">
              {/* Staggered Arch: Ataque 1 (Bottom-Left), Ataque 2 (Mid-Arch), Ataque 3 (Top-Right) */}
              <div className="flex items-end gap-1 sm:gap-1.5 landscape:gap-1.5">
                {/* ATAQUE 1 - BÁSICO (Tap or Hold-to-Burst) */}
                <div className="flex flex-col items-center gap-0.5 w-[62px] sm:w-[70px] landscape:w-[54px] pb-0.5">
                  <span className="text-[7px] sm:text-[7.5px] landscape:text-[6.5px] font-black uppercase tracking-tight text-slate-100 leading-none text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    ATAQUE 1 - BÁSICO
                  </span>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // Safe fallback
                      }
                      basicHoldRef.current = { active: true, pointerId: e.pointerId };
                      triggerManualBasicAttack();
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      if (basicHoldRef.current.pointerId === e.pointerId) {
                        basicHoldRef.current = { active: false, pointerId: null };
                      }
                    }}
                    onPointerCancel={(e) => {
                      if (basicHoldRef.current.pointerId === e.pointerId) {
                        basicHoldRef.current = { active: false, pointerId: null };
                      }
                    }}
                    onPointerLeave={(e) => {
                      if (
                        basicHoldRef.current.pointerId === e.pointerId &&
                        !e.currentTarget.hasPointerCapture(e.pointerId)
                      ) {
                        basicHoldRef.current = { active: false, pointerId: null };
                      }
                    }}
                    onLostPointerCapture={(e) => {
                      if (basicHoldRef.current.pointerId === e.pointerId) {
                        basicHoldRef.current = { active: false, pointerId: null };
                      }
                    }}
                    title={`Ataque 1: ${hudState.basicName} (Toca o mantén para ráfaga)`}
                    className="relative w-[52px] h-[52px] sm:w-[58px] sm:h-[58px] landscape:w-[44px] landscape:h-[44px] rounded-full border-2 border-slate-200/90 bg-[radial-gradient(circle_at_35%_30%,#38BDF8,#1E3A8A_65%,#091326_100%)] text-white shadow-[0_0_16px_rgba(56,189,248,0.45)] flex items-center justify-center active:scale-90 transition-transform select-none touch-none"
                  >
                    <Swords className="w-5.5 h-5.5 sm:w-6 sm:h-6 landscape:w-4.5 landscape:h-4.5 text-sky-100 drop-shadow" />
                  </button>
                  <div
                    className="text-center w-full leading-tight"
                    style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                  >
                    <div className="text-[8px] sm:text-[9px] landscape:text-[8px] font-black text-white truncate">
                      {hudState.basicName}
                    </div>
                    <div className="text-[6.5px] sm:text-[7px] landscape:hidden font-bold text-slate-300 truncate">
                      Mantén o Toca
                    </div>
                  </div>
                </div>

                {/* ATAQUE 2 - ESPECIAL */}
                <div className="flex flex-col items-center gap-0.5 w-[64px] sm:w-[74px] landscape:w-[56px] pb-[30px] sm:pb-[38px] landscape:pb-[16px]">
                  <span className="text-[7px] sm:text-[7.5px] landscape:text-[6.5px] font-black uppercase tracking-tight text-sky-100 leading-none text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    ATAQUE 2 - ESPECIAL
                  </span>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      fireSpecialKiBlast();
                    }}
                    title={`Ataque 2: ${hudState.specialName} (Carga con daño · min ${hudState.specialThreshold}%)`}
                    className={`relative w-[56px] h-[56px] sm:w-[64px] sm:h-[64px] landscape:w-[46px] landscape:h-[46px] rounded-full border-2 flex items-center justify-center transition-transform select-none touch-none ${
                      hudState.specialCharge >= hudState.specialThreshold
                        ? 'bg-[radial-gradient(circle_at_45%_40%,#67E8F9,#0284C7_62%,#0C4A6E_100%)] border-amber-300 text-white shadow-[0_0_20px_rgba(56,189,248,0.75)] active:scale-90'
                        : 'bg-[#08131E]/92 border-sky-900/80 text-slate-400'
                    }`}
                  >
                    <svg
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] -rotate-90"
                    >
                      <circle
                        cx="24"
                        cy="24"
                        r="21.5"
                        fill="none"
                        stroke="rgba(255,255,255,0.12)"
                        strokeWidth="2.8"
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r="21.5"
                        fill="none"
                        stroke={
                          hudState.specialCharge >= hudState.specialThreshold
                            ? '#FACC15'
                            : '#38BDF8'
                        }
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray={135.09}
                        strokeDashoffset={
                          135.09 * (1 - Math.max(0, Math.min(100, hudState.specialCharge)) / 100)
                        }
                      />
                    </svg>
                    <Zap
                      className={`relative z-10 w-5.5 h-5.5 sm:w-6 sm:h-6 landscape:w-4.5 landscape:h-4.5 ${
                        hudState.specialCharge >= hudState.specialThreshold
                          ? 'text-white'
                          : 'text-sky-400/75'
                      }`}
                    />
                  </button>
                  <div
                    className="text-center w-full leading-tight"
                    style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                  >
                    <div className="text-[8px] sm:text-[9px] landscape:text-[8px] font-black text-white truncate">
                      {hudState.specialName}
                    </div>
                    <div
                      className={`text-[6.5px] sm:text-[7px] font-bold truncate ${
                        hudState.specialCharge >= hudState.specialThreshold
                          ? 'text-emerald-300'
                          : 'text-slate-300'
                      }`}
                    >
                      {hudState.specialCharge >= hudState.specialThreshold
                        ? 'Carga con Daño (READY)'
                        : `Daño ${hudState.specialCharge}/${hudState.specialThreshold}%`}
                    </div>
                  </div>
                </div>

                {/* ATAQUE 3 - DEFINITIVA */}
                <div className="flex flex-col items-center gap-0.5 w-[66px] sm:w-[76px] landscape:w-[56px] pb-[50px] sm:pb-[60px] landscape:pb-[24px]">
                  <span className="text-[7px] sm:text-[7.5px] landscape:text-[6.5px] font-black uppercase tracking-tight text-amber-200 leading-none text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    ATAQUE 3 - DEFINITIVA
                  </span>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      triggerUltimate();
                    }}
                    disabled={hudState.ultimateCharge < 100 || hudState.enemiesLeft <= 0}
                    title={`Ataque 3: ${hudState.ultimateName} — ${hudState.ultimateEffect}`}
                    className={`relative w-[58px] h-[58px] sm:w-[66px] sm:h-[66px] landscape:w-[48px] landscape:h-[48px] rounded-full border-2 flex items-center justify-center transition-transform select-none touch-none ${
                      hudState.ultimateCharge >= 100 && hudState.enemiesLeft > 0
                        ? 'bg-[radial-gradient(circle_at_50%_45%,#E0F2FE,#38BDF8_52%,#0284C7_100%)] border-amber-300 text-white shadow-[0_0_24px_rgba(250,204,21,0.85)] animate-pulse active:scale-90'
                        : 'bg-[#12101A]/92 border-amber-900/65 text-slate-400'
                    }`}
                  >
                    <svg
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] -rotate-90"
                    >
                      <circle
                        cx="24"
                        cy="24"
                        r="21.5"
                        fill="none"
                        stroke="rgba(255,255,255,0.12)"
                        strokeWidth="2.8"
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r="21.5"
                        fill="none"
                        stroke={hudState.ultimateCharge >= 100 ? '#FACC15' : '#FB923C'}
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeDasharray={135.09}
                        strokeDashoffset={
                          135.09 * (1 - Math.max(0, Math.min(100, hudState.ultimateCharge)) / 100)
                        }
                      />
                    </svg>
                    <Flame
                      className={`relative z-10 w-6 h-6 sm:w-6.5 sm:h-6.5 landscape:w-4.5 landscape:h-4.5 ${
                        hudState.ultimateCharge >= 100 ? 'text-white' : 'text-amber-400/75'
                      }`}
                    />
                  </button>
                  <div
                    className="text-center w-full leading-tight"
                    style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                  >
                    <div className="text-[8px] sm:text-[9px] landscape:text-[8px] font-black text-amber-200 truncate">
                      {hudState.ultimateName}
                    </div>
                    <div
                      className={`text-[6.5px] sm:text-[7px] font-bold truncate ${
                        hudState.ultimateCharge >= 100 ? 'text-amber-300' : 'text-slate-300'
                      }`}
                    >
                      {hudState.ultimateCharge >= 100
                        ? 'Carga con Ki (READY)'
                        : `Cargar Ki ${hudState.ultimateCharge}%`}
                    </div>
                  </div>
                </div>
              </div>

              {/* Far-Right Utility Column: Orbe (N) above Dash + Esquiva Justa */}
              <div className="flex flex-col items-end gap-1 landscape:gap-1 pb-0.5">
                <div className="flex flex-col items-center gap-0.5 w-[46px] sm:w-[50px] landscape:w-[40px]">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      triggerOrbActive();
                    }}
                    disabled={hudState.orbCharges <= 0}
                    title={hudState.orbName ? `${hudState.orbName}` : 'Orbe de poder'}
                    className={`w-[40px] h-[40px] sm:w-[44px] sm:h-[44px] landscape:w-[34px] landscape:h-[34px] rounded-full border-2 flex items-center justify-center transition-transform select-none touch-none ${
                      hudState.orbCharges > 0
                        ? 'bg-[radial-gradient(circle_at_35%_35%,#7DD3FC,#1E40AF_78%)] border-sky-200 text-white shadow-[0_0_14px_rgba(56,189,248,0.65)] active:scale-90'
                        : 'bg-[#090D16]/85 border-slate-700/75 text-slate-500 opacity-70'
                    }`}
                  >
                    <span className="text-sm sm:text-base landscape:text-xs leading-none">
                      {hudState.orbIcon || '💠'}
                    </span>
                  </button>
                  <span
                    className="text-[8px] sm:text-[8.5px] landscape:text-[7px] font-black text-sky-200 truncate w-full text-center tabular-nums"
                    style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                  >
                    Orbe ({hudState.orbCharges})
                  </span>
                </div>

                <div className="flex items-end gap-1 sm:gap-1.5">
                  {/* Dash */}
                  <div className="flex flex-col items-center gap-0.5 w-[46px] sm:w-[50px] landscape:w-[40px]">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        triggerPlayerDash();
                      }}
                      title="Impulso rápido direccional"
                      className={`relative w-[40px] h-[40px] sm:w-[44px] sm:h-[44px] landscape:w-[34px] landscape:h-[34px] rounded-full border-2 flex items-center justify-center transition-transform select-none touch-none ${
                        hudState.dashCdLeft <= 0
                          ? 'bg-gradient-to-br from-teal-400 to-emerald-700 border-teal-200 text-white shadow-[0_0_14px_rgba(45,212,191,0.6)] active:scale-90'
                          : 'bg-[#081214]/92 border-slate-700 text-slate-400'
                      }`}
                    >
                      <Compass className="w-4 h-4 sm:w-4.5 sm:h-4.5 landscape:w-3.5 landscape:h-3.5" />
                    </button>
                    <span
                      className="text-[7.5px] sm:text-[8px] landscape:text-[7px] font-black leading-tight text-center text-emerald-300 truncate w-full"
                      style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                    >
                      Dash
                      <br />
                      {hudState.dashCdLeft <= 0 ? 'READY' : `${hudState.dashCdLeft}s`}
                    </span>
                  </div>

                  {/* Esquiva Justa */}
                  <div className="flex flex-col items-center gap-0.5 w-[48px] sm:w-[52px] landscape:w-[40px]">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        triggerPlayerJustDodge();
                      }}
                      title="Esquiva Justa + Slow-Mo táctico"
                      className={`relative w-[40px] h-[40px] sm:w-[44px] sm:h-[44px] landscape:w-[34px] landscape:h-[34px] rounded-full border-2 flex items-center justify-center transition-transform select-none touch-none ${
                        hudState.isJustDodging || hudState.justDodgeEmpowered
                          ? 'bg-gradient-to-br from-cyan-400 to-teal-600 border-amber-300 text-white shadow-[0_0_18px_rgba(45,212,191,0.8)] scale-95'
                          : hudState.justDodgeReady
                          ? 'bg-gradient-to-br from-violet-500 to-purple-800 border-amber-300 text-white shadow-[0_0_14px_rgba(167,139,250,0.6)] active:scale-90'
                          : 'bg-[#110D1B]/92 border-slate-700 text-slate-400'
                      }`}
                    >
                      <Shield className="w-4 h-4 sm:w-4.5 sm:h-4.5 landscape:w-3.5 landscape:h-3.5" />
                    </button>
                    <span
                      className="text-[7.5px] sm:text-[8px] landscape:text-[7px] font-black leading-tight text-center text-emerald-300 truncate w-full"
                      style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                    >
                      Esquiva Justa
                      <br />
                      {hudState.justDodgeReady ? 'READY' : `${hudState.justDodgeCdLeft}s`}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOSS TAP-CLASH DISPUTE OVERLAY */}
      {screen === 'PLAYING' && clashOverlay && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed inset-0 z-30 bg-[#030509]/72 flex flex-col items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border-2 border-amber-400/80 bg-[#080C16]/95 p-4 text-center space-y-3 shadow-[0_0_40px_rgba(250,204,21,0.38)]">
            <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider">
              <span className="text-cyan-300 truncate max-w-[42%]">{clashOverlay.playerMoveName}</span>
              <span className="text-amber-300 animate-pulse">⚔️ DISPUTA</span>
              <span className="text-rose-400 truncate max-w-[42%]">{clashOverlay.bossMoveName}</span>
            </div>

            <div className="relative h-5 w-full rounded-full overflow-hidden border border-slate-700 bg-rose-950/90">
              <div
                className="h-full transition-all duration-75 rounded-l-full"
                style={{
                  width: `${Math.max(4, Math.min(96, clashOverlay.playerPower))}%`,
                  background: `linear-gradient(90deg, ${clashOverlay.color}, #FACC15)`,
                }}
              />
              <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white drop-shadow">
                {clashOverlay.playerPower >= 52 ? 'VENTAJA TUYA' : '¡EMPUJA!'} · {clashOverlay.playerPower}%
              </div>
            </div>

            <div className="text-[11px] font-bold text-slate-300 tabular-nums">
              Resolución en {clashOverlay.timeLeft.toFixed(1)}s
            </div>

            <button
              type="button"
              onPointerDown={handleClashTap}
              className="w-full min-h-[60px] rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 text-slate-950 font-black text-base uppercase tracking-wider shadow-[0_0_24px_rgba(245,158,11,0.7)] active:scale-95 transition-transform select-none touch-none"
            >
              ⚡ ¡TOCA RÁPIDO PARA GANAR!
            </button>
          </div>
        </div>
      )}

      {/* PAUSED / ACTIVE SYNERGIES OVERLAY */}
      {screen === 'PAUSED' && !exitChestSummary && !bodegaExitChest && (
        <div className="fixed inset-0 z-30 bg-[#030406]/92 flex items-center justify-center p-4">
          <div className="salas-modal-enter w-full max-w-sm max-h-[88vh] overflow-y-auto rounded-2xl border border-[#2DD4BF]/45 bg-[#0A0D14] p-5 text-center space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-black text-[#2DD4BF] uppercase tracking-wider text-left">
                {pauseSubView === 'synergies'
                  ? '✨ Sinergias de esta Run'
                  : 'Combate en Pausa'}
              </div>
              <div className="inline-flex rounded-lg border border-[#1B2130] bg-[#06080D] p-0.5 text-[10px] font-extrabold">
                <button
                  type="button"
                  onClick={() => setPauseSubView('menu')}
                  className={`px-2 py-1 rounded-md transition ${
                    pauseSubView === 'menu'
                      ? 'bg-[#1E293B] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Pausa
                </button>
                <button
                  type="button"
                  onClick={() => setPauseSubView('synergies')}
                  className={`px-2 py-1 rounded-md transition ${
                    pauseSubView === 'synergies'
                      ? 'bg-amber-500/20 text-amber-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Sinergias ({getActiveBoostSynergies(playerRef.current.upgradeCounts).length})
                </button>
              </div>
            </div>

            {pauseSubView === 'synergies' ? (
              <div className="space-y-2.5 text-left">
                {(() => {
                  const counts = playerRef.current.upgradeCounts;
                  const activeSyns = getActiveBoostSynergies(counts);
                  const nearSyns = BOOST_SYNERGIES.filter((syn) => {
                    if (activeSyns.some((a) => a.id === syn.id)) return false;
                    const readyGroups = syn.requiredGroups.filter((grp) =>
                      grp.some((id) => (counts[id] || 0) > 0)
                    ).length;
                    return readyGroups > 0;
                  });
                  return (
                    <>
                      {activeSyns.length > 0 ? (
                        <div className="space-y-2">
                          <div className="text-[11px] font-extrabold text-amber-300">
                            Activas ahora ({activeSyns.length}):
                          </div>
                          {activeSyns.map((syn) => (
                            <div
                              key={syn.id}
                              className="rounded-xl border bg-[#06080D] p-2.5"
                              style={{ borderColor: `${syn.accent}55` }}
                            >
                              <div
                                className="text-xs font-black flex items-center gap-1.5"
                                style={{ color: syn.accent }}
                              >
                                <span>{syn.icon}</span>
                                <span>{syn.title}</span>
                                <span className="ml-auto text-[10px] text-emerald-300 font-extrabold">
                                  ✓ Activa
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-200 leading-snug mt-1">
                                {syn.desc}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-[#1B2130] bg-[#06080D] p-3 text-xs text-slate-300">
                          Aún no activaste ninguna sinergia en esta run. Combina boosts complementarios al subir de sala.
                        </div>
                      )}
                      {nearSyns.length > 0 && (
                        <div className="space-y-1.5 pt-1 border-t border-[#1B2130]">
                          <div className="text-[10.5px] font-bold text-slate-400">
                            A 1 grupo de activarse:
                          </div>
                          {nearSyns.map((syn) => (
                            <div
                              key={syn.id}
                              className="rounded-lg border border-[#1B2130] bg-[#06080D] px-2.5 py-2"
                            >
                              <div className="text-[11px] font-extrabold text-slate-200 flex items-center gap-1.5">
                                <span>{syn.icon}</span>
                                <span>{syn.title}</span>
                              </div>
                              <p className="text-[10.5px] text-slate-400 mt-0.5 leading-snug">
                                {syn.desc}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            ) : (
              <>
                <p className="text-xs text-slate-300">
                  {hudState.pauseReason === 'blur'
                    ? 'Se pausó automáticamente al cambiar de ventana o pestaña.'
                    : isTorre
                    ? `${activeSagaObj.shortTitle} · Torre ${getTowerAscentFloorInfo(hudState.room).towerRoman} · Piso ${hudState.room}/100`
                    : `${activeSagaObj.shortTitle} · Sala ${hudState.room}/100`}
                </p>
                <div className="rounded-xl border border-[#1B2130] bg-[#06080D] px-3 py-2 text-[11px] text-slate-400 space-y-1.5 tabular-nums">
                  <div className="flex items-center justify-between">
                    <span>
                      {warrior.name} ({activeStage.stageName}
                      {isTorre && hudState.evolutionMastery > 0
                        ? ` · Maestría ${hudState.evolutionMastery}`
                        : ''}
                      )
                    </span>
                    <strong className="text-emerald-300">
                      {hudState.hp}/{hudState.maxHp} HP
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-500">
                      {isTorre ? 'Regla del piso:' : 'Modificador cada 5 salas:'}
                    </span>
                    <strong
                      style={{
                        color: isTorre
                          ? getTowerAscentFloorInfo(hudState.room).modifier.color
                          : getWaveBracketModifier(hudState.room).color,
                      }}
                    >
                      {isTorre
                        ? getTowerAscentFloorInfo(hudState.room).modifier.label
                        : getWaveBracketModifier(hudState.room).label}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-500">Pacto activo:</span>
                    <strong
                      style={{
                        color:
                          RISK_PACT_MAP[roomStateRef.current.riskPact]?.color || '#2DD4BF',
                      }}
                    >
                      {RISK_PACT_MAP[roomStateRef.current.riskPact]?.label}
                      {roomStateRef.current.workoutBoostActive ? ' · 🔥 Impulso Entreno' : ''}
                    </strong>
                  </div>
                  {runMissions.length > 0 && (
                    <div className="pt-1 border-t border-[#161D2B] text-left space-y-1">
                      <div className="text-[10px] font-bold text-teal-300 flex items-center gap-1">
                        <Target className="w-3 h-3" />
                        Misiones rápidas de esta run (
                        {runMissions.filter((m) => m.completed).length}/{runMissions.length}):
                      </div>
                      {runMissions.map((m) => (
                        <div
                          key={m.id}
                          className={`text-[10px] flex items-center justify-between gap-2 px-1.5 py-0.5 rounded border ${
                            m.completed
                              ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-200'
                              : 'bg-[#0A0E17] border-[#1A2030] text-slate-300'
                          }`}
                        >
                          <span className="truncate">
                            {m.completed ? '✓' : m.icon} {m.desc}
                          </span>
                          <span className="shrink-0 font-black">
                            {m.progress}/{m.target}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {(() => {
                    const activeSyns = getActiveBoostSynergies(playerRef.current.upgradeCounts);
                    if (activeSyns.length === 0) return null;
                    return (
                      <div className="pt-1.5 border-t border-[#161D2B] text-left space-y-1.5">
                        <div className="text-[10px] font-bold text-amber-300 flex items-center justify-between">
                          <span>Sinergias activas ({activeSyns.length}):</span>
                          <button
                            type="button"
                            onClick={() => setPauseSubView('synergies')}
                            className="text-[10px] text-[#FCA5A5] underline font-bold"
                          >
                            Ver detalle
                          </button>
                        </div>
                        <div className="space-y-1">
                          {activeSyns.map((syn) => (
                            <div
                              key={syn.id}
                              className="rounded-lg bg-[#0E1422] border border-amber-400/35 px-2 py-1.5"
                            >
                              <div
                                className="text-[10.5px] font-black"
                                style={{ color: syn.accent }}
                              >
                                {syn.icon} {syn.title}
                              </div>
                              <div className="text-[10px] text-slate-300 leading-snug">
                                {syn.desc}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </>
            )}
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setPauseSubView('menu');
                  setScreen('PLAYING');
                }}
                className="min-h-[46px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
                style={{ backgroundColor: SECONDARY_CURRENCY_COLOR }}
              >
                <Play className="w-4 h-4" />
                Reanudar Combate
              </button>
              <button
                type="button"
                onClick={exitTowerRun}
                className="min-h-[44px] rounded-xl bg-[#131824] border border-rose-500/40 hover:bg-rose-500/15 text-xs font-bold text-rose-200 inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
              >
                <LogOut className="w-4 h-4" />
                Salir de la Partida
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXIT CHEST OVERLAY (cuando el jugador sale limpiamente tras limpiar salas) */}
      {(exitChestSummary || bodegaExitChest) && (
        <div className="fixed inset-0 z-40 bg-[#030406]/92 flex items-center justify-center p-4 overflow-y-auto">
          <div className="salas-modal-enter w-full max-w-sm rounded-2xl border border-amber-400/55 bg-[#0A0B0F] p-4 space-y-3 shadow-2xl">
            {exitChestSummary && <ChestRewardCard chest={exitChestSummary} />}
            {bodegaExitChest && (() => {
              const meta = BODEGA_CHEST_META[bodegaExitChest.kind];
              return (
                <div
                  className="rounded-xl border p-4 text-center space-y-2 bg-[#07080B]"
                  style={{ borderColor: `${meta.accentColor}77` }}
                >
                  <div className="text-3xl">{meta.badgeIcon}</div>
                  <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                    Cofre Enviado a tu Bodega
                  </div>
                  <h4 className="text-base font-black text-white">{meta.name}</h4>
                  <p className="text-xs text-slate-300">{bodegaExitChest.origin}</p>
                  <p className="text-[11px] text-slate-400">
                    Ábrelo con efecto 3D en la sección <strong className="text-amber-300">Bodega</strong>.
                  </p>
                </div>
              );
            })()}
            {bodegaExitChest && onOpenBodega && (
              <button
                type="button"
                onClick={() => {
                  finishExitToLobby();
                  onOpenBodega();
                }}
                className="min-h-[46px] w-full rounded-xl bg-amber-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
              >
                <PackageOpen className="w-4 h-4" />
                Ir a Bodega y Abrir Cofre
              </button>
            )}
            <button
              type="button"
              onClick={finishExitToLobby}
              className={`min-h-[46px] w-full rounded-xl font-black text-xs inline-flex items-center justify-center gap-1.5 active:scale-95 transition ${
                bodegaExitChest && onOpenBodega
                  ? 'bg-[#101218] border border-[#1B1E26] text-slate-200'
                  : 'bg-amber-400 text-slate-950'
              }`}
            >
              <LogOut className="w-4 h-4" />
              Guardar y Volver al Vestíbulo
            </button>
          </div>
        </div>
      )}

      {/* MILESTONE CHEST OVERLAY (cada 25 niveles: Salas 25, 50, 75) */}
      {(milestoneChestModal || bodegaMilestoneModal) &&
        !exitChestSummary &&
        !bodegaExitChest && (
          <div className="fixed inset-0 z-40 bg-[#030406]/92 flex items-center justify-center p-4 overflow-y-auto">
            <div className="salas-modal-enter w-full max-w-sm rounded-2xl border border-amber-400/60 bg-[#0A0B0F] p-4 space-y-3 shadow-2xl my-auto">
              {bodegaMilestoneModal ? (() => {
                const meta = BODEGA_CHEST_META[bodegaMilestoneModal.chest.kind];
                return (
                  <>
                    <div
                      className="rounded-xl border p-4 text-center space-y-2 bg-[#07080B]"
                      style={{ borderColor: `${meta.accentColor}77` }}
                    >
                      <div className="text-3xl">{meta.badgeIcon}</div>
                      <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                        ¡Hito Alcanzado! Guardado en Bodega
                      </div>
                      <h4 className="text-base font-black text-white">{meta.name}</h4>
                      <p className="text-xs text-slate-300">
                        {bodegaMilestoneModal.chest.origin}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Te espera en <strong className="text-amber-300">Bodega</strong> para abrirlo con animación 3D.
                      </p>
                    </div>
                    {lastClearSummary?.bossMilestoneDrop && (
                      <div className="rounded-xl border border-amber-400/50 bg-[#101624] p-3 text-left flex items-center gap-2.5">
                        <span className="text-2xl shrink-0">
                          {lastClearSummary.bossMilestoneDrop.accessory.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                            💎 Botín Garantizado de Jefe (×25)
                          </div>
                          <div className="text-xs font-black text-white truncate">
                            {lastClearSummary.bossMilestoneDrop.accessory.name} ·{' '}
                            <span className="capitalize text-teal-300">
                              {lastClearSummary.bossMilestoneDrop.accessory.rarity}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-300">
                            {lastClearSummary.bossMilestoneDrop.isDuplicate
                              ? `Maestría Nv.${lastClearSummary.bossMilestoneDrop.masteryLevel} (+${lastClearSummary.bossMilestoneDrop.bonusSecondary} ${SECONDARY_CURRENCY_ICON})`
                              : 'Desbloqueado en tu inventario de Equipo Anime'}
                          </div>
                        </div>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const resumeTo = bodegaMilestoneModal.resumeTo;
                        setBodegaMilestoneModal(null);
                        if (resumeTo === 'NEXT_ROOM') {
                          const rs = roomStateRef.current;
                          const nextRoom = Math.min(TOTAL_WAVES_PER_SAGA, rs.room + 1);
                          setScreen('PLAYING');
                          spawnRoom(nextRoom, rs.sagaId);
                        }
                      }}
                      className="min-h-[46px] w-full rounded-xl bg-amber-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
                    >
                      <Sparkles className="w-4 h-4" />
                      {bodegaMilestoneModal.resumeTo === 'NEXT_ROOM'
                        ? 'Guardar en Bodega y Avanzar'
                        : 'Guardar en Bodega y Elegir Mejora'}
                    </button>
                  </>
                );
              })() : milestoneChestModal ? (
                <>
                  <ChestRewardCard chest={milestoneChestModal.chest} />
                  <button
                    type="button"
                    onClick={() => {
                      const resumeTo = milestoneChestModal.resumeTo;
                      setMilestoneChestModal(null);
                      if (resumeTo === 'NEXT_ROOM') {
                        const rs = roomStateRef.current;
                        const nextRoom = Math.min(TOTAL_WAVES_PER_SAGA, rs.room + 1);
                        setScreen('PLAYING');
                        spawnRoom(nextRoom, rs.sagaId);
                      }
                    }}
                    className="min-h-[46px] w-full rounded-xl bg-amber-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
                  >
                    <Sparkles className="w-4 h-4" />
                    {milestoneChestModal.resumeTo === 'NEXT_ROOM'
                      ? 'Recoger Recompensas y Avanzar'
                      : 'Recoger Recompensas y Elegir Mejora'}
                  </button>
                </>
              ) : null}
            </div>
          </div>
        )}

      {/* CHECKPOINT PRE-ENTRY 3-BOOST SELECTION OVERLAY */}
      {screen === 'CHECKPOINT_BOOST_PICK' && (
        <div className="fixed inset-0 z-30 bg-[#030406]/92 flex items-center justify-center p-4 overflow-y-auto">
          <div className="salas-modal-enter w-full max-w-sm rounded-2xl border border-[#2DD4BF]/55 bg-[#0A0B0F] p-4 space-y-3 shadow-2xl my-auto">
            <div className="text-center">
              <div className="text-xs font-black uppercase tracking-wider text-teal-300 inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                {isTorre
                  ? `Checkpoint Torre ${getTowerAscentFloorInfo(hudState.room).towerRoman} · Piso ${hudState.room}/100`
                  : `Checkpoint Post-Jefe · Sala ${hudState.room}/100`}
              </div>
              <div className="text-[11px] font-bold text-slate-300 mt-0.5">
                {activeSagaObj.badgeIcon} {activeSagaObj.shortTitle} · {hudState.stageName}
                {isTorre && hudState.evolutionMastery > 0
                  ? ` · Maestría Nv.${hudState.evolutionMastery}`
                  : ''}
              </div>
              <h4 className="text-sm font-black text-white mt-2">
                Elige 1 de 3 boosts antes de ingresar:
              </h4>
            </div>

            <div className="flex flex-col gap-2">
              {checkpointBoostChoices.map((u) => {
                const curStacks = playerRef.current.upgradeCounts[u.id] || 0;
                const synLinks = getSynergyLinksForUpgrade(
                  playerRef.current.upgradeCounts,
                  u.id
                );
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handlePickCheckpointBoost(u)}
                    className="min-h-[58px] w-full text-left rounded-xl border bg-[#07080B] hover:bg-[#101622] px-3.5 py-2.5 flex items-center gap-3 transition active:scale-[0.98]"
                    style={{ borderColor: `${u.accent}66` }}
                  >
                    <span className="text-xl shrink-0">{u.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
                        <span className={u.rarity === 'mítico' ? 'text-[#FCA5A5]' : u.rarity === 'legendario' ? 'text-amber-300' : ''}>
                          {UPGRADE_CATEGORY_LABELS[u.category]} · {UPGRADE_RARITY_LABELS[u.rarity]}
                        </span>
                        <span className="tabular-nums text-slate-300">
                          Nv {curStacks + 1}/{u.maxStacks}
                        </span>
                      </div>
                      <div
                        className="text-xs font-black truncate mt-0.5"
                        style={{ color: u.accent }}
                      >
                        {u.title}
                      </div>
                      <div className="text-[11px] text-slate-400 leading-snug">
                        {u.desc}
                      </div>
                      {synLinks.length > 0 && (
                        <div className="mt-1 space-y-0.5">
                          {synLinks.slice(0, 2).map((link) => (
                            <div
                              key={link.synergy.id}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                link.unlockedNow
                                  ? 'bg-[#121A2A] border-amber-400/55 text-amber-200'
                                  : link.ownedPartnerTitles.length > 0
                                  ? 'bg-[#0C1919] border-teal-400/45 text-teal-200'
                                  : 'bg-[#090D16] border-[#1F293D] text-slate-300'
                              }`}
                            >
                              {link.unlockedNow
                                ? `🔗 Activa sinergia: ${link.synergy.icon} ${link.synergy.title}`
                                : link.ownedPartnerTitles.length > 0
                                ? `💠 Conecta con ${link.ownedPartnerTitles[0]} → ${link.synergy.icon} ${link.synergy.title}`
                                : `✨ Parte de sinergia: ${link.synergy.icon} ${link.synergy.title}`}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={finishExitToLobby}
              className="min-h-[42px] w-full rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-slate-300 inline-flex items-center justify-center gap-1.5 hover:border-slate-600 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Volver al Vestíbulo
            </button>
          </div>
        </div>
      )}

      {/* STARTER ANIME LOADOUT SELECTION OVERLAY (3 ATTACKS) */}
      {screen === 'STARTER_LOADOUT_PICK' && (
        <div className="fixed inset-0 z-30 bg-[#030406]/94 flex items-center justify-center p-4 overflow-y-auto">
          <div className="salas-modal-enter w-full max-w-md rounded-2xl border border-amber-400/55 bg-[#0A0B0F] p-4 space-y-3 shadow-2xl my-auto">
            <div className="text-center">
              <div className="text-xs font-black uppercase tracking-wider text-amber-300 inline-flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5" />
                {isTorre
                  ? `Arsenal Inicial · Torre (${activeSagaObj.shortTitle})`
                  : `Arsenal Inicial · Salas (${activeSagaObj.shortTitle})`}
              </div>
              <h4 className="text-sm font-black text-white mt-1">
                Elige tu set inicial de 3 técnicas (Básico, Especial y Definitiva):
              </h4>
            </div>

            <div className="flex flex-col gap-2.5">
              {starterLoadoutChoices.map((loadout) => (
                <button
                  key={loadout.setId}
                  type="button"
                  onClick={() => handlePickStarterLoadout(loadout)}
                  className="w-full text-left rounded-xl border border-[#253047] bg-[#07080B] hover:bg-[#101624] hover:border-amber-400/70 p-3 space-y-2 transition active:scale-[0.98]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-amber-300">
                      {loadout.setLabel}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 truncate">
                      {loadout.styleTag} · {loadout.animeLabel}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 text-[10.5px]">
                    <div className="rounded-lg bg-[#0C1220] border border-sky-500/25 px-2.5 py-1.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-black text-sky-300">Básico: </span>
                        <span className="font-bold text-white">{loadout.physical.name}</span>
                        <div className="text-[9.5px] text-slate-400 truncate">
                          {loadout.physical.effect}
                        </div>
                      </div>
                      <span className="shrink-0 font-black text-sky-200 tabular-nums">
                        {loadout.physical.dmgPct}%
                      </span>
                    </div>
                    <div className="rounded-lg bg-[#0C1220] border border-teal-500/25 px-2.5 py-1.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-black text-teal-300">Especial: </span>
                        <span className="font-bold text-white">{loadout.special.name}</span>
                        <div className="text-[9.5px] text-slate-400 truncate">
                          {loadout.special.effect}
                        </div>
                      </div>
                      <span className="shrink-0 font-black text-teal-200 tabular-nums">
                        {loadout.special.dmgPct}%
                      </span>
                    </div>
                    <div className="rounded-lg bg-[#141020] border border-amber-500/30 px-2.5 py-1.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-black text-amber-300">Definitiva: </span>
                        <span className="font-bold text-white">{loadout.ultimate.name}</span>
                        <div className="text-[9.5px] text-slate-400 truncate">
                          {loadout.ultimate.effect}
                        </div>
                      </div>
                      <span className="shrink-0 font-black text-amber-200 tabular-nums">
                        {loadout.ultimate.dmgPct}%
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={finishExitToLobby}
              className="min-h-[40px] w-full rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-slate-300 inline-flex items-center justify-center gap-1.5 hover:border-slate-600 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Volver al Vestíbulo
            </button>
          </div>
        </div>
      )}

      {/* UPGRADE / BLESSING PICK OVERLAY */}
      {screen === 'UPGRADE_PICK' && (
        <div className="fixed inset-0 z-30 bg-[#030406]/92 flex items-center justify-center p-4 overflow-y-auto">
          <div className="salas-modal-enter w-full max-w-md rounded-2xl border border-[#2DD4BF]/50 bg-[#0A0B0F] p-4 space-y-3 shadow-2xl my-auto">
            <div className="text-center">
              <div className="text-xs font-black uppercase tracking-wider text-teal-300">
                {isTorre
                  ? upgradeIsTowerBlessing
                    ? hudState.room % 10 === 0
                      ? `👑 ¡Torre ${getTowerAscentFloorInfo(hudState.room).towerRoman} Completada! (Piso ${hudState.room})`
                      : `🏛️ ¡Bloque ${getTowerAscentFloorInfo(hudState.room).blockNumber} Completado! (Piso ${hudState.room})`
                    : `Piso ${hudState.room}/100 Superado`
                  : `Sala ${hudState.room}/100 Completada`}
              </div>
              {lastClearSummary && (
                <div className="text-xs font-bold text-slate-200 mt-0.5 tabular-nums">
                  {SECONDARY_CURRENCY_ICON} +{lastClearSummary.totalSecondaryEarned}{' '}
                  {SECONDARY_CURRENCY_NAME}
                  {(lastClearSummary.coinsEarned || 0) > 0 && (
                    <span className="text-amber-300 ml-1">
                      · 🪙 +{lastClearSummary.coinsEarned}
                    </span>
                  )}
                  {(lastClearSummary.xpEarned || 0) > 0 && (
                    <span className="text-emerald-300 ml-1">
                      · +{lastClearSummary.xpEarned} XP
                    </span>
                  )}
                  {lastClearSummary.newlyUnlockedCheckpoint && (
                    <span className="text-emerald-300 ml-1">
                      · ¡Checkpoint {isTorre ? 'P.' : 'S.'}{lastClearSummary.newlyUnlockedCheckpoint}!
                    </span>
                  )}
                  {lastClearSummary.isFirstBossMilestone && (
                    <span className="text-amber-300 ml-1">
                      (¡Bono Jefe!)
                    </span>
                  )}
                </div>
              )}
              {lastClearSummary?.bossMilestoneDrop && (
                <div className="mt-2 rounded-xl border border-amber-400/50 bg-[#101624] px-3 py-2 text-left flex items-center gap-2">
                  <span className="text-xl shrink-0">
                    {lastClearSummary.bossMilestoneDrop.accessory.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[10px] font-black uppercase text-amber-300">
                      💎 Botín Jefe Hito (×25)
                    </div>
                    <div className="text-xs font-black text-white truncate">
                      {lastClearSummary.bossMilestoneDrop.accessory.name} [
                      {lastClearSummary.bossMilestoneDrop.accessory.rarity}]
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Every 5 Rooms/Floors: Optional Attack Technique Comparison & Swap */}
            {milestoneSwapOffer && (() => {
              const powerDelta = milestoneSwapOffer.candidate.dmgPct - milestoneSwapOffer.current.dmgPct;
              const deltaText =
                powerDelta > 0
                  ? `+${powerDelta}% vs actual`
                  : powerDelta < 0
                  ? `${powerDelta}% vs actual`
                  : 'Mismo poder';
              const deltaColor =
                powerDelta > 0
                  ? 'text-emerald-300'
                  : powerDelta < 0
                  ? 'text-rose-300'
                  : 'text-slate-300';
              return (
                <div className="rounded-xl border border-sky-400/45 bg-[#070B14] p-2.5 space-y-2 text-left">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-sky-300">
                    <span>
                      🔄 Reemplazo Opcional de Técnica ({milestoneSwapOffer.slot === 'physical' ? 'Básico' : milestoneSwapOffer.slot === 'special' ? 'Especial' : 'Definitiva'})
                    </span>
                    <span className={`${deltaColor} shrink-0 tabular-nums`}>
                      {deltaText}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                    <button
                      type="button"
                      onClick={() => setMilestoneSwapDecision('keep')}
                      className={`rounded-lg border p-2 text-left transition ${
                        milestoneSwapDecision === 'keep'
                          ? 'border-teal-400 bg-teal-500/15 ring-1 ring-teal-400/60'
                          : 'border-[#1E2638] bg-[#0B101C]'
                      }`}
                    >
                      <div className="text-[9px] font-black uppercase text-slate-400">
                        Actual Equipado
                      </div>
                      <div className="font-black text-white truncate mt-0.5">
                        {milestoneSwapOffer.current.name}
                      </div>
                      <div className="text-[9.5px] text-slate-300 leading-snug line-clamp-2 mt-0.5">
                        {milestoneSwapOffer.current.effect}
                      </div>
                      <div className="text-[9.5px] font-black text-teal-300 mt-1 tabular-nums">
                        Poder {milestoneSwapOffer.current.dmgPct}% · Mantener
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMilestoneSwapDecision('equip')}
                      className={`rounded-lg border p-2 text-left transition ${
                        milestoneSwapDecision === 'equip'
                          ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/60'
                          : 'border-[#1E2638] bg-[#0B101C]'
                      }`}
                    >
                      <div className="text-[9px] font-black uppercase text-amber-300">
                        Nueva Técnica
                      </div>
                      <div className="font-black text-white truncate mt-0.5">
                        {milestoneSwapOffer.candidate.name}
                      </div>
                      <div className="text-[9.5px] text-slate-300 leading-snug line-clamp-2 mt-0.5">
                        {milestoneSwapOffer.candidate.effect}
                      </div>
                      <div className="text-[9.5px] font-black text-amber-300 mt-1 tabular-nums">
                        Poder {milestoneSwapOffer.candidate.dmgPct}% ({powerDelta >= 0 ? `+${powerDelta}%` : `${powerDelta}%`}) · Equipar
                      </div>
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Every 5 Rooms/Floors: Finite Temporary Buff Selector */}
            {milestoneTempChoices.length > 0 && (
              <div className="rounded-xl border border-amber-400/45 bg-[#0A0E17] p-2.5 space-y-1.5 text-left">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                  ⏳ Elige 1 Mejora Temporal (Duración Finita):
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {milestoneTempChoices.map((tb) => {
                    const selected = milestoneTempPicked?.id === tb.id;
                    return (
                      <button
                        key={tb.id}
                        type="button"
                        onClick={() => setMilestoneTempPicked(tb)}
                        className={`rounded-lg border px-2.5 py-2 flex items-center gap-2 text-left transition ${
                          selected
                            ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/60'
                            : 'bg-[#07080B] border-[#1F2739] hover:border-slate-500'
                        }`}
                      >
                        <span className="text-lg shrink-0">{tb.icon}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1 text-[9.5px] font-black uppercase">
                            <span style={{ color: tb.accent }}>{tb.title}</span>
                            <span className="text-slate-300 tabular-nums shrink-0">
                              {tb.rarity} · {tb.durationSec}s/{tb.durationRooms}r
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-300 leading-snug">
                            {tb.desc}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <h4 className="text-xs sm:text-sm font-black text-white text-center">
              {upgradeIsTowerBlessing
                ? 'Confirma con 1 Bendición de Bloque/Torre:'
                : 'Confirma con 1 Mejora de Incursión:'}
            </h4>

            <div className="flex flex-col gap-2">
              {upgradeChoices.map((u) => {
                const curStacks = playerRef.current.upgradeCounts[u.id] || 0;
                const synLinks = upgradeIsTowerBlessing
                  ? []
                  : getSynergyLinksForUpgrade(playerRef.current.upgradeCounts, u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handlePickUpgrade(u)}
                    className="min-h-[58px] w-full text-left rounded-xl border bg-[#07080B] hover:bg-[#101622] px-3.5 py-2.5 flex items-center gap-3 transition active:scale-[0.98]"
                    style={{ borderColor: `${u.accent}66` }}
                  >
                    <span className="text-xl shrink-0">{u.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
                        <span className={u.rarity === 'mítico' ? 'text-[#FCA5A5]' : u.rarity === 'legendario' ? 'text-amber-300' : ''}>
                          {UPGRADE_CATEGORY_LABELS[u.category]} · {UPGRADE_RARITY_LABELS[u.rarity]}
                        </span>
                        <span className="tabular-nums text-slate-300">
                          Nv {curStacks + 1}/{u.maxStacks}
                        </span>
                      </div>
                      <div
                        className="text-xs font-black truncate mt-0.5"
                        style={{ color: u.accent }}
                      >
                        {u.title}
                      </div>
                      <div className="text-[11px] text-slate-400 leading-snug">
                        {u.desc}
                      </div>
                      {synLinks.length > 0 && (
                        <div className="mt-1 space-y-0.5">
                          {synLinks.slice(0, 2).map((link) => (
                            <div
                              key={link.synergy.id}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                link.unlockedNow
                                  ? 'bg-[#121A2A] border-amber-400/55 text-amber-200'
                                  : link.ownedPartnerTitles.length > 0
                                  ? 'bg-[#0C1919] border-teal-400/45 text-teal-200'
                                  : 'bg-[#090D16] border-[#1F293D] text-slate-300'
                              }`}
                            >
                              {link.unlockedNow
                                ? `🔗 Activa sinergia: ${link.synergy.icon} ${link.synergy.title} — ${link.synergy.desc}`
                                : link.ownedPartnerTitles.length > 0
                                ? `💠 Vinculado con ${link.ownedPartnerTitles[0]} → ${link.synergy.icon} ${link.synergy.title}`
                                : `✨ Sinergia posible: ${link.synergy.icon} ${link.synergy.title}`}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            {(() => {
              const activeSyns = getActiveBoostSynergies(playerRef.current.upgradeCounts);
              if (activeSyns.length === 0) return null;
              return (
                <div className="pt-1.5 border-t border-[#182032] text-left">
                  <div className="text-[10px] font-black text-amber-300 mb-1">
                    ✨ Sinergias activas en esta incursión:
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {activeSyns.map((syn) => (
                      <span
                        key={syn.id}
                        className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-[#141A29] border border-amber-400/65 text-amber-100 shadow-[0_0_12px_rgba(250,204,21,0.22)]"
                        title={syn.desc}
                      >
                        {syn.icon} {syn.title}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* 2-PATH CHOICE OVERLAY */}
      {screen === 'PATH_CHOICE' && (
        <div className="fixed inset-0 z-30 bg-[#030406]/92 flex items-center justify-center p-4 overflow-y-auto">
          <div className="salas-modal-enter w-full max-w-sm rounded-2xl border border-[#2DD4BF]/50 bg-[#0A0B0F] p-4 space-y-3 shadow-2xl">
            <div className="text-center">
              <div className="text-xs font-black uppercase tracking-wider text-teal-300 inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                Camino hacia Sala {hudState.room + 1}/100
              </div>
              <h4 className="text-sm font-black text-white mt-1">
                Elige 1 de los 2 caminos disponibles:
              </h4>
            </div>

            <div className="flex flex-col gap-2.5">
              {pathChoices.map((path) => (
                <button
                  key={path.id}
                  type="button"
                  onClick={() => handleChooseRoomPath(path)}
                  className="min-h-[76px] w-full text-left rounded-xl border bg-[#07080B] hover:bg-[#101622] px-3.5 py-3 flex items-start gap-3 transition active:scale-[0.98]"
                  style={{ borderColor: `${path.accent}77` }}
                >
                  <span className="text-2xl shrink-0 mt-0.5">{path.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-black truncate"
                        style={{ color: path.accent }}
                      >
                        {path.title}
                      </span>
                      <span className="text-[10px] font-black text-slate-300 shrink-0">
                        {path.tag}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-200 leading-snug mt-0.5">
                      {path.desc}
                    </p>
                    <div className="text-[10px] font-bold text-slate-400 mt-1 flex items-center gap-1">
                      <Shield className="w-3 h-3 shrink-0" />
                      <span>{path.tradeoff}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* RESPITE SANCTUARY OVERLAY */}
      {screen === 'RESPITE' && (
        <div className="fixed inset-0 z-30 bg-[#030406]/92 flex items-center justify-center p-4 overflow-y-auto">
          <div className="salas-modal-enter w-full max-w-sm rounded-2xl border border-emerald-400/50 bg-[#0A0B0F] p-5 text-center space-y-3.5 shadow-2xl">
            <div className="text-xs font-black uppercase tracking-wider text-emerald-300">
              Santuario · Sala {hudState.room}/100
            </div>
            <h4 className="text-base font-black text-white">
              Respiro antes del siguiente tramo
            </h4>
            <p className="text-xs text-slate-400">
              Prepárate para enfrentar al Jefe de la Sala{' '}
              {getNextBossWaveAfter(hudState.room)}.
            </p>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleRespiteChoice('heal')}
                className="min-h-[52px] w-full rounded-xl border border-emerald-400/60 bg-emerald-500/15 hover:bg-emerald-500/25 px-4 py-2.5 text-left flex items-center gap-3 transition"
              >
                <HeartPulse className="w-5 h-5 text-emerald-300 shrink-0" />
                <div>
                  <div className="text-xs font-black text-emerald-200">
                    Descanso Profundo (+32% HP)
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Cura tu vida y avanza a Sala {hudState.room + 1}.
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleRespiteChoice('focus')}
                className="min-h-[52px] w-full rounded-xl border border-amber-400/60 bg-amber-500/15 hover:bg-amber-500/25 px-4 py-2.5 text-left flex items-center gap-3 transition"
              >
                <Flame className="w-5 h-5 text-amber-300 shrink-0" />
                <div>
                  <div className="text-xs font-black text-amber-200">
                    Concentración (+14% Potencia y +14% HP)
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Potencia tu técnica para el Jefe ×10.
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SAGA VICTORY OVERLAY (WAVE 100 CLEARED) */}
      {screen === 'SAGA_VICTORY' && (
        <div className="fixed inset-0 z-30 bg-[#030406]/94 flex items-center justify-center p-4 overflow-y-auto">
          <div className="salas-modal-enter w-full max-w-sm rounded-2xl border border-amber-400/60 bg-[#0A0B0F] p-5 text-center space-y-3.5 shadow-2xl my-auto">
            <div className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center justify-center gap-1.5">
              <Trophy className="w-4 h-4" />
              {isTorre ? '¡TORRE 100/100 CONQUISTADA!' : '¡SAGA 100/100 COMPLETADA!'}
            </div>
            <h4 className="text-lg font-black text-white">
              {activeSagaObj.badgeIcon} {activeSagaObj.shortTitle}
            </h4>

            {lastClearSummary?.unlockedNextSagaTitle && (
              <div className="rounded-xl border border-emerald-400/45 bg-emerald-950/30 p-2.5 text-xs font-black text-emerald-200">
                🔓 {isTorre ? 'Nueva Torre' : 'Nueva Saga'} Desbloqueada: {lastClearSummary.unlockedNextSagaTitle}
              </div>
            )}

            {runReport.isNewPersonalRecord && (
              <div className="rounded-xl border border-amber-400/65 bg-amber-500/15 px-3 py-1.5 text-xs font-black text-amber-300">
                🏆 ¡NUEVO RÉCORD PERSONAL! ({isTorre ? 'Piso' : 'Sala'} {runReport.reachedRoom}/100)
              </div>
            )}

            <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] p-3 text-xs space-y-1.5 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">
                  {isTorre ? 'Pisos superados:' : 'Salas superadas:'}
                </span>
                <strong className="text-white">{runReport.clearedRooms}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Enemigos / Jefes derrotados:</span>
                <strong className="text-slate-100">
                  {runReport.enemiesDefeated} · 👑 {runReport.bossesDefeatedThisRun.length}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Récord personal:</span>
                <strong className="text-teal-300">
                  {isTorre ? 'Piso' : 'Sala'} {Math.max(bestFloor, runReport.reachedRoom)}/100
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total ganado:</span>
                <strong style={{ color: SECONDARY_CURRENCY_COLOR }}>
                  {SECONDARY_CURRENCY_ICON} +{runReport.secondaryEarned}{' '}
                  {SECONDARY_CURRENCY_NAME}
                </strong>
              </div>
              {(() => {
                const activeSyns = getActiveBoostSynergies(playerRef.current.upgradeCounts);
                if (activeSyns.length === 0) return null;
                return (
                  <div className="pt-1.5 border-t border-[#151822] text-left">
                    <div className="text-[10px] font-black uppercase text-amber-300 mb-1">
                      🔗 Sinergias activadas ({activeSyns.length})
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {activeSyns.map((syn) => (
                        <span
                          key={syn.id}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-[#101622] border border-amber-400/35 text-slate-200"
                        >
                          {syn.icon} {syn.title}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}
              {runReport.activeBlessingIds.length > 0 && (
                <div className="pt-1.5 border-t border-[#151822] text-left">
                  <div className="text-[10px] font-black uppercase text-orange-300 mb-1">
                    🏛️ Bendiciones de Torre ({runReport.activeBlessingIds.length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {TOWER_BLESSINGS_CATALOG.filter((b) =>
                      runReport.activeBlessingIds.includes(b.id)
                    ).map((b) => (
                      <span
                        key={b.id}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-[#101622] border border-orange-400/35 text-slate-200"
                      >
                        {b.icon} {b.title}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {bodegaVictoryMilestoneChest && (
              <div
                className="rounded-xl border p-3 text-left flex items-center gap-2.5 bg-[#07080B]"
                style={{
                  borderColor: `${BODEGA_CHEST_META[bodegaVictoryMilestoneChest.kind].accentColor}77`,
                }}
              >
                <span className="text-2xl shrink-0">
                  {BODEGA_CHEST_META[bodegaVictoryMilestoneChest.kind].badgeIcon}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-black text-amber-300">
                    {BODEGA_CHEST_META[bodegaVictoryMilestoneChest.kind].name} → Bodega
                  </div>
                  <div className="text-[10.5px] text-slate-300 truncate">
                    {bodegaVictoryMilestoneChest.origin}
                  </div>
                </div>
              </div>
            )}
            {bodegaRunChest && (
              <div
                className="rounded-xl border p-3 text-left flex items-center gap-2.5 bg-[#07080B]"
                style={{
                  borderColor: `${BODEGA_CHEST_META[bodegaRunChest.kind].accentColor}77`,
                }}
              >
                <span className="text-2xl shrink-0">
                  {BODEGA_CHEST_META[bodegaRunChest.kind].badgeIcon}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-black text-teal-200">
                    {BODEGA_CHEST_META[bodegaRunChest.kind].name} → Bodega
                  </div>
                  <div className="text-[10.5px] text-slate-300 truncate">
                    {bodegaRunChest.origin}
                  </div>
                </div>
              </div>
            )}
            {victoryMilestoneChest && (
              <ChestRewardCard chest={victoryMilestoneChest} compact />
            )}
            {runChest && <ChestRewardCard chest={runChest} compact />}

            {runBossDrops.length > 0 && (
              <div className="rounded-xl border border-amber-400/45 bg-[#101624] p-2.5 text-left space-y-1">
                <div className="text-[10px] font-black uppercase text-amber-300">
                  💎 Botines de Jefes ×25 obtenidos ({runBossDrops.length})
                </div>
                {runBossDrops.map((d, i) => (
                  <div key={`${d.accessory.id}-${i}`} className="text-xs text-white flex items-center justify-between gap-2">
                    <span className="truncate">
                      {d.accessory.icon} {d.accessory.name}
                    </span>
                    <span className="text-[10px] font-black uppercase text-teal-300 shrink-0">
                      {d.accessory.rarity}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-2">
              {(bodegaVictoryMilestoneChest || bodegaRunChest) && onOpenBodega && (
                <button
                  type="button"
                  onClick={() => {
                    finishExitToLobby();
                    onOpenBodega();
                  }}
                  className="min-h-[44px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5 bg-amber-400"
                >
                  <PackageOpen className="w-4 h-4" />
                  Abrir Cofres en Bodega
                </button>
              )}
              {lastClearSummary?.unlockedNextSagaId && (
                <button
                  type="button"
                  onClick={() =>
                    startNewTowerRun(lastClearSummary.unlockedNextSagaId!, 1)
                  }
                  className="min-h-[44px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5 bg-amber-400"
                >
                  <Swords className="w-4 h-4" />
                  Ir a {lastClearSummary.unlockedNextSagaTitle} ({isTorre ? 'Piso 1' : 'Sala 1'})
                </button>
              )}
              <button
                type="button"
                onClick={() => startNewTowerRun(runReport.sagaId, runReport.startWave)}
                className="min-h-[44px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5"
                style={{ backgroundColor: SECONDARY_CURRENCY_COLOR }}
              >
                <RotateCcw className="w-4 h-4" />
                Reintentar ahora ({isTorre ? 'Piso' : 'Sala'} {runReport.startWave})
              </button>
              <button
                type="button"
                onClick={finishExitToLobby}
                className="min-h-[44px] rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-slate-300 inline-flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                Volver al Vestíbulo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {screen === 'GAME_OVER' && (
        <div className="fixed inset-0 z-30 bg-[#030406]/94 flex items-center justify-center p-4 overflow-y-auto">
          <div className="salas-modal-enter w-full max-w-sm rounded-2xl border border-rose-500/45 bg-[#0A0B0F] p-5 text-center space-y-3.5 my-auto shadow-2xl">
            <div className="text-xs font-black uppercase tracking-wider text-rose-400">
              Fin de Incursión
            </div>
            <h4 className="text-lg font-black text-white">
              Caíste en {isTorre ? 'el Piso' : 'la Sala'} {runReport.reachedRoom}/100
            </h4>

            {runReport.isNewPersonalRecord && (
              <div className="rounded-xl border border-amber-400/65 bg-amber-500/15 px-3 py-1.5 text-xs font-black text-amber-300">
                🏆 ¡NUEVO RÉCORD PERSONAL! ({isTorre ? 'Piso' : 'Sala'} {runReport.reachedRoom} · Antes {runReport.previousBest})
              </div>
            )}

            <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] p-3 text-xs space-y-1.5 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">{isTorre ? 'Torre:' : 'Saga:'}</span>
                <strong className="text-white">{getSagaById(runReport.sagaId).shortTitle}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">
                  {isTorre ? 'Pisos superados:' : 'Salas superadas:'}
                </span>
                <strong className="text-white">{runReport.clearedRooms}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Enemigos / Jefes derrotados:</span>
                <strong className="text-slate-100">
                  {runReport.enemiesDefeated} · 👑 {runReport.bossesDefeatedThisRun.length}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Récord personal:</span>
                <strong className="text-teal-300">
                  {isTorre ? 'Piso' : 'Sala'} {Math.max(bestFloor, runReport.reachedRoom)}/100
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Ganado en esta incursión:</span>
                <strong style={{ color: SECONDARY_CURRENCY_COLOR }}>
                  {SECONDARY_CURRENCY_ICON} +{runReport.secondaryEarned}{' '}
                  {SECONDARY_CURRENCY_NAME}
                </strong>
              </div>
              {(() => {
                const activeSyns = getActiveBoostSynergies(playerRef.current.upgradeCounts);
                if (activeSyns.length === 0) return null;
                return (
                  <div className="pt-1.5 border-t border-[#151822] text-left">
                    <div className="text-[10px] font-black uppercase text-amber-300 mb-1">
                      🔗 Sinergias activadas ({activeSyns.length})
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {activeSyns.map((syn) => (
                        <span
                          key={syn.id}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-[#101622] border border-amber-400/35 text-slate-200"
                        >
                          {syn.icon} {syn.title}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}
              {runReport.activeBlessingIds.length > 0 && (
                <div className="pt-1.5 border-t border-[#151822] text-left">
                  <div className="text-[10px] font-black uppercase text-orange-300 mb-1">
                    🏛️ Bendiciones activas ({runReport.activeBlessingIds.length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {TOWER_BLESSINGS_CATALOG.filter((b) =>
                      runReport.activeBlessingIds.includes(b.id)
                    ).map((b) => (
                      <span
                        key={b.id}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-[#101622] border border-orange-400/35 text-slate-200"
                      >
                        {b.icon} {b.title}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {runMissions.some((m) => m.completed) && (
                <div className="flex justify-between pt-1 border-t border-[#151822]">
                  <span className="text-slate-400">Misiones rápidas:</span>
                  <strong className="text-emerald-300">
                    {runMissions.filter((m) => m.completed).length}/{runMissions.length} completadas
                  </strong>
                </div>
              )}
            </div>

            {bodegaRunChest && (
              <div
                className="rounded-xl border p-3 text-left flex items-center gap-2.5 bg-[#07080B]"
                style={{
                  borderColor: `${BODEGA_CHEST_META[bodegaRunChest.kind].accentColor}77`,
                }}
              >
                <span className="text-2xl shrink-0">
                  {BODEGA_CHEST_META[bodegaRunChest.kind].badgeIcon}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-black text-amber-300">
                    {BODEGA_CHEST_META[bodegaRunChest.kind].name} → Bodega
                  </div>
                  <div className="text-[10.5px] text-slate-300 truncate">
                    {bodegaRunChest.origin}
                  </div>
                </div>
              </div>
            )}
            {runChest && <ChestRewardCard chest={runChest} compact />}

            {runBossDrops.length > 0 && (
              <div className="rounded-xl border border-amber-400/45 bg-[#101624] p-2.5 text-left space-y-1">
                <div className="text-[10px] font-black uppercase text-amber-300">
                  💎 Botines de Jefes ×25 obtenidos ({runBossDrops.length})
                </div>
                {runBossDrops.map((d, i) => (
                  <div key={`${d.accessory.id}-${i}`} className="text-xs text-white flex items-center justify-between gap-2">
                    <span className="truncate">
                      {d.accessory.icon} {d.accessory.name}
                    </span>
                    <span className="text-[10px] font-black uppercase text-teal-300 shrink-0">
                      {d.accessory.rarity}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-2">
              {bodegaRunChest && onOpenBodega && (
                <button
                  type="button"
                  onClick={() => {
                    finishExitToLobby();
                    onOpenBodega();
                  }}
                  className="min-h-[44px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5 bg-amber-400"
                >
                  <PackageOpen className="w-4 h-4" />
                  Ir a Bodega y Abrir Cofre
                </button>
              )}
              <button
                type="button"
                onClick={() => startNewTowerRun(runReport.sagaId, runReport.startWave)}
                className="min-h-[44px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5"
                style={{ backgroundColor: SECONDARY_CURRENCY_COLOR }}
              >
                <RotateCcw className="w-4 h-4" />
                Reintentar ahora ({isTorre ? 'Piso' : 'Sala'} {runReport.startWave})
              </button>
              {(() => {
                const cps = sagaProgressMap[runReport.sagaId]?.checkpoints || [];
                const topCp = cps.length > 0 ? Math.max(...cps) : null;
                if (!topCp || topCp === runReport.startWave) return null;
                return (
                  <button
                    type="button"
                    onClick={() => startNewTowerRun(runReport.sagaId, topCp)}
                    className="min-h-[44px] rounded-xl bg-[#0E1726] border border-[#2DD4BF]/55 text-xs font-black text-teal-200 inline-flex items-center justify-center gap-1.5"
                  >
                    <Compass className="w-4 h-4" />
                    Entrar desde Checkpoint ({isTorre ? 'Piso' : 'Sala'} {topCp})
                  </button>
                );
              })()}
              <button
                type="button"
                onClick={finishExitToLobby}
                className="min-h-[44px] rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-slate-300 inline-flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                Volver al Vestíbulo / Tienda
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(fullscreenContent, document.body);
  }
  return fullscreenContent;
}
