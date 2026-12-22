import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Flame,
  LogOut,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Wind,
  Zap,
} from 'lucide-react';
import { getEquippedAccessoriesList } from '../data/accessoriesCatalog';
import {
  BATTLE_PASS_TOKEN_ICON,
  BATTLE_PASS_TOKEN_NAME,
} from '../data/battlePassCatalog';
import { getEquippedPet, getMiniPetById } from '../data/petsCatalog';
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
import { circleRectResolve } from '../utils/roomTowerCombat';
import {
  ARENA_H,
  ARENA_W,
  PLAYER_RADIUS,
  WALL_PAD,
  WALL_TOP,
} from '../utils/roomTowerTypes';
import type {
  SyncBerryInput,
  SyncEnemyInput,
  SyncFloatInput,
  SyncParticleInput,
  SyncProjectileInput,
  SyncTechImpactInput,
} from '../three/arenaScene3D';
import { AnimeVsBanner, MangaSpeedLinesOverlay } from './AnimeVsBanner';
import {
  ChibiArenaStage,
  type ArenaDomRegistry,
  type ArenaFighterSnapshot,
} from './ChibiArenaStage';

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
  life: number;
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
  onCreateRoom?: (arenaId: Duel3DArenaId, petId?: string | null) => boolean;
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
}

export function Duel3DArenaSection({
  currentUser,
  connected,
  onlineCount,
  soundEnabled = true,
  duel3dState,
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
}: Duel3DArenaSectionProps) {
  const [selectedArena, setSelectedArena] = useState<Duel3DArenaId>('konoha');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [finisherFlashKey, setFinisherFlashKey] = useState(0);
  const [milestoneFlashKey, setMilestoneFlashKey] = useState(0);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [speedLinesKey, setSpeedLinesKey] = useState(0);
  const [stormPulse, setStormPulse] = useState(false);
  const [joyEngaged, setJoyEngaged] = useState(false);
  const [cds, setCds] = useState({ shot: 0, special: 0, ultimate: 0, dash: 0 });

  const equippedPet = useMemo(() => getEquippedPet(currentUser), [currentUser]);
  const myStage = useMemo(() => getActiveCharacterStage(currentUser), [currentUser]);
  const equippedAccessories = useMemo(
    () => getEquippedAccessoriesList(currentUser.equippedAccessories),
    [currentUser.equippedAccessories]
  );

  // Sync live countdown clock & action cooldown UI at ~10Hz during match
  useEffect(() => {
    if (!duel3dState || duel3dState.status === 'finished') return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
      const s = simRef.current;
      setCds((prev) => {
        const next = {
          shot: Number(s.meShotCooldown.toFixed(1)),
          special: Number(s.meSpecialCooldown.toFixed(1)),
          ultimate: Number(s.meUltCooldown.toFixed(1)),
          dash: Number(s.meDashCooldown.toFixed(1)),
        };
        if (
          prev.shot === next.shot &&
          prev.special === next.special &&
          prev.ultimate === next.ultimate &&
          prev.dash === next.dash
        ) {
          return prev;
        }
        return next;
      });
    }, 100);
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
    meWalkPhase: 0,
    meAtkTimer: 0,
    meHitFlash: 0,
    meDashTimer: 0,
    meDashCooldown: 0,
    meShotCooldown: 0,
    meSpecialCooldown: 0,
    meUltCooldown: 0,
    mePetAngle: 0,
    mePetX: ARENA_W / 2 + 32,
    mePetY: 545,
    mePetCastFlash: 0,
    mePetShotCooldown: 2.2,
    oppX: ARENA_W / 2,
    oppY: 145,
    oppTargetX: ARENA_W / 2,
    oppTargetY: 145,
    oppFacing: Math.PI / 2,
    oppWalkPhase: 0,
    oppMoving: false,
    oppDashing: false,
    oppPetX: ARENA_W / 2 - 32,
    oppPetY: 145,
    oppPetTargetX: ARENA_W / 2 - 32,
    oppPetTargetY: 145,
    oppHitFlash: 0,
    oppAtkTimer: 0,
    joyActive: false,
    joyPointerId: null as number | null,
    joyOriginX: 0,
    joyOriginY: 0,
    joyDx: 0,
    joyDy: 0,
    projectiles: [] as ActiveProjectile[],
    particles: [] as SyncParticleInput[],
    floats: [] as SyncFloatInput[],
    impacts: [] as SyncTechImpactInput[],
    localDrops: new Map<string, Duel3DSkyDrop>(),
    claimedSent: new Set<string>(),
    lastPoseSentAt: 0,
    animTime: 0,
    shakeTimer: 0,
    lastStormPulse: false,
  });

  // Stable callback refs so the 60fps loop never tears down on re-renders
  const callbacksRef = useRef({
    onSendPose,
    onSendAction,
    onReportHit,
    onClaimDrop,
    equippedPet,
  });
  callbacksRef.current = {
    onSendPose,
    onSendAction,
    onReportHit,
    onClaimDrop,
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

    if (duel3dState.status === 'countdown') {
      if (myF) {
        sim.meX = myF.x;
        sim.meY = myF.y;
        sim.meFacing = myF.facingAngle;
      }
      if (oppF) {
        sim.oppX = oppF.x;
        sim.oppY = oppF.y;
        sim.oppTargetX = oppF.x;
        sim.oppTargetY = oppF.y;
        sim.oppFacing = oppF.facingAngle;
      }
      sim.projectiles = [];
      sim.localDrops.clear();
      sim.claimedSent.clear();
      sim.impacts = [];
    } else {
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
  }, [duel3dState, currentUser.username]);

  // Subscribe to low-latency WebSocket events (poses, projectiles, hits, sky drops)
  useEffect(() => {
    if (!onSubscribeEvents) return;
    return onSubscribeEvents({
      onPose: (pose) => {
        const m = matchRef.current;
        if (!m || pose.username === currentUser.username) return;
        const sim = simRef.current;
        sim.oppTargetX = pose.x;
        sim.oppTargetY = pose.y;
        sim.oppFacing = pose.facingAngle;
        sim.oppMoving = pose.isMoving;
        sim.oppDashing = pose.dashing;
        if (Number.isFinite(pose.petX)) sim.oppPetTargetX = pose.petX;
        if (Number.isFinite(pose.petY)) sim.oppPetTargetY = pose.petY;
      },
      onProjectile: (ev) => {
        const m = matchRef.current;
        if (!m || ev.matchId !== m.matchId) return;
        const sim = simRef.current;
        const isMe = ev.from === currentUser.username;
        if (ev.action === 'dash') {
          if (!isMe) sim.oppDashing = true;
          sim.particles.push({
            x: ev.x,
            y: ev.y,
            radius: 14,
            color: '#A78BFA',
            life: 0.3,
            maxLife: 0.3,
          });
          return;
        }
        const speed =
          ev.action === 'ultimate'
            ? 265
            : ev.action === 'special'
              ? 240
              : ev.action === 'pet'
                ? 210
                : 290;
        const radius =
          ev.action === 'ultimate' ? 18 : ev.action === 'special' ? 12 : 7;
        sim.projectiles.push({
          id: ev.id,
          from: ev.from,
          fromMe: isMe,
          action: ev.action,
          x: ev.x + Math.cos(ev.angle) * 18,
          y: ev.y + Math.sin(ev.angle) * 18,
          vx: Math.cos(ev.angle) * speed,
          vy: Math.sin(ev.angle) * speed,
          radius,
          color: ev.color,
          life: 2.0,
        });
        if (!isMe) {
          sim.oppAtkTimer = 0.28;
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
        if (hitMe) {
          sim.meHitFlash = 0.22;
          sim.shakeTimer = ev.action === 'ultimate' || ev.action === 'meteor' ? 0.32 : 0.16;
        } else {
          sim.oppHitFlash = 0.22;
          if (ev.action === 'ultimate' || ev.action === 'meteor') {
            sim.shakeTimer = 0.28;
            setFinisherFlashKey((k) => k + 1);
          }
        }
        sim.floats.push({
          x: ev.x + (Math.random() - 0.5) * 16,
          y: ev.y - 20,
          text:
            ev.action === 'storm'
              ? `🌪️ -${ev.damage}`
              : ev.blocked
                ? `🛡️ -${ev.damage}`
                : ev.suddenDeath
                  ? `🔥 -${ev.damage}!`
                  : `-${ev.damage}`,
          color:
            ev.action === 'storm'
              ? '#E879F9'
              : ev.blocked
                ? '#38BDF8'
                : ev.suddenDeath
                  ? '#FACC15'
                  : hitMe
                    ? '#FB7185'
                    : '#FFFFFF',
          life: 0.9,
          vy: -36,
          isPlayerDamage: hitMe,
        });
        sim.impacts.push({
          x: ev.x,
          y: ev.y,
          radius: ev.action === 'ultimate' || ev.action === 'meteor' ? 46 : 24,
          color: ev.action === 'storm' ? '#C084FC' : ev.action === 'meteor' ? '#F97316' : '#FACC15',
          coreColor: '#FFFFFF',
          kind:
            ev.action === 'ultimate'
              ? 'dragon_flare'
              : ev.action === 'meteor'
                ? 'flame_pillar'
                : 'shock_dome',
          life: 0.36,
          maxLife: 0.36,
          angle: Math.random() * Math.PI * 2,
        });
      },
      onDropSpawned: (drop) => {
        const m = matchRef.current;
        if (!m || (drop.matchId && drop.matchId !== m.matchId)) return;
        simRef.current.localDrops.set(drop.id, drop);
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
          sim.impacts.push({
            x: ev.meteorTarget.x,
            y: ev.meteorTarget.y,
            radius: 56,
            color: '#F97316',
            coreColor: '#FEF08A',
            kind: 'flame_pillar',
            life: 0.52,
            maxLife: 0.52,
            angle: 0,
          });
          sim.shakeTimer = 0.36;
          setSpeedLinesKey((k) => k + 1);
        }
      },
    });
  }, [onSubscribeEvents, currentUser.username, soundEnabled]);

  // Action triggers (Attack / Special / Ultimate / Dash)
  const triggerAction = useCallback(
    (action: Duel3DActionKind) => {
      const m = matchRef.current;
      if (!m || m.status !== 'fighting') return;
      const myF = m.fighters[currentUser.username];
      const oppName = m.playerOrder.find((n) => n !== currentUser.username);
      if (!myF || !oppName) return;

      const sim = simRef.current;
      const now = Date.now();
      const hasteMult = myF.hasteUntil > now ? 0.62 : 1;

      if (action === 'shot' && sim.meShotCooldown > 0) return;
      if (action === 'special' && (sim.meSpecialCooldown > 0 || myF.ki < 35)) return;
      if (action === 'ultimate' && (sim.meUltCooldown > 0 || myF.ki < 100)) return;
      if (action === 'dash' && sim.meDashCooldown > 0) return;

      const angle = Math.atan2(sim.oppY - sim.meY, sim.oppX - sim.meX);
      sim.meFacing = angle;

      if (action === 'dash') {
        sim.meDashTimer = 0.24;
        sim.meDashCooldown = 0.95 * hasteMult;
        const moveAng =
          sim.joyActive && Math.hypot(sim.joyDx, sim.joyDy) > 0.15
            ? Math.atan2(sim.joyDy, sim.joyDx)
            : angle;
        sim.meVx = Math.cos(moveAng) * 380;
        sim.meVy = Math.sin(moveAng) * 380;
        if (soundEnabled) playTechniqueCombatSound({ slot: 'guard' });
      } else {
        sim.meAtkTimer = 0.28;
        if (action === 'shot') sim.meShotCooldown = 0.28 * hasteMult;
        if (action === 'special') sim.meSpecialCooldown = 1.6 * hasteMult;
        if (action === 'ultimate') sim.meUltCooldown = 2.5 * hasteMult;
      }

      onSendAction?.(m.matchId, action, angle);
    },
    [currentUser.username, onSendAction, soundEnabled]
  );

  // Virtual touch joystick pointer handlers
  const handlePointerDown = useCallback<React.PointerEventHandler<HTMLDivElement>>(
    (e) => {
      const m = matchRef.current;
      if (!m || m.status !== 'fighting') return;
      const stage = domRegistryRef.current.stageRoot;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const sim = simRef.current;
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
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const m = matchRef.current;
      if (!m) return;

      const sim = simRef.current;
      sim.animTime += dt;
      if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);
      if (sim.meHitFlash > 0) sim.meHitFlash = Math.max(0, sim.meHitFlash - dt);
      if (sim.oppHitFlash > 0) sim.oppHitFlash = Math.max(0, sim.oppHitFlash - dt);
      if (sim.meAtkTimer > 0) sim.meAtkTimer = Math.max(0, sim.meAtkTimer - dt);
      if (sim.oppAtkTimer > 0) sim.oppAtkTimer = Math.max(0, sim.oppAtkTimer - dt);
      if (sim.meShotCooldown > 0) sim.meShotCooldown = Math.max(0, sim.meShotCooldown - dt);
      if (sim.meSpecialCooldown > 0) sim.meSpecialCooldown = Math.max(0, sim.meSpecialCooldown - dt);
      if (sim.meUltCooldown > 0) sim.meUltCooldown = Math.max(0, sim.meUltCooldown - dt);
      if (sim.meDashCooldown > 0) sim.meDashCooldown = Math.max(0, sim.meDashCooldown - dt);
      if (sim.mePetCastFlash > 0) sim.mePetCastFlash = Math.max(0, sim.mePetCastFlash - dt);

      const now = Date.now();
      const myF = m.fighters[currentUser.username];
      const oppName = m.playerOrder.find((n) => n !== currentUser.username);
      const oppF = oppName ? m.fighters[oppName] : undefined;
      const fighting = m.status === 'fighting';

      // Move local player
      if (fighting && myF) {
        const hasteBonus = myF.hasteUntil > now ? 1.38 : 1;
        const speed = 132 * hasteBonus;
        if (sim.meDashTimer > 0) {
          sim.meDashTimer = Math.max(0, sim.meDashTimer - dt);
        } else if (sim.joyActive) {
          sim.meVx = sim.joyDx * speed;
          sim.meVy = sim.joyDy * speed;
          if (Math.hypot(sim.joyDx, sim.joyDy) > 0.14) {
            sim.meFacing = Math.atan2(sim.meVy, sim.meVx);
          }
        } else {
          sim.meVx *= Math.pow(0.001, dt);
          sim.meVy *= Math.pow(0.001, dt);
        }

        let nx = Math.max(
          WALL_PAD + PLAYER_RADIUS,
          Math.min(ARENA_W - WALL_PAD - PLAYER_RADIUS, sim.meX + sim.meVx * dt)
        );
        let ny = Math.max(
          WALL_TOP + PLAYER_RADIUS,
          Math.min(ARENA_H - WALL_PAD - PLAYER_RADIUS, sim.meY + sim.meVy * dt)
        );

        for (const o of m.obstacles) {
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
          nx = res.x;
          ny = res.y;
        }

        sim.meX = nx;
        sim.meY = ny;
        const isMoving = Math.hypot(sim.meVx, sim.meVy) > 12;
        if (isMoving) sim.meWalkPhase += dt * 10;

        const petDef = callbacksRef.current.equippedPet;
        // Orbit companion pet & auto-fire tactical bolt
        sim.mePetAngle += dt * (petDef?.orbitSpeed || 2.1);
        const orbitR = 30;
        sim.mePetX = sim.meX + Math.cos(sim.mePetAngle) * orbitR;
        sim.mePetY = sim.meY + Math.sin(sim.mePetAngle) * orbitR;

        if (petDef) {
          sim.mePetShotCooldown -= dt;
          if (sim.mePetShotCooldown <= 0) {
            sim.mePetShotCooldown = Math.max(2.4, petDef.cooldownSec || 3.4);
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

        // Storm danger indicator when outside safe circle (only setState on transition)
        const nextDanger = m.suddenDeath
          ? Math.hypot(sim.meX - m.stormCenterX, sim.meY - m.stormCenterY) > m.stormRadius
          : false;
        if (nextDanger !== sim.lastStormPulse) {
          sim.lastStormPulse = nextDanger;
          setStormPulse(nextDanger);
        }

        // Throttled pose broadcast (~16Hz)
        if (now - sim.lastPoseSentAt >= 62) {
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

      // Smoothly interpolate opponent & opponent pet 3D poses
      const lerpFactor = 1 - Math.exp(-12 * dt);
      sim.oppX += (sim.oppTargetX - sim.oppX) * lerpFactor;
      sim.oppY += (sim.oppTargetY - sim.oppY) * lerpFactor;
      sim.oppPetX += (sim.oppPetTargetX - sim.oppPetX) * lerpFactor;
      sim.oppPetY += (sim.oppPetTargetY - sim.oppPetY) * lerpFactor;
      if (sim.oppMoving) sim.oppWalkPhase += dt * 10;

      // Advance projectiles & detect hits against opponent (attacker-authoritative hit report)
      const nextProj: ActiveProjectile[] = [];
      const syncProjectiles: SyncProjectileInput[] = [];
      for (const p of sim.projectiles) {
        p.life -= dt;
        if (p.life <= 0) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Bounds & pillar check
        const out =
          p.x < WALL_PAD ||
          p.x > ARENA_W - WALL_PAD ||
          p.y < WALL_TOP ||
          p.y > ARENA_H - WALL_PAD;
        const hitWall = m.obstacles.some(
          (o) => p.x > o.x && p.x < o.x + o.w && p.y > o.y && p.y < o.y + o.h
        );
        if (out || hitWall) {
          sim.particles.push({
            x: p.x,
            y: p.y,
            radius: 10,
            color: p.color,
            life: 0.25,
            maxLife: 0.25,
          });
          continue;
        }

        // Hit check (attacker reports hits with projectileId for server validation)
        if (p.fromMe && fighting && Math.hypot(p.x - sim.oppX, p.y - sim.oppY) <= p.radius + 18) {
          callbacksRef.current.onReportHit?.(m.matchId, p.action, p.id);
          sim.particles.push({
            x: p.x,
            y: p.y,
            radius: 12,
            color: p.color,
            life: 0.22,
            maxLife: 0.22,
          });
          continue;
        }
        // Immediate local impact spark when an incoming projectile reaches me
        if (!p.fromMe && Math.hypot(p.x - sim.meX, p.y - sim.meY) <= p.radius + 16) {
          sim.meHitFlash = Math.max(sim.meHitFlash, 0.12);
          sim.particles.push({
            x: p.x,
            y: p.y,
            radius: 12,
            color: p.color,
            life: 0.22,
            maxLife: 0.22,
          });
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
          style: p.action === 'ultimate' ? 'ki_beam' : p.action === 'special' ? 'flame_arc' : 'meteor_orb',
          color: p.color,
          coreColor: '#FFFFFF',
          attackTier: p.action === 'ultimate' ? 3 : p.action === 'special' ? 2 : 1,
        });
      }
      sim.projectiles = nextProj;

      // Sky Boost Drops rendered cleanly as glowing falling/floating orbs (NO giant boulders or crosshairs!)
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

      // Clean minimal flat safe-zone ring during Sudden Death (never spills past arena walls)
      const safeZone = m.suddenDeath
        ? {
            x: m.stormCenterX,
            y: m.stormCenterY,
            r: Math.min(182, Math.max(58, m.stormRadius)),
            color: '#38BDF8',
            danger: sim.lastStormPulse,
          }
        : null;

      // Decay particles, floats, impacts
      sim.particles = sim.particles
        .map((pt) => ({ ...pt, life: pt.life - dt }))
        .filter((pt) => pt.life > 0);
      sim.floats = sim.floats
        .map((fl) => ({ ...fl, y: fl.y + (fl.vy || -28) * dt, life: fl.life - dt }))
        .filter((fl) => fl.life > 0);
      sim.impacts = sim.impacts
        .map((im) => ({ ...im, life: im.life - dt }))
        .filter((im) => im.life > 0);

      // Push 3D frame directly into Three.js controller
      domRegistryRef.current.syncThreeFrame?.({
        animTime: sim.animTime,
        shakeTimer: sim.shakeTimer,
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
          invulnTimer: sim.meDashTimer > 0 ? 0.2 : 0,
          dashTimer: sim.meDashTimer,
          hp: myF?.hp ?? 100,
          maxHp: myF?.maxHp ?? 100,
          shieldCharges: myF?.shieldCharges ?? 0,
          awakeningActive: Boolean(myF && myF.furyUntil > now),
          techAccentColor: myF && myF.furyUntil > now ? '#FB7185' : myF?.auraColor,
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
                vx: 0,
                vy: 0,
                radius: PLAYER_RADIUS + 1,
                hp: oppF.hp,
                maxHp: oppF.maxHp,
                facingAngle: sim.oppFacing,
                walkPhase: sim.oppWalkPhase,
                attackAnimTimer: sim.oppAtkTimer,
                hitFlashTimer: sim.oppHitFlash,
                isBoss: false,
                isElite: oppF.furyUntil > now,
                bossPhase2: Boolean(oppF.furyUntil > now),
                telegraphKind: 'none',
                telegraphTimer: 0,
                telegraphMax: 1,
                targetX: sim.meX,
                targetY: sim.meY,
                aoePoints: [],
                telegraphColor: oppF.auraColor || '#FB7185',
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
                      attackAnimTimer: 0,
                      hitFlashTimer: 0,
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
        techImpacts: sim.impacts,
        meteorStrikes: [],
        safeZone,
        particles: sim.particles,
        floats: sim.floats,
        berries,
        lockTargetId: oppF ? 999 : null,
        hudOverlay: {
          playerHpFill: domRegistryRef.current.playerHpFill,
          playerBarWrap: domRegistryRef.current.playerBarWrap,
          enemyBars: domRegistryRef.current.enemyBars,
          floatLayer: domRegistryRef.current.floatLayer,
          hurtVignette: domRegistryRef.current.hurtVignette,
        },
      });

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

  const enemySnapshots: ArenaFighterSnapshot[] = useMemo(() => {
    if (!oppMatchFighter) return [];
    const list: ArenaFighterSnapshot[] = [
      {
        id: 999,
        charId: oppMatchFighter.charId,
        name: oppMatchFighter.username,
        stageName: oppMatchFighter.stageName,
        stageIndex: 0,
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
        stageIndex: 0,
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

    const shotBusy = cds.shot > 0;
    const specNoKi = (me?.ki || 0) < 35;
    const specDisabled = specNoKi || cds.special > 0;
    const ultNoKi = (me?.ki || 0) < 100;
    const ultDisabled = ultNoKi || cds.ultimate > 0;
    const dashBusy = cds.dash > 0;

    return (
      <section className="flex flex-col gap-1.5">
        {/* Compact Top VS Scoreboard */}
        <div
          className={`rounded-xl border px-2.5 py-1.5 transition ${
            duel3dState.suddenDeath
              ? 'bg-[#170A20] border-rose-400/75 shadow-[0_0_18px_rgba(244,63,94,0.22)]'
              : 'bg-[#090D16] border-[#1F2738]'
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
                    ? `${remainingSec}s`
                    : '—'}
              </div>
              {duel3dState.suddenDeath && (
                <div className="text-[7.5px] font-black text-rose-300 uppercase leading-none">
                  ×1.75
                </div>
              )}
            </div>

            {/* Opponent */}
            <div className="min-w-0 space-y-0.5 text-right">
              <div className="flex items-center justify-between gap-1 text-[10.5px] font-black text-white">
                <span className="text-rose-300 tabular-nums">{oppHpPct}%</span>
                <span className="truncate">{opp?.username || 'Rival'}</span>
              </div>
              <div className="h-2 rounded-full bg-[#111827] overflow-hidden border border-white/10">
                <div
                  className="h-full ml-auto bg-gradient-to-l from-rose-500 to-orange-400 transition-all duration-150"
                  style={{ width: `${oppHpPct}%` }}
                />
              </div>
              <div className="flex items-center justify-end gap-1 text-[9px] font-black leading-none">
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
                  ? 'text-rose-300'
                  : duel3dState.suddenDeath
                    ? 'text-sky-200'
                    : 'text-amber-200'
              }`}
            >
              {stormPulse
                ? '⚠️ ¡Vuelve dentro del aro!'
                : duel3dState.suddenDeath
                  ? 'Quédate dentro del aro · Daño ×1.75'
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
                <button
                  type="button"
                  onClick={() => onForfeit?.(duel3dState.matchId)}
                  className="px-1.5 py-0.5 rounded-md bg-[#1A1014] border border-rose-500/40 text-rose-300 font-bold inline-flex items-center gap-0.5 leading-none"
                >
                  <LogOut className="w-2.5 h-2.5" />
                  Salir
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Real Three.js 3D Arena — sized to keep arena + buttons visible in one viewport without scroll */}
        <div
          className={`relative rounded-2xl overflow-hidden border ${
            stormPulse
              ? 'border-rose-400 shadow-[0_0_24px_rgba(244,63,94,0.45)]'
              : duel3dState.suddenDeath
                ? 'border-sky-400/60'
                : 'border-[#1E2738]'
          }`}
          style={{ height: 'clamp(260px, calc(100dvh - 285px), 440px)' }}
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
            domRegistryRef={domRegistryRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />

          <MangaSpeedLinesOverlay triggerKey={speedLinesKey} color={duel3dState.suddenDeath ? '#38BDF8' : '#FACC15'} />

          {/* Subtle visible joystick hint when idle during combat */}
          {duel3dState.status === 'fighting' && !joyEngaged && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-3 z-20 flex h-16 w-16 items-center justify-center rounded-full border border-white/30 bg-[#05080F]/45 text-[9px] font-black uppercase tracking-wider text-white/75"
            >
              Mover
            </div>
          )}

          {/* Subtle Danger Edge Vignette when outside safe zone ring */}
          {stormPulse && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                boxShadow: 'inset 0 0 58px rgba(244,63,94,0.65)',
              }}
            />
          )}

          {/* VS Banner at Match Start */}
          {duel3dState.status === 'countdown' && duel3dState.roundNumber === 1 && (
            <AnimeVsBanner
              triggerKey={`d3d_vs_${duel3dState.matchId}`}
              label={activeArenaOpt.label}
              left={{
                charId: myChar.id,
                name: currentUser.username,
                subtitle: myStage.stageName,
                stageName: myStage.stageName,
                level: myStage.effectiveLevel,
                auraColor: myChar.auraColor,
              }}
              right={{
                charId: oppChar.id,
                name: opp?.username || 'Rival',
                subtitle: opp?.stageName || 'Base',
                stageName: opp?.stageName || 'Base',
                level: opp?.level || 1,
                auraColor: oppChar.auraColor,
              }}
            />
          )}

          {/* Countdown / Round End Center Overlay */}
          {(duel3dState.status === 'countdown' || duel3dState.status === 'round_end') && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
              <div className="rounded-2xl border border-amber-400/70 bg-[#080B14]/90 px-6 py-3 text-center shadow-2xl">
                <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                  {duel3dState.status === 'countdown'
                    ? `Ronda ${duel3dState.roundNumber} / 3`
                    : 'Fin de Ronda'}
                </div>
                <div className="text-2xl font-black text-white mt-0.5 tabular-nums">
                  {duel3dState.status === 'countdown'
                    ? `¡${remainingSec}!`
                    : duel3dState.roundWinner === currentUser.username
                      ? '🏆 ¡Ronda tuya!'
                      : '💢 Ronda del rival'}
                </div>
              </div>
            </div>
          )}

          {/* Finished Match Result Overlay */}
          {duel3dState.status === 'finished' && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#04060D]/80 p-4">
              <div className="w-full max-w-sm rounded-2xl border border-amber-400/75 bg-[#0B0F1A] p-5 text-center space-y-3 shadow-2xl">
                <div className="text-xs font-black uppercase tracking-widest text-amber-300">
                  Duelo 3D Finalizado
                </div>
                <h3 className="text-2xl font-black text-white">
                  {duel3dState.winner === currentUser.username
                    ? '🏆 ¡Victoria 3D!'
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
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onLeave?.()}
                    className="flex-1 min-h-[42px] rounded-xl af-energy-btn text-xs font-black text-slate-200"
                  >
                    Volver al Lobby
                  </button>
                  <button
                    type="button"
                    disabled={rematchRequested}
                    onClick={() => onRequestRematch?.(duel3dState.matchId)}
                    className="flex-1 min-h-[42px] rounded-xl af-crimson-btn text-xs font-black text-white disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {rematchRequested ? 'Esperando...' : 'Revancha'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Touch Combat Controls — pinned directly below arena with live cooldown indicators */}
        {duel3dState.status === 'fighting' && (
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              disabled={shotBusy}
              onClick={() => triggerAction('shot')}
              className="relative min-h-[50px] rounded-xl bg-[#0D1628] border border-sky-400/65 active:scale-95 disabled:opacity-55 text-sky-200 flex flex-col items-center justify-center gap-0.5 font-black text-[10.5px]"
            >
              <Zap className="w-4 h-4 text-sky-300" />
              <span className="tabular-nums">{shotBusy ? `${cds.shot}s` : 'Ráfaga'}</span>
            </button>
            <button
              type="button"
              disabled={specDisabled}
              onClick={() => triggerAction('special')}
              className="relative min-h-[50px] rounded-xl bg-[#1C1018] border border-rose-400/65 active:scale-95 disabled:opacity-40 text-rose-200 flex flex-col items-center justify-center gap-0.5 font-black text-[10.5px]"
            >
              <Flame className="w-4 h-4 text-rose-300" />
              <span className="tabular-nums">
                {cds.special > 0 ? `${cds.special}s` : specNoKi ? 'Esp (35)' : 'Especial'}
              </span>
            </button>
            <button
              type="button"
              disabled={ultDisabled}
              onClick={() => triggerAction('ultimate')}
              className="relative min-h-[50px] rounded-xl bg-[#241A08] border border-amber-400/80 active:scale-95 disabled:opacity-40 text-amber-200 flex flex-col items-center justify-center gap-0.5 font-black text-[10.5px]"
            >
              <Trophy className="w-4 h-4 text-amber-300" />
              <span className="tabular-nums">
                {cds.ultimate > 0 ? `${cds.ultimate}s` : ultNoKi ? 'Ult (100)' : '¡Ulti!'}
              </span>
            </button>
            <button
              type="button"
              disabled={dashBusy}
              onClick={() => triggerAction('dash')}
              className="relative min-h-[50px] rounded-xl bg-[#131026] border border-purple-400/65 active:scale-95 disabled:opacity-50 text-purple-200 flex flex-col items-center justify-center gap-0.5 font-black text-[10.5px]"
            >
              <Wind className="w-4 h-4 text-purple-300" />
              <span className="tabular-nums">{dashBusy ? `${cds.dash}s` : 'Esquiva'}</span>
            </button>
          </div>
        )}
      </section>
    );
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
              <strong className="text-emerald-300">boosts que caen del cielo</strong> y sobrevive a la{' '}
              <strong className="text-fuchsia-300">Tormenta de Ki</strong> en los últimos 18 segundos.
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
          <span className="px-2.5 py-1 rounded-lg bg-[#160A1E] border border-fuchsia-400/45 text-fuchsia-200 inline-flex items-center gap-1">
            🌪️ Tormenta ×1.75 (últimos 18s)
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
                Sala Privada 3D Lista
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

            <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr_auto] gap-2">
              <button
                type="button"
                disabled={!connected}
                onClick={() => onCreateRoom?.(selectedArena, currentUser.equippedPetId)}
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
