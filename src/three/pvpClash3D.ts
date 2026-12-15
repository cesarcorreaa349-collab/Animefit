import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { MiniPetDef } from '../data/petsCatalog';
import type { ChibiVisualProfile } from '../data/roomVisualCatalog';
import type { AnimeAccessoryDef, PvpRealtimePose } from '../types/animefit';
import {
  animateSemiChibiPetRig3D,
  animateSemiChibiRig3D,
  buildSemiChibiPetRig3D,
  buildSemiChibiRig3D,
  createSculptedBladeGeo,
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
  type SemiChibiPetRig3D,
  type SemiChibiRig3D,
} from './semiChibiAnime3D';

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
  equippedAccessories?: AnimeAccessoryDef[];
  hpPct: number;
  auraPct: number;
  guarding: boolean;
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
  equippedPet: MiniPetDef | null;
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
}

export interface PvpClash3DInitConfig {
  mountEl: HTMLDivElement;
  arenaId: PvpArenaThemeId;
  initialState: PvpClashSyncState;
  highPerformance?: boolean;
  onMeteorImpact?: (
    variant: 'normal' | 'critical',
    hitPlayer: boolean,
    dodgedClose: boolean
  ) => void;
  onVoidFall?: () => void;
  onTelemetry?: (telemetry: Pvp3DHudTelemetry) => void;
  onWebGlFallback?: () => void;
}

type AttackVfxStyle = 'beam' | 'orb' | 'slash' | 'rush';

function classifyAttackVfxStyle(
  skillName: string | undefined,
  kind: PvpClashActionTrigger['kind']
): AttackVfxStyle {
  const s = (skillName || '').toLowerCase();
  if (/genkidama|biju|spirit|rasengan|esfera|bomba|orb|nova|sol|planeta/.test(s)) {
    return 'orb';
  }
  if (/getsuga|corte|espada|filo|slash|santoryu|bankai|katana|blade|tajo|hoja/.test(s)) {
    return 'slash';
  }
  if (
    kind === 'strike' &&
    !/rafaga|ráfaga|onda|rayo|kame|beam|disparo|balas|flecha/.test(s)
  ) {
    return 'rush';
  }
  if (/smash|detroit|gomu|ora|muda|puño|golpe|patada|combo|impact|blitz/.test(s)) {
    return 'rush';
  }
  return 'beam';
}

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

// Clean Destructible 7x7 Tile Arena Grid + Clear Raised Outer Perimeter Curb
const TILE_COLS = 7;
const TILE_ROWS = 7;
const TILE_W = 1.68;
const TILE_D = 1.78;
const TILE_GAP = 0.045;
const PLAY_WIDTH = TILE_COLS * TILE_W; // 11.76
const PLAY_DEPTH = TILE_ROWS * TILE_D; // 12.46
const PLAY_HALF_X = PLAY_WIDTH * 0.5; // 5.88
const PLAY_HALF_Z = PLAY_DEPTH * 0.5; // 6.23
const BORDER_THICKNESS = 0.54;
const ARENA_OUTER_HALF_X = PLAY_HALF_X + BORDER_THICKNESS;
const FIGHTER_RADIUS = 0.44;
const RIG_VISUAL_SCALE = 0.86;

// Fair void-hole inset margin so stepping slightly near stone edges never causes unfair falls
const HOLE_SAFE_INSET = 0.27;
const FLOOR_BREAK_START_SEC = 60;
const MAX_OPEN_HOLES = 12;

// Depth spawn positions: Me on near side (+Z) facing -Z, Rival on far side (-Z) facing +Z
const ME_HOME_X = 0.0;
const ME_HOME_Z = 4.45;
const RIVAL_HOME_X = 0.0;
const RIVAL_HOME_Z = -4.45;
const PET_OFFSET_X = -1.35;
const PET_OFFSET_Z = 0.72;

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
  const maxX = PLAY_HALF_X - FIGHTER_RADIUS - 0.04;
  const maxZ = PLAY_HALF_Z - FIGHTER_RADIUS - 0.04;
  out.x = THREE.MathUtils.clamp(rawX, -maxX, maxX);
  out.z = THREE.MathUtils.clamp(rawZ, -maxZ, maxZ);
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
  attackKind: 'strike' | 'special' | 'ultimate';
  attackTier: 0 | 1 | 2 | 3;
  overheadOrbTimer: number;
  isGenkidama: boolean;
  hitTimer: number;
  staggerTimer: number;
  guardFlashTimer: number;
  evoTimer: number;
  evoColor: string;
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
  private contextLostHandler: ((ev: Event) => void) | null = null;
  private isPortrait = false;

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

  // Breakable 7x7 tile floor state (begins cracking after 60s)
  private floorTiles: FloorTileRuntime[] = [];
  private floorBreakOrder: number[] = [];
  private floorBreakCursor = 0;
  private nextFloorBreakAtSec = FLOOR_BREAK_START_SEC;
  private matchStartMs: number;
  private floorSeed: number;
  private debrisPool: DebrisSlot[] = [];

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private clashPointLight: THREE.PointLight;

  private meState: FighterRuntimeState;
  private rivalState: FighterRuntimeState;
  private petRig: SemiChibiPetRig3D | null = null;
  private equippedPetId: string | null = null;
  private petPulseTimer = 0;
  private petPosX = ME_HOME_X + PET_OFFSET_X;
  private petPosZ = ME_HOME_Z + PET_OFFSET_Z;

  // Player real-time input state
  private moveInputX = 0;
  private moveInputY = 0;
  private dashGlowRing: THREE.Mesh;
  private dashGlowMat: THREE.MeshBasicMaterial;

  // Ki Charge Aura Pillar + Pooled Rising Particles
  private kiPillarGroup = new THREE.Group();
  private kiPillarMesh: THREE.Mesh;
  private kiPillarMat: THREE.MeshBasicMaterial;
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

  // Pooled Sky Meteorites (dodgeable sky hazards, strict max cap)
  private meteorPool: MeteorPoolSlot[] = [];
  private meteorSpawnCooldown = 2.4;
  private meteorRng: () => number;
  private meteorTickCounter = 0;
  private onMeteorImpact?: (
    variant: 'normal' | 'critical',
    hitPlayer: boolean,
    dodgedClose: boolean
  ) => void;
  private onVoidFall?: () => void;
  private onTelemetry?: (telemetry: Pvp3DHudTelemetry) => void;
  private telemetryCooldown = 0;

  // Wide Smooth Rear Camera Rig
  private camTargetPos = new THREE.Vector3(0.62, 4.1, ME_HOME_Z + 5.75);
  private camCurrentPos = new THREE.Vector3(0.62, 4.1, ME_HOME_Z + 5.75);
  private camTargetLook = new THREE.Vector3(0, 0.96, -0.2);
  private camCurrentLook = new THREE.Vector3(0, 0.96, -0.2);
  private camForwardX = 0;
  private camForwardZ = -1;
  private camRightX = 1;
  private camRightZ = 0;
  private camZoomTimer = 0;
  private camZoomSide: 'me' | 'rival' | 'center' = 'center';
  private camShakeTimer = 0;
  private camShakeStrength = 0;
  private camMicroShiftTimer = 0;
  private camMicroShiftDir = 1;

  private syncState: PvpClashSyncState;
  private scratchSlideOut = { x: 0, z: 0 };

  constructor(config: PvpClash3DInitConfig) {
    this.mountEl = config.mountEl;
    this.arenaTheme =
      PVP_ARENA_THEMES[config.arenaId] || PVP_ARENA_THEMES.martial_arena;
    this.syncState = config.initialState;
    this.onMeteorImpact = config.onMeteorImpact;
    this.onVoidFall = config.onVoidFall;
    this.onTelemetry = config.onTelemetry;
    this.matchStartMs = config.initialState.startedAt || Date.now();
    this.floorSeed = config.initialState.floorSeed || 20261213;
    this.meteorRng = createSeededRng(this.floorSeed ^ 0x9e3779b9);
    this.highPerformance = Boolean(config.highPerformance);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !this.highPerformance,
        powerPreference: 'high-performance',
        alpha: false,
        preserveDrawingBuffer: true,
      });
    } catch {
      config.onWebGlFallback?.();
      throw new Error('WebGL unavailable');
    }

    this.renderer = renderer;
    this.isSoftwareGl = isSoftwareRenderer(renderer);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      this.isSoftwareGl || this.highPerformance
        ? 1
        : Math.min(window.devicePixelRatio || 1, 2)
    );
    const enableShadows = !this.isSoftwareGl && !this.highPerformance;
    renderer.shadowMap.enabled = enableShadows;
    renderer.shadowMap.autoUpdate = enableShadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    this.mountEl.appendChild(renderer.domElement);

    this.contextLostHandler = (ev: Event) => {
      ev.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', this.contextLostHandler);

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

    const w = Math.max(1, this.mountEl.clientWidth || 640);
    const h = Math.max(1, this.mountEl.clientHeight || 360);
    const aspect = w / h;
    this.isPortrait = aspect < 1;
    renderer.setSize(w, h, false);

    const initialFov = this.computeResponsiveFov(aspect);
    this.camera = new THREE.PerspectiveCamera(initialFov, aspect, 0.1, 140);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);

    this.hemiLight = new THREE.HemisphereLight(
      this.arenaTheme.hemiSky,
      this.arenaTheme.hemiGround,
      1.15
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(this.arenaTheme.keyLightColor, 2.05);
    this.keyLight.position.set(5.5, 12.5, 8.0);
    this.keyLight.castShadow = enableShadows;
    if (!this.isSoftwareGl) {
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.left = -9.5;
      this.keyLight.shadow.camera.right = 9.5;
      this.keyLight.shadow.camera.top = 9.5;
      this.keyLight.shadow.camera.bottom = -9.5;
      this.keyLight.shadow.camera.near = 1;
      this.keyLight.shadow.camera.far = 32;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(this.arenaTheme.rimLightColor, 1.32);
    this.rimLight.position.set(-6.5, 6.5, -8.5);
    this.scene.add(this.rimLight);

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

    // Build Semi-Chibi Anime Fighter Rigs (depth alignment: Me at +Z facing -Z, Rival at -Z facing +Z)
    this.meState = this.initFighterState('me', config.initialState.me, ME_HOME_X, ME_HOME_Z, Math.PI);
    this.rivalState = this.initFighterState('rival', config.initialState.rival, RIVAL_HOME_X, RIVAL_HOME_Z, 0);

    this.syncEquippedPet(config.initialState.equippedPet);

    // Dash Burst Ring
    this.dashGlowMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.dashGlowRing = new THREE.Mesh(
      createSculptedRingGeo(0.72, 0.14, 24, 0.35),
      this.dashGlowMat
    );
    this.dashGlowRing.visible = false;
    this.scene.add(this.dashGlowRing);

    // Ki Charge Aura Pillar + Pooled Rising Shards
    this.kiPillarMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.kiPillarMesh = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: 0, rx: 0.94, rz: 0.94 },
          { y: 1.4, rx: 0.78, rz: 0.78 },
          { y: 2.8, rx: 0.56, rz: 0.56 },
        ],
        18
      ),
      this.kiPillarMat
    );
    this.kiPillarGroup.add(this.kiPillarMesh);

    this.kiBaseRingMat = new THREE.MeshBasicMaterial({
      map: getRadialGlowDataTexture('ring'),
      color: '#FACC15',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.kiBaseRingMesh = new THREE.Mesh(
      createSculptedDiscPlateGeo(1.38, 1.38, 0.015, 22),
      this.kiBaseRingMat
    );
    this.kiBaseRingMesh.position.y = 0.05;
    this.kiPillarGroup.add(this.kiBaseRingMesh);
    this.kiPillarGroup.visible = false;
    this.scene.add(this.kiPillarGroup);

    const shardGeo = createSculptedSpireGeo(0.055, 0.055, 0.32, 5, 0);
    for (let i = 0; i < 16; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#FACC15' : '#FFFFFF',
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
        radius: 0.42 + (i % 4) * 0.16,
        speed: 1.45 + (i % 3) * 0.35,
      });
    }

    // Ground Player Beacon + Soft Rival Direction Focus Chevron
    this.turnOuterMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.turnOuterMesh = new THREE.Mesh(
      createSculptedRingGeo(0.76, 0.055, 28, 0.35),
      this.turnOuterMat
    );
    this.turnOuterMesh.position.y = 0.04;
    this.turnRingGroup.add(this.turnOuterMesh);

    this.turnInnerMat = new THREE.MeshBasicMaterial({
      map: getRadialGlowDataTexture('ring'),
      color: '#FACC15',
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.turnInnerMesh = new THREE.Mesh(
      createSculptedDiscPlateGeo(0.98, 0.98, 0.012, 20),
      this.turnInnerMat
    );
    this.turnInnerMesh.position.y = 0.032;
    this.turnRingGroup.add(this.turnInnerMesh);

    this.focusChevronMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.focusChevronMesh = new THREE.Mesh(createChevronGeo(), this.focusChevronMat);
    this.focusChevronMesh.position.set(0, 0.055, 1.05);
    this.turnRingGroup.add(this.focusChevronMesh);
    this.scene.add(this.turnRingGroup);

    // Pooled Hit Sparks (meteor / impact reaction)
    const sparkGeo = createSculptedSpireGeo(0.06, 0.06, 0.24, 5, 0);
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
      const spd = 2.6 + (i % 3) * 1.1;
      this.hitSparksGroup.add(mesh);
      this.hitSparks.push({
        mesh,
        mat,
        vx: Math.cos(ang) * spd,
        vy: 1.8 + (i % 4) * 0.65,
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
          { y: -0.5, rx: 0.16, rz: 0.16 },
          { y: 0, rx: 0.26, rz: 0.26 },
          { y: 0.5, rx: 0.34, rz: 0.34 },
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
          { y: -0.5, rx: 0.08, rz: 0.08 },
          { y: 0.5, rx: 0.14, rz: 0.14 },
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
      createSculptedOrbGeo(0.42, 0.42, 0.42, 16, 12),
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
      createSculptedRingGeo(0.56, 0.055, 18, 0.8),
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
      createSculptedCrescentGeo(0.95, 0.08),
      this.slashWaveMat
    );
    this.slashWaveMesh.visible = false;
    this.beamGroup.add(this.slashWaveMesh);

    this.beamGroup.visible = false;
    this.scene.add(this.beamGroup);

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
          { y: -0.5, rx: 0.18, rz: 0.18 },
          { y: 0, rx: 0.28, rz: 0.28 },
          { y: 0.5, rx: 0.36, rz: 0.36 },
        ],
        14
      ),
      this.clashMeBeamMat
    );
    this.clashMeCore = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.5, rx: 0.09, rz: 0.09 },
          { y: 0.5, rx: 0.16, rz: 0.16 },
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
          { y: -0.5, rx: 0.18, rz: 0.18 },
          { y: 0, rx: 0.28, rz: 0.28 },
          { y: 0.5, rx: 0.36, rz: 0.36 },
        ],
        14
      ),
      this.clashRivalBeamMat
    );
    this.clashRivalCore = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.5, rx: 0.09, rz: 0.09 },
          { y: 0.5, rx: 0.16, rz: 0.16 },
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
      createSculptedOrbGeo(0.72, 0.72, 0.72, 18, 12),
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
      createSculptedRingGeo(1.05, 0.07, 22, 0.65),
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
      createSculptedRingGeo(1.32, 0.055, 22, 0.65),
      this.clashRingBMat
    );
    this.clashGroup.add(this.clashRingB);

    // 3D Ground Dimensional Crack / Fissure + Lightning Arcs (matches reference image)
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
      createSculptedSlabGeo(2.8, 0.025, 0.36, 0.01, 0.04),
      obsidianCrackMat
    );
    riftSlabA.rotation.y = 0.42;
    this.clashRiftGroup.add(riftSlabA);

    const riftSlabB = new THREE.Mesh(
      createSculptedSlabGeo(2.35, 0.025, 0.28, 0.01, 0.04),
      obsidianCrackMat
    );
    riftSlabB.rotation.y = -0.68;
    this.clashRiftGroup.add(riftSlabB);

    const riftShockRing = new THREE.Mesh(
      createSculptedRingGeo(1.85, 0.065, 24, 0.35),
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
      createSculptedDiscPlateGeo(1.15, 1.15, 0.016, 18),
      this.clashRiftCoreMat
    );
    riftGlowPlate.position.y = 0.015;
    this.clashRiftGroup.add(riftGlowPlate);

    const boltGeo = createSculptedBoltGeo(1.85, 0.14);
    for (let i = 0; i < 6; i += 1) {
      const boltMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#7DD3FC' : '#F472B6',
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const boltMesh = new THREE.Mesh(boltGeo, boltMat);
      boltMesh.position.y = 0.72;
      this.clashGroup.add(boltMesh);
      this.clashRiftBolts.push({
        mesh: boltMesh,
        mat: boltMat,
        baseAngle: (i / 6) * Math.PI * 2,
        radius: 0.85 + (i % 2) * 0.42,
      });
    }

    this.clashRiftGroup.position.y = 0.032;
    this.clashGroup.add(this.clashRiftGroup);
    this.clashGroup.visible = false;
    this.scene.add(this.clashGroup);

    // Evolution Pillar & Shockwaves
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
          { y: 0, rx: 1.15, rz: 1.15 },
          { y: 3.6, rx: 0.98, rz: 0.98 },
          { y: 7.2, rx: 0.82, rz: 0.82 },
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
      createSculptedRingGeo(0.95, 0.16, 24, 0.35),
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
      createSculptedRingGeo(1.05, 0.065, 22, 0.6),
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
      createSculptedRingGeo(0.88, 0.14, 24, 0.35),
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
    if (aspect < 1) {
      return THREE.MathUtils.clamp(50 / Math.pow(Math.max(0.42, aspect), 0.36), 50, 66);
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
      attackKind: 'strike',
      attackTier: 0,
      overheadOrbTimer: 0,
      isGenkidama: false,
      hitTimer: 0,
      staggerTimer: 0,
      guardFlashTimer: 0,
      evoTimer: 0,
      evoColor: spec.auraColor,
    };
  }

  private attachShieldToRig(rig: SemiChibiRig3D, auraColor: string): void {
    const domeMat = new THREE.MeshBasicMaterial({
      color: auraColor || '#A855F7',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(
      createSculptedOrbGeo(0.76, 1.05, 0.76, 14, 10),
      domeMat
    );
    dome.position.y = 0.95;
    dome.visible = false;
    rig.root.add(dome);

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(
      createSculptedRingGeo(0.86, 0.036, 20, 0.5),
      ringMat
    );
    ring.position.y = 0.95;
    ring.visible = false;
    rig.root.add(ring);

    rig.root.userData.pvpShieldDome = dome;
    rig.root.userData.pvpShieldDomeMat = domeMat;
    rig.root.userData.pvpShieldRing = ring;
    rig.root.userData.pvpShieldRingMat = ringMat;
  }

  private syncEquippedPet(pet: MiniPetDef | null): void {
    const nextId = pet ? pet.id : null;
    if (this.equippedPetId === nextId) return;
    if (this.petRig) {
      this.scene.remove(this.petRig.root);
      disposeSemiChibiGroup3D(this.petRig.root);
      this.petRig = null;
    }
    this.equippedPetId = nextId;
    if (pet) {
      const rig = buildSemiChibiPetRig3D(pet);
      rig.root.scale.setScalar(0.85);
      rig.root.position.set(this.petPosX, 0, this.petPosZ);
      this.scene.add(rig.root);
      this.petRig = rig;
    }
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

    // Center Tournament Medallion Rings (matches visual landmark in reference screenshot)
    const outerMedallionRing = new THREE.Mesh(
      createSculptedRingGeo(1.92, 0.045, 28, 0.3),
      new THREE.MeshBasicMaterial({
        color: '#E62129',
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    outerMedallionRing.position.y = 0.012;
    this.centerMedallionGroup.add(outerMedallionRing);

    const innerMedallionRing = new THREE.Mesh(
      createSculptedRingGeo(1.18, 0.036, 24, 0.3),
      new THREE.MeshBasicMaterial({
        color: theme.trimAccent,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      })
    );
    innerMedallionRing.position.y = 0.014;
    this.centerMedallionGroup.add(innerMedallionRing);

    const centerLine = new THREE.Mesh(
      createSculptedSlabGeo(PLAY_WIDTH - 0.5, 0.01, 0.06, 0.002, 0.01),
      new THREE.MeshBasicMaterial({
        color: theme.trimAccent,
        transparent: true,
        opacity: 0.35,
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
    this.keyLight.color.set(theme.keyLightColor);
    this.rimLight.color.set(theme.rimLightColor);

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

    // Raised outer border curb around the 7x7 tile arena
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

    // Outer perimeter luminous boundary rail strips on top of the curb
    const hTrimGeo = createSculptedSlabGeo(PLAY_WIDTH + 0.16, 0.075, 0.14, 0.015, 0.03);
    const vTrimGeo = createSculptedSlabGeo(0.14, 0.075, PLAY_DEPTH + 0.16, 0.015, 0.03);
    const nTrim = new THREE.Mesh(hTrimGeo, trimMat);
    nTrim.position.set(0, 0.14, -(PLAY_HALF_Z + 0.08));
    this.arenaGroup.add(nTrim);
    const sTrim = new THREE.Mesh(hTrimGeo, trimMat);
    sTrim.position.set(0, 0.14, PLAY_HALF_Z + 0.08);
    this.arenaGroup.add(sTrim);
    const wTrim = new THREE.Mesh(vTrimGeo, trimMat);
    wTrim.position.set(-(PLAY_HALF_X + 0.08), 0.14, 0);
    this.arenaGroup.add(wTrim);
    const eTrim = new THREE.Mesh(vTrimGeo, trimMat);
    eTrim.position.set(PLAY_HALF_X + 0.08, 0.14, 0);
    this.arenaGroup.add(eTrim);

    // Corner sculpted pedestals & floating beacons marking outer boundaries
    const cornerBaseGeo = createSculptedLoftGeo(
      [
        { y: -0.31, rx: 0.44, rz: 0.44 },
        { y: 0.31, rx: 0.32, rz: 0.32 },
      ],
      8
    );
    const cornerOrbGeo = createSculptedSpireGeo(0.22, 0.22, 0.44, 6, 0);
    const corners: Array<[number, number]> = [
      [-PLAY_HALF_X - 0.18, -PLAY_HALF_Z - 0.18],
      [PLAY_HALF_X + 0.18, -PLAY_HALF_Z - 0.18],
      [-PLAY_HALF_X - 0.18, PLAY_HALF_Z + 0.18],
      [PLAY_HALF_X + 0.18, PLAY_HALF_Z + 0.18],
    ];
    for (let i = 0; i < corners.length; i += 1) {
      const [cx, cz] = corners[i];
      const pedestal = new THREE.Mesh(cornerBaseGeo, curbMat);
      pedestal.position.set(cx, 0.34, cz);
      pedestal.castShadow = !this.isSoftwareGl;
      this.arenaGroup.add(pedestal);

      const orb = new THREE.Mesh(cornerOrbGeo, trimMat);
      orb.position.set(cx, 0.72, cz);
      this.arenaGroup.add(orb);
      this.ambientFloaters.push({
        mesh: orb,
        baseY: 0.72,
        speed: 2.4,
        phase: i * 1.4,
        spin: 1.6,
      });
    }

    // Outdoor cel-shaded backdrop landmarks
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
        [-8.4, -8.8, 4.8],
        [8.4, -8.8, 4.8],
        [-4.6, -10.5, 5.6],
        [4.6, -10.5, 5.6],
      ];
      for (const [px, pz, ph] of pillarPositions) {
        const col = new THREE.Mesh(
          createSculptedLoftGeo(
            [
              { y: -ph * 0.5, rx: 0.52, rz: 0.52 },
              { y: ph * 0.5, rx: 0.42, rz: 0.42 },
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
              { y: -0.15, rx: 0.56, rz: 0.56 },
              { y: 0.15, rx: 0.72, rz: 0.72 },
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
        [-10.2, -3.1, -9.6, 1.5],
        [-3.5, -3.7, -11.4, 1.9],
        [3.6, -3.4, -11.0, 1.7],
        [10.4, -2.9, -9.4, 1.45],
        [-9.6, -3.4, 2.2, 1.3],
        [9.8, -3.3, 2.4, 1.3],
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
        createSculptedDiscPlateGeo(30, 30, 0.1, 24),
        lavaSeaMat
      );
      lavaGlowPlane.position.y = -4.8;
      this.arenaGroup.add(lavaGlowPlane);

      const spireGeo = createSculptedSpireGeo(1.1, 1.1, 4.8, 6, 0.14);
      const spireCoords: Array<[number, number, number, number]> = [
        [-8.8, -8.6, 1.25, 0.15],
        [-4.2, -10.6, 1.5, -0.1],
        [0.4, -11.3, 1.35, 0.08],
        [4.8, -10.3, 1.55, -0.14],
        [8.8, -8.4, 1.2, 0.18],
      ];
      for (const [sx, sz, ss, tilt] of spireCoords) {
        const sp = new THREE.Mesh(spireGeo, basaltMat);
        sp.position.set(sx, -3.1, sz);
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
        const dist = 7.8 + (i % 3) * 1.5;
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
        [-7.8, -8.2],
        [7.8, -8.2],
        [-3.9, -9.2],
        [3.9, -9.2],
      ];
      for (let i = 0; i < gatePosts.length; i += 1) {
        const [gx, gz] = gatePosts[i];
        const post = new THREE.Mesh(
          createSculptedLoftGeo(
            [
              { y: -2.2, rx: 0.44, rz: 0.44 },
              { y: 2.2, rx: 0.36, rz: 0.36 },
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
        [-8.8, 0.9, -8.2, 1.1],
        [-4.4, 2.1, -10.2, 0.95],
        [0.0, 2.6, -10.9, 1.2],
        [4.6, 1.8, -9.9, 0.9],
        [8.8, 0.8, -7.8, 1.15],
        [-8.4, -1.0, 2.8, 0.65],
        [8.4, -1.0, 2.8, 0.7],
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
  }

  public setArenaTheme(arenaId: PvpArenaThemeId): void {
    const next = PVP_ARENA_THEMES[arenaId];
    if (!next || next.id === this.arenaTheme.id) return;
    this.clearAllMeteorites();
    this.buildArenaEnvironment(next);
    this.buildBreakableFloorGrid(next);
  }

  public setHighPerformance(enabled: boolean): void {
    if (this.disposed || this.highPerformance === enabled) return;
    this.highPerformance = enabled;
    const enableShadows = !this.isSoftwareGl && !enabled;
    this.renderer.setPixelRatio(
      this.isSoftwareGl || enabled
        ? 1
        : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = enableShadows;
    this.renderer.shadowMap.autoUpdate = enableShadows;
    this.keyLight.castShadow = enableShadows;
    this.scene.environment = enabled ? null : (this.envRT?.texture || null);
    const w = Math.max(1, this.mountEl.clientWidth || 640);
    const h = Math.max(1, this.mountEl.clientHeight || 360);
    this.renderer.setSize(w, h, false);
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
    this.meState.dashTimer = 0.25;
    this.meState.holeGraceTimer = 0;
    this.dashGlowRing.visible = true;
    this.dashGlowRing.position.set(this.meState.posX, 0.08, this.meState.posZ);
    this.dashGlowMat.color.set('#38BDF8');
    this.dashGlowMat.opacity = 0.92;
  }

  public triggerLocalEsquiva(): void {
    if (
      this.syncState.matchStatus !== 'active' ||
      this.syncState.clashActive ||
      this.meState.falling
    ) {
      return;
    }
    // Agile evasive sidestep even mid-movement without locking joystick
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
    this.meState.esquivaTimer = 0.34;
    this.meState.guardFlashTimer = 0.72;
    this.meState.knockVelX = (dx / mag) * 6.2;
    this.meState.knockVelZ = (dz / mag) * 6.2;
    this.counterBurstSide = 'me';
    this.counterBurstTimer = 0.52;
    this.counterBurstMat.color.set('#A855F7');
    this.petPulseTimer = 0.4;
  }

  public applyRivalPose(pose: PvpRealtimePose): void {
    if (pose.username === this.meState.spec.username) return;
    this.rivalState.targetNetX = pose.x;
    this.rivalState.targetNetZ = pose.z;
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
    return {
      x: Number(this.meState.posX.toFixed(3)),
      z: Number(this.meState.posZ.toFixed(3)),
      yaw: Number(this.meState.yaw.toFixed(3)),
      moving: this.meState.moving,
      dashing: this.meState.dashTimer > 0 || this.meState.esquivaTimer > 0,
      chargingKi: this.meState.chargingKi,
      falling: this.meState.falling,
      fallY: Number(this.meState.posY.toFixed(3)),
    };
  }

  public syncStateSnapshot(next: PvpClashSyncState): void {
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
    this.syncEquippedPet(next.equippedPet);
    if (next.matchStatus === 'finished') {
      this.clearAllMeteorites();
    }
  }

  public triggerEvolution(
    side: 'me' | 'rival',
    nextSpec: PvpFighterVisualSpec,
    accentColor: string
  ): void {
    const target = side === 'me' ? this.meState : this.rivalState;
    const isPlayer = side === 'me';

    this.scene.remove(target.rig.root);
    disposeSemiChibiGroup3D(target.rig.root);
    const rebuilt = this.createFighterRig(nextSpec, isPlayer);
    rebuilt.root.position.set(target.posX, target.posY, target.posZ);
    this.attachShieldToRig(rebuilt, nextSpec.auraColor);
    this.scene.add(rebuilt.root);
    target.rig = rebuilt;
    target.shieldDome = rebuilt.root.userData.pvpShieldDome as THREE.Mesh;
    target.shieldDomeMat = rebuilt.root.userData.pvpShieldDomeMat as THREE.MeshBasicMaterial;
    target.shieldRing = rebuilt.root.userData.pvpShieldRing as THREE.Mesh;
    target.shieldRingMat = rebuilt.root.userData.pvpShieldRingMat as THREE.MeshBasicMaterial;
    target.spec = nextSpec;
    target.evoTimer = 1.25;
    target.evoColor = accentColor || nextSpec.auraColor || '#FACC15';

    this.evoGroup.position.set(target.posX, 0, target.posZ);
    this.evoGroup.visible = true;
    this.evoPillarMat.color.set(target.evoColor);
    this.evoHaloMat.color.set(target.evoColor);

    this.camZoomSide = side;
    this.camZoomTimer = 1.05;
    this.camShakeTimer = 0.42;
    this.camShakeStrength = 0.22;

    this.spawnMeteorite('critical');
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
      if (ev.actorSide === 'me') this.petPulseTimer = 0.45;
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

    const style = classifyAttackVfxStyle(ev.skillName, ev.kind);

    if (ev.kind === 'strike') {
      actor.attackKind = 'strike';
      actor.attackTier = 1;
      actor.attackTimer = 0.36;
      target.hitTimer = 0.34;
      target.staggerTimer = 0.2;
      if (ev.actorSide === 'me') this.petPulseTimer = 0.35;

      if (style === 'beam' || style === 'slash') {
        this.launchTechniqueProjectile(
          actor,
          target,
          style,
          0.34,
          ev.accentColor || actor.spec.auraColor || '#38BDF8'
        );
      } else {
        this.triggerHitSparks(
          target.posX,
          target.posZ,
          ev.accentColor || actor.spec.auraColor || '#FACC15'
        );
      }

      if (ev.blocked) {
        this.counterBurstSide = ev.targetSide;
        this.counterBurstTimer = 0.42;
        this.counterBurstMat.color.set('#FACC15');
        this.camMicroShiftTimer = 0.28;
        this.camMicroShiftDir = ev.targetSide === 'me' ? -1 : 1;
      }
      if (ev.crit) {
        this.camZoomSide = ev.targetSide;
        this.camZoomTimer = 0.45;
        this.camShakeTimer = 0.22;
        this.camShakeStrength = 0.14;
      }
      return;
    }

    if (
      ev.kind === 'special' ||
      ev.kind === 'ultimate' ||
      ev.kind === 'clash_win'
    ) {
      const isUlt = ev.kind === 'ultimate' || ev.kind === 'clash_win';
      actor.attackKind = isUlt ? 'ultimate' : 'special';
      actor.attackTier = isUlt ? 3 : 2;
      actor.attackTimer = isUlt ? 0.8 : 0.52;
      target.hitTimer = isUlt ? 0.62 : 0.42;
      target.staggerTimer = isUlt ? 0.4 : 0.26;
      if (ev.actorSide === 'me') this.petPulseTimer = 0.55;

      const isGenki = /genkidama|spirit|biju|planeta/i.test(ev.skillName || '');
      if (style === 'orb') {
        actor.overheadOrbTimer = isUlt ? 0.52 : 0.38;
        actor.isGenkidama = isGenki;
      }

      this.launchTechniqueProjectile(
        actor,
        target,
        style,
        isUlt ? 0.68 : 0.46,
        ev.accentColor || actor.spec.auraColor || '#38BDF8'
      );

      this.triggerHitSparks(
        target.posX,
        target.posZ,
        ev.accentColor || actor.spec.auraColor || '#FACC15'
      );

      if (ev.blocked) {
        this.counterBurstSide = ev.targetSide;
        this.counterBurstTimer = 0.48;
        this.counterBurstMat.color.set('#FACC15');
        this.camMicroShiftTimer = 0.32;
        this.camMicroShiftDir = ev.targetSide === 'me' ? -1 : 1;
      }
      if (isUlt || ev.crit) {
        this.camZoomSide = isUlt ? 'center' : ev.targetSide;
        this.camZoomTimer = isUlt ? 0.78 : 0.52;
        this.camShakeTimer = isUlt ? 0.38 : 0.24;
        this.camShakeStrength = isUlt ? 0.22 : 0.14;
      }
      if (isUlt) {
        this.spawnMeteorite('critical');
      }
    }
  }

  private launchTechniqueProjectile(
    actor: FighterRuntimeState,
    target: FighterRuntimeState,
    style: AttackVfxStyle,
    duration: number,
    colorHex: string
  ): void {
    this.beamStyle = style;
    this.beamDuration = duration;
    this.beamTimer = duration;
    this.beamFromX = actor.posX;
    this.beamFromZ = actor.posZ;
    this.beamToX = target.posX;
    this.beamToZ = target.posZ;
    this.beamMat.color.set(colorHex);
    this.beamHeadMat.color.set(style === 'orb' ? '#7DD3FC' : colorHex);
    this.slashWaveMat.color.set(colorHex);
    this.beamGroup.visible = true;
  }

  private triggerHitSparks(x: number, z: number, colorHex: string): void {
    this.hitSparksTimer = 0.52;
    this.hitSparksGroup.visible = true;
    this.hitSparksGroup.position.set(x, 0.9, z);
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
        x: THREE.MathUtils.clamp(best.x + (this.meteorRng() - 0.5) * 0.42, -PLAY_HALF_X + 0.85, PLAY_HALF_X - 0.85),
        z: THREE.MathUtils.clamp(best.z + (this.meteorRng() - 0.5) * 0.42, -PLAY_HALF_Z + 0.85, PLAY_HALF_Z - 0.85),
      };
    }

    const pick = intact[Math.floor(this.meteorRng() * intact.length)];
    return {
      x: THREE.MathUtils.clamp(pick.x + (this.meteorRng() - 0.5) * 0.5, -PLAY_HALF_X + 0.85, PLAY_HALF_X - 0.85),
      z: THREE.MathUtils.clamp(pick.z + (this.meteorRng() - 0.5) * 0.5, -PLAY_HALF_Z + 0.85, PLAY_HALF_Z - 0.85),
    };
  }

  private spawnMeteorite(forceVariant?: 'normal' | 'critical'): void {
    const elapsedSec = Math.max(0, (Date.now() - this.matchStartMs) / 1000);
    const activeCount = this.meteorPool.reduce(
      (acc, m) => (m.active ? acc + 1 : acc),
      0
    );
    const maxAllowed =
      this.highPerformance ? 2 : elapsedSec >= 45 || this.syncState.round >= 6 ? 3 : 2;
    if (activeCount >= maxAllowed) return;

    const slot = this.meteorPool.find((m) => !m.active);
    if (!slot) return;

    this.meteorTickCounter += 1;
    const targetPlayer = this.meteorTickCounter % 5 !== 0;
    const spot = this.pickIntactTileNear(targetPlayer);
    if (!spot) return;

    const st = this.syncState;
    const highIntensity =
      elapsedSec >= 45 ||
      st.clashActive ||
      st.round >= 6 ||
      st.me.hpPct <= 40 ||
      st.rival.hpPct <= 40;
    const variant: 'normal' | 'critical' =
      forceVariant ||
      (highIntensity && this.meteorRng() < 0.42 ? 'critical' : 'normal');

    const colorHex = variant === 'critical' ? '#E62129' : '#F59E0B';
    slot.active = true;
    slot.variant = variant;
    slot.x = spot.x;
    slot.z = spot.z;
    slot.phase = 'warn';
    slot.maxWarn = variant === 'critical' ? 1.05 : 1.25;
    slot.timer = slot.maxWarn;
    slot.impacted = false;

    const scaleBoost = variant === 'critical' ? 1.24 : 1.0;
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
    slot.boulder.position.set(0, 10.2, 0);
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
    const dt = Math.min(0.06, Math.max(0.001, (now - this.lastTickMs) / 1000));
    this.lastTickMs = now;
    this.animTime += dt;

    this.updateScene(dt);
    this.renderer.render(this.scene, this.camera);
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

    // 4. Allied Semi-Chibi Pet Companion
    if (this.petRig) {
      if (this.petPulseTimer > 0) this.petPulseTimer = Math.max(0, this.petPulseTimer - dt);
      const desiredPetX = this.meState.posX + this.camRightX * -1.32;
      const desiredPetZ = this.meState.posZ - this.camForwardZ * 0.55;
      clampOuterArenaPos(desiredPetX, desiredPetZ, this.scratchSlideOut);
      this.petPosX = THREE.MathUtils.damp(this.petPosX, this.scratchSlideOut.x, 7.5, dt);
      this.petPosZ = THREE.MathUtils.damp(this.petPosZ, this.scratchSlideOut.z, 7.5, dt);
      this.petRig.root.position.set(this.petPosX, 0, this.petPosZ);
      const castFlash = Math.min(1, this.petPulseTimer / 0.55);
      animateSemiChibiPetRig3D(
        this.petRig,
        this.animTime,
        Math.PI * 0.5 - this.meState.yaw,
        castFlash
      );
    }

    // 5. Dash burst fading ring
    if (this.dashGlowRing.visible) {
      this.dashGlowRing.scale.addScalar(dt * 4.8);
      this.dashGlowMat.opacity = Math.max(0, this.dashGlowMat.opacity - dt * 3.4);
      if (this.dashGlowMat.opacity <= 0.02) {
        this.dashGlowRing.visible = false;
        this.dashGlowRing.scale.setScalar(1);
      }
    }

    // 6. Ki Charge Pillar & Pooled Rising Shards
    const chargingFighter =
      st.matchStatus === 'active'
        ? this.meState.chargingKi && !this.meState.falling
          ? this.meState
          : this.rivalState.chargingKi && !this.rivalState.falling
          ? this.rivalState
          : null
        : null;
    if (chargingFighter) {
      this.kiPillarGroup.visible = true;
      this.kiPillarGroup.position.set(chargingFighter.posX, 0, chargingFighter.posZ);
      const auraColor = chargingFighter.spec.auraColor || '#38BDF8';
      this.kiPillarMat.color.set(auraColor);
      this.kiBaseRingMat.color.set(auraColor);
      this.kiPillarMat.opacity = 0.34 + Math.abs(Math.sin(this.animTime * 14)) * 0.22;
      this.kiBaseRingMat.opacity = 0.68 + Math.sin(this.animTime * 12) * 0.2;
      this.kiPillarMesh.rotation.y = this.animTime * 5.2;
      this.kiPillarMesh.scale.set(
        0.92 + Math.sin(this.animTime * 16) * 0.14,
        1 + Math.sin(this.animTime * 10) * 0.08,
        0.92 + Math.sin(this.animTime * 16) * 0.14
      );
      this.kiBaseRingMesh.rotation.y = -this.animTime * 3.6;

      for (let i = 0; i < this.kiParticles.length; i += 1) {
        const p = this.kiParticles[i];
        p.phase = (p.phase + dt * p.speed) % 1;
        const angle = p.angle + this.animTime * 2.4;
        const r = p.radius * (1 - p.phase * 0.35);
        p.mesh.visible = true;
        p.mesh.position.set(
          chargingFighter.posX + Math.cos(angle) * r,
          0.15 + p.phase * 2.45,
          chargingFighter.posZ + Math.sin(angle) * r
        );
        p.mat.color.set(i % 2 === 0 ? auraColor : '#FFFFFF');
        p.mat.opacity = Math.sin(p.phase * Math.PI) * 0.9;
      }
    } else {
      this.kiPillarGroup.visible = false;
      for (let i = 0; i < this.kiParticles.length; i += 1) {
        this.kiParticles[i].mesh.visible = false;
      }
    }

    // 7. Ground Player Beacon + Soft Rival Direction Focus Chevron
    if (st.matchStatus === 'active' && !st.clashActive && !this.meState.falling) {
      const targetRingFighter =
        st.realtimeMode || !st.turnSide || st.turnSide === 'me'
          ? this.meState
          : this.rivalState;
      this.turnRingGroup.visible = true;
      this.turnRingGroup.position.set(targetRingFighter.posX, 0, targetRingFighter.posZ);
      this.turnInnerMesh.rotation.y = this.animTime * 2.2;
      const pulseColor = this.meState.chargingKi ? _goldColor : _crimsonColor;
      this.turnOuterMat.color.copy(pulseColor);
      this.turnOuterMat.opacity = 0.56 + 0.18 * Math.sin(this.animTime * 4.5);
      this.turnInnerMat.color.copy(_goldColor);
      this.turnInnerMat.opacity = this.meState.chargingKi ? 0.72 : 0.35;

      const toRivX = this.rivalState.posX - targetRingFighter.posX;
      const toRivZ = this.rivalState.posZ - targetRingFighter.posZ;
      const toRivDist = Math.hypot(toRivX, toRivZ);
      if (toRivDist > 0.25) {
        const nx = toRivX / toRivDist;
        const nz = toRivZ / toRivDist;
        this.focusChevronMesh.visible = true;
        this.focusChevronMesh.position.set(nx * 1.12, 0.055, nz * 1.12);
        this.focusChevronMesh.rotation.y = Math.atan2(nx, nz);
      } else {
        this.focusChevronMesh.visible = false;
      }
    } else {
      this.turnRingGroup.visible = false;
    }

    // 8. Hit Sparks Burst
    if (this.hitSparksTimer > 0) {
      this.hitSparksTimer = Math.max(0, this.hitSparksTimer - dt);
      const p = 1 - this.hitSparksTimer / 0.52;
      this.hitSparksGroup.visible = true;
      for (let i = 0; i < this.hitSparks.length; i += 1) {
        const s = this.hitSparks[i];
        s.mesh.position.set(
          s.vx * p * 0.52,
          s.vy * p * 0.52 - 2.6 * p * p * 0.52,
          s.vz * p * 0.52
        );
        s.mesh.scale.setScalar(Math.max(0.2, 1.1 - p * 0.8));
        s.mat.opacity = Math.max(0, 1 - p);
      }
    } else {
      this.hitSparksGroup.visible = false;
    }

    // 9. Technique-Specific 3D Oriented Attack VFX (Beam / Orb / Crescent Slash)
    if (this.beamTimer > 0) {
      this.beamTimer = Math.max(0, this.beamTimer - dt);
      const prog = 1 - this.beamTimer / Math.max(0.05, this.beamDuration);
      const travel = Math.min(1, prog * 1.55);
      const tipX = THREE.MathUtils.lerp(this.beamFromX, this.beamToX, travel);
      const tipZ = THREE.MathUtils.lerp(this.beamFromZ, this.beamToZ, travel);
      const dx = tipX - this.beamFromX;
      const dz = tipZ - this.beamFromZ;
      const len = Math.max(0.45, Math.hypot(dx, dz));
      const midX = (this.beamFromX + tipX) * 0.5;
      const midZ = (this.beamFromZ + tipZ) * 0.5;
      const pulseW = 1.0 + Math.sin(this.animTime * 42) * 0.18;
      const fade = Math.min(1, (this.beamTimer / Math.max(0.05, this.beamDuration)) * 1.6);

      _scratchV3A.set(this.beamFromX, 1.0, this.beamFromZ);
      _scratchV3B.set(tipX, 1.0, tipZ);
      _scratchV3C.subVectors(_scratchV3B, _scratchV3A);
      if (_scratchV3C.lengthSq() < 0.0001) {
        _scratchV3C.set(0, 0, -1);
      } else {
        _scratchV3C.normalize();
      }
      _scratchQuat.setFromUnitVectors(_scratchV3B.set(0, 1, 0), _scratchV3C);

      this.beamGroup.visible = true;

      if (this.beamStyle === 'orb') {
        this.beamMesh.visible = false;
        this.beamCoreMesh.visible = false;
        this.slashWaveMesh.visible = false;
        this.beamHeadMesh.visible = true;
        this.beamRingMesh.visible = true;

        const orbY = 1.25 - prog * 0.25;
        this.beamHeadMesh.position.set(tipX, orbY, tipZ);
        this.beamHeadMesh.scale.setScalar(1.65 + Math.sin(this.animTime * 28) * 0.22);
        this.beamRingMesh.position.set(tipX, orbY, tipZ);
        this.beamRingMesh.rotation.set(this.animTime * 6, this.animTime * 4, 0);
        this.beamRingMesh.scale.setScalar(1.55 + prog * 0.5);
      } else if (this.beamStyle === 'slash') {
        this.beamMesh.visible = false;
        this.beamCoreMesh.visible = false;
        this.beamHeadMesh.visible = false;
        this.beamRingMesh.visible = false;
        this.slashWaveMesh.visible = true;

        this.slashWaveMesh.position.set(tipX, 1.0, tipZ);
        this.slashWaveMesh.rotation.set(Math.PI * 0.5, Math.atan2(dx, dz), prog * 2.2);
        this.slashWaveMesh.scale.setScalar(1.1 + prog * 0.55);
        this.slashWaveMat.opacity = fade;
      } else {
        this.slashWaveMesh.visible = false;
        this.beamMesh.visible = true;
        this.beamCoreMesh.visible = true;
        this.beamHeadMesh.visible = true;
        this.beamRingMesh.visible = true;

        this.beamMesh.position.set(midX, 1.0, midZ);
        this.beamMesh.quaternion.copy(_scratchQuat);
        this.beamMesh.scale.set(pulseW, len, pulseW);

        this.beamCoreMesh.position.set(midX, 1.0, midZ);
        this.beamCoreMesh.quaternion.copy(_scratchQuat);
        this.beamCoreMesh.scale.set(pulseW, len, pulseW);

        this.beamHeadMesh.position.set(tipX, 1.0, tipZ);
        this.beamHeadMesh.scale.setScalar(1.08 + Math.sin(prog * Math.PI) * 0.65);

        const ringFrac = 0.25 + ((this.animTime * 2.8) % 0.65);
        this.beamRingMesh.position.set(
          THREE.MathUtils.lerp(this.beamFromX, tipX, ringFrac),
          1.0,
          THREE.MathUtils.lerp(this.beamFromZ, tipZ, ringFrac)
        );
        this.beamRingMesh.quaternion.copy(_scratchQuat);
        this.beamRingMesh.scale.setScalar(0.95 + Math.sin(this.animTime * 24) * 0.12);
      }

      this.beamMat.opacity = fade * 0.82;
      this.beamCoreMat.opacity = fade * 0.96;
      this.beamHeadMat.opacity = fade;
      this.beamRingMat.opacity = fade * 0.82;
    } else {
      this.beamGroup.visible = false;
    }

    // 10. Live Clash Dual-Beam Collision + 3D Ground Rift & Crackling Lightning Bolts
    if (st.clashActive && st.matchStatus === 'active') {
      this.clashGroup.visible = true;
      // Face both casters directly toward each other during clash
      const dxR = this.rivalState.posX - this.meState.posX;
      const dzR = this.rivalState.posZ - this.meState.posZ;
      if (Math.hypot(dxR, dzR) > 0.1) {
        this.meState.yaw = Math.atan2(dxR, dzR);
        this.rivalState.yaw = Math.atan2(-dxR, -dzR);
      }

      const centerX = THREE.MathUtils.lerp(this.rivalState.posX, this.meState.posX, 1 - st.clashBalance);
      const centerZ = THREE.MathUtils.lerp(this.rivalState.posZ, this.meState.posZ, 1 - st.clashBalance);

      this.clashMeBeamMat.color.set(st.me.auraColor || '#38BDF8');
      this.clashRivalBeamMat.color.set(st.rival.auraColor || '#EC4899');

      const meDx = centerX - this.meState.posX;
      const meDz = centerZ - this.meState.posZ;
      const meLen = Math.max(0.45, Math.hypot(meDx, meDz));
      this.clashMeBeam.position.set(
        (this.meState.posX + centerX) * 0.5,
        1.02,
        (this.meState.posZ + centerZ) * 0.5
      );
      _scratchV3C.set(meDx, 0, meDz);
      if (_scratchV3C.lengthSq() < 0.0001) _scratchV3C.set(0, 0, -1);
      else _scratchV3C.normalize();
      _scratchQuat.setFromUnitVectors(_scratchV3B.set(0, 1, 0), _scratchV3C);
      this.clashMeBeam.quaternion.copy(_scratchQuat);
      this.clashMeBeam.scale.set(1 + Math.sin(this.animTime * 35) * 0.18, meLen, 1 + Math.sin(this.animTime * 35) * 0.18);

      const rivDx = centerX - this.rivalState.posX;
      const rivDz = centerZ - this.rivalState.posZ;
      const rivLen = Math.max(0.45, Math.hypot(rivDx, rivDz));
      this.clashRivalBeam.position.set(
        (this.rivalState.posX + centerX) * 0.5,
        1.02,
        (this.rivalState.posZ + centerZ) * 0.5
      );
      _scratchV3C.set(rivDx, 0, rivDz);
      if (_scratchV3C.lengthSq() < 0.0001) _scratchV3C.set(0, 0, 1);
      else _scratchV3C.normalize();
      _scratchQuat.setFromUnitVectors(_scratchV3B.set(0, 1, 0), _scratchV3C);
      this.clashRivalBeam.quaternion.copy(_scratchQuat);
      this.clashRivalBeam.scale.set(1 + Math.cos(this.animTime * 35) * 0.18, rivLen, 1 + Math.cos(this.animTime * 35) * 0.18);

      const sphereScale = 0.96 + Math.abs(Math.sin(this.animTime * 22)) * 0.36;
      this.clashSphere.position.set(centerX, 1.04, centerZ);
      this.clashSphere.scale.setScalar(sphereScale);
      this.clashRingA.position.set(centerX, 1.04, centerZ);
      this.clashRingA.rotation.set(this.animTime * 6.5, this.animTime * 4.2, 0);
      this.clashRingAMat.color.set(st.me.auraColor || st.clashColor || '#38BDF8');
      this.clashRingB.position.set(centerX, 1.04, centerZ);
      this.clashRingB.rotation.set(-this.animTime * 5.2, 0, this.animTime * 7.1);
      this.clashRingBMat.color.set(st.rival.auraColor || '#EC4899');

      // 3D Ground Dimensional Crack Rift tracks collision point
      this.clashRiftGroup.position.set(centerX, 0.032, centerZ);
      const riftPulse = 0.94 + Math.sin(this.animTime * 18) * 0.12;
      this.clashRiftGroup.scale.set(riftPulse, 1, riftPulse);
      this.clashRiftCoreMat.opacity = 0.65 + Math.abs(Math.sin(this.animTime * 24)) * 0.35;

      for (let i = 0; i < this.clashRiftBolts.length; i += 1) {
        const b = this.clashRiftBolts[i];
        const ang = b.baseAngle + this.animTime * (i % 2 === 0 ? 4.2 : -3.6);
        const rad = b.radius * (0.85 + Math.abs(Math.sin(this.animTime * 16 + i)) * 0.32);
        b.mesh.position.set(
          centerX + Math.cos(ang) * rad,
          0.62 + Math.sin(this.animTime * 20 + i) * 0.35,
          centerZ + Math.sin(ang) * rad
        );
        b.mesh.rotation.set(
          Math.sin(this.animTime * 19 + i) * 0.6,
          ang,
          Math.cos(this.animTime * 15 + i) * 0.55
        );
        b.mat.opacity = 0.55 + Math.abs(Math.sin(this.animTime * 26 + i * 2)) * 0.45;
      }

      this.clashPointLight.position.set(centerX, 1.4, centerZ);
      this.clashPointLight.color.set(st.clashColor || '#FACC15');
      this.clashPointLight.intensity = 3.8 + Math.sin(this.animTime * 26) * 1.1;
    } else {
      this.clashGroup.visible = false;
      this.clashPointLight.intensity = THREE.MathUtils.damp(
        this.clashPointLight.intensity,
        0,
        7,
        dt
      );
    }

    // 11. Evolution Pillar & Shockwave
    const activeEvo =
      this.meState.evoTimer > 0
        ? this.meState
        : this.rivalState.evoTimer > 0
        ? this.rivalState
        : null;
    if (activeEvo) {
      const p = 1 - activeEvo.evoTimer / 1.25;
      const env = Math.sin(Math.min(1, p) * Math.PI);
      this.evoGroup.visible = true;
      this.evoGroup.position.set(activeEvo.posX, 0, activeEvo.posZ);
      this.evoPillarMat.opacity = env * 0.46;
      this.evoPillar.scale.set(0.75 + env * 0.55, 1, 0.75 + env * 0.55);
      this.evoRingMat.opacity = Math.max(0, (1 - p) * 0.85);
      this.evoRing.scale.setScalar(1.0 + p * 4.4);
      this.evoHalo.position.y = 0.3 + p * 2.8;
      this.evoHaloMat.opacity = env * 0.85;
      this.evoHalo.scale.setScalar(0.9 + p * 0.65);
    } else {
      this.evoGroup.visible = false;
    }

    // 12. Guard / Esquiva Justa / Counter Burst
    if (this.counterBurstTimer > 0) {
      this.counterBurstTimer = Math.max(0, this.counterBurstTimer - dt);
      const p = 1 - this.counterBurstTimer / 0.62;
      const cf = this.counterBurstSide === 'me' ? this.meState : this.rivalState;
      this.counterBurstRing.visible = true;
      this.counterBurstRing.position.set(cf.posX, 0.09, cf.posZ);
      this.counterBurstRing.scale.setScalar(1.0 + p * 2.4);
      this.counterBurstMat.opacity = Math.max(0, (1 - p) * 0.85);
    } else {
      this.counterBurstRing.visible = false;
    }

    // 13. Dodgeable Sky Meteorites
    this.updateMeteorites(dt);

    // 14. Wide Smooth Rear Camera + Rival Focus & Telemetry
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

    // Soft attack lunge assist toward rival during melee strike
    let lungeX = 0;
    let lungeZ = 0;
    if (f.attackTimer > 0 && f.attackKind === 'strike' && distToRiv > 1.15) {
      const rush = Math.sin(Math.min(1, f.attackTimer / 0.36) * Math.PI) * 4.6;
      lungeX = (toRivX / distToRiv) * rush;
      lungeZ = (toRivZ / distToRiv) * rush;
    }

    const nextX = f.posX + (f.velX + f.knockVelX + lungeX) * dt;
    const nextZ = f.posZ + (f.velZ + f.knockVelZ + lungeZ) * dt;
    clampOuterArenaPos(nextX, nextZ, this.scratchSlideOut);
    f.posX = this.scratchSlideOut.x;
    f.posZ = this.scratchSlideOut.z;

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
      f.yaw = this.dampAngle(f.yaw, f.targetNetYaw, 14, dt);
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
        f.yaw = this.dampAngle(f.yaw, Math.atan2(toMeX, toMeZ), 10, dt);
      }
      f.moving = false;
    }
  }

  private separateFighters(): void {
    if (this.meState.falling || this.rivalState.falling) return;
    const dx = this.meState.posX - this.rivalState.posX;
    const dz = this.meState.posZ - this.rivalState.posZ;
    const dist = Math.hypot(dx, dz);
    const minSep = FIGHTER_RADIUS * 2.05;
    if (dist < minSep && dist > 0.0005) {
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
    if (f.attackTimer > 0) f.attackTimer = Math.max(0, f.attackTimer - dt);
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

    const targetY = isDefeated
      ? -0.22
      : isWinner
      ? 0.16 + Math.sin(this.animTime * 3.8) * 0.08
      : 0;
    f.posY = THREE.MathUtils.damp(f.posY, targetY, 12, dt);

    rig.root.position.set(f.posX, f.posY, f.posZ);
    rig.shadowMesh.visible = !this.isPointOverBrokenTile(f.posX, f.posZ);

    // Map speed into SemiChibiAnimParams (expects speed ~ 0..95)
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
      telegraphRatio: f.spec.auraPct >= 80 && !isClashPose ? 0.22 : 0,
      isChargingKi: f.chargingKi && matchStatus === 'active',
      isDashing: f.dashTimer > 0,
      isJustDodging: f.esquivaTimer > 0,
      justDodgeFlashTimer: f.guardFlashTimer,
      ultimateBlastTimer: isClashPose || f.attackKind === 'ultimate' ? f.attackTimer : 0,
      transformTimer: f.evoTimer,
      transformColor: f.evoColor,
      overheadOrbTimer: f.overheadOrbTimer,
      overheadOrbColor: '#7DD3FC',
      isGenkidama: f.isGenkidama,
      sinkY: isDefeated ? 0.18 : 0,
    });

    f.shieldDome.visible = isGuarding && !f.falling;
    f.shieldRing.visible = isGuarding && !f.falling;
    if (f.shieldDome.visible) {
      const s = 1.06 + Math.sin(this.animTime * 8) * 0.05;
      f.shieldDome.scale.setScalar(s);
      f.shieldDomeMat.color.set(f.esquivaTimer > 0 ? '#A855F7' : '#22C55E');
      f.shieldRing.rotation.set(0.35, this.animTime * 5.2, 0.2);
    }
  }

  private updateMeteorites(dt: number): void {
    const st = this.syncState;
    if (st.matchStatus === 'active' && !st.clashActive) {
      this.meteorSpawnCooldown -= dt;
      if (this.meteorSpawnCooldown <= 0) {
        this.spawnMeteorite();
        const intense = st.clashActive || st.round >= 6;
        this.meteorSpawnCooldown = intense ? 2.1 : 3.2;
      }
    }

    for (let i = 0; i < this.meteorPool.length; i += 1) {
      const m = this.meteorPool[i];
      if (!m.active) continue;

      if (m.phase === 'warn') {
        m.timer -= dt;
        const prog = 1 - Math.max(0, m.timer / m.maxWarn);
        const pulseMult = 0.88 + Math.abs(Math.sin(this.animTime * 14)) * 0.22;
        const baseScale = m.variant === 'critical' ? 1.24 : 1.0;
        const closingScale = (2.6 - prog * 1.75) * baseScale;
        m.closingRing.scale.setScalar(Math.max(0.35, closingScale));
        m.outerRing.scale.setScalar(baseScale * (0.96 + Math.sin(this.animTime * 12) * 0.06));
        m.outerRing.rotation.y = this.animTime * 2.5;
        m.glowMat.opacity = (0.18 + prog * 0.26) * pulseMult;
        m.boulder.position.y = THREE.MathUtils.lerp(10.2, 0.32, Math.pow(prog, 2.2));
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
            const hitRadius = m.variant === 'critical' ? 1.26 : 1.04;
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
              const kForce = m.variant === 'critical' ? 7.6 : 5.8;
              me.knockVelX = (dx / kMag) * kForce;
              me.knockVelZ = (dz / kMag) * kForce;
              this.triggerHitSparks(
                me.posX,
                me.posZ,
                m.variant === 'critical' ? '#E62129' : '#F59E0B'
              );
              this.camShakeTimer = Math.max(
                this.camShakeTimer,
                m.variant === 'critical' ? 0.36 : 0.24
              );
              this.camShakeStrength = Math.max(
                this.camShakeStrength,
                m.variant === 'critical' ? 0.26 : 0.16
              );
            } else {
              this.camShakeTimer = Math.max(this.camShakeTimer, 0.14);
              this.camShakeStrength = Math.max(
                this.camShakeStrength,
                m.variant === 'critical' ? 0.12 : 0.07
              );
            }

            this.onMeteorImpact?.(m.variant, hitPlayer, dodgedClose);
          }
        }
      } else {
        m.timer -= dt;
        const p = 1 - Math.max(0, m.timer / 0.68);
        const mult = m.variant === 'critical' ? 1.25 : 1.0;
        m.shockRing.scale.setScalar((0.85 + p * 2.2) * mult);
        m.shockMat.opacity = Math.max(0, (1 - p) * 0.85);
        m.scorchMat.opacity = Math.max(0, (1 - p) * 0.55);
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
    this.camForwardX = THREE.MathUtils.damp(this.camForwardX, dirX, 3.6, dt);
    this.camForwardZ = THREE.MathUtils.damp(this.camForwardZ, dirZ, 3.6, dt);
    const fMag = Math.hypot(this.camForwardX, this.camForwardZ) || 1;
    this.camForwardX /= fMag;
    this.camForwardZ /= fMag;
    this.camRightX = -this.camForwardZ;
    this.camRightZ = this.camForwardX;

    if (this.camZoomTimer > 0) this.camZoomTimer = Math.max(0, this.camZoomTimer - dt);
    if (this.camShakeTimer > 0) this.camShakeTimer = Math.max(0, this.camShakeTimer - dt);
    if (this.camMicroShiftTimer > 0)
      this.camMicroShiftTimer = Math.max(0, this.camMicroShiftTimer - dt);

    // Wide angled framing so arena floor, both fighters, and clash action remain clear
    const backDist = this.isPortrait ? 6.45 : 5.55;
    const camHeight = this.isPortrait ? 4.75 : 3.85;
    const shoulderOffset = this.isPortrait ? 0.45 : 0.72;

    let goalPosX =
      me.posX - this.camForwardX * backDist + this.camRightX * shoulderOffset;
    let goalPosY = camHeight;
    let goalPosZ =
      me.posZ - this.camForwardZ * backDist + this.camRightZ * shoulderOffset;

    const lookBlend = THREE.MathUtils.clamp(dist / 11, 0.38, 0.58);
    let goalLookX = THREE.MathUtils.lerp(me.posX, rival.posX, lookBlend);
    let goalLookY = this.isPortrait ? 0.88 : 0.96;
    let goalLookZ = THREE.MathUtils.lerp(me.posZ, rival.posZ, lookBlend);

    if (me.falling) {
      goalPosX = me.posX - this.camForwardX * 4.4;
      goalPosY = 3.5;
      goalPosZ = me.posZ - this.camForwardZ * 4.4;
      goalLookX = me.posX;
      goalLookY = Math.max(-2.6, me.posY);
      goalLookZ = me.posZ;
    } else if (st.matchStatus === 'finished' && st.winnerSide) {
      const winner = st.winnerSide === 'me' ? me : rival;
      const orbit = this.animTime * 0.65;
      goalPosX = winner.posX + Math.sin(orbit) * 4.8;
      goalPosY = 2.95;
      goalPosZ = winner.posZ + Math.cos(orbit) * 4.8;
      goalLookX = winner.posX;
      goalLookY = 1.0;
      goalLookZ = winner.posZ;
    } else if (st.clashActive) {
      const centerX = THREE.MathUtils.lerp(rival.posX, me.posX, 1 - st.clashBalance);
      const centerZ = THREE.MathUtils.lerp(rival.posZ, me.posZ, 1 - st.clashBalance);
      const latDist = this.isPortrait ? 6.8 : 6.2;
      goalPosX = centerX - this.camRightX * latDist - this.camForwardX * 2.8;
      goalPosY = this.isPortrait ? 4.8 : 4.15;
      goalPosZ = centerZ - this.camRightZ * latDist - this.camForwardZ * 2.8;
      goalLookX = centerX;
      goalLookY = 1.02;
      goalLookZ = centerZ;
    } else if (this.camZoomTimer > 0) {
      const focus =
        this.camZoomSide === 'me'
          ? me
          : this.camZoomSide === 'rival'
          ? rival
          : me;
      goalPosX =
        me.posX - this.camForwardX * (backDist - 0.6) + this.camRightX * shoulderOffset;
      goalPosY = camHeight - 0.28;
      goalPosZ =
        me.posZ - this.camForwardZ * (backDist - 0.6) + this.camRightZ * shoulderOffset;
      goalLookX = THREE.MathUtils.lerp(goalLookX, focus.posX, 0.4);
      goalLookZ = THREE.MathUtils.lerp(goalLookZ, focus.posZ, 0.4);
    }

    if (this.camMicroShiftTimer > 0) {
      const shift =
        this.camMicroShiftDir *
        Math.sin((this.camMicroShiftTimer / 0.35) * Math.PI) *
        0.48;
      goalPosX += this.camRightX * shift;
      goalPosZ += this.camRightZ * shift;
    }

    this.camTargetPos.set(goalPosX, goalPosY, goalPosZ);
    this.camTargetLook.set(goalLookX, goalLookY, goalLookZ);

    this.camCurrentPos.x = THREE.MathUtils.damp(this.camCurrentPos.x, this.camTargetPos.x, 7.0, dt);
    this.camCurrentPos.y = THREE.MathUtils.damp(this.camCurrentPos.y, this.camTargetPos.y, 7.0, dt);
    this.camCurrentPos.z = THREE.MathUtils.damp(this.camCurrentPos.z, this.camTargetPos.z, 7.0, dt);

    this.camCurrentLook.x = THREE.MathUtils.damp(this.camCurrentLook.x, this.camTargetLook.x, 8.2, dt);
    this.camCurrentLook.y = THREE.MathUtils.damp(this.camCurrentLook.y, this.camTargetLook.y, 8.2, dt);
    this.camCurrentLook.z = THREE.MathUtils.damp(this.camCurrentLook.z, this.camTargetLook.z, 8.2, dt);

    _scratchV3A.copy(this.camCurrentPos);
    if (this.camShakeTimer > 0) {
      const s = this.camShakeStrength * (this.camShakeTimer / 0.42);
      _scratchV3A.x += (Math.random() - 0.5) * s * 1.8;
      _scratchV3A.y += (Math.random() - 0.5) * s * 1.2;
    }

    this.camera.position.copy(_scratchV3A);
    this.camera.up.copy(_upAxis);
    this.camera.lookAt(_scratchV3B.copy(this.camCurrentLook));
    this.camera.updateMatrixWorld();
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
      (behindCam || Math.abs(ndcX) > 0.68 || Math.abs(ndcY) > 0.8);

    const screenDx = ndcX;
    const screenDy = -ndcY;
    const angleDeg = Math.round((Math.atan2(screenDy, screenDx) * 180) / Math.PI);
    const edgeX = Math.round(
      THREE.MathUtils.clamp(50 + ndcX * 42, 10, 90)
    );
    const edgeY = Math.round(
      THREE.MathUtils.clamp(50 - ndcY * 32, 20, 74)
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
    });
  }

  private setupResizeObserver(): void {
    const onResize = () => {
      if (this.disposed) return;
      const w = Math.max(1, this.mountEl.clientWidth || 640);
      const h = Math.max(1, this.mountEl.clientHeight || 360);
      const aspect = w / h;
      this.isPortrait = aspect < 1;
      this.camera.aspect = aspect;
      this.camera.fov = this.computeResponsiveFov(aspect);
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    };

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(onResize);
      this.resizeObserver.observe(this.mountEl);
    }
    this.windowResizeHandler = onResize;
    window.addEventListener('resize', onResize);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      window.clearTimeout(this.rafId);
      this.rafId = 0;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.windowResizeHandler) {
      window.removeEventListener('resize', this.windowResizeHandler);
      this.windowResizeHandler = null;
    }
    if (this.contextLostHandler) {
      this.renderer.domElement.removeEventListener(
        'webglcontextlost',
        this.contextLostHandler
      );
      this.contextLostHandler = null;
    }

    this.clearAllMeteorites();
    this.floorTiles = [];
    this.debrisPool = [];
    this.ambientFloaters = [];
    this.kiParticles = [];
    this.hitSparks = [];
    this.meteorPool = [];
    this.clashRiftBolts = [];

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
