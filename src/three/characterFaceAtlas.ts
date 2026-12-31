import * as THREE from 'three';
import type {
  ChibiEyeShape,
  ChibiFacialMark,
  ChibiVisualProfile,
} from '../data/roomVisualCatalog';
import {
  resolveCharacterFaceSpec,
  type BrowSpec,
  type CharacterFaceSpec,
  type EyeContourSpec,
  type FaceMarkId,
  type FaceMouthKind,
  type FaceNoseKind,
  type FaceTemperament,
  type IrisSpec,
} from './faceAtlasSpecs';

export type FaceAtlasExpression =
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

export interface CharacterFaceProfile {
  id: string;
  spec: CharacterFaceSpec;
}

export function resolveCharacterFaceProfile(
  charId: string,
  stageIndex: number,
  facialMark: ChibiFacialMark,
  eyeShape?: ChibiEyeShape,
  hairColor?: string
): CharacterFaceProfile {
  const spec = resolveCharacterFaceSpec(
    charId,
    stageIndex,
    facialMark,
    eyeShape,
    hairColor
  );
  return { id: spec.id, spec };
}

// ============================================================================
// CONFORMING CURVED 512x512 FACE SHIELD (NEAR-1:1 PROPORTION, ZERO DISTORTION)
// ============================================================================

function sampleHeadRing(
  profile: Array<{ y: number; rx: number; rz: number; zOff?: number }>,
  y: number
): { rx: number; rz: number; zOff: number } {
  if (y <= profile[0].y) {
    return { rx: profile[0].rx, rz: profile[0].rz, zOff: profile[0].zOff ?? 0 };
  }
  const last = profile[profile.length - 1];
  if (y >= last.y) {
    return { rx: last.rx, rz: last.rz, zOff: last.zOff ?? 0 };
  }
  for (let i = 0; i < profile.length - 1; i += 1) {
    const a = profile[i];
    const b = profile[i + 1];
    if (y >= a.y && y <= b.y) {
      const t = (y - a.y) / Math.max(0.0001, b.y - a.y);
      return {
        rx: a.rx + (b.rx - a.rx) * t,
        rz: a.rz + (b.rz - a.rz) * t,
        zOff: (a.zOff ?? 0) + ((b.zOff ?? 0) - (a.zOff ?? 0)) * t,
      };
    }
  }
  return { rx: last.rx, rz: last.rz, zOff: last.zOff ?? 0 };
}

export function createConformingFaceShieldGeo(
  headShape: ChibiVisualProfile['headShape'] = 'balanced',
  isFatBuu = false
): THREE.BufferGeometry {
  const jawWidth = isFatBuu
    ? 0.97
    : headShape === 'sharp_v'
    ? 0.8
    : headShape === 'square_jaw'
    ? 1.08
    : headShape === 'slender_oval'
    ? 0.86
    : 0.92;
  const chinZ = isFatBuu
    ? 0.028
    : headShape === 'sharp_v'
    ? 0.052
    : headShape === 'square_jaw'
    ? 0.032
    : 0.036;

  const rings: Array<{ y: number; rx: number; rz: number; zOff?: number }> = [
    { y: -0.272, rx: 0.018, rz: 0.018, zOff: chinZ * 0.8 },
    { y: -0.25, rx: 0.095 * jawWidth, rz: 0.092, zOff: chinZ * 0.95 },
    { y: -0.21, rx: 0.16 * jawWidth, rz: 0.15, zOff: chinZ * 0.82 },
    { y: -0.155, rx: 0.212 * jawWidth, rz: 0.194, zOff: 0.024 },
    { y: -0.095, rx: 0.244 * jawWidth, rz: 0.222, zOff: 0.018 },
    { y: -0.028, rx: 0.262, rz: 0.24, zOff: 0.011 },
    { y: 0.04, rx: 0.27, rz: 0.248, zOff: 0.004 },
    { y: 0.105, rx: 0.268, rz: 0.246, zOff: -0.002 },
    { y: 0.165, rx: 0.254, rz: 0.236, zOff: -0.008 },
  ];

  const yMin = -0.222;
  const yMax = 0.148;
  const halfTheta = Math.PI * 0.315;
  const segX = 24;
  const segY = 18;
  const radialOffset = 0.0185;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const scaleX = isFatBuu ? 1.09 : 1.0;
  const scaleY = isFatBuu ? 0.96 : 1.0;
  const scaleZ = isFatBuu ? 1.06 : 1.0;

  for (let iy = 0; iy <= segY; iy += 1) {
    const v = iy / segY;
    const y = yMin + (yMax - yMin) * v;
    const ring = sampleHeadRing(rings, y);
    for (let ix = 0; ix <= segX; ix += 1) {
      const u = ix / segX;
      const theta = -halfTheta + u * halfTheta * 2;
      const x = Math.sin(theta) * ring.rx;
      let z = Math.cos(theta) * ring.rz + ring.zOff;
      if (z > 0.06 && y < 0.075 && y > -0.21) {
        z *= 0.96;
        const cheekBump = Math.exp(
          -Math.pow((Math.abs(x) - 0.13) / 0.072, 2) - Math.pow((y + 0.09) / 0.078, 2)
        );
        z += cheekBump * 0.009;
      }
      if (z > 0.12 && y >= 0.045 && y <= 0.125 && Math.abs(x) < 0.18) {
        z += 0.008;
      }
      const len = Math.max(0.001, Math.hypot(x, z));
      const nx = x / len;
      const nz = z / len;
      positions.push(
        (x + nx * radialOffset) * scaleX,
        y * scaleY,
        (z + nz * radialOffset) * scaleZ
      );
      uvs.push(u, v);
    }
  }

  for (let iy = 0; iy < segY; iy += 1) {
    for (let ix = 0; ix < segX; ix += 1) {
      const a = iy * (segX + 1) + ix;
      const b = a + 1;
      const c = a + (segX + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// HIGH-RES 1024x1024 SUPERSAMPLED FACE ATLAS CACHE (LRU + REFCOUNT, MIPMAPPED)
// ============================================================================

const MAX_FACE_ATLAS_CACHE = 64;
const MAX_BASE_LAYER_CACHE = 28;
const FACE_ATLAS_CACHE = new Map<string, THREE.Texture>();
const FACE_ATLAS_REFCOUNTS = new Map<THREE.Texture, number>();
const FACE_BASE_LAYER_CACHE = new Map<string, HTMLCanvasElement>();
let FACE_ATLAS_ANISOTROPY = 8;

export function setFaceAtlasMaxAnisotropy(maxAnisotropy: number): void {
  const clamped = Math.max(1, Math.min(16, Math.floor(maxAnisotropy || 8)));
  if (clamped === FACE_ATLAS_ANISOTROPY) return;
  FACE_ATLAS_ANISOTROPY = clamped;
  for (const tex of FACE_ATLAS_CACHE.values()) {
    tex.anisotropy = clamped;
    tex.needsUpdate = true;
  }
}

export function isCachedFaceAtlasTexture(tex: THREE.Texture): boolean {
  return FACE_ATLAS_REFCOUNTS.has(tex) || Array.from(FACE_ATLAS_CACHE.values()).includes(tex);
}

export function retainFaceAtlasTextures(textures: THREE.Texture[]): void {
  const unique = new Set(textures);
  for (const t of unique) {
    FACE_ATLAS_REFCOUNTS.set(t, (FACE_ATLAS_REFCOUNTS.get(t) ?? 0) + 1);
  }
}

export function releaseFaceAtlasTextures(textures: THREE.Texture[]): void {
  const unique = new Set(textures);
  for (const t of unique) {
    const next = (FACE_ATLAS_REFCOUNTS.get(t) ?? 0) - 1;
    if (next <= 0) FACE_ATLAS_REFCOUNTS.delete(t);
    else FACE_ATLAS_REFCOUNTS.set(t, next);
  }
}

function getCachedAtlas(key: string): THREE.Texture | undefined {
  const tex = FACE_ATLAS_CACHE.get(key);
  if (tex) {
    FACE_ATLAS_CACHE.delete(key);
    FACE_ATLAS_CACHE.set(key, tex);
  }
  return tex;
}

function setCachedAtlas(key: string, tex: THREE.Texture): THREE.Texture {
  FACE_ATLAS_CACHE.set(key, tex);
  if (FACE_ATLAS_CACHE.size > MAX_FACE_ATLAS_CACHE) {
    for (const [oldKey, oldTex] of FACE_ATLAS_CACHE.entries()) {
      if (FACE_ATLAS_CACHE.size <= MAX_FACE_ATLAS_CACHE) break;
      if ((FACE_ATLAS_REFCOUNTS.get(oldTex) ?? 0) <= 0) {
        FACE_ATLAS_CACHE.delete(oldKey);
        FACE_ATLAS_REFCOUNTS.delete(oldTex);
        oldTex.dispose();
      }
    }
  }
  return tex;
}

// ============================================================================
// COLOR UTILITIES
// ============================================================================

const INK = '#0D0B10';
const INK_WARM = '#140E09';

function parseHexRgb(hex: string): [number, number, number] {
  const clean = (hex || '#1E293B').replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r, g, b];
  }
  if (clean.length !== 6) return [30, 41, 59];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return [30, 41, 59];
  return [r, g, b];
}

function isLightColor(hex?: string): boolean {
  if (!hex) return false;
  const [r, g, b] = parseHexRgb(hex);
  return r * 0.299 + g * 0.587 + b * 0.114 > 110;
}

function shiftHex(hex: string, factor: number): string {
  const [r, g, b] = parseHexRgb(hex);
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  if (factor >= 1) {
    const t = factor - 1;
    return `rgb(${clamp(r + (255 - r) * t)}, ${clamp(g + (255 - g) * t)}, ${clamp(b + (255 - b) * t)})`;
  }
  return `rgb(${clamp(r * factor)}, ${clamp(g * factor)}, ${clamp(b * factor)})`;
}

function rgbaHex(hex: string, alpha: number): string {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// ============================================================================
// BASE LAYER MARKS (scars, whiskers, tattoos, shadows, blush — cached per char)
// ============================================================================

function drawNarWhiskers(ctx: CanvasRenderingContext2D, lx: number, rx: number, ey: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  const angles = [-0.22, 0.0, 0.22];
  for (const side of [-1, 1]) {
    const cx = side === -1 ? lx : rx;
    const baseY = ey + 72;
    for (let i = 0; i < 3; i += 1) {
      const a = angles[i];
      const yOff = (i - 1) * 19;
      const x0 = cx + side * -34;
      const x1 = cx + side * 46;
      const y0 = baseY + yOff - a * 12;
      const y1 = baseY + yOff + a * 34;
      ctx.strokeStyle = 'rgba(255,244,230,0.45)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + 1);
      ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 4, x1, y1 + 1);
      ctx.stroke();

      ctx.strokeStyle = '#15100C';
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 4, x1, y1);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawBaseMark(
  ctx: CanvasRenderingContext2D,
  mark: FaceMarkId,
  lx: number,
  rx: number,
  ey: number,
  skinColor: string,
  spec: CharacterFaceSpec
): void {
  const midX = 256;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (mark) {
    case 'naruto_whiskers':
      drawNarWhiskers(ctx, lx, rx, ey);
      break;
    case 'naruto_bridge_shadow': {
      const g = ctx.createLinearGradient(midX, ey - 10, midX, ey + 68);
      g.addColorStop(0, 'rgba(130, 74, 48, 0.24)');
      g.addColorStop(1, 'rgba(130, 74, 48, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(midX, ey + 28, 28, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'shinobi_band_shade': {
      const g = ctx.createLinearGradient(0, 78, 0, 148);
      g.addColorStop(0, 'rgba(18, 16, 30, 0.32)');
      g.addColorStop(1, 'rgba(18, 16, 30, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(42, 74, 428, 74);
      break;
    }
    case 'luffy_scar': {
      // Under anatomical left eye -> canvas right (rx)
      ctx.strokeStyle = '#6B1C24';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(rx - 28, ey + 56);
      ctx.quadraticCurveTo(rx + 6, ey + 72, rx + 36, ey + 60);
      ctx.stroke();
      ctx.lineWidth = 3;
      for (const sx of [-10, 14]) {
        ctx.beginPath();
        ctx.moveTo(rx + sx, ey + 58);
        ctx.lineTo(rx + sx + 2, ey + 72);
        ctx.stroke();
      }
      break;
    }
    case 'tanjiro_scar': {
      // Iconic Hanafuda flame mark upper-left (anatomical right -> canvas left)
      const tx = lx - 40;
      const ty = ey - 108;
      const grad = ctx.createRadialGradient(tx + 12, ty + 14, 6, tx + 10, ty + 16, 56);
      grad.addColorStop(0, '#7F1D1D');
      grad.addColorStop(0.65, '#991B1B');
      grad.addColorStop(1, 'rgba(153,27,27,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(tx - 24, ty + 32);
      ctx.quadraticCurveTo(tx - 32, ty - 24, tx + 8, ty - 34);
      ctx.quadraticCurveTo(tx + 24, ty - 4, tx + 42, ty - 26);
      ctx.quadraticCurveTo(tx + 54, ty + 8, tx + 26, ty + 34);
      ctx.quadraticCurveTo(tx + 2, ty + 48, tx - 24, ty + 32);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'todoroki_burn': {
      // Left eye burn scar (anatomical left -> canvas right)
      const g = ctx.createRadialGradient(rx + 8, ey + 2, 16, rx + 8, ey + 2, 108);
      g.addColorStop(0, 'rgba(165, 32, 32, 0.78)');
      g.addColorStop(0.58, 'rgba(185, 58, 52, 0.56)');
      g.addColorStop(1, 'rgba(185, 58, 52, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(rx + 12, ey - 12, 96, 112, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(110, 18, 22, 0.45)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(rx - 52, ey - 64);
      ctx.quadraticCurveTo(rx - 62, ey + 14, rx - 22, ey + 78);
      ctx.stroke();
      break;
    }
    case 'ssj3_brow_ridge': {
      const shade = ctx.createLinearGradient(0, ey - 76, 0, ey - 16);
      shade.addColorStop(0, 'rgba(110, 52, 22, 0.48)');
      shade.addColorStop(1, 'rgba(110, 52, 22, 0)');
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.ellipse(midX, ey - 44, 188, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK_WARM;
      for (const side of [-1, 1]) {
        const ex = side === -1 ? lx : rx;
        ctx.lineWidth = 10.5;
        ctx.beginPath();
        ctx.moveTo(ex + side * 80, ey - 60);
        ctx.quadraticCurveTo(ex + side * 12, ey - 42, midX + side * 12, ey - 20);
        ctx.stroke();
        ctx.lineWidth = 5.4;
        ctx.beginPath();
        ctx.moveTo(midX + side * 11, ey - 28);
        ctx.lineTo(midX + side * 20, ey - 62);
        ctx.stroke();
      }
      break;
    }
    case 'majin_m': {
      const my = ey - 122;
      ctx.strokeStyle = '#0B0810';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(midX - 42, my + 24);
      ctx.lineTo(midX - 24, my - 26);
      ctx.lineTo(midX, my + 12);
      ctx.lineTo(midX + 24, my - 26);
      ctx.lineTo(midX + 42, my + 24);
      ctx.stroke();
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      break;
    }
    case 'shaolin_dots': {
      ctx.fillStyle = '#4A2511';
      for (const row of [-114, -90]) {
        for (const col of [-24, 0, 24]) {
          ctx.beginPath();
          ctx.arc(midX + col, ey + row, 6.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'third_eye': {
      const ty = ey - 110;
      ctx.save();
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(midX, ty - 42);
      ctx.quadraticCurveTo(midX + 28, ty, midX, ty + 42);
      ctx.quadraticCurveTo(midX - 28, ty, midX, ty - 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(midX, ty, 9, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(midX - 3, ty - 4, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'byakugo_diamond': {
      const dy = ey - 112;
      ctx.fillStyle = '#7C3AED';
      ctx.strokeStyle = '#2E1065';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(midX, dy - 18);
      ctx.lineTo(midX + 12, dy);
      ctx.lineTo(midX, dy + 18);
      ctx.lineTo(midX - 12, dy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'gaara_rings': {
      ctx.fillStyle = 'rgba(15, 12, 22, 0.85)';
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        ctx.ellipse(ex, ey + 2, spec.eye.w + 14, spec.eye.h + 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'gaara_kanji': {
      ctx.fillStyle = '#B91C1C';
      ctx.font = 'bold 48px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('愛', rx + 18, ey - 108);
      break;
    }
    case 'itachi_tears': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.2;
      for (const side of [-1, 1]) {
        const ex = side === -1 ? lx : rx;
        ctx.beginPath();
        ctx.moveTo(ex - side * 46, ey + 24);
        ctx.quadraticCurveTo(ex - side * 12, ey + 60, ex + side * 8, ey + 96);
        ctx.stroke();
      }
      break;
    }
    case 'sukuna_marks': {
      ctx.fillStyle = '#0D0912';
      // Forehead crest
      ctx.beginPath();
      ctx.ellipse(midX, ey - 104, 18, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      // Nose bridge band
      ctx.fillRect(midX - 42, ey - 16, 84, 12);
      // Cheek twin bands
      for (const side of [-1, 1]) {
        const cx = side === -1 ? lx : rx;
        ctx.beginPath();
        ctx.moveTo(cx - side * 26, ey + 56);
        ctx.lineTo(cx + side * 44, ey + 72);
        ctx.lineTo(cx + side * 40, ey + 84);
        ctx.lineTo(cx - side * 26, ey + 66);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx - side * 10, ey + 42, 7, 0, Math.PI * 2);
        ctx.fill();
        // Extra under-eye slits (closed dormant twin eyes)
        ctx.strokeStyle = '#0D0912';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(cx - side * 24, ey + 34);
        ctx.quadraticCurveTo(cx, ey + 44, cx + side * 24, ey + 32);
        ctx.stroke();
      }
      break;
    }
    case 'freezer_liner': {
      ctx.strokeStyle = '#6D28D9';
      ctx.lineWidth = 5;
      for (const side of [-1, 1]) {
        const cx = side === -1 ? lx : rx;
        ctx.beginPath();
        ctx.moveTo(cx - side * 34, ey + 38);
        ctx.quadraticCurveTo(cx - side * 36, ey + 78, cx - side * 28, ey + 114);
        ctx.stroke();
      }
      break;
    }
    case 'cell_lines': {
      ctx.strokeStyle = '#052E16';
      ctx.lineWidth = 5;
      for (const side of [-1, 1]) {
        const cx = side === -1 ? lx : rx;
        ctx.beginPath();
        ctx.moveTo(cx + side * 52, ey + 10);
        ctx.lineTo(cx + side * 44, ey + 112);
        ctx.stroke();
        ctx.fillStyle = '#064E3B';
        ctx.beginPath();
        ctx.arc(cx - side * 22, ey - 86, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'piccolo_brow_lines': {
      ctx.strokeStyle = '#052E16';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(midX - 18, ey - 28);
      ctx.lineTo(midX - 14, ey - 66);
      ctx.moveTo(midX + 18, ey - 28);
      ctx.lineTo(midX + 14, ey - 66);
      ctx.moveTo(midX - 24, ey - 80);
      ctx.lineTo(midX + 24, ey - 80);
      ctx.stroke();
      break;
    }
    case 'levi_undereye': {
      ctx.strokeStyle = 'rgba(30, 34, 48, 0.52)';
      ctx.lineWidth = 3.5;
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        ctx.moveTo(ex - 42, ey + 36);
        ctx.quadraticCurveTo(ex, ey + 48, ex + 42, ey + 36);
        ctx.stroke();
      }
      break;
    }
    case 'allmight_shadow': {
      // Iconic gaunt hollow black eye sockets
      ctx.fillStyle = '#0B0C12';
      for (const side of [-1, 1]) {
        const ex = side === -1 ? lx : rx;
        ctx.beginPath();
        ctx.ellipse(ex, ey + 2, spec.eye.w + 8, spec.eye.h + 8, side * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.lineWidth = 5;
      for (const side of [-1, 1]) {
        const cx = side === -1 ? lx : rx;
        ctx.beginPath();
        ctx.moveTo(cx + side * 60, ey + 56);
        ctx.quadraticCurveTo(cx + side * 26, ey + 86, cx + side * 8, ey + 114);
        ctx.stroke();
      }
      break;
    }
    case 'saitama_cheek_line': {
      ctx.strokeStyle = 'rgba(92, 62, 42, 0.16)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(midX, ey - 102, 82, 22, 0, 0, Math.PI);
      ctx.stroke();
      break;
    }
    case 'hawks_mark': {
      ctx.fillStyle = '#0F172A';
      for (const side of [-1, 1]) {
        const ex = side === -1 ? lx : rx;
        ctx.beginPath();
        ctx.moveTo(ex + side * 24, ey + 38);
        ctx.lineTo(ex + side * 46, ey + 56);
        ctx.lineTo(ex + side * 32, ey + 52);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'sanemi_scars': {
      ctx.strokeStyle = '#9F3B4A';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(lx - 42, ey - 42);
      ctx.lineTo(rx + 28, ey + 66);
      ctx.moveTo(rx - 30, ey - 32);
      ctx.lineTo(lx + 42, ey + 52);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,220,220,0.45)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      break;
    }
    case 'tengen_tattoo': {
      // Flashy red gem sunburst around anatomical left eye (canvas right)
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(rx + 46, ey - 60);
      ctx.lineTo(rx + 78, ey - 84);
      ctx.lineTo(rx + 66, ey - 42);
      ctx.lineTo(rx + 88, ey - 20);
      ctx.lineTo(rx + 56, ey - 22);
      ctx.lineTo(rx + 40, ey + 2);
      ctx.lineTo(rx + 38, ey - 32);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(rx + 24 + i * 20, ey + 44 - i * 4, 6.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'freckles':
    case 'ace_freckles': {
      ctx.fillStyle = '#7C4227';
      const pts: Array<[number, number]> =
        mark === 'ace_freckles'
          ? [
              [-36, 46], [-18, 52], [-4, 48],
              [4, 48], [18, 52], [36, 46],
              [-28, 60], [28, 60],
            ]
          : [
              [-34, 48], [-16, 44], [-18, 58], [-32, 60],
              [34, 48], [16, 44], [18, 58], [32, 60],
            ];
      for (const [dx, dy] of pts) {
        ctx.beginPath();
        ctx.arc(midX + dx + (dx < 0 ? -56 : 56), ey + dy, mark === 'ace_freckles' ? 3.8 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'mitsuri_moles': {
      ctx.fillStyle = '#3B1F1E';
      ctx.beginPath();
      ctx.arc(lx - 18, ey + 56, 4.2, 0, Math.PI * 2);
      ctx.arc(rx + 18, ey + 56, 4.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'sage_eyeshadow': {
      ctx.fillStyle = 'rgba(220, 62, 34, 0.85)';
      for (const side of [-1, 1]) {
        const ex = side === -1 ? lx : rx;
        ctx.beginPath();
        ctx.moveTo(ex - side * 44, ey - 10);
        ctx.quadraticCurveTo(ex, ey - 72, ex + side * 66, ey - 30);
        ctx.lineTo(ex + side * 52, ey + 18);
        ctx.quadraticCurveTo(ex, ey + 50, ex - side * 44, ey + 18);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'bakugo_glare':
    case 'rengoku_flare': {
      const col = mark === 'rengoku_flare' ? 'rgba(249, 115, 22, 0.25)' : 'rgba(15, 23, 42, 0.16)';
      ctx.fillStyle = col;
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        ctx.ellipse(ex, ey - 8, spec.eye.w + 10, spec.eye.h + 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'muichiro_mist': {
      const g = ctx.createLinearGradient(0, ey - 60, 0, ey + 30);
      g.addColorStop(0, 'rgba(20, 184, 166, 0.2)');
      g.addColorStop(1, 'rgba(20, 184, 166, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(60, ey - 60, 392, 90);
      break;
    }
    case 'kirishima_scar': {
      // Right eye scar (anatomical right -> canvas left)
      ctx.strokeStyle = '#7F1D1D';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(lx + 10, ey - 68);
      ctx.lineTo(lx - 4, ey + 52);
      ctx.stroke();
      break;
    }
    case 'endeavor_flame_mask': {
      const g = ctx.createLinearGradient(0, ey - 54, 0, ey + 54);
      g.addColorStop(0, 'rgba(249, 115, 22, 0.72)');
      g.addColorStop(0.55, 'rgba(234, 88, 12, 0.55)');
      g.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(lx - 86, ey - 46);
      ctx.lineTo(rx + 86, ey - 46);
      ctx.lineTo(rx + 74, ey + 44);
      ctx.lineTo(midX, ey + 22);
      ctx.lineTo(lx - 74, ey + 44);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'buu_cheeks':
    case 'chopper_blush': {
      ctx.fillStyle = mark === 'chopper_blush' ? 'rgba(244, 114, 182, 0.55)' : 'rgba(244, 114, 182, 0.42)';
      for (const side of [-1, 1]) {
        const cx = side === -1 ? lx : rx;
        ctx.beginPath();
        ctx.ellipse(cx + side * 22, ey + 54, 34, 17, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'widow_shadow': {
      ctx.fillStyle = 'rgba(18, 12, 24, 0.28)';
      ctx.beginPath();
      ctx.moveTo(midX - 58, 86);
      ctx.lineTo(midX, 154);
      ctx.lineTo(midX + 58, 86);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'hisoka_paint': {
      // Red star under canvas left eye, cyan teardrop under canvas right eye
      ctx.fillStyle = '#E11D48';
      drawStar(ctx, lx - 6, ey + 72, 16, 7, 5);
      ctx.fill();
      ctx.fillStyle = '#06B6D4';
      ctx.beginPath();
      ctx.moveTo(rx + 6, ey + 54);
      ctx.quadraticCurveTo(rx + 22, ey + 82, rx + 6, ey + 90);
      ctx.quadraticCurveTo(rx - 10, ey + 82, rx + 6, ey + 54);
      ctx.fill();
      break;
    }
    case 'kenpachi_scar': {
      ctx.strokeStyle = '#9F1239';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(lx + 42, ey - 98);
      ctx.lineTo(lx - 18, ey + 84);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,215,215,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }
    case 'renji_tattoos': {
      ctx.fillStyle = '#0B0D14';
      ctx.beginPath();
      ctx.moveTo(lx - 64, ey - 106);
      ctx.lineTo(rx + 64, ey - 106);
      ctx.lineTo(rx + 36, ey - 72);
      ctx.lineTo(midX, ey - 92);
      ctx.lineTo(lx - 36, ey - 72);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'jojo_cheek_lines': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      // Classic Araki bold jawline & cheek hatching
      ctx.moveTo(lx - 48, ey + 66);
      ctx.lineTo(lx - 20, ey + 96);
      ctx.moveTo(rx + 48, ey + 66);
      ctx.lineTo(rx + 20, ey + 96);
      ctx.moveTo(midX - 18, ey - 28);
      ctx.lineTo(midX - 12, ey - 60);
      ctx.moveTo(midX + 18, ey - 28);
      ctx.lineTo(midX + 12, ey - 60);
      ctx.stroke();
      break;
    }
    case 'jiraiya_tears': {
      ctx.fillStyle = '#DC2626';
      for (const side of [-1, 1]) {
        const cx = side === -1 ? lx : rx;
        ctx.beginPath();
        ctx.moveTo(cx - side * 12, ey + 34);
        ctx.lineTo(cx + side * 6, ey + 34);
        ctx.lineTo(cx + side * 14, ey + 112);
        ctx.lineTo(cx - side * 10, ey + 108);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'netero_wrinkles': {
      ctx.strokeStyle = 'rgba(84, 52, 34, 0.5)';
      ctx.lineWidth = 3.2;
      for (const wy of [-102, -88]) {
        ctx.beginPath();
        ctx.moveTo(midX - 88, ey + wy);
        ctx.quadraticCurveTo(midX, ey + wy - 10, midX + 88, ey + wy);
        ctx.stroke();
      }
      break;
    }
    case 'obito_scar': {
      // Crushed right-side scars (canvas left)
      ctx.strokeStyle = 'rgba(130, 62, 62, 0.72)';
      ctx.lineWidth = 4.2;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(lx - 76 + i * 24, ey - 58);
        ctx.quadraticCurveTo(lx - 68 + i * 22, ey + 12, lx - 56 + i * 20, ey + 86);
        ctx.stroke();
      }
      break;
    }
    case 'brook_cracks': {
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(lx - 10, ey - 84);
      ctx.lineTo(lx - 2, ey - 58);
      ctx.lineTo(lx + 12, ey - 48);
      ctx.moveTo(rx + 28, ey + 42);
      ctx.lineTo(rx + 18, ey + 68);
      ctx.stroke();
      break;
    }
    case 'jinbe_fang_cheeks': {
      ctx.strokeStyle = '#075985';
      ctx.lineWidth = 4.5;
      for (const side of [-1, 1]) {
        const cx = side === -1 ? lx : rx;
        ctx.beginPath();
        ctx.moveTo(cx + side * 42, ey + 46);
        ctx.lineTo(cx + side * 66, ey + 64);
        ctx.moveTo(cx + side * 38, ey + 62);
        ctx.lineTo(cx + side * 62, ey + 78);
        ctx.stroke();
      }
      break;
    }
    case 'law_underlash': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        ctx.moveTo(ex - 44, ey + 34);
        ctx.quadraticCurveTo(ex, ey + 48, ex + 44, ey + 34);
        ctx.stroke();
      }
      break;
    }
    case 'giyu_stoic_shadow':
    case 'aki_top_shadow':
    case 'erwin_brow_shadow':
    case 'garou_cheek_shadow':
    case 'yusuke_smug_shadow':
    case 'aizen_soft_shade':
    case 'asta_headband_shade': {
      const g = ctx.createLinearGradient(0, ey - 90, 0, ey + 18);
      g.addColorStop(0, 'rgba(18, 16, 32, 0.22)');
      g.addColorStop(1, 'rgba(18, 16, 32, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(58, ey - 90, 396, 108);
      break;
    }
    case 'gyomei_scar': {
      // Iconic horizontal forehead scar + vertical tear hint
      ctx.strokeStyle = '#8B4C48';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.moveTo(midX - 118, ey - 102);
      ctx.quadraticCurveTo(midX, ey - 96, midX + 118, ey - 102);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 224, 214, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      break;
    }
    case 'zenitsu_sweat_tint': {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.12)';
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        ctx.ellipse(ex, ey + 38, 42, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'todo_scar': {
      ctx.strokeStyle = '#7F1D1D';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(lx + 18, ey - 84);
      ctx.quadraticCurveTo(lx - 18, ey - 12, lx + 4, ey + 78);
      ctx.stroke();
      break;
    }
    case 'yuji_under_eyes': {
      ctx.strokeStyle = '#1E1B4B';
      ctx.lineWidth = 4;
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        ctx.moveTo(ex - 26, ey + 38);
        ctx.quadraticCurveTo(ex, ey + 48, ex + 26, ey + 38);
        ctx.stroke();
      }
      break;
    }
    case 'mikasa_cheek_scar': {
      ctx.strokeStyle = '#881337';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(lx - 34, ey + 56);
      ctx.lineTo(lx - 8, ey + 68);
      ctx.stroke();
      break;
    }
    case 'genos_metal_lines': {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3.2;
      for (const side of [-1, 1]) {
        const cx = side === -1 ? lx : rx;
        ctx.beginPath();
        ctx.moveTo(cx + side * 66, ey + 18);
        ctx.lineTo(cx + side * 48, ey + 86);
        ctx.lineTo(midX + side * 60, ey + 132);
        ctx.stroke();
      }
      break;
    }
    case 'denji_tire_bags': {
      ctx.strokeStyle = 'rgba(38, 28, 42, 0.45)';
      ctx.lineWidth = 3.5;
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        ctx.moveTo(ex - 36, ey + 38);
        ctx.quadraticCurveTo(ex, ey + 50, ex + 36, ey + 38);
        ctx.stroke();
      }
      break;
    }
    case 'armin_soft_blush':
    case 'power_cheek_flush': {
      ctx.fillStyle = mark === 'power_cheek_flush' ? 'rgba(244, 63, 94, 0.28)' : 'rgba(244, 114, 182, 0.34)';
      for (const side of [-1, 1]) {
        const cx = side === -1 ? lx : rx;
        ctx.beginPath();
        ctx.ellipse(cx + side * 14, ey + 54, 30, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'reiner_jaw_line':
    case 'annie_nose_shade':
    case 'historia_lash':
    case 'rukia_lash_sharp':
    case 'inosuke_girlish_lash':
    case 'yuno_calm_lash':
    case 'edward_gold_shine':
    case 'seiya_hero_shine':
    case 'kurapika_glow_hint':
    case 'killua_cat_edge':
    case 'gon_wide_shine':
      // Subtle character polish — delicate bridge or under-cheek definition
      ctx.fillStyle = rgbaHex(skinColor, 0.08);
      ctx.beginPath();
      ctx.ellipse(midX, ey + 38, 24, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    // Lower-face masks / glasses handled cleanly in drawOverEyeMarks
    case 'kakashi_mask':
    case 'inumaki_seal':
    case 'zoro_eye_scar':
    case 'shanks_scar':
    case 'kakashi_scar':
    case 'quincy_glasses':
    case 'nanami_goggles':
    case 'maki_glasses':
    case 'leorio_glasses':
    case 'roshi_shades':
    case 'franky_shades':
    case 'gojo_blindfold':
    case 'tobi_mask_crack':
      break;
  }
  ctx.restore();
}

function drawOverEyeMark(
  ctx: CanvasRenderingContext2D,
  mark: FaceMarkId,
  lx: number,
  rx: number,
  ey: number
): void {
  const midX = 256;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (mark) {
    case 'zoro_eye_scar': {
      // Iconic vertical scar cutting across anatomical left eye (canvas right)
      ctx.strokeStyle = '#7F1D1D';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(rx + 4, ey - 76);
      ctx.lineTo(rx - 4, ey + 68);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,214,214,0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }
    case 'shanks_scar': {
      ctx.strokeStyle = '#7F1D1D';
      ctx.lineWidth = 5;
      for (const ox of [-20, 0, 20]) {
        ctx.beginPath();
        ctx.moveTo(rx + ox - 4, ey - 66);
        ctx.quadraticCurveTo(rx + ox + 4, ey, rx + ox - 2, ey + 58);
        ctx.stroke();
      }
      break;
    }
    case 'kakashi_scar': {
      ctx.strokeStyle = '#881337';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(rx - 4, ey - 58);
      ctx.lineTo(rx + 2, ey + 54);
      ctx.stroke();
      break;
    }
    case 'kakashi_mask': {
      const topY = ey + 48;
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(58, topY - 10);
      ctx.quadraticCurveTo(midX, topY - 22, 454, topY - 10);
      ctx.lineTo(454, 492);
      ctx.lineTo(58, 492);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Fabric highlight fold
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(96, topY + 26);
      ctx.quadraticCurveTo(midX, topY + 12, 416, topY + 26);
      ctx.stroke();
      break;
    }
    case 'inumaki_seal': {
      const topY = ey + 78;
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(66, topY, 380, 162);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 5;
      // Snake Eyes & Fangs cheek seals
      for (const side of [-1, 1]) {
        const cx = side === -1 ? lx : rx;
        ctx.beginPath();
        ctx.arc(cx, ey + 54, 15, 0, Math.PI * 2);
        ctx.strokeStyle = '#0F172A';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, ey + 54, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#0F172A';
        ctx.fill();
      }
      break;
    }
    case 'quincy_glasses':
    case 'maki_glasses':
    case 'leorio_glasses': {
      const frame = mark === 'maki_glasses' ? '#4C1D95' : '#1E293B';
      ctx.strokeStyle = frame;
      ctx.lineWidth = 8.5;
      ctx.fillStyle = 'rgba(226, 244, 255, 0.16)';
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        if (mark === 'leorio_glasses') {
          ctx.arc(ex, ey, 68, 0, Math.PI * 2);
        } else {
          roundRect(ctx, ex - 78, ey - 46, 156, 92, 16);
        }
        ctx.fill();
        ctx.stroke();
      }
      // Bridge
      ctx.beginPath();
      ctx.moveTo(lx + 68, ey - 4);
      ctx.quadraticCurveTo(midX, ey - 16, rx - 68, ey - 4);
      ctx.stroke();
      // Diagonal glint
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 6;
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        ctx.moveTo(ex - 40, ey - 28);
        ctx.lineTo(ex - 10, ey - 4);
        ctx.stroke();
      }
      break;
    }
    case 'nanami_goggles': {
      ctx.fillStyle = 'rgba(20, 83, 45, 0.68)';
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 7;
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        ctx.ellipse(ex, ey + 2, 74, 42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(lx + 72, ey + 2);
      ctx.lineTo(rx - 72, ey + 2);
      ctx.stroke();
      break;
    }
    case 'roshi_shades': {
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 9;
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        ctx.ellipse(ex, ey + 2, 76, 56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.strokeStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(lx + 72, ey - 6);
      ctx.lineTo(rx - 72, ey - 6);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 7;
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        ctx.moveTo(ex - 36, ey - 24);
        ctx.lineTo(ex - 8, ey + 6);
        ctx.stroke();
      }
      break;
    }
    case 'franky_shades': {
      ctx.fillStyle = '#090D16';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(lx - 86, ey - 38);
      ctx.lineTo(rx + 86, ey - 38);
      ctx.lineTo(rx + 74, ey + 34);
      ctx.lineTo(midX + 12, ey + 34);
      ctx.lineTo(midX, ey + 10);
      ctx.lineTo(midX - 12, ey + 34);
      ctx.lineTo(lx - 74, ey + 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'gojo_blindfold': {
      ctx.fillStyle = '#0B0D14';
      ctx.fillRect(24, ey - 58, 464, 114);
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function getBaseLayerCanvas(
  spec: CharacterFaceSpec,
  skinColor: string,
  lx: number,
  rx: number,
  ey: number
): HTMLCanvasElement {
  const key = `base1024_v10_${spec.id}_${skinColor}_${(spec.marks || []).join(',')}`;
  const cached = FACE_BASE_LAYER_CACHE.get(key);
  if (cached) {
    FACE_BASE_LAYER_CACHE.delete(key);
    FACE_BASE_LAYER_CACHE.set(key, cached);
    return cached;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(2, 2);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (spec.blush) {
      ctx.fillStyle = 'rgba(244, 114, 182, 0.34)';
      for (const side of [-1, 1]) {
        const cx = side === -1 ? lx : rx;
        ctx.beginPath();
        ctx.ellipse(cx + side * 24, ey + 56, 36, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (spec.marks) {
      for (const m of spec.marks) {
        drawBaseMark(ctx, m, lx, rx, ey, skinColor, spec);
      }
    }
  }

  FACE_BASE_LAYER_CACHE.set(key, canvas);
  if (FACE_BASE_LAYER_CACHE.size > MAX_BASE_LAYER_CACHE) {
    const oldestKey = FACE_BASE_LAYER_CACHE.keys().next().value;
    if (oldestKey) FACE_BASE_LAYER_CACHE.delete(oldestKey);
  }
  return canvas;
}

// ============================================================================
// PARAMETRIC EYE CONTOUR + ALL 39 ANIME IRIS DESIGNS
// ============================================================================

function traceParametricEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  side: -1 | 1, // -1 = canvas left (char right), +1 = canvas right (char left)
  e: EyeContourSpec,
  openScaleY: number,
  topSquint: number,
  tiltBoost: number
): {
  ox: number;
  oy: number;
  ix: number;
  iy: number;
  topMidY: number;
  botMidY: number;
} {
  const hw = e.w;
  const hh = Math.max(8, e.h * openScaleY);
  const ox = cx + side * hw;
  const ix = cx - side * hw;
  const oy = cy + e.tiltOuter - tiltBoost * 0.4;
  const iy = cy + e.tiltInner + tiltBoost * 0.5 + topSquint * 0.4;

  const topPeak = cy - hh * e.archTop + topSquint;
  const botPeak = cy + hh * e.botCurve;

  ctx.beginPath();
  if (e.round && openScaleY > 0.72 && topSquint < 12) {
    ctx.ellipse(cx, cy + topSquint * 0.25, hw * 0.96, hh * 0.96, 0, 0, Math.PI * 2);
  } else {
    ctx.moveTo(ox, oy);
    if (e.flatTop) {
      ctx.bezierCurveTo(
        cx + side * hw * 0.55,
        topPeak + 4,
        cx - side * hw * 0.38,
        topPeak + 6,
        ix,
        iy
      );
    } else {
      ctx.bezierCurveTo(
        cx + side * hw * 0.45,
        topPeak - 8,
        cx - side * hw * 0.42,
        topPeak - 4,
        ix,
        iy
      );
    }
    ctx.bezierCurveTo(
      cx - side * hw * 0.45,
      botPeak + 2,
      cx + side * hw * 0.48,
      botPeak + 4,
      ox,
      oy
    );
  }
  ctx.closePath();

  return { ox, oy, ix, iy, topMidY: topPeak, botMidY: botPeak };
}

function drawIris(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  iris: IrisSpec,
  color: string,
  pupilFactor: number,
  gazeX: number,
  gazeY: number,
  glowBoost: boolean
): void {
  const rx = iris.rx;
  const ry = iris.ry;
  if (rx <= 0 || ry <= 0) return;

  const px = cx + gazeX;
  const py = cy + gazeY;
  const pScale = Math.max(0.28, iris.pupilScale * pupilFactor);

  ctx.save();

  // Optional aura glow ring (SSJ / Six Eyes / Rinnegan / special charge)
  if (iris.glowRing || glowBoost) {
    const g = ctx.createRadialGradient(px, py, Math.min(rx, ry) * 0.2, px, py, Math.max(rx, ry) * 1.4);
    g.addColorStop(0, rgbaHex(color, glowBoost ? 0.55 : 0.32));
    g.addColorStop(1, rgbaHex(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(px, py, rx * 1.38, ry * 1.38, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  switch (iris.kind) {
    case 'skull_hollow': {
      ctx.fillStyle = '#07090F';
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    case 'deadpan_dot':
    case 'tiny_dot':
    case 'obsidian': {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(px, py, rx * pScale, ry * pScale, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'dbz_solid': {
      const grad = ctx.createLinearGradient(px, py - ry, px, py + ry);
      grad.addColorStop(0, shiftHex(color, 0.72));
      grad.addColorStop(0.55, color);
      grad.addColorStop(1, shiftHex(color, 1.32));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(px, py + 1, rx * 0.42 * pScale, ry * 0.42 * pScale, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'sharingan': {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#180507';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = '#180507';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(px, py, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 3; i += 1) {
        const ang = (i * Math.PI * 2) / 3 - Math.PI / 2;
        const tx = px + Math.cos(ang) * rx * 0.62;
        const ty = py + Math.sin(ang) * ry * 0.62;
        ctx.fillStyle = '#090507';
        ctx.beginPath();
        ctx.arc(tx, ty, Math.max(4.5, rx * 0.16), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#090507';
      ctx.beginPath();
      ctx.arc(px, py, Math.max(6, rx * 0.28 * pScale), 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'rinnegan':
    case 'rinnegan_tomoe': {
      const grad = ctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
      grad.addColorStop(0, shiftHex(color, 1.3));
      grad.addColorStop(1, shiftHex(color, 0.72));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1E1133';
      ctx.lineWidth = 2.6;
      for (const r of [0.95, 0.72, 0.48, 0.26]) {
        ctx.beginPath();
        ctx.ellipse(px, py, rx * r, ry * r, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (iris.kind === 'rinnegan_tomoe') {
        ctx.fillStyle = '#09050E';
        for (let i = 0; i < 6; i += 1) {
          const ang = (i * Math.PI) / 3;
          const ringR = i % 2 === 0 ? 0.72 : 0.48;
          ctx.beginPath();
          ctx.arc(px + Math.cos(ang) * rx * ringR, py + Math.sin(ang) * ry * ringR, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = '#09050E';
      ctx.beginPath();
      ctx.arc(px, py, 5.5 * pScale, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'byakugan': {
      const grad = ctx.createRadialGradient(px, py, 3, px, py, Math.max(rx, ry));
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.75, '#E0E7FF');
      grad.addColorStop(1, '#94A3B8');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(100,116,139,0.7)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      break;
    }
    case 'six_eyes': {
      const grad = ctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
      grad.addColorStop(0, '#F0F9FF');
      grad.addColorStop(0.45, '#38BDF8');
      grad.addColorStop(0.82, '#0284C7');
      grad.addColorStop(1, '#0C4A6E');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      // Crystalline starburst rays
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i += 1) {
        const a = (i * Math.PI) / 5;
        ctx.beginPath();
        ctx.moveTo(px + Math.cos(a) * rx * 0.25, py + Math.sin(a) * ry * 0.25);
        ctx.lineTo(px + Math.cos(a) * rx * 0.92, py + Math.sin(a) * ry * 0.92);
        ctx.stroke();
      }
      ctx.fillStyle = '#075985';
      ctx.beginPath();
      ctx.arc(px, py, rx * 0.24 * pScale, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'sage_bar':
    case 'sage_kurama': {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      // Horizontal frog-sage bar
      ctx.fillStyle = '#0B0908';
      ctx.fillRect(px - rx * 0.72, py - 5, rx * 1.44, 10);
      if (iris.kind === 'sage_kurama') {
        // Cross slit!
        ctx.fillRect(px - 5, py - ry * 0.72, 10, ry * 1.44);
      }
      break;
    }
    case 'kurama_slit':
    case 'cat_slit': {
      const grad = ctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
      grad.addColorStop(0, shiftHex(color, 1.35));
      grad.addColorStop(1, shiftHex(color, 0.72));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.fillStyle = '#0A0708';
      ctx.beginPath();
      ctx.ellipse(px, py, Math.max(4, rx * 0.16 * pScale), ry * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'power_cross': {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#B91C1C';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(px - rx * 0.56, py);
      ctx.lineTo(px + rx * 0.56, py);
      ctx.moveTo(px, py - ry * 0.56);
      ctx.lineTo(px, py + ry * 0.56);
      ctx.stroke();
      break;
    }
    case 'flame_ring': {
      const grad = ctx.createRadialGradient(px, py, 3, px, py, Math.max(rx, ry));
      grad.addColorStop(0, '#FEF08A');
      grad.addColorStop(0.55, '#F97316');
      grad.addColorStop(0.88, '#DC2626');
      grad.addColorStop(1, '#450A0A');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7F1D1D';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.fillStyle = '#450A0A';
      ctx.beginPath();
      ctx.arc(px, py, rx * 0.34 * pScale, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'contract_ring':
    case 'spiral_red': {
      const grad = ctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
      grad.addColorStop(0, shiftHex(color, 1.25));
      grad.addColorStop(1, shiftHex(color, 0.72));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#180507';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(px, py, rx * 0.76, ry * 0.76, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(px, py, rx * 0.48, ry * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#090507';
      ctx.beginPath();
      ctx.arc(px, py, rx * 0.2 * pScale, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'allmight_glow': {
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.ellipse(px, py, rx * 1.15, ry * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(px, py, rx * 0.55, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hollow_gold':
    case 'demon_glow':
    case 'shadow_glow': {
      const grad = ctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.5, color);
      grad.addColorStop(1, shiftHex(color, 0.52));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = shiftHex(color, 0.35);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#0A0B10';
      ctx.beginPath();
      ctx.arc(px, py, rx * 0.28 * pScale, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'star_sparkle': {
      const grad = ctx.createLinearGradient(px, py - ry, px, py + ry);
      grad.addColorStop(0, shiftHex(color, 0.72));
      grad.addColorStop(1, shiftHex(color, 1.35));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      drawStar(ctx, px, py, rx * 0.62, rx * 0.22, 4);
      ctx.fill();
      break;
    }
    case 'sapphire_radial':
    case 'jewel_ufotable':
    case 'shonen_rich':
    case 'petal_pink':
    case 'ice_crystal':
    case 'sky_noble':
    case 'emerald_nen':
    case 'scarlet_kurta':
    case 'golden_hawk':
    case 'amber_fierce':
    case 'mist_soft':
    case 'violet_calm':
    case 'steel_sharp':
    case 'crimson_demon':
    case 'void_black':
    case 'third_eye_orb':
    default: {
      // Rich multi-stop anime iris with upper shade crescent & glowing lower bounce
      const grad = ctx.createLinearGradient(px, py - ry, px, py + ry);
      grad.addColorStop(0, shiftHex(color, 0.42));
      grad.addColorStop(0.5, color);
      grad.addColorStop(0.88, shiftHex(color, 1.48));
      grad.addColorStop(1, shiftHex(color, 1.68));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp dark outer ring
      ctx.strokeStyle = shiftHex(color, 0.25);
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Subtle inner luminance arc (Ufotable/Mappa style)
      ctx.strokeStyle = rgbaHex('#FFFFFF', 0.34);
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(px, py + ry * 0.16, rx * 0.62, ry * 0.56, 0, 0.22 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();

      // Distinct pupil
      ctx.fillStyle = '#07080D';
      ctx.beginPath();
      ctx.ellipse(px, py + 1, rx * 0.38 * pScale, ry * 0.38 * pScale, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  // Catchlights (character-specific!)
  if (iris.catchStyle !== 'none') {
    ctx.fillStyle = '#FFFFFF';
    if (iris.catchStyle === 'single') {
      ctx.beginPath();
      ctx.ellipse(px - rx * 0.34, py - ry * 0.34, Math.max(3.5, rx * 0.22), Math.max(3.5, ry * 0.2), -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (iris.catchStyle === 'twin') {
      ctx.beginPath();
      ctx.ellipse(px - rx * 0.34, py - ry * 0.34, Math.max(4.5, rx * 0.26), Math.max(4, ry * 0.22), -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px + rx * 0.34, py + ry * 0.32, Math.max(2.6, rx * 0.14), 0, Math.PI * 2);
      ctx.fill();
    } else if (iris.catchStyle === 'star') {
      drawStar(ctx, px - rx * 0.26, py - ry * 0.28, Math.max(6, rx * 0.32), Math.max(2.2, rx * 0.11), 4);
      ctx.fill();
    } else if (iris.catchStyle === 'slash') {
      ctx.save();
      ctx.translate(px - rx * 0.22, py - ry * 0.28);
      ctx.rotate(-0.45);
      ctx.fillRect(-rx * 0.24, -2.5, rx * 0.48, 5);
      ctx.restore();
    } else if (iris.catchStyle === 'ring') {
      ctx.strokeStyle = 'rgba(255,255,255,0.82)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(px, py, rx * 0.72, ry * 0.72, 0, -Math.PI * 0.8, -Math.PI * 0.2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

// ============================================================================
// BROW CALLIGRAPHY (all 15 modes + bold dark ink halo for light brows!)
// ============================================================================

function drawBrow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  side: -1 | 1,
  b: BrowSpec,
  yShift: number,
  angleDelta: number
): void {
  if (b.mode === 'none' || b.mode === 'ssj3_ridge' || b.thick <= 0) return;

  const ox = cx + side * (-b.ox);
  const ix = cx + side * (-b.ix);
  const oy = cy + b.oy + yShift - angleDelta * 0.45;
  const iy = cy + b.iy + yShift + angleDelta * 0.72;
  const mx = (ox + ix) * 0.5;
  const my = (oy + iy) * 0.5 + b.arch;
  const light = isLightColor(b.color);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const strokePair = (pathFn: () => void, width: number) => {
    if (light) {
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = width + 9;
      pathFn();
      ctx.stroke();
    } else if (b.outline && b.outline !== b.color) {
      ctx.strokeStyle = b.outline;
      ctx.lineWidth = width + 3.5;
      pathFn();
      ctx.stroke();
    }
    ctx.strokeStyle = b.color;
    ctx.lineWidth = width;
    pathFn();
    ctx.stroke();
  };

  if (b.mode === 'swirl') {
    // Sanji iconic curled eyebrow!
    strokePair(() => {
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(mx, my - 6, ix, iy);
      ctx.arc(ix + side * 9, iy + 8, 12, Math.PI * 1.1, Math.PI * 2.9, side === -1);
    }, b.thick);
  } else if (b.mode === 'caterpillar') {
    // Rock Lee / Might Guy / Roshi / Franky super-thick brows!
    strokePair(() => {
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(mx, my, ix, iy);
    }, b.thick);
  } else if (b.mode === 'flame') {
    // Rengoku / Jinbe blazing twin-prong brows!
    strokePair(() => {
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(mx + side * 8, my - 10);
      ctx.lineTo(mx - side * 8, my + 2);
      ctx.lineTo(ix, iy);
    }, b.thick * 0.92);
  } else if (b.mode === 'spike') {
    strokePair(() => {
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(mx, my - 5);
      ctx.lineTo(ix, iy);
    }, b.thick);
  } else if (b.mode === 'notched' || b.split) {
    strokePair(() => {
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(mx + side * 6, my);
      ctx.moveTo(mx - side * 8, my + 3);
      ctx.lineTo(ix, iy);
    }, b.thick);
  } else if (b.mode === 'worry') {
    strokePair(() => {
      ctx.beginPath();
      ctx.moveTo(ox, oy + 6);
      ctx.quadraticCurveTo(mx, my - 10, ix, iy - 12);
    }, b.thick);
  } else if (b.mode === 'double_curve') {
    strokePair(() => {
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.bezierCurveTo(
        cx + side * 26,
        my - 8,
        cx - side * 24,
        my + 4,
        ix,
        iy
      );
    }, b.thick);
  } else {
    strokePair(() => {
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(mx, my, ix, iy);
    }, b.thick);
  }

  ctx.restore();
}

// ============================================================================
// NOSE GEOMETRY (all 12 styles)
// ============================================================================

function drawNose(ctx: CanvasRenderingContext2D, kind: FaceNoseKind, ey: number): void {
  if (kind === 'none') return;
  const midX = 256;
  const ny = ey + 58;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (kind) {
    case 'dbz_wedge':
    case 'dbz_wide': {
      const w = kind === 'dbz_wide' ? 14 : 9;
      ctx.fillStyle = 'rgba(120, 68, 42, 0.25)';
      ctx.beginPath();
      ctx.moveTo(midX - 2, ny - 18);
      ctx.lineTo(midX + w, ny + 8);
      ctx.lineTo(midX - 2, ny + 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(midX - 1, ny - 16);
      ctx.lineTo(midX + w, ny + 8);
      ctx.lineTo(midX - 2, ny + 13);
      ctx.stroke();
      break;
    }
    case 'op_triangle': {
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(midX, ny - 10);
      ctx.lineTo(midX + 9, ny + 8);
      ctx.lineTo(midX - 4, ny + 10);
      ctx.stroke();
      break;
    }
    case 'jojo_chisel': {
      ctx.fillStyle = 'rgba(20, 14, 18, 0.28)';
      ctx.beginPath();
      ctx.moveTo(midX - 2, ny - 44);
      ctx.lineTo(midX + 14, ny + 12);
      ctx.lineTo(midX - 4, ny + 18);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(midX - 1, ny - 40);
      ctx.lineTo(midX + 12, ny + 12);
      ctx.lineTo(midX - 5, ny + 14);
      ctx.stroke();
      break;
    }
    case 'ridge_shadow':
    case 'sharp_blade': {
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(midX + 1, ny - 18);
      ctx.lineTo(midX + 6, ny + 9);
      ctx.stroke();
      break;
    }
    case 'anime_v': {
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(midX - 4, ny - 3);
      ctx.lineTo(midX, ny + 8);
      ctx.lineTo(midX + 4, ny + 3);
      ctx.stroke();
      break;
    }
    case 'dot_soft':
    case 'dot_dark': {
      ctx.fillStyle = kind === 'dot_dark' ? INK : 'rgba(58, 34, 22, 0.68)';
      ctx.beginPath();
      ctx.ellipse(midX, ny + 4, 4.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'round_button': {
      ctx.fillStyle = 'rgba(205, 118, 92, 0.55)';
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(midX, ny + 4, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'tiny_dash': {
      ctx.strokeStyle = 'rgba(42, 24, 16, 0.7)';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(midX - 6, ny + 4);
      ctx.lineTo(midX + 6, ny + 4);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

// ============================================================================
// RESTING MOUTH (all 33 kinds!) & EXPRESSIVE 7-STATE MOUTHS
// ============================================================================

function drawRestingMouth(
  ctx: CanvasRenderingContext2D,
  kind: FaceMouthKind,
  w: number,
  y: number,
  curve: number,
  fang?: 'left' | 'right' | 'both' | 'none',
  tint?: string
): void {
  if (kind === 'masked_hidden') return;
  const cx = 256;
  const strokeCol = tint || INK_WARM;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (kind) {
    case 'd_grin':
    case 'wide_joy':
    case 'buu_goofy':
    case 'allmight_beaming':
    case 'shark_teeth':
    case 'wild_cackle':
    case 'buu_maniac': {
      const h = kind === 'd_grin' || kind === 'buu_goofy' ? 38 : kind === 'allmight_beaming' ? 30 : 28;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(cx - w, y - 4);
      ctx.quadraticCurveTo(cx, y + (kind === 'allmight_beaming' ? -8 : 4), cx + w, y - 4);
      ctx.quadraticCurveTo(cx, y + h * 1.45, cx - w, y - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (kind === 'd_grin' || kind === 'buu_goofy') {
        // Dark interior tongue
        ctx.save();
        ctx.clip();
        ctx.fillStyle = '#7F1D1D';
        ctx.beginPath();
        ctx.ellipse(cx, y + h * 0.9, w * 0.85, h * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F87171';
        ctx.beginPath();
        ctx.ellipse(cx, y + h * 1.25, w * 0.52, h * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6.5;
        ctx.stroke();
      } else if (kind === 'shark_teeth' || kind === 'wild_cackle' || kind === 'buu_maniac') {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.2;
        for (let i = -2; i <= 2; i += 1) {
          const tx = cx + i * (w * 0.28);
          ctx.beginPath();
          ctx.moveTo(tx, y - 1);
          ctx.lineTo(tx + (i % 2 === 0 ? 5 : -5), y + h * 0.72);
          ctx.stroke();
        }
      } else {
        // All Might / wide_joy tooth seam line
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.88, y + h * 0.42);
        ctx.quadraticCurveTo(cx, y + h * 0.56, cx + w * 0.88, y + h * 0.42);
        ctx.stroke();
      }
      break;
    }
    case 'dbz_grit':
    case 'angry_grit': {
      // Bold, smooth tapered Dragon Ball clenched-teeth grin (zero pixel dots at zoom-out)
      const gw = Math.max(48, w);
      const archLift = kind === 'angry_grit' ? -4 : -2;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7.4;
      ctx.beginPath();
      ctx.moveTo(cx - gw, y + 6);
      ctx.quadraticCurveTo(cx, y - 16 + archLift, cx + gw, y + 6);
      ctx.quadraticCurveTo(cx + gw * 0.86, y + 32, cx, y + 26 + archLift * 0.35);
      ctx.quadraticCurveTo(cx - gw * 0.86, y + 32, cx - gw, y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Single clean inner bite line so white teeth stay unmistakable even when minified
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.moveTo(cx - gw * 0.72, y + 9);
      ctx.quadraticCurveTo(cx, y + 2 + archLift * 0.4, cx + gw * 0.72, y + 9);
      ctx.stroke();
      break;
    }
    case 'cat_w': {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.8, y + 2);
      ctx.quadraticCurveTo(cx - w * 0.36, y + 22, cx, y + 4);
      ctx.quadraticCurveTo(cx + w * 0.36, y + 22, cx + w * 0.8, y + 2);
      ctx.stroke();
      break;
    }
    case 'tiny_oval': {
      ctx.fillStyle = '#7F1D1D';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(cx, y + 4, Math.max(8, w * 0.36), 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'vegeta_smirk':
    case 'sharp_smirk':
    case 'half_smirk':
    case 'haughty_curve':
    case 'naruto_cheeky': {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.85, y + 8);
      ctx.quadraticCurveTo(cx + w * 0.05, y + 12 + curve * 0.3, cx + w, y - Math.abs(curve) * 0.65);
      ctx.stroke();
      if (kind === 'naruto_cheeky' || kind === 'sharp_smirk') {
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx + w * 0.3, y + 2);
        ctx.lineTo(cx + w * 0.72, y - 4);
        ctx.stroke();
      }
      break;
    }
    case 'freezer_lips': {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx - w, y + 2);
      ctx.quadraticCurveTo(cx, y + curve * 0.8, cx + w, y + 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(139, 92, 246, 0.35)';
      ctx.beginPath();
      ctx.ellipse(cx, y + 10, w * 0.48, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'cheeky_fang':
    case 'demon_fang': {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx - w, y + 2);
      ctx.quadraticCurveTo(cx, y + Math.max(8, curve), cx + w, y - 2);
      ctx.stroke();
      if (fang !== 'none') {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        const fx = fang === 'left' ? cx - w * 0.45 : cx + w * 0.45;
        ctx.beginPath();
        ctx.moveTo(fx - 7, y + 4);
        ctx.lineTo(fx, y + 18);
        ctx.lineTo(fx + 7, y + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'goku_warm':
    case 'gentle_curve':
    case 'soft_smile':
    case 'serene_closed': {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 5.8;
      ctx.beginPath();
      ctx.moveTo(cx - w, y);
      ctx.quadraticCurveTo(cx, y + Math.max(10, curve * 1.15), cx + w, y);
      ctx.stroke();
      break;
    }
    case 'deep_frown':
    case 'grim_scowl':
    case 'jojo_stern': {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.moveTo(cx - w, y + 10);
      ctx.quadraticCurveTo(cx, y - Math.max(10, Math.abs(curve)), cx + w, y + 10);
      ctx.stroke();
      break;
    }
    case 'saitama_blank':
    case 'poker_flat':
    case 'stoic_slash':
    case 'dbz_firm':
    case 'determined_set':
    case 'tired_sigh':
    default: {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 5.8;
      ctx.beginPath();
      ctx.moveTo(cx - w, y + 2);
      ctx.quadraticCurveTo(cx, y + curve * 0.55, cx + w, y + (kind === 'tired_sigh' ? 6 : 0));
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

function drawShoutMouth(
  ctx: CanvasRenderingContext2D,
  y: number,
  w: number,
  h: number,
  teethRows: 'top' | 'both' | 'fangs'
): void {
  const cx = 256;
  ctx.save();
  ctx.fillStyle = '#5B0F18';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.8;
  ctx.beginPath();
  ctx.moveTo(cx - w, y - h * 0.4);
  ctx.quadraticCurveTo(cx, y - h * 0.65, cx + w, y - h * 0.4);
  ctx.quadraticCurveTo(cx + w * 0.85, y + h * 0.72, cx, y + h * 0.78);
  ctx.quadraticCurveTo(cx - w * 0.85, y + h * 0.72, cx - w, y - h * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.clip();
  // Tongue
  ctx.fillStyle = '#E15A64';
  ctx.beginPath();
  ctx.ellipse(cx, y + h * 0.62, w * 0.68, h * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  // Teeth
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(cx - w, y - h * 0.7, w * 2, h * 0.38);
  if (teethRows === 'both') {
    ctx.fillRect(cx - w, y + h * 0.42, w * 2, h * 0.32);
  }
  if (teethRows === 'fangs') {
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.56, y - h * 0.32);
    ctx.lineTo(cx - w * 0.42, y - h * 0.02);
    ctx.lineTo(cx - w * 0.28, y - h * 0.32);
    ctx.moveTo(cx + w * 0.28, y - h * 0.32);
    ctx.lineTo(cx + w * 0.42, y - h * 0.02);
    ctx.lineTo(cx + w * 0.56, y - h * 0.32);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.8;
  ctx.stroke();
  ctx.restore();
}

function drawAnimeSweatDrop(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#BAE6FD';
  ctx.strokeStyle = '#0369A1';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.quadraticCurveTo(18, 8, 0, 22);
  ctx.quadraticCurveTo(-18, 8, 0, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(-4, 4, 3, 6, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAngerVein(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(8, 8);
    ctx.quadraticCurveTo(14, 14, 24, 12);
    ctx.moveTo(8, 8);
    ctx.quadraticCurveTo(14, 14, 12, 24);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawSeriousShadowLines(ctx: CanvasRenderingContext2D, ey: number): void {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 74, 0, ey - 10);
  grad.addColorStop(0, 'rgba(18, 22, 34, 0.52)');
  grad.addColorStop(1, 'rgba(18, 22, 34, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(68, 72, 376, Math.max(40, ey - 80));
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i += 1) {
    const x = 96 + i * 40;
    ctx.beginPath();
    ctx.moveTo(x, 82);
    ctx.lineTo(x, ey - 18);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCrossEyeKO(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number): void {
  const r = Math.max(28, Math.min(46, radius * 0.62));
  ctx.save();
  ctx.lineCap = 'round';
  // Crisp white halo so black X pops even on dark hair/shadows/gaara rings
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy - r * 0.92);
  ctx.lineTo(cx + r, cy + r * 0.92);
  ctx.moveTo(cx + r, cy - r * 0.92);
  ctx.lineTo(cx - r, cy + r * 0.92);
  ctx.stroke();
  // Bold comic ink cross
  ctx.strokeStyle = INK;
  ctx.lineWidth = 14.5;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy - r * 0.92);
  ctx.lineTo(cx + r, cy + r * 0.92);
  ctx.moveTo(cx + r, cy - r * 0.92);
  ctx.lineTo(cx - r, cy + r * 0.92);
  ctx.stroke();
  // Subtle dizzy impact curve under eye
  ctx.strokeStyle = 'rgba(42, 24, 16, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy + r * 1.15, r * 0.45, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.restore();
}

function drawWinceEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  side: -1 | 1,
  w: number
): void {
  // Classic crisp anime > or < squeezed shut eye
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + side * (w * 0.72), cy - 26);
  ctx.lineTo(cx - side * (w * 0.56), cy);
  ctx.lineTo(cx + side * (w * 0.72), cy + 26);
  ctx.stroke();
  ctx.restore();
}

function drawHappyArcEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number
): void {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 13.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.68, cy + 12);
  ctx.quadraticCurveTo(cx, cy - 34, cx + w * 0.68, cy + 12);
  ctx.stroke();
  ctx.restore();
}

function drawClosedScarEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  lash: number
): void {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(9, lash * 0.85);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.75, cy + 6);
  ctx.quadraticCurveTo(cx, cy + 16, cx + w * 0.75, cy + 2);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// MAIN 512x512 TEMPERAMENT-DRIVEN EXPRESSION RENDERER
// ============================================================================

function resolveExpressionDelta(
  expr: FaceAtlasExpression,
  temp: FaceTemperament
): {
  openY: number;
  squint: number;
  tiltBoost: number;
  browY: number;
  browAngle: number;
  pupilFactor: number;
  gazeX: number;
  gazeY: number;
  glowBoost: boolean;
} {
  if (expr === 'idle') {
    return { openY: 1, squint: 0, tiltBoost: 0, browY: 0, browAngle: 0, pupilFactor: 1, gazeX: 0, gazeY: 0, glowBoost: false };
  }
  if (expr === 'charging') {
    if (temp === 'scared_nervous') {
      return { openY: 1.12, squint: 0, tiltBoost: -8, browY: -12, browAngle: -22, pupilFactor: 0.72, gazeX: 0, gazeY: 0, glowBoost: false };
    }
    if (temp === 'wild_maniac') {
      return { openY: 1.06, squint: 4, tiltBoost: 18, browY: 6, browAngle: 26, pupilFactor: 0.56, gazeX: 0, gazeY: 0, glowBoost: true };
    }
    if (temp === 'deadpan') {
      return { openY: 0.74, squint: 16, tiltBoost: 10, browY: 14, browAngle: 14, pupilFactor: 0.85, gazeX: 0, gazeY: 0, glowBoost: false };
    }
    if (temp === 'stoic_cold' || temp === 'sage_calm' || temp === 'menacing_villain') {
      return { openY: 0.76, squint: 14, tiltBoost: 12, browY: 10, browAngle: 18, pupilFactor: 0.72, gazeX: 0, gazeY: 2, glowBoost: true };
    }
    return { openY: 0.8, squint: 14, tiltBoost: 14, browY: 10, browAngle: 24, pupilFactor: 0.76, gazeX: 0, gazeY: 2, glowBoost: true };
  }
  if (expr === 'attack') {
    if (temp === 'scared_nervous') {
      return { openY: 0.96, squint: 4, tiltBoost: -6, browY: -6, browAngle: -16, pupilFactor: 0.65, gazeX: 4, gazeY: 0, glowBoost: false };
    }
    if (temp === 'wild_maniac') {
      return { openY: 1.1, squint: 2, tiltBoost: 20, browY: 8, browAngle: 28, pupilFactor: 0.52, gazeX: 0, gazeY: 0, glowBoost: true };
    }
    if (temp === 'deadpan') {
      return { openY: 0.78, squint: 12, tiltBoost: 8, browY: 12, browAngle: 12, pupilFactor: 0.88, gazeX: 0, gazeY: 0, glowBoost: false };
    }
    return { openY: 0.82, squint: 12, tiltBoost: 16, browY: 8, browAngle: 22, pupilFactor: 0.72, gazeX: 0, gazeY: 0, glowBoost: temp !== 'cheerful_goofy' };
  }
  if (expr === 'special') {
    if (temp === 'scared_nervous') {
      return { openY: 0.72, squint: 18, tiltBoost: 18, browY: 14, browAngle: 28, pupilFactor: 0.55, gazeX: 0, gazeY: 0, glowBoost: true };
    }
    if (temp === 'deadpan') {
      return { openY: 0.7, squint: 18, tiltBoost: 12, browY: 18, browAngle: 16, pupilFactor: 0.82, gazeX: 0, gazeY: 0, glowBoost: true };
    }
    return { openY: 0.76, squint: 18, tiltBoost: 20, browY: 12, browAngle: 30, pupilFactor: 0.56, gazeX: 0, gazeY: 2, glowBoost: true };
  }
  if (expr === 'hurt') {
    if (temp === 'wild_maniac') {
      return { openY: 0.86, squint: 14, tiltBoost: 14, browY: 12, browAngle: 28, pupilFactor: 0.44, gazeX: -5, gazeY: 5, glowBoost: false };
    }
    if (temp === 'deadpan') {
      return { openY: 1.08, squint: -4, tiltBoost: 0, browY: -12, browAngle: -8, pupilFactor: 0.82, gazeX: 0, gazeY: 0, glowBoost: false };
    }
    if (temp === 'stoic_cold' || temp === 'sage_calm' || temp === 'menacing_villain') {
      return { openY: 0.56, squint: 22, tiltBoost: 14, browY: 10, browAngle: 24, pupilFactor: 0.48, gazeX: -4, gazeY: 5, glowBoost: false };
    }
    return { openY: 0.78, squint: 16, tiltBoost: -10, browY: -6, browAngle: -18, pupilFactor: 0.54, gazeX: 0, gazeY: 5, glowBoost: false };
  }
  if (expr === 'low_hp') {
    if (temp === 'deadpan') {
      return { openY: 0.68, squint: 10, tiltBoost: 0, browY: 2, browAngle: -6, pupilFactor: 0.82, gazeX: 0, gazeY: 3, glowBoost: false };
    }
    if (temp === 'stoic_cold' || temp === 'sage_calm' || temp === 'menacing_villain') {
      return { openY: 0.64, squint: 16, tiltBoost: 10, browY: 8, browAngle: 16, pupilFactor: 0.62, gazeX: 0, gazeY: 3, glowBoost: false };
    }
    return { openY: 0.7, squint: 14, tiltBoost: -4, browY: 2, browAngle: -12, pupilFactor: 0.64, gazeX: 0, gazeY: 4, glowBoost: false };
  }
  if (expr === 'guard') {
    return { openY: 0.66, squint: 18, tiltBoost: 14, browY: 12, browAngle: 24, pupilFactor: 0.62, gazeX: 0, gazeY: 0, glowBoost: false };
  }
  if (expr === 'smirk') {
    return { openY: 0.8, squint: 10, tiltBoost: 12, browY: 4, browAngle: 10, pupilFactor: 0.78, gazeX: 3, gazeY: 0, glowBoost: false };
  }
  if (expr === 'ko') {
    return { openY: 1, squint: 0, tiltBoost: 0, browY: 8, browAngle: -18, pupilFactor: 1, gazeX: 0, gazeY: 0, glowBoost: false };
  }
  // victory
  if (temp === 'deadpan') {
    return { openY: 0.94, squint: 2, tiltBoost: 0, browY: 0, browAngle: 0, pupilFactor: 1, gazeX: 0, gazeY: 0, glowBoost: false };
  }
  if (temp === 'stoic_cold' || temp === 'sage_calm') {
    return { openY: 0.86, squint: 6, tiltBoost: 4, browY: -4, browAngle: 2, pupilFactor: 0.95, gazeX: 0, gazeY: 0, glowBoost: false };
  }
  return { openY: 0.96, squint: 0, tiltBoost: -4, browY: -8, browAngle: -6, pupilFactor: 1.04, gazeX: 0, gazeY: 0, glowBoost: false };
}

function drawExpressionMouth(
  ctx: CanvasRenderingContext2D,
  spec: CharacterFaceSpec,
  expr: FaceAtlasExpression,
  mouthY: number
): void {
  const m = spec.mouth;
  if (m.kind === 'masked_hidden') return; // kakashi, nezuko, brook 3D mask/muzzle/skull

  const t = spec.temperament;
  if (expr === 'idle') {
    drawRestingMouth(ctx, m.kind, m.w, mouthY, m.curve, m.fang, m.color);
    return;
  }
  if (expr === 'charging') {
    if (t === 'stoic_cold' || t === 'sage_calm' || t === 'deadpan') {
      drawRestingMouth(ctx, 'dbz_grit', Math.max(42, m.w * 0.95), mouthY, -4);
    } else if (t === 'wild_maniac' || t === 'menacing_villain') {
      drawRestingMouth(ctx, 'wild_cackle', Math.max(54, m.w * 1.08), mouthY, 14);
    } else if (t === 'cocky_prince' || t === 'sly_jester') {
      drawRestingMouth(ctx, 'sharp_smirk', Math.max(48, m.w * 1.05), mouthY, 12);
    } else if (t === 'scared_nervous') {
      drawShoutMouth(ctx, mouthY + 4, 34, 34, 'top');
    } else {
      drawRestingMouth(ctx, 'dbz_grit', Math.max(52, m.w * 1.06), mouthY, -6);
    }
    return;
  }
  if (expr === 'attack') {
    if (t === 'stoic_cold' || t === 'sage_calm') {
      drawRestingMouth(ctx, 'determined_set', Math.max(46, m.w), mouthY, -4);
    } else if (t === 'deadpan') {
      drawRestingMouth(ctx, 'dbz_firm', Math.max(42, m.w), mouthY, -2);
    } else if (t === 'wild_maniac') {
      drawShoutMouth(ctx, mouthY + 4, 58, 44, 'fangs');
    } else if (t === 'cocky_prince' || t === 'menacing_villain' || t === 'sly_jester') {
      drawRestingMouth(ctx, 'angry_grit', Math.max(52, m.w * 1.05), mouthY, -4);
    } else {
      drawShoutMouth(ctx, mouthY + 6, Math.max(46, m.w * 0.98), 44, 'both');
    }
    return;
  }
  if (expr === 'special') {
    if (t === 'deadpan') {
      drawRestingMouth(ctx, 'jojo_stern', Math.max(46, m.w), mouthY, -6);
    } else if (t === 'stoic_cold' || t === 'sage_calm') {
      drawShoutMouth(ctx, mouthY + 6, Math.max(42, m.w * 0.92), 40, 'top');
    } else if (t === 'wild_maniac' || t === 'menacing_villain') {
      drawShoutMouth(ctx, mouthY + 6, 66, 52, 'fangs');
    } else {
      drawShoutMouth(ctx, mouthY + 6, 60, 50, 'both');
    }
    return;
  }
  if (expr === 'hurt') {
    if (t === 'deadpan') {
      drawRestingMouth(ctx, 'tiny_oval', 28, mouthY + 4, 0);
    } else if (t === 'stoic_cold' || t === 'sage_calm' || t === 'menacing_villain') {
      drawRestingMouth(ctx, 'grim_scowl', Math.max(44, m.w * 0.96), mouthY, -14);
    } else if (t === 'wild_maniac' || t === 'hero_fierce' || t === 'cocky_prince') {
      drawRestingMouth(ctx, 'dbz_grit', Math.max(52, m.w * 1.04), mouthY, -10);
    } else {
      drawShoutMouth(ctx, mouthY + 6, 40, 36, 'top');
    }
    return;
  }
  if (expr === 'low_hp') {
    if (t === 'deadpan') {
      drawRestingMouth(ctx, 'tired_sigh', 34, mouthY + 4, -6);
    } else if (t === 'stoic_cold' || t === 'sage_calm' || t === 'menacing_villain') {
      drawRestingMouth(ctx, 'dbz_grit', Math.max(44, m.w * 0.94), mouthY + 2, -10);
    } else {
      drawShoutMouth(ctx, mouthY + 6, Math.max(36, m.w * 0.78), 28, 'top');
    }
    return;
  }
  if (expr === 'guard') {
    drawRestingMouth(ctx, 'dbz_grit', Math.max(46, m.w * 0.98), mouthY, -6);
    return;
  }
  if (expr === 'smirk') {
    drawRestingMouth(ctx, 'sharp_smirk', Math.max(48, m.w * 1.05), mouthY, 14);
    return;
  }
  if (expr === 'ko') {
    // Preserve every character's distinctive defeated mouth!
    if (t === 'stoic_cold' || t === 'sage_calm' || t === 'menacing_villain') {
      drawRestingMouth(ctx, 'deep_frown', Math.max(40, m.w * 0.88), mouthY + 4, -14);
    } else if (t === 'wild_maniac' || t === 'hero_fierce') {
      drawRestingMouth(ctx, 'angry_grit', Math.max(42, m.w * 0.88), mouthY + 2, -12);
    } else if (t === 'cheerful_goofy' || t === 'scared_nervous') {
      // Dazed open O with tiny tongue
      ctx.save();
      ctx.fillStyle = '#5B0F18';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(256, mouthY + 6, 22, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F87171';
      ctx.beginPath();
      ctx.ellipse(256, mouthY + 14, 14, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (t === 'deadpan') {
      drawRestingMouth(ctx, 'tiny_oval', 32, mouthY + 4, 0);
    } else {
      drawRestingMouth(ctx, 'tired_sigh', Math.max(40, m.w * 0.86), mouthY + 4, -10);
    }
    return;
  }
  // victory
  if (t === 'deadpan') {
    drawRestingMouth(ctx, 'saitama_blank', 38, mouthY, 0);
  } else if (t === 'stoic_cold' || t === 'sage_calm') {
    drawRestingMouth(ctx, 'half_smirk', Math.max(44, m.w * 0.94), mouthY, 8);
  } else if (t === 'cocky_prince' || t === 'sly_jester') {
    drawRestingMouth(ctx, 'sharp_smirk', Math.max(54, m.w * 1.12), mouthY, 16);
  } else if (t === 'menacing_villain') {
    drawRestingMouth(ctx, 'haughty_curve', Math.max(56, m.w * 1.1), mouthY, 14);
  } else if (t === 'wild_maniac') {
    drawRestingMouth(ctx, 'wild_cackle', Math.max(60, m.w * 1.14), mouthY, 18);
  } else if (t === 'gentle_kind') {
    drawRestingMouth(ctx, 'soft_smile', Math.max(46, m.w * 1.02), mouthY, 16);
  } else {
    drawRestingMouth(ctx, 'd_grin', Math.max(58, m.w * 1.12), mouthY, 20);
  }
}

export function getFaceAtlasTexture512(
  profile: CharacterFaceProfile,
  expression: FaceAtlasExpression,
  eyeColor: string,
  skinColor: string,
  hairColor: string,
  facialMark: ChibiFacialMark,
  stageIndex: number
): THREE.Texture {
  const key = `atlas1024_v11_${profile.id}_s${stageIndex}_${facialMark}_${eyeColor}_${skinColor}_${hairColor}_${expression}`;
  const cached = getCachedAtlas(key);
  if (cached) return cached;

  const logicalSize = 512;
  const scaleFactor = 2;
  const size = logicalSize;
  const canvas = document.createElement('canvas');
  canvas.width = logicalSize * scaleFactor;
  canvas.height = logicalSize * scaleFactor;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const empty = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat);
    empty.needsUpdate = true;
    return empty;
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(scaleFactor, scaleFactor);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const spec = profile.spec;
  const lx = size * 0.5 - spec.spread;
  const rx = size * 0.5 + spec.spread;
  const ey = spec.eyeY;
  const mouthY = spec.mouthY ?? ey + 114;
  const delta = resolveExpressionDelta(expression, spec.temperament);

  // 1) Cached base layer (drawn 1:1 in 1024px space via logical 512 coords)
  ctx.drawImage(
    getBaseLayerCanvas(spec, skinColor, lx, rx, ey),
    0,
    0,
    logicalSize,
    logicalSize
  );

  // 2) Serious forehead shadow for Saitama deadpan intensity & special climax
  if (
    (spec.temperament === 'deadpan' && (expression === 'charging' || expression === 'attack' || expression === 'special')) ||
    (expression === 'special' && (spec.temperament === 'menacing_villain' || spec.temperament === 'stoic_cold'))
  ) {
    drawSeriousShadowLines(ctx, ey);
  }

  // 3) Eyes (unique per character & temperament per expression!)
  for (const side of [-1, 1] as const) {
    const cx = side === -1 ? lx : rx;
    const isLeftAnat = side === 1; // canvas right = character's left eye

    if (expression === 'ko') {
      drawCrossEyeKO(ctx, cx, ey, spec.eye.w);
      continue;
    }

    if (spec.closedLeftEye && isLeftAnat) {
      drawClosedScarEye(ctx, cx, ey, spec.eye.w, spec.eye.lashTop);
      continue;
    }

    // Personality-driven hurt eyes (NOT identical > < on everyone!)
    if (expression === 'hurt') {
      if (
        spec.temperament === 'cheerful_goofy' ||
        spec.temperament === 'gentle_kind' ||
        spec.temperament === 'scared_nervous'
      ) {
        drawWinceEye(ctx, cx, ey, side, spec.eye.w);
        continue;
      }
      if ((spec.temperament === 'hero_warm' || spec.temperament === 'hero_fierce' || spec.temperament === 'cocky_prince') && isLeftAnat) {
        // Asymmetric heroic wince: one tight shut, one fierce narrow glare!
        drawWinceEye(ctx, cx, ey, side, spec.eye.w);
        continue;
      }
    }

    // Victory closed happy arc for cheerful/gentle/sly wink!
    if (expression === 'victory') {
      if (spec.temperament === 'gentle_kind') {
        drawHappyArcEye(ctx, cx, ey, spec.eye.w);
        continue;
      }
      if (spec.temperament === 'sly_jester' && isLeftAnat) {
        drawHappyArcEye(ctx, cx, ey, spec.eye.w);
        continue;
      }
    }

    // Standard high-precision parametric eye
    ctx.save();
    const pt = traceParametricEye(
      ctx,
      cx,
      ey,
      side,
      spec.eye,
      delta.openY,
      delta.squint,
      delta.tiltBoost
    );
    ctx.fillStyle = spec.iris.sclera || '#FFFFFF';
    ctx.fill();

    // Clip iris + upper eyelid shadow strictly inside eye contour
    ctx.save();
    ctx.clip();

    // Subtle upper sclera shadow for real anime depth
    const scleraGrad = ctx.createLinearGradient(0, pt.topMidY, 0, pt.topMidY + 34);
    scleraGrad.addColorStop(0, 'rgba(30, 41, 59, 0.24)');
    scleraGrad.addColorStop(1, 'rgba(30, 41, 59, 0)');
    ctx.fillStyle = scleraGrad;
    ctx.fillRect(cx - spec.eye.w - 10, pt.topMidY - 8, spec.eye.w * 2 + 20, 42);

    const sideColor =
      side === -1
        ? spec.iris.leftColor || spec.iris.color
        : spec.iris.rightColor || spec.iris.color;
    drawIris(
      ctx,
      cx,
      ey + (delta.squint * 0.22),
      spec.iris,
      sideColor,
      delta.pupilFactor,
      delta.gazeX,
      delta.gazeY,
      delta.glowBoost
    );
    ctx.restore();

    // Crisp upper & lower lash ink contour
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = spec.eye.lashTop;
    ctx.beginPath();
    if (spec.eye.round && delta.openY > 0.72 && delta.squint < 12) {
      ctx.ellipse(
        cx,
        ey + delta.squint * 0.25,
        spec.eye.w * 0.96,
        spec.eye.h * delta.openY * 0.96,
        0,
        Math.PI,
        Math.PI * 2
      );
    } else {
      ctx.moveTo(pt.ox, pt.oy);
      if (spec.eye.flatTop) {
        ctx.bezierCurveTo(
          cx + side * spec.eye.w * 0.55,
          pt.topMidY + 4,
          cx - side * spec.eye.w * 0.38,
          pt.topMidY + 6,
          pt.ix,
          pt.iy
        );
      } else {
        ctx.bezierCurveTo(
          cx + side * spec.eye.w * 0.45,
          pt.topMidY - 8,
          cx - side * spec.eye.w * 0.42,
          pt.topMidY - 4,
          pt.ix,
          pt.iy
        );
      }
    }
    ctx.stroke();

    // Outer lash wing flick
    if (spec.eye.lashWing > 1) {
      ctx.lineWidth = Math.max(4, spec.eye.lashTop * 0.56);
      ctx.beginPath();
      ctx.moveTo(pt.ox, pt.oy);
      ctx.lineTo(pt.ox + side * spec.eye.lashWing, pt.oy - spec.eye.lashWing * 0.42);
      ctx.stroke();
    }

    // Crisp lower lid stroke
    if (spec.eye.lowerLid > 0.5) {
      ctx.lineWidth = Math.max(4.2, spec.eye.lowerLid);
      ctx.beginPath();
      ctx.moveTo(pt.ix + side * spec.eye.w * 0.24, pt.botMidY - 4);
      ctx.quadraticCurveTo(cx, pt.botMidY + 2, pt.ox - side * spec.eye.w * 0.16, pt.botMidY - 8);
      ctx.stroke();
    }

    // Upper eyelid fold crease
    if (spec.eye.crease && delta.openY > 0.5) {
      ctx.lineWidth = 4.2;
      ctx.strokeStyle = 'rgba(20, 14, 10, 0.56)';
      ctx.beginPath();
      ctx.moveTo(cx - side * spec.eye.w * 0.54, pt.topMidY - 12);
      ctx.quadraticCurveTo(cx, pt.topMidY - 22, cx + side * spec.eye.w * 0.62, pt.topMidY - 10);
      ctx.stroke();
    }

    ctx.restore();
  }

  // 4) Over-eye marks (glasses, goggles, shades, Zoro/Shanks/Kakashi eye scars, masks)
  if (spec.marks) {
    for (const m of spec.marks) {
      drawOverEyeMark(ctx, m, lx, rx, ey);
    }
  }

  // 5) Brows (with bold dark outline for light colors!)
  for (const side of [-1, 1] as const) {
    drawBrow(ctx, side === -1 ? lx : rx, ey, side, spec.brow, delta.browY, delta.browAngle);
  }

  // 6) Nose
  drawNose(ctx, spec.nose, ey);

  // 7) Expression-aware mouth
  drawExpressionMouth(ctx, spec, expression, mouthY);

  // 8) Anime comic accents (strictly temperament-appropriate!)
  const drawCombatScuffs = (ox: number, oy: number, alpha: number) => {
    ctx.save();
    ctx.strokeStyle = `rgba(92, 24, 24, ${alpha})`;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ox - 16, oy + 6);
    ctx.lineTo(ox + 16, oy - 6);
    ctx.moveTo(ox - 10, oy + 16);
    ctx.lineTo(ox + 14, oy + 7);
    ctx.stroke();
    ctx.restore();
  };

  if (
    expression === 'charging' &&
    spec.temperament === 'scared_nervous'
  ) {
    drawAnimeSweatDrop(ctx, rx + 72, ey - 58, 0.9);
  } else if (expression === 'hurt') {
    if (spec.temperament !== 'deadpan') {
      drawCombatScuffs(lx - 26, ey + 72, 0.65);
      drawCombatScuffs(rx + 28, ey + 66, 0.55);
    }
    if (spec.temperament !== 'deadpan' && spec.temperament !== 'stoic_cold') {
      drawAnimeSweatDrop(ctx, lx - 72, ey - 48, 0.95);
    }
  } else if (expression === 'low_hp') {
    drawCombatScuffs(lx - 28, ey + 74, 0.72);
    drawCombatScuffs(rx + 30, ey + 64, 0.68);
    drawAnimeSweatDrop(ctx, rx + 72, ey - 48, 0.95);
    drawAnimeSweatDrop(ctx, lx - 66, ey - 32, 0.65);
  } else if (expression === 'guard') {
    drawAnimeSweatDrop(ctx, rx + 70, ey - 54, 0.7);
  } else if (
    expression === 'special' &&
    (spec.temperament === 'hero_fierce' || spec.temperament === 'wild_maniac' || spec.temperament === 'cocky_prince')
  ) {
    drawAngerVein(ctx, rx + 62, ey - 98);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = FACE_ATLAS_ANISOTROPY;
  tex.needsUpdate = true;

  return setCachedAtlas(key, tex);
}
