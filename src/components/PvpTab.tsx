import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  Clock,
  Copy,
  Crown,
  Flame,
  History,
  KeyRound,
  Mic,
  MicOff,
  PackageOpen,
  RotateCcw,
  Share2,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trophy,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import {
  computeTrainingPvpBonus,
  getCharacterPhaseMoveset,
} from '../data/movesets';
import { recordPvpSeasonDuel } from '../utils/arenaExtras';
import {
  type AnnouncerCallout,
  triggerArenaAnnouncer,
} from '../utils/arenaAnnouncer';
import { recordCharacterMastery } from '../utils/characterMastery';
import {
  setDynamicBattleMusicPhase,
  startDynamicBattleMusic,
  stopDynamicBattleMusic,
} from '../utils/dynamicBattleMusic';
import { loadPvpEntranceConfig } from '../utils/pvpEntranceKo';
import { ArenaAnnouncerBanner } from './ArenaAnnouncerBanner';
import { CharacterMasteryCard } from './CharacterMasteryCard';
import { PvpAudioMixerModal } from './PvpAudioMixerModal';
import { PvpIntroOverlay, PvpKoCelebrationBanner } from './PvpEntranceKoOverlay';
import { PvpPostMatchReactions } from './PvpPostMatchReactions';
import { PvpSeasonAndTournamentPanel } from './PvpSeasonAndTournamentPanel';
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
  CommunityGroup,
  Duel3DActionKind,
  Duel3DArenaId,
  Duel3DDropClaimedEvent,
  Duel3DHitEvent,
  Duel3DMatchState,
  Duel3DPosePayload,
  Duel3DProjectileBroadcast,
  Duel3DSkyDrop,
  KothActionType,
  KothRoomState,
  KothRoundEndPayload,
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
  playTechniqueCombatSound,
  setCombatSoundEnabled,
  speakVictoryVoice,
  stopAllCombatAudio,
  stopCombatVoice,
  subscribeCombatSound,
  unlockPvpAudio,
} from '../utils/animefit';
import {
  setVoiceEngineEnabled,
  speakCombatPhrase,
  stopVoiceEngine,
  triggerClashHaptic,
} from '../utils/voiceEngine';
import {
  appendPvpMatchHistory,
  loadPvpMatchHistory,
} from '../utils/workoutFeedback';
import { CharacterAvatar } from './CharacterAvatar';
import { AnimeVsBanner, MangaSpeedLinesOverlay } from './AnimeVsBanner';
import {
  PetPackOpenerSection,
  type PetPackOpenResult,
  type PetPackOption,
} from './PetPackOpenerSection';
import { getTodayTrainingSessionBonus } from '../utils/trainingDailyBonus';
import { Duel3DArenaSection } from './Duel3DArenaSection';
import { PhaseMovesetPreview } from './PhaseMovesetPreview';
import { RankingTab } from './RankingTab';

export type PvpLobbySubTab =
  | 'combate'
  | 'rey'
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

const PVP_VOICES_MUTED_KEY = 'animefit_pvp_voices_muted_v1';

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

function loadSavedVoicesMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(PVP_VOICES_MUTED_KEY) === '1';
  } catch {
    return false;
  }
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
  onEquipAccessory?: (
    accessoryId: string | null,
    slotOverride?: keyof NonNullable<UserProfile['equippedAccessories']>
  ) => void;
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
  onForfeitMatch: (matchId: string) => void;
  onRequestRematch?: (matchId: string) => void;
  onClearMatch: () => void;
  onToast: (msg: string) => void;
  onOpenShop?: (section?: 'sobres' | 'personajes' | 'equipamiento' | 'ofertas') => void;
  kothState?: KothRoomState | null;
  kothLastRoundEnd?: KothRoundEndPayload | null;
  kothUnsupported?: boolean;
  onSyncKothRoom?: (roomId?: string) => boolean;
  onJoinKothRoom?: (roomId?: string) => boolean;
  onLeaveKothRoom?: (roomId?: string) => boolean;
  onSetKothReady?: (ready: boolean, roomId?: string) => boolean;
  onSendKothAction?: (roundId: string, action: KothActionType, roomId?: string) => boolean;
  onForfeitKothRound?: (roundId: string, roomId?: string) => boolean;
  duel3dState?: Duel3DMatchState | null;
  duel3dQueued?: boolean;
  duel3dQueueSize?: number;
  duel3dRoomCode?: string | null;
  onSubscribeDuel3dEvents?: (handlers: {
    onPose?: (p: Duel3DPosePayload) => void;
    onProjectile?: (e: Duel3DProjectileBroadcast) => void;
    onHit?: (e: Duel3DHitEvent) => void;
    onDropSpawned?: (d: Duel3DSkyDrop) => void;
    onDropClaimed?: (e: Duel3DDropClaimedEvent) => void;
  }) => () => void;
  onJoinDuel3dQueue?: (arenaId: Duel3DArenaId, petId?: string | null) => boolean;
  onCreateDuel3dRoom?: (arenaId: Duel3DArenaId, petId?: string | null, fairMode?: boolean) => boolean;
  onJoinDuel3dRoom?: (roomCode: string, petId?: string | null) => boolean;
  onLeaveDuel3d?: () => boolean;
  onSendDuel3dPose?: (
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
  onSendDuel3dAction?: (matchId: string, action: Duel3DActionKind, angle: number) => boolean;
  onReportDuel3dHit?: (matchId: string, action: Duel3DActionKind, projectileId?: string) => boolean;
  onClaimDuel3dDrop?: (matchId: string, dropId: string) => boolean;
  onForfeitDuel3d?: (matchId: string) => boolean;
  onRequestDuel3dRematch?: (matchId: string) => boolean;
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
  onEquipAccessory,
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
  onSendClashSync: _onSendClashSync,
  onForfeitMatch,
  onRequestRematch,
  onClearMatch,
  onToast,
  onOpenShop,
  kothState: _kothState = null,
  kothLastRoundEnd: _kothLastRoundEnd = null,
  kothUnsupported: _kothUnsupported = false,
  onSyncKothRoom: _onSyncKothRoom,
  onJoinKothRoom: _onJoinKothRoom,
  onLeaveKothRoom: _onLeaveKothRoom,
  onSetKothReady: _onSetKothReady,
  onSendKothAction: _onSendKothAction,
  onForfeitKothRound: _onForfeitKothRound,
  duel3dState = null,
  duel3dQueued = false,
  duel3dQueueSize = 0,
  duel3dRoomCode = null,
  onSubscribeDuel3dEvents,
  onJoinDuel3dQueue,
  onCreateDuel3dRoom,
  onJoinDuel3dRoom,
  onLeaveDuel3d,
  onSendDuel3dPose,
  onSendDuel3dAction,
  onReportDuel3dHit,
  onClaimDuel3dDrop,
  onForfeitDuel3d,
  onRequestDuel3dRematch,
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
  const [seasonRefreshKey, setSeasonRefreshKey] = useState(0);
  const [tournament, setTournament] =
    useState<PvpTournamentBracketState | null>(() =>
      loadTournamentBracket(currentUser.username)
    );
  const victoryHandledMatchRef = useRef<string | null>(null);
  const introCryHandledMatchRef = useRef<string | null>(null);
  const firstBloodAnnouncedRef = useRef<string | null>(null);
  const comebackAnnouncedRef = useRef<string | null>(null);
  const playedPvpEventIdsRef = useRef<Set<string>>(new Set());
  const playedEmoteIdsRef = useRef<Set<string>>(new Set());
  const lastClashEndsAtRef = useRef<number | null>(null);
  const [entranceConfig, setEntranceConfig] = useState(() =>
    loadPvpEntranceConfig(currentUser.username)
  );
  const [mixerOpen, setMixerOpen] = useState(false);
  const [announcerCallout, setAnnouncerCallout] = useState<AnnouncerCallout | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    getCombatSoundEnabled()
  );
  const [voicesMuted, setVoicesMuted] = useState<boolean>(() =>
    loadSavedVoicesMuted()
  );
  const emoteBannerTimerRef = useRef<number | null>(null);

  const cleanupTransientClashState = useCallback(() => {
    stopAllCombatAudio();
    stopVoiceEngine();
    stopDynamicBattleMusic();
    setVisibleEmote(null);
    setAnnouncerCallout(null);
    if (emoteBannerTimerRef.current) {
      window.clearTimeout(emoteBannerTimerRef.current);
      emoteBannerTimerRef.current = null;
    }
  }, []);

  useEffect(() => subscribeCombatSound(setSoundEnabled), []);

  useEffect(() => {
    setVoiceEngineEnabled(!voicesMuted && soundEnabled);
  }, [voicesMuted, soundEnabled]);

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
    };
  }, [cleanupTransientClashState]);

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
  const myMaxHp = Math.round(
    185 +
      lv.level * 21 +
      (currentUser.workoutsDone || 0) * 5 +
      Object.keys(currentUser.prs || {}).length * 8
  );
  const myBaseAtk = Math.round(
    22 + lv.level * 4 + Math.min(26, (currentUser.workoutsDone || 0) * 1.4)
  );

  const currentMatch = activeMatch;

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
    lastClashEndsAtRef.current = null;
    if (!activeMatchId) {
      introCryHandledMatchRef.current = null;
      firstBloodAnnouncedRef.current = null;
      comebackAnnouncedRef.current = null;
      cleanupTransientClashState();
      return;
    }
    setEntranceConfig(loadPvpEntranceConfig(currentUser.username));
  }, [activeMatchId, cleanupTransientClashState, currentUser.username]);

  useEffect(() => {
    if (!activeMatchId || !currentMatch || currentMatch.status !== 'active') {
      stopDynamicBattleMusic();
      return;
    }
    const meFighter = currentMatch.players[currentUser.username];
    const rivalKey = currentMatch.playerOrder.find((n) => n !== currentUser.username) || '';
    const rivalFighter = rivalKey ? currentMatch.players[rivalKey] : undefined;
    const myRatio = meFighter && meFighter.maxHp > 0 ? meFighter.hp / meFighter.maxHp : 1;
    const rivalRatio = rivalFighter && rivalFighter.maxHp > 0 ? rivalFighter.hp / rivalFighter.maxHp : 1;
    const phase = currentMatch.clash
      ? 'clash'
      : myRatio <= 0.3 || rivalRatio <= 0.3
      ? 'danger'
      : 'normal';
    startDynamicBattleMusic(phase);
    setDynamicBattleMusicPhase(phase);
  }, [activeMatchId, currentMatch, currentUser.username]);

  useEffect(() => {
    if (!activeMatchId || !currentMatch || currentMatch.status !== 'active') return;
    if (introCryHandledMatchRef.current === activeMatchId) return;
    introCryHandledMatchRef.current = activeMatchId;
    const freshCfg = loadPvpEntranceConfig(currentUser.username);
    setEntranceConfig(freshCfg);
    setAnnouncerCallout(triggerArenaAnnouncer('round_1'));
    if (freshCfg.speakOnStart && !voicesMuted) {
      const myFighter = currentMatch.players[currentUser.username];
      speakCombatPhrase(
        currentUser.username,
        myFighter?.charId || currentUser.charId,
        'battle_start',
        freshCfg.introPhrase
      );
    }
  }, [activeMatchId, currentMatch, currentUser.charId, currentUser.username, voicesMuted]);

  useEffect(() => {
    if (!lastEventId || !lastEvObj || !currentMatch) return;
    setFlashEventId(lastEventId);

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
      } else if (action === 'charge_ki' && lastEvObj.actor !== currentUser.username) {
        playTechniqueCombatSound({
          slot: 'charge',
          skillName: lastEvObj.skillName,
          attacker: attackerActor,
          eventKey: `pvp_ev:${currentMatch.id}:${lastEventId}`,
        });
      }

      if (lastEvObj.skillName && (action === 'special' || action === 'ultimate' || action === 'strike')) {
        if (lastEvObj.damage && lastEvObj.damage > 0 && !lastEvObj.blocked) {
          if (firstBloodAnnouncedRef.current !== currentMatch.id) {
            firstBloodAnnouncedRef.current = currentMatch.id;
            setAnnouncerCallout(triggerArenaAnnouncer('first_blood'));
          } else if (
            comebackAnnouncedRef.current !== currentMatch.id &&
            actorFighter &&
            actorFighter.maxHp > 0 &&
            actorFighter.hp / actorFighter.maxHp <= 0.35 &&
            (lastEvObj.damage >= 35 || lastEvObj.crit)
          ) {
            comebackAnnouncedRef.current = currentMatch.id;
            setAnnouncerCallout(
              triggerArenaAnnouncer('comeback', `¡${lastEvObj.actor} no se rinde!`)
            );
          }
          triggerClashHaptic(lastEvObj.crit || action === 'ultimate' ? 28 : 18);
          if (lastEvObj.crit) {
            speakCombatPhrase(
              lastEvObj.actor || 'fighter',
              actorFighter?.charId,
              'crit'
            );
          }
        }
      }
    }

    const t = window.setTimeout(() => setFlashEventId(null), 700);
    return () => window.clearTimeout(t);
  }, [lastEventId, lastEvObj, currentMatch, currentUser.username]);

  // Play clash onset cue strictly once per clash
  const activeClashEndsAt = currentMatch?.clash?.endsAt || null;
  const activeClashInitiator = currentMatch?.clash?.initiator || null;
  useEffect(() => {
    if (!activeMatchId || !activeClashEndsAt || !activeClashInitiator || !currentMatch) return;
    if (lastClashEndsAtRef.current === activeClashEndsAt) return;
    lastClashEndsAtRef.current = activeClashEndsAt;
    stopVoiceEngine();
    setAnnouncerCallout(triggerArenaAnnouncer('clash'));
    triggerClashHaptic(25);
    const meForClash = currentMatch.players[currentUser.username];
    speakCombatPhrase(currentUser.username, meForClash?.charId, 'clash_start');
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
  }, [activeMatchId, activeClashEndsAt, activeClashInitiator, currentMatch, currentUser.username]);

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

    // Match finished cleanly without stopping victory audio
    stopVoiceEngine();
    stopDynamicBattleMusic();

    const didWin = activeMatchWinner === currentUser.username;
    setAnnouncerCallout(triggerArenaAnnouncer(didWin ? 'ko' : 'defeat'));
    const loggedXp = currentMatch?.xpRewards?.[currentUser.username] ?? 0;
    const loggedCoins = currentMatch?.coinRewards?.[currentUser.username] ?? 0;
    if (activeMatch) {
      const myDealt = activeMatch.damageDealt?.[currentUser.username] ?? 0;
      const updatedHist = appendPvpMatchHistory(
        currentUser.username,
        activeMatch,
        didWin,
        loggedXp,
        loggedCoins
      );
      setMatchHistory(updatedHist);
      recordCharacterMastery(currentUser.username, {
        charId: activeMeCharId,
        won: didWin,
        damageDealt: myDealt,
      });
      recordPvpSeasonDuel(currentUser.username, {
        won: didWin,
        damageDealt: Math.max(
          0,
          Math.round(
            myDealt ||
              (activeMatch.players[
                Object.keys(activeMatch.players).find((k) => k !== currentUser.username) || ''
              ]?.maxHp || 100) -
                (activeMatch.players[
                  Object.keys(activeMatch.players).find((k) => k !== currentUser.username) || ''
                ]?.hp || 0)
          )
        ),
      });
      setSeasonRefreshKey((k) => k + 1);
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
    const rivalConnected =
      rivalStatus !== undefined ? rivalStatus.connected : rivalOnlineInPresence;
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
    const rivalMoveset = rival
      ? getCharacterPhaseMoveset(rival.charId, rival.level, rival.stageName)
      : lobbyMoveset;
    const rivalEnergy = rivalMoveset.energy;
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

    return (
      <div className="flex flex-col gap-3">
        {/* Top Match Header + Audio / Rival Status */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#E62129]">
              {isPublicMatch
                ? 'Arena Pública'
                : 'Duelo Privado / Amistoso (Sin farmeo)'}{' '}
              · Ronda {currentMatch.round}
            </div>
            <h2 className="text-lg sm:text-xl font-black text-[#F1F5F9] truncate">
              {currentUser.username} vs {rivalName}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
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

            <button
              type="button"
              onClick={() => setMixerOpen(true)}
              aria-label="Abrir mezclador de audio"
              title="Mezclador de audio (SFX / Voces / Narrador / Música)"
              className="min-h-[36px] px-2 rounded-xl bg-[#101218] border border-purple-400/40 text-purple-200 hover:border-purple-400 flex items-center justify-center gap-1 text-[11px] font-bold"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mixer</span>
            </button>

            {currentMatch.status === 'active' && (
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
                  onForfeitMatch(currentMatch.id);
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

          <ArenaAnnouncerBanner callout={announcerCallout} />

          {currentMatch.status === 'active' &&
            currentMatch.round === 1 &&
            me && (
              <PvpIntroOverlay
                triggerKey={`live_intro_${currentMatch.id}`}
                username={me.username}
                charId={me.charId}
                stageName={me.stageName}
                level={me.level}
                config={entranceConfig}
                durationMs={3200}
              />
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
                {me && rival && (
                  <AnimeVsBanner
                    triggerKey={`pvp_vs_${currentMatch.id}`}
                    label="PVP ONLINE"
                    left={{
                      charId: me.charId,
                      name: me.username,
                      subtitle: me.stageName,
                      stageName: me.stageName,
                      level: me.level,
                      auraColor: '#FACC15',
                    }}
                    right={{
                      charId: rival.charId,
                      name: rival.username,
                      subtitle: rival.stageName,
                      stageName: rival.stageName,
                      level: rival.level,
                      auraColor: '#E62129',
                    }}
                  />
                )}
                <MangaSpeedLinesOverlay
                  triggerKey={
                    isFlashing &&
                    lastEv &&
                    (lastEv.action === 'special' ||
                      lastEv.action === 'ultimate' ||
                      lastEv.action === 'clash_win')
                      ? `${currentMatch.id}_${lastEv.id || lastEv.action}_${currentMatch.log.length}`
                      : 0
                  }
                  color={lastEv?.action === 'ultimate' ? '#E62129' : '#FACC15'}
                />
                <CharacterAvatar
                  charId={me.charId}
                  stageName={me.stageName}
                  level={me.level}
                  frameId={currentUser.equippedCosmetics?.frameId}
                  size="lg"
                  auraStyle="auto"
                  showContactShadow
                  pose={
                    isFlashing && lastEv?.target === me.username && (lastEv?.damage || 0) > 0
                      ? 'hit'
                      : me.guarding
                      ? 'guard'
                      : isFlashing &&
                        lastEv?.actor === me.username &&
                        (lastEv?.action === 'strike' ||
                          lastEv?.action === 'special' ||
                          lastEv?.action === 'ultimate')
                      ? 'attack'
                      : 'idle'
                  }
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
                  auraStyle="auto"
                  showContactShadow
                  pose={
                    isFlashing && lastEv?.target === rival.username && (lastEv?.damage || 0) > 0
                      ? 'hit'
                      : rival.guarding
                      ? 'guard'
                      : isFlashing &&
                        lastEv?.actor === rival.username &&
                        (lastEv?.action === 'strike' ||
                          lastEv?.action === 'special' ||
                          lastEv?.action === 'ultimate')
                      ? 'attack'
                      : 'idle'
                  }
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
                    onSendClashTap(currentMatch.id);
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
                    disabled={!isMyTurn || !connected}
                    onClick={() => {
                      if (soundEnabled) unlockPvpAudio();
                      onSendAction(currentMatch.id, 'strike');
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
                      onSendAction(currentMatch.id, 'special');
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
                      onSendAction(currentMatch.id, 'guard');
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
                      onSendAction(currentMatch.id, 'ultimate');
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
                    onSendEmote?.(currentMatch.id, em.id);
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
              {iWon && (
                <div className="mt-3">
                  <PvpKoCelebrationBanner
                    winnerName={currentUser.username}
                    config={entranceConfig}
                  />
                </div>
              )}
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

            {rivalRequestedRematch && !iRequestedRematch && (
              <div className="rounded-xl bg-[#FACC15]/12 border border-[#FACC15]/50 px-3 py-2 text-xs font-extrabold text-[#FACC15]">
                🔥 ¡{rivalName} quiere la revancha (amistosa, 0 monedas/XP)!
              </div>
            )}

            {Array.isArray(currentMatch.log) && currentMatch.log.length > 0 && (
              <details className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-3 py-2 text-left">
                <summary className="cursor-pointer text-[11px] font-black uppercase tracking-wider text-slate-200 flex items-center gap-1.5 select-none">
                  <History className="w-3.5 h-3.5 text-[#FACC15]" />
                  Replay · últimos {Math.min(8, currentMatch.log.length)} turnos
                </summary>
                <ol className="mt-2 space-y-1 max-h-40 overflow-y-auto text-[11px] text-slate-300 border-t border-[#151A26] pt-2">
                  {currentMatch.log.slice(0, 8).map((line, i) => (
                    <li
                      key={i}
                      className="rounded-md bg-[#0B0F17] border border-[#182030] px-2 py-1 leading-snug"
                    >
                      {line}
                    </li>
                  ))}
                </ol>
              </details>
            )}

            <PvpPostMatchReactions onSend={(msg) => onToast(msg)} />

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={iRequestedRematch || !connected}
                onClick={() => {
                  stopAllCombatAudio();
                  if (onRequestRematch) {
                    onRequestRematch(currentMatch.id);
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

        <PvpAudioMixerModal
          open={mixerOpen}
          onClose={() => setMixerOpen(false)}
          charId={activeMeCharId}
          charName={getCharacterStage(activeMeCharId, activeMeLevel).char.name}
        />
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

  const hideLobbyChromeForDuel3d = subTab === 'rey' && Boolean(duel3dState);

  return (
    <div className={hideLobbyChromeForDuel3d ? 'flex flex-col gap-2' : 'flex flex-col gap-4'}>
      {!hideLobbyChromeForDuel3d && (
      <>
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

        {/* Audio Controls */}
        <div className="rounded-xl bg-[#07090F] border border-[#1C2232] p-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-black text-[#F1F5F9]">
            🃏 Duelo de Espíritus
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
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
            <button
              type="button"
              onClick={() => setMixerOpen(true)}
              className="min-h-[34px] px-2.5 rounded-lg border border-purple-400/45 bg-[#120D1F] hover:bg-purple-950/50 text-[11px] font-bold text-purple-200 inline-flex items-center gap-1"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Mezclador</span>
            </button>
          </div>
        </div>

        <PhaseMovesetPreview moveset={lobbyMoveset} compact />
      </section>

      {/* PvP Sub-Navigation (Combate, Rey de la Sala, Ranking, Historial, Torneos, Sobres) */}
      <nav
        aria-label="Secciones de Arena PvP"
        className="af-card flex flex-nowrap items-center gap-2 overflow-x-auto no-scrollbar p-1.5 rounded-2xl"
      >
        {(
          [
            { id: 'combate', label: 'Combate', icon: Swords },
            {
              id: 'rey',
              label: 'Duelo 3D 1vs1',
              shortLabel: 'Duelo 3D',
              icon: Flame,
            },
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
            shortLabel?: string;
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
              className="af-tab-btn min-h-[42px] px-3.5 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              {tab.shortLabel ? (
                <>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </>
              ) : (
                <span>{tab.label}</span>
              )}
              {tab.badge && tab.badge > 0 ? (
                <span className="px-1.5 py-0.5 rounded bg-white text-[#E62129] text-[10px] font-black leading-none tabular-nums shrink-0">
                  {tab.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
      </>
      )}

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
          {/* Daily Training Session Bonus */}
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
          <PvpSeasonAndTournamentPanel
            currentUser={currentUser}
            seasonRefreshKey={seasonRefreshKey}
          />
        </>
      )}

      {subTab === 'rey' && (
        <Duel3DArenaSection
          currentUser={currentUser}
          connected={connected}
          onlineCount={onlineUsers.length}
          soundEnabled={soundEnabled}
          duel3dState={duel3dState}
          duel3dQueued={duel3dQueued}
          duel3dQueueSize={duel3dQueueSize}
          duel3dRoomCode={duel3dRoomCode}
          onSubscribeEvents={onSubscribeDuel3dEvents}
          onJoinQueue={onJoinDuel3dQueue}
          onCreateRoom={onCreateDuel3dRoom}
          onJoinRoom={onJoinDuel3dRoom}
          onLeave={onLeaveDuel3d}
          onSendPose={onSendDuel3dPose}
          onSendAction={onSendDuel3dAction}
          onReportHit={onReportDuel3dHit}
          onClaimDrop={onClaimDuel3dDrop}
          onForfeit={onForfeitDuel3d}
          onRequestRematch={onRequestDuel3dRematch}
          onEquipAccessory={onEquipAccessory}
          onEquipPet={onEquipPet}
        />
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
        <div className="flex flex-col gap-4">
          <CharacterMasteryCard
            username={currentUser.username}
            refreshKey={seasonRefreshKey}
            currentCharId={currentUser.charId}
          />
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
        </div>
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

      <PvpAudioMixerModal
        open={mixerOpen}
        onClose={() => setMixerOpen(false)}
        charId={currentUser.charId}
        charName={st.char.name}
      />
    </div>
  );
}
