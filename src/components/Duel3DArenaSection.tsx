import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { safeWarn } from '../utils/safeLog';
import { createPortal } from 'react-dom';
import {
  Bot,
  Check,
  Clock,
  Copy,
  Film,
  Flame,
  Lock,
  LogOut,
  Maximize2,
  Minimize2,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Users,
  Wind,
  Zap,
} from 'lucide-react';
import {
  ACCESSORY_SLOT_ORDER,
  getAccessorySlotKey,
  getEquippedAccessoriesList,
} from '../data/accessoriesCatalog';
import {
  BATTLE_PASS_TOKEN_ICON,
  BATTLE_PASS_TOKEN_NAME,
} from '../data/battlePassCatalog';
import { getEquippedPet, getMiniPetById } from '../data/petsCatalog';
import { CHARACTER_IMAGES } from '../data/characterImages';
import {
  getChibiVisualProfile,
  getTowerBiomeTheme,
  type ArenaObstacle,
} from '../data/roomVisualCatalog';
import type {
  Duel3DActionKind,
  Duel3DArenaId,
  Duel3DBoostKind,
  Duel3DDropClaimedEvent,
  Duel3DHitEvent,
  Duel3DMatchState,
  Duel3DPosePayload,
  Duel3DProjectileBroadcast,
  Duel3DSkyDrop,
  UserProfile,
} from '../types/animefit';
import {
  getActiveCharacterStage,
  getCharacterById,
  playConsumeItemSound,
  playTechniqueCombatSound,
} from '../utils/animefit';
import { loadEquipmentLoadouts, type LoadoutSlotId } from '../utils/appEnhancements';
import { circleRectResolve } from '../utils/roomTowerCombat';
import {
  ARENA_H,
  ARENA_W,
  PLAYER_RADIUS,
  WALL_PAD,
  WALL_TOP,
} from '../utils/roomTowerTypes';
import { getStarterAttackLoadoutPresets } from '../data/movesets';
import {
  getRoomTowerTechniquesBySlot,
  resolveRoomTowerTechnique,
  type RoomTowerTechniqueDef,
  type TechImpactKind,
  type TechPoseId,
  type TechVisualPattern,
} from '../data/roomTowerTechniques';
import type { ProjectileVisualStyle } from '../data/roomVisualCatalog';
import type {
  DojoThemeId,
  SyncBerryInput,
  SyncEnemyInput,
  SyncFloatInput,
  SyncHazardInput,
  SyncParticleInput,
  SyncPlayerBeamInput,
  SyncProjectileInput,
  SyncTechAuraInput,
  SyncTechImpactInput,
} from '../three/arenaScene3D';

import { MangaSpeedLinesOverlay } from './AnimeVsBanner';
import {
  ChibiArenaStage,
  type ArenaDomRegistry,
  type ArenaFighterSnapshot,
} from './ChibiArenaStage';
import { HudSettingsButton } from './HudSettingsControl';
import { HUD_SCALE_FACTORS, useHudPreferences } from '../utils/hudPreferences';
import { PvpReplayModal } from './PvpReplayModal';
import {
  PvpMatchStatsCard,
  createEmptyDuelSideStats,
  type DuelMatchStatsSnapshot,
  type DuelSideStats,
} from './PvpMatchStatsCard';
import { PvpReplayRecorder, type ReplayFrame } from '../utils/pvpReplayRecorder';
import {
  DOJO_STAGE_UNLOCKS,
  VICTORY_POSE_OPTIONS,
  computePvpUnlockMetrics,
  loadSavedPvpCosmetics,
  resolveVictoryHoldOverride,
  savePvpCosmetics,
  type VictoryPoseChoiceId,
} from '../utils/pvpCosmetics';

const _DUEL_TECH_CACHE = new Map<string, RoomTowerTechniqueDef>();

function resolveDuelCharacterTech(
  charId: string | undefined,
  action: 'shot' | 'special' | 'ultimate'
): RoomTowerTechniqueDef {
  const safeChar = charId || 'goku';
  const key = `${safeChar}:${action}`;
  const cached = _DUEL_TECH_CACHE.get(key);
  if (cached) return cached;
  const slot =
    action === 'ultimate' ? 'ultimate' : action === 'special' ? 'special' : 'physical';
  // Prefer the character's exact canonical anime technique from the catalog first
  const exactPool = getRoomTowerTechniquesBySlot(slot).filter(
    (t) => t.charId === safeChar
  );
  if (exactPool.length > 0) {
    // Pick the most iconic variant when a character has multiple entries in the same slot
    const preferred =
      exactPool.find((t) =>
        safeChar === 'naruto' && slot === 'special'
          ? t.id === 's_oodama_rasengan'
          : safeChar === 'gojo' && slot === 'ultimate'
            ? t.id === 'u_murasaki'
            : false
      ) || exactPool[0];
    _DUEL_TECH_CACHE.set(key, preferred);
    return preferred;
  }
  const presets = getStarterAttackLoadoutPresets(safeChar, 50);
  const candidate =
    presets[0]?.[slot] || {
      id: `${safeChar}_${slot}`,
      slot,
      name: slot,
      effect: '',
      dmgPct: 100,
      accentColor: '#38BDF8',
      charId: safeChar,
    };
  const resolved = resolveRoomTowerTechnique(candidate, slot);
  _DUEL_TECH_CACHE.set(key, resolved);
  return resolved;
}

function getLocalDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadBotDailyStats(username: string): { lastWinDate: string; streak: number } {
  if (typeof window === 'undefined') return { lastWinDate: '', streak: 0 };
  try {
    const raw = window.localStorage.getItem(`animefit_bot_daily_reward_v1_${username}`);
    if (!raw) return { lastWinDate: '', streak: 0 };
    const p = JSON.parse(raw) as { lastWinDate?: string; streak?: number };
    return {
      lastWinDate: typeof p.lastWinDate === 'string' ? p.lastWinDate : '',
      streak: Math.max(0, Number(p.streak || 0)),
    };
  } catch (err) {
    safeWarn('Duel3D.botDaily.read', err);
    return { lastWinDate: '', streak: 0 };
  }
}

function recordBotDailyWin(username: string): { streak: number; isFirstToday: boolean } {
  const today = getLocalDateKey();
  const prev = loadBotDailyStats(username);
  if (prev.lastWinDate === today) {
    return { streak: Math.max(1, prev.streak), isFirstToday: false };
  }
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yKey = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
  const nextStreak = prev.lastWinDate === yKey ? prev.streak + 1 : 1;
  try {
    window.localStorage.setItem(
      `animefit_bot_daily_reward_v1_${username}`,
      JSON.stringify({ lastWinDate: today, streak: nextStreak })
    );
  } catch (err) {
    safeWarn('Duel3D.botDaily.write', err);
  }
  return { streak: nextStreak, isFirstToday: true };
}

const ARENA_OPTIONS: Array<{
  id: Duel3DArenaId;
  sagaId: string;
  label: string;
  subtitle: string;
  accent: string;
  weather: 'clear' | 'breeze' | 'rain' | 'sunset' | 'storm';
}> = [
  {
    id: 'konoha',
    sagaId: 'saga_01_konoha',
    label: 'Konoha',
    subtitle: 'Bosque & Torii',
    accent: '#22C55E',
    weather: 'breeze',
  },
  {
    id: 'wastelands',
    sagaId: 'saga_02_wastelands',
    label: 'Páramos Z',
    subtitle: 'Rocas & Cráter',
    accent: '#FACC15',
    weather: 'sunset',
  },
  {
    id: 'grandline',
    sagaId: 'saga_03_grandline',
    label: 'Grand Line',
    subtitle: 'Bahía & Cobertura',
    accent: '#38BDF8',
    weather: 'rain',
  },
  {
    id: 'wisteria',
    sagaId: 'saga_04_wisteria',
    label: 'Wisteria',
    subtitle: 'Noche & Templo',
    accent: '#C084FC',
    weather: 'clear',
  },
];

const BOOST_VISUAL_META: Record<
  Duel3DBoostKind,
  { icon: string; label: string; color: string; glow: string }
> = {
  heal: {
    icon: '💚',
    label: 'Senzu +HP',
    color: '#34D399',
    glow: '#10B981',
  },
  fury: {
    icon: '🔥',
    label: 'Furia ×1.45',
    color: '#FB7185',
    glow: '#EF4444',
  },
  ki: {
    icon: '⚡',
    label: '+Energía',
    color: '#FACC15',
    glow: '#F59E0B',
  },
  shield: {
    icon: '🛡️',
    label: 'Escudo +2',
    color: '#38BDF8',
    glow: '#0EA5E9',
  },
  haste: {
    icon: '💨',
    label: 'Prisa Shunpo',
    color: '#A78BFA',
    glow: '#8B5CF6',
  },
  meteor: {
    icon: '☄️',
    label: 'Meteorito',
    color: '#F97316',
    glow: '#EA580C',
  },
};

interface ActiveProjectile {
  id: string;
  from: string;
  fromMe: boolean;
  action: Duel3DActionKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  coreColor?: string;
  style?: ProjectileVisualStyle;
  visualPattern?: TechVisualPattern;
  impactKind?: TechImpactKind;
  isGenkidama?: boolean;
  life: number;
}

interface ActiveDuelBeam extends SyncPlayerBeamInput {
  casterSide: 'me' | 'opp';
}

interface PendingCastState {
  action: 'shot' | 'special' | 'ultimate';
  timer: number;
  maxTimer: number;
  angle: number;
}

interface CooldownUiState {
  shot: number;
  shotMax: number;
  special: number;
  specialMax: number;
  ultimate: number;
  ultimateMax: number;
  dash: number;
  dashMax: number;
  casting: '' | 'shot' | 'special' | 'ultimate';
}

const SHOT_BASE_CD = 0.62;
const SPECIAL_BASE_CD = 1.85;
const ULT_BASE_CD = 2.85;
const DASH_BASE_CD = 1.0;
const HASTE_CD_MULT = 0.68;

const SHOT_WINDUP_SEC = 0.09;
const SPECIAL_WINDUP_SEC = 0.22;
const ULT_WINDUP_SEC = 0.34;

function normalizeAngle(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(current: number, target: number, t: number): number {
  const diff = normalizeAngle(target - current);
  return current + diff * Math.min(1, Math.max(0, t));
}

function segmentIntersectsRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rect: { x: number; y: number; w: number; h: number }
): boolean {
  const steps = 14;
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const sx = x1 + (x2 - x1) * t;
    const sy = y1 + (y2 - y1) * t;
    if (sx >= rect.x && sx <= rect.x + rect.w && sy >= rect.y && sy <= rect.y + rect.h) {
      return true;
    }
  }
  return false;
}

interface Duel3DArenaSectionProps {
  currentUser: UserProfile;
  connected: boolean;
  onlineCount: number;
  soundEnabled?: boolean;
  duel3dState: Duel3DMatchState | null;
  duel3dQueued: boolean;
  duel3dQueueSize: number;
  duel3dRoomCode: string | null;
  onSubscribeEvents?: (handlers: {
    onPose?: (p: Duel3DPosePayload) => void;
    onProjectile?: (e: Duel3DProjectileBroadcast) => void;
    onHit?: (e: Duel3DHitEvent) => void;
    onDropSpawned?: (d: Duel3DSkyDrop) => void;
    onDropClaimed?: (e: Duel3DDropClaimedEvent) => void;
  }) => () => void;
  onJoinQueue?: (arenaId: Duel3DArenaId, petId?: string | null) => boolean;
  onCreateRoom?: (arenaId: Duel3DArenaId, petId?: string | null, fairMode?: boolean) => boolean;
  onJoinRoom?: (roomCode: string, petId?: string | null) => boolean;
  onLeave?: () => boolean;
  onSendPose?: (
    matchId: string,
    pose: {
      x: number;
      y: number;
      facingAngle: number;
      isMoving: boolean;
      dashing: boolean;
      petX: number;
      petY: number;
    }
  ) => boolean;
  onSendAction?: (matchId: string, action: Duel3DActionKind, angle: number) => boolean;
  onReportHit?: (matchId: string, action: Duel3DActionKind, projectileId?: string) => boolean;
  onClaimDrop?: (matchId: string, dropId: string) => boolean;
  onForfeit?: (matchId: string) => boolean;
  onRequestRematch?: (matchId: string) => boolean;
  onEquipAccessory?: (
    accessoryId: string | null,
    slotOverride?: keyof NonNullable<UserProfile['equippedAccessories']>
  ) => void;
  onEquipPet?: (petId: string | null) => void;
}

const BOT_RIVAL_NAME = 'Bot Rival';
const BOT_ROUND_DURATION_MS = 55_000;
const BOT_SUDDEN_DEATH_MS = 15_000;
const BOT_COUNTDOWN_MS = 3_000;
const BOT_ROUND_END_MS = 2_400;
const BOT_CHAR_POOL = ['goku', 'naruto', 'luffy', 'ichigo', 'tanjiro', 'deku'];

function buildBotObstacles(arenaId: Duel3DArenaId) {
  if (arenaId === 'wastelands') {
    return [
      { id: 'w1', x: 118, y: 245, w: 66, h: 42 },
      { id: 'w2', x: 246, y: 390, w: 66, h: 42 },
    ];
  }
  if (arenaId === 'grandline') {
    return [
      { id: 'g1', x: 100, y: 320, w: 54, h: 54 },
      { id: 'g2', x: 276, y: 320, w: 54, h: 54 },
      { id: 'g3', x: 186, y: 215, w: 58, h: 32 },
    ];
  }
  if (arenaId === 'wisteria') {
    return [
      { id: 't1', x: 130, y: 270, w: 46, h: 46 },
      { id: 't2', x: 254, y: 380, w: 46, h: 46 },
    ];
  }
  return [
    { id: 'k1', x: 110, y: 295, w: 52, h: 52 },
    { id: 'k2', x: 268, y: 295, w: 52, h: 52 },
  ];
}

export function Duel3DArenaSection({
  currentUser,
  connected,
  onlineCount,
  soundEnabled = true,
  duel3dState: remoteDuel3dState,
  duel3dQueued,
  duel3dQueueSize,
  duel3dRoomCode,
  onSubscribeEvents,
  onJoinQueue,
  onCreateRoom,
  onJoinRoom,
  onLeave,
  onSendPose,
  onSendAction,
  onReportHit,
  onClaimDrop,
  onForfeit,
  onRequestRematch,
  onEquipAccessory,
  onEquipPet,
}: Duel3DArenaSectionProps) {
  const [selectedArena, setSelectedArena] = useState<Duel3DArenaId>('konoha');
  const [savedCosmetics, setSavedCosmetics] = useState(() =>
    loadSavedPvpCosmetics(currentUser.username)
  );
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [fairMode, setFairMode] = useState(false);
  const [botDifficulty, setBotDifficulty] = useState<'normal' | 'hard'>('normal');
  const [botMatch, setBotMatch] = useState<Duel3DMatchState | null>(null);
  const [savedLoadouts, setSavedLoadouts] = useState(() =>
    loadEquipmentLoadouts(currentUser.username)
  );
  const [loadoutToast, setLoadoutToast] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [finisherFlashKey, setFinisherFlashKey] = useState(0);
  const [milestoneFlashKey, setMilestoneFlashKey] = useState(0);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [speedLinesKey, setSpeedLinesKey] = useState(0);
  const [impactFrameKey, setImpactFrameKey] = useState(0);
  const [cutIn, setCutIn] = useState<{
    key: number;
    charId: string;
    techName: string;
    accentColor: string;
    isUlt: boolean;
  } | null>(null);
  const cutInTimerRef = useRef<number | null>(null);
  const impactTimerRef = useRef<number | null>(null);
  const fightSplashTimerRef = useRef<number | null>(null);
  const prevMatchStatusRef = useRef<string | null>(null);
  const comboRef = useRef<{ count: number; expiresAt: number }>({ count: 0, expiresAt: 0 });
  const [comboHud, setComboHud] = useState<{
    count: number;
    pct: number;
    key: number;
  }>({ count: 0, pct: 0, key: 0 });
  const [fightSplashKey, setFightSplashKey] = useState(0);
  const [cinemaFlash, setCinemaFlash] = useState<{ kind: 'ko' | 'clash'; key: number } | null>(null);
  const cinemaFlashTimerRef = useRef<number | null>(null);
  const slowMoRef = useRef<{
    timer: number;
    max: number;
    minScale: number;
    kind: 'ko' | 'clash';
    x: number;
    y: number;
  }>({ timer: 0, max: 1, minScale: 1, kind: 'ko', x: ARENA_W / 2, y: ARENA_H / 2 });
  const replayRecorderRef = useRef<PvpReplayRecorder | null>(null);
  if (!replayRecorderRef.current && typeof document !== 'undefined') {
    replayRecorderRef.current = new PvpReplayRecorder();
  }
  const [replayFrames, setReplayFrames] = useState<ReplayFrame[]>([]);
  const [replayOpen, setReplayOpen] = useState(false);
  const matchStatsRef = useRef<{ me: DuelSideStats; opp: DuelSideStats; clashes: number }>({
    me: createEmptyDuelSideStats(),
    opp: createEmptyDuelSideStats(),
    clashes: 0,
  });
  const oppComboRef = useRef<{ count: number; expiresAt: number }>({ count: 0, expiresAt: 0 });
  const lastStatsMatchIdRef = useRef<string>('');
  const [finishedStats, setFinishedStats] = useState<DuelMatchStatsSnapshot | null>(null);
  useEffect(() => {
    setSavedCosmetics(loadSavedPvpCosmetics(currentUser.username));
  }, [currentUser.username]);
  useEffect(() => {
    return () => {
      if (cutInTimerRef.current) window.clearTimeout(cutInTimerRef.current);
      if (impactTimerRef.current) window.clearTimeout(impactTimerRef.current);
      if (fightSplashTimerRef.current) window.clearTimeout(fightSplashTimerRef.current);
      if (cinemaFlashTimerRef.current) window.clearTimeout(cinemaFlashTimerRef.current);
      replayRecorderRef.current?.dispose();
    };
  }, []);
  const [stormPulse, setStormPulse] = useState(false);
  const [joyEngaged, setJoyEngaged] = useState(false);
  const [pressedAction, setPressedAction] = useState<'' | 'shot' | 'special' | 'ultimate' | 'dash'>('');
  const [isChargingKi, setIsChargingKi] = useState(false);
  const [oppChargingKi, setOppChargingKi] = useState(false);
  const [botDailyStreak, setBotDailyStreak] = useState(() => loadBotDailyStats(currentUser.username).streak);
  const [botDailyWonToday, setBotDailyWonToday] = useState(
    () => loadBotDailyStats(currentUser.username).lastWinDate === getLocalDateKey()
  );
  const [botDailyBonusToast, setBotDailyBonusToast] = useState(false);
  const unlockMetrics = useMemo(
    () => computePvpUnlockMetrics(currentUser, botDailyStreak),
    [currentUser, botDailyStreak]
  );
  const activeDojoTheme = useMemo<DojoThemeId>(() => {
    const opt = DOJO_STAGE_UNLOCKS.find((o) => o.id === savedCosmetics.dojoTheme);
    return opt && opt.isUnlocked(unlockMetrics) ? opt.id : 'sunset';
  }, [savedCosmetics.dojoTheme, unlockMetrics]);
  const activeVictoryPose = useMemo<VictoryPoseChoiceId>(() => {
    const opt = VICTORY_POSE_OPTIONS.find((o) => o.id === savedCosmetics.victoryPose);
    return opt && opt.isUnlocked(unlockMetrics) ? opt.id : 'auto';
  }, [savedCosmetics.victoryPose, unlockMetrics]);
  const activeVictoryHoldOverrideRef = useRef(resolveVictoryHoldOverride(activeVictoryPose));
  activeVictoryHoldOverrideRef.current = resolveVictoryHoldOverride(activeVictoryPose);
  const handleSelectDojoTheme = useCallback(
    (id: DojoThemeId) => {
      const opt = DOJO_STAGE_UNLOCKS.find((o) => o.id === id);
      if (!opt || !opt.isUnlocked(unlockMetrics)) return;
      setSavedCosmetics((prev) => {
        const next = { ...prev, dojoTheme: id };
        savePvpCosmetics(currentUser.username, next);
        return next;
      });
    },
    [currentUser.username, unlockMetrics]
  );
  const handleSelectVictoryPose = useCallback(
    (id: VictoryPoseChoiceId) => {
      const opt = VICTORY_POSE_OPTIONS.find((o) => o.id === id);
      if (!opt || !opt.isUnlocked(unlockMetrics)) return;
      setSavedCosmetics((prev) => {
        const next = { ...prev, victoryPose: id };
        savePvpCosmetics(currentUser.username, next);
        return next;
      });
    },
    [currentUser.username, unlockMetrics]
  );
  const triggerCinemaFlash = useCallback((kind: 'ko' | 'clash', durationMs: number) => {
    setCinemaFlash({ kind, key: Date.now() + Math.floor(Math.random() * 1000) });
    if (cinemaFlashTimerRef.current) window.clearTimeout(cinemaFlashTimerRef.current);
    cinemaFlashTimerRef.current = window.setTimeout(() => setCinemaFlash(null), durationMs);
  }, []);
  const { prefs: hudPrefs } = useHudPreferences();
  const hudScale = HUD_SCALE_FACTORS[hudPrefs.hudScale];
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const fullscreenRootRef = useRef<HTMLElement | null>(null);
  const lastSyncedRoundKeyRef = useRef<string>('');
  const faceOffSkippedMatchRef = useRef<string>('');
  const faceOffShotRef = useRef<'none' | 'player' | 'rival' | 'both' | 'pull'>('none');
  const [faceOffShot, setFaceOffShot] = useState<'none' | 'player' | 'rival' | 'both' | 'pull'>('none');
  const [roundOutcomeFlash, setRoundOutcomeFlash] = useState<'none' | 'win' | 'lose'>('none');
  const [rivalThreat, setRivalThreat] = useState<{
    active: boolean;
    dir: 'top' | 'left' | 'right' | 'bottom';
    color: string;
  }>({ active: false, dir: 'top', color: '#FB7185' });
  const [cds, setCds] = useState<CooldownUiState>({
    shot: 0,
    shotMax: SHOT_BASE_CD,
    special: 0,
    specialMax: SPECIAL_BASE_CD,
    ultimate: 0,
    ultimateMax: ULT_BASE_CD,
    dash: 0,
    dashMax: DASH_BASE_CD,
    casting: '',
  });
  const activeActionPointersRef = useRef<Map<number, 'shot' | 'special' | 'ultimate' | 'dash'>>(
    new Map()
  );

  const equippedPet = useMemo(() => getEquippedPet(currentUser), [currentUser]);
  const myStage = useMemo(() => getActiveCharacterStage(currentUser), [currentUser]);
  const equippedAccessories = useMemo(
    () => getEquippedAccessoriesList(currentUser.equippedAccessories),
    [currentUser.equippedAccessories]
  );

  useEffect(() => {
    setSavedLoadouts(loadEquipmentLoadouts(currentUser.username));
  }, [currentUser.username]);

  // Clear local bot duel if an online PvP 3D match arrives
  useEffect(() => {
    if (remoteDuel3dState && botMatch) {
      setBotMatch(null);
    }
  }, [remoteDuel3dState, botMatch]);

  const duel3dState = remoteDuel3dState || botMatch;
  const isBotMatch = Boolean(botMatch && !remoteDuel3dState);
  const isMatchActive = Boolean(duel3dState);

  // Lock body scroll & track native fullscreen state while PvP 3D duel fills the viewport
  useEffect(() => {
    if (!isMatchActive) return;
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
    document.body.classList.add('af-pvp-fullscreen-active');
    window.dispatchEvent(new CustomEvent('af-pvp-fullscreen-change', { detail: true }));
    const onFsChange = () => {
      const fsDoc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsNativeFullscreen(Boolean(document.fullscreenElement || fsDoc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
      document.body.classList.remove('af-pvp-fullscreen-active');
      window.dispatchEvent(new CustomEvent('af-pvp-fullscreen-change', { detail: false }));
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
      const fsDoc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void> | void;
      };
      if (document.fullscreenElement || fsDoc.webkitFullscreenElement) {
        const exitFn = document.exitFullscreen || fsDoc.webkitExitFullscreen;
        try {
          const maybeP = exitFn?.call(document);
          if (maybeP && typeof (maybeP as Promise<void>).catch === 'function') {
            (maybeP as Promise<void>).catch(() => {});
          }
        } catch {
          // ignore WebView exit errors
        }
      }
    };
  }, [isMatchActive]);

  const handleToggleFullscreen = useCallback(() => {
    const fsDoc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    if (document.fullscreenElement || fsDoc.webkitFullscreenElement) {
      const exitFn = document.exitFullscreen || fsDoc.webkitExitFullscreen;
      try {
        const p = exitFn?.call(document);
        if (p && typeof (p as Promise<void>).catch === 'function') (p as Promise<void>).catch(() => {});
      } catch {
        // ignore
      }
    } else {
      const target = (fullscreenRootRef.current || document.documentElement) as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      const reqFn = target.requestFullscreen || target.webkitRequestFullscreen;
      try {
        const p = reqFn?.call(target);
        if (p && typeof (p as Promise<void>).catch === 'function') (p as Promise<void>).catch(() => {});
      } catch {
        // CSS fixed inset-0 fallback still guarantees full viewport
      }
    }
  }, []);

  const botRuntimeRef = useRef({
    dashUntil: { me: 0, bot: 0 },
    oneHitMode: false,
    nextDropAt: 0,
    dropSeq: 0,
    projSeq: 0,
    botShotCd: 0.9,
    botSpecialCd: 3.0,
    botUltCd: 5.0,
    botDashCd: 2.2,
    botChargePulseCd: 0,
    botStrafeDir: 1,
    botStrafeSwitchAt: 0,
    roundPhaseTimer: null as number | null,
    roundNumber: 1,
  });

  const handleApplyQuickLoadout = useCallback(
    (slotId: LoadoutSlotId) => {
      const preset = savedLoadouts[slotId];
      if (!preset) return;
      if (onEquipAccessory) {
        ACCESSORY_SLOT_ORDER.forEach((slot) => {
          const key = getAccessorySlotKey(slot);
          const desired = preset.equippedAccessories[key] || null;
          if (desired !== (currentUser.equippedAccessories?.[key] || null)) {
            onEquipAccessory(desired, key);
          }
        });
      }
      if (onEquipPet && preset.equippedPetId !== (currentUser.equippedPetId || null)) {
        onEquipPet(preset.equippedPetId || null);
      }
      setLoadoutToast(`✅ ${preset.label} equipado`);
      window.setTimeout(() => setLoadoutToast(null), 2000);
    },
    [savedLoadouts, onEquipAccessory, onEquipPet, currentUser.equippedAccessories, currentUser.equippedPetId]
  );

  // Sync live countdown clock & action cooldown rings at ~16Hz during match
  useEffect(() => {
    if (!duel3dState || duel3dState.status === 'finished') return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
      const s = simRef.current;
      const nowTick = Date.now();
      const rivalCh = nowTick < s.oppChargingKiUntil;
      setOppChargingKi((prev) => (prev === rivalCh ? prev : rivalCh));
      if (comboRef.current.count > 0) {
        const rem = comboRef.current.expiresAt - nowTick;
        if (rem <= 0) {
          comboRef.current.count = 0;
          comboRef.current.expiresAt = 0;
          setComboHud((prev) => (prev.count === 0 ? prev : { count: 0, pct: 0, key: prev.key }));
        } else {
          const pct = Math.max(0, Math.min(100, (rem / 2600) * 100));
          setComboHud((prev) =>
            prev.count === comboRef.current.count && Math.abs(prev.pct - pct) < 4
              ? prev
              : { count: comboRef.current.count, pct, key: prev.key }
          );
        }
      }
      const casting = s.pendingCast ? s.pendingCast.action : '';
      setCds((prev) => {
        const next: CooldownUiState = {
          shot: Number(s.meShotCooldown.toFixed(2)),
          shotMax: s.meShotMaxCd,
          special: Number(s.meSpecialCooldown.toFixed(2)),
          specialMax: s.meSpecialMaxCd,
          ultimate: Number(s.meUltCooldown.toFixed(2)),
          ultimateMax: s.meUltMaxCd,
          dash: Number(s.meDashCooldown.toFixed(2)),
          dashMax: s.meDashMaxCd,
          casting,
        };
        if (
          prev.shot === next.shot &&
          prev.shotMax === next.shotMax &&
          prev.special === next.special &&
          prev.specialMax === next.specialMax &&
          prev.ultimate === next.ultimate &&
          prev.ultimateMax === next.ultimateMax &&
          prev.dash === next.dash &&
          prev.dashMax === next.dashMax &&
          prev.casting === next.casting
        ) {
          return prev;
        }
        return next;
      });
    }, 60);
    return () => window.clearInterval(id);
  }, [duel3dState?.matchId, duel3dState?.status]);

  useEffect(() => {
    if (duel3dState?.lastBanner) {
      setBannerText(duel3dState.lastBanner);
    }
  }, [duel3dState?.lastBanner]);

  // DOM registry for Three.js ArenaScene3DController
  const domRegistryRef = useRef<ArenaDomRegistry>({
    stageRoot: null,
    playerBarWrap: null,
    playerHpFill: null,
    floatLayer: null,
    hurtVignette: null,
    lowHpVignette: null,
    lowHpSplatter: null,
    joystickWrap: null,
    joystickKnob: null,
    enemyBars: new Map(),
    syncThreeFrame: null,
    getDyingCount: null,
  });

  // 60fps imperative simulation refs (zero React re-render per frame!)
  const matchRef = useRef<Duel3DMatchState | null>(null);
  matchRef.current = duel3dState;

  const simRef = useRef({
    meX: ARENA_W / 2,
    meY: 545,
    meVx: 0,
    meVy: 0,
    meFacing: -Math.PI / 2,
    meTargetFacing: -Math.PI / 2,
    meWalkPhase: 0,
    meAtkTimer: 0,
    meHitFlash: 0,
    meStaggerTimer: 0,
    meHitFromAngle: 0,
    meGuardTimer: 0,
    meJustDodgeTimer: 0,
    stepDustTimer: 0,
    prevJoyDx: 0,
    prevJoyDy: 0,
    meDashTimer: 0,
    meDashCooldown: 0,
    meDashMaxCd: DASH_BASE_CD,
    meShotCooldown: 0,
    meShotMaxCd: SHOT_BASE_CD,
    meSpecialCooldown: 0,
    meSpecialMaxCd: SPECIAL_BASE_CD,
    meUltCooldown: 0,
    meUltMaxCd: ULT_BASE_CD,
    meChargingKi: false,
    meChargePulseCd: 0,
    pendingCast: null as PendingCastState | null,
    mePetAngle: 0,
    mePetX: ARENA_W / 2 + 32,
    mePetY: 545,
    mePetCastFlash: 0,
    mePetShotCooldown: 2.2,
    oppX: ARENA_W / 2,
    oppY: 145,
    oppVx: 0,
    oppVy: 0,
    oppTargetX: ARENA_W / 2,
    oppTargetY: 145,
    oppFacing: Math.PI / 2,
    oppTargetFacing: Math.PI / 2,
    oppWalkPhase: 0,
    oppMoving: false,
    oppDashing: false,
    oppDashingUntil: 0,
    oppTelegraphKind: 'none' as 'none' | 'beam_line' | 'aoe_blast',
    oppTelegraphTimer: 0,
    oppTelegraphMax: 0.45,
    oppTelegraphColor: '#FB7185',
    oppTelegraphTargetX: ARENA_W / 2,
    oppTelegraphTargetY: 545,
    oppPetX: ARENA_W / 2 - 32,
    oppPetY: 145,
    oppPetTargetX: ARENA_W / 2 - 32,
    oppPetTargetY: 145,
    oppPetCastFlash: 0,
    oppHitFlash: 0,
    oppStaggerTimer: 0,
    oppHitFromAngle: 0,
    oppGuardTimer: 0,
    oppAtkTimer: 0,
    oppAttackTier: 0 as 0 | 1 | 2 | 3,
    oppLastCastMaxAtk: 0.42,
    oppTechPoseId: undefined as TechPoseId | undefined,
    oppTechAccentColor: '#FB7185',
    meLastCastPose: undefined as TechPoseId | undefined,
    meLastCastColor: '#38BDF8',
    meLastCastTier: 0 as 0 | 1 | 2 | 3,
    meLastCastMaxAtk: 0.42,
    oppChargingKiUntil: 0,
    oppStepDustTimer: 0,
    kiSparkTimer: 0,
    oppThreatUntil: 0,
    oppThreatDir: 'top' as 'top' | 'left' | 'right' | 'bottom',
    oppThreatColor: '#FB7185',
    joyActive: false,
    joyPointerId: null as number | null,
    joyOriginX: 0,
    joyOriginY: 0,
    joyDx: 0,
    joyDy: 0,
    projectiles: [] as ActiveProjectile[],
    beams: [] as ActiveDuelBeam[],
    techAuras: [] as SyncTechAuraInput[],
    particles: [] as SyncParticleInput[],
    floats: [] as SyncFloatInput[],
    impacts: [] as SyncTechImpactInput[],
    meteorStrikes: [] as SyncHazardInput[],
    localDrops: new Map<string, Duel3DSkyDrop>(),
    claimedSent: new Set<string>(),
    lastPoseSentAt: 0,
    animTime: 0,
    shakeTimer: 0,
    hitstopTimer: 0,
    lastStormPulse: false,
  });

  // Stable callback refs so the 60fps loop never tears down on re-renders
  const dispatchCombatEventRef = useRef<{
    onPose: (p: Duel3DPosePayload) => void;
    onProjectile: (e: Duel3DProjectileBroadcast) => void;
    onHit: (e: Duel3DHitEvent) => void;
    onDropSpawned: (d: Duel3DSkyDrop) => void;
    onDropClaimed: (e: Duel3DDropClaimedEvent) => void;
  }>({
    onPose: () => {},
    onProjectile: () => {},
    onHit: () => {},
    onDropSpawned: () => {},
    onDropClaimed: () => {},
  });

  const scheduleBotRoundStart = useCallback((roundNum: number) => {
    const rt = botRuntimeRef.current;
    if (rt.roundPhaseTimer) window.clearTimeout(rt.roundPhaseTimer);
    rt.roundPhaseTimer = window.setTimeout(() => {
      const started = Date.now();
      rt.oneHitMode = false;
      rt.nextDropAt = started + 4_500;
      rt.dashUntil = { me: 0, bot: 0 };
      setBotMatch((prev) =>
        prev && prev.matchId.startsWith('bot_') && prev.status === 'countdown'
          ? {
              ...prev,
              status: 'fighting',
              roundNumber: roundNum,
              roundStartedAt: started,
              roundEndsAt: started + BOT_ROUND_DURATION_MS,
              phaseEndsAt: null,
              suddenDeath: false,
              lastBanner: `¡Ronda ${roundNum}!`,
              updatedAt: started,
            }
          : prev
      );
    }, BOT_COUNTDOWN_MS);
  }, []);

  const startBotMatch = useCallback(() => {
    const rt = botRuntimeRef.current;
    if (rt.roundPhaseTimer) window.clearTimeout(rt.roundPhaseTimer);
    const now = Date.now();
    const myLv = Math.max(1, myStage.effectiveLevel);
    const workouts = Math.max(0, Number(currentUser.workoutsDone || 0));
    const myMaxHp = fairMode ? 480 : Math.round(320 + myLv * 14 + Math.min(180, workouts * 3));
    const myAtk = fairMode ? 44 : Math.round(28 + myLv * 1.4 + Math.min(18, workouts * 0.25));
    const botCharId =
      BOT_CHAR_POOL.find((c) => c !== currentUser.charId) || BOT_CHAR_POOL[0];
    const botCharDef = getCharacterById(botCharId);
    const botStageName =
      botCharDef.stages[Math.min(botDifficulty === 'hard' ? 1 : 0, botCharDef.stages.length - 1)]
        ?.phase || 'Base';
    const botMaxHp = fairMode
      ? 480
      : Math.round(myMaxHp * (botDifficulty === 'hard' ? 1.05 : 0.88));
    const botAtk = fairMode
      ? 44
      : Math.round(myAtk * (botDifficulty === 'hard' ? 1.0 : 0.8));

    rt.roundNumber = 1;
    rt.oneHitMode = false;
    rt.nextDropAt = now + 4_500;
    rt.dropSeq = 0;
    rt.projSeq = 0;
    rt.botShotCd = 1.0;
    rt.botSpecialCd = 3.2;
    rt.botUltCd = 5.5;
    rt.botDashCd = 2.0;
    rt.botChargePulseCd = 0;
    rt.dashUntil = { me: 0, bot: 0 };

    const match: Duel3DMatchState = {
      matchId: `bot_${now.toString(36)}`,
      roomCode: null,
      arenaId: selectedArena,
      status: 'countdown',
      bestOf: 3,
      roundNumber: 1,
      roundStartedAt: now,
      roundEndsAt: now + BOT_ROUND_DURATION_MS,
      phaseEndsAt: now + BOT_COUNTDOWN_MS,
      suddenDeath: false,
      stormRadius: 340,
      stormCenterX: ARENA_W / 2,
      stormCenterY: ARENA_H / 2,
      playerOrder: [currentUser.username, BOT_RIVAL_NAME],
      scores: { [currentUser.username]: 0, [BOT_RIVAL_NAME]: 0 },
      fighters: {
        [currentUser.username]: {
          username: currentUser.username,
          charId: currentUser.charId,
          stageName: myStage.stageName,
          level: myLv,
          auraColor: getCharacterById(currentUser.charId).auraColor || '#38BDF8',
          petId: currentUser.equippedPetId || null,
          baseAtk: myAtk,
          hp: myMaxHp,
          maxHp: myMaxHp,
          ki: 0,
          shieldCharges: 0,
          furyUntil: 0,
          hasteUntil: 0,
          x: ARENA_W / 2,
          y: 545,
          facingAngle: -Math.PI / 2,
          isMoving: false,
          dashing: false,
          petX: ARENA_W / 2 + 32,
          petY: 545,
          lastHitAt: 0,
          lastAtkAt: 0,
        },
        [BOT_RIVAL_NAME]: {
          username: BOT_RIVAL_NAME,
          charId: botCharDef.id,
          stageName: botStageName,
          level: fairMode ? myLv : Math.max(1, myLv + (botDifficulty === 'hard' ? 1 : -1)),
          auraColor: botCharDef.auraColor || '#FB7185',
          petId: null,
          baseAtk: botAtk,
          hp: botMaxHp,
          maxHp: botMaxHp,
          ki: 0,
          shieldCharges: 0,
          furyUntil: 0,
          hasteUntil: 0,
          x: ARENA_W / 2,
          y: 145,
          facingAngle: Math.PI / 2,
          isMoving: false,
          dashing: false,
          petX: ARENA_W / 2 - 32,
          petY: 145,
          lastHitAt: 0,
          lastAtkAt: 0,
        },
      },
      skyDrops: [],
      obstacles: buildBotObstacles(selectedArena),
      winner: null,
      roundWinner: null,
      reason: null,
      lastBanner: fairMode
        ? '⚖️ Práctica Modo Justo vs Bot IA'
        : `🤖 Práctica (${botDifficulty === 'hard' ? 'Difícil' : 'Normal'}) vs Bot IA`,
      rematchRequestedBy: [],
      updatedAt: now,
    };
    setBotMatch(match);
    scheduleBotRoundStart(1);
  }, [
    botDifficulty,
    currentUser.charId,
    currentUser.equippedPetId,
    currentUser.username,
    currentUser.workoutsDone,
    fairMode,
    myStage.effectiveLevel,
    myStage.stageName,
    scheduleBotRoundStart,
    selectedArena,
  ]);

  const botFinishRound = useCallback(
    (winnerName: string, reason: string) => {
      const rt = botRuntimeRef.current;
      if (rt.roundPhaseTimer) window.clearTimeout(rt.roundPhaseTimer);
      const now = Date.now();
      setBotMatch((prev) => {
        if (!prev || prev.status !== 'fighting') return prev;
        const nextScores = {
          ...prev.scores,
          [winnerName]: (prev.scores[winnerName] || 0) + 1,
        };
        const matchWon = nextScores[winnerName] >= 2;
        if (matchWon) {
          if (winnerName === currentUser.username) {
            const res = recordBotDailyWin(currentUser.username);
            setBotDailyStreak(res.streak);
            setBotDailyWonToday(true);
            if (res.isFirstToday) setBotDailyBonusToast(true);
          }
          return {
            ...prev,
            status: 'finished',
            scores: nextScores,
            roundWinner: winnerName,
            winner: winnerName,
            reason,
            lastBanner:
              winnerName === currentUser.username
                ? '🏆 ¡Ganaste la práctica!'
                : '🤖 El Bot IA ganó esta vez.',
            updatedAt: now,
          };
        }
        rt.roundPhaseTimer = window.setTimeout(() => {
          const nextR = prev.roundNumber + 1;
          rt.roundNumber = nextR;
          rt.oneHitMode = false;
          setBotMatch((cur) => {
            if (!cur || cur.status !== 'round_end') return cur;
            const meF = cur.fighters[currentUser.username];
            const botF = cur.fighters[BOT_RIVAL_NAME];
            return {
              ...cur,
              status: 'countdown',
              roundNumber: nextR,
              phaseEndsAt: Date.now() + BOT_COUNTDOWN_MS,
              roundEndsAt: Date.now() + BOT_COUNTDOWN_MS + BOT_ROUND_DURATION_MS,
              suddenDeath: false,
              skyDrops: [],
              roundWinner: null,
              lastBanner: `Ronda ${nextR}`,
              fighters: {
                [currentUser.username]: {
                  ...meF,
                  hp: meF.maxHp,
                  ki: 0,
                  shieldCharges: 0,
                  furyUntil: 0,
                  hasteUntil: 0,
                  x: ARENA_W / 2,
                  y: 545,
                  facingAngle: -Math.PI / 2,
                },
                [BOT_RIVAL_NAME]: {
                  ...botF,
                  hp: botF.maxHp,
                  ki: 0,
                  shieldCharges: 0,
                  furyUntil: 0,
                  hasteUntil: 0,
                  x: ARENA_W / 2,
                  y: 145,
                  facingAngle: Math.PI / 2,
                },
              },
              updatedAt: Date.now(),
            };
          });
          scheduleBotRoundStart(nextR);
        }, BOT_ROUND_END_MS);
        return {
          ...prev,
          status: 'round_end',
          scores: nextScores,
          roundWinner: winnerName,
          reason,
          phaseEndsAt: now + BOT_ROUND_END_MS,
          lastBanner:
            winnerName === currentUser.username
              ? '🏆 ¡Ronda tuya!'
              : '💢 Ronda del Bot IA',
          updatedAt: now,
        };
      });
    },
    [currentUser.username, scheduleBotRoundStart]
  );

  const botApplyHit = useCallback(
    (targetName: string, action: Duel3DActionKind | 'meteor') => {
      const m = matchRef.current;
      if (!m || !m.matchId.startsWith('bot_') || m.status !== 'fighting') return;
      const now = Date.now();
      const rt = botRuntimeRef.current;
      const attackerName = targetName === currentUser.username ? BOT_RIVAL_NAME : currentUser.username;
      const target = m.fighters[targetName];
      const attacker = m.fighters[attackerName];
      if (!target || !attacker) return;

      const dashExpire = targetName === currentUser.username ? rt.dashUntil.me : rt.dashUntil.bot;
      if (now < dashExpire) {
        setBotMatch((prev) =>
          prev && prev.status === 'fighting'
            ? {
                ...prev,
                fighters: {
                  ...prev.fighters,
                  [targetName]: {
                    ...prev.fighters[targetName],
                    ki: Math.min(100, prev.fighters[targetName].ki + 15),
                  },
                },
                updatedAt: now,
              }
            : prev
        );
        dispatchCombatEventRef.current.onHit({
          matchId: m.matchId,
          attacker: attackerName,
          target: targetName,
          action,
          damage: 0,
          blocked: true,
          x: targetName === currentUser.username ? simRef.current.meX : simRef.current.oppX,
          y: targetName === currentUser.username ? simRef.current.meY : simRef.current.oppY,
          suddenDeath: m.suddenDeath,
          ts: now,
        });
        return;
      }

      const mult =
        action === 'ultimate' || action === 'meteor'
          ? 2.45
          : action === 'special'
            ? 1.55
            : action === 'pet'
              ? 0.55
              : 1.0;
      const furyMult = attacker.furyUntil > now ? 1.45 : 1;
      const sdMult = m.suddenDeath ? 1.75 : 1;
      let rawDmg = Math.max(8, Math.round(attacker.baseAtk * mult * furyMult * sdMult));
      let blocked = false;
      let nextShield = target.shieldCharges;
      if (nextShield > 0) {
        blocked = true;
        nextShield -= 1;
        rawDmg = Math.max(4, Math.round(rawDmg * 0.35));
      }
      if (!blocked && rt.oneHitMode) {
        rawDmg = Math.max(rawDmg, target.hp);
      }

      const nextHp = Math.max(0, target.hp - rawDmg);

      dispatchCombatEventRef.current.onHit({
        matchId: m.matchId,
        attacker: attackerName,
        target: targetName,
        action,
        damage: rawDmg,
        blocked,
        x: targetName === currentUser.username ? simRef.current.meX : simRef.current.oppX,
        y: targetName === currentUser.username ? simRef.current.meY : simRef.current.oppY,
        suddenDeath: m.suddenDeath,
        ts: now,
      });

      setBotMatch((prev) => {
        if (!prev || prev.status !== 'fighting') return prev;
        return {
          ...prev,
          fighters: {
            ...prev.fighters,
            [targetName]: {
              ...prev.fighters[targetName],
              hp: nextHp,
              shieldCharges: nextShield,
            },
          },
          updatedAt: now,
        };
      });

      if (nextHp <= 0) {
        botFinishRound(
          attackerName,
          rt.oneHitMode ? '¡Golpe Decisivo (1 golpe)!' : action === 'ultimate' ? '¡K.O. Definitivo!' : 'K.O. en arena'
        );
      }
    },
    [botFinishRound, currentUser.username]
  );

  const botSendAction = useCallback(
    (matchId: string, action: Duel3DActionKind, angle: number, fromBot = false): boolean => {
      const m = matchRef.current;
      if (!m || m.matchId !== matchId || m.status !== 'fighting') return false;
      const actorName = fromBot ? BOT_RIVAL_NAME : currentUser.username;
      const actor = m.fighters[actorName];
      if (!actor) return false;
      const now = Date.now();
      const rt = botRuntimeRef.current;
      const sim = simRef.current;
      const ax = fromBot ? sim.oppX : sim.meX;
      const ay = fromBot ? sim.oppY : sim.meY;

      if (action === 'dash') {
        if (fromBot) rt.dashUntil.bot = now + 260;
        else rt.dashUntil.me = now + 260;
        dispatchCombatEventRef.current.onProjectile({
          id: `bp_${++rt.projSeq}`,
          matchId,
          from: actorName,
          action: 'dash',
          x: ax,
          y: ay,
          angle,
          color: actor.auraColor || '#A78BFA',
          ts: now,
        });
        return true;
      }

      if (action === 'charge_ki') {
        const kiGain = m.suddenDeath ? 9 : 7;
        setBotMatch((prev) =>
          prev
            ? {
                ...prev,
                fighters: {
                  ...prev.fighters,
                  [actorName]: {
                    ...prev.fighters[actorName],
                    ki: Math.min(100, Math.round(prev.fighters[actorName].ki + kiGain)),
                  },
                },
              }
            : prev
        );
        dispatchCombatEventRef.current.onProjectile({
          id: `bki_${++rt.projSeq}`,
          matchId,
          from: actorName,
          action: 'charge_ki',
          x: ax,
          y: ay,
          angle: 0,
          color: '#38BDF8',
          ts: now,
        });
        return true;
      }

      if (action === 'special' && actor.ki < 35) return false;
      if (action === 'ultimate' && actor.ki < 100) return false;
      if (action === 'shot') {
        setBotMatch((prev) =>
          prev
            ? {
                ...prev,
                fighters: {
                  ...prev.fighters,
                  [actorName]: {
                    ...prev.fighters[actorName],
                    ki: Math.min(100, prev.fighters[actorName].ki + 6),
                  },
                },
              }
            : prev
        );
      } else if (action === 'special' || action === 'ultimate') {
        const kiCost = action === 'ultimate' ? 100 : 35;
        setBotMatch((prev) =>
          prev
            ? {
                ...prev,
                fighters: {
                  ...prev.fighters,
                  [actorName]: {
                    ...prev.fighters[actorName],
                    ki: action === 'ultimate' ? 0 : Math.max(0, prev.fighters[actorName].ki - kiCost),
                  },
                },
              }
            : prev
        );
      }
      dispatchCombatEventRef.current.onProjectile({
        id: `bp_${++rt.projSeq}`,
        matchId,
        from: actorName,
        action,
        x: ax,
        y: ay,
        angle,
        color:
          action === 'ultimate'
            ? '#FACC15'
            : action === 'special'
              ? actor.auraColor || '#FB7185'
              : '#7DD3FC',
        ts: now,
      });
      return true;
    },
    [currentUser.username]
  );

  const botClaimDrop = useCallback(
    (matchId: string, dropId: string, byBot = false): boolean => {
      const m = matchRef.current;
      if (!m || m.matchId !== matchId || m.status !== 'fighting') return false;
      const drop = m.skyDrops.find((d) => d.id === dropId && !d.claimedBy);
      if (!drop) return false;
      const who = byBot ? BOT_RIVAL_NAME : currentUser.username;
      const other = byBot ? currentUser.username : BOT_RIVAL_NAME;
      const now = Date.now();
      const meta = BOOST_VISUAL_META[drop.kind];
      let label = meta.label;
      let meteorHit = false;

      setBotMatch((prev) => {
        if (!prev) return prev;
        const f = { ...prev.fighters[who] };
        const opp = { ...prev.fighters[other] };
        if (drop.kind === 'heal') {
          if (prev.suddenDeath) {
            f.ki = Math.min(100, f.ki + 35);
            label = '⚡ +35% Ki';
          } else {
            f.hp = Math.min(f.maxHp, f.hp + Math.round(f.maxHp * 0.25));
          }
        } else if (drop.kind === 'ki') {
          f.ki = Math.min(100, f.ki + 45);
        } else if (drop.kind === 'shield') {
          f.shieldCharges = Math.min(4, f.shieldCharges + 2);
        } else if (drop.kind === 'fury') {
          f.furyUntil = now + 10_000;
        } else if (drop.kind === 'haste') {
          f.hasteUntil = now + 10_000;
        } else if (drop.kind === 'meteor') {
          meteorHit = true;
        }
        return {
          ...prev,
          skyDrops: prev.skyDrops.map((d) =>
            d.id === dropId ? { ...d, claimedBy: who } : d
          ),
          fighters: {
            ...prev.fighters,
            [who]: f,
            [other]: opp,
          },
          updatedAt: now,
        };
      });

      const oppPos = byBot
        ? { x: simRef.current.meX, y: simRef.current.meY }
        : { x: simRef.current.oppX, y: simRef.current.oppY };
      dispatchCombatEventRef.current.onDropClaimed({
        matchId,
        dropId,
        username: who,
        kind: drop.kind,
        label,
        color: meta.color,
        meteorTarget: meteorHit ? oppPos : undefined,
        ts: now,
      });
      if (meteorHit) {
        botApplyHit(other, 'meteor');
      }
      return true;
    },
    [botApplyHit, currentUser.username]
  );

  const effectiveOnSendAction = useCallback(
    (matchId: string, action: Duel3DActionKind, angle: number) => {
      if (matchId.startsWith('bot_')) return botSendAction(matchId, action, angle, false);
      return onSendAction?.(matchId, action, angle) ?? false;
    },
    [botSendAction, onSendAction]
  );

  const effectiveOnReportHit = useCallback(
    (matchId: string, action: Duel3DActionKind, projectileId?: string) => {
      if (matchId.startsWith('bot_')) {
        botApplyHit(BOT_RIVAL_NAME, action);
        return true;
      }
      return onReportHit?.(matchId, action, projectileId) ?? false;
    },
    [botApplyHit, onReportHit]
  );

  const effectiveOnClaimDrop = useCallback(
    (matchId: string, dropId: string) => {
      if (matchId.startsWith('bot_')) return botClaimDrop(matchId, dropId, false);
      return onClaimDrop?.(matchId, dropId) ?? false;
    },
    [botClaimDrop, onClaimDrop]
  );

  const effectiveOnForfeit = useCallback(
    (matchId: string) => {
      if (matchId.startsWith('bot_')) {
        if (botRuntimeRef.current.roundPhaseTimer) {
          window.clearTimeout(botRuntimeRef.current.roundPhaseTimer);
        }
        setBotMatch(null);
        return true;
      }
      return onForfeit?.(matchId) ?? false;
    },
    [onForfeit]
  );

  const effectiveOnLeave = useCallback(() => {
    if (isBotMatch) {
      if (botRuntimeRef.current.roundPhaseTimer) {
        window.clearTimeout(botRuntimeRef.current.roundPhaseTimer);
      }
      setBotMatch(null);
      return true;
    }
    return onLeave?.() ?? false;
  }, [isBotMatch, onLeave]);

  const effectiveOnRequestRematch = useCallback(
    (matchId: string) => {
      if (matchId.startsWith('bot_')) {
        startBotMatch();
        return true;
      }
      return onRequestRematch?.(matchId) ?? false;
    },
    [onRequestRematch, startBotMatch]
  );

  // Bot IA real-time loop (movement, dodges, sky drops, Golpe Decisivo timer, attacks)
  useEffect(() => {
    if (!isBotMatch) return;
    const stepMs = 80;
    const dt = stepMs / 1000;
    const id = window.setInterval(() => {
      const m = matchRef.current;
      if (!m || !m.matchId.startsWith('bot_') || m.status !== 'fighting') return;
      const now = Date.now();
      const rt = botRuntimeRef.current;
      const sim = simRef.current;
      const botF = m.fighters[BOT_RIVAL_NAME];
      const meF = m.fighters[currentUser.username];
      if (!botF || !meF) return;

      // Golpe Decisivo timer check (last 15s -> no heal + x1.75; 0s -> 1-hit KO)
      const remMs = m.roundEndsAt - now;
      if (!m.suddenDeath && remMs <= BOT_SUDDEN_DEATH_MS) {
        setBotMatch((prev) =>
          prev && !prev.suddenDeath
            ? {
                ...prev,
                suddenDeath: true,
                lastBanner: '⚔️ ¡Golpe Decisivo! Sin curación · Daño ×1.75',
                updatedAt: now,
              }
            : prev
        );
      }
      if (remMs <= 0 && !rt.oneHitMode) {
        rt.oneHitMode = true;
        setBotMatch((prev) =>
          prev
            ? {
                ...prev,
                lastBanner: '☠️ ¡1 GOLPE DECISIVO!',
                updatedAt: now,
              }
            : prev
        );
      }

      // Spawn sky drops
      if (now >= rt.nextDropAt) {
        rt.nextDropAt = now + 7_500;
        const pool: Duel3DBoostKind[] = m.suddenDeath
          ? ['fury', 'ki', 'shield', 'haste', 'meteor']
          : ['heal', 'fury', 'ki', 'shield', 'haste', 'meteor'];
        const kind = pool[Math.floor(Math.random() * pool.length)];
        const ang = Math.random() * Math.PI * 2;
        const dist = 30 + Math.random() * 125;
        const drop: Duel3DSkyDrop = {
          id: `bd_${++rt.dropSeq}`,
          matchId: m.matchId,
          kind,
          x: Math.max(WALL_PAD + 30, Math.min(ARENA_W - WALL_PAD - 30, ARENA_W / 2 + Math.cos(ang) * dist)),
          y: Math.max(WALL_TOP + 30, Math.min(ARENA_H - WALL_PAD - 30, ARENA_H / 2 + Math.sin(ang) * dist)),
          dropStartedAt: now,
          landsAt: now + 900,
          expiresAt: now + 10_000,
          claimedBy: null,
        };
        setBotMatch((prev) =>
          prev ? { ...prev, skyDrops: [...prev.skyDrops.slice(-3), drop], updatedAt: now } : prev
        );
        dispatchCombatEventRef.current.onDropSpawned(drop);
      }

      // Bot grabs nearby landed drop
      for (const drop of m.skyDrops) {
        if (!drop.claimedBy && now >= drop.landsAt) {
          if (Math.hypot(sim.oppX - drop.x, sim.oppY - drop.y) < 30) {
            botClaimDrop(m.matchId, drop.id, true);
          }
        }
      }

      // Incoming projectile hit check against local player (in bot duel)
      for (let i = sim.projectiles.length - 1; i >= 0; i--) {
        const p = sim.projectiles[i];
        if (p.fromMe) continue;
        if (Math.hypot(p.x - sim.meX, p.y - sim.meY) < PLAYER_RADIUS + p.radius) {
          sim.projectiles.splice(i, 1);
          botApplyHit(currentUser.username, p.action);
        }
      }

      // Bot steering (keep tactical distance, grab nearby drop, strafe smoothly)
      if (now >= rt.botStrafeSwitchAt) {
        rt.botStrafeSwitchAt = now + 1_200 + Math.random() * 1_400;
        rt.botStrafeDir = Math.random() < 0.5 ? -1 : 1;
      }
      const dx = sim.meX - sim.oppX;
      const dy = sim.meY - sim.oppY;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const angToMe = Math.atan2(dy, dx);
      if (now < sim.oppChargingKiUntil && !sim.oppDashing) {
        sim.oppTargetFacing = angToMe;
        sim.oppMoving = false;
      } else {
        let mvX = Math.cos(angToMe + (Math.PI / 2) * rt.botStrafeDir) * 0.82;
        let mvY = Math.sin(angToMe + (Math.PI / 2) * rt.botStrafeDir) * 0.82;
        if (dist > 255) {
          mvX += (dx / dist) * 0.72;
          mvY += (dy / dist) * 0.72;
        } else if (dist < 135) {
          mvX -= (dx / dist) * 0.72;
          mvY -= (dy / dist) * 0.72;
        }
        const mvLen = Math.hypot(mvX, mvY) || 1;
        const speed = botDifficulty === 'hard' ? 148 : 112;
        let nx = sim.oppTargetX + (mvX / mvLen) * speed * dt;
        let ny = sim.oppTargetY + (mvY / mvLen) * speed * dt;
        nx = Math.max(WALL_PAD + PLAYER_RADIUS + 4, Math.min(ARENA_W - WALL_PAD - PLAYER_RADIUS - 4, nx));
        ny = Math.max(WALL_TOP + PLAYER_RADIUS + 4, Math.min(ARENA_H - WALL_PAD - PLAYER_RADIUS - 4, ny));
        for (const obs of m.obstacles) {
          const res = circleRectResolve(nx, ny, PLAYER_RADIUS, {
            id: obs.id,
            kind: 'low_pillar',
            x: obs.x,
            y: obs.y,
            w: obs.w,
            h: obs.h,
          });
          nx = res.x;
          ny = res.y;
        }
        sim.oppTargetX = nx;
        sim.oppTargetY = ny;
        sim.oppTargetFacing = angToMe;
        sim.oppMoving = true;
      }

      // Bot cooldowns & attack/dodge/charge decisions
      const hasteMult = botF.hasteUntil > now ? HASTE_CD_MULT : 1;
      rt.botShotCd = Math.max(0, rt.botShotCd - dt);
      rt.botSpecialCd = Math.max(0, rt.botSpecialCd - dt);
      rt.botUltCd = Math.max(0, rt.botUltCd - dt);
      rt.botDashCd = Math.max(0, rt.botDashCd - dt);
      rt.botChargePulseCd = Math.max(0, rt.botChargePulseCd - dt);

      const closeThreat = sim.projectiles.some(
        (p) => p.fromMe && Math.hypot(p.x - sim.oppX, p.y - sim.oppY) < 72
      );
      if (closeThreat && rt.botDashCd <= 0 && Math.random() < (botDifficulty === 'hard' ? 0.45 : 0.18)) {
        rt.botDashCd = (botDifficulty === 'hard' ? 2.4 : 4.2) * hasteMult;
        const dodgeAng = angToMe + (Math.PI / 2) * rt.botStrafeDir;
        sim.oppTargetX = Math.max(WALL_PAD + 20, Math.min(ARENA_W - WALL_PAD - 20, sim.oppTargetX + Math.cos(dodgeAng) * 58));
        sim.oppTargetY = Math.max(WALL_TOP + 20, Math.min(ARENA_H - WALL_PAD - 20, sim.oppTargetY + Math.sin(dodgeAng) * 58));
        sim.oppDashing = true;
        window.setTimeout(() => {
          simRef.current.oppDashing = false;
        }, 260);
        botSendAction(m.matchId, 'dash', dodgeAng, true);
      } else if (botF.ki >= 100 && rt.botUltCd <= 0) {
        rt.botUltCd = 6.5 * hasteMult;
        botSendAction(m.matchId, 'ultimate', angToMe, true);
      } else if (botF.ki >= 35 && rt.botSpecialCd <= 0) {
        rt.botSpecialCd = (botDifficulty === 'hard' ? 3.2 : 4.8) * hasteMult;
        botSendAction(m.matchId, 'special', angToMe, true);
      } else if (
        botF.ki < 100 &&
        !closeThreat &&
        dist > 140 &&
        rt.botChargePulseCd <= 0 &&
        Math.random() < (botDifficulty === 'hard' ? 0.55 : 0.35)
      ) {
        rt.botChargePulseCd = 0.24;
        botSendAction(m.matchId, 'charge_ki', 0, true);
      } else if (rt.botShotCd <= 0) {
        rt.botShotCd = (botDifficulty === 'hard' ? 1.0 : 1.55) * hasteMult;
        botSendAction(m.matchId, 'shot', angToMe, true);
      }
    }, stepMs);
    return () => window.clearInterval(id);
  }, [isBotMatch, botDifficulty, botApplyHit, botClaimDrop, botSendAction, currentUser.username]);

  const callbacksRef = useRef({
    onSendPose,
    onSendAction: effectiveOnSendAction,
    onReportHit: effectiveOnReportHit,
    onClaimDrop: effectiveOnClaimDrop,
    equippedPet,
  });
  callbacksRef.current = {
    onSendPose,
    onSendAction: effectiveOnSendAction,
    onReportHit: effectiveOnReportHit,
    onClaimDrop: effectiveOnClaimDrop,
    equippedPet,
  };

  // Keep synced obstacles & drops when server broadcasts new match state
  const arenaObstacles: ArenaObstacle[] = useMemo(() => {
    const raw = duel3dState?.obstacles || [];
    return raw.map((o) => ({
      id: o.id,
      kind: 'low_pillar',
      x: o.x,
      y: o.y,
      w: o.w,
      h: o.h,
    }));
  }, [duel3dState?.obstacles]);

  const activeArenaOpt = useMemo(
    () =>
      ARENA_OPTIONS.find((a) => a.id === (duel3dState?.arenaId || selectedArena)) ||
      ARENA_OPTIONS[0],
    [duel3dState?.arenaId, selectedArena]
  );

  const arenaTheme = useMemo(
    () => getTowerBiomeTheme(10, activeArenaOpt.sagaId),
    [activeArenaOpt.sagaId]
  );

  // Sync fighter positions at round start/countdown
  useEffect(() => {
    if (!duel3dState) return;
    const myF = duel3dState.fighters[currentUser.username];
    const oppName = duel3dState.playerOrder.find((n) => n !== currentUser.username);
    const oppF = oppName ? duel3dState.fighters[oppName] : undefined;
    const sim = simRef.current;

    if (
      lastStatsMatchIdRef.current !== duel3dState.matchId &&
      duel3dState.status !== 'finished'
    ) {
      lastStatsMatchIdRef.current = duel3dState.matchId;
      matchStatsRef.current = {
        me: createEmptyDuelSideStats(),
        opp: createEmptyDuelSideStats(),
        clashes: 0,
      };
      oppComboRef.current = { count: 0, expiresAt: 0 };
      slowMoRef.current.timer = 0;
      setFinishedStats(null);
      setReplayFrames([]);
      setReplayOpen(false);
      replayRecorderRef.current?.reset();
    }

    const roundKey = `${duel3dState.matchId}_r${duel3dState.roundNumber}`;
    if (lastSyncedRoundKeyRef.current !== roundKey) {
      lastSyncedRoundKeyRef.current = roundKey;
      if (myF && Number.isFinite(myF.x) && Number.isFinite(myF.y)) {
        sim.meX = myF.x;
        sim.meY = myF.y;
        sim.meFacing = Number.isFinite(myF.facingAngle) ? myF.facingAngle : -Math.PI / 2;
        sim.meTargetFacing = sim.meFacing;
      }
      if (oppF && Number.isFinite(oppF.x) && Number.isFinite(oppF.y)) {
        sim.oppX = oppF.x;
        sim.oppY = oppF.y;
        sim.oppTargetX = oppF.x;
        sim.oppTargetY = oppF.y;
        sim.oppFacing = Number.isFinite(oppF.facingAngle) ? oppF.facingAngle : Math.PI / 2;
        sim.oppTargetFacing = sim.oppFacing;
        if (Number.isFinite(oppF.petX)) sim.oppPetX = sim.oppPetTargetX = oppF.petX;
        if (Number.isFinite(oppF.petY)) sim.oppPetY = sim.oppPetTargetY = oppF.petY;
      }
    }

    if (duel3dState.status === 'countdown') {
      if (myF) {
        sim.meX = Number.isFinite(myF.x) ? myF.x : ARENA_W / 2;
        sim.meY = Number.isFinite(myF.y) ? myF.y : 545;
        sim.meVx = 0;
        sim.meVy = 0;
        sim.meFacing = Number.isFinite(myF.facingAngle) ? myF.facingAngle : -Math.PI / 2;
        sim.meTargetFacing = sim.meFacing;
      }
      if (oppF) {
        sim.oppX = Number.isFinite(oppF.x) ? oppF.x : ARENA_W / 2;
        sim.oppY = Number.isFinite(oppF.y) ? oppF.y : 145;
        sim.oppTargetX = sim.oppX;
        sim.oppTargetY = sim.oppY;
        sim.oppFacing = Number.isFinite(oppF.facingAngle) ? oppF.facingAngle : Math.PI / 2;
        sim.oppTargetFacing = sim.oppFacing;
      }
      sim.pendingCast = null;
      sim.meChargingKi = false;
      sim.meChargePulseCd = 0;
      sim.meStaggerTimer = 0;
      sim.oppStaggerTimer = 0;
      sim.meGuardTimer = 0;
      sim.oppGuardTimer = 0;
      sim.oppVx = 0;
      sim.oppVy = 0;
      sim.oppDashing = false;
      sim.oppDashingUntil = 0;
      sim.oppAttackTier = 0;
      sim.oppTechPoseId = undefined;
      sim.meLastCastPose = undefined;
      sim.meLastCastTier = 0;
      sim.oppThreatUntil = 0;
      setRivalThreat((prev) => (prev.active ? { ...prev, active: false } : prev));
      setIsChargingKi(false);
      sim.oppTelegraphKind = 'none';
      sim.oppTelegraphTimer = 0;
      sim.hitstopTimer = 0;
      sim.projectiles = [];
      sim.beams = [];
      sim.techAuras = [];
      sim.meteorStrikes = [];
      sim.localDrops.clear();
      sim.claimedSent.clear();
      sim.impacts = [];
      comboRef.current = { count: 0, expiresAt: 0 };
      setComboHud((prev) => (prev.count === 0 ? prev : { count: 0, pct: 0, key: prev.key }));
      setRoundOutcomeFlash('none');
    } else if (duel3dState.status === 'round_end' || duel3dState.status === 'finished') {
      sim.pendingCast = null;
      sim.meChargingKi = false;
      sim.meChargePulseCd = 0;
      sim.oppDashing = false;
      sim.oppDashingUntil = 0;
      sim.oppThreatUntil = 0;
      setRivalThreat((prev) => (prev.active ? { ...prev, active: false } : prev));
      setIsChargingKi(false);
      sim.oppTelegraphKind = 'none';
      sim.oppTelegraphTimer = 0;
      sim.meVx = 0;
      sim.meVy = 0;
      sim.oppVx = 0;
      sim.oppVy = 0;
      comboRef.current = { count: 0, expiresAt: 0 };
      setComboHud((prev) => (prev.count === 0 ? prev : { count: 0, pct: 0, key: prev.key }));
      if (duel3dState.status === 'round_end') {
        const wonRound = duel3dState.roundWinner === currentUser.username;
        setRoundOutcomeFlash(wonRound ? 'win' : 'lose');
        sim.hitstopTimer = 0.075;
        sim.shakeTimer = Math.max(sim.shakeTimer, 0.36);
        slowMoRef.current = {
          timer: 1.15,
          max: 1.15,
          minScale: 0.22,
          kind: 'ko',
          x: wonRound ? sim.oppX : sim.meX,
          y: wonRound ? sim.oppY : sim.meY,
        };
        triggerCinemaFlash('ko', 480);
        setSpeedLinesKey((k) => k + 1);
        setImpactFrameKey((k) => k + 1);
        if (impactTimerRef.current) window.clearTimeout(impactTimerRef.current);
        impactTimerRef.current = window.setTimeout(() => setImpactFrameKey(0), 160);
      } else if (duel3dState.status === 'finished') {
        replayRecorderRef.current?.freeze();
        const captured = replayRecorderRef.current?.getFrames() || [];
        setReplayFrames(captured);
        const raw = matchStatsRef.current;
        setFinishedStats({
          myName: currentUser.username,
          oppName: oppName || 'Rival',
          me: {
            dmg: { ...raw.me.dmg },
            hits: { ...raw.me.hits },
            dodges: raw.me.dodges,
            kiChargeMs: raw.me.kiChargeMs,
            bestCombo: raw.me.bestCombo,
          },
          opp: {
            dmg: { ...raw.opp.dmg },
            hits: { ...raw.opp.hits },
            dodges: raw.opp.dodges,
            kiChargeMs: raw.opp.kiChargeMs,
            bestCombo: raw.opp.bestCombo,
          },
          clashes: raw.clashes,
        });
      }
    } else {
      if (prevMatchStatusRef.current === 'countdown') {
        setFightSplashKey((k) => k + 1);
        setSpeedLinesKey((k) => k + 1);
        if (fightSplashTimerRef.current) window.clearTimeout(fightSplashTimerRef.current);
        fightSplashTimerRef.current = window.setTimeout(() => setFightSplashKey(0), 760);
      }
      setRoundOutcomeFlash('none');
      // Refresh local drop map from authoritative server list
      const keepIds = new Set<string>();
      for (const d of duel3dState.skyDrops) {
        if (!d.claimedBy) {
          keepIds.add(d.id);
          sim.localDrops.set(d.id, d);
        }
      }
      for (const existingId of Array.from(sim.localDrops.keys())) {
        if (!keepIds.has(existingId)) {
          sim.localDrops.delete(existingId);
        }
      }
    }
    prevMatchStatusRef.current = duel3dState.status;
  }, [duel3dState, currentUser.username]);

  // Single unified combat event pipeline shared by WebSocket and Bot IA duels
  dispatchCombatEventRef.current = {
    onPose: (pose) => {
      const m = matchRef.current;
      if (!m || pose.username === currentUser.username) return;
      const sim = simRef.current;
      if (Number.isFinite(pose.x)) {
        sim.oppTargetX = Math.max(WALL_PAD + 10, Math.min(ARENA_W - WALL_PAD - 10, pose.x));
      }
      if (Number.isFinite(pose.y)) {
        sim.oppTargetY = Math.max(WALL_TOP + 10, Math.min(ARENA_H - WALL_PAD - 10, pose.y));
      }
      if (Number.isFinite(pose.facingAngle)) {
        sim.oppTargetFacing = pose.facingAngle;
      }
      sim.oppMoving = pose.isMoving;
      if (pose.dashing) {
        sim.oppDashing = true;
        sim.oppDashingUntil = Date.now() + 260;
      } else if (Date.now() >= sim.oppDashingUntil) {
        sim.oppDashing = false;
      }
      if (Number.isFinite(pose.petX)) sim.oppPetTargetX = pose.petX;
      if (Number.isFinite(pose.petY)) sim.oppPetTargetY = pose.petY;
    },
    onProjectile: (ev) => {
      const m = matchRef.current;
      if (!m || ev.matchId !== m.matchId) return;
      const sim = simRef.current;
      const isMe = ev.from === currentUser.username;
      if (ev.action === 'dash') {
        if (!isMe) {
          sim.oppDashing = true;
          sim.oppDashingUntil = Date.now() + 260;
        }
        for (let i = 0; i < 3; i += 1) {
          sim.particles.push({
            x: ev.x + (Math.random() - 0.5) * 14,
            y: ev.y + (Math.random() - 0.5) * 14,
            radius: 12 + i * 2,
            color: i === 0 ? '#A78BFA' : '#CBD5E1',
            life: 0.28,
            maxLife: 0.28,
          });
        }
        return;
      }
      if (ev.action === 'charge_ki') {
        if (!isMe) {
          sim.oppChargingKiUntil = Date.now() + 620;
          setOppChargingKi(true);
        }
        sim.particles.push({
          x: ev.x,
          y: ev.y,
          radius: 9,
          color: '#38BDF8',
          life: 0.24,
          maxLife: 0.24,
        });
        return;
      }
      if (ev.action === 'pet' && !isMe) {
        sim.oppPetCastFlash = 0.28;
      }
      const casterCharId =
        m.fighters[ev.from]?.charId || (isMe ? currentUser.charId : 'vegeta');
      const tech =
        ev.action === 'shot' || ev.action === 'special' || ev.action === 'ultimate'
          ? resolveDuelCharacterTech(casterCharId, ev.action)
          : null;
      const projColor = tech?.accentColor || ev.color;
      const projCoreColor = tech?.coreColor || '#FFFFFF';
      const isBeamTech =
        (ev.action === 'special' || ev.action === 'ultimate') &&
        Boolean(
          tech &&
            (tech.visualPattern === 'kamehameha_beam' ||
              tech.visualPattern === 'twin_rail_beam')
        );
      const speed =
        ev.action === 'ultimate'
          ? 255
          : ev.action === 'special'
            ? 230
            : ev.action === 'pet'
              ? 200
              : 275;
      const radius =
        ev.action === 'ultimate' ? 18 : ev.action === 'special' ? 12 : 7.5;
      sim.projectiles.push({
        id: ev.id,
        from: ev.from,
        fromMe: isMe,
        action: ev.action,
        x: ev.x + Math.cos(ev.angle) * 20,
        y: ev.y + Math.sin(ev.angle) * 20,
        vx: Math.cos(ev.angle) * speed,
        vy: Math.sin(ev.angle) * speed,
        radius,
        color: projColor,
        coreColor: projCoreColor,
        style: tech?.projStyle || (ev.action === 'pet' ? 'meteor_orb' : 'ki_beam'),
        visualPattern: tech?.visualPattern,
        impactKind: tech?.impactKind,
        isGenkidama: tech?.id === 'u_genkidama',
        life: 2.0,
      });

      // Spawn anime signature beams, swirling helix/domain auras, and launch flares
      if (tech && (ev.action === 'special' || ev.action === 'ultimate')) {
        const launchX = ev.x + Math.cos(ev.angle) * 22;
        const launchY = ev.y + Math.sin(ev.angle) * 22;
        if (isBeamTech) {
          const beamMaxLife = ev.action === 'ultimate' ? 0.56 : 0.38;
          sim.beams.push({
            casterSide: isMe ? 'me' : 'opp',
            x: launchX,
            y: launchY,
            angle: ev.angle,
            length: Math.min(310, Math.max(195, tech.beamLength * 0.72)),
            width: Math.max(ev.action === 'ultimate' ? 24 : 16, tech.beamWidth * 0.92),
            color: projColor,
            coreColor: projCoreColor,
            visualPattern: tech.visualPattern,
            life: beamMaxLife,
            maxLife: beamMaxLife,
          });
        }
        if (
          tech.visualPattern === 'dragon_helix_surge' ||
          tech.visualPattern === 'void_domain_collapse' ||
          tech.visualPattern === 'petal_storm_orbit'
        ) {
          const auraLife = ev.action === 'ultimate' ? 0.62 : 0.44;
          sim.techAuras.push({
            x: ev.x,
            y: ev.y,
            radius: ev.action === 'ultimate' ? 82 : 56,
            color: projColor,
            coreColor: projCoreColor,
            visualPattern: tech.visualPattern,
            life: auraLife,
            maxLife: auraLife,
            angle: ev.angle,
          });
        }
        sim.impacts.push({
          x: launchX,
          y: launchY,
          radius: ev.action === 'ultimate' ? 38 : 24,
          color: projColor,
          coreColor: projCoreColor,
          kind: tech.impactKind,
          life: 0.28,
          maxLife: 0.28,
          angle: ev.angle,
        });
      }

      if (isMe && tech) {
        const atkDur =
          ev.action === 'ultimate' ? 0.58 : ev.action === 'special' ? 0.44 : 0.24;
        sim.meAtkTimer = Math.max(sim.meAtkTimer, atkDur);
        sim.meLastCastMaxAtk = atkDur;
        sim.meLastCastPose = tech.poseId;
        sim.meLastCastColor = projColor;
        sim.meLastCastTier =
          ev.action === 'ultimate' ? 3 : ev.action === 'special' ? 2 : 1;
      }

      if (!isMe) {
        const oppAtkDur =
          ev.action === 'ultimate' ? 0.58 : ev.action === 'special' ? 0.44 : 0.24;
        sim.oppAtkTimer = oppAtkDur;
        sim.oppLastCastMaxAtk = oppAtkDur;
        sim.oppAttackTier =
          ev.action === 'ultimate' ? 3 : ev.action === 'special' ? 2 : 1;
        sim.oppTechPoseId = tech?.poseId;
        sim.oppTechAccentColor = projColor || '#FB7185';
        sim.oppTargetFacing = ev.angle;
        if (ev.action === 'special' || ev.action === 'ultimate') {
          const teleDur = ev.action === 'ultimate' ? 0.5 : 0.36;
          sim.oppTelegraphKind = isBeamTech || ev.action === 'ultimate' ? 'beam_line' : 'aoe_blast';
          sim.oppTelegraphTimer = teleDur;
          sim.oppTelegraphMax = teleDur;
          sim.oppTelegraphColor = projColor || '#FB7185';
          sim.oppTelegraphTargetX = sim.oppX + Math.cos(ev.angle) * 260;
          sim.oppTelegraphTargetY = sim.oppY + Math.sin(ev.angle) * 260;
          const dx = sim.oppX - sim.meX;
          const dy = sim.oppY - sim.meY;
          const dir: 'top' | 'left' | 'right' | 'bottom' =
            Math.abs(dx) > Math.abs(dy)
              ? dx < 0
                ? 'left'
                : 'right'
              : dy < 0
                ? 'top'
                : 'bottom';
          sim.oppThreatUntil = Date.now() + 750;
          sim.oppThreatDir = dir;
          sim.oppThreatColor = sim.oppTelegraphColor;
          setRivalThreat({ active: true, dir, color: sim.oppTelegraphColor });
        }
      }
      if (tech && (ev.action === 'special' || ev.action === 'ultimate')) {
        const isUlt = ev.action === 'ultimate';
        setCutIn({
          key: Date.now() + Math.floor(Math.random() * 1000),
          charId: casterCharId,
          techName: tech.name,
          accentColor: projColor,
          isUlt,
        });
        if (cutInTimerRef.current) window.clearTimeout(cutInTimerRef.current);
        cutInTimerRef.current = window.setTimeout(() => {
          setCutIn(null);
        }, isUlt ? 880 : 480);
      }
      if (soundEnabled && (ev.action === 'special' || ev.action === 'ultimate')) {
        setSpeedLinesKey((k) => k + 1);
        playTechniqueCombatSound({
          slot: ev.action === 'ultimate' ? 'ultimate' : 'special',
        });
      }
    },
    onHit: (ev) => {
      const m = matchRef.current;
      if (!m || ev.matchId !== m.matchId) return;
      const sim = simRef.current;
      const hitMe = ev.target === currentUser.username;
      const isDodged = ev.damage === 0 && ev.blocked;

      if (isDodged) {
        const dodgeBucket = hitMe ? matchStatsRef.current.me : matchStatsRef.current.opp;
        dodgeBucket.dodges += 1;
        sim.particles.push({
          x: ev.x,
          y: ev.y,
          radius: 28,
          color: '#38BDF8',
          life: 0.36,
          maxLife: 0.36,
        });
        sim.impacts.push({
          x: ev.x,
          y: ev.y,
          radius: 36,
          color: '#38BDF8',
          coreColor: '#FDE047',
          kind: 'lightning_arc',
          life: 0.3,
          maxLife: 0.3,
          angle: Math.random() * Math.PI * 2,
        });
        sim.floats.push({
          x: ev.x + (Math.random() - 0.5) * 12,
          y: ev.y - 24,
          text: '¡ESQUIVA! +15%',
          color: '#7DD3FC',
          life: 0.85,
          vy: -44,
        });
        if (hitMe) {
          sim.meJustDodgeTimer = 0.52;
          sim.shakeTimer = Math.max(sim.shakeTimer, 0.08);
          if (soundEnabled) playTechniqueCombatSound({ slot: 'guard' });
        }
        return;
      }

      const isHeavyHit = ev.action === 'ultimate' || ev.action === 'meteor';
      const statSkill: 'shot' | 'special' | 'ultimate' =
        ev.action === 'ultimate' || ev.action === 'meteor'
          ? 'ultimate'
          : ev.action === 'special'
            ? 'special'
            : 'shot';
      const atkBucket = hitMe ? matchStatsRef.current.opp : matchStatsRef.current.me;
      atkBucket.dmg[statSkill] += Math.max(0, Number(ev.damage || 0));
      atkBucket.hits[statSkill] += 1;
      if (hitMe) {
        const nextOppCombo =
          oppComboRef.current.expiresAt > Date.now() ? oppComboRef.current.count + 1 : 1;
        oppComboRef.current = { count: nextOppCombo, expiresAt: Date.now() + 2600 };
        if (nextOppCombo > matchStatsRef.current.opp.bestCombo) {
          matchStatsRef.current.opp.bestCombo = nextOppCombo;
        }
        if (comboRef.current.count > 0) {
          comboRef.current = { count: 0, expiresAt: 0 };
          setComboHud((prev) => (prev.count === 0 ? prev : { count: 0, pct: 0, key: prev.key }));
        }
        if (ev.blocked) {
          sim.meGuardTimer = 0.28;
          sim.meStaggerTimer = 0.08;
        } else {
          sim.meHitFlash = isHeavyHit ? 0.32 : 0.22;
          sim.meStaggerTimer = isHeavyHit ? 0.34 : ev.action === 'special' ? 0.26 : 0.18;
        }
        sim.meHitFromAngle = Math.atan2(sim.oppY - sim.meY, sim.oppX - sim.meX);
        sim.shakeTimer = isHeavyHit ? 0.28 : ev.blocked ? 0.08 : 0.15;
        if (!ev.blocked && (ev.action === 'special' || isHeavyHit)) {
          if (isHeavyHit) {
            sim.hitstopTimer = Math.max(sim.hitstopTimer, 0.032);
          }
          const kbAng = Math.atan2(sim.meY - sim.oppY, sim.meX - sim.oppX);
          const kbPow = isHeavyHit ? 128 : 82;
          sim.meVx += Math.cos(kbAng) * kbPow;
          sim.meVy += Math.sin(kbAng) * kbPow;
        } else if (!ev.blocked) {
          const kbAng = Math.atan2(sim.meY - sim.oppY, sim.meX - sim.oppX);
          sim.meVx += Math.cos(kbAng) * 44;
          sim.meVy += Math.sin(kbAng) * 44;
        }
      } else {
        const nextCount =
          comboRef.current.expiresAt > Date.now() ? comboRef.current.count + 1 : 1;
        comboRef.current = { count: nextCount, expiresAt: Date.now() + 2600 };
        if (nextCount > matchStatsRef.current.me.bestCombo) {
          matchStatsRef.current.me.bestCombo = nextCount;
        }
        oppComboRef.current = { count: 0, expiresAt: 0 };
        setComboHud({ count: nextCount, pct: 100, key: Date.now() });
        if (ev.blocked) {
          sim.oppGuardTimer = 0.28;
          sim.oppStaggerTimer = 0.08;
        } else {
          sim.oppHitFlash = isHeavyHit ? 0.32 : 0.24;
          sim.oppStaggerTimer = isHeavyHit ? 0.36 : ev.action === 'special' ? 0.26 : 0.19;
        }
        sim.oppHitFromAngle = Math.atan2(sim.meY - sim.oppY, sim.meX - sim.oppX);
        if (!ev.blocked) {
          const kbOppAng = Math.atan2(sim.oppY - sim.meY, sim.oppX - sim.meX);
          const kbOppPow = isHeavyHit ? 115 : ev.action === 'special' ? 76 : 42;
          sim.oppVx += Math.cos(kbOppAng) * kbOppPow;
          sim.oppVy += Math.sin(kbOppAng) * kbOppPow;
        }
        if (ev.action === 'special') {
          sim.shakeTimer = Math.max(sim.shakeTimer, 0.16);
          sim.hitstopTimer = Math.max(sim.hitstopTimer, 0.032);
        } else if (isHeavyHit) {
          sim.shakeTimer = 0.32;
          sim.hitstopTimer = Math.max(sim.hitstopTimer, 0.048);
          setFinisherFlashKey((k) => k + 1);
          setImpactFrameKey((k) => k + 1);
          if (impactTimerRef.current) window.clearTimeout(impactTimerRef.current);
          impactTimerRef.current = window.setTimeout(() => setImpactFrameKey(0), 105);
        } else {
          sim.shakeTimer = Math.max(sim.shakeTimer, 0.06);
        }
      }
      sim.floats.push({
        x: ev.x + (Math.random() - 0.5) * 16,
        y: ev.y - 20,
        text: ev.blocked
          ? `🛡️ -${ev.damage}`
          : ev.suddenDeath
            ? `⚔️ -${ev.damage}!`
            : `-${ev.damage}`,
        color: ev.blocked ? '#38BDF8' : ev.suddenDeath ? '#FACC15' : hitMe ? '#FB7185' : '#FFFFFF',
        life: 0.9,
        vy: -36,
        isPlayerDamage: hitMe,
      });
      const attackerName = m.playerOrder.find((n) => n !== ev.target);
      const attackerCharId = attackerName ? m.fighters[attackerName]?.charId : undefined;
      const hitTech =
        ev.action === 'shot' || ev.action === 'special' || ev.action === 'ultimate'
          ? resolveDuelCharacterTech(attackerCharId, ev.action)
          : null;
      sim.impacts.push({
        x: ev.x,
        y: ev.y,
        radius: isHeavyHit ? 52 : ev.action === 'special' ? 34 : 22,
        color: ev.action === 'meteor' ? '#F97316' : hitTech?.accentColor || '#FACC15',
        coreColor: hitTech?.coreColor || '#FFFFFF',
        kind:
          ev.action === 'meteor'
            ? 'flame_pillar'
            : hitTech?.impactKind || (isHeavyHit ? 'dragon_flare' : 'shock_dome'),
        life: isHeavyHit ? 0.44 : 0.34,
        maxLife: isHeavyHit ? 0.44 : 0.34,
        angle: hitTech
          ? Math.atan2(
              hitMe ? sim.meY - sim.oppY : sim.oppY - sim.meY,
              hitMe ? sim.meX - sim.oppX : sim.oppX - sim.meX
            )
          : Math.random() * Math.PI * 2,
      });
    },
    onDropSpawned: (drop) => {
      const m = matchRef.current;
      if (!m || (drop.matchId && drop.matchId !== m.matchId)) return;
      const sim = simRef.current;
      sim.localDrops.set(drop.id, drop);
      const meta = BOOST_VISUAL_META[drop.kind];
      sim.floats.push({
        x: drop.x,
        y: drop.y - 18,
        text: `${meta.icon} ${meta.label.split(' ')[0]}`,
        color: meta.color,
        life: 1.5,
        vy: -14,
      });
    },
    onDropClaimed: (ev) => {
      const sim = simRef.current;
      sim.localDrops.delete(ev.dropId);
      const byMe = ev.username === currentUser.username;
      if (byMe) {
        setMilestoneFlashKey((k) => k + 1);
        if (soundEnabled) playConsumeItemSound('buff');
      }
      const m = matchRef.current;
      const fighter = m?.fighters[ev.username];
      if (fighter) {
        sim.floats.push({
          x: fighter.x,
          y: fighter.y - 34,
          text: ev.label,
          color: ev.color,
          life: 1.25,
          vy: -32,
        });
      }
      if (ev.meteorTarget) {
        const tx = Number.isFinite(ev.meteorTarget.x) ? ev.meteorTarget.x : sim.oppX;
        const ty = Number.isFinite(ev.meteorTarget.y) ? ev.meteorTarget.y : sim.oppY;
        // Spawn a real 3D falling meteor with closing ground warning ring before detonation!
        sim.meteorStrikes.push({
          x: tx,
          y: ty,
          r: 48,
          timer: 0.9,
          maxTimer: 0.9,
          color: '#F97316',
        });
        sim.floats.push({
          x: tx,
          y: ty - 34,
          text: '☄️ ¡METEORITO!',
          color: '#FDBA74',
          life: 0.95,
          vy: -18,
        });
        if (soundEnabled) playTechniqueCombatSound({ slot: 'special' });
        setSpeedLinesKey((k) => k + 1);
      }
    },
  };

  // Subscribe to low-latency WebSocket events delegating straight to unified handlers
  useEffect(() => {
    if (!onSubscribeEvents) return;
    return onSubscribeEvents({
      onPose: (p) => dispatchCombatEventRef.current.onPose(p),
      onProjectile: (e) => dispatchCombatEventRef.current.onProjectile(e),
      onHit: (e) => dispatchCombatEventRef.current.onHit(e),
      onDropSpawned: (d) => dispatchCombatEventRef.current.onDropSpawned(d),
      onDropClaimed: (e) => dispatchCombatEventRef.current.onDropClaimed(e),
    });
  }, [onSubscribeEvents]);

  // Action triggers (Attack / Special / Ultimate / Dash) with wind-up telegraph & cleaner cadence
  const triggerAction = useCallback(
    (action: Duel3DActionKind) => {
      const m = matchRef.current;
      if (!m || m.status !== 'fighting') return;
      const myF = m.fighters[currentUser.username];
      const oppName = m.playerOrder.find((n) => n !== currentUser.username);
      if (!myF || !oppName) return;

      const sim = simRef.current;
      const now = Date.now();
      const hasteMult = myF.hasteUntil > now ? HASTE_CD_MULT : 1;

      if (action === 'dash') {
        if (sim.meDashCooldown > 0) return;
        // Dash-cancel any active wind-up or Ki charge for responsive dodging
        sim.pendingCast = null;
        sim.meChargingKi = false;
        setIsChargingKi(false);
        sim.meDashTimer = 0.22;
        sim.meDashMaxCd = DASH_BASE_CD * hasteMult;
        sim.meDashCooldown = sim.meDashMaxCd;
        const aimAngle = Math.atan2(sim.oppY - sim.meY, sim.oppX - sim.meX);
        const moveAng =
          sim.joyActive && Math.hypot(sim.joyDx, sim.joyDy) > 0.15
            ? Math.atan2(sim.joyDy, sim.joyDx)
            : aimAngle;
        sim.meTargetFacing = moveAng;
        sim.meVx = Math.cos(moveAng) * 340;
        sim.meVy = Math.sin(moveAng) * 340;
        // Dash launch dust puff
        for (let i = 0; i < 4; i += 1) {
          const spread = (Math.random() - 0.5) * 0.9;
          sim.particles.push({
            x: sim.meX - Math.cos(moveAng + spread) * (8 + i * 3),
            y: sim.meY - Math.sin(moveAng + spread) * (8 + i * 3),
            radius: 10 + Math.random() * 6,
            color: '#E2E8F0',
            life: 0.26,
            maxLife: 0.26,
          });
        }
        if (soundEnabled) playTechniqueCombatSound({ slot: 'guard' });
        effectiveOnSendAction(m.matchId, 'dash', moveAng);
        return;
      }

      if (sim.pendingCast) return;
      if (action === 'shot' && sim.meShotCooldown > 0) return;
      if (action === 'special' && (sim.meSpecialCooldown > 0 || myF.ki < 35)) return;
      if (action === 'ultimate' && (sim.meUltCooldown > 0 || myF.ki < 100)) return;
      if (action !== 'shot' && action !== 'special' && action !== 'ultimate') return;

      const angle = Math.atan2(sim.oppY - sim.meY, sim.oppX - sim.meX);
      sim.meTargetFacing = angle;

      if (action === 'shot') {
        sim.meShotMaxCd = SHOT_BASE_CD * hasteMult;
        sim.meShotCooldown = sim.meShotMaxCd;
        sim.pendingCast = {
          action: 'shot',
          timer: SHOT_WINDUP_SEC,
          maxTimer: SHOT_WINDUP_SEC,
          angle,
        };
      } else if (action === 'special') {
        sim.meSpecialMaxCd = SPECIAL_BASE_CD * hasteMult;
        sim.meSpecialCooldown = sim.meSpecialMaxCd;
        sim.pendingCast = {
          action: 'special',
          timer: SPECIAL_WINDUP_SEC,
          maxTimer: SPECIAL_WINDUP_SEC,
          angle,
        };
      } else {
        sim.meUltMaxCd = ULT_BASE_CD * hasteMult;
        sim.meUltCooldown = sim.meUltMaxCd;
        sim.pendingCast = {
          action: 'ultimate',
          timer: ULT_WINDUP_SEC,
          maxTimer: ULT_WINDUP_SEC,
          angle,
        };
      }
      sim.meAtkTimer = Math.max(sim.meAtkTimer, 0.24);
    },
    [currentUser.username, effectiveOnSendAction, soundEnabled]
  );

  // Independent multi-touch pointer handlers for combat buttons (never interrupt MOVER joystick)
  const handleActionPressStart = useCallback(
    (action: 'shot' | 'special' | 'ultimate' | 'dash', pointerId: number) => {
      activeActionPointersRef.current.set(pointerId, action);
      setPressedAction(action);
      triggerAction(action);
    },
    [triggerAction]
  );

  const handleActionPressEnd = useCallback((pointerId: number) => {
    if (!activeActionPointersRef.current.has(pointerId)) return;
    activeActionPointersRef.current.delete(pointerId);
    const remaining = Array.from(activeActionPointersRef.current.values());
    setPressedAction(remaining.length > 0 ? remaining[remaining.length - 1] : '');
  }, []);

  const kiChargePointerIdRef = useRef<number | null>(null);

  const handleKiChargeStart = useCallback((pointerId: number) => {
    const m = matchRef.current;
    if (!m || m.status !== 'fighting') return;
    const sim = simRef.current;
    // Do not steal joystick's pointerId
    if (sim.joyPointerId !== null && sim.joyPointerId === pointerId) return;
    const myF = m.fighters[currentUser.username];
    // Solo se puede cargar Ki estando completamente quieto
    const movingNow =
      sim.joyActive && Math.hypot(sim.joyDx, sim.joyDy) > 0.14;
    if (movingNow || sim.meDashTimer > 0 || Math.hypot(sim.meVx, sim.meVy) > 22) {
      return;
    }
    kiChargePointerIdRef.current = pointerId;
    sim.meVx = 0;
    sim.meVy = 0;
    sim.meChargingKi = true;
    setIsChargingKi(true);
    if (myF && myF.ki < 100 && sim.meChargePulseCd <= 0) {
      sim.meChargePulseCd = 0.21;
      callbacksRef.current.onSendAction?.(m.matchId, 'charge_ki', 0);
      sim.particles.push({
        x: sim.meX,
        y: sim.meY,
        radius: 9,
        color: '#38BDF8',
        life: 0.24,
        maxLife: 0.24,
      });
    }
  }, [currentUser.username]);

  const handleKiChargeEnd = useCallback((pointerId?: number) => {
    if (
      pointerId !== undefined &&
      kiChargePointerIdRef.current !== null &&
      kiChargePointerIdRef.current !== pointerId
    ) {
      return;
    }
    kiChargePointerIdRef.current = null;
    if (!simRef.current.meChargingKi) return;
    simRef.current.meChargingKi = false;
    setIsChargingKi(false);
  }, []);

  // Virtual touch joystick pointer handlers (strictly locked to a single pointerId)
  const handlePointerDown = useCallback<React.PointerEventHandler<HTMLDivElement>>(
    (e) => {
      const m = matchRef.current;
      if (!m || m.status !== 'fighting') return;
      const sim = simRef.current;
      if (sim.joyActive && sim.joyPointerId !== null && sim.joyPointerId !== e.pointerId) {
        return;
      }
      const stage = domRegistryRef.current.stageRoot;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      sim.joyActive = true;
      sim.joyPointerId = e.pointerId;
      sim.joyOriginX = sx;
      sim.joyOriginY = sy;
      sim.joyDx = 0;
      sim.joyDy = 0;
      setJoyEngaged(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore pointer capture error
      }
      if (domRegistryRef.current.joystickWrap) {
        domRegistryRef.current.joystickWrap.style.display = 'block';
        domRegistryRef.current.joystickWrap.style.left = `${sx}px`;
        domRegistryRef.current.joystickWrap.style.top = `${sy}px`;
      }
      if (domRegistryRef.current.joystickKnob) {
        domRegistryRef.current.joystickKnob.style.transform = 'translate(-50%, -50%)';
      }
    },
    []
  );

  const handlePointerMove = useCallback<React.PointerEventHandler<HTMLDivElement>>(
    (e) => {
      const sim = simRef.current;
      if (!sim.joyActive || sim.joyPointerId !== e.pointerId) return;
      const stage = domRegistryRef.current.stageRoot;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const dx = e.clientX - rect.left - sim.joyOriginX;
      const dy = e.clientY - rect.top - sim.joyOriginY;
      const maxR = 38;
      const dist = Math.hypot(dx, dy);
      const clampR = Math.min(maxR, dist);
      const ang = Math.atan2(dy, dx);
      sim.joyDx = dist > 4 ? (Math.cos(ang) * clampR) / maxR : 0;
      sim.joyDy = dist > 4 ? (Math.sin(ang) * clampR) / maxR : 0;
      if (domRegistryRef.current.joystickKnob) {
        const kx = Math.cos(ang) * clampR;
        const ky = Math.sin(ang) * clampR;
        domRegistryRef.current.joystickKnob.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;
      }
    },
    []
  );

  const endJoystick = useCallback((pointerId: number) => {
    const sim = simRef.current;
    if (sim.joyPointerId !== pointerId) return;
    sim.joyActive = false;
    sim.joyPointerId = null;
    sim.joyDx = 0;
    sim.joyDy = 0;
    setJoyEngaged(false);
    if (domRegistryRef.current.joystickWrap) {
      domRegistryRef.current.joystickWrap.style.display = 'none';
    }
  }, []);

  const handlePointerUp = useCallback<React.PointerEventHandler<HTMLDivElement>>(
    (e) => endJoystick(e.pointerId),
    [endJoystick]
  );

  const activeMatchLoopKey =
    duel3dState && duel3dState.status !== 'finished' ? duel3dState.matchId : null;

  // Main 60fps Three.js simulation & sync loop (decoupled from per-tick duel3dState updates)
  useEffect(() => {
    if (!activeMatchLoopKey) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (ts: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const m = matchRef.current;
      if (!m) return;

      const sim = simRef.current;
      sim.animTime += rawDt;
      if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - rawDt);
      if (sim.meHitFlash > 0) sim.meHitFlash = Math.max(0, sim.meHitFlash - rawDt);
      if (sim.oppHitFlash > 0) sim.oppHitFlash = Math.max(0, sim.oppHitFlash - rawDt);
      if (sim.meStaggerTimer > 0) sim.meStaggerTimer = Math.max(0, sim.meStaggerTimer - rawDt);
      if (sim.oppStaggerTimer > 0) sim.oppStaggerTimer = Math.max(0, sim.oppStaggerTimer - rawDt);
      if (sim.meGuardTimer > 0) sim.meGuardTimer = Math.max(0, sim.meGuardTimer - rawDt);
      if (sim.oppGuardTimer > 0) sim.oppGuardTimer = Math.max(0, sim.oppGuardTimer - rawDt);
      if (sim.meJustDodgeTimer > 0) sim.meJustDodgeTimer = Math.max(0, sim.meJustDodgeTimer - rawDt);

      // Crisp anime micro-hitstop + smooth K.O. / clash slow-motion zoom
      let timeScale = 1;
      if (sim.hitstopTimer > 0) {
        timeScale = 0.14;
        sim.hitstopTimer = Math.max(0, sim.hitstopTimer - rawDt);
      }
      const sm = slowMoRef.current;
      let cinemaFocus:
        | {
            kind:
              | 'ko'
              | 'clash'
              | 'faceoff_player'
              | 'faceoff_rival'
              | 'faceoff_both'
              | 'faceoff_pull';
            x: number;
            y: number;
            strength: number;
            progress?: number;
            oppX?: number;
            oppY?: number;
            pFacing?: number;
            oFacing?: number;
          }
        | undefined;
      if (sm.timer > 0) {
        sm.timer = Math.max(0, sm.timer - rawDt);
        const norm = Math.max(0, Math.min(1, sm.timer / Math.max(0.05, sm.max)));
        const smScale = sm.minScale + (1 - sm.minScale) * Math.pow(1 - norm, 1.5);
        timeScale = Math.min(timeScale, smScale);
        cinemaFocus = {
          kind: sm.kind,
          x: sm.x,
          y: sm.y,
          strength: norm > 0.72 ? 1 : Math.max(0, norm / 0.72),
        };
      }
      const dt = rawDt * timeScale;

      if (sim.meAtkTimer > 0) sim.meAtkTimer = Math.max(0, sim.meAtkTimer - rawDt);
      if (sim.oppAtkTimer > 0) sim.oppAtkTimer = Math.max(0, sim.oppAtkTimer - rawDt);
      if (sim.oppTelegraphTimer > 0) {
        sim.oppTelegraphTimer = Math.max(0, sim.oppTelegraphTimer - dt);
        if (sim.oppTelegraphTimer <= 0) sim.oppTelegraphKind = 'none';
      }
      if (sim.meShotCooldown > 0) sim.meShotCooldown = Math.max(0, sim.meShotCooldown - rawDt);
      if (sim.meSpecialCooldown > 0) sim.meSpecialCooldown = Math.max(0, sim.meSpecialCooldown - rawDt);
      if (sim.meUltCooldown > 0) sim.meUltCooldown = Math.max(0, sim.meUltCooldown - rawDt);
      if (sim.meDashCooldown > 0) sim.meDashCooldown = Math.max(0, sim.meDashCooldown - rawDt);
      if (sim.mePetCastFlash > 0) sim.mePetCastFlash = Math.max(0, sim.mePetCastFlash - dt);

      const now = Date.now();
      const myF = m.fighters[currentUser.username];
      const oppName = m.playerOrder.find((n) => n !== currentUser.username);
      const oppF = oppName ? m.fighters[oppName] : undefined;
      const fighting = m.status === 'fighting';

      // Process pending attack wind-up / telegraph release
      if (fighting && myF && sim.pendingCast) {
        const liveAimAngle = Math.atan2(sim.oppY - sim.meY, sim.oppX - sim.meX);
        sim.pendingCast.angle = liveAimAngle;
        sim.meTargetFacing = liveAimAngle;
        sim.pendingCast.timer -= dt;
        if (sim.pendingCast.timer <= 0) {
          const cast = sim.pendingCast;
          sim.pendingCast = null;
          const castTech = resolveDuelCharacterTech(myF.charId, cast.action);
          const atkDur =
            cast.action === 'ultimate' ? 0.58 : cast.action === 'special' ? 0.44 : 0.24;
          sim.meAtkTimer = atkDur;
          sim.meLastCastMaxAtk = atkDur;
          sim.meLastCastPose = castTech.poseId;
          sim.meLastCastColor = castTech.accentColor;
          sim.meLastCastTier =
            cast.action === 'ultimate' ? 3 : cast.action === 'special' ? 2 : 1;
          sim.shakeTimer = Math.max(
            sim.shakeTimer,
            cast.action === 'ultimate' ? 0.24 : cast.action === 'special' ? 0.14 : 0.04
          );
          callbacksRef.current.onSendAction?.(m.matchId, cast.action, cast.angle);
        }
      } else if (!fighting && sim.pendingCast) {
        sim.pendingCast = null;
      }

      if (sim.meChargePulseCd > 0) sim.meChargePulseCd = Math.max(0, sim.meChargePulseCd - rawDt);

      // Hold CARGAR KI: solo mientras estás quieto; moverse o esquivar cancela la carga
      const playerTryingToMove =
        sim.joyActive && Math.hypot(sim.joyDx, sim.joyDy) > 0.14;
      if (sim.meChargingKi && (!fighting || playerTryingToMove || sim.meDashTimer > 0)) {
        sim.meChargingKi = false;
        setIsChargingKi(false);
      }
      if (fighting && myF && sim.meChargingKi) {
        matchStatsRef.current.me.kiChargeMs += rawDt * 1000;
        if (myF.ki < 100 && sim.meChargePulseCd <= 0) {
          sim.meChargePulseCd = 0.21;
          callbacksRef.current.onSendAction?.(m.matchId, 'charge_ki', 0);
          sim.particles.push({
            x: sim.meX,
            y: sim.meY,
            radius: 9,
            color: '#38BDF8',
            life: 0.24,
            maxLife: 0.24,
          });
        }
      }
      if (fighting && oppF && now < sim.oppChargingKiUntil) {
        matchStatsRef.current.opp.kiChargeMs += rawDt * 1000;
      }

      // Move local player with progressive acceleration/deceleration, interpolated rotation & sliding collision
      if (fighting && myF) {
        const hasteBonus = myF.hasteUntil > now ? 1.32 : 1;
        const speed = sim.meChargingKi ? 0 : 132 * hasteBonus;
        const castMoveMult = sim.pendingCast
          ? sim.pendingCast.action === 'shot'
            ? 0.85
            : 0.66
          : 1;

        if (sim.meDashTimer > 0) {
          sim.meDashTimer = Math.max(0, sim.meDashTimer - dt);
          const dashDecay = Math.exp(-4.2 * dt);
          sim.meVx *= dashDecay;
          sim.meVy *= dashDecay;
        } else if (sim.meChargingKi) {
          // Firmly planted while powering up Ki
          sim.meVx *= 0.6;
          sim.meVy *= 0.6;
          if (Math.hypot(sim.meVx, sim.meVy) < 2) {
            sim.meVx = 0;
            sim.meVy = 0;
          }
        } else if (sim.joyActive) {
          const targetVx = sim.joyDx * speed * castMoveMult;
          const targetVy = sim.joyDy * speed * castMoveMult;
          const accelT = 1 - Math.exp(-11.5 * dt);
          sim.meVx += (targetVx - sim.meVx) * accelT;
          sim.meVy += (targetVy - sim.meVy) * accelT;
          if (!sim.pendingCast && Math.hypot(sim.joyDx, sim.joyDy) > 0.16) {
            sim.meTargetFacing = Math.atan2(sim.joyDy, sim.joyDx);
          }
        } else {
          const decelT = 1 - Math.exp(-10.5 * dt);
          sim.meVx += (0 - sim.meVx) * decelT;
          sim.meVy += (0 - sim.meVy) * decelT;
          if (Math.hypot(sim.meVx, sim.meVy) < 2) {
            sim.meVx = 0;
            sim.meVy = 0;
          }
        }

        // Smooth shortest-arc facing interpolation
        const rotT = 1 - Math.exp(-(sim.pendingCast ? 20 : 14) * dt);
        sim.meFacing = lerpAngle(sim.meFacing, sim.meTargetFacing, rotT);

        // Advance with sliding collision resolution against walls & pillars
        let nx = sim.meX + sim.meVx * dt;
        let ny = sim.meY + sim.meVy * dt;

        const minX = WALL_PAD + PLAYER_RADIUS;
        const maxX = ARENA_W - WALL_PAD - PLAYER_RADIUS;
        const minY = WALL_TOP + PLAYER_RADIUS;
        const maxY = ARENA_H - WALL_PAD - PLAYER_RADIUS;
        if (nx < minX) {
          nx = minX;
          if (sim.meVx < 0) sim.meVx = 0;
        } else if (nx > maxX) {
          nx = maxX;
          if (sim.meVx > 0) sim.meVx = 0;
        }
        if (ny < minY) {
          ny = minY;
          if (sim.meVy < 0) sim.meVy = 0;
        } else if (ny > maxY) {
          ny = maxY;
          if (sim.meVy > 0) sim.meVy = 0;
        }

        for (let pass = 0; pass < 2; pass += 1) {
          for (const o of m.obstacles) {
            const prevX = nx;
            const prevY = ny;
            const res = circleRectResolve(
              nx,
              ny,
              PLAYER_RADIUS,
              {
                id: o.id,
                kind: 'low_pillar',
                x: o.x,
                y: o.y,
                w: o.w,
                h: o.h,
              },
              sim.animTime
            );
            if (res.hit) {
              const pushX = res.x - prevX;
              const pushY = res.y - prevY;
              const pushLen = Math.hypot(pushX, pushY);
              if (pushLen > 0.0001) {
                const nrmX = pushX / pushLen;
                const nrmY = pushY / pushLen;
                const vn = sim.meVx * nrmX + sim.meVy * nrmY;
                if (vn < 0) {
                  // Strip inward velocity component so fighter glides smoothly along the pillar
                  sim.meVx -= vn * nrmX;
                  sim.meVy -= vn * nrmY;
                }
              }
              nx = Math.max(minX, Math.min(maxX, res.x));
              ny = Math.max(minY, Math.min(maxY, res.y));
            }
          }
        }

        sim.meX = nx;
        sim.meY = ny;
        const moveSpeed = Math.hypot(sim.meVx, sim.meVy);
        const isMoving = moveSpeed > 12;
        if (isMoving) {
          sim.meWalkPhase += rawDt * (6.8 + Math.min(5.2, moveSpeed / 30));
          sim.stepDustTimer -= rawDt;
          const prevMag = Math.hypot(sim.prevJoyDx, sim.prevJoyDy);
          const curMag = Math.hypot(sim.joyDx, sim.joyDy);
          const sharpTurn =
            prevMag > 0.35 && curMag > 0.35 && sim.prevJoyDx * sim.joyDx + sim.prevJoyDy * sim.joyDy < 0.25;
          if ((sim.stepDustTimer <= 0 && moveSpeed > 52) || sharpTurn) {
            sim.stepDustTimer = sharpTurn ? 0.14 : 0.22;
            sim.particles.push({
              x: sim.meX - (sim.meVx / Math.max(1, moveSpeed)) * 8 + (Math.random() - 0.5) * 6,
              y: sim.meY - (sim.meVy / Math.max(1, moveSpeed)) * 8 + (Math.random() - 0.5) * 6,
              radius: sharpTurn ? 10 : 7,
              color: '#CBD5E1',
              life: 0.24,
              maxLife: 0.24,
            });
          }
        } else {
          sim.stepDustTimer = 0.08;
        }
        sim.prevJoyDx = sim.joyDx;
        sim.prevJoyDy = sim.joyDy;

        const petDef = callbacksRef.current.equippedPet;
        // Orbit companion pet & auto-fire tactical bolt
        sim.mePetAngle += dt * (petDef?.orbitSpeed || 2.1);
        const orbitR = 30;
        sim.mePetX = sim.meX + Math.cos(sim.mePetAngle) * orbitR;
        sim.mePetY = sim.meY + Math.sin(sim.mePetAngle) * orbitR;

        if (petDef) {
          sim.mePetShotCooldown -= dt;
          if (sim.mePetShotCooldown <= 0) {
            sim.mePetShotCooldown = Math.max(2.6, petDef.cooldownSec || 3.6);
            sim.mePetCastFlash = 0.25;
            const pAng = Math.atan2(sim.oppY - sim.mePetY, sim.oppX - sim.mePetX);
            callbacksRef.current.onSendAction?.(m.matchId, 'pet', pAng);
          }
        }

        // Auto-claim landed sky boosts on touch
        for (const drop of sim.localDrops.values()) {
          if (now >= drop.landsAt && !sim.claimedSent.has(drop.id)) {
            if (Math.hypot(sim.meX - drop.x, sim.meY - drop.y) <= 44) {
              sim.claimedSent.add(drop.id);
              callbacksRef.current.onClaimDrop?.(m.matchId, drop.id);
            }
          }
        }

        // Track Golpe Decisivo 1-hit sudden death edge pulse (replaces shrinking storm ring)
        const nextOneHit = m.suddenDeath && now >= m.roundEndsAt;
        if (nextOneHit !== sim.lastStormPulse) {
          sim.lastStormPulse = nextOneHit;
          setStormPulse(nextOneHit);
        }

        // Throttled pose broadcast (~16Hz, online matches only)
        if (!m.matchId.startsWith('bot_') && now - sim.lastPoseSentAt >= 62) {
          sim.lastPoseSentAt = now;
          callbacksRef.current.onSendPose?.(m.matchId, {
            x: Math.round(sim.meX * 10) / 10,
            y: Math.round(sim.meY * 10) / 10,
            facingAngle: Number(sim.meFacing.toFixed(3)),
            isMoving,
            dashing: sim.meDashTimer > 0,
            petX: Math.round(sim.mePetX),
            petY: Math.round(sim.mePetY),
          });
        }
      }

      // Self-heal opponent coordinates if ever non-finite
      if (!Number.isFinite(sim.oppTargetX)) sim.oppTargetX = oppF?.x ?? ARENA_W / 2;
      if (!Number.isFinite(sim.oppTargetY)) sim.oppTargetY = oppF?.y ?? 145;
      if (!Number.isFinite(sim.oppX)) sim.oppX = sim.oppTargetX;
      if (!Number.isFinite(sim.oppY)) sim.oppY = sim.oppTargetY;
      if (!Number.isFinite(sim.oppTargetFacing)) sim.oppTargetFacing = Math.PI / 2;
      if (!Number.isFinite(sim.oppFacing)) sim.oppFacing = sim.oppTargetFacing;
      if (!Number.isFinite(sim.oppPetTargetX)) sim.oppPetTargetX = sim.oppX - 30;
      if (!Number.isFinite(sim.oppPetTargetY)) sim.oppPetTargetY = sim.oppY;
      if (!Number.isFinite(sim.oppPetX)) sim.oppPetX = sim.oppPetTargetX;
      if (!Number.isFinite(sim.oppPetY)) sim.oppPetY = sim.oppPetTargetY;

      // Smoothly interpolate opponent position, real velocity, facing angle & pet 3D poses
      const prevOppX = sim.oppX;
      const prevOppY = sim.oppY;
      const posJump = Math.hypot(sim.oppTargetX - sim.oppX, sim.oppTargetY - sim.oppY);
      const lerpFactor = posJump > 160 ? 1 : 1 - Math.exp(-10.5 * rawDt);
      sim.oppX += (sim.oppTargetX - sim.oppX) * lerpFactor;
      sim.oppY += (sim.oppTargetY - sim.oppY) * lerpFactor;
      if (posJump > 160) {
        sim.oppVx = 0;
        sim.oppVy = 0;
      } else {
        const instVx = (sim.oppX - prevOppX) / Math.max(0.008, rawDt);
        const instVy = (sim.oppY - prevOppY) / Math.max(0.008, rawDt);
        const velBlend = 1 - Math.exp(-12 * rawDt);
        sim.oppVx += (instVx - sim.oppVx) * velBlend;
        sim.oppVy += (instVy - sim.oppVy) * velBlend;
      }
      sim.oppFacing = lerpAngle(sim.oppFacing, sim.oppTargetFacing, 1 - Math.exp(-13 * rawDt));
      sim.oppPetX += (sim.oppPetTargetX - sim.oppPetX) * lerpFactor;
      sim.oppPetY += (sim.oppPetTargetY - sim.oppPetY) * lerpFactor;
      const oppSpeed = Math.hypot(sim.oppVx, sim.oppVy);
      if (sim.oppDashing && now >= sim.oppDashingUntil) {
        sim.oppDashing = false;
      }
      if (sim.oppPetCastFlash > 0) {
        sim.oppPetCastFlash = Math.max(0, sim.oppPetCastFlash - rawDt);
      }
      if (sim.oppThreatUntil > 0 && now >= sim.oppThreatUntil) {
        sim.oppThreatUntil = 0;
        setRivalThreat((prev) => (prev.active ? { ...prev, active: false } : prev));
      }
      const oppChargingNow = fighting && now < sim.oppChargingKiUntil;
      if (sim.oppMoving || oppSpeed > 12) {
        sim.oppWalkPhase += rawDt * (6.6 + Math.min(5.2, oppSpeed / 30));
        sim.oppStepDustTimer -= rawDt;
        if (sim.oppStepDustTimer <= 0 && oppSpeed > 52) {
          sim.oppStepDustTimer = 0.24;
          sim.particles.push({
            x: sim.oppX - (sim.oppVx / Math.max(1, oppSpeed)) * 8 + (Math.random() - 0.5) * 6,
            y: sim.oppY - (sim.oppVy / Math.max(1, oppSpeed)) * 8 + (Math.random() - 0.5) * 6,
            radius: 7,
            color: '#CBD5E1',
            life: 0.22,
            maxLife: 0.22,
          });
        }
      }
      // Rising Ki ground sparks for both fighters while charging
      if (fighting && (sim.meChargingKi || oppChargingNow)) {
        sim.kiSparkTimer -= rawDt;
        if (sim.kiSparkTimer <= 0) {
          sim.kiSparkTimer = 0.09;
          if (sim.meChargingKi) {
            const ang = Math.random() * Math.PI * 2;
            sim.particles.push({
              x: sim.meX + Math.cos(ang) * (10 + Math.random() * 14),
              y: sim.meY + Math.sin(ang) * (10 + Math.random() * 14),
              radius: 4.5 + Math.random() * 3,
              color: Math.random() > 0.35 ? '#38BDF8' : '#E0F2FE',
              life: 0.28,
              maxLife: 0.28,
            });
          }
          if (oppChargingNow) {
            const ang = Math.random() * Math.PI * 2;
            sim.particles.push({
              x: sim.oppX + Math.cos(ang) * (10 + Math.random() * 14),
              y: sim.oppY + Math.sin(ang) * (10 + Math.random() * 14),
              radius: 4.5 + Math.random() * 3,
              color: Math.random() > 0.35 ? '#38BDF8' : '#FDE047',
              life: 0.28,
              maxLife: 0.28,
            });
          }
        }
      }

      // Advance projectiles, check true circle-vs-rect pillar collisions & resolve projectile clashes
      const movedProj: ActiveProjectile[] = [];
      for (const p of sim.projectiles) {
        p.life -= dt;
        if (p.life <= 0) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Bounds & true radius-aware pillar collision
        const out =
          p.x - p.radius < WALL_PAD ||
          p.x + p.radius > ARENA_W - WALL_PAD ||
          p.y - p.radius < WALL_TOP ||
          p.y + p.radius > ARENA_H - WALL_PAD;
        const hitWall = m.obstacles.some(
          (o) =>
            circleRectResolve(
              p.x,
              p.y,
              p.radius,
              { id: o.id, kind: 'low_pillar', x: o.x, y: o.y, w: o.w, h: o.h },
              sim.animTime
            ).hit
        );
        if (out || hitWall) {
          sim.particles.push({
            x: p.x,
            y: p.y,
            radius: Math.max(10, p.radius + 4),
            color: p.color,
            life: 0.25,
            maxLife: 0.25,
          });
          continue;
        }
        movedProj.push(p);
      }

      // Projectile-vs-projectile clash / cancel (ultimate pierces smaller shots)
      const cancelledIdx = new Set<number>();
      for (let i = 0; i < movedProj.length; i += 1) {
        if (cancelledIdx.has(i)) continue;
        const a = movedProj[i];
        for (let j = i + 1; j < movedProj.length; j += 1) {
          if (cancelledIdx.has(j)) continue;
          const b = movedProj[j];
          if (a.fromMe === b.fromMe) continue;
          if (Math.hypot(a.x - b.x, a.y - b.y) <= a.radius + b.radius + 4) {
            const mx = (a.x + b.x) * 0.5;
            const my = (a.y + b.y) * 0.5;
            const isUltClash = a.action === 'ultimate' || b.action === 'ultimate';
            const isBigClash =
              a.action === 'special' ||
              a.action === 'ultimate' ||
              b.action === 'special' ||
              b.action === 'ultimate';
            const clashColorA = a.color || '#38BDF8';
            const clashColorB = b.color || '#F97316';
            sim.impacts.push({
              x: mx,
              y: my,
              radius: isUltClash ? 50 : isBigClash ? 44 : 24,
              color: isBigClash ? clashColorA : '#FDE68A',
              secondaryColor: isBigClash ? clashColorB : undefined,
              coreColor: '#FFFFFF',
              kind: isBigClash ? 'lightning_arc' : 'shock_dome',
              life: isUltClash ? 0.44 : isBigClash ? 0.38 : 0.24,
              maxLife: isUltClash ? 0.44 : isBigClash ? 0.38 : 0.24,
              angle: Math.random() * Math.PI * 2,
              isClash: isBigClash,
            });
            sim.particles.push({
              x: mx,
              y: my,
              radius: isBigClash ? 26 : 14,
              color: '#FDE047',
              life: 0.26,
              maxLife: 0.26,
            });
            if (isBigClash) {
              const burstCount = isUltClash ? 8 : 5;
              for (let k = 0; k < burstCount; k += 1) {
                const ang = (k / burstCount) * Math.PI * 2 + Math.random() * 0.4;
                const dist = (isUltClash ? 22 : 16) + Math.random() * 14;
                sim.particles.push({
                  x: mx + Math.cos(ang) * dist,
                  y: my + Math.sin(ang) * dist,
                  radius: 10 + Math.random() * 6,
                  color: k % 3 === 0 ? clashColorA : k % 3 === 1 ? clashColorB : '#FDE047',
                  life: 0.24 + Math.random() * 0.14,
                  maxLife: 0.38,
                });
              }
              matchStatsRef.current.clashes += 1;
              sim.hitstopTimer = Math.max(sim.hitstopTimer, isUltClash ? 0.056 : 0.036);
              sim.shakeTimer = Math.max(sim.shakeTimer, isUltClash ? 0.32 : 0.22);
              slowMoRef.current = {
                timer: isUltClash ? 0.68 : 0.42,
                max: isUltClash ? 0.68 : 0.42,
                minScale: isUltClash ? 0.26 : 0.42,
                kind: 'clash',
                x: mx,
                y: my,
              };
              triggerCinemaFlash('clash', isUltClash ? 340 : 220);
              sim.floats.push({
                x: mx,
                y: my - 20,
                text: '¡CHOQUE!',
                color: '#FDE047',
                life: 0.72,
                vy: -40,
              });
              setImpactFrameKey((k) => k + 1);
              if (impactTimerRef.current) window.clearTimeout(impactTimerRef.current);
              impactTimerRef.current = window.setTimeout(() => setImpactFrameKey(0), 110);
            }
            if (a.action === 'ultimate' && b.action !== 'ultimate') {
              cancelledIdx.add(j);
            } else if (b.action === 'ultimate' && a.action !== 'ultimate') {
              cancelledIdx.add(i);
              break;
            } else {
              cancelledIdx.add(i);
              cancelledIdx.add(j);
              break;
            }
          }
        }
      }

      const nextProj: ActiveProjectile[] = [];
      const syncProjectiles: SyncProjectileInput[] = [];
      for (let idx = 0; idx < movedProj.length; idx += 1) {
        if (cancelledIdx.has(idx)) continue;
        const p = movedProj[idx];

        // Hit check (attacker reports hits with projectileId for server validation)
        if (p.fromMe && fighting && Math.hypot(p.x - sim.oppX, p.y - sim.oppY) <= p.radius + 18) {
          callbacksRef.current.onReportHit?.(m.matchId, p.action, p.id);
          sim.particles.push({
            x: p.x,
            y: p.y,
            radius: 12,
            color: sim.oppDashing ? '#7DD3FC' : p.color,
            life: 0.22,
            maxLife: 0.22,
          });
          continue;
        }
        // Immediate local feedback when an incoming projectile reaches me (respects Esquiva!)
        if (!p.fromMe && Math.hypot(p.x - sim.meX, p.y - sim.meY) <= p.radius + 16) {
          if (sim.meDashTimer > 0) {
            sim.particles.push({
              x: p.x,
              y: p.y,
              radius: 16,
              color: '#7DD3FC',
              life: 0.24,
              maxLife: 0.24,
            });
          } else {
            sim.meHitFlash = Math.max(sim.meHitFlash, 0.12);
            sim.particles.push({
              x: p.x,
              y: p.y,
              radius: 12,
              color: p.color,
              life: 0.22,
              maxLife: 0.22,
            });
          }
          continue;
        }

        nextProj.push(p);
        syncProjectiles.push({
          fromPlayer: p.fromMe,
          x: p.x,
          y: p.y,
          vx: p.vx,
          vy: p.vy,
          radius: p.radius,
          style:
            p.style ||
            (p.action === 'ultimate'
              ? 'ki_beam'
              : p.action === 'special'
                ? 'flame_arc'
                : 'meteor_orb'),
          color: p.color,
          coreColor: p.coreColor || '#FFFFFF',
          attackTier: p.action === 'ultimate' ? 3 : p.action === 'special' ? 2 : 1,
          visualPattern: p.visualPattern,
          isGenkidama: p.isGenkidama,
        });
      }
      sim.projectiles = nextProj;

      // Sky Boost Drops rendered cleanly as glowing falling/floating orbs with subtle landing ring
      const berries: SyncBerryInput[] = [];
      let dropIdx = 1;
      for (const drop of sim.localDrops.values()) {
        if (drop.expiresAt <= now) continue;
        const meta = BOOST_VISUAL_META[drop.kind];
        if (now < drop.landsAt) {
          const totalFall = Math.max(1, drop.landsAt - drop.dropStartedAt);
          const pct = Math.min(1, (now - drop.dropStartedAt) / totalFall);
          berries.push({
            id: dropIdx++,
            x: drop.x,
            y: drop.y,
            z: (1 - pct) * 130 + 6,
            color: meta.color,
            glowColor: meta.glow,
            absorbedScale: 1.25 + pct * 0.35,
          });
          // Subtle compact ground marker at exact landing point (never oversized)
          sim.particles.push({
            x: drop.x,
            y: drop.y,
            radius: 14 + pct * 6,
            color: meta.color,
            life: 0.08,
            maxLife: 0.08,
          });
        } else {
          berries.push({
            id: dropIdx++,
            x: drop.x,
            y: drop.y,
            z: 6 + Math.sin(sim.animTime * 4.5 + dropIdx) * 3,
            color: meta.color,
            glowColor: meta.glow,
            magnetic: Math.hypot(sim.meX - drop.x, sim.meY - drop.y) < 75,
            absorbedScale: 1.45,
          });
        }
      }

      // No shrinking safe-zone ring — replaced by Golpe Decisivo (full arena stays playable!)
      const safeZone = null;

      // Advance falling 3D Meteorite boosts & trigger dramatic explosion on touchdown
      if (sim.meteorStrikes.length > 0) {
        const remainingMeteors: SyncHazardInput[] = [];
        for (const ms of sim.meteorStrikes) {
          const nextTimer = ms.timer - rawDt;
          if (nextTimer <= 0) {
            sim.impacts.push({
              x: ms.x,
              y: ms.y,
              radius: 68,
              color: '#F97316',
              coreColor: '#FEF08A',
              kind: 'flame_pillar',
              life: 0.62,
              maxLife: 0.62,
              angle: 0,
            });
            sim.impacts.push({
              x: ms.x,
              y: ms.y,
              radius: 56,
              color: '#EF4444',
              coreColor: '#FFFFFF',
              kind: 'dragon_flare',
              life: 0.44,
              maxLife: 0.44,
              angle: Math.random() * Math.PI * 2,
            });
            for (let k = 0; k < 10; k += 1) {
              const ang = (k / 10) * Math.PI * 2 + Math.random() * 0.4;
              sim.particles.push({
                x: ms.x + Math.cos(ang) * (10 + Math.random() * 24),
                y: ms.y + Math.sin(ang) * (10 + Math.random() * 24),
                radius: 8 + Math.random() * 8,
                color: k % 2 === 0 ? '#F97316' : '#FEF08A',
                life: 0.42,
                maxLife: 0.42,
              });
            }
            sim.shakeTimer = Math.max(sim.shakeTimer, 0.34);
            setFinisherFlashKey((k) => k + 1);
            if (soundEnabled) playTechniqueCombatSound({ slot: 'ultimate' });
          } else {
            remainingMeteors.push({ ...ms, timer: nextTimer });
          }
        }
        sim.meteorStrikes = remainingMeteors;
      }

      // Decay particles, floats, impacts, active anime beams & swirling auras
      sim.particles = sim.particles
        .map((pt) => ({ ...pt, life: pt.life - dt }))
        .filter((pt) => pt.life > 0);
      sim.floats = sim.floats
        .map((fl) => ({ ...fl, y: fl.y + (fl.vy || -28) * dt, life: fl.life - dt }))
        .filter((fl) => fl.life > 0);
      sim.impacts = sim.impacts
        .map((im) => ({ ...im, life: im.life - dt }))
        .filter((im) => im.life > 0);
      sim.beams = sim.beams
        .map((bm) => {
          const cx = bm.casterSide === 'me' ? sim.meX : sim.oppX;
          const cy = bm.casterSide === 'me' ? sim.meY : sim.oppY;
          return {
            ...bm,
            x: cx + Math.cos(bm.angle) * 20,
            y: cy + Math.sin(bm.angle) * 20,
            life: bm.life - dt,
          };
        })
        .filter((bm) => bm.life > 0);
      sim.techAuras = sim.techAuras
        .map((au) => ({ ...au, life: au.life - dt }))
        .filter((au) => au.life > 0);

      // Subtle directional aim/heading indicator toward the rival (dims when blocked by a pillar!)
      const aimToOpp = oppF ? Math.atan2(sim.oppY - sim.meY, sim.oppX - sim.meX) : sim.meFacing;
      const castProg = sim.pendingCast
        ? 1 - Math.max(0, sim.pendingCast.timer / Math.max(0.01, sim.pendingCast.maxTimer))
        : 0;
      const lineBlocked =
        fighting && oppF
          ? m.obstacles.some((o) =>
              segmentIntersectsRect(sim.meX, sim.meY, sim.oppX, sim.oppY, o)
            )
          : false;
      const aimGuide =
        fighting && oppF
          ? {
              x: sim.meX,
              y: sim.meY,
              angle: aimToOpp,
              length: sim.pendingCast
                ? sim.pendingCast.action === 'ultimate'
                  ? 135 + castProg * 45
                  : sim.pendingCast.action === 'special'
                    ? 98 + castProg * 28
                    : 64
                : 54,
              color: lineBlocked
                ? '#94A3B8'
                : sim.pendingCast
                  ? sim.pendingCast.action === 'ultimate'
                    ? '#FACC15'
                    : sim.pendingCast.action === 'special'
                      ? '#FB7185'
                      : '#38BDF8'
                  : (myF?.ki || 0) >= 100
                    ? '#FACC15'
                    : '#38BDF8',
              opacity: lineBlocked
                ? 0.28
                : sim.pendingCast
                  ? 0.72 + castProg * 0.25
                  : 0.44,
            }
          : null;

      // Push 3D frame directly into Three.js controller
      const roundOver = m.status === 'round_end' || m.status === 'finished';
      const winnerName = m.status === 'finished' ? m.winner : m.roundWinner;
      const meRoundPose: 'none' | 'victory' | 'defeat' = roundOver && winnerName
        ? winnerName === currentUser.username
          ? 'victory'
          : 'defeat'
        : 'none';
      const oppRoundPose: 'none' | 'victory' | 'defeat' = roundOver && winnerName
        ? winnerName === currentUser.username
          ? 'defeat'
          : 'victory'
        : 'none';
      const pendingTech = sim.pendingCast
        ? resolveDuelCharacterTech(myF?.charId || currentUser.charId, sim.pendingCast.action)
        : null;
      const meCastPose: TechPoseId | undefined = pendingTech
        ? pendingTech.poseId
        : sim.meAtkTimer > 0.03
          ? sim.meLastCastPose
          : undefined;
      const meCastPhase: 'none' | 'windup' | 'release' = pendingTech
        ? 'windup'
        : sim.meAtkTimer > 0.03 && sim.meLastCastPose
          ? 'release'
          : 'none';
      const meCastProgress = pendingTech
        ? castProg
        : sim.meAtkTimer > 0.03
          ? 1 - Math.max(0, Math.min(1, sim.meAtkTimer / Math.max(0.08, sim.meLastCastMaxAtk)))
          : 0;
      const meCastColor = pendingTech
        ? pendingTech.accentColor
        : sim.meAtkTimer > 0.03 && sim.meLastCastPose
          ? sim.meLastCastColor
          : myF && myF.furyUntil > now
            ? '#FB7185'
            : myF?.auraColor;
      const meCastTier: 0 | 1 | 2 | 3 = pendingTech
        ? sim.pendingCast?.action === 'ultimate'
          ? 3
          : sim.pendingCast?.action === 'special'
            ? 2
            : 1
        : sim.meAtkTimer > 0.03
          ? sim.meLastCastTier || 1
          : 0;

      try {
        domRegistryRef.current.syncThreeFrame?.({
        animTime: sim.animTime,
        shakeTimer: sim.shakeTimer,
        justDodgeFlashTimer: sim.meJustDodgeTimer,
        portalOpen: false,
        player: {
          x: sim.meX,
          y: sim.meY,
          vx: sim.meVx,
          vy: sim.meVy,
          facingAngle: sim.meFacing,
          walkPhase: sim.meWalkPhase,
          isMoving: Math.hypot(sim.meVx, sim.meVy) > 12,
          attackAnimTimer: sim.meAtkTimer,
          hitFlashTimer: sim.meHitFlash,
          staggerTimer: sim.meStaggerTimer,
          hitFromAngle: sim.meHitFromAngle,
          lookAngle: oppF ? aimToOpp : undefined,
          roundPose: meRoundPose,
          invulnTimer: sim.meDashTimer > 0 ? 0.2 : 0,
          dashTimer: sim.meDashTimer,
          isJustDodging: sim.meJustDodgeTimer > 0.14,
          isGuarding: sim.meGuardTimer > 0.02,
          hp: myF?.hp ?? 100,
          maxHp: myF?.maxHp ?? 100,
          shieldCharges: myF?.shieldCharges ?? 0,
          isChargingKi:
            sim.meChargingKi ||
            (m.status === 'countdown' &&
              m.roundNumber === 1 &&
              (faceOffShotRef.current === 'player' || faceOffShotRef.current === 'both')),
          techPoseId: meCastPose,
          techCastPhase: meCastPhase,
          techCastProgress: meCastProgress,
          attackTier: meCastTier,
          awakeningActive: Boolean(myF && myF.furyUntil > now),
          techAccentColor: meCastColor,
          victoryPoseOverride: activeVictoryHoldOverrideRef.current,
        },
        pet: callbacksRef.current.equippedPet
          ? {
              x: sim.mePetX,
              y: sim.mePetY,
              angle: sim.mePetAngle,
              facingAngle: Math.atan2(sim.oppY - sim.mePetY, sim.oppX - sim.mePetX),
              castFlashTimer: sim.mePetCastFlash,
              shockwaveTimer: 0,
              shockwaveX: 0,
              shockwaveY: 0,
            }
          : null,
        enemies: oppF
          ? ([
              {
                id: 999,
                x: sim.oppX,
                y: sim.oppY,
                vx: sim.oppVx,
                vy: sim.oppVy,
                radius: PLAYER_RADIUS + 1,
                hp: oppF.hp,
                maxHp: oppF.maxHp,
                facingAngle: sim.oppFacing,
                walkPhase: sim.oppWalkPhase,
                attackAnimTimer: sim.oppAtkTimer,
                hitFlashTimer: sim.oppHitFlash,
                staggerTimer: sim.oppStaggerTimer,
                isGuarding: sim.oppGuardTimer > 0.02,
                isDashing: sim.oppDashing,
                isChargingKi:
                  (fighting && now < sim.oppChargingKiUntil) ||
                  (m.status === 'countdown' &&
                    m.roundNumber === 1 &&
                    (faceOffShotRef.current === 'rival' || faceOffShotRef.current === 'both')),
                attackTier: sim.oppAtkTimer > 0.02 ? sim.oppAttackTier : 0,
                techPoseId: sim.oppAtkTimer > 0.03 ? sim.oppTechPoseId : undefined,
                techCastPhase:
                  sim.oppAtkTimer > 0.03 && sim.oppTechPoseId ? 'release' : 'none',
                techCastProgress:
                  sim.oppAtkTimer > 0.03
                    ? 1 - Math.max(0, Math.min(1, sim.oppAtkTimer / Math.max(0.08, sim.oppLastCastMaxAtk)))
                    : 0,
                techAccentColor: sim.oppTechAccentColor,
                hitFromAngle: sim.oppHitFromAngle,
                lookAngle: Math.atan2(sim.meY - sim.oppY, sim.meX - sim.oppX),
                roundPose: oppRoundPose,
                isBoss: false,
                isElite: oppF.furyUntil > now,
                bossPhase2: Boolean(oppF.furyUntil > now),
                telegraphKind: sim.oppTelegraphKind,
                telegraphTimer: sim.oppTelegraphTimer,
                telegraphMax: sim.oppTelegraphMax,
                targetX: sim.oppTelegraphTargetX,
                targetY: sim.oppTelegraphTargetY,
                aoePoints:
                  sim.oppTelegraphKind === 'aoe_blast'
                    ? [{ x: sim.oppX, y: sim.oppY, r: 42 }]
                    : [],
                telegraphColor: sim.oppTelegraphColor,
              },
              ...(oppF.petId
                ? [
                    {
                      id: 998,
                      x: sim.oppPetX,
                      y: sim.oppPetY,
                      vx: 0,
                      vy: 0,
                      radius: 10,
                      hp: 100,
                      maxHp: 100,
                      facingAngle: Math.atan2(sim.meY - sim.oppPetY, sim.meX - sim.oppPetX),
                      walkPhase: sim.animTime * 4,
                      attackAnimTimer: sim.oppPetCastFlash,
                      hitFlashTimer: sim.oppPetCastFlash > 0 ? 0.14 : 0,
                      isBoss: false,
                      isElite: false,
                      isEnemyPet: true,
                      bossPhase2: false,
                      telegraphKind: 'none' as const,
                      telegraphTimer: 0,
                      telegraphMax: 1,
                      targetX: sim.meX,
                      targetY: sim.meY,
                      aoePoints: [],
                      telegraphColor: '#38BDF8',
                    },
                  ]
                : []),
            ] as SyncEnemyInput[])
          : [],
        projectiles: syncProjectiles,
        playerBeams: sim.beams,
        techAuras: sim.techAuras,
        techImpacts: sim.impacts,
        meteorStrikes: sim.meteorStrikes,
        safeZone,
        aimGuide,
        particles: sim.particles,
        floats: sim.floats,
        berries,
        lockTargetId: oppF ? 999 : null,
        cinemaFocus: (() => {
          const isFaceOffActive =
            m.status === 'countdown' &&
            m.roundNumber === 1 &&
            Boolean(oppF) &&
            faceOffSkippedMatchRef.current !== m.matchId &&
            !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
          if (!isFaceOffActive || cinemaFocus) {
            if (faceOffShotRef.current !== 'none') {
              faceOffShotRef.current = 'none';
              setFaceOffShot('none');
            }
            return cinemaFocus;
          }
          const totalMs = m.matchId.startsWith('bot_') ? BOT_COUNTDOWN_MS : 2400;
          const elapsed = Math.max(0, totalMs - Math.max(0, (m.phaseEndsAt ?? now) - now));
          const u = Math.max(0, Math.min(1, elapsed / Math.max(600, totalMs)));
          let nextShot: 'player' | 'rival' | 'both' | 'pull' = 'player';
          let shotProg = 0;
          if (u < 0.32) {
            nextShot = 'player';
            shotProg = u / 0.32;
          } else if (u < 0.64) {
            nextShot = 'rival';
            shotProg = (u - 0.32) / 0.32;
          } else if (u < 0.86) {
            nextShot = 'both';
            shotProg = (u - 0.64) / 0.22;
          } else {
            nextShot = 'pull';
            shotProg = (u - 0.86) / 0.14;
          }
          if (faceOffShotRef.current !== nextShot) {
            faceOffShotRef.current = nextShot;
            setFaceOffShot(nextShot);
          }
          return {
            kind:
              nextShot === 'player'
                ? 'faceoff_player'
                : nextShot === 'rival'
                  ? 'faceoff_rival'
                  : nextShot === 'both'
                    ? 'faceoff_both'
                    : 'faceoff_pull',
            x: sim.meX,
            y: sim.meY,
            oppX: sim.oppX,
            oppY: sim.oppY,
            pFacing: sim.meFacing,
            oFacing: sim.oppFacing,
            progress: shotProg,
            strength: 1,
          };
        })(),
        hudOverlay: {
          playerHpFill: domRegistryRef.current.playerHpFill,
          playerBarWrap: domRegistryRef.current.playerBarWrap,
          enemyBars: domRegistryRef.current.enemyBars,
          floatLayer: domRegistryRef.current.floatLayer,
          hurtVignette: domRegistryRef.current.hurtVignette,
          lowHpVignette: domRegistryRef.current.lowHpVignette,
          lowHpSplatter: domRegistryRef.current.lowHpSplatter,
        },
        });
        if (m.status === 'fighting' || m.status === 'round_end') {
          replayRecorderRef.current?.capture(domRegistryRef.current.getCanvas?.() ?? null);
        }
      } catch {
        // Keep the 60fps loop alive if a transient frame sync error occurs
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeMatchLoopKey, currentUser.username]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  // Stable memoized 3D metadata so ChibiArenaStage NEVER destroys/rebuilds rigs every 100ms
  const meMatchFighter = duel3dState?.fighters[currentUser.username];
  const oppMatchName = duel3dState?.playerOrder.find((n) => n !== currentUser.username);
  const oppMatchFighter = oppMatchName ? duel3dState?.fighters[oppMatchName] : undefined;

  const myChar = useMemo(
    () => getCharacterById(meMatchFighter?.charId || currentUser.charId),
    [meMatchFighter?.charId, currentUser.charId]
  );
  const oppChar = useMemo(
    () => getCharacterById(oppMatchFighter?.charId || myChar.id),
    [oppMatchFighter?.charId, myChar.id]
  );
  const myProfile = useMemo(
    () => getChibiVisualProfile(myChar.id, myStage.stageName),
    [myChar.id, myStage.stageName]
  );
  const oppProfile = useMemo(
    () => getChibiVisualProfile(oppChar.id, oppMatchFighter?.stageName),
    [oppChar.id, oppMatchFighter?.stageName]
  );
  const oppPetDef = useMemo(
    () => (oppMatchFighter?.petId ? getMiniPetById(oppMatchFighter.petId) : null),
    [oppMatchFighter?.petId]
  );

  const playerMeta = useMemo(
    () => ({
      charId: myChar.id,
      name: currentUser.username,
      stageName: myStage.stageName,
      stageIndex: myStage.stageIndex,
      effectiveLevel: myStage.effectiveLevel,
      profile: myProfile,
      radius: PLAYER_RADIUS,
      levelLabel: `Nv.${myStage.effectiveLevel}`,
      hpPct: 100,
      shieldCharges: 0,
      equippedAccessories,
    }),
    [
      myChar.id,
      currentUser.username,
      myStage.stageName,
      myStage.stageIndex,
      myStage.effectiveLevel,
      myProfile,
      equippedAccessories,
    ]
  );

  const oppStageIndex = useMemo(() => {
    if (!oppMatchFighter?.stageName) return 0;
    const target = oppMatchFighter.stageName.toLowerCase();
    const idx = oppChar.stages.findIndex((s) => s.phase.toLowerCase() === target);
    return idx >= 0 ? idx : 0;
  }, [oppChar.stages, oppMatchFighter?.stageName]);

  const enemySnapshots: ArenaFighterSnapshot[] = useMemo(() => {
    if (!oppMatchFighter) return [];
    const list: ArenaFighterSnapshot[] = [
      {
        id: 999,
        charId: oppMatchFighter.charId,
        name: oppMatchFighter.username,
        stageName: oppMatchFighter.stageName,
        stageIndex: oppStageIndex,
        effectiveLevel: oppMatchFighter.level,
        profile: oppProfile,
        radius: PLAYER_RADIUS + 1,
        levelDisplay: `Nv.${oppMatchFighter.level}`,
        hpPct: 100,
        x: oppMatchFighter.x,
        y: oppMatchFighter.y,
        isBoss: false,
        isElite: false,
        bossPhase2: false,
      },
    ];
    if (oppPetDef) {
      list.push({
        id: 998,
        charId: oppMatchFighter.charId,
        name: oppPetDef.name,
        stageName: 'Mascota',
        stageIndex: oppStageIndex,
        effectiveLevel: oppMatchFighter.level,
        profile: oppProfile,
        radius: 10,
        levelDisplay: '🐾',
        hpPct: 100,
        x: oppMatchFighter.petX,
        y: oppMatchFighter.petY,
        isBoss: false,
        isElite: false,
        isEnemyPet: true,
        enemyPetDef: oppPetDef,
        enemyPetRole: 'harasser',
        bossPhase2: false,
      });
    }
    return list;
  }, [
    oppMatchFighter?.username,
    oppMatchFighter?.charId,
    oppMatchFighter?.stageName,
    oppMatchFighter?.level,
    oppStageIndex,
    oppProfile,
    oppPetDef,
  ]);

  // === ACTIVE MATCH VIEW ===
  if (duel3dState) {
    const me = meMatchFighter;
    const oppName = oppMatchName;
    const opp = oppMatchFighter;
    const myHpPct = me ? Math.max(0, Math.round((me.hp / Math.max(1, me.maxHp)) * 100)) : 100;
    const oppHpPct = opp ? Math.max(0, Math.round((opp.hp / Math.max(1, opp.maxHp)) * 100)) : 100;
    const remainingSec =
      duel3dState.status === 'fighting'
        ? Math.max(0, Math.ceil((duel3dState.roundEndsAt - nowMs) / 1000))
        : duel3dState.status === 'countdown'
          ? Math.max(1, Math.ceil(((duel3dState.phaseEndsAt || nowMs) - nowMs) / 1000))
          : 0;
    const urgentClock = duel3dState.status === 'fighting' && remainingSec <= 10;
    const myScore = duel3dState.scores[currentUser.username] || 0;
    const oppScore = oppName ? duel3dState.scores[oppName] || 0 : 0;

    const activeDrops = duel3dState.skyDrops.filter(
      (d) => !d.claimedBy && d.expiresAt > nowMs
    );
    const myZeni = duel3dState.zeniRewarded?.[currentUser.username] ?? 0;
    const rematchRequested = (duel3dState.rematchRequestedBy || []).includes(
      currentUser.username
    );

    const myKi = Math.max(0, Math.min(100, Math.round(me?.ki || 0)));
    const shotBusy = cds.shot > 0;
    const shotCdPct =
      cds.shot > 0 && cds.shotMax > 0
        ? Math.max(0, Math.min(100, (1 - cds.shot / cds.shotMax) * 100))
        : 100;
    const specNoKi = myKi < 35;
    const specReady = !specNoKi && cds.special <= 0;
    const specRingPct =
      cds.special > 0 && cds.specialMax > 0
        ? Math.max(0, Math.min(100, (1 - cds.special / cds.specialMax) * 100))
        : Math.max(0, Math.min(100, (myKi / 35) * 100));
    const ultNoKi = myKi < 100;
    const ultReady = !ultNoKi && cds.ultimate <= 0;
    const ultRingPct =
      cds.ultimate > 0 && cds.ultimateMax > 0
        ? Math.max(0, Math.min(100, (1 - cds.ultimate / cds.ultimateMax) * 100))
        : myKi;
    const dashBusy = cds.dash > 0;
    const dashReadyPct =
      cds.dash > 0 && cds.dashMax > 0
        ? Math.max(0, Math.min(100, (1 - cds.dash / cds.dashMax) * 100))
        : 100;

    const duelOverlay = (
      <section
        ref={fullscreenRootRef}
        className="fixed inset-0 z-[99999] h-[100dvh] w-screen overflow-hidden bg-[#04060D] select-none touch-none"
        style={{ position: 'fixed', inset: 0, width: '100vw', height: '100dvh', zIndex: 99999 }}
      >
        {/* Fullscreen 9:16 Adaptive Real Three.js 3D Arena — occupies 100% of every viewport */}
        <div
          className={`relative w-full h-full overflow-hidden ${
            stormPulse
              ? 'shadow-[inset_0_0_28px_rgba(244,63,94,0.45)]'
              : ''
          }`}
        >
          <ChibiArenaStage
            arenaW={ARENA_W}
            arenaH={ARENA_H}
            wallPad={WALL_PAD}
            wallTop={WALL_TOP}
            theme={arenaTheme}
            obstacles={arenaObstacles}
            portalOpen={false}
            mode="salas"
            roomNumber={duel3dState.roundNumber}
            waveKey={duel3dState.roundNumber}
            isBossRoom={false}
            milestoneFlashKey={milestoneFlashKey}
            finisherFlashKey={finisherFlashKey}
            finisherIsBoss={false}
            playerMeta={playerMeta}
            enemies={enemySnapshots}
            equippedPet={equippedPet}
            weather={duel3dState.suddenDeath ? 'storm' : activeArenaOpt.weather}
            isPvpDuel
            dojoTheme={activeDojoTheme}
            domRegistryRef={domRegistryRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />

          {/* Compact Floating Top VS Scoreboard (safe-area aware, no backdrop-filter over WebGL) */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="pointer-events-auto absolute top-0 left-0 right-0 z-30"
            style={{
              paddingTop: 'max(8px, env(safe-area-inset-top))',
              paddingLeft: 'max(8px, env(safe-area-inset-left))',
              paddingRight: 'max(8px, env(safe-area-inset-right))',
            }}
          >
            <div
              className={`mx-auto max-w-2xl rounded-xl border px-2.5 py-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.55)] transition ${
                duel3dState.suddenDeath
                  ? 'bg-[#170A20]/88 border-rose-400/75 shadow-[0_0_18px_rgba(244,63,94,0.28)]'
                  : 'bg-[#070B14]/84 border-white/15'
              }`}
            >
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            {/* Player */}
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center justify-between gap-1 text-[10.5px] font-black text-white">
                <span className="truncate">{currentUser.username}</span>
                <span className="text-emerald-300 tabular-nums">{myHpPct}%</span>
              </div>
              <div className="h-2 rounded-full bg-[#111827] overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-150"
                  style={{ width: `${myHpPct}%` }}
                />
              </div>
              <div className="flex items-center gap-1 text-[9px] font-black leading-none">
                <span className="text-amber-300 tabular-nums">
                  ⚡{Math.round(me?.ki || 0)}%
                </span>
                {[0, 1].map((pip) => (
                  <span
                    key={`mp_${pip}`}
                    className={`w-2 h-2 rounded-full border ${
                      pip < myScore
                        ? 'bg-emerald-400 border-emerald-200'
                        : 'bg-[#0E1525] border-slate-600'
                    }`}
                  />
                ))}
                {(me?.shieldCharges || 0) > 0 && (
                  <span className="text-sky-300">🛡️{me?.shieldCharges}</span>
                )}
                {me && me.furyUntil > nowMs && (
                  <span className="text-rose-300">🔥</span>
                )}
                {me && me.hasteUntil > nowMs && (
                  <span className="text-purple-300">💨</span>
                )}
              </div>
            </div>

            {/* Live Center Clock */}
            <div className="px-2 py-0.5 rounded-lg bg-[#05080F] border border-white/15 text-center min-w-[56px]">
              <div className="text-[7.5px] font-black uppercase tracking-wider text-slate-400 leading-none">
                R{duel3dState.roundNumber}
              </div>
              <div
                className={`text-base font-black leading-tight tabular-nums ${
                  urgentClock
                    ? 'text-rose-400 animate-pulse'
                    : duel3dState.suddenDeath
                      ? 'text-sky-300'
                      : 'text-white'
                }`}
              >
                {duel3dState.status === 'countdown'
                  ? remainingSec
                  : duel3dState.status === 'fighting'
                    ? remainingSec <= 0
                      ? 'KO'
                      : `${remainingSec}s`
                    : '—'}
              </div>
              {duel3dState.suddenDeath && (
                <div className="text-[7.5px] font-black text-amber-300 uppercase leading-none">
                  {remainingSec <= 0 ? '1 GOLPE' : '×1.75'}
                </div>
              )}
            </div>

            {/* Opponent */}
            <div className="min-w-0 space-y-0.5 text-right">
              <div className="flex items-center justify-between gap-1 text-[10.5px] font-black text-white">
                <span className="text-rose-300 tabular-nums">{oppHpPct}%</span>
                <span className="truncate">{opp?.username || 'Rival'}</span>
              </div>
              <div
                className={`h-2 rounded-full bg-[#111827] overflow-hidden border transition ${
                  (opp?.ki || 0) >= 100
                    ? 'border-amber-400 shadow-[0_0_10px_rgba(250,204,21,0.55)]'
                    : 'border-white/10'
                }`}
              >
                <div
                  className="h-full ml-auto bg-gradient-to-l from-rose-500 to-orange-400 transition-all duration-150"
                  style={{ width: `${oppHpPct}%` }}
                />
              </div>
              <div className="flex items-center justify-end gap-1 text-[9px] font-black leading-none">
                {oppChargingKi && (
                  <span className="px-1 py-0.5 rounded bg-sky-500/20 border border-sky-400/70 text-sky-200 animate-pulse text-[8px] leading-none">
                    ⚡ Cargando
                  </span>
                )}
                {(opp?.ki || 0) >= 100 && (
                  <span className="px-1 py-0.5 rounded bg-amber-400/20 border border-amber-400/70 text-amber-300 animate-pulse text-[8px] leading-none">
                    ¡ULTI!
                  </span>
                )}
                {oppPetDef && <span title={oppPetDef.name}>🐾</span>}
                {(opp?.shieldCharges || 0) > 0 && (
                  <span className="text-sky-300">🛡️{opp?.shieldCharges}</span>
                )}
                {opp && opp.furyUntil > nowMs && (
                  <span className="text-rose-300">🔥</span>
                )}
                {[0, 1].map((pip) => (
                  <span
                    key={`op_${pip}`}
                    className={`w-2 h-2 rounded-full border ${
                      pip < oppScore
                        ? 'bg-rose-400 border-rose-200'
                        : 'bg-[#0E1525] border-slate-600'
                    }`}
                  />
                ))}
                <span className="text-amber-300 tabular-nums">
                  {Math.round(opp?.ki || 0)}%⚡
                </span>
              </div>
            </div>
          </div>

          {/* Slim Status / Boost Strip */}
          <div className="mt-1 flex items-center justify-between gap-1.5 text-[9.5px]">
            <span
              className={`font-black truncate ${
                stormPulse
                  ? 'text-amber-300 animate-pulse'
                  : duel3dState.suddenDeath
                    ? 'text-rose-200'
                    : 'text-amber-200'
              }`}
            >
              {stormPulse
                ? '⚔️ ¡1 GOLPE GANA! Conecta el golpe decisivo'
                : duel3dState.suddenDeath
                  ? '⚔️ Golpe Decisivo · Sin curación · Daño ×1.75'
                  : bannerText || '¡Toma los orbes de boost!'}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {activeDrops.slice(0, 2).map((d) => (
                <span
                  key={d.id}
                  className="px-1 py-0.5 rounded bg-[#05080F] border text-[8.5px] font-black leading-none"
                  style={{
                    borderColor: `${BOOST_VISUAL_META[d.kind].color}66`,
                    color: BOOST_VISUAL_META[d.kind].color,
                  }}
                >
                  {BOOST_VISUAL_META[d.kind].icon} {nowMs < d.landsAt ? 'cae' : '¡YA!'}
                </span>
              ))}
              {duel3dState.status !== 'finished' && (
                <>
                  <button
                    type="button"
                    aria-label={isNativeFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                    onClick={handleToggleFullscreen}
                    className="w-5 h-5 rounded-md bg-[#0C1220] border border-[#2C3A52] hover:border-teal-400 text-slate-300 flex items-center justify-center"
                  >
                    {isNativeFullscreen ? (
                      <Minimize2 className="w-2.5 h-2.5" />
                    ) : (
                      <Maximize2 className="w-2.5 h-2.5" />
                    )}
                  </button>
                  <HudSettingsButton
                    compact
                    showCameraSlider={false}
                    className="w-5 h-5 rounded-md bg-[#0C1220] border border-[#2C3A52] hover:border-teal-400 text-slate-300 flex items-center justify-center"
                  />
                  <button
                    type="button"
                    onClick={() => effectiveOnForfeit(duel3dState.matchId)}
                    className="px-1.5 py-0.5 rounded-md bg-[#1A1014] border border-rose-500/40 text-rose-300 font-bold inline-flex items-center gap-0.5 leading-none"
                  >
                    <LogOut className="w-2.5 h-2.5" />
                    Salir
                  </button>
                </>
              )}
            </div>
          </div>
            </div>
          </div>

          <MangaSpeedLinesOverlay triggerKey={speedLinesKey} color={duel3dState.suddenDeath ? '#38BDF8' : '#FACC15'} />

          {/* Subtle ultra-fast impact edge pulse on heavy hits (never blinds screen) */}
          {impactFrameKey > 0 && (
            <div
              key={`imp_${impactFrameKey}`}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30"
              style={{
                boxShadow: 'inset 0 0 60px rgba(255,255,255,0.45)',
              }}
            />
          )}

          {/* Brief K.O. / Clash cinematic impact flash */}
          {cinemaFlash && (
            <div
              key={`cflash_${cinemaFlash.key}`}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-300"
              style={{
                background:
                  cinemaFlash.kind === 'ko'
                    ? 'radial-gradient(circle at center, rgba(255,255,255,0.38) 0%, rgba(250,204,21,0.22) 38%, rgba(239,68,68,0.18) 100%)'
                    : 'radial-gradient(circle at center, rgba(255,255,255,0.32) 0%, rgba(56,189,248,0.24) 42%, rgba(249,115,22,0.16) 100%)',
                boxShadow:
                  cinemaFlash.kind === 'ko'
                    ? 'inset 0 0 90px rgba(250,204,21,0.55)'
                    : 'inset 0 0 75px rgba(56,189,248,0.48)',
              }}
            />
          )}

          {/* Anime Cut-in: Dramatic diagonal slash banner for ULTIMATE, compact corner callout for ESPECIAL */}
          {cutIn &&
            (cutIn.isUlt ? (
              <div
                key={`cutin_ult_${cutIn.key}`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 z-30 flex items-center justify-center overflow-hidden"
                style={{ top: '24%' }}
              >
                <div
                  className="af-ult-cutin relative flex w-[108%] max-w-2xl items-center justify-between gap-3 border-y-[3px] border-[#05070D] px-6 py-2.5 shadow-[0_12px_28px_rgba(0,0,0,0.72)]"
                  style={{
                    background: `linear-gradient(105deg, rgba(6,8,15,0.96) 0%, ${cutIn.accentColor}DC 46%, rgba(8,11,20,0.96) 100%)`,
                  }}
                >
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                    style={{ background: 'linear-gradient(90deg, transparent, #FFFFFF, transparent)' }}
                  />
                  <div className="relative z-10 min-w-0">
                    <div
                      className="text-[10px] font-black uppercase tracking-[0.28em] text-[#FEF08A] leading-none"
                      style={{ textShadow: '0 2px 4px rgba(0,0,0,0.9)' }}
                    >
                      ⚡ DEFINITIVA
                    </div>
                    <div
                      className="truncate text-lg sm:text-2xl font-black italic uppercase tracking-tight text-white leading-tight mt-0.5"
                      style={{ textShadow: '0 2px 6px rgba(0,0,0,0.95)' }}
                    >
                      {cutIn.techName}
                    </div>
                  </div>
                  {CHARACTER_IMAGES[cutIn.charId] && (
                    <div
                      className="relative z-10 h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-lg border-2 border-white bg-[#070A12]"
                      style={{ boxShadow: `0 0 18px ${cutIn.accentColor}` }}
                    >
                      <img
                        src={CHARACTER_IMAGES[cutIn.charId]}
                        alt=""
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div
                key={`cutin_${cutIn.key}`}
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 z-30 flex items-center gap-1.5 rounded-lg border-2 border-[#070A12] bg-[#0B1220]/90 pl-2.5 pr-1 py-1 shadow-[0_4px_14px_rgba(0,0,0,0.58)]"
                style={{
                  top: 'max(66px, calc(env(safe-area-inset-top) + 58px))',
                  borderLeftColor: cutIn.accentColor,
                  borderLeftWidth: 4,
                  maxWidth: '188px',
                }}
              >
                <div className="min-w-0">
                  <div className="text-[8px] font-black uppercase tracking-wider text-amber-300 leading-none">
                    ESPECIAL
                  </div>
                  <div className="truncate text-[11px] font-black italic uppercase text-white leading-tight mt-0.5">
                    {cutIn.techName}
                  </div>
                </div>
                {CHARACTER_IMAGES[cutIn.charId] && (
                  <img
                    src={CHARACTER_IMAGES[cutIn.charId]}
                    alt=""
                    className="h-7 w-7 shrink-0 rounded border border-white/25 object-cover object-top"
                  />
                )}
              </div>
            ))}

          {/* Compact Combo Counter Pill (left edge, never covers center) */}
          {duel3dState.status === 'fighting' && comboHud.count >= 2 && (
            <div
              key={`combo_${comboHud.key}`}
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 z-30 select-none"
              style={{
                top: 'max(68px, calc(env(safe-area-inset-top) + 60px))',
                transform: 'skewX(-8deg)',
              }}
            >
              <div className="rounded-md border border-[#070A12] bg-[#0B1220]/88 px-2 py-0.5 shadow-[0_3px_10px_rgba(0,0,0,0.5)]">
                <div className="flex items-baseline gap-1 leading-none">
                  <span className="text-base font-black italic text-amber-300 tabular-nums">
                    {comboHud.count}x
                  </span>
                  <span className="text-[9px] font-black uppercase text-white">HIT</span>
                  <span
                    className={`rounded px-1 text-[8px] font-black text-[#070A12] ${
                      comboHud.count >= 9
                        ? 'bg-rose-400'
                        : comboHud.count >= 6
                          ? 'bg-amber-300'
                          : comboHud.count >= 4
                            ? 'bg-sky-300'
                            : 'bg-emerald-300'
                    }`}
                  >
                    {comboHud.count >= 9 ? 'SS' : comboHud.count >= 6 ? 'S' : comboHud.count >= 4 ? 'A' : 'B'}
                  </span>
                </div>
                <div className="mt-0.5 h-1 w-14 overflow-hidden rounded-full bg-black/70">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-rose-500 transition-[width] duration-75"
                    style={{ width: `${comboHud.pct.toFixed(0)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Compact ¡PELEA! Start Badge */}
          {fightSplashKey > 0 && duel3dState.status === 'fighting' && (
            <div
              key={`pelea_${fightSplashKey}`}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 z-30 flex justify-center"
              style={{ top: '19%' }}
            >
              <div
                className="rounded-md border-2 border-[#070A12] bg-amber-400 px-5 py-0.5 shadow-[0_6px_18px_rgba(0,0,0,0.55)]"
                style={{ transform: 'skewX(-10deg)' }}
              >
                <span className="text-xl font-black italic uppercase tracking-wider text-[#070A12]">
                  ¡PELEA!
                </span>
              </div>
            </div>
          )}

          {/* Subtle visible joystick hint when idle during combat (safe-area aware) */}
          {duel3dState.status === 'fighting' && !joyEngaged && (
            <div
              aria-hidden="true"
              style={{
                bottom: 'max(18px, env(safe-area-inset-bottom))',
                left: 'max(16px, env(safe-area-inset-left))',
              }}
              className="pointer-events-none absolute z-20 flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full border border-sky-300/35 bg-[rgba(6,9,19,0.78)] text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-slate-200/90 shadow-[inset_0_0_20px_rgba(56,189,248,0.14),0_6px_18px_rgba(0,0,0,0.45)]"
            >
              Mover
            </div>
          )}

          {/* Anime Radial Speed Lines on Special / Ultimate / Incoming Threat */}
          {duel3dState.status === 'fighting' &&
            (cds.casting === 'ultimate' || cds.casting === 'special' || rivalThreat.active) && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 af-speed-lines-burst opacity-60"
                style={
                  {
                    '--af-burst-color':
                      cds.casting === 'ultimate'
                        ? '#FACC15'
                        : rivalThreat.active
                          ? rivalThreat.color || '#FB7185'
                          : '#38BDF8',
                  } as React.CSSProperties
                }
              />
            )}

          {/* Subtle off-angle threat indicator when rival launches Special/Ultimate */}
          {duel3dState.status === 'fighting' && rivalThreat.active && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20"
              style={{
                boxShadow:
                  rivalThreat.dir === 'top'
                    ? `inset 0 28px 34px -22px ${rivalThreat.color}`
                    : rivalThreat.dir === 'bottom'
                      ? `inset 0 -28px 34px -22px ${rivalThreat.color}`
                      : rivalThreat.dir === 'left'
                        ? `inset 28px 0 34px -22px ${rivalThreat.color}`
                        : `inset -28px 0 34px -22px ${rivalThreat.color}`,
              }}
            />
          )}

          {/* Golpe Decisivo Edge Vignette (final 15s / 1-hit KO overdrive) */}
          {(stormPulse || duel3dState.suddenDeath) && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 ${stormPulse ? 'animate-pulse' : ''}`}
              style={{
                boxShadow: stormPulse
                  ? 'inset 0 0 64px rgba(250,204,21,0.58)'
                  : 'inset 0 0 44px rgba(244,63,94,0.34)',
              }}
            />
          )}

          {/* Cinematic 3D Face-Off Mini Cutscene Overlay (Round 1 Countdown — shows real 3D faces up close) */}
          {duel3dState.status === 'countdown' &&
            duel3dState.roundNumber === 1 &&
            faceOffShot !== 'none' && (
              <div
                role="presentation"
                onClick={() => {
                  faceOffSkippedMatchRef.current = duel3dState.matchId;
                  faceOffShotRef.current = 'none';
                  setFaceOffShot('none');
                }}
                className="absolute inset-0 z-30 flex flex-col justify-between overflow-hidden cursor-pointer select-none"
              >
                {/* Top cinema letterbox bar */}
                <div className="af-letterbox-top h-9 sm:h-11 w-full bg-[#04060B]/95 border-b border-white/10 flex items-center justify-between px-3 sm:px-4">
                  <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.22em] text-amber-300 whitespace-nowrap">
                    {activeArenaOpt.label}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      faceOffSkippedMatchRef.current = duel3dState.matchId;
                      faceOffShotRef.current = 'none';
                      setFaceOffShot('none');
                    }}
                    className="text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:text-white px-2 py-1 whitespace-nowrap"
                  >
                    Omitir
                  </button>
                </div>

                {/* Middle shot-synced lower-third name card */}
                <div className="flex-1 relative flex items-end justify-center pb-3 sm:pb-4 px-4 pointer-events-none">
                  {faceOffShot === 'player' && (
                    <div
                      key="fo_player"
                      className="af-modal-enter self-end mr-auto flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#060912]/88 border border-white/15 shadow-2xl"
                      style={{ borderBottomColor: myChar.auraColor, borderBottomWidth: 2 }}
                    >
                      <div className="min-w-0">
                        <div
                          className="text-[10px] font-bold uppercase tracking-[0.18em]"
                          style={{ color: myChar.auraColor }}
                        >
                          {myStage.stageName}
                        </div>
                        <div className="text-lg sm:text-2xl font-black italic uppercase tracking-tight text-white leading-none truncate">
                          {currentUser.username}
                        </div>
                      </div>
                    </div>
                  )}

                  {faceOffShot === 'rival' && (
                    <div
                      key="fo_rival"
                      className="af-modal-enter self-end ml-auto flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#060912]/88 border border-white/15 shadow-2xl text-right"
                      style={{ borderBottomColor: oppChar.auraColor, borderBottomWidth: 2 }}
                    >
                      <div className="min-w-0">
                        <div
                          className="text-[10px] font-bold uppercase tracking-[0.18em]"
                          style={{ color: oppChar.auraColor }}
                        >
                          {opp?.stageName || 'Base'}
                        </div>
                        <div className="text-lg sm:text-2xl font-black italic uppercase tracking-tight text-white leading-none truncate">
                          {opp?.username || 'Rival'}
                        </div>
                      </div>
                    </div>
                  )}

                  {(faceOffShot === 'both' || faceOffShot === 'pull') && (
                    <div
                      key="fo_both"
                      className="af-modal-enter flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[#060912]/85 border border-amber-400/50 shadow-2xl"
                    >
                      <span
                        className="text-xs sm:text-sm font-black uppercase tracking-tight truncate max-w-[110px]"
                        style={{ color: myChar.auraColor }}
                      >
                        {currentUser.username}
                      </span>
                      <span
                        className="text-xl sm:text-2xl font-black italic text-white leading-none"
                        style={{
                          textShadow: `0 0 18px #FACC15, -3px 0 12px ${myChar.auraColor}, 3px 0 12px ${oppChar.auraColor}`,
                        }}
                      >
                        VS
                      </span>
                      <span
                        className="text-xs sm:text-sm font-black uppercase tracking-tight truncate max-w-[110px]"
                        style={{ color: oppChar.auraColor }}
                      >
                        {opp?.username || 'Rival'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Bottom cinema letterbox bar */}
                <div className="af-letterbox-bottom h-9 sm:h-11 w-full bg-[#04060B]/95 border-t border-white/10 flex items-center justify-center px-4">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                    Face-Off · Toca para omitir
                  </span>
                </div>
              </div>
            )}

          {/* Round Outcome Edge Pulse (sharp feedback between rounds) */}
          {roundOutcomeFlash !== 'none' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10"
              style={{
                boxShadow:
                  roundOutcomeFlash === 'win'
                    ? 'inset 0 0 70px rgba(52,211,153,0.45)'
                    : 'inset 0 0 70px rgba(244,63,94,0.52)',
              }}
            />
          )}

          {/* Compact Countdown / Round End Overlay (leaves arena unobstructed & stays clear during Face-Off) */}
          {((duel3dState.status === 'countdown' && faceOffShot === 'none') ||
            duel3dState.status === 'round_end') && (
            <div className="pointer-events-none absolute inset-x-0 z-20 flex justify-center" style={{ top: '20%' }}>
              <div
                className={`rounded-xl border-2 px-5 py-2 text-center shadow-xl ${
                  duel3dState.status === 'round_end'
                    ? duel3dState.roundWinner === currentUser.username
                      ? 'border-emerald-400 bg-[#061512]/90'
                      : 'border-rose-400 bg-[#18080E]/90'
                    : 'border-amber-400/80 bg-[#080B14]/88'
                }`}
              >
                <div
                  className={`text-[9px] font-black uppercase tracking-widest ${
                    duel3dState.status === 'round_end'
                      ? duel3dState.roundWinner === currentUser.username
                        ? 'text-emerald-300'
                        : 'text-rose-300'
                      : 'text-amber-300'
                  }`}
                >
                  {duel3dState.status === 'countdown'
                    ? `Ronda ${duel3dState.roundNumber} / 3`
                    : '¡K.O.!'}
                </div>
                <div className="text-xl font-black italic uppercase text-white leading-tight tabular-nums">
                  {duel3dState.status === 'countdown'
                    ? `¡${remainingSec}!`
                    : duel3dState.roundWinner === currentUser.username
                      ? '¡VICTORIA!'
                      : 'RIVAL'}
                </div>
                {duel3dState.status === 'round_end' && (
                  <div className="text-[10px] font-black text-slate-200 tabular-nums">
                    <span className="text-emerald-300">{myScore}</span> —{' '}
                    <span className="text-rose-300">{oppScore}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Finished Match Result Overlay */}
          {duel3dState.status === 'finished' && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#04060D]/80 p-3">
              <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-amber-400/75 bg-[#0B0F1A] p-4 sm:p-5 text-center space-y-3 shadow-2xl">
                <div className="text-xs font-black uppercase tracking-widest text-amber-300">
                  Duelo Finalizado
                </div>
                <h3 className="text-2xl font-black text-white">
                  {duel3dState.winner === currentUser.username
                    ? '🏆 ¡Victoria!'
                    : `Victoria de ${duel3dState.winner}`}
                </h3>
                <div className="text-xs font-bold text-slate-300 tabular-nums">
                  Marcador: {myScore} — {oppScore} · {duel3dState.reason}
                </div>
                {myZeni > 0 && (
                  <div className="rounded-xl bg-cyan-500/15 border border-cyan-400/45 py-2 px-3 text-xs font-black text-cyan-200 tabular-nums">
                    {BATTLE_PASS_TOKEN_ICON} +{myZeni} {BATTLE_PASS_TOKEN_NAME} para el Pase de Batalla
                  </div>
                )}
                {isBotMatch && botDailyBonusToast && duel3dState.winner === currentUser.username && (
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/45 py-2 px-3 text-xs font-black text-emerald-200 tabular-nums">
                    🎁 ¡1ª victoria diaria vs Bot! Racha: 🔥 {botDailyStreak} {botDailyStreak === 1 ? 'día' : 'días'}
                  </div>
                )}
                {finishedStats && <PvpMatchStatsCard stats={finishedStats} />}
                {replayFrames.length >= 4 && (
                  <button
                    type="button"
                    onClick={() => setReplayOpen(true)}
                    className="w-full min-h-[40px] rounded-xl border border-amber-400/60 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-xs font-black inline-flex items-center justify-center gap-1.5"
                  >
                    <Film className="w-3.5 h-3.5" />
                    Ver Replay (últimos 5s)
                  </button>
                )}
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => effectiveOnLeave()}
                    className="flex-1 min-h-[42px] rounded-xl af-energy-btn text-xs font-black text-slate-200"
                  >
                    Volver al Lobby
                  </button>
                  <button
                    type="button"
                    disabled={rematchRequested}
                    onClick={() => effectiveOnRequestRematch(duel3dState.matchId)}
                    className="flex-1 min-h-[42px] rounded-xl af-crimson-btn text-xs font-black text-white disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {rematchRequested ? 'Esperando...' : 'Revancha'}
                  </button>
                </div>
              </div>
              <PvpReplayModal
                open={replayOpen}
                frames={replayFrames}
                title={`${currentUser.username} vs ${oppMatchName || 'Rival'}`}
                onClose={() => setReplayOpen(false)}
              />
            </div>
          )}
          {/* Floating Salas y Torre Circular Combat Cluster — multi-touch decoupled from MOVER joystick */}
          {duel3dState.status === 'fighting' && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              style={{
                bottom: 'max(12px, env(safe-area-inset-bottom))',
                right: 'max(10px, env(safe-area-inset-right))',
                ...(hudScale === 1
                  ? {}
                  : { transform: `scale(${hudScale})`, transformOrigin: 'bottom right' }),
              }}
              className="pointer-events-auto absolute z-20 flex flex-col items-end gap-2 touch-none select-none"
            >
              {/* Tiny static MAX badge when Ultimate is ready */}
              {duel3dState.status === 'fighting' && myKi >= 100 && (
                <div className="mr-1 rounded border border-[#070A12] bg-amber-400 px-1.5 py-0.5 text-[8px] font-black uppercase leading-none text-[#070A12]">
                  MAX KI
                </div>
              )}
              {/* Top utility pair: CARGAR KI + Esquiva cleanly above the main attack arc (big buttons, compact width!) */}
              <div className="flex items-end gap-3 pr-1">
                {/* CARGAR KI */}
                <div className="flex flex-col items-center gap-0.5">
                  <button
                    type="button"
                    aria-label="Cargar Ki"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // ignore capture error
                      }
                      handleKiChargeStart(e.pointerId);
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      handleKiChargeEnd(e.pointerId);
                    }}
                    onPointerCancel={(e) => handleKiChargeEnd(e.pointerId)}
                    onPointerLeave={(e) => handleKiChargeEnd(e.pointerId)}
                    onLostPointerCapture={(e) => handleKiChargeEnd(e.pointerId)}
                    title="Mantén para cargar Ki (Especial 35% · Definitiva 100%)"
                    className={`relative w-[54px] h-[54px] sm:w-[62px] sm:h-[62px] rounded-full border-2 flex flex-col items-center justify-center transition-transform select-none touch-none ${
                      isChargingKi
                        ? 'bg-[radial-gradient(circle_at_50%_35%,rgba(56,189,248,0.45),rgba(7,12,24,0.92)_78%)] border-sky-300 text-white shadow-[0_0_24px_rgba(56,189,248,0.85),inset_0_1px_0_rgba(255,255,255,0.3)] scale-95'
                        : myKi >= 100
                          ? 'bg-[radial-gradient(circle_at_50%_35%,rgba(250,204,21,0.22),rgba(7,12,24,0.86)_82%)] border-amber-300/85 text-white shadow-[0_0_16px_rgba(250,204,21,0.4),inset_0_1px_0_rgba(255,255,255,0.18)]'
                          : 'bg-[radial-gradient(circle_at_50%_35%,rgba(56,189,248,0.24),rgba(7,12,24,0.84)_82%)] border-sky-300/65 text-sky-100 shadow-[0_0_14px_rgba(14,165,233,0.32),inset_0_1px_0_rgba(255,255,255,0.18)] active:scale-95'
                    }`}
                  >
                    <span className="text-[8.5px] sm:text-[9.5px] font-black uppercase leading-tight tracking-tight text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      CARGAR
                      <br />
                      KI
                    </span>
                  </button>
                  <span
                    className="text-[8.5px] sm:text-[9.5px] font-black text-sky-200 leading-none text-center tabular-nums whitespace-nowrap"
                    style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                  >
                    {myKi}%
                  </span>
                </div>

                {/* Esquiva (Dash) */}
                <div className="flex flex-col items-center gap-0.5">
                  <button
                    type="button"
                    aria-label="Esquiva"
                    aria-disabled={dashBusy}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      if (dashBusy) return;
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // ignore
                      }
                      handleActionPressStart('dash', e.pointerId);
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      handleActionPressEnd(e.pointerId);
                    }}
                    onPointerCancel={(e) => {
                      e.stopPropagation();
                      handleActionPressEnd(e.pointerId);
                    }}
                    onLostPointerCapture={(e) => handleActionPressEnd(e.pointerId)}
                    title="Esquiva con invulnerabilidad"
                    className={`relative w-[52px] h-[52px] sm:w-[58px] sm:h-[58px] rounded-full border-2 flex items-center justify-center transition-transform select-none touch-none ${
                      !dashBusy
                        ? 'bg-[radial-gradient(circle_at_50%_30%,rgba(45,212,191,0.28),rgba(6,13,20,0.86)_80%)] border-teal-300/80 text-teal-100 shadow-[0_0_16px_rgba(45,212,191,0.42),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-90'
                        : 'bg-[#070B14]/86 border-slate-700/80 text-slate-400'
                    } ${pressedAction === 'dash' ? 'scale-90' : ''}`}
                  >
                    <svg
                      viewBox="0 0 40 40"
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] -rotate-90"
                    >
                      <circle cx="20" cy="20" r="17.5" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2.4" />
                      <circle
                        cx="20"
                        cy="20"
                        r="17.5"
                        fill="none"
                        stroke={!dashBusy ? '#5EEAD4' : '#2DD4BF'}
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeDasharray={109.96}
                        strokeDashoffset={109.96 * (1 - dashReadyPct / 100)}
                      />
                    </svg>
                    <Wind className="relative z-10 w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                  <span
                    className={`text-[8.5px] sm:text-[9px] font-black leading-none text-center tabular-nums whitespace-nowrap ${
                      !dashBusy ? 'text-emerald-300' : 'text-slate-300'
                    }`}
                    style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                  >
                    {dashBusy ? `${cds.dash.toFixed(1)}s` : 'Esquiva'}
                  </span>
                </div>
              </div>

              {/* Staggered 3-Button Arc: BÁSICO, ESPECIAL, DEFINITIVA */}
              <div className="flex items-end gap-2 sm:gap-2.5">
                {/* BÁSICO (Ráfaga) */}
                <div className="flex flex-col items-center gap-1 w-[58px] sm:w-[66px] pb-0">
                  <button
                    type="button"
                    aria-label="Básico"
                    aria-disabled={shotBusy}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      if (shotBusy) return;
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // ignore
                      }
                      handleActionPressStart('shot', e.pointerId);
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      handleActionPressEnd(e.pointerId);
                    }}
                    onPointerCancel={(e) => {
                      e.stopPropagation();
                      handleActionPressEnd(e.pointerId);
                    }}
                    onLostPointerCapture={(e) => handleActionPressEnd(e.pointerId)}
                    className={`relative w-[56px] h-[56px] sm:w-[64px] sm:h-[64px] rounded-full border-2 border-sky-300/75 bg-[radial-gradient(circle_at_40%_30%,rgba(56,189,248,0.34),rgba(9,16,32,0.92)_74%)] text-white shadow-[0_0_16px_rgba(56,189,248,0.38),inset_0_1px_0_rgba(255,255,255,0.22)] flex items-center justify-center transition-transform select-none touch-none ${
                      pressedAction === 'shot' || cds.casting === 'shot' ? 'scale-90' : ''
                    } ${shotBusy ? 'opacity-75' : 'active:scale-90'}`}
                  >
                    <svg
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] -rotate-90"
                    >
                      <circle cx="24" cy="24" r="21.5" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="2.8" />
                      <circle
                        cx="24"
                        cy="24"
                        r="21.5"
                        fill="none"
                        stroke="#7DD3FC"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray={135.09}
                        strokeDashoffset={135.09 * (1 - shotCdPct / 100)}
                      />
                    </svg>
                    <Swords className={`relative z-10 w-6 h-6 sm:w-7 sm:h-7 text-sky-100 drop-shadow ${shotBusy ? 'opacity-65' : ''}`} />
                  </button>
                  <span
                    className="text-[8.5px] sm:text-[9.5px] font-black text-white leading-none truncate w-full text-center"
                    style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                  >
                    {shotBusy ? `${cds.shot.toFixed(1)}s` : 'Básico'}
                  </span>
                </div>

                {/* ESPECIAL */}
                <div className="flex flex-col items-center gap-1 w-[60px] sm:w-[68px] pb-[10px] sm:pb-[16px]">
                  <button
                    type="button"
                    aria-label="Especial"
                    aria-disabled={!specReady}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      if (!specReady) return;
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // ignore
                      }
                      handleActionPressStart('special', e.pointerId);
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      handleActionPressEnd(e.pointerId);
                    }}
                    onPointerCancel={(e) => {
                      e.stopPropagation();
                      handleActionPressEnd(e.pointerId);
                    }}
                    onLostPointerCapture={(e) => handleActionPressEnd(e.pointerId)}
                    className={`relative w-[58px] h-[58px] sm:w-[66px] sm:h-[66px] rounded-full border-2 flex items-center justify-center transition-transform select-none touch-none ${
                      specReady
                        ? 'bg-[radial-gradient(circle_at_45%_32%,rgba(103,232,249,0.42),rgba(8,20,38,0.9)_76%)] border-amber-300/90 text-white shadow-[0_0_22px_rgba(56,189,248,0.62),inset_0_1px_0_rgba(255,255,255,0.26)] ring-2 ring-cyan-300/35 active:scale-90'
                        : 'bg-[#070D19]/86 border-sky-900/75 text-slate-400'
                    } ${pressedAction === 'special' || cds.casting === 'special' ? 'scale-90' : ''}`}
                  >
                    <svg
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] -rotate-90"
                    >
                      <circle cx="24" cy="24" r="21.5" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2.8" />
                      <circle
                        cx="24"
                        cy="24"
                        r="21.5"
                        fill="none"
                        stroke={specReady ? '#FACC15' : '#38BDF8'}
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray={135.09}
                        strokeDashoffset={135.09 * (1 - specRingPct / 100)}
                      />
                    </svg>
                    <Zap className={`relative z-10 w-6 h-6 sm:w-7 sm:h-7 ${specReady ? 'text-white' : 'text-sky-400/75'}`} />
                  </button>
                  <span
                    className={`text-[8.5px] sm:text-[9.5px] font-black leading-none truncate w-full text-center tabular-nums ${
                      specReady ? 'text-emerald-300' : 'text-slate-300'
                    }`}
                    style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                  >
                    {cds.special > 0.05 ? `${cds.special.toFixed(1)}s` : specReady ? 'LISTO' : `${myKi}/35%`}
                  </span>
                </div>

                {/* DEFINITIVA */}
                <div className="flex flex-col items-center gap-1 w-[66px] sm:w-[74px] pb-[20px] sm:pb-[28px]">
                  <button
                    type="button"
                    aria-label="Definitiva"
                    aria-disabled={!ultReady}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      if (!ultReady) return;
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // ignore
                      }
                      handleActionPressStart('ultimate', e.pointerId);
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      handleActionPressEnd(e.pointerId);
                    }}
                    onPointerCancel={(e) => {
                      e.stopPropagation();
                      handleActionPressEnd(e.pointerId);
                    }}
                    onLostPointerCapture={(e) => handleActionPressEnd(e.pointerId)}
                    className={`relative w-[64px] h-[64px] sm:w-[72px] sm:h-[72px] rounded-full border-2 flex items-center justify-center transition-transform select-none touch-none ${
                      ultReady
                        ? 'bg-[radial-gradient(circle_at_50%_36%,rgba(250,204,21,0.42),rgba(56,189,248,0.24)_45%,rgba(10,12,24,0.92)_82%)] border-amber-300 text-amber-50 shadow-[0_0_26px_rgba(250,204,21,0.72),inset_0_1px_0_rgba(255,255,255,0.34)] active:scale-90'
                        : 'bg-[#0B0914]/88 border-amber-900/65 text-slate-400'
                    } ${pressedAction === 'ultimate' || cds.casting === 'ultimate' ? 'scale-90' : ''}`}
                  >
                    {ultReady && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-1 rounded-full border-2 border-amber-300 animate-ping opacity-45"
                      />
                    )}
                    <svg
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] -rotate-90"
                    >
                      <circle cx="24" cy="24" r="21.5" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2.8" />
                      <circle
                        cx="24"
                        cy="24"
                        r="21.5"
                        fill="none"
                        stroke={ultReady ? '#FACC15' : '#FB923C'}
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeDasharray={135.09}
                        strokeDashoffset={135.09 * (1 - ultRingPct / 100)}
                      />
                    </svg>
                    <Flame className={`relative z-10 w-7 h-7 sm:w-8 sm:h-8 ${ultReady ? 'text-white' : 'text-amber-400/75'}`} />
                  </button>
                  <span
                    className={`text-[8.5px] sm:text-[9.5px] font-black leading-none truncate w-full text-center tabular-nums ${
                      ultReady ? 'text-amber-300' : 'text-slate-300'
                    }`}
                    style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                  >
                    {cds.ultimate > 0.05 ? `${cds.ultimate.toFixed(1)}s` : ultReady ? 'LISTO' : `Ki ${myKi}%`}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    );
    return typeof document !== 'undefined'
      ? createPortal(duelOverlay, document.body)
      : duelOverlay;
  }

  // === LOBBY / QUEUE / PRIVATE ROOM VIEW ===
  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-br from-[#141022] via-[#0A0D16] to-[#08131E] p-4 sm:p-5 space-y-3.5 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-amber-300">
              <Swords className="w-3.5 h-3.5" />
              Nuevo Modo · Arena 3D Real-Time
            </div>
            <h3 className="text-xl font-black text-white mt-0.5">
              Duelo en Arena 3D 1vs1
            </h3>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Misma arena 3D de Salas y Torres con joystick táctil, coberturas y tu mascota. Toma{' '}
              <strong className="text-emerald-300">boosts que caen del cielo</strong> y cierra la ronda en el{' '}
              <strong className="text-amber-300">Golpe Decisivo</strong> (últimos 15s sin curación; en 0s el siguiente golpe limpio gana).
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-xl bg-[#070B14] border border-white/10 text-[11px] font-black text-emerald-300 inline-flex items-center gap-1.5 shrink-0">
            <Users className="w-3.5 h-3.5" />
            {onlineCount} en línea
          </span>
        </div>

        {/* Feature Chips */}
        <div className="flex flex-wrap gap-1.5 text-[10.5px] font-black">
          <span className="px-2.5 py-1 rounded-lg bg-[#090E18] border border-white/10 text-slate-200 inline-flex items-center gap-1">
            <Clock className="w-3 h-3 text-cyan-300" /> Best of 3 · 55s
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#090E18] border border-emerald-400/35 text-emerald-200 inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Boosts del cielo
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#1A1308] border border-amber-400/50 text-amber-200 inline-flex items-center gap-1">
            ⚔️ Golpe Decisivo (15s · 0s = 1 golpe)
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#081520] border border-cyan-400/45 text-cyan-200 inline-flex items-center gap-1">
            {BATTLE_PASS_TOKEN_ICON} +30 / +14 {BATTLE_PASS_TOKEN_NAME}
          </span>
        </div>

        {/* Boost Preview Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10.5px]">
          {(Object.entries(BOOST_VISUAL_META) as Array<[Duel3DBoostKind, (typeof BOOST_VISUAL_META)[Duel3DBoostKind]]>).map(
            ([key, meta]) => (
              <div
                key={key}
                className="rounded-xl border bg-[#060912] px-2.5 py-1.5 flex items-center gap-1.5 font-bold"
                style={{ borderColor: `${meta.color}40`, color: meta.color }}
              >
                <span>{meta.icon}</span>
                <span className="truncate">{meta.label}</span>
              </div>
            )
          )}
        </div>

        {/* Arena Selector */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Elige tu Arena 3D
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ARENA_OPTIONS.map((opt) => {
              const active = selectedArena === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedArena(opt.id)}
                  className="rounded-xl border p-2.5 text-left transition"
                  style={{
                    borderColor: active ? opt.accent : 'rgba(255,255,255,0.1)',
                    backgroundColor: active ? `${opt.accent}1A` : '#070A12',
                  }}
                >
                  <div className="text-xs font-black text-white">{opt.label}</div>
                  <div className="text-[10px] text-slate-400">{opt.subtitle}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Unlockable 3D Dojo Stage Selector */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Escenario 3D Desbloqueable
            </span>
            <span className="text-[10px] font-bold text-slate-500 tabular-nums">
              {unlockMetrics.workoutsDone} entr. · 🔥{unlockMetrics.bestStreak}d · {unlockMetrics.pvpWins} vic.
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {DOJO_STAGE_UNLOCKS.map((opt) => {
              const unlocked = opt.isUnlocked(unlockMetrics);
              const active = activeDojoTheme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!unlocked}
                  title={unlocked ? opt.label : `Bloqueado: ${opt.unlockLabel}`}
                  onClick={() => handleSelectDojoTheme(opt.id)}
                  className={`relative rounded-xl border px-2 py-2 text-center transition ${
                    unlocked ? '' : 'opacity-55 cursor-not-allowed'
                  }`}
                  style={{
                    borderColor: active ? opt.accent : 'rgba(255,255,255,0.1)',
                    backgroundColor: active ? `${opt.accent}1F` : '#070A12',
                  }}
                >
                  {!unlocked && (
                    <Lock className="w-2.5 h-2.5 text-amber-300 absolute top-1.5 right-1.5" />
                  )}
                  <div className="text-sm leading-none">{opt.icon}</div>
                  <div className="mt-1 text-[10px] font-black text-white truncate">{opt.label}</div>
                  {!unlocked && (
                    <div className="text-[8.5px] font-bold text-amber-200/90 truncate mt-0.5">
                      {opt.unlockLabel}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Unlockable Victory Pose 3D Selector */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Pose de Victoria 3D
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {VICTORY_POSE_OPTIONS.map((opt) => {
              const unlocked = opt.isUnlocked(unlockMetrics);
              const active = activeVictoryPose === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!unlocked}
                  title={unlocked ? opt.label : `Bloqueado: ${opt.unlockLabel}`}
                  onClick={() => handleSelectVictoryPose(opt.id)}
                  className={`relative rounded-xl border px-1.5 py-2 text-center transition ${
                    unlocked
                      ? active
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-white/10 bg-[#070A12] hover:border-white/25'
                      : 'border-white/10 bg-[#070A12] opacity-55 cursor-not-allowed'
                  }`}
                >
                  {!unlocked && (
                    <Lock className="w-2.5 h-2.5 text-amber-300 absolute top-1.5 right-1.5" />
                  )}
                  <div className="text-sm leading-none">{opt.icon}</div>
                  <div className="mt-1 text-[9.5px] font-black text-white truncate">{opt.label}</div>
                  {!unlocked && (
                    <div className="text-[8.5px] font-bold text-amber-200/90 truncate mt-0.5">
                      {opt.unlockLabel}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Loadout Selector + Modo Justo Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#060912] px-3 py-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">
              Loadout:
            </span>
            {([
              { id: 'pvp' as LoadoutSlotId, label: 'PvP' },
              { id: 'salas' as LoadoutSlotId, label: 'Salas' },
              { id: 'torre' as LoadoutSlotId, label: 'Torre' },
            ]).map((slot) => {
              const saved = savedLoadouts[slot.id];
              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={!saved || !onEquipAccessory}
                  onClick={() => handleApplyQuickLoadout(slot.id)}
                  className={`min-h-[28px] px-2.5 rounded-lg border text-[10.5px] font-black transition ${
                    saved && onEquipAccessory
                      ? 'border-teal-400/50 bg-teal-500/15 text-teal-200 hover:bg-teal-500/25'
                      : 'border-[#1B1E26] bg-[#0A0D14] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {slot.label}
                </button>
              );
            })}
            {loadoutToast && (
              <span className="text-[10.5px] font-bold text-emerald-300 ml-1">
                {loadoutToast}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setFairMode((v) => !v)}
            className={`min-h-[30px] px-2.5 rounded-lg border text-[10.5px] font-black inline-flex items-center gap-1.5 transition ${
              fairMode
                ? 'border-amber-400/75 bg-amber-500/20 text-amber-200'
                : 'border-white/15 bg-[#0B0F1A] text-slate-300 hover:text-white'
            }`}
          >
            <span>⚖️ Modo Justo</span>
            <span className="text-[9.5px] opacity-85">{fairMode ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* Queue / Waiting Room State */}
        {duel3dQueued ? (
          <div className="rounded-xl border border-amber-400/50 bg-[#120F0A] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-sm font-black text-amber-300 flex items-center gap-2">
                <Swords className="w-4 h-4 animate-pulse" />
                Buscando rival 1vs1 en Arena 3D...
              </div>
              <div className="text-[11px] text-slate-300">
                Jugadores en cola: <strong>{duel3dQueueSize}</strong> · Arena: {activeArenaOpt.label}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onLeave?.()}
              className="min-h-[40px] px-4 rounded-xl af-energy-btn text-xs font-black text-slate-200"
            >
              Cancelar
            </button>
          </div>
        ) : duel3dRoomCode ? (
          <div className="rounded-xl border border-cyan-400/55 bg-[#071521] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-cyan-300">
                Sala Privada 3D Lista{fairMode ? ' · ⚖️ Modo Justo' : ''}
              </div>
              <div className="text-2xl font-black text-white tracking-widest tabular-nums">
                {duel3dRoomCode}
              </div>
              <div className="text-[11px] text-slate-300">
                Comparte este código para pelear 1vs1 en {activeArenaOpt.label}.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyCode(duel3dRoomCode)}
                className="min-h-[40px] px-3.5 rounded-xl af-gold-btn text-xs font-black inline-flex items-center gap-1.5"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCode ? 'Copiado' : 'Copiar'}
              </button>
              <button
                type="button"
                onClick={() => onLeave?.()}
                className="min-h-[40px] px-3.5 rounded-xl af-energy-btn text-xs font-black text-slate-200"
              >
                Cerrar
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={!connected}
              onClick={() => onJoinQueue?.(selectedArena, currentUser.equippedPetId)}
              className="w-full min-h-[48px] rounded-xl af-crimson-btn af-cta-sheen text-sm font-black text-white disabled:opacity-45 inline-flex items-center justify-center gap-2"
            >
              <Swords className="w-4 h-4" />
              {connected ? 'Buscar Duelo 3D 1vs1' : 'Conectando a la arena...'}
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
              <button
                type="button"
                onClick={() => {
                  setBotDailyBonusToast(false);
                  startBotMatch();
                }}
                className="min-h-[42px] px-4 rounded-xl border border-cyan-400/60 bg-cyan-500/15 hover:bg-cyan-500/25 text-xs font-black text-cyan-200 inline-flex items-center justify-center gap-2 transition"
              >
                <Bot className="w-4 h-4" />
                Practicar vs Bot IA ({botDifficulty === 'hard' ? 'Difícil' : 'Normal'})
                {botDailyStreak > 0 && (
                  <span className="text-[10px] font-black text-amber-300">
                    · 🔥{botDailyStreak}d {botDailyWonToday ? '✓' : ''}
                  </span>
                )}
              </button>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-white/10 bg-[#060912]">
                <button
                  type="button"
                  onClick={() => setBotDifficulty('normal')}
                  className={`min-h-[32px] px-3 rounded-lg text-[10.5px] font-black transition ${
                    botDifficulty === 'normal'
                      ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Normal
                </button>
                <button
                  type="button"
                  onClick={() => setBotDifficulty('hard')}
                  className={`min-h-[32px] px-3 rounded-lg text-[10.5px] font-black transition ${
                    botDifficulty === 'hard'
                      ? 'bg-rose-500/25 text-rose-200 border border-rose-400/50'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Difícil
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr_auto] gap-2">
              <button
                type="button"
                disabled={!connected}
                onClick={() => onCreateRoom?.(selectedArena, currentUser.equippedPetId, fairMode)}
                className="min-h-[42px] px-4 rounded-xl af-gold-btn text-xs font-black disabled:opacity-45 inline-flex items-center justify-center gap-1.5"
              >
                <Shield className="w-3.5 h-3.5" />
                Crear Sala 3D
              </button>
              <input
                type="text"
                maxLength={6}
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                placeholder="Código de sala (ej. A7K2)"
                className="af-input min-h-[42px] rounded-xl px-3 text-xs font-bold uppercase text-white placeholder:text-slate-500"
              />
              <button
                type="button"
                disabled={!connected || joinCodeInput.trim().length < 4}
                onClick={() => onJoinRoom?.(joinCodeInput.trim(), currentUser.equippedPetId)}
                className="min-h-[42px] px-4 rounded-xl af-energy-btn text-xs font-black text-white disabled:opacity-45"
              >
                Entrar
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
