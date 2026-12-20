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
 * Chunky, tapered cel-shaded chibi anime hair lock (`1000175847.png` silhouette):
 * broad root, bold curved mid-body, razor-clean tip.
 */
function createChibiHairLockGeo(
  baseRx: number,
  baseRz: number,
  length: number,
  curveZ = 0.08,
  sides = 5
): THREE.BufferGeometry {
  return createSculptedLoftGeo(
    [
      { y: -0.03, rx: baseRx * 0.92, rz: baseRz * 0.9, zOff: 0 },
      { y: length * 0.26, rx: baseRx * 1.15, rz: baseRz * 1.04, zOff: curveZ * 0.24 },
      { y: length * 0.58, rx: baseRx * 0.72, rz: baseRz * 0.62, zOff: curveZ * 0.65 },
      { y: length * 0.86, rx: baseRx * 0.26, rz: baseRz * 0.24, zOff: curveZ * 0.96 },
      { y: length, rx: 0.004, rz: 0.004, zOff: curveZ * 1.18 },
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

function getChibiHairLockSpecs(style: ChibiHairStyle): LockSpec[] {
  if (style === 'bald' || style === 'freezer_dome') return [];

  if (style === 'vegeta_flame') {
    return [
      { pos: [0, 0.22, -0.02], rot: [-0.14, 0, 0], rx: 0.16, rz: 0.16, len: 0.48, curve: -0.12, flex: 0.45 },
      { pos: [-0.12, 0.19, -0.05], rot: [-0.2, -0.24, 0.3], rx: 0.135, rz: 0.125, len: 0.4, curve: -0.1, flex: 0.55, accent: true },
      { pos: [0.12, 0.19, -0.05], rot: [-0.2, 0.24, -0.3], rx: 0.135, rz: 0.125, len: 0.4, curve: -0.1, flex: 0.55, accent: true },
      { pos: [-0.2, 0.13, -0.04], rot: [-0.36, -0.45, 0.64], rx: 0.11, rz: 0.095, len: 0.31, curve: -0.08, flex: 0.68 },
      { pos: [0.2, 0.13, -0.04], rot: [-0.36, 0.45, -0.64], rx: 0.11, rz: 0.095, len: 0.31, curve: -0.08, flex: 0.68 },
      { pos: [0, 0.1, -0.2], rot: [-1.1, 0, 0], rx: 0.15, rz: 0.11, len: 0.36, curve: -0.09, flex: 0.72 },
      { pos: [-0.15, 0.06, -0.18], rot: [-1.22, -0.35, 0.44], rx: 0.115, rz: 0.088, len: 0.3, curve: -0.07, flex: 0.76 },
      { pos: [0.15, 0.06, -0.18], rot: [-1.22, 0.35, -0.44], rx: 0.115, rz: 0.088, len: 0.3, curve: -0.07, flex: 0.76 },
      { pos: [0, 0.19, 0.18], rot: [2.42, 0, 0], rx: 0.082, rz: 0.052, len: 0.19, curve: 0.05, flex: 0.35, isFront: true, accent: true },
      { pos: [-0.12, 0.17, 0.16], rot: [2.14, -0.38, 0.32], rx: 0.072, rz: 0.048, len: 0.18, curve: 0.04, flex: 0.4, isFront: true },
      { pos: [0.12, 0.17, 0.16], rot: [2.14, 0.38, -0.32], rx: 0.072, rz: 0.048, len: 0.18, curve: 0.04, flex: 0.4, isFront: true },
    ];
  }

  if (style === 'short_crop' || style === 'moss_crop' || style === 'levi_undercut' || style === 'bowl_cut') {
    return [
      { pos: [0, 0.22, 0], rot: [-0.26, 0, 0], rx: 0.14, rz: 0.12, len: 0.26, curve: -0.06, flex: 0.28 },
      { pos: [-0.14, 0.18, 0.02], rot: [-0.34, -0.32, 0.52], rx: 0.115, rz: 0.095, len: 0.23, curve: -0.05, flex: 0.32 },
      { pos: [0.14, 0.18, 0.02], rot: [-0.34, 0.32, -0.52], rx: 0.115, rz: 0.095, len: 0.23, curve: -0.05, flex: 0.32 },
      { pos: [0, 0.1, -0.21], rot: [-1.42, 0, 0], rx: 0.135, rz: 0.085, len: 0.24, curve: -0.05, flex: 0.36 },
      { pos: [-0.12, 0.18, 0.18], rot: [2.42, -0.2, 0.24], rx: 0.078, rz: 0.04, len: 0.2, curve: 0.04, flex: 0.45, isFront: true, accent: true },
      { pos: [0.02, 0.19, 0.19], rot: [2.52, 0.06, -0.14], rx: 0.074, rz: 0.038, len: 0.19, curve: 0.04, flex: 0.45, isFront: true },
      { pos: [0.13, 0.17, 0.18], rot: [2.36, 0.2, -0.28], rx: 0.072, rz: 0.038, len: 0.18, curve: 0.04, flex: 0.42, isFront: true },
    ];
  }

  if (style === 'cloud_nika') {
    return [
      { pos: [0, 0.23, -0.04], rot: [-0.3, 0, 0], rx: 0.15, rz: 0.14, len: 0.36, curve: -0.1, flex: 0.65, accent: true },
      { pos: [-0.16, 0.18, -0.05], rot: [-0.4, -0.35, 0.72], rx: 0.135, rz: 0.12, len: 0.32, curve: -0.09, flex: 0.75 },
      { pos: [0.16, 0.18, -0.05], rot: [-0.4, 0.35, -0.72], rx: 0.135, rz: 0.12, len: 0.32, curve: -0.09, flex: 0.75 },
      { pos: [0, 0.08, -0.2], rot: [-1.2, 0, 0], rx: 0.14, rz: 0.11, len: 0.32, curve: -0.08, flex: 0.85 },
      { pos: [-0.1, 0.2, 0.18], rot: [2.32, -0.22, 0.26], rx: 0.08, rz: 0.055, len: 0.22, curve: 0.06, flex: 0.55, isFront: true },
      { pos: [0.1, 0.2, 0.18], rot: [2.32, 0.22, -0.26], rx: 0.08, rz: 0.055, len: 0.22, curve: 0.06, flex: 0.55, isFront: true },
    ];
  }

  // Iconic bold chibi-anime SSJ / Saiyan / shōnen starburst crown (`1000175847.png`!)
  const tallBoost =
    style === 'gohan_beast_hair' || style === 'ssj2_spiky' || style === 'tall_gon'
      ? 1.24
      : style === 'spiky_ssj' || style === 'rengoku_flame' || style === 'broly_wild'
      ? 1.14
      : 1.04;

  return [
    // Massive iconic top crown spikes
    { pos: [0, 0.22, -0.02], rot: [-0.18, 0, 0.04], rx: 0.158, rz: 0.135, len: 0.46 * tallBoost, curve: -0.12, flex: 0.58 },
    { pos: [-0.11, 0.21, -0.04], rot: [-0.3, -0.24, 0.48], rx: 0.135, rz: 0.115, len: 0.42 * tallBoost, curve: -0.1, flex: 0.68, accent: true },
    { pos: [0.11, 0.21, -0.04], rot: [-0.3, 0.24, -0.48], rx: 0.135, rz: 0.115, len: 0.42 * tallBoost, curve: -0.1, flex: 0.68, accent: true },
    // Wide sweeping side flares
    { pos: [-0.19, 0.14, -0.03], rot: [-0.38, -0.36, 0.94], rx: 0.128, rz: 0.102, len: 0.37 * tallBoost, curve: -0.09, flex: 0.8 },
    { pos: [0.19, 0.14, -0.03], rot: [-0.38, 0.36, -0.94], rx: 0.128, rz: 0.102, len: 0.37 * tallBoost, curve: -0.09, flex: 0.8 },
    { pos: [-0.22, 0.06, -0.08], rot: [-0.62, -0.48, 1.24], rx: 0.105, rz: 0.085, len: 0.31 * tallBoost, curve: -0.07, flex: 0.86 },
    { pos: [0.22, 0.06, -0.08], rot: [-0.62, 0.48, -1.24], rx: 0.105, rz: 0.085, len: 0.31 * tallBoost, curve: -0.07, flex: 0.86 },
    // Dramatic layered rear starburst (star of rear 3/4 view in 1000175847.png!)
    { pos: [0, 0.14, -0.2], rot: [-0.96, 0, 0], rx: 0.145, rz: 0.105, len: 0.39 * tallBoost, curve: -0.1, flex: 0.9, accent: true },
    { pos: [-0.14, 0.11, -0.19], rot: [-1.06, -0.28, 0.44], rx: 0.122, rz: 0.095, len: 0.34 * tallBoost, curve: -0.08, flex: 0.92 },
    { pos: [0.14, 0.11, -0.19], rot: [-1.06, 0.28, -0.44], rx: 0.122, rz: 0.095, len: 0.34 * tallBoost, curve: -0.08, flex: 0.92 },
    { pos: [-0.09, 0.0, -0.21], rot: [-1.42, -0.18, 0.28], rx: 0.105, rz: 0.078, len: 0.29, curve: -0.06, flex: 0.94 },
    { pos: [0.09, 0.0, -0.21], rot: [-1.42, 0.18, -0.28], rx: 0.105, rz: 0.078, len: 0.29, curve: -0.06, flex: 0.94 },
    { pos: [0, -0.05, -0.2], rot: [-1.62, 0, 0], rx: 0.108, rz: 0.075, len: 0.24, curve: -0.05, flex: 0.86 },
    // Expressive directional forehead bangs framing the brow cleanly
    { pos: [-0.11, 0.21, 0.18], rot: [2.26, -0.24, 0.28], rx: 0.074, rz: 0.048, len: 0.22, curve: 0.05, flex: 0.55, isFront: true, accent: true },
    { pos: [-0.02, 0.23, 0.195], rot: [2.42, 0.08, -0.16], rx: 0.068, rz: 0.042, len: 0.2, curve: 0.04, flex: 0.55, isFront: true },
    { pos: [0.1, 0.21, 0.18], rot: [2.22, 0.26, -0.32], rx: 0.074, rz: 0.048, len: 0.22, curve: 0.05, flex: 0.55, isFront: true, accent: true },
    // Cheek framing wisps
    { pos: [-0.22, 0.09, 0.1], rot: [2.0, -0.78, 0.22], rx: 0.056, rz: 0.038, len: 0.21, curve: 0.04, flex: 0.45, isFront: true },
    { pos: [0.22, 0.09, 0.1], rot: [2.0, 0.78, -0.22], rx: 0.056, rz: 0.038, len: 0.21, curve: 0.04, flex: 0.45, isFront: true },
  ];
}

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
  root.name = 'pvp_chibi_hair';

  const specs = getChibiHairLockSpecs(hairStyle);
  const clusters: PvpHairController['clusters'] = [];

  if (specs.length > 0) {
    const capGeo = createSculptedLoftGeo(
      [
        { y: -0.02, rx: 0.238, rz: 0.218, zOff: -0.03 },
        { y: 0.09, rx: 0.28, rz: 0.252, zOff: -0.02 },
        { y: 0.2, rx: 0.256, rz: 0.23, zOff: -0.015 },
        { y: 0.278, rx: 0.15, rz: 0.145, zOff: -0.015 },
        { y: 0.305, rx: 0.02, rz: 0.02, zOff: -0.015 },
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

      const lockGeo = createChibiHairLockGeo(s.rx, s.rz, s.len, s.curve, 5);
      const lockMesh = new THREE.Mesh(
        lockGeo,
        s.accent ? palette.hairAccent : palette.hair
      );
      lockMesh.userData.pvpOutlineScale = 1.032;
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
      nextPreset === 'base' ? 0 : nextPreset === 'instinct' ? 0.1 : 0.14;
    palette.hair.emissive.set(nextPreset === 'base' ? '#000000' : style.hairHighlightHex);
    palette.hair.emissiveIntensity = emInt;
    palette.hairAccent.emissive.set(nextPreset === 'base' ? '#000000' : style.hairHighlightHex);
    palette.hairAccent.emissiveIntensity = emInt * 0.9;

    const xzScale = nextPreset === 'base' ? 1 : 0.92;
    for (let i = 0; i < clusters.length; i += 1) {
      const c = clusters[i];
      c.baseScaleY = c.isFront
        ? 1 + (style.spikeScaleY - 1) * 0.35
        : style.spikeScaleY;
      c.group.scale.set(xzScale, c.baseScaleY, xzScale);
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

    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    const localForwardV = vxW * sinY + vzW * cosY;
    const localRightV = vxW * cosY - vzW * sinY;

    let targetX = THREE.MathUtils.clamp(-localForwardV * 0.044, -0.24, 0.24);
    let targetZ = THREE.MathUtils.clamp(localRightV * 0.036, -0.2, 0.2);

    if (isDashing) targetX -= 0.16;
    if (isHitStun) {
      targetX += 0.24;
      targetZ += Math.sin(time * 36) * 0.07;
    }
    if (isChargingKi) {
      targetX += Math.sin(time * 28) * 0.05 - 0.14;
      targetZ += Math.cos(time * 22) * 0.04;
    }

    const stiffness = isChargingKi ? 140 : 95;
    const damping = isChargingKi ? 11 : 14;
    const accX = (targetX - spring.angleX) * stiffness - spring.velX * damping;
    const accZ = (targetZ - spring.angleZ) * stiffness - spring.velZ * damping;
    spring.velX += accX * safeDt;
    spring.velZ += accZ * safeDt;
    spring.angleX = THREE.MathUtils.clamp(spring.angleX + spring.velX * safeDt, -0.28, 0.34);
    spring.angleZ = THREE.MathUtils.clamp(spring.angleZ + spring.velZ * safeDt, -0.24, 0.24);

    const style = getPvpTransformStyle(activePreset, baseHairColor, secondaryHairColor);
    const chargeLift = isChargingKi ? 0.14 : 0;
    const flutter = isChargingKi ? Math.sin(time * 34) * 0.038 : Math.sin(time * 3.8) * 0.01;

    for (let i = 0; i < clusters.length; i += 1) {
      const c = clusters[i];
      const w = c.flexWeight;
      const liftSign = c.isFront ? 0.32 : 1.0;
      const rotX =
        c.baseRotX +
        spring.angleX * w +
        (style.spikeLift + chargeLift) * liftSign * w * 0.48 +
        flutter * w;
      const rotZ =
        c.baseRotZ + spring.angleZ * w + Math.sign(c.baseRotZ || 0) * style.spikeSpread * 0.4;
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
