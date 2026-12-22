import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Flame,
  KeyRound,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  Smartphone,
  Sparkles,
  Swords,
  Trophy,
  Users,
  WifiOff,
  Zap,
} from 'lucide-react';
import type {
  KothActionType,
  KothFighterState,
  KothPhase,
  KothRecentResult,
  KothRoomState,
  KothRoundEndPayload,
  UserProfile,
} from '../types/animefit';
import {
  getActiveCharacterStage,
  getCharacterStage,
  getLevelInfo,
  playTechniqueCombatSound,
  unlockPvpAudio,
} from '../utils/animefit';
import { getCombatAudioContext } from '../utils/combatAudio';
import {
  loadKothRecords,
  recordKothOutcomeForUser,
} from '../utils/appEnhancements';
import { CharacterAvatar } from './CharacterAvatar';
import { AnimeVsBanner, MangaSpeedLinesOverlay } from './AnimeVsBanner';

interface KingOfRoomSectionProps {
  currentUser: UserProfile;
  connected: boolean;
  soundEnabled: boolean;
  kothState: KothRoomState | null;
  kothLastRoundEnd: KothRoundEndPayload | null;
  kothUnsupported: boolean;
  onSyncRoom?: (roomId?: string) => boolean;
  onJoinRoom?: (roomId?: string) => boolean;
  onLeaveRoom?: (roomId?: string) => boolean;
  onSetReady?: (ready: boolean, roomId?: string) => boolean;
  onSendAction?: (roundId: string, action: KothActionType, roomId?: string) => boolean;
  onForfeitRound?: (roundId: string, roomId?: string) => boolean;
}

const KOTH_GLOBAL_ROOM_ID = 'koth_main';
const KOTH_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateKothRoomCode(): string {
  let code = '';
  for (let i = 0; i < 5; i += 1) {
    code += KOTH_CODE_CHARS[Math.floor(Math.random() * KOTH_CODE_CHARS.length)];
  }
  return code;
}

function normalizeKothCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function codeToRoomId(code: string): string {
  const clean = normalizeKothCode(code);
  return clean ? `koth_${clean.toLowerCase()}` : KOTH_GLOBAL_ROOM_ID;
}

function roomIdToCode(roomId: string): string | null {
  if (!roomId || roomId === KOTH_GLOBAL_ROOM_ID) return null;
  return roomId.startsWith('koth_') ? roomId.slice(5).toUpperCase() : roomId.toUpperCase();
}

const ACTION_COOLDOWN_MS: Record<KothActionType, number> = {
  strike: 520,
  guard: 650,
  special: 900,
  charge_ki: 360,
};

const ACTION_STAMINA_COST: Record<KothActionType, number> = {
  strike: 14,
  guard: 8,
  special: 26,
  charge_ki: 0,
};

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getPhaseLabel(phase: KothPhase): string {
  switch (phase) {
    case 'waiting':
      return 'EN ESPERA';
    case 'intro':
      return 'INTRO';
    case 'active':
      return 'EN COMBATE';
    case 'round_end':
      return 'FIN DE RONDA';
    case 'rotate':
      return 'ROTANDO';
    case 'cleanup':
      return 'REINICIANDO';
    default:
      return 'EN ESPERA';
  }
}

type KothFlashKind = 'hit' | 'block' | null;

function playKothSubtleSfx(
  kind: 'hit' | 'special' | 'block' | 'guard'
): void {
  const ctx = getCombatAudioContext();
  if (!ctx || ctx.state !== 'running') return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'block') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(410, now + 0.065);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (kind === 'guard') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(460, now + 0.07);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.085);
    } else if (kind === 'special') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.13);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(64, now + 0.075);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.085);
    }
  } catch {
    // ignore Web Audio transient errors
  }
}

function triggerKothHaptic(
  pattern: number | number[],
  enabled: boolean
): void {
  if (!enabled || typeof navigator === 'undefined') return;
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore unsupported haptic errors
  }
}

interface FighterMeterProps {
  fighter: KothFighterState;
  roleLabel: 'REY' | 'RETADOR';
  isSelf: boolean;
  flashKind: KothFlashKind;
  nowMs: number;
  isActive: boolean;
  stateUpdatedAt: number;
}

function FighterMeterCard({
  fighter,
  roleLabel,
  isSelf,
  flashKind,
  nowMs,
  isActive,
  stateUpdatedAt,
}: FighterMeterProps) {
  const hpPct = Math.max(
    0,
    Math.min(100, Math.round((fighter.hp / Math.max(1, fighter.maxHp)) * 100))
  );
  const kiPct = Math.max(
    0,
    Math.min(100, Math.round((fighter.ki / Math.max(1, fighter.maxKi)) * 100))
  );
  const elapsedSec =
    isActive && nowMs > stateUpdatedAt
      ? Math.min(0.65, (nowMs - stateUpdatedAt) / 1000)
      : 0;
  const smoothStamina = Math.min(
    fighter.maxStamina,
    fighter.stamina + elapsedSec * 14
  );
  const stamPct = Math.max(
    0,
    Math.min(100, Math.round((smoothStamina / Math.max(1, fighter.maxStamina)) * 100))
  );
  const stunned = nowMs < fighter.hitstunUntil;

  return (
    <div
      className={`rounded-xl border p-2.5 transition-all duration-150 ${
        flashKind === 'hit'
          ? 'border-[#EF4444] bg-[#240A0E] scale-[0.985]'
          : flashKind === 'block'
          ? 'border-[#22C55E] bg-[#0B2218] scale-[0.992]'
          : roleLabel === 'REY'
          ? 'border-[#FACC15]/45 bg-[#0C0F18]'
          : 'border-[#1E2638] bg-[#090C14]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <CharacterAvatar
            charId={fighter.charId}
            stageName={fighter.stageName}
            level={fighter.level}
            size="xs"
            auraStyle="auto"
            pose={
              flashKind === 'hit'
                ? 'hit'
                : fighter.guarding
                ? 'guard'
                : 'idle'
            }
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${
                  roleLabel === 'REY'
                    ? 'bg-[#FACC15]/15 text-[#FACC15]'
                    : 'bg-[#E62129]/20 text-[#FCA5A5]'
                }`}
              >
                {roleLabel}
              </span>
              {fighter.guarding && (
                <span className="text-[9px] font-black uppercase text-[#22C55E]">
                  GUARDIA
                </span>
              )}
              {stunned && (
                <span className="text-[9px] font-black uppercase text-[#FB923C]">
                  ATURDIDO
                </span>
              )}
            </div>
            <div className="text-xs font-black text-[#F1F5F9] truncate mt-0.5">
              {fighter.username}
              {isSelf ? ' (Tú)' : ''}
            </div>
          </div>
        </div>
        <div className="text-[11px] font-black text-[#F1F5F9] tabular-nums shrink-0">
          {fighter.hp}/{fighter.maxHp}
        </div>
      </div>

      {/* Three strictly separated bars: HP, KI, STAMINA */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span className="w-8 text-[9px] font-black uppercase text-[#94A3B8]">
            HP
          </span>
          <div className="flex-1 h-2.5 rounded-full bg-[#05070B] overflow-hidden border border-[#1B2232]">
            <div
              className={`h-full transition-all duration-150 ${
                isSelf ? 'bg-[#22C55E]' : 'bg-[#EF4444]'
              }`}
              style={{ width: `${hpPct}%` }}
            />
          </div>
          <span className="w-8 text-right text-[9px] font-black tabular-nums text-[#E2E8F0]">
            {hpPct}%
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-8 text-[9px] font-black uppercase text-[#38BDF8]">
            KI
          </span>
          <div className="flex-1 h-2 rounded-full bg-[#05070B] overflow-hidden border border-[#142538]">
            <div
              className="h-full bg-[#38BDF8] transition-all duration-150"
              style={{ width: `${kiPct}%` }}
            />
          </div>
          <span className="w-8 text-right text-[9px] font-black tabular-nums text-[#7DD3FC]">
            {kiPct}%
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-8 text-[9px] font-black uppercase text-[#FBBF24]">
            EN
          </span>
          <div className="flex-1 h-2 rounded-full bg-[#05070B] overflow-hidden border border-[#2B2414]">
            <div
              className="h-full bg-[#F59E0B] transition-all duration-150"
              style={{ width: `${stamPct}%` }}
            />
          </div>
          <span className="w-8 text-right text-[9px] font-black tabular-nums text-[#FDE68A]">
            {stamPct}%
          </span>
        </div>
      </div>
    </div>
  );
}

export function KingOfRoomSection({
  currentUser,
  connected,
  soundEnabled,
  kothState,
  kothLastRoundEnd,
  kothUnsupported,
  onSyncRoom,
  onJoinRoom,
  onLeaveRoom,
  onSetReady,
  onSendAction,
  onForfeitRound,
}: KingOfRoomSectionProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeRoomId, setActiveRoomId] = useState<string>(KOTH_GLOBAL_ROOM_ID);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [codeCopied, setCodeCopied] = useState(false);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [hitFlash, setHitFlash] = useState<{
    username: string;
    kind: Exclude<KothFlashKind, null>;
  } | null>(null);
  const [localCooldowns, setLocalCooldowns] = useState<
    Record<KothActionType, number>
  >({
    strike: 0,
    guard: 0,
    special: 0,
    charge_ki: 0,
  });

  const isDevMode = Boolean(import.meta.env.DEV);
  const [devBotToggle, setDevBotToggle] = useState(false);
  const [devPreviewState, setDevPreviewState] = useState<KothRoomState | null>(
    null
  );
  const devTimersRef = useRef<number[]>([]);
  const devBotAiRef = useRef<number | null>(null);
  const devRoundNumRef = useRef<number>(0);

  const activeInputRef = useRef<boolean>(false);
  const hitFlashTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const lastEventIdRef = useRef<string | null>(null);
  const lastRoundIdRef = useRef<string | null>(null);
  const syncedRoomRef = useRef<string | null>(null);

  const clearDevBotTimers = useCallback(() => {
    for (const id of devTimersRef.current) {
      window.clearTimeout(id);
    }
    devTimersRef.current = [];
    if (devBotAiRef.current !== null) {
      window.clearInterval(devBotAiRef.current);
      devBotAiRef.current = null;
    }
  }, []);

  const clearTransientCombatEffects = useCallback(() => {
    activeInputRef.current = false;
    setHitFlash(null);
    if (hitFlashTimerRef.current !== null) {
      window.clearTimeout(hitFlashTimerRef.current);
      hitFlashTimerRef.current = null;
    }
    setLocalCooldowns({
      strike: 0,
      guard: 0,
      special: 0,
      charge_ki: 0,
    });
  }, []);

  // Sync room state when entering the section, changing roomId, or when WS reconnects
  useEffect(() => {
    if (!connected) {
      syncedRoomRef.current = null;
      return;
    }
    if (syncedRoomRef.current !== activeRoomId) {
      syncedRoomRef.current = activeRoomId;
      onSyncRoom?.(activeRoomId);
    }
  }, [connected, activeRoomId, onSyncRoom]);

  const scopedKothState: KothRoomState | null =
    kothState && kothState.roomId === activeRoomId ? kothState : null;
  const effectiveState: KothRoomState | null =
    isDevMode && devBotToggle && devPreviewState ? devPreviewState : scopedKothState;

  // Cancel dev preview immediately if a second real player joins the server room or toggle is turned off
  const serverMemberCount = Object.keys(scopedKothState?.members ?? {}).length;
  useEffect(() => {
    if (!isDevMode) return;
    if (!devBotToggle || serverMemberCount >= 2) {
      clearDevBotTimers();
      setDevPreviewState(null);
      if (serverMemberCount >= 2 && devBotToggle) {
        setDevBotToggle(false);
      }
    }
  }, [isDevMode, devBotToggle, serverMemberCount, clearDevBotTimers]);

  // Reset transient timers/effects/inputs whenever round or phase changes to non-active
  const roundId = effectiveState?.round?.roundId ?? null;
  const phase: KothPhase = effectiveState?.phase ?? 'waiting';
  useEffect(() => {
    if (lastRoundIdRef.current !== roundId) {
      lastRoundIdRef.current = roundId;
      lastEventIdRef.current = null;
      clearTransientCombatEffects();
    }
    if (phase === 'round_end' || phase === 'rotate' || phase === 'cleanup' || phase === 'waiting') {
      clearTransientCombatEffects();
    }
  }, [roundId, phase, clearTransientCombatEffects]);

  // Strict cleanup on unmount (no dangling timers or inputs)
  useEffect(() => {
    return () => {
      clearTransientCombatEffects();
      clearDevBotTimers();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, [clearTransientCombatEffects, clearDevBotTimers]);

  // Lightweight UI clock tick (100ms in active combat for smooth stamina interpolation)
  useEffect(() => {
    if (phase !== 'intro' && phase !== 'active' && phase !== 'round_end' && phase !== 'rotate') {
      return;
    }
    const intervalMs = phase === 'active' ? 100 : 180;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [phase]);

  // Trigger clean hit/block flash + subtle SFX + haptic feedback once per new round event
  const lastEvent = effectiveState?.round?.lastEvent ?? null;
  useEffect(() => {
    if (!lastEvent || !lastEvent.id) return;
    if (lastEventIdRef.current === lastEvent.id) return;
    lastEventIdRef.current = lastEvent.id;

    const lowerSelfName = currentUser.username.toLowerCase();
    const isSelfActor = lastEvent.actor.toLowerCase() === lowerSelfName;
    const isSelfTarget = Boolean(
      lastEvent.target && lastEvent.target.toLowerCase() === lowerSelfName
    );
    const isParticipant = isSelfActor || isSelfTarget;

    if (lastEvent.target && (lastEvent.action === 'strike' || lastEvent.action === 'special')) {
      const blocked = Boolean(lastEvent.blocked);
      setHitFlash({
        username: lastEvent.target,
        kind: blocked ? 'block' : 'hit',
      });
      if (hitFlashTimerRef.current !== null) {
        window.clearTimeout(hitFlashTimerRef.current);
      }
      hitFlashTimerRef.current = window.setTimeout(() => {
        setHitFlash(null);
        hitFlashTimerRef.current = null;
      }, blocked ? 200 : 220);

      if (soundEnabled) {
        playKothSubtleSfx(
          blocked ? 'block' : lastEvent.action === 'special' ? 'special' : 'hit'
        );
        playTechniqueCombatSound({
          slot: lastEvent.action === 'special' ? 'special' : 'physical',
          isBlocked: blocked,
          eventKey: `koth:${lastEvent.id}`,
        });
      }

      if (isParticipant) {
        if (blocked) {
          triggerKothHaptic([10, 26, 10], hapticsEnabled);
        } else if (lastEvent.action === 'special') {
          triggerKothHaptic(isSelfTarget ? 34 : 24, hapticsEnabled);
        } else {
          triggerKothHaptic(isSelfTarget ? 20 : 14, hapticsEnabled);
        }
      }
    } else if (lastEvent.action === 'guard') {
      if (soundEnabled) {
        playKothSubtleSfx('guard');
        playTechniqueCombatSound({
          slot: 'guard',
          eventKey: `koth:${lastEvent.id}`,
        });
      }
      if (isSelfActor) {
        triggerKothHaptic(10, hapticsEnabled);
      }
    } else if (lastEvent.action === 'charge_ki') {
      if (soundEnabled) {
        playTechniqueCombatSound({
          slot: 'charge',
          eventKey: `koth:${lastEvent.id}`,
        });
      }
      if (isSelfActor) {
        triggerKothHaptic(8, hapticsEnabled);
      }
    }
  }, [lastEvent, soundEnabled, hapticsEnabled, currentUser.username]);

  const userLv = useMemo(() => getLevelInfo(currentUser.xp || 0), [currentUser.xp]);
  const userStage = useMemo(() => getActiveCharacterStage(currentUser), [currentUser]);

  const capacity = effectiveState?.capacity ?? 8;
  const membersMap = effectiveState?.members ?? {};
  const memberCount = Object.keys(membersMap).length;
  const lowerSelf = currentUser.username.toLowerCase();
  const kingName = effectiveState?.king ?? null;
  const kingMemberKey = kingName
    ? Object.keys(membersMap).find((k) => k.toLowerCase() === kingName.toLowerCase()) || null
    : null;
  const kingMember = kingMemberKey ? membersMap[kingMemberKey] ?? null : null;
  const kingStreak = effectiveState?.kingStreak ?? 0;
  const queue = effectiveState?.queue ?? [];
  const myMemberKey =
    Object.keys(membersMap).find((k) => k.toLowerCase() === lowerSelf) || null;
  const myMember = myMemberKey ? membersMap[myMemberKey] ?? null : null;
  const myQueuePos = queue.findIndex((u) => u.toLowerCase() === lowerSelf);
  const isKing = Boolean(kingName && kingName.toLowerCase() === lowerSelf);
  const isInKothRoom = Boolean(myMember) || isKing || myQueuePos >= 0;
  const isFirstChallenger = myQueuePos === 0;
  const isDevPreviewActive = Boolean(isDevMode && devBotToggle && devPreviewState);
  const activeRound = effectiveState?.round ?? null;
  const isFightingNow = Boolean(
    activeRound &&
      (activeRound.king.toLowerCase() === lowerSelf ||
        activeRound.challenger.toLowerCase() === lowerSelf)
  );
  const myFighter =
    activeRound && isFightingNow
      ? activeRound.fighters[currentUser.username] ??
        Object.values(activeRound.fighters).find(
          (f) => f.username.toLowerCase() === lowerSelf
        ) ??
        null
      : null;

  const showDuelView = Boolean(
    activeRound &&
      (phase === 'intro' ||
        phase === 'active' ||
        phase === 'round_end' ||
        phase === 'rotate')
  );

  const needsMorePlayers = !isDevPreviewActive && serverMemberCount < 2;
  const activeRoomCode = roomIdToCode(activeRoomId);
  const bestStreak = effectiveState?.bestStreak ?? null;
  const recentResults: KothRecentResult[] = Array.isArray(effectiveState?.recentResults)
    ? effectiveState.recentResults.slice(0, 3)
    : [];

  const [kothRecords, setKothRecords] = useState(() =>
    loadKothRecords(currentUser.username)
  );
  useEffect(() => {
    setKothRecords(loadKothRecords(currentUser.username));
  }, [currentUser.username]);
  useEffect(() => {
    const list = Array.isArray(effectiveState?.recentResults)
      ? effectiveState.recentResults
      : [];
    if (list.length === 0) return;
    let latest = loadKothRecords(currentUser.username);
    for (const r of list) {
      latest = recordKothOutcomeForUser(currentUser.username, {
        roundId: r.roundId,
        winner: r.winner,
        loser: r.loser,
        kingWon: Boolean(r.kingWon),
        streakAfter: Number(r.streakAfter) || 1,
      });
    }
    setKothRecords(latest);
  }, [currentUser.username, effectiveState?.recentResults]);
  useEffect(() => {
    if (!kothLastRoundEnd || !kothLastRoundEnd.roundId) return;
    const latest = recordKothOutcomeForUser(currentUser.username, {
      roundId: kothLastRoundEnd.roundId,
      winner: kothLastRoundEnd.winner,
      loser: kothLastRoundEnd.loser,
      kingWon: Boolean(
        kothLastRoundEnd.king && kothLastRoundEnd.king === kothLastRoundEnd.winner
      ),
      streakAfter: Number(kothLastRoundEnd.kingStreak) || 1,
    });
    setKothRecords(latest);
  }, [currentUser.username, kothLastRoundEnd]);

  const switchRoom = useCallback(
    (nextRoomId: string) => {
      if (!nextRoomId || nextRoomId === activeRoomId) return;
      clearTransientCombatEffects();
      clearDevBotTimers();
      setDevPreviewState(null);
      setDevBotToggle(false);
      setCodeCopied(false);
      if (isInKothRoom && !isDevPreviewActive) {
        onLeaveRoom?.(activeRoomId);
      }
      syncedRoomRef.current = nextRoomId;
      setActiveRoomId(nextRoomId);
      if (connected) {
        onSyncRoom?.(nextRoomId);
      }
    },
    [
      activeRoomId,
      clearTransientCombatEffects,
      clearDevBotTimers,
      isInKothRoom,
      isDevPreviewActive,
      onLeaveRoom,
      onSyncRoom,
      connected,
    ]
  );

  const handleCreatePrivateRoom = () => {
    const code = generateKothRoomCode();
    setJoinCodeInput(code);
    switchRoom(codeToRoomId(code));
  };

  const handleJoinPrivateRoom = () => {
    const clean = normalizeKothCode(joinCodeInput);
    if (clean.length < 2) return;
    setJoinCodeInput(clean);
    switchRoom(codeToRoomId(clean));
  };

  const handleCopyRoomCode = async () => {
    if (!activeRoomCode) return;
    try {
      await navigator.clipboard.writeText(activeRoomCode);
      setCodeCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCodeCopied(false);
        copyTimerRef.current = null;
      }, 1800);
    } catch {
      // ignore clipboard errors inside restricted frames
    }
  };

  const finishDevRound = useCallback(
    (winner: string, loser: string, reason: string) => {
      clearDevBotTimers();
      setDevPreviewState((prev) => {
        if (!prev || !prev.round) return prev;
        if (prev.phase !== 'active' && prev.phase !== 'intro') return prev;
        const kingWon = winner === prev.round.king;
        const nextStreak = kingWon ? prev.kingStreak + 1 : 1;
        const nextBest =
          !prev.bestStreak || nextStreak > prev.bestStreak.streak
            ? { username: winner, streak: nextStreak }
            : prev.bestStreak;
        const prevRecent = Array.isArray(prev.recentResults) ? prev.recentResults : [];
        const nextRecent: KothRecentResult[] = [
          {
            roundId: prev.round.roundId,
            winner,
            loser,
            kingWon,
            streakAfter: nextStreak,
            ts: Date.now(),
          },
          ...prevRecent,
        ].slice(0, 3);
        return {
          ...prev,
          phase: 'round_end',
          phaseEndsAt: Date.now() + 1500,
          bestStreak: nextBest,
          recentResults: nextRecent,
          lastNotice: reason,
          round: {
            ...prev.round,
            winner,
            loser,
            reason,
            kingStreakAfter: nextStreak,
          },
          updatedAt: Date.now(),
        };
      });

      const rotTimer = window.setTimeout(() => {
        setDevPreviewState((prev) => {
          if (!prev || !prev.round) return prev;
          const outcomeWinner = prev.round.winner || winner;
          const outcomeLoser = prev.round.loser || loser;
          const kingWon = outcomeWinner === prev.round.king;
          const nextStreak = kingWon ? prev.kingStreak + 1 : 1;
          return {
            ...prev,
            phase: 'rotate',
            phaseEndsAt: Date.now() + 350,
            king: outcomeWinner,
            kingStreak: nextStreak,
            queue: [outcomeLoser],
            members: {
              ...prev.members,
              [outcomeWinner]: { ...prev.members[outcomeWinner], ready: true },
              [outcomeLoser]: { ...prev.members[outcomeLoser], ready: true },
            },
            updatedAt: Date.now(),
          };
        });

        const cleanTimer = window.setTimeout(() => {
          setDevPreviewState((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              phase: 'waiting',
              phaseEndsAt: null,
              round: null,
              lastNotice: `Prueba completada · Rey actual: ${prev.king} (x${prev.kingStreak})`,
              updatedAt: Date.now(),
            };
          });
        }, 380);
        devTimersRef.current.push(cleanTimer);
      }, 1500);
      devTimersRef.current.push(rotTimer);
    },
    [clearDevBotTimers]
  );

  const startDevBotRound = useCallback(() => {
    if (!isDevMode || !devBotToggle) return;
    clearDevBotTimers();
    const botName = 'Bot_Prueba';
    devRoundNumRef.current += 1;
    const rn = devRoundNumRef.current;
    const now = Date.now();
    const roundIdLocal = `dev_koth_${rn}_${now}`;
    const meFighter: KothFighterState = {
      username: currentUser.username,
      charId: currentUser.charId,
      stageName: userStage.stageName,
      level: userLv.level,
      hp: 160,
      maxHp: 160,
      ki: 0,
      maxKi: 100,
      stamina: 100,
      maxStamina: 100,
      baseAtk: 28,
      guarding: false,
      hitstunUntil: 0,
    };
    const botFighter: KothFighterState = {
      username: botName,
      charId: 'vegeta',
      stageName: 'Bot Sparring',
      level: userLv.level,
      hp: 120,
      maxHp: 120,
      ki: 0,
      maxKi: 100,
      stamina: 100,
      maxStamina: 100,
      baseAtk: 18,
      guarding: false,
      hitstunUntil: 0,
    };
    const prevKing = devPreviewState?.king ?? currentUser.username;
    const prevStreak = devPreviewState?.kingStreak ?? 0;
    const kingNameLocal = prevKing === botName ? botName : currentUser.username;
    const chalNameLocal = kingNameLocal === botName ? currentUser.username : botName;
    const fighters: Record<string, KothFighterState> = {
      [currentUser.username]: meFighter,
      [botName]: botFighter,
    };
    setDevPreviewState({
      roomId: 'koth_dev_preview',
      capacity: 8,
      phase: 'intro',
      phaseEndsAt: now + 900,
      king: kingNameLocal,
      kingStreak: prevStreak,
      queue: [chalNameLocal],
      members: {
        [currentUser.username]: {
          username: currentUser.username,
          charId: currentUser.charId,
          stageName: userStage.stageName,
          level: userLv.level,
          ready: true,
          connected: true,
        },
        [botName]: {
          username: botName,
          charId: 'vegeta',
          stageName: 'Bot Sparring',
          level: userLv.level,
          ready: true,
          connected: true,
        },
      },
      round: {
        roundId: roundIdLocal,
        roundNumber: rn,
        king: kingNameLocal,
        challenger: chalNameLocal,
        startedAt: now + 900,
        endsAt: now + 900 + 30_000,
        durationMs: 30_000,
        fighters,
        lastEvent: null,
        winner: null,
        loser: null,
        reason: null,
        kingStreakAfter: prevStreak,
      },
      lastNotice: `[DEV] ${kingNameLocal} vs ${chalNameLocal}`,
      bestStreak: devPreviewState?.bestStreak ?? null,
      recentResults: devPreviewState?.recentResults ?? [],
      updatedAt: now,
    });

    const tIntro = window.setTimeout(() => {
      setDevPreviewState((prev) =>
        prev && prev.round?.roundId === roundIdLocal
          ? {
              ...prev,
              phase: 'active',
              phaseEndsAt: Date.now() + 30_000,
              round: {
                ...prev.round,
                startedAt: Date.now(),
                endsAt: Date.now() + 30_000,
              },
              lastNotice: '[DEV] ¡A pelear!',
              updatedAt: Date.now(),
            }
          : prev
      );

      devBotAiRef.current = window.setInterval(() => {
        setDevPreviewState((prev) => {
          if (!prev || prev.phase !== 'active' || !prev.round) return prev;
          const bf = prev.round.fighters[botName];
          const mf = prev.round.fighters[currentUser.username];
          if (!bf || !mf) return prev;
          const tickNow = Date.now();
          const nextBot = {
            ...bf,
            stamina: Math.min(100, bf.stamina + 12),
          };
          const nextMe = {
            ...mf,
            stamina: Math.min(100, mf.stamina + 12),
          };
          const roll = Math.random();
          if (
            !nextBot.guarding &&
            nextBot.stamina >= 8 &&
            tickNow >= nextBot.hitstunUntil &&
            roll < 0.28
          ) {
            nextBot.stamina -= 8;
            nextBot.guarding = true;
            return {
              ...prev,
              updatedAt: tickNow,
              round: {
                ...prev.round,
                fighters: {
                  ...prev.round.fighters,
                  [botName]: nextBot,
                  [currentUser.username]: nextMe,
                },
                lastEvent: {
                  id: `dev_ev_${tickNow}`,
                  actor: botName,
                  action: 'guard',
                  label: `🛡️ ${botName} levantó guardia`,
                },
              },
            };
          }
          if (roll >= 0.28 && roll < 0.68 && nextBot.stamina >= 14 && tickNow >= nextBot.hitstunUntil) {
            nextBot.stamina -= 14;
            nextBot.guarding = false;
            const blocked = nextMe.guarding;
            const dmg = Math.max(4, Math.round(nextBot.baseAtk * (blocked ? 0.35 : 0.6)));
            nextMe.hp = Math.max(0, nextMe.hp - dmg);
            nextMe.guarding = false;
            const ev = {
              id: `dev_ev_${tickNow}`,
              actor: botName,
              target: currentUser.username,
              action: 'strike' as const,
              damage: dmg,
              blocked,
              label: blocked
                ? `🛡️ ¡Bloqueaste a ${botName}! (-${dmg} HP)`
                : `🤖 ${botName}: -${dmg} HP`,
            };
            if (nextMe.hp <= 0) {
              window.setTimeout(
                () =>
                  finishDevRound(
                    botName,
                    currentUser.username,
                    `[DEV] ${botName} ganó la prueba`
                  ),
                0
              );
            }
            return {
              ...prev,
              updatedAt: tickNow,
              round: {
                ...prev.round,
                fighters: {
                  ...prev.round.fighters,
                  [botName]: nextBot,
                  [currentUser.username]: nextMe,
                },
                lastEvent: ev,
              },
            };
          }
          return {
            ...prev,
            updatedAt: tickNow,
            round: {
              ...prev.round,
              fighters: {
                ...prev.round.fighters,
                [botName]: nextBot,
                [currentUser.username]: nextMe,
              },
            },
          };
        });
      }, 900);
    }, 900);
    devTimersRef.current.push(tIntro);
  }, [isDevMode, devBotToggle, clearDevBotTimers, currentUser.username, currentUser.charId, userStage.stageName, userLv.level, devPreviewState?.king, devPreviewState?.kingStreak, devPreviewState?.bestStreak, devPreviewState?.recentResults, finishDevRound]);

  const clockMsLeft =
    activeRound && phase === 'active'
      ? Math.max(0, activeRound.endsAt - nowMs)
      : effectiveState?.phaseEndsAt
      ? Math.max(0, effectiveState.phaseEndsAt - nowMs)
      : activeRound?.durationMs ?? 45_000;

  const triggerAction = (action: KothActionType) => {
    if (phase !== 'active' || !activeRound || !myFighter) return;
    const t = Date.now();
    if (t < myFighter.hitstunUntil) return;
    if (t < (localCooldowns[action] || 0)) return;
    if (myFighter.stamina < ACTION_STAMINA_COST[action]) return;
    if (action === 'special' && myFighter.ki < 40) return;

    if (isDevPreviewActive) {
      if (soundEnabled) unlockPvpAudio();
      setLocalCooldowns((prev) => ({
        ...prev,
        [action]: t + ACTION_COOLDOWN_MS[action],
      }));
      setDevPreviewState((prev) => {
        if (!prev || prev.phase !== 'active' || !prev.round) return prev;
        const botName = 'Bot_Prueba';
        const mf = prev.round.fighters[currentUser.username];
        const bf = prev.round.fighters[botName];
        if (!mf || !bf) return prev;
        const nextMe = { ...mf, stamina: Math.max(0, mf.stamina - ACTION_STAMINA_COST[action]) };
        const nextBot = { ...bf };
        if (action === 'charge_ki') {
          nextMe.ki = Math.min(100, nextMe.ki + 18);
          nextMe.stamina = Math.min(100, nextMe.stamina + 6);
          return {
            ...prev,
            round: {
              ...prev.round,
              fighters: { [currentUser.username]: nextMe, [botName]: nextBot },
              lastEvent: { id: `dev_${t}`, actor: currentUser.username, action, label: `⚡ Cargas KI (${nextMe.ki}%)` },
            },
          };
        }
        if (action === 'guard') {
          nextMe.guarding = true;
          nextMe.hp = Math.min(nextMe.maxHp, nextMe.hp + 6);
          nextMe.ki = Math.min(100, nextMe.ki + 10);
          return {
            ...prev,
            round: {
              ...prev.round,
              fighters: { [currentUser.username]: nextMe, [botName]: nextBot },
              lastEvent: { id: `dev_${t}`, actor: currentUser.username, action, label: '🛡️ En guardia (+6 HP)' },
            },
          };
        }
        nextMe.guarding = false;
        const blocked = nextBot.guarding;
        const baseDmg = action === 'special' ? 42 : 24;
        const dmg = blocked
          ? Math.max(5, Math.round(baseDmg * (action === 'special' ? 0.55 : 0.35)))
          : baseDmg;
        if (action === 'special') nextMe.ki = Math.max(0, nextMe.ki - 40);
        else nextMe.ki = Math.min(100, nextMe.ki + 14);
        nextBot.guarding = false;
        nextBot.hp = Math.max(0, nextBot.hp - dmg);
        nextBot.hitstunUntil = t + (blocked ? 120 : action === 'special' ? 420 : 250);
        if (nextBot.hp <= 0) {
          window.setTimeout(
            () => finishDevRound(currentUser.username, botName, `[DEV] ¡KO! Gana ${currentUser.username}`),
            0
          );
        }
        return {
          ...prev,
          updatedAt: t,
          round: {
            ...prev.round,
            fighters: { [currentUser.username]: nextMe, [botName]: nextBot },
            lastEvent: {
              id: `dev_${t}`,
              actor: currentUser.username,
              target: botName,
              action,
              damage: dmg,
              blocked,
              label: blocked
                ? `🛡️ ${botName} bloqueó (-${dmg} HP)`
                : action === 'special'
                ? `✨ Técnica: -${dmg} HP`
                : `👊 Golpe: -${dmg} HP`,
            },
          },
        };
      });
      return;
    }

    if (!connected || !onSendAction) return;
    activeInputRef.current = true;
    if (soundEnabled) unlockPvpAudio();
    const sent = onSendAction(activeRound.roundId, action, activeRoomId);
    if (sent) {
      setLocalCooldowns((prev) => ({
        ...prev,
        [action]: t + ACTION_COOLDOWN_MS[action],
      }));
    }
    activeInputRef.current = false;
  };

  return (
    <div className="mx-auto w-full max-w-[460px] flex flex-col gap-3">
      {/* Header: Title + Haptics Toggle + Room Capacity */}
      <section className="rounded-2xl bg-[#090C14] border border-[#1E2534] p-3.5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Crown className="w-5 h-5 text-[#FACC15] shrink-0" />
            <h2 className="text-base font-black tracking-wide text-[#F1F5F9] truncate">
              REY DE LA SALA
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setHapticsEnabled((prev) => !prev)}
              aria-pressed={hapticsEnabled}
              title={hapticsEnabled ? 'Desactivar vibración' : 'Activar vibración'}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-black transition-colors ${
                hapticsEnabled
                  ? 'bg-[#0D1E18] border-[#22C55E]/45 text-[#4ADE80]'
                  : 'bg-[#0D1018] border-[#242B3D] text-[#64748B]'
              }`}
            >
              <Smartphone className="w-3 h-3" />
              <span className="hidden xs:inline">Vib</span>
            </button>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#05070B] border border-[#1E2534] text-xs font-black text-[#F1F5F9] tabular-nums">
              <Users className="w-3.5 h-3.5 text-[#FACC15]" />
              <span>
                {memberCount}/{capacity}
              </span>
            </div>
          </div>
        </div>

        {/* Private room switcher */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => switchRoom(KOTH_GLOBAL_ROOM_ID)}
            className={`min-h-[30px] px-2.5 rounded-lg border text-[10px] font-black transition-colors ${
              activeRoomId === KOTH_GLOBAL_ROOM_ID
                ? 'bg-[#FACC15]/15 border-[#FACC15]/55 text-[#FACC15]'
                : 'bg-[#05070B] border-[#1E2534] text-[#94A3B8]'
            }`}
          >
            Global
          </button>
          <button
            type="button"
            onClick={handleCreatePrivateRoom}
            className="min-h-[30px] px-2.5 rounded-lg bg-[#0B1220] border border-[#2A3752] text-[10px] font-black text-[#93C5FD] inline-flex items-center gap-1"
          >
            <Plus className="w-3 h-3" />
            Crear sala
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleJoinPrivateRoom();
            }}
            className="flex items-center gap-1 flex-1 min-w-[135px]"
          >
            <div className="relative flex-1 min-w-0">
              <KeyRound className="w-3 h-3 text-[#64748B] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(normalizeKothCode(e.target.value))}
                placeholder="Código"
                maxLength={8}
                aria-label="Código de sala privada"
                className="w-full min-h-[30px] pl-6 pr-2 rounded-lg bg-[#05070B] border border-[#1E2534] text-[11px] font-black tracking-wider text-[#F1F5F9] placeholder:text-[#475569] uppercase focus:outline-none focus:border-[#FACC15]/50"
              />
            </div>
            <button
              type="submit"
              disabled={normalizeKothCode(joinCodeInput).length < 2}
              className="min-h-[30px] px-2.5 rounded-lg bg-[#161B28] border border-[#2A3348] text-[10px] font-black text-[#E2E8F0] disabled:opacity-40"
            >
              Entrar
            </button>
          </form>
        </div>

        {activeRoomCode && (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#0D1322] border border-[#38BDF8]/35 px-2.5 py-1.5 text-[11px]">
            <span className="font-bold text-[#BAE6FD] truncate">
              Sala privada:{' '}
              <strong className="font-black tracking-widest text-[#F1F5F9]">
                {activeRoomCode}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => void handleCopyRoomCode()}
              className="min-h-[26px] px-2 rounded-md bg-[#38BDF8]/15 border border-[#38BDF8]/45 text-[10px] font-black text-[#7DD3FC] inline-flex items-center gap-1 shrink-0"
            >
              {codeCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{codeCopied ? '¡Copiado!' : 'Copiar'}</span>
            </button>
          </div>
        )}

        {/* Single-line rule strip (never blocks the queue) */}
        <p className="text-[11px] font-semibold text-[#94A3B8] truncate">
          Gana el Rey: suma racha (+1) · Gana el Retador: toma la corona y el Rey pasa al final.
        </p>

        {!connected && (
          <div className="flex items-center gap-2 rounded-lg bg-[#FACC15]/10 border border-[#FACC15]/35 px-2.5 py-1.5 text-[11px] font-bold text-[#FACC15]">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Reconectando con /ws/pvp...</span>
          </div>
        )}

        {connected && kothUnsupported && !scopedKothState && !isDevPreviewActive && (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#16100A] border border-amber-500/40 px-2.5 py-2 text-[11px] text-amber-200">
            <span className="font-semibold">
              El servidor actual aún no respondió al evento de Rey de la Sala.
            </span>
            <button
              type="button"
              onClick={() => onSyncRoom?.(activeRoomId)}
              className="min-h-[30px] px-2 rounded-md bg-amber-500/20 border border-amber-400/50 text-[10px] font-black text-amber-200 inline-flex items-center gap-1 shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              Reintentar
            </button>
          </div>
        )}

        {needsMorePlayers && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0D1322] border border-[#243049] px-2.5 py-1.5 text-[11px]">
            <span className="font-bold text-[#93C5FD]">
              ⏳ Esperando rival (mínimo 2 jugadores)
            </span>
            {isDevMode && (
              <div className="flex items-center gap-2 shrink-0">
                <label className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#94A3B8] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={devBotToggle}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setDevBotToggle(next);
                      if (!next) {
                        clearDevBotTimers();
                        setDevPreviewState(null);
                      }
                    }}
                    className="accent-[#FACC15]"
                  />
                  <span>Bot prueba</span>
                </label>
                {devBotToggle && (
                  <button
                    type="button"
                    onClick={startDevBotRound}
                    className="min-h-[26px] px-2 rounded-md bg-[#FACC15]/15 border border-[#FACC15]/50 text-[10px] font-black text-[#FACC15]"
                  >
                    Simular retador
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Active Lightweight Duel View (REY vs RETADOR) */}
      {showDuelView && activeRound && (
        <section className="rounded-2xl bg-[#07090F] border border-[#E62129]/45 p-3 flex flex-col gap-2.5">
          {phase === 'intro' &&
            activeRound.fighters[activeRound.king] &&
            activeRound.fighters[activeRound.challenger] && (
              <AnimeVsBanner
                triggerKey={`koth_vs_${activeRound.roundId}`}
                label={`REY DE LA SALA · R${activeRound.roundNumber}`}
                durationMs={1400}
                left={{
                  charId: activeRound.fighters[activeRound.king].charId,
                  name: activeRound.king,
                  subtitle: 'REY',
                  stageName: activeRound.fighters[activeRound.king].stageName,
                  level: activeRound.fighters[activeRound.king].level,
                  auraColor: '#FACC15',
                }}
                right={{
                  charId: activeRound.fighters[activeRound.challenger].charId,
                  name: activeRound.challenger,
                  subtitle: 'RETADOR',
                  stageName: activeRound.fighters[activeRound.challenger].stageName,
                  level: activeRound.fighters[activeRound.challenger].level,
                  auraColor: '#E62129',
                }}
              />
            )}
          <MangaSpeedLinesOverlay
            triggerKey={
              lastEvent && lastEvent.action === 'special'
                ? `koth_sp_${lastEvent.id}`
                : 0
            }
            color="#FACC15"
            durationMs={400}
          />
          {/* Top Duel Bar: Discrete Streak + Short Round Clock + Phase */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#1B1506] border border-[#FACC15]/35 text-[10px] font-black text-[#FACC15] tabular-nums">
              <Flame className="w-3 h-3" />
              <span>Racha x{kingStreak}</span>
            </div>

            <div className="flex flex-col items-center">
              <div className="inline-flex items-center gap-1 text-base font-black text-[#F1F5F9] tabular-nums leading-none">
                <Clock className="w-3.5 h-3.5 text-[#E62129]" />
                <span>{formatClock(clockMsLeft)}</span>
              </div>
              <span className="text-[9px] font-black tracking-widest text-[#94A3B8] mt-0.5">
                {getPhaseLabel(phase)}
              </span>
            </div>

            <div className="text-[10px] font-black text-[#94A3B8] uppercase tabular-nums">
              Ronda #{activeRound.roundNumber}
            </div>
          </div>

          {/* Fighters: KING vs CHALLENGER */}
          <div className="flex flex-col gap-2">
            {activeRound.fighters[activeRound.king] && (
              <FighterMeterCard
                fighter={activeRound.fighters[activeRound.king]}
                roleLabel="REY"
                isSelf={activeRound.king === currentUser.username}
                flashKind={
                  hitFlash?.username === activeRound.king ? hitFlash.kind : null
                }
                nowMs={nowMs}
                isActive={phase === 'active'}
                stateUpdatedAt={effectiveState?.updatedAt ?? nowMs}
              />
            )}

            <div className="flex items-center justify-center gap-2 py-0.5">
              <div className="h-px flex-1 bg-[#1B2232]" />
              <span className="text-[10px] font-black tracking-[0.2em] text-[#E62129]">
                VS
              </span>
              <div className="h-px flex-1 bg-[#1B2232]" />
            </div>

            {activeRound.fighters[activeRound.challenger] && (
              <FighterMeterCard
                fighter={activeRound.fighters[activeRound.challenger]}
                roleLabel="RETADOR"
                isSelf={activeRound.challenger === currentUser.username}
                flashKind={
                  hitFlash?.username === activeRound.challenger
                    ? hitFlash.kind
                    : null
                }
                nowMs={nowMs}
                isActive={phase === 'active'}
                stateUpdatedAt={effectiveState?.updatedAt ?? nowMs}
              />
            )}
          </div>

          {/* Single-line round feed (no overlapping banners) */}
          <div className="rounded-lg bg-[#05070B] border border-[#181F2E] px-2.5 py-1.5 text-[11px] font-bold text-[#CBD5E1] truncate text-center">
            {phase === 'round_end' || phase === 'rotate'
              ? activeRound.reason || kothLastRoundEnd?.reason || 'Rotando fighters...'
              : activeRound.lastEvent?.label || effectiveState?.lastNotice || '¡Crucen golpes!'}
          </div>

          {/* Touch-only combat controls for active fighters */}
          {isFightingNow && myFighter ? (
            <div className="flex flex-col gap-2 pt-0.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={
                    phase !== 'active' ||
                    (!connected && !isDevPreviewActive) ||
                    nowMs < myFighter.hitstunUntil ||
                    nowMs < localCooldowns.strike ||
                    myFighter.stamina < ACTION_STAMINA_COST.strike
                  }
                  onPointerDown={(e) => {
                    e.preventDefault();
                    triggerAction('strike');
                  }}
                  style={{ touchAction: 'manipulation' }}
                  className="min-h-[50px] rounded-xl bg-[#161015] border border-[#E62129]/60 active:scale-[0.97] text-[#F1F5F9] flex flex-col items-center justify-center gap-0.5 disabled:opacity-40"
                >
                  <span className="inline-flex items-center gap-1 text-xs font-black">
                    <Swords className="w-3.5 h-3.5 text-[#E62129]" />
                    Golpe
                  </span>
                  <span className="text-[9px] font-bold text-[#FCA5A5]">
                    -{ACTION_STAMINA_COST.strike} EN · +14 KI
                  </span>
                </button>

                <button
                  type="button"
                  disabled={
                    phase !== 'active' ||
                    (!connected && !isDevPreviewActive) ||
                    nowMs < myFighter.hitstunUntil ||
                    nowMs < localCooldowns.guard ||
                    myFighter.stamina < ACTION_STAMINA_COST.guard
                  }
                  onPointerDown={(e) => {
                    e.preventDefault();
                    triggerAction('guard');
                  }}
                  style={{ touchAction: 'manipulation' }}
                  className="min-h-[50px] rounded-xl bg-[#0B1612] border border-[#22C55E]/55 active:scale-[0.97] text-[#F1F5F9] flex flex-col items-center justify-center gap-0.5 disabled:opacity-40"
                >
                  <span className="inline-flex items-center gap-1 text-xs font-black">
                    <Shield className="w-3.5 h-3.5 text-[#22C55E]" />
                    Guardia
                  </span>
                  <span className="text-[9px] font-bold text-[#86EFAC]">
                    Bloqueo · +4% HP · +10 KI
                  </span>
                </button>

                <button
                  type="button"
                  disabled={
                    phase !== 'active' ||
                    (!connected && !isDevPreviewActive) ||
                    nowMs < myFighter.hitstunUntil ||
                    nowMs < localCooldowns.charge_ki
                  }
                  onPointerDown={(e) => {
                    e.preventDefault();
                    triggerAction('charge_ki');
                  }}
                  style={{ touchAction: 'manipulation' }}
                  className="min-h-[50px] rounded-xl bg-[#08131E] border border-[#38BDF8]/55 active:scale-[0.97] text-[#F1F5F9] flex flex-col items-center justify-center gap-0.5 disabled:opacity-40"
                >
                  <span className="inline-flex items-center gap-1 text-xs font-black">
                    <Zap className="w-3.5 h-3.5 text-[#38BDF8]" />
                    Cargar KI
                  </span>
                  <span className="text-[9px] font-bold text-[#7DD3FC]">
                    +18 KI · +6 EN
                  </span>
                </button>

                <button
                  type="button"
                  disabled={
                    phase !== 'active' ||
                    (!connected && !isDevPreviewActive) ||
                    nowMs < myFighter.hitstunUntil ||
                    nowMs < localCooldowns.special ||
                    myFighter.ki < 40 ||
                    myFighter.stamina < ACTION_STAMINA_COST.special
                  }
                  onPointerDown={(e) => {
                    e.preventDefault();
                    triggerAction('special');
                  }}
                  style={{ touchAction: 'manipulation' }}
                  className={`min-h-[50px] rounded-xl border active:scale-[0.97] flex flex-col items-center justify-center gap-0.5 disabled:opacity-40 ${
                    myFighter.ki >= 40 && myFighter.stamina >= ACTION_STAMINA_COST.special
                      ? 'bg-[#2A0E12] border-[#FACC15]/70 text-[#FEF08A]'
                      : 'bg-[#090C14] border-[#1E2534] text-[#94A3B8]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1 text-xs font-black">
                    <Sparkles className="w-3.5 h-3.5" />
                    Técnica
                  </span>
                  <span className="text-[9px] font-bold">
                    {myFighter.ki >= 40
                      ? `-40 KI · -${ACTION_STAMINA_COST.special} EN`
                      : `Requiere 40% KI (${myFighter.ki}%)`}
                  </span>
                </button>
              </div>

              {phase === 'active' && (
                <button
                  type="button"
                  onClick={() => {
                    if (isDevPreviewActive) {
                      finishDevRound('Bot_Prueba', currentUser.username, '[DEV] Retirada de prueba');
                    } else {
                      onForfeitRound?.(activeRound.roundId, activeRoomId);
                    }
                  }}
                  className="min-h-[34px] rounded-lg bg-[#0E1118] border border-[#242B3D] text-[11px] font-bold text-[#94A3B8] hover:text-[#FCA5A5]"
                >
                  Retirarse de esta ronda
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-lg bg-[#0A0E17] border border-[#1B2232] px-3 py-2 text-[11px] font-bold text-[#94A3B8] text-center">
              {myQueuePos >= 0
                ? `Estás observando · Tu turno en cola: #${myQueuePos + 1}`
                : 'Modo espectador · Entra a la cola para desafiar al Rey'}
            </div>
          )}
        </section>
      )}

      {/* Current King Card */}
      <section className="rounded-2xl bg-[linear-gradient(135deg,rgba(250,204,21,0.12),#090C14_58%)] border border-[#FACC15]/45 p-3.5">
        <div className="flex items-center justify-between gap-3">
          {kingMember ? (
            <div className="flex items-center gap-3 min-w-0">
              <CharacterAvatar
                charId={kingMember.charId}
                stageName={kingMember.stageName}
                level={kingMember.level}
                size="sm"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#FACC15]">
                  <Crown className="w-3.5 h-3.5" />
                  <span>Rey Actual</span>
                </div>
                <div className="text-sm font-black text-[#F1F5F9] truncate">
                  {kingMember.username}
                  {kingMember.username === currentUser.username ? ' (Tú)' : ''}
                </div>
                <div className="text-[11px] text-[#94A3B8] truncate">
                  Nv.{kingMember.level} ·{' '}
                  {kingMember.connected === false
                    ? 'Reconectando...'
                    : kingMember.ready
                    ? 'Listo'
                    : 'Preparándose'}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 min-w-0">
              <CharacterAvatar
                charId={currentUser.charId}
                stageName={userStage.stageName}
                level={userLv.level}
                size="sm"
              />
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-wider text-[#FACC15]">
                  Trono libre
                </div>
                <div className="text-xs font-bold text-[#CBD5E1]">
                  Entra primero para coronarte Rey de la Sala.
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col items-end shrink-0">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#1A1405] border border-[#FACC15]/50 text-xs font-black text-[#FACC15] tabular-nums">
              <Flame className="w-3.5 h-3.5" />
              x{kingStreak}
            </span>
            <span className="text-[9px] font-bold uppercase text-[#94A3B8] mt-1">
              Racha
            </span>
          </div>
        </div>
      </section>

      {/* Queue List + Actions */}
      <section className="rounded-2xl bg-[#090C14] border border-[#1E2534] p-3.5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-black uppercase tracking-wider text-[#E2E8F0]">
            Cola de Retadores ({queue.length})
          </h3>
          <span className="text-[10px] font-bold text-[#94A3B8] truncate max-w-[60%]">
            {effectiveState?.lastNotice || 'Sin rondas activas'}
          </span>
        </div>

        {/* Compact queue list */}
        <div className="flex flex-col gap-1.5">
          {queue.length === 0 ? (
            <div className="rounded-xl bg-[#05070B] border border-[#181F2E] px-3 py-3 text-center text-xs font-semibold text-[#64748B]">
              Nadie en la cola todavía. ¡Sé el próximo retador!
            </div>
          ) : (
            queue.map((uname, idx) => {
              const entry = membersMap[uname];
              const stageInfo = entry
                ? { stageName: entry.stageName, level: entry.level, charId: entry.charId }
                : getCharacterStage(currentUser.charId, 1);
              const isMe = uname === currentUser.username;
              return (
                <div
                  key={uname}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 ${
                    isMe
                      ? 'bg-[#190B0E] border-[#E62129]/55'
                      : 'bg-[#05070B] border-[#181F2E]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 text-center text-xs font-black tabular-nums shrink-0 ${
                        idx === 0 ? 'text-[#FACC15]' : 'text-[#94A3B8]'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <CharacterAvatar
                      charId={entry?.charId || currentUser.charId}
                      stageName={stageInfo.stageName}
                      level={entry?.level || 1}
                      size="xs"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-black text-[#F1F5F9] truncate">
                        {uname}
                        {isMe ? ' (Tú)' : ''}
                      </div>
                      <div className="text-[10px] text-[#8A92A2] truncate">
                        Nv.{entry?.level || 1}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 ${
                      entry?.connected === false
                        ? 'bg-[#1F1707] text-[#FACC15] border border-[#FACC15]/35'
                        : entry?.ready
                        ? 'bg-[#0D2318] text-[#4ADE80] border border-[#22C55E]/35'
                        : 'bg-[#10141F] text-[#94A3B8] border border-[#1E2534]'
                    }`}
                  >
                    {entry?.connected === false
                      ? 'Reconectando'
                      : entry?.ready
                      ? 'Listo'
                      : 'Espera'}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Clear action buttons: Entrar a la cola & Listo */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          {!isInKothRoom ? (
            <button
              type="button"
              disabled={!connected || memberCount >= capacity}
              onClick={() => {
                if (soundEnabled) unlockPvpAudio();
                onJoinRoom?.(activeRoomId);
              }}
              className="col-span-2 min-h-[46px] rounded-xl af-crimson-btn text-white text-xs sm:text-sm font-black disabled:opacity-45"
            >
              Entrar a la cola
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={!connected && !isDevPreviewActive}
                onClick={() => {
                  if (soundEnabled) unlockPvpAudio();
                  if (isDevPreviewActive) {
                    startDevBotRound();
                  } else {
                    onSetReady?.(!myMember?.ready, activeRoomId);
                  }
                }}
                className={`min-h-[44px] rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 disabled:opacity-45 ${
                  myMember?.ready
                    ? 'bg-[#0D2318] border-[#22C55E]/55 text-[#4ADE80]'
                    : 'bg-[#1E1605] border-[#FACC15]/60 text-[#FACC15]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {myMember?.ready
                    ? 'Listo ✓'
                    : isKing || isFirstChallenger
                    ? 'Listo'
                    : 'Listo'}
                </span>
              </button>

              <button
                type="button"
                disabled={!connected && !isDevPreviewActive}
                onClick={() => {
                  clearTransientCombatEffects();
                  if (isDevPreviewActive) {
                    clearDevBotTimers();
                    setDevPreviewState(null);
                    setDevBotToggle(false);
                  } else {
                    onLeaveRoom?.(activeRoomId);
                  }
                }}
                className="min-h-[44px] rounded-xl bg-[#10131C] border border-[#242B3D] text-xs font-bold text-[#CBD5E1] inline-flex items-center justify-center gap-1.5 disabled:opacity-45"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Salir de la cola</span>
              </button>
            </>
          )}
        </div>
      </section>

      {/* Compact in-memory room session summary */}
      {(bestStreak || recentResults.length > 0) && (
        <section className="rounded-2xl bg-[#090C14] border border-[#1E2534] p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#E2E8F0]">
              <Trophy className="w-3.5 h-3.5 text-[#FACC15]" />
              <span>Resumen de la sala</span>
            </div>
            {bestStreak && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1A1405] border border-[#FACC15]/40 text-[10px] font-black text-[#FACC15] tabular-nums truncate max-w-[60%]">
                <Flame className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {bestStreak.username} · x{bestStreak.streak}
                </span>
              </span>
            )}
          </div>
          {recentResults.length > 0 && (
            <div className="flex flex-col gap-1">
              {recentResults.map((res) => (
                <div
                  key={`${res.roundId}_${res.ts}`}
                  className="flex items-center justify-between gap-2 rounded-lg bg-[#05070B] border border-[#181F2E] px-2.5 py-1.5 text-[11px]"
                >
                  <span className="font-bold text-[#E2E8F0] truncate">
                    {res.kingWon ? '👑' : '⚔️'} {res.winner}{' '}
                    <span className="text-[#64748B] font-semibold">
                      vs {res.loser}
                    </span>
                  </span>
                  <span className="text-[10px] font-black text-[#FACC15] tabular-nums shrink-0">
                    x{res.streakAfter}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
      {/* Personal Historical Records (local tracker) */}
      <section className="rounded-2xl bg-[#090C14] border border-[#1E2534] p-3 flex flex-col gap-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#FACC15]">
          <Trophy className="w-3.5 h-3.5" />
          <span>Tus récords históricos · Rey de la Sala</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums">
          <div className="rounded-lg bg-[#05070B] border border-[#181F2E] py-1.5 px-1">
            <div className="text-[9.5px] text-slate-400 font-bold">Mejor racha</div>
            <div className="text-sm font-black text-[#FACC15]">x{kothRecords.bestStreak}</div>
          </div>
          <div className="rounded-lg bg-[#05070B] border border-[#181F2E] py-1.5 px-1">
            <div className="text-[9.5px] text-slate-400 font-bold">Victorias</div>
            <div className="text-sm font-black text-emerald-300">{kothRecords.totalWins}</div>
          </div>
          <div className="rounded-lg bg-[#05070B] border border-[#181F2E] py-1.5 px-1">
            <div className="text-[9.5px] text-slate-400 font-bold">Defensas</div>
            <div className="text-sm font-black text-sky-300">{kothRecords.totalDefenses}</div>
          </div>
          <div className="rounded-lg bg-[#05070B] border border-[#181F2E] py-1.5 px-1">
            <div className="text-[9.5px] text-slate-400 font-bold">Rivales</div>
            <div className="text-sm font-black text-rose-300">{kothRecords.rivalsBeaten.length}</div>
          </div>
        </div>
      </section>
    </div>
  );
}
