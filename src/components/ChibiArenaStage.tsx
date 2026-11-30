import { useMemo, type MutableRefObject, type PointerEventHandler } from 'react';
import type { MiniPetDef } from '../data/petsCatalog';
import type {
  ArenaBiomeTheme,
  ArenaObstacle,
  ChibiVisualProfile,
} from '../data/roomVisualCatalog';
import { getArenaAssetPath } from '../data/sagasCatalog';
import type { AnimeAccessoryDef } from '../types/animefit';
import { ChibiFigurine, ChibiPetFigurine } from './ChibiFigurine';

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
  bossPhase2: boolean;
}

export interface FighterDomNodes {
  container: HTMLDivElement | null;
  body: HTMLDivElement | null;
  shadow: HTMLDivElement | null;
  flash: HTMLDivElement | null;
  aura: HTMLDivElement | null;
  hpFill: HTMLDivElement | null;
  phase2Badge: HTMLSpanElement | null;
}

export interface PetDomNodes {
  container: HTMLDivElement | null;
  body: HTMLDivElement | null;
  flash: HTMLDivElement | null;
  shockwave: HTMLDivElement | null;
}

export interface ArenaDomRegistry {
  stageRoot: HTMLDivElement | null;
  playfield: HTMLDivElement | null;
  telegraphLayer: HTMLDivElement | null;
  reticle: HTMLDivElement | null;
  projLayer: HTMLDivElement | null;
  particleLayer: HTMLDivElement | null;
  floatLayer: HTMLDivElement | null;
  joystickWrap: HTMLDivElement | null;
  joystickKnob: HTMLDivElement | null;
  player: FighterDomNodes;
  pet: PetDomNodes;
  enemies: Map<number, FighterDomNodes>;
}

export interface ChibiArenaStageProps {
  arenaW: number;
  arenaH: number;
  wallPad: number;
  wallTop: number;
  theme: ArenaBiomeTheme;
  obstacles: ArenaObstacle[];
  portalOpen: boolean;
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
  domRegistryRef: MutableRefObject<ArenaDomRegistry>;
  onPointerDown: PointerEventHandler<HTMLDivElement>;
  onPointerMove: PointerEventHandler<HTMLDivElement>;
  onPointerUp: PointerEventHandler<HTMLDivElement>;
  onPointerCancel: PointerEventHandler<HTMLDivElement>;
}

function ClanEmblemBackdrop({
  emblemType,
  color,
}: {
  emblemType: ArenaBiomeTheme['emblemType'];
  color: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className="w-28 h-28 opacity-20 pointer-events-none select-none"
      aria-hidden="true"
    >
      {emblemType === 'leaf' && (
        <g fill="none" stroke={color} strokeWidth="5" strokeLinecap="round">
          <path d="M62 28 A22 22 0 1 0 70 64 A12 12 0 1 1 52 44" />
          <path d="M72 60 L88 78 M36 26 L26 12" />
        </g>
      )}
      {emblemType === 'capsule_z' && (
        <g fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="50" cy="50" r="36" />
          <path d="M30 30 L70 30 L30 70 L70 70" />
        </g>
      )}
      {emblemType === 'pirate_marine' && (
        <g fill="none" stroke={color} strokeWidth="5" strokeLinecap="round">
          <circle cx="50" cy="46" r="18" />
          <path d="M24 24 L76 76 M76 24 L24 76" />
        </g>
      )}
      {emblemType === 'demon_ward' && (
        <g fill="none" stroke={color} strokeWidth="5" strokeLinejoin="round">
          <polygon points="50,14 84,50 50,86 16,50" />
          <circle cx="50" cy="50" r="12" />
        </g>
      )}
      {emblemType === 'uchiha_rune' && (
        <g fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M28 48 A22 22 0 1 1 72 48 L50 74 Z" />
          <line x1="50" y1="74" x2="50" y2="90" />
        </g>
      )}
    </svg>
  );
}

function ArenaObstacle3D({ obs }: { obs: ArenaObstacle }) {
  if (obs.kind === 'stone') {
    return (
      <div
        className="pointer-events-none absolute"
        style={{
          left: obs.x,
          top: obs.y,
          width: obs.w,
          height: obs.h,
          zIndex: Math.round(obs.y + obs.h * 0.65),
        }}
      >
        {/* Ground 3D Shadow */}
        <div
          className="absolute -inset-x-1.5 -bottom-2 h-4 rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(2,6,23,0.75) 0%, transparent 74%)',
          }}
        />
        {/* Beveled 3D Rock Base Fallback + High-Res 3D Stone PNG */}
        <div
          className="absolute inset-0 rounded-xl"
          style={{
            background:
              'linear-gradient(150deg, #94A3B8 0%, #475569 48%, #1E293B 100%)',
            boxShadow:
              'inset 0 3px 4px rgba(255,255,255,0.28), inset 0 -5px 8px rgba(0,0,0,0.6), 0 8px 14px rgba(0,0,0,0.55)',
          }}
        />
        <img
          src="/assets/chibi/obstacles/stone.png"
          alt="Roca 3D"
          draggable={false}
          className="relative w-full object-contain -translate-y-2.5 scale-[1.16] select-none"
          style={{
            height: obs.h + 10,
            filter: 'drop-shadow(0 8px 10px rgba(0,0,0,0.68))',
          }}
        />
      </div>
    );
  }

  if (obs.kind === 'water') {
    return (
      <div
        className="pointer-events-none absolute"
        style={{
          left: obs.x,
          top: obs.y,
          width: obs.w,
          height: obs.h,
          zIndex: Math.round(obs.y + 4),
        }}
      >
        {/* Wet Stone Rim & Pool Depth */}
        <div
          className="absolute inset-0 rounded-[46%]"
          style={{
            background:
              'radial-gradient(ellipse at 45% 40%, #38BDF8aa 0%, #0284C7aa 58%, #0F172Acc 100%)',
            boxShadow:
              'inset 0 4px 10px rgba(2,6,23,0.7), 0 0 16px rgba(56,189,248,0.28)',
          }}
        />
        <img
          src="/assets/chibi/obstacles/water.png"
          alt="Estanque 3D"
          draggable={false}
          className="relative w-full h-full object-fill rounded-[42%] select-none"
          style={{
            filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.55))',
          }}
        />
        {/* Animated Water Ripples */}
        <div
          className="absolute inset-2 rounded-[50%] border border-sky-200/70 chibi-water-ripple"
        />
        <div
          className="absolute inset-3 rounded-[50%] border border-cyan-100/55 chibi-water-ripple"
          style={{ animationDelay: '0.9s' }}
        />
      </div>
    );
  }

  // LAVA CRATER
  return (
    <div
      className="pointer-events-none absolute"
      style={{
        left: obs.x,
        top: obs.y,
        width: obs.w,
        height: obs.h,
        zIndex: Math.round(obs.y + 5),
      }}
    >
      {/* Incandescent Magma Glow */}
      <div
        className="absolute -inset-2.5 rounded-full chibi-lava-core"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(251,146,60,0.55) 0%, rgba(239,68,68,0.22) 55%, transparent 78%)',
        }}
      />
      <div
        className="absolute inset-0 rounded-[44%]"
        style={{
          background:
            'radial-gradient(ellipse at center, #FACC15 0%, #EA580C 52%, #1C1917 95%)',
          boxShadow:
            'inset 0 4px 10px rgba(0,0,0,0.72), 0 0 18px rgba(249,115,22,0.5)',
        }}
      />
      <img
        src="/assets/chibi/obstacles/lava.png"
        alt="Lava 3D"
        draggable={false}
        className="relative w-full h-full object-fill rounded-[42%] select-none"
        style={{
          filter: 'drop-shadow(0 5px 10px rgba(0,0,0,0.68))',
        }}
      />
      {/* Rising Ember Sparks */}
      <span
        className="absolute left-[28%] top-[45%] w-1.5 h-1.5 rounded-full bg-amber-300 chibi-ember-rise"
        style={{ boxShadow: '0 0 6px #FACC15' }}
      />
      <span
        className="absolute left-[66%] top-[52%] w-1.5 h-1.5 rounded-full bg-orange-400 chibi-ember-rise"
        style={{ animationDelay: '0.55s', boxShadow: '0 0 6px #FB923C' }}
      />
      <span
        className="absolute left-[48%] top-[36%] w-1 h-1 rounded-full bg-yellow-100 chibi-ember-rise"
        style={{ animationDelay: '1.1s', boxShadow: '0 0 5px #FEF08A' }}
      />
    </div>
  );
}

export function ChibiArenaStage({
  arenaW,
  arenaH,
  wallPad,
  wallTop,
  theme,
  obstacles,
  portalOpen,
  playerMeta,
  enemies,
  equippedPet,
  domRegistryRef,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}: ChibiArenaStageProps) {
  const arenaAsset = useMemo(
    () => getArenaAssetPath(theme.backdropKey || 'konoha'),
    [theme.backdropKey]
  );

  const innerW = arenaW - wallPad * 2;
  const innerH = arenaH - wallPad - wallTop;

  const projectilePool = useMemo(() => Array.from({ length: 56 }, (_, i) => i), []);
  const particlePool = useMemo(() => Array.from({ length: 80 }, (_, i) => i), []);
  const floatPool = useMemo(() => Array.from({ length: 18 }, (_, i) => i), []);
  const telegraphPool = useMemo(() => Array.from({ length: 10 }, (_, i) => i), []);

  return (
    <div
      ref={(el) => {
        domRegistryRef.current.stageRoot = el;
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      className="absolute inset-0 overflow-hidden touch-none select-none cursor-crosshair"
    >
      {/* Full-Viewport Edge-to-Edge 3D Biome Backdrop */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 28%, ${theme.accentColor}26 0%, ${theme.wallSide} 48%, #04060B 100%)`,
        }}
      >
        {!arenaAsset.isTexturedFloor && (
          <img
            src={arenaAsset.src}
            alt={theme.name}
            draggable={false}
            className="w-full h-full object-cover opacity-85"
            style={{
              filter: 'brightness(0.88) saturate(1.06)',
            }}
          />
        )}
        {/* Atmospheric Vignette & Tier Tint Overlay */}
        <div
          className="absolute inset-0"
          style={{
            background: `${theme.tintOverlay || 'transparent'}`,
            boxShadow: 'inset 0 0 90px rgba(2,6,23,0.72)',
          }}
        />
      </div>

      {/* Centered & Responsive 420x660 3D Courtyard Playfield */}
      <div
        ref={(el) => {
          domRegistryRef.current.playfield = el;
        }}
        className="pointer-events-none absolute top-0 left-0 origin-top-left will-change-transform"
        style={{
          width: arenaW,
          height: arenaH,
        }}
      >
        {/* Outer 3D Beveled Masonry Courtyard Frame */}
        <div
          className="absolute rounded-2xl overflow-hidden"
          style={{
            left: wallPad - 10,
            top: wallTop - 16,
            width: innerW + 20,
            height: innerH + 26,
            background: `linear-gradient(180deg, ${theme.wallTop} 0%, ${theme.wallSide} 100%)`,
            boxShadow:
              '0 22px 48px rgba(0,0,0,0.82), inset 0 3px 5px rgba(255,255,255,0.28), inset 0 -10px 20px rgba(0,0,0,0.6)',
          }}
        />

        {/* Inner 3D Recessed Arena Floor */}
        <div
          className="absolute rounded-xl overflow-hidden"
          style={{
            left: wallPad,
            top: wallTop,
            width: innerW,
            height: innerH,
            background: arenaAsset.isTexturedFloor
              ? `url(${arenaAsset.src}) center / 170px 170px repeat`
              : `linear-gradient(180deg, ${theme.floorBase}c8 0%, ${theme.floorAlt}d8 100%)`,
            boxShadow:
              'inset 0 12px 26px rgba(0,0,0,0.58), inset 0 -8px 20px rgba(0,0,0,0.45), inset 0 0 0 2px rgba(255,255,255,0.08)',
          }}
        >
          {/* Subtle 3D Stone Tile Perspective Grid */}
          <div
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.34) 1px, transparent 1px)',
              backgroundSize: '47.5px 47.5px',
            }}
          />

          {/* Subtle Tier Tint Overlay Inside Courtyard */}
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: theme.tintOverlay || 'transparent',
            }}
          />

          {/* Center Clan Emblem */}
          <div className="absolute inset-0 flex items-center justify-center">
            <ClanEmblemBackdrop
              emblemType={theme.emblemType}
              color={theme.accentColor}
            />
          </div>
        </div>

        {/* 3D Corner Stone Pillars */}
        {[
          { left: wallPad - 12, top: wallTop - 16 },
          { left: arenaW - wallPad - 12, top: wallTop - 16 },
          { left: wallPad - 12, top: arenaH - wallPad - 10 },
          { left: arenaW - wallPad - 12, top: arenaH - wallPad - 10 },
        ].map((pillar, idx) => (
          <div
            key={idx}
            className="absolute w-6 h-7 rounded-md"
            style={{
              left: pillar.left,
              top: pillar.top,
              background: `linear-gradient(155deg, ${theme.wallTop} 0%, ${theme.wallSide} 100%)`,
              boxShadow:
                'inset 0 2px 3px rgba(255,255,255,0.35), 0 6px 12px rgba(0,0,0,0.7)',
            }}
          />
        ))}

        {/* Top Center Archero Exit Portal Gate (3D Stone Arch + Vortex) */}
        <div
          className="absolute -translate-x-1/2 flex flex-col items-center"
          style={{
            left: arenaW / 2,
            top: wallTop - 20,
            zIndex: 35,
          }}
        >
          <div
            className="relative w-20 h-11 rounded-t-full flex items-end justify-center overflow-hidden"
            style={{
              background: `linear-gradient(180deg, ${theme.wallTop} 0%, ${theme.wallSide} 100%)`,
              boxShadow: portalOpen
                ? `0 0 26px ${theme.portalGlow}, inset 0 2px 4px rgba(255,255,255,0.35)`
                : '0 6px 14px rgba(0,0,0,0.75), inset 0 2px 4px rgba(255,255,255,0.2)',
            }}
          >
            {/* Inner Portal Opening */}
            <div
              className="w-12 h-8 rounded-t-full relative overflow-hidden flex items-center justify-center"
              style={{
                background: portalOpen
                  ? `radial-gradient(circle at 50% 60%, #FFFFFF 0%, ${theme.portalGlow} 42%, ${theme.portalColor} 85%, #020617 100%)`
                  : 'radial-gradient(circle at 50% 60%, #1E293B 0%, #090D16 80%)',
                boxShadow: portalOpen
                  ? `inset 0 0 12px #FFFFFF, 0 0 18px ${theme.portalColor}`
                  : 'inset 0 4px 8px rgba(0,0,0,0.85)',
              }}
            >
              {portalOpen && (
                <div
                  className="w-10 h-10 rounded-full border-2 border-dashed border-white/80 chibi-portal-swirl"
                />
              )}
            </div>
          </div>

          {portalOpen && (
            <div
              className="mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider text-slate-950 shadow-lg"
              style={{
                backgroundColor: theme.portalGlow,
                boxShadow: `0 0 12px ${theme.portalColor}`,
              }}
            >
              Portal ▲
            </div>
          )}
        </div>

        {/* 3D Terrain Obstacles (Stones, Water, Lava) */}
        {obstacles.map((obs) => (
          <ArenaObstacle3D key={obs.id} obs={obs} />
        ))}

        {/* Enemy Telegraphs Layer (60fps Imperative DOM) */}
        <div
          ref={(el) => {
            domRegistryRef.current.telegraphLayer = el;
          }}
          className="pointer-events-none absolute inset-0"
          style={{ zIndex: 25 }}
        >
          {telegraphPool.map((idx) => (
            <div
              key={idx}
              className="absolute top-0 left-0 will-change-transform"
              style={{ display: 'none' }}
            />
          ))}
        </div>

        {/* Target Lock Reticle on Nearest Enemy */}
        <div
          ref={(el) => {
            domRegistryRef.current.reticle = el;
          }}
          className="pointer-events-none absolute top-0 left-0 rounded-full chibi-target-spin"
          style={{
            display: 'none',
            width: 44,
            height: 24,
            border: '2px dashed #FACC15',
            boxShadow: '0 0 10px rgba(250,204,21,0.55)',
            zIndex: 28,
          }}
        />

        {/* Chibi Enemies & Bosses (Mounted per Wave, 60fps Transform Refs) */}
        {enemies.map((e) => (
          <ChibiFigurine
            key={e.id}
            charId={e.charId}
            name={e.name}
            stageName={e.stageName}
            stageIndex={e.stageIndex}
            effectiveLevel={e.effectiveLevel}
            profile={e.profile}
            radius={e.radius}
            levelLabel={e.levelDisplay}
            initialHpPct={e.hpPct}
            isPlayer={false}
            isBoss={e.isBoss}
            bossPhase2={e.bossPhase2}
            containerRef={(el) => {
              const prev = domRegistryRef.current.enemies.get(e.id) || {
                container: null,
                body: null,
                shadow: null,
                flash: null,
                aura: null,
                hpFill: null,
                phase2Badge: null,
              };
              prev.container = el;
              domRegistryRef.current.enemies.set(e.id, prev);
            }}
            bodyRef={(el) => {
              const prev = domRegistryRef.current.enemies.get(e.id) || {
                container: null,
                body: null,
                shadow: null,
                flash: null,
                aura: null,
                hpFill: null,
                phase2Badge: null,
              };
              prev.body = el;
              domRegistryRef.current.enemies.set(e.id, prev);
            }}
            shadowRef={(el) => {
              const prev = domRegistryRef.current.enemies.get(e.id) || {
                container: null,
                body: null,
                shadow: null,
                flash: null,
                aura: null,
                hpFill: null,
                phase2Badge: null,
              };
              prev.shadow = el;
              domRegistryRef.current.enemies.set(e.id, prev);
            }}
            flashRef={(el) => {
              const prev = domRegistryRef.current.enemies.get(e.id) || {
                container: null,
                body: null,
                shadow: null,
                flash: null,
                aura: null,
                hpFill: null,
                phase2Badge: null,
              };
              prev.flash = el;
              domRegistryRef.current.enemies.set(e.id, prev);
            }}
            auraRef={(el) => {
              const prev = domRegistryRef.current.enemies.get(e.id) || {
                container: null,
                body: null,
                shadow: null,
                flash: null,
                aura: null,
                hpFill: null,
                phase2Badge: null,
              };
              prev.aura = el;
              domRegistryRef.current.enemies.set(e.id, prev);
            }}
            hpFillRef={(el) => {
              const prev = domRegistryRef.current.enemies.get(e.id) || {
                container: null,
                body: null,
                shadow: null,
                flash: null,
                aura: null,
                hpFill: null,
                phase2Badge: null,
              };
              prev.hpFill = el;
              domRegistryRef.current.enemies.set(e.id, prev);
            }}
            phase2BadgeRef={(el) => {
              const prev = domRegistryRef.current.enemies.get(e.id) || {
                container: null,
                body: null,
                shadow: null,
                flash: null,
                aura: null,
                hpFill: null,
                phase2Badge: null,
              };
              prev.phase2Badge = el;
              domRegistryRef.current.enemies.set(e.id, prev);
            }}
          />
        ))}

        {/* Active Player Chibi 3D Figurine */}
        <ChibiFigurine
          charId={playerMeta.charId}
          name={playerMeta.name}
          stageName={playerMeta.stageName}
          stageIndex={playerMeta.stageIndex}
          effectiveLevel={playerMeta.effectiveLevel}
          profile={playerMeta.profile}
          radius={playerMeta.radius}
          levelLabel={playerMeta.levelLabel}
          initialHpPct={playerMeta.hpPct}
          isPlayer
          shieldCharges={playerMeta.shieldCharges}
          equippedAccessories={playerMeta.equippedAccessories}
          containerRef={(el) => {
            domRegistryRef.current.player.container = el;
          }}
          bodyRef={(el) => {
            domRegistryRef.current.player.body = el;
          }}
          shadowRef={(el) => {
            domRegistryRef.current.player.shadow = el;
          }}
          flashRef={(el) => {
            domRegistryRef.current.player.flash = el;
          }}
          auraRef={(el) => {
            domRegistryRef.current.player.aura = el;
          }}
          hpFillRef={(el) => {
            domRegistryRef.current.player.hpFill = el;
          }}
        />

        {/* Equipped Mini Pet Chibi 3D Figurine */}
        {equippedPet && (
          <ChibiPetFigurine
            pet={equippedPet}
            containerRef={(el) => {
              domRegistryRef.current.pet.container = el;
            }}
            bodyRef={(el) => {
              domRegistryRef.current.pet.body = el;
            }}
            flashRef={(el) => {
              domRegistryRef.current.pet.flash = el;
            }}
            shockwaveRef={(el) => {
              domRegistryRef.current.pet.shockwave = el;
            }}
          />
        )}

        {/* Pooled 3D Projectiles Layer (60fps Imperative DOM) */}
        <div
          ref={(el) => {
            domRegistryRef.current.projLayer = el;
          }}
          className="pointer-events-none absolute inset-0"
          style={{ zIndex: 820 }}
        >
          {projectilePool.map((idx) => (
            <div
              key={idx}
              className="absolute top-0 left-0 will-change-transform"
              style={{ display: 'none' }}
            />
          ))}
        </div>

        {/* Pooled Impact & Aura Particles Layer */}
        <div
          ref={(el) => {
            domRegistryRef.current.particleLayer = el;
          }}
          className="pointer-events-none absolute inset-0"
          style={{ zIndex: 850 }}
        >
          {particlePool.map((idx) => (
            <div
              key={idx}
              className="absolute top-0 left-0 rounded-full will-change-transform"
              style={{ display: 'none' }}
            />
          ))}
        </div>

        {/* Pooled Floating Combat Damage Numbers */}
        <div
          ref={(el) => {
            domRegistryRef.current.floatLayer = el;
          }}
          className="pointer-events-none absolute inset-0"
          style={{ zIndex: 900 }}
        >
          {floatPool.map((idx) => (
            <div
              key={idx}
              className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 font-black text-[11px] whitespace-nowrap tabular-nums will-change-transform"
              style={{
                display: 'none',
                textShadow:
                  '0 1px 2px #020617, 0 -1px 2px #020617, 1px 0 2px #020617, -1px 0 2px #020617',
              }}
            />
          ))}
        </div>

        {/* Virtual Touch Joystick Indicator */}
        <div
          ref={(el) => {
            domRegistryRef.current.joystickWrap = el;
          }}
          className="pointer-events-none absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-teal-400/75 bg-slate-900/50 backdrop-blur-[2px]"
          style={{
            display: 'none',
            width: 68,
            height: 68,
            zIndex: 950,
            boxShadow: '0 0 18px rgba(45,212,191,0.25)',
          }}
        >
          <div
            ref={(el) => {
              domRegistryRef.current.joystickKnob = el;
            }}
            className="absolute top-1/2 left-1/2 w-7 h-7 rounded-full bg-teal-400/90 shadow-lg will-change-transform"
            style={{
              transform: 'translate(-50%, -50%)',
              boxShadow:
                'inset 0 2px 4px rgba(255,255,255,0.5), 0 3px 8px rgba(0,0,0,0.6)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
