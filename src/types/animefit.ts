export interface EvolutionStage {
  levelReq: number;
  phase: string;
}

export type CharacterGender = 'M' | 'F';

export interface CharacterDef {
  id: string;
  name: string;
  anime: string;
  auraColor: string;
  icon: string;
  gender: CharacterGender;
  stages: EvolutionStage[];
}

export type ExerciseMuscle =
  | 'Pecho'
  | 'Espalda'
  | 'Piernas'
  | 'Glúteos'
  | 'Hombros'
  | 'Bíceps'
  | 'Tríceps'
  | 'Abdomen'
  | 'Cardio';

export type ExerciseLocationType =
  | 'Máquinas Gym'
  | 'Pesos Libres'
  | 'Casa'
  | 'Calistenia';

export interface ExerciseDef {
  id: string;
  name: string;
  muscle: ExerciseMuscle;
  type: ExerciseLocationType;
  subTag: string;
  isCardio: boolean;
  isBodyweight: boolean;
  cues: string;
}

export interface RoutineSetTemplate {
  weight: number | '';
  reps: number | '';
}

export interface RoutineExerciseItem {
  exId: string;
  sets: number;
  targetReps: string;
  plannedSets?: RoutineSetTemplate[];
  notes?: string;
  supersetGroup?: string;
}

export interface RoutineFolder {
  id: string;
  name: string;
  createdAt: string;
}

export interface Routine {
  id: string;
  name: string;
  published: boolean;
  author: string;
  likes: number;
  exercises: RoutineExerciseItem[];
  folderId?: string;
  assignedDays?: number[];
}

export type WorkoutSetType =
  | 'warmup'
  | 'effective'
  | 'drop'
  | 'rest_pause'
  | 'failure';

export interface WorkoutSet {
  weight: number | '';
  reps: number | '';
  rir?: number | '';
  setType?: WorkoutSetType;
  repsLeft?: number | '';
  repsRight?: number | '';
  done: boolean;
  isPR: boolean;
  isOneRmPR?: boolean;
}

export interface ActiveWorkoutExercise {
  exId: string;
  exName?: string;
  targetReps: string;
  notes?: string;
  supersetGroup?: string;
  unilateral?: boolean;
  baselinePr?: number;
  baselineHasPrior?: boolean;
  sets: WorkoutSet[];
}

export interface ActiveWorkout {
  name: string;
  startedAt: number;
  restEndAt: number | null;
  restDuration: number;
  exercises: ActiveWorkoutExercise[];
  pausedForLater?: boolean;
  pausedAt?: number;
  circuitMode?: boolean;
}

export interface WorkoutHistoryEntry {
  date: string;
  name: string;
  durationMs: number;
  sets: number;
  volume: number;
  xp: number;
  exercises: ActiveWorkoutExercise[];
}

export type StoryAlignmentKey = 'honor' | 'fury' | 'strategy';

export interface StoryAlignment {
  honor: number;
  fury: number;
  strategy: number;
}

export interface StoryProgress {
  completedChapters: string[];
  choices: Record<string, StoryAlignmentKey>;
  currentChapterId: string | null;
  currentNodeIndex: number;
  alignment: StoryAlignment;
  claimedRewards: string[];
  lastChapterCompletedAt?: string | null;
}

export interface StoryChoiceOption {
  id: string;
  label: string;
  alignment: StoryAlignmentKey;
  buffLabel: string;
  replySpeaker: string;
  replySpeakerCharId: string;
  replyText: string;
}

export interface StorySceneNode {
  speaker: string;
  speakerCharId: string;
  text: string;
  choices?: StoryChoiceOption[];
}

export interface StoryChapter {
  id: string;
  number: number;
  saga: string;
  title: string;
  subtitle: string;
  minLevel: number;
  bossCharId: string;
  bossTitle: string;
  bossHp: number;
  bossAtk: number;
  bossDefensePct?: number;
  bossSignatureMove: string;
  allyCharId?: string;
  xpReward: number;
  missionName: string;
  missionDesc: string;
  missionExercises: RoutineExerciseItem[];
  nodes: StorySceneNode[];
  victoryText: string;
  defeatText: string;
}

export type AthleteSex = 'masculino' | 'femenino';
export type ExperienceUnit = 'meses' | 'años';

export interface AthleteProfileSetup {
  age: number;
  sex: AthleteSex;
  weightKg: number;
  heightCm: number;
  experienceValue: number;
  experienceUnit: ExperienceUnit;
  trainingStyles: string[];
  completedAt: string;
}

export type SleepQuality = 'mala' | 'regular' | 'buena' | 'excelente';

export interface DailyWellnessLog {
  date: string;
  steps: number;
  stepGoal: number;
  sleepHours: number;
  sleepGoal: number;
  sleepQuality?: SleepQuality;
  bedTime?: string;
  wakeTime?: string;
  stepsXpAwarded?: boolean;
  sleepXpAwarded?: boolean;
}

export interface DailyWellnessState {
  stepGoal: number;
  sleepGoal: number;
  logs: Record<string, DailyWellnessLog>;
}

export interface FriendNotification {
  id: string;
  fromUsername: string;
  fromCharId: string;
  fromLevel: number;
  createdAt: string;
  read: boolean;
}

export type ShopItemCategory =
  | 'xp_capsule'
  | 'combat_consumable'
  | 'survival_support'
  | 'cosmetic_aura'
  | 'cosmetic_title'
  | 'cosmetic_emblem'
  | 'victory_quote'
  | 'pvp_intro'
  | 'pvp_emote'
  | 'pvp_finisher';

export type ShopItemRarity = 'común' | 'raro' | 'épico' | 'legendario' | 'mítico';

export type ShopItemEffectKind =
  | 'xp'
  | 'heal_hp'
  | 'auto_revive'
  | 'charge_energy'
  | 'emergency_energy'
  | 'temp_guard'
  | 'atk_crit_buff'
  | 'evasion_agility'
  | 'accuracy_stability'
  | 'survival_wave_ration'
  | 'survival_wave_boost'
  | 'cosmetic';

export interface ShopItemDef {
  id: string;
  name: string;
  anime: string;
  category: ShopItemCategory;
  rarity: ShopItemRarity;
  price: number;
  icon: string;
  description: string;
  effectKind: ShopItemEffectKind;
  effectValue?: number;
  secondaryValue?: number;
  turns?: number;
  perBattleLimit?: number;
  storyLimit?: number;
  survivalRunLimit?: number;
  accentColor?: string;
  cosmeticLabel?: string;
  extraQuote?: string;
  emoteSoundKey?: string;
  emotePhrase?: string;
}

export interface UserInventoryEntry {
  itemId: string;
  quantity: number;
  lastBuyPrice?: number;
}

export interface EquippedCosmetics {
  auraId?: string | null;
  titleId?: string | null;
  emblemId?: string | null;
  pvpIntroId?: string | null;
  pvpFinisherId?: string | null;
  frameId?: string | null;
  streakAuraId?: string | null;
  streakTitleId?: string | null;
  streakImpactId?: string | null;
}

export interface DailyShopPurchaseTracker {
  dateKey: string;
  itemsBought: number;
}

export interface DailyPvpXpTracker {
  dateKey: string;
  xpEarned: number;
  coinsEarned?: number;
}

export interface DailySurvivalCoinTracker {
  dateKey: string;
  coinsEarned: number;
}

export interface PvpCosmeticLoadout {
  title?: string | null;
  titleName?: string | null;
  emblem?: string | null;
  emblemIcon?: string | null;
  auraColor?: string | null;
  auraLabel?: string | null;
  introBanner?: string | null;
  introColor?: string | null;
  pvpIntro?: {
    icon: string;
    bannerText: string;
    color: string;
  } | null;
  finisherId?: string | null;
  finisherLabel?: string | null;
  pvpFinisher?: {
    id: string;
    icon: string;
    title: string;
    color: string;
  } | null;
  ownedEmotes?: string[];
}

export type AccessorySlot =
  | 'helm'
  | 'armor'
  | 'ring'
  | 'amulet'
  | 'gloves'
  | 'boots'
  | 'weapon'
  | 'halo'
  | 'orb';

export type AccessoryVisualStyle =
  | 'band'
  | 'straw_hat'
  | 'visor'
  | 'mask'
  | 'crown'
  | 'cape'
  | 'vest'
  | 'aura_ring'
  | 'orb_orbit'
  | 'star_crest';

export interface AccessoryStats {
  atk?: number;
  hp?: number;
  def?: number;
  moveSpeedPct?: number;
  atkSpeedPct?: number;
  critPct?: number;
  cooldownPct?: number;
  kiBonus?: number;
  roomShield?: number;
  roomHealPct?: number;
  roomWaveDmgPct?: number;
}

export interface AccessorySetBonusTier {
  piecesRequired: 2 | 3 | 4;
  label: string;
  stats: AccessoryStats;
}

export interface AccessorySetDef {
  id: string;
  name: string;
  anime: string;
  accentColor: string;
  icon: string;
  description: string;
  tiers: AccessorySetBonusTier[];
}

export type OrbActiveKind = 'shield' | 'heal' | 'overdrive' | 'barrier';

export interface AnimeAccessoryDef {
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
  description: string;
  roomVisualNote: string;
  setId?: string;
  setName?: string;
  stats: AccessoryStats;
  roomEffectLabel?: string;
  orbActiveKind?: OrbActiveKind;
  orbActiveValue?: number;
}

export interface EquippedAccessories {
  helmId?: string | null;
  armorId?: string | null;
  ringId?: string | null;
  amuletId?: string | null;
  glovesId?: string | null;
  bootsId?: string | null;
  weaponId?: string | null;
  haloId?: string | null;
  orbId?: string | null;
}

export interface DailyAccessoryPurchaseTracker {
  dateKey: string;
  itemsBought: number;
}

export interface SagaRoomProgressEntry {
  unlocked: boolean;
  bestWave: number;
  completed: boolean;
  checkpoints: number[];
  bossMilestones: number[];
}

export type ChestRewardSource =
  | 'tower_run'
  | 'tower_milestone'
  | 'story_stage'
  | 'story_saga'
  | 'training_streak';
export type ChestItemSourceKind =
  | 'shop_item'
  | 'accessory'
  | 'character'
  | 'mini_pet';

export interface ChestRewardEntry {
  kind: ChestItemSourceKind;
  id: string;
  name: string;
  icon: string;
  anime?: string;
  rarity?: string;
  quantity?: number;
  isDuplicateCompensation?: boolean;
  compensationText?: string;
  compensationCoins?: number;
  compensationSecondary?: number;
  compensationXp?: number;
}

export type BodegaChestKind =
  | 'dojo'
  | 'ki'
  | 'arena'
  | 'racha'
  | 'despertar'
  | 'legendario';

export type BodegaChestRarity =
  | 'común'
  | 'raro'
  | 'épico'
  | 'legendario'
  | 'mítico';

export interface BodegaChestItem {
  uid: string;
  kind: BodegaChestKind;
  name: string;
  rarity: BodegaChestRarity;
  origin: string;
  obtainedAt: string;
  accentColor: string;
  milestoneValue?: number;
  sagaName?: string;
  sourceTag?: ChestRewardSource;
}

export interface FuryModeState {
  startedAt: number;
  expiresAt: number;
  atkBonusPct: number;
  sourceWorkoutName?: string;
}

export interface PlayerCombatScaling {
  level: number;
  stageIndex: number;
  baseHp: number;
  baseAtk: number;
  maxHp: number;
  atkWithoutFury: number;
  atk: number;
  furyActive: boolean;
  furyAtkBonusPct: number;
  furyRemainingMs: number;
  furyExpiresAt: number | null;
}

export interface ChestRewardSummary {
  chestId: string;
  source: ChestRewardSource;
  bodegaKind?: BodegaChestKind;
  title: string;
  tierLabel: string;
  accentColor: string;
  coinsEarned: number;
  secondaryEarned: number;
  xpEarned?: number;
  exclusivePrize?: ChestRewardEntry | null;
  items: ChestRewardEntry[];
  newlyUnlockedNames: string[];
}

export interface BossMilestoneDropResult {
  accessory: AnimeAccessoryDef;
  isDuplicate: boolean;
  masteryLevel: number;
  bonusSecondary: number;
}

export interface NewContentIndicators {
  chars?: string[];
  pets?: string[];
  accessories?: string[];
  items?: string[];
}

export interface SalasWorkoutBoost {
  charges: number;
  lastWorkoutDate: string;
  lastWorkoutName?: string;
}

export interface ModeChestProgress {
  firstRunClaimed: boolean;
  bestRecord: number;
  claimed25Milestones: number[];
}

export interface ChestRulesProgress {
  salas: ModeChestProgress;
  torre: ModeChestProgress;
  awardedWorkoutSessionIds?: string[];
}

export interface UserProfile {
  username: string;
  email: string;
  pass?: string;
  charId: string;
  xp: number;
  coins?: number;
  secondaryCoins?: number;
  unlockedChars?: string[];
  charXpOffsets?: Record<string, number>;
  inventory?: UserInventoryEntry[];
  equippedCosmetics?: EquippedCosmetics;
  ownedAccessories?: string[];
  equippedAccessories?: EquippedAccessories;
  accessoryDuplicates?: Record<string, number>;
  ownedPets?: string[];
  equippedPetId?: string | null;
  favoritePets?: string[];
  petDuplicates?: Record<string, number>;
  petShards?: number;
  shopDailyPurchases?: DailyShopPurchaseTracker;
  accessoryShopDailyPurchases?: DailyAccessoryPurchaseTracker;
  pvpDailyXp?: DailyPvpXpTracker;
  survivalDailyCoins?: DailySurvivalCoinTracker;
  workoutsDone: number;
  prs: Record<string, number>;
  oneRmRecords?: Record<string, number>;
  history: WorkoutHistoryEntry[];
  friends: string[];
  friendNotifications?: FriendNotification[];
  groups: string[];
  customExercises: ExerciseDef[];
  routines: Routine[];
  routineFolders?: RoutineFolder[];
  exerciseNotes?: Record<string, string>;
  storyRoutineId?: string;
  pvpWins?: number;
  pvpLosses?: number;
  survivalBestWave?: number;
  towerBestFloor?: number;
  towerSagaProgress?: Record<string, SagaRoomProgressEntry>;
  roomBestFloor?: number;
  roomBossMilestonesDefeated?: number[];
  roomSagaProgress?: Record<string, SagaRoomProgressEntry>;
  discoveredRoomUpgrades?: string[];
  discoveredRoomSynergies?: string[];
  claimedStorySagaChests?: string[];
  newContentIndicators?: NewContentIndicators;
  dailyStreakCount?: number;
  dailyStreakBest?: number;
  dailyStreakLastDate?: string | null;
  lastStreakChestDate?: string | null;
  salasWorkoutBoost?: SalasWorkoutBoost;
  bodegaChests?: BodegaChestItem[];
  bodegaOpenedCount?: number;
  chestRulesProgress?: ChestRulesProgress;
  battlePass?: BattlePassState;
  furyMode?: FuryModeState | null;
  story?: StoryProgress;
  profileSetup?: AthleteProfileSetup;
  wellness?: DailyWellnessState;
}

export interface BattlePassState {
  seasonId: string;
  zeniXp: number;
  zeniTotalEarned?: number;
  claimedTiers: number[];
  lastUpdatedAt?: string;
}

export interface MoveSkillDef {
  name: string;
  effect: string;
}

export interface CharacterEnergyProfile {
  name: string;
  shortName: string;
  barLabel: string;
  chargeLabel: string;
  clashLabel: string;
  color: string;
  barGradientFrom: string;
  barGradientTo: string;
}

export interface PhaseMoveset {
  stageName: string;
  styleLabel: string;
  elementTag: string;
  accentColor: string;
  energy: CharacterEnergyProfile;
  physical: MoveSkillDef;
  special: MoveSkillDef;
  guard: MoveSkillDef;
  ultimate: MoveSkillDef;
  isFallback: boolean;
}

export interface TrainingPvpBonus {
  workoutsDone: number;
  streakCount: number;
  bonusAura: number;
  ultBoostPct: number;
  badgeLabel: string | null;
}

export interface PvpFighterState {
  username: string;
  charId: string;
  stageName: string;
  level: number;
  hp: number;
  maxHp: number;
  baseAtk: number;
  critChance: number;
  aura: number;
  guarding: boolean;
  auraColor?: string;
  energyName?: string;
  energyColor?: string;
  ultBoostPct?: number;
  streakLabel?: string | null;
  streakCount?: number;
  cosmetics?: PvpCosmeticLoadout;
}

export interface PvpClashState {
  initiator: string;
  endsAt: number;
  taps: Record<string, number>;
  initiatorSkill?: string;
  defenderSkill?: string;
  clashKind?: 'ultimate' | 'beam_clash';
}

export interface PvpPlayerConnectionStatus {
  connected: boolean;
  reconnectingUntil?: number | null;
}

export interface PvpCombatEvent {
  id: string;
  actor: string;
  target?: string;
  action:
    | 'strike'
    | 'special'
    | 'guard'
    | 'ultimate'
    | 'charge_ki'
    | 'dash'
    | 'meteor_hit'
    | 'void_fall'
    | 'clash_win'
    | 'clash_reflect'
    | 'timeout'
    | 'forfeit'
    | 'disconnect';
  damage?: number;
  heal?: number;
  auraGain?: number;
  crit?: boolean;
  blocked?: boolean;
  skillName?: string;
  auraColor?: string;
  label: string;
}

export interface PvpRealtimePose {
  username: string;
  x: number;
  z: number;
  yaw: number;
  moving: boolean;
  dashing: boolean;
  chargingKi: boolean;
  guarding?: boolean;
  falling?: boolean;
  fallY?: number;
  ts: number;
}

export type PvpMatchKind = 'public_random' | 'friend_duel' | 'private_room';

export interface PvpEmoteEvent {
  id: string;
  sender: string;
  emoteId: string;
  label: string;
  icon: string;
  phrase: string;
  soundKey: string;
  ts: number;
}

export interface PvpMatchState {
  id: string;
  status: 'active' | 'finished';
  matchKind?: PvpMatchKind;
  realtime?: boolean;
  startedAt?: number;
  floorSeed?: number;
  defeatReason?: 'ko' | 'void_fall' | 'forfeit' | 'timeout' | 'disconnect';
  turn: string;
  turnEndsAt?: number;
  turnDurationMs?: number;
  round: number;
  winner: string | null;
  players: Record<string, PvpFighterState>;
  playerOrder: [string, string];
  playerStatus?: Record<string, PvpPlayerConnectionStatus>;
  clash: PvpClashState | null;
  lastEvent?: PvpCombatEvent | null;
  lastEmote?: PvpEmoteEvent | null;
  damageDealt?: Record<string, number>;
  xpRewards?: Record<string, number>;
  coinRewards?: Record<string, number>;
  xpCapNotices?: Record<string, string>;
  rematchRequestedBy?: string[];
  log: string[];
  rewardsGranted?: boolean;
}

export interface PvpInvite {
  id: string;
  fromUsername: string;
  fromCharId: string;
  fromLevel: number;
  toUsername: string;
}

export type KothPhase =
  | 'waiting'
  | 'intro'
  | 'active'
  | 'round_end'
  | 'rotate'
  | 'cleanup';

export type KothActionType =
  | 'strike'
  | 'guard'
  | 'special'
  | 'charge_ki';

export interface KothPlayerEntry {
  username: string;
  charId: string;
  stageName: string;
  level: number;
  ready: boolean;
  connected: boolean;
  reconnectingUntil?: number | null;
  auraColor?: string;
}

export interface KothRecentResult {
  roundId: string;
  winner: string;
  loser: string;
  kingWon: boolean;
  streakAfter: number;
  ts: number;
}

export interface KothFighterState {
  username: string;
  charId: string;
  stageName: string;
  level: number;
  hp: number;
  maxHp: number;
  ki: number;
  maxKi: number;
  stamina: number;
  maxStamina: number;
  baseAtk: number;
  guarding: boolean;
  hitstunUntil: number;
  auraColor?: string;
  energyName?: string;
  energyColor?: string;
}

export interface KothRoundEvent {
  id: string;
  actor: string;
  target?: string;
  action: KothActionType | 'timeout' | 'forfeit' | 'disconnect';
  damage?: number;
  heal?: number;
  kiDelta?: number;
  staminaDelta?: number;
  blocked?: boolean;
  skillName?: string;
  label: string;
}

export interface KothRoundState {
  roundId: string;
  roundNumber: number;
  king: string;
  challenger: string;
  startedAt: number;
  endsAt: number;
  durationMs: number;
  fighters: Record<string, KothFighterState>;
  lastEvent: KothRoundEvent | null;
  winner: string | null;
  loser: string | null;
  reason: string | null;
  kingStreakAfter: number;
}

export interface KothRoomState {
  roomId: string;
  capacity: number;
  phase: KothPhase;
  phaseEndsAt: number | null;
  king: string | null;
  kingStreak: number;
  bestStreak?: { username: string; streak: number } | null;
  recentResults?: KothRecentResult[];
  queue: string[];
  members: Record<string, KothPlayerEntry>;
  round: KothRoundState | null;
  lastNotice: string | null;
  updatedAt: number;
}

export interface KothRoundEndPayload {
  roomId: string;
  roundId: string;
  winner: string;
  loser: string;
  king: string | null;
  kingStreak: number;
  reason: string;
  nextRotationAt: number;
}

export type KothClientMessage =
  | { type: 'pvp:koth_join'; roomId?: string }
  | { type: 'pvp:koth_leave'; roomId?: string }
  | { type: 'pvp:koth_ready'; roomId?: string; ready: boolean }
  | { type: 'pvp:koth_action'; roomId?: string; roundId: string; action: KothActionType }
  | { type: 'pvp:koth_forfeit'; roomId?: string; roundId: string }
  | { type: 'pvp:koth_sync'; roomId?: string };

export type KothServerMessage =
  | { type: 'pvp:koth_state'; state: KothRoomState }
  | { type: 'pvp:koth_round_start'; roomId: string; round: KothRoundState; phaseEndsAt: number }
  | ({ type: 'pvp:koth_round_end' } & KothRoundEndPayload)
  | { type: 'pvp:koth_rotated'; roomId: string; king: string | null; kingStreak: number; queue: string[] }
  | { type: 'pvp:koth_notice'; roomId: string; message: string };

export type Duel3DArenaId = 'konoha' | 'wastelands' | 'grandline' | 'wisteria';

export type Duel3DBoostKind =
  | 'heal'
  | 'fury'
  | 'ki'
  | 'shield'
  | 'haste'
  | 'meteor';

export type Duel3DActionKind =
  | 'shot'
  | 'special'
  | 'ultimate'
  | 'dash'
  | 'pet'
  | 'charge_ki';

export type Duel3DStatus =
  | 'waiting'
  | 'countdown'
  | 'fighting'
  | 'round_end'
  | 'finished';

export interface Duel3DObstacle {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Duel3DSkyDrop {
  id: string;
  matchId?: string;
  kind: Duel3DBoostKind;
  x: number;
  y: number;
  dropStartedAt: number;
  landsAt: number;
  expiresAt: number;
  claimedBy?: string | null;
}

export interface Duel3DFighterState {
  username: string;
  charId: string;
  stageName: string;
  level: number;
  auraColor: string;
  petId: string | null;
  baseAtk: number;
  hp: number;
  maxHp: number;
  ki: number;
  shieldCharges: number;
  furyUntil: number;
  hasteUntil: number;
  x: number;
  y: number;
  facingAngle: number;
  isMoving: boolean;
  dashing: boolean;
  petX: number;
  petY: number;
  lastHitAt: number;
  lastAtkAt: number;
  lastBoostText?: string | null;
  lastBoostAt?: number;
}

export interface Duel3DMatchState {
  matchId: string;
  roomCode?: string | null;
  arenaId: Duel3DArenaId;
  status: Duel3DStatus;
  bestOf: 3;
  roundNumber: number;
  roundStartedAt: number;
  roundEndsAt: number;
  phaseEndsAt: number | null;
  suddenDeath: boolean;
  stormRadius: number;
  stormCenterX: number;
  stormCenterY: number;
  playerOrder: [string, string];
  scores: Record<string, number>;
  fighters: Record<string, Duel3DFighterState>;
  skyDrops: Duel3DSkyDrop[];
  obstacles: Duel3DObstacle[];
  winner: string | null;
  roundWinner: string | null;
  reason: string | null;
  lastBanner: string | null;
  zeniRewarded?: Record<string, number>;
  rematchRequestedBy?: string[];
  updatedAt: number;
}

export interface Duel3DPosePayload {
  username: string;
  x: number;
  y: number;
  facingAngle: number;
  isMoving: boolean;
  dashing: boolean;
  petX: number;
  petY: number;
  ts: number;
}

export interface Duel3DProjectileBroadcast {
  id: string;
  matchId: string;
  from: string;
  action: Duel3DActionKind;
  x: number;
  y: number;
  angle: number;
  color: string;
  ts: number;
}

export interface Duel3DDropClaimedEvent {
  matchId: string;
  dropId: string;
  kind: Duel3DBoostKind;
  username: string;
  label: string;
  color: string;
  meteorTarget?: { x: number; y: number } | null;
  ts: number;
}

export interface Duel3DHitEvent {
  matchId: string;
  attacker: string;
  target: string;
  damage: number;
  blocked: boolean;
  suddenDeath: boolean;
  action: Duel3DActionKind | 'storm' | 'meteor';
  x: number;
  y: number;
  ts: number;
}

export interface CommunityGroup {
  id: string;
  name: string;
  desc: string;
  members: string[];
}

export interface AppDB {
  users: Record<string, UserProfile>;
  groups: CommunityGroup[];
  sessionUser: string | null;
  activeWorkouts: Record<string, ActiveWorkout>;
}

export type MainTab =
  | 'entrenar'
  | 'historia'
  | 'pvp'
  | 'personaje'
  | 'ranking'
  | 'tienda'
  | 'bodega';
export type RankingSubTab = 'global' | 'publicas' | 'social';

export type WorkoutSensationKey = 'liviano' | 'solido' | 'pesado';

export interface ExerciseSessionComparison {
  exId: string;
  exName: string;
  prevLabel: string | null;
  currLabel: string;
  deltaLabel: string;
  improved: boolean;
}

export interface WorkoutCompletionFeedback {
  focusTag: string;
  summaryLine: string;
  practicalTip: string;
  motivatingInsight?: string;
  tipsBySensation?: Record<WorkoutSensationKey, string>;
  exerciseComparisons?: ExerciseSessionComparison[];
}

export interface PvpLocalHistoryEntry {
  id: string;
  dateIso: string;
  opponent: string;
  opponentCharId: string;
  opponentLevel: number;
  won: boolean;
  rounds: number;
  damageDealt: number;
  xpEarned: number;
  coinsEarned: number;
  matchKind?: PvpMatchKind;
}

export interface WorkoutSummaryInfo {
  workoutName?: string;
  earnedXp: number;
  earnedCoins?: number;
  baseVolumeXp: number;
  prBonusXp: number;
  prBonusSecondary?: number;
  surpassedExerciseCount: number;
  completedSets: number;
  durationMs?: number;
  prCount: number;
  oneRmRecordCount?: number;
  totalVolume: number;
  prevLevel: number;
  newLevel: number;
  evolved: boolean;
  stageName: string;
  charIcon: string;
  auraColor: string;
  streakCount: number;
  prevStreakCount: number;
  pausedSundayToday: boolean;
  streakChest?: ChestRewardSummary | null;
  bodegaChestGranted?: BodegaChestItem | null;
  bodegaStreakChestGranted?: BodegaChestItem | null;
  salasBoostGranted?: boolean;
  totalSalasBoostCharges?: number;
  furyActivated?: boolean;
  furyExpiresAt?: number;
  furyAtkBonusPct?: number;
  completionFeedback?: WorkoutCompletionFeedback;
}
