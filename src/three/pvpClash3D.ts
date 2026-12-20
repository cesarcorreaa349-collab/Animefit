import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { ChibiVisualProfile } from '../data/roomVisualCatalog';
import type { AnimeAccessoryDef, PvpRealtimePose } from '../types/animefit';
import {
  animateSemiChibiRig3D,
  buildSemiChibiRig3D,
  createSculptedBoltGeo,
  createSculptedCrescentGeo,
  createSculptedDiscPlateGeo,
  createSculptedLoftGeo,
  createSculptedOrbGeo,
  createSculptedRingGeo,
  createSculptedSlabGeo,
  createSculptedSpireGeo,
  disposeSemiChibiGroup3D,
  getRadialGlowDataTexture,
  getSoftShadowDataTexture,
  getStoneAlbedoDataTexture,
  getStoneBumpDataTexture,
  getToonRampTexture,
  type SemiChibiRig3D,
} from './semiChibiAnime3D';
import {
  applyPvpCharacterPostPose,
  resolvePvpTechniqueChoreography,
  type PvpTechniqueChoreography,
  type PvpVfxStyle,
} from './pvpTechniqueChoreography';

export type PvpCameraPresetId = 'elevated_wide' | 'angled_chase';

export interface PvpCameraPresetMeta {
  id: PvpCameraPresetId;
  name: string;
  shortName: string;
}

export const PVP_CAMERA_PRESETS: Record<PvpCameraPresetId, PvpCameraPresetMeta> = {
  elevated_wide: {
    id: 'elevated_wide',
    name: 'Arena Elevada Amplia',
    shortName: 'Arena Amplia',
  },
  angled_chase: {
    id: 'angled_chase',
    name: 'Seguimiento Angulado Cercano',
    shortName: 'Seguimiento',
  },
};

export type PvpArenaThemeId =
  | 'sky_temple'
  | 'volcanic_crater'
  | 'martial_arena'
  | 'fractured_void';

export interface PvpArenaThemeMeta {
  id: PvpArenaThemeId;
  name: string;
  shortName: string;
  icon: string;
  subtitle: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  floorPrimary: string;
  floorSecondary: string;
  groutColor: string;
  rimColor: string;
  trimAccent: string;
  keyLightColor: string;
  hemiSky: string;
  hemiGround: string;
  rimLightColor: string;
}

export const PVP_ARENA_THEMES: Record<PvpArenaThemeId, PvpArenaThemeMeta> = {
  sky_temple: {
    id: 'sky_temple',
    name: 'Plataforma Celeste / Templo Flotante',
    shortName: 'Templo Flotante',
    icon: '⛩️',
    subtitle: 'Santuario elevado libre sobre bancos de nubes',
    skyTop: '#0B172A',
    skyBottom: '#64748B',
    fogColor: '#132136',
    floorPrimary: '#D8E0EB',
    floorSecondary: '#B8C4D4',
    groutColor: '#475569',
    rimColor: '#64748B',
    trimAccent: '#FACC15',
    keyLightColor: '#FFF5E1',
    hemiSky: '#FDE68A',
    hemiGround: '#1E293B',
    rimLightColor: '#FACC15',
  },
  volcanic_crater: {
    id: 'volcanic_crater',
    name: 'Cráter Volcánico',
    shortName: 'Cráter Volcánico',
    icon: '🌋',
    subtitle: 'Caldera basáltica limpia sobre magma incandescente',
    skyTop: '#160709',
    skyBottom: '#7C2D12',
    fogColor: '#240A0D',
    floorPrimary: '#3B2F32',
    floorSecondary: '#272022',
    groutColor: '#7C2D12',
    rimColor: '#1F181A',
    trimAccent: '#E62129',
    keyLightColor: '#FFD6A5',
    hemiSky: '#FB923C',
    hemiGround: '#450A0A',
    rimLightColor: '#EF4444',
  },
  martial_arena: {
    id: 'martial_arena',
    name: 'Arena del Torneo Marcial',
    shortName: 'Torneo Marcial',
    icon: '🏟️',
    subtitle: 'Tatami sagrado limpio para duelo y esquiva libre',
    skyTop: '#0E0A14',
    skyBottom: '#33171D',
    fogColor: '#160C16',
    floorPrimary: '#D6C7A9',
    floorSecondary: '#B8A684',
    groutColor: '#5C4D3C',
    rimColor: '#4A3D31',
    trimAccent: '#E62129',
    keyLightColor: '#FFF0D4',
    hemiSky: '#FDE68A',
    hemiGround: '#29221A',
    rimLightColor: '#FACC15',
  },
  fractured_void: {
    id: 'fractured_void',
    name: 'Dimensión Fracturada',
    shortName: 'Dimensión',
    icon: '🌌',
    subtitle: 'Plataforma dimensional entre monolitos flotantes',
    skyTop: '#05040E',
    skyBottom: '#2E1065',
    fogColor: '#0E0722',
    floorPrimary: '#242038',
    floorSecondary: '#191528',
    groutColor: '#4C1D95',
    rimColor: '#1E1B2E',
    trimAccent: '#A855F7',
    keyLightColor: '#E0E7FF',
    hemiSky: '#C084FC',
    hemiGround: '#0F0720',
    rimLightColor: '#FACC15',
  },
};

export const PVP_ARENA_THEME_IDS: PvpArenaThemeId[] = [
  'martial_arena',
  'sky_temple',
  'volcanic_crater',
  'fractured_void',
];

export interface PvpFighterVisualSpec {
  username: string;
  charId: string;
  stageIndex: number;
  stageName: string;
  profile: ChibiVisualProfile;
  auraColor: string;
  streakImpactColor?: string;
  equippedAccessories?: AnimeAccessoryDef[];
  hpPct: number;
  auraPct: number;
  guarding: boolean;
  awakeningActive?: boolean;
  energyColor?: string;
  energySecondaryColor?: string;
  energyParticleStyle?: 'pillar' | 'sparks' | 'steam' | 'focus_ring' | 'slash_glint';
}

export interface PvpClashActionTrigger {
  eventId: string;
  actorSide: 'me' | 'rival';
  targetSide: 'me' | 'rival';
  kind:
    | 'strike'
    | 'special'
    | 'guard'
    | 'ultimate'
    | 'charge_ki'
    | 'dash'
    | 'meteor_hit'
    | 'void_fall'
    | 'clash_win'
    | 'clash_reflect'
    | 'timeout'
    | 'forfeit'
    | 'disconnect';
  skillName?: string;
  accentColor: string;
  crit?: boolean;
  blocked?: boolean;
  damage?: number;
}

export interface PvpClashSyncState {
  me: PvpFighterVisualSpec;
  rival: PvpFighterVisualSpec;
  equippedPet?: null;
  turnSide: 'me' | 'rival' | null;
  turnUrgent: boolean;
  realtimeMode?: boolean;
  clashActive: boolean;
  clashBalance: number;
  clashColor: string;
  matchStatus: 'active' | 'finished';
  winnerSide: 'me' | 'rival' | null;
  round: number;
  startedAt?: number;
  floorSeed?: number;
}

export interface Pvp3DRivalIndicator {
  active: boolean;
  edgeX: number;
  edgeY: number;
  angleDeg: number;
  distanceM: number;
}

export interface Pvp3DHudTelemetry {
  elapsedSec: number;
  floorPhase: 'clean' | 'breaking';
  secondsToFloorBreak: number;
  openHolesCount: number;
  crackingCount: number;
  standingOnCrackingTile: boolean;
  isFalling: boolean;
  rivalIndicator: Pvp3DRivalIndicator;
  rivalChargingKi?: boolean;
  rivalDashing?: boolean;
  perfSavingsActive?: boolean;
}

export interface PvpClash3DInitConfig {
  mountEl: HTMLDivElement;
  arenaId: PvpArenaThemeId;
  initialState: PvpClashSyncState;
  cameraPreset?: PvpCameraPresetId;
  cameraSensitivity?: number;
  highPerformance?: boolean;
  onMeteorImpact?: (
    variant: 'normal' | 'critical',
    hitPlayer: boolean,
    dodgedClose: boolean
  ) => void;
  onPerfectDodge?: (source: 'attack' | 'meteor', counterColor: string) => void;
  onVoidFall?: () => void;
  onTelemetry?: (telemetry: Pvp3DHudTelemetry) => void;
  onWebGlFallback?: (reason?: string) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
  onRenderError?: (stage: string, message: string) => void;
}

type AttackVfxStyle = PvpVfxStyle;

// Pre-allocated scratch helpers (zero per-frame allocations)
const _scratchV3A = new THREE.Vector3();
const _scratchV3B = new THREE.Vector3();
const _scratchV3C = new THREE.Vector3();
const _scratchProj = new THREE.Vector3();
const _scratchQuat = new THREE.Quaternion();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _crimsonColor = new THREE.Color('#E62129');
const _amberColor = new THREE.Color('#F59E0B');
const _goldColor = new THREE.Color('#FACC15');
const _meTeamColor = new THREE.Color('#38BDF8');
const _meTeamInnerColor = new THREE.Color('#7DD3FC');
const _rivalTeamColor = new THREE.Color('#EF4444');

// Clean Destructible 9x9 Tile Arena Grid + Clear Raised Outer Perimeter Curb
const TILE_COLS = 9;
const TILE_ROWS = 9;
const TILE_W = 1.98;
const TILE_D = 2.06;
const TILE_GAP = 0.05;
const PLAY_WIDTH = TILE_COLS * TILE_W; // 17.82
const PLAY_DEPTH = TILE_ROWS * TILE_D; // 18.54
const PLAY_HALF_X = PLAY_WIDTH * 0.5; // 8.91
const PLAY_HALF_Z = PLAY_DEPTH * 0.5; // 9.27
const BORDER_THICKNESS = 0.62;
const ARENA_OUTER_HALF_X = PLAY_HALF_X + BORDER_THICKNESS;
const FIGHTER_RADIUS = 0.42;
const RIG_VISUAL_SCALE = 0.78;
const NET_POSE_MAX_X = 6.4;
const NET_POSE_MAX_Z = 6.8;

// Fair void-hole inset margin so stepping slightly near stone edges never causes unfair falls
const HOLE_SAFE_INSET = 0.3;
const FLOOR_BREAK_START_SEC = 60;
const MAX_OPEN_HOLES = 16;
const METEOR_START_SEC = 30;

// Separated opposing corner spawns (~14.56m apart) for strict anti-overlap
const ME_HOME_X = -3.8;
const ME_HOME_Z = 6.2;
const RIVAL_HOME_X = 3.8;
const RIVAL_HOME_Z = -6.2;

function createSeededRng(seedInput: number): () => number {
  let state = (seedInput | 0) || 133791;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isSoftwareRenderer(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    return /SwiftShader|llvmpipe|Software|Mesa|WARP/i.test(rendererStr);
  } catch {
    return false;
  }
}

function createRoundedRectShape(w: number, d: number, radius: number): THREE.Shape {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const r = Math.min(radius, hw * 0.85, hd * 0.85);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  return shape;
}

function createBeveledDeckGeo(
  w: number,
  h: number,
  d: number,
  cornerRadius = 0.55,
  bevel = 0.12
): THREE.BufferGeometry {
  const b = Math.min(bevel, h * 0.35, w * 0.15, d * 0.15);
  const shape = createRoundedRectShape(w - b * 2, d - b * 2, cornerRadius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.06, h - b * 2),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createChevronGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.3);
  shape.lineTo(0.22, -0.14);
  shape.lineTo(0, -0.02);
  shape.lineTo(-0.22, -0.14);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  geo.rotateX(Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createSculptedRockGeo(radius = 0.24, seed = 11): THREE.BufferGeometry {
  const geo = createSculptedOrbGeo(radius, radius * 0.88, radius * 0.94, 8, 6);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const facet = 0.84 + Math.abs(Math.sin(i * 1.7 + seed)) * 0.34;
    pos.setXYZ(i, x * facet, y * facet, z * facet);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildSkyBackdropDataTexture(theme: PvpArenaThemeMeta): THREE.DataTexture {
  const width = 128;
  const height = 128;
  const data = new Uint8Array(width * height * 4);
  const cTop = new THREE.Color(theme.skyTop);
  const cMid = new THREE.Color(theme.fogColor);
  const cBot = new THREE.Color(theme.skyBottom);
  const cTmp = new THREE.Color();

  for (let y = 0; y < height; y += 1) {
    // DataTexture row 0 is bottom in GL UV space -> map top-down cleanly
    const tFromTop = 1 - y / (height - 1);
    if (tFromTop < 0.65) {
      cTmp.copy(cTop).lerp(cMid, tFromTop / 0.65);
    } else {
      cTmp.copy(cMid).lerp(cBot, (tFromTop - 0.65) / 0.35);
    }

    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      let r = cTmp.r;
      let g = cTmp.g;
      let b = cTmp.b;

      // Subtle warm forge/amber horizon band + swirling atmospheric energy veil (avoids flat black void)
      const horizonDist = Math.abs(tFromTop - 0.68);
      const horizonGlow = Math.exp(-horizonDist * horizonDist * 28);
      const veil = Math.sin(x * 0.14 + tFromTop * 6.5) * 0.5 + 0.5;
      const glowMult =
        theme.id === 'sky_temple'
          ? 0.14
          : theme.id === 'volcanic_crater'
          ? 0.34
          : 0.24;
      r = Math.min(1, r + horizonGlow * glowMult * (theme.id === 'fractured_void' ? 0.65 : 1.0));
      g = Math.min(1, g + horizonGlow * glowMult * (theme.id === 'volcanic_crater' ? 0.45 : theme.id === 'fractured_void' ? 0.35 : 0.68));
      b = Math.min(1, b + horizonGlow * glowMult * (theme.id === 'fractured_void' ? 0.95 : 0.32) + veil * horizonGlow * 0.06);

      const starHash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      if (tFromTop < 0.72 && starHash % 197 === 0) {
        if (theme.id === 'volcanic_crater') {
          r = Math.min(1, r + 0.55);
          g = Math.min(1, g + 0.25);
        } else {
          r = Math.min(1, r + 0.48);
          g = Math.min(1, g + 0.5);
          b = Math.min(1, b + 0.58);
        }
      }

      data[idx] = Math.round(r * 255);
      data[idx + 1] = Math.round(g * 255);
      data[idx + 2] = Math.round(b * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function clampOuterArenaPos(
  rawX: number,
  rawZ: number,
  out: { x: number; z: number }
): void {
  const maxX = PLAY_HALF_X - FIGHTER_RADIUS - 0.08;
  const maxZ = PLAY_HALF_Z - FIGHTER_RADIUS - 0.08;
  let x = THREE.MathUtils.clamp(rawX, -maxX, maxX);
  let z = THREE.MathUtils.clamp(rawZ, -maxZ, maxZ);

  const cornerX = Math.sign(x || 1) * (PLAY_HALF_X + 0.18);
  const cornerZ = Math.sign(z || 1) * (PLAY_HALF_Z + 0.18);
  const dx = x - cornerX;
  const dz = z - cornerZ;
  const dist = Math.hypot(dx, dz);
  const minCornerDist = 1.04;
  if (dist < minCornerDist) {
    const inv = dist > 0.0001 ? 1 / dist : 1;
    const nx = dist > 0.0001 ? dx * inv : -Math.sign(cornerX) * Math.SQRT1_2;
    const nz = dist > 0.0001 ? dz * inv : -Math.sign(cornerZ) * Math.SQRT1_2;
    x = THREE.MathUtils.clamp(cornerX + nx * minCornerDist, -maxX, maxX);
    z = THREE.MathUtils.clamp(cornerZ + nz * minCornerDist, -maxZ, maxZ);
  }

  out.x = x;
  out.z = z;
}

function clampVfxArenaPoint(
  rawX: number,
  rawZ: number,
  out: { x: number; z: number },
  margin = 0.35
): void {
  out.x = THREE.MathUtils.clamp(rawX, -PLAY_HALF_X + margin, PLAY_HALF_X - margin);
  out.z = THREE.MathUtils.clamp(rawZ, -PLAY_HALF_Z + margin, PLAY_HALF_Z - margin);
}

type TileBreakStatus = 'intact' | 'cracking' | 'breaking' | 'broken';

interface FloorTileRuntime {
  index: number;
  col: number;
  row: number;
  x: number;
  z: number;
  status: TileBreakStatus;
  timer: number;
  maxTimer: number;
  tiltDirX: number;
  tiltDirZ: number;
  mesh: THREE.Mesh;
  crackGroup: THREE.Group;
  crackMat: THREE.MeshBasicMaterial;
  borderMat: THREE.MeshBasicMaterial;
  rimGroup: THREE.Group;
  rimMat: THREE.MeshBasicMaterial;
}

interface DebrisSlot {
  active: boolean;
  timer: number;
  group: THREE.Group;
  chunks: Array<{
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    spinX: number;
    spinZ: number;
  }>;
  puffs: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    vx: number;
    vy: number;
    vz: number;
  }>;
}

interface MeteorPoolSlot {
  active: boolean;
  variant: 'normal' | 'critical';
  x: number;
  z: number;
  phase: 'warn' | 'impact';
  timer: number;
  maxWarn: number;
  impacted: boolean;
  group: THREE.Group;
  outerRing: THREE.Mesh;
  outerMat: THREE.MeshBasicMaterial;
  closingRing: THREE.Mesh;
  closingMat: THREE.MeshBasicMaterial;
  glowDisc: THREE.Mesh;
  glowMat: THREE.MeshBasicMaterial;
  crossA: THREE.Mesh;
  crossB: THREE.Mesh;
  boulder: THREE.Group;
  boulderCoreMat: THREE.MeshStandardMaterial;
  boulderFlameMat: THREE.MeshBasicMaterial;
  shockRing: THREE.Mesh;
  shockMat: THREE.MeshBasicMaterial;
  scorchMesh: THREE.Mesh;
  scorchMat: THREE.MeshBasicMaterial;
}

interface HitSparkSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vx: number;
  vy: number;
  vz: number;
}

interface KiParticleSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  phase: number;
  angle: number;
  radius: number;
  speed: number;
}

interface FighterRuntimeState {
  side: 'me' | 'rival';
  spec: PvpFighterVisualSpec;
  rig: SemiChibiRig3D;
  shieldDome: THREE.Mesh;
  shieldDomeMat: THREE.MeshBasicMaterial;
  shieldRing: THREE.Mesh;
  shieldRingMat: THREE.MeshBasicMaterial;
  homeX: number;
  homeZ: number;
  baseYaw: number;
  posX: number;
  posY: number;
  posZ: number;
  velX: number;
  velZ: number;
  knockVelX: number;
  knockVelZ: number;
  yaw: number;
  walkPhase: number;
  moving: boolean;
  dashTimer: number;
  dashDirX: number;
  dashDirZ: number;
  esquivaTimer: number;
  chargingKi: boolean;
  falling: boolean;
  fallVelY: number;
  holeGraceTimer: number;
  fallReportSent: boolean;
  targetNetX: number;
  targetNetZ: number;
  targetNetYaw: number;
  netMoving: boolean;
  netDashing: boolean;
  netFalling: boolean;
  netFallY: number;
  hasNetPose: boolean;
  attackTimer: number;
  attackTotalDuration: number;
  attackWindupRatio: number;
  attackReleaseFired: boolean;
  attackKind: 'strike' | 'special' | 'ultimate';
  attackTier: 0 | 1 | 2 | 3;
  activeChoreography: PvpTechniqueChoreography | null;
  pendingTargetSide: 'me' | 'rival';
  pendingSkillColor: string;
  pendingCrit: boolean;
  pendingBlocked: boolean;
  overheadOrbTimer: number;
  isGenkidama: boolean;
  hitTimer: number;
  staggerTimer: number;
  guardFlashTimer: number;
  evoTimer: number;
  evoColor: string;
  afterimageTimer: number;
  afterimageColor: string;
  landDustCooldown: number;
  wasDashOrDodge: boolean;
}

export class PvpClash3DController {
  private mountEl: HTMLDivElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private isSoftwareGl: boolean;
  private highPerformance: boolean;
  private disposed = false;
  private rafId = 0;
  private lastTickMs = 0;
  private animTime = 0;
  private resizeObserver: ResizeObserver | null = null;
  private windowResizeHandler: (() => void) | null = null;
  private orientationChangeHandler: (() => void) | null = null;
  private viewportResizeHandler: (() => void) | null = null;
  private resizeRetryRafId = 0;
  private contextLostHandler: ((ev: Event) => void) | null = null;
  private contextRestoredHandler: (() => void) | null = null;
  private isPortrait = false;
  private resourceBurstTimer = 0;
  private resourceBurstSide: 'me' | 'rival' = 'me';
  private resourceBurstColor = '#38BDF8';
  private resourceBurstSecondary = '#FFFFFF';
  private resourceBurstStyle: 'pillar' | 'sparks' | 'steam' | 'focus_ring' | 'slash_glint' = 'focus_ring';

  private arenaTheme: PvpArenaThemeMeta;
  private arenaGroup = new THREE.Group();
  private floorTilesGroup = new THREE.Group();
  private centerMedallionGroup = new THREE.Group();
  private skyBackdropTex: THREE.DataTexture | null = null;
  private intactFloorMatA: THREE.MeshToonMaterial | null = null;
  private intactFloorMatB: THREE.MeshToonMaterial | null = null;
  private ambientFloaters: Array<{
    mesh: THREE.Object3D;
    baseY: number;
    speed: number;
    phase: number;
    spin: number;
  }> = [];

  private cameraPreset: PvpCameraPresetId = 'elevated_wide';
  private cameraSensitivity = 1.0;
  private manualCamYawOffset = 0;
  private manualCamPitchOffset = 0;
  private manualCamYawTarget = 0;
  private manualCamPitchTarget = 0;
  private debugVectorsEnabled = false;
  private debugVectorsGroup = new THREE.Group();
  private debugMeForwardLine: THREE.Line | null = null;
  private debugMeLookLine: THREE.Line | null = null;
  private debugMeMuzzleMesh: THREE.Mesh | null = null;
  private debugRivalForwardLine: THREE.Line | null = null;
  private debugRivalLookLine: THREE.Line | null = null;
  private debugRivalMuzzleMesh: THREE.Mesh | null = null;

  // Breakable 9x9 tile floor state (begins cracking after 60s)
  private floorTiles: FloorTileRuntime[] = [];
  private floorBreakOrder: number[] = [];
  private floorBreakCursor = 0;
  private nextFloorBreakAtSec = FLOOR_BREAK_START_SEC;
  private matchStartMs: number;
  private floorSeed: number;
  private debrisPool: DebrisSlot[] = [];
  private scorchDecalPool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    timer: number;
    maxTimer: number;
  }> = [];
  private scorchCursor = 0;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private clashPointLight: THREE.PointLight;

  private meState: FighterRuntimeState;
  private rivalState: FighterRuntimeState;

  // Player real-time input state
  private moveInputX = 0;
  private moveInputY = 0;
  private dashGlowRing: THREE.Mesh;
  private dashGlowMat: THREE.MeshBasicMaterial;

  // Ki Charge Aura Flame Veil + Pooled Rising Particles
  private kiPillarGroup = new THREE.Group();
  private kiPillarMesh: THREE.Mesh;
  private kiPillarMat: THREE.ShaderMaterial;
  private kiBaseRingMesh: THREE.Mesh;
  private kiBaseRingMat: THREE.MeshBasicMaterial;
  private kiParticles: KiParticleSlot[] = [];

  // Ground beacon + Soft Rival Focus Chevron around Player
  private turnRingGroup = new THREE.Group();
  private turnOuterMesh: THREE.Mesh;
  private turnOuterMat: THREE.MeshBasicMaterial;
  private turnInnerMesh: THREE.Mesh;
  private turnInnerMat: THREE.MeshBasicMaterial;
  private focusChevronMesh: THREE.Mesh;
  private focusChevronMat: THREE.MeshBasicMaterial;

  // Hit Sparks Burst
  private hitSparksGroup = new THREE.Group();
  private hitSparks: HitSparkSlot[] = [];
  private hitSparksTimer = 0;

  // Technique-Differentiated Attack Projectile / Beam / Orb / Slash Group
  private beamGroup = new THREE.Group();
  private beamTimer = 0;
  private beamDuration = 0.45;
  private beamStyle: AttackVfxStyle = 'beam';
  private beamActorSide: 'me' | 'rival' = 'me';
  private beamDodgeAwarded = false;
  private beamFromX = 0;
  private beamFromZ = 0;
  private beamToX = 0;
  private beamToZ = 0;
  private beamMesh: THREE.Mesh;
  private beamMat: THREE.MeshBasicMaterial;
  private beamCoreMesh: THREE.Mesh;
  private beamCoreMat: THREE.MeshBasicMaterial;
  private beamHeadMesh: THREE.Mesh;
  private beamHeadMat: THREE.MeshBasicMaterial;
  private beamRingMesh: THREE.Mesh;
  private beamRingMat: THREE.MeshBasicMaterial;
  private slashWaveMesh: THREE.Mesh;
  private slashWaveMat: THREE.MeshBasicMaterial;
  private barrageBolts: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; offset: number }> = [];

  // Domain / Summon / Heavy Slam Ground Sigil
  private domainSigilGroup = new THREE.Group();
  private domainSigilMat: THREE.MeshBasicMaterial;
  private domainSigilDiscMat: THREE.MeshBasicMaterial;
  private domainSigilTimer = 0;
  private domainSigilDuration = 0.65;

  // Dodge / Dash Ghost Afterimage + Ground Skid Dust Puffs
  private afterimageMesh: THREE.Mesh;
  private afterimageMat: THREE.MeshBasicMaterial;
  private afterimageRing: THREE.Mesh;
  private afterimageRingMat: THREE.MeshBasicMaterial;
  private afterimagePosTimer = 0;
  private skidDustPool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    active: boolean;
    timer: number;
    vx: number;
    vz: number;
  }> = [];

  // Live Clash Dual-Beam Collision + 3D Ground Dimensional Rift + Lightning Bolts
  private clashGroup = new THREE.Group();
  private clashMeBeam: THREE.Mesh;
  private clashMeBeamMat: THREE.MeshBasicMaterial;
  private clashMeCore: THREE.Mesh;
  private clashRivalBeam: THREE.Mesh;
  private clashRivalBeamMat: THREE.MeshBasicMaterial;
  private clashRivalCore: THREE.Mesh;
  private clashSphere: THREE.Mesh;
  private clashSphereMat: THREE.MeshBasicMaterial;
  private clashRingA: THREE.Mesh;
  private clashRingAMat: THREE.MeshBasicMaterial;
  private clashRingB: THREE.Mesh;
  private clashRingBMat: THREE.MeshBasicMaterial;
  private clashMeSpiralRings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; frac: number }> = [];
  private clashRivalSpiralRings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; frac: number }> = [];
  private clashRiftGroup = new THREE.Group();
  private clashRiftCoreMat: THREE.MeshBasicMaterial;
  private clashRiftBolts: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    baseAngle: number;
    radius: number;
  }> = [];

  // Evolution Pillar & Shockwave
  private evoGroup = new THREE.Group();
  private evoPillar: THREE.Mesh;
  private evoPillarMat: THREE.MeshBasicMaterial;
  private evoRing: THREE.Mesh;
  private evoRingMat: THREE.MeshBasicMaterial;
  private evoHalo: THREE.Mesh;
  private evoHaloMat: THREE.MeshBasicMaterial;

  // Guard / Esquiva Justa / Counter Burst
  private counterBurstRing: THREE.Mesh;
  private counterBurstMat: THREE.MeshBasicMaterial;
  private counterBurstTimer = 0;
  private counterBurstSide: 'me' | 'rival' = 'me';

  // Pooled Sky Meteorites (dodgeable sky hazards starting at >= 30s)
  private meteorPool: MeteorPoolSlot[] = [];
  private meteorSpawnCooldown = 3.0;
  private meteorRng: () => number;
  private meteorTickCounter = 0;
  private onMeteorImpact?: (
    variant: 'normal' | 'critical',
    hitPlayer: boolean,
    dodgedClose: boolean
  ) => void;
  private onPerfectDodge?: (source: 'attack' | 'meteor', counterColor: string) => void;
  private onVoidFall?: () => void;
  private onTelemetry?: (telemetry: Pvp3DHudTelemetry) => void;
  private telemetryCooldown = 0;

  // Wide Elevated & Angled Chase Camera Rig
  private camTargetPos = new THREE.Vector3(-6.2, 8.4, 12.8);
  private camCurrentPos = new THREE.Vector3(-6.2, 8.4, 12.8);
  private camTargetLook = new THREE.Vector3(0, 0.72, 0);
  private camCurrentLook = new THREE.Vector3(0, 0.72, 0);
  private camForwardX = 0.502;
  private camForwardZ = -0.865;
  private camRightX = 0.865;
  private camRightZ = 0.502;
  private camZoomTimer = 0;
  private camZoomSide: 'me' | 'rival' | 'center' = 'center';
  private camShakeTimer = 0;
  private camShakeStrength = 0;
  private camMicroShiftTimer = 0;
  private camMicroShiftDir = 1;
  private hitStopTimer = 0;
  private finisherZoomTimer = 0;
  private clashClimaxIntensity = 0;
  private clashCountdownActive = false;
  private autoPerfSavings = false;
  private perfFrameAvgMs = 16.6;
  private perfOverBudgetSec = 0;
  private perfUnderBudgetSec = 0;
  private railingBounceCooldown = 0;
  private onRenderError?: (stage: string, message: string) => void;
  private reportedRenderError = false;
  private prevMeAuraPct = 0;
  private kiFullFlashTimer = 0;
  private chargeFovOffset = 0;

  private syncState: PvpClashSyncState;
  private scratchSlideOut = { x: 0, z: 0 };

  constructor(config: PvpClash3DInitConfig) {
    this.mountEl = config.mountEl;
    this.arenaTheme =
      PVP_ARENA_THEMES[config.arenaId] || PVP_ARENA_THEMES.martial_arena;
    this.cameraPreset = config.cameraPreset || 'elevated_wide';
    this.syncState = config.initialState;
    this.onMeteorImpact = config.onMeteorImpact;
    this.onPerfectDodge = config.onPerfectDodge;
    this.onVoidFall = config.onVoidFall;
    this.onTelemetry = config.onTelemetry;
    this.onRenderError = config.onRenderError;
    this.matchStartMs = config.initialState.startedAt || Date.now();
    this.floorSeed = config.initialState.floorSeed || 20261213;
    this.meteorRng = createSeededRng(this.floorSeed ^ 0x9e3779b9);
    this.cameraPreset = config.cameraPreset || 'elevated_wide';
    this.cameraSensitivity = THREE.MathUtils.clamp(
      Number(config.cameraSensitivity || 1),
      0.75,
      1.4
    );
    this.highPerformance = Boolean(config.highPerformance);

    // Clear any stale orphaned canvas nodes left inside the mount element
    while (this.mountEl.firstChild) {
      this.mountEl.removeChild(this.mountEl.firstChild);
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !this.highPerformance,
        powerPreference: 'high-performance',
        alpha: false,
        preserveDrawingBuffer: true,
      });
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err || 'WebGL unavailable');
      config.onWebGlFallback?.(reason);
      throw new Error(`No se pudo inicializar WebGL: ${reason}`);
    }

    this.renderer = renderer;
    this.isSoftwareGl = isSoftwareRenderer(renderer);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      this.isSoftwareGl || this.highPerformance
        ? 1
        : Math.min(window.devicePixelRatio || 1, 1.75)
    );
    const enableShadows = !this.isSoftwareGl && !this.highPerformance;
    renderer.shadowMap.enabled = enableShadows;
    renderer.shadowMap.autoUpdate = enableShadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.opacity = '1';
    renderer.domElement.style.visibility = 'visible';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    this.mountEl.appendChild(renderer.domElement);

    this.contextLostHandler = (ev: Event) => {
      ev.preventDefault();
      config.onContextLost?.();
    };
    this.contextRestoredHandler = () => {
      if (this.disposed) return;
      this.reportedRenderError = false;
      this.syncViewportSize(0);
      config.onContextRestored?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', this.contextLostHandler);
    renderer.domElement.addEventListener('webglcontextrestored', this.contextRestoredHandler);

    this.scene = new THREE.Scene();

    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      this.envRT = pmrem.fromScene(roomEnv, 0.04);
      this.scene.environment = this.highPerformance ? null : this.envRT.texture;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      this.envRT = null;
    }

    const initRect = this.mountEl.getBoundingClientRect();
    const w = Math.max(2, Math.round(initRect.width || this.mountEl.clientWidth || window.innerWidth || 640));
    const h = Math.max(2, Math.round(initRect.height || this.mountEl.clientHeight || window.innerHeight || 360));
    const aspect = w / h;
    this.isPortrait = aspect < 1;
    renderer.setSize(w, h, false);

    // Align initial camera & fighter facing along opposing corners
    const initDx = RIVAL_HOME_X - ME_HOME_X;
    const initDz = RIVAL_HOME_Z - ME_HOME_Z;
    const initDist = Math.hypot(initDx, initDz) || 1;
    this.camForwardX = initDx / initDist;
    this.camForwardZ = initDz / initDist;
    this.camRightX = -this.camForwardZ;
    this.camRightZ = this.camForwardX;

    if (this.cameraPreset === 'elevated_wide') {
      const back = this.isPortrait ? 7.6 : 6.2;
      const height = this.isPortrait ? 4.4 : 3.3;
      this.camCurrentPos.set(
        ME_HOME_X - this.camForwardX * back + this.camRightX * 0.65,
        height,
        ME_HOME_Z - this.camForwardZ * back + this.camRightZ * 0.65
      );
      this.camCurrentLook.set(0, 0.85, 0);
    } else {
      // Low fighter-style 3/4 view matching 1000175847.png
      const back = this.isPortrait ? 5.9 : 4.65;
      const height = this.isPortrait ? 2.85 : 2.15;
      this.camCurrentPos.set(
        ME_HOME_X - this.camForwardX * back + this.camRightX * 0.72,
        height,
        ME_HOME_Z - this.camForwardZ * back + this.camRightZ * 0.72
      );
      this.camCurrentLook.set(
        THREE.MathUtils.lerp(ME_HOME_X, RIVAL_HOME_X, 0.48),
        0.92,
        THREE.MathUtils.lerp(ME_HOME_Z, RIVAL_HOME_Z, 0.48)
      );
    }
    this.camTargetPos.copy(this.camCurrentPos);
    this.camTargetLook.copy(this.camCurrentLook);

    const initialFov = this.computeResponsiveFov(aspect);
    this.camera = new THREE.PerspectiveCamera(initialFov, aspect, 0.1, 160);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);

    this.hemiLight = new THREE.HemisphereLight(
      this.arenaTheme.hemiSky,
      this.arenaTheme.hemiGround,
      1.15
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(this.arenaTheme.keyLightColor, 2.05);
    this.keyLight.position.set(8.5, 16.5, 11.5);
    this.keyLight.castShadow = enableShadows;
    if (!this.isSoftwareGl) {
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.left = -13.5;
      this.keyLight.shadow.camera.right = 13.5;
      this.keyLight.shadow.camera.top = 13.5;
      this.keyLight.shadow.camera.bottom = -13.5;
      this.keyLight.shadow.camera.near = 1;
      this.keyLight.shadow.camera.far = 42;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(this.arenaTheme.rimLightColor, 1.28);
    this.rimLight.position.set(-9.5, 8.5, -11.5);
    this.scene.add(this.rimLight);

    // Subtle warm/amber ambient fill for crisp figure-ground depth over the arena grid
    const warmFillLight = new THREE.DirectionalLight('#F59E0B', 0.44);
    warmFillLight.position.set(-6.5, 5.2, 9.5);
    this.scene.add(warmFillLight);

    this.clashPointLight = new THREE.PointLight('#FACC15', 0, 14, 1.8);
    this.clashPointLight.position.set(0, 1.4, 0.4);
    this.scene.add(this.clashPointLight);

    this.scene.add(this.arenaGroup);
    this.scene.add(this.floorTilesGroup);
    this.scene.add(this.centerMedallionGroup);
    this.buildArenaEnvironment(this.arenaTheme);
    this.buildBreakableFloorGrid(this.arenaTheme);
    this.computeDeterministicBreakOrder();
    this.initDebrisPool();

    // Bounded persistent impact scorch marks on the stone arena (max 6 recycling slots)
    const scorchGeo = createSculptedDiscPlateGeo(0.76, 0.76, 0.008, 16);
    for (let i = 0; i < 6; i += 1) {
      const sMat = new THREE.MeshBasicMaterial({
        color: '#0B0807',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sMesh = new THREE.Mesh(scorchGeo, sMat);
      sMesh.visible = false;
      sMesh.position.y = 0.017;
      this.scene.add(sMesh);
      this.scorchDecalPool.push({ mesh: sMesh, mat: sMat, timer: 0, maxTimer: 9.0 });
    }

    // Build Semi-Chibi Anime Fighter Rigs (opposing corner spawns facing each other)
    const initMeYaw = Math.atan2(RIVAL_HOME_X - ME_HOME_X, RIVAL_HOME_Z - ME_HOME_Z);
    const initRivalYaw = Math.atan2(ME_HOME_X - RIVAL_HOME_X, ME_HOME_Z - RIVAL_HOME_Z);
    this.meState = this.initFighterState('me', config.initialState.me, ME_HOME_X, ME_HOME_Z, initMeYaw);
    this.rivalState = this.initFighterState('rival', config.initialState.rival, RIVAL_HOME_X, RIVAL_HOME_Z, initRivalYaw);

    // Dash Burst Ring (compact proportional scale)
    this.dashGlowMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.dashGlowRing = new THREE.Mesh(
      createSculptedRingGeo(0.56, 0.11, 24, 0.35),
      this.dashGlowMat
    );
    this.dashGlowRing.visible = false;
    this.scene.add(this.dashGlowRing);

    // Ki Charge Translucent Fresnel Flame Aura (never washes out the fighter body into an opaque cylinder)
    this.kiPillarMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColor: { value: new THREE.Color('#FACC15') },
        uSecondary: { value: new THREE.Color('#FFFFFF') },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPosition.xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uColor;
        uniform vec3 uSecondary;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vec3 N = normalize(vNormalView);
          vec3 V = normalize(vViewPos);
          // Strict Fresnel rim so center of body remains clear and crisp
          float fresnel = pow(clamp(1.0 - abs(dot(N, V)), 0.0, 1.0), 2.15);
          float ang = vUv.x * 6.2831853;
          float waveA = sin(ang * 5.0 + uTime * 7.5 - vUv.y * 6.5) * 0.5 + 0.5;
          float waveB = sin(ang * 9.0 - uTime * 10.5 - vUv.y * 9.0) * 0.5 + 0.5;
          float tongues = mix(0.45, 1.15, waveA * 0.65 + waveB * 0.35);
          float baseFade = smoothstep(0.0, 0.16, vUv.y);
          float topFade = 1.0 - smoothstep(0.32 + tongues * 0.36, 0.98, vUv.y);
          float alpha = fresnel * baseFade * topFade * tongues * uOpacity;
          if (alpha < 0.015) discard;
          vec3 col = mix(uColor, uSecondary, clamp(fresnel * 0.55 + (1.0 - vUv.y) * 0.25, 0.0, 0.72));
          gl_FragColor = vec4(col, min(0.76, alpha));
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    this.kiPillarMesh = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: 0.02, rx: 0.86, rz: 0.86 },
          { y: 0.55, rx: 0.92, rz: 0.92 },
          { y: 1.28, rx: 0.76, rz: 0.76 },
          { y: 2.05, rx: 0.42, rz: 0.42 },
        ],
        24
      ),
      this.kiPillarMat
    );
    this.kiPillarGroup.add(this.kiPillarMesh);

    this.kiBaseRingMat = new THREE.MeshBasicMaterial({
      map: getRadialGlowDataTexture('ring'),
      color: '#38BDF8',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.kiBaseRingMesh = new THREE.Mesh(
      createSculptedDiscPlateGeo(1.04, 1.04, 0.015, 22),
      this.kiBaseRingMat
    );
    this.kiBaseRingMesh.position.y = 0.05;
    this.kiPillarGroup.add(this.kiBaseRingMesh);
    this.kiPillarGroup.visible = false;
    this.scene.add(this.kiPillarGroup);

    const shardGeo = createSculptedSpireGeo(0.045, 0.045, 0.26, 5, 0);
    for (let i = 0; i < 16; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#38BDF8' : '#FFFFFF',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(shardGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.kiParticles.push({
        mesh,
        mat,
        phase: i / 16,
        angle: (i / 16) * Math.PI * 2,
        radius: 0.34 + (i % 4) * 0.13,
        speed: 1.45 + (i % 3) * 0.35,
      });
    }

    // Subtle Ground Player Beacon (#38BDF8) + Rival Direction Focus Chevron
    this.turnOuterMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.turnOuterMesh = new THREE.Mesh(
      createSculptedRingGeo(0.64, 0.042, 28, 0.35),
      this.turnOuterMat
    );
    this.turnOuterMesh.position.y = 0.036;
    this.turnRingGroup.add(this.turnOuterMesh);

    this.turnInnerMat = new THREE.MeshBasicMaterial({
      map: getRadialGlowDataTexture('ring'),
      color: '#7DD3FC',
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.turnInnerMesh = new THREE.Mesh(
      createSculptedDiscPlateGeo(0.84, 0.84, 0.012, 20),
      this.turnInnerMat
    );
    this.turnInnerMesh.position.y = 0.03;
    this.turnRingGroup.add(this.turnInnerMesh);

    this.focusChevronMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.focusChevronMesh = new THREE.Mesh(createChevronGeo(), this.focusChevronMat);
    this.focusChevronMesh.scale.setScalar(0.82);
    this.focusChevronMesh.position.set(0, 0.052, 0.92);
    this.turnRingGroup.add(this.focusChevronMesh);
    this.scene.add(this.turnRingGroup);

    // Pooled Hit Sparks (meteor / impact reaction)
    const sparkGeo = createSculptedSpireGeo(0.05, 0.05, 0.2, 5, 0);
    for (let i = 0; i < 12; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#E62129' : '#FACC15',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(sparkGeo, mat);
      const ang = (i / 12) * Math.PI * 2;
      const spd = 2.4 + (i % 3) * 1.0;
      this.hitSparksGroup.add(mesh);
      this.hitSparks.push({
        mesh,
        mat,
        vx: Math.cos(ang) * spd,
        vy: 1.6 + (i % 4) * 0.55,
        vz: Math.sin(ang) * spd,
      });
    }
    this.hitSparksGroup.visible = false;
    this.scene.add(this.hitSparksGroup);

    // Technique-Specific Sculpted Beam / Energy Orb / Crescent Slash VFX
    this.beamMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.beamMesh = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.5, rx: 0.12, rz: 0.12 },
          { y: 0, rx: 0.2, rz: 0.2 },
          { y: 0.5, rx: 0.26, rz: 0.26 },
        ],
        14
      ),
      this.beamMat
    );
    this.beamGroup.add(this.beamMesh);

    this.beamCoreMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.beamCoreMesh = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.5, rx: 0.06, rz: 0.06 },
          { y: 0.5, rx: 0.11, rz: 0.11 },
        ],
        12
      ),
      this.beamCoreMat
    );
    this.beamGroup.add(this.beamCoreMesh);

    this.beamHeadMat = new THREE.MeshBasicMaterial({
      color: '#7DD3FC',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.beamHeadMesh = new THREE.Mesh(
      createSculptedOrbGeo(0.32, 0.32, 0.32, 16, 12),
      this.beamHeadMat
    );
    this.beamGroup.add(this.beamHeadMesh);

    this.beamRingMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.beamRingMesh = new THREE.Mesh(
      createSculptedRingGeo(0.44, 0.042, 18, 0.8),
      this.beamRingMat
    );
    this.beamRingMesh.rotation.x = Math.PI / 2;
    this.beamGroup.add(this.beamRingMesh);

    this.slashWaveMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.slashWaveMesh = new THREE.Mesh(
      createSculptedCrescentGeo(0.76, 0.068),
      this.slashWaveMat
    );
    this.slashWaveMesh.visible = false;
    this.beamGroup.add(this.slashWaveMesh);

    const boltOrbGeo = createSculptedOrbGeo(0.15, 0.15, 0.22, 10, 8);
    for (let i = 0; i < 5; i += 1) {
      const bMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const bMesh = new THREE.Mesh(boltOrbGeo, bMat);
      bMesh.visible = false;
      this.beamGroup.add(bMesh);
      this.barrageBolts.push({
        mesh: bMesh,
        mat: bMat,
        offset: (i - 2) * 0.28,
      });
    }

    this.beamGroup.visible = false;
    this.scene.add(this.beamGroup);

    // Domain / Summon / Heavy Slam Ground Sigil
    this.domainSigilMat = new THREE.MeshBasicMaterial({
      color: '#A855F7',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const domainOuterRing = new THREE.Mesh(
      createSculptedRingGeo(1.75, 0.085, 28, 0.35),
      this.domainSigilMat
    );
    domainOuterRing.position.y = 0.045;
    this.domainSigilGroup.add(domainOuterRing);

    this.domainSigilDiscMat = new THREE.MeshBasicMaterial({
      map: getRadialGlowDataTexture('ring'),
      color: '#38BDF8',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const domainDisc = new THREE.Mesh(
      createSculptedDiscPlateGeo(1.85, 1.85, 0.014, 24),
      this.domainSigilDiscMat
    );
    domainDisc.position.y = 0.038;
    this.domainSigilGroup.add(domainDisc);
    this.domainSigilGroup.visible = false;
    this.scene.add(this.domainSigilGroup);

    // Dodge / Dash Ghost Afterimage Silhouette + Ground Ring
    this.afterimageMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.afterimageMesh = new THREE.Mesh(
      createSculptedOrbGeo(0.42, 0.72, 0.36, 12, 10),
      this.afterimageMat
    );
    this.afterimageMesh.visible = false;
    this.scene.add(this.afterimageMesh);

    this.afterimageRingMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.afterimageRing = new THREE.Mesh(
      createSculptedRingGeo(0.68, 0.06, 20, 0.35),
      this.afterimageRingMat
    );
    this.afterimageRing.visible = false;
    this.scene.add(this.afterimageRing);

    // Pooled Ground Dust / Curb Skid Puffs
    const dustGeo = createSculptedOrbGeo(0.16, 0.12, 0.16, 8, 6);
    for (let i = 0; i < 6; i += 1) {
      const dMat = new THREE.MeshBasicMaterial({
        color: '#E2E8F0',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const dMesh = new THREE.Mesh(dustGeo, dMat);
      dMesh.visible = false;
      this.scene.add(dMesh);
      this.skidDustPool.push({
        mesh: dMesh,
        mat: dMat,
        active: false,
        timer: 0,
        vx: 0,
        vz: 0,
      });
    }

    // Live Clash Dual-Beam Collision + 3D Ground Dimensional Rift + Crackling Lightning Bolts
    this.clashMeBeamMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.clashMeBeam = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.5, rx: 0.14, rz: 0.14 },
          { y: 0, rx: 0.22, rz: 0.22 },
          { y: 0.5, rx: 0.28, rz: 0.28 },
        ],
        14
      ),
      this.clashMeBeamMat
    );
    this.clashMeCore = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.5, rx: 0.07, rz: 0.07 },
          { y: 0.5, rx: 0.12, rz: 0.12 },
        ],
        10
      ),
      this.beamCoreMat
    );
    this.clashMeBeam.add(this.clashMeCore);
    this.clashGroup.add(this.clashMeBeam);

    this.clashRivalBeamMat = new THREE.MeshBasicMaterial({
      color: '#EC4899',
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.clashRivalBeam = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.5, rx: 0.14, rz: 0.14 },
          { y: 0, rx: 0.22, rz: 0.22 },
          { y: 0.5, rx: 0.28, rz: 0.28 },
        ],
        14
      ),
      this.clashRivalBeamMat
    );
    this.clashRivalCore = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.5, rx: 0.07, rz: 0.07 },
          { y: 0.5, rx: 0.12, rz: 0.12 },
        ],
        10
      ),
      this.beamCoreMat
    );
    this.clashRivalBeam.add(this.clashRivalCore);
    this.clashGroup.add(this.clashRivalBeam);

    this.clashSphereMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.clashSphere = new THREE.Mesh(
      createSculptedOrbGeo(0.56, 0.56, 0.56, 18, 12),
      this.clashSphereMat
    );
    this.clashGroup.add(this.clashSphere);

    this.clashRingAMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.clashRingA = new THREE.Mesh(
      createSculptedRingGeo(0.84, 0.055, 22, 0.65),
      this.clashRingAMat
    );
    this.clashGroup.add(this.clashRingA);

    this.clashRingBMat = new THREE.MeshBasicMaterial({
      color: '#EC4899',
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.clashRingB = new THREE.Mesh(
      createSculptedRingGeo(1.06, 0.044, 22, 0.65),
      this.clashRingBMat
    );
    this.clashGroup.add(this.clashRingB);

    // Spiral vortex rings wrapped along both clash beams (signature 1000175847.png clash feel)
    const beamSpiralGeo = createSculptedRingGeo(0.46, 0.048, 18, 0.72);
    for (let i = 0; i < 3; i += 1) {
      const mMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#BAE6FD' : '#38BDF8',
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mMesh = new THREE.Mesh(beamSpiralGeo, mMat);
      this.clashGroup.add(mMesh);
      this.clashMeSpiralRings.push({ mesh: mMesh, mat: mMat, frac: 0.22 + i * 0.28 });

      const rMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#F472B6' : '#A855F7',
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(beamSpiralGeo, rMat);
      this.clashGroup.add(rMesh);
      this.clashRivalSpiralRings.push({ mesh: rMesh, mat: rMat, frac: 0.22 + i * 0.28 });
    }

    // 3D Ground Dimensional Crack / Fissure + Lightning Arcs (compact proportional scale)
    const obsidianCrackMat = new THREE.MeshBasicMaterial({
      color: '#09070F',
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    this.clashRiftCoreMat = new THREE.MeshBasicMaterial({
      color: '#A855F7',
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const riftSlabA = new THREE.Mesh(
      createSculptedSlabGeo(2.25, 0.025, 0.3, 0.01, 0.04),
      obsidianCrackMat
    );
    riftSlabA.rotation.y = 0.42;
    this.clashRiftGroup.add(riftSlabA);

    const riftSlabB = new THREE.Mesh(
      createSculptedSlabGeo(1.9, 0.025, 0.24, 0.01, 0.04),
      obsidianCrackMat
    );
    riftSlabB.rotation.y = -0.68;
    this.clashRiftGroup.add(riftSlabB);

    const riftShockRing = new THREE.Mesh(
      createSculptedRingGeo(1.45, 0.055, 24, 0.35),
      new THREE.MeshBasicMaterial({
        color: '#E62129',
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      })
    );
    riftShockRing.position.y = 0.012;
    this.clashRiftGroup.add(riftShockRing);

    const riftGlowPlate = new THREE.Mesh(
      createSculptedDiscPlateGeo(0.94, 0.94, 0.016, 18),
      this.clashRiftCoreMat
    );
    riftGlowPlate.position.y = 0.015;
    this.clashRiftGroup.add(riftGlowPlate);

    const boltGeo = createSculptedBoltGeo(1.45, 0.11);
    for (let i = 0; i < 6; i += 1) {
      const boltMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#7DD3FC' : '#F472B6',
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const boltMesh = new THREE.Mesh(boltGeo, boltMat);
      boltMesh.position.y = 0.62;
      this.clashGroup.add(boltMesh);
      this.clashRiftBolts.push({
        mesh: boltMesh,
        mat: boltMat,
        baseAngle: (i / 6) * Math.PI * 2,
        radius: 0.68 + (i % 2) * 0.32,
      });
    }

    this.clashRiftGroup.position.y = 0.032;
    this.clashGroup.add(this.clashRiftGroup);
    this.clashGroup.visible = false;
    this.scene.add(this.clashGroup);

    // Evolution Pillar & Shockwaves (compact proportional scale)
    this.evoPillarMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.evoPillar = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: 0, rx: 0.88, rz: 0.88 },
          { y: 2.9, rx: 0.74, rz: 0.74 },
          { y: 5.8, rx: 0.62, rz: 0.62 },
        ],
        18
      ),
      this.evoPillarMat
    );
    this.evoGroup.add(this.evoPillar);

    this.evoRingMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.evoRing = new THREE.Mesh(
      createSculptedRingGeo(0.78, 0.12, 24, 0.35),
      this.evoRingMat
    );
    this.evoRing.position.y = 0.08;
    this.evoGroup.add(this.evoRing);

    this.evoHaloMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.evoHalo = new THREE.Mesh(
      createSculptedRingGeo(0.85, 0.052, 22, 0.6),
      this.evoHaloMat
    );
    this.evoGroup.add(this.evoHalo);
    this.evoGroup.visible = false;
    this.scene.add(this.evoGroup);

    // Guard / Esquiva Justa / Counter Burst
    this.counterBurstMat = new THREE.MeshBasicMaterial({
      color: '#A855F7',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.counterBurstRing = new THREE.Mesh(
      createSculptedRingGeo(0.72, 0.11, 24, 0.35),
      this.counterBurstMat
    );
    this.counterBurstRing.position.y = 0.09;
    this.counterBurstRing.visible = false;
    this.scene.add(this.counterBurstRing);

    this.initMeteorPool();

    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // ignore shader prewarm warning
      }
    }

    this.setupResizeObserver();
    this.lastTickMs = performance.now();
    this.scheduleNextTick();
  }

  private computeResponsiveFov(aspect: number): number {
    // Keep FOV strictly inside 42°-52° fighter framing (reference 1000175847.png)
    if (this.cameraPreset === 'elevated_wide') {
      if (aspect < 1) {
        return THREE.MathUtils.clamp(49 + (1 - Math.max(0.42, aspect)) * 5, 48, 52);
      }
      return 48;
    }
    if (aspect < 1) {
      return THREE.MathUtils.clamp(46 + (1 - Math.max(0.42, aspect)) * 6, 45, 52);
    }
    return 44;
  }

  private createFighterRig(
    spec: PvpFighterVisualSpec,
    isPlayer: boolean
  ): SemiChibiRig3D {
    const rig = buildSemiChibiRig3D({
      charId: spec.charId,
      stageIndex: spec.stageIndex,
      profile: spec.profile,
      isPlayer,
      isBoss: false,
      equippedAccessories: spec.equippedAccessories || [],
    });
    rig.root.scale.setScalar(RIG_VISUAL_SCALE);
    // Keep both fighters strictly grounded on the arena floor slabs (no flight/levitation in PvP 3D)
    rig.hover = false;
    rig.bobAmp = 0;
    rig.auraShell.geometry.scale(0.82, 0.82, 0.82);
    rig.chargeOrb.geometry.scale(0.76, 0.76, 0.76);
    const shadowMat = rig.shadowMesh.material as THREE.MeshBasicMaterial;
    shadowMat.opacity = 0.78;
    rig.shadowMesh.scale.setScalar(1.18);
    const contactRing = new THREE.Mesh(
      createSculptedRingGeo(0.56, 0.055, 24, 0.3),
      new THREE.MeshBasicMaterial({
        color: '#05070C',
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    contactRing.position.y = 0.022;
    rig.root.add(contactRing);
    const ringMat = rig.auraRing.material as THREE.MeshBasicMaterial;
    ringMat.color.copy(isPlayer ? _meTeamColor : _rivalTeamColor);
    ringMat.opacity = isPlayer ? 0.68 : 0.62;

    // PvP-only crisp anime cel-shaded dark ink outline hull on primary body/head/hair meshes
    // (explicitly excludes face details like eyes, brows, nose, mouth, ears, scars so faces stay sharp!)
    if (!this.isSoftwareGl && !this.highPerformance) {
      const outlineTargets: THREE.Mesh[] = [];
      rig.bodyGroup.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (
          mesh.isMesh &&
          mesh.geometry &&
          !mesh.userData.isAnimeFaceDetail &&
          !mesh.userData.isPvpInkOutline &&
          mesh !== rig.auraShell &&
          mesh !== rig.chargeOrb &&
          mesh !== rig.shadowMesh &&
          mesh !== rig.auraRing
        ) {
          outlineTargets.push(mesh);
        }
      });
      for (let i = 0; i < outlineTargets.length; i += 1) {
        const src = outlineTargets[i];
        const m = src.material as THREE.MeshToonMaterial;
        if (m && m.isMeshToonMaterial) {
          const outlineMat = new THREE.MeshBasicMaterial({
            color: '#070A12',
            side: THREE.BackSide,
          });
          const hull = new THREE.Mesh(src.geometry, outlineMat);
          hull.scale.setScalar(1.042);
          hull.userData.isPvpInkOutline = true;
          src.add(hull);
        }
      }
    }

    // PvP-only spiky flame aura crown orbiting outer perimeter during charge / clash / awakening
    const flameSpikeGeo = createSculptedSpireGeo(0.14, 0.045, 0.82, 5, 0.06);
    const flameSpikes: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      angle: number;
      radius: number;
      speed: number;
      phase: number;
    }> = [];
    for (let i = 0; i < 10; i += 1) {
      const fMat = new THREE.MeshBasicMaterial({
        color: isPlayer
          ? i % 2 === 0
            ? '#FEF08A'
            : '#FACC15'
          : i % 2 === 0
          ? '#E879F9'
          : '#7E22CE',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const fMesh = new THREE.Mesh(flameSpikeGeo, fMat);
      fMesh.visible = false;
      rig.root.add(fMesh);
      flameSpikes.push({
        mesh: fMesh,
        mat: fMat,
        angle: (i / 10) * Math.PI * 2,
        radius: 0.56 + (i % 2) * 0.16,
        speed: 1.45 + (i % 3) * 0.35,
        phase: i / 10,
      });
    }
    rig.root.userData.pvpFlameSpikes = flameSpikes;

    // PvP-only enveloping stylized aura layers (keeps semiChibiAnime3D.ts untouched for Torre/Salas)
    if (isPlayer) {
      const outerHaloRing = new THREE.Mesh(
        createSculptedRingGeo(0.76, 0.036, 28, 0.35),
        new THREE.MeshBasicMaterial({
          color: '#7DD3FC',
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      outerHaloRing.position.y = 0.04;
      rig.root.add(outerHaloRing);
      rig.root.userData.pvpPlayerOuterRing = outerHaloRing;

      // Pooled rising sparks orbiting player body
      const sparkGeo = createSculptedSpireGeo(0.036, 0.036, 0.19, 4, 0);
      const sparks: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; angle: number; speed: number; radius: number; phase: number }> = [];
      for (let i = 0; i < 6; i += 1) {
        const sMat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? '#FEF08A' : '#7DD3FC',
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const sMesh = new THREE.Mesh(sparkGeo, sMat);
        rig.root.add(sMesh);
        sparks.push({
          mesh: sMesh,
          mat: sMat,
          angle: (i / 6) * Math.PI * 2,
          speed: 0.95 + (i % 3) * 0.28,
          radius: 0.48 + (i % 2) * 0.16,
          phase: i / 6,
        });
      }
      rig.root.userData.pvpPlayerSparks = sparks;
    } else {
      // Rival dark/violet ground aura + upper halo ring for instant silhouette read
      const darkGroundMat = new THREE.MeshBasicMaterial({
        color: '#7E22CE',
        transparent: true,
        opacity: 0.46,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const darkGroundRing = new THREE.Mesh(
        createSculptedRingGeo(0.74, 0.065, 28, 0.35),
        darkGroundMat
      );
      darkGroundRing.position.y = 0.035;
      rig.root.add(darkGroundRing);
      rig.root.userData.pvpRivalDarkRing = darkGroundRing;

      const upperHaloMat = new THREE.MeshBasicMaterial({
        color: '#C084FC',
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const upperHalo = new THREE.Mesh(
        createSculptedRingGeo(0.46, 0.03, 24, 0.35),
        upperHaloMat
      );
      upperHalo.position.y = 2.02;
      rig.root.add(upperHalo);
      rig.root.userData.pvpRivalHalo = upperHalo;

      const shadowEnvelopeMat = new THREE.MeshBasicMaterial({
        color: '#3B0764',
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const shadowEnvelope = new THREE.Mesh(
        createSculptedOrbGeo(0.62, 0.88, 0.56, 12, 8),
        shadowEnvelopeMat
      );
      shadowEnvelope.position.y = 0.92;
      rig.root.add(shadowEnvelope);
      rig.root.userData.pvpRivalEnvelope = shadowEnvelope;
    }

    return rig;
  }

  private initFighterState(
    side: 'me' | 'rival',
    spec: PvpFighterVisualSpec,
    homeX: number,
    homeZ: number,
    baseYaw: number
  ): FighterRuntimeState {
    const isPlayer = side === 'me';
    const rig = this.createFighterRig(spec, isPlayer);
    rig.root.position.set(homeX, 0, homeZ);
    this.attachShieldToRig(rig, spec.auraColor);
    this.scene.add(rig.root);

    const shieldDome = rig.root.userData.pvpShieldDome as THREE.Mesh;
    const shieldDomeMat = rig.root.userData.pvpShieldDomeMat as THREE.MeshBasicMaterial;
    const shieldRing = rig.root.userData.pvpShieldRing as THREE.Mesh;
    const shieldRingMat = rig.root.userData.pvpShieldRingMat as THREE.MeshBasicMaterial;

    return {
      side,
      spec,
      rig,
      shieldDome,
      shieldDomeMat,
      shieldRing,
      shieldRingMat,
      homeX,
      homeZ,
      baseYaw,
      posX: homeX,
      posY: 0,
      posZ: homeZ,
      velX: 0,
      velZ: 0,
      knockVelX: 0,
      knockVelZ: 0,
      yaw: baseYaw,
      walkPhase: 0,
      moving: false,
      dashTimer: 0,
      dashDirX: 0,
      dashDirZ: isPlayer ? -1 : 1,
      esquivaTimer: 0,
      chargingKi: false,
      falling: false,
      fallVelY: 0,
      holeGraceTimer: 0,
      fallReportSent: false,
      targetNetX: homeX,
      targetNetZ: homeZ,
      targetNetYaw: baseYaw,
      netMoving: false,
      netDashing: false,
      netFalling: false,
      netFallY: 0,
      hasNetPose: false,
      attackTimer: 0,
      attackTotalDuration: 0.36,
      attackWindupRatio: 0.14,
      attackReleaseFired: true,
      attackKind: 'strike',
      attackTier: 0,
      activeChoreography: null,
      pendingTargetSide: isPlayer ? 'rival' : 'me',
      pendingSkillColor: spec.auraColor || '#38BDF8',
      pendingCrit: false,
      pendingBlocked: false,
      overheadOrbTimer: 0,
      isGenkidama: false,
      hitTimer: 0,
      staggerTimer: 0,
      guardFlashTimer: 0,
      evoTimer: 0,
      evoColor: spec.auraColor,
      afterimageTimer: 0,
      afterimageColor: '#38BDF8',
      landDustCooldown: 0,
      wasDashOrDodge: false,
    };
  }

  private attachShieldToRig(rig: SemiChibiRig3D, auraColor: string): void {
    const domeMat = new THREE.MeshBasicMaterial({
      color: auraColor || '#A855F7',
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(
      createSculptedOrbGeo(0.68, 0.94, 0.68, 14, 10),
      domeMat
    );
    dome.position.y = 0.92;
    dome.visible = false;
    rig.root.add(dome);

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(
      createSculptedRingGeo(0.76, 0.032, 20, 0.5),
      ringMat
    );
    ring.position.y = 0.92;
    ring.visible = false;
    rig.root.add(ring);

    rig.root.userData.pvpShieldDome = dome;
    rig.root.userData.pvpShieldDomeMat = domeMat;
    rig.root.userData.pvpShieldRing = ring;
    rig.root.userData.pvpShieldRingMat = ringMat;
  }

  private computeDeterministicBreakOrder(): void {
    const innerIndices: number[] = [];
    const ringIndices: number[] = [];
    for (let row = 0; row < TILE_ROWS; row += 1) {
      for (let col = 0; col < TILE_COLS; col += 1) {
        const idx = row * TILE_COLS + col;
        const isCorner =
          (row === 0 || row === TILE_ROWS - 1) && (col === 0 || col === TILE_COLS - 1);
        if (isCorner) continue;
        if (row >= 1 && row <= TILE_ROWS - 2 && col >= 1 && col <= TILE_COLS - 2) {
          innerIndices.push(idx);
        } else {
          ringIndices.push(idx);
        }
      }
    }
    const rng = createSeededRng(this.floorSeed);
    const shuffle = (arr: number[]) => {
      for (let i = arr.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
    };
    shuffle(innerIndices);
    shuffle(ringIndices);
    this.floorBreakOrder = [...innerIndices, ...ringIndices];
    this.floorBreakCursor = 0;
  }

  private buildBreakableFloorGrid(theme: PvpArenaThemeMeta): void {
    disposeSemiChibiGroup3D(this.floorTilesGroup);
    while (this.floorTilesGroup.children.length > 0) {
      this.floorTilesGroup.remove(this.floorTilesGroup.children[0]);
    }
    disposeSemiChibiGroup3D(this.centerMedallionGroup);
    while (this.centerMedallionGroup.children.length > 0) {
      this.centerMedallionGroup.remove(this.centerMedallionGroup.children[0]);
    }

    const prevStates = this.floorTiles.map((t) => ({
      status: t.status,
      timer: t.timer,
      maxTimer: t.maxTimer,
      tiltDirX: t.tiltDirX,
      tiltDirZ: t.tiltDirZ,
    }));
    this.floorTiles = [];

    const toonRamp = getToonRampTexture(4);
    const stoneAlbA = getStoneAlbedoDataTexture(
      theme.floorPrimary,
      theme.floorSecondary,
      theme.groutColor,
      19
    );
    const stoneAlbB = getStoneAlbedoDataTexture(
      theme.floorSecondary,
      theme.floorPrimary,
      theme.groutColor,
      37
    );
    const stoneBump = getStoneBumpDataTexture(29);

    this.intactFloorMatA = new THREE.MeshToonMaterial({
      color: '#FFFFFF',
      map: stoneAlbA,
      bumpMap: stoneBump,
      bumpScale: 0.035,
      gradientMap: toonRamp,
    });
    this.intactFloorMatB = new THREE.MeshToonMaterial({
      color: '#FFFFFF',
      map: stoneAlbB,
      bumpMap: stoneBump,
      bumpScale: 0.035,
      gradientMap: toonRamp,
    });

    const tileGeo = createSculptedSlabGeo(
      TILE_W - TILE_GAP,
      0.44,
      TILE_D - TILE_GAP,
      0.035,
      0.075
    );
    const crackLineGeoA = createSculptedSlabGeo(TILE_W * 0.88, 0.014, 0.085, 0.003, 0.015);
    const crackLineGeoB = createSculptedSlabGeo(TILE_W * 0.62, 0.014, 0.065, 0.003, 0.012);
    const borderStripGeoH = createSculptedSlabGeo(TILE_W - 0.14, 0.014, 0.07, 0.003, 0.01);
    const borderStripGeoV = createSculptedSlabGeo(0.07, 0.014, TILE_D - 0.14, 0.003, 0.01);
    const rimEdgeHGeo = createSculptedSlabGeo(TILE_W - 0.02, 0.052, 0.075, 0.01, 0.015);
    const rimEdgeVGeo = createSculptedSlabGeo(0.075, 0.052, TILE_D - 0.02, 0.01, 0.015);

    for (let row = 0; row < TILE_ROWS; row += 1) {
      for (let col = 0; col < TILE_COLS; col += 1) {
        const idx = row * TILE_COLS + col;
        const x = -PLAY_HALF_X + (col + 0.5) * TILE_W;
        const z = -PLAY_HALF_Z + (row + 0.5) * TILE_D;
        const parity = (row + col) % 2 === 0;

        const mesh = new THREE.Mesh(
          tileGeo,
          parity ? this.intactFloorMatA : this.intactFloorMatB
        );
        mesh.position.set(x, -0.22, z);
        mesh.receiveShadow = true;
        this.floorTilesGroup.add(mesh);

        // Warning crack fissure overlay
        const crackGroup = new THREE.Group();
        crackGroup.position.set(x, 0.018, z);
        crackGroup.visible = false;

        const crackMat = new THREE.MeshBasicMaterial({
          color: '#F59E0B',
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        });
        const cA = new THREE.Mesh(crackLineGeoA, crackMat);
        cA.rotation.y = 0.64;
        crackGroup.add(cA);

        const cB = new THREE.Mesh(crackLineGeoA, crackMat);
        cB.rotation.y = -0.64;
        crackGroup.add(cB);

        const cC = new THREE.Mesh(crackLineGeoB, crackMat);
        cC.rotation.y = 0.12;
        crackGroup.add(cC);

        const borderMat = new THREE.MeshBasicMaterial({
          color: '#E62129',
          transparent: true,
          opacity: 0.75,
          depthWrite: false,
        });
        const bTop = new THREE.Mesh(borderStripGeoH, borderMat);
        bTop.position.set(0, 0.002, -(TILE_D - 0.16) * 0.5);
        crackGroup.add(bTop);

        const bBot = new THREE.Mesh(borderStripGeoH, borderMat);
        bBot.position.set(0, 0.002, (TILE_D - 0.16) * 0.5);
        crackGroup.add(bBot);

        const bLeft = new THREE.Mesh(borderStripGeoV, borderMat);
        bLeft.position.set(-(TILE_W - 0.16) * 0.5, 0.002, 0);
        crackGroup.add(bLeft);

        const bRight = new THREE.Mesh(borderStripGeoV, borderMat);
        bRight.position.set((TILE_W - 0.16) * 0.5, 0.002, 0);
        crackGroup.add(bRight);

        this.floorTilesGroup.add(crackGroup);

        // Open hole perimeter hazard rim
        const rimGroup = new THREE.Group();
        rimGroup.position.set(x, 0.015, z);
        rimGroup.visible = false;
        const rimMat = new THREE.MeshBasicMaterial({
          color: '#E62129',
          transparent: true,
          opacity: 0.85,
        });
        const rN = new THREE.Mesh(rimEdgeHGeo, rimMat);
        rN.position.set(0, 0, -TILE_D * 0.5);
        rimGroup.add(rN);
        const rS = new THREE.Mesh(rimEdgeHGeo, rimMat);
        rS.position.set(0, 0, TILE_D * 0.5);
        rimGroup.add(rS);
        const rW = new THREE.Mesh(rimEdgeVGeo, rimMat);
        rW.position.set(-TILE_W * 0.5, 0, 0);
        rimGroup.add(rW);
        const rE = new THREE.Mesh(rimEdgeVGeo, rimMat);
        rE.position.set(TILE_W * 0.5, 0, 0);
        rimGroup.add(rE);
        this.floorTilesGroup.add(rimGroup);

        const saved = prevStates[idx];
        const status: TileBreakStatus = saved ? saved.status : 'intact';
        if (status === 'broken') {
          mesh.visible = false;
          rimGroup.visible = true;
        } else if (status === 'cracking') {
          crackGroup.visible = true;
        }

        this.floorTiles.push({
          index: idx,
          col,
          row,
          x,
          z,
          status,
          timer: saved ? saved.timer : 0,
          maxTimer: saved ? saved.maxTimer : 2.2,
          tiltDirX: saved ? saved.tiltDirX : ((col % 2 === 0 ? 1 : -1) * 0.9),
          tiltDirZ: saved ? saved.tiltDirZ : ((row % 2 === 0 ? 1 : -1) * 0.7),
          mesh,
          crackGroup,
          crackMat,
          borderMat,
          rimGroup,
          rimMat,
        });
      }
    }

    // Center Clash Zone Concentric Crimson/White Target Markings matching 1000175847.png
    const outerMedallionRing = new THREE.Mesh(
      createSculptedRingGeo(3.25, 0.068, 36, 0.3),
      new THREE.MeshBasicMaterial({
        color: theme.id === 'sky_temple' ? '#DC2626' : '#E62129',
        transparent: true,
        opacity: 0.54,
        depthWrite: false,
      })
    );
    outerMedallionRing.position.y = 0.012;
    this.centerMedallionGroup.add(outerMedallionRing);

    const midMedallionRing = new THREE.Mesh(
      createSculptedRingGeo(2.35, 0.056, 32, 0.3),
      new THREE.MeshBasicMaterial({
        color: '#F8FAFC',
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      })
    );
    midMedallionRing.position.y = 0.013;
    this.centerMedallionGroup.add(midMedallionRing);

    const innerMedallionRing = new THREE.Mesh(
      createSculptedRingGeo(1.42, 0.052, 28, 0.3),
      new THREE.MeshBasicMaterial({
        color: '#DC2626',
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      })
    );
    innerMedallionRing.position.y = 0.014;
    this.centerMedallionGroup.add(innerMedallionRing);

    const coreDiscRing = new THREE.Mesh(
      createSculptedRingGeo(0.62, 0.06, 24, 0.3),
      new THREE.MeshBasicMaterial({
        color: '#F8FAFC',
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      })
    );
    coreDiscRing.position.y = 0.015;
    this.centerMedallionGroup.add(coreDiscRing);

    const centerLine = new THREE.Mesh(
      createSculptedSlabGeo(PLAY_WIDTH - 0.65, 0.01, 0.075, 0.002, 0.01),
      new THREE.MeshBasicMaterial({
        color: '#DC2626',
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
      })
    );
    centerLine.position.y = 0.01;
    this.centerMedallionGroup.add(centerLine);
  }

  private initDebrisPool(): void {
    const chunkGeo = createSculptedRockGeo(0.18, 7);
    const puffGeo = createSculptedOrbGeo(0.24, 0.2, 0.24, 10, 7);
    const chunkMat = new THREE.MeshToonMaterial({
      color: this.arenaTheme.floorSecondary,
      gradientMap: getToonRampTexture(3),
    });

    for (let i = 0; i < 4; i += 1) {
      const group = new THREE.Group();
      group.visible = false;
      const chunks: DebrisSlot['chunks'] = [];
      for (let c = 0; c < 6; c += 1) {
        const ang = (c / 6) * Math.PI * 2;
        const m = new THREE.Mesh(chunkGeo, chunkMat);
        group.add(m);
        chunks.push({
          mesh: m,
          vx: Math.cos(ang) * (1.2 + (c % 2) * 0.6),
          vy: 1.8 + (c % 3) * 0.7,
          vz: Math.sin(ang) * (1.2 + (c % 2) * 0.6),
          spinX: (c % 2 === 0 ? 1 : -1) * 6.5,
          spinZ: (c % 2 === 0 ? -1 : 1) * 5.2,
        });
      }
      const puffs: DebrisSlot['puffs'] = [];
      for (let p = 0; p < 4; p += 1) {
        const ang = (p / 4) * Math.PI * 2 + 0.4;
        const mat = new THREE.MeshBasicMaterial({
          color: '#CBD5E1',
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        const m = new THREE.Mesh(puffGeo, mat);
        group.add(m);
        puffs.push({
          mesh: m,
          mat,
          vx: Math.cos(ang) * 1.15,
          vy: 0.85 + (p % 2) * 0.4,
          vz: Math.sin(ang) * 1.15,
        });
      }
      this.scene.add(group);
      this.debrisPool.push({
        active: false,
        timer: 0,
        group,
        chunks,
        puffs,
      });
    }
  }

  private spawnFloorDebrisBurst(x: number, z: number): void {
    const slot = this.debrisPool.find((d) => !d.active) || this.debrisPool[0];
    if (!slot) return;
    slot.active = true;
    slot.timer = 0.85;
    slot.group.visible = true;
    slot.group.position.set(x, 0.05, z);
    for (let i = 0; i < slot.chunks.length; i += 1) {
      const ch = slot.chunks[i];
      ch.mesh.position.set((i - 2.5) * 0.12, 0.08, ((i % 3) - 1) * 0.14);
      ch.mesh.rotation.set(0, 0, 0);
      ch.mesh.scale.setScalar(0.9 + (i % 3) * 0.25);
    }
    for (let i = 0; i < slot.puffs.length; i += 1) {
      const pf = slot.puffs[i];
      pf.mesh.position.set(0, 0.12, 0);
      pf.mesh.scale.setScalar(0.75);
      pf.mat.opacity = 0.65;
    }
  }

  private clearAllMeteorites(): void {
    for (let i = 0; i < this.meteorPool.length; i += 1) {
      const m = this.meteorPool[i];
      m.active = false;
      m.group.visible = false;
      m.shockRing.visible = false;
      m.scorchMesh.visible = false;
    }
    this.meteorSpawnCooldown = 2.0;
  }

  private initMeteorPool(): void {
    const rockGeo = createSculptedRockGeo(0.44, 19);
    const flameGeo = createSculptedSpireGeo(0.56, 0.56, 1.55, 8, 0.04);
    const scorchGeo = createSculptedDiscPlateGeo(1.02, 1.02, 0.012, 20);
    const glowGeo = createSculptedDiscPlateGeo(0.98, 0.98, 0.01, 20);
    const crossGeo = createSculptedSlabGeo(1.55, 0.012, 0.09, 0.003, 0.012);
    const outerRingGeo = createSculptedRingGeo(0.95, 0.085, 24, 0.35);
    const closingRingGeo = createSculptedRingGeo(0.32, 0.065, 20, 0.35);
    const shockRingGeo = createSculptedRingGeo(0.8, 0.18, 24, 0.35);

    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group();
      group.visible = false;

      const glowMat = new THREE.MeshBasicMaterial({
        color: '#F59E0B',
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const glowDisc = new THREE.Mesh(glowGeo, glowMat);
      glowDisc.position.y = 0.032;
      group.add(glowDisc);

      const outerMat = new THREE.MeshBasicMaterial({
        color: '#F59E0B',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const outerRing = new THREE.Mesh(outerRingGeo, outerMat);
      outerRing.position.y = 0.04;
      group.add(outerRing);

      const closingMat = new THREE.MeshBasicMaterial({
        color: '#FACC15',
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const closingRing = new THREE.Mesh(closingRingGeo, closingMat);
      closingRing.position.y = 0.045;
      group.add(closingRing);

      const crossA = new THREE.Mesh(crossGeo, outerMat);
      crossA.rotation.y = Math.PI * 0.25;
      crossA.position.y = 0.042;
      group.add(crossA);

      const crossB = new THREE.Mesh(crossGeo, outerMat);
      crossB.rotation.y = -Math.PI * 0.25;
      crossB.position.y = 0.042;
      group.add(crossB);

      const boulder = new THREE.Group();
      const boulderCoreMat = new THREE.MeshStandardMaterial({
        color: '#2B1B17',
        emissive: '#F59E0B',
        emissiveIntensity: 1.0,
        roughness: 0.65,
        metalness: 0.18,
      });
      const coreMesh = new THREE.Mesh(rockGeo, boulderCoreMat);
      boulder.add(coreMesh);

      const boulderFlameMat = new THREE.MeshBasicMaterial({
        color: '#F97316',
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const flameMesh = new THREE.Mesh(flameGeo, boulderFlameMat);
      flameMesh.position.y = 0.05;
      boulder.add(flameMesh);
      group.add(boulder);

      const shockMat = new THREE.MeshBasicMaterial({
        color: '#F59E0B',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const shockRing = new THREE.Mesh(shockRingGeo, shockMat);
      shockRing.position.y = 0.06;
      shockRing.visible = false;
      group.add(shockRing);

      const scorchMat = new THREE.MeshBasicMaterial({
        map: getSoftShadowDataTexture(),
        color: '#1A0B08',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const scorchMesh = new THREE.Mesh(scorchGeo, scorchMat);
      scorchMesh.position.y = 0.032;
      scorchMesh.visible = false;
      group.add(scorchMesh);

      this.scene.add(group);
      this.meteorPool.push({
        active: false,
        variant: 'normal',
        x: 0,
        z: 0,
        phase: 'warn',
        timer: 0,
        maxWarn: 1.15,
        impacted: false,
        group,
        outerRing,
        outerMat,
        closingRing,
        closingMat,
        glowDisc,
        glowMat,
        crossA,
        crossB,
        boulder,
        boulderCoreMat,
        boulderFlameMat,
        shockRing,
        shockMat,
        scorchMesh,
        scorchMat,
      });
    }
  }

  private buildArenaEnvironment(theme: PvpArenaThemeMeta): void {
    if (this.skyBackdropTex) {
      this.skyBackdropTex.dispose();
      this.skyBackdropTex = null;
    }
    disposeSemiChibiGroup3D(this.arenaGroup);
    while (this.arenaGroup.children.length > 0) {
      this.arenaGroup.remove(this.arenaGroup.children[0]);
    }
    this.ambientFloaters = [];

    this.arenaTheme = theme;
    this.skyBackdropTex = buildSkyBackdropDataTexture(theme);
    this.scene.background = this.skyBackdropTex;
    this.scene.fog = new THREE.FogExp2(theme.fogColor, 0.018);

    this.hemiLight.color.set(theme.hemiSky);
    this.hemiLight.groundColor.set(theme.hemiGround);
    this.hemiLight.intensity =
      theme.id === 'fractured_void' || theme.id === 'volcanic_crater' ? 1.26 : 1.1;
    this.keyLight.color.set(theme.keyLightColor);
    this.keyLight.intensity =
      theme.id === 'fractured_void' ? 2.15 : 2.02;
    this.rimLight.color.set(theme.rimLightColor);
    this.rimLight.intensity =
      theme.id === 'sky_temple' || theme.id === 'martial_arena' ? 1.48 : 1.68;

    const toonRamp = getToonRampTexture(4);
    const curbMat = new THREE.MeshToonMaterial({
      color: theme.rimColor,
      gradientMap: toonRamp,
    });
    const trimMat = new THREE.MeshToonMaterial({
      color: theme.trimAccent,
      emissive: theme.trimAccent,
      emissiveIntensity: 0.45,
      gradientMap: toonRamp,
    });

    // Raised outer border curb around the 9x9 tile arena
    const hBorderGeo = createBeveledDeckGeo(
      ARENA_OUTER_HALF_X * 2,
      0.95,
      BORDER_THICKNESS,
      0.16,
      0.06
    );
    const vBorderGeo = createBeveledDeckGeo(
      BORDER_THICKNESS,
      0.95,
      PLAY_DEPTH + 0.08,
      0.16,
      0.06
    );

    const northBorder = new THREE.Mesh(hBorderGeo, curbMat);
    northBorder.position.set(0, -0.34, -(PLAY_HALF_Z + BORDER_THICKNESS * 0.5));
    northBorder.receiveShadow = true;
    this.arenaGroup.add(northBorder);

    const southBorder = new THREE.Mesh(hBorderGeo, curbMat);
    southBorder.position.set(0, -0.34, PLAY_HALF_Z + BORDER_THICKNESS * 0.5);
    southBorder.receiveShadow = true;
    this.arenaGroup.add(southBorder);

    const westBorder = new THREE.Mesh(vBorderGeo, curbMat);
    westBorder.position.set(-(PLAY_HALF_X + BORDER_THICKNESS * 0.5), -0.34, 0);
    westBorder.receiveShadow = true;
    this.arenaGroup.add(westBorder);

    const eastBorder = new THREE.Mesh(vBorderGeo, curbMat);
    eastBorder.position.set(PLAY_HALF_X + BORDER_THICKNESS * 0.5, -0.34, 0);
    eastBorder.receiveShadow = true;
    this.arenaGroup.add(eastBorder);

    // Outer perimeter yellow/gold luminous border trim strips on top of the curb
    const goldTrimMat = new THREE.MeshToonMaterial({
      color: '#FACC15',
      emissive: '#F59E0B',
      emissiveIntensity: 0.36,
      gradientMap: toonRamp,
    });
    const hTrimGeo = createSculptedSlabGeo(PLAY_WIDTH + 0.24, 0.085, 0.18, 0.015, 0.03);
    const vTrimGeo = createSculptedSlabGeo(0.18, 0.085, PLAY_DEPTH + 0.24, 0.015, 0.03);
    const nTrim = new THREE.Mesh(hTrimGeo, goldTrimMat);
    nTrim.position.set(0, 0.145, -(PLAY_HALF_Z + 0.09));
    this.arenaGroup.add(nTrim);
    const sTrim = new THREE.Mesh(hTrimGeo, goldTrimMat);
    sTrim.position.set(0, 0.145, PLAY_HALF_Z + 0.09);
    this.arenaGroup.add(sTrim);
    const wTrim = new THREE.Mesh(vTrimGeo, goldTrimMat);
    wTrim.position.set(-(PLAY_HALF_X + 0.09), 0.145, 0);
    this.arenaGroup.add(wTrim);
    const eTrim = new THREE.Mesh(vTrimGeo, goldTrimMat);
    eTrim.position.set(PLAY_HALF_X + 0.09, 0.145, 0);
    this.arenaGroup.add(eTrim);

    // Low white perimeter railings with evenly spaced white pillars (matches arena visual reference)
    const whiteRailMat = new THREE.MeshToonMaterial({
      color: '#F1F5F9',
      gradientMap: toonRamp,
    });
    const railPillarGeo = createSculptedLoftGeo(
      [
        { y: -0.46, rx: 0.2, rz: 0.2 },
        { y: 0.46, rx: 0.16, rz: 0.16 },
      ],
      8
    );
    const railCapGeo = createSculptedOrbGeo(0.19, 0.11, 0.19, 8, 6);
    const railSpanHGeo = createSculptedSlabGeo(PLAY_WIDTH + 0.56, 0.1, 0.12, 0.02, 0.02);
    const railSpanVGeo = createSculptedSlabGeo(0.12, 0.1, PLAY_DEPTH + 0.56, 0.02, 0.02);

    const railZOff = PLAY_HALF_Z + 0.34;
    const railXOff = PLAY_HALF_X + 0.34;
    const railHeights = [0.46, 0.78];
    for (let r = 0; r < railHeights.length; r += 1) {
      const ry = railHeights[r];
      const nRail = new THREE.Mesh(railSpanHGeo, whiteRailMat);
      nRail.position.set(0, ry, -railZOff);
      this.arenaGroup.add(nRail);
      const sRail = new THREE.Mesh(railSpanHGeo, whiteRailMat);
      sRail.position.set(0, ry, railZOff);
      this.arenaGroup.add(sRail);
      const wRail = new THREE.Mesh(railSpanVGeo, whiteRailMat);
      wRail.position.set(-railXOff, ry, 0);
      this.arenaGroup.add(wRail);
      const eRail = new THREE.Mesh(railSpanVGeo, whiteRailMat);
      eRail.position.set(railXOff, ry, 0);
      this.arenaGroup.add(eRail);
    }

    const sidePillarCount = 5;
    for (let i = 1; i <= sidePillarCount; i += 1) {
      const frac = -1 + (i / (sidePillarCount + 1)) * 2;
      const px = frac * PLAY_HALF_X;
      const pz = frac * PLAY_HALF_Z;
      const coords: Array<[number, number]> = [
        [px, -railZOff],
        [px, railZOff],
        [-railXOff, pz],
        [railXOff, pz],
      ];
      for (let c = 0; c < coords.length; c += 1) {
        const [ox, oz] = coords[c];
        const post = new THREE.Mesh(railPillarGeo, whiteRailMat);
        post.position.set(ox, 0.52, oz);
        this.arenaGroup.add(post);
        const cap = new THREE.Mesh(railCapGeo, goldTrimMat);
        cap.position.set(ox, 1.0, oz);
        this.arenaGroup.add(cap);
      }
    }

    // Corner sculpted white pedestals & floating beacons marking outer boundaries
    const cornerBaseGeo = createSculptedLoftGeo(
      [
        { y: -0.45, rx: 0.48, rz: 0.48 },
        { y: 0.45, rx: 0.34, rz: 0.34 },
      ],
      8
    );
    const cornerOrbGeo = createSculptedSpireGeo(0.24, 0.24, 0.48, 6, 0);
    const corners: Array<[number, number]> = [
      [-railXOff, -railZOff],
      [railXOff, -railZOff],
      [-railXOff, railZOff],
      [railXOff, railZOff],
    ];
    for (let i = 0; i < corners.length; i += 1) {
      const [cx, cz] = corners[i];
      const pedestal = new THREE.Mesh(cornerBaseGeo, whiteRailMat);
      pedestal.position.set(cx, 0.52, cz);
      pedestal.castShadow = !this.isSoftwareGl;
      this.arenaGroup.add(pedestal);

      const orb = new THREE.Mesh(cornerOrbGeo, trimMat);
      orb.position.set(cx, 1.24, cz);
      this.arenaGroup.add(orb);
      this.ambientFloaters.push({
        mesh: orb,
        baseY: 1.24,
        speed: 2.4,
        phase: i * 1.4,
        spin: 1.6,
      });
    }

    // Outdoor cel-shaded backdrop landmarks (positioned cleanly outside 9x9 arena)
    if (theme.id === 'sky_temple') {
      const pillarMat = new THREE.MeshToonMaterial({
        color: '#E2E8F0',
        gradientMap: toonRamp,
      });
      const goldMat = new THREE.MeshToonMaterial({
        color: '#FACC15',
        emissive: '#F59E0B',
        emissiveIntensity: 0.28,
        gradientMap: toonRamp,
      });
      const cloudMat = new THREE.MeshToonMaterial({
        color: '#F1F5F9',
        gradientMap: toonRamp,
      });

      const pillarPositions: Array<[number, number, number]> = [
        [-11.8, -12.2, 5.2],
        [11.8, -12.2, 5.2],
        [-6.2, -14.1, 6.0],
        [6.2, -14.1, 6.0],
      ];
      for (const [px, pz, ph] of pillarPositions) {
        const col = new THREE.Mesh(
          createSculptedLoftGeo(
            [
              { y: -ph * 0.5, rx: 0.56, rz: 0.56 },
              { y: ph * 0.5, rx: 0.44, rz: 0.44 },
            ],
            12
          ),
          pillarMat
        );
        col.position.set(px, ph * 0.5 - 1.6, pz);
        this.arenaGroup.add(col);
        const cap = new THREE.Mesh(
          createSculptedLoftGeo(
            [
              { y: -0.15, rx: 0.58, rz: 0.58 },
              { y: 0.15, rx: 0.76, rz: 0.76 },
            ],
            12
          ),
          goldMat
        );
        cap.position.set(px, ph - 1.5, pz);
        this.arenaGroup.add(cap);
      }

      const cloudGeo = createSculptedOrbGeo(1.4, 0.75, 1.05, 12, 8);
      const cloudCoords: Array<[number, number, number, number]> = [
        [-13.8, -3.2, -13.0, 1.65],
        [-4.8, -3.8, -15.0, 2.05],
        [4.9, -3.5, -14.5, 1.85],
        [14.0, -3.0, -12.8, 1.6],
        [-13.2, -3.5, 2.8, 1.45],
        [13.4, -3.4, 3.0, 1.45],
      ];
      for (let i = 0; i < cloudCoords.length; i += 1) {
        const [x, y, z, s] = cloudCoords[i];
        const cl = new THREE.Mesh(cloudGeo, cloudMat);
        cl.position.set(x, y, z);
        cl.scale.set(s * 1.4, s * 0.65, s * 1.1);
        this.arenaGroup.add(cl);
        this.ambientFloaters.push({
          mesh: cl,
          baseY: y,
          speed: 0.85,
          phase: i * 1.1,
          spin: 0.04,
        });
      }
    } else if (theme.id === 'volcanic_crater') {
      const basaltMat = new THREE.MeshToonMaterial({
        color: '#271E20',
        gradientMap: toonRamp,
      });
      const lavaSeaMat = new THREE.MeshBasicMaterial({
        color: '#F97316',
        transparent: true,
        opacity: 0.72,
      });
      const lavaGlowPlane = new THREE.Mesh(
        createSculptedDiscPlateGeo(42, 42, 0.1, 24),
        lavaSeaMat
      );
      lavaGlowPlane.position.y = -5.2;
      this.arenaGroup.add(lavaGlowPlane);

      const spireGeo = createSculptedSpireGeo(1.15, 1.15, 5.2, 6, 0.14);
      const spireCoords: Array<[number, number, number, number]> = [
        [-12.2, -12.0, 1.35, 0.15],
        [-5.8, -14.2, 1.6, -0.1],
        [0.5, -14.9, 1.45, 0.08],
        [6.4, -13.9, 1.65, -0.14],
        [12.2, -11.8, 1.3, 0.18],
      ];
      for (const [sx, sz, ss, tilt] of spireCoords) {
        const sp = new THREE.Mesh(spireGeo, basaltMat);
        sp.position.set(sx, -3.2, sz);
        sp.scale.setScalar(ss);
        sp.rotation.z = tilt;
        this.arenaGroup.add(sp);
      }

      const emberMat = new THREE.MeshBasicMaterial({
        color: '#FF5A1F',
        blending: THREE.AdditiveBlending,
      });
      const emberGeo = createSculptedSpireGeo(0.12, 0.12, 0.28, 5, 0);
      for (let i = 0; i < 12; i += 1) {
        const ang = (i / 12) * Math.PI * 2;
        const dist = 11.2 + (i % 3) * 1.8;
        const emb = new THREE.Mesh(emberGeo, emberMat);
        const by = -0.2 + (i % 4) * 0.7;
        emb.position.set(Math.cos(ang) * dist, by, Math.sin(ang) * dist - 1.5);
        this.arenaGroup.add(emb);
        this.ambientFloaters.push({
          mesh: emb,
          baseY: by,
          speed: 2.2 + (i % 3) * 0.4,
          phase: i * 0.7,
          spin: 2.1,
        });
      }
    } else if (theme.id === 'martial_arena') {
      const stoneMat = new THREE.MeshToonMaterial({
        color: '#786B59',
        gradientMap: toonRamp,
      });
      const bannerMat = new THREE.MeshToonMaterial({
        color: '#E62129',
        emissive: '#991B1B',
        emissiveIntensity: 0.3,
        gradientMap: toonRamp,
      });
      const lanternMat = new THREE.MeshToonMaterial({
        color: '#FDE047',
        emissive: '#FACC15',
        emissiveIntensity: 0.85,
        gradientMap: toonRamp,
      });

      const gatePosts: Array<[number, number]> = [
        [-11.2, -11.6],
        [11.2, -11.6],
        [-5.4, -12.6],
        [5.4, -12.6],
      ];
      for (let i = 0; i < gatePosts.length; i += 1) {
        const [gx, gz] = gatePosts[i];
        const post = new THREE.Mesh(
          createSculptedLoftGeo(
            [
              { y: -2.2, rx: 0.46, rz: 0.46 },
              { y: 2.2, rx: 0.38, rz: 0.38 },
            ],
            8
          ),
          stoneMat
        );
        post.position.set(gx, 0.4, gz);
        this.arenaGroup.add(post);

        const banner = new THREE.Mesh(
          createBeveledDeckGeo(0.95, 1.9, 0.12, 0.08, 0.03),
          bannerMat
        );
        banner.position.set(gx, 1.35, gz + 0.35);
        this.arenaGroup.add(banner);

        const lantern = new THREE.Mesh(
          createSculptedOrbGeo(0.28, 0.32, 0.28, 10, 8),
          lanternMat
        );
        lantern.position.set(gx, 2.8, gz);
        this.arenaGroup.add(lantern);
        this.ambientFloaters.push({
          mesh: lantern,
          baseY: 2.8,
          speed: 1.8,
          phase: i * 0.9,
          spin: 0.4,
        });
      }
    } else {
      const shardMat = new THREE.MeshToonMaterial({
        color: '#312E81',
        emissive: '#7C3AED',
        emissiveIntensity: 0.45,
        gradientMap: toonRamp,
      });
      const crystalMat = new THREE.MeshToonMaterial({
        color: '#FACC15',
        emissive: '#A855F7',
        emissiveIntensity: 0.72,
        gradientMap: toonRamp,
      });
      const shardGeo = createSculptedLoftGeo(
        [
          { y: -1.1, rx: 0.02, rz: 0.02 },
          { y: 0, rx: 0.85, rz: 0.85 },
          { y: 1.1, rx: 0.02, rz: 0.02 },
        ],
        6
      );
      const shardCoords: Array<[number, number, number, number]> = [
        [-12.2, 0.9, -11.6, 1.2],
        [-5.8, 2.2, -13.6, 1.05],
        [0.0, 2.8, -14.5, 1.3],
        [6.0, 1.9, -13.4, 1.0],
        [12.2, 0.8, -11.2, 1.25],
        [-11.8, -1.0, 3.4, 0.72],
        [11.8, -1.0, 3.4, 0.78],
      ];
      for (let i = 0; i < shardCoords.length; i += 1) {
        const [sx, sy, sz, ss] = shardCoords[i];
        const shard = new THREE.Mesh(
          shardGeo,
          i % 2 === 0 ? shardMat : crystalMat
        );
        shard.position.set(sx, sy, sz);
        shard.scale.set(ss * 0.7, ss * 1.45, ss * 0.7);
        this.arenaGroup.add(shard);
        this.ambientFloaters.push({
          mesh: shard,
          baseY: sy,
          speed: 1.4 + (i % 3) * 0.35,
          phase: i * 1.25,
          spin: 0.48,
        });
      }
    }

    // Shared distant dimensional horizon ring & ruined monolith silhouettes (depth framing without blocking play)
    const monolithMat = new THREE.MeshToonMaterial({
      color: theme.id === 'sky_temple' ? '#CBD5E1' : '#1E1B24',
      gradientMap: toonRamp,
    });
    const monolithGeo = createSculptedLoftGeo(
      [
        { y: -4.2, rx: 1.45, rz: 1.1 },
        { y: 1.8, rx: 0.96, rz: 0.78 },
        { y: 4.0, rx: 0.65, rz: 0.52 },
      ],
      6
    );
    const monolithAngles = [-2.55, -1.9, -1.25, -0.62, 0.62, 1.25, 1.9, 2.55];
    for (let i = 0; i < monolithAngles.length; i += 1) {
      const ang = monolithAngles[i];
      const dist = 21.5 + (i % 2) * 3.4;
      const mono = new THREE.Mesh(monolithGeo, monolithMat);
      mono.position.set(Math.sin(ang) * dist, -1.8 - (i % 3) * 0.6, Math.cos(ang) * -dist);
      mono.rotation.set((i % 2 === 0 ? 1 : -1) * 0.08, ang * 0.6, (i % 3 - 1) * 0.09);
      mono.scale.set(0.85 + (i % 3) * 0.25, 0.9 + (i % 2) * 0.45, 0.85);
      this.arenaGroup.add(mono);
    }

    const horizonRing = new THREE.Mesh(
      createSculptedRingGeo(18.8, 0.24, 48, 0.45),
      new THREE.MeshBasicMaterial({
        color: theme.trimAccent,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    horizonRing.position.set(0, -1.35, 0);
    this.arenaGroup.add(horizonRing);

    const upperArch = new THREE.Mesh(
      createSculptedRingGeo(23.5, 0.16, 48, 0.45),
      new THREE.MeshBasicMaterial({
        color: theme.rimLightColor,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    upperArch.position.set(0, 6.4, -14.5);
    upperArch.rotation.set(Math.PI * 0.42, 0.12, 0);
    this.arenaGroup.add(upperArch);
    this.ambientFloaters.push({
      mesh: upperArch,
      baseY: 6.4,
      speed: 0.35,
      phase: 0.4,
      spin: 0.06,
    });
  }

  public setArenaTheme(arenaId: PvpArenaThemeId): void {
    const next = PVP_ARENA_THEMES[arenaId];
    if (!next || next.id === this.arenaTheme.id) return;
    this.clearAllMeteorites();
    this.buildArenaEnvironment(next);
    this.buildBreakableFloorGrid(next);
  }

  public setClashClimax(intensity: number): void {
    if (this.disposed) return;
    this.clashClimaxIntensity = THREE.MathUtils.clamp(Number(intensity || 0), 0, 1);
  }

  public setClashCountdownActive(active: boolean): void {
    if (this.disposed) return;
    this.clashCountdownActive = Boolean(active);
  }

  public resetForRematch(nextState: PvpClashSyncState, nextArenaId?: PvpArenaThemeId): void {
    if (this.disposed) return;
    this.clearActiveCombatVfx();
    this.hitStopTimer = 0;
    this.finisherZoomTimer = 0;
    this.camZoomTimer = 0;
    this.camShakeTimer = 0;
    this.camShakeStrength = 0;
    this.camMicroShiftTimer = 0;
    this.clashClimaxIntensity = 0;
    this.clashCountdownActive = false;
    this.railingBounceCooldown = 0;
    this.syncState = nextState;
    this.matchStartMs = nextState.startedAt || Date.now();
    this.floorSeed = nextState.floorSeed || this.floorSeed;
    this.nextFloorBreakAtSec = FLOOR_BREAK_START_SEC;

    if (nextArenaId && PVP_ARENA_THEMES[nextArenaId] && nextArenaId !== this.arenaTheme.id) {
      this.buildArenaEnvironment(PVP_ARENA_THEMES[nextArenaId]);
    }
    // Reset all floor tiles cleanly back to intact
    for (let i = 0; i < this.floorTiles.length; i += 1) {
      const t = this.floorTiles[i];
      t.status = 'intact';
      t.timer = 0;
      t.mesh.visible = true;
      t.mesh.position.set(t.x, -0.22, t.z);
      t.mesh.rotation.set(0, 0, 0);
      t.crackGroup.visible = false;
      t.rimGroup.visible = false;
    }
    this.computeDeterministicBreakOrder();

    // Reset fighters to strict separated opposing spawns facing each other
    const initMeYaw = Math.atan2(RIVAL_HOME_X - ME_HOME_X, RIVAL_HOME_Z - ME_HOME_Z);
    const initRivalYaw = Math.atan2(ME_HOME_X - RIVAL_HOME_X, ME_HOME_Z - RIVAL_HOME_Z);

    const resetFighter = (
      f: FighterRuntimeState,
      spec: PvpFighterVisualSpec,
      hx: number,
      hz: number,
      yaw: number
    ) => {
      f.spec = spec;
      f.homeX = hx;
      f.homeZ = hz;
      f.baseYaw = yaw;
      f.posX = hx;
      f.posY = 0;
      f.posZ = hz;
      f.velX = 0;
      f.velZ = 0;
      f.knockVelX = 0;
      f.knockVelZ = 0;
      f.yaw = yaw;
      f.moving = false;
      f.dashTimer = 0;
      f.esquivaTimer = 0;
      f.chargingKi = false;
      f.falling = false;
      f.fallVelY = 0;
      f.holeGraceTimer = 0;
      f.fallReportSent = false;
      f.targetNetX = hx;
      f.targetNetZ = hz;
      f.targetNetYaw = yaw;
      f.netMoving = false;
      f.netDashing = false;
      f.netFalling = false;
      f.netFallY = 0;
      f.hasNetPose = false;
      f.attackTimer = 0;
      f.attackReleaseFired = true;
      f.activeChoreography = null;
      f.overheadOrbTimer = 0;
      f.hitTimer = 0;
      f.staggerTimer = 0;
      f.guardFlashTimer = 0;
      f.evoTimer = 0;
      f.afterimageTimer = 0;
      f.rig.root.position.set(hx, 0, hz);
      f.shieldDome.visible = false;
      f.shieldRing.visible = false;
    };

    resetFighter(this.meState, nextState.me, ME_HOME_X, ME_HOME_Z, initMeYaw);
    resetFighter(this.rivalState, nextState.rival, RIVAL_HOME_X, RIVAL_HOME_Z, initRivalYaw);

    // Rebuild character rigs cleanly if charId changed (e.g. Mirror Mode)
    const rebuildIfNeeded = (f: FighterRuntimeState, spec: PvpFighterVisualSpec, isPlayer: boolean) => {
      this.scene.remove(f.rig.root);
      disposeSemiChibiGroup3D(f.rig.root);
      const rebuilt = this.createFighterRig(spec, isPlayer);
      rebuilt.root.position.set(f.posX, 0, f.posZ);
      this.attachShieldToRig(rebuilt, spec.auraColor);
      this.scene.add(rebuilt.root);
      f.rig = rebuilt;
      f.shieldDome = rebuilt.root.userData.pvpShieldDome as THREE.Mesh;
      f.shieldDomeMat = rebuilt.root.userData.pvpShieldDomeMat as THREE.MeshBasicMaterial;
      f.shieldRing = rebuilt.root.userData.pvpShieldRing as THREE.Mesh;
      f.shieldRingMat = rebuilt.root.userData.pvpShieldRingMat as THREE.MeshBasicMaterial;
    };
    rebuildIfNeeded(this.meState, nextState.me, true);
    rebuildIfNeeded(this.rivalState, nextState.rival, false);

    // Snap camera immediately back to wide separated framing
    const initDx = RIVAL_HOME_X - ME_HOME_X;
    const initDz = RIVAL_HOME_Z - ME_HOME_Z;
    const initDist = Math.hypot(initDx, initDz) || 1;
    this.camForwardX = initDx / initDist;
    this.camForwardZ = initDz / initDist;
    this.camRightX = -this.camForwardZ;
    this.camRightZ = this.camForwardX;

    const isWide = this.cameraPreset === 'elevated_wide';
    const back = isWide ? (this.isPortrait ? 7.6 : 6.2) : this.isPortrait ? 5.9 : 4.65;
    const height = isWide ? (this.isPortrait ? 4.4 : 3.3) : this.isPortrait ? 2.85 : 2.15;
    this.manualCamYawOffset = 0;
    this.manualCamPitchOffset = 0;
    this.manualCamYawTarget = 0;
    this.manualCamPitchTarget = 0;
    this.camCurrentPos.set(
      ME_HOME_X - this.camForwardX * back + this.camRightX * 0.72,
      height,
      ME_HOME_Z - this.camForwardZ * back + this.camRightZ * 0.72
    );
    this.camCurrentLook.set(0, 0.9, 0);
    this.camTargetPos.copy(this.camCurrentPos);
    this.camTargetLook.copy(this.camCurrentLook);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
    this.camera.updateMatrixWorld();
  }

  public setCameraPreset(preset: PvpCameraPresetId): void {
    if (this.disposed || this.cameraPreset === preset) return;
    this.cameraPreset = preset;
    const w = Math.max(1, this.mountEl.clientWidth || 640);
    const h = Math.max(1, this.mountEl.clientHeight || 360);
    this.camera.fov = this.computeResponsiveFov(w / h);
    this.camera.updateProjectionMatrix();
  }

  public getCameraPreset(): PvpCameraPresetId {
    return this.cameraPreset;
  }

  /** Smooth free-canvas touch drag camera orbit with strict pitch clamp */
  public applyTouchCameraDrag(deltaX: number, deltaY: number): void {
    if (this.disposed || this.syncState.clashActive) return;
    const sens = 0.0065 * this.cameraSensitivity;
    this.manualCamYawTarget = THREE.MathUtils.clamp(
      this.manualCamYawTarget - deltaX * sens,
      -0.95,
      0.95
    );
    this.manualCamPitchTarget = THREE.MathUtils.clamp(
      this.manualCamPitchTarget + deltaY * sens * 1.4,
      -0.45,
      0.9
    );
  }

  /** Toggle optional diagnostic forward/lookAt/muzzle vectors in Practice Settings */
  public setDebugVectors(enabled: boolean): void {
    if (this.disposed) return;
    this.debugVectorsEnabled = Boolean(enabled);
    if (enabled && !this.debugMeForwardLine) {
      const makeLine = (hex: number) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.85, 0, 0, 0.85, 1], 3));
        const mat = new THREE.LineBasicMaterial({ color: hex, depthTest: false, transparent: true, opacity: 0.92 });
        const line = new THREE.Line(geo, mat);
        line.renderOrder = 99;
        this.debugVectorsGroup.add(line);
        return line;
      };
      const makeMuzzle = (hex: number) => {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 10, 8),
          new THREE.MeshBasicMaterial({ color: hex, depthTest: false, transparent: true, opacity: 0.9 })
        );
        mesh.renderOrder = 99;
        this.debugVectorsGroup.add(mesh);
        return mesh;
      };
      this.debugMeForwardLine = makeLine(0x38bdf8);
      this.debugMeLookLine = makeLine(0xfacc15);
      this.debugMeMuzzleMesh = makeMuzzle(0x22d3ee);
      this.debugRivalForwardLine = makeLine(0xfb7185);
      this.debugRivalLookLine = makeLine(0xc084fc);
      this.debugRivalMuzzleMesh = makeMuzzle(0xf472b6);
      this.scene.add(this.debugVectorsGroup);
    }
    this.debugVectorsGroup.visible = this.debugVectorsEnabled;
  }

  /** Centralized VFX & camera effect cleanup for clash start, KO, pause, rematch, or exit */
  public resetCombatEffects(fighterId: 'me' | 'rival' | 'both' = 'both'): void {
    if (this.disposed) return;
    const clearOne = (f: FighterRuntimeState) => {
      f.chargingKi = false;
      f.hitTimer = 0;
      f.staggerTimer = 0;
      f.guardFlashTimer = 0;
      f.afterimageTimer = 0;
      f.attackTimer = 0;
      f.attackReleaseFired = true;
      f.overheadOrbTimer = 0;
      f.activeChoreography = null;
      f.shieldDome.visible = false;
      f.shieldRing.visible = false;
    };
    if (fighterId === 'both' || fighterId === 'me') clearOne(this.meState);
    if (fighterId === 'both' || fighterId === 'rival') clearOne(this.rivalState);
    if (fighterId === 'both') {
      this.chargeFovOffset = 0;
      this.camShakeTimer = 0;
      this.camShakeStrength = 0;
      this.camZoomTimer = 0;
      this.finisherZoomTimer = 0;
      this.camMicroShiftTimer = 0;
      this.kiFullFlashTimer = 0;
      this.afterimagePosTimer = 0;
      this.afterimageMesh.visible = false;
      this.afterimageRing.visible = false;
      this.kiPillarGroup.visible = false;
      this.dashGlowRing.visible = false;
      this.counterBurstTimer = 0;
      this.counterBurstRing.visible = false;
      this.resourceBurstTimer = 0;
      this.hitSparksTimer = 0;
      this.hitSparksGroup.visible = false;
      this.beamTimer = 0;
      this.beamGroup.visible = false;
      for (let i = 0; i < this.kiParticles.length; i += 1) {
        this.kiParticles[i].mesh.visible = false;
      }
      for (let i = 0; i < this.skidDustPool.length; i += 1) {
        this.skidDustPool[i].active = false;
        this.skidDustPool[i].mesh.visible = false;
      }
    } else if (this.kiPillarGroup.visible) {
      const stillCharging = fighterId === 'me' ? this.rivalState.chargingKi : this.meState.chargingKi;
      if (!stillCharging) {
        this.kiPillarGroup.visible = false;
      }
    }
  }

  public setCameraSensitivity(sens: number): void {
    if (this.disposed) return;
    this.cameraSensitivity = THREE.MathUtils.clamp(Number(sens || 1), 0.75, 1.4);
  }

  private applyEffectiveQuality(): void {
    const lowMode = this.isSoftwareGl || this.highPerformance || this.autoPerfSavings;
    const enableShadows = !lowMode;
    this.renderer.setPixelRatio(
      lowMode ? 1 : Math.min(window.devicePixelRatio || 1, 1.75)
    );
    this.renderer.shadowMap.enabled = enableShadows;
    this.renderer.shadowMap.autoUpdate = enableShadows;
    this.keyLight.castShadow = enableShadows;
    this.scene.environment = lowMode ? null : (this.envRT?.texture || null);
    const w = Math.max(1, this.mountEl.clientWidth || 640);
    const h = Math.max(1, this.mountEl.clientHeight || 360);
    this.renderer.setSize(w, h, false);
  }

  public setHighPerformance(enabled: boolean): void {
    if (this.disposed || this.highPerformance === enabled) return;
    this.highPerformance = enabled;
    this.applyEffectiveQuality();
  }

  public setLocalMoveInput(moveX: number, moveY: number): void {
    const mag = Math.hypot(moveX, moveY);
    if (mag > 1) {
      this.moveInputX = moveX / mag;
      this.moveInputY = moveY / mag;
    } else {
      this.moveInputX = mag < 0.05 ? 0 : moveX;
      this.moveInputY = mag < 0.05 ? 0 : moveY;
    }
  }

  public setLocalChargingKi(charging: boolean): void {
    if (this.meState.falling) {
      this.meState.chargingKi = false;
      return;
    }
    this.meState.chargingKi = charging;
  }

  public triggerLocalDash(): void {
    if (
      this.syncState.matchStatus !== 'active' ||
      this.syncState.clashActive ||
      this.meState.falling
    ) {
      return;
    }
    let dx =
      this.camRightX * this.moveInputX + this.camForwardX * -this.moveInputY;
    let dz =
      this.camRightZ * this.moveInputX + this.camForwardZ * -this.moveInputY;
    let mag = Math.hypot(dx, dz);
    if (mag < 0.1) {
      dx = this.rivalState.posX - this.meState.posX;
      dz = this.rivalState.posZ - this.meState.posZ;
      mag = Math.hypot(dx, dz) || 1;
    }
    this.meState.dashDirX = dx / mag;
    this.meState.dashDirZ = dz / mag;
    this.meState.dashTimer = 0.26;
    this.meState.holeGraceTimer = 0;
    const dashAccent = this.meState.spec.energyColor || '#38BDF8';
    const dashDust = this.meState.spec.energySecondaryColor || '#7DD3FC';
    this.meState.posY = 0;
    this.spawnAfterimageGhost(this.meState.posX, this.meState.posZ, dashAccent);
    this.spawnSkidDust(this.meState.posX, this.meState.posZ, -dx / mag, -dz / mag, dashDust);
    this.dashGlowRing.visible = true;
    this.dashGlowRing.position.set(this.meState.posX, 0.08, this.meState.posZ);
    this.dashGlowMat.color.set(dashAccent);
    this.dashGlowMat.opacity = 0.92;
  }

  public triggerLocalOrbBurst(colorHex = '#38BDF8'): void {
    if (this.syncState.matchStatus !== 'active' || this.meState.falling) return;
    this.resourceBurstSide = 'me';
    this.resourceBurstColor = colorHex;
    this.resourceBurstSecondary = '#E0F2FE';
    this.resourceBurstStyle = 'focus_ring';
    this.resourceBurstTimer = 0.56;
    this.counterBurstSide = 'me';
    this.counterBurstTimer = 0.5;
    this.counterBurstMat.color.set(colorHex);
    this.triggerHitSparks(this.meState.posX, this.meState.posZ, colorHex);
  }

  public triggerLocalEsquiva(): void {
    if (
      this.syncState.matchStatus !== 'active' ||
      this.syncState.clashActive ||
      this.meState.falling
    ) {
      return;
    }
    // Agile evasive sidestep strictly parallel to arena floor
    let dx =
      this.camRightX * this.moveInputX + this.camForwardX * -this.moveInputY;
    let dz =
      this.camRightZ * this.moveInputX + this.camForwardZ * -this.moveInputY;
    let mag = Math.hypot(dx, dz);
    if (mag < 0.1) {
      // Sidestep laterally relative to rival if idle
      dx = this.camRightX;
      dz = this.camRightZ;
      mag = Math.hypot(dx, dz) || 1;
    }
    this.meState.esquivaTimer = 0.36;
    this.meState.guardFlashTimer = 0.72;
    this.meState.posY = 0;
    this.meState.knockVelX = (dx / mag) * 5.8;
    this.meState.knockVelZ = (dz / mag) * 5.8;
    this.spawnAfterimageGhost(this.meState.posX, this.meState.posZ, '#A855F7');
    this.spawnSkidDust(this.meState.posX, this.meState.posZ, -dx / mag, -dz / mag, '#C084FC');
    this.counterBurstSide = 'me';
    this.counterBurstTimer = 0.52;
    this.counterBurstMat.color.set('#A855F7');
  }

  public triggerResourceBurst(
    side: 'me' | 'rival',
    primaryColor: string,
    secondaryColor: string,
    style: 'pillar' | 'sparks' | 'steam' | 'focus_ring' | 'slash_glint' = 'focus_ring'
  ): void {
    if (this.disposed) return;
    const f = side === 'me' ? this.meState : this.rivalState;
    if (f.falling) return;
    this.resourceBurstSide = side;
    this.resourceBurstColor = primaryColor || f.spec.energyColor || f.spec.auraColor || '#38BDF8';
    this.resourceBurstSecondary = secondaryColor || f.spec.energySecondaryColor || '#FFFFFF';
    this.resourceBurstStyle = style;
    this.resourceBurstTimer = 0.58;
    this.spawnSkidDust(f.posX, f.posZ, 0, 0, this.resourceBurstSecondary);
    if (style === 'sparks' || style === 'slash_glint') {
      this.triggerHitSparks(f.posX, f.posZ, this.resourceBurstColor);
    }
    this.counterBurstSide = side;
    this.counterBurstTimer = 0.46;
    this.counterBurstMat.color.set(this.resourceBurstColor);
  }

  public applyRivalPose(pose: PvpRealtimePose): void {
    if (pose.username === this.meState.spec.username) return;
    const elapsedMs = Date.now() - this.matchStartMs;
    if (
      !this.rivalState.hasNetPose &&
      elapsedMs < 800 &&
      Math.hypot(pose.x, pose.z) < 0.25 &&
      !pose.moving
    ) {
      return;
    }
    const mappedX = (pose.x / NET_POSE_MAX_X) * PLAY_HALF_X;
    const mappedZ = (pose.z / NET_POSE_MAX_Z) * PLAY_HALF_Z;
    clampOuterArenaPos(mappedX, mappedZ, this.scratchSlideOut);
    this.rivalState.targetNetX = this.scratchSlideOut.x;
    this.rivalState.targetNetZ = this.scratchSlideOut.z;
    this.rivalState.targetNetYaw = pose.yaw;
    this.rivalState.netMoving = pose.moving;
    this.rivalState.netDashing = pose.dashing;
    this.rivalState.chargingKi = pose.chargingKi;
    this.rivalState.netFalling = Boolean(pose.falling);
    this.rivalState.netFallY =
      typeof pose.fallY === 'number' ? pose.fallY : this.rivalState.netFallY;
    this.rivalState.hasNetPose = true;
  }

  public getLocalPose(): {
    x: number;
    z: number;
    yaw: number;
    moving: boolean;
    dashing: boolean;
    chargingKi: boolean;
    falling: boolean;
    fallY: number;
  } {
    const netX = THREE.MathUtils.clamp(
      (this.meState.posX / PLAY_HALF_X) * NET_POSE_MAX_X,
      -NET_POSE_MAX_X,
      NET_POSE_MAX_X
    );
    const netZ = THREE.MathUtils.clamp(
      (this.meState.posZ / PLAY_HALF_Z) * NET_POSE_MAX_Z,
      -NET_POSE_MAX_Z,
      NET_POSE_MAX_Z
    );
    return {
      x: Number(netX.toFixed(3)),
      z: Number(netZ.toFixed(3)),
      yaw: Number(this.meState.yaw.toFixed(3)),
      moving: this.meState.moving,
      dashing: this.meState.dashTimer > 0 || this.meState.esquivaTimer > 0,
      chargingKi: this.meState.chargingKi,
      falling: this.meState.falling,
      fallY: Number(this.meState.posY.toFixed(3)),
    };
  }

  public syncStateSnapshot(next: PvpClashSyncState): void {
    const prevStatus = this.syncState.matchStatus;
    this.syncState = next;
    if (next.startedAt && next.startedAt > 0) {
      this.matchStartMs = next.startedAt;
    }
    if (next.floorSeed && next.floorSeed !== this.floorSeed) {
      this.floorSeed = next.floorSeed;
      this.computeDeterministicBreakOrder();
    }
    this.meState.spec = next.me;
    this.rivalState.spec = next.rival;
    if (next.matchStatus === 'finished' && prevStatus !== 'finished') {
      this.clearActiveCombatVfx();
    } else if (next.matchStatus === 'finished') {
      this.clearAllMeteorites();
    }
  }

  private clearActiveCombatVfx(): void {
    this.clearAllMeteorites();
    this.beamTimer = 0;
    this.beamDodgeAwarded = false;
    this.beamGroup.visible = false;
    this.domainSigilTimer = 0;
    this.domainSigilGroup.visible = false;
    this.hitSparksTimer = 0;
    this.hitSparksGroup.visible = false;
    this.counterBurstTimer = 0;
    this.counterBurstRing.visible = false;
    this.afterimagePosTimer = 0;
    this.afterimageMesh.visible = false;
    this.afterimageRing.visible = false;
    this.clashGroup.visible = false;
    this.clashPointLight.intensity = 0;
    this.kiPillarGroup.visible = false;
    for (let i = 0; i < this.kiParticles.length; i += 1) {
      this.kiParticles[i].mesh.visible = false;
    }
    for (let i = 0; i < this.skidDustPool.length; i += 1) {
      this.skidDustPool[i].active = false;
      this.skidDustPool[i].mesh.visible = false;
    }
    this.meState.chargingKi = false;
    this.rivalState.chargingKi = false;
    this.meState.attackTimer = 0;
    this.rivalState.attackTimer = 0;
    this.meState.overheadOrbTimer = 0;
    this.rivalState.overheadOrbTimer = 0;
    this.meState.activeChoreography = null;
    this.rivalState.activeChoreography = null;
    this.moveInputX = 0;
    this.moveInputY = 0;
  }

  private spawnAfterimageGhost(x: number, z: number, colorHex: string): void {
    clampVfxArenaPoint(x, z, this.scratchSlideOut, 0.35);
    this.afterimagePosTimer = 0.38;
    this.afterimageMesh.visible = true;
    this.afterimageMesh.position.set(this.scratchSlideOut.x, 0.78, this.scratchSlideOut.z);
    this.afterimageMesh.scale.setScalar(1.0);
    this.afterimageMat.color.set(colorHex);
    this.afterimageMat.opacity = 0.48;
    this.afterimageRing.visible = true;
    this.afterimageRing.position.set(this.scratchSlideOut.x, 0.07, this.scratchSlideOut.z);
    this.afterimageRing.scale.setScalar(0.95);
    this.afterimageRingMat.color.set(colorHex);
    this.afterimageRingMat.opacity = 0.72;
  }

  private spawnSkidDust(
    x: number,
    z: number,
    dirX: number,
    dirZ: number,
    colorHex = '#E2E8F0'
  ): void {
    clampVfxArenaPoint(x, z, this.scratchSlideOut, 0.3);
    let spawned = 0;
    for (let i = 0; i < this.skidDustPool.length && spawned < 2; i += 1) {
      const slot = this.skidDustPool[i];
      if (slot.active) continue;
      slot.active = true;
      slot.timer = 0.36;
      slot.vx = dirX * (1.1 + spawned * 0.6) + (spawned === 0 ? -0.45 : 0.45);
      slot.vz = dirZ * (1.1 + spawned * 0.6);
      slot.mesh.visible = true;
      slot.mesh.position.set(this.scratchSlideOut.x, 0.1, this.scratchSlideOut.z);
      slot.mesh.scale.setScalar(0.75);
      slot.mat.color.set(colorHex);
      slot.mat.opacity = 0.56;
      spawned += 1;
    }
  }

  public triggerEvolution(
    side: 'me' | 'rival',
    nextSpec: PvpFighterVisualSpec,
    accentColor: string
  ): void {
    const target = side === 'me' ? this.meState : this.rivalState;
    const isPlayer = side === 'me';

    const wasCharging = target.chargingKi;
    const prevYaw = target.yaw;
    const other = side === 'me' ? this.rivalState : this.meState;
    const toOtherX = other.posX - target.posX;
    const toOtherZ = other.posZ - target.posZ;
    const lockedYaw = Math.hypot(toOtherX, toOtherZ) > 0.08 ? Math.atan2(toOtherX, toOtherZ) : prevYaw;

    this.scene.remove(target.rig.root);
    disposeSemiChibiGroup3D(target.rig.root);
    const rebuilt = this.createFighterRig(nextSpec, isPlayer);
    rebuilt.root.position.set(target.posX, target.posY, target.posZ);
    rebuilt.root.rotation.y = lockedYaw;
    this.attachShieldToRig(rebuilt, nextSpec.auraColor);
    this.scene.add(rebuilt.root);
    target.rig = rebuilt;
    target.shieldDome = rebuilt.root.userData.pvpShieldDome as THREE.Mesh;
    target.shieldDomeMat = rebuilt.root.userData.pvpShieldDomeMat as THREE.MeshBasicMaterial;
    target.shieldRing = rebuilt.root.userData.pvpShieldRing as THREE.Mesh;
    target.shieldRingMat = rebuilt.root.userData.pvpShieldRingMat as THREE.MeshBasicMaterial;
    target.spec = nextSpec;
    target.yaw = lockedYaw;
    target.chargingKi = wasCharging;
    target.evoTimer = 1.25;
    target.evoColor = accentColor || nextSpec.auraColor || '#FACC15';

    clampVfxArenaPoint(target.posX, target.posZ, this.scratchSlideOut, 0.55);
    this.evoGroup.position.set(this.scratchSlideOut.x, 0, this.scratchSlideOut.z);
    this.evoGroup.visible = true;
    this.evoPillarMat.color.set(target.evoColor);
    this.evoHaloMat.color.set(target.evoColor);

    this.camZoomSide = side;
    this.camZoomTimer = 1.05;
    this.camShakeTimer = 0.42;
    this.camShakeStrength = 0.22;
  }

  public triggerAction(ev: PvpClashActionTrigger): void {
    const actor = ev.actorSide === 'me' ? this.meState : this.rivalState;
    const target = ev.targetSide === 'me' ? this.meState : this.rivalState;

    if (ev.kind === 'void_fall') {
      target.falling = true;
      return;
    }

    if (ev.kind === 'meteor_hit') {
      target.hitTimer = ev.crit ? 0.58 : 0.44;
      target.staggerTimer = ev.crit ? 0.34 : 0.22;
      this.triggerHitSparks(target.posX, target.posZ, ev.crit ? '#E62129' : '#F59E0B');
      if (ev.targetSide === 'me') {
        this.camShakeTimer = Math.max(this.camShakeTimer, ev.crit ? 0.34 : 0.22);
        this.camShakeStrength = Math.max(this.camShakeStrength, ev.crit ? 0.24 : 0.15);
      }
      return;
    }

    if (ev.kind === 'charge_ki') {
      if (ev.actorSide === 'rival' && !actor.hasNetPose) {
        actor.chargingKi = true;
      }
      return;
    }

    if (ev.kind === 'dash') {
      if (ev.actorSide === 'rival') {
        actor.dashTimer = 0.24;
      }
      return;
    }

    if (ev.kind === 'guard') {
      actor.guardFlashTimer = 0.7;
      actor.esquivaTimer = 0.32;
      this.counterBurstSide = ev.actorSide;
      this.counterBurstTimer = 0.48;
      this.counterBurstMat.color.set('#A855F7');
      return;
    }

    if (ev.kind === 'clash_reflect') {
      target.hitTimer = 0.55;
      target.staggerTimer = 0.32;
      actor.guardFlashTimer = 0.65;
      this.counterBurstSide = ev.actorSide;
      this.counterBurstTimer = 0.62;
      this.counterBurstMat.color.set('#E62129');
      this.triggerHitSparks(target.posX, target.posZ, '#E62129');
      this.camMicroShiftTimer = 0.35;
      this.camMicroShiftDir = ev.actorSide === 'me' ? -1 : 1;
      this.camShakeTimer = 0.28;
      this.camShakeStrength = 0.16;
      return;
    }

    // Auto-aim toward opponent for all offensive moves
    const toTgtX = target.posX - actor.posX;
    const toTgtZ = target.posZ - actor.posZ;
    if (Math.hypot(toTgtX, toTgtZ) > 0.08) {
      actor.yaw = Math.atan2(toTgtX, toTgtZ);
    }

    const colorHex = ev.accentColor || actor.spec.auraColor || '#38BDF8';
    const moveKind =
      ev.kind === 'clash_win'
        ? 'clash_win'
        : ev.kind === 'ultimate'
        ? 'ultimate'
        : ev.kind === 'special'
        ? 'special'
        : 'strike';
    const choreo = resolvePvpTechniqueChoreography(
      actor.spec.charId,
      actor.spec.stageName,
      moveKind,
      ev.skillName
    );
    const isUlt = moveKind === 'ultimate' || moveKind === 'clash_win';

    actor.attackKind = isUlt ? 'ultimate' : moveKind === 'special' ? 'special' : 'strike';
    actor.attackTier = isUlt ? 3 : moveKind === 'special' ? 2 : 1;
    actor.activeChoreography = choreo;
    actor.attackTotalDuration = choreo.totalDuration;
    actor.attackWindupRatio = choreo.windupRatio;
    actor.attackTimer = choreo.totalDuration;
    actor.attackReleaseFired = false;
    actor.pendingTargetSide = ev.targetSide;
    actor.pendingSkillColor = colorHex;
    actor.pendingCrit = Boolean(ev.crit);
    actor.pendingBlocked = Boolean(ev.blocked);

    if (choreo.overheadOrb) {
      actor.overheadOrbTimer = Math.max(0.36, choreo.totalDuration * 0.72);
      actor.isGenkidama = choreo.isGenkidama;
    }

    // Immediate snappy windup flash for Domain/Summon openers
    if (choreo.hasDomainSigil && isUlt) {
      this.triggerDomainSigil(actor.posX, actor.posZ, colorHex, choreo.totalDuration * 0.85);
    }
  }

  private firePendingAttackRelease(actor: FighterRuntimeState): void {
    const target = actor.pendingTargetSide === 'me' ? this.meState : this.rivalState;
    const choreo = actor.activeChoreography;
    const style: AttackVfxStyle = choreo?.vfxStyle || (actor.attackTier === 1 ? 'rush' : 'beam');
    const colorHex = actor.pendingSkillColor || actor.spec.auraColor || '#38BDF8';
    const isUlt = actor.attackTier === 3;
    const isSpecial = actor.attackTier === 2;

    if (actor.pendingBlocked) {
      target.guardFlashTimer = 0.48;
      target.hitTimer = 0.18;
      target.staggerTimer = 0;
      this.counterBurstSide = target.side;
      this.counterBurstTimer = 0.46;
      this.counterBurstMat.color.set('#FACC15');
      this.camMicroShiftTimer = 0.28;
      this.camMicroShiftDir = target.side === 'me' ? -1 : 1;
    } else {
      target.hitTimer = isUlt ? 0.56 : isSpecial ? 0.38 : 0.28;
      target.staggerTimer = isUlt ? 0.38 : isSpecial ? 0.24 : 0.16;
    }

    if (style !== 'rush') {
      const projDur = isUlt ? 0.64 : isSpecial ? 0.46 : 0.32;
      this.launchTechniqueProjectile(actor, target, style, projDur, colorHex);
    } else {
      // Emit crisp visible shockwave crescent streak on melee/Combo Super strikes so no attack looks invisible
      this.launchTechniqueProjectile(actor, target, 'slash', 0.28, colorHex);
    }

    if (choreo?.hasDomainSigil) {
      this.triggerDomainSigil(target.posX, target.posZ, colorHex, isUlt ? 0.72 : 0.48);
    }

    const sparkColor = actor.pendingBlocked
      ? '#FACC15'
      : actor.spec.streakImpactColor || colorHex;
    this.triggerHitSparks(target.posX, target.posZ, sparkColor);

    if (isUlt || actor.pendingCrit) {
      this.spawnScorchDecal(target.posX, target.posZ, isUlt ? 1.38 : 0.92);
      this.camZoomSide = isUlt ? 'center' : actor.pendingTargetSide;
      this.camZoomTimer = isUlt ? 0.72 : 0.45;
      this.camShakeTimer = isUlt ? 0.36 : 0.22;
      this.camShakeStrength = choreo?.screenShake || (isUlt ? 0.22 : 0.14);
      // Micro-hitstop + finisher zoom for anime impact feel
      this.hitStopTimer = Math.max(this.hitStopTimer, isUlt ? 0.06 : 0.038);
      if (isUlt) {
        this.finisherZoomTimer = 0.58;
      }
    } else if (isSpecial) {
      this.spawnScorchDecal(target.posX, target.posZ, 0.78);
      this.camShakeTimer = Math.max(this.camShakeTimer, 0.14);
      this.camShakeStrength = Math.max(this.camShakeStrength, 0.09);
    }
  }

  private spawnScorchDecal(x: number, z: number, scale: number): void {
    if (this.scorchDecalPool.length === 0 || this.isPointOverBrokenTile(x, z)) return;
    clampVfxArenaPoint(x, z, this.scratchSlideOut, 0.55);
    const slot = this.scorchDecalPool[this.scorchCursor % this.scorchDecalPool.length];
    this.scorchCursor += 1;
    slot.maxTimer = 9.0;
    slot.timer = slot.maxTimer;
    slot.mesh.position.set(this.scratchSlideOut.x, 0.017, this.scratchSlideOut.z);
    slot.mesh.scale.setScalar(scale);
    slot.mat.opacity = 0.42;
    slot.mesh.visible = true;
  }

  private triggerDomainSigil(x: number, z: number, colorHex: string, duration: number): void {
    clampVfxArenaPoint(x, z, this.scratchSlideOut, 0.6);
    this.domainSigilDuration = Math.max(0.25, duration);
    this.domainSigilTimer = this.domainSigilDuration;
    this.domainSigilGroup.visible = true;
    this.domainSigilGroup.position.set(this.scratchSlideOut.x, 0, this.scratchSlideOut.z);
    this.domainSigilMat.color.set(colorHex);
    this.domainSigilDiscMat.color.set(colorHex);
  }

  private launchTechniqueProjectile(
    actor: FighterRuntimeState,
    target: FighterRuntimeState,
    style: AttackVfxStyle,
    duration: number,
    colorHex: string
  ): void {
    this.beamStyle = style;
    this.beamActorSide = actor.side;
    this.beamDodgeAwarded = false;
    this.beamDuration = duration;
    this.beamTimer = duration;
    // Anchor projectile/beam muzzle cleanly at chest/hands facing targetPos
    const dx = target.posX - actor.posX;
    const dz = target.posZ - actor.posZ;
    const dLen = Math.hypot(dx, dz) || 1;
    const dirX = dx / dLen;
    const dirZ = dz / dLen;
    actor.yaw = Math.atan2(dirX, dirZ);
    const muzzleOffset = style === 'orb' ? 0.52 : 0.66;
    clampVfxArenaPoint(actor.posX + dirX * muzzleOffset, actor.posZ + dirZ * muzzleOffset, this.scratchSlideOut, 0.2);
    this.beamFromX = this.scratchSlideOut.x;
    this.beamFromZ = this.scratchSlideOut.z;
    clampVfxArenaPoint(target.posX, target.posZ, this.scratchSlideOut, 0.35);
    this.beamToX = this.scratchSlideOut.x;
    this.beamToZ = this.scratchSlideOut.z;
    this.beamMat.color.set(colorHex);
    this.beamHeadMat.color.set(style === 'orb' ? '#7DD3FC' : colorHex);
    this.slashWaveMat.color.set(colorHex);
    for (let i = 0; i < this.barrageBolts.length; i += 1) {
      this.barrageBolts[i].mat.color.set(i % 2 === 0 ? colorHex : '#FFFFFF');
    }
    this.beamGroup.visible = true;
  }

  private triggerHitSparks(x: number, z: number, colorHex: string): void {
    this.hitSparksTimer = 0.52;
    this.hitSparksGroup.visible = true;
    clampVfxArenaPoint(x, z, this.scratchSlideOut, 0.45);
    this.hitSparksGroup.position.set(this.scratchSlideOut.x, 0.85, this.scratchSlideOut.z);
    for (let i = 0; i < this.hitSparks.length; i += 1) {
      const s = this.hitSparks[i];
      s.mesh.position.set(0, 0, 0);
      s.mesh.scale.setScalar(1.0);
      s.mat.color.set(i % 2 === 0 ? colorHex : '#FFFFFF');
      s.mat.opacity = 0.95;
    }
  }

  private pickIntactTileNear(
    preferNearPlayer: boolean
  ): { x: number; z: number } | null {
    const intact = this.floorTiles.filter((t) => t.status === 'intact');
    if (intact.length === 0) return null;

    if (preferNearPlayer) {
      const tx = this.meState.posX + (this.meteorRng() - 0.5) * 1.45;
      const tz = this.meState.posZ + (this.meteorRng() - 0.5) * 1.45;
      let best = intact[0];
      let bestD = Infinity;
      for (let i = 0; i < intact.length; i += 1) {
        const t = intact[i];
        const d = Math.hypot(t.x - tx, t.z - tz);
        if (d < bestD) {
          bestD = d;
          best = t;
        }
      }
      return {
        x: THREE.MathUtils.clamp(best.x + (this.meteorRng() - 0.5) * 0.42, -PLAY_HALF_X + 0.95, PLAY_HALF_X - 0.95),
        z: THREE.MathUtils.clamp(best.z + (this.meteorRng() - 0.5) * 0.42, -PLAY_HALF_Z + 0.95, PLAY_HALF_Z - 0.95),
      };
    }

    const pick = intact[Math.floor(this.meteorRng() * intact.length)];
    return {
      x: THREE.MathUtils.clamp(pick.x + (this.meteorRng() - 0.5) * 0.5, -PLAY_HALF_X + 0.95, PLAY_HALF_X - 0.95),
      z: THREE.MathUtils.clamp(pick.z + (this.meteorRng() - 0.5) * 0.5, -PLAY_HALF_Z + 0.95, PLAY_HALF_Z - 0.95),
    };
  }

  private spawnMeteorite(forceVariant?: 'normal' | 'critical'): void {
    const elapsedSec = Math.max(0, (Date.now() - this.matchStartMs) / 1000);
    if (elapsedSec < METEOR_START_SEC) return;

    const activeCount = this.meteorPool.reduce(
      (acc, m) => (m.active ? acc + 1 : acc),
      0
    );
    const maxAllowed =
      this.highPerformance ? 1 : elapsedSec >= 75 ? 2 : 1;
    if (activeCount >= maxAllowed) return;

    const slot = this.meteorPool.find((m) => !m.active);
    if (!slot) return;

    this.meteorTickCounter += 1;
    const targetPlayer = this.meteorTickCounter % 4 !== 0;
    const spot = this.pickIntactTileNear(targetPlayer);
    if (!spot) return;

    const st = this.syncState;
    const highIntensity =
      elapsedSec >= 60 ||
      st.clashActive ||
      st.round >= 6 ||
      st.me.hpPct <= 40 ||
      st.rival.hpPct <= 40;
    const variant: 'normal' | 'critical' =
      forceVariant ||
      (highIntensity && this.meteorRng() < 0.36 ? 'critical' : 'normal');

    const colorHex = variant === 'critical' ? '#E62129' : '#F59E0B';
    slot.active = true;
    slot.variant = variant;
    slot.x = spot.x;
    slot.z = spot.z;
    slot.phase = 'warn';
    slot.maxWarn = variant === 'critical' ? 1.15 : 1.32;
    slot.timer = slot.maxWarn;
    slot.impacted = false;

    const scaleBoost = variant === 'critical' ? 1.18 : 0.96;
    slot.group.visible = true;
    slot.group.position.set(slot.x, 0, slot.z);
    slot.outerRing.visible = true;
    slot.outerRing.scale.setScalar(scaleBoost);
    slot.closingRing.visible = true;
    slot.glowDisc.visible = true;
    slot.glowDisc.scale.setScalar(scaleBoost);
    slot.crossA.visible = true;
    slot.crossB.visible = true;
    slot.boulder.visible = true;
    slot.boulder.scale.setScalar(scaleBoost);
    slot.boulder.position.set(0, 11.5, 0);
    slot.shockRing.visible = false;
    slot.scorchMesh.visible = false;

    slot.outerMat.color.set(colorHex);
    slot.glowMat.color.set(colorHex);
    slot.closingMat.color.set(variant === 'critical' ? '#FACC15' : '#FDE047');
    slot.boulderCoreMat.emissive.set(colorHex);
    slot.boulderFlameMat.color.set(variant === 'critical' ? '#E62129' : '#F97316');
    slot.shockMat.color.set(colorHex);
  }

  private isPointOverBrokenTile(x: number, z: number): boolean {
    for (let i = 0; i < this.floorTiles.length; i += 1) {
      const t = this.floorTiles[i];
      if (t.status !== 'broken') continue;
      const halfSafeW = TILE_W * 0.5 - HOLE_SAFE_INSET;
      const halfSafeD = TILE_D * 0.5 - HOLE_SAFE_INSET;
      if (Math.abs(x - t.x) < halfSafeW && Math.abs(z - t.z) < halfSafeD) {
        return true;
      }
    }
    return false;
  }

  private isStandingOnCrackingTile(x: number, z: number): boolean {
    for (let i = 0; i < this.floorTiles.length; i += 1) {
      const t = this.floorTiles[i];
      if (t.status !== 'cracking' && t.status !== 'breaking') continue;
      if (Math.abs(x - t.x) <= TILE_W * 0.5 && Math.abs(z - t.z) <= TILE_D * 0.5) {
        return true;
      }
    }
    return false;
  }

  private updateBreakableFloor(dt: number, elapsedSec: number): void {
    const st = this.syncState;

    if (st.matchStatus === 'active' && elapsedSec >= FLOOR_BREAK_START_SEC) {
      const currentHolesOrBreaking = this.floorTiles.reduce(
        (acc, t) => (t.status !== 'intact' ? acc + 1 : acc),
        0
      );
      if (
        elapsedSec >= this.nextFloorBreakAtSec &&
        currentHolesOrBreaking < MAX_OPEN_HOLES
      ) {
        while (this.floorBreakCursor < this.floorBreakOrder.length) {
          const tileIdx = this.floorBreakOrder[this.floorBreakCursor];
          this.floorBreakCursor += 1;
          const tile = this.floorTiles[tileIdx];
          if (tile && tile.status === 'intact') {
            tile.status = 'cracking';
            tile.maxTimer = 2.2;
            tile.timer = 2.2;
            tile.crackGroup.visible = true;
            break;
          }
        }
        const cadence = elapsedSec >= 90 ? 4.0 : 5.2;
        this.nextFloorBreakAtSec = elapsedSec + cadence;
      }
    }

    // Hide center medallion if center tile breaks so nothing floats over void
    const centerTile = this.floorTiles[Math.floor(this.floorTiles.length / 2)];
    this.centerMedallionGroup.visible = Boolean(!centerTile || centerTile.status === 'intact');

    for (let i = 0; i < this.floorTiles.length; i += 1) {
      const t = this.floorTiles[i];
      if (t.status === 'cracking') {
        t.timer -= dt;
        const prog = 1 - Math.max(0, t.timer / t.maxTimer);
        const pulse = 0.55 + Math.abs(Math.sin(this.animTime * (9 + prog * 14))) * 0.45;
        t.crackMat.color.copy(_amberColor).lerp(_crimsonColor, prog);
        t.crackMat.opacity = pulse;
        t.borderMat.opacity = 0.45 + prog * 0.5;
        t.mesh.position.y = -0.22 + Math.sin(this.animTime * 46 + t.index) * 0.028 * (0.4 + prog);
        t.mesh.rotation.z = Math.sin(this.animTime * 38 + t.index) * 0.024 * prog;
        t.mesh.rotation.x = Math.cos(this.animTime * 34 + t.index) * 0.018 * prog;

        if (t.timer <= 0) {
          t.status = 'breaking';
          t.maxTimer = 0.58;
          t.timer = 0.58;
          t.crackGroup.visible = false;
          t.rimGroup.visible = true;
          t.rimMat.opacity = 0.88;
          this.spawnFloorDebrisBurst(t.x, t.z);
          this.camShakeTimer = Math.max(this.camShakeTimer, 0.14);
          this.camShakeStrength = Math.max(this.camShakeStrength, 0.08);
        }
      } else if (t.status === 'breaking') {
        t.timer -= dt;
        const p = 1 - Math.max(0, t.timer / t.maxTimer);
        t.mesh.position.y = -0.22 - p * p * 5.6;
        t.mesh.rotation.z = t.tiltDirX * p * 0.95;
        t.mesh.rotation.x = t.tiltDirZ * p * 0.75;
        if (t.timer <= 0) {
          t.status = 'broken';
          t.mesh.visible = false;
        }
      } else if (t.status === 'broken') {
        t.rimMat.opacity = 0.65 + Math.sin(this.animTime * 3.8 + t.index) * 0.2;
      }
    }

    for (let i = 0; i < this.debrisPool.length; i += 1) {
      const slot = this.debrisPool[i];
      if (!slot.active) continue;
      slot.timer -= dt;
      const elapsed = 0.85 - Math.max(0, slot.timer);
      for (let c = 0; c < slot.chunks.length; c += 1) {
        const ch = slot.chunks[c];
        ch.mesh.position.x += ch.vx * dt;
        ch.mesh.position.z += ch.vz * dt;
        ch.mesh.position.y = 0.08 + ch.vy * elapsed - 7.5 * elapsed * elapsed;
        ch.mesh.rotation.x += ch.spinX * dt;
        ch.mesh.rotation.z += ch.spinZ * dt;
      }
      const puffAlpha = Math.max(0, (slot.timer / 0.85) * 0.62);
      for (let p = 0; p < slot.puffs.length; p += 1) {
        const pf = slot.puffs[p];
        pf.mesh.position.x += pf.vx * dt;
        pf.mesh.position.z += pf.vz * dt;
        pf.mesh.position.y += pf.vy * dt;
        pf.mesh.scale.setScalar(0.75 + elapsed * 1.9);
        pf.mat.opacity = puffAlpha;
      }
      if (slot.timer <= 0) {
        slot.active = false;
        slot.group.visible = false;
      }
    }
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync =
        typeof gl.fenceSync === 'function'
          ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
          : null;
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync
          ? gl.getSyncParameter(sync, gl.SYNC_STATUS)
          : gl.SIGNALED;
        if (sync && status === gl.UNSIGNALED) {
          this.rafId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.rafId = window.setTimeout(() => this.tick(), 65);
        }
      };
      this.rafId = window.setTimeout(poll, 5);
    } else {
      this.rafId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawMs = now - this.lastTickMs;
    const dt = Math.min(0.05, Math.max(0.001, rawMs / 1000));
    this.lastTickMs = now;

    // Dynamic FPS auto-savings scaler for low-end mobile GPUs
    if (!this.isSoftwareGl && !this.highPerformance) {
      this.perfFrameAvgMs = this.perfFrameAvgMs * 0.92 + Math.min(100, rawMs) * 0.08;
      if (!this.autoPerfSavings) {
        if (this.perfFrameAvgMs > 28) {
          this.perfOverBudgetSec += dt;
          if (this.perfOverBudgetSec >= 2.2) {
            this.autoPerfSavings = true;
            this.perfOverBudgetSec = 0;
            this.applyEffectiveQuality();
          }
        } else {
          this.perfOverBudgetSec = Math.max(0, this.perfOverBudgetSec - dt * 0.8);
        }
      } else if (this.perfFrameAvgMs < 19) {
        this.perfUnderBudgetSec += dt;
        if (this.perfUnderBudgetSec >= 4.0) {
          this.autoPerfSavings = false;
          this.perfUnderBudgetSec = 0;
          this.applyEffectiveQuality();
        }
      } else {
        this.perfUnderBudgetSec = 0;
      }
    }

    const glCtx = this.renderer.getContext();
    if (glCtx && typeof glCtx.isContextLost === 'function' && glCtx.isContextLost()) {
      this.scheduleNextTick();
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      try {
        this.updateCamera(dt * 0.25);
        this.renderer.render(this.scene, this.camera);
      } catch (err) {
        if (!this.reportedRenderError) {
          this.reportedRenderError = true;
          this.onRenderError?.(
            'loop_render_hitstop',
            err instanceof Error ? err.message : String(err)
          );
        }
      }
      this.scheduleNextTick();
      return;
    }

    this.animTime += dt;
    try {
      this.updateScene(dt);
      this.renderer.render(this.scene, this.camera);
    } catch (err) {
      if (!this.reportedRenderError) {
        this.reportedRenderError = true;
        this.onRenderError?.(
          'loop_render',
          err instanceof Error ? err.message : String(err)
        );
      }
    }
    this.scheduleNextTick();
  }

  private updateScene(dt: number): void {
    const st = this.syncState;
    const elapsedSec = Math.max(0, (Date.now() - this.matchStartMs) / 1000);

    // 1. Ambient background floaters (paused on Alto rendimiento)
    if (!this.highPerformance) {
      for (let i = 0; i < this.ambientFloaters.length; i += 1) {
        const item = this.ambientFloaters[i];
        item.mesh.position.y =
          item.baseY + Math.sin(this.animTime * item.speed + item.phase) * 0.18;
        item.mesh.rotation.y += dt * item.spin;
      }
    }

    // 2. Breakable Floor Grid (starts cracking after 60s)
    this.updateBreakableFloor(dt, elapsedSec);

    // 3. Real-time Fighter Movement, Semi-Chibi Articulated Poses & Void-Fall Physics
    this.updateLocalPlayerMovement(dt, st.matchStatus, st.clashActive);
    this.updateRivalMovement(dt, st.matchStatus, st.clashActive);
    this.separateFighters();
    this.updateFighterVisuals(this.meState, dt, st.matchStatus, st.winnerSide);
    this.updateFighterVisuals(this.rivalState, dt, st.matchStatus, st.winnerSide);

    // 4. Dash burst fading ring
    if (this.dashGlowRing.visible) {
      this.dashGlowRing.scale.addScalar(dt * 4.4);
      this.dashGlowMat.opacity = Math.max(0, this.dashGlowMat.opacity - dt * 3.6);
      if (this.dashGlowMat.opacity <= 0.02) {
        this.dashGlowRing.visible = false;
        this.dashGlowRing.scale.setScalar(1);
      }
    }

    // 5. Anime-Themed Energy Charge Pillar / Alternate Resource Burst, Expanding Waves & Full-Charge Flash
    if (this.resourceBurstTimer > 0) {
      this.resourceBurstTimer = Math.max(0, this.resourceBurstTimer - dt);
    }
    if (this.kiFullFlashTimer > 0) {
      this.kiFullFlashTimer = Math.max(0, this.kiFullFlashTimer - dt);
    }
    if (
      st.matchStatus === 'active' &&
      this.meState.chargingKi &&
      this.meState.spec.auraPct >= 100 &&
      this.prevMeAuraPct < 100
    ) {
      this.kiFullFlashTimer = 0.44;
      this.camShakeTimer = Math.max(this.camShakeTimer, 0.22);
      this.camShakeStrength = Math.max(this.camShakeStrength, 0.14);
    }
    this.prevMeAuraPct = this.meState.spec.auraPct;

    const chargingFighter =
      st.matchStatus === 'active'
        ? this.meState.chargingKi && !this.meState.falling
          ? this.meState
          : this.rivalState.chargingKi && !this.rivalState.falling
          ? this.rivalState
          : null
        : null;
    const flashFighter =
      !chargingFighter && this.kiFullFlashTimer > 0 && st.matchStatus === 'active'
        ? this.meState
        : null;
    const burstFighter =
      !chargingFighter && !flashFighter && this.resourceBurstTimer > 0 && st.matchStatus === 'active'
        ? this.resourceBurstSide === 'me'
          ? this.meState
          : this.rivalState
        : null;
    const energyActor = chargingFighter || flashFighter || burstFighter;
    if (energyActor) {
      const isFlash = Boolean(flashFighter) || (chargingFighter === this.meState && this.kiFullFlashTimer > 0);
      const isBurst = !chargingFighter && !flashFighter && Boolean(burstFighter);
      const burstFrac = isBurst
        ? this.resourceBurstTimer / 0.58
        : flashFighter
        ? this.kiFullFlashTimer / 0.44
        : 1;
      const pStyle = isBurst
        ? this.resourceBurstStyle
        : energyActor.spec.energyParticleStyle || 'pillar';
      const primaryColor = isFlash
        ? '#FEF08A'
        : isBurst
        ? this.resourceBurstColor
        : energyActor.spec.energyColor || energyActor.spec.auraColor || '#38BDF8';
      const secondaryColor = isBurst
        ? this.resourceBurstSecondary
        : energyActor.spec.energySecondaryColor || '#FFFFFF';

      this.kiPillarGroup.visible = true;
      clampVfxArenaPoint(energyActor.posX, energyActor.posZ, this.scratchSlideOut, 0.4);
      const kiX = this.scratchSlideOut.x;
      const kiZ = this.scratchSlideOut.z;
      this.kiPillarGroup.position.set(kiX, 0, kiZ);
      this.kiPillarMat.uniforms.uTime.value = this.animTime;
      this.kiPillarMat.uniforms.uColor.value.set(primaryColor);
      this.kiPillarMat.uniforms.uSecondary.value.set(secondaryColor);
      this.kiBaseRingMat.color.set(pStyle === 'steam' ? secondaryColor : primaryColor);

      const isFocusRing = pStyle === 'focus_ring';
      const isSteam = pStyle === 'steam';
      const baseOpacity = isFlash ? 0.92 : isFocusRing ? 0.42 : isSteam ? 0.56 : 0.72;
      this.kiPillarMat.uniforms.uOpacity.value =
        (baseOpacity + Math.abs(Math.sin(this.animTime * 14)) * 0.2) * burstFrac;
      const waveCycle = (this.animTime * 1.95) % 1;
      this.kiBaseRingMat.opacity =
        (isFlash ? 0.94 : 0.78 * (1 - waveCycle * 0.65)) * burstFrac;
      this.kiPillarMesh.rotation.y =
        this.animTime * (pStyle === 'sparks' || pStyle === 'slash_glint' ? 3.2 : 1.8);
      const sx = isFlash
        ? 1.18 + (1 - burstFrac) * 0.38
        : isSteam
        ? 1.1 + Math.sin(this.animTime * 14) * 0.1
        : isFocusRing
        ? 0.92 + (1 - burstFrac) * 0.28
        : 0.96 + Math.sin(this.animTime * 16) * 0.08;
      const sy = isFocusRing
        ? 0.5 + (isBurst ? burstFrac * 0.2 : 0.08)
        : isSteam
        ? 0.92 + Math.sin(this.animTime * 10) * 0.1
        : 1.04 + Math.sin(this.animTime * 12) * 0.08;
      this.kiPillarMesh.scale.set(sx, sy, sx);
      this.kiBaseRingMesh.rotation.y = -this.animTime * 4.4;
      this.kiBaseRingMesh.scale.setScalar(
        isFlash
          ? 1.28 + (1 - burstFrac) * 0.85
          : isFocusRing
          ? 1.02 + (1 - burstFrac) * 0.38
          : 0.92 + waveCycle * 0.85
      );

      if (chargingFighter || isFlash) {
        this.clashPointLight.color.set(primaryColor);
        this.clashPointLight.position.set(kiX, 1.3, kiZ);
        this.clashPointLight.intensity = isFlash ? 2.6 * burstFrac : 1.15 + Math.sin(this.animTime * 14) * 0.3;
      }

      for (let i = 0; i < this.kiParticles.length; i += 1) {
        const p = this.kiParticles[i];
        p.phase = (p.phase + dt * p.speed * (isFlash ? 2.2 : isSteam ? 1.55 : isFocusRing ? 1.4 : 1.25)) % 1;
        const spinRate =
          pStyle === 'slash_glint' ? 5.6 : pStyle === 'sparks' ? 4.4 : 2.9;
        const angle = p.angle + this.animTime * spinRate;
        const r =
          pStyle === 'steam'
            ? p.radius * (0.85 + p.phase * 0.78)
            : pStyle === 'focus_ring'
            ? p.radius * (1.15 - p.phase * 0.5)
            : p.radius * (1.06 - p.phase * 0.38);
        const yMax = isFocusRing ? 1.2 : isSteam ? 2.25 : 2.3;
        p.mesh.visible = true;
        p.mesh.position.set(
          kiX + Math.cos(angle) * r,
          0.1 + p.phase * yMax,
          kiZ + Math.sin(angle) * r
        );
        const pScale = isFlash ? 1.4 : isSteam ? 1.28 + p.phase * 0.58 : isFocusRing ? 0.9 : 1.12;
        p.mesh.scale.setScalar(pScale);
        p.mat.color.set(i % 2 === 0 ? primaryColor : secondaryColor);
        p.mat.opacity = Math.sin(p.phase * Math.PI) * 0.94 * burstFrac;
      }
    } else {
      this.kiPillarGroup.visible = false;
      for (let i = 0; i < this.kiParticles.length; i += 1) {
        this.kiParticles[i].mesh.visible = false;
      }
    }

    // 6. Subtle Ground Player Beacon (#38BDF8) + Rival Direction Focus Chevron
    if (st.matchStatus === 'active' && !st.clashActive && !this.meState.falling) {
      const targetRingFighter =
        st.realtimeMode || !st.turnSide || st.turnSide === 'me'
          ? this.meState
          : this.rivalState;
      this.turnRingGroup.visible = true;
      this.turnRingGroup.position.set(targetRingFighter.posX, 0, targetRingFighter.posZ);
      this.turnInnerMesh.rotation.y = this.animTime * 2.0;
      const isMeFocus = targetRingFighter.side === 'me';
      if (this.meState.chargingKi && isMeFocus) {
        this.turnOuterMat.color.copy(_goldColor);
      } else {
        this.turnOuterMat.color.copy(isMeFocus ? _meTeamColor : _rivalTeamColor);
      }
      this.turnOuterMat.opacity = 0.54 + 0.14 * Math.sin(this.animTime * 4.2);
      this.turnInnerMat.color.copy(isMeFocus ? _meTeamInnerColor : _rivalTeamColor);
      this.turnInnerMat.opacity = this.meState.chargingKi ? 0.56 : 0.28;

      const toRivX = this.rivalState.posX - targetRingFighter.posX;
      const toRivZ = this.rivalState.posZ - targetRingFighter.posZ;
      const toRivDist = Math.hypot(toRivX, toRivZ);
      if (toRivDist > 0.25) {
        const nx = toRivX / toRivDist;
        const nz = toRivZ / toRivDist;
        this.focusChevronMesh.visible = true;
        this.focusChevronMesh.position.set(nx * 0.94, 0.052, nz * 0.94);
        this.focusChevronMesh.rotation.y = Math.atan2(nx, nz);
      } else {
        this.focusChevronMesh.visible = false;
      }
    } else {
      this.turnRingGroup.visible = false;
    }

    // 7. Hit Sparks Burst
    if (this.hitSparksTimer > 0) {
      this.hitSparksTimer = Math.max(0, this.hitSparksTimer - dt);
      const p = 1 - this.hitSparksTimer / 0.52;
      this.hitSparksGroup.visible = true;
      for (let i = 0; i < this.hitSparks.length; i += 1) {
        const s = this.hitSparks[i];
        s.mesh.position.set(
          s.vx * p * 0.48,
          s.vy * p * 0.48 - 2.4 * p * p * 0.48,
          s.vz * p * 0.48
        );
        s.mesh.scale.setScalar(Math.max(0.2, 0.95 - p * 0.7));
        s.mat.opacity = Math.max(0, 1 - p);
      }
    } else {
      this.hitSparksGroup.visible = false;
    }

    // 8. Technique-Specific 3D Oriented Attack VFX + Risk/Reward Perfect Dodge Crossing
    if (this.beamTimer > 0) {
      this.beamTimer = Math.max(0, this.beamTimer - dt);
      const prog = 1 - this.beamTimer / Math.max(0.05, this.beamDuration);
      const travel = Math.min(1, prog * 1.55);
      const tipX = THREE.MathUtils.lerp(this.beamFromX, this.beamToX, travel);
      const tipZ = THREE.MathUtils.lerp(this.beamFromZ, this.beamToZ, travel);
      clampVfxArenaPoint(tipX, tipZ, this.scratchSlideOut, 0.35);
      const cTipX = this.scratchSlideOut.x;
      const cTipZ = this.scratchSlideOut.z;
      const dx = cTipX - this.beamFromX;
      const dz = cTipZ - this.beamFromZ;
      const len = Math.max(0.45, Math.hypot(dx, dz));
      const midX = (this.beamFromX + cTipX) * 0.5;
      const midZ = (this.beamFromZ + cTipZ) * 0.5;
      const pulseW = 0.92 + Math.sin(this.animTime * 42) * 0.14;
      const fade = Math.min(1, (this.beamTimer / Math.max(0.05, this.beamDuration)) * 1.6);

      // Risk/reward detection: crossing or dodging right through rival's active attack
      if (
        st.matchStatus === 'active' &&
        !st.clashActive &&
        this.beamActorSide === 'rival' &&
        !this.beamDodgeAwarded &&
        !this.meState.falling &&
        (this.meState.dashTimer > 0.02 || this.meState.esquivaTimer > 0.02)
      ) {
        const distToTip = Math.hypot(this.meState.posX - cTipX, this.meState.posZ - cTipZ);
        const distToMid = Math.hypot(this.meState.posX - midX, this.meState.posZ - midZ);
        if (Math.min(distToTip, distToMid) <= 1.85) {
          this.beamDodgeAwarded = true;
          this.meState.afterimageTimer = 0.45;
          this.meState.afterimageColor = '#FACC15';
          this.counterBurstSide = 'me';
          this.counterBurstTimer = 0.58;
          this.counterBurstMat.color.set('#38BDF8');
          this.spawnAfterimageGhost(this.meState.posX, this.meState.posZ, '#FACC15');
          this.onPerfectDodge?.('attack', '#38BDF8');
        }
      }

      _scratchV3A.set(this.beamFromX, 0.88, this.beamFromZ);
      _scratchV3B.set(cTipX, 0.88, cTipZ);
      _scratchV3C.subVectors(_scratchV3B, _scratchV3A);
      if (_scratchV3C.lengthSq() < 0.0001) {
        _scratchV3C.set(0, 0, -1);
      } else {
        _scratchV3C.normalize();
      }
      _scratchQuat.setFromUnitVectors(_scratchV3B.set(0, 1, 0), _scratchV3C);

      if (this.beamStyle === 'rush') {
        this.beamGroup.visible = false;
      } else {
        this.beamGroup.visible = true;
        const hideBarrage = () => {
          for (let i = 0; i < this.barrageBolts.length; i += 1) {
            this.barrageBolts[i].mesh.visible = false;
          }
        };

        if (this.beamStyle === 'orb') {
          hideBarrage();
          this.beamMesh.visible = false;
          this.beamCoreMesh.visible = false;
          this.slashWaveMesh.visible = false;
          this.beamHeadMesh.visible = true;
          this.beamRingMesh.visible = true;

          const orbY = 1.05 - prog * 0.18;
          this.beamHeadMesh.position.set(cTipX, orbY, cTipZ);
          this.beamHeadMesh.scale.setScalar(1.38 + Math.sin(this.animTime * 28) * 0.18);
          this.beamRingMesh.position.set(cTipX, orbY, cTipZ);
          this.beamRingMesh.rotation.set(this.animTime * 6, this.animTime * 4, 0);
          this.beamRingMesh.scale.setScalar(1.25 + prog * 0.42);
        } else if (this.beamStyle === 'slash') {
          hideBarrage();
          this.beamMesh.visible = false;
          this.beamCoreMesh.visible = false;
          this.beamHeadMesh.visible = false;
          this.beamRingMesh.visible = false;
          this.slashWaveMesh.visible = true;

          this.slashWaveMesh.position.set(cTipX, 0.88, cTipZ);
          this.slashWaveMesh.rotation.set(Math.PI * 0.5, Math.atan2(dx, dz), prog * 2.4);
          this.slashWaveMesh.scale.setScalar(1.0 + prog * 0.45);
          this.slashWaveMat.opacity = fade;
        } else if (
          this.beamStyle === 'barrage' ||
          this.beamStyle === 'lightning' ||
          this.beamStyle === 'spiral'
        ) {
          this.beamMesh.visible = this.beamStyle === 'lightning';
          this.beamCoreMesh.visible = this.beamStyle === 'lightning';
          this.slashWaveMesh.visible = this.beamStyle === 'spiral';
          this.beamHeadMesh.visible = this.beamStyle === 'spiral';
          this.beamRingMesh.visible = this.beamStyle === 'spiral';

          if (this.beamStyle === 'lightning') {
            this.beamMesh.position.set(midX, 0.9, midZ);
            this.beamMesh.quaternion.copy(_scratchQuat);
            this.beamMesh.scale.set(0.55 + Math.sin(this.animTime * 55) * 0.15, len, 0.55);
            this.beamCoreMesh.position.set(midX, 0.9, midZ);
            this.beamCoreMesh.quaternion.copy(_scratchQuat);
            this.beamCoreMesh.scale.set(0.65, len, 0.65);
          } else if (this.beamStyle === 'spiral') {
            this.slashWaveMesh.position.set(cTipX, 0.9, cTipZ);
            this.slashWaveMesh.rotation.set(this.animTime * 14, Math.atan2(dx, dz), this.animTime * 10);
            this.slashWaveMesh.scale.setScalar(0.95 + prog * 0.3);
            this.beamHeadMesh.position.set(cTipX, 0.9, cTipZ);
            this.beamHeadMesh.scale.setScalar(1.1);
            this.beamRingMesh.position.set(cTipX, 0.9, cTipZ);
            this.beamRingMesh.rotation.set(this.animTime * 11, this.animTime * 8, 0);
          }

          const rightX = -_scratchV3C.z;
          const rightZ = _scratchV3C.x;
          for (let i = 0; i < this.barrageBolts.length; i += 1) {
            const b = this.barrageBolts[i];
            const bProg = (prog * 1.45 + i * 0.14) % 1;
            const bx = THREE.MathUtils.lerp(this.beamFromX, this.beamToX, bProg);
            const bz = THREE.MathUtils.lerp(this.beamFromZ, this.beamToZ, bProg);
            const lat =
              this.beamStyle === 'spiral'
                ? Math.sin(this.animTime * 18 + i * 1.3) * 0.42
                : b.offset * (1 - bProg * 0.5);
            b.mesh.visible = true;
            b.mesh.position.set(
              bx + rightX * lat,
              0.84 + Math.cos(this.animTime * 16 + i) * 0.2,
              bz + rightZ * lat
            );
            b.mesh.scale.setScalar(this.beamStyle === 'lightning' ? 0.8 : 1.05);
            b.mat.opacity = fade * 0.9;
          }
        } else {
          hideBarrage();
          this.slashWaveMesh.visible = false;
          this.beamMesh.visible = true;
          this.beamCoreMesh.visible = true;
          this.beamHeadMesh.visible = true;
          this.beamRingMesh.visible = true;

          this.beamMesh.position.set(midX, 0.88, midZ);
          this.beamMesh.quaternion.copy(_scratchQuat);
          this.beamMesh.scale.set(pulseW, len, pulseW);

          this.beamCoreMesh.position.set(midX, 0.88, midZ);
          this.beamCoreMesh.quaternion.copy(_scratchQuat);
          this.beamCoreMesh.scale.set(pulseW, len, pulseW);

          this.beamHeadMesh.position.set(cTipX, 0.88, cTipZ);
          this.beamHeadMesh.scale.setScalar(0.95 + Math.sin(prog * Math.PI) * 0.48);

          const ringFrac = 0.25 + ((this.animTime * 2.8) % 0.65);
          this.beamRingMesh.position.set(
            THREE.MathUtils.lerp(this.beamFromX, cTipX, ringFrac),
            0.88,
            THREE.MathUtils.lerp(this.beamFromZ, cTipZ, ringFrac)
          );
          this.beamRingMesh.quaternion.copy(_scratchQuat);
          this.beamRingMesh.scale.setScalar(0.85 + Math.sin(this.animTime * 24) * 0.1);
        }

        this.beamMat.opacity = fade * 0.78;
        this.beamCoreMat.opacity = fade * 0.94;
        this.beamHeadMat.opacity = fade * 0.95;
        this.beamRingMat.opacity = fade * 0.78;
      }
    } else {
      this.beamGroup.visible = false;
    }

    // 8b. Domain Sigil, Dodge Afterimage Ghost & Ground Dust Puffs
    if (this.domainSigilTimer > 0) {
      this.domainSigilTimer = Math.max(0, this.domainSigilTimer - dt);
      const p = 1 - this.domainSigilTimer / Math.max(0.1, this.domainSigilDuration);
      const env = Math.sin(Math.min(1, p) * Math.PI);
      this.domainSigilGroup.visible = true;
      this.domainSigilGroup.rotation.y = this.animTime * 1.8;
      this.domainSigilGroup.scale.setScalar(0.65 + p * 0.9);
      this.domainSigilMat.opacity = env * 0.82;
      this.domainSigilDiscMat.opacity = env * 0.45;
    } else {
      this.domainSigilGroup.visible = false;
    }

    if (this.afterimagePosTimer > 0) {
      this.afterimagePosTimer = Math.max(0, this.afterimagePosTimer - dt);
      const a = this.afterimagePosTimer / 0.38;
      this.afterimageMesh.visible = true;
      this.afterimageMesh.scale.setScalar(1.0 + (1 - a) * 0.35);
      this.afterimageMat.opacity = a * 0.46;
      this.afterimageRing.visible = true;
      this.afterimageRing.scale.setScalar(0.95 + (1 - a) * 0.75);
      this.afterimageRingMat.opacity = a * 0.68;
    } else {
      this.afterimageMesh.visible = false;
      this.afterimageRing.visible = false;
    }

    for (let i = 0; i < this.skidDustPool.length; i += 1) {
      const slot = this.skidDustPool[i];
      if (!slot.active) continue;
      slot.timer -= dt;
      slot.mesh.position.x += slot.vx * dt;
      slot.mesh.position.z += slot.vz * dt;
      slot.mesh.position.y += dt * 0.42;
      const p = 1 - Math.max(0, slot.timer / 0.36);
      slot.mesh.scale.setScalar(0.75 + p * 1.15);
      slot.mat.opacity = Math.max(0, (1 - p) * 0.52);
      if (slot.timer <= 0) {
        slot.active = false;
        slot.mesh.visible = false;
      }
    }

    for (let i = 0; i < this.scorchDecalPool.length; i += 1) {
      const sd = this.scorchDecalPool[i];
      if (sd.timer <= 0) continue;
      sd.timer = Math.max(0, sd.timer - dt);
      if (sd.timer <= 0) {
        sd.mesh.visible = false;
      } else {
        sd.mat.opacity = Math.min(0.42, (sd.timer / sd.maxTimer) * 0.56);
      }
    }

    // 9. Live Clash Dual-Beam Collision + 3D Ground Rift & Crackling Lightning Bolts
    if (st.clashActive && st.matchStatus === 'active') {
      this.clashGroup.visible = true;
      const dxR = this.rivalState.posX - this.meState.posX;
      const dzR = this.rivalState.posZ - this.meState.posZ;
      if (Math.hypot(dxR, dzR) > 0.1) {
        this.meState.yaw = Math.atan2(dxR, dzR);
        this.rivalState.yaw = Math.atan2(-dxR, -dzR);
      }

      const rawCenterX = THREE.MathUtils.lerp(this.rivalState.posX, this.meState.posX, 1 - st.clashBalance);
      const rawCenterZ = THREE.MathUtils.lerp(this.rivalState.posZ, this.meState.posZ, 1 - st.clashBalance);
      clampVfxArenaPoint(rawCenterX, rawCenterZ, this.scratchSlideOut, 0.75);
      const centerX = this.scratchSlideOut.x;
      const centerZ = this.scratchSlideOut.z;

      this.clashMeBeamMat.color.set(st.me.auraColor || '#38BDF8');
      this.clashRivalBeamMat.color.set(st.rival.auraColor || '#EC4899');

      const meDx = centerX - this.meState.posX;
      const meDz = centerZ - this.meState.posZ;
      const meLen = Math.max(0.45, Math.hypot(meDx, meDz));
      this.clashMeBeam.position.set(
        (this.meState.posX + centerX) * 0.5,
        0.92,
        (this.meState.posZ + centerZ) * 0.5
      );
      _scratchV3C.set(meDx, 0, meDz);
      if (_scratchV3C.lengthSq() < 0.0001) _scratchV3C.set(0, 0, -1);
      else _scratchV3C.normalize();
      _scratchQuat.setFromUnitVectors(_scratchV3B.set(0, 1, 0), _scratchV3C);
      this.clashMeBeam.quaternion.copy(_scratchQuat);
      this.clashMeBeam.scale.set(0.92 + Math.sin(this.animTime * 35) * 0.14, meLen, 0.92 + Math.sin(this.animTime * 35) * 0.14);

      const rivDx = centerX - this.rivalState.posX;
      const rivDz = centerZ - this.rivalState.posZ;
      const rivLen = Math.max(0.45, Math.hypot(rivDx, rivDz));
      this.clashRivalBeam.position.set(
        (this.rivalState.posX + centerX) * 0.5,
        0.92,
        (this.rivalState.posZ + centerZ) * 0.5
      );
      _scratchV3C.set(rivDx, 0, rivDz);
      if (_scratchV3C.lengthSq() < 0.0001) _scratchV3C.set(0, 0, 1);
      else _scratchV3C.normalize();
      _scratchQuat.setFromUnitVectors(_scratchV3B.set(0, 1, 0), _scratchV3C);
      this.clashRivalBeam.quaternion.copy(_scratchQuat);
      this.clashRivalBeam.scale.set(0.92 + Math.cos(this.animTime * 35) * 0.14, rivLen, 0.92 + Math.cos(this.animTime * 35) * 0.14);

      const climaxBoost = this.clashCountdownActive ? 0.25 : 1 + this.clashClimaxIntensity * 0.95;
      const sphereScale = (0.85 + Math.abs(Math.sin(this.animTime * 22 * climaxBoost)) * 0.3) * (1 + this.clashClimaxIntensity * 0.22);
      this.clashSphere.position.set(centerX, 0.94, centerZ);
      this.clashSphere.scale.setScalar(sphereScale);
      this.clashRingA.position.set(centerX, 0.94, centerZ);
      this.clashRingA.rotation.set(this.animTime * 6.5 * climaxBoost, this.animTime * 4.2 * climaxBoost, 0);
      this.clashRingAMat.color.set(st.me.auraColor || st.clashColor || '#38BDF8');
      this.clashRingB.position.set(centerX, 0.94, centerZ);
      this.clashRingB.rotation.set(-this.animTime * 5.2 * climaxBoost, 0, this.animTime * 7.1 * climaxBoost);
      this.clashRingBMat.color.set(st.rival.auraColor || '#EC4899');

      // Spiral vortex rings sliding along both player and rival clash beams
      _scratchV3C.set(meDx, 0, meDz);
      if (_scratchV3C.lengthSq() < 0.0001) _scratchV3C.set(0, 0, -1);
      else _scratchV3C.normalize();
      _scratchQuat.setFromUnitVectors(_scratchV3B.set(0, 1, 0), _scratchV3C);
      for (let i = 0; i < this.clashMeSpiralRings.length; i += 1) {
        const sr = this.clashMeSpiralRings[i];
        const tSlide = (sr.frac + this.animTime * 1.35 * climaxBoost) % 0.86 + 0.08;
        sr.mesh.position.set(
          THREE.MathUtils.lerp(this.meState.posX, centerX, tSlide),
          0.92,
          THREE.MathUtils.lerp(this.meState.posZ, centerZ, tSlide)
        );
        sr.mesh.quaternion.copy(_scratchQuat);
        sr.mesh.rotateY(this.animTime * 7 + i);
        const sRing = 0.72 + Math.sin(tSlide * Math.PI) * 0.56 + this.clashClimaxIntensity * 0.2;
        sr.mesh.scale.setScalar(sRing);
        sr.mat.opacity = 0.6 + Math.sin(tSlide * Math.PI) * 0.34;
      }

      _scratchV3C.set(rivDx, 0, rivDz);
      if (_scratchV3C.lengthSq() < 0.0001) _scratchV3C.set(0, 0, 1);
      else _scratchV3C.normalize();
      _scratchQuat.setFromUnitVectors(_scratchV3B.set(0, 1, 0), _scratchV3C);
      for (let i = 0; i < this.clashRivalSpiralRings.length; i += 1) {
        const sr = this.clashRivalSpiralRings[i];
        const tSlide = (sr.frac + this.animTime * 1.35 * climaxBoost) % 0.86 + 0.08;
        sr.mesh.position.set(
          THREE.MathUtils.lerp(this.rivalState.posX, centerX, tSlide),
          0.92,
          THREE.MathUtils.lerp(this.rivalState.posZ, centerZ, tSlide)
        );
        sr.mesh.quaternion.copy(_scratchQuat);
        sr.mesh.rotateY(-this.animTime * 7 + i);
        const sRing = 0.72 + Math.sin(tSlide * Math.PI) * 0.56 + this.clashClimaxIntensity * 0.2;
        sr.mesh.scale.setScalar(sRing);
        sr.mat.opacity = 0.6 + Math.sin(tSlide * Math.PI) * 0.34;
      }

      // 3D Ground Dimensional Crack Rift tracks collision point inside arena bounds
      this.clashRiftGroup.position.set(centerX, 0.032, centerZ);
      const riftPulse = 0.92 + Math.sin(this.animTime * 18 * climaxBoost) * (0.1 + this.clashClimaxIntensity * 0.08);
      this.clashRiftGroup.scale.set(riftPulse, 1, riftPulse);
      this.clashRiftCoreMat.opacity = 0.65 + Math.abs(Math.sin(this.animTime * 24 * climaxBoost)) * 0.35;

      for (let i = 0; i < this.clashRiftBolts.length; i += 1) {
        const b = this.clashRiftBolts[i];
        const ang = b.baseAngle + this.animTime * (i % 2 === 0 ? 4.2 : -3.6) * climaxBoost;
        const rad = b.radius * (0.85 + Math.abs(Math.sin(this.animTime * 16 * climaxBoost + i)) * (0.28 + this.clashClimaxIntensity * 0.25));
        b.mesh.position.set(
          centerX + Math.cos(ang) * rad,
          0.56 + Math.sin(this.animTime * 20 * climaxBoost + i) * 0.34,
          centerZ + Math.sin(ang) * rad
        );
        b.mesh.rotation.set(
          Math.sin(this.animTime * 19 * climaxBoost + i) * 0.65,
          ang,
          Math.cos(this.animTime * 15 * climaxBoost + i) * 0.6
        );
        b.mesh.scale.setScalar(1 + this.clashClimaxIntensity * 0.45);
        b.mat.opacity = 0.58 + Math.abs(Math.sin(this.animTime * 28 * climaxBoost + i * 2)) * 0.42;
      }

      this.clashPointLight.position.set(centerX, 1.3, centerZ);
      this.clashPointLight.color.set(this.clashClimaxIntensity > 0.5 ? '#FEF08A' : st.clashColor || '#FACC15');
      this.clashPointLight.intensity = 3.4 + this.clashClimaxIntensity * 1.8 + Math.sin(this.animTime * 26 * climaxBoost) * 0.95;
    } else {
      this.clashGroup.visible = false;
      this.clashPointLight.intensity = THREE.MathUtils.damp(
        this.clashPointLight.intensity,
        0,
        7,
        dt
      );
    }

    // 10. Evolution Pillar & Shockwave
    const activeEvo =
      this.meState.evoTimer > 0
        ? this.meState
        : this.rivalState.evoTimer > 0
        ? this.rivalState
        : null;
    if (activeEvo) {
      const p = 1 - activeEvo.evoTimer / 1.25;
      const env = Math.sin(Math.min(1, p) * Math.PI);
      clampVfxArenaPoint(activeEvo.posX, activeEvo.posZ, this.scratchSlideOut, 0.55);
      this.evoGroup.visible = true;
      this.evoGroup.position.set(this.scratchSlideOut.x, 0, this.scratchSlideOut.z);
      this.evoPillarMat.opacity = env * 0.4;
      this.evoPillar.scale.set(0.72 + env * 0.45, 1, 0.72 + env * 0.45);
      this.evoRingMat.opacity = Math.max(0, (1 - p) * 0.78);
      this.evoRing.scale.setScalar(0.9 + p * 3.4);
      this.evoHalo.position.y = 0.28 + p * 2.4;
      this.evoHaloMat.opacity = env * 0.8;
      this.evoHalo.scale.setScalar(0.85 + p * 0.55);
    } else {
      this.evoGroup.visible = false;
    }

    // 11. Guard / Esquiva Justa / Counter Burst
    if (this.counterBurstTimer > 0) {
      this.counterBurstTimer = Math.max(0, this.counterBurstTimer - dt);
      const p = 1 - this.counterBurstTimer / 0.62;
      const cf = this.counterBurstSide === 'me' ? this.meState : this.rivalState;
      clampVfxArenaPoint(cf.posX, cf.posZ, this.scratchSlideOut, 0.45);
      this.counterBurstRing.visible = true;
      this.counterBurstRing.position.set(this.scratchSlideOut.x, 0.08, this.scratchSlideOut.z);
      this.counterBurstRing.scale.setScalar(0.95 + p * 2.0);
      this.counterBurstMat.opacity = Math.max(0, (1 - p) * 0.8);
    } else {
      this.counterBurstRing.visible = false;
    }

    // 12. Dodgeable Sky Meteorites (only >= 30s)
    this.updateMeteorites(dt, elapsedSec);

    // 13. Adaptive Elevated/Angled Camera + Rival Focus & Telemetry
    this.updateCamera(dt);
    this.emitHudTelemetry(dt, elapsedSec);
  }

  private updateLocalPlayerMovement(
    dt: number,
    matchStatus: 'active' | 'finished',
    clashActive: boolean
  ): void {
    const f = this.meState;
    if (f.dashTimer > 0) f.dashTimer = Math.max(0, f.dashTimer - dt);
    if (f.esquivaTimer > 0) f.esquivaTimer = Math.max(0, f.esquivaTimer - dt);

    if (f.falling) {
      f.chargingKi = false;
      f.moving = false;
      f.velX = THREE.MathUtils.damp(f.velX, 0, 6, dt);
      f.velZ = THREE.MathUtils.damp(f.velZ, 0, 6, dt);
      f.fallVelY -= 24 * dt;
      f.posX += f.velX * dt;
      f.posZ += f.velZ * dt;
      f.posY += f.fallVelY * dt;
      if (f.posY <= -2.1 && !f.fallReportSent && matchStatus === 'active') {
        f.fallReportSent = true;
        this.onVoidFall?.();
      }
      return;
    }

    f.knockVelX = THREE.MathUtils.damp(f.knockVelX, 0, 8.5, dt);
    f.knockVelZ = THREE.MathUtils.damp(f.knockVelZ, 0, 8.5, dt);

    if (matchStatus !== 'active' || clashActive) {
      f.moving = false;
      f.velX = 0;
      f.velZ = 0;
      return;
    }

    const moveWorldX =
      this.camRightX * this.moveInputX + this.camForwardX * -this.moveInputY;
    const moveWorldZ =
      this.camRightZ * this.moveInputX + this.camForwardZ * -this.moveInputY;
    const inputMag = Math.hypot(moveWorldX, moveWorldZ);

    const toRivX = this.rivalState.posX - f.posX;
    const toRivZ = this.rivalState.posZ - f.posZ;
    const distToRiv = Math.hypot(toRivX, toRivZ);

    if (f.dashTimer > 0) {
      const dashSpeed = 14.5;
      f.velX = f.dashDirX * dashSpeed;
      f.velZ = f.dashDirZ * dashSpeed;
      f.moving = true;
      f.yaw = Math.atan2(f.dashDirX, f.dashDirZ);
    } else if (inputMag > 0.06 && !f.chargingKi) {
      const speed = f.spec.guarding ? 3.2 : 5.25;
      f.velX = (moveWorldX / inputMag) * speed;
      f.velZ = (moveWorldZ / inputMag) * speed;
      f.moving = true;
      // Soft lock-on orientation toward rival while moving freely
      if (distToRiv > 0.1) {
        f.yaw = this.dampAngle(f.yaw, Math.atan2(toRivX, toRivZ), 15, dt);
      }
    } else {
      f.velX = THREE.MathUtils.damp(f.velX, 0, 16, dt);
      f.velZ = THREE.MathUtils.damp(f.velZ, 0, 16, dt);
      f.moving = Math.hypot(f.velX, f.velZ) > 0.35;
      if (distToRiv > 0.1) {
        f.yaw = this.dampAngle(f.yaw, Math.atan2(toRivX, toRivZ), 14, dt);
      }
    }

    if (f.moving) {
      f.walkPhase += dt * (f.dashTimer > 0 ? 18 : 12);
    }

    // Soft attack lunge assist toward rival during close-quarter release
    let lungeX = 0;
    let lungeZ = 0;
    const lungeSpd = f.activeChoreography?.lungeSpeed || (f.attackKind === 'strike' ? 4.4 : 0);
    if (f.attackTimer > 0 && f.attackReleaseFired && lungeSpd > 0 && distToRiv > 1.15) {
      const dur = Math.max(0.15, f.attackTotalDuration);
      const rush = Math.sin(Math.min(1, f.attackTimer / dur) * Math.PI) * lungeSpd;
      lungeX = (toRivX / distToRiv) * rush;
      lungeZ = (toRivZ / distToRiv) * rush;
    }

    if (this.railingBounceCooldown > 0) {
      this.railingBounceCooldown = Math.max(0, this.railingBounceCooldown - dt);
    }
    const nextX = f.posX + (f.velX + f.knockVelX + lungeX) * dt;
    const nextZ = f.posZ + (f.velZ + f.knockVelZ + lungeZ) * dt;
    clampOuterArenaPos(nextX, nextZ, this.scratchSlideOut);
    const hitX = nextX - this.scratchSlideOut.x;
    const hitZ = nextZ - this.scratchSlideOut.z;
    // Horizontal railing micro-brake (no exaggerated bounce or vertical launch)
    if (Math.abs(hitX) > 0.02 || Math.abs(hitZ) > 0.02) {
      const impactSpeed = Math.hypot(f.velX + f.knockVelX, f.velZ + f.knockVelZ);
      if (Math.abs(hitX) > 0.02) {
        f.knockVelX = -Math.sign(hitX) * Math.min(1.65, impactSpeed * 0.14);
        f.velX = 0;
      }
      if (Math.abs(hitZ) > 0.02) {
        f.knockVelZ = -Math.sign(hitZ) * Math.min(1.65, impactSpeed * 0.14);
        f.velZ = 0;
      }
      if (this.railingBounceCooldown <= 0 && impactSpeed > 4.2) {
        this.railingBounceCooldown = 0.28;
        this.spawnSkidDust(this.scratchSlideOut.x, this.scratchSlideOut.z, 0, 0, '#FACC15');
        this.camShakeTimer = Math.max(this.camShakeTimer, 0.05);
        this.camShakeStrength = Math.max(this.camShakeStrength, 0.035);
      } else if (f.landDustCooldown <= 0) {
        f.landDustCooldown = 0.28;
        this.spawnSkidDust(this.scratchSlideOut.x, this.scratchSlideOut.z, 0, 0, '#CBD5E1');
      }
    }
    f.posX = this.scratchSlideOut.x;
    f.posZ = this.scratchSlideOut.z;
    f.posY = 0;

    if (
      f.dashTimer <= 0.03 &&
      f.esquivaTimer <= 0.03 &&
      this.isPointOverBrokenTile(f.posX, f.posZ)
    ) {
      f.holeGraceTimer += dt;
      if (f.holeGraceTimer >= 0.09) {
        f.falling = true;
        f.fallVelY = -1.35;
        f.chargingKi = false;
      }
    } else {
      f.holeGraceTimer = 0;
    }
  }

  private updateRivalMovement(
    dt: number,
    matchStatus: 'active' | 'finished',
    clashActive: boolean
  ): void {
    const f = this.rivalState;
    if (f.dashTimer > 0) f.dashTimer = Math.max(0, f.dashTimer - dt);
    if (f.esquivaTimer > 0) f.esquivaTimer = Math.max(0, f.esquivaTimer - dt);

    if (f.netFalling || f.falling) {
      f.falling = true;
      f.chargingKi = false;
      f.moving = false;
      if (f.hasNetPose) {
        f.posX = THREE.MathUtils.damp(f.posX, f.targetNetX, 12, dt);
        f.posZ = THREE.MathUtils.damp(f.posZ, f.targetNetZ, 12, dt);
        f.posY = THREE.MathUtils.damp(f.posY, f.netFallY, 16, dt);
      } else {
        f.fallVelY -= 24 * dt;
        f.posY += f.fallVelY * dt;
      }
      return;
    }

    if (matchStatus !== 'active' || clashActive) {
      f.moving = false;
      return;
    }

    if (f.hasNetPose) {
      clampOuterArenaPos(f.targetNetX, f.targetNetZ, this.scratchSlideOut);
      const prevX = f.posX;
      const prevZ = f.posZ;
      f.posX = THREE.MathUtils.damp(f.posX, this.scratchSlideOut.x, 14, dt);
      f.posZ = THREE.MathUtils.damp(f.posZ, this.scratchSlideOut.z, 14, dt);
      f.velX = (f.posX - prevX) / Math.max(0.001, dt);
      f.velZ = (f.posZ - prevZ) / Math.max(0.001, dt);
      const toMeX = this.meState.posX - f.posX;
      const toMeZ = this.meState.posZ - f.posZ;
      const distMe = Math.hypot(toMeX, toMeZ);
      // Force rival (incl. Vegeta) to face opponent cleanly when attacking, charging, or in combat range
      if (distMe > 0.1 && (f.attackTimer > 0.01 || f.chargingKi || f.overheadOrbTimer > 0.01 || !f.moving)) {
        f.yaw = this.dampAngle(f.yaw, Math.atan2(toMeX, toMeZ), 16, dt);
      } else {
        f.yaw = this.dampAngle(f.yaw, f.targetNetYaw, 14, dt);
      }
      f.moving =
        f.netMoving ||
        Math.hypot(f.posX - this.scratchSlideOut.x, f.posZ - this.scratchSlideOut.z) > 0.08;
      if (f.moving) {
        f.walkPhase += dt * 12;
      }
      if (f.netDashing && f.dashTimer <= 0) {
        f.dashTimer = 0.2;
      }
    } else {
      const toMeX = this.meState.posX - f.posX;
      const toMeZ = this.meState.posZ - f.posZ;
      if (Math.hypot(toMeX, toMeZ) > 0.1) {
        f.yaw = this.dampAngle(f.yaw, Math.atan2(toMeX, toMeZ), 14, dt);
      }
      f.moving = false;
    }
  }

  private separateFighters(): void {
    if (this.meState.falling || this.rivalState.falling) return;
    let dx = this.meState.posX - this.rivalState.posX;
    let dz = this.meState.posZ - this.rivalState.posZ;
    let dist = Math.hypot(dx, dz);
    const minSep = FIGHTER_RADIUS * 2.25;
    if (dist < minSep) {
      if (dist <= 0.0005) {
        dx = -1;
        dz = 1;
        dist = Math.SQRT2;
      }
      const push = (minSep - dist) * 0.5;
      const nx = dx / dist;
      const nz = dz / dist;
      clampOuterArenaPos(
        this.meState.posX + nx * push,
        this.meState.posZ + nz * push,
        this.scratchSlideOut
      );
      this.meState.posX = this.scratchSlideOut.x;
      this.meState.posZ = this.scratchSlideOut.z;

      clampOuterArenaPos(
        this.rivalState.posX - nx * push,
        this.rivalState.posZ - nz * push,
        this.scratchSlideOut
      );
      this.rivalState.posX = this.scratchSlideOut.x;
      this.rivalState.posZ = this.scratchSlideOut.z;
    }
  }

  private dampAngle(current: number, target: number, lambda: number, dt: number): number {
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * (1 - Math.exp(-lambda * dt));
  }

  private updateFighterVisuals(
    f: FighterRuntimeState,
    dt: number,
    matchStatus: 'active' | 'finished',
    winnerSide: 'me' | 'rival' | null
  ): void {
    if (f.landDustCooldown > 0) f.landDustCooldown = Math.max(0, f.landDustCooldown - dt);
    if (f.afterimageTimer > 0) f.afterimageTimer = Math.max(0, f.afterimageTimer - dt);

    const dashOrDodgeNow = f.dashTimer > 0.01 || f.esquivaTimer > 0.01;
    if (f.wasDashOrDodge && !dashOrDodgeNow && !f.falling && f.landDustCooldown <= 0) {
      f.landDustCooldown = 0.25;
      this.spawnSkidDust(f.posX, f.posZ, 0, 0, '#CBD5E1');
    }
    f.wasDashOrDodge = dashOrDodgeNow;

    if (f.attackTimer > 0) {
      f.attackTimer = Math.max(0, f.attackTimer - dt);
      const totalDur = Math.max(0.12, f.attackTotalDuration);
      const overallProg = 1 - f.attackTimer / totalDur;
      if (!f.attackReleaseFired && overallProg >= f.attackWindupRatio) {
        f.attackReleaseFired = true;
        this.firePendingAttackRelease(f);
      }
    } else if (!f.attackReleaseFired) {
      f.attackReleaseFired = true;
      this.firePendingAttackRelease(f);
    }

    if (f.overheadOrbTimer > 0) f.overheadOrbTimer = Math.max(0, f.overheadOrbTimer - dt);
    if (f.hitTimer > 0) f.hitTimer = Math.max(0, f.hitTimer - dt);
    if (f.staggerTimer > 0) f.staggerTimer = Math.max(0, f.staggerTimer - dt);
    if (f.guardFlashTimer > 0) f.guardFlashTimer = Math.max(0, f.guardFlashTimer - dt);
    if (f.evoTimer > 0) f.evoTimer = Math.max(0, f.evoTimer - dt);

    const rig = f.rig;
    const isDefeated =
      matchStatus === 'finished' && winnerSide !== null && winnerSide !== f.side;
    const isWinner = matchStatus === 'finished' && winnerSide === f.side;
    const isGuarding = (f.spec.guarding || f.guardFlashTimer > 0) && !isDefeated;
    const isClashPose = this.syncState.clashActive && matchStatus === 'active';

    if (f.falling) {
      f.posY = Math.max(-10, f.posY);
      rig.root.position.set(f.posX, f.posY, f.posZ);
      animateSemiChibiRig3D(rig, {
        time: this.animTime,
        vx: 0,
        vy: 0,
        facingAngle: Math.PI * 0.5 - (f.yaw + this.animTime * 4.5),
        walkPhase: this.animTime * 18,
        attackAnimTimer: 0,
        hitFlashTimer: 0.4,
        staggerTimer: 0.4,
        telegraphRatio: 0,
        sinkY: 0,
      });
      rig.shadowMesh.visible = false;
      f.shieldDome.visible = false;
      f.shieldRing.visible = false;
      return;
    }

    // Lock fighter strictly to the arena slab plane (floorY = 0); only defeated slumps slightly
    const targetY = isDefeated ? -0.22 : 0;
    f.posY = isDefeated ? THREE.MathUtils.damp(f.posY, targetY, 12, dt) : 0;

    rig.root.position.set(f.posX, f.posY, f.posZ);
    rig.shadowMesh.visible = !this.isPointOverBrokenTile(f.posX, f.posZ);

    // Compute per-technique cast phase & normalized progress for anime windup -> release
    let techCastPhase: 'none' | 'windup' | 'release' = 'none';
    let techCastProgress = 0;
    let techPoseId = f.activeChoreography?.poseId;
    const techAccentColor = f.pendingSkillColor || f.spec.auraColor || '#38BDF8';

    if (isClashPose) {
      techCastPhase = 'release';
      techCastProgress = 0.65;
      techPoseId = f.activeChoreography?.poseId || 'kamehameha_cup_thrust';
    } else if (f.attackTimer > 0.01 && f.activeChoreography) {
      const totalDur = Math.max(0.12, f.attackTotalDuration);
      const overall = THREE.MathUtils.clamp(1 - f.attackTimer / totalDur, 0, 1);
      const wRatio = THREE.MathUtils.clamp(f.attackWindupRatio, 0.05, 0.6);
      if (overall < wRatio) {
        techCastPhase = 'windup';
        techCastProgress = overall / wRatio;
      } else {
        techCastPhase = 'release';
        techCastProgress = (overall - wRatio) / Math.max(0.05, 1 - wRatio);
      }
    }

    // Map speed into SemiChibiAnimParams (expects speed ~ 0..110)
    const speedMag = f.moving ? (f.dashTimer > 0 ? 110 : 85) : 0;
    const vxScaled = f.moving ? Math.sin(f.yaw) * speedMag : 0;
    const vzScaled = f.moving ? Math.cos(f.yaw) * speedMag : 0;

    animateSemiChibiRig3D(rig, {
      time: this.animTime,
      vx: vxScaled,
      vy: vzScaled,
      facingAngle: Math.PI * 0.5 - f.yaw,
      walkPhase: f.walkPhase,
      attackAnimTimer: isClashPose ? 0.28 : f.attackTimer,
      attackTier: isClashPose ? 2 : f.attackTimer > 0.02 ? f.attackTier : 0,
      hitFlashTimer: isDefeated ? 0.35 : f.hitTimer,
      staggerTimer: isDefeated ? 0.35 : f.staggerTimer,
      telegraphRatio:
        techCastPhase === 'windup'
          ? 0.45 + techCastProgress * 0.45
          : f.spec.auraPct >= 80 && !isClashPose
          ? 0.18
          : 0,
      isChargingKi: f.chargingKi && matchStatus === 'active',
      isDashing: f.dashTimer > 0,
      isJustDodging: f.esquivaTimer > 0,
      justDodgeFlashTimer: Math.max(f.guardFlashTimer, f.afterimageTimer),
      ultimateBlastTimer: isClashPose || (f.attackKind === 'ultimate' && techCastPhase === 'release') ? f.attackTimer : 0,
      transformTimer: f.evoTimer,
      transformColor: f.evoColor,
      overheadOrbTimer: f.overheadOrbTimer,
      overheadOrbColor: '#7DD3FC',
      isGenkidama: f.isGenkidama,
      isArenaLocomotion: true,
      techPoseId,
      techCastPhase,
      techCastProgress,
      techAccentColor,
      sinkY: isDefeated ? 0.18 : 0,
    });

    if (techCastPhase !== 'none' && f.activeChoreography && !f.staggerTimer && !isDefeated) {
      applyPvpCharacterPostPose(
        rig,
        f.activeChoreography.postPoseKind,
        techCastPhase,
        techCastProgress,
        this.animTime
      );
    }

    // Cancel any vertical levitation or exaggerated jump offset (e.g. domain_levitate +0.18)
    if (!isDefeated) {
      rig.bodyGroup.position.y = Math.min(rig.bodyGroup.position.y, 0.74);
      if (rig.bodyGroup.position.y > 0.61) {
        rig.bodyGroup.position.y = THREE.MathUtils.clamp(rig.bodyGroup.position.y, 0.56, 0.74);
      }
      f.posY = 0;
      rig.root.position.y = 0;
    }

    // Grounded Contact Shadow anchored cleanly under feet
    if (rig.shadowMesh.visible) {
      const contactScale = isWinner ? 1.12 : 1.06;
      rig.shadowMesh.scale.setScalar(contactScale);
      const sMat = rig.shadowMesh.material as THREE.MeshBasicMaterial;
      sMat.opacity = 0.62;
    }

    // Stage/Low-HP/Awakening Aura Tension Cues + Team Ring Clarity
    const ringMat = rig.auraRing.material as THREE.MeshBasicMaterial;
    const isAwakened = Boolean(f.spec.awakeningActive);
    const highTension = f.spec.hpPct <= 30 || f.spec.stageIndex >= 2 || isAwakened;
    if (f.afterimageTimer > 0) {
      ringMat.color.set(f.afterimageColor);
      ringMat.opacity = 0.85;
    } else if (isAwakened && matchStatus === 'active' && !isDefeated) {
      ringMat.color.set('#FACC15');
      ringMat.opacity = 0.78 + Math.sin(this.animTime * 11) * 0.14;
    } else {
      ringMat.color.copy(f.side === 'me' ? _meTeamColor : _rivalTeamColor);
      ringMat.opacity = f.chargingKi
        ? 0.72
        : highTension
        ? 0.56 + Math.sin(this.animTime * 8) * 0.12
        : f.side === 'me'
        ? 0.46 + Math.sin(this.animTime * 4) * 0.08
        : 0.42 + Math.sin(this.animTime * 4) * 0.08;
    }

    if (
      !f.chargingKi &&
      (isAwakened || f.spec.stageIndex >= 2) &&
      matchStatus === 'active' &&
      !isDefeated &&
      !rig.auraShell.visible
    ) {
      rig.auraShell.visible = true;
      const auraMat = rig.auraShell.material as THREE.MeshBasicMaterial;
      auraMat.color.set(isAwakened ? '#FACC15' : f.spec.auraColor || '#FACC15');
      auraMat.opacity = isAwakened
        ? 0.12 + Math.sin(this.animTime * 12) * 0.04
        : f.spec.hpPct <= 30
        ? 0.09 + Math.sin(this.animTime * 10) * 0.03
        : 0.06;
      rig.auraShell.scale.setScalar(
        isAwakened
          ? 1.04 + Math.sin(this.animTime * 10) * 0.05
          : 0.96 + Math.sin(this.animTime * 6) * 0.03
      );
    }

    // Animate PvP-only player rising aura sparks / rival dark halo
    const skipHeavySparks = this.highPerformance || this.autoPerfSavings;
    if (f.side === 'me') {
      const outerRing = rig.root.userData.pvpPlayerOuterRing as THREE.Mesh | undefined;
      if (outerRing) {
        outerRing.visible = !f.falling && !isDefeated;
        outerRing.rotation.z = this.animTime * 1.1;
        const pScale = 0.96 + Math.sin(this.animTime * (f.chargingKi || isAwakened ? 10 : 4.2)) * 0.06;
        outerRing.scale.setScalar(pScale);
      }
      const sparks = rig.root.userData.pvpPlayerSparks as
        | Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; angle: number; speed: number; radius: number; phase: number }>
        | undefined;
      if (sparks) {
        const showSparks = !skipHeavySparks && !f.falling && !isDefeated && (f.chargingKi || isAwakened || f.spec.stageIndex >= 1 || isClashPose);
        for (let i = 0; i < sparks.length; i += 1) {
          const sp = sparks[i];
          if (!showSparks) {
            sp.mesh.visible = false;
            continue;
          }
          sp.phase = (sp.phase + dt * sp.speed * (f.chargingKi || isClashPose ? 1.85 : 1.0)) % 1;
          const ang = sp.angle + this.animTime * 1.6;
          sp.mesh.visible = true;
          sp.mesh.position.set(
            Math.cos(ang) * sp.radius,
            0.2 + sp.phase * 1.75,
            Math.sin(ang) * sp.radius
          );
          sp.mat.opacity = Math.sin(sp.phase * Math.PI) * (f.chargingKi || isAwakened ? 0.9 : 0.65);
        }
      }
    } else {
      const darkRing = rig.root.userData.pvpRivalDarkRing as THREE.Mesh | undefined;
      if (darkRing) {
        darkRing.visible = !f.falling && !isDefeated;
        darkRing.rotation.z = -this.animTime * 1.25;
      }
      const upperHalo = rig.root.userData.pvpRivalHalo as THREE.Mesh | undefined;
      if (upperHalo) {
        upperHalo.visible = !f.falling && !isDefeated;
        upperHalo.position.y = 2.02 + Math.sin(this.animTime * 3.4) * 0.06;
        upperHalo.rotation.z = this.animTime * 1.8;
      }
      const shadowEnv = rig.root.userData.pvpRivalEnvelope as THREE.Mesh | undefined;
      if (shadowEnv) {
        shadowEnv.visible = !skipHeavySparks && !f.falling && !isDefeated;
        const eScale = 0.98 + Math.sin(this.animTime * 6.5) * 0.06;
        shadowEnv.scale.setScalar(eScale);
      }
    }

    // Spiky vertical flame aura crown around charging / evolved / awakened / clashing fighters
    const flameSpikes = rig.root.userData.pvpFlameSpikes as
      | Array<{
          mesh: THREE.Mesh;
          mat: THREE.MeshBasicMaterial;
          angle: number;
          radius: number;
          speed: number;
          phase: number;
        }>
      | undefined;
    if (flameSpikes) {
      const showFlames =
        !skipHeavySparks &&
        !f.falling &&
        !isDefeated &&
        (f.chargingKi || isAwakened || isClashPose || f.spec.stageIndex >= 2);
      for (let i = 0; i < flameSpikes.length; i += 1) {
        const fs = flameSpikes[i];
        if (!showFlames) {
          fs.mesh.visible = false;
          continue;
        }
        fs.phase = (fs.phase + dt * fs.speed * (f.chargingKi || isClashPose ? 2.1 : 1.15)) % 1;
        const ang = fs.angle + Math.sin(this.animTime * 3.5 + i) * 0.16;
        fs.mesh.visible = true;
        fs.mesh.position.set(
          Math.cos(ang) * fs.radius,
          0.18 + fs.phase * 0.85,
          Math.sin(ang) * fs.radius
        );
        const hScale = (f.chargingKi || isClashPose ? 1.25 : 0.85) * (0.75 + Math.sin(fs.phase * Math.PI) * 0.65);
        fs.mesh.scale.set(0.95, hScale, 0.95);
        fs.mesh.rotation.set(0, -ang, Math.cos(ang) * -0.18);
        fs.mat.opacity = Math.sin(fs.phase * Math.PI) * (f.chargingKi || isClashPose ? 0.86 : 0.56);
      }
    }

    f.shieldDome.visible = isGuarding && !f.falling;
    f.shieldRing.visible = isGuarding && !f.falling;
    if (f.shieldDome.visible) {
      const s = 1.04 + Math.sin(this.animTime * 8) * 0.04;
      f.shieldDome.scale.setScalar(s);
      f.shieldDomeMat.color.set(f.esquivaTimer > 0 ? '#A855F7' : '#22C55E');
      f.shieldRing.rotation.set(0.35, this.animTime * 5.2, 0.2);
    }
  }

  private updateMeteorites(dt: number, elapsedSec: number): void {
    const st = this.syncState;
    if (st.matchStatus === 'active' && !st.clashActive) {
      if (elapsedSec < METEOR_START_SEC) {
        this.meteorSpawnCooldown = 3.0;
      } else {
        this.meteorSpawnCooldown -= dt;
        if (this.meteorSpawnCooldown <= 0) {
          this.spawnMeteorite();
          const intense = elapsedSec >= 75 || st.round >= 6;
          this.meteorSpawnCooldown = intense ? 5.2 : 6.8;
        }
      }
    }

    for (let i = 0; i < this.meteorPool.length; i += 1) {
      const m = this.meteorPool[i];
      if (!m.active) continue;

      if (m.phase === 'warn') {
        m.timer -= dt;
        const prog = 1 - Math.max(0, m.timer / m.maxWarn);
        const pulseMult = 0.88 + Math.abs(Math.sin(this.animTime * 14)) * 0.22;
        const baseScale = m.variant === 'critical' ? 1.18 : 0.96;
        const closingScale = (2.5 - prog * 1.7) * baseScale;
        m.closingRing.scale.setScalar(Math.max(0.35, closingScale));
        m.outerRing.scale.setScalar(baseScale * (0.96 + Math.sin(this.animTime * 12) * 0.06));
        m.outerRing.rotation.y = this.animTime * 2.5;
        m.glowMat.opacity = (0.18 + prog * 0.26) * pulseMult;
        m.boulder.position.y = THREE.MathUtils.lerp(11.5, 0.32, Math.pow(prog, 2.2));
        m.boulder.rotation.set(this.animTime * 4.5, this.animTime * 3.2, 0);

        if (m.timer <= 0) {
          m.phase = 'impact';
          m.timer = 0.68;
          m.outerRing.visible = false;
          m.closingRing.visible = false;
          m.glowDisc.visible = false;
          m.crossA.visible = false;
          m.crossB.visible = false;
          m.boulder.visible = false;
          m.shockRing.visible = true;
          m.scorchMesh.visible = true;

          if (!m.impacted) {
            m.impacted = true;
            const me = this.meState;
            const dx = me.posX - m.x;
            const dz = me.posZ - m.z;
            const dist = Math.hypot(dx, dz);
            const hitRadius = m.variant === 'critical' ? 1.18 : 0.96;
            const evadedByDash = me.dashTimer > 0.03 || me.esquivaTimer > 0.03;
            const hitPlayer =
              st.matchStatus === 'active' &&
              !st.clashActive &&
              !me.falling &&
              !evadedByDash &&
              dist <= hitRadius;
            const dodgedClose = !hitPlayer && dist <= 2.25;

            if (hitPlayer) {
              me.hitTimer = m.variant === 'critical' ? 0.58 : 0.45;
              me.staggerTimer = m.variant === 'critical' ? 0.34 : 0.22;
              const kMag = dist > 0.01 ? dist : 1;
              const kForce = m.variant === 'critical' ? 7.2 : 5.4;
              me.knockVelX = (dx / kMag) * kForce;
              me.knockVelZ = (dz / kMag) * kForce;
              this.triggerHitSparks(
                me.posX,
                me.posZ,
                m.variant === 'critical' ? '#E62129' : '#F59E0B'
              );
              this.camShakeTimer = Math.max(
                this.camShakeTimer,
                m.variant === 'critical' ? 0.34 : 0.22
              );
              this.camShakeStrength = Math.max(
                this.camShakeStrength,
                m.variant === 'critical' ? 0.24 : 0.14
              );
            } else {
              if (dodgedClose && (me.dashTimer > 0.02 || me.esquivaTimer > 0.02)) {
                me.afterimageTimer = 0.45;
                me.afterimageColor = '#FACC15';
                this.spawnAfterimageGhost(me.posX, me.posZ, '#FACC15');
                this.onPerfectDodge?.('meteor', '#FACC15');
              }
              this.camShakeTimer = Math.max(this.camShakeTimer, 0.14);
              this.camShakeStrength = Math.max(
                this.camShakeStrength,
                m.variant === 'critical' ? 0.1 : 0.06
              );
            }

            this.spawnScorchDecal(m.x, m.z, m.variant === 'critical' ? 1.25 : 0.92);
            this.onMeteorImpact?.(m.variant, hitPlayer, dodgedClose);
          }
        }
      } else {
        m.timer -= dt;
        const p = 1 - Math.max(0, m.timer / 0.68);
        const mult = m.variant === 'critical' ? 1.18 : 0.96;
        m.shockRing.scale.setScalar((0.8 + p * 2.0) * mult);
        m.shockMat.opacity = Math.max(0, (1 - p) * 0.82);
        m.scorchMat.opacity = Math.max(0, (1 - p) * 0.52);
        if (m.timer <= 0) {
          m.active = false;
          m.group.visible = false;
        }
      }
    }
  }

  private updateCamera(dt: number): void {
    const st = this.syncState;
    const me = this.meState;
    const rival = this.rivalState;

    let dirX = rival.posX - me.posX;
    let dirZ = rival.posZ - me.posZ;
    const dist = Math.hypot(dirX, dirZ);
    if (dist < 0.35) {
      dirX = this.camForwardX;
      dirZ = this.camForwardZ;
    } else {
      dirX /= dist;
      dirZ /= dist;
    }

    // Soft camera follow basis toward opponent without snapping when strafing closely
    const camSens = this.cameraSensitivity;
    this.camForwardX = THREE.MathUtils.damp(this.camForwardX, dirX, 3.6 * camSens, dt);
    this.camForwardZ = THREE.MathUtils.damp(this.camForwardZ, dirZ, 3.6 * camSens, dt);
    const fMag = Math.hypot(this.camForwardX, this.camForwardZ) || 1;
    this.camForwardX /= fMag;
    this.camForwardZ /= fMag;
    this.camRightX = -this.camForwardZ;
    this.camRightZ = this.camForwardX;

    if (this.camZoomTimer > 0) this.camZoomTimer = Math.max(0, this.camZoomTimer - dt);
    if (this.camShakeTimer > 0) this.camShakeTimer = Math.max(0, this.camShakeTimer - dt);
    if (this.camMicroShiftTimer > 0)
      this.camMicroShiftTimer = Math.max(0, this.camMicroShiftTimer - dt);

    // Softly relax manual touch camera orbit while player moves/fights freely
    this.manualCamYawTarget = THREE.MathUtils.damp(this.manualCamYawTarget, 0, 0.35, dt);
    this.manualCamPitchTarget = THREE.MathUtils.damp(this.manualCamPitchTarget, 0, 0.4, dt);
    this.manualCamYawOffset = THREE.MathUtils.damp(this.manualCamYawOffset, this.manualCamYawTarget, 9, dt);
    this.manualCamPitchOffset = THREE.MathUtils.damp(this.manualCamPitchOffset, this.manualCamPitchTarget, 9, dt);

    // Apply clamped horizontal orbit rotation to camera basis
    const cosY = Math.cos(this.manualCamYawOffset);
    const sinY = Math.sin(this.manualCamYawOffset);
    const orbFwdX = this.camForwardX * cosY - this.camForwardZ * sinY;
    const orbFwdZ = this.camForwardX * sinY + this.camForwardZ * cosY;
    const orbRightX = -orbFwdZ;
    const orbRightZ = orbFwdX;

    const isWide = this.cameraPreset === 'elevated_wide';
    const sepZoom = THREE.MathUtils.clamp((dist - 3.6) * 0.36, 0, isWide ? 2.4 : 1.9);
    const minDist = isWide ? 4.8 : 3.9;
    const maxDist = isWide ? 9.2 : 7.6;
    const backDist = THREE.MathUtils.clamp(
      (isWide
        ? this.isPortrait
          ? 7.2
          : 5.8
        : this.isPortrait
        ? 5.6
        : 4.55) + sepZoom,
      minDist,
      maxDist
    );
    // Low fighter camera near ground (1000175847.png framing) with clamped vertical tilt
    const baseHeight = isWide
      ? this.isPortrait
        ? 4.1
        : 3.1
      : this.isPortrait
      ? 2.65
      : 2.05;
    const camHeight = THREE.MathUtils.clamp(
      baseHeight + sepZoom * 0.24 + this.manualCamPitchOffset * 2.2,
      1.35,
      5.4
    );
    const shoulderOffset = isWide
      ? this.isPortrait
        ? 0.42
        : 0.62
      : this.isPortrait
      ? 0.52
      : 0.78;

    const midX = (me.posX + rival.posX) * 0.5;
    const midZ = (me.posZ + rival.posZ) * 0.5;
    const anchorX = THREE.MathUtils.lerp(me.posX, midX, isWide ? 0.54 : 0.4);
    const anchorZ = THREE.MathUtils.lerp(me.posZ, midZ, isWide ? 0.54 : 0.4);

    let goalPosX = anchorX - orbFwdX * backDist + orbRightX * shoulderOffset;
    let goalPosY = camHeight;
    let goalPosZ = anchorZ - orbFwdZ * backDist + orbRightZ * shoulderOffset;

    const lookBlend = isWide
      ? THREE.MathUtils.clamp(dist / 14, 0.48, 0.58)
      : THREE.MathUtils.clamp(dist / 12, 0.44, 0.56);
    let goalLookX = isWide
      ? THREE.MathUtils.lerp(THREE.MathUtils.lerp(me.posX, rival.posX, lookBlend), 0, 0.16)
      : THREE.MathUtils.lerp(me.posX, rival.posX, lookBlend);
    let goalLookY = isWide ? (this.isPortrait ? 0.68 : 0.74) : this.isPortrait ? 0.8 : 0.86;
    let goalLookZ = isWide
      ? THREE.MathUtils.lerp(THREE.MathUtils.lerp(me.posZ, rival.posZ, lookBlend), 0, 0.16)
      : THREE.MathUtils.lerp(me.posZ, rival.posZ, lookBlend);

    if (me.falling) {
      goalPosX = me.posX - this.camForwardX * 5.0;
      goalPosY = 4.2;
      goalPosZ = me.posZ - this.camForwardZ * 5.0;
      goalLookX = me.posX;
      goalLookY = Math.max(-2.6, me.posY);
      goalLookZ = me.posZ;
    } else if (st.matchStatus === 'finished' && st.winnerSide) {
      const winner = st.winnerSide === 'me' ? me : rival;
      const orbit = this.animTime * 0.65;
      goalPosX = winner.posX + Math.sin(orbit) * 4.8;
      goalPosY = 3.1;
      goalPosZ = winner.posZ + Math.cos(orbit) * 4.8;
      goalLookX = winner.posX;
      goalLookY = 0.95;
      goalLookZ = winner.posZ;
    } else if (st.clashActive) {
      const rawCenterX = THREE.MathUtils.lerp(rival.posX, me.posX, 1 - st.clashBalance);
      const rawCenterZ = THREE.MathUtils.lerp(rival.posZ, me.posZ, 1 - st.clashBalance);
      clampVfxArenaPoint(rawCenterX, rawCenterZ, this.scratchSlideOut, 0.75);
      const centerX = this.scratchSlideOut.x;
      const centerZ = this.scratchSlideOut.z;
      const latDist = this.isPortrait ? 7.4 : 6.6;
      goalPosX = centerX - this.camRightX * latDist - this.camForwardX * 3.0;
      goalPosY = this.isPortrait ? 6.2 : 5.1;
      goalPosZ = centerZ - this.camRightZ * latDist - this.camForwardZ * 3.0;
      goalLookX = centerX;
      goalLookY = 0.92;
      goalLookZ = centerZ;
    }
    if (this.finisherZoomTimer > 0) this.finisherZoomTimer = Math.max(0, this.finisherZoomTimer - dt);

    if (this.finisherZoomTimer > 0 && st.matchStatus === 'active') {
      const midX = THREE.MathUtils.lerp(me.posX, rival.posX, 0.5);
      const midZ = THREE.MathUtils.lerp(me.posZ, rival.posZ, 0.5);
      const zoomFrac = Math.sin(Math.min(1, this.finisherZoomTimer / 0.58) * Math.PI);
      const zBack = THREE.MathUtils.lerp(backDist, Math.max(4.4, backDist * 0.72), zoomFrac);
      goalPosX = midX - this.camForwardX * zBack + this.camRightX * 0.35;
      goalPosY = THREE.MathUtils.lerp(camHeight, Math.max(3.6, camHeight * 0.68), zoomFrac);
      goalPosZ = midZ - this.camForwardZ * zBack + this.camRightZ * 0.35;
      goalLookX = midX;
      goalLookY = 0.92;
      goalLookZ = midZ;
    } else if (this.camZoomTimer > 0) {
      const focus =
        this.camZoomSide === 'me'
          ? me
          : this.camZoomSide === 'rival'
          ? rival
          : me;
      const zBack = backDist - (isWide ? 0.5 : 0.65);
      goalPosX =
        (isWide ? me.posX * 0.65 : me.posX) -
        this.camForwardX * zBack +
        this.camRightX * shoulderOffset;
      goalPosY = camHeight - 0.35;
      goalPosZ =
        (isWide ? me.posZ * 0.65 : me.posZ) -
        this.camForwardZ * zBack +
        this.camRightZ * shoulderOffset;
      goalLookX = THREE.MathUtils.lerp(goalLookX, focus.posX, 0.35);
      goalLookZ = THREE.MathUtils.lerp(goalLookZ, focus.posZ, 0.35);
    }

    if (this.camMicroShiftTimer > 0) {
      const shift =
        this.camMicroShiftDir *
        Math.sin((this.camMicroShiftTimer / 0.35) * Math.PI) *
        0.45;
      goalPosX += this.camRightX * shift;
      goalPosZ += this.camRightZ * shift;
    }

    this.camTargetPos.set(goalPosX, goalPosY, goalPosZ);
    this.camTargetLook.set(goalLookX, goalLookY, goalLookZ);

    const posDamp = 7.0 * camSens;
    const lookDamp = 8.2 * camSens;
    this.camCurrentPos.x = THREE.MathUtils.damp(this.camCurrentPos.x, this.camTargetPos.x, posDamp, dt);
    this.camCurrentPos.y = THREE.MathUtils.damp(this.camCurrentPos.y, this.camTargetPos.y, posDamp, dt);
    this.camCurrentPos.z = THREE.MathUtils.damp(this.camCurrentPos.z, this.camTargetPos.z, posDamp, dt);

    this.camCurrentLook.x = THREE.MathUtils.damp(this.camCurrentLook.x, this.camTargetLook.x, lookDamp, dt);
    this.camCurrentLook.y = THREE.MathUtils.damp(this.camCurrentLook.y, this.camTargetLook.y, lookDamp, dt);
    this.camCurrentLook.z = THREE.MathUtils.damp(this.camCurrentLook.z, this.camTargetLook.z, lookDamp, dt);

    _scratchV3A.copy(this.camCurrentPos);
    if (this.camShakeTimer > 0) {
      const s = this.camShakeStrength * (this.camShakeTimer / 0.42);
      _scratchV3A.x += (Math.random() - 0.5) * s * 1.8;
      _scratchV3A.y += (Math.random() - 0.5) * s * 1.2;
    } else if (me.chargingKi && st.matchStatus === 'active' && !st.clashActive) {
      // Subtle controlled tension vibration while charging energy
      _scratchV3A.x += Math.sin(this.animTime * 46) * 0.032;
      _scratchV3A.y += Math.cos(this.animTime * 52) * 0.024;
    }

    const baseFov = this.computeResponsiveFov(this.camera.aspect || 1);
    const targetFovOffset =
      me.chargingKi && st.matchStatus === 'active' && !st.clashActive
        ? -2.8
        : this.kiFullFlashTimer > 0
        ? -4.0 * (this.kiFullFlashTimer / 0.44)
        : 0;
    this.chargeFovOffset = THREE.MathUtils.damp(this.chargeFovOffset, targetFovOffset, 6.5, dt);
    const desiredFov = baseFov + this.chargeFovOffset;
    if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
      this.camera.fov = desiredFov;
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(_scratchV3A);
    this.camera.up.copy(_upAxis);
    this.camera.lookAt(_scratchV3B.copy(this.camCurrentLook));
    this.camera.updateMatrixWorld();

    // Update optional Practice diagnostic vectors (forward, lookAt, muzzleAnchor)
    if (this.debugVectorsEnabled && this.debugVectorsGroup.visible) {
      const updateDebugPair = (
        f: FighterRuntimeState,
        other: FighterRuntimeState,
        fwdLine: THREE.Line | null,
        lookLine: THREE.Line | null,
        muzzleMesh: THREE.Mesh | null
      ) => {
        if (!fwdLine || !lookLine || !muzzleMesh) return;
        const fx = Math.sin(f.yaw);
        const fz = Math.cos(f.yaw);
        const fPos = fwdLine.geometry.getAttribute('position') as THREE.BufferAttribute;
        fPos.setXYZ(0, f.posX, 0.88, f.posZ);
        fPos.setXYZ(1, f.posX + fx * 1.45, 0.88, f.posZ + fz * 1.45);
        fPos.needsUpdate = true;

        const lPos = lookLine.geometry.getAttribute('position') as THREE.BufferAttribute;
        lPos.setXYZ(0, f.posX, 0.92, f.posZ);
        lPos.setXYZ(1, other.posX, 0.92, other.posZ);
        lPos.needsUpdate = true;

        muzzleMesh.position.set(f.posX + fx * 0.66, 0.88, f.posZ + fz * 0.66);
      };
      updateDebugPair(
        this.meState,
        this.rivalState,
        this.debugMeForwardLine,
        this.debugMeLookLine,
        this.debugMeMuzzleMesh
      );
      updateDebugPair(
        this.rivalState,
        this.meState,
        this.debugRivalForwardLine,
        this.debugRivalLookLine,
        this.debugRivalMuzzleMesh
      );
    }
  }

  private emitHudTelemetry(dt: number, elapsedSec: number): void {
    if (!this.onTelemetry) return;
    this.telemetryCooldown -= dt;
    if (this.telemetryCooldown > 0) return;
    this.telemetryCooldown = 0.1;

    let openHolesCount = 0;
    let crackingCount = 0;
    for (let i = 0; i < this.floorTiles.length; i += 1) {
      const s = this.floorTiles[i].status;
      if (s === 'broken') openHolesCount += 1;
      else if (s === 'cracking' || s === 'breaking') crackingCount += 1;
    }

    const r = this.rivalState;
    const m = this.meState;
    const distanceM = Number(Math.hypot(r.posX - m.posX, r.posZ - m.posZ).toFixed(1));

    _scratchProj.set(r.posX, 1.0, r.posZ).project(this.camera);
    const behindCam = _scratchProj.z > 1;
    let ndcX = _scratchProj.x;
    let ndcY = _scratchProj.y;
    if (behindCam) {
      ndcX = -ndcX;
      ndcY = -ndcY;
    }

    const lateralOrOffscreen =
      this.syncState.matchStatus === 'active' &&
      (behindCam || Math.abs(ndcX) > 0.74 || Math.abs(ndcY) > 0.82);

    const screenDx = ndcX;
    const screenDy = -ndcY;
    const angleDeg = Math.round((Math.atan2(screenDy, screenDx) * 180) / Math.PI);
    const edgeX = Math.round(
      THREE.MathUtils.clamp(50 + ndcX * 45, 7, 93)
    );
    const edgeY = Math.round(
      THREE.MathUtils.clamp(50 - ndcY * 32, 18, 72)
    );

    this.onTelemetry({
      elapsedSec: Math.floor(elapsedSec),
      floorPhase: elapsedSec >= FLOOR_BREAK_START_SEC ? 'breaking' : 'clean',
      secondsToFloorBreak: Math.max(0, Math.ceil(FLOOR_BREAK_START_SEC - elapsedSec)),
      openHolesCount,
      crackingCount,
      standingOnCrackingTile: this.isStandingOnCrackingTile(m.posX, m.posZ),
      isFalling: m.falling,
      rivalIndicator: {
        active: lateralOrOffscreen,
        edgeX,
        edgeY,
        angleDeg,
        distanceM,
      },
      rivalChargingKi: Boolean(r.chargingKi),
      rivalDashing: Boolean(r.dashTimer > 0.02 || r.netDashing),
      perfSavingsActive: this.autoPerfSavings,
    });
  }

  private syncViewportSize(retryCount = 0): void {
    if (this.disposed) return;
    if (this.resizeRetryRafId) {
      cancelAnimationFrame(this.resizeRetryRafId);
      this.resizeRetryRafId = 0;
    }
    const glCtx = this.renderer.getContext();
    if (glCtx && typeof glCtx.isContextLost === 'function' && glCtx.isContextLost()) {
      return;
    }

    const iw = window.innerWidth || 0;
    const ih = window.innerHeight || 0;
    const rect = this.mountEl.getBoundingClientRect();
    const rawW = rect.width >= 2 ? rect.width : this.mountEl.clientWidth >= 2 ? this.mountEl.clientWidth : iw;
    const rawH = rect.height >= 2 ? rect.height : this.mountEl.clientHeight >= 2 ? this.mountEl.clientHeight : ih;

    if (iw === 0 || ih === 0 || rawW < 2 || rawH < 2) {
      if (retryCount < 24) {
        this.resizeRetryRafId = requestAnimationFrame(() =>
          this.syncViewportSize(retryCount + 1)
        );
      }
      return;
    }

    const w = Math.max(2, Math.round(rawW));
    const h = Math.max(2, Math.round(rawH));
    const aspect = w / h;
    this.isPortrait = aspect < 1;

    const dpr =
      this.isSoftwareGl || this.highPerformance || this.autoPerfSavings
        ? 1
        : Math.min(window.devicePixelRatio || 1, 1.75);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);

    // Guarantee canvas remains visible and above background after screen rotation
    const canvasStyle = this.renderer.domElement.style;
    canvasStyle.position = 'absolute';
    canvasStyle.inset = '0';
    canvasStyle.display = 'block';
    canvasStyle.opacity = '1';
    canvasStyle.visibility = 'visible';
    canvasStyle.width = '100%';
    canvasStyle.height = '100%';

    this.camera.aspect = aspect;
    this.camera.fov = this.computeResponsiveFov(aspect);
    this.camera.updateProjectionMatrix();
    try {
      this.renderer.render(this.scene, this.camera);
    } catch (err) {
      if (!this.reportedRenderError) {
        this.reportedRenderError = true;
        this.onRenderError?.(
          'sync_viewport_render',
          err instanceof Error ? err.message : String(err)
        );
      }
    }
  }

  private setupResizeObserver(): void {
    const onResize = () => {
      this.syncViewportSize(0);
    };
    const onOrientationChange = () => {
      this.syncViewportSize(0);
      this.resizeRetryRafId = requestAnimationFrame(() => this.syncViewportSize(1));
    };

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(onResize);
      this.resizeObserver.observe(this.mountEl);
    }
    this.windowResizeHandler = onResize;
    this.orientationChangeHandler = onOrientationChange;
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onOrientationChange, { passive: true });
    if (window.visualViewport) {
      this.viewportResizeHandler = onResize;
      window.visualViewport.addEventListener('resize', onResize, { passive: true });
    }
    // Initial sync right after mount to eliminate blank first frame on rotated viewports
    this.syncViewportSize(0);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      window.clearTimeout(this.rafId);
      this.rafId = 0;
    }
    if (this.resizeRetryRafId) {
      cancelAnimationFrame(this.resizeRetryRafId);
      this.resizeRetryRafId = 0;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.windowResizeHandler) {
      window.removeEventListener('resize', this.windowResizeHandler);
      this.windowResizeHandler = null;
    }
    if (this.orientationChangeHandler) {
      window.removeEventListener('orientationchange', this.orientationChangeHandler);
      this.orientationChangeHandler = null;
    }
    if (this.viewportResizeHandler && window.visualViewport) {
      window.visualViewport.removeEventListener('resize', this.viewportResizeHandler);
      this.viewportResizeHandler = null;
    }
    if (this.contextLostHandler) {
      this.renderer.domElement.removeEventListener(
        'webglcontextlost',
        this.contextLostHandler
      );
      this.contextLostHandler = null;
    }
    if (this.contextRestoredHandler) {
      this.renderer.domElement.removeEventListener(
        'webglcontextrestored',
        this.contextRestoredHandler
      );
      this.contextRestoredHandler = null;
    }

    this.clearActiveCombatVfx();
    this.floorTiles = [];
    this.debrisPool = [];
    this.ambientFloaters = [];
    this.kiParticles = [];
    this.hitSparks = [];
    this.meteorPool = [];
    this.scorchDecalPool = [];
    this.clashRiftBolts = [];
    this.clashMeSpiralRings = [];
    this.clashRivalSpiralRings = [];
    this.barrageBolts = [];
    this.skidDustPool = [];
    this.debugMeForwardLine = null;
    this.debugMeLookLine = null;
    this.debugMeMuzzleMesh = null;
    this.debugRivalForwardLine = null;
    this.debugRivalLookLine = null;
    this.debugRivalMuzzleMesh = null;

    if (this.skyBackdropTex) {
      this.skyBackdropTex.dispose();
      this.skyBackdropTex = null;
    }

    disposeSemiChibiGroup3D(this.scene);
    this.scene.environment = null;

    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }

    this.renderer.renderLists?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.mountEl) {
      this.mountEl.removeChild(this.renderer.domElement);
    }
  }
}
