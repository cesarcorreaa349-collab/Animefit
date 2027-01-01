import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { MiniPetDef, PetAnimStyle } from '../data/petsCatalog';
import type {
  TechImpactKind,
  TechPoseId,
  TechVisualPattern,
} from '../data/roomTowerTechniques';
import {
  evaluateDynamicObstacleBounds,
  type ArenaBiomeTheme,
  type ArenaObstacle,
  type ChibiVisualProfile,
  type EnemyTelegraphPattern,
  type ProjectileVisualStyle,
} from '../data/roomVisualCatalog';
import type { AnimeAccessoryDef } from '../types/animefit';
import {
  animateSemiChibiPetRig3D,
  animateSemiChibiRig3D,
  applySemiChibiExpression3D,
  resetSemiChibiExpression3D,
  buildSculptedEmblemMesh,
  buildSemiChibiPetRig3D,
  buildSemiChibiRig3D,
  createSculptedAnimeHeadGeo,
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
  type SemiChibiRoleKind,
} from './semiChibiAnime3D';
import { CombatAtmosphere3D } from './combatAtmosphere3D';
import { setFaceAtlasMaxAnisotropy } from './characterFaceAtlas';
import type { VictoryHoldArchetype } from './victoryStunts3D';
import {
  animateAnimeStandee25D,
  createAnimeStandee25D,
  getAnimeSkyDomeTexture,
  getScorchCraterTexture,
  getSunlitAnimeFloorTexture,
  type AnimeStandeeRig25D,
} from './animeStandee25D';

export type FighterRoleKind = SemiChibiRoleKind;

export const WORLD_SCALE = 1 / 24;

// Pre-allocated scratch math objects (zero GC per frame)
const _v3 = new THREE.Vector3();
const _v3Proj = new THREE.Vector3();
const _flashColor = new THREE.Color(0xffffff);
const _playerHitColor = new THREE.Color(0xef4444);
const _telegraphColor = new THREE.Color(0xef4444);

export interface SyncEnemyInput {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  facingAngle: number;
  walkPhase: number;
  attackAnimTimer: number;
  hitFlashTimer: number;
  isBoss: boolean;
  isElite?: boolean;
  isEnemyPet?: boolean;
  enemyPetRole?: 'harasser' | 'support' | 'flanker';
  bossPhase2: boolean;
  telegraphKind: 'none' | EnemyTelegraphPattern;
  telegraphTimer: number;
  telegraphMax: number;
  targetX: number;
  targetY: number;
  aoePoints: Array<{ x: number; y: number; r: number }>;
  telegraphColor: string;
  sweepAngle?: number;
  sweepEndAngle?: number;
  sweepActive?: boolean;
  sweepLength?: number;
  punishWindow?: boolean;
  frozen?: boolean;
  staggerTimer?: number;
  isDashing?: boolean;
  isChargingKi?: boolean;
  attackTier?: 0 | 1 | 2 | 3;
  techPoseId?: TechPoseId;
  techCastPhase?: 'none' | 'windup' | 'release';
  techCastProgress?: number;
  techAccentColor?: string;
  hitFromAngle?: number;
  lookAngle?: number;
  roundPose?: 'none' | 'victory' | 'defeat';
  isGoldenChest?: boolean;
  isBossClone?: boolean;
  bossShieldHits?: number;
  isGuarding?: boolean;
}

export interface SyncTerrainContactInput {
  kind: 'water' | 'quicksand' | 'lava' | 'wind' | 'ice' | 'shock';
  x: number;
  y: number;
  color?: string;
}

export interface SyncFlankThreatInput {
  angle: number;
  urgency: number;
  color: string;
}

export interface SyncProjectileInput {
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  style: ProjectileVisualStyle;
  color: string;
  coreColor: string;
  attackTier?: 1 | 2 | 3;
  isGenkidama?: boolean;
  isBreakable?: boolean;
  isBossHeavy?: boolean;
  isEliteShot?: boolean;
  visualPattern?: TechVisualPattern;
}

export interface SyncPlayerBeamInput {
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
  color: string;
  coreColor: string;
  visualPattern: TechVisualPattern;
  life: number;
  maxLife: number;
}

export interface SyncCloneSummonInput {
  x: number;
  y: number;
  angle: number;
  color: string;
  life: number;
  maxLife: number;
  strikeDone: boolean;
  variantSeed: number;
}

export interface SyncTechAuraInput {
  x: number;
  y: number;
  radius: number;
  color: string;
  coreColor: string;
  visualPattern: TechVisualPattern;
  life: number;
  maxLife: number;
  angle: number;
}

export interface SyncTechImpactInput {
  x: number;
  y: number;
  radius: number;
  color: string;
  coreColor: string;
  kind: TechImpactKind;
  life: number;
  maxLife: number;
  angle: number;
  secondaryColor?: string;
  isClash?: boolean;
}

export interface SyncHazardInput {
  x: number;
  y: number;
  r: number;
  timer: number;
  maxTimer: number;
  color: string;
}

export interface SyncParticleInput {
  x: number;
  y: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface SyncFloatInput {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  vy?: number;
  isPlayerDamage?: boolean;
}

export interface SyncBerryInput {
  id: number;
  x: number;
  y: number;
  z: number;
  color: string;
  glowColor?: string;
  magnetic?: boolean;
  absorbedScale?: number;
}

export interface ArenaFrameSyncPayload {
  animTime: number;
  shakeTimer: number;
  portalOpen: boolean;
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facingAngle: number;
    walkPhase: number;
    isMoving: boolean;
    attackAnimTimer: number;
    hitFlashTimer: number;
    invulnTimer: number;
    dashTimer: number;
    hp: number;
    maxHp: number;
    shieldCharges: number;
    inWater?: boolean;
    inQuicksand?: boolean;
    burning?: boolean;
    isSlidingIce?: boolean;
    isChargingKi?: boolean;
    specialChargePct?: number;
    attackTier?: 0 | 1 | 2 | 3;
    overheadOrbTimer?: number;
    isJustDodging?: boolean;
    isGenkidama?: boolean;
    techPoseId?: TechPoseId;
    techCastPhase?: 'none' | 'windup' | 'release';
    techCastProgress?: number;
    techAccentColor?: string;
    awakeningActive?: boolean;
    staggerTimer?: number;
    hitFromAngle?: number;
    lookAngle?: number;
    roundPose?: 'none' | 'victory' | 'defeat';
    victoryPoseOverride?: VictoryHoldArchetype;
    isGuarding?: boolean;
  };
  cinemaFocus?: {
    kind:
      | 'ko'
      | 'clash'
      | 'faceoff_player'
      | 'faceoff_rival'
      | 'faceoff_both'
      | 'faceoff_pull';
    x: number;
    y: number;
    strength: number;
    progress?: number;
    oppX?: number;
    oppY?: number;
    pFacing?: number;
    oFacing?: number;
  };
  pet: {
    x: number;
    y: number;
    angle: number;
    facingAngle?: number;
    castFlashTimer: number;
    castProgress?: number;
    animStyle?: PetAnimStyle;
    shockwaveTimer: number;
    shockwaveX: number;
    shockwaveY: number;
  } | null;
  enemies: SyncEnemyInput[];
  projectiles: SyncProjectileInput[];
  playerBeams?: SyncPlayerBeamInput[];
  playerClones?: SyncCloneSummonInput[];
  techAuras?: SyncTechAuraInput[];
  techImpacts?: SyncTechImpactInput[];
  meteorStrikes: SyncHazardInput[];
  particles: SyncParticleInput[];
  floats: SyncFloatInput[];
  berries?: SyncBerryInput[];
  lockTargetId: number | null;
  dashTrailColor?: string;
  justDodgeFlashTimer?: number;
  justDodgeEmpowerTimer?: number;
  ultimateFlashTimer?: number;
  ultimateFlashMaxTimer?: number;
  ultimateFlashColor?: string;
  stairClimbProgress?: number;
  playerSinkY?: number;
  terrainContacts?: SyncTerrainContactInput[];
  shockPads?: Array<{ id: string; charge: number; discharging: boolean }>;
  flankThreats?: SyncFlankThreatInput[];
  obstaclesState?: Array<{
    id: string;
    hpPct: number;
    destroyed: boolean;
    ricochetCount?: number;
  }>;
  clashState?: {
    active: boolean;
    x: number;
    y: number;
    playerRatio: number;
    color: string;
  } | null;
  safeZone?: {
    x: number;
    y: number;
    r: number;
    color?: string;
    danger?: boolean;
  } | null;
  aimGuide?: {
    x: number;
    y: number;
    angle: number;
    length?: number;
    color?: string;
    opacity?: number;
  } | null;
  transform?: {
    active: boolean;
    progress: number;
    color: string;
    waveTimer: number;
  };
  hudOverlay: {
    playerHpFill: HTMLDivElement | null;
    playerBarWrap: HTMLDivElement | null;
    enemyBars: Map<
      number,
      {
        wrap: HTMLDivElement | null;
        hpFill: HTMLDivElement | null;
        phase2Badge: HTMLSpanElement | null;
      }
    >;
    floatLayer: HTMLDivElement | null;
    hurtVignette?: HTMLDivElement | null;
    lowHpVignette?: HTMLDivElement | null;
    lowHpSplatter?: HTMLDivElement | null;
    flankIndicators?: [HTMLDivElement | null, HTMLDivElement | null];
  };
}

export type DojoThemeId = 'sunset' | 'moon' | 'tournament' | 'volcanic';

interface DojoThemePreset {
  horizon: string;
  fog: string;
  fogNear: number;
  fogFar: number;
  ambientInt: number;
  hemiSky: string;
  hemiGround: string;
  hemiInt: number;
  keyColor: string;
  keyInt: number;
  rimColor: string;
  rimInt: number;
  floorTint: string;
  outerRing: string;
  midRing: string;
  axisColor: string;
  moteColor: string;
  petalColor: string;
  dustColor: string;
}

const DOJO_THEME_PRESETS: Record<DojoThemeId, DojoThemePreset> = {
  sunset: {
    horizon: '#263B59',
    fog: '#64546E',
    fogNear: 42,
    fogFar: 132,
    ambientInt: 0.2,
    hemiSky: '#CFE4FF',
    hemiGround: '#4A3628',
    hemiInt: 0.48,
    keyColor: '#FFE6BD',
    keyInt: 1.38,
    rimColor: '#7DD3FC',
    rimInt: 1.08,
    floorTint: '#FFFFFF',
    outerRing: '#EF4444',
    midRing: '#F59E0B',
    axisColor: '#1E293B',
    moteColor: '#FDE68A',
    petalColor: '#FBCFE8',
    dustColor: '#E5D5C5',
  },
  moon: {
    horizon: '#0B132B',
    fog: '#1C2541',
    fogNear: 38,
    fogFar: 122,
    ambientInt: 0.16,
    hemiSky: '#BFDBFE',
    hemiGround: '#1E293B',
    hemiInt: 0.44,
    keyColor: '#DBEAFE',
    keyInt: 1.28,
    rimColor: '#818CF8',
    rimInt: 1.24,
    floorTint: '#BAC8E2',
    outerRing: '#38BDF8',
    midRing: '#E2E8F0',
    axisColor: '#0F172A',
    moteColor: '#BAE6FD',
    petalColor: '#C7D2FE',
    dustColor: '#94A3B8',
  },
  tournament: {
    horizon: '#25467A',
    fog: '#4B6C9A',
    fogNear: 46,
    fogFar: 142,
    ambientInt: 0.24,
    hemiSky: '#E0F2FE',
    hemiGround: '#5C5044',
    hemiInt: 0.52,
    keyColor: '#FFFBEB',
    keyInt: 1.5,
    rimColor: '#60A5FA',
    rimInt: 1.06,
    floorTint: '#FFF8EB',
    outerRing: '#FACC15',
    midRing: '#F8FAFC',
    axisColor: '#1E3A8A',
    moteColor: '#FEF08A',
    petalColor: '#FDE68A',
    dustColor: '#EAE1D3',
  },
  volcanic: {
    horizon: '#1F0B0D',
    fog: '#4A1D1F',
    fogNear: 34,
    fogFar: 112,
    ambientInt: 0.18,
    hemiSky: '#FECACA',
    hemiGround: '#3B110E',
    hemiInt: 0.42,
    keyColor: '#FDBA74',
    keyInt: 1.44,
    rimColor: '#FB7185',
    rimInt: 1.26,
    floorTint: '#C2988D',
    outerRing: '#F97316',
    midRing: '#DC2626',
    axisColor: '#111827',
    moteColor: '#FB923C',
    petalColor: '#FDE047',
    dustColor: '#B89D93',
  },
};

export interface ArenaSceneInitConfig {
  mountEl: HTMLDivElement;
  arenaW: number;
  arenaH: number;
  wallPad: number;
  wallTop: number;
  theme: ArenaBiomeTheme;
  obstacles: ArenaObstacle[];
  portalOpen: boolean;
  mode?: 'salas' | 'torre';
  roomNumber?: number;
  dojoTheme?: DojoThemeId;
  playerMeta: {
    charId: string;
    stageIndex: number;
    profile: ChibiVisualProfile;
    equippedAccessories: AnimeAccessoryDef[];
  };
  equippedPet: MiniPetDef | null;
  isPvpDuel?: boolean;
  onWebGlFallback?: () => void;
}

function isSoftwareWebGLContext(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return false;
  try {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    return /SwiftShader|llvmpipe|Software|Mesa/i.test(rendererStr);
  } catch {
    return false;
  }
}

function shiftHexColor(hex: string, dr: number, dg: number, db: number): string {
  const clean = (hex || '#475569').replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(10, Math.min(248, ((num >> 16) & 0xff) + dr));
  const g = Math.max(10, Math.min(248, ((num >> 8) & 0xff) + dg));
  const b = Math.max(10, Math.min(248, (num & 0xff) + db));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

// Procedural stone DataTextures & toon materials are provided by semiChibiAnime3D.ts (zero <canvas> textures).

// ============================================================================
// SCULPTED ORGANIC 3D ENVIRONMENT GEOMETRY HELPERS (Zero Blocky Boxes)
// ============================================================================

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

function createBeveledSlabGeo(
  w: number,
  h: number,
  d: number,
  cornerRadius = 0.16,
  bevel = 0.06
): THREE.BufferGeometry {
  const b = Math.min(bevel, h * 0.35, w * 0.2, d * 0.2);
  const shape = createRoundedRectShape(
    Math.max(0.06, w - b * 2),
    Math.max(0.06, d - b * 2),
    cornerRadius
  );
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, h - b * 2),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createTurnedPillarGeo(radius: number, height: number): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 1.18, 0),
    new THREE.Vector2(radius * 1.12, height * 0.08),
    new THREE.Vector2(radius * 0.94, height * 0.14),
    new THREE.Vector2(radius * 0.86, height * 0.52),
    new THREE.Vector2(radius * 0.8, height * 0.84),
    new THREE.Vector2(radius * 0.96, height * 0.9),
    new THREE.Vector2(radius * 1.14, height * 0.96),
    new THREE.Vector2(radius * 1.05, height),
    new THREE.Vector2(0, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 12);
  geo.computeVertexNormals();
  return geo;
}

function createCurvedPagodaRoofGeo(radius: number, height: number, sides = 8): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(radius * 1.08, 0),
    new THREE.Vector2(radius * 0.82, height * 0.18),
    new THREE.Vector2(radius * 0.52, height * 0.48),
    new THREE.Vector2(radius * 0.24, height * 0.82),
    new THREE.Vector2(0, height),
  ];
  const geo = new THREE.LatheGeometry(pts, sides);
  geo.computeVertexNormals();
  return geo;
}

function createCurvedKasagiBeamGeo(spanWidth: number): THREE.BufferGeometry {
  const hw = spanWidth * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0.22);
  shape.quadraticCurveTo(0, -0.1, hw, 0.22);
  shape.lineTo(hw + 0.35, 0.58);
  shape.quadraticCurveTo(0, 0.26, -hw - 0.35, 0.58);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.05,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0, -0.525);
  geo.computeVertexNormals();
  return geo;
}

function createOrganicBoulderGeo(
  rx: number,
  ry: number,
  rz: number,
  seed: number,
  detail = 2
): THREE.BufferGeometry {
  const segU = detail > 1 ? 14 : 10;
  const segV = detail > 1 ? 9 : 7;
  const geo = createSculptedOrbGeo(1, 1, 1, segU, segV);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n1 = Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 - seed * 0.6);
    const n2 = Math.cos(y * 3.4 + seed * 1.3) * 0.09;
    const d = 0.88 + n1 * 0.14 + n2;
    const flatBottom = y < -0.25 ? 0.68 : 1.0;
    pos.setXYZ(i, x * rx * d, y * ry * d * flatBottom, z * rz * d);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createOrganicBlobShape(
  rx: number,
  rz: number,
  seed: number,
  pointsCount = 16
): THREE.Shape {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < pointsCount; i += 1) {
    const ang = (i / pointsCount) * Math.PI * 2;
    const wobble =
      1 +
      0.13 * Math.sin(ang * 3 + seed) +
      0.08 * Math.cos(ang * 5 - seed * 1.4);
    pts.push(new THREE.Vector2(Math.cos(ang) * rx * wobble, Math.sin(ang) * rz * wobble));
  }
  const shape = new THREE.Shape();
  const n = pts.length;
  const firstMidX = (pts[n - 1].x + pts[0].x) * 0.5;
  const firstMidY = (pts[n - 1].y + pts[0].y) * 0.5;
  shape.moveTo(firstMidX, firstMidY);
  for (let i = 0; i < n; i += 1) {
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    shape.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
  }
  shape.closePath();
  return shape;
}

function createPolarDiscMeshGeo(
  rx: number,
  rz: number,
  seed: number,
  radSegs = 24,
  ringSegs = 5
): {
  geo: THREE.BufferGeometry;
  basePos: Float32Array;
  radiiNorm: Float32Array;
  angles: Float32Array;
} {
  const totalVerts = 1 + radSegs * ringSegs;
  const positions = new Float32Array(totalVerts * 3);
  const basePos = new Float32Array(totalVerts * 3);
  const radiiNorm = new Float32Array(totalVerts);
  const angles = new Float32Array(totalVerts);

  positions[0] = 0;
  positions[1] = 0;
  positions[2] = 0;
  basePos[0] = 0;
  basePos[1] = 0;
  basePos[2] = 0;
  radiiNorm[0] = 0;
  angles[0] = 0;

  let vIdx = 1;
  for (let r = 1; r <= ringSegs; r += 1) {
    const rn = r / ringSegs;
    for (let s = 0; s < radSegs; s += 1) {
      const ang = (s / radSegs) * Math.PI * 2;
      const wobble =
        1 +
        0.11 * Math.sin(ang * 3 + seed) +
        0.07 * Math.cos(ang * 5 - seed * 1.4);
      const scaleR = rn * (0.25 + 0.75 * wobble);
      const px = Math.cos(ang) * rx * scaleR;
      const pz = Math.sin(ang) * rz * scaleR;
      positions[vIdx * 3] = px;
      positions[vIdx * 3 + 1] = 0;
      positions[vIdx * 3 + 2] = pz;
      basePos[vIdx * 3] = px;
      basePos[vIdx * 3 + 1] = 0;
      basePos[vIdx * 3 + 2] = pz;
      radiiNorm[vIdx] = rn;
      angles[vIdx] = ang;
      vIdx += 1;
    }
  }

  const indices: number[] = [];
  for (let s = 0; s < radSegs; s += 1) {
    const next = (s + 1) % radSegs;
    indices.push(0, 1 + next, 1 + s);
  }
  for (let r = 1; r < ringSegs; r += 1) {
    const innerStart = 1 + (r - 1) * radSegs;
    const outerStart = 1 + r * radSegs;
    for (let s = 0; s < radSegs; s += 1) {
      const next = (s + 1) % radSegs;
      const a = innerStart + s;
      const b = innerStart + next;
      const c = outerStart + s;
      const d = outerStart + next;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return { geo, basePos, radiiNorm, angles };
}

function createCurvedTrunkGeo(height: number, radiusBase: number, leanX: number): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.35, height * 0.35, 0.15),
    new THREE.Vector3(leanX * 0.85, height * 0.72, -0.1),
    new THREE.Vector3(leanX, height, 0.08),
  ]);
  const geo = new THREE.TubeGeometry(curve, 10, radiusBase, 8, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(y / Math.max(0.1, height), 0, 1);
    const taper = 1.0 - t * 0.42;
    const center = curve.getPointAt(t);
    pos.setXYZ(
      i,
      center.x + (pos.getX(i) - center.x) * taper,
      y,
      center.z + (pos.getZ(i) - center.z) * taper
    );
  }
  geo.computeVertexNormals();
  return geo;
}

// Emblem decals use buildSculptedEmblemMesh from semiChibiAnime3D.ts (zero 2D canvas).

export class ArenaScene3DController {
  private mountEl: HTMLDivElement;
  private arenaW: number;
  private arenaH: number;
  private wallPad: number;
  private wallTop: number;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private isSoftwareGl: boolean;
  private disposed = false;

  private arenaGroup = new THREE.Group();
  private entitiesGroup = new THREE.Group();
  private obstaclesGroup = new THREE.Group();
  private vfxGroup = new THREE.Group();

  private playerRig: SemiChibiRig3D | null = null;
  private petRig: SemiChibiPetRig3D | null = null;
  private enemyRigs = new Map<number, SemiChibiRig3D>();
  private dyingEnemyRigs = new Map<
    number,
    { rig: SemiChibiRig3D; life: number; maxLife: number }
  >();
  private enemyPetRigs = new Map<
    number,
    {
      rig: SemiChibiPetRig3D;
      petId: string;
      role?: 'harasser' | 'support' | 'flanker';
      roleRing: THREE.Mesh;
      roleMat: THREE.MeshBasicMaterial;
      roleParts: THREE.Group;
      shockwaveRing: THREE.Mesh;
      baseScale: number;
    }
  >();
  private dyingPetRigs = new Map<
    number,
    { rig: SemiChibiPetRig3D; life: number; maxLife: number; baseScale: number }
  >();
  private enemyRoleMap = new Map<number, FighterRoleKind | undefined>();
  private enemyIdentityMap = new Map<number, string>();
  private playerPetShockwave: THREE.Mesh | null = null;
  private safeZoneRing: THREE.Mesh | null = null;
  private safeZoneFill: THREE.Mesh | null = null;
  private aimGuideGroup: THREE.Group | null = null;
  private aimGuideLineMat: THREE.MeshBasicMaterial | null = null;
  private aimGuideHeadMat: THREE.MeshBasicMaterial | null = null;
  private aimGuideLine: THREE.Mesh | null = null;
  private aimGuideHead: THREE.Mesh | null = null;
  private obstacleRoots = new Map<
    string,
    { group: THREE.Group; obs: ArenaObstacle; baseCx: number; baseCz: number }
  >();

  // Dynamic Scene Lighting & Key-Moment Emphasis
  private ambientLight: THREE.AmbientLight;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private momentFlashLight: THREE.PointLight;
  private playerAuraLight: THREE.PointLight;
  private basePlayerAuraColor = '#F59E0B';
  private basePlayerAuraIntensity = 0.72;
  private portalVortexMesh: THREE.Mesh | null = null;
  private portalLight: THREE.PointLight | null = null;
  private portalBannerRing: THREE.Mesh | null = null;
  private waterNodes: Array<{
    group: THREE.Group;
    cx: number;
    cz: number;
    maxRadiusW: number;
    seed: number;
    surfaceGeo: THREE.BufferGeometry;
    basePos: Float32Array;
    radiiNorm: Float32Array;
    angles: Float32Array;
    surfaceMat: THREE.MeshStandardMaterial;
    ripples: THREE.Mesh[];
    glintMesh: THREE.Mesh;
    splashBoost: number;
  }> = [];
  private lavaNodes: Array<{
    group: THREE.Group;
    seed: number;
    magmaGeo: THREE.BufferGeometry;
    basePos: Float32Array;
    radiiNorm: Float32Array;
    angles: Float32Array;
    magmaMat: THREE.MeshStandardMaterial;
    coreMat: THREE.MeshStandardMaterial;
    corePool: THREE.Mesh;
    calderaRim: THREE.Mesh;
    crustRocks: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }>;
    bubbles: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number; speed: number }>;
  }> = [];
  private quicksandNodes: Array<{
    group: THREE.Group;
    seed: number;
    funnelMesh: THREE.Mesh;
    duneMesh: THREE.Mesh;
    swirls: Array<{ mesh: THREE.Mesh; speed: number; phase: number; mat: THREE.MeshBasicMaterial }>;
  }> = [];
  private windRibbonMeshes: Array<{
    mesh: THREE.Mesh;
    baseX: number;
    baseZ: number;
    dirX: number;
    dirZ: number;
    span: number;
    phase: number;
  }> = [];
  private iceNodes: Array<{
    group: THREE.Group;
    seed: number;
    slabMesh: THREE.Mesh;
    frostRing: THREE.Mesh;
    frostMat: THREE.MeshBasicMaterial;
    shardMat: THREE.MeshStandardMaterial;
    shards: Array<{
      mesh: THREE.Mesh;
      baseScaleX: number;
      baseScaleY: number;
      baseScaleZ: number;
      phase: number;
    }>;
  }> = [];
  private shockPadNodes = new Map<
    string,
    { coreMat: THREE.MeshStandardMaterial; ringMat: THREE.MeshBasicMaterial; ring: THREE.Mesh }
  >();
  private ambientMotes: Array<{
    mesh: THREE.Mesh;
    baseX: number;
    baseY: number;
    baseZ: number;
    speed: number;
    phase: number;
    drift: number;
  }> = [];
  private pvpSakuraPetals: Array<{
    mesh: THREE.Mesh;
    baseX: number;
    baseZ: number;
    speed: number;
    phase: number;
    sway: number;
    yStart: number;
  }> = [];
  private pvpBanners: Array<{
    cloth: THREE.Mesh;
    phase: number;
  }> = [];
  private pvpCrystalTops: Array<{
    mesh: THREE.Mesh;
    baseY: number;
    phase: number;
  }> = [];

  // Camera framing & key-moment kinetic focus timers
  private camDist = 34;
  private camCenterZ = 0.45;
  private camElevDeg = 51.5;
  private camPortraitBiasZ = 0;
  private smoothCamTargetX = 0;
  private smoothCamTargetZ = 0.45;
  private smoothCamZoom = 1;
  private roomEnterTimer = 0;
  private bossIntroTimer = 0;
  private portalFocusTimer = 0;
  private celebrationFlashTimer = 0;
  private prevPortalOpen = false;
  private prevBossPhase2 = false;
  private lastSyncAnimTime = 0;
  private vpW = 420;
  private vpH = 740;
  private lastThemeKey = '';
  private currentTheme: ArenaBiomeTheme | null = null;
  private finisherFlashTimer = 0;
  private activeMode: 'salas' | 'torre' = 'salas';
  private towerStairSteps: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshStandardMaterial;
    stripMat: THREE.MeshBasicMaterial;
  }> = [];
  private towerCloudBanks: Array<{
    group: THREE.Group;
    baseX: number;
    baseY: number;
    baseZ: number;
    speed: number;
    phase: number;
  }> = [];
  private stairRevealProgress = 0;
  private obstacleNodeMap = new Map<
    string,
    {
      group: THREE.Group;
      maxHp: number;
      lastHpPct: number;
      lastRicochetCount: number;
      hitShakeTimer: number;
      ricochetFlashTimer: number;
      destroyedHandled: boolean;
      baseX: number;
      baseZ: number;
      pillarMeshes: THREE.Mesh[];
      stoneMats: THREE.MeshStandardMaterial[];
      accentMat?: THREE.MeshStandardMaterial;
    }
  >();
  private iceTrailCursor = 0;
  private iceTrailPool: Array<{
    group: THREE.Group;
    plateMat: THREE.MeshBasicMaterial;
    sparkMat: THREE.MeshBasicMaterial;
    life: number;
    maxLife: number;
  }> = [];
  private rockShatterCursor = 0;
  private rockShatterPool: Array<{
    group: THREE.Group;
    chunks: Array<{
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      rx: number;
      ry: number;
    }>;
    dustRing: THREE.Mesh;
    dustMat: THREE.MeshBasicMaterial;
    chunkMat: THREE.MeshStandardMaterial;
    life: number;
    maxLife: number;
  }> = [];
  private playerBurnGroup: THREE.Group | null = null;
  private playerBurnFlames: THREE.Mesh[] = [];
  private playerBurnFlameMat: THREE.MeshBasicMaterial | null = null;
  private playerBurnCoreMat: THREE.MeshBasicMaterial | null = null;
  private justDodgeRingMesh: THREE.Mesh | null = null;
  private justDodgeRingMat: THREE.MeshBasicMaterial | null = null;
  private clashVfxGroup: THREE.Group | null = null;
  private clashCoreMat: THREE.MeshBasicMaterial | null = null;
  private clashHaloMat: THREE.MeshBasicMaterial | null = null;
  private clashRingA: THREE.Mesh | null = null;
  private clashRingB: THREE.Mesh | null = null;
  private clashGroundRing: THREE.Mesh | null = null;

  // Target reticle
  private reticleMesh: THREE.Mesh;

  // Pooled 3D VFX meshes (zero GC)
  private projectilePool: Array<{
    group: THREE.Group;
    core: THREE.Mesh;
    glow: THREE.Mesh;
    tail: THREE.Mesh;
    ring: THREE.Mesh;
    ring2: THREE.Mesh;
    slash: THREE.Mesh;
    slashCore: THREE.Mesh;
    coreMat: THREE.MeshBasicMaterial;
    glowMat: THREE.MeshBasicMaterial;
    tailMat: THREE.MeshBasicMaterial;
  }> = [];
  private telegraphPool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
  }> = [];
  private laneTelegraphPool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
  }> = [];
  private sweepBeamPool: Array<{
    group: THREE.Group;
    coreMat: THREE.MeshBasicMaterial;
    glowMat: THREE.MeshBasicMaterial;
    sheathMat: THREE.MeshBasicMaterial;
  }> = [];
  private particlePool: Array<{
    group: THREE.Group;
    coreMesh: THREE.Mesh;
    coreMat: THREE.MeshBasicMaterial;
    streakMesh: THREE.Mesh;
    streakMat: THREE.MeshBasicMaterial;
    flareSprite: THREE.Sprite;
    flareMat: THREE.SpriteMaterial;
    prevWX: number;
    prevWZ: number;
    hasPrev: boolean;
  }> = [];
  private dashTrailTimer = 0;
  private rivalDashTrailTimer = 0;
  private dashTrailCursor = 0;
  private dashTrailPool: Array<{
    group: THREE.Group;
    bodyMat: THREE.MeshBasicMaterial;
    ringMat: THREE.MeshBasicMaterial;
    streakMat: THREE.MeshBasicMaterial;
    life: number;
    maxLife: number;
  }> = [];
  private meteorPool: Array<{
    group: THREE.Group;
    outerRing: THREE.Mesh;
    closingRing: THREE.Mesh;
    bullseyeRing: THREE.Mesh;
    innerDisc: THREE.Mesh;
    crossA: THREE.Mesh;
    crossB: THREE.Mesh;
    boulder: THREE.Group;
    outerMat: THREE.MeshBasicMaterial;
    closingMat: THREE.MeshBasicMaterial;
    bullseyeMat: THREE.MeshBasicMaterial;
    innerMat: THREE.MeshBasicMaterial;
    flameMat: THREE.MeshBasicMaterial;
  }> = [];
  private koBurstCursor = 0;
  private koBurstPool: Array<{
    group: THREE.Group;
    ringMat: THREE.MeshBasicMaterial;
    outerRingMat: THREE.MeshBasicMaterial;
    pillarMat: THREE.MeshBasicMaterial;
    flashMat: THREE.SpriteMaterial;
    innerRing: THREE.Mesh;
    outerRing: THREE.Mesh;
    pillar: THREE.Mesh;
    flashSprite: THREE.Sprite;
    life: number;
    maxLife: number;
  }> = [];
  private kiShockCursor = 0;
  private kiShockPool: Array<{
    group: THREE.Group;
    innerRing: THREE.Mesh;
    outerRing: THREE.Mesh;
    flashSprite: THREE.Sprite;
    innerMat: THREE.MeshBasicMaterial;
    outerMat: THREE.MeshBasicMaterial;
    flashMat: THREE.SpriteMaterial;
    life: number;
    maxLife: number;
    baseScale: number;
  }> = [];
  private spawnedKiShockKeys = new Set<string>();
  private clashBurstCursor = 0;
  private clashBurstPool: Array<{
    group: THREE.Group;
    ringTiltA: THREE.Mesh;
    ringTiltB: THREE.Mesh;
    ringGround: THREE.Mesh;
    ringMatA: THREE.MeshBasicMaterial;
    ringMatB: THREE.MeshBasicMaterial;
    ringMatGround: THREE.MeshBasicMaterial;
    flareSprite: THREE.Sprite;
    flareMat: THREE.SpriteMaterial;
    shardMatA: THREE.MeshBasicMaterial;
    shardMatB: THREE.MeshBasicMaterial;
    shardMatGold: THREE.MeshBasicMaterial;
    shards: Array<{
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      rx: number;
      ry: number;
      rz: number;
      baseScale: number;
    }>;
    arcRingMat: THREE.MeshBasicMaterial;
    arcRing: THREE.Mesh;
    life: number;
    maxLife: number;
    baseScale: number;
  }> = [];
  private spawnedClashKeys = new Set<string>();
  private clashPulseCooldown = 0;
  private kiFlashTimer = 0;
  private kiFlashMax = 0.22;
  private kiFlashColor = new THREE.Color('#FACC15');
  private kiFlashPos = new THREE.Vector3();
  private dustPuffCursor = 0;
  private dustPuffPool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshToonMaterial;
    vx: number;
    vy: number;
    vz: number;
    life: number;
    maxLife: number;
    baseScale: number;
  }> = [];
  private impactZoomTimer = 0;
  private impactZoomMax = 0.26;
  private impactZoomStrength = 0;
  private dojoTheme: DojoThemeId = 'sunset';
  private prevPlayerRoundPose: 'none' | 'victory' | 'defeat' = 'none';
  private prevOppRoundPose = new Map<number, 'none' | 'victory' | 'defeat'>();
  private playerRoundPoseTimer = 0;
  private playerRoundDustStep = 0;
  private oppRoundPoseTimers = new Map<number, number>();
  private oppRoundDustSteps = new Map<number, number>();
  private terrainContactCursor = 0;
  private terrainContactPool: Array<{
    group: THREE.Group;
    ring: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
    droplets: THREE.Mesh[];
    dropMat: THREE.MeshBasicMaterial;
    life: number;
    maxLife: number;
    riseScale: number;
  }> = [];
  private berryPool: Array<{
    group: THREE.Group;
    fruitGroup: THREE.Group;
    bodyMat: THREE.MeshToonMaterial;
    auraMat: THREE.MeshBasicMaterial;
    ringMesh: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
  }> = [];
  private playerBeamPool: Array<{
    group: THREE.Group;
    coreMesh: THREE.Mesh;
    sheathMesh: THREE.Mesh;
    muzzleOrb: THREE.Mesh;
    tipOrb: THREE.Mesh;
    muzzleFlare: THREE.Mesh;
    helixMeshA: THREE.Mesh;
    helixMeshB: THREE.Mesh;
    waveRings: THREE.Mesh[];
    twinRailA: THREE.Mesh;
    twinRailB: THREE.Mesh;
    coreMat: THREE.MeshBasicMaterial;
    sheathMat: THREE.MeshBasicMaterial;
    ringMat: THREE.MeshBasicMaterial;
  }> = [];
  private playerClonePool: Array<{
    group: THREE.Group;
    bodyGroup: THREE.Group;
    headMat: THREE.MeshToonMaterial;
    auraMat: THREE.MeshBasicMaterial;
    auraRing: THREE.Mesh;
    bladeMesh: THREE.Mesh;
    armL: THREE.Mesh;
    armR: THREE.Mesh;
  }> = [];
  private techAuraPool: Array<{
    group: THREE.Group;
    groundRing: THREE.Mesh;
    wallCyl: THREE.Mesh;
    helixRing: THREE.Mesh;
    petalGroup: THREE.Group;
    ringMat: THREE.MeshBasicMaterial;
    wallMat: THREE.MeshBasicMaterial;
    accentMat: THREE.MeshBasicMaterial;
  }> = [];
  private techImpactPool: Array<{
    group: THREE.Group;
    ringMesh: THREE.Mesh;
    outerRingMesh: THREE.Mesh;
    domeMesh: THREE.Mesh;
    crossA: THREE.Mesh;
    crossB: THREE.Mesh;
    pillarMesh: THREE.Mesh;
    flashSprite: THREE.Sprite;
    poofOrbs: THREE.Mesh[];
    ringMat: THREE.MeshBasicMaterial;
    outerRingMat: THREE.MeshBasicMaterial;
    coreMat: THREE.MeshBasicMaterial;
    accentMat: THREE.MeshBasicMaterial;
    flashMat: THREE.SpriteMaterial;
  }> = [];

  private lastPlayerWX = 0;
  private lastPlayerWZ = 0;
  private lastPlayerYaw = Math.PI * 0.5;
  private isPvpDuel = false;
  private playerStandee: AnimeStandeeRig25D | null = null;
  private oppStandees = new Map<number, AnimeStandeeRig25D>();
  private craterPool: THREE.Mesh[] = [];
  private craterCursor = 0;
  private stampedImpactKeys = new Set<string>();
  private reducedMotion = false;
  private reducedMotionMql: MediaQueryList | null = null;
  private readonly handleReducedMotionChange = (ev: MediaQueryListEvent): void => {
    this.reducedMotion = ev.matches;
  };
  private readonly handleContextLost = (ev: Event): void => {
    ev.preventDefault();
  };
  private readonly handleContextRestored = (): void => {
    if (this.disposed) return;
    this.resize();
    this.renderer.render(this.scene, this.camera);
  };
  private readonly tmpColorA = new THREE.Color();
  private readonly tmpColorB = new THREE.Color();
  private readonly tmpFacePos = new THREE.Vector3();
  private blendHexColor(baseHex: string, targetHex: string, t: number): THREE.Color {
    return this.tmpColorA.set(baseHex).lerp(this.tmpColorB.set(targetHex), t).clone();
  }
  private combatAtmosphere: CombatAtmosphere3D | null = null;
  private transformGroup: THREE.Group | null = null;
  private transformPillar: THREE.Mesh | null = null;
  private transformPillarMat: THREE.MeshBasicMaterial | null = null;
  private transformCore: THREE.Mesh | null = null;
  private transformCoreMat: THREE.MeshBasicMaterial | null = null;
  private transformRingA: THREE.Mesh | null = null;
  private transformRingAMat: THREE.MeshBasicMaterial | null = null;
  private transformRingB: THREE.Mesh | null = null;
  private transformRingBMat: THREE.MeshBasicMaterial | null = null;
  private transformMotes: THREE.Mesh[] = [];
  private transformMoteMat: THREE.MeshBasicMaterial | null = null;
  private transformWaveRing: THREE.Mesh | null = null;
  private transformWaveMat: THREE.MeshBasicMaterial | null = null;
  private ultimateGroup: THREE.Group | null = null;
  private ultimatePillar: THREE.Mesh | null = null;
  private ultimatePillarMat: THREE.MeshBasicMaterial | null = null;
  private ultimateGroundRing: THREE.Mesh | null = null;
  private ultimateGroundRingMat: THREE.MeshBasicMaterial | null = null;
  private ultimateTorus: THREE.Mesh | null = null;
  private ultimateTorusMat: THREE.MeshBasicMaterial | null = null;

  constructor(config: ArenaSceneInitConfig) {
    this.mountEl = config.mountEl;
    this.arenaW = config.arenaW;
    this.arenaH = config.arenaH;
    this.wallPad = config.wallPad;
    this.wallTop = config.wallTop;
    this.isPvpDuel = Boolean(config.isPvpDuel);
    this.dojoTheme = config.dojoTheme || 'sunset';
    this.camCenterZ =
      ((config.wallTop + config.arenaH - config.wallPad) * 0.5 -
        config.arenaH * 0.5) *
      WORLD_SCALE;

    this.isSoftwareGl = false;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
        preserveDrawingBuffer: true,
      });
    } catch {
      config.onWebGlFallback?.();
      throw new Error('WebGL unavailable');
    }

    this.isSoftwareGl = isSoftwareWebGLContext(renderer.getContext());
    this.renderer = renderer;
    setFaceAtlasMaxAnisotropy(renderer.capabilities.getMaxAnisotropy() || 8);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = this.isPvpDuel ? 1.0 : 0.96;
    renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 3)
    );
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    this.mountEl.appendChild(renderer.domElement);

    renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene = new THREE.Scene();
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.reducedMotionMql = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reducedMotion = this.reducedMotionMql.matches;
      if (typeof this.reducedMotionMql.addEventListener === 'function') {
        this.reducedMotionMql.addEventListener('change', this.handleReducedMotionChange);
      }
    }
    this.combatAtmosphere = new CombatAtmosphere3D(this.scene);

    // Environment PBR reflections via RoomEnvironment
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      this.envRT = pmrem.fromScene(roomEnv, 0.04);
      this.scene.environment = this.envRT.texture;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      // Safe fallback lighting still illuminates PBR cleanly
    }

    // 48 deg FOV + 49.5 deg overhead Archero angle showcases full arena, walls, obstacles & compact 3D chibis cleanly
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.5, 220);

    // Studio 3-point anime lighting: luminous faces, crisp hair highlights, vivid outfits & sharp rim separation
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.28);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x332822, 0.58);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff4e0, 1.65);
    this.keyLight.position.set(9, 21, 14);
    this.keyLight.target.position.set(0, 0, this.camCenterZ);
    this.scene.add(this.keyLight.target);
    this.keyLight.castShadow = true;
    const shadowRes = this.isSoftwareGl ? 1024 : 2048;
    this.keyLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.keyLight.shadow.radius = 2.6;
    this.keyLight.shadow.camera.near = 4;
    this.keyLight.shadow.camera.far = 65;
    this.keyLight.shadow.camera.left = -16;
    this.keyLight.shadow.camera.right = 16;
    this.keyLight.shadow.camera.top = 21;
    this.keyLight.shadow.camera.bottom = -21;
    this.keyLight.shadow.bias = -0.00035;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 1.55);
    this.rimLight.position.set(-12, 11, -16);
    this.scene.add(this.rimLight);

    // Stronger camera-side fill light keeps faces & eyes crisp and brightly readable in all modes
    this.fillLight = new THREE.DirectionalLight(0xfff0dc, 0.78);
    this.fillLight.position.set(-2, 10, 22);
    this.scene.add(this.fillLight);

    this.momentFlashLight = new THREE.PointLight('#FACC15', 0, 22);
    this.momentFlashLight.position.set(0, 4.5, -2);
    this.scene.add(this.momentFlashLight);

    this.playerAuraLight = new THREE.PointLight(
      config.playerMeta.profile.auraColor || '#38BDF8',
      config.playerMeta.stageIndex > 0 ? 1.05 : 0.65,
      6.8
    );
    this.playerAuraLight.position.set(0, 0.55, -0.55);
    this.scene.add(this.playerAuraLight);

    this.scene.add(this.arenaGroup);
    this.scene.add(this.obstaclesGroup);
    this.scene.add(this.entitiesGroup);
    this.scene.add(this.vfxGroup);

    // Target lock reticle (sculpted flat ring plate, zero PlaneGeometry / Canvas)
    const retMat = new THREE.MeshBasicMaterial({
      map: getRadialGlowDataTexture('ring'),
      color: '#FACC15',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.reticleMesh = new THREE.Mesh(
      createSculptedDiscPlateGeo(0.55, 0.55, 0.012, 22),
      retMat
    );
    this.reticleMesh.position.y = 0.06;
    this.reticleMesh.visible = false;
    this.vfxGroup.add(this.reticleMesh);

    this.initPools();
    if (this.isPvpDuel) {
      const craterGeo = this.createFlatQuadXYGeo(2.35, 2.35);
      const craterTex = getScorchCraterTexture();
      for (let i = 0; i < 12; i += 1) {
        const cm = new THREE.Mesh(
          craterGeo,
          new THREE.MeshBasicMaterial({
            map: craterTex,
            transparent: true,
            opacity: 0.86,
            depthWrite: false,
          })
        );
        cm.rotation.x = -Math.PI / 2;
        cm.position.y = 0.015 + i * 0.0005;
        cm.visible = false;
        this.arenaGroup.add(cm);
        this.craterPool.push(cm);
      }
    }
    this.rebuildBiomeEnvironment(
      config.theme,
      config.portalOpen,
      config.mode || 'salas',
      config.roomNumber || 1
    );
    this.rebuildObstacles(config.obstacles);
    this.setPlayerAndPet(config.playerMeta, config.equippedPet);
    this.resize();
  }

  private toWorldX(px: number): number {
    return (px - this.arenaW * 0.5) * WORLD_SCALE;
  }

  private toWorldZ(py: number): number {
    return (py - this.arenaH * 0.5) * WORLD_SCALE;
  }

  private createAnnulusXYGeo(
    innerR: number,
    outerR: number,
    segs = 28,
    thetaStart = 0,
    thetaLen = Math.PI * 2
  ): THREE.BufferGeometry {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= segs; i += 1) {
      const u = i / segs;
      const a = thetaStart + u * thetaLen;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      positions.push(ca * innerR, sa * innerR, 0);
      uvs.push(0.5 + ca * 0.5 * (innerR / Math.max(0.001, outerR)), 0.5 + sa * 0.5 * (innerR / Math.max(0.001, outerR)));
      positions.push(ca * outerR, sa * outerR, 0);
      uvs.push(0.5 + ca * 0.5, 0.5 + sa * 0.5);
    }
    for (let i = 0; i < segs; i += 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, d, a, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  private createDiscXYGeo(radius: number, segs = 24): THREE.BufferGeometry {
    const positions: number[] = [0, 0, 0];
    const uvs: number[] = [0.5, 0.5];
    const indices: number[] = [];
    for (let i = 0; i <= segs; i += 1) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      positions.push(ca * radius, sa * radius, 0);
      uvs.push(0.5 + ca * 0.5, 0.5 + sa * 0.5);
    }
    for (let i = 1; i <= segs; i += 1) {
      indices.push(0, i, i + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  private createFlatQuadXYGeo(w: number, h: number): THREE.BufferGeometry {
    const hw = w * 0.5;
    const hh = h * 0.5;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [-hw, -hh, 0, hw, -hh, 0, hw, hh, 0, -hw, hh, 0],
        3
      )
    );
    geo.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)
    );
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.computeVertexNormals();
    return geo;
  }

  private initPools(): void {
    const orbGeo = createSculptedOrbGeo(1, 1, 1, 14, 10);
    const tailWakeGeo = createSculptedSpireGeo(0.66, 0.66, 2.8, 10, 0);
    tailWakeGeo.translate(0, -1.4, 0);
    tailWakeGeo.rotateX(-Math.PI / 2);
    const orbRingGeo = createSculptedRingGeo(1.38, 0.12, 22, 0.9);
    const crescentGeo = createSculptedCrescentGeo(1.1, 0.14);
    crescentGeo.rotateX(Math.PI / 2);
    const ringGeo = this.createAnnulusXYGeo(0.75, 1, 28);
    const planeGeo = this.createFlatQuadXYGeo(1, 1);

    for (let i = 0; i < 64; i += 1) {
      const group = new THREE.Group();
      const coreMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
      const glowMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.84,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const tailMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const core = new THREE.Mesh(orbGeo, coreMat);
      const glow = new THREE.Mesh(orbGeo, glowMat);
      glow.scale.setScalar(1.82);
      const tail = new THREE.Mesh(tailWakeGeo, tailMat);
      tail.position.z = -1.35;
      const ring = new THREE.Mesh(orbRingGeo, glowMat);
      ring.visible = false;
      const ring2 = new THREE.Mesh(orbRingGeo, coreMat);
      ring2.scale.setScalar(0.84);
      ring2.visible = false;
      const slash = new THREE.Mesh(crescentGeo, glowMat);
      slash.visible = false;
      const slashCore = new THREE.Mesh(crescentGeo, coreMat);
      slashCore.scale.set(0.92, 0.72, 0.62);
      slashCore.position.z = 0.14;
      slashCore.visible = false;
      group.add(tail, glow, core, ring, ring2, slash, slashCore);
      group.visible = false;
      this.vfxGroup.add(group);
      this.projectilePool.push({
        group,
        core,
        glow,
        tail,
        ring,
        ring2,
        slash,
        slashCore,
        coreMat,
        glowMat,
        tailMat,
      });
    }

    for (let i = 0; i < 14; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#EF4444',
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(i < 10 ? ringGeo : planeGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.06;
      mesh.visible = false;
      this.vfxGroup.add(mesh);
      this.telegraphPool.push({ mesh, mat });
    }

    const laneGeo = this.createFlatQuadXYGeo(1, 1);
    laneGeo.rotateX(-Math.PI / 2);
    laneGeo.translate(0.5, 0, 0);
    for (let i = 0; i < 12; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#EF4444',
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(laneGeo, mat);
      mesh.position.y = 0.065;
      mesh.visible = false;
      this.vfxGroup.add(mesh);
      this.laneTelegraphPool.push({ mesh, mat });
    }

    const makeBeamXGeo = (r: number) => {
      const g = createSculptedLoftGeo(
        [
          { y: -0.5, rx: r, rz: r },
          { y: 0, rx: r * 1.04, rz: r * 1.04 },
          { y: 0.5, rx: r, rz: r },
        ],
        12
      );
      g.rotateZ(-Math.PI / 2);
      g.translate(0.5, 0, 0);
      return g;
    };
    const beamCoreGeo = makeBeamXGeo(0.14);
    const beamGlowGeo = makeBeamXGeo(0.32);
    const beamSheathGeo = makeBeamXGeo(0.52);
    for (let i = 0; i < 2; i += 1) {
      const group = new THREE.Group();
      const coreMat = new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.96,
      });
      const glowMat = new THREE.MeshBasicMaterial({
        color: '#EF4444',
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sheathMat = new THREE.MeshBasicMaterial({
        color: '#FDE047',
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const core = new THREE.Mesh(beamCoreGeo, coreMat);
      const glow = new THREE.Mesh(beamGlowGeo, glowMat);
      const sheath = new THREE.Mesh(beamSheathGeo, sheathMat);
      group.add(sheath, glow, core);
      group.visible = false;
      this.vfxGroup.add(group);
      this.sweepBeamPool.push({ group, coreMat, glowMat, sheathMat });
    }

    // Pooled multi-layered 3D Ki Sparks (core orb + directional energy streak + dynamic star flare sprite)
    const kiSparkStreakGeo = createSculptedLoftGeo(
      [
        { y: -1.15, rx: 0.08, rz: 0.08 },
        { y: 0.0, rx: 0.42, rz: 0.42 },
        { y: 0.85, rx: 0.14, rz: 0.14 },
      ],
      6
    );
    kiSparkStreakGeo.rotateX(Math.PI / 2);
    const kiStarTex = getRadialGlowDataTexture('star');
    const kiRingTex = getRadialGlowDataTexture('ring');
    for (let i = 0; i < 84; i += 1) {
      const group = new THREE.Group();
      const coreMat = new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const streakMat = new THREE.MeshBasicMaterial({
        color: '#FACC15',
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const flareMat = new THREE.SpriteMaterial({
        color: '#FACC15',
        map: kiStarTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coreMesh = new THREE.Mesh(orbGeo, coreMat);
      const streakMesh = new THREE.Mesh(kiSparkStreakGeo, streakMat);
      streakMesh.visible = false;
      const flareSprite = new THREE.Sprite(flareMat);
      flareSprite.scale.setScalar(2.6);
      group.add(streakMesh, coreMesh, flareSprite);
      group.visible = false;
      this.vfxGroup.add(group);
      this.particlePool.push({
        group,
        coreMesh,
        coreMat,
        streakMesh,
        streakMat,
        flareSprite,
        flareMat,
        prevWX: 0,
        prevWZ: 0,
        hasPrev: false,
      });
    }

    // Pooled dynamic Ki Shockwave + Star Flash Bursts (triggered on fresh impacts & KO)
    const kiShockPlaneGeo = new THREE.PlaneGeometry(2.2, 2.2);
    for (let i = 0; i < 10; i += 1) {
      const group = new THREE.Group();
      const innerMat = new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        map: kiRingTex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const outerMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        map: kiRingTex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const flashMat = new THREE.SpriteMaterial({
        color: '#FFFFFF',
        map: kiStarTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const innerRing = new THREE.Mesh(kiShockPlaneGeo, innerMat);
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = 0.06;
      const outerRing = new THREE.Mesh(kiShockPlaneGeo, outerMat);
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 0.08;
      const flashSprite = new THREE.Sprite(flashMat);
      flashSprite.position.y = 0.65;
      group.add(innerRing, outerRing, flashSprite);
      group.visible = false;
      this.vfxGroup.add(group);
      this.kiShockPool.push({
        group,
        innerRing,
        outerRing,
        flashSprite,
        innerMat,
        outerMat,
        flashMat,
        life: 0,
        maxLife: 0.34,
        baseScale: 1,
      });
    }

    // Pooled procedural 3D Special-Attack Clash Bursts (zero GC, dual opposing colors, 14 ballistic energy shards)
    const clashRingGeo = createSculptedRingGeo(0.92, 0.085, 28, 0.85);
    const clashGroundGeo = this.createAnnulusXYGeo(0.62, 1.05, 32);
    const clashArcGeo = createSculptedBoltGeo(0.75, 0.1);
    const clashShardGeo = createSculptedLoftGeo(
      [
        { y: -0.34, rx: 0.03, rz: 0.03 },
        { y: -0.05, rx: 0.11, rz: 0.08 },
        { y: 0.26, rx: 0.06, rz: 0.045 },
        { y: 0.44, rx: 0.015, rz: 0.015 },
      ],
      6
    );
    clashShardGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 6; i += 1) {
      const group = new THREE.Group();
      const ringMatA = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ringMatB = new THREE.MeshBasicMaterial({
        color: '#F97316',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ringMatGround = new THREE.MeshBasicMaterial({
        color: '#FDE047',
        map: kiRingTex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const arcRingMat = new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const flareMat = new THREE.SpriteMaterial({
        color: '#FFFFFF',
        map: kiStarTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const shardMatA = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const shardMatB = new THREE.MeshBasicMaterial({
        color: '#F97316',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const shardMatGold = new THREE.MeshBasicMaterial({
        color: '#FDE047',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const ringTiltA = new THREE.Mesh(clashRingGeo, ringMatA);
      ringTiltA.position.y = 0.85;
      const ringTiltB = new THREE.Mesh(clashRingGeo, ringMatB);
      ringTiltB.position.y = 0.85;
      const ringGround = new THREE.Mesh(clashGroundGeo, ringMatGround);
      ringGround.rotation.x = -Math.PI / 2;
      ringGround.position.y = 0.09;
      const arcRing = new THREE.Mesh(clashArcGeo, arcRingMat);
      arcRing.position.y = 0.85;
      const flareSprite = new THREE.Sprite(flareMat);
      flareSprite.position.y = 0.85;
      group.add(ringTiltA, ringTiltB, ringGround, arcRing, flareSprite);

      const shards: Array<{
        mesh: THREE.Mesh;
        vx: number;
        vy: number;
        vz: number;
        rx: number;
        ry: number;
        rz: number;
        baseScale: number;
      }> = [];
      for (let s = 0; s < 14; s += 1) {
        const sMat = s % 3 === 0 ? shardMatA : s % 3 === 1 ? shardMatB : shardMatGold;
        const mesh = new THREE.Mesh(clashShardGeo, sMat);
        mesh.visible = false;
        group.add(mesh);
        shards.push({
          mesh,
          vx: 0,
          vy: 0,
          vz: 0,
          rx: 0,
          ry: 0,
          rz: 0,
          baseScale: 1,
        });
      }

      group.visible = false;
      this.vfxGroup.add(group);
      this.clashBurstPool.push({
        group,
        ringTiltA,
        ringTiltB,
        ringGround,
        ringMatA,
        ringMatB,
        ringMatGround,
        flareSprite,
        flareMat,
        shardMatA,
        shardMatB,
        shardMatGold,
        shards,
        arcRingMat,
        arcRing,
        life: 0,
        maxLife: 0.56,
        baseScale: 1,
      });
    }

    // Pooled cel-shaded anime dust puffs for KO floor impacts, stunt landings & heavy dodges
    const dustPuffGeo = createSculptedOrbGeo(0.28, 0.22, 0.28, 8, 6);
    const dustRamp = getToonRampTexture(3);
    for (let i = 0; i < 24; i += 1) {
      const mat = new THREE.MeshToonMaterial({
        color: '#E5D5C5',
        gradientMap: dustRamp,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(dustPuffGeo, mat);
      mesh.visible = false;
      this.vfxGroup.add(mesh);
      this.dustPuffPool.push({
        mesh,
        mat,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.45,
        baseScale: 1,
      });
    }

    // Pooled 3D Dash Afterimage & Motion Streak Trail (zero GC, sculpted anime silhouette)
    const ghostHeadGeo = createSculptedAnimeHeadGeo('balanced');
    const ghostBodyGeo = createSculptedLoftGeo(
      [
        { y: -0.24, rx: 0.16, rz: 0.14 },
        { y: 0, rx: 0.25, rz: 0.21 },
        { y: 0.24, rx: 0.2, rz: 0.17 },
      ],
      12
    );
    const ghostRingGeo = this.createAnnulusXYGeo(0.52, 0.82, 22);
    const dashStreakGeo = createSculptedSpireGeo(0.46, 0.46, 1.9, 10, 0);
    dashStreakGeo.translate(0, -0.95, 0);
    dashStreakGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 10; i += 1) {
      const group = new THREE.Group();
      const bodyMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#E0F2FE',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const streakMat = new THREE.MeshBasicMaterial({
        color: '#7DD3FC',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const gHead = new THREE.Mesh(ghostHeadGeo, bodyMat);
      gHead.position.y = 1.15;
      const gBody = new THREE.Mesh(ghostBodyGeo, bodyMat);
      gBody.position.y = 0.56;
      const gRing = new THREE.Mesh(ghostRingGeo, ringMat);
      gRing.rotation.x = -Math.PI / 2;
      gRing.position.y = 0.05;
      const gStreak = new THREE.Mesh(dashStreakGeo, streakMat);
      gStreak.position.set(0, 0.65, -0.78);
      group.add(gStreak, gHead, gBody, gRing);
      group.visible = false;
      this.vfxGroup.add(group);
      this.dashTrailPool.push({ group, bodyMat, ringMat, streakMat, life: 0, maxLife: 0.26 });
    }

    // Pooled 3D Falling Meteorites + Clear Ground Target Telegraph with Closing Timing Ring
    const meteorCoreGeo = createOrganicBoulderGeo(0.52, 0.56, 0.52, 3.1, 1);
    const meteorAuraGeo = createOrganicBoulderGeo(0.66, 0.76, 0.66, 5.4, 1);
    const meteorTailGeo = createSculptedSpireGeo(0.48, 0.48, 1.8, 10, 0);
    meteorTailGeo.translate(0, -0.9, 0);
    const meteorDiscGeo = this.createDiscXYGeo(1, 28);
    const meteorRingGeo = this.createAnnulusXYGeo(0.86, 1.0, 32);
    const meteorClosingGeo = this.createAnnulusXYGeo(0.84, 0.99, 32);
    const meteorBullseyeGeo = this.createAnnulusXYGeo(0.24, 0.36, 24);
    const crossGeo = this.createFlatQuadXYGeo(1.78, 0.075);
    const coreRockMat = new THREE.MeshStandardMaterial({
      color: '#292524',
      roughness: 0.85,
      metalness: 0.12,
      emissive: '#9A3412',
      emissiveIntensity: 0.75,
    });
    for (let i = 0; i < 8; i += 1) {
      const group = new THREE.Group();
      const outerMat = new THREE.MeshBasicMaterial({
        color: '#EF4444',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const closingMat = new THREE.MeshBasicMaterial({
        color: '#FDE047',
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const bullseyeMat = new THREE.MeshBasicMaterial({
        color: '#FEF08A',
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const innerMat = new THREE.MeshBasicMaterial({
        color: '#F97316',
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const flameMat = new THREE.MeshBasicMaterial({
        color: '#FACC15',
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      const outerRing = new THREE.Mesh(meteorRingGeo, outerMat);
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 0.06;

      const closingRing = new THREE.Mesh(meteorClosingGeo, closingMat);
      closingRing.rotation.x = -Math.PI / 2;
      closingRing.position.y = 0.072;

      const bullseyeRing = new THREE.Mesh(meteorBullseyeGeo, bullseyeMat);
      bullseyeRing.rotation.x = -Math.PI / 2;
      bullseyeRing.position.y = 0.075;

      const innerDisc = new THREE.Mesh(meteorDiscGeo, innerMat);
      innerDisc.rotation.x = -Math.PI / 2;
      innerDisc.position.y = 0.055;

      const crossA = new THREE.Mesh(crossGeo, outerMat);
      crossA.rotation.x = -Math.PI / 2;
      crossA.position.y = 0.065;

      const crossB = new THREE.Mesh(crossGeo, outerMat);
      crossB.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
      crossB.position.y = 0.065;

      const boulder = new THREE.Group();
      const rockMesh = new THREE.Mesh(meteorCoreGeo, coreRockMat);
      const auraMesh = new THREE.Mesh(meteorAuraGeo, flameMat);
      const tailMesh = new THREE.Mesh(meteorTailGeo, flameMat);
      tailMesh.position.y = 1.05;
      boulder.add(rockMesh, auraMesh, tailMesh);

      group.add(
        outerRing,
        innerDisc,
        crossA,
        crossB,
        closingRing,
        bullseyeRing,
        boulder
      );
      group.visible = false;
      this.vfxGroup.add(group);
      this.meteorPool.push({
        group,
        outerRing,
        closingRing,
        bullseyeRing,
        innerDisc,
        crossA,
        crossB,
        boulder,
        outerMat,
        closingMat,
        bullseyeMat,
        innerMat,
        flameMat,
      });
    }

    // Pooled 3D Enemy-Defeat KO Shockwave & Energy Burst (zero GC)
    const koRingGeo = this.createAnnulusXYGeo(0.45, 0.92, 26);
    const koPillarGeo = createSculptedLoftGeo(
      [
        { y: -1.1, rx: 0.52, rz: 0.52 },
        { y: 1.1, rx: 0.28, rz: 0.28 },
      ],
      12
    );
    for (let i = 0; i < 6; i += 1) {
      const group = new THREE.Group();
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#FACC15',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const outerRingMat = new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        map: kiRingTex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pillarMat = new THREE.MeshBasicMaterial({
        color: '#FB923C',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const flashMat = new THREE.SpriteMaterial({
        color: '#FDE047',
        map: kiStarTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const koRing = new THREE.Mesh(koRingGeo, ringMat);
      koRing.rotation.x = -Math.PI / 2;
      koRing.position.y = 0.08;
      const koOuterRing = new THREE.Mesh(kiShockPlaneGeo, outerRingMat);
      koOuterRing.rotation.x = -Math.PI / 2;
      koOuterRing.position.y = 0.095;
      const koPillar = new THREE.Mesh(koPillarGeo, pillarMat);
      koPillar.position.y = 1.1;
      const koFlash = new THREE.Sprite(flashMat);
      koFlash.position.y = 0.72;
      group.add(koRing, koPillar, koOuterRing, koFlash);
      group.visible = false;
      this.vfxGroup.add(group);
      this.koBurstPool.push({
        group,
        ringMat,
        outerRingMat,
        pillarMat,
        flashMat,
        innerRing: koRing,
        outerRing: koOuterRing,
        pillar: koPillar,
        flashSprite: koFlash,
        life: 0,
        maxLife: 0.38,
      });
    }

    // Pooled 3D Player Technique Beams (Kamehameha sky-blue/white ray + helical plasma ribbons + wave rings + tip flare + Final Flash twin rails)
    const pBeamCoreGeo = makeBeamXGeo(0.24);
    const pBeamSheathGeo = makeBeamXGeo(0.56);
    const pBeamTwinGeo = makeBeamXGeo(0.14);
    const pBeamWaveGeo = createSculptedRingGeo(0.62, 0.11, 20, 0.9);
    pBeamWaveGeo.rotateY(Math.PI / 2);
    const pBeamMuzzleGeo = createSculptedOrbGeo(0.62, 0.62, 0.62, 12, 8);
    const pBeamFlareGeo = createSculptedLoftGeo(
      [
        { y: -0.35, rx: 0.24, rz: 0.24 },
        { y: 0.35, rx: 0.92, rz: 0.92 },
      ],
      16
    );
    pBeamFlareGeo.rotateZ(-Math.PI / 2);
    const makeHelixGeo = (phase: number, turns: number, radius: number, tubeR: number) => {
      const pts: THREE.Vector3[] = [];
      const steps = 32;
      for (let s = 0; s <= steps; s += 1) {
        const u = s / steps;
        const a = u * Math.PI * 2 * turns + phase;
        pts.push(new THREE.Vector3(u, Math.cos(a) * radius, Math.sin(a) * radius));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, tubeR, 6, false);
    };
    const pBeamHelixGeoA = makeHelixGeo(0, 3.2, 0.56, 0.068);
    const pBeamHelixGeoB = makeHelixGeo(Math.PI, 3.2, 0.56, 0.068);
    for (let i = 0; i < 6; i += 1) {
      const group = new THREE.Group();
      const coreMat = new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.98,
      });
      const sheathMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#E0F2FE',
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coreMesh = new THREE.Mesh(pBeamCoreGeo, coreMat);
      const sheathMesh = new THREE.Mesh(pBeamSheathGeo, sheathMat);
      const muzzleOrb = new THREE.Mesh(pBeamMuzzleGeo, coreMat);
      const tipOrb = new THREE.Mesh(pBeamMuzzleGeo, sheathMat);
      const muzzleFlare = new THREE.Mesh(pBeamFlareGeo, ringMat);
      const helixMeshA = new THREE.Mesh(pBeamHelixGeoA, ringMat);
      const helixMeshB = new THREE.Mesh(pBeamHelixGeoB, sheathMat);
      const twinRailA = new THREE.Mesh(pBeamTwinGeo, ringMat);
      twinRailA.position.z = 0.28;
      twinRailA.visible = false;
      const twinRailB = new THREE.Mesh(pBeamTwinGeo, ringMat);
      twinRailB.position.z = -0.28;
      twinRailB.visible = false;
      const waveRings: THREE.Mesh[] = [];
      for (let w = 0; w < 5; w += 1) {
        const wr = new THREE.Mesh(pBeamWaveGeo, ringMat);
        waveRings.push(wr);
        group.add(wr);
      }
      group.add(
        sheathMesh,
        coreMesh,
        muzzleOrb,
        tipOrb,
        muzzleFlare,
        helixMeshA,
        helixMeshB,
        twinRailA,
        twinRailB
      );
      group.visible = false;
      this.vfxGroup.add(group);
      this.playerBeamPool.push({
        group,
        coreMesh,
        sheathMesh,
        muzzleOrb,
        tipOrb,
        muzzleFlare,
        helixMeshA,
        helixMeshB,
        waveRings,
        twinRailA,
        twinRailB,
        coreMat,
        sheathMat,
        ringMat,
      });
    }

    // Pooled 3D Articulated Shadow Clones (real 3D anime fighter silhouettes + blade + aura ring)
    const cloneHeadGeo = createSculptedAnimeHeadGeo('balanced');
    const cloneHairSpikeGeo = createSculptedSpireGeo(0.22, 0.22, 0.44, 6, 0);
    const cloneTorsoGeo = createSculptedLoftGeo(
      [
        { y: -0.22, rx: 0.14, rz: 0.12 },
        { y: 0, rx: 0.22, rz: 0.18 },
        { y: 0.24, rx: 0.2, rz: 0.16 },
      ],
      10
    );
    const cloneLimbGeo = createSculptedLoftGeo(
      [
        { y: -0.18, rx: 0.06, rz: 0.06 },
        { y: 0.18, rx: 0.08, rz: 0.08 },
      ],
      8
    );
    const cloneBladeGeo = createSculptedBladeGeo(0.08, 0.72, 0.03);
    const cloneRingGeo = this.createAnnulusXYGeo(0.45, 0.75, 22);
    for (let i = 0; i < 8; i += 1) {
      const group = new THREE.Group();
      const bodyGroup = new THREE.Group();
      const headMat = new THREE.MeshToonMaterial({
        color: '#38BDF8',
        emissive: '#0EA5E9',
        emissiveIntensity: 0.48,
        transparent: true,
        opacity: 0.9,
      });
      const auraMat = new THREE.MeshBasicMaterial({
        color: '#E0F2FE',
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const torso = new THREE.Mesh(cloneTorsoGeo, headMat);
      torso.position.y = 0.56;
      const head = new THREE.Mesh(cloneHeadGeo, headMat);
      head.position.y = 1.04;
      const hair = new THREE.Mesh(cloneHairSpikeGeo, headMat);
      hair.position.set(0, 1.32, -0.04);
      hair.rotation.x = -0.3;
      const armL = new THREE.Mesh(cloneLimbGeo, headMat);
      armL.position.set(-0.26, 0.64, 0.12);
      armL.rotation.x = 0.8;
      const armR = new THREE.Mesh(cloneLimbGeo, headMat);
      armR.position.set(0.26, 0.64, 0.18);
      armR.rotation.x = 1.1;
      const bladeMesh = new THREE.Mesh(cloneBladeGeo, auraMat);
      bladeMesh.position.set(0.28, 0.76, 0.45);
      bladeMesh.rotation.x = Math.PI * 0.42;
      const legL = new THREE.Mesh(cloneLimbGeo, headMat);
      legL.position.set(-0.11, 0.2, 0.06);
      legL.rotation.x = 0.3;
      const legR = new THREE.Mesh(cloneLimbGeo, headMat);
      legR.position.set(0.11, 0.2, -0.06);
      legR.rotation.x = -0.35;
      bodyGroup.add(torso, head, hair, armL, armR, bladeMesh, legL, legR);
      const auraRing = new THREE.Mesh(cloneRingGeo, auraMat);
      auraRing.rotation.x = -Math.PI / 2;
      auraRing.position.y = 0.05;
      group.add(bodyGroup, auraRing);
      group.visible = false;
      this.vfxGroup.add(group);
      this.playerClonePool.push({
        group,
        bodyGroup,
        headMat,
        auraMat,
        auraRing,
        bladeMesh,
        armL,
        armR,
      });
    }

    // Pooled 3D Domain / Dragon Helix / Orbiting Petals Auras
    const domainGroundGeo = this.createAnnulusXYGeo(0.76, 1.0, 36);
    const domainWallGeo = new THREE.CylinderGeometry(1, 1, 2.2, 28, 1, true);
    const dragonHelixGeo = createSculptedRingGeo(0.88, 0.12, 24, 0.9);
    const petalBladeGeo = createSculptedCrescentGeo(0.32, 0.07);
    for (let i = 0; i < 6; i += 1) {
      const group = new THREE.Group();
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#EF4444',
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const wallMat = new THREE.MeshBasicMaterial({
        color: '#7C3AED',
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const accentMat = new THREE.MeshBasicMaterial({
        color: '#FDE047',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const groundRing = new THREE.Mesh(domainGroundGeo, ringMat);
      groundRing.rotation.x = -Math.PI / 2;
      groundRing.position.y = 0.06;
      const wallCyl = new THREE.Mesh(domainWallGeo, wallMat);
      wallCyl.position.y = 1.1;
      const helixRing = new THREE.Mesh(dragonHelixGeo, accentMat);
      helixRing.position.y = 0.9;
      const petalGroup = new THREE.Group();
      for (let p = 0; p < 8; p += 1) {
        const pm = new THREE.Mesh(petalBladeGeo, accentMat);
        const a = (Math.PI * 2 * p) / 8;
        pm.position.set(Math.cos(a), 0.75 + (p % 2) * 0.35, Math.sin(a));
        pm.rotation.set(0.4, -a, 0.2);
        petalGroup.add(pm);
      }
      group.add(groundRing, wallCyl, helixRing, petalGroup);
      group.visible = false;
      this.vfxGroup.add(group);
      this.techAuraPool.push({
        group,
        groundRing,
        wallCyl,
        helixRing,
        petalGroup,
        ringMat,
        wallMat,
        accentMat,
      });
    }

    // Pooled 3D Distinct Technique Impact Bursts
    const impRingGeo = this.createAnnulusXYGeo(0.52, 0.98, 26);
    const impDomeGeo = createSculptedOrbGeo(0.65, 0.65, 0.65, 14, 10);
    const impSlashGeo = createSculptedCrescentGeo(1.15, 0.16);
    const impPillarGeo = createSculptedSpireGeo(0.42, 0.42, 2.4, 10, 0);
    const impPoofGeo = createSculptedOrbGeo(0.32, 0.32, 0.32, 8, 6);
    for (let i = 0; i < 14; i += 1) {
      const group = new THREE.Group();
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const outerRingMat = new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        map: kiRingTex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const accentMat = new THREE.MeshBasicMaterial({
        color: '#FACC15',
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const flashMat = new THREE.SpriteMaterial({
        color: '#FFFFFF',
        map: kiStarTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(impRingGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.08;
      const outerRingMesh = new THREE.Mesh(kiShockPlaneGeo, outerRingMat);
      outerRingMesh.rotation.x = -Math.PI / 2;
      outerRingMesh.position.y = 0.09;
      const domeMesh = new THREE.Mesh(impDomeGeo, coreMat);
      domeMesh.position.y = 0.65;
      const crossA = new THREE.Mesh(impSlashGeo, accentMat);
      crossA.position.y = 0.72;
      crossA.rotation.z = 0.72;
      const crossB = new THREE.Mesh(impSlashGeo, accentMat);
      crossB.position.y = 0.72;
      crossB.rotation.z = -0.72;
      const pillarMesh = new THREE.Mesh(impPillarGeo, ringMat);
      pillarMesh.position.y = 1.2;
      const flashSprite = new THREE.Sprite(flashMat);
      flashSprite.position.y = 0.68;
      const poofOrbs: THREE.Mesh[] = [];
      for (let k = 0; k < 5; k += 1) {
        const poof = new THREE.Mesh(impPoofGeo, coreMat);
        const a = (Math.PI * 2 * k) / 5;
        poof.position.set(Math.cos(a) * 0.42, 0.55 + (k % 2) * 0.22, Math.sin(a) * 0.42);
        poofOrbs.push(poof);
        group.add(poof);
      }
      group.add(ringMesh, outerRingMesh, domeMesh, crossA, crossB, pillarMesh, flashSprite);
      group.visible = false;
      this.vfxGroup.add(group);
      this.techImpactPool.push({
        group,
        ringMesh,
        outerRingMesh,
        domeMesh,
        crossA,
        crossB,
        pillarMesh,
        flashSprite,
        poofOrbs,
        ringMat,
        outerRingMat,
        coreMat,
        accentMat,
        flashMat,
      });
    }

    // Pooled 3D Terrain Contact Ripples, Splashes, Sand Vortexes, Lava Sparks & Shock Arcs (zero GC)
    const tcRingGeo = this.createAnnulusXYGeo(0.42, 0.72, 24);
    const tcDropGeo = createSculptedOrbGeo(0.11, 0.14, 0.11, 8, 5);
    for (let i = 0; i < 16; i += 1) {
      const group = new THREE.Group();
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const dropMat = new THREE.MeshBasicMaterial({
        color: '#E0F2FE',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(tcRingGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.065;
      const droplets: THREE.Mesh[] = [];
      for (let d = 0; d < 4; d += 1) {
        const drop = new THREE.Mesh(tcDropGeo, dropMat);
        group.add(drop);
        droplets.push(drop);
      }
      group.add(ring);
      group.visible = false;
      this.vfxGroup.add(group);
      this.terrainContactPool.push({
        group,
        ring,
        ringMat,
        droplets,
        dropMat,
        life: 0,
        maxLife: 0.42,
        riseScale: 1,
      });
    }

    // Pooled 3D Boss & Elite Berries (sculpted organic fruit, dual leaves, ground glow ring — zero primitives)
    const berryFruitGeo = createSculptedOrbGeo(0.24, 0.27, 0.23, 12, 8);
    const berryAuraGeo = createSculptedOrbGeo(0.34, 0.37, 0.33, 10, 7);
    const berryLeafGeo = createSculptedBladeGeo(0.11, 0.24, 0.03);
    const berryStemGeo = createSculptedLoftGeo(
      [
        { y: 0, rx: 0.03, rz: 0.03 },
        { y: 0.14, rx: 0.02, rz: 0.02 },
      ],
      8
    );
    const berryRingGeo = this.createAnnulusXYGeo(0.28, 0.52, 22);
    const berryLeafMat = new THREE.MeshToonMaterial({
      color: '#4ADE80',
      emissive: '#15803D',
      emissiveIntensity: 0.35,
    });
    const berryHighlightMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.78,
    });
    const berrySparkGeo = createSculptedOrbGeo(0.055, 0.055, 0.055, 6, 4);
    for (let i = 0; i < 24; i += 1) {
      const group = new THREE.Group();
      const fruitGroup = new THREE.Group();
      const bodyMat = new THREE.MeshToonMaterial({
        color: '#FB7185',
        emissive: '#E11D48',
        emissiveIntensity: 0.55,
      });
      const auraMat = new THREE.MeshBasicMaterial({
        color: '#FDE047',
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ringMat = new THREE.MeshBasicMaterial({
        map: getRadialGlowDataTexture('ring'),
        color: '#FDE047',
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const fruitMesh = new THREE.Mesh(berryFruitGeo, bodyMat);
      fruitMesh.castShadow = true;
      const auraMesh = new THREE.Mesh(berryAuraGeo, auraMat);
      const specDot = new THREE.Mesh(berrySparkGeo, berryHighlightMat);
      specDot.position.set(0.09, 0.11, 0.14);
      const stem = new THREE.Mesh(berryStemGeo, berryLeafMat);
      stem.position.y = 0.22;
      const leafA = new THREE.Mesh(berryLeafGeo, berryLeafMat);
      leafA.position.set(0.08, 0.27, 0);
      leafA.rotation.set(0.28, 0.4, -0.78);
      const leafB = new THREE.Mesh(berryLeafGeo, berryLeafMat);
      leafB.position.set(-0.08, 0.26, 0.02);
      leafB.rotation.set(-0.22, -0.35, 0.78);
      fruitGroup.add(auraMesh, fruitMesh, specDot, stem, leafA, leafB);
      fruitGroup.position.y = 0.34;
      const ringMesh = new THREE.Mesh(berryRingGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.05;
      group.add(ringMesh, fruitGroup);
      group.visible = false;
      this.vfxGroup.add(group);
      this.berryPool.push({
        group,
        fruitGroup,
        bodyMat,
        auraMat,
        ringMesh,
        ringMat,
      });
    }

    const petSwRing = new THREE.Mesh(
      this.createAnnulusXYGeo(0.55, 0.85, 26),
      new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    petSwRing.rotation.x = -Math.PI / 2;
    petSwRing.position.y = 0.055;
    petSwRing.visible = false;
    this.vfxGroup.add(petSwRing);
    this.playerPetShockwave = petSwRing;

    // Clean, minimal flat perimeter ring for Duelo 3D safe zone (no boulders/crosshairs)
    const szRing = new THREE.Mesh(
      this.createAnnulusXYGeo(0.955, 1.0, 48),
      new THREE.MeshBasicMaterial({
        color: '#E879F9',
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    szRing.rotation.x = -Math.PI / 2;
    szRing.position.y = 0.045;
    szRing.visible = false;
    this.vfxGroup.add(szRing);
    this.safeZoneRing = szRing;

    const szFill = new THREE.Mesh(
      this.createDiscXYGeo(0.955, 48),
      new THREE.MeshBasicMaterial({
        color: '#34D399',
        transparent: true,
        opacity: 0.06,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    szFill.rotation.x = -Math.PI / 2;
    szFill.position.y = 0.03;
    szFill.visible = false;
    this.vfxGroup.add(szFill);
    this.safeZoneFill = szFill;

    // Subtle flat ground aim/heading indicator pointing toward the rival (PvP 2D)
    const aimGroup = new THREE.Group();
    aimGroup.visible = false;
    aimGroup.position.y = 0.06;
    const aimLineMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const aimLineGeo = new THREE.PlaneGeometry(1, 0.095);
    aimLineGeo.rotateX(-Math.PI / 2);
    aimLineGeo.translate(0.5, 0, 0);
    const aimLine = new THREE.Mesh(aimLineGeo, aimLineMat);
    aimGroup.add(aimLine);

    const aimHeadMat = new THREE.MeshBasicMaterial({
      color: '#7DD3FC',
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const aimHeadShape = new THREE.Shape();
    aimHeadShape.moveTo(0.28, 0);
    aimHeadShape.lineTo(-0.12, 0.19);
    aimHeadShape.lineTo(-0.03, 0);
    aimHeadShape.lineTo(-0.12, -0.19);
    aimHeadShape.closePath();
    const aimHeadGeo = new THREE.ShapeGeometry(aimHeadShape);
    aimHeadGeo.rotateX(-Math.PI / 2);
    const aimHead = new THREE.Mesh(aimHeadGeo, aimHeadMat);
    aimGroup.add(aimHead);

    this.vfxGroup.add(aimGroup);
    this.aimGuideGroup = aimGroup;
    this.aimGuideLineMat = aimLineMat;
    this.aimGuideHeadMat = aimHeadMat;
    this.aimGuideLine = aimLine;
    this.aimGuideHead = aimHead;

    // Live Evolution Transformation Energy Pillar + Separation Shockwave Ring
    const tGroup = new THREE.Group();
    tGroup.visible = false;
    const tPillarMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tPillar = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -3.3, rx: 1.18, rz: 1.18 },
          { y: 3.3, rx: 0.68, rz: 0.68 },
        ],
        18
      ),
      tPillarMat
    );
    tPillar.position.y = 3.2;
    tGroup.add(tPillar);

    const tCoreMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tCore = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -3.4, rx: 0.46, rz: 0.46 },
          { y: 3.4, rx: 0.28, rz: 0.28 },
        ],
        14
      ),
      tCoreMat
    );
    tCore.position.y = 3.3;
    tGroup.add(tCore);

    const tRingAMat = new THREE.MeshBasicMaterial({
      map: getRadialGlowDataTexture('ring'),
      color: '#FACC15',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tRingA = new THREE.Mesh(this.createAnnulusXYGeo(0.62, 1.25, 32), tRingAMat);
    tRingA.rotation.x = -Math.PI / 2;
    tRingA.position.y = 0.09;
    tGroup.add(tRingA);

    const tRingBMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tRingB = new THREE.Mesh(createSculptedRingGeo(1.05, 0.06, 28, 1), tRingBMat);
    tRingB.position.y = 0.85;
    tGroup.add(tRingB);

    const tMoteMat = new THREE.MeshBasicMaterial({
      color: '#FDE047',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tMoteGeo = createSculptedBoltGeo(0.28, 0.09);
    for (let m = 0; m < 6; m += 1) {
      const mote = new THREE.Mesh(tMoteGeo, tMoteMat);
      tGroup.add(mote);
      this.transformMotes.push(mote);
    }

    this.vfxGroup.add(tGroup);
    this.transformGroup = tGroup;
    this.transformPillar = tPillar;
    this.transformPillarMat = tPillarMat;
    this.transformCore = tCore;
    this.transformCoreMat = tCoreMat;
    this.transformRingA = tRingA;
    this.transformRingAMat = tRingAMat;
    this.transformRingB = tRingB;
    this.transformRingBMat = tRingBMat;
    this.transformMoteMat = tMoteMat;

    const tWaveMat = new THREE.MeshBasicMaterial({
      map: getRadialGlowDataTexture('ring'),
      color: '#FFFFFF',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tWave = new THREE.Mesh(this.createAnnulusXYGeo(0.76, 1.12, 36), tWaveMat);
    tWave.rotation.x = -Math.PI / 2;
    tWave.position.y = 0.1;
    tWave.visible = false;
    this.vfxGroup.add(tWave);
    this.transformWaveRing = tWave;
    this.transformWaveMat = tWaveMat;

    // Just-Dodge (Esquiva Justa) instant radial ring burst
    const jdRingMat = new THREE.MeshBasicMaterial({
      map: getRadialGlowDataTexture('ring'),
      color: '#2DD4BF',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const jdRing = new THREE.Mesh(this.createAnnulusXYGeo(0.55, 1.05, 32), jdRingMat);
    jdRing.rotation.x = -Math.PI / 2;
    jdRing.position.y = 0.09;
    jdRing.visible = false;
    this.vfxGroup.add(jdRing);
    this.justDodgeRingMesh = jdRing;
    this.justDodgeRingMat = jdRingMat;

    // Pre-allocated 3D Definitiva (Ultimate) impact pillar + shockwave ring + rising halo
    const uGroup = new THREE.Group();
    uGroup.visible = false;
    const uPillarMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const uPillar = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -3.6, rx: 1.55, rz: 1.55 },
          { y: 3.6, rx: 0.95, rz: 0.95 },
        ],
        18
      ),
      uPillarMat
    );
    uPillar.position.y = 3.5;
    const uGroundRingMat = new THREE.MeshBasicMaterial({
      map: getRadialGlowDataTexture('ring'),
      color: '#FACC15',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const uGroundRing = new THREE.Mesh(
      this.createAnnulusXYGeo(0.75, 1.28, 36),
      uGroundRingMat
    );
    uGroundRing.rotation.x = -Math.PI / 2;
    uGroundRing.position.y = 0.11;
    const uTorusMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const uTorus = new THREE.Mesh(createSculptedRingGeo(1.15, 0.085, 28, 1), uTorusMat);
    uTorus.position.y = 0.7;
    uGroup.add(uPillar, uGroundRing, uTorus);
    this.vfxGroup.add(uGroup);
    this.ultimateGroup = uGroup;
    this.ultimatePillar = uPillar;
    this.ultimatePillarMat = uPillarMat;
    this.ultimateGroundRing = uGroundRing;
    this.ultimateGroundRingMat = uGroundRingMat;
    this.ultimateTorus = uTorus;
    this.ultimateTorusMat = uTorusMat;

    // Pre-allocated 3D Boss Clash Energy Vortex (sculpted core, halo & counter-rotating rings)
    const clashGrp = new THREE.Group();
    clashGrp.visible = false;
    const clashCoreMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const clashHaloMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const clashCore = new THREE.Mesh(
      createSculptedOrbGeo(0.55, 0.55, 0.55, 16, 12),
      clashCoreMat
    );
    clashCore.position.y = 1.05;
    const clashHalo = new THREE.Mesh(
      createSculptedOrbGeo(0.95, 0.95, 0.95, 16, 12),
      clashHaloMat
    );
    clashHalo.position.y = 1.05;
    const cRingA = new THREE.Mesh(createSculptedRingGeo(1.18, 0.09, 24, 0.9), clashHaloMat);
    cRingA.position.y = 1.05;
    const cRingB = new THREE.Mesh(createSculptedRingGeo(1.38, 0.08, 24, 0.9), clashCoreMat);
    cRingB.position.y = 1.05;
    const cGround = new THREE.Mesh(this.createAnnulusXYGeo(0.75, 1.32, 32), clashHaloMat);
    cGround.rotation.x = -Math.PI / 2;
    cGround.position.y = 0.12;
    clashGrp.add(clashHalo, clashCore, cRingA, cRingB, cGround);
    this.vfxGroup.add(clashGrp);
    this.clashVfxGroup = clashGrp;
    this.clashCoreMat = clashCoreMat;
    this.clashHaloMat = clashHaloMat;
    this.clashRingA = cRingA;
    this.clashRingB = cRingB;
    this.clashGroundRing = cGround;

    // Pooled 3D Ice Skid Frost Crystal Trails (when sliding on Ice plates)
    const icePlateGeo = createSculptedDiscPlateGeo(0.32, 0.22, 0.016, 10);
    const iceSparkGeo = createSculptedSpireGeo(0.08, 0.08, 0.22, 5, 0);
    for (let i = 0; i < 16; i += 1) {
      const group = new THREE.Group();
      const plateMat = new THREE.MeshBasicMaterial({
        color: '#E0F2FE',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const sparkMat = new THREE.MeshBasicMaterial({
        color: '#7DD3FC',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const plate = new THREE.Mesh(icePlateGeo, plateMat);
      plate.position.y = 0.085;
      const sparkA = new THREE.Mesh(iceSparkGeo, sparkMat);
      sparkA.position.set(-0.18, 0.14, 0.08);
      const sparkB = new THREE.Mesh(iceSparkGeo, sparkMat);
      sparkB.position.set(0.18, 0.18, -0.08);
      group.add(plate, sparkA, sparkB);
      group.visible = false;
      this.vfxGroup.add(group);
      this.iceTrailPool.push({ group, plateMat, sparkMat, life: 0, maxLife: 0.72 });
    }

    // Pooled 3D Explosive Rock Shatter Shards + Dust Shockwave
    const shardGeo = createOrganicBoulderGeo(0.24, 0.2, 0.19, 4.7, 1);
    const dustRingGeo = this.createAnnulusXYGeo(0.45, 0.95, 24);
    for (let i = 0; i < 4; i += 1) {
      const group = new THREE.Group();
      const chunkMat = new THREE.MeshStandardMaterial({
        color: '#64748B',
        roughness: 0.76,
        metalness: 0.12,
        transparent: true,
        opacity: 1,
      });
      const dustMat = new THREE.MeshBasicMaterial({
        color: '#CBD5E1',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const dustRing = new THREE.Mesh(dustRingGeo, dustMat);
      dustRing.rotation.x = -Math.PI / 2;
      dustRing.position.y = 0.09;
      group.add(dustRing);

      const chunks: Array<{
        mesh: THREE.Mesh;
        vx: number;
        vy: number;
        vz: number;
        rx: number;
        ry: number;
      }> = [];
      for (let k = 0; k < 10; k += 1) {
        const mesh = new THREE.Mesh(shardGeo, chunkMat);
        mesh.castShadow = true;
        group.add(mesh);
        chunks.push({ mesh, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0 });
      }
      group.visible = false;
      this.vfxGroup.add(group);
      this.rockShatterPool.push({
        group,
        chunks,
        dustRing,
        dustMat,
        chunkMat,
        life: 0,
        maxLife: 0.85,
      });
    }

    // 3D Character Flame Aura for Lava Contact (flickering flame tongues & rising sparks)
    const burnGrp = new THREE.Group();
    burnGrp.visible = false;
    const burnFlameMat = new THREE.MeshBasicMaterial({
      color: '#F97316',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const burnCoreMat = new THREE.MeshBasicMaterial({
      color: '#FDE047',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const flameGeo = createSculptedSpireGeo(0.16, 0.14, 0.65, 6, 0.04);
    for (let f = 0; f < 6; f += 1) {
      const m = new THREE.Mesh(flameGeo, f % 2 === 0 ? burnFlameMat : burnCoreMat);
      burnGrp.add(m);
      this.playerBurnFlames.push(m);
    }
    this.vfxGroup.add(burnGrp);
    this.playerBurnGroup = burnGrp;
    this.playerBurnFlameMat = burnFlameMat;
    this.playerBurnCoreMat = burnCoreMat;
  }

  public resize(): void {
    if (this.disposed) return;
    const rect = this.mountEl.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || window.innerWidth));
    const h = Math.max(200, Math.round(rect.height || window.innerHeight));
    this.vpW = w;
    this.vpH = h;

    const aspect = w / h;
    const landscapeMix = THREE.MathUtils.clamp((aspect - 1.05) / 0.7, 0, 1);
    this.camera.fov = THREE.MathUtils.lerp(this.isPvpDuel ? 40 : 48, this.isPvpDuel ? 36 : 43, landscapeMix);
    // Lower fighter-level elevation in PvP so faces, expressions & chests read clearly instead of top-down hair crowns
    this.camElevDeg = THREE.MathUtils.lerp(this.isPvpDuel ? 27.5 : 51.5, this.isPvpDuel ? 23.5 : 44.0, landscapeMix);
    this.camPortraitBiasZ =
      aspect < 0.95
        ? (0.95 - Math.max(0.42, aspect)) * (this.isPvpDuel ? 0.55 : 1.15)
        : 0;

    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);

    // Orientation-aware framing: closer heroic PvP fighting camera makes fighters ~45% larger and faces sharp
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov * 0.5);
    const tanHalfY = Math.tan(fovRad);
    const neededHalfW = this.isPvpDuel
      ? Math.max(9.2, this.arenaW * 0.44 * WORLD_SCALE + 1.2)
      : 9.05;
    const neededHalfH = this.isPvpDuel
      ? THREE.MathUtils.lerp(10.0, 7.2, landscapeMix)
      : THREE.MathUtils.lerp(11.35, 8.15, landscapeMix);
    const distW = neededHalfW / (tanHalfY * Math.max(0.38, aspect));
    const distH = neededHalfH / tanHalfY;
    this.camDist = this.isPvpDuel
      ? THREE.MathUtils.clamp(Math.max(distW, distH), 21.0, 30.5)
      : Math.max(distW, distH);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.near = this.isPvpDuel ? 58 : this.camDist + 22;
      this.scene.fog.far = this.isPvpDuel ? 165 : this.camDist + 92;
    }
    const elevRad = THREE.MathUtils.degToRad(this.camElevDeg);
    const activeDist = this.camDist * this.smoothCamZoom;
    const targetZ = this.smoothCamTargetZ || this.camCenterZ + this.camPortraitBiasZ;
    const lookY = this.isPvpDuel ? 1.55 : 0.48;
    this.camera.position.set(
      this.smoothCamTargetX,
      lookY + activeDist * Math.sin(elevRad),
      targetZ + activeDist * Math.cos(elevRad)
    );
    this.camera.lookAt(this.smoothCamTargetX, lookY, targetZ - (this.isPvpDuel ? 0.65 : 0.45));
    this.renderer.render(this.scene, this.camera);
  }

  private triggerKiShock(
    wx: number,
    wz: number,
    colorHex: string,
    scale = 1,
    duration = 0.3
  ): void {
    if (this.kiShockPool.length === 0) return;
    const sw = this.kiShockPool[this.kiShockCursor];
    this.kiShockCursor = (this.kiShockCursor + 1) % this.kiShockPool.length;
    sw.maxLife = Math.max(0.18, duration);
    sw.life = sw.maxLife;
    sw.baseScale = Math.max(0.55, Math.min(2.2, scale));
    sw.group.position.set(wx, 0, wz);
    sw.group.visible = true;
    sw.innerMat.color.set('#FFFFFF');
    sw.outerMat.color.set(colorHex || '#38BDF8');
    sw.flashMat.color.set(colorHex || '#FACC15');
    sw.innerMat.opacity = this.isPvpDuel ? 0.64 : 0.84;
    sw.outerMat.opacity = this.isPvpDuel ? 0.5 : 0.72;
    sw.flashMat.opacity = this.isPvpDuel ? 0.6 : 0.86;
    sw.innerRing.scale.setScalar(sw.baseScale * 0.35);
    sw.outerRing.scale.setScalar(sw.baseScale * 0.28);
    sw.flashSprite.scale.setScalar(sw.baseScale * 1.25);
    sw.flashSprite.visible = true;

    this.kiFlashMax = Math.min(0.28, duration * 0.75);
    this.kiFlashTimer = this.kiFlashMax;
    this.kiFlashColor.set(colorHex || '#FACC15');
    this.kiFlashPos.set(wx, 2.2, wz);

    if (scale >= 1.08) {
      this.triggerImpactZoom(Math.min(0.085, 0.045 + (scale - 1.0) * 0.032), 0.24);
      const preset = DOJO_THEME_PRESETS[this.dojoTheme];
      this.triggerDustBurst(wx, wz, preset.dustColor, 5, 2.4, 0.9);
    }
  }

  private triggerClashBurst(
    wx: number,
    wz: number,
    colorA = '#38BDF8',
    colorB = '#F97316',
    scale = 1.0,
    duration = 0.54,
    emitDust = true
  ): void {
    if (this.clashBurstPool.length === 0) return;
    const cb = this.clashBurstPool[this.clashBurstCursor];
    this.clashBurstCursor = (this.clashBurstCursor + 1) % this.clashBurstPool.length;
    cb.maxLife = Math.max(0.32, duration);
    cb.life = cb.maxLife;
    cb.baseScale = Math.max(0.65, Math.min(2.0, scale));
    cb.group.position.set(wx, 0, wz);
    cb.group.visible = true;

    cb.ringMatA.color.set(colorA || '#38BDF8');
    cb.ringMatB.color.set(colorB || '#F97316');
    cb.ringMatGround.color.set(colorA || '#FDE047');
    cb.arcRingMat.color.set('#FDE047');
    cb.flareMat.color.set('#FFFFFF');
    cb.shardMatA.color.set(colorA || '#38BDF8');
    cb.shardMatB.color.set(colorB || '#F97316');
    cb.shardMatGold.color.set('#FDE047');

    const baseOp = this.isPvpDuel ? 0.68 : 0.88;
    cb.ringMatA.opacity = baseOp;
    cb.ringMatB.opacity = baseOp;
    cb.ringMatGround.opacity = this.isPvpDuel ? 0.56 : 0.78;
    cb.arcRingMat.opacity = this.isPvpDuel ? 0.62 : 0.86;
    cb.flareMat.opacity = this.isPvpDuel ? 0.58 : 0.86;
    cb.shardMatA.opacity = baseOp;
    cb.shardMatB.opacity = baseOp;
    cb.shardMatGold.opacity = baseOp;

    const tiltSeed = ((wx * 1.7 + wz * 2.3) % Math.PI);
    cb.ringTiltA.rotation.set(0.55 + Math.sin(tiltSeed) * 0.25, tiltSeed, 0.35);
    cb.ringTiltB.rotation.set(-0.52 + Math.cos(tiltSeed) * 0.25, tiltSeed + 1.15, -0.42);
    cb.ringTiltA.scale.setScalar(cb.baseScale * 0.32);
    cb.ringTiltB.scale.setScalar(cb.baseScale * 0.28);
    cb.ringGround.scale.setScalar(cb.baseScale * 0.45);
    cb.arcRing.rotation.set(Math.random() * 0.8, Math.random() * Math.PI * 2, Math.random() * 0.8);
    cb.arcRing.scale.setScalar(cb.baseScale * 0.65);
    cb.flareSprite.scale.setScalar(cb.baseScale * 1.55);
    cb.flareSprite.visible = true;

    const shardCount = cb.shards.length;
    for (let i = 0; i < shardCount; i += 1) {
      const sh = cb.shards[i];
      const azimuth = (i / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.38;
      const elev = (Math.random() - 0.12) * 0.95;
      const spd = (4.2 + Math.random() * 4.4) * Math.max(0.78, cb.baseScale * 0.92);
      const horiz = Math.cos(elev) * spd;
      sh.vx = Math.cos(azimuth) * horiz;
      sh.vz = Math.sin(azimuth) * horiz;
      sh.vy = 2.0 + Math.sin(elev) * spd * 0.72 + Math.random() * 1.6;
      sh.rx = (Math.random() - 0.5) * 14;
      sh.ry = (Math.random() - 0.5) * 14;
      sh.rz = (Math.random() - 0.5) * 12;
      sh.baseScale = (0.72 + Math.random() * 0.78) * Math.min(1.25, 0.7 + cb.baseScale * 0.35);
      sh.mesh.position.set(
        Math.cos(azimuth) * 0.18,
        0.85 + Math.sin(elev) * 0.12,
        Math.sin(azimuth) * 0.18
      );
      sh.mesh.rotation.set(elev, azimuth, 0);
      sh.mesh.scale.setScalar(sh.baseScale);
      sh.mesh.visible = true;
    }

    if (emitDust) {
      const preset = DOJO_THEME_PRESETS[this.dojoTheme];
      this.triggerDustBurst(wx, wz, preset.dustColor, 8, 3.1, Math.min(1.25, 0.85 * cb.baseScale));
      this.triggerImpactZoom(Math.min(0.095, 0.05 + cb.baseScale * 0.025), 0.26);
    }
  }

  public setDojoTheme(dojoTheme: DojoThemeId): void {
    if (this.dojoTheme === dojoTheme) return;
    this.dojoTheme = dojoTheme;
    if (this.currentTheme) {
      this.rebuildBiomeEnvironment(this.currentTheme, false, this.activeMode, 1);
    }
  }

  private triggerImpactZoom(strength = 0.065, duration = 0.22): void {
    this.impactZoomStrength = Math.max(this.impactZoomStrength, Math.min(0.11, strength));
    this.impactZoomMax = Math.max(0.14, duration);
    this.impactZoomTimer = Math.max(this.impactZoomTimer, this.impactZoomMax);
  }

  private triggerDustBurst(
    wx: number,
    wz: number,
    colorHex = '#E5D5C5',
    count = 6,
    spread = 2.2,
    scale = 1.0
  ): void {
    if (this.dustPuffPool.length === 0) return;
    for (let i = 0; i < count; i += 1) {
      const p = this.dustPuffPool[this.dustPuffCursor];
      this.dustPuffCursor = (this.dustPuffCursor + 1) % this.dustPuffPool.length;
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const spd = spread * (0.65 + Math.random() * 0.55);
      p.vx = Math.cos(ang) * spd;
      p.vz = Math.sin(ang) * spd;
      p.vy = 0.8 + Math.random() * 1.15;
      p.maxLife = 0.38 + Math.random() * 0.22;
      p.life = p.maxLife;
      p.baseScale = scale * (0.72 + Math.random() * 0.52);
      p.mat.color.set(colorHex);
      p.mat.opacity = 0.82;
      p.mesh.position.set(wx + Math.cos(ang) * 0.22, 0.16, wz + Math.sin(ang) * 0.22);
      p.mesh.scale.setScalar(p.baseScale * 0.45);
      p.mesh.visible = true;
    }
  }

  public clearTransientVfx(): void {
    for (let i = 0; i < this.projectilePool.length; i += 1) {
      this.projectilePool[i].group.visible = false;
    }
    for (let i = 0; i < this.telegraphPool.length; i += 1) {
      this.telegraphPool[i].mesh.visible = false;
    }
    for (let i = 0; i < this.laneTelegraphPool.length; i += 1) {
      this.laneTelegraphPool[i].mesh.visible = false;
    }
    for (let i = 0; i < this.sweepBeamPool.length; i += 1) {
      this.sweepBeamPool[i].group.visible = false;
    }
    for (let i = 0; i < this.particlePool.length; i += 1) {
      this.particlePool[i].group.visible = false;
      this.particlePool[i].hasPrev = false;
    }
    for (let i = 0; i < this.kiShockPool.length; i += 1) {
      this.kiShockPool[i].life = 0;
      this.kiShockPool[i].group.visible = false;
    }
    this.spawnedKiShockKeys.clear();
    for (let i = 0; i < this.clashBurstPool.length; i += 1) {
      this.clashBurstPool[i].life = 0;
      this.clashBurstPool[i].group.visible = false;
    }
    this.spawnedClashKeys.clear();
    this.clashPulseCooldown = 0;
    this.kiFlashTimer = 0;
    this.impactZoomTimer = 0;
    this.impactZoomStrength = 0;
    for (let i = 0; i < this.dustPuffPool.length; i += 1) {
      this.dustPuffPool[i].life = 0;
      this.dustPuffPool[i].mesh.visible = false;
    }
    for (let i = 0; i < this.dashTrailPool.length; i += 1) {
      this.dashTrailPool[i].life = 0;
      this.dashTrailPool[i].group.visible = false;
    }
    for (let i = 0; i < this.meteorPool.length; i += 1) {
      this.meteorPool[i].group.visible = false;
    }
    for (let i = 0; i < this.koBurstPool.length; i += 1) {
      this.koBurstPool[i].life = 0;
      this.koBurstPool[i].group.visible = false;
    }
    for (let i = 0; i < this.terrainContactPool.length; i += 1) {
      this.terrainContactPool[i].life = 0;
      this.terrainContactPool[i].group.visible = false;
    }
    for (let i = 0; i < this.iceTrailPool.length; i += 1) {
      this.iceTrailPool[i].life = 0;
      this.iceTrailPool[i].group.visible = false;
    }
    for (let i = 0; i < this.rockShatterPool.length; i += 1) {
      this.rockShatterPool[i].life = 0;
      this.rockShatterPool[i].group.visible = false;
    }
    for (let i = 0; i < this.berryPool.length; i += 1) {
      this.berryPool[i].group.visible = false;
    }
    for (let i = 0; i < this.playerBeamPool.length; i += 1) {
      this.playerBeamPool[i].group.visible = false;
    }
    for (let i = 0; i < this.playerClonePool.length; i += 1) {
      this.playerClonePool[i].group.visible = false;
    }
    for (let i = 0; i < this.techAuraPool.length; i += 1) {
      this.techAuraPool[i].group.visible = false;
    }
    for (let i = 0; i < this.techImpactPool.length; i += 1) {
      this.techImpactPool[i].group.visible = false;
    }
    if (this.playerPetShockwave) this.playerPetShockwave.visible = false;
    if (this.safeZoneRing) this.safeZoneRing.visible = false;
    if (this.safeZoneFill) this.safeZoneFill.visible = false;
    if (this.aimGuideGroup) this.aimGuideGroup.visible = false;
    if (this.playerBurnGroup) this.playerBurnGroup.visible = false;
    this.reticleMesh.visible = false;
    if (this.justDodgeRingMesh) this.justDodgeRingMesh.visible = false;
    if (this.transformGroup) this.transformGroup.visible = false;
    if (this.transformWaveRing) this.transformWaveRing.visible = false;
    if (this.ultimateGroup) this.ultimateGroup.visible = false;
    if (this.clashVfxGroup) this.clashVfxGroup.visible = false;
    this.dashTrailTimer = 0;
    this.finisherFlashTimer = 0;
    this.bossIntroTimer = 0;
    this.portalFocusTimer = 0;
    this.celebrationFlashTimer = 0;
    this.momentFlashLight.intensity = 0;
    if (this.playerRig) {
      resetSemiChibiExpression3D(this.playerRig);
    }
    for (const enemyRig of this.enemyRigs.values()) {
      resetSemiChibiExpression3D(enemyRig);
    }
  }

  public triggerRoomEnter(isBossRoom: boolean, accentColor = '#2DD4BF'): void {
    this.clearTransientVfx();
    this.roomEnterTimer = 0.62;
    this.prevBossPhase2 = false;
    this.prevPortalOpen = false;
    this.stairRevealProgress = 0;
    this.smoothCamTargetX = 0;
    this.smoothCamTargetZ = this.camCenterZ;
    if (isBossRoom) {
      this.triggerBossIntro(accentColor);
    } else {
      this.momentFlashLight.color.set(accentColor);
      this.momentFlashLight.position.set(0, 5.5, -2.5);
      this.celebrationFlashTimer = 0.45;
    }
  }

  public triggerBossIntro(accentColor = '#EF4444'): void {
    this.bossIntroTimer = 1.25;
    this.momentFlashLight.color.set(accentColor);
    this.momentFlashLight.position.set(0, 4.2, -5.8);
    this.celebrationFlashTimer = 0.95;
  }

  public triggerPortalFocus(portalColor = '#2DD4BF'): void {
    this.portalFocusTimer = 1.15;
    this.momentFlashLight.color.set(portalColor);
    this.momentFlashLight.position.set(0, 3.8, -10.5);
    this.celebrationFlashTimer = 0.85;
  }

  public triggerCelebrationFlash(accentColor = '#FACC15'): void {
    this.momentFlashLight.color.set(accentColor);
    this.momentFlashLight.position.set(0, 4.8, 0);
    this.celebrationFlashTimer = 0.9;
  }

  public triggerFinisherFlash(accentColor = '#FACC15', isBoss = false): void {
    this.finisherFlashTimer = isBoss ? 0.95 : 0.72;
    this.momentFlashLight.color.set(isBoss ? '#FACC15' : accentColor);
    this.momentFlashLight.position.set(0, 5.2, -1.2);
    this.celebrationFlashTimer = isBoss ? 0.95 : 0.72;
  }

  public rebuildBiomeEnvironment(
    theme: ArenaBiomeTheme,
    portalOpen: boolean,
    mode: 'salas' | 'torre' = 'salas',
    roomNumber = 1
  ): void {
    const isTorreMode = mode === 'torre';
    const floorBand = isTorreMode ? Math.floor(Math.max(0, roomNumber - 1) / 5) : 0;
    const themeKey = `${mode}_${floorBand}_${this.isPvpDuel ? this.dojoTheme : 's'}_${theme.id}_${theme.backdropKey}_${theme.propStyle || ''}_${theme.waveBand ?? 0}_${theme.accentColor}_${theme.floorBase}`;
    this.activeMode = mode;
    this.currentTheme = theme;
    if (this.lastThemeKey === themeKey) {
      this.setPortalState(portalOpen, theme);
      return;
    }
    this.lastThemeKey = themeKey;

    while (this.arenaGroup.children.length > 0) {
      const child = this.arenaGroup.children[0];
      this.arenaGroup.remove(child);
      if (!this.craterPool.includes(child as THREE.Mesh)) {
        disposeSemiChibiGroup3D(child);
      }
    }
    for (const cm of this.craterPool) {
      this.arenaGroup.add(cm);
    }
    this.ambientMotes = [];
    this.pvpSakuraPetals = [];
    this.pvpBanners = [];
    this.towerStairSteps = [];
    this.towerCloudBanks = [];
    this.portalVortexMesh = null;
    this.portalBannerRing = null;
    this.portalLight = null;
    this.stairRevealProgress = portalOpen ? 1 : 0;

    const horizonMap: Record<ArenaBiomeTheme['backdropType'], string> = {
      konoha_cliff: '#102318',
      city_cranes: '#162030',
      ocean_ships: '#0D253C',
      wisteria_night: '#170E28',
      storm_valley: '#101222',
    };
    const torreSkyPalette = [
      '#0D2542',
      '#152B4D',
      '#1D234A',
      '#2B1C47',
      '#3A1B3D',
      '#17324A',
      '#232A52',
      '#351F3E',
      '#1A2E44',
      '#3A2818',
    ];
    const dojoPreset = DOJO_THEME_PRESETS[this.dojoTheme];
    const horizonHex = this.isPvpDuel
      ? dojoPreset.horizon
      : isTorreMode
        ? torreSkyPalette[floorBand % torreSkyPalette.length]
        : theme.horizonColor || horizonMap[theme.backdropType] || '#141A24';
    this.scene.background = new THREE.Color(horizonHex);
    this.scene.fog = new THREE.Fog(
      this.isPvpDuel ? dojoPreset.fog : horizonHex,
      isTorreMode ? this.camDist + 20 : this.isPvpDuel ? dojoPreset.fogNear : this.camDist + 22,
      isTorreMode ? this.camDist + 84 : this.isPvpDuel ? dojoPreset.fogFar : this.camDist + 92
    );

    // Shift scene lighting temperature to match biome while keeping strong face readability
    if (this.isPvpDuel) {
      this.ambientLight.intensity = Math.max(0.28, dojoPreset.ambientInt);
      this.hemiLight.color.set(dojoPreset.hemiSky);
      this.hemiLight.groundColor.set(dojoPreset.hemiGround);
      this.hemiLight.intensity = Math.max(0.56, dojoPreset.hemiInt);
      this.keyLight.color.set(dojoPreset.keyColor);
      this.keyLight.intensity = Math.max(1.52, dojoPreset.keyInt);
      this.rimLight.color.set(dojoPreset.rimColor);
      this.rimLight.intensity = Math.max(1.42, dojoPreset.rimInt);
      this.fillLight.intensity = 0.82;
    } else {
      this.hemiLight.color.set(
        isTorreMode ? shiftHexColor(horizonHex, 130, 145, 165) : theme.ambientColor || '#E0F2FE'
      );
      this.hemiLight.groundColor.copy(this.blendHexColor(horizonHex, '#94A3B8', 0.55));
      this.keyLight.color.set(theme.keyLightColor || '#FFF3DE');
      this.rimLight.color.set(theme.rimLightColor || '#93C5FD');
      this.fillLight.intensity = 0.72;
    }

    const innerW = (this.arenaW - this.wallPad * 2) * WORLD_SCALE;
    const innerH = (this.arenaH - this.wallPad - this.wallTop) * WORLD_SCALE;
    const minX = this.toWorldX(this.wallPad);
    const maxX = this.toWorldX(this.arenaW - this.wallPad);
    const minZ = this.toWorldZ(this.wallTop);
    const maxZ = this.toWorldZ(this.arenaH - this.wallPad);
    const midX = (minX + maxX) * 0.5;
    const midZ = (minZ + maxZ) * 0.5;

    // 1. Exterior Horizon Plane (Salas ground vs Torre elevated sky void & drifting 3D cloud banks)
    if (isTorreMode) {
      const abyssPlane = new THREE.Mesh(
        this.createFlatQuadXYGeo(220, 220),
        new THREE.MeshBasicMaterial({
          color: shiftHexColor(horizonHex, 4, 8, 18),
        })
      );
      abyssPlane.rotation.x = -Math.PI / 2;
      abyssPlane.position.y = -22;
      this.arenaGroup.add(abyssPlane);

      const cloudMat = new THREE.MeshStandardMaterial({
        color: shiftHexColor(horizonHex, 98, 108, 126),
        roughness: 0.9,
        metalness: 0.02,
        emissive: horizonHex,
        emissiveIntensity: 0.28,
        envMapIntensity: 0.18,
      });
      const cloudHighlightMat = new THREE.MeshStandardMaterial({
        color: '#F1F5F9',
        roughness: 0.84,
        metalness: 0.02,
        emissive: theme.accentColor,
        emissiveIntensity: 0.12,
        envMapIntensity: 0.22,
      });
      for (let c = 0; c < 18; c += 1) {
        const cloudGrp = new THREE.Group();
        const side = c % 2 === 0 ? -1 : 1;
        const baseX = side * (9.2 + (c % 5) * 3.8) + ((c % 3) - 1) * 1.4;
        const baseZ = minZ - 12 + (c * 2.45);
        const baseY = -3.4 - (c % 4) * 1.65;
        for (let p = 0; p < 3; p += 1) {
          const puff = new THREE.Mesh(
            createOrganicBoulderGeo(3.2 - p * 0.4, 0.95, 2.3 - p * 0.3, c * 3.1 + p, 2),
            p === 0 ? cloudHighlightMat : cloudMat
          );
          puff.position.set((p - 1) * 1.9, p === 0 ? 0.35 : 0, (p % 2) * 0.7);
          cloudGrp.add(puff);
        }
        cloudGrp.position.set(baseX, baseY, baseZ);
        this.arenaGroup.add(cloudGrp);
        this.towerCloudBanks.push({
          group: cloudGrp,
          baseX,
          baseY,
          baseZ,
          speed: 0.22 + (c % 3) * 0.08,
          phase: c * 0.9,
        });
      }

      // Flanking floating sanctuary islands & sky beacons for rich landscape framing
      const skyRockMat = new THREE.MeshStandardMaterial({
        color: theme.wallSide,
        roughness: 0.72,
        metalness: 0.15,
        envMapIntensity: 0.24,
      });
      const skyCrystalMat = new THREE.MeshStandardMaterial({
        color: theme.accentColor,
        emissive: theme.accentColor,
        emissiveIntensity: 0.55,
        roughness: 0.25,
      });
      for (let k = 0; k < 6; k += 1) {
        const side = k % 2 === 0 ? -1 : 1;
        const ix = side * (11.6 + (k % 3) * 3.1);
        const iz = minZ + 1.5 + Math.floor(k / 2) * 9.5;
        const iy = -1.6 - (k % 2) * 1.1;
        const island = new THREE.Mesh(
          createOrganicBoulderGeo(2.3, 1.4, 2.1, k * 4.7 + 1, 2),
          skyRockMat
        );
        island.position.set(ix, iy, iz);
        this.arenaGroup.add(island);
        const pylon = new THREE.Mesh(createTurnedPillarGeo(0.28, 2.2), skyCrystalMat);
        pylon.position.set(ix, iy + 0.9, iz);
        this.arenaGroup.add(pylon);
      }
    } else {
      const extGroundMat = new THREE.MeshStandardMaterial({
        color: this.isPvpDuel
          ? '#4A8258'
          : theme.backdropType === 'ocean_ships'
            ? '#0B4B75'
            : theme.backdropType === 'konoha_cliff'
            ? '#163D22'
            : theme.backdropType === 'wisteria_night'
            ? '#211438'
            : theme.propStyle === 'desert_spires'
            ? '#4D321B'
            : '#1D293B',
        roughness: theme.backdropType === 'ocean_ships' ? 0.2 : 0.88,
        metalness: theme.backdropType === 'ocean_ships' ? 0.3 : 0.05,
        envMapIntensity: theme.backdropType === 'ocean_ships' ? 0.35 : 0.14,
      });
      const extGround = new THREE.Mesh(
        this.createFlatQuadXYGeo(160, 160),
        extGroundMat
      );
      extGround.rotation.x = -Math.PI / 2;
      extGround.position.y = -1.1;
      extGround.receiveShadow = true;
      this.arenaGroup.add(extGround);

      if (this.isPvpDuel) {
        const skyDome = new THREE.Mesh(
          new THREE.SphereGeometry(95, 32, 18),
          new THREE.MeshBasicMaterial({
            map: getAnimeSkyDomeTexture(),
            side: THREE.BackSide,
            fog: false,
            depthWrite: false,
          })
        );
        skyDome.position.set(midX, 0, midZ);
        skyDome.rotation.y = Math.PI * 0.5;
        this.arenaGroup.add(skyDome);

        // Distant dramatic layered anime mountain range (gives instant 3D horizon depth!)
        const farPeakMat = new THREE.MeshStandardMaterial({
          color: '#3B6E96',
          roughness: 0.92,
          metalness: 0.0,
          fog: true,
        });
        const midHillMat = new THREE.MeshStandardMaterial({
          color: '#2E6E5E',
          roughness: 0.88,
          metalness: 0.0,
          fog: true,
        });
        for (let m = -5; m <= 5; m += 1) {
          const peakH = 14 + ((Math.abs(m) * 5 + 3) % 4) * 5.2;
          const peakR = 8.5 + (Math.abs(m) % 3) * 3.0;
          const peak = new THREE.Mesh(
            new THREE.ConeGeometry(peakR, peakH, 6),
            farPeakMat
          );
          peak.position.set(m * 11.5, peakH * 0.5 - 3.2, minZ - 34 - (Math.abs(m) % 2) * 8);
          peak.rotation.y = m * 0.7;
          this.arenaGroup.add(peak);
        }
        for (let h = -4; h <= 4; h += 1) {
          const hillH = 7.5 + (Math.abs(h) % 3) * 2.8;
          const hill = new THREE.Mesh(
            new THREE.ConeGeometry(7.2 + (Math.abs(h) % 2) * 2.2, hillH, 7),
            midHillMat
          );
          hill.position.set(h * 9.5 + 3.5, hillH * 0.5 - 2.6, minZ - 21 - (Math.abs(h) % 2) * 4);
          hill.rotation.y = h * 1.1;
          this.arenaGroup.add(hill);
        }

        // Crisp floating sunlit anime clouds hanging high across the sky
        const cloudMat = new THREE.MeshBasicMaterial({
          color: '#FFFFFF',
          transparent: true,
          opacity: 0.92,
          fog: false,
        });
        const cloudConfigs: Array<[number, number, number, number]> = [
          [-18, 16, minZ - 42, 1.35],
          [-5, 20, minZ - 48, 1.6],
          [11, 17, minZ - 44, 1.4],
          [22, 15, minZ - 40, 1.2],
          [0, 13, minZ - 38, 1.1],
        ];
        for (const [cx, cy, cz, cs] of cloudConfigs) {
          const cg = new THREE.Group();
          for (let p = 0; p < 3; p += 1) {
            const puff = new THREE.Mesh(
              new THREE.SphereGeometry((p === 1 ? 2.4 : 1.75) * cs, 10, 8),
              cloudMat
            );
            puff.position.set((p - 1) * 2.1 * cs, p === 1 ? 0.55 * cs : 0, 0);
            puff.scale.set(1.35, 0.72, 0.65);
            cg.add(puff);
          }
          cg.position.set(cx, cy, cz);
          this.arenaGroup.add(cg);
        }
      }
    }

    // 2. Courtyard Stone Plinth + Crisp UV-Mapped Flagstone Paving Slab (DataTexture, zero Canvas)
    const stoneTex = getStoneAlbedoDataTexture(
      theme.floorBase,
      theme.floorAlt,
      theme.tileCrack || '#0B1120',
      17
    );
    stoneTex.repeat.set(2.4, 3.65);
    const bumpTex = getStoneBumpDataTexture(29);
    bumpTex.repeat.set(2.4, 3.65);
    const masonryBumpTex = getStoneBumpDataTexture(43);
    masonryBumpTex.repeat.set(2.0, 1.5);
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 1);
    stoneTex.anisotropy = maxAniso;
    bumpTex.anisotropy = maxAniso;
    masonryBumpTex.anisotropy = maxAniso;

    const plinthFloorMat = new THREE.MeshStandardMaterial({
      color: this.isPvpDuel ? '#8B6D4B' : theme.floorAlt,
      bumpMap: masonryBumpTex,
      bumpScale: 0.14,
      roughness: 0.74,
      metalness: 0.08,
      envMapIntensity: 0.22,
    });
    const floorMesh = new THREE.Mesh(
      createBeveledSlabGeo(innerW + 0.78, isTorreMode ? 0.95 : 0.55, innerH + 0.78, 0.45, 0.08),
      plinthFloorMat
    );
    floorMesh.position.set(midX, isTorreMode ? -0.48 : -0.28, midZ);
    floorMesh.receiveShadow = true;
    this.arenaGroup.add(floorMesh);

    if (isTorreMode) {
      // Sculpted under-chassis Stone Belly & Floating Anchor Pylons for Torre Sky Platform
      const underMat = new THREE.MeshStandardMaterial({
        color: '#1E293B',
        roughness: 0.7,
        metalness: 0.24,
        envMapIntensity: 0.3,
      });
      const underSkirt = new THREE.Mesh(
        createBeveledSlabGeo(innerW - 1.1, 1.35, innerH - 1.1, 0.75, 0.14),
        underMat
      );
      underSkirt.position.set(midX, -1.55, midZ);
      this.arenaGroup.add(underSkirt);

      const coreUnderRing = new THREE.Mesh(
        createSculptedRingGeo(4.2, 0.14, 28, 1),
        new THREE.MeshBasicMaterial({ color: theme.accentColor })
      );
      coreUnderRing.position.set(midX, -2.28, midZ);
      this.arenaGroup.add(coreUnderRing);
    }

    const dojoPresetFloor = DOJO_THEME_PRESETS[this.dojoTheme];
    const floorMat = this.isPvpDuel
      ? new THREE.MeshStandardMaterial({
          color: dojoPresetFloor.floorTint,
          map: getSunlitAnimeFloorTexture(maxAniso),
          bumpMap: bumpTex,
          bumpScale: 0.12,
          roughness: 0.78,
          metalness: 0.04,
          envMapIntensity: 0.18,
        })
      : new THREE.MeshStandardMaterial({
          color: '#FFFFFF',
          map: stoneTex,
          bumpMap: bumpTex,
          bumpScale: 0.44,
          roughness: 0.62,
          metalness: 0.08,
          envMapIntensity: 0.24,
        });
    const pavingSlab = new THREE.Mesh(
      this.createFlatQuadXYGeo(innerW - 0.04, innerH - 0.04),
      floorMat
    );
    pavingSlab.rotation.x = -Math.PI / 2;
    pavingSlab.position.set(midX, 0.003, midZ);
    pavingSlab.receiveShadow = true;
    this.arenaGroup.add(pavingSlab);

    if (!this.isPvpDuel) {
      // Center Clan Emblem 3D Carved Medallion
      const emblemMesh = buildSculptedEmblemMesh(
        theme.emblemType,
        theme.accentColor,
        theme.floorAlt
      );
      emblemMesh.scale.setScalar(1.35);
      emblemMesh.position.set(midX, 0.008, midZ);
      this.arenaGroup.add(emblemMesh);
    } else {
      // Crisp sculpted Tenkaichi / Dojo centerpiece rings & compass inlays
      const dojoOuterMat = new THREE.MeshBasicMaterial({
        color: dojoPresetFloor.outerRing,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
      });
      const dojoGoldMat = new THREE.MeshBasicMaterial({
        color: dojoPresetFloor.midRing,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      });
      const dojoSlateMat = new THREE.MeshBasicMaterial({
        color: dojoPresetFloor.axisColor,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      });
      const outerRing = new THREE.Mesh(this.createAnnulusXYGeo(4.85, 5.18, 48), dojoOuterMat);
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.set(midX, 0.009, midZ);
      const midRing = new THREE.Mesh(this.createAnnulusXYGeo(3.22, 3.42, 48), dojoGoldMat);
      midRing.rotation.x = -Math.PI / 2;
      midRing.position.set(midX, 0.01, midZ);
      const centerDisc = new THREE.Mesh(this.createAnnulusXYGeo(0.95, 1.15, 32), dojoOuterMat);
      centerDisc.rotation.x = -Math.PI / 2;
      centerDisc.position.set(midX, 0.01, midZ);
      const hAxis = new THREE.Mesh(this.createFlatQuadXYGeo(innerW - 2.2, 0.14), dojoSlateMat);
      hAxis.rotation.x = -Math.PI / 2;
      hAxis.position.set(midX, 0.008, midZ);
      const vAxis = new THREE.Mesh(this.createFlatQuadXYGeo(0.14, 9.8), dojoSlateMat);
      vAxis.rotation.x = -Math.PI / 2;
      vAxis.position.set(midX, 0.008, midZ);
      this.arenaGroup.add(outerRing, midRing, centerDisc, hAxis, vAxis);
      for (let d = 0; d < 4; d += 1) {
        const ang = (d * Math.PI) / 2 + Math.PI / 4;
        const cornerMark = new THREE.Mesh(this.createFlatQuadXYGeo(0.56, 0.56), dojoGoldMat);
        cornerMark.rotation.x = -Math.PI / 2;
        cornerMark.rotation.z = Math.PI / 4;
        cornerMark.position.set(midX + Math.cos(ang) * 4.18, 0.009, midZ + Math.sin(ang) * 4.18);
        this.arenaGroup.add(cornerMark);
      }
    }

    const floorRimMat = new THREE.MeshBasicMaterial({
      color: theme.accentColor,
      transparent: true,
      opacity: isTorreMode ? 0.34 : 0.24,
      depthWrite: false,
    });
    const rimPadW = innerW - 0.85;
    const rimPadH = innerH - 0.85;
    const northLine = new THREE.Mesh(this.createFlatQuadXYGeo(rimPadW, 0.08), floorRimMat);
    northLine.rotation.x = -Math.PI / 2;
    northLine.position.set(midX, 0.011, midZ - rimPadH * 0.5);
    const southLine = new THREE.Mesh(this.createFlatQuadXYGeo(rimPadW, 0.08), floorRimMat);
    southLine.rotation.x = -Math.PI / 2;
    southLine.position.set(midX, 0.011, midZ + rimPadH * 0.5);
    const westLine = new THREE.Mesh(this.createFlatQuadXYGeo(0.08, rimPadH), floorRimMat);
    westLine.rotation.x = -Math.PI / 2;
    westLine.position.set(midX - rimPadW * 0.5, 0.011, midZ);
    const eastLine = new THREE.Mesh(this.createFlatQuadXYGeo(0.08, rimPadH), floorRimMat);
    eastLine.rotation.x = -Math.PI / 2;
    eastLine.position.set(midX + rimPadW * 0.5, 0.011, midZ);
    this.arenaGroup.add(northLine, southLine, westLine, eastLine);

    // 3. Perimeter Walls / Open Sky Parapets
    const wallMat = new THREE.MeshStandardMaterial({
      color: theme.wallSide,
      bumpMap: masonryBumpTex,
      bumpScale: 0.16,
      roughness: 0.68,
      metalness: 0.1,
      envMapIntensity: 0.28,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: theme.wallTop,
      bumpMap: masonryBumpTex,
      bumpScale: 0.1,
      roughness: 0.5,
      metalness: 0.16,
      envMapIntensity: 0.34,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: theme.accentColor,
      roughness: 0.26,
      metalness: 0.42,
      emissive: theme.accentColor,
      emissiveIntensity: 0.56,
      envMapIntensity: 0.4,
    });

    const wallThick = 1.15;
    const wallH = isTorreMode ? 0.54 : this.isPvpDuel ? 1.38 : 2.42;

    if (!isTorreMode) {
      const bermMat = new THREE.MeshStandardMaterial({
        color:
          theme.backdropType === 'ocean_ships'
            ? '#1E40AF'
            : theme.backdropType === 'konoha_cliff'
            ? '#1F4D2A'
            : theme.propStyle === 'desert_spires'
            ? '#855832'
            : theme.backdropType === 'wisteria_night'
            ? '#311D52'
            : '#26344B',
        roughness: 0.88,
        metalness: 0.04,
        envMapIntensity: 0.14,
      });
      for (let i = 0; i < 6; i += 1) {
        const bz = minZ + 1.8 + i * ((innerH - 2.4) / 5);
        for (const side of [-1, 1]) {
          const bx = (side < 0 ? minX - 1.9 : maxX + 1.9) - side * ((i % 2) * 0.45);
          const mound = new THREE.Mesh(
            createOrganicBoulderGeo(1.75 + (i % 3) * 0.4, 0.85 + (i % 2) * 0.3, 2.3, i * 2.1 + side, 2),
            bermMat
          );
          mound.position.set(bx, -0.55, bz);
          mound.receiveShadow = true;
          this.arenaGroup.add(mound);
        }
      }
    }

    // North Edge Segments (flanking Portal in Salas or 3D Ascending Staircase in Torre)
    const gateHalfGap = isTorreMode ? 2.25 : 2.1;
    const northSegW = (innerW - gateHalfGap * 2) * 0.5 + wallThick;
    for (const side of [-1, 1]) {
      const sx = side * (gateHalfGap + northSegW * 0.5);
      const sz = minZ - wallThick * 0.5;
      const seg = new THREE.Mesh(
        createBeveledSlabGeo(northSegW, wallH, wallThick, 0.14, 0.07),
        wallMat
      );
      seg.position.set(sx, wallH * 0.5 - 0.1, sz);
      seg.castShadow = true;
      seg.receiveShadow = true;
      this.arenaGroup.add(seg);

      const cap = new THREE.Mesh(
        createBeveledSlabGeo(northSegW + 0.18, 0.26, wallThick + 0.24, 0.16, 0.06),
        trimMat
      );
      cap.position.set(sx, wallH - 0.02, sz);
      cap.castShadow = true;
      this.arenaGroup.add(cap);

      const plinth = new THREE.Mesh(
        createBeveledSlabGeo(northSegW, 0.24, 0.36, 0.12, 0.04),
        trimMat
      );
      plinth.position.set(sx, 0.12, minZ + 0.12);
      plinth.receiveShadow = true;
      this.arenaGroup.add(plinth);

      if (!isTorreMode) {
        const plaqueFrame = new THREE.Mesh(
          createSculptedRingGeo(0.68, 0.09, 24, 1),
          trimMat
        );
        plaqueFrame.rotation.x = Math.PI / 2;
        plaqueFrame.position.set(sx, 1.32, minZ + 0.06);
        this.arenaGroup.add(plaqueFrame);

        const plaque = new THREE.Mesh(
          createSculptedDiscPlateGeo(0.64, 0.64, 0.14, 24),
          accentMat
        );
        plaque.rotation.x = Math.PI / 2;
        plaque.position.set(sx, 1.32, minZ + 0.04);
        this.arenaGroup.add(plaque);
      }
    }

    // Left & Right Edge Walls (low open-edge parapets + lanterns in Torre so sky abyss stands out)
    for (const side of [-1, 1]) {
      const wallX = side < 0 ? minX - wallThick * 0.5 : maxX + wallThick * 0.5;
      if (isTorreMode) {
        // Low outer rim curb + spaced balustrade blocks with sky openings
        const rimBase = new THREE.Mesh(
          createBeveledSlabGeo(0.75, 0.34, innerH + wallThick, 0.14, 0.05),
          wallMat
        );
        rimBase.position.set(wallX, 0.14, midZ);
        rimBase.receiveShadow = true;
        this.arenaGroup.add(rimBase);

        const energyRail = new THREE.Mesh(
          createBeveledSlabGeo(0.12, 0.08, innerH - 0.6, 0.04, 0.02),
          accentMat
        );
        energyRail.position.set(wallX - side * 0.25, 0.58, midZ);
        this.arenaGroup.add(energyRail);

        for (let i = 0; i < 4; i += 1) {
          const bz = minZ + 2.8 + i * ((innerH - 5.6) / 3);
          const post = new THREE.Mesh(
            createTurnedPillarGeo(0.26, 1.85),
            trimMat
          );
          post.position.set(wallX, 0.12, bz);
          post.castShadow = true;
          this.arenaGroup.add(post);

          const beacon = new THREE.Mesh(
            createSculptedOrbGeo(0.22, 0.28, 0.22, 6, 4),
            accentMat
          );
          beacon.position.set(wallX, 2.15, bz);
          this.arenaGroup.add(beacon);
        }
      } else {
        const sideWall = new THREE.Mesh(
          createBeveledSlabGeo(wallThick, wallH, innerH + wallThick * 2, 0.16, 0.07),
          wallMat
        );
        sideWall.position.set(wallX, wallH * 0.5 - 0.1, midZ);
        sideWall.castShadow = true;
        sideWall.receiveShadow = true;
        this.arenaGroup.add(sideWall);

        const plinth = new THREE.Mesh(
          createBeveledSlabGeo(0.36, 0.28, innerH, 0.12, 0.04),
          trimMat
        );
        plinth.position.set(side < 0 ? minX + 0.12 : maxX - 0.12, 0.14, midZ);
        plinth.receiveShadow = true;
        this.arenaGroup.add(plinth);

        const cap = new THREE.Mesh(
          createBeveledSlabGeo(wallThick + 0.22, 0.28, innerH + wallThick * 2 + 0.18, 0.16, 0.06),
          trimMat
        );
        cap.position.set(wallX, wallH - 0.02, midZ);
        this.arenaGroup.add(cap);

        for (let i = 0; i < 3; i += 1) {
          const bz = minZ + 4.5 + i * 7.8;
          const buttress = new THREE.Mesh(
            createBeveledSlabGeo(0.5, wallH + 0.18, 0.88, 0.18, 0.06),
            trimMat
          );
          buttress.position.set(wallX - side * 0.24, wallH * 0.5, bz);
          buttress.castShadow = true;
          buttress.receiveShadow = true;
          this.arenaGroup.add(buttress);

          const post = new THREE.Mesh(
            createTurnedPillarGeo(0.2, 2.85),
            trimMat
          );
          post.position.set(wallX, 0, bz);
          post.castShadow = true;
          this.arenaGroup.add(post);

          const lantern = new THREE.Mesh(
            createSculptedOrbGeo(0.21, 0.25, 0.21, 12, 8),
            accentMat
          );
          lantern.position.set(wallX - side * 0.34, 2.74, bz);
          this.arenaGroup.add(lantern);

          const lanternCap = new THREE.Mesh(
            createCurvedPagodaRoofGeo(0.42, 0.28, 8),
            wallMat
          );
          lanternCap.position.set(wallX - side * 0.34, 2.92, bz);
          this.arenaGroup.add(lanternCap);
        }
      }
    }

    // Low Beveled South Parapet Wall
    const southWall = new THREE.Mesh(
      createBeveledSlabGeo(innerW + wallThick * 2, isTorreMode ? 0.36 : 0.72, wallThick * 0.78, 0.2, 0.06),
      trimMat
    );
    southWall.position.set(midX, isTorreMode ? 0.16 : 0.28, maxZ + wallThick * 0.45);
    southWall.receiveShadow = true;
    this.arenaGroup.add(southWall);

    // 4 Corner Pillars
    for (const cx of [minX - wallThick * 0.5, maxX + wallThick * 0.5]) {
      for (const cz of [minZ - wallThick * 0.5, maxZ + wallThick * 0.5]) {
        const plinthBase = new THREE.Mesh(
          createBeveledSlabGeo(1.62, 0.38, 1.62, 0.22, 0.06),
          wallMat
        );
        plinthBase.position.set(cx, 0.19, cz);
        this.arenaGroup.add(plinthBase);

        const pillar = new THREE.Mesh(
          createTurnedPillarGeo(0.68, isTorreMode ? 2.45 : 3.05),
          trimMat
        );
        pillar.position.set(cx, 0.12, cz);
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        this.arenaGroup.add(pillar);

        const capFinial = new THREE.Mesh(
          createCurvedPagodaRoofGeo(0.96, 0.64, 8),
          wallMat
        );
        capFinial.position.set(cx, isTorreMode ? 2.52 : 3.12, cz);
        this.arenaGroup.add(capFinial);

        const orb = new THREE.Mesh(createSculptedOrbGeo(0.18, 0.18, 0.18, 10, 8), accentMat);
        orb.position.set(cx, isTorreMode ? 3.22 : 3.88, cz);
        this.arenaGroup.add(orb);
      }
    }

    // 4. North Exit: Progressive 3D Staircase (Torre) OR North Portal Archway Gate (Salas)
    const gateZ = minZ - 0.55;
    if (isTorreMode) {
      const stairCount = 6;
      const stairW = gateHalfGap * 2 - 0.35;
      const stepDepth = 0.68;
      const stepRise = 0.3;

      for (let s = 0; s < stairCount; s += 1) {
        const stepMat = new THREE.MeshStandardMaterial({
          color: theme.wallTop,
          roughness: 0.48,
          metalness: 0.24,
          emissive: theme.portalGlow || '#2DD4BF',
          emissiveIntensity: 0.06,
          envMapIntensity: 0.35,
        });
        const stepMesh = new THREE.Mesh(
          createBeveledSlabGeo(stairW - s * 0.08, 0.24, stepDepth, 0.1, 0.04),
          stepMat
        );
        const sy = 0.14 + s * stepRise;
        const sz = minZ - 0.2 - s * (stepDepth * 0.88);
        stepMesh.position.set(midX, sy, sz);
        stepMesh.castShadow = true;
        stepMesh.receiveShadow = true;
        this.arenaGroup.add(stepMesh);

        const stripMat = new THREE.MeshBasicMaterial({
          color: '#1E293B',
          transparent: true,
          opacity: 0.55,
        });
        const strip = new THREE.Mesh(
          createSculptedSlabGeo(stairW - s * 0.08 - 0.25, 0.04, 0.08, 0.01, 0.02),
          stripMat
        );
        strip.position.set(midX, sy + 0.125, sz + stepDepth * 0.36);
        this.arenaGroup.add(strip);

        this.towerStairSteps.push({ mesh: stepMesh, mat: stepMat, stripMat });
      }

      // Flanking ascending stepped balustrades & upper sky landing arch
      const topZ = minZ - 0.2 - (stairCount - 1) * (stepDepth * 0.88) - 0.65;
      const topY = 0.14 + (stairCount - 1) * stepRise;
      const landing = new THREE.Mesh(
        createBeveledSlabGeo(stairW + 0.6, 0.36, 1.5, 0.16, 0.05),
        wallMat
      );
      landing.position.set(midX, topY - 0.05, topZ);
      this.arenaGroup.add(landing);

      for (const side of [-1, 1]) {
        const bx = side * (gateHalfGap - 0.02);
        const rail = new THREE.Mesh(
          createBeveledSlabGeo(0.45, 0.55, stairCount * stepDepth + 0.8, 0.12, 0.04),
          trimMat
        );
        rail.position.set(bx, topY * 0.55 + 0.22, minZ - stairCount * stepDepth * 0.42);
        rail.rotation.x = Math.atan2(stairCount * stepRise, stairCount * stepDepth * 0.88);
        rail.castShadow = true;
        this.arenaGroup.add(rail);

        const summitPillar = new THREE.Mesh(
          createTurnedPillarGeo(0.42, 2.35),
          trimMat
        );
        summitPillar.position.set(bx, topY, topZ);
        summitPillar.castShadow = true;
        this.arenaGroup.add(summitPillar);
      }

      const summitArch = new THREE.Mesh(
        createCurvedKasagiBeamGeo(stairW + 1.4),
        accentMat
      );
      summitArch.position.set(midX, topY + 2.38, topZ);
      this.arenaGroup.add(summitArch);

      const pLight = new THREE.PointLight(theme.portalGlow || '#2DD4BF', 0.8, 14);
      pLight.position.set(midX, topY + 1.8, minZ - 1.2);
      this.arenaGroup.add(pLight);
      this.portalLight = pLight;
    } else {
      for (const side of [-1, 1]) {
        const tx = side * (gateHalfGap + 0.34);
        const towerPlinth = new THREE.Mesh(
          createBeveledSlabGeo(1.56, 0.44, 1.72, 0.24, 0.06),
          wallMat
        );
        towerPlinth.position.set(tx, 0.22, gateZ);
        this.arenaGroup.add(towerPlinth);

        const tower = new THREE.Mesh(
          createTurnedPillarGeo(0.62, 3.65),
          trimMat
        );
        tower.position.set(tx, 0.2, gateZ);
        tower.castShadow = true;
        this.arenaGroup.add(tower);

        const battlement = new THREE.Mesh(
          createCurvedPagodaRoofGeo(0.95, 0.52, 8),
          wallMat
        );
        battlement.position.set(tx, 3.8, gateZ);
        this.arenaGroup.add(battlement);
      }

      const archLintel = new THREE.Mesh(
        createBeveledSlabGeo(gateHalfGap * 2 + 0.9, 0.78, 1.25, 0.22, 0.08),
        trimMat
      );
      archLintel.position.set(midX, 3.24, gateZ);
      archLintel.castShadow = true;
      this.arenaGroup.add(archLintel);

      if (theme.gateStyle === 'torii' || theme.gateStyle === 'shoji_demon') {
        const kasagiMat = new THREE.MeshStandardMaterial({
          color: theme.gateStyle === 'torii' ? '#DC2626' : '#312E81',
          roughness: 0.38,
          emissive: theme.gateStyle === 'torii' ? '#7F1D1D' : '#1E1B4B',
          emissiveIntensity: 0.18,
          envMapIntensity: 0.18,
        });
        const kasagi = new THREE.Mesh(
          createCurvedKasagiBeamGeo(gateHalfGap * 2 + 2.4),
          kasagiMat
        );
        kasagi.position.set(midX, 3.92, gateZ);
        kasagi.castShadow = true;
        this.arenaGroup.add(kasagi);
      } else if (theme.gateStyle === 'cell_tech' || theme.gateStyle === 'monarch_arch') {
        const glowBar = new THREE.Mesh(
          createBeveledSlabGeo(gateHalfGap * 2 + 1.25, 0.24, 1.32, 0.1, 0.04),
          accentMat
        );
        glowBar.position.set(midX, 3.74, gateZ);
        this.arenaGroup.add(glowBar);
        for (const side of [-1, 1]) {
          const horn = new THREE.Mesh(createCurvedTrunkGeo(1.15, 0.24, -side * 0.35), accentMat);
          horn.position.set(side * (gateHalfGap + 0.42), 3.9, gateZ);
          this.arenaGroup.add(horn);
        }
      } else {
        const crest = new THREE.Mesh(createSculptedOrbGeo(0.52, 0.62, 0.52, 8, 4), accentMat);
        crest.position.set(midX, 3.95, gateZ + 0.45);
        this.arenaGroup.add(crest);
      }

      // Portal Door & Glowing Vortex (Salas mode)
      const vortexMat = new THREE.MeshBasicMaterial({
        color: theme.portalGlow,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      });
      const vortex = new THREE.Mesh(this.createFlatQuadXYGeo(3.3, 2.7), vortexMat);
      vortex.position.set(midX, 1.38, gateZ + 0.18);
      this.arenaGroup.add(vortex);
      this.portalVortexMesh = vortex;

      const ringMat = new THREE.MeshBasicMaterial({
        map: getRadialGlowDataTexture('ring'),
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const portalRing = new THREE.Mesh(this.createFlatQuadXYGeo(2.6, 2.6), ringMat);
      portalRing.position.set(midX, 1.42, gateZ + 0.26);
      this.arenaGroup.add(portalRing);
      this.portalBannerRing = portalRing;

      const pLight = new THREE.PointLight(theme.portalGlow, 1.5, 14);
      pLight.position.set(midX, 2.1, gateZ + 1.4);
      this.arenaGroup.add(pLight);
      this.portalLight = pLight;
    }

    // 5. Inner Perimeter Stone Runner + Exterior 3D Scenery + Ambient Floating Motes
    const borderStripMat = new THREE.MeshStandardMaterial({
      color: theme.accentColor,
      roughness: 0.38,
      metalness: 0.3,
      emissive: theme.accentColor,
      emissiveIntensity: 0.32,
      envMapIntensity: 0.24,
    });
    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(
        createBeveledSlabGeo(0.14, 0.04, innerH - 0.8, 0.05, 0.015),
        borderStripMat
      );
      strip.position.set(side < 0 ? minX + 0.18 : maxX - 0.18, 0.02, midZ);
      this.arenaGroup.add(strip);
    }

    if (!isTorreMode) {
      this.buildExteriorScenery(theme, midX, minZ, minX, maxX, midZ);
    }
    this.buildAmbientMotes(theme, minX, maxX, minZ, maxZ);
    this.setPortalState(portalOpen, theme);
  }

  private buildAmbientMotes(
    theme: ArenaBiomeTheme,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number
  ): void {
    const dojoMotePreset = DOJO_THEME_PRESETS[this.dojoTheme];
    const moteColor = this.isPvpDuel ? dojoMotePreset.moteColor : theme.moteColor || theme.accentColor;
    const petalColor = dojoMotePreset.petalColor;
    const moteMat = new THREE.MeshBasicMaterial({
      color: moteColor,
      transparent: true,
      opacity: this.isPvpDuel ? 0.62 : 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const petalMat = this.isPvpDuel
      ? new THREE.MeshBasicMaterial({
          color: petalColor,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      : moteMat;
    const moteGeo = createSculptedOrbGeo(0.1, 0.14, 0.1, 6, 4);
    const petalGeo = this.isPvpDuel ? this.createFlatQuadXYGeo(0.24, 0.12) : moteGeo;
    const count = this.isPvpDuel ? 28 : 20;
    for (let i = 0; i < count; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const insideSoft = this.isPvpDuel && i >= 20;
      const baseX = insideSoft
        ? (minX + maxX) * 0.5 + (((i * 37) % 100) / 100 - 0.5) * (maxX - minX) * 0.9
        : side < 0
          ? minX - 1.2 - (i % 4) * 1.4
          : maxX + 1.2 + (i % 4) * 1.4;
      const baseZ = minZ + ((i * 1.9) % Math.max(4, maxZ - minZ + 3));
      const baseY = 1.2 + (i % 5) * 0.75;
      const usePetal = this.isPvpDuel && i % 3 !== 0;
      const mesh = new THREE.Mesh(usePetal ? petalGeo : moteGeo, usePetal ? petalMat : moteMat);
      mesh.position.set(baseX, baseY, baseZ);
      this.arenaGroup.add(mesh);
      this.ambientMotes.push({
        mesh,
        baseX,
        baseY,
        baseZ,
        speed: 0.9 + (i % 4) * 0.35,
        phase: i * 0.85,
        drift: 0.45 + (i % 3) * 0.25,
      });
    }
  }

  private buildExteriorScenery(
    theme: ArenaBiomeTheme,
    midX: number,
    minZ: number,
    minX: number,
    maxX: number,
    midZ: number
  ): void {
    const pStyle = theme.propStyle || (
      theme.backdropType === 'konoha_cliff'
        ? 'konoha_trees'
        : theme.backdropType === 'ocean_ships'
        ? 'marine_fortress'
        : theme.backdropType === 'city_cranes'
        ? 'tournament_lights'
        : theme.backdropType === 'wisteria_night'
        ? 'wisteria_lanterns'
        : 'monarch_obelisks'
    );

    if (pStyle === 'konoha_trees') {
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#5C3221', roughness: 0.86, envMapIntensity: 0.1 });
      const leafMat = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.72, envMapIntensity: 0.12 });
      const leafTopMat = new THREE.MeshStandardMaterial({ color: '#4ADE80', roughness: 0.68, envMapIntensity: 0.12 });
      const bambooMat = new THREE.MeshStandardMaterial({ color: '#16A34A', roughness: 0.56, envMapIntensity: 0.14 });
      const sakuraDarkMat = new THREE.MeshStandardMaterial({ color: '#EC4899', roughness: 0.76, envMapIntensity: 0.12 });
      const sakuraMidMat = new THREE.MeshStandardMaterial({ color: '#F9A8D4', roughness: 0.72, envMapIntensity: 0.14 });
      const sakuraLightMat = new THREE.MeshStandardMaterial({ color: '#FCE7F3', roughness: 0.7, envMapIntensity: 0.16 });

      for (let i = -6; i <= 6; i += 1) {
        const tx = i * 4.3;
        const tz = minZ - 7 - (Math.abs(i) % 3) * 4.2;
        const trunk = new THREE.Mesh(
          createCurvedTrunkGeo(5.4, 0.62, ((i % 2) * 2 - 1) * 0.45),
          trunkMat
        );
        trunk.position.set(tx, -0.8, tz);
        this.arenaGroup.add(trunk);

        // Multi-tiered stylized Japanese Sakura blossoms & emerald pines in PvP Sanctuary
        if (this.isPvpDuel) {
          const isSakura = Math.abs(i) % 2 === 1 || Math.abs(i) === 2;
          if (isSakura) {
            const puffs: Array<[number, number, number, number, THREE.MeshStandardMaterial]> = [
              [0, 4.9, 0, 2.35, sakuraMidMat],
              [-1.45, 4.2, 0.65, 1.65, sakuraDarkMat],
              [1.55, 4.35, -0.4, 1.72, sakuraMidMat],
              [0.3, 5.85, 0.35, 1.55, sakuraLightMat],
              [-0.85, 5.4, -0.55, 1.38, sakuraLightMat],
            ];
            for (const [px, py, pz, pr, pmat] of puffs) {
              const puff = new THREE.Mesh(
                createOrganicBoulderGeo(pr, pr * 0.74, pr * 0.94, i * 3 + py, 2),
                pmat
              );
              puff.position.set(tx + px, py, tz + pz);
              this.arenaGroup.add(puff);
            }
          } else {
            for (let tier = 0; tier < 3; tier += 1) {
              const r = (2.35 - tier * 0.52) * (0.94 + (Math.abs(i) % 2) * 0.14);
              const crown = new THREE.Mesh(
                new THREE.ConeGeometry(r, 2.35 - tier * 0.28, 7),
                tier === 2 ? leafTopMat : leafMat
              );
              crown.position.set(tx, 3.6 + tier * 1.45, tz);
              crown.rotation.y = i * 0.55 + tier * 0.4;
              this.arenaGroup.add(crown);
            }
          }
        } else {
          for (let k = 0; k < 3; k += 1) {
            const cluster = new THREE.Mesh(
              createOrganicBoulderGeo(1.9 - k * 0.2, 1.35 - k * 0.15, 1.9 - k * 0.2, i + k * 2, 2),
              k === 2 ? leafTopMat : leafMat
            );
            cluster.position.set(
              tx + (k - 1) * 0.85,
              4.5 + (k === 2 ? 0.85 : 0),
              tz + (k === 1 ? 0.45 : -0.25)
            );
            this.arenaGroup.add(cluster);
          }
        }
      }

      // Curved multi-node bamboo stalks flanking courtyard
      for (const side of [-1, 1]) {
        const bxBase = side < 0 ? minX - 2.3 : maxX + 2.3;
        for (let j = -2; j <= 2; j += 1) {
          const stalk = new THREE.Mesh(
            createCurvedTrunkGeo(6.0, 0.16, side * 0.55),
            bambooMat
          );
          stalk.position.set(bxBase + (j % 2) * 0.45 * side, -0.6, midZ + j * 4.2);
          this.arenaGroup.add(stalk);
        }
      }

      // Rich framing props exclusively for PvP 2.5D Sanctuary Diorama (outside playable bounds)
      if (this.isPvpDuel) {
        const stoneMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.78, envMapIntensity: 0.12 });
        const mossMat = new THREE.MeshStandardMaterial({ color: '#16A34A', roughness: 0.82, envMapIntensity: 0.1 });
        const amberCoreMat = new THREE.MeshStandardMaterial({
          color: '#FDE68A',
          emissive: '#F59E0B',
          emissiveIntensity: 0.95,
          roughness: 0.22,
        });
        const poleMat = new THREE.MeshStandardMaterial({ color: '#451A03', roughness: 0.75 });
        const bannerCrimsonMat = new THREE.MeshStandardMaterial({
          color: '#DC2626',
          emissive: '#7F1D1D',
          emissiveIntensity: 0.16,
          roughness: 0.65,
          side: THREE.DoubleSide,
        });
        const goldTrimMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.35, metalness: 0.5 });

        // 2 Flanking Turquoise Koi Ponds with stone rims & lotus pads
        const pondWaterMat = new THREE.MeshStandardMaterial({
          color: '#06B6D4',
          emissive: '#0891B2',
          emissiveIntensity: 0.2,
          roughness: 0.18,
          metalness: 0.1,
          transparent: true,
          opacity: 0.88,
        });
        for (const side of [-1, 1] as const) {
          const px = side < 0 ? minX - 5.1 : maxX + 5.1;
          const pz = midZ + (side < 0 ? -0.6 : 0.8);
          const waterDisc = new THREE.Mesh(
            this.createDiscXYGeo(3.2, 24),
            pondWaterMat
          );
          waterDisc.rotation.x = -Math.PI / 2;
          waterDisc.scale.set(0.85, 1.85, 1);
          waterDisc.position.set(px, -0.05, pz);
          this.arenaGroup.add(waterDisc);
          for (let r = 0; r < 10; r += 1) {
            const ang = (r / 10) * Math.PI * 2;
            const boulder = new THREE.Mesh(
              createOrganicBoulderGeo(0.75 + (r % 2) * 0.28, 0.45 + (r % 3) * 0.14, 0.72, r * 2.1 + side, 1),
              r % 3 === 0 ? mossMat : stoneMat
            );
            boulder.position.set(px + Math.cos(ang) * 2.65, 0.08, pz + Math.sin(ang) * 5.65);
            this.arenaGroup.add(boulder);
          }
          for (let lp = -1; lp <= 1; lp += 1) {
            const pad = new THREE.Mesh(
              createSculptedDiscPlateGeo(0.46 + (lp === 0 ? 0.12 : 0), 0.42, 0.04, 14),
              mossMat
            );
            pad.position.set(px + lp * 0.55, 0.02, pz + lp * 1.85);
            this.arenaGroup.add(pad);
            if (lp === 0) {
              const blossom = new THREE.Mesh(createSculptedOrbGeo(0.14, 0.1, 0.14, 8, 6), sakuraLightMat);
              blossom.position.set(px, 0.09, pz);
              this.arenaGroup.add(blossom);
            }
          }
        }

        // 4 Outer Traditional Stone Tōrō Lanterns with warm glowing amber fireboxes
        const lanternSpots: Array<[number, number]> = [
          [minX - 2.2, minZ - 2.2],
          [maxX + 2.2, minZ - 2.2],
          [minX - 2.2, minZ + 12.2],
          [maxX + 2.2, minZ + 12.2],
        ];
        for (const [lx, lz] of lanternSpots) {
          const base = new THREE.Mesh(createBeveledSlabGeo(1.05, 0.28, 1.05, 0.14, 0.04), stoneMat);
          base.position.set(lx, 0.14, lz);
          const stem = new THREE.Mesh(createTurnedPillarGeo(0.24, 1.45), stoneMat);
          stem.position.set(lx, 0.24, lz);
          const firebox = new THREE.Mesh(createSculptedSlabGeo(0.54, 0.54, 0.54, 0.06, 0.05), amberCoreMat);
          firebox.position.set(lx, 1.92, lz);
          const roof = new THREE.Mesh(createCurvedPagodaRoofGeo(1.08, 0.56, 8), stoneMat);
          roof.position.set(lx, 2.24, lz);
          const finial = new THREE.Mesh(createSculptedOrbGeo(0.14, 0.2, 0.14, 8, 6), goldTrimMat);
          finial.position.set(lx, 2.86, lz);
          this.arenaGroup.add(base, stem, firebox, roof, finial);
        }

        // 4 Tall Crimson & Gold Tournament Banners (animated gentle breeze sway!)
        const bannerSpots: Array<[number, number, number]> = [
          [midX - 5.2, minZ - 1.5, 0.15],
          [midX + 5.2, minZ - 1.5, -0.15],
          [minX - 2.5, midZ - 1.8, 1.3],
          [maxX + 2.5, midZ - 1.8, -1.3],
        ];
        for (let b = 0; b < bannerSpots.length; b += 1) {
          const [bx, bz, yaw] = bannerSpots[b];
          const bGroup = new THREE.Group();
          bGroup.position.set(bx, 0, bz);
          bGroup.rotation.y = yaw;
          const pole = new THREE.Mesh(createTurnedPillarGeo(0.085, 5.2), poleMat);
          pole.position.y = 0;
          const crossbar = new THREE.Mesh(createBeveledSlabGeo(1.38, 0.09, 0.09, 0.02, 0.02), goldTrimMat);
          crossbar.position.set(0.55, 4.95, 0);
          const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 2.55, 2, 4), bannerCrimsonMat);
          cloth.position.set(0.55, 3.65, 0);
          const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 2.35), goldTrimMat);
          stripe.position.set(0, 0, 0.015);
          cloth.add(stripe);
          bGroup.add(pole, crossbar, cloth);
          this.arenaGroup.add(bGroup);
          this.pvpBanners.push({ cloth, phase: b * 1.4 });
        }

        // Distant 3-Tier Japanese Pagoda nestled in the sakura hillside behind the arena
        const pagodaGroup = new THREE.Group();
        pagodaGroup.position.set(midX + 13.5, 0, minZ - 13.5);
        const pagodaWallMat = new THREE.MeshStandardMaterial({ color: '#FEF2F2', roughness: 0.72 });
        const pagodaRoofMat = new THREE.MeshStandardMaterial({ color: '#991B1B', roughness: 0.58 });
        for (let tier = 0; tier < 3; tier += 1) {
          const s = 1 - tier * 0.22;
          const body = new THREE.Mesh(createBeveledSlabGeo(4.2 * s, 2.3 * s, 4.2 * s, 0.14, 0.05), pagodaWallMat);
          body.position.y = 1.2 + tier * 3.1;
          const roof = new THREE.Mesh(createCurvedPagodaRoofGeo(3.9 * s, 1.35 * s, 8), pagodaRoofMat);
          roof.position.y = 2.35 + tier * 3.1;
          pagodaGroup.add(body, roof);
        }
        const spire = new THREE.Mesh(createSculptedSpireGeo(0.22, 0.22, 2.8, 8, 0), goldTrimMat);
        spire.position.y = 9.4;
        pagodaGroup.add(spire);
        this.arenaGroup.add(pagodaGroup);

        // Drifting Pink Sakura Blossom Petals across the sunlit courtyard
        const petalGeo = new THREE.PlaneGeometry(0.26, 0.18);
        const petalMatA = new THREE.MeshBasicMaterial({
          color: '#FBCFE8',
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const petalMatB = new THREE.MeshBasicMaterial({
          color: '#F472B6',
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        for (let p = 0; p < 28; p += 1) {
          const pm = new THREE.Mesh(petalGeo, p % 2 === 0 ? petalMatA : petalMatB);
          const bx = minX - 2 + ((p * 3.17) % (maxX - minX + 4));
          const bz = minZ - 2 + ((p * 4.31) % 20);
          pm.position.set(bx, 1.5 + (p % 6) * 0.9, bz);
          this.arenaGroup.add(pm);
          this.pvpSakuraPetals.push({
            mesh: pm,
            baseX: bx,
            baseZ: bz,
            speed: 0.45 + (p % 4) * 0.16,
            phase: p * 0.72,
            sway: 1.2 + (p % 3) * 0.45,
            yStart: 6.2 + (p % 4) * 0.9,
          });
        }
      }
    } else if (pStyle === 'desert_spires') {
      const rockMat = new THREE.MeshStandardMaterial({ color: '#B45309', roughness: 0.82, envMapIntensity: 0.16 });
      const mesaMat = new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.86, envMapIntensity: 0.14 });
      for (let i = -6; i <= 6; i += 1) {
        if (i === 0) continue;
        const h = 6.8 + ((Math.abs(i) * 3) % 5) * 2.0;
        const rx = i * 4.5;
        const rz = minZ - 9 - (Math.abs(i) % 3) * 5;
        const pts = [
          new THREE.Vector2(2.8, 0),
          new THREE.Vector2(2.35, h * 0.24),
          new THREE.Vector2(2.48, h * 0.36),
          new THREE.Vector2(1.72, h * 0.65),
          new THREE.Vector2(1.85, h * 0.74),
          new THREE.Vector2(1.2, h),
          new THREE.Vector2(0, h),
        ];
        const spire = new THREE.Mesh(
          new THREE.LatheGeometry(pts, 9),
          i % 2 === 0 ? rockMat : mesaMat
        );
        spire.position.set(rx, -1.1, rz);
        spire.rotation.y = i * 0.7;
        this.arenaGroup.add(spire);
      }
    } else if (pStyle === 'marine_fortress') {
      const stoneMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.7, envMapIntensity: 0.18 });
      const woodMat = new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.76, envMapIntensity: 0.16 });
      const sailMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.62, envMapIntensity: 0.18, side: THREE.DoubleSide });
      const arc = new THREE.Mesh(
        new THREE.LatheGeometry(
          [new THREE.Vector2(19, -3.1), new THREE.Vector2(17, 3.1)],
          28,
          Math.PI * 0.68,
          Math.PI * 0.64
        ),
        stoneMat
      );
      arc.material.side = THREE.DoubleSide;
      arc.position.set(midX, 2.0, minZ - 8);
      this.arenaGroup.add(arc);
      for (const sx of [-13.5, 13.5]) {
        // Sculpted curved wooden ship hull via ExtrudeGeometry
        const hullShape = new THREE.Shape();
        hullShape.moveTo(-1.4, 0);
        hullShape.quadraticCurveTo(0, -0.5, 1.4, 0);
        hullShape.lineTo(1.75, 1.35);
        hullShape.quadraticCurveTo(0, 1.1, -1.75, 1.35);
        hullShape.closePath();
        const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
          depth: 6.4,
          bevelEnabled: true,
          bevelThickness: 0.25,
          bevelSize: 0.2,
          bevelSegments: 2,
        });
        hullGeo.center();
        const hull = new THREE.Mesh(hullGeo, woodMat);
        hull.position.set(sx, -0.4, minZ - 12);
        this.arenaGroup.add(hull);

        const mast = new THREE.Mesh(createTurnedPillarGeo(0.24, 9.2), woodMat);
        mast.position.set(sx, -0.2, minZ - 12);
        this.arenaGroup.add(mast);

        // Curved billowing wind-filled sail
        const sail = new THREE.Mesh(
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(2.15, -2.2),
              new THREE.Vector2(2.55, 0),
              new THREE.Vector2(2.2, 2.2),
            ],
            12,
            -0.85,
            1.7
          ),
          sailMat
        );
        sail.position.set(sx, 5.1, minZ - 12.6);
        this.arenaGroup.add(sail);
      }
    } else if (pStyle === 'wisteria_lanterns') {
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#4C1D95', roughness: 0.82, envMapIntensity: 0.14 });
      const wisteriaMat = new THREE.MeshStandardMaterial({
        color: '#D8B4FE',
        emissive: '#A855F7',
        emissiveIntensity: 0.55,
        roughness: 0.48,
        envMapIntensity: 0.18,
      });
      for (let i = -5; i <= 5; i += 1) {
        if (i === 0) continue;
        const tx = i * 4.6;
        const tz = minZ - 7 - (Math.abs(i) % 2) * 4.5;
        const trunk = new THREE.Mesh(
          createCurvedTrunkGeo(5.1, 0.52, (i < 0 ? 1 : -1) * 0.65),
          trunkMat
        );
        trunk.position.set(tx, -0.9, tz);
        this.arenaGroup.add(trunk);

        for (let k = 0; k < 3; k += 1) {
          const canopy = new THREE.Mesh(
            createOrganicBoulderGeo(1.85, 0.9, 1.7, i * 2 + k, 2),
            wisteriaMat
          );
          canopy.position.set(tx + (k - 1) * 1.1, 4.4 + (k === 1 ? 0.55 : 0), tz);
          this.arenaGroup.add(canopy);
        }
      }
    } else if (pStyle === 'domain_shrines') {
      const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#7F1D1D', roughness: 0.64, envMapIntensity: 0.16 });
      const crimsonMat = new THREE.MeshStandardMaterial({
        color: '#EF4444',
        emissive: '#DC2626',
        emissiveIntensity: 0.68,
        roughness: 0.36,
        envMapIntensity: 0.2,
      });
      for (const sx of [-9, 9]) {
        for (const px of [-1.8, 1.8]) {
          const pillar = new THREE.Mesh(createTurnedPillarGeo(0.36, 7.2), darkWoodMat);
          pillar.position.set(sx + px, -0.6, minZ - 9);
          this.arenaGroup.add(pillar);
        }
        const beam = new THREE.Mesh(createCurvedKasagiBeamGeo(5.4), crimsonMat);
        beam.position.set(sx, 6.2, minZ - 9);
        this.arenaGroup.add(beam);
      }
    } else if (pStyle === 'tournament_lights') {
      const bldgMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.7, metalness: 0.2, envMapIntensity: 0.2 });
      const glowBarMat = new THREE.MeshBasicMaterial({ color: theme.accentColor });
      for (let i = -6; i <= 6; i += 1) {
        if (Math.abs(i) <= 1) continue;
        const h = 7 + ((Math.abs(i * 11) % 6) * 2.2);
        const bx = i * 4.3;
        const bz = minZ - 13 - (Math.abs(i) % 3) * 5.5;
        const bldg = new THREE.Mesh(
          createBeveledSlabGeo(3.0, h, 3.0, 0.42, 0.1),
          bldgMat
        );
        bldg.position.set(bx, h * 0.5 - 1.1, bz);
        this.arenaGroup.add(bldg);

        const strip = new THREE.Mesh(
          createBeveledSlabGeo(3.12, 0.26, 3.12, 0.44, 0.05),
          glowBarMat
        );
        strip.position.set(bx, h - 1.7, bz);
        this.arenaGroup.add(strip);
      }
      for (const lx of [-10, 10]) {
        const pylon = new THREE.Mesh(createTurnedPillarGeo(0.34, 12.6), bldgMat);
        pylon.position.set(lx, -0.8, minZ - 10);
        this.arenaGroup.add(pylon);
        const lamp = new THREE.Mesh(
          createBeveledSlabGeo(2.6, 0.72, 0.58, 0.2, 0.08),
          glowBarMat
        );
        lamp.position.set(lx, 12.0, minZ - 9.6);
        this.arenaGroup.add(lamp);
      }
    } else if (pStyle === 'soul_torii') {
      const whiteWallMat = new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.64, envMapIntensity: 0.18 });
      const roofMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.7, envMapIntensity: 0.16 });
      const goldMat = new THREE.MeshStandardMaterial({
        color: '#FACC15',
        emissive: '#F59E0B',
        emissiveIntensity: 0.45,
        roughness: 0.32,
        envMapIntensity: 0.25,
      });
      for (let i = -5; i <= 5; i += 1) {
        if (i === 0) continue;
        const x = i * 4.8;
        const z = minZ - 10 - (Math.abs(i) % 2) * 4.5;
        const tower = new THREE.Mesh(
          createBeveledSlabGeo(2.6, 6.2, 2.6, 0.32, 0.08),
          whiteWallMat
        );
        tower.position.set(x, 2.2, z);
        this.arenaGroup.add(tower);
        const roof = new THREE.Mesh(
          createCurvedPagodaRoofGeo(2.35, 1.75, 8),
          roofMat
        );
        roof.position.set(x, 5.2, z);
        this.arenaGroup.add(roof);
        const fin = new THREE.Mesh(createSculptedOrbGeo(0.32, 0.42, 0.32, 8, 5), goldMat);
        fin.position.set(x, 7.2, z);
        this.arenaGroup.add(fin);
      }
    } else {
      // monarch_obelisks: faceted obsidian mana crystal monoliths
      const monoMat = new THREE.MeshStandardMaterial({ color: '#312E81', roughness: 0.42, metalness: 0.32, envMapIntensity: 0.22 });
      const runeMat = new THREE.MeshBasicMaterial({ color: theme.accentColor });
      for (let i = -5; i <= 5; i += 1) {
        if (i === 0) continue;
        const h = 9 + (Math.abs(i * 5) % 6) * 2.2;
        const mx = i * 4.8;
        const mz = minZ - 10 - (Math.abs(i) % 3) * 5;
        const pts = [
          new THREE.Vector2(1.2, 0),
          new THREE.Vector2(1.45, h * 0.25),
          new THREE.Vector2(1.05, h * 0.78),
          new THREE.Vector2(0, h),
        ];
        const mono = new THREE.Mesh(new THREE.LatheGeometry(pts, 6), monoMat);
        mono.position.set(mx, -1.1, mz);
        mono.rotation.z = i * 0.04;
        this.arenaGroup.add(mono);

        const ring = new THREE.Mesh(createSculptedRingGeo(1.38, 0.1, 16, 1), runeMat);
        ring.position.set(mx, h * 0.55, mz);
        this.arenaGroup.add(ring);
      }
    }

    // Flanking lateral biome scenery along courtyard sides so landscape never shows empty black sidebars
    const flankStoneMat = new THREE.MeshStandardMaterial({
      color: theme.wallSide,
      roughness: 0.8,
      metalness: 0.08,
      envMapIntensity: 0.18,
    });
    const flankAccentMat = new THREE.MeshStandardMaterial({
      color: theme.accentColor,
      emissive: theme.accentColor,
      emissiveIntensity: 0.38,
      roughness: 0.35,
    });
    for (const side of [-1, 1]) {
      const baseSideX = side < 0 ? minX - 4.4 : maxX + 4.4;
      const farSideX = side < 0 ? minX - 9.2 : maxX + 9.2;
      for (let row = 0; row < 5; row += 1) {
        const rz = minZ + 1.2 + row * 5.6;
        const terrace = new THREE.Mesh(
          createOrganicBoulderGeo(2.8, 1.05 + (row % 2) * 0.35, 3.1, row * 3.1 + side, 2),
          flankStoneMat
        );
        terrace.position.set(baseSideX - side * (row % 2) * 0.5, -0.65, rz);
        terrace.receiveShadow = true;
        this.arenaGroup.add(terrace);

        const outerRidge = new THREE.Mesh(
          createOrganicBoulderGeo(3.6, 1.9 + (row % 3) * 0.55, 3.8, row * 5.2 + side * 2, 2),
          flankStoneMat
        );
        outerRidge.position.set(farSideX, -0.35, rz - 1.2);
        this.arenaGroup.add(outerRidge);

        if (row % 2 === 0) {
          const sideBeacon = new THREE.Mesh(
            createTurnedPillarGeo(0.28, 2.3),
            flankStoneMat
          );
          sideBeacon.position.set(baseSideX + side * 0.6, 0.1, rz);
          this.arenaGroup.add(sideBeacon);

          const orb = new THREE.Mesh(
            createSculptedOrbGeo(0.24, 0.3, 0.24, 8, 5),
            flankAccentMat
          );
          orb.position.set(baseSideX + side * 0.6, 2.55, rz);
          this.arenaGroup.add(orb);
        }
      }
    }
  }

  public setPortalState(portalOpen: boolean, theme: ArenaBiomeTheme): void {
    if (this.portalVortexMesh) {
      const mat = this.portalVortexMesh.material as THREE.MeshBasicMaterial;
      mat.color.set(portalOpen ? theme.portalGlow : '#0F172A');
      mat.opacity = portalOpen ? 0.92 : 0.78;
    }
    if (this.portalBannerRing) {
      this.portalBannerRing.visible = portalOpen;
    }
    if (this.portalLight) {
      this.portalLight.intensity = portalOpen ? 3.2 : 0.6;
      this.portalLight.color.set(portalOpen ? theme.portalGlow : theme.accentColor);
    }
    if (this.towerStairSteps.length > 0 && !portalOpen) {
      this.stairRevealProgress = 0;
      for (const st of this.towerStairSteps) {
        st.mat.emissiveIntensity = 0.04;
        st.stripMat.color.set('#1E293B');
        st.stripMat.opacity = 0.45;
      }
    }
  }

  private resetDynamicPools(): void {
    for (const s of this.telegraphPool) s.mesh.visible = false;
    for (const l of this.laneTelegraphPool) l.mesh.visible = false;
    for (const sb of this.sweepBeamPool) sb.group.visible = false;
    for (const p of this.projectilePool) p.group.visible = false;
    for (const m of this.meteorPool) m.group.visible = false;
    for (const pt of this.particlePool) {
      pt.group.visible = false;
      pt.hasPrev = false;
    }
    for (const sw of this.kiShockPool) {
      sw.life = 0;
      sw.group.visible = false;
    }
    this.spawnedKiShockKeys.clear();
    for (const cb of this.clashBurstPool) {
      cb.life = 0;
      cb.group.visible = false;
    }
    this.spawnedClashKeys.clear();
    this.clashPulseCooldown = 0;
    this.kiFlashTimer = 0;
    for (const b of this.koBurstPool) {
      b.life = 0;
      b.group.visible = false;
    }
    for (const tc of this.terrainContactPool) {
      tc.life = 0;
      tc.group.visible = false;
    }
    for (const g of this.dashTrailPool) {
      g.life = 0;
      g.group.visible = false;
    }
    for (const br of this.berryPool) {
      br.group.visible = false;
    }
    for (const bm of this.playerBeamPool) {
      bm.group.visible = false;
    }
    for (const cl of this.playerClonePool) {
      cl.group.visible = false;
    }
    for (const au of this.techAuraPool) {
      au.group.visible = false;
    }
    for (const imp of this.techImpactPool) {
      imp.group.visible = false;
    }
    for (const cm of this.craterPool) {
      cm.visible = false;
    }
    this.craterCursor = 0;
    this.stampedImpactKeys.clear();
    for (const d of this.dyingEnemyRigs.values()) {
      this.entitiesGroup.remove(d.rig.root);
      disposeSemiChibiGroup3D(d.rig.root);
    }
    this.dyingEnemyRigs.clear();
    for (const d of this.dyingPetRigs.values()) {
      this.entitiesGroup.remove(d.rig.root);
      disposeSemiChibiGroup3D(d.rig.root);
    }
    this.dyingPetRigs.clear();
    if (this.justDodgeRingMesh) this.justDodgeRingMesh.visible = false;
    if (this.playerPetShockwave) this.playerPetShockwave.visible = false;
    if (this.safeZoneRing) this.safeZoneRing.visible = false;
    if (this.safeZoneFill) this.safeZoneFill.visible = false;
    if (this.aimGuideGroup) this.aimGuideGroup.visible = false;
    if (this.transformWaveRing) this.transformWaveRing.visible = false;
    if (this.transformGroup) this.transformGroup.visible = false;
    if (this.ultimateGroup) this.ultimateGroup.visible = false;
    if (this.clashVfxGroup) this.clashVfxGroup.visible = false;
    this.reticleMesh.visible = false;
  }

  public rebuildObstacles(obstacles: ArenaObstacle[]): void {
    this.resetDynamicPools();
    while (this.obstaclesGroup.children.length > 0) {
      const c = this.obstaclesGroup.children[0];
      this.obstaclesGroup.remove(c);
      disposeSemiChibiGroup3D(c);
    }
    this.waterNodes = [];
    this.lavaNodes = [];
    this.quicksandNodes = [];
    this.windRibbonMeshes = [];
    this.iceNodes = [];
    this.pvpCrystalTops = [];
    this.shockPadNodes.clear();
    this.obstacleNodeMap.clear();
    this.obstacleRoots.clear();

    for (let idx = 0; idx < obstacles.length; idx += 1) {
      const obs = obstacles[idx];
      const cx = this.toWorldX(obs.x + obs.w * 0.5);
      const cz = this.toWorldZ(obs.y + obs.h * 0.5);
      const ww = obs.w * WORLD_SCALE;
      const wh = obs.h * WORLD_SCALE;
      const seed = (obs.seedVariant ?? idx * 3.17) + Math.round(cx * 7 + cz * 11);

      if (obs.kind === 'stone') {
        // SCULPTED LARGE CRAGGY GRANITE BOULDER CLUSTER (grounded shadow + fractured base + flanking boulders + glowing mineral veins + rubble)
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        g.rotation.y = -(obs.rotation ?? 0);
        const shadow = new THREE.Mesh(
          this.createFlatQuadXYGeo(ww * 1.24, wh * 1.24),
          new THREE.MeshBasicMaterial({
            map: getSoftShadowDataTexture(),
            transparent: true,
            opacity: 0.48,
            depthWrite: false,
          })
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.015;
        g.add(shadow);

        const themeBaseHex = this.currentTheme?.wallSide || '#334155';
        const themeTopHex = this.currentTheme?.wallTop || '#64748B';
        const themeSealHex = this.currentTheme?.accentColor || '#F59E0B';
        const baseColor = this.blendHexColor('#334155', themeBaseHex, 0.42);
        const stoneColor = this.blendHexColor('#64748B', themeTopHex, 0.36);

        const baseMat = new THREE.MeshStandardMaterial({
          color: baseColor,
          roughness: 0.82,
          metalness: 0.12,
          envMapIntensity: 0.28,
        });
        const stoneMat = new THREE.MeshStandardMaterial({
          color: stoneColor,
          roughness: 0.64,
          metalness: 0.14,
          envMapIntensity: 0.34,
        });
        const highlightMat = new THREE.MeshStandardMaterial({
          color: '#FACC15',
          roughness: 0.24,
          metalness: 0.42,
          emissive: themeSealHex,
          emissiveIntensity: 0.64,
          envMapIntensity: 0.55,
        });

        const baseShape = createOrganicBlobShape(ww * 0.5, wh * 0.5, seed, 14);
        const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
          depth: 0.34,
          bevelEnabled: true,
          bevelThickness: 0.1,
          bevelSize: 0.09,
          bevelSegments: 2,
        });
        baseGeo.rotateX(-Math.PI / 2);
        const ledge = new THREE.Mesh(baseGeo, baseMat);
        ledge.position.y = 0.02;
        ledge.castShadow = true;
        ledge.receiveShadow = true;
        g.add(ledge);

        const mainBoulder = new THREE.Mesh(
          createOrganicBoulderGeo(ww * 0.38, 1.52, wh * 0.36, seed + 1.1, 1),
          stoneMat
        );
        mainBoulder.position.set(-ww * 0.05, 0.92, -wh * 0.04);
        mainBoulder.castShadow = true;
        mainBoulder.receiveShadow = true;
        g.add(mainBoulder);

        const sideBoulderA = new THREE.Mesh(
          createOrganicBoulderGeo(ww * 0.27, 1.02, wh * 0.28, seed + 2.8, 1),
          stoneMat
        );
        sideBoulderA.position.set(ww * 0.23, 0.62, wh * 0.18);
        sideBoulderA.castShadow = true;
        sideBoulderA.receiveShadow = true;
        g.add(sideBoulderA);

        const sideBoulderB = new THREE.Mesh(
          createOrganicBoulderGeo(ww * 0.24, 0.88, wh * 0.24, seed + 4.4, 1),
          baseMat
        );
        sideBoulderB.position.set(-ww * 0.24, 0.52, wh * 0.16);
        sideBoulderB.castShadow = true;
        sideBoulderB.receiveShadow = true;
        g.add(sideBoulderB);

        const coreSz = Math.max(0.24, ww * 0.15);
        const fissureCore = new THREE.Mesh(
          createSculptedOrbGeo(coreSz, coreSz, coreSz, 6, 4),
          highlightMat
        );
        fissureCore.scale.set(1.15, 1.48, 0.9);
        fissureCore.position.set(-ww * 0.04, 1.72, -wh * 0.03);
        fissureCore.rotation.set(0.22, seed, -0.18);
        g.add(fissureCore);

        // Chiseled glowing Definitiva-seal mineral crack veins embedded into the boulder flanks
        for (let v = 0; v < 3; v += 1) {
          const ang = seed + v * 2.1;
          const vein = new THREE.Mesh(
            createSculptedSlabGeo(0.08, 0.72, 0.14, 0.015, 0.02),
            highlightMat
          );
          vein.position.set(Math.cos(ang) * ww * 0.22, 0.78 + v * 0.12, Math.sin(ang) * wh * 0.2);
          vein.rotation.set(0.32, ang, 0.28);
          g.add(vein);
        }

        // Surrounding base rubble chips
        for (let r = 0; r < 5; r += 1) {
          const ang = seed + r * 1.26;
          const pebble = new THREE.Mesh(
            createOrganicBoulderGeo(0.22, 0.16, 0.19, seed + r * 2.1, 1),
            baseMat
          );
          pebble.position.set(Math.cos(ang) * ww * 0.44, 0.12, Math.sin(ang) * wh * 0.44);
          pebble.castShadow = true;
          g.add(pebble);
        }

        this.obstacleNodeMap.set(obs.id, {
          group: g,
          maxHp: obs.maxHp || 100,
          lastHpPct: 1,
          lastRicochetCount: 0,
          hitShakeTimer: 0,
          ricochetFlashTimer: 0,
          destroyedHandled: false,
          baseX: cx,
          baseZ: cz,
          pillarMeshes: [mainBoulder, sideBoulderA, sideBoulderB, fissureCore],
          stoneMats: [baseMat, stoneMat],
          accentMat: highlightMat,
        });
        this.obstacleRoots.set(obs.id, { group: g, obs, baseCx: cx, baseCz: cz });
        this.obstaclesGroup.add(g);
      } else if (obs.kind === 'mini_wall') {
        // SCULPTED 3D MINI-WALL PARAPET (only shatterable with Definitiva / Ataque 3)
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        g.rotation.y = -(obs.rotation ?? 0);

        const wallShadow = new THREE.Mesh(
          this.createDiscXYGeo(Math.max(ww, wh) * 0.56, 22),
          new THREE.MeshBasicMaterial({
            color: '#020617',
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
          })
        );
        wallShadow.rotation.x = -Math.PI / 2;
        wallShadow.position.y = 0.015;
        wallShadow.scale.set(1, wh / Math.max(0.25, ww), 1);
        g.add(wallShadow);

        const wallThemeBase = this.currentTheme?.wallSide || '#334155';
        const wallThemeTop = this.currentTheme?.wallTop || '#64748B';
        const plinthMat = new THREE.MeshStandardMaterial({
          color: this.blendHexColor('#334155', wallThemeBase, 0.45),
          roughness: 0.72,
          metalness: 0.18,
          envMapIntensity: 0.34,
        });
        const masonryMat = new THREE.MeshStandardMaterial({
          color: this.blendHexColor('#64748B', wallThemeTop, 0.38),
          roughness: 0.56,
          metalness: 0.22,
          envMapIntensity: 0.38,
        });
        const capMat = new THREE.MeshStandardMaterial({
          color: this.blendHexColor('#94A3B8', wallThemeTop, 0.24),
          roughness: 0.4,
          metalness: 0.28,
          envMapIntensity: 0.44,
        });
        const sealGlowMat = new THREE.MeshStandardMaterial({
          color: '#F59E0B',
          roughness: 0.2,
          metalness: 0.5,
          emissive: '#F59E0B',
          emissiveIntensity: 0.76,
        });

        const plinth = new THREE.Mesh(
          createBeveledSlabGeo(ww * 1.02, 0.22, wh * 1.06, 0.14, 0.04),
          plinthMat
        );
        plinth.position.y = 0.11;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        g.add(plinth);

        const wallCore = new THREE.Mesh(
          createBeveledSlabGeo(ww * 0.92, 0.86, wh * 0.82, 0.1, 0.04),
          masonryMat
        );
        wallCore.position.y = 0.62;
        wallCore.castShadow = true;
        wallCore.receiveShadow = true;
        g.add(wallCore);

        const topCornice = new THREE.Mesh(
          createBeveledSlabGeo(ww * 0.98, 0.16, wh * 0.96, 0.12, 0.03),
          capMat
        );
        topCornice.position.y = 1.1;
        topCornice.castShadow = true;
        g.add(topCornice);

        // Stepped merlons along wall crest + side buttresses
        const merlonCount = 3;
        const merlonList: THREE.Mesh[] = [wallCore, topCornice];
        for (let m = 0; m < merlonCount; m += 1) {
          const offsetX = (m - 1) * (ww * 0.31);
          const merlon = new THREE.Mesh(
            createBeveledSlabGeo(ww * 0.22, 0.24, wh * 0.84, 0.07, 0.025),
            capMat
          );
          merlon.position.set(offsetX, 1.28, 0);
          merlon.castShadow = true;
          g.add(merlon);
          merlonList.push(merlon);
        }

        for (const side of [-1, 1]) {
          const buttress = new THREE.Mesh(
            createSculptedSlabGeo(ww * 0.14, 0.76, wh * 1.08, 0.03, 0.03),
            plinthMat
          );
          buttress.position.set(side * ww * 0.44, 0.52, 0);
          buttress.castShadow = true;
          g.add(buttress);
        }

        // Front & back glowing Definitiva-seal rune band so player reads cover + Ultimate-destructible cue
        for (const zSign of [-1, 1]) {
          const runeStrip = new THREE.Mesh(
            createSculptedSlabGeo(ww * 0.68, 0.09, 0.06, 0.01, 0.015),
            sealGlowMat
          );
          runeStrip.position.set(0, 0.68, zSign * wh * 0.41);
          g.add(runeStrip);
        }

        this.obstacleNodeMap.set(obs.id, {
          group: g,
          maxHp: obs.maxHp || 100,
          lastHpPct: 1,
          lastRicochetCount: 0,
          hitShakeTimer: 0,
          ricochetFlashTimer: 0,
          destroyedHandled: false,
          baseX: cx,
          baseZ: cz,
          pillarMeshes: merlonList,
          stoneMats: [plinthMat, masonryMat, capMat],
          accentMat: sealGlowMat,
        });
        this.obstacleRoots.set(obs.id, { group: g, obs, baseCx: cx, baseCz: cz });
        this.obstaclesGroup.add(g);
      } else if (obs.kind === 'low_pillar') {
        // SCULPTED 3D LOW TACTICAL PILLAR (only shatterable with Definitiva / Ataque 3)
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        g.rotation.y = -(obs.rotation ?? 0);

        const colRadius = Math.min(ww, wh) * 0.42;
        const shadow = new THREE.Mesh(
          this.createDiscXYGeo(colRadius * 1.38, 22),
          new THREE.MeshBasicMaterial({
            color: '#020617',
            transparent: true,
            opacity: 0.46,
            depthWrite: false,
          })
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.016;
        g.add(shadow);

        const pillarThemeBase = this.currentTheme?.wallSide || '#334155';
        const pillarThemeTop = this.currentTheme?.wallTop || '#64748B';
        const plinthMat = new THREE.MeshStandardMaterial({
          color: this.blendHexColor('#334155', pillarThemeBase, 0.45),
          roughness: 0.7,
          metalness: 0.2,
          envMapIntensity: 0.34,
        });
        const shaftMat = new THREE.MeshStandardMaterial({
          color: this.blendHexColor('#64748B', pillarThemeTop, 0.38),
          roughness: 0.54,
          metalness: 0.24,
          envMapIntensity: 0.4,
        });
        const sealGlowMat = new THREE.MeshStandardMaterial({
          color: '#FACC15',
          roughness: 0.2,
          metalness: 0.5,
          emissive: '#F59E0B',
          emissiveIntensity: 0.78,
        });

        const basePedestal = new THREE.Mesh(
          createBeveledSlabGeo(ww * 0.96, 0.26, wh * 0.96, 0.16, 0.04),
          plinthMat
        );
        basePedestal.position.y = 0.13;
        basePedestal.castShadow = true;
        basePedestal.receiveShadow = true;
        g.add(basePedestal);

        const shaft = new THREE.Mesh(
          createSculptedLoftGeo(
            [
              { y: 0, rx: colRadius * 0.92, rz: colRadius * 0.92 },
              { y: 0.28, rx: colRadius * 0.76, rz: colRadius * 0.76 },
              { y: 0.85, rx: colRadius * 0.72, rz: colRadius * 0.72 },
              { y: 1.08, rx: colRadius * 0.86, rz: colRadius * 0.86 },
            ],
            10
          ),
          shaftMat
        );
        shaft.position.y = 0.24;
        shaft.castShadow = true;
        shaft.receiveShadow = true;
        g.add(shaft);

        const runeCollar = new THREE.Mesh(
          createSculptedRingGeo(colRadius * 0.8, 0.05, 16, 1),
          sealGlowMat
        );
        runeCollar.position.y = 0.88;
        g.add(runeCollar);

        const capital = new THREE.Mesh(
          createBeveledSlabGeo(ww * 0.88, 0.22, wh * 0.88, 0.14, 0.035),
          plinthMat
        );
        capital.position.y = 1.42;
        capital.castShadow = true;
        g.add(capital);

        const crownGem = new THREE.Mesh(
          this.isPvpDuel
            ? new THREE.OctahedronGeometry(colRadius * 0.42, 0)
            : createSculptedOrbGeo(colRadius * 0.34, colRadius * 0.46, colRadius * 0.34, 6, 4),
          sealGlowMat
        );
        crownGem.position.y = this.isPvpDuel ? 1.88 : 1.68;
        if (this.isPvpDuel) {
          const holderMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.4, metalness: 0.65 });
          for (let pr = 0; pr < 4; pr += 1) {
            const ang = (pr * Math.PI) / 2 + Math.PI / 4;
            const prong = new THREE.Mesh(createSculptedSpireGeo(0.08, 0.08, 0.42, 5, 0), holderMat);
            prong.position.set(Math.cos(ang) * colRadius * 0.42, 1.52, Math.sin(ang) * colRadius * 0.42);
            prong.rotation.z = -Math.cos(ang) * 0.28;
            prong.rotation.x = Math.sin(ang) * 0.28;
            g.add(prong);
          }
          const halo = new THREE.Mesh(createSculptedRingGeo(colRadius * 0.56, 0.032, 18, 1), sealGlowMat);
          halo.position.y = 1.88;
          g.add(halo);
          this.pvpCrystalTops.push({ mesh: crownGem, baseY: 1.88, phase: cx * 0.7 + cz * 0.4 });
        }
        g.add(crownGem);

        this.obstacleNodeMap.set(obs.id, {
          group: g,
          maxHp: obs.maxHp || 100,
          lastHpPct: 1,
          lastRicochetCount: 0,
          hitShakeTimer: 0,
          ricochetFlashTimer: 0,
          destroyedHandled: false,
          baseX: cx,
          baseZ: cz,
          pillarMeshes: [shaft, capital, crownGem],
          stoneMats: [plinthMat, shaftMat],
          accentMat: sealGlowMat,
        });
        this.obstacleRoots.set(obs.id, { group: g, obs, baseCx: cx, baseCz: cz });
        this.obstaclesGroup.add(g);
      } else if (obs.kind === 'water') {
        // SCULPTED TURQUOISE POOL (wet mossy stones, translucent vertex-animated ripples, reflections & splash response)
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        g.rotation.y = -(obs.rotation ?? 0);

        const rimStoneMat = new THREE.MeshStandardMaterial({
          color: '#334155',
          roughness: 0.48,
          metalness: 0.16,
          envMapIntensity: 0.4,
        });
        const mossStoneMat = new THREE.MeshStandardMaterial({
          color: '#166534',
          roughness: 0.72,
          metalness: 0.06,
          envMapIntensity: 0.25,
        });
        const waterBedMat = new THREE.MeshStandardMaterial({
          color: '#075985',
          roughness: 0.24,
          metalness: 0.22,
          emissive: '#0284C7',
          emissiveIntensity: 0.26,
        });
        const waterSurfaceMat = new THREE.MeshStandardMaterial({
          color: '#22D3EE',
          roughness: 0.06,
          metalness: 0.38,
          transparent: true,
          opacity: 0.78,
          emissive: '#0EA5E9',
          emissiveIntensity: 0.36,
          envMapIntensity: 0.95,
        });
        const rippleMat = new THREE.MeshBasicMaterial({
          color: '#E0F2FE',
          transparent: true,
          opacity: 0.7,
          side: THREE.DoubleSide,
          depthWrite: false,
        });

        const outerShape = createOrganicBlobShape(ww * 0.54, wh * 0.54, seed, 18);
        const holePath = new THREE.Path();
        const innerPts = createOrganicBlobShape(ww * 0.43, wh * 0.43, seed + 0.5, 18).getPoints(18);
        holePath.setFromPoints(innerPts);
        outerShape.holes.push(holePath);

        const rimGeo = new THREE.ExtrudeGeometry(outerShape, {
          depth: 0.18,
          bevelEnabled: true,
          bevelThickness: 0.05,
          bevelSize: 0.06,
          bevelSegments: 2,
        });
        rimGeo.rotateX(-Math.PI / 2);
        const rimMesh = new THREE.Mesh(rimGeo, rimStoneMat);
        rimMesh.position.y = 0.015;
        rimMesh.receiveShadow = true;
        g.add(rimMesh);

        const bedPolar = createPolarDiscMeshGeo(ww * 0.45, wh * 0.45, seed + 0.4, 18, 2);
        const bedMesh = new THREE.Mesh(bedPolar.geo, waterBedMat);
        bedMesh.position.y = 0.025;
        g.add(bedMesh);

        const polarWater = createPolarDiscMeshGeo(ww * 0.44, wh * 0.44, seed + 0.4, 24, 5);
        const surfaceMesh = new THREE.Mesh(polarWater.geo, waterSurfaceMat);
        surfaceMesh.position.y = 0.088;
        surfaceMesh.receiveShadow = true;
        g.add(surfaceMesh);

        const minWaterDim = Math.min(ww, wh);
        const glintMesh = new THREE.Mesh(
          this.createAnnulusXYGeo(minWaterDim * 0.1, minWaterDim * 0.28, 16, 0, Math.PI * 0.85),
          new THREE.MeshBasicMaterial({
            color: '#F0F9FF',
            transparent: true,
            opacity: 0.34,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        glintMesh.rotation.x = -Math.PI / 2;
        glintMesh.position.y = 0.105;
        g.add(glintMesh);

        const rippleA = new THREE.Mesh(
          this.createAnnulusXYGeo(minWaterDim * 0.14, minWaterDim * 0.21, 26),
          rippleMat
        );
        rippleA.rotation.x = -Math.PI / 2;
        rippleA.position.y = 0.112;
        g.add(rippleA);

        const rippleB = new THREE.Mesh(
          this.createAnnulusXYGeo(minWaterDim * 0.08, minWaterDim * 0.14, 24),
          rippleMat.clone()
        );
        rippleB.rotation.x = -Math.PI / 2;
        rippleB.position.y = 0.116;
        g.add(rippleB);

        const foamDotMat = new THREE.MeshBasicMaterial({
          color: '#E0F2FE',
          transparent: true,
          opacity: 0.72,
        });
        for (let r = 0; r < 6; r += 1) {
          const ang = seed + r * 1.05;
          const isSubmerged = r % 2 === 1;
          const pebble = new THREE.Mesh(
            createOrganicBoulderGeo(
              isSubmerged ? 0.26 : 0.3,
              isSubmerged ? 0.12 : 0.22,
              isSubmerged ? 0.22 : 0.28,
              seed + r * 1.7,
              1
            ),
            r % 3 === 0 ? mossStoneMat : rimStoneMat
          );
          const distFactor = isSubmerged ? 0.27 : 0.46;
          pebble.position.set(
            Math.cos(ang) * ww * distFactor,
            isSubmerged ? 0.07 : 0.16,
            Math.sin(ang) * wh * distFactor
          );
          pebble.castShadow = !isSubmerged;
          g.add(pebble);

          if (r < 3) {
            const drop = new THREE.Mesh(createSculptedOrbGeo(0.08, 0.09, 0.08, 6, 4), foamDotMat);
            drop.position.set(
              Math.cos(ang + 0.8) * ww * 0.18,
              0.19,
              Math.sin(ang + 0.8) * wh * 0.18
            );
            g.add(drop);
          }
        }

        this.waterNodes.push({
          group: g,
          cx,
          cz,
          maxRadiusW: Math.max(ww, wh) * 0.56,
          seed,
          surfaceGeo: polarWater.geo,
          basePos: polarWater.basePos,
          radiiNorm: polarWater.radiiNorm,
          angles: polarWater.angles,
          surfaceMat: waterSurfaceMat,
          ripples: [rippleA, rippleB],
          glintMesh,
          splashBoost: 0,
        });
        this.obstacleRoots.set(obs.id, { group: g, obs, baseCx: cx, baseCz: cz });
        this.obstaclesGroup.add(g);
      } else if (obs.kind === 'quicksand') {
        // SUNKEN 3D QUICKSAND FUNNEL (Lathe 3D sloped basin + inward-contracting spiral vortex + shifting dunes)
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        g.rotation.y = -(obs.rotation ?? 0);

        const duneRimMat = new THREE.MeshStandardMaterial({
          color: '#92400E',
          roughness: 0.9,
          metalness: 0.04,
          envMapIntensity: 0.18,
        });
        const sandPitMat = new THREE.MeshStandardMaterial({
          color: '#D97706',
          roughness: 0.92,
          metalness: 0.02,
          emissive: '#78350F',
          emissiveIntensity: 0.26,
        });
        const debrisMat = new THREE.MeshStandardMaterial({
          color: '#B45309',
          roughness: 0.82,
          metalness: 0.08,
        });
        const vortexMat = new THREE.MeshBasicMaterial({
          color: '#FDE68A',
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
          depthWrite: false,
        });

        const outerShape = createOrganicBlobShape(ww * 0.54, wh * 0.54, seed + 1.2, 18);
        const holePath = new THREE.Path();
        holePath.setFromPoints(
          createOrganicBlobShape(ww * 0.42, wh * 0.42, seed + 1.4, 18).getPoints(18)
        );
        outerShape.holes.push(holePath);
        const duneGeo = new THREE.ExtrudeGeometry(outerShape, {
          depth: 0.16,
          bevelEnabled: true,
          bevelThickness: 0.05,
          bevelSize: 0.06,
          bevelSegments: 2,
        });
        duneGeo.rotateX(-Math.PI / 2);
        const rimMesh = new THREE.Mesh(duneGeo, duneRimMat);
        rimMesh.position.y = 0.015;
        rimMesh.receiveShadow = true;
        g.add(rimMesh);

        // Sunken funnel profile via LatheGeometry (sloping down toward dark core)
        const minDim = Math.min(ww, wh);
        const lathePts = [
          new THREE.Vector2(0.01, -0.22),
          new THREE.Vector2(minDim * 0.13, -0.16),
          new THREE.Vector2(minDim * 0.25, -0.06),
          new THREE.Vector2(minDim * 0.38, 0.02),
          new THREE.Vector2(minDim * 0.46, 0.05),
        ];
        const funnelGeo = new THREE.LatheGeometry(lathePts, 24);
        const funnelMesh = new THREE.Mesh(funnelGeo, sandPitMat);
        funnelMesh.scale.set(ww / Math.max(0.1, minDim), 1, wh / Math.max(0.1, minDim));
        funnelMesh.position.y = 0.04;
        funnelMesh.receiveShadow = true;
        g.add(funnelMesh);

        const funnelCenter = new THREE.Mesh(
          this.createDiscXYGeo(minDim * 0.14, 22),
          new THREE.MeshBasicMaterial({
            color: '#451A03',
            transparent: true,
            opacity: 0.88,
          })
        );
        funnelCenter.rotation.x = -Math.PI / 2;
        funnelCenter.position.y = 0.032;
        g.add(funnelCenter);

        const swirls: Array<{
          mesh: THREE.Mesh;
          speed: number;
          phase: number;
          mat: THREE.MeshBasicMaterial;
        }> = [];
        const swirlDefs = [
          { rIn: 0.27, rOut: 0.37, y: 0.066, spd: 2.2, ph: 0 },
          { rIn: 0.18, rOut: 0.26, y: 0.072, spd: -3.1, ph: 0.33 },
          { rIn: 0.1, rOut: 0.17, y: 0.078, spd: 4.0, ph: 0.66 },
          { rIn: 0.05, rOut: 0.1, y: 0.084, spd: -5.2, ph: 0.85 },
        ];
        for (let s = 0; s < swirlDefs.length; s += 1) {
          const sd = swirlDefs[s];
          const sMat = vortexMat.clone();
          const swMesh = new THREE.Mesh(
            this.createAnnulusXYGeo(minDim * sd.rIn, minDim * sd.rOut, 24, s * 0.9, Math.PI * 1.45),
            sMat
          );
          swMesh.rotation.x = -Math.PI / 2;
          swMesh.position.y = sd.y;
          g.add(swMesh);
          swirls.push({ mesh: swMesh, speed: sd.spd, phase: sd.ph, mat: sMat });
        }

        // Half-buried tilted ruins & sandstone clumps along rim
        for (let d = 0; d < 4; d += 1) {
          const ang = seed + d * 1.57 + 0.3;
          const chunk = new THREE.Mesh(
            createOrganicBoulderGeo(0.28, 0.18, 0.22, seed + d * 3, 1),
            debrisMat
          );
          chunk.position.set(Math.cos(ang) * ww * 0.39, 0.08, Math.sin(ang) * wh * 0.39);
          chunk.rotation.set(0.32, ang, -0.24);
          g.add(chunk);
        }

        this.quicksandNodes.push({
          group: g,
          seed,
          funnelMesh,
          duneMesh: rimMesh,
          swirls,
        });
        this.obstacleRoots.set(obs.id, { group: g, obs, baseCx: cx, baseCz: cz });
        this.obstaclesGroup.add(g);
      } else if (obs.kind === 'wind') {
        // WALKABLE DIRECTIONAL WIND TUNNEL PAD
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        g.rotation.y = -(obs.rotation ?? 0);

        const frameMat = new THREE.MeshStandardMaterial({
          color: '#1E293B',
          roughness: 0.56,
          metalness: 0.28,
          envMapIntensity: 0.34,
        });
        const padMat = new THREE.MeshStandardMaterial({
          color: '#0E7490',
          roughness: 0.28,
          metalness: 0.2,
          emissive: '#06B6D4',
          emissiveIntensity: 0.32,
          transparent: true,
          opacity: 0.85,
        });
        const ribbonMat = new THREE.MeshBasicMaterial({
          color: '#A5F3FC',
          transparent: true,
          opacity: 0.82,
          side: THREE.DoubleSide,
          depthWrite: false,
        });

        const basePad = new THREE.Mesh(
          createBeveledSlabGeo(ww * 0.94, 0.08, wh * 0.94, 0.22, 0.03),
          frameMat
        );
        basePad.position.y = 0.04;
        basePad.receiveShadow = true;
        g.add(basePad);

        const innerPad = new THREE.Mesh(
          createBeveledSlabGeo(ww * 0.8, 0.06, wh * 0.8, 0.16, 0.02),
          padMat
        );
        innerPad.position.y = 0.065;
        g.add(innerPad);

        const wx = obs.windDirX ?? 0;
        const wz = obs.windDirY ?? -1;
        const wYaw = Math.atan2(wx, wz);

        for (let r = 0; r < 3; r += 1) {
          const rad = Math.min(ww, wh) * 0.18;
          const chevron = new THREE.Mesh(
            this.createAnnulusXYGeo(rad - 0.045, rad + 0.045, 14, 0, Math.PI * 0.85),
            ribbonMat
          );
          chevron.rotation.x = Math.PI / 2;
          chevron.rotation.z = -wYaw + Math.PI * 0.075;
          chevron.position.set(0, 0.13, 0);
          g.add(chevron);
          this.windRibbonMeshes.push({
            mesh: chevron,
            baseX: 0,
            baseZ: 0,
            dirX: wx,
            dirZ: wz,
            span: Math.min(ww, wh) * 0.56,
            phase: r / 3,
          });
        }

        this.obstacleRoots.set(obs.id, { group: g, obs, baseCx: cx, baseCz: cz });
        this.obstaclesGroup.add(g);
      } else if (obs.kind === 'ice') {
        // FRACTURED GLACIAL ICE PLATE (multi-layer frosted slab + internal crack veins + faceted 3D crystal spires)
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        g.rotation.y = -(obs.rotation ?? 0);

        const snowRimMat = new THREE.MeshStandardMaterial({
          color: '#F1F5F9',
          roughness: 0.55,
          metalness: 0.08,
          envMapIntensity: 0.45,
        });
        const icePlateMat = new THREE.MeshStandardMaterial({
          color: '#67E8F9',
          roughness: 0.08,
          metalness: 0.34,
          emissive: '#0284C7',
          emissiveIntensity: 0.28,
          transparent: true,
          opacity: 0.88,
          envMapIntensity: 0.98,
        });
        const iceVeinMat = new THREE.MeshBasicMaterial({
          color: '#F0F9FF',
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const frostShardMat = new THREE.MeshStandardMaterial({
          color: '#BAE6FD',
          roughness: 0.08,
          metalness: 0.38,
          emissive: '#38BDF8',
          emissiveIntensity: 0.5,
          transparent: true,
          opacity: 0.92,
          envMapIntensity: 0.98,
        });

        const baseSnow = new THREE.Mesh(
          createBeveledSlabGeo(ww * 0.98, 0.07, wh * 0.98, 0.34, 0.03),
          snowRimMat
        );
        baseSnow.position.y = 0.035;
        baseSnow.receiveShadow = true;
        g.add(baseSnow);

        const slab = new THREE.Mesh(
          createBeveledSlabGeo(ww * 0.88, 0.12, wh * 0.88, 0.28, 0.035),
          icePlateMat
        );
        slab.position.y = 0.072;
        slab.receiveShadow = true;
        g.add(slab);

        const minIce = Math.min(ww, wh);
        const frostRing = new THREE.Mesh(
          this.createAnnulusXYGeo(minIce * 0.2, minIce * 0.34, 6),
          iceVeinMat
        );
        frostRing.rotation.x = -Math.PI / 2;
        frostRing.rotation.z = seed;
        frostRing.position.y = 0.138;
        g.add(frostRing);

        // Internal crystalline fracture veins across slab
        for (let v = 0; v < 3; v += 1) {
          const crack = new THREE.Mesh(this.createFlatQuadXYGeo(minIce * 0.62, 0.06), iceVeinMat);
          crack.rotation.x = -Math.PI / 2;
          crack.rotation.z = seed + v * 1.05;
          crack.position.y = 0.136;
          g.add(crack);
        }

        const shards: Array<{
          mesh: THREE.Mesh;
          baseScaleX: number;
          baseScaleY: number;
          baseScaleZ: number;
          phase: number;
        }> = [];
        for (let c = 0; c < 7; c += 1) {
          const ang = seed + (c / 7) * Math.PI * 2;
          const radScale = c % 2 === 0 ? 0.41 : 0.35;
          const sx = Math.cos(ang) * ww * radScale;
          const sz = Math.sin(ang) * wh * radScale;
          const shard = new THREE.Mesh(createSculptedOrbGeo(0.23, 0.28, 0.23, 6, 4), frostShardMat);
          const hScl = 1.28 + (c % 3) * 0.44;
          shard.scale.set(0.68, hScl, 0.68);
          shard.position.set(sx, 0.24 + (c % 3) * 0.06, sz);
          shard.rotation.set(Math.sin(ang) * 0.24, ang, -Math.cos(ang) * 0.24);
          shard.castShadow = true;
          g.add(shard);
          shards.push({
            mesh: shard,
            baseScaleX: 0.68,
            baseScaleY: hScl,
            baseScaleZ: 0.68,
            phase: c * 0.9,
          });
        }

        this.iceNodes.push({
          group: g,
          seed,
          slabMesh: slab,
          frostRing,
          frostMat: iceVeinMat,
          shardMat: frostShardMat,
          shards,
        });
        this.obstacleRoots.set(obs.id, { group: g, obs, baseCx: cx, baseCz: cz });
        this.obstaclesGroup.add(g);
      } else if (obs.kind === 'shock') {
        // WALKABLE PERIODIC ELECTRIC COIL PAD
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        g.rotation.y = -(obs.rotation ?? 0);

        const padBaseMat = new THREE.MeshStandardMaterial({
          color: '#1E293B',
          roughness: 0.45,
          metalness: 0.55,
          envMapIntensity: 0.45,
        });
        const coreMat = new THREE.MeshStandardMaterial({
          color: '#FACC15',
          roughness: 0.2,
          metalness: 0.4,
          emissive: '#EAB308',
          emissiveIntensity: 0.35,
        });
        const arcRingMat = new THREE.MeshBasicMaterial({
          color: '#FDE047',
          transparent: true,
          opacity: 0.4,
          side: THREE.DoubleSide,
          depthWrite: false,
        });

        const base = new THREE.Mesh(
          createSculptedDiscPlateGeo(ww * 0.48, wh * 0.48, 0.1, 18),
          padBaseMat
        );
        base.position.y = 0.05;
        base.receiveShadow = true;
        g.add(base);

        const coil = new THREE.Mesh(
          createSculptedRingGeo(Math.min(ww, wh) * 0.32, 0.055, 20, 1),
          coreMat
        );
        coil.position.y = 0.11;
        g.add(coil);

        const arcRing = new THREE.Mesh(
          this.createAnnulusXYGeo(Math.min(ww, wh) * 0.22, Math.min(ww, wh) * 0.44, 24),
          arcRingMat
        );
        arcRing.rotation.x = -Math.PI / 2;
        arcRing.position.y = 0.125;
        g.add(arcRing);

        this.shockPadNodes.set(obs.id, { coreMat, ringMat: arcRingMat, ring: arcRing });
        this.obstacleRoots.set(obs.id, { group: g, obs, baseCx: cx, baseCz: cz });
        this.obstaclesGroup.add(g);
      } else {
        // INCANDESCENT VOLCANIC LAVA CRATER (breathing charred caldera rim + vertex-bubbling magma + fissure veins + crust plates + rising bubbles)
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        g.rotation.y = -(obs.rotation ?? 0);

        const basaltMat = new THREE.MeshStandardMaterial({
          color: '#1C1917',
          roughness: 0.86,
          metalness: 0.14,
          envMapIntensity: 0.2,
        });
        const crackGlowMat = new THREE.MeshStandardMaterial({
          color: '#EF4444',
          roughness: 0.3,
          emissive: '#DC2626',
          emissiveIntensity: 0.98,
        });
        const magmaMat = new THREE.MeshStandardMaterial({
          color: '#FB923C',
          roughness: 0.24,
          metalness: 0.15,
          emissive: '#EA580C',
          emissiveIntensity: 1.15,
        });
        const magmaCoreMat = new THREE.MeshStandardMaterial({
          color: '#FEF08A',
          roughness: 0.18,
          emissive: '#FACC15',
          emissiveIntensity: 1.4,
        });

        const outerShape = createOrganicBlobShape(ww * 0.54, wh * 0.54, seed, 16);
        const holePath = new THREE.Path();
        holePath.setFromPoints(
          createOrganicBlobShape(ww * 0.41, wh * 0.41, seed + 0.5, 16).getPoints(16)
        );
        outerShape.holes.push(holePath);
        const calderaGeo = new THREE.ExtrudeGeometry(outerShape, {
          depth: 0.2,
          bevelEnabled: true,
          bevelThickness: 0.06,
          bevelSize: 0.06,
          bevelSegments: 2,
        });
        calderaGeo.rotateX(-Math.PI / 2);
        const calderaRim = new THREE.Mesh(calderaGeo, basaltMat);
        calderaRim.position.y = 0.015;
        calderaRim.castShadow = true;
        calderaRim.receiveShadow = true;
        g.add(calderaRim);

        const polarLava = createPolarDiscMeshGeo(ww * 0.43, wh * 0.43, seed + 0.4, 24, 5);
        const magmaPool = new THREE.Mesh(polarLava.geo, magmaMat);
        magmaPool.position.y = 0.088;
        g.add(magmaPool);

        const corePolar = createPolarDiscMeshGeo(ww * 0.23, wh * 0.23, seed + 0.9, 14, 2);
        const corePool = new THREE.Mesh(corePolar.geo, magmaCoreMat);
        corePool.position.y = 0.115;
        g.add(corePool);

        // Glowing magma fissure veins radiating across rim
        for (let f = 0; f < 3; f += 1) {
          const ang = seed + f * 2.09;
          const fissure = new THREE.Mesh(
            createSculptedSlabGeo(ww * 0.34, 0.04, 0.07, 0.01, 0.015),
            crackGlowMat
          );
          fissure.position.set(Math.cos(ang) * ww * 0.34, 0.14, Math.sin(ang) * wh * 0.34);
          fissure.rotation.y = -ang;
          g.add(fissure);
        }

        const crustRocks: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
        for (let k = 0; k < 5; k += 1) {
          const ang = seed + k * 1.25;
          const isCrust = k % 2 === 0;
          const rock = new THREE.Mesh(
            createOrganicBoulderGeo(
              isCrust ? 0.36 : 0.28,
              isCrust ? 0.11 : 0.22,
              isCrust ? 0.28 : 0.26,
              seed + k * 1.9,
              1
            ),
            isCrust ? basaltMat : crackGlowMat
          );
          const distF = isCrust ? 0.26 : 0.45;
          const by = isCrust ? 0.105 : 0.19;
          rock.position.set(Math.cos(ang) * ww * distF, by, Math.sin(ang) * wh * distF);
          rock.castShadow = !isCrust;
          g.add(rock);
          if (isCrust) {
            crustRocks.push({ mesh: rock, baseY: by, phase: k * 1.3 });
          }
        }

        const bubbles: Array<{
          mesh: THREE.Mesh;
          baseX: number;
          baseZ: number;
          phase: number;
          speed: number;
        }> = [];
        for (let b = 0; b < 5; b += 1) {
          const ang = seed + b * 1.25;
          const distF = 0.1 + (b % 3) * 0.09;
          const bx = Math.cos(ang) * ww * distF;
          const bz = Math.sin(ang) * wh * distF;
          const br = b % 2 === 0 ? 0.14 : 0.1;
          const orb = new THREE.Mesh(
            createSculptedOrbGeo(br, br * 1.1, br, 6, 4),
            b % 2 === 0 ? magmaCoreMat : magmaMat
          );
          orb.position.set(bx, 0.2, bz);
          g.add(orb);
          bubbles.push({
            mesh: orb,
            baseX: bx,
            baseZ: bz,
            phase: b * 0.22,
            speed: 0.72 + (b % 3) * 0.24,
          });
        }

        this.lavaNodes.push({
          group: g,
          seed,
          magmaGeo: polarLava.geo,
          basePos: polarLava.basePos,
          radiiNorm: polarLava.radiiNorm,
          angles: polarLava.angles,
          magmaMat,
          coreMat: magmaCoreMat,
          corePool,
          calderaRim,
          crustRocks,
          bubbles,
        });
        this.obstacleRoots.set(obs.id, { group: g, obs, baseCx: cx, baseCz: cz });
        this.obstaclesGroup.add(g);
      }
    }
  }

  public setPlayerAndPet(
    playerMeta: ArenaSceneInitConfig['playerMeta'],
    equippedPet: MiniPetDef | null
  ): void {
    if (this.playerRig) {
      this.entitiesGroup.remove(this.playerRig.root);
      disposeSemiChibiGroup3D(this.playerRig.root);
      this.playerRig = null;
    }
    this.playerRig = buildSemiChibiRig3D({
      charId: playerMeta.charId,
      stageIndex: playerMeta.stageIndex,
      profile: playerMeta.profile,
      isPlayer: true,
      isBoss: false,
      roleKind: 'player',
      equippedAccessories: playerMeta.equippedAccessories,
    });
    if (this.isPvpDuel) {
      this.playerRig.baseScale = 1.46;
      this.playerRig.root.scale.setScalar(this.playerRig.baseScale);
      const allyRing = new THREE.Mesh(
        this.createAnnulusXYGeo(0.58, 0.72, 28),
        new THREE.MeshBasicMaterial({
          color: '#34D399',
          transparent: true,
          opacity: 0.84,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      allyRing.rotation.x = -Math.PI / 2;
      allyRing.position.y = 0.036;
      this.playerRig.root.add(allyRing);
    }
    this.playerRig.root.position.set(this.lastPlayerWX, 0, this.lastPlayerWZ);
    this.playerRig.proceduralGroup.rotation.y = this.lastPlayerYaw;
    this.entitiesGroup.add(this.playerRig.root);
    this.basePlayerAuraColor =
      playerMeta.charId === 'goku' && playerMeta.stageIndex === 0
        ? playerMeta.profile.trimColor || playerMeta.profile.auraColor || '#F59E0B'
        : playerMeta.profile.auraColor || '#38BDF8';
    if (this.playerStandee) {
      this.entitiesGroup.remove(this.playerStandee.root);
      this.playerStandee.dispose();
      this.playerStandee = null;
    }
    if (this.playerRig) {
      this.playerRig.root.visible = true;
    }
    this.basePlayerAuraIntensity =
      playerMeta.stageIndex > 0 ? 0.96 : playerMeta.charId === 'goku' ? 0.72 : 0.56;
    this.playerAuraLight.color.set(this.basePlayerAuraColor);
    this.playerAuraLight.intensity = this.basePlayerAuraIntensity;

    if (this.petRig) {
      this.entitiesGroup.remove(this.petRig.root);
      disposeSemiChibiGroup3D(this.petRig.root);
      this.petRig = null;
    }
    if (equippedPet) {
      this.petRig = buildSemiChibiPetRig3D(equippedPet);
      this.entitiesGroup.add(this.petRig.root);
      if (this.playerPetShockwave) {
        (this.playerPetShockwave.material as THREE.MeshBasicMaterial).color.set(
          equippedPet.accentColor || '#38BDF8'
        );
      }
    }
  }

  public syncEnemyWave(
    enemies: Array<{
      id: number;
      charId: string;
      stageIndex: number;
      profile: ChibiVisualProfile;
      isBoss: boolean;
      isElite?: boolean;
      isEnemyPet?: boolean;
      enemyPetDef?: MiniPetDef;
      enemyPetRole?: 'harasser' | 'support' | 'flanker';
      enemyRole?: FighterRoleKind;
    }>
  ): void {
    const aliveIds = new Set(enemies.map((e) => e.id));
    for (const [id, rig] of this.enemyRigs.entries()) {
      if (!aliveIds.has(id)) {
        if (this.koBurstPool.length > 0 && rig.root.position.lengthSq() > 0.001) {
          const burst = this.koBurstPool[this.koBurstCursor];
          this.koBurstCursor = (this.koBurstCursor + 1) % this.koBurstPool.length;
          burst.maxLife = rig.isBoss ? 0.56 : 0.36;
          burst.life = burst.maxLife;
          burst.group.visible = true;
          burst.group.position.set(rig.root.position.x, 0, rig.root.position.z);
          burst.group.scale.setScalar(rig.isBoss ? 1.55 : rig.isElite ? 1.05 : 0.85);
          burst.ringMat.color.set(rig.isBoss || rig.isElite ? '#FACC15' : '#FB923C');
          burst.outerRingMat.color.set(rig.isBoss ? '#EF4444' : '#38BDF8');
          burst.pillarMat.color.set(rig.isBoss ? '#EF4444' : '#38BDF8');
          burst.flashMat.color.set(rig.isBoss || rig.isElite ? '#FEF08A' : '#E0F2FE');
          this.triggerKiShock(
            rig.root.position.x,
            rig.root.position.z,
            rig.isBoss ? '#FACC15' : '#38BDF8',
            rig.isBoss ? 1.8 : 1.15,
            rig.isBoss ? 0.44 : 0.3
          );
        }
        const koLife = rig.isBoss ? 0.52 : 0.36;
        this.dyingEnemyRigs.set(id, { rig, life: koLife, maxLife: koLife });
        this.enemyRigs.delete(id);
        this.enemyRoleMap.delete(id);
        this.enemyIdentityMap.delete(id);
        const oldStandee = this.oppStandees.get(id);
        if (oldStandee) {
          this.entitiesGroup.remove(oldStandee.root);
          oldStandee.dispose();
          this.oppStandees.delete(id);
        }
      }
    }
    for (const [id, entry] of this.enemyPetRigs.entries()) {
      if (!aliveIds.has(id)) {
        if (this.koBurstPool.length > 0 && entry.rig.root.position.lengthSq() > 0.001) {
          const burst = this.koBurstPool[this.koBurstCursor];
          this.koBurstCursor = (this.koBurstCursor + 1) % this.koBurstPool.length;
          burst.maxLife = 0.32;
          burst.life = burst.maxLife;
          burst.group.visible = true;
          burst.group.position.set(entry.rig.root.position.x, 0, entry.rig.root.position.z);
          burst.group.scale.setScalar(0.7);
          burst.ringMat.color.set('#FB923C');
          burst.outerRingMat.color.set('#38BDF8');
          burst.pillarMat.color.set('#38BDF8');
          burst.flashMat.color.set('#E0F2FE');
        }
        this.dyingPetRigs.set(id, {
          rig: entry.rig,
          life: 0.32,
          maxLife: 0.32,
          baseScale: entry.baseScale,
        });
        this.enemyPetRigs.delete(id);
      }
    }
    for (const e of enemies) {
      const staleDying = this.dyingEnemyRigs.get(e.id);
      if (staleDying) {
        this.entitiesGroup.remove(staleDying.rig.root);
        disposeSemiChibiGroup3D(staleDying.rig.root);
        this.dyingEnemyRigs.delete(e.id);
      }
      const stalePetDying = this.dyingPetRigs.get(e.id);
      if (stalePetDying) {
        this.entitiesGroup.remove(stalePetDying.rig.root);
        disposeSemiChibiGroup3D(stalePetDying.rig.root);
        this.dyingPetRigs.delete(e.id);
      }
      if (e.isEnemyPet && e.enemyPetDef) {
        const oldHum = this.enemyRigs.get(e.id);
        if (oldHum) {
          this.entitiesGroup.remove(oldHum.root);
          disposeSemiChibiGroup3D(oldHum.root);
          this.enemyRigs.delete(e.id);
          this.enemyRoleMap.delete(e.id);
          this.enemyIdentityMap.delete(e.id);
        }
        const existingPet = this.enemyPetRigs.get(e.id);
        if (existingPet && existingPet.petId !== e.enemyPetDef.id) {
          this.entitiesGroup.remove(existingPet.rig.root);
          disposeSemiChibiGroup3D(existingPet.rig.root);
          this.enemyPetRigs.delete(e.id);
        }
        if (!this.enemyPetRigs.has(e.id)) {
          const petRig = buildSemiChibiPetRig3D(e.enemyPetDef);
          const enemyPetScale = 1.09;
          petRig.bodyGroup.scale.setScalar(enemyPetScale);
          const roleColor =
            e.enemyPetRole === 'support'
              ? '#34D399'
              : e.enemyPetRole === 'flanker'
              ? '#FB923C'
              : '#38BDF8';
          const hostileOuterRing = new THREE.Mesh(
            this.createAnnulusXYGeo(0.76, 0.9, 26),
            new THREE.MeshBasicMaterial({
              color: '#EF4444',
              transparent: true,
              opacity: 0.78,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          hostileOuterRing.rotation.x = -Math.PI / 2;
          hostileOuterRing.position.y = 0.026;
          petRig.root.add(hostileOuterRing);

          const roleMat = new THREE.MeshBasicMaterial({
            color: roleColor,
            transparent: true,
            opacity: 0.82,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const roleRing = new THREE.Mesh(
            this.createAnnulusXYGeo(0.56, 0.72, 24),
            roleMat
          );
          roleRing.rotation.x = -Math.PI / 2;
          roleRing.position.y = 0.032;
          petRig.root.add(roleRing);

          const shockwaveRing = new THREE.Mesh(
            this.createAnnulusXYGeo(0.45, 0.72, 24),
            new THREE.MeshBasicMaterial({
              color: roleColor,
              transparent: true,
              opacity: 0,
              side: THREE.DoubleSide,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          );
          shockwaveRing.rotation.x = -Math.PI / 2;
          shockwaveRing.position.y = 0.055;
          shockwaveRing.visible = false;
          petRig.root.add(shockwaveRing);

          const roleParts = new THREE.Group();
          const roleTrimMat = new THREE.MeshStandardMaterial({
            color: roleColor,
            roughness: 0.22,
            metalness: 0.65,
            emissive: roleColor,
            emissiveIntensity: 0.55,
          });
          if (e.enemyPetRole === 'support') {
            const halo = new THREE.Mesh(createSculptedRingGeo(0.42, 0.045, 22, 1), roleTrimMat);
            halo.position.y = 0.96;
            const prism = new THREE.Mesh(createSculptedOrbGeo(0.13, 0.17, 0.13, 6, 4), roleTrimMat);
            prism.position.y = 1.16;
            roleParts.add(halo, prism);
          } else if (e.enemyPetRole === 'flanker') {
            const bladeGeo = createSculptedBladeGeo(0.44, 0.095, 0.02);
            bladeGeo.rotateX(-Math.PI * 0.42);
            const bladeL = new THREE.Mesh(bladeGeo, roleTrimMat);
            bladeL.position.set(-0.38, 0.52, -0.18);
            bladeL.rotation.z = 0.34;
            const bladeR = new THREE.Mesh(bladeGeo, roleTrimMat);
            bladeR.position.set(0.38, 0.52, -0.18);
            bladeR.rotation.z = -0.34;
            roleParts.add(bladeL, bladeR);
          } else {
            const orbGeo = createSculptedOrbGeo(0.11, 0.14, 0.11, 6, 4);
            const podL = new THREE.Mesh(orbGeo, roleTrimMat);
            podL.position.set(-0.46, 0.62, 0.06);
            const podR = new THREE.Mesh(orbGeo, roleTrimMat);
            podR.position.set(0.46, 0.62, 0.06);
            roleParts.add(podL, podR);
          }
          petRig.bodyGroup.add(roleParts);

          this.entitiesGroup.add(petRig.root);
          this.enemyPetRigs.set(e.id, {
            rig: petRig,
            petId: e.enemyPetDef.id,
            role: e.enemyPetRole,
            roleRing,
            roleMat,
            roleParts,
            shockwaveRing,
            baseScale: enemyPetScale,
          });
        }
        continue;
      }

      const oldPet = this.enemyPetRigs.get(e.id);
      if (oldPet) {
        this.entitiesGroup.remove(oldPet.rig.root);
        disposeSemiChibiGroup3D(oldPet.rig.root);
        this.enemyPetRigs.delete(e.id);
      }
      const existing = this.enemyRigs.get(e.id);
      const wantElite = Boolean(e.isElite);
      const prevRole = this.enemyRoleMap.get(e.id);
      const nextIdentity = `${e.charId}|${e.stageIndex}|${e.profile.hairColor || ''}|${e.profile.eyeColor || ''}|${e.profile.facialMark || ''}|${e.profile.headgear || ''}|${e.profile.outfitStyle || ''}`;
      const prevIdentity = this.enemyIdentityMap.get(e.id);
      if (
        existing &&
        (existing.isBoss !== e.isBoss ||
          existing.isElite !== wantElite ||
          prevRole !== e.enemyRole ||
          prevIdentity !== nextIdentity)
      ) {
        this.entitiesGroup.remove(existing.root);
        disposeSemiChibiGroup3D(existing.root);
        this.enemyRigs.delete(e.id);
        this.enemyRoleMap.delete(e.id);
        this.enemyIdentityMap.delete(e.id);
      }
      if (!this.enemyRigs.has(e.id)) {
        const rig = buildSemiChibiRig3D({
          charId: e.charId,
          stageIndex: e.stageIndex,
          profile: e.profile,
          isPlayer: false,
          isBoss: e.isBoss,
          isElite: wantElite,
          roleKind: e.enemyRole || (e.isBoss ? 'boss' : wantElite ? 'elite' : 'normal'),
        });
        if (this.isPvpDuel) {
          rig.baseScale = 1.46;
          rig.root.scale.setScalar(rig.baseScale);
          const rivalRing = new THREE.Mesh(
            this.createAnnulusXYGeo(0.58, 0.74, 28),
            new THREE.MeshBasicMaterial({
              color: '#FB7185',
              transparent: true,
              opacity: 0.88,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          rivalRing.rotation.x = -Math.PI / 2;
          rivalRing.position.y = 0.036;
          rig.root.add(rivalRing);
        }
        this.entitiesGroup.add(rig.root);
        this.enemyRigs.set(e.id, rig);
        this.enemyRoleMap.set(e.id, e.enemyRole);
        this.enemyIdentityMap.set(e.id, nextIdentity);
      }
      const oldStandee = this.oppStandees.get(e.id);
      if (oldStandee) {
        this.entitiesGroup.remove(oldStandee.root);
        oldStandee.dispose();
        this.oppStandees.delete(e.id);
      }
      if (this.isPvpDuel && !e.isEnemyPet) {
        const oppRig = this.enemyRigs.get(e.id);
        if (oppRig) oppRig.root.visible = true;
      }
    }
  }

  private projectToScreen(wx: number, wy: number, wz: number): { x: number; y: number; visible: boolean } {
    _v3Proj.set(wx, wy, wz).project(this.camera);
    const sx = (_v3Proj.x * 0.5 + 0.5) * this.vpW;
    const sy = (-_v3Proj.y * 0.5 + 0.5) * this.vpH;
    return { x: sx, y: sy, visible: _v3Proj.z >= -1 && _v3Proj.z <= 1 };
  }

  public syncFrame(payload: ArenaFrameSyncPayload): void {
    if (this.disposed) return;

    const safePX = Number.isFinite(payload.player.x) ? payload.player.x : this.arenaW * 0.5;
    const safePY = Number.isFinite(payload.player.y) ? payload.player.y : this.arenaH * 0.75;
    const pWX = this.toWorldX(safePX);
    const pWZ = this.toWorldZ(safePY);
    this.lastPlayerWX = pWX;
    this.lastPlayerWZ = pWZ;
    this.lastPlayerYaw = Math.PI * 0.5 - (Number.isFinite(payload.player.facingAngle) ? payload.player.facingAngle : 0);

    const isTransforming = Boolean(payload.transform?.active);
    const transformProg = payload.transform?.progress ?? 0;
    const transformColor = payload.transform?.color || '#FACC15';
    const transformWaveTimer = payload.transform?.waveTimer ?? 0;

    const dt =
      this.lastSyncAnimTime > 0 && payload.animTime > this.lastSyncAnimTime
        ? Math.min(0.05, payload.animTime - this.lastSyncAnimTime)
        : 0.016;
    this.lastSyncAnimTime = payload.animTime;

    // Detect Portal open transition & Boss Phase 2 transitions automatically
    if (payload.portalOpen && !this.prevPortalOpen) {
      this.triggerPortalFocus();
    }
    this.prevPortalOpen = payload.portalOpen;

    const anyBossPhase2 = payload.enemies.some((e) => e.isBoss && e.bossPhase2);
    if (anyBossPhase2 && !this.prevBossPhase2) {
      this.triggerBossIntro('#EF4444');
    }
    this.prevBossPhase2 = anyBossPhase2;

    if (this.roomEnterTimer > 0) this.roomEnterTimer = Math.max(0, this.roomEnterTimer - dt);
    if (this.bossIntroTimer > 0) this.bossIntroTimer = Math.max(0, this.bossIntroTimer - dt);
    if (this.portalFocusTimer > 0) this.portalFocusTimer = Math.max(0, this.portalFocusTimer - dt);
    if (this.finisherFlashTimer > 0) this.finisherFlashTimer = Math.max(0, this.finisherFlashTimer - dt);
    if (this.kiFlashTimer > 0) this.kiFlashTimer = Math.max(0, this.kiFlashTimer - dt);
    if (isTransforming) {
      this.momentFlashLight.color.set(transformColor);
      this.momentFlashLight.position.set(pWX, 3.6, pWZ);
      this.momentFlashLight.intensity = 2.6 + Math.sin(transformProg * Math.PI) * 3.8;
    } else if (this.celebrationFlashTimer > 0) {
      this.celebrationFlashTimer = Math.max(0, this.celebrationFlashTimer - dt);
      this.momentFlashLight.intensity = (this.celebrationFlashTimer / 0.95) * 4.2;
    } else if (this.kiFlashTimer > 0) {
      const kRatio = this.kiFlashTimer / Math.max(0.05, this.kiFlashMax);
      this.momentFlashLight.color.copy(this.kiFlashColor);
      this.momentFlashLight.position.copy(this.kiFlashPos);
      this.momentFlashLight.intensity = kRatio * kRatio * (this.isPvpDuel ? 2.1 : 3.2);
    } else {
      this.momentFlashLight.intensity = 0;
    }

    // Animate drifting Torre cloud banks + progressive north staircase lighting
    for (let i = 0; i < this.towerCloudBanks.length; i += 1) {
      const c = this.towerCloudBanks[i];
      const t = payload.animTime * c.speed + c.phase;
      c.group.position.set(
        c.baseX + Math.sin(t * 0.55) * 1.45,
        c.baseY + Math.cos(t * 0.7) * 0.28,
        c.baseZ + Math.cos(t * 0.35) * 0.65
      );
    }
    if (this.towerStairSteps.length > 0 && payload.portalOpen) {
      this.stairRevealProgress = Math.min(1, this.stairRevealProgress + dt * 1.65);
      const count = this.towerStairSteps.length;
      for (let i = 0; i < count; i += 1) {
        const st = this.towerStairSteps[i];
        const stepThreshold = i / Math.max(1, count);
        const active = this.stairRevealProgress >= stepThreshold;
        const pulse = active ? 0.55 + Math.sin(payload.animTime * 5 - i * 0.65) * 0.25 : 0.05;
        st.mat.emissiveIntensity = pulse;
        st.stripMat.color.set(active ? '#2DD4BF' : '#1E293B');
        st.stripMat.opacity = active ? 0.95 : 0.45;
      }
    }

    // Keep every obstacle 100% static in position, rotation, and scale during the active wave
    for (const [obsId, entry] of this.obstacleRoots.entries()) {
      const node = this.obstacleNodeMap.get(obsId);
      if (node && !entry.group.visible) continue;
      if (node) {
        node.baseX = entry.baseCx;
        node.baseZ = entry.baseCz;
        if (node.hitShakeTimer <= 0) {
          entry.group.position.set(entry.baseCx, 0, entry.baseCz);
        }
      } else {
        entry.group.position.set(entry.baseCx, 0, entry.baseCz);
      }
      entry.group.rotation.y = -(entry.obs.rotation ?? 0);
      entry.group.scale.set(1, 1, 1);
    }

    // Update destructible boulders visual damage, hit shake & explosive shatter shards
    if (payload.obstaclesState && this.obstacleNodeMap.size > 0) {
      for (const st of payload.obstaclesState) {
        const node = this.obstacleNodeMap.get(st.id);
        if (!node) continue;
        if (st.destroyed) {
          node.group.visible = false;
          if (!node.destroyedHandled && this.rockShatterPool.length > 0) {
            node.destroyedHandled = true;
            const slot = this.rockShatterPool[this.rockShatterCursor];
            this.rockShatterCursor = (this.rockShatterCursor + 1) % this.rockShatterPool.length;
            slot.life = slot.maxLife;
            slot.group.visible = true;
            slot.group.position.set(node.baseX, 0, node.baseZ);
            slot.dustRing.scale.set(0.6, 0.6, 1);
            for (let k = 0; k < slot.chunks.length; k += 1) {
              const ch = slot.chunks[k];
              const ang = (k / slot.chunks.length) * Math.PI * 2 + Math.random() * 0.45;
              const spd = 2.8 + Math.random() * 3.4;
              ch.vx = Math.cos(ang) * spd;
              ch.vz = Math.sin(ang) * spd;
              ch.vy = 3.2 + Math.random() * 3.2;
              ch.rx = (Math.random() - 0.5) * 14;
              ch.ry = (Math.random() - 0.5) * 14;
              ch.mesh.position.set(Math.cos(ang) * 0.3, 0.55 + Math.random() * 0.4, Math.sin(ang) * 0.3);
              ch.mesh.scale.setScalar(0.65 + (k % 3) * 0.35);
            }
          }
        } else {
          node.group.visible = true;
          const dmgRatio = Math.max(0, Math.min(1, st.hpPct));
          const ricochetNow = st.ricochetCount ?? 0;
          if (ricochetNow > node.lastRicochetCount) {
            node.lastRicochetCount = ricochetNow;
            node.ricochetFlashTimer = 0.18;
            node.hitShakeTimer = Math.max(node.hitShakeTimer, 0.12);
          }
          if (dmgRatio < node.lastHpPct - 0.005) {
            node.hitShakeTimer = 0.22;
          }
          node.lastHpPct = dmgRatio;
          if (node.ricochetFlashTimer > 0) {
            node.ricochetFlashTimer = Math.max(0, node.ricochetFlashTimer - dt);
          }
          if (node.hitShakeTimer > 0) {
            node.hitShakeTimer = Math.max(0, node.hitShakeTimer - dt);
            const shakeMag = (node.hitShakeTimer / 0.22) * 0.11;
            node.group.position.set(
              node.baseX + Math.sin(payload.animTime * 80) * shakeMag,
              0,
              node.baseZ + Math.cos(payload.animTime * 72) * shakeMag
            );
          } else {
            node.group.position.set(node.baseX, 0, node.baseZ);
          }

          const crackScale = 0.8 + dmgRatio * 0.2;
          for (const pm of node.pillarMeshes) {
            pm.scale.y = crackScale;
          }
          for (const sm of node.stoneMats) {
            sm.emissive.set(
              node.ricochetFlashTimer > 0
                ? '#38BDF8'
                : node.hitShakeTimer > 0
                ? '#F97316'
                : dmgRatio < 0.45
                ? '#DC2626'
                : dmgRatio < 0.78
                ? '#D97706'
                : '#000000'
            );
            sm.emissiveIntensity =
              node.ricochetFlashTimer > 0
                ? 0.42
                : node.hitShakeTimer > 0
                ? 0.45
                : dmgRatio < 0.45
                ? 0.38
                : dmgRatio < 0.78
                ? 0.16
                : 0;
          }
          if (node.accentMat) {
            const sealPulse = 0.52 + Math.sin(payload.animTime * 3.8) * 0.16;
            node.accentMat.emissiveIntensity =
              (node.ricochetFlashTimer > 0 ? 1.15 : sealPulse) + (1 - dmgRatio) * 0.65;
          }
        }
      }
    }

    // Animate exterior ambient motes cleanly
    for (let i = 0; i < this.ambientMotes.length; i += 1) {
      const m = this.ambientMotes[i];
      const t = payload.animTime * m.speed + m.phase;
      m.mesh.position.set(
        m.baseX + Math.sin(t * 0.7) * m.drift,
        m.baseY + Math.sin(t) * 0.45,
        m.baseZ + Math.cos(t * 0.6) * m.drift
      );
      m.mesh.rotation.y = t;
    }

    // Animate drifting pink sakura petals, tournament banners & floating rune crystals in PvP Sanctuary
    for (let i = 0; i < this.pvpSakuraPetals.length; i += 1) {
      const pt = this.pvpSakuraPetals[i];
      const t = payload.animTime * pt.speed + pt.phase;
      const fall = ((t * 0.85) % 1 + 1) % 1;
      pt.mesh.position.set(
        pt.baseX + Math.sin(t * 1.4) * pt.sway + fall * 1.8,
        pt.yStart - fall * (pt.yStart - 0.12),
        pt.baseZ + Math.cos(t * 1.1) * (pt.sway * 0.65)
      );
      pt.mesh.rotation.set(t * 1.8, t * 2.2, Math.sin(t * 1.6) * 0.8);
    }
    for (let i = 0; i < this.pvpBanners.length; i += 1) {
      const bn = this.pvpBanners[i];
      bn.cloth.rotation.y = Math.sin(payload.animTime * 2.1 + bn.phase) * 0.16;
      bn.cloth.rotation.x = Math.cos(payload.animTime * 1.6 + bn.phase) * 0.05;
    }
    for (let i = 0; i < this.pvpCrystalTops.length; i += 1) {
      const cr = this.pvpCrystalTops[i];
      cr.mesh.rotation.y = payload.animTime * 1.55 + cr.phase;
      cr.mesh.position.y = cr.baseY + Math.sin(payload.animTime * 2.8 + cr.phase) * 0.09;
    }

    // Smooth camera tracking + key-moment zoom/focus + screen shake
    const focusZShift =
      isTransforming
        ? (pWZ - this.camCenterZ) * 0.34
        : this.portalFocusTimer > 0
        ? -1.65 * Math.sin((this.portalFocusTimer / 1.15) * Math.PI)
        : this.bossIntroTimer > 0
        ? -0.95 * Math.sin((this.bossIntroTimer / 1.25) * Math.PI)
        : 0;
    const isLandscapeVp = this.vpW > this.vpH * 1.05;
    let oppWX = pWX;
    let oppWZ = pWZ;
    let hasOpp = false;
    if (this.isPvpDuel && payload.enemies.length > 0) {
      const e0 = payload.enemies.find((en) => !en.isEnemyPet) || payload.enemies[0];
      if (e0) {
        oppWX = this.toWorldX(e0.x);
        oppWZ = this.toWorldZ(e0.y);
        hasOpp = true;
      }
    }
    const fightMidX = hasOpp ? (pWX + oppWX) * 0.5 : pWX;
    const fightMidZ = hasOpp ? (pWZ + oppWZ) * 0.5 : pWZ;
    const fightDistX = hasOpp ? Math.abs(pWX - oppWX) : 6.0;
    const fightDistZ = hasOpp ? Math.abs(pWZ - oppWZ) : 6.0;

    const cinema = payload.cinemaFocus;
    const cinemaStr = cinema ? Math.max(0, Math.min(1, cinema.strength)) : 0;
    const cinemaTargetX = cinema ? this.toWorldX(cinema.x) : fightMidX;
    const cinemaTargetZ = cinema ? this.toWorldZ(cinema.y) : fightMidZ;
    const rawLeadX = isTransforming
      ? pWX * 0.48
      : cinemaStr > 0.01
      ? THREE.MathUtils.lerp(fightMidX * 0.58, cinemaTargetX * 0.85, cinemaStr * 0.72)
      : this.isPvpDuel
      ? fightMidX * 0.58
      : pWX * (isLandscapeVp ? 0.16 : 0.22);
    const targetLeadX = isTransforming
      ? rawLeadX
      : THREE.MathUtils.clamp(rawLeadX, this.isPvpDuel ? -4.8 : -1.35, this.isPvpDuel ? 4.8 : 1.35);
    const zFollowFactor = this.isPvpDuel
      ? 0.36
      : isLandscapeVp
      ? 0.34
      : 0.24;
    const baseCenterZ = this.camCenterZ + this.camPortraitBiasZ;
    const focusMidZ =
      cinemaStr > 0.01
        ? THREE.MathUtils.lerp(fightMidZ, cinemaTargetZ, cinemaStr * 0.72)
        : this.isPvpDuel
          ? fightMidZ
          : pWZ;
    const rawLeadZ =
      baseCenterZ +
      (focusMidZ - this.camCenterZ) * zFollowFactor +
      focusZShift;
    const targetLeadZ = isTransforming
      ? rawLeadZ
      : THREE.MathUtils.clamp(rawLeadZ, baseCenterZ - 4.8, baseCenterZ + 4.8);
    this.smoothCamTargetX += (targetLeadX - this.smoothCamTargetX) * (cinemaStr > 0.01 ? 0.22 : 0.12);
    this.smoothCamTargetZ += (targetLeadZ - this.smoothCamTargetZ) * (cinemaStr > 0.01 ? 0.22 : 0.12);

    // Frame miniature diorama cleanly from further back so full courtyard, both pillars, sakura grove & ponds shine
    const spreadFactor = Math.max(0, fightDistX - 7.5) * 0.045 + Math.max(0, fightDistZ - 8.5) * 0.025;
    const duelDynamicZoom = hasOpp
      ? THREE.MathUtils.clamp(1.04 + spreadFactor, 1.02, 1.22)
      : 1.05;
    const pvpZoomBoost =
      this.isPvpDuel &&
      (payload.player.isChargingKi ||
        (payload.player.techCastPhase && payload.player.techCastPhase !== 'none'))
        ? Math.max(1.0, duelDynamicZoom - 0.03)
        : this.isPvpDuel
          ? duelDynamicZoom
          : 1.0;
    if (this.impactZoomTimer > 0) {
      this.impactZoomTimer = Math.max(0, this.impactZoomTimer - dt);
      if (this.impactZoomTimer <= 0) this.impactZoomStrength = 0;
    }
    const impactZoomEnv =
      this.impactZoomTimer > 0
        ? Math.sin((this.impactZoomTimer / Math.max(0.08, this.impactZoomMax)) * Math.PI) *
          this.impactZoomStrength
        : 0;
    const cinemaZoomDrop = cinemaStr * (cinema?.kind === 'ko' ? 0.22 : 0.17);
    const pHpEarly = Math.max(
      0,
      Math.min(1, payload.player.hp / Math.max(1, payload.player.maxHp))
    );
    const oppHpEarly =
      hasOpp && payload.enemies[0]
        ? Math.max(
            0,
            Math.min(1, payload.enemies[0].hp / Math.max(1, payload.enemies[0].maxHp))
          )
        : 1;
    const finalBreathTension =
      this.isPvpDuel &&
      hasOpp &&
      pHpEarly > 0 &&
      oppHpEarly > 0 &&
      pHpEarly <= 0.25 &&
      oppHpEarly <= 0.25;
    const tensionZoomDrop = finalBreathTension ? 0.075 : 0;
    const desiredZoom =
      (isTransforming
        ? 0.9 + Math.abs(0.5 - transformProg) * 0.06
        : this.finisherFlashTimer > 0
        ? 0.88
        : this.bossIntroTimer > 0
        ? 0.95
        : this.portalFocusTimer > 0
        ? 0.95
        : this.roomEnterTimer > 0
        ? 1.03 - (1 - this.roomEnterTimer / 0.62) * 0.03
        : pvpZoomBoost) -
      impactZoomEnv -
      cinemaZoomDrop -
      tensionZoomDrop;
    this.smoothCamZoom += (Math.max(0.76, desiredZoom) - this.smoothCamZoom) * (cinemaStr > 0.01 ? 0.22 : 0.14);

    const shakeAmt =
      payload.shakeTimer > 0 ? Math.min(1, payload.shakeTimer / 0.28) * 0.17 : 0;
    const shakeX =
      shakeAmt > 0 ? Math.sin(payload.animTime * 68) * shakeAmt : 0;
    const shakeZ =
      shakeAmt > 0 ? Math.cos(payload.animTime * 57) * shakeAmt * 0.85 : 0;

    // Gentle 2.5D diorama parallax swing reveals volumetric 3D fighter depth & stepped scenery
    const orbitParallaxX = this.isPvpDuel
      ? THREE.MathUtils.clamp((pWX - oppWX) * 0.16, -1.6, 1.6)
      : 0;
    const elevRad = THREE.MathUtils.degToRad(this.camElevDeg);
    const activeDist = this.camDist * this.smoothCamZoom;
    const lookY = this.isPvpDuel ? 1.55 : 0.48;
    const camY = lookY + activeDist * Math.sin(elevRad);
    const camZOffset = activeDist * Math.cos(elevRad);
    this.camera.position.set(
      this.smoothCamTargetX + orbitParallaxX + shakeX,
      camY,
      this.smoothCamTargetZ + camZOffset + shakeZ
    );
    this.camera.lookAt(
      this.smoothCamTargetX,
      lookY,
      this.smoothCamTargetZ - (this.isPvpDuel ? 0.65 : 0.45)
    );

    // Cinematic PvP Face-Off Mini Cutscene Camera Director (portrait & landscape safe, locks onto real head world position)
    const isFaceOff = Boolean(
      this.isPvpDuel &&
        cinema &&
        cinema.strength > 0.01 &&
        (cinema.kind === 'faceoff_player' ||
          cinema.kind === 'faceoff_rival' ||
          cinema.kind === 'faceoff_both' ||
          cinema.kind === 'faceoff_pull')
    );
    if (isFaceOff && cinema) {
      const pT = THREE.MathUtils.clamp(cinema.progress ?? 0, 0, 1);
      const ease = pT * pT * (3 - 2 * pT);
      const fx = this.toWorldX(cinema.x);
      const fz = this.toWorldZ(cinema.y);
      const rx = cinema.oppX !== undefined ? this.toWorldX(cinema.oppX) : oppWX;
      const rz = cinema.oppY !== undefined ? this.toWorldZ(cinema.oppY) : oppWZ;

      // Read TRUE world head center directly from rig hierarchy (handles every body build & scale accurately)
      let pFaceY = 2.42;
      if (this.playerRig) {
        this.playerRig.root.position.set(fx, 0, fz);
        this.playerRig.root.updateMatrixWorld(true);
        this.playerRig.headGroup.getWorldPosition(this.tmpFacePos);
        if (Number.isFinite(this.tmpFacePos.y) && this.tmpFacePos.y > 0.8) {
          pFaceY = this.tmpFacePos.y;
        }
      }
      let rFaceY = 2.42;
      if (hasOpp && payload.enemies[0]) {
        const oppRig = this.enemyRigs.get(payload.enemies[0].id);
        if (oppRig) {
          oppRig.root.position.set(rx, 0, rz);
          oppRig.root.updateMatrixWorld(true);
          oppRig.headGroup.getWorldPosition(this.tmpFacePos);
          if (Number.isFinite(this.tmpFacePos.y) && this.tmpFacePos.y > 0.8) {
            rFaceY = this.tmpFacePos.y;
          }
        }
      }

      const pF = cinema.pFacing ?? payload.player.facingAngle;
      const oF =
        cinema.oFacing ??
        (hasOpp && payload.enemies[0] ? payload.enemies[0].facingAngle : Math.PI * 0.5);

      // Compensate vertical FOV narrowing on portrait phones so hair, face, and shoulders never clip
      const aspect = Math.max(0.45, this.camera.aspect || 1);
      const isPortrait = aspect < 1.0;
      const portraitDistMul = isPortrait
        ? THREE.MathUtils.clamp(1.06 / aspect, 1.28, 2.02)
        : 1.0;

      const subtleHandX = Math.sin(payload.animTime * 4.5) * 0.03;
      const subtleHandY = Math.cos(payload.animTime * 3.4) * 0.02;

      let targetCamX = this.camera.position.x;
      let targetCamY = this.camera.position.y;
      let targetCamZ = this.camera.position.z;
      let lookAtX = this.smoothCamTargetX;
      let lookAtY = lookY;
      let lookAtZ = this.smoothCamTargetZ - 0.65;

      if (cinema.kind === 'faceoff_player') {
        // Crisp heroic 3/4 bust close-up right in front of the player's actual face
        const baseAng = pF + THREE.MathUtils.lerp(-0.34, 0.28, ease);
        const dist = THREE.MathUtils.lerp(4.45, 3.85, ease) * portraitDistMul;
        targetCamX = fx + Math.cos(baseAng) * dist + subtleHandX;
        targetCamZ = fz + Math.sin(baseAng) * dist;
        targetCamY = pFaceY + THREE.MathUtils.lerp(-0.18, 0.04, ease) + subtleHandY;
        lookAtX = fx;
        lookAtY = pFaceY - (isPortrait ? 0.24 : 0.14);
        lookAtZ = fz;
      } else if (cinema.kind === 'faceoff_rival') {
        // Whip-pan crisp heroic 3/4 bust close-up on the rival's actual face
        const baseAng = oF + THREE.MathUtils.lerp(0.34, -0.28, ease);
        const dist = THREE.MathUtils.lerp(4.45, 3.85, ease) * portraitDistMul;
        targetCamX = rx + Math.cos(baseAng) * dist + subtleHandX;
        targetCamZ = rz + Math.sin(baseAng) * dist;
        targetCamY = rFaceY + THREE.MathUtils.lerp(-0.16, 0.06, ease) + subtleHandY;
        lookAtX = rx;
        lookAtY = rFaceY - (isPortrait ? 0.24 : 0.14);
        lookAtZ = rz;
      } else if (cinema.kind === 'faceoff_both') {
        // Dramatic diagonal over-the-shoulder standoff: BOTH fighters ALWAYS stay inside frame (portrait & desktop)
        const dx = rx - fx;
        const dz = rz - fz;
        const len = Math.hypot(dx, dz) || 1;
        const fwdX = dx / len;
        const fwdZ = dz / len;
        const sideX = -fwdZ;
        const sideZ = fwdX;
        const backDist = (isPortrait ? 8.2 : 6.4) - ease * 0.9;
        const sideDist = isPortrait ? 3.2 : 5.4;
        targetCamX = fx - fwdX * backDist + sideX * sideDist + subtleHandX;
        targetCamZ = fz - fwdZ * backDist + sideZ * sideDist;
        targetCamY = THREE.MathUtils.lerp(3.2, 2.55, ease) + subtleHandY;
        lookAtX = THREE.MathUtils.lerp(fx, rx, 0.56);
        lookAtY = (pFaceY + rFaceY) * 0.42;
        lookAtZ = THREE.MathUtils.lerp(fz, rz, 0.56);
      } else {
        // Smooth sweep back out into the heroic combat camera
        const combatX = this.camera.position.x;
        const combatY = this.camera.position.y;
        const combatZ = this.camera.position.z;
        const dx = rx - fx;
        const dz = rz - fz;
        const len = Math.hypot(dx, dz) || 1;
        const fwdX = dx / len;
        const fwdZ = dz / len;
        const sideX = -fwdZ;
        const sideZ = fwdX;
        const startX = fx - fwdX * (isPortrait ? 7.3 : 5.5) + sideX * (isPortrait ? 3.2 : 5.4);
        const startZ = fz - fwdZ * (isPortrait ? 7.3 : 5.5) + sideZ * (isPortrait ? 3.2 : 5.4);
        targetCamX = THREE.MathUtils.lerp(startX, combatX, ease);
        targetCamY = THREE.MathUtils.lerp(2.55, combatY, ease);
        targetCamZ = THREE.MathUtils.lerp(startZ, combatZ, ease);
        lookAtX = THREE.MathUtils.lerp(THREE.MathUtils.lerp(fx, rx, 0.56), this.smoothCamTargetX, ease);
        lookAtY = THREE.MathUtils.lerp((pFaceY + rFaceY) * 0.42, lookY, ease);
        lookAtZ = THREE.MathUtils.lerp(THREE.MathUtils.lerp(fz, rz, 0.56), this.smoothCamTargetZ - 0.65, ease);
      }

      const easeStrength = THREE.MathUtils.clamp(cinema.strength, 0, 1);
      this.camera.position.set(
        THREE.MathUtils.lerp(this.camera.position.x, targetCamX, easeStrength),
        THREE.MathUtils.lerp(this.camera.position.y, targetCamY, easeStrength),
        THREE.MathUtils.lerp(this.camera.position.z, targetCamZ, easeStrength)
      );
      this.camera.lookAt(lookAtX, lookAtY, lookAtZ);
    }

    // Animate portal & 3D crystal/ember pillar cores
    if (this.portalBannerRing && payload.portalOpen) {
      this.portalBannerRing.rotation.z = payload.animTime * 2.6;
      const ps = 0.98 + Math.sin(payload.animTime * 4.6) * 0.1;
      this.portalBannerRing.scale.set(ps, ps, 1);
    }
    if (this.portalLight && payload.portalOpen) {
      this.portalLight.intensity =
        (this.portalFocusTimer > 0 ? 5.6 : 3.4) + Math.sin(payload.animTime * 5) * 0.45;
    }
    // Dynamic 3D environmental reliefs: vertex-deformed lava & water, funnel quicksand, crystalline ice & wind
    for (let i = 0; i < this.lavaNodes.length; i += 1) {
      const node = this.lavaNodes[i];
      const t = payload.animTime;
      const posAttr = node.magmaGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let v = 0; v < node.radiiNorm.length; v += 1) {
        const rn = node.radiiNorm[v];
        const ang = node.angles[v];
        const bx = node.basePos[v * 3];
        const bz = node.basePos[v * 3 + 2];
        const waveY =
          Math.sin(rn * 7.5 - t * 3.1 + node.seed) * 0.042 +
          Math.cos(ang * 3 + t * 2.2 + node.seed) * 0.025 * rn;
        const morphR = 1 + Math.sin(ang * 2 + t * 1.45 + node.seed) * 0.036 * rn;
        arr[v * 3] = bx * morphR;
        arr[v * 3 + 1] = waveY;
        arr[v * 3 + 2] = bz * morphR;
      }
      posAttr.needsUpdate = true;
      node.magmaGeo.computeVertexNormals();

      node.magmaMat.emissiveIntensity = 1.05 + Math.sin(t * 3.8 + node.seed) * 0.34;
      node.coreMat.emissiveIntensity = 1.25 + Math.cos(t * 4.5 + node.seed) * 0.38;
      const coreSclX = 0.94 + Math.sin(t * 2.4 + node.seed) * 0.1;
      const coreSclZ = 0.94 + Math.cos(t * 2.1 + node.seed) * 0.1;
      node.corePool.scale.set(coreSclX, 1, coreSclZ);
      node.calderaRim.scale.set(
        1 + Math.sin(t * 1.2 + node.seed) * 0.018,
        1,
        1 + Math.cos(t * 1.1 + node.seed) * 0.018
      );
      for (let k = 0; k < node.crustRocks.length; k += 1) {
        const cr = node.crustRocks[k];
        cr.mesh.position.y = cr.baseY + Math.sin(t * 2.6 + cr.phase) * 0.024;
        cr.mesh.rotation.z = Math.sin(t * 1.8 + cr.phase) * 0.06;
      }
      for (let b = 0; b < node.bubbles.length; b += 1) {
        const bb = node.bubbles[b];
        const cyc = (t * bb.speed + bb.phase + node.seed) % 1;
        bb.mesh.position.set(
          bb.baseX + Math.sin(t * 2.5 + b) * 0.08,
          0.14 + cyc * 0.62,
          bb.baseZ + Math.cos(t * 2.3 + b) * 0.08
        );
        bb.mesh.rotation.y = t * 2.2 + b;
        const popScale = cyc < 0.78 ? 0.55 + cyc * 0.85 : Math.max(0.05, (1 - cyc) / 0.22);
        bb.mesh.scale.setScalar(popScale);
      }
    }

    for (let i = 0; i < this.waterNodes.length; i += 1) {
      const node = this.waterNodes[i];
      const t = payload.animTime;
      node.splashBoost = Math.max(0, node.splashBoost - dt * 1.65);
      const amp = 0.026 + node.splashBoost * 0.038;
      const posAttr = node.surfaceGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let v = 0; v < node.radiiNorm.length; v += 1) {
        const rn = node.radiiNorm[v];
        const ang = node.angles[v];
        const bx = node.basePos[v * 3];
        const bz = node.basePos[v * 3 + 2];
        const waveY =
          Math.sin(rn * 8.5 - t * 4.2 + node.seed) * amp +
          Math.cos(ang * 4 + t * 2.8 + node.seed) * 0.015 * rn;
        const driftR = 1 + Math.sin(ang * 2 + t * 1.35 + node.seed) * 0.028 * rn;
        arr[v * 3] = bx * driftR;
        arr[v * 3 + 1] = waveY;
        arr[v * 3 + 2] = bz * driftR;
      }
      posAttr.needsUpdate = true;
      node.surfaceGeo.computeVertexNormals();

      node.surfaceMat.emissiveIntensity = 0.32 + Math.sin(t * 3.1 + node.seed) * 0.08 + node.splashBoost * 0.2;
      node.glintMesh.rotation.z = t * 0.9 + node.seed;
      for (let r = 0; r < node.ripples.length; r += 1) {
        const rp = node.ripples[r];
        const cyc = (t * (0.55 + node.splashBoost * 0.35) + r * 0.5 + node.seed * 0.1) % 1;
        const pulse = 0.65 + cyc * (0.72 + node.splashBoost * 0.25);
        rp.scale.set(pulse, pulse, 1);
        (rp.material as THREE.MeshBasicMaterial).opacity = Math.max(0.08, (1 - cyc) * (0.68 + node.splashBoost * 0.22));
      }
    }

    for (let i = 0; i < this.quicksandNodes.length; i += 1) {
      const node = this.quicksandNodes[i];
      const t = payload.animTime;
      const morphX = 1 + Math.sin(t * 1.15 + node.seed) * 0.038;
      const morphZ = 1 + Math.cos(t * 1.05 + node.seed) * 0.038;
      node.duneMesh.scale.set(morphX, 1, morphZ);
      node.funnelMesh.rotation.y = t * 0.45;
      for (let s = 0; s < node.swirls.length; s += 1) {
        const sw = node.swirls[s];
        sw.mesh.rotation.z = t * sw.speed;
        const suckProg = (t * 0.55 + sw.phase) % 1;
        const scl = 1.06 - suckProg * 0.54;
        sw.mesh.scale.set(scl, scl, 1);
        sw.mat.opacity = 0.22 + Math.sin(suckProg * Math.PI) * 0.52;
      }
    }

    for (let i = 0; i < this.windRibbonMeshes.length; i += 1) {
      const w = this.windRibbonMeshes[i];
      const travel = ((payload.animTime * 1.45 + w.phase) % 1) - 0.5;
      w.mesh.position.set(
        w.baseX + w.dirX * travel * w.span,
        0.13 + Math.sin(travel * Math.PI) * 0.04,
        w.baseZ + w.dirZ * travel * w.span
      );
    }

    for (let i = 0; i < this.iceNodes.length; i += 1) {
      const node = this.iceNodes[i];
      const t = payload.animTime;
      node.frostRing.rotation.z = node.seed + Math.sin(t * 0.75 + node.seed) * 0.08;
      node.frostMat.opacity = 0.62 + Math.sin(t * 3.1 + node.seed) * 0.2;
      node.shardMat.emissiveIntensity = 0.44 + Math.sin(t * 2.8 + node.seed) * 0.16;
      node.slabMesh.scale.set(
        1 + Math.sin(t * 1.4 + node.seed) * 0.016,
        1,
        1 + Math.cos(t * 1.3 + node.seed) * 0.016
      );
      for (let s = 0; s < node.shards.length; s += 1) {
        const sh = node.shards[s];
        const glint = 1 + Math.sin(t * 2.4 + sh.phase + node.seed) * 0.08;
        sh.mesh.scale.set(
          sh.baseScaleX * (1 + Math.cos(t * 2.1 + sh.phase) * 0.05),
          sh.baseScaleY * glint,
          sh.baseScaleZ * (1 + Math.cos(t * 2.1 + sh.phase) * 0.05)
        );
      }
    }

    if (payload.shockPads && this.shockPadNodes.size > 0) {
      for (const sp of payload.shockPads) {
        const node = this.shockPadNodes.get(sp.id);
        if (!node) continue;
        node.coreMat.emissiveIntensity = sp.discharging
          ? 1.95
          : 0.28 + sp.charge * 1.05;
        node.ringMat.color.set(sp.discharging ? '#FFFFFF' : '#FACC15');
        node.ringMat.opacity = sp.discharging
          ? 0.92
          : 0.22 + sp.charge * 0.52;
        const scl = sp.discharging
          ? 1.16 + Math.sin(payload.animTime * 36) * 0.08
          : 0.78 + sp.charge * 0.26;
        node.ring.scale.set(scl, scl, 1);
      }
    }
    if (payload.terrainContacts && this.terrainContactPool.length > 0) {
      for (const tc of payload.terrainContacts) {
        const wx = this.toWorldX(tc.x);
        const wz = this.toWorldZ(tc.y);
        if (tc.kind === 'water') {
          for (let w = 0; w < this.waterNodes.length; w += 1) {
            const wn = this.waterNodes[w];
            if (Math.hypot(wx - wn.cx, wz - wn.cz) <= wn.maxRadiusW + 0.65) {
              wn.splashBoost = Math.min(1.5, wn.splashBoost + 0.85);
            }
          }
        }
        const slot = this.terrainContactPool[this.terrainContactCursor];
        this.terrainContactCursor =
          (this.terrainContactCursor + 1) % this.terrainContactPool.length;
        slot.maxLife = tc.kind === 'lava' || tc.kind === 'shock' ? 0.36 : 0.44;
        slot.life = slot.maxLife;
        slot.riseScale = tc.kind === 'quicksand' ? 0.65 : tc.kind === 'lava' ? 1.25 : 1.0;
        slot.group.visible = true;
        slot.group.position.set(wx, 0, wz);
        const ringCol =
          tc.color ||
          (tc.kind === 'water'
            ? '#7DD3FC'
            : tc.kind === 'quicksand'
            ? '#FBBF24'
            : tc.kind === 'lava'
            ? '#F97316'
            : tc.kind === 'wind'
            ? '#A5F3FC'
            : tc.kind === 'ice'
            ? '#E0F2FE'
            : '#FDE047');
        slot.ringMat.color.set(ringCol);
        slot.dropMat.color.set(tc.kind === 'lava' ? '#FDE047' : ringCol);
        if (tc.kind === 'ice' && this.iceTrailPool.length > 0) {
          const iceSlot = this.iceTrailPool[this.iceTrailCursor];
          this.iceTrailCursor = (this.iceTrailCursor + 1) % this.iceTrailPool.length;
          iceSlot.life = iceSlot.maxLife;
          iceSlot.group.visible = true;
          iceSlot.group.position.set(wx, 0, wz);
          iceSlot.group.rotation.y = payload.animTime * 2.1 + this.iceTrailCursor;
        }
      }
    }

    // 1. Player Rig + behind-body phase aura light + projected HP bar + crimson hurt/low-HP blood vignettes
    const playerHpRatio = Math.max(
      0,
      Math.min(1, payload.player.hp / Math.max(1, payload.player.maxHp))
    );
    this.combatAtmosphere?.beginFrame(dt);
    const hurtFlashNorm =
      payload.player.hitFlashTimer > 0
        ? Math.min(1, payload.player.hitFlashTimer / 0.24)
        : 0;
    if (payload.hudOverlay.hurtVignette) {
      const hurtOp =
        hurtFlashNorm > 0
          ? Math.min(0.88, hurtFlashNorm * (playerHpRatio <= 0.35 ? 0.88 : 0.74))
          : 0;
      payload.hudOverlay.hurtVignette.style.opacity = hurtOp.toFixed(2);
      if (hurtFlashNorm > 0 && typeof payload.player.hitFromAngle === 'number') {
        const hitAng = payload.player.hitFromAngle;
        const hx = Math.cos(hitAng);
        const hy = Math.sin(hitAng);
        const bias = 78;
        const offsetX = Math.round(hx * bias);
        const offsetY = Math.round(hy * bias);
        const alphaEdge = Math.min(0.92, 0.52 + hurtFlashNorm * 0.36).toFixed(2);
        payload.hudOverlay.hurtVignette.style.boxShadow = `inset ${-offsetX}px ${-offsetY}px 95px -16px rgba(220,38,38,${alphaEdge}), inset 0 0 64px rgba(153,27,27,0.42)`;
      } else if (hurtFlashNorm <= 0) {
        payload.hudOverlay.hurtVignette.style.boxShadow = '';
      }
    }
    if (payload.hudOverlay.lowHpVignette || payload.hudOverlay.lowHpSplatter) {
      const dangerBaseRaw =
        playerHpRatio > 0 && playerHpRatio <= 0.38
          ? Math.max(0, (0.38 - playerHpRatio) / 0.38)
          : 0;
      const dangerBase = finalBreathTension
        ? Math.max(dangerBaseRaw, 0.52)
        : dangerBaseRaw;
      const beatRate = playerHpRatio <= 0.18 || finalBreathTension ? 6.2 : 3.8;
      // Double-thump heartbeat envelope (lub-dub); static when prefers-reduced-motion is active
      const beatPhase = (payload.animTime * beatRate) % (Math.PI * 2);
      const beatPulse = this.reducedMotion
        ? 0
        : Math.pow(Math.max(0, Math.sin(beatPhase)), 6) * 0.65 +
          Math.pow(Math.max(0, Math.sin(beatPhase - 0.55)), 8) * 0.45;
      if (payload.hudOverlay.lowHpVignette) {
        const vigOp =
          dangerBase > 0
            ? Math.min(
                0.96,
                dangerBase * (finalBreathTension ? 0.68 : 0.58) +
                  dangerBase * beatPulse * 0.44 +
                  hurtFlashNorm * 0.22
              )
            : 0;
        payload.hudOverlay.lowHpVignette.style.opacity = vigOp.toFixed(2);
      }
      if (payload.hudOverlay.lowHpSplatter) {
        const splatBase =
          playerHpRatio > 0 && playerHpRatio <= 0.28
            ? Math.max(0, (0.28 - playerHpRatio) / 0.28)
            : 0;
        const splatOp =
          splatBase > 0
            ? Math.min(0.92, splatBase * 0.62 + splatBase * beatPulse * 0.28 + hurtFlashNorm * 0.34)
            : hurtFlashNorm > 0.35
            ? hurtFlashNorm * 0.42
            : 0;
        payload.hudOverlay.lowHpSplatter.style.opacity = splatOp.toFixed(2);
      }
    }

    const playerClimbY =
      (payload.stairClimbProgress || 0) * 1.65 - (payload.playerSinkY || 0);
    this.playerAuraLight.position.set(pWX, 0.55 + playerClimbY, pWZ - 0.55);
    if (isTransforming) {
      this.playerAuraLight.color.set(transformColor);
      this.playerAuraLight.intensity = 2.6 + Math.sin(transformProg * Math.PI) * 2.4;
    } else if (payload.player.isChargingKi) {
      this.playerAuraLight.color.set(payload.player.techAccentColor || this.basePlayerAuraColor || '#38BDF8');
      this.playerAuraLight.intensity = 2.45 + Math.sin(payload.animTime * 24) * 0.75;
    } else if (payload.player.awakeningActive) {
      this.playerAuraLight.color.set('#FACC15');
      this.playerAuraLight.intensity = 2.5 + Math.sin(payload.animTime * 16) * 0.65;
    } else if (payload.player.burning) {
      this.playerAuraLight.color.set('#F97316');
      this.playerAuraLight.intensity = 1.75 + Math.sin(payload.animTime * 20) * 0.45;
    } else if (!((payload.ultimateFlashTimer || 0) > 0)) {
      this.playerAuraLight.color.set(this.basePlayerAuraColor);
      this.playerAuraLight.intensity = this.basePlayerAuraIntensity;
    }
    if (this.playerBurnGroup && this.playerBurnFlameMat && this.playerBurnCoreMat) {
      if (payload.player.burning) {
        this.playerBurnGroup.visible = true;
        this.playerBurnGroup.position.set(pWX, Math.max(0, playerClimbY), pWZ);
        this.playerBurnFlameMat.opacity = 0.72 + Math.sin(payload.animTime * 24) * 0.2;
        this.playerBurnCoreMat.opacity = 0.8 + Math.cos(payload.animTime * 28) * 0.15;
        for (let f = 0; f < this.playerBurnFlames.length; f += 1) {
          const flm = this.playerBurnFlames[f];
          const ang = payload.animTime * 5.2 + (f / this.playerBurnFlames.length) * Math.PI * 2;
          const rise = ((payload.animTime * 2.4 + f * 0.22) % 1);
          flm.position.set(
            Math.cos(ang) * (0.42 + rise * 0.14),
            0.22 + rise * 0.95,
            Math.sin(ang) * (0.42 + rise * 0.14)
          );
          const s = 1.15 - rise * 0.65;
          flm.scale.set(s, s * (1.05 + Math.sin(payload.animTime * 18 + f) * 0.25), s);
        }
      } else {
        this.playerBurnGroup.visible = false;
      }
    }
    if (this.playerStandee && this.isPvpDuel) {
      if (this.playerRig) this.playerRig.root.visible = false;
      this.playerStandee.root.position.set(pWX, playerClimbY, pWZ);
      animateAnimeStandee25D(this.playerStandee, {
        dt,
        elapsed: payload.animTime,
        camera: this.camera,
        vx: payload.player.vx,
        vy: payload.player.vy,
        speedNorm: Math.hypot(payload.player.vx, payload.player.vy) / 140,
        facingAngle: payload.player.facingAngle,
        isMoving: Math.hypot(payload.player.vx, payload.player.vy) > 12,
        isChargingKi: Boolean(payload.player.isChargingKi),
        attackAnimTimer: payload.player.attackAnimTimer,
        staggerTimer: payload.player.staggerTimer ?? 0,
        techCastPhase: payload.player.techCastPhase ?? 'none',
        techCastProgress: payload.player.techCastProgress ?? 0,
        techCastColorHex: payload.player.techAccentColor,
        roundPose: payload.player.roundPose,
        isDashing: payload.player.dashTimer > 0,
      });
      // Cel-shaded dust puffs on KO floor impact or victory stunt landing
      const pRoundPose = payload.player.roundPose || 'none';
      if (pRoundPose !== this.prevPlayerRoundPose) {
        this.prevPlayerRoundPose = pRoundPose;
        this.playerRoundPoseTimer = 0;
        this.playerRoundDustStep = 0;
        if (pRoundPose === 'defeat') {
          this.triggerImpactZoom(0.085, 0.34);
        }
      } else if (pRoundPose === 'defeat') {
        this.playerRoundPoseTimer += dt;
        if (this.playerRoundDustStep === 0 && this.playerRoundPoseTimer >= 0.34) {
          this.playerRoundDustStep = 1;
          this.triggerDustBurst(pWX, pWZ, DOJO_THEME_PRESETS[this.dojoTheme].dustColor, 8, 2.7, 1.15);
        }
      } else if (pRoundPose === 'victory') {
        this.playerRoundPoseTimer += dt;
        if (this.playerRoundDustStep === 0 && this.playerRoundPoseTimer >= 0.58) {
          this.playerRoundDustStep = 1;
          this.triggerDustBurst(pWX, pWZ, DOJO_THEME_PRESETS[this.dojoTheme].dustColor, 5, 2.0, 0.82);
        } else if (this.playerRoundDustStep === 1 && this.playerRoundPoseTimer >= 1.18) {
          this.playerRoundDustStep = 2;
          this.triggerDustBurst(pWX, pWZ, DOJO_THEME_PRESETS[this.dojoTheme].moteColor, 6, 2.3, 0.88);
        }
      }

      const bar = payload.hudOverlay.playerBarWrap;
      const fill = payload.hudOverlay.playerHpFill;
      if (bar) {
        const scr = this.projectToScreen(pWX, 3.55 + playerClimbY, pWZ);
        bar.style.display = scr.visible ? 'flex' : 'none';
        bar.style.transform = `translate3d(${scr.x.toFixed(1)}px, ${scr.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
      if (fill) {
        fill.style.width = `${Math.max(
          0,
          Math.min(100, (payload.player.hp / Math.max(1, payload.player.maxHp)) * 100)
        ).toFixed(1)}%`;
      }
    } else if (this.playerRig) {
      this.playerRig.root.visible = true;
      this.playerRig.root.position.set(pWX, playerClimbY, pWZ);
      this.playerRig.shadowMesh.position.y = Math.max(-playerClimbY + 0.012, 0.012 - playerClimbY);
      animateSemiChibiRig3D(this.playerRig, {
        time: payload.animTime,
        vx: payload.player.vx,
        vy: payload.player.vy,
        facingAngle: payload.player.facingAngle,
        walkPhase: payload.player.walkPhase,
        attackAnimTimer: payload.player.attackAnimTimer,
        hitFlashTimer: payload.player.hitFlashTimer,
        telegraphRatio: 0,
        isChargingKi: Boolean(payload.player.isChargingKi),
        isDashing: payload.player.dashTimer > 0,
        frozen: false,
        staggerTimer: payload.player.staggerTimer ?? 0,
        hitFromAngle: payload.player.hitFromAngle,
        lookAngle: payload.player.lookAngle,
        roundPose: payload.player.roundPose,
        victoryPoseOverride: payload.player.victoryPoseOverride,
        dt,
        sinkY: 0,
        justDodgeFlashTimer: payload.justDodgeFlashTimer,
        ultimateBlastTimer: payload.ultimateFlashTimer,
        transformTimer: isTransforming ? Math.max(0.05, 1 - transformProg) : 0,
        transformColor,
        attackTier: payload.player.attackTier,
        isJustDodging: payload.player.isJustDodging,
        isGenkidama: payload.player.isGenkidama,
        overheadOrbTimer: payload.player.overheadOrbTimer,
        overheadOrbColor: payload.player.techAccentColor || '#7DD3FC',
        techPoseId: payload.player.techPoseId,
        techCastPhase: payload.player.techCastPhase,
        techCastProgress: payload.player.techCastProgress,
        techAccentColor: payload.player.techAccentColor,
        isArenaLocomotion: true,
        hpRatio: playerHpRatio,
        isGuarding: Boolean(payload.player.isGuarding),
      });
      this.combatAtmosphere?.emitFighterEffects({
        key: 'player',
        x: pWX,
        y: playerClimbY,
        z: pWZ,
        facingAngle: payload.player.facingAngle,
        hpRatio: playerHpRatio,
        isChargingKi: Boolean(payload.player.isChargingKi),
        isEnemyOrRival: false,
        scale: this.playerRig.baseScale,
        auraColor: this.playerRig.auraColor,
        stageIndex: this.playerRig.stageIndex,
      });

      const bar = payload.hudOverlay.playerBarWrap;
      const fill = payload.hudOverlay.playerHpFill;
      if (bar) {
        if (isFaceOff) {
          bar.style.display = 'none';
        } else {
          const tallOffset = Math.max(0, (this.playerRig.baseScale - 0.96) * 0.42);
          const headY = this.isPvpDuel ? 3.12 : 2.72 + tallOffset;
          const scr = this.projectToScreen(pWX, headY + playerClimbY, pWZ);
          bar.style.display = scr.visible ? 'flex' : 'none';
          bar.style.transform = `translate3d(${scr.x.toFixed(1)}px, ${scr.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      }
      if (fill) {
        const wPct = `${Math.max(
          0,
          Math.min(100, (payload.player.hp / Math.max(1, payload.player.maxHp)) * 100)
        ).toFixed(1)}%`;
        fill.style.width = wPct;
        const ghost = fill.previousElementSibling as HTMLElement | null;
        if (ghost) ghost.style.width = wPct;
      }

      const flankNodes = payload.hudOverlay.flankIndicators;
      if (flankNodes) {
        const threats = payload.flankThreats || [];
        const pCenter = this.projectToScreen(pWX, 0.9 + playerClimbY, pWZ);
        for (let idx = 0; idx < 2; idx += 1) {
          const el = flankNodes[idx];
          if (!el) continue;
          const th = threats[idx];
          if (th && pCenter.visible) {
            const rx = pCenter.x + Math.cos(th.angle) * 52;
            const ry = pCenter.y + Math.sin(th.angle) * 44;
            const deg = (th.angle * 180) / Math.PI;
            const scl = 0.85 + Math.min(0.45, th.urgency * 0.42);
            el.style.display = 'block';
            el.style.color = th.color;
            el.style.opacity = Math.min(0.95, 0.48 + th.urgency * 0.45).toFixed(2);
            el.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${deg.toFixed(1)}deg) scale(${scl.toFixed(2)})`;
          } else {
            el.style.display = 'none';
          }
        }
      }
    }

    // 1a. Live Transformation 3D Pillar, Rings & Separation Shockwave
    if (
      this.transformGroup &&
      this.transformPillar &&
      this.transformPillarMat &&
      this.transformCore &&
      this.transformCoreMat &&
      this.transformRingA &&
      this.transformRingAMat &&
      this.transformRingB &&
      this.transformRingBMat &&
      this.transformMoteMat
    ) {
      if (isTransforming) {
        const envelope = Math.sin(Math.min(1, Math.max(0, transformProg)) * Math.PI);
        this.transformGroup.visible = true;
        this.transformGroup.position.set(pWX, 0, pWZ);
        this.transformPillarMat.color.set(transformColor);
        this.transformPillarMat.opacity = 0.24 + envelope * 0.44;
        const pillarW = 0.85 + Math.sin(transformProg * Math.PI) * 0.55;
        this.transformPillar.scale.set(pillarW, 0.7 + envelope * 0.5, pillarW);
        this.transformCoreMat.opacity = 0.35 + envelope * 0.55;
        this.transformCore.scale.set(0.75 + envelope * 0.5, 0.8 + envelope * 0.45, 0.75 + envelope * 0.5);

        this.transformRingAMat.color.set(transformColor);
        this.transformRingAMat.opacity = 0.45 + envelope * 0.48;
        this.transformRingA.rotation.z = payload.animTime * 4.5;
        const rAScale = 1.0 + transformProg * 1.45;
        this.transformRingA.scale.set(rAScale, rAScale, 1);

        this.transformRingBMat.color.set(transformColor);
        this.transformRingBMat.opacity = 0.4 + envelope * 0.5;
        this.transformRingB.position.y = 0.35 + (transformProg * 2.4) % 2.1;
        this.transformRingB.scale.setScalar(0.85 + envelope * 0.5);

        this.transformMoteMat.color.set(transformColor);
        this.transformMoteMat.opacity = 0.55 + envelope * 0.45;
        for (let m = 0; m < this.transformMotes.length; m += 1) {
          const mote = this.transformMotes[m];
          const ang = payload.animTime * 5.4 + (m * Math.PI * 2) / this.transformMotes.length;
          const rad = 0.82 + (1 - envelope) * 0.45;
          const h = ((transformProg * 2.2 + m / this.transformMotes.length) % 1) * 3.8;
          mote.position.set(Math.cos(ang) * rad, 0.2 + h, Math.sin(ang) * rad);
          mote.rotation.set(ang, ang * 1.3, 0);
        }
      } else {
        this.transformGroup.visible = false;
      }
    }

    if (this.transformWaveRing && this.transformWaveMat) {
      if (transformWaveTimer > 0) {
        const wProg = 1 - Math.max(0, Math.min(1, transformWaveTimer / 0.55));
        this.transformWaveRing.visible = true;
        this.transformWaveRing.position.set(pWX, 0.1, pWZ);
        const wScale = 1.15 + wProg * 6.8;
        this.transformWaveRing.scale.set(wScale, wScale, 1);
        this.transformWaveMat.color.set(transformColor);
        this.transformWaveMat.opacity = Math.max(0, (1 - wProg) * 0.92);
      } else {
        this.transformWaveRing.visible = false;
      }
    }

    // 1a-bis. Definitiva (Ultimate) 3D Shockwave Burst & Energy Pillar
    const ultTimer = payload.ultimateFlashTimer || 0;
    const ultMax = Math.max(0.1, payload.ultimateFlashMaxTimer || 0.72);
    const ultColor = payload.ultimateFlashColor || payload.dashTrailColor || '#FACC15';
    if (
      this.ultimateGroup &&
      this.ultimatePillar &&
      this.ultimatePillarMat &&
      this.ultimateGroundRing &&
      this.ultimateGroundRingMat &&
      this.ultimateTorus &&
      this.ultimateTorusMat
    ) {
      if (ultTimer > 0) {
        const uProg = 1 - Math.max(0, Math.min(1, ultTimer / ultMax));
        const uFade = Math.max(0, 1 - uProg);
        this.ultimateGroup.visible = true;
        this.ultimateGroup.position.set(pWX, playerClimbY, pWZ);
        this.ultimatePillarMat.color.set(ultColor);
        this.ultimatePillarMat.opacity = uFade * 0.52;
        const pRad = 0.75 + uProg * 2.1;
        this.ultimatePillar.scale.set(pRad, 1.15 - uProg * 0.35, pRad);
        this.ultimateGroundRingMat.color.set(ultColor);
        this.ultimateGroundRingMat.opacity = uFade * 0.92;
        const gScale = 1.0 + uProg * 8.2;
        this.ultimateGroundRing.scale.set(gScale, gScale, 1);
        this.ultimateGroundRing.rotation.z = payload.animTime * 5.2;
        this.ultimateTorusMat.color.set('#FFFFFF');
        this.ultimateTorusMat.opacity = uFade * 0.85;
        this.ultimateTorus.position.y = 0.4 + uProg * 3.4;
        const tScale = 1.0 + uProg * 4.4;
        this.ultimateTorus.scale.set(tScale, tScale, 1);
        if (!isTransforming) {
          this.playerAuraLight.color.set(ultColor);
          this.playerAuraLight.intensity = 2.8 + uFade * 3.2;
        }
      } else {
        this.ultimateGroup.visible = false;
      }
    }

    // 1b. Dash Afterimage & Motion Streak Trail colored by current phase + Just-Dodge burst
    const trailHex = payload.dashTrailColor;
    if (this.justDodgeRingMesh && this.justDodgeRingMat) {
      const jdTimer = payload.justDodgeFlashTimer || 0;
      const jdEmpower = payload.justDodgeEmpowerTimer || 0;
      if (jdTimer > 0) {
        const jdProg = 1 - Math.min(1, jdTimer / 0.52);
        this.justDodgeRingMesh.visible = true;
        this.justDodgeRingMesh.position.set(pWX, 0.09 + playerClimbY, pWZ);
        const s = 1.0 + jdProg * 3.4;
        this.justDodgeRingMesh.scale.set(s, s, 1);
        this.justDodgeRingMat.color.set('#2DD4BF');
        this.justDodgeRingMat.opacity = Math.max(0, (1 - jdProg) * 0.95);
      } else if (jdEmpower > 0) {
        const pulse = 1.12 + Math.sin(payload.animTime * 14) * 0.14;
        this.justDodgeRingMesh.visible = true;
        this.justDodgeRingMesh.position.set(pWX, 0.08 + playerClimbY, pWZ);
        this.justDodgeRingMesh.scale.set(pulse, pulse, 1);
        this.justDodgeRingMat.color.set('#2DD4BF');
        this.justDodgeRingMat.opacity = 0.36 + Math.sin(payload.animTime * 10) * 0.12;
      } else {
        this.justDodgeRingMesh.visible = false;
      }
    }
    if (payload.player.dashTimer > 0 || (payload.justDodgeFlashTimer || 0) > 0.14) {
      this.dashTrailTimer -= dt;
      if (this.dashTrailTimer <= 0) {
        this.dashTrailTimer = 0.03;
        const ghost = this.dashTrailPool[this.dashTrailCursor];
        this.dashTrailCursor = (this.dashTrailCursor + 1) % this.dashTrailPool.length;
        ghost.life = ghost.maxLife;
        ghost.group.visible = true;
        ghost.group.position.set(pWX, playerClimbY, pWZ);
        ghost.group.rotation.y = Math.PI * 0.5 - payload.player.facingAngle;
        const baseScale = this.playerRig ? this.playerRig.baseScale : 1;
        if (this.isPvpDuel) {
          ghost.group.position.y = playerClimbY + 0.25;
          ghost.group.scale.set(1.25, 1.55, 1.25);
        } else {
          ghost.group.scale.setScalar(baseScale);
        }
        if ((payload.justDodgeFlashTimer || 0) > 0.14) {
          ghost.bodyMat.color.set('#2DD4BF');
          ghost.ringMat.color.set('#FACC15');
          ghost.streakMat.color.set('#2DD4BF');
        } else if (trailHex) {
          ghost.bodyMat.color.set(trailHex);
          ghost.ringMat.color.set(trailHex);
          ghost.streakMat.color.set(trailHex);
        } else {
          ghost.bodyMat.color.copy(this.playerAuraLight.color);
          ghost.ringMat.color.copy(this.playerAuraLight.color);
          ghost.streakMat.color.copy(this.playerAuraLight.color);
        }
      }
    } else {
      this.dashTrailTimer = 0;
    }
    for (let i = 0; i < this.dashTrailPool.length; i += 1) {
      const ghost = this.dashTrailPool[i];
      if (ghost.life > 0) {
        ghost.life = Math.max(0, ghost.life - dt);
        const t = ghost.life / ghost.maxLife;
        ghost.group.visible = t > 0.01;
        ghost.bodyMat.opacity = t * 0.34;
        ghost.ringMat.opacity = t * 0.52;
        ghost.streakMat.opacity = t * 0.3;
        const baseScale = this.playerRig ? this.playerRig.baseScale : 1;
        ghost.group.scale.setScalar(baseScale * (0.76 + t * 0.3));
      } else {
        ghost.group.visible = false;
      }
    }

    // 2. Mini Pet Rig (per-pet unique 3D choreography + facing toward target)
    if (this.petRig && payload.pet) {
      const petWX = this.toWorldX(payload.pet.x);
      const petWZ = this.toWorldZ(payload.pet.y);
      this.petRig.root.position.set(petWX, 0, petWZ);
      const petFacing = payload.pet.facingAngle ?? payload.pet.angle;
      const petCastProg = payload.pet.castProgress ?? (payload.pet.castFlashTimer > 0 ? 0.5 : 0);
      animateSemiChibiPetRig3D(
        this.petRig,
        payload.animTime,
        petFacing,
        payload.pet.castFlashTimer > 0 ? 1.0 : 0,
        petCastProg,
        payload.pet.animStyle
      );
      const pScale = payload.pet.castFlashTimer > 0 ? 1.14 + Math.sin(petCastProg * Math.PI) * 0.1 : 1.0;
      this.petRig.bodyGroup.scale.setScalar(pScale);

      if (this.playerPetShockwave) {
        if (payload.pet.shockwaveTimer > 0) {
          const prog = 1 - payload.pet.shockwaveTimer / 0.42;
          const swWX = this.toWorldX(payload.pet.shockwaveX);
          const swWZ = this.toWorldZ(payload.pet.shockwaveY);
          this.playerPetShockwave.visible = true;
          this.playerPetShockwave.position.set(swWX, 0.055, swWZ);
          this.playerPetShockwave.scale.setScalar(1.35 + prog * 3.8);
          (this.playerPetShockwave.material as THREE.MeshBasicMaterial).opacity =
            Math.max(0, 1 - prog);
        } else {
          this.playerPetShockwave.visible = false;
        }
      }
    } else if (this.playerPetShockwave) {
      this.playerPetShockwave.visible = false;
    }

    // 3. Enemies & Bosses Rigs + Projected HP bars
    let lockWX = 0;
    let lockWZ = 0;
    let lockRadius = 0;
    let hasLock = false;

    for (const e of payload.enemies) {
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) continue;
      const eWX = this.toWorldX(e.x);
      const eWZ = this.toWorldZ(e.y);
      if (payload.lockTargetId === e.id) {
        lockWX = eWX;
        lockWZ = eWZ;
        lockRadius = e.radius * WORLD_SCALE;
        hasLock = true;
      }

      const petEntry = e.isEnemyPet ? this.enemyPetRigs.get(e.id) : undefined;
      const eTeleProg =
        e.telegraphKind !== 'none'
          ? 1 - Math.max(0, e.telegraphTimer / Math.max(0.1, e.telegraphMax))
          : 0;
      if (petEntry) {
        const pr = petEntry.rig;
        const hitPetRatio = e.hitFlashTimer > 0 ? Math.min(1, e.hitFlashTimer / 0.2) : 0;
        const petTelCoil = eTeleProg > 0 ? Math.sin(eTeleProg * Math.PI * 0.5) : 0;
        pr.root.position.set(eWX, 0, eWZ);
        animateSemiChibiPetRig3D(
          pr,
          payload.animTime,
          e.facingAngle,
          hitPetRatio > 0 ? 0.65 : e.attackAnimTimer > 0 ? 0.9 : petTelCoil * 0.6
        );
        const pScale =
          petEntry.baseScale *
          (hitPetRatio > 0 ? 1.14 : e.attackAnimTimer > 0 ? 1.1 : petTelCoil > 0 ? 1 + petTelCoil * 0.08 : 1.0);
        pr.bodyGroup.scale.setScalar(pScale);
        petEntry.roleParts.rotation.y =
          petEntry.role === 'support'
            ? payload.animTime * 2.2
            : petEntry.role === 'harasser'
            ? Math.sin(payload.animTime * 4 + e.id) * 0.24
            : 0;
        petEntry.roleMat.opacity =
          e.attackAnimTimer > 0 || petTelCoil > 0
            ? 0.96
            : 0.6 + Math.sin(payload.animTime * 5 + e.id) * 0.14;
        if (e.attackAnimTimer > 0) {
          const swProg = 1 - Math.min(1, e.attackAnimTimer / 0.28);
          petEntry.shockwaveRing.visible = true;
          petEntry.shockwaveRing.position.set(0, 0.055, 0);
          petEntry.shockwaveRing.scale.setScalar(1.35 + swProg * 3.0);
          (petEntry.shockwaveRing.material as THREE.MeshBasicMaterial).opacity = Math.max(
            0,
            (1 - swProg) * 0.85
          );
        } else {
          petEntry.shockwaveRing.visible = false;
        }
      } else {
        const rig = this.enemyRigs.get(e.id);
        const standee = this.isPvpDuel ? this.oppStandees.get(e.id) : undefined;
        if (standee) {
          if (rig) rig.root.visible = false;
          standee.root.position.set(eWX, 0, eWZ);
          animateAnimeStandee25D(standee, {
            dt,
            elapsed: payload.animTime,
            camera: this.camera,
            vx: e.vx,
            vy: e.vy,
            speedNorm: Math.hypot(e.vx, e.vy) / 140,
            facingAngle: e.facingAngle,
            isMoving: Math.hypot(e.vx, e.vy) > 12,
            isChargingKi: Boolean(e.isChargingKi),
            attackAnimTimer: e.attackAnimTimer,
            staggerTimer: e.staggerTimer ?? 0,
            techCastPhase: e.techCastPhase ?? 'none',
            techCastProgress: e.techCastProgress ?? 0,
            techCastColorHex: e.techAccentColor,
            roundPose: e.roundPose,
            isDashing: Boolean(e.isDashing),
          });
          // Cel-shaded dust puffs on opponent KO floor impact or victory stunt landing
          const eRoundPose = e.roundPose || 'none';
          const prevOppPose = this.prevOppRoundPose.get(e.id) || 'none';
          if (eRoundPose !== prevOppPose) {
            this.prevOppRoundPose.set(e.id, eRoundPose);
            this.oppRoundPoseTimers.set(e.id, 0);
            this.oppRoundDustSteps.set(e.id, 0);
            if (eRoundPose === 'defeat') {
              this.triggerImpactZoom(0.085, 0.34);
            }
          } else if (eRoundPose === 'defeat') {
            const nextT = (this.oppRoundPoseTimers.get(e.id) || 0) + dt;
            this.oppRoundPoseTimers.set(e.id, nextT);
            if ((this.oppRoundDustSteps.get(e.id) || 0) === 0 && nextT >= 0.34) {
              this.oppRoundDustSteps.set(e.id, 1);
              this.triggerDustBurst(eWX, eWZ, DOJO_THEME_PRESETS[this.dojoTheme].dustColor, 8, 2.7, 1.15);
            }
          } else if (eRoundPose === 'victory') {
            const nextT = (this.oppRoundPoseTimers.get(e.id) || 0) + dt;
            this.oppRoundPoseTimers.set(e.id, nextT);
            const step = this.oppRoundDustSteps.get(e.id) || 0;
            if (step === 0 && nextT >= 0.58) {
              this.oppRoundDustSteps.set(e.id, 1);
              this.triggerDustBurst(eWX, eWZ, DOJO_THEME_PRESETS[this.dojoTheme].dustColor, 5, 2.0, 0.82);
            } else if (step === 1 && nextT >= 1.18) {
              this.oppRoundDustSteps.set(e.id, 2);
              this.triggerDustBurst(eWX, eWZ, DOJO_THEME_PRESETS[this.dojoTheme].moteColor, 6, 2.3, 0.88);
            }
          }
          if (e.isDashing) {
            this.rivalDashTrailTimer -= dt;
            if (this.rivalDashTrailTimer <= 0 && this.dashTrailPool.length > 0) {
              this.rivalDashTrailTimer = 0.036;
              const ghost = this.dashTrailPool[this.dashTrailCursor];
              this.dashTrailCursor = (this.dashTrailCursor + 1) % this.dashTrailPool.length;
              ghost.life = ghost.maxLife;
              ghost.group.visible = true;
              ghost.group.position.set(eWX, 0.25, eWZ);
              ghost.group.rotation.y = Math.PI * 0.5 - e.facingAngle;
              ghost.group.scale.set(1.25, 1.55, 1.25);
              ghost.bodyMat.color.set(standee.auraColor || '#FB7185');
              ghost.ringMat.color.set('#FDE68A');
              ghost.streakMat.color.set(standee.auraColor || '#FB7185');
            }
          }
        } else if (rig) {
          rig.root.visible = true;
          rig.bodyGroup.visible = true;
          if (rig.root.parent !== this.entitiesGroup) {
            this.entitiesGroup.add(rig.root);
          }
          rig.root.position.set(eWX, 0, eWZ);
          animateSemiChibiRig3D(rig, {
            time: payload.animTime,
            vx: e.vx,
            vy: e.vy,
            facingAngle: e.facingAngle,
            walkPhase: e.walkPhase,
            attackAnimTimer: e.attackAnimTimer,
            hitFlashTimer: e.hitFlashTimer,
            telegraphRatio: eTeleProg,
            bossPhase2: e.bossPhase2,
            frozen: Boolean(e.frozen),
            staggerTimer: e.staggerTimer,
            isDashing: Boolean(e.isDashing),
            isChargingKi: Boolean(e.isChargingKi),
            attackTier: e.attackTier,
            techPoseId: e.techPoseId,
            techCastPhase: e.techCastPhase,
            techCastProgress: e.techCastProgress,
            techAccentColor: e.techAccentColor,
            hitFromAngle: e.hitFromAngle,
            lookAngle: e.lookAngle,
            roundPose: e.roundPose,
            dt,
            isArenaLocomotion: true,
            hpRatio: Math.max(0, Math.min(1, e.hp / Math.max(1, e.maxHp))),
            isGuarding: Boolean(e.isGuarding),
          });
          this.combatAtmosphere?.emitFighterEffects({
            key: `enemy_${e.id}`,
            x: eWX,
            y: 0,
            z: eWZ,
            facingAngle: e.facingAngle,
            hpRatio: Math.max(0, Math.min(1, e.hp / Math.max(1, e.maxHp))),
            isChargingKi: Boolean(e.isChargingKi),
            isEnemyOrRival: !e.isEnemyPet,
            scale: rig.baseScale,
            isBoss: Boolean(e.isBoss),
            auraColor: rig.auraColor,
            stageIndex: rig.stageIndex,
          });
          if (e.isDashing) {
            this.rivalDashTrailTimer -= dt;
            if (this.rivalDashTrailTimer <= 0 && this.dashTrailPool.length > 0) {
              this.rivalDashTrailTimer = 0.04;
              const ghost = this.dashTrailPool[this.dashTrailCursor];
              this.dashTrailCursor = (this.dashTrailCursor + 1) % this.dashTrailPool.length;
              ghost.life = ghost.maxLife;
              ghost.group.visible = true;
              ghost.group.position.set(eWX, 0, eWZ);
              ghost.group.rotation.y = Math.PI * 0.5 - e.facingAngle;
              ghost.group.scale.setScalar(rig.baseScale);
              ghost.bodyMat.color.set('#A78BFA');
              ghost.ringMat.color.set('#FB7185');
              ghost.streakMat.color.set('#A78BFA');
            }
          }
        }
      }

      const barInfo = payload.hudOverlay.enemyBars.get(e.id);
      if (barInfo) {
        const headY =
          this.isPvpDuel && !e.isEnemyPet
            ? 3.12
            : e.isBoss
              ? 3.56
              : e.isEnemyPet
                ? 2.24
                : e.isElite
                  ? 2.94
                  : 2.76;
        const scr = this.projectToScreen(eWX, headY, eWZ);
        if (barInfo.wrap) {
          if (isFaceOff) {
            barInfo.wrap.style.display = 'none';
          } else {
            barInfo.wrap.style.display = scr.visible ? 'flex' : 'none';
            barInfo.wrap.style.transform = `translate3d(${scr.x.toFixed(1)}px, ${scr.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
          }
        }
        if (barInfo.hpFill) {
          const wPct = `${Math.max(
            0,
            Math.min(100, (e.hp / Math.max(1, e.maxHp)) * 100)
          ).toFixed(1)}%`;
          barInfo.hpFill.style.width = wPct;
          const ghost = barInfo.hpFill.previousElementSibling as HTMLElement | null;
          if (ghost) ghost.style.width = wPct;
        }
        if (barInfo.phase2Badge) {
          barInfo.phase2Badge.style.display = e.bossPhase2 ? 'inline' : 'none';
        }
      }
    }

    // 3b. Animate KO Collapse / Defeat Transitions (no abrupt pop-out)
    for (const [id, dying] of this.dyingEnemyRigs.entries()) {
      dying.life -= dt;
      if (dying.life <= 0) {
        this.entitiesGroup.remove(dying.rig.root);
        disposeSemiChibiGroup3D(dying.rig.root);
        this.dyingEnemyRigs.delete(id);
        continue;
      }
      const prog = 1 - dying.life / Math.max(0.05, dying.maxLife);
      const easeOut = 1 - Math.pow(1 - prog, 2);
      dying.rig.proceduralGroup.rotation.x = -easeOut * Math.PI * 0.48;
      dying.rig.bodyGroup.position.y = Math.max(0.12, 0.72 - easeOut * 0.56);
      const scl = dying.rig.baseScale * Math.max(0.24, 1 - easeOut * 0.72);
      dying.rig.bodyGroup.scale.setScalar(scl);
      dying.rig.shadowMesh.scale.setScalar(dying.rig.baseScale * Math.max(0.18, 1 - easeOut * 0.82));
      dying.rig.auraRing.visible = false;
      dying.rig.auraShell.visible = false;
      dying.rig.kiChargeAura.visible = false;
      dying.rig.chargeOrb.visible = false;
      applySemiChibiExpression3D(dying.rig, 'ko');
    }
    for (const [id, dying] of this.dyingPetRigs.entries()) {
      dying.life -= dt;
      if (dying.life <= 0) {
        this.entitiesGroup.remove(dying.rig.root);
        disposeSemiChibiGroup3D(dying.rig.root);
        this.dyingPetRigs.delete(id);
        continue;
      }
      const prog = 1 - dying.life / Math.max(0.05, dying.maxLife);
      const easeOut = 1 - Math.pow(1 - prog, 2);
      dying.rig.bodyGroup.rotation.x = -easeOut * Math.PI * 0.45;
      dying.rig.bodyGroup.position.y = Math.max(0.12, 0.56 - easeOut * 0.44);
      dying.rig.bodyGroup.scale.setScalar(dying.baseScale * Math.max(0.22, 1 - easeOut * 0.76));
      dying.rig.shadowMesh.scale.setScalar(Math.max(0.2, 1 - easeOut * 0.8));
      dying.rig.auraRing.visible = false;
      dying.rig.castSpark.visible = false;
    }

    // 4. Target Lock Reticle
    if (hasLock) {
      this.reticleMesh.visible = true;
      this.reticleMesh.position.set(lockWX, 0.06, lockWZ);
      this.reticleMesh.rotation.z = payload.animTime * 2.2;
      const rscl = (lockRadius + 0.35) * 2.3;
      this.reticleMesh.scale.set(rscl, rscl, 1);
    } else {
      this.reticleMesh.visible = false;
    }

    this.combatAtmosphere?.endFrame();

    // 5. Pooled Enemy Telegraphs, Sweeping Beams & 3D Falling Meteorites
    let telSlot = 0;
    let laneSlot = 0;
    let beamSlot = 0;
    const placeLane = (
      sx: number,
      sy: number,
      ang: number,
      lengthPx: number,
      widthPx: number,
      color: string,
      opacity: number
    ) => {
      if (laneSlot >= this.laneTelegraphPool.length) return;
      const lane = this.laneTelegraphPool[laneSlot++];
      lane.mesh.visible = true;
      lane.mesh.position.set(this.toWorldX(sx), 0.068, this.toWorldZ(sy));
      lane.mesh.rotation.set(0, -ang, 0);
      lane.mesh.scale.set(lengthPx * WORLD_SCALE, 1, widthPx * WORLD_SCALE);
      lane.mat.color.set(color);
      lane.mat.opacity = opacity;
    };

    for (const e of payload.enemies) {
      // Punish-window visual ring around recovering boss
      if (e.punishWindow && telSlot < 10) {
        const slot = this.telegraphPool[telSlot++];
        const pulseR = (e.radius * WORLD_SCALE + 0.55) * (1.05 + Math.sin(payload.animTime * 10) * 0.1);
        slot.mesh.visible = true;
        slot.mesh.position.set(this.toWorldX(e.x), 0.072, this.toWorldZ(e.y));
        slot.mesh.rotation.set(-Math.PI / 2, 0, payload.animTime * 2.5);
        slot.mesh.scale.set(pulseR, pulseR, 1);
        slot.mat.color.set('#2DD4BF');
        slot.mat.opacity = 0.72;
      }

      if (e.sweepActive && e.sweepAngle !== undefined && beamSlot < this.sweepBeamPool.length) {
        const beam = this.sweepBeamPool[beamSlot++];
        const sweepLen = Math.max(40, e.sweepLength ?? 380);
        beam.group.visible = true;
        beam.group.position.set(this.toWorldX(e.x), 0.72, this.toWorldZ(e.y));
        beam.group.rotation.set(0, -e.sweepAngle, 0);
        const pulseScale = 1 + Math.sin(payload.animTime * 28) * 0.16;
        beam.group.scale.set(sweepLen * WORLD_SCALE, pulseScale, pulseScale);
        const beamCol = e.telegraphColor || '#EF4444';
        beam.glowMat.color.set(beamCol);
        beam.sheathMat.color.set(beamCol);
        placeLane(e.x, e.y, e.sweepAngle, sweepLen, 26, beamCol, 0.42);
      }

      if (e.telegraphKind === 'none' || telSlot >= 10) continue;
      const prog = 1 - Math.max(0, e.telegraphTimer / Math.max(0.1, e.telegraphMax));
      if (e.telegraphKind === 'aoe_blast') {
        for (const z of e.aoePoints) {
          if (telSlot >= 10) break;
          const slot = this.telegraphPool[telSlot++];
          const rW = z.r * WORLD_SCALE * (0.45 + prog * 0.55);
          slot.mesh.visible = true;
          slot.mesh.position.set(this.toWorldX(z.x), 0.07, this.toWorldZ(z.y));
          slot.mesh.rotation.set(-Math.PI / 2, 0, 0);
          slot.mesh.scale.set(rW, rW, 1);
          slot.mat.color.set(e.telegraphColor);
          slot.mat.opacity = 0.45 + prog * 0.5;
        }
      } else if (e.telegraphKind === 'sweep_beam') {
        const startAng = e.sweepAngle ?? Math.atan2(e.targetY - e.y, e.targetX - e.x);
        const endAng = e.sweepEndAngle ?? startAng + 1.4;
        const previewAng = startAng + (endAng - startAng) * Math.min(1, prog * 0.35);
        placeLane(e.x, e.y, startAng, 380, 22, e.telegraphColor, 0.36 + prog * 0.48);
        placeLane(e.x, e.y, endAng, 380, 12, '#FACC15', 0.25 + prog * 0.35);
        placeLane(e.x, e.y, previewAng, 380, 10, '#FFFFFF', 0.35);
        const slot = this.telegraphPool[telSlot++];
        const rW = (e.isBoss ? 2.4 : 1.55) * (0.7 + prog * 0.35);
        slot.mesh.visible = true;
        slot.mesh.position.set(this.toWorldX(e.x), 0.07, this.toWorldZ(e.y));
        slot.mesh.rotation.set(-Math.PI / 2, 0, 0);
        slot.mesh.scale.set(rW, rW, 1);
        slot.mat.color.set(e.telegraphColor);
        slot.mat.opacity = 0.5 + prog * 0.45;
      } else if (e.telegraphKind === 'beam_line') {
        const ang = Math.atan2(e.targetY - e.y, e.targetX - e.x);
        placeLane(e.x, e.y, ang, 360, e.isBoss ? 24 : 16, e.telegraphColor, 0.35 + prog * 0.5);
        if (e.isBoss) {
          placeLane(e.x, e.y, ang - 0.16, 330, 12, e.telegraphColor, 0.22 + prog * 0.35);
          placeLane(e.x, e.y, ang + 0.16, 330, 12, e.telegraphColor, 0.22 + prog * 0.35);
        }
        const slot = this.telegraphPool[telSlot++];
        const rW = (e.isBoss ? 2.2 : 1.55) * (0.65 + prog * 0.4);
        slot.mesh.visible = true;
        slot.mesh.position.set(this.toWorldX(e.x), 0.07, this.toWorldZ(e.y));
        slot.mesh.rotation.set(-Math.PI / 2, 0, 0);
        slot.mesh.scale.set(rW, rW, 1);
        slot.mat.color.set(e.telegraphColor);
        slot.mat.opacity = 0.45 + prog * 0.5;
      } else if (e.telegraphKind === 'slash_fan') {
        const ang = Math.atan2(e.targetY - e.y, e.targetX - e.x);
        placeLane(e.x, e.y, ang, 300, 14, e.telegraphColor, 0.3 + prog * 0.4);
        placeLane(e.x, e.y, ang - 0.42, 280, 11, e.telegraphColor, 0.25 + prog * 0.35);
        placeLane(e.x, e.y, ang + 0.42, 280, 11, e.telegraphColor, 0.25 + prog * 0.35);
        const slot = this.telegraphPool[telSlot++];
        const rW = (e.isBoss ? 2.2 : 1.55) * (0.65 + prog * 0.4);
        slot.mesh.visible = true;
        slot.mesh.position.set(this.toWorldX(e.x), 0.07, this.toWorldZ(e.y));
        slot.mesh.rotation.set(-Math.PI / 2, 0, 0);
        slot.mesh.scale.set(rW, rW, 1);
        slot.mat.color.set(e.telegraphColor);
        slot.mat.opacity = 0.45 + prog * 0.5;
      } else if (e.telegraphKind === 'dash_strike') {
        const ang = Math.atan2(e.targetY - e.y, e.targetX - e.x);
        const dist = Math.max(40, Math.min(240, Math.hypot(e.targetX - e.x, e.targetY - e.y)));
        placeLane(e.x, e.y, ang, dist, e.isBoss ? 26 : 18, e.telegraphColor, 0.32 + prog * 0.45);
        const slot = this.telegraphPool[telSlot++];
        const rW = (e.isBoss ? 2.2 : 1.55) * (0.65 + prog * 0.4);
        slot.mesh.visible = true;
        slot.mesh.position.set(this.toWorldX(e.targetX), 0.07, this.toWorldZ(e.targetY));
        slot.mesh.rotation.set(-Math.PI / 2, 0, 0);
        slot.mesh.scale.set(rW, rW, 1);
        slot.mat.color.set(e.telegraphColor);
        slot.mat.opacity = 0.45 + prog * 0.5;
      } else {
        const slot = this.telegraphPool[telSlot++];
        const rW = (e.isBoss ? 2.4 : 1.55) * (0.65 + prog * 0.45);
        slot.mesh.visible = true;
        slot.mesh.position.set(this.toWorldX(e.x), 0.07, this.toWorldZ(e.y));
        slot.mesh.rotation.set(-Math.PI / 2, 0, 0);
        slot.mesh.scale.set(rW, rW, 1);
        slot.mat.color.set(e.telegraphKind === 'meteor_combo' ? '#F97316' : e.telegraphColor);
        slot.mat.opacity = 0.48 + prog * 0.5;
      }
    }
    for (let i = telSlot; i < this.telegraphPool.length; i += 1) {
      this.telegraphPool[i].mesh.visible = false;
    }
    for (let i = laneSlot; i < this.laneTelegraphPool.length; i += 1) {
      this.laneTelegraphPool[i].mesh.visible = false;
    }
    for (let i = beamSlot; i < this.sweepBeamPool.length; i += 1) {
      this.sweepBeamPool[i].group.visible = false;
    }

    const mCount = Math.min(payload.meteorStrikes.length, this.meteorPool.length);
    for (let i = 0; i < mCount; i += 1) {
      const st = payload.meteorStrikes[i];
      const slot = this.meteorPool[i];
      const remRatio = Math.max(0, Math.min(1, st.timer / Math.max(0.1, st.maxTimer)));
      const prog = 1 - remRatio;
      const rW = st.r * WORLD_SCALE;
      slot.group.visible = true;
      slot.group.position.set(this.toWorldX(st.x), 0, this.toWorldZ(st.y));

      const imminent = st.timer <= 0.55;
      const pulse = 0.96 + Math.sin(payload.animTime * (imminent ? 26 : 14) + i) * (imminent ? 0.08 : 0.05);
      slot.outerRing.scale.set(rW * pulse, rW * pulse, 1);
      slot.crossA.scale.set(rW, rW, 1);
      slot.crossB.scale.set(rW, rW, 1);
      slot.innerDisc.scale.set(rW * Math.max(0.08, prog), rW * Math.max(0.08, prog), 1);

      // Closing timing ring shrinks smoothly from 1.42x radius down to impact bullseye
      const closingScale = rW * (1.42 - prog * 1.18);
      slot.closingRing.scale.set(closingScale, closingScale, 1);
      slot.closingMat.color.set(
        imminent
          ? Math.sin(payload.animTime * 34 + i) > 0
            ? '#FFFFFF'
            : '#FDE047'
          : prog > 0.55
          ? '#FDE047'
          : '#FDBA74'
      );
      slot.closingMat.opacity = imminent ? 0.98 : 0.72 + prog * 0.25;

      const bullPulse = rW * (0.42 + (1 - prog) * 0.34 + Math.sin(payload.animTime * (12 + prog * 22) + i) * 0.08);
      slot.bullseyeRing.scale.set(Math.max(0.18, bullPulse), Math.max(0.18, bullPulse), 1);
      slot.bullseyeMat.color.set(imminent ? '#FFFFFF' : '#FACC15');
      slot.bullseyeMat.opacity = 0.55 + prog * 0.42;

      slot.outerMat.color.set(imminent ? '#EF4444' : prog > 0.55 ? '#F97316' : st.color || '#F97316');
      slot.outerMat.opacity = 0.65 + prog * 0.33;
      slot.innerMat.color.set(imminent ? '#EF4444' : '#FB923C');
      slot.innerMat.opacity = 0.14 + prog * 0.44;

      // 3D Meteorite falls from sky only after warning appears, accelerating gracefully toward impact
      const dropY = 0.55 + Math.pow(remRatio, 1.35) * 19.5;
      slot.boulder.position.y = dropY;
      slot.boulder.rotation.set(payload.animTime * 6.2 + i, payload.animTime * 4.8, 0);
      const bScale = (this.isPvpDuel ? 1.18 : 0.85) + prog * 0.45;
      slot.boulder.scale.setScalar(bScale);
      slot.flameMat.opacity = 0.68 + prog * 0.32;
    }
    for (let i = mCount; i < this.meteorPool.length; i += 1) {
      this.meteorPool[i].group.visible = false;
    }

    // 5a-bis. Minimal flat safe-zone ring (Duelo 3D Sudden Death)
    if (this.safeZoneRing && this.safeZoneFill) {
      const sz = payload.safeZone;
      if (sz && sz.r > 5) {
        const rW = sz.r * WORLD_SCALE;
        const wx = this.toWorldX(sz.x);
        const wz = this.toWorldZ(sz.y);
        const pulse = 0.992 + Math.sin(payload.animTime * 4.5) * 0.008;
        this.safeZoneRing.visible = true;
        this.safeZoneRing.position.set(wx, 0.045, wz);
        this.safeZoneRing.scale.set(rW * pulse, rW * pulse, 1);
        const rMat = this.safeZoneRing.material as THREE.MeshBasicMaterial;
        rMat.color.set(sz.danger ? '#F43F5E' : sz.color || '#38BDF8');
        rMat.opacity = sz.danger
          ? 0.78 + Math.sin(payload.animTime * 8) * 0.14
          : 0.68;

        this.safeZoneFill.visible = true;
        this.safeZoneFill.position.set(wx, 0.03, wz);
        this.safeZoneFill.scale.set(rW, rW, 1);
        const fMat = this.safeZoneFill.material as THREE.MeshBasicMaterial;
        fMat.color.set(sz.danger ? '#F43F5E' : sz.color || '#38BDF8');
        fMat.opacity = sz.danger ? 0.07 : 0.04;
      } else {
        this.safeZoneRing.visible = false;
        this.safeZoneFill.visible = false;
      }
    }

    // 5a-ter. Subtle flat ground aim/heading indicator toward rival (PvP 2D)
    if (
      this.aimGuideGroup &&
      this.aimGuideLine &&
      this.aimGuideHead &&
      this.aimGuideLineMat &&
      this.aimGuideHeadMat
    ) {
      const ag = payload.aimGuide;
      if (ag && (ag.length ?? 0) > 4) {
        const startOffset = 0.85;
        const lenW = Math.max(0.55, (ag.length ?? 64) * WORLD_SCALE);
        const col = ag.color || '#38BDF8';
        const op = ag.opacity ?? 0.55;
        this.aimGuideGroup.visible = true;
        this.aimGuideGroup.position.set(
          this.toWorldX(ag.x) + Math.cos(ag.angle) * startOffset,
          0.06,
          this.toWorldZ(ag.y) + Math.sin(ag.angle) * startOffset
        );
        this.aimGuideGroup.rotation.set(0, -ag.angle, 0);
        this.aimGuideLine.scale.set(lenW, 1, 1);
        this.aimGuideHead.position.set(lenW, 0, 0);
        this.aimGuideLineMat.color.set(col);
        this.aimGuideLineMat.opacity = op * 0.55;
        this.aimGuideHeadMat.color.set(col);
        this.aimGuideHeadMat.opacity = Math.min(0.92, op * 1.15);
      } else {
        this.aimGuideGroup.visible = false;
      }
    }

    // 5b. Active Boss Tap-Clash 3D Energy Vortex
    if (
      this.clashVfxGroup &&
      this.clashCoreMat &&
      this.clashHaloMat &&
      this.clashRingA &&
      this.clashRingB &&
      this.clashGroundRing
    ) {
      if (payload.clashState && payload.clashState.active) {
        const cs = payload.clashState;
        this.clashVfxGroup.visible = true;
        this.clashVfxGroup.position.set(this.toWorldX(cs.x), 0, this.toWorldZ(cs.y));
        const pulse = 1 + Math.sin(payload.animTime * 28) * 0.16;
        const advantageScale = 0.9 + cs.playerRatio * 0.65;
        this.clashVfxGroup.scale.setScalar(pulse * advantageScale);
        this.clashHaloMat.color.set(cs.color || '#38BDF8');
        this.clashRingA.rotation.set(payload.animTime * 9, payload.animTime * 6, 0);
        this.clashRingB.rotation.set(-payload.animTime * 7, payload.animTime * 11, 0.5);
        this.clashGroundRing.rotation.z = -payload.animTime * 5.5;
        this.clashPulseCooldown -= dt;
        if (this.clashPulseCooldown <= 0) {
          this.clashPulseCooldown = 0.34;
          this.triggerClashBurst(
            this.toWorldX(cs.x),
            this.toWorldZ(cs.y),
            cs.color || '#38BDF8',
            '#F97316',
            0.92,
            0.44,
            false
          );
        }
      } else {
        this.clashVfxGroup.visible = false;
        this.clashPulseCooldown = 0;
      }
    }

    // 6. Pooled 3D Anime Projectiles (Genkidama sky-blue/white spheres, Boss heavy rings, breakable bolts & wakes)
    const pCount = Math.min(payload.projectiles.length, this.projectilePool.length);
    for (let i = 0; i < pCount; i += 1) {
      const pr = payload.projectiles[i];
      const slot = this.projectilePool[i];
      slot.group.visible = true;
      const projHeight = pr.isGenkidama ? 1.18 : pr.isBossHeavy ? 0.85 : 0.72;
      slot.group.position.set(this.toWorldX(pr.x), projHeight, this.toWorldZ(pr.y));
      const ang = Math.atan2(pr.vy, pr.vx);
      slot.group.rotation.set(0, -ang + Math.PI * 0.5, 0);
      const rW = pr.radius * WORLD_SCALE;

      if (pr.isGenkidama) {
        const pulse = 1 + Math.sin(payload.animTime * 20 + i) * 0.08;
        slot.core.visible = true;
        slot.glow.visible = true;
        slot.tail.visible = true;
        slot.ring.visible = true;
        slot.ring2.visible = true;
        slot.ring.rotation.set(payload.animTime * 9, payload.animTime * 7, 0);
        slot.ring2.rotation.set(-payload.animTime * 11, payload.animTime * 5, Math.PI * 0.4);
        slot.slash.visible = false;
        slot.slashCore.visible = false;
        slot.group.scale.set(rW * 1.48 * pulse, rW * 1.48 * pulse, rW * 1.56 * pulse);
        slot.coreMat.color.set('#FFFFFF');
        slot.glowMat.color.set('#38BDF8');
        slot.glowMat.opacity = 0.9;
        slot.tailMat.color.set('#7DD3FC');
        slot.tailMat.opacity = 0.55;
      } else if (pr.isBossHeavy) {
        const warnPulse = 1 + Math.sin(payload.animTime * 24 + i) * 0.12;
        slot.core.visible = true;
        slot.glow.visible = true;
        slot.tail.visible = true;
        slot.ring.visible = true;
        slot.ring2.visible = true;
        slot.ring.rotation.set(payload.animTime * 11, -payload.animTime * 8, 0);
        slot.ring2.rotation.set(-payload.animTime * 8, payload.animTime * 12, Math.PI * 0.5);
        slot.slash.visible = false;
        slot.slashCore.visible = false;
        slot.group.scale.set(rW * 1.55 * warnPulse, rW * 1.55 * warnPulse, rW * 1.82 * warnPulse);
        slot.coreMat.color.set('#FFFFFF');
        slot.glowMat.color.set(pr.color || '#EF4444');
        slot.glowMat.opacity = 0.92;
        slot.tailMat.color.set(pr.color || '#F97316');
        slot.tailMat.opacity = 0.48;
      } else if (pr.style === 'sword_crescent' || pr.style === 'flame_arc') {
        slot.core.visible = false;
        slot.glow.visible = true;
        slot.tail.visible = true;
        slot.ring.visible = Boolean(pr.attackTier && pr.attackTier >= 3);
        slot.ring2.visible = false;
        if (slot.ring.visible) slot.ring.rotation.set(payload.animTime * 10, payload.animTime * 7, 0);
        slot.slash.visible = true;
        slot.slashCore.visible = true;
        const slashW = pr.attackTier === 3 ? 2.65 : pr.attackTier === 2 ? 2.2 : 1.9;
        slot.group.scale.set(rW * slashW, rW * 1.08, rW * 1.48);
        slot.coreMat.color.set(pr.coreColor);
        slot.glowMat.color.set(pr.color);
        slot.glowMat.opacity = 0.9;
        slot.tailMat.color.set(pr.color);
        slot.tailMat.opacity = 0.46;
      } else if (pr.style === 'rasengan_kunai' || pr.style === 'meteor_orb') {
        slot.core.visible = true;
        slot.glow.visible = true;
        slot.tail.visible = true;
        slot.ring.visible = !pr.isBreakable;
        slot.ring2.visible = !pr.isBreakable && pr.style === 'rasengan_kunai';
        slot.ring.rotation.set(payload.animTime * 14 + i, payload.animTime * 10, 0);
        slot.ring2.rotation.set(-payload.animTime * 16, payload.animTime * 9 + i, Math.PI * 0.5);
        slot.slash.visible = false;
        slot.slashCore.visible = false;
        slot.group.scale.set(rW * 1.46, rW * 1.46, rW * 1.46);
        slot.coreMat.color.set(pr.coreColor);
        slot.glowMat.color.set(pr.color);
        slot.glowMat.opacity = 0.88;
        slot.tailMat.color.set(pr.color);
        slot.tailMat.opacity = 0.44;
      } else if (
        pr.style === 'ki_beam' ||
        pr.style === 'lightning_spear' ||
        pr.style === 'shadow_dagger'
      ) {
        const isVolt = pr.style === 'lightning_spear';
        const flicker = isVolt ? 0.92 + Math.sin(payload.animTime * 68 + i * 2.1) * 0.16 : 1;
        slot.core.visible = true;
        slot.glow.visible = true;
        slot.tail.visible = true;
        slot.ring.visible = Boolean(pr.attackTier && pr.attackTier >= 2);
        slot.ring2.visible = Boolean(isVolt && pr.attackTier && pr.attackTier >= 2);
        if (slot.ring.visible) slot.ring.rotation.set(0, 0, payload.animTime * 16);
        if (slot.ring2.visible) slot.ring2.rotation.set(Math.PI * 0.42, 0, -payload.animTime * 22);
        slot.slash.visible = false;
        slot.slashCore.visible = false;
        slot.group.scale.set(
          rW * (isVolt ? 0.96 : 1.24) * flicker,
          rW * (isVolt ? 0.96 : 1.12) * flicker,
          rW * (isVolt ? 3.25 : 2.75)
        );
        slot.coreMat.color.set(pr.coreColor);
        slot.glowMat.color.set(pr.color);
        slot.glowMat.opacity = 0.88;
        slot.tailMat.color.set(pr.color);
        slot.tailMat.opacity = 0.46;
      } else if (pr.visualPattern === 'spiral_sphere_rush') {
        slot.core.visible = true;
        slot.glow.visible = true;
        slot.tail.visible = true;
        slot.ring.visible = true;
        slot.ring2.visible = true;
        slot.ring.rotation.set(payload.animTime * 18 + i, payload.animTime * 14, 0);
        slot.ring2.rotation.set(Math.PI * 0.5, -payload.animTime * 20, payload.animTime * 12);
        slot.slash.visible = false;
        slot.slashCore.visible = false;
        const spinScl = 1 + Math.sin(payload.animTime * 26 + i) * 0.12;
        slot.group.scale.set(rW * 1.58 * spinScl, rW * 1.58 * spinScl, rW * 1.58 * spinScl);
        slot.coreMat.color.set(pr.coreColor);
        slot.glowMat.color.set(pr.color);
        slot.glowMat.opacity = 0.92;
        slot.tailMat.color.set(pr.color);
        slot.tailMat.opacity = 0.52;
      } else {
        slot.core.visible = true;
        slot.glow.visible = true;
        slot.tail.visible = true;
        slot.ring.visible = Boolean(pr.isEliteShot || (pr.attackTier && pr.attackTier >= 3));
        slot.ring2.visible = false;
        if (slot.ring.visible) slot.ring.rotation.set(payload.animTime * 7, payload.animTime * 5, 0);
        const showSl = pr.visualPattern === 'crescent_slash_wave' || pr.visualPattern === 'cross_cleave_barrage';
        slot.slash.visible = showSl;
        slot.slashCore.visible = showSl;
        slot.group.scale.set(rW * 1.42, rW * 1.42, rW * 1.42);
        slot.coreMat.color.set(pr.coreColor);
        slot.glowMat.color.set(pr.color);
        slot.glowMat.opacity = 0.84;
        slot.tailMat.color.set(pr.color);
        slot.tailMat.opacity = 0.42;
      }
    }
    for (let i = pCount; i < this.projectilePool.length; i += 1) {
      this.projectilePool[i].group.visible = false;
    }

    // 6b. Pooled 3D Player Technique Beams (Kamehameha wave rings + sky-blue/white plasma core + swirling helical ribbons + tip flare, Final Flash twin rails)
    const beams = payload.playerBeams || [];
    const beamCount = Math.min(beams.length, this.playerBeamPool.length);
    for (let i = 0; i < beamCount; i += 1) {
      const bm = beams[i];
      const slot = this.playerBeamPool[i];
      const lifeRatio = Math.max(0.02, Math.min(1, bm.life / Math.max(0.08, bm.maxLife)));
      const fadeEnvelope = lifeRatio < 0.28 ? lifeRatio / 0.28 : 1;
      const launchGrow = Math.min(1, (1 - lifeRatio) * 6.5 + 0.35);
      const lenW = Math.max(1.4, bm.length * WORLD_SCALE * launchGrow);
      const widW = Math.max(0.45, bm.width * WORLD_SCALE);
      const pulse = 1 + Math.sin(payload.animTime * 38 + i) * 0.16;
      slot.group.visible = true;
      slot.group.position.set(this.toWorldX(bm.x), 0.78, this.toWorldZ(bm.y));
      slot.group.rotation.set(0, -bm.angle, 0);
      slot.coreMesh.scale.set(lenW, widW * pulse * fadeEnvelope, widW * pulse * fadeEnvelope);
      slot.sheathMesh.scale.set(lenW, widW * 1.28 * pulse * fadeEnvelope, widW * 1.28 * pulse * fadeEnvelope);
      slot.muzzleOrb.scale.setScalar(widW * 1.72 * pulse * fadeEnvelope);
      slot.tipOrb.position.set(lenW, 0, 0);
      slot.tipOrb.scale.setScalar(widW * 1.9 * pulse * fadeEnvelope);
      slot.muzzleFlare.position.set(0.32, 0, 0);
      slot.muzzleFlare.scale.set(widW * 1.05, widW * 1.48 * pulse * fadeEnvelope, widW * 1.48 * pulse * fadeEnvelope);
      slot.helixMeshA.scale.set(lenW, widW * 1.16 * fadeEnvelope, widW * 1.16 * fadeEnvelope);
      slot.helixMeshB.scale.set(lenW, widW * 1.16 * fadeEnvelope, widW * 1.16 * fadeEnvelope);
      slot.helixMeshA.rotation.x = payload.animTime * 15 + i;
      slot.helixMeshB.rotation.x = -payload.animTime * 13 + i;
      slot.coreMat.color.set(bm.coreColor || '#FFFFFF');
      slot.coreMat.opacity = 0.98 * fadeEnvelope;
      slot.sheathMat.color.set(bm.color || '#38BDF8');
      slot.sheathMat.opacity = 0.76 * fadeEnvelope;
      slot.ringMat.color.set(bm.coreColor || '#E0F2FE');
      slot.ringMat.opacity = 0.88 * fadeEnvelope;

      const isTwin = bm.visualPattern === 'twin_rail_beam';
      slot.twinRailA.visible = isTwin;
      slot.twinRailB.visible = isTwin;
      if (isTwin) {
        slot.twinRailA.scale.set(lenW, widW * 0.92 * fadeEnvelope, widW * 0.92 * fadeEnvelope);
        slot.twinRailB.scale.set(lenW, widW * 0.92 * fadeEnvelope, widW * 0.92 * fadeEnvelope);
      }

      for (let w = 0; w < slot.waveRings.length; w += 1) {
        const wr = slot.waveRings[w];
        const travel = ((payload.animTime * 2.8 + w * 0.2) % 1);
        wr.position.set(travel * lenW, 0, 0);
        const rPulse = widW * (1.28 + (1 - travel) * 0.56) * fadeEnvelope;
        wr.scale.set(1, rPulse, rPulse);
        wr.rotation.x = payload.animTime * 9.5 + w;
      }
    }
    for (let i = beamCount; i < this.playerBeamPool.length; i += 1) {
      this.playerBeamPool[i].group.visible = false;
    }

    // 6c. Pooled 3D Articulated Shadow Clones (Kage Bunshin / Shadow Monarch / Asura)
    const clones = payload.playerClones || [];
    const cloneCount = Math.min(clones.length, this.playerClonePool.length);
    for (let i = 0; i < cloneCount; i += 1) {
      const cl = clones[i];
      const slot = this.playerClonePool[i];
      const lifeRatio = Math.max(0.05, Math.min(1, cl.life / Math.max(0.1, cl.maxLife)));
      slot.group.visible = true;
      slot.group.position.set(this.toWorldX(cl.x), 0, this.toWorldZ(cl.y));
      slot.group.rotation.y = Math.PI * 0.5 - cl.angle;
      const bounce = Math.abs(Math.sin(payload.animTime * 9.5 + cl.variantSeed)) * 0.14;
      slot.bodyGroup.position.y = bounce;
      slot.bodyGroup.scale.setScalar(0.86 + (cl.strikeDone ? 0.16 : 0));
      slot.headMat.color.set(cl.color || '#38BDF8');
      slot.headMat.emissive.set(cl.color || '#0EA5E9');
      slot.headMat.opacity = Math.min(0.92, lifeRatio * 1.45);
      slot.auraMat.color.set(cl.color || '#E0F2FE');
      slot.auraMat.opacity = Math.min(0.85, lifeRatio * 1.2);
      slot.auraRing.rotation.z = payload.animTime * 4 + i;
      slot.armR.rotation.x = cl.strikeDone ? 1.85 : 0.9 + Math.sin(payload.animTime * 10.5) * 0.45;
      slot.bladeMesh.visible = cl.variantSeed % 3 !== 2;
    }
    for (let i = cloneCount; i < this.playerClonePool.length; i += 1) {
      this.playerClonePool[i].group.visible = false;
    }

    // 6d. Pooled 3D Domain / Dragon Helix / Orbiting Petals Auras
    const auras = payload.techAuras || [];
    const auraCount = Math.min(auras.length, this.techAuraPool.length);
    for (let i = 0; i < auraCount; i += 1) {
      const au = auras[i];
      const slot = this.techAuraPool[i];
      const ratio = Math.max(0, Math.min(1, au.life / Math.max(0.1, au.maxLife)));
      const radW = Math.max(0.8, au.radius * WORLD_SCALE);
      slot.group.visible = true;
      slot.group.position.set(this.toWorldX(au.x), 0, this.toWorldZ(au.y));
      slot.ringMat.color.set(au.color || '#EF4444');
      slot.ringMat.opacity = Math.min(0.85, ratio * 1.4);
      slot.wallMat.color.set(au.color || '#7C3AED');
      slot.wallMat.opacity = Math.min(0.28, ratio * 0.5);
      slot.accentMat.color.set(au.coreColor || '#FDE047');
      slot.accentMat.opacity = Math.min(0.9, ratio * 1.35);

      slot.groundRing.scale.set(radW, radW, 1);
      slot.groundRing.rotation.z = payload.animTime * 2.4;

      const isDomain = au.visualPattern === 'void_domain_collapse';
      const isDragon = au.visualPattern === 'dragon_helix_surge';
      const isPetals = au.visualPattern === 'petal_storm_orbit';

      slot.wallCyl.visible = isDomain;
      if (isDomain) {
        slot.wallCyl.scale.set(radW, 0.7 + (1 - ratio) * 0.5, radW);
      }
      slot.helixRing.visible = isDragon;
      if (isDragon) {
        slot.helixRing.scale.set(radW * 0.65, radW * 0.65, 1);
        slot.helixRing.position.y = 0.55 + (1 - ratio) * 1.4;
        slot.helixRing.rotation.set(payload.animTime * 7, payload.animTime * 5, payload.animTime * 4);
      }
      slot.petalGroup.visible = isPetals;
      if (isPetals) {
        slot.petalGroup.scale.setScalar(radW * 0.72);
        slot.petalGroup.rotation.y = payload.animTime * 6.5;
      }
    }
    for (let i = auraCount; i < this.techAuraPool.length; i += 1) {
      this.techAuraPool[i].group.visible = false;
    }

    // 6e. Pooled 3D Distinct Technique Impact Bursts
    const impacts = payload.techImpacts || [];
    const impCount = Math.min(impacts.length, this.techImpactPool.length);
    for (let i = 0; i < impCount; i += 1) {
      const imp = impacts[i];
      const slot = this.techImpactPool[i];
      const rem = Math.max(0, Math.min(1, imp.life / Math.max(0.08, imp.maxLife)));
      const prog = 1 - rem;
      const radW = Math.max(0.6, imp.radius * WORLD_SCALE);
      slot.group.visible = true;
      slot.group.position.set(this.toWorldX(imp.x), 0, this.toWorldZ(imp.y));
      slot.group.rotation.y = -imp.angle;

      slot.ringMat.color.set(imp.color || '#38BDF8');
      slot.ringMat.opacity = rem * (this.isPvpDuel ? 0.82 : 0.9);
      const outerEase = 1 - Math.pow(1 - prog, 2.4);
      const outerScale = radW * (0.48 + outerEase * 1.92);
      slot.outerRingMesh.scale.set(outerScale, outerScale, 1);
      slot.outerRingMat.color.set(imp.color || '#38BDF8');
      slot.outerRingMat.opacity = rem * rem * (this.isPvpDuel ? 0.56 : 0.72);
      slot.coreMat.color.set(this.isPvpDuel ? (imp.color || '#38BDF8') : (imp.coreColor || '#FFFFFF'));
      slot.coreMat.opacity = rem * (this.isPvpDuel ? 0.24 : 0.88);
      slot.accentMat.color.set(imp.color || '#FACC15');
      slot.accentMat.opacity = rem * (this.isPvpDuel ? 0.78 : 0.88);

      // Sharp star flare flash during the opening burst frames of each technique impact
      const flashRatio = prog < 0.42 ? 1 - prog / 0.42 : 0;
      slot.flashSprite.visible = flashRatio > 0.01;
      if (slot.flashSprite.visible) {
        const fs = Math.min(this.isPvpDuel ? 2.4 : 3.6, radW * (0.95 + (1 - flashRatio) * 1.35));
        slot.flashSprite.scale.setScalar(fs);
        slot.flashMat.color.set(imp.coreColor || '#FFFFFF');
        slot.flashMat.opacity = flashRatio * flashRatio * (this.isPvpDuel ? 0.62 : 0.88);
      }

      const expand = 0.55 + prog * 1.35;
      slot.ringMesh.scale.set(radW * expand, radW * expand, 1);

      if (prog < 0.28) {
        const sKey = `${Math.round(imp.x * 0.5)}_${Math.round(imp.y * 0.5)}_${imp.kind}_${imp.maxLife.toFixed(2)}`;
        if (!this.spawnedKiShockKeys.has(sKey)) {
          this.spawnedKiShockKeys.add(sKey);
          if (this.spawnedKiShockKeys.size > 48) this.spawnedKiShockKeys.clear();
          this.triggerKiShock(
            this.toWorldX(imp.x),
            this.toWorldZ(imp.y),
            imp.color || '#38BDF8',
            Math.min(1.9, Math.max(0.75, radW * 0.92)),
            imp.radius >= 34 ? 0.36 : 0.26
          );
        }
        if (imp.isClash) {
          const cbKey = `cb_${Math.round(imp.x * 0.5)}_${Math.round(imp.y * 0.5)}_${imp.maxLife.toFixed(2)}`;
          if (!this.spawnedClashKeys.has(cbKey)) {
            this.spawnedClashKeys.add(cbKey);
            if (this.spawnedClashKeys.size > 32) this.spawnedClashKeys.clear();
            this.triggerClashBurst(
              this.toWorldX(imp.x),
              this.toWorldZ(imp.y),
              imp.color || '#38BDF8',
              imp.secondaryColor || '#F97316',
              Math.min(1.75, Math.max(0.88, radW * 0.95)),
              imp.radius >= 46 ? 0.62 : 0.52,
              true
            );
          }
        }
      }

      const showCross = imp.kind === 'slash_cross' || imp.kind === 'lightning_arc';
      slot.crossA.visible = showCross;
      slot.crossB.visible = showCross;
      if (showCross) {
        const cs = radW * (0.7 + prog * 0.85);
        slot.crossA.scale.set(cs, cs, cs);
        slot.crossB.scale.set(cs, cs, cs);
        slot.crossA.rotation.z = imp.kind === 'lightning_arc' ? 0.35 + prog * 2 : 0.72;
        slot.crossB.rotation.z = imp.kind === 'lightning_arc' ? -0.35 - prog * 2 : -0.72;
      }

      const showPillar = imp.kind === 'flame_pillar' || imp.kind === 'dragon_flare';
      slot.pillarMesh.visible = showPillar;
      if (showPillar) {
        slot.pillarMesh.scale.set(radW * 0.7, 0.7 + prog * 1.4, radW * 0.7);
      }

      const showPoof = imp.kind === 'clone_poof' || imp.kind === 'petal_scatter' || imp.kind === 'frost_shatter';
      for (let k = 0; k < slot.poofOrbs.length; k += 1) {
        slot.poofOrbs[k].visible = showPoof;
        if (showPoof) {
          const a = (Math.PI * 2 * k) / slot.poofOrbs.length + prog * 2.2;
          const dist = radW * (0.25 + prog * 0.9);
          slot.poofOrbs[k].position.set(Math.cos(a) * dist, 0.45 + Math.sin(prog * Math.PI) * 0.5, Math.sin(a) * dist);
          slot.poofOrbs[k].scale.setScalar(Math.max(0.2, 1.15 - prog * 0.8));
        }
      }

      const showDome =
        imp.kind === 'kamehameha_flare' ||
        imp.kind === 'black_void' ||
        imp.kind === 'shock_dome' ||
        imp.kind === 'dragon_flare';
      slot.domeMesh.visible = showDome;
      if (showDome) {
        const rawDome =
          imp.kind === 'black_void'
            ? radW * (1.2 - prog * 0.85)
            : radW * (0.55 + prog * 1.25);
        const domeScale = this.isPvpDuel
          ? Math.min(0.95, rawDome * 0.62)
          : rawDome;
        slot.domeMesh.scale.setScalar(Math.max(0.15, domeScale));
        if (this.isPvpDuel) {
          slot.coreMat.color.set(imp.color || '#38BDF8');
          slot.coreMat.opacity = rem * 0.24;
        }
      }
      if (
        this.isPvpDuel &&
        this.craterPool.length > 0 &&
        imp.radius >= 32 &&
        (imp.kind === 'kamehameha_flare' ||
          imp.kind === 'flame_pillar' ||
          imp.kind === 'dragon_flare' ||
          imp.kind === 'black_void' ||
          imp.kind === 'lightning_arc')
      ) {
        const cKey = `${Math.round(imp.x)}_${Math.round(imp.y)}_${imp.maxLife.toFixed(2)}`;
        if (!this.stampedImpactKeys.has(cKey)) {
          this.stampedImpactKeys.add(cKey);
          if (this.stampedImpactKeys.size > 40) this.stampedImpactKeys.clear();
          const cm = this.craterPool[this.craterCursor];
          this.craterCursor = (this.craterCursor + 1) % this.craterPool.length;
          cm.position.set(this.toWorldX(imp.x), 0.015 + this.craterCursor * 0.0005, this.toWorldZ(imp.y));
          cm.rotation.z = (imp.x + imp.y) * 0.13;
          const cScale = Math.min(1.65, Math.max(0.85, radW * 0.85));
          cm.scale.set(cScale, cScale, 1);
          cm.visible = true;
        }
      }
    }
    for (let i = impCount; i < this.techImpactPool.length; i += 1) {
      this.techImpactPool[i].group.visible = false;
    }

    // 7. Pooled multi-layered 3D Ki Particles (core + directional spark streaks + dynamic star flares)
    const ptCount = Math.min(payload.particles.length, this.particlePool.length);
    for (let i = 0; i < ptCount; i += 1) {
      const pt = payload.particles[i];
      const slot = this.particlePool[i];
      const wx = this.toWorldX(pt.x);
      const wz = this.toWorldZ(pt.y);
      const lifeRatio = Math.max(0, Math.min(1, pt.life / Math.max(0.05, pt.maxLife)));
      const age = 1 - lifeRatio;

      slot.group.visible = true;
      const baseY = this.isPvpDuel ? 0.38 : 0.56;
      const arcLift = Math.sin(age * Math.PI) * (this.isPvpDuel ? 0.34 : 0.48) + ((i % 3) * 0.11);
      const shimmer = 0.82 + Math.sin(payload.animTime * 36 + i * 2.17) * 0.18;
      slot.group.position.set(wx, baseY + arcLift, wz);

      // Compute directional spark trail from previous frame position (zero GC)
      let vx = 0;
      let vz = 0;
      if (slot.hasPrev) {
        vx = wx - slot.prevWX;
        vz = wz - slot.prevWZ;
      }
      const speedSq = vx * vx + vz * vz;
      const hasMotion = slot.hasPrev && speedSq > 0.00018 && speedSq < 2.5;
      slot.prevWX = wx;
      slot.prevWZ = wz;
      slot.hasPrev = true;

      const rawS = Math.max(0.08, pt.radius * WORLD_SCALE * 1.22);
      const s = (this.isPvpDuel ? Math.min(0.32, rawS * 0.48) : Math.min(0.55, rawS)) * (0.55 + lifeRatio * 0.65);

      slot.coreMesh.scale.setScalar(s * shimmer);
      slot.coreMat.color.set(lifeRatio > 0.62 ? '#FFFFFF' : pt.color);
      slot.coreMat.opacity = lifeRatio * (this.isPvpDuel ? 0.62 : 0.92);

      slot.streakMesh.visible = hasMotion;
      if (hasMotion) {
        const speed = Math.sqrt(speedSq);
        slot.group.rotation.y = Math.atan2(vx, vz);
        const stretch = Math.min(4.2, 1.3 + speed * 9.5);
        slot.streakMesh.scale.set(s * 0.85, s * 0.85, s * stretch);
        slot.streakMat.color.set(pt.color);
        slot.streakMat.opacity = lifeRatio * (this.isPvpDuel ? 0.52 : 0.82);
      }

      // Dynamic star flash flare on fresh/high-energy Ki sparks (non-whiteout capped in PvP)
      const flareEnv = lifeRatio > 0.45 ? (lifeRatio - 0.45) / 0.55 : lifeRatio * 0.28;
      slot.flareSprite.visible = flareEnv > 0.06;
      if (slot.flareSprite.visible) {
        const fScale = s * (this.isPvpDuel ? 3.2 : 3.9) * (0.7 + shimmer * 0.45);
        slot.flareSprite.scale.setScalar(fScale);
        slot.flareMat.color.set(pt.color);
        slot.flareMat.opacity = Math.min(this.isPvpDuel ? 0.48 : 0.78, flareEnv * (0.65 + (i % 2) * 0.25));
      }
    }
    for (let i = ptCount; i < this.particlePool.length; i += 1) {
      this.particlePool[i].group.visible = false;
      this.particlePool[i].hasPrev = false;
    }

    // 7a-ki. Pooled Dynamic Ki Shockwave & Star Flash Bursts
    for (let i = 0; i < this.kiShockPool.length; i += 1) {
      const sw = this.kiShockPool[i];
      if (sw.life > 0) {
        sw.life = Math.max(0, sw.life - dt);
        const prog = 1 - sw.life / Math.max(0.08, sw.maxLife);
        const rem = 1 - prog;
        sw.group.visible = sw.life > 0.008;
        const innerEase = 1 - Math.pow(1 - prog, 2.2);
        const outerEase = 1 - Math.pow(1 - prog, 3.0);
        const bs = sw.baseScale;
        sw.innerRing.scale.setScalar(bs * (0.35 + innerEase * 1.45));
        sw.outerRing.scale.setScalar(bs * (0.28 + outerEase * 2.15));
        sw.innerMat.opacity = rem * (this.isPvpDuel ? 0.62 : 0.84);
        sw.outerMat.opacity = rem * rem * (this.isPvpDuel ? 0.48 : 0.72);
        const flashPop = prog < 0.36 ? 1 - prog / 0.36 : 0;
        sw.flashSprite.visible = flashPop > 0.01;
        if (sw.flashSprite.visible) {
          sw.flashSprite.scale.setScalar(bs * (1.25 + (1 - flashPop) * 1.45));
          sw.flashMat.opacity = flashPop * flashPop * (this.isPvpDuel ? 0.58 : 0.86);
        }
      } else {
        sw.group.visible = false;
      }
    }

    // 7a-clash. Pooled Procedural 3D Special-Attack Clash Shockwaves & Impact Shards
    for (let i = 0; i < this.clashBurstPool.length; i += 1) {
      const cb = this.clashBurstPool[i];
      if (cb.life > 0) {
        cb.life = Math.max(0, cb.life - dt);
        if (cb.life <= 0.008) {
          cb.group.visible = false;
        } else {
          const prog = 1 - cb.life / Math.max(0.1, cb.maxLife);
          const rem = 1 - prog;
          const bs = cb.baseScale;
          const easeFast = 1 - Math.pow(1 - prog, 2.7);
          const easeWide = 1 - Math.pow(1 - prog, 3.2);
          const capOp = this.isPvpDuel ? 0.68 : 0.88;

          cb.ringTiltA.scale.setScalar(bs * (0.32 + easeFast * 2.15));
          cb.ringTiltB.scale.setScalar(bs * (0.28 + easeWide * 2.48));
          cb.ringTiltA.rotation.z += dt * 4.2;
          cb.ringTiltB.rotation.z -= dt * 3.8;
          cb.ringGround.scale.setScalar(bs * (0.45 + easeWide * 3.1));
          cb.ringMatA.opacity = rem * capOp;
          cb.ringMatB.opacity = rem * rem * capOp;
          cb.ringMatGround.opacity = rem * rem * (this.isPvpDuel ? 0.54 : 0.76);

          const arcPop = prog < 0.55 ? 1 - prog / 0.55 : 0;
          cb.arcRing.visible = arcPop > 0.02;
          if (cb.arcRing.visible) {
            cb.arcRing.rotation.y += dt * 15;
            cb.arcRing.rotation.x += dt * 9;
            cb.arcRing.scale.setScalar(bs * (0.65 + prog * 2.4));
            cb.arcRingMat.opacity = arcPop * (this.isPvpDuel ? 0.62 : 0.85);
          }

          const flarePop = prog < 0.34 ? 1 - prog / 0.34 : 0;
          cb.flareSprite.visible = flarePop > 0.01;
          if (cb.flareSprite.visible) {
            cb.flareSprite.scale.setScalar(bs * (1.4 + (1 - flarePop) * 1.9));
            cb.flareMat.opacity = flarePop * flarePop * (this.isPvpDuel ? 0.56 : 0.86);
          }

          const shardFade = Math.max(0, rem * Math.min(1, rem * 1.45));
          cb.shardMatA.opacity = shardFade * capOp;
          cb.shardMatB.opacity = shardFade * capOp;
          cb.shardMatGold.opacity = shardFade * capOp;
          const drag = Math.exp(-3.1 * dt);
          for (let s = 0; s < cb.shards.length; s += 1) {
            const sh = cb.shards[s];
            sh.vx *= drag;
            sh.vz *= drag;
            sh.vy = sh.vy * Math.exp(-1.5 * dt) - 8.2 * dt;
            sh.mesh.position.x += sh.vx * dt;
            sh.mesh.position.y = Math.max(0.08, sh.mesh.position.y + sh.vy * dt);
            sh.mesh.position.z += sh.vz * dt;
            sh.mesh.rotation.x += sh.rx * dt;
            sh.mesh.rotation.y += sh.ry * dt;
            sh.mesh.rotation.z += sh.rz * dt;
            const streakStretch = 0.65 + rem * 1.15;
            sh.mesh.scale.set(
              sh.baseScale * (0.35 + rem * 0.65),
              sh.baseScale * (0.35 + rem * 0.65),
              sh.baseScale * streakStretch
            );
          }
          cb.group.visible = true;
        }
      }
    }

    // 7a-dust. Pooled cel-shaded anime dust puffs
    for (let i = 0; i < this.dustPuffPool.length; i += 1) {
      const p = this.dustPuffPool[i];
      if (p.life > 0) {
        p.life = Math.max(0, p.life - dt);
        if (p.life <= 0.008) {
          p.mesh.visible = false;
        } else {
          const prog = 1 - p.life / Math.max(0.1, p.maxLife);
          const drag = Math.exp(-3.4 * dt);
          p.vx *= drag;
          p.vz *= drag;
          p.vy = Math.max(0.12, p.vy * Math.exp(-2.2 * dt));
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y += p.vy * dt;
          p.mesh.position.z += p.vz * dt;
          const s = p.baseScale * (0.48 + Math.sin(prog * Math.PI * 0.72) * 0.88);
          p.mesh.scale.set(s * 1.18, s * 0.82, s * 1.18);
          p.mat.opacity = Math.max(0, (1 - prog * prog) * 0.8);
          p.mesh.visible = true;
        }
      }
    }

    // 7a-bis. Pooled 3D Boss & Elite Berries (bounce, bob, glow pulse & magnetic pull)
    const berryList = payload.berries || [];
    const berryCount = Math.min(berryList.length, this.berryPool.length);
    for (let i = 0; i < berryCount; i += 1) {
      const br = berryList[i];
      const slot = this.berryPool[i];
      slot.group.visible = true;
      slot.group.position.set(this.toWorldX(br.x), 0, this.toWorldZ(br.y));
      const bob = Math.sin(payload.animTime * 4.8 + br.id * 1.13) * 0.09;
      slot.fruitGroup.position.y = 0.34 + Math.max(0, br.z * WORLD_SCALE) + bob;
      slot.fruitGroup.rotation.y = payload.animTime * (br.magnetic ? 6.5 : 2.8) + br.id;
      const scl = Math.max(0.15, br.absorbedScale ?? (br.magnetic ? 1.14 : 1.0));
      slot.fruitGroup.scale.setScalar(scl);
      slot.bodyMat.color.set(br.color || '#FB7185');
      slot.bodyMat.emissive.set(br.glowColor || br.color || '#E11D48');
      slot.bodyMat.emissiveIntensity = br.magnetic
        ? 0.95
        : 0.48 + Math.sin(payload.animTime * 5.2 + i) * 0.16;
      slot.auraMat.color.set(br.glowColor || '#FDE047');
      slot.auraMat.opacity = br.magnetic ? 0.56 : 0.3 + Math.sin(payload.animTime * 4.4 + i) * 0.1;
      slot.ringMat.color.set(br.glowColor || '#FDE047');
      const ringScale = (0.85 + Math.sin(payload.animTime * 4 + i) * 0.14) * scl;
      slot.ringMesh.scale.set(ringScale, ringScale, 1);
      slot.ringMat.opacity = br.magnetic ? 0.92 : 0.62;
    }
    for (let i = berryCount; i < this.berryPool.length; i += 1) {
      this.berryPool[i].group.visible = false;
    }

    // 7b. Pooled 3D Enemy KO Shockwave Bursts (double ring + pillar + star flare flash)
    for (let i = 0; i < this.koBurstPool.length; i += 1) {
      const b = this.koBurstPool[i];
      if (b.life > 0) {
        b.life = Math.max(0, b.life - dt);
        const prog = 1 - b.life / Math.max(0.1, b.maxLife);
        const rem = 1 - prog;
        b.group.visible = b.life > 0.01;
        const ringExpand = 0.7 + prog * 2.2;
        const outerExpand = 0.55 + (1 - Math.pow(1 - prog, 2.6)) * 2.85;
        b.innerRing.scale.set(ringExpand, ringExpand, 1);
        b.outerRing.scale.set(outerExpand, outerExpand, 1);
        b.pillar.scale.set(1 - prog * 0.4, 0.7 + prog * 1.1, 1 - prog * 0.4);
        b.ringMat.opacity = Math.max(0, rem * 0.85);
        b.outerRingMat.opacity = Math.max(0, rem * rem * (this.isPvpDuel ? 0.58 : 0.78));
        b.pillarMat.opacity = Math.max(0, rem * (this.isPvpDuel ? 0.38 : 0.58));
        const fp = prog < 0.42 ? 1 - prog / 0.42 : 0;
        b.flashSprite.visible = fp > 0.01;
        if (b.flashSprite.visible) {
          b.flashSprite.scale.setScalar(1.4 + (1 - fp) * 1.9);
          b.flashMat.opacity = fp * fp * (this.isPvpDuel ? 0.64 : 0.9);
        }
      } else {
        b.group.visible = false;
      }
    }

    // 7c. Pooled 3D Terrain Contact VFX (water splash/ripple, quicksand vortex, lava sparks, shock arcs)
    for (let i = 0; i < this.terrainContactPool.length; i += 1) {
      const tc = this.terrainContactPool[i];
      if (tc.life > 0) {
        tc.life = Math.max(0, tc.life - dt);
        const prog = 1 - tc.life / Math.max(0.1, tc.maxLife);
        tc.group.visible = tc.life > 0.01;
        const rScale = 0.55 + prog * 1.65;
        tc.ring.scale.set(rScale, rScale, 1);
        tc.ringMat.opacity = Math.max(0, (1 - prog) * 0.78);
        tc.dropMat.opacity = Math.max(0, (1 - prog) * 0.9);
        const arcH = Math.sin(prog * Math.PI) * 0.68 * tc.riseScale;
        const spread = 0.24 + prog * 0.85;
        for (let d = 0; d < tc.droplets.length; d += 1) {
          const ang = d * 1.57 + prog * 2.4;
          tc.droplets[d].position.set(
            Math.cos(ang) * spread,
            0.12 + arcH,
            Math.sin(ang) * spread
          );
          tc.droplets[d].scale.setScalar(Math.max(0.25, 1 - prog * 0.6));
        }
      } else {
        tc.group.visible = false;
      }
    }

    // 7d. Pooled 3D Ice Frost Skid Trails
    for (let i = 0; i < this.iceTrailPool.length; i += 1) {
      const slot = this.iceTrailPool[i];
      if (slot.life > 0) {
        slot.life = Math.max(0, slot.life - dt);
        const ratio = slot.life / Math.max(0.1, slot.maxLife);
        slot.group.visible = slot.life > 0.01;
        slot.plateMat.opacity = ratio * 0.72;
        slot.sparkMat.opacity = ratio * 0.88;
        const s = 0.9 + (1 - ratio) * 0.35;
        slot.group.scale.set(s, ratio * 0.9 + 0.1, s);
      } else {
        slot.group.visible = false;
      }
    }

    // 7e. Pooled 3D Explosive Rock Shatter Shards
    for (let i = 0; i < this.rockShatterPool.length; i += 1) {
      const slot = this.rockShatterPool[i];
      if (slot.life > 0) {
        slot.life = Math.max(0, slot.life - dt);
        const prog = 1 - slot.life / Math.max(0.1, slot.maxLife);
        slot.group.visible = slot.life > 0.01;
        slot.chunkMat.opacity = Math.max(0, 1 - Math.pow(prog, 1.5));
        slot.dustMat.opacity = Math.max(0, (1 - prog) * 0.68);
        const ringS = 0.8 + prog * 3.4;
        slot.dustRing.scale.set(ringS, ringS, 1);
        for (let k = 0; k < slot.chunks.length; k += 1) {
          const ch = slot.chunks[k];
          ch.vy -= 14.5 * dt;
          ch.mesh.position.x += ch.vx * dt;
          ch.mesh.position.y += ch.vy * dt;
          ch.mesh.position.z += ch.vz * dt;
          if (ch.mesh.position.y < 0.12) {
            ch.mesh.position.y = 0.12;
            ch.vy = Math.abs(ch.vy) * 0.36;
            ch.vx *= 0.72;
            ch.vz *= 0.72;
          }
          ch.mesh.rotation.x += ch.rx * dt;
          ch.mesh.rotation.y += ch.ry * dt;
        }
      } else {
        slot.group.visible = false;
      }
    }

    // 8. Projected Floating Damage Numbers (prioritize player damage floats so they are never evicted)
    const flLayer = payload.hudOverlay.floatLayer;
    if (flLayer) {
      const children = flLayer.children;
      const orderedFloats: SyncFloatInput[] = [];
      for (let i = 0; i < payload.floats.length; i += 1) {
        const fl = payload.floats[i];
        if (fl.isPlayerDamage || fl.text.startsWith('-')) orderedFloats.push(fl);
      }
      for (let i = 0; i < payload.floats.length && orderedFloats.length < children.length; i += 1) {
        const fl = payload.floats[i];
        if (!fl.isPlayerDamage && !fl.text.startsWith('-')) orderedFloats.push(fl);
      }
      const fCount = Math.min(orderedFloats.length, children.length);
      for (let i = 0; i < fCount; i += 1) {
        const fl = orderedFloats[i];
        const el = children[i] as HTMLElement;
        const isPlDmg = Boolean(fl.isPlayerDamage) || fl.text.startsWith('-');
        const isCrit = !isPlDmg && (fl.text.includes('CRIT') || fl.text.includes('💥'));
        const scr = this.projectToScreen(
          this.toWorldX(fl.x) + ((i % 3) - 1) * 0.24,
          isPlDmg ? 1.88 : 1.54,
          this.toWorldZ(fl.y)
        );
        if (scr.visible) {
          el.style.display = 'block';
          if (el.textContent !== fl.text) el.textContent = fl.text;
          el.style.color = isPlDmg ? '#FF4D4F' : fl.color;
          el.style.fontSize = isPlDmg ? '16px' : isCrit ? '13.5px' : '12px';
          el.style.fontWeight = '900';
          el.style.zIndex = isPlDmg ? '5' : isCrit ? '3' : '1';
          el.style.textShadow = isPlDmg
            ? '0 2px 4px #000000, 0 -1px 3px #000000, 1.5px 0 3px #000000, -1.5px 0 3px #000000'
            : '0 1px 2px #020617, 0 -1px 2px #020617, 1px 0 2px #020617, -1px 0 2px #020617';
          const popScale =
            isPlDmg && fl.life > 0.65
              ? 1.34
              : isPlDmg
              ? 1.08
              : isCrit && fl.life > 0.6
              ? 1.18
              : 1.0;
          el.style.opacity = String(Math.min(1, fl.life * 2.2).toFixed(2));
          el.style.transform = `translate3d(${scr.x.toFixed(1)}px, ${scr.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${popScale})`;
        } else {
          el.style.display = 'none';
        }
      }
      for (let i = fCount; i < children.length; i += 1) {
        (children[i] as HTMLElement).style.display = 'none';
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  public getActiveDyingCount(): number {
    return this.dyingEnemyRigs.size + this.dyingPetRigs.size;
  }

  public getCanvas(): HTMLCanvasElement | null {
    return this.renderer?.domElement ?? null;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.resetDynamicPools();

    disposeSemiChibiGroup3D(this.scene);

    this.combatAtmosphere?.dispose();
    this.combatAtmosphere = null;

    if (this.playerRig) {
      disposeSemiChibiGroup3D(this.playerRig.root);
      this.playerRig = null;
    }
    if (this.playerStandee) {
      this.playerStandee.dispose();
      this.playerStandee = null;
    }
    for (const s of this.oppStandees.values()) {
      s.dispose();
    }
    this.oppStandees.clear();
    for (const cm of this.craterPool) {
      (cm.material as THREE.Material).dispose();
    }
    if (this.craterPool.length > 0) {
      this.craterPool[0].geometry.dispose();
      this.craterPool = [];
    }
    if (this.petRig) {
      disposeSemiChibiGroup3D(this.petRig.root);
      this.petRig = null;
    }
    for (const rig of this.enemyRigs.values()) {
      disposeSemiChibiGroup3D(rig.root);
    }
    this.enemyRigs.clear();
    this.enemyRoleMap.clear();
    this.enemyIdentityMap.clear();
    for (const d of this.dyingEnemyRigs.values()) {
      disposeSemiChibiGroup3D(d.rig.root);
    }
    this.dyingEnemyRigs.clear();
    for (const entry of this.enemyPetRigs.values()) {
      disposeSemiChibiGroup3D(entry.rig.root);
    }
    this.enemyPetRigs.clear();
    for (const d of this.dyingPetRigs.values()) {
      disposeSemiChibiGroup3D(d.rig.root);
    }
    this.dyingPetRigs.clear();

    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }

    if (this.reducedMotionMql && typeof this.reducedMotionMql.removeEventListener === 'function') {
      this.reducedMotionMql.removeEventListener('change', this.handleReducedMotionChange);
    }
    this.reducedMotionMql = null;
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.mountEl) {
      this.mountEl.removeChild(this.renderer.domElement);
    }
  }
}
