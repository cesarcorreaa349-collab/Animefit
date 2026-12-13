import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { MiniPetDef } from '../data/petsCatalog';
import type {
  ArenaBiomeTheme,
  ArenaObstacle,
  ChibiVisualProfile,
  EnemyTelegraphPattern,
  ProjectileVisualStyle,
} from '../data/roomVisualCatalog';
import type { AnimeAccessoryDef } from '../types/animefit';
import {
  applyRigExpression3D,
  buildChibiRig3D,
  buildPetRig3D,
  createSculptedAnimeHeadGeo,
  disposeGroup3D,
  getAuraRingTexture,
  getSoftShadowTexture,
  type ChibiRig3D,
  type FighterRoleKind,
  type PetRig3D,
} from './chibiBuilder3D';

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
  punishWindow?: boolean;
  frozen?: boolean;
  staggerTimer?: number;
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
  };
  pet: {
    x: number;
    y: number;
    angle: number;
    castFlashTimer: number;
    shockwaveTimer: number;
    shockwaveX: number;
    shockwaveY: number;
  } | null;
  enemies: SyncEnemyInput[];
  projectiles: SyncProjectileInput[];
  meteorStrikes: SyncHazardInput[];
  particles: SyncParticleInput[];
  floats: SyncFloatInput[];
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
  obstaclesState?: Array<{ id: string; hpPct: number; destroyed: boolean }>;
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
    flankIndicators?: [HTMLDivElement | null, HTMLDivElement | null];
  };
}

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
  playerMeta: {
    charId: string;
    stageIndex: number;
    profile: ChibiVisualProfile;
    equippedAccessories: AnimeAccessoryDef[];
  };
  equippedPet: MiniPetDef | null;
  onWebGlFallback?: () => void;
}

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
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

function buildFlagstoneFloorTexture(theme: ArenaBiomeTheme): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Solid deep mortar base so semi-transparent tileCrack never leaves transparent gaps
    ctx.fillStyle = '#0B1120';
    ctx.fillRect(0, 0, 512, 512);
    if (theme.tileCrack) {
      ctx.fillStyle = theme.tileCrack;
      ctx.fillRect(0, 0, 512, 512);
    }

    const rows = 4;
    const cols = 4;
    const cw = 512 / cols;
    const ch = 512 / rows;

    const drawRoundedStone = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number,
      seed: number
    ) => {
      const parity = seed % 2 === 0;
      const baseColor = seed % 3 === 0 ? theme.floorBase : theme.floorAlt;
      const stoneHighlight = shiftHexColor(baseColor, 18, 18, 14);
      const stoneEdge = shiftHexColor(theme.floorAlt, -10, -10, -10);

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.clip();

      // Soft sculpted natural courtyard stone glaze gradient
      const tileGrad = ctx.createRadialGradient(
        x + w * 0.38,
        y + h * 0.34,
        w * 0.08,
        x + w * 0.5,
        y + h * 0.5,
        w * 0.78
      );
      tileGrad.addColorStop(0, parity ? stoneHighlight : baseColor);
      tileGrad.addColorStop(0.68, baseColor);
      tileGrad.addColorStop(1, stoneEdge);
      ctx.fillStyle = tileGrad;
      ctx.fillRect(x, y, w, h);

      // Soft warm top-left bevel catchlight & ambient lower edge shade
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, w - 4, h - 4, Math.max(4, r - 2));
      ctx.stroke();

      ctx.strokeStyle = 'rgba(2,6,23,0.48)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(x + 1, y + 3, w - 1, h - 1, r);
      ctx.stroke();

      // Organic weathered stone mineral flecks
      for (let k = 0; k < 5; k += 1) {
        const sx = x + ((seed * 31 + k * 47) % Math.max(12, Math.round(w - 18)));
        const sy = y + ((seed * 23 + k * 59) % Math.max(12, Math.round(h - 18)));
        const sr = 2.5 + ((seed + k) % 4) * 1.4;
        ctx.fillStyle = k % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(2,6,23,0.14)';
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Organic curved hairline stone fissure
      if (seed % 2 === 0) {
        ctx.strokeStyle = 'rgba(2,6,23,0.34)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.2, y + h * 0.22);
        ctx.quadraticCurveTo(
          x + w * 0.48,
          y + h * 0.42,
          x + w * 0.72,
          y + h * 0.76
        );
        ctx.stroke();
      }

      // Subtle biome moss / rune patina near corners
      if (seed % 4 === 1) {
        ctx.fillStyle = theme.accentColor;
        ctx.globalAlpha = 0.14;
        ctx.beginPath();
        ctx.arc(x + w * 0.5, y + h * 0.5, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    };

    // Staggered ashlar courtyard paving (wraps seamlessly across 512px tile boundary)
    for (let r = 0; r < rows; r += 1) {
      const rowOffset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c += 1) {
        const seed = Math.abs(r * 17 + c * 31 + 7);
        const gap = 5;
        const x = c * cw + rowOffset + gap;
        const y = r * ch + gap;
        const w = cw - gap * 2;
        const h = ch - gap * 2;
        drawRoundedStone(x, y, w, h, 18, seed);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.4, 3.65);
  return tex;
}

function buildFloorBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#101010';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 4;
    const cols = 4;
    const cw = 512 / cols;
    const ch = 512 / rows;

    for (let r = 0; r < rows; r += 1) {
      const rowOffset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c += 1) {
        const gap = 5;
        const x = c * cw + rowOffset + gap;
        const y = r * ch + gap;
        const w = cw - gap * 2;
        const h = ch - gap * 2;

        const g = ctx.createRadialGradient(
          x + w * 0.48,
          y + h * 0.46,
          w * 0.12,
          x + w * 0.5,
          y + h * 0.5,
          w * 0.72
        );
        g.addColorStop(0, '#F7F7F7');
        g.addColorStop(0.72, '#CCCCCC');
        g.addColorStop(1, '#585858');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 18);
        ctx.fill();
      }
    }

    // Subtle chiseled stone micro-grain
    for (let i = 0; i < 420; i += 1) {
      const gx = (i * 73) % 512;
      const gy = (i * 137) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(gx, gy, 3, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.4, 3.65);
  return tex;
}

function buildMasonryBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#242424';
    ctx.fillRect(0, 0, 256, 256);

    const rows = 4;
    const cols = 3;
    const bw = 256 / cols;
    const bh = 256 / rows;

    for (let r = 0; r < rows; r += 1) {
      const offset = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c += 1) {
        const bx = c * bw + offset + 3;
        const by = r * bh + 3;
        const w = bw - 6;
        const h = bh - 6;
        const grad = ctx.createLinearGradient(bx, by, bx, by + h);
        grad.addColorStop(0, '#E8E8E8');
        grad.addColorStop(0.5, '#C0C0C0');
        grad.addColorStop(1, '#7A7A7A');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(bx, by, w, h, 8);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.0, 1.5);
  return tex;
}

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
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position;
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

function buildEmblemDecalTexture(
  emblemType: ArenaBiomeTheme['emblemType'],
  color: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    ctx.strokeStyle = color;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.28;

    if (emblemType === 'leaf') {
      ctx.beginPath();
      ctx.arc(128, 128, 56, 0.2, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(128, 128, 28, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(165, 165);
      ctx.lineTo(212, 206);
      ctx.stroke();
    } else if (emblemType === 'capsule_z') {
      ctx.beginPath();
      ctx.arc(128, 128, 86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(78, 82);
      ctx.lineTo(178, 82);
      ctx.lineTo(78, 174);
      ctx.lineTo(178, 174);
      ctx.stroke();
    } else if (emblemType === 'pirate_marine') {
      ctx.beginPath();
      ctx.arc(128, 118, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(64, 64);
      ctx.lineTo(192, 192);
      ctx.moveTo(192, 64);
      ctx.lineTo(64, 192);
      ctx.stroke();
    } else if (emblemType === 'demon_ward') {
      ctx.beginPath();
      ctx.moveTo(128, 36);
      ctx.lineTo(220, 128);
      ctx.lineTo(128, 220);
      ctx.lineTo(36, 128);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(128, 128, 32, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(128, 116, 52, Math.PI, 0);
      ctx.lineTo(128, 186);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(128, 186);
      ctx.lineTo(128, 226);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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

  private playerRig: ChibiRig3D | null = null;
  private petRig: PetRig3D | null = null;
  private enemyRigs = new Map<number, ChibiRig3D>();
  private dyingEnemyRigs = new Map<
    number,
    { rig: ChibiRig3D; life: number; maxLife: number }
  >();
  private enemyPetRigs = new Map<
    number,
    {
      rig: PetRig3D;
      petId: string;
      role?: 'harasser' | 'support' | 'flanker';
      roleRing: THREE.Mesh;
      roleMat: THREE.MeshBasicMaterial;
      roleParts: THREE.Group;
      baseScale: number;
    }
  >();
  private dyingPetRigs = new Map<
    number,
    { rig: PetRig3D; life: number; maxLife: number; baseScale: number }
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

  // Camera framing & key-moment kinetic focus timers
  private camDist = 34;
  private camCenterZ = 0.45;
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
      hitShakeTimer: number;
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

  // Target reticle
  private reticleMesh: THREE.Mesh;

  // Pooled 3D VFX meshes (zero GC)
  private projectilePool: Array<{
    group: THREE.Group;
    core: THREE.Mesh;
    glow: THREE.Mesh;
    tail: THREE.Mesh;
    ring: THREE.Mesh;
    slash: THREE.Mesh;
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
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
  }> = [];
  private dashTrailTimer = 0;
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
    pillarMat: THREE.MeshBasicMaterial;
    life: number;
    maxLife: number;
  }> = [];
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

  private lastPlayerWX = 0;
  private lastPlayerWZ = 0;
  private lastPlayerYaw = Math.PI * 0.5;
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
    this.camCenterZ =
      ((config.wallTop + config.arenaH - config.wallPad) * 0.5 -
        config.arenaH * 0.5) *
      WORLD_SCALE;

    this.isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
        preserveDrawingBuffer: true,
      });
    } catch {
      config.onWebGlFallback?.();
      throw new Error('WebGL unavailable');
    }

    this.renderer = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    this.mountEl.appendChild(renderer.domElement);

    renderer.domElement.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();
    });

    this.scene = new THREE.Scene();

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

    // Calibrated cel-shaded anime diorama lighting: rich skin saturation + warm peach/slate bounce without washout
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.42);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xeef6ff, 0x7c6f64, 0.56);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff7e6, 1.14);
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

    this.rimLight = new THREE.DirectionalLight(0xbae6fd, 0.86);
    this.rimLight.position.set(-12, 11, -16);
    this.scene.add(this.rimLight);

    this.fillLight = new THREE.DirectionalLight(0xfff7ed, 0.62);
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

    // Target lock reticle
    const retMat = new THREE.MeshBasicMaterial({
      map: getAuraRingTexture(),
      color: '#FACC15',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.reticleMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), retMat);
    this.reticleMesh.rotation.x = -Math.PI / 2;
    this.reticleMesh.position.y = 0.06;
    this.reticleMesh.visible = false;
    this.vfxGroup.add(this.reticleMesh);

    this.initPools();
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

  private initPools(): void {
    const sphereGeo = new THREE.SphereGeometry(1, 16, 12);
    const tailWakeGeo = new THREE.ConeGeometry(0.68, 2.8, 12);
    tailWakeGeo.rotateX(-Math.PI / 2);
    const orbRingGeo = new THREE.TorusGeometry(1.38, 0.14, 8, 22);
    const crescentGeo = new THREE.TorusGeometry(1.05, 0.24, 8, 18, Math.PI * 1.15);
    crescentGeo.rotateX(Math.PI / 2);
    crescentGeo.rotateY(-Math.PI * 0.575);
    const ringGeo = new THREE.RingGeometry(0.75, 1, 28);
    const planeGeo = new THREE.PlaneGeometry(1, 1);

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
      const core = new THREE.Mesh(sphereGeo, coreMat);
      const glow = new THREE.Mesh(sphereGeo, glowMat);
      glow.scale.setScalar(1.82);
      const tail = new THREE.Mesh(tailWakeGeo, tailMat);
      tail.position.z = -1.35;
      const ring = new THREE.Mesh(orbRingGeo, glowMat);
      ring.visible = false;
      const slash = new THREE.Mesh(crescentGeo, glowMat);
      slash.visible = false;
      group.add(tail, glow, core, ring, slash);
      group.visible = false;
      this.vfxGroup.add(group);
      this.projectilePool.push({ group, core, glow, tail, ring, slash, coreMat, glowMat, tailMat });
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

    const laneGeo = new THREE.PlaneGeometry(1, 1);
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

    const beamCoreGeo = new THREE.CylinderGeometry(0.14, 0.14, 1, 12);
    beamCoreGeo.rotateZ(-Math.PI / 2);
    beamCoreGeo.translate(0.5, 0, 0);
    const beamGlowGeo = new THREE.CylinderGeometry(0.32, 0.32, 1, 12);
    beamGlowGeo.rotateZ(-Math.PI / 2);
    beamGlowGeo.translate(0.5, 0, 0);
    const beamSheathGeo = new THREE.CylinderGeometry(0.52, 0.52, 1, 12);
    beamSheathGeo.rotateZ(-Math.PI / 2);
    beamSheathGeo.translate(0.5, 0, 0);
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

    for (let i = 0; i < 84; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#FACC15',
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(sphereGeo, mat);
      mesh.visible = false;
      this.vfxGroup.add(mesh);
      this.particlePool.push({ mesh, mat });
    }

    // Pooled 3D Dash Afterimage & Motion Streak Trail (zero GC, sculpted anime silhouette)
    const ghostHeadGeo = createSculptedAnimeHeadGeo();
    const ghostBodyGeo = new THREE.CapsuleGeometry(0.24, 0.28, 6, 10);
    const ghostRingGeo = new THREE.RingGeometry(0.52, 0.82, 22);
    const dashStreakGeo = new THREE.ConeGeometry(0.46, 1.9, 12);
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
    const meteorTailGeo = new THREE.ConeGeometry(0.48, 1.8, 12, 1, true);
    const meteorDiscGeo = new THREE.CircleGeometry(1, 28);
    const meteorRingGeo = new THREE.RingGeometry(0.86, 1.0, 32);
    const meteorClosingGeo = new THREE.RingGeometry(0.84, 0.99, 32);
    const meteorBullseyeGeo = new THREE.RingGeometry(0.24, 0.36, 24);
    const crossGeo = new THREE.PlaneGeometry(1.78, 0.075);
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
    const koRingGeo = new THREE.RingGeometry(0.45, 0.92, 26);
    const koPillarGeo = new THREE.CylinderGeometry(0.28, 0.52, 2.2, 12, 1, true);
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
      const pillarMat = new THREE.MeshBasicMaterial({
        color: '#FB923C',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const koRing = new THREE.Mesh(koRingGeo, ringMat);
      koRing.rotation.x = -Math.PI / 2;
      koRing.position.y = 0.08;
      const koPillar = new THREE.Mesh(koPillarGeo, pillarMat);
      koPillar.position.y = 1.1;
      group.add(koRing, koPillar);
      group.visible = false;
      this.vfxGroup.add(group);
      this.koBurstPool.push({ group, ringMat, pillarMat, life: 0, maxLife: 0.38 });
    }

    // Pooled 3D Terrain Contact Ripples, Splashes, Sand Vortexes, Lava Sparks & Shock Arcs (zero GC)
    const tcRingGeo = new THREE.RingGeometry(0.42, 0.72, 24);
    const tcDropGeo = new THREE.OctahedronGeometry(0.11, 0);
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
      new THREE.CylinderGeometry(0.68, 1.18, 6.6, 20, 1, true),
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
      new THREE.CylinderGeometry(0.28, 0.46, 6.8, 14, 1, true),
      tCoreMat
    );
    tCore.position.y = 3.3;
    tGroup.add(tCore);

    const tRingAMat = new THREE.MeshBasicMaterial({
      map: getAuraRingTexture(),
      color: '#FACC15',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tRingA = new THREE.Mesh(new THREE.RingGeometry(0.62, 1.25, 32), tRingAMat);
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
    const tRingB = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 8, 28), tRingBMat);
    tRingB.rotation.x = Math.PI / 2;
    tRingB.position.y = 0.85;
    tGroup.add(tRingB);

    const tMoteMat = new THREE.MeshBasicMaterial({
      color: '#FDE047',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tMoteGeo = new THREE.OctahedronGeometry(0.14, 0);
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
      map: getAuraRingTexture(),
      color: '#FFFFFF',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tWave = new THREE.Mesh(new THREE.RingGeometry(0.76, 1.12, 36), tWaveMat);
    tWave.rotation.x = -Math.PI / 2;
    tWave.position.y = 0.1;
    tWave.visible = false;
    this.vfxGroup.add(tWave);
    this.transformWaveRing = tWave;
    this.transformWaveMat = tWaveMat;

    // Just-Dodge (Esquiva Justa) instant radial ring burst
    const jdRingMat = new THREE.MeshBasicMaterial({
      map: getAuraRingTexture(),
      color: '#2DD4BF',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const jdRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.05, 32), jdRingMat);
    jdRing.rotation.x = -Math.PI / 2;
    jdRing.position.y = 0.09;
    jdRing.visible = false;
    this.vfxGroup.add(jdRing);
    this.justDodgeRingMesh = jdRing;
    this.justDodgeRingMat = jdRingMat;

    // Pre-allocated 3D Definitiva (Ultimate) impact pillar + shockwave ring + rising torus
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
      new THREE.CylinderGeometry(0.95, 1.55, 7.2, 20, 1, true),
      uPillarMat
    );
    uPillar.position.y = 3.5;
    const uGroundRingMat = new THREE.MeshBasicMaterial({
      map: getAuraRingTexture(),
      color: '#FACC15',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const uGroundRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.28, 36),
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
    const uTorus = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.09, 10, 32), uTorusMat);
    uTorus.rotation.x = Math.PI / 2;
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

    // Pooled 3D Ice Skid Frost Crystal Trails (when sliding on Ice plates)
    const icePlateShape = createOrganicBlobShape(0.32, 0.22, 2.3, 8);
    const icePlateGeo = new THREE.ShapeGeometry(icePlateShape);
    icePlateGeo.rotateX(-Math.PI / 2);
    const iceSparkGeo = new THREE.OctahedronGeometry(0.085, 0);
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
      sparkA.position.set(-0.18, 0.16, 0.08);
      const sparkB = new THREE.Mesh(iceSparkGeo, sparkMat);
      sparkB.position.set(0.18, 0.2, -0.08);
      group.add(plate, sparkA, sparkB);
      group.visible = false;
      this.vfxGroup.add(group);
      this.iceTrailPool.push({ group, plateMat, sparkMat, life: 0, maxLife: 0.72 });
    }

    // Pooled 3D Explosive Rock Shatter Shards + Dust Shockwave
    const shardGeo = createOrganicBoulderGeo(0.24, 0.2, 0.19, 4.7, 1);
    const dustRingGeo = new THREE.RingGeometry(0.45, 0.95, 24);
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
    const flameGeo = new THREE.ConeGeometry(0.16, 0.65, 6);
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
    const w = Math.max(300, Math.round(rect.width || window.innerWidth));
    const h = Math.max(420, Math.round(rect.height || window.innerHeight));
    this.vpW = w;
    this.vpH = h;

    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);

    // Tighter overhead Archero perspective so ~2.5x2.5 tile sculpted obstacles dominate cleanly
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov * 0.5);
    const tanHalfY = Math.tan(fovRad);
    const neededHalfW = 9.05;
    const neededHalfH = 12.7;
    const distW = neededHalfW / (tanHalfY * Math.max(0.4, aspect));
    const distH = neededHalfH / tanHalfY;
    this.camDist = Math.max(distW, distH);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.near = this.camDist + 16;
      this.scene.fog.far = this.camDist + 78;
    }
    const elevRad = THREE.MathUtils.degToRad(51.5);
    const activeDist = this.camDist * this.smoothCamZoom;
    this.camera.position.set(
      this.smoothCamTargetX,
      activeDist * Math.sin(elevRad),
      this.smoothCamTargetZ + activeDist * Math.cos(elevRad)
    );
    this.camera.lookAt(this.smoothCamTargetX, 0.35, this.smoothCamTargetZ - 0.5);
    this.renderer.render(this.scene, this.camera);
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
      this.particlePool[i].mesh.visible = false;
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
    if (this.playerBurnGroup) this.playerBurnGroup.visible = false;
    this.reticleMesh.visible = false;
    if (this.justDodgeRingMesh) this.justDodgeRingMesh.visible = false;
    if (this.transformGroup) this.transformGroup.visible = false;
    if (this.transformWaveRing) this.transformWaveRing.visible = false;
    if (this.ultimateGroup) this.ultimateGroup.visible = false;
    this.dashTrailTimer = 0;
    this.finisherFlashTimer = 0;
    this.bossIntroTimer = 0;
    this.portalFocusTimer = 0;
    this.celebrationFlashTimer = 0;
    this.momentFlashLight.intensity = 0;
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
    const themeKey = `${mode}_${floorBand}_${theme.id}_${theme.backdropKey}_${theme.propStyle || ''}_${theme.waveBand ?? 0}_${theme.accentColor}_${theme.floorBase}`;
    this.activeMode = mode;
    if (this.lastThemeKey === themeKey) {
      this.setPortalState(portalOpen, theme);
      return;
    }
    this.lastThemeKey = themeKey;

    while (this.arenaGroup.children.length > 0) {
      const child = this.arenaGroup.children[0];
      this.arenaGroup.remove(child);
      disposeGroup3D(child);
    }
    this.ambientMotes = [];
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
    const horizonHex = isTorreMode
      ? torreSkyPalette[floorBand % torreSkyPalette.length]
      : theme.horizonColor || horizonMap[theme.backdropType] || '#141A24';
    this.scene.background = new THREE.Color(horizonHex);
    this.scene.fog = new THREE.Fog(
      horizonHex,
      isTorreMode ? this.camDist + 12 : this.camDist + 16,
      isTorreMode ? this.camDist + 62 : this.camDist + 74
    );

    // Shift scene lighting temperature to match current saga/tier/altitude biome
    this.hemiLight.color.set(
      isTorreMode ? shiftHexColor(horizonHex, 130, 145, 165) : theme.ambientColor || '#E0F2FE'
    );
    this.hemiLight.groundColor.set(horizonHex).lerp(new THREE.Color('#94A3B8'), 0.55);
    this.keyLight.color.set(theme.keyLightColor || '#FFF3DE');
    this.rimLight.color.set(theme.rimLightColor || '#93C5FD');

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
        new THREE.PlaneGeometry(180, 180),
        new THREE.MeshBasicMaterial({
          color: shiftHexColor(horizonHex, -8, -6, 6),
        })
      );
      abyssPlane.rotation.x = -Math.PI / 2;
      abyssPlane.position.y = -24;
      this.arenaGroup.add(abyssPlane);

      const cloudMat = new THREE.MeshStandardMaterial({
        color: shiftHexColor(horizonHex, 95, 102, 118),
        roughness: 0.92,
        metalness: 0.02,
        emissive: horizonHex,
        emissiveIntensity: 0.22,
        envMapIntensity: 0.16,
      });
      const cloudHighlightMat = new THREE.MeshStandardMaterial({
        color: '#F1F5F9',
        roughness: 0.85,
        metalness: 0.02,
        emissive: theme.accentColor,
        emissiveIntensity: 0.08,
        envMapIntensity: 0.2,
      });
      for (let c = 0; c < 14; c += 1) {
        const cloudGrp = new THREE.Group();
        const side = c % 2 === 0 ? -1 : 1;
        const baseX = side * (9.5 + (c % 4) * 5.2) + ((c % 3) - 1) * 2.2;
        const baseZ = minZ - 14 + (c * 3.4);
        const baseY = -4.6 - (c % 4) * 1.9;
        for (let p = 0; p < 3; p += 1) {
          const puff = new THREE.Mesh(
            createOrganicBoulderGeo(3.2 - p * 0.4, 0.95, 2.3 - p * 0.3, c * 3.1 + p, 2),
            p === 0 ? cloudHighlightMat : cloudMat
          );
          puff.position.set((p - 1) * 1.9, (p === 0 ? 0.35 : 0), (p % 2) * 0.7);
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
    } else {
      const extGroundMat = new THREE.MeshStandardMaterial({
        color:
          theme.backdropType === 'ocean_ships'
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
        new THREE.PlaneGeometry(160, 160),
        extGroundMat
      );
      extGround.rotation.x = -Math.PI / 2;
      extGround.position.y = -1.1;
      extGround.receiveShadow = true;
      this.arenaGroup.add(extGround);
    }

    // 2. Courtyard Stone Plinth + Crisp UV-Mapped Flagstone Paving Slab
    const stoneTex = buildFlagstoneFloorTexture(theme);
    const bumpTex = buildFloorBumpTexture();
    const masonryBumpTex = buildMasonryBumpTexture();
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 1);
    stoneTex.anisotropy = maxAniso;
    bumpTex.anisotropy = maxAniso;
    masonryBumpTex.anisotropy = maxAniso;

    const plinthFloorMat = new THREE.MeshStandardMaterial({
      color: theme.floorAlt,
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
        new THREE.TorusGeometry(4.2, 0.14, 10, 28),
        new THREE.MeshBasicMaterial({ color: theme.accentColor })
      );
      coreUnderRing.rotation.x = Math.PI / 2;
      coreUnderRing.position.set(midX, -2.28, midZ);
      this.arenaGroup.add(coreUnderRing);
    }

    const floorMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      map: stoneTex,
      bumpMap: bumpTex,
      bumpScale: 0.44,
      roughness: 0.62,
      metalness: 0.08,
      envMapIntensity: 0.24,
    });
    const pavingSlab = new THREE.Mesh(
      new THREE.PlaneGeometry(innerW - 0.04, innerH - 0.04),
      floorMat
    );
    pavingSlab.rotation.x = -Math.PI / 2;
    pavingSlab.position.set(midX, 0.003, midZ);
    pavingSlab.receiveShadow = true;
    this.arenaGroup.add(pavingSlab);

    // Center Clan Emblem Carved Decal & Crisp Perimeter Accent Trim (strictly flush on flat straight arena floor)
    const emblemTex = buildEmblemDecalTexture(theme.emblemType, theme.accentColor);
    const emblemMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 5.2),
      new THREE.MeshBasicMaterial({
        map: emblemTex,
        transparent: true,
        depthWrite: false,
      })
    );
    emblemMesh.rotation.x = -Math.PI / 2;
    emblemMesh.position.set(midX, 0.008, midZ);
    this.arenaGroup.add(emblemMesh);

    const floorRimMat = new THREE.MeshBasicMaterial({
      color: theme.accentColor,
      transparent: true,
      opacity: isTorreMode ? 0.34 : 0.24,
      depthWrite: false,
    });
    const rimPadW = innerW - 0.85;
    const rimPadH = innerH - 0.85;
    const northLine = new THREE.Mesh(new THREE.PlaneGeometry(rimPadW, 0.08), floorRimMat);
    northLine.rotation.x = -Math.PI / 2;
    northLine.position.set(midX, 0.011, midZ - rimPadH * 0.5);
    const southLine = new THREE.Mesh(new THREE.PlaneGeometry(rimPadW, 0.08), floorRimMat);
    southLine.rotation.x = -Math.PI / 2;
    southLine.position.set(midX, 0.011, midZ + rimPadH * 0.5);
    const westLine = new THREE.Mesh(new THREE.PlaneGeometry(0.08, rimPadH), floorRimMat);
    westLine.rotation.x = -Math.PI / 2;
    westLine.position.set(midX - rimPadW * 0.5, 0.011, midZ);
    const eastLine = new THREE.Mesh(new THREE.PlaneGeometry(0.08, rimPadH), floorRimMat);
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
    const wallH = isTorreMode ? 0.54 : 2.42;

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
          new THREE.TorusGeometry(0.68, 0.09, 10, 24),
          trimMat
        );
        plaqueFrame.position.set(sx, 1.32, minZ + 0.06);
        this.arenaGroup.add(plaqueFrame);

        const plaque = new THREE.Mesh(
          new THREE.CylinderGeometry(0.62, 0.66, 0.14, 24),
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
            new THREE.OctahedronGeometry(0.22, 0),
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
            new THREE.SphereGeometry(0.21, 14, 10),
            accentMat
          );
          lantern.scale.set(1.0, 1.18, 1.0);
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

        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), accentMat);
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
          new THREE.BoxGeometry(stairW - s * 0.08 - 0.25, 0.04, 0.08),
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
        const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 1), accentMat);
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
      const vortex = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.7), vortexMat);
      vortex.position.set(midX, 1.38, gateZ + 0.18);
      this.arenaGroup.add(vortex);
      this.portalVortexMesh = vortex;

      const ringMat = new THREE.MeshBasicMaterial({
        map: getAuraRingTexture(),
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const portalRing = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), ringMat);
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
    const moteColor = theme.moteColor || theme.accentColor;
    const moteMat = new THREE.MeshBasicMaterial({
      color: moteColor,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const moteGeo = new THREE.OctahedronGeometry(0.11, 0);
    for (let i = 0; i < 20; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const baseX =
        side < 0
          ? minX - 1.2 - (i % 4) * 1.4
          : maxX + 1.2 + (i % 4) * 1.4;
      const baseZ = minZ + ((i * 1.9) % Math.max(4, maxZ - minZ + 3));
      const baseY = 1.2 + (i % 5) * 0.75;
      const mesh = new THREE.Mesh(moteGeo, moteMat);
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
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#6B2E12', roughness: 0.82, envMapIntensity: 0.14 });
      const leafMat = new THREE.MeshStandardMaterial({ color: '#16A34A', roughness: 0.68, envMapIntensity: 0.16 });
      const leafTopMat = new THREE.MeshStandardMaterial({ color: '#4ADE80', roughness: 0.64, envMapIntensity: 0.16 });
      const bambooMat = new THREE.MeshStandardMaterial({ color: '#22C55E', roughness: 0.5, envMapIntensity: 0.18 });
      for (let i = -6; i <= 6; i += 1) {
        const tx = i * 4.3;
        const tz = minZ - 7 - (Math.abs(i) % 3) * 4.2;
        const trunk = new THREE.Mesh(
          createCurvedTrunkGeo(5.4, 0.62, ((i % 2) * 2 - 1) * 0.45),
          trunkMat
        );
        trunk.position.set(tx, -0.8, tz);
        this.arenaGroup.add(trunk);

        // Multi-cluster organic tree canopy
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
        new THREE.CylinderGeometry(17, 19, 6.2, 28, 1, true, Math.PI * 0.68, Math.PI * 0.64),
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
          new THREE.CylinderGeometry(2.4, 2.4, 4.4, 12, 1, true, -0.85, 1.7),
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
        const fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), goldMat);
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

        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.1, 8, 16), runeMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(mx, h * 0.55, mz);
        this.arenaGroup.add(ring);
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
    for (const pt of this.particlePool) pt.mesh.visible = false;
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
    for (const d of this.dyingEnemyRigs.values()) {
      this.entitiesGroup.remove(d.rig.root);
      disposeGroup3D(d.rig.root);
    }
    this.dyingEnemyRigs.clear();
    for (const d of this.dyingPetRigs.values()) {
      this.entitiesGroup.remove(d.rig.root);
      disposeGroup3D(d.rig.root);
    }
    this.dyingPetRigs.clear();
    if (this.justDodgeRingMesh) this.justDodgeRingMesh.visible = false;
    if (this.transformWaveRing) this.transformWaveRing.visible = false;
    if (this.transformGroup) this.transformGroup.visible = false;
    if (this.ultimateGroup) this.ultimateGroup.visible = false;
    this.reticleMesh.visible = false;
  }

  public rebuildObstacles(obstacles: ArenaObstacle[]): void {
    this.resetDynamicPools();
    while (this.obstaclesGroup.children.length > 0) {
      const c = this.obstaclesGroup.children[0];
      this.obstaclesGroup.remove(c);
      disposeGroup3D(c);
    }
    this.waterNodes = [];
    this.lavaNodes = [];
    this.quicksandNodes = [];
    this.windRibbonMeshes = [];
    this.iceNodes = [];
    this.shockPadNodes.clear();
    this.obstacleNodeMap.clear();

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
        const shadow = new THREE.Mesh(
          new THREE.PlaneGeometry(ww * 1.24, wh * 1.24),
          new THREE.MeshBasicMaterial({
            map: getSoftShadowTexture(),
            transparent: true,
            opacity: 0.48,
            depthWrite: false,
          })
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.015;
        g.add(shadow);

        const baseMat = new THREE.MeshStandardMaterial({
          color: '#334155',
          roughness: 0.84,
          metalness: 0.1,
          envMapIntensity: 0.24,
        });
        const stoneMat = new THREE.MeshStandardMaterial({
          color: '#64748B',
          roughness: 0.68,
          metalness: 0.12,
          envMapIntensity: 0.3,
        });
        const highlightMat = new THREE.MeshStandardMaterial({
          color: '#F59E0B',
          roughness: 0.28,
          metalness: 0.35,
          emissive: '#D97706',
          emissiveIntensity: 0.46,
          envMapIntensity: 0.5,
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

        const fissureCore = new THREE.Mesh(
          new THREE.OctahedronGeometry(Math.max(0.24, ww * 0.15), 0),
          highlightMat
        );
        fissureCore.scale.set(1.15, 1.48, 0.9);
        fissureCore.position.set(-ww * 0.04, 1.72, -wh * 0.03);
        fissureCore.rotation.set(0.22, seed, -0.18);
        g.add(fissureCore);

        // Chiseled glowing mineral crack veins embedded into the boulder flanks
        for (let v = 0; v < 3; v += 1) {
          const ang = seed + v * 2.1;
          const vein = new THREE.Mesh(
            new THREE.BoxGeometry(0.08, 0.72, 0.14),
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
          hitShakeTimer: 0,
          destroyedHandled: false,
          baseX: cx,
          baseZ: cz,
          pillarMeshes: [mainBoulder, sideBoulderA, sideBoulderB, fissureCore],
          stoneMats: [baseMat, stoneMat],
          accentMat: highlightMat,
        });
        this.obstaclesGroup.add(g);
      } else if (obs.kind === 'water') {
        // SCULPTED TURQUOISE POOL (wet mossy stones, translucent vertex-animated ripples, reflections & splash response)
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);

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

        const bedShape = createOrganicBlobShape(ww * 0.45, wh * 0.45, seed + 0.4, 18);
        const bedGeo = new THREE.ShapeGeometry(bedShape);
        bedGeo.rotateX(-Math.PI / 2);
        const bedMesh = new THREE.Mesh(bedGeo, waterBedMat);
        bedMesh.position.y = 0.025;
        g.add(bedMesh);

        const polarWater = createPolarDiscMeshGeo(ww * 0.44, wh * 0.44, seed + 0.4, 24, 5);
        const surfaceMesh = new THREE.Mesh(polarWater.geo, waterSurfaceMat);
        surfaceMesh.position.y = 0.088;
        surfaceMesh.receiveShadow = true;
        g.add(surfaceMesh);

        const minWaterDim = Math.min(ww, wh);
        const glintMesh = new THREE.Mesh(
          new THREE.RingGeometry(minWaterDim * 0.1, minWaterDim * 0.28, 16, 1, 0, Math.PI * 0.85),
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
          new THREE.RingGeometry(minWaterDim * 0.14, minWaterDim * 0.21, 26),
          rippleMat
        );
        rippleA.rotation.x = -Math.PI / 2;
        rippleA.position.y = 0.112;
        g.add(rippleA);

        const rippleB = new THREE.Mesh(
          new THREE.RingGeometry(minWaterDim * 0.08, minWaterDim * 0.14, 24),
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
            const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), foamDotMat);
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
        this.obstaclesGroup.add(g);
      } else if (obs.kind === 'quicksand') {
        // SUNKEN 3D QUICKSAND FUNNEL (Lathe 3D sloped basin + inward-contracting spiral vortex + shifting dunes)
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);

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
          new THREE.CircleGeometry(minDim * 0.14, 22),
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
            new THREE.RingGeometry(minDim * sd.rIn, minDim * sd.rOut, 24, 1, s * 0.9, Math.PI * 1.45),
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
        this.obstaclesGroup.add(g);
      } else if (obs.kind === 'wind') {
        // WALKABLE DIRECTIONAL WIND TUNNEL PAD
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);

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
          const chevron = new THREE.Mesh(
            new THREE.TorusGeometry(Math.min(ww, wh) * 0.18, 0.045, 6, 12, Math.PI * 0.85),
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

        this.obstaclesGroup.add(g);
      } else if (obs.kind === 'ice') {
        // FRACTURED GLACIAL ICE PLATE (multi-layer frosted slab + internal crack veins + faceted 3D crystal spires)
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);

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
          new THREE.RingGeometry(minIce * 0.2, minIce * 0.34, 6),
          iceVeinMat
        );
        frostRing.rotation.x = -Math.PI / 2;
        frostRing.rotation.z = seed;
        frostRing.position.y = 0.138;
        g.add(frostRing);

        // Internal crystalline fracture veins across slab
        for (let v = 0; v < 3; v += 1) {
          const crack = new THREE.Mesh(new THREE.PlaneGeometry(minIce * 0.62, 0.06), iceVeinMat);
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
          const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.23, 0), frostShardMat);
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
        this.obstaclesGroup.add(g);
      } else if (obs.kind === 'shock') {
        // WALKABLE PERIODIC ELECTRIC COIL PAD
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);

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
          new THREE.CylinderGeometry(ww * 0.46, ww * 0.5, 0.1, 16),
          padBaseMat
        );
        base.position.y = 0.05;
        base.receiveShadow = true;
        g.add(base);

        const coil = new THREE.Mesh(
          new THREE.TorusGeometry(Math.min(ww, wh) * 0.32, 0.055, 8, 20),
          coreMat
        );
        coil.rotation.x = Math.PI / 2;
        coil.position.y = 0.11;
        g.add(coil);

        const arcRing = new THREE.Mesh(
          new THREE.RingGeometry(Math.min(ww, wh) * 0.22, Math.min(ww, wh) * 0.44, 24),
          arcRingMat
        );
        arcRing.rotation.x = -Math.PI / 2;
        arcRing.position.y = 0.125;
        g.add(arcRing);

        this.shockPadNodes.set(obs.id, { coreMat, ringMat: arcRingMat, ring: arcRing });
        this.obstaclesGroup.add(g);
      } else {
        // INCANDESCENT VOLCANIC LAVA CRATER (breathing charred caldera rim + vertex-bubbling magma + fissure veins + crust plates + rising bubbles)
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);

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

        const coreShape = createOrganicBlobShape(ww * 0.23, wh * 0.23, seed + 0.9, 14);
        const coreGeo = new THREE.ShapeGeometry(coreShape);
        coreGeo.rotateX(-Math.PI / 2);
        const corePool = new THREE.Mesh(coreGeo, magmaCoreMat);
        corePool.position.y = 0.115;
        g.add(corePool);

        // Glowing magma fissure veins radiating across rim
        for (let f = 0; f < 3; f += 1) {
          const ang = seed + f * 2.09;
          const fissure = new THREE.Mesh(new THREE.BoxGeometry(ww * 0.34, 0.04, 0.07), crackGlowMat);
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
          const orb = new THREE.Mesh(
            new THREE.OctahedronGeometry(b % 2 === 0 ? 0.14 : 0.1, 0),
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
      disposeGroup3D(this.playerRig.root);
      this.playerRig = null;
    }
    this.playerRig = buildChibiRig3D({
      charId: playerMeta.charId,
      stageIndex: playerMeta.stageIndex,
      profile: playerMeta.profile,
      isPlayer: true,
      isBoss: false,
      equippedAccessories: playerMeta.equippedAccessories,
      enhancedTorreSalas: true,
    });
    this.playerRig.root.position.set(this.lastPlayerWX, 0, this.lastPlayerWZ);
    this.playerRig.proceduralGroup.rotation.y = this.lastPlayerYaw;
    this.entitiesGroup.add(this.playerRig.root);
    this.basePlayerAuraColor =
      playerMeta.charId === 'goku' && playerMeta.stageIndex === 0
        ? playerMeta.profile.trimColor || playerMeta.profile.auraColor || '#F59E0B'
        : playerMeta.profile.auraColor || '#38BDF8';
    this.basePlayerAuraIntensity =
      playerMeta.stageIndex > 0 ? 0.96 : playerMeta.charId === 'goku' ? 0.72 : 0.56;
    this.playerAuraLight.color.set(this.basePlayerAuraColor);
    this.playerAuraLight.intensity = this.basePlayerAuraIntensity;

    if (this.petRig) {
      this.entitiesGroup.remove(this.petRig.root);
      disposeGroup3D(this.petRig.root);
      this.petRig = null;
    }
    if (equippedPet) {
      this.petRig = buildPetRig3D(equippedPet);
      this.entitiesGroup.add(this.petRig.root);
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
          burst.pillarMat.color.set(rig.isBoss ? '#EF4444' : '#38BDF8');
        }
        const koLife = rig.isBoss ? 0.52 : 0.36;
        this.dyingEnemyRigs.set(id, { rig, life: koLife, maxLife: koLife });
        this.enemyRigs.delete(id);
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
          burst.pillarMat.color.set('#38BDF8');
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
        disposeGroup3D(staleDying.rig.root);
        this.dyingEnemyRigs.delete(e.id);
      }
      const stalePetDying = this.dyingPetRigs.get(e.id);
      if (stalePetDying) {
        this.entitiesGroup.remove(stalePetDying.rig.root);
        disposeGroup3D(stalePetDying.rig.root);
        this.dyingPetRigs.delete(e.id);
      }
      if (e.isEnemyPet && e.enemyPetDef) {
        const oldHum = this.enemyRigs.get(e.id);
        if (oldHum) {
          this.entitiesGroup.remove(oldHum.root);
          disposeGroup3D(oldHum.root);
          this.enemyRigs.delete(e.id);
        }
        const existingPet = this.enemyPetRigs.get(e.id);
        if (existingPet && existingPet.petId !== e.enemyPetDef.id) {
          this.entitiesGroup.remove(existingPet.rig.root);
          disposeGroup3D(existingPet.rig.root);
          this.enemyPetRigs.delete(e.id);
        }
        if (!this.enemyPetRigs.has(e.id)) {
          const petRig = buildPetRig3D(e.enemyPetDef, { isEnemy: true });
          // ~78-85% of base fighter scale (slightly bigger than allied pets, just below main characters)
          const enemyPetScale = 1.09;
          petRig.bodyPivot.scale.setScalar(enemyPetScale);
          const roleColor =
            e.enemyPetRole === 'support'
              ? '#34D399'
              : e.enemyPetRole === 'flanker'
              ? '#FB923C'
              : '#38BDF8';
          const hostileOuterRing = new THREE.Mesh(
            new THREE.RingGeometry(0.76, 0.9, 26),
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
            new THREE.RingGeometry(0.56, 0.72, 24),
            roleMat
          );
          roleRing.rotation.x = -Math.PI / 2;
          roleRing.position.y = 0.032;
          petRig.root.add(roleRing);

          const roleParts = new THREE.Group();
          const roleTrimMat = new THREE.MeshStandardMaterial({
            color: roleColor,
            roughness: 0.22,
            metalness: 0.65,
            emissive: roleColor,
            emissiveIntensity: 0.55,
          });
          if (e.enemyPetRole === 'support') {
            const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 8, 22), roleTrimMat);
            halo.rotation.x = Math.PI / 2;
            halo.position.y = 0.96;
            const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), roleTrimMat);
            prism.position.y = 1.16;
            roleParts.add(halo, prism);
          } else if (e.enemyPetRole === 'flanker') {
            const bladeGeo = new THREE.ConeGeometry(0.085, 0.44, 6);
            bladeGeo.rotateX(-Math.PI * 0.42);
            const bladeL = new THREE.Mesh(bladeGeo, roleTrimMat);
            bladeL.position.set(-0.38, 0.52, -0.18);
            bladeL.rotation.z = 0.34;
            const bladeR = new THREE.Mesh(bladeGeo, roleTrimMat);
            bladeR.position.set(0.38, 0.52, -0.18);
            bladeR.rotation.z = -0.34;
            roleParts.add(bladeL, bladeR);
          } else {
            const orbGeo = new THREE.OctahedronGeometry(0.11, 0);
            const podL = new THREE.Mesh(orbGeo, roleTrimMat);
            podL.position.set(-0.46, 0.62, 0.06);
            const podR = new THREE.Mesh(orbGeo, roleTrimMat);
            podR.position.set(0.46, 0.62, 0.06);
            roleParts.add(podL, podR);
          }
          petRig.bodyPivot.add(roleParts);

          this.entitiesGroup.add(petRig.root);
          this.enemyPetRigs.set(e.id, {
            rig: petRig,
            petId: e.enemyPetDef.id,
            role: e.enemyPetRole,
            roleRing,
            roleMat,
            roleParts,
            baseScale: enemyPetScale,
          });
        }
        continue;
      }

      const oldPet = this.enemyPetRigs.get(e.id);
      if (oldPet) {
        this.entitiesGroup.remove(oldPet.rig.root);
        disposeGroup3D(oldPet.rig.root);
        this.enemyPetRigs.delete(e.id);
      }
      const existing = this.enemyRigs.get(e.id);
      const wantElite = Boolean(e.isElite);
      if (
        existing &&
        (existing.isBoss !== e.isBoss ||
          existing.isElite !== wantElite ||
          existing.enemyRole !== e.enemyRole)
      ) {
        this.entitiesGroup.remove(existing.root);
        disposeGroup3D(existing.root);
        this.enemyRigs.delete(e.id);
      }
      if (!this.enemyRigs.has(e.id)) {
        const rig = buildChibiRig3D({
          charId: e.charId,
          stageIndex: e.stageIndex,
          profile: e.profile,
          isPlayer: false,
          isBoss: e.isBoss,
          isElite: wantElite,
          enemyRole: e.enemyRole,
          enhancedTorreSalas: true,
        });
        this.entitiesGroup.add(rig.root);
        this.enemyRigs.set(e.id, rig);
      }
    }
  }

  private animateRig(
    rig: ChibiRig3D,
    opts: {
      worldX: number;
      worldY?: number;
      worldZ: number;
      facingAngle: number;
      walkPhase: number;
      isMoving: boolean;
      attackAnimTimer: number;
      hitFlashTimer: number;
      animTime: number;
      isPlayer?: boolean;
      portalOpen?: boolean;
      dashTimer?: number;
      invulnTimer?: number;
      shieldCharges?: number;
      bossPhase2?: boolean;
      isTransforming?: boolean;
      transformProgress?: number;
      isFrozen?: boolean;
      staggerTimer?: number;
      inWater?: boolean;
      inQuicksand?: boolean;
      burning?: boolean;
      isSlidingIce?: boolean;
      telegraphKind?: 'none' | EnemyTelegraphPattern;
      telegraphProg?: number;
      telegraphColor?: string;
    }
  ): void {
    const wy = opts.worldY || 0;
    rig.root.position.set(opts.worldX, wy, opts.worldZ);
    rig.shadowDisc.position.y = Math.max(-wy + 0.018, 0.018 - wy);

    // Rotate 3D figurine cleanly toward movement / target + subtle ice carve lean
    const iceLeanZ = opts.isSlidingIce && opts.isMoving ? Math.sin(opts.animTime * 9.5) * 0.12 : 0;
    const sinkLeanZ = opts.inQuicksand && wy < -0.15 ? Math.sin(opts.animTime * 11) * 0.09 : 0;
    rig.proceduralGroup.rotation.y = Math.PI * 0.5 - opts.facingAngle;
    rig.proceduralGroup.rotation.z = iceLeanZ + sinkLeanZ;

    if (opts.isFrozen) {
      rig.bodyPivot.position.y = 0;
      rig.proceduralGroup.position.x = 0;
      rig.proceduralGroup.rotation.x = 0.02;
      rig.bodyPivot.scale.setScalar(rig.baseScale);
      rig.shadowDisc.scale.setScalar(rig.baseScale);
      rig.leftLeg.rotation.set(-0.14, 0, -0.06);
      rig.rightLeg.rotation.set(0.16, 0, 0.06);
      rig.torsoGroup.rotation.y = 0.1;
      rig.headGroup.rotation.x = -0.14;
      rig.headGroup.rotation.y = -0.08;
      rig.leftArm.rotation.set(-0.5, 0.24, -0.2);
      rig.rightArm.rotation.set(-0.74, -0.16, 0.22);
      if (rig.hitImpactRing) rig.hitImpactRing.visible = false;
      rig.statusWaterRing.visible = false;
      rig.statusSandRing.visible = false;
      rig.statusBurnRing.visible = false;
      rig.bodyPivot.visible = true;
      for (let i = 0; i < rig.flashMaterials.length; i += 1) {
        const mat = rig.flashMaterials[i];
        if (!mat || mat.userData?.skipHitFlash) continue;
        if (mat.userData?.isFaceSkin) {
          if (rig.baseEmissives[i]) {
            mat.emissive.copy(rig.baseEmissives[i].color);
            mat.emissiveIntensity = rig.baseEmissives[i].intensity;
          }
        } else {
          mat.emissive.set('#38BDF8');
          mat.emissiveIntensity = 0.16;
        }
      }
      if (rig.spriteMat) {
        rig.spriteMat.color.setHex(0xbfe8ff);
      }
      return;
    }

    const mp = rig.motionProfile;
    const isTelegraphing = Boolean(opts.telegraphKind && opts.telegraphKind !== 'none' && (opts.telegraphProg ?? 0) > 0);
    const tProg = isTelegraphing ? Math.max(0, Math.min(1, opts.telegraphProg ?? 0)) : 0;

    const transformLift =
      opts.isPlayer && opts.isTransforming
        ? 0.12 + Math.sin(Math.min(1, opts.transformProgress || 0) * Math.PI) * 0.26
        : 0;
    const celebrateHop =
      opts.isPlayer && opts.portalOpen && !opts.isMoving
        ? Math.abs(Math.sin(opts.animTime * 6.2)) * 0.08
        : 0;
    const telegraphCrouch = isTelegraphing ? -0.075 * Math.sin(tProg * Math.PI) : 0;
    const bob = opts.isTransforming
      ? transformLift
      : opts.isMoving
      ? Math.abs(Math.sin(opts.walkPhase)) * 0.11 * mp.swayAmp + telegraphCrouch * 0.5
      : Math.abs(Math.sin(opts.animTime * 3.8 * mp.cadenceMult + opts.worldX)) * 0.042 * mp.swayAmp +
        celebrateHop +
        telegraphCrouch;

    const shadowHeightShrink = Math.max(0.58, 1 - Math.max(0, wy + bob) * 0.24);
    rig.shadowDisc.scale.setScalar(rig.baseScale * shadowHeightShrink);

    const hitRatio = opts.hitFlashTimer > 0 ? Math.min(1, opts.hitFlashTimer / 0.22) : 0;
    const staggerRatio = opts.staggerTimer && opts.staggerTimer > 0 ? Math.min(1, opts.staggerTimer / 0.35) : 0;
    const atkT = opts.attackAnimTimer > 0 ? Math.min(1, opts.attackAnimTimer / 0.18) : 0;
    // Two-phase anime combat curve: brief windup anticipation -> crisp follow-through snap
    const isWindup = atkT > 0.72;
    const windupFactor = isWindup ? Math.sin(((1 - atkT) / 0.28) * Math.PI) : 0;
    const strikePhase = atkT > 0 && !isWindup ? atkT / 0.72 : 0;
    const easeOutStrike = strikePhase > 0 ? 1 - Math.pow(1 - Math.sin(strikePhase * Math.PI * 0.85), 2) : 0;
    const atkArc = atkT > 0 ? (isWindup ? -0.35 * windupFactor : easeOutStrike) : 0;
    const atkIntensity = Math.abs(atkArc);
    const isBlade =
      rig.handItem === 'katana' ||
      rig.handItem === 'dual_katana' ||
      rig.handItem === 'great_sword' ||
      rig.handItem === 'scythe';
    const isRangedCast =
      rig.handItem === 'kunai' ||
      rig.handItem === 'cards' ||
      rig.handItem === 'bow' ||
      rig.handItem === 'staff' ||
      rig.handItem === 'gun_finger';
    const transformPulse = opts.isTransforming
      ? 1 + Math.sin((opts.transformProgress || 0) * Math.PI) * 0.14
      : 1;
    const telegraphPulse = isTelegraphing ? 1 + Math.sin(tProg * Math.PI) * 0.08 : 1;
    const lunge = (1.0 + Math.max(0, atkArc) * (isBlade ? 0.15 : 0.12)) * transformPulse * telegraphPulse;
    const isDashing = (opts.dashTimer || 0) > 0;
    const dashStretch = isDashing ? 1.16 : 1.0;
    // Physical impact recoil, squash-and-stretch & stagger sway
    const recoilTilt =
      hitRatio > 0 || staggerRatio > 0
        ? -0.26 * hitRatio - 0.18 * staggerRatio
        : 0;
    const squashX = hitRatio > 0 ? 1 + hitRatio * 0.095 : isTelegraphing ? 1 + tProg * 0.055 : 1;
    const squashY = hitRatio > 0 ? 1 - hitRatio * 0.08 : isTelegraphing ? 1 - tProg * 0.065 : 1;

    const roleLean =
      rig.enemyRole === 'dasher'
        ? 0.16
        : rig.enemyRole === 'shooter'
        ? -0.02
        : rig.enemyRole === 'chaser'
        ? 0.09
        : mp.forwardLean;
    rig.bodyPivot.position.y = bob;
    rig.proceduralGroup.position.x =
      opts.isTransforming
        ? Math.sin(opts.animTime * 48) * 0.022
        : hitRatio > 0 || staggerRatio > 0
        ? Math.sin(opts.animTime * 96 + opts.worldX) * (0.045 * hitRatio + 0.028 * staggerRatio)
        : isTelegraphing && tProg > 0.55
        ? Math.sin(opts.animTime * 44 + opts.worldX) * 0.022 * tProg
        : 0;
    rig.proceduralGroup.rotation.x = opts.isTransforming
      ? -0.12
      : (isDashing ? 0.34 : isTelegraphing ? -0.08 * tProg : opts.isMoving ? Math.max(0.11, roleLean + 0.03) : roleLean) +
        recoilTilt;
    rig.bodyPivot.scale.set(
      rig.baseScale * lunge * squashX,
      rig.baseScale * lunge * dashStretch * squashY,
      rig.baseScale * lunge * squashX
    );

    // Archero combat-ready stance: weapon-aware windup + follow-through, fluid stride, dash pose, telegraph coil & weighty hit flinch
    const swing = opts.isMoving ? Math.sin(opts.walkPhase) * 0.68 * mp.swayAmp : 0;
    const strideTwist = opts.isMoving ? Math.cos(opts.walkPhase) * 0.11 * mp.swayAmp : 0;
    const idleGuard = opts.isMoving ? 0 : Math.sin(opts.animTime * 4.2 * mp.cadenceMult + opts.worldX) * 0.055 * mp.swayAmp;
    const shooterArmBoost = rig.enemyRole === 'shooter' ? -0.26 : 0;
    const atkTorsoYaw =
      atkT > 0
        ? isBlade
          ? -0.48 * atkArc
          : isRangedCast
          ? -0.24 * atkArc
          : -0.38 * atkArc
        : 0;
    const hitArmFlinch = Math.max(hitRatio, staggerRatio * 0.68) * 0.44;

    if (opts.isTransforming) {
      const surge = Math.sin((opts.transformProgress || 0) * Math.PI);
      rig.leftLeg.rotation.set(-0.22, 0, -0.16);
      rig.rightLeg.rotation.set(0.2, 0, 0.16);
      rig.torsoGroup.rotation.y = 0;
      rig.headGroup.rotation.x = -0.24 - surge * 0.1;
      rig.headGroup.rotation.y = 0;
      rig.leftArm.rotation.set(-1.1 - surge * 0.55, 0.35, -0.58 - surge * 0.3);
      rig.rightArm.rotation.set(-1.1 - surge * 0.55, -0.35, 0.58 + surge * 0.3);
    } else if (isDashing) {
      rig.leftLeg.rotation.set(0.55, 0, -0.08);
      rig.rightLeg.rotation.set(-0.42, 0, 0.08);
      rig.torsoGroup.rotation.y = 0.14;
      rig.torsoGroup.rotation.x = 0.12;
      rig.headGroup.rotation.x = -0.24;
      rig.headGroup.rotation.y = -0.1;
      rig.leftArm.rotation.set(0.68, 0.28, -0.32);
      rig.rightArm.rotation.set(0.76, -0.28, 0.32);
    } else if (isTelegraphing && atkT <= 0) {
      // Clear windup/charge anticipation pose before strong/charged attacks
      const chargeCurve = Math.sin(tProg * Math.PI * 0.5);
      rig.leftLeg.rotation.set(-0.28 * chargeCurve, 0, -0.14);
      rig.rightLeg.rotation.set(0.26 * chargeCurve, 0, 0.14);
      rig.torsoGroup.rotation.y = 0.38 * chargeCurve;
      rig.torsoGroup.rotation.x = -0.09 * chargeCurve;
      rig.headGroup.rotation.x = -0.19;
      rig.headGroup.rotation.y = -0.34 * chargeCurve;
      rig.leftArm.rotation.set(-0.68 - 0.32 * chargeCurve, 0.36, -0.35 - hitArmFlinch * 0.3);
      rig.rightArm.rotation.set(-1.38 - 0.56 * chargeCurve, -0.38, 0.48 + 0.22 * chargeCurve);
    } else if (opts.isMoving) {
      rig.leftLeg.rotation.set(swing, 0, -0.05);
      rig.rightLeg.rotation.set(-swing, 0, 0.05);
      rig.torsoGroup.rotation.y = (atkT > 0 ? atkTorsoYaw : 0.1) + strideTwist;
      rig.torsoGroup.rotation.x = 0.06 + Math.max(0, atkArc) * 0.08;
      rig.headGroup.rotation.x = -0.17;
      rig.headGroup.rotation.y = (atkT > 0 ? -atkTorsoYaw * 0.72 : -0.08) - strideTwist * 0.7;
      rig.leftArm.rotation.set(
        -0.44 - swing * 0.66 - (isBlade ? atkArc * 0.48 : atkArc * 0.2) - hitArmFlinch,
        0.22,
        -0.2 - hitArmFlinch * 0.4
      );
      rig.rightArm.rotation.set(
        (atkT > 0
          ? -0.62 - atkArc * (isBlade ? 1.32 : isRangedCast ? 0.94 : 1.14)
          : -0.62 + swing * 0.66) +
          shooterArmBoost -
          hitArmFlinch,
        isBlade && atkT > 0 ? -0.48 * atkArc : -0.18,
        0.24 + (isBlade && atkT > 0 ? 0.36 * atkArc : 0) + hitArmFlinch * 0.4
      );
    } else {
      const idleBreath = Math.sin(opts.animTime * 3.8 * mp.cadenceMult + opts.worldX);
      rig.leftLeg.rotation.set(-0.18, 0, -0.07);
      rig.rightLeg.rotation.set(0.22, 0, 0.07);
      rig.torsoGroup.rotation.y = (atkT > 0 ? atkTorsoYaw : 0.18) + idleBreath * 0.025 * mp.swayAmp;
      rig.torsoGroup.rotation.x = idleBreath * 0.028 * mp.swayAmp + (atkT > 0 ? 0.1 * atkArc : 0);
      rig.headGroup.rotation.x = -0.17 - idleBreath * 0.02;
      rig.headGroup.rotation.y = atkT > 0 ? -atkTorsoYaw * 0.75 : -0.15;
      rig.leftArm.rotation.set(
        -0.56 + idleGuard - (isBlade ? atkArc * 0.56 : atkArc * 0.28) - hitArmFlinch,
        0.28,
        -0.24 - hitArmFlinch * 0.4
      );
      rig.rightArm.rotation.set(
        (atkT > 0
          ? -0.78 - atkArc * (isBlade ? 1.28 : isRangedCast ? 0.92 : 1.12)
          : -0.84 - idleGuard) +
          shooterArmBoost -
          hitArmFlinch,
        isBlade && atkT > 0 ? -0.48 * atkArc : -0.2,
        0.26 + (isBlade && atkT > 0 ? 0.38 * atkArc : 0) + hitArmFlinch * 0.4
      );
    }
    const _atkUnused = atkIntensity;
    void _atkUnused;

    // Real-time 3D facial expression & electric aura crackle synced to combat actions
    const exprMode =
      hitRatio > 0
        ? 'hit'
        : atkArc > 0.12 || isDashing || isTelegraphing || opts.bossPhase2 || opts.isTransforming
        ? 'attack'
        : rig.expressionTone === 'fierce' || rig.expressionTone === 'menacing'
        ? 'fierce'
        : 'default';
    applyRigExpression3D(rig, exprMode, opts.animTime);

    // Orbiting accessory gems
    if (rig.accessoryNodes.length > 0) {
      const n = rig.accessoryNodes.length;
      for (let i = 0; i < n; i += 1) {
        const ang = opts.animTime * 2.2 * mp.auraPulseSpeed + (i * Math.PI * 2) / n;
        rig.accessoryNodes[i].position.set(
          Math.cos(ang) * 0.72,
          0.95 + Math.sin(opts.animTime * 3 + i) * 0.12,
          Math.sin(ang) * 0.72
        );
      }
    }

    // Rotating floor aura ring
    rig.auraRing.rotation.z =
      opts.animTime *
      mp.auraPulseSpeed *
      (opts.isTransforming ? 5.2 : opts.bossPhase2 ? 3.2 : opts.portalOpen && opts.isPlayer ? 2.6 : 1.4);
    const ringMat = rig.auraRing.material as THREE.MeshBasicMaterial;
    if (opts.bossPhase2) {
      ringMat.color.set('#EF4444');
      (rig.auraShell.material as THREE.MeshBasicMaterial).color.set('#EF4444');
      (rig.auraShell.material as THREE.MeshBasicMaterial).opacity = 0.14;
    }
    if (!opts.isPlayer) {
      const baseOp =
        typeof ringMat.userData.baseOpacity === 'number'
          ? ringMat.userData.baseOpacity
          : (ringMat.userData.baseOpacity = ringMat.opacity);
      ringMat.opacity = Math.min(
        0.96,
        Math.max(0.55, baseOp + Math.sin(opts.animTime * 4.8 * mp.auraPulseSpeed + opts.worldX) * 0.08)
      );
    }
    rig.auraShell.scale.y = opts.isTransforming
      ? 1.85 + Math.sin(opts.animTime * 16) * 0.25
      : 1.42 + Math.sin(opts.animTime * 6 * mp.auraPulseSpeed) * 0.1;

    if (rig.shieldDome) {
      rig.shieldDome.visible = (opts.shieldCharges || 0) > 0;
      rig.shieldDome.rotation.y = opts.animTime * 0.8;
    }

    // 3D Terrain Status Rings anchored cleanly at floor height
    const floorRelY = -(opts.worldY || 0);
    if (opts.inWater) {
      rig.statusWaterRing.visible = true;
      rig.statusWaterRing.position.y = floorRelY + 0.055;
      rig.statusWaterRing.rotation.z = opts.animTime * 2.4;
      const wPulse = 0.94 + Math.sin(opts.animTime * 7.5) * 0.1;
      rig.statusWaterRing.scale.set(wPulse, wPulse, 1);
      (rig.statusWaterRing.material as THREE.MeshBasicMaterial).opacity =
        0.58 + Math.sin(opts.animTime * 8) * 0.18;
    } else {
      rig.statusWaterRing.visible = false;
    }

    if (opts.inQuicksand) {
      rig.statusSandRing.visible = true;
      rig.statusSandRing.position.y = floorRelY + 0.062;
      rig.statusSandRing.rotation.z = -opts.animTime * 3.8;
      const sPulse = 0.92 + Math.sin(opts.animTime * 9.5) * 0.1;
      rig.statusSandRing.scale.set(sPulse, sPulse, 1);
      (rig.statusSandRing.material as THREE.MeshBasicMaterial).opacity =
        0.66 + Math.sin(opts.animTime * 10) * 0.18;
    } else {
      rig.statusSandRing.visible = false;
    }

    if (opts.burning) {
      rig.statusBurnRing.visible = true;
      rig.statusBurnRing.position.y = floorRelY + 0.072;
      rig.statusBurnRing.rotation.z = opts.animTime * 4.4;
      const bPulse = 0.95 + Math.sin(opts.animTime * 14) * 0.12;
      rig.statusBurnRing.scale.set(bPulse, bPulse, 1);
      (rig.statusBurnRing.material as THREE.MeshBasicMaterial).opacity =
        0.72 + Math.sin(opts.animTime * 16) * 0.2;
    } else {
      rig.statusBurnRing.visible = false;
    }

    // Crisp hit-flash, telegraph glow & additive impact pulse (preserves facial features 100% legible and cleanly restores base materials)
    rig.bodyPivot.visible = true;
    const invulnPulse =
      !opts.isTransforming &&
      (opts.invulnTimer || 0) > 0 &&
      Math.floor(opts.animTime * 16) % 2 === 0;

    const flashing = hitRatio > 0;
    if (rig.hitImpactRing) {
      if (flashing) {
        rig.hitImpactRing.visible = true;
        const impactMat = rig.hitImpactRing.material as THREE.MeshBasicMaterial;
        impactMat.color.set(opts.isPlayer ? '#EF4444' : '#FEF08A');
        impactMat.opacity = Math.min(0.92, hitRatio * 0.95);
        const ringScale = 0.65 + (1 - hitRatio) * 0.78;
        rig.hitImpactRing.scale.set(ringScale, ringScale, 0.15);
      } else {
        rig.hitImpactRing.visible = false;
      }
    }

    if (isTelegraphing && opts.telegraphColor) {
      _telegraphColor.set(opts.telegraphColor);
    }
    const telegraphFlashPulse = isTelegraphing
      ? 0.22 + tProg * 0.34 + Math.abs(Math.sin(opts.animTime * 18)) * 0.22
      : 0;

    const activeFlashColor = opts.isPlayer ? _playerHitColor : _flashColor;
    for (let i = 0; i < rig.flashMaterials.length; i += 1) {
      const mat = rig.flashMaterials[i];
      if (!mat || mat.userData?.skipHitFlash) continue;
      const isFace = Boolean(mat.userData?.isFaceSkin);
      if (flashing) {
        if (isFace) {
          // Ultra-brief, low-intensity edge pulse on face skin so complexion & features never bleach white
          mat.emissive.set(opts.isPlayer ? '#FCA5A5' : '#FEF3C7');
          mat.emissiveIntensity = 0.07 + hitRatio * 0.07;
        } else {
          mat.emissive.copy(activeFlashColor);
          mat.emissiveIntensity = opts.isPlayer ? 0.92 : 0.78 + hitRatio * 0.18;
        }
      } else if (isTelegraphing && !isFace) {
        mat.emissive.copy(_telegraphColor);
        mat.emissiveIntensity = telegraphFlashPulse;
      } else if (opts.burning && !isFace) {
        mat.emissive.set('#F97316');
        mat.emissiveIntensity = 0.38 + Math.sin(opts.animTime * 22) * 0.16;
      } else if (opts.inWater && !isFace) {
        mat.emissive.set('#0EA5E9');
        mat.emissiveIntensity = 0.14;
      } else if (invulnPulse) {
        mat.emissive.set('#38BDF8');
        mat.emissiveIntensity = isFace ? 0.1 : 0.42;
      } else if (rig.baseEmissives[i]) {
        mat.emissive.copy(rig.baseEmissives[i].color);
        mat.emissiveIntensity = rig.baseEmissives[i].intensity;
      }
    }
    if (rig.spriteMat) {
      rig.spriteMat.color.setHex(
        flashing ? (opts.isPlayer ? 0xff7777 : 0xffcccc) : invulnPulse ? 0xbae6fd : 0xffffff
      );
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

    const pWX = this.toWorldX(payload.player.x);
    const pWZ = this.toWorldZ(payload.player.y);
    this.lastPlayerWX = pWX;
    this.lastPlayerWZ = pWZ;
    this.lastPlayerYaw = Math.PI * 0.5 - payload.player.facingAngle;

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
    if (isTransforming) {
      this.momentFlashLight.color.set(transformColor);
      this.momentFlashLight.position.set(pWX, 3.6, pWZ);
      this.momentFlashLight.intensity = 2.6 + Math.sin(transformProg * Math.PI) * 3.8;
    } else if (this.celebrationFlashTimer > 0) {
      this.celebrationFlashTimer = Math.max(0, this.celebrationFlashTimer - dt);
      this.momentFlashLight.intensity = (this.celebrationFlashTimer / 0.95) * 4.2;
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
          if (dmgRatio < node.lastHpPct - 0.005) {
            node.hitShakeTimer = 0.22;
          }
          node.lastHpPct = dmgRatio;
          if (node.hitShakeTimer > 0) {
            node.hitShakeTimer = Math.max(0, node.hitShakeTimer - dt);
            const shakeMag = (node.hitShakeTimer / 0.22) * 0.14;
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
              node.hitShakeTimer > 0
                ? '#F97316'
                : dmgRatio < 0.45
                ? '#DC2626'
                : dmgRatio < 0.78
                ? '#D97706'
                : '#000000'
            );
            sm.emissiveIntensity =
              node.hitShakeTimer > 0 ? 0.45 : dmgRatio < 0.45 ? 0.38 : dmgRatio < 0.78 ? 0.16 : 0;
          }
          if (node.accentMat) {
            node.accentMat.emissiveIntensity = 0.24 + (1 - dmgRatio) * 0.75;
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

    // Smooth camera tracking + key-moment zoom/focus + screen shake
    const focusZShift =
      isTransforming
        ? (pWZ - this.camCenterZ) * 0.34
        : this.portalFocusTimer > 0
        ? -1.65 * Math.sin((this.portalFocusTimer / 1.15) * Math.PI)
        : this.bossIntroTimer > 0
        ? -0.95 * Math.sin((this.bossIntroTimer / 1.25) * Math.PI)
        : 0;
    const targetLeadX = isTransforming ? pWX * 0.48 : pWX * 0.22;
    const targetLeadZ = this.camCenterZ + (pWZ - this.camCenterZ) * 0.28 + focusZShift;
    this.smoothCamTargetX += (targetLeadX - this.smoothCamTargetX) * 0.14;
    this.smoothCamTargetZ += (targetLeadZ - this.smoothCamTargetZ) * 0.14;

    const desiredZoom =
      isTransforming
        ? 0.88 + Math.abs(0.5 - transformProg) * 0.06
        : this.finisherFlashTimer > 0
        ? 0.9
        : this.bossIntroTimer > 0
        ? 0.93
        : this.portalFocusTimer > 0
        ? 0.94
        : this.roomEnterTimer > 0
        ? 1.03 - (1 - this.roomEnterTimer / 0.62) * 0.03
        : 1.0;
    this.smoothCamZoom += (desiredZoom - this.smoothCamZoom) * 0.12;

    const shakeX = payload.shakeTimer > 0 ? (Math.random() - 0.5) * 0.24 : 0;
    const shakeZ = payload.shakeTimer > 0 ? (Math.random() - 0.5) * 0.24 : 0;

    const elevRad = THREE.MathUtils.degToRad(51.5);
    const activeDist = this.camDist * this.smoothCamZoom;
    const camY = activeDist * Math.sin(elevRad);
    const camZOffset = activeDist * Math.cos(elevRad);
    this.camera.position.set(
      this.smoothCamTargetX + shakeX,
      camY,
      this.smoothCamTargetZ + camZOffset + shakeZ
    );
    this.camera.lookAt(this.smoothCamTargetX, 0.35, this.smoothCamTargetZ - 0.5);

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

    // 1. Player Rig + behind-body phase aura light + projected HP bar + crimson hurt vignette
    if (payload.hudOverlay.hurtVignette) {
      const hurtOp =
        payload.player.hitFlashTimer > 0
          ? Math.min(0.75, (payload.player.hitFlashTimer / 0.22) * 0.72)
          : 0;
      payload.hudOverlay.hurtVignette.style.opacity = hurtOp.toFixed(2);
    }

    const playerClimbY =
      (payload.stairClimbProgress || 0) * 1.65 - (payload.playerSinkY || 0);
    this.playerAuraLight.position.set(pWX, 0.55 + playerClimbY, pWZ - 0.55);
    if (isTransforming) {
      this.playerAuraLight.color.set(transformColor);
      this.playerAuraLight.intensity = 2.6 + Math.sin(transformProg * Math.PI) * 2.4;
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
    if (this.playerRig) {
      this.animateRig(this.playerRig, {
        worldX: pWX,
        worldY: playerClimbY,
        worldZ: pWZ,
        facingAngle: payload.player.facingAngle,
        walkPhase: payload.player.walkPhase,
        isMoving: payload.player.isMoving,
        attackAnimTimer: payload.player.attackAnimTimer,
        hitFlashTimer: payload.player.hitFlashTimer,
        animTime: payload.animTime,
        isPlayer: true,
        portalOpen: payload.portalOpen,
        dashTimer: payload.player.dashTimer,
        invulnTimer: payload.player.invulnTimer,
        shieldCharges: payload.player.shieldCharges,
        isTransforming,
        transformProgress: transformProg,
        inWater: Boolean(payload.player.inWater),
        inQuicksand: Boolean(payload.player.inQuicksand),
        burning: Boolean(payload.player.burning),
        isSlidingIce: Boolean(payload.player.isSlidingIce),
      });

      const bar = payload.hudOverlay.playerBarWrap;
      const fill = payload.hudOverlay.playerHpFill;
      if (bar) {
        const tallOffset = Math.max(0, (this.playerRig.baseScale - 0.96) * 0.42);
        const scr = this.projectToScreen(pWX, 2.48 + tallOffset + playerClimbY, pWZ);
        bar.style.display = scr.visible ? 'flex' : 'none';
        bar.style.transform = `translate3d(${scr.x.toFixed(1)}px, ${scr.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
      if (fill) {
        fill.style.width = `${Math.max(
          0,
          Math.min(100, (payload.player.hp / Math.max(1, payload.player.maxHp)) * 100)
        ).toFixed(1)}%`;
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
    if (payload.player.dashTimer > 0) {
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
        ghost.group.scale.setScalar(baseScale);
        if (trailHex) {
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

    // 2. Mini Pet Rig
    if (this.petRig && payload.pet) {
      const petWX = this.toWorldX(payload.pet.x);
      const petWZ = this.toWorldZ(payload.pet.y);
      this.petRig.root.position.set(petWX, 0, petWZ);
      this.petRig.shadowDisc.position.y = 0.018;
      this.petRig.bodyPivot.position.y = 0.03 + Math.sin(payload.animTime * 5.2) * 0.09;
      this.petRig.bodyPivot.rotation.y = -payload.pet.angle + Math.PI * 0.5;
      const pScale = payload.pet.castFlashTimer > 0 ? 1.2 : 1.0;
      this.petRig.bodyPivot.scale.setScalar(pScale);

      if (payload.pet.shockwaveTimer > 0) {
        const prog = 1 - payload.pet.shockwaveTimer / 0.42;
        const swWX = this.toWorldX(payload.pet.shockwaveX);
        const swWZ = this.toWorldZ(payload.pet.shockwaveY);
        this.petRig.shockwaveRing.visible = true;
        this.petRig.shockwaveRing.position.set(swWX - petWX, 0.05, swWZ - petWZ);
        this.petRig.shockwaveRing.scale.setScalar(1.5 + prog * 4.5);
        (this.petRig.shockwaveRing.material as THREE.MeshBasicMaterial).opacity =
          Math.max(0, 1 - prog);
      } else {
        this.petRig.shockwaveRing.visible = false;
      }
    }

    // 3. Enemies & Bosses Rigs + Projected HP bars
    let lockWX = 0;
    let lockWZ = 0;
    let lockRadius = 0;
    let hasLock = false;

    for (const e of payload.enemies) {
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
        const stagPetRatio = e.staggerTimer && e.staggerTimer > 0 ? Math.min(1, e.staggerTimer / 0.32) : 0;
        const petTelCoil = eTeleProg > 0 ? Math.sin(eTeleProg * Math.PI * 0.5) : 0;
        pr.root.position.set(eWX, 0, eWZ);
        pr.shadowDisc.position.y = 0.018;
        const petY = e.frozen
          ? 0.04
          : 0.03 +
            Math.max(0, Math.sin(payload.animTime * 6.4 + e.id) * 0.09) +
            (e.attackAnimTimer > 0 ? 0.14 : 0) -
            petTelCoil * 0.05;
        pr.bodyPivot.position.y = petY;
        pr.shadowDisc.scale.setScalar(Math.max(0.62, 1 - petY * 0.24));
        pr.bodyPivot.rotation.y = Math.PI * 0.5 - e.facingAngle;
        pr.bodyPivot.rotation.x =
          (petEntry.role === 'flanker' ? 0.16 : 0.04) -
          petTelCoil * 0.22 -
          hitPetRatio * 0.24 -
          stagPetRatio * 0.15;
        const pScale =
          petEntry.baseScale *
          (hitPetRatio > 0 ? 1.16 : e.attackAnimTimer > 0 ? 1.12 : petTelCoil > 0 ? 1 + petTelCoil * 0.1 : 1.0);
        pr.bodyPivot.scale.set(
          pScale * (1 + hitPetRatio * 0.08 + petTelCoil * 0.06),
          pScale * (1 - hitPetRatio * 0.07 - petTelCoil * 0.08),
          pScale * (1 + hitPetRatio * 0.08 + petTelCoil * 0.06)
        );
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
          pr.shockwaveRing.visible = true;
          pr.shockwaveRing.position.set(0, 0.055, 0);
          pr.shockwaveRing.scale.setScalar(1.35 + swProg * 3.0);
          (pr.shockwaveRing.material as THREE.MeshBasicMaterial).opacity = Math.max(
            0,
            (1 - swProg) * 0.85
          );
        } else {
          pr.shockwaveRing.visible = false;
        }
      } else {
        const rig = this.enemyRigs.get(e.id);
        if (rig) {
          this.animateRig(rig, {
            worldX: eWX,
            worldZ: eWZ,
            facingAngle: e.facingAngle,
            walkPhase: e.walkPhase,
            isMoving: Math.hypot(e.vx, e.vy) > 10,
            attackAnimTimer: e.attackAnimTimer,
            hitFlashTimer: e.hitFlashTimer,
            animTime: payload.animTime,
            bossPhase2: e.bossPhase2,
            isFrozen: Boolean(e.frozen),
            staggerTimer: e.staggerTimer,
            telegraphKind: e.telegraphKind,
            telegraphProg: eTeleProg,
            telegraphColor: e.telegraphColor,
          });
        }
      }

      const barInfo = payload.hudOverlay.enemyBars.get(e.id);
      if (barInfo) {
        const headY = e.isBoss ? 3.12 : e.isEnemyPet ? 2.12 : e.isElite ? 2.48 : 2.24;
        const scr = this.projectToScreen(eWX, headY, eWZ);
        if (barInfo.wrap) {
          barInfo.wrap.style.display = scr.visible ? 'flex' : 'none';
          barInfo.wrap.style.transform = `translate3d(${scr.x.toFixed(1)}px, ${scr.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
        if (barInfo.hpFill) {
          barInfo.hpFill.style.width = `${Math.max(
            0,
            Math.min(100, (e.hp / Math.max(1, e.maxHp)) * 100)
          ).toFixed(1)}%`;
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
        disposeGroup3D(dying.rig.root);
        this.dyingEnemyRigs.delete(id);
        continue;
      }
      const prog = 1 - dying.life / Math.max(0.05, dying.maxLife);
      const easeOut = 1 - Math.pow(1 - prog, 2);
      dying.rig.proceduralGroup.rotation.x = -easeOut * Math.PI * 0.48;
      dying.rig.bodyPivot.position.y = -easeOut * 0.28;
      const scl = dying.rig.baseScale * Math.max(0.24, 1 - easeOut * 0.72);
      dying.rig.bodyPivot.scale.setScalar(scl);
      dying.rig.shadowDisc.scale.setScalar(dying.rig.baseScale * Math.max(0.18, 1 - easeOut * 0.82));
      dying.rig.auraRing.visible = false;
      dying.rig.auraShell.visible = false;
      applyRigExpression3D(dying.rig, 'hit', payload.animTime);
    }
    for (const [id, dying] of this.dyingPetRigs.entries()) {
      dying.life -= dt;
      if (dying.life <= 0) {
        this.entitiesGroup.remove(dying.rig.root);
        disposeGroup3D(dying.rig.root);
        this.dyingPetRigs.delete(id);
        continue;
      }
      const prog = 1 - dying.life / Math.max(0.05, dying.maxLife);
      const easeOut = 1 - Math.pow(1 - prog, 2);
      dying.rig.bodyPivot.rotation.x = -easeOut * Math.PI * 0.45;
      dying.rig.bodyPivot.position.y = -easeOut * 0.16;
      dying.rig.bodyPivot.scale.setScalar(dying.baseScale * Math.max(0.22, 1 - easeOut * 0.76));
      dying.rig.shadowDisc.scale.setScalar(Math.max(0.2, 1 - easeOut * 0.8));
      dying.rig.shockwaveRing.visible = false;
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
        beam.group.visible = true;
        beam.group.position.set(this.toWorldX(e.x), 0.72, this.toWorldZ(e.y));
        beam.group.rotation.set(0, -e.sweepAngle, 0);
        const pulseScale = 1 + Math.sin(payload.animTime * 28) * 0.16;
        beam.group.scale.set(380 * WORLD_SCALE, pulseScale, pulseScale);
        const beamCol = e.telegraphColor || '#EF4444';
        beam.glowMat.color.set(beamCol);
        beam.sheathMat.color.set(beamCol);
        placeLane(e.x, e.y, e.sweepAngle, 380, 26, beamCol, 0.42);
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
      const dropY = 0.45 + Math.pow(remRatio, 1.35) * 16.5;
      slot.boulder.position.y = dropY;
      slot.boulder.rotation.set(payload.animTime * 5.2 + i, payload.animTime * 4.1, 0);
      const bScale = 0.78 + prog * 0.35;
      slot.boulder.scale.setScalar(bScale);
      slot.flameMat.opacity = 0.55 + prog * 0.4;
    }
    for (let i = mCount; i < this.meteorPool.length; i += 1) {
      this.meteorPool[i].group.visible = false;
    }

    // 6. Pooled 3D Anime Projectiles (curved slashes, spinning chakra orbs, ki lances + luminous energy wakes)
    const pCount = Math.min(payload.projectiles.length, this.projectilePool.length);
    for (let i = 0; i < pCount; i += 1) {
      const pr = payload.projectiles[i];
      const slot = this.projectilePool[i];
      slot.group.visible = true;
      slot.group.position.set(this.toWorldX(pr.x), 0.72, this.toWorldZ(pr.y));
      const ang = Math.atan2(pr.vy, pr.vx);
      slot.group.rotation.set(0, -ang + Math.PI * 0.5, 0);
      const rW = pr.radius * WORLD_SCALE;

      if (pr.style === 'sword_crescent' || pr.style === 'flame_arc') {
        slot.core.visible = true;
        slot.glow.visible = true;
        slot.tail.visible = true;
        slot.ring.visible = false;
        slot.slash.visible = true;
        slot.group.scale.set(rW * 1.95, rW * 0.95, rW * 1.35);
      } else if (pr.style === 'rasengan_kunai' || pr.style === 'meteor_orb') {
        slot.core.visible = true;
        slot.glow.visible = true;
        slot.tail.visible = true;
        slot.ring.visible = true;
        slot.ring.rotation.set(payload.animTime * 8 + i, payload.animTime * 6, 0);
        slot.slash.visible = false;
        slot.group.scale.set(rW * 1.4, rW * 1.4, rW * 1.4);
      } else if (
        pr.style === 'ki_beam' ||
        pr.style === 'lightning_spear' ||
        pr.style === 'shadow_dagger'
      ) {
        slot.core.visible = true;
        slot.glow.visible = true;
        slot.tail.visible = true;
        slot.ring.visible = false;
        slot.slash.visible = false;
        slot.group.scale.set(rW * 1.18, rW * 1.08, rW * 2.55);
      } else {
        slot.core.visible = true;
        slot.glow.visible = true;
        slot.tail.visible = true;
        slot.ring.visible = false;
        slot.slash.visible = false;
        slot.group.scale.set(rW * 1.42, rW * 1.42, rW * 1.42);
      }
      slot.coreMat.color.set(pr.coreColor);
      slot.glowMat.color.set(pr.color);
      slot.tailMat.color.set(pr.color);
    }
    for (let i = pCount; i < this.projectilePool.length; i += 1) {
      this.projectilePool[i].group.visible = false;
    }

    // 7. Pooled 3D Particles
    const ptCount = Math.min(payload.particles.length, this.particlePool.length);
    for (let i = 0; i < ptCount; i += 1) {
      const pt = payload.particles[i];
      const slot = this.particlePool[i];
      slot.mesh.visible = true;
      slot.mesh.position.set(this.toWorldX(pt.x), 0.55, this.toWorldZ(pt.y));
      const s = Math.max(0.08, pt.radius * WORLD_SCALE * 1.25);
      slot.mesh.scale.setScalar(s);
      slot.mat.color.set(pt.color);
      slot.mat.opacity = Math.max(0, pt.life / pt.maxLife);
    }
    for (let i = ptCount; i < this.particlePool.length; i += 1) {
      this.particlePool[i].mesh.visible = false;
    }

    // 7b. Pooled 3D Enemy KO Shockwave Bursts
    for (let i = 0; i < this.koBurstPool.length; i += 1) {
      const b = this.koBurstPool[i];
      if (b.life > 0) {
        b.life = Math.max(0, b.life - dt);
        const prog = 1 - b.life / Math.max(0.1, b.maxLife);
        b.group.visible = b.life > 0.01;
        const ringExpand = 0.7 + prog * 2.2;
        b.group.children[0].scale.set(ringExpand, ringExpand, 1);
        b.group.children[1].scale.set(1 - prog * 0.4, 0.7 + prog * 1.1, 1 - prog * 0.4);
        b.ringMat.opacity = Math.max(0, (1 - prog) * 0.85);
        b.pillarMat.opacity = Math.max(0, (1 - prog) * 0.6);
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

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.resetDynamicPools();

    disposeGroup3D(this.scene);

    if (this.playerRig) {
      disposeGroup3D(this.playerRig.root);
      this.playerRig = null;
    }
    if (this.petRig) {
      disposeGroup3D(this.petRig.root);
      this.petRig = null;
    }
    for (const rig of this.enemyRigs.values()) {
      disposeGroup3D(rig.root);
    }
    this.enemyRigs.clear();
    for (const d of this.dyingEnemyRigs.values()) {
      disposeGroup3D(d.rig.root);
    }
    this.dyingEnemyRigs.clear();
    for (const entry of this.enemyPetRigs.values()) {
      disposeGroup3D(entry.rig.root);
    }
    this.enemyPetRigs.clear();
    for (const d of this.dyingPetRigs.values()) {
      disposeGroup3D(d.rig.root);
    }
    this.dyingPetRigs.clear();

    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.mountEl) {
      this.mountEl.removeChild(this.renderer.domElement);
    }
  }
}
