import * as THREE from 'three';
import type { ChibiVisualProfile } from '../data/roomVisualCatalog';
import type { AnimeAccessoryDef } from '../types/animefit';
import {
  applyPvpSelectiveOutline,
  createPvpMaterialPalette,
  getPvpTransformStyle,
  resolvePvpTransformationPreset,
  updatePvpFighterEmissiveFlash,
  type PvpFighterRig3D,
  type PvpHandPose,
  type PvpHandRig3D,
  type PvpMaterialPalette,
} from './pvpFighterMaterials3D';
import { buildPvpFighterFace3D } from './pvpFighterFace3D';
import { buildPvpFighterHair3D } from './pvpFighterHair3D';
import {
  createSculptedAnimeHeadGeo,
  createSculptedBladeGeo,
  createSculptedDiscPlateGeo,
  createSculptedLoftGeo,
  createSculptedOrbGeo,
  createSculptedRingGeo,
  createSculptedSlabGeo,
  getRadialGlowDataTexture,
  getSoftShadowDataTexture,
  type SemiChibiAnimParams,
} from './semiChibiAnime3D';

function buildBackKanjiPatchTexture(accentHex = '#1D4ED8'): THREE.DataTexture {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const bg = new THREE.Color('#F8FAFC');
  const ink = new THREE.Color('#090B12');
  const accent = new THREE.Color(accentHex);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = (x / (size - 1)) * 2 - 1;
      const ny = (y / (size - 1)) * 2 - 1;
      const d = Math.hypot(nx, ny);
      const idx = (y * size + x) * 4;
      if (d > 0.96) {
        data[idx + 3] = 0;
        continue;
      }
      const isBorder = d > 0.83;
      const h1 = ny > 0.28 && ny < 0.44 && Math.abs(nx) < 0.48;
      const h2 = ny > -0.02 && ny < 0.14 && Math.abs(nx) < 0.36;
      const h3 = ny > -0.44 && ny < -0.28 && Math.abs(nx) < 0.45;
      const v1 = Math.abs(nx) < 0.1 && ny > -0.42 && ny < 0.48;
      const box =
        (Math.abs(Math.abs(nx) - 0.33) < 0.08 && ny > -0.4 && ny < -0.04) ||
        (ny > -0.44 && ny < -0.3 && Math.abs(nx) < 0.38);

      const col = isBorder || h1 || h2 || h3 || v1 || box ? ink : d > 0.77 ? accent : bg;
      data[idx] = Math.round(col.r * 255);
      data[idx + 1] = Math.round(col.g * 255);
      data[idx + 2] = Math.round(col.b * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function buildChibiHand(
  side: -1 | 1,
  skinMat: THREE.MeshToonMaterial,
  wristMat: THREE.MeshToonMaterial,
  isGloved: boolean
): PvpHandRig3D {
  const pivot = new THREE.Group();
  pivot.name = side < 0 ? 'left_hand_pivot' : 'right_hand_pivot';
  const mat = isGloved ? wristMat : skinMat;

  // Compact chunky chibi fist
  const fistGroup = new THREE.Group();
  const fistCore = new THREE.Mesh(
    createSculptedSlabGeo(0.125, 0.112, 0.118, 0.026, 0.036),
    mat
  );
  fistCore.position.set(0, -0.046, 0.008);
  const thumb = new THREE.Mesh(
    createSculptedSlabGeo(0.058, 0.046, 0.044, 0.012, 0.016),
    mat
  );
  thumb.position.set(-side * 0.036, -0.056, 0.054);
  thumb.rotation.z = side * 0.25;
  fistGroup.add(fistCore, thumb);
  pivot.add(fistGroup);

  // Open thrusting palm (Kamehameha / Orbe)
  const palmGroup = new THREE.Group();
  const palmCore = new THREE.Mesh(
    createSculptedSlabGeo(0.128, 0.098, 0.056, 0.016, 0.024),
    mat
  );
  palmCore.position.set(0, -0.042, 0);
  palmGroup.add(palmCore);

  const fingerGeo = createSculptedLoftGeo(
    [
      { y: 0, rx: 0.016, rz: 0.014 },
      { y: -0.042, rx: 0.013, rz: 0.011 },
      { y: -0.068, rx: 0.009, rz: 0.008 },
    ],
    6
  );
  for (let i = 0; i < 4; i += 1) {
    const f = new THREE.Mesh(fingerGeo, mat);
    f.position.set((i - 1.5) * 0.03, -0.078, 0);
    f.rotation.z = (i - 1.5) * -0.09;
    f.rotation.x = 0.08;
    f.userData.skipPvpOutline = true;
    palmGroup.add(f);
  }
  const openThumb = new THREE.Mesh(fingerGeo, mat);
  openThumb.scale.set(1.12, 0.8, 1.0);
  openThumb.position.set(-side * 0.06, -0.046, 0.012);
  openThumb.rotation.z = -side * 0.82;
  openThumb.userData.skipPvpOutline = true;
  palmGroup.add(openThumb);
  palmGroup.visible = false;
  pivot.add(palmGroup);

  let pose: PvpHandPose = 'fist';
  const setPose = (next: PvpHandPose) => {
    if (pose === next) return;
    pose = next;
    const isPalm = next === 'palm' || next === 'point';
    fistGroup.visible = !isPalm;
    palmGroup.visible = isPalm;
  };

  return {
    pivot,
    fistGroup,
    palmGroup,
    get pose() {
      return pose;
    },
    setPose,
  };
}

function buildChibiOutfitLayers(
  chestPivot: THREE.Group,
  hipsPivot: THREE.Group,
  profile: ChibiVisualProfile,
  palette: PvpMaterialPalette,
  charId: string,
  ownedTextures: THREE.Texture[]
): { beltKnotPivot: THREE.Group; skirtFlaps: THREE.Object3D[] } {
  const isSaiyanArmor = profile.outfitStyle === 'saiyan_armor';
  const isGi = profile.outfitStyle === 'gi_orange' || profile.outfitStyle === 'gi_purple';

  // Undershirt collar + V-neck triangle
  const collarRing = new THREE.Mesh(
    createSculptedRingGeo(0.155, 0.034, 16, 0.72),
    palette.secondary
  );
  collarRing.position.set(0, 0.28, 0.015);
  collarRing.rotation.x = 0.2;
  chestPivot.add(collarRing);

  const vNeck = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: 0.09, rx: 0.022, rz: 0.024 },
        { y: 0.2, rx: 0.1, rz: 0.03 },
        { y: 0.28, rx: 0.132, rz: 0.03 },
      ],
      6
    ),
    palette.secondary
  );
  vNeck.position.set(0, 0, 0.152);
  chestPivot.add(vNeck);

  if (isSaiyanArmor) {
    const plate = new THREE.Mesh(
      createSculptedSlabGeo(0.47, 0.24, 0.29, 0.032, 0.055),
      palette.trim
    );
    plate.position.set(0, 0.155, 0.02);
    chestPivot.add(plate);

    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(
        createSculptedSlabGeo(0.09, 0.13, 0.25, 0.015, 0.02),
        palette.trim
      );
      strap.position.set(side * 0.155, 0.28, 0);
      strap.rotation.z = -side * 0.18;
      chestPivot.add(strap);

      const pauldron = new THREE.Mesh(
        createSculptedSlabGeo(0.22, 0.064, 0.23, 0.018, 0.04),
        palette.trim
      );
      pauldron.position.set(side * 0.29, 0.255, 0);
      pauldron.rotation.z = -side * 0.34;
      chestPivot.add(pauldron);
    }
  } else if (isGi || charId === 'goku' || charId === 'gohan' || charId === 'krilin') {
    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(
        createSculptedSlabGeo(0.072, 0.23, 0.045, 0.011, 0.014),
        palette.primary
      );
      lapel.position.set(side * 0.098, 0.17, 0.164);
      lapel.rotation.set(-0.12, side * 0.16, side * 0.34);
      chestPivot.add(lapel);
    }

    // Crisp iconic white circular back emblem patch (star of 1000175847.png!)
    const crestTex = buildBackKanjiPatchTexture(profile.secondaryColor || '#1D4ED8');
    ownedTextures.push(crestTex);
    const crestMat = new THREE.MeshBasicMaterial({
      map: crestTex,
      transparent: true,
      alphaTest: 0.2,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const crestDisc = new THREE.Mesh(new THREE.CircleGeometry(0.132, 20), crestMat);
    crestDisc.position.set(0, 0.16, -0.188);
    crestDisc.rotation.y = Math.PI;
    crestDisc.userData.skipPvpOutline = true;
    chestPivot.add(crestDisc);
  } else if (charId === 'naruto' || profile.outfitStyle === 'naruto_track') {
    const collar = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: 0.26, rx: 0.168, rz: 0.145 },
          { y: 0.34, rx: 0.182, rz: 0.155 },
        ],
        12
      ),
      palette.secondary
    );
    chestPivot.add(collar);
  }

  // Thick chunky chibi waist sash belt
  const beltMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: -0.052, rx: 0.235, rz: 0.178 },
        { y: 0.0, rx: 0.246, rz: 0.188 },
        { y: 0.052, rx: 0.232, rz: 0.175 },
      ],
      14
    ),
    palette.belt
  );
  beltMesh.position.y = 0.03;
  hipsPivot.add(beltMesh);

  // Flowing belt knot + ribbon tails
  const beltKnotPivot = new THREE.Group();
  beltKnotPivot.position.set(0, 0.03, 0.192);
  beltKnotPivot.add(
    new THREE.Mesh(createSculptedOrbGeo(0.062, 0.052, 0.05, 8, 6), palette.belt)
  );
  const tailGeo = createSculptedSlabGeo(0.062, 0.2, 0.024, 0.008, 0.01);
  const tailL = new THREE.Mesh(tailGeo, palette.belt);
  tailL.position.set(-0.045, -0.098, 0.022);
  tailL.rotation.set(-0.2, 0, -0.26);
  const tailR = new THREE.Mesh(tailGeo, palette.belt);
  tailR.position.set(0.045, -0.094, 0.026);
  tailR.rotation.set(-0.16, 0, 0.28);
  beltKnotPivot.add(tailL, tailR);
  hipsPivot.add(beltKnotPivot);

  // Flared gi/tunic skirt flaps
  const skirtFlaps: THREE.Object3D[] = [];
  const flapAngles = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
  for (let i = 0; i < flapAngles.length; i += 1) {
    const a = flapAngles[i];
    const isSide = i % 2 === 1;
    const flapPivot = new THREE.Group();
    flapPivot.position.set(Math.sin(a) * 0.175, 0.0, Math.cos(a) * 0.155);
    flapPivot.rotation.y = a;
    const flap = new THREE.Mesh(
      createSculptedSlabGeo(isSide ? 0.2 : 0.28, 0.16, 0.034, 0.01, 0.014),
      isSaiyanArmor ? palette.secondary : palette.primary
    );
    flap.position.set(0, -0.082, 0.02);
    flap.rotation.x = -0.2;
    flapPivot.add(flap);
    hipsPivot.add(flapPivot);
    skirtFlaps.push(flapPivot);
  }

  return { beltKnotPivot, skirtFlaps };
}

/**
 * Rebuilt from scratch: TRUE chibi 3D anime fighter rig (`1000175847.png` + `1000175151.jpg`).
 * Big expressive head (~1.36x), compact muscular athletic torso, chunky rounded-angular limbs,
 * layered outfit with back emblem patch, clean anime eyes, spiky volumetric hair, and real anchors.
 */
export function buildPvpFighterRig3D(params: {
  charId: string;
  stageIndex: number;
  stageName?: string;
  profile: ChibiVisualProfile;
  isPlayer: boolean;
  equippedAccessories?: AnimeAccessoryDef[];
  skipOutline?: boolean;
}): PvpFighterRig3D {
  const { charId, stageIndex, stageName = '', profile, isPlayer, skipOutline = false } = params;

  const preset = resolvePvpTransformationPreset(charId, stageIndex, stageName);
  const transformStyle = getPvpTransformStyle(
    preset,
    profile.hairColor,
    profile.hairSecondaryColor
  );

  const palette = createPvpMaterialPalette({
    skinColor: profile.skinColor,
    primaryColor: profile.primaryColor,
    secondaryColor: profile.secondaryColor,
    trimColor: profile.trimColor,
    hairColor: profile.hairColor,
    hairSecondaryColor: profile.hairSecondaryColor,
    preset,
  });

  const buildScale =
    profile.bodyBuild === 'muscular'
      ? 1.07
      : profile.bodyBuild === 'heroic_tall'
      ? 1.03
      : profile.bodyBuild === 'slender'
      ? 0.96
      : profile.bodyBuild === 'compact'
      ? 0.94
      : 1.0;

  const root = new THREE.Group();
  root.name = isPlayer ? 'pvp_chibi_me' : 'pvp_chibi_rival';

  const proceduralGroup = new THREE.Group();
  root.add(proceduralGroup);

  // Lower chibi center of gravity (grounded wide martial stance!)
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.5;
  proceduralGroup.add(bodyGroup);

  const hipsPivot = new THREE.Group();
  hipsPivot.name = 'hips_pivot';
  bodyGroup.add(hipsPivot);

  hipsPivot.add(
    new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.09, rx: 0.2 * buildScale, rz: 0.148 },
          { y: 0.0, rx: 0.222 * buildScale, rz: 0.168 },
          { y: 0.08, rx: 0.198 * buildScale, rz: 0.15 },
        ],
        14
      ),
      palette.primary
    )
  );

  // Compact chibi spine pivot (aliased as torsoGroup for choreography compatibility)
  const spinePivot = new THREE.Group();
  spinePivot.name = 'spine_pivot';
  spinePivot.position.y = 0.06;
  hipsPivot.add(spinePivot);

  spinePivot.add(
    new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: 0.0, rx: 0.184 * buildScale, rz: 0.142 },
          { y: 0.11, rx: 0.215 * buildScale, rz: 0.162 },
          { y: 0.19, rx: 0.252 * buildScale, rz: 0.178 },
        ],
        14
      ),
      palette.primary
    )
  );

  const chestPivot = new THREE.Group();
  chestPivot.name = 'chest_pivot';
  chestPivot.position.y = 0.15;
  spinePivot.add(chestPivot);

  chestPivot.add(
    new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.02, rx: 0.226 * buildScale, rz: 0.168 },
          { y: 0.1, rx: 0.282 * buildScale, rz: 0.192, zOff: 0.012 },
          { y: 0.22, rx: 0.294 * buildScale, rz: 0.182, zOff: 0.008 },
          { y: 0.29, rx: 0.196 * buildScale, rz: 0.146 },
        ],
        16
      ),
      palette.primary
    )
  );

  // Short sturdy chibi neck
  const neckPivot = new THREE.Group();
  neckPivot.name = 'neck_pivot';
  neckPivot.position.set(0, 0.28, 0.01);
  chestPivot.add(neckPivot);

  neckPivot.add(
    new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: -0.02, rx: 0.118 * buildScale, rz: 0.106 },
          { y: 0.06, rx: 0.095, rz: 0.092 },
          { y: 0.11, rx: 0.09, rz: 0.09 },
        ],
        12
      ),
      palette.skin
    )
  );

  // BIG expressive chibi-anime head (1.36x!) matching 1000175847.png!
  const headGroup = new THREE.Group();
  headGroup.name = 'head_group';
  headGroup.position.set(0, 0.36, 0.014);
  headGroup.scale.setScalar(1.36);
  neckPivot.add(headGroup);

  const headMesh = new THREE.Mesh(
    createSculptedAnimeHeadGeo(profile.headShape || 'balanced'),
    palette.skin
  );
  headMesh.userData.pvpOutlineScale = 1.032;
  headGroup.add(headMesh);

  // Sculpted ears tucked nicely against skull
  const earGeo = createSculptedOrbGeo(0.044, 0.068, 0.032, 8, 6);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, palette.skinDark);
    ear.position.set(side * 0.258, 0.008, -0.01);
    ear.rotation.z = -side * 0.18;
    ear.userData.isAnimeFaceDetail = true;
    ear.userData.skipPvpOutline = true;
    headGroup.add(ear);
  }

  const faceCtrl = buildPvpFighterFace3D({ profile, palette, preset });
  headGroup.add(faceCtrl.group);

  const hairPivot = new THREE.Group();
  hairPivot.name = 'hair_pivot';
  headGroup.add(hairPivot);
  const hairCtrl = buildPvpFighterHair3D({
    hairStyle: profile.hairStyle,
    baseHairColor: profile.hairColor,
    secondaryHairColor: profile.hairSecondaryColor,
    palette,
    preset,
  });
  hairPivot.add(hairCtrl.root);

  if (profile.headgear === 'headband') {
    const band = new THREE.Mesh(
      createSculptedRingGeo(0.256, 0.028, 22, 1.35),
      palette.secondary
    );
    band.position.set(0, 0.13, 0.01);
    headGroup.add(band);
  }

  const { beltKnotPivot, skirtFlaps } = buildChibiOutfitLayers(
    chestPivot,
    hipsPivot,
    profile,
    palette,
    charId,
    faceCtrl.ownedTextures
  );

  // Compact chunky chibi arms
  const deltoidGeo = createSculptedOrbGeo(0.118 * buildScale, 0.11 * buildScale, 0.106, 12, 8);
  const sleeveGeo = createSculptedLoftGeo(
    [
      { y: 0.04, rx: 0.108 * buildScale, rz: 0.104 * buildScale },
      { y: -0.08, rx: 0.128 * buildScale, rz: 0.124 * buildScale },
    ],
    10
  );
  const upperArmGeo = createSculptedLoftGeo(
    [
      { y: 0.02, rx: 0.092 * buildScale, rz: 0.088 * buildScale },
      { y: -0.11, rx: 0.098 * buildScale, rz: 0.094 * buildScale },
      { y: -0.22, rx: 0.076 * buildScale, rz: 0.074 * buildScale },
    ],
    10
  );
  const forearmGeo = createSculptedLoftGeo(
    [
      { y: 0.02, rx: 0.078 * buildScale, rz: 0.076 * buildScale },
      { y: -0.1, rx: 0.092 * buildScale, rz: 0.088 * buildScale },
      { y: -0.21, rx: 0.062 * buildScale, rz: 0.06 * buildScale },
    ],
    10
  );
  const wristGeo = createSculptedLoftGeo(
    [
      { y: 0.02, rx: 0.082 * buildScale, rz: 0.08 * buildScale },
      { y: -0.085, rx: 0.072 * buildScale, rz: 0.07 * buildScale },
    ],
    10
  );

  const isGloved = profile.outfitStyle === 'saiyan_armor';
  const hasShortSleeves =
    profile.outfitStyle === 'gi_orange' || profile.outfitStyle === 'gi_purple';

  function buildArm(side: -1 | 1) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.305 * buildScale, 0.21, 0);
    chestPivot.add(shoulderPivot);

    shoulderPivot.add(
      new THREE.Mesh(deltoidGeo, hasShortSleeves ? palette.skin : palette.primary)
    );
    if (hasShortSleeves) {
      const sleeve = new THREE.Mesh(sleeveGeo, palette.primary);
      sleeve.position.y = 0.028;
      sleeve.rotation.z = side * 0.22;
      shoulderPivot.add(sleeve);
    }

    const armPivot = new THREE.Group();
    armPivot.name = side < 0 ? 'left_arm_pivot' : 'right_arm_pivot';
    shoulderPivot.add(armPivot);
    armPivot.add(new THREE.Mesh(upperArmGeo, hasShortSleeves ? palette.skin : palette.primary));

    const forearmPivot = new THREE.Group();
    forearmPivot.name = side < 0 ? 'left_forearm_pivot' : 'right_forearm_pivot';
    forearmPivot.position.y = -0.2;
    armPivot.add(forearmPivot);
    forearmPivot.add(new THREE.Mesh(forearmGeo, isGloved ? palette.trim : palette.skin));

    const wrist = new THREE.Mesh(wristGeo, isGloved ? palette.trim : palette.secondary);
    wrist.position.y = -0.145;
    forearmPivot.add(wrist);

    const hand = buildChibiHand(side, palette.skin, palette.trim, isGloved);
    hand.pivot.position.y = -0.22;
    forearmPivot.add(hand.pivot);

    return { shoulderPivot, armPivot, forearmPivot, hand };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const handWeaponPivot = new THREE.Group();
  handWeaponPivot.position.set(0, -0.05, 0.04);
  rightArm.hand.pivot.add(handWeaponPivot);
  if (
    profile.handItem === 'katana' ||
    profile.handItem === 'great_sword' ||
    profile.handItem === 'dual_katana'
  ) {
    const blade = new THREE.Mesh(
      createSculptedBladeGeo(profile.handItem === 'great_sword' ? 0.88 : 0.74, 0.068, 0.035),
      palette.trim
    );
    blade.rotation.x = Math.PI * 0.45;
    handWeaponPivot.add(blade);
  }

  const backGearPivot = new THREE.Group();
  backGearPivot.position.set(0, 0.12, -0.2);
  chestPivot.add(backGearPivot);

  // Sturdy compact chibi legs + wide grounded martial boots
  const thighGeo = createSculptedLoftGeo(
    [
      { y: 0.02, rx: 0.132 * buildScale, rz: 0.132 * buildScale },
      { y: -0.12, rx: 0.156 * buildScale, rz: 0.154 * buildScale },
      { y: -0.23, rx: 0.108 * buildScale, rz: 0.108 * buildScale },
    ],
    12
  );
  const shinGeo = createSculptedLoftGeo(
    [
      { y: 0.02, rx: 0.112 * buildScale, rz: 0.11 * buildScale },
      { y: -0.09, rx: 0.124 * buildScale, rz: 0.122 * buildScale },
      { y: -0.19, rx: 0.08 * buildScale, rz: 0.08 * buildScale },
    ],
    12
  );
  const bootCuffGeo = createSculptedLoftGeo(
    [
      { y: 0.04, rx: 0.098 * buildScale, rz: 0.096 * buildScale },
      { y: -0.1, rx: 0.092 * buildScale, rz: 0.092 * buildScale },
    ],
    10
  );

  function buildLeg(side: -1 | 1) {
    const legPivot = new THREE.Group();
    legPivot.name = side < 0 ? 'left_leg_pivot' : 'right_leg_pivot';
    legPivot.position.set(side * 0.136 * buildScale, -0.05, 0);
    hipsPivot.add(legPivot);
    legPivot.add(
      new THREE.Mesh(
        thighGeo,
        profile.outfitStyle === 'saiyan_armor' ? palette.secondary : palette.primary
      )
    );

    const shinPivot = new THREE.Group();
    shinPivot.name = side < 0 ? 'left_shin_pivot' : 'right_shin_pivot';
    shinPivot.position.y = -0.22;
    legPivot.add(shinPivot);
    shinPivot.add(
      new THREE.Mesh(
        shinGeo,
        profile.outfitStyle === 'saiyan_armor' ? palette.secondary : palette.primary
      )
    );

    const cuff = new THREE.Mesh(bootCuffGeo, palette.boots);
    cuff.position.y = -0.11;
    shinPivot.add(cuff);

    const bootTrim = new THREE.Mesh(
      createSculptedRingGeo(0.094 * buildScale, 0.017, 12, 0.8),
      profile.outfitStyle === 'saiyan_armor' ? palette.trim : palette.primary
    );
    bootTrim.position.y = -0.09;
    shinPivot.add(bootTrim);

    const footPivot = new THREE.Group();
    footPivot.name = side < 0 ? 'left_foot_pivot' : 'right_foot_pivot';
    footPivot.position.set(0, -0.2, 0.02);
    shinPivot.add(footPivot);

    const boot = new THREE.Mesh(
      createSculptedSlabGeo(0.155 * buildScale, 0.094, 0.27, 0.025, 0.042),
      palette.boots
    );
    boot.position.set(0, -0.02, 0.058);
    footPivot.add(boot);

    return { legPivot, shinPivot, footPivot };
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Real world combat anchors
  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.name = 'muzzleAnchor';
  muzzleAnchor.position.set(0, 0.06, 0.66);
  chestPivot.add(muzzleAnchor);

  const auraAnchor = new THREE.Object3D();
  auraAnchor.name = 'auraAnchor';
  auraAnchor.position.set(0, 0.14, 0);
  bodyGroup.add(auraAnchor);

  const headAnchor = new THREE.Object3D();
  headAnchor.name = 'headAnchor';
  headAnchor.position.set(0, 0.54, 0);
  headGroup.add(headAnchor);

  // Soft contact shadow grounded flush under boots
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getSoftShadowDataTexture(),
    color: '#03050A',
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(
    createSculptedDiscPlateGeo(0.76, 0.76, 0.008, 18),
    shadowMat
  );
  shadowMesh.position.y = 0.015;
  shadowMesh.userData.skipPvpOutline = true;
  root.add(shadowMesh);

  const auraRingMat = new THREE.MeshBasicMaterial({
    map: getRadialGlowDataTexture('ring'),
    color: transformStyle.auraPrimaryHex,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const auraRing = new THREE.Mesh(
    createSculptedRingGeo(0.68, 0.048, 24, 0.35),
    auraRingMat
  );
  auraRing.position.y = 0.032;
  auraRing.userData.skipPvpOutline = true;
  root.add(auraRing);

  // Dummy kept hidden forever so zero opaque/glowing cylinder or egg ever washes out the fighter
  const auraShellMat = new THREE.MeshBasicMaterial({
    color: transformStyle.auraPrimaryHex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const auraShell = new THREE.Mesh(new THREE.BufferGeometry(), auraShellMat);
  auraShell.visible = false;
  auraShell.userData.skipPvpOutline = true;
  root.add(auraShell);

  const chargeOrbMat = new THREE.MeshBasicMaterial({
    color: '#7DD3FC',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const chargeOrb = new THREE.Mesh(
    createSculptedOrbGeo(0.18, 0.18, 0.18, 12, 10),
    chargeOrbMat
  );
  chargeOrb.visible = false;
  chargeOrb.userData.skipPvpOutline = true;
  muzzleAnchor.add(chargeOrb);

  if (!skipOutline) {
    const exclude = new Set<THREE.Object3D>([shadowMesh, auraRing, auraShell, chargeOrb]);
    applyPvpSelectiveOutline(bodyGroup, palette.outline, 1.036, exclude);
  }

  return {
    isPvpHeroRig: true,
    root,
    proceduralGroup,
    bodyGroup,
    torsoGroup: spinePivot,
    headGroup,
    hipsPivot,
    spinePivot,
    chestPivot,
    neckPivot,
    leftShoulderPivot: leftArm.shoulderPivot,
    rightShoulderPivot: rightArm.shoulderPivot,
    leftArmPivot: leftArm.armPivot,
    leftForearmPivot: leftArm.forearmPivot,
    rightArmPivot: rightArm.armPivot,
    rightForearmPivot: rightArm.forearmPivot,
    leftHand: leftArm.hand,
    rightHand: rightArm.hand,
    leftLegPivot: leftLeg.legPivot,
    leftShinPivot: leftLeg.shinPivot,
    rightLegPivot: rightLeg.legPivot,
    rightShinPivot: rightLeg.shinPivot,
    leftFootPivot: leftLeg.footPivot,
    rightFootPivot: rightLeg.footPivot,
    hairPivot,
    hairLocks: hairCtrl.clusters.map((c) => c.group),
    clothPanels: skirtFlaps,
    beltKnotPivot,
    skirtFlaps,
    backGearPivot,
    handWeaponPivot,
    auraRing,
    auraShell,
    chargeOrb,
    shadowMesh,
    anchors: { muzzleAnchor, auraAnchor, headAnchor },
    faceCtrl,
    hairCtrl,
    transformationPreset: preset,
    hitFlashElapsed: 0,
    wasHitFlashing: false,
    prevAuraPct: 0,
    hitFlashMat: new THREE.Color('#D95B26'),
    baseRimColor: new THREE.Color(transformStyle.rimHex),
    isBoss: false,
    isElite: false,
    isPlayer,
    charId,
    hover: false,
    bobSpeed: 0,
    bobAmp: 0,
    leanFactor: profile.leanFactor || 1,
    baseScale: 1,
    materialsToFlash: palette.allToonMaterials,
    baseEmissiveColors: palette.baseEmissiveColors,
    baseEmissiveIntensities: palette.baseEmissiveIntensities,
    expressionNodes: {
      eyeGroup: faceCtrl.group,
      leftBrow: faceCtrl.leftBrow,
      rightBrow: faceCtrl.rightBrow,
      mouthDefault: faceCtrl.mouths.idle as THREE.Mesh,
      mouthShout: faceCtrl.mouths.shout as THREE.Mesh,
      mouthGrimace: faceCtrl.mouths.hitstun as THREE.Mesh,
      mouthSmirk: faceCtrl.mouths.idle as THREE.Mesh,
      current: 'default',
    },
  };
}

export function animatePvpFighterRig3D(
  rig: PvpFighterRig3D,
  p: SemiChibiAnimParams & {
    dt?: number;
    worldX?: number;
    worldZ?: number;
    yaw?: number;
    isCritHit?: boolean;
  }
): void {
  const dt = Math.min(0.05, Math.max(0.001, p.dt ?? 0.016));
  const t = p.time;
  const speed = Math.hypot(p.vx, p.vy);
  const isMoving = speed > 6;
  const isDashing = Boolean(p.isDashing);
  const isCharging = Boolean(p.isChargingKi);
  // While holding CARGAR KI, light hitstun never drops the charging stance!
  const isHeavyStagger = (p.staggerTimer ?? 0) > (isCharging ? 0.28 : 0.02);
  const isCasting = p.techCastPhase === 'windup' || p.techCastPhase === 'release';
  const castProg = THREE.MathUtils.clamp(p.techCastProgress ?? 0, 0, 1);

  const yaw = typeof p.yaw === 'number' ? p.yaw : Math.PI * 0.5 - p.facingAngle;
  rig.root.rotation.y = yaw;

  const restShoulderLY =
    typeof rig.leftShoulderPivot.userData.restY === 'number'
      ? (rig.leftShoulderPivot.userData.restY as number)
      : (rig.leftShoulderPivot.userData.restY = rig.leftShoulderPivot.position.y);
  const restShoulderRY =
    typeof rig.rightShoulderPivot.userData.restY === 'number'
      ? (rig.rightShoulderPivot.userData.restY as number)
      : (rig.rightShoulderPivot.userData.restY = rig.rightShoulderPivot.position.y);

  rig.bodyGroup.position.set(0, 0.5 - (p.sinkY ?? 0), 0);
  rig.hipsPivot.rotation.set(0, 0, 0);
  rig.spinePivot.rotation.set(0, 0, 0);
  rig.chestPivot.rotation.set(0, 0, 0);
  rig.neckPivot.rotation.set(0, 0, 0);
  rig.headGroup.rotation.set(0, 0, 0);
  rig.leftShoulderPivot.position.y = restShoulderLY;
  rig.rightShoulderPivot.position.y = restShoulderRY;
  rig.leftShoulderPivot.rotation.set(0, 0, 0);
  rig.rightShoulderPivot.rotation.set(0, 0, 0);
  rig.leftFootPivot.rotation.set(0, 0, 0);
  rig.rightFootPivot.rotation.set(0, 0, 0);

  let mood: 'idle' | 'charge' | 'shout' | 'hitstun' | 'fierce' = 'fierce';
  let handPose: PvpHandPose = 'fist';
  let orbScale = 0;

  if (isHeavyStagger && !isCharging) {
    mood = 'hitstun';
    const w = Math.sin(t * 40) * 0.06;
    rig.bodyGroup.position.z = -0.08;
    rig.bodyGroup.position.y -= 0.04;
    rig.spinePivot.rotation.set(-0.32, w * 2, w);
    rig.chestPivot.rotation.set(-0.14, 0, 0);
    rig.headGroup.rotation.set(-0.24, w * 2.5, 0.1);
    rig.leftArmPivot.rotation.set(-0.45, 0.2, -0.82);
    rig.leftForearmPivot.rotation.set(-0.65, 0, 0);
    rig.rightArmPivot.rotation.set(-0.38, -0.2, 0.88);
    rig.rightForearmPivot.rotation.set(-0.72, 0, 0);
    rig.leftLegPivot.rotation.set(-0.32, 0, -0.14);
    rig.leftShinPivot.rotation.set(0.42, 0, 0);
    rig.rightLegPivot.rotation.set(0.24, 0, 0.16);
    rig.rightShinPivot.rotation.set(0.3, 0, 0);
  } else if (isCharging) {
    // Reinforced sustained KI-charge stance: deep squat, forward torso lean, shoulders back/down, subtle tremor
    mood = 'charge';
    handPose = 'fist';
    const shakeX = Math.sin(t * 72) * 0.016 + Math.sin(t * 43) * 0.008;
    const shakeY = Math.sin(t * 88) * 0.009;
    const shakeZ = Math.cos(t * 64) * 0.015;
    const tremorRot = Math.sin(t * 58) * 0.022;
    rig.bodyGroup.position.x = shakeX;
    rig.bodyGroup.position.z = shakeZ;
    rig.bodyGroup.position.y -= 0.125 + Math.abs(Math.sin(t * 16)) * 0.022 + shakeY;
    rig.spinePivot.rotation.set(0.42 + tremorRot * 0.5, 0, Math.sin(t * 42) * 0.028);
    rig.chestPivot.rotation.set(0.14, 0, tremorRot * 0.45);
    rig.headGroup.rotation.set(-0.3 + tremorRot * 0.35, 0, Math.cos(t * 52) * 0.018);
    // Shoulders pulled firmly down and back for explosive tension
    rig.leftShoulderPivot.position.y = restShoulderLY - 0.036;
    rig.rightShoulderPivot.position.y = restShoulderRY - 0.036;
    rig.leftShoulderPivot.rotation.set(0.32, -0.22, -0.06);
    rig.rightShoulderPivot.rotation.set(0.32, 0.22, 0.06);
    rig.leftArmPivot.rotation.set(-0.34, 0.36, -0.82);
    rig.leftForearmPivot.rotation.set(-1.32, 0.28, 0);
    rig.rightArmPivot.rotation.set(-0.34, -0.36, 0.82);
    rig.rightForearmPivot.rotation.set(-1.32, -0.28, 0);
    rig.leftLegPivot.rotation.set(-0.54, 0, -0.36);
    rig.leftShinPivot.rotation.set(0.66, 0, 0);
    rig.rightLegPivot.rotation.set(-0.52, 0, 0.36);
    rig.rightShinPivot.rotation.set(0.62, 0, 0);
  } else if (isCasting) {
    const isBeam =
      p.techPoseId === 'kamehameha_cup_thrust' ||
      p.techPoseId === 'twin_palm_cannon' ||
      p.techPoseId === 'one_hand_cannon';
    const isOrb = p.techPoseId === 'overhead_gather_orb' || p.isGenkidama;

    if (isBeam) {
      handPose = 'palm';
      if (p.techCastPhase === 'windup') {
        mood = 'charge';
        rig.bodyGroup.position.y -= 0.06;
        rig.spinePivot.rotation.set(0.18, -0.58, -0.06);
        rig.chestPivot.rotation.set(0.08, -0.32, 0);
        rig.headGroup.rotation.set(-0.08, 0.78, 0);
        rig.leftArmPivot.rotation.set(-0.48, -0.55, -0.45);
        rig.leftForearmPivot.rotation.set(-1.12, 0.42, 0);
        rig.rightArmPivot.rotation.set(-0.22, -0.78, 0.36);
        rig.rightForearmPivot.rotation.set(-1.18, -0.36, 0);
        rig.leftLegPivot.rotation.set(-0.42, 0, -0.24);
        rig.leftShinPivot.rotation.set(0.48, 0, 0);
        rig.rightLegPivot.rotation.set(0.32, 0, 0.24);
        rig.rightShinPivot.rotation.set(0.36, 0, 0);
        orbScale = 0.78 + Math.sin(t * 28) * 0.14;
      } else {
        mood = 'shout';
        const recoil = Math.sin(t * 36) * 0.024;
        rig.bodyGroup.position.y -= 0.05;
        rig.bodyGroup.position.z = 0.05 - recoil;
        rig.spinePivot.rotation.set(0.32, 0, 0);
        rig.chestPivot.rotation.set(0.1, 0, 0);
        rig.headGroup.rotation.set(-0.22, 0, 0);
        rig.leftArmPivot.rotation.set(-1.42, 0.28, -0.14);
        rig.leftForearmPivot.rotation.set(-0.18, 0.22, 0);
        rig.rightArmPivot.rotation.set(-1.42, -0.28, 0.14);
        rig.rightForearmPivot.rotation.set(-0.18, -0.22, 0);
        rig.leftLegPivot.rotation.set(-0.38, 0, -0.24);
        rig.leftShinPivot.rotation.set(0.42, 0, 0);
        rig.rightLegPivot.rotation.set(0.44, 0, 0.24);
        rig.rightShinPivot.rotation.set(0.28, 0, 0);
        orbScale = Math.max(0, (1 - castProg) * 1.15);
      }
    } else if (isOrb) {
      handPose = 'palm';
      mood = p.techCastPhase === 'windup' ? 'charge' : 'shout';
      rig.spinePivot.rotation.set(p.techCastPhase === 'windup' ? -0.16 : 0.24, 0, 0);
      rig.headGroup.rotation.set(p.techCastPhase === 'windup' ? -0.32 : -0.12, 0, 0);
      const armPitch = p.techCastPhase === 'windup' ? -2.75 : -1.52;
      rig.leftArmPivot.rotation.set(armPitch, 0.18, -0.35);
      rig.leftForearmPivot.rotation.set(-0.22, 0, 0);
      rig.rightArmPivot.rotation.set(armPitch, -0.18, 0.35);
      rig.rightForearmPivot.rotation.set(-0.22, 0, 0);
      rig.leftLegPivot.rotation.set(-0.24, 0, -0.22);
      rig.leftShinPivot.rotation.set(0.3, 0, 0);
      rig.rightLegPivot.rotation.set(0.2, 0, 0.22);
      rig.rightShinPivot.rotation.set(0.22, 0, 0);
      orbScale = 1.1 + Math.sin(t * 24) * 0.16;
    } else {
      handPose = 'fist';
      mood = 'shout';
      const flurry = Math.sin(t * 48);
      rig.bodyGroup.position.y -= 0.04;
      rig.spinePivot.rotation.set(0.24, flurry * 0.24, 0);
      rig.headGroup.rotation.set(-0.16, -flurry * 0.16, 0);
      rig.leftArmPivot.rotation.set(-1.26 + flurry * 0.54, 0.12, -0.22);
      rig.leftForearmPivot.rotation.set(-0.34, 0, 0);
      rig.rightArmPivot.rotation.set(-1.26 - flurry * 0.54, -0.12, 0.22);
      rig.rightForearmPivot.rotation.set(-0.34, 0, 0);
      rig.leftLegPivot.rotation.set(-0.34, 0, -0.18);
      rig.leftShinPivot.rotation.set(0.4, 0, 0);
      rig.rightLegPivot.rotation.set(0.32, 0, 0.18);
      rig.rightShinPivot.rotation.set(0.26, 0, 0);
    }
  } else if (isDashing) {
    mood = 'fierce';
    handPose = 'fist';
    rig.bodyGroup.position.y -= 0.06;
    rig.spinePivot.rotation.set(0.44, 0, 0);
    rig.headGroup.rotation.set(-0.3, 0, 0);
    rig.leftArmPivot.rotation.set(0.68, 0, -0.34);
    rig.leftForearmPivot.rotation.set(-0.38, 0, 0);
    rig.rightArmPivot.rotation.set(0.62, 0, 0.34);
    rig.rightForearmPivot.rotation.set(-0.42, 0, 0);
    rig.leftLegPivot.rotation.set(-0.56, 0, -0.14);
    rig.leftShinPivot.rotation.set(0.52, 0, 0);
    rig.rightLegPivot.rotation.set(0.44, 0, 0.14);
    rig.rightShinPivot.rotation.set(0.32, 0, 0);
  } else if (isMoving) {
    mood = 'fierce';
    handPose = 'fist';
    const stride = Math.sin(p.walkPhase);
    rig.bodyGroup.position.y -= 0.03 - Math.abs(stride) * 0.04;
    rig.spinePivot.rotation.set(0.2, stride * 0.14, 0);
    rig.headGroup.rotation.set(-0.12, -stride * 0.1, 0);
    rig.leftLegPivot.rotation.set(stride * 0.64, 0, -0.08);
    rig.leftShinPivot.rotation.set(Math.max(0.08, -stride * 0.5 + 0.22), 0, 0);
    rig.rightLegPivot.rotation.set(-stride * 0.64, 0, 0.08);
    rig.rightShinPivot.rotation.set(Math.max(0.08, stride * 0.5 + 0.22), 0, 0);
    rig.leftArmPivot.rotation.set(-stride * 0.58 - 0.18, 0, -0.22);
    rig.leftForearmPivot.rotation.set(-0.68, 0, 0);
    rig.rightArmPivot.rotation.set(stride * 0.58 - 0.18, 0, 0.22);
    rig.rightForearmPivot.rotation.set(-0.68, 0, 0);
  } else {
    mood = 'idle';
    handPose = 'fist';
    const breathe = Math.sin(t * 2.8);
    rig.bodyGroup.position.y -= 0.025 + breathe * 0.012;
    rig.spinePivot.rotation.set(0.09 + breathe * 0.016, 0.14, 0);
    rig.chestPivot.rotation.set(0.03 + breathe * 0.012, 0.06, 0);
    rig.headGroup.rotation.set(-0.06, -0.18, 0);
    rig.leftArmPivot.rotation.set(-0.62, 0.28, -0.34);
    rig.leftForearmPivot.rotation.set(-1.12, 0.18, 0);
    rig.rightArmPivot.rotation.set(-0.38, -0.28, 0.36);
    rig.rightForearmPivot.rotation.set(-0.98, -0.18, 0);
    rig.leftLegPivot.rotation.set(-0.2, 0, -0.24);
    rig.leftShinPivot.rotation.set(0.26, 0, 0);
    rig.rightLegPivot.rotation.set(0.14, 0, 0.24);
    rig.rightShinPivot.rotation.set(0.2, 0, 0);
  }

  rig.leftHand.setPose(handPose);
  rig.rightHand.setPose(handPose);
  rig.faceCtrl.setExpression(mood, t);

  const flare = isCharging
    ? 0.36 + Math.sin(t * 24) * 0.09
    : isDashing
    ? 0.24
    : 0.06 + Math.sin(t * 3.4) * 0.025;
  rig.beltKnotPivot.rotation.x = isDashing
    ? 0.55
    : isCharging
    ? 0.44 + Math.sin(t * 22) * 0.12
    : 0.12 + Math.sin(t * 4.1) * 0.04;
  for (let i = 0; i < rig.skirtFlaps.length; i += 1) {
    rig.skirtFlaps[i].rotation.x = -flare * (i === 2 ? 1.15 : 0.85);
  }

  if (orbScale > 0.02) {
    rig.chargeOrb.visible = true;
    rig.chargeOrb.scale.setScalar(orbScale);
    const oMat = rig.chargeOrb.material as THREE.MeshBasicMaterial;
    oMat.color.set(p.techAccentColor || '#7DD3FC');
    oMat.opacity = 0.82;
  } else {
    rig.chargeOrb.visible = false;
  }

  // Keep solid egg aura permanently hidden so fighter silhouette stays ultra-clean
  rig.auraShell.visible = false;

  rig.hairCtrl.updateSecondaryMotion(
    dt,
    t,
    p.worldX ?? rig.root.position.x,
    p.worldZ ?? rig.root.position.z,
    yaw,
    isCharging,
    isDashing,
    isHeavyStagger && !isCharging
  );

  updatePvpFighterEmissiveFlash(rig, dt, {
    hitFlashTimer: p.hitFlashTimer ?? 0,
    guardFlashTimer: p.justDodgeFlashTimer ?? 0,
    isChargingKi: isCharging,
    transformTimer: p.transformTimer ?? 0,
    transformColor: p.transformColor,
    isCrit: p.isCritHit,
  });

  rig.root.updateMatrixWorld(true);
}
