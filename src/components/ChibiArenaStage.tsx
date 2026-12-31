import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type PointerEventHandler,
} from 'react';
import type { MiniPetDef } from '../data/petsCatalog';
import type {
  ArenaBiomeTheme,
  ArenaObstacle,
  ChibiVisualProfile,
} from '../data/roomVisualCatalog';
import {
  ArenaScene3DController,
  type ArenaFrameSyncPayload,
  type DojoThemeId,
  type FighterRoleKind,
} from '../three/arenaScene3D';
import type { AnimeAccessoryDef } from '../types/animefit';
import { ChibiHudBadge } from './ChibiFigurine';
import { MangaSpeedLinesOverlay } from './AnimeVsBanner';
import {
  RoomWeatherOverlay,
  type RoomWeatherKind,
} from './roomTower/RoomWeatherOverlay';

export interface ArenaFighterSnapshot {
  id: number;
  charId: string;
  name: string;
  stageName: string;
  stageIndex: number;
  effectiveLevel: number;
  profile: ChibiVisualProfile;
  radius: number;
  levelDisplay: string;
  hpPct: number;
  x: number;
  y: number;
  isBoss: boolean;
  isElite?: boolean;
  isEnemyPet?: boolean;
  enemyPetDef?: MiniPetDef;
  enemyPetRole?: 'harasser' | 'support' | 'flanker';
  enemyRole?: Extract<FighterRoleKind, 'chaser' | 'shooter' | 'dasher' | 'boss'>;
  bossPhase2: boolean;
  isGoldenChest?: boolean;
  isBossClone?: boolean;
  bossShieldHits?: number;
  bossShieldMax?: number;
}

export interface EnemyHudBarNodes {
  wrap: HTMLDivElement | null;
  hpFill: HTMLDivElement | null;
  phase2Badge: HTMLSpanElement | null;
}

export interface ArenaDomRegistry {
  stageRoot: HTMLDivElement | null;
  playerBarWrap: HTMLDivElement | null;
  playerHpFill: HTMLDivElement | null;
  floatLayer: HTMLDivElement | null;
  hurtVignette: HTMLDivElement | null;
  lowHpVignette?: HTMLDivElement | null;
  lowHpSplatter?: HTMLDivElement | null;
  joystickWrap: HTMLDivElement | null;
  joystickKnob: HTMLDivElement | null;
  flankIndicators?: [HTMLDivElement | null, HTMLDivElement | null];
  enemyBars: Map<number, EnemyHudBarNodes>;
  syncThreeFrame: ((payload: ArenaFrameSyncPayload) => void) | null;
  getDyingCount?: (() => number) | null;
  getCanvas?: (() => HTMLCanvasElement | null) | null;
}

export interface ChibiArenaStageProps {
  arenaW: number;
  arenaH: number;
  wallPad: number;
  wallTop: number;
  theme: ArenaBiomeTheme;
  obstacles: ArenaObstacle[];
  portalOpen: boolean;
  mode?: 'salas' | 'torre';
  roomNumber?: number;
  waveKey?: number;
  isBossRoom?: boolean;
  milestoneFlashKey?: number;
  finisherFlashKey?: number;
  finisherIsBoss?: boolean;
  playerMeta: {
    charId: string;
    name: string;
    stageName: string;
    stageIndex: number;
    effectiveLevel: number;
    profile: ChibiVisualProfile;
    radius: number;
    levelLabel: string;
    hpPct: number;
    shieldCharges: number;
    equippedAccessories: AnimeAccessoryDef[];
  };
  enemies: ArenaFighterSnapshot[];
  equippedPet: MiniPetDef | null;
  weather?: RoomWeatherKind;
  isPvpDuel?: boolean;
  dojoTheme?: DojoThemeId;
  domRegistryRef: MutableRefObject<ArenaDomRegistry>;
  onPointerDown: PointerEventHandler<HTMLDivElement>;
  onPointerMove: PointerEventHandler<HTMLDivElement>;
  onPointerUp: PointerEventHandler<HTMLDivElement>;
  onPointerCancel: PointerEventHandler<HTMLDivElement>;
}

export function ChibiArenaStage({
  arenaW,
  arenaH,
  wallPad,
  wallTop,
  theme,
  obstacles,
  portalOpen,
  mode = 'salas',
  roomNumber = 1,
  waveKey = 0,
  isBossRoom = false,
  milestoneFlashKey = 0,
  finisherFlashKey = 0,
  finisherIsBoss = false,
  playerMeta,
  enemies,
  equippedPet,
  weather = 'clear',
  isPvpDuel = false,
  dojoTheme = 'sunset',
  domRegistryRef,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}: ChibiArenaStageProps) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<ArenaScene3DController | null>(null);
  const [webglError, setWebglError] = useState(false);

  const floatPool = useMemo(() => Array.from({ length: 24 }, (_, i) => i), []);

  // Mount persistent Three.js 3D WebGL viewport once per run (no teardown between waves)
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    let ctrl: ArenaScene3DController | null = null;
    try {
      ctrl = new ArenaScene3DController({
        mountEl,
        arenaW,
        arenaH,
        wallPad,
        wallTop,
        theme,
        obstacles,
        portalOpen,
        mode,
        roomNumber,
        playerMeta: {
          charId: playerMeta.charId,
          stageIndex: playerMeta.stageIndex,
          profile: playerMeta.profile,
          equippedAccessories: playerMeta.equippedAccessories,
        },
        equippedPet,
        isPvpDuel,
        dojoTheme,
        onWebGlFallback: () => setWebglError(true),
      });
      controllerRef.current = ctrl;
      domRegistryRef.current.syncThreeFrame = (payload) => {
        controllerRef.current?.syncFrame(payload);
      };
      domRegistryRef.current.getDyingCount = () =>
        controllerRef.current?.getActiveDyingCount() ?? 0;
      domRegistryRef.current.getCanvas = () =>
        controllerRef.current?.getCanvas() ?? null;
    } catch {
      setWebglError(true);
    }

    let rotTimerA: number | null = null;
    let rotTimerB: number | null = null;
    let rotRaf: number | null = null;
    const onResize = () => {
      controllerRef.current?.resize();
    };
    const onOrientationResize = () => {
      onResize();
      if (rotRaf !== null) window.cancelAnimationFrame(rotRaf);
      rotRaf = window.requestAnimationFrame(() => {
        onResize();
      });
      if (rotTimerA !== null) window.clearTimeout(rotTimerA);
      if (rotTimerB !== null) window.clearTimeout(rotTimerB);
      rotTimerA = window.setTimeout(onResize, 120);
      rotTimerB = window.setTimeout(onResize, 300);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onOrientationResize);
    const vv = window.visualViewport;
    if (vv) vv.addEventListener('resize', onResize);
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => onResize())
        : null;
    if (ro) ro.observe(mountEl);

    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientationResize);
      if (vv) vv.removeEventListener('resize', onResize);
      if (rotRaf !== null) window.cancelAnimationFrame(rotRaf);
      if (rotTimerA !== null) window.clearTimeout(rotTimerA);
      if (rotTimerB !== null) window.clearTimeout(rotTimerB);
      if (ro) ro.disconnect();
      domRegistryRef.current.syncThreeFrame = null;
      domRegistryRef.current.getDyingCount = null;
      domRegistryRef.current.getCanvas = null;
      controllerRef.current = null;
      if (ctrl) {
        ctrl.dispose();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync biome theme, mode, floor altitude & portal/staircase state smoothly without recreating WebGL context
  useEffect(() => {
    controllerRef.current?.rebuildBiomeEnvironment(theme, portalOpen, mode, roomNumber);
  }, [theme, portalOpen, mode, roomNumber]);

  useEffect(() => {
    if (isPvpDuel && dojoTheme) {
      controllerRef.current?.setDojoTheme(dojoTheme);
    }
  }, [isPvpDuel, dojoTheme]);

  // Smooth camera & lighting emphasis on new room / boss entrance / chest milestone
  useEffect(() => {
    if (waveKey > 0) {
      controllerRef.current?.triggerRoomEnter(isBossRoom, theme.accentColor);
    }
  }, [waveKey, isBossRoom, theme.accentColor]);

  useEffect(() => {
    if (milestoneFlashKey > 0) {
      controllerRef.current?.triggerCelebrationFlash('#FACC15');
    }
  }, [milestoneFlashKey]);

  useEffect(() => {
    if (finisherFlashKey > 0) {
      controllerRef.current?.triggerFinisherFlash(theme.accentColor, finisherIsBoss);
    }
  }, [finisherFlashKey, finisherIsBoss, theme.accentColor]);

  // Sync 3D obstacles when wave changes
  useEffect(() => {
    controllerRef.current?.rebuildObstacles(obstacles);
  }, [obstacles]);

  // Sync player & pet 3D Chibi rigs when character, phase, accessories, or pet change
  useEffect(() => {
    controllerRef.current?.setPlayerAndPet(
      {
        charId: playerMeta.charId,
        stageIndex: playerMeta.stageIndex,
        profile: playerMeta.profile,
        equippedAccessories: playerMeta.equippedAccessories,
      },
      equippedPet
    );
  }, [
    playerMeta.charId,
    playerMeta.stageIndex,
    playerMeta.profile,
    playerMeta.equippedAccessories,
    equippedPet,
  ]);

  // Sync enemy / boss / enemy-pet 3D Chibi figurines per wave
  useEffect(() => {
    controllerRef.current?.syncEnemyWave(
      enemies.map((e) => ({
        id: e.id,
        charId: e.charId,
        stageIndex: e.stageIndex,
        profile: e.profile,
        isBoss: e.isBoss,
        isElite: Boolean(e.isElite),
        isEnemyPet: Boolean(e.isEnemyPet),
        enemyPetDef: e.enemyPetDef,
        enemyPetRole: e.enemyPetRole,
        enemyRole: e.enemyRole,
      }))
    );
  }, [enemies]);

  return (
    <div
      ref={(el) => {
        domRegistryRef.current.stageRoot = el;
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      className="absolute inset-0 overflow-hidden touch-none select-none cursor-crosshair bg-[#0A0E17]"
    >
      {/* Isolated WebGL Three.js 3D Viewport */}
      <div ref={canvasMountRef} className="pointer-events-none absolute inset-0" />

      <RoomWeatherOverlay weather={weather} />

      <MangaSpeedLinesOverlay
        triggerKey={finisherFlashKey}
        color={finisherIsBoss ? '#FACC15' : theme.accentColor}
        durationMs={finisherIsBoss ? 560 : 420}
      />

      {isBossRoom && waveKey > 0 && (
        <div
          key={`boss_banner_${waveKey}`}
          aria-hidden="true"
          className="af-boss-flash-banner pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-xl border border-[#FACC15]/80 bg-[#090B10]/90 shadow-[0_0_24px_rgba(230,33,41,0.5)] text-center"
        >
          <div className="text-[9px] font-black uppercase tracking-[0.26em] text-[#FACC15]">
            👑 {mode === 'torre' ? `Piso ${roomNumber}` : `Sala ${roomNumber}`}
          </div>
          <div className="text-xs sm:text-sm font-black italic uppercase text-white tracking-wide">
            ¡Combate contra Jefe!
          </div>
        </div>
      )}

      {webglError && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 text-center bg-[#090D16] text-slate-300 text-xs">
          WebGL 3D no disponible en este dispositivo.
        </div>
      )}

      {/* Projected Screen-Space Combat HUD Overlay (No backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {/* Crisp Crimson Damage Vignette (zero React re-render per frame) */}
        <div
          ref={(el) => {
            domRegistryRef.current.hurtVignette = el;
          }}
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: 0,
            boxShadow:
              'inset 0 0 64px 18px rgba(239, 68, 68, 0.72), inset 0 0 18px 4px rgba(248, 113, 113, 0.55)',
          }}
        />
        {/* Low-HP Pulsing Crimson Danger Edge Vignette (shared across PvP 3D, Torre & Salas) */}
        <div
          ref={(el) => {
            domRegistryRef.current.lowHpVignette = el;
          }}
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: 0,
            background:
              'radial-gradient(ellipse 72% 68% at 50% 50%, rgba(127, 29, 29, 0) 48%, rgba(153, 27, 27, 0.42) 82%, rgba(69, 10, 10, 0.88) 100%)',
            boxShadow:
              'inset 0 0 92px 24px rgba(185, 28, 28, 0.78), inset 0 0 28px 6px rgba(220, 38, 38, 0.58)',
          }}
        />
        {/* Low-HP Corner Crimson Splatter & Drips (pure inline SVG, no backdrop-blur) */}
        <div
          ref={(el) => {
            domRegistryRef.current.lowHpSplatter = el;
          }}
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{ opacity: 0 }}
        >
          <svg
            viewBox="0 0 1000 560"
            preserveAspectRatio="none"
            className="w-full h-full"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="af-blood-tl" cx="0%" cy="0%" r="100%">
                <stop offset="0%" stopColor="#7F1D1D" stopOpacity="0.92" />
                <stop offset="55%" stopColor="#991B1B" stopOpacity="0.58" />
                <stop offset="100%" stopColor="#B91C1C" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="af-blood-tr" cx="100%" cy="0%" r="100%">
                <stop offset="0%" stopColor="#7F1D1D" stopOpacity="0.9" />
                <stop offset="55%" stopColor="#991B1B" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#B91C1C" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="af-blood-bl" cx="0%" cy="100%" r="100%">
                <stop offset="0%" stopColor="#6B0F1A" stopOpacity="0.92" />
                <stop offset="55%" stopColor="#991B1B" stopOpacity="0.58" />
                <stop offset="100%" stopColor="#B91C1C" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="af-blood-br" cx="100%" cy="100%" r="100%">
                <stop offset="0%" stopColor="#6B0F1A" stopOpacity="0.9" />
                <stop offset="55%" stopColor="#991B1B" stopOpacity="0.56" />
                <stop offset="100%" stopColor="#B91C1C" stopOpacity="0" />
              </radialGradient>
            </defs>
            {/* Corner blood blooms */}
            <ellipse cx="0" cy="0" rx="260" ry="175" fill="url(#af-blood-tl)" />
            <ellipse cx="1000" cy="0" rx="250" ry="165" fill="url(#af-blood-tr)" />
            <ellipse cx="0" cy="560" rx="290" ry="190" fill="url(#af-blood-bl)" />
            <ellipse cx="1000" cy="560" rx="285" ry="185" fill="url(#af-blood-br)" />
            {/* Stylized crimson drips & droplets clinging to edges */}
            <path
              d="M28,0 L40,0 L39,58 C39,72 30,72 30,58 Z M94,0 L102,0 L101,34 C101,42 95,42 95,34 Z M156,0 L166,0 L165,24 C165,30 157,30 157,24 Z M842,0 L852,0 L851,38 C851,48 843,48 843,38 Z M922,0 L934,0 L933,74 C933,89 923,89 923,74 Z"
              fill="#7F1D1D"
              fillOpacity="0.72"
            />
            <g fill="#991B1B" fillOpacity="0.68">
              <circle cx="58" cy="96" r="6" />
              <circle cx="72" cy="118" r="3.2" />
              <circle cx="118" cy="62" r="4" />
              <circle cx="946" cy="112" r="5.5" />
              <circle cx="908" cy="84" r="3.4" />
              <circle cx="878" cy="58" r="4.2" />
              <circle cx="64" cy="482" r="7" />
              <circle cx="108" cy="512" r="4.8" />
              <circle cx="42" cy="442" r="3.6" />
              <circle cx="932" cy="472" r="6.8" />
              <circle cx="888" cy="508" r="4.2" />
              <circle cx="964" cy="436" r="3.4" />
            </g>
          </svg>
        </div>
        {/* Player Floating HP & Level Bar */}
        <ChibiHudBadge
          name={playerMeta.name}
          levelLabel={playerMeta.levelLabel}
          initialHpPct={playerMeta.hpPct}
          isPlayer
          wrapRef={(el) => {
            domRegistryRef.current.playerBarWrap = el;
          }}
          hpFillRef={(el) => {
            domRegistryRef.current.playerHpFill = el;
          }}
        />

        {/* Enemies, Enemy Pets & Bosses Floating HP & Level Bars */}
        {enemies.map((e) => (
          <ChibiHudBadge
            key={e.id}
            name={e.name}
            levelLabel={e.levelDisplay}
            initialHpPct={e.hpPct}
            isPlayer={false}
            isBoss={e.isBoss}
            isElite={e.isElite}
            isEnemyPet={e.isEnemyPet}
            enemyPetRole={e.enemyPetRole}
            enemyRole={e.enemyRole}
            bossPhase2={e.bossPhase2}
            isGoldenChest={e.isGoldenChest}
            isBossClone={e.isBossClone}
            bossShieldHits={e.bossShieldHits}
            bossShieldMax={e.bossShieldMax}
            wrapRef={(el) => {
              const prev = domRegistryRef.current.enemyBars.get(e.id) || {
                wrap: null,
                hpFill: null,
                phase2Badge: null,
              };
              prev.wrap = el;
              domRegistryRef.current.enemyBars.set(e.id, prev);
            }}
            hpFillRef={(el) => {
              const prev = domRegistryRef.current.enemyBars.get(e.id) || {
                wrap: null,
                hpFill: null,
                phase2Badge: null,
              };
              prev.hpFill = el;
              domRegistryRef.current.enemyBars.set(e.id, prev);
            }}
            phase2BadgeRef={(el) => {
              const prev = domRegistryRef.current.enemyBars.get(e.id) || {
                wrap: null,
                hpFill: null,
                phase2Badge: null,
              };
              prev.phase2Badge = el;
              domRegistryRef.current.enemyBars.set(e.id, prev);
            }}
          />
        ))}

        {/* Pooled Floating Combat Damage Numbers */}
        <div
          ref={(el) => {
            domRegistryRef.current.floatLayer = el;
          }}
          className="pointer-events-none absolute inset-0"
        >
          {floatPool.map((idx) => (
            <div
              key={idx}
              className="absolute top-0 left-0 font-black text-[11px] whitespace-nowrap tabular-nums will-change-transform"
              style={{
                display: 'none',
                textShadow:
                  '0 1px 2px #020617, 0 -1px 2px #020617, 1px 0 2px #020617, -1px 0 2px #020617',
              }}
            />
          ))}
        </div>

        {/* Virtual Touch Joystick Indicator (Screen Coordinates, No backdrop-blur) */}
        <div
          ref={(el) => {
            domRegistryRef.current.joystickWrap = el;
          }}
          className="pointer-events-none absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/45 bg-[#090D16]/75"
          style={{
            display: 'none',
            width: 92,
            height: 92,
            boxShadow: 'inset 0 0 18px rgba(255,255,255,0.1), 0 0 18px rgba(45,212,191,0.22)',
          }}
        >
          <span className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 text-[8px] text-white/55 leading-none">
            ▲
          </span>
          <span className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[8px] text-white/55 leading-none">
            ▼
          </span>
          <span className="pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2 text-[8px] text-white/55 leading-none">
            ◀
          </span>
          <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[8px] text-white/55 leading-none">
            ▶
          </span>
          <div
            ref={(el) => {
              domRegistryRef.current.joystickKnob = el;
            }}
            className="absolute top-1/2 left-1/2 w-10 h-10 rounded-full bg-gradient-to-b from-slate-300/85 to-slate-700/95 border border-white/60 shadow-lg will-change-transform"
            style={{
              transform: 'translate(-50%, -50%)',
              boxShadow:
                'inset 0 2px 4px rgba(255,255,255,0.55), 0 3px 8px rgba(0,0,0,0.65)',
            }}
          />
        </div>
        {/* Subtle Pooled Directional Flank / Rear Threat Chevrons (zero React re-render per frame) */}
        {[0, 1].map((idx) => (
          <div
            key={`flank_${idx}`}
            ref={(el) => {
              if (!domRegistryRef.current.flankIndicators) {
                domRegistryRef.current.flankIndicators = [null, null];
              }
              domRegistryRef.current.flankIndicators[idx] = el;
            }}
            className="pointer-events-none absolute top-0 left-0 will-change-transform"
            style={{ display: 'none' }}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path
                d="M17 10L5 3.5L8.2 10L5 16.5Z"
                fill="currentColor"
                stroke="#020617"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        ))}
      </div>
    </div>
  );
}
