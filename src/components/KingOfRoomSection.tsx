import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  LogOut,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Users,
  WifiOff,
  Zap,
} from 'lucide-react';
import type {
  KothActionType,
  KothFighterState,
  KothPhase,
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
import { CharacterAvatar } from './CharacterAvatar';

interface KingOfRoomSectionProps {
  currentUser: UserProfile;
  connected: boolean;
  soundEnabled: boolean;
  kothState: KothRoomState | null;
  kothLastRoundEnd: KothRoundEndPayload | null;
  kothUnsupported: boolean;
  onSyncRoom?: () => boolean;
  onJoinRoom?: () => boolean;
  onLeaveRoom?: () => boolean;
  onSetReady?: (ready: boolean) => boolean;
  onSendAction?: (roundId: string, action: KothActionType) => boolean;
  onForfeitRound?: (roundId: string) => boolean;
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

interface FighterMeterProps {
  fighter: KothFighterState;
  roleLabel: 'REY' | 'RETADOR';
  isSelf: boolean;
  isHitFlash: boolean;
  nowMs: number;
}

function FighterMeterCard({
  fighter,
  roleLabel,
  isSelf,
  isHitFlash,
  nowMs,
}: FighterMeterProps) {
  const hpPct = Math.max(
    0,
    Math.min(100, Math.round((fighter.hp / Math.max(1, fighter.maxHp)) * 100))
  );
  const kiPct = Math.max(
    0,
    Math.min(100, Math.round((fighter.ki / Math.max(1, fighter.maxKi)) * 100))
  );
  const stamPct = Math.max(
    0,
    Math.min(
      100,
      Math.round((fighter.stamina / Math.max(1, fighter.maxStamina)) * 100)
    )
  );
  const stunned = nowMs < fighter.hitstunUntil;

  return (
    <div
      className={`rounded-xl border p-2.5 transition-transform duration-150 ${
        isHitFlash
          ? 'border-[#EF4444] bg-[#240A0E] scale-[0.985]'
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
  const [hitFlashUser, setHitFlashUser] = useState<string | null>(null);
  const [localCooldowns, setLocalCooldowns] = useState<
    Record<KothActionType, number>
  >({
    strike: 0,
    guard: 0,
    special: 0,
    charge_ki: 0,
  });

  const activeInputRef = useRef<boolean>(false);
  const hitFlashTimerRef = useRef<number | null>(null);
  const lastEventIdRef = useRef<string | null>(null);
  const lastRoundIdRef = useRef<string | null>(null);
  const syncedOnConnectRef = useRef<boolean>(false);

  const clearTransientCombatEffects = useCallback(() => {
    activeInputRef.current = false;
    setHitFlashUser(null);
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

  // Sync room state when entering the section or when WS connects
  useEffect(() => {
    if (!connected) {
      syncedOnConnectRef.current = false;
      return;
    }
    if (!syncedOnConnectRef.current) {
      syncedOnConnectRef.current = true;
      onSyncRoom?.();
    }
  }, [connected, onSyncRoom]);

  // Reset transient timers/effects/inputs whenever round or phase changes to non-active
  const roundId = kothState?.round?.roundId ?? null;
  const phase: KothPhase = kothState?.phase ?? 'waiting';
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
    };
  }, [clearTransientCombatEffects]);

  // Lightweight UI clock tick only while in timed phases
  useEffect(() => {
    if (phase !== 'intro' && phase !== 'active' && phase !== 'round_end' && phase !== 'rotate') {
      return;
    }
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 150);
    return () => window.clearInterval(id);
  }, [phase]);

  // Trigger clean hit flash + SFX once per new round event
  const lastEvent = kothState?.round?.lastEvent ?? null;
  useEffect(() => {
    if (!lastEvent || !lastEvent.id) return;
    if (lastEventIdRef.current === lastEvent.id) return;
    lastEventIdRef.current = lastEvent.id;

    if (lastEvent.target && (lastEvent.action === 'strike' || lastEvent.action === 'special')) {
      setHitFlashUser(lastEvent.target);
      if (hitFlashTimerRef.current !== null) {
        window.clearTimeout(hitFlashTimerRef.current);
      }
      hitFlashTimerRef.current = window.setTimeout(() => {
        setHitFlashUser(null);
        hitFlashTimerRef.current = null;
      }, 220);
      if (soundEnabled) {
        playTechniqueCombatSound({
          slot: lastEvent.action === 'special' ? 'special' : 'physical',
          isBlocked: lastEvent.blocked,
          eventKey: `koth:${lastEvent.id}`,
        });
      }
    } else if (lastEvent.action === 'guard' && soundEnabled) {
      playTechniqueCombatSound({
        slot: 'guard',
        eventKey: `koth:${lastEvent.id}`,
      });
    } else if (lastEvent.action === 'charge_ki' && soundEnabled) {
      playTechniqueCombatSound({
        slot: 'charge',
        eventKey: `koth:${lastEvent.id}`,
      });
    }
  }, [lastEvent, soundEnabled]);

  const userLv = useMemo(() => getLevelInfo(currentUser.xp || 0), [currentUser.xp]);
  const userStage = useMemo(() => getActiveCharacterStage(currentUser), [currentUser]);

  const capacity = kothState?.capacity ?? 8;
  const membersMap = kothState?.members ?? {};
  const memberCount = Object.keys(membersMap).length;
  const kingName = kothState?.king ?? null;
  const kingMember = kingName ? membersMap[kingName] ?? null : null;
  const kingStreak = kothState?.kingStreak ?? 0;
  const queue = kothState?.queue ?? [];
  const myMember = membersMap[currentUser.username] ?? null;
  const isJoined = Boolean(myMember);
  const myQueuePos = queue.indexOf(currentUser.username);
  const isKing = kingName === currentUser.username;
  const isFirstChallenger = queue[0] === currentUser.username;
  const activeRound = kothState?.round ?? null;
  const isFightingNow = Boolean(
    activeRound &&
      (activeRound.king === currentUser.username ||
        activeRound.challenger === currentUser.username)
  );
  const myFighter =
    activeRound && isFightingNow
      ? activeRound.fighters[currentUser.username] ?? null
      : null;

  const showDuelView = Boolean(
    activeRound &&
      (phase === 'intro' ||
        phase === 'active' ||
        phase === 'round_end' ||
        phase === 'rotate')
  );

  const clockMsLeft =
    activeRound && phase === 'active'
      ? Math.max(0, activeRound.endsAt - nowMs)
      : kothState?.phaseEndsAt
      ? Math.max(0, kothState.phaseEndsAt - nowMs)
      : activeRound?.durationMs ?? 45_000;

  const triggerAction = (action: KothActionType) => {
    if (
      phase !== 'active' ||
      !activeRound ||
      !myFighter ||
      !connected ||
      !onSendAction
    ) {
      return;
    }
    const t = Date.now();
    if (t < myFighter.hitstunUntil) return;
    if (t < (localCooldowns[action] || 0)) return;
    if (myFighter.stamina < ACTION_STAMINA_COST[action]) return;
    if (action === 'special' && myFighter.ki < 40) return;

    activeInputRef.current = true;
    if (soundEnabled) unlockPvpAudio();
    const sent = onSendAction(activeRound.roundId, action);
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
      {/* Header: Title + Room Capacity */}
      <section className="rounded-2xl bg-[#090C14] border border-[#1E2534] p-3.5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Crown className="w-5 h-5 text-[#FACC15] shrink-0" />
            <h2 className="text-base font-black tracking-wide text-[#F1F5F9] truncate">
              REY DE LA SALA
            </h2>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#05070B] border border-[#1E2534] text-xs font-black text-[#F1F5F9] tabular-nums shrink-0">
            <Users className="w-3.5 h-3.5 text-[#FACC15]" />
            <span>
              {memberCount}/{capacity}
            </span>
          </div>
        </div>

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

        {connected && kothUnsupported && !kothState && (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#16100A] border border-amber-500/40 px-2.5 py-2 text-[11px] text-amber-200">
            <span className="font-semibold">
              El servidor actual aún no respondió al evento de Rey de la Sala.
            </span>
            <button
              type="button"
              onClick={() => onSyncRoom?.()}
              className="min-h-[30px] px-2 rounded-md bg-amber-500/20 border border-amber-400/50 text-[10px] font-black text-amber-200 inline-flex items-center gap-1 shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              Reintentar
            </button>
          </div>
        )}
      </section>

      {/* Active Lightweight Duel View (REY vs RETADOR) */}
      {showDuelView && activeRound && (
        <section className="rounded-2xl bg-[#07090F] border border-[#E62129]/45 p-3 flex flex-col gap-2.5">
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
                isHitFlash={hitFlashUser === activeRound.king}
                nowMs={nowMs}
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
                isHitFlash={hitFlashUser === activeRound.challenger}
                nowMs={nowMs}
              />
            )}
          </div>

          {/* Single-line round feed (no overlapping banners) */}
          <div className="rounded-lg bg-[#05070B] border border-[#181F2E] px-2.5 py-1.5 text-[11px] font-bold text-[#CBD5E1] truncate text-center">
            {phase === 'round_end' || phase === 'rotate'
              ? activeRound.reason || kothLastRoundEnd?.reason || 'Rotando fighters...'
              : activeRound.lastEvent?.label || kothState?.lastNotice || '¡Crucen golpes!'}
          </div>

          {/* Touch-only combat controls for active fighters */}
          {isFightingNow && myFighter ? (
            <div className="flex flex-col gap-2 pt-0.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={
                    phase !== 'active' ||
                    !connected ||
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
                    !connected ||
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
                    !connected ||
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
                    !connected ||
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
                  onClick={() => onForfeitRound?.(activeRound.roundId)}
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
                  Nv.{kingMember.level} · {kingMember.ready ? 'Listo' : 'Preparándose'}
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
            {kothState?.lastNotice || 'Sin rondas activas'}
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
                      entry?.ready
                        ? 'bg-[#0D2318] text-[#4ADE80] border border-[#22C55E]/35'
                        : 'bg-[#10141F] text-[#94A3B8] border border-[#1E2534]'
                    }`}
                  >
                    {entry?.ready ? 'Listo' : 'Espera'}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Clear action buttons: Entrar a la cola & Listo */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          {!isJoined ? (
            <button
              type="button"
              disabled={!connected || memberCount >= capacity}
              onClick={() => {
                if (soundEnabled) unlockPvpAudio();
                onJoinRoom?.();
              }}
              className="col-span-2 min-h-[46px] rounded-xl af-crimson-btn text-white text-xs sm:text-sm font-black disabled:opacity-45"
            >
              Entrar a la cola
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={!connected}
                onClick={() => {
                  if (soundEnabled) unlockPvpAudio();
                  onSetReady?.(!myMember?.ready);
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
                disabled={!connected}
                onClick={() => {
                  clearTransientCombatEffects();
                  onLeaveRoom?.();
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
    </div>
  );
}
