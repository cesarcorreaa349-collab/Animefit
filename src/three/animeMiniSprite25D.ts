import * as THREE from 'three';
import type { ChibiVisualProfile } from '../data/roomVisualCatalog';
import chibiGokuBaseUrl from '../assets/images/chibi_goku_base_1798243915247.jpg';
import chibiSasukeUrl from '../assets/images/chibi_sasuke_1798243915875.jpg';
import chibiDekuUrl from '../assets/images/chibi_deku_1798243916367.jpg';
import chibiSaitamaUrl from '../assets/images/chibi_saitama_1798243916860.jpg';
import chibiPiccoloUrl from '../assets/images/chibi_piccolo_1798243916925.jpg';
import chibiLeviUrl from '../assets/images/chibi_levi_1798243918126.jpg';

const GENERATED_CHIBI_URLS: Record<string, string> = {
  goku_base: chibiGokuBaseUrl,
  sasuke: chibiSasukeUrl,
  deku: chibiDekuUrl,
  saitama: chibiSaitamaUrl,
  piccolo: chibiPiccoloUrl,
  levi: chibiLeviUrl,
};

const PUBLIC_HERO_CHIBIS = new Set([
  'goku',
  'vegeta',
  'naruto',
  'luffy',
  'zoro',
  'tanjiro',
  'gojo',
  'ichigo',
  'jinwoo',
]);

const PUBLIC_BOSS_CHIBIS = new Set([
  'buu',
  'cell',
  'freezer',
  'kaido',
  'madara',
  'sukuna',
]);

const TALL_CHARACTER_IDS = new Set([
  'kaido',
  'madara',
  'cell',
  'freezer',
  'piccolo',
  'broly',
  'allmight',
  'gyomei',
  'endeavor',
]);

export interface MiniSpriteAssetSpec {
  cacheKey: string;
  url: string;
  needsWhiteKeying: boolean;
  isPortraitCoin: boolean;
  worldHeight: number;
}

export function resolveMiniSpriteAsset(
  charId: string,
  stageIndex = 0
): MiniSpriteAssetSpec {
  const id = (charId || 'goku').toLowerCase().trim();
  const isTall = TALL_CHARACTER_IDS.has(id);
  const worldHeight = isTall ? 3.68 : 3.35;

  // Goku: Base & Kaioken use the black-hair Base Goku sprite; SSJ+ uses the SSJ sprite
  if (id === 'goku') {
    if (stageIndex <= 1) {
      return {
        cacheKey: 'goku_base',
        url: GENERATED_CHIBI_URLS.goku_base,
        needsWhiteKeying: true,
        isPortraitCoin: false,
        worldHeight: 3.38,
      };
    }
    return {
      cacheKey: 'goku_ssj',
      url: '/assets/chibi/heroes/goku.png',
      needsWhiteKeying: false,
      isPortraitCoin: false,
      worldHeight: 3.55,
    };
  }

  if (GENERATED_CHIBI_URLS[id]) {
    return {
      cacheKey: `gen_${id}`,
      url: GENERATED_CHIBI_URLS[id],
      needsWhiteKeying: true,
      isPortraitCoin: false,
      worldHeight,
    };
  }

  if (PUBLIC_HERO_CHIBIS.has(id)) {
    return {
      cacheKey: `hero_${id}`,
      url: `/assets/chibi/heroes/${id}.png`,
      needsWhiteKeying: false,
      isPortraitCoin: false,
      worldHeight,
    };
  }

  if (PUBLIC_BOSS_CHIBIS.has(id)) {
    return {
      cacheKey: `boss_${id}`,
      url: `/assets/chibi/bosses/${id}.png`,
      needsWhiteKeying: false,
      isPortraitCoin: false,
      worldHeight,
    };
  }

  return {
    cacheKey: `coin_${id}`,
    url: `/api/char-img/${encodeURIComponent(id)}`,
    needsWhiteKeying: false,
    isPortraitCoin: true,
    worldHeight: 2.55,
  };
}

interface CachedSpriteTexture {
  texture: THREE.CanvasTexture;
  aspect: number;
  ready: boolean;
}

const spriteTexCache = new Map<string, CachedSpriteTexture>();

function buildPlaceholderCanvasTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 4;
  const ctx = c.getContext('2d');
  if (ctx) ctx.clearRect(0, 0, 4, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildAuraFlameTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, c.width, c.height);
    const g = ctx.createRadialGradient(96, 178, 8, 96, 148, 118);
    g.addColorStop(0, 'rgba(255,255,255,0.68)');
    g.addColorStop(0.42, 'rgba(255,255,255,0.32)');
    g.addColorStop(0.75, 'rgba(255,255,255,0.10)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(96, 10);
    ctx.bezierCurveTo(148, 72, 178, 142, 152, 232);
    ctx.quadraticCurveTo(96, 250, 40, 232);
    ctx.bezierCurveTo(14, 142, 44, 72, 96, 10);
    ctx.closePath();
    ctx.fill();

    const inner = ctx.createLinearGradient(0, 240, 0, 32);
    inner.addColorStop(0, 'rgba(255,255,255,0.52)');
    inner.addColorStop(0.62, 'rgba(255,255,255,0.18)');
    inner.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = inner;
    for (const [cx, top, w] of [
      [96, 24, 24],
      [62, 74, 16],
      [130, 72, 16],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx, top);
      ctx.quadraticCurveTo(cx + w, top + 85, cx + w * 0.72, 236);
      ctx.lineTo(cx - w * 0.72, 236);
      ctx.quadraticCurveTo(cx - w, top + 85, cx, top);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let sharedAuraFlameTex: THREE.CanvasTexture | null = null;
function getAuraFlameTexture(): THREE.CanvasTexture {
  if (!sharedAuraFlameTex) sharedAuraFlameTex = buildAuraFlameTexture();
  return sharedAuraFlameTex;
}

let sharedShadowTex: THREE.CanvasTexture | null = null;
function getContactShadowTexture(): THREE.CanvasTexture {
  if (sharedShadowTex) return sharedShadowTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
    g.addColorStop(0, 'rgba(18, 12, 8, 0.58)');
    g.addColorStop(0.5, 'rgba(24, 16, 12, 0.28)');
    g.addColorStop(1, 'rgba(24, 16, 12, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  sharedShadowTex = new THREE.CanvasTexture(c);
  return sharedShadowTex;
}

function keyOutOuterWhiteBackground(imgData: ImageData): void {
  const { width: w, height: h, data } = imgData;
  const total = w * h;
  const visited = new Uint8Array(total);
  const removed = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBgPixel = (idx: number): boolean => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const a = data[p + 3];
    if (a < 24) return true;
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    return maxC >= 226 && minC >= 216 && maxC - minC <= 24;
  };

  const enqueue = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    if (!isBgPixel(idx)) return;
    visited[idx] = 1;
    removed[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < w; x += 1) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 1; y < h - 1; y += 1) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    if (cx > 0) enqueue(cx - 1, cy);
    if (cx + 1 < w) enqueue(cx + 1, cy);
    if (cy > 0) enqueue(cx, cy - 1);
    if (cy + 1 < h) enqueue(cx, cy + 1);
  }

  for (let i = 0; i < total; i += 1) {
    if (removed[i]) data[i * 4 + 3] = 0;
  }

  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const idx = y * w + x;
      if (removed[idx]) continue;
      if (
        !removed[idx - 1] &&
        !removed[idx + 1] &&
        !removed[idx - w] &&
        !removed[idx + w]
      ) {
        continue;
      }
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const lum = (r + g + b) / 3;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum > 188 && sat < 28) {
        data[p + 3] = Math.round(((255 - lum) / 67) * 180);
      } else if (lum > 145 && sat < 24) {
        data[p] = Math.round(r * 0.45);
        data[p + 1] = Math.round(g * 0.45);
        data[p + 2] = Math.round(b * 0.45);
      }
    }
  }
}

function findOpaqueBounds(
  imgData: ImageData
): { minX: number; minY: number; maxX: number; maxY: number } | null {
  const { width: w, height: h, data } = imgData;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      if (data[(row + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  return { minX, minY, maxX, maxY };
}

function drawCroppedCharacterToCanvas(
  img: HTMLImageElement,
  spec: MiniSpriteAssetSpec,
  auraHex: string
): { canvas: HTMLCanvasElement; aspect: number } {
  if (spec.isPortraitCoin) {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (ctx) {
      const cx = size / 2;
      const cy = size / 2;
      const r = 114;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
      ctx.fillStyle = '#0B0F17';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, r + 1.5, 0, Math.PI * 2);
      ctx.fillStyle = auraHex;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, r - 4.5, 0, Math.PI * 2);
      ctx.clip();
      const iw = img.naturalWidth || 256;
      const ih = img.naturalHeight || 256;
      const scale = Math.max((r * 2) / iw, (r * 2) / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(img, cx - dw / 2, cy - dh * 0.42, dw, dh);
      ctx.restore();
    }
    return { canvas: c, aspect: 1.0 };
  }

  const maxDim = 512;
  const nw = img.naturalWidth || 256;
  const nh = img.naturalHeight || 256;
  const sc = Math.min(1, maxDim / Math.max(nw, nh));
  const sw = Math.max(16, Math.round(nw * sc));
  const sh = Math.max(16, Math.round(nh * sc));

  const tmp = document.createElement('canvas');
  tmp.width = sw;
  tmp.height = sh;
  const tctx = tmp.getContext('2d');
  if (!tctx) return { canvas: tmp, aspect: sw / sh };

  tctx.clearRect(0, 0, sw, sh);
  tctx.drawImage(img, 0, 0, sw, sh);

  const imgData = tctx.getImageData(0, 0, sw, sh);
  if (spec.needsWhiteKeying) {
    keyOutOuterWhiteBackground(imgData);
    tctx.putImageData(imgData, 0, 0);
  }

  const bounds = findOpaqueBounds(imgData);
  if (!bounds) return { canvas: tmp, aspect: sw / sh };

  const pad = 6;
  const bx = Math.max(0, bounds.minX - pad);
  const by = Math.max(0, bounds.minY - pad);
  const bw = Math.min(sw - bx, bounds.maxX - bounds.minX + 1 + pad * 2);
  const bh = Math.min(sh - by, bounds.maxY - bounds.minY + 1 + pad * 2);

  const out = document.createElement('canvas');
  out.width = bw;
  out.height = bh;
  const octx = out.getContext('2d');
  if (octx) {
    octx.clearRect(0, 0, bw, bh);
    octx.drawImage(tmp, bx, by, bw, bh, 0, 0, bw, bh);
  }

  return { canvas: out, aspect: bw / bh };
}

export interface AnimeMiniSpriteRig25D {
  root: THREE.Group;
  billboardPivot: THREE.Group;
  spritePivot: THREE.Group;
  spriteMesh: THREE.Mesh;
  spriteMat: THREE.MeshBasicMaterial;
  depthMeshes: THREE.Mesh[];
  depthMats: THREE.MeshBasicMaterial[];
  ghostMesh: THREE.Mesh;
  ghostMat: THREE.MeshBasicMaterial;
  castShadowPivot: THREE.Group;
  castShadowMesh: THREE.Mesh;
  castShadowMat: THREE.MeshBasicMaterial;
  auraPlane: THREE.Mesh;
  auraMat: THREE.MeshBasicMaterial;
  orbitRing: THREE.Mesh;
  orbitRingMat: THREE.MeshBasicMaterial;
  shardsGroup: THREE.Group;
  shardMeshes: THREE.Mesh[];
  shardMat: THREE.MeshBasicMaterial;
  floorRing: THREE.Mesh;
  floorRingMat: THREE.MeshBasicMaterial;
  shadowMesh: THREE.Mesh;
  baseWidth: number;
  baseHeight: number;
  facingRight: boolean;
  auraColor: string;
  teamColor: string;
  isPortraitCoin: boolean;
  dispose: () => void;
}

export interface AnimeMiniSpriteAnimParams {
  dt: number;
  elapsed: number;
  camera: THREE.Camera;
  vx: number;
  vy: number;
  facingAngle: number;
  isMoving: boolean;
  isChargingKi: boolean;
  isDashing: boolean;
  attackAnimTimer: number;
  hitFlashTimer: number;
  staggerTimer: number;
  techCastPhase: 'none' | 'windup' | 'release';
  techCastProgress: number;
  techAccentColor?: string;
  roundPose?: 'none' | 'normal' | 'victory' | 'defeat';
}

const EXTRUSION_LAYER_COUNT = 6;
const EXTRUSION_STEP = 0.056;
const SHARD_COUNT = 6;

export function buildAnimeMiniSpriteRig25D(opts: {
  charId: string;
  stageIndex?: number;
  profile: ChibiVisualProfile;
  isOpponent: boolean;
}): AnimeMiniSpriteRig25D {
  const spec = resolveMiniSpriteAsset(opts.charId, opts.stageIndex ?? 0);
  const auraColor = opts.profile.auraColor || (opts.isOpponent ? '#FB7185' : '#38BDF8');
  const teamColor = opts.isOpponent ? '#FB7185' : '#38BDF8';

  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // Shared grounded plane geometry (pivot anchored at feet y = 0)
  const spriteGeo = new THREE.PlaneGeometry(1, 1);
  spriteGeo.translate(0, 0.5, 0);
  disposables.push(spriteGeo);

  // 1. Tight contact shadow right beneath feet
  const shadowGeo = new THREE.PlaneGeometry(1.9, 1.05);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.y = 0.015;
  root.add(shadowMesh);
  disposables.push(shadowGeo, shadowMat);

  // 2. REAL character-shaped directional cast shadow stretched across sandstone floor
  const castShadowPivot = new THREE.Group();
  castShadowPivot.position.set(0, 0.018, 0);
  // Cast diagonally back-left away from golden afternoon key light
  castShadowPivot.rotation.y = -0.58;
  root.add(castShadowPivot);

  const castShadowMat = new THREE.MeshBasicMaterial({
    color: 0x161224,
    transparent: true,
    opacity: 0.44,
    alphaTest: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const castShadowMesh = new THREE.Mesh(spriteGeo, castShadowMat);
  // Lay silhouette flat onto ground pointing away from sun
  castShadowMesh.rotation.x = -Math.PI / 2;
  castShadowMesh.visible = false;
  castShadowPivot.add(castShadowMesh);
  disposables.push(castShadowMat);

  // 3. Sculpted 3D base team/aura ring on the arena slab
  const floorRingGeo = new THREE.RingGeometry(0.84, 1.04, 42);
  floorRingGeo.rotateX(-Math.PI / 2);
  const floorRingMat = new THREE.MeshBasicMaterial({
    color: teamColor,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const floorRing = new THREE.Mesh(floorRingGeo, floorRingMat);
  floorRing.position.y = 0.025;
  root.add(floorRing);
  disposables.push(floorRingGeo, floorRingMat);

  // 4. True 3D spatial tilted energy orbit ring (wraps BEHIND and IN FRONT of the fighter!)
  const orbitRingGeo = new THREE.TorusGeometry(1.18, 0.048, 8, 40);
  const orbitRingMat = new THREE.MeshBasicMaterial({
    color: auraColor,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const orbitRing = new THREE.Mesh(orbitRingGeo, orbitRingMat);
  orbitRing.position.y = 1.08;
  orbitRing.rotation.x = Math.PI * 0.44;
  orbitRing.visible = false;
  root.add(orbitRing);
  disposables.push(orbitRingGeo, orbitRingMat);

  // 5. True 3D rising crystal energy shards orbiting the fighter (front + back spatial depth)
  const shardsGroup = new THREE.Group();
  shardsGroup.visible = false;
  root.add(shardsGroup);
  const shardGeo = new THREE.ConeGeometry(0.11, 0.56, 4);
  const shardMat = new THREE.MeshBasicMaterial({
    color: auraColor,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  disposables.push(shardGeo, shardMat);
  const shardMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < SHARD_COUNT; i += 1) {
    const sh = new THREE.Mesh(shardGeo, shardMat);
    shardsGroup.add(sh);
    shardMeshes.push(sh);
  }

  // 6. Camera-facing sculpted 2.5D pivot anchored cleanly at ground y = 0
  const billboardPivot = new THREE.Group();
  root.add(billboardPivot);

  const spritePivot = new THREE.Group();
  billboardPivot.add(spritePivot);

  // 7. Translucent rising Ki aura veil behind the figure
  const auraGeo = new THREE.PlaneGeometry(spec.worldHeight * 1.12, spec.worldHeight * 1.26);
  const auraMat = new THREE.MeshBasicMaterial({
    map: getAuraFlameTexture(),
    color: auraColor,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const auraPlane = new THREE.Mesh(auraGeo, auraMat);
  auraPlane.position.set(0, spec.worldHeight * 0.55, -0.22);
  spritePivot.add(auraPlane);
  disposables.push(auraGeo, auraMat);

  // 8. Dash/lunge trailing translucent sprite afterimage ghost
  const ghostMat = new THREE.MeshBasicMaterial({
    color: teamColor,
    transparent: true,
    opacity: 0,
    alphaTest: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const ghostMesh = new THREE.Mesh(spriteGeo, ghostMat);
  ghostMesh.position.set(0, 0.02, -0.28);
  ghostMesh.visible = false;
  spritePivot.add(ghostMesh);
  disposables.push(ghostMat);

  // 9. Multi-layer 3D extruded diorama thickness slab (solid dark sculpted edge behind sprite)
  const depthMeshes: THREE.Mesh[] = [];
  const depthMats: THREE.MeshBasicMaterial[] = [];
  for (let i = 1; i <= EXTRUSION_LAYER_COUNT; i += 1) {
    const shade = i === EXTRUSION_LAYER_COUNT ? 0x0b0f18 : 0x1e2536;
    const dMat = new THREE.MeshBasicMaterial({
      color: shade,
      transparent: true,
      alphaTest: 0.25,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const dMesh = new THREE.Mesh(spriteGeo, dMat);
    dMesh.position.set(0, 0.02, -i * EXTRUSION_STEP);
    dMesh.visible = false;
    spritePivot.add(dMesh);
    depthMeshes.push(dMesh);
    depthMats.push(dMat);
    disposables.push(dMat);
  }

  // 10. Crisp borderless full-color miniature anime front sprite
  const spriteMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.08,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const spriteMesh = new THREE.Mesh(spriteGeo, spriteMat);
  spriteMesh.position.set(0, 0.02, 0.01);
  spriteMesh.visible = false;
  spritePivot.add(spriteMesh);
  disposables.push(spriteMat);

  const rig: AnimeMiniSpriteRig25D = {
    root,
    billboardPivot,
    spritePivot,
    spriteMesh,
    spriteMat,
    depthMeshes,
    depthMats,
    ghostMesh,
    ghostMat,
    castShadowPivot,
    castShadowMesh,
    castShadowMat,
    auraPlane,
    auraMat,
    orbitRing,
    orbitRingMat,
    shardsGroup,
    shardMeshes,
    shardMat,
    floorRing,
    floorRingMat,
    shadowMesh,
    baseWidth: spec.worldHeight * 0.78,
    baseHeight: spec.worldHeight,
    facingRight: !opts.isOpponent,
    auraColor,
    teamColor,
    isPortraitCoin: spec.isPortraitCoin,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };

  const applyScale = (w: number, h: number) => {
    spriteMesh.scale.set(w, h, 1);
    ghostMesh.scale.set(w, h, 1);
    for (const dm of depthMeshes) {
      dm.scale.set(w * 1.008, h * 1.005, 1);
    }
    castShadowMesh.scale.set(w, h * 0.74, 1);
  };
  applyScale(rig.baseWidth, rig.baseHeight);

  const applyTexture = (entry: CachedSpriteTexture) => {
    spriteMat.map = entry.texture;
    spriteMat.needsUpdate = true;
    spriteMesh.visible = true;
    ghostMat.map = entry.texture;
    ghostMat.needsUpdate = true;
    castShadowMat.map = entry.texture;
    castShadowMat.needsUpdate = true;
    castShadowMesh.visible = true;
    for (let i = 0; i < depthMats.length; i += 1) {
      depthMats[i].map = entry.texture;
      depthMats[i].needsUpdate = true;
      depthMeshes[i].visible = true;
    }
    const clampedAspect = Math.max(0.46, Math.min(1.38, entry.aspect));
    rig.baseWidth = spec.worldHeight * clampedAspect;
    rig.baseHeight = spec.worldHeight;
    applyScale(rig.baseWidth, rig.baseHeight);
    shadowMesh.scale.set(Math.max(0.95, Math.min(1.45, clampedAspect * 1.25)), 1, 1);
  };

  const cached = spriteTexCache.get(spec.cacheKey);
  if (cached && cached.ready) {
    applyTexture(cached);
  } else {
    if (!cached) {
      const placeholder = buildPlaceholderCanvasTexture();
      spriteTexCache.set(spec.cacheKey, {
        texture: placeholder,
        aspect: 0.78,
        ready: false,
      });
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const { canvas, aspect } = drawCroppedCharacterToCanvas(img, spec, auraColor);
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        const entry: CachedSpriteTexture = { texture: tex, aspect, ready: true };
        spriteTexCache.set(spec.cacheKey, entry);
        applyTexture(entry);
      } catch {
        // Keep clean silent fallback
      }
    };
    img.src = spec.url;
  }

  return rig;
}

const _tmpVec = new THREE.Vector3();

export function animateAnimeMiniSprite25D(
  rig: AnimeMiniSpriteRig25D,
  p: AnimeMiniSpriteAnimParams
): void {
  // Orient sculpted 2.5D figure toward camera with subtle fighting-axis perspective yaw
  // so the 4-layer extruded thickness slab & leaning motion visibly pop in 3D space!
  const camPos = p.camera.position;
  rig.root.getWorldPosition(_tmpVec);
  const dxCam = camPos.x - _tmpVec.x;
  const dzCam = camPos.z - _tmpVec.z;
  const baseYaw = Math.atan2(dxCam, dzCam);

  // Smooth horizontal flip hysteresis
  const dirX = Math.cos(p.facingAngle);
  if (dirX > 0.2) rig.facingRight = true;
  else if (dirX < -0.2) rig.facingRight = false;
  const flipX = rig.facingRight ? 1 : -1;

  const t = p.elapsed;
  const speed = Math.hypot(p.vx, p.vy);
  const moveNorm = Math.min(1, speed / 150);

  // Subtle 3D hero yaw turn + pitch forward into movement/attacks (reveals real side thickness!)
  const dynamicTurnYaw =
    THREE.MathUtils.clamp((p.vx / 180) * 0.26, -0.26, 0.26) +
    (p.isDashing ? flipX * 0.22 : 0) +
    (p.techCastPhase === 'release' ? flipX * 0.16 * (1 - p.techCastProgress) : 0);
  const dynamicPitchX =
    -0.08 +
    (p.isMoving ? moveNorm * 0.14 : 0) +
    (p.isDashing ? 0.24 : 0) +
    (p.techCastPhase === 'release' ? 0.18 * (1 - p.techCastProgress) : 0);
  rig.billboardPivot.rotation.set(dynamicPitchX, baseYaw + dynamicTurnYaw, 0);

  let posY = rig.isPortraitCoin ? 0.22 : 0.02;
  let posX = 0;
  let sx = 1.0;
  let sy = 1.0;
  let rotZ = 0;
  let auraOp = 0;
  let auraScale = 1.0;
  let orbitOp = 0;
  let orbitColor = rig.auraColor;
  let shardOp = 0;
  let ghostOp = 0;
  let tintColor = 0xffffff;
  let floorOp = 0.8;

  if (p.roundPose === 'defeat') {
    rotZ = flipX * 1.44;
    posY = 0.34;
    sx = 0.96;
    sy = 0.92;
    floorOp = 0.22;
    tintColor = 0x94a3b8;
  } else if (p.roundPose === 'victory') {
    const hop = Math.abs(Math.sin(t * 7.2));
    posY += hop * 0.44;
    sx = 1 + (1 - hop) * 0.05;
    sy = 1 + hop * 0.07;
    auraOp = 0.28 + Math.sin(t * 10) * 0.08;
    auraScale = 1.04 + Math.sin(t * 12) * 0.06;
    orbitOp = 0.65;
    floorOp = 0.95;
  } else if (p.isChargingKi) {
    const pulse = Math.sin(t * 36);
    const flicker = Math.sin(t * 24);
    sx = 1.08 + flicker * 0.03;
    sy = 0.90 - flicker * 0.025;
    posX = pulse * 0.038;
    posY = 0.01;
    auraOp = 0.52 + flicker * 0.14;
    auraScale = 1.12 + flicker * 0.08;
    orbitOp = 0.88;
    shardOp = 0.85;
    orbitColor = rig.auraColor;
    rig.auraMat.color.set(rig.auraColor);
    rig.floorRingMat.color.set(rig.auraColor);
    floorOp = 0.94;
  } else if (p.isDashing) {
    sx = 1.14;
    sy = 0.92;
    rotZ = -flipX * 0.32;
    posY += 0.26;
    auraOp = 0.32;
    auraScale = 0.98;
    orbitOp = 0.55;
    orbitColor = rig.teamColor;
    ghostOp = 0.44;
    rig.auraMat.color.set(rig.teamColor);
    floorOp = 0.88;
  } else if (p.techCastPhase === 'windup') {
    const k = Math.max(0, Math.min(1, p.techCastProgress));
    sx = 1.08 + k * 0.09;
    sy = 0.91 - k * 0.05;
    rotZ = flipX * (0.16 * k);
    posX = Math.sin(t * 42) * 0.028 * k;
    auraOp = 0.38 + k * 0.28;
    auraScale = 1.06 + k * 0.2;
    orbitOp = 0.5 + k * 0.42;
    shardOp = 0.35 + k * 0.55;
    orbitColor = p.techAccentColor || rig.auraColor;
    rig.auraMat.color.set(orbitColor);
    floorOp = 0.95;
  } else if (p.techCastPhase === 'release') {
    const k = Math.max(0, Math.min(1, p.techCastProgress));
    const punch = 1 - k;
    sx = 1.18 * punch + 1.0 * k;
    sy = 1.10 * punch + 1.0 * k;
    rotZ = -flipX * 0.2 * punch;
    posX = flipX * 0.26 * punch;
    posY += 0.14 * punch;
    auraOp = 0.46 * punch;
    auraScale = 1.2 + punch * 0.16;
    orbitOp = 0.82 * punch;
    shardOp = 0.72 * punch;
    ghostOp = 0.38 * punch;
    orbitColor = p.techAccentColor || rig.auraColor;
    rig.auraMat.color.set(orbitColor);
  } else if (p.attackAnimTimer > 0) {
    const punch = Math.min(1, p.attackAnimTimer / 0.22);
    sx = 1 + punch * 0.12;
    sy = 1 + punch * 0.07;
    rotZ = -flipX * 0.16 * punch;
    posX = flipX * 0.16 * punch;
    ghostOp = punch * 0.26;
  } else if (p.isMoving && moveNorm > 0.06) {
    const step = Math.sin(t * (10 + moveNorm * 5));
    posY += Math.abs(step) * 0.32 * moveNorm;
    rotZ = -flipX * (0.12 * moveNorm + step * 0.05);
    sx = 1 + (1 - Math.abs(step)) * 0.05;
    sy = 1 + Math.abs(step) * 0.05;
  } else {
    const breath = Math.sin(t * 3.8);
    sx = 1 - breath * 0.02;
    sy = 1 + breath * 0.032;
    if (rig.isPortraitCoin) posY += Math.sin(t * 3.2) * 0.08;
  }

  // Impact stagger & crisp hit flash
  if (p.staggerTimer > 0) {
    const s = Math.min(1, p.staggerTimer / 0.22);
    rotZ += flipX * 0.26 * s;
    posX -= flipX * 0.18 * s;
    sx *= 0.93;
    sy *= 1.06;
  }
  if (p.hitFlashTimer > 0) {
    auraOp = Math.max(auraOp, 0.38);
    rig.auraMat.color.set('#FFFFFF');
  } else if (!p.isChargingKi && p.techCastPhase === 'none') {
    rig.floorRingMat.color.set(rig.teamColor);
  }

  // Apply sculpted 2.5D figure transform
  rig.spritePivot.position.set(posX, posY, 0);
  rig.spritePivot.rotation.z = rotZ;
  rig.spritePivot.scale.set(flipX * sx, sy, 1);

  if (p.hitFlashTimer > 0 && Math.floor(t * 35) % 2 === 0) {
    rig.spriteMat.color.setHex(0xffdddd);
  } else {
    rig.spriteMat.color.setHex(tintColor);
  }

  // Dash trailing silhouette afterimage
  rig.ghostMesh.visible = ghostOp > 0.03;
  if (rig.ghostMesh.visible) {
    rig.ghostMat.opacity = ghostOp;
    rig.ghostMat.color.set(p.techAccentColor || rig.teamColor);
    rig.ghostMesh.position.set(-flipX * 0.65, 0.04, -0.32);
  }

  // 3D Spatial orbiting Ki ring (passes both behind and in front of legs/torso!)
  rig.orbitRing.visible = orbitOp > 0.02;
  if (rig.orbitRing.visible) {
    rig.orbitRingMat.opacity = Math.min(0.92, orbitOp);
    rig.orbitRingMat.color.set(orbitColor);
    const rScale = p.isChargingKi
      ? 1.0 + Math.sin(t * 14) * 0.09
      : 0.96 + (p.techCastPhase === 'release' ? p.techCastProgress * 0.55 : 0);
    rig.orbitRing.scale.setScalar(rScale);
    rig.orbitRing.rotation.z = t * 5.2;
    rig.orbitRing.position.y = 0.85 + Math.sin(t * 6.5) * 0.25 + posY * 0.4;
  }

  // 3D Rising orbiting Ki crystal shards (true front/back depth!)
  rig.shardsGroup.visible = shardOp > 0.02;
  if (rig.shardsGroup.visible) {
    rig.shardMat.opacity = Math.min(0.9, shardOp);
    rig.shardMat.color.set(orbitColor);
    for (let i = 0; i < rig.shardMeshes.length; i += 1) {
      const sh = rig.shardMeshes[i];
      const ang = t * 4.4 + (i * Math.PI * 2) / rig.shardMeshes.length;
      const cycle = ((t * 2.2 + i * 0.37) % 1);
      const rad = 1.05 + Math.sin(cycle * Math.PI) * 0.32;
      sh.position.set(
        Math.cos(ang) * rad,
        0.22 + cycle * (rig.baseHeight * 0.95),
        Math.sin(ang) * rad
      );
      sh.rotation.set(0.18 * Math.sin(ang), -ang, 0.14 * Math.cos(ang));
      const sc = Math.sin(cycle * Math.PI) * 1.15;
      sh.scale.set(sc * 0.85, sc * 1.25, sc * 0.85);
    }
  }

  // Translucent Ki aura veil behind figure
  rig.auraPlane.visible = auraOp > 0.02;
  rig.auraMat.opacity = Math.max(0, Math.min(0.68, auraOp));
  rig.auraPlane.scale.set(
    auraScale * (1 + Math.sin(t * 18) * 0.04),
    auraScale * (1 + Math.cos(t * 16) * 0.05),
    1
  );

  // Sync directional cast shadow with flip, stretch & hop height
  rig.castShadowMesh.scale.set(
    flipX * rig.baseWidth * (0.98 + posY * 0.12),
    rig.baseHeight * (0.76 + posY * 0.34),
    1
  );
  rig.castShadowMat.opacity =
    p.roundPose === 'defeat' ? 0.18 : Math.max(0.16, 0.36 - posY * 0.14);

  // Contact shadow scales inversely with hop height
  const shScale = Math.max(0.7, 1 - posY * 0.3);
  rig.shadowMesh.scale.set(
    Math.max(0.95, (rig.baseWidth / rig.baseHeight) * 1.22) * shScale,
    1,
    shScale
  );
  rig.floorRingMat.opacity = floorOp;
  rig.floorRing.scale.setScalar(
    p.isChargingKi ? 1.1 + Math.sin(t * 20) * 0.07 : 1.0
  );
}
