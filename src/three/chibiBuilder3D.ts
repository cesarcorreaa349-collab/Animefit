import * as THREE from 'three';
import type { MiniPetDef } from '../data/petsCatalog';
import type { ChibiVisualProfile } from '../data/roomVisualCatalog';
import type { AnimeAccessoryDef } from '../types/animefit';
import { buildDetailedPetMesh3D, disposePetMesh3D } from './petBuilder3D';

// ============================================================================
// SCULPTED CHIBI 3D GEOMETRY FACTORY (Lathe, Extrude, Tube & Sculpted Mesh)
// Zero blocky Box/Cylinder/Cone primitive figures.
// ============================================================================

function createSculptedChibiHeadGeo(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.43, 36, 26);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Chibi / Nendoroid proportion: soft wider lower cheeks, gently tapered cute chin, rounded forehead
    const normY = y / 0.43; // -1..1
    const cheekFactor = Math.exp(-Math.pow((normY + 0.24) / 0.42, 2));
    const widthMult = 1.04 + cheekFactor * 0.1 - Math.max(0, -normY - 0.45) * 0.28;
    x *= widthMult;

    // Subtle soft face plane & gentle chin curve
    if (z > 0) {
      const frontPull = 1.0 - Math.max(0, normY - 0.1) * 0.06;
      z *= frontPull;
      if (normY < -0.55) {
        y += (-normY - 0.55) * 0.035;
      }
    } else {
      // Fuller back cranium for hair volume
      z *= 1.05;
    }

    // Slightly squat cute chibi head height
    y *= 0.94;
    pos.setXYZ(i, x, y, z);

    // Custom front-projected UVs so 512x512 painted anime face maps distortion-free onto front face
    if (z >= 0.02) {
      const u = THREE.MathUtils.clamp(0.5 + x / 0.84, 0.06, 0.94);
      const v = THREE.MathUtils.clamp(0.52 + y / 0.78, 0.06, 0.94);
      uv.setXY(i, u, v);
    } else {
      // Back & sides sample clean skin corner (0.03, 0.03)
      uv.setXY(i, 0.03, 0.03);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

function createSculptedTorsoGeo(bulky: boolean): THREE.BufferGeometry {
  const s = bulky ? 1.24 : 1.0;
  // Lathe profile from pelvis up to sculpted shoulders and neck socket
  const pts = [
    new THREE.Vector2(0.0, -0.34),
    new THREE.Vector2(0.24 * s, -0.32),
    new THREE.Vector2(0.28 * s, -0.2),
    new THREE.Vector2(0.23 * s, -0.06), // subtle chibi waist tuck
    new THREE.Vector2(0.28 * s, 0.1),  // chest contour
    new THREE.Vector2(0.29 * s, 0.22), // shoulders
    new THREE.Vector2(0.18 * s, 0.29),
    new THREE.Vector2(0.12, 0.33),     // neck base
    new THREE.Vector2(0.0, 0.34),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.scale(1.06, 1.0, 0.84);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedSleeveArmGeo(bulky: boolean): THREE.BufferGeometry {
  const s = bulky ? 1.22 : 1.0;
  const pts = [
    new THREE.Vector2(0.0, 0.06),
    new THREE.Vector2(0.115 * s, 0.03),  // rounded deltoid shoulder cap
    new THREE.Vector2(0.1 * s, -0.09),   // upper arm
    new THREE.Vector2(0.095 * s, -0.17), // elbow contour
    new THREE.Vector2(0.125 * s, -0.24), // flared sleeve / glove cuff
    new THREE.Vector2(0.09 * s, -0.26),
    new THREE.Vector2(0.0, -0.26),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedLegGeo(bulky: boolean): THREE.BufferGeometry {
  const s = bulky ? 1.18 : 1.0;
  const pts = [
    new THREE.Vector2(0.0, 0.05),
    new THREE.Vector2(0.135 * s, 0.0),   // hip
    new THREE.Vector2(0.125 * s, -0.13), // thigh / pant fold
    new THREE.Vector2(0.11 * s, -0.22),  // knee
    new THREE.Vector2(0.13 * s, -0.28),  // boot cuff lip
    new THREE.Vector2(0.095 * s, -0.34), // ankle
    new THREE.Vector2(0.0, -0.35),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedBootGeo(): THREE.BufferGeometry {
  // Beveled rounded sneaker / shinobi boot silhouette extruded laterally
  const shape = new THREE.Shape();
  shape.moveTo(-0.1, -0.04);
  shape.lineTo(0.11, -0.04);
  shape.quadraticCurveTo(0.19, -0.03, 0.19, 0.03);
  shape.quadraticCurveTo(0.17, 0.09, 0.06, 0.095);
  shape.lineTo(-0.07, 0.11);
  shape.quadraticCurveTo(-0.12, 0.09, -0.11, 0.01);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 4,
    curveSegments: 10,
  });
  geo.center();
  // Rotate so toe points toward +Z
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedFistGeo(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.1, 16, 12);
  geo.scale(0.95, 1.05, 1.08);
  return geo;
}

function createFlaredCoatSkirtGeo(bulky: boolean): THREE.BufferGeometry {
  const s = bulky ? 1.22 : 1.0;
  // Open-front flared coat / haori skirt wrapping around back & sides
  const pts = [
    new THREE.Vector2(0.25 * s, 0.14),
    new THREE.Vector2(0.3 * s, 0.0),
    new THREE.Vector2(0.36 * s, -0.18),
    new THREE.Vector2(0.41 * s, -0.32),
  ];
  const geo = new THREE.LatheGeometry(pts, 24, 0.42, Math.PI * 2 - 0.84);
  geo.scale(1.06, 1.0, 0.88);
  geo.computeVertexNormals();
  return geo;
}

function createStandingCollarGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.2, -0.04),
    new THREE.Vector2(0.23, 0.06),
    new THREE.Vector2(0.25, 0.15),
  ];
  const geo = new THREE.LatheGeometry(pts, 20, 0.48, Math.PI * 2 - 0.96);
  geo.computeVertexNormals();
  return geo;
}

function createLapelGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.22);
  shape.quadraticCurveTo(0.08, 0.14, 0.07, -0.06);
  shape.quadraticCurveTo(0.06, -0.22, 0.01, -0.28);
  shape.lineTo(-0.05, -0.26);
  shape.quadraticCurveTo(-0.03, 0.0, -0.04, 0.2);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 3,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createShoulderPauldronGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.14, -0.02);
  shape.quadraticCurveTo(0.0, 0.12, 0.16, 0.03);
  shape.quadraticCurveTo(0.15, -0.05, 0.0, -0.04);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 3,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createCurvedBladeGeo(length: number, width: number, curveAmt: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(curveAmt * 0.5, length * 0.55, curveAmt, length);
  shape.quadraticCurveTo(curveAmt - width * 0.35, length * 0.88, -width, length * 0.12);
  shape.lineTo(-width * 0.7, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createSculptedWingGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.28, 0.32, 0.62, 0.24);
  shape.quadraticCurveTo(0.48, 0.06, 0.54, -0.06);
  shape.quadraticCurveTo(0.36, -0.1, 0.4, -0.22);
  shape.quadraticCurveTo(0.18, -0.16, 0, -0.14);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  geo.computeVertexNormals();
  return geo;
}

function createSculptedEarGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, 0.055, 0.085, 0, Math.PI * 2, false, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 3,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createStrawHatGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.22),
    new THREE.Vector2(0.18, 0.21),
    new THREE.Vector2(0.36, 0.14),
    new THREE.Vector2(0.41, 0.03),
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.71, -0.045),
    new THREE.Vector2(0.7, -0.06),
    new THREE.Vector2(0.4, -0.01),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

function createCurvedAuraFlameGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.11, 0);
  shape.quadraticCurveTo(-0.16, 0.35, -0.04, 0.72);
  shape.quadraticCurveTo(0.05, 0.92, 0.02, 1.08);
  shape.quadraticCurveTo(0.14, 0.68, 0.11, 0.28);
  shape.quadraticCurveTo(0.1, 0.08, 0.08, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an organic tapered, curved 3D anime hair lock along a 3D CatmullRom spline.
 * Almond cross-section + smooth swell & sharp tapered tip (zero stiff cones!).
 */
function createHairLockGeo(
  points: Array<[number, number, number]>,
  baseR: number,
  midR: number,
  tipR = 0.008,
  squash = 0.58,
  tubularSegs = 12,
  radialSegs = 8
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
  );
  const frames = curve.computeFrenetFrames(tubularSegs, false);

  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegs; i += 1) {
    const t = i / tubularSegs;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // Smooth taper envelope: full base/mid swell -> crisp anime tip
    const r =
      t < 0.4
        ? THREE.MathUtils.lerp(baseR, midR, t / 0.4)
        : THREE.MathUtils.lerp(midR, tipR, Math.pow((t - 0.4) / 0.6, 1.25));

    for (let j = 0; j <= radialSegs; j += 1) {
      const a = (j / radialSegs) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a) * squash;
      const vx = pt.x + (N.x * cosA + B.x * sinA) * r;
      const vy = pt.y + (N.y * cosA + B.y * sinA) * r;
      const vz = pt.z + (N.z * cosA + B.z * sinA) * r;
      vertices.push(vx, vy, vz);
      uvs.push(j / radialSegs, t);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i += 1) {
    for (let j = 0; j < radialSegs; j += 1) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Cap tip vertex cleanly
  const tipCenterIdx = vertices.length / 3;
  const endPt = curve.getPointAt(1);
  vertices.push(endPt.x, endPt.y, endPt.z);
  uvs.push(0.5, 1);
  const lastRow = tubularSegs * stride;
  for (let j = 0; j < radialSegs; j += 1) {
    indices.push(lastRow + j, tipCenterIdx, lastRow + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Shared sculpted geometries (never disposed per fighter)
const GEO = {
  head: createSculptedChibiHeadGeo(),
  torso: createSculptedTorsoGeo(false),
  torsoBulky: createSculptedTorsoGeo(true),
  arm: createSculptedSleeveArmGeo(false),
  armBulky: createSculptedSleeveArmGeo(true),
  leg: createSculptedLegGeo(false),
  legBulky: createSculptedLegGeo(true),
  boot: createSculptedBootGeo(),
  fist: createSculptedFistGeo(),
  coatSkirt: createFlaredCoatSkirtGeo(false),
  coatSkirtBulky: createFlaredCoatSkirtGeo(true),
  collar: createStandingCollarGeo(),
  lapel: createLapelGeo(),
  pauldron: createShoulderPauldronGeo(),
  katanaBlade: createCurvedBladeGeo(0.76, 0.045, 0.06),
  greatSwordBlade: createCurvedBladeGeo(0.95, 0.13, 0.04),
  wing: createSculptedWingGeo(),
  ear: createSculptedEarGeo(),
  strawHat: createStrawHatGeo(),
  auraFlame: createCurvedAuraFlameGeo(),

  // Smooth curved organics & utility shapes
  sphere: new THREE.SphereGeometry(1, 24, 18),
  sphereLow: new THREE.SphereGeometry(1, 14, 10),
  capsule: new THREE.CapsuleGeometry(0.5, 0.8, 8, 16),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 20),
  octa: new THREE.OctahedronGeometry(1, 0),
  torus: new THREE.TorusGeometry(1, 0.22, 12, 28),
  plane: new THREE.PlaneGeometry(1, 1),
  box: new THREE.BoxGeometry(1, 1, 1),

  // Reusable sculpted curved hair lock presets
  lockSweepUp: createHairLockGeo(
    [[0, 0, 0], [0.16, 0.14, 0.02], [0.34, 0.24, 0.0], [0.5, 0.2, -0.05]],
    0.16,
    0.135,
    0.01,
    0.52
  ),
  lockFlameUp: createHairLockGeo(
    [[0, 0, 0], [0.02, 0.24, -0.02], [-0.03, 0.48, -0.06], [0.0, 0.7, -0.03]],
    0.22,
    0.17,
    0.012,
    0.66
  ),
  lockSpikeOut: createHairLockGeo(
    [[0, 0, 0], [0.12, 0.16, -0.02], [0.24, 0.34, -0.06], [0.32, 0.48, -0.08]],
    0.145,
    0.12,
    0.01,
    0.55
  ),
  lockBangForehead: createHairLockGeo(
    [[0, 0.2, -0.04], [0.02, 0.12, 0.1], [0.04, -0.02, 0.15], [0.02, -0.14, 0.13]],
    0.11,
    0.085,
    0.008,
    0.42
  ),
  lockSideDrape: createHairLockGeo(
    [[0, 0.12, -0.02], [0.04, -0.02, 0.06], [0.05, -0.18, 0.09], [0.02, -0.32, 0.07]],
    0.105,
    0.088,
    0.01,
    0.48
  ),
  lockBackFlow: createHairLockGeo(
    [[0, 0.12, 0], [0.02, -0.04, -0.1], [0.05, -0.24, -0.15], [0.03, -0.46, -0.12]],
    0.17,
    0.15,
    0.014,
    0.52
  ),
  lockPonytail: createHairLockGeo(
    [[0, 0, 0], [0, -0.08, -0.16], [0, -0.26, -0.24], [0, -0.48, -0.18]],
    0.14,
    0.165,
    0.014,
    0.68
  ),
  lockHornCurved: createHairLockGeo(
    [[0, 0, 0], [0.05, 0.12, 0.04], [0.09, 0.24, 0.08], [0.05, 0.35, 0.04]],
    0.065,
    0.048,
    0.008,
    0.88
  ),
  lockTailCurved: createHairLockGeo(
    [[0, 0, 0], [0.1, -0.06, -0.2], [0.24, 0.04, -0.34], [0.3, 0.22, -0.3]],
    0.065,
    0.055,
    0.02,
    0.92
  ),
};

// Cached procedural garment, face, hair & VFX textures
const GARMENT_TEXTURE_CACHE = new Map<string, THREE.CanvasTexture>();
const FACE_TEXTURE_CACHE = new Map<string, THREE.CanvasTexture>();
const HAIR_TEXTURE_CACHE = new Map<string, THREE.CanvasTexture>();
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

/**
 * Pushes any hex color toward vivid, saturated anime figurine tones so
 * characters never look muddy, washed-out, or gray under 3D lighting.
 */
function boostAnimeHex(
  hex: string,
  opts?: { minSat?: number; minLight?: number; maxLight?: number }
): string {
  const c = new THREE.Color(hex || '#38BDF8');
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);

  const isNearNeutral = hsl.s < 0.14;
  if (isNearNeutral) {
    // Keep crisp anime white bright and ink black deep without turning gray
    const l =
      hsl.l > 0.72
        ? Math.min(0.94, hsl.l + 0.03)
        : hsl.l < 0.18
        ? Math.max(0.06, Math.min(0.13, hsl.l))
        : hsl.l;
    c.setHSL(hsl.h, hsl.s, l);
    return `#${c.getHexString()}`;
  }

  const boostedSat = Math.max(opts?.minSat ?? 0.9, Math.min(1.0, hsl.s * 1.42 + 0.18));
  const minL = opts?.minLight ?? 0.34;
  const maxL = opts?.maxLight ?? 0.58;
  const boostedLight = THREE.MathUtils.clamp(
    hsl.l < 0.36 ? hsl.l * 0.75 + 0.12 : hsl.l,
    minL,
    maxL
  );
  c.setHSL(hsl.h, boostedSat, boostedLight);
  return `#${c.getHexString()}`;
}

/**
 * 512x512 High-Detail Anime Face Texture mapped onto the sculpted chibi head.
 * Corner (0,0) holds clean base skin tone for back/sides of head.
 */
function getChibiFaceTexture(
  profile: ChibiVisualProfile,
  stageIndex: number
): THREE.CanvasTexture {
  const key = [
    profile.charId,
    profile.skinColor,
    profile.eyeColor,
    profile.hairColor,
    profile.facialMark,
    profile.headgear,
    stageIndex,
  ].join(':');
  const cached = FACE_TEXTURE_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Base skin fill with subtle warm cheek & forehead shading
    ctx.fillStyle = profile.skinColor;
    ctx.fillRect(0, 0, 512, 512);

    const warmSkin = shiftHex(profile.skinColor, -18);
    const softShade = ctx.createRadialGradient(256, 260, 40, 256, 260, 260);
    softShade.addColorStop(0, profile.skinColor);
    softShade.addColorStop(0.75, profile.skinColor);
    softShade.addColorStop(1, warmSkin);
    ctx.fillStyle = softShade;
    ctx.fillRect(40, 40, 432, 432);

    // Rosy anime cheek blush
    for (const side of [-1, 1]) {
      const bx = 256 + side * 98;
      const by = 296;
      const blush = ctx.createRadialGradient(bx, by, 4, bx, by, 38);
      blush.addColorStop(0, 'rgba(251, 113, 133, 0.42)');
      blush.addColorStop(1, 'rgba(251, 113, 133, 0)');
      ctx.fillStyle = blush;
      ctx.beginPath();
      ctx.arc(bx, by, 38, 0, Math.PI * 2);
      ctx.fill();
    }

    // Facial Marks (under/around eyes)
    const mark = profile.facialMark;
    if (mark === 'todoroki_burn') {
      const burnGrad = ctx.createRadialGradient(178, 240, 8, 178, 240, 56);
      burnGrad.addColorStop(0, 'rgba(153, 27, 27, 0.82)');
      burnGrad.addColorStop(0.7, 'rgba(185, 28, 28, 0.58)');
      burnGrad.addColorStop(1, 'rgba(153, 27, 27, 0)');
      ctx.fillStyle = burnGrad;
      ctx.beginPath();
      ctx.arc(178, 240, 56, 0, Math.PI * 2);
      ctx.fill();
    } else if (mark === 'hollow_mask') {
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(40, 40);
      ctx.lineTo(246, 40);
      ctx.lineTo(234, 430);
      ctx.lineTo(40, 430);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(118, 120);
      ctx.lineTo(212, 165);
      ctx.moveTo(106, 330);
      ctx.lineTo(208, 360);
      ctx.stroke();
    } else if (mark === 'jester_paint') {
      ctx.fillStyle = '#EC4899';
      ctx.beginPath();
      ctx.arc(172, 304, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.moveTo(340, 290);
      ctx.lineTo(352, 314);
      ctx.lineTo(340, 326);
      ctx.lineTo(328, 314);
      ctx.closePath();
      ctx.fill();
    }

    // Expressive Anime Eyes (unless blindfold/tobi_mask)
    if (profile.headgear !== 'blindfold' && profile.headgear !== 'tobi_mask') {
      const vividEye = boostAnimeHex(profile.eyeColor, { minSat: 0.88, minLight: 0.48, maxLight: 0.68 });
      const irisDark = shiftHex(vividEye, -42);
      const irisLight = shiftHex(vividEye, 64);
      const browColor =
        mark === 'bushy_brows' ? '#090D16' : shiftHex(boostAnimeHex(profile.hairColor), -14);

      for (const side of [-1, 1]) {
        if (side === 1 && profile.headgear === 'eyepatch') {
          // Eyepatch strap + patch painted cleanly on contour
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(260, 195);
          ctx.lineTo(445, 165);
          ctx.stroke();
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.ellipse(336, 244, 42, 36, 0, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        const cx = 256 + side * 78;
        const cy = 248;

        // Sclera white (slightly darkened at top from upper lid shadow)
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cy, 42, 46, 0, 0, Math.PI * 2);
        ctx.fillStyle = mark === 'cyborg_eyes' ? '#111827' : '#FFFFFF';
        ctx.fill();
        ctx.clip();

        // Upper lid drop shadow over sclera
        const lidGrad = ctx.createLinearGradient(cx, cy - 46, cx, cy + 10);
        lidGrad.addColorStop(0, 'rgba(15, 23, 42, 0.22)');
        lidGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = lidGrad;
        ctx.fillRect(cx - 46, cy - 48, 92, 58);

        // Multi-tone Vivid Anime Iris
        const ix = cx - side * 4;
        const iy = cy + 2;
        const irisGrad = ctx.createLinearGradient(ix, iy - 34, ix, iy + 34);
        irisGrad.addColorStop(0, irisDark);
        irisGrad.addColorStop(0.5, vividEye);
        irisGrad.addColorStop(1, irisLight);
        ctx.fillStyle = irisGrad;
        ctx.beginPath();
        ctx.ellipse(ix, iy, 29, 35, 0, 0, Math.PI * 2);
        ctx.fill();

        // Glowing lower iris crescent
        ctx.fillStyle = 'rgba(255,255,255,0.44)';
        ctx.beginPath();
        ctx.ellipse(ix, iy + 16, 18, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp dark pupil
        ctx.fillStyle = '#05070D';
        ctx.beginPath();
        ctx.ellipse(ix, iy - 1, 12, 15, 0, 0, Math.PI * 2);
        ctx.fill();

        // Double Anime Catchlights (large top-left + small lower-right)
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(ix - 11, iy - 14, 9, 10, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ix + 11, iy + 13, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Curved thick Anime Upper Eyelash + Wing
        ctx.strokeStyle = '#0B0F19';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - side * 40, cy - 12);
        ctx.quadraticCurveTo(cx, cy - 52, cx + side * 44, cy - 16);
        ctx.stroke();

        // Subtle curved lower lash rim
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(cx, cy + 2, 39, 0.25 * Math.PI, 0.75 * Math.PI);
        ctx.stroke();

        // Expressive angled Anime Eyebrow
        ctx.strokeStyle = browColor;
        ctx.lineWidth = mark === 'bushy_brows' ? 16 : 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - side * 34, cy - 54);
        ctx.quadraticCurveTo(cx, cy - 72, cx + side * 34, cy - 66);
        ctx.stroke();
      }
    }

    // Subtle Anime Nose Dot + Shadow
    ctx.fillStyle = shiftHex(profile.skinColor, -42);
    ctx.beginPath();
    ctx.moveTo(254, 294);
    ctx.lineTo(259, 304);
    ctx.lineTo(251, 306);
    ctx.closePath();
    ctx.fill();

    // Expressive Anime Mouth (smirk, shark grin, bamboo muzzle, or mask)
    if (mark === 'bamboo') {
      ctx.fillStyle = '#16A34A';
      ctx.strokeStyle = '#14532D';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(194, 326, 124, 32, 12);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(150, 342);
      ctx.lineTo(194, 342);
      ctx.moveTo(318, 342);
      ctx.lineTo(362, 342);
      ctx.stroke();
    } else if (mark === 'visor' || mark === 'high_collar') {
      // Mask / tall collar covering lower face
      ctx.fillStyle = profile.secondaryColor || '#1E293B';
      ctx.fillRect(40, 312, 432, 160);
    } else if (mark === 'shark_grin') {
      ctx.fillStyle = '#991B1B';
      ctx.beginPath();
      ctx.arc(256, 336, 32, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      for (let t = -2; t <= 2; t += 1) {
        const tx = 256 + t * 11;
        ctx.beginPath();
        ctx.moveTo(tx - 5, 336);
        ctx.lineTo(tx, 349);
        ctx.lineTo(tx + 5, 336);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Confident anime smirk
      ctx.strokeStyle = '#3F1D1D';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(232, 340);
      ctx.quadraticCurveTo(256, 352, 282, 334);
      ctx.stroke();
    }

    // Remaining iconic painted marks (whiskers, scars, dots, third eye, sukuna, freckles)
    if (mark === 'whiskers') {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        for (let k = -1; k <= 1; k += 1) {
          ctx.beginPath();
          ctx.moveTo(256 + side * 102, 284 + k * 14);
          ctx.quadraticCurveTo(256 + side * 126, 282 + k * 16, 256 + side * 148, 286 + k * 19);
          ctx.stroke();
        }
      }
    } else if (mark === 'luffy_scar') {
      ctx.strokeStyle = '#7F1D1D';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(148, 294);
      ctx.quadraticCurveTo(178, 306, 206, 298);
      ctx.moveTo(166, 288);
      ctx.lineTo(164, 308);
      ctx.moveTo(188, 290);
      ctx.lineTo(186, 310);
      ctx.stroke();
    } else if (mark === 'tanjiro_mark') {
      ctx.fillStyle = '#991B1B';
      ctx.beginPath();
      ctx.moveTo(154, 152);
      ctx.quadraticCurveTo(182, 134, 206, 158);
      ctx.quadraticCurveTo(192, 184, 162, 178);
      ctx.closePath();
      ctx.fill();
    } else if (mark === 'sukuna') {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(212, 146);
      ctx.lineTo(300, 146);
      ctx.moveTo(234, 272);
      ctx.lineTo(278, 272);
      ctx.moveTo(160, 296);
      ctx.lineTo(202, 304);
      ctx.moveTo(352, 296);
      ctx.lineTo(310, 304);
      ctx.stroke();
    } else if (mark === 'third_eye') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(256, 156, 14, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(256, 156, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (mark === 'shaolin_dots') {
      ctx.fillStyle = '#78350F';
      for (let c = -1; c <= 1; c += 1) {
        ctx.beginPath();
        ctx.arc(256 + c * 22, 144, 5, 0, Math.PI * 2);
        ctx.arc(256 + c * 22, 164, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mark === 'scar' || mark === 'eye_scar') {
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(160, 198);
      ctx.lineTo(188, 296);
      ctx.stroke();
    } else if (mark === 'freckles') {
      ctx.fillStyle = '#9A3412';
      for (const side of [-1, 1]) {
        for (const [dx, dy] of [[-10, 0], [0, -6], [10, 2], [-4, 8]]) {
          ctx.beginPath();
          ctx.arc(256 + side * 96 + dx, 294 + dy, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (mark === 'tear_lines') {
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(256 + side * 68, 286);
        ctx.lineTo(256 + side * 66, 336);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  FACE_TEXTURE_CACHE.set(key, tex);
  return tex;
}

/**
 * Hair strand gradient texture with vibrant anime color & luminous angel-ring sheen.
 */
function getHairSheenTexture(hairHex: string, secHex?: string): THREE.CanvasTexture {
  const vividHair = boostAnimeHex(hairHex, { minSat: 0.92, minLight: 0.32, maxLight: 0.56 });
  const vividSec = secHex
    ? boostAnimeHex(secHex, { minSat: 0.92, minLight: 0.34, maxLight: 0.58 })
    : vividHair;
  const key = `v4:${vividHair}:${vividSec}`;
  const cached = HAIR_TEXTURE_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, shiftHex(vividHair, -26));
    grad.addColorStop(0.38, vividHair);
    grad.addColorStop(0.52, shiftHex(vividHair, 24)); // crisp anime sheen without whiteout
    grad.addColorStop(0.66, vividHair);
    grad.addColorStop(1, vividSec);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Crisp hair strand contrast lines
    for (let x = 8; x < 256; x += 14) {
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.fillRect(x, 0, 2, 256);
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(x + 7, 0, 2, 256);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  HAIR_TEXTURE_CACHE.set(key, tex);
  return tex;
}

function getGarmentTexture(
  primaryHex: string,
  secondaryHex: string,
  outfitStyle: string,
  skinHex = '#FDE2C4'
): THREE.CanvasTexture {
  const vividPrimary = boostAnimeHex(primaryHex, { minSat: 0.9, minLight: 0.34, maxLight: 0.58 });
  const vividSecondary = boostAnimeHex(secondaryHex, { minSat: 0.92, minLight: 0.36, maxLight: 0.6 });
  const key = `v4:${outfitStyle}:${vividPrimary}:${vividSecondary}:${skinHex}`;
  const cached = GARMENT_TEXTURE_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, shiftHex(vividPrimary, 16));
    grad.addColorStop(0.5, vividPrimary);
    grad.addColorStop(1, shiftHex(vividPrimary, -28));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    if (outfitStyle === 'haori_checker') {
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
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(106, 0, 44, 256);
      ctx.fillStyle = vividSecondary;
      for (let x = 0; x < 256; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 256);
        ctx.lineTo(x + 16, 165);
        ctx.lineTo(x + 32, 256);
        ctx.closePath();
        ctx.fill();
      }
    } else if (outfitStyle === 'haori_split') {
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
      ctx.fillStyle = vividSecondary;
      ctx.beginPath();
      ctx.moveTo(76, 0);
      ctx.lineTo(128, 92);
      ctx.lineTo(180, 0);
      ctx.closePath();
      ctx.fill();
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
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(0, 178, 256, 30);
    } else if (outfitStyle === 'gi_purple') {
      ctx.fillStyle = shiftHex(vividPrimary, -32);
      ctx.beginPath();
      ctx.moveTo(80, 0);
      ctx.lineTo(128, 86);
      ctx.lineTo(176, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(0, 176, 256, 28);
    } else if (outfitStyle === 'saiyan_armor' || outfitStyle === 'saint_cloth') {
      ctx.fillStyle = vividPrimary;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(36, 20, 184, 148);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 10;
      ctx.strokeRect(40, 24, 176, 140);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(58, 0, 22, 70);
      ctx.fillRect(176, 0, 22, 70);
    } else if (outfitStyle === 'naruto_track') {
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, 256, 56);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(123, 0, 10, 256);
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(166, 98, 16, 0, Math.PI * 1.75);
      ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 182, 256, 22);
    } else if (outfitStyle === 'konoha_vest') {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, 0, 256, 36);
      ctx.fillStyle = shiftHex(vividPrimary, -22);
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
      ctx.fillStyle = skinHex;
      ctx.fillRect(88, 0, 80, 186);
      ctx.strokeStyle = '#B91C1C';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(108, 46);
      ctx.lineTo(148, 92);
      ctx.moveTo(148, 46);
      ctx.lineTo(108, 92);
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(80, 56, 6, 0, Math.PI * 2);
      ctx.arc(80, 108, 6, 0, Math.PI * 2);
      ctx.arc(176, 56, 6, 0, Math.PI * 2);
      ctx.arc(176, 108, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(0, 184, 256, 26);
    } else if (outfitStyle === 'shihakusho') {
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(78, 0);
      ctx.lineTo(128, 86);
      ctx.lineTo(178, 0);
      ctx.stroke();
      ctx.strokeStyle = vividSecondary;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(40, 0);
      ctx.lineTo(210, 188);
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 180, 256, 22);
    } else if (outfitStyle === 'captain_haori') {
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
      ctx.fillStyle = vividPrimary;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = shiftHex(vividPrimary, 28);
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
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(0, 0, 256, 22);
    } else if (outfitStyle === 'hero_suit') {
      ctx.fillStyle = vividPrimary;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = vividSecondary;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(46, 0);
      ctx.lineTo(128, 118);
      ctx.lineTo(210, 0);
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(86, 8, 84, 24);
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(0, 178, 256, 28);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(108, 172, 40, 38);
    } else if (outfitStyle === 'survey_corps') {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(92, 0, 72, 180);
      ctx.fillStyle = '#451A03';
      ctx.fillRect(74, 0, 14, 256);
      ctx.fillRect(168, 0, 14, 256);
      ctx.fillRect(0, 118, 256, 14);
      ctx.fillRect(0, 178, 256, 22);
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(178, 66, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (outfitStyle === 'shadow_coat' || outfitStyle === 'alchemist_coat') {
      ctx.fillStyle = vividPrimary;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#090D16';
      ctx.fillRect(96, 0, 64, 256);
      ctx.strokeStyle = vividSecondary;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(74, 0);
      ctx.lineTo(116, 128);
      ctx.moveTo(182, 0);
      ctx.lineTo(140, 128);
      ctx.stroke();
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(0, 180, 256, 22);
    } else if (outfitStyle === 'sage_robe') {
      ctx.fillStyle = vividPrimary;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = vividSecondary;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(64, 0);
      ctx.lineTo(128, 120);
      ctx.lineTo(192, 0);
      ctx.stroke();
      ctx.fillStyle = vividSecondary;
      for (let x = 0; x < 256; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 256);
        ctx.lineTo(x + 16, 198);
        ctx.lineTo(x + 32, 256);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      for (let y = 24; y < 256; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(0, 178, 256, 24);
      ctx.strokeStyle = vividSecondary;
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
    bounceHex?: string;
    bounceIntensity?: number;
  }
): THREE.MeshStandardMaterial {
  // Crisp vibrant anime figurine shading: avoids muddy metal/clearcoat washouts and
  // keeps shadows richly colored via subtle self-luminous bounce fill.
  const emissiveCol =
    opts?.emissive !== undefined
      ? new THREE.Color(opts.emissive)
      : opts?.bounceHex
      ? new THREE.Color(opts.bounceHex)
      : typeof colorHex === 'string' && !opts?.map
      ? new THREE.Color(colorHex)
      : new THREE.Color(0x000000);

  const emissiveInt =
    opts?.emissive !== undefined
      ? opts.emissiveIntensity ?? 0.14
      : opts?.bounceHex
      ? opts.bounceIntensity ?? 0.14
      : typeof colorHex === 'string' && !opts?.map
      ? opts?.bounceIntensity ?? 0.12
      : 0;

  const metal = opts?.metalness ?? 0.02;
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: opts?.roughness ?? 0.5,
    metalness: metal,
    envMapIntensity: metal > 0.45 ? 0.6 : 0.14,
    emissive: emissiveCol,
    emissiveIntensity: emissiveInt,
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
  const vividHair = boostAnimeHex(profile.hairColor, { minSat: 0.92, minLight: 0.32, maxLight: 0.56 });
  const vividSecHair = profile.hairSecondaryColor
    ? boostAnimeHex(profile.hairSecondaryColor, { minSat: 0.92, minLight: 0.34, maxLight: 0.58 })
    : vividHair;
  // Lively anime hair glow without bleaching saturated tones into white
  const glowBoost = stageIndex > 0 ? 0.18 + Math.min(0.08, stageIndex * 0.02) : 0.12;
  const hairTex = getHairSheenTexture(profile.hairColor, profile.hairSecondaryColor);
  const hairMat = makeMat('#FFFFFF', {
    map: hairTex,
    roughness: 0.44,
    metalness: 0.02,
    emissive: vividHair,
    emissiveIntensity: glowBoost,
  });
  const secTex = profile.hairSecondaryColor
    ? getHairSheenTexture(profile.hairSecondaryColor, profile.hairColor)
    : hairTex;
  const secHairMat = profile.hairSecondaryColor
    ? makeMat('#FFFFFF', {
        map: secTex,
        roughness: 0.44,
        metalness: 0.02,
        emissive: vividSecHair,
        emissiveIntensity: glowBoost,
      })
    : hairMat;

  const style = profile.hairStyle;
  if (style === 'bald') return;

  if (style === 'freezer_dome') {
    const domeMat = makeMat(profile.hairColor, { roughness: 0.16, metalness: 0.38, clearcoat: 0.7 });
    addPart(headGroup, GEO.sphere, domeMat, [0, 0.14, -0.02], [0.35, 0.24, 0.35]);
    addPart(headGroup, GEO.ear, domeMat, [-0.43, 0.0, 0.0], [1.1, 1.1, 1.1], [0, Math.PI / 2, 0]);
    addPart(headGroup, GEO.ear, domeMat, [0.43, 0.0, 0.0], [1.1, 1.1, 1.1], [0, -Math.PI / 2, 0]);
    return;
  }

  if (style === 'cell_crown') {
    const blackCap = makeMat('#111827', { roughness: 0.22, metalness: 0.38 });
    addPart(headGroup, GEO.sphere, blackCap, [0, 0.14, 0], [0.37, 0.25, 0.37]);
    addPart(headGroup, GEO.lockHornCurved, hairMat, [-0.22, 0.22, -0.02], [1.65, 1.85, 1.65], [-0.15, 0, 0.34]);
    addPart(headGroup, GEO.lockHornCurved, hairMat, [0.22, 0.22, -0.02], [-1.65, 1.85, 1.65], [-0.15, 0, -0.34]);
    return;
  }

  if (style === 'buu_tentacle') {
    addPart(headGroup, GEO.lockPonytail, hairMat, [0, 0.28, -0.04], [1.1, 1.15, 1.1], [-0.25, 0, 0]);
    return;
  }

  if (style === 'cloud_nika') {
    const cloudMat = makeMat('#F8FAFC', {
      roughness: 0.36,
      emissive: '#E0F2FE',
      emissiveIntensity: 0.3,
    });
    const puffs: Array<[number, number, number, number]> = [
      [0, 0.34, 0.02, 0.22],
      [-0.24, 0.3, 0.04, 0.19],
      [0.24, 0.3, 0.04, 0.19],
      [-0.36, 0.16, -0.06, 0.18],
      [0.36, 0.16, -0.06, 0.18],
      [0, 0.24, -0.26, 0.24],
      [-0.19, 0.18, -0.28, 0.2],
      [0.19, 0.18, -0.28, 0.2],
    ];
    for (const [x, y, z, r] of puffs) {
      addPart(headGroup, GEO.sphereLow, cloudMat, [x, y, z], [r, r * 0.9, r]);
    }
    return;
  }

  if (style === 'split_half') {
    addPart(headGroup, GEO.sphere, hairMat, [-0.12, 0.09, -0.04], [0.35, 0.36, 0.39]);
    addPart(headGroup, GEO.sphere, secHairMat, [0.12, 0.09, -0.04], [0.35, 0.36, 0.39]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [-0.14, 0.16, 0.25], [1.0, 1.1, 1.0], [0.12, 0, 0.18]);
    addPart(headGroup, GEO.lockBangForehead, secHairMat, [0.14, 0.16, 0.25], [-1.0, 1.1, 1.0], [0.12, 0, -0.18]);
    addPart(headGroup, GEO.lockSideDrape, hairMat, [-0.34, 0.08, 0.06], [1.0, 1.0, 1.0], [0, 0, 0.12]);
    addPart(headGroup, GEO.lockSideDrape, secHairMat, [0.34, 0.08, 0.06], [-1.0, 1.0, 1.0], [0, 0, -0.12]);
    return;
  }

  // Smooth fitted scalp cap hugging back & crown
  addPart(headGroup, GEO.sphere, hairMat, [0, 0.08, -0.06], [0.445, 0.385, 0.425]);

  if (style === 'vegeta_flame') {
    if (profile.charId === 'allmight') {
      // All Might's towering curved golden twin V-bangs + swept crown
      addPart(headGroup, GEO.lockSpikeOut, hairMat, [-0.1, 0.22, 0.24], [0.95, 1.25, 0.95], [0.42, -0.2, 0.22]);
      addPart(headGroup, GEO.lockSpikeOut, hairMat, [0.1, 0.22, 0.24], [-0.95, 1.25, 0.95], [0.42, 0.2, -0.22]);
      addPart(headGroup, GEO.lockSweepUp, hairMat, [-0.22, 0.16, -0.04], [-0.85, 0.9, 0.85], [0, 0, 0.35]);
      addPart(headGroup, GEO.lockSweepUp, hairMat, [0.22, 0.16, -0.04], [0.85, 0.9, 0.85], [0, 0, -0.35]);
    } else {
      // Vegeta's curved rising flame mane + M-widow's peak
      addPart(headGroup, GEO.lockFlameUp, hairMat, [0, 0.12, -0.02], [1.22, 1.1, 1.12]);
      addPart(headGroup, GEO.lockSpikeOut, hairMat, [-0.15, 0.18, -0.02], [-0.95, 0.95, 0.95], [0, 0, 0.32]);
      addPart(headGroup, GEO.lockSpikeOut, hairMat, [0.15, 0.18, -0.02], [0.95, 0.95, 0.95], [0, 0, -0.32]);
      addPart(headGroup, GEO.lockBangForehead, hairMat, [0, 0.21, 0.25], [0.95, 0.85, 0.9]);
      addPart(headGroup, GEO.lockBackFlow, hairMat, [0, 0.08, -0.28], [1.1, 0.8, 1.0]);
    }
  } else if (style === 'spiky_saiyan') {
    // Goku's sculpted curved sweeping Saiyan locks (asymmetrical left/right silhouette + arched bangs)
    addPart(headGroup, GEO.lockSweepUp, hairMat, [-0.18, 0.22, -0.02], [-1.05, 1.0, 1.0], [0, 0.12, 0.18]);
    addPart(headGroup, GEO.lockSweepUp, hairMat, [-0.22, 0.08, -0.06], [-1.0, 0.95, 0.95], [0, 0.18, 0.42]);
    addPart(headGroup, GEO.lockSweepUp, secHairMat, [-0.12, 0.3, -0.04], [-0.92, 0.98, 0.92], [-0.12, 0, -0.18]);
    addPart(headGroup, GEO.lockSweepUp, hairMat, [0.18, 0.24, -0.02], [1.08, 1.02, 1.0], [0, -0.12, -0.16]);
    addPart(headGroup, GEO.lockSweepUp, hairMat, [0.22, 0.08, -0.06], [1.0, 0.96, 0.95], [0, -0.18, -0.44]);
    addPart(headGroup, GEO.lockSweepUp, secHairMat, [0.12, 0.32, -0.04], [0.94, 1.0, 0.92], [-0.12, 0, 0.18]);
    addPart(headGroup, GEO.lockSpikeOut, hairMat, [0, 0.26, -0.08], [1.0, 0.92, 1.0], [-0.22, 0, -0.12]);
    // Signature curved Goku forehead bangs
    addPart(headGroup, GEO.lockBangForehead, hairMat, [-0.16, 0.18, 0.26], [1.0, 1.15, 1.0], [0.05, -0.15, 0.24]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [0.02, 0.2, 0.27], [0.95, 1.05, 0.95], [0.08, 0, -0.08]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [0.2, 0.18, 0.25], [0.92, 1.02, 0.92], [0.05, 0.15, -0.28]);
    // Back nape locks
    addPart(headGroup, GEO.lockBackFlow, hairMat, [-0.18, 0.08, -0.3], [0.85, 0.65, 0.85], [0, 0, 0.3]);
    addPart(headGroup, GEO.lockBackFlow, hairMat, [0.18, 0.08, -0.3], [-0.85, 0.65, 0.85], [0, 0, -0.3]);
  } else if (style === 'spiky_naruto' || style === 'ichigo_spiky') {
    const spikeRing = [-0.28, -0.16, -0.04, 0.08, 0.2, 0.3];
    for (let i = 0; i < spikeRing.length; i += 1) {
      const x = spikeRing[i];
      const mat = i % 2 === 1 ? secHairMat : hairMat;
      addPart(
        headGroup,
        GEO.lockSpikeOut,
        mat,
        [x * 0.72, 0.2 + (1 - Math.abs(x) * 1.4) * 0.1, -0.06],
        [x < 0 ? -0.92 : 0.92, 0.86 + (i % 2) * 0.14, 0.92],
        [-0.18, 0, -x * 1.35]
      );
    }
    addPart(headGroup, GEO.lockBangForehead, hairMat, [-0.16, 0.18, 0.26], [0.95, 1.0, 0.95], [0.05, 0, 0.22]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [0, 0.2, 0.28], [0.95, 1.05, 0.95]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [0.16, 0.18, 0.26], [-0.95, 1.0, 0.95], [0.05, 0, -0.22]);
  } else if (style === 'luffy_bangs') {
    for (let i = -2; i <= 2; i += 1) {
      addPart(headGroup, GEO.lockBangForehead, hairMat, [i * 0.11, 0.12, 0.26], [0.85, 0.95, 0.85], [0.08, 0, -i * 0.18]);
    }
    addPart(headGroup, GEO.lockSideDrape, hairMat, [-0.36, 0.04, 0.06], [0.88, 0.72, 0.88], [0, 0, 0.16]);
    addPart(headGroup, GEO.lockSideDrape, hairMat, [0.36, 0.04, 0.06], [-0.88, 0.72, 0.88], [0, 0, -0.16]);
    addPart(headGroup, GEO.lockBackFlow, hairMat, [0, 0.02, -0.32], [1.1, 0.52, 0.9]);
  } else if (style === 'sasuke_duckbutt') {
    for (let i = -2; i <= 2; i += 1) {
      addPart(headGroup, GEO.lockSweepUp, hairMat, [i * 0.1, 0.18 - Math.abs(i) * 0.03, -0.22], [i < 0 ? -0.95 : 0.95, 0.92, 0.95], [-0.75, 0, -i * 0.35]);
    }
    addPart(headGroup, GEO.lockSideDrape, hairMat, [-0.32, 0.08, 0.12], [1.02, 1.12, 1.02], [0.12, 0, 0.06]);
    addPart(headGroup, GEO.lockSideDrape, hairMat, [0.32, 0.08, 0.12], [-1.02, 1.12, 1.02], [0.12, 0, -0.06]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [-0.04, 0.18, 0.27], [0.95, 1.08, 0.95], [0.06, 0, 0.1]);
  } else if (style === 'gojo_tall') {
    for (let i = -3; i <= 3; i += 1) {
      addPart(
        headGroup,
        GEO.lockSpikeOut,
        hairMat,
        [i * 0.075, 0.24 + (3 - Math.abs(i)) * 0.04, -0.02],
        [i < 0 ? -0.82 : 0.82, 0.98, 0.82],
        [-0.08, 0, -i * 0.28]
      );
    }
    if (profile.headgear === 'none') {
      addPart(headGroup, GEO.lockBangForehead, hairMat, [-0.14, 0.18, 0.27], [0.85, 1.05, 0.85], [0.06, 0, 0.18]);
      addPart(headGroup, GEO.lockBangForehead, hairMat, [0.06, 0.19, 0.28], [0.85, 1.1, 0.85], [0.06, 0, -0.14]);
    }
  } else if (style === 'jinwoo_monarch' || style === 'levi_undercut') {
    addPart(headGroup, GEO.lockBangForehead, hairMat, [-0.13, 0.18, 0.26], [1.05, 1.18, 1.0], [0.06, -0.12, 0.26]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [0.13, 0.18, 0.26], [-1.05, 1.18, 1.0], [0.06, 0.12, -0.26]);
    addPart(headGroup, GEO.lockSideDrape, hairMat, [-0.34, 0.06, 0.08], [0.95, 0.88, 0.95], [0.08, 0, 0.08]);
    addPart(headGroup, GEO.lockSideDrape, hairMat, [0.34, 0.06, 0.08], [-0.95, 0.88, 0.95], [0.08, 0, -0.08]);
  } else if (style === 'deku_curls') {
    const curls: Array<[number, number, number, number, number]> = [
      [0, 0.34, 0.08, 0.21, 0],
      [-0.22, 0.28, 0.12, 0.18, 1],
      [0.22, 0.28, 0.12, 0.18, 0],
      [-0.34, 0.14, 0.02, 0.17, 1],
      [0.34, 0.14, 0.02, 0.17, 0],
      [-0.16, 0.26, -0.22, 0.2, 1],
      [0.16, 0.26, -0.22, 0.2, 0],
      [0, 0.23, 0.27, 0.15, 0],
    ];
    for (const [cx, cy, cz, r, mi] of curls) {
      addPart(headGroup, GEO.sphereLow, mi === 1 ? secHairMat : hairMat, [cx, cy, cz], [r, r * 0.92, r]);
    }
    addPart(headGroup, GEO.lockBangForehead, hairMat, [-0.14, 0.17, 0.26], [0.85, 0.85, 0.85], [0, 0, 0.2]);
    addPart(headGroup, GEO.lockBangForehead, secHairMat, [0.14, 0.17, 0.26], [-0.85, 0.85, 0.85], [0, 0, -0.2]);
  } else if (style === 'tanjiro_swept') {
    for (let i = -2; i <= 2; i += 1) {
      addPart(headGroup, GEO.lockSweepUp, i % 2 === 0 ? hairMat : secHairMat, [i * 0.1, 0.2, -0.08], [i < 0 ? -0.95 : 0.95, 0.9, 0.95], [-0.32, 0, -i * 0.34]);
    }
    addPart(headGroup, GEO.lockBangForehead, hairMat, [0.14, 0.19, 0.26], [-0.9, 0.85, 0.9], [0, 0, -0.25]);
    addPart(headGroup, GEO.lockSideDrape, secHairMat, [-0.33, 0.08, 0.06], [0.9, 0.78, 0.9], [0, 0, 0.12]);
  } else if (style === 'tall_gon') {
    addPart(headGroup, GEO.lockFlameUp, hairMat, [0, 0.14, -0.02], [1.18, 1.32, 1.12]);
    addPart(headGroup, GEO.lockSpikeOut, hairMat, [-0.14, 0.2, 0.02], [-0.95, 1.05, 0.95], [0.1, 0, 0.3]);
    addPart(headGroup, GEO.lockSpikeOut, hairMat, [0.14, 0.2, 0.02], [0.95, 1.05, 0.95], [0.1, 0, -0.3]);
  } else if (style === 'madara_mane' || style === 'long_wild') {
    for (let i = -2; i <= 2; i += 1) {
      addPart(
        headGroup,
        GEO.lockBackFlow,
        i === 0 ? secHairMat : hairMat,
        [i * 0.14, 0.12, -0.28],
        [i < 0 ? -1.15 : 1.15, 1.18, 1.1],
        [0.08, 0, -i * 0.18]
      );
    }
    addPart(headGroup, GEO.lockSideDrape, secHairMat, [-0.34, 0.06, 0.1], [1.05, 1.15, 1.05], [0.1, 0, 0.08]);
    addPart(headGroup, GEO.lockSideDrape, secHairMat, [0.34, 0.06, 0.1], [-1.05, 1.15, 1.05], [0.1, 0, -0.08]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [-0.14, 0.18, 0.26], [0.95, 1.05, 0.95], [0.05, 0, 0.2]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [0.14, 0.18, 0.26], [-0.95, 1.05, 0.95], [0.05, 0, -0.2]);
  } else if (style === 'kakashi_slant' || style === 'blindfold') {
    for (let i = -2; i <= 2; i += 1) {
      addPart(headGroup, GEO.lockSweepUp, hairMat, [i * 0.09, 0.24, -0.04], [0.95, 0.96, 0.95], [-0.14, 0, -0.35 - i * 0.2]);
    }
  } else if (style === 'twintails') {
    addPart(headGroup, GEO.lockPonytail, secHairMat, [-0.36, 0.16, -0.08], [1.1, 1.05, 1.1], [0.12, 0.2, 0.36]);
    addPart(headGroup, GEO.lockPonytail, secHairMat, [0.36, 0.16, -0.08], [-1.1, 1.05, 1.1], [0.12, -0.2, -0.36]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [-0.14, 0.18, 0.26], [0.95, 1.0, 0.95], [0.06, 0, 0.18]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [0.14, 0.18, 0.26], [-0.95, 1.0, 0.95], [0.06, 0, -0.18]);
  } else if (style === 'ponytail') {
    addPart(headGroup, GEO.lockPonytail, secHairMat, [0, 0.18, -0.34], [1.18, 1.15, 1.18], [-0.12, 0, 0]);
    addPart(headGroup, GEO.lockSideDrape, hairMat, [-0.33, 0.08, 0.1], [0.92, 0.96, 0.92], [0.1, 0, 0.08]);
    addPart(headGroup, GEO.lockSideDrape, hairMat, [0.33, 0.08, 0.1], [-0.92, 0.96, 0.92], [0.1, 0, -0.08]);
  } else if (style === 'topknot') {
    addPart(headGroup, GEO.sphereLow, hairMat, [0, 0.44, -0.08], [0.15, 0.18, 0.15]);
    addPart(headGroup, GEO.lockPonytail, hairMat, [0, 0.46, -0.1], [0.78, 0.72, 0.78], [0.35, 0, 0]);
  } else if (style === 'pompadour') {
    addPart(headGroup, GEO.lockFlameUp, hairMat, [0, 0.16, 0.12], [1.12, 0.65, 1.12], [0.98, 0, 0]);
  } else if (style === 'afro') {
    addPart(headGroup, GEO.sphere, hairMat, [0, 0.2, -0.08], [0.54, 0.48, 0.52]);
  } else if (style === 'bob_cut' || style === 'bowl_cut') {
    addPart(headGroup, GEO.lockSideDrape, hairMat, [-0.36, 0.12, 0.02], [1.15, 0.95, 1.15], [0.04, 0, 0.04]);
    addPart(headGroup, GEO.lockSideDrape, hairMat, [0.36, 0.12, 0.02], [-1.15, 0.95, 1.15], [0.04, 0, -0.04]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [-0.14, 0.18, 0.26], [1.12, 0.75, 1.0]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [0.0, 0.19, 0.27], [1.12, 0.75, 1.0]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [0.14, 0.18, 0.26], [-1.12, 0.75, 1.0]);
    addPart(headGroup, GEO.lockBackFlow, hairMat, [0, 0.1, -0.32], [1.35, 0.62, 1.05]);
  } else if (style === 'sanji_swoop') {
    addPart(headGroup, GEO.lockBangForehead, hairMat, [0.12, 0.18, 0.27], [-1.25, 1.24, 1.05], [0.08, 0.12, -0.32]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [-0.15, 0.18, 0.26], [0.95, 0.92, 0.95], [0.05, 0, 0.22]);
  } else if (style === 'moss_crop') {
    addPart(headGroup, GEO.sphere, hairMat, [0, 0.16, -0.02], [0.46, 0.34, 0.44]);
    for (let i = -2; i <= 2; i += 1) {
      addPart(headGroup, GEO.lockBangForehead, hairMat, [i * 0.11, 0.18, 0.26], [0.85, 0.65, 0.85], [0.08, 0, -i * 0.16]);
    }
  } else {
    addPart(headGroup, GEO.lockBangForehead, hairMat, [-0.13, 0.18, 0.26], [0.95, 0.92, 0.95], [0.05, 0, 0.2]);
    addPart(headGroup, GEO.lockBangForehead, hairMat, [0.13, 0.18, 0.26], [-0.95, 0.92, 0.95], [0.05, 0, -0.2]);
  }

  // Denji transformed forehead chainsaw crest
  if (profile.backGear === 'chainsaw' && stageIndex > 0) {
    const steelMat = makeMat('#E2E8F0', { roughness: 0.16, metalness: 0.9 });
    const jawMat = makeMat('#DC2626', { roughness: 0.32, metalness: 0.4 });
    addPart(headGroup, GEO.pauldron, jawMat, [0, 0.14, 0.26], [1.4, 1.6, 1.4], [0.4, Math.PI / 2, 0]);
    addPart(headGroup, GEO.greatSwordBlade, steelMat, [0, 0.24, 0.62], [0.75, 0.65, 1.2], [Math.PI / 2, 0, 0]);
  }
}

function buildHeadgear3D(
  headGroup: THREE.Group,
  profile: ChibiVisualProfile
): void {
  const hg = profile.headgear;
  if (hg === 'none') return;

  if (hg === 'straw_hat') {
    const strawMat = makeMat('#FACC15', { roughness: 0.62 });
    const bandMat = makeMat('#DC2626', { roughness: 0.36 });
    addPart(headGroup, GEO.strawHat, strawMat, [0, 0.24, -0.02], [1.02, 1.0, 1.02], [-0.14, 0, 0]);
    addPart(headGroup, GEO.torus, bandMat, [0, 0.28, -0.01], [0.39, 0.39, 0.18], [Math.PI / 2 - 0.14, 0, 0]);
  } else if (hg === 'headband') {
    const bandMat = makeMat('#1E293B', { roughness: 0.56 });
    const plateMat = makeMat('#CBD5E1', { roughness: 0.18, metalness: 0.88 });
    addPart(headGroup, GEO.torus, bandMat, [0, 0.19, -0.01], [0.41, 0.41, 0.24], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.lapel, plateMat, [0, 0.19, 0.42], [1.8, 0.26, 0.85], [0, 0, Math.PI / 2]);
  } else if (hg === 'blindfold') {
    const maskMat = makeMat('#0F172A', { roughness: 0.52 });
    addPart(headGroup, GEO.collar, maskMat, [0, 0.04, 0.02], [1.95, 0.85, 1.95], [0, Math.PI, 0]);
  } else if (hg === 'chopper_hat') {
    const pinkMat = makeMat('#F472B6', { roughness: 0.58 });
    const xMat = makeMat('#F8FAFC', { roughness: 0.32 });
    addPart(headGroup, GEO.strawHat, pinkMat, [0, 0.28, 0], [0.95, 1.35, 0.95]);
    addPart(headGroup, GEO.capsule, xMat, [0, 0.44, 0.4], [0.05, 0.16, 0.04], [0, 0, 0.78]);
    addPart(headGroup, GEO.capsule, xMat, [0, 0.44, 0.4], [0.05, 0.16, 0.04], [0, 0, -0.78]);
  } else if (hg === 'spotted_hat') {
    const hatMat = makeMat('#F8FAFC', { roughness: 0.72 });
    const spotMat = makeMat('#0F172A', { roughness: 0.6 });
    addPart(headGroup, GEO.sphere, hatMat, [0, 0.26, -0.02], [0.49, 0.32, 0.49]);
    addPart(headGroup, GEO.sphereLow, spotMat, [-0.22, 0.34, 0.32], [0.08, 0.08, 0.08]);
    addPart(headGroup, GEO.sphereLow, spotMat, [0.2, 0.32, 0.34], [0.08, 0.08, 0.08]);
  } else if (hg === 'boar_mask') {
    const boarMat = makeMat('#94A3B8', { roughness: 0.66 });
    const snoutMat = makeMat('#F472B6', { roughness: 0.52 });
    const tuskMat = makeMat('#F8FAFC', { roughness: 0.26 });
    addPart(headGroup, GEO.sphere, boarMat, [0, 0.03, 0], [0.46, 0.44, 0.46]);
    addPart(headGroup, GEO.capsule, snoutMat, [0, -0.06, 0.44], [0.16, 0.12, 0.16], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.lockHornCurved, tuskMat, [-0.14, -0.08, 0.46], [0.6, 0.55, 0.6], [0.55, 0, 0.4]);
    addPart(headGroup, GEO.lockHornCurved, tuskMat, [0.14, -0.08, 0.46], [-0.6, 0.55, 0.6], [0.55, 0, -0.4]);
  } else if (hg === 'horns') {
    const hornMat = makeMat('#E2E8F0', { roughness: 0.28, metalness: 0.22 });
    addPart(headGroup, GEO.lockHornCurved, hornMat, [-0.2, 0.28, 0.1], [1.0, 1.1, 1.0], [0.2, 0, 0.36]);
    addPart(headGroup, GEO.lockHornCurved, hornMat, [0.2, 0.28, 0.1], [-1.0, 1.1, 1.0], [0.2, 0, -0.36]);
  } else if (hg === 'crown' || hg === 'tiara') {
    const goldMat = makeMat('#FACC15', { roughness: 0.2, metalness: 0.88, emissive: '#CA8A04', emissiveIntensity: 0.28 });
    addPart(headGroup, GEO.torus, goldMat, [0, 0.34, 0.04], [0.25, 0.25, 0.16], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.octa, goldMat, [0, 0.43, 0.26], [0.06, 0.12, 0.06]);
  } else if (hg === 'tobi_mask') {
    const orangeMat = makeMat('#F97316', { roughness: 0.34, clearcoat: 0.45 });
    addPart(headGroup, GEO.sphere, orangeMat, [0, 0, 0.06], [0.43, 0.41, 0.4]);
  } else if (hg === 'sunglasses' || hg === 'glasses') {
    const frameMat = makeMat(hg === 'sunglasses' ? '#0F172A' : '#CBD5E1', {
      roughness: 0.14,
      metalness: 0.85,
      clearcoat: 0.9,
    });
    addPart(headGroup, GEO.capsule, frameMat, [-0.14, 0.04, 0.41], [0.08, 0.08, 0.03], [0, 0, Math.PI / 2]);
    addPart(headGroup, GEO.capsule, frameMat, [0.14, 0.04, 0.41], [0.08, 0.08, 0.03], [0, 0, Math.PI / 2]);
    addPart(headGroup, GEO.capsule, frameMat, [0, 0.05, 0.42], [0.018, 0.1, 0.018], [0, 0, Math.PI / 2]);
  } else if (hg === 'goggles') {
    const strapMat = makeMat('#475569', { roughness: 0.5 });
    const lensMat = makeMat('#38BDF8', { roughness: 0.12, metalness: 0.65, emissive: '#0284C7', emissiveIntensity: 0.35 });
    addPart(headGroup, GEO.torus, strapMat, [0, 0.24, 0], [0.41, 0.41, 0.22], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.torus, strapMat, [-0.14, 0.25, 0.4], [0.085, 0.085, 0.12]);
    addPart(headGroup, GEO.torus, strapMat, [0.14, 0.25, 0.4], [0.085, 0.085, 0.12]);
    addPart(headGroup, GEO.sphereLow, lensMat, [-0.14, 0.25, 0.41], [0.075, 0.075, 0.04]);
    addPart(headGroup, GEO.sphereLow, lensMat, [0.14, 0.25, 0.41], [0.075, 0.075, 0.04]);
  } else if (hg === 'student_cap' || hg === 'pirate_hat' || hg === 'knight_helm') {
    const capMat = makeMat(hg === 'knight_helm' ? '#CBD5E1' : '#0F172A', {
      roughness: hg === 'knight_helm' ? 0.22 : 0.56,
      metalness: hg === 'knight_helm' ? 0.85 : 0.14,
    });
    addPart(headGroup, GEO.strawHat, capMat, [0, 0.26, 0], [0.85, 0.95, 0.85]);
  } else if (hg === 'bandana') {
    const clothMat = makeMat(profile.secondaryColor || '#F8FAFC', { roughness: 0.62 });
    const isNamekian =
      profile.charId === 'piccolo' ||
      profile.skinColor === '#4ADE80' ||
      profile.skinColor === '#FB923C';
    if (isNamekian) {
      addPart(headGroup, GEO.torus, clothMat, [0, 0.2, 0], [0.41, 0.41, 0.28], [Math.PI / 2, 0, 0]);
      addPart(headGroup, GEO.sphere, clothMat, [0, 0.3, -0.02], [0.43, 0.25, 0.43]);
      const antMat = makeMat(profile.skinColor, { roughness: 0.4 });
      addPart(headGroup, GEO.lockHornCurved, antMat, [-0.13, 0.28, 0.32], [0.65, 0.65, 0.65], [0.65, 0, 0.18]);
      addPart(headGroup, GEO.lockHornCurved, antMat, [0.13, 0.28, 0.32], [-0.65, 0.65, 0.65], [0.65, 0, -0.18]);
    } else {
      addPart(headGroup, GEO.sphere, clothMat, [0, 0.24, 0], [0.45, 0.25, 0.45]);
    }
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
      addPart(torsoGroup, GEO.katanaBlade, scabbard, [i * 0.06, 0.1, -0.3], [0.9, 1.15, 1.2], [0.22, 0, 0.65 + i * 0.18]);
      addPart(torsoGroup, GEO.capsule, hilt, [i * 0.14 - 0.26, 0.42 - i * 0.04, -0.26], [0.045, 0.18, 0.045], [0.22, 0, 0.65 + i * 0.18]);
    }
  } else if (bg === 'sword' || bg === 'dual_swords') {
    const blade = makeMat('#CBD5E1', { roughness: 0.2, metalness: 0.88 });
    const hilt = makeMat('#FACC15', { roughness: 0.25, metalness: 0.8 });
    addPart(torsoGroup, GEO.greatSwordBlade, blade, [0, 0.15, -0.32], [0.85, 0.95, 1.0], [0, 0, 0.48]);
    addPart(torsoGroup, GEO.capsule, hilt, [-0.24, 0.54, -0.32], [0.045, 0.2, 0.045], [0, 0, 0.48]);
    if (bg === 'dual_swords') {
      addPart(torsoGroup, GEO.greatSwordBlade, blade, [0, 0.15, -0.34], [0.85, 0.95, 1.0], [0, 0, -0.48]);
      addPart(torsoGroup, GEO.capsule, hilt, [0.24, 0.54, -0.34], [0.045, 0.2, 0.045], [0, 0, -0.48]);
    }
  } else if (bg === 'cape') {
    const capeMat = makeMat(profile.secondaryColor || '#DC2626', { roughness: 0.62, side: THREE.DoubleSide });
    addPart(torsoGroup, GEO.coatSkirt, capeMat, [0, 0.14, -0.14], [1.22, 2.2, 0.82], [0.18, 0, 0]);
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
    addPart(torsoGroup, GEO.wing, wingMat, [-0.14, 0.18, -0.26], [-1.05, 1.05, 1.0], [0.1, 0.32, 0.08]);
    addPart(torsoGroup, GEO.wing, wingMat, [0.14, 0.18, -0.26], [1.05, 1.05, 1.0], [0.1, -0.32, -0.08]);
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
    addPart(torsoGroup, GEO.torus, scarfMat, [0, 0.46, -0.14], [0.46, 0.36, 0.22], [0.35, 0, 0]);
  } else if (bg === 'gourd') {
    const gourdMat = makeMat('#D97706', { roughness: 0.62 });
    addPart(torsoGroup, GEO.capsule, gourdMat, [0, 0.18, -0.36], [0.24, 0.44, 0.24], [0, 0, 0.25]);
  } else if (bg === 'scroll') {
    const scrollMat = makeMat('#DC2626', { roughness: 0.52 });
    addPart(torsoGroup, GEO.capsule, scrollMat, [0, 0.1, -0.34], [0.15, 0.65, 0.15], [0, 0, Math.PI / 2]);
  } else if (bg === 'turtle_shell') {
    const shellMat = makeMat('#B45309', { roughness: 0.55 });
    addPart(torsoGroup, GEO.sphere, shellMat, [0, 0.08, -0.28], [0.42, 0.46, 0.24]);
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
    addPart(torsoGroup, GEO.greatSwordBlade, steelMat, [0, 0.55, 0.26], [0.65, 0.55, 1.0], [1.2, 0, 0]);
  } else if (bg === 'tail') {
    const tailMat = makeMat(profile.skinColor, { roughness: 0.4 });
    addPart(torsoGroup, GEO.lockTailCurved, tailMat, [0, -0.14, -0.22], [1.2, 1.2, 1.2]);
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
      roughness: 0.16,
      metalness: 0.92,
      emissive: profile.trimColor,
      emissiveIntensity: 0.18,
    });
    const guardMat = makeMat('#FACC15', { roughness: 0.22, metalness: 0.88 });
    const geo = item === 'great_sword' ? GEO.greatSwordBlade : GEO.katanaBlade;
    addPart(rightArm, GEO.torus, guardMat, [0, -0.32, 0.14], [0.06, 0.06, 0.04], [Math.PI / 2, 0, 0]);
    addPart(rightArm, geo, bladeMat, [0, -0.3, 0.52], [1, 1, 1], [Math.PI / 2, 0, 0]);
    if (item === 'dual_katana') {
      addPart(leftArm, GEO.torus, guardMat, [0, -0.32, 0.14], [0.06, 0.06, 0.04], [Math.PI / 2, 0, 0]);
      addPart(leftArm, geo, bladeMat, [0, -0.3, 0.52], [1, 1, 1], [Math.PI / 2, 0, 0]);
    }
  } else if (item === 'aura_fist' || item === 'gauntlets') {
    const fistMat = makeMat(profile.trimColor || profile.auraColor, {
      roughness: 0.22,
      transparent: true,
      opacity: 0.72,
      emissive: profile.trimColor || profile.auraColor,
      emissiveIntensity: 0.85,
    });
    addPart(rightArm, GEO.sphereLow, fistMat, [0, -0.3, 0.04], [0.15, 0.15, 0.15], undefined, false);
    if (item === 'gauntlets') {
      addPart(leftArm, GEO.sphereLow, fistMat, [0, -0.3, 0.04], [0.15, 0.15, 0.15], undefined, false);
    }
  } else if (item === 'staff' || item === 'scythe') {
    const staffMat = makeMat('#78350F', { roughness: 0.52 });
    const tipMat = makeMat(profile.trimColor || '#FACC15', {
      roughness: 0.2,
      metalness: 0.85,
      emissive: profile.trimColor || '#FACC15',
      emissiveIntensity: 0.3,
    });
    addPart(rightArm, GEO.capsule, staffMat, [0, -0.1, 0.14], [0.035, 1.05, 0.035]);
    addPart(rightArm, GEO.torus, tipMat, [0, 0.52, 0.14], [0.11, 0.11, 0.12]);
  } else if (item === 'hammer') {
    const handleMat = makeMat('#78350F', { roughness: 0.55 });
    const headMat = makeMat('#475569', { roughness: 0.35, metalness: 0.72 });
    addPart(rightArm, GEO.capsule, handleMat, [0, -0.3, 0.32], [0.035, 0.45, 0.035], [Math.PI / 2, 0, 0]);
    addPart(rightArm, GEO.capsule, headMat, [0, -0.3, 0.58], [0.13, 0.2, 0.13], [0, 0, Math.PI / 2]);
  } else if (item === 'kunai') {
    const kunaiMat = makeMat('#CBD5E1', { roughness: 0.18, metalness: 0.9 });
    addPart(rightArm, GEO.katanaBlade, kunaiMat, [0, -0.3, 0.26], [0.7, 0.35, 0.7], [Math.PI / 2, 0, 0]);
  } else if (item === 'cards') {
    const cardMat = makeMat('#EC4899', { roughness: 0.25, emissive: '#EC4899', emissiveIntensity: 0.35 });
    addPart(rightArm, GEO.lapel, cardMat, [0, -0.3, 0.16], [0.85, 0.32, 0.85], [0.2, 0.25, 0]);
  } else if (item === 'bow') {
    const bowMat = makeMat('#38BDF8', { roughness: 0.2, emissive: '#38BDF8', emissiveIntensity: 0.65 });
    addPart(leftArm, GEO.torus, bowMat, [0, -0.25, 0.16], [0.35, 0.35, 0.1], [0, Math.PI / 2, 0]);
  } else if (item === 'automail') {
    const metalMat = makeMat('#CBD5E1', { roughness: 0.22, metalness: 0.9 });
    addPart(rightArm, GEO.arm, metalMat, [0, 0, 0], [1.05, 1.05, 1.05]);
  } else if (item === 'gun_finger') {
    const kiMat = makeMat('#38BDF8', { roughness: 0.15, emissive: '#38BDF8', emissiveIntensity: 1.0 });
    addPart(rightArm, GEO.sphereLow, kiMat, [0, -0.32, 0.14], [0.09, 0.09, 0.09], undefined, false);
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

  // Compact, punchy mini-3D proportions (vivid toy-like anime presence on arena)
  const baseScale = isBoss ? 1.66 : profile.bulky ? 1.18 : 1.12;
  bodyPivot.scale.setScalar(baseScale);

  // 1. Deep dark contact grounding shadow on floor so figurines pop cleanly (y = 0.022)
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getSoftShadowTexture(),
    transparent: true,
    opacity: isBoss ? 0.96 : 0.92,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(GEO.plane, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.022;
  shadowDisc.scale.setScalar(isBoss ? 3.1 : 2.05);
  root.add(shadowDisc);

  // 2. Crisp ground aura ring framing feet (never washing out face or outfit)
  const auraColorHex = boostAnimeHex(profile.auraColor || '#38BDF8', {
    minSat: 0.96,
    minLight: 0.46,
    maxLight: 0.6,
  });
  const trimColorHex = boostAnimeHex(profile.trimColor || auraColorHex, {
    minSat: 0.96,
    minLight: 0.46,
    maxLight: 0.6,
  });
  const auraRingMat = new THREE.MeshBasicMaterial({
    map: getAuraRingTexture(),
    color: auraColorHex,
    transparent: true,
    opacity: stageIndex > 0 ? 0.95 : isPlayer || isBoss ? 0.88 : 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const auraRing = new THREE.Mesh(GEO.plane, auraRingMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.036;
  auraRing.scale.setScalar(isBoss ? 3.15 : stageIndex > 0 ? 2.18 : isPlayer ? 1.98 : 1.8);
  root.add(auraRing);

  // 3. Vivid rear-offset Ki shell & framing side/back energy spires (never blocks front features)
  const auraShellMat = new THREE.MeshBasicMaterial({
    color: auraColorHex,
    transparent: true,
    opacity: stageIndex > 0 ? Math.min(0.18, 0.09 + stageIndex * 0.02) : isPlayer || isBoss ? 0.09 : 0.05,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.BackSide,
  });
  const auraShell = new THREE.Mesh(GEO.sphereLow, auraShellMat);
  auraShell.position.set(0, 0.9, -0.2);
  auraShell.scale.set(stageIndex > 0 ? 0.96 : 0.84, stageIndex > 0 ? 1.52 : 1.36, stageIndex > 0 ? 0.9 : 0.78);
  bodyPivot.add(auraShell);

  if (stageIndex > 0 || isBoss || isPlayer) {
    const flameMat = new THREE.MeshBasicMaterial({
      color: trimColorHex,
      transparent: true,
      opacity: stageIndex > 0 ? Math.min(0.46, 0.26 + stageIndex * 0.04) : isBoss ? 0.3 : 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const spireCount = stageIndex > 0 ? Math.min(6, 3 + stageIndex) : isBoss ? 5 : 3;
    for (let i = 0; i < spireCount; i += 1) {
      const t = spireCount > 1 ? i / (spireCount - 1) : 0.5;
      const ang = Math.PI * (0.95 + t * 1.1);
      const rad = 0.68 + (i % 2) * 0.12;
      const h = (stageIndex > 0 ? 0.88 + stageIndex * 0.08 : 0.7) + (i % 2) * 0.22;
      const spire = new THREE.Mesh(GEO.auraFlame, flameMat);
      spire.position.set(Math.cos(ang) * rad, h * 0.5 + 0.06, Math.sin(ang) * rad - 0.1);
      spire.scale.set(0.9, h, 0.9);
      spire.rotation.set(0, -ang + Math.PI * 0.5, 0);
      bodyPivot.add(spire);
    }
    if (stageIndex >= 2) {
      const phaseHaloMat = makeMat(trimColorHex, {
        roughness: 0.22,
        emissive: trimColorHex,
        emissiveIntensity: 0.72,
        transparent: true,
        opacity: 0.8,
      });
      addPart(bodyPivot, GEO.torus, phaseHaloMat, [0, 1.38, -0.38], [0.54, 0.54, 0.12], [0.25, 0, 0], false);
    }
  }

  // 4. Optional Player Shield Dome
  let shieldDome: THREE.Mesh | null = null;
  if (isPlayer) {
    const shieldMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    shieldDome = new THREE.Mesh(GEO.sphereLow, shieldMat);
    shieldDome.position.y = 0.92;
    shieldDome.scale.setScalar(1.1);
    shieldDome.visible = false;
    bodyPivot.add(shieldDome);
  }

  // 5. Sculpted Stylized Mini-3D Anime Body & Head
  const proceduralGroup = new THREE.Group();
  bodyPivot.add(proceduralGroup);

  const vividPrimary = boostAnimeHex(profile.primaryColor, { minSat: 0.9, minLight: 0.34, maxLight: 0.58 });
  const vividSecondary = boostAnimeHex(profile.secondaryColor, { minSat: 0.92, minLight: 0.36, maxLight: 0.6 });

  const garmentTex = getGarmentTexture(
    profile.primaryColor,
    profile.secondaryColor,
    profile.outfitStyle,
    profile.skinColor
  );
  const faceTex = getChibiFaceTexture(profile, stageIndex);

  const headSkinMat = makeMat('#FFFFFF', {
    map: faceTex,
    roughness: 0.54,
    metalness: 0.0,
    emissive: profile.skinColor,
    emissiveIntensity: 0.1,
  });
  const skinMat = makeMat(profile.skinColor, {
    roughness: 0.54,
    metalness: 0.0,
    emissive: profile.skinColor,
    emissiveIntensity: 0.1,
  });
  const primaryMat = makeMat('#FFFFFF', {
    map: garmentTex,
    roughness: 0.48,
    metalness: 0.02,
    emissive: vividPrimary,
    emissiveIntensity: isPlayer || isBoss ? 0.16 : 0.13,
  });
  const secondaryMat = makeMat(vividSecondary, {
    roughness: 0.42,
    metalness: 0.06,
    emissive: vividSecondary,
    emissiveIntensity: 0.16,
  });
  const trimGlowMat = makeMat(trimColorHex, {
    roughness: 0.25,
    metalness: 0.18,
    emissive: trimColorHex,
    emissiveIntensity: stageIndex > 0 ? 0.48 : isPlayer || isBoss ? 0.32 : 0.24,
  });
  const bootMat = makeMat(shiftHex(vividSecondary, -24), {
    roughness: 0.45,
    metalness: 0.06,
    emissive: vividSecondary,
    emissiveIntensity: 0.09,
  });

  // Sculpted Legs + Rounded Anime Boots (pivot at hip y = 0.42)
  const legGeo = profile.bulky ? GEO.legBulky : GEO.leg;
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.135, 0.42, 0);
  addPart(leftLeg, legGeo, primaryMat, [0, 0, 0], [1, 1, 1]);
  addPart(leftLeg, GEO.boot, bootMat, [0, -0.35, 0.04], [1, 1, 1]);
  addPart(leftLeg, GEO.torus, trimGlowMat, [0, -0.27, 0.0], [0.115, 0.115, 0.09], [Math.PI / 2, 0, 0]);
  proceduralGroup.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.135, 0.42, 0);
  addPart(rightLeg, legGeo, primaryMat, [0, 0, 0], [1, 1, 1]);
  addPart(rightLeg, GEO.boot, bootMat, [0, -0.35, 0.04], [1, 1, 1]);
  addPart(rightLeg, GEO.torus, trimGlowMat, [0, -0.27, 0.0], [0.115, 0.115, 0.09], [Math.PI / 2, 0, 0]);
  proceduralGroup.add(rightLeg);

  // Sculpted Contoured Torso + Clothes Layers (y = 0.66 center)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.66, 0);
  const torsoGeo = profile.bulky ? GEO.torsoBulky : GEO.torso;
  const torsoW = profile.bulky ? 0.34 : 0.28;
  addPart(torsoGroup, torsoGeo, primaryMat, [0, 0, 0], [1, 1, 1]);
  // Waist belt / Obi sash + central buckle gem
  addPart(torsoGroup, GEO.torus, secondaryMat, [0, -0.13, 0], [torsoW * 0.92, torsoW * 0.78, 0.22], [Math.PI / 2, 0, 0]);
  addPart(torsoGroup, GEO.octa, trimGlowMat, [0, -0.13, 0.24], [0.055, 0.055, 0.03], undefined, false);
  // Sculpted neck collar ring
  addPart(torsoGroup, GEO.torus, secondaryMat, [0, 0.25, 0.01], [0.16, 0.16, 0.12], [Math.PI / 2, 0, 0]);

  if (
    profile.outfitStyle === 'saiyan_armor' ||
    profile.outfitStyle === 'saint_cloth' ||
    profile.outfitStyle === 'bio_carapace'
  ) {
    // Sculpted beveled shoulder pauldrons + chest plate contour
    addPart(torsoGroup, GEO.pauldron, secondaryMat, [-torsoW * 0.9, 0.24, 0], [1.1, 1.0, 1.0], [0, 0, 0.2]);
    addPart(torsoGroup, GEO.pauldron, secondaryMat, [torsoW * 0.9, 0.24, 0], [-1.1, 1.0, 1.0], [0, 0, -0.2]);
    addPart(torsoGroup, GEO.collar, secondaryMat, [0, 0.12, 0.02], [1.15, 1.0, 1.0]);
  } else if (
    profile.outfitStyle === 'akatsuki_cloak' ||
    profile.outfitStyle === 'captain_haori' ||
    profile.outfitStyle === 'shadow_coat' ||
    profile.outfitStyle === 'alchemist_coat' ||
    profile.outfitStyle === 'sage_robe'
  ) {
    // Flared open coat skirt + standing collar + curved front lapels
    const skirtGeo = profile.bulky ? GEO.coatSkirtBulky : GEO.coatSkirt;
    addPart(torsoGroup, skirtGeo, primaryMat, [0, -0.14, -0.02], [1, 1, 1]);
    addPart(torsoGroup, GEO.collar, primaryMat, [0, 0.25, -0.02], [1, 1, 1]);
    addPart(torsoGroup, GEO.lapel, primaryMat, [-torsoW * 0.56, 0.0, 0.2], [1, 1, 1], [0.06, 0.24, 0.06]);
    addPart(torsoGroup, GEO.lapel, primaryMat, [torsoW * 0.56, 0.0, 0.2], [-1, 1, 1], [0.06, -0.24, -0.06]);
  } else if (
    profile.outfitStyle === 'haori_checker' ||
    profile.outfitStyle === 'haori_triangle' ||
    profile.outfitStyle === 'haori_flame' ||
    profile.outfitStyle === 'haori_split' ||
    profile.outfitStyle === 'pirate_vest'
  ) {
    const skirtGeo = profile.bulky ? GEO.coatSkirtBulky : GEO.coatSkirt;
    addPart(torsoGroup, skirtGeo, primaryMat, [0, -0.12, -0.02], [0.96, 0.85, 0.96]);
    addPart(torsoGroup, GEO.lapel, primaryMat, [-torsoW * 0.58, 0.02, 0.19], [1.05, 0.95, 1.05], [0.04, 0.22, 0.06]);
    addPart(torsoGroup, GEO.lapel, primaryMat, [torsoW * 0.58, 0.02, 0.19], [-1.05, 0.95, 1.05], [0.04, -0.22, -0.06]);
  } else if (
    profile.outfitStyle === 'gi_orange' ||
    profile.outfitStyle === 'gi_purple'
  ) {
    // Flowing obi sash tails
    addPart(torsoGroup, GEO.lapel, secondaryMat, [0.1, -0.22, 0.23], [0.85, 0.55, 0.7], [-0.12, 0, -0.22]);
    addPart(torsoGroup, GEO.lapel, secondaryMat, [-0.04, -0.23, 0.23], [0.85, 0.5, 0.7], [-0.1, 0, 0.24]);
  } else if (profile.outfitStyle === 'jujutsu_uniform') {
    addPart(torsoGroup, GEO.collar, primaryMat, [0, 0.24, -0.01], [0.95, 0.9, 0.95]);
  }
  buildBackGear3D(torsoGroup, profile);
  proceduralGroup.add(torsoGroup);

  // Articulated Sculpted Arms + Sleeve Cuffs + Rounded Fists (pivot at shoulder y = 0.87)
  const shoulderX = profile.bulky ? 0.37 : 0.305;
  const armGeo = profile.bulky ? GEO.armBulky : GEO.arm;
  const leftArm = new THREE.Group();
  leftArm.position.set(-shoulderX, 0.87, 0);
  addPart(leftArm, armGeo, primaryMat, [0, 0, 0], [1, 1, 1]);
  addPart(leftArm, GEO.torus, trimGlowMat, [0, -0.23, 0], [0.095, 0.095, 0.08], [Math.PI / 2, 0, 0]);
  addPart(leftArm, GEO.fist, skinMat, [0, -0.31, 0.01], [1, 1, 1]);
  proceduralGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(shoulderX, 0.87, 0);
  addPart(rightArm, armGeo, primaryMat, [0, 0, 0], [1, 1, 1]);
  addPart(rightArm, GEO.torus, trimGlowMat, [0, -0.23, 0], [0.095, 0.095, 0.08], [Math.PI / 2, 0, 0]);
  addPart(rightArm, GEO.fist, skinMat, [0, -0.31, 0.01], [1, 1, 1]);
  buildHandItem3D(rightArm, leftArm, profile);
  proceduralGroup.add(rightArm);

  // Sculpted Mini-Chibi Head (slightly oversized cute collectible figurine ratio + bright UV anime eyes)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.31, 0);
  headGroup.scale.setScalar(1.06);
  addPart(headGroup, GEO.head, headSkinMat, [0, 0, 0], [1, 1, 1]);
  // Sculpted 3D Anime Ears
  addPart(headGroup, GEO.ear, skinMat, [-0.43, -0.03, 0.0], [1, 1, 1], [0, Math.PI / 2, 0]);
  addPart(headGroup, GEO.ear, skinMat, [0.43, -0.03, 0.0], [1, 1, 1], [0, -Math.PI / 2, 0]);
  // Cute 3D Nose Tip (extra long for Usopp)
  if (profile.facialMark === 'long_nose') {
    addPart(headGroup, GEO.lockHornCurved, skinMat, [0, -0.05, 0.42], [0.55, 0.75, 0.55], [Math.PI * 0.45, 0, 0]);
  } else {
    addPart(headGroup, GEO.sphereLow, skinMat, [0, -0.055, 0.42], [0.028, 0.022, 0.024], undefined, false);
  }

  // Facial 3D accessories (Hanafuda earrings, beards, chin visor)
  if (profile.facialMark === 'tanjiro_mark') {
    const hanaMat = makeMat('#F8FAFC', { roughness: 0.28 });
    const sunMat = makeMat('#EF4444', { roughness: 0.3, emissive: '#EF4444', emissiveIntensity: 0.4 });
    for (const side of [-1, 1]) {
      addPart(headGroup, GEO.lapel, hanaMat, [side * 0.44, -0.18, 0.02], [0.35, 0.22, 0.7], [0, Math.PI / 2, 0], false);
      addPart(headGroup, GEO.sphereLow, sunMat, [side * 0.455, -0.16, 0.02], [0.018, 0.024, 0.024], undefined, false);
    }
  } else if (profile.facialMark === 'beard_white' || profile.facialMark === 'beard_flame') {
    const beardMat = makeMat(profile.facialMark === 'beard_flame' ? '#FF7A00' : '#F8FAFC', {
      roughness: 0.5,
      emissive: profile.facialMark === 'beard_flame' ? '#FF6B00' : '#E2E8F0',
      emissiveIntensity: profile.facialMark === 'beard_flame' ? 0.55 : 0.2,
    });
    addPart(headGroup, GEO.lockBangForehead, beardMat, [0, -0.16, 0.24], [1.65, 1.0, 1.2], [0.22, 0, 0]);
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
      const gem = new THREE.Mesh(GEO.octa, gemMat);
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

  const procGroup = buildDetailedPetMesh3D(pet, { includeFlair: true });
  procGroup.position.y = 0.28;
  procGroup.scale.setScalar(1.05);
  bodyPivot.add(procGroup);

  return {
    root,
    bodyPivot,
    spriteMesh: null,
    shockwaveRing,
  };
}

export function disposeGroup3D(group: THREE.Object3D): void {
  if (typeof group.userData.markDisposed === 'function') {
    group.userData.markDisposed();
  }
  disposePetMesh3D(group);
  const sharedGeos = new Set<THREE.BufferGeometry>(Object.values(GEO));
  const sharedTex = new Set<THREE.Texture>([
    ...GARMENT_TEXTURE_CACHE.values(),
    ...FACE_TEXTURE_CACHE.values(),
    ...HAIR_TEXTURE_CACHE.values(),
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
