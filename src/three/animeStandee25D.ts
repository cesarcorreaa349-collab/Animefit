import * as THREE from 'three';
import { CHARACTER_IMAGES } from '../data/characterImages';

export interface AnimeStandeeRig25D {
  root: THREE.Group;
  shadowOuter: THREE.Mesh;
  shadowCore: THREE.Mesh;
  pedestalRing: THREE.Mesh;
  auraGroup: THREE.Group;
  auraRings: THREE.Mesh[];
  auraFlames: THREE.Mesh[];
  pivot: THREE.Group;
  cardMesh: THREE.Mesh;
  cardMat: THREE.MeshBasicMaterial;
  flashMesh: THREE.Mesh;
  flashMat: THREE.MeshBasicMaterial;
  chargeOrb: THREE.Mesh;
  chargeOrbMat: THREE.MeshBasicMaterial;
  charId: string;
  auraColor: string;
  auraColorObj: THREE.Color;
  facingDir: number;
  idlePhase: number;
  dispose: () => void;
}

export interface AnimeStandeeAnimParams {
  dt: number;
  elapsed: number;
  camera: THREE.Camera;
  vx: number;
  vy: number;
  speedNorm: number;
  facingAngle: number;
  isMoving: boolean;
  isChargingKi: boolean;
  attackAnimTimer: number;
  staggerTimer: number;
  techCastPhase: 'none' | 'windup' | 'release';
  techCastProgress: number;
  techCastColorHex?: string;
  roundPose?: 'none' | 'victory' | 'defeat';
  kiRatio?: number;
  isDashing?: boolean;
}

// Shared cache so portraits & crest frames persist across rematches without reloading
const STANDEE_TEX_CACHE = new Map<string, THREE.CanvasTexture>();
const STANDEE_IMAGE_CACHE = new Map<string, HTMLImageElement>();
const STANDEE_LOADING = new Set<string>();
const CARD_W = 2.45;
const CARD_H = 3.18;

const CREST_W = 512;
const CREST_H = 664;

function traceCrestPath(ctx: CanvasRenderingContext2D, pad: number): void {
  const x0 = pad;
  const y0 = pad;
  const x1 = CREST_W - pad;
  const y1 = CREST_H - pad;
  const w = x1 - x0;
  const topCut = 52;
  const sideCut = 34;
  const botTip = 36;
  const midX = x0 + w * 0.5;

  ctx.beginPath();
  ctx.moveTo(x0 + topCut, y0);
  ctx.lineTo(x1 - topCut, y0);
  ctx.lineTo(x1, y0 + topCut + 10);
  ctx.lineTo(x1, y1 - sideCut - 34);
  ctx.lineTo(x1 - sideCut - 10, y1 - botTip);
  ctx.lineTo(midX, y1);
  ctx.lineTo(x0 + sideCut + 10, y1 - botTip);
  ctx.lineTo(x0, y1 - sideCut - 34);
  ctx.lineTo(x0, y0 + topCut + 10);
  ctx.closePath();
}

function getReadableInitials(charId: string): string {
  const cleaned = (charId || 'AF')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toUpperCase();
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).slice(0, 2);
  return cleaned.slice(0, 2) || 'AF';
}

function drawStandeeCanvas(
  canvas: HTMLCanvasElement,
  charId: string,
  auraColor: string,
  img: HTMLImageElement | null,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, CREST_W, CREST_H);

  // Outer ambient aura halo inside alpha bounds
  ctx.save();
  ctx.shadowColor = auraColor;
  ctx.shadowBlur = 22;
  traceCrestPath(ctx, 20);
  ctx.fillStyle = '#070A12';
  ctx.fill();
  ctx.restore();

  // Clip portrait region
  ctx.save();
  traceCrestPath(ctx, 28);
  ctx.clip();

  // Vibrant anime backdrop gradient behind character portrait
  const bg = ctx.createLinearGradient(0, 0, 0, CREST_H);
  bg.addColorStop(0, '#10182b');
  bg.addColorStop(0.55, '#19223a');
  bg.addColorStop(1, auraColor);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CREST_W, CREST_H);

  // Diagonal anime speed streaks in the background
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = auraColor;
  for (let i = -3; i < 9; i++) {
    ctx.beginPath();
    const sx = i * 86;
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 28, 0);
    ctx.lineTo(sx - 120, CREST_H);
    ctx.lineTo(sx - 148, CREST_H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    // Top-aligned cover crop so faces/eyes/hair never get sliced off
    const targetX = 24;
    const targetY = 24;
    const targetW = CREST_W - 48;
    const targetH = CREST_H - 48;
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = targetW / targetH;

    let drawW = targetW;
    let drawH = targetH;
    let drawX = targetX;
    let drawY = targetY;

    if (imgRatio > boxRatio) {
      drawH = targetH;
      drawW = drawH * imgRatio;
      drawX = targetX - (drawW - targetW) * 0.5;
    } else {
      drawW = targetW;
      drawH = drawW / imgRatio;
      // Favor top 12% so anime hair peaks and eyes sit heroically in frame
      drawY = targetY - Math.max(0, (drawH - targetH) * 0.12);
    }

    ctx.save();
    ctx.filter = 'contrast(1.09) saturate(1.16) brightness(1.03)';
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();

    // Subtle bottom energy rim fade so standee blends into ground aura
    const footFade = ctx.createLinearGradient(0, CREST_H * 0.68, 0, CREST_H);
    footFade.addColorStop(0, 'rgba(7,10,18,0)');
    footFade.addColorStop(0.75, 'rgba(7,10,18,0.22)');
    footFade.addColorStop(1, auraColor);
    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.fillStyle = footFade;
    ctx.fillRect(0, CREST_H * 0.68, CREST_W, CREST_H * 0.34);
    ctx.restore();
  } else {
    // Instant crisp fallback emblem so frame 1 is never blank
    const grad = ctx.createRadialGradient(
      CREST_W * 0.5,
      CREST_H * 0.42,
      20,
      CREST_W * 0.5,
      CREST_H * 0.42,
      210,
    );
    grad.addColorStop(0, auraColor);
    grad.addColorStop(1, 'rgba(15,23,42,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CREST_W, CREST_H);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '900 156px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getReadableInitials(charId), CREST_W * 0.5, CREST_H * 0.45);
  }

  // Glossy diagonal cel specular gleam across top edge
  const sheen = ctx.createLinearGradient(0, 20, CREST_W * 0.85, CREST_H * 0.42);
  sheen.addColorStop(0, 'rgba(255,255,255,0.26)');
  sheen.addColorStop(0.32, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(0.55, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, CREST_W, CREST_H * 0.5);

  ctx.restore();

  // Inner luminous aura bevel
  ctx.save();
  traceCrestPath(ctx, 29);
  ctx.strokeStyle = auraColor;
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.restore();

  // Crisp bright highlight hairline inside the bevel
  ctx.save();
  traceCrestPath(ctx, 35);
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // Thick cel-ink outer frame
  ctx.save();
  traceCrestPath(ctx, 20);
  ctx.strokeStyle = '#070A12';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.restore();

  // Top & bottom metallic diamond crest accents
  const drawDiamond = (cx: number, cy: number, r: number, fill: string) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.82, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r * 0.82, cy);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = '#070A12';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  };
  drawDiamond(CREST_W * 0.5, 22, 16, '#FFFFFF');
  drawDiamond(CREST_W * 0.5, CREST_H - 22, 18, auraColor);
}

function getOrCreateStandeeTexture(
  charId: string,
  auraColor: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const safeId = charId || 'goku';
  const safeAura = auraColor || '#38bdf8';
  const key = `${safeId}__${safeAura}`;
  const cached = STANDEE_TEX_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = CREST_W;
  canvas.height = CREST_H;

  const existingImg = STANDEE_IMAGE_CACHE.get(safeId) ?? null;
  drawStandeeCanvas(canvas, safeId, safeAura, existingImg);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy || 4));
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  STANDEE_TEX_CACHE.set(key, tex);

  const url = CHARACTER_IMAGES[safeId];
  if (url && !existingImg && !STANDEE_LOADING.has(safeId)) {
    STANDEE_LOADING.add(safeId);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      STANDEE_IMAGE_CACHE.set(safeId, img);
      STANDEE_LOADING.delete(safeId);
      // Redraw every cached texture sharing this charId (player + opponent aura variants)
      STANDEE_TEX_CACHE.forEach((cachedTex, cacheKey) => {
        if (cacheKey.startsWith(`${safeId}__`)) {
          const texAura = cacheKey.slice(safeId.length + 2) || safeAura;
          const c = cachedTex.image as HTMLCanvasElement;
          drawStandeeCanvas(c, safeId, texAura, img);
          cachedTex.needsUpdate = true;
        }
      });
    };
    img.onerror = () => {
      STANDEE_LOADING.delete(safeId);
    };
    img.src = url;
  }

  return tex;
}

let SHARED_SHADOW_TEX: THREE.CanvasTexture | null = null;
function getSoftShadowTexture(): THREE.CanvasTexture {
  if (SHARED_SHADOW_TEX) return SHARED_SHADOW_TEX;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, 'rgba(6,10,18,0.68)');
  g.addColorStop(0.55, 'rgba(6,10,18,0.30)');
  g.addColorStop(1, 'rgba(6,10,18,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  SHARED_SHADOW_TEX = t;
  return t;
}

let SHARED_AURA_RING_TEX: THREE.CanvasTexture | null = null;
function getAuraRingTexture(): THREE.CanvasTexture {
  if (SHARED_AURA_RING_TEX) return SHARED_AURA_RING_TEX;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const cx = 128;
  const cy = 128;
  const g = ctx.createRadialGradient(cx, cy, 42, cx, cy, 122);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.20)');
  g.addColorStop(0.76, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.88, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle radial energy ticks
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 84, cy + Math.sin(a) * 84);
    ctx.lineTo(cx + Math.cos(a) * 116, cy + Math.sin(a) * 116);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  SHARED_AURA_RING_TEX = t;
  return t;
}

let SHARED_FLAME_PETAL_TEX: THREE.CanvasTexture | null = null;
function getFlamePetalTexture(): THREE.CanvasTexture {
  if (SHARED_FLAME_PETAL_TEX) return SHARED_FLAME_PETAL_TEX;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(64, 240, 64, 10);
  g.addColorStop(0, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.58)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(64, 8);
  ctx.quadraticCurveTo(106, 98, 92, 198);
  ctx.lineTo(64, 248);
  ctx.lineTo(36, 198);
  ctx.quadraticCurveTo(22, 98, 64, 8);
  ctx.closePath();
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  SHARED_FLAME_PETAL_TEX = t;
  return t;
}

export function createAnimeStandee25D(
  charId: string,
  auraColor: string,
  maxAnisotropy = 4,
): AnimeStandeeRig25D {
  const root = new THREE.Group();
  const safeAura = auraColor || '#38bdf8';
  const auraColorObj = new THREE.Color(safeAura);

  // Dual-layer grounded anime contact shadow
  const shadowGeo = new THREE.PlaneGeometry(2.6, 1.55);
  const shadowOuterMat = new THREE.MeshBasicMaterial({
    map: getSoftShadowTexture(),
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const shadowOuter = new THREE.Mesh(shadowGeo, shadowOuterMat);
  shadowOuter.rotation.x = -Math.PI / 2;
  shadowOuter.position.y = 0.02;
  root.add(shadowOuter);

  const shadowCoreMat = new THREE.MeshBasicMaterial({
    map: getSoftShadowTexture(),
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const shadowCore = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.85), shadowCoreMat);
  shadowCore.rotation.x = -Math.PI / 2;
  shadowCore.position.y = 0.025;
  root.add(shadowCore);

  // Crisp glowing fighter stance ring on ground
  const pedestalRing = new THREE.Mesh(
    new THREE.PlaneGeometry(2.85, 2.85),
    new THREE.MeshBasicMaterial({
      map: getAuraRingTexture(),
      color: auraColorObj,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  pedestalRing.rotation.x = -Math.PI / 2;
  pedestalRing.position.y = 0.036;
  root.add(pedestalRing);

  // Behind-card aura vortex (ground rings + rising spiky cel flame petals)
  const auraGroup = new THREE.Group();
  root.add(auraGroup);

  const auraRings: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const rMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.25 + i * 0.55, 3.25 + i * 0.55),
      new THREE.MeshBasicMaterial({
        map: getAuraRingTexture(),
        color: i === 0 ? auraColorObj : new THREE.Color('#ffffff'),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.y = 0.06 + i * 0.14;
    auraGroup.add(rMesh);
    auraRings.push(rMesh);
  }

  const auraFlames: THREE.Mesh[] = [];
  const petalTex = getFlamePetalTexture();
  for (let i = 0; i < 5; i++) {
    const fMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 2.8),
      new THREE.MeshBasicMaterial({
        map: petalTex,
        color: i % 2 === 0 ? auraColorObj : new THREE.Color('#fff7d6'),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    fMesh.position.set(0, 1.35, -0.22);
    auraGroup.add(fMesh);
    auraFlames.push(fMesh);
  }

  // Animated standee pivot (base sits cleanly at ground contact y=0)
  const pivot = new THREE.Group();
  root.add(pivot);

  const cardTex = getOrCreateStandeeTexture(charId, safeAura, maxAnisotropy);
  const cardMat = new THREE.MeshBasicMaterial({
    map: cardTex,
    transparent: true,
    alphaTest: 0.04,
    side: THREE.DoubleSide,
    toneMapped: false, // keep official anime colors vivid and never washed out!
  });
  const cardMesh = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), cardMat);
  cardMesh.position.y = CARD_H * 0.5 + 0.14;
  cardMesh.renderOrder = 10;
  pivot.add(cardMesh);

  // Additive white impact / charge flash overlay clipped roughly to crest silhouette
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const flashMesh = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W * 0.94, CARD_H * 0.92), flashMat);
  flashMesh.position.set(0, CARD_H * 0.5 + 0.14, 0.04);
  flashMesh.renderOrder = 11;
  pivot.add(flashMesh);

  // Foreground energy orb pulsing during windup / Kamehameha / Rasengan / Ultimate charge
  const chargeOrbMat = new THREE.MeshBasicMaterial({
    color: auraColorObj,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const chargeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), chargeOrbMat);
  chargeOrb.position.set(0.65, 1.65, 0.35);
  chargeOrb.renderOrder = 14;
  pivot.add(chargeOrb);

  return {
    root,
    shadowOuter,
    shadowCore,
    pedestalRing,
    auraGroup,
    auraRings,
    auraFlames,
    pivot,
    cardMesh,
    cardMat,
    flashMesh,
    flashMat,
    chargeOrb,
    chargeOrbMat,
    charId,
    auraColor: safeAura,
    auraColorObj,
    facingDir: 1,
    idlePhase: Math.random() * Math.PI * 2,
    dispose: () => {
      // Do NOT dispose shared STANDEE_TEX_CACHE / SHARED_* textures!
      cardMat.dispose();
      flashMat.dispose();
      chargeOrbMat.dispose();
      shadowOuterMat.dispose();
      shadowCoreMat.dispose();
      (pedestalRing.material as THREE.Material).dispose();
      auraRings.forEach((m) => (m.material as THREE.Material).dispose());
      auraFlames.forEach((m) => (m.material as THREE.Material).dispose());
      cardMesh.geometry.dispose();
      flashMesh.geometry.dispose();
      chargeOrb.geometry.dispose();
      shadowGeo.dispose();
      shadowCore.geometry.dispose();
      pedestalRing.geometry.dispose();
      auraRings.forEach((m) => m.geometry.dispose());
      auraFlames.forEach((m) => m.geometry.dispose());
    },
  };
}

export function animateAnimeStandee25D(
  rig: AnimeStandeeRig25D,
  p: AnimeStandeeAnimParams,
): void {
  const { dt, elapsed, camera } = p;
  const phase = elapsed * 2.6 + rig.idlePhase;

  // Billboard standee to face the camera cleanly (horizontal yaw + gentle tilt-back)
  const camWorldPos = camera.position;
  const dxCam = camWorldPos.x - rig.root.position.x;
  const dzCam = camWorldPos.z - rig.root.position.z;
  rig.pivot.rotation.y = Math.atan2(dxCam, dzCam);

  // Determine left/right facing sign relative to camera plane
  const lookDirX = Math.sin(p.facingAngle);
  if (Math.abs(lookDirX) > 0.14) {
    rig.facingDir = lookDirX >= 0 ? 1 : -1;
  }

  let sx = 1;
  let sy = 1;
  let posY = 0;
  let posX = 0;
  let tiltZ = 0;
  let tiltX = -0.14; // slight heroic upright tilt toward camera
  let flashAlpha = 0;
  let auraIntensity = Math.min(0.45, (p.kiRatio ?? 0.3) * 0.25);
  let orbScale = 0;
  let orbAlpha = 0;

  if (p.roundPose === 'victory') {
    const bounce = Math.abs(Math.sin(elapsed * 5.2));
    posY = bounce * 0.42;
    sy = 1 + bounce * 0.06;
    sx = 1 - bounce * 0.03;
    tiltZ = Math.sin(elapsed * 4.5) * 0.05;
    auraIntensity = 0.82;
  } else if (p.roundPose === 'defeat') {
    posY = -0.22;
    sy = 0.84;
    sx = 1.06;
    tiltZ = -rig.facingDir * 0.38;
    tiltX = -0.28;
    auraIntensity = 0;
    rig.cardMat.color.setHex(0x64748b);
  } else {
    rig.cardMat.color.setHex(0xffffff);

    // Heroic breathing idle
    const breath = Math.sin(phase);
    sy = 1 + breath * 0.024;
    sx = 1 - breath * 0.014;
    posY = Math.max(0, breath * 0.05);

    if (p.isMoving) {
      const hop = Math.abs(Math.sin(elapsed * 12));
      posY += hop * 0.22;
      tiltZ = -rig.facingDir * (0.11 + Math.min(0.11, p.speedNorm * 0.09));
      sx *= 1.03;
      sy *= 0.98;
    }

    if (p.isDashing) {
      sx *= 1.16;
      sy *= 0.9;
      tiltZ = -rig.facingDir * 0.26;
      auraIntensity = Math.max(auraIntensity, 0.72);
    }

    if (p.isChargingKi) {
      const tremor = Math.sin(elapsed * 46) * 0.04;
      posY = 0.28 + Math.sin(elapsed * 6.5) * 0.09;
      posX += tremor;
      sx = 0.96;
      sy = 1.06;
      auraIntensity = 1.0;
      orbAlpha = 0.55;
      orbScale = 0.85 + Math.sin(elapsed * 18) * 0.22;
      flashAlpha = 0.14 + Math.abs(Math.sin(elapsed * 16)) * 0.12;
    }

    if (p.techCastPhase === 'windup') {
      const prog = Math.min(1, p.techCastProgress);
      const tremor = Math.sin(elapsed * 54) * (0.045 * prog);
      posX += -rig.facingDir * 0.22 * prog + tremor;
      sx = 0.9 + prog * 0.02;
      sy = 1.08 - prog * 0.12;
      tiltZ = rig.facingDir * 0.16 * prog;
      auraIntensity = 0.95;
      orbAlpha = 0.45 + prog * 0.5;
      orbScale = 0.5 + prog * 1.15;
      flashAlpha = 0.08 + prog * 0.22;
    } else if (p.techCastPhase === 'release') {
      const snap = Math.max(0, 1 - p.techCastProgress);
      posX += rig.facingDir * (0.34 + snap * 0.24);
      sx = 1.15 + snap * 0.12;
      sy = 0.93;
      tiltZ = -rig.facingDir * 0.24;
      auraIntensity = 1.0;
      orbAlpha = snap * 0.9;
      orbScale = 1.45 * snap;
      flashAlpha = snap * 0.38;
    } else if (p.attackAnimTimer > 0) {
      const pop = Math.min(1, p.attackAnimTimer / 0.22);
      posX += rig.facingDir * 0.28 * pop;
      sx = 1.12;
      sy = 0.94;
      tiltZ = -rig.facingDir * 0.19 * pop;
      flashAlpha = Math.max(flashAlpha, pop * 0.22);
    }

    if (p.staggerTimer > 0) {
      const hitShake = Math.sin(elapsed * 62) * 0.11;
      posX += -rig.facingDir * 0.24 + hitShake;
      posY += 0.12;
      tiltZ = rig.facingDir * 0.26;
      sx = 0.92;
      sy = 1.06;
      flashAlpha = Math.max(flashAlpha, Math.min(0.88, p.staggerTimer * 3.4));
    }
  }

  // Smooth interpolation to avoid snappy jitter
  const k = 1 - Math.exp(-Math.max(12, p.techCastPhase !== 'none' ? 28 : 18) * Math.max(0.008, dt));
  rig.pivot.position.x += (posX - rig.pivot.position.x) * k;
  rig.pivot.position.y += (posY - rig.pivot.position.y) * k;
  rig.pivot.rotation.z += (tiltZ - rig.pivot.rotation.z) * k;
  rig.pivot.rotation.x += (tiltX - rig.pivot.rotation.x) * k;
  rig.pivot.scale.x += (sx - rig.pivot.scale.x) * k;
  rig.pivot.scale.y += (sy - rig.pivot.scale.y) * k;

  // Flip inner card horizontally so portrait looks across the arena toward rival
  rig.cardMesh.scale.x = rig.facingDir;
  rig.flashMesh.scale.x = rig.facingDir;

  // Update ground ring & shadow shrink with altitude
  const shadowScale = Math.max(0.55, 1 - posY * 0.35);
  rig.shadowOuter.scale.set(shadowScale, shadowScale, 1);
  rig.shadowCore.scale.set(shadowScale, shadowScale, 1);
  rig.pedestalRing.rotation.z = elapsed * (p.isChargingKi ? 3.2 : 0.7);
  (rig.pedestalRing.material as THREE.MeshBasicMaterial).opacity =
    p.roundPose === 'defeat' ? 0.1 : 0.42 + auraIntensity * 0.48;

  // Drive flash tint (warm white for hit/cast)
  rig.flashMat.opacity = flashAlpha;

  // Tint aura/orb with active technique color when casting
  const activeAuraColor =
    p.techCastColorHex && p.techCastPhase !== 'none'
      ? new THREE.Color(p.techCastColorHex)
      : rig.auraColorObj;

  // Ground vortex aura rings
  for (let i = 0; i < rig.auraRings.length; i++) {
    const rm = rig.auraRings[i];
    const mat = rm.material as THREE.MeshBasicMaterial;
    const pulse = 0.88 + Math.sin(elapsed * (7 + i * 3) + i) * 0.18;
    rm.scale.setScalar(pulse * (0.85 + auraIntensity * 0.55));
    rm.rotation.z = elapsed * (i === 0 ? 2.6 : -3.4);
    mat.opacity = auraIntensity * (i === 0 ? 0.68 : 0.42);
    if (i === 0) mat.color.copy(activeAuraColor);
  }

  // Rising anime flame petals behind standee
  rig.auraGroup.rotation.y = rig.pivot.rotation.y;
  for (let i = 0; i < rig.auraFlames.length; i++) {
    const fm = rig.auraFlames[i];
    const mat = fm.material as THREE.MeshBasicMaterial;
    const wave = (elapsed * (2.8 + i * 0.45) + i * 0.73) % 1;
    const spread = (i - 2) * 0.52;
    fm.position.x = spread + Math.sin(elapsed * 8 + i) * 0.12;
    fm.position.y = 0.9 + wave * 1.55;
    fm.scale.set(0.85 + auraIntensity * 0.5, 0.7 + auraIntensity * 0.75 * (1 - wave * 0.4), 1);
    mat.opacity = auraIntensity * Math.sin(wave * Math.PI) * 0.78;
    if (i % 2 === 0) mat.color.copy(activeAuraColor);
  }

  // Foreground energy orb during windup / charge / release
  rig.chargeOrb.position.set(rig.facingDir * 0.68, 1.58, 0.36);
  rig.chargeOrb.scale.setScalar(Math.max(0.01, orbScale));
  rig.chargeOrbMat.opacity = orbAlpha;
  rig.chargeOrbMat.color.copy(activeAuraColor);
}

let SHARED_ANIME_FLOOR_TEX: THREE.CanvasTexture | null = null;
export function getSunlitAnimeFloorTexture(
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  if (SHARED_ANIME_FLOOR_TEX) return SHARED_ANIME_FLOOR_TEX;
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  // Rich weathered dojo stone/slate base so golden Ki, SSJ hair, and shockwaves pop vividly
  const baseGrad = ctx.createRadialGradient(size * 0.5, size * 0.48, 40, size * 0.5, size * 0.5, size * 0.64);
  baseGrad.addColorStop(0, '#7B6855');
  baseGrad.addColorStop(0.55, '#594A3D');
  baseGrad.addColorStop(1, '#312924');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle hand-painted weathered stone grain & atmospheric patches
  for (let i = 0; i < 110; i++) {
    const px = ((i * 197) % 1000) * (size / 1000);
    const py = ((i * 353) % 1000) * (size / 1000);
    const r = 22 + (i % 6) * 18;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,205,0.065)' : 'rgba(18,14,12,0.16)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flagstone grid tiles with crisp mortar lines & soft top bevel
  const cols = 8;
  const rows = 10;
  const tw = size / cols;
  const th = size / rows;
  ctx.strokeStyle = 'rgba(20,14,11,0.58)';
  ctx.lineWidth = 4.5;
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const shade = ((gx * 7 + gy * 13) % 5 - 2) * 0.025;
      ctx.fillStyle = shade >= 0 ? `rgba(255,232,198,${shade})` : `rgba(12,9,8,${-shade * 1.6})`;
      ctx.fillRect(gx * tw + 2, gy * th + 2, tw - 4, th - 4);
      ctx.strokeRect(gx * tw, gy * th, tw, th);
      // Crisp top rim highlight per stone tile
      ctx.fillStyle = 'rgba(255,236,204,0.13)';
      ctx.fillRect(gx * tw + 4, gy * th + 4, tw - 8, 4);
    }
  }

  // Painted anime tournament rings (warm gold + deep crimson + ivory trim)
  const cx = size * 0.5;
  const cy = size * 0.5;
  const drawRing = (r: number, color: string, width: number) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  drawRing(size * 0.41, 'rgba(18,12,10,0.68)', 20);
  drawRing(size * 0.41, '#F59E0B', 7.5);
  drawRing(size * 0.28, 'rgba(254,243,199,0.44)', 5);
  drawRing(size * 0.14, 'rgba(220,38,38,0.56)', 7);

  // Center martial-arts compass lines
  ctx.strokeStyle = 'rgba(24,18,14,0.42)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(size * 0.08, cy);
  ctx.lineTo(size * 0.92, cy);
  ctx.moveTo(cx, size * 0.08);
  ctx.lineTo(cx, size * 0.92);
  ctx.stroke();

  // Outer stone arena rim border
  ctx.strokeStyle = '#3B2C1D';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, size - 22, size - 22);
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 5;
  ctx.strokeRect(24, 24, size - 48, size - 48);

  // Subtle hand-inked surface cracks for battle-worn anime feel
  ctx.strokeStyle = 'rgba(42,30,18,0.42)';
  ctx.lineWidth = 2.5;
  const cracks = [
    [[140, 210], [180, 240], [215, 226]],
    [[790, 290], [835, 325], [875, 315]],
    [[260, 740], [310, 770], [340, 815]],
    [[710, 680], [748, 718], [790, 704]],
  ];
  for (const segs of cracks) {
    ctx.beginPath();
    ctx.moveTo(segs[0][0], segs[0][1]);
    for (let i = 1; i < segs.length; i++) ctx.lineTo(segs[i][0], segs[i][1]);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy || 4));
  tex.needsUpdate = true;
  SHARED_ANIME_FLOOR_TEX = tex;
  return tex;
}

let SHARED_CRATER_TEX: THREE.CanvasTexture | null = null;
export function getScorchCraterTexture(): THREE.CanvasTexture {
  if (SHARED_CRATER_TEX) return SHARED_CRATER_TEX;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;

  ctx.clearRect(0, 0, size, size);

  // Soft earthy sandstone scorch (zero stark black spider sticker!)
  const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, 118);
  g.addColorStop(0, 'rgba(72,49,31,0.48)');
  g.addColorStop(0.35, 'rgba(98,70,44,0.32)');
  g.addColorStop(0.68, 'rgba(128,95,60,0.12)');
  g.addColorStop(1, 'rgba(128,95,60,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 120, 0, Math.PI * 2);
  ctx.fill();

  // Subtle hairline sandstone fractures
  ctx.strokeStyle = 'rgba(66,46,28,0.42)';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + (i % 3) * 0.22;
    const len = 46 + (i % 3) * 14;
    ctx.lineWidth = i % 2 === 0 ? 1.8 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
    const midR = len * 0.55;
    ctx.lineTo(
      cx + Math.cos(a + 0.14) * midR,
      cy + Math.sin(a + 0.14) * midR,
    );
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }

  // Soft warm rim dust highlight
  ctx.strokeStyle = 'rgba(242,226,198,0.36)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 32, -0.4, 2.2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  SHARED_CRATER_TEX = tex;
  return tex;
}

let SHARED_SKY_DOME_TEX: THREE.CanvasTexture | null = null;
export function getAnimeSkyDomeTexture(): THREE.CanvasTexture {
  if (SHARED_SKY_DOME_TEX) return SHARED_SKY_DOME_TEX;
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Rich anime daytime azure-to-golden horizon sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0.0, '#1D4ED8');
  sky.addColorStop(0.28, '#3B82F6');
  sky.addColorStop(0.46, '#7DD3FC');
  sky.addColorStop(0.56, '#FDE68A');
  sky.addColorStop(0.64, '#E8C391');
  sky.addColorStop(0.75, '#5D8C68');
  sky.addColorStop(1.0, '#2F5E3F');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Subtle diagonal anime sun rays emanating near horizon center
  const sunX = w * 0.5;
  const sunY = h * 0.50;
  ctx.save();
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = '#FFFBEB';
  for (let i = 0; i < 12; i++) {
    const a0 = -Math.PI + (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(sunX, sunY);
    ctx.lineTo(sunX + Math.cos(a0) * 620, sunY + Math.sin(a0) * 420);
    ctx.lineTo(sunX + Math.cos(a0 + 0.14) * 620, sunY + Math.sin(a0 + 0.14) * 420);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Soft radiant anime sun halo
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 165);
  sunGlow.addColorStop(0, 'rgba(255,253,235,0.95)');
  sunGlow.addColorStop(0.25, 'rgba(254,240,138,0.68)');
  sunGlow.addColorStop(0.65, 'rgba(251,191,36,0.18)');
  sunGlow.addColorStop(1, 'rgba(251,191,36,0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 165, 0, Math.PI * 2);
  ctx.fill();

  // Distant cel-shaded stylized mountain silhouettes along horizon
  ctx.fillStyle = '#537BA4';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.6);
  const peaks = [
    [0, 0.58], [75, 0.51], [150, 0.57], [240, 0.49], [320, 0.56],
    [430, 0.53], [512, 0.57], [600, 0.5], [690, 0.56], [790, 0.48],
    [880, 0.55], [960, 0.51], [1024, 0.58],
  ];
  for (const [px, py] of peaks) ctx.lineTo(px, h * py);
  ctx.lineTo(w, h * 0.66);
  ctx.lineTo(0, h * 0.66);
  ctx.closePath();
  ctx.fill();

  // Crisp fluffy anime cumulus clouds painted across upper horizon
  const drawCloud = (cx: number, cy: number, s: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    // Warm blue-tinted underside shadow
    ctx.fillStyle = 'rgba(186,230,253,0.88)';
    ctx.beginPath();
    ctx.arc(-36, 8, 22, 0, Math.PI * 2);
    ctx.arc(0, 4, 28, 0, Math.PI * 2);
    ctx.arc(38, 10, 20, 0, Math.PI * 2);
    ctx.fill();
    // Bright sunlit ivory cloud puffs
    ctx.fillStyle = 'rgba(255,253,245,0.96)';
    ctx.beginPath();
    ctx.arc(-32, 0, 20, 0, Math.PI * 2);
    ctx.arc(-4, -10, 28, 0, Math.PI * 2);
    ctx.arc(26, -2, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawCloud(160, 210, 1.3);
  drawCloud(365, 195, 0.95);
  drawCloud(675, 200, 1.1);
  drawCloud(885, 215, 1.25);
  drawCloud(50, 240, 0.85);
  drawCloud(990, 238, 0.8);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  SHARED_SKY_DOME_TEX = tex;
  return tex;
}


