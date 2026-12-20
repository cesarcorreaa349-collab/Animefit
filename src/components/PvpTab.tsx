import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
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
import { resolvePvpEnergyProfile } from '../utils/pvpEnergyProfiles';
import { Pvp3DErrorBoundary } from './Pvp3DErrorBoundary';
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
  playKiFullTick,
  resetVoiceEngineCooldowns,
  setVoiceEngineEnabled,
  speakCombatPhrase,
  speakTechniqueShout,
  stopVoiceEngine,
  triggerClashHaptic,
} from '../utils/voiceEngine';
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
import { CHARACTERS } from '../data/characters';
import { getStreakImpactVisual } from '../data/streakRewards';
import { useHudPreferences } from '../utils/hudPreferences';
import { getTodayTrainingSessionBonus } from '../utils/trainingDailyBonus';
import { HudSettingsButton } from './HudSettingsControl';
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
                ? 'bg-[radial-gradient(circle_at_35%_30%,#FEF9C3_0%,#FACC15_38%,#EA580C_78%,#451A03_100%)] border-[#FEF08A] shadow-[0_0_26px_rgba(250,204,21,0.82),inset_0_2px_6px_rgba(255,255,255,0.45)]'
                : 'bg-[radial-gradient(circle_at_35%_30%,#7DD3FC_0%,#0284C7_50%,#0B111E_100%)] border-[#FACC15]/80 shadow-[0_0_16px_rgba(250,204,21,0.34),inset_0_2px_4px_rgba(255,255,255,0.28)]'
              : isBasic
              ? 'bg-[radial-gradient(circle_at_35%_30%,#BAE6FD_0%,#2563EB_52%,#0F172A_100%)] border-[#E0F2FE] shadow-[0_0_22px_rgba(56,189,248,0.68),inset_0_2px_5px_rgba(255,255,255,0.4)]'
              : ready
              ? 'bg-[radial-gradient(circle_at_35%_30%,#BAE6FD_0%,#0284C7_50%,#0F172A_100%)] border-[#E0F2FE] shadow-[0_0_22px_rgba(56,189,248,0.65),inset_0_2px_5px_rgba(255,255,255,0.35)]'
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
        className="text-center leading-tight max-w-[66px] sm:max-w-[82px] landscape:max-w-[58px]"
        style={{ textShadow: '0 1px 3px rgba(0,0,0,0.98), 0 0 6px rgba(0,0,0,0.95)' }}
      >
        <div className="text-[8px] sm:text-[9px] landscape:text-[7.2px] font-black text-white truncate">
          {techName}
        </div>
        <div
          className="text-[7px] sm:text-[8px] landscape:text-[6.8px] font-extrabold tabular-nums truncate"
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
  const [clash3dError, setClash3dError] = useState<{
    stage: string;
    message: string;
  } | null>(null);
  const [clash3dContextLost, setClash3dContextLost] = useState(false);
  const [clash3dRetryNonce, setClash3dRetryNonce] = useState(0);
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

  // Real-time PvP 3D movement, joystick, Ki charging & action cooldown state
  const [isChargingKi, setIsChargingKi] = useState(false);
  const isChargingKiRef = useRef(false);
  const kiChargePointerIdRef = useRef<number | null>(null);
  const kiLoopMatchRef = useRef<PvpMatchState | null>(null);
  const kiLoopPracticeFnRef = useRef<
    ((actorName: string, action: 'strike' | 'special' | 'guard' | 'ultimate' | 'charge_ki' | 'dash') => void) | null
  >(null);
  const kiLoopSendFnRef = useRef<
    ((matchId: string, action: 'strike' | 'special' | 'guard' | 'ultimate' | 'charge_ki' | 'dash') => boolean | void) | null
  >(null);
  const kiLoopSoundRef = useRef(true);
  const [kiFullFlash, setKiFullFlash] = useState(false);
  const kiFullFlashTimerRef = useRef<number | null>(null);
  const [kiAccumCount, setKiAccumCount] = useState(0);
  const kiAccumTimerRef = useRef<number | null>(null);
  const [showDebugVectors, setShowDebugVectors] = useState(false);
  const camDragRef = useRef<{ pointerId: number; lastX: number; lastY: number } | null>(null);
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
    resourceUntil: number;
  }>({ dashUntil: 0, strikeUntil: 0, specialUntil: 0, guardUntil: 0, resourceUntil: 0 });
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
  const { prefs: hudPrefs, hudScaleFactor } = useHudPreferences();
  const [practiceMatch, setPracticeMatch] = useState<PvpMatchState | null>(null);
  const [practiceBotMode, setPracticeBotMode] = useState<'calm' | 'sparring'>('sparring');
  const [practicePlayerCharId, setPracticePlayerCharId] = useState<string>(currentUser.charId);
  const [practiceRivalCharId, setPracticeRivalCharId] = useState<string>('vegeta');
  const [matchIntroBanner, setMatchIntroBanner] = useState<{
    id: string;
    meLabel: string;
    rivalLabel: string;
    bonusNote?: string;
  } | null>(null);
  const rivalDashCdUntilRef = useRef(0);
  const practiceClashTimerRef = useRef<number | null>(null);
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

  const [myAwakeningUntilMs, setMyAwakeningUntilMs] = useState<number>(0);
  const [myAwakeningUsedMatchId, setMyAwakeningUsedMatchId] = useState<string | null>(null);
  const [clashCountdown, setClashCountdown] = useState<number | null>(null);
  const clashCountdownTimerRef = useRef<number | null>(null);
  const clashCountdownKeyRef = useRef<number | null>(null);
  const [clashResultStamp, setClashResultStamp] = useState<{
    id: number;
    text: string;
    won: boolean;
  } | null>(null);
  const clashStampTimerRef = useRef<number | null>(null);
  const lastClashSnapshotRef = useRef<{
    endsAt: number;
    myTaps: number;
    rivalTaps: number;
  } | null>(null);
  const clashResolvingRef = useRef<number | null>(null);
  const practiceClashStateRef = useRef<PvpMatchState | null>(null);
  const clashCountdownValueRef = useRef<number | null>(null);
  // Fixed-size pool (4 slots) for high-contrast floating combat labels (zero unbounded DOM churn)
  const [floatingLabels, setFloatingLabels] = useState<
    Array<{
      slot: number;
      seq: number;
      text: string;
      color: string;
      leftPct: number;
      topPct: number;
    }>
  >([]);
  const floatLabelSeqRef = useRef(0);
  const floatLabelTimersRef = useRef<Record<number, number>>({});

  const cleanupTransientClashState = useCallback(() => {
    stopAllCombatAudio();
    stopVoiceEngine();
    isChargingKiRef.current = false;
    setIsChargingKi(false);
    setKiAccumCount(0);
    if (kiAccumTimerRef.current) {
      window.clearTimeout(kiAccumTimerRef.current);
      kiAccumTimerRef.current = null;
    }
    camDragRef.current = null;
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
    clashCountdownKeyRef.current = null;
    lastClashSnapshotRef.current = null;
    clashResolvingRef.current = null;
    clashCountdownValueRef.current = null;
    setClashCountdown(null);
    setClashResultStamp(null);
    setFloatingLabels([]);
    clash3dCtrlRef.current?.resetCombatEffects('both');
    clash3dCtrlRef.current?.setLocalChargingKi(false);
    clash3dCtrlRef.current?.setLocalMoveInput(0, 0);
    clash3dCtrlRef.current?.setClashCountdownActive(false);
    clash3dCtrlRef.current?.setClashClimax(0);
    setEmotesTrayOpen(false);
    setArenaMenuOpen(false);
    setEvoInfoOpen(false);
    setVisibleEmote(null);
    setFloatingImpact(null);
    setEvolutionBanner(null);
    setHudTelemetry(null);
    setMyAwakeningUntilMs(0);
    setMyAwakeningUsedMatchId(null);
    setRtCooldowns({ dashUntil: 0, strikeUntil: 0, specialUntil: 0, guardUntil: 0, resourceUntil: 0 });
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
    if (clashCountdownTimerRef.current) {
      window.clearInterval(clashCountdownTimerRef.current);
      clashCountdownTimerRef.current = null;
    }
    if (clashStampTimerRef.current) {
      window.clearTimeout(clashStampTimerRef.current);
      clashStampTimerRef.current = null;
    }
    Object.values(floatLabelTimersRef.current).forEach((tId) => {
      window.clearTimeout(tId);
    });
    floatLabelTimersRef.current = {};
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

  // Push a high-contrast floating combat callout into a fixed 4-slot pool
  const pushFloatingCombatLabel = useCallback(
    (text: string, color: string, side: 'me' | 'rival' | 'center' = 'center') => {
      const seq = (floatLabelSeqRef.current += 1);
      const slot = seq % 4;
      const leftPct = side === 'me' ? 30 : side === 'rival' ? 70 : 50;
      const topPct = 34 + (slot % 2) * 9;
      if (floatLabelTimersRef.current[slot]) {
        window.clearTimeout(floatLabelTimersRef.current[slot]);
      }
      setFloatingLabels((prev) => {
        const filtered = prev.filter((item) => item.slot !== slot);
        return [...filtered, { slot, seq, text, color, leftPct, topPct }];
      });
      floatLabelTimersRef.current[slot] = window.setTimeout(() => {
        setFloatingLabels((prev) =>
          prev.filter((item) => !(item.slot === slot && item.seq === seq))
        );
        delete floatLabelTimersRef.current[slot];
      }, 1050);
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
  const dailyTrainingBonus = useMemo(
    () => getTodayTrainingSessionBonus(currentUser),
    [currentUser]
  );
  const streakImpactVisual = useMemo(
    () => getStreakImpactVisual(currentUser.equippedCosmetics?.streakImpactId),
    [currentUser.equippedCosmetics?.streakImpactId]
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

  // Real challenges/invites immediately supersede offline practice mode
  useEffect(() => {
    if (activeMatch) {
      setPracticeMatch(null);
    }
  }, [activeMatch]);

  const currentMatch = activeMatch || practiceMatch;
  const isPracticeMatch = !activeMatch && Boolean(practiceMatch);

  useEffect(() => {
    practiceClashStateRef.current = practiceMatch;
  }, [practiceMatch]);

  useEffect(() => {
    clashCountdownValueRef.current = clashCountdown;
  }, [clashCountdown]);

  // Live 100ms tick for turn countdown, clash countdown, and 30s disconnect grace countdown
  useEffect(() => {
    if (!currentMatch || currentMatch.status !== 'active') return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 100);
    return () => window.clearInterval(id);
  }, [currentMatch?.id, currentMatch?.status]);

  // Trigger brief visual hit/action pulse + differentiated technique sound strictly once per event ID
  const activeMatchId = currentMatch?.id || null;
  const lastEvObj = currentMatch?.lastEvent || null;
  const lastEventId = lastEvObj?.id || null;

  useEffect(() => {
    playedPvpEventIdsRef.current.clear();
    animatedEventIdsRef.current.clear();
    lastClashEndsAtRef.current = null;
    rivalDashCdUntilRef.current = 0;
    setUltTriggeredBy({});
    if (!activeMatchId) {
      cleanupTransientClashState();
      setMatchIntroBanner(null);
    } else {
      setEvolutionBanner(null);
      setHudTelemetry(null);
      setFloatingImpact(null);
      const m = activeMatch || practiceMatch;
      const meF = m?.players[currentUser.username];
      const rName =
        m?.playerOrder.find((n) => n !== currentUser.username) || m?.playerOrder[1];
      const rF = rName ? m?.players[rName] : undefined;
      if (m && meF && rF) {
        setMatchIntroBanner({
          id: m.id,
          meLabel: `${meF.stageName}`,
          rivalLabel: `${rF.stageName}`,
          bonusNote: dailyTrainingBonus.active ? dailyTrainingBonus.shortBadge : undefined,
        });
      }
    }
  }, [activeMatchId, cleanupTransientClashState]);

  useEffect(() => {
    if (!matchIntroBanner) return;
    const t = window.setTimeout(() => setMatchIntroBanner(null), 2200);
    return () => window.clearTimeout(t);
  }, [matchIntroBanner]);

  useEffect(() => {
    if (!lastEventId || !lastEvObj || !currentMatch) return;
    setFlashEventId(lastEventId);

    if (lastEvObj.actor && lastEvObj.actor !== currentUser.username && lastEvObj.action === 'dash') {
      rivalDashCdUntilRef.current = Date.now() + 850;
    }

    // Abort sustained Ki hold immediately on unblocked hitstun against player
    if (
      isChargingKiRef.current &&
      lastEvObj.target === currentUser.username &&
      (lastEvObj.damage || 0) > 0 &&
      !lastEvObj.blocked
    ) {
      stopChargingKi();
    }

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
      const actorFighter = currentMatch.players[lastEvObj.actor];
      const fallbackTargetName = currentMatch.playerOrder.find(
        (n) => n !== lastEvObj.actor
      );
      const targetName = lastEvObj.target || fallbackTargetName;
      const targetFighter = targetName ? currentMatch.players[targetName] : undefined;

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
          eventKey: `pvp_ev:${currentMatch.id}:${lastEventId}`,
        });
      } else if (action === 'special') {
        playTechniqueCombatSound({
          slot: 'special',
          skillName: lastEvObj.skillName || actorMoveset?.special.name,
          attacker: attackerActor,
          defender: defenderActor,
          isCrit: Boolean(lastEvObj.crit),
          isBlocked: Boolean(lastEvObj.blocked),
          eventKey: `pvp_ev:${currentMatch.id}:${lastEventId}`,
        });
      } else if (action === 'guard' || action === 'clash_reflect') {
        playTechniqueCombatSound({
          slot: action === 'clash_reflect' ? 'clash_reflect' : 'guard',
          skillName: lastEvObj.skillName || actorMoveset?.guard.name,
          attacker: attackerActor,
          defender: defenderActor,
          isBlocked: action === 'clash_reflect',
          eventKey: `pvp_ev:${currentMatch.id}:${lastEventId}`,
        });
      } else if (action === 'strike') {
        playTechniqueCombatSound({
          slot: 'physical',
          skillName: lastEvObj.skillName || actorMoveset?.physical.name,
          attacker: attackerActor,
          defender: defenderActor,
          isCrit: Boolean(lastEvObj.crit),
          isBlocked: Boolean(lastEvObj.blocked),
          eventKey: `pvp_ev:${currentMatch.id}:${lastEventId}`,
        });
      } else if (action === 'charge_ki') {
        if (lastEvObj.actor === currentUser.username) {
          const gained = Math.max(1, Math.round(lastEvObj.auraGain || 1));
          setKiAccumCount((prev) => prev + gained);
          if (kiAccumTimerRef.current) window.clearTimeout(kiAccumTimerRef.current);
          kiAccumTimerRef.current = window.setTimeout(() => setKiAccumCount(0), 650);
        } else {
          playTechniqueCombatSound({
            slot: 'charge',
            skillName: lastEvObj.skillName,
            attacker: attackerActor,
            eventKey: `pvp_ev:${currentMatch.id}:${lastEventId}`,
          });
        }
      } else if (action === 'meteor_hit') {
        if (lastEvObj.target !== currentUser.username) {
          playPvpMeteorImpactSound(lastEvObj.crit ? 'critical' : 'normal');
        }
        triggerClashHaptic(25);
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

      if (lastEvObj.skillName && (action === 'special' || action === 'ultimate' || action === 'strike')) {
        const isMeActor = lastEvObj.actor === currentUser.username;
        if (action !== 'strike' || lastEvObj.crit) {
          pushFloatingCombatLabel(
            lastEvObj.skillName.toUpperCase(),
            isMeActor ? '#7DD3FC' : '#E879F9',
            isMeActor ? 'me' : 'rival'
          );
        }
        if (lastEvObj.damage && lastEvObj.damage > 0 && !lastEvObj.blocked) {
          triggerClashHaptic(lastEvObj.crit || action === 'ultimate' ? 28 : 18);
          if (lastEvObj.crit) {
            speakCombatPhrase(
              lastEvObj.actor || 'fighter',
              actorFighter?.charId,
              'crit'
            );
          }
        }
      } else if (action === 'guard' && lastEvObj.actor === currentUser.username) {
        pushFloatingCombatLabel('Esquiva', '#E9D5FF', 'me');
      }
    }

    const t = window.setTimeout(() => setFlashEventId(null), 700);
    return () => window.clearTimeout(t);
  }, [lastEventId, lastEvObj, currentMatch, currentUser.username, showImpactPopup, pushFloatingCombatLabel]);

  // Play clash onset cue & run mandatory 3-2-1 pre-clash countdown strictly once per clash
  const activeClashEndsAt = currentMatch?.clash?.endsAt || null;
  const activeClashInitiator = currentMatch?.clash?.initiator || null;
  useEffect(() => {
    if (!activeMatchId || !activeClashEndsAt || !activeClashInitiator || !currentMatch) {
      if (clashCountdownTimerRef.current) {
        window.clearInterval(clashCountdownTimerRef.current);
        clashCountdownTimerRef.current = null;
      }
      if (clashCountdown !== null) {
        setClashCountdown(null);
      }
      clash3dCtrlRef.current?.setClashCountdownActive(false);
      clash3dCtrlRef.current?.setClashClimax(0);
      // Display brief clash result stamp right after a clash ends
      const snap = lastClashSnapshotRef.current;
      if (snap) {
        lastClashSnapshotRef.current = null;
        const margin = snap.myTaps - snap.rivalTaps;
        const won = margin >= 0;
        setClashResultStamp({
          id: Date.now(),
          text: won
            ? `⚡ ¡CHOQUE GANADO! (${snap.myTaps} vs ${snap.rivalTaps})`
            : `💥 CHOQUE PERDIDO (${snap.myTaps} vs ${snap.rivalTaps})`,
          won,
        });
        if (clashStampTimerRef.current) window.clearTimeout(clashStampTimerRef.current);
        clashStampTimerRef.current = window.setTimeout(() => {
          setClashResultStamp(null);
        }, 2100);
      }
      return;
    }

    // Track latest clash tap counts for the post-clash result stamp
    const rName =
      currentMatch.playerOrder.find((n) => n !== currentUser.username) ||
      currentMatch.playerOrder[1];
    lastClashSnapshotRef.current = {
      endsAt: activeClashEndsAt,
      myTaps: currentMatch.clash?.taps[currentUser.username] || 0,
      rivalTaps: currentMatch.clash?.taps[rName] || 0,
    };

    // Update 3D climax intensity as clash nears its final 2.4s
    const msLeft = Math.max(0, activeClashEndsAt - Date.now());
    const climax = msLeft <= 2400 ? Math.min(1, Math.max(0, 1 - msLeft / 2400)) : 0;
    clash3dCtrlRef.current?.setClashClimax(climax);

    if (clashCountdownKeyRef.current === activeClashEndsAt) return;
    clashCountdownKeyRef.current = activeClashEndsAt;

    // Centralized cleanup + voice/haptic takeover when Dimensional Clash starts
    clash3dCtrlRef.current?.resetCombatEffects('both');
    stopVoiceEngine();
    triggerClashHaptic(25);
    const meForClash = currentMatch.players[currentUser.username];
    speakCombatPhrase(currentUser.username, meForClash?.charId, 'clash_start');

    pushFloatingCombatLabel('¡CHOQUE DIMENSIONAL!', '#FACC15', 'center');
    setClashCountdown(3);
    clashCountdownValueRef.current = 3;
    clash3dCtrlRef.current?.setClashCountdownActive(true);
    let step = 3;
    if (clashCountdownTimerRef.current) window.clearInterval(clashCountdownTimerRef.current);
    clashCountdownTimerRef.current = window.setInterval(() => {
      step -= 1;
      if (step <= 0) {
        if (clashCountdownTimerRef.current) {
          window.clearInterval(clashCountdownTimerRef.current);
          clashCountdownTimerRef.current = null;
        }
        setClashCountdown(null);
        clashCountdownValueRef.current = null;
        clash3dCtrlRef.current?.setClashCountdownActive(false);
      } else {
        setClashCountdown(step);
        clashCountdownValueRef.current = step;
      }
    }, 340);

    if (lastClashEndsAtRef.current === activeClashEndsAt) return;
    lastClashEndsAtRef.current = activeClashEndsAt;
    const initFighter = currentMatch.players[activeClashInitiator];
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
  }, [activeMatchId, activeClashEndsAt, activeClashInitiator, currentMatch, currentUser.username, pushFloatingCombatLabel, nowMs]);

  // Trigger victory quote + voice + fanfare (or defeat SFX) strictly once per finished match
  const activeMatchStatus = currentMatch?.status || null;
  const activeMatchWinner = currentMatch?.winner || null;
  const activeMeCharId = currentMatch?.players[currentUser.username]?.charId || currentUser.charId;
  const activeMeLevel = currentMatch?.players[currentUser.username]?.level || lv.level;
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
    const loggedXp = currentMatch?.xpRewards?.[currentUser.username] ?? 0;
    const loggedCoins = currentMatch?.coinRewards?.[currentUser.username] ?? 0;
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
    currentMatch,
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
    currentMatch && (isPracticeMatch || pvpMode === 'clash3d') && !webglUnavailable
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

      const meMovesetSync = getCharacterPhaseMoveset(meF.charId, meF.level, meStage.stageName);
      const rivalMovesetSync = getCharacterPhaseMoveset(rivalF.charId, rivalF.level, rivalStage.stageName);
      const meEnergySync = resolvePvpEnergyProfile(meF.charId, meMovesetSync.energy);
      const rivalEnergySync = resolvePvpEnergyProfile(rivalF.charId, rivalMovesetSync.energy);

      const meSpec: PvpFighterVisualSpec = {
        username: meF.username,
        charId: meF.charId,
        stageIndex: meStage.stageIndex,
        stageName: meStage.stageName,
        profile: meProfile,
        auraColor: meStage.auraColor,
        streakImpactColor: streakImpactVisual?.color,
        equippedAccessories,
        hpPct: Math.max(0, Math.round((meF.hp / Math.max(1, meF.maxHp)) * 100)),
        auraPct: meF.aura,
        guarding: meF.guarding,
        awakeningActive: Date.now() < myAwakeningUntilMs,
        energyColor: meEnergySync.color,
        energySecondaryColor: meEnergySync.secondaryColor,
        energyParticleStyle: meEnergySync.particleStyle,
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
        energyColor: rivalEnergySync.color,
        energySecondaryColor: rivalEnergySync.secondaryColor,
        energyParticleStyle: rivalEnergySync.particleStyle,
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
    [currentUser.username, equippedAccessories, isClash3DActive, myAwakeningUntilMs, streakImpactVisual?.color, ultTriggeredBy]
  );

  // Offline Practice 3D match builder & simulation helpers
  const PRACTICE_RIVAL_NAME = 'Sparring Bot';

  const buildPracticeMatchState = useCallback(
    (playerCharId: string, rivalCharId: string): PvpMatchState => {
      const pStage = getActiveCharacterStage(currentUser, playerCharId);
      const rStage = getCharacterStage(rivalCharId, Math.max(1, lv.level));
      const pMoves = getCharacterPhaseMoveset(pStage.char.id, pStage.effectiveLevel, pStage.stageName);
      const rMoves = getCharacterPhaseMoveset(rStage.char.id, Math.max(1, lv.level), rStage.stageName);
      const startAura = Math.min(100, 15 + dailyTrainingBonus.pvpStartAuraBonus);
      const practiceHp = Math.max(340, myMaxHp);
      const now = Date.now();
      return {
        id: `practice_${now}`,
        status: 'active',
        matchKind: 'private_room',
        realtime: true,
        startedAt: now,
        floorSeed: Math.floor(now % 900000) + 100000,
        turn: currentUser.username,
        round: 1,
        winner: null,
        playerOrder: [currentUser.username, PRACTICE_RIVAL_NAME],
        playerStatus: {
          [currentUser.username]: { connected: true },
          [PRACTICE_RIVAL_NAME]: { connected: true },
        },
        players: {
          [currentUser.username]: {
            username: currentUser.username,
            charId: pStage.char.id,
            stageName: pStage.stageName,
            level: pStage.effectiveLevel,
            hp: practiceHp,
            maxHp: practiceHp,
            baseAtk: myBaseAtk,
            critChance: 0.16,
            aura: startAura,
            guarding: false,
            auraColor: pStage.char.auraColor,
            energyName: pMoves.energy.name,
            energyColor: pMoves.energy.color,
            streakLabel: dailyTrainingBonus.active ? dailyTrainingBonus.shortBadge : null,
          },
          [PRACTICE_RIVAL_NAME]: {
            username: PRACTICE_RIVAL_NAME,
            charId: rStage.char.id,
            stageName: rStage.stageName,
            level: Math.max(1, lv.level),
            hp: practiceHp,
            maxHp: practiceHp,
            baseAtk: Math.max(18, Math.round(myBaseAtk * 0.85)),
            critChance: 0.1,
            aura: 20,
            guarding: false,
            auraColor: rStage.char.auraColor,
            energyName: rMoves.energy.name,
            energyColor: rMoves.energy.color,
          },
        },
        clash: null,
        lastEvent: null,
        damageDealt: { [currentUser.username]: 0, [PRACTICE_RIVAL_NAME]: 0 },
        xpRewards: { [currentUser.username]: 0, [PRACTICE_RIVAL_NAME]: 0 },
        coinRewards: { [currentUser.username]: 0, [PRACTICE_RIVAL_NAME]: 0 },
        log: ['Modo Práctica 3D iniciado (sin consumo ni registro de historial).'],
      };
    },
    [currentUser, dailyTrainingBonus.active, dailyTrainingBonus.pvpStartAuraBonus, dailyTrainingBonus.shortBadge, lv.level, myBaseAtk, myMaxHp]
  );

  const retryClash3DMount = useCallback(() => {
    setClash3dError(null);
    setClash3dContextLost(false);
    setWebglUnavailable(false);
    setClash3dRetryNonce((n) => n + 1);
  }, []);

  const exit3DToLobby = useCallback(() => {
    cleanupTransientClashState();
    setClash3dError(null);
    setClash3dContextLost(false);
    if (isPracticeMatch) {
      setPracticeMatch(null);
    } else if (currentMatch) {
      changePvpMode('spirits');
    }
  }, [changePvpMode, cleanupTransientClashState, currentMatch, isPracticeMatch]);

  const startPracticeMatch = useCallback(
    (pChar = practicePlayerCharId, rChar = practiceRivalCharId) => {
      if (practiceClashTimerRef.current) {
        window.clearTimeout(practiceClashTimerRef.current);
        practiceClashTimerRef.current = null;
      }
      cleanupTransientClashState();
      setClash3dError(null);
      setClash3dContextLost(false);
      if (webglUnavailable) {
        setWebglUnavailable(false);
      }
      setClash3dRetryNonce((n) => n + 1);
      setPracticePlayerCharId(pChar);
      setPracticeRivalCharId(rChar);
      try {
        setPracticeMatch(buildPracticeMatchState(pChar, rChar));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setClash3dError({ stage: 'crear_partida_practica', message: msg });
        onToast(`No se pudo iniciar Práctica 3D: ${msg}`);
      }
    },
    [buildPracticeMatchState, cleanupTransientClashState, onToast, practicePlayerCharId, practiceRivalCharId, webglUnavailable]
  );

  const resetPracticeMatchVitals = useCallback(() => {
    setPracticeMatch((prev) => {
      if (!prev) return prev;
      const startAura = Math.min(100, 15 + dailyTrainingBonus.pvpStartAuraBonus);
      const nextPlayers: Record<string, PvpFighterState> = {};
      for (const [k, f] of Object.entries(prev.players)) {
        nextPlayers[k] = {
          ...f,
          hp: f.maxHp,
          aura: k === currentUser.username ? startAura : 20,
          guarding: false,
        };
      }
      const nextMatch: PvpMatchState = {
        ...prev,
        status: 'active',
        winner: null,
        clash: null,
        round: 1,
        startedAt: Date.now(),
        players: nextPlayers,
        lastEvent: null,
        log: ['Revancha Exprés lista · Arena y guerreros reposicionados.', ...prev.log.slice(0, 6)],
      };
      const payload = buildClashSyncPayload(nextMatch);
      if (payload) {
        clash3dCtrlRef.current?.resetCombatEffects('both');
        resetVoiceEngineCooldowns();
        clash3dCtrlRef.current?.resetForRematch(payload, resolvedArenaId);
      }
      return nextMatch;
    });
  }, [buildClashSyncPayload, currentUser.username, dailyTrainingBonus.pvpStartAuraBonus, resolvedArenaId]);

  const handleInstantRematch = useCallback(
    (mode: 'same' | 'mirror' | 'rotate') => {
      cleanupTransientClashState();
      if (practiceClashTimerRef.current) {
        window.clearTimeout(practiceClashTimerRef.current);
        practiceClashTimerRef.current = null;
      }
      let nextArenaId: PvpArenaThemeId = resolvedArenaId;
      if (mode === 'rotate') {
        const idx = PVP_ARENA_THEME_IDS.indexOf(resolvedArenaId);
        nextArenaId = PVP_ARENA_THEME_IDS[(idx + 1) % PVP_ARENA_THEME_IDS.length];
        changeArenaPref(nextArenaId);
      }
      if (isPracticeMatch && currentMatch) {
        const meF = currentMatch.players[currentUser.username];
        const rivName =
          currentMatch.playerOrder.find((n) => n !== currentUser.username) ||
          PRACTICE_RIVAL_NAME;
        const rivF = currentMatch.players[rivName];
        const pChar = meF?.charId || practicePlayerCharId;
        const rChar = mode === 'mirror' ? pChar : rivF?.charId || practiceRivalCharId;
        const nextMatch = buildPracticeMatchState(pChar, rChar);
        setPracticePlayerCharId(pChar);
        setPracticeRivalCharId(rChar);
        setPracticeMatch(nextMatch);
        const payload = buildClashSyncPayload(nextMatch);
        if (payload) {
          clash3dCtrlRef.current?.resetCombatEffects('both');
          resetVoiceEngineCooldowns();
          clash3dCtrlRef.current?.resetForRematch(payload, nextArenaId);
        }
        pushFloatingCombatLabel(
          mode === 'mirror'
            ? 'REVANCHA ESPEJO'
            : mode === 'rotate'
            ? PVP_ARENA_THEMES[nextArenaId].shortName.toUpperCase()
            : '¡REVANCHA EXPRÉS!',
          '#38BDF8',
          'center'
        );
      } else if (currentMatch) {
        if (mode === 'rotate') {
          clash3dCtrlRef.current?.setArenaTheme(nextArenaId);
          showImpactPopup(`🏟️ Arena rotada: ${PVP_ARENA_THEMES[nextArenaId].shortName}`, 'dodge');
        } else if (onRequestRematch) {
          onRequestRematch(currentMatch.id);
        } else {
          const rivName = currentMatch.playerOrder.find((n) => n !== currentUser.username);
          if (rivName) onSendChallenge(rivName);
        }
      }
    },
    [
      buildClashSyncPayload,
      buildPracticeMatchState,
      cleanupTransientClashState,
      currentMatch,
      currentUser.username,
      isPracticeMatch,
      onRequestRematch,
      onSendChallenge,
      practicePlayerCharId,
      practiceRivalCharId,
      pushFloatingCombatLabel,
      resolvedArenaId,
      showImpactPopup,
    ]
  );

  const applyPracticeCombatAction = useCallback(
    (
      actorName: string,
      action: 'strike' | 'special' | 'guard' | 'ultimate' | 'charge_ki' | 'dash'
    ) => {
      setPracticeMatch((prev) => {
        if (!prev || prev.status !== 'active') return prev;
        const targetName = prev.playerOrder.find((n) => n !== actorName) || PRACTICE_RIVAL_NAME;
        const actor = prev.players[actorName];
        const target = prev.players[targetName];
        if (!actor || !target) return prev;

        const evId = `pr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const actorMoveset = getCharacterPhaseMoveset(actor.charId, actor.level, actor.stageName);

        if (action === 'charge_ki') {
          // Discrete +1 progressive step in Practice 3D (smooth 1-by-1 accumulation)
          const step = actorName === currentUser.username ? 1 : 6;
          const nextAura = Math.min(100, actor.aura + step);
          return {
            ...prev,
            players: {
              ...prev.players,
              [actorName]: { ...actor, aura: nextAura, guarding: false },
            },
            lastEvent: {
              id: evId,
              actor: actorName,
              target: targetName,
              action: 'charge_ki',
              auraGain: nextAura - actor.aura,
              auraColor: actor.auraColor,
              label: `${actorName} carga ${actorMoveset.energy.shortName}`,
            },
          };
        }

        if (action === 'dash') {
          return {
            ...prev,
            players: {
              ...prev.players,
              [actorName]: { ...actor, guarding: false },
            },
            lastEvent: {
              id: evId,
              actor: actorName,
              target: targetName,
              action: 'dash',
              auraColor: actor.auraColor,
              label: `${actorName} realiza Dash`,
            },
          };
        }

        if (action === 'guard') {
          const heal = Math.round(actor.maxHp * 0.05);
          const nextHp = Math.min(actor.maxHp, actor.hp + heal);
          const nextAura = Math.min(100, actor.aura + 14);
          return {
            ...prev,
            players: {
              ...prev.players,
              [actorName]: { ...actor, hp: nextHp, aura: nextAura, guarding: true },
            },
            lastEvent: {
              id: evId,
              actor: actorName,
              target: targetName,
              action: 'guard',
              heal,
              skillName: actorMoveset.guard.name,
              auraColor: actor.auraColor,
              label: `🛡️ ${actorName} activa ${actorMoveset.guard.name}`,
            },
          };
        }

        if (prev.clash) return prev;

        // Trigger crisp 4.2s Beam Clash when using Ultimate while rival has >= 55% aura in sparring mode
        if (action === 'ultimate' && actor.aura >= 100 && target.aura >= 55 && practiceBotMode === 'sparring') {
          const clashEndsAt = Date.now() + 4200;
          const targetMoveset = getCharacterPhaseMoveset(target.charId, target.level, target.stageName);
          return {
            ...prev,
            players: {
              ...prev.players,
              [actorName]: { ...actor, aura: 0, guarding: false },
              [targetName]: { ...target, aura: Math.max(0, target.aura - 40), guarding: false },
            },
            clash: {
              initiator: actorName,
              endsAt: clashEndsAt,
              taps: { [actorName]: 1, [targetName]: 1 },
              initiatorSkill: actorMoveset.ultimate.name,
              defenderSkill: targetMoveset.ultimate.name,
              clashKind: 'beam_clash',
            },
            lastEvent: {
              id: evId,
              actor: actorName,
              target: targetName,
              action: 'ultimate',
              skillName: actorMoveset.ultimate.name,
              auraColor: actor.auraColor,
              label: `⚡ ¡Choque Dimensional de práctica: ${actorMoveset.ultimate.name}!`,
            },
          };
        }

        const actorEnergyProfile = resolvePvpEnergyProfile(actor.charId, actorMoveset.energy);
        let mult = 1;
        let auraCost = 0;
        let auraGain = 18 + actorEnergyProfile.hitBonusGain;
        let skillName = actorMoveset.physical.name;
        if (action === 'special') {
          if (actor.aura < 40) return prev;
          mult = 1.65;
          auraCost = 40;
          auraGain = 0;
          skillName = actorMoveset.special.name;
        } else if (action === 'ultimate') {
          if (actor.aura < 100) return prev;
          mult = 2.65;
          auraCost = 100;
          auraGain = 0;
          skillName = actorMoveset.ultimate.name;
        }

        const bonusMult =
          actorName === currentUser.username && dailyTrainingBonus.active && prev.round === 1
            ? 1 + dailyTrainingBonus.firstRoomDmgPct / 100
            : 1;
        const awakeningMult =
          actorName === currentUser.username && Date.now() < myAwakeningUntilMs ? 1.18 : 1;
        const targetDefMult =
          targetName === currentUser.username && dailyTrainingBonus.active && prev.round === 1
            ? 1 - dailyTrainingBonus.pvpRound1DefPct / 100
            : 1;
        const isCrit = Math.random() < actor.critChance;
        const rawDmg = Math.round(
          actor.baseAtk * mult * bonusMult * awakeningMult * targetDefMult * (isCrit ? 1.45 : 1)
        );
        const blocked = target.guarding;
        const finalDmg = Math.max(4, blocked ? Math.round(rawDmg * 0.35) : rawDmg);
        // Practice rival auto-recovers instead of ending match abruptly if player prefers endless practice
        let nextTargetHp = Math.max(1, target.hp - finalDmg);
        if (target.hp - finalDmg <= 0) {
          nextTargetHp = practiceBotMode === 'calm' ? target.maxHp : Math.round(target.maxHp * 0.8);
        }
        const nextActorAura = Math.max(0, Math.min(100, actor.aura - auraCost + auraGain));

        return {
          ...prev,
          round: Math.min(9, prev.round + (action === 'ultimate' ? 1 : 0)),
          players: {
            ...prev.players,
            [actorName]: { ...actor, aura: nextActorAura, guarding: false },
            [targetName]: { ...target, hp: nextTargetHp, guarding: false },
          },
          damageDealt: {
            ...(prev.damageDealt || {}),
            [actorName]: (prev.damageDealt?.[actorName] || 0) + finalDmg,
          },
          lastEvent: {
            id: evId,
            actor: actorName,
            target: targetName,
            action,
            damage: finalDmg,
            crit: isCrit,
            blocked,
            skillName,
            auraColor: actor.auraColor,
            label: `${skillName} (-${finalDmg} HP)${target.hp - finalDmg <= 0 ? ' · Bot reanimado' : ''}`,
          },
          log: [
            `${actorName} usó ${skillName} (-${finalDmg} HP).`,
            ...prev.log.slice(0, 7),
          ],
        };
      });
    },
    [currentUser.username, dailyTrainingBonus.active, dailyTrainingBonus.firstRoomDmgPct, dailyTrainingBonus.pvpRound1DefPct, practiceBotMode]
  );

  // Mount & dispose 3D arena per match when Choque Dimensional 3D is active
  useEffect(() => {
    const mountTarget = currentMatch;
    if (!isClash3DActive || !mountTarget || !clash3dMountRef.current) {
      if (clash3dCtrlRef.current) {
        clash3dCtrlRef.current.dispose();
        clash3dCtrlRef.current = null;
      }
      return;
    }

    let stage = 'dispose_previous';
    try {
      if (clash3dCtrlRef.current) {
        clash3dCtrlRef.current.dispose();
        clash3dCtrlRef.current = null;
      }
      const mountNode = clash3dMountRef.current;
      while (mountNode.firstChild) {
        mountNode.removeChild(mountNode.firstChild);
      }

      stage = 'build_payload';
      const initialPayload = buildClashSyncPayload(mountTarget);
      if (!initialPayload) {
        setClash3dError({
          stage,
          message: 'Faltan datos de los guerreros o del estado inicial del combate.',
        });
        return;
      }

      prevStageIdxRef.current = {
        me: initialPayload.me.stageIndex,
        rival: initialPayload.rival.stageIndex,
        matchId: mountTarget.id,
      };

      setClash3dError(null);
      setClash3dContextLost(false);
      stage = 'create_controller';
      const ctrl = new PvpClash3DController({
        mountEl: mountNode,
        arenaId: resolvedArenaId,
        initialState: initialPayload,
        cameraPreset,
        cameraSensitivity: hudPrefs.cameraSensitivity,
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
            if (!isPracticeMatch) {
              onSendRealtimeHazard?.(
                mountTarget.id,
                variant === 'critical' ? 'meteor_critical' : 'meteor_normal'
              );
            }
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
            eventKey: `pvp_pdodge_${mountTarget.id}_${Math.floor(now / 350)}`,
          });
          const meNow = mountTarget.players[currentUser.username];
          const meEnergyNow = resolvePvpEnergyProfile(
            meNow?.charId,
            meNow
              ? getCharacterPhaseMoveset(meNow.charId, meNow.level, meNow.stageName).energy
              : undefined
          );
          showImpactPopup(
            source === 'meteor'
              ? `⚡ ¡ESQUIVA JUSTA DE METEORITO! +${meEnergyNow.shortName} y Contraataque`
              : `⚡ ¡ESQUIVA PERFECTA! +${meEnergyNow.shortName} y Ventana de Contraataque`,
            'dodge'
          );
          if (now - lastPerfectKiPulseRef.current >= 300) {
            lastPerfectKiPulseRef.current = now;
            if (isPracticeMatch) {
              applyPracticeCombatAction(currentUser.username, 'charge_ki');
            } else {
              onSendRealtimeAction?.(mountTarget.id, 'charge_ki');
            }
          }
        },
        onVoidFall: () => {
          showImpactPopup('🕳️ ¡Caída al vacío!', 'void');
          if (isPracticeMatch) {
            resetPracticeMatchVitals();
          } else {
            onSendRealtimeHazard?.(mountTarget.id, 'void_fall');
          }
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
        onWebGlFallback: (reason) => {
          setWebglUnavailable(true);
          setClash3dError({
            stage: 'webgl_init',
            message: reason || 'Tu dispositivo o navegador no tiene un contexto WebGL disponible.',
          });
        },
        onContextLost: () => {
          setClash3dContextLost(true);
        },
        onContextRestored: () => {
          setClash3dContextLost(false);
          setClash3dError(null);
        },
        onRenderError: (renderStage, message) => {
          setClash3dError({ stage: renderStage, message });
        },
      });
      clash3dCtrlRef.current = ctrl;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : String(err || 'Error desconocido al inicializar la escena 3D.');
      setClash3dError({ stage, message });
      if (/webgl/i.test(message)) {
        setWebglUnavailable(true);
      }
    }

    return () => {
      if (clash3dCtrlRef.current) {
        clash3dCtrlRef.current.dispose();
        clash3dCtrlRef.current = null;
      }
    };
    // Mount once per match/mode/retry toggle; dynamic state updates flow through syncStateSnapshot & setArenaTheme
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMatchId, isClash3DActive, clash3dRetryNonce]);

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
    if (!ctrl || !isClash3DActive) return;
    ctrl.setCameraSensitivity(hudPrefs.cameraSensitivity);
  }, [hudPrefs.cameraSensitivity, isClash3DActive]);

  useEffect(() => {
    setVoiceEngineEnabled(!voicesMuted && soundEnabled);
  }, [voicesMuted, soundEnabled]);

  useEffect(() => {
    const ctrl = clash3dCtrlRef.current;
    if (!ctrl || !isClash3DActive) return;
    ctrl.setDebugVectors(showDebugVectors);
  }, [showDebugVectors, isClash3DActive]);

  useEffect(() => {
    const ctrl = clash3dCtrlRef.current;
    if (!ctrl || !currentMatch || !isClash3DActive) return;
    const nextState = buildClashSyncPayload(currentMatch);
    if (!nextState) return;
    ctrl.syncStateSnapshot(nextState);

    if (prevStageIdxRef.current.matchId === currentMatch.id) {
      if (nextState.me.stageIndex > prevStageIdxRef.current.me) {
        prevStageIdxRef.current.me = nextState.me.stageIndex;
        ctrl.triggerEvolution('me', nextState.me, nextState.me.auraColor);
        playTechniqueCombatSound({
          slot: 'charge',
          attacker: {
            charId: nextState.me.charId,
            stageName: nextState.me.stageName,
          },
          eventKey: `pvp_evo_me_${currentMatch.id}_${nextState.me.stageIndex}`,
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
            eventKey: `pvp_evo_voice_me_${currentMatch.id}_${nextState.me.stageIndex}`,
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
          eventKey: `pvp_evo_rival_${currentMatch.id}_${nextState.rival.stageIndex}`,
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

    const ev = currentMatch.lastEvent;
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
    currentMatch,
    buildClashSyncPayload,
    currentUser.username,
    isClash3DActive,
    nowMs,
    voicesMuted,
  ]);

  // Sync realtime mode flag with server when switching between Choque 3D & Clásico during an active match
  useEffect(() => {
    if (isPracticeMatch || !activeMatchId || activeMatchStatus !== 'active') return;
    onSendRealtimeMode?.(activeMatchId, isClash3DActive);
  }, [activeMatchId, activeMatchStatus, isClash3DActive, isPracticeMatch, onSendRealtimeMode]);

  // Subscribe to opponent 15Hz real-time movement poses without causing React re-renders
  useEffect(() => {
    if (!isClash3DActive || isPracticeMatch || !onSubscribeRivalPose) return;
    return onSubscribeRivalPose((pose) => {
      clash3dCtrlRef.current?.applyRivalPose(pose);
    });
  }, [isClash3DActive, isPracticeMatch, onSubscribeRivalPose]);

  // Offline Practice 3D Rival Bot AI (Calm vs Soft Sparring + clash resolution)
  useEffect(() => {
    if (!isPracticeMatch || !isClash3DActive || !practiceMatch || practiceMatch.status !== 'active') {
      return;
    }
    let stepTick = 0;
    const id = window.setInterval(() => {
      stepTick += 1;
      const ctrl = clash3dCtrlRef.current;
      if (ctrl) {
        const angle = stepTick * (practiceBotMode === 'calm' ? 0.28 : 0.52);
        const rx = Math.cos(angle) * (practiceBotMode === 'calm' ? 2.4 : 3.2);
        const rz = Math.sin(angle) * (practiceBotMode === 'calm' ? 2.4 : 3.0) - 0.8;
        ctrl.applyRivalPose({
          username: PRACTICE_RIVAL_NAME,
          x: rx,
          z: rz,
          yaw: Math.atan2(-rx, -rz),
          moving: true,
          dashing: practiceBotMode === 'sparring' && stepTick % 5 === 0,
          chargingKi: practiceBotMode === 'sparring' && stepTick % 4 === 1,
          ts: Date.now(),
        });
      }

      // Clash taps & timer resolution run in their own dedicated non-resetting effect below
      if (practiceMatch.clash) {
        return;
      }

      if (practiceBotMode === 'calm') {
        if (stepTick % 3 === 0) {
          setPracticeMatch((prev) => {
            if (!prev) return prev;
            const bot = prev.players[PRACTICE_RIVAL_NAME];
            if (!bot || bot.hp >= bot.maxHp) return prev;
            return {
              ...prev,
              players: {
                ...prev.players,
                [PRACTICE_RIVAL_NAME]: {
                  ...bot,
                  hp: Math.min(bot.maxHp, bot.hp + Math.round(bot.maxHp * 0.12)),
                  guarding: false,
                },
              },
            };
          });
        }
        return;
      }

      // Soft sparring cadence every ~2.2s
      if (stepTick % 3 === 0) {
        const bot = practiceMatch.players[PRACTICE_RIVAL_NAME];
        if (!bot) return;
        if (bot.aura >= 45 && stepTick % 6 === 0) {
          applyPracticeCombatAction(PRACTICE_RIVAL_NAME, 'special');
        } else if (stepTick % 9 === 0) {
          applyPracticeCombatAction(PRACTICE_RIVAL_NAME, 'guard');
        } else if (stepTick % 4 === 0) {
          applyPracticeCombatAction(PRACTICE_RIVAL_NAME, 'charge_ki');
        } else {
          applyPracticeCombatAction(PRACTICE_RIVAL_NAME, 'strike');
        }
      }
    }, 750);
    return () => window.clearInterval(id);
  }, [applyPracticeCombatAction, clashCountdown, currentUser.username, isClash3DActive, isPracticeMatch, practiceBotMode, practiceMatch]);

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
      if (!currentMatch || currentMatch.status !== 'active' || currentMatch.clash) return;
      const now = Date.now();
      if (now < clashCooldownUntilRef.current) return;
      // Ghost-tap prevention: reject spurious bounce within 95ms on the same control
      const lastTap = btnTapGuardRef.current[action] || 0;
      if (now - lastTap < 95) return;
      btnTapGuardRef.current[action] = now;

      const meFighter = currentMatch.players[currentUser.username];
      if (!meFighter) return;

      const meMoveset = getCharacterPhaseMoveset(meFighter.charId, meFighter.level, meFighter.stageName);

      if (action === 'dash') {
        if (now < rtCooldowns.dashUntil) return;
        if (soundEnabled) unlockPvpAudio();
        setRtCooldowns((prev) => ({ ...prev, dashUntil: now + 850 }));
        clash3dCtrlRef.current?.triggerLocalDash();
        speakTechniqueShout(currentUser.username, meFighter.charId, 'Dash', 'dash', Boolean(currentMatch.clash));
        if (isPracticeMatch) {
          applyPracticeCombatAction(currentUser.username, 'dash');
        } else if (onSendRealtimeAction) {
          onSendRealtimeAction(currentMatch.id, 'dash');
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
        speakTechniqueShout(
          currentUser.username,
          meFighter.charId,
          meMoveset.physical.name,
          'strike',
          Boolean(currentMatch.clash)
        );
        if (isPracticeMatch) {
          applyPracticeCombatAction(currentUser.username, 'strike');
        } else if (onSendRealtimeAction) {
          onSendRealtimeAction(currentMatch.id, 'strike');
        } else {
          onSendAction(currentMatch.id, 'strike');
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
        speakTechniqueShout(
          currentUser.username,
          meFighter.charId,
          meMoveset.special.name,
          'special',
          Boolean(currentMatch.clash)
        );
        if (isPracticeMatch) {
          applyPracticeCombatAction(currentUser.username, 'special');
        } else if (onSendRealtimeAction) {
          onSendRealtimeAction(currentMatch.id, 'special');
        } else {
          onSendAction(currentMatch.id, 'special');
        }
        return;
      }

      if (action === 'guard') {
        if (now < rtCooldowns.guardUntil) return;
        if (soundEnabled) unlockPvpAudio();
        setRtCooldowns((prev) => ({ ...prev, guardUntil: now + 1100 }));
        clash3dCtrlRef.current?.triggerLocalEsquiva();
        if (isPracticeMatch) {
          applyPracticeCombatAction(currentUser.username, 'guard');
        } else if (onSendRealtimeAction) {
          onSendRealtimeAction(currentMatch.id, 'guard');
        } else {
          onSendAction(currentMatch.id, 'guard');
        }
        return;
      }

      if (action === 'ultimate') {
        if (meFighter.aura < 100) return;
        if (soundEnabled) unlockPvpAudio();
        speakTechniqueShout(
          currentUser.username,
          meFighter.charId,
          meMoveset.ultimate.name,
          'ultimate',
          Boolean(currentMatch.clash)
        );
        if (isPracticeMatch) {
          applyPracticeCombatAction(currentUser.username, 'ultimate');
        } else if (onSendRealtimeAction) {
          onSendRealtimeAction(currentMatch.id, 'ultimate');
        } else {
          onSendAction(currentMatch.id, 'ultimate');
        }
      }
    },
    [
      applyPracticeCombatAction,
      currentMatch,
      currentUser.username,
      isPracticeMatch,
      onSendAction,
      onSendRealtimeAction,
      rtCooldowns,
      soundEnabled,
    ]
  );

  const handleTriggerPvpAwakening = useCallback(() => {
    if (!currentMatch || currentMatch.status !== 'active' || currentMatch.clash) return;
    const meFighter = currentMatch.players[currentUser.username];
    if (!meFighter) return;
    const hpPct = Math.round((meFighter.hp / Math.max(1, meFighter.maxHp)) * 100);
    const now = Date.now();
    if (now < myAwakeningUntilMs || myAwakeningUsedMatchId === currentMatch.id) return;
    if (meFighter.aura < 75 && hpPct > 42) return;
    if (soundEnabled) unlockPvpAudio();
    setMyAwakeningUntilMs(now + 7500);
    setMyAwakeningUsedMatchId(currentMatch.id);
    showImpactPopup(
      isPracticeMatch ? '🔥 ¡DESPERTAR (+18% Daño)!' : '🔥 ¡MODO DESPERTAR!',
      'critical'
    );
    playTechniqueCombatSound({
      slot: 'ultimate',
      attacker: {
        charId: meFighter.charId,
        stageName: meFighter.stageName,
        level: meFighter.level,
      },
    });
    if (isPracticeMatch) {
      setPracticeMatch((prev) =>
        prev
          ? {
              ...prev,
              log: [`🔥 ${currentUser.username} activa Modo Despertar (+18% daño 7.5s).`, ...prev.log.slice(0, 6)],
            }
          : prev
      );
    }
  }, [
    currentMatch,
    currentUser.username,
    isPracticeMatch,
    myAwakeningUntilMs,
    myAwakeningUsedMatchId,
    showImpactPopup,
    soundEnabled,
  ]);

  const stopChargingKi = useCallback(() => {
    kiChargePointerIdRef.current = null;
    if (!isChargingKiRef.current) return;
    isChargingKiRef.current = false;
    setIsChargingKi(false);
    clash3dCtrlRef.current?.setLocalChargingKi(false);
  }, []);

  const startChargingKi = useCallback(() => {
    if (!currentMatch || currentMatch.status !== 'active' || currentMatch.clash) return;
    const meFighter = currentMatch.players[currentUser.username];
    if (!meFighter || meFighter.hp <= 0) return;
    if (soundEnabled) unlockPvpAudio();
    if (!isChargingKiRef.current) {
      isChargingKiRef.current = true;
      setIsChargingKi(true);
      clash3dCtrlRef.current?.setLocalChargingKi(true);
      playTechniqueCombatSound({
        slot: 'charge',
        attacker: {
          charId: meFighter.charId,
          stageName: meFighter.stageName,
          level: meFighter.level,
        },
      });
    }
    if (meFighter.aura >= 100) return;
    if (isPracticeMatch) {
      applyPracticeCombatAction(currentUser.username, 'charge_ki');
    } else {
      onSendRealtimeAction?.(currentMatch.id, 'charge_ki');
    }
  }, [applyPracticeCombatAction, currentMatch, currentUser.username, isPracticeMatch, onSendRealtimeAction, soundEnabled]);

  // Guaranteed cleanup of sustained Ki hold on tab blur/hidden, view switch or window pointer release
  useEffect(() => {
    const onAbortHold = () => stopChargingKi();
    const onVisibility = () => {
      if (document.hidden) stopChargingKi();
    };
    const onWinPointerEnd = (ev: PointerEvent) => {
      if (kiChargePointerIdRef.current !== null && ev.pointerId === kiChargePointerIdRef.current) {
        stopChargingKi();
      }
    };
    window.addEventListener('blur', onAbortHold);
    window.addEventListener('pointerup', onWinPointerEnd);
    window.addEventListener('pointercancel', onWinPointerEnd);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', onAbortHold);
      window.removeEventListener('pointerup', onWinPointerEnd);
      window.removeEventListener('pointercancel', onWinPointerEnd);
      document.removeEventListener('visibilitychange', onVisibility);
      if (kiFullFlashTimerRef.current) {
        window.clearTimeout(kiFullFlashTimerRef.current);
        kiFullFlashTimerRef.current = null;
      }
      stopChargingKi();
    };
  }, [stopChargingKi]);

  // Keep refs fresh so continuous Ki hold rAF loop never resets on aura state updates
  kiLoopMatchRef.current = currentMatch;
  kiLoopPracticeFnRef.current = applyPracticeCombatAction;
  kiLoopSendFnRef.current = onSendRealtimeAction || null;
  kiLoopSoundRef.current = soundEnabled;

  // Continuous deltaTime-driven Ki Charging loop while holding CARGAR KI
  useEffect(() => {
    if (!isChargingKi || !isClash3DActive) {
      if (isChargingKi) stopChargingKi();
      return;
    }
    const initMatch = kiLoopMatchRef.current;
    if (!initMatch || initMatch.status !== 'active' || initMatch.clash) {
      stopChargingKi();
      return;
    }
    const initMe = initMatch.players[currentUser.username];
    if (!initMe || initMe.hp <= 0) {
      stopChargingKi();
      return;
    }
    if (initMe.aura >= 100) {
      setKiFullFlash(true);
      if (kiFullFlashTimerRef.current) window.clearTimeout(kiFullFlashTimerRef.current);
      kiFullFlashTimerRef.current = window.setTimeout(() => setKiFullFlash(false), 620);
      stopChargingKi();
      return;
    }
    let rafId = 0;
    let lastTs = performance.now();
    let accumMs = 0;
    const stepCharge = (ts: number) => {
      if (!isChargingKiRef.current) return;
      const m = kiLoopMatchRef.current;
      const meF = m?.players[currentUser.username];
      if (!m || m.status !== 'active' || m.clash || !meF || meF.hp <= 0) {
        stopChargingKi();
        return;
      }
      if (meF.aura >= 100) {
        playKiFullTick();
        setKiFullFlash(true);
        if (kiFullFlashTimerRef.current) window.clearTimeout(kiFullFlashTimerRef.current);
        kiFullFlashTimerRef.current = window.setTimeout(() => setKiFullFlash(false), 620);
        stopChargingKi();
        return;
      }
      const dtMs = Math.min(80, Math.max(0, ts - lastTs));
      lastTs = ts;
      accumMs += dtMs;
      // Smooth continuous deltaTime accumulation (~24/s in Practice -> 0 to 100% in ~4.1s; safe cadence in realtime PvP)
      const stepIntervalMs = isPracticeMatch ? 42 : 200;
      if (accumMs >= stepIntervalMs) {
        accumMs %= stepIntervalMs;
        if (isPracticeMatch) {
          kiLoopPracticeFnRef.current?.(currentUser.username, 'charge_ki');
        } else {
          kiLoopSendFnRef.current?.(m.id, 'charge_ki');
        }
        if (kiLoopSoundRef.current && (!isPracticeMatch || meF.aura % 6 === 0)) {
          playTechniqueCombatSound({
            slot: 'charge',
            attacker: {
              charId: meF.charId,
              stageName: meF.stageName,
              level: meF.level,
            },
          });
        }
      }
      rafId = window.requestAnimationFrame(stepCharge);
    };
    rafId = window.requestAnimationFrame(stepCharge);
    return () => window.cancelAnimationFrame(rafId);
  }, [isChargingKi, isClash3DActive, currentUser.username, isPracticeMatch, stopChargingKi]);

  // Throttled 13Hz local 3D pose emitter over /ws/pvp
  useEffect(() => {
    if (isPracticeMatch || !isClash3DActive || !currentMatch || currentMatch.status !== 'active' || !onSendRealtimePose) {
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
      onSendRealtimePose(currentMatch.id, pose);
    }, 75);
    return () => window.clearInterval(id);
  }, [currentMatch, isClash3DActive, isPracticeMatch, onSendRealtimePose]);

  // Clash lifecycle safety: clean joystick & charge on clash start, ghost-tap cooldown on clash end, anti-stall sync
  const hasActiveClash = Boolean(currentMatch?.clash);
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

  // Dedicated non-resetting 100ms Practice Clash resolver (prevents getting stuck at 0.0s while tapping)
  useEffect(() => {
    if (!isPracticeMatch || !isClash3DActive || !hasActiveClash) return;
    let botTapAccumMs = 0;
    const id = window.setInterval(() => {
      const snap = practiceClashStateRef.current;
      if (!snap || snap.status !== 'active' || !snap.clash) return;
      const clash = snap.clash;
      const now = Date.now();
      const myTaps = clash.taps[currentUser.username] || 0;
      const botTaps = clash.taps[PRACTICE_RIVAL_NAME] || 0;
      const tapDiff = Math.abs(myTaps - botTaps);
      const countdownDone = clashCountdownValueRef.current === null;
      const timeExpired = now >= clash.endsAt;
      const decisiveLead = countdownDone && tapDiff >= 9 && now >= clash.endsAt - 3100;

      if (timeExpired || decisiveLead) {
        if (clashResolvingRef.current === clash.endsAt) return;
        clashResolvingRef.current = clash.endsAt;
        const winner = myTaps >= botTaps ? currentUser.username : PRACTICE_RIVAL_NAME;
        const loser = winner === currentUser.username ? PRACTICE_RIVAL_NAME : currentUser.username;
        const dmg = decisiveLead ? 95 : 68;
        setPracticeMatch((prev) => {
          if (!prev || !prev.clash) return prev;
          const loserFighter = prev.players[loser];
          const nextHp = Math.max(0, (loserFighter?.hp || 200) - dmg);
          const isKo = nextHp <= 0;
          return {
            ...prev,
            status: isKo ? 'finished' : 'active',
            winner: isKo ? winner : prev.winner,
            clash: null,
            players: {
              ...prev.players,
              [loser]: loserFighter ? { ...loserFighter, hp: nextHp } : loserFighter,
            },
            lastEvent: {
              id: `pr_clashwin_${Date.now()}`,
              actor: winner,
              target: loser,
              action: 'clash_win',
              damage: dmg,
              crit: true,
              skillName: clash.initiatorSkill,
              label: isKo
                ? `💥 ¡KO EN CHOQUE! ${winner} remató a ${loser}`
                : decisiveLead
                ? `⚡ ¡Remate decisivo de ${winner}! (-${dmg} HP)`
                : `⚡ ${winner} ganó el choque (-${dmg} HP)`,
            },
          };
        });
        return;
      }

      if (practiceBotMode === 'sparring' && countdownDone) {
        botTapAccumMs += 100;
        if (botTapAccumMs >= 620) {
          botTapAccumMs = 0;
          setPracticeMatch((prev) => {
            if (!prev || !prev.clash || Date.now() >= prev.clash.endsAt) return prev;
            return {
              ...prev,
              clash: {
                ...prev.clash,
                taps: {
                  ...prev.clash.taps,
                  [PRACTICE_RIVAL_NAME]: (prev.clash.taps[PRACTICE_RIVAL_NAME] || 0) + 1,
                },
              },
            };
          });
        }
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [currentUser.username, hasActiveClash, isClash3DActive, isPracticeMatch, practiceBotMode]);

  useEffect(() => {
    if (
      isPracticeMatch ||
      !isClash3DActive ||
      !currentMatch ||
      currentMatch.status !== 'active' ||
      !currentMatch.clash ||
      !onSendClashSync
    ) {
      return;
    }
    if (nowMs > currentMatch.clash.endsAt + 320) {
      const now = Date.now();
      if (now - lastClashSyncSentRef.current > 420) {
        lastClashSyncSentRef.current = now;
        onSendClashSync(currentMatch.id);
      }
    }
  }, [currentMatch, isClash3DActive, isPracticeMatch, nowMs, onSendClashSync]);

  // Clean up joystick & Ki charging cleanly on window blur / tab switch / pointer release
  useEffect(() => {
    if (!isClash3DActive || !currentMatch || currentMatch.status !== 'active') {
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
    currentMatch,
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

  if (currentMatch) {
    const me = currentMatch.players[currentUser.username];
    const rivalName =
      currentMatch.playerOrder.find((n) => n !== currentUser.username) ||
      currentMatch.playerOrder[1];
    const rival = currentMatch.players[rivalName];

    const myPct = me ? Math.max(0, Math.round((me.hp / me.maxHp) * 100)) : 0;
    const rivalPct = rival
      ? Math.max(0, Math.round((rival.hp / rival.maxHp) * 100))
      : 0;
    const isMyTurn =
      currentMatch.status === 'active' &&
      !currentMatch.clash &&
      currentMatch.turn === currentUser.username;

    const rivalStatus = currentMatch.playerStatus?.[rivalName];
    const rivalOnlineInPresence = onlineUsers.some((u) => u.username === rivalName);
    const rivalConnected = isPracticeMatch
      ? true
      : rivalStatus !== undefined
      ? rivalStatus.connected
      : rivalOnlineInPresence;
    const rivalGraceSec =
      !rivalConnected && rivalStatus?.reconnectingUntil
        ? Math.max(0, Math.ceil((rivalStatus.reconnectingUntil - nowMs) / 1000))
        : null;

    const turnDurationMs = currentMatch.turnDurationMs || 22000;
    const turnMsLeft = currentMatch.turnEndsAt
      ? Math.max(0, currentMatch.turnEndsAt - nowMs)
      : turnDurationMs;
    const turnSecLeft = Math.ceil(turnMsLeft / 1000);
    const turnPct = Math.max(
      0,
      Math.min(100, Math.round((turnMsLeft / turnDurationMs) * 100))
    );

    const clashSecondsLeft = currentMatch.clash
      ? Math.max(0, currentMatch.clash.endsAt - nowMs)
      : 0;
    const myTaps = currentMatch.clash?.taps[currentUser.username] || 0;
    const rivalTaps = currentMatch.clash?.taps[rivalName] || 0;
    const totalTaps = Math.max(1, myTaps + rivalTaps);
    const clashBalancePct = Math.round((myTaps / totalTaps) * 100);

    const iWon = currentMatch.winner === currentUser.username;
    const lastEv = currentMatch.lastEvent;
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
    const myPvpEnergy = resolvePvpEnergyProfile(me?.charId, myEnergy);
    const rivalMoveset = rival
      ? getCharacterPhaseMoveset(rival.charId, rival.level, rival.stageName)
      : lobbyMoveset;
    const rivalEnergy = rivalMoveset.energy;
    const rivalPvpEnergy = resolvePvpEnergyProfile(rival?.charId, rivalEnergy);
    const clashInitiator = currentMatch.clash
      ? currentMatch.players[currentMatch.clash.initiator]
      : null;
    const clashEnergy = clashInitiator
      ? getCharacterPhaseMoveset(
          clashInitiator.charId,
          clashInitiator.level,
          clashInitiator.stageName
        ).energy
      : myEnergy;
    const myTotalDamage = currentMatch.damageDealt?.[currentUser.username] ?? 0;
    const rivalTotalDamage = currentMatch.damageDealt?.[rivalName] ?? 0;
    const isPublicMatch = currentMatch.matchKind === 'public_random';
    const myXpEarned =
      currentMatch.xpRewards?.[currentUser.username] ?? 0;
    const myCoinsEarned =
      currentMatch.coinRewards?.[currentUser.username] ?? 0;
    const myRewardNotice =
      currentMatch.xpCapNotices?.[currentUser.username] || null;
    const winnerPlayer = currentMatch.winner
      ? currentMatch.players[currentMatch.winner]
      : null;
    const winnerFinisher = winnerPlayer?.cosmetics?.pvpFinisher;

    const rematchList = currentMatch.rematchRequestedBy || [];
    const iRequestedRematch = rematchList.includes(currentUser.username);
    const rivalRequestedRematch = rematchList.includes(rivalName);

    const meBattleStage = me
      ? resolveFighterBattleStage(
          me,
          currentMatch.round,
          Boolean(ultTriggeredBy[me.username])
        )
      : null;
    const rivalBattleStage = rival
      ? resolveFighterBattleStage(
          rival,
          currentMatch.round,
          Boolean(ultTriggeredBy[rival.username])
        )
      : null;
    const rivalBaseStage = rival ? getCharacterStage(rival.charId, rival.level) : null;
    const rivalEvolved = Boolean(
      rivalBattleStage && rivalBaseStage && rivalBattleStage.stageIndex > rivalBaseStage.stageIndex
    );
    const rivalDashOnCd = nowMs < rivalDashCdUntilRef.current;
    const activeArenaMeta = PVP_ARENA_THEMES[resolvedArenaId];
    const canOperateControls = connected || isPracticeMatch;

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
      const rawNx = dist > 2 ? (Math.cos(angle) * clampedDist) / maxR : 0;
      const rawNy = dist > 2 ? (Math.sin(angle) * clampedDist) / maxR : 0;
      const s = hudPrefs.joystickSensitivity;
      const sx = rawNx * s;
      const sy = rawNy * s;
      const sMag = Math.hypot(sx, sy);
      joyVecRef.current =
        sMag > 1 ? { x: sx / sMag, y: sy / sMag } : { x: sx, y: sy };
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
      const resourceLeftMs = Math.max(0, (rtCooldowns.resourceUntil || 0) - nowMs);
      const triggerAltResourceBurst = () => {
        if (!canOperateControls || Boolean(currentMatch.clash) || resourceLeftMs > 0) return;
        const now = Date.now();
        const cd = Math.max(1000, myPvpEnergy.cooldownMs || 1600);
        setRtCooldowns((prev) => ({ ...prev, resourceUntil: now + cd }));
        if (soundEnabled) unlockPvpAudio();
        playTechniqueCombatSound({
          slot: 'charge',
          attacker: { charId: me.charId, stageName: me.stageName, level: me.level },
        });
        clash3dCtrlRef.current?.triggerResourceBurst(
          'me',
          myPvpEnergy.color,
          myPvpEnergy.secondaryColor,
          myPvpEnergy.particleStyle
        );
        pushFloatingCombatLabel(
          myPvpEnergy.mechanic === 'weapon_reload'
            ? `¡${myPvpEnergy.shortName.toUpperCase()} LISTA!`
            : `¡${myPvpEnergy.name.toUpperCase()} +${myPvpEnergy.burstGain}%!`,
          myPvpEnergy.color,
          'me'
        );
        if (isPracticeMatch) {
          setPracticeMatch((prev) => {
            if (!prev || prev.status !== 'active') return prev;
            const actor = prev.players[currentUser.username];
            if (!actor) return prev;
            const nextAura = Math.min(100, actor.aura + myPvpEnergy.burstGain);
            return {
              ...prev,
              players: {
                ...prev.players,
                [currentUser.username]: { ...actor, aura: nextAura, guarding: false },
              },
              lastEvent: {
                id: `pr_res_${Date.now()}`,
                actor: currentUser.username,
                target: currentUser.username,
                action: 'charge_ki',
                auraGain: nextAura - actor.aura,
                auraColor: myPvpEnergy.color,
                label: `${myPvpEnergy.chargingLabel} (+${nextAura - actor.aura}%)`,
              },
            };
          });
        } else {
          // Safe pulse reusing existing /ws/pvp charge_ki action without modifying WebSocket contract
          onSendRealtimeAction?.(currentMatch.id, 'charge_ki');
          window.setTimeout(() => {
            onSendRealtimeAction?.(currentMatch.id, 'charge_ki');
          }, 140);
        }
      };
      const pvpAwakeningActive = nowMs < myAwakeningUntilMs;
      const pvpAwakeningLeftSec = Math.max(0, ((myAwakeningUntilMs - nowMs) / 1000)).toFixed(1);
      const pvpAwakeningReady =
        !pvpAwakeningActive &&
        myAwakeningUsedMatchId !== currentMatch.id &&
        (me.aura >= 75 || myPct <= 42);
      const myClashSkill = currentMatch.clash
        ? currentMatch.clash.initiator === currentUser.username
          ? currentMatch.clash.initiatorSkill || myMoveset.ultimate.name
          : currentMatch.clash.defenderSkill || myMoveset.ultimate.name
        : myMoveset.ultimate.name;
      const rivalClashSkill = currentMatch.clash
        ? currentMatch.clash.initiator === rivalName
          ? currentMatch.clash.initiatorSkill || rivalMoveset.ultimate.name
          : currentMatch.clash.defenderSkill || rivalMoveset.ultimate.name
        : rivalMoveset.ultimate.name;

      const arenaOverlay = (
        <Pvp3DErrorBoundary
          stage="Arena Choque Dimensional 3D"
          onRetry={retryClash3DMount}
          onExit={exit3DToLobby}
        >
        <div
          data-pvp3d-arena="true"
          style={{
            position: 'fixed',
            inset: 0,
            width: '100vw',
            height: '100dvh',
            minHeight: '100vh',
            zIndex: 60,
          }}
          className="fixed inset-0 bg-[#04060B] text-[#F8FAFC] flex flex-col overflow-hidden select-none"
        >
          {/* Full-Area Edge-to-Edge 3D Arena Stage (always visible & unoccluded after screen rotation) */}
          <div
            ref={clash3dMountRef}
            data-pvp3d-mount="true"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              opacity: 1,
              display: 'block',
              visibility: 'visible',
            }}
            className="pointer-events-none absolute inset-0 z-0 w-full h-full bg-[#04060B]"
          />

          {/* Free-canvas background touch drag layer for smooth damped camera orbit (anti-ghost tap isolated) */}
          {currentMatch.status === 'active' && !currentMatch.clash && (
            <div
              aria-hidden="true"
              onPointerDown={(e) => {
                camDragRef.current = {
                  pointerId: e.pointerId,
                  lastX: e.clientX,
                  lastY: e.clientY,
                };
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // unsupported
                }
              }}
              onPointerMove={(e) => {
                const drag = camDragRef.current;
                if (!drag || drag.pointerId !== e.pointerId) return;
                const dx = e.clientX - drag.lastX;
                const dy = e.clientY - drag.lastY;
                drag.lastX = e.clientX;
                drag.lastY = e.clientY;
                clash3dCtrlRef.current?.applyTouchCameraDrag(dx, dy);
              }}
              onPointerUp={(e) => {
                if (camDragRef.current?.pointerId === e.pointerId) {
                  camDragRef.current = null;
                }
              }}
              onPointerCancel={(e) => {
                if (camDragRef.current?.pointerId === e.pointerId) {
                  camDragRef.current = null;
                }
              }}
              onLostPointerCapture={() => {
                camDragRef.current = null;
              }}
              style={{ touchAction: 'none' }}
              className="absolute inset-0 z-[10] pointer-events-auto"
            />
          )}

          {(clash3dError || clash3dContextLost) && (
            <div
              role="alert"
              onPointerDown={(e) => e.stopPropagation()}
              className="fixed inset-0 z-[80] bg-[#04060B]/92 flex items-center justify-center p-4"
            >
              <div className="w-full max-w-md rounded-2xl border border-[#E62129]/65 bg-[#0A0D14] p-5 shadow-[0_24px_64px_rgba(0,0,0,0.85)] space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#E62129]/20 border border-[#E62129]/55 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5 text-[#FF4D54]" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-black text-white">
                      {clash3dContextLost && !clash3dError
                        ? 'Contexto WebGL perdido temporalmente'
                        : 'Error al renderizar la arena 3D'}
                    </h2>
                    <p className="text-xs text-[#94A3B8] mt-0.5 break-words">
                      Etapa:{' '}
                      <strong className="text-[#FDE68A]">
                        {clash3dError?.stage || 'webgl_context_lost'}
                      </strong>
                    </p>
                  </div>
                </div>
                <div className="rounded-xl bg-[#05070C] border border-[#1E2534] p-3 text-xs font-mono text-rose-200 break-words">
                  {clash3dError?.message ||
                    'El navegador liberó el contexto gráfico WebGL. Puedes reintentar la carga o volver al lobby PvP.'}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={retryClash3DMount}
                    className="af-crimson-btn flex-1 min-h-[44px] px-4 rounded-xl text-xs font-black text-white inline-flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reintentar</span>
                  </button>
                  <button
                    type="button"
                    onClick={exit3DToLobby}
                    className="af-energy-btn flex-1 min-h-[44px] px-4 rounded-xl text-xs font-black text-slate-200 inline-flex items-center justify-center gap-1.5"
                  >
                    <span>Volver a PvP</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Single Ultra-Compact Translucent Top HUD Strip (HP/KI + Timer + single collapsible Menú) */}
          <header
            onPointerDown={(e) => e.stopPropagation()}
            className={`relative z-30 pt-[max(4px,env(safe-area-inset-top))] pb-1 pl-[max(8px,env(safe-area-inset-left))] pr-[max(8px,env(safe-area-inset-right))] sm:px-3 sm:py-1.5 bg-[#06080E]/86 border-b border-[#E62129]/40 transition-opacity duration-200 ${
              isChargingKi || joyFloatingPos.active ? 'opacity-65' : 'opacity-100'
            }`}
          >
            <div className="max-w-6xl mx-auto flex flex-col gap-1">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-2.5">
                {/* Player Compact HP/KI */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <CharacterAvatar
                    charId={me.charId}
                    stageName={meBattleStage?.stageName || me.stageName}
                    level={me.level}
                    frameId={currentUser.equippedCosmetics?.frameId}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[11px] font-black leading-none">
                      <span className="text-[#FACC15] truncate">{me.username}</span>
                      <span className="text-[#F8FAFC] tabular-nums shrink-0">{me.hp}</span>
                    </div>
                    <div className="h-1.5 sm:h-2 rounded-full bg-[#030407] border border-[#3B1D14] overflow-hidden mt-0.5">
                      <div
                        className="h-full transition-all duration-150"
                        style={{
                          width: `${myPct}%`,
                          background: 'linear-gradient(90deg, #DC2626 0%, #F97316 100%)',
                        }}
                      />
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <div
                        className="h-1 flex-1 rounded-full bg-[#030407] overflow-hidden border"
                        style={{ borderColor: `${myPvpEnergy.color}55` }}
                      >
                        <div
                          className="h-full transition-all duration-150"
                          style={{
                            width: `${me.aura}%`,
                            background: `linear-gradient(90deg, ${myPvpEnergy.gradientFrom}, ${myPvpEnergy.gradientTo})`,
                          }}
                        />
                      </div>
                      <span
                        className="text-[8.5px] font-black tabular-nums leading-none shrink-0"
                        style={{ color: myPvpEnergy.color }}
                      >
                        {me.aura}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tiny Center Match Timer */}
                <div className="flex flex-col items-center justify-center px-1.5 py-0.5 rounded-lg bg-[#05070C]/90 border border-[#2A1C21] shrink-0">
                  <span className="text-[10.5px] sm:text-xs font-black text-[#F8FAFC] tabular-nums leading-none">
                    {hudTelemetry
                      ? `${String(Math.floor(hudTelemetry.elapsedSec / 60)).padStart(2, '0')}:${String(
                          hudTelemetry.elapsedSec % 60
                        ).padStart(2, '0')}`
                      : '00:00'}
                  </span>
                  <span
                    className={`text-[7.5px] font-black uppercase leading-none mt-0.5 ${
                      hudTelemetry?.standingOnCrackingTile
                        ? 'text-[#FEF08A]'
                        : hudTelemetry?.floorPhase === 'breaking'
                        ? 'text-[#FCA5A5]'
                        : 'text-[#7DD3FC]'
                    }`}
                  >
                    {isPracticeMatch ? 'Práctica' : '3D'}
                  </span>
                </div>

                {/* Rival Compact HP/KI + Single Collapsible Menú Button */}
                <div className="flex items-center gap-1.5 min-w-0 justify-end">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[11px] font-black leading-none">
                      <span className="text-[#FCA5A5] tabular-nums shrink-0">{rival.hp}</span>
                      <span className="text-[#F1F5F9] truncate">{rival.username}</span>
                    </div>
                    <div className="h-1.5 sm:h-2 rounded-full bg-[#030407] border border-[#26161B] overflow-hidden mt-0.5">
                      <div
                        className="h-full bg-gradient-to-r from-[#E62129] to-[#F97316] transition-all duration-150 ml-auto"
                        style={{ width: `${rivalPct}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span
                        className="text-[8.5px] font-black tabular-nums leading-none shrink-0"
                        style={{ color: rivalPvpEnergy.color }}
                      >
                        {rival.aura}%
                      </span>
                      <div className="h-1 flex-1 rounded-full bg-[#030407] overflow-hidden">
                        <div
                          className="h-full transition-all duration-150 ml-auto"
                          style={{
                            width: `${rival.aura}%`,
                            background: `linear-gradient(90deg, ${rivalPvpEnergy.gradientFrom}, ${rivalPvpEnergy.gradientTo})`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  <CharacterAvatar
                    charId={rival.charId}
                    stageName={rivalBattleStage?.stageName || rival.stageName}
                    level={rival.level}
                    size="sm"
                  />
                  <button
                    type="button"
                    onClick={() => setArenaMenuOpen((v) => !v)}
                    aria-label="Abrir menú de arena 3D"
                    className={`shrink-0 px-2 py-1 rounded-lg border text-[10px] font-black whitespace-nowrap ${
                      arenaMenuOpen
                        ? 'bg-[#E62129] border-[#FF4D54] text-white'
                        : 'bg-[#120C10]/95 border-[#E62129]/45 text-[#FACC15]'
                    }`}
                  >
                    ☰ Menú
                  </button>
                </div>
              </div>

              {/* Collapsible Menú Popover (Arena Amplia, Rotura en Xs, Práctica, Reset, Ajustes, Audio, Salir) */}
              {arenaMenuOpen && (
                <div className="rounded-xl bg-[#070A12]/96 border border-[#E62129]/45 p-2 flex flex-col gap-2 shadow-xl">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 border-b border-[#1D1519] text-[10px] font-black">
                    <div className="flex flex-wrap items-center gap-1.5 text-[#CBD5E1]">
                      <span>
                        {activeArenaMeta.icon} {activeArenaMeta.shortName}
                      </span>
                      <span className="text-[#52525B]">·</span>
                      <span className="tabular-nums text-[#FDE68A]">
                        {hudTelemetry
                          ? hudTelemetry.standingOnCrackingTile
                            ? '⚠️ Grieta bajo tus pies'
                            : hudTelemetry.floorPhase === 'breaking'
                            ? `💥 ${hudTelemetry.openHolesCount} huecos`
                            : `Rotura en ${hudTelemetry.secondsToFloorBreak}s`
                          : 'Arena lista'}
                      </span>
                      <span className="text-[#52525B]">·</span>
                      <span className={rivalConnected ? 'text-[#4ADE80]' : 'text-[#FACC15]'}>
                        {rivalConnected ? 'Conectado' : 'Reconectando...'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={toggleSound}
                        aria-label="Audio"
                        className="px-2 py-0.5 rounded-md bg-[#101218] border border-[#2A1C21] text-[#FCA5A5]"
                      >
                        {soundEnabled ? '🔊 SFX On' : '🔇 SFX Off'}
                      </button>
                      {isPracticeMatch ? (
                        <button
                          type="button"
                          onClick={() => {
                            stopChargingKi();
                            cleanupTransientClashState();
                            setPracticeMatch(null);
                            setArenaMenuOpen(false);
                          }}
                          className="px-2 py-0.5 rounded-md bg-[#2A0A0E] border border-[#E62129]/70 text-[#FCA5A5]"
                        >
                          Salir
                        </button>
                      ) : currentMatch.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => {
                            stopChargingKi();
                            cleanupTransientClashState();
                            onForfeitMatch(currentMatch.id);
                            setArenaMenuOpen(false);
                          }}
                          className="px-2 py-0.5 rounded-md bg-[#2A0A0E] border border-[#E62129]/70 text-[#FCA5A5]"
                        >
                          Salir
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            stopChargingKi();
                            cleanupTransientClashState();
                            onClearMatch();
                            setArenaMenuOpen(false);
                          }}
                          className="px-2 py-0.5 rounded-md bg-[#E62129] text-white"
                        >
                          Lobby
                        </button>
                      )}
                    </div>
                  </div>
                  {isPracticeMatch && (
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 border-b border-[#1D1519] text-[10px] font-black">
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={resetPracticeMatchVitals}
                          className="rounded-md border border-[#22C55E]/55 bg-[#0A1B12] px-2 py-1 text-[#86EFAC]"
                        >
                          🔄 Reiniciar HP/Ki
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPracticeBotMode((m) => (m === 'calm' ? 'sparring' : 'calm'))
                          }
                          className="rounded-md border border-[#FACC15]/55 bg-[#1F1706] px-2 py-1 text-[#FDE047]"
                        >
                          🤖 Bot: {practiceBotMode === 'calm' ? 'Calmado' : 'IA Suave'}
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        <select
                          aria-label="Guerrero jugador práctica"
                          value={practicePlayerCharId}
                          onChange={(e) => startPracticeMatch(e.target.value, practiceRivalCharId)}
                          className="rounded-md bg-[#0A0E17] border border-[#273244] px-1.5 py-1 text-[10px] text-[#F1F5F9]"
                        >
                          {CHARACTERS.map((c) => (
                            <option key={c.id} value={c.id}>
                              Tú: {c.name}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Guerrero rival práctica"
                          value={practiceRivalCharId}
                          onChange={(e) => startPracticeMatch(practicePlayerCharId, e.target.value)}
                          className="rounded-md bg-[#0A0E17] border border-[#273244] px-1.5 py-1 text-[10px] text-[#FCA5A5]"
                        >
                          {CHARACTERS.map((c) => (
                            <option key={c.id} value={c.id}>
                              Bot: {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        changeArenaPref('auto');
                        setArenaMenuOpen(false);
                      }}
                      className={`px-2 py-1 rounded text-[10px] font-black border ${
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
                        className={`px-2 py-1 rounded text-[10px] font-black border ${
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
                      className={`px-2 py-1 rounded text-[10px] font-black border ${
                        highPerf3D
                          ? 'bg-[#251A06] border-[#FACC15]/60 text-[#FDE047]'
                          : 'bg-[#11131B] border-[#27272A] text-[#D4D4D8]'
                      }`}
                    >
                      ⚡ {highPerf3D ? 'Alto rend.: ON' : 'Alto rend.: OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={toggleCameraPreset}
                      className="px-2 py-1 rounded text-[10px] font-black border bg-[#0E1726] border-[#38BDF8]/55 text-[#7DD3FC]"
                    >
                      📷 {PVP_CAMERA_PRESETS[cameraPreset].shortName}
                    </button>
                    <button
                      type="button"
                      onClick={toggleVoicesMuted}
                      className={`px-2 py-1 rounded text-[10px] font-black border ${
                        voicesMuted
                          ? 'bg-[#11131B] border-[#27272A] text-[#94A3B8]'
                          : 'bg-[#251A06] border-[#FACC15]/60 text-[#FDE047]'
                      }`}
                    >
                      {voicesMuted ? '🎙️ Voces Off' : '🎙️ Voces On'}
                    </button>
                    {!isPracticeMatch && (
                      <button
                        type="button"
                        onClick={() => {
                          changePvpMode('spirits');
                          setArenaMenuOpen(false);
                        }}
                        className="px-2 py-1 rounded text-[10px] font-black border bg-[#121216] border-[#3F3F46] text-[#E4E4E7]"
                      >
                        🃏 Clásico
                      </button>
                    )}
                    {isPracticeMatch && (
                      <button
                        type="button"
                        onClick={() => {
                          handleInstantRematch('same');
                          setArenaMenuOpen(false);
                        }}
                        className="px-2 py-1 rounded text-[10px] font-black border bg-[#0B2234] border-[#38BDF8]/65 text-[#7DD3FC]"
                      >
                        ↻ Revancha
                      </button>
                    )}
                    {isPracticeMatch && (
                      <button
                        type="button"
                        onClick={() => setShowDebugVectors((v) => !v)}
                        className={`px-2 py-1 rounded text-[10px] font-black border ${
                          showDebugVectors
                            ? 'bg-[#082F49] border-[#38BDF8]/80 text-[#7DD3FC]'
                            : 'bg-[#11131B] border-[#27272A] text-[#94A3B8]'
                        }`}
                      >
                        {showDebugVectors ? '🧭 Ejes / Vectores: ON' : '🧭 Ejes / Vectores'}
                      </button>
                    )}
                    <HudSettingsButton compact label="HUD / Sens." />
                    <button
                      type="button"
                      onClick={() => setArenaMenuOpen(false)}
                      className="px-2 py-1 rounded text-[10px] font-black border bg-[#1A0D10] border-[#E62129]/45 text-[#FCA5A5]"
                    >
                      Cerrar
                    </button>
                  </div>
                </div>
              )}

              {/* Non-blocking Local Reconnect Strip */}
              {!isPracticeMatch && !connected && (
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
              {!isPracticeMatch && !rivalConnected && currentMatch.status === 'active' && (
                <div className="text-center text-[10px] font-black text-[#FACC15]">
                  ⏳ {rivalName} reconectándose{rivalGraceSec !== null ? ` (${rivalGraceSec}s)` : '...'}
                </div>
              )}
            </div>
          </header>

          {/* Marginal Edge Pills Only (100% Unobstructed Center Arena) */}
          <div className="pointer-events-none relative z-20 mt-1 px-2.5 sm:px-3 flex flex-col items-end gap-1">
            {hudTelemetry?.standingOnCrackingTile && currentMatch.status === 'active' && !currentMatch.clash && (
              <div className="px-2 py-0.5 rounded-lg border bg-[#3B080D]/92 border-[#E62129] text-[#FEF08A] text-[9.5px] font-black">
                ⚠️ ¡Grieta bajo tus pies!
              </div>
            )}

            {matchIntroBanner && currentMatch.status === 'active' && !currentMatch.clash && (
              <div className="rounded-lg bg-[#070A12]/90 border border-[#FACC15]/55 px-2.5 py-0.5 text-right shadow-lg max-w-[260px] truncate">
                <span className="text-[10px] font-black text-[#F8FAFC]">
                  {matchIntroBanner.meLabel} <span className="text-[#E62129]">vs</span> {matchIntroBanner.rivalLabel}
                </span>
              </div>
            )}

            {currentMatch.status === 'active' && currentMatch.clash && (
              <div className="w-full max-w-[260px] sm:max-w-xs flex flex-col items-end gap-1">
                <div
                  className={`w-full rounded-xl bg-[#0B0908]/92 border border-[#FACC15]/85 px-2.5 py-1 shadow-[0_0_18px_rgba(250,204,21,0.28)] ${
                    clashSecondsLeft <= 2000 && clashCountdown === null ? 'pvp-clash3d-climax' : ''
                  }`}
                >
                  <div className="text-[9.5px] font-black uppercase tracking-wide text-[#FDE047] flex items-center justify-between gap-2 tabular-nums">
                    <span className="truncate">
                      ⚡ {currentMatch.clash.clashKind === 'beam_clash' ? 'CHOQUE' : clashEnergy.clashLabel} · {myTaps}:{rivalTaps}
                    </span>
                    <span className="shrink-0">
                      {clashSecondsLeft <= 0 ? '¡FIN!' : `${(clashSecondsLeft / 1000).toFixed(1)}s`}
                    </span>
                  </div>
                  <div className="relative h-2 rounded-full bg-gradient-to-r from-[#E0F2FE] via-[#FFFFFF] to-[#38BDF8] border border-[#FACC15]/55 overflow-hidden mt-1">
                    <div
                      className="h-full transition-all duration-75"
                      style={{
                        width: `${clashBalancePct}%`,
                        background: 'linear-gradient(90deg, #DC2626 0%, #F97316 100%)',
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 w-1 bg-white"
                      style={{ left: `${clashBalancePct}%`, transform: 'translateX(-50%)' }}
                    />
                  </div>
                </div>
              </div>
            )}

            {clashResultStamp && !currentMatch.clash && (
              <div
                key={clashResultStamp.id}
                className={`px-2.5 py-0.5 rounded-lg border text-[10px] font-black shadow-lg ${
                  clashResultStamp.won
                    ? 'bg-[#082436]/92 border-[#38BDF8] text-[#BAE6FD]'
                    : 'bg-[#2C090D]/92 border-[#E62129] text-[#FCA5A5]'
                }`}
              >
                {clashResultStamp.text}
              </div>
            )}

            {/* Compact Center-Top Notices (never overlap right-edge Evolución chip when rotating) */}
            {(evolutionBanner || floatingImpact || visibleEmote || (showElementFlash && lastEv?.skillName && !currentMatch.clash)) && (
              <div className="pointer-events-none mx-auto max-w-[260px] sm:max-w-[330px] flex flex-col items-center gap-0.5 mt-0.5">
                {evolutionBanner && (
                  <div
                    className="px-2.5 py-0.5 rounded-lg bg-[#05070E]/92 border text-center shadow-lg truncate max-w-full"
                    style={{ borderColor: evolutionBanner.color }}
                  >
                    <span
                      className="text-[9px] sm:text-[9.5px] font-black uppercase tracking-wide"
                      style={{ color: evolutionBanner.color }}
                    >
                      ⚡ ¡Evo! {evolutionBanner.username} → {evolutionBanner.stageName}
                    </span>
                  </div>
                )}

                {floatingImpact && (
                  <div
                    key={floatingImpact.id}
                    className={`px-2.5 py-0.5 rounded-lg border text-[9.5px] font-black shadow-lg text-center max-w-full truncate ${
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

                {!evolutionBanner && !floatingImpact && visibleEmote && (
                  <div className="px-2.5 py-0.5 rounded-lg bg-[#05070E]/92 border border-[#FACC15]/60 text-[9.5px] font-black text-[#FDE047] truncate max-w-full">
                    {visibleEmote.icon} {visibleEmote.sender}: “{visibleEmote.phrase}”
                  </div>
                )}

                {!evolutionBanner && !floatingImpact && showElementFlash && lastEv?.skillName && !currentMatch.clash && (
                  <div
                    className="px-2.5 py-0.5 rounded-lg bg-[#05070E]/92 border text-center max-w-full truncate"
                    style={{ borderColor: flashAccent }}
                  >
                    <span className="text-[9.5px] font-black text-white">
                      {lastEv.crit ? '⚡ ' : ''}
                      {lastEv.skillName}
                      {typeof lastEv.damage === 'number' && lastEv.damage > 0
                        ? ` (-${lastEv.damage})`
                        : ''}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Pooled High-Contrast Floating Combat Labels (zero unbounded DOM churn) */}
          {floatingLabels.length > 0 && (
            <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
              {floatingLabels.map((lbl) => (
                <div
                  key={`${lbl.slot}-${lbl.seq}`}
                  className="pvp-clash3d-float-label absolute px-2.5 py-0.5 rounded-md bg-[#04060B]/88 border text-[10px] sm:text-xs font-black uppercase tracking-wider whitespace-nowrap shadow-lg"
                  style={{
                    left: `${lbl.leftPct}%`,
                    top: `${lbl.topPct}%`,
                    color: lbl.color,
                    borderColor: lbl.color,
                    textShadow: '0 1px 4px rgba(0,0,0,0.95)',
                  }}
                >
                  {lbl.text}
                </div>
              ))}
            </div>
          )}

          {/* Mandatory Pre-Clash Countdown Overlay (locks accidental push taps) */}
          {currentMatch.status === 'active' && currentMatch.clash && clashCountdown !== null && (
            <div
              className="pointer-events-auto absolute inset-0 z-[28] flex flex-col items-center justify-center bg-[#04060B]/32"
              onPointerDown={(e) => e.preventDefault()}
            >
              <div className="px-5 py-2.5 rounded-2xl bg-[#070A12]/94 border-2 border-[#FACC15] shadow-[0_0_32px_rgba(250,204,21,0.45)] text-center">
                <div className="text-[11px] sm:text-xs font-black uppercase tracking-[0.2em] text-[#7DD3FC]">
                  ¡PREPÁRATE!
                </div>
                <div
                  key={clashCountdown}
                  className="pvp-clash3d-countdown text-5xl sm:text-6xl font-black text-[#FACC15] leading-none mt-1 tabular-nums"
                  style={{ textShadow: '0 0 22px rgba(250,204,21,0.75)' }}
                >
                  {clashCountdown}
                </div>
              </div>
            </div>
          )}

          {/* Screen-Wide Tap Overlay during active Dimensional / Beam Clash */}
          {currentMatch.status === 'active' && currentMatch.clash && clashCountdown === null && (
            <div
              role="button"
              tabIndex={0}
              aria-label="Toca en cualquier parte de la pantalla para empujar el choque"
              onPointerDown={(e) => {
                e.preventDefault();
                if (!currentMatch.clash || Date.now() >= currentMatch.clash.endsAt) return;
                if (soundEnabled) unlockPvpAudio();
                playTechniqueCombatSound({
                  slot: 'charge',
                  skillName: myClashSkill,
                  attacker: me
                    ? { charId: me.charId, stageName: me.stageName, level: me.level }
                    : undefined,
                });
                if (isPracticeMatch) {
                  // Slight push bonus if player preserved energy reserve (>= 50%)
                  const reserveBonus = me && me.aura >= 50 ? 2 : 1;
                  setPracticeMatch((prev) =>
                    prev && prev.clash && Date.now() < prev.clash.endsAt
                      ? {
                          ...prev,
                          clash: {
                            ...prev.clash,
                            taps: {
                              ...prev.clash.taps,
                              [currentUser.username]: (prev.clash.taps[currentUser.username] || 0) + reserveBonus,
                            },
                          },
                        }
                      : prev
                  );
                } else {
                  onSendClashTap(currentMatch.id);
                }
              }}
              style={{ touchAction: 'manipulation' }}
              className="absolute inset-0 z-[25] pointer-events-auto cursor-pointer active:bg-[#FACC15]/[0.05] transition-colors"
            />
          )}

          {/* Offscreen / Lateral Rival Direction Indicator */}
          {currentMatch.status === 'active' &&
            !currentMatch.clash &&
            hudTelemetry?.rivalIndicator.active && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-20 flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#14080B]/92 border border-[#E62129] shadow-[0_0_14px_rgba(230,33,41,0.5)]"
                style={{
                  left: `${hudTelemetry.rivalIndicator.edgeX}%`,
                  top: `${hudTelemetry.rivalIndicator.edgeY}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {hudTelemetry.rivalIndicator.edgeX <= 50 && (
                  <span className="text-xs font-black text-[#FACC15]">◄</span>
                )}
                <span className="text-[9.5px] font-black text-[#F1F5F9] whitespace-nowrap tabular-nums">
                  {hudTelemetry.rivalIndicator.distanceM}m
                </span>
                {hudTelemetry.rivalIndicator.edgeX > 50 && (
                  <span className="text-xs font-black text-[#FACC15]">►</span>
                )}
              </div>
            )}

          {/* Active Combat Overlay Controls (Exact 1797377306442.jpg Design, Zero Clipping, Safe-Area Margins) */}
          {currentMatch.status === 'active' ? (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col justify-end pl-[max(12px,env(safe-area-inset-left))] pr-[max(14px,env(safe-area-inset-right))] pb-[max(12px,env(safe-area-inset-bottom))] pt-2">
              {/* Right-Edge Evolución Status Chip + Inspect Popover */}
              {!currentMatch.clash && (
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
                  {(pvpAwakeningActive || pvpAwakeningReady) && (
                    <button
                      type="button"
                      disabled={!pvpAwakeningReady}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleTriggerPvpAwakening();
                      }}
                      style={{ touchAction: 'none' }}
                      className="flex flex-col items-center gap-0.5 group"
                      aria-label="Activar Modo Despertar"
                    >
                      <span
                        className={`w-10 h-10 sm:w-11 sm:h-11 landscape:w-8 landscape:h-8 rounded-full border-2 flex items-center justify-center shadow-lg transition-transform ${
                          pvpAwakeningActive
                            ? 'bg-amber-500/35 border-[#FACC15] animate-pulse'
                            : 'bg-gradient-to-br from-amber-500/90 to-rose-600/90 border-[#FEF08A] group-active:scale-90'
                        }`}
                      >
                        <Flame className="w-4 h-4 sm:w-5 sm:h-5 landscape:w-3.5 landscape:h-3.5 text-[#FEF08A]" />
                      </span>
                      <span
                        className="text-[8.5px] sm:text-[9.5px] landscape:text-[7.5px] font-black text-[#FEF08A] tabular-nums"
                        style={{ textShadow: '0 1px 3px rgba(0,0,0,0.98)' }}
                      >
                        {pvpAwakeningActive ? `${pvpAwakeningLeftSec}s` : 'Despertar'}
                      </span>
                    </button>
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
              {emotesTrayOpen && !currentMatch.clash && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto mx-auto mb-2 flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#090B12]/95 border border-[#E62129]/45 max-w-lg"
                >
                  {ownedEmotes.slice(0, 5).map((em) => (
                    <button
                      key={em.id}
                      type="button"
                      disabled={!canOperateControls || (!isPracticeMatch && !onSendEmote)}
                      onClick={() => {
                        if (soundEnabled) unlockPvpAudio();
                        if (isPracticeMatch) {
                          triggerLocalQuickEmote({
                            id: em.id,
                            label: em.name,
                            icon: em.icon,
                            phrase: em.description || em.name,
                            soundKey: 'plus_ultra',
                          });
                        } else {
                          onSendEmote?.(currentMatch.id, em.id);
                        }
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

              {/* Bottom Controls Row: Block 3 — Left Joystick + CARGAR KI | Center Emotes | Right Attack Arch + Utilities */}
              <div className="relative flex items-end justify-between gap-2 w-full">
                {/* Left Corner: CARGAR KI Orb shifted cleanly left/above + Enlarged Floating Mobile Joystick */}
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto flex flex-col items-start gap-2 sm:gap-2.5 pl-0.5 sm:pl-1.5 pb-0.5 shrink-0"
                  style={{
                    transform: hudScaleFactor !== 1 ? `scale(${hudScaleFactor})` : undefined,
                    transformOrigin: 'bottom left',
                  }}
                >
                  {/* Anime-Themed Energy Charge / Focus Orb positioned left & clearly above joystick / bottom edge */}
                  <div className="relative flex flex-col items-center gap-0.5 ml-1 sm:ml-2">
                    {(kiAccumCount > 0 || (isChargingKi && !currentMatch.clash)) && (
                      <div
                        className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#070B14]/94 border text-[8.5px] font-black whitespace-nowrap tabular-nums"
                        style={{ borderColor: myPvpEnergy.color, color: myPvpEnergy.color }}
                      >
                        ⚡ {kiAccumCount > 0 ? `+KI ${kiAccumCount}` : `${me.aura}%`}
                      </div>
                    )}
                    {kiFullFlash && !isChargingKi && kiAccumCount === 0 && (
                      <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#271C06]/96 border border-[#FEF08A] text-[8.5px] font-black text-[#FEF08A] whitespace-nowrap">
                        ★ 100%
                      </div>
                    )}
                    {myPvpEnergy.mechanic === 'hold_charge' ? (
                      <button
                        type="button"
                        disabled={!canOperateControls || Boolean(currentMatch.clash)}
                        onPointerDown={(e) => {
                          if (!canOperateControls || Boolean(currentMatch.clash)) return;
                          e.preventDefault();
                          e.stopPropagation();
                          kiChargePointerIdRef.current = e.pointerId;
                          try {
                            e.currentTarget.setPointerCapture(e.pointerId);
                          } catch {
                            // pointer capture unsupported
                          }
                          startChargingKi();
                        }}
                        onPointerMove={(e) => {
                          // Ignore slight finger drift while holding CARGAR KI
                          if (kiChargePointerIdRef.current === e.pointerId) {
                            e.stopPropagation();
                          }
                        }}
                        onPointerUp={(e) => {
                          if (kiChargePointerIdRef.current === e.pointerId || kiChargePointerIdRef.current === null) {
                            stopChargingKi();
                          }
                        }}
                        onPointerCancel={(e) => {
                          if (kiChargePointerIdRef.current === e.pointerId) {
                            stopChargingKi();
                          }
                        }}
                        onLostPointerCapture={(e) => {
                          if (kiChargePointerIdRef.current === e.pointerId) {
                            stopChargingKi();
                          }
                        }}
                        style={{
                          touchAction: 'none',
                          background: myPvpEnergy.orbRadialCss,
                          borderColor: kiFullFlash ? '#FEF08A' : isChargingKi ? '#FFFFFF' : myPvpEnergy.borderColor,
                          opacity: isChargingKi ? 1 : 0.96,
                        }}
                        className={`relative w-[52px] h-[52px] sm:w-[64px] sm:h-[64px] landscape:w-[46px] landscape:h-[46px] rounded-full border-2 flex items-center justify-center text-center text-white transition-transform duration-100 disabled:opacity-45 ${
                          isChargingKi ? 'scale-105 shadow-[0_0_24px_rgba(56,189,248,0.85)]' : kiFullFlash ? 'scale-110' : 'active:scale-95'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute -inset-[5px] rounded-full border ${
                            isChargingKi ? 'opacity-100 scale-105 animate-pulse' : 'opacity-70'
                          }`}
                          style={{ borderColor: kiFullFlash ? '#FEF08A' : myPvpEnergy.color }}
                        />
                        <span className="text-[7.8px] sm:text-[9.2px] landscape:text-[7px] font-black uppercase leading-tight tracking-tight drop-shadow px-0.5 pointer-events-none">
                          {myPvpEnergy.buttonTop}
                          <br />
                          {myPvpEnergy.buttonBottom}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canOperateControls || Boolean(currentMatch.clash) || resourceLeftMs > 0}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          triggerAltResourceBurst();
                        }}
                        style={{
                          touchAction: 'none',
                          background: resourceLeftMs > 0 ? '#0B111C' : myPvpEnergy.orbRadialCss,
                          borderColor: resourceLeftMs > 0 ? `${myPvpEnergy.color}66` : myPvpEnergy.borderColor,
                          boxShadow: resourceLeftMs > 0 ? 'none' : `0 0 18px ${myPvpEnergy.glowRgba}`,
                        }}
                        className="relative w-[52px] h-[52px] sm:w-[64px] sm:h-[64px] landscape:w-[46px] landscape:h-[46px] rounded-full border-2 flex items-center justify-center text-center text-white transition-transform active:scale-90 disabled:opacity-60"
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
                            strokeWidth="2.5"
                          />
                          <circle
                            cx="24"
                            cy="24"
                            r="21.5"
                            fill="none"
                            stroke={myPvpEnergy.color}
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            strokeDasharray={135.09}
                            strokeDashoffset={
                              resourceLeftMs <= 0
                                ? 0
                                : 135.09 * Math.min(1, resourceLeftMs / Math.max(1000, myPvpEnergy.cooldownMs || 1600))
                            }
                          />
                        </svg>
                        <span className="relative z-10 text-[7.8px] sm:text-[9.2px] landscape:text-[7px] font-black uppercase leading-tight tracking-tight drop-shadow px-0.5 tabular-nums">
                          {resourceLeftMs > 0 ? (
                            `${(resourceLeftMs / 1000).toFixed(1)}s`
                          ) : (
                            <>
                              {myPvpEnergy.buttonTop}
                              <br />
                              {myPvpEnergy.buttonBottom}
                            </>
                          )}
                        </span>
                      </button>
                    )}
                    <div
                      className="text-center leading-tight"
                      style={{ textShadow: '0 1px 3px rgba(0,0,0,0.98)' }}
                    >
                      <div className="text-[7.5px] sm:text-[9px] landscape:text-[7px] font-black text-white whitespace-nowrap">
                        {myPvpEnergy.name}
                      </div>
                      <div
                        className="text-[6.5px] sm:text-[7.8px] landscape:text-[6.2px] font-bold whitespace-nowrap"
                        style={{ color: myPvpEnergy.color }}
                      >
                        {myPvpEnergy.mechanic === 'hold_charge'
                          ? '(Mantén)'
                          : resourceLeftMs > 0
                          ? 'Enfriando'
                          : myPvpEnergy.buttonHint}
                      </div>
                    </div>
                  </div>

                  {/* Enlarged Floating Mobile Joystick (~18-20% larger base & thumb) */}
                  <div className="flex flex-col items-center">
                    <div
                      ref={joyZoneRef}
                      role="application"
                      aria-label="Joystick móvil de desplazamiento 3D"
                      onPointerDown={(e) => {
                        if (currentMatch.clash) return;
                        e.preventDefault();
                        joyPointerIdRef.current = e.pointerId;
                        try {
                          e.currentTarget.setPointerCapture(e.pointerId);
                        } catch {
                          // pointer capture unsupported
                        }
                        const zoneRect = e.currentTarget.getBoundingClientRect();
                        const padW = joyPadRef.current?.offsetWidth || 104;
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
                        const maxR = Math.max(28, padW * 0.36);
                        const dx = e.clientX - centerClientX;
                        const dy = e.clientY - centerClientY;
                        const dist = Math.hypot(dx, dy);
                        const clampedDist = Math.min(maxR, dist);
                        const angle = dist > 0.001 ? Math.atan2(dy, dx) : 0;
                        const rawNx = dist > 2 ? (Math.cos(angle) * clampedDist) / maxR : 0;
                        const rawNy = dist > 2 ? (Math.sin(angle) * clampedDist) / maxR : 0;
                        const s = hudPrefs.joystickSensitivity;
                        const sx = rawNx * s;
                        const sy = rawNy * s;
                        const sMag = Math.hypot(sx, sy);
                        joyVecRef.current =
                          sMag > 1 ? { x: sx / sMag, y: sy / sMag } : { x: sx, y: sy };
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
                      className="relative w-[132px] h-[132px] sm:w-[180px] sm:h-[180px] landscape:w-[122px] landscape:h-[122px]"
                    >
                      {!joyFloatingPos.active && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[88px] h-[88px] sm:w-[116px] sm:h-[116px] landscape:w-[82px] landscape:h-[82px] rounded-full border-2 border-dashed border-[#E2E8F0]/40 bg-[#060912]/30 flex items-center justify-center"
                        >
                          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border border-white/25 bg-white/10 flex items-center justify-center">
                            <span className="text-[7.5px] sm:text-[8.5px] font-black uppercase tracking-wider text-[#E2E8F0]/70">
                              Mover
                            </span>
                          </div>
                        </div>
                      )}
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
                        className={`w-[96px] h-[96px] sm:w-[130px] sm:h-[130px] landscape:w-[90px] landscape:h-[90px] rounded-full bg-[#090B12]/80 border-2 transition-opacity duration-100 ${
                          joyFloatingPos.active
                            ? 'absolute opacity-100 border-[#38BDF8]/95 shadow-[0_0_24px_rgba(56,189,248,0.5)]'
                            : 'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 pointer-events-none border-[#E2E8F0]/45'
                        }`}
                      >
                        <div className="absolute inset-2.5 rounded-full border border-white/18 pointer-events-none" />
                        <span className="absolute top-1 left-1/2 -translate-x-1/2 text-[8.5px] text-[#E2E8F0]/80 pointer-events-none">▲</span>
                        <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[8.5px] text-[#E2E8F0]/80 pointer-events-none">▼</span>
                        <span className="absolute left-1 top-1/2 -translate-y-1/2 text-[8.5px] text-[#E2E8F0]/80 pointer-events-none">◀</span>
                        <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[8.5px] text-[#E2E8F0]/80 pointer-events-none">▶</span>
                        <div
                          ref={joyKnobRef}
                          style={{ transform: 'translate(-50%, -50%)' }}
                          className="absolute left-1/2 top-1/2 w-10 h-10 sm:w-[52px] sm:h-[52px] landscape:w-[38px] landscape:h-[38px] rounded-full bg-gradient-to-br from-[#CBD5E1] via-[#334155] to-[#0F172A] border-2 border-[#BAE6FD]/95 shadow-[0_0_16px_rgba(56,189,248,0.5)] pointer-events-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom-Center Emotes Pill (does not obstruct arena center) */}
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto self-end mb-0.5 sm:mb-1 flex flex-col items-center shrink-0"
                >
                  <button
                    type="button"
                    disabled={Boolean(currentMatch.clash)}
                    onPointerDown={(e) => {
                      if (currentMatch.clash) return;
                      e.preventDefault();
                      e.stopPropagation();
                      setEmotesTrayOpen((v) => !v);
                    }}
                    style={{ touchAction: 'none' }}
                    className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full bg-[#090B12]/90 border border-white/25 hover:border-[#FACC15]/70 text-[9px] sm:text-[10px] font-black text-[#F1F5F9] shadow-lg disabled:opacity-45"
                    aria-label="Abrir emotes rápidos"
                  >
                    <span aria-hidden="true">💬</span>
                    <span>Emotes</span>
                  </button>
                </div>

                {/* Right Corner Cluster: Arched ATAQUE 1/2/3 + Real Orbe Counter + Dash & Esquiva Justa */}
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto flex items-end gap-1 sm:gap-2.5 shrink-0 pr-0.5"
                  style={{
                    transform: hudScaleFactor !== 1 ? `scale(${hudScaleFactor})` : undefined,
                    transformOrigin: 'bottom right',
                  }}
                >
                  {/* Stepped Staggered Arch: ATAQUE 1 - BÁSICO, ATAQUE 2 - ESPECIAL, ATAQUE 3 - DEFINITIVA + Utilities */}
                  <div className="flex flex-col items-end gap-1 landscape:gap-0.5">
                    {/* Upper Arch Row: ATAQUE 2 & ATAQUE 3 */}
                    <div className="flex items-end justify-end gap-1.5 sm:gap-3.5 landscape:gap-2 pr-0.5">
                      <div className="translate-y-1 sm:translate-y-2">
                        <PvpCurvedOrbButton
                          idSuffix="special"
                          arcLabel="ESPECIAL"
                          arcColor="#BAE6FD"
                          techName={myMoveset.special.name}
                          statusLine={
                            specialLeftMs > 0
                              ? `${(specialLeftMs / 1000).toFixed(1)}s`
                              : me.aura >= 40
                              ? '• READY'
                              : `${me.aura}/40 ${myPvpEnergy.shortName}`
                          }
                          statusColor={me.aura >= 40 ? '#7DD3FC' : '#CBD5E1'}
                          variant="special"
                          ready={me.aura >= 40 && specialLeftMs <= 0}
                          disabled={!canOperateControls || Boolean(currentMatch.clash) || me.aura < 40 || specialLeftMs > 0}
                          sizeClass="w-[44px] h-[44px] sm:w-[56px] sm:h-[56px] landscape:w-[40px] landscape:h-[40px]"
                          onTrigger={() => triggerRealtimeMoveAction('special')}
                        />
                      </div>

                      <div className="-translate-y-1.5 sm:-translate-y-3 landscape:-translate-y-1.5">
                        <PvpCurvedOrbButton
                          idSuffix="ultimate"
                          arcLabel="DEFINITIVA"
                          arcColor="#FEF08A"
                          techName={myMoveset.ultimate.name}
                          statusLine={me.aura >= 100 ? '• READY' : `${me.aura}%`}
                          statusColor={me.aura >= 100 ? '#FDE047' : '#CBD5E1'}
                          variant="ultimate"
                          progressPct={me.aura}
                          ready={me.aura >= 100}
                          disabled={!canOperateControls || Boolean(currentMatch.clash) || me.aura < 100}
                          sizeClass="w-[48px] h-[48px] sm:w-[62px] sm:h-[62px] landscape:w-[44px] landscape:h-[44px]"
                          onTrigger={() => triggerRealtimeMoveAction('ultimate')}
                        />
                      </div>
                    </div>

                    {/* Lower Arch Row: ATAQUE 1 - BÁSICO + Orbe (real accessories count) + Dash + Esquiva Justa */}
                    <div className="flex items-end justify-end gap-1 sm:gap-2 landscape:gap-1.5">
                      <PvpCurvedOrbButton
                        idSuffix="basic"
                        arcLabel="BÁSICO"
                        arcColor="#F8FAFC"
                        techName={myMoveset.physical.name}
                        statusLine={
                          strikeLeftMs > 0
                            ? `${(strikeLeftMs / 1000).toFixed(1)}s`
                            : 'READY'
                        }
                        statusColor="#E2E8F0"
                        variant="basic"
                        ready={strikeLeftMs <= 0}
                        disabled={!canOperateControls || Boolean(currentMatch.clash) || strikeLeftMs > 0}
                        sizeClass="w-[48px] h-[48px] sm:w-[62px] sm:h-[62px] landscape:w-[44px] landscape:h-[44px]"
                        onTrigger={() => triggerRealtimeMoveAction('strike')}
                      />

                      {/* Real Interactive Orbe / Accessory Burst Trigger */}
                      {equippedAccessories.length > 0 && (
                        <div className="flex flex-col items-center gap-0.5 w-[38px] sm:w-[46px] landscape:w-[34px]">
                          <button
                            type="button"
                            disabled={!canOperateControls || Boolean(currentMatch.clash)}
                            onPointerDown={(e) => {
                              if (!canOperateControls || Boolean(currentMatch.clash)) return;
                              e.preventDefault();
                              e.stopPropagation();
                              if (soundEnabled) unlockPvpAudio();
                              clash3dCtrlRef.current?.triggerLocalOrbBurst(myPvpEnergy.color || '#38BDF8');
                              speakTechniqueShout(
                                currentUser.username,
                                me.charId,
                                'Orbe de Energía',
                                'orb',
                                Boolean(currentMatch.clash)
                              );
                              if (me.aura >= 40 && specialLeftMs <= 0) {
                                triggerRealtimeMoveAction('special');
                              } else {
                                playTechniqueCombatSound({
                                  slot: 'charge',
                                  attacker: { charId: me.charId, stageName: me.stageName, level: me.level },
                                });
                                if (isPracticeMatch) {
                                  applyPracticeCombatAction(currentUser.username, 'charge_ki');
                                } else {
                                  onSendRealtimeAction?.(currentMatch.id, 'charge_ki');
                                }
                              }
                            }}
                            style={{ touchAction: 'none' }}
                            className="w-[34px] h-[34px] sm:w-[40px] sm:h-[40px] landscape:w-[31px] landscape:h-[31px] rounded-full bg-gradient-to-br from-[#38BDF8]/65 to-[#0C4A6E]/90 border border-[#BAE6FD]/85 flex items-center justify-center shadow-[0_0_14px_rgba(56,189,248,0.5)] active:scale-90 transition-transform disabled:opacity-45"
                            aria-label={`Activar Orbe (${equippedAccessories.length})`}
                          >
                            <span className="text-xs leading-none pointer-events-none" aria-hidden="true">🔮</span>
                          </button>
                          <span
                            className="text-[7px] sm:text-[7.5px] landscape:text-[6.2px] font-black text-[#BAE6FD] whitespace-nowrap"
                            style={{ textShadow: '0 1px 3px rgba(0,0,0,0.98)' }}
                          >
                            Orbe ({equippedAccessories.length})
                          </span>
                        </div>
                      )}

                      {/* Dash — Turquoise Circle */}
                      <div className="flex flex-col items-center gap-0.5 w-[40px] sm:w-[52px] landscape:w-[36px]">
                        <button
                          type="button"
                          disabled={!canOperateControls || Boolean(currentMatch.clash) || dashLeftMs > 0}
                          onPointerDown={(e) => {
                            if (!canOperateControls || Boolean(currentMatch.clash) || dashLeftMs > 0) return;
                            e.preventDefault();
                            e.stopPropagation();
                            triggerRealtimeMoveAction('dash');
                          }}
                          style={{ touchAction: 'none' }}
                          className={`relative w-[38px] h-[38px] sm:w-[50px] sm:h-[50px] landscape:w-[35px] landscape:h-[35px] rounded-full border-2 flex items-center justify-center transition-transform active:scale-90 disabled:opacity-55 ${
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
                          <Wind className="w-3.5 h-3.5 sm:w-5 sm:h-5 landscape:w-3.5 landscape:h-3.5 relative z-10" />
                        </button>
                        <span
                          className={`text-[7.5px] sm:text-[8.5px] landscape:text-[6.5px] font-black leading-tight text-center tabular-nums ${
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
                      <div className="flex flex-col items-center gap-0.5 w-[44px] sm:w-[58px] landscape:w-[40px]">
                        <button
                          type="button"
                          disabled={!canOperateControls || Boolean(currentMatch.clash) || guardLeftMs > 0}
                          onPointerDown={(e) => {
                            if (!canOperateControls || Boolean(currentMatch.clash) || guardLeftMs > 0) return;
                            e.preventDefault();
                            e.stopPropagation();
                            triggerRealtimeMoveAction('guard');
                          }}
                          style={{ touchAction: 'none' }}
                          className={`relative w-[38px] h-[38px] sm:w-[50px] sm:h-[50px] landscape:w-[35px] landscape:h-[35px] rounded-full border-2 flex items-center justify-center transition-transform active:scale-90 disabled:opacity-55 ${
                            me.guarding
                              ? 'bg-gradient-to-br from-[#A855F7] to-[#6D28D9] border-[#FACC15] text-white shadow-[0_0_20px_rgba(168,85,247,0.72)]'
                              : 'bg-gradient-to-br from-[#7E22CE]/92 via-[#581C87]/92 to-[#3B0764]/92 border-[#FACC15]/75 text-[#F3E8FF] shadow-[0_0_14px_rgba(168,85,247,0.45)]'
                          }`}
                        >
                          <Shield className="w-3.5 h-3.5 sm:w-5 sm:h-5 landscape:w-3.5 landscape:h-3.5 text-[#FEF08A] relative z-10" />
                        </button>
                        <span
                          className="text-[7px] sm:text-[8.5px] landscape:text-[6.5px] font-black leading-tight text-center text-[#FDE047] tabular-nums whitespace-nowrap"
                          style={{ textShadow: '0 1px 3px rgba(0,0,0,0.98)' }}
                        >
                          Esquiva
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
                    : currentMatch.defeatReason === 'void_fall'
                    ? '🕳️'
                    : '💥'}
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-[#F1F5F9]">
                    {iWon
                      ? '¡Victoria en Choque Dimensional 3D!'
                      : currentMatch.defeatReason === 'void_fall'
                      ? 'Caída al vacío · Derrota'
                      : `Victoria de ${currentMatch.winner}`}
                  </h3>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    {currentMatch.defeatReason === 'void_fall'
                      ? iWon
                        ? `${rivalName} cayó al vacío tras fracturarse el piso de la arena.`
                        : `Caíste por un hueco del piso fracturado. ${rivalName} gana el choque.`
                      : currentMatch.log[0] ||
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
                    {winnerFinisher.icon} Remate de {currentMatch.winner}: {winnerFinisher.title}
                  </div>
                )}

                {iWon && (myPct <= 18 || myAwakeningUsedMatchId === currentMatch.id) && (
                  <div className="rounded-xl border border-amber-400/65 bg-amber-500/15 px-3 py-1.5 text-xs font-black text-amber-200">
                    ⚡ ¡ÚLTIMO SEGUNDO / REMONTADA! ({myPct}% HP restante)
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

                {isPracticeMatch ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => handleInstantRematch('same')}
                      className="min-h-[44px] px-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-black inline-flex items-center justify-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Revancha Exprés
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInstantRematch('mirror')}
                      className="min-h-[44px] px-2.5 rounded-xl bg-[#101827] border border-cyan-400/55 text-cyan-200 text-xs font-black inline-flex items-center justify-center gap-1"
                    >
                      🪞 Revancha Espejo
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInstantRematch('rotate')}
                      className="min-h-[44px] px-2.5 rounded-xl bg-[#1F1706] border border-[#FACC15]/55 text-[#FDE047] text-xs font-black inline-flex items-center justify-center gap-1"
                    >
                      🏟️ Rotar Arena
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        cleanupTransientClashState();
                        setPracticeMatch(null);
                      }}
                      className="min-h-[44px] px-2.5 rounded-xl af-crimson-btn text-white text-xs font-black"
                    >
                      Volver al Lobby
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={iRequestedRematch || !connected}
                      onClick={() => handleInstantRematch('same')}
                      className="min-h-[44px] px-3 rounded-xl bg-[#180B0E] border border-[#E62129]/70 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {iRequestedRematch
                        ? `Esperando a ${rivalName}...`
                        : rivalRequestedRematch
                        ? '¡Aceptar Revancha!'
                        : 'Revancha Exprés'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInstantRematch('rotate')}
                      className="min-h-[44px] px-3 rounded-xl bg-[#1F1706] border border-[#FACC15]/55 text-[#FDE047] text-xs font-black inline-flex items-center justify-center gap-1.5"
                    >
                      🏟️ Rotar Arena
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
                )}
              </section>
            </div>
          )}
        </div>
        </Pvp3DErrorBoundary>
      );

      if (typeof document !== 'undefined') {
        return createPortal(arenaOverlay, document.body);
      }
      return arenaOverlay;
    }

    return (
      <div className="flex flex-col gap-3">
        {/* Top Match Header + Mode / Arena / Audio / Rival Status */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#E62129]">
              {isPracticeMatch
                ? 'Modo Práctica 3D (Offline)'
                : isPublicMatch
                ? 'Arena Pública'
                : 'Duelo Privado / Amistoso (Sin farmeo)'}{' '}
              · Ronda {currentMatch.round}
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

            {currentMatch.status === 'active' && !isPracticeMatch && (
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

            {currentMatch.status === 'active' ? (
              <button
                type="button"
                onClick={() => {
                  cleanupTransientClashState();
                  if (isPracticeMatch) {
                    setPracticeMatch(null);
                  } else {
                    onForfeitMatch(currentMatch.id);
                  }
                }}
                className="min-h-[38px] px-3 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/35 text-xs font-bold text-[#FCA5A5]"
              >
                {isPracticeMatch ? 'Salir de Práctica' : 'Retirarse'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  cleanupTransientClashState();
                  if (isPracticeMatch) {
                    setPracticeMatch(null);
                  } else {
                    onClearMatch();
                  }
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
          {currentMatch.status === 'active' &&
            currentMatch.round === 1 &&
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
        {currentMatch.status === 'active' ? (
          <section className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5">
            {currentMatch.clash ? (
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
                    if (isPracticeMatch) {
                      setPracticeMatch((prev) =>
                        prev && prev.clash
                          ? {
                              ...prev,
                              clash: {
                                ...prev.clash,
                                taps: {
                                  ...prev.clash.taps,
                                  [currentUser.username]:
                                    (prev.clash.taps[currentUser.username] || 0) + 1,
                                },
                              },
                            }
                          : prev
                      );
                    } else {
                      onSendClashTap(currentMatch.id);
                    }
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
                        : `⏳ Turno de ${currentMatch.turn}...`}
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
                    disabled={!isMyTurn || (!connected && !isPracticeMatch)}
                    onClick={() => {
                      if (soundEnabled) unlockPvpAudio();
                      if (isPracticeMatch) {
                        applyPracticeCombatAction(currentUser.username, 'strike');
                      } else {
                        onSendAction(currentMatch.id, 'strike');
                      }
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
                    disabled={!isMyTurn || (!connected && !isPracticeMatch) || (me?.aura || 0) < 40}
                    onClick={() => {
                      if (soundEnabled) unlockPvpAudio();
                      if (isPracticeMatch) {
                        applyPracticeCombatAction(currentUser.username, 'special');
                      } else {
                        onSendAction(currentMatch.id, 'special');
                      }
                    }}
                    className="min-h-[62px] px-3 py-2 rounded-xl bg-[#101218] border text-[#F1F5F9] flex flex-col items-center justify-center gap-0.5 disabled:opacity-45 active:scale-[0.98] transition-transform"
                    style={{
                      borderColor:
                        isMyTurn && (connected || isPracticeMatch) && (me?.aura || 0) >= 40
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
                    disabled={!isMyTurn || (!connected && !isPracticeMatch)}
                    onClick={() => {
                      if (soundEnabled) unlockPvpAudio();
                      if (isPracticeMatch) {
                        applyPracticeCombatAction(currentUser.username, 'guard');
                      } else {
                        onSendAction(currentMatch.id, 'guard');
                      }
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
                    disabled={!isMyTurn || (!connected && !isPracticeMatch) || (me?.aura || 0) < 100}
                    onClick={() => {
                      if (soundEnabled) unlockPvpAudio();
                      if (isPracticeMatch) {
                        applyPracticeCombatAction(currentUser.username, 'ultimate');
                      } else {
                        onSendAction(currentMatch.id, 'ultimate');
                      }
                    }}
                    className={`min-h-[62px] px-3 py-2 rounded-xl flex flex-col items-center justify-center gap-0.5 active:scale-[0.98] transition-transform ${
                      isMyTurn && (connected || isPracticeMatch) && (me?.aura || 0) >= 100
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
                  disabled={!isPracticeMatch && (!connected || !onSendEmote)}
                  onClick={() => {
                    if (soundEnabled) unlockPvpAudio();
                    if (isPracticeMatch) {
                      triggerLocalQuickEmote({
                        id: em.id,
                        icon: em.icon,
                        label: em.name,
                        phrase: em.description || em.name,
                        soundKey: 'plus_ultra',
                      });
                    } else {
                      onSendEmote?.(currentMatch.id, em.id);
                    }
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
              {currentMatch.log.map((entry, idx) => (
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
                {iWon ? '¡Victoria en la Arena PvP!' : `Victoria de ${currentMatch.winner}`}
              </h3>
              <p className="text-xs sm:text-sm text-[#8A92A2] mt-1">
                {currentMatch.log[0] ||
                  (iWon
                    ? `Derrotaste a ${rivalName} en ${currentMatch.round} rondas.`
                    : `Gran pelea contra ${rivalName} en ${currentMatch.round} rondas.`)}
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
                {winnerFinisher.icon} Remate Visual de {currentMatch.winner}: {winnerFinisher.title}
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

            {!isPracticeMatch && rivalRequestedRematch && !iRequestedRematch && (
              <div className="rounded-xl bg-[#FACC15]/12 border border-[#FACC15]/50 px-3 py-2 text-xs font-extrabold text-[#FACC15]">
                🔥 ¡{rivalName} quiere la revancha (amistosa, 0 monedas/XP)!
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!isPracticeMatch && (iRequestedRematch || !connected)}
                onClick={() => {
                  stopAllCombatAudio();
                  if (isPracticeMatch) {
                    resetPracticeMatchVitals();
                  } else if (onRequestRematch) {
                    onRequestRematch(currentMatch.id);
                  } else {
                    onSendChallenge(rivalName);
                  }
                }}
                className={`min-h-[46px] px-3 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 disabled:opacity-60 ${
                  rivalRequestedRematch && !iRequestedRematch && !isPracticeMatch
                    ? 'bg-gradient-to-br from-[#FACC15] to-[#D97706] text-[#030406] shadow-[0_0_16px_rgba(250,204,21,0.3)]'
                    : 'bg-[#180B0E] border border-[#E62129]/65 text-white hover:border-[#E62129]'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                {isPracticeMatch
                  ? 'Reiniciar Práctica'
                  : iRequestedRematch
                  ? `Esperando a ${rivalName}...`
                  : rivalRequestedRematch
                  ? '¡Aceptar Revancha!'
                  : 'Revancha'}
              </button>
              <button
                type="button"
                onClick={() => {
                  cleanupTransientClashState();
                  if (isPracticeMatch) {
                    setPracticeMatch(null);
                  } else {
                    onClearMatch();
                  }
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
        className="af-card-hero rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5"
        style={{ borderColor: 'rgba(230, 33, 41, 0.42)' }}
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
                {dailyTrainingBonus.active && (
                  <span
                    className="px-2 py-0.5 rounded-md bg-[#0F1B14] border border-emerald-400/40 text-emerald-300"
                    title={dailyTrainingBonus.detailLabel}
                  >
                    {dailyTrainingBonus.hasPrToday ? '🏆' : '⚡'} {dailyTrainingBonus.shortBadge}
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

        {(webglUnavailable || clash3dError) && (
          <div
            role="alert"
            className="rounded-xl border border-[#E62129]/60 bg-[#140A0E] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertTriangle className="w-4 h-4 text-[#FF4D54] shrink-0 mt-0.5" />
              <div className="min-w-0 text-xs">
                <div className="font-black text-white">
                  No se pudo iniciar la arena 3D{' '}
                  {clash3dError?.stage ? `(${clash3dError.stage})` : '(webgl_init)'}
                </div>
                <div className="text-rose-200/90 font-mono text-[11px] break-words mt-0.5">
                  {clash3dError?.message ||
                    'WebGL no estuvo disponible en el último intento. Puedes reintentar o jugar en modo Duelo de Espíritus.'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={retryClash3DMount}
              className="af-crimson-btn min-h-[40px] px-3.5 rounded-xl text-xs font-black text-white shrink-0 inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reintentar 3D</span>
            </button>
          </div>
        )}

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
              <HudSettingsButton compact label="HUD / Sens." />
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
        className="af-card flex gap-1.5 overflow-x-auto no-scrollbar p-1.5 rounded-2xl"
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
              data-active={active ? 'true' : 'false'}
              onClick={() => setSubTab(tab.id)}
              className="af-tab-btn min-h-[42px] flex-1 px-3 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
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
          {/* Daily Training Session Bonus + Offline 3D Practice Launcher */}
          {dailyTrainingBonus.active && (
            <section className="rounded-2xl border border-emerald-400/40 bg-[#07130E] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-base shrink-0">
                  {dailyTrainingBonus.hasPrToday ? '🏆' : '⚡'}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-black text-emerald-300">
                    Bonus de Entrenamiento de Hoy Activo ({dailyTrainingBonus.shortBadge})
                  </div>
                  <div className="text-[11px] text-emerald-100/85">
                    {dailyTrainingBonus.detailLabel}
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#0D2118] border border-emerald-400/35 text-[10px] font-black text-emerald-200 whitespace-nowrap">
                Aplicado en Ronda 1
              </span>
            </section>
          )}

          {/* Offline 3D Practice Mode Card */}
          <section className="rounded-2xl border border-cyan-500/35 bg-[#080C15] p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-black text-white">
                    🎯 Modo Práctica 3D (Offline)
                  </h3>
                  <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/35 text-[10px] font-black text-cyan-200">
                    Sin Internet · Sin recompensas
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Prueba cualquier guerrero, cámara, sensibilidad, combos, dash y choques definitivos frente a un bot sin consumir monedas ni alterar tu historial.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={webglUnavailable}
                  onClick={() => startPracticeMatch(practicePlayerCharId, practiceRivalCharId)}
                  className="af-cta-sheen min-h-[44px] px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs sm:text-sm font-black disabled:opacity-45 whitespace-nowrap"
                >
                  🎯 Entrar a Práctica 3D
                </button>
                <button
                  type="button"
                  disabled={webglUnavailable}
                  onClick={() => startPracticeMatch(practicePlayerCharId, practicePlayerCharId)}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#0F172A] border border-cyan-400/55 hover:bg-cyan-950/60 text-cyan-200 text-xs font-black disabled:opacity-45 whitespace-nowrap"
                >
                  🪞 Modo Espejo
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#151D2C]">
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Tu Guerrero
                </span>
                <select
                  value={practicePlayerCharId}
                  onChange={(e) => setPracticePlayerCharId(e.target.value)}
                  className="min-h-[38px] rounded-xl bg-[#07080D] border border-[#1E2534] px-2.5 text-xs font-bold text-slate-100"
                >
                  {CHARACTERS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Bot Rival
                </span>
                <select
                  value={practiceRivalCharId}
                  onChange={(e) => setPracticeRivalCharId(e.target.value)}
                  className="min-h-[38px] rounded-xl bg-[#07080D] border border-[#1E2534] px-2.5 text-xs font-bold text-slate-100"
                >
                  {CHARACTERS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Comportamiento Bot
                </span>
                <div className="grid grid-cols-2 gap-1.5 h-[38px]">
                  <button
                    type="button"
                    onClick={() => setPracticeBotMode('calm')}
                    className={`rounded-xl border text-xs font-bold ${
                      practiceBotMode === 'calm'
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                        : 'bg-[#07080D] border-[#1E2534] text-slate-400'
                    }`}
                  >
                    Calmado
                  </button>
                  <button
                    type="button"
                    onClick={() => setPracticeBotMode('sparring')}
                    className={`rounded-xl border text-xs font-bold ${
                      practiceBotMode === 'sparring'
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                        : 'bg-[#07080D] border-[#1E2534] text-slate-400'
                    }`}
                  >
                    IA Suave
                  </button>
                </div>
              </div>
            </div>
          </section>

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
                  className="min-h-[46px] px-5 rounded-xl af-crimson-btn af-cta-sheen text-white text-xs sm:text-sm font-black disabled:opacity-50 whitespace-nowrap"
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
