import { useEffect, type PointerEvent as ReactPointerEvent } from 'react';
import {
  Compass,
  Flame,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Shield,
  Swords,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  SECONDARY_CURRENCY_COLOR,
  SECONDARY_CURRENCY_ICON,
} from '../../data/accessoriesCatalog';
import type { MiniPetDef } from '../../data/petsCatalog';
import { getTowerAscentFloorInfo } from '../../data/towerAscentCatalog';
import { HUD_SCALE_FACTORS, useHudPreferences } from '../../utils/hudPreferences';
import { HudSettingsButton } from '../HudSettingsControl';
import { PetAvatar } from '../PetAvatar';
import type { RoomFlashChallenge, TowerScreenState } from '../../utils/roomTowerTypes';
import {
  ROOM_WEATHER_META,
  type RoomWeatherKind,
} from './RoomWeatherOverlay';

export interface CombatHudSnapshot {
  sagaId: string;
  room: number;
  hp: number;
  maxHp: number;
  shield: number;
  dashReadyPct: number;
  dashCdLeft: number;
  justDodgeReady: boolean;
  justDodgeReadyPct: number;
  justDodgeCdLeft: number;
  justDodgeEmpowered: boolean;
  justDodgeReadyAlert: boolean;
  ultimateCharge: number;
  ultimateName: string;
  ultimateEffect: string;
  basicName: string;
  isChargingKi: boolean;
  specialCharge: number;
  specialName: string;
  isJustDodging: boolean;
  petBoostLabel: string;
  petReady: boolean;
  petCdLeft: number;
  terrainComboKind: 'water' | 'wind' | 'ice' | null;
  orbCharges: number;
  orbName: string;
  orbIcon: string;
  portalOpen: boolean;
  enemiesLeft: number;
  enemiesTotal: number;
  bossName: string;
  bossStage: string;
  bossMove: string;
  bossHp: number;
  bossMaxHp: number;
  bossPhase2: boolean;
  runSecondaryEarned: number;
  activeSynergyIds: string[];
  activeBlessingIds: string[];
  pauseReason: 'manual' | 'blur';
  bannerText: string;
  stageIndex: number;
  stageName: string;
  nextStageName: string;
  evolutionKi: number;
  evolutionReady: boolean;
  isTransforming: boolean;
  transformLabel: string;
  evolutionMastery: number;
  towerTimeLeft: number;
  towerTimeLimit: number;
  towerTimedExpired: boolean;
  towerModNotice: {
    floorTag: string;
    label: string;
    shortRule: string;
    color: string;
  } | null;
  obstacleNotice: {
    id: string;
    icon: string;
    label: string;
    desc: string;
    color: string;
  } | null;
  playerTerrainStatus: {
    wet: boolean;
    sinking: boolean;
    sinkingPct: number;
    burning: boolean;
    slidingIce: boolean;
  };
  activeTempBuffs: Array<{
    id: string;
    icon: string;
    title: string;
    remainingSec: number;
    remainingRooms: number;
    accent: string;
  }>;
  expiredBuffTitle: string | null;
  encounterTag: string;
  encounterIcon: string;
  encounterAccent: string;
  specialThreshold: number;
  dailyTrainingBadge?: string | null;
  spotModifier?: {
    label: string;
    shortRule: string;
    color: string;
  } | null;
  comboHits?: number;
  comboMult?: 1 | 2 | 3 | 5;
  awakeningReady?: boolean;
  awakeningActive?: boolean;
  awakeningTimeLeft?: number;
  almostPerfectStreak?: number;
  weatherKind?: RoomWeatherKind;
  isDailySeedRun?: boolean;
  goldenChestTimeLeft?: number;
  flashChallenge?: RoomFlashChallenge | null;
}

export interface RoomTowerCombatHudProps {
  screen: TowerScreenState;
  isTorre: boolean;
  hudState: CombatHudSnapshot;
  activeBiomeName: string;
  activeAccentColor: string;
  sagaShortTitle: string;
  soundEnabled: boolean;
  isNativeFullscreen: boolean;
  equippedPet: MiniPetDef | null;
  finisherOverlay: { active: boolean; isBoss: boolean; label: string };
  clashOverlay: {
    playerPower: number;
    timeLeft: number;
    maxDuration: number;
    playerMoveName: string;
    bossMoveName: string;
    color: string;
  } | null;
  onToggleSound: () => void;
  onToggleFullscreen: () => void;
  onOpenPause: (subView: 'menu' | 'synergies') => void;
  onResumePlay: () => void;
  onTriggerEvolution: () => void;
  onRoomClearedTransition: () => void;
  onKiChargeStart: () => void;
  onKiChargeEnd: () => void;
  onBasicPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => void;
  onBasicPointerEnd: (e: ReactPointerEvent<HTMLButtonElement>, checkCapture?: boolean) => void;
  onSpecialClick: () => void;
  onUltimateClick: () => void;
  onOrbClick: () => void;
  onDashClick: () => void;
  onJustDodgeClick: () => void;
  onClashTap: (e: ReactPointerEvent<HTMLButtonElement>) => void;
  onTriggerAwakening?: () => void;
}

export function RoomTowerCombatHud({
  screen,
  isTorre,
  hudState,
  activeBiomeName,
  activeAccentColor,
  sagaShortTitle,
  soundEnabled,
  isNativeFullscreen,
  equippedPet,
  finisherOverlay,
  clashOverlay,
  onToggleSound,
  onToggleFullscreen,
  onOpenPause,
  onResumePlay,
  onTriggerEvolution,
  onRoomClearedTransition,
  onKiChargeStart,
  onKiChargeEnd,
  onBasicPointerDown,
  onBasicPointerEnd,
  onSpecialClick,
  onUltimateClick,
  onOrbClick,
  onDashClick,
  onJustDodgeClick,
  onClashTap,
  onTriggerAwakening,
}: RoomTowerCombatHudProps) {
  const { prefs } = useHudPreferences();
  const hudScale = HUD_SCALE_FACTORS[prefs.hudScale];

  const canShowFullscreen =
    typeof document !== 'undefined' &&
    Boolean(
      document.fullscreenEnabled ||
        (document as Document & { webkitFullscreenEnabled?: boolean }).webkitFullscreenEnabled
    );

  const kiLocked =
    hudState.enemiesLeft <= 0 || hudState.portalOpen || hudState.isTransforming;
  const specialReady = hudState.specialCharge >= hudState.specialThreshold;
  const ultimateReady = hudState.ultimateCharge >= 100 && hudState.enemiesLeft > 0;
  const dashReady = hudState.dashCdLeft <= 0;

  useEffect(() => {
    if (kiLocked) {
      onKiChargeEnd();
    }
  }, [kiLocked, onKiChargeEnd]);

  return (
    <>
      {hudState.towerModNotice && screen === 'PLAYING' && !hudState.isTransforming && (
        <div className="pointer-events-none fixed inset-x-0 top-[15%] z-20 flex justify-center px-4">
          <div
            className="salas-modal-enter max-w-xs w-full rounded-xl border-2 bg-[#070A12]/95 px-3.5 py-2 text-center shadow-2xl"
            style={{ borderColor: hudState.towerModNotice.color }}
          >
            <div className="text-[9.5px] font-black uppercase tracking-wider text-slate-300">
              {hudState.towerModNotice.floorTag}
            </div>
            <div
              className="text-xs sm:text-sm font-black mt-0.5"
              style={{ color: hudState.towerModNotice.color }}
            >
              {hudState.towerModNotice.label}
            </div>
            <div className="text-[10.5px] text-slate-200 leading-snug mt-0.5">
              {hudState.towerModNotice.shortRule}
            </div>
          </div>
        </div>
      )}

      {hudState.obstacleNotice &&
        screen === 'PLAYING' &&
        !hudState.isTransforming &&
        !hudState.towerModNotice && (
          <div className="pointer-events-none fixed inset-x-0 top-[15%] z-20 flex justify-center px-4">
            <div
              className="salas-modal-enter max-w-[270px] w-full rounded-xl border bg-[#060912]/92 px-3 py-1.5 text-center shadow-xl"
              style={{ borderColor: `${hudState.obstacleNotice.color}99` }}
            >
              <div
                className="text-[11px] font-black tracking-wide flex items-center justify-center gap-1"
                style={{ color: hudState.obstacleNotice.color }}
              >
                <span>{hudState.obstacleNotice.icon}</span>
                <span>{hudState.obstacleNotice.label}</span>
              </div>
              <div className="text-[10px] text-slate-200 leading-tight mt-0.5">
                {hudState.obstacleNotice.desc}
              </div>
            </div>
          </div>
        )}

      {hudState.isTransforming && screen === 'PLAYING' && (
        <div className="pointer-events-none fixed inset-x-0 top-[21%] z-20 flex justify-center px-4">
          <div className="px-4 py-2 rounded-xl border-2 border-[#FACC15] bg-[#140F04]/95 text-xs sm:text-sm font-black uppercase tracking-wider text-[#FEF08A] shadow-2xl">
            {hudState.transformLabel || `✨ ¡TRANSFORMACIÓN: ${hudState.stageName}!`}
          </div>
        </div>
      )}

      {finisherOverlay.active && screen === 'PLAYING' && !hudState.isTransforming && (
        <div className="pointer-events-none fixed inset-x-0 top-[24%] z-20 flex justify-center px-4">
          <div
            className={`px-4 py-2 rounded-xl border-2 text-xs sm:text-sm font-black uppercase tracking-wider shadow-2xl ${
              finisherOverlay.isBoss
                ? 'bg-[#171104]/95 border-[#FACC15] text-[#FACC15]'
                : 'bg-[#07151C]/95 border-[#2DD4BF] text-[#E0F2FE]'
            }`}
          >
            {finisherOverlay.label}
          </div>
        </div>
      )}

      {/* Clean Floating Top HUD Matching Screenshot Hierarchy (1797377921478_9e0a0d90.jpg) */}
      <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 max-w-[740px] mx-auto px-[max(10px,env(safe-area-inset-left))] pr-[max(10px,env(safe-area-inset-right))] pt-[max(6px,env(safe-area-inset-top))] pb-0.5 flex flex-col gap-1">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-1.5 portrait:gap-1 sm:gap-2">
          {/* Top-Left: HP Bar + Sala/Floor + Saga/Biome + Compact Badges */}
          <div className="min-w-0 flex flex-col gap-0.5 max-w-[178px]">
            <div className="relative h-4 portrait:h-[15px] sm:h-[18px] rounded-full bg-[#060910]/90 border border-[#3B4A63] overflow-hidden shadow-md">
              <div
                className="h-full bg-gradient-to-r from-[#16A34A] via-[#22C55E] to-[#4ADE80] transition-[width] duration-150"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, (hudState.hp / Math.max(1, hudState.maxHp)) * 100)
                  )}%`,
                }}
              />
              <div
                className="absolute inset-0 flex items-center justify-center text-[10px] portrait:text-[9px] sm:text-[10.5px] font-black text-white tabular-nums tracking-tight"
                style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
              >
                {hudState.hp}/{hudState.maxHp}
                {hudState.shield > 0 ? ` 🛡️${hudState.shield}` : ''}
              </div>
            </div>
            <div
              className="text-[10px] portrait:text-[9px] sm:text-[11px] font-extrabold text-slate-100 leading-tight truncate tabular-nums"
              style={{ textShadow: '0 1px 3px rgba(0,0,0,0.95)' }}
            >
              {isTorre ? `Piso ${hudState.room}/100` : `Sala ${hudState.room}/100`} · {activeBiomeName}
            </div>
            <div
              className="text-[9px] portrait:text-[8.5px] font-bold text-slate-300 leading-none truncate"
              style={{ textShadow: '0 1px 3px rgba(0,0,0,0.95)' }}
            >
              {sagaShortTitle} · {hudState.stageName}
            </div>
            {(hudState.playerTerrainStatus.wet ||
              hudState.playerTerrainStatus.sinking ||
              hudState.playerTerrainStatus.burning ||
              hudState.evolutionReady) && (
              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                {hudState.playerTerrainStatus.wet && (
                  <span className="px-1 py-px rounded bg-teal-500/25 border border-teal-400/60 text-[8.5px] font-black text-teal-200">
                    💧
                  </span>
                )}
                {hudState.playerTerrainStatus.sinking && (
                  <span className="px-1 py-px rounded bg-amber-500/30 border border-amber-400/80 text-[8.5px] font-black text-amber-200">
                    ⏳{hudState.playerTerrainStatus.sinkingPct}%
                  </span>
                )}
                {hudState.playerTerrainStatus.burning && (
                  <span className="px-1 py-px rounded bg-orange-500/30 border border-orange-400/80 text-[8.5px] font-black text-orange-200">
                    🔥
                  </span>
                )}
                {hudState.evolutionReady && !hudState.isTransforming && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={onTriggerEvolution}
                    className="pointer-events-auto px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[8.5px] active:scale-95 transition shadow animate-pulse"
                  >
                    ✨ Evolucionar
                  </button>
                )}
                {hudState.awakeningActive ? (
                  <span className="px-1.5 py-px rounded bg-amber-500/30 border border-amber-300 text-[8.5px] font-black text-amber-200 tabular-nums">
                    🔥 Despertar {hudState.awakeningTimeLeft || 0}s
                  </span>
                ) : hudState.awakeningReady && onTriggerAwakening ? (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onTriggerAwakening();
                    }}
                    className="pointer-events-auto px-2 py-0.5 rounded bg-gradient-to-r from-amber-400 to-rose-500 text-slate-950 font-black text-[8.5px] shadow-[0_0_12px_rgba(250,204,21,0.75)] active:scale-95 transition animate-pulse"
                  >
                    🔥 DESPERTAR
                  </button>
                ) : null}
              </div>
            )}
            {(hudState.comboMult || 1) >= 2 && (
              <div className="inline-flex items-center gap-1 pt-0.5">
                <span
                  className="px-1.5 py-px rounded bg-[#0A0E17]/92 border text-[9px] font-black tabular-nums shadow"
                  style={{
                    borderColor:
                      hudState.comboMult === 5
                        ? '#FACC15'
                        : hudState.comboMult === 3
                        ? '#FB923C'
                        : '#2DD4BF',
                    color:
                      hudState.comboMult === 5
                        ? '#FEF08A'
                        : hudState.comboMult === 3
                        ? '#FDBA74'
                        : '#5EEAD4',
                  }}
                >
                  ⚡ COMBO ×{hudState.comboMult} ({hudState.comboHits || 0})
                </span>
              </div>
            )}
          </div>

          {/* Top-Center: Compact Dark Card (TORRE Y SALAS · Enemigos X/Y + Sinergia) */}
          <div className="flex flex-col items-center text-center leading-tight tabular-nums">
            <div className="rounded-xl bg-[#070B14]/88 border border-[#3B475E]/85 px-2.5 portrait:px-2 sm:px-3 py-1 portrait:py-0.5 shadow-lg flex flex-col items-center">
              <div className="text-[9px] portrait:text-[8px] sm:text-[9.5px] font-black uppercase tracking-wider text-slate-100 whitespace-nowrap">
                {isTorre
                  ? `TORRE ${getTowerAscentFloorInfo(hudState.room).towerRoman} · PISO ${hudState.room}`
                  : `TORRE Y SALAS · SALA ${hudState.room}`}
                {hudState.towerTimeLimit > 0 && isTorre && (
                  <span className="text-amber-300 ml-1">
                    · {hudState.towerTimedExpired ? '⚡' : `${hudState.towerTimeLeft}s`}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-center gap-2.5 portrait:gap-1.5 mt-0.5 text-[10px] portrait:text-[9px] sm:text-[10.5px] font-black whitespace-nowrap">
                <span className={hudState.portalOpen ? 'text-teal-300' : 'text-rose-400'}>
                  {hudState.portalOpen
                    ? isTorre
                      ? 'ESCALINATA ▲'
                      : 'PORTAL ▲'
                    : `Enemigos ${hudState.enemiesLeft}/${Math.max(1, hudState.enemiesTotal || hudState.enemiesLeft)}`}
                </span>
                {hudState.activeSynergyIds.length > 0 && screen === 'PLAYING' ? (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => onOpenPause('synergies')}
                    aria-label="Ver sinergias activas de la run"
                    className="pointer-events-auto text-emerald-300 hover:text-emerald-200 active:scale-95 transition"
                  >
                    Sinergia ({hudState.activeSynergyIds.length})
                  </button>
                ) : (
                  <span className="text-emerald-300/90">
                    Sinergia ({hudState.activeSynergyIds.length})
                  </span>
                )}
              </div>
            </div>
            {hudState.encounterTag && (
              <div
                className="mt-0.5 text-[9px] font-black tracking-wide truncate max-w-[165px] portrait:max-w-[138px]"
                style={{
                  color: hudState.encounterAccent,
                  textShadow: '0 1px 2px rgba(0,0,0,0.95)',
                }}
              >
                {hudState.encounterIcon} {hudState.encounterTag}
              </div>
            )}
            {(hudState.spotModifier ||
              hudState.dailyTrainingBadge ||
              hudState.isDailySeedRun ||
              (hudState.weatherKind && hudState.weatherKind !== 'clear') ||
              (hudState.almostPerfectStreak || 0) >= 2 ||
              (hudState.goldenChestTimeLeft || 0) > 0 ||
              hudState.flashChallenge) && (
              <div className="mt-0.5 flex flex-wrap items-center justify-center gap-1 max-w-[260px]">
                {hudState.isDailySeedRun && (
                  <span className="px-1.5 py-px rounded bg-sky-950/90 border border-sky-400/60 text-[8px] font-black text-sky-200">
                    📅 Reto Diario
                  </span>
                )}
                {hudState.weatherKind && hudState.weatherKind !== 'clear' && (
                  <span
                    className="px-1.5 py-px rounded bg-[#070B14]/88 border text-[8px] font-bold"
                    style={{
                      borderColor: `${ROOM_WEATHER_META[hudState.weatherKind].accent}66`,
                      color: ROOM_WEATHER_META[hudState.weatherKind].accent,
                    }}
                  >
                    {ROOM_WEATHER_META[hudState.weatherKind].icon}{' '}
                    {ROOM_WEATHER_META[hudState.weatherKind].label}
                  </span>
                )}
                {(hudState.almostPerfectStreak || 0) >= 2 && (
                  <span className="px-1.5 py-px rounded bg-teal-950/90 border border-teal-400/60 text-[8px] font-black text-teal-200 tabular-nums">
                    🛡️ Racha ×{hudState.almostPerfectStreak}
                  </span>
                )}
                {(hudState.goldenChestTimeLeft || 0) > 0 && (
                  <span className="px-1.5 py-px rounded bg-amber-950/90 border border-amber-300 text-[8px] font-black text-amber-200 tabular-nums animate-pulse">
                    💰 Dorado {hudState.goldenChestTimeLeft}s
                  </span>
                )}
                {hudState.flashChallenge && (
                  <span
                    className={`px-1.5 py-px rounded border text-[8px] font-black tabular-nums truncate max-w-[210px] ${
                      hudState.flashChallenge.status === 'completed'
                        ? 'bg-emerald-950/90 border-emerald-400/70 text-emerald-200'
                        : hudState.flashChallenge.status === 'failed'
                        ? 'bg-rose-950/85 border-rose-500/50 text-rose-300'
                        : 'bg-[#090E19]/92 border-amber-400/60 text-amber-200'
                    }`}
                  >
                    {hudState.flashChallenge.icon}{' '}
                    {hudState.flashChallenge.status === 'completed'
                      ? `${hudState.flashChallenge.title} ✓`
                      : hudState.flashChallenge.status === 'failed'
                      ? `${hudState.flashChallenge.title} ✕`
                      : hudState.flashChallenge.id === 'flash_speed'
                      ? `${hudState.flashChallenge.title} ${Math.max(
                          0,
                          Math.ceil(
                            hudState.flashChallenge.timeLimitSec -
                              hudState.flashChallenge.elapsedSec
                          )
                        )}s`
                      : hudState.flashChallenge.id === 'flash_combo'
                      ? `Combo ${hudState.flashChallenge.progressValue}/${hudState.flashChallenge.targetValue}`
                      : hudState.flashChallenge.title}
                  </span>
                )}
                {hudState.spotModifier && (
                  <span
                    className="px-1.5 py-px rounded bg-[#070B14]/90 border text-[8px] font-black truncate max-w-[140px]"
                    style={{
                      borderColor: `${hudState.spotModifier.color}88`,
                      color: hudState.spotModifier.color,
                    }}
                    title={hudState.spotModifier.shortRule}
                  >
                    {hudState.spotModifier.label}
                  </span>
                )}
                {hudState.dailyTrainingBadge && (
                  <span className="px-1.5 py-px rounded bg-[#0B1715]/90 border border-emerald-400/50 text-[8px] font-black text-emerald-200 truncate max-w-[140px]">
                    {hudState.dailyTrainingBadge}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Top-Right: Secondary Fruits + Circular Pause / Audio / Fullscreen */}
          <div className="flex flex-col items-end gap-1 shrink-0 tabular-nums">
            <div className="flex items-center gap-1.5 portrait:gap-1">
              <div className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#090D16]/88 border border-[#3B475E]/85 text-[10px] font-black shadow-md">
                <span style={{ color: SECONDARY_CURRENCY_COLOR }}>
                  {SECONDARY_CURRENCY_ICON} {hudState.runSecondaryEarned}
                </span>
              </div>

              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  if (screen === 'PLAYING') {
                    onOpenPause('menu');
                  } else if (screen === 'PAUSED') {
                    onResumePlay();
                  }
                }}
                aria-label={screen === 'PAUSED' ? 'Reanudar juego' : 'Pausar juego'}
                className="pointer-events-auto h-8 w-8 portrait:h-7 portrait:w-7 sm:h-9 sm:w-9 rounded-full bg-[#090D16]/90 border border-[#475569] hover:border-[#2DD4BF] text-white flex items-center justify-center shadow-md active:scale-90 transition"
              >
                {screen === 'PAUSED' ? (
                  <Play className="w-3.5 h-3.5 portrait:w-3 portrait:h-3 text-[#2DD4BF]" />
                ) : (
                  <Pause className="w-3.5 h-3.5 portrait:w-3 portrait:h-3 text-white" />
                )}
              </button>

              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Silenciar audio' : 'Activar audio'}
                className="pointer-events-auto h-8 w-8 portrait:h-7 portrait:w-7 sm:h-9 sm:w-9 rounded-full bg-[#090D16]/90 border border-[#475569] flex items-center justify-center text-slate-100 shadow-md active:scale-90 transition"
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 portrait:w-3 portrait:h-3 text-[#2DD4BF]" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 portrait:w-3 portrait:h-3 text-slate-400" />
                )}
              </button>

              <HudSettingsButton
                compact
                showCameraSlider={false}
                className="pointer-events-auto h-8 w-8 portrait:h-7 portrait:w-7 sm:h-9 sm:w-9 rounded-full bg-[#090D16]/90 border border-[#475569] hover:border-[#2DD4BF] text-slate-100 flex items-center justify-center shadow-md active:scale-90 transition"
              />

              {canShowFullscreen && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={onToggleFullscreen}
                  aria-label={
                    isNativeFullscreen
                      ? 'Salir de pantalla completa'
                      : 'Pantalla completa'
                  }
                  className="pointer-events-auto h-8 w-8 portrait:h-7 portrait:w-7 sm:h-9 sm:w-9 rounded-full bg-[#090D16]/90 border border-[#475569] hover:border-[#2DD4BF] flex items-center justify-center text-slate-100 shadow-md active:scale-90 transition"
                >
                  {isNativeFullscreen ? (
                    <Minimize2 className="w-3.5 h-3.5 portrait:w-3 portrait:h-3 text-[#2DD4BF]" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5 portrait:w-3 portrait:h-3 text-slate-200" />
                  )}
                </button>
              )}
            </div>

            <div className="sm:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#090D16]/88 border border-[#3B475E]/85 text-[9.5px] portrait:text-[8.5px] font-black shadow-md">
              <span style={{ color: SECONDARY_CURRENCY_COLOR }}>
                {SECONDARY_CURRENCY_ICON} {hudState.runSecondaryEarned}
              </span>
            </div>
          </div>
        </div>

        {/* Active Temp Buff Timers + Terrain Combo Badge */}
        {(hudState.activeTempBuffs.length > 0 || hudState.terrainComboKind) && (
          <div className="flex flex-wrap items-center justify-center gap-1">
            {hudState.activeTempBuffs.map((tb) => (
              <span
                key={tb.id}
                className="px-2 py-0.5 rounded-full bg-[#070B14]/90 border text-[9px] font-black text-slate-100 shadow tabular-nums"
                style={{ borderColor: `${tb.accent}99` }}
              >
                {tb.icon} {tb.title} · {tb.remainingSec}s / {tb.remainingRooms}r
              </span>
            ))}
            {hudState.terrainComboKind && (
              <span className="px-2 py-0.5 rounded-full border border-teal-400/65 bg-[#061414]/92 text-[9px] font-black text-teal-200 shadow">
                {hudState.terrainComboKind === 'water'
                  ? '🌊 Combo Agua'
                  : hudState.terrainComboKind === 'wind'
                  ? '💨 Combo Viento'
                  : '❄️ Combo Hielo'}
              </span>
            )}
          </div>
        )}

        {/* Boss HP Strip */}
        {hudState.bossName && hudState.bossMaxHp > 0 && (
          <div className="mx-auto w-full max-w-[320px] rounded-lg border border-rose-500/45 bg-[#080B12]/90 px-2.5 py-1 shadow-lg">
            <div className="flex items-center justify-between text-[9.5px] font-black leading-none mb-0.5">
              <span className="text-rose-300 truncate">
                👑 {hudState.bossName.toUpperCase()} ({hudState.bossStage})
              </span>
              <span className="text-rose-200 shrink-0 ml-2 tabular-nums">
                {hudState.bossPhase2 ? '⚡F2+ · ' : ''}
                {hudState.bossHp}/{hudState.bossMaxHp}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#030406] border border-rose-900/60 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#E62129] via-[#F97316] to-[#FACC15] transition-[width] duration-150"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, (hudState.bossHp / hudState.bossMaxHp) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        )}
      </header>

      {/* Expired Temp Buff Brief Notice */}
      {screen === 'PLAYING' && hudState.expiredBuffTitle && (
        <div
          key={`exp_${hudState.expiredBuffTitle}`}
          className={`salas-banner-enter pointer-events-none fixed left-1/2 -translate-x-1/2 z-20 max-w-[88%] px-3 py-1 rounded-xl border border-amber-400/90 bg-[#241208]/95 text-[10.5px] font-black text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.4)] animate-pulse truncate ${
            hudState.bossName && hudState.bossMaxHp > 0 ? 'top-[104px]' : 'top-[78px]'
          }`}
        >
          ⏰ Mejora temporal expirada: {hudState.expiredBuffTitle}
        </div>
      )}

      {/* Upper-Center Relocated Portal / Staircase Button (strict non-overlapping safe zone) */}
      {screen === 'PLAYING' && hudState.portalOpen && (
        <div
          className={`pointer-events-none fixed left-1/2 -translate-x-1/2 z-20 flex justify-center ${
            hudState.bossName && hudState.bossMaxHp > 0 ? 'top-[128px]' : 'top-[98px]'
          }`}
        >
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onRoomClearedTransition}
            className="pointer-events-auto min-h-[36px] landscape:min-h-[30px] px-4 rounded-full border-2 border-teal-200 bg-teal-400 text-slate-950 font-black text-xs shadow-[0_0_22px_rgba(45,212,191,0.75)] active:scale-95 transition whitespace-nowrap animate-pulse"
          >
            {isTorre ? 'Subir Escalinata ▲' : 'Entrar al Portal ▲'}
          </button>
        </div>
      )}

      {/* Brief Status Banner */}
      {hudState.bannerText && screen === 'PLAYING' && !hudState.portalOpen && (
        <div
          key={`banner_${hudState.bannerText}`}
          className={`salas-banner-enter pointer-events-none fixed left-1/2 z-20 max-w-[82%] truncate px-2.5 py-0.5 rounded-md bg-[#05080F]/84 border text-[10px] font-bold tracking-wide text-slate-200 ${
            hudState.bossName && hudState.bossMaxHp > 0 ? 'top-[100px]' : 'top-[76px]'
          }`}
          style={{ borderColor: `${activeAccentColor}44` }}
        >
          {hudState.bannerText}
        </div>
      )}

      {/* Bottom Controls: Landscape layout preserved 100%, Portrait rearranged cleanly so ALL buttons fit inside safe-area bounds */}
      {screen === 'PLAYING' && (
        <div className="pointer-events-none fixed bottom-[max(12px,env(safe-area-inset-bottom))] portrait:bottom-[max(10px,env(safe-area-inset-bottom))] landscape:bottom-[max(8px,env(safe-area-inset-bottom))] portrait:left-[max(10px,env(safe-area-inset-left))] portrait:right-[max(10px,env(safe-area-inset-right))] landscape:left-[max(14px,env(safe-area-inset-left))] landscape:right-[max(14px,env(safe-area-inset-right))] landscape:sm:left-5 landscape:sm:right-5 z-20 flex items-end justify-between gap-2 portrait:gap-1.5">
          {/* Bottom-Left Cluster: Companion Chip + Dynamic Floating Joystick Hint */}
          <div
            style={
              hudScale === 1
                ? undefined
                : { transform: `scale(${hudScale})`, transformOrigin: 'bottom left' }
            }
            className="pointer-events-none flex flex-col items-start gap-2 portrait:gap-1 landscape:gap-1 shrink-0 pb-1 portrait:pb-0.5 portrait:max-w-[82px]"
          >
            {equippedPet && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className={`pointer-events-auto inline-flex items-center gap-1.5 portrait:gap-1 px-2.5 portrait:px-1.5 py-0.5 rounded-full bg-[#060A13]/90 border text-[9.5px] portrait:text-[8.5px] shadow-md transition ${
                  hudState.petReady
                    ? 'border-teal-300/80 shadow-[0_0_12px_rgba(45,212,191,0.35)]'
                    : 'border-slate-600/60'
                }`}
              >
                <PetAvatar
                  pet={equippedPet}
                  size="xs"
                  className="w-4 h-4 portrait:w-3.5 portrait:h-3.5 shrink-0"
                  force3DOnly
                />
                <span
                  className={`font-black tabular-nums whitespace-nowrap ${
                    hudState.petReady ? 'text-teal-300' : 'text-amber-300'
                  }`}
                >
                  {hudState.petReady ? '🐾 LISTO' : `🐾 ${hudState.petCdLeft}s`}
                </span>
              </div>
            )}

            <div
              className="pointer-events-none select-none text-left leading-tight pl-0.5 pt-1 portrait:pt-0.5"
              style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
            >
              <div className="text-[10px] portrait:text-[9px] sm:text-[10.5px] landscape:text-[8.5px] font-black text-white/95 whitespace-nowrap">
                Joystick Móvil
              </div>
              <div className="text-[8.5px] portrait:text-[7.5px] landscape:hidden font-bold text-slate-300/90">
                Desplazar
              </div>
            </div>
          </div>

          {/* Bottom-Right Cluster: Preserved single-row arch in Landscape; compact 2-row corner grid in Portrait */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            style={
              hudScale === 1
                ? undefined
                : { transform: `scale(${hudScale})`, transformOrigin: 'bottom right' }
            }
            className="pointer-events-auto shrink-0 flex items-end gap-2 sm:gap-2.5 portrait:grid portrait:grid-cols-[auto_auto] portrait:items-start portrait:justify-items-end portrait:gap-x-1.5 portrait:gap-y-1 touch-none"
          >
            {/* CARGAR KI */}
            <div className="flex flex-col items-center gap-0.5 pb-1 portrait:pb-0 portrait:col-start-1 portrait:row-start-1 portrait:w-[44px]">
              <button
                type="button"
                disabled={kiLocked}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onKiChargeStart();
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  onKiChargeEnd();
                }}
                onPointerCancel={() => onKiChargeEnd()}
                onPointerLeave={() => onKiChargeEnd()}
                onLostPointerCapture={() => onKiChargeEnd()}
                title={
                  kiLocked
                    ? 'Bloqueado: requiere enemigos vivos en combate'
                    : 'Mantén para cargar Energía Definitiva'
                }
                className={`pointer-events-auto relative w-[56px] h-[56px] sm:w-[62px] sm:h-[62px] portrait:w-[38px] portrait:h-[38px] landscape:w-[46px] landscape:h-[46px] rounded-full border-2 flex flex-col items-center justify-center transition-transform select-none touch-none ${
                  kiLocked
                    ? 'bg-[#0C121D]/90 border-slate-700/80 text-slate-400 opacity-65 cursor-not-allowed'
                    : hudState.isChargingKi
                    ? 'bg-[radial-gradient(circle_at_50%_40%,#38BDF8,#0369A1_78%)] border-[#BAE6FD] text-white shadow-[0_0_24px_rgba(56,189,248,0.85)] scale-95'
                    : 'bg-[radial-gradient(circle_at_50%_40%,#0EA5E9,#0B2742_82%)] border-[#7DD3FC] text-white shadow-[0_0_16px_rgba(14,165,233,0.5)] active:scale-95'
                }`}
              >
                <span className="text-[9.5px] sm:text-[10.5px] portrait:text-[7.5px] landscape:text-[8px] font-black uppercase leading-tight tracking-tight text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  CARGAR
                  <br />
                  KI
                </span>
                {kiLocked && (
                  <span className="text-[6.5px] portrait:text-[5.5px] font-black text-slate-300 mt-0.5 portrait:mt-0 leading-none">
                    🔒 BLOQ
                  </span>
                )}
              </button>
              <span
                className="text-[7.5px] sm:text-[8px] portrait:text-[7px] landscape:hidden font-black text-sky-200 leading-none text-center whitespace-nowrap"
                style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
              >
                Cargar Ki
              </span>
            </div>

            {/* Staggered Arch: Ataque 1, Ataque 2, Ataque 3 (tucked compact & low toward bottom-right in portrait) */}
            <div className="flex items-end gap-1.5 sm:gap-2 portrait:col-span-2 portrait:row-start-2 portrait:justify-self-end portrait:gap-1.5 landscape:gap-1.5">
              {/* ATAQUE 1 - BÁSICO (Strictly Manual Pointer Input Only) */}
              <div className="flex flex-col items-center gap-0.5 w-[60px] sm:w-[68px] portrait:w-[60px] landscape:w-[52px] pb-0.5 portrait:pb-0">
                <span className="text-[6.5px] sm:text-[7.5px] portrait:text-[6px] landscape:text-[6.5px] font-black uppercase tracking-tight text-slate-100 leading-none text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  ATAQUE 1 - BÁSICO
                </span>
                <button
                  type="button"
                  onPointerDown={onBasicPointerDown}
                  onPointerUp={(e) => onBasicPointerEnd(e, false)}
                  onPointerCancel={(e) => onBasicPointerEnd(e, false)}
                  onPointerLeave={(e) => onBasicPointerEnd(e, true)}
                  onLostPointerCapture={(e) => onBasicPointerEnd(e, false)}
                  title={`Ataque 1: ${hudState.basicName} (Toca o mantén para ráfaga manual)`}
                  className="relative w-[52px] h-[52px] sm:w-[58px] sm:h-[58px] portrait:w-[44px] portrait:h-[44px] landscape:w-[44px] landscape:h-[44px] rounded-full border-2 border-slate-200/90 bg-[radial-gradient(circle_at_35%_30%,#38BDF8,#1E3A8A_65%,#091326_100%)] text-white shadow-[0_0_16px_rgba(56,189,248,0.45)] flex items-center justify-center active:scale-90 transition-transform select-none touch-none"
                >
                  <Swords className="w-5 h-5 sm:w-6 sm:h-6 portrait:w-4.5 portrait:h-4.5 landscape:w-4 landscape:h-4 text-sky-100 drop-shadow" />
                </button>
                <div
                  className="text-center w-full leading-tight"
                  style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                >
                  <div className="text-[8px] sm:text-[9px] portrait:text-[7.5px] landscape:text-[8px] font-black text-white truncate">
                    {hudState.basicName}
                  </div>
                  <div className="text-[6.5px] sm:text-[7px] portrait:text-[6px] landscape:hidden font-bold text-slate-300 truncate">
                    Mantén o Toca
                  </div>
                </div>
              </div>

              {/* ATAQUE 2 - ESPECIAL */}
              <div className="flex flex-col items-center gap-0.5 w-[64px] sm:w-[74px] portrait:w-[64px] landscape:w-[56px] pb-[28px] sm:pb-[36px] portrait:pb-[6px] portrait:sm:pb-[8px] landscape:pb-[16px]">
                <span className="text-[6.5px] sm:text-[7.5px] portrait:text-[6px] landscape:text-[6.5px] font-black uppercase tracking-tight text-sky-100 leading-none text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  ATAQUE 2 - ESPECIAL
                </span>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onSpecialClick();
                  }}
                  title={`Ataque 2: ${hudState.specialName} (Carga con daño · min ${hudState.specialThreshold}%)`}
                  className={`relative w-[56px] h-[56px] sm:w-[64px] sm:h-[64px] portrait:w-[46px] portrait:h-[46px] landscape:w-[46px] landscape:h-[46px] rounded-full border-2 flex items-center justify-center transition-transform select-none touch-none ${
                    specialReady
                      ? 'bg-[radial-gradient(circle_at_45%_40%,#67E8F9,#0284C7_62%,#0C4A6E_100%)] border-amber-300 text-white shadow-[0_0_22px_rgba(56,189,248,0.82)] ring-2 ring-cyan-300/40 active:scale-90'
                      : 'bg-[#08131E]/92 border-sky-900/80 text-slate-400'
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
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="2.8"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r="21.5"
                      fill="none"
                      stroke={specialReady ? '#FACC15' : '#38BDF8'}
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={135.09}
                      strokeDashoffset={
                        135.09 * (1 - Math.max(0, Math.min(100, hudState.specialCharge)) / 100)
                      }
                    />
                  </svg>
                  <Zap
                    className={`relative z-10 w-5.5 h-5.5 sm:w-6 sm:h-6 portrait:w-4.5 portrait:h-4.5 landscape:w-4.5 landscape:h-4.5 ${
                      specialReady ? 'text-white' : 'text-sky-400/75'
                    }`}
                  />
                </button>
                <div
                  className="text-center w-full leading-tight"
                  style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                >
                  <div className="text-[8px] sm:text-[9px] portrait:text-[7.5px] landscape:text-[8px] font-black text-white truncate">
                    {hudState.specialName}
                  </div>
                  <div
                    className={`text-[6.5px] sm:text-[7px] portrait:text-[6px] font-bold truncate ${
                      specialReady ? 'text-emerald-300' : 'text-slate-300'
                    }`}
                  >
                    {specialReady
                      ? 'Carga con Daño (READY)'
                      : `Daño ${hudState.specialCharge}/${hudState.specialThreshold}%`}
                  </div>
                </div>
              </div>

              {/* ATAQUE 3 - DEFINITIVA */}
              <div className="flex flex-col items-center gap-0.5 w-[66px] sm:w-[76px] portrait:w-[66px] landscape:w-[56px] pb-[48px] sm:pb-[58px] portrait:pb-[12px] portrait:sm:pb-[14px] landscape:pb-[24px]">
                <span className="text-[6.5px] sm:text-[7.5px] portrait:text-[6px] landscape:text-[6.5px] font-black uppercase tracking-tight text-amber-200 leading-none text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  ATAQUE 3 - DEFINITIVA
                </span>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onUltimateClick();
                  }}
                  disabled={!ultimateReady}
                  title={`Ataque 3: ${hudState.ultimateName} — ${hudState.ultimateEffect}`}
                  className={`relative w-[58px] h-[58px] sm:w-[66px] sm:h-[66px] portrait:w-[48px] portrait:h-[48px] landscape:w-[48px] landscape:h-[48px] rounded-full border-2 flex items-center justify-center transition-transform select-none touch-none ${
                    ultimateReady
                      ? 'bg-[radial-gradient(circle_at_50%_45%,#E0F2FE,#38BDF8_52%,#0284C7_100%)] border-amber-300 text-white shadow-[0_0_24px_rgba(250,204,21,0.85)] active:scale-90'
                      : 'bg-[#12101A]/92 border-amber-900/65 text-slate-400'
                  }`}
                >
                  {ultimateReady && (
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
                    <circle
                      cx="24"
                      cy="24"
                      r="21.5"
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="2.8"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r="21.5"
                      fill="none"
                      stroke={hudState.ultimateCharge >= 100 ? '#FACC15' : '#FB923C'}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeDasharray={135.09}
                      strokeDashoffset={
                        135.09 * (1 - Math.max(0, Math.min(100, hudState.ultimateCharge)) / 100)
                      }
                    />
                  </svg>
                  <Flame
                    className={`relative z-10 w-6 h-6 sm:w-6.5 sm:h-6.5 portrait:w-5 portrait:h-5 landscape:w-4.5 landscape:h-4.5 ${
                      hudState.ultimateCharge >= 100 ? 'text-white' : 'text-amber-400/75'
                    }`}
                  />
                </button>
                <div
                  className="text-center w-full leading-tight"
                  style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                >
                  <div className="text-[8px] sm:text-[9px] portrait:text-[7.5px] landscape:text-[8px] font-black text-amber-200 truncate">
                    {hudState.ultimateName}
                  </div>
                  <div
                    className={`text-[6.5px] sm:text-[7px] portrait:text-[6px] font-bold truncate ${
                      hudState.ultimateCharge >= 100 ? 'text-amber-300' : 'text-slate-300'
                    }`}
                  >
                    {hudState.ultimateCharge >= 100
                      ? 'Carga con Ki (READY)'
                      : `Cargar Ki ${hudState.ultimateCharge}%`}
                  </div>
                </div>
              </div>
            </div>

            {/* Far-Right Utility Column (Landscape) / Upper-Right Horizontal Row (Portrait): Orbe, Dash, Esquiva Justa */}
            <div className="flex flex-col items-end gap-1 pb-0.5 portrait:col-start-2 portrait:row-start-1 portrait:flex-row portrait:items-start portrait:gap-1.5 portrait:pb-0">
              <div className="flex flex-col items-center gap-0.5 w-[46px] sm:w-[50px] portrait:w-[40px] landscape:w-[40px]">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onOrbClick();
                  }}
                  disabled={hudState.orbCharges <= 0}
                  title={hudState.orbName ? `${hudState.orbName}` : 'Orbe de poder'}
                  className={`w-[40px] h-[40px] sm:w-[44px] sm:h-[44px] portrait:w-[36px] portrait:h-[36px] landscape:w-[34px] landscape:h-[34px] rounded-full border-2 flex items-center justify-center transition-transform select-none touch-none ${
                    hudState.orbCharges > 0
                      ? 'bg-[radial-gradient(circle_at_35%_35%,#7DD3FC,#1E40AF_78%)] border-sky-200 text-white shadow-[0_0_16px_rgba(56,189,248,0.72)] ring-1 ring-sky-300/45 active:scale-90'
                      : 'bg-[#090D16]/85 border-slate-700/75 text-slate-500 opacity-70'
                  }`}
                >
                  <span className="text-sm sm:text-base portrait:text-xs landscape:text-xs leading-none">
                    {hudState.orbIcon || '💠'}
                  </span>
                </button>
                <span
                  className="text-[8px] sm:text-[8.5px] portrait:text-[7px] landscape:text-[7px] font-black text-sky-200 truncate w-full text-center tabular-nums"
                  style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                >
                  Orbe ({hudState.orbCharges})
                </span>
              </div>

              <div className="flex items-end portrait:items-start gap-1 sm:gap-1.5 portrait:gap-1.5">
                {/* Dash */}
                <div className="flex flex-col items-center gap-0.5 w-[46px] sm:w-[50px] portrait:w-[40px] landscape:w-[40px]">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onDashClick();
                    }}
                    title="Impulso rápido direccional"
                    className={`relative w-[40px] h-[40px] sm:w-[44px] sm:h-[44px] portrait:w-[36px] portrait:h-[36px] landscape:w-[34px] landscape:h-[34px] rounded-full border-2 flex items-center justify-center transition-transform select-none touch-none ${
                      dashReady
                        ? 'bg-gradient-to-br from-teal-400 to-emerald-700 border-teal-200 text-white shadow-[0_0_16px_rgba(45,212,191,0.68)] active:scale-90'
                        : 'bg-[#081214]/92 border-slate-700 text-slate-400'
                    }`}
                  >
                    <svg
                      viewBox="0 0 40 40"
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] -rotate-90"
                    >
                      <circle
                        cx="20"
                        cy="20"
                        r="17.5"
                        fill="none"
                        stroke="rgba(255,255,255,0.12)"
                        strokeWidth="2.4"
                      />
                      <circle
                        cx="20"
                        cy="20"
                        r="17.5"
                        fill="none"
                        stroke={dashReady ? '#5EEAD4' : '#2DD4BF'}
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeDasharray={109.96}
                        strokeDashoffset={
                          109.96 * (1 - Math.max(0, Math.min(100, hudState.dashReadyPct)) / 100)
                        }
                      />
                    </svg>
                    <Compass className="relative z-10 w-4 h-4 sm:w-4.5 sm:h-4.5 portrait:w-3.5 portrait:h-3.5 landscape:w-3.5 landscape:h-3.5" />
                  </button>
                  <span
                    className={`text-[7.5px] sm:text-[8px] portrait:text-[6.5px] landscape:text-[7px] font-black leading-tight text-center truncate w-full ${
                      dashReady ? 'text-emerald-300' : 'text-slate-300'
                    }`}
                    style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                  >
                    Dash
                    <br />
                    {dashReady ? 'READY' : `${hudState.dashCdLeft}s`}
                  </span>
                </div>

                {/* Esquiva Justa */}
                <div className="flex flex-col items-center gap-0.5 w-[48px] sm:w-[52px] portrait:w-[48px] landscape:w-[40px]">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onJustDodgeClick();
                    }}
                    title="Esquiva Justa + Slow-Mo táctico"
                    className={`relative w-[40px] h-[40px] sm:w-[44px] sm:h-[44px] portrait:w-[36px] portrait:h-[36px] landscape:w-[34px] landscape:h-[34px] rounded-full border-2 flex items-center justify-center transition-transform select-none touch-none ${
                      hudState.isJustDodging || hudState.justDodgeEmpowered
                        ? 'bg-gradient-to-br from-cyan-400 to-teal-600 border-amber-300 text-white shadow-[0_0_18px_rgba(45,212,191,0.85)] scale-95'
                        : hudState.justDodgeReady
                        ? 'bg-gradient-to-br from-violet-500 to-purple-800 border-amber-300 text-white shadow-[0_0_16px_rgba(167,139,250,0.68)] active:scale-90'
                        : 'bg-[#110D1B]/92 border-slate-700 text-slate-400'
                    }`}
                  >
                    <svg
                      viewBox="0 0 40 40"
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] -rotate-90"
                    >
                      <circle
                        cx="20"
                        cy="20"
                        r="17.5"
                        fill="none"
                        stroke="rgba(255,255,255,0.12)"
                        strokeWidth="2.4"
                      />
                      <circle
                        cx="20"
                        cy="20"
                        r="17.5"
                        fill="none"
                        stroke={hudState.justDodgeReady ? '#FACC15' : '#A78BFA'}
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeDasharray={109.96}
                        strokeDashoffset={
                          109.96 * (1 - Math.max(0, Math.min(100, hudState.justDodgeReadyPct)) / 100)
                        }
                      />
                    </svg>
                    <Shield className="relative z-10 w-4 h-4 sm:w-4.5 sm:h-4.5 portrait:w-3.5 portrait:h-3.5 landscape:w-3.5 landscape:h-3.5" />
                  </button>
                  <span
                    className={`text-[7.5px] sm:text-[8px] portrait:text-[6.5px] landscape:text-[7px] font-black leading-tight text-center truncate w-full ${
                      hudState.justDodgeReady ? 'text-emerald-300' : 'text-slate-300'
                    }`}
                    style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                  >
                    Esquiva Justa
                    <br />
                    {hudState.justDodgeReady ? 'READY' : `${hudState.justDodgeCdLeft}s`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOSS TAP-CLASH DISPUTE OVERLAY */}
      {screen === 'PLAYING' && clashOverlay && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed inset-0 z-30 bg-[#030509]/72 flex flex-col items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border-2 border-amber-400/80 bg-[#080C16]/95 p-4 text-center space-y-3 shadow-[0_0_40px_rgba(250,204,21,0.38)]">
            <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider">
              <span className="text-cyan-300 truncate max-w-[42%]">
                {clashOverlay.playerMoveName}
              </span>
              <span className="text-amber-300 animate-pulse">⚔️ DISPUTA</span>
              <span className="text-rose-400 truncate max-w-[42%]">
                {clashOverlay.bossMoveName}
              </span>
            </div>

            <div className="relative h-5 w-full rounded-full overflow-hidden border border-slate-700 bg-rose-950/90">
              <div
                className="h-full transition-all duration-75 rounded-l-full"
                style={{
                  width: `${Math.max(4, Math.min(96, clashOverlay.playerPower))}%`,
                  background: `linear-gradient(90deg, ${clashOverlay.color}, #FACC15)`,
                }}
              />
              <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white drop-shadow">
                {clashOverlay.playerPower >= 52 ? 'VENTAJA TUYA' : '¡EMPUJA!'} ·{' '}
                {clashOverlay.playerPower}%
              </div>
            </div>

            <div className="text-[11px] font-bold text-slate-300 tabular-nums">
              Resolución en {clashOverlay.timeLeft.toFixed(1)}s
            </div>

            <button
              type="button"
              onPointerDown={onClashTap}
              className="w-full min-h-[60px] rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 text-slate-950 font-black text-base uppercase tracking-wider shadow-[0_0_24px_rgba(245,158,11,0.7)] active:scale-95 transition-transform select-none touch-none"
            >
              ⚡ ¡TOCA RÁPIDO PARA GANAR!
            </button>
          </div>
        </div>
      )}
    </>
  );
}
