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
  const worldHeight = isTall ? 2.52 : 2.26;

  // Goku: Base & Kaioken use the new black-hair Base Goku sprite; SSJ+ uses the SSJ sprite
  if (id === 'goku') {
    if (stageIndex <= 1) {
      return {
        cacheKey: 'goku_base',
        url: GENERATED_CHIBI_URLS.goku_base,
        needsWhiteKeying: true,
        isPortraitCoin: false,
        worldHeight: 2.34,
      };
    }
    return {
      cacheKey: 'goku_ssj',
      url: '/assets/chibi/heroes/goku.png',
      needsWhiteKeying: false,
      isPortraitCoin: false,
      worldHeight: 2.46,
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

  // Fallback for the remaining roster: load the real official anime art via same-origin proxy
  return {
    cacheKey: `coin_${id}`,
    url: `/api/char-img/${encodeURIComponent(id)}`,
    needsWhiteKeying: false,
    isPortraitCoin: true,
    worldHeight: 2.05,
  };
}

interface CachedSpriteTexture {
  texture: THREE.CanvasTexture;
  aspect: number; // width / height after tight crop
  ready: boolean;
}

const spriteTexCache = new Map<string, CachedSpriteTexture>();

function buildPlaceholderCanvasTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 4;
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
    g.addColorStop(0, 'rgba(255,255,255,0.62)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.28)');
    g.addColorStop(0.78, 'rgba(255,255,255,0.08)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(96, 10);
    ctx.bezierCurveTo(148, 72, 178, 142, 152, 232);
    ctx.quadraticCurveTo(96, 250, 40, 232);
    ctx.bezierCurveTo(14, 142, 44, 72, 96, 10);
    ctx.closePath();
    ctx.fill();

    // Inner vertical flame tongues
    const inner = ctx.createLinearGradient(0, 240, 0, 36);
    inner.addColorStop(0, 'rgba(255,255,255,0.5)');
    inner.addColorStop(0.65, 'rgba(255,255,255,0.16)');
    inner.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = inner;
    for (const [cx, top, w] of [
      [96, 26, 26],
      [64, 76, 18],
      [128, 74, 18],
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
    g.addColorStop(0, 'rgba(18, 12, 6, 0.56)');
    g.addColorStop(0.55, 'rgba(28, 18, 8, 0.28)');
    g.addColorStop(1, 'rgba(28, 18, 8, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  sharedShadowTex = new THREE.CanvasTexture(c);
  return sharedShadowTex;
}

/**
 * Removes solid outer white background strictly via border-connected BFS flood fill,
 * preserving white clothes, capes, turbans, and eyes inside dark ink outlines.
 */
function keyOutOuterWhiteBackground(
  imgData: ImageData
): void {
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
    const sat = maxC - minC;
    return maxC >= 226 && minC >= 216 && sat <= 24;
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

  // Seed strictly from all four outer borders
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

  // Zero alpha for removed outer background pixels
  for (let i = 0; i < total; i += 1) {
    if (removed[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // 1px soft anti-alias edge polish to kill white JPEG compression halos
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const idx = y * w + x;
      if (removed[idx]) continue;
      const touchesBg =
        removed[idx - 1] ||
        removed[idx + 1] ||
        removed[idx - w] ||
        removed[idx + w];
      if (!touchesBg) continue;
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const lum = (r + g + b) / 3;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum > 188 && sat < 28) {
        data[p + 3] = Math.round(((255 - lum) / 67) * 180);
      } else if (lum > 145 && sat < 24) {
        // Darken light fringe slightly toward the ink outline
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
    // Crisp circular miniature token for roster characters without a custom chibi PNG
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (ctx) {
      const cx = size / 2;
      const cy = size / 2;
      const r = 114;

      // Clean dark ink drop shadow rim
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
      ctx.fillStyle = '#0B0F17';
      ctx.fill();

      // Subtle team/aura colored ring
      ctx.beginPath();
      ctx.arc(cx, cy, r + 1.5, 0, Math.PI * 2);
      ctx.fillStyle = auraHex;
      ctx.fill();

      // Clip anime official portrait squarely framed at head/upper torso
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

  // Downscale cleanly to max 512px tall for crisp mobile WebGL upload & fast BFS keying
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
  auraPlane: THREE.Mesh;
  auraMat: THREE.MeshBasicMaterial;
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

  // 1. Soft grounded contact shadow beneath feet
  const shadowGeo = new THREE.PlaneGeometry(1.55, 0.88);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.y = 0.015;
  root.add(shadowMesh);
  disposables.push(shadowGeo, shadowMat);

  // 2. Clean crisp team/aura floor ring
  const floorRingGeo = new THREE.RingGeometry(0.68, 0.84, 36);
  floorRingGeo.rotateX(-Math.PI / 2);
  const floorRingMat = new THREE.MeshBasicMaterial({
    color: teamColor,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const floorRing = new THREE.Mesh(floorRingGeo, floorRingMat);
  floorRing.position.y = 0.022;
  root.add(floorRing);
  disposables.push(floorRingGeo, floorRingMat);

  // 3. Camera-facing billboard pivot anchored cleanly at ground y = 0
  const billboardPivot = new THREE.Group();
  root.add(billboardPivot);

  const spritePivot = new THREE.Group();
  billboardPivot.add(spritePivot);

  // 4. Translucent rising Ki aura veil behind the miniature sprite (invisible unless charging/ulting)
  const auraGeo = new THREE.PlaneGeometry(spec.worldHeight * 1.15, spec.worldHeight * 1.28);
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
  auraPlane.position.set(0, spec.worldHeight * 0.56, -0.08);
  spritePivot.add(auraPlane);
  disposables.push(auraGeo, auraMat);

  // 5. Crisp borderless full-body miniature anime character sprite
  const spriteGeo = new THREE.PlaneGeometry(1, 1);
  // Shift geometry pivot so feet sit right at local y = 0
  spriteGeo.translate(0, 0.5, 0);

  const spriteMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.06,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const spriteMesh = new THREE.Mesh(spriteGeo, spriteMat);
  spriteMesh.position.y = 0.02;
  spritePivot.add(spriteMesh);
  disposables.push(spriteGeo, spriteMat);

  const rig: AnimeMiniSpriteRig25D = {
    root,
    billboardPivot,
    spritePivot,
    spriteMesh,
    spriteMat,
    auraPlane,
    auraMat,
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

  spriteMesh.scale.set(rig.baseWidth, rig.baseHeight, 1);

  // Apply cached or asynchronously decoded transparent texture
  const applyTexture = (entry: CachedSpriteTexture) => {
    spriteMat.map = entry.texture;
    spriteMat.needsUpdate = true;
    const clampedAspect = Math.max(0.46, Math.min(1.38, entry.aspect));
    rig.baseWidth = spec.worldHeight * clampedAspect;
    rig.baseHeight = spec.worldHeight;
    spriteMesh.scale.set(rig.baseWidth, rig.baseHeight, 1);
    shadowMesh.scale.set(
      Math.max(0.85, Math.min(1.35, clampedAspect * 1.18)),
      1,
      1
    );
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
        // Keep texture clean without showing broken cards or initials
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
  // Always orient billboard horizontally toward the camera with subtle tilt-back for 2.5D depth
  const camPos = p.camera.position;
  rig.root.getWorldPosition(_tmpVec);
  const dxCam = camPos.x - _tmpVec.x;
  const dzCam = camPos.z - _tmpVec.z;
  const yaw = Math.atan2(dxCam, dzCam);
  rig.billboardPivot.rotation.set(-0.22, yaw, 0);

  // Smooth horizontal flip hysteresis based on horizontal aim/facing
  const dirX = Math.cos(p.facingAngle);
  if (dirX > 0.22) rig.facingRight = true;
  else if (dirX < -0.22) rig.facingRight = false;
  const flipX = rig.facingRight ? 1 : -1;

  const t = p.elapsed;
  let posY = rig.isPortraitCoin ? 0.14 : 0.02;
  let posX = 0;
  let sx = 1.0;
  let sy = 1.0;
  let rotZ = 0;
  let auraOp = 0;
  let auraScale = 1.0;
  let tintColor = 0xffffff;
  let floorOp = 0.72;

  const speed = Math.hypot(p.vx, p.vy);
  const moveNorm = Math.min(1, speed / 150);

  if (p.roundPose === 'defeat') {
    rotZ = flipX * 1.42;
    posY = 0.28;
    sx = 0.96;
    sy = 0.92;
    floorOp = 0.22;
    tintColor = 0x94a3b8;
  } else if (p.roundPose === 'victory') {
    const hop = Math.abs(Math.sin(t * 7.2));
    posY += hop * 0.36;
    sx = 1 + (1 - hop) * 0.05;
    sy = 1 + hop * 0.06;
    auraOp = 0.26 + Math.sin(t * 10) * 0.08;
    auraScale = 1.02 + Math.sin(t * 12) * 0.05;
    floorOp = 0.92;
  } else if (p.isChargingKi) {
    // Classic planted stationary Ki charge stance
    const pulse = Math.sin(t * 36);
    const flicker = Math.sin(t * 24);
    sx = 1.07 + flicker * 0.025;
    sy = 0.91 - flicker * 0.02;
    posX = pulse * 0.032;
    posY = 0.01;
    auraOp = 0.48 + flicker * 0.14;
    auraScale = 1.08 + flicker * 0.08;
    rig.auraMat.color.set(rig.auraColor);
    rig.floorRingMat.color.set(rig.auraColor);
    floorOp = 0.88 + flicker * 0.1;
  } else if (p.isDashing) {
    sx = 1.12;
    sy = 0.92;
    rotZ = -flipX * 0.28;
    posY += 0.16;
    auraOp = 0.28;
    auraScale = 0.95;
    rig.auraMat.color.set(rig.teamColor);
    floorOp = 0.85;
  } else if (p.techCastPhase === 'windup') {
    const k = Math.max(0, Math.min(1, p.techCastProgress));
    sx = 1.08 + k * 0.08;
    sy = 0.92 - k * 0.05;
    rotZ = flipX * (0.14 * k);
    posX = Math.sin(t * 42) * 0.025 * k;
    auraOp = 0.34 + k * 0.28;
    auraScale = 1.04 + k * 0.18;
    rig.auraMat.color.set(p.techAccentColor || rig.auraColor);
    floorOp = 0.92;
  } else if (p.techCastPhase === 'release') {
    const k = Math.max(0, Math.min(1, p.techCastProgress));
    const punch = 1 - k;
    sx = 1.14 * punch + 1.0 * k;
    sy = 1.08 * punch + 1.0 * k;
    rotZ = -flipX * 0.16 * punch;
    posX = flipX * 0.18 * punch;
    auraOp = 0.42 * punch;
    auraScale = 1.18 + punch * 0.14;
    rig.auraMat.color.set(p.techAccentColor || rig.auraColor);
  } else if (p.attackAnimTimer > 0) {
    const punch = Math.min(1, p.attackAnimTimer / 0.22);
    sx = 1 + punch * 0.1;
    sy = 1 + punch * 0.06;
    rotZ = -flipX * 0.12 * punch;
    posX = flipX * 0.12 * punch;
  } else if (p.isMoving && moveNorm > 0.06) {
    const step = Math.sin(t * (10 + moveNorm * 5));
    posY += Math.abs(step) * 0.22 * moveNorm;
    rotZ = -flipX * (0.09 * moveNorm + step * 0.045);
    sx = 1 + (1 - Math.abs(step)) * 0.04;
    sy = 1 + Math.abs(step) * 0.04;
  } else {
    // Crisp alive breathing idle
    const breath = Math.sin(t * 3.8);
    sx = 1 - breath * 0.018;
    sy = 1 + breath * 0.028;
    if (rig.isPortraitCoin) posY += Math.sin(t * 3.2) * 0.06;
  }

  // Impact stagger & crisp hit flash
  if (p.staggerTimer > 0) {
    const s = Math.min(1, p.staggerTimer / 0.22);
    rotZ += flipX * 0.22 * s;
    posX -= flipX * 0.14 * s;
    sx *= 0.94;
    sy *= 1.05;
  }
  if (p.hitFlashTimer > 0) {
    tintColor = 0xffffff;
    auraOp = Math.max(auraOp, 0.36);
    rig.auraMat.color.set('#FFFFFF');
  } else if (!p.isChargingKi && p.techCastPhase === 'none') {
    rig.floorRingMat.color.set(rig.teamColor);
  }

  // Apply sprite transforms
  rig.spritePivot.position.set(posX, posY, 0);
  rig.spritePivot.rotation.z = rotZ;
  rig.spritePivot.scale.set(flipX * sx, sy, 1);

  // Subtle brightness boost on hit flash; pure un-washed colors otherwise
  if (p.hitFlashTimer > 0 && Math.floor(t * 35) % 2 === 0) {
    rig.spriteMat.color.setHex(0xffdddd);
  } else {
    rig.spriteMat.color.setHex(tintColor);
  }

  // Update translucent Ki aura behind character
  rig.auraPlane.visible = auraOp > 0.02;
  rig.auraMat.opacity = Math.max(0, Math.min(0.68, auraOp));
  rig.auraPlane.scale.set(
    auraScale * (1 + Math.sin(t * 18) * 0.04),
    auraScale * (1 + Math.cos(t * 16) * 0.05),
    1
  );

  // Ground shadow scales inversely with hop height
  const shScale = Math.max(0.72, 1 - posY * 0.35);
  rig.shadowMesh.scale.set(
    Math.max(0.85, (rig.baseWidth / rig.baseHeight) * 1.15) * shScale,
    1,
    shScale
  );
  rig.floorRingMat.opacity = floorOp;
  const ringPulse = p.isChargingKi ? 1.08 + Math.sin(t * 20) * 0.06 : 1.0;
  rig.floorRing.scale.setScalar(ringPulse);
}
