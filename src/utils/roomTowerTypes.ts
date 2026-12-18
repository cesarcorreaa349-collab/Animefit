import type {
  MiniPetDef,
  PetAnimStyle,
  PetElementEffect,
  PetRarity,
  PetRole,
} from '../data/petsCatalog';
import type { PlayerRunUpgradeStats } from '../data/roomUpgrades';
import type {
  ChibiVisualProfile,
  EnemySignatureAttack,
  EnemyTelegraphPattern,
  ProjectileVisualStyle,
  RoomSkillSlot,
} from '../data/roomVisualCatalog';
import type {
  TechImpactKind,
  TechPoseId,
  TechSoundArch,
  TechVisualPattern,
} from '../data/roomTowerTechniques';
import { getNextBossWaveAfter, isTowerBossWave } from '../utils/animefit';
import type { ArenaFighterSnapshot } from '../components/ChibiArenaStage';

export type TowerScreenState =
  | 'LOBBY'
  | 'CHECKPOINT_BOOST_PICK'
  | 'STARTER_LOADOUT_PICK'
  | 'PLAYING'
  | 'PAUSED'
  | 'UPGRADE_PICK'
  | 'MILESTONE_10_CHEST'
  | 'PATH_CHOICE'
  | 'RESPITE'
  | 'SAGA_VICTORY'
  | 'GAME_OVER';

export type RiskPactId = 'normal' | 'tormenta' | 'temerario';

export interface RiskPactDef {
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

export const RISK_PACT_OPTIONS: RiskPactDef[] = [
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

export const RISK_PACT_MAP: Record<RiskPactId, RiskPactDef> = {
  normal: RISK_PACT_OPTIONS[0],
  tormenta: RISK_PACT_OPTIONS[1],
  temerario: RISK_PACT_OPTIONS[2],
};

export interface RoomPathOption {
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

export function buildRoomPathPair(
  nextRoom: number,
  isTorre = false
): [RoomPathOption, RoomPathOption] {
  const variant = Math.floor(nextRoom / 3) % 2;
  const unit = isTorre ? 'piso' : 'sala';
  const safePath: RoomPathOption =
    variant === 0
      ? {
          id: 'path_sanctuary',
          title: 'Portal Seguro · Santuario',
          tag: 'Recuperación y Control',
          desc: `Recuperas +18% HP al instante y obtienes +14% velocidad de ataque en este ${unit}.`,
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
          title: 'Portal Seguro · Vanguardia',
          tag: 'Escudo y Ritmo',
          desc: 'Recibes +1 🛡️ Escudo inmediato y +10% HP antes de cruzar.',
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
          title: 'Portal Grieta · Emboscada',
          tag: '+55% Botín y Mejoras Raras',
          desc: '+55% Frutas del Diablo al limpiar y mayor probabilidad de mejoras raras/épicas.',
          tradeoff: '+1 enemigo con aura de grieta · Meteoritos avisados',
          accent: '#F97316',
          icon: '🌀',
          rewardMult: 1.55,
          enemyHpMult: 1.1,
          enemyAtkMult: 1.14,
          extraEnemies: 1,
          forceMeteors: true,
          rarityBoost: true,
          healPct: 0,
          grantShield: 0,
          atkRateBoost: 0,
        }
      : {
          id: 'path_bounty',
          title: 'Portal Grieta · Desafío',
          tag: '+70% Botín y Poder',
          desc: '+70% Frutas del Diablo, mejoras de élite y +18% cadencia en combate.',
          tradeoff: 'Enemigos +18% HP/ATK · Meteoritos avisados',
          accent: '#A855F7',
          icon: '⚡',
          rewardMult: 1.7,
          enemyHpMult: 1.18,
          enemyAtkMult: 1.18,
          extraEnemies: 1,
          forceMeteors: true,
          rarityBoost: true,
          healPct: 0,
          grantShield: 0,
          atkRateBoost: 0.18,
        };

  return [safePath, riskyPath];
}

// Arena & Balanced Pacing / Mobile Performance Caps
export const ARENA_W = 420;
export const ARENA_H = 660;
export const WALL_PAD = 20;
export const WALL_TOP = WALL_PAD + 22;
export const PLAYER_RADIUS = 17;
export const MAX_ROOM_ENEMIES = 5;
export const HARD_MIN_SHOT_COOLDOWN = 0.38;
export const MAX_PROJECTILES_PER_BURST = 3;
export const ENEMY_MIN_ACTION_CD = 1.65;
export const BOSS_MIN_ACTION_CD = 1.45;
export const ENEMY_MAX_WALK_SPEED = 56;
export const ENEMY_MAX_DASH_SPEED = 72;
export const ENEMY_MAX_PROJ_SPEED = 88;
export const MAX_PLAYER_PROJECTILES_ON_SCREEN = 22;
export const MAX_ENEMY_PROJECTILES_ON_SCREEN = 12;
export const MAX_PARTICLES_ON_SCREEN = 90;
export const MAX_FLOATS_ON_SCREEN = 24;
export const MAX_BERRIES_ON_SCREEN = 18;
export const PLAYER_MAX_DAMAGE_CAP = 1450;

export interface PlayerRunState extends PlayerRunUpgradeStats {
  x: number;
  y: number;
  vx: number;
  vy: number;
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
  lastUsefulAimAngle: number;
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
  techPoseId?: TechPoseId;
  techCastPhase: 'none' | 'windup' | 'release';
  techCastTimer: number;
  techCastDuration: number;
  techPendingSlot: 'physical' | 'special' | 'ultimate' | null;
  techPendingFired: boolean;
  techAccentColor: string;
  techPattern: TechVisualPattern | null;
  comboHits: number;
  comboTimer: number;
  comboMult: 1 | 2 | 3 | 5;
  maxComboHits: number;
  maxComboMult: 1 | 2 | 3 | 5;
  awakeningTimer: number;
  awakeningCooldown: number;
  awakeningReady: boolean;
  awakeningUsedTotal: number;
  peakSingleHit: number;
  bestJustDodgeHpPct: number;
  almostPerfectStreak: number;
}

export function createInitialPlayerRunState(startMaxHp: number, startDmg: number): PlayerRunState {
  return {
    x: ARENA_W / 2,
    y: ARENA_H - 82,
    vx: 0,
    vy: 0,
    hp: startMaxHp,
    maxHp: startMaxHp,
    baseDmg: startDmg,
    damageMult: 1,
    moveSpeed: 102,
    attackRate: 1.1,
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
    lastUsefulAimAngle: -Math.PI / 2,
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
    techPoseId: undefined,
    techCastPhase: 'none',
    techCastTimer: 0,
    techCastDuration: 0,
    techPendingSlot: null,
    techPendingFired: false,
    techAccentColor: '#38BDF8',
    techPattern: null,
    comboHits: 0,
    comboTimer: 0,
    comboMult: 1,
    maxComboHits: 0,
    maxComboMult: 1,
    awakeningTimer: 0,
    awakeningCooldown: 0,
    awakeningReady: false,
    awakeningUsedTotal: 0,
    peakSingleHit: 0,
    bestJustDodgeHpPct: 100,
    almostPerfectStreak: 0,
  };
}

export type EnemyBehavior = 'chaser' | 'shooter' | 'dasher' | 'boss';

export interface RoomEnemy {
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
  bossPhaseLevel?: 0 | 1 | 2 | 3;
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
  stuckTimer?: number;
  lastProgressX?: number;
  lastProgressY?: number;
  detourTimer?: number;
  detourDirX?: number;
  detourDirY?: number;
  turnPauseTimer?: number;
  dashLungeTimer?: number;
  isGoldenChest?: boolean;
  goldenEscapeTimer?: number;
  isBossClone?: boolean;
  bossShieldHits?: number;
  bossShieldMax?: number;
  markedTimer?: number;
}

export interface RoomFlashChallenge {
  id: 'flash_speed' | 'flash_no_hit' | 'flash_combo';
  icon: string;
  title: string;
  desc: string;
  timeLimitSec: number;
  elapsedSec: number;
  targetValue: number;
  progressValue: number;
  bonusSecondary: number;
  bonusSpecialPct: number;
  status: 'active' | 'completed' | 'failed';
}

export function rollRoomFlashChallenge(
  room: number,
  isBossRoom: boolean,
  rng: () => number = Math.random
): RoomFlashChallenge | null {
  if (room < 2 || isBossRoom) return null;
  if (rng() > 0.52) return null;
  const roll = rng();
  if (roll < 0.36) {
    return {
      id: 'flash_speed',
      icon: '⏱️',
      title: 'Limpieza Relámpago',
      desc: 'Limpia la sala en menos de 26s',
      timeLimitSec: 26,
      elapsedSec: 0,
      targetValue: 26,
      progressValue: 0,
      bonusSecondary: 8 + Math.floor(room * 0.25),
      bonusSpecialPct: 25,
      status: 'active',
    };
  }
  if (roll < 0.7) {
    return {
      id: 'flash_no_hit',
      icon: '🛡️',
      title: 'Reflejos Intactos',
      desc: 'Supera la sala sin recibir daño directo',
      timeLimitSec: 0,
      elapsedSec: 0,
      targetValue: 1,
      progressValue: 1,
      bonusSecondary: 10 + Math.floor(room * 0.25),
      bonusSpecialPct: 30,
      status: 'active',
    };
  }
  return {
    id: 'flash_combo',
    icon: '🔥',
    title: 'Racha Imparable',
    desc: 'Alcanza un combo de 12 golpes sin recibir daño',
    timeLimitSec: 0,
    elapsedSec: 0,
    targetValue: 12,
    progressValue: 0,
    bonusSecondary: 9 + Math.floor(room * 0.25),
    bonusSpecialPct: 25,
    status: 'active',
  };
}

export interface Milestone10ChestOption {
  id: 'chest_supply' | 'chest_surge';
  icon: string;
  title: string;
  desc: string;
  accent: string;
  healPct: number;
  bonusSecondary: number;
  shieldBonus: number;
  dmgMultAdd: number;
  kiGain: number;
}

export const MILESTONE_10_CHEST_OPTIONS: [
  Milestone10ChestOption,
  Milestone10ChestOption,
] = [
  {
    id: 'chest_supply',
    icon: '💰',
    title: 'Cofre de Reserva',
    desc: '+35% HP recuperado, +1 🛡️ Escudo y +18 🍇 Frutas al instante.',
    accent: '#34D399',
    healPct: 0.35,
    bonusSecondary: 18,
    shieldBonus: 1,
    dmgMultAdd: 0,
    kiGain: 40,
  },
  {
    id: 'chest_surge',
    icon: '⚡',
    title: 'Cofre de Poder',
    desc: '+14% Potencia de Ataque permanente, +100% Especial y +12 🍇 Frutas.',
    accent: '#FACC15',
    healPct: 0.12,
    bonusSecondary: 12,
    shieldBonus: 0,
    dmgMultAdd: 0.14,
    kiGain: 100,
  },
];

export interface RunQuickMission {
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

export function buildQuickRunMissions(startWave: number): RunQuickMission[] {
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

export interface RoomProjectile {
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
  visualPattern?: TechVisualPattern;
  impactKind?: TechImpactKind;
  soundArch?: TechSoundArch;
  variantSeed?: number;
}

export interface RoomBeamEffect {
  id: number;
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
  color: string;
  coreColor: string;
  visualPattern: TechVisualPattern;
  life: number;
  maxLife: number;
  dmg: number;
  hitEnemyIds: Set<number>;
  slot: 'physical' | 'special' | 'ultimate';
  isCrit?: boolean;
  impactKind: TechImpactKind;
}

export interface RoomCloneSummon {
  id: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  targetEnemyId: number | null;
  angle: number;
  color: string;
  life: number;
  maxLife: number;
  damage: number;
  strikeDone: boolean;
  variantSeed: number;
  slot: 'physical' | 'special' | 'ultimate';
}

export interface RoomTechAura {
  id: number;
  x: number;
  y: number;
  radius: number;
  color: string;
  coreColor: string;
  visualPattern: TechVisualPattern;
  life: number;
  maxLife: number;
  dmgPerTick: number;
  tickTimer: number;
  angle: number;
  followPlayer?: boolean;
  impactKind: TechImpactKind;
}

export interface RoomTechImpact {
  id: number;
  x: number;
  y: number;
  radius: number;
  color: string;
  coreColor: string;
  kind: TechImpactKind;
  life: number;
  maxLife: number;
  angle: number;
}

export interface ArenaHazardTelegraph {
  id: number;
  x: number;
  y: number;
  r: number;
  timer: number;
  maxTimer: number;
  damage: number;
  color: string;
}

export interface RoomParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  vy?: number;
  isPlayerDamage?: boolean;
}

export interface PetRuntimeState {
  x: number;
  y: number;
  angle: number;
  facingAngle?: number;
  cooldownTimer: number;
  castFlashTimer: number;
  castFlashMax?: number;
  animStyle?: PetAnimStyle;
  shockwaveTimer: number;
  shockwaveX: number;
  shockwaveY: number;
}

export interface RoomBerry {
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

export const PET_RARITY_LABELS: Record<PetRarity, { label: string; color: string }> = {
  común: { label: 'Común', color: '#94A3B8' },
  raro: { label: 'Raro', color: '#34D399' },
  épico: { label: 'Épico', color: '#A855F7' },
  legendario: { label: 'Legendario', color: '#FACC15' },
  mítico: { label: 'Mítico', color: '#FB7185' },
};

export const PET_ROLE_LABELS: Record<PetRole, string> = {
  ataque: 'Ataque',
  defensa: 'Defensa',
  apoyo: 'Apoyo',
  utilidad: 'Utilidad',
};

export interface WaveBracketModifier {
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

export function getWaveBracketModifier(room: number): WaveBracketModifier {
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
      playerSpeedMult: 1.07,
      enemySpeedMult: 1.03,
      projSpeedMult: 1.04,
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
      projSpeedMult: 1.04,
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

export type SpotRoomModifierId = 'energized_floor' | 'orb_rain' | 'boss_overdrive';

export interface SpotRoomModifierDef {
  id: SpotRoomModifierId;
  label: string;
  shortRule: string;
  color: string;
  kiGainMult: number;
  playerSpeedMult: number;
}

export function getRoomSpotModifier(
  room: number,
  isBossRoom: boolean,
  _isTorre: boolean
): SpotRoomModifierDef | null {
  if (room < 2) return null;
  if (isBossRoom && room >= 10) {
    return {
      id: 'boss_overdrive',
      label: '🔥 Jefe Fase Extra',
      shortRule: 'El jefe desata ráfaga extra bajo 25% HP · +12 Frutas al derrotarlo',
      color: '#FB7185',
      kiGainMult: 1,
      playerSpeedMult: 1,
    };
  }
  if (!isBossRoom && room % 4 === 2) {
    return {
      id: 'energized_floor',
      label: '⚡ Suelo Energizado',
      shortRule: 'Zonas eléctricas recargan tu Especial y aceleran tu desplazamiento (+8%)',
      color: '#FACC15',
      kiGainMult: 1.1,
      playerSpeedMult: 1.08,
    };
  }
  if (!isBossRoom && room % 4 === 0) {
    return {
      id: 'orb_rain',
      label: '💠 Lluvia de Orbes',
      shortRule: 'Más berries curativas (+3) y +1 Orbe al limpiar, pero -20% carga de Ki',
      color: '#38BDF8',
      kiGainMult: 0.8,
      playerSpeedMult: 1,
    };
  }
  return null;
}

export const SKILL_SLOT_LABELS: Record<RoomSkillSlot, string> = {
  physical: 'Básica',
  special: 'Especial',
  ultimate: 'Definitiva',
};

export function toEnemySnapshots(enemies: RoomEnemy[]): ArenaFighterSnapshot[] {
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
    isGoldenChest: Boolean(e.isGoldenChest),
    isBossClone: Boolean(e.isBossClone),
    bossShieldHits: e.bossShieldHits || 0,
    bossShieldMax: e.bossShieldMax || 0,
  }));
}
