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
  hover: boolean;
  bobSpeed: number;
  bobAmp: number;
  leanFactor: number;
  baseScale: number;
  materialsToFlash: SemiChibiFlashMat[];
  baseEmissiveColors: THREE.Color[];
  baseEmissiveIntensities: number[];
  expressionNodes: {
    eyeGroup: THREE.Group;
    leftEyeMat: THREE.MeshBasicMaterial;
    rightEyeMat: THREE.MeshBasicMaterial;
    mouthMat: THREE.MeshBasicMaterial;
    mouthMesh: THREE.Mesh;
    leftBrow: THREE.Mesh;
    rightBrow: THREE.Mesh;
    browBaseY: number;
    browBaseRotZ: number;
    hideBrows: boolean;
    sweatDrop: THREE.Mesh;
    eyeTextures: Record<SemiChibiExpression, [THREE.Texture, THREE.Texture]>;
    mouthTextures: Record<SemiChibiExpression, THREE.Texture>;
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

export function getRadialGlowDataTexture(mode: 'ring' | 'orb' = 'ring'): THREE.DataTexture {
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
      ? 0.84
      : headShape === 'square_jaw'
      ? 1.05
      : headShape === 'slender_oval'
      ? 0.9
      : 0.97;
  const chinZ = headShape === 'sharp_v' ? 0.048 : 0.028;

  // Plush Nendoroid/FighterZ 13-ring x 26-segment head (smooth curved cheeks, zero faceting!)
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
    // Soft plump anime cheek contour + smooth rounded front face plane
    if (z > 0.06 && y < 0.075 && y > -0.21) {
      z *= 0.955;
      const cheekBump = Math.exp(-Math.pow((Math.abs(x) - 0.13) / 0.07, 2) - Math.pow((y + 0.09) / 0.075, 2));
      z += cheekBump * 0.014;
    }
    if (z > 0.12 && y >= 0.045 && y <= 0.125 && Math.abs(x) < 0.18) {
      z += 0.009;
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
      ? { roughness: 0.72, metalness: 0.0, envMapIntensity: 0.08 }
      : finish === 'hair'
      ? { roughness: 0.64, metalness: 0.02, envMapIntensity: 0.1 }
      : finish === 'cloth'
      ? { roughness: 0.86, metalness: 0.0, envMapIntensity: 0.06 }
      : finish === 'armor'
      ? { roughness: 0.34, metalness: 0.34, envMapIntensity: 0.4 }
      : finish === 'metal'
      ? { roughness: 0.24, metalness: 0.68, envMapIntensity: 0.66 }
      : finish === 'boot'
      ? { roughness: 0.58, metalness: 0.04, envMapIntensity: 0.12 }
      : { roughness: 0.62, metalness: 0.02, envMapIntensity: 0.12 };

  const bumpTex =
    finish === 'hair'
      ? getMaterialBumpTex('hair')
      : finish === 'cloth'
      ? getMaterialBumpTex('cloth')
      : finish === 'boot'
      ? getMaterialBumpTex('boot')
      : null;
  const bumpScale =
    finish === 'hair' ? 0.013 : finish === 'cloth' ? 0.0085 : finish === 'boot' ? 0.007 : 0;

  const mat = new THREE.MeshStandardMaterial({
    color: boostAnimeColor(colorHex, finish),
    roughness: preset.roughness,
    metalness: preset.metalness,
    envMapIntensity: preset.envMapIntensity,
    bumpMap: bumpTex,
    bumpScale,
    emissive: opts?.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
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
      color: '#090C16',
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

function addCelOutline(mesh: THREE.Mesh, thickness = 1.05): void {
  // Convert legacy scale ratio (1.05..1.07) into crisp uniform world-unit ink contour (0.011..0.016)
  const offset = THREE.MathUtils.clamp((thickness - 1) * 0.24, 0.0085, 0.0165);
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
    addCelOutline(spike, 1.058);
    spike.castShadow = true;
    hairPivot.add(spike);
    if (sway) registerSway(spike);
    return spike;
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
    addCelOutline(innerCrown, 1.04);
    hairPivot.add(innerCrown);

    // Tight sculpted rear/side skull shell so spikes carve crisp distinct silhouettes from behind
    const napeCap = new THREE.Mesh(
      createSculptedOrbGeo(0.242, 0.175, 0.132, 14, 10),
      shadeMat
    );
    napeCap.position.set(0, -0.032, -0.128);
    addCelOutline(napeCap, 1.045);
    hairPivot.add(napeCap);

    if (charId === 'goku' && style !== 'gohan_beast_hair') {
      // Iconic unmistakable Goku silhouette (sharp V-fanned wing spikes with crisp shade contrast!)
      const ssjLift = isSSJ ? 0.18 : 0;
      const ssjLen = isSSJ ? 1.14 : 1.02;
      // Top sweeping crest
      addSpike(-0.02, 0.27, -0.03, -0.18 + ssjLift * 0.4, 0, 0.14, 0.118, 0.44 * ssjLen, 0.085, true, isSSJ);
      addSpike(-0.1, 0.25, -0.08, -0.35 + ssjLift * 0.4, 0, 0.48, 0.11, 0.39 * ssjLen, 0.075, true, false, shadeMat);
      addSpike(0.09, 0.25, -0.08, -0.35 + ssjLift * 0.4, 0, -0.42, 0.11, 0.39 * ssjLen, 0.075, true);
      // Iconic 4 bold wing spikes fanning viewer's RIGHT
      addSpike(0.17, 0.21, -0.02, -0.22 + ssjLift, 0, -0.82 + ssjLift, 0.116, 0.47 * ssjLen, 0.08, true, isSSJ);
      addSpike(0.24, 0.12, -0.04, -0.24 + ssjLift * 0.8, 0, -1.24 + ssjLift, 0.12, 0.51 * ssjLen, 0.07, true);
      addSpike(0.25, 0.01, -0.08, -0.38, 0, -1.52 + ssjLift * 0.7, 0.106, 0.42 * ssjLen, 0.06, true, false, shadeMat);
      addSpike(0.2, -0.09, -0.13, -0.68, 0, -1.74 + ssjLift * 0.6, 0.09, 0.32, 0.05, true, false, shadeMat);
      // Iconic 3 bold wing spikes fanning viewer's LEFT
      addSpike(-0.17, 0.2, -0.03, -0.24 + ssjLift, 0, 0.88 - ssjLift, 0.116, 0.47 * ssjLen, 0.08, true, isSSJ);
      addSpike(-0.24, 0.08, -0.06, -0.28 + ssjLift * 0.7, 0, 1.32 - ssjLift, 0.114, 0.45 * ssjLen, 0.07, true);
      addSpike(-0.21, -0.06, -0.12, -0.58, 0, 1.65 - ssjLift * 0.5, 0.092, 0.34, 0.05, true, false, shadeMat);
      // Crisp separated back spikes alternating shade/main so Goku reads clearly from behind!
      addSpike(-0.17, -0.01, -0.19, -1.04 + ssjLift * 0.5, 0, 0.48, 0.09, 0.32, 0.05, true, false, shadeMat);
      addSpike(-0.06, -0.05, -0.2, -1.16 + ssjLift * 0.4, 0, 0.16, 0.088, 0.29, 0.05, true);
      addSpike(0.06, -0.05, -0.2, -1.16 + ssjLift * 0.4, 0, -0.16, 0.088, 0.29, 0.05, true, false, shadeMat);
      addSpike(0.17, -0.01, -0.19, -1.04 + ssjLift * 0.5, 0, -0.48, 0.09, 0.32, 0.05, true);
      addSpike(-0.08, 0.13, -0.2, -0.78 + ssjLift * 0.7, 0, 0.34, 0.1, 0.34 * ssjLen, 0.06, true, false, shadeMat);
      addSpike(0.08, 0.13, -0.2, -0.78 + ssjLift * 0.7, 0, -0.34, 0.1, 0.34 * ssjLen, 0.06, true, isSSJ);
      addSpike(0, 0.18, -0.19, -0.58 + ssjLift * 0.8, 0, 0, 0.095, 0.31 * ssjLen, 0.06, true);
      // Signature curtain bangs framing Goku's fierce eyes
      if (style === 'ssj2_spiky') {
        addSpike(0.01, 0.19, 0.218, 2.38, 0, -0.04, 0.068, 0.27, 0.04, true, true);
        addSpike(-0.13, 0.17, 0.2, 2.34, 0, 0.26, 0.058, 0.22, 0.03, true);
        addSpike(0.14, 0.17, 0.2, 2.34, 0, -0.26, 0.058, 0.22, 0.03, true);
      } else {
        addSpike(-0.15, 0.17, 0.195, 2.32, 0, 0.32, 0.064, 0.24, 0.04, true);
        addSpike(-0.04, 0.19, 0.215, 2.4, 0, 0.1, 0.068, 0.26, 0.04, true, isSSJ);
        addSpike(0.07, 0.19, 0.212, 2.4, 0, -0.14, 0.066, 0.24, 0.04, true);
        addSpike(0.17, 0.16, 0.192, 2.32, 0, -0.34, 0.062, 0.22, 0.04, true);
      }
    } else if (style === 'spiky_saiyan' && charId === 'gohan') {
      // Iconic Gohan silhouette
      addSpike(-0.04, 0.26, -0.02, -0.14, 0, 0.18, 0.108, 0.38, 0.08, true);
      addSpike(0.18, 0.21, -0.02, -0.25, 0, -0.82, 0.11, 0.44, 0.08, true);
      addSpike(0.24, 0.1, -0.05, -0.22, 0, -1.32, 0.112, 0.46, 0.07, true);
      addSpike(-0.18, 0.18, -0.03, -0.26, 0, 0.92, 0.108, 0.42, 0.08, true);
      addSpike(-0.23, 0.05, -0.07, -0.32, 0, 1.44, 0.102, 0.38, 0.06, true);
      for (const nx of [-0.17, 0, 0.17]) {
        addSpike(nx, -0.02, -0.19, -1.08, 0, -nx * 2.5, 0.088, 0.28, 0.04, true);
      }
      addSpike(-0.13, 0.15, 0.195, 2.34, 0, 0.26, 0.056, 0.22, 0.04, true);
      addSpike(-0.02, 0.17, 0.215, 2.42, 0, 0.05, 0.058, 0.24, 0.04, true);
      addSpike(0.09, 0.16, 0.205, 2.38, 0, -0.22, 0.055, 0.22, 0.04, true);
    } else if (style === 'spiky_naruto') {
      // Dense golden Uzumaki sunburst crown framing the black Konoha headband (zero bald gaps!)
      for (let i = 0; i < 14; i += 1) {
        const ang = (i / 14) * Math.PI * 2 + 0.12;
        addSpike(
          Math.sin(ang) * 0.185,
          0.185 + (i % 2) * 0.025,
          Math.cos(ang) * -0.14 - 0.025,
          -0.46 + Math.cos(ang) * 0.28,
          0,
          -Math.sin(ang) * 0.92,
          0.096,
          0.27 + (i % 2) * 0.055,
          0.035,
          true,
          i % 3 === 0
        );
      }
      // Top layered golden tufts
      for (let i = -2; i <= 2; i += 1) {
        addSpike(i * 0.085, 0.255, -0.04 - Math.abs(i) * 0.02, -0.24, 0, -i * 0.32, 0.095, 0.24, 0.03, true);
      }
      // Rear nape spikes covering back of neck below headband
      for (const nx of [-0.16, -0.05, 0.05, 0.16]) {
        addSpike(nx, 0.0, -0.205, -1.12, 0, -nx * 1.9, 0.085, 0.23, 0.03, true);
      }
      // Signature Naruto cheek-framing side locks + short forehead tufts right beneath headband
      for (const s of [-1, 1] as const) {
        addSpike(s * 0.245, 0.08, 0.1, 2.55, 0, -s * 0.12, 0.068, 0.26, 0.03, true);
        addSpike(s * 0.165, 0.135, 0.205, 2.42, 0, -s * 0.22, 0.058, 0.19, 0.025, true);
      }
      addSpike(-0.06, 0.145, 0.218, 2.44, 0, 0.12, 0.056, 0.16, 0.02, true);
      addSpike(0.06, 0.145, 0.218, 2.44, 0, -0.12, 0.056, 0.16, 0.02, true);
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
      addSpike(-0.09, 0.16, 0.212, 2.38, 0, 0.15, 0.056, 0.22, 0.03, true);
      addSpike(0.09, 0.16, 0.212, 2.38, 0, -0.15, 0.056, 0.22, 0.03, true);
    } else {
      // SSJ1 / SSJ2 / Gohan Beast / Broly Wild
      const fanAngles = style === 'broly_wild' ? [-1.25, -0.82, -0.4, 0, 0.4, 0.82, 1.25] : [-1.08, -0.68, -0.26, 0.24, 0.7, 1.12];
      fanAngles.forEach((ang, idx) => {
        const len = (0.36 + (idx % 2) * 0.08) * extraTall;
        addSpike(
          Math.sin(ang) * 0.17,
          0.18 + (1 - Math.abs(ang) * 0.45) * 0.08,
          -0.11 - Math.cos(ang) * 0.07,
          (style === 'ssj2_spiky' || style === 'gohan_beast_hair' ? -0.28 : -0.52) - (idx % 2) * 0.16,
          0,
          -ang * (style === 'broly_wild' ? 0.92 : 0.65),
          style === 'broly_wild' ? 0.115 : 0.104,
          len,
          0.07,
          true,
          isSSJ && idx % 2 === 0
        );
      });
      addSpike(-0.24, 0.07, -0.08, -0.35, 0, 1.18, 0.092, 0.3 * (style === 'broly_wild' ? 1.25 : 1), 0.05, true);
      addSpike(0.24, 0.07, -0.08, -0.35, 0, -1.18, 0.092, 0.3 * (style === 'broly_wild' ? 1.25 : 1), 0.05, true);
      addSpike(-0.18, -0.04, -0.18, -1.05, 0, 0.65, 0.082, 0.26, 0.04, true);
      addSpike(0.18, -0.04, -0.18, -1.05, 0, -0.65, 0.082, 0.26, 0.04, true);
      addSpike(0, 0.24, -0.03, -0.12, 0, 0.06, 0.104, 0.38 * extraTall, 0.05, true, true);
      // Iconic single thick bang lock for SSJ2 / Gohan Beast
      if (style === 'ssj2_spiky' || style === 'gohan_beast_hair') {
        addSpike(0.015, 0.19, 0.215, 2.38, 0, -0.06, 0.068, 0.27, 0.04, true, true);
        addSpike(-0.13, 0.16, 0.195, 2.32, 0, 0.24, 0.054, 0.21, 0.03, true);
        addSpike(0.14, 0.16, 0.195, 2.32, 0, -0.24, 0.054, 0.21, 0.03, true);
      } else {
        addSpike(-0.14, 0.15, 0.19, 2.35, 0, 0.28, 0.058, 0.23, 0.04, true);
        addSpike(-0.04, 0.17, 0.21, 2.42, 0, 0.08, 0.06, 0.25, 0.04, true, true);
        addSpike(0.06, 0.17, 0.21, 2.42, 0, -0.12, 0.06, 0.24, 0.04, true);
        addSpike(0.15, 0.15, 0.19, 2.35, 0, -0.3, 0.056, 0.22, 0.04, true);
      }
    }
  } else if (style === 'vegeta_flame' || style === 'gojo_tall' || style === 'rengoku_flame' || style === 'tall_gon') {
    if (charId === 'allmight') {
      // Unmistakable twin towering golden V-antennas
      for (const s of [-1, 1] as const) {
        addSpike(s * 0.08, 0.2, 0.13, 0.42, -s * 0.14, -s * 0.28, 0.095, 0.44, 0.09, true);
        addSpike(s * 0.19, 0.16, -0.05, -0.2, 0, -s * 0.65, 0.082, 0.28, 0.04, true);
      }
    } else if (style === 'rengoku_flame') {
      // Iconic golden lion mane with crimson flame tips
      const crimsonMat = makeToonMat('#DC2626', { steps: 4, trackFlash });
      for (let i = -3; i <= 3; i += 1) {
        const ang = i * 0.28;
        addSpike(
          Math.sin(ang) * 0.16,
          0.19,
          -0.08 - Math.abs(ang) * 0.04,
          -0.38 - Math.abs(ang) * 0.14,
          0,
          -ang * 0.72,
          0.084,
          0.36,
          0.06,
          true,
          false,
          mainMat
        );
        // Crimson tip flare
        addSpike(
          Math.sin(ang) * 0.22,
          0.26,
          -0.16 - Math.abs(ang) * 0.05,
          -0.55 - Math.abs(ang) * 0.14,
          0,
          -ang * 0.78,
          0.052,
          0.2,
          0.05,
          true,
          false,
          crimsonMat
        );
      }
      for (const s of [-1, 1] as const) {
        addSpike(s * 0.21, 0.02, 0.02, 2.75, 0, -s * 0.25, 0.078, 0.34, 0.04, true, false, crimsonMat);
        addSpike(s * 0.1, 0.16, 0.21, 2.42, 0, -s * 0.2, 0.052, 0.21, 0.03, true, false, mainMat);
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
        const ang = (i - 3) * 0.34;
        addSpike(
          Math.sin(ang) * 0.13,
          0.2,
          -0.05 - Math.abs(ang) * 0.04,
          -0.16 - Math.abs(ang) * 0.18,
          0,
          -ang * 0.48,
          0.078,
          (0.32 - Math.abs(ang) * 0.04) * heightScale,
          0.05,
          true,
          i % 2 === 1
        );
      }
      if (style === 'vegeta_flame') {
        // Sharp widow's peak hairline dropping cleanly onto forehead
        const peak = new THREE.Mesh(
          createSculptedSpireGeo(0.068, 0.048, 0.14, 4, 0),
          mainMat
        );
        peak.position.set(0, 0.16, 0.22);
        peak.rotation.set(2.85, 0, 0);
        hairPivot.add(peak);
      } else {
        addSpike(-0.08, 0.14, 0.21, 2.45, 0, 0.16, 0.045, 0.18, 0.03);
        addSpike(0.08, 0.14, 0.21, 2.45, 0, -0.16, 0.045, 0.18, 0.03);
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
      addCelOutline(crown, 1.052);
      hairPivot.add(crown);

      // Iconic dramatic layered spiky SSJ3 / Madara lion mane flaring wide down the back (NO smooth banana!)
      const upperFans = [-1.02, -0.64, -0.28, 0, 0.28, 0.64, 1.02];
      upperFans.forEach((ang, idx) => {
        const outer = Math.abs(ang) > 0.5;
        addSpike(
          Math.sin(ang) * 0.19,
          0.16 + (1 - Math.abs(ang) * 0.42) * 0.06,
          -0.14 - Math.cos(ang) * 0.06,
          -0.88 - (idx % 2) * 0.14,
          0,
          -ang * 0.62,
          outer ? 0.105 : 0.118,
          outer ? 0.4 : 0.46,
          0.08,
          true,
          idx % 2 === 1,
          idx % 2 === 0 ? shadeMat : mainMat
        );
      });
      // Mid cascading jagged mane tier reaching shoulders
      for (let i = -3; i <= 3; i += 1) {
        const frac = i / 3;
        addSpike(
          frac * 0.26,
          0.05 - Math.abs(frac) * 0.04,
          -0.2 - (1 - Math.abs(frac)) * 0.04,
          -1.92 - Math.abs(frac) * 0.16,
          0,
          -frac * 0.56,
          0.108 - Math.abs(frac) * 0.015,
          0.54 - Math.abs(frac) * 0.08,
          0.09,
          true,
          i === 0,
          Math.abs(i) % 2 === 1 ? shadeMat : mainMat
        );
      }
      // Deep lower spiky tail tips fanning outward sharply with cel outlines
      for (let i = -2; i <= 2; i += 1) {
        const frac = i / 2;
        addSpike(
          frac * 0.22,
          -0.18,
          -0.24 - (1 - Math.abs(frac)) * 0.05,
          -2.72,
          0,
          -frac * 0.42,
          0.102,
          0.62 - Math.abs(frac) * 0.1,
          0.1,
          true,
          i % 2 === 0,
          i % 2 === 0 ? mainMat : shadeMat
        );
      }
      // Bold outward sweeping wing spikes framing the head (classic Goku SSJ3 silhouette)
      for (const s of [-1, 1] as const) {
        addSpike(s * 0.22, 0.16, -0.04, -0.26, 0, -s * 1.05, 0.112, 0.42, 0.08, true, true);
        addSpike(s * 0.25, 0.03, -0.08, -0.52, 0, -s * 1.38, 0.1, 0.36, 0.07, true, false, shadeMat);
      }
      // Signature sharp crown crest + lifted SSJ3 center forehead bang (keeps V-brow & teal eyes crisp)
      addSpike(0, 0.26, -0.03, -0.22, 0, 0.08, 0.115, 0.4, 0.07, true, true);
      addSpike(-0.09, 0.24, -0.06, -0.32, 0, 0.42, 0.1, 0.34, 0.06, true, false, shadeMat);
      addSpike(0.09, 0.24, -0.06, -0.32, 0, -0.42, 0.1, 0.34, 0.06, true);
      addSpike(0.015, 0.22, 0.205, 2.26, 0, -0.04, 0.062, 0.21, 0.04, true, true);
      addSpike(-0.14, 0.185, 0.192, 2.24, 0, 0.28, 0.052, 0.175, 0.03, true);
      addSpike(0.145, 0.185, 0.192, 2.24, 0, -0.28, 0.052, 0.175, 0.03, true);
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
        addCelOutline(lock, 1.055);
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
        0.14,
        0.205 - Math.abs(b) * 0.012,
        2.32 + (b % 2) * 0.08,
        0,
        -b * (style === 'levi_undercut' ? 0.28 : 0.16),
        0.048,
        (style === 'luffy_bangs' ? 0.17 : 0.2) - Math.abs(b) * 0.014,
        0.03,
        true
      );
    }
  } else {
    // Safe fallback swept anime locks
    for (let i = -2; i <= 2; i += 1) {
      const ang = i * 0.36;
      addSpike(Math.sin(ang) * 0.15, 0.16, -0.14 - Math.cos(ang) * 0.05, -0.95, 0, -ang * 0.55, 0.076, 0.25, 0.04, true);
    }
    for (let b = -2; b <= 2; b += 1) {
      addSpike(b * 0.072, 0.14, 0.205, 2.34, 0, -b * 0.15, 0.048, 0.18, 0.03, true);
    }
  }

  return { hairPivot, hairLocks };
}

// ============================================================================
// SCULPTED 3D ANIME EXPRESSIVE FACE & HEADGEAR
// ============================================================================

const MAX_FACE_TEX_CACHE = 180;
const ANIME_EYE_TEX_CACHE = new Map<string, THREE.Texture>();
const ANIME_MOUTH_TEX_CACHE = new Map<string, THREE.Texture>();
const FACE_TEX_REFCOUNTS = new Map<THREE.Texture, number>();

function getCachedFaceTex(cache: Map<string, THREE.Texture>, key: string): THREE.Texture | undefined {
  const tex = cache.get(key);
  if (tex) {
    // LRU touch
    cache.delete(key);
    cache.set(key, tex);
  }
  return tex;
}

function setCachedFaceTex(
  cache: Map<string, THREE.Texture>,
  key: string,
  tex: THREE.Texture
): THREE.Texture {
  cache.set(key, tex);
  if (cache.size > MAX_FACE_TEX_CACHE) {
    for (const [oldKey, oldTex] of cache.entries()) {
      if (cache.size <= MAX_FACE_TEX_CACHE) break;
      if ((FACE_TEX_REFCOUNTS.get(oldTex) ?? 0) <= 0) {
        cache.delete(oldKey);
        FACE_TEX_REFCOUNTS.delete(oldTex);
        oldTex.dispose();
      }
    }
  }
  return tex;
}

type AnimeFaceArchetype =
  | 'goku_base'
  | 'goku_ssj'
  | 'goku_ssj3'
  | 'vegeta'
  | 'gohan'
  | 'naruto'
  | 'uchiha'
  | 'luffy'
  | 'zoro'
  | 'buu_fat'
  | 'buu_evil'
  | 'piccolo'
  | 'freezer'
  | 'saitama'
  | 'gojo'
  | 'ichigo'
  | 'tanjiro'
  | 'levi'
  | 'shonen';

function resolveAnimeFaceArchetype(
  charId: string,
  stageIndex: number,
  facialMark: ChibiFacialMark,
  eyeShape?: ChibiEyeShape
): AnimeFaceArchetype {
  const id = (charId || '').toLowerCase();
  if (id === 'goku') {
    if (facialMark === 'no_brow_ssj3') return 'goku_ssj3';
    return stageIndex > 0 ? 'goku_ssj' : 'goku_base';
  }
  if (id === 'vegeta') return 'vegeta';
  if (id === 'gohan' || id === 'trunks' || id === 'broly' || id === 'gogeta' || id === 'vegito') {
    return facialMark === 'no_brow_ssj3' ? 'goku_ssj3' : 'gohan';
  }
  if (id === 'naruto' || id === 'minato' || id === 'boruto') return 'naruto';
  if (
    id === 'sasuke' ||
    id === 'itachi' ||
    id === 'madara' ||
    id === 'obito' ||
    facialMark === 'sharingan' ||
    facialMark === 'sharingan_tears' ||
    facialMark === 'sasuke_rinnegan'
  ) {
    return 'uchiha';
  }
  if (id === 'luffy') return 'luffy';
  if (id === 'zoro') return 'zoro';
  if (id === 'buu') return stageIndex === 0 ? 'buu_fat' : 'buu_evil';
  if (id === 'piccolo') return 'piccolo';
  if (id === 'freezer' || id === 'frieza' || id === 'cell') return 'freezer';
  if (id === 'saitama' || facialMark === 'saitama_deadpan') return 'saitama';
  if (id === 'gojo' || facialMark === 'six_eyes') return 'gojo';
  if (id === 'ichigo') return 'ichigo';
  if (id === 'tanjiro') return 'tanjiro';
  if (id === 'levi') return 'levi';
  if (facialMark === 'no_brow_ssj3') return 'goku_ssj3';
  if (facialMark === 'majin_eyes') return eyeShape === 'demon' || eyeShape === 'fierce' ? 'buu_evil' : 'buu_fat';
  return 'shonen';
}

function getAnimeEyeCanvasTexture(
  archetype: AnimeFaceArchetype,
  eyeColor: string,
  eyeShape: ChibiEyeShape | undefined,
  side: -1 | 1,
  facialMark: ChibiFacialMark,
  expression: SemiChibiExpression
): THREE.Texture {
  const key = `c2d_eye_${archetype}_${eyeColor}_${eyeShape || 'def'}_${side}_${facialMark}_${expression}`;
  const cached = getCachedFaceTex(ANIME_EYE_TEX_CACHE, key);
  if (cached) return cached;

  const w = 256;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const empty = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat);
    empty.needsUpdate = true;
    return empty;
  }

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  // Normalize coordinates so left eye (side === -1) faces right (+X = nose/inner corner), mirrored for right eye
  if (side === 1) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const ink = '#0B0F1A';
  const isSharingan = facialMark === 'sharingan' || facialMark === 'sharingan_tears' || facialMark === 'sasuke_rinnegan';
  const isRinnegan = facialMark === 'rinnegan' || (facialMark === 'sasuke_rinnegan' && side === 1);
  const isSage = facialMark === 'sage_eyes';
  const isKurama = facialMark === 'kurama_whiskers';
  const isByakugan = facialMark === 'byakugan';
  const isSixEyes = facialMark === 'six_eyes' || archetype === 'gojo';
  const isPower = facialMark === 'power_eyes';

  // ---- KO / DEFEATED: bold anime "X X" eyes! ----
  if (expression === 'ko') {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(54, 50);
    ctx.lineTo(198, 146);
    ctx.moveTo(198, 50);
    ctx.lineTo(54, 146);
    ctx.stroke();

    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, 58);
    ctx.lineTo(188, 138);
    ctx.stroke();
    ctx.restore();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return setCachedFaceTex(ANIME_EYE_TEX_CACHE, key, tex);
  }

  // ---- HURT / IMPACT WINCE: iconic anime "> <" squeezed shut pain eyes! ----
  if (expression === 'hurt') {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(46, 44);
    ctx.quadraticCurveTo(132, 92, 206, 98);
    ctx.quadraticCurveTo(132, 108, 48, 152);
    ctx.stroke();

    // Crisp subtle white strain highlight along lower crease
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, 156);
    ctx.quadraticCurveTo(130, 126, 186, 118);
    ctx.stroke();
    ctx.restore();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return setCachedFaceTex(ANIME_EYE_TEX_CACHE, key, tex);
  }

  // ---- ZORO CLOSED VERTICAL-SCARRED LEFT EYE (character's left = viewer's right = side 1) ----
  if (archetype === 'zoro' && side === 1) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(34, 100);
    ctx.quadraticCurveTo(128, 112, 218, 92);
    ctx.stroke();
    // Vertical scar across eyelid
    ctx.strokeStyle = '#9A3412';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(118, 14);
    ctx.lineTo(136, 178);
    ctx.stroke();
    ctx.restore();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return setCachedFaceTex(ANIME_EYE_TEX_CACHE, key, tex);
  }

  // ---- FAT MAJIN BUU: iconic happy/sleepy curved closed slit eyes ----
  if (archetype === 'buu_fat' && expression !== 'attack' && expression !== 'special' && expression !== 'charging') {
    ctx.strokeStyle = '#1C0D26';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(38, 112);
    ctx.quadraticCurveTo(128, 70, 216, 116);
    ctx.stroke();
    ctx.restore();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return setCachedFaceTex(ANIME_EYE_TEX_CACHE, key, tex);
  }

  // ---- SAITAMA DEADPAN: iconic minimalist oval blank eyes on idle ----
  if (archetype === 'saitama' && expression === 'idle') {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.ellipse(128, 98, 78, 42, 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(132, 98, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return setCachedFaceTex(ANIME_EYE_TEX_CACHE, key, tex);
  }

  // Resolve iconic per-character iris hex
  let irisHex = eyeColor || '#1E293B';
  if (isRinnegan) irisHex = '#A78BFA';
  else if (isSharingan) irisHex = '#DC2626';
  else if (isByakugan) irisHex = '#E2E8F0';
  else if (isSixEyes) irisHex = '#38BDF8';
  else if (isSage) irisHex = '#FACC15';
  else if (isKurama && (expression === 'charging' || expression === 'attack' || expression === 'special')) irisHex = '#EF4444';
  else if (archetype === 'naruto') irisHex = '#2563EB';
  else if (archetype === 'goku_ssj' || archetype === 'goku_ssj3') {
    const low = (eyeColor || '').toLowerCase();
    irisHex = low.includes('ef44') || low.includes('dc26') ? eyeColor : low.includes('38bd') || low.includes('06b6') ? eyeColor : low.includes('cbd') || low.includes('e2e8') ? eyeColor : '#0D9488';
  } else if (archetype === 'goku_base') irisHex = '#111827';
  else if (archetype === 'luffy') irisHex = '#0F172A';
  else if (archetype === 'buu_evil') irisHex = '#DC2626';
  else if (archetype === 'freezer') irisHex = '#B91C1C';
  else if (archetype === 'ichigo') irisHex = '#B45309';
  else if (archetype === 'tanjiro') irisHex = '#991B1B';
  else if (archetype === 'levi') irisHex = '#64748B';
  else if (isPower) irisHex = '#F59E0B';

  const isEvilSclera = archetype === 'buu_evil' || facialMark === 'cyborg_eyes';
  const isDbz =
    archetype === 'goku_ssj' ||
    archetype === 'goku_ssj3' ||
    archetype === 'vegeta' ||
    archetype === 'gohan' ||
    archetype === 'piccolo' ||
    archetype === 'freezer';
  const isSpecial = expression === 'special';
  const isIntense = expression === 'charging' || expression === 'attack' || isSpecial;

  // ---- Build Authentic Per-Anime Eye Contour Path ----
  ctx.beginPath();
  if (archetype === 'luffy') {
    // Wide cheerful round One Piece eye (slightly flattened top when fierce/attacking)
    const topY = isIntense ? 48 : 26;
    const botY = isIntense ? 156 : 166;
    ctx.moveTo(32, 98);
    ctx.bezierCurveTo(34, topY - 12, 224, topY - 12, 226, 98);
    ctx.bezierCurveTo(224, botY + 12, 34, botY + 12, 32, 98);
  } else if (isDbz || archetype === 'saitama') {
    // Classic sharp angular Toriyama trapezoidal DBZ eye!
    const topOuterY = archetype === 'vegeta' || archetype === 'freezer' ? 42 : archetype === 'goku_ssj3' ? 46 : 48;
    const topInnerY = archetype === 'goku_ssj3' || archetype === 'vegeta' || isIntense ? 82 : 68;
    const botOuterY = archetype === 'vegeta' || archetype === 'piccolo' ? 142 : 148;
    const botInnerY = isIntense ? 144 : 152;
    ctx.moveTo(28, topOuterY + 18);
    ctx.lineTo(54, topOuterY);
    ctx.lineTo(228, topInnerY);
    ctx.lineTo(212, botInnerY);
    ctx.lineTo(48, botOuterY);
  } else if (archetype === 'goku_base') {
    // Classic Base Goku rounded-top flat-bottom heroic open eye
    ctx.moveTo(28, 86);
    ctx.quadraticCurveTo(106, 20, 224, isIntense ? 72 : 58);
    ctx.lineTo(214, 152);
    ctx.lineTo(44, 146);
  } else if (archetype === 'naruto') {
    // Bold energetic Shōnen Naruto eye
    const topDip = isIntense ? 54 : 38;
    ctx.moveTo(22, 86);
    ctx.bezierCurveTo(56, topDip - 10, 174, topDip - 4, 228, isIntense ? 86 : 74);
    ctx.quadraticCurveTo(216, 152, 134, 156);
    ctx.quadraticCurveTo(52, 156, 32, 118);
  } else if (archetype === 'uchiha' || archetype === 'ichigo' || archetype === 'levi' || archetype === 'buu_evil' || archetype === 'zoro') {
    // Razor-narrow cool/fierce slanted eye
    const topLift = archetype === 'levi' ? 66 : archetype === 'buu_evil' ? 60 : 54;
    const topDrop = archetype === 'buu_evil' ? 98 : 88;
    ctx.moveTo(16, topLift + 16);
    ctx.lineTo(48, topLift);
    ctx.lineTo(234, topDrop);
    ctx.lineTo(206, archetype === 'levi' ? 140 : 144);
    ctx.lineTo(50, 138);
  } else if (archetype === 'tanjiro') {
    // Warm iconic Demon Slayer rounded-square eyes
    ctx.moveTo(32, 72);
    ctx.quadraticCurveTo(128, 22, 224, isIntense ? 76 : 64);
    ctx.lineTo(214, 152);
    ctx.quadraticCurveTo(128, 166, 42, 148);
  } else {
    // Crisp sharp shōnen eye (not generic round doll!)
    ctx.moveTo(24, 78);
    ctx.quadraticCurveTo(118, isIntense ? 36 : 26, 228, isIntense ? 82 : 68);
    ctx.lineTo(212, 148);
    ctx.quadraticCurveTo(128, 160, 44, 142);
  }
  ctx.closePath();

  // Fill sclera
  ctx.fillStyle = isEvilSclera ? '#110B18' : '#F8FAFC';
  ctx.fill();

  // Clip inside eye socket for crisp lid shadow, iris, pupil, Sharingan/Rinnegan/Sage details & specular glint
  ctx.save();
  ctx.clip();

  // Overhanging upper lid shadow (gives true anime depth & fierce SSJ3 intimidation!)
  const shadowGrad = ctx.createLinearGradient(0, 30, 0, archetype === 'goku_ssj3' ? 128 : 96);
  shadowGrad.addColorStop(0, archetype === 'goku_ssj3' ? 'rgba(15, 23, 42, 0.56)' : 'rgba(30, 41, 59, 0.28)');
  shadowGrad.addColorStop(1, 'rgba(30, 41, 59, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.fillRect(0, 0, w, 140);

  // Draw iris sized & styled to exact anime archetype!
  const irisX = expression === 'attack' ? 140 : 132;
  const irisY = archetype === 'goku_ssj3' ? 112 : archetype === 'levi' ? 106 : 102;
  const irisRx =
    archetype === 'luffy'
      ? 48
      : archetype === 'goku_ssj' || archetype === 'goku_ssj3' || archetype === 'vegeta' || archetype === 'piccolo' || archetype === 'freezer'
      ? 44
      : archetype === 'naruto' || archetype === 'tanjiro' || archetype === 'gojo'
      ? 56
      : archetype === 'buu_evil'
      ? 36
      : 48;
  const irisRy =
    archetype === 'luffy'
      ? 52
      : archetype === 'goku_ssj' || archetype === 'goku_ssj3' || archetype === 'vegeta' || archetype === 'piccolo' || archetype === 'freezer'
      ? 48
      : archetype === 'naruto' || archetype === 'tanjiro' || archetype === 'gojo'
      ? 62
      : archetype === 'buu_evil'
      ? 36
      : 54;

  const baseCol = new THREE.Color(irisHex);
  const darkCol = `#${baseCol.clone().multiplyScalar(0.35).getHexString()}`;
  const lightCol = `#${baseCol.clone().lerp(new THREE.Color('#E0F2FE'), isSixEyes ? 0.65 : 0.45).getHexString()}`;

  const ig = ctx.createLinearGradient(irisX, irisY - irisRy, irisX, irisY + irisRy);
  ig.addColorStop(0, darkCol);
  ig.addColorStop(0.55, irisHex);
  ig.addColorStop(1, lightCol);

  ctx.beginPath();
  ctx.ellipse(irisX, irisY, irisRx, irisRy, 0, 0, Math.PI * 2);
  ctx.fillStyle = ig;
  ctx.fill();
  ctx.lineWidth = isSixEyes || isSpecial ? 7 : 8;
  ctx.strokeStyle = isSixEyes ? '#E0F2FE' : isSpecial ? '#FEF08A' : ink;
  ctx.stroke();

  if (isSpecial) {
    // Luminous flaring inner aura ring on Special / Ultimate gaze!
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(irisX, irisY, irisRx * 0.78, irisRy * 0.78, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (isRinnegan) {
    ctx.strokeStyle = '#2E1065';
    ctx.lineWidth = 4;
    for (const rr of [0.28, 0.52, 0.76]) {
      ctx.beginPath();
      ctx.ellipse(irisX, irisY, irisRx * rr, irisRy * rr, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (isSharingan) {
    ctx.strokeStyle = '#1A0505';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(irisX, irisY, irisRx * 0.58, irisRy * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 3; k += 1) {
      const a = (k / 3) * Math.PI * 2 + 0.4;
      ctx.fillStyle = '#110404';
      ctx.beginPath();
      ctx.arc(irisX + Math.cos(a) * irisRx * 0.58, irisY + Math.sin(a) * irisRy * 0.58, 8.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isSixEyes) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(irisX, irisY, irisRx * 0.62, irisRy * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Pupil (tiny sharp fierce dot for DBZ/special, horizontal bar for Sage, vertical slit for Kurama/Freezer/Buu!)
  const pScale = isSpecial ? 0.62 : isIntense ? 0.78 : expression === 'victory' ? 1.06 : 1.0;
  ctx.fillStyle = '#090C14';
  if (isSage) {
    ctx.beginPath();
    ctx.roundRect(irisX - irisRx * 0.72, irisY - 9, irisRx * 1.44, 18, 6);
    ctx.fill();
  } else if (isKurama || archetype === 'freezer' || archetype === 'buu_evil') {
    ctx.beginPath();
    ctx.ellipse(irisX, irisY, 8 * pScale, irisRy * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (isPower) {
    ctx.fillRect(irisX - 7, irisY - irisRy * 0.58, 14, irisRy * 1.16);
    ctx.fillRect(irisX - irisRx * 0.58, irisY - 7, irisRx * 1.16, 14);
  } else if (!isByakugan && !isRinnegan) {
    const pR = (isDbz ? 11 : archetype === 'luffy' ? 22 : 18) * pScale;
    ctx.beginPath();
    ctx.ellipse(irisX, irisY + 2, pR, pR * (isDbz ? 1.18 : 1.1), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Authentic glowing lower iris arc highlight + crisp specular glint
  if (!isRinnegan && !isByakugan) {
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = isDbz ? 4.5 : 6;
    ctx.beginPath();
    ctx.arc(irisX, irisY + 4, irisRx * 0.66, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(irisX - irisRx * 0.34, irisY - irisRy * 0.34, isDbz ? 10 : 14, isDbz ? 8 : 12, -0.3, 0, Math.PI * 2);
    ctx.fill();
    if (!isDbz && archetype !== 'buu_evil' && archetype !== 'levi') {
      ctx.beginPath();
      ctx.arc(irisX + irisRx * 0.32, irisY + irisRy * 0.28, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore(); // end clip

  // ---- Crisp Ink Outer Eyelash Contour ----
  ctx.strokeStyle = isSixEyes ? '#F8FAFC' : ink;
  ctx.lineWidth = archetype === 'luffy' ? 11 : isDbz ? 17 : 15;
  ctx.beginPath();
  if (archetype === 'luffy') {
    const topY = isIntense ? 48 : 26;
    ctx.moveTo(32, 98);
    ctx.bezierCurveTo(34, topY - 12, 224, topY - 12, 226, 98);
  } else if (isDbz || archetype === 'saitama') {
    const topOuterY = archetype === 'vegeta' || archetype === 'freezer' ? 42 : archetype === 'goku_ssj3' ? 46 : 48;
    const topInnerY = archetype === 'goku_ssj3' || archetype === 'vegeta' || isIntense ? 82 : 68;
    ctx.moveTo(18, topOuterY + 18);
    ctx.lineTo(54, topOuterY - 2);
    ctx.lineTo(234, topInnerY);
  } else if (archetype === 'goku_base') {
    ctx.moveTo(22, 86);
    ctx.quadraticCurveTo(106, 18, 232, isIntense ? 72 : 58);
  } else if (archetype === 'naruto') {
    const topDip = isIntense ? 54 : 38;
    ctx.moveTo(10, 82);
    ctx.bezierCurveTo(54, topDip - 12, 174, topDip - 4, 234, isIntense ? 86 : 74);
  } else if (archetype === 'uchiha' || archetype === 'ichigo' || archetype === 'levi' || archetype === 'buu_evil' || archetype === 'zoro') {
    const topLift = archetype === 'levi' ? 66 : archetype === 'buu_evil' ? 60 : 54;
    const topDrop = archetype === 'buu_evil' ? 98 : 88;
    ctx.moveTo(8, topLift + 16);
    ctx.lineTo(48, topLift - 2);
    ctx.lineTo(240, topDrop);
  } else {
    ctx.moveTo(18, 76);
    ctx.quadraticCurveTo(118, isIntense ? 34 : 22, 234, isIntense ? 82 : 68);
  }
  ctx.stroke();

  // Subtle lower ink contour
  ctx.strokeStyle = isSixEyes ? '#CBD5E1' : ink;
  ctx.lineWidth = archetype === 'luffy' ? 8 : 6.5;
  ctx.beginPath();
  if (archetype === 'luffy') {
    ctx.moveTo(46, 134);
    ctx.quadraticCurveTo(128, 172, 212, 134);
  } else if (isDbz) {
    ctx.moveTo(48, 146);
    ctx.lineTo(212, isIntense ? 144 : 152);
  } else {
    ctx.moveTo(44, 142);
    ctx.quadraticCurveTo(128, 158, 214, 146);
  }
  ctx.stroke();

  // Freezer's iconic purple lower cheek liner under eyes
  if (archetype === 'freezer') {
    ctx.strokeStyle = '#6B21A8';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(44, 158);
    ctx.lineTo(212, 162);
    ctx.stroke();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return setCachedFaceTex(ANIME_EYE_TEX_CACHE, key, tex);
}

function getAnimeMouthCanvasTexture(
  archetype: AnimeFaceArchetype,
  expression: SemiChibiExpression,
  facialMark: ChibiFacialMark
): THREE.Texture {
  const key = `c2d_mouth_${archetype}_${expression}_${facialMark}`;
  const cached = getCachedFaceTex(ANIME_MOUTH_TEX_CACHE, key);
  if (cached) return cached;

  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const empty = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat);
    empty.needsUpdate = true;
    return empty;
  }

  ctx.clearRect(0, 0, w, h);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const ink = '#1A0B0E';

  if (expression === 'ko') {
    // Dizzy wavy defeated anime mouth
    ctx.beginPath();
    ctx.moveTo(46, 68);
    ctx.bezierCurveTo(78, 36, 108, 96, 134, 62);
    ctx.bezierCurveTo(158, 34, 186, 94, 212, 62);
    ctx.lineWidth = 11;
    ctx.strokeStyle = ink;
    ctx.stroke();
  } else if (expression === 'hurt') {
    // Authentic clenched gritted teeth grimace!
    ctx.beginPath();
    ctx.moveTo(34, 64);
    ctx.quadraticCurveTo(128, 30, 222, 64);
    ctx.quadraticCurveTo(128, 98, 34, 64);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = ink;
    ctx.stroke();

    // Horizontal teeth seam + crisp vertical tooth dividers
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(44, 64);
    ctx.lineTo(212, 64);
    for (let tx = 76; tx <= 180; tx += 26) {
      ctx.moveTo(tx, 46);
      ctx.lineTo(tx, 82);
    }
    ctx.stroke();
  } else if (expression === 'charging' || expression === 'attack' || expression === 'special') {
    // Epic wide roaring anime shout / Kamehameha battle-cry mouth!
    const isSpecial = expression === 'special';
    const isAttack = expression === 'attack';
    ctx.beginPath();
    if (isSpecial) {
      ctx.moveTo(22, 34);
      ctx.quadraticCurveTo(128, 12, 234, 34);
      ctx.bezierCurveTo(226, 122, 30, 122, 22, 34);
    } else if (isAttack) {
      ctx.moveTo(30, 44);
      ctx.quadraticCurveTo(128, 28, 226, 40);
      ctx.bezierCurveTo(216, 114, 42, 118, 30, 44);
    } else {
      ctx.moveTo(52, 42);
      ctx.quadraticCurveTo(128, 30, 204, 42);
      ctx.bezierCurveTo(210, 96, 46, 96, 52, 42);
    }
    ctx.closePath();
    ctx.fillStyle = '#5B0E1D';
    ctx.fill();

    ctx.save();
    ctx.clip();
    // Upper teeth bar
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(20, 18, 216, isSpecial ? 28 : 24);
    // Lower teeth bar on roaring charge / special
    if (!isAttack) {
      ctx.fillRect(42, isSpecial ? 92 : 76, 172, 22);
    }
    // Pink tongue
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(128, isSpecial ? 98 : 90, isSpecial ? 62 : 50, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Sharp fangs for Naruto / Luffy / Kid Buu / Ichigo or Special roar
    if (isSpecial || archetype === 'buu_evil' || archetype === 'naruto' || archetype === 'ichigo') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(58, 40);
      ctx.lineTo(70, 62);
      ctx.lineTo(82, 40);
      ctx.moveTo(174, 40);
      ctx.lineTo(186, 62);
      ctx.lineTo(198, 40);
      ctx.fill();
    }
    ctx.restore();

    ctx.lineWidth = isSpecial ? 11 : 10;
    ctx.strokeStyle = ink;
    ctx.stroke();
  } else if (expression === 'victory') {
    if (archetype === 'naruto' || archetype === 'luffy' || archetype === 'buu_fat' || archetype === 'buu_evil') {
      // Triumphant open anime grin showing teeth!
      ctx.beginPath();
      ctx.moveTo(42, 48);
      ctx.quadraticCurveTo(128, 38, 214, 42);
      ctx.quadraticCurveTo(200, 96, 128, 96);
      ctx.quadraticCurveTo(56, 96, 42, 48);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 9;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(60, 68);
      ctx.lineTo(196, 66);
      ctx.stroke();
    } else {
      // Sharp proud Saiyan / Uchiha victorious smirk
      ctx.strokeStyle = ink;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(64, 70);
      ctx.quadraticCurveTo(138, 82, 200, 44);
      ctx.stroke();
    }
  } else {
    // Signature resting 'idle' anime mouth per character!
    if (archetype === 'luffy' || archetype === 'buu_fat') {
      // Big joyful wide grin
      ctx.beginPath();
      ctx.moveTo(42, 46);
      ctx.quadraticCurveTo(128, 52, 214, 46);
      ctx.quadraticCurveTo(198, 102, 128, 102);
      ctx.quadraticCurveTo(58, 102, 42, 46);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 9;
      ctx.strokeStyle = ink;
      ctx.stroke();
    } else if (archetype === 'buu_evil') {
      // Maniacal sharp-toothed curved evil grin
      ctx.beginPath();
      ctx.moveTo(32, 52);
      ctx.quadraticCurveTo(128, 34, 224, 52);
      ctx.quadraticCurveTo(196, 98, 128, 96);
      ctx.quadraticCurveTo(60, 98, 32, 52);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 9;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let tx = 66; tx <= 190; tx += 24) {
        ctx.moveTo(tx, 46);
        ctx.lineTo(tx, 90);
      }
      ctx.stroke();
    } else if (archetype === 'naruto') {
      // Bright energetic upward Naruto grin
      ctx.strokeStyle = ink;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(58, 56);
      ctx.quadraticCurveTo(128, 92, 198, 52);
      ctx.stroke();
    } else if (archetype === 'vegeta' || archetype === 'zoro' || archetype === 'freezer') {
      // Cocky confident diagonal smirk
      ctx.strokeStyle = ink;
      ctx.lineWidth = 9.5;
      ctx.beginPath();
      ctx.moveTo(74, 70);
      ctx.quadraticCurveTo(136, 72, 192, 48);
      ctx.stroke();
    } else if (archetype === 'goku_ssj3' || archetype === 'goku_ssj' || archetype === 'piccolo' || archetype === 'ichigo') {
      // Serious stern determined battle line (slight downward crease on SSJ3!)
      ctx.strokeStyle = ink;
      ctx.lineWidth = 10;
      ctx.beginPath();
      if (archetype === 'goku_ssj3') {
        ctx.moveTo(78, 72);
        ctx.quadraticCurveTo(128, 56, 178, 72);
      } else {
        ctx.moveTo(74, 64);
        ctx.quadraticCurveTo(128, 60, 182, 64);
      }
      ctx.stroke();
    } else if (archetype === 'saitama' || archetype === 'levi' || archetype === 'uchiha') {
      // Calm stoic flat line
      ctx.strokeStyle = ink;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(86, 66);
      ctx.lineTo(170, 66);
      ctx.stroke();
    } else {
      // Clean heroic slight smile (Goku Base, Gohan, Tanjiro, etc.)
      ctx.strokeStyle = ink;
      ctx.lineWidth = 9.5;
      ctx.beginPath();
      ctx.moveTo(72, 60);
      ctx.quadraticCurveTo(128, 78, 184, 58);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return setCachedFaceTex(ANIME_MOUTH_TEX_CACHE, key, tex);
}

function createCurvedEyePlaneGeo(width: number, height: number, curveZ = 0.018): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 6, 4);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const hw = width * 0.5;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const nx = x / Math.max(0.001, hw);
    pos.setZ(i, (1 - nx * nx) * curveZ);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildExpressiveFace(
  eyeShape: ChibiEyeShape | undefined,
  eyeColor: string,
  skinColor: string,
  facialMark: ChibiFacialMark,
  trackFlash: { mats: SemiChibiFlashMat[]; colors: THREE.Color[]; intensities: number[] },
  charId: string,
  stageIndex: number,
  hairColor: string
): SemiChibiRig3D['expressionNodes'] & { faceRoot: THREE.Group } {
  const faceRoot = new THREE.Group();
  const eyeGroup = new THREE.Group();
  faceRoot.add(eyeGroup);

  const archetype = resolveAnimeFaceArchetype(charId, stageIndex, facialMark, eyeShape);
  const isCuteChar =
    charId === 'sakura' ||
    charId === 'hinata' ||
    charId === 'nezuko' ||
    charId === 'mitsuri' ||
    charId === 'chopper' ||
    charId === 'anya';

  // Authentic brow color: matches golden hair on SSJ/Naruto (darker gold ink tone for clarity), dark ink on dark hair
  const lowerHair = (hairColor || '').toLowerCase();
  const isBlondHair =
    archetype === 'goku_ssj' ||
    archetype === 'naruto' ||
    lowerHair.includes('facc') ||
    lowerHair.includes('fde0') ||
    lowerHair.includes('fbbf') ||
    lowerHair.includes('eab3') ||
    lowerHair.includes('f59e');
  const browColor = isBlondHair
    ? '#B45309'
    : lowerHair.includes('38bd') || lowerHair.includes('06b6')
    ? '#0284C7'
    : lowerHair.includes('dc26') || lowerHair.includes('ef44')
    ? '#991B1B'
    : '#111827';
  const browMat = makeToonMat(browColor, { steps: 3 });
  const teethMat = makeToonMat('#F8FAFC', { steps: 3 });
  const mark = (mesh: THREE.Object3D) => {
    mesh.userData.isAnimeFaceDetail = true;
    faceRoot.add(mesh);
  };

  // Pre-build cached Canvas2D eye & mouth textures for ALL 7 dynamic combat expressions!
  const expressions: SemiChibiExpression[] = [
    'idle',
    'charging',
    'attack',
    'special',
    'hurt',
    'ko',
    'victory',
  ];
  const eyeTextures = {} as Record<SemiChibiExpression, [THREE.Texture, THREE.Texture]>;
  const mouthTextures = {} as Record<SemiChibiExpression, THREE.Texture>;
  const usedFaceTexSet = new Set<THREE.Texture>();
  for (const expr of expressions) {
    const lTex = getAnimeEyeCanvasTexture(archetype, eyeColor, eyeShape, -1, facialMark, expr);
    const rTex = getAnimeEyeCanvasTexture(archetype, eyeColor, eyeShape, 1, facialMark, expr);
    const mTex = getAnimeMouthCanvasTexture(archetype, expr, facialMark);
    eyeTextures[expr] = [lTex, rTex];
    mouthTextures[expr] = mTex;
    usedFaceTexSet.add(lTex);
    usedFaceTexSet.add(rTex);
    usedFaceTexSet.add(mTex);
  }
  const usedFaceTextures = Array.from(usedFaceTexSet);
  for (const t of usedFaceTextures) {
    FACE_TEX_REFCOUNTS.set(t, (FACE_TEX_REFCOUNTS.get(t) ?? 0) + 1);
  }
  faceRoot.userData.__faceTextures = usedFaceTextures;

  const eyeW = archetype === 'luffy' ? 0.144 : archetype === 'goku_ssj3' || archetype === 'vegeta' ? 0.15 : 0.148;
  const eyeH = archetype === 'luffy' ? 0.128 : archetype === 'naruto' || archetype === 'tanjiro' ? 0.124 : archetype === 'levi' || archetype === 'uchiha' ? 0.104 : 0.114;
  const eyeY = archetype === 'goku_ssj3' ? -0.032 : -0.024;
  const eyeZ = 0.224;
  const eyeSpread = archetype === 'luffy' ? 0.092 : 0.096;
  const curvedEyeGeo = createCurvedEyePlaneGeo(eyeW, eyeH, 0.019);

  const leftEyeMat = new THREE.MeshBasicMaterial({
    map: eyeTextures.idle[0],
    transparent: true,
    alphaTest: 0.08,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const rightEyeMat = new THREE.MeshBasicMaterial({
    map: eyeTextures.idle[1],
    transparent: true,
    alphaTest: 0.08,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const leftEyePlane = new THREE.Mesh(curvedEyeGeo, leftEyeMat);
  leftEyePlane.position.set(-eyeSpread, eyeY, eyeZ);
  leftEyePlane.rotation.set(0.03, -0.22, 0);
  leftEyePlane.userData.isAnimeFaceDetail = true;
  eyeGroup.add(leftEyePlane);

  const rightEyePlane = new THREE.Mesh(curvedEyeGeo, rightEyeMat);
  rightEyePlane.position.set(eyeSpread, eyeY, eyeZ);
  rightEyePlane.rotation.set(0.03, 0.22, 0);
  rightEyePlane.userData.isAnimeFaceDetail = true;
  eyeGroup.add(rightEyePlane);

  // ONLY show rosy cheek blush on genuinely cute characters (NEVER on Goku SSJ3, Vegeta, Naruto, Sasuke, Piccolo!)
  if (isCuteChar) {
    for (const side of [-1, 1] as const) {
      const blush = new THREE.Mesh(
        createSculptedOrbGeo(0.034, 0.016, 0.008, 10, 6),
        new THREE.MeshBasicMaterial({
          color: '#FB7185',
          transparent: true,
          opacity: 0.3,
          depthWrite: false,
        })
      );
      blush.position.set(side * (eyeSpread + 0.036), eyeY - eyeH * 0.56, eyeZ - 0.008);
      blush.rotation.y = side * 0.34;
      blush.userData.isAnimeFaceDetail = true;
      faceRoot.add(blush);
    }
  }

  // Luffy's iconic curved stitched scar beneath his left eye
  if (archetype === 'luffy') {
    const scarMat = makeToonMat('#7F1D1D', { steps: 3 });
    const lScar = new THREE.Mesh(createSculptedSlabGeo(0.072, 0.009, 0.006, 0.001, 0.002), scarMat);
    lScar.position.set(eyeSpread + 0.01, eyeY - eyeH * 0.58, eyeZ + 0.005);
    lScar.rotation.set(0, 0.22, 0.16);
    mark(lScar);
    for (const sx of [-0.014, 0.014]) {
      const st = new THREE.Mesh(createSculptedSlabGeo(0.007, 0.022, 0.006, 0.001, 0.002), scarMat);
      st.position.set(eyeSpread + 0.01 + sx, eyeY - eyeH * 0.58, eyeZ + 0.006);
      st.rotation.set(0, 0.22, 0.16);
      mark(st);
    }
  }

  // Nose (Usopp long nose, Chopper blue nose, or clean subtle anime nose ridge)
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
    longNose.position.set(0, -0.072, 0.228);
    mark(longNose);
  } else if (facialMark === 'chopper_nose') {
    const cNose = new THREE.Mesh(
      createSculptedOrbGeo(0.032, 0.024, 0.028, 10, 6),
      makeToonMat('#2563EB', { steps: 3, trackFlash })
    );
    cNose.position.set(0, -0.068, 0.236);
    mark(cNose);
  } else if (archetype !== 'buu_fat' && archetype !== 'buu_evil') {
    const nose = new THREE.Mesh(
      createSculptedSpireGeo(0.012, 0.011, 0.024, 4, 0.006),
      makeToonMat(shadeColor(skinColor, -0.14), { steps: 3, trackFlash })
    );
    nose.rotation.x = Math.PI * 0.38;
    nose.position.set(0, -0.074, 0.232);
    mark(nose);
  }

  // Eyebrows (hidden on SSJ3 & Buu Fat, matched to anime color/thickness on everyone else!)
  const hideBrows =
    archetype === 'goku_ssj3' ||
    archetype === 'buu_fat' ||
    facialMark === 'no_brow_ssj3';
  const browH =
    facialMark === 'bushy_brows'
      ? 0.038
      : facialMark === 'rengoku_brows'
      ? 0.03
      : archetype === 'goku_ssj' || archetype === 'goku_base' || archetype === 'naruto' || archetype === 'vegeta'
      ? 0.02
      : 0.016;
  const browW = facialMark === 'bushy_brows' ? 0.128 : 0.118;
  const browBaseY = archetype === 'goku_ssj' || archetype === 'vegeta' || archetype === 'piccolo' ? 0.034 : 0.044;
  const browBaseRotZ =
    archetype === 'vegeta' || archetype === 'goku_ssj' || archetype === 'uchiha' || archetype === 'piccolo' || archetype === 'freezer' || archetype === 'buu_evil'
      ? 0.28
      : archetype === 'luffy'
      ? 0.08
      : 0.18;

  const leftBrow = new THREE.Mesh(
    createSculptedSlabGeo(browW, browH, 0.014, 0.002, 0.004),
    browMat
  );
  leftBrow.position.set(-eyeSpread, browBaseY, 0.226);
  leftBrow.rotation.set(0, -0.2, -browBaseRotZ);
  leftBrow.visible = !hideBrows;
  mark(leftBrow);

  const rightBrow = new THREE.Mesh(
    createSculptedSlabGeo(browW, browH, 0.014, 0.002, 0.004),
    browMat
  );
  rightBrow.position.set(eyeSpread, browBaseY, 0.226);
  rightBrow.rotation.set(0, 0.2, browBaseRotZ);
  rightBrow.visible = !hideBrows;
  mark(rightBrow);

  if (archetype === 'goku_ssj3' || facialMark === 'no_brow_ssj3') {
    // Unmistakable sculpted V-angled heavy overhanging SSJ3 brow ridge + deep under-brow shadow
    const shadowMat = makeToonMat(shadeColor(skinColor, -0.24), { steps: 3, trackFlash });
    const ridgeMat = makeToonMat(shadeColor(skinColor, -0.05), { steps: 3, trackFlash });
    for (const s of [-1, 1] as const) {
      const rHalf = new THREE.Mesh(createSculptedSlabGeo(0.14, 0.034, 0.038, 0.006, 0.008), ridgeMat);
      rHalf.position.set(s * 0.072, 0.034, 0.224);
      rHalf.rotation.set(0.08, s * 0.2, s * 0.26);
      mark(rHalf);
      const rShadow = new THREE.Mesh(createSculptedSlabGeo(0.128, 0.014, 0.012, 0.002, 0.002), shadowMat);
      rShadow.position.set(s * 0.078, 0.018, 0.229);
      rShadow.rotation.set(0, s * 0.2, s * 0.26);
      mark(rShadow);
    }
  }

  // Crisp Curved Canvas2D Mouth Mesh swapped dynamically on every expression!
  const mouthMat = new THREE.MeshBasicMaterial({
    map: mouthTextures.idle,
    transparent: true,
    alphaTest: 0.08,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mouthGeo = createCurvedEyePlaneGeo(0.17, 0.092, 0.015);
  const mouthMesh = new THREE.Mesh(mouthGeo, mouthMat);
  mouthMesh.position.set(0, -0.145, 0.218);
  mouthMesh.userData.isAnimeFaceDetail = true;
  faceRoot.add(mouthMesh);

  // Expressive anime temple sweat / strain drop (shown when taking hit or charging intense Ki!)
  const sweatDrop = new THREE.Mesh(
    createSculptedSpireGeo(0.018, 0.01, 0.056, 8, 0.004),
    new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.92, depthWrite: false })
  );
  sweatDrop.position.set(0.218, 0.088, 0.145);
  sweatDrop.rotation.set(0.15, 0.45, -0.22);
  sweatDrop.visible = false;
  sweatDrop.userData.isAnimeFaceDetail = true;
  faceRoot.add(sweatDrop);

  // Iconic Anime Facial Marks, Scars, Tattoos & Beards
  if (facialMark === 'whiskers' || facialMark === 'kurama_whiskers' || archetype === 'naruto') {
    const wMat = makeToonMat('#2D1B12', { steps: 3 });
    for (const s of [-1, 1] as const) {
      for (let k = -1; k <= 1; k += 1) {
        const line = new THREE.Mesh(createSculptedSlabGeo(0.072, 0.013, 0.006, 0.001, 0.002), wMat);
        line.position.set(s * 0.146, -0.09 + k * 0.028, 0.209);
        line.rotation.y = s * 0.44;
        line.rotation.z = s * k * 0.16;
        mark(line);
      }
    }
  } else if (facialMark === 'majin_m') {
    // Bold dark 'M' forehead emblem for Majin Vegeta
    const mMat = makeToonMat('#111827', { steps: 3 });
    for (const s of [-1, 1] as const) {
      const leg = new THREE.Mesh(createSculptedSlabGeo(0.014, 0.068, 0.008, 0.001, 0.002), mMat);
      leg.position.set(s * 0.036, 0.105, 0.228);
      leg.rotation.z = -s * 0.16;
      mark(leg);
      const mid = new THREE.Mesh(createSculptedSlabGeo(0.014, 0.056, 0.008, 0.001, 0.002), mMat);
      mid.position.set(s * 0.014, 0.098, 0.23);
      mid.rotation.z = s * 0.48;
      mark(mid);
    }
  } else if (facialMark === 'shaolin_dots') {
    // Krilin's 6 forehead incense dots
    const dotMat = makeToonMat('#92400E', { steps: 3 });
    for (let r = 0; r < 2; r += 1) {
      for (let c = -1; c <= 1; c += 1) {
        const dot = new THREE.Mesh(createSculptedOrbGeo(0.011, 0.011, 0.006, 6, 4), dotMat);
        dot.position.set(c * 0.038, 0.11 + r * 0.034, 0.226 - Math.abs(c) * 0.004);
        mark(dot);
      }
    }
  } else if (facialMark === 'third_eye') {
    // Tenshinhan's vertical crimson third eye
    const sclera = new THREE.Mesh(createSculptedOrbGeo(0.02, 0.038, 0.008, 8, 6), teethMat);
    sclera.position.set(0, 0.105, 0.23);
    mark(sclera);
    const pupil = new THREE.Mesh(createSculptedOrbGeo(0.01, 0.018, 0.01, 8, 6), makeToonMat('#991B1B', { steps: 3 }));
    pupil.position.set(0, 0.105, 0.234);
    mark(pupil);
  } else if (facialMark === 'byakugo_diamond') {
    const diamond = new THREE.Mesh(
      createSculptedSlabGeo(0.032, 0.032, 0.008, 0.001, 0.002),
      makeToonMat('#7C3AED', { steps: 3, emissive: '#6D28D9', emissiveIntensity: 0.25 })
    );
    diamond.position.set(0, 0.1, 0.23);
    diamond.rotation.z = Math.PI * 0.25;
    mark(diamond);
  } else if (facialMark === 'gaara_kanji') {
    const kMat = makeToonMat('#B91C1C', { steps: 3 });
    const kMark = new THREE.Mesh(createSculptedSlabGeo(0.056, 0.048, 0.008, 0.001, 0.002), kMat);
    kMark.position.set(-0.088, 0.115, 0.214);
    kMark.rotation.y = -0.25;
    mark(kMark);
    // Iconic dark under-eye rings
    for (const s of [-1, 1] as const) {
      const ring = new THREE.Mesh(createSculptedSlabGeo(0.118, 0.016, 0.006, 0.001, 0.002), browMat);
      ring.position.set(s * eyeSpread, -0.068, 0.215);
      ring.rotation.y = s * 0.22;
      mark(ring);
    }
  } else if (facialMark === 'tanjiro_mark') {
    const scarMat = makeToonMat('#B91C1C', { steps: 3 });
    for (let i = 0; i < 3; i += 1) {
      const flame = new THREE.Mesh(createSculptedSlabGeo(0.024, 0.052, 0.008, 0.001, 0.002), scarMat);
      flame.position.set(-0.105 + i * 0.022, 0.11 + (i % 2) * 0.012, 0.215);
      flame.rotation.z = -0.35 + i * 0.25;
      mark(flame);
    }
  } else if (facialMark === 'todoroki_burn') {
    const burn = new THREE.Mesh(
      createSculptedOrbGeo(0.072, 0.066, 0.014, 10, 6),
      makeToonMat('#DC2626', { steps: 3, transparent: true, opacity: 0.86 })
    );
    burn.position.set(0.1, -0.008, 0.212);
    burn.rotation.y = 0.26;
    mark(burn);
  } else if (facialMark === 'sukuna') {
    const sMat = makeToonMat('#111827', { steps: 3 });
    for (const s of [-1, 1] as const) {
      const cheek = new THREE.Mesh(createSculptedSlabGeo(0.075, 0.016, 0.006, 0.001, 0.002), sMat);
      cheek.position.set(s * 0.125, -0.078, 0.21);
      cheek.rotation.y = s * 0.36;
      cheek.rotation.z = s * -0.18;
      mark(cheek);
      const slit = new THREE.Mesh(createSculptedSlabGeo(0.088, 0.012, 0.006, 0.001, 0.002), sMat);
      slit.position.set(s * eyeSpread, -0.068, 0.215);
      mark(slit);
      const browBand = new THREE.Mesh(createSculptedSlabGeo(0.085, 0.012, 0.006, 0.001, 0.002), sMat);
      browBand.position.set(s * 0.07, 0.105, 0.22);
      browBand.rotation.z = -s * 0.35;
      mark(browBand);
    }
    const noseBand = new THREE.Mesh(createSculptedSlabGeo(0.16, 0.014, 0.006, 0.001, 0.002), sMat);
    noseBand.position.set(0, -0.062, 0.226);
    mark(noseBand);
  } else if (facialMark === 'freezer_face') {
    const pMat = makeToonMat('#6B21A8', { steps: 3 });
    for (const s of [-1, 1] as const) {
      const line = new THREE.Mesh(createSculptedSlabGeo(0.012, 0.11, 0.006, 0.001, 0.002), pMat);
      line.position.set(s * 0.102, -0.095, 0.212);
      line.rotation.z = s * 0.16;
      mark(line);
    }
  } else if (facialMark === 'cell_face') {
    const pMat = makeToonMat('#312E81', { steps: 3 });
    for (const s of [-1, 1] as const) {
      const line = new THREE.Mesh(createSculptedSlabGeo(0.018, 0.135, 0.008, 0.001, 0.002), pMat);
      line.position.set(s * 0.125, -0.092, 0.205);
      line.rotation.z = -s * 0.18;
      mark(line);
    }
    const chin = new THREE.Mesh(createSculptedSlabGeo(0.14, 0.036, 0.038, 0.004, 0.006), makeToonMat('#1E293B', { steps: 3 }));
    chin.position.set(0, -0.205, 0.17);
    mark(chin);
  } else if (facialMark === 'bamboo') {
    // Nezuko's green bamboo muzzle + red ribbon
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
    bamboo.position.set(0, -0.135, 0.232);
    mark(bamboo);
    const strap = new THREE.Mesh(createSculptedRingGeo(0.256, 0.012, 18, 0.8), makeToonMat('#DC2626', { steps: 3 }));
    strap.position.set(0, -0.135, 0);
    mark(strap);
  } else if (facialMark === 'beard_white' || facialMark === 'mustache_beard' || facialMark === 'beard_flame') {
    const bCol = facialMark === 'beard_flame' ? '#EA580C' : '#F8FAFC';
    const bMat = makeToonMat(bCol, { steps: 3, trackFlash });
    for (const s of [-1, 1] as const) {
      const must = new THREE.Mesh(createSculptedSpireGeo(0.036, 0.025, 0.15, 5, 0.03), bMat);
      must.position.set(s * 0.022, -0.125, 0.23);
      must.rotation.set(0.18, 0, -s * 1.42);
      mark(must);
    }
    if (facialMark !== 'mustache_beard') {
      const beard = new THREE.Mesh(createSculptedSpireGeo(0.088, 0.06, 0.19, 6, 0.02), bMat);
      beard.position.set(0, -0.175, 0.195);
      beard.rotation.x = Math.PI - 0.15;
      mark(beard);
    }
  } else if (facialMark === 'jester_paint') {
    const star = new THREE.Mesh(createSculptedOrbGeo(0.022, 0.022, 0.008, 5, 4), makeToonMat('#EC4899', { steps: 3 }));
    star.position.set(0.125, -0.075, 0.21);
    mark(star);
    const tear = new THREE.Mesh(createSculptedOrbGeo(0.018, 0.028, 0.008, 6, 4), makeToonMat('#38BDF8', { steps: 3 }));
    tear.position.set(-0.125, -0.075, 0.21);
    mark(tear);
  } else if (facialMark === 'tengen_tattoo') {
    const tat = new THREE.Mesh(createSculptedOrbGeo(0.036, 0.036, 0.008, 6, 4), makeToonMat('#DC2626', { steps: 3 }));
    tat.position.set(-0.105, -0.015, 0.216);
    mark(tat);
  } else if (facialMark === 'freckles' || facialMark === 'mitsuri_moles') {
    const dMat = makeToonMat('#451A03', { steps: 3 });
    for (const s of [-1, 1] as const) {
      const dots = facialMark === 'mitsuri_moles' ? 1 : 3;
      for (let k = 0; k < dots; k += 1) {
        const dot = new THREE.Mesh(createSculptedOrbGeo(0.008, 0.008, 0.005, 5, 4), dMat);
        dot.position.set(s * (0.115 + k * 0.024), -0.078 - (k % 2) * 0.014, 0.212);
        mark(dot);
      }
    }
  } else if (facialMark === 'luffy_scar' || facialMark === 'scar' || facialMark === 'zoro_scar' || facialMark === 'shanks_scar' || facialMark === 'kakashi_scar' || facialMark === 'eye_scar' || facialMark === 'sanemi_scars') {
    const sMat = makeToonMat('#991B1B', { steps: 3 });
    if (facialMark === 'shanks_scar') {
      for (let k = -1; k <= 1; k += 1) {
        const scar = new THREE.Mesh(createSculptedSlabGeo(0.009, 0.095, 0.006, 0.001, 0.002), sMat);
        scar.position.set(-0.088 + k * 0.022, -0.015, 0.224);
        scar.rotation.z = 0.08;
        mark(scar);
      }
    } else if (facialMark === 'sanemi_scars') {
      const s1 = new THREE.Mesh(createSculptedSlabGeo(0.18, 0.012, 0.006, 0.001, 0.002), sMat);
      s1.position.set(0, -0.04, 0.226);
      s1.rotation.z = 0.35;
      mark(s1);
      const s2 = new THREE.Mesh(createSculptedSlabGeo(0.13, 0.011, 0.006, 0.001, 0.002), sMat);
      s2.position.set(0.05, -0.095, 0.222);
      s2.rotation.z = -0.25;
      mark(s2);
    } else {
      const scar = new THREE.Mesh(createSculptedSlabGeo(0.011, 0.072, 0.006, 0.001, 0.002), sMat);
      scar.position.set(facialMark === 'luffy_scar' ? -0.095 : 0.095, -0.04, 0.228);
      scar.rotation.z = 0.15;
      mark(scar);
    }
  } else if (facialMark === 'tear_lines' || facialMark === 'sharingan_tears' || facialMark === 'levi_eyes' || facialMark === 'hawks_mark') {
    const tCol = facialMark === 'tear_lines' ? '#DC2626' : '#1E293B';
    const tMat = makeToonMat(tCol, { steps: 3 });
    for (const s of [-1, 1] as const) {
      const line = new THREE.Mesh(createSculptedSlabGeo(0.011, 0.082, 0.006, 0.001, 0.002), tMat);
      line.position.set(s * 0.082, -0.085, 0.218);
      line.rotation.z = -s * 0.14;
      mark(line);
    }
  } else if (facialMark === 'shark_grin') {
    const grin = new THREE.Mesh(createSculptedSlabGeo(0.14, 0.026, 0.01, 0.002, 0.004), teethMat);
    grin.position.set(0, -0.145, 0.216);
    mark(grin);
  } else if (facialMark === 'skull_face') {
    const skull = new THREE.Mesh(createSculptedSlabGeo(0.16, 0.08, 0.012, 0.003, 0.005), teethMat);
    skull.position.set(0, -0.12, 0.216);
    mark(skull);
  }

  return {
    faceRoot,
    eyeGroup,
    leftEyeMat,
    rightEyeMat,
    mouthMat,
    mouthMesh,
    leftBrow,
    rightBrow,
    browBaseY,
    browBaseRotZ,
    hideBrows,
    sweatDrop,
    eyeTextures,
    mouthTextures,
    current: 'idle',
  };
}

export function resetSemiChibiExpression3D(rig: SemiChibiRig3D): void {
  applySemiChibiExpression3D(rig, 'idle');
  rig.headGroup.rotation.set(0, 0, 0);
  rig.kiChargeAura.position.set(0, 0, 0);
}

export function applySemiChibiExpression3D(
  rig: SemiChibiRig3D,
  expression: SemiChibiExpression
): void {
  if (rig.expressionNodes.current === expression) return;
  rig.expressionNodes.current = expression;
  const en = rig.expressionNodes;

  // Instant zero-allocation swap to crisp character-specific Canvas2D eye & mouth textures!
  const eyePair = en.eyeTextures[expression] || en.eyeTextures.idle;
  en.leftEyeMat.map = eyePair[0];
  en.leftEyeMat.needsUpdate = true;
  en.rightEyeMat.map = eyePair[1];
  en.rightEyeMat.needsUpdate = true;

  en.mouthMat.map = en.mouthTextures[expression] || en.mouthTextures.idle;
  en.mouthMat.needsUpdate = true;

  en.sweatDrop.visible = expression === 'hurt' || expression === 'charging' || expression === 'ko';

  if (expression === 'special') {
    en.mouthMesh.scale.set(1.24, 1.36, 1);
    en.eyeGroup.scale.set(1.06, 0.92, 1);
    if (!en.hideBrows) {
      en.leftBrow.rotation.z = -(en.browBaseRotZ + 0.3);
      en.rightBrow.rotation.z = en.browBaseRotZ + 0.3;
      en.leftBrow.position.y = en.browBaseY - 0.017;
      en.rightBrow.position.y = en.browBaseY - 0.017;
    }
  } else if (expression === 'attack') {
    en.mouthMesh.scale.set(1.16, 1.24, 1);
    en.eyeGroup.scale.set(1.02, 0.94, 1);
    if (!en.hideBrows) {
      en.leftBrow.rotation.z = -(en.browBaseRotZ + 0.22);
      en.rightBrow.rotation.z = en.browBaseRotZ + 0.22;
      en.leftBrow.position.y = en.browBaseY - 0.012;
      en.rightBrow.position.y = en.browBaseY - 0.012;
    }
  } else if (expression === 'charging') {
    en.mouthMesh.scale.set(1.06, 1.14, 1);
    en.eyeGroup.scale.set(1.02, 0.9, 1);
    if (!en.hideBrows) {
      en.leftBrow.rotation.z = -(en.browBaseRotZ + 0.26);
      en.rightBrow.rotation.z = en.browBaseRotZ + 0.26;
      en.leftBrow.position.y = en.browBaseY - 0.015;
      en.rightBrow.position.y = en.browBaseY - 0.015;
    }
  } else if (expression === 'hurt') {
    en.mouthMesh.scale.set(1.18, 1.06, 1);
    en.eyeGroup.scale.set(1.05, 0.88, 1);
    if (!en.hideBrows) {
      en.leftBrow.rotation.z = 0.24;
      en.rightBrow.rotation.z = -0.24;
      en.leftBrow.position.y = en.browBaseY + 0.008;
      en.rightBrow.position.y = en.browBaseY + 0.008;
    }
  } else if (expression === 'ko') {
    en.mouthMesh.scale.set(1.12, 1.04, 1);
    en.eyeGroup.scale.set(1.04, 1.0, 1);
    if (!en.hideBrows) {
      en.leftBrow.rotation.z = 0.28;
      en.rightBrow.rotation.z = -0.28;
      en.leftBrow.position.y = en.browBaseY + 0.01;
      en.rightBrow.position.y = en.browBaseY + 0.01;
    }
  } else if (expression === 'victory') {
    en.mouthMesh.scale.set(1.1, 1.08, 1);
    en.eyeGroup.scale.set(1.02, 1.02, 1);
    if (!en.hideBrows) {
      en.leftBrow.rotation.z = -(en.browBaseRotZ * 0.7);
      en.rightBrow.rotation.z = en.browBaseRotZ * 0.7;
      en.leftBrow.position.y = en.browBaseY + 0.006;
      en.rightBrow.position.y = en.browBaseY + 0.006;
    }
  } else {
    en.mouthMesh.scale.set(1, 1, 1);
    en.eyeGroup.scale.set(1, 1, 1);
    if (!en.hideBrows) {
      en.leftBrow.rotation.z = -en.browBaseRotZ;
      en.rightBrow.rotation.z = en.browBaseRotZ;
      en.leftBrow.position.y = en.browBaseY;
      en.rightBrow.position.y = en.browBaseY;
    }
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
    addCelOutline(band, 1.04);
    headGroup.add(band);
    // Shiny curved forehead metal plate with subtle engraved leaf emblem
    const plate = new THREE.Mesh(
      createSculptedSlabGeo(0.2, 0.072, 0.026, 0.008, 0.01),
      metalMat
    );
    plate.position.set(0, 0.095, 0.264);
    addCelOutline(plate, 1.05);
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

  // Flowing obi / belt tails or haori coat flaps (skipped for bare/bio-carapace characters: Buu, Freezer, Cell)
  const isAlienBare = charId === 'buu' || charId === 'freezer' || charId === 'cell';
  const isMartialGi = outfitStyle === 'gi_orange' || outfitStyle === 'gi_purple' || charId === 'goku';
  if (isAlienBare) {
    // Keep bare/carapace silhouette clean with no dangling karate sash or haori flaps
  } else if (isMartialGi || outfitStyle === 'shihakusho' || outfitStyle === 'sage_robe') {
    const obiKnot = new THREE.Mesh(
      createSculptedOrbGeo(0.072, 0.055, 0.062, 10, 6),
      accentMat
    );
    obiKnot.position.set(0, -0.15, -0.175);
    torsoGroup.add(obiKnot);

    for (const side of [-1, 1] as const) {
      const sash = new THREE.Mesh(
        createSculptedSlabGeo(0.055, 0.24, 0.024, 0.006, 0.01),
        accentMat
      );
      sash.position.set(side * 0.045, -0.25, -0.19);
      sash.rotation.set(0.24, 0, side * 0.22);
      torsoGroup.add(sash);
      clothPanels.push(sash);
    }

    // Back kanji/crest disc for Goku (replaces any canvas drawing with sculpted 3D crest!)
    if (charId === 'goku') {
      const crestDisk = new THREE.Mesh(
        createSculptedDiscPlateGeo(0.115, 0.115, 0.018, 16),
        makeToonMat('#F8FAFC', { steps: 3, trackFlash })
      );
      crestDisk.rotation.x = Math.PI / 2;
      crestDisk.position.set(0, 0.08, -0.155);
      torsoGroup.add(crestDisk);
      const crestRing = new THREE.Mesh(
        createSculptedRingGeo(0.108, 0.012, 16, 0.8),
        makeToonMat('#0F172A', { steps: 3 })
      );
      crestRing.rotation.x = Math.PI / 2;
      crestRing.position.set(0, 0.08, -0.162);
      torsoGroup.add(crestRing);
      const barTop = new THREE.Mesh(
        createSculptedSlabGeo(0.095, 0.018, 0.012, 0.002, 0.002),
        makeToonMat('#0F172A', { steps: 3 })
      );
      barTop.position.set(0, 0.105, -0.166);
      torsoGroup.add(barTop);
      const barVert = new THREE.Mesh(
        createSculptedSlabGeo(0.018, 0.088, 0.012, 0.002, 0.002),
        makeToonMat('#0F172A', { steps: 3 })
      );
      barVert.position.set(0, 0.075, -0.166);
      torsoGroup.add(barVert);
      const barBot = new THREE.Mesh(
        createSculptedSlabGeo(0.078, 0.042, 0.012, 0.002, 0.004),
        makeToonMat('#0F172A', { steps: 3 })
      );
      barBot.position.set(0, 0.044, -0.166);
      torsoGroup.add(barBot);
    }
  } else {
    // Haori / vest coat flaps
    for (const side of [-1, 1] as const) {
      const flap = new THREE.Mesh(
        createSculptedSlabGeo(0.14, 0.25, 0.032, 0.008, 0.012),
        makeToonMat(primaryColor, { steps: 4, trackFlash })
      );
      flap.position.set(side * 0.11, -0.22, -0.14);
      flap.rotation.set(0.18, 0, side * 0.12);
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

  const buildFactor =
    profile.bodyBuild === 'muscular' || profile.bulky
      ? 1.16
      : profile.bodyBuild === 'slender'
      ? 0.88
      : profile.bodyBuild === 'compact'
      ? 0.94
      : 1.0;

  // Dual-layer grounded contact shadow (deeper crisp boot grounding on bright dojo floor)
  const shadowMesh = new THREE.Mesh(
    createSculptedDiscPlateGeo(0.64 * buildFactor, 0.64 * buildFactor, 0.008, 22),
    new THREE.MeshBasicMaterial({
      map: getSoftShadowDataTexture(),
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    })
  );
  shadowMesh.position.y = 0.012;
  const shadowCore = new THREE.Mesh(
    createSculptedDiscPlateGeo(0.38 * buildFactor, 0.34 * buildFactor, 0.006, 18),
    new THREE.MeshBasicMaterial({
      color: '#03050C',
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })
  );
  shadowCore.position.y = 0.004;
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

  // Body hierarchy anchored at pelvis height (~0.72) -> total height ~1.92 (~1:3.1 semi-chibi!)
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.72;
  proceduralGroup.add(bodyGroup);

  const torsoGroup = new THREE.Group();
  bodyGroup.add(torsoGroup);

  const isBuu = charId === 'buu';
  const isFatBuu = isBuu && stageIndex === 0;
  const pantsMat = isBuu ? makeToonMat('#F8FAFC', { steps: 4, trackFlash }) : primaryMat;

  // Pelvis / Hips (smooth 20-seg rounded anatomical curves!)
  const pelvisMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: -0.155, rx: (isBuu ? 0.19 : 0.148) * buildFactor, rz: isBuu ? 0.165 : 0.122 },
        { y: -0.1, rx: (isBuu ? 0.215 : 0.172) * buildFactor, rz: isBuu ? 0.185 : 0.142 },
        { y: -0.04, rx: (isBuu ? 0.218 : 0.176) * buildFactor, rz: isBuu ? 0.186 : 0.145 },
        { y: 0.02, rx: (isBuu ? 0.198 : 0.156) * buildFactor, rz: isBuu ? 0.165 : 0.13 },
      ],
      20
    ),
    pantsMat
  );
  pelvisMesh.castShadow = true;
  addCelOutline(pelvisMesh, 1.048);
  torsoGroup.add(pelvisMesh);

  // Waist / Obi Belt wrap + dimensional front buckle/knot (Majin gold/black M belt for Buu!)
  const beltMat = isBuu ? makeToonMat('#111827', { steps: 3, finish: 'boot', trackFlash }) : secondaryMat;
  const beltMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: -0.032, rx: (isFatBuu ? 0.218 : 0.158) * buildFactor, rz: isFatBuu ? 0.186 : 0.134 },
        { y: 0.018, rx: (isFatBuu ? 0.232 : 0.174) * buildFactor, rz: isFatBuu ? 0.198 : 0.148 },
        { y: 0.072, rx: (isFatBuu ? 0.222 : 0.164) * buildFactor, rz: isFatBuu ? 0.188 : 0.138 },
      ],
      20
    ),
    beltMat
  );
  beltMesh.castShadow = true;
  addCelOutline(beltMesh, 1.04);
  torsoGroup.add(beltMesh);

  const bucklePlate = new THREE.Mesh(
    isBuu
      ? createSculptedSlabGeo(0.095 * buildFactor, 0.072, 0.036, 0.012, 0.016)
      : createSculptedOrbGeo(0.056 * buildFactor, 0.042, 0.032, 14, 10),
    isBuu ? makeToonMat('#FACC15', { steps: 4, finish: 'metal', trackFlash }) : beltMat
  );
  bucklePlate.position.set(0, 0.022, isFatBuu ? 0.192 : 0.142);
  torsoGroup.add(bucklePlate);

  if (isBuu) {
    // Iconic dark 'M' embossed on Majin Buu's golden belt buckle
    const mMat = makeToonMat('#111827', { steps: 3, finish: 'boot' });
    for (const s of [-1, 1] as const) {
      const mLeg = new THREE.Mesh(createSculptedSlabGeo(0.012, 0.044, 0.012, 0.001, 0.002), mMat);
      mLeg.position.set(s * 0.022, 0.024, isFatBuu ? 0.209 : 0.158);
      torsoGroup.add(mLeg);
    }
    const mMid = new THREE.Mesh(createSculptedSlabGeo(0.026, 0.014, 0.012, 0.001, 0.002), mMat);
    mMid.position.set(0, 0.03, isFatBuu ? 0.209 : 0.158);
    torsoGroup.add(mMid);
  }

  // Smooth anatomical Torso (7-ring curved ribcage + rounded shoulders/lats — zero blocky cylinder!)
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
            { y: 0.045, rx: 0.14 * buildFactor, rz: 0.116 },
            { y: 0.112, rx: 0.172 * buildFactor, rz: 0.132 },
            { y: 0.19, rx: 0.222 * buildFactor, rz: 0.152 },
            { y: 0.27, rx: 0.256 * buildFactor, rz: 0.166 },
            { y: 0.348, rx: 0.268 * buildFactor, rz: 0.164 },
            { y: 0.402, rx: 0.226 * buildFactor, rz: 0.144 },
            { y: 0.44, rx: 0.166 * buildFactor, rz: 0.116 },
          ],
      22
    ),
    chestMat
  );
  chestMesh.castShadow = true;
  addCelOutline(chestMesh, 1.048);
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
        createSculptedOrbGeo(0.104 * buildFactor, 0.074, 0.056, 14, 10),
        profile.outfitStyle === 'saiyan_armor'
          ? trimMat
          : charId === 'naruto'
          ? secondaryMat
          : primaryMat
      );
      pec.position.set(s * 0.092 * buildFactor, 0.268, 0.13);
      pec.rotation.y = s * -0.16;
      torsoGroup.add(pec);
    }
    // Iconic Naruto Shippuden black-and-orange high-collar jacket + Uzumaki red back spiral
    if (charId === 'naruto') {
      const jacketBlackMat = makeToonMat('#161A26', { steps: 4, finish: 'cloth', trackFlash });
      const uzumakiRedMat = makeToonMat('#DC2626', { steps: 3, finish: 'cloth', trackFlash });
      const zipMat = makeToonMat('#CBD5E1', { steps: 3, finish: 'metal', trackFlash });
      const upperJacket = new THREE.Mesh(
        createSculptedLoftGeo(
          [
            { y: 0.23, rx: 0.256 * buildFactor, rz: 0.172 },
            { y: 0.34, rx: 0.278 * buildFactor, rz: 0.174 },
            { y: 0.405, rx: 0.236 * buildFactor, rz: 0.152 },
            { y: 0.445, rx: 0.172 * buildFactor, rz: 0.122 },
          ],
          20
        ),
        jacketBlackMat
      );
      addCelOutline(upperJacket, 1.035);
      torsoGroup.add(upperJacket);
      // High zip collar
      const highCollar = new THREE.Mesh(
        createSculptedLoftGeo(
          [
            { y: 0.405, rx: 0.148 * buildFactor, rz: 0.136 },
            { y: 0.495, rx: 0.152 * buildFactor, rz: 0.14 },
          ],
          18
        ),
        jacketBlackMat
      );
      torsoGroup.add(highCollar);
      // Center silver zipper line
      const zipper = new THREE.Mesh(
        createSculptedSlabGeo(0.022, 0.36, 0.018, 0.004, 0.004),
        zipMat
      );
      zipper.position.set(0, 0.22, 0.175);
      torsoGroup.add(zipper);
      // Iconic red Uzumaki swirl crest on back of jacket
      const swirlBack = new THREE.Mesh(
        createSculptedDiscPlateGeo(0.092 * buildFactor, 0.092 * buildFactor, 0.014, 20),
        uzumakiRedMat
      );
      swirlBack.rotation.x = Math.PI * 0.5;
      swirlBack.position.set(0, 0.295, -0.178);
      torsoGroup.add(swirlBack);
      const swirlInner = new THREE.Mesh(
        createSculptedRingGeo(0.052 * buildFactor, 0.01, 16, 0.7),
        makeToonMat('#F8FAFC', { steps: 3, finish: 'cloth' })
      );
      swirlInner.rotation.x = Math.PI * 0.5;
      swirlInner.position.set(0, 0.295, -0.186);
      torsoGroup.add(swirlInner);
    } else if (
      (profile.outfitStyle === 'gi_orange' || profile.outfitStyle === 'gi_purple') &&
      charId !== 'freezer' &&
      charId !== 'cell'
    ) {
      // ONLY martial-arts Gi wearers (Goku/Gohan/Krillin/etc.) get Gi lapels, V-undershirt & crest!
      const crestRimMat = makeToonMat('#F8FAFC', { steps: 4, finish: 'cloth' });
      const crestMarkMat = makeToonMat('#111827', { steps: 3, finish: 'cloth' });
      const backCrest = new THREE.Mesh(
        createSculptedDiscPlateGeo(0.088 * buildFactor, 0.088 * buildFactor, 0.012, 20),
        crestRimMat
      );
      backCrest.rotation.x = Math.PI * 0.5;
      backCrest.position.set(0, 0.295, -0.168);
      torsoGroup.add(backCrest);
      const backSeal = new THREE.Mesh(
        createSculptedRingGeo(0.052 * buildFactor, 0.012, 16, 0.7),
        crestMarkMat
      );
      backSeal.rotation.x = Math.PI * 0.5;
      backSeal.position.set(0, 0.295, -0.175);
      torsoGroup.add(backSeal);
      const chestSeal = new THREE.Mesh(
        createSculptedDiscPlateGeo(0.042 * buildFactor, 0.042 * buildFactor, 0.01, 16),
        crestRimMat
      );
      chestSeal.rotation.x = Math.PI * 0.5;
      chestSeal.position.set(-0.088 * buildFactor, 0.29, 0.175);
      torsoGroup.add(chestSeal);

      // 3D layered Gi V-neck lapel folds + dark blue inner undershirt triangle
      for (const s of [-1, 1] as const) {
        const lapel = new THREE.Mesh(
          createSculptedSlabGeo(0.048 * buildFactor, 0.23, 0.028, 0.008, 0.01),
          primaryMat
        );
        lapel.position.set(s * 0.068 * buildFactor, 0.315, 0.156);
        lapel.rotation.set(-0.18, s * 0.2, s * -0.44);
        addCelOutline(lapel, 1.03);
        torsoGroup.add(lapel);
      }
      const underV = new THREE.Mesh(
        createSculptedSpireGeo(0.072 * buildFactor, 0.026, 0.2, 10, 0),
        secondaryMat
      );
      underV.rotation.x = Math.PI;
      underV.position.set(0, 0.425, 0.16);
      torsoGroup.add(underV);
    }
  }

  // Freezer chest purple carapace core
  if (charId === 'freezer') {
    const core = new THREE.Mesh(
      createSculptedOrbGeo(0.115 * buildFactor, 0.09, 0.045, 10, 6),
      makeToonMat(profile.hairColor || '#7E22CE', { steps: 4, trackFlash })
    );
    core.position.set(0, 0.27, 0.155);
    torsoGroup.add(core);
  }

  // Undershirt / Gi collar V-neck & chest trim
  const collarMesh = new THREE.Mesh(
    createSculptedRingGeo(0.128 * buildFactor, 0.032, 14, 0.85),
    isFatBuu ? makeToonMat('#FACC15', { steps: 4, trackFlash }) : isBuu ? skinMat : secondaryMat
  );
  collarMesh.position.set(0, 0.402, 0.028);
  collarMesh.rotation.x = 0.3;
  torsoGroup.add(collarMesh);

  // Sculpted Athletic Neck + trapezius base
  const neckMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: 0.39, rx: 0.088 * buildFactor, rz: 0.072 },
        { y: 0.45, rx: 0.066, rz: 0.062 },
        { y: 0.515, rx: 0.058, rz: 0.056 },
      ],
      10
    ),
    skinMat
  );
  torsoGroup.add(neckMesh);

  // True iconic Nendoroid / DB FighterZ Lobby 3D Chibi Head (~44% of total height, nestled snugly on collar!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0.024);
  headGroup.scale.setScalar(1.42);
  torsoGroup.add(headGroup);

  const headMesh = new THREE.Mesh(
    createSculptedAnimeHeadGeo(isFatBuu ? 'balanced' : profile.headShape || 'balanced'),
    skinMat
  );
  if (isFatBuu) {
    headMesh.scale.set(1.09, 0.96, 1.06);
  }
  headMesh.castShadow = true;
  addCelOutline(headMesh, 1.055);
  headGroup.add(headMesh);

  // Character-accurate Ears (NO human ears on Majin Buu, Freezer, or Hit! Pointed Namekian ears + antennae on Piccolo!)
  if (isBuu) {
    // Iconic side ear-hole vents on Majin Buu
    const ventMat = makeToonMat('#701A75', { steps: 3 });
    for (const s of [-1, 1] as const) {
      const vent = new THREE.Mesh(createSculptedOrbGeo(0.018, 0.044, 0.036, 8, 6), ventMat);
      vent.position.set(s * (isFatBuu ? 0.275 : 0.252), -0.02, -0.01);
      vent.userData.isAnimeFaceDetail = true;
      headGroup.add(vent);
    }
  } else if (charId === 'piccolo') {
    // Pointed Namekian ears + iconic twin forehead antennae!
    for (const s of [-1, 1] as const) {
      const ear = new THREE.Mesh(createSculptedSpireGeo(0.032, 0.022, 0.14, 5, 0.02), skinMat);
      ear.position.set(s * 0.252, -0.01, -0.01);
      ear.rotation.set(-0.2, 0, -s * 1.15);
      ear.userData.isAnimeFaceDetail = true;
      headGroup.add(ear);
      const ant = new THREE.Mesh(createSculptedSpireGeo(0.016, 0.014, 0.22, 5, 0.04), skinMat);
      ant.position.set(s * 0.068, 0.135, 0.205);
      ant.rotation.set(0.82, 0, -s * 0.24);
      ant.userData.isAnimeFaceDetail = true;
      headGroup.add(ant);
    }
  } else if (charId !== 'freezer' && charId !== 'hit') {
    const innerEarMat = makeToonMat(shadeColor(profile.skinColor || '#F2C094', -0.22), {
      steps: 3,
      finish: 'skin',
      trackFlash,
    });
    for (const s of [-1, 1] as const) {
      const ear = new THREE.Mesh(
        createSculptedOrbGeo(0.036, 0.058, 0.026, 14, 10),
        skinMat
      );
      ear.position.set(s * 0.252, -0.02, -0.01);
      ear.rotation.z = s * -0.18;
      ear.castShadow = true;
      addCelOutline(ear, 1.045);
      ear.userData.isAnimeFaceDetail = true;
      // Recessed sculpted inner ear concha hollow for true 3D side silhouette
      const concha = new THREE.Mesh(
        createSculptedOrbGeo(0.02, 0.032, 0.012, 10, 8),
        innerEarMat
      );
      concha.position.set(s * 0.01, 0, 0.018);
      ear.add(concha);
      headGroup.add(ear);
    }
  }

  // Face + Dynamic Character-Accurate Combat Expressions
  const faceData = buildExpressiveFace(
    profile.eyeShape,
    profile.eyeColor || '#0F172A',
    profile.skinColor || '#F2C094',
    profile.facialMark,
    trackFlash,
    charId,
    stageIndex,
    profile.hairColor || '#111827'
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

  // Articulated Upper + Lower Arms (Shoulder -> Upper Arm -> Elbow Pivot -> Forearm + Gauntlet/Wristband + Fist)
  const buildArm = (side: -1 | 1) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * (0.278 * buildFactor), 0.348, 0.01);
    torsoGroup.add(shoulderPivot);

    const shoulderCap = new THREE.Mesh(
      createSculptedOrbGeo(0.108 * buildFactor, 0.098, 0.1, 16, 12),
      isBuu || charId === 'freezer'
        ? skinMat
        : charId === 'naruto'
        ? makeToonMat('#161A26', { steps: 4, finish: 'cloth', trackFlash })
        : charId === 'goku'
        ? secondaryMat
        : profile.outfitStyle === 'saiyan_armor'
        ? trimMat
        : primaryMat
    );
    shoulderCap.castShadow = true;
    addCelOutline(shoulderCap, 1.046);
    shoulderPivot.add(shoulderCap);

    // Sculpted deltoid/bicep sleeve cuff for crisp shonen silhouette
    const deltoidAccent = new THREE.Mesh(
      createSculptedRingGeo(0.075 * buildFactor, 0.018, 16, 0.72),
      isBuu ? skinMat : charId === 'naruto' ? trimMat : secondaryMat
    );
    deltoidAccent.position.set(0, -0.052, 0);
    deltoidAccent.visible = !isBuu;
    shoulderPivot.add(deltoidAccent);

    const upperArm = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.22, rx: 0.054 * buildFactor, rz: 0.054 * buildFactor },
          { y: -0.155, rx: 0.068 * buildFactor, rz: 0.066 * buildFactor },
          { y: -0.09, rx: 0.077 * buildFactor, rz: 0.074 * buildFactor },
          { y: -0.03, rx: 0.074 * buildFactor, rz: 0.072 * buildFactor },
          { y: 0, rx: 0.07 * buildFactor, rz: 0.068 * buildFactor },
        ],
        16
      ),
      isBuu ||
        charId === 'freezer' ||
        (profile.outfitStyle === 'gi_orange' && charId === 'goku')
        ? skinMat
        : charId === 'naruto'
        ? makeToonMat('#161A26', { steps: 4, finish: 'cloth', trackFlash })
        : primaryMat
    );
    upperArm.castShadow = true;
    addCelOutline(upperArm, 1.048);
    shoulderPivot.add(upperArm);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.22, 0);
    shoulderPivot.add(forearmPivot);

    const elbowJoint = new THREE.Mesh(
      createSculptedOrbGeo(0.056 * buildFactor, 0.056, 0.056, 14, 10),
      charId === 'naruto'
        ? makeToonMat('#161A26', { steps: 4, finish: 'cloth', trackFlash })
        : skinMat
    );
    forearmPivot.add(elbowJoint);

    const forearm = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.2, rx: 0.047 * buildFactor, rz: 0.047 * buildFactor },
          { y: -0.13, rx: 0.058 * buildFactor, rz: 0.057 * buildFactor },
          { y: -0.065, rx: 0.063 * buildFactor, rz: 0.06 * buildFactor },
          { y: 0, rx: 0.056 * buildFactor, rz: 0.055 * buildFactor },
        ],
        16
      ),
      charId === 'naruto'
        ? makeToonMat('#161A26', { steps: 4, finish: 'cloth', trackFlash })
        : skinMat
    );
    forearm.castShadow = true;
    addCelOutline(forearm, 1.048);
    forearmPivot.add(forearm);

    const wristband = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.198, rx: 0.059 * buildFactor, rz: 0.059 * buildFactor },
          { y: -0.15, rx: 0.063 * buildFactor, rz: 0.063 * buildFactor },
          { y: -0.102, rx: 0.065 * buildFactor, rz: 0.065 * buildFactor },
        ],
        16
      ),
      isFatBuu
        ? makeToonMat('#FACC15', { steps: 4, finish: 'boot', trackFlash })
        : isBuu
        ? makeToonMat('#111827', { steps: 3, finish: 'boot', trackFlash })
        : charId === 'naruto'
        ? primaryMat
        : secondaryMat
    );
    forearmPivot.add(wristband);

    const wristRim = new THREE.Mesh(
      createSculptedRingGeo(0.065 * buildFactor, 0.012, 16, 0.72),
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
      ? bootMat
      : skinMat;
    const hand = new THREE.Mesh(
      createSculptedOrbGeo(0.068 * buildFactor, 0.064, 0.072, 16, 12),
      fistMat
    );
    hand.position.set(0, -0.236, 0.01);
    hand.castShadow = true;
    addCelOutline(hand, 1.052);
    // Distinct sculpted thumb lobe for readable anime clenched fists
    const thumb = new THREE.Mesh(
      createSculptedOrbGeo(0.029 * buildFactor, 0.036, 0.03, 10, 8),
      fistMat
    );
    thumb.position.set(-side * 0.044 * buildFactor, 0.01, 0.038);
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

  // Articulated Upper + Lower Legs (smooth curved quad -> calf -> rounded plush anime boot!)
  const buildLeg = (side: -1 | 1) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * (0.118 * buildFactor), -0.12, 0);
    bodyGroup.add(hipPivot);

    const thigh = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.28, rx: (isBuu ? 0.116 : 0.086) * buildFactor, rz: isBuu ? 0.116 : 0.086 * buildFactor },
          { y: -0.2, rx: (isBuu ? 0.136 : 0.108) * buildFactor, rz: isBuu ? 0.134 : 0.104 * buildFactor },
          { y: -0.12, rx: (isBuu ? 0.146 : 0.12) * buildFactor, rz: isBuu ? 0.14 : 0.115 * buildFactor },
          { y: -0.05, rx: (isBuu ? 0.136 : 0.114) * buildFactor, rz: isBuu ? 0.132 : 0.11 * buildFactor },
          { y: 0, rx: (isBuu ? 0.12 : 0.104) * buildFactor, rz: isBuu ? 0.118 : 0.1 * buildFactor },
        ],
        18
      ),
      isBuu ? pantsMat : charId === 'freezer' ? skinMat : primaryMat
    );
    thigh.castShadow = true;
    addCelOutline(thigh, 1.046);
    hipPivot.add(thigh);

    // Naruto's iconic white right-thigh bandage wrap & black shinobi kunai holster
    if (charId === 'naruto' && side === 1) {
      const wrapBand = new THREE.Mesh(
        createSculptedRingGeo(0.118 * buildFactor, 0.026, 18, 1.35),
        makeToonMat('#F8FAFC', { steps: 3, finish: 'cloth', trackFlash })
      );
      wrapBand.position.y = -0.145;
      hipPivot.add(wrapBand);
      const pouch = new THREE.Mesh(
        createSculptedSlabGeo(0.048, 0.095, 0.056, 0.008, 0.01),
        makeToonMat('#161A26', { steps: 3, finish: 'boot', trackFlash })
      );
      pouch.position.set(0.125 * buildFactor, -0.145, 0.015);
      hipPivot.add(pouch);
    }

    const shinPivot = new THREE.Group();
    shinPivot.position.set(0, -0.28, 0);
    hipPivot.add(shinPivot);

    const kneePad = new THREE.Mesh(
      createSculptedOrbGeo(0.08 * buildFactor, 0.072, 0.084, 14, 10),
      isBuu ? pantsMat : charId === 'freezer' ? skinMat : primaryMat
    );
    shinPivot.add(kneePad);

    const shin = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.24, rx: 0.068 * buildFactor, rz: 0.072 * buildFactor },
          { y: -0.17, rx: (isBuu ? 0.088 : 0.078) * buildFactor, rz: (isBuu ? 0.09 : 0.082) * buildFactor },
          { y: -0.1, rx: (isBuu ? 0.104 : 0.088) * buildFactor, rz: (isBuu ? 0.104 : 0.09) * buildFactor },
          { y: -0.04, rx: (isBuu ? 0.108 : 0.086) * buildFactor, rz: (isBuu ? 0.108 : 0.086) * buildFactor },
          { y: 0, rx: (isBuu ? 0.102 : 0.08) * buildFactor, rz: (isBuu ? 0.102 : 0.08) * buildFactor },
        ],
        18
      ),
      isBuu
        ? makeToonMat('#78350F', { steps: 3, finish: 'boot', trackFlash })
        : charId === 'freezer'
        ? skinMat
        : secondaryMat
    );
    shin.castShadow = true;
    addCelOutline(shin, 1.046);
    shinPivot.add(shin);

    // Boot trim band (iconic golden boot cuff on Majin Buu!)
    const bootCuff = new THREE.Mesh(
      createSculptedRingGeo(0.082 * buildFactor, 0.019, 18, 0.88),
      isBuu
        ? makeToonMat('#FACC15', { steps: 4, finish: 'metal', trackFlash })
        : charId === 'goku'
        ? makeToonMat('#DC2626', { steps: 3, finish: 'cloth', trackFlash })
        : trimMat
    );
    bootCuff.position.y = -0.105;
    shinPivot.add(bootCuff);

    const bootMainMat = isBuu
      ? makeToonMat('#78350F', { steps: 3, finish: 'boot', trackFlash })
      : charId === 'freezer'
      ? skinMat
      : charId === 'goku'
      ? secondaryMat
      : bootMat;

    // Smooth curved rounded anime boot (plush toe dome + arched instep — zero blocky slab!)
    const foot = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.314, rx: 0.082 * buildFactor, rz: 0.132, zOff: 0.042 },
          { y: -0.292, rx: 0.084 * buildFactor, rz: 0.134, zOff: 0.046 },
          { y: -0.262, rx: 0.078 * buildFactor, rz: 0.114, zOff: 0.036 },
          { y: -0.236, rx: 0.07 * buildFactor, rz: 0.088, zOff: 0.016 },
          { y: -0.215, rx: 0.066 * buildFactor, rz: 0.074, zOff: 0.008 },
        ],
        18
      ),
      bootMainMat
    );
    foot.castShadow = true;
    addCelOutline(foot, 1.046);
    shinPivot.add(foot);

    const toeCap = new THREE.Mesh(
      createSculptedOrbGeo(0.076 * buildFactor, 0.044, 0.064, 14, 10),
      bootMainMat
    );
    toeCap.position.set(0, -0.28, 0.108);
    shinPivot.add(toeCap);

    // Subtle curved sole rim stripe (rounded ring, NOT a flat box)
    const soleBand = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.318, rx: 0.086 * buildFactor, rz: 0.138, zOff: 0.048 },
          { y: -0.301, rx: 0.087 * buildFactor, rz: 0.139, zOff: 0.048 },
        ],
        18
      ),
      trimMat
    );
    shinPivot.add(soleBand);

    return { hipPivot, shinPivot };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Back Gear & Swaying Cloth (plus subtle layered side tunic/jacket panels for inertia)
  const backGearPivot = new THREE.Group();
  backGearPivot.position.set(0, 0.24, 0);
  torsoGroup.add(backGearPivot);

  const clothPanels: THREE.Object3D[] = [];
  if (!isBuu && charId !== 'freezer' && charId !== 'cell') {
    // Flowing waist sash knot + twin curved fluttering cloth tails (looks dynamic from behind!)
    const sashKnot = new THREE.Mesh(
      createSculptedOrbGeo(0.068 * buildFactor, 0.056, 0.05, 14, 10),
      secondaryMat
    );
    sashKnot.position.set(0, 0.02, -0.148);
    torsoGroup.add(sashKnot);
    for (const s of [-1, 1] as const) {
      const sashTail = new THREE.Mesh(
        createSculptedLoftGeo(
          [
            { y: -0.24, rx: 0.042 * buildFactor, rz: 0.016, zOff: -0.055 },
            { y: -0.14, rx: 0.048 * buildFactor, rz: 0.018, zOff: -0.032 },
            { y: -0.04, rx: 0.036 * buildFactor, rz: 0.018, zOff: -0.008 },
            { y: 0.02, rx: 0.026 * buildFactor, rz: 0.016, zOff: 0 },
          ],
          12
        ),
        secondaryMat
      );
      sashTail.position.set(s * 0.052 * buildFactor, 0.012, -0.156);
      sashTail.rotation.set(0.18, s * 0.22, s * 0.24);
      sashTail.castShadow = true;
      addCelOutline(sashTail, 1.04);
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
  kiChargeAura.userData = {
    groundDisc: kiGroundDisc,
    coreMesh: kiCoreMesh,
    petalsGroup: kiPetalsGroup,
    waveRings: kiWaveRings,
    streaksGroup: kiStreaksGroup,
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

  const baseScale = isBoss ? 1.38 : isElite ? 1.14 : isPlayer ? 1.0 : 0.96;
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
    hover: false,
    bobSpeed: profile.bobSpeed || 3.4,
    bobAmp: 0,
    leanFactor: profile.leanFactor || 0.12,
    baseScale,
    materialsToFlash: trackFlash.mats,
    baseEmissiveColors: trackFlash.colors,
    baseEmissiveIntensities: trackFlash.intensities,
    expressionNodes: {
      eyeGroup: faceData.eyeGroup,
      leftEyeMat: faceData.leftEyeMat,
      rightEyeMat: faceData.rightEyeMat,
      mouthMat: faceData.mouthMat,
      mouthMesh: faceData.mouthMesh,
      leftBrow: faceData.leftBrow,
      rightBrow: faceData.rightBrow,
      browBaseY: faceData.browBaseY,
      browBaseRotZ: faceData.browBaseRotZ,
      hideBrows: faceData.hideBrows,
      sweatDrop: faceData.sweatDrop,
      eyeTextures: faceData.eyeTextures,
      mouthTextures: faceData.mouthTextures,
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
  if (p.isArenaLocomotion) {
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

  // 3D Dynamic 7-State Anime Face Expression Controller
  const overheadActive = (p.overheadOrbTimer ?? 0) > 0.02;
  const roundPose = p.roundPose ?? 'none';
  if (roundPose === 'defeat') {
    applySemiChibiExpression3D(rig, 'ko');
  } else if (p.hitFlashTimer > 0.02 || (p.staggerTimer ?? 0) > 0.02) {
    applySemiChibiExpression3D(rig, 'hurt');
  } else if (roundPose === 'victory') {
    applySemiChibiExpression3D(rig, 'victory');
  } else if (
    (p.ultimateBlastTimer ?? 0) > 0.02 ||
    p.techCastPhase === 'release' ||
    (p.attackAnimTimer > 0.02 && (p.attackTier ?? 0) >= 2)
  ) {
    applySemiChibiExpression3D(rig, 'special');
  } else if (p.attackAnimTimer > 0.02 || p.isDashing || p.isJustDodging) {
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

  if (overheadActive) {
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
        petalMatOuter: THREE.MeshBasicMaterial;
      };
      kd.petalMatOuter.color.set(colHex);
      (kd.groundDisc.material as THREE.MeshBasicMaterial).color.set(colHex);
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
        ring.scale.setScalar(0.72 + cycle * 0.82);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - cycle) * 0.72 * aStrength;
      }
      for (let i = 0; i < kd.streaksGroup.children.length; i += 1) {
        const st = kd.streaksGroup.children[i];
        const ph = Number(st.userData.phase || 0);
        const rad = Number(st.userData.rad || 0.65);
        const ang = Number(st.userData.ang || 0) + p.time * 2.2;
        const cycle = ((p.time * 3.6 + ph) % 1);
        st.position.set(Math.cos(ang) * rad, cycle * 2.1, Math.sin(ang) * rad);
        st.scale.set(1, 0.65 + Math.sin(cycle * Math.PI) * 0.85, 1);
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
      auraColor: string;
      buildFactor: number;
      petalMatOuter: THREE.MeshBasicMaterial;
    };
    const isTransform = (p.transformTimer ?? 0) > 0;
    const targetAuraHex = isTransform ? p.transformColor || '#FACC15' : p.techAccentColor || kd.auraColor || '#38BDF8';
    kd.petalMatOuter.color.set(targetAuraHex);
      (kd.groundDisc.material as THREE.MeshBasicMaterial).color.set(targetAuraHex);
      (kd.coreMesh.material as THREE.MeshBasicMaterial).color.set(targetAuraHex);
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
        const cycle = ((p.time * 2.0 + i * 0.5) % 1);
        ring.position.y = 0.08 + cycle * 1.95;
        ring.scale.setScalar(0.82 + cycle * 0.72);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - cycle) * 0.5;
      }
      for (let i = 0; i < kd.streaksGroup.children.length; i += 1) {
        const st = kd.streaksGroup.children[i];
        const ph = Number(st.userData.phase || 0);
        const rad = Number(st.userData.rad || 0.65);
        const ang = Number(st.userData.ang || 0) + p.time * 1.8;
        const cycle = ((p.time * 2.8 + ph) % 1);
        st.position.set(Math.cos(ang) * rad, cycle * 2.05, Math.sin(ang) * rad);
        st.scale.set(1, 0.65 + Math.sin(cycle * Math.PI) * 0.75, 1);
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

    if (roundPose === 'victory') {
      // Confident victory pose: chest proud, right fist raised skyward, relaxed stance
      const cheer = Math.sin(p.time * 4.2) * 0.06;
      bodyY = 0.74 - sinkY + Math.abs(cheer) * 0.35;
      rig.bodyGroup.position.set(0, bodyY, 0);
      rig.torsoGroup.rotation.set(-0.08, -0.18, 0);
      rig.headGroup.rotation.set(-0.14 + cheer * 0.5, 0.18, 0.05);
      rig.leftLegPivot.rotation.set(-0.18, 0, -0.16);
      rig.leftShinPivot.rotation.set(0.24, 0, 0);
      rig.rightLegPivot.rotation.set(0.14, 0, 0.16);
      rig.rightShinPivot.rotation.set(0.18, 0, 0);
      rig.leftArmPivot.rotation.set(-0.42, 0.2, -0.42);
      rig.leftForearmPivot.rotation.set(-0.92, 0.28, 0);
      rig.rightArmPivot.rotation.set(-2.58 + cheer, -0.18, 0.26);
      rig.rightForearmPivot.rotation.set(-0.34, 0, 0);
    } else if (roundPose === 'defeat') {
      // Downed/KO kneeling pose: hunched forward, head bowed, one knee dropped
      const breathe = Math.sin(p.time * 3.1) * 0.025;
      bodyY = 0.52 - sinkY + breathe * 0.4;
      rig.bodyGroup.position.set(0, bodyY, 0);
      rig.torsoGroup.rotation.set(0.46 + breathe, 0.08, 0.06);
      rig.headGroup.rotation.set(0.42, -0.12, 0.08);
      rig.leftLegPivot.rotation.set(-0.92, 0, -0.16);
      rig.leftShinPivot.rotation.set(1.24, 0, 0);
      rig.rightLegPivot.rotation.set(-0.16, 0, 0.18);
      rig.rightShinPivot.rotation.set(1.12, 0, 0);
      rig.leftArmPivot.rotation.set(-0.48, 0, -0.34);
      rig.leftForearmPivot.rotation.set(-0.62, 0, 0);
      rig.rightArmPivot.rotation.set(-0.56, 0, 0.26);
      rig.rightForearmPivot.rotation.set(-0.74, 0, 0);
    } else if ((p.staggerTimer ?? 0) > 0) {
      // Directional hit recoil (torso/arms/head jolt away from impact side without locking movement)
      const wobble = Math.sin(p.time * 30) * 0.045;
      const stagFade = Math.min(1, (p.staggerTimer ?? 0) / 0.18);
      let sideBias = 0.0;
      if (typeof p.hitFromAngle === 'number') {
        const rel = _shortestAngleDiff(p.facingAngle, p.hitFromAngle);
        sideBias = Math.max(-1, Math.min(1, Math.sin(rel)));
      }
      bodyY -= 0.06 * stagFade;
      torsoLeanX = -0.36 * stagFade;
      rig.bodyGroup.position.set(wobble * 0.35 - sideBias * 0.05 * stagFade, bodyY, -0.04 * stagFade);
      rig.torsoGroup.rotation.set(torsoLeanX, -sideBias * 0.34 * stagFade + wobble, sideBias * 0.16 * stagFade);
      rig.headGroup.rotation.set(-0.32 * stagFade, sideBias * 0.24 * stagFade, wobble * 1.2);
      rig.leftArmPivot.rotation.set(-0.24, 0, -0.82 * stagFade - 0.2);
      rig.leftForearmPivot.rotation.set(-0.48, 0, 0);
      rig.rightArmPivot.rotation.set(-0.18, 0, 0.82 * stagFade + 0.2);
      rig.rightForearmPivot.rotation.set(-0.48, 0, 0);
      rig.leftLegPivot.rotation.set(-0.24, 0, -0.14);
      rig.leftShinPivot.rotation.set(0.38, 0, 0);
      rig.rightLegPivot.rotation.set(0.22, 0, 0.14);
      rig.rightShinPivot.rotation.set(0.32, 0, 0);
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

      // Grounded stride with visible energetic bounce & breathing rhythm
      bodyY += runBounce - windup * 0.045 - dodgeFactor * 0.05 + idleBreath * 0.55;
      torsoLeanX =
        0.09 +
        movingFactor * (0.24 + rig.leanFactor) +
        dashFactor * 0.34 +
        dodgeFactor * 0.24 -
        windup * 0.18 +
        atkT * (atkTier === 2 ? 0.32 : 0.24);
      torsoTwistY =
        stride * (0.22 + arenaStrideBoost * 0.08) +
        windup * -0.45 +
        dodgeFactor * 0.44 +
        (atkTier === 2 ? 0 : atkT * 0.58);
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
        -torsoLeanX * 0.52 + headRunBob + idleBreath * 0.9 - dodgeFactor * 0.08,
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

  // Frame-rate independent exponential damping for silky yet snappy anime pose pops
  const isTechCast = Boolean(p.techCastPhase && p.techCastPhase !== 'none');
  const isSnappyState =
    p.isDashing ||
    p.isJustDodging ||
    (p.staggerTimer ?? 0) > 0.02 ||
    p.attackAnimTimer > 0.02 ||
    isTechCast;
  const poseLambda = isTechCast ? 32 : isSnappyState ? 25 : 15;
  const blend = animState.init ? 1 - Math.exp(-poseLambda * effDt) : 1;

  animState.bodyX += (rig.bodyGroup.position.x - animState.bodyX) * blend;
  animState.bodyY += (rig.bodyGroup.position.y - animState.bodyY) * blend;
  animState.bodyZ += (rig.bodyGroup.position.z - animState.bodyZ) * blend;
  rig.bodyGroup.position.set(animState.bodyX, animState.bodyY, animState.bodyZ);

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

  // Ground shadow stays full-size since fighters walk grounded on the arena
  const shadowScale = 1.0 + hoverOffset * 0;
  rig.shadowMesh.scale.setScalar(shadowScale);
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
    ...ANIME_EYE_TEX_CACHE.values(),
    ...ANIME_MOUTH_TEX_CACHE.values(),
  ]);
  group.traverse((obj) => {
    const faceTexList = obj.userData?.__faceTextures as THREE.Texture[] | undefined;
    if (faceTexList) {
      for (const t of faceTexList) {
        const next = (FACE_TEX_REFCOUNTS.get(t) ?? 0) - 1;
        if (next <= 0) FACE_TEX_REFCOUNTS.delete(t);
        else FACE_TEX_REFCOUNTS.set(t, next);
      }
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
      if (m.map && !cachedTextures.has(m.map)) m.map.dispose();
      if (m.bumpMap && !cachedTextures.has(m.bumpMap)) m.bumpMap.dispose();
      if (m.gradientMap && !cachedTextures.has(m.gradientMap)) m.gradientMap.dispose();
      mat.dispose();
    }
  });
}
