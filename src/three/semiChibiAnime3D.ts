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

export type SemiChibiExpression = 'default' | 'attack' | 'hit' | 'fierce' | 'charge';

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
  materialsToFlash: THREE.MeshToonMaterial[];
  baseEmissiveColors: THREE.Color[];
  baseEmissiveIntensities: number[];
  expressionNodes: {
    eyeGroup: THREE.Group;
    leftBrow: THREE.Mesh;
    rightBrow: THREE.Mesh;
    mouthDefault: THREE.Mesh;
    mouthShout: THREE.Mesh;
    mouthGrimace: THREE.Mesh;
    mouthSmirk: THREE.Mesh;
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
  materialsToFlash: THREE.MeshToonMaterial[];
  baseEmissiveColors: THREE.Color[];
}

// ============================================================================
// PROCEDURAL DATATEXTURES (ZERO HTML <canvas> ELEMENT USED ANYWHERE)
// ============================================================================

const TOON_RAMP_CACHE = new Map<number, THREE.DataTexture>();
const GLOW_TEX_CACHE = new Map<string, THREE.DataTexture>();
const STONE_TEX_CACHE = new Map<string, THREE.DataTexture>();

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
    steps === 3 ? [102, 186, 255] : [88, 148, 206, 255];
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
  segU = 14,
  segV = 10
): THREE.BufferGeometry {
  const profile: Array<{ y: number; rx: number; rz: number }> = [];
  for (let i = 0; i <= segV; i += 1) {
    const t = i / segV;
    const phi = t * Math.PI;
    const s = Math.sin(phi);
    const c = -Math.cos(phi);
    profile.push({
      y: c * ry,
      rx: Math.max(0.001, s * rx),
      rz: Math.max(0.001, s * rz),
    });
  }
  return createSculptedLoftGeo(profile, segU);
}

export function createSculptedSpireGeo(
  baseRx: number,
  baseRz: number,
  height: number,
  sides = 6,
  curveBias = 0.04
): THREE.BufferGeometry {
  return createSculptedLoftGeo(
    [
      { y: 0, rx: baseRx, rz: baseRz, zOff: 0 },
      { y: height * 0.25, rx: baseRx * 0.92, rz: baseRz * 0.94, zOff: curveBias * 0.25 },
      { y: height * 0.65, rx: baseRx * 0.56, rz: baseRz * 0.6, zOff: curveBias * 0.65 },
      { y: height, rx: 0.004, rz: 0.004, zOff: curveBias },
    ],
    sides
  );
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
      ? 0.78
      : headShape === 'square_jaw'
      ? 1.06
      : headShape === 'slender_oval'
      ? 0.86
      : 0.94;
  const chinZ = headShape === 'sharp_v' ? 0.055 : 0.032;

  const profile: Array<{ y: number; rx: number; rz: number; zOff?: number }> = [
    { y: -0.27, rx: 0.02, rz: 0.02, zOff: chinZ * 0.9 },
    { y: -0.23, rx: 0.115 * jawWidth, rz: 0.115, zOff: chinZ },
    { y: -0.14, rx: 0.215 * jawWidth, rz: 0.198, zOff: 0.022 },
    { y: -0.02, rx: 0.258, rz: 0.235, zOff: 0.012 },
    { y: 0.1, rx: 0.264, rz: 0.242, zOff: 0 },
    { y: 0.2, rx: 0.228, rz: 0.218, zOff: -0.01 },
    { y: 0.265, rx: 0.135, rz: 0.132, zOff: -0.015 },
    { y: 0.295, rx: 0.015, rz: 0.015, zOff: -0.015 },
  ];

  const geo = createSculptedLoftGeo(profile, 18);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // Crisp anime front face plane + subtle cheek fullness + slight brow ridge
    if (z > 0.08 && y < 0.08 && y > -0.2) {
      z *= 0.94;
    }
    if (z > 0.12 && y >= 0.04 && y <= 0.13 && Math.abs(x) < 0.18) {
      z += 0.012;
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

function makeToonMat(
  colorHex: string,
  opts?: {
    steps?: 3 | 4;
    emissive?: string;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    side?: THREE.Side;
    trackFlash?: {
      mats: THREE.MeshToonMaterial[];
      colors: THREE.Color[];
      intensities: number[];
    };
  }
): THREE.MeshToonMaterial {
  const mat = new THREE.MeshToonMaterial({
    color: colorHex,
    gradientMap: getToonRampTexture(opts?.steps ?? 4),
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
  trackFlash: { mats: THREE.MeshToonMaterial[]; colors: THREE.Color[]; intensities: number[] }
): { hairPivot: THREE.Group; hairLocks: THREE.Object3D[] } {
  const hairPivot = new THREE.Group();
  const hairLocks: THREE.Object3D[] = [];
  const mainMat = makeToonMat(hairColor, { steps: 4, trackFlash });
  const tipMat = makeToonMat(secondaryColor || shadeColor(hairColor, 0.1), {
    steps: 4,
    trackFlash,
  });
  const shadeMat = makeToonMat(shadeColor(hairColor, -0.14), { steps: 3, trackFlash });

  if (style === 'bald' || style === 'freezer_dome') {
    if (style === 'freezer_dome') {
      const dome = new THREE.Mesh(
        createSculptedOrbGeo(0.23, 0.12, 0.21, 14, 8),
        makeToonMat(secondaryColor || '#7E22CE', { steps: 4, trackFlash })
      );
      dome.position.set(0, 0.17, -0.01);
      hairPivot.add(dome);
    }
    return { hairPivot, hairLocks };
  }

  // Sculpted cranial hair cap hugging upper skull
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
    useTip = false
  ) => {
    const spike = new THREE.Mesh(
      createSculptedSpireGeo(baseW, baseW * 0.72, len, 6, curve),
      useTip ? tipMat : mainMat
    );
    spike.position.set(px, py, pz);
    spike.rotation.set(rx, ry, rz);
    spike.userData.baseRotX = rx;
    spike.userData.baseRotY = ry;
    spike.userData.baseRotZ = rz;
    spike.castShadow = true;
    hairPivot.add(spike);
    if (sway) {
      hairLocks.push(spike);
    }
    return spike;
  };

  // Goku / Saiyan / Shonen wild spiky silhouettes (matching reference 1000174737.jpg)
  const isSaiyanSpiky =
    style === 'spiky_saiyan' ||
    style === 'spiky_ssj' ||
    style === 'ssj2_spiky' ||
    style === 'gohan_beast_hair' ||
    style === 'ichigo_spiky' ||
    style === 'spiky_naruto' ||
    style === 'broly_wild';

  if (isSaiyanSpiky) {
    const isSSJ = style === 'spiky_ssj' || style === 'ssj2_spiky' || stageIndex > 0;
    const extraTall = style === 'gohan_beast_hair' || style === 'ssj2_spiky' ? 1.24 : 1;

    // Reference Goku back/side spiky fan clusters
    const fanAngles = [-1.08, -0.68, -0.26, 0.24, 0.7, 1.12];
    fanAngles.forEach((ang, idx) => {
      const len = (0.34 + (idx % 2) * 0.08) * extraTall;
      addSpike(
        Math.sin(ang) * 0.17,
        0.18 + (1 - Math.abs(ang) * 0.45) * 0.08,
        -0.11 - Math.cos(ang) * 0.07,
        -0.55 - (idx % 2) * 0.18,
        0,
        -ang * 0.72,
        0.092,
        len,
        0.07,
        true,
        isSSJ && idx % 2 === 0
      );
    });

    // Lower nape & side spikes (distinctive Goku silhouette from behind)
    addSpike(-0.24, 0.07, -0.08, -0.35, 0, 1.18, 0.078, 0.28, 0.05, true);
    addSpike(0.24, 0.07, -0.08, -0.35, 0, -1.18, 0.078, 0.28, 0.05, true);
    addSpike(-0.18, -0.04, -0.18, -1.05, 0, 0.65, 0.068, 0.24, 0.04, true);
    addSpike(0.18, -0.04, -0.18, -1.05, 0, -0.65, 0.068, 0.24, 0.04, true);

    // Crown upright tufts
    addSpike(0, 0.24, -0.04, -0.18, 0, 0.08, 0.088, 0.34 * extraTall, 0.05, true, true);
    addSpike(-0.12, 0.22, 0.03, 0.12, 0, 0.42, 0.075, 0.27 * extraTall, 0.04, true);
    addSpike(0.12, 0.22, 0.03, 0.12, 0, -0.42, 0.075, 0.27 * extraTall, 0.04, true);

    // Signature sculpted anime bangs framing the face
    addSpike(-0.14, 0.15, 0.19, 2.35, 0, 0.28, 0.052, 0.22, 0.04, true);
    addSpike(-0.04, 0.17, 0.21, 2.42, 0, 0.08, 0.054, 0.24, 0.04, true, true);
    addSpike(0.06, 0.17, 0.21, 2.42, 0, -0.12, 0.054, 0.23, 0.04, true);
    addSpike(0.15, 0.15, 0.19, 2.35, 0, -0.3, 0.05, 0.21, 0.04, true);
  } else if (style === 'vegeta_flame' || style === 'gojo_tall' || style === 'rengoku_flame' || style === 'tall_gon') {
    const heightScale = style === 'tall_gon' ? 1.55 : style === 'vegeta_flame' ? 1.2 : 1.05;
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
    addSpike(-0.08, 0.14, 0.21, 2.45, 0, 0.16, 0.045, 0.18, 0.03);
    addSpike(0.08, 0.14, 0.21, 2.45, 0, -0.16, 0.045, 0.18, 0.03);
  } else if (style === 'long_wild' || style === 'madara_mane' || style === 'mitsuri_braids' || style === 'twintails') {
    const count = style === 'twintails' ? 2 : 5;
    for (let i = 0; i < count; i += 1) {
      const frac = count === 2 ? (i === 0 ? -1 : 1) : (i - 2) * 0.52;
      const lock = new THREE.Mesh(
        createSculptedLoftGeo(
          [
            { y: 0, rx: 0.032, rz: 0.028 },
            { y: 0.25, rx: 0.072, rz: 0.055 },
            { y: 0.56, rx: 0.068, rz: 0.05 },
          ],
          8
        ),
        i === 0 || i === count - 1 ? tipMat : mainMat
      );
      lock.position.set(frac * 0.19, 0.12, style === 'twintails' ? -0.08 : -0.2);
      lock.rotation.x = Math.PI - 0.18;
      lock.rotation.z = frac * 0.25;
      lock.userData.baseRotX = lock.rotation.x;
      lock.userData.baseRotZ = lock.rotation.z;
      hairPivot.add(lock);
      hairLocks.push(lock);
    }
    addSpike(-0.1, 0.14, 0.2, 2.38, 0, 0.18, 0.05, 0.2, 0.03, true);
    addSpike(0.1, 0.14, 0.2, 2.38, 0, -0.18, 0.05, 0.2, 0.03, true);
  } else if (style === 'ponytail' || style === 'topknot') {
    const tail = new THREE.Mesh(
      createSculptedSpireGeo(0.075, 0.065, 0.42, 7, 0.08),
      tipMat
    );
    tail.position.set(0, 0.19, -0.24);
    tail.rotation.x = -2.25;
    tail.userData.baseRotX = tail.rotation.x;
    tail.userData.baseRotZ = tail.rotation.z;
    hairPivot.add(tail);
    hairLocks.push(tail);
    addSpike(-0.08, 0.15, 0.2, 2.4, 0, 0.15, 0.048, 0.19, 0.03, true);
    addSpike(0.08, 0.15, 0.2, 2.4, 0, -0.15, 0.048, 0.19, 0.03, true);
  } else {
    // Sleek anime swept/bob/undercut layered locks (Levi, Tanjiro, Sasuke, Jinwoo, Naruto, Luffy, etc.)
    for (let i = -2; i <= 2; i += 1) {
      const ang = i * 0.36;
      addSpike(
        Math.sin(ang) * 0.15,
        0.16,
        -0.14 - Math.cos(ang) * 0.05,
        -0.95 - (Math.abs(i) % 2) * 0.18,
        0,
        -ang * 0.55,
        0.076,
        0.26 + (i === 0 ? 0.05 : 0),
        0.04,
        true
      );
    }
    // Swept bangs
    for (let b = -2; b <= 2; b += 1) {
      const bx = b * 0.072;
      addSpike(
        bx,
        0.14,
        0.205 - Math.abs(b) * 0.012,
        2.32 + (b % 2) * 0.08,
        0,
        -b * 0.16,
        0.048,
        0.19 - Math.abs(b) * 0.015,
        0.03,
        true,
        charId === 'luffy' && b === 0
      );
    }
    if (style === 'sasuke_duckbutt') {
      addSpike(0, 0.19, -0.16, -0.82, 0, 0, 0.105, 0.36, 0.08, true);
    }
  }

  // Subtle anisotropic-feel rim highlight sheen locks along upper crown to break flat silhouettes
  const sheenMat = makeToonMat(shadeColor(secondaryColor || hairColor, 0.24), {
    steps: 4,
    emissive: secondaryColor || hairColor,
    emissiveIntensity: stageIndex > 0 ? 0.18 : 0.06,
    trackFlash,
  });
  for (const s of [-1, 1] as const) {
    const sheen = new THREE.Mesh(
      createSculptedSpireGeo(0.032, 0.022, 0.18, 5, 0.035),
      sheenMat
    );
    sheen.position.set(s * 0.085, 0.235, 0.115);
    sheen.rotation.set(1.05, s * 0.22, -s * 0.48);
    sheen.userData.baseRotX = sheen.rotation.x;
    sheen.userData.baseRotZ = sheen.rotation.z;
    hairPivot.add(sheen);
    hairLocks.push(sheen);
  }

  return { hairPivot, hairLocks };
}

// ============================================================================
// SCULPTED 3D ANIME EXPRESSIVE FACE & HEADGEAR
// ============================================================================

const ANIME_EYE_TEX_CACHE = new Map<string, THREE.DataTexture>();

function getAnimeEyeDataTexture(
  eyeColor: string,
  eyeShape: ChibiEyeShape | undefined,
  side: -1 | 1
): THREE.DataTexture {
  const key = `eye_${eyeColor}_${eyeShape || 'default'}_${side}`;
  const cached = ANIME_EYE_TEX_CACHE.get(key);
  if (cached) return cached;

  const w = 128;
  const h = 96;
  const data = new Uint8Array(w * h * 4);
  const cIris = new THREE.Color(eyeColor || '#1E293B');
  const cIrisDark = cIris.clone().multiplyScalar(0.32);
  const cIrisBright = cIris.clone().lerp(new THREE.Color('#E0F2FE'), 0.45);
  const isNarrow = eyeShape === 'cool' || eyeShape === 'deadpan';
  const isFierce = eyeShape === 'fierce' || eyeShape === 'demon';
  const isWide = eyeShape === 'wide';

  for (let py = 0; py < h; py += 1) {
    // GL DataTexture v=0 is bottom -> map ny in [-1, 1] bottom-to-top
    const ny = (py / (h - 1)) * 2 - 1;
    for (let px = 0; px < w; px += 1) {
      // Flip X so inner corner always faces center of nose
      const rawNx = (px / (w - 1)) * 2 - 1;
      const nx = side === -1 ? rawNx : -rawNx; // nx = +1 is inner (nose) side, -1 is outer corner

      // Slanted almond eye contour (tapered inner/outer corners, flatter sharp upper lid)
      const tilt = isFierce ? -0.18 : isNarrow ? -0.06 : -0.1;
      const ySlanted = ny - nx * tilt;
      const halfSpan = 0.86;
      const t = Math.max(0, 1 - Math.pow(Math.abs(nx) / halfSpan, 1.85));
      const topLid = (isWide ? 0.68 : isNarrow ? 0.4 : isFierce ? 0.5 : 0.56) * Math.pow(t, 0.62);
      const botLid = -(isWide ? 0.58 : isNarrow ? 0.34 : isFierce ? 0.44 : 0.48) * Math.pow(t, 0.72);
      const lashThick = (isFierce ? 0.19 : 0.15) * (0.6 + 0.55 * (1 - Math.max(0, nx)));

      const idx = (py * w + px) * 4;
      const inOuterWing =
        nx < -0.58 &&
        nx > -0.98 &&
        ySlanted >= topLid - lashThick * 0.6 &&
        ySlanted <= topLid + 0.12 - (-nx - 0.58) * 0.35;

      if (Math.abs(nx) <= halfSpan && ySlanted <= topLid && ySlanted >= botLid) {
        const isUpperLash = ySlanted >= topLid - lashThick;
        const isLowerLash = ySlanted <= botLid + 0.055 && Math.abs(nx) < 0.74;
        if (isUpperLash || isLowerLash) {
          data[idx] = 10;
          data[idx + 1] = 12;
          data[idx + 2] = 22;
          data[idx + 3] = 255;
        } else {
          // Base crisp white sclera with cool soft shadow right beneath upper eyelid
          const lidShadow = Math.min(1, Math.max(0, (topLid - lashThick - ySlanted) / 0.24));
          let r = 232 + lidShadow * 20;
          let g = 238 + lidShadow * 15;
          let b = 248 + lidShadow * 7;

          // Slightly inward-set sharp iris/pupil
          const ix = (nx - 0.06) / (isWide ? 0.34 : 0.3);
          const iy = (ySlanted + 0.02) / (isWide ? 0.48 : 0.44);
          const iDist = Math.hypot(ix, iy);
          if (iDist <= 1.0) {
            if (iDist > 0.86) {
              // Crisp dark iris outer ink ring
              r = 14;
              g = 18;
              b = 32;
            } else {
              // Vertical gradient iris (dark top -> vibrant color -> bright bottom crescent)
              const vGrad = Math.max(0, Math.min(1, (iy + 0.9) / 1.8));
              const irisMix = vGrad < 0.34 ? cIrisBright : vGrad > 0.7 ? cIrisDark : cIris;
              const blend =
                vGrad < 0.34
                  ? cIrisBright.clone().lerp(cIris, vGrad / 0.34)
                  : vGrad > 0.7
                  ? cIris.clone().lerp(cIrisDark, (vGrad - 0.7) / 0.3)
                  : irisMix;
              r = Math.round(blend.r * 255);
              g = Math.round(blend.g * 255);
              b = Math.round(blend.b * 255);

              // Sharp oval/vertical anime pupil
              const pDist = Math.hypot(ix / 0.4, (iy - 0.04) / 0.48);
              if (pDist < 1.0) {
                r = 8;
                g = 10;
                b = 18;
              }
            }
            // Small crisp primary catchlight (upper outer side) + tiny secondary dot
            const h1 = Math.hypot((ix + 0.36) / 0.2, (iy - 0.42) / 0.16);
            const h2 = Math.hypot((ix - 0.32) / 0.11, (iy + 0.32) / 0.1);
            if (h1 < 1.0 || h2 < 1.0) {
              r = 255;
              g = 255;
              b = 255;
            }
          }

          data[idx] = Math.min(255, Math.max(0, Math.round(r)));
          data[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
          data[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
          data[idx + 3] = 255;
        }
      } else if (inOuterWing) {
        data[idx] = 10;
        data[idx + 1] = 12;
        data[idx + 2] = 22;
        data[idx + 3] = 255;
      } else {
        data[idx] = 0;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
        data[idx + 3] = 0;
      }
    }
  }

  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  ANIME_EYE_TEX_CACHE.set(key, tex);
  return tex;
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
  trackFlash: { mats: THREE.MeshToonMaterial[]; colors: THREE.Color[]; intensities: number[] }
): SemiChibiRig3D['expressionNodes'] & { faceRoot: THREE.Group } {
  const faceRoot = new THREE.Group();
  const eyeGroup = new THREE.Group();
  faceRoot.add(eyeGroup);

  const browMat = makeToonMat('#111827', { steps: 3 });
  const mouthMat = makeToonMat('#450A0A', { steps: 3 });
  const teethMat = makeToonMat('#F8FAFC', { steps: 3 });

  const eyeW = 0.132;
  const eyeH = eyeShape === 'wide' ? 0.104 : eyeShape === 'cool' || eyeShape === 'deadpan' ? 0.08 : 0.092;
  const eyeY = -0.022;
  const eyeZ = 0.214;
  const eyeSpread = 0.094;
  const curvedEyeGeo = createCurvedEyePlaneGeo(eyeW, eyeH, 0.019);

  for (const side of [-1, 1] as const) {
    const eyeTex = getAnimeEyeDataTexture(eyeColor, eyeShape, side);
    const eyeMat = new THREE.MeshBasicMaterial({
      map: eyeTex,
      transparent: true,
      alphaTest: 0.15,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const eyePlane = new THREE.Mesh(curvedEyeGeo, eyeMat);
    eyePlane.position.set(side * eyeSpread, eyeY, eyeZ);
    eyePlane.rotation.y = side * 0.22;
    eyePlane.rotation.x = 0.03;
    eyePlane.userData.isAnimeFaceDetail = true;
    eyeGroup.add(eyePlane);
  }

  // Subtle sculpted anime nose ridge (no blob protrusion)
  const nose = new THREE.Mesh(
    createSculptedSpireGeo(0.013, 0.012, 0.028, 4, 0.008),
    makeToonMat(shadeColor(skinColor, -0.09), { steps: 3, trackFlash })
  );
  nose.rotation.x = Math.PI * 0.38;
  nose.position.set(0, -0.072, 0.232);
  nose.userData.isAnimeFaceDetail = true;
  faceRoot.add(nose);

  // Expressive Flush Angled Brows
  const leftBrow = new THREE.Mesh(
    createSculptedSlabGeo(0.105, 0.015, 0.012, 0.002, 0.004),
    browMat
  );
  leftBrow.position.set(-eyeSpread, 0.041, 0.222);
  leftBrow.rotation.set(0, -0.2, -0.22);
  leftBrow.userData.isAnimeFaceDetail = true;
  faceRoot.add(leftBrow);

  const rightBrow = new THREE.Mesh(
    createSculptedSlabGeo(0.105, 0.015, 0.012, 0.002, 0.004),
    browMat
  );
  rightBrow.position.set(eyeSpread, 0.041, 0.222);
  rightBrow.rotation.set(0, 0.2, 0.22);
  rightBrow.userData.isAnimeFaceDetail = true;
  faceRoot.add(rightBrow);

  // Flush 3D Mouth Variants (Default neutral, Shout on attack/charge, Grimace on hit, Smirk fierce)
  const mouthDefault = new THREE.Mesh(
    createSculptedSlabGeo(0.068, 0.01, 0.008, 0.002, 0.003),
    browMat
  );
  mouthDefault.position.set(0, -0.145, 0.214);
  mouthDefault.userData.isAnimeFaceDetail = true;
  faceRoot.add(mouthDefault);

  const mouthShout = new THREE.Mesh(
    createSculptedOrbGeo(0.044, 0.032, 0.01, 10, 6),
    mouthMat
  );
  mouthShout.position.set(0, -0.148, 0.214);
  mouthShout.userData.isAnimeFaceDetail = true;
  const shoutTeeth = new THREE.Mesh(
    createSculptedSlabGeo(0.052, 0.012, 0.008, 0.001, 0.002),
    teethMat
  );
  shoutTeeth.position.set(0, 0.016, 0.006);
  shoutTeeth.userData.isAnimeFaceDetail = true;
  mouthShout.add(shoutTeeth);
  mouthShout.visible = false;
  faceRoot.add(mouthShout);

  const mouthGrimace = new THREE.Mesh(
    createSculptedSlabGeo(0.082, 0.018, 0.009, 0.002, 0.003),
    teethMat
  );
  mouthGrimace.position.set(0, -0.148, 0.214);
  mouthGrimace.userData.isAnimeFaceDetail = true;
  mouthGrimace.visible = false;
  faceRoot.add(mouthGrimace);

  const mouthSmirk = new THREE.Mesh(
    createSculptedSlabGeo(0.072, 0.011, 0.008, 0.002, 0.003),
    browMat
  );
  mouthSmirk.position.set(0.012, -0.142, 0.214);
  mouthSmirk.rotation.z = 0.16;
  mouthSmirk.userData.isAnimeFaceDetail = true;
  mouthSmirk.visible = false;
  faceRoot.add(mouthSmirk);

  // Facial scars / whiskers / marks
  if (facialMark === 'whiskers' || facialMark === 'kurama_whiskers') {
    const wMat = makeToonMat('#1F2937', { steps: 3 });
    for (const s of [-1, 1] as const) {
      for (let k = -1; k <= 1; k += 1) {
        const line = new THREE.Mesh(createSculptedSlabGeo(0.052, 0.007, 0.005, 0.001, 0.002), wMat);
        line.position.set(s * 0.142, -0.075 + k * 0.022, 0.205);
        line.rotation.y = s * 0.42;
        line.rotation.z = s * k * 0.12;
        line.userData.isAnimeFaceDetail = true;
        faceRoot.add(line);
      }
    }
  } else if (facialMark === 'luffy_scar' || facialMark === 'scar' || facialMark === 'zoro_scar') {
    const scar = new THREE.Mesh(
      createSculptedSlabGeo(0.011, 0.068, 0.006, 0.001, 0.002),
      makeToonMat('#991B1B', { steps: 3 })
    );
    scar.position.set(facialMark === 'luffy_scar' ? -0.095 : 0.095, -0.04, 0.228);
    scar.rotation.z = 0.15;
    scar.userData.isAnimeFaceDetail = true;
    faceRoot.add(scar);
  }

  return {
    faceRoot,
    eyeGroup,
    leftBrow,
    rightBrow,
    mouthDefault,
    mouthShout,
    mouthGrimace,
    mouthSmirk,
    current: 'default',
  };
}

export function applySemiChibiExpression3D(
  rig: SemiChibiRig3D,
  expression: SemiChibiExpression
): void {
  if (rig.expressionNodes.current === expression) return;
  rig.expressionNodes.current = expression;
  const { leftBrow, rightBrow, mouthDefault, mouthShout, mouthGrimace, mouthSmirk, eyeGroup } =
    rig.expressionNodes;

  mouthDefault.visible = expression === 'default';
  mouthShout.visible = expression === 'attack' || expression === 'charge';
  mouthGrimace.visible = expression === 'hit';
  mouthSmirk.visible = expression === 'fierce';

  if (expression === 'attack' || expression === 'charge') {
    leftBrow.rotation.z = -0.34;
    rightBrow.rotation.z = 0.34;
    leftBrow.position.y = 0.034;
    rightBrow.position.y = 0.034;
    eyeGroup.scale.set(1, 0.88, 1);
  } else if (expression === 'hit') {
    leftBrow.rotation.z = 0.28;
    rightBrow.rotation.z = -0.28;
    leftBrow.position.y = 0.048;
    rightBrow.position.y = 0.048;
    eyeGroup.scale.set(1.06, 0.68, 1);
  } else if (expression === 'fierce') {
    leftBrow.rotation.z = -0.28;
    rightBrow.rotation.z = 0.28;
    leftBrow.position.y = 0.038;
    rightBrow.position.y = 0.038;
    eyeGroup.scale.set(1, 0.92, 1);
  } else {
    leftBrow.rotation.z = -0.16;
    rightBrow.rotation.z = 0.16;
    leftBrow.position.y = 0.042;
    rightBrow.position.y = 0.042;
    eyeGroup.scale.set(1, 1, 1);
  }
}

function addHeadgear3D(
  headGroup: THREE.Group,
  headgear: ChibiHeadgear,
  primaryColor: string,
  secondaryColor: string,
  trackFlash: { mats: THREE.MeshToonMaterial[]; colors: THREE.Color[]; intensities: number[] }
): void {
  if (headgear === 'none') return;
  const accentMat = makeToonMat(secondaryColor, { steps: 4, trackFlash });
  const metalMat = makeToonMat('#CBD5E1', { steps: 4, trackFlash });

  if (headgear === 'headband') {
    const band = new THREE.Mesh(
      createSculptedRingGeo(0.258, 0.026, 20, 1.3),
      makeToonMat(primaryColor, { steps: 3, trackFlash })
    );
    band.position.y = 0.095;
    headGroup.add(band);
    const plate = new THREE.Mesh(
      createSculptedSlabGeo(0.19, 0.068, 0.028, 0.008, 0.012),
      metalMat
    );
    plate.position.set(0, 0.095, 0.252);
    headGroup.add(plate);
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
  } else if (headgear === 'goggles' || headgear === 'sunglasses') {
    for (const s of [-1, 1] as const) {
      const lens = new THREE.Mesh(
        createSculptedSlabGeo(0.095, 0.058, 0.025, 0.008, 0.018),
        makeToonMat(headgear === 'sunglasses' ? '#111827' : '#38BDF8', { steps: 3, trackFlash })
      );
      lens.position.set(s * 0.088, headgear === 'goggles' ? 0.1 : -0.022, 0.242);
      headGroup.add(lens);
    }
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
  trackFlash: { mats: THREE.MeshToonMaterial[]; colors: THREE.Color[]; intensities: number[] },
  equippedAccessories: AnimeAccessoryDef[]
): void {
  const accentMat = makeToonMat(trimColor || secondaryColor, { steps: 4, trackFlash });
  const darkMetal = makeToonMat('#1E293B', { steps: 4, trackFlash });
  const bladeMat = makeToonMat('#E2E8F0', { steps: 4, emissive: '#94A3B8', emissiveIntensity: 0.14, trackFlash });

  // Flowing obi / belt tails or haori coat flaps matching reference 1000174737.jpg
  const isMartialGi = outfitStyle === 'gi_orange' || outfitStyle === 'gi_purple' || charId === 'goku';
  if (isMartialGi || outfitStyle === 'shihakusho' || outfitStyle === 'sage_robe') {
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
    const cape = new THREE.Mesh(
      createSculptedSlabGeo(0.44, 0.54, 0.032, 0.01, 0.02),
      makeToonMat(secondaryColor, { steps: 4, trackFlash })
    );
    cape.position.set(0, -0.08, -0.19);
    cape.rotation.x = 0.22;
    backPivot.add(cape);
    clothPanels.push(cape);
  } else if (backGear === 'sword' || backGear === 'dual_swords' || backGear === 'katana_3') {
    const angles = backGear === 'sword' ? [0.45] : [-0.45, 0.45];
    angles.forEach((ang, idx) => {
      const sheath = new THREE.Mesh(
        createSculptedBladeGeo(0.76, 0.06, 0.03),
        idx % 2 === 0 ? darkMetal : bladeMat
      );
      sheath.position.set(0, -0.08, -0.17);
      sheath.rotation.z = ang;
      backPivot.add(sheath);
    });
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
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.18, -0.15),
      new THREE.Vector3(0.16, -0.16, -0.34),
      new THREE.Vector3(0.28, 0.02, -0.3),
      new THREE.Vector3(0.18, 0.18, -0.22),
    ]);
    const tail = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 14, 0.028, 6, false),
      makeToonMat('#78350F', { steps: 3, trackFlash })
    );
    backPivot.add(tail);
    clothPanels.push(tail);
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
  trackFlash: { mats: THREE.MeshToonMaterial[]; colors: THREE.Color[]; intensities: number[] }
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
    mats: THREE.MeshToonMaterial[];
    colors: THREE.Color[];
    intensities: number[];
  } = { mats: [], colors: [], intensities: [] };

  const root = new THREE.Group();
  const proceduralGroup = new THREE.Group();
  root.add(proceduralGroup);

  const auraColor = profile.trimColor || profile.auraColor || '#38BDF8';
  const skinMat = makeToonMat(profile.skinColor || '#F2C094', { steps: 4, trackFlash });
  const primaryMat = makeToonMat(profile.primaryColor || '#F97316', { steps: 4, trackFlash });
  const secondaryMat = makeToonMat(profile.secondaryColor || '#1E3A8A', { steps: 4, trackFlash });
  const trimMat = makeToonMat(profile.trimColor || '#38BDF8', { steps: 4, trackFlash });
  const bootMat = makeToonMat('#111827', { steps: 3, trackFlash });

  const buildFactor =
    profile.bodyBuild === 'muscular' || profile.bulky
      ? 1.16
      : profile.bodyBuild === 'slender'
      ? 0.88
      : profile.bodyBuild === 'compact'
      ? 0.94
      : 1.0;

  // Ground contact shadow + cel aura ring (0 primitives, 0 canvas)
  const shadowMesh = new THREE.Mesh(
    createSculptedDiscPlateGeo(0.56 * buildFactor, 0.56 * buildFactor, 0.008, 18),
    new THREE.MeshBasicMaterial({
      map: getSoftShadowDataTexture(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  shadowMesh.position.y = 0.012;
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

  // Pelvis / Hips (sculpted loft, no box/cylinder)
  const pelvisMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: -0.14, rx: 0.165 * buildFactor, rz: 0.132 },
        { y: -0.06, rx: 0.175 * buildFactor, rz: 0.142 },
        { y: 0.02, rx: 0.155 * buildFactor, rz: 0.128 },
      ],
      12
    ),
    primaryMat
  );
  pelvisMesh.castShadow = true;
  torsoGroup.add(pelvisMesh);

  // Waist / Obi Belt wrap + dimensional front buckle/knot
  const beltMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: -0.025, rx: 0.16 * buildFactor, rz: 0.135 },
        { y: 0.072, rx: 0.168 * buildFactor, rz: 0.14 },
      ],
      14
    ),
    secondaryMat
  );
  beltMesh.castShadow = true;
  torsoGroup.add(beltMesh);

  const bucklePlate = new THREE.Mesh(
    createSculptedSlabGeo(0.092 * buildFactor, 0.068, 0.036, 0.008, 0.014),
    trimMat
  );
  bucklePlate.position.set(0, 0.024, 0.136);
  torsoGroup.add(bucklePlate);

  // Heroic V-Tapered Athletic Chest & Sculpted Pectoral Planes
  const chestMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: 0.05, rx: 0.142 * buildFactor, rz: 0.118 },
        { y: 0.19, rx: 0.232 * buildFactor, rz: 0.156 },
        { y: 0.35, rx: 0.272 * buildFactor, rz: 0.168 },
        { y: 0.435, rx: 0.172 * buildFactor, rz: 0.122 },
      ],
      14
    ),
    primaryMat
  );
  chestMesh.castShadow = true;
  torsoGroup.add(chestMesh);

  for (const s of [-1, 1] as const) {
    const pec = new THREE.Mesh(
      createSculptedOrbGeo(0.098 * buildFactor, 0.068, 0.054, 8, 5),
      profile.outfitStyle === 'saiyan_armor' ? trimMat : primaryMat
    );
    pec.position.set(s * 0.094 * buildFactor, 0.262, 0.132);
    pec.rotation.y = s * -0.18;
    torsoGroup.add(pec);
  }

  // Undershirt / Gi collar V-neck & chest trim
  const collarMesh = new THREE.Mesh(
    createSculptedRingGeo(0.128 * buildFactor, 0.032, 14, 0.85),
    secondaryMat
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

  // Head Group (heroic fighting anime proportions: sharper silhouette, slightly slimmer head)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.69, 0.014);
  headGroup.scale.setScalar(0.91);
  torsoGroup.add(headGroup);

  const headMesh = new THREE.Mesh(
    createSculptedAnimeHeadGeo(profile.headShape || 'balanced'),
    skinMat
  );
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Sculpted Anime Ears
  for (const s of [-1, 1] as const) {
    const ear = new THREE.Mesh(
      createSculptedOrbGeo(0.03, 0.052, 0.024, 8, 5),
      skinMat
    );
    ear.position.set(s * 0.252, -0.02, -0.01);
    ear.rotation.z = s * -0.18;
    ear.userData.isAnimeFaceDetail = true;
    headGroup.add(ear);
  }

  // Face + Expressions
  const faceData = buildExpressiveFace(
    profile.eyeShape,
    profile.eyeColor || '#0F172A',
    profile.skinColor || '#F2C094',
    profile.facialMark,
    trackFlash
  );
  headGroup.add(faceData.faceRoot);

  // Multi-layered Hair
  const { hairPivot, hairLocks } = buildStylizedHairGroup(
    profile.hairStyle,
    profile.hairColor || '#111827',
    profile.hairSecondaryColor,
    charId,
    stageIndex,
    trackFlash
  );
  headGroup.add(hairPivot);

  // Headgear
  addHeadgear3D(
    headGroup,
    profile.headgear,
    profile.primaryColor || '#F97316',
    profile.secondaryColor || '#1E3A8A',
    trackFlash
  );

  // Articulated Upper + Lower Arms (Shoulder -> Upper Arm -> Elbow Pivot -> Forearm + Gauntlet/Wristband + Fist)
  const buildArm = (side: -1 | 1) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * (0.278 * buildFactor), 0.348, 0.01);
    torsoGroup.add(shoulderPivot);

    const shoulderCap = new THREE.Mesh(
      createSculptedOrbGeo(0.106 * buildFactor, 0.094, 0.096, 10, 6),
      profile.outfitStyle === 'saiyan_armor' ? trimMat : primaryMat
    );
    shoulderCap.castShadow = true;
    shoulderPivot.add(shoulderCap);

    // Sculpted deltoid/bicep ridge for crisp shonen silhouette
    const deltoidAccent = new THREE.Mesh(
      createSculptedRingGeo(0.072 * buildFactor, 0.016, 10, 0.65),
      secondaryMat
    );
    deltoidAccent.position.set(0, -0.055, 0);
    shoulderPivot.add(deltoidAccent);

    const upperArm = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.22, rx: 0.056 * buildFactor, rz: 0.056 * buildFactor },
          { y: -0.1, rx: 0.074 * buildFactor, rz: 0.071 * buildFactor },
          { y: 0, rx: 0.075 * buildFactor, rz: 0.072 * buildFactor },
        ],
        10
      ),
      profile.outfitStyle === 'gi_orange' && charId === 'goku' ? skinMat : primaryMat
    );
    upperArm.castShadow = true;
    shoulderPivot.add(upperArm);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.22, 0);
    shoulderPivot.add(forearmPivot);

    const elbowJoint = new THREE.Mesh(
      createSculptedOrbGeo(0.056 * buildFactor, 0.054, 0.056, 8, 5),
      skinMat
    );
    forearmPivot.add(elbowJoint);

    const forearm = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.2, rx: 0.049 * buildFactor, rz: 0.049 * buildFactor },
          { y: -0.09, rx: 0.062 * buildFactor, rz: 0.059 * buildFactor },
          { y: 0, rx: 0.056 * buildFactor, rz: 0.055 * buildFactor },
        ],
        10
      ),
      skinMat
    );
    forearm.castShadow = true;
    forearmPivot.add(forearm);

    const wristband = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.198, rx: 0.058 * buildFactor, rz: 0.058 * buildFactor },
          { y: -0.102, rx: 0.063 * buildFactor, rz: 0.063 * buildFactor },
        ],
        10
      ),
      secondaryMat
    );
    forearmPivot.add(wristband);

    const wristRim = new THREE.Mesh(
      createSculptedRingGeo(0.063 * buildFactor, 0.011, 10, 0.7),
      trimMat
    );
    wristRim.position.y = -0.105;
    forearmPivot.add(wristRim);

    const hand = new THREE.Mesh(
      createSculptedOrbGeo(0.066 * buildFactor, 0.07, 0.07, 10, 6),
      profile.outfitStyle === 'saiyan_armor' ? bootMat : skinMat
    );
    hand.position.set(0, -0.235, 0.01);
    hand.castShadow = true;
    forearmPivot.add(hand);

    return { shoulderPivot, forearmPivot, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const handWeaponPivot = new THREE.Group();
  handWeaponPivot.position.set(0, -0.23, 0.03);
  rightArm.forearmPivot.add(handWeaponPivot);
  addHandItem3D(handWeaponPivot, profile.handItem, auraColor, trackFlash);

  // Articulated Upper + Lower Legs (Hip -> Thigh -> Knee Pivot -> Shin + Martial Boot)
  const buildLeg = (side: -1 | 1) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * (0.118 * buildFactor), -0.12, 0);
    bodyGroup.add(hipPivot);

    const thigh = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.28, rx: 0.088 * buildFactor, rz: 0.088 * buildFactor },
          { y: -0.14, rx: 0.118 * buildFactor, rz: 0.112 * buildFactor },
          { y: 0, rx: 0.106 * buildFactor, rz: 0.102 * buildFactor },
        ],
        12
      ),
      primaryMat
    );
    thigh.castShadow = true;
    hipPivot.add(thigh);

    const shinPivot = new THREE.Group();
    shinPivot.position.set(0, -0.28, 0);
    hipPivot.add(shinPivot);

    const kneePad = new THREE.Mesh(
      createSculptedOrbGeo(0.08 * buildFactor, 0.072, 0.082, 10, 6),
      primaryMat
    );
    shinPivot.add(kneePad);

    const shin = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.24, rx: 0.068 * buildFactor, rz: 0.072 * buildFactor },
          { y: -0.1, rx: 0.084 * buildFactor, rz: 0.086 * buildFactor },
          { y: 0, rx: 0.082 * buildFactor, rz: 0.082 * buildFactor },
        ],
        12
      ),
      secondaryMat
    );
    shin.castShadow = true;
    shinPivot.add(shin);

    // Boot trim band (iconic martial anime boot cuff)
    const bootCuff = new THREE.Mesh(
      createSculptedRingGeo(0.078 * buildFactor, 0.018, 12, 0.9),
      trimMat
    );
    bootCuff.position.y = -0.11;
    shinPivot.add(bootCuff);

    const foot = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.315, rx: 0.08 * buildFactor, rz: 0.128, zOff: 0.044 },
          { y: -0.255, rx: 0.072 * buildFactor, rz: 0.104, zOff: 0.032 },
          { y: -0.22, rx: 0.066 * buildFactor, rz: 0.076, zOff: 0.01 },
        ],
        12
      ),
      bootMat
    );
    foot.castShadow = true;
    shinPivot.add(foot);

    // Distinct sole tread ledge anchoring boots visually to floorY
    const soleLedge = new THREE.Mesh(
      createSculptedSlabGeo(0.146 * buildFactor, 0.022, 0.235, 0.005, 0.026),
      trimMat
    );
    soleLedge.position.set(0, -0.308, 0.044);
    shinPivot.add(soleLedge);

    return { hipPivot, shinPivot };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Back Gear & Swaying Cloth (plus subtle layered side tunic/jacket panels for inertia)
  const backGearPivot = new THREE.Group();
  backGearPivot.position.set(0, 0.24, 0);
  torsoGroup.add(backGearPivot);

  const clothPanels: THREE.Object3D[] = [];
  for (const s of [-1, 1] as const) {
    const hemPanel = new THREE.Mesh(
      createSculptedSlabGeo(0.11 * buildFactor, 0.21, 0.026, 0.008, 0.015),
      s === -1 ? secondaryMat : primaryMat
    );
    hemPanel.position.set(s * 0.155 * buildFactor, -0.095, -0.035);
    hemPanel.rotation.z = s * 0.18;
    hemPanel.castShadow = true;
    torsoGroup.add(hemPanel);
    clothPanels.push(hemPanel);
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
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  auraShell.position.y = 0.95;
  auraShell.visible = false;
  proceduralGroup.add(auraShell);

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
    chargeOrb,
    shadowMesh,
    roleHalo,
    isBoss,
    isElite,
    isPlayer,
    charId,
    hover: profile.hover,
    bobSpeed: profile.bobSpeed || 3.4,
    bobAmp: profile.bobAmp || 0.04,
    leanFactor: profile.leanFactor || 0.12,
    baseScale,
    materialsToFlash: trackFlash.mats,
    baseEmissiveColors: trackFlash.colors,
    baseEmissiveIntensities: trackFlash.intensities,
    expressionNodes: {
      eyeGroup: faceData.eyeGroup,
      leftBrow: faceData.leftBrow,
      rightBrow: faceData.rightBrow,
      mouthDefault: faceData.mouthDefault,
      mouthShout: faceData.mouthShout,
      mouthGrimace: faceData.mouthGrimace,
      mouthSmirk: faceData.mouthSmirk,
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

export function animateSemiChibiRig3D(rig: SemiChibiRig3D, p: SemiChibiAnimParams): void {
  const speed = Math.hypot(p.vx, p.vy);
  const movingFactor = Math.min(1, speed / 95);
  const sinkY = p.sinkY ?? 0;

  // Facing orientation (+Z is model front; atan2(vx, vz) aligns with 2D world facingAngle)
  rig.proceduralGroup.rotation.y = Math.PI * 0.5 - p.facingAngle;

  // 3D Face Expression State
  const overheadActive = (p.overheadOrbTimer ?? 0) > 0.02;
  if (p.hitFlashTimer > 0.02 || (p.staggerTimer ?? 0) > 0.02) {
    applySemiChibiExpression3D(rig, 'hit');
  } else if (p.isChargingKi || (p.transformTimer ?? 0) > 0 || overheadActive) {
    applySemiChibiExpression3D(rig, 'charge');
  } else if (p.attackAnimTimer > 0.02 || (p.ultimateBlastTimer ?? 0) > 0.02) {
    applySemiChibiExpression3D(rig, 'attack');
  } else if (p.telegraphRatio > 0.15 || p.bossPhase2 || p.isJustDodging) {
    applySemiChibiExpression3D(rig, 'fierce');
  } else {
    applySemiChibiExpression3D(rig, 'default');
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

  // Reset stretch/hover
  const hoverOffset = rig.hover ? 0.16 + Math.sin(p.time * rig.bobSpeed) * rig.bobAmp : 0;
  let bodyY = 0.72 + hoverOffset - sinkY;
  let torsoLeanX = 0.08;
  let torsoTwistY = 0;
  const chargeOrbMat = rig.chargeOrb.material as THREE.MeshBasicMaterial;
  const baseOrbColor = String(rig.chargeOrb.userData.baseColor || '#FACC15');

  if (overheadActive) {
    // Raised-Arms Overhead Energy Gather (Genkidama sky-blue & luminous white sphere overhead)
    const gatherProg = Math.min(1, Math.max(0, 1 - (p.overheadOrbTimer ?? 0) / 0.55));
    const tremor = Math.sin(p.time * 34) * 0.014;
    bodyY = 0.7 + hoverOffset * 0.5 + Math.sin(p.time * 10) * 0.02;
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

    if (pose === 'kamehameha_cup_thrust') {
      if (isWindup) {
        const tremble = Math.sin(p.time * 42) * 0.016;
        bodyY -= 0.1;
        rig.bodyGroup.position.set(tremble, bodyY, 0);
        rig.torsoGroup.rotation.set(0.22, -0.68, 0.06);
        rig.headGroup.rotation.set(-0.18, 0.56, 0);
        rig.leftLegPivot.rotation.set(-0.48, 0, -0.24);
        rig.leftShinPivot.rotation.set(0.76, 0, 0);
        rig.rightLegPivot.rotation.set(-0.36, 0, 0.24);
        rig.rightShinPivot.rotation.set(0.68, 0, 0);
        // Both hands pulled back cupping energy at right hip
        rig.leftArmPivot.rotation.set(-0.62, -0.82, -0.18);
        rig.leftForearmPivot.rotation.set(-0.98, 0.48, 0);
        rig.rightArmPivot.rotation.set(-0.44, -0.45, 0.24);
        rig.rightForearmPivot.rotation.set(-1.12, -0.35, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(0.28, 0.66, -0.04);
        rig.chargeOrb.scale.setScalar(0.65 + prog * 0.62 + Math.sin(p.time * 32) * 0.12);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.94;
      } else {
        const snap = Math.min(1, prog * 3.5);
        bodyY -= 0.07 * (1 - prog);
        rig.bodyGroup.position.set(0, bodyY, 0);
        rig.torsoGroup.rotation.set(0.32 * snap, 0.04, 0);
        rig.headGroup.rotation.set(-0.22, 0, 0);
        rig.leftLegPivot.rotation.set(-0.46, 0, -0.2);
        rig.leftShinPivot.rotation.set(0.7, 0, 0);
        rig.rightLegPivot.rotation.set(0.28, 0, 0.2);
        rig.rightShinPivot.rotation.set(0.34, 0, 0);
        // Iconic twin-palm forward Kamehameha beam thrust
        rig.leftArmPivot.rotation.set(-1.54, -0.24, -0.06);
        rig.leftForearmPivot.rotation.set(-0.08, 0.18, 0);
        rig.rightArmPivot.rotation.set(-1.54, 0.24, 0.06);
        rig.rightForearmPivot.rotation.set(-0.08, -0.18, 0);
        rig.chargeOrb.visible = prog < 0.75;
        rig.chargeOrb.position.set(0, 0.84, 0.56);
        rig.chargeOrb.scale.setScalar(0.95 * Math.max(0.2, 1 - prog * 0.6));
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.92;
      }
    } else if (pose === 'twin_palm_cannon') {
      if (isWindup) {
        bodyY -= 0.06;
        rig.bodyGroup.position.set(Math.sin(p.time * 34) * 0.014, bodyY, 0);
        rig.torsoGroup.rotation.set(-0.12, 0, 0);
        rig.headGroup.rotation.set(0.05, 0, 0);
        rig.leftLegPivot.rotation.set(-0.32, 0, -0.22);
        rig.leftShinPivot.rotation.set(0.5, 0, 0);
        rig.rightLegPivot.rotation.set(-0.32, 0, 0.22);
        rig.rightShinPivot.rotation.set(0.5, 0, 0);
        rig.leftArmPivot.rotation.set(-0.9, 0.65, -1.08);
        rig.leftForearmPivot.rotation.set(-0.2, 0, 0);
        rig.rightArmPivot.rotation.set(-0.9, -0.65, 1.08);
        rig.rightForearmPivot.rotation.set(-0.2, 0, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(0, 0.92, 0.36);
        rig.chargeOrb.scale.setScalar(0.6 + prog * 0.75);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.88;
      } else {
        rig.bodyGroup.position.set(0, bodyY - 0.04, 0);
        rig.torsoGroup.rotation.set(0.28, 0, 0);
        rig.headGroup.rotation.set(-0.18, 0, 0);
        rig.leftLegPivot.rotation.set(-0.38, 0, -0.2);
        rig.leftShinPivot.rotation.set(0.55, 0, 0);
        rig.rightLegPivot.rotation.set(0.24, 0, 0.2);
        rig.rightShinPivot.rotation.set(0.32, 0, 0);
        rig.leftArmPivot.rotation.set(-1.5, -0.2, -0.14);
        rig.leftForearmPivot.rotation.set(-0.1, 0.16, 0);
        rig.rightArmPivot.rotation.set(-1.5, 0.2, 0.14);
        rig.rightForearmPivot.rotation.set(-0.1, -0.16, 0);
        rig.chargeOrb.visible = false;
      }
    } else if (pose === 'one_hand_cannon' || pose === 'finger_beam_snap') {
      const isFinger = pose === 'finger_beam_snap';
      rig.bodyGroup.position.set(0, bodyY - (isWindup ? 0.05 : 0.02), 0);
      rig.torsoGroup.rotation.set(isWindup ? -0.1 : 0.22, isWindup ? -0.35 : 0.34, 0);
      rig.headGroup.rotation.set(-0.12, isWindup ? 0.25 : -0.28, 0);
      rig.leftLegPivot.rotation.set(-0.34, 0, -0.16);
      rig.leftShinPivot.rotation.set(0.48, 0, 0);
      rig.rightLegPivot.rotation.set(0.24, 0, 0.16);
      rig.rightShinPivot.rotation.set(0.3, 0, 0);
      if (isWindup) {
        rig.rightArmPivot.rotation.set(isFinger ? -2.1 : -0.55, -0.25, 0.4);
        rig.rightForearmPivot.rotation.set(isFinger ? -1.4 : -1.05, 0, 0);
        rig.leftArmPivot.rotation.set(-0.85, 0.2, -0.28);
        rig.leftForearmPivot.rotation.set(-0.55, 0, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(0.16, isFinger ? 1.18 : 0.92, 0.28);
        rig.chargeOrb.scale.setScalar(0.45 + prog * 0.45);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.9;
      } else {
        rig.rightArmPivot.rotation.set(-1.58, 0.04, 0.04);
        rig.rightForearmPivot.rotation.set(-0.04, 0, 0);
        rig.leftArmPivot.rotation.set(isFinger ? 0.45 : -1.15, isFinger ? 0.1 : -0.35, -0.24);
        rig.leftForearmPivot.rotation.set(isFinger ? -0.45 : -0.42, 0.25, 0);
        rig.chargeOrb.visible = prog < 0.45;
        rig.chargeOrb.position.set(0.08, 0.9, 0.62);
        rig.chargeOrb.scale.setScalar(0.55 * (1 - prog));
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.85;
      }
    } else if (pose === 'overhead_gather_orb') {
      if (isWindup) {
        rig.bodyGroup.position.set(0, bodyY + 0.06, 0);
        rig.torsoGroup.rotation.set(-0.18, 0, 0);
        rig.headGroup.rotation.set(-0.32, 0, 0);
        rig.leftLegPivot.rotation.set(-0.28, 0, -0.18);
        rig.leftShinPivot.rotation.set(0.4, 0, 0);
        rig.rightLegPivot.rotation.set(-0.28, 0, 0.18);
        rig.rightShinPivot.rotation.set(0.4, 0, 0);
        rig.leftArmPivot.rotation.set(-2.78, 0.15, -0.24);
        rig.leftForearmPivot.rotation.set(-0.2, 0, 0);
        rig.rightArmPivot.rotation.set(-2.78, -0.15, 0.24);
        rig.rightForearmPivot.rotation.set(-0.2, 0, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(0, 2.08 + prog * 0.2, 0.08);
        rig.chargeOrb.scale.setScalar(1.0 + prog * 1.15);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.92;
      } else {
        rig.bodyGroup.position.set(0, bodyY - 0.08, 0);
        rig.torsoGroup.rotation.set(0.46, 0, 0);
        rig.headGroup.rotation.set(-0.2, 0, 0);
        rig.leftLegPivot.rotation.set(-0.42, 0, -0.18);
        rig.leftShinPivot.rotation.set(0.6, 0, 0);
        rig.rightLegPivot.rotation.set(0.28, 0, 0.18);
        rig.rightShinPivot.rotation.set(0.35, 0, 0);
        rig.leftArmPivot.rotation.set(-0.85, -0.15, -0.22);
        rig.leftForearmPivot.rotation.set(-0.15, 0, 0);
        rig.rightArmPivot.rotation.set(-0.85, 0.15, 0.22);
        rig.rightForearmPivot.rotation.set(-0.15, 0, 0);
        rig.chargeOrb.visible = false;
      }
    } else if (pose === 'rasengan_lunge' || pose === 'chidori_sprint') {
      const isChidori = pose === 'chidori_sprint';
      rig.bodyGroup.position.set(0, bodyY - 0.11, 0);
      rig.torsoGroup.rotation.set(isChidori ? 0.52 : 0.38, isWindup ? -0.45 : 0.48, 0);
      rig.headGroup.rotation.set(-0.32, isWindup ? 0.35 : -0.35, 0);
      rig.leftLegPivot.rotation.set(-0.62, 0, -0.18);
      rig.leftShinPivot.rotation.set(0.84, 0, 0);
      rig.rightLegPivot.rotation.set(0.46, 0, 0.18);
      rig.rightShinPivot.rotation.set(0.42, 0, 0);
      if (isWindup) {
        rig.rightArmPivot.rotation.set(isChidori ? 0.85 : 0.35, 0.2, 0.38);
        rig.rightForearmPivot.rotation.set(-0.4, 0, 0);
        rig.leftArmPivot.rotation.set(-1.15, -0.3, -0.25);
        rig.leftForearmPivot.rotation.set(-0.5, 0, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(0.32, 0.56, isChidori ? -0.34 : -0.12);
        rig.chargeOrb.scale.setScalar(0.55 + Math.sin(p.time * 36) * 0.14);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.92;
      } else {
        rig.rightArmPivot.rotation.set(-1.55, 0.18, 0.12);
        rig.rightForearmPivot.rotation.set(-0.12, 0, 0);
        rig.leftArmPivot.rotation.set(0.55, 0.15, -0.35);
        rig.leftForearmPivot.rotation.set(-0.35, 0, 0);
        rig.chargeOrb.visible = !isChidori && prog < 0.7;
        rig.chargeOrb.position.set(0.08, 0.72, 0.55);
        rig.chargeOrb.scale.setScalar(0.75 * (1 - prog * 0.5));
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.88;
      }
    } else if (pose === 'katana_iaijutsu' || pose === 'twin_blade_x') {
      const isTwin = pose === 'twin_blade_x';
      const swing = isWindup ? -0.85 : -0.85 + prog * 1.75;
      rig.bodyGroup.position.set(0, bodyY - 0.05, 0);
      rig.torsoGroup.rotation.set(0.24, swing, isTwin ? 0 : -0.12);
      rig.headGroup.rotation.set(-0.18, -swing * 0.55, 0);
      rig.leftLegPivot.rotation.set(-0.4, 0, -0.2);
      rig.leftShinPivot.rotation.set(0.58, 0, 0);
      rig.rightLegPivot.rotation.set(0.3, 0, 0.2);
      rig.rightShinPivot.rotation.set(0.36, 0, 0);
      if (isTwin) {
        const crossAngle = isWindup ? 0.55 : -0.95 * prog;
        rig.leftArmPivot.rotation.set(-1.35, crossAngle, -0.35 - prog * 0.65);
        rig.leftForearmPivot.rotation.set(-0.3, 0, 0);
        rig.rightArmPivot.rotation.set(-1.35, -crossAngle, 0.35 + prog * 0.65);
        rig.rightForearmPivot.rotation.set(-0.3, 0, 0);
      } else {
        const arc = isWindup ? -0.95 : -0.95 + prog * 2.15;
        rig.rightArmPivot.rotation.set(-1.35, arc, 0.45);
        rig.rightForearmPivot.rotation.set(-0.22, 0, 0);
        rig.leftArmPivot.rotation.set(-1.05, arc * 0.75 - 0.35, -0.25);
        rig.leftForearmPivot.rotation.set(-0.42, 0.25, 0);
      }
      rig.chargeOrb.visible = false;
    } else if (pose === 'hand_seal_summon') {
      // Ninja Ram / Shadow Monarch hand seal -> commanding clone summon sweep
      rig.bodyGroup.position.set(0, bodyY - (isWindup ? 0.06 : 0), 0);
      rig.torsoGroup.rotation.set(isWindup ? 0.12 : 0.2, 0, 0);
      rig.headGroup.rotation.set(-0.12, 0, 0);
      rig.leftLegPivot.rotation.set(-0.32, 0, -0.18);
      rig.leftShinPivot.rotation.set(0.5, 0, 0);
      rig.rightLegPivot.rotation.set(0.18, 0, 0.18);
      rig.rightShinPivot.rotation.set(0.28, 0, 0);
      if (isWindup) {
        rig.leftArmPivot.rotation.set(-1.12, -0.58, -0.15);
        rig.leftForearmPivot.rotation.set(-1.25, 0.4, 0);
        rig.rightArmPivot.rotation.set(-1.12, 0.58, 0.15);
        rig.rightForearmPivot.rotation.set(-1.25, -0.4, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(0, 0.94, 0.32);
        rig.chargeOrb.scale.setScalar(0.35 + Math.sin(p.time * 28) * 0.08);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.85;
      } else {
        rig.rightArmPivot.rotation.set(-2.15 + prog * 0.65, 0.12, 0.28);
        rig.rightForearmPivot.rotation.set(-0.15, 0, 0);
        rig.leftArmPivot.rotation.set(-0.8, -0.3, -0.26);
        rig.leftForearmPivot.rotation.set(-0.85, 0.2, 0);
        rig.chargeOrb.visible = false;
      }
    } else if (pose === 'rapid_fist_barrage') {
      const punch = Math.sin(p.time * 48);
      rig.bodyGroup.position.set(punch * 0.03, bodyY - 0.05, 0);
      rig.torsoGroup.rotation.set(0.28, punch * 0.34, 0);
      rig.headGroup.rotation.set(-0.2, -punch * 0.24, 0);
      rig.leftLegPivot.rotation.set(-0.36, 0, -0.18);
      rig.leftShinPivot.rotation.set(0.54, 0, 0);
      rig.rightLegPivot.rotation.set(0.24, 0, 0.18);
      rig.rightShinPivot.rotation.set(0.34, 0, 0);
      rig.leftArmPivot.rotation.set(-1.28 + punch * 0.55, 0.12, -0.16);
      rig.leftForearmPivot.rotation.set(punch > 0 ? -0.18 : -1.05, 0, 0);
      rig.rightArmPivot.rotation.set(-1.28 - punch * 0.55, -0.12, 0.16);
      rig.rightForearmPivot.rotation.set(punch < 0 ? -0.18 : -1.05, 0, 0);
      rig.chargeOrb.visible = false;
    } else if (pose === 'heavy_hook_slam') {
      if (isWindup) {
        rig.bodyGroup.position.set(0, bodyY - 0.08, 0);
        rig.torsoGroup.rotation.set(0.14, -0.82, 0.08);
        rig.headGroup.rotation.set(-0.12, 0.58, 0);
        rig.leftLegPivot.rotation.set(-0.42, 0, -0.18);
        rig.leftShinPivot.rotation.set(0.6, 0, 0);
        rig.rightLegPivot.rotation.set(0.22, 0, 0.18);
        rig.rightShinPivot.rotation.set(0.4, 0, 0);
        rig.rightArmPivot.rotation.set(0.38, -0.45, 0.62);
        rig.rightForearmPivot.rotation.set(-0.75, 0, 0);
        rig.leftArmPivot.rotation.set(-1.12, 0.25, -0.3);
        rig.leftForearmPivot.rotation.set(-0.48, 0, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(0.36, 0.74, -0.28);
        rig.chargeOrb.scale.setScalar(0.55 + prog * 0.38);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.88;
      } else {
        const snap = Math.min(1, prog * 3);
        rig.bodyGroup.position.set(0, bodyY - 0.04, 0);
        rig.torsoGroup.rotation.set(0.36, -0.6 + snap * 1.38, 0);
        rig.headGroup.rotation.set(-0.22, 0.4 - snap * 0.9, 0);
        rig.leftLegPivot.rotation.set(-0.46, 0, -0.18);
        rig.leftShinPivot.rotation.set(0.64, 0, 0);
        rig.rightLegPivot.rotation.set(0.32, 0, 0.18);
        rig.rightShinPivot.rotation.set(0.34, 0, 0);
        rig.rightArmPivot.rotation.set(-1.52, -0.15 + snap * 0.42, 0.12);
        rig.rightForearmPivot.rotation.set(-0.08, 0, 0);
        rig.leftArmPivot.rotation.set(0.42, 0.2, -0.36);
        rig.leftForearmPivot.rotation.set(-0.48, 0, 0);
        rig.chargeOrb.visible = false;
      }
    } else if (pose === 'bow_draw_arrow') {
      rig.bodyGroup.position.set(0, bodyY - 0.04, 0);
      rig.torsoGroup.rotation.set(0.12, -0.58, 0);
      rig.headGroup.rotation.set(-0.1, 0.48, 0);
      rig.leftLegPivot.rotation.set(-0.32, 0, -0.2);
      rig.leftShinPivot.rotation.set(0.46, 0, 0);
      rig.rightLegPivot.rotation.set(0.22, 0, 0.2);
      rig.rightShinPivot.rotation.set(0.3, 0, 0);
      rig.leftArmPivot.rotation.set(-1.48, 0.45, -0.15);
      rig.leftForearmPivot.rotation.set(-0.08, 0, 0);
      if (isWindup) {
        rig.rightArmPivot.rotation.set(-1.22, -0.58, 0.65);
        rig.rightForearmPivot.rotation.set(-1.38, 0, 0);
        rig.chargeOrb.visible = true;
        rig.chargeOrb.position.set(-0.05, 0.98, 0.52);
        rig.chargeOrb.scale.setScalar(0.5 + prog * 0.45);
        chargeOrbMat.color.set(colHex);
        chargeOrbMat.opacity = 0.92;
      } else {
        rig.rightArmPivot.rotation.set(-1.42, 0.22, 0.35);
        rig.rightForearmPivot.rotation.set(-0.22, 0, 0);
        rig.chargeOrb.visible = false;
      }
    } else if (pose === 'domain_mudra') {
      // Sovereign levitating Domain Expansion mudra pose
      rig.bodyGroup.position.set(0, bodyY + 0.14 + Math.sin(p.time * 9) * 0.03, 0);
      rig.torsoGroup.rotation.set(-0.08, 0, 0);
      rig.headGroup.rotation.set(-0.08, 0, 0);
      rig.leftLegPivot.rotation.set(-0.14, 0, -0.12);
      rig.leftShinPivot.rotation.set(0.32, 0, 0);
      rig.rightLegPivot.rotation.set(-0.04, 0, 0.12);
      rig.rightShinPivot.rotation.set(0.24, 0, 0);
      rig.rightArmPivot.rotation.set(-1.62, -0.25, 0.12);
      rig.rightForearmPivot.rotation.set(-1.18, 0.18, 0);
      rig.leftArmPivot.rotation.set(0.18, 0, -0.34);
      rig.leftForearmPivot.rotation.set(-0.32, 0, 0);
      rig.chargeOrb.visible = true;
      rig.chargeOrb.position.set(0.1, 1.15, 0.26);
      rig.chargeOrb.scale.setScalar(0.38 + Math.sin(p.time * 22) * 0.1);
      chargeOrbMat.color.set(colHex);
      chargeOrbMat.opacity = 0.85;
    } else {
      // scythe_chain_whirl: full spinning tornado slash
      const spinYaw = prog * Math.PI * 2.2;
      rig.bodyGroup.position.set(0, bodyY + Math.sin(prog * Math.PI) * 0.14, 0);
      rig.torsoGroup.rotation.set(0.18, spinYaw, 0.12);
      rig.headGroup.rotation.set(-0.14, 0, 0);
      rig.leftLegPivot.rotation.set(-0.28, 0, -0.24);
      rig.leftShinPivot.rotation.set(0.45, 0, 0);
      rig.rightLegPivot.rotation.set(0.24, 0, 0.24);
      rig.rightShinPivot.rotation.set(0.45, 0, 0);
      rig.leftArmPivot.rotation.set(-1.25, 0, -0.95);
      rig.leftForearmPivot.rotation.set(-0.25, 0, 0);
      rig.rightArmPivot.rotation.set(-1.25, 0, 0.95);
      rig.rightForearmPivot.rotation.set(-0.25, 0, 0);
      rig.chargeOrb.visible = false;
    }
  } else if (p.isChargingKi || (p.transformTimer ?? 0) > 0) {
    // Power Ki-Charging Brace (forward lean, wide knees, arms driven forward, x/z micro-vibration)
    const tremorX = Math.sin(p.time * 46) * 0.018;
    const tremorZ = Math.cos(p.time * 52) * 0.012;
    bodyY = 0.6 + hoverOffset * 0.4 + Math.abs(Math.sin(p.time * 16)) * 0.024;
    torsoLeanX = 0.29;
    torsoTwistY = Math.sin(p.time * 26) * 0.045;

    rig.bodyGroup.position.set(tremorX, bodyY, tremorZ);
    rig.torsoGroup.rotation.set(torsoLeanX, torsoTwistY, 0);
    rig.headGroup.rotation.set(-0.22, 0, tremorX * 1.5);

    // Legs planted wide & bent
    rig.leftLegPivot.rotation.set(-0.48, 0, -0.24);
    rig.leftShinPivot.rotation.set(0.76, 0, 0);
    rig.rightLegPivot.rotation.set(-0.38, 0, 0.25);
    rig.rightShinPivot.rotation.set(0.68, 0, 0);

    // Shoulders & arms driven forward framing the surging Ki core
    rig.leftArmPivot.rotation.set(-1.02, -0.32, -0.32);
    rig.leftForearmPivot.rotation.set(-0.68, 0.34, 0);
    rig.rightArmPivot.rotation.set(-1.02, 0.32, 0.32);
    rig.rightForearmPivot.rotation.set(-0.68, -0.34, 0);

    rig.chargeOrb.visible = true;
    const orbScale = 0.85 + Math.sin(p.time * 20) * 0.22;
    rig.chargeOrb.scale.setScalar(orbScale);
    rig.chargeOrb.position.set(0, 0.82, 0.34);
    chargeOrbMat.color.set(baseOrbColor);
    chargeOrbMat.opacity = 0.88;

    rig.auraShell.visible = true;
    rig.auraShell.scale.set(
      1 + Math.sin(p.time * 18) * 0.07,
      1.04 + Math.cos(p.time * 22) * 0.08,
      1 + Math.sin(p.time * 18) * 0.07
    );
    (rig.auraShell.material as THREE.MeshBasicMaterial).opacity = 0.09;
  } else {
    rig.chargeOrb.visible = false;
    chargeOrbMat.color.set(baseOrbColor);
    const showBurstShell =
      (p.ultimateBlastTimer ?? 0) > 0 || (p.justDodgeFlashTimer ?? 0) > 0;
    rig.auraShell.visible = showBurstShell;
    if (showBurstShell) {
      const f = Math.max(p.ultimateBlastTimer ?? 0, p.justDodgeFlashTimer ?? 0);
      rig.auraShell.scale.setScalar(1.1 + f * 0.5);
      (rig.auraShell.material as THREE.MeshBasicMaterial).opacity = Math.min(0.45, f * 0.6);
    }

    if ((p.staggerTimer ?? 0) > 0) {
      // Hit stagger recoil (clearly readable staggered posture)
      const wobble = Math.sin(p.time * 26) * 0.05;
      bodyY -= 0.08;
      torsoLeanX = -0.32;
      rig.bodyGroup.position.set(wobble * 0.4, bodyY, 0);
      rig.torsoGroup.rotation.set(torsoLeanX, 0.16 + wobble, 0.08);
      rig.headGroup.rotation.set(-0.26, -0.14, wobble);
      rig.leftArmPivot.rotation.set(-0.32, 0, -0.72);
      rig.leftForearmPivot.rotation.set(-0.42, 0, 0);
      rig.rightArmPivot.rotation.set(-0.24, 0, 0.72);
      rig.rightForearmPivot.rotation.set(-0.42, 0, 0);
      rig.leftLegPivot.rotation.set(-0.24, 0, -0.12);
      rig.leftShinPivot.rotation.set(0.38, 0, 0);
      rig.rightLegPivot.rotation.set(0.2, 0, 0.14);
      rig.rightShinPivot.rotation.set(0.32, 0, 0);
    } else {
      // Combat run stride + idle martial guard + Esquiva Justa dodge + Attack 1/2/3 release
      const stride = Math.sin(p.walkPhase) * movingFactor;
      const strideCos = Math.cos(p.walkPhase) * movingFactor;
      const idleBreath = Math.sin(p.time * rig.bobSpeed) * 0.022 * (1 - movingFactor);

      const atkTier = p.attackTier ?? (p.attackAnimTimer > 0.02 ? 1 : 0);
      const atkT = Math.min(1, p.attackAnimTimer / (atkTier >= 2 ? 0.34 : 0.22));
      const windup = p.telegraphRatio > 0 ? Math.min(1, p.telegraphRatio) : 0;
      const dashFactor = p.isDashing ? 1 : 0;
      const dodgeFactor = p.isJustDodging ? 1 : 0;

      const arenaStrideBoost = p.isArenaLocomotion ? 1 : 0;
      const arenaHop =
        arenaStrideBoost *
        ((dashFactor > 0 || dodgeFactor > 0
          ? (dashFactor * 0.16 + dodgeFactor * 0.13) * (0.45 + 0.55 * Math.abs(Math.sin(p.time * 11)))
          : 0) +
          movingFactor * Math.max(0, Math.sin(p.walkPhase * 2)) * 0.035);
      const lateralHipSway = arenaStrideBoost * strideCos * 0.032;

      bodyY +=
        Math.abs(strideCos) * (0.06 + arenaStrideBoost * 0.025) +
        arenaHop -
        windup * 0.07 -
        dodgeFactor * 0.08 +
        idleBreath;
      torsoLeanX =
        0.1 +
        movingFactor * (0.18 + rig.leanFactor) +
        dashFactor * 0.28 +
        dodgeFactor * 0.22 -
        windup * 0.16 +
        atkT * (atkTier === 2 ? 0.3 : 0.22);
      torsoTwistY =
        stride * (0.14 + arenaStrideBoost * 0.04) +
        windup * -0.45 +
        dodgeFactor * 0.42 +
        (atkTier === 2 ? 0 : atkT * 0.56);

      rig.bodyGroup.position.set(lateralHipSway, bodyY, 0);
      rig.torsoGroup.rotation.set(
        torsoLeanX,
        torsoTwistY,
        dodgeFactor * -0.22 - arenaStrideBoost * stride * 0.05
      );
      rig.headGroup.rotation.set(-torsoLeanX * 0.55, -torsoTwistY * 0.45, dodgeFactor * 0.14);

      // Articulated legs with natural knee bend & arena knee-lift during swing phase
      const leftHipX = stride * (0.72 + arenaStrideBoost * 0.14) - (1 - movingFactor) * 0.22;
      const rightHipX = -stride * (0.72 + arenaStrideBoost * 0.14) + (1 - movingFactor) * 0.16;
      const airTuck = arenaStrideBoost * (dashFactor * 0.22 + dodgeFactor * 0.28);
      rig.leftLegPivot.rotation.set(leftHipX - (dashFactor + dodgeFactor) * 0.24, 0, -0.09);
      rig.leftShinPivot.rotation.set(
        Math.max(0.18, -stride * (0.45 + arenaStrideBoost * 0.18) + 0.35 + airTuck + (1 - movingFactor) * 0.22),
        0,
        0
      );
      rig.rightLegPivot.rotation.set(rightHipX - (dashFactor + dodgeFactor) * 0.16, 0, 0.09);
      rig.rightShinPivot.rotation.set(
        Math.max(0.18, stride * (0.45 + arenaStrideBoost * 0.18) + 0.32 + airTuck + (1 - movingFactor) * 0.18),
        0,
        0
      );

      // Articulated arms: martial guard at rest, two-hand wave thrust on Attack 2, heroic cast on Attack 3
      if (atkT > 0.02 && atkTier === 2) {
        // Two-handed Kamehameha / energy thrust
        rig.leftArmPivot.rotation.set(-1.45, -0.32, -0.14);
        rig.leftForearmPivot.rotation.set(-0.22, 0.28, 0);
        rig.rightArmPivot.rotation.set(-1.45, 0.32, 0.14);
        rig.rightForearmPivot.rotation.set(-0.22, -0.28, 0);
      } else if (atkT > 0.02 && atkTier === 3) {
        // Dramatic Definitiva release sweep
        rig.leftArmPivot.rotation.set(-1.85 + atkT * 0.5, -0.25, -0.45);
        rig.leftForearmPivot.rotation.set(-0.35, 0.15, 0);
        rig.rightArmPivot.rotation.set(-1.85 + atkT * 0.5, 0.25, 0.45);
        rig.rightForearmPivot.rotation.set(-0.35, -0.15, 0);
      } else {
        const baseLeftArmX = -0.58 - stride * 0.55 + (dashFactor + dodgeFactor) * 0.85;
        const baseRightArmX =
          -0.64 + stride * 0.55 + windup * 0.9 - atkT * 1.18 + (dashFactor + dodgeFactor) * 0.85;

        rig.leftArmPivot.rotation.set(baseLeftArmX, 0.18, -0.22);
        rig.leftForearmPivot.rotation.set(-0.88 - movingFactor * 0.25, 0.2, 0);
        rig.rightArmPivot.rotation.set(baseRightArmX, -0.18 - atkT * 0.35, 0.24 - atkT * 0.12);
        rig.rightForearmPivot.rotation.set(
          -0.84 + atkT * 0.55 - windup * 0.25,
          -0.2,
          0
        );
      }
    }
  }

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

  // Aura ring pulse
  const auraPulse = 1 + Math.sin(p.time * (p.isChargingKi || overheadActive ? 16 : 4.5)) * 0.08;
  rig.auraRing.scale.setScalar(
    p.isChargingKi || overheadActive ? auraPulse * 1.22 : p.isJustDodging ? auraPulse * 1.16 : auraPulse
  );
  const auraMat = rig.auraRing.material as THREE.MeshBasicMaterial;
  auraMat.opacity =
    p.isChargingKi || overheadActive || Boolean(p.techCastPhase && p.techCastPhase !== 'none')
      ? 0.9
      : rig.isPlayer
      ? 0.52 + Math.sin(p.time * 4) * 0.1
      : rig.isBoss
      ? 0.62
      : 0.28;

  // Ground shadow scale shrinks slightly when hovering high or hopping on dash/dodge
  const airHeight = Math.max(0, bodyY - 0.72);
  const shadowScale = Math.max(0.66, 1 - (hoverOffset + airHeight * 0.45) * 0.85);
  rig.shadowMesh.scale.setScalar(shadowScale);
}

// ============================================================================
// STYLIZED ANIME SEMI-CHIBI PET BUILDER & ANIMATOR (ZERO PRIMITIVES / ZERO CANVAS)
// ============================================================================

export function buildSemiChibiPetRig3D(pet: MiniPetDef): SemiChibiPetRig3D {
  const trackFlash: {
    mats: THREE.MeshToonMaterial[];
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
    ...ANIME_EYE_TEX_CACHE.values(),
  ]);
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material)
      ? mesh.material
      : mesh.material
      ? [mesh.material]
      : [];
    for (const mat of mats) {
      const m = mat as THREE.MeshStandardMaterial & {
        map?: THREE.Texture | null;
        gradientMap?: THREE.Texture | null;
      };
      if (m.map && !cachedTextures.has(m.map)) m.map.dispose();
      if (m.gradientMap && !cachedTextures.has(m.gradientMap)) m.gradientMap.dispose();
      mat.dispose();
    }
  });
}
