import * as THREE from 'three';
import type { MiniPetDef } from '../data/petsCatalog';
import type { ChibiVisualProfile } from '../data/roomVisualCatalog';
import type { AnimeAccessoryDef } from '../types/animefit';
import { buildDetailedPetMesh3D, disposePetMesh3D } from './petBuilder3D';

// Shared unit geometries (never disposed per-fighter)
const GEO = {
  sphere: new THREE.SphereGeometry(1, 22, 16),
  sphereLow: new THREE.SphereGeometry(1, 14, 10),
  capsule: new THREE.CapsuleGeometry(0.5, 0.8, 8, 14),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 18),
  cone: new THREE.ConeGeometry(1, 1, 12),
  octa: new THREE.OctahedronGeometry(1, 0),
  box: new THREE.BoxGeometry(1, 1, 1),
  torus: new THREE.TorusGeometry(1, 0.22, 10, 26),
  ring: new THREE.RingGeometry(0.72, 1, 28),
  disc: new THREE.CircleGeometry(1, 24),
  plane: new THREE.PlaneGeometry(1, 1),
};

// Cached procedural garment & VFX textures
const GARMENT_TEXTURE_CACHE = new Map<string, THREE.CanvasTexture>();
let SHADOW_TEXTURE: THREE.CanvasTexture | null = null;
let AURA_RING_TEXTURE: THREE.CanvasTexture | null = null;

function shiftHex(hex: string, delta: number): string {
  const clean = (hex || '#38BDF8').replace('#', '');
  if (clean.length !== 6) return '#38BDF8';
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return '#38BDF8';
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + delta));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + delta));
  const b = Math.max(0, Math.min(255, (num & 0xff) + delta));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function getGarmentTexture(
  primaryHex: string,
  secondaryHex: string,
  outfitStyle: string,
  skinHex = '#FDE2C4'
): THREE.CanvasTexture {
  const key = `${outfitStyle}:${primaryHex}:${secondaryHex}:${skinHex}`;
  const cached = GARMENT_TEXTURE_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, shiftHex(primaryHex, 26));
    grad.addColorStop(0.55, primaryHex);
    grad.addColorStop(1, shiftHex(primaryHex, -34));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    if (outfitStyle === 'haori_checker') {
      // Tanjiro's unmistakable emerald & pitch-black Ichimatsu haori over Demon Corps black inner uniform
      ctx.fillStyle = '#0F172A';
      for (let y = 0; y < 256; y += 32) {
        for (let x = 0; x < 256; x += 32) {
          if (((x + y) / 32) % 2 === 0) ctx.fillRect(x, y, 32, 32);
        }
      }
      ctx.fillStyle = '#0B0F19';
      ctx.fillRect(104, 0, 48, 256);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(100, 178, 56, 18);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(122, 40, 12, 12);
      ctx.fillRect(122, 86, 12, 12);
    } else if (outfitStyle === 'haori_triangle') {
      // Zenitsu's yellow-orange gradient haori with crisp white triangle scales
      const zGrad = ctx.createLinearGradient(0, 0, 0, 256);
      zGrad.addColorStop(0, '#FDE047');
      zGrad.addColorStop(0.65, '#FACC15');
      zGrad.addColorStop(1, '#EA580C');
      ctx.fillStyle = zGrad;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#FFFBEB';
      for (let y = 14; y < 256; y += 44) {
        for (let x = 10; x < 256; x += 44) {
          ctx.beginPath();
          ctx.moveTo(x + 15, y);
          ctx.lineTo(x + 30, y + 26);
          ctx.lineTo(x, y + 26);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(110, 0, 36, 160);
    } else if (outfitStyle === 'haori_flame') {
      // Rengoku / Shinobu / Mitsuri white haori with vibrant flame/wing lower hem
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(106, 0, 44, 256);
      ctx.fillStyle = secondaryHex;
      for (let x = 0; x < 256; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 256);
        ctx.lineTo(x + 16, 165);
        ctx.lineTo(x + 32, 256);
        ctx.closePath();
        ctx.fill();
      }
    } else if (outfitStyle === 'haori_split') {
      // Giyu's iconic half-burgundy, half-geometric pattern haori
      ctx.fillStyle = '#881337';
      ctx.fillRect(0, 0, 128, 256);
      ctx.fillStyle = '#15803D';
      ctx.fillRect(128, 0, 128, 256);
      ctx.fillStyle = '#FACC15';
      for (let y = 16; y < 256; y += 48) {
        for (let x = 140; x < 256; x += 48) {
          ctx.fillRect(x, y, 22, 22);
        }
      }
      ctx.fillStyle = '#F97316';
      for (let y = 40; y < 256; y += 48) {
        for (let x = 162; x < 256; x += 48) {
          ctx.fillRect(x, y, 16, 16);
        }
      }
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(114, 0, 28, 256);
    } else if (outfitStyle === 'akatsuki_cloak') {
      // Pitch-black Akatsuki cloak with crisp red lining + signature white-rimmed red clouds
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(122, 0, 12, 256);
      const drawCloud = (cx: number, cy: number, s: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);
        ctx.fillStyle = '#EF4444';
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(-10, 4, 12, 0, Math.PI * 2);
        ctx.arc(8, -2, 15, 0, Math.PI * 2);
        ctx.arc(20, 6, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };
      drawCloud(56, 72, 1.0);
      drawCloud(196, 134, 1.0);
      drawCloud(68, 198, 0.9);
      drawCloud(190, 220, 0.85);
    } else if (outfitStyle === 'gi_orange') {
      // Goku / Krilin orange gi with deep-blue V undershirt, white Kame circle crest, and blue obi sash
      ctx.fillStyle = secondaryHex;
      ctx.beginPath();
      ctx.moveTo(76, 0);
      ctx.lineTo(128, 92);
      ctx.lineTo(180, 0);
      ctx.closePath();
      ctx.fill();
      // White Turtle/Kame emblem disc on chest
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(154, 72, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(144, 66);
      ctx.lineTo(164, 66);
      ctx.moveTo(154, 58);
      ctx.lineTo(154, 84);
      ctx.stroke();
      // Blue obi waist band
      ctx.fillStyle = secondaryHex;
      ctx.fillRect(0, 178, 256, 30);
    } else if (outfitStyle === 'gi_purple') {
      // Piccolo / Gohan demon gi with V-cut collar and red obi sash
      ctx.fillStyle = shiftHex(primaryHex, -32);
      ctx.beginPath();
      ctx.moveTo(80, 0);
      ctx.lineTo(128, 86);
      ctx.lineTo(176, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = secondaryHex;
      ctx.fillRect(0, 176, 256, 28);
    } else if (outfitStyle === 'saiyan_armor' || outfitStyle === 'saint_cloth') {
      // Ribbed dark undersuit with bright sculpted breastplate & gold straps
      ctx.fillStyle = primaryHex;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = secondaryHex;
      ctx.fillRect(36, 20, 184, 148);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 10;
      ctx.strokeRect(40, 24, 176, 140);
      // Shoulder strap stripes
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(58, 0, 22, 70);
      ctx.fillRect(176, 0, 22, 70);
    } else if (outfitStyle === 'naruto_track') {
      // Naruto orange jumpsuit with dark navy/black shoulders + crisp white zipper + Uzumaki swirl
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, 256, 56);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(123, 0, 10, 256);
      // Red Uzumaki swirl crest
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(166, 98, 16, 0, Math.PI * 1.75);
      ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 182, 256, 22);
    } else if (outfitStyle === 'konoha_vest') {
      // Chunin flak vest with double chest pockets + red Uzumaki spiral
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, 0, 256, 36);
      ctx.fillStyle = shiftHex(primaryHex, -22);
      ctx.fillRect(50, 74, 48, 56);
      ctx.fillRect(158, 74, 48, 56);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(124, 34, 8, 222);
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(128, 128, 16, 0, Math.PI * 1.8);
      ctx.stroke();
    } else if (outfitStyle === 'pirate_vest') {
      // Open pirate vest revealing chest skin + iconic chest scar + bright sash
      ctx.fillStyle = skinHex;
      ctx.fillRect(88, 0, 80, 186);
      // Warm chest contour + subtle X scar
      ctx.strokeStyle = '#B91C1C';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(108, 46);
      ctx.lineTo(148, 92);
      ctx.moveTo(148, 46);
      ctx.lineTo(108, 92);
      ctx.stroke();
      // Gold vest buttons
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(80, 56, 6, 0, Math.PI * 2);
      ctx.arc(80, 108, 6, 0, Math.PI * 2);
      ctx.arc(176, 56, 6, 0, Math.PI * 2);
      ctx.arc(176, 108, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = secondaryHex;
      ctx.fillRect(0, 184, 256, 26);
    } else if (outfitStyle === 'shihakusho') {
      // Black Soul Reaper kosode with crisp white V collar + crimson diagonal strap
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(78, 0);
      ctx.lineTo(128, 86);
      ctx.lineTo(178, 0);
      ctx.stroke();
      ctx.strokeStyle = secondaryHex;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(40, 0);
      ctx.lineTo(210, 188);
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 180, 256, 22);
    } else if (outfitStyle === 'captain_haori') {
      // White Gotei 13 Captain Haori over black shihakusho with black diamond-tooth hem
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(102, 0, 52, 256);
      for (let x = 16; x < 256; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 222);
        ctx.lineTo(x + 14, 194);
        ctx.lineTo(x + 28, 222);
        ctx.lineTo(x + 14, 248);
        ctx.closePath();
        ctx.fill();
      }
    } else if (outfitStyle === 'jujutsu_uniform') {
      // Dark indigo Jujutsu uniform with asymmetrical overlap & iconic gold swirl button
      ctx.fillStyle = primaryHex;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = shiftHex(primaryHex, 28);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(106, 0);
      ctx.lineTo(148, 120);
      ctx.lineTo(148, 256);
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(146, 54, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = secondaryHex;
      ctx.fillRect(0, 0, 256, 22);
    } else if (outfitStyle === 'hero_suit') {
      // Iconic MHA / Saitama V-stripes + utility belt capsules
      ctx.fillStyle = primaryHex;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = secondaryHex;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(46, 0);
      ctx.lineTo(128, 118);
      ctx.lineTo(210, 0);
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(86, 8, 84, 24);
      ctx.fillStyle = secondaryHex;
      ctx.fillRect(0, 178, 256, 28);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(108, 172, 40, 38);
    } else if (outfitStyle === 'survey_corps') {
      // Cropped tan/green AoT jacket with white inner shirt & brown ODM harness straps
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(92, 0, 72, 180);
      ctx.fillStyle = '#451A03';
      ctx.fillRect(74, 0, 14, 256);
      ctx.fillRect(168, 0, 14, 256);
      ctx.fillRect(0, 118, 256, 14);
      ctx.fillRect(0, 178, 256, 22);
      // Wings of Freedom blue/white crest
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(178, 66, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (outfitStyle === 'shadow_coat' || outfitStyle === 'alchemist_coat') {
      // Sharp anime trench coat with wide lapels + glowing trim + waist belt
      ctx.fillStyle = primaryHex;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#090D16';
      ctx.fillRect(96, 0, 64, 256);
      ctx.strokeStyle = secondaryHex;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(74, 0);
      ctx.lineTo(116, 128);
      ctx.moveTo(182, 0);
      ctx.lineTo(140, 128);
      ctx.stroke();
      ctx.fillStyle = secondaryHex;
      ctx.fillRect(0, 180, 256, 22);
    } else if (outfitStyle === 'sage_robe') {
      // Flowing sage / Hokage kimono robe with bold flame/sash hem
      ctx.fillStyle = primaryHex;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = secondaryHex;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(64, 0);
      ctx.lineTo(128, 120);
      ctx.lineTo(192, 0);
      ctx.stroke();
      ctx.fillStyle = secondaryHex;
      for (let x = 0; x < 256; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 256);
        ctx.lineTo(x + 16, 198);
        ctx.lineTo(x + 32, 256);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Crisp cloth weave + diagonal sash + lapel V trim
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      for (let y = 24; y < 256; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      ctx.fillStyle = secondaryHex;
      ctx.fillRect(0, 178, 256, 24);
      ctx.strokeStyle = secondaryHex;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(76, 0);
      ctx.lineTo(128, 108);
      ctx.lineTo(180, 0);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  GARMENT_TEXTURE_CACHE.set(key, tex);
  return tex;
}

export function getSoftShadowTexture(): THREE.CanvasTexture {
  if (SHADOW_TEXTURE) return SHADOW_TEXTURE;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.92)');
    grad.addColorStop(0.45, 'rgba(2, 6, 23, 0.62)');
    grad.addColorStop(0.75, 'rgba(2, 6, 23, 0.22)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  SHADOW_TEXTURE = tex;
  return tex;
}

export function getAuraRingTexture(): THREE.CanvasTexture {
  if (AURA_RING_TEXTURE) return AURA_RING_TEXTURE;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 18, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.58, 'rgba(255,255,255,0.22)');
    grad.addColorStop(0.82, 'rgba(255,255,255,0.85)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(64, 64, 50, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  AURA_RING_TEXTURE = tex;
  return tex;
}

// Pure 3D Chibi procedural rendering — zero 2D image loaders in Salas arenas

function makeMat(
  colorHex: string | number,
  opts?: {
    roughness?: number;
    metalness?: number;
    clearcoat?: number;
    emissive?: string | number;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    side?: THREE.Side;
    map?: THREE.Texture;
  }
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: opts?.roughness ?? 0.44,
    metalness: opts?.metalness ?? 0.08,
    clearcoat: opts?.clearcoat ?? 0.14,
    clearcoatRoughness: 0.28,
    emissive:
      opts?.emissive !== undefined
        ? new THREE.Color(opts.emissive)
        : new THREE.Color(0x000000),
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
    transparent: opts?.transparent ?? false,
    opacity: opts?.opacity ?? 1,
    side: opts?.side ?? THREE.FrontSide,
    map: opts?.map ?? null,
  });
}

function addPart(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number],
  scale: [number, number, number],
  rot?: [number, number, number],
  castShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function buildHair3D(
  headGroup: THREE.Group,
  profile: ChibiVisualProfile,
  stageIndex = 0
): void {
  const glowBoost = stageIndex > 0 ? 0.14 + Math.min(0.22, stageIndex * 0.04) : 0;
  const hairMat = makeMat(profile.hairColor, {
    roughness: 0.34,
    metalness: 0.18,
    clearcoat: stageIndex > 0 ? 0.45 : 0.2,
    emissive: stageIndex > 0 ? profile.hairColor : '#000000',
    emissiveIntensity: glowBoost,
  });
  const secHairMat = profile.hairSecondaryColor
    ? makeMat(profile.hairSecondaryColor, {
        roughness: 0.34,
        metalness: 0.18,
        clearcoat: stageIndex > 0 ? 0.45 : 0.2,
      })
    : hairMat;

  const style = profile.hairStyle;

  if (style === 'bald') return;

  if (style === 'freezer_dome') {
    // Sleek glossy cranial bio-dome + side ear pods
    const domeMat = makeMat(profile.hairColor, { roughness: 0.18, metalness: 0.35 });
    addPart(headGroup, GEO.sphere, domeMat, [0, 0.15, -0.02], [0.33, 0.25, 0.33]);
    addPart(headGroup, GEO.cylinder, domeMat, [-0.42, 0.0, 0], [0.09, 0.16, 0.09], [0, 0, Math.PI / 2]);
    addPart(headGroup, GEO.cylinder, domeMat, [0.42, 0.0, 0], [0.09, 0.16, 0.09], [0, 0, Math.PI / 2]);
    return;
  }

  if (style === 'cell_crown') {
    const blackCap = makeMat('#111827', { roughness: 0.22, metalness: 0.38 });
    addPart(headGroup, GEO.sphere, blackCap, [0, 0.14, 0], [0.36, 0.26, 0.36]);
    // Iconic twin Cell crown horns
    addPart(headGroup, GEO.cone, hairMat, [-0.24, 0.56, -0.05], [0.16, 0.56, 0.14], [-0.15, 0, 0.28]);
    addPart(headGroup, GEO.cone, hairMat, [0.24, 0.56, -0.05], [0.16, 0.56, 0.14], [-0.15, 0, -0.28]);
    return;
  }

  if (style === 'buu_tentacle') {
    addPart(headGroup, GEO.sphere, hairMat, [0, 0.3, -0.04], [0.14, 0.22, 0.14]);
    addPart(headGroup, GEO.capsule, hairMat, [0, 0.48, -0.18], [0.16, 0.24, 0.16], [-0.85, 0, 0]);
    return;
  }

  if (style === 'cloud_nika') {
    const cloudMat = makeMat('#F8FAFC', {
      roughness: 0.38,
      emissive: '#E0F2FE',
      emissiveIntensity: 0.28,
    });
    const puffs: Array<[number, number, number, number]> = [
      [0, 0.36, 0.04, 0.22],
      [-0.24, 0.32, 0.06, 0.19],
      [0.24, 0.32, 0.06, 0.19],
      [-0.36, 0.16, -0.06, 0.18],
      [0.36, 0.16, -0.06, 0.18],
      [0, 0.26, -0.26, 0.24],
      [-0.18, 0.2, -0.28, 0.2],
      [0.18, 0.2, -0.28, 0.2],
    ];
    for (const [x, y, z, r] of puffs) {
      addPart(headGroup, GEO.sphereLow, cloudMat, [x, y, z], [r, r * 0.9, r]);
    }
    return;
  }

  // Base hair skull cap for haired styles
  if (style === 'split_half') {
    addPart(headGroup, GEO.sphere, hairMat, [-0.12, 0.1, -0.04], [0.34, 0.36, 0.38]);
    addPart(headGroup, GEO.sphere, secHairMat, [0.12, 0.1, -0.04], [0.34, 0.36, 0.38]);
    addPart(headGroup, GEO.cone, hairMat, [-0.14, 0.24, 0.26], [0.1, 0.22, 0.08], [2.4, 0, 0.25]);
    addPart(headGroup, GEO.cone, secHairMat, [0.14, 0.24, 0.26], [0.1, 0.22, 0.08], [2.4, 0, -0.25]);
    return;
  }

  // Standard fitted scalp cap
  addPart(headGroup, GEO.sphere, hairMat, [0, 0.1, -0.05], [0.43, 0.39, 0.42]);

  if (style === 'vegeta_flame') {
    if (profile.charId === 'allmight') {
      // All Might's unmistakable towering twin golden V-bangs + swept crown
      addPart(headGroup, GEO.cone, hairMat, [-0.14, 0.5, 0.24], [0.11, 0.56, 0.11], [0.22, 0, 0.26]);
      addPart(headGroup, GEO.cone, hairMat, [0.14, 0.5, 0.24], [0.11, 0.56, 0.11], [0.22, 0, -0.26]);
      addPart(headGroup, GEO.cone, hairMat, [-0.26, 0.34, -0.02], [0.15, 0.4, 0.15], [-0.15, 0, 0.42]);
      addPart(headGroup, GEO.cone, hairMat, [0.26, 0.34, -0.02], [0.15, 0.4, 0.15], [-0.15, 0, -0.42]);
      addPart(headGroup, GEO.cone, hairMat, [0, 0.26, -0.34], [0.22, 0.38, 0.16], [-1.0, 0, 0]);
    } else {
      // Vegeta's unmistakable tall pointed flame cone + M-shaped widow's peak hairline
      addPart(headGroup, GEO.cone, hairMat, [0, 0.54, -0.02], [0.3, 0.72, 0.27], [-0.12, 0, 0]);
      addPart(headGroup, GEO.cone, hairMat, [-0.18, 0.38, 0.02], [0.16, 0.44, 0.16], [0.05, 0, 0.38]);
      addPart(headGroup, GEO.cone, hairMat, [0.18, 0.38, 0.02], [0.16, 0.44, 0.16], [0.05, 0, -0.38]);
      // Signature M-shaped widow's peak
      addPart(headGroup, GEO.cone, hairMat, [0, 0.28, 0.33], [0.1, 0.2, 0.08], [2.45, 0, 0]);
      addPart(headGroup, GEO.cone, hairMat, [-0.26, 0.22, 0.28], [0.09, 0.22, 0.09], [2.2, 0, 0.3]);
      addPart(headGroup, GEO.cone, hairMat, [0.26, 0.22, 0.28], [0.09, 0.22, 0.09], [2.2, 0, -0.3]);
      addPart(headGroup, GEO.cone, hairMat, [0, 0.22, -0.34], [0.24, 0.42, 0.18], [-1.05, 0, 0]);
    }
  } else if (style === 'spiky_saiyan') {
    // Goku's iconic asymmetrical side-sweeping giant spikes (3 left, 4 right + crown + front bangs)
    const gokuSpikes: Array<[number, number, number, number, number, number, number, number]> = [
      // [x, y, z, rx, rz, w, len, matIndex]
      [-0.36, 0.34, -0.04, -0.22, 1.05, 0.16, 0.56, 0],
      [-0.32, 0.16, -0.08, -0.25, 1.32, 0.14, 0.48, 0],
      [-0.22, 0.48, -0.06, -0.2, 0.52, 0.15, 0.52, 1],
      [0.36, 0.38, -0.04, -0.2, -1.02, 0.16, 0.58, 0],
      [0.34, 0.18, -0.08, -0.24, -1.28, 0.14, 0.5, 0],
      [0.24, 0.5, -0.04, -0.18, -0.48, 0.15, 0.54, 1],
      [0.02, 0.55, -0.06, -0.24, -0.06, 0.16, 0.54, 0],
    ];
    for (const [sx, sy, sz, rx, rz, w, len, mi] of gokuSpikes) {
      addPart(headGroup, GEO.cone, mi === 1 ? secHairMat : hairMat, [sx, sy, sz], [w, len, w], [rx, 0, rz]);
    }
    for (let b = -1; b <= 1; b += 1) {
      addPart(headGroup, GEO.cone, hairMat, [b * 0.22, 0.2, -0.34], [0.15, 0.38, 0.15], [-1.14, 0, -b * 0.42]);
    }
    // Signature sweeping Goku forehead bangs
    addPart(headGroup, GEO.cone, hairMat, [-0.14, 0.23, 0.35], [0.1, 0.27, 0.08], [2.42, 0, 0.28]);
    addPart(headGroup, GEO.cone, hairMat, [0.04, 0.24, 0.36], [0.095, 0.25, 0.08], [2.48, 0, -0.1]);
    addPart(headGroup, GEO.cone, hairMat, [0.22, 0.22, 0.33], [0.09, 0.24, 0.08], [2.38, 0, -0.38]);
  } else if (style === 'spiky_naruto' || style === 'ichigo_spiky') {
    const spikeCount = 7;
    for (let i = 0; i < spikeCount; i += 1) {
      const ang = (i / (spikeCount - 1) - 0.5) * 2.3;
      const len = style === 'ichigo_spiky' ? 0.38 + (i % 2) * 0.14 : 0.42 + (i % 2) * 0.14;
      const sx = Math.sin(ang) * 0.28;
      const sy = 0.37 + (1 - Math.abs(ang) * 0.32) * 0.15;
      const sz = -0.05 - Math.cos(ang) * 0.14;
      addPart(headGroup, GEO.cone, i % 2 === 1 ? secHairMat : hairMat, [sx, sy, sz], [0.135, len, 0.135], [-0.3, 0, -ang * 0.72]);
    }
    for (let b = -1; b <= 1; b += 1) {
      addPart(headGroup, GEO.cone, hairMat, [b * 0.22, 0.18, -0.32], [0.14, 0.34, 0.14], [-1.1, 0, -b * 0.38]);
    }
    // Front jagged bangs framing eyes
    addPart(headGroup, GEO.cone, hairMat, [-0.16, 0.22, 0.36], [0.09, 0.24, 0.08], [2.42, 0, 0.24]);
    addPart(headGroup, GEO.cone, hairMat, [0, 0.23, 0.37], [0.09, 0.24, 0.08], [2.5, 0, 0]);
    addPart(headGroup, GEO.cone, hairMat, [0.16, 0.22, 0.36], [0.09, 0.24, 0.08], [2.42, 0, -0.24]);
  } else if (style === 'luffy_bangs') {
    // Tousled black hair peeking cleanly BELOW Luffy's Straw Hat brim + side tufts
    for (let i = -2; i <= 2; i += 1) {
      addPart(headGroup, GEO.cone, hairMat, [i * 0.1, 0.16, 0.36], [0.085, 0.23, 0.08], [2.36, 0, -i * 0.16]);
    }
    addPart(headGroup, GEO.cone, hairMat, [-0.36, 0.04, 0.08], [0.11, 0.26, 0.11], [0.4, 0, 2.2]);
    addPart(headGroup, GEO.cone, hairMat, [0.36, 0.04, 0.08], [0.11, 0.26, 0.11], [0.4, 0, -2.2]);
    addPart(headGroup, GEO.sphere, hairMat, [0, 0.0, -0.32], [0.34, 0.32, 0.22]);
  } else if (style === 'sasuke_duckbutt') {
    // Sasuke's unmistakable rear duckbutt spikes + long cheek-framing side locks
    for (let i = 0; i < 6; i += 1) {
      const ang = (i - 2.5) * 0.34;
      addPart(headGroup, GEO.cone, hairMat, [Math.sin(ang) * 0.22, 0.32 - Math.abs(ang) * 0.05, -0.3], [0.15, 0.48, 0.15], [-1.18, 0, -ang * 0.8]);
    }
    addPart(headGroup, GEO.cone, hairMat, [0, 0.44, -0.24], [0.18, 0.42, 0.16], [-0.75, 0, 0]);
    // Signature long face-framing side bangs
    addPart(headGroup, GEO.capsule, hairMat, [-0.31, -0.02, 0.26], [0.085, 0.28, 0.085], [0.22, 0, 0.14]);
    addPart(headGroup, GEO.capsule, hairMat, [0.31, -0.02, 0.26], [0.085, 0.28, 0.085], [0.22, 0, -0.14]);
    addPart(headGroup, GEO.cone, hairMat, [0, 0.2, 0.36], [0.1, 0.22, 0.08], [2.46, 0, 0.1]);
  } else if (style === 'gojo_tall') {
    // Tall gravity-defying white spiky crown above Gojo's blindfold or Six Eyes
    for (let i = 0; i < 8; i += 1) {
      const ang = (i / 7 - 0.5) * 2.1;
      const sx = Math.sin(ang) * 0.25;
      const sy = 0.44 + (1 - Math.abs(ang) * 0.25) * 0.16;
      const sz = -0.04 + Math.cos(ang) * 0.1;
      addPart(headGroup, GEO.cone, hairMat, [sx, sy, sz], [0.125, 0.46, 0.125], [-0.15, 0, -ang * 0.36]);
    }
    if (profile.headgear === 'none') {
      // Unsealed Six Eyes wispy white forehead bangs
      addPart(headGroup, GEO.cone, hairMat, [-0.14, 0.22, 0.37], [0.08, 0.22, 0.07], [2.5, 0, 0.2]);
      addPart(headGroup, GEO.cone, hairMat, [0.06, 0.23, 0.38], [0.08, 0.24, 0.07], [2.5, 0, -0.12]);
    }
    addPart(headGroup, GEO.cone, hairMat, [0, 0.24, -0.32], [0.18, 0.36, 0.15], [-0.95, 0, 0]);
  } else if (style === 'jinwoo_monarch' || style === 'levi_undercut') {
    // Sleek center/side-parted sharp curtain bangs over intense eyes
    addPart(headGroup, GEO.sphere, hairMat, [0, 0.16, -0.04], [0.43, 0.32, 0.43]);
    addPart(headGroup, GEO.cone, hairMat, [-0.16, 0.18, 0.36], [0.14, 0.28, 0.09], [2.45, 0, 0.32]);
    addPart(headGroup, GEO.cone, hairMat, [0.16, 0.18, 0.36], [0.14, 0.28, 0.09], [2.45, 0, -0.32]);
    addPart(headGroup, GEO.cone, hairMat, [-0.34, 0.04, 0.14], [0.1, 0.24, 0.1], [2.3, 0, 0.45]);
    addPart(headGroup, GEO.cone, hairMat, [0.34, 0.04, 0.14], [0.1, 0.24, 0.1], [2.3, 0, -0.45]);
  } else if (style === 'deku_curls') {
    // Fluffy rounded dark-green curls clustered around crown & forehead
    const curls: Array<[number, number, number, number, number]> = [
      [0, 0.35, 0.1, 0.22, 0],
      [-0.22, 0.3, 0.14, 0.19, 1],
      [0.22, 0.3, 0.14, 0.19, 0],
      [-0.34, 0.14, 0.02, 0.18, 1],
      [0.34, 0.14, 0.02, 0.18, 0],
      [-0.16, 0.28, -0.22, 0.2, 1],
      [0.16, 0.28, -0.22, 0.2, 0],
      [0, 0.24, 0.28, 0.15, 0],
    ];
    for (const [cx, cy, cz, r, mi] of curls) {
      addPart(headGroup, GEO.sphereLow, mi === 1 ? secHairMat : hairMat, [cx, cy, cz], [r, r * 0.92, r]);
    }
  } else if (style === 'tanjiro_swept') {
    // Swept-back burgundy hair leaving left forehead clear for Tanjiro's scar
    for (let i = 0; i < 6; i += 1) {
      const ang = (i - 2.5) * 0.38;
      addPart(headGroup, GEO.cone, i % 2 === 0 ? hairMat : secHairMat, [Math.sin(ang) * 0.28, 0.35, -0.14], [0.14, 0.42, 0.14], [-0.72, 0, -ang * 0.65]);
    }
    addPart(headGroup, GEO.cone, hairMat, [0.14, 0.24, 0.33], [0.1, 0.2, 0.08], [2.35, 0, -0.35]);
    addPart(headGroup, GEO.cone, secHairMat, [-0.28, 0.12, 0.24], [0.09, 0.22, 0.08], [2.4, 0, 0.36]);
  } else if (style === 'tall_gon') {
    addPart(headGroup, GEO.cone, hairMat, [0, 0.65, -0.02], [0.27, 0.9, 0.25]);
    addPart(headGroup, GEO.cone, hairMat, [-0.19, 0.44, 0.06], [0.14, 0.44, 0.13], [0.18, 0, 0.48]);
    addPart(headGroup, GEO.cone, hairMat, [0.19, 0.44, 0.06], [0.14, 0.44, 0.13], [0.18, 0, -0.48]);
    addPart(headGroup, GEO.cone, hairMat, [0, 0.34, -0.26], [0.17, 0.42, 0.15], [-0.7, 0, 0]);
  } else if (style === 'madara_mane' || style === 'long_wild') {
    addPart(headGroup, GEO.sphere, hairMat, [0, -0.08, -0.27], [0.48, 0.58, 0.36]);
    addPart(headGroup, GEO.cone, hairMat, [-0.27, 0.08, -0.35], [0.19, 0.62, 0.17], [2.7, 0, 0.36]);
    addPart(headGroup, GEO.cone, hairMat, [0.27, 0.08, -0.35], [0.19, 0.62, 0.17], [2.7, 0, -0.36]);
    addPart(headGroup, GEO.cone, secHairMat, [0, -0.18, -0.36], [0.26, 0.56, 0.18], [2.85, 0, 0]);
    // Side locks framing cheeks
    addPart(headGroup, GEO.capsule, secHairMat, [-0.34, -0.06, 0.2], [0.09, 0.28, 0.09], [0.15, 0, 0.12]);
    addPart(headGroup, GEO.capsule, secHairMat, [0.34, -0.06, 0.2], [0.09, 0.28, 0.09], [0.15, 0, -0.12]);
  } else if (style === 'kakashi_slant' || style === 'blindfold') {
    for (let i = 0; i < 7; i += 1) {
      const ang = (i - 3) * 0.32;
      addPart(headGroup, GEO.cone, hairMat, [ang * 0.19, 0.44, -0.06], [0.13, 0.42, 0.13], [-0.25, 0, -ang * 0.52 - 0.24]);
    }
    addPart(headGroup, GEO.cone, hairMat, [0, 0.25, -0.31], [0.15, 0.34, 0.14], [-1.05, 0, 0]);
  } else if (style === 'twintails') {
    addPart(headGroup, GEO.capsule, secHairMat, [-0.46, -0.02, -0.12], [0.18, 0.42, 0.18], [0.2, 0, 0.42]);
    addPart(headGroup, GEO.capsule, secHairMat, [0.46, -0.02, -0.12], [0.18, 0.42, 0.18], [0.2, 0, -0.42]);
    addPart(headGroup, GEO.cone, hairMat, [-0.14, 0.22, 0.34], [0.1, 0.2, 0.08], [2.45, 0, 0.2]);
    addPart(headGroup, GEO.cone, hairMat, [0.14, 0.22, 0.34], [0.1, 0.2, 0.08], [2.45, 0, -0.2]);
  } else if (style === 'ponytail') {
    addPart(headGroup, GEO.capsule, secHairMat, [0, 0.12, -0.46], [0.18, 0.46, 0.18], [-0.95, 0, 0]);
    addPart(headGroup, GEO.capsule, hairMat, [-0.32, -0.02, 0.24], [0.075, 0.24, 0.075], [0.18, 0, 0.12]);
    addPart(headGroup, GEO.capsule, hairMat, [0.32, -0.02, 0.24], [0.075, 0.24, 0.075], [0.18, 0, -0.12]);
  } else if (style === 'topknot') {
    addPart(headGroup, GEO.sphereLow, hairMat, [0, 0.48, -0.1], [0.16, 0.2, 0.16]);
    addPart(headGroup, GEO.cone, hairMat, [0, 0.56, -0.18], [0.12, 0.26, 0.12], [-0.7, 0, 0]);
  } else if (style === 'pompadour') {
    addPart(headGroup, GEO.capsule, hairMat, [0, 0.38, 0.22], [0.22, 0.42, 0.26], [1.15, 0, 0]);
  } else if (style === 'afro') {
    addPart(headGroup, GEO.sphere, hairMat, [0, 0.22, -0.08], [0.54, 0.5, 0.52]);
  } else if (style === 'bob_cut' || style === 'bowl_cut') {
    addPart(headGroup, GEO.cylinder, hairMat, [0, 0.16, -0.04], [0.44, 0.32, 0.44]);
    addPart(headGroup, GEO.box, hairMat, [0, 0.18, 0.31], [0.56, 0.13, 0.16]);
    addPart(headGroup, GEO.capsule, hairMat, [-0.38, -0.02, 0.06], [0.11, 0.26, 0.14], [0.1, 0, 0.08]);
    addPart(headGroup, GEO.capsule, hairMat, [0.38, -0.02, 0.06], [0.11, 0.26, 0.14], [0.1, 0, -0.08]);
  } else if (style === 'sanji_swoop') {
    addPart(headGroup, GEO.cone, hairMat, [0.14, 0.14, 0.35], [0.17, 0.3, 0.1], [2.5, 0, -0.35]);
    addPart(headGroup, GEO.cone, hairMat, [-0.14, 0.22, 0.33], [0.11, 0.2, 0.08], [2.45, 0, 0.22]);
  } else if (style === 'moss_crop') {
    // Zoro's spiky jagged green moss crown
    addPart(headGroup, GEO.sphere, hairMat, [0, 0.18, -0.02], [0.45, 0.34, 0.44]);
    for (let i = -2; i <= 2; i += 1) {
      addPart(headGroup, GEO.cone, hairMat, [i * 0.14, 0.38, 0.18], [0.1, 0.18, 0.1], [0.6, 0, -i * 0.22]);
    }
  } else {
    // short_crop textured anime bangs
    addPart(headGroup, GEO.cone, hairMat, [-0.12, 0.22, 0.34], [0.1, 0.2, 0.08], [2.5, 0, 0.18]);
    addPart(headGroup, GEO.cone, hairMat, [0.12, 0.22, 0.34], [0.1, 0.2, 0.08], [2.5, 0, -0.18]);
  }

  // Denji forehead chainsaw crest when transformed or active chainsaw profile
  if (profile.backGear === 'chainsaw' && stageIndex > 0) {
    const steelMat = makeMat('#E2E8F0', { roughness: 0.18, metalness: 0.9 });
    const darkJawMat = makeMat('#DC2626', { roughness: 0.3, metalness: 0.4 });
    addPart(headGroup, GEO.box, darkJawMat, [0, 0.18, 0.28], [0.24, 0.18, 0.32]);
    addPart(headGroup, GEO.box, steelMat, [0, 0.24, 0.62], [0.08, 0.24, 0.64], [0.15, 0, 0]);
  }
}

function buildHeadgear3D(
  headGroup: THREE.Group,
  profile: ChibiVisualProfile
): void {
  const hg = profile.headgear;
  if (hg === 'none') return;

  if (hg === 'straw_hat') {
    const strawMat = makeMat('#FACC15', { roughness: 0.65 });
    const bandMat = makeMat('#DC2626', { roughness: 0.4 });
    addPart(headGroup, GEO.cylinder, strawMat, [0, 0.32, -0.02], [0.68, 0.05, 0.68], [-0.12, 0, 0]);
    addPart(headGroup, GEO.sphere, strawMat, [0, 0.35, -0.02], [0.4, 0.24, 0.4], [-0.12, 0, 0]);
    addPart(headGroup, GEO.cylinder, bandMat, [0, 0.36, -0.02], [0.41, 0.07, 0.41], [-0.12, 0, 0]);
  } else if (hg === 'headband') {
    const bandMat = makeMat('#1E293B', { roughness: 0.6 });
    const plateMat = makeMat('#CBD5E1', { roughness: 0.22, metalness: 0.85 });
    addPart(headGroup, GEO.cylinder, bandMat, [0, 0.2, 0], [0.44, 0.1, 0.44]);
    addPart(headGroup, GEO.box, plateMat, [0, 0.2, 0.41], [0.3, 0.11, 0.05]);
  } else if (hg === 'blindfold') {
    const maskMat = makeMat('#0F172A', { roughness: 0.55 });
    addPart(headGroup, GEO.cylinder, maskMat, [0, 0.08, 0.01], [0.435, 0.16, 0.435]);
  } else if (hg === 'chopper_hat') {
    const pinkMat = makeMat('#F472B6', { roughness: 0.6 });
    const xMat = makeMat('#F8FAFC', { roughness: 0.35 });
    addPart(headGroup, GEO.cylinder, pinkMat, [0, 0.36, 0], [0.62, 0.06, 0.62]);
    addPart(headGroup, GEO.cylinder, pinkMat, [0, 0.52, 0], [0.42, 0.3, 0.42]);
    addPart(headGroup, GEO.box, xMat, [0, 0.5, 0.41], [0.18, 0.05, 0.04], [0, 0, 0.78]);
    addPart(headGroup, GEO.box, xMat, [0, 0.5, 0.41], [0.18, 0.05, 0.04], [0, 0, -0.78]);
  } else if (hg === 'spotted_hat') {
    const hatMat = makeMat('#F8FAFC', { roughness: 0.72 });
    const spotMat = makeMat('#0F172A', { roughness: 0.6 });
    addPart(headGroup, GEO.sphere, hatMat, [0, 0.28, -0.02], [0.48, 0.32, 0.48]);
    addPart(headGroup, GEO.sphereLow, spotMat, [-0.22, 0.36, 0.32], [0.08, 0.08, 0.08]);
    addPart(headGroup, GEO.sphereLow, spotMat, [0.2, 0.34, 0.34], [0.08, 0.08, 0.08]);
  } else if (hg === 'boar_mask') {
    const boarMat = makeMat('#94A3B8', { roughness: 0.68 });
    const snoutMat = makeMat('#F472B6', { roughness: 0.55 });
    const tuskMat = makeMat('#F8FAFC', { roughness: 0.3 });
    addPart(headGroup, GEO.sphere, boarMat, [0, 0.04, 0], [0.46, 0.44, 0.46]);
    addPart(headGroup, GEO.cylinder, snoutMat, [0, -0.06, 0.44], [0.16, 0.14, 0.16], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.cone, tuskMat, [-0.14, -0.08, 0.48], [0.04, 0.16, 0.04], [0.4, 0, 0.4]);
    addPart(headGroup, GEO.cone, tuskMat, [0.14, -0.08, 0.48], [0.04, 0.16, 0.04], [0.4, 0, -0.4]);
  } else if (hg === 'horns') {
    const hornMat = makeMat('#E2E8F0', { roughness: 0.32, metalness: 0.2 });
    addPart(headGroup, GEO.cone, hornMat, [-0.22, 0.42, 0.12], [0.08, 0.3, 0.08], [0.3, 0, 0.42]);
    addPart(headGroup, GEO.cone, hornMat, [0.22, 0.42, 0.12], [0.08, 0.3, 0.08], [0.3, 0, -0.42]);
  } else if (hg === 'crown' || hg === 'tiara') {
    const goldMat = makeMat('#FACC15', { roughness: 0.22, metalness: 0.85, emissive: '#CA8A04', emissiveIntensity: 0.25 });
    addPart(headGroup, GEO.torus, goldMat, [0, 0.34, 0.04], [0.24, 0.24, 0.16], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.cone, goldMat, [0, 0.46, 0.24], [0.06, 0.16, 0.06]);
  } else if (hg === 'tobi_mask') {
    const orangeMat = makeMat('#F97316', { roughness: 0.38 });
    addPart(headGroup, GEO.sphere, orangeMat, [0, 0, 0.06], [0.43, 0.42, 0.4]);
  } else if (hg === 'sunglasses' || hg === 'glasses') {
    const frameMat = makeMat(hg === 'sunglasses' ? '#0F172A' : '#CBD5E1', {
      roughness: 0.16,
      metalness: 0.8,
    });
    addPart(headGroup, GEO.box, frameMat, [-0.15, 0.04, 0.4], [0.18, 0.09, 0.05]);
    addPart(headGroup, GEO.box, frameMat, [0.15, 0.04, 0.4], [0.18, 0.09, 0.05]);
    addPart(headGroup, GEO.box, frameMat, [0, 0.05, 0.41], [0.12, 0.03, 0.04]);
  } else if (hg === 'goggles') {
    const strapMat = makeMat('#475569', { roughness: 0.5 });
    const lensMat = makeMat('#38BDF8', { roughness: 0.14, metalness: 0.6, emissive: '#0284C7', emissiveIntensity: 0.3 });
    addPart(headGroup, GEO.cylinder, strapMat, [0, 0.24, 0], [0.44, 0.08, 0.44]);
    addPart(headGroup, GEO.cylinder, lensMat, [-0.14, 0.25, 0.4], [0.09, 0.06, 0.09], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.cylinder, lensMat, [0.14, 0.25, 0.4], [0.09, 0.06, 0.09], [Math.PI / 2, 0, 0]);
  } else if (hg === 'student_cap' || hg === 'pirate_hat' || hg === 'knight_helm') {
    const capMat = makeMat(hg === 'knight_helm' ? '#CBD5E1' : '#0F172A', {
      roughness: hg === 'knight_helm' ? 0.24 : 0.6,
      metalness: hg === 'knight_helm' ? 0.85 : 0.1,
    });
    addPart(headGroup, GEO.cylinder, capMat, [0, 0.35, 0], [0.46, 0.16, 0.46]);
    addPart(headGroup, GEO.box, capMat, [0, 0.28, 0.36], [0.42, 0.04, 0.26], [0.18, 0, 0]);
  } else if (hg === 'bandana') {
    const clothMat = makeMat(profile.secondaryColor || '#F8FAFC', { roughness: 0.65 });
    const isNamekian =
      profile.charId === 'piccolo' ||
      profile.skinColor === '#4ADE80' ||
      profile.skinColor === '#FB923C';
    if (isNamekian) {
      // Namekian wrapped white turban + twin antennae
      addPart(headGroup, GEO.torus, clothMat, [0, 0.22, 0], [0.38, 0.38, 0.26], [Math.PI / 2, 0, 0]);
      addPart(headGroup, GEO.sphere, clothMat, [0, 0.34, -0.02], [0.42, 0.26, 0.42]);
      const antMat = makeMat(profile.skinColor, { roughness: 0.42 });
      addPart(headGroup, GEO.capsule, antMat, [-0.14, 0.34, 0.32], [0.032, 0.22, 0.032], [0.55, 0, 0.22]);
      addPart(headGroup, GEO.capsule, antMat, [0.14, 0.34, 0.32], [0.032, 0.22, 0.032], [0.55, 0, -0.22]);
    } else {
      addPart(headGroup, GEO.sphere, clothMat, [0, 0.26, 0], [0.45, 0.26, 0.45]);
    }
  } else if (hg === 'eyepatch') {
    const patchMat = makeMat('#0F172A', { roughness: 0.55 });
    addPart(headGroup, GEO.box, patchMat, [0.15, 0.04, 0.4], [0.16, 0.11, 0.05]);
  }
}

function buildBackGear3D(
  torsoGroup: THREE.Group,
  profile: ChibiVisualProfile
): void {
  const bg = profile.backGear;
  if (bg === 'none') return;

  if (bg === 'katana_3') {
    const scabbard = makeMat('#0F172A', { roughness: 0.3, metalness: 0.5 });
    const hilt = makeMat('#FACC15', { roughness: 0.25, metalness: 0.85 });
    for (let i = -1; i <= 1; i += 1) {
      addPart(torsoGroup, GEO.cylinder, scabbard, [i * 0.06, 0.1, -0.32], [0.03, 0.95, 0.03], [0.22, 0, 0.65 + i * 0.18]);
      addPart(torsoGroup, GEO.cylinder, hilt, [i * 0.14 - 0.26, 0.42 - i * 0.04, -0.26], [0.045, 0.2, 0.045], [0.22, 0, 0.65 + i * 0.18]);
    }
  } else if (bg === 'sword' || bg === 'dual_swords') {
    const blade = makeMat('#CBD5E1', { roughness: 0.2, metalness: 0.88 });
    const hilt = makeMat('#FACC15', { roughness: 0.25, metalness: 0.8 });
    addPart(torsoGroup, GEO.box, blade, [0, 0.15, -0.32], [0.09, 0.9, 0.03], [0, 0, 0.48]);
    addPart(torsoGroup, GEO.cylinder, hilt, [-0.24, 0.54, -0.32], [0.045, 0.24, 0.045], [0, 0, 0.48]);
    if (bg === 'dual_swords') {
      addPart(torsoGroup, GEO.box, blade, [0, 0.15, -0.34], [0.09, 0.9, 0.03], [0, 0, -0.48]);
      addPart(torsoGroup, GEO.cylinder, hilt, [0.24, 0.54, -0.34], [0.045, 0.24, 0.045], [0, 0, -0.48]);
    }
  } else if (bg === 'cape') {
    const capeMat = makeMat(profile.secondaryColor || '#DC2626', { roughness: 0.68, side: THREE.DoubleSide });
    addPart(torsoGroup, GEO.box, capeMat, [0, -0.05, -0.3], [0.76, 0.82, 0.06], [0.16, 0, 0]);
  } else if (
    bg === 'wings_cell' ||
    bg === 'wings_crimson' ||
    bg === 'wings_butterfly' ||
    bg === 'wings_devil'
  ) {
    const wingColor =
      bg === 'wings_cell'
        ? '#1E293B'
        : bg === 'wings_crimson'
        ? '#DC2626'
        : bg === 'wings_butterfly'
        ? '#C084FC'
        : '#111827';
    const wingMat = makeMat(wingColor, {
      roughness: 0.35,
      metalness: 0.25,
      emissive: bg === 'wings_butterfly' ? '#A855F7' : '#000000',
      emissiveIntensity: bg === 'wings_butterfly' ? 0.35 : 0,
    });
    addPart(torsoGroup, GEO.box, wingMat, [-0.46, 0.15, -0.32], [0.58, 0.52, 0.05], [0.12, -0.28, -0.35]);
    addPart(torsoGroup, GEO.box, wingMat, [0.46, 0.15, -0.32], [0.58, 0.52, 0.05], [0.12, 0.28, 0.35]);
  } else if (bg === 'orbs_truth') {
    const orbMat = makeMat('#0F172A', {
      roughness: 0.18,
      metalness: 0.8,
      emissive: '#7C3AED',
      emissiveIntensity: 0.45,
    });
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 5) * Math.PI - Math.PI / 2;
      const ox = Math.sin(ang) * 0.68;
      const oy = 0.45 + Math.cos(ang) * 0.54;
      addPart(torsoGroup, GEO.sphereLow, orbMat, [ox, oy, -0.34], [0.11, 0.11, 0.11]);
    }
  } else if (bg === 'nika_cloud') {
    const scarfMat = makeMat('#F8FAFC', {
      roughness: 0.4,
      emissive: '#E0F2FE',
      emissiveIntensity: 0.3,
    });
    addPart(torsoGroup, GEO.torus, scarfMat, [0, 0.48, -0.14], [0.46, 0.36, 0.22], [0.35, 0, 0]);
  } else if (bg === 'gourd') {
    const gourdMat = makeMat('#D97706', { roughness: 0.62 });
    addPart(torsoGroup, GEO.capsule, gourdMat, [0, 0.18, -0.36], [0.26, 0.44, 0.24], [0, 0, 0.25]);
  } else if (bg === 'scroll') {
    const scrollMat = makeMat('#DC2626', { roughness: 0.52 });
    addPart(torsoGroup, GEO.cylinder, scrollMat, [0, 0.1, -0.34], [0.15, 0.72, 0.15], [0, 0, Math.PI / 2]);
  } else if (bg === 'turtle_shell') {
    const shellMat = makeMat('#B45309', { roughness: 0.55 });
    addPart(torsoGroup, GEO.sphere, shellMat, [0, 0.08, -0.28], [0.44, 0.48, 0.24]);
  } else if (bg === 'halo_gold') {
    const goldMat = makeMat('#FACC15', {
      roughness: 0.2,
      metalness: 0.85,
      emissive: '#FACC15',
      emissiveIntensity: 0.5,
    });
    addPart(torsoGroup, GEO.torus, goldMat, [0, 0.65, -0.36], [0.62, 0.62, 0.18]);
  } else if (bg === 'chainsaw') {
    const steelMat = makeMat('#CBD5E1', { roughness: 0.22, metalness: 0.88 });
    addPart(torsoGroup, GEO.box, steelMat, [0, 0.65, 0.18], [0.1, 0.42, 0.55], [0.15, 0, 0]);
  } else if (bg === 'tail') {
    const tailMat = makeMat(profile.skinColor, { roughness: 0.4 });
    addPart(torsoGroup, GEO.capsule, tailMat, [0.22, -0.18, -0.44], [0.09, 0.54, 0.09], [1.1, 0.4, 0]);
  }
}

function buildHandItem3D(
  rightArm: THREE.Group,
  leftArm: THREE.Group,
  profile: ChibiVisualProfile
): void {
  const item = profile.handItem;
  if (item === 'none') return;

  if (item === 'katana' || item === 'dual_katana' || item === 'great_sword') {
    const bladeMat = makeMat('#E2E8F0', {
      roughness: 0.18,
      metalness: 0.9,
      emissive: profile.trimColor,
      emissiveIntensity: 0.18,
    });
    const guardMat = makeMat('#FACC15', { roughness: 0.25, metalness: 0.85 });
    const w = item === 'great_sword' ? 0.12 : 0.045;
    const len = item === 'great_sword' ? 0.96 : 0.78;
    addPart(rightArm, GEO.cylinder, guardMat, [0, -0.32, 0.14], [0.07, 0.04, 0.07], [Math.PI / 2, 0, 0]);
    addPart(rightArm, GEO.box, bladeMat, [0, -0.3, 0.14 + len * 0.5], [w, 0.03, len]);
    if (item === 'dual_katana') {
      addPart(leftArm, GEO.cylinder, guardMat, [0, -0.32, 0.14], [0.07, 0.04, 0.07], [Math.PI / 2, 0, 0]);
      addPart(leftArm, GEO.box, bladeMat, [0, -0.3, 0.14 + len * 0.5], [w, 0.03, len]);
    }
  } else if (item === 'aura_fist' || item === 'gauntlets') {
    const fistMat = makeMat(profile.trimColor || profile.auraColor, {
      roughness: 0.25,
      transparent: true,
      opacity: 0.78,
      emissive: profile.trimColor || profile.auraColor,
      emissiveIntensity: 0.85,
    });
    addPart(rightArm, GEO.sphereLow, fistMat, [0, -0.3, 0.04], [0.16, 0.16, 0.16], undefined, false);
    if (item === 'gauntlets') {
      addPart(leftArm, GEO.sphereLow, fistMat, [0, -0.3, 0.04], [0.16, 0.16, 0.16], undefined, false);
    }
  } else if (item === 'staff' || item === 'scythe') {
    const staffMat = makeMat('#78350F', { roughness: 0.55 });
    const tipMat = makeMat(profile.trimColor || '#FACC15', {
      roughness: 0.22,
      metalness: 0.85,
      emissive: profile.trimColor || '#FACC15',
      emissiveIntensity: 0.3,
    });
    addPart(rightArm, GEO.cylinder, staffMat, [0, -0.1, 0.14], [0.04, 1.25, 0.04]);
    addPart(rightArm, GEO.torus, tipMat, [0, 0.55, 0.14], [0.11, 0.11, 0.12]);
  } else if (item === 'hammer') {
    const handleMat = makeMat('#78350F', { roughness: 0.55 });
    const headMat = makeMat('#475569', { roughness: 0.35, metalness: 0.7 });
    addPart(rightArm, GEO.cylinder, handleMat, [0, -0.3, 0.32], [0.035, 0.55, 0.035], [Math.PI / 2, 0, 0]);
    addPart(rightArm, GEO.box, headMat, [0, -0.3, 0.62], [0.26, 0.18, 0.18]);
  } else if (item === 'kunai') {
    const kunaiMat = makeMat('#CBD5E1', { roughness: 0.2, metalness: 0.9 });
    addPart(rightArm, GEO.cone, kunaiMat, [0, -0.3, 0.24], [0.05, 0.24, 0.03], [Math.PI / 2, 0, 0]);
  } else if (item === 'cards') {
    const cardMat = makeMat('#EC4899', {
      roughness: 0.3,
      emissive: '#EC4899',
      emissiveIntensity: 0.45,
    });
    addPart(rightArm, GEO.box, cardMat, [0, -0.3, 0.16], [0.14, 0.18, 0.02], [0.2, 0.3, 0.2]);
  } else if (item === 'automail') {
    const chromeMat = makeMat('#E2E8F0', { roughness: 0.18, metalness: 0.92 });
    addPart(rightArm, GEO.capsule, chromeMat, [0, -0.14, 0], [0.11, 0.24, 0.11]);
  } else if (item === 'gun_finger') {
    const beamTip = makeMat('#38BDF8', {
      roughness: 0.2,
      emissive: '#38BDF8',
      emissiveIntensity: 1.0,
    });
    addPart(rightArm, GEO.sphereLow, beamTip, [0, -0.3, 0.14], [0.08, 0.08, 0.08], undefined, false);
  }
}

export interface ChibiRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  proceduralGroup: THREE.Group;
  spriteMesh: THREE.Mesh | null;
  spriteMat: THREE.MeshBasicMaterial | null;
  auraRing: THREE.Mesh;
  auraShell: THREE.Mesh;
  shieldDome: THREE.Mesh | null;
  accessoryNodes: THREE.Mesh[];
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  flashMaterials: THREE.MeshStandardMaterial[];
  baseEmissives: Array<{ color: THREE.Color; intensity: number }>;
  isBoss: boolean;
  baseScale: number;
}

export function buildChibiRig3D(opts: {
  charId: string;
  stageIndex: number;
  profile: ChibiVisualProfile;
  isPlayer: boolean;
  isBoss: boolean;
  equippedAccessories?: AnimeAccessoryDef[];
  skipSpriteOverride?: boolean;
}): ChibiRig3D {
  const {
    stageIndex,
    profile,
    isPlayer,
    isBoss,
    equippedAccessories = [],
  } = opts;

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const baseScale = isBoss ? 1.82 : profile.bulky ? 1.32 : 1.22;
  bodyPivot.scale.setScalar(baseScale);

  // 1. Crisp grounded contact shadow on floor (y = 0.02)
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getSoftShadowTexture(),
    transparent: true,
    opacity: isBoss ? 0.96 : 0.92,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(GEO.plane, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.022;
  shadowDisc.scale.setScalar(isBoss ? 3.1 : 1.98);
  root.add(shadowDisc);

  // 2. Rotating glowing ground aura ring (clear player/boss/enemy ground contrast)
  const auraColorHex = profile.auraColor || '#38BDF8';
  const auraRingMat = new THREE.MeshBasicMaterial({
    map: getAuraRingTexture(),
    color: auraColorHex,
    transparent: true,
    opacity: stageIndex > 0 ? Math.min(0.98, 0.78 + stageIndex * 0.05) : isPlayer || isBoss ? 0.9 : 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const auraRing = new THREE.Mesh(GEO.plane, auraRingMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.036;
  auraRing.scale.setScalar(isBoss ? 3.35 : stageIndex > 0 ? 2.18 : 2.02);
  root.add(auraRing);

  // 3. Translucent vertical 3D Aura flame shell + phase flame blades
  const auraShellMat = new THREE.MeshBasicMaterial({
    color: auraColorHex,
    transparent: true,
    opacity: stageIndex > 0 ? Math.min(0.36, 0.16 + stageIndex * 0.04) : isPlayer || isBoss ? 0.16 : 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const auraShell = new THREE.Mesh(GEO.cone, auraShellMat);
  auraShell.position.y = 0.98;
  auraShell.scale.set(stageIndex > 0 ? 0.94 : 0.85, stageIndex > 0 ? 2.05 : 1.9, stageIndex > 0 ? 0.94 : 0.85);
  bodyPivot.add(auraShell);

  if (stageIndex > 0 || isBoss) {
    const flameMat = new THREE.MeshBasicMaterial({
      color: profile.trimColor || auraColorHex,
      transparent: true,
      opacity: stageIndex > 0 ? Math.min(0.5, 0.24 + stageIndex * 0.045) : 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const spireCount = Math.min(8, 4 + stageIndex);
    for (let i = 0; i < spireCount; i += 1) {
      const ang = (i / spireCount) * Math.PI * 2;
      const rad = 0.54 + (i % 2) * 0.12;
      const h = 0.86 + (i % 2) * 0.42 + stageIndex * 0.1;
      const spire = new THREE.Mesh(GEO.cone, flameMat);
      spire.position.set(Math.cos(ang) * rad, h * 0.52 + 0.1, Math.sin(ang) * rad);
      spire.scale.set(0.15, h, 0.15);
      spire.rotation.set(Math.sin(ang) * 0.16, 0, -Math.cos(ang) * 0.16);
      bodyPivot.add(spire);
    }
    if (stageIndex >= 2) {
      const phaseHaloMat = makeMat(profile.trimColor || auraColorHex, {
        roughness: 0.15,
        emissive: profile.trimColor || auraColorHex,
        emissiveIntensity: 0.95,
        transparent: true,
        opacity: 0.72,
      });
      addPart(
        bodyPivot,
        GEO.torus,
        phaseHaloMat,
        [0, 1.38, -0.34],
        [0.52, 0.52, 0.12],
        [0.25, 0, 0],
        false
      );
    }
    const moteMat = makeMat(profile.trimColor || auraColorHex, {
      roughness: 0.15,
      emissive: profile.trimColor || auraColorHex,
      emissiveIntensity: 1.15,
      transparent: true,
      opacity: 0.9,
    });
    const moteCount = Math.min(7, 2 + stageIndex);
    for (let i = 0; i < moteCount; i += 1) {
      const ang = (i / moteCount) * Math.PI * 2 + 0.5;
      addPart(
        bodyPivot,
        GEO.octa,
        moteMat,
        [Math.cos(ang) * 0.68, 0.45 + (i % 3) * 0.46, Math.sin(ang) * 0.54],
        [0.062, 0.084, 0.062],
        [0.4, ang, 0.2],
        false
      );
    }
  }

  // 4. Optional Player Shield Dome
  let shieldDome: THREE.Mesh | null = null;
  if (isPlayer) {
    const shieldMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.22,
      wireframe: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    shieldDome = new THREE.Mesh(GEO.sphereLow, shieldMat);
    shieldDome.position.y = 0.9;
    shieldDome.scale.setScalar(1.08);
    shieldDome.visible = false;
    bodyPivot.add(shieldDome);
  }

  // 5. Build Full Composite 3D Procedural Chibi Model (108 unique characters!)
  const proceduralGroup = new THREE.Group();
  bodyPivot.add(proceduralGroup);

  const garmentTex = getGarmentTexture(
    profile.primaryColor,
    profile.secondaryColor,
    profile.outfitStyle,
    profile.skinColor
  );
  const skinMat = makeMat(profile.skinColor, {
    roughness: 0.4,
    metalness: 0.02,
    clearcoat: 0.24,
    emissive: profile.skinColor,
    emissiveIntensity: 0.05,
  });
  const primaryMat = makeMat('#FFFFFF', {
    map: garmentTex,
    roughness: 0.36,
    metalness: 0.16,
    clearcoat: 0.24,
    emissive: profile.primaryColor,
    emissiveIntensity: isPlayer || isBoss ? 0.09 : 0.05,
  });
  const secondaryMat = makeMat(profile.secondaryColor, {
    roughness: 0.26,
    metalness: 0.36,
    clearcoat: 0.48,
    emissive: profile.secondaryColor,
    emissiveIntensity: 0.06,
  });
  const trimGlowMat = makeMat(profile.trimColor || auraColorHex, {
    roughness: 0.2,
    metalness: 0.42,
    clearcoat: 0.7,
    emissive: profile.trimColor || auraColorHex,
    emissiveIntensity: stageIndex > 0 ? 0.68 : isPlayer || isBoss ? 0.3 : 0.22,
  });
  const bootMat = makeMat('#0F172A', { roughness: 0.34, metalness: 0.28, clearcoat: 0.35 });

  // Legs (pivot at hip y = 0.42)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.42, 0);
  addPart(leftLeg, GEO.capsule, primaryMat, [0, -0.16, 0], [0.135, 0.18, 0.135]);
  addPart(leftLeg, GEO.capsule, bootMat, [0, -0.33, 0.03], [0.11, 0.11, 0.15], [Math.PI / 2, 0, 0]);
  addPart(leftLeg, GEO.box, secondaryMat, [0, -0.38, 0.04], [0.17, 0.05, 0.25]);
  proceduralGroup.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.42, 0);
  addPart(rightLeg, GEO.capsule, primaryMat, [0, -0.16, 0], [0.135, 0.18, 0.135]);
  addPart(rightLeg, GEO.capsule, bootMat, [0, -0.33, 0.03], [0.11, 0.11, 0.15], [Math.PI / 2, 0, 0]);
  addPart(rightLeg, GEO.box, secondaryMat, [0, -0.38, 0.04], [0.17, 0.05, 0.25]);
  proceduralGroup.add(rightLeg);

  // Torso (y = 0.66 center)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.66, 0);
  const torsoW = profile.bulky ? 0.36 : 0.285;
  addPart(torsoGroup, GEO.capsule, primaryMat, [0, 0, 0], [torsoW, 0.34, 0.24]);
  // Belt / Obi sash + central buckle crest
  addPart(torsoGroup, GEO.cylinder, secondaryMat, [0, -0.14, 0], [torsoW * 0.94, 0.11, 0.23]);
  addPart(torsoGroup, GEO.octa, trimGlowMat, [0, -0.14, 0.23], [0.06, 0.06, 0.03], undefined, false);
  // Chest / collar trim
  addPart(torsoGroup, GEO.cylinder, secondaryMat, [0, 0.22, 0.02], [0.19, 0.1, 0.18]);
  if (
    profile.outfitStyle === 'saiyan_armor' ||
    profile.outfitStyle === 'saint_cloth' ||
    profile.outfitStyle === 'bio_carapace'
  ) {
    addPart(torsoGroup, GEO.box, secondaryMat, [0, 0.06, 0.03], [torsoW * 1.45, 0.24, 0.32]);
    addPart(torsoGroup, GEO.box, secondaryMat, [-torsoW * 0.95, 0.22, 0], [0.22, 0.09, 0.24], [0, 0, 0.18]);
    addPart(torsoGroup, GEO.box, secondaryMat, [torsoW * 0.95, 0.22, 0], [0.22, 0.09, 0.24], [0, 0, -0.18]);
  } else if (
    profile.outfitStyle === 'akatsuki_cloak' ||
    profile.outfitStyle === 'captain_haori' ||
    profile.outfitStyle === 'shadow_coat' ||
    profile.outfitStyle === 'alchemist_coat' ||
    profile.outfitStyle === 'sage_robe'
  ) {
    // Open lower coat skirt + sculpted 3D standing collar & side lapels
    addPart(torsoGroup, GEO.cylinder, primaryMat, [0, -0.22, -0.02], [torsoW * 1.18, 0.34, 0.29]);
    addPart(torsoGroup, GEO.cylinder, primaryMat, [0, 0.27, -0.04], [0.26, 0.14, 0.24]);
    addPart(torsoGroup, GEO.box, primaryMat, [-torsoW * 0.62, -0.02, 0.18], [0.14, 0.44, 0.09], [0.06, 0.18, 0.06]);
    addPart(torsoGroup, GEO.box, primaryMat, [torsoW * 0.62, -0.02, 0.18], [0.14, 0.44, 0.09], [0.06, -0.18, -0.06]);
  } else if (
    profile.outfitStyle === 'haori_checker' ||
    profile.outfitStyle === 'haori_triangle' ||
    profile.outfitStyle === 'haori_flame' ||
    profile.outfitStyle === 'haori_split' ||
    profile.outfitStyle === 'pirate_vest'
  ) {
    // Iconic 3D open haori / pirate vest side panels framing inner chest
    addPart(torsoGroup, GEO.box, primaryMat, [-torsoW * 0.66, -0.04, 0.16], [0.16, 0.42, 0.12], [0.04, 0.16, 0.08]);
    addPart(torsoGroup, GEO.box, primaryMat, [torsoW * 0.66, -0.04, 0.16], [0.16, 0.42, 0.12], [0.04, -0.16, -0.08]);
    addPart(torsoGroup, GEO.cylinder, primaryMat, [0, -0.2, -0.04], [torsoW * 1.1, 0.24, 0.26]);
  } else if (
    profile.outfitStyle === 'gi_orange' ||
    profile.outfitStyle === 'gi_purple'
  ) {
    // Martial arts obi knot & flowing belt tails
    addPart(torsoGroup, GEO.box, secondaryMat, [0.1, -0.24, 0.22], [0.08, 0.22, 0.04], [-0.15, 0, -0.2]);
    addPart(torsoGroup, GEO.box, secondaryMat, [-0.04, -0.25, 0.22], [0.08, 0.2, 0.04], [-0.12, 0, 0.24]);
  } else if (profile.outfitStyle === 'jujutsu_uniform') {
    // Standing dark Jujutsu high collar
    addPart(torsoGroup, GEO.cylinder, primaryMat, [0, 0.26, -0.02], [0.24, 0.12, 0.22]);
  }
  buildBackGear3D(torsoGroup, profile);
  proceduralGroup.add(torsoGroup);

  // Arms (pivot at shoulder y = 0.86) with sculpted wrist cuffs
  const shoulderX = profile.bulky ? 0.39 : 0.31;
  const leftArm = new THREE.Group();
  leftArm.position.set(-shoulderX, 0.86, 0);
  addPart(leftArm, GEO.capsule, primaryMat, [0, -0.13, 0], [0.115, 0.2, 0.115]);
  addPart(leftArm, GEO.cylinder, trimGlowMat, [0, -0.22, 0], [0.095, 0.07, 0.095]);
  addPart(leftArm, GEO.sphereLow, skinMat, [0, -0.3, 0], [0.11, 0.11, 0.11]);
  proceduralGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(shoulderX, 0.86, 0);
  addPart(rightArm, GEO.capsule, primaryMat, [0, -0.13, 0], [0.115, 0.2, 0.115]);
  addPart(rightArm, GEO.cylinder, trimGlowMat, [0, -0.22, 0], [0.095, 0.07, 0.095]);
  addPart(rightArm, GEO.sphereLow, skinMat, [0, -0.3, 0], [0.11, 0.11, 0.11]);
  buildHandItem3D(rightArm, leftArm, profile);
  proceduralGroup.add(rightArm);

  // Sculpted Large Chibi Head (centered at y = 1.28, ~1:2 chibi proportion)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.28, 0);
  addPart(headGroup, GEO.sphere, skinMat, [0, 0, 0], [0.43, 0.4, 0.41]);
  // Cute Chibi Ears + soft nose & rosy cheek warmth
  addPart(headGroup, GEO.sphereLow, skinMat, [-0.41, -0.02, 0], [0.08, 0.11, 0.07]);
  addPart(headGroup, GEO.sphereLow, skinMat, [0.41, -0.02, 0], [0.08, 0.11, 0.07]);
  addPart(headGroup, GEO.sphereLow, skinMat, [0, -0.05, 0.41], [0.032, 0.024, 0.026], undefined, false);
  const blushMat = makeMat('#FB7185', { roughness: 0.7, transparent: true, opacity: 0.35 });
  addPart(headGroup, GEO.sphereLow, blushMat, [-0.22, -0.08, 0.34], [0.065, 0.032, 0.02], [0, 0.35, 0], false);
  addPart(headGroup, GEO.sphereLow, blushMat, [0.22, -0.08, 0.34], [0.065, 0.032, 0.02], [0, -0.35, 0], false);

  // Expressive 3D Anime Eyes (unless blindfolded)
  if (profile.headgear !== 'blindfold' && profile.headgear !== 'tobi_mask') {
    const scleraMat = makeMat('#FFFFFF', { roughness: 0.1, clearcoat: 0.9 });
    const irisMat = makeMat(profile.eyeColor, {
      roughness: 0.1,
      clearcoat: 0.95,
      emissive: profile.eyeColor,
      emissiveIntensity: stageIndex > 0 ? 0.65 : 0.3,
    });
    const pupilMat = makeMat('#05070B', { roughness: 0.06, clearcoat: 0.9 });
    const lashMat = makeMat('#0F172A', { roughness: 0.35 });
    const browColor =
      profile.facialMark === 'bushy_brows' ? '#090D16' : profile.hairColor;
    const browMat = makeMat(browColor, { roughness: 0.38 });

    for (const side of [-1, 1]) {
      if (side === 1 && profile.headgear === 'eyepatch') continue;
      addPart(headGroup, GEO.sphereLow, scleraMat, [side * 0.155, 0.02, 0.365], [0.095, 0.105, 0.042], [0, side * 0.18, 0], false);
      addPart(headGroup, GEO.sphereLow, irisMat, [side * 0.152, 0.02, 0.394], [0.068, 0.084, 0.032], [0, side * 0.18, 0], false);
      addPart(headGroup, GEO.sphereLow, pupilMat, [side * 0.152, 0.02, 0.414], [0.032, 0.044, 0.02], [0, side * 0.18, 0], false);
      // Upper anime eyelash rim + dual specular catchlights
      addPart(headGroup, GEO.box, lashMat, [side * 0.155, 0.108, 0.39], [0.158, 0.028, 0.03], [0, side * 0.18, side * -0.1], false);
      addPart(headGroup, GEO.sphereLow, scleraMat, [side * 0.13, 0.056, 0.428], [0.022, 0.022, 0.012], undefined, false);
      addPart(headGroup, GEO.sphereLow, scleraMat, [side * 0.174, -0.014, 0.422], [0.012, 0.012, 0.01], undefined, false);
      // Expressive angled brow (extra thick for Rock Lee / Guy / Rengoku)
      const browH = profile.facialMark === 'bushy_brows' ? 0.052 : 0.028;
      addPart(headGroup, GEO.box, browMat, [side * 0.155, 0.152, 0.392], [0.14, browH, 0.032], [0, side * 0.14, side * -0.22], false);
    }
  }

  // Facial Marks & Anime Signatures
  const mark = profile.facialMark;
  if (mark === 'whiskers') {
    const wMat = makeMat('#475569', { roughness: 0.6 });
    for (const side of [-1, 1]) {
      addPart(headGroup, GEO.box, wMat, [side * 0.25, -0.03, 0.35], [0.11, 0.013, 0.02], [0, side * 0.42, 0.1], false);
      addPart(headGroup, GEO.box, wMat, [side * 0.26, -0.07, 0.35], [0.11, 0.013, 0.02], [0, side * 0.42, 0], false);
      addPart(headGroup, GEO.box, wMat, [side * 0.25, -0.11, 0.35], [0.11, 0.013, 0.02], [0, side * 0.42, -0.1], false);
    }
  } else if (mark === 'luffy_scar') {
    const scarMat = makeMat('#7F1D1D', { roughness: 0.45 });
    addPart(headGroup, GEO.box, scarMat, [-0.16, -0.1, 0.39], [0.12, 0.018, 0.02], [0, -0.2, 0.08], false);
    addPart(headGroup, GEO.box, scarMat, [-0.19, -0.1, 0.39], [0.014, 0.044, 0.02], undefined, false);
    addPart(headGroup, GEO.box, scarMat, [-0.13, -0.1, 0.39], [0.014, 0.044, 0.02], undefined, false);
  } else if (mark === 'tanjiro_mark') {
    // Burgundy forehead flame mark + iconic rectangular Hanafuda earrings
    const scarMat = makeMat('#991B1B', { roughness: 0.45, emissive: '#7F1D1D', emissiveIntensity: 0.2 });
    addPart(headGroup, GEO.sphereLow, scarMat, [-0.15, 0.22, 0.365], [0.075, 0.06, 0.024], [0, -0.2, 0.25], false);
    const hanaMat = makeMat('#F8FAFC', { roughness: 0.3 });
    const sunMat = makeMat('#EF4444', { roughness: 0.3, emissive: '#EF4444', emissiveIntensity: 0.25 });
    for (const side of [-1, 1]) {
      addPart(headGroup, GEO.box, hanaMat, [side * 0.42, -0.18, 0.02], [0.026, 0.13, 0.07], undefined, false);
      addPart(headGroup, GEO.sphereLow, sunMat, [side * 0.435, -0.15, 0.02], [0.018, 0.026, 0.026], undefined, false);
    }
  } else if (mark === 'todoroki_burn') {
    const burnMat = makeMat('#991B1B', { roughness: 0.65 });
    addPart(headGroup, GEO.sphereLow, burnMat, [-0.16, 0.04, 0.365], [0.11, 0.11, 0.026], [0, -0.18, 0], false);
  } else if (mark === 'hollow_mask') {
    // Ichigo half-Hollow bone face mask with red stripes
    const boneMat = makeMat('#F8FAFC', { roughness: 0.25 });
    const stripeMat = makeMat('#DC2626', { roughness: 0.35 });
    addPart(headGroup, GEO.sphere, boneMat, [-0.13, 0.02, 0.07], [0.34, 0.37, 0.37], undefined, false);
    addPart(headGroup, GEO.box, stripeMat, [-0.22, 0.14, 0.39], [0.12, 0.028, 0.024], [0, -0.3, 0.4], false);
  } else if (mark === 'sukuna') {
    const inkMat = makeMat('#111827', { roughness: 0.5 });
    addPart(headGroup, GEO.box, inkMat, [0, 0.2, 0.38], [0.24, 0.026, 0.03], undefined, false);
    addPart(headGroup, GEO.box, inkMat, [0, -0.02, 0.41], [0.1, 0.024, 0.02], undefined, false);
    addPart(headGroup, GEO.box, inkMat, [-0.17, -0.09, 0.38], [0.09, 0.022, 0.02], undefined, false);
    addPart(headGroup, GEO.box, inkMat, [0.17, -0.09, 0.38], [0.09, 0.022, 0.02], undefined, false);
  } else if (mark === 'third_eye') {
    const eyeMat = makeMat('#EF4444', { roughness: 0.2, emissive: '#EF4444', emissiveIntensity: 0.45 });
    addPart(headGroup, GEO.sphereLow, eyeMat, [0, 0.16, 0.39], [0.05, 0.06, 0.03], undefined, false);
  } else if (mark === 'bamboo') {
    const bamMat = makeMat('#22C55E', { roughness: 0.45 });
    addPart(headGroup, GEO.cylinder, bamMat, [0, -0.14, 0.39], [0.055, 0.26, 0.055], [0, 0, Math.PI / 2], false);
  } else if (mark === 'visor' || mark === 'high_collar') {
    const clothMat = makeMat(profile.secondaryColor || '#1E293B', { roughness: 0.6 });
    addPart(headGroup, GEO.cylinder, clothMat, [0, -0.16, 0.02], [0.43, 0.22, 0.43], undefined, false);
  } else if (mark === 'beard_white' || mark === 'beard_flame') {
    const beardMat = makeMat(mark === 'beard_flame' ? '#F97316' : '#F8FAFC', {
      roughness: 0.55,
      emissive: mark === 'beard_flame' ? '#EA580C' : '#000000',
      emissiveIntensity: mark === 'beard_flame' ? 0.5 : 0,
    });
    addPart(headGroup, GEO.cone, beardMat, [0, -0.26, 0.34], [0.2, 0.28, 0.14], [Math.PI, 0, 0]);
  } else if (mark === 'scar' || mark === 'eye_scar') {
    const scarMat = makeMat('#991B1B', { roughness: 0.5 });
    addPart(headGroup, GEO.box, scarMat, [-0.17, 0.04, 0.39], [0.03, 0.18, 0.02], [0, 0, 0.35], false);
  } else if (mark === 'shaolin_dots') {
    const dotMat = makeMat('#78350F', { roughness: 0.4 });
    for (let c = -1; c <= 1; c += 1) {
      addPart(headGroup, GEO.sphereLow, dotMat, [c * 0.06, 0.18, 0.39], [0.018, 0.018, 0.015], undefined, false);
      addPart(headGroup, GEO.sphereLow, dotMat, [c * 0.06, 0.13, 0.4], [0.018, 0.018, 0.015], undefined, false);
    }
  } else if (mark === 'long_nose') {
    addPart(headGroup, GEO.cylinder, skinMat, [0, -0.04, 0.48], [0.04, 0.22, 0.04], [Math.PI / 2, 0, 0]);
  }

  buildHair3D(headGroup, profile, stageIndex);
  buildHeadgear3D(headGroup, profile);
  proceduralGroup.add(headGroup);

  // 6. Optional orbiting Accessory relics for Player
  const accessoryNodes: THREE.Mesh[] = [];
  if (isPlayer && equippedAccessories.length > 0) {
    for (const acc of equippedAccessories.slice(0, 4)) {
      const gemMat = makeMat(acc.accentColor || '#2DD4BF', {
        roughness: 0.15,
        metalness: 0.7,
        emissive: acc.accentColor || '#2DD4BF',
        emissiveIntensity: 0.65,
      });
      const gem = new THREE.Mesh(GEO.sphereLow, gemMat);
      gem.scale.setScalar(0.14);
      bodyPivot.add(gem);
      accessoryNodes.push(gem);
    }
  }

  // Collect materials for fast hit-flash pulse
  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissives: Array<{ color: THREE.Color; intensity: number }> = [];
  proceduralGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mat = (obj as THREE.Mesh).material;
      if (mat instanceof THREE.MeshStandardMaterial) {
        flashMaterials.push(mat);
        baseEmissives.push({
          color: mat.emissive.clone(),
          intensity: mat.emissiveIntensity,
        });
      }
    }
  });

  // 7. Cohesive 100% 3D Sculpted Chibi Rig (no flat PNG billboard cutouts)
  const rig: ChibiRig3D = {
    root,
    bodyPivot,
    proceduralGroup,
    spriteMesh: null,
    spriteMat: null,
    auraRing,
    auraShell,
    shieldDome,
    accessoryNodes,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    flashMaterials,
    baseEmissives,
    isBoss,
    baseScale,
  };

  return rig;
}

export interface PetRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  spriteMesh: THREE.Mesh | null;
  shockwaveRing: THREE.Mesh;
}

export function buildPetRig3D(pet: MiniPetDef): PetRig3D {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Soft shadow disc on ground
  const shadowDisc = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({
      map: getSoftShadowTexture(),
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  shadowDisc.scale.setScalar(0.82);
  root.add(shadowDisc);

  // Shockwave expanding ring on ground
  const shockwaveRing = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({
      map: getAuraRingTexture(),
      color: pet.accentColor,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  shockwaveRing.rotation.x = -Math.PI / 2;
  shockwaveRing.position.y = 0.05;
  shockwaveRing.visible = false;
  root.add(shockwaveRing);

  // Detailed Sculpted 3D Pet Creature (Pokémon / Digimon / Bakugan orb-beast)
  const procGroup = buildDetailedPetMesh3D(pet, { includeFlair: true });
  procGroup.position.y = 0.28;
  procGroup.scale.setScalar(1.05);
  bodyPivot.add(procGroup);

  // 100% Sculpted 3D Pet Rig (strictly no 2D PNG sprite override inside Salas)
  const rig: PetRig3D = {
    root,
    bodyPivot,
    spriteMesh: null,
    shockwaveRing,
  };

  return rig;
}

export function disposeGroup3D(group: THREE.Object3D): void {
  if (typeof group.userData.markDisposed === 'function') {
    group.userData.markDisposed();
  }
  disposePetMesh3D(group);
  const sharedGeos = new Set<THREE.BufferGeometry>(Object.values(GEO));
  const sharedTex = new Set<THREE.Texture>([
    ...GARMENT_TEXTURE_CACHE.values(),
    ...(SHADOW_TEXTURE ? [SHADOW_TEXTURE] : []),
    ...(AURA_RING_TEXTURE ? [AURA_RING_TEXTURE] : []),
  ]);

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (m.geometry && !sharedGeos.has(m.geometry)) {
        m.geometry.dispose();
      }
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if (!mat) continue;
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map && !sharedTex.has(std.map)) {
          std.map.dispose();
        }
        if (std.bumpMap && !sharedTex.has(std.bumpMap)) {
          std.bumpMap.dispose();
        }
        mat.dispose();
      }
    }
  });
}
