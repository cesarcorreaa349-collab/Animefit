import * as THREE from 'three';
import {
  getPetUniqueSignature,
  type MiniPetDef,
  type PetAnimStyle,
} from '../data/petsCatalog';
import type {
  ChibiBackGear,
  ChibiEyeShape,
  ChibiFacialMark,
  ChibiHairStyle,
  ChibiHandItem,
  ChibiHeadgear,
  ChibiOutfitStyle,
  ChibiVisualProfile,
} from '../data/roomVisualCatalog';
import type { AnimeAccessoryDef } from '../types/animefit';
import type { TechPoseId } from '../data/roomTowerTechniques';
import {
  createConformingFaceShieldGeo,
  getFaceAtlasTexture512,
  isCachedFaceAtlasTexture,
  releaseFaceAtlasTextures,
  resolveCharacterFaceProfile,
  retainFaceAtlasTextures,
} from './characterFaceAtlas';
import {
  evaluateVictoryStunt3D,
  type VictoryHoldArchetype,
  type VictoryStuntPoseOutput,
} from './victoryStunts3D';

const _victoryPoseOut: VictoryStuntPoseOutput = {
  bodyX: 0,
  bodyY: 0.72,
  bodyZ: 0,
  bodyRotX: 0,
  bodyRotY: 0,
  bodyRotZ: 0,
  scaleX: 1,
  scaleY: 1,
  scaleZ: 1,
  torsoX: 0,
  torsoY: 0,
  torsoZ: 0,
  headX: 0,
  headY: 0,
  headZ: 0,
  lArmX: 0,
  lArmY: 0,
  lArmZ: 0,
  lForeX: 0,
  lForeY: 0,
  lForeZ: 0,
  rArmX: 0,
  rArmY: 0,
  rArmZ: 0,
  rForeX: 0,
  rForeY: 0,
  rForeZ: 0,
  lLegX: 0,
  lLegY: 0,
  lLegZ: 0,
  lShinX: 0,
  rLegX: 0,
  rLegY: 0,
  rLegZ: 0,
  rShinX: 0,
};

export type SemiChibiRoleKind =
  | 'player'
  | 'normal'
  | 'chaser'
  | 'shooter'
  | 'dasher'
  | 'tank'
  | 'elite'
  | 'boss';

export type SemiChibiExpression =
  | 'idle'
  | 'charging'
  | 'attack'
  | 'special'
  | 'hurt'
  | 'low_hp'
  | 'guard'
  | 'smirk'
  | 'ko'
  | 'victory';

export type SemiChibiFlashMat =
  | THREE.MeshToonMaterial
  | THREE.MeshStandardMaterial
  | THREE.MeshPhysicalMaterial;

export interface SemiChibiRig3D {
  root: THREE.Group;
  proceduralGroup: THREE.Group;
  bodyGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  leftForearmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  leftShinPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  rightShinPivot: THREE.Group;
  hairPivot: THREE.Group;
  hairLocks: THREE.Object3D[];
  clothPanels: THREE.Object3D[];
  backGearPivot: THREE.Group;
  handWeaponPivot: THREE.Group;
  auraRing: THREE.Mesh;
  auraShell: THREE.Mesh;
  kiChargeAura: THREE.Group;
  chargeOrb: THREE.Mesh;
  shadowMesh: THREE.Mesh;
  roleHalo?: THREE.Mesh;
  isBoss: boolean;
  isElite: boolean;
  isPlayer: boolean;
  charId: string;
  auraColor: string;
  stageIndex: number;
  hover: boolean;
  bobSpeed: number;
  bobAmp: number;
  leanFactor: number;
  baseScale: number;
  materialsToFlash: SemiChibiFlashMat[];
  baseEmissiveColors: THREE.Color[];
  baseEmissiveIntensities: number[];
  expressionNodes: {
    faceMat: THREE.MeshBasicMaterial;
    faceMesh: THREE.Mesh;
    atlasTextures: Record<SemiChibiExpression, THREE.Texture>;
    profileId: string;
    current: SemiChibiExpression;
  };
}

export interface SemiChibiAnimParams {
  time: number;
  vx: number;
  vy: number;
  facingAngle: number;
  walkPhase: number;
  attackAnimTimer: number;
  hitFlashTimer: number;
  telegraphRatio: number;
  isChargingKi?: boolean;
  isDashing?: boolean;
  frozen?: boolean;
  staggerTimer?: number;
  sinkY?: number;
  bossPhase2?: boolean;
  justDodgeFlashTimer?: number;
  ultimateBlastTimer?: number;
  transformTimer?: number;
  transformColor?: string;
  attackTier?: 0 | 1 | 2 | 3;
  isJustDodging?: boolean;
  isGenkidama?: boolean;
  overheadOrbTimer?: number;
  overheadOrbColor?: string;
  isArenaLocomotion?: boolean;
  techPoseId?: TechPoseId;
  techCastPhase?: 'none' | 'windup' | 'release';
  techCastProgress?: number;
  techAccentColor?: string;
  dt?: number;
  lookAngle?: number;
  hitFromAngle?: number;
  roundPose?: 'none' | 'victory' | 'defeat';
  victoryPoseOverride?: VictoryHoldArchetype;
  hpRatio?: number;
  isGuarding?: boolean;
}

export interface SemiChibiPetRig3D {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
  earL: THREE.Group;
  earR: THREE.Group;
  tailGroup: THREE.Group;
  castSpark: THREE.Mesh;
  auraRing: THREE.Mesh;
  shadowMesh: THREE.Mesh;
  orbitColor: string;
  secondaryColor: string;
  animStyle: PetAnimStyle;
  signatureSeed: number;
  isFlying: boolean;
  bobAmp: number;
  materialsToFlash: SemiChibiFlashMat[];
  baseEmissiveColors: THREE.Color[];
}

// ============================================================================
// PROCEDURAL DATATEXTURES (ZERO HTML <canvas> ELEMENT USED ANYWHERE)
// ============================================================================

const TOON_RAMP_CACHE = new Map<number, THREE.DataTexture>();
const GLOW_TEX_CACHE = new Map<string, THREE.DataTexture>();
const STONE_TEX_CACHE = new Map<string, THREE.DataTexture>();
const MATERIAL_BUMP_CACHE = new Map<string, THREE.DataTexture>();

function getMaterialBumpTex(kind: 'hair' | 'cloth' | 'boot'): THREE.DataTexture {
  const cached = MATERIAL_BUMP_CACHE.get(kind);
  if (cached) return cached;
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let v = 128;
      if (kind === 'hair') {
        // Fine vertical anime hair strand grooves
        const strand = Math.sin(x * 0.92 + Math.sin(y * 0.14) * 0.7) * 44;
        const fine = (hash2i(x, y >> 1, 91) - 0.5) * 28;
        v = Math.max(0, Math.min(255, Math.round(128 + strand + fine)));
      } else if (kind === 'cloth') {
        // Subtle woven martial-arts cotton linen texture
        const warp = Math.sin(x * 1.55) * 22;
        const weft = Math.sin(y * 1.55 + (x % 2) * 1.1) * 18;
        const grain = (hash2i(x, y, 47) - 0.5) * 20;
        v = Math.max(0, Math.min(255, Math.round(128 + warp + weft + grain)));
      } else {
        // Fine pebbled satin leather boot grain
        const cell = (hash2i(x >> 1, y >> 1, 213) - 0.5) * 46;
        const micro = (hash2i(x, y, 311) - 0.5) * 22;
        v = Math.max(0, Math.min(255, Math.round(128 + cell + micro)));
      }
      const idx = (y * size + x) * 4;
      data[idx] = v;
      data[idx + 1] = v;
      data[idx + 2] = v;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(kind === 'cloth' ? 3 : 2, kind === 'hair' ? 1 : 2);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  MATERIAL_BUMP_CACHE.set(kind, tex);
  return tex;
}

function hash2i(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

export function getToonRampTexture(steps: 3 | 4 = 4): THREE.DataTexture {
  const cached = TOON_RAMP_CACHE.get(steps);
  if (cached) return cached;

  const data = new Uint8Array(steps * 4);
  const values =
    steps === 3 ? [76, 168, 255] : [64, 130, 198, 255];
  for (let i = 0; i < steps; i += 1) {
    const v = values[i];
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, steps, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  TOON_RAMP_CACHE.set(steps, tex);
  return tex;
}

export function getSoftShadowDataTexture(): THREE.DataTexture {
  const key = 'soft_shadow';
  const cached = GLOW_TEX_CACHE.get(key);
  if (cached) return cached;

  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = (x / (size - 1)) * 2 - 1;
      const ny = (y / (size - 1)) * 2 - 1;
      const d = Math.min(1, Math.hypot(nx, ny));
      const alpha = Math.pow(Math.max(0, 1 - d), 1.85) * 0.72;
      const idx = (y * size + x) * 4;
      data[idx] = 4;
      data[idx + 1] = 6;
      data[idx + 2] = 14;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  GLOW_TEX_CACHE.set(key, tex);
  return tex;
}

export function getRadialGlowDataTexture(mode: 'ring' | 'orb' | 'star' = 'ring'): THREE.DataTexture {
  const key = `glow_${mode}`;
  const cached = GLOW_TEX_CACHE.get(key);
  if (cached) return cached;

  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = (x / (size - 1)) * 2 - 1;
      const ny = (y / (size - 1)) * 2 - 1;
      const d = Math.hypot(nx, ny);
      let a = 0;
      if (mode === 'ring') {
        const ringBand = Math.exp(-Math.pow((d - 0.76) / 0.14, 2));
        const innerSoft = Math.max(0, 1 - d) * 0.28;
        a = d > 1 ? 0 : Math.min(1, ringBand * 0.92 + innerSoft);
      } else if (mode === 'star') {
        const ax = Math.abs(nx);
        const ay = Math.abs(ny);
        const core = Math.exp(-d * d * 18.0);
        const spikeH = Math.exp(-ay * ay * 90.0) * Math.pow(Math.max(0, 1 - ax), 1.65);
        const spikeV = Math.exp(-ax * ax * 90.0) * Math.pow(Math.max(0, 1 - ay), 1.65);
        const rx = (nx + ny) * 0.7071;
        const ry = (nx - ny) * 0.7071;
        const diagA = Math.exp(-ry * ry * 120.0) * Math.pow(Math.max(0, 1 - Math.abs(rx)), 2.6) * 0.55;
        const diagB = Math.exp(-rx * rx * 120.0) * Math.pow(Math.max(0, 1 - Math.abs(ry)), 2.6) * 0.55;
        a = d > 1 ? 0 : Math.min(1, core * 0.98 + spikeH * 0.92 + spikeV * 0.92 + diagA + diagB);
      } else {
        a = d > 1 ? 0 : Math.pow(Math.max(0, 1 - d), 1.5);
      }
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(a * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  GLOW_TEX_CACHE.set(key, tex);
  return tex;
}

export function getStoneAlbedoDataTexture(
  baseHex: string,
  altHex: string,
  crackHex: string,
  seed = 17
): THREE.DataTexture {
  const key = `stone_alb_${baseHex}_${altHex}_${crackHex}_${seed}`;
  const cached = STONE_TEX_CACHE.get(key);
  if (cached) return cached;

  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const cBase = new THREE.Color(baseHex);
  const cAlt = new THREE.Color(altHex);
  const cCrack = new THREE.Color(crackHex);
  const cTmp = new THREE.Color();

  for (let y = 0; y < size; y += 1) {
    const row = Math.floor(y / 32);
    const offset = row % 2 === 1 ? 16 : 0;
    const ly = y % 32;
    for (let x = 0; x < size; x += 1) {
      const sx = (x + offset) % size;
      const col = Math.floor(sx / 32);
      const lx = sx % 32;

      const tileHash = hash2i(col, row, seed);
      const grain = hash2i(x >> 1, y >> 1, seed + 71) * 0.08 - 0.04;
      const fine = hash2i(x, y, seed + 193) * 0.05 - 0.025;

      cTmp.copy(cBase).lerp(cAlt, tileHash * 0.65);

      const isSeam = lx <= 1 || lx >= 31 || ly <= 1 || ly >= 31;
      const edgeBevel = lx === 2 || ly === 2 ? 0.06 : lx === 30 || ly === 30 ? -0.05 : 0;
      const chipNoise = hash2i(col * 3 + Math.floor(lx / 6), row * 3 + Math.floor(ly / 6), seed + 307);
      const isCrack = chipNoise > 0.93 && (lx + ly) % 7 === 0;

      if (isSeam) {
        cTmp.copy(cCrack).multiplyScalar(0.88);
      } else if (isCrack) {
        cTmp.lerp(cCrack, 0.55);
      } else {
        cTmp.offsetHSL(0, 0, grain + fine + edgeBevel);
      }

      const idx = (y * size + x) * 4;
      data[idx] = Math.min(255, Math.max(0, Math.round(cTmp.r * 255)));
      data[idx + 1] = Math.min(255, Math.max(0, Math.round(cTmp.g * 255)));
      data[idx + 2] = Math.min(255, Math.max(0, Math.round(cTmp.b * 255)));
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  STONE_TEX_CACHE.set(key, tex);
  return tex;
}

export function getStoneBumpDataTexture(seed = 29): THREE.DataTexture {
  const key = `stone_bump_${seed}`;
  const cached = STONE_TEX_CACHE.get(key);
  if (cached) return cached;

  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    const row = Math.floor(y / 32);
    const offset = row % 2 === 1 ? 16 : 0;
    const ly = y % 32;
    for (let x = 0; x < size; x += 1) {
      const sx = (x + offset) % size;
      const lx = sx % 32;
      const isSeam = lx <= 1 || lx >= 31 || ly <= 1 || ly >= 31;
      const grain = hash2i(x >> 1, y >> 1, seed) * 32;
      const v = isSeam ? 38 : Math.min(255, Math.max(95, Math.round(176 + grain - 16)));
      const idx = (y * size + x) * 4;
      data[idx] = v;
      data[idx + 1] = v;
      data[idx + 2] = v;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  STONE_TEX_CACHE.set(key, tex);
  return tex;
}

// ============================================================================
// SCULPTED 3D GEOMETRY BUILDERS (ZERO PRIMITIVE GEOMETRIES)
// ============================================================================

export function createSculptedLoftGeo(
  profile: Array<{ y: number; rx: number; rz: number; zOff?: number }>,
  radialSegs = 14
): THREE.BufferGeometry {
  const rings = profile.length;
  const cols = radialSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rings; r += 1) {
    const p = profile[r];
    const v = rings > 1 ? r / (rings - 1) : 0;
    const zOff = p.zOff ?? 0;
    for (let c = 0; c < cols; c += 1) {
      const u = c / radialSegs;
      const ang = u * Math.PI * 2;
      const x = Math.cos(ang) * p.rx;
      const z = Math.sin(ang) * p.rz + zOff;
      positions.push(x, p.y, z);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < rings - 1; r += 1) {
    for (let c = 0; c < radialSegs; c += 1) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, d, b);
      indices.push(b, d, e);
    }
  }

  // Bottom cap
  const p0 = profile[0];
  if (p0.rx > 0.002 || p0.rz > 0.002) {
    const botCenterIdx = positions.length / 3;
    positions.push(0, p0.y, p0.zOff ?? 0);
    uvs.push(0.5, 0);
    for (let c = 0; c < radialSegs; c += 1) {
      indices.push(botCenterIdx, c + 1, c);
    }
  }

  // Top cap
  const pLast = profile[rings - 1];
  if (pLast.rx > 0.002 || pLast.rz > 0.002) {
    const topCenterIdx = positions.length / 3;
    const rowStart = (rings - 1) * cols;
    positions.push(0, pLast.y, pLast.zOff ?? 0);
    uvs.push(0.5, 1);
    for (let c = 0; c < radialSegs; c += 1) {
      indices.push(topCenterIdx, rowStart + c, rowStart + c + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createSculptedSlabGeo(
  w: number,
  h: number,
  d: number,
  bevel = 0.04,
  cornerRadius = 0.08
): THREE.BufferGeometry {
  const hw = Math.max(0.02, w * 0.5 - bevel);
  const hd = Math.max(0.02, d * 0.5 - bevel);
  const cr = Math.min(cornerRadius, hw * 0.45, hd * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + cr, -hd);
  shape.lineTo(hw - cr, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + cr);
  shape.lineTo(hw, hd - cr);
  shape.quadraticCurveTo(hw, hd, hw - cr, hd);
  shape.lineTo(-hw + cr, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - cr);
  shape.lineTo(-hw, -hd + cr);
  shape.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);

  const depth = Math.max(0.015, h - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0.002,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

export function createSculptedOrbGeo(
  rx: number,
  ry: number,
  rz: number,
  segU = 16,
  segV = 12
): THREE.BufferGeometry {
  const uSegs = Math.max(segU, 14);
  const vSegs = Math.max(segV, 10);
  const profile: Array<{ y: number; rx: number; rz: number }> = [];
  for (let i = 0; i <= vSegs; i += 1) {
    const t = i / vSegs;
    const phi = t * Math.PI;
    const s = Math.sin(phi);
    const c = -Math.cos(phi);
    profile.push({
      y: c * ry,
      rx: Math.max(0.001, s * rx),
      rz: Math.max(0.001, s * rz),
    });
  }
  return createSculptedLoftGeo(profile, uSegs);
}

export function createSculptedSpireGeo(
  baseRx: number,
  baseRz: number,
  height: number,
  sides = 12,
  curveBias = 0.04
): THREE.BufferGeometry {
  // Plump, curved, smooth anime vinyl lock (never a flat 6-sided pyramid!)
  const smoothSides = Math.max(sides, 10);
  const rings: Array<{ y: number; rx: number; rz: number; zOff?: number }> = [
    { y: -height * 0.03, rx: baseRx * 0.78, rz: baseRz * 0.78, zOff: 0 },
    { y: height * 0.08, rx: baseRx * 1.04, rz: baseRz * 1.02, zOff: curveBias * 0.08 },
    { y: height * 0.24, rx: baseRx * 0.96, rz: baseRz * 0.95, zOff: curveBias * 0.22 },
    { y: height * 0.44, rx: baseRx * 0.79, rz: baseRz * 0.8, zOff: curveBias * 0.44 },
    { y: height * 0.65, rx: baseRx * 0.56, rz: baseRz * 0.58, zOff: curveBias * 0.68 },
    { y: height * 0.84, rx: baseRx * 0.3, rz: baseRz * 0.32, zOff: curveBias * 0.9 },
    { y: height * 0.96, rx: baseRx * 0.1, rz: baseRz * 0.11, zOff: curveBias * 0.99 },
    { y: height, rx: 0.004, rz: 0.004, zOff: curveBias },
  ];
  return createSculptedLoftGeo(rings, smoothSides);
}

export function createSculptedRingGeo(
  majorR: number,
  tubeR: number,
  radialSegs = 22,
  flattenY = 0.55
): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < radialSegs; i += 1) {
    const a = (i / radialSegs) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * majorR, 0, Math.sin(a) * majorR));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  const geo = new THREE.TubeGeometry(curve, radialSegs * 2, tubeR, 7, true);
  if (flattenY !== 1) {
    geo.scale(1, flattenY, 1);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createSculptedDiscPlateGeo(
  rx: number,
  rz: number,
  thickness = 0.04,
  segs = 18
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < segs; i += 1) {
    const a = (i / segs) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * rz;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.008, thickness),
    bevelEnabled: thickness > 0.015,
    bevelThickness: thickness * 0.22,
    bevelSize: thickness * 0.22,
    bevelSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

export function createSculptedCrescentGeo(
  radius: number,
  thickness = 0.045
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, radius);
  shape.quadraticCurveTo(radius * 0.95, radius * 0.4, radius * 0.72, -radius * 0.75);
  shape.quadraticCurveTo(radius * 0.35, -radius * 0.12, 0, radius * 0.28);
  shape.quadraticCurveTo(-radius * 0.35, -radius * 0.12, -radius * 0.72, -radius * 0.75);
  shape.quadraticCurveTo(-radius * 0.95, radius * 0.4, 0, radius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.35,
    bevelSize: thickness * 0.25,
    bevelSegments: 1,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

export function createSculptedBoltGeo(length = 0.72, width = 0.12): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, length * 0.5);
  shape.lineTo(width, length * 0.12);
  shape.lineTo(width * 0.25, length * 0.1);
  shape.lineTo(width * 1.15, -length * 0.22);
  shape.lineTo(width * 0.12, -length * 0.2);
  shape.lineTo(0, -length * 0.5);
  shape.lineTo(-width * 0.75, -length * 0.1);
  shape.lineTo(-width * 0.22, -length * 0.08);
  shape.lineTo(-width * 0.9, length * 0.22);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width * 0.45,
    bevelEnabled: true,
    bevelThickness: width * 0.15,
    bevelSize: width * 0.12,
    bevelSegments: 1,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

export function createSculptedBladeGeo(
  length = 0.78,
  width = 0.075,
  curve = 0.04
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.45, 0);
  shape.lineTo(width * 0.45, 0);
  shape.quadraticCurveTo(width * 0.48 + curve, length * 0.58, curve * 1.4, length);
  shape.quadraticCurveTo(-width * 0.2 + curve * 0.4, length * 0.65, -width * 0.45, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width * 0.28,
    bevelEnabled: true,
    bevelThickness: width * 0.14,
    bevelSize: width * 0.1,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -width * 0.14);
  geo.computeVertexNormals();
  return geo;
}

export function createSculptedAnimeHeadGeo(
  headShape: ChibiVisualProfile['headShape'] = 'balanced'
): THREE.BufferGeometry {
  const jawWidth =
    headShape === 'sharp_v'
      ? 0.8
      : headShape === 'square_jaw'
      ? 1.08
      : headShape === 'slender_oval'
      ? 0.86
      : 0.92;
  const chinZ =
    headShape === 'sharp_v'
      ? 0.052
      : headShape === 'square_jaw'
      ? 0.032
      : 0.036;

  // Sculpted anime warrior head (13-ring x 26-segment loft, crisp jawline differentiation)
  const profile: Array<{ y: number; rx: number; rz: number; zOff?: number }> = [
    { y: -0.272, rx: 0.018, rz: 0.018, zOff: chinZ * 0.8 },
    { y: -0.25, rx: 0.095 * jawWidth, rz: 0.092, zOff: chinZ * 0.95 },
    { y: -0.21, rx: 0.16 * jawWidth, rz: 0.15, zOff: chinZ * 0.82 },
    { y: -0.155, rx: 0.212 * jawWidth, rz: 0.194, zOff: 0.024 },
    { y: -0.095, rx: 0.244 * jawWidth, rz: 0.222, zOff: 0.018 },
    { y: -0.028, rx: 0.262, rz: 0.24, zOff: 0.011 },
    { y: 0.04, rx: 0.27, rz: 0.248, zOff: 0.004 },
    { y: 0.105, rx: 0.268, rz: 0.246, zOff: -0.002 },
    { y: 0.165, rx: 0.254, rz: 0.236, zOff: -0.008 },
    { y: 0.215, rx: 0.222, rz: 0.21, zOff: -0.012 },
    { y: 0.255, rx: 0.164, rz: 0.158, zOff: -0.015 },
    { y: 0.282, rx: 0.088, rz: 0.086, zOff: -0.016 },
    { y: 0.296, rx: 0.014, rz: 0.014, zOff: -0.016 },
  ];

  const geo = createSculptedLoftGeo(profile, 26);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // Clean sculpted anime cheek contour + smooth front face plane matching face shield 1:1
    if (z > 0.06 && y < 0.075 && y > -0.21) {
      z *= 0.96;
      const cheekBump = Math.exp(-Math.pow((Math.abs(x) - 0.13) / 0.072, 2) - Math.pow((y + 0.09) / 0.078, 2));
      z += cheekBump * 0.009;
    }
    if (z > 0.12 && y >= 0.045 && y <= 0.125 && Math.abs(x) < 0.18) {
      z += 0.008;
    }
    pos.setZ(i, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function buildSculptedEmblemMesh(
  emblemType: string,
  accentColor: string,
  baseColor: string
): THREE.Group {
  const g = new THREE.Group();
  const toonRamp = getToonRampTexture(3);

  const stoneMat = new THREE.MeshToonMaterial({
    color: baseColor,
    gradientMap: toonRamp,
  });
  const rimMat = new THREE.MeshToonMaterial({
    color: accentColor,
    gradientMap: toonRamp,
    emissive: accentColor,
    emissiveIntensity: 0.26,
  });

  const outerMedallion = new THREE.Mesh(
    createSculptedDiscPlateGeo(1.78, 1.78, 0.036, 24),
    stoneMat
  );
  outerMedallion.position.y = 0.014;
  outerMedallion.receiveShadow = true;
  g.add(outerMedallion);

  const outerRing = new THREE.Mesh(createSculptedRingGeo(1.58, 0.055, 24, 0.45), rimMat);
  outerRing.position.y = 0.038;
  g.add(outerRing);

  const innerRing = new THREE.Mesh(createSculptedRingGeo(1.02, 0.035, 20, 0.45), rimMat);
  innerRing.position.y = 0.034;
  g.add(innerRing);

  // Emblem-specific 3D extruded crest geometry (zero 2D canvas)
  if (emblemType === 'leaf') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.045, 0),
      new THREE.Vector3(0.28, 0.045, 0.15),
      new THREE.Vector3(0.32, 0.045, -0.22),
      new THREE.Vector3(-0.22, 0.045, -0.35),
      new THREE.Vector3(-0.46, 0.045, 0.15),
      new THREE.Vector3(0.15, 0.045, 0.62),
      new THREE.Vector3(0.75, 0.045, 0.25),
    ]);
    const spiral = new THREE.Mesh(new THREE.TubeGeometry(curve, 26, 0.048, 6, false), rimMat);
    g.add(spiral);
    const tip = new THREE.Mesh(createSculptedSpireGeo(0.14, 0.08, 0.45, 5, 0), rimMat);
    tip.rotation.x = Math.PI * 0.5;
    tip.rotation.z = -0.6;
    tip.position.set(0.72, 0.045, 0.22);
    g.add(tip);
  } else if (emblemType === 'uchiha_rune') {
    const fan = new THREE.Mesh(createSculptedDiscPlateGeo(0.62, 0.62, 0.04, 14), rimMat);
    fan.position.set(0, 0.036, -0.14);
    g.add(fan);
    const handle = new THREE.Mesh(createSculptedSlabGeo(0.2, 0.04, 0.68, 0.015, 0.03), rimMat);
    handle.position.set(0, 0.036, 0.42);
    g.add(handle);
  } else if (emblemType === 'capsule_z') {
    const zig = new THREE.Mesh(createSculptedBoltGeo(1.35, 0.22), rimMat);
    zig.rotation.x = -Math.PI / 2;
    zig.position.y = 0.045;
    g.add(zig);
  } else {
    for (let i = 0; i < 4; i += 1) {
      const blade = new THREE.Mesh(createSculptedCrescentGeo(0.58, 0.04), rimMat);
      blade.rotation.x = -Math.PI / 2;
      blade.rotation.z = (i * Math.PI) / 2 + Math.PI / 4;
      blade.position.y = 0.042;
      g.add(blade);
    }
  }

  return g;
}

// ============================================================================
// MATERIAL HELPERS (CEL-SHADED ANIME PALETTE)
// ============================================================================

export type ChibiMatFinish = 'skin' | 'cloth' | 'hair' | 'armor' | 'metal' | 'boot' | 'vinyl';

function boostAnimeColor(hex: string, finish: ChibiMatFinish): THREE.Color {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  // Keep pure neutrals (black/white/grays) faithful while making chromatic anime palettes pop richly under ACES!
  if (hsl.s > 0.08 && hsl.l > 0.08 && hsl.l < 0.94) {
    if (finish === 'skin') {
      hsl.s = Math.min(0.86, hsl.s + 0.1);
      hsl.l = Math.max(0.28, hsl.l - 0.055);
    } else if (finish === 'hair') {
      hsl.s = Math.min(0.98, hsl.s + 0.24);
      hsl.l = Math.max(0.14, hsl.l - 0.11);
    } else if (finish === 'cloth' || finish === 'vinyl') {
      hsl.s = Math.min(0.96, hsl.s + 0.2);
      hsl.l = Math.max(0.14, hsl.l - 0.09);
    } else if (finish === 'armor' || finish === 'metal') {
      hsl.s = Math.min(0.92, hsl.s + 0.14);
      hsl.l = Math.max(0.18, hsl.l - 0.06);
    } else if (finish === 'boot') {
      hsl.s = Math.min(0.84, hsl.s + 0.1);
      hsl.l = Math.max(0.08, hsl.l - 0.05);
    }
    c.setHSL(hsl.h, hsl.s, hsl.l);
  }
  return c;
}

function makeToonMat(
  colorHex: string,
  opts?: {
    steps?: 3 | 4;
    emissive?: string;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    side?: THREE.Side;
    finish?: ChibiMatFinish;
    trackFlash?: {
      mats: SemiChibiFlashMat[];
      colors: THREE.Color[];
      intensities: number[];
    };
  }
): THREE.MeshStandardMaterial {
  // Rich matte anime figurine finish — crisp shadow separation, ZERO washed-out plastic sheen!
  const finish = opts?.finish ?? 'vinyl';
  const preset =
    finish === 'skin'
      ? { roughness: 0.56, metalness: 0.0, envMapIntensity: 0.16 }
      : finish === 'hair'
      ? { roughness: 0.38, metalness: 0.06, envMapIntensity: 0.32 }
      : finish === 'cloth'
      ? { roughness: 0.70, metalness: 0.0, envMapIntensity: 0.14 }
      : finish === 'armor'
      ? { roughness: 0.26, metalness: 0.46, envMapIntensity: 0.62 }
      : finish === 'metal'
      ? { roughness: 0.18, metalness: 0.80, envMapIntensity: 0.92 }
      : finish === 'boot'
      ? { roughness: 0.44, metalness: 0.08, envMapIntensity: 0.22 }
      : { roughness: 0.52, metalness: 0.03, envMapIntensity: 0.18 };

  const bumpTex =
    finish === 'hair'
      ? getMaterialBumpTex('hair')
      : finish === 'cloth'
      ? getMaterialBumpTex('cloth')
      : finish === 'boot'
      ? getMaterialBumpTex('boot')
      : null;
  const bumpScale =
    finish === 'hair' ? 0.019 : finish === 'cloth' ? 0.012 : finish === 'boot' ? 0.009 : 0;

  // Gentle warm subsurface bounce keeps anime skin & outfits bright instead of muddy under ACES
  const boostedCol = boostAnimeColor(colorHex, finish);
  const autoEmissive = opts?.emissive
    ? new THREE.Color(opts.emissive)
    : finish === 'skin'
      ? boostedCol.clone().multiplyScalar(0.11)
      : finish === 'hair'
        ? boostedCol.clone().multiplyScalar(0.06)
        : new THREE.Color(0x000000);
  const autoEmissiveInt =
    opts?.emissiveIntensity !== undefined
      ? opts.emissiveIntensity
      : finish === 'skin'
        ? 0.55
        : finish === 'hair'
          ? 0.45
          : 0;

  const mat = new THREE.MeshStandardMaterial({
    color: boostedCol,
    roughness: preset.roughness,
    metalness: preset.metalness,
    envMapIntensity: preset.envMapIntensity,
    bumpMap: bumpTex,
    bumpScale,
    emissive: autoEmissive,
    emissiveIntensity: autoEmissiveInt,
    transparent: opts?.transparent ?? false,
    opacity: opts?.opacity ?? 1,
    side: opts?.side ?? THREE.FrontSide,
  });
  if (opts?.trackFlash) {
    opts.trackFlash.mats.push(mat);
    opts.trackFlash.colors.push(mat.emissive.clone());
    opts.trackFlash.intensities.push(mat.emissiveIntensity);
  }
  return mat;
}

let _sharedCelOutlineMat: THREE.MeshBasicMaterial | null = null;

function getSharedCelOutlineMat(): THREE.MeshBasicMaterial {
  if (!_sharedCelOutlineMat) {
    _sharedCelOutlineMat = new THREE.MeshBasicMaterial({
      color: '#0F0A1B',
      side: THREE.BackSide,
      depthWrite: true,
    });
    _sharedCelOutlineMat.userData.sharedOutline = true;
  }
  return _sharedCelOutlineMat;
}

function buildNormalOutlineGeo(srcGeo: THREE.BufferGeometry, offset: number): THREE.BufferGeometry {
  const geo = srcGeo.clone();
  const pos = geo.attributes.position as THREE.BufferAttribute;
  let norm = geo.attributes.normal as THREE.BufferAttribute | undefined;
  if (!norm) {
    geo.computeVertexNormals();
    norm = geo.attributes.normal as THREE.BufferAttribute;
  }
  // Average normals across coincident seam positions so UV-split loft seams NEVER split open
  const accum = new Map<string, [number, number, number]>();
  for (let i = 0; i < pos.count; i += 1) {
    const key = `${Math.round(pos.getX(i) * 1000)}_${Math.round(pos.getY(i) * 1000)}_${Math.round(pos.getZ(i) * 1000)}`;
    const prev = accum.get(key);
    const nx = norm.getX(i);
    const ny = norm.getY(i);
    const nz = norm.getZ(i);
    if (prev) {
      prev[0] += nx;
      prev[1] += ny;
      prev[2] += nz;
    } else {
      accum.set(key, [nx, ny, nz]);
    }
  }
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 1000)}_${Math.round(y * 1000)}_${Math.round(z * 1000)}`;
    const n = accum.get(key)!;
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    pos.setXYZ(i, x + (n[0] / len) * offset, y + (n[1] / len) * offset, z + (n[2] / len) * offset);
  }
  pos.needsUpdate = true;
  return geo;
}

type CelOutlineZone = 'face' | 'hair' | 'body' | 'detail';

function addCelOutline(
  mesh: THREE.Mesh,
  thickness = 1.05,
  zone: CelOutlineZone = 'body'
): void {
  // Selective anime ink contour: thinner on head/face/eyes & trim, stronger on outer body silhouette
  const base = THREE.MathUtils.clamp((thickness - 1) * 0.255, 0.0085, 0.0165);
  const offset =
    zone === 'face'
      ? THREE.MathUtils.clamp(base * 0.58, 0.0056, 0.0078)
      : zone === 'hair'
        ? THREE.MathUtils.clamp(base * 0.78, 0.0076, 0.0112)
        : zone === 'detail'
          ? THREE.MathUtils.clamp(base * 0.68, 0.0066, 0.0095)
          : THREE.MathUtils.clamp(base * 1.12, 0.0112, 0.0185);
  const outlineGeo = buildNormalOutlineGeo(mesh.geometry, offset);
  const outline = new THREE.Mesh(outlineGeo, getSharedCelOutlineMat());
  outline.castShadow = false;
  outline.receiveShadow = false;
  outline.userData.isCelOutline = true;
  outline.userData.disposeOutlineGeo = true;
  mesh.add(outline);
}

function shadeColor(hex: string, lightnessDelta: number): string {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, lightnessDelta);
  return `#${c.getHexString()}`;
}

// ============================================================================
// SCULPTED ANIME HAIR SYSTEM (MULTI-LAYERED BANGS, SIDELOCKS & SPIKE CLUSTERS)
// ============================================================================

function buildStylizedHairGroup(
  style: ChibiHairStyle,
  hairColor: string,
  secondaryColor: string | undefined,
  charId: string,
  stageIndex: number,
  trackFlash: { mats: SemiChibiFlashMat[]; colors: THREE.Color[]; intensities: number[] },
  skinColor?: string
): { hairPivot: THREE.Group; hairLocks: THREE.Object3D[] } {
  const hairPivot = new THREE.Group();
  const hairLocks: THREE.Object3D[] = [];
  const mainMat = makeToonMat(hairColor, { steps: 4, finish: 'hair', trackFlash });
  const tipMat = makeToonMat(secondaryColor || shadeColor(hairColor, 0.06), {
    steps: 4,
    finish: 'hair',
    trackFlash,
  });
  const shadeMat = makeToonMat(shadeColor(hairColor, -0.22), { steps: 3, finish: 'hair', trackFlash });

  const registerSway = (obj: THREE.Object3D) => {
    obj.userData.baseRotX = obj.rotation.x;
    obj.userData.baseRotY = obj.rotation.y;
    obj.userData.baseRotZ = obj.rotation.z;
    hairLocks.push(obj);
  };

  const addSpike = (
    px: number,
    py: number,
    pz: number,
    rx: number,
    ry: number,
    rz: number,
    baseW: number,
    len: number,
    curve = 0.06,
    sway = false,
    useTip = false,
    customMat?: SemiChibiFlashMat
  ) => {
    const spike = new THREE.Mesh(
      createSculptedSpireGeo(baseW, baseW * 0.72, len, 10, curve),
      customMat || (useTip ? tipMat : mainMat)
    );
    spike.position.set(px, py, pz);
    spike.rotation.set(rx, ry, rz);
    addCelOutline(spike, 1.058, 'hair');
    spike.castShadow = true;
    hairPivot.add(spike);
    if (sway) registerSway(spike);
    return spike;
  };

  // Sculpted flattened anime hair blade (thick cohesive volume like a collector figure, not thin sticks!)
  const addSculptedBlade = (
    px: number,
    py: number,
    pz: number,
    rx: number,
    ry: number,
    rz: number,
    widthX: number,
    depthZ: number,
    len: number,
    curve = 0.08,
    sway = false,
    customMat?: SemiChibiFlashMat
  ) => {
    const blade = new THREE.Mesh(
      createSculptedSpireGeo(widthX, depthZ, len, 12, curve),
      customMat || mainMat
    );
    blade.position.set(px, py, pz);
    blade.rotation.set(rx, ry, rz);
    addCelOutline(blade, 1.052, 'hair');
    blade.castShadow = true;
    hairPivot.add(blade);
    if (sway) registerSway(blade);
    return blade;
  };

  // ---- BALD / CALVOS (Saitama, Piccolo, Krilin, Tenshinhan, Roshi) ----
  if (style === 'bald') {
    if (charId === 'saitama') {
      // Iconic glossy cartoon sheen highlight on Saitama's smooth bald head
      const shine = new THREE.Mesh(
        createSculptedOrbGeo(0.055, 0.022, 0.036, 10, 6),
        new THREE.MeshBasicMaterial({
          color: '#FFFFFF',
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        })
      );
      shine.position.set(-0.085, 0.215, 0.145);
      shine.rotation.set(-0.45, -0.32, 0.25);
      shine.userData.isAnimeFaceDetail = true;
      hairPivot.add(shine);
    }
    return { hairPivot, hairLocks };
  }

  // ---- MAJIN BUU (smooth pink dome + iconic thick curved head tentacle, ZERO hair cap/bangs!) ----
  if (style === 'buu_tentacle' || charId === 'buu') {
    const pinkTone = skinColor || hairColor || '#F078B6';
    const tentacleMat = makeToonMat(pinkTone, { steps: 4, trackFlash });
    const ventMat = makeToonMat('#701A75', { steps: 3 });

    // Iconic curved tapered Majin head-tentacle (longer & sharper curve for Kid/Super Buu)
    const isLeanBuu = stageIndex > 0;
    const tentacleCurve = new THREE.CatmullRomCurve3(
      isLeanBuu
        ? [
            new THREE.Vector3(0, 0.2, -0.01),
            new THREE.Vector3(0, 0.46, -0.14),
            new THREE.Vector3(0, 0.49, -0.4),
            new THREE.Vector3(0, 0.28, -0.62),
            new THREE.Vector3(0, 0.04, -0.69),
          ]
        : [
            new THREE.Vector3(0, 0.2, 0.0),
            new THREE.Vector3(0, 0.42, -0.1),
            new THREE.Vector3(0, 0.45, -0.32),
            new THREE.Vector3(0, 0.29, -0.5),
            new THREE.Vector3(0, 0.14, -0.54),
          ]
    );
    const tentaclePivot = new THREE.Group();
    tentaclePivot.position.set(0, 0.02, 0);
    const segs = 20;
    const radSegs = 12;
    const tentacleGeo = new THREE.TubeGeometry(tentacleCurve, segs, isLeanBuu ? 0.072 : 0.086, radSegs, false);
    const posAttr = tentacleGeo.attributes.position as THREE.BufferAttribute;
    const ringSize = radSegs + 1;
    const center = new THREE.Vector3();
    for (let i = 0; i <= segs; i += 1) {
      const t = i / segs;
      tentacleCurve.getPointAt(t, center);
      // Thick smooth fleshy root tapering cleanly toward rounded tip
      const taper = t < 0.72 ? 1.18 - t * 0.42 : Math.max(0.28, (1 - t) * 2.2);
      for (let j = 0; j < ringSize; j += 1) {
        const idx = i * ringSize + j;
        const dx = posAttr.getX(idx) - center.x;
        const dy = posAttr.getY(idx) - center.y;
        const dz = posAttr.getZ(idx) - center.z;
        posAttr.setXYZ(idx, center.x + dx * taper, center.y + dy * taper, center.z + dz * taper);
      }
    }
    posAttr.needsUpdate = true;
    tentacleGeo.computeVertexNormals();
    const tentacleMesh = new THREE.Mesh(tentacleGeo, tentacleMat);
    tentacleMesh.castShadow = true;
    tentaclePivot.add(tentacleMesh);

    // Rounded fleshy tip bulb so tube end looks sculpted and seamless
    const endPt = tentacleCurve.getPointAt(1);
    const tipBulb = new THREE.Mesh(
      createSculptedOrbGeo(0.022, 0.022, 0.022, 8, 6),
      tentacleMat
    );
    tipBulb.position.copy(endPt);
    tentaclePivot.add(tipBulb);

    hairPivot.add(tentaclePivot);
    registerSway(tentaclePivot);

    // Classic Majin Buu forehead & temple steam vent holes
    for (const s of [-1, 1] as const) {
      for (const vy of [0.145, 0.195]) {
        const vent = new THREE.Mesh(
          createSculptedOrbGeo(0.015, 0.013, 0.008, 8, 5),
          ventMat
        );
        vent.position.set(s * (vy > 0.16 ? 0.125 : 0.165), vy, 0.135);
        vent.rotation.y = s * 0.52;
        vent.userData.isAnimeFaceDetail = true;
        hairPivot.add(vent);
      }
    }
    return { hairPivot, hairLocks };
  }

  // ---- FREEZER & HIT (smooth alien craniums — ZERO hair cap or bangs!) ----
  if (style === 'freezer_dome') {
    if (charId === 'hit') {
      // Hit's iconic violet-indigo smooth ridged alien head
      const ridgeMat = makeToonMat(shadeColor(skinColor || '#957CE0', -0.14), { steps: 3, trackFlash });
      const centerRidge = new THREE.Mesh(
        createSculptedLoftGeo(
          [
            { y: 0.02, rx: 0.042, rz: 0.248, zOff: -0.02 },
            { y: 0.16, rx: 0.036, rz: 0.23, zOff: -0.015 },
            { y: 0.26, rx: 0.026, rz: 0.15, zOff: -0.02 },
          ],
          10
        ),
        ridgeMat
      );
      hairPivot.add(centerRidge);
      for (const s of [-1, 1] as const) {
        const sideRidge = new THREE.Mesh(
          createSculptedSlabGeo(0.028, 0.18, 0.36, 0.01, 0.012),
          ridgeMat
        );
        sideRidge.position.set(s * 0.11, 0.15, -0.025);
        sideRidge.rotation.set(0.18, 0, -s * 0.26);
        hairPivot.add(sideRidge);
      }
      return { hairPivot, hairLocks };
    }

    // Freezer's smooth glossy purple crown bio-dome + sleek ear pods
    const domeCol = stageIndex > 0 ? hairColor || secondaryColor || '#7E22CE' : '#7E22CE';
    const domeMat = makeToonMat(domeCol, {
      steps: 4,
      emissive: domeCol,
      emissiveIntensity: stageIndex > 0 ? 0.16 : 0.06,
      trackFlash,
    });
    const dome = new THREE.Mesh(
      createSculptedOrbGeo(0.205, 0.11, 0.215, 16, 10),
      domeMat
    );
    dome.position.set(0, 0.185, -0.018);
    hairPivot.add(dome);
    for (const s of [-1, 1] as const) {
      const earPod = new THREE.Mesh(
        createSculptedOrbGeo(0.044, 0.088, 0.072, 10, 6),
        domeMat
      );
      earPod.position.set(s * 0.242, -0.01, -0.005);
      hairPivot.add(earPod);
    }
    return { hairPivot, hairLocks };
  }

  // ---- CELL (iconic black-and-emerald sweeping V-crown bio-wings + forehead gem!) ----
  if (style === 'cell_crown') {
    const blackBio = makeToonMat('#1E293B', { steps: 4, trackFlash });
    const greenBio = makeToonMat(skinColor || '#629E1E', { steps: 4, trackFlash });
    const centerGem = new THREE.Mesh(
      createSculptedOrbGeo(0.052, 0.04, 0.02, 10, 6),
      makeToonMat('#F59E0B', { steps: 3, emissive: '#D97706', emissiveIntensity: 0.25, trackFlash })
    );
    centerGem.position.set(0, 0.18, 0.185);
    hairPivot.add(centerGem);
    // Smooth dark forehead band wrapping temples
    const browCrown = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: 0.08, rx: 0.268, rz: 0.248, zOff: -0.015 },
          { y: 0.21, rx: 0.242, rz: 0.228, zOff: -0.02 },
        ],
        14
      ),
      blackBio
    );
    hairPivot.add(browCrown);
    // Iconic twin towering sweeping crown horns/wings
    for (const s of [-1, 1] as const) {
      const horn = new THREE.Mesh(
        createSculptedSpireGeo(0.11, 0.048, 0.44, 6, 0.05),
        blackBio
      );
      horn.position.set(s * 0.165, 0.165, -0.02);
      horn.rotation.set(-0.24, s * 0.18, -s * 0.36);
      horn.castShadow = true;
      hairPivot.add(horn);
      const innerRim = new THREE.Mesh(
        createSculptedSpireGeo(0.058, 0.026, 0.34, 5, 0.03),
        greenBio
      );
      innerRim.position.set(s * 0.142, 0.16, 0.035);
      innerRim.rotation.set(-0.22, s * 0.18, -s * 0.32);
      hairPivot.add(innerRim);
    }
    return { hairPivot, hairLocks };
  }

  // ---- AFRO (Brook / volumetric sculpted round afro!) ----
  if (style === 'afro') {
    const afroMain = new THREE.Mesh(
      createSculptedOrbGeo(0.41, 0.37, 0.39, 18, 12),
      mainMat
    );
    afroMain.position.set(0, 0.18, -0.04);
    afroMain.castShadow = true;
    hairPivot.add(afroMain);
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      const puff = new THREE.Mesh(
        createSculptedOrbGeo(0.16, 0.15, 0.15, 10, 8),
        i % 2 === 0 ? shadeMat : mainMat
      );
      puff.position.set(Math.cos(a) * 0.25, 0.2 + (i % 3) * 0.07, -0.04 + Math.sin(a) * 0.23);
      hairPivot.add(puff);
    }
    return { hairPivot, hairLocks };
  }

  // ---- GEAR 5 LUFFY (luminous pure-white swirling cloud-flame hair!) ----
  if (style === 'cloud_nika') {
    const cloudMat = makeToonMat('#F8FAFC', {
      steps: 4,
      emissive: '#E0F2FE',
      emissiveIntensity: 0.36,
      trackFlash,
    });
    const cap = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: 0.0, rx: 0.275, rz: 0.26, zOff: -0.02 },
          { y: 0.14, rx: 0.295, rz: 0.275, zOff: -0.02 },
          { y: 0.27, rx: 0.23, rz: 0.22, zOff: -0.02 },
        ],
        16
      ),
      cloudMat
    );
    hairPivot.add(cap);
    for (let i = 0; i < 9; i += 1) {
      const ang = (i / 9) * Math.PI * 2;
      addSpike(
        Math.cos(ang) * 0.18,
        0.2 + Math.sin(ang * 2) * 0.04,
        -0.05 + Math.sin(ang) * 0.14,
        Math.sin(ang) * 0.45 - 0.18,
        0,
        -Math.cos(ang) * 0.72,
        0.095,
        0.3 + (i % 2) * 0.08,
        0.13,
        true,
        false,
        cloudMat
      );
    }
    addSpike(-0.08, 0.17, 0.21, 2.25, 0, 0.3, 0.06, 0.21, 0.08, true, false, cloudMat);
    addSpike(0.08, 0.17, 0.21, 2.25, 0, -0.3, 0.06, 0.21, 0.08, true, false, cloudMat);
    return { hairPivot, hairLocks };
  }

  // ---- SPLIT HALF (Todoroki — crisp 50/50 dual-color hair!) ----
  if (style === 'split_half') {
    const leftCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.278, 16, 12, Math.PI * 0.5, Math.PI, 0, Math.PI * 0.68),
      mainMat
    );
    leftCap.position.set(-0.004, 0.055, -0.015);
    hairPivot.add(leftCap);
    const rightCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.278, 16, 12, -Math.PI * 0.5, Math.PI, 0, Math.PI * 0.68),
      tipMat
    );
    rightCap.position.set(0.004, 0.055, -0.015);
    hairPivot.add(rightCap);
    for (let i = -3; i <= 3; i += 1) {
      if (i === 0) continue;
      const isRight = i > 0;
      const mat = isRight ? tipMat : mainMat;
      addSpike(
        i * 0.062,
        0.15,
        0.2 - Math.abs(i) * 0.022,
        2.32,
        0,
        -i * 0.12,
        0.048,
        0.2 - Math.abs(i) * 0.012,
        0.03,
        true,
        false,
        mat
      );
      addSpike(
        i * 0.075,
        0.12,
        -0.16 - (3 - Math.abs(i)) * 0.02,
        -1.08,
        0,
        -i * 0.24,
        0.068,
        0.24,
        0.04,
        true,
        false,
        mat
      );
    }
    return { hairPivot, hairLocks };
  }

  // ---- BOWL CUT (Rock Lee / Might Guy — shiny rounded dome + straight fringe!) ----
  if (style === 'bowl_cut') {
    const bowl = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: 0.045, rx: 0.292, rz: 0.272, zOff: -0.018 },
          { y: 0.135, rx: 0.298, rz: 0.276, zOff: -0.018 },
          { y: 0.245, rx: 0.248, rz: 0.236, zOff: -0.018 },
          { y: 0.305, rx: 0.125, rz: 0.12, zOff: -0.018 },
          { y: 0.322, rx: 0.02, rz: 0.02, zOff: -0.018 },
        ],
        20
      ),
      mainMat
    );
    bowl.castShadow = true;
    hairPivot.add(bowl);
    // Crisp straight bowl fringe rim wrapping forehead
    const ringBand = new THREE.Mesh(
      createSculptedRingGeo(0.284, 0.026, 22, 1.35),
      shadeMat
    );
    ringBand.position.set(0, 0.072, -0.014);
    hairPivot.add(ringBand);
    // Iconic glossy anime halo ring sheen on bowl cut
    const sheenRing = new THREE.Mesh(
      createSculptedRingGeo(0.205, 0.014, 20, 0.6),
      new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    sheenRing.position.set(0, 0.228, -0.018);
    hairPivot.add(sheenRing);
    return { hairPivot, hairLocks };
  }

  // ---- Standard sculpted cranial hair cap for haired characters ----
  const cap = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: -0.03, rx: 0.268, rz: 0.252, zOff: -0.025 },
        { y: 0.1, rx: 0.275, rz: 0.258, zOff: -0.02 },
        { y: 0.23, rx: 0.235, rz: 0.228, zOff: -0.018 },
        { y: 0.3, rx: 0.11, rz: 0.11, zOff: -0.02 },
        { y: 0.32, rx: 0.01, rz: 0.01, zOff: -0.02 },
      ],
      16
    ),
    shadeMat
  );
  hairPivot.add(cap);

  // ---- POMPADOUR (tall forward-swept classic wave!) ----
  if (style === 'pompadour') {
    const wave = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: 0.14, rx: 0.16, rz: 0.2, zOff: 0.02 },
          { y: 0.28, rx: 0.19, rz: 0.26, zOff: 0.12 },
          { y: 0.39, rx: 0.14, rz: 0.22, zOff: 0.19 },
          { y: 0.42, rx: 0.05, rz: 0.09, zOff: 0.24 },
        ],
        14
      ),
      mainMat
    );
    wave.castShadow = true;
    hairPivot.add(wave);
    return { hairPivot, hairLocks };
  }

  // ---- MOSS CROP / SHORT CROP (Zoro & tight-cropped warriors) ----
  if (style === 'moss_crop' || style === 'short_crop') {
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      addSpike(
        Math.cos(a) * 0.19,
        0.18 + (i % 2) * 0.05,
        Math.sin(a) * 0.17 - 0.02,
        Math.sin(a) * 0.45,
        0,
        -Math.cos(a) * 0.55,
        0.068,
        0.14,
        0.02,
        false
      );
    }
    addSpike(0, 0.24, 0.05, 0.35, 0, 0, 0.08, 0.13, 0.02, false);
    return { hairPivot, hairLocks };
  }

  // ---- SANJI SWOOP (dramatic asymmetrical blonde bang covering left eye!) ----
  if (style === 'sanji_swoop') {
    for (let i = -2; i <= 2; i += 1) {
      addSpike(
        i * 0.08,
        0.17,
        -0.13,
        -0.88,
        0,
        -i * 0.24,
        0.072,
        0.22,
        0.03,
        true
      );
    }
    // Signature sweeping front lock draping fully across one eye
    addSpike(-0.08, 0.19, 0.19, 2.28, -0.18, 0.48, 0.095, 0.32, 0.06, true);
    addSpike(0.11, 0.18, 0.2, 2.38, 0, -0.32, 0.06, 0.17, 0.03, true);
    addSpike(0.22, 0.13, 0.06, 0.2, 0, -0.75, 0.058, 0.2, 0.03, true);
    return { hairPivot, hairLocks };
  }

  // ---- GAROU HORNS (twin sharp outward-flared wolf-horn hair wings!) ----
  if (style === 'garou_horns') {
    for (const s of [-1, 1] as const) {
      addSpike(s * 0.17, 0.18, 0.0, -0.18, 0, -s * 1.15, 0.105, 0.46, 0.09, true);
      addSpike(s * 0.22, 0.09, -0.09, -0.38, 0, -s * 1.25, 0.082, 0.34, 0.06, true, true);
      addSpike(s * 0.09, 0.17, 0.2, 2.35, 0, -s * 0.22, 0.05, 0.22, 0.03, true);
    }
    addSpike(0, 0.18, -0.16, -0.95, 0, 0, 0.095, 0.28, 0.04, true);
    return { hairPivot, hairLocks };
  }

  // ---- KAKASHI SLANT (dramatic gravity-defying silver sweep to one side!) ----
  if (style === 'kakashi_slant') {
    for (let i = 0; i < 7; i += 1) {
      addSpike(
        -0.08 + i * 0.038,
        0.19 + (i % 2) * 0.05,
        -0.06 + (i % 3 - 1) * 0.05,
        -0.25 - (i % 2) * 0.18,
        0,
        -0.68 - (i % 3) * 0.14,
        0.078,
        0.34 + (i % 2) * 0.06,
        0.07,
        true,
        i % 2 === 1
      );
    }
    addSpike(-0.1, 0.15, 0.2, 2.38, 0, -0.32, 0.052, 0.2, 0.03, true);
    return { hairPivot, hairLocks };
  }

  // ---- GOKU BASE / SAIYAN / SSJ / SSJ2 / BEAST / BROLY / ICHIGO / NARUTO ----
  const isSaiyanSpiky =
    style === 'spiky_saiyan' ||
    style === 'spiky_ssj' ||
    style === 'ssj2_spiky' ||
    style === 'gohan_beast_hair' ||
    style === 'ichigo_spiky' ||
    style === 'spiky_naruto' ||
    style === 'broly_wild';

  if (isSaiyanSpiky) {
    const isSSJ = style === 'spiky_ssj' || style === 'ssj2_spiky' || (stageIndex > 0 && style !== 'spiky_naruto');
    const extraTall = style === 'gohan_beast_hair' ? 1.38 : style === 'ssj2_spiky' ? 1.2 : style === 'broly_wild' ? 1.25 : 1;

    // Full crown + occipital nape cap so ZERO bare skin peeks from behind, side, or overhead!
    const innerCrown = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.04, rx: 0.286, rz: 0.266, zOff: -0.026 },
          { y: 0.06, rx: 0.295, rz: 0.276, zOff: -0.024 },
          { y: 0.16, rx: 0.278, rz: 0.262, zOff: -0.026 },
          { y: 0.25, rx: 0.205, rz: 0.195, zOff: -0.026 },
          { y: 0.3, rx: 0.045, rz: 0.045, zOff: -0.024 },
        ],
        22
      ),
      mainMat
    );
    innerCrown.castShadow = true;
    addCelOutline(innerCrown, 1.04, 'hair');
    hairPivot.add(innerCrown);

    // Tight sculpted rear/side skull shell so spikes carve crisp distinct silhouettes from behind
    const napeCap = new THREE.Mesh(
      createSculptedOrbGeo(0.242, 0.175, 0.132, 14, 10),
      shadeMat
    );
    napeCap.position.set(0, -0.032, -0.128);
    addCelOutline(napeCap, 1.045, 'hair');
    hairPivot.add(napeCap);

    if (charId === 'goku' && style !== 'gohan_beast_hair') {
      // Silueta icónica de Goku: mechones anchos esculpidos (Base: alas asimétricas 4/3; SSJ/Azul: corona de llamas compacta hacia arriba!)
      if (!isSSJ) {
        // Goku Base (Toriyama clásico: 4 alas derecha / 3 alas izquierda curvas + cresta superior)
        addSculptedBlade(-0.02, 0.255, -0.05, -0.22, 0, 0.14, 0.138, 0.088, 0.41, 0.1, true, mainMat);
        addSculptedBlade(-0.11, 0.24, -0.09, -0.34, 0, 0.44, 0.128, 0.082, 0.36, 0.09, true, shadeMat);
        addSculptedBlade(0.09, 0.24, -0.08, -0.34, 0, -0.4, 0.126, 0.082, 0.36, 0.09, true, mainMat);
        // 4 alas icónicas a la derecha del espectador
        addSculptedBlade(0.165, 0.205, -0.03, -0.22, 0, -0.86, 0.136, 0.086, 0.45, 0.11, true, mainMat);
        addSculptedBlade(0.23, 0.12, -0.04, -0.2, 0, -1.24, 0.138, 0.086, 0.48, 0.1, true, mainMat);
        addSculptedBlade(0.235, 0.02, -0.08, -0.32, 0, -1.48, 0.122, 0.078, 0.39, 0.08, true, shadeMat);
        addSculptedBlade(0.19, -0.07, -0.13, -0.58, 0, -1.68, 0.104, 0.07, 0.29, 0.06, true, shadeMat);
        // 3 alas icónicas a la izquierda del espectador
        addSculptedBlade(-0.165, 0.195, -0.04, -0.24, 0, 0.9, 0.136, 0.086, 0.44, 0.11, true, mainMat);
        addSculptedBlade(-0.225, 0.08, -0.07, -0.26, 0, 1.3, 0.13, 0.084, 0.42, 0.09, true, shadeMat);
        addSculptedBlade(-0.195, -0.045, -0.12, -0.52, 0, 1.58, 0.106, 0.07, 0.31, 0.07, true, shadeMat);
        // Capa trasera cohesionada
        addSculptedBlade(-0.13, 0.06, -0.195, -0.94, 0, 0.4, 0.115, 0.076, 0.31, 0.07, true, shadeMat);
        addSculptedBlade(0, 0.05, -0.205, -1.04, 0, 0, 0.122, 0.08, 0.32, 0.07, true, mainMat);
        addSculptedBlade(0.13, 0.06, -0.195, -0.94, 0, -0.4, 0.115, 0.076, 0.31, 0.07, true, shadeMat);
        // Flequillo partido en "V" limpio + patillas cortas (rostro 100% legible)
        addSculptedBlade(-0.078, 0.208, 0.202, 2.28, 0, 0.22, 0.068, 0.046, 0.175, 0.05, true, mainMat);
        addSculptedBlade(0.082, 0.208, 0.202, 2.28, 0, -0.22, 0.068, 0.046, 0.175, 0.05, true, mainMat);
        addSculptedBlade(-0.18, 0.17, 0.175, 2.22, 0, 0.38, 0.058, 0.042, 0.165, 0.04, true, shadeMat);
        addSculptedBlade(0.18, 0.17, 0.175, 2.22, 0, -0.38, 0.058, 0.042, 0.165, 0.04, true, shadeMat);
      } else {
        // Goku SSJ / SSJ2 / Azul / UI: corona de llamas doradas/azules compacta y ascendente (sin agujas laterales caóticas!)
        const tall = style === 'ssj2_spiky' ? 1.18 : 1.08;
        // Cresta central dominante hacia arriba-atrás
        addSculptedBlade(0, 0.26, 0.02, -0.14, 0, 0.04, 0.148, 0.095, 0.48 * tall, 0.09, true, tipMat);
        // 2 picos frontales-superiores en abanico cerrado
        addSculptedBlade(-0.12, 0.245, 0.01, -0.18, 0, 0.36, 0.132, 0.086, 0.44 * tall, 0.08, true, mainMat);
        addSculptedBlade(0.12, 0.245, 0.01, -0.18, 0, -0.36, 0.132, 0.086, 0.44 * tall, 0.08, true, tipMat);
        // 2 picos laterales ascendentes agrupados (perfil limpio sin parecer estrella de mar!)
        addSculptedBlade(-0.2, 0.19, -0.04, -0.26, 0, 0.72, 0.126, 0.082, 0.41 * tall, 0.08, true, shadeMat);
        addSculptedBlade(0.2, 0.19, -0.04, -0.26, 0, -0.72, 0.126, 0.082, 0.41 * tall, 0.08, true, mainMat);
        // 2 picos medios compactos
        addSculptedBlade(-0.23, 0.09, -0.07, -0.32, 0, 1.02, 0.106, 0.072, 0.32 * tall, 0.06, true, shadeMat);
        addSculptedBlade(0.23, 0.09, -0.07, -0.32, 0, -1.02, 0.106, 0.072, 0.32 * tall, 0.06, true, mainMat);
        // Corona trasera en capas con contraste luz/sombra
        addSculptedBlade(-0.1, 0.2, -0.15, -0.58, 0, 0.32, 0.128, 0.085, 0.38 * tall, 0.08, true, shadeMat);
        addSculptedBlade(0.1, 0.2, -0.15, -0.58, 0, -0.32, 0.128, 0.085, 0.38 * tall, 0.08, true, tipMat);
        addSculptedBlade(0, 0.13, -0.2, -0.92, 0, 0, 0.122, 0.08, 0.34, 0.07, true, mainMat);
        addSculptedBlade(-0.16, 0.06, -0.19, -1.02, 0, 0.42, 0.105, 0.072, 0.3, 0.06, true, shadeMat);
        addSculptedBlade(0.16, 0.06, -0.19, -1.02, 0, -0.42, 0.105, 0.072, 0.3, 0.06, true, shadeMat);
        // Flequillo icónico SSJ/SSJ2 en "V" (enmarca cejas marcadas sin tapar los ojos)
        if (style === 'ssj2_spiky') {
          addSculptedBlade(0.012, 0.218, 0.208, 2.26, 0, -0.04, 0.07, 0.048, 0.195, 0.04, true, tipMat);
          addSculptedBlade(-0.15, 0.192, 0.194, 2.22, 0, 0.32, 0.062, 0.042, 0.17, 0.03, true, mainMat);
          addSculptedBlade(0.15, 0.192, 0.194, 2.22, 0, -0.32, 0.062, 0.042, 0.17, 0.03, true, mainMat);
        } else {
          addSculptedBlade(-0.072, 0.215, 0.206, 2.28, 0, 0.18, 0.07, 0.046, 0.185, 0.04, true, tipMat);
          addSculptedBlade(0.076, 0.215, 0.206, 2.28, 0, -0.18, 0.07, 0.046, 0.185, 0.04, true, mainMat);
          addSculptedBlade(-0.182, 0.176, 0.18, 2.22, 0, 0.38, 0.06, 0.042, 0.165, 0.03, true, shadeMat);
          addSculptedBlade(0.182, 0.176, 0.18, 2.22, 0, -0.38, 0.06, 0.042, 0.165, 0.03, true, shadeMat);
        }
      }
    } else if (style === 'spiky_saiyan' && charId === 'gohan') {
      // Silueta propia de Gohan: picos hacia atrás-arriba más cortos y mechones limpios
      addSculptedBlade(0, 0.255, -0.02, -0.22, 0, 0.06, 0.125, 0.08, 0.36, 0.07, true, mainMat);
      addSculptedBlade(-0.13, 0.23, -0.06, -0.38, 0, 0.48, 0.118, 0.078, 0.38, 0.07, true, shadeMat);
      addSculptedBlade(0.13, 0.23, -0.06, -0.38, 0, -0.48, 0.118, 0.078, 0.38, 0.07, true, mainMat);
      addSculptedBlade(-0.22, 0.12, -0.08, -0.44, 0, 1.05, 0.106, 0.07, 0.32, 0.06, true, shadeMat);
      addSculptedBlade(0.22, 0.12, -0.08, -0.44, 0, -1.05, 0.106, 0.07, 0.32, 0.06, true, mainMat);
      for (const nx of [-0.15, 0, 0.15]) {
        addSculptedBlade(nx, 0.01, -0.195, -1.06, 0, -nx * 2.2, 0.095, 0.068, 0.27, 0.05, true, shadeMat);
      }
      addSculptedBlade(-0.135, 0.188, 0.195, 2.24, 0, 0.28, 0.058, 0.04, 0.17, 0.03, true, mainMat);
      addSculptedBlade(0.02, 0.208, 0.208, 2.28, 0, -0.08, 0.064, 0.042, 0.185, 0.04, true, mainMat);
      addSculptedBlade(0.135, 0.188, 0.195, 2.24, 0, -0.28, 0.058, 0.04, 0.17, 0.03, true, mainMat);
    } else if (style === 'spiky_naruto') {
      // Corona Uzumaki compacta y densa abrazando el protector metálico de Konoha (cero calvas!)
      for (let i = 0; i < 12; i += 1) {
        const ang = (i / 12) * Math.PI * 2 + 0.15;
        addSculptedBlade(
          Math.sin(ang) * 0.182,
          0.192 + (i % 2) * 0.022,
          Math.cos(ang) * -0.132 - 0.028,
          -0.44 + Math.cos(ang) * 0.24,
          0,
          -Math.sin(ang) * 0.86,
          0.112,
          0.074,
          0.26 + (i % 2) * 0.05,
          0.04,
          true,
          i % 3 === 0 ? tipMat : i % 2 === 0 ? shadeMat : mainMat
        );
      }
      // Picos superiores ordenados
      for (let i = -2; i <= 2; i += 1) {
        addSculptedBlade(
          i * 0.082,
          0.258,
          -0.03 - Math.abs(i) * 0.02,
          -0.22,
          0,
          -i * 0.3,
          0.108,
          0.072,
          0.25,
          0.04,
          true,
          i === 0 ? tipMat : mainMat
        );
      }
      // Patillas laterales de Naruto enmarcando las mejillas + mechones tras orejas (sin tapar los 3 bigotes)
      for (const s of [-1, 1] as const) {
        addSculptedBlade(s * 0.27, 0.075, 0.088, 2.52, 0, -s * 0.14, 0.072, 0.048, 0.24, 0.04, true, mainMat);
        addSculptedBlade(s * 0.258, 0.04, -0.045, 2.7, 0, -s * 0.18, 0.064, 0.046, 0.2, 0.03, true, shadeMat);
        addSculptedBlade(s * 0.19, 0.178, 0.188, 2.26, 0, -s * 0.26, 0.06, 0.042, 0.132, 0.03, true, tipMat);
      }
      addSculptedBlade(-0.07, 0.196, 0.2, 2.26, 0, 0.14, 0.056, 0.038, 0.112, 0.025, true, mainMat);
      addSculptedBlade(0.07, 0.196, 0.2, 2.26, 0, -0.14, 0.056, 0.038, 0.112, 0.025, true, tipMat);
      // Nuca cubierta con puntas cortas
      for (const nx of [-0.16, -0.06, 0.06, 0.16]) {
        addSculptedBlade(nx, 0.0, -0.205, -1.1, 0, -nx * 1.85, 0.104, 0.072, 0.25, 0.03, true, shadeMat);
      }
    } else if (style === 'ichigo_spiky') {
      // Sharp forward-layered jagged orange blades
      for (let i = -3; i <= 3; i += 1) {
        addSpike(
          i * 0.072,
          0.19,
          0.02 - Math.abs(i) * 0.04,
          -0.08 + Math.abs(i) * 0.06,
          0,
          -i * 0.36 - 0.08,
          0.086,
          0.34 + (3 - Math.abs(i)) * 0.03,
          0.05,
          true,
          i % 2 === 0
        );
      }
      addSpike(-0.1, 0.195, 0.202, 2.22, 0, 0.18, 0.052, 0.165, 0.03, true);
      addSpike(0.1, 0.195, 0.202, 2.22, 0, -0.18, 0.052, 0.165, 0.03, true);
    } else {
      // SSJ1 / SSJ2 / Gohan Beast / Broly Wild (picos esculpidos anchos y cohesionados)
      const fanAngles = style === 'broly_wild' ? [-0.95, -0.6, -0.28, 0, 0.28, 0.6, 0.95] : [-0.88, -0.52, -0.2, 0.2, 0.52, 0.88];
      fanAngles.forEach((ang, idx) => {
        const len = (0.37 + (idx % 2) * 0.08) * extraTall;
        addSculptedBlade(
          Math.sin(ang) * 0.165,
          0.19 + (1 - Math.abs(ang) * 0.42) * 0.075,
          -0.095 - Math.cos(ang) * 0.06,
          (style === 'ssj2_spiky' || style === 'gohan_beast_hair' ? -0.24 : -0.44) - (idx % 2) * 0.12,
          0,
          -ang * (style === 'broly_wild' ? 0.82 : 0.58),
          style === 'broly_wild' ? 0.132 : 0.12,
          0.082,
          len,
          0.08,
          true,
          isSSJ && idx % 2 === 0 ? tipMat : idx % 2 === 1 ? shadeMat : mainMat
        );
      });
      addSculptedBlade(-0.22, 0.09, -0.07, -0.32, 0, 1.02, 0.106, 0.072, 0.31 * (style === 'broly_wild' ? 1.2 : 1), 0.06, true, shadeMat);
      addSculptedBlade(0.22, 0.09, -0.07, -0.32, 0, -1.02, 0.106, 0.072, 0.31 * (style === 'broly_wild' ? 1.2 : 1), 0.06, true, mainMat);
      addSculptedBlade(-0.17, -0.02, -0.18, -1.02, 0, 0.55, 0.096, 0.068, 0.27, 0.05, true, shadeMat);
      addSculptedBlade(0.17, -0.02, -0.18, -1.02, 0, -0.55, 0.096, 0.068, 0.27, 0.05, true, shadeMat);
      addSculptedBlade(0, 0.25, -0.02, -0.12, 0, 0.04, 0.124, 0.084, 0.4 * extraTall, 0.07, true, tipMat);
      // Flequillo en "V" limpio sin cubrir los ojos
      if (style === 'ssj2_spiky' || style === 'gohan_beast_hair') {
        addSculptedBlade(0.015, 0.218, 0.206, 2.26, 0, -0.05, 0.068, 0.046, 0.2, 0.04, true, tipMat);
        addSculptedBlade(-0.145, 0.19, 0.192, 2.22, 0, 0.28, 0.058, 0.042, 0.168, 0.03, true, mainMat);
        addSculptedBlade(0.145, 0.19, 0.192, 2.22, 0, -0.28, 0.058, 0.042, 0.168, 0.03, true, mainMat);
      } else {
        addSculptedBlade(-0.072, 0.214, 0.204, 2.28, 0, 0.18, 0.066, 0.044, 0.185, 0.04, true, tipMat);
        addSculptedBlade(0.072, 0.214, 0.204, 2.28, 0, -0.18, 0.066, 0.044, 0.185, 0.04, true, mainMat);
        addSculptedBlade(-0.17, 0.182, 0.184, 2.22, 0, 0.34, 0.058, 0.04, 0.165, 0.03, true, shadeMat);
        addSculptedBlade(0.17, 0.182, 0.184, 2.22, 0, -0.34, 0.058, 0.04, 0.165, 0.03, true, shadeMat);
      }
    }
  } else if (style === 'vegeta_flame' || style === 'gojo_tall' || style === 'rengoku_flame' || style === 'tall_gon') {
    if (charId === 'allmight') {
      // Unmistakable twin towering golden V-antennas
      for (const s of [-1, 1] as const) {
        addSculptedBlade(s * 0.08, 0.2, 0.13, 0.42, -s * 0.14, -s * 0.28, 0.11, 0.078, 0.44, 0.09, true, mainMat);
        addSculptedBlade(s * 0.19, 0.16, -0.05, -0.2, 0, -s * 0.65, 0.096, 0.068, 0.28, 0.04, true, shadeMat);
      }
    } else if (style === 'rengoku_flame') {
      // Iconic golden lion mane with crimson flame tips
      const crimsonMat = makeToonMat('#DC2626', { steps: 4, trackFlash });
      for (let i = -3; i <= 3; i += 1) {
        const ang = i * 0.28;
        addSculptedBlade(
          Math.sin(ang) * 0.16,
          0.19,
          -0.08 - Math.abs(ang) * 0.04,
          -0.38 - Math.abs(ang) * 0.14,
          0,
          -ang * 0.72,
          0.102,
          0.072,
          0.36,
          0.06,
          true,
          mainMat
        );
        addSculptedBlade(
          Math.sin(ang) * 0.22,
          0.26,
          -0.16 - Math.abs(ang) * 0.05,
          -0.55 - Math.abs(ang) * 0.14,
          0,
          -ang * 0.78,
          0.066,
          0.048,
          0.2,
          0.05,
          true,
          crimsonMat
        );
      }
      for (const s of [-1, 1] as const) {
        addSculptedBlade(s * 0.21, 0.02, 0.02, 2.75, 0, -s * 0.25, 0.092, 0.062, 0.34, 0.04, true, crimsonMat);
        addSculptedBlade(s * 0.1, 0.175, 0.205, 2.38, 0, -s * 0.22, 0.06, 0.042, 0.19, 0.03, true, mainMat);
      }
    } else {
      const heightScale = style === 'tall_gon' ? 1.85 : style === 'vegeta_flame' ? 1.28 : 1.05;
      if (style === 'tall_gon') {
        const col = new THREE.Mesh(
          createSculptedLoftGeo(
            [
              { y: 0.14, rx: 0.19, rz: 0.18 },
              { y: 0.65, rx: 0.14, rz: 0.14 },
              { y: 1.25, rx: 0.12, rz: 0.12 },
              { y: 1.55, rx: 0.03, rz: 0.03 },
            ],
            12
          ),
          mainMat
        );
        hairPivot.add(col);
      }
      for (let i = 0; i < 7; i += 1) {
        const ang = (i - 3) * 0.3;
        addSculptedBlade(
          Math.sin(ang) * 0.13,
          0.205,
          -0.055 - Math.abs(ang) * 0.04,
          -0.14 - Math.abs(ang) * 0.16,
          0,
          -ang * 0.42,
          0.098,
          0.072,
          (0.34 - Math.abs(ang) * 0.04) * heightScale,
          0.06,
          true,
          i % 2 === 1 ? tipMat : mainMat
        );
      }
      if (style === 'vegeta_flame') {
        // Sharp widow's peak hairline dropping cleanly onto forehead (Vegeta!)
        const peak = new THREE.Mesh(
          createSculptedSpireGeo(0.082, 0.048, 0.145, 4, 0),
          mainMat
        );
        peak.position.set(0, 0.165, 0.218);
        peak.rotation.set(2.85, 0, 0);
        addCelOutline(peak, 1.04, 'hair');
        hairPivot.add(peak);
        for (const s of [-1, 1] as const) {
          addSculptedBlade(s * 0.19, 0.16, 0.06, -0.18, 0, -s * 0.38, 0.095, 0.068, 0.28, 0.05, true, shadeMat);
        }
      } else {
        addSculptedBlade(-0.085, 0.17, 0.205, 2.34, 0, 0.18, 0.054, 0.038, 0.16, 0.03, true, mainMat);
        addSculptedBlade(0.085, 0.17, 0.205, 2.34, 0, -0.18, 0.054, 0.038, 0.16, 0.03, true, mainMat);
      }
    }
  } else if (style === 'long_wild' || style === 'madara_mane' || style === 'mitsuri_braids' || style === 'twintails') {
    const isMitsuri = style === 'mitsuri_braids';
    const isSSJ3 = style === 'madara_mane';
    if (isSSJ3) {
      // Sculpted crown cap so SSJ3 / Madara / Jiraiya have ZERO bald gaps from any angle
      const crown = new THREE.Mesh(
        createSculptedLoftGeo(
          [
            { y: -0.03, rx: 0.278, rz: 0.258, zOff: -0.024 },
            { y: 0.08, rx: 0.288, rz: 0.268, zOff: -0.024 },
            { y: 0.18, rx: 0.268, rz: 0.252, zOff: -0.024 },
            { y: 0.27, rx: 0.19, rz: 0.18, zOff: -0.024 },
          ],
          18
        ),
        mainMat
      );
      crown.castShadow = true;
      addCelOutline(crown, 1.052, 'hair');
      hairPivot.add(crown);

      // Melena dorada esculpida y compacta SSJ3 / Madara (sin espinas sueltas)
      const upperFans = [-0.88, -0.52, -0.2, 0.2, 0.52, 0.88];
      upperFans.forEach((ang, idx) => {
        const outer = Math.abs(ang) > 0.45;
        addSculptedBlade(
          Math.sin(ang) * 0.18,
          0.165 + (1 - Math.abs(ang) * 0.4) * 0.055,
          -0.145 - Math.cos(ang) * 0.05,
          -0.96 - (idx % 2) * 0.1,
          0,
          -ang * 0.5,
          outer ? 0.122 : 0.136,
          0.088,
          outer ? 0.42 : 0.49,
          0.09,
          true,
          idx % 2 === 0 ? shadeMat : tipMat
        );
      });
      // Cascada gruesa y llena de mechones esculpidos cayendo por la espalda (SSJ3 / Madara)
      for (let i = -3; i <= 3; i += 1) {
        const frac = i / 3;
        addSculptedBlade(
          frac * 0.255,
          0.04 - Math.abs(frac) * 0.03,
          -0.215 - (1 - Math.abs(frac)) * 0.038,
          -1.98 - Math.abs(frac) * 0.12,
          0,
          -frac * 0.42,
          0.138 - Math.abs(frac) * 0.014,
          0.088,
          0.6 - Math.abs(frac) * 0.08,
          0.1,
          true,
          Math.abs(i) % 2 === 1 ? shadeMat : mainMat
        );
      }
      // Puntas inferiores largas de la melena SSJ3 con contraste dorado
      for (let i = -2; i <= 2; i += 1) {
        const frac = i / 2;
        addSculptedBlade(
          frac * 0.215,
          -0.19,
          -0.258 - (1 - Math.abs(frac)) * 0.048,
          -2.76,
          0,
          -frac * 0.34,
          0.132,
          0.084,
          0.72 - Math.abs(frac) * 0.1,
          0.11,
          true,
          i % 2 === 0 ? tipMat : shadeMat
        );
      }
      // Alas laterales compactas hacia arriba-atrás (cohesionadas con la corona SSJ3)
      for (const s of [-1, 1] as const) {
        addSculptedBlade(s * 0.215, 0.175, -0.05, -0.34, 0, -s * 0.82, 0.126, 0.082, 0.4, 0.08, true, mainMat);
        addSculptedBlade(s * 0.235, 0.06, -0.1, -0.58, 0, -s * 1.12, 0.116, 0.076, 0.34, 0.07, true, shadeMat);
      }
      // Cresta superior limpia + único mechón icónico frontal SSJ3 (deja libre el ceño marcado y los ojos)
      addSculptedBlade(0, 0.255, -0.04, -0.24, 0, 0.04, 0.14, 0.092, 0.42, 0.08, true, tipMat);
      addSculptedBlade(0.01, 0.218, 0.208, 2.28, 0, -0.03, 0.07, 0.046, 0.195, 0.04, true, tipMat);
      addSculptedBlade(-0.145, 0.19, 0.194, 2.24, 0, 0.28, 0.06, 0.042, 0.165, 0.03, true, mainMat);
      addSculptedBlade(0.145, 0.19, 0.194, 2.24, 0, -0.28, 0.06, 0.042, 0.165, 0.03, true, mainMat);
    } else {
      const count = style === 'twintails' ? 2 : isMitsuri ? 3 : 5;
      const greenTipMat = makeToonMat('#84CC16', { steps: 4, finish: 'hair', trackFlash });
      for (let i = 0; i < count; i += 1) {
        const frac = count === 2 ? (i === 0 ? -1 : 1) : count === 3 ? i - 1 : (i - 2) * 0.52;
        const lock = new THREE.Mesh(
          createSculptedLoftGeo(
            [
              { y: 0, rx: 0.036, rz: 0.03 },
              { y: 0.25, rx: isMitsuri ? 0.065 : 0.082, rz: isMitsuri ? 0.055 : 0.062 },
              { y: 0.56, rx: 0.068, rz: 0.052 },
            ],
            10
          ),
          isMitsuri ? greenTipMat : i === 0 || i === count - 1 ? shadeMat : mainMat
        );
        lock.position.set(
          isMitsuri ? frac * 0.24 : frac * 0.19,
          0.12,
          style === 'twintails' || (isMitsuri && frac !== 0) ? -0.06 : -0.2
        );
        lock.rotation.x = Math.PI - 0.18;
        lock.rotation.z = frac * 0.25;
        addCelOutline(lock, 1.055, 'hair');
        hairPivot.add(lock);
        registerSway(lock);
      }
      addSpike(-0.1, 0.14, 0.2, 2.38, 0, 0.18, 0.05, 0.2, 0.03, true);
      addSpike(0.1, 0.14, 0.2, 2.38, 0, -0.18, 0.05, 0.2, 0.03, true);
    }
  } else if (style === 'ponytail' || style === 'topknot') {
    if (style === 'topknot') {
      // Shikamaru's high sharp upward pineapple topknot
      const knot = new THREE.Mesh(
        createSculptedSpireGeo(0.068, 0.055, 0.32, 7, 0.06),
        mainMat
      );
      knot.position.set(0, 0.27, -0.08);
      knot.rotation.x = -0.58;
      hairPivot.add(knot);
      registerSway(knot);
    } else {
      const tail = new THREE.Mesh(
        createSculptedSpireGeo(0.075, 0.065, 0.42, 7, 0.08),
        tipMat
      );
      tail.position.set(0, 0.19, -0.24);
      tail.rotation.x = -2.25;
      hairPivot.add(tail);
      registerSway(tail);
    }
    addSpike(-0.08, 0.15, 0.2, 2.4, 0, 0.15, 0.048, 0.19, 0.03, true);
    addSpike(0.08, 0.15, 0.2, 2.4, 0, -0.15, 0.048, 0.19, 0.03, true);
  } else if (style === 'bob_cut') {
    // Sleek smooth curved anime chin-length bob (Sakura, Android 17)
    for (const s of [-1, 1] as const) {
      const cheek = new THREE.Mesh(
        createSculptedLoftGeo(
          [
            { y: -0.18, rx: 0.078, rz: 0.135 },
            { y: 0.02, rx: 0.085, rz: 0.16 },
            { y: 0.18, rx: 0.065, rz: 0.14 },
          ],
          10
        ),
        mainMat
      );
      cheek.position.set(s * 0.23, -0.02, -0.02);
      hairPivot.add(cheek);
    }
    const backBob = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.16, rx: 0.275, rz: 0.135, zOff: -0.14 },
          { y: 0.06, rx: 0.275, rz: 0.16, zOff: -0.13 },
        ],
        14
      ),
      mainMat
    );
    hairPivot.add(backBob);
    for (let b = -2; b <= 2; b += 1) {
      addSpike(b * 0.068, 0.15, 0.205, 2.42, 0, -b * 0.1, 0.048, 0.17, 0.02, true);
    }
  } else if (style === 'deku_curls') {
    // Fluffy layered green curl tufts bursting asymmetrically
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      const tuft = new THREE.Mesh(
        createSculptedOrbGeo(0.098, 0.088, 0.095, 10, 8),
        i % 2 === 0 ? mainMat : tipMat
      );
      tuft.position.set(Math.cos(a) * 0.21, 0.18 + (i % 3) * 0.045, Math.sin(a) * 0.18 - 0.03);
      hairPivot.add(tuft);
    }
    addSpike(-0.1, 0.15, 0.21, 2.38, 0, 0.22, 0.056, 0.2, 0.04, true);
    addSpike(0.08, 0.15, 0.21, 2.38, 0, -0.22, 0.056, 0.2, 0.04, true);
  } else if (style === 'megumi_urchin') {
    // Wild radial sea-urchin dark spikes
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + 0.15;
      addSpike(
        Math.cos(a) * 0.16,
        0.19,
        Math.sin(a) * 0.15 - 0.02,
        Math.sin(a) * 0.62,
        0,
        -Math.cos(a) * 0.85,
        0.082,
        0.34,
        0.05,
        true
      );
    }
    addSpike(0, 0.24, -0.02, -0.1, 0, 0, 0.08, 0.3, 0.03, true);
  } else if (style === 'hisoka_slick') {
    // Tall swept-back slick wave exposing painted forehead
    addSpike(0, 0.2, -0.06, -0.78, 0, 0, 0.13, 0.36, 0.08, true);
    addSpike(-0.14, 0.18, -0.08, -0.85, 0, 0.28, 0.095, 0.3, 0.06, true);
    addSpike(0.14, 0.18, -0.08, -0.85, 0, -0.28, 0.095, 0.3, 0.06, true);
  } else if (style === 'trunks_parted') {
    // Sleek middle-parted curtain bangs + darker undercut nape
    for (const s of [-1, 1] as const) {
      addSpike(s * 0.11, 0.17, 0.205, 2.34, 0, -s * 0.26, 0.068, 0.27, 0.04, true);
      addSpike(s * 0.21, 0.08, 0.07, 2.65, 0, -s * 0.18, 0.062, 0.26, 0.03, true);
    }
    const nape = new THREE.Mesh(
      createSculptedSlabGeo(0.28, 0.18, 0.12, 0.02, 0.02),
      shadeMat
    );
    nape.position.set(0, -0.01, -0.2);
    hairPivot.add(nape);
  } else if (style === 'sasuke_duckbutt') {
    // Swept-back flared duckbutt spikes + long cheek-framing front locks
    for (let i = -2; i <= 2; i += 1) {
      addSpike(i * 0.085, 0.18, -0.15, -0.85, 0, -i * 0.26, 0.095, 0.38 - Math.abs(i) * 0.04, 0.08, true);
    }
    for (const s of [-1, 1] as const) {
      addSpike(s * 0.16, 0.14, 0.18, 2.55, 0, -s * 0.12, 0.056, 0.32, 0.03, true);
      addSpike(s * 0.05, 0.17, 0.21, 2.38, 0, -s * 0.18, 0.045, 0.2, 0.03, true);
    }
  } else if (style === 'killua_fluffy' || style === 'tanjiro_swept' || style === 'levi_undercut' || style === 'luffy_bangs' || style === 'jinwoo_monarch' || style === 'blindfold') {
    // Sleek anime swept/layered styles tuned per character
    for (let i = -2; i <= 2; i += 1) {
      const ang = i * 0.36;
      addSpike(
        Math.sin(ang) * 0.15,
        0.16,
        -0.14 - Math.cos(ang) * 0.05,
        (style === 'tanjiro_swept' ? -0.62 : -0.95) - (Math.abs(i) % 2) * 0.18,
        0,
        -ang * 0.55,
        style === 'killua_fluffy' ? 0.088 : 0.076,
        0.26 + (i === 0 ? 0.05 : 0),
        0.04,
        true
      );
    }
    for (let b = -2; b <= 2; b += 1) {
      if (style === 'levi_undercut' && b === 0) continue; // crisp center part
      const bx = b * 0.072;
      addSpike(
        bx,
        0.172,
        0.198 - Math.abs(b) * 0.012,
        2.22 + (b % 2) * 0.06,
        0,
        -b * (style === 'levi_undercut' ? 0.28 : 0.18),
        0.046,
        (style === 'luffy_bangs' ? 0.135 : 0.15) - Math.abs(b) * 0.012,
        0.03,
        true
      );
    }
  } else {
    // Safe fallback swept anime locks (lifted above eyes for 2.5D readability)
    for (let i = -2; i <= 2; i += 1) {
      const ang = i * 0.36;
      addSpike(Math.sin(ang) * 0.15, 0.16, -0.14 - Math.cos(ang) * 0.05, -0.95, 0, -ang * 0.55, 0.076, 0.25, 0.04, true);
    }
    for (let b = -2; b <= 2; b += 1) {
      addSpike(b * 0.072, 0.172, 0.198, 2.22, 0, -b * 0.16, 0.046, 0.145, 0.03, true);
    }
  }

  return { hairPivot, hairLocks };
}

// ============================================================================
// SCULPTED 3D ANIME EXPRESSIVE FACE & HEADGEAR
// ============================================================================

// Facial atlas 512x512 rendering, caching, and conforming shield geometry moved to ./characterFaceAtlas.ts

function buildExpressiveFace(
  eyeShape: ChibiEyeShape | undefined,
  eyeColor: string,
  skinColor: string,
  facialMark: ChibiFacialMark,
  trackFlash: { mats: SemiChibiFlashMat[]; colors: THREE.Color[]; intensities: number[] },
  charId: string,
  stageIndex: number,
  hairColor: string,
  headShape: ChibiVisualProfile['headShape'] = 'balanced',
  isFatBuu = false
): SemiChibiRig3D['expressionNodes'] & { faceRoot: THREE.Group } {
  const faceRoot = new THREE.Group();
  const faceProfile = resolveCharacterFaceProfile(
    charId,
    stageIndex,
    facialMark,
    eyeShape,
    hairColor
  );

  // Pre-build cached high-resolution 512x512 layered CanvasTexture atlas for ALL 7 expressions
  const expressions: SemiChibiExpression[] = [
    'idle',
    'charging',
    'attack',
    'special',
    'hurt',
    'low_hp',
    'guard',
    'smirk',
    'ko',
    'victory',
  ];
  const atlasTextures = {} as Record<SemiChibiExpression, THREE.Texture>;
  const usedFaceTexList: THREE.Texture[] = [];
  for (const expr of expressions) {
    const tex = getFaceAtlasTexture512(
      faceProfile,
      expr,
      eyeColor,
      skinColor,
      hairColor,
      facialMark,
      stageIndex
    );
    atlasTextures[expr] = tex;
    usedFaceTexList.push(tex);
  }
  retainFaceAtlasTextures(usedFaceTexList);
  faceRoot.userData.__faceTextures = usedFaceTexList;

  // Single exact-fit curved face shield hugging the front & 3/4 cheeks with zero clipping or z-fighting
  const faceGeo = createConformingFaceShieldGeo(headShape, isFatBuu);
  const faceMat = new THREE.MeshBasicMaterial({
    map: atlasTextures.idle,
    transparent: true,
    toneMapped: false,
    alphaTest: 0,
    depthWrite: false,
    depthTest: true,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.renderOrder = 3;
  faceMesh.userData.isAnimeFaceDetail = true;
  faceRoot.add(faceMesh);

  // Keep only genuine 3D silhouette protrusions (Usopp nose, Chopper nose, Nezuko bamboo, beards, shark/skull grins)
  const teethMat = makeToonMat('#F8FAFC', { steps: 3 });
  const mark = (mesh: THREE.Object3D) => {
    mesh.userData.isAnimeFaceDetail = true;
    faceRoot.add(mesh);
  };

  if (facialMark === 'long_nose') {
    const longNose = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: 0, rx: 0.026, rz: 0.024 },
          { y: 0.18, rx: 0.022, rz: 0.02 },
          { y: 0.21, rx: 0.012, rz: 0.012 },
        ],
        8
      ),
      makeToonMat(skinColor, { steps: 3, trackFlash })
    );
    longNose.rotation.x = Math.PI * 0.5;
    longNose.position.set(0, -0.072, 0.236);
    mark(longNose);
  } else if (facialMark === 'chopper_nose') {
    const cNose = new THREE.Mesh(
      createSculptedOrbGeo(0.032, 0.024, 0.028, 10, 6),
      makeToonMat('#2563EB', { steps: 3, trackFlash })
    );
    cNose.position.set(0, -0.068, 0.244);
    mark(cNose);
  }

  if (facialMark === 'bamboo') {
    const bamboo = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.09, rx: 0.034, rz: 0.034 },
          { y: 0.09, rx: 0.034, rz: 0.034 },
        ],
        10
      ),
      makeToonMat('#16A34A', { steps: 4, trackFlash })
    );
    bamboo.rotation.z = Math.PI * 0.5;
    bamboo.position.set(0, -0.135, 0.24);
    mark(bamboo);
    const strap = new THREE.Mesh(
      createSculptedRingGeo(0.262, 0.012, 18, 0.8),
      makeToonMat('#DC2626', { steps: 3 })
    );
    strap.position.set(0, -0.135, 0);
    mark(strap);
  } else if (
    facialMark === 'beard_white' ||
    facialMark === 'mustache_beard' ||
    facialMark === 'beard_flame'
  ) {
    const bCol = facialMark === 'beard_flame' ? '#EA580C' : '#F8FAFC';
    const bMat = makeToonMat(bCol, { steps: 3, trackFlash });
    for (const s of [-1, 1] as const) {
      const must = new THREE.Mesh(createSculptedSpireGeo(0.036, 0.025, 0.15, 5, 0.03), bMat);
      must.position.set(s * 0.022, -0.125, 0.236);
      must.rotation.set(0.18, 0, -s * 1.42);
      mark(must);
    }
    if (facialMark !== 'mustache_beard') {
      const beard = new THREE.Mesh(createSculptedSpireGeo(0.088, 0.06, 0.19, 6, 0.02), bMat);
      beard.position.set(0, -0.175, 0.205);
      beard.rotation.x = Math.PI - 0.15;
      mark(beard);
    }
  } else if (facialMark === 'shark_grin') {
    const grin = new THREE.Mesh(
      createSculptedSlabGeo(0.14, 0.026, 0.01, 0.002, 0.004),
      teethMat
    );
    grin.position.set(0, -0.145, 0.228);
    mark(grin);
  } else if (facialMark === 'skull_face') {
    const skull = new THREE.Mesh(
      createSculptedSlabGeo(0.16, 0.08, 0.012, 0.003, 0.005),
      teethMat
    );
    skull.position.set(0, -0.12, 0.228);
    mark(skull);
  }

  return {
    faceRoot,
    faceMat,
    faceMesh,
    atlasTextures,
    profileId: faceProfile.id,
    current: 'idle',
  };
}

export function resetSemiChibiExpression3D(rig: SemiChibiRig3D): void {
  applySemiChibiExpression3D(rig, 'idle');
  rig.headGroup.rotation.set(0, 0, 0);
  rig.bodyGroup.rotation.set(0, 0, 0);
  rig.bodyGroup.rotation.order = 'XYZ';
  rig.kiChargeAura.position.set(0, 0, 0);
  const st = rig.root.userData.__animSmooth as _RigSmoothState | undefined;
  if (st) {
    st.victoryTime = 0;
    st.defeatTime = 0;
    st.lastRoundPose = 'none';
  }
}

export function applySemiChibiExpression3D(
  rig: SemiChibiRig3D,
  expression: SemiChibiExpression
): void {
  // Solo actualiza el CanvasTexture cuando cambia (characterId, expressionState)
  if (rig.expressionNodes.current === expression) return;
  rig.expressionNodes.current = expression;
  const en = rig.expressionNodes;

  const nextTex = en.atlasTextures[expression] || en.atlasTextures.idle;
  if (en.faceMat.map !== nextTex) {
    en.faceMat.map = nextTex;
    en.faceMat.needsUpdate = true;
  }
}

function addHeadgear3D(
  headGroup: THREE.Group,
  headgear: ChibiHeadgear,
  primaryColor: string,
  secondaryColor: string,
  trackFlash: { mats: SemiChibiFlashMat[]; colors: THREE.Color[]; intensities: number[] },
  charId?: string
): void {
  if (headgear === 'none') return;
  const accentMat = makeToonMat(secondaryColor, { steps: 4, trackFlash });
  const metalMat = makeToonMat('#CBD5E1', { steps: 4, trackFlash });

  if (headgear === 'headband') {
    // Classic shinobi dark blue/black cloth headband (NEVER orange like primaryColor!)
    const clothBandMat = makeToonMat(secondaryColor || '#141B29', { steps: 3, finish: 'cloth', trackFlash });
    const band = new THREE.Mesh(
      createSculptedRingGeo(0.272, 0.034, 24, 1.35),
      clothBandMat
    );
    band.position.y = 0.095;
    addCelOutline(band, 1.04, 'detail');
    headGroup.add(band);
    // Shiny curved forehead metal plate with subtle engraved leaf emblem
    const plate = new THREE.Mesh(
      createSculptedSlabGeo(0.2, 0.072, 0.026, 0.008, 0.01),
      metalMat
    );
    plate.position.set(0, 0.095, 0.264);
    addCelOutline(plate, 1.05, 'detail');
    headGroup.add(plate);
    const leafRing = new THREE.Mesh(
      createSculptedRingGeo(0.019, 0.005, 14, 0.8),
      makeToonMat('#1E293B', { steps: 3 })
    );
    leafRing.rotation.x = Math.PI * 0.5;
    leafRing.position.set(0, 0.095, 0.278);
    headGroup.add(leafRing);
    // Rear knot & twin flowing dark headband tails (unmistakable from back view!)
    const hKnot = new THREE.Mesh(createSculptedOrbGeo(0.048, 0.04, 0.042, 10, 8), clothBandMat);
    hKnot.position.set(0, 0.088, -0.272);
    headGroup.add(hKnot);
    for (const s of [-1, 1] as const) {
      const hTail = new THREE.Mesh(createSculptedSlabGeo(0.042, 0.2, 0.016, 0.004, 0.006), clothBandMat);
      hTail.position.set(s * 0.045, -0.01, -0.285);
      hTail.rotation.set(0.28, 0, s * 0.34);
      headGroup.add(hTail);
    }
  } else if (headgear === 'bandana') {
    if (charId === 'piccolo') {
      // Iconic thick wrapped white Namekian turban + front crest + drooping cloth tail
      const whiteMat = makeToonMat('#F8FAFC', { steps: 4, trackFlash });
      const turban = new THREE.Mesh(
        createSculptedLoftGeo(
          [
            { y: 0.08, rx: 0.295, rz: 0.282, zOff: -0.012 },
            { y: 0.19, rx: 0.305, rz: 0.292, zOff: -0.012 },
            { y: 0.29, rx: 0.24, rz: 0.23, zOff: -0.012 },
            { y: 0.33, rx: 0.12, rz: 0.12, zOff: -0.012 },
          ],
          18
        ),
        whiteMat
      );
      headGroup.add(turban);
      const wrapRing = new THREE.Mesh(createSculptedRingGeo(0.305, 0.036, 18, 1.25), whiteMat);
      wrapRing.position.set(0, 0.145, -0.008);
      headGroup.add(wrapRing);
      const tail = new THREE.Mesh(createSculptedSlabGeo(0.12, 0.26, 0.026, 0.008, 0.012), whiteMat);
      tail.position.set(0, 0.08, -0.29);
      tail.rotation.x = 0.28;
      headGroup.add(tail);
    } else {
      const band = new THREE.Mesh(
        createSculptedRingGeo(0.262, 0.038, 20, 1.3),
        makeToonMat(primaryColor, { steps: 3, trackFlash })
      );
      band.position.y = 0.1;
      headGroup.add(band);
    }
  } else if (headgear === 'straw_hat') {
    const brim = new THREE.Mesh(
      createSculptedDiscPlateGeo(0.46, 0.46, 0.026, 22),
      makeToonMat('#FACC15', { steps: 4, trackFlash })
    );
    brim.position.y = 0.2;
    headGroup.add(brim);
    const crown = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: 0, rx: 0.25, rz: 0.25 },
          { y: 0.11, rx: 0.23, rz: 0.23 },
          { y: 0.16, rx: 0.15, rz: 0.15 },
        ],
        16
      ),
      makeToonMat('#FACC15', { steps: 4, trackFlash })
    );
    crown.position.y = 0.21;
    headGroup.add(crown);
    const ribbon = new THREE.Mesh(
      createSculptedRingGeo(0.245, 0.022, 18, 1.15),
      makeToonMat('#DC2626', { steps: 3, trackFlash })
    );
    ribbon.position.y = 0.225;
    headGroup.add(ribbon);
  } else if (headgear === 'horns') {
    for (const s of [-1, 1] as const) {
      const horn = new THREE.Mesh(
        createSculptedSpireGeo(0.048, 0.045, 0.26, 6, 0.08),
        accentMat
      );
      horn.position.set(s * 0.15, 0.22, 0.03);
      horn.rotation.set(0.18, 0, -s * 0.45);
      headGroup.add(horn);
    }
  } else if (headgear === 'crown' || headgear === 'tiara') {
    const ring = new THREE.Mesh(
      createSculptedRingGeo(0.22, 0.022, 16, 1.2),
      makeToonMat('#FACC15', { steps: 4, emissive: '#D97706', emissiveIntensity: 0.2, trackFlash })
    );
    ring.position.y = 0.24;
    headGroup.add(ring);
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(
        createSculptedSpireGeo(0.03, 0.025, 0.1, 4, 0),
        makeToonMat('#FEF08A', { steps: 3, trackFlash })
      );
      tip.position.set(Math.cos(a) * 0.21, 0.25, Math.sin(a) * 0.21);
      headGroup.add(tip);
    }
  } else if (headgear === 'blindfold') {
    const wrap = new THREE.Mesh(
      createSculptedRingGeo(0.262, 0.045, 20, 1.4),
      makeToonMat('#0F172A', { steps: 3, trackFlash })
    );
    wrap.position.y = -0.015;
    headGroup.add(wrap);
  } else if (headgear === 'scouter') {
    const lens = new THREE.Mesh(
      createSculptedSlabGeo(0.12, 0.075, 0.025, 0.008, 0.015),
      makeToonMat('#22C55E', { steps: 3, transparent: true, opacity: 0.85, emissive: '#16A34A', emissiveIntensity: 0.45 })
    );
    lens.position.set(0.11, -0.02, 0.24);
    headGroup.add(lens);
  } else if (headgear === 'goggles' || headgear === 'sunglasses' || headgear === 'glasses') {
    const col = headgear === 'sunglasses' ? '#111827' : headgear === 'glasses' ? '#E2E8F0' : '#38BDF8';
    for (const s of [-1, 1] as const) {
      const lens = new THREE.Mesh(
        createSculptedSlabGeo(0.095, headgear === 'glasses' ? 0.048 : 0.058, 0.025, 0.008, 0.018),
        makeToonMat(col, { steps: 3, transparent: headgear === 'glasses', opacity: headgear === 'glasses' ? 0.52 : 1, trackFlash })
      );
      lens.position.set(s * 0.088, headgear === 'goggles' ? 0.1 : -0.022, 0.242);
      headGroup.add(lens);
    }
    const bridge = new THREE.Mesh(
      createSculptedSlabGeo(0.055, 0.012, 0.015, 0.002, 0.002),
      makeToonMat('#1E293B', { steps: 3 })
    );
    bridge.position.set(0, headgear === 'goggles' ? 0.1 : -0.02, 0.244);
    headGroup.add(bridge);
  } else if (headgear === 'eyepatch') {
    const patch = new THREE.Mesh(
      createSculptedSlabGeo(0.1, 0.072, 0.02, 0.006, 0.01),
      makeToonMat('#0F172A', { steps: 3 })
    );
    patch.position.set(0.094, -0.02, 0.238);
    headGroup.add(patch);
    const strap = new THREE.Mesh(createSculptedRingGeo(0.258, 0.012, 18, 0.7), makeToonMat('#0F172A', { steps: 3 }));
    strap.position.y = -0.01;
    strap.rotation.z = 0.22;
    headGroup.add(strap);
  } else if (headgear === 'tobi_mask') {
    const mask = new THREE.Mesh(
      createSculptedOrbGeo(0.262, 0.248, 0.135, 16, 10),
      makeToonMat('#EA580C', { steps: 4, trackFlash })
    );
    mask.position.set(0, -0.015, 0.165);
    headGroup.add(mask);
    const hole = new THREE.Mesh(createSculptedOrbGeo(0.042, 0.036, 0.018, 10, 6), makeToonMat('#0F172A', { steps: 3 }));
    hole.position.set(-0.085, -0.012, 0.285);
    headGroup.add(hole);
  } else if (headgear === 'boar_mask') {
    // Inosuke's iconic boar head mask
    const boarMat = makeToonMat('#94A3B8', { steps: 4, trackFlash });
    const shell = new THREE.Mesh(createSculptedOrbGeo(0.3, 0.27, 0.31, 14, 10), boarMat);
    shell.position.set(0, 0.02, 0.01);
    headGroup.add(shell);
    const snout = new THREE.Mesh(createSculptedOrbGeo(0.11, 0.085, 0.14, 10, 6), makeToonMat('#FECACA', { steps: 3 }));
    snout.position.set(0, -0.075, 0.275);
    headGroup.add(snout);
    for (const s of [-1, 1] as const) {
      const tusk = new THREE.Mesh(createSculptedSpireGeo(0.026, 0.016, 0.14, 5, 0.04), makeToonMat('#F8FAFC', { steps: 3 }));
      tusk.position.set(s * 0.088, -0.08, 0.29);
      tusk.rotation.set(-0.6, 0, -s * 0.45);
      headGroup.add(tusk);
      const eye = new THREE.Mesh(createSculptedOrbGeo(0.044, 0.044, 0.02, 8, 6), makeToonMat('#38BDF8', { steps: 3, emissive: '#0284C7', emissiveIntensity: 0.3 }));
      eye.position.set(s * 0.105, 0.02, 0.272);
      headGroup.add(eye);
    }
  } else if (headgear === 'chopper_hat') {
    const pinkMat = makeToonMat('#EC4899', { steps: 4, trackFlash });
    const brim = new THREE.Mesh(createSculptedDiscPlateGeo(0.38, 0.38, 0.04, 18), pinkMat);
    brim.position.y = 0.2;
    headGroup.add(brim);
    const top = new THREE.Mesh(
      createSculptedLoftGeo([{ y: 0, rx: 0.24, rz: 0.24 }, { y: 0.26, rx: 0.26, rz: 0.26 }], 16),
      pinkMat
    );
    top.position.y = 0.22;
    headGroup.add(top);
    const xMat = makeToonMat('#F8FAFC', { steps: 3 });
    for (const r of [0.78, -0.78]) {
      const bar = new THREE.Mesh(createSculptedSlabGeo(0.14, 0.032, 0.016, 0.002, 0.002), xMat);
      bar.position.set(0, 0.35, 0.248);
      bar.rotation.z = r;
      headGroup.add(bar);
    }
    for (const s of [-1, 1] as const) {
      const antler = new THREE.Mesh(createSculptedSpireGeo(0.032, 0.022, 0.2, 5, 0.05), makeToonMat('#92400E', { steps: 3 }));
      antler.position.set(s * 0.26, 0.19, 0);
      antler.rotation.z = -s * 0.9;
      headGroup.add(antler);
    }
  } else if (headgear === 'spotted_hat') {
    // Trafalgar Law's iconic white spotted dome hat
    const dome = new THREE.Mesh(createSculptedOrbGeo(0.28, 0.2, 0.27, 16, 10), makeToonMat('#F8FAFC', { steps: 4, trackFlash }));
    dome.position.y = 0.2;
    headGroup.add(dome);
    const spotMat = makeToonMat('#1E293B', { steps: 3 });
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const spot = new THREE.Mesh(createSculptedOrbGeo(0.044, 0.036, 0.016, 8, 5), spotMat);
      spot.position.set(Math.cos(a) * 0.22, 0.17, Math.sin(a) * 0.22);
      spot.lookAt(0, 0.17, 0);
      headGroup.add(spot);
    }
  } else if (headgear === 'pirate_hat' || headgear === 'student_cap') {
    const hatMat = makeToonMat('#0F172A', { steps: 4, trackFlash });
    const crown = new THREE.Mesh(createSculptedSlabGeo(0.46, 0.18, 0.36, 0.02, 0.04), hatMat);
    crown.position.set(0, 0.23, 0.02);
    headGroup.add(crown);
    const visor = new THREE.Mesh(createSculptedSlabGeo(0.32, 0.032, 0.18, 0.008, 0.01), hatMat);
    visor.position.set(0, 0.15, 0.21);
    headGroup.add(visor);
    const badge = new THREE.Mesh(createSculptedOrbGeo(0.042, 0.042, 0.018, 8, 6), makeToonMat('#FACC15', { steps: 3 }));
    badge.position.set(0, 0.23, 0.2);
    headGroup.add(badge);
  } else if (headgear === 'knight_helm') {
    const helm = new THREE.Mesh(createSculptedOrbGeo(0.285, 0.275, 0.285, 16, 12), metalMat);
    helm.position.set(0, 0.07, -0.01);
    headGroup.add(helm);
  }
}

function addBackGearAndAccessories3D(
  backPivot: THREE.Group,
  torsoGroup: THREE.Group,
  backGear: ChibiBackGear,
  outfitStyle: ChibiOutfitStyle,
  charId: string,
  primaryColor: string,
  secondaryColor: string,
  trimColor: string,
  auraColor: string,
  clothPanels: THREE.Object3D[],
  trackFlash: { mats: SemiChibiFlashMat[]; colors: THREE.Color[]; intensities: number[] },
  equippedAccessories: AnimeAccessoryDef[]
): void {
  const accentMat = makeToonMat(trimColor || secondaryColor, { steps: 4, trackFlash });
  const darkMetal = makeToonMat('#1E293B', { steps: 4, trackFlash });
  const bladeMat = makeToonMat('#E2E8F0', { steps: 4, emissive: '#94A3B8', emissiveIntensity: 0.14, trackFlash });

  // Flowing haori/coat flaps ONLY for actual long-coat/haori outfits (removes duplicate obi knot/crest & stray rear flaps on Naruto/Saiyan armor/Goku!)
  const isAlienBare = charId === 'buu' || charId === 'freezer' || charId === 'cell';
  const hasLowerFlaps =
    !isAlienBare &&
    charId !== 'naruto' &&
    outfitStyle !== 'naruto_track' &&
    outfitStyle !== 'saiyan_armor' &&
    outfitStyle !== 'gi_orange' &&
    outfitStyle !== 'gi_purple' &&
    outfitStyle !== 'green_spandex' &&
    outfitStyle !== 'bio_carapace' &&
    outfitStyle !== 'konoha_vest';
  if (hasLowerFlaps) {
    // Tuck haori / coat / cloak bottom flaps cleanly against the hips
    for (const side of [-1, 1] as const) {
      const flap = new THREE.Mesh(
        createSculptedSlabGeo(0.135, 0.23, 0.026, 0.008, 0.012),
        makeToonMat(primaryColor, { steps: 4, trackFlash })
      );
      flap.position.set(side * 0.105, -0.14, -0.132);
      flap.rotation.set(0.16, 0, side * 0.1);
      addCelOutline(flap, 1.03);
      torsoGroup.add(flap);
      clothPanels.push(flap);
    }
  }

  // Back gear
  if (backGear === 'cape' || outfitStyle === 'akatsuki_cloak' || outfitStyle === 'shadow_coat') {
    const capeColor =
      charId === 'buu'
        ? '#9333EA'
        : charId === 'piccolo'
        ? '#F8FAFC'
        : secondaryColor;
    const cape = new THREE.Mesh(
      createSculptedSlabGeo(0.46, 0.56, 0.032, 0.01, 0.02),
      makeToonMat(capeColor, { steps: 4, trackFlash })
    );
    cape.position.set(0, -0.08, -0.19);
    cape.rotation.x = 0.22;
    backPivot.add(cape);
    clothPanels.push(cape);
    if (charId === 'piccolo') {
      // Piccolo's iconic broad white weighted shoulder cape mantle
      const mantle = new THREE.Mesh(
        createSculptedSlabGeo(0.76, 0.14, 0.24, 0.03, 0.04),
        makeToonMat('#F8FAFC', { steps: 4, trackFlash })
      );
      mantle.position.set(0, 0.18, -0.04);
      backPivot.add(mantle);
    }
  } else if (backGear === 'sword' || backGear === 'dual_swords' || backGear === 'katana_3') {
    const angles = backGear === 'sword' ? [0.45] : backGear === 'katana_3' ? [-0.65, 0, 0.65] : [-0.45, 0.45];
    angles.forEach((ang, idx) => {
      const sheath = new THREE.Mesh(
        createSculptedBladeGeo(0.76, 0.06, 0.03),
        idx % 2 === 0 ? darkMetal : bladeMat
      );
      sheath.position.set(0, -0.08, -0.17);
      sheath.rotation.z = ang;
      backPivot.add(sheath);
    });
  } else if (backGear === 'turtle_shell') {
    // Master Roshi's iconic purple tortoise shell
    const shell = new THREE.Mesh(
      createSculptedOrbGeo(0.28, 0.34, 0.16, 14, 10),
      makeToonMat('#7C3AED', { steps: 4, trackFlash })
    );
    shell.position.set(0, 0.02, -0.22);
    backPivot.add(shell);
    const rim = new THREE.Mesh(
      createSculptedRingGeo(0.28, 0.038, 16, 0.8),
      makeToonMat('#F8FAFC', { steps: 3 })
    );
    rim.rotation.x = Math.PI * 0.5;
    rim.position.set(0, 0.02, -0.18);
    backPivot.add(rim);
  } else if (backGear === 'gourd') {
    // Gaara's iconic giant sand gourd
    const gourdMat = makeToonMat('#D6B98C', { steps: 4, trackFlash });
    const bot = new THREE.Mesh(createSculptedOrbGeo(0.2, 0.24, 0.18, 12, 8), gourdMat);
    bot.position.set(-0.08, -0.06, -0.28);
    backPivot.add(bot);
    const top = new THREE.Mesh(createSculptedOrbGeo(0.14, 0.17, 0.14, 12, 8), gourdMat);
    top.position.set(-0.02, 0.24, -0.28);
    backPivot.add(top);
  } else if (backGear === 'scroll') {
    // Jiraiya / Naruto giant red summoning scroll
    const scroll = new THREE.Mesh(
      createSculptedLoftGeo([{ y: -0.34, rx: 0.1, rz: 0.1 }, { y: 0.34, rx: 0.1, rz: 0.1 }], 12),
      makeToonMat('#DC2626', { steps: 4, trackFlash })
    );
    scroll.rotation.z = Math.PI * 0.42;
    scroll.position.set(0, 0.04, -0.24);
    backPivot.add(scroll);
  } else if (backGear === 'nika_cloud') {
    // Gear 5 Luffy swirling white cloud scarf halo
    const cloudMat = makeToonMat('#F8FAFC', { steps: 3, emissive: '#E0F2FE', emissiveIntensity: 0.35 });
    for (let i = 0; i < 8; i += 1) {
      const a = -1.35 + (i / 7) * 2.7;
      const puff = new THREE.Mesh(createSculptedOrbGeo(0.11, 0.095, 0.095, 10, 8), cloudMat);
      puff.position.set(Math.sin(a) * 0.46, 0.16 + Math.cos(a) * 0.28, -0.22);
      backPivot.add(puff);
    }
  } else if (
    backGear === 'wings_crimson' ||
    backGear === 'wings_butterfly' ||
    backGear === 'wings_devil' ||
    backGear === 'wings_ice' ||
    backGear === 'wings_cell'
  ) {
    const wingCol =
      backGear === 'wings_crimson'
        ? '#DC2626'
        : backGear === 'wings_ice'
        ? '#7DD3FC'
        : backGear === 'wings_butterfly'
        ? '#C084FC'
        : backGear === 'wings_cell'
        ? '#14532D'
        : '#312E81';
    const wMat = makeToonMat(wingCol, { steps: 4, trackFlash });
    for (const s of [-1, 1] as const) {
      const wing = new THREE.Mesh(createSculptedCrescentGeo(0.44, 0.035), wMat);
      wing.position.set(s * 0.26, 0.14, -0.18);
      wing.rotation.set(0.2, s * 0.35, -s * 0.52);
      backPivot.add(wing);
      clothPanels.push(wing);
    }
  } else if (backGear === 'orbs_truth' || backGear === 'halo_gold') {
    const orbCount = backGear === 'halo_gold' ? 7 : 6;
    const orbMat = makeToonMat(backGear === 'halo_gold' ? '#FACC15' : '#090D16', {
      steps: 3,
      emissive: backGear === 'halo_gold' ? '#F59E0B' : auraColor,
      emissiveIntensity: 0.45,
      trackFlash,
    });
    for (let i = 0; i < orbCount; i += 1) {
      const a = -1.2 + (i / (orbCount - 1)) * 2.4;
      const orb = new THREE.Mesh(createSculptedOrbGeo(0.056, 0.056, 0.056, 8, 6), orbMat);
      orb.position.set(Math.sin(a) * 0.42, 0.2 + Math.cos(a) * 0.32, -0.2);
      backPivot.add(orb);
    }
  } else if (backGear === 'tail') {
    const tailCol = charId === 'freezer' ? '#EAE6F3' : '#78350F';
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.22, -0.15),
      new THREE.Vector3(0.18, -0.2, -0.36),
      new THREE.Vector3(0.32, -0.02, -0.34),
      new THREE.Vector3(0.22, 0.16, -0.24),
    ]);
    const tail = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 14, charId === 'freezer' ? 0.036 : 0.028, 8, false),
      makeToonMat(tailCol, { steps: 3, trackFlash })
    );
    backPivot.add(tail);
    clothPanels.push(tail);
  } else if (backGear === 'chainsaw') {
    const blade = new THREE.Mesh(createSculptedBladeGeo(0.68, 0.12, 0.04), bladeMat);
    blade.position.set(0, 0.12, -0.2);
    blade.rotation.z = 0.25;
    backPivot.add(blade);
  }

  // Equipped accessory visual highlight halo/crest
  if (equippedAccessories.length > 0) {
    const crownGem = new THREE.Mesh(
      createSculptedOrbGeo(0.045, 0.045, 0.045, 8, 5),
      makeToonMat(auraColor, { emissive: auraColor, emissiveIntensity: 0.7 })
    );
    crownGem.position.set(0, 0.2, -0.17);
    backPivot.add(crownGem);
  }
}

function addHandItem3D(
  handPivot: THREE.Group,
  handItem: ChibiHandItem,
  auraColor: string,
  trackFlash: { mats: SemiChibiFlashMat[]; colors: THREE.Color[]; intensities: number[] }
): void {
  if (handItem === 'none') return;
  const bladeMat = makeToonMat('#F1F5F9', {
    steps: 4,
    emissive: auraColor,
    emissiveIntensity: 0.22,
    trackFlash,
  });
  const hiltMat = makeToonMat('#1E293B', { steps: 3, trackFlash });
  const guardMat = makeToonMat('#FACC15', { steps: 4, trackFlash });

  if (handItem === 'katana' || handItem === 'dual_katana' || handItem === 'great_sword') {
    const len = handItem === 'great_sword' ? 0.92 : 0.72;
    const width = handItem === 'great_sword' ? 0.11 : 0.055;
    const hilt = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.12, rx: 0.024, rz: 0.024 },
          { y: 0.08, rx: 0.026, rz: 0.026 },
        ],
        8
      ),
      hiltMat
    );
    hilt.rotation.x = Math.PI / 2;
    handPivot.add(hilt);
    const guard = new THREE.Mesh(createSculptedDiscPlateGeo(0.068, 0.068, 0.02, 10), guardMat);
    guard.position.z = 0.08;
    guard.rotation.x = Math.PI / 2;
    handPivot.add(guard);
    const blade = new THREE.Mesh(createSculptedBladeGeo(len, width, 0.03), bladeMat);
    blade.rotation.x = Math.PI / 2;
    blade.position.z = 0.09;
    blade.castShadow = true;
    handPivot.add(blade);
  } else if (handItem === 'staff') {
    const staff = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.45, rx: 0.024, rz: 0.024 },
          { y: 0.65, rx: 0.026, rz: 0.026 },
        ],
        8
      ),
      makeToonMat('#DC2626', { steps: 4, trackFlash })
    );
    staff.rotation.x = Math.PI * 0.42;
    handPivot.add(staff);
  } else if (handItem === 'aura_fist' || handItem === 'gauntlets') {
    const auraFist = new THREE.Mesh(
      createSculptedOrbGeo(0.11, 0.11, 0.12, 10, 6),
      makeToonMat(auraColor, {
        steps: 3,
        emissive: auraColor,
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.72,
      })
    );
    handPivot.add(auraFist);
  }
}

// ============================================================================
// MAIN BUILDER: SEMI-CHIBI ARTICULATED ANIME WARRIOR RIG
// ============================================================================

export function buildSemiChibiRig3D(params: {
  charId: string;
  stageIndex: number;
  profile: ChibiVisualProfile;
  isPlayer: boolean;
  isBoss: boolean;
  isElite?: boolean;
  roleKind?: SemiChibiRoleKind;
  equippedAccessories?: AnimeAccessoryDef[];
}): SemiChibiRig3D {
  const {
    charId,
    stageIndex,
    profile,
    isPlayer,
    isBoss,
    isElite = false,
    roleKind = isPlayer ? 'player' : isBoss ? 'boss' : isElite ? 'elite' : 'normal',
    equippedAccessories = [],
  } = params;

  const trackFlash: {
    mats: SemiChibiFlashMat[];
    colors: THREE.Color[];
    intensities: number[];
  } = { mats: [], colors: [], intensities: [] };

  const root = new THREE.Group();
  const proceduralGroup = new THREE.Group();
  root.add(proceduralGroup);

  const auraColor = profile.trimColor || profile.auraColor || '#38BDF8';
  const isArmorChar = profile.outfitStyle === 'saiyan_armor' || charId === 'freezer';
  const skinMat = makeToonMat(profile.skinColor || '#F2C094', { steps: 4, finish: 'skin', trackFlash });
  const primaryMat = makeToonMat(profile.primaryColor || '#F97316', { steps: 4, finish: isArmorChar ? 'armor' : 'cloth', trackFlash });
  const secondaryMat = makeToonMat(profile.secondaryColor || '#1E3A8A', { steps: 4, finish: isArmorChar ? 'armor' : 'cloth', trackFlash });
  const trimMat = makeToonMat(profile.trimColor || '#38BDF8', { steps: 4, finish: 'armor', trackFlash });
  const bootMat = makeToonMat('#111827', { steps: 3, finish: 'boot', trackFlash });

  const charKey = charId.toLowerCase();
  const isMassiveIcon =
    charKey === 'broly' ||
    charKey === 'allmight' ||
    charKey === 'whitebeard' ||
    charKey === 'kaido' ||
    charKey === 'escanor' ||
    charKey === 'jiren' ||
    charKey === 'yujiro' ||
    charKey === 'nappa' ||
    charKey === 'raikage' ||
    charKey === 'endeavor' ||
    charKey === 'gyomei' ||
    charKey === 'baki_hanma';
  const isSlenderIcon =
    charKey === 'freezer' ||
    charKey === 'hit' ||
    charKey === 'gojo' ||
    charKey === 'levi' ||
    charKey === 'mikasa' ||
    charKey === 'killua' ||
    charKey === 'sasuke' ||
    charKey === 'hisoka' ||
    charKey === 'sakura' ||
    charKey === 'hinata' ||
    charKey === 'nami' ||
    charKey === 'robin' ||
    charKey === 'nezuko' ||
    charKey === 'shinobu' ||
    charKey === 'mitsuri' ||
    charKey === 'tatsumaki' ||
    charKey === 'makima' ||
    charKey === 'power' ||
    charKey === 'yor' ||
    charKey === 'frieren';

  const buildKind =
    profile.bodyBuild === 'muscular' || profile.bulky || isMassiveIcon
      ? 'muscular'
      : profile.bodyBuild === 'heroic_tall'
      ? 'heroic_tall'
      : profile.bodyBuild === 'slender' || isSlenderIcon
      ? 'slender'
      : profile.bodyBuild === 'compact'
      ? 'compact'
      : 'standard';

  const phys =
    buildKind === 'muscular'
      ? {
          shoulderW: 1.3,
          waistW: 0.98,
          chestDepth: 1.18,
          armW: 1.24,
          legW: 1.16,
          headScale: 1.15,
          neckW: 1.18,
          torsoH: 1.07,
        }
      : buildKind === 'heroic_tall'
      ? {
          shoulderW: 1.16,
          waistW: 0.92,
          chestDepth: 1.08,
          armW: 1.08,
          legW: 1.04,
          headScale: 1.19,
          neckW: 1.05,
          torsoH: 1.05,
        }
      : buildKind === 'slender'
      ? {
          shoulderW: 0.93,
          waistW: 0.82,
          chestDepth: 0.93,
          armW: 0.88,
          legW: 0.93,
          headScale: 1.22,
          neckW: 0.88,
          torsoH: 1.02,
        }
      : buildKind === 'compact'
      ? {
          shoulderW: 0.98,
          waistW: 0.98,
          chestDepth: 1.0,
          armW: 0.96,
          legW: 0.98,
          headScale: 1.3,
          neckW: 0.96,
          torsoH: 0.92,
        }
      : {
          shoulderW: 1.12,
          waistW: 0.9,
          chestDepth: 1.06,
          armW: 1.05,
          legW: 1.03,
          headScale: 1.22,
          neckW: 1.02,
          torsoH: 1.02,
        };

  const buildFactor =
    buildKind === 'muscular'
      ? 1.16
      : buildKind === 'heroic_tall'
      ? 1.06
      : buildKind === 'slender'
      ? 0.9
      : buildKind === 'compact'
      ? 0.95
      : 1.0;

  // Dual-layer grounded contact shadow (deeper crisp boot grounding on bright dojo floor)
  const shadowMesh = new THREE.Mesh(
    createSculptedDiscPlateGeo(0.68 * buildFactor, 0.68 * buildFactor, 0.008, 22),
    new THREE.MeshBasicMaterial({
      map: getSoftShadowDataTexture(),
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  shadowMesh.position.y = 0.014;
  const shadowCore = new THREE.Mesh(
    createSculptedDiscPlateGeo(0.41 * buildFactor, 0.36 * buildFactor, 0.006, 18),
    new THREE.MeshBasicMaterial({
      color: '#03050C',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  shadowCore.position.y = 0.005;
  shadowMesh.add(shadowCore);
  root.add(shadowMesh);

  const auraRing = new THREE.Mesh(
    createSculptedRingGeo(0.56 * buildFactor, 0.032, 22, 0.4),
    new THREE.MeshBasicMaterial({
      color: auraColor,
      transparent: true,
      opacity: isPlayer ? 0.56 : isBoss ? 0.64 : 0.3,
      depthWrite: false,
    })
  );
  auraRing.position.y = 0.032;
  proceduralGroup.add(auraRing);

  // Body hierarchy anchored at pelvis height (~0.72) -> total height ~1.88 with heroic anime proportions
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.72;
  proceduralGroup.add(bodyGroup);

  const torsoGroup = new THREE.Group();
  bodyGroup.add(torsoGroup);

  const isBuu = charId === 'buu';
  const isFatBuu = isBuu && stageIndex === 0;
  const pantsMat = isBuu ? makeToonMat('#F8FAFC', { steps: 4, trackFlash }) : primaryMat;
  const waistW = isFatBuu ? buildFactor : phys.waistW;
  const shoulderW = isFatBuu ? buildFactor : phys.shoulderW;
  const chestD = isFatBuu ? 1.0 : phys.chestDepth;
  const torsoH = isFatBuu ? 1.0 : phys.torsoH;
  const armW = isFatBuu ? buildFactor : phys.armW;
  const legW = isFatBuu ? buildFactor : phys.legW;

  // Pelvis / Hips (smooth 20-seg rounded anatomical curves!)
  const pelvisMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: -0.155, rx: (isBuu ? 0.19 : 0.148) * waistW, rz: (isBuu ? 0.165 : 0.122) * chestD },
        { y: -0.1, rx: (isBuu ? 0.215 : 0.172) * waistW, rz: (isBuu ? 0.185 : 0.142) * chestD },
        { y: -0.04, rx: (isBuu ? 0.218 : 0.176) * waistW, rz: (isBuu ? 0.186 : 0.145) * chestD },
        { y: 0.02, rx: (isBuu ? 0.198 : 0.156) * waistW, rz: (isBuu ? 0.165 : 0.13) * chestD },
      ],
      20
    ),
    pantsMat
  );
  pelvisMesh.castShadow = true;
  addCelOutline(pelvisMesh, 1.038);
  torsoGroup.add(pelvisMesh);

  // Waist / Obi Belt wrap + dimensional front buckle/knot (Majin gold/black M belt for Buu!)
  const beltMat = isBuu ? makeToonMat('#111827', { steps: 3, finish: 'boot', trackFlash }) : secondaryMat;
  const beltMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: -0.032, rx: (isFatBuu ? 0.218 : 0.158) * waistW, rz: (isFatBuu ? 0.186 : 0.134) * chestD },
        { y: 0.018, rx: (isFatBuu ? 0.232 : 0.174) * waistW, rz: (isFatBuu ? 0.198 : 0.148) * chestD },
        { y: 0.072, rx: (isFatBuu ? 0.222 : 0.164) * waistW, rz: (isFatBuu ? 0.188 : 0.138) * chestD },
      ],
      20
    ),
    beltMat
  );
  beltMesh.castShadow = true;
  addCelOutline(beltMesh, 1.032);
  torsoGroup.add(beltMesh);

  const bucklePlate = new THREE.Mesh(
    isBuu
      ? createSculptedSlabGeo(0.095 * waistW, 0.072, 0.036, 0.012, 0.016)
      : createSculptedOrbGeo(0.056 * waistW, 0.042, 0.032, 14, 10),
    isBuu ? makeToonMat('#FACC15', { steps: 4, finish: 'metal', trackFlash }) : beltMat
  );
  bucklePlate.position.set(0, 0.022, (isFatBuu ? 0.192 : 0.142) * chestD);
  torsoGroup.add(bucklePlate);

  if (isBuu) {
    // Iconic dark 'M' embossed on Majin Buu's golden belt buckle
    const mMat = makeToonMat('#111827', { steps: 3, finish: 'boot' });
    for (const s of [-1, 1] as const) {
      const mLeg = new THREE.Mesh(createSculptedSlabGeo(0.012, 0.044, 0.012, 0.001, 0.002), mMat);
      mLeg.position.set(s * 0.022, 0.024, isFatBuu ? 0.209 : 0.158 * chestD);
      torsoGroup.add(mLeg);
    }
    const mMid = new THREE.Mesh(createSculptedSlabGeo(0.026, 0.014, 0.012, 0.001, 0.002), mMat);
    mMid.position.set(0, 0.03, isFatBuu ? 0.209 : 0.158 * chestD);
    torsoGroup.add(mMid);
  }

  // Smooth anatomical Torso with strong shonen V-taper (waistW -> shoulderW * chestD)
  const chestMat = isBuu ? skinMat : primaryMat;
  const chestMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      isFatBuu
        ? [
            { y: 0.03, rx: 0.275 * buildFactor, rz: 0.238 },
            { y: 0.115, rx: 0.34 * buildFactor, rz: 0.296 },
            { y: 0.205, rx: 0.355 * buildFactor, rz: 0.304 },
            { y: 0.29, rx: 0.322 * buildFactor, rz: 0.268 },
            { y: 0.358, rx: 0.276 * buildFactor, rz: 0.218 },
            { y: 0.41, rx: 0.222 * buildFactor, rz: 0.172 },
            { y: 0.445, rx: 0.172 * buildFactor, rz: 0.132 },
          ]
        : [
            { y: 0.045 * torsoH, rx: 0.14 * waistW, rz: 0.116 * chestD },
            { y: 0.118 * torsoH, rx: 0.17 * (waistW * 0.72 + shoulderW * 0.28), rz: 0.134 * chestD },
            { y: 0.195 * torsoH, rx: 0.218 * (waistW * 0.35 + shoulderW * 0.65), rz: 0.154 * chestD },
            { y: 0.278 * torsoH, rx: 0.258 * shoulderW, rz: 0.17 * chestD },
            { y: 0.355 * torsoH, rx: 0.272 * shoulderW, rz: 0.166 * chestD },
            { y: 0.41 * torsoH, rx: 0.226 * shoulderW, rz: 0.145 * chestD },
            { y: 0.446 * torsoH, rx: 0.164 * (shoulderW * 0.4 + phys.neckW * 0.6), rz: 0.116 * chestD },
          ],
      22
    ),
    chestMat
  );
  chestMesh.castShadow = true;
  addCelOutline(chestMesh, 1.038);
  torsoGroup.add(chestMesh);

  if (isFatBuu) {
    // Open black & gold-trimmed Majin vest sides over Fat Buu's pink belly
    const vestMat = makeToonMat('#1E293B', { steps: 4, trackFlash });
    for (const s of [-1, 1] as const) {
      const panel = new THREE.Mesh(
        createSculptedSlabGeo(0.145 * buildFactor, 0.33, 0.055, 0.014, 0.02),
        vestMat
      );
      panel.position.set(s * 0.19 * buildFactor, 0.26, 0.145);
      panel.rotation.y = s * -0.42;
      torsoGroup.add(panel);
    }
  } else if (!isBuu) {
    for (const s of [-1, 1] as const) {
      const pec = new THREE.Mesh(
        createSculptedOrbGeo(0.104 * shoulderW, 0.072 * torsoH, 0.054 * chestD, 14, 10),
        profile.outfitStyle === 'saiyan_armor'
          ? trimMat
          : charId === 'naruto'
          ? secondaryMat
          : primaryMat
      );
      pec.position.set(s * 0.092 * shoulderW, 0.274 * torsoH, 0.132 * chestD);
      pec.rotation.y = s * -0.16;
      torsoGroup.add(pec);
    }

    // Iconic Saiyan Battle Armor (ribbed abdomen + white chest harness + curved shoulder straps!)
    if (profile.outfitStyle === 'saiyan_armor') {
      const armorWhiteMat = makeToonMat('#F8FAFC', { steps: 4, finish: 'armor', trackFlash });
      const armorGoldMat = makeToonMat(profile.trimColor || '#EAB308', { steps: 4, finish: 'armor', trackFlash });
      const chestPlate = new THREE.Mesh(
        createSculptedLoftGeo(
          [
            { y: 0.15 * torsoH, rx: 0.205 * (waistW * 0.45 + shoulderW * 0.55), rz: 0.156 * chestD },
            { y: 0.275 * torsoH, rx: 0.262 * shoulderW, rz: 0.174 * chestD },
            { y: 0.365 * torsoH, rx: 0.258 * shoulderW, rz: 0.164 * chestD },
          ],
          20
        ),
        armorWhiteMat
      );
      addCelOutline(chestPlate, 1.032);
      torsoGroup.add(chestPlate);
      // Ribbed golden/yellow abdomen armor bands
      for (let r = 0; r < 3; r += 1) {
        const rib = new THREE.Mesh(
          createSculptedSlabGeo(0.24 * (waistW * 0.5 + shoulderW * 0.5), 0.032, 0.038, 0.008, 0.008),
          armorGoldMat
        );
        rib.position.set(0, (0.115 + r * 0.044) * torsoH, 0.148 * chestD);
        torsoGroup.add(rib);
      }
      // Curved shoulder strap arcs
      for (const s of [-1, 1] as const) {
        const strap = new THREE.Mesh(
          createSculptedSlabGeo(0.068 * shoulderW, 0.19 * torsoH, 0.22 * chestD, 0.012, 0.014),
          armorGoldMat
        );
        strap.position.set(s * 0.172 * shoulderW, 0.39 * torsoH, 0);
        strap.rotation.z = s * -0.22;
        addCelOutline(strap, 1.028);
        torsoGroup.add(strap);
      }
    }

    // Iconic Naruto Shippuden black-and-orange high-collar jacket + Uzumaki red back spiral
    if (charId === 'naruto') {
      const jacketBlackMat = makeToonMat('#161A26', { steps: 4, finish: 'cloth', trackFlash });
      const uzumakiRedMat = makeToonMat('#DC2626', { steps: 3, finish: 'cloth', trackFlash });
      const zipMat = makeToonMat('#CBD5E1', { steps: 3, finish: 'metal', trackFlash });
      const upperJacket = new THREE.Mesh(
        createSculptedLoftGeo(
          [
            { y: 0.23 * torsoH, rx: 0.258 * shoulderW, rz: 0.174 * chestD },
            { y: 0.348 * torsoH, rx: 0.28 * shoulderW, rz: 0.176 * chestD },
            { y: 0.412 * torsoH, rx: 0.236 * shoulderW, rz: 0.154 * chestD },
            { y: 0.45 * torsoH, rx: 0.17 * phys.neckW, rz: 0.124 * chestD },
          ],
          20
        ),
        jacketBlackMat
      );
      addCelOutline(upperJacket, 1.032);
      torsoGroup.add(upperJacket);
      // High zip collar
      const highCollar = new THREE.Mesh(
        createSculptedLoftGeo(
          [
            { y: 0.41 * torsoH, rx: 0.146 * phys.neckW, rz: 0.136 * chestD },
            { y: 0.498 * torsoH, rx: 0.152 * phys.neckW, rz: 0.142 * chestD },
          ],
          18
        ),
        jacketBlackMat
      );
      addCelOutline(highCollar, 1.028);
      torsoGroup.add(highCollar);
      // Orange vertical lower jacket hem accent
      const hemTrim = new THREE.Mesh(
        createSculptedRingGeo(0.165 * waistW, 0.018, 20, 0.9),
        jacketBlackMat
      );
      hemTrim.position.y = 0.068 * torsoH;
      torsoGroup.add(hemTrim);
      // Center silver zipper line + pull tab
      const zipper = new THREE.Mesh(
        createSculptedSlabGeo(0.02, 0.38 * torsoH, 0.016, 0.004, 0.004),
        zipMat
      );
      zipper.position.set(0, 0.235 * torsoH, 0.175 * chestD);
      torsoGroup.add(zipper);
      // Iconic red Uzumaki swirl crest on back of jacket
      const swirlBack = new THREE.Mesh(
        createSculptedDiscPlateGeo(0.092 * shoulderW, 0.092 * shoulderW, 0.014, 20),
        uzumakiRedMat
      );
      swirlBack.rotation.x = Math.PI * 0.5;
      swirlBack.position.set(0, 0.302 * torsoH, -0.178 * chestD);
      torsoGroup.add(swirlBack);
      const swirlInner = new THREE.Mesh(
        createSculptedRingGeo(0.052 * shoulderW, 0.01, 16, 0.7),
        makeToonMat('#F8FAFC', { steps: 3, finish: 'cloth' })
      );
      swirlInner.rotation.x = Math.PI * 0.5;
      swirlInner.position.set(0, 0.302 * torsoH, -0.186 * chestD);
      torsoGroup.add(swirlInner);
    } else if (
      (profile.outfitStyle === 'gi_orange' || profile.outfitStyle === 'gi_purple') &&
      charId !== 'freezer' &&
      charId !== 'cell'
    ) {
      // Single crisp back seal + front seal + 3D layered Gi V-neck lapels (no duplicate lower-back crest!)
      const crestRimMat = makeToonMat('#F8FAFC', { steps: 4, finish: 'cloth' });
      const crestMarkMat = makeToonMat('#111827', { steps: 3, finish: 'cloth' });
      const backCrest = new THREE.Mesh(
        createSculptedDiscPlateGeo(0.092 * shoulderW, 0.092 * shoulderW, 0.012, 20),
        crestRimMat
      );
      backCrest.rotation.x = Math.PI * 0.5;
      backCrest.position.set(0, 0.302 * torsoH, -0.17 * chestD);
      torsoGroup.add(backCrest);
      const backSeal = new THREE.Mesh(
        createSculptedRingGeo(0.054 * shoulderW, 0.012, 16, 0.7),
        crestMarkMat
      );
      backSeal.rotation.x = Math.PI * 0.5;
      backSeal.position.set(0, 0.302 * torsoH, -0.178 * chestD);
      torsoGroup.add(backSeal);
      const chestSeal = new THREE.Mesh(
        createSculptedDiscPlateGeo(0.042 * shoulderW, 0.042 * shoulderW, 0.01, 16),
        crestRimMat
      );
      chestSeal.rotation.x = Math.PI * 0.5;
      chestSeal.position.set(-0.088 * shoulderW, 0.296 * torsoH, 0.176 * chestD);
      torsoGroup.add(chestSeal);

      // 3D layered Gi V-neck lapel folds + dark blue inner undershirt triangle
      for (const s of [-1, 1] as const) {
        const lapel = new THREE.Mesh(
          createSculptedSlabGeo(0.05 * shoulderW, 0.24 * torsoH, 0.028, 0.008, 0.01),
          primaryMat
        );
        lapel.position.set(s * 0.068 * shoulderW, 0.32 * torsoH, 0.158 * chestD);
        lapel.rotation.set(-0.18, s * 0.2, s * -0.44);
        addCelOutline(lapel, 1.028);
        torsoGroup.add(lapel);
      }
      const underV = new THREE.Mesh(
        createSculptedSpireGeo(0.074 * shoulderW, 0.026, 0.2 * torsoH, 10, 0),
        secondaryMat
      );
      underV.rotation.x = Math.PI;
      underV.position.set(0, 0.43 * torsoH, 0.162 * chestD);
      torsoGroup.add(underV);
    } else if (
      profile.outfitStyle === 'captain_haori' ||
      profile.outfitStyle === 'survey_corps' ||
      profile.outfitStyle === 'alchemist_coat' ||
      profile.outfitStyle === 'suit_dark'
    ) {
      // Crisp tailored collar lapels so coat/uniform silhouettes stand out clearly at PvP camera distance
      for (const s of [-1, 1] as const) {
        const lapel = new THREE.Mesh(
          createSculptedSlabGeo(0.044 * shoulderW, 0.22 * torsoH, 0.024, 0.006, 0.008),
          trimMat
        );
        lapel.position.set(s * 0.062 * shoulderW, 0.315 * torsoH, 0.158 * chestD);
        lapel.rotation.set(-0.16, s * 0.22, s * -0.34);
        torsoGroup.add(lapel);
      }
    }
  }

  // Freezer chest purple carapace core
  if (charId === 'freezer') {
    const core = new THREE.Mesh(
      createSculptedOrbGeo(0.115 * shoulderW, 0.09 * torsoH, 0.045 * chestD, 12, 8),
      makeToonMat(profile.hairColor || '#7E22CE', { steps: 4, finish: 'armor', trackFlash })
    );
    core.position.set(0, 0.275 * torsoH, 0.158 * chestD);
    torsoGroup.add(core);
  }

  // Undershirt / Gi collar V-neck & chest trim
  const collarMesh = new THREE.Mesh(
    createSculptedRingGeo(0.124 * (shoulderW * 0.45 + phys.neckW * 0.55), 0.03, 16, 0.85),
    isFatBuu ? makeToonMat('#FACC15', { steps: 4, trackFlash }) : isBuu ? skinMat : secondaryMat
  );
  collarMesh.position.set(0, 0.408 * torsoH, 0.026);
  collarMesh.rotation.x = 0.28;
  torsoGroup.add(collarMesh);

  // Sculpted Athletic Neck + Trapezius slope (clearly visible below sleeker heroic head!)
  const neckMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: 0.39 * torsoH, rx: 0.098 * phys.neckW, rz: 0.078 * phys.neckW },
        { y: 0.455 * torsoH, rx: 0.068 * phys.neckW, rz: 0.064 * phys.neckW },
        { y: 0.525 * torsoH, rx: 0.058 * phys.neckW, rz: 0.056 * phys.neckW },
      ],
      12
    ),
    skinMat
  );
  addCelOutline(neckMesh, 1.028, 'face');
  torsoGroup.add(neckMesh);

  // Heroic stylized anime head (~1:3.6–4.0 proportion depending on build — sleeker, cleaner neck & shoulders!)
  const headScale = isFatBuu ? 1.32 : phys.headScale;
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.468 * torsoH + 0.258 * headScale, 0.022);
  headGroup.scale.setScalar(headScale);
  torsoGroup.add(headGroup);

  const headMesh = new THREE.Mesh(
    createSculptedAnimeHeadGeo(isFatBuu ? 'balanced' : profile.headShape || 'balanced'),
    skinMat
  );
  if (isFatBuu) {
    headMesh.scale.set(1.09, 0.96, 1.06);
  }
  headMesh.castShadow = true;
  addCelOutline(headMesh, 1.042, 'face');
  headGroup.add(headMesh);

  // Character-accurate sculpted Ears (helix rim, natural backward tilt, recessed concha; pointed elf/demon/Namekian ears!)
  const isPointedEarChar =
    charKey === 'piccolo' ||
    charKey === 'frieren' ||
    charKey === 'nezuko' ||
    charKey === 'meliodas' ||
    charKey === 'dende' ||
    charKey === 'kaio' ||
    charKey === 'alucard' ||
    charKey === 'cell';

  if (isBuu) {
    // Iconic side ear-hole vents on Majin Buu
    const ventMat = makeToonMat('#701A75', { steps: 3 });
    for (const s of [-1, 1] as const) {
      const vent = new THREE.Mesh(createSculptedOrbGeo(0.018, 0.044, 0.036, 10, 8), ventMat);
      vent.position.set(s * (isFatBuu ? 0.275 : 0.252), -0.02, -0.01);
      vent.userData.isAnimeFaceDetail = true;
      headGroup.add(vent);
    }
  } else if (isPointedEarChar) {
    const innerEarMat = makeToonMat(shadeColor(profile.skinColor || '#F2C094', -0.22), {
      steps: 3,
      finish: 'skin',
      trackFlash,
    });
    for (const s of [-1, 1] as const) {
      const ear = new THREE.Mesh(
        createSculptedSpireGeo(0.034, 0.022, charKey === 'piccolo' ? 0.145 : 0.125, 10, 0.02),
        skinMat
      );
      ear.position.set(s * 0.248, -0.008, -0.012);
      ear.rotation.set(-0.22, -s * 0.2, -s * 1.16);
      addCelOutline(ear, 1.032, 'face');
      ear.userData.isAnimeFaceDetail = true;
      const concha = new THREE.Mesh(createSculptedOrbGeo(0.016, 0.03, 0.01, 10, 6), innerEarMat);
      concha.position.set(0, 0.038, 0.016);
      ear.add(concha);
      headGroup.add(ear);
      if (charKey === 'piccolo') {
        const ant = new THREE.Mesh(createSculptedSpireGeo(0.016, 0.014, 0.22, 8, 0.04), skinMat);
        ant.position.set(s * 0.068, 0.135, 0.205);
        ant.rotation.set(0.82, 0, -s * 0.24);
        addCelOutline(ant, 1.028, 'detail');
        ant.userData.isAnimeFaceDetail = true;
        headGroup.add(ant);
      }
    }
  } else if (charId !== 'freezer' && charId !== 'hit') {
    const innerEarMat = makeToonMat(shadeColor(profile.skinColor || '#F2C094', -0.24), {
      steps: 3,
      finish: 'skin',
      trackFlash,
    });
    for (const s of [-1, 1] as const) {
      const ear = new THREE.Mesh(
        createSculptedOrbGeo(0.034, 0.056, 0.024, 16, 12),
        skinMat
      );
      ear.position.set(s * 0.248, -0.018, -0.014);
      ear.rotation.set(0.06, -s * 0.28, s * -0.18);
      ear.castShadow = true;
      addCelOutline(ear, 1.034, 'face');
      ear.userData.isAnimeFaceDetail = true;
      // Sculpted outer helix rim for authentic anime profile ears
      const helix = new THREE.Mesh(
        createSculptedRingGeo(0.032, 0.008, 16, 1.35),
        skinMat
      );
      helix.rotation.y = Math.PI * 0.5;
      helix.position.set(s * 0.008, 0.004, 0.006);
      ear.add(helix);
      // Recessed sculpted inner ear concha hollow for clean 3D depth
      const concha = new THREE.Mesh(
        createSculptedOrbGeo(0.018, 0.03, 0.01, 10, 8),
        innerEarMat
      );
      concha.position.set(s * 0.012, -0.002, 0.017);
      ear.add(concha);
      headGroup.add(ear);
    }
  }

  // Face + Dynamic Character-Accurate 1024x1024 Supersampled Combat Expressions
  const faceData = buildExpressiveFace(
    profile.eyeShape,
    profile.eyeColor || '#0F172A',
    profile.skinColor || '#F2C094',
    profile.facialMark,
    trackFlash,
    charId,
    stageIndex,
    profile.hairColor || '#111827',
    isFatBuu ? 'balanced' : profile.headShape || 'balanced',
    isFatBuu
  );
  headGroup.add(faceData.faceRoot);

  // Multi-layered Hair / Iconic Alien Cranium / Majin Tentacle
  const { hairPivot, hairLocks } = buildStylizedHairGroup(
    profile.hairStyle,
    profile.hairColor || '#111827',
    profile.hairSecondaryColor,
    charId,
    stageIndex,
    trackFlash,
    profile.skinColor
  );
  headGroup.add(hairPivot);

  // Headgear
  addHeadgear3D(
    headGroup,
    profile.headgear,
    profile.primaryColor || '#F97316',
    profile.secondaryColor || '#1E3A8A',
    trackFlash,
    charId
  );

  // Articulated Upper + Lower Arms (defined deltoid -> bicep taper -> forearm -> wristband -> fist + thumb)
  const buildArm = (side: -1 | 1) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * (0.278 * shoulderW), 0.354 * torsoH, 0.01);
    torsoGroup.add(shoulderPivot);

    const shoulderCap = new THREE.Mesh(
      createSculptedOrbGeo(0.11 * armW, 0.1 * armW, 0.104 * armW, 16, 12),
      isBuu || charId === 'freezer'
        ? skinMat
        : charId === 'naruto'
        ? makeToonMat('#161A26', { steps: 4, finish: 'cloth', trackFlash })
        : charId === 'goku'
        ? secondaryMat
        : profile.outfitStyle === 'saiyan_armor'
        ? makeToonMat('#F8FAFC', { steps: 4, finish: 'armor', trackFlash })
        : primaryMat
    );
    shoulderCap.castShadow = true;
    addCelOutline(shoulderCap, 1.036);
    shoulderPivot.add(shoulderCap);

    // Sculpted deltoid/bicep sleeve cuff for crisp shonen silhouette
    const deltoidAccent = new THREE.Mesh(
      createSculptedRingGeo(0.075 * armW, 0.018, 16, 0.72),
      isBuu ? skinMat : charId === 'naruto' ? trimMat : secondaryMat
    );
    deltoidAccent.position.set(0, -0.052, 0);
    deltoidAccent.visible = !isBuu;
    shoulderPivot.add(deltoidAccent);

    const upperArm = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.22, rx: 0.054 * armW, rz: 0.054 * armW },
          { y: -0.155, rx: 0.07 * armW, rz: 0.068 * armW },
          { y: -0.09, rx: 0.08 * armW, rz: 0.076 * armW },
          { y: -0.03, rx: 0.076 * armW, rz: 0.074 * armW },
          { y: 0, rx: 0.07 * armW, rz: 0.068 * armW },
        ],
        16
      ),
      isBuu ||
        charId === 'freezer' ||
        (profile.outfitStyle === 'gi_orange' && charId === 'goku')
        ? skinMat
        : charId === 'naruto'
        ? makeToonMat('#161A26', { steps: 4, finish: 'cloth', trackFlash })
        : profile.outfitStyle === 'saiyan_armor'
        ? secondaryMat
        : primaryMat
    );
    upperArm.castShadow = true;
    addCelOutline(upperArm, 1.036);
    shoulderPivot.add(upperArm);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.22, 0);
    shoulderPivot.add(forearmPivot);

    const elbowJoint = new THREE.Mesh(
      createSculptedOrbGeo(0.056 * armW, 0.056 * armW, 0.056 * armW, 14, 10),
      charId === 'naruto'
        ? makeToonMat('#161A26', { steps: 4, finish: 'cloth', trackFlash })
        : profile.outfitStyle === 'saiyan_armor'
        ? secondaryMat
        : skinMat
    );
    forearmPivot.add(elbowJoint);

    const forearm = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.2, rx: 0.047 * armW, rz: 0.047 * armW },
          { y: -0.13, rx: 0.058 * armW, rz: 0.057 * armW },
          { y: -0.065, rx: 0.065 * armW, rz: 0.062 * armW },
          { y: 0, rx: 0.056 * armW, rz: 0.055 * armW },
        ],
        16
      ),
      charId === 'naruto'
        ? makeToonMat('#161A26', { steps: 4, finish: 'cloth', trackFlash })
        : profile.outfitStyle === 'saiyan_armor'
        ? secondaryMat
        : skinMat
    );
    forearm.castShadow = true;
    addCelOutline(forearm, 1.036);
    forearmPivot.add(forearm);

    const wristband = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.198, rx: 0.059 * armW, rz: 0.059 * armW },
          { y: -0.15, rx: 0.063 * armW, rz: 0.063 * armW },
          { y: -0.102, rx: 0.065 * armW, rz: 0.065 * armW },
        ],
        16
      ),
      isFatBuu
        ? makeToonMat('#FACC15', { steps: 4, finish: 'boot', trackFlash })
        : isBuu
        ? makeToonMat('#111827', { steps: 3, finish: 'boot', trackFlash })
        : charId === 'naruto'
        ? primaryMat
        : profile.outfitStyle === 'saiyan_armor'
        ? makeToonMat('#F8FAFC', { steps: 4, finish: 'armor', trackFlash })
        : secondaryMat
    );
    forearmPivot.add(wristband);

    const wristRim = new THREE.Mesh(
      createSculptedRingGeo(0.065 * armW, 0.012, 16, 0.72),
      isBuu
        ? makeToonMat('#FACC15', { steps: 4, finish: 'metal', trackFlash })
        : charId === 'naruto'
        ? makeToonMat('#161A26', { steps: 4, finish: 'cloth', trackFlash })
        : charId === 'goku'
        ? makeToonMat('#DC2626', { steps: 3, finish: 'cloth', trackFlash })
        : trimMat
    );
    wristRim.position.y = -0.104;
    forearmPivot.add(wristRim);

    const fistMat = isFatBuu
      ? makeToonMat('#FACC15', { steps: 4, finish: 'boot', trackFlash })
      : profile.outfitStyle === 'saiyan_armor'
      ? makeToonMat('#F8FAFC', { steps: 4, finish: 'armor', trackFlash })
      : skinMat;
    const hand = new THREE.Mesh(
      createSculptedOrbGeo(0.068 * armW, 0.064 * armW, 0.072 * armW, 16, 12),
      fistMat
    );
    hand.position.set(0, -0.236, 0.01);
    hand.castShadow = true;
    addCelOutline(hand, 1.038);
    // Distinct sculpted thumb lobe for readable anime clenched fists
    const thumb = new THREE.Mesh(
      createSculptedOrbGeo(0.029 * armW, 0.036 * armW, 0.03 * armW, 10, 8),
      fistMat
    );
    thumb.position.set(-side * 0.044 * armW, 0.01, 0.038 * armW);
    thumb.rotation.set(0.35, 0, side * 0.55);
    hand.add(thumb);
    forearmPivot.add(hand);

    return { shoulderPivot, forearmPivot, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const handWeaponPivot = new THREE.Group();
  handWeaponPivot.position.set(0, -0.23, 0.03);
  rightArm.forearmPivot.add(handWeaponPivot);
  addHandItem3D(handWeaponPivot, profile.handItem, auraColor, trackFlash);

  // Articulated Upper + Lower Legs (smooth quad -> calf -> ankle -> anime boot or shinobi open-toe sandal!)
  const buildLeg = (side: -1 | 1) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * (0.118 * waistW), -0.12, 0);
    bodyGroup.add(hipPivot);

    const thigh = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.28, rx: (isBuu ? 0.116 : 0.086) * legW, rz: (isBuu ? 0.116 : 0.086) * legW },
          { y: -0.2, rx: (isBuu ? 0.136 : 0.108) * legW, rz: (isBuu ? 0.134 : 0.104) * legW },
          { y: -0.12, rx: (isBuu ? 0.146 : 0.122) * legW, rz: (isBuu ? 0.14 : 0.116) * legW },
          { y: -0.05, rx: (isBuu ? 0.136 : 0.114) * legW, rz: (isBuu ? 0.132 : 0.11) * legW },
          { y: 0, rx: (isBuu ? 0.12 : 0.104) * legW, rz: (isBuu ? 0.118 : 0.1) * legW },
        ],
        18
      ),
      isBuu ? pantsMat : charId === 'freezer' ? skinMat : primaryMat
    );
    thigh.castShadow = true;
    addCelOutline(thigh, 1.036);
    hipPivot.add(thigh);

    // Naruto's iconic white right-thigh bandage wrap & black shinobi kunai holster
    if (charId === 'naruto' && side === 1) {
      const wrapBand = new THREE.Mesh(
        createSculptedRingGeo(0.118 * legW, 0.026, 18, 1.35),
        makeToonMat('#F8FAFC', { steps: 3, finish: 'cloth', trackFlash })
      );
      wrapBand.position.y = -0.145;
      hipPivot.add(wrapBand);
      const pouch = new THREE.Mesh(
        createSculptedSlabGeo(0.048, 0.095, 0.056, 0.008, 0.01),
        makeToonMat('#161A26', { steps: 3, finish: 'boot', trackFlash })
      );
      pouch.position.set(0.125 * legW, -0.145, 0.015);
      addCelOutline(pouch, 1.028);
      hipPivot.add(pouch);
    }

    const shinPivot = new THREE.Group();
    shinPivot.position.set(0, -0.28, 0);
    hipPivot.add(shinPivot);

    const kneePad = new THREE.Mesh(
      createSculptedOrbGeo(0.08 * legW, 0.072 * legW, 0.084 * legW, 14, 10),
      isBuu ? pantsMat : charId === 'freezer' ? skinMat : primaryMat
    );
    shinPivot.add(kneePad);

    const shin = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.24, rx: 0.068 * legW, rz: 0.072 * legW },
          { y: -0.17, rx: (isBuu ? 0.088 : 0.078) * legW, rz: (isBuu ? 0.09 : 0.082) * legW },
          { y: -0.1, rx: (isBuu ? 0.104 : 0.09) * legW, rz: (isBuu ? 0.104 : 0.092) * legW },
          { y: -0.04, rx: (isBuu ? 0.108 : 0.086) * legW, rz: (isBuu ? 0.108 : 0.086) * legW },
          { y: 0, rx: (isBuu ? 0.102 : 0.08) * legW, rz: (isBuu ? 0.102 : 0.08) * legW },
        ],
        18
      ),
      isBuu
        ? makeToonMat('#78350F', { steps: 3, finish: 'boot', trackFlash })
        : charId === 'freezer'
        ? skinMat
        : charId === 'naruto'
        ? primaryMat
        : profile.outfitStyle === 'saiyan_armor'
        ? makeToonMat('#F8FAFC', { steps: 4, finish: 'armor', trackFlash })
        : secondaryMat
    );
    shin.castShadow = true;
    addCelOutline(shin, 1.036);
    shinPivot.add(shin);

    // Boot cuff / trouser cuff band (iconic golden boot cuff on Majin Buu, red Gi cuff on Goku, navy cuff on Naruto!)
    const bootCuff = new THREE.Mesh(
      createSculptedRingGeo(0.084 * legW, 0.019, 18, 0.88),
      isBuu
        ? makeToonMat('#FACC15', { steps: 4, finish: 'metal', trackFlash })
        : charId === 'goku'
        ? makeToonMat('#DC2626', { steps: 3, finish: 'cloth', trackFlash })
        : charId === 'naruto'
        ? makeToonMat('#161A26', { steps: 3, finish: 'cloth', trackFlash })
        : trimMat
    );
    bootCuff.position.y = charId === 'naruto' ? -0.185 : -0.105;
    shinPivot.add(bootCuff);

    const bootMainMat = isBuu
      ? makeToonMat('#78350F', { steps: 3, finish: 'boot', trackFlash })
      : charId === 'freezer'
      ? skinMat
      : charId === 'goku'
      ? secondaryMat
      : charId === 'naruto'
      ? makeToonMat('#1E3A8A', { steps: 3, finish: 'boot', trackFlash })
      : profile.outfitStyle === 'saiyan_armor'
      ? makeToonMat('#F8FAFC', { steps: 4, finish: 'armor', trackFlash })
      : bootMat;

    // Smooth curved rounded anime boot (plush toe dome + arched instep — zero blocky slab!)
    const foot = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.314, rx: 0.082 * legW, rz: 0.132, zOff: 0.042 },
          { y: -0.292, rx: 0.084 * legW, rz: 0.134, zOff: 0.046 },
          { y: -0.262, rx: 0.078 * legW, rz: 0.114, zOff: 0.036 },
          { y: -0.236, rx: 0.07 * legW, rz: 0.088, zOff: 0.016 },
          { y: -0.215, rx: 0.066 * legW, rz: 0.074, zOff: 0.008 },
        ],
        18
      ),
      bootMainMat
    );
    foot.castShadow = true;
    addCelOutline(foot, 1.036);
    shinPivot.add(foot);

    // Character-specific front boot/sandal detail (open-toe shinobi sandal for Naruto, red lace stripe for Goku!)
    const toeCap = new THREE.Mesh(
      createSculptedOrbGeo(0.074 * legW, 0.042, 0.06, 14, 10),
      charId === 'naruto' ? skinMat : bootMainMat
    );
    toeCap.position.set(0, -0.282, 0.108);
    shinPivot.add(toeCap);

    if (charId === 'goku') {
      const laceStripe = new THREE.Mesh(
        createSculptedSlabGeo(0.022 * legW, 0.16, 0.02, 0.004, 0.004),
        makeToonMat('#DC2626', { steps: 3, finish: 'cloth', trackFlash })
      );
      laceStripe.position.set(0, -0.205, 0.098);
      laceStripe.rotation.x = -0.35;
      shinPivot.add(laceStripe);
    }

    // Subtle curved sole rim stripe (rounded ring, golden for Goku/Saiyan, dark slate for Naruto sandals)
    const soleBand = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.318, rx: 0.086 * legW, rz: 0.138, zOff: 0.048 },
          { y: -0.301, rx: 0.087 * legW, rz: 0.139, zOff: 0.048 },
        ],
        18
      ),
      charId === 'goku'
        ? makeToonMat('#FACC15', { steps: 3, finish: 'boot', trackFlash })
        : charId === 'naruto'
        ? makeToonMat('#0F172A', { steps: 3, finish: 'boot', trackFlash })
        : trimMat
    );
    shinPivot.add(soleBand);

    return { hipPivot, shinPivot };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Back Gear & Swaying Cloth (aligned accurately with scaled torsoH!)
  const backGearPivot = new THREE.Group();
  backGearPivot.position.set(0, 0.24 * torsoH, 0);
  torsoGroup.add(backGearPivot);

  const clothPanels: THREE.Object3D[] = [];
  if (!isBuu && charId !== 'freezer' && charId !== 'cell' && profile.outfitStyle !== 'saiyan_armor') {
    // Flowing waist sash knot + twin curved fluttering cloth tails (looks dynamic from behind!)
    const sashKnot = new THREE.Mesh(
      createSculptedOrbGeo(0.068 * waistW, 0.056, 0.05, 14, 10),
      secondaryMat
    );
    sashKnot.position.set(0, 0.02, -0.148 * chestD);
    torsoGroup.add(sashKnot);
    for (const s of [-1, 1] as const) {
      const sashTail = new THREE.Mesh(
        createSculptedLoftGeo(
          [
            { y: -0.24, rx: 0.042 * waistW, rz: 0.016, zOff: -0.055 },
            { y: -0.14, rx: 0.048 * waistW, rz: 0.018, zOff: -0.032 },
            { y: -0.04, rx: 0.036 * waistW, rz: 0.018, zOff: -0.008 },
            { y: 0.02, rx: 0.026 * waistW, rz: 0.016, zOff: 0 },
          ],
          12
        ),
        secondaryMat
      );
      sashTail.position.set(s * 0.052 * waistW, 0.012, -0.156 * chestD);
      sashTail.rotation.set(0.18, s * 0.22, s * 0.24);
      sashTail.castShadow = true;
      addCelOutline(sashTail, 1.03);
      torsoGroup.add(sashTail);
      clothPanels.push(sashTail);
    }
  }
  addBackGearAndAccessories3D(
    backGearPivot,
    torsoGroup,
    profile.backGear,
    profile.outfitStyle,
    charId,
    profile.primaryColor || '#F97316',
    profile.secondaryColor || '#1E3A8A',
    profile.trimColor || '#38BDF8',
    auraColor,
    clothPanels,
    trackFlash,
    equippedAccessories
  );

  // Ki Charging Sphere & Aura Burst Shell (zero primitives)
  const chargeOrb = new THREE.Mesh(
    createSculptedOrbGeo(0.24, 0.24, 0.24, 14, 10),
    new THREE.MeshBasicMaterial({
      color: auraColor,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  chargeOrb.userData.baseColor = auraColor;
  const chargeOrbCore = new THREE.Mesh(
    createSculptedOrbGeo(0.135, 0.135, 0.135, 12, 8),
    new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  chargeOrb.add(chargeOrbCore);
  chargeOrb.position.set(0, 0.95, 0.34);
  chargeOrb.visible = false;
  proceduralGroup.add(chargeOrb);

  const auraShell = new THREE.Mesh(
    createSculptedOrbGeo(0.68 * buildFactor, 0.98, 0.68 * buildFactor, 16, 10),
    new THREE.MeshBasicMaterial({
      color: auraColor,
      transparent: true,
      opacity: 0,
      side: THREE.FrontSide,
      blending: THREE.NormalBlending,
      depthWrite: false,
    })
  );
  auraShell.position.y = 0.95;
  auraShell.visible = false;
  proceduralGroup.add(auraShell);

  // Multi-layered procedural anime Ki-Charging Aura (balanced translucency so it never blows out white on bright arenas)
  const kiChargeAura = new THREE.Group();
  kiChargeAura.visible = false;
  const kiGroundDisc = new THREE.Mesh(
    createSculptedDiscPlateGeo(0.92 * buildFactor, 0.92 * buildFactor, 0.014, 24),
    new THREE.MeshBasicMaterial({
      map: getRadialGlowDataTexture('ring'),
      color: auraColor,
      transparent: true,
      opacity: 0.66,
      blending: THREE.NormalBlending,
      depthWrite: false,
    })
  );
  kiGroundDisc.position.y = 0.04;
  kiChargeAura.add(kiGroundDisc);

  const kiCoreGeo = createSculptedSpireGeo(0.52 * buildFactor, 0.52 * buildFactor, 1.82, 12, 0);
  const kiCoreMesh = new THREE.Mesh(
    kiCoreGeo,
    new THREE.MeshBasicMaterial({
      color: auraColor,
      transparent: true,
      opacity: 0.2,
      side: THREE.FrontSide,
      blending: THREE.NormalBlending,
      depthWrite: false,
    })
  );
  kiCoreMesh.position.y = 0.08;
  kiChargeAura.add(kiCoreMesh);

  const kiPetalsGroup = new THREE.Group();
  const kiPetalCount = 8;
  const kiPetalGeo = createSculptedSpireGeo(0.26 * buildFactor, 0.13 * buildFactor, 1.72, 6, 0.12);
  const kiPetalMatOuter = new THREE.MeshBasicMaterial({
    color: auraColor,
    transparent: true,
    opacity: 0.36,
    side: THREE.FrontSide,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });
  const kiPetalMatInner = new THREE.MeshBasicMaterial({
    color: '#E0F2FE',
    transparent: true,
    opacity: 0.22,
    side: THREE.FrontSide,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });
  for (let i = 0; i < kiPetalCount; i += 1) {
    const ang = (i / kiPetalCount) * Math.PI * 2;
    const rad = (i % 2 === 0 ? 0.52 : 0.42) * buildFactor;
    const petal = new THREE.Mesh(kiPetalGeo, i % 2 === 0 ? kiPetalMatOuter : kiPetalMatInner);
    petal.position.set(Math.cos(ang) * rad, 0.06, Math.sin(ang) * rad);
    petal.rotation.y = -ang + Math.PI * 0.5;
    petal.rotation.x = i % 2 === 0 ? -0.14 : -0.06;
    petal.userData.baseAngle = ang;
    petal.userData.isOuter = i % 2 === 0;
    kiPetalsGroup.add(petal);
  }
  kiChargeAura.add(kiPetalsGroup);

  const kiWaveRings: THREE.Mesh[] = [];
  const kiRingGeo = createSculptedRingGeo(0.68 * buildFactor, 0.042, 24, 0.35);
  for (let i = 0; i < 2; i += 1) {
    const ring = new THREE.Mesh(
      kiRingGeo,
      new THREE.MeshBasicMaterial({
        color: i === 0 ? '#FFFFFF' : auraColor,
        transparent: true,
        opacity: 0.52,
        blending: THREE.NormalBlending,
        depthWrite: false,
      })
    );
    ring.position.y = 0.08 + i * 0.85;
    kiChargeAura.add(ring);
    kiWaveRings.push(ring);
  }

  const kiStreaksGroup = new THREE.Group();
  const kiStreakGeo = createSculptedSpireGeo(0.028, 0.02, 0.66, 4, 0);
  const kiStreakMat = new THREE.MeshBasicMaterial({
    color: auraColor,
    transparent: true,
    opacity: 0.48,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 6; i += 1) {
    const ang = (i / 6) * Math.PI * 2 + 0.3;
    const rad = (0.64 + (i % 2) * 0.16) * buildFactor;
    const st = new THREE.Mesh(kiStreakGeo, kiStreakMat);
    st.position.set(Math.cos(ang) * rad, 0.2 + (i % 3) * 0.45, Math.sin(ang) * rad);
    st.userData.phase = i / 6;
    st.userData.rad = rad;
    st.userData.ang = ang;
    kiStreaksGroup.add(st);
  }
  kiChargeAura.add(kiStreaksGroup);

  const kiGroundShockMat = new THREE.MeshBasicMaterial({
    color: auraColor,
    map: getRadialGlowDataTexture('ring'),
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const kiGroundShockRing = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9 * buildFactor, 1.9 * buildFactor),
    kiGroundShockMat
  );
  kiGroundShockRing.rotation.x = -Math.PI / 2;
  kiGroundShockRing.position.y = 0.045;
  kiChargeAura.add(kiGroundShockRing);

  const kiSparksGroup = new THREE.Group();
  const kiSparkTex = getRadialGlowDataTexture('star');
  const kiSparkMats: THREE.SpriteMaterial[] = [];
  for (let i = 0; i < 4; i += 1) {
    const spMat = new THREE.SpriteMaterial({
      color: i % 2 === 0 ? '#FFFFFF' : auraColor,
      map: kiSparkTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(spMat);
    sp.scale.setScalar(0.32 * buildFactor);
    sp.userData.phase = i * 0.25;
    sp.userData.ang = (i / 4) * Math.PI * 2 + 0.55;
    sp.userData.rad = (0.76 + (i % 2) * 0.18) * buildFactor;
    kiSparksGroup.add(sp);
    kiSparkMats.push(spMat);
  }
  kiChargeAura.add(kiSparksGroup);

  kiChargeAura.userData = {
    groundDisc: kiGroundDisc,
    coreMesh: kiCoreMesh,
    petalsGroup: kiPetalsGroup,
    waveRings: kiWaveRings,
    streaksGroup: kiStreaksGroup,
    streakMat: kiStreakMat,
    groundShockRing: kiGroundShockRing,
    groundShockMat: kiGroundShockMat,
    sparksGroup: kiSparksGroup,
    sparkMats: kiSparkMats,
    auraColor,
    buildFactor,
    petalMatOuter: kiPetalMatOuter,
  };
  proceduralGroup.add(kiChargeAura);

  let roleHalo: THREE.Mesh | undefined;
  if (isBoss || isElite || roleKind === 'tank' || roleKind === 'shooter') {
    const haloCol = isBoss
      ? '#EF4444'
      : isElite
      ? '#F59E0B'
      : roleKind === 'tank'
      ? '#94A3B8'
      : '#A855F7';
    roleHalo = new THREE.Mesh(
      createSculptedRingGeo(0.66 * buildFactor, 0.025, 20, 0.4),
      new THREE.MeshBasicMaterial({
        color: haloCol,
        transparent: true,
        opacity: isBoss ? 0.55 : 0.36,
        depthWrite: false,
      })
    );
    roleHalo.position.y = 0.04;
    proceduralGroup.add(roleHalo);
  }

  const baseScale = isBoss ? 1.46 : isElite ? 1.22 : isPlayer ? 1.08 : 1.04;
  root.scale.setScalar(baseScale);

  return {
    root,
    proceduralGroup,
    bodyGroup,
    torsoGroup,
    headGroup,
    leftArmPivot: leftArm.shoulderPivot,
    leftForearmPivot: leftArm.forearmPivot,
    rightArmPivot: rightArm.shoulderPivot,
    rightForearmPivot: rightArm.forearmPivot,
    leftLegPivot: leftLeg.hipPivot,
    leftShinPivot: leftLeg.shinPivot,
    rightLegPivot: rightLeg.hipPivot,
    rightShinPivot: rightLeg.shinPivot,
    hairPivot,
    hairLocks,
    clothPanels,
    backGearPivot,
    handWeaponPivot,
    auraRing,
    auraShell,
    kiChargeAura,
    chargeOrb,
    shadowMesh,
    roleHalo,
    isBoss,
    isElite,
    isPlayer,
    charId,
    auraColor,
    stageIndex,
    hover: false,
    bobSpeed: profile.bobSpeed || 3.4,
    bobAmp: 0,
    leanFactor: profile.leanFactor || 0.12,
    baseScale,
    materialsToFlash: trackFlash.mats,
    baseEmissiveColors: trackFlash.colors,
    baseEmissiveIntensities: trackFlash.intensities,
    expressionNodes: {
      faceMat: faceData.faceMat,
      faceMesh: faceData.faceMesh,
      atlasTextures: faceData.atlasTextures,
      profileId: faceData.profileId,
      current: faceData.current,
    },
  };
}

// ============================================================================
// ARTICULATED MOTION RIG ANIMATOR (GUARD, STRIDE, WINDUP, KI CHARGE, RECOIL)
// ============================================================================

const _flashWhite = new THREE.Color('#FFFFFF');
const _flashBlue = new THREE.Color('#7DD3FC');
const _flashGold = new THREE.Color('#FACC15');
const _scTargetQuat = new THREE.Quaternion();
const _scYAxis = new THREE.Vector3(0, 1, 0);

function _shortestAngleDiff(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

interface _RigSmoothState {
  init: boolean;
  lastTime: number;
  bodyX: number;
  bodyY: number;
  bodyZ: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  torso: [number, number, number];
  head: [number, number, number];
  lArm: [number, number, number];
  lFore: [number, number, number];
  rArm: [number, number, number];
  rFore: [number, number, number];
  lLeg: [number, number, number];
  lShin: [number, number, number];
  rLeg: [number, number, number];
  rShin: [number, number, number];
  lastFacing: number;
  victoryTime: number;
  defeatTime: number;
  lastRoundPose: 'none' | 'victory' | 'defeat';
}

function _getRigSmoothState(rig: SemiChibiRig3D): _RigSmoothState {
  let st = rig.root.userData.__animSmooth as _RigSmoothState | undefined;
  if (!st) {
    st = {
      init: false,
      lastTime: 0,
      bodyX: 0,
      bodyY: 0.72,
      bodyZ: 0,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      torso: [0, 0, 0],
      head: [0, 0, 0],
      lArm: [0, 0, 0],
      lFore: [0, 0, 0],
      rArm: [0, 0, 0],
      rFore: [0, 0, 0],
      lLeg: [0, 0, 0],
      lShin: [0, 0, 0],
      rLeg: [0, 0, 0],
      rShin: [0, 0, 0],
      lastFacing: 0,
      victoryTime: 0,
      defeatTime: 0,
      lastRoundPose: 'none',
    };
    rig.root.userData.__animSmooth = st;
  }
  return st;
}

function _dampTriple(
  cur: [number, number, number],
  target: THREE.Euler,
  blend: number
): void {
  cur[0] += (target.x - cur[0]) * blend;
  cur[1] += (target.y - cur[1]) * blend;
  cur[2] += (target.z - cur[2]) * blend;
  target.set(cur[0], cur[1], cur[2]);
}

export function animateSemiChibiRig3D(rig: SemiChibiRig3D, p: SemiChibiAnimParams): void {
  const animState = _getRigSmoothState(rig);
  const rawDt =
    typeof p.dt === 'number' && p.dt > 0
      ? p.dt
      : animState.init && p.time > animState.lastTime
      ? p.time - animState.lastTime
      : 0.016;
  const effDt = Math.min(0.055, Math.max(0.004, rawDt));
  const safeVx = Number.isFinite(p.vx) ? p.vx : 0;
  const safeVy = Number.isFinite(p.vy) ? p.vy : 0;
  const safeFacing = Number.isFinite(p.facingAngle) ? p.facingAngle : 0;
  const facingDelta = animState.init ? _shortestAngleDiff(animState.lastFacing, safeFacing) : 0;
  const turnRate = Math.max(-1, Math.min(1, facingDelta / Math.max(0.016, effDt) / 7.5));
  animState.lastTime = p.time;
  animState.lastFacing = safeFacing;

  const speed = Math.hypot(safeVx, safeVy);
  const movingFactor = Math.min(1, speed / 88);
  const sinkY = p.sinkY ?? 0;

  // Camera-relative smooth directional orientation (+Z is model front)
  const isCastingTech = Boolean(p.techCastPhase && p.techCastPhase !== 'none');
  const roundPose = p.roundPose ?? 'none';

  if (roundPose !== animState.lastRoundPose) {
    if (roundPose === 'victory') animState.victoryTime = 0;
    if (roundPose === 'defeat') animState.defeatTime = 0;
    animState.lastRoundPose = roundPose;
  }
  if (roundPose === 'victory') {
    animState.victoryTime += effDt;
  } else if (roundPose === 'defeat') {
    animState.defeatTime += effDt;
  }

  if (roundPose === 'victory') {
    // Orient cleanly toward the 2.5D camera so every unique anime pirueta reads straight-on
    _scTargetQuat.setFromAxisAngle(_scYAxis, 0);
    rig.proceduralGroup.quaternion.slerp(_scTargetQuat, 1 - Math.exp(-12 * effDt));
  } else if (roundPose === 'defeat') {
    // Slightly angle defeated fighter toward camera so face-up cross eyes (X X) read crisp & unmistakable
    _scTargetQuat.setFromAxisAngle(_scYAxis, 0.22);
    rig.proceduralGroup.quaternion.slerp(_scTargetQuat, 1 - Math.exp(-8 * effDt));
  } else if (p.isArenaLocomotion) {
    const targetYaw =
      speed > 14 && p.techCastPhase !== 'release'
        ? Math.atan2(safeVx, safeVy)
        : Math.PI * 0.5 - safeFacing;
    _scTargetQuat.setFromAxisAngle(_scYAxis, targetYaw);
    if (!animState.init) {
      rig.proceduralGroup.quaternion.copy(_scTargetQuat);
    } else {
      rig.proceduralGroup.quaternion.slerp(
        _scTargetQuat,
        1 - Math.exp(-(isCastingTech ? 20 : 14) * effDt)
      );
    }
  } else {
    rig.proceduralGroup.rotation.y = Math.PI * 0.5 - safeFacing;
  }

  // 3D Dynamic 10-State Anime Face Expression Controller
  const overheadActive = (p.overheadOrbTimer ?? 0) > 0.02;
  const isLowHp = typeof p.hpRatio === 'number' && p.hpRatio > 0 && p.hpRatio <= 0.32;
  if (roundPose === 'defeat') {
    applySemiChibiExpression3D(rig, 'ko');
  } else if (roundPose === 'victory') {
    applySemiChibiExpression3D(rig, 'victory');
  } else if (p.hitFlashTimer > 0.02 || (p.staggerTimer ?? 0) > 0.02) {
    applySemiChibiExpression3D(rig, 'hurt');
  } else if (p.isGuarding) {
    applySemiChibiExpression3D(rig, 'guard');
  } else if (p.isJustDodging || (p.justDodgeFlashTimer ?? 0) > 0.1) {
    applySemiChibiExpression3D(rig, 'smirk');
  } else if (
    (p.ultimateBlastTimer ?? 0) > 0.02 ||
    p.techCastPhase === 'release' ||
    (p.attackAnimTimer > 0.02 && (p.attackTier ?? 0) >= 2)
  ) {
    applySemiChibiExpression3D(rig, 'special');
  } else if (p.attackAnimTimer > 0.02 || p.isDashing) {
    applySemiChibiExpression3D(rig, 'attack');
  } else if (
    p.isChargingKi ||
    (p.transformTimer ?? 0) > 0 ||
    overheadActive ||
    p.techCastPhase === 'windup' ||
    p.telegraphRatio > 0.15 ||
    p.bossPhase2
  ) {
    applySemiChibiExpression3D(rig, 'charging');
  } else if (isLowHp) {
    applySemiChibiExpression3D(rig, 'low_hp');
  } else {
    applySemiChibiExpression3D(rig, 'idle');
  }

  // Hit / Ice / Transform Emissive Flash
  for (let i = 0; i < rig.materialsToFlash.length; i += 1) {
    const mat = rig.materialsToFlash[i];
    if (p.hitFlashTimer > 0) {
      mat.emissive.copy(_flashWhite);
      mat.emissiveIntensity = 0.85 * Math.min(1, p.hitFlashTimer * 6);
    } else if (p.frozen) {
      mat.emissive.copy(_flashBlue);
      mat.emissiveIntensity = 0.55;
    } else if ((p.transformTimer ?? 0) > 0) {
      mat.emissive.copy(_flashGold);
      mat.emissiveIntensity = 0.65;
    } else if (overheadActive && p.isGenkidama) {
      mat.emissive.copy(_flashBlue);
      mat.emissiveIntensity = 0.42;
    } else {
      mat.emissive.copy(rig.baseEmissiveColors[i]);
      mat.emissiveIntensity = rig.baseEmissiveIntensities[i];
    }
  }

  // Keep all humanoid characters firmly grounded on the arena floor (no floating/hovering)
  const hoverOffset = 0;
  let bodyY = 0.72 - sinkY;
  let torsoLeanX = 0.08;
  let torsoTwistY = 0;
  const chargeOrbMat = rig.chargeOrb.material as THREE.MeshBasicMaterial;
  const baseOrbColor = String(rig.chargeOrb.userData.baseColor || '#FACC15');

  let overrideScaleX: number | null = null;
  let overrideScaleY: number | null = null;
  let overrideScaleZ: number | null = null;
  let dynamicShadowScale = 1.0 + hoverOffset * 0;
  let dynamicShadowScaleZ = 1.0;

  if (roundPose === 'victory') {
    // 100% unique anime victory pirueta & signature hold pose per character
    rig.kiChargeAura.visible = false;
    rig.chargeOrb.visible = false;
    rig.auraShell.visible = false;
    const stuntDef = evaluateVictoryStunt3D(
      rig.charId,
      animState.victoryTime,
      0.74 - sinkY,
      _victoryPoseOut,
      p.victoryPoseOverride
    );
    rig.bodyGroup.rotation.order = 'YXZ';
    rig.bodyGroup.rotation.set(
      _victoryPoseOut.bodyRotX,
      _victoryPoseOut.bodyRotY,
      _victoryPoseOut.bodyRotZ
    );
    rig.bodyGroup.position.set(
      _victoryPoseOut.bodyX,
      _victoryPoseOut.bodyY,
      _victoryPoseOut.bodyZ
    );
    rig.torsoGroup.rotation.set(_victoryPoseOut.torsoX, _victoryPoseOut.torsoY, _victoryPoseOut.torsoZ);
    rig.headGroup.rotation.set(_victoryPoseOut.headX, _victoryPoseOut.headY, _victoryPoseOut.headZ);
    rig.leftLegPivot.rotation.set(_victoryPoseOut.lLegX, _victoryPoseOut.lLegY, _victoryPoseOut.lLegZ);
    rig.leftShinPivot.rotation.set(_victoryPoseOut.lShinX, 0, 0);
    rig.rightLegPivot.rotation.set(_victoryPoseOut.rLegX, _victoryPoseOut.rLegY, _victoryPoseOut.rLegZ);
    rig.rightShinPivot.rotation.set(_victoryPoseOut.rShinX, 0, 0);
    rig.leftArmPivot.rotation.set(_victoryPoseOut.lArmX, _victoryPoseOut.lArmY, _victoryPoseOut.lArmZ);
    rig.leftForearmPivot.rotation.set(_victoryPoseOut.lForeX, _victoryPoseOut.lForeY, _victoryPoseOut.lForeZ);
    rig.rightArmPivot.rotation.set(_victoryPoseOut.rArmX, _victoryPoseOut.rArmY, _victoryPoseOut.rArmZ);
    rig.rightForearmPivot.rotation.set(_victoryPoseOut.rForeX, _victoryPoseOut.rForeY, _victoryPoseOut.rForeZ);
    overrideScaleX = _victoryPoseOut.scaleX;
    overrideScaleY = _victoryPoseOut.scaleY;
    overrideScaleZ = _victoryPoseOut.scaleZ;
    const airH = Math.max(0, _victoryPoseOut.bodyY - (0.74 - sinkY));
    dynamicShadowScale = Math.max(0.45, 1 - airH * 0.24);
    dynamicShadowScaleZ = dynamicShadowScale;
    // Slight celebratory aura glint during mid-air pirueta
    if (animState.victoryTime < stuntDef.duration) {
      rig.auraShell.visible = true;
      (rig.auraShell.material as THREE.MeshBasicMaterial).opacity = 0.2;
      rig.auraShell.scale.setScalar(1.06);
    }
  } else if (roundPose === 'defeat') {
    // Full dramatic anime collapse onto the floor face-up so X X cross eyes look right at the camera!
    rig.kiChargeAura.visible = false;
    rig.chargeOrb.visible = false;
    rig.auraShell.visible = false;
    const dtKO = animState.defeatTime;
    rig.bodyGroup.rotation.order = 'XYZ';

    let fallX = 0;
    let fallZ = 0;
    let fallY = 0.72 - sinkY;
    let offZ = 0;
    let splay = 0;

    if (dtKO < 0.22) {
      // Phase 1: Shock stagger backward & slight hop off feet
      const u = dtKO / 0.22;
      const e = u * (2 - u);
      fallX = -0.38 * e;
      fallY = 0.72 - sinkY + Math.sin(u * Math.PI) * 0.16;
      offZ = -0.14 * e;
      splay = 0.35 * e;
    } else if (dtKO < 0.54) {
      // Phase 2: Gravity crash flat backward onto the arena floor
      const u = (dtKO - 0.22) / 0.32;
      const e = u * u;
      fallX = -0.38 - (Math.PI * 0.44 - 0.38) * e;
      fallY = 0.72 - sinkY - 0.48 * e;
      offZ = -0.14 - 0.38 * e;
      fallZ = 0.06 * e;
      splay = 0.35 + 0.65 * e;
    } else if (dtKO < 0.78) {
      // Phase 3: Crisp comical anime bounce settling flat on the floor
      const u = (dtKO - 0.54) / 0.24;
      const bounce = Math.sin(u * Math.PI) * 0.1;
      fallX = -Math.PI * 0.44 + bounce * 0.6;
      fallY = 0.24 - sinkY + bounce;
      offZ = -0.52;
      fallZ = 0.06;
      splay = 1;
      overrideScaleX = 1 + bounce * 0.65;
      overrideScaleY = 1 - bounce * 0.45;
      overrideScaleZ = 1 + bounce * 0.45;
    } else {
      // Lying flat KO'd on the floor with tiny faint dizzy twitch
      const settle = Math.sin((dtKO - 0.78) * 1.6) * 0.008;
      fallX = -Math.PI * 0.44;
      fallY = 0.24 - sinkY;
      offZ = -0.52;
      fallZ = 0.06 + settle;
      splay = 1;
    }

    rig.bodyGroup.rotation.set(fallX, 0, fallZ);
    rig.bodyGroup.position.set(0, fallY, offZ);
    rig.torsoGroup.rotation.set(-0.08 * splay, 0, 0.05 * splay);
    // Keep head angled slightly forward (+X local) so X X cross eyes face clearly toward camera
    rig.headGroup.rotation.set(0.18 * splay, -0.06 * splay, 0.14 * splay);
    // Limp splayed arms outward on the floor
    rig.leftArmPivot.rotation.set(-0.22 * splay, 0.15, -1.28 * splay - 0.2);
    rig.leftForearmPivot.rotation.set(-0.34, 0, -0.18 * splay);
    rig.rightArmPivot.rotation.set(-0.18 * splay, -0.15, 1.38 * splay + 0.2);
    rig.rightForearmPivot.rotation.set(-0.28, 0, 0.16 * splay);
    // Crooked limp legs sprawled flat
    rig.leftLegPivot.rotation.set(-0.08 * splay, -0.12, -0.28 * splay);
    rig.leftShinPivot.rotation.set(0.24 * splay, 0, 0);
    rig.rightLegPivot.rotation.set(-0.16 * splay, 0.18, 0.34 * splay);
    rig.rightShinPivot.rotation.set(0.42 * splay, 0, 0);

    dynamicShadowScale = 1.0 + splay * 0.32;
    dynamicShadowScaleZ = 1.0 + splay * 0.72;
  } else if (overheadActive) {
    rig.bodyGroup.rotation.set(0, 0, 0);
    rig.bodyGroup.rotation.order = 'XYZ';
    // Raised-Arms Overhead Energy Gather (Genkidama sky-blue & luminous white sphere overhead)
    const gatherProg = Math.min(1, Math.max(0, 1 - (p.overheadOrbTimer ?? 0) / 0.55));
    const tremor = Math.sin(p.time * 34) * 0.014;
    bodyY = 0.7 - sinkY;
    torsoLeanX = -0.14;
    torsoTwistY = Math.sin(p.time * 12) * 0.04;

    rig.bodyGroup.position.set(tremor, bodyY, 0);
    rig.torsoGroup.rotation.set(torsoLeanX, torsoTwistY, 0);
    rig.headGroup.rotation.set(-0.34, 0, tremor);

    rig.leftLegPivot.rotation.set(-0.32, 0, -0.18);
    rig.leftShinPivot.rotation.set(0.46, 0, 0);
    rig.rightLegPivot.rotation.set(-0.26, 0, 0.2);
    rig.rightShinPivot.rotation.set(0.42, 0, 0);

    // Arms raised straight overhead cupping the rising sky-blue/white sphere
    rig.leftArmPivot.rotation.set(-2.72, 0.18, -0.24);
    rig.leftForearmPivot.rotation.set(-0.28, 0.12, 0);
    rig.rightArmPivot.rotation.set(-2.72, -0.18, 0.24);
    rig.rightForearmPivot.rotation.set(-0.28, -0.12, 0);

    rig.chargeOrb.visible = true;
    const gScale = 1.38 + gatherProg * 0.85 + Math.sin(p.time * 24) * 0.16;
    rig.chargeOrb.scale.setScalar(gScale);
    rig.chargeOrb.position.set(0, 2.08 + gatherProg * 0.12, 0.06);
    chargeOrbMat.color.set(p.overheadOrbColor || '#7DD3FC');
    chargeOrbMat.opacity = 0.88;

    rig.auraShell.visible = true;
    rig.auraShell.scale.setScalar(1.12 + Math.sin(p.time * 20) * 0.08);
    (rig.auraShell.material as THREE.MeshBasicMaterial).opacity = 0.13;
  } else if (
    p.isArenaLocomotion &&
    p.techPoseId &&
    p.techCastPhase &&
    p.techCastPhase !== 'none'
  ) {
    // Distinct anime-faithful technique choreography poses (Salas & Torre only)
    const prog = Math.max(0, Math.min(1, p.techCastProgress ?? 0.5));
    const isWindup = p.techCastPhase === 'windup';
    const colHex = p.techAccentColor || baseOrbColor;
    const pose = p.techPoseId;

    rig.auraShell.visible = true;
    (rig.auraShell.material as THREE.MeshBasicMaterial).opacity = isWindup
      ? 0.24 + prog * 0.22
      : Math.max(0.12, (1 - prog) * 0.38);
    rig.auraShell.scale.setScalar(isWindup ? 1.04 + prog * 0.14 : 1.18 - prog * 0.12);

    // Anime sakuga ease-out for blindingly snappy release frames
    const easeOut = 1 - Math.pow(1 - prog, 3);
    const tremor = Math.sin(p.time * 54) * 0.018;

    // Subtle ground Ki flare beneath caster during windup & blast release
    rig.kiChargeAura.visible = isWindup ? prog > 0.18 : prog < 0.62;
    if (rig.kiChargeAura.visible) {
      const kd = rig.kiChargeAura.userData as {
        groundDisc: THREE.Mesh;
        coreMesh: THREE.Mesh;
        petalsGroup: THREE.Group;
        waveRings: THREE.Mesh[];
        streaksGroup: THREE.Group;
        streakMat?: THREE.MeshBasicMaterial;
        groundShockRing?: THREE.Mesh;
        groundShockMat?: THREE.MeshBasicMaterial;
        sparksGroup?: THREE.Group;
        sparkMats?: THREE.SpriteMaterial[];
        buildFactor: number;
        petalMatOuter: THREE.MeshBasicMaterial;
      };
      kd.petalMatOuter.color.set(colHex);
      (kd.groundDisc.material as THREE.MeshBasicMaterial).color.set(colHex);
      if (kd.streakMat) kd.streakMat.color.set(colHex);
      const aStrength = isWindup ? 0.55 + prog * 0.45 : Math.max(0.25, 1 - prog * 1.1);
      kd.groundDisc.scale.setScalar((0.88 + aStrength * 0.42) + Math.sin(p.time * 24) * 0.08);
      kd.groundDisc.rotation.y = p.time * 4.5;
      kd.coreMesh.scale.set(0.68 * aStrength, 0.78 * aStrength, 0.68 * aStrength);
      kd.petalsGroup.rotation.y = p.time * 6.0;
      kd.petalsGroup.scale.set(0.76 * aStrength, 0.72 * aStrength, 0.76 * aStrength);
      for (let i = 0; i < kd.waveRings.length; i += 1) {
        const ring = kd.waveRings[i];
        const cycle = ((p.time * 3.0 + i * 0.5) % 1);
        ring.position.y = 0.08 + cycle * 1.9;
        ring.scale.setScalar(0.72 + cycle * 0.92);
        const rMat = ring.material as THREE.MeshBasicMaterial;
        if (i > 0) rMat.color.set(colHex);
        rMat.opacity = (1 - cycle) * 0.68 * aStrength;
      }
      if (kd.groundShockRing && kd.groundShockMat) {
        const sc = (p.time * 2.6) % 1;
        const ease = 1 - Math.pow(1 - sc, 2.2);
        kd.groundShockRing.scale.setScalar(0.65 + ease * 1.65);
        kd.groundShockMat.color.set(colHex);
        kd.groundShockMat.opacity = (1 - sc) * 0.62 * aStrength;
      }
      for (let i = 0; i < kd.streaksGroup.children.length; i += 1) {
        const st = kd.streaksGroup.children[i];
        const ph = Number(st.userData.phase || 0);
        const rad = Number(st.userData.rad || 0.65);
        const ang = Number(st.userData.ang || 0) + p.time * 2.6;
        const cycle = ((p.time * 3.8 + ph) % 1);
        const flick = 0.72 + Math.sin(p.time * 52 + i * 2.1) * 0.28;
        st.position.set(Math.cos(ang) * rad, cycle * 2.1, Math.sin(ang) * rad);
        st.scale.set(flick, 0.68 + Math.sin(cycle * Math.PI) * 0.95, flick);
      }
      if (kd.sparksGroup && kd.sparkMats) {
        for (let i = 0; i < kd.sparksGroup.children.length; i += 1) {
          const sp = kd.sparksGroup.children[i];
          const sm = kd.sparkMats[i];
          const ph = Number(sp.userData.phase || 0);
          const ang = Number(sp.userData.ang || 0) + p.time * 4.4;
          const rad = Number(sp.userData.rad || 0.78);
          const cyc = (p.time * 4.2 + ph) % 1;
          const pop = cyc < 0.28 ? cyc / 0.28 : Math.max(0, (1 - cyc) / 0.72);
          sp.position.set(Math.cos(ang) * (rad + cyc * 0.22), 0.25 + cyc * 1.65, Math.sin(ang) * (rad + cyc * 0.22));
          sp.scale.setScalar((0.2 + pop * 0.28) * kd.buildFactor);
          sm.color.set(i % 2 === 0 ? '#FFFFFF' : colHex);
          sm.opacity = pop * 0.72 * aStrength;
        }
      }
    }

    if (pose === 'kamehameha_cup_thrust') {
      if (isWindup) {
        // Iconic Dragon Ball hip-cupped deep horse stance
        bodyY -= 0.14;
        rig.bodyGroup.position.set(tremor, bodyY, -0.04 * prog);
        rig.torsoGroup.rotation.set(0.26, -0.84, 0.08);
        rig.headGroup.rotation.set(-0.2, 0.72, -0.04);
        rig.leftLegPivot.rotation.set(-0.56, -0.1, -0.28);
        rig.leftShinPivot.rotation.set(0.86, 0, 0);
        rig.rightLegPivot.rotation.set(-0.42, 0.1, 0.28);
        rig.rightShinPivot.rotation.set(0.78, 0, 0);
        // Both wrists cupped tightly behind right hip cradling energy ball
        rig.leftArmPivot.rotation.set(-0.68, -0.96, -0.14);
        rig.leftForearmPivot.rotation.set(-1.12, 0.56, 0);
        rig.rightArmPivot.rotation.set(-0.42, -0.58, 0.28);
        rig.rightForearmPivot.rotation.set(-1.26, -0.44, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(0.32, 0.64, -0.08);
        rig.chargeOrb.scale.setScalar(0.72 + prog * 0.72 + Math.sin(p.time * 42) * 0.16);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.96;
      } else {
        // Explosive straight-ahead Kamehameha twin-palm blast thrust + recoil tremor
        const snap = easeOut;
        const recoil = Math.sin(p.time * 58) * 0.028 * (1 - prog * 0.6);
        bodyY -= 0.09 * (1 - prog * 0.55);
        rig.bodyGroup.position.set(recoil * 0.4, bodyY, -0.09 * Math.sin(prog * Math.PI) + recoil);
        rig.torsoGroup.rotation.set(0.38 * snap - recoil * 0.9, 0.04, 0);
        rig.headGroup.rotation.set(-0.28, -0.02, 0);
        rig.leftLegPivot.rotation.set(-0.54, 0, -0.22);
        rig.leftShinPivot.rotation.set(0.78, 0, 0);
        rig.rightLegPivot.rotation.set(0.34, 0, 0.22);
        rig.rightShinPivot.rotation.set(0.38, 0, 0);
        // Locked twin palms firing dead center straight forward
        rig.leftArmPivot.rotation.set(-1.58 - recoil * 0.6, -0.28, -0.04);
        rig.leftForearmPivot.rotation.set(-0.06, 0.22, 0);
        rig.rightArmPivot.rotation.set(-1.58 - recoil * 0.6, 0.28, 0.04);
        rig.rightForearmPivot.rotation.set(-0.06, -0.22, 0);
        rig.chargeOrb.visible = prog < 0.85;
        rig.chargeOrb.position.set(0, 0.84, 0.64);
        rig.chargeOrb.scale.setScalar((1.15 + Math.sin(p.time * 48) * 0.16) * Math.max(0.28, 1 - prog * 0.55));
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.95;
      }
    } else if (pose === 'twin_palm_cannon') {
      if (isWindup) {
        // Iconic Vegeta Final Flash wide T-spread charge
        bodyY -= 0.1;
        rig.bodyGroup.position.set(tremor * 1.1, bodyY, -0.03 * prog);
        rig.torsoGroup.rotation.set(-0.22, 0, 0);
        rig.headGroup.rotation.set(-0.14, 0, 0);
        rig.leftLegPivot.rotation.set(-0.42, -0.08, -0.26);
        rig.leftShinPivot.rotation.set(0.66, 0, 0);
        rig.rightLegPivot.rotation.set(-0.42, 0.08, 0.26);
        rig.rightShinPivot.rotation.set(0.66, 0, 0);
        rig.leftArmPivot.rotation.set(-0.98, 0.72, -1.36);
        rig.leftForearmPivot.rotation.set(-0.24, 0, 0);
        rig.rightArmPivot.rotation.set(-0.98, -0.72, 1.36);
        rig.rightForearmPivot.rotation.set(-0.24, 0, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(0, 0.94, 0.42);
        rig.chargeOrb.scale.setScalar(0.68 + prog * 0.88 + Math.sin(p.time * 38) * 0.12);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.94;
      } else {
        // Whipping hands together parallel forward into twin-rail cannon blast
        const recoil = Math.sin(p.time * 52) * 0.025 * (1 - prog * 0.5);
        rig.bodyGroup.position.set(0, bodyY - 0.06, -0.1 * (1 - prog * 0.6) + recoil);
        rig.torsoGroup.rotation.set(0.36 * easeOut, 0, 0);
        rig.headGroup.rotation.set(-0.26, 0, 0);
        rig.leftLegPivot.rotation.set(-0.48, 0, -0.22);
        rig.leftShinPivot.rotation.set(0.66, 0, 0);
        rig.rightLegPivot.rotation.set(0.32, 0, 0.22);
        rig.rightShinPivot.rotation.set(0.34, 0, 0);
        rig.leftArmPivot.rotation.set(-1.58, -0.22, -0.12);
        rig.leftForearmPivot.rotation.set(-0.08, 0.18, 0);
        rig.rightArmPivot.rotation.set(-1.58, 0.22, 0.12);
        rig.rightForearmPivot.rotation.set(-0.08, -0.18, 0);
        rig.chargeOrb.visible = prog < 0.65;
        rig.chargeOrb.position.set(0, 0.86, 0.6);
        rig.chargeOrb.scale.setScalar(1.0 * (1 - prog * 0.6));
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.9;
      }
    } else if (pose === 'one_hand_cannon' || pose === 'finger_beam_snap') {
      const isFinger = pose === 'finger_beam_snap';
      const recoil = !isWindup ? Math.sin(p.time * 50) * 0.022 * (1 - prog) : 0;
      rig.bodyGroup.position.set(tremor * (isWindup ? 0.8 : 0.3), bodyY - (isWindup ? 0.08 : 0.04), recoil);
      rig.torsoGroup.rotation.set(isWindup ? -0.14 : 0.28, isWindup ? -0.48 : 0.44 * easeOut, 0);
      rig.headGroup.rotation.set(-0.16, isWindup ? 0.38 : -0.36, 0);
      rig.leftLegPivot.rotation.set(-0.42, 0, -0.2);
      rig.leftShinPivot.rotation.set(0.6, 0, 0);
      rig.rightLegPivot.rotation.set(0.3, 0, 0.2);
      rig.rightShinPivot.rotation.set(0.36, 0, 0);
      if (isWindup) {
        // Makankosappo / Death Beam / Hollow Purple / Father-Son windup
        rig.rightArmPivot.rotation.set(isFinger ? -2.25 : -0.58, -0.28, 0.44);
        rig.rightForearmPivot.rotation.set(isFinger ? -1.48 : -1.16, 0, 0);
        rig.leftArmPivot.rotation.set(isFinger ? -1.2 : -0.92, 0.24, -0.32);
        rig.leftForearmPivot.rotation.set(-0.62, 0, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(0.18, isFinger ? 1.24 : 0.9, 0.32);
        rig.chargeOrb.scale.setScalar(0.52 + prog * 0.56 + Math.sin(p.time * 40) * 0.1);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.94;
      } else {
        // Sniper-straight extended cannon/finger blast with off-arm counterbalance
        rig.rightArmPivot.rotation.set(-1.62 - recoil * 0.8, 0.04, 0.04);
        rig.rightForearmPivot.rotation.set(-0.04, 0, 0);
        rig.leftArmPivot.rotation.set(isFinger ? 0.58 : -1.18, isFinger ? 0.12 : -0.38, -0.28);
        rig.leftForearmPivot.rotation.set(isFinger ? -0.45 : -0.48, 0.25, 0);
        rig.chargeOrb.visible = prog < 0.6;
        rig.chargeOrb.position.set(0.1, 0.9, 0.72);
        rig.chargeOrb.scale.setScalar(0.75 * (1 - prog * 0.5));
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.92;
      }
    } else if (pose === 'overhead_gather_orb') {
      if (isWindup) {
        // Monumental Genkidama / Supernova / Bajrang Gun sky-gathering pose
        rig.bodyGroup.position.set(tremor * 0.7, bodyY + 0.1 + prog * 0.08, 0);
        rig.torsoGroup.rotation.set(-0.24, 0, 0);
        rig.headGroup.rotation.set(-0.42, 0, 0);
        rig.leftLegPivot.rotation.set(-0.24, 0, -0.22);
        rig.leftShinPivot.rotation.set(0.42, 0, 0);
        rig.rightLegPivot.rotation.set(-0.24, 0, 0.22);
        rig.rightShinPivot.rotation.set(0.42, 0, 0);
        rig.leftArmPivot.rotation.set(-2.92, 0.14, -0.32);
        rig.leftForearmPivot.rotation.set(-0.14, 0, 0);
        rig.rightArmPivot.rotation.set(-2.92, -0.14, 0.32);
        rig.rightForearmPivot.rotation.set(-0.14, 0, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(0, 2.26 + prog * 0.24, 0.08);
        rig.chargeOrb.scale.setScalar(1.22 + prog * 1.4 + Math.sin(p.time * 30) * 0.16);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.95;
      } else {
        // Violent two-arm overhead hurl slam forward
        const hurl = easeOut;
        rig.bodyGroup.position.set(0, bodyY - 0.12 * hurl, 0.06 * hurl);
        rig.torsoGroup.rotation.set(0.56 * hurl, 0, 0);
        rig.headGroup.rotation.set(-0.28, 0, 0);
        rig.leftLegPivot.rotation.set(-0.52, 0, -0.22);
        rig.leftShinPivot.rotation.set(0.76, 0, 0);
        rig.rightLegPivot.rotation.set(0.36, 0, 0.22);
        rig.rightShinPivot.rotation.set(0.4, 0, 0);
        const armSwing = -2.4 + hurl * 1.68;
        rig.leftArmPivot.rotation.set(armSwing, -0.14, -0.24);
        rig.leftForearmPivot.rotation.set(-0.12, 0, 0);
        rig.rightArmPivot.rotation.set(armSwing, 0.14, 0.24);
        rig.rightForearmPivot.rotation.set(-0.12, 0, 0);
        rig.chargeOrb.visible = false;
      }
    } else if (pose === 'rasengan_lunge' || pose === 'chidori_sprint') {
      const isChidori = pose === 'chidori_sprint';
      rig.bodyGroup.position.set(tremor * 0.7, bodyY - 0.15, isWindup ? -0.04 : 0.08 * easeOut);
      rig.torsoGroup.rotation.set(isChidori ? 0.58 : 0.44, isWindup ? -0.58 : 0.58 * easeOut, 0);
      rig.headGroup.rotation.set(-0.38, isWindup ? 0.42 : -0.44, 0);
      rig.leftLegPivot.rotation.set(-0.72, 0, -0.2);
      rig.leftShinPivot.rotation.set(0.96, 0, 0);
      rig.rightLegPivot.rotation.set(0.54, 0, 0.2);
      rig.rightShinPivot.rotation.set(0.46, 0, 0);
      if (isWindup) {
        // Chidori drags lightning arm behind; Rasengan cradles spinning orb tight at waist
        rig.rightArmPivot.rotation.set(isChidori ? 1.08 : 0.42, 0.22, 0.44);
        rig.rightForearmPivot.rotation.set(isChidori ? -0.35 : -0.78, 0, 0);
        rig.leftArmPivot.rotation.set(-1.26, -0.38, -0.22);
        rig.leftForearmPivot.rotation.set(-0.62, 0, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(0.36, 0.56, isChidori ? -0.4 : -0.1);
        rig.chargeOrb.scale.setScalar(0.66 + Math.sin(p.time * 48) * 0.18);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.96;
      } else {
        // Explosive palm-first Rasengan drive / Chidori javelin pierce
        rig.rightArmPivot.rotation.set(-1.62, 0.16, 0.08);
        rig.rightForearmPivot.rotation.set(-0.08, 0, 0);
        rig.leftArmPivot.rotation.set(0.72, 0.18, -0.42);
        rig.leftForearmPivot.rotation.set(-0.38, 0, 0);
        rig.chargeOrb.visible = prog < 0.85;
        rig.chargeOrb.position.set(0.1, 0.74, 0.64);
        rig.chargeOrb.scale.setScalar((isChidori ? 0.68 : 0.96) * Math.max(0.35, 1 - prog * 0.45));
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.95;
      }
    } else if (pose === 'katana_iaijutsu' || pose === 'twin_blade_x') {
      const isTwin = pose === 'twin_blade_x';
      // Deep battoujutsu sheath coil -> blinding ease-out follow-through arc
      const swing = isWindup ? -1.08 : -1.08 + easeOut * 2.42;
      rig.bodyGroup.position.set(0, bodyY - (isWindup ? 0.14 : 0.07), isWindup ? -0.05 : 0.08 * easeOut);
      rig.torsoGroup.rotation.set(isWindup ? 0.34 : 0.28, swing, isTwin ? 0 : -0.16);
      rig.headGroup.rotation.set(-0.24, -swing * 0.52, 0);
      rig.leftLegPivot.rotation.set(-0.52, 0, -0.24);
      rig.leftShinPivot.rotation.set(0.74, 0, 0);
      rig.rightLegPivot.rotation.set(0.4, 0, 0.24);
      rig.rightShinPivot.rotation.set(0.42, 0, 0);
      if (isTwin) {
        const crossAngle = isWindup ? 0.72 : -1.12 * easeOut;
        rig.leftArmPivot.rotation.set(-1.38, crossAngle, -0.42 - easeOut * 0.75);
        rig.leftForearmPivot.rotation.set(-0.26, 0, 0);
        rig.rightArmPivot.rotation.set(-1.38, -crossAngle, 0.42 + easeOut * 0.75);
        rig.rightForearmPivot.rotation.set(-0.26, 0, 0);
      } else {
        const arc = isWindup ? -1.18 : -1.18 + easeOut * 2.55;
        rig.rightArmPivot.rotation.set(-1.36, arc, 0.48);
        rig.rightForearmPivot.rotation.set(-0.18, 0, 0);
        rig.leftArmPivot.rotation.set(-1.12, arc * 0.78 - 0.36, -0.28);
        rig.leftForearmPivot.rotation.set(-0.46, 0.28, 0);
      }
      rig.chargeOrb.visible = isWindup;
      if (isWindup) {
        rig.chargeOrb.position.set(-0.22, 0.72, 0.16);
        rig.chargeOrb.scale.setScalar(0.32 + prog * 0.28);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.85;
      }
    } else if (pose === 'hand_seal_summon') {
      // Crisp ninja hand seal / Shadow Monarch ARISE command sweep
      rig.bodyGroup.position.set(0, bodyY - (isWindup ? 0.08 : 0), 0);
      rig.torsoGroup.rotation.set(isWindup ? 0.16 : 0.24, isWindup ? 0 : 0.18 * easeOut, 0);
      rig.headGroup.rotation.set(-0.16, 0, 0);
      rig.leftLegPivot.rotation.set(-0.38, 0, -0.2);
      rig.leftShinPivot.rotation.set(0.58, 0, 0);
      rig.rightLegPivot.rotation.set(0.24, 0, 0.2);
      rig.rightShinPivot.rotation.set(0.32, 0, 0);
      if (isWindup) {
        rig.leftArmPivot.rotation.set(-1.18, -0.64, -0.14);
        rig.leftForearmPivot.rotation.set(-1.34, 0.44, 0);
        rig.rightArmPivot.rotation.set(-1.18, 0.64, 0.14);
        rig.rightForearmPivot.rotation.set(-1.34, -0.44, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(0, 0.94, 0.34);
        rig.chargeOrb.scale.setScalar(0.4 + Math.sin(p.time * 34) * 0.1);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.9;
      } else {
        rig.rightArmPivot.rotation.set(-2.32 + easeOut * 0.82, 0.12, 0.3);
        rig.rightForearmPivot.rotation.set(-0.12, 0, 0);
        rig.leftArmPivot.rotation.set(-0.82, -0.32, -0.28);
        rig.leftForearmPivot.rotation.set(-0.92, 0.22, 0);
        rig.chargeOrb.visible = false;
      }
    } else if (pose === 'rapid_fist_barrage') {
      // Consecutive Normal Punches / Meteor barrage alternating pistons
      const punch = Math.sin(p.time * 58);
      rig.bodyGroup.position.set(punch * 0.038, bodyY - 0.07, 0.03);
      rig.torsoGroup.rotation.set(0.34, punch * 0.42, 0);
      rig.headGroup.rotation.set(-0.24, -punch * 0.28, 0);
      rig.leftLegPivot.rotation.set(-0.44, 0, -0.2);
      rig.leftShinPivot.rotation.set(0.62, 0, 0);
      rig.rightLegPivot.rotation.set(0.3, 0, 0.2);
      rig.rightShinPivot.rotation.set(0.38, 0, 0);
      rig.leftArmPivot.rotation.set(-1.34 + punch * 0.64, 0.14, -0.14);
      rig.leftForearmPivot.rotation.set(punch > 0 ? -0.12 : -1.16, 0, 0);
      rig.rightArmPivot.rotation.set(-1.34 - punch * 0.64, -0.14, 0.14);
      rig.rightForearmPivot.rotation.set(punch < 0 ? -0.12 : -1.16, 0, 0);
      rig.chargeOrb.visible = false;
    } else if (pose === 'heavy_hook_slam') {
      if (isWindup) {
        // Saitama Serious Punch / Luffy Red Hawk / Gon Jajanken pulled-back coil
        bodyY -= 0.12;
        rig.bodyGroup.position.set(tremor, bodyY, -0.05 * prog);
        rig.torsoGroup.rotation.set(0.18, -1.02, 0.12);
        rig.headGroup.rotation.set(-0.14, 0.74, 0);
        rig.leftLegPivot.rotation.set(-0.5, 0, -0.22);
        rig.leftShinPivot.rotation.set(0.7, 0, 0);
        rig.rightLegPivot.rotation.set(0.28, 0, 0.22);
        rig.rightShinPivot.rotation.set(0.46, 0, 0);
        rig.rightArmPivot.rotation.set(0.62, -0.52, 0.72);
        rig.rightForearmPivot.rotation.set(-0.88, 0, 0);
        rig.leftArmPivot.rotation.set(-1.18, 0.28, -0.34);
        rig.leftForearmPivot.rotation.set(-0.52, 0, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(0.42, 0.72, -0.34);
        rig.chargeOrb.scale.setScalar(0.64 + prog * 0.52 + Math.sin(p.time * 42) * 0.12);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.94;
      } else {
        // Earth-shattering straight/hook follow-through with shoulder whip
        const snap = easeOut;
        const recoil = Math.sin(p.time * 50) * 0.024 * (1 - prog);
        rig.bodyGroup.position.set(0, bodyY - 0.07, 0.09 * snap + recoil);
        rig.torsoGroup.rotation.set(0.44, -0.7 + snap * 1.62, -0.06);
        rig.headGroup.rotation.set(-0.28, 0.48 - snap * 1.04, 0);
        rig.leftLegPivot.rotation.set(-0.58, 0, -0.22);
        rig.leftShinPivot.rotation.set(0.78, 0, 0);
        rig.rightLegPivot.rotation.set(0.44, 0, 0.22);
        rig.rightShinPivot.rotation.set(0.36, 0, 0);
        rig.rightArmPivot.rotation.set(-1.58, -0.18 + snap * 0.46, 0.1);
        rig.rightForearmPivot.rotation.set(-0.06, 0, 0);
        rig.leftArmPivot.rotation.set(0.56, 0.22, -0.4);
        rig.leftForearmPivot.rotation.set(-0.52, 0, 0);
        rig.chargeOrb.visible = prog < 0.35;
        rig.chargeOrb.position.set(0.08, 0.86, 0.68);
        rig.chargeOrb.scale.setScalar(0.95 * (1 - prog));
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.88;
      }
    } else if (pose === 'bow_draw_arrow') {
      // Sukuna Fuga / Sasuke Indra's Arrow taut archer draw
      rig.bodyGroup.position.set(tremor * (isWindup ? 0.5 : 0.2), bodyY - 0.06, 0);
      rig.torsoGroup.rotation.set(0.14, -0.68, 0);
      rig.headGroup.rotation.set(-0.12, 0.56, 0);
      rig.leftLegPivot.rotation.set(-0.38, 0, -0.22);
      rig.leftShinPivot.rotation.set(0.54, 0, 0);
      rig.rightLegPivot.rotation.set(0.28, 0, 0.22);
      rig.rightShinPivot.rotation.set(0.34, 0, 0);
      rig.leftArmPivot.rotation.set(-1.54, 0.48, -0.14);
      rig.leftForearmPivot.rotation.set(-0.06, 0, 0);
      if (isWindup) {
        rig.rightArmPivot.rotation.set(-1.26, -0.68, 0.72);
        rig.rightForearmPivot.rotation.set(-1.46, 0, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(-0.05, 0.98, 0.58);
        rig.chargeOrb.scale.setScalar(0.58 + prog * 0.52 + Math.sin(p.time * 40) * 0.1);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.96;
      } else {
        rig.rightArmPivot.rotation.set(-1.44, 0.26, 0.42);
        rig.rightForearmPivot.rotation.set(-0.18, 0, 0);
        rig.chargeOrb.visible = false;
      }
    } else if (pose === 'domain_mudra') {
      // Sovereign levitating Domain Expansion mudra pose (Gojo / Sukuna / Mob 100%)
      rig.bodyGroup.position.set(0, bodyY + 0.18 + Math.sin(p.time * 9) * 0.04, 0);
      rig.torsoGroup.rotation.set(-0.1, 0, 0);
      rig.headGroup.rotation.set(-0.1, 0, 0);
      rig.leftLegPivot.rotation.set(-0.18, 0, -0.14);
      rig.leftShinPivot.rotation.set(0.38, 0, 0);
      rig.rightLegPivot.rotation.set(-0.06, 0, 0.14);
      rig.rightShinPivot.rotation.set(0.28, 0, 0);
      rig.rightArmPivot.rotation.set(-1.72, -0.26, 0.1);
      rig.rightForearmPivot.rotation.set(-1.28, 0.2, 0);
      rig.leftArmPivot.rotation.set(0.22, 0, -0.38);
      rig.leftForearmPivot.rotation.set(-0.34, 0, 0);
      rig.chargeOrb.visible = true;
      rig.chargeOrb.position.set(0.1, 1.18, 0.28);
      rig.chargeOrb.scale.setScalar(0.46 + Math.sin(p.time * 26) * 0.14);
      chargeOrbMat.color.set(colHex);
      chargeOrbMat.opacity = 0.92;
    } else {
      // scythe_chain_whirl: full airborne corkscrew tornado slash
      const spinYaw = easeOut * Math.PI * 2.6;
      rig.bodyGroup.position.set(0, bodyY + 0.06 + Math.sin(prog * Math.PI) * 0.18, 0);
      rig.torsoGroup.rotation.set(0.22, spinYaw, 0.14);
      rig.headGroup.rotation.set(-0.16, 0, 0);
      rig.leftLegPivot.rotation.set(-0.36, 0, -0.28);
      rig.leftShinPivot.rotation.set(0.54, 0, 0);
      rig.rightLegPivot.rotation.set(0.3, 0, 0.28);
      rig.rightShinPivot.rotation.set(0.54, 0, 0);
      rig.leftArmPivot.rotation.set(-1.32, 0, -1.08);
      rig.leftForearmPivot.rotation.set(-0.22, 0, 0);
      rig.rightArmPivot.rotation.set(-1.32, 0, 1.08);
      rig.rightForearmPivot.rotation.set(-0.22, 0, 0);
      rig.chargeOrb.visible = false;
    }
  } else if (p.isChargingKi || (p.transformTimer ?? 0) > 0) {
    // Heroic Dragon Ball Power-Up Stance (wide grounded knees, proud arched chest, fists clenched tight at ribs, shouting upward!)
    const tremorX = Math.sin(p.time * 52) * 0.022;
    const tremorZ = Math.cos(p.time * 47) * 0.015;
    const breathPulse = Math.sin(p.time * 18) * 0.032;
    bodyY = 0.64 - sinkY + breathPulse * 0.5;
    torsoLeanX = -0.14 + Math.sin(p.time * 22) * 0.03;
    torsoTwistY = Math.sin(p.time * 30) * 0.04;

    rig.bodyGroup.position.set(tremorX, bodyY, tremorZ);
    rig.torsoGroup.rotation.set(torsoLeanX, torsoTwistY, 0);
    rig.headGroup.rotation.set(-0.28 + Math.sin(p.time * 28) * 0.03, 0, tremorX * 1.4);

    // Wide planted athletic battle stance
    rig.leftLegPivot.rotation.set(-0.46, -0.14, -0.3);
    rig.leftShinPivot.rotation.set(0.76, 0, 0);
    rig.rightLegPivot.rotation.set(-0.46, 0.14, 0.3);
    rig.rightShinPivot.rotation.set(0.76, 0, 0);

    // Fists clenched tight at the ribs/hips with elbows flared back & outward
    rig.leftArmPivot.rotation.set(-0.32, 0.28, -0.62 - breathPulse * 1.2);
    rig.leftForearmPivot.rotation.set(-1.46, 0.22, -0.16);
    rig.rightArmPivot.rotation.set(-0.32, -0.28, 0.62 + breathPulse * 1.2);
    rig.rightForearmPivot.rotation.set(-1.46, -0.22, 0.16);

    // Hide plain chest bubble during general Ki charge; unleash multi-layered anime flame aura!
    rig.chargeOrb.visible = false;
    rig.auraShell.visible = false;
    rig.kiChargeAura.visible = true;
    const kd = rig.kiChargeAura.userData as {
      groundDisc: THREE.Mesh;
      coreMesh: THREE.Mesh;
      petalsGroup: THREE.Group;
      waveRings: THREE.Mesh[];
      streaksGroup: THREE.Group;
      streakMat?: THREE.MeshBasicMaterial;
      groundShockRing?: THREE.Mesh;
      groundShockMat?: THREE.MeshBasicMaterial;
      sparksGroup?: THREE.Group;
      sparkMats?: THREE.SpriteMaterial[];
      auraColor: string;
      buildFactor: number;
      petalMatOuter: THREE.MeshBasicMaterial;
    };
    const isTransform = (p.transformTimer ?? 0) > 0;
    const targetAuraHex = isTransform ? p.transformColor || '#FACC15' : p.techAccentColor || kd.auraColor || '#38BDF8';
    kd.petalMatOuter.color.set(targetAuraHex);
      (kd.groundDisc.material as THREE.MeshBasicMaterial).color.set(targetAuraHex);
      (kd.coreMesh.material as THREE.MeshBasicMaterial).color.set(targetAuraHex);
      if (kd.streakMat) kd.streakMat.color.set(targetAuraHex);
      const pulse = 1 + Math.sin(p.time * 24) * 0.08;
      kd.groundDisc.scale.setScalar(1.04 + Math.sin(p.time * 20) * 0.12);
      kd.groundDisc.rotation.y = p.time * 3.8;
      kd.coreMesh.scale.set(
        0.84 + Math.sin(p.time * 28) * 0.07,
        0.96 + Math.cos(p.time * 22) * 0.1,
        0.84 + Math.sin(p.time * 28) * 0.07
      );
      kd.coreMesh.rotation.y = -p.time * 4.4;
      kd.petalsGroup.rotation.y = p.time * 3.8;
      kd.petalsGroup.scale.set(pulse, 0.9 + Math.sin(p.time * 26) * 0.14, pulse);
      for (let i = 0; i < kd.petalsGroup.children.length; i += 1) {
        const pet = kd.petalsGroup.children[i];
        const wave = 0.84 + Math.sin(p.time * 24 + i * 1.3) * 0.18;
        pet.scale.set(1, wave, 1);
      }
      for (let i = 0; i < kd.waveRings.length; i += 1) {
        const ring = kd.waveRings[i];
        const cycle = ((p.time * 2.2 + i * 0.5) % 1);
        ring.position.y = 0.08 + cycle * 1.95;
        ring.scale.setScalar(0.82 + cycle * 0.82);
        const rMat = ring.material as THREE.MeshBasicMaterial;
        if (i > 0) rMat.color.set(targetAuraHex);
        rMat.opacity = (1 - cycle) * 0.52;
      }
      if (kd.groundShockRing && kd.groundShockMat) {
        const sc = (p.time * 1.85) % 1;
        const ease = 1 - Math.pow(1 - sc, 2.2);
        kd.groundShockRing.scale.setScalar(0.7 + ease * 1.75);
        kd.groundShockMat.color.set(targetAuraHex);
        kd.groundShockMat.opacity = (1 - sc) * 0.56;
      }
      for (let i = 0; i < kd.streaksGroup.children.length; i += 1) {
        const st = kd.streaksGroup.children[i];
        const ph = Number(st.userData.phase || 0);
        const rad = Number(st.userData.rad || 0.65);
        const ang = Number(st.userData.ang || 0) + p.time * 2.1;
        const cycle = ((p.time * 3.1 + ph) % 1);
        const flick = 0.72 + Math.sin(p.time * 48 + i * 1.9) * 0.28;
        st.position.set(Math.cos(ang) * rad, cycle * 2.05, Math.sin(ang) * rad);
        st.scale.set(flick, 0.68 + Math.sin(cycle * Math.PI) * 0.85, flick);
      }
      if (kd.sparksGroup && kd.sparkMats) {
        for (let i = 0; i < kd.sparksGroup.children.length; i += 1) {
          const sp = kd.sparksGroup.children[i];
          const sm = kd.sparkMats[i];
          const ph = Number(sp.userData.phase || 0);
          const ang = Number(sp.userData.ang || 0) + p.time * 3.4;
          const rad = Number(sp.userData.rad || 0.78);
          const cyc = (p.time * 3.3 + ph) % 1;
          const pop = cyc < 0.26 ? cyc / 0.26 : Math.max(0, (1 - cyc) / 0.74);
          sp.position.set(Math.cos(ang) * (rad + cyc * 0.24), 0.2 + cyc * 1.75, Math.sin(ang) * (rad + cyc * 0.24));
          sp.scale.setScalar((0.18 + pop * 0.26) * kd.buildFactor);
          sm.color.set(i % 2 === 0 ? '#FFFFFF' : targetAuraHex);
          sm.opacity = pop * 0.68;
        }
      }
    } else {
      rig.kiChargeAura.visible = false;
      rig.chargeOrb.visible = false;
      chargeOrbMat.color.set(baseOrbColor);
      const showBurstShell =
        (p.ultimateBlastTimer ?? 0) > 0 || (p.justDodgeFlashTimer ?? 0) > 0;
      rig.auraShell.visible = showBurstShell;
      if (showBurstShell) {
        const f = Math.max(p.ultimateBlastTimer ?? 0, p.justDodgeFlashTimer ?? 0);
        rig.auraShell.scale.setScalar(1.06 + f * 0.35);
        (rig.auraShell.material as THREE.MeshBasicMaterial).opacity = Math.min(0.26, f * 0.36);
      }
    }

    if ((p.staggerTimer ?? 0) > 0) {
      // Visceral directional hit recoil: ALWAYS triggers even if struck while charging Ki
      const stagT = Math.min(1, (p.staggerTimer ?? 0) / 0.22);
      const impactSnap = Math.sin(stagT * Math.PI * 0.5);
      const wobble = Math.sin(p.time * 42) * 0.075 * stagT;
      let sideBias = 0.0;
      if (typeof p.hitFromAngle === 'number') {
        const rel = _shortestAngleDiff(p.facingAngle, p.hitFromAngle);
        sideBias = Math.max(-1, Math.min(1, Math.sin(rel)));
      }
      bodyY -= 0.095 * impactSnap;
      torsoLeanX = -0.56 * impactSnap;
      overrideScaleX = 1 + 0.14 * impactSnap;
      overrideScaleY = 1 - 0.12 * impactSnap;
      overrideScaleZ = 1 + 0.1 * impactSnap;
      rig.bodyGroup.position.set(
        wobble * 0.65 - sideBias * 0.09 * impactSnap,
        bodyY,
        -0.1 * impactSnap
      );
      rig.torsoGroup.rotation.set(
        torsoLeanX,
        -sideBias * 0.52 * impactSnap + wobble,
        sideBias * 0.28 * impactSnap
      );
      rig.headGroup.rotation.set(
        -0.46 * impactSnap,
        sideBias * 0.36 * impactSnap,
        wobble * 1.65 + sideBias * 0.14 * impactSnap
      );
      rig.leftArmPivot.rotation.set(-0.42 * impactSnap, 0, -1.18 * impactSnap - 0.22);
      rig.leftForearmPivot.rotation.set(-0.34, 0, 0);
      rig.rightArmPivot.rotation.set(-0.36 * impactSnap, 0, 1.18 * impactSnap + 0.22);
      rig.rightForearmPivot.rotation.set(-0.34, 0, 0);
      rig.leftLegPivot.rotation.set(-0.34 * impactSnap, 0, -0.18);
      rig.leftShinPivot.rotation.set(0.54 * impactSnap + 0.16, 0, 0);
      rig.rightLegPivot.rotation.set(0.32 * impactSnap, 0, 0.18);
      rig.rightShinPivot.rotation.set(0.46 * impactSnap + 0.14, 0, 0);
    } else if (p.isChargingKi || (p.transformTimer ?? 0) > 0) {
      // Keep the Ki-charge / transform stance applied above when not staggered
    } else if (p.isGuarding) {
      // Crisp crossed-forearm bracing guard stance on blocked attacks
      const brace = Math.sin(p.time * 22) * 0.025;
      bodyY -= 0.08;
      rig.bodyGroup.position.set(0, bodyY, -0.05);
      rig.torsoGroup.rotation.set(0.24, 0, brace);
      rig.headGroup.rotation.set(-0.18, 0, 0);
      rig.leftArmPivot.rotation.set(-0.98, 0.55, -0.18);
      rig.leftForearmPivot.rotation.set(-1.35, 0.35, 0);
      rig.rightArmPivot.rotation.set(-0.98, -0.55, 0.18);
      rig.rightForearmPivot.rotation.set(-1.35, -0.35, 0);
      rig.leftLegPivot.rotation.set(-0.34, 0, -0.14);
      rig.leftShinPivot.rotation.set(0.52, 0, 0);
      rig.rightLegPivot.rotation.set(0.28, 0, 0.14);
      rig.rightShinPivot.rotation.set(0.42, 0, 0);
    } else {
      // Combat run stride + idle martial guard + Esquiva Justa dodge + Attack 1/2/3 release
      const stride = Math.sin(p.walkPhase) * movingFactor;
      const strideCos = Math.cos(p.walkPhase) * movingFactor;
      const idleBreath = Math.sin(p.time * rig.bobSpeed) * 0.032 * (1 - movingFactor);
      const idleArmFloat = Math.sin(p.time * rig.bobSpeed + 0.9) * 0.06 * (1 - movingFactor);

      const atkTier = p.attackTier ?? (p.attackAnimTimer > 0.02 ? 1 : 0);
      const atkT = Math.min(1, p.attackAnimTimer / (atkTier >= 2 ? 0.34 : 0.22));
      const windup = p.telegraphRatio > 0 ? Math.min(1, p.telegraphRatio) : 0;
      const dashFactor = p.isDashing ? 1 : 0;
      const dodgeFactor = p.isJustDodging ? 1 : 0;

      const arenaStrideBoost = p.isArenaLocomotion ? 1 : 0;
      const lateralHipSway = arenaStrideBoost * strideCos * 0.042;
      const runBounce = Math.abs(stride) * 0.044 * (0.65 + arenaStrideBoost * 0.35);

      const lowHpFatigue =
        typeof p.hpRatio === 'number' && p.hpRatio > 0 && p.hpRatio <= 0.32
          ? Math.max(0, 1 - p.hpRatio / 0.32)
          : 0;
      const fatigueBreath =
        lowHpFatigue > 0 ? Math.sin(p.time * 7.5) * 0.055 * lowHpFatigue : 0;
      const fatigueTremble =
        lowHpFatigue > 0.35 ? Math.sin(p.time * 34) * 0.018 * lowHpFatigue : 0;

      // Grounded stride with visible energetic bounce & breathing rhythm (plus low-HP exhaustion)
      bodyY +=
        runBounce -
        windup * 0.045 -
        dodgeFactor * 0.05 +
        idleBreath * 0.55 -
        lowHpFatigue * 0.055 +
        fatigueBreath * 0.4;
      torsoLeanX =
        0.09 +
        movingFactor * (0.24 + rig.leanFactor) +
        dashFactor * 0.34 +
        dodgeFactor * 0.24 -
        windup * 0.18 +
        atkT * (atkTier === 2 ? 0.32 : 0.24) +
        lowHpFatigue * 0.22 * (1 - movingFactor * 0.55) +
        fatigueBreath;
      torsoTwistY =
        stride * (0.22 + arenaStrideBoost * 0.08) +
        windup * -0.45 +
        dodgeFactor * 0.44 +
        (atkTier === 2 ? 0 : atkT * 0.58) +
        fatigueTremble;
      const bankRoll =
        dodgeFactor * -0.24 -
        arenaStrideBoost * stride * 0.065 -
        turnRate * movingFactor * 0.16;

      // Head tracking toward rival/target + expressive breathing nod
      let headLookYaw = 0;
      if (typeof p.lookAngle === 'number') {
        const relLook = _shortestAngleDiff(p.facingAngle, p.lookAngle);
        headLookYaw = Math.max(-0.62, Math.min(0.62, -relLook));
      }
      const headRunBob = Math.sin(p.walkPhase * 2) * 0.045 * movingFactor;

      rig.bodyGroup.position.set(lateralHipSway, bodyY, 0);
      rig.torsoGroup.rotation.set(torsoLeanX, torsoTwistY, bankRoll);
      rig.headGroup.rotation.set(
        -torsoLeanX * 0.56 - 0.08 + headRunBob + idleBreath * 0.9 - dodgeFactor * 0.08,
        -torsoTwistY * 0.42 + headLookYaw * (1 - atkT * 0.45),
        dodgeFactor * 0.14 - bankRoll * 0.35
      );

      // Articulated legs with clear swing, hip drive, and natural knee lift
      const strideAmp = 0.92 + arenaStrideBoost * 0.22;
      const leftHipX = stride * strideAmp - (1 - movingFactor) * 0.22;
      const rightHipX = -stride * strideAmp + (1 - movingFactor) * 0.16;
      const dashSpread = dashFactor * 0.42 + dodgeFactor * 0.34;
      rig.leftLegPivot.rotation.set(leftHipX - dashSpread, 0, -0.1);
      rig.leftShinPivot.rotation.set(
        Math.max(0.14, -stride * (0.64 + arenaStrideBoost * 0.18) + 0.4 + (1 - movingFactor) * 0.22 + dashFactor * 0.32),
        0,
        0
      );
      rig.rightLegPivot.rotation.set(rightHipX + dashSpread * 0.4, 0, 0.1);
      rig.rightShinPivot.rotation.set(
        Math.max(0.14, stride * (0.64 + arenaStrideBoost * 0.18) + 0.38 + (1 - movingFactor) * 0.18 + dashFactor * 0.48),
        0,
        0
      );

      // Articulated arms: energetic opposite run swing, guard at rest, anime launch poses + recoil kick
      if (atkT > 0.02 && atkTier === 2) {
        const recoil = atkT > 0.55 ? (atkT - 0.55) / 0.45 : 0;
        rig.bodyGroup.position.z -= recoil * 0.085;
        rig.torsoGroup.rotation.x -= recoil * 0.16;
        // Two-handed Kamehameha / energy thrust
        rig.leftArmPivot.rotation.set(-1.48 - recoil * 0.14, -0.32, -0.14);
        rig.leftForearmPivot.rotation.set(-0.2, 0.26, 0);
        rig.rightArmPivot.rotation.set(-1.48 - recoil * 0.14, 0.32, 0.14);
        rig.rightForearmPivot.rotation.set(-0.2, -0.26, 0);
      } else if (atkT > 0.02 && atkTier === 3) {
        const recoil = atkT > 0.5 ? (atkT - 0.5) / 0.5 : 0;
        rig.bodyGroup.position.z -= recoil * 0.12;
        rig.torsoGroup.rotation.x -= recoil * 0.22;
        // Dramatic Definitiva release sweep
        rig.leftArmPivot.rotation.set(-1.92 + atkT * 0.48 - recoil * 0.18, -0.25, -0.45);
        rig.leftForearmPivot.rotation.set(-0.3, 0.15, 0);
        rig.rightArmPivot.rotation.set(-1.92 + atkT * 0.48 - recoil * 0.18, 0.25, 0.45);
        rig.rightForearmPivot.rotation.set(-0.3, -0.15, 0);
      } else {
        const armSwing = stride * (0.78 + arenaStrideBoost * 0.14);
        const baseLeftArmX = -0.52 - armSwing + (dashFactor + dodgeFactor) * 1.1 + idleArmFloat;
        const baseRightArmX =
          -0.6 + armSwing + windup * 0.9 - atkT * 1.24 + (dashFactor + dodgeFactor) * 1.1 - idleArmFloat;

        rig.leftArmPivot.rotation.set(baseLeftArmX, 0.2, -0.26 - movingFactor * 0.08);
        rig.leftForearmPivot.rotation.set(
          -0.96 - movingFactor * 0.34 - Math.max(0, stride) * 0.28 + dashFactor * 0.48,
          0.2,
          0
        );
        rig.rightArmPivot.rotation.set(
          baseRightArmX,
          -0.2 - atkT * 0.35,
          0.26 + movingFactor * 0.08 - atkT * 0.12
        );
        rig.rightForearmPivot.rotation.set(
          -0.92 + atkT * 0.58 - windup * 0.25 - movingFactor * 0.28 - Math.max(0, -stride) * 0.28 + dashFactor * 0.48,
          -0.2,
          0
        );
      }
    }

  // Micro squash-and-stretch on dash, dodge, hit recoil, and anime windup/release
  let targetScaleX = 1;
  let targetScaleY = 1;
  let targetScaleZ = 1;
  if (p.isDashing || p.isJustDodging) {
    targetScaleX = 0.91;
    targetScaleY = 1.07;
    targetScaleZ = 1.08;
  } else if ((p.staggerTimer ?? 0) > 0.02) {
    const sf = Math.min(1, (p.staggerTimer ?? 0) / 0.18);
    targetScaleX = 1 + 0.08 * sf;
    targetScaleY = 1 - 0.09 * sf;
    targetScaleZ = 1 + 0.06 * sf;
  } else if (p.techCastPhase === 'windup') {
    const wp = Math.max(0, Math.min(1, p.techCastProgress ?? 0.5));
    targetScaleX = 1 + 0.07 * wp;
    targetScaleY = 1 - 0.08 * wp;
    targetScaleZ = 1 + 0.05 * wp;
  } else if (p.techCastPhase === 'release') {
    const rp = Math.max(0, Math.min(1, p.techCastProgress ?? 0.5));
    const snapAmt = Math.max(0, 1 - rp * 1.4);
    targetScaleX = 1 - 0.06 * snapAmt;
    targetScaleY = 1 + 0.05 * snapAmt;
    targetScaleZ = 1 + 0.11 * snapAmt;
  } else if (p.attackAnimTimer > 0.02 && (p.attackTier ?? 0) >= 2) {
    targetScaleX = 1.05;
    targetScaleY = 0.95;
    targetScaleZ = 1.08;
  }

  // Ensure upright orientation during regular combat states
  if (roundPose === 'none' && (rig.bodyGroup.rotation.x !== 0 || rig.bodyGroup.rotation.y !== 0 || rig.bodyGroup.rotation.z !== 0)) {
    rig.bodyGroup.rotation.set(0, 0, 0);
    rig.bodyGroup.rotation.order = 'XYZ';
  }

  // Frame-rate independent exponential damping for silky yet snappy anime pose pops
  const isTechCast = Boolean(p.techCastPhase && p.techCastPhase !== 'none');
  const isSnappyState =
    p.isDashing ||
    p.isJustDodging ||
    (p.staggerTimer ?? 0) > 0.02 ||
    p.attackAnimTimer > 0.02 ||
    isTechCast;
  const poseLambda =
    roundPose === 'victory' ? 40 : roundPose === 'defeat' ? 28 : isTechCast ? 32 : isSnappyState ? 25 : 15;
  const blend = animState.init ? 1 - Math.exp(-poseLambda * effDt) : 1;

  if (roundPose === 'victory' || roundPose === 'defeat') {
    // Keep crisp direct trajectory on pirueta flips and gravity floor collapse
    animState.bodyX = rig.bodyGroup.position.x;
    animState.bodyY = rig.bodyGroup.position.y;
    animState.bodyZ = rig.bodyGroup.position.z;
  } else {
    animState.bodyX += (rig.bodyGroup.position.x - animState.bodyX) * blend;
    animState.bodyY += (rig.bodyGroup.position.y - animState.bodyY) * blend;
    animState.bodyZ += (rig.bodyGroup.position.z - animState.bodyZ) * blend;
    rig.bodyGroup.position.set(animState.bodyX, animState.bodyY, animState.bodyZ);
  }

  _dampTriple(animState.torso, rig.torsoGroup.rotation, blend);
  _dampTriple(animState.head, rig.headGroup.rotation, blend);
  _dampTriple(animState.lArm, rig.leftArmPivot.rotation, blend);
  _dampTriple(animState.lFore, rig.leftForearmPivot.rotation, blend);
  _dampTriple(animState.rArm, rig.rightArmPivot.rotation, blend);
  _dampTriple(animState.rFore, rig.rightForearmPivot.rotation, blend);
  _dampTriple(animState.lLeg, rig.leftLegPivot.rotation, blend);
  _dampTriple(animState.lShin, rig.leftShinPivot.rotation, blend);
  _dampTriple(animState.rLeg, rig.rightLegPivot.rotation, blend);
  _dampTriple(animState.rShin, rig.rightShinPivot.rotation, blend);

  if (overrideScaleX !== null) targetScaleX = overrideScaleX;
  if (overrideScaleY !== null) targetScaleY = overrideScaleY;
  if (overrideScaleZ !== null) targetScaleZ = overrideScaleZ;

  const scaleBlend = animState.init ? 1 - Math.exp(-18 * effDt) : 1;
  animState.scaleX += (targetScaleX - animState.scaleX) * scaleBlend;
  animState.scaleY += (targetScaleY - animState.scaleY) * scaleBlend;
  animState.scaleZ += (targetScaleZ - animState.scaleZ) * scaleBlend;
  rig.bodyGroup.scale.set(animState.scaleX, animState.scaleY, animState.scaleZ);
  animState.init = true;

  // Velocity, Dash, Hitstun & Ki-driven non-drifting secondary motion for hair/cloth
  const energyFlutter =
    p.isChargingKi || overheadActive || Boolean(p.techCastPhase && p.techCastPhase !== 'none')
      ? 1.15
      : movingFactor * 0.65 + (p.isDashing || p.isJustDodging ? 1.0 : 0) + ((p.staggerTimer ?? 0) > 0.02 ? 0.9 : 0);
  const dashLag = p.isDashing ? 0.16 : p.isJustDodging ? 0.12 : movingFactor * 0.07;
  const hitJolt = (p.staggerTimer ?? 0) > 0.02 ? -0.14 : 0;
  for (let i = 0; i < rig.hairLocks.length; i += 1) {
    const lock = rig.hairLocks[i];
    const baseRx = typeof lock.userData.baseRotX === 'number' ? lock.userData.baseRotX : lock.rotation.x;
    const baseRz = typeof lock.userData.baseRotZ === 'number' ? lock.userData.baseRotZ : lock.rotation.z;
    const wave = Math.sin(p.time * (p.isChargingKi || overheadActive ? 24 : 9.2) + i * 1.15);
    const waveZ = Math.cos(p.time * (p.isChargingKi || overheadActive ? 19 : 7.0) + i * 0.9);
    lock.rotation.x = baseRx - dashLag + hitJolt + wave * (0.045 + energyFlutter * 0.075);
    lock.rotation.z = baseRz + waveZ * (0.025 + energyFlutter * 0.045);
  }
  for (let i = 0; i < rig.clothPanels.length; i += 1) {
    const panel = rig.clothPanels[i];
    const wave = Math.sin(p.time * (p.isChargingKi || overheadActive ? 22 : 8.2) + i * 1.45);
    panel.rotation.x = 0.24 + movingFactor * 0.36 + dashLag * 1.4 + wave * (0.08 + energyFlutter * 0.16);
  }

  // Aura ring pulse + subtle high-frequency Ki vibration while charging or unleashing specials
  const auraHighEnergy =
    p.isChargingKi ||
    overheadActive ||
    p.techCastPhase === 'windup' ||
    p.techCastPhase === 'release' ||
    (p.ultimateBlastTimer ?? 0) > 0.02;
  const auraJitter = auraHighEnergy ? Math.sin(p.time * 48) * 0.032 : 0;
  const auraPulse = 1 + Math.sin(p.time * (auraHighEnergy ? 18 : 4.5)) * 0.08 + auraJitter;
  rig.auraRing.scale.setScalar(
    p.isChargingKi || overheadActive ? auraPulse * 1.24 : p.isJustDodging ? auraPulse * 1.16 : auraPulse
  );
  if (rig.kiChargeAura.visible) {
    rig.kiChargeAura.position.x = Math.sin(p.time * 54) * 0.018;
    rig.kiChargeAura.position.z = Math.cos(p.time * 46) * 0.018;
  } else if (rig.kiChargeAura.position.x !== 0 || rig.kiChargeAura.position.z !== 0) {
    rig.kiChargeAura.position.set(0, 0, 0);
  }
  const auraMat = rig.auraRing.material as THREE.MeshBasicMaterial;
  auraMat.opacity =
    p.isChargingKi || overheadActive || Boolean(p.techCastPhase && p.techCastPhase !== 'none')
      ? 0.9
      : rig.isPlayer
      ? 0.52 + Math.sin(p.time * 4) * 0.1
      : rig.isBoss
      ? 0.62
      : 0.28;

  // Ground shadow reacts smoothly to victory jumps and KO floor collapse
  rig.shadowMesh.scale.set(dynamicShadowScale, 1, dynamicShadowScaleZ);
}

// ============================================================================
// STYLIZED ANIME SEMI-CHIBI PET BUILDER & ANIMATOR (ZERO PRIMITIVES / ZERO CANVAS)
// ============================================================================

export function buildSemiChibiPetRig3D(pet: MiniPetDef): SemiChibiPetRig3D {
  const trackFlash: {
    mats: SemiChibiFlashMat[];
    colors: THREE.Color[];
    intensities: number[];
  } = { mats: [], colors: [], intensities: [] };

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.56;
  root.add(bodyGroup);

  const mainCol = pet.accentColor || '#FDE68A';
  const secCol = pet.secondaryColor || '#FB923C';
  const mainMat = makeToonMat(mainCol, { steps: 4, trackFlash });
  const bellyMat = makeToonMat(shadeColor(mainCol, 0.18), { steps: 3, trackFlash });
  const secMat = makeToonMat(secCol, { steps: 4, trackFlash });
  const wingMat = makeToonMat('#F8FAFC', { steps: 4, emissive: '#E0F2FE', emissiveIntensity: 0.18, trackFlash });
  const eyeMat = makeToonMat('#0F172A', { steps: 3 });
  const specMat = makeToonMat('#FFFFFF', { emissive: '#FFFFFF', emissiveIntensity: 0.7 });

  const sil = pet.silhouette || 'angel_wing';
  const isFlying =
    sil === 'angel_wing' ||
    sil === 'nova_phoenix' ||
    sil === 'shadow_wisp' ||
    sil === 'psychic_orb' ||
    sil === 'baku_ventus' ||
    sil === 'flame_dragon' ||
    sil === 'baku_pyrus';

  // Ground contact shadow + ring
  const shadowMesh = new THREE.Mesh(
    createSculptedDiscPlateGeo(0.32, 0.32, 0.008, 14),
    new THREE.MeshBasicMaterial({
      map: getSoftShadowDataTexture(),
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    })
  );
  shadowMesh.position.y = 0.01;
  root.add(shadowMesh);

  const auraRing = new THREE.Mesh(
    createSculptedRingGeo(0.34, 0.02, 16, 0.4),
    new THREE.MeshBasicMaterial({
      color: mainCol,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  auraRing.position.y = 0.025;
  root.add(auraRing);

  // Sculpted stylized body (compact anime spirit / creature torso like reference)
  const torso = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: -0.15, rx: 0.11, rz: 0.1 },
        { y: -0.02, rx: 0.155, rz: 0.145 },
        { y: 0.12, rx: 0.13, rz: 0.125 },
        { y: 0.18, rx: 0.075, rz: 0.072 },
      ],
      12
    ),
    mainMat
  );
  torso.castShadow = true;
  bodyGroup.add(torso);

  const chestPatch = new THREE.Mesh(
    createSculptedOrbGeo(0.11, 0.12, 0.06, 10, 6),
    bellyMat
  );
  chestPatch.position.set(0, 0.01, 0.11);
  bodyGroup.add(chestPatch);

  // Cute sculpted paws/feet
  for (const s of [-1, 1] as const) {
    const paw = new THREE.Mesh(createSculptedOrbGeo(0.052, 0.044, 0.072, 8, 5), secMat);
    paw.position.set(s * 0.095, -0.14, 0.05);
    bodyGroup.add(paw);
    const armPaw = new THREE.Mesh(createSculptedOrbGeo(0.044, 0.062, 0.044, 8, 5), mainMat);
    armPaw.position.set(s * 0.15, 0.03, 0.08);
    armPaw.rotation.set(-0.6, 0, s * 0.35);
    bodyGroup.add(armPaw);
  }

  // Stylized Anime Pet Head (tapered anime muzzle + expressive big eyes)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.28, 0.03);
  bodyGroup.add(headGroup);

  const headMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: -0.13, rx: 0.1, rz: 0.095, zOff: 0.02 },
        { y: -0.04, rx: 0.195, rz: 0.175, zOff: 0.015 },
        { y: 0.06, rx: 0.2, rz: 0.18, zOff: 0 },
        { y: 0.14, rx: 0.145, rz: 0.138, zOff: -0.01 },
        { y: 0.18, rx: 0.02, rz: 0.02, zOff: -0.01 },
      ],
      14
    ),
    mainMat
  );
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Expressive anime creature eyes
  for (const s of [-1, 1] as const) {
    const eye = new THREE.Mesh(createSculptedOrbGeo(0.042, 0.052, 0.018, 8, 5), eyeMat);
    eye.position.set(s * 0.082, -0.01, 0.165);
    eye.rotation.y = s * 0.2;
    headGroup.add(eye);
    const spec = new THREE.Mesh(createSculptedOrbGeo(0.014, 0.016, 0.008, 6, 4), specMat);
    spec.position.set(s * 0.09, 0.008, 0.182);
    headGroup.add(spec);
  }

  // Sculpted stylized ears (long anime fox/electric/spirit ears like reference 1000174737.jpg)
  const earL = new THREE.Group();
  earL.position.set(-0.125, 0.11, 0);
  headGroup.add(earL);
  const earR = new THREE.Group();
  earR.position.set(0.125, 0.11, 0);
  headGroup.add(earR);

  for (const [s, earGrp] of [
    [-1, earL],
    [1, earR],
  ] as const) {
    const earGeo = createSculptedSpireGeo(0.068, 0.044, sil === 'electric_ears' || sil === 'celestial_fox' || sil === 'angel_wing' ? 0.25 : 0.18, 6, 0.03);
    const earMesh = new THREE.Mesh(earGeo, secMat);
    earMesh.rotation.z = s * -0.34;
    earMesh.rotation.x = -0.14;
    earMesh.castShadow = true;
    earGrp.add(earMesh);
  }

  // Sculpted Feathered / Dragon / Energy Wings
  const wingL = new THREE.Group();
  wingL.position.set(-0.12, 0.08, -0.09);
  bodyGroup.add(wingL);
  const wingR = new THREE.Group();
  wingR.position.set(0.12, 0.08, -0.09);
  bodyGroup.add(wingR);

  for (const [s, wGrp] of [
    [-1, wingL],
    [1, wingR],
  ] as const) {
    const feather1 = new THREE.Mesh(
      createSculptedCrescentGeo(isFlying ? 0.25 : 0.17, 0.025),
      isFlying ? wingMat : secMat
    );
    feather1.position.set(s * 0.14, 0.06, -0.04);
    feather1.rotation.set(0.25, s * 0.45, s * 0.45);
    feather1.castShadow = true;
    wGrp.add(feather1);
    const feather2 = new THREE.Mesh(
      createSculptedBladeGeo(isFlying ? 0.22 : 0.14, 0.055, 0.02),
      isFlying ? wingMat : secMat
    );
    feather2.position.set(s * 0.08, -0.02, -0.05);
    feather2.rotation.set(0.2, 0, s * -1.15);
    wGrp.add(feather2);
  }

  // Curved Anime Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, -0.1, -0.11);
  bodyGroup.add(tailGroup);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.06, 0.04, -0.14),
    new THREE.Vector3(-0.04, 0.16, -0.24),
  ]);
  const tailMesh = new THREE.Mesh(
    new THREE.TubeGeometry(tailCurve, 10, 0.032, 6, false),
    secMat
  );
  tailGroup.add(tailMesh);
  const tailTip = new THREE.Mesh(
    createSculptedOrbGeo(0.058, 0.068, 0.058, 8, 5),
    mainMat
  );
  tailTip.position.set(-0.04, 0.17, -0.25);
  tailGroup.add(tailTip);

  // Pet held Ki spark orb (matches glowing energy in pet paw from reference)
  const castSpark = new THREE.Mesh(
    createSculptedOrbGeo(0.095, 0.095, 0.095, 10, 6),
    new THREE.MeshBasicMaterial({
      color: mainCol,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    })
  );
  castSpark.position.set(0.18, 0.05, 0.2);
  bodyGroup.add(castSpark);

  const petSig = getPetUniqueSignature(pet);

  // Subtle silhouette-specific crest / halo / horn accent on pet head/back
  if (sil === 'angel_wing' || sil === 'baku_haos' || sil === 'nova_phoenix') {
    const halo = new THREE.Mesh(
      createSculptedRingGeo(0.14, 0.018, 16, 0.7),
      new THREE.MeshBasicMaterial({
        color: secCol,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    halo.rotation.x = Math.PI * 0.5;
    halo.position.set(0, 0.24, -0.01);
    headGroup.add(halo);
  } else if (sil === 'flame_dragon' || sil === 'cyber_dino' || sil === 'knight_crest') {
    const crest = new THREE.Mesh(createSculptedBladeGeo(0.18, 0.045, 0.025), secMat);
    crest.position.set(0, 0.16, 0.02);
    crest.rotation.x = -0.35;
    headGroup.add(crest);
  } else if (sil === 'psychic_orb' || sil === 'baku_pyrus' || sil === 'baku_darkus' || sil === 'baku_aquos') {
    const ringBand = new THREE.Mesh(
      createSculptedRingGeo(0.175, 0.016, 16, 0.5),
      secMat
    );
    ringBand.rotation.x = Math.PI * 0.35;
    bodyGroup.add(ringBand);
  }

  return {
    root,
    bodyGroup,
    headGroup,
    wingL,
    wingR,
    earL,
    earR,
    tailGroup,
    castSpark,
    auraRing,
    shadowMesh,
    orbitColor: mainCol,
    secondaryColor: secCol,
    animStyle: petSig.animStyle,
    signatureSeed: petSig.signatureSeed,
    isFlying,
    bobAmp: isFlying ? 0.1 : 0.06,
    materialsToFlash: trackFlash.mats,
    baseEmissiveColors: trackFlash.colors,
  };
}

export function animateSemiChibiPetRig3D(
  rig: SemiChibiPetRig3D,
  time: number,
  facingAngle: number,
  castFlash: number,
  castProgress = 0,
  animStyleOverride?: PetAnimStyle
): void {
  const style = animStyleOverride || rig.animStyle || 'angel_halo_ascend';
  const seedPhase = (rig.signatureSeed % 17) * 0.37;
  const speedBias = 0.92 + (rig.signatureSeed % 9) * 0.025;
  const t = time * speedBias + seedPhase;
  const activeProg = castFlash > 0.02 ? Math.max(0.05, Math.min(1, castProgress || (1 - castFlash * 0.4))) : 0;
  const burst = activeProg > 0 ? Math.sin(activeProg * Math.PI) : 0;
  const windSnap = activeProg > 0 && activeProg < 0.35 ? activeProg / 0.35 : 0;
  const followThrough = activeProg >= 0.35 ? Math.sin(((activeProg - 0.35) / 0.65) * Math.PI) : 0;

  let yaw = Math.PI * 0.5 - facingAngle;
  let pitch = 0;
  let roll = 0;
  let yOff = (rig.isFlying ? 0.62 : 0.46) + Math.sin(t * 4.2) * rig.bobAmp;
  let zLunge = 0;
  const baseFlap = Math.sin(t * (rig.isFlying ? 12.5 : 5.5));
  let wingFlap = baseFlap * (rig.isFlying ? 0.46 : 0.16);
  let earSnap = baseFlap * 0.08;
  let headPitch = Math.sin(t * 3.1) * 0.06;
  let headYaw = 0;
  let tailYaw = Math.sin(t * 6.2) * 0.32;
  let sparkScale = 0.72 + Math.sin(t * 10) * 0.16;

  if (activeProg > 0) {
    switch (style) {
      case 'volt_ear_hop': {
        yOff += burst * 0.42 + Math.abs(Math.sin(activeProg * Math.PI * 3)) * 0.14;
        roll = Math.sin(activeProg * Math.PI * 4) * 0.24;
        earSnap = 0.48 * burst;
        wingFlap = Math.sin(activeProg * Math.PI * 5) * 0.65;
        sparkScale += burst * 1.15;
        break;
      }
      case 'dragon_breath_recoil': {
        pitch = -0.34 * windSnap + 0.46 * followThrough;
        zLunge = -0.18 * windSnap + 0.42 * followThrough;
        headPitch = -0.45 * windSnap + 0.32 * followThrough;
        wingFlap = -0.55 * windSnap + 0.78 * followThrough;
        sparkScale += followThrough * 1.4;
        break;
      }
      case 'shell_hydro_spin': {
        yaw += activeProg * Math.PI * 2;
        yOff += burst * 0.28;
        pitch = 0.28 * burst;
        wingFlap = 0.4 * burst;
        sparkScale += burst * 1.05;
        break;
      }
      case 'petal_twirl_bloom': {
        yaw -= activeProg * Math.PI * 2;
        yOff += burst * 0.48;
        earSnap = 0.35 * burst;
        tailYaw = Math.sin(activeProg * Math.PI * 4) * 0.75;
        wingFlap = 0.68 * burst;
        sparkScale += burst * 1.1;
        break;
      }
      case 'wisp_phase_blink': {
        yOff += Math.sin(activeProg * Math.PI * 2) * 0.26;
        roll = Math.cos(activeProg * Math.PI * 3) * 0.38;
        headYaw = Math.sin(activeProg * Math.PI * 2) * 0.35;
        zLunge = 0.36 * burst;
        sparkScale += burst * 1.3;
        break;
      }
      case 'psychic_levitate_pulse': {
        yOff += 0.56 * burst;
        headPitch = -0.22 * burst;
        roll = Math.sin(activeProg * Math.PI * 2) * 0.18;
        wingFlap = 0.55 * burst;
        sparkScale += 1.45 * burst;
        break;
      }
      case 'dino_jaw_lunge': {
        zLunge = 0.55 * burst;
        pitch = 0.48 * burst;
        headPitch = 0.42 * followThrough - 0.28 * windSnap;
        tailYaw = -0.6 * burst;
        sparkScale += 0.9 * burst;
        break;
      }
      case 'wolf_moon_pounce': {
        yOff += -0.14 * windSnap + 0.42 * followThrough;
        zLunge = -0.16 * windSnap + 0.58 * followThrough;
        pitch = -0.28 * windSnap + 0.36 * followThrough;
        headPitch = -0.42 * windSnap;
        earSnap = 0.32 * burst;
        sparkScale += 1.0 * burst;
        break;
      }
      case 'angel_halo_ascend': {
        yOff += 0.6 * burst;
        wingFlap = Math.sin(activeProg * Math.PI * 2.5) * 0.85;
        pitch = -0.18 * burst;
        headPitch = -0.15 * burst;
        sparkScale += 1.25 * burst;
        break;
      }
      case 'knight_lance_thrust': {
        roll = activeProg * Math.PI * 2;
        zLunge = 0.62 * burst;
        pitch = 0.38 * burst;
        wingFlap = -0.35 * burst;
        sparkScale += 1.1 * burst;
        break;
      }
      case 'baku_sphere_slam': {
        yOff += 0.52 * windSnap - 0.24 * followThrough;
        pitch = activeProg * Math.PI * 2;
        zLunge = 0.38 * followThrough;
        sparkScale += 1.35 * followThrough;
        break;
      }
      case 'mecha_rail_lock': {
        yOff += 0.22 * burst;
        pitch = -0.12 * followThrough;
        wingFlap = 0.72 * burst;
        headYaw = Math.sin(activeProg * Math.PI * 3) * 0.12;
        sparkScale += 1.3 * burst;
        break;
      }
      case 'fox_tails_fan': {
        yaw += Math.sin(activeProg * Math.PI * 2) * 0.65;
        tailYaw = Math.sin(activeProg * Math.PI * 5) * 0.9;
        yOff += 0.34 * burst;
        earSnap = 0.3 * burst;
        sparkScale += 1.15 * burst;
        break;
      }
      case 'serpent_coil_strike': {
        roll = Math.sin(activeProg * Math.PI * 3) * 0.42;
        zLunge = 0.58 * followThrough - 0.15 * windSnap;
        tailYaw = Math.cos(activeProg * Math.PI * 4) * 0.7;
        headPitch = 0.25 * followThrough;
        sparkScale += 1.05 * burst;
        break;
      }
      case 'golem_quake_stomp': {
        yOff += 0.55 * windSnap - 0.32 * followThrough;
        pitch = 0.45 * followThrough;
        wingFlap = 0.5 * burst;
        sparkScale += 1.2 * followThrough;
        break;
      }
      case 'phoenix_solar_dive': {
        yOff += 0.52 * windSnap - 0.16 * followThrough;
        zLunge = 0.56 * followThrough;
        pitch = 0.42 * followThrough;
        wingFlap = Math.sin(activeProg * Math.PI * 3) * 0.92;
        sparkScale += 1.35 * burst;
        break;
      }
    }
  } else {
    // Distinct idle personality per style
    if (style === 'psychic_levitate_pulse' || style === 'angel_halo_ascend') {
      yOff += 0.12 + Math.sin(t * 2.6) * 0.05;
    } else if (style === 'serpent_coil_strike' || style === 'fox_tails_fan') {
      roll = Math.sin(t * 3.4) * 0.09;
      tailYaw = Math.sin(t * 7.8) * 0.44;
    } else if (style === 'volt_ear_hop') {
      earSnap = Math.sin(t * 9.5) * 0.16;
    }
  }

  rig.root.rotation.y = yaw;
  rig.bodyGroup.position.set(0, yOff, zLunge);
  rig.bodyGroup.rotation.set(pitch, 0, roll);

  rig.wingL.rotation.z = wingFlap;
  rig.wingR.rotation.z = -wingFlap;
  rig.earL.rotation.z = earSnap;
  rig.earR.rotation.z = -earSnap;
  rig.tailGroup.rotation.y = tailYaw;
  rig.headGroup.rotation.x = headPitch;
  rig.headGroup.rotation.y = headYaw;

  rig.castSpark.scale.setScalar(sparkScale + castFlash * 0.45);
  (rig.castSpark.material as THREE.MeshBasicMaterial).opacity = Math.min(1, 0.58 + castFlash * 0.45);

  const ringMat = rig.auraRing.material as THREE.MeshBasicMaterial;
  ringMat.opacity = 0.36 + Math.sin(t * 4) * 0.1 + castFlash * 0.42;
  rig.auraRing.scale.setScalar(1 + burst * 0.38);

  for (let i = 0; i < rig.materialsToFlash.length; i += 1) {
    const mat = rig.materialsToFlash[i];
    if (castFlash > 0.05) {
      mat.emissive.set(i % 2 === 1 ? rig.secondaryColor : rig.orbitColor);
      mat.emissiveIntensity = Math.min(0.95, castFlash * 0.85);
    } else {
      mat.emissive.copy(rig.baseEmissiveColors[i]);
      mat.emissiveIntensity = 0;
    }
  }
}

export function disposeSemiChibiGroup3D(group: THREE.Object3D): void {
  const cachedTextures = new Set<THREE.Texture>([
    ...TOON_RAMP_CACHE.values(),
    ...GLOW_TEX_CACHE.values(),
    ...STONE_TEX_CACHE.values(),
    ...MATERIAL_BUMP_CACHE.values(),
  ]);
  group.traverse((obj) => {
    const faceTexList = obj.userData?.__faceTextures as THREE.Texture[] | undefined;
    if (faceTexList) {
      releaseFaceAtlasTextures(faceTexList);
      obj.userData.__faceTextures = undefined;
    }
    const mesh = obj as THREE.Mesh;
    if (mesh.userData?.isCelOutline) {
      if (mesh.userData?.disposeOutlineGeo && mesh.geometry && typeof mesh.geometry.dispose === 'function') {
        mesh.geometry.dispose();
      }
      return;
    }
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material)
      ? mesh.material
      : mesh.material
      ? [mesh.material]
      : [];
    for (const mat of mats) {
      if (mat.userData?.sharedOutline) continue;
      const m = mat as THREE.MeshStandardMaterial & {
        map?: THREE.Texture | null;
        bumpMap?: THREE.Texture | null;
        gradientMap?: THREE.Texture | null;
      };
      if (m.map && !cachedTextures.has(m.map) && !isCachedFaceAtlasTexture(m.map)) m.map.dispose();
      if (m.bumpMap && !cachedTextures.has(m.bumpMap)) m.bumpMap.dispose();
      if (m.gradientMap && !cachedTextures.has(m.gradientMap)) m.gradientMap.dispose();
      mat.dispose();
    }
  });
}
