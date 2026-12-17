import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Camera,
  Check,
  Clock,
  Copy,
  Flame,
  History,
  KeyRound,
  Mic,
  MicOff,
  PackageOpen,
  RotateCcw,
  Share2,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Wind,
  Zap,
} from 'lucide-react';
import { getEquippedAccessoriesList } from '../data/accessoriesCatalog';
import {
  computeTrainingPvpBonus,
  getCharacterPhaseMoveset,
} from '../data/movesets';
import { getChibiVisualProfile } from '../data/roomVisualCatalog';
import {
  DAILY_PVP_XP_CAP,
  getShopItemById,
  getUserExtraVictoryQuotes,
  getUserOwnedPvpEmotes,
  getUserPvpDailyXpEarned,
  toShopLocalDateKey,
} from '../data/shopCatalog';
import {
  getVictoryCatalogForCharacter,
  pickRotatingVictoryQuote,
} from '../data/victoryQuotes';
import { OnlinePvpUser } from '../hooks/usePvpSocket';
import {
  PVP_ARENA_THEME_IDS,
  PVP_ARENA_THEMES,
  PVP_CAMERA_PRESETS,
  PvpClash3DController,
  type Pvp3DHudTelemetry,
  type PvpArenaThemeId,
  type PvpCameraPresetId,
  type PvpFighterVisualSpec,
} from '../three/pvpClash3D';
import {
  CommunityGroup,
  PvpEmoteEvent,
  PvpFighterState,
  PvpInvite,
  PvpLocalHistoryEntry,
  PvpMatchState,
  PvpRealtimePose,
  UserProfile,
} from '../types/animefit';
import {
  getActiveCharacterStage,
  getCharacterStage,
  getCombatSoundEnabled,
  getLevelInfo,
  playPvpEmoteSound,
  playPvpMeteorImpactSound,
  playTechniqueCombatSound,
  setCombatSoundEnabled,
  speakVictoryVoice,
  stopAllCombatAudio,
  stopCombatVoice,
  subscribeCombatSound,
  unlockPvpAudio,
} from '../utils/animefit';
import {
  appendPvpMatchHistory,
  loadPvpMatchHistory,
} from '../utils/workoutFeedback';
import { CharacterAvatar } from './CharacterAvatar';
import {
  PetPackOpenerSection,
  type PetPackOpenResult,
  type PetPackOption,
} from './PetPackOpenerSection';
import { PhaseMovesetPreview } from './PhaseMovesetPreview';
import { RankingTab } from './RankingTab';

export type PvpLobbySubTab =
  | 'combate'
  | 'ranking'
  | 'historial'
  | 'torneos'
  | 'sobres';

interface PvpBracketSlot {
  name: string;
  charId: string;
  level: number;
  online: boolean;
}

interface PvpTournamentBracketState {
  cupName: string;
  createdAt: string;
  semiFinals: [PvpBracketSlot, PvpBracketSlot, PvpBracketSlot, PvpBracketSlot];
  semiWinners: [string | null, string | null];
  champion: string | null;
}

type PvpVisualMode = 'clash3d' | 'spirits';
type PvpArenaPreference = 'auto' | PvpArenaThemeId;

const PVP_MODE_STORAGE_KEY = 'animefit_pvp_mode_v1';
const PVP_ARENA_STORAGE_KEY = 'animefit_pvp_arena_v1';
const PVP_VOICES_MUTED_KEY = 'animefit_pvp_voices_muted_v1';
const PVP_HIGH_PERF_STORAGE_KEY = 'animefit_pvp_high_perf_v1';
const PVP_CAMERA_PRESET_KEY = 'animefit_pvp_camera_preset_v1';

const FALLBACK_QUICK_EMOTES: Array<{
  id: string;
  label: string;
  icon: string;
  phrase: string;
  soundKey: string;
}> = [
  {
    id: 'local_emote_power',
    label: '¡Con todo!',
    icon: '🔥',
    phrase: '¡Prepárate, voy con todo mi Ki!',
    soundKey: 'plus_ultra',
  },
  {
    id: 'local_emote_guard',
    label: '¡Buena guardia!',
    icon: '🛡️',
    phrase: '¡Buena defensa! Veamos si aguantas la siguiente.',
    soundKey: 'dattebayo',
  },
  {
    id: 'local_emote_clash',
    label: '¡Choque épico!',
    icon: '⚡',
    phrase: '¡Este duelo está encendiendo la arena!',
    soundKey: 'oraora',
  },
  {
    id: 'local_emote_respect',
    label: '¡Respeto!',
    icon: '🤝',
    phrase: '¡Gran intercambio de golpes!',
    soundKey: 'bankai',
  },
  {
    id: 'local_emote_challenge',
    label: '¡A pelear!',
    icon: '🤜',
    phrase: '¡No te contengas, muéstrame tu mejor técnica!',
    soundKey: 'plus_ultra',
  },
];

interface PvpCurvedOrbButtonProps {
  idSuffix: string;
  arcLabel: string;
  arcColor: string;
  techName: string;
  statusLine: string;
  statusColor: string;
  variant: 'basic' | 'special' | 'ultimate';
  disabled: boolean;
  progressPct?: number;
  ready?: boolean;
  sizeClass: string;
  onTrigger: () => void;
}

function PvpCurvedOrbButton({
  idSuffix,
  arcLabel,
  arcColor,
  techName,
  statusLine,
  statusColor,
  variant,
  disabled,
  progressPct = 100,
  ready = true,
  sizeClass,
  onTrigger,
}: PvpCurvedOrbButtonProps) {
  const pathId = `pvp_arc_${idSuffix}`;
  const isUlt = variant === 'ultimate';
  const isBasic = variant === 'basic';
  const ringCircumference = 138.23;

  return (
    <div className="flex flex-col items-center gap-0.5 select-none">
      <div className={`relative ${sizeClass} flex items-center justify-center`}>
        {/* Curved SVG Top Arc Title matching reference mockup */}
        <svg
          viewBox="0 0 120 120"
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[22%] w-[144%] h-[144%] overflow-visible z-20"
        >
          <defs>
            <path id={pathId} d="M 16,62 A 44,44 0 0,1 104,62" />
          </defs>
          <text
            fill={arcColor}
            fontSize="9.6"
            fontWeight="900"
            letterSpacing="0.45"
            stroke="rgba(3,5,10,0.96)"
            strokeWidth="2.8"
            paintOrder="stroke fill"
            textAnchor="middle"
          >
            <textPath href={`#${pathId}`} startOffset="50%">
              {arcLabel}
            </textPath>
          </text>
        </svg>

        <button
          type="button"
          disabled={disabled}
          onPointerDown={(e) => {
            if (disabled) return;
            e.preventDefault();
            e.stopPropagation();
            onTrigger();
          }}
          style={{ touchAction: 'none' }}
          className={`relative w-full h-full rounded-full border-2 flex items-center justify-center overflow-hidden transition-transform active:scale-90 disabled:opacity-50 ${
            isUlt
              ? ready
                ? 'bg-[radial-gradient(circle_at_50%_45%,#FEF08A_0%,#FACC15_42%,#EA580C_82%,#451A03_100%)] border-[#FEF08A] shadow-[0_0_24px_rgba(250,204,21,0.78)]'
                : 'bg-[radial-gradient(circle_at_50%_45%,#38BDF8_0%,#0369A1_55%,#0B111E_100%)] border-[#FACC15]/75 shadow-[0_0_14px_rgba(250,204,21,0.3)]'
              : isBasic
              ? 'bg-[radial-gradient(circle_at_50%_45%,#7DD3FC_0%,#2563EB_55%,#0F172A_100%)] border-[#BAE6FD] shadow-[0_0_20px_rgba(56,189,248,0.62)]'
              : ready
              ? 'bg-[radial-gradient(circle_at_50%_45%,#7DD3FC_0%,#0284C7_52%,#0F172A_100%)] border-[#BAE6FD] shadow-[0_0_20px_rgba(56,189,248,0.6)]'
              : 'bg-[#0B111B]/92 border-[#334155] text-[#64748B]'
          }`}
        >
          {/* Circular Energy Progress Ring for Ultimate */}
          {isUlt && (
            <svg
              viewBox="0 0 48 48"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full -rotate-90 z-10"
            >
              <circle
                cx="24"
                cy="24"
                r="22"
                fill="none"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="2.4"
              />
              <circle
                cx="24"
                cy="24"
                r="22"
                fill="none"
                stroke={ready ? '#FEF08A' : '#38BDF8'}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={
                  ringCircumference *
                  (1 - Math.max(0, Math.min(100, progressPct)) / 100)
                }
              />
            </svg>
          )}

          {/* Custom Circular Energy Technique Artwork */}
          {isBasic ? (
            <svg viewBox="0 0 64 64" aria-hidden="true" className="w-[82%] h-[82%] pointer-events-none">
              <defs>
                <radialGradient id={`g_basic_${idSuffix}`} cx="45%" cy="45%" r="55%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="55%" stopColor="#7DD3FC" />
                  <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="32" cy="32" r="26" fill={`url(#g_basic_${idSuffix})`} opacity="0.5" />
              <path
                d="M 10,44 L 30,26 L 44,18 L 54,14 L 46,30 L 34,42 L 16,52 Z"
                fill="#E0F2FE"
                opacity="0.9"
              />
              <path
                d="M 16,38 C 20,30 28,28 33,34 C 36,39 30,47 22,46 Z"
                fill="#FDBA74"
                stroke="#1E293B"
                strokeWidth="1.6"
              />
              <path d="M 30,26 L 56,12 M 34,34 L 54,24" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          ) : variant === 'special' ? (
            <svg viewBox="0 0 64 64" aria-hidden="true" className="w-[84%] h-[84%] pointer-events-none">
              <defs>
                <radialGradient id={`g_spec_${idSuffix}`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="55%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="32" cy="32" r="26" fill={`url(#g_spec_${idSuffix})`} opacity="0.65" />
              <path
                d="M 14,48 L 38,20 L 52,14 L 42,34 L 22,52 Z"
                fill="#E0F2FE"
                opacity="0.94"
              />
              <ellipse cx="32" cy="32" rx="18" ry="8" transform="rotate(-38 32 32)" fill="none" stroke="#BAE6FD" strokeWidth="2.2" />
              <circle cx="39" cy="25" r="7" fill="#FFFFFF" opacity="0.92" />
            </svg>
          ) : (
            <svg viewBox="0 0 64 64" aria-hidden="true" className="w-[86%] h-[86%] pointer-events-none">
              <defs>
                <radialGradient id={`g_ult_${idSuffix}`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="45%" stopColor={ready ? '#FEF08A' : '#BAE6FD'} />
                  <stop offset="85%" stopColor={ready ? '#F97316' : '#0284C7'} stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="32" cy="32" r="27" fill={`url(#g_ult_${idSuffix})`} />
              <circle
                cx="32"
                cy="32"
                r="17"
                fill="none"
                stroke={ready ? '#FEF08A' : '#E0F2FE'}
                strokeWidth="2.2"
                strokeDasharray="10 6"
              />
              <path
                d="M 20,40 C 18,24 30,14 42,20 C 48,24 46,38 36,42 C 29,44 26,34 32,30"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <circle cx="32" cy="32" r="8.5" fill="#FFFFFF" opacity="0.95" />
            </svg>
          )}
        </button>
      </div>
      <div
        className="text-center leading-tight max-w-[78px] sm:max-w-[90px] landscape:max-w-[68px]"
        style={{ textShadow: '0 1px 3px rgba(0,0,0,0.98), 0 0 6px rgba(0,0,0,0.95)' }}
      >
        <div className="text-[8.5px] sm:text-[9.5px] landscape:text-[7.5px] font-black text-white truncate">
          {techName}
        </div>
        <div
          className="text-[7.5px] sm:text-[8.5px] landscape:text-[7px] font-extrabold tabular-nums truncate"
          style={{ color: statusColor }}
        >
          {statusLine}
        </div>
      </div>
    </div>
  );
}

function loadSavedPvpMode(): PvpVisualMode {
  if (typeof window === 'undefined') return 'clash3d';
  try {
    return window.localStorage.getItem(PVP_MODE_STORAGE_KEY) === 'spirits'
      ? 'spirits'
      : 'clash3d';
  } catch {
    return 'clash3d';
  }
}

function loadSavedPvpArena(): PvpArenaPreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(PVP_ARENA_STORAGE_KEY) || 'auto';
    if (raw === 'auto' || PVP_ARENA_THEME_IDS.includes(raw as PvpArenaThemeId)) {
      return raw as PvpArenaPreference;
    }
    return 'auto';
  } catch {
    return 'auto';
  }
}

function loadSavedVoicesMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(PVP_VOICES_MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

function loadSavedHighPerf(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(PVP_HIGH_PERF_STORAGE_KEY);
    if (raw === '1') return true;
    if (raw === '0') return false;
    return (
      window.innerWidth <= 900 ||
      Boolean(window.matchMedia?.('(pointer: coarse)')?.matches)
    );
  } catch {
    return false;
  }
}

function loadSavedCameraPreset(): PvpCameraPresetId {
  if (typeof window === 'undefined') return 'elevated_wide';
  try {
    return window.localStorage.getItem(PVP_CAMERA_PRESET_KEY) === 'angled_chase'
      ? 'angled_chase'
      : 'elevated_wide';
  } catch {
    return 'elevated_wide';
  }
}

function resolveMatchArenaId(
  pref: PvpArenaPreference,
  matchId: string | null
): PvpArenaThemeId {
  if (pref !== 'auto') return pref;
  if (!matchId) return 'martial_arena';
  let hash = 0;
  for (let i = 0; i < matchId.length; i += 1) {
    hash = (hash * 31 + matchId.charCodeAt(i)) >>> 0;
  }
  return PVP_ARENA_THEME_IDS[hash % PVP_ARENA_THEME_IDS.length];
}

function resolveFighterBattleStage(
  fighter: PvpFighterState,
  round: number,
  hadUltimate: boolean
): {
  stageIndex: number;
  stageName: string;
  auraColor: string;
} {
  const base = getCharacterStage(fighter.charId, fighter.level);
  const stages = base.char.stages;
  const maxIdx = Math.max(0, stages.length - 1);
  const hpPct = (fighter.hp / Math.max(1, fighter.maxHp)) * 100;
  const auraPct = Number(fighter.aura || 0);

  let stepUp = 0;
  if (auraPct >= 65 || round >= 3 || hpPct <= 60) stepUp = 1;
  if (hadUltimate || hpPct <= 35 || round >= 6) stepUp = 2;

  const idx = Math.min(maxIdx, base.stageIndex + stepUp);
  const stageDef = stages[idx] || stages[base.stageIndex];
  const stageName = stageDef ? stageDef.phase : fighter.stageName;
  const profile = getChibiVisualProfile(
    fighter.charId,
    stageName,
    fighter.level,
    fighter.auraColor || base.char.auraColor
  );
  return {
    stageIndex: idx,
    stageName,
    auraColor: profile.auraColor || fighter.auraColor || base.char.auraColor,
  };
}

function getTournamentStorageKey(username: string): string {
  return `animefit_pvp_tournament_v1_${(username || 'default').trim().toLowerCase()}`;
}

function loadTournamentBracket(
  username: string
): PvpTournamentBracketState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getTournamentStorageKey(username));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.semiFinals) || parsed.semiFinals.length !== 4) {
      return null;
    }
    return parsed as PvpTournamentBracketState;
  } catch {
    return null;
  }
}

interface PvpTabProps {
  currentUser: UserProfile;
  allUsers: Record<string, UserProfile>;
  groups?: CommunityGroup[];
  initialSubTab?: PvpLobbySubTab;
  connected: boolean;
  reconnecting?: boolean;
  onlineUsers: OnlinePvpUser[];
  incomingInvites: PvpInvite[];
  roomCode: string | null;
  queuedPublic?: boolean;
  queueSize?: number;
  lastEmote?: PvpEmoteEvent | null;
  activeMatch: PvpMatchState | null;
  onRetryConnect?: () => void;
  onAddFriendByName: (name: string) => void;
  onToggleFriend?: (targetUsername: string) => void;
  onCloneRoutine?: (authorUsername: string, routineId: string) => void;
  onToggleGroup?: (groupId: string) => void;
  onCreateGroup?: (name: string, desc: string) => void;
  onMarkFriendNotificationsRead?: (ids?: string[]) => void;
  onEquipPet?: (petId: string | null) => void;
  onToggleFavoritePet?: (petId: string) => void;
  onOpenPetPack?: (packId: PetPackOption['id']) => PetPackOpenResult | null | void;
  onSendChallenge: (toUsername: string) => void;
  onAcceptInvite: (inviteId: string) => void;
  onDeclineInvite: (inviteId: string) => void;
  onCreateRoom: () => void;
  onLeaveRoom?: () => void;
  onJoinRoom: (code: string) => void;
  onJoinPublicQueue?: () => void;
  onLeavePublicQueue?: () => void;
  onSendEmote?: (matchId: string, emoteId: string) => void;
  onSendAction: (
    matchId: string,
    action: 'strike' | 'special' | 'guard' | 'ultimate'
  ) => void;
  onSendRealtimeMode?: (matchId: string, realtime: boolean) => boolean | void;
  onSendRealtimePose?: (
    matchId: string,
    pose: {
      x: number;
      z: number;
      yaw: number;
      moving: boolean;
      dashing: boolean;
      chargingKi: boolean;
      falling?: boolean;
      fallY?: number;
    }
  ) => boolean | void;
  onSendRealtimeAction?: (
    matchId: string,
    action: 'strike' | 'special' | 'guard' | 'ultimate' | 'charge_ki' | 'dash'
  ) => boolean | void;
  onSendRealtimeHazard?: (
    matchId: string,
    hazard: 'meteor_normal' | 'meteor_critical' | 'void_fall'
  ) => boolean | void;
  onSubscribeRivalPose?: (fn: (pose: PvpRealtimePose) => void) => () => void;
  onSendClashTap: (matchId: string) => void;
  onSendClashSync?: (matchId: string) => boolean | void;
  onClash3DFullscreenChange?: (active: boolean) => void;
  onForfeitMatch: (matchId: string) => void;
  onRequestRematch?: (matchId: string) => void;
  onClearMatch: () => void;
  onToast: (msg: string) => void;
  onOpenShop?: (section?: 'sobres' | 'personajes' | 'equipamiento' | 'ofertas') => void;
}

export function PvpTab({
  currentUser,
  allUsers,
  groups = [],
  initialSubTab = 'combate',
  connected,
  reconnecting = false,
  onlineUsers,
  incomingInvites,
  roomCode,
  queuedPublic = false,
  queueSize = 0,
  lastEmote = null,
  activeMatch,
  onRetryConnect,
  onAddFriendByName,
  onToggleFriend,
  onCloneRoutine,
  onToggleGroup,
  onCreateGroup,
  onMarkFriendNotificationsRead,
  onEquipPet,
  onToggleFavoritePet,
  onOpenPetPack,
  onSendChallenge,
  onAcceptInvite,
  onDeclineInvite,
  onCreateRoom,
  onLeaveRoom,
  onJoinRoom,
  onJoinPublicQueue,
  onLeavePublicQueue,
  onSendEmote,
  onSendAction,
  onSendRealtimeMode,
  onSendRealtimePose,
  onSendRealtimeAction,
  onSendRealtimeHazard,
  onSubscribeRivalPose,
  onSendClashTap,
  onSendClashSync,
  onClash3DFullscreenChange,
  onForfeitMatch,
  onRequestRematch,
  onClearMatch,
  onToast,
  onOpenShop,
}: PvpTabProps) {
  const [subTab, setSubTab] = useState<PvpLobbySubTab>(initialSubTab);
  const [joinCode, setJoinCode] = useState('');
  const [friendNameInput, setFriendNameInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [sharedCode, setSharedCode] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [flashEventId, setFlashEventId] = useState<string | null>(null);
  const [visibleEmote, setVisibleEmote] = useState<PvpEmoteEvent | null>(null);
  const [victoryQuote, setVictoryQuote] = useState<string | null>(null);
  const [matchHistory, setMatchHistory] = useState<PvpLocalHistoryEntry[]>(() =>
    loadPvpMatchHistory(currentUser.username)
  );
  const [tournament, setTournament] =
    useState<PvpTournamentBracketState | null>(() =>
      loadTournamentBracket(currentUser.username)
    );
  const victoryHandledMatchRef = useRef<string | null>(null);
  const playedPvpEventIdsRef = useRef<Set<string>>(new Set());
  const playedEmoteIdsRef = useRef<Set<string>>(new Set());
  const lastClashEndsAtRef = useRef<number | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    getCombatSoundEnabled()
  );
  const [voicesMuted, setVoicesMuted] = useState<boolean>(() =>
    loadSavedVoicesMuted()
  );
  const [pvpMode, setPvpMode] = useState<PvpVisualMode>(() => loadSavedPvpMode());
  const [arenaPref, setArenaPref] = useState<PvpArenaPreference>(() =>
    loadSavedPvpArena()
  );
  const [highPerf3D, setHighPerf3D] = useState<boolean>(() => loadSavedHighPerf());
  const [cameraPreset, setCameraPreset] = useState<PvpCameraPresetId>(() =>
    loadSavedCameraPreset()
  );
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [evolutionBanner, setEvolutionBanner] = useState<{
    id: string;
    username: string;
    stageName: string;
    color: string;
  } | null>(null);
  const evoBannerTimerRef = useRef<number | null>(null);
  const [ultTriggeredBy, setUltTriggeredBy] = useState<Record<string, boolean>>({});
  const clash3dMountRef = useRef<HTMLDivElement | null>(null);
  const clash3dCtrlRef = useRef<PvpClash3DController | null>(null);
  const animatedEventIdsRef = useRef<Set<string>>(new Set());
  const prevStageIdxRef = useRef<{ me: number; rival: number; matchId: string | null }>({
    me: 0,
    rival: 0,
    matchId: null,
  });

  // Real-time PvP 3D movement, joystick, keyboard, Ki charging & action cooldown state
  const [isChargingKi, setIsChargingKi] = useState(false);
  const isChargingKiRef = useRef(false);
  const [emotesTrayOpen, setEmotesTrayOpen] = useState(false);
  const [arenaMenuOpen, setArenaMenuOpen] = useState(false);
  const [evoInfoOpen, setEvoInfoOpen] = useState(false);
  const [hudTelemetry, setHudTelemetry] = useState<Pvp3DHudTelemetry | null>(null);
  const [floatingImpact, setFloatingImpact] = useState<{
    id: string;
    text: string;
    tone: 'critical' | 'normal' | 'dodge' | 'void';
  } | null>(null);
  const impactBannerTimerRef = useRef<number | null>(null);
  const emoteBannerTimerRef = useRef<number | null>(null);
  const btnTapGuardRef = useRef<Record<string, number>>({});
  const perfectDodgeUntilRef = useRef(0);
  const lastPerfectKiPulseRef = useRef(0);
  const [rtCooldowns, setRtCooldowns] = useState<{
    dashUntil: number;
    strikeUntil: number;
    specialUntil: number;
    guardUntil: number;
  }>({ dashUntil: 0, strikeUntil: 0, specialUntil: 0, guardUntil: 0 });
  const joyZoneRef = useRef<HTMLDivElement | null>(null);
  const joyPadRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const joyVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyFloatingPos, setJoyFloatingPos] = useState<{
    active: boolean;
    x: number;
    y: number;
  }>({ active: false, x: 0, y: 0 });
  const clashCooldownUntilRef = useRef(0);
  const wasClashActiveRef = useRef(false);
  const lastClashSyncSentRef = useRef(0);
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const lastSentPoseRef = useRef<{
    x: number;
    z: number;
    yaw: number;
    moving: boolean;
    dashing: boolean;
    chargingKi: boolean;
    ts: number;
  } | null>(null);

  const cleanupTransientClashState = useCallback(() => {
    stopAllCombatAudio();
    isChargingKiRef.current = false;
    setIsChargingKi(false);
    pressedKeysRef.current.clear();
    joyPointerIdRef.current = null;
    joyVecRef.current = { x: 0, y: 0 };
    setJoyFloatingPos({ active: false, x: 0, y: 0 });
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = 'translate(-50%, -50%)';
    }
    lastSentPoseRef.current = null;
    btnTapGuardRef.current = {};
    perfectDodgeUntilRef.current = 0;
    clash3dCtrlRef.current?.setLocalChargingKi(false);
    clash3dCtrlRef.current?.setLocalMoveInput(0, 0);
    setEmotesTrayOpen(false);
    setArenaMenuOpen(false);
    setEvoInfoOpen(false);
    setVisibleEmote(null);
    setFloatingImpact(null);
    setEvolutionBanner(null);
    setHudTelemetry(null);
    setRtCooldowns({ dashUntil: 0, strikeUntil: 0, specialUntil: 0, guardUntil: 0 });
    if (impactBannerTimerRef.current) {
      window.clearTimeout(impactBannerTimerRef.current);
      impactBannerTimerRef.current = null;
    }
    if (evoBannerTimerRef.current) {
      window.clearTimeout(evoBannerTimerRef.current);
      evoBannerTimerRef.current = null;
    }
    if (emoteBannerTimerRef.current) {
      window.clearTimeout(emoteBannerTimerRef.current);
      emoteBannerTimerRef.current = null;
    }
  }, []);

  useEffect(() => subscribeCombatSound(setSoundEnabled), []);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    setMatchHistory(loadPvpMatchHistory(currentUser.username));
    setTournament(loadTournamentBracket(currentUser.username));
  }, [currentUser.username]);

  useEffect(() => {
    return () => {
      cleanupTransientClashState();
      if (clash3dCtrlRef.current) {
        clash3dCtrlRef.current.dispose();
        clash3dCtrlRef.current = null;
      }
    };
  }, [cleanupTransientClashState]);

  const showImpactPopup = useCallback(
    (text: string, tone: 'critical' | 'normal' | 'dodge' | 'void') => {
      if (impactBannerTimerRef.current) {
        window.clearTimeout(impactBannerTimerRef.current);
      }
      setFloatingImpact({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text,
        tone,
      });
      impactBannerTimerRef.current = window.setTimeout(() => {
        setFloatingImpact(null);
      }, 1700);
    },
    []
  );

  useEffect(() => {
    if (!lastEmote || !lastEmote.id) return;
    setVisibleEmote(lastEmote);
    if (!playedEmoteIdsRef.current.has(lastEmote.id)) {
      playedEmoteIdsRef.current.add(lastEmote.id);
      playPvpEmoteSound(lastEmote.soundKey, `emote:${lastEmote.id}`);
    }
    const t = window.setTimeout(() => {
      setVisibleEmote((curr) => (curr?.id === lastEmote.id ? null : curr));
    }, 3200);
    return () => window.clearTimeout(t);
  }, [lastEmote?.id]);

  const toggleSound = () => {
    setCombatSoundEnabled(!soundEnabled);
  };

  const toggleVoicesMuted = () => {
    setVoicesMuted((prev) => {
      const next = !prev;
      if (next) stopCombatVoice();
      try {
        window.localStorage.setItem(PVP_VOICES_MUTED_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const changePvpMode = (nextMode: PvpVisualMode) => {
    if (nextMode === 'spirits') {
      cleanupTransientClashState();
    }
    setPvpMode(nextMode);
    try {
      window.localStorage.setItem(PVP_MODE_STORAGE_KEY, nextMode);
    } catch {
      // ignore storage errors
    }
  };

  const changeArenaPref = (nextArena: PvpArenaPreference) => {
    setArenaPref(nextArena);
    try {
      window.localStorage.setItem(PVP_ARENA_STORAGE_KEY, nextArena);
    } catch {
      // ignore storage errors
    }
  };

  const toggleHighPerf3D = () => {
    setHighPerf3D((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(PVP_HIGH_PERF_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const toggleCameraPreset = () => {
    setCameraPreset((prev) => {
      const next: PvpCameraPresetId =
        prev === 'elevated_wide' ? 'angled_chase' : 'elevated_wide';
      try {
        window.localStorage.setItem(PVP_CAMERA_PRESET_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const triggerLocalQuickEmote = useCallback(
    (em: { id: string; label: string; icon: string; phrase: string; soundKey: string }) => {
      if (soundEnabled) unlockPvpAudio();
      playPvpEmoteSound(em.soundKey);
      const localEv: PvpEmoteEvent = {
        id: `local_${em.id}_${Date.now()}`,
        sender: currentUser.username,
        emoteId: em.id,
        label: em.label,
        icon: em.icon,
        phrase: em.phrase,
        soundKey: em.soundKey,
        ts: Date.now(),
      };
      setVisibleEmote(localEv);
      if (emoteBannerTimerRef.current) {
        window.clearTimeout(emoteBannerTimerRef.current);
      }
      emoteBannerTimerRef.current = window.setTimeout(() => {
        setVisibleEmote((curr) => (curr?.id === localEv.id ? null : curr));
      }, 2800);
    },
    [currentUser.username, soundEnabled]
  );

  const equippedAccessories = useMemo(
    () => getEquippedAccessoriesList(currentUser.equippedAccessories),
    [currentUser.equippedAccessories]
  );

  const lv = getLevelInfo(currentUser.xp || 0);
  const st = getActiveCharacterStage(currentUser);
  const lobbyMoveset = getCharacterPhaseMoveset(
    currentUser.charId,
    st.effectiveLevel,
    st.stageName
  );
  const ownedEmotes = getUserOwnedPvpEmotes(currentUser);
  const dailyPvpXpEarned = getUserPvpDailyXpEarned(
    currentUser,
    toShopLocalDateKey(new Date())
  );
  const lobbyTrainingBonus = computeTrainingPvpBonus(
    currentUser.workoutsDone || 0,
    (currentUser.history || []).map((h) => h.date)
  );
  const myMaxHp = Math.round(
    185 +
      lv.level * 21 +
      (currentUser.workoutsDone || 0) * 5 +
      Object.keys(currentUser.prs || {}).length * 8
  );
  const myBaseAtk = Math.round(
    22 + lv.level * 4 + Math.min(26, (currentUser.workoutsDone || 0) * 1.4)
  );

  // Live 100ms tick for turn countdown, clash countdown, and 30s disconnect grace countdown
  useEffect(() => {
    if (!activeMatch || activeMatch.status !== 'active') return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 100);
    return () => window.clearInterval(id);
  }, [activeMatch?.id, activeMatch?.status]);

  // Trigger brief visual hit/action pulse + differentiated technique sound strictly once per event ID
  const activeMatchId = activeMatch?.id || null;
  const lastEvObj = activeMatch?.lastEvent || null;
  const lastEventId = lastEvObj?.id || null;

  useEffect(() => {
    playedPvpEventIdsRef.current.clear();
    animatedEventIdsRef.current.clear();
    lastClashEndsAtRef.current = null;
    setUltTriggeredBy({});
    if (!activeMatchId) {
      cleanupTransientClashState();
    } else {
      setEvolutionBanner(null);
      setHudTelemetry(null);
      setFloatingImpact(null);
    }
  }, [activeMatchId, cleanupTransientClashState]);

  useEffect(() => {
    if (!lastEventId || !lastEvObj || !activeMatch) return;
    setFlashEventId(lastEventId);

    if (
      lastEvObj.actor &&
      (lastEvObj.action === 'ultimate' || lastEvObj.action === 'clash_win')
    ) {
      setUltTriggeredBy((prev) =>
        prev[lastEvObj.actor] ? prev : { ...prev, [lastEvObj.actor]: true }
      );
    }

    if (!playedPvpEventIdsRef.current.has(lastEventId)) {
      playedPvpEventIdsRef.current.add(lastEventId);
      const actorFighter = activeMatch.players[lastEvObj.actor];
      const fallbackTargetName = activeMatch.playerOrder.find(
        (n) => n !== lastEvObj.actor
      );
      const targetName = lastEvObj.target || fallbackTargetName;
      const targetFighter = targetName ? activeMatch.players[targetName] : undefined;

      const actorMoveset = actorFighter
        ? getCharacterPhaseMoveset(
            actorFighter.charId,
            actorFighter.level,
            actorFighter.stageName
          )
        : undefined;

      const attackerActor = actorFighter
        ? {
            charId: actorFighter.charId,
            stageName: actorFighter.stageName,
            level: actorFighter.level,
            energyName: actorFighter.energyName,
          }
        : undefined;
      const defenderActor = targetFighter
        ? {
            charId: targetFighter.charId,
            stageName: targetFighter.stageName,
            level: targetFighter.level,
            energyName: targetFighter.energyName,
          }
        : undefined;

      const action = lastEvObj.action;
      if (action === 'ultimate' || action === 'clash_win') {
        playTechniqueCombatSound({
          slot: 'ultimate',
          skillName: lastEvObj.skillName || actorMoveset?.ultimate.name,
          attacker: attackerActor,
          defender: defenderActor,
          isCrit: Boolean(lastEvObj.crit),
          isBlocked: Boolean(lastEvObj.blocked),
          eventKey: `pvp_ev:${activeMatch.id}:${lastEventId}`,
        });
      } else if (action === 'special') {
        playTechniqueCombatSound({
          slot: 'special',
          skillName: lastEvObj.skillName || actorMoveset?.special.name,
          attacker: attackerActor,
          defender: defenderActor,
          isCrit: Boolean(lastEvObj.crit),
          isBlocked: Boolean(lastEvObj.blocked),
          eventKey: `pvp_ev:${activeMatch.id}:${lastEventId}`,
        });
      } else if (action === 'guard' || action === 'clash_reflect') {
        playTechniqueCombatSound({
          slot: action === 'clash_reflect' ? 'clash_reflect' : 'guard',
          skillName: lastEvObj.skillName || actorMoveset?.guard.name,
          attacker: attackerActor,
          defender: defenderActor,
          isBlocked: action === 'clash_reflect',
          eventKey: `pvp_ev:${activeMatch.id}:${lastEventId}`,
        });
      } else if (action === 'strike') {
        playTechniqueCombatSound({
          slot: 'physical',
          skillName: lastEvObj.skillName || actorMoveset?.physical.name,
          attacker: attackerActor,
          defender: defenderActor,
          isCrit: Boolean(lastEvObj.crit),
          isBlocked: Boolean(lastEvObj.blocked),
          eventKey: `pvp_ev:${activeMatch.id}:${lastEventId}`,
        });
      } else if (action === 'charge_ki') {
        if (lastEvObj.actor !== currentUser.username) {
          playTechniqueCombatSound({
            slot: 'charge',
            skillName: lastEvObj.skillName,
            attacker: attackerActor,
            eventKey: `pvp_ev:${activeMatch.id}:${lastEventId}`,
          });
        }
      } else if (action === 'meteor_hit') {
        if (lastEvObj.target !== currentUser.username) {
          playPvpMeteorImpactSound(lastEvObj.crit ? 'critical' : 'normal');
        }
        if (lastEvObj.damage && lastEvObj.damage > 0) {
          showImpactPopup(
            `☄️ ${lastEvObj.crit ? 'Meteorito Crítico' : 'Meteorito'}: ${lastEvObj.target || ''} -${lastEvObj.damage} HP`,
            lastEvObj.crit ? 'critical' : 'normal'
          );
        }
      } else if (action === 'void_fall') {
        playPvpMeteorImpactSound('critical');
        showImpactPopup(
          `🕳️ ${lastEvObj.actor || 'Un guerrero'} cayó al vacío`,
          'void'
        );
      }
    }

    const t = window.setTimeout(() => setFlashEventId(null), 700);
    return () => window.clearTimeout(t);
  }, [lastEventId, lastEvObj, activeMatch, currentUser.username]);

  // Play clash onset cue strictly once when a live clash begins
  const activeClashEndsAt = activeMatch?.clash?.endsAt || null;
  const activeClashInitiator = activeMatch?.clash?.initiator || null;
  useEffect(() => {
    if (!activeMatchId || !activeClashEndsAt || !activeClashInitiator || !activeMatch) {
      return;
    }
    if (lastClashEndsAtRef.current === activeClashEndsAt) return;
    lastClashEndsAtRef.current = activeClashEndsAt;
    const initFighter = activeMatch.players[activeClashInitiator];
    const initMoveset = initFighter
      ? getCharacterPhaseMoveset(
          initFighter.charId,
          initFighter.level,
          initFighter.stageName
        )
      : undefined;
    playTechniqueCombatSound({
      slot: 'charge',
      skillName: initMoveset?.ultimate.name,
      attacker: initFighter
        ? {
            charId: initFighter.charId,
            stageName: initFighter.stageName,
            level: initFighter.level,
          }
        : undefined,
      eventKey: `pvp_clash:${activeMatchId}:${activeClashEndsAt}`,
    });
  }, [activeMatchId, activeClashEndsAt, activeClashInitiator, activeMatch]);

  // Trigger victory quote + voice + fanfare (or defeat SFX) strictly once per finished match
  const activeMatchStatus = activeMatch?.status || null;
  const activeMatchWinner = activeMatch?.winner || null;
  const activeMeCharId = activeMatch?.players[currentUser.username]?.charId || currentUser.charId;
  const activeMeLevel = activeMatch?.players[currentUser.username]?.level || lv.level;
  useEffect(() => {
    if (!activeMatchId || activeMatchStatus !== 'finished') {
      if (!activeMatchId || activeMatchStatus === 'active') {
        victoryHandledMatchRef.current = null;
        setVictoryQuote(null);
      }
      return;
    }
    if (victoryHandledMatchRef.current === activeMatchId) return;
    victoryHandledMatchRef.current = activeMatchId;

    // Immediate clean input/loop shutdown on match finish without stopping victory audio
    isChargingKiRef.current = false;
    setIsChargingKi(false);
    pressedKeysRef.current.clear();
    joyPointerIdRef.current = null;
    joyVecRef.current = { x: 0, y: 0 };
    setJoyFloatingPos({ active: false, x: 0, y: 0 });
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = 'translate(-50%, -50%)';
    }
    clash3dCtrlRef.current?.setLocalChargingKi(false);
    clash3dCtrlRef.current?.setLocalMoveInput(0, 0);
    setEmotesTrayOpen(false);
    setArenaMenuOpen(false);
    setEvoInfoOpen(false);

    const didWin = activeMatchWinner === currentUser.username;
    const loggedXp = activeMatch?.xpRewards?.[currentUser.username] ?? 0;
    const loggedCoins = activeMatch?.coinRewards?.[currentUser.username] ?? 0;
    if (activeMatch) {
      const updatedHist = appendPvpMatchHistory(
        currentUser.username,
        activeMatch,
        didWin,
        loggedXp,
        loggedCoins
      );
      setMatchHistory(updatedHist);
    }

    if (didWin) {
      const winnerStage = getActiveCharacterStage(currentUser, activeMeCharId);
      const extraQuotes = getUserExtraVictoryQuotes(currentUser);
      const picked = pickRotatingVictoryQuote(
        winnerStage.char.id,
        winnerStage.char.anime,
        winnerStage.char.gender,
        extraQuotes
      );
      setVictoryQuote(picked.quote);
      playTechniqueCombatSound({
        slot: 'victory',
        attacker: {
          charId: winnerStage.char.id,
          stageName: winnerStage.stageName,
          level: activeMeLevel,
          anime: winnerStage.char.anime,
        },
        delayMs: 240,
        eventKey: `pvp_win:${activeMatchId}`,
      });
      if (!voicesMuted) {
        speakVictoryVoice(picked.quote, {
          ...picked.voice,
          gender: winnerStage.char.gender,
          delayMs: 650,
          eventKey: `pvp_voice:${activeMatchId}`,
        });
      }
    } else {
      setVictoryQuote(null);
      playTechniqueCombatSound({
        slot: 'defeat',
        delayMs: 240,
        eventKey: `pvp_lose:${activeMatchId}`,
      });
    }
  }, [
    activeMatch,
    activeMatchId,
    activeMatchStatus,
    activeMatchWinner,
    activeMeCharId,
    activeMeLevel,
    currentUser.username,
    voicesMuted,
  ]);

  // Choque Dimensional 3D lifecycle + live battle sync + evolutions
  const isClash3DActive = Boolean(
    activeMatch && pvpMode === 'clash3d' && !webglUnavailable
  );
  const resolvedArenaId = resolveMatchArenaId(arenaPref, activeMatchId);

  useEffect(() => {
    onClash3DFullscreenChange?.(isClash3DActive);
    return () => onClash3DFullscreenChange?.(false);
  }, [isClash3DActive, onClash3DFullscreenChange]);

  const buildClashSyncPayload = useCallback(
    (match: PvpMatchState) => {
      const meF = match.players[currentUser.username];
      const rName =
        match.playerOrder.find((n) => n !== currentUser.username) ||
        match.playerOrder[1];
      const rivalF = match.players[rName];
      if (!meF || !rivalF) return null;

      const meStage = resolveFighterBattleStage(
        meF,
        match.round,
        Boolean(ultTriggeredBy[meF.username])
      );
      const rivalStage = resolveFighterBattleStage(
        rivalF,
        match.round,
        Boolean(ultTriggeredBy[rivalF.username])
      );

      const meProfile = getChibiVisualProfile(
        meF.charId,
        meStage.stageName,
        meF.level,
        meStage.auraColor
      );
      const rivalProfile = getChibiVisualProfile(
        rivalF.charId,
        rivalStage.stageName,
        rivalF.level,
        rivalStage.auraColor
      );

      const meSpec: PvpFighterVisualSpec = {
        username: meF.username,
        charId: meF.charId,
        stageIndex: meStage.stageIndex,
        stageName: meStage.stageName,
        profile: meProfile,
        auraColor: meStage.auraColor,
        equippedAccessories,
        hpPct: Math.max(0, Math.round((meF.hp / Math.max(1, meF.maxHp)) * 100)),
        auraPct: meF.aura,
        guarding: meF.guarding,
      };
      const rivalSpec: PvpFighterVisualSpec = {
        username: rivalF.username,
        charId: rivalF.charId,
        stageIndex: rivalStage.stageIndex,
        stageName: rivalStage.stageName,
        profile: rivalProfile,
        auraColor: rivalStage.auraColor,
        hpPct: Math.max(
          0,
          Math.round((rivalF.hp / Math.max(1, rivalF.maxHp)) * 100)
        ),
        auraPct: rivalF.aura,
        guarding: rivalF.guarding,
      };

      const turnMsLeft = match.turnEndsAt
        ? Math.max(0, match.turnEndsAt - Date.now())
        : match.turnDurationMs || 22000;
      const myTaps = match.clash?.taps[currentUser.username] || 0;
      const rivalTaps = match.clash?.taps[rName] || 0;
      const tot = myTaps + rivalTaps;
      const balance = tot > 0 ? myTaps / tot : 0.5;
      const turnSide: 'me' | 'rival' | null =
        match.status === 'active' && !match.clash && !match.realtime
          ? match.turn === currentUser.username
            ? 'me'
            : 'rival'
          : null;

      return {
        me: meSpec,
        rival: rivalSpec,
        equippedPet: null,
        turnSide,
        turnUrgent: !match.realtime && Math.ceil(turnMsLeft / 1000) <= 6,
        realtimeMode: Boolean(isClash3DActive || match.realtime),
        clashActive: Boolean(match.clash),
        clashBalance: Math.max(0.08, Math.min(0.92, balance)),
        clashColor: meStage.auraColor || '#FACC15',
        matchStatus: match.status,
        winnerSide:
          match.status === 'finished' && match.winner
            ? match.winner === currentUser.username
              ? ('me' as const)
              : ('rival' as const)
            : null,
        round: match.round,
        startedAt: match.startedAt,
        floorSeed: match.floorSeed,
      };
    },
    [currentUser.username, equippedAccessories, isClash3DActive, ultTriggeredBy]
  );

  // Mount & dispose 3D arena per match when Choque Dimensional 3D is active
  useEffect(() => {
    if (!isClash3DActive || !activeMatch || !clash3dMountRef.current) {
      if (clash3dCtrlRef.current) {
        clash3dCtrlRef.current.dispose();
        clash3dCtrlRef.current = null;
      }
      return;
    }

    const initialPayload = buildClashSyncPayload(activeMatch);
    if (!initialPayload) return;

    prevStageIdxRef.current = {
      me: initialPayload.me.stageIndex,
      rival: initialPayload.rival.stageIndex,
      matchId: activeMatch.id,
    };

    try {
      const ctrl = new PvpClash3DController({
        mountEl: clash3dMountRef.current,
        arenaId: resolvedArenaId,
        initialState: initialPayload,
        cameraPreset,
        highPerformance: highPerf3D,
        onMeteorImpact: (variant, hitPlayer, dodgedClose) => {
          playPvpMeteorImpactSound(variant);
          if (hitPlayer) {
            showImpactPopup(
              variant === 'critical'
                ? '☄️ ¡IMPACTO DE METEORITO CRÍTICO!'
                : '☄️ ¡Impacto de Meteorito!',
              variant === 'critical' ? 'critical' : 'normal'
            );
            onSendRealtimeHazard?.(
              activeMatch.id,
              variant === 'critical' ? 'meteor_critical' : 'meteor_normal'
            );
          } else if (dodgedClose) {
            showImpactPopup('💨 ¡Meteorito esquivado!', 'dodge');
          }
        },
        onPerfectDodge: (source) => {
          const now = Date.now();
          perfectDodgeUntilRef.current = now + 2400;
          setRtCooldowns((prev) => ({
            ...prev,
            strikeUntil: Math.max(0, prev.strikeUntil - 240),
            specialUntil: Math.max(0, prev.specialUntil - 260),
          }));
          if (soundEnabled) unlockPvpAudio();
          playTechniqueCombatSound({
            slot: 'guard',
            isBlocked: true,
            eventKey: `pvp_pdodge_${activeMatch.id}_${Math.floor(now / 350)}`,
          });
          showImpactPopup(
            source === 'meteor'
              ? '⚡ ¡ESQUIVA JUSTA DE METEORITO! +Ki y Contraataque'
              : '⚡ ¡ESQUIVA PERFECTA! +Ki y Ventana de Contraataque',
            'dodge'
          );
          if (now - lastPerfectKiPulseRef.current >= 300) {
            lastPerfectKiPulseRef.current = now;
            onSendRealtimeAction?.(activeMatch.id, 'charge_ki');
          }
        },
        onVoidFall: () => {
          showImpactPopup('🕳️ ¡Caída al vacío!', 'void');
          onSendRealtimeHazard?.(activeMatch.id, 'void_fall');
        },
        onTelemetry: (next) => {
          setHudTelemetry((prev) => {
            if (
              prev &&
              prev.elapsedSec === next.elapsedSec &&
              prev.floorPhase === next.floorPhase &&
              prev.secondsToFloorBreak === next.secondsToFloorBreak &&
              prev.openHolesCount === next.openHolesCount &&
              prev.crackingCount === next.crackingCount &&
              prev.standingOnCrackingTile === next.standingOnCrackingTile &&
              prev.isFalling === next.isFalling &&
              prev.rivalIndicator.active === next.rivalIndicator.active &&
              prev.rivalIndicator.edgeX === next.rivalIndicator.edgeX &&
              prev.rivalIndicator.edgeY === next.rivalIndicator.edgeY &&
              prev.rivalIndicator.angleDeg === next.rivalIndicator.angleDeg &&
              prev.rivalIndicator.distanceM === next.rivalIndicator.distanceM
            ) {
              return prev;
            }
            return next;
          });
        },
        onWebGlFallback: () => {
          setWebglUnavailable(true);
        },
      });
      clash3dCtrlRef.current = ctrl;
    } catch {
      setWebglUnavailable(true);
    }

    return () => {
      if (clash3dCtrlRef.current) {
        clash3dCtrlRef.current.dispose();
        clash3dCtrlRef.current = null;
      }
    };
    // Mount once per match/mode toggle; dynamic state updates flow through syncStateSnapshot & setArenaTheme
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMatchId, isClash3DActive]);

  useEffect(() => {
    const ctrl = clash3dCtrlRef.current;
    if (!ctrl || !isClash3DActive) return;
    ctrl.setArenaTheme(resolvedArenaId);
  }, [resolvedArenaId, isClash3DActive]);

  useEffect(() => {
    const ctrl = clash3dCtrlRef.current;
    if (!ctrl || !isClash3DActive) return;
    ctrl.setHighPerformance(highPerf3D);
  }, [highPerf3D, isClash3DActive]);

  useEffect(() => {
    const ctrl = clash3dCtrlRef.current;
    if (!ctrl || !isClash3DActive) return;
    ctrl.setCameraPreset(cameraPreset);
  }, [cameraPreset, isClash3DActive]);

  useEffect(() => {
    const ctrl = clash3dCtrlRef.current;
    if (!ctrl || !activeMatch || !isClash3DActive) return;
    const nextState = buildClashSyncPayload(activeMatch);
    if (!nextState) return;
    ctrl.syncStateSnapshot(nextState);

    if (prevStageIdxRef.current.matchId === activeMatch.id) {
      if (nextState.me.stageIndex > prevStageIdxRef.current.me) {
        prevStageIdxRef.current.me = nextState.me.stageIndex;
        ctrl.triggerEvolution('me', nextState.me, nextState.me.auraColor);
        playTechniqueCombatSound({
          slot: 'charge',
          attacker: {
            charId: nextState.me.charId,
            stageName: nextState.me.stageName,
          },
          eventKey: `pvp_evo_me_${activeMatch.id}_${nextState.me.stageIndex}`,
        });
        if (!voicesMuted) {
          const charDef = getCharacterStage(nextState.me.charId, 1).char;
          const cat = getVictoryCatalogForCharacter(
            charDef.id,
            charDef.anime,
            charDef.gender
          );
          speakVictoryVoice(`¡${nextState.me.stageName}!`, {
            ...cat.voice,
            gender: charDef.gender,
            eventKey: `pvp_evo_voice_me_${activeMatch.id}_${nextState.me.stageIndex}`,
          });
        }
        setEvolutionBanner({
          id: `me_${nextState.me.stageIndex}`,
          username: nextState.me.username,
          stageName: nextState.me.stageName,
          color: nextState.me.auraColor,
        });
        if (evoBannerTimerRef.current) window.clearTimeout(evoBannerTimerRef.current);
        evoBannerTimerRef.current = window.setTimeout(() => setEvolutionBanner(null), 2600);
      }

      if (nextState.rival.stageIndex > prevStageIdxRef.current.rival) {
        prevStageIdxRef.current.rival = nextState.rival.stageIndex;
        ctrl.triggerEvolution('rival', nextState.rival, nextState.rival.auraColor);
        playTechniqueCombatSound({
          slot: 'charge',
          attacker: {
            charId: nextState.rival.charId,
            stageName: nextState.rival.stageName,
          },
          eventKey: `pvp_evo_rival_${activeMatch.id}_${nextState.rival.stageIndex}`,
        });
        setEvolutionBanner({
          id: `rival_${nextState.rival.stageIndex}`,
          username: nextState.rival.username,
          stageName: nextState.rival.stageName,
          color: nextState.rival.auraColor,
        });
        if (evoBannerTimerRef.current) window.clearTimeout(evoBannerTimerRef.current);
        evoBannerTimerRef.current = window.setTimeout(() => setEvolutionBanner(null), 2600);
      }
    }

    const ev = activeMatch.lastEvent;
    if (ev && ev.id && !animatedEventIdsRef.current.has(ev.id)) {
      animatedEventIdsRef.current.add(ev.id);
      const actorSide: 'me' | 'rival' =
        ev.actor === currentUser.username ? 'me' : 'rival';
      const targetSide: 'me' | 'rival' = actorSide === 'me' ? 'rival' : 'me';
      ctrl.triggerAction({
        eventId: ev.id,
        actorSide,
        targetSide,
        kind: ev.action,
        skillName: ev.skillName,
        accentColor:
          ev.auraColor ||
          (actorSide === 'me'
            ? nextState.me.auraColor
            : nextState.rival.auraColor),
        crit: ev.crit,
        blocked: ev.blocked,
        damage: ev.damage,
      });
    }
  }, [
    activeMatch,
    buildClashSyncPayload,
    currentUser.username,
    isClash3DActive,
    nowMs,
    voicesMuted,
  ]);

  // Sync realtime mode flag with server when switching between Choque 3D & Clásico during an active match
  useEffect(() => {
    if (!activeMatchId || activeMatchStatus !== 'active') return;
    onSendRealtimeMode?.(activeMatchId, isClash3DActive);
  }, [activeMatchId, activeMatchStatus, isClash3DActive, onSendRealtimeMode]);

  // Subscribe to opponent 15Hz real-time movement poses without causing React re-renders
  useEffect(() => {
    if (!isClash3DActive || !onSubscribeRivalPose) return;
    return onSubscribeRivalPose((pose) => {
      clash3dCtrlRef.current?.applyRivalPose(pose);
    });
  }, [isClash3DActive, onSubscribeRivalPose]);

  // Merge touch joystick + WASD/Arrow keys and forward into 3D controller
  const flushCombinedMoveInput = useCallback(() => {
    const ctrl = clash3dCtrlRef.current;
    if (!ctrl) return;
    let kx = 0;
    let ky = 0;
    const keys = pressedKeysRef.current;
    if (keys.has('w') || keys.has('arrowup')) ky -= 1;
    if (keys.has('s') || keys.has('arrowdown')) ky += 1;
    if (keys.has('a') || keys.has('arrowleft')) kx -= 1;
    if (keys.has('d') || keys.has('arrowright')) kx += 1;
    const x = Math.max(-1, Math.min(1, joyVecRef.current.x + kx));
    const y = Math.max(-1, Math.min(1, joyVecRef.current.y + ky));
    ctrl.setLocalMoveInput(x, y);
  }, []);

  const triggerRealtimeMoveAction = useCallback(
    (action: 'strike' | 'special' | 'guard' | 'ultimate' | 'dash') => {
      if (!activeMatch || activeMatch.status !== 'active' || activeMatch.clash) return;
      const now = Date.now();
      if (now < clashCooldownUntilRef.current) return;
      // Ghost-tap prevention: reject spurious bounce within 95ms on the same control
      const lastTap = btnTapGuardRef.current[action] || 0;
      if (now - lastTap < 95) return;
      btnTapGuardRef.current[action] = now;

      const meFighter = activeMatch.players[currentUser.username];
      if (!meFighter) return;

      if (action === 'dash') {
        if (now < rtCooldowns.dashUntil) return;
        if (soundEnabled) unlockPvpAudio();
        setRtCooldowns((prev) => ({ ...prev, dashUntil: now + 850 }));
        clash3dCtrlRef.current?.triggerLocalDash();
        if (onSendRealtimeAction) {
          onSendRealtimeAction(activeMatch.id, 'dash');
        }
        return;
      }

      if (action === 'strike') {
        if (now < rtCooldowns.strikeUntil) return;
        if (soundEnabled) unlockPvpAudio();
        const counterFast = now < perfectDodgeUntilRef.current;
        if (counterFast) perfectDodgeUntilRef.current = 0;
        setRtCooldowns((prev) => ({
          ...prev,
          strikeUntil: now + (counterFast ? 260 : 430),
        }));
        if (onSendRealtimeAction) {
          onSendRealtimeAction(activeMatch.id, 'strike');
        } else {
          onSendAction(activeMatch.id, 'strike');
        }
        return;
      }

      if (action === 'special') {
        if (now < rtCooldowns.specialUntil || meFighter.aura < 40) return;
        if (soundEnabled) unlockPvpAudio();
        const counterFast = now < perfectDodgeUntilRef.current;
        if (counterFast) perfectDodgeUntilRef.current = 0;
        setRtCooldowns((prev) => ({
          ...prev,
          specialUntil: now + (counterFast ? 680 : 950),
        }));
        if (onSendRealtimeAction) {
          onSendRealtimeAction(activeMatch.id, 'special');
        } else {
          onSendAction(activeMatch.id, 'special');
        }
        return;
      }

      if (action === 'guard') {
        if (now < rtCooldowns.guardUntil) return;
        if (soundEnabled) unlockPvpAudio();
        setRtCooldowns((prev) => ({ ...prev, guardUntil: now + 1100 }));
        clash3dCtrlRef.current?.triggerLocalEsquiva();
        if (onSendRealtimeAction) {
          onSendRealtimeAction(activeMatch.id, 'guard');
        } else {
          onSendAction(activeMatch.id, 'guard');
        }
        return;
      }

      if (action === 'ultimate') {
        if (meFighter.aura < 100) return;
        if (soundEnabled) unlockPvpAudio();
        if (onSendRealtimeAction) {
          onSendRealtimeAction(activeMatch.id, 'ultimate');
        } else {
          onSendAction(activeMatch.id, 'ultimate');
        }
      }
    },
    [
      activeMatch,
      currentUser.username,
      onSendAction,
      onSendRealtimeAction,
      rtCooldowns,
      soundEnabled,
    ]
  );

  const stopChargingKi = useCallback(() => {
    if (!isChargingKiRef.current) return;
    isChargingKiRef.current = false;
    setIsChargingKi(false);
    clash3dCtrlRef.current?.setLocalChargingKi(false);
  }, []);

  const startChargingKi = useCallback(() => {
    if (!activeMatch || activeMatch.status !== 'active' || activeMatch.clash) return;
    if (soundEnabled) unlockPvpAudio();
    if (!isChargingKiRef.current) {
      isChargingKiRef.current = true;
      setIsChargingKi(true);
      clash3dCtrlRef.current?.setLocalChargingKi(true);
      const meFighter = activeMatch.players[currentUser.username];
      playTechniqueCombatSound({
        slot: 'charge',
        attacker: meFighter
          ? {
              charId: meFighter.charId,
              stageName: meFighter.stageName,
              level: meFighter.level,
            }
          : undefined,
      });
    }
    onSendRealtimeAction?.(activeMatch.id, 'charge_ki');
  }, [activeMatch, currentUser.username, onSendRealtimeAction, soundEnabled]);

  // Continuous Ki Charging loop while holding Cargar Ki
  useEffect(() => {
    if (
      !isChargingKi ||
      !isClash3DActive ||
      !activeMatch ||
      activeMatch.status !== 'active' ||
      activeMatch.clash
    ) {
      if (isChargingKi) stopChargingKi();
      return;
    }
    const meFighter = activeMatch.players[currentUser.username];
    if (meFighter && meFighter.aura >= 100) {
      return;
    }
    const id = window.setInterval(() => {
      onSendRealtimeAction?.(activeMatch.id, 'charge_ki');
      if (soundEnabled) {
        playTechniqueCombatSound({
          slot: 'charge',
          attacker: meFighter
            ? {
                charId: meFighter.charId,
                stageName: meFighter.stageName,
                level: meFighter.level,
              }
            : undefined,
        });
      }
    }, 260);
    return () => window.clearInterval(id);
  }, [
    activeMatch,
    currentUser.username,
    isChargingKi,
    isClash3DActive,
    onSendRealtimeAction,
    soundEnabled,
    stopChargingKi,
  ]);

  // Throttled 13Hz local 3D pose emitter over /ws/pvp
  useEffect(() => {
    if (!isClash3DActive || !activeMatch || activeMatch.status !== 'active' || !onSendRealtimePose) {
      lastSentPoseRef.current = null;
      return;
    }
    const id = window.setInterval(() => {
      const pose = clash3dCtrlRef.current?.getLocalPose();
      if (!pose) return;
      const now = Date.now();
      const prev = lastSentPoseRef.current;
      const changed =
        !prev ||
        Math.abs(prev.x - pose.x) > 0.025 ||
        Math.abs(prev.z - pose.z) > 0.025 ||
        Math.abs(prev.yaw - pose.yaw) > 0.04 ||
        prev.moving !== pose.moving ||
        prev.dashing !== pose.dashing ||
        prev.chargingKi !== pose.chargingKi ||
        now - prev.ts > 500;
      if (!changed) return;
      lastSentPoseRef.current = { ...pose, ts: now };
      onSendRealtimePose(activeMatch.id, pose);
    }, 75);
    return () => window.clearInterval(id);
  }, [activeMatch, isClash3DActive, onSendRealtimePose]);

  // Clash lifecycle safety: clean joystick & charge on clash start, ghost-tap cooldown on clash end, anti-stall sync
  const hasActiveClash = Boolean(activeMatch?.clash);
  useEffect(() => {
    if (hasActiveClash) {
      wasClashActiveRef.current = true;
      joyPointerIdRef.current = null;
      joyVecRef.current = { x: 0, y: 0 };
      setJoyFloatingPos({ active: false, x: 0, y: 0 });
      if (joyKnobRef.current) {
        joyKnobRef.current.style.transform = 'translate(-50%, -50%)';
      }
      flushCombinedMoveInput();
      stopChargingKi();
    } else if (wasClashActiveRef.current) {
      wasClashActiveRef.current = false;
      clashCooldownUntilRef.current = Date.now() + 420;
    }
  }, [hasActiveClash, flushCombinedMoveInput, stopChargingKi]);

  useEffect(() => {
    if (
      !isClash3DActive ||
      !activeMatch ||
      activeMatch.status !== 'active' ||
      !activeMatch.clash ||
      !onSendClashSync
    ) {
      return;
    }
    if (nowMs > activeMatch.clash.endsAt + 1250) {
      const now = Date.now();
      if (now - lastClashSyncSentRef.current > 850) {
        lastClashSyncSentRef.current = now;
        onSendClashSync(activeMatch.id);
      }
    }
  }, [activeMatch, isClash3DActive, nowMs, onSendClashSync]);

  // Clean up joystick & Ki charging cleanly on window blur / tab switch / pointer release
  useEffect(() => {
    if (!isClash3DActive || !activeMatch || activeMatch.status !== 'active') {
      pressedKeysRef.current.clear();
      return;
    }

    const onBlurOrHide = () => {
      pressedKeysRef.current.clear();
      joyVecRef.current = { x: 0, y: 0 };
      joyPointerIdRef.current = null;
      setJoyFloatingPos({ active: false, x: 0, y: 0 });
      if (joyKnobRef.current) {
        joyKnobRef.current.style.transform = 'translate(-50%, -50%)';
      }
      flushCombinedMoveInput();
      stopChargingKi();
    };

    const onVisibility = () => {
      if (document.hidden) onBlurOrHide();
    };

    window.addEventListener('blur', onBlurOrHide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', onBlurOrHide);
      document.removeEventListener('visibilitychange', onVisibility);
      pressedKeysRef.current.clear();
      stopChargingKi();
    };
  }, [
    activeMatch,
    flushCombinedMoveInput,
    isClash3DActive,
    stopChargingKi,
  ]);

  const handleCopyRoomCode = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      onToast(`Código ${roomCode} copiado al portapapeles.`);
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      onToast(`Comparte este código: ${roomCode}`);
    }
  };

  const handleShareRoomCode = async () => {
    if (!roomCode) return;
    const shareText = `⚡ ¡Te reto en AnimeFit PvP! Entra con el código: ${roomCode}`;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: 'Duelo PvP en AnimeFit',
          text: shareText,
        });
        setSharedCode(true);
        window.setTimeout(() => setSharedCode(false), 2200);
        return;
      }
    } catch {
      // Fallback to clipboard copy cleanly if share was dismissed or unsupported in iframe
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setSharedCode(true);
      onToast(`Invitación con código ${roomCode} copiada para compartir.`);
      window.setTimeout(() => setSharedCode(false), 2200);
    } catch {
      onToast(`Comparte este código: ${roomCode}`);
    }
  };

  const unreadFriendCount = useMemo(
    () =>
      (currentUser.friendNotifications || []).filter(
        (n) => !n.read && n.fromUsername !== currentUser.username
      ).length,
    [currentUser.friendNotifications, currentUser.username]
  );

  if (activeMatch) {
    const me = activeMatch.players[currentUser.username];
    const rivalName =
      activeMatch.playerOrder.find((n) => n !== currentUser.username) ||
      activeMatch.playerOrder[1];
    const rival = activeMatch.players[rivalName];

    const myPct = me ? Math.max(0, Math.round((me.hp / me.maxHp) * 100)) : 0;
    const rivalPct = rival
      ? Math.max(0, Math.round((rival.hp / rival.maxHp) * 100))
      : 0;
    const isMyTurn =
      activeMatch.status === 'active' &&
      !activeMatch.clash &&
      activeMatch.turn === currentUser.username;

    const rivalStatus = activeMatch.playerStatus?.[rivalName];
    const rivalOnlineInPresence = onlineUsers.some((u) => u.username === rivalName);
    const rivalConnected =
      rivalStatus !== undefined ? rivalStatus.connected : rivalOnlineInPresence;
    const rivalGraceSec =
      !rivalConnected && rivalStatus?.reconnectingUntil
        ? Math.max(0, Math.ceil((rivalStatus.reconnectingUntil - nowMs) / 1000))
        : null;

    const turnDurationMs = activeMatch.turnDurationMs || 22000;
    const turnMsLeft = activeMatch.turnEndsAt
      ? Math.max(0, activeMatch.turnEndsAt - nowMs)
      : turnDurationMs;
    const turnSecLeft = Math.ceil(turnMsLeft / 1000);
    const turnPct = Math.max(
      0,
      Math.min(100, Math.round((turnMsLeft / turnDurationMs) * 100))
    );

    const clashSecondsLeft = activeMatch.clash
      ? Math.max(0, activeMatch.clash.endsAt - nowMs)
      : 0;
    const myTaps = activeMatch.clash?.taps[currentUser.username] || 0;
    const rivalTaps = activeMatch.clash?.taps[rivalName] || 0;
    const totalTaps = Math.max(1, myTaps + rivalTaps);
    const clashBalancePct = Math.round((myTaps / totalTaps) * 100);

    const iWon = activeMatch.winner === currentUser.username;
    const lastEv = activeMatch.lastEvent;
    const isFlashing = Boolean(lastEv && flashEventId === lastEv.id);
    const showElementFlash = Boolean(
      isFlashing &&
        lastEv &&
        (lastEv.action === 'special' ||
          lastEv.action === 'ultimate' ||
          lastEv.action === 'clash_win' ||
          lastEv.crit)
    );
    const flashAccent = lastEv?.auraColor || st.char.auraColor || '#FACC15';
    const myMoveset = me
      ? getCharacterPhaseMoveset(me.charId, me.level, me.stageName)
      : lobbyMoveset;
    const myEnergy = myMoveset.energy;
    const rivalMoveset = rival
      ? getCharacterPhaseMoveset(rival.charId, rival.level, rival.stageName)
      : lobbyMoveset;
    const rivalEnergy = rivalMoveset.energy;
    const clashInitiator = activeMatch.clash
      ? activeMatch.players[activeMatch.clash.initiator]
      : null;
    const clashEnergy = clashInitiator
      ? getCharacterPhaseMoveset(
          clashInitiator.charId,
          clashInitiator.level,
          clashInitiator.stageName
        ).energy
      : myEnergy;
    const myTotalDamage = activeMatch.damageDealt?.[currentUser.username] ?? 0;
    const rivalTotalDamage = activeMatch.damageDealt?.[rivalName] ?? 0;
    const isPublicMatch = activeMatch.matchKind === 'public_random';
    const myXpEarned =
      activeMatch.xpRewards?.[currentUser.username] ?? 0;
    const myCoinsEarned =
      activeMatch.coinRewards?.[currentUser.username] ?? 0;
    const myRewardNotice =
      activeMatch.xpCapNotices?.[currentUser.username] || null;
    const winnerPlayer = activeMatch.winner
      ? activeMatch.players[activeMatch.winner]
      : null;
    const winnerFinisher = winnerPlayer?.cosmetics?.pvpFinisher;

    const rematchList = activeMatch.rematchRequestedBy || [];
    const iRequestedRematch = rematchList.includes(currentUser.username);
    const rivalRequestedRematch = rematchList.includes(rivalName);

    const meBattleStage = me
      ? resolveFighterBattleStage(
          me,
          activeMatch.round,
          Boolean(ultTriggeredBy[me.username])
        )
      : null;
    const rivalBattleStage = rival
      ? resolveFighterBattleStage(
          rival,
          activeMatch.round,
          Boolean(ultTriggeredBy[rival.username])
        )
      : null;
    const activeArenaMeta = PVP_ARENA_THEMES[resolvedArenaId];

    const updateJoyFromPointer = (clientX: number, clientY: number) => {
      const pad = joyPadRef.current;
      if (!pad) return;
      const rect = pad.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = Math.max(24, rect.width * 0.36);
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(maxR, dist);
      const angle = dist > 0.001 ? Math.atan2(dy, dx) : 0;
      const nx = dist > 2 ? (Math.cos(angle) * clampedDist) / maxR : 0;
      const ny = dist > 2 ? (Math.sin(angle) * clampedDist) / maxR : 0;
      joyVecRef.current = { x: nx, y: ny };
      if (joyKnobRef.current) {
        const kx = Math.cos(angle) * clampedDist;
        const ky = Math.sin(angle) * clampedDist;
        joyKnobRef.current.style.transform = `translate(calc(-50% + ${kx.toFixed(1)}px), calc(-50% + ${ky.toFixed(1)}px))`;
      }
      flushCombinedMoveInput();
    };

    const resetJoystick = () => {
      joyPointerIdRef.current = null;
      joyVecRef.current = { x: 0, y: 0 };
      setJoyFloatingPos({ active: false, x: 0, y: 0 });
      if (joyKnobRef.current) {
        joyKnobRef.current.style.transform = 'translate(-50%, -50%)';
      }
      flushCombinedMoveInput();
    };

    if (isClash3DActive && me && rival) {
      const dashLeftMs = Math.max(0, rtCooldowns.dashUntil - nowMs);
      const strikeLeftMs = Math.max(0, rtCooldowns.strikeUntil - nowMs);
      const specialLeftMs = Math.max(0, rtCooldowns.specialUntil - nowMs);
      const guardLeftMs = Math.max(0, rtCooldowns.guardUntil - nowMs);
      const myClashSkill = activeMatch.clash
        ? activeMatch.clash.initiator === currentUser.username
          ? activeMatch.clash.initiatorSkill || myMoveset.ultimate.name
          : activeMatch.clash.defenderSkill || myMoveset.ultimate.name
        : myMoveset.ultimate.name;
      const rivalClashSkill = activeMatch.clash
        ? activeMatch.clash.initiator === rivalName
          ? activeMatch.clash.initiatorSkill || rivalMoveset.ultimate.name
          : activeMatch.clash.defenderSkill || rivalMoveset.ultimate.name
        : rivalMoveset.ultimate.name;

      return (
        <div className="fixed inset-0 z-50 bg-[#04060B] text-[#F8FAFC] flex flex-col overflow-hidden select-none">
          {/* Full-Area Edge-to-Edge 3D Arena Stage (zero backdrop-filter over WebGL) */}
          <div
            ref={clash3dMountRef}
            className="absolute inset-0 w-full h-full bg-[#04060B]"
          />

          {/* Compact Slim Top HUD Strip (z-30 so utility buttons work during screen-wide clash taps) */}
          <header
            onPointerDown={(e) => e.stopPropagation()}
            className="relative z-30 px-2 py-1.5 sm:px-3 sm:py-2 bg-[#070910]/92 border-b border-[#E62129]/45"
          >
            <div className="max-w-6xl mx-auto flex flex-col gap-1">
              <div className="grid grid-cols-2 md:grid-cols-[1fr_auto_1fr] items-center gap-2">
                {/* Player Status Compact */}
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <CharacterAvatar
                    charId={me.charId}
                    stageName={meBattleStage?.stageName || me.stageName}
                    level={me.level}
                    frameId={currentUser.equippedCosmetics?.frameId}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1 text-[10.5px] sm:text-xs font-black leading-tight">
                      <span className="text-[#FACC15] truncate">
                        {me.cosmetics?.emblemIcon ? `${me.cosmetics.emblemIcon} ` : ''}
                        {me.username}
                      </span>
                      <span className="text-[#E2E8F0] tabular-nums shrink-0">
                        {me.hp}/{me.maxHp}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#030407] border border-[#26161B] overflow-hidden mt-0.5">
                      <div
                        className="h-full bg-[#22C55E] transition-all duration-150"
                        style={{ width: `${myPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1 mt-0.5 text-[9.5px] font-black leading-none">
                      <span
                        className="truncate"
                        style={{ color: meBattleStage?.auraColor || '#FACC15' }}
                      >
                        {meBattleStage?.stageName || me.stageName}
                      </span>
                      <span className="text-[#FACC15] tabular-nums shrink-0">
                        {myEnergy.shortName} {me.aura}%
                      </span>
                    </div>
                    <div className="h-1 rounded-full bg-[#030407] overflow-hidden mt-0.5">
                      <div
                        className="h-full transition-all duration-150"
                        style={{
                          width: `${me.aura}%`,
                          background: 'linear-gradient(90deg, #E62129, #FACC15)',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Discreet Center Mode Tag + Utility Controls (Desktop inline, mobile row below) */}
                <div className="hidden md:flex flex-col items-center justify-center gap-1 px-2">
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#FCA5A5] whitespace-nowrap">
                    ⚔️ Choque 3D · {activeArenaMeta.icon} {activeArenaMeta.shortName} · Tiempo Real
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setArenaMenuOpen((v) => !v)}
                      className="min-h-[26px] px-2 rounded-lg bg-[#140B0E] border border-[#E62129]/45 text-[10px] font-black text-[#FACC15]"
                    >
                      {activeArenaMeta.icon} Escenario
                    </button>
                    <button
                      type="button"
                      onClick={toggleHighPerf3D}
                      title="Optimizar FPS y batería en celular"
                      className={`min-h-[26px] px-2 rounded-lg border text-[10px] font-black ${
                        highPerf3D
                          ? 'bg-[#251A06] border-[#FACC15]/60 text-[#FDE047]'
                          : 'bg-[#101218] border-[#2A1C21] text-[#CBD5E1]'
                      }`}
                    >
                      ⚡ {highPerf3D ? 'Alto rend.' : 'Calidad'}
                    </button>
                    <button
                      type="button"
                      onClick={toggleSound}
                      aria-label={soundEnabled ? 'Silenciar efectos' : 'Activar efectos'}
                      className="min-h-[26px] w-[26px] rounded-lg bg-[#101218] border border-[#2A1C21] flex items-center justify-center text-[#FCA5A5]"
                    >
                      {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-[#71717A]" />}
                    </button>
                    <button
                      type="button"
                      onClick={toggleVoicesMuted}
                      aria-label={voicesMuted ? 'Activar voces' : 'Silenciar voces'}
                      className="min-h-[26px] w-[26px] rounded-lg bg-[#101218] border border-[#2A1C21] flex items-center justify-center text-[#FACC15]"
                    >
                      {voicesMuted ? <MicOff className="w-3.5 h-3.5 text-[#71717A]" /> : <Mic className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => changePvpMode('spirits')}
                      className="min-h-[26px] px-2 rounded-lg bg-[#121216] border border-[#3F3F46] hover:border-[#E62129] text-[10px] font-black text-[#E4E4E7]"
                    >
                      🃏 Clásico
                    </button>
                    {activeMatch.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => {
                          cleanupTransientClashState();
                          onForfeitMatch(activeMatch.id);
                        }}
                        className="min-h-[26px] px-2 rounded-lg bg-[#2A0A0E] border border-[#E62129]/65 text-[10px] font-black text-[#FCA5A5]"
                      >
                        Salir
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          cleanupTransientClashState();
                          onClearMatch();
                        }}
                        className="min-h-[26px] px-2 rounded-lg bg-[#E62129] text-[10px] font-black text-white"
                      >
                        Lobby
                      </button>
                    )}
                  </div>
                </div>

                {/* Rival Status Compact */}
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 justify-end">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1 text-[10.5px] sm:text-xs font-black leading-tight">
                      <span className="text-[#FCA5A5] tabular-nums shrink-0">
                        {rival.hp}/{rival.maxHp}
                      </span>
                      <span className="text-[#F1F5F9] truncate flex items-center gap-1 justify-end">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            rivalConnected ? 'bg-[#22C55E]' : 'bg-[#FACC15] animate-pulse'
                          }`}
                        />
                        {rival.username}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#030407] border border-[#26161B] overflow-hidden mt-0.5">
                      <div
                        className="h-full bg-gradient-to-r from-[#E62129] to-[#F97316] transition-all duration-150 ml-auto"
                        style={{ width: `${rivalPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1 mt-0.5 text-[9.5px] font-black leading-none">
                      <span className="text-[#FACC15] tabular-nums shrink-0">
                        {rivalEnergy.shortName} {rival.aura}%
                      </span>
                      <span
                        className="truncate text-right"
                        style={{ color: rivalBattleStage?.auraColor || '#FCA5A5' }}
                      >
                        {rivalBattleStage?.stageName || rival.stageName}
                      </span>
                    </div>
                    <div className="h-1 rounded-full bg-[#030407] overflow-hidden mt-0.5">
                      <div
                        className="h-full transition-all duration-150 ml-auto"
                        style={{
                          width: `${rival.aura}%`,
                          background: 'linear-gradient(90deg, #FACC15, #E62129)',
                        }}
                      />
                    </div>
                  </div>
                  <CharacterAvatar
                    charId={rival.charId}
                    stageName={rivalBattleStage?.stageName || rival.stageName}
                    level={rival.level}
                    size="sm"
                  />
                </div>
              </div>

              {/* Slim Mobile Mode + Status Strip */}
              <div className="flex md:hidden items-center justify-between gap-1.5 pt-0.5 border-t border-[#1D1519] text-[10px] font-black">
                <div className="flex items-center gap-1 min-w-0 truncate">
                  <span className="text-[#FCA5A5] truncate">
                    ⚔️ Choque 3D · {activeArenaMeta.icon} {activeArenaMeta.shortName}
                  </span>
                  {me.guarding && (
                    <span className="px-1 py-0.5 rounded bg-[#0E1E17] border border-[#22C55E]/50 text-[#4ADE80] text-[9px]">
                      🛡️
                    </span>
                  )}
                  {rival.guarding && (
                    <span className="px-1 py-0.5 rounded bg-[#271B07] border border-[#FACC15]/50 text-[#FACC15] text-[9px]">
                      Rival 🛡️
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setArenaMenuOpen((v) => !v)}
                    className="px-1.5 py-0.5 rounded bg-[#140B0E] border border-[#E62129]/45 text-[#FACC15]"
                  >
                    {activeArenaMeta.icon}
                  </button>
                  <button
                    type="button"
                    onClick={toggleSound}
                    aria-label="Audio"
                    className="px-1.5 py-0.5 rounded bg-[#101218] border border-[#2A1C21] text-[#FCA5A5]"
                  >
                    {soundEnabled ? '🔊' : '🔇'}
                  </button>
                  <button
                    type="button"
                    onClick={() => changePvpMode('spirits')}
                    className="px-1.5 py-0.5 rounded bg-[#141418] border border-[#3F3F46] text-[#E4E4E7]"
                  >
                    🃏
                  </button>
                  {activeMatch.status === 'active' ? (
                    <button
                      type="button"
                      onClick={() => {
                        cleanupTransientClashState();
                        onForfeitMatch(activeMatch.id);
                      }}
                      className="px-2 py-0.5 rounded bg-[#2A0A0E] border border-[#E62129]/70 text-[#FCA5A5]"
                    >
                      Salir
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        cleanupTransientClashState();
                        onClearMatch();
                      }}
                      className="px-2 py-0.5 rounded bg-[#E62129] text-white"
                    >
                      Lobby
                    </button>
                  )}
                </div>
              </div>

              {/* Optional Arena Picker & Mobile Performance Popover Row */}
              {arenaMenuOpen && (
                <div className="flex flex-wrap items-center justify-center gap-1 pt-1 border-t border-[#24161A]">
                  <button
                    type="button"
                    onClick={() => {
                      changeArenaPref('auto');
                      setArenaMenuOpen(false);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-black border ${
                      arenaPref === 'auto'
                        ? 'bg-[#E62129] border-[#FF4D54] text-white'
                        : 'bg-[#11131B] border-[#27272A] text-[#D4D4D8]'
                    }`}
                  >
                    🎲 Auto
                  </button>
                  {PVP_ARENA_THEME_IDS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        changeArenaPref(id);
                        setArenaMenuOpen(false);
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-black border ${
                        arenaPref === id
                          ? 'bg-[#E62129] border-[#FF4D54] text-white'
                          : 'bg-[#11131B] border-[#27272A] text-[#D4D4D8]'
                      }`}
                    >
                      {PVP_ARENA_THEMES[id].icon} {PVP_ARENA_THEMES[id].shortName}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={toggleHighPerf3D}
                    className={`px-2 py-0.5 rounded text-[10px] font-black border ${
                      highPerf3D
                        ? 'bg-[#251A06] border-[#FACC15]/60 text-[#FDE047]'
                        : 'bg-[#11131B] border-[#27272A] text-[#D4D4D8]'
                    }`}
                  >
                    ⚡ {highPerf3D ? 'Alto rendimiento: ON' : 'Alto rendimiento: OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={toggleCameraPreset}
                    className="px-2 py-0.5 rounded text-[10px] font-black border bg-[#0E1726] border-[#38BDF8]/55 text-[#7DD3FC]"
                  >
                    📷 Cámara: {PVP_CAMERA_PRESETS[cameraPreset].name}
                  </button>
                  <button
                    type="button"
                    onClick={toggleVoicesMuted}
                    className={`px-2 py-0.5 rounded text-[10px] font-black border ${
                      voicesMuted
                        ? 'bg-[#11131B] border-[#27272A] text-[#94A3B8]'
                        : 'bg-[#251A06] border-[#FACC15]/60 text-[#FDE047]'
                    }`}
                  >
                    {voicesMuted ? '🎙️ Voces Off' : '🎙️ Voces On'}
                  </button>
                </div>
              )}

              {/* Non-blocking Local Reconnect Strip */}
              {!connected && (
                <div className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[#271B07] border border-[#FACC15]/55 text-[10px] font-black text-[#FACC15]">
                  <span className="truncate">
                    {reconnecting ? 'Reconectando con la arena...' : 'Sin conexión. Reintentando...'}
                  </span>
                  {onRetryConnect && (
                    <button
                      type="button"
                      onClick={onRetryConnect}
                      className="px-2 py-0.5 rounded bg-[#07080B] border border-[#FACC15]/50 shrink-0"
                    >
                      Reintentar
                    </button>
                  )}
                </div>
              )}
              {!rivalConnected && activeMatch.status === 'active' && (
                <div className="text-center text-[10px] font-black text-[#FACC15]">
                  ⏳ {rivalName} reconectándose{rivalGraceSec !== null ? ` (${rivalGraceSec}s)` : '...'}
                </div>
              )}
            </div>
          </header>

          {/* Top-left discreet camera preset button + top-center floating callouts */}
          <div className="pointer-events-none relative z-20 mt-1.5 px-2.5 sm:px-3 flex flex-col items-center gap-1">
            {activeMatch.status === 'active' && !activeMatch.clash && (
              <div className="w-full flex items-center justify-between gap-2 max-w-6xl mx-auto">
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={toggleCameraPreset}
                  title={`Cambiar cámara (actual: ${PVP_CAMERA_PRESETS[cameraPreset].name})`}
                  className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#070B14]/92 border border-[#38BDF8]/55 hover:border-[#38BDF8] text-[10px] sm:text-[10.5px] font-black text-[#E0F2FE] shadow-md shrink-0"
                >
                  <Camera className="w-3 h-3 text-[#38BDF8]" />
                  <span>{PVP_CAMERA_PRESETS[cameraPreset].shortName}</span>
                </button>

                {hudTelemetry && (
                  <div
                    className={`px-2.5 py-0.5 rounded-lg border text-[10px] font-black tracking-wide flex items-center gap-1.5 truncate ${
                      hudTelemetry.standingOnCrackingTile
                        ? 'bg-[#3B080D]/95 border-[#E62129] text-[#FEF08A] animate-pulse'
                        : hudTelemetry.floorPhase === 'breaking'
                        ? 'bg-[#1D0B0E]/92 border-[#E62129]/70 text-[#FCA5A5]'
                        : 'bg-[#070910]/88 border-[#2A1C21] text-[#D4D4D8]'
                    }`}
                  >
                    <span className="tabular-nums">
                      ⏱️ {String(Math.floor(hudTelemetry.elapsedSec / 60)).padStart(2, '0')}:
                      {String(hudTelemetry.elapsedSec % 60).padStart(2, '0')}
                    </span>
                    <span className="text-[#52525B]">·</span>
                    {hudTelemetry.standingOnCrackingTile ? (
                      <span>⚠️ ¡GRIETA BAJO TUS PIES! ¡MUÉVETE!</span>
                    ) : hudTelemetry.floorPhase === 'breaking' ? (
                      <span>
                        💥 Piso rompiéndose · {hudTelemetry.openHolesCount} huecos
                      </span>
                    ) : (
                      <span className="tabular-nums">
                        Arena limpia · Rotura en {hudTelemetry.secondsToFloorBreak}s
                      </span>
                    )}
                  </div>
                )}

                <div className="hidden sm:block w-[92px] shrink-0" aria-hidden="true" />
              </div>
            )}

            {activeMatch.status === 'active' && activeMatch.clash && (
              <div className="w-full max-w-md flex flex-col items-center gap-1">
                <div className="w-full rounded-xl bg-[#0B0908]/92 border border-[#FACC15]/85 px-3 py-1.5 shadow-[0_0_20px_rgba(250,204,21,0.28)]">
                  <div className="text-[10.5px] sm:text-xs font-black uppercase tracking-wide text-[#FDE047] text-center tabular-nums">
                    ⚡ ¡{activeMatch.clash.clashKind === 'beam_clash' ? 'CHOQUE DE TÉCNICAS' : clashEnergy.clashLabel}! · {myTaps} vs {rivalTaps} toques · {(clashSecondsLeft / 1000).toFixed(1)}s
                  </div>
                  <div className="relative h-2.5 rounded-full bg-[#1C1115] border border-[#3B1E25] overflow-hidden mt-1">
                    <div
                      className="h-full transition-all duration-75"
                      style={{
                        width: `${clashBalancePct}%`,
                        background: 'linear-gradient(90deg, #E62129 0%, #22C55E 65%, #38BDF8 100%)',
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_6px_#fff]"
                      style={{ left: `${clashBalancePct}%` }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-[9px] sm:text-[9.5px] font-black uppercase">
                    <span className="text-[#7DD3FC] truncate">{myClashSkill}</span>
                    <span className="text-[#E879F9] truncate text-right">{rivalClashSkill}</span>
                  </div>
                </div>
                <div className="px-2.5 py-0.5 rounded-full bg-[#090B10]/90 border border-[#E2E8F0]/35 text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider text-[#F8FAFC]">
                  ¡TOCA EN CUALQUIER PARTE DE LA PANTALLA PARA EMPUJAR!
                </div>
              </div>
            )}

            {evolutionBanner && (
              <div
                className="px-3 py-1 rounded-lg bg-[#05070E]/92 border text-center shadow-lg"
                style={{ borderColor: evolutionBanner.color }}
              >
                <span
                  className="text-[10px] font-black uppercase tracking-wider"
                  style={{ color: evolutionBanner.color }}
                >
                  ⚡ ¡Evolución! {evolutionBanner.username} → {evolutionBanner.stageName}
                </span>
              </div>
            )}

            {floatingImpact && (
              <div
                key={floatingImpact.id}
                className={`px-3 py-1 rounded-lg border text-[10.5px] font-black shadow-lg ${
                  floatingImpact.tone === 'critical' || floatingImpact.tone === 'void'
                    ? 'bg-[#2C090D]/95 border-[#E62129] text-[#FEF08A]'
                    : floatingImpact.tone === 'normal'
                    ? 'bg-[#231506]/95 border-[#F59E0B] text-[#FDE68A]'
                    : 'bg-[#091E13]/95 border-[#22C55E] text-[#86EFAC]'
                }`}
              >
                {floatingImpact.text}
              </div>
            )}

            {visibleEmote && (
              <div className="px-3 py-1 rounded-lg bg-[#05070E]/92 border border-[#FACC15]/60 text-[11px] font-black text-[#FDE047]">
                {visibleEmote.icon} {visibleEmote.sender}: “{visibleEmote.phrase}”
              </div>
            )}

            {showElementFlash && lastEv?.skillName && !activeMatch.clash && (
              <div
                className="px-2.5 py-0.5 rounded-lg bg-[#05070E]/92 border text-center"
                style={{ borderColor: flashAccent }}
              >
                <span className="text-[10.5px] font-black text-white">
                  {lastEv.crit ? '⚡ CRÍTICO · ' : ''}
                  {lastEv.skillName}
                  {typeof lastEv.damage === 'number' && lastEv.damage > 0
                    ? ` (-${lastEv.damage})`
                    : ''}
                </span>
              </div>
            )}

            {isChargingKi && !activeMatch.clash && (
              <div className="px-2.5 py-0.5 rounded-lg bg-[#1A1305]/90 border border-[#FACC15]/70 text-[10px] font-black text-[#FACC15]">
                ⚡ Cargando {myEnergy.shortName}... ({me.aura}%)
              </div>
            )}
          </div>

          {/* Screen-Wide Tap Overlay during active Dimensional / Beam Clash */}
          {activeMatch.status === 'active' && activeMatch.clash && (
            <div
              role="button"
              tabIndex={0}
              aria-label="Toca en cualquier parte de la pantalla para empujar el choque"
              onPointerDown={(e) => {
                e.preventDefault();
                if (soundEnabled) unlockPvpAudio();
                playTechniqueCombatSound({
                  slot: 'charge',
                  skillName: myClashSkill,
                  attacker: me
                    ? { charId: me.charId, stageName: me.stageName, level: me.level }
                    : undefined,
                });
                onSendClashTap(activeMatch.id);
              }}
              style={{ touchAction: 'manipulation' }}
              className="absolute inset-0 z-[25] pointer-events-auto cursor-pointer active:bg-[#FACC15]/[0.05] transition-colors"
            />
          )}

          {/* Offscreen / Lateral Rival Direction Indicator */}
          {activeMatch.status === 'active' &&
            !activeMatch.clash &&
            hudTelemetry?.rivalIndicator.active && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-20 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#14080B]/92 border border-[#E62129] shadow-[0_0_14px_rgba(230,33,41,0.5)]"
                style={{
                  left: `${hudTelemetry.rivalIndicator.edgeX}%`,
                  top: `${hudTelemetry.rivalIndicator.edgeY}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <span
                  className="inline-flex items-center justify-center w-4 h-4 text-[11px] font-black text-[#FACC15]"
                  style={{
                    transform: `rotate(${hudTelemetry.rivalIndicator.angleDeg}deg)`,
                  }}
                >
                  ▶
                </span>
                <span className="text-[10px] font-black text-[#F1F5F9] whitespace-nowrap tabular-nums">
                  {rival.username} · {hudTelemetry.rivalIndicator.distanceM}m
                </span>
              </div>
            )}

          {/* Active Combat Overlay Controls (Exact 1797377306442.jpg Design, Zero Clipping, Safe-Area Margins) */}
          {activeMatch.status === 'active' ? (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col justify-end pl-[max(12px,env(safe-area-inset-left))] pr-[max(14px,env(safe-area-inset-right))] pb-[max(12px,env(safe-area-inset-bottom))] pt-2">
              {/* Right-Edge Evolución Status Chip + Inspect Popover */}
              {!activeMatch.clash && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto self-end mb-2 sm:mb-3 flex flex-col items-end gap-1.5"
                >
                  {evoInfoOpen && (
                    <div className="w-56 rounded-xl bg-[#070910]/95 border border-[#FACC15]/50 px-3 py-2 text-left shadow-xl">
                      <div className="text-[10px] font-black uppercase tracking-wider text-[#FACC15]">
                        ⚡ Evolución Dimensional
                      </div>
                      <div className="mt-1 text-xs font-black text-white truncate">
                        {meBattleStage?.stageName || me.stageName}
                      </div>
                      <div className="mt-0.5 text-[10px] font-semibold text-[#CBD5E1] leading-snug">
                        Escala automáticamente al alcanzar 65% {myEnergy.shortName}, recibir presión o activar tu Definitiva.
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setEvoInfoOpen((v) => !v);
                    }}
                    style={{ touchAction: 'none' }}
                    className="flex flex-col items-center gap-0.5 group"
                    aria-label="Ver progreso de Evolución"
                  >
                    <span
                      className="w-10 h-10 sm:w-11 sm:h-11 landscape:w-8 landscape:h-8 rounded-full bg-[#090C14]/88 border-2 flex items-center justify-center shadow-lg transition-transform group-active:scale-90"
                      style={{ borderColor: meBattleStage?.auraColor || '#38BDF8' }}
                    >
                      <Zap
                        className="w-4 h-4 sm:w-5 sm:h-5 landscape:w-3.5 landscape:h-3.5"
                        style={{ color: meBattleStage?.auraColor || '#FACC15' }}
                      />
                    </span>
                    <span
                      className="text-[8.5px] sm:text-[9.5px] landscape:text-[7.5px] font-black text-[#F8FAFC]"
                      style={{ textShadow: '0 1px 3px rgba(0,0,0,0.98)' }}
                    >
                      Evolución
                    </span>
                  </button>
                </div>
              )}

              {/* Quick Emotes Mini Drawer */}
              {emotesTrayOpen && !activeMatch.clash && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto mx-auto mb-2 flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#090B12]/95 border border-[#E62129]/45 max-w-lg"
                >
                  {ownedEmotes.slice(0, 5).map((em) => (
                    <button
                      key={em.id}
                      type="button"
                      disabled={!connected || !onSendEmote}
                      onClick={() => {
                        if (soundEnabled) unlockPvpAudio();
                        onSendEmote?.(activeMatch.id, em.id);
                        setEmotesTrayOpen(false);
                      }}
                      className="px-2 py-1 rounded-lg border border-[#FACC15]/40 bg-[#121016] text-[10.5px] font-bold text-[#FDE68A]"
                    >
                      {em.icon} {em.name.replace(/^Emote PvP:\s*/i, '')}
                    </button>
                  ))}
                  {ownedEmotes.length < 5 &&
                    FALLBACK_QUICK_EMOTES.slice(0, Math.max(0, 5 - ownedEmotes.length)).map((em) => (
                      <button
                        key={em.id}
                        type="button"
                        onClick={() => {
                          triggerLocalQuickEmote(em);
                          setEmotesTrayOpen(false);
                        }}
                        className="px-2 py-1 rounded-lg border border-[#27272A] bg-[#121218] text-[10.5px] font-bold text-[#E4E4E7]"
                      >
                        {em.icon} {em.label}
                      </button>
                    ))}
                </div>
              )}

              {/* Bottom Controls Row: Left Joystick + Emotes | Right CARGAR KI + Curved Attack Arch + Dash & Esquiva */}
              <div className="flex items-end justify-between gap-2 w-full">
                {/* Left Corner: Floating Mobile Joystick + Compact Emotes Button */}
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto flex items-end gap-1.5 sm:gap-2.5 shrink-0"
                >
                  <div className="flex flex-col items-center gap-0.5">
                    <div
                      ref={joyZoneRef}
                      role="application"
                      aria-label="Joystick móvil de desplazamiento 3D"
                      onPointerDown={(e) => {
                        if (activeMatch.clash) return;
                        e.preventDefault();
                        joyPointerIdRef.current = e.pointerId;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        const zoneRect = e.currentTarget.getBoundingClientRect();
                        const padW = joyPadRef.current?.offsetWidth || 96;
                        const halfPad = padW * 0.5;
                        const relX = Math.max(
                          halfPad,
                          Math.min(zoneRect.width - halfPad, e.clientX - zoneRect.left)
                        );
                        const relY = Math.max(
                          halfPad,
                          Math.min(zoneRect.height - halfPad, e.clientY - zoneRect.top)
                        );
                        setJoyFloatingPos({ active: true, x: relX, y: relY });
                        const centerClientX = zoneRect.left + relX;
                        const centerClientY = zoneRect.top + relY;
                        const maxR = Math.max(22, padW * 0.36);
                        const dx = e.clientX - centerClientX;
                        const dy = e.clientY - centerClientY;
                        const dist = Math.hypot(dx, dy);
                        const clampedDist = Math.min(maxR, dist);
                        const angle = dist > 0.001 ? Math.atan2(dy, dx) : 0;
                        joyVecRef.current = {
                          x: dist > 2 ? (Math.cos(angle) * clampedDist) / maxR : 0,
                          y: dist > 2 ? (Math.sin(angle) * clampedDist) / maxR : 0,
                        };
                        if (joyKnobRef.current) {
                          const kx = Math.cos(angle) * clampedDist;
                          const ky = Math.sin(angle) * clampedDist;
                          joyKnobRef.current.style.transform = `translate(calc(-50% + ${kx.toFixed(1)}px), calc(-50% + ${ky.toFixed(1)}px))`;
                        }
                        flushCombinedMoveInput();
                      }}
                      onPointerMove={(e) => {
                        if (joyPointerIdRef.current !== e.pointerId) return;
                        updateJoyFromPointer(e.clientX, e.clientY);
                      }}
                      onPointerUp={(e) => {
                        if (joyPointerIdRef.current !== e.pointerId) return;
                        resetJoystick();
                      }}
                      onPointerCancel={(e) => {
                        if (joyPointerIdRef.current !== e.pointerId) return;
                        resetJoystick();
                      }}
                      onLostPointerCapture={() => {
                        if (joyPointerIdRef.current !== null) resetJoystick();
                      }}
                      style={{ touchAction: 'none' }}
                      className="relative w-[108px] h-[108px] sm:w-36 sm:h-36 landscape:w-[96px] landscape:h-[96px]"
                    >
                      <div
                        ref={joyPadRef}
                        style={
                          joyFloatingPos.active
                            ? {
                                left: `${joyFloatingPos.x}px`,
                                top: `${joyFloatingPos.y}px`,
                                transform: 'translate(-50%, -50%)',
                              }
                            : undefined
                        }
                        className={`w-[86px] h-[86px] sm:w-28 sm:h-28 landscape:w-[76px] landscape:h-[76px] rounded-full bg-[#090B12]/72 border-2 transition-opacity ${
                          joyFloatingPos.active
                            ? 'absolute border-[#38BDF8]/85 shadow-[0_0_20px_rgba(56,189,248,0.35)]'
                            : 'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border-[#E2E8F0]/40 shadow-[0_0_14px_rgba(0,0,0,0.45)]'
                        }`}
                      >
                        <div className="absolute inset-2 rounded-full border border-white/15 pointer-events-none" />
                        <span className="absolute top-1 left-1/2 -translate-x-1/2 text-[7.5px] text-[#E2E8F0]/65 pointer-events-none">▲</span>
                        <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[7.5px] text-[#E2E8F0]/65 pointer-events-none">▼</span>
                        <span className="absolute left-1 top-1/2 -translate-y-1/2 text-[7.5px] text-[#E2E8F0]/65 pointer-events-none">◀</span>
                        <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[7.5px] text-[#E2E8F0]/65 pointer-events-none">▶</span>
                        <div
                          ref={joyKnobRef}
                          style={{ transform: 'translate(-50%, -50%)' }}
                          className="absolute left-1/2 top-1/2 w-9 h-9 sm:w-11 sm:h-11 landscape:w-8 landscape:h-8 rounded-full bg-gradient-to-br from-[#64748B] via-[#334155] to-[#0F172A] border-2 border-[#E2E8F0]/80 shadow-[0_0_12px_rgba(0,0,0,0.65)] pointer-events-none"
                        />
                      </div>
                    </div>
                    <span
                      className="text-[8.5px] sm:text-[9.5px] landscape:text-[7.5px] font-black text-[#F1F5F9] whitespace-nowrap leading-tight text-center"
                      style={{ textShadow: '0 1px 3px rgba(0,0,0,0.98)' }}
                    >
                      Joystick Móvil
                      <span className="block text-[7.5px] sm:text-[8px] font-bold text-[#CBD5E1]">
                        Desplazar
                      </span>
                    </span>
                  </div>

                  {/* Emotes Trigger right beside Joystick (matches 1797377306442.jpg) */}
                  <button
                    type="button"
                    disabled={Boolean(activeMatch.clash)}
                    onPointerDown={(e) => {
                      if (activeMatch.clash) return;
                      e.preventDefault();
                      e.stopPropagation();
                      setEmotesTrayOpen((v) => !v);
                    }}
                    style={{ touchAction: 'none' }}
                    className="flex flex-col items-center gap-0.5 pb-1 disabled:opacity-45"
                    aria-label="Abrir emotes rápidos"
                  >
                    <span className="w-9 h-9 sm:w-10 sm:h-10 landscape:w-8 landscape:h-8 rounded-full bg-[#090B12]/88 border border-white/25 hover:border-[#FACC15]/60 flex items-center justify-center shadow-lg">
                      <span className="text-sm leading-none" aria-hidden="true">💬</span>
                    </span>
                    <span
                      className="text-[8px] sm:text-[9px] landscape:text-[7px] font-black text-[#E2E8F0]"
                      style={{ textShadow: '0 1px 3px rgba(0,0,0,0.98)' }}
                    >
                      Emotes
                    </span>
                  </button>
                </div>

                {/* Right Corner Cluster: Concentric CARGAR KI + Arched ATAQUE 1/2/3 + Dash & Esquiva Justa */}
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto flex items-end gap-1.5 sm:gap-3 landscape:gap-1.5 shrink-0 pr-0.5"
                >
                  {/* Concentric Glowing CARGAR KI Orb (left of ATAQUE 1) */}
                  <div className="flex flex-col items-center gap-0.5 pb-0.5">
                    <button
                      type="button"
                      disabled={!connected || Boolean(activeMatch.clash)}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        startChargingKi();
                      }}
                      onPointerUp={() => stopChargingKi()}
                      onPointerCancel={() => stopChargingKi()}
                      onPointerLeave={() => stopChargingKi()}
                      onLostPointerCapture={() => stopChargingKi()}
                      style={{ touchAction: 'none' }}
                      className={`relative w-[48px] h-[48px] sm:w-[60px] sm:h-[60px] landscape:w-[42px] landscape:h-[42px] rounded-full border-2 flex items-center justify-center text-center transition-transform active:scale-90 disabled:opacity-45 ${
                        isChargingKi
                          ? 'bg-[radial-gradient(circle_at_50%_45%,#BAE6FD_0%,#2563EB_65%,#1E3A8A_100%)] border-[#FFFFFF] text-white shadow-[0_0_26px_rgba(56,189,248,0.9)] scale-105'
                          : 'bg-[radial-gradient(circle_at_50%_45%,#38BDF8_0%,#1D4ED8_68%,#0F172A_100%)] border-[#E0F2FE]/90 text-[#F0F9FF] shadow-[0_0_18px_rgba(56,189,248,0.52)]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-[5px] rounded-full border border-[#7DD3FC]/55"
                      />
                      <span className="text-[8.5px] sm:text-[10px] landscape:text-[7.5px] font-black uppercase leading-tight tracking-tight drop-shadow">
                        CARGAR
                        <br />
                        KI
                      </span>
                    </button>
                    <div
                      className="text-center leading-tight"
                      style={{ textShadow: '0 1px 3px rgba(0,0,0,0.98)' }}
                    >
                      <div className="text-[8.5px] sm:text-[9.5px] landscape:text-[7.5px] font-black text-white">
                        Cargar Ki
                      </div>
                      <div className="text-[7px] sm:text-[8px] landscape:text-[6.5px] font-bold text-[#CBD5E1]">
                        (Mantén)
                      </div>
                    </div>
                  </div>

                  {/* Stepped Staggered Arch: ATAQUE 1 - BÁSICO, ATAQUE 2 - ESPECIAL, ATAQUE 3 - DEFINITIVA + Dash/Esquiva */}
                  <div className="flex flex-col items-end gap-1 landscape:gap-0.5">
                    {/* Upper Arch Row: ATAQUE 2 & ATAQUE 3 */}
                    <div className="flex items-end justify-end gap-2 sm:gap-3.5 landscape:gap-2 pr-1">
                      <div className="translate-y-1 sm:translate-y-2">
                        <PvpCurvedOrbButton
                          idSuffix="special"
                          arcLabel="ATAQUE 2 - ESPECIAL"
                          arcColor="#BAE6FD"
                          techName={myMoveset.special.name}
                          statusLine={
                            specialLeftMs > 0
                              ? `${(specialLeftMs / 1000).toFixed(1)}s`
                              : me.aura >= 40
                              ? '• READY'
                              : `${me.aura}/40 Ki`
                          }
                          statusColor={me.aura >= 40 ? '#7DD3FC' : '#CBD5E1'}
                          variant="special"
                          ready={me.aura >= 40 && specialLeftMs <= 0}
                          disabled={!connected || Boolean(activeMatch.clash) || me.aura < 40 || specialLeftMs > 0}
                          sizeClass="w-[46px] h-[46px] sm:w-[56px] sm:h-[56px] landscape:w-[40px] landscape:h-[40px]"
                          onTrigger={() => triggerRealtimeMoveAction('special')}
                        />
                      </div>

                      <div className="-translate-y-2 sm:-translate-y-3 landscape:-translate-y-1.5">
                        <PvpCurvedOrbButton
                          idSuffix="ultimate"
                          arcLabel="ATAQUE 3 - DEFINITIVA"
                          arcColor="#FEF08A"
                          techName={myMoveset.ultimate.name}
                          statusLine={me.aura >= 100 ? '• READY' : `• Carga ${me.aura}%`}
                          statusColor={me.aura >= 100 ? '#FDE047' : '#CBD5E1'}
                          variant="ultimate"
                          progressPct={me.aura}
                          ready={me.aura >= 100}
                          disabled={!connected || Boolean(activeMatch.clash) || me.aura < 100}
                          sizeClass="w-[50px] h-[50px] sm:w-[62px] sm:h-[62px] landscape:w-[44px] landscape:h-[44px]"
                          onTrigger={() => triggerRealtimeMoveAction('ultimate')}
                        />
                      </div>
                    </div>

                    {/* Lower Arch Row: ATAQUE 1 - BÁSICO + Dash + Esquiva Justa */}
                    <div className="flex items-end justify-end gap-1.5 sm:gap-2.5 landscape:gap-1.5">
                      <PvpCurvedOrbButton
                        idSuffix="basic"
                        arcLabel="ATAQUE 1 - BÁSICO"
                        arcColor="#F8FAFC"
                        techName={myMoveset.physical.name}
                        statusLine={
                          strikeLeftMs > 0
                            ? `${(strikeLeftMs / 1000).toFixed(1)}s`
                            : '• Sin Enfriamiento'
                        }
                        statusColor="#E2E8F0"
                        variant="basic"
                        ready={strikeLeftMs <= 0}
                        disabled={!connected || Boolean(activeMatch.clash) || strikeLeftMs > 0}
                        sizeClass="w-[50px] h-[50px] sm:w-[62px] sm:h-[62px] landscape:w-[44px] landscape:h-[44px]"
                        onTrigger={() => triggerRealtimeMoveAction('strike')}
                      />

                      {/* Dash — Turquoise Circle */}
                      <div className="flex flex-col items-center gap-0.5 w-[44px] sm:w-[54px] landscape:w-[38px]">
                        <button
                          type="button"
                          disabled={!connected || Boolean(activeMatch.clash) || dashLeftMs > 0}
                          onPointerDown={(e) => {
                            if (!connected || Boolean(activeMatch.clash) || dashLeftMs > 0) return;
                            e.preventDefault();
                            e.stopPropagation();
                            triggerRealtimeMoveAction('dash');
                          }}
                          style={{ touchAction: 'none' }}
                          className={`relative w-[42px] h-[42px] sm:w-[50px] sm:h-[50px] landscape:w-[36px] landscape:h-[36px] rounded-full border-2 flex items-center justify-center transition-transform active:scale-90 disabled:opacity-55 ${
                            dashLeftMs <= 0
                              ? 'bg-gradient-to-br from-[#2DD4BF] via-[#06B6D4] to-[#0284C7] border-[#A5F3FC] text-white shadow-[0_0_16px_rgba(6,182,212,0.62)]'
                              : 'bg-[#07131A]/92 border-[#155E75]/75 text-cyan-200/55'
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
                              stroke="rgba(255,255,255,0.08)"
                              strokeWidth="2.5"
                            />
                            <circle
                              cx="24"
                              cy="24"
                              r="21.5"
                              fill="none"
                              stroke="#67E8F9"
                              strokeWidth="2.8"
                              strokeLinecap="round"
                              strokeDasharray={135.09}
                              strokeDashoffset={
                                dashLeftMs <= 0
                                  ? 0
                                  : 135.09 * Math.min(1, dashLeftMs / 850)
                              }
                            />
                          </svg>
                          <Wind className="w-4 h-4 sm:w-5 sm:h-5 landscape:w-3.5 landscape:h-3.5 relative z-10" />
                        </button>
                        <span
                          className={`text-[8px] sm:text-[8.5px] landscape:text-[7px] font-black leading-tight text-center tabular-nums ${
                            dashLeftMs <= 0 ? 'text-[#5EEAD4]' : 'text-slate-300'
                          }`}
                          style={{ textShadow: '0 1px 3px rgba(0,0,0,0.98)' }}
                        >
                          Dash
                          <br />
                          {dashLeftMs > 0 ? `${(dashLeftMs / 1000).toFixed(1)}s` : 'READY'}
                        </span>
                      </div>

                      {/* Esquiva Justa — Violet/Gold Shield Circle */}
                      <div className="flex flex-col items-center gap-0.5 w-[48px] sm:w-[58px] landscape:w-[40px]">
                        <button
                          type="button"
                          disabled={!connected || Boolean(activeMatch.clash) || guardLeftMs > 0}
                          onPointerDown={(e) => {
                            if (!connected || Boolean(activeMatch.clash) || guardLeftMs > 0) return;
                            e.preventDefault();
                            e.stopPropagation();
                            triggerRealtimeMoveAction('guard');
                          }}
                          style={{ touchAction: 'none' }}
                          className={`relative w-[42px] h-[42px] sm:w-[50px] sm:h-[50px] landscape:w-[36px] landscape:h-[36px] rounded-full border-2 flex items-center justify-center transition-transform active:scale-90 disabled:opacity-55 ${
                            me.guarding
                              ? 'bg-gradient-to-br from-[#A855F7] to-[#6D28D9] border-[#E9D5FF] text-white shadow-[0_0_20px_rgba(168,85,247,0.72)]'
                              : 'bg-gradient-to-br from-[#7E22CE]/92 via-[#581C87]/92 to-[#3B0764]/92 border-[#C084FC]/85 text-[#F3E8FF] shadow-[0_0_14px_rgba(168,85,247,0.4)]'
                          }`}
                        >
                          <Shield className="w-4 h-4 sm:w-5 sm:h-5 landscape:w-3.5 landscape:h-3.5 text-[#F3E8FF] relative z-10" />
                        </button>
                        <span
                          className="text-[7.5px] sm:text-[8.5px] landscape:text-[6.5px] font-black leading-tight text-center text-[#D8B4FE] tabular-nums whitespace-nowrap"
                          style={{ textShadow: '0 1px 3px rgba(0,0,0,0.98)' }}
                        >
                          Esquiva Justa
                          <br />
                          {guardLeftMs > 0 ? `${(guardLeftMs / 1000).toFixed(1)}s` : 'READY'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Post-Match Victory / Defeat Summary Modal Over 3D Celebration Camera */
            <div className="relative z-30 flex-1 overflow-y-auto flex items-center justify-center p-3">
              <section
                className={`w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border p-4 sm:p-5 text-center flex flex-col gap-3.5 shadow-2xl ${
                  iWon
                    ? 'bg-[#0A0B0F]/95 border-[#FACC15]/65'
                    : 'bg-[#0A0B0F]/95 border-[#E62129]/65'
                }`}
              >
                <div className="text-3xl" aria-hidden="true">
                  {iWon
                    ? '🏆'
                    : activeMatch.defeatReason === 'void_fall'
                    ? '🕳️'
                    : '💥'}
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-[#F1F5F9]">
                    {iWon
                      ? '¡Victoria en Choque Dimensional 3D!'
                      : activeMatch.defeatReason === 'void_fall'
                      ? 'Caída al vacío · Derrota'
                      : `Victoria de ${activeMatch.winner}`}
                  </h3>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    {activeMatch.defeatReason === 'void_fall'
                      ? iWon
                        ? `${rivalName} cayó al vacío tras fracturarse el piso de la arena.`
                        : `Caíste por un hueco del piso fracturado. ${rivalName} gana el choque.`
                      : activeMatch.log[0] ||
                        (iWon
                          ? `Derrotaste a ${rivalName} en tiempo real.`
                          : `Gran combate contra ${rivalName}.`)}
                  </p>
                  {iWon && victoryQuote && (
                    <div
                      className="mt-2.5 rounded-xl bg-[#07080B] border px-3 py-2 text-left"
                      style={{ borderColor: `${myEnergy.color}66` }}
                    >
                      <div
                        className="text-[10.5px] font-extrabold uppercase tracking-wider"
                        style={{ color: myEnergy.color }}
                      >
                        {getCharacterStage(activeMeCharId, activeMeLevel).char.name} dice:
                      </div>
                      <p className="text-xs font-bold text-[#F1F5F9] italic mt-0.5 leading-snug">
                        “{victoryQuote}”
                      </p>
                    </div>
                  )}
                </div>

                {winnerFinisher && (
                  <div
                    className="rounded-xl border px-3 py-1.5 text-xs font-black"
                    style={{
                      borderColor: `${winnerFinisher.color}66`,
                      backgroundColor: `${winnerFinisher.color}14`,
                      color: winnerFinisher.color,
                    }}
                  >
                    {winnerFinisher.icon} Remate de {activeMatch.winner}: {winnerFinisher.title}
                  </div>
                )}

                <div className="grid grid-cols-4 gap-1.5 text-center">
                  <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2">
                    <div className="text-[9.5px] font-bold uppercase text-[#8A92A2]">Tu daño</div>
                    <div className="text-sm font-black text-[#4ADE80] tabular-nums">{myTotalDamage}</div>
                  </div>
                  <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2">
                    <div className="text-[9.5px] font-bold uppercase text-[#8A92A2]">Rival</div>
                    <div className="text-sm font-black text-[#F1F5F9] tabular-nums">{rivalTotalDamage}</div>
                  </div>
                  <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2">
                    <div className="text-[9.5px] font-bold uppercase text-[#8A92A2]">XP</div>
                    <div className="text-sm font-black text-[#FACC15] tabular-nums">+{myXpEarned}</div>
                  </div>
                  <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2">
                    <div className="text-[9.5px] font-bold uppercase text-[#8A92A2]">Monedas</div>
                    <div className="text-sm font-black text-amber-300 tabular-nums">+{myCoinsEarned}</div>
                  </div>
                </div>

                {myRewardNotice && (
                  <div className="rounded-xl bg-[#07080B] border border-amber-500/40 px-3 py-2 text-[11px] font-semibold text-amber-200">
                    {myRewardNotice}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={iRequestedRematch || !connected}
                    onClick={() => {
                      cleanupTransientClashState();
                      if (onRequestRematch) {
                        onRequestRematch(activeMatch.id);
                      } else {
                        onSendChallenge(rivalName);
                      }
                    }}
                    className="min-h-[44px] px-3 rounded-xl bg-[#180B0E] border border-[#E62129]/70 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {iRequestedRematch
                      ? `Esperando a ${rivalName}...`
                      : rivalRequestedRematch
                      ? '¡Aceptar Revancha!'
                      : 'Revancha'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      cleanupTransientClashState();
                      onClearMatch();
                    }}
                    className="min-h-[44px] px-3 rounded-xl af-crimson-btn text-white text-xs font-black"
                  >
                    Volver al Lobby
                  </button>
                </div>
              </section>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-3">
        {/* Top Match Header + Mode / Arena / Audio / Rival Status */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#E62129]">
              {isPublicMatch ? 'Arena Pública' : 'Duelo Privado / Amistoso (Sin farmeo)'} · Ronda {activeMatch.round}
              {isClash3DActive ? ` · ${activeArenaMeta.icon} ${activeArenaMeta.shortName}` : ''}
            </div>
            <h2 className="text-lg sm:text-xl font-black text-[#F1F5F9] truncate">
              {currentUser.username} vs {rivalName}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {/* Mode Switcher: Choque Dimensional 3D vs Duelo de Espíritus */}
            <div className="inline-flex rounded-xl bg-[#07090F] border border-[#1E2534] p-0.5">
              <button
                type="button"
                onClick={() => changePvpMode('clash3d')}
                disabled={webglUnavailable}
                className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-black transition-colors whitespace-nowrap ${
                  isClash3DActive
                    ? 'bg-[#E62129] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                } disabled:opacity-40`}
              >
                ⚔️ 3D
              </button>
              <button
                type="button"
                onClick={() => changePvpMode('spirits')}
                className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-black transition-colors whitespace-nowrap ${
                  !isClash3DActive
                    ? 'bg-[#E62129] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                🃏 Clásico
              </button>
            </div>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Silenciar efectos' : 'Activar efectos'}
              title={soundEnabled ? 'Efectos activados' : 'Efectos silenciados'}
              className="min-h-[36px] w-[36px] rounded-xl bg-[#101218] border border-[#1B1E26] hover:border-[#E62129] flex items-center justify-center text-[#8A92A2] hover:text-[#F1F5F9]"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#FCA5A5]" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleVoicesMuted}
              aria-label={voicesMuted ? 'Activar voces' : 'Silenciar voces'}
              title={voicesMuted ? 'Voces silenciadas' : 'Voces activadas'}
              className={`min-h-[36px] px-2 rounded-xl border flex items-center justify-center gap-1 text-[11px] font-bold ${
                voicesMuted
                  ? 'bg-[#101218] border-[#1B1E26] text-[#64748B]'
                  : 'bg-[#101218] border-[#FACC15]/40 text-[#FACC15]'
              }`}
            >
              {voicesMuted ? (
                <MicOff className="w-3.5 h-3.5" />
              ) : (
                <Mic className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">Voz</span>
            </button>

            {activeMatch.status === 'active' && (
              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold tabular-nums ${
                  rivalConnected
                    ? 'bg-[#07080B] border-[#22C55E]/40 text-[#22C55E]'
                    : 'bg-[#FACC15]/10 border-[#FACC15]/50 text-[#FACC15]'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    rivalConnected ? 'bg-[#22C55E]' : 'bg-[#FACC15] animate-pulse'
                  }`}
                />
                {rivalConnected
                  ? `${rivalName}: Conectado`
                  : rivalGraceSec !== null
                  ? `Reconectando... (${rivalGraceSec}s)`
                  : 'Reconectando...'}
              </div>
            )}

            {activeMatch.status === 'active' ? (
              <button
                type="button"
                onClick={() => {
                  cleanupTransientClashState();
                  onForfeitMatch(activeMatch.id);
                }}
                className="min-h-[38px] px-3 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/35 text-xs font-bold text-[#FCA5A5]"
              >
                Retirarse
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  cleanupTransientClashState();
                  onClearMatch();
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9]"
              >
                ← Lobby PvP
              </button>
            )}
          </div>
        </div>

        {/* Local Auto-Reconnect Banner (Non-blocking) */}
        {!connected && (
          <div className="rounded-xl bg-[#FACC15]/12 border border-[#FACC15]/50 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold text-[#FACC15]">
            <div className="flex items-center gap-2 min-w-0">
              <WifiOff className="w-4 h-4 shrink-0 animate-pulse" />
              <span className="truncate">
                {reconnecting
                  ? 'Conexión perdida. Reconectando automáticamente a la sala...'
                  : 'Sin conexión a la arena. Reintentando...'}
              </span>
            </div>
            {onRetryConnect && (
              <button
                type="button"
                onClick={onRetryConnect}
                className="px-2.5 py-1 rounded-lg bg-[#07080B] border border-[#FACC15]/40 text-[#FACC15] shrink-0"
              >
                Reintentar
              </button>
            )}
          </div>
        )}

        {/* Classic Duelo de Espíritus Card View */}
        <section
          className="relative overflow-hidden rounded-2xl border border-[#E62129]/45 p-4 sm:p-5 flex flex-col gap-3 transition-colors duration-200"
          style={{
            background: `linear-gradient(120deg, ${myEnergy.color}14 0%, #07080B 48%, ${rivalEnergy.color}14 100%)`,
            borderColor: showElementFlash
              ? `${flashAccent}AA`
              : `${myEnergy.color}44`,
          }}
        >
          {/* Compact VS & Cosmetic Intro Presentation at Match Start */}
          {activeMatch.status === 'active' &&
            activeMatch.round === 1 &&
            !lastEv &&
            me &&
            rival && (
              <div className="pvp-vs-banner relative z-10 rounded-xl bg-[#030406]/85 border border-[#1B1E26] px-3 py-2.5 space-y-2">
                {(me.cosmetics?.pvpIntro || rival.cosmetics?.pvpIntro) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] border-b border-[#1B1E26] pb-1.5">
                    {me.cosmetics?.pvpIntro ? (
                      <span
                        className="font-bold"
                        style={{ color: me.cosmetics.pvpIntro.color }}
                      >
                        {me.cosmetics.pvpIntro.icon} {me.cosmetics.pvpIntro.bannerText}
                      </span>
                    ) : (
                      <span />
                    )}
                    {rival.cosmetics?.pvpIntro && (
                      <span
                        className="font-bold text-right"
                        style={{ color: rival.cosmetics.pvpIntro.color }}
                      >
                        {rival.cosmetics.pvpIntro.icon} {rival.cosmetics.pvpIntro.bannerText}
                      </span>
                    )}
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1 text-left">
                    <div className="text-xs font-black text-[#FACC15] truncate">
                      {me.cosmetics?.emblemIcon ? `${me.cosmetics.emblemIcon} ` : ''}
                      {me.username}
                    </div>
                    <div className="text-[11px] font-bold text-[#CBD5E1] truncate">
                      {me.stageName}
                    </div>
                    <div
                      className="text-[10px] font-extrabold truncate"
                      style={{ color: myEnergy.color }}
                    >
                      {myEnergy.name}
                    </div>
                  </div>

                  <div className="shrink-0 text-center px-2">
                    <div className="text-sm font-black tracking-widest text-[#FACC15] font-[family-name:var(--font-display)]">
                      VS
                    </div>
                    <div className="text-[10px] font-bold text-[#FCA5A5] whitespace-nowrap">
                      En curso
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 text-right">
                    <div className="text-xs font-black text-[#F1F5F9] truncate">
                      {rival.cosmetics?.emblemIcon ? `${rival.cosmetics.emblemIcon} ` : ''}
                      {rival.username}
                    </div>
                    <div className="text-[11px] font-bold text-[#CBD5E1] truncate">
                      {rival.stageName}
                    </div>
                    <div
                      className="text-[10px] font-extrabold truncate"
                      style={{ color: rivalEnergy.color }}
                    >
                      {rivalEnergy.name}
                    </div>
                  </div>
                </div>
              </div>
            )}

          {visibleEmote && (
            <div className="relative z-20 rounded-xl border border-amber-400/55 bg-[#030406]/95 px-3 py-2 text-center animate-fadeIn">
              <div className="text-[11px] font-black text-amber-300">
                {visibleEmote.icon} {visibleEmote.sender}: “{visibleEmote.phrase}”
              </div>
            </div>
          )}

          {showElementFlash && lastEv && (
            <>
              <div
                key={`flash-${lastEv.id}`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 pvp-tech-flash"
                style={{
                  background: `radial-gradient(circle at 50% 48%, ${flashAccent}4D, transparent 72%)`,
                }}
              />
              {(lastEv.action === 'ultimate' ||
                lastEv.action === 'clash_win' ||
                lastEv.action === 'special') && (
                <div
                  key={`ring-${lastEv.id}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-2 pvp-ring-burst"
                  style={{ borderColor: flashAccent }}
                />
              )}
              {lastEv.skillName && (
                <div
                  key={`callout-${lastEv.id}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 z-20 flex justify-center"
                >
                  <div
                    className="pvp-callout-pop rounded-xl bg-[#030406]/90 border px-3.5 py-1.5 text-center shadow-lg max-w-full"
                    style={{ borderColor: `${flashAccent}B0` }}
                  >
                    <div
                      className="text-[10px] font-black uppercase tracking-widest"
                      style={{ color: flashAccent }}
                    >
                      {lastEv.action === 'ultimate' || lastEv.action === 'clash_win'
                        ? '🔥 Técnica Definitiva'
                        : lastEv.action === 'special'
                        ? '✨ Técnica Especial'
                        : '⚡ Golpe Crítico'}
                    </div>
                    <div className="text-xs sm:text-sm font-black text-[#F1F5F9] truncate">
                      {lastEv.skillName}
                      {typeof lastEv.damage === 'number' && lastEv.damage > 0
                        ? ` · -${lastEv.damage} HP`
                        : ''}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Live Last Action / Damage Callout */}
          {lastEv && (
            <div
              className={`relative z-10 rounded-xl px-3 py-2 text-xs font-black text-center border transition-all duration-200 ${
                lastEv.action === 'special'
                  ? 'bg-[#07080B]/90 text-[#F1F5F9]'
                  : lastEv.crit || lastEv.action === 'clash_win'
                  ? 'bg-[#FACC15]/15 border-[#FACC15]/60 text-[#FACC15]'
                  : lastEv.action === 'guard'
                  ? 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#22C55E]'
                  : lastEv.action === 'timeout' || lastEv.action === 'disconnect'
                  ? 'bg-[#EF4444]/15 border-[#EF4444]/45 text-[#FCA5A5]'
                  : 'bg-[#E62129]/12 border-[#E62129]/45 text-[#FCA5A5]'
              } ${isFlashing ? 'scale-[1.02]' : ''}`}
              style={
                lastEv.action === 'special'
                  ? {
                      borderColor: `${flashAccent}88`,
                      boxShadow: `0 0 14px ${flashAccent}28`,
                    }
                  : undefined
              }
            >
              {lastEv.label}
            </div>
          )}

          <div className="relative z-10 grid grid-cols-2 gap-4 items-start">
            {/* Me */}
            {me && (
              <div
                className={`flex flex-col items-center text-center rounded-xl p-2 transition-all duration-200 ${
                  isFlashing && lastEv?.target === me.username && (lastEv?.damage || 0) > 0
                    ? 'bg-[#EF4444]/12 ring-2 ring-[#EF4444]/60 combat-anim-hit'
                    : isFlashing && lastEv?.actor === me.username && lastEv?.action === 'guard'
                    ? 'bg-[#22C55E]/10 ring-2 ring-[#22C55E]/50 combat-anim-guard'
                    : isFlashing &&
                      lastEv?.actor === me.username &&
                      (lastEv?.action === 'special' ||
                        lastEv?.action === 'ultimate' ||
                        lastEv?.action === 'clash_win')
                    ? 'combat-anim-special'
                    : isFlashing && lastEv?.actor === me.username && lastEv?.action === 'strike'
                    ? 'combat-anim-attack-right'
                    : ''
                }`}
              >
                <CharacterAvatar
                  charId={me.charId}
                  stageName={me.stageName}
                  level={me.level}
                  frameId={currentUser.equippedCosmetics?.frameId}
                  size="lg"
                />
                <div className="text-xs font-extrabold text-[#FACC15] mt-2 truncate max-w-full">
                  {me.cosmetics?.emblemIcon ? `${me.cosmetics.emblemIcon} ` : ''}
                  {me.username} (Tú)
                </div>
                {me.cosmetics?.titleName && (
                  <div className="text-[10px] font-bold text-amber-300/90 truncate max-w-full">
                    {me.cosmetics.titleName}
                  </div>
                )}
                <div className="text-[11px] font-bold text-[#8A92A2] truncate max-w-full">
                  Nv.{me.level} · {me.stageName}
                </div>
                {me.streakLabel && (
                  <div className="text-[10px] font-extrabold text-[#FACC15] truncate max-w-full mt-0.5 tabular-nums">
                    🔥 {me.streakLabel}
                    {me.ultBoostPct ? ` (+${me.ultBoostPct}% Def.)` : ''}
                  </div>
                )}
                <div className="w-full max-w-[160px] mt-2">
                  <div className="flex justify-between text-[11px] font-bold tabular-nums mb-1">
                    <span className="text-[#22C55E]">HP</span>
                    <span>
                      {me.hp}/{me.maxHp}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#030406] border border-[#1B1E26] overflow-hidden">
                    <div
                      className="h-full bg-[#22C55E] transition-all duration-300"
                      style={{ width: `${myPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-bold tabular-nums mt-1.5 mb-0.5">
                    <span className="truncate" style={{ color: myEnergy.color }}>
                      {myEnergy.barLabel}
                    </span>
                    <span>{me.aura}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#030406] border border-[#1B1E26] overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${me.aura}%`,
                        background: `linear-gradient(90deg, ${myEnergy.barGradientFrom}, ${myEnergy.barGradientTo})`,
                      }}
                    />
                  </div>
                  {me.guarding && (
                    <div className="mt-1.5 text-[11px] font-bold text-[#22C55E]">
                      🛡️ Guardia activa
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Rival */}
            {rival && (
              <div
                className={`flex flex-col items-center text-center rounded-xl p-2 transition-all duration-200 ${
                  isFlashing && lastEv?.target === rival.username && (lastEv?.damage || 0) > 0
                    ? 'bg-[#EF4444]/12 ring-2 ring-[#EF4444]/60 combat-anim-hit'
                    : isFlashing && lastEv?.actor === rival.username && lastEv?.action === 'guard'
                    ? 'bg-[#22C55E]/10 ring-2 ring-[#22C55E]/50 combat-anim-guard'
                    : isFlashing &&
                      lastEv?.actor === rival.username &&
                      (lastEv?.action === 'special' ||
                        lastEv?.action === 'ultimate' ||
                        lastEv?.action === 'clash_win')
                    ? 'combat-anim-special'
                    : isFlashing && lastEv?.actor === rival.username && lastEv?.action === 'strike'
                    ? 'combat-anim-attack-left'
                    : ''
                }`}
              >
                <CharacterAvatar
                  charId={rival.charId}
                  stageName={rival.stageName}
                  level={rival.level}
                  size="lg"
                />
                <div className="text-xs font-extrabold text-[#F1F5F9] mt-2 truncate max-w-full flex items-center gap-1">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      rivalConnected ? 'bg-[#22C55E]' : 'bg-[#FACC15] animate-pulse'
                    }`}
                  />
                  <span className="truncate">
                    {rival.cosmetics?.emblemIcon ? `${rival.cosmetics.emblemIcon} ` : ''}
                    {rival.username}
                  </span>
                </div>
                {rival.cosmetics?.titleName && (
                  <div className="text-[10px] font-bold text-[#FCA5A5] truncate max-w-full">
                    {rival.cosmetics.titleName}
                  </div>
                )}
                <div className="text-[11px] font-bold text-[#8A92A2] truncate max-w-full">
                  Nv.{rival.level} · {rival.stageName}
                </div>
                {rival.streakLabel && (
                  <div className="text-[10px] font-extrabold text-[#FACC15] truncate max-w-full mt-0.5 tabular-nums">
                    🔥 {rival.streakLabel}
                    {rival.ultBoostPct ? ` (+${rival.ultBoostPct}% Def.)` : ''}
                  </div>
                )}
                <div className="w-full max-w-[160px] mt-2">
                  <div className="flex justify-between text-[11px] font-bold tabular-nums mb-1">
                    <span className="text-[#EF4444]">HP</span>
                    <span>
                      {rival.hp}/{rival.maxHp}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#030406] border border-[#1B1E26] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#EF4444] to-[#F97316] transition-all duration-300"
                      style={{ width: `${rivalPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-bold tabular-nums mt-1.5 mb-0.5">
                    <span className="truncate" style={{ color: rivalEnergy.color }}>
                      {rivalEnergy.barLabel}
                    </span>
                    <span>{rival.aura}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#030406] border border-[#1B1E26] overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${rival.aura}%`,
                        background: `linear-gradient(90deg, ${rivalEnergy.barGradientFrom}, ${rivalEnergy.barGradientTo})`,
                      }}
                    />
                  </div>
                  {rival.guarding && (
                    <div className="mt-1.5 text-[11px] font-bold text-[#4ADE80]">
                      🛡️ En Guardia
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Battle Controls or Result */}
        {activeMatch.status === 'active' ? (
          <section className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5">
            {activeMatch.clash ? (
              <div
                className="rounded-2xl bg-[#07080B] border-2 p-4 text-center flex flex-col gap-3"
                style={{ borderColor: clashEnergy.color }}
              >
                <div
                  className="text-sm font-black uppercase"
                  style={{ color: clashEnergy.color }}
                >
                  ⚡ ¡{clashEnergy.clashLabel} EN VIVO! ({myTaps} vs {rivalTaps})
                </div>
                <div className="text-xs text-[#8A92A2] tabular-nums">
                  ¡Toca más rápido que {rivalName}! Tiempo:{' '}
                  {(clashSecondsLeft / 1000).toFixed(1)}s
                </div>
                <div className="h-5 rounded-full bg-[#101218] border border-[#1B1E26] overflow-hidden relative">
                  <div
                    className="h-full transition-all duration-75"
                    style={{
                      width: `${clashBalancePct}%`,
                      background: `linear-gradient(90deg, #22C55E, ${clashEnergy.color})`,
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    unlockPvpAudio();
                    playTechniqueCombatSound({
                      slot: 'charge',
                      skillName: myMoveset.ultimate.name,
                      attacker: me
                        ? { charId: me.charId, stageName: me.stageName, level: me.level }
                        : undefined,
                    });
                    onSendClashTap(activeMatch.id);
                  }}
                  className="min-h-[62px] w-full rounded-xl af-crimson-btn text-white font-black text-base active:scale-95 transition-transform"
                >
                  ⚡ ¡{myEnergy.chargeLabel.toUpperCase()}! ({myTaps} toques)
                </button>
              </div>
            ) : (
              <>
                {/* Turn Banner + Visible Countdown Bar */}
                <div
                  className={`rounded-xl px-3.5 py-2.5 border flex flex-col gap-2 ${
                    isMyTurn
                      ? 'bg-[#FACC15]/10 border-[#FACC15]/50'
                      : 'bg-[#07080B] border-[#1B1E26]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                    <span className={isMyTurn ? 'text-[#FACC15]' : 'text-[#8A92A2]'}>
                      {isMyTurn
                        ? '🔥 ¡Es tu turno! Elige movimiento'
                        : `⏳ Turno de ${activeMatch.turn}...`}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 tabular-nums font-black ${
                        turnSecLeft <= 6
                          ? 'text-[#EF4444]'
                          : isMyTurn
                          ? 'text-[#FACC15]'
                          : 'text-[#CBD5E1]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {turnSecLeft}s
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#030406] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-100 ${
                        turnSecLeft <= 6
                          ? 'bg-[#EF4444]'
                          : isMyTurn
                          ? 'bg-[#FACC15]'
                          : 'bg-[#94A3B8]'
                      }`}
                      style={{ width: `${turnPct}%` }}
                    />
                  </div>
                </div>

                {/* Agile Mobile Action Buttons (Phase-matched 4-move kit with preview hints) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    disabled={!isMyTurn || !connected}
                    onClick={() => {
                      if (soundEnabled) unlockPvpAudio();
                      onSendAction(activeMatch.id, 'strike');
                    }}
                    className="min-h-[62px] px-3 py-2 rounded-xl bg-[#101218] border border-[#E62129]/55 hover:border-[#E62129] text-[#F1F5F9] flex flex-col items-center justify-center gap-0.5 disabled:opacity-45 active:scale-[0.98] transition-transform"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black max-w-full">
                      <Swords className="w-3.5 h-3.5 text-[#E62129] shrink-0" />
                      <span className="truncate">{myMoveset.physical.name}</span>
                    </span>
                    <span className="text-[10px] font-bold text-[#FCA5A5] truncate max-w-full">
                      Golpe directo · +30% {myEnergy.shortName}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!isMyTurn || !connected || (me?.aura || 0) < 40}
                    onClick={() => {
                      if (soundEnabled) unlockPvpAudio();
                      onSendAction(activeMatch.id, 'special');
                    }}
                    className="min-h-[62px] px-3 py-2 rounded-xl bg-[#101218] border text-[#F1F5F9] flex flex-col items-center justify-center gap-0.5 disabled:opacity-45 active:scale-[0.98] transition-transform"
                    style={{
                      borderColor:
                        isMyTurn && connected && (me?.aura || 0) >= 40
                          ? `${myMoveset.accentColor}B0`
                          : '#1B1E26',
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black max-w-full">
                      <Sparkles
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: myMoveset.accentColor }}
                      />
                      <span className="truncate">{myMoveset.special.name}</span>
                    </span>
                    <span
                      className="text-[10px] font-bold truncate max-w-full"
                      style={{ color: myEnergy.color }}
                    >
                      {(me?.aura || 0) >= 40
                        ? `Técnica potente · -40% ${myEnergy.shortName}`
                        : `Requiere 40% ${myEnergy.shortName}`}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!isMyTurn || !connected}
                    onClick={() => {
                      if (soundEnabled) unlockPvpAudio();
                      onSendAction(activeMatch.id, 'guard');
                    }}
                    className="min-h-[62px] px-3 py-2 rounded-xl bg-[#101218] border border-[#22C55E]/50 hover:border-[#22C55E] text-[#F1F5F9] flex flex-col items-center justify-center gap-0.5 disabled:opacity-45 active:scale-[0.98] transition-transform"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black max-w-full">
                      <Shield className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                      <span className="truncate">{myMoveset.guard.name}</span>
                    </span>
                    <span className="text-[10px] font-bold text-[#22C55E] truncate max-w-full">
                      Bloqueo +8% HP · +20% {myEnergy.shortName}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!isMyTurn || !connected || (me?.aura || 0) < 100}
                    onClick={() => {
                      if (soundEnabled) unlockPvpAudio();
                      onSendAction(activeMatch.id, 'ultimate');
                    }}
                    className={`min-h-[62px] px-3 py-2 rounded-xl flex flex-col items-center justify-center gap-0.5 active:scale-[0.98] transition-transform ${
                      isMyTurn && connected && (me?.aura || 0) >= 100
                        ? 'bg-gradient-to-br from-[#E62129] to-[#991B1B] border border-[#FF4D54] text-white shadow-[0_0_16px_rgba(230,33,41,0.38)]'
                        : 'bg-[#07080B] border border-[#1B1E26] text-[#8A92A2] opacity-55'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black max-w-full">
                      <Flame className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{myMoveset.ultimate.name}</span>
                    </span>
                    <span className="text-[10px] font-bold opacity-95 truncate max-w-full">
                      {(me?.aura || 0) >= 100
                        ? `Choque / Remate · ${myEnergy.clashLabel}`
                        : `Definitiva (${me?.aura || 0}% ${myEnergy.shortName})`}
                    </span>
                  </button>
                </div>
              </>
            )}

            {/* Quick Emotes Strip (4-5 always available: owned online emotes + tactical quick reactions) */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-[#1B1E26]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-0.5">
                Emotes:
              </span>
              {ownedEmotes.slice(0, 5).map((em) => (
                <button
                  key={em.id}
                  type="button"
                  disabled={!connected || !onSendEmote}
                  onClick={() => {
                    if (soundEnabled) unlockPvpAudio();
                    onSendEmote?.(activeMatch.id, em.id);
                  }}
                  className="px-2.5 py-1 rounded-lg border border-amber-400/35 bg-[#0A0D16] hover:border-amber-400 text-[11px] font-bold text-amber-200 inline-flex items-center gap-1 disabled:opacity-45"
                >
                  <span>{em.icon}</span>
                  <span>{em.name.replace(/^Emote PvP:\s*/i, '')}</span>
                </button>
              ))}
              {ownedEmotes.length < 4 &&
                FALLBACK_QUICK_EMOTES.slice(0, 4 - ownedEmotes.length).map((em) => (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() => triggerLocalQuickEmote(em)}
                    className="px-2.5 py-1 rounded-lg border border-[#1E2534] bg-[#07090F] hover:border-[#E62129] text-[11px] font-bold text-slate-200 inline-flex items-center gap-1"
                  >
                    <span>{em.icon}</span>
                    <span>{em.label}</span>
                  </button>
                ))}
            </div>

            <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-3 flex flex-col gap-1.5">
              {activeMatch.log.map((entry, idx) => (
                <div
                  key={idx}
                  className={`text-xs ${
                    idx === 0 ? 'text-[#F1F5F9] font-bold' : 'text-[#8A92A2]'
                  }`}
                >
                  {entry}
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section
            className={`rounded-2xl border p-5 text-center flex flex-col gap-4 ${
              iWon
                ? 'bg-[radial-gradient(circle_at_50%_15%,rgba(202,138,4,0.07),#0A0B0F_75%)] border-[#FACC15]/55'
                : 'bg-[#0A0B0F] border-[#EF4444]/45'
            }`}
          >
            <div className="text-3xl" aria-hidden="true">
              {iWon ? '🏆' : '💥'}
            </div>
            <div>
              <h3 className="text-xl font-black text-[#F1F5F9]">
                {iWon ? '¡Victoria en la Arena PvP!' : `Victoria de ${activeMatch.winner}`}
              </h3>
              <p className="text-xs sm:text-sm text-[#8A92A2] mt-1">
                {activeMatch.log[0] ||
                  (iWon
                    ? `Derrotaste a ${rivalName} en ${activeMatch.round} rondas.`
                    : `Gran pelea contra ${rivalName} en ${activeMatch.round} rondas.`)}
              </p>
              {iWon && victoryQuote && (
                <div
                  className="mt-3 rounded-xl bg-[#07080B] border px-3.5 py-2.5 text-left"
                  style={{ borderColor: `${myEnergy.color}66` }}
                >
                  <div
                    className="text-[11px] font-extrabold uppercase tracking-wider"
                    style={{ color: myEnergy.color }}
                  >
                    {getCharacterStage(activeMeCharId, activeMeLevel).char.name} dice:
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-[#F1F5F9] italic mt-0.5 leading-snug">
                    “{victoryQuote}”
                  </p>
                </div>
              )}
            </div>

            {/* Quick Post-Match Summary */}
            {winnerFinisher && (
              <div
                className="rounded-xl border px-3 py-2 text-xs font-black"
                style={{
                  borderColor: `${winnerFinisher.color}66`,
                  backgroundColor: `${winnerFinisher.color}14`,
                  color: winnerFinisher.color,
                }}
              >
                {winnerFinisher.icon} Remate Visual de {activeMatch.winner}: {winnerFinisher.title}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2.5">
                <div className="text-[10px] font-bold uppercase text-[#8A92A2]">
                  Tu daño
                </div>
                <div className="text-base font-black text-[#4ADE80] tabular-nums mt-0.5">
                  {myTotalDamage} HP
                </div>
              </div>
              <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2.5">
                <div className="text-[10px] font-bold uppercase text-[#8A92A2]">
                  Daño rival
                </div>
                <div className="text-base font-black text-[#F1F5F9] tabular-nums mt-0.5">
                  {rivalTotalDamage} HP
                </div>
              </div>
              <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2.5">
                <div className="text-[10px] font-bold uppercase text-[#8A92A2]">
                  XP ganado
                </div>
                <div className="text-base font-black text-[#FACC15] tabular-nums mt-0.5">
                  +{myXpEarned} XP
                </div>
              </div>
              <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2.5">
                <div className="text-[10px] font-bold uppercase text-[#8A92A2]">
                  Monedas
                </div>
                <div className="text-base font-black text-amber-300 tabular-nums mt-0.5">
                  +{myCoinsEarned} 🪙
                </div>
              </div>
            </div>

            {myRewardNotice && (
              <div className="rounded-xl bg-[#07080B] border border-amber-500/40 px-3 py-2 text-xs font-semibold text-amber-200">
                {myRewardNotice}
              </div>
            )}

            {rivalRequestedRematch && !iRequestedRematch && (
              <div className="rounded-xl bg-[#FACC15]/12 border border-[#FACC15]/50 px-3 py-2 text-xs font-extrabold text-[#FACC15]">
                🔥 ¡{rivalName} quiere la revancha (amistosa, 0 monedas/XP)!
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={iRequestedRematch || !connected}
                onClick={() => {
                  stopAllCombatAudio();
                  if (onRequestRematch) {
                    onRequestRematch(activeMatch.id);
                  } else {
                    onSendChallenge(rivalName);
                  }
                }}
                className={`min-h-[46px] px-3 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 disabled:opacity-60 ${
                  rivalRequestedRematch && !iRequestedRematch
                    ? 'bg-gradient-to-br from-[#FACC15] to-[#D97706] text-[#030406] shadow-[0_0_16px_rgba(250,204,21,0.3)]'
                    : 'bg-[#180B0E] border border-[#E62129]/65 text-white hover:border-[#E62129]'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                {iRequestedRematch
                  ? `Esperando a ${rivalName}...`
                  : rivalRequestedRematch
                  ? '¡Aceptar Revancha!'
                  : 'Revancha'}
              </button>
              <button
                type="button"
                onClick={() => {
                  cleanupTransientClashState();
                  onClearMatch();
                }}
                className="min-h-[46px] px-3 rounded-xl af-crimson-btn text-white text-xs font-black"
              >
                Volver al Lobby
              </button>
            </div>
          </section>
        )}
      </div>
    );
  }

  const onlineMap = new Map(onlineUsers.map((u) => [u.username, u]));
  const friendsList = currentUser.friends || [];
  const otherOnlineUsers = onlineUsers.filter(
    (u) => u.username !== currentUser.username && !friendsList.includes(u.username)
  );

  const saveTournamentState = (next: PvpTournamentBracketState | null) => {
    setTournament(next);
    if (typeof window === 'undefined') return;
    try {
      const key = getTournamentStorageKey(currentUser.username);
      if (!next) {
        window.localStorage.removeItem(key);
      } else {
        window.localStorage.setItem(key, JSON.stringify(next));
      }
    } catch {
      // ignore storage quota errors
    }
  };

  const handleCreateCopaRelampago = () => {
    const candidates: PvpBracketSlot[] = [];
    const seen = new Set<string>([currentUser.username]);

    for (const ou of onlineUsers) {
      if (seen.has(ou.username)) continue;
      seen.add(ou.username);
      candidates.push({
        name: ou.username,
        charId: ou.charId || 'vegeta',
        level: ou.level || 1,
        online: true,
      });
    }
    for (const fname of friendsList) {
      if (seen.has(fname)) continue;
      const fu = allUsers[fname];
      if (!fu) continue;
      seen.add(fname);
      candidates.push({
        name: fu.username,
        charId: fu.charId || 'vegeta',
        level: getLevelInfo(fu.xp || 0).level,
        online: onlineMap.has(fu.username),
      });
    }
    for (const u of Object.values(allUsers)) {
      if (candidates.length >= 3) break;
      if (seen.has(u.username)) continue;
      seen.add(u.username);
      candidates.push({
        name: u.username,
        charId: u.charId || 'goku',
        level: getLevelInfo(u.xp || 0).level,
        online: onlineMap.has(u.username),
      });
    }
    const fallbacks: PvpBracketSlot[] = [
      { name: 'Rival Crimson', charId: 'vegeta', level: Math.max(1, lv.level), online: false },
      { name: 'Sombra Z', charId: 'sasuke', level: Math.max(1, lv.level), online: false },
      { name: 'Maestro Tenkaichi', charId: 'gojo', level: Math.max(1, lv.level), online: false },
    ];
    while (candidates.length < 3) {
      candidates.push(fallbacks[candidates.length]);
    }

    const nextBracket: PvpTournamentBracketState = {
      cupName: `Copa Relámpago #${Math.floor(Date.now() % 900) + 100}`,
      createdAt: new Date().toISOString(),
      semiFinals: [
        {
          name: currentUser.username,
          charId: currentUser.charId,
          level: lv.level,
          online: connected,
        },
        candidates[0],
        candidates[1],
        candidates[2],
      ],
      semiWinners: [null, null],
      champion: null,
    };
    saveTournamentState(nextBracket);
    onToast('🏆 ¡Cuadro de Copa Relámpago creado! Reta a tu rival o abre sala de copa.');
  };

  const totalPvpWins = currentUser.pvpWins || 0;
  const totalPvpLosses = currentUser.pvpLosses || 0;
  const totalPvpMatches = totalPvpWins + totalPvpLosses;
  const pvpWinRate =
    totalPvpMatches > 0 ? Math.round((totalPvpWins / totalPvpMatches) * 100) : 0;

  return (
    <div className="flex flex-col gap-4">
      {/* Competitive PvP Arena Hero */}
      <section
        className="rounded-2xl border p-4 sm:p-5 bg-[radial-gradient(circle_at_90%_12%,rgba(230,33,41,0.16),#080B12_62%)] flex flex-col gap-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
        style={{ borderColor: 'rgba(230, 33, 41, 0.45)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <CharacterAvatar
              charId={st.char.id}
              stageName={st.stageName}
              level={st.effectiveLevel}
              frameId={currentUser.equippedCosmetics?.frameId}
              size="md"
            />
            <div className="min-w-0">
              <div className="text-[11px] font-black uppercase tracking-wider text-[#E62129] flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5 shrink-0" />
                <span>Coliseo PvP Online & Liga</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-[#F1F5F9] truncate">
                {currentUser.equippedCosmetics?.emblemId
                  ? `${getShopItemById(currentUser.equippedCosmetics.emblemId)?.icon || ''} `
                  : ''}
                {currentUser.username} · {st.char.name}
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5 tabular-nums">
                Nv.{lv.level} · {st.stageName} ·{' '}
                <span className="font-bold" style={{ color: lobbyMoveset.energy.color }}>
                  {lobbyMoveset.energy.name}
                </span>{' '}
                · HP {myMaxHp} · ATK {myBaseAtk}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] font-extrabold tabular-nums">
                <span className="px-2 py-0.5 rounded-md bg-[#0E1813] border border-[#22C55E]/35 text-[#4ADE80]">
                  {totalPvpWins}V / {totalPvpLosses}D ({pvpWinRate}%)
                </span>
                {lobbyTrainingBonus.badgeLabel && (
                  <span className="text-[#FACC15]">
                    🔥 +{lobbyTrainingBonus.bonusAura}% {lobbyMoveset.energy.shortName} · +{lobbyTrainingBonus.ultBoostPct}% Ult
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
            {onOpenShop && (
              <button
                type="button"
                onClick={() => onOpenShop('equipamiento')}
                className="min-h-[38px] px-3 rounded-xl bg-amber-500/12 border border-amber-500/40 hover:bg-amber-500/20 text-xs font-black text-amber-300 tabular-nums whitespace-nowrap"
              >
                🪙 {Math.max(0, Math.floor(Number(currentUser.coins || 0)))} · Tienda
              </button>
            )}
            <div className="min-h-[38px] inline-flex items-center gap-2 px-3 rounded-xl bg-[#07090F] border border-[#1E2433] text-xs font-bold whitespace-nowrap">
              {connected ? (
                <>
                  <Wifi className="w-4 h-4 text-[#22C55E]" />
                  <span className="text-[#22C55E]">
                    En línea ({onlineUsers.length})
                  </span>
                </>
              ) : (
                <>
                  <WifiOff className="w-4 h-4 text-[#FACC15] animate-pulse" />
                  <span className="text-[#FACC15]">
                    {reconnecting ? 'Reconectando...' : 'Conectando...'}
                  </span>
                  {onRetryConnect && (
                    <button
                      type="button"
                      onClick={onRetryConnect}
                      className="ml-1 px-2 py-0.5 rounded-md bg-[#101218] border border-[#1B1E26] hover:border-[#E62129] text-[11px] font-bold text-[#F1F5F9]"
                    >
                      Reintentar
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mode Switcher (Choque Dimensional 3D vs Duelo de Espíritus) + 4-Arena Selector + Audio Controls */}
        <div className="rounded-xl bg-[#07090F] border border-[#1C2232] p-2.5 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl bg-[#0B0F1A] border border-[#1E2638] p-0.5">
              <button
                type="button"
                onClick={() => changePvpMode('clash3d')}
                disabled={webglUnavailable}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-black transition-colors whitespace-nowrap ${
                  pvpMode === 'clash3d' && !webglUnavailable
                    ? 'bg-[#E62129] text-white shadow-[0_0_12px_rgba(230,33,41,0.3)]'
                    : 'text-[#94A3B8] hover:text-white'
                } disabled:opacity-40`}
              >
                ⚔️ Choque Dimensional 3D
              </button>
              <button
                type="button"
                onClick={() => changePvpMode('spirits')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-black transition-colors whitespace-nowrap ${
                  pvpMode === 'spirits' || webglUnavailable
                    ? 'bg-[#E62129] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                🃏 Duelo de Espíritus
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={toggleHighPerf3D}
                title="Optimiza gráficos 3D para celular (sin sombras costosas, mayor fluidez)"
                className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 ${
                  highPerf3D
                    ? 'bg-[#251A06] border-[#FACC15]/55 text-[#FDE047]'
                    : 'bg-[#0B0D14] border-[#1B1E26] text-[#94A3B8]'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{highPerf3D ? 'Alto rendimiento' : 'Calidad alta'}</span>
              </button>
              <button
                type="button"
                onClick={toggleSound}
                className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 ${
                  soundEnabled
                    ? 'bg-[#180B0E] border-[#E62129]/55 text-[#FCA5A5]'
                    : 'bg-[#0B0D14] border-[#1B1E26] text-[#64748B]'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>SFX</span>
              </button>
              <button
                type="button"
                onClick={toggleVoicesMuted}
                className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 ${
                  voicesMuted
                    ? 'bg-[#0B0D14] border-[#1B1E26] text-[#64748B]'
                    : 'bg-[#171206] border-[#FACC15]/45 text-[#FACC15]'
                }`}
              >
                {voicesMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span>{voicesMuted ? 'Voces Off' : 'Voces On'}</span>
              </button>
            </div>
          </div>

          {pvpMode === 'clash3d' && !webglUnavailable && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#151B28]">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">
                Escenario 3D:
              </span>
              <button
                type="button"
                onClick={() => changeArenaPref('auto')}
                className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-bold transition-colors ${
                  arenaPref === 'auto'
                    ? 'bg-[#E62129]/20 border-[#E62129] text-white'
                    : 'bg-[#0B0E17] border-[#1B2232] text-slate-300 hover:border-[#E62129]/50'
                }`}
              >
                🎲 Aleatorio
              </button>
              {PVP_ARENA_THEME_IDS.map((id) => {
                const a = PVP_ARENA_THEMES[id];
                const active = arenaPref === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => changeArenaPref(id)}
                    className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-bold transition-colors ${
                      active
                        ? 'bg-[#E62129]/20 border-[#E62129] text-white'
                        : 'bg-[#0B0E17] border-[#1B2232] text-slate-300 hover:border-[#E62129]/50'
                    }`}
                  >
                    {a.icon} {a.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <PhaseMovesetPreview moveset={lobbyMoveset} compact />
      </section>

      {/* PvP Sub-Navigation (Combate, Ranking, Historial, Torneos, Sobres) */}
      <nav
        aria-label="Secciones de Arena PvP"
        className="flex gap-1.5 overflow-x-auto no-scrollbar p-1.5 rounded-2xl bg-[#080B12] border border-[#1C2230]"
      >
        {(
          [
            { id: 'combate', label: 'Combate', icon: Swords },
            {
              id: 'ranking',
              label: 'Ranking',
              icon: Trophy,
              badge: unreadFriendCount,
            },
            { id: 'historial', label: 'Historial', icon: History },
            { id: 'torneos', label: 'Torneos', icon: Award },
            { id: 'sobres', label: 'Sobres', icon: PackageOpen },
          ] as Array<{
            id: PvpLobbySubTab;
            label: string;
            icon: typeof Swords;
            badge?: number;
          }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`min-h-[42px] flex-1 px-3 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#E62129] border-[#FF4D54] text-white shadow-[0_0_16px_rgba(230,33,41,0.3)]'
                  : 'bg-[#0C101A] border-[#1B2230] text-[#94A3B8] hover:text-white hover:border-[#E62129]/45'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
              {tab.badge && tab.badge > 0 ? (
                <span className="px-1.5 py-0.5 rounded bg-white text-[#E62129] text-[10px] font-black leading-none tabular-nums">
                  {tab.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Incoming PvP Invites always visible in lobby so user never misses a live challenge */}
      {incomingInvites.length > 0 && (
        <section className="rounded-2xl border-2 border-[#E62129] bg-[#13080B] p-4 flex flex-col gap-3 shadow-[0_0_24px_rgba(230,33,41,0.2)]">
          <div className="text-xs font-black uppercase tracking-wider text-[#FCA5A5] flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-[#E62129]" />
            Desafíos PvP Entrantes
          </div>
          {incomingInvites.map((inv) => (
            <div
              key={inv.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-[#07090F] border border-[#E62129]/40"
            >
              <div className="flex items-center gap-3">
                <CharacterAvatar
                  charId={inv.fromCharId}
                  stageName={
                    getCharacterStage(inv.fromCharId, inv.fromLevel || 1).stageName
                  }
                  level={inv.fromLevel || 1}
                  size="sm"
                />
                <div>
                  <div className="text-sm font-black text-[#F1F5F9]">
                    {inv.fromUsername} te desafía a combate
                  </div>
                  <div className="text-xs text-[#8A92A2]">
                    Guerrero Nv.{inv.fromLevel} · Duelo amistoso (0 monedas / 0 XP)
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onAcceptInvite(inv.id)}
                  className="min-h-[42px] px-4 rounded-xl bg-[#E62129] hover:bg-[#f02f37] text-white text-xs font-black whitespace-nowrap"
                >
                  ⚔️ Aceptar Duelo
                </button>
                <button
                  type="button"
                  onClick={() => onDeclineInvite(inv.id)}
                  className="min-h-[42px] px-3 rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#8A92A2] whitespace-nowrap"
                >
                  Rechazar
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {subTab === 'combate' && (
        <>
          {/* Public Random Arena Card + Daily PvP XP Cap */}
          <section className="rounded-2xl border border-[#E62129]/45 bg-[linear-gradient(135deg,rgba(230,33,41,0.1),#090C14_55%)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-black text-white">
                  Arena Pública Aleatoria
                </h3>
                <span className="text-xs font-black text-[#FACC15] tabular-nums">
                  XP PvP hoy: {dailyPvpXpEarned} / {DAILY_PVP_XP_CAP}
                </span>
              </div>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Empareja al azar contra rivales fuera de tu lista de amigos. Otorga monedas (+20 victoria / +8 derrota) y XP hasta {DAILY_PVP_XP_CAP} XP por día local.
              </p>
              <p className="text-[11px] text-amber-300/90">
                Anti-farmeo: Salas privadas, retos a amigos y revanchas otorgan 0 monedas y 0 XP.
              </p>
            </div>

            <div className="shrink-0">
              {queuedPublic ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-amber-300 tabular-nums">
                    Buscando rival ({queueSize} en cola)...
                  </span>
                  {onLeavePublicQueue && (
                    <button
                      type="button"
                      onClick={onLeavePublicQueue}
                      className="min-h-[44px] px-3.5 rounded-xl bg-[#101218] border border-rose-500/45 text-xs font-bold text-rose-300 whitespace-nowrap"
                    >
                      Salir
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!connected || !onJoinPublicQueue}
                  onClick={() => onJoinPublicQueue?.()}
                  className="min-h-[46px] px-5 rounded-xl af-crimson-btn text-white text-xs sm:text-sm font-black disabled:opacity-50 whitespace-nowrap"
                >
                  ⚔️ Buscar Duelo Público
                </button>
              )}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Room Code Matchmaking */}
            <section className="lg:col-span-5 bg-[#090C14] border border-[#1C2230] rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5">
              <div>
                <h3 className="text-base font-extrabold text-[#F1F5F9] flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#FACC15]" />
                  Sala Privada con Código
                </h3>
                <p className="text-xs text-[#8A92A2] mt-1">
                  Crea una sala y pasa el código a tu amigo para pelear en vivo desde cualquier celular.
                </p>
              </div>

              {roomCode ? (
                <div className="rounded-xl bg-[#07080B] border border-[#E62129]/55 p-3.5 text-center space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A92A2]">
                    Esperando rival en la sala...
                  </div>
                  <div className="text-2xl font-black tracking-[0.25em] text-[#FACC15] font-mono">
                    {roomCode}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyRoomCode()}
                      className={`min-h-[42px] rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                        copiedCode
                          ? 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#22C55E]'
                          : 'bg-[#101218] border-[#1B1E26] text-[#F1F5F9] hover:border-[#E62129]'
                      }`}
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                          ¡Copiado!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#FCA5A5]" />
                          Copiar
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleShareRoomCode()}
                      className={`min-h-[42px] rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                        sharedCode
                          ? 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#22C55E]'
                          : 'bg-[#E62129] border-[#FF4D54]/50 text-white font-black'
                      }`}
                    >
                      {sharedCode ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                          ¡Listo!
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          Compartir
                        </>
                      )}
                    </button>
                  </div>
                  {onLeaveRoom && (
                    <button
                      type="button"
                      onClick={onLeaveRoom}
                      className="text-[11px] font-semibold text-[#8A92A2] hover:text-[#FCA5A5] pt-0.5"
                    >
                      Cerrar sala
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!connected}
                  onClick={onCreateRoom}
                  className="min-h-[44px] w-full rounded-xl bg-[#161B26] border border-[#E62129]/45 hover:bg-[#E62129] text-[#F1F5F9] text-xs font-black disabled:opacity-50 transition-colors"
                >
                  ⚡ Crear Sala PvP
                </button>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!joinCode.trim()) return;
                  onJoinRoom(joinCode.trim());
                }}
                className="flex gap-2 pt-2 border-t border-[#1B1E26]"
              >
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  placeholder="Código (ej: KI7X2)"
                  className="flex-1 min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3 text-xs sm:text-sm font-mono uppercase text-[#F1F5F9] focus:outline-none focus:border-[#E62129]"
                />
                <button
                  type="submit"
                  disabled={!connected}
                  className="min-h-[44px] px-4 rounded-xl bg-[#E62129] text-white text-xs font-black whitespace-nowrap disabled:opacity-50"
                >
                  Entrar
                </button>
              </form>
            </section>

            {/* Friends Direct PvP Challenge */}
            <section className="lg:col-span-7 bg-[#090C14] border border-[#1C2230] rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-[#F1F5F9] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#E62129]" />
                  Retar a Mis Amigos ({friendsList.length})
                </h3>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!friendNameInput.trim()) return;
                  onAddFriendByName(friendNameInput);
                  setFriendNameInput('');
                }}
                className="flex gap-2"
              >
                <input
                  value={friendNameInput}
                  onChange={(e) => setFriendNameInput(e.target.value)}
                  placeholder="Agregar amigo por usuario..."
                  className="flex-1 min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-xs sm:text-sm text-[#F1F5F9] focus:outline-none focus:border-[#E62129]"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#10141E] border border-[#1E2534] hover:border-[#E62129] text-xs font-bold text-[#F1F5F9] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Agregar
                </button>
              </form>

              {friendsList.length === 0 ? (
                <p className="text-xs text-[#8A92A2] py-2">
                  Aún no agregaste amigos. Escribe el usuario de un amigo arriba o usa una Sala Privada con código para pelear al instante.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {friendsList.map((fname) => {
                    const online = onlineMap.get(fname);
                    const fu = allUsers[fname];
                    const fLv = fu ? getLevelInfo(fu.xp || 0).level : online?.level || 1;
                    const fCharId = fu?.charId || online?.charId || 'vegeta';
                    const fStage = fu
                      ? getCharacterStage(fCharId, fLv).stageName
                      : online?.stageName || 'Guerrero';
                    return (
                      <div
                        key={fname}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#07080B] border border-[#1B1E26]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <CharacterAvatar
                            charId={fCharId}
                            stageName={fStage}
                            level={fLv}
                            frameId={fu?.equippedCosmetics?.frameId}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#F1F5F9] truncate flex items-center gap-1.5">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  online ? 'bg-[#22C55E]' : 'bg-[#64748B]'
                                }`}
                              />
                              <span className="truncate">{fname}</span>
                            </div>
                            <div className="text-xs text-[#8A92A2] truncate">
                              Nv.{fLv} · {fStage} ·{' '}
                              <span className={online ? 'text-[#22C55E]' : 'text-[#64748B]'}>
                                {online ? 'En línea' : 'Offline'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!online || !connected}
                          onClick={() => onSendChallenge(fname)}
                          className={`min-h-[40px] px-3.5 rounded-xl text-xs font-black whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                            online
                              ? 'bg-[#E62129] hover:bg-[#f02f37] text-white'
                              : 'bg-[#101218] border border-[#1B1E26] text-[#64748B] cursor-not-allowed'
                          }`}
                        >
                          <Swords className="w-3.5 h-3.5" />
                          {online ? 'Retar' : 'Offline'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {otherOnlineUsers.length > 0 && (
                <div className="pt-3 border-t border-[#1B1E26] space-y-2">
                  <div className="text-xs font-bold text-[#8A92A2]">
                    Otros guerreros conectados ahora:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {otherOnlineUsers.map((ou) => (
                      <button
                        key={ou.username}
                        type="button"
                        onClick={() => onSendChallenge(ou.username)}
                        className="min-h-[38px] px-3 rounded-lg bg-[#07080B] border border-[#22C55E]/40 text-xs font-bold text-[#F1F5F9] hover:border-[#E62129] inline-flex items-center gap-1.5"
                      >
                        <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                        ⚔️ Retar a {ou.username} (Nv.{ou.level})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {subTab === 'ranking' && (
        <RankingTab
          currentUser={currentUser}
          allUsers={allUsers}
          groups={groups}
          embeddedInPvp
          defaultSubTab="pvp_season"
          onToggleFriend={(u) => onToggleFriend?.(u)}
          onAddFriendByName={onAddFriendByName}
          onCloneRoutine={(author, rid) => onCloneRoutine?.(author, rid)}
          onToggleGroup={(gid) => onToggleGroup?.(gid)}
          onCreateGroup={(n, d) => onCreateGroup?.(n, d)}
          onChallengeFriend={(uname) => onSendChallenge(uname)}
          onMarkFriendNotificationsRead={onMarkFriendNotificationsRead}
        />
      )}

      {subTab === 'historial' && (
        <section className="bg-[#090C14] border border-[#1C2230] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-black text-[#F1F5F9] flex items-center gap-2">
                <History className="w-4 h-4 text-[#E62129]" />
                Historial de Combates PvP
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Registro detallado de tus últimos duelos online en este dispositivo.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-black tabular-nums">
              <span className="px-2.5 py-1 rounded-lg bg-[#0E1813] border border-[#22C55E]/35 text-[#4ADE80]">
                {totalPvpWins} Victorias
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#160A0D] border border-[#E62129]/40 text-[#FCA5A5]">
                {totalPvpLosses} Derrotas
              </span>
            </div>
          </div>

          {matchHistory.length === 0 ? (
            <div className="rounded-xl border border-[#1B2230] bg-[#06080D] p-6 text-center space-y-2">
              <p className="text-sm font-bold text-[#F1F5F9]">
                Todavía no hay duelos cerrados en tu historial local.
              </p>
              <p className="text-xs text-[#8A92A2]">
                Completa una pelea en la Arena Pública o Sala Privada para ver rondas, daño total y recompensas.
              </p>
              <button
                type="button"
                onClick={() => setSubTab('combate')}
                className="min-h-[40px] px-4 rounded-xl bg-[#E62129] text-white text-xs font-black mt-1"
              >
                Ir a Combate
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {matchHistory.map((item) => {
                const oppLv = item.opponentLevel || 1;
                const oppStage = getCharacterStage(
                  item.opponentCharId || 'vegeta',
                  oppLv
                ).stageName;
                const dateStr = new Date(item.dateIso).toLocaleDateString(
                  'es-ES',
                  { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }
                );
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border px-3.5 py-3 bg-[#07090F] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                      item.won
                        ? 'border-[#22C55E]/40'
                        : 'border-[#E62129]/35'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CharacterAvatar
                        charId={item.opponentCharId || 'vegeta'}
                        stageName={oppStage}
                        level={oppLv}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                              item.won
                                ? 'bg-[#22C55E]/15 text-[#4ADE80]'
                                : 'bg-[#E62129]/15 text-[#FCA5A5]'
                            }`}
                          >
                            {item.won ? 'Victoria' : 'Derrota'}
                          </span>
                          <span className="text-sm font-black text-[#F1F5F9] truncate">
                            vs {item.opponent}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#8A92A2] mt-0.5 tabular-nums">
                          {dateStr} · {item.rounds} rondas · {item.damageDealt} daño ·{' '}
                          {item.matchKind === 'public_random'
                            ? 'Arena Pública'
                            : 'Sala / Reto'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 tabular-nums text-xs font-black">
                      {item.xpEarned > 0 && (
                        <span className="px-2 py-1 rounded-lg bg-[#FACC15]/12 border border-[#FACC15]/30 text-[#FACC15]">
                          +{item.xpEarned} XP
                        </span>
                      )}
                      {item.coinsEarned > 0 && (
                        <span className="px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-400/30 text-amber-300">
                          +{item.coinsEarned} 🪙
                        </span>
                      )}
                      {onlineMap.has(item.opponent) && (
                        <button
                          type="button"
                          onClick={() => onSendChallenge(item.opponent)}
                          className="min-h-[34px] px-2.5 rounded-lg bg-[#E62129] text-white text-[11px] font-black whitespace-nowrap"
                        >
                          Revancha
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {subTab === 'torneos' && (
        <section className="bg-[#090C14] border border-[#E62129]/35 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[10.5px] font-black uppercase tracking-wider text-[#E62129]">
                Torneos y Retos por Llaves
              </div>
              <h3 className="text-base sm:text-lg font-black text-[#F1F5F9]">
                Copa Relámpago PvP (4 Guerreros)
              </h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Armá un cuadro rápido contra amigos o rivales en línea y lanzá sala privada o reto directo desde cada cruce.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCreateCopaRelampago}
                className="min-h-[42px] px-4 rounded-xl af-crimson-btn text-white text-xs font-black whitespace-nowrap"
              >
                {tournament ? '↻ Nuevo Cuadro' : '🏆 Crear Copa Relámpago'}
              </button>
              <button
                type="button"
                disabled={!connected}
                onClick={() => {
                  onCreateRoom();
                  setSubTab('combate');
                }}
                className="min-h-[42px] px-3.5 rounded-xl bg-[#10141F] border border-[#1E2534] hover:border-[#FACC15] text-xs font-black text-[#FACC15] whitespace-nowrap disabled:opacity-50"
              >
                🔑 Sala de Torneo
              </button>
            </div>
          </div>

          {tournament ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#07090F] border border-[#1B2230]">
                <span className="text-xs font-black text-[#FACC15]">
                  🏆 {tournament.cupName}
                </span>
                {tournament.champion ? (
                  <span className="text-xs font-black text-[#4ADE80]">
                    Campeón: {tournament.champion}
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-[#94A3B8]">
                    En curso · Marca ganadores tras cada duelo
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[0, 1].map((matchIdx) => {
                  const p1 = tournament.semiFinals[matchIdx * 2];
                  const p2 = tournament.semiFinals[matchIdx * 2 + 1];
                  const winner = tournament.semiWinners[matchIdx];
                  const rivalOnline = onlineMap.has(p2.name);
                  return (
                    <div
                      key={matchIdx}
                      className="rounded-xl border border-[#1E2636] bg-[#070A11] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between text-[11px] font-black text-[#94A3B8] uppercase">
                        <span>Semifinal {matchIdx + 1}</span>
                        {winner && (
                          <span className="text-[#4ADE80]">Pasa: {winner}</span>
                        )}
                      </div>
                      {[p1, p2].map((fighter) => {
                        const isWinner = winner === fighter.name;
                        const isMe = fighter.name === currentUser.username;
                        return (
                          <div
                            key={fighter.name}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border ${
                              isWinner
                                ? 'bg-[#0E1813] border-[#22C55E]/50'
                                : 'bg-[#0B0E16] border-[#1B2230]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-black text-white truncate">
                                {fighter.name} {isMe ? '(Tú)' : ''}
                              </div>
                              <div className="text-[10px] text-[#94A3B8]">
                                Nv.{fighter.level} ·{' '}
                                {onlineMap.has(fighter.name) || isMe
                                  ? 'En línea'
                                  : 'Offline / Simulado'}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const nextWinners: [string | null, string | null] = [
                                  ...tournament.semiWinners,
                                ] as [string | null, string | null];
                                nextWinners[matchIdx] = fighter.name;
                                saveTournamentState({
                                  ...tournament,
                                  semiWinners: nextWinners,
                                  champion:
                                    tournament.champion &&
                                    !nextWinners.includes(tournament.champion)
                                      ? null
                                      : tournament.champion,
                                });
                              }}
                              className={`min-h-[32px] px-2.5 rounded-lg text-[10.5px] font-black whitespace-nowrap ${
                                isWinner
                                  ? 'bg-[#22C55E] text-slate-950'
                                  : 'bg-[#131926] border border-[#232C3F] text-slate-200 hover:border-[#E62129]'
                              }`}
                            >
                              {isWinner ? '✓ Ganador' : 'Avanzar'}
                            </button>
                          </div>
                        );
                      })}
                      {matchIdx === 0 && rivalOnline && (
                        <button
                          type="button"
                          onClick={() => onSendChallenge(p2.name)}
                          className="min-h-[38px] w-full rounded-lg bg-[#E62129] text-white text-xs font-black"
                        >
                          ⚔️ Retar ahora a {p2.name}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Gran Final */}
              <div className="rounded-xl border border-[#FACC15]/45 bg-[#120E06] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-[10.5px] font-black uppercase text-[#FACC15]">
                    Gran Final de Copa
                  </div>
                  <div className="text-sm font-black text-white mt-0.5">
                    {tournament.semiWinners[0] || 'Ganador Semifinal 1'} vs{' '}
                    {tournament.semiWinners[1] || 'Ganador Semifinal 2'}
                  </div>
                </div>
                {tournament.semiWinners[0] && tournament.semiWinners[1] && (
                  <div className="flex flex-wrap gap-2">
                    {[tournament.semiWinners[0], tournament.semiWinners[1]].map(
                      (finalist) => (
                        <button
                          key={finalist}
                          type="button"
                          onClick={() => {
                            saveTournamentState({
                              ...tournament,
                              champion: finalist,
                            });
                            onToast(`👑 ¡${finalist} se coronó campeón de ${tournament.cupName}!`);
                          }}
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-black whitespace-nowrap ${
                            tournament.champion === finalist
                              ? 'bg-[#FACC15] text-slate-950'
                              : 'bg-[#1D2332] border border-[#FACC15]/40 text-[#FACC15]'
                          }`}
                        >
                          👑 {finalist}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#1B2230] bg-[#06080D] p-5 text-center text-xs text-[#94A3B8]">
              Presiona <strong className="text-white">“Crear Copa Relámpago”</strong> para armar las llaves automáticas con los guerreros conectados o tus amigos.
            </div>
          )}
        </section>
      )}

      {subTab === 'sobres' && (
        <section className="bg-[#090C14] border border-[#E62129]/35 rounded-2xl p-4 sm:p-5 space-y-3.5">
          {onOpenShop && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#140A0D] border border-[#E62129]/45 px-3.5 py-2.5">
              <div className="text-xs text-[#E2E8F0]">
                <strong className="text-[#FCA5A5]">Tienda Unificada:</strong>{' '}
                Comprá sobres, personajes y equipamiento desde un solo lugar.
              </div>
              <button
                type="button"
                onClick={() => onOpenShop('sobres')}
                className="min-h-[36px] px-3.5 rounded-lg af-crimson-btn text-white text-xs font-black whitespace-nowrap"
              >
                Ir a Tienda · Sobres →
              </button>
            </div>
          )}
          <PetPackOpenerSection
            user={currentUser}
            onEquipPet={onEquipPet}
            onToggleFavoritePet={onToggleFavoritePet}
            onOpenPetPack={onOpenPetPack}
            title="Sobres de Mascotas PvP"
            subtitle="Gana monedas en combates públicos o entrenos para abrir sobres Despertar Chibi, Torre, PvP Élite y Clásicos."
          />
        </section>
      )}
    </div>
  );
}
