import * as THREE from 'three';
import { getToonRampTexture, type SemiChibiRig3D } from './semiChibiAnime3D';

export type PvpTransformationPreset = 'base' | 'ssj' | 'ssj_blue' | 'instinct';
export type PvpMouthState = 'idle' | 'charge' | 'shout' | 'hitstun';
export type PvpHandPose = 'fist' | 'palm' | 'point';

export interface PvpFighterAnchors {
  muzzleAnchor: THREE.Object3D;
  auraAnchor: THREE.Object3D;
  headAnchor: THREE.Object3D;
}

export interface PvpHairSpringState {
  angleX: number;
  angleZ: number;
  velX: number;
  velZ: number;
  prevWorldX: number;
  prevWorldZ: number;
  initialized: boolean;
}

export interface PvpFaceController {
  group: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  eyeLeftMesh: THREE.Mesh;
  eyeRightMesh: THREE.Mesh;
  mouths: Record<PvpMouthState, THREE.Object3D>;
  currentMouth: PvpMouthState;
  ownedTextures: THREE.Texture[];
  setMouth: (state: PvpMouthState) => void;
  setExpression: (
    mood: 'idle' | 'charge' | 'shout' | 'hitstun' | 'fierce',
    time: number
  ) => void;
}

export interface PvpHairController {
  root: THREE.Group;
  clusters: Array<{
    group: THREE.Group;
    baseRotX: number;
    baseRotY: number;
    baseRotZ: number;
    baseScaleY: number;
    flexWeight: number;
    isFront: boolean;
  }>;
  hairMaterials: THREE.MeshToonMaterial[];
  spring: PvpHairSpringState;
  preset: PvpTransformationPreset;
  applyPreset: (preset: PvpTransformationPreset, baseHairHex: string, secondaryHex?: string) => void;
  updateSecondaryMotion: (
    dt: number,
    time: number,
    worldX: number,
    worldZ: number,
    yaw: number,
    isChargingKi: boolean,
    isDashing: boolean,
    isHitStun: boolean
  ) => void;
}

export interface PvpHandRig3D {
  pivot: THREE.Group;
  fistGroup: THREE.Group;
  palmGroup: THREE.Group;
  pose: PvpHandPose;
  setPose: (pose: PvpHandPose) => void;
}

export interface PvpFighterRig3D extends SemiChibiRig3D {
  isPvpHeroRig: true;
  hipsPivot: THREE.Group;
  spinePivot: THREE.Group;
  chestPivot: THREE.Group;
  neckPivot: THREE.Group;
  leftShoulderPivot: THREE.Group;
  rightShoulderPivot: THREE.Group;
  leftHand: PvpHandRig3D;
  rightHand: PvpHandRig3D;
  leftFootPivot: THREE.Group;
  rightFootPivot: THREE.Group;
  beltKnotPivot: THREE.Group;
  skirtFlaps: THREE.Object3D[];
  anchors: PvpFighterAnchors;
  faceCtrl: PvpFaceController;
  hairCtrl: PvpHairController;
  transformationPreset: PvpTransformationPreset;
  hitFlashElapsed: number;
  wasHitFlashing: boolean;
  prevAuraPct: number;
  hitFlashMat: THREE.Color;
  baseRimColor: THREE.Color;
}

export interface PvpMaterialPalette {
  skin: THREE.MeshToonMaterial;
  skinDark: THREE.MeshToonMaterial;
  primary: THREE.MeshToonMaterial;
  secondary: THREE.MeshToonMaterial;
  trim: THREE.MeshToonMaterial;
  belt: THREE.MeshToonMaterial;
  boots: THREE.MeshToonMaterial;
  hair: THREE.MeshToonMaterial;
  hairAccent: THREE.MeshToonMaterial;
  outline: THREE.MeshBasicMaterial;
  allToonMaterials: THREE.MeshToonMaterial[];
  baseEmissiveColors: THREE.Color[];
  baseEmissiveIntensities: number[];
}

// Snappy, ultra-controlled impact pulse — never washes out or turns the character white
export const PVP_HIT_FLASH_DURATION = 0.072;

const _flashWarmTint = new THREE.Color('#D95B26');
const _flashCritTint = new THREE.Color('#EAB308');
const _flashGuardTint = new THREE.Color('#38BDF8');

export function resolvePvpTransformationPreset(
  charId: string,
  stageIndex: number,
  stageName = ''
): PvpTransformationPreset {
  const s = `${stageName} ${charId}`.toLowerCase();
  if (/instinto|ultra|ui\b|mui|plata|silver|ego/.test(s)) return 'instinct';
  if (/blue|azul|ssb|ssgss|god.*blue|divino/.test(s)) return 'ssj_blue';
  if (/super saiy|ssj|ss2|ss3|legendario|dorad|beast|golden/.test(s)) return 'ssj';
  if (stageIndex >= 4) return 'instinct';
  if (stageIndex === 3) return 'ssj_blue';
  if (stageIndex === 2) return 'ssj';
  return 'base';
}

export interface PvpTransformStyleSpec {
  hairHex: string;
  hairHighlightHex: string;
  rimHex: string;
  auraPrimaryHex: string;
  auraSecondaryHex: string;
  spikeLift: number;
  spikeSpread: number;
  spikeScaleY: number;
}

export function getPvpTransformStyle(
  preset: PvpTransformationPreset,
  baseHairHex: string,
  baseHairSecondaryHex?: string
): PvpTransformStyleSpec {
  if (preset === 'ssj') {
    return {
      hairHex: '#FACC15',
      hairHighlightHex: '#FEF08A',
      rimHex: '#FDE047',
      auraPrimaryHex: '#FACC15',
      auraSecondaryHex: '#FEF9C3',
      spikeLift: 0.22,
      spikeSpread: 0.14,
      spikeScaleY: 1.18,
    };
  }
  if (preset === 'ssj_blue') {
    return {
      hairHex: '#0EA5E9',
      hairHighlightHex: '#7DD3FC',
      rimHex: '#38BDF8',
      auraPrimaryHex: '#0EA5E9',
      auraSecondaryHex: '#E0F2FE',
      spikeLift: 0.26,
      spikeSpread: 0.12,
      spikeScaleY: 1.22,
    };
  }
  if (preset === 'instinct') {
    return {
      hairHex: '#CBD5E1',
      hairHighlightHex: '#F8FAFC',
      rimHex: '#E2E8F0',
      auraPrimaryHex: '#94A3B8',
      auraSecondaryHex: '#F8FAFC',
      spikeLift: 0.14,
      spikeSpread: 0.06,
      spikeScaleY: 1.1,
    };
  }
  return {
    hairHex: baseHairHex || '#161923',
    hairHighlightHex: baseHairSecondaryHex || '#334155',
    rimHex: '#94A3B8',
    auraPrimaryHex: '#38BDF8',
    auraSecondaryHex: '#E0F2FE',
    spikeLift: 0.0,
    spikeSpread: 0.0,
    spikeScaleY: 1.0,
  };
}

function darkenHex(hex: string, factor = 0.82): string {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

export function createPvpToonMaterial(
  colorHex: string,
  steps: 3 | 4 = 3,
  options?: {
    emissiveHex?: string;
    emissiveIntensity?: number;
    doubleSide?: boolean;
  }
): THREE.MeshToonMaterial {
  const gradientMap = getToonRampTexture(steps);
  const mat = new THREE.MeshToonMaterial({
    color: new THREE.Color(colorHex),
    gradientMap,
    emissive: new THREE.Color(options?.emissiveHex || '#000000'),
    emissiveIntensity: options?.emissiveIntensity ?? 0,
    side: options?.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
  mat.userData.isSharedToonGradient = true;
  return mat;
}

export function createPvpMaterialPalette(params: {
  skinColor: string;
  primaryColor: string;
  secondaryColor: string;
  trimColor: string;
  hairColor: string;
  hairSecondaryColor?: string;
  preset: PvpTransformationPreset;
}): PvpMaterialPalette {
  const transformStyle = getPvpTransformStyle(
    params.preset,
    params.hairColor,
    params.hairSecondaryColor
  );

  // Vibrant anime cel-shading saturation matching 1000175847.png
  const skin = createPvpToonMaterial(params.skinColor || '#F5C6A0', 3);
  const skinDark = createPvpToonMaterial(darkenHex(params.skinColor || '#F5C6A0', 0.85), 3);
  const primary = createPvpToonMaterial(params.primaryColor || '#F97316', 4);
  const secondary = createPvpToonMaterial(params.secondaryColor || '#1D4ED8', 3);
  const trim = createPvpToonMaterial(params.trimColor || '#FACC15', 3);
  const belt = createPvpToonMaterial(darkenHex(params.secondaryColor || '#1E3A8A', 0.72), 3);
  const boots = createPvpToonMaterial(darkenHex(params.secondaryColor || '#1E293B', 0.58), 3);
  const hair = createPvpToonMaterial(
    transformStyle.hairHex,
    3,
    params.preset !== 'base'
      ? {
          emissiveHex: transformStyle.hairHighlightHex,
          emissiveIntensity: params.preset === 'instinct' ? 0.1 : 0.14,
        }
      : undefined
  );
  const hairAccent = createPvpToonMaterial(
    transformStyle.hairHighlightHex,
    3,
    params.preset !== 'base'
      ? {
          emissiveHex: transformStyle.hairHighlightHex,
          emissiveIntensity: 0.14,
        }
      : undefined
  );

  // Crisp clean anime ink contour
  const outline = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#090C14'),
    side: THREE.BackSide,
  });

  const allToonMaterials = [
    skin,
    skinDark,
    primary,
    secondary,
    trim,
    belt,
    boots,
    hair,
    hairAccent,
  ];

  const baseEmissiveColors = allToonMaterials.map((m) => m.emissive.clone());
  const baseEmissiveIntensities = allToonMaterials.map((m) => m.emissiveIntensity);

  return {
    skin,
    skinDark,
    primary,
    secondary,
    trim,
    belt,
    boots,
    hair,
    hairAccent,
    outline,
    allToonMaterials,
    baseEmissiveColors,
    baseEmissiveIntensities,
  };
}

/**
 * Adds selective BackSide ink contours strictly on main silhouette meshes.
 * Skips eyes, brows, mouths, facial marks, tiny fingers, and translucent aura shells.
 */
export function applyPvpSelectiveOutline(
  root: THREE.Object3D,
  outlineMat: THREE.MeshBasicMaterial,
  scaleFactor = 1.036,
  excludeSet?: Set<THREE.Object3D>
): number {
  const targets: THREE.Mesh[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    if (excludeSet && excludeSet.has(mesh)) return;
    if (mesh.userData.isAnimeFaceDetail) return;
    if (mesh.userData.isPvpInkOutline) return;
    if (mesh.userData.skipPvpOutline) return;
    const mat = mesh.material as THREE.Material;
    if (!mat || mat.transparent) return;
    if ((mat as THREE.MeshToonMaterial).isMeshToonMaterial) {
      targets.push(mesh);
    }
  });

  for (let i = 0; i < targets.length; i += 1) {
    const src = targets[i];
    const customScale =
      typeof src.userData.pvpOutlineScale === 'number'
        ? src.userData.pvpOutlineScale
        : scaleFactor;
    const hull = new THREE.Mesh(src.geometry, outlineMat);
    hull.scale.setScalar(customScale);
    hull.castShadow = false;
    hull.receiveShadow = false;
    hull.userData.isPvpInkOutline = true;
    src.add(hull);
  }
  return targets.length;
}

/**
 * Controlled micro-emissive pulse (~72ms max, <= 0.22 intensity) — ZERO white blowout!
 */
export function updatePvpFighterEmissiveFlash(
  rig: PvpFighterRig3D,
  dt: number,
  params: {
    hitFlashTimer: number;
    guardFlashTimer: number;
    isChargingKi: boolean;
    transformTimer: number;
    transformColor?: string;
    isCrit?: boolean;
  }
): void {
  const isNowHit = params.hitFlashTimer > 0.01;
  if (isNowHit && !rig.wasHitFlashing) {
    rig.hitFlashElapsed = 0;
  }
  rig.wasHitFlashing = isNowHit;

  if (isNowHit) {
    rig.hitFlashElapsed = Math.min(PVP_HIT_FLASH_DURATION + 0.1, rig.hitFlashElapsed + dt);
  }

  const mats = rig.materialsToFlash;
  const hitPulse =
    isNowHit && rig.hitFlashElapsed < PVP_HIT_FLASH_DURATION
      ? Math.sin((1 - rig.hitFlashElapsed / PVP_HIT_FLASH_DURATION) * Math.PI * 0.5)
      : 0;

  if (hitPulse > 0.001) {
    rig.hitFlashMat.copy(params.isCrit ? _flashCritTint : _flashWarmTint);
    const strength = hitPulse * 0.22; // Crisp tinted hit pulse; NEVER whites out the model!
    for (let i = 0; i < mats.length; i += 1) {
      mats[i].emissive.copy(rig.hitFlashMat);
      mats[i].emissiveIntensity = rig.baseEmissiveIntensities[i] + strength;
    }
    return;
  }

  if (params.transformTimer > 0.05) {
    rig.hitFlashMat.set(params.transformColor || '#FACC15');
    const glow = Math.min(0.24, params.transformTimer * 0.2);
    for (let i = 0; i < mats.length; i += 1) {
      mats[i].emissive.copy(rig.hitFlashMat);
      mats[i].emissiveIntensity = rig.baseEmissiveIntensities[i] + glow;
    }
    return;
  }

  if (params.guardFlashTimer > 0.02) {
    const g = Math.min(0.2, params.guardFlashTimer * 0.6);
    for (let i = 0; i < mats.length; i += 1) {
      mats[i].emissive.copy(_flashGuardTint);
      mats[i].emissiveIntensity = rig.baseEmissiveIntensities[i] + g;
    }
    return;
  }

  if (params.isChargingKi) {
    const chargeGlow = 0.07 + 0.03 * Math.sin(performance.now() * 0.02);
    for (let i = 0; i < mats.length; i += 1) {
      mats[i].emissive.copy(rig.baseRimColor);
      mats[i].emissiveIntensity = rig.baseEmissiveIntensities[i] + chargeGlow;
    }
    return;
  }

  for (let i = 0; i < mats.length; i += 1) {
    mats[i].emissive.copy(rig.baseEmissiveColors[i]);
    mats[i].emissiveIntensity = rig.baseEmissiveIntensities[i];
  }
}

export function disposePvpFighterRig3D(rig: PvpFighterRig3D): void {
  const seenGeos = new Set<THREE.BufferGeometry>();
  const seenMats = new Set<THREE.Material>();
  const ownedTexSet = new Set<THREE.Texture>(rig.faceCtrl.ownedTextures);

  rig.root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !seenGeos.has(mesh.geometry)) {
      seenGeos.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material)
      ? mesh.material
      : mesh.material
      ? [mesh.material]
      : [];
    for (const mat of mats) {
      if (!seenMats.has(mat)) {
        seenMats.add(mat);
        const m = mat as THREE.MeshToonMaterial;
        if (m.map && ownedTexSet.has(m.map)) {
          m.map.dispose();
        }
        mat.dispose();
      }
    }
  });
}
