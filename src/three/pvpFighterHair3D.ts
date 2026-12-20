import * as THREE from 'three';
import type { ChibiHairStyle } from '../data/roomVisualCatalog';
import {
  getPvpTransformStyle,
  type PvpHairController,
  type PvpMaterialPalette,
  type PvpTransformationPreset,
} from './pvpFighterMaterials3D';
import { createSculptedLoftGeo } from './semiChibiAnime3D';

/**
 * Generates a sharp, faceted tapered anime hair lock with slight curve
 * so hair reads dramatically from low 3/4 and rear-side fighter cameras.
 */
function createHairLockGeo(
  baseRx: number,
  baseRz: number,
  length: number,
  curveZ = 0.06,
  sides = 5
): THREE.BufferGeometry {
  return createSculptedLoftGeo(
    [
      { y: -0.02, rx: baseRx * 0.88, rz: baseRz * 0.86, zOff: 0 },
      { y: length * 0.28, rx: baseRx * 1.05, rz: baseRz * 0.94, zOff: curveZ * 0.25 },
      { y: length * 0.62, rx: baseRx * 0.62, rz: baseRz * 0.56, zOff: curveZ * 0.65 },
      { y: length * 0.88, rx: baseRx * 0.22, rz: baseRz * 0.22, zOff: curveZ * 0.95 },
      { y: length, rx: 0.004, rz: 0.004, zOff: curveZ * 1.15 },
    ],
    sides
  );
}

interface LockSpec {
  pos: [number, number, number];
  rot: [number, number, number];
  rx: number;
  rz: number;
  len: number;
  curve: number;
  flex: number;
  isFront?: boolean;
  accent?: boolean;
}

function getHairLockSpecs(style: ChibiHairStyle): LockSpec[] {
  if (style === 'bald' || style === 'freezer_dome') {
    return [];
  }

  if (style === 'vegeta_flame') {
    return [
      // Tall sharp flame crest
      { pos: [0, 0.24, -0.02], rot: [-0.14, 0, 0], rx: 0.13, rz: 0.14, len: 0.44, curve: -0.1, flex: 0.45 },
      { pos: [-0.11, 0.21, -0.05], rot: [-0.18, -0.25, 0.28], rx: 0.11, rz: 0.11, len: 0.36, curve: -0.09, flex: 0.55 },
      { pos: [0.11, 0.21, -0.05], rot: [-0.18, 0.25, -0.28], rx: 0.11, rz: 0.11, len: 0.36, curve: -0.09, flex: 0.55 },
      // Side flame flares
      { pos: [-0.19, 0.14, -0.03], rot: [-0.36, -0.5, 0.62], rx: 0.095, rz: 0.088, len: 0.28, curve: -0.07, flex: 0.65, accent: true },
      { pos: [0.19, 0.14, -0.03], rot: [-0.36, 0.5, -0.62], rx: 0.095, rz: 0.088, len: 0.28, curve: -0.07, flex: 0.65, accent: true },
      // Rear swept points
      { pos: [0, 0.12, -0.19], rot: [-1.12, 0, 0], rx: 0.13, rz: 0.095, len: 0.32, curve: -0.08, flex: 0.72 },
      { pos: [-0.14, 0.08, -0.17], rot: [-1.25, -0.35, 0.42], rx: 0.1, rz: 0.08, len: 0.27, curve: -0.06, flex: 0.75 },
      { pos: [0.14, 0.08, -0.17], rot: [-1.25, 0.35, -0.42], rx: 0.1, rz: 0.08, len: 0.27, curve: -0.06, flex: 0.75 },
      // Crisp widow's peak forehead locks
      { pos: [0, 0.2, 0.17], rot: [2.42, 0, 0], rx: 0.072, rz: 0.048, len: 0.17, curve: 0.04, flex: 0.35, isFront: true, accent: true },
      { pos: [-0.11, 0.18, 0.16], rot: [2.1, -0.38, 0.3], rx: 0.064, rz: 0.044, len: 0.16, curve: 0.03, flex: 0.4, isFront: true },
      { pos: [0.11, 0.18, 0.16], rot: [2.1, 0.38, -0.3], rx: 0.064, rz: 0.044, len: 0.16, curve: 0.03, flex: 0.4, isFront: true },
    ];
  }

  if (style === 'short_crop' || style === 'moss_crop' || style === 'levi_undercut' || style === 'bowl_cut') {
    return [
      { pos: [0, 0.23, 0.0], rot: [-0.28, 0, 0], rx: 0.12, rz: 0.1, len: 0.22, curve: -0.05, flex: 0.25 },
      { pos: [-0.13, 0.19, 0.02], rot: [-0.35, -0.3, 0.5], rx: 0.1, rz: 0.08, len: 0.2, curve: -0.04, flex: 0.3 },
      { pos: [0.13, 0.19, 0.02], rot: [-0.35, 0.3, -0.5], rx: 0.1, rz: 0.08, len: 0.2, curve: -0.04, flex: 0.3 },
      { pos: [0, 0.1, -0.2], rot: [-1.45, 0, 0], rx: 0.12, rz: 0.075, len: 0.2, curve: -0.04, flex: 0.35 },
      { pos: [-0.11, 0.19, 0.17], rot: [2.42, -0.18, 0.22], rx: 0.072, rz: 0.036, len: 0.18, curve: 0.03, flex: 0.45, isFront: true, accent: true },
      { pos: [0.02, 0.2, 0.18], rot: [2.52, 0.06, -0.14], rx: 0.068, rz: 0.034, len: 0.17, curve: 0.03, flex: 0.45, isFront: true },
      { pos: [0.12, 0.18, 0.17], rot: [2.38, 0.2, -0.28], rx: 0.066, rz: 0.034, len: 0.16, curve: 0.03, flex: 0.42, isFront: true },
    ];
  }

  // Heroic multi-layered spiky Saiyan / SSJ / shōnen silhouette matching 1000175847.png
  const tallBoost =
    style === 'gohan_beast_hair' || style === 'ssj2_spiky' || style === 'tall_gon'
      ? 1.24
      : style === 'spiky_ssj' || style === 'rengoku_flame' || style === 'broly_wild'
      ? 1.12
      : 1.0;

  return [
    // Primary crown flame spikes (iconic upward-swept star silhouette)
    { pos: [0, 0.24, -0.02], rot: [-0.16, 0, 0.05], rx: 0.135, rz: 0.115, len: 0.42 * tallBoost, curve: -0.11, flex: 0.55 },
    { pos: [-0.1, 0.23, -0.04], rot: [-0.28, -0.22, 0.46], rx: 0.115, rz: 0.095, len: 0.37 * tallBoost, curve: -0.09, flex: 0.65, accent: true },
    { pos: [0.1, 0.23, -0.04], rot: [-0.28, 0.22, -0.46], rx: 0.115, rz: 0.095, len: 0.37 * tallBoost, curve: -0.09, flex: 0.65, accent: true },
    // Lower wide flare spikes (dramatic side profile)
    { pos: [-0.18, 0.16, -0.03], rot: [-0.36, -0.35, 0.92], rx: 0.11, rz: 0.088, len: 0.33 * tallBoost, curve: -0.08, flex: 0.78 },
    { pos: [0.18, 0.16, -0.03], rot: [-0.36, 0.35, -0.92], rx: 0.11, rz: 0.088, len: 0.33 * tallBoost, curve: -0.08, flex: 0.78 },
    { pos: [-0.21, 0.07, -0.08], rot: [-0.62, -0.48, 1.24], rx: 0.088, rz: 0.075, len: 0.27 * tallBoost, curve: -0.06, flex: 0.85 },
    { pos: [0.21, 0.07, -0.08], rot: [-0.62, 0.48, -1.24], rx: 0.088, rz: 0.075, len: 0.27 * tallBoost, curve: -0.06, flex: 0.85 },
    // Layered rear spikes (crucial for rear 3/4 view matching 1000175847.png!)
    { pos: [0, 0.15, -0.19], rot: [-0.95, 0, 0], rx: 0.125, rz: 0.09, len: 0.35 * tallBoost, curve: -0.09, flex: 0.88, accent: true },
    { pos: [-0.13, 0.12, -0.18], rot: [-1.05, -0.28, 0.42], rx: 0.105, rz: 0.082, len: 0.3 * tallBoost, curve: -0.07, flex: 0.9 },
    { pos: [0.13, 0.12, -0.18], rot: [-1.05, 0.28, -0.42], rx: 0.105, rz: 0.082, len: 0.3 * tallBoost, curve: -0.07, flex: 0.9 },
    { pos: [-0.08, 0.02, -0.2], rot: [-1.42, -0.18, 0.28], rx: 0.092, rz: 0.068, len: 0.26, curve: -0.06, flex: 0.92 },
    { pos: [0.08, 0.02, -0.2], rot: [-1.42, 0.18, -0.28], rx: 0.092, rz: 0.068, len: 0.26, curve: -0.06, flex: 0.92 },
    { pos: [0, -0.04, -0.19], rot: [-1.62, 0, 0], rx: 0.095, rz: 0.065, len: 0.22, curve: -0.05, flex: 0.85 },
    // Front directional bangs (clear of eyes, layered with accent highlight)
    { pos: [-0.1, 0.22, 0.18], rot: [2.28, -0.22, 0.28], rx: 0.062, rz: 0.04, len: 0.2, curve: 0.05, flex: 0.52, isFront: true, accent: true },
    { pos: [-0.02, 0.24, 0.19], rot: [2.42, 0.08, -0.16], rx: 0.058, rz: 0.036, len: 0.18, curve: 0.04, flex: 0.52, isFront: true },
    { pos: [0.09, 0.22, 0.18], rot: [2.24, 0.26, -0.32], rx: 0.064, rz: 0.04, len: 0.21, curve: 0.05, flex: 0.52, isFront: true, accent: true },
    // Temple cheek framing wisps
    { pos: [-0.21, 0.1, 0.1], rot: [2.0, -0.78, 0.22], rx: 0.048, rz: 0.034, len: 0.19, curve: 0.04, flex: 0.45, isFront: true },
    { pos: [0.21, 0.1, 0.1], rot: [2.0, 0.78, -0.22], rx: 0.048, rz: 0.034, len: 0.19, curve: 0.04, flex: 0.45, isFront: true },
  ];
}

/**
 * Builds volumetric tapered-lock anime hair with damped spring secondary motion
 * and transformation preset scaling/colors (Base, SSJ, SSJ Blue, Instinto).
 */
export function buildPvpFighterHair3D(params: {
  hairStyle: ChibiHairStyle;
  baseHairColor: string;
  secondaryHairColor?: string;
  palette: PvpMaterialPalette;
  preset: PvpTransformationPreset;
}): PvpHairController {
  const { hairStyle, baseHairColor, secondaryHairColor, palette } = params;
  let activePreset = params.preset;
  const root = new THREE.Group();
  root.name = 'pvp_anime_hair';

  const specs = getHairLockSpecs(hairStyle);
  const clusters: PvpHairController['clusters'] = [];

  if (specs.length > 0) {
    // Tightly sculpted base crown cap so no scalp gaps appear between spikes
    const capGeo = createSculptedLoftGeo(
      [
        { y: -0.02, rx: 0.23, rz: 0.21, zOff: -0.03 },
        { y: 0.09, rx: 0.272, rz: 0.246, zOff: -0.02 },
        { y: 0.2, rx: 0.248, rz: 0.224, zOff: -0.015 },
        { y: 0.278, rx: 0.145, rz: 0.14, zOff: -0.015 },
        { y: 0.302, rx: 0.02, rz: 0.02, zOff: -0.015 },
      ],
      14
    );
    const capMesh = new THREE.Mesh(capGeo, palette.hair);
    capMesh.userData.pvpOutlineScale = 1.032;
    root.add(capMesh);

    for (let i = 0; i < specs.length; i += 1) {
      const s = specs[i];
      const clusterGroup = new THREE.Group();
      clusterGroup.position.set(s.pos[0], s.pos[1], s.pos[2]);
      clusterGroup.rotation.set(s.rot[0], s.rot[1], s.rot[2]);

      const lockGeo = createHairLockGeo(s.rx, s.rz, s.len, s.curve, 5);
      const lockMesh = new THREE.Mesh(
        lockGeo,
        s.accent ? palette.hairAccent : palette.hair
      );
      lockMesh.userData.pvpOutlineScale = 1.04;
      clusterGroup.add(lockMesh);
      root.add(clusterGroup);

      clusters.push({
        group: clusterGroup,
        baseRotX: s.rot[0],
        baseRotY: s.rot[1],
        baseRotZ: s.rot[2],
        baseScaleY: 1,
        flexWeight: s.flex,
        isFront: Boolean(s.isFront),
      });
    }
  }

  const hairMaterials = [palette.hair, palette.hairAccent];
  const spring = {
    angleX: 0,
    angleZ: 0,
    velX: 0,
    velZ: 0,
    prevWorldX: 0,
    prevWorldZ: 0,
    initialized: false,
  };

  const applyPreset = (
    nextPreset: PvpTransformationPreset,
    nextBaseHex: string,
    nextSecondaryHex?: string
  ) => {
    activePreset = nextPreset;
    const style = getPvpTransformStyle(nextPreset, nextBaseHex, nextSecondaryHex);
    palette.hair.color.set(style.hairHex);
    palette.hairAccent.color.set(style.hairHighlightHex);
    const emInt =
      nextPreset === 'base' ? 0 : nextPreset === 'instinct' ? 0.14 : 0.22;
    palette.hair.emissive.set(nextPreset === 'base' ? '#000000' : style.hairHighlightHex);
    palette.hair.emissiveIntensity = emInt;
    palette.hairAccent.emissive.set(nextPreset === 'base' ? '#000000' : style.hairHighlightHex);
    palette.hairAccent.emissiveIntensity = emInt * 0.9;

    for (let i = 0; i < clusters.length; i += 1) {
      const c = clusters[i];
      c.baseScaleY = c.isFront
        ? 1 + (style.spikeScaleY - 1) * 0.35
        : style.spikeScaleY;
      c.group.scale.set(1, c.baseScaleY, 1);
    }
  };

  applyPreset(activePreset, baseHairColor, secondaryHairColor);

  const updateSecondaryMotion = (
    dt: number,
    time: number,
    worldX: number,
    worldZ: number,
    yaw: number,
    isChargingKi: boolean,
    isDashing: boolean,
    isHitStun: boolean
  ) => {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    if (!spring.initialized) {
      spring.prevWorldX = worldX;
      spring.prevWorldZ = worldZ;
      spring.initialized = true;
    }

    const vxW = (worldX - spring.prevWorldX) / safeDt;
    const vzW = (worldZ - spring.prevWorldZ) / safeDt;
    spring.prevWorldX = worldX;
    spring.prevWorldZ = worldZ;

    // Project horizontal velocity into fighter local frame (forward = sin(yaw), cos(yaw))
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    const localForwardV = vxW * sinY + vzW * cosY;
    const localRightV = vxW * cosY - vzW * sinY;

    let targetX = THREE.MathUtils.clamp(-localForwardV * 0.042, -0.24, 0.24);
    let targetZ = THREE.MathUtils.clamp(localRightV * 0.036, -0.2, 0.2);

    if (isDashing) {
      targetX -= 0.16;
    }
    if (isHitStun) {
      targetX += 0.26;
      targetZ += Math.sin(time * 38) * 0.08;
    }
    if (isChargingKi) {
      // Dramatic upward flare shimmer driven by Ki wind
      targetX += Math.sin(time * 26) * 0.045 - 0.12;
      targetZ += Math.cos(time * 22) * 0.04;
    }

    // Damped second-order spring (stiffness=95, damping=14)
    const stiffness = isChargingKi ? 135 : 95;
    const damping = isChargingKi ? 11 : 14;
    const accX = (targetX - spring.angleX) * stiffness - spring.velX * damping;
    const accZ = (targetZ - spring.angleZ) * stiffness - spring.velZ * damping;
    spring.velX += accX * safeDt;
    spring.velZ += accZ * safeDt;
    spring.angleX = THREE.MathUtils.clamp(spring.angleX + spring.velX * safeDt, -0.28, 0.34);
    spring.angleZ = THREE.MathUtils.clamp(spring.angleZ + spring.velZ * safeDt, -0.24, 0.24);

    const style = getPvpTransformStyle(activePreset, baseHairColor, secondaryHairColor);
    const chargeLift = isChargingKi ? 0.12 : 0;
    const flutter = isChargingKi ? Math.sin(time * 32) * 0.032 : Math.sin(time * 3.8) * 0.009;

    for (let i = 0; i < clusters.length; i += 1) {
      const c = clusters[i];
      const w = c.flexWeight;
      const liftSign = c.isFront ? 0.35 : 1.0;
      const rotX = c.baseRotX + spring.angleX * w + (style.spikeLift + chargeLift) * liftSign * w * 0.48 + flutter * w;
      const rotZ = c.baseRotZ + spring.angleZ * w + Math.sign(c.baseRotZ || 0) * style.spikeSpread * 0.4;
      c.group.rotation.set(rotX, c.baseRotY, rotZ);
    }
  };

  return {
    root,
    clusters,
    hairMaterials,
    spring,
    get preset() {
      return activePreset;
    },
    applyPreset,
    updateSecondaryMotion,
  };
}
