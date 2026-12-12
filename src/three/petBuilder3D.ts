import * as THREE from 'three';
import {
  getPetTacticalRole,
  PET_TACTICAL_ROLE_META,
  type MiniPetDef,
  type PetSilhouette,
} from '../data/petsCatalog';

function makeNormalizedExtrudeGeo(
  draw: (s: THREE.Shape) => void,
  bevelThickness = 0.08,
  bevelSize = 0.06
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  draw(shape);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.72,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize,
    bevelThickness,
  });
  geo.center();
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    const size = new THREE.Vector3();
    geo.boundingBox.getSize(size);
    geo.scale(
      size.x > 0 ? 1 / size.x : 1,
      size.y > 0 ? 1 / size.y : 1,
      size.z > 0 ? 1 / size.z : 1
    );
  }
  geo.computeVertexNormals();
  return geo;
}

// Shared unit geometries for all 3D pets (never disposed)
const PET_GEO = {
  sphere: new THREE.SphereGeometry(1, 22, 16),
  sphereLow: new THREE.SphereGeometry(1, 14, 10),
  capsule: new THREE.CapsuleGeometry(0.5, 0.8, 8, 14),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 18),
  cone: new THREE.ConeGeometry(1, 1, 14),
  octa: new THREE.OctahedronGeometry(1, 0),
  dodeca: new THREE.DodecahedronGeometry(1, 0),
  box: new THREE.BoxGeometry(1, 1, 1),
  torus: new THREE.TorusGeometry(1, 0.18, 10, 28),
  thinTorus: new THREE.TorusGeometry(1, 0.08, 8, 32),
  wingBlade: makeNormalizedExtrudeGeo((s) => {
    s.moveTo(-0.48, -0.25);
    s.lineTo(-0.1, 0.42);
    s.lineTo(0.48, 0.48);
    s.lineTo(0.32, 0.05);
    s.lineTo(0.42, -0.18);
    s.lineTo(0.06, -0.14);
    s.lineTo(-0.22, -0.36);
    s.closePath();
  }),
  featheredWing: makeNormalizedExtrudeGeo((s) => {
    s.moveTo(-0.46, -0.12);
    s.quadraticCurveTo(-0.1, 0.45, 0.48, 0.36);
    s.lineTo(0.34, 0.12);
    s.lineTo(0.42, -0.02);
    s.lineTo(0.24, -0.1);
    s.lineTo(0.3, -0.24);
    s.quadraticCurveTo(0.0, -0.32, -0.46, -0.12);
    s.closePath();
  }),
  leafBlade: makeNormalizedExtrudeGeo((s) => {
    s.moveTo(-0.48, 0);
    s.quadraticCurveTo(-0.12, 0.44, 0.48, 0);
    s.quadraticCurveTo(-0.12, -0.44, -0.48, 0);
    s.closePath();
  }),
  armorFin: makeNormalizedExtrudeGeo((s) => {
    s.moveTo(-0.38, -0.45);
    s.lineTo(-0.44, 0.12);
    s.lineTo(0.18, 0.48);
    s.lineTo(0.46, 0.28);
    s.lineTo(0.32, -0.45);
    s.closePath();
  }),
  visorPlate: makeNormalizedExtrudeGeo((s) => {
    s.moveTo(-0.48, -0.22);
    s.lineTo(-0.34, 0.36);
    s.lineTo(0.34, 0.36);
    s.lineTo(0.48, -0.22);
    s.lineTo(0.22, -0.4);
    s.lineTo(-0.22, -0.4);
    s.closePath();
  }),
  browStrip: makeNormalizedExtrudeGeo((s) => {
    s.moveTo(-0.48, -0.22);
    s.lineTo(-0.16, 0.34);
    s.lineTo(0.48, 0.18);
    s.lineTo(0.42, -0.28);
    s.closePath();
  }),
};

const PET_SURFACE_CACHE = new Map<string, THREE.CanvasTexture>();

function shiftColorHex(hex: string, delta: number): string {
  const clean = (hex || '#38BDF8').replace('#', '');
  if (clean.length !== 6) return '#38BDF8';
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return '#38BDF8';
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + delta));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + delta));
  const b = Math.max(0, Math.min(255, (num & 0xff) + delta));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function getPetSurfaceTexture(
  kind: 'fur' | 'scales' | 'armor' | 'shell',
  primaryHex: string,
  secondaryHex: string
): THREE.CanvasTexture {
  const key = `${kind}:${primaryHex}:${secondaryHex}`;
  const cached = PET_SURFACE_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, shiftColorHex(primaryHex, 28));
    grad.addColorStop(0.55, primaryHex);
    grad.addColorStop(1, shiftColorHex(primaryHex, -42));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    if (kind === 'fur') {
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      for (let y = 8; y < 128; y += 14) {
        for (let x = 6; x < 128; x += 16) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 4, y + 7);
          ctx.lineTo(x + 8, y);
          ctx.stroke();
        }
      }
    } else if (kind === 'scales' || kind === 'shell') {
      ctx.strokeStyle =
        kind === 'shell' ? shiftColorHex(secondaryHex, -30) : 'rgba(15,23,42,0.28)';
      ctx.lineWidth = kind === 'shell' ? 2.5 : 1.5;
      for (let row = 0; row < 6; row += 1) {
        const y = row * 22 + 12;
        const offset = (row % 2) * 14;
        for (let col = -1; col < 6; col += 1) {
          const x = col * 28 + offset;
          ctx.beginPath();
          ctx.arc(x, y, 13, 0, Math.PI, false);
          ctx.stroke();
        }
      }
    } else if (kind === 'armor') {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, 112, 112);
      ctx.strokeStyle = 'rgba(2,6,23,0.35)';
      ctx.beginPath();
      ctx.moveTo(0, 64);
      ctx.lineTo(128, 64);
      ctx.moveTo(64, 0);
      ctx.lineTo(64, 128);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  PET_SURFACE_CACHE.set(key, tex);
  return tex;
}

function makePetMat(
  color: string | number,
  opts?: {
    roughness?: number;
    metalness?: number;
    clearcoat?: number;
    clearcoatRoughness?: number;
    emissive?: string | number;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    side?: THREE.Side;
    map?: THREE.Texture;
  }
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: opts?.roughness ?? 0.36,
    metalness: opts?.metalness ?? 0.14,
    clearcoat: opts?.clearcoat ?? 0.25,
    clearcoatRoughness: opts?.clearcoatRoughness ?? 0.24,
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

function put(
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

function addCreatureEyes(
  head: THREE.Group,
  eyeColor: string,
  opts?: {
    x?: number;
    y?: number;
    z?: number;
    scale?: number;
    fierce?: boolean;
    glowing?: boolean;
  }
): void {
  const ex = opts?.x ?? 0.145;
  const ey = opts?.y ?? 0.04;
  const ez = opts?.z ?? 0.295;
  const s = opts?.scale ?? 1;
  const sclera = makePetMat(opts?.glowing ? eyeColor : '#FFFFFF', {
    roughness: 0.1,
    clearcoat: 0.9,
    emissive: opts?.glowing ? eyeColor : '#E2E8F0',
    emissiveIntensity: opts?.glowing ? 0.9 : 0.12,
  });
  const iris = makePetMat(eyeColor, {
    roughness: 0.12,
    clearcoat: 0.9,
    emissive: eyeColor,
    emissiveIntensity: opts?.glowing ? 1.15 : 0.42,
  });
  const pupil = makePetMat('#05070B', { roughness: 0.08, clearcoat: 0.9 });
  const gleam = makePetMat('#FFFFFF', {
    roughness: 0.05,
    emissive: '#FFFFFF',
    emissiveIntensity: 0.75,
  });

  for (const side of [-1, 1]) {
    put(
      head,
      PET_GEO.sphereLow,
      sclera,
      [side * ex, ey, ez],
      [0.074 * s, 0.084 * s, 0.038 * s],
      [0, side * 0.22, opts?.fierce ? side * -0.18 : 0],
      false
    );
    if (!opts?.glowing) {
      put(
        head,
        PET_GEO.sphereLow,
        iris,
        [side * (ex - 0.004 * side), ey, ez + 0.019 * s],
        [0.052 * s, 0.065 * s, 0.026 * s],
        [0, side * 0.22, 0],
        false
      );
      put(
        head,
        PET_GEO.sphereLow,
        pupil,
        [side * (ex - 0.005 * side), ey, ez + 0.029 * s],
        [0.026 * s, 0.038 * s, 0.019 * s],
        [0, side * 0.22, 0],
        false
      );
    }
    put(
      head,
      PET_GEO.sphereLow,
      gleam,
      [side * (ex - 0.018 * side), ey + 0.024 * s, ez + 0.038 * s],
      [0.018 * s, 0.018 * s, 0.013 * s],
      undefined,
      false
    );
    put(
      head,
      PET_GEO.sphereLow,
      gleam,
      [side * (ex + 0.014 * side), ey - 0.018 * s, ez + 0.036 * s],
      [0.01 * s, 0.01 * s, 0.009 * s],
      undefined,
      false
    );
    if (opts?.fierce) {
      put(
        head,
        PET_GEO.browStrip,
        makePetMat('#0F172A', { roughness: 0.36 }),
        [side * ex, ey + 0.076 * s, ez + 0.012],
        [0.118 * s, 0.028 * s, 0.028 * s],
        [0, side * 0.18, side * -0.28],
        false
      );
    }
  }
}

function addElementalFlair(
  root: THREE.Group,
  pet: MiniPetDef
): void {
  const glowColor = pet.accentColor;
  const secGlow = pet.secondaryColor || pet.accentColor;
  const auraMat = makePetMat(glowColor, {
    roughness: 0.18,
    transparent: true,
    opacity: 0.72,
    emissive: glowColor,
    emissiveIntensity: 0.95,
  });
  const gemMat = makePetMat(secGlow, {
    roughness: 0.12,
    metalness: 0.35,
    clearcoat: 1.0,
    emissive: secGlow,
    emissiveIntensity: 0.75,
  });

  // Rarity & elemental energy halo / orbiting motes
  if (
    pet.rarity === 'épico' ||
    pet.rarity === 'legendario' ||
    pet.rarity === 'mítico'
  ) {
    put(
      root,
      PET_GEO.thinTorus,
      auraMat,
      [0, 0.05, 0],
      [0.54, 0.54, 0.35],
      [Math.PI / 2, 0, 0],
      false
    );
  }

  const moteCount =
    pet.rarity === 'mítico' ? 5 : pet.rarity === 'legendario' ? 4 : 3;
  for (let i = 0; i < moteCount; i += 1) {
    const ang = (i / moteCount) * Math.PI * 2 + 0.4;
    const rad = 0.46 + (i % 2) * 0.08;
    const y = 0.18 + ((i * 0.21) % 0.48);
    const geo =
      pet.elementEffect === 'chill' || pet.elementEffect === 'shock'
        ? PET_GEO.octa
        : PET_GEO.sphereLow;
    const s = pet.elementEffect === 'burn' ? 0.055 : 0.048;
    put(
      root,
      geo,
      i % 2 === 0 ? auraMat : gemMat,
      [Math.cos(ang) * rad, y, Math.sin(ang) * rad * 0.75],
      [s, s * (pet.elementEffect === 'chill' ? 1.5 : 1), s],
      [0.4, ang, 0.3],
      false
    );
  }
}

function addTacticalRoleAccents(
  root: THREE.Group,
  pet: MiniPetDef,
  isEnemy: boolean
): void {
  const tacticalRole = getPetTacticalRole(pet);
  const roleColor = isEnemy
    ? tacticalRole === 'apoyo'
      ? '#FB7185'
      : tacticalRole === 'control'
      ? '#F97316'
      : '#EF4444'
    : PET_TACTICAL_ROLE_META[tacticalRole].color;

  const badgeMat = makePetMat(roleColor, {
    roughness: 0.2,
    metalness: 0.65,
    clearcoat: 0.9,
    emissive: roleColor,
    emissiveIntensity: isEnemy ? 0.72 : 0.45,
  });

  if (tacticalRole === 'hostigamiento') {
    // Sleek twin aero speed fins on flanks
    for (const side of [-1, 1]) {
      put(
        root,
        PET_GEO.cone,
        badgeMat,
        [side * 0.34, 0.38, -0.14],
        [0.055, 0.24, 0.1],
        [-1.05, side * 0.28, side * -0.42],
        false
      );
    }
  } else if (tacticalRole === 'apoyo') {
    // Floating sanctuary halo + crystal prism above crown
    put(
      root,
      PET_GEO.thinTorus,
      badgeMat,
      [0, 0.86, -0.05],
      [0.24, 0.24, 0.18],
      [Math.PI / 2 - 0.18, 0, 0],
      false
    );
    put(
      root,
      PET_GEO.octa,
      badgeMat,
      [0, 0.94, -0.05],
      [0.055, 0.085, 0.055],
      undefined,
      false
    );
  } else {
    // Control / pressure: twin armored shoulder crests + rune band
    for (const side of [-1, 1]) {
      put(
        root,
        PET_GEO.armorFin,
        badgeMat,
        [side * 0.3, 0.43, 0.02],
        [0.1, 0.15, 0.14],
        [0.2, 0, side * -0.35],
        false
      );
    }
    put(
      root,
      PET_GEO.thinTorus,
      badgeMat,
      [0, 0.24, 0],
      [0.39, 0.39, 0.24],
      [Math.PI / 2, 0, 0],
      false
    );
  }

  if (isEnemy) {
    // Unmistakable enemy crimson dorsal horns/crest
    const crimsonMat = makePetMat('#EF4444', {
      roughness: 0.18,
      metalness: 0.55,
      emissive: '#DC2626',
      emissiveIntensity: 0.85,
    });
    for (const side of [-1, 1]) {
      put(
        root,
        PET_GEO.cone,
        crimsonMat,
        [side * 0.16, 0.86, 0.04],
        [0.042, 0.16, 0.042],
        [-0.25, 0, side * -0.32],
        false
      );
    }
  }
}

export function buildDetailedPetMesh3D(
  pet: MiniPetDef,
  opts?: { includeFlair?: boolean; isEnemy?: boolean }
): THREE.Group {
  const root = new THREE.Group();
  const group = new THREE.Group();
  root.add(group);
  const sil: PetSilhouette =
    pet.silhouette ||
    (pet.franchise === 'Bakugan'
      ? 'baku_pyrus'
      : pet.franchise === 'Digimon'
      ? 'cyber_dino'
      : 'electric_ears');

  const accent = pet.accentColor || '#38BDF8';
  const secondary = pet.secondaryColor || '#F8FAFC';
  const darkMetal = makePetMat('#1E293B', {
    roughness: 0.26,
    metalness: 0.78,
    clearcoat: 0.55,
  });
  const whiteTrim = makePetMat('#F8FAFC', {
    roughness: 0.28,
    metalness: 0.12,
    clearcoat: 0.4,
  });
  const coreGlowMat = makePetMat(secondary, {
    roughness: 0.12,
    emissive: secondary,
    emissiveIntensity: 0.95,
    clearcoat: 1.0,
  });

  if (sil === 'aqua_shell') {
    const bodyMat = makePetMat(accent, {
      map: getPetSurfaceTexture('scales', accent, secondary),
      roughness: 0.34,
      clearcoat: 0.5,
    });
    const shellMat = makePetMat(shiftColorHex(secondary, -15), {
      map: getPetSurfaceTexture('shell', secondary, accent),
      roughness: 0.28,
      metalness: 0.18,
      clearcoat: 0.85,
    });
    const bellyMat = makePetMat('#FEF3C7', { roughness: 0.46 });

    // Torso + armored hexagonal shell
    put(group, PET_GEO.sphere, bodyMat, [0, 0.25, 0.04], [0.24, 0.22, 0.22]);
    put(group, PET_GEO.sphere, bellyMat, [0, 0.24, 0.15], [0.19, 0.18, 0.12]);
    put(group, PET_GEO.sphere, shellMat, [0, 0.27, -0.14], [0.28, 0.3, 0.2]);
    put(group, PET_GEO.torus, whiteTrim, [0, 0.27, -0.04], [0.27, 0.28, 0.22], [0, 0, 0]);
    // Feet & wave flippers
    for (const side of [-1, 1]) {
      put(group, PET_GEO.capsule, bodyMat, [side * 0.15, 0.08, 0.09], [0.08, 0.09, 0.09]);
      put(group, PET_GEO.capsule, bodyMat, [side * 0.24, 0.28, 0.06], [0.07, 0.13, 0.07], [0.3, 0, side * -0.7]);
    }
    // Curled splash tail
    put(group, PET_GEO.sphere, bodyMat, [0, 0.2, -0.34], [0.14, 0.14, 0.18], [-0.35, 0, 0]);
    put(group, PET_GEO.cone, coreGlowMat, [0, 0.34, -0.4], [0.12, 0.22, 0.12], [-0.6, 0, 0]);

    // Chibi Turtle Head
    const head = new THREE.Group();
    head.position.set(0, 0.54, 0.08);
    put(head, PET_GEO.sphere, bodyMat, [0, 0, 0], [0.26, 0.24, 0.25]);
    put(head, PET_GEO.sphereLow, bodyMat, [0, -0.05, 0.18], [0.14, 0.08, 0.12]);
    put(head, PET_GEO.cone, coreGlowMat, [0, 0.24, -0.04], [0.08, 0.18, 0.12], [-0.45, 0, 0]);
    addCreatureEyes(head, secondary, { x: 0.11, y: 0.03, z: 0.21, scale: 0.92 });
    group.add(head);
  } else if (sil === 'leaf_bud') {
    const bodyMat = makePetMat(accent, {
      map: getPetSurfaceTexture('scales', accent, secondary),
      roughness: 0.38,
      clearcoat: 0.35,
    });
    const leafMat = makePetMat(secondary, {
      roughness: 0.34,
      emissive: shiftColorHex(secondary, -45),
      emissiveIntensity: 0.28,
      clearcoat: 0.45,
    });
    // Compact quadruped stance + glowing floral bulb
    put(group, PET_GEO.capsule, bodyMat, [0, 0.22, 0], [0.25, 0.2, 0.24], [Math.PI / 2, 0, 0]);
    for (const [lx, lz] of [
      [-0.14, 0.14],
      [0.14, 0.14],
      [-0.14, -0.14],
      [0.14, -0.14],
    ]) {
      put(group, PET_GEO.capsule, bodyMat, [lx, 0.08, lz], [0.075, 0.09, 0.075]);
    }
    // Layered bulb & leaves on back
    put(group, PET_GEO.sphere, leafMat, [0, 0.38, -0.1], [0.22, 0.22, 0.22]);
    put(group, PET_GEO.cone, leafMat, [0, 0.56, -0.1], [0.15, 0.24, 0.15]);
    put(group, PET_GEO.leafBlade, leafMat, [-0.22, 0.46, -0.08], [0.24, 0.12, 0.04], [1.25, 0.25, 0.45]);
    put(group, PET_GEO.leafBlade, leafMat, [0.22, 0.46, -0.08], [0.24, 0.12, 0.04], [1.25, -0.25, -0.45]);

    const head = new THREE.Group();
    head.position.set(0, 0.36, 0.22);
    put(head, PET_GEO.sphere, bodyMat, [0, 0, 0], [0.24, 0.2, 0.22]);
    put(head, PET_GEO.cone, bodyMat, [-0.15, 0.18, -0.02], [0.06, 0.14, 0.06], [0, 0, 0.32]);
    put(head, PET_GEO.cone, bodyMat, [0.15, 0.18, -0.02], [0.06, 0.14, 0.06], [0, 0, -0.32]);
    addCreatureEyes(head, '#EF4444', { x: 0.11, y: 0.02, z: 0.18, scale: 0.9 });
    group.add(head);
  } else if (sil === 'frost_wolf' || sil === 'electric_ears') {
    const furMat = makePetMat(accent, {
      map: getPetSurfaceTexture('fur', accent, secondary),
      roughness: 0.42,
      metalness: 0.08,
      clearcoat: 0.28,
    });
    const ruffMat = makePetMat(secondary, {
      roughness: 0.36,
      emissive: pet.elementEffect === 'chill' ? '#38BDF8' : accent,
      emissiveIntensity: 0.16,
    });
    const darkTip = makePetMat('#0F172A', { roughness: 0.35 });

    // Lithe wolf/fox torso + chest fur collar
    put(group, PET_GEO.capsule, furMat, [0, 0.24, -0.02], [0.2, 0.22, 0.22], [0.65, 0, 0]);
    put(group, PET_GEO.sphere, ruffMat, [0, 0.36, 0.08], [0.24, 0.16, 0.22]);
    // Chest crystal gem
    put(group, PET_GEO.octa, coreGlowMat, [0, 0.35, 0.27], [0.06, 0.08, 0.04], undefined, false);
    // 4 sculpted legs with clawed paws
    for (const [lx, ly, lz] of [
      [-0.13, 0.09, 0.12],
      [0.13, 0.09, 0.12],
      [-0.14, 0.08, -0.14],
      [0.14, 0.08, -0.14],
    ]) {
      put(group, PET_GEO.capsule, furMat, [lx, ly, lz], [0.068, 0.11, 0.075]);
      put(group, PET_GEO.sphereLow, ruffMat, [lx, 0.035, lz + 0.03], [0.065, 0.04, 0.08]);
    }
    // Fluffy curled tail or lightning tail
    if (sil === 'electric_ears') {
      put(group, PET_GEO.armorFin, furMat, [0, 0.24, -0.26], [0.065, 0.24, 0.042], [-0.6, 0, 0.25]);
      put(group, PET_GEO.armorFin, coreGlowMat, [0.06, 0.39, -0.34], [0.095, 0.24, 0.042], [-0.35, 0, -0.35]);
    } else {
      put(group, PET_GEO.capsule, furMat, [0, 0.26, -0.26], [0.12, 0.26, 0.12], [-0.85, 0.2, 0]);
      put(group, PET_GEO.cone, ruffMat, [0.04, 0.42, -0.36], [0.13, 0.22, 0.13], [-0.4, 0, -0.2]);
    }

    // Chibi Wolf/Fox Head with snout + tall expressive ears + cheek tufts
    const head = new THREE.Group();
    head.position.set(0, 0.56, 0.1);
    put(head, PET_GEO.sphere, furMat, [0, 0, 0], [0.27, 0.24, 0.25]);
    // Snout
    put(head, PET_GEO.sphereLow, whiteTrim, [0, -0.06, 0.2], [0.12, 0.085, 0.13]);
    put(head, PET_GEO.sphereLow, darkTip, [0, -0.035, 0.3], [0.036, 0.026, 0.028], undefined, false);
    // Cheek fur tufts
    put(head, PET_GEO.cone, ruffMat, [-0.25, -0.04, 0.02], [0.08, 0.16, 0.08], [0, 0, 1.3]);
    put(head, PET_GEO.cone, ruffMat, [0.25, -0.04, 0.02], [0.08, 0.16, 0.08], [0, 0, -1.3]);
    // Tall ears with dark/glowing tips
    for (const side of [-1, 1]) {
      put(head, PET_GEO.cone, furMat, [side * 0.16, 0.26, -0.02], [0.085, 0.28, 0.07], [-0.12, 0, side * -0.38]);
      put(head, PET_GEO.cone, darkTip, [side * 0.2, 0.36, -0.03], [0.045, 0.12, 0.045], [-0.12, 0, side * -0.38]);
    }
    // Forehead gem for frost/psychic feel
    put(head, PET_GEO.octa, coreGlowMat, [0, 0.12, 0.22], [0.045, 0.06, 0.03], undefined, false);
    addCreatureEyes(head, sil === 'frost_wolf' ? '#38BDF8' : secondary, {
      x: 0.115,
      y: 0.02,
      z: 0.21,
      scale: 0.98,
      fierce: sil === 'frost_wolf',
    });
    group.add(head);
  } else if (sil === 'flame_dragon' || sil === 'cyber_dino' || sil === 'knight_crest') {
    const armored = sil === 'cyber_dino' || sil === 'knight_crest';
    const bodyMat = makePetMat(accent, {
      map: getPetSurfaceTexture(armored ? 'armor' : 'scales', accent, secondary),
      roughness: armored ? 0.26 : 0.36,
      metalness: armored ? 0.55 : 0.18,
      clearcoat: 0.65,
    });
    const trimMat = makePetMat(secondary, {
      roughness: 0.22,
      metalness: 0.72,
      clearcoat: 0.85,
      emissive: shiftColorHex(secondary, -40),
      emissiveIntensity: 0.25,
    });

    // Armored Torso + chest reactor / belly plates
    put(group, PET_GEO.capsule, bodyMat, [0, 0.28, 0], [0.22, 0.24, 0.2]);
    put(group, PET_GEO.sphere, armored ? trimMat : whiteTrim, [0, 0.27, 0.14], [0.16, 0.2, 0.1]);
    put(group, PET_GEO.octa, coreGlowMat, [0, 0.32, 0.23], [0.065, 0.075, 0.04], undefined, false);
    // Pauldrons + arms with claws
    for (const side of [-1, 1]) {
      if (armored) {
        put(group, PET_GEO.sphere, trimMat, [side * 0.25, 0.39, 0.02], [0.13, 0.11, 0.13]);
      }
      put(group, PET_GEO.capsule, bodyMat, [side * 0.23, 0.27, 0.08], [0.07, 0.13, 0.07], [0.4, 0, side * -0.45]);
      put(group, PET_GEO.capsule, bodyMat, [side * 0.13, 0.09, 0.04], [0.085, 0.11, 0.09]);
      put(group, PET_GEO.armorFin, darkMetal, [side * 0.13, 0.035, 0.085], [0.11, 0.07, 0.15]);
    }
    // Dragon/Cyber Wings & Tail
    for (const side of [-1, 1]) {
      put(group, PET_GEO.wingBlade, trimMat, [side * 0.31, 0.39, -0.18], [0.36, 0.24, 0.038], [0.22, side * -0.38, side * 0.42]);
      put(group, PET_GEO.cone, coreGlowMat, [side * 0.42, 0.5, -0.22], [0.05, 0.18, 0.04], [0.1, 0, side * -0.9]);
    }
    put(group, PET_GEO.cone, bodyMat, [0, 0.2, -0.3], [0.11, 0.36, 0.11], [-1.05, 0, 0]);
    put(group, PET_GEO.cone, coreGlowMat, [0, 0.34, -0.48], [0.08, 0.16, 0.08], [-0.4, 0, 0]);

    // Dragon / Cyber Helmet Head
    const head = new THREE.Group();
    head.position.set(0, 0.6, 0.06);
    put(head, PET_GEO.sphere, bodyMat, [0, 0, 0], [0.25, 0.23, 0.26]);
    put(head, PET_GEO.visorPlate, bodyMat, [0, -0.05, 0.2], [0.21, 0.125, 0.18]);
    // Helmet crest / twin horns
    put(head, PET_GEO.cone, trimMat, [-0.14, 0.26, -0.04], [0.065, 0.28, 0.07], [-0.35, 0, 0.35]);
    put(head, PET_GEO.cone, trimMat, [0.14, 0.26, -0.04], [0.065, 0.28, 0.07], [-0.35, 0, -0.35]);
    put(head, PET_GEO.cone, coreGlowMat, [0, 0.24, 0.06], [0.055, 0.22, 0.09], [0.25, 0, 0]);
    if (sil === 'knight_crest') {
      put(head, PET_GEO.visorPlate, trimMat, [0, 0.07, 0.22], [0.33, 0.1, 0.14], [0.12, 0, 0]);
    }
    addCreatureEyes(head, secondary, { x: 0.105, y: 0.02, z: 0.24, scale: 0.9, fierce: true });
    group.add(head);
  } else if (sil === 'angel_wing' || sil === 'shadow_wisp' || sil === 'psychic_orb') {
    const isShadow = sil === 'shadow_wisp';
    const isPsychic = sil === 'psychic_orb';
    const bodyMat = makePetMat(accent, {
      roughness: isShadow ? 0.32 : 0.24,
      metalness: isPsychic ? 0.45 : 0.18,
      clearcoat: 0.75,
      emissive: isShadow ? accent : shiftColorHex(accent, -50),
      emissiveIntensity: isShadow ? 0.45 : 0.2,
    });
    const wingMat = makePetMat(secondary, {
      roughness: 0.24,
      emissive: secondary,
      emissiveIntensity: 0.45,
      clearcoat: 0.65,
    });

    // Floating levitating body + cloak/wings
    put(group, PET_GEO.sphere, bodyMat, [0, 0.42, 0], [0.27, 0.28, 0.26]);
    put(group, PET_GEO.cone, bodyMat, [0, 0.18, 0], [0.2, 0.26, 0.2], [Math.PI, 0, 0]);

    if (sil === 'angel_wing') {
      // 4 feathered wings + golden halo
      for (const side of [-1, 1]) {
        put(group, PET_GEO.featheredWing, wingMat, [side * 0.35, 0.5, -0.14], [0.38, 0.21, 0.042], [0.15, side * -0.25, side * 0.4]);
        put(group, PET_GEO.featheredWing, whiteTrim, [side * 0.29, 0.32, -0.14], [0.28, 0.16, 0.034], [0.15, side * -0.25, side * -0.2]);
      }
      put(group, PET_GEO.thinTorus, coreGlowMat, [0, 0.82, 0], [0.22, 0.22, 0.22], [Math.PI / 2, 0, 0], false);
    } else if (isShadow) {
      // Spectral spikes + orbiting wisps
      for (let i = -2; i <= 2; i += 1) {
        put(group, PET_GEO.cone, wingMat, [i * 0.09, 0.72 - Math.abs(i) * 0.05, -0.05], [0.065, 0.22, 0.065], [-0.2, 0, -i * 0.28]);
      }
      put(group, PET_GEO.cone, bodyMat, [-0.24, 0.36, 0.06], [0.09, 0.24, 0.09], [0.3, 0, 0.9]);
      put(group, PET_GEO.cone, bodyMat, [0.24, 0.36, 0.06], [0.09, 0.24, 0.09], [0.3, 0, -0.9]);
    } else {
      // Psychic dual tilted rings + twin floating psychic ears
      put(group, PET_GEO.thinTorus, coreGlowMat, [0, 0.42, 0], [0.42, 0.42, 0.25], [0.55, 0.45, 0], false);
      put(group, PET_GEO.thinTorus, wingMat, [0, 0.42, 0], [0.42, 0.42, 0.25], [-0.55, -0.45, 0], false);
      put(group, PET_GEO.cone, wingMat, [-0.18, 0.72, 0], [0.07, 0.24, 0.07], [0, 0, 0.35]);
      put(group, PET_GEO.cone, wingMat, [0.18, 0.72, 0], [0.07, 0.24, 0.07], [0, 0, -0.35]);
    }

    const head = new THREE.Group();
    head.position.set(0, 0.46, 0.03);
    addCreatureEyes(head, isShadow ? '#EF4444' : secondary, {
      x: 0.11,
      y: 0.04,
      z: 0.24,
      scale: 1.0,
      fierce: isShadow,
      glowing: isShadow,
    });
    group.add(head);
  } else {
    // BAKUGAN 6-Attribute Sculpted Armored Sphere Beasts!
    // (baku_pyrus, baku_darkus, baku_aquos, baku_ventus, baku_subterra, baku_haos)
    const isHydra = sil === 'baku_darkus' || pet.id.includes('hydra');
    const isPyrus = sil === 'baku_pyrus';
    const isVentus = sil === 'baku_ventus';
    const isAquos = sil === 'baku_aquos';
    const isHaos = sil === 'baku_haos';

    const shellMat = makePetMat(accent, {
      map: getPetSurfaceTexture('armor', accent, secondary),
      roughness: 0.22,
      metalness: 0.62,
      clearcoat: 0.95,
      emissive: shiftColorHex(accent, -55),
      emissiveIntensity: 0.22,
    });
    const trimMat = makePetMat(secondary, {
      roughness: 0.18,
      metalness: 0.85,
      clearcoat: 1.0,
      emissive: secondary,
      emissiveIntensity: 0.32,
    });

    // Armored Bakugan Sphere Base + Mechanical Equator Hinges
    put(group, PET_GEO.sphere, shellMat, [0, 0.34, 0], [0.3, 0.29, 0.3]);
    put(group, PET_GEO.torus, darkMetal, [0, 0.34, 0], [0.31, 0.31, 0.14], [Math.PI / 2, 0, 0]);
    put(group, PET_GEO.thinTorus, trimMat, [0, 0.34, 0], [0.33, 0.33, 0.2], [0.35, 0, 0], false);

    // Glowing Attribute Core Reactor in Chest
    put(group, PET_GEO.octa, coreGlowMat, [0, 0.32, 0.28], [0.09, 0.1, 0.06], undefined, false);

    // Folded-out Bakugan Claws / Feet
    for (const side of [-1, 1]) {
      put(group, PET_GEO.armorFin, trimMat, [side * 0.26, 0.22, 0.16], [0.11, 0.15, 0.14], [0.3, 0, side * -0.4]);
      put(group, PET_GEO.cone, darkMetal, [side * 0.18, 0.08, 0.12], [0.08, 0.14, 0.1], [Math.PI / 2, 0, 0]);
    }

    // Unfolded Bakugan Wings / Fin Blades / Cannons
    for (const side of [-1, 1]) {
      if (isPyrus || isVentus || isHaos) {
        put(group, PET_GEO.wingBlade, shellMat, [side * 0.39, 0.46, -0.06], [0.38, 0.24, 0.042], [0.15, side * -0.35, side * 0.48]);
        put(group, PET_GEO.cone, trimMat, [side * 0.46, 0.62, -0.08], [0.06, 0.24, 0.05], [0.1, 0, side * -0.75]);
      } else if (isAquos) {
        put(group, PET_GEO.cone, trimMat, [side * 0.36, 0.44, -0.02], [0.12, 0.34, 0.04], [0.2, side * -0.3, side * -0.85]);
      } else {
        // Subterra / Darkus heavy shoulder armor blades
        put(group, PET_GEO.armorFin, trimMat, [side * 0.34, 0.46, 0], [0.18, 0.28, 0.14], [0.15, 0, side * -0.35]);
        put(group, PET_GEO.cone, coreGlowMat, [side * 0.38, 0.64, 0], [0.06, 0.2, 0.06], [0, 0, side * -0.3]);
      }
    }

    // Sculpted Emerging Bakugan Head(s)
    const buildDragonHead = (
      hx: number,
      hy: number,
      hz: number,
      scale: number,
      yaw = 0
    ) => {
      const h = new THREE.Group();
      h.position.set(hx, hy, hz);
      h.rotation.y = yaw;
      h.scale.setScalar(scale);
      put(h, PET_GEO.sphere, shellMat, [0, 0, 0], [0.19, 0.16, 0.22]);
      put(h, PET_GEO.visorPlate, shellMat, [0, -0.04, 0.16], [0.15, 0.095, 0.16]);
      put(h, PET_GEO.cone, trimMat, [-0.11, 0.18, -0.04], [0.05, 0.22, 0.05], [-0.45, 0, 0.35]);
      put(h, PET_GEO.cone, trimMat, [0.11, 0.18, -0.04], [0.05, 0.22, 0.05], [-0.45, 0, -0.35]);
      put(h, PET_GEO.cone, coreGlowMat, [0, 0.16, 0.08], [0.045, 0.16, 0.06], [0.35, 0, 0]);
      addCreatureEyes(h, secondary, {
        x: 0.09,
        y: 0.02,
        z: 0.18,
        scale: 0.78,
        fierce: true,
        glowing: true,
      });
      group.add(h);
    };

    if (isHydra) {
      // Triple-head Darkus Hydra emerging from sphere!
      buildDragonHead(0, 0.68, 0.08, 0.96, 0);
      buildDragonHead(-0.24, 0.56, 0.12, 0.78, 0.38);
      buildDragonHead(0.24, 0.56, 0.12, 0.78, -0.38);
    } else {
      buildDragonHead(0, 0.65, 0.1, 1.05, 0);
    }
  }

  // Additional 6 sculpted Chibi 3D silhouettes (mecha_striker, celestial_fox, aqua_serpent, geo_golem, phantom_reaper, nova_phoenix)
  if (sil === 'mecha_striker') {
    group.clear();
    const armorMat = makePetMat(accent, {
      map: getPetSurfaceTexture('armor', accent, secondary),
      roughness: 0.22,
      metalness: 0.76,
      clearcoat: 0.9,
    });
    const visorMat = makePetMat(secondary, {
      roughness: 0.14,
      metalness: 0.5,
      emissive: secondary,
      emissiveIntensity: 0.85,
    });
    put(group, PET_GEO.armorFin, armorMat, [0, 0.3, 0], [0.34, 0.3, 0.24]);
    put(group, PET_GEO.octa, coreGlowMat, [0, 0.32, 0.15], [0.08, 0.09, 0.05], undefined, false);
    for (const side of [-1, 1]) {
      put(group, PET_GEO.armorFin, visorMat, [side * 0.24, 0.41, 0], [0.15, 0.13, 0.18], [0.1, 0, side * -0.25]);
      put(group, PET_GEO.capsule, darkMetal, [side * 0.23, 0.24, 0.07], [0.065, 0.13, 0.065], [0.4, 0, side * -0.35]);
      put(group, PET_GEO.capsule, armorMat, [side * 0.13, 0.09, 0.02], [0.08, 0.11, 0.09]);
      put(group, PET_GEO.wingBlade, visorMat, [side * 0.35, 0.46, -0.18], [0.32, 0.18, 0.042], [0.22, side * -0.35, side * 0.45]);
    }
    const head = new THREE.Group();
    head.position.set(0, 0.62, 0.04);
    put(head, PET_GEO.sphere, armorMat, [0, 0, 0], [0.25, 0.22, 0.24]);
    put(head, PET_GEO.visorPlate, visorMat, [0, 0.03, 0.18], [0.27, 0.085, 0.1]);
    put(head, PET_GEO.cone, visorMat, [0, 0.25, 0.06], [0.06, 0.24, 0.09], [0.25, 0, 0]);
    for (const side of [-1, 1]) {
      put(head, PET_GEO.cone, whiteTrim, [side * 0.16, 0.22, -0.02], [0.048, 0.22, 0.05], [-0.2, 0, side * -0.45]);
    }
    addCreatureEyes(head, secondary, { x: 0.105, y: 0.02, z: 0.22, scale: 0.9, fierce: true, glowing: true });
    group.add(head);
  } else if (sil === 'celestial_fox') {
    group.clear();
    const furMat = makePetMat(accent, {
      map: getPetSurfaceTexture('fur', accent, secondary),
      roughness: 0.34,
      clearcoat: 0.4,
    });
    const silkMat = makePetMat(secondary, {
      roughness: 0.24,
      emissive: secondary,
      emissiveIntensity: 0.32,
    });
    put(group, PET_GEO.capsule, furMat, [0, 0.25, 0], [0.19, 0.23, 0.2], [0.45, 0, 0]);
    put(group, PET_GEO.sphere, silkMat, [0, 0.37, 0.08], [0.23, 0.15, 0.2]);
    for (const [lx, lz] of [
      [-0.12, 0.11],
      [0.12, 0.11],
      [-0.13, -0.12],
      [0.13, -0.12],
    ]) {
      put(group, PET_GEO.capsule, furMat, [lx, 0.09, lz], [0.062, 0.11, 0.065]);
    }
    // 3 radiant mystic fox tails fanned behind
    for (const [tx, rotZ] of [
      [0, 0],
      [-0.18, 0.45],
      [0.18, -0.45],
    ]) {
      put(group, PET_GEO.cone, furMat, [tx, 0.35, -0.28], [0.11, 0.34, 0.11], [-0.75, 0, rotZ]);
      put(group, PET_GEO.cone, coreGlowMat, [tx * 1.25, 0.47, -0.37], [0.08, 0.16, 0.08], [-0.6, 0, rotZ]);
    }
    const head = new THREE.Group();
    head.position.set(0, 0.58, 0.08);
    put(head, PET_GEO.sphere, furMat, [0, 0, 0], [0.25, 0.22, 0.24]);
    put(head, PET_GEO.sphereLow, whiteTrim, [0, -0.05, 0.19], [0.11, 0.075, 0.12]);
    put(head, PET_GEO.octa, coreGlowMat, [0, 0.12, 0.22], [0.048, 0.065, 0.032], undefined, false);
    for (const side of [-1, 1]) {
      put(head, PET_GEO.cone, furMat, [side * 0.16, 0.27, -0.02], [0.075, 0.28, 0.065], [-0.1, 0, side * -0.42]);
      put(head, PET_GEO.cone, silkMat, [side * 0.18, 0.31, 0.01], [0.045, 0.17, 0.04], [-0.1, 0, side * -0.42]);
    }
    addCreatureEyes(head, secondary, { x: 0.11, y: 0.02, z: 0.21, scale: 0.96, fierce: true });
    group.add(head);
  } else if (sil === 'aqua_serpent') {
    group.clear();
    const scaleMat = makePetMat(accent, {
      map: getPetSurfaceTexture('scales', accent, secondary),
      roughness: 0.28,
      metalness: 0.22,
      clearcoat: 0.78,
    });
    const finMat = makePetMat(secondary, {
      roughness: 0.2,
      emissive: secondary,
      emissiveIntensity: 0.45,
    });
    // Coiled chibi sea-serpent body segments
    put(group, PET_GEO.torus, scaleMat, [0, 0.14, 0], [0.25, 0.25, 0.24], [Math.PI / 2, 0, 0]);
    put(group, PET_GEO.capsule, scaleMat, [0, 0.34, 0.04], [0.16, 0.26, 0.16], [0.18, 0, 0]);
    put(group, PET_GEO.cone, finMat, [0, 0.36, -0.2], [0.08, 0.32, 0.16], [-0.8, 0, 0]);
    for (const side of [-1, 1]) {
      put(group, PET_GEO.wingBlade, finMat, [side * 0.24, 0.4, -0.04], [0.26, 0.16, 0.034], [0.1, side * -0.35, side * 0.35]);
    }
    const head = new THREE.Group();
    head.position.set(0, 0.61, 0.1);
    put(head, PET_GEO.sphere, scaleMat, [0, 0, 0], [0.22, 0.2, 0.25]);
    put(head, PET_GEO.visorPlate, scaleMat, [0, -0.05, 0.18], [0.17, 0.095, 0.16]);
    put(head, PET_GEO.cone, finMat, [0, 0.22, -0.04], [0.06, 0.24, 0.14], [-0.4, 0, 0]);
    for (const side of [-1, 1]) {
      put(head, PET_GEO.cone, finMat, [side * 0.19, 0.08, -0.04], [0.05, 0.22, 0.04], [0, 0, side * -1.05]);
    }
    addCreatureEyes(head, secondary, { x: 0.1, y: 0.03, z: 0.21, scale: 0.92, fierce: true });
    group.add(head);
  } else if (sil === 'geo_golem') {
    group.clear();
    const stoneMat = makePetMat(accent, {
      map: getPetSurfaceTexture('shell', accent, secondary),
      roughness: 0.56,
      metalness: 0.25,
      clearcoat: 0.35,
    });
    const crystalMat = makePetMat(secondary, {
      roughness: 0.16,
      metalness: 0.45,
      emissive: secondary,
      emissiveIntensity: 0.7,
    });
    put(group, PET_GEO.dodeca, stoneMat, [0, 0.32, 0], [0.3, 0.28, 0.26]);
    put(group, PET_GEO.octa, crystalMat, [0, 0.34, 0.23], [0.085, 0.1, 0.06], undefined, false);
    for (const side of [-1, 1]) {
      put(group, PET_GEO.dodeca, stoneMat, [side * 0.31, 0.36, 0.04], [0.14, 0.15, 0.14]);
      put(group, PET_GEO.octa, crystalMat, [side * 0.33, 0.51, 0.02], [0.06, 0.11, 0.06], [0, 0, side * -0.35]);
      put(group, PET_GEO.dodeca, stoneMat, [side * 0.16, 0.09, 0.04], [0.11, 0.11, 0.12]);
    }
    const head = new THREE.Group();
    head.position.set(0, 0.62, 0.06);
    put(head, PET_GEO.dodeca, stoneMat, [0, 0, 0], [0.24, 0.21, 0.23]);
    put(head, PET_GEO.octa, crystalMat, [0, 0.22, 0], [0.08, 0.14, 0.08], undefined, false);
    addCreatureEyes(head, secondary, { x: 0.11, y: 0.01, z: 0.19, scale: 0.9, fierce: true, glowing: true });
    group.add(head);
  } else if (sil === 'phantom_reaper') {
    group.clear();
    const cloakMat = makePetMat(accent, {
      roughness: 0.38,
      metalness: 0.25,
      emissive: shiftColorHex(accent, -55),
      emissiveIntensity: 0.35,
    });
    const spectralMat = makePetMat(secondary, {
      roughness: 0.18,
      emissive: secondary,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.86,
    });
    put(group, PET_GEO.cone, cloakMat, [0, 0.28, 0], [0.26, 0.44, 0.26], [0, 0, 0]);
    for (const side of [-1, 1]) {
      put(group, PET_GEO.wingBlade, spectralMat, [side * 0.33, 0.48, -0.1], [0.3, 0.16, 0.034], [0.2, side * -0.3, side * 0.5]);
      put(group, PET_GEO.cone, cloakMat, [side * 0.22, 0.3, 0.12], [0.06, 0.22, 0.06], [0.55, 0, side * -0.45]);
    }
    const head = new THREE.Group();
    head.position.set(0, 0.59, 0.05);
    put(head, PET_GEO.sphere, cloakMat, [0, 0, 0], [0.25, 0.24, 0.25]);
    put(head, PET_GEO.cone, cloakMat, [0, 0.22, -0.06], [0.18, 0.24, 0.22], [-0.35, 0, 0]);
    addCreatureEyes(head, secondary, { x: 0.105, y: 0.02, z: 0.22, scale: 0.95, fierce: true, glowing: true });
    group.add(head);
  } else if (sil === 'nova_phoenix') {
    group.clear();
    const plumeMat = makePetMat(accent, {
      map: getPetSurfaceTexture('fur', accent, secondary),
      roughness: 0.28,
      clearcoat: 0.65,
      emissive: shiftColorHex(accent, -50),
      emissiveIntensity: 0.28,
    });
    const solarMat = makePetMat(secondary, {
      roughness: 0.14,
      emissive: secondary,
      emissiveIntensity: 0.9,
      clearcoat: 0.95,
    });
    put(group, PET_GEO.capsule, plumeMat, [0, 0.28, 0.02], [0.19, 0.23, 0.19], [0.2, 0, 0]);
    put(group, PET_GEO.cone, solarMat, [0, 0.26, -0.26], [0.14, 0.36, 0.08], [-1.05, 0, 0]);
    for (const side of [-1, 1]) {
      put(group, PET_GEO.featheredWing, plumeMat, [side * 0.37, 0.45, -0.08], [0.4, 0.21, 0.04], [0.18, side * -0.28, side * 0.42]);
      put(group, PET_GEO.wingBlade, solarMat, [side * 0.44, 0.56, -0.12], [0.3, 0.13, 0.032], [0.2, side * -0.32, side * 0.62]);
      put(group, PET_GEO.capsule, solarMat, [side * 0.12, 0.09, 0.04], [0.065, 0.1, 0.075]);
    }
    const head = new THREE.Group();
    head.position.set(0, 0.59, 0.07);
    put(head, PET_GEO.sphere, plumeMat, [0, 0, 0], [0.23, 0.22, 0.23]);
    put(head, PET_GEO.cone, solarMat, [0, -0.04, 0.23], [0.055, 0.14, 0.055], [Math.PI / 2, 0, 0]);
    put(head, PET_GEO.cone, solarMat, [0, 0.25, -0.02], [0.07, 0.26, 0.08], [-0.35, 0, 0]);
    for (const side of [-1, 1]) {
      put(head, PET_GEO.cone, solarMat, [side * 0.13, 0.2, -0.03], [0.048, 0.2, 0.05], [-0.25, 0, side * -0.4]);
    }
    addCreatureEyes(head, secondary, { x: 0.1, y: 0.03, z: 0.2, scale: 0.94, fierce: true });
    group.add(head);
  }

  // Normalize shorter quadruped / turtle silhouettes so all 100 Chibi 3D pets stand proud at balanced height
  const heightNorm =
    sil === 'leaf_bud'
      ? 1.16
      : sil === 'aqua_shell'
      ? 1.09
      : sil === 'psychic_orb' || sil === 'shadow_wisp'
      ? 1.07
      : 1.02;
  group.scale.setScalar(heightNorm);

  if (opts?.includeFlair !== false) {
    addElementalFlair(root, pet);
    addTacticalRoleAccents(root, pet, Boolean(opts?.isEnemy));
  }

  return root;
}

export function disposePetMesh3D(group: THREE.Object3D): void {
  const sharedGeos = new Set<THREE.BufferGeometry>(Object.values(PET_GEO));
  const sharedTex = new Set<THREE.Texture>(PET_SURFACE_CACHE.values());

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
        mat.dispose();
      }
    }
  });
}
