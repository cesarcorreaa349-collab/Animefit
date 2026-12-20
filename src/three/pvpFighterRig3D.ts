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

function buildBackKanjiDiscTexture(accentHex = '#FFFFFF'): THREE.DataTexture {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const bg = new THREE.Color('#F8FAFC');
  const ink = new THREE.Color('#090B12');
  const accent = new THREE.Color(accentHex);

  // Stylized bold martial-arts crest stroke pattern on circular white emblem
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
      const isBorder = d > 0.84;
      // Clean geometric kanji-inspired stroke bars (inspired by classic martial gi patch)
      const strokeH1 = ny > 0.28 && ny < 0.43 && Math.abs(nx) < 0.46;
      const strokeH2 = ny > -0.02 && ny < 0.13 && Math.abs(nx) < 0.36;
      const strokeH3 = ny > -0.44 && ny < -0.29 && Math.abs(nx) < 0.44;
      const strokeV = Math.abs(nx) < 0.095 && ny > -0.42 && ny < 0.48;
      const strokeBox =
        (Math.abs(Math.abs(nx) - 0.32) < 0.075 && ny > -0.4 && ny < -0.04) ||
        (ny > -0.44 && ny < -0.3 && Math.abs(nx) < 0.36);

      const isInk = isBorder || strokeH1 || strokeH2 || strokeH3 || strokeV || strokeBox;
      const col = isInk ? ink : d > 0.78 ? accent : bg;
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

function buildOrientableHand(
  side: -1 | 1,
  skinMat: THREE.MeshToonMaterial,
  wristMat: THREE.MeshToonMaterial,
  isGloved: boolean
): PvpHandRig3D {
  const pivot = new THREE.Group();
  pivot.name = side < 0 ? 'left_hand_pivot' : 'right_hand_pivot';

  const handMat = isGloved ? wristMat : skinMat;

  // FIST pose (idle, run, melee, rush, charging stance)
  const fistGroup = new THREE.Group();
  const fistCore = new THREE.Mesh(
    createSculptedSlabGeo(0.115, 0.105, 0.11, 0.022, 0.03),
    handMat
  );
  fistCore.position.set(0, -0.048, 0.008);
  const thumbBlock = new THREE.Mesh(
    createSculptedSlabGeo(0.056, 0.044, 0.042, 0.01, 0.015),
    handMat
  );
  thumbBlock.position.set(-side * 0.035, -0.058, 0.052);
  thumbBlock.rotation.z = side * 0.25;
  fistGroup.add(fistCore, thumbBlock);
  pivot.add(fistGroup);

  // PALM pose (open thrusting hands for Kamehameha, Super Kamehameha, Orbe)
  const palmGroup = new THREE.Group();
  const palmCore = new THREE.Mesh(
    createSculptedSlabGeo(0.118, 0.092, 0.052, 0.014, 0.022),
    handMat
  );
  palmCore.position.set(0, -0.042, 0.0);
  palmGroup.add(palmCore);

  const fingerGeo = createSculptedLoftGeo(
    [
      { y: 0, rx: 0.014, rz: 0.012 },
      { y: -0.045, rx: 0.012, rz: 0.01 },
      { y: -0.072, rx: 0.008, rz: 0.007 },
    ],
    6
  );
  for (let i = 0; i < 4; i += 1) {
    const f = new THREE.Mesh(fingerGeo, handMat);
    const fx = (i - 1.5) * 0.027;
    f.position.set(fx, -0.078, 0.0);
    f.rotation.z = (i - 1.5) * -0.08;
    f.rotation.x = 0.08;
    f.userData.skipPvpOutline = true; // Tiny fingers stay crisp without fat black hull
    palmGroup.add(f);
  }
  const openThumb = new THREE.Mesh(fingerGeo, handMat);
  openThumb.scale.set(1.1, 0.78, 1.0);
  openThumb.position.set(-side * 0.056, -0.046, 0.012);
  openThumb.rotation.z = -side * 0.78;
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

function buildLayeredTorsoDetails(
  chestPivot: THREE.Group,
  hipsPivot: THREE.Group,
  profile: ChibiVisualProfile,
  palette: PvpMaterialPalette,
  charId: string,
  ownedTextures: THREE.Texture[]
): { beltKnotPivot: THREE.Group; skirtFlaps: THREE.Object3D[] } {
  const isSaiyanArmor = profile.outfitStyle === 'saiyan_armor';
  const isGi = profile.outfitStyle === 'gi_orange' || profile.outfitStyle === 'gi_purple';

  // Undershirt V-neck collar layer (shows blue/dark inner tee on orange gi!)
  const collarRing = new THREE.Mesh(
    createSculptedRingGeo(0.145, 0.032, 16, 0.72),
    palette.secondary
  );
  collarRing.position.set(0, 0.34, 0.015);
  collarRing.rotation.x = 0.2;
  chestPivot.add(collarRing);

  // V-chest undershirt triangle peek
  const vNeckGeo = createSculptedLoftGeo(
    [
      { y: 0.12, rx: 0.02, rz: 0.022 },
      { y: 0.26, rx: 0.095, rz: 0.028 },
      { y: 0.34, rx: 0.125, rz: 0.028 },
    ],
    6
  );
  const vNeck = new THREE.Mesh(vNeckGeo, palette.secondary);
  vNeck.position.set(0, 0.0, 0.148);
  chestPivot.add(vNeck);

  if (isSaiyanArmor) {
    // Sculpted Saiyan battle armor chestplate + white rib guards + shoulder pauldrons
    const plate = new THREE.Mesh(
      createSculptedSlabGeo(0.46, 0.28, 0.28, 0.032, 0.055),
      palette.trim
    );
    plate.position.set(0, 0.19, 0.02);
    chestPivot.add(plate);

    const chestStrapL = new THREE.Mesh(
      createSculptedSlabGeo(0.088, 0.14, 0.24, 0.015, 0.02),
      palette.trim
    );
    chestStrapL.position.set(-0.15, 0.34, 0.0);
    chestStrapL.rotation.z = 0.18;
    const chestStrapR = chestStrapL.clone();
    chestStrapR.position.x = 0.15;
    chestStrapR.rotation.z = -0.18;
    chestPivot.add(chestStrapL, chestStrapR);

    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(
        createSculptedSlabGeo(0.22, 0.06, 0.22, 0.018, 0.04),
        palette.trim
      );
      pauldron.position.set(side * 0.29, 0.31, 0);
      pauldron.rotation.z = -side * 0.32;
      chestPivot.add(pauldron);
    }
  } else if (isGi || profile.charId === 'goku' || profile.charId === 'gohan') {
    // Iconic martial gi lapel flaps + rear circular kanji crest patch (1000175847.png!)
    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(
        createSculptedSlabGeo(0.065, 0.28, 0.042, 0.01, 0.012),
        palette.primary
      );
      lapel.position.set(side * 0.095, 0.21, 0.16);
      lapel.rotation.set(-0.12, side * 0.16, side * 0.32);
      chestPivot.add(lapel);
    }

    // Back kanji emblem disc (visible from rear 3/4 player camera!)
    const crestTex = buildBackKanjiDiscTexture(profile.secondaryColor || '#1D4ED8');
    ownedTextures.push(crestTex);
    const crestMat = new THREE.MeshBasicMaterial({
      map: crestTex,
      transparent: true,
      alphaTest: 0.2,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const crestDisc = new THREE.Mesh(new THREE.CircleGeometry(0.118, 20), crestMat);
    crestDisc.position.set(0, 0.19, -0.182);
    crestDisc.rotation.y = Math.PI;
    crestDisc.userData.skipPvpOutline = true;
    chestPivot.add(crestDisc);
  } else if (charId === 'naruto' || profile.outfitStyle === 'naruto_track') {
    // High collar jacket trim
    const collar = new THREE.Mesh(
      createSculptedLoftGeo(
        [
          { y: 0.32, rx: 0.16, rz: 0.14 },
          { y: 0.4, rx: 0.175, rz: 0.15 },
        ],
        12
      ),
      palette.secondary
    );
    chestPivot.add(collar);
  }

  // Thick waist belt sash
  const beltMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: -0.055, rx: 0.228, rz: 0.172 },
        { y: 0.0, rx: 0.238, rz: 0.182 },
        { y: 0.055, rx: 0.226, rz: 0.17 },
      ],
      14
    ),
    palette.belt
  );
  beltMesh.position.y = 0.03;
  hipsPivot.add(beltMesh);

  // Flowing belt knot + trailing ribbon tails (reactive to movement & ki charge!)
  const beltKnotPivot = new THREE.Group();
  beltKnotPivot.position.set(0, 0.03, 0.185);
  const knotOrb = new THREE.Mesh(createSculptedOrbGeo(0.058, 0.048, 0.048, 8, 6), palette.belt);
  beltKnotPivot.add(knotOrb);
  const tailGeo = createSculptedSlabGeo(0.058, 0.22, 0.022, 0.008, 0.01);
  const tailL = new THREE.Mesh(tailGeo, palette.belt);
  tailL.position.set(-0.042, -0.11, 0.02);
  tailL.rotation.set(-0.18, 0, -0.22);
  const tailR = new THREE.Mesh(tailGeo, palette.belt);
  tailR.position.set(0.042, -0.105, 0.025);
  tailR.rotation.set(-0.15, 0, 0.26);
  beltKnotPivot.add(tailL, tailR);
  hipsPivot.add(beltKnotPivot);

  // Layered gi/tunic skirt flaps (real clearance so legs never clip!)
  const skirtFlaps: THREE.Object3D[] = [];
  const flapAngles = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
  for (let i = 0; i < flapAngles.length; i += 1) {
    const a = flapAngles[i];
    const isSide = i % 2 === 1;
    const flapPivot = new THREE.Group();
    flapPivot.position.set(Math.sin(a) * 0.17, 0.0, Math.cos(a) * 0.15);
    flapPivot.rotation.y = a;
    const flap = new THREE.Mesh(
      createSculptedSlabGeo(isSide ? 0.19 : 0.27, 0.18, 0.032, 0.009, 0.012),
      isSaiyanArmor ? palette.secondary : palette.primary
    );
    flap.position.set(0, -0.095, 0.018);
    flap.rotation.x = -0.18;
    flapPivot.add(flap);
    hipsPivot.add(flapPivot);
    skirtFlaps.push(flapPivot);
  }

  return { beltKnotPivot, skirtFlaps };
}

/**
 * Builds an articulated hero fighter rig exclusively for Choque Dimensional 3D / Práctica 3D.
 * Matches the visual density, silhouette, and cel-shaded anime language of `1000175847.png`
 * while keeping `semiChibiAnime3D.ts` (Torre/Salas) 100% untouched.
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
      ? 1.09
      : profile.bodyBuild === 'heroic_tall'
      ? 1.04
      : profile.bodyBuild === 'slender'
      ? 0.94
      : profile.bodyBuild === 'compact'
      ? 0.92
      : 1.0;

  const root = new THREE.Group();
  root.name = isPlayer ? 'pvp_hero_me' : 'pvp_hero_rival';

  const proceduralGroup = new THREE.Group();
  root.add(proceduralGroup);

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.64;
  proceduralGroup.add(bodyGroup);

  // Hips / pelvis pivot (origin of spine & legs)
  const hipsPivot = new THREE.Group();
  hipsPivot.name = 'hips_pivot';
  bodyGroup.add(hipsPivot);

  const pelvisMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: -0.1, rx: 0.19 * buildScale, rz: 0.14 },
        { y: 0.0, rx: 0.215 * buildScale, rz: 0.16 },
        { y: 0.09, rx: 0.19 * buildScale, rz: 0.145 },
      ],
      14
    ),
    palette.primary
  );
  hipsPivot.add(pelvisMesh);

  // Spine pivot (aliased as torsoGroup for full compatibility with pvpTechniqueChoreography.ts)
  const spinePivot = new THREE.Group();
  spinePivot.name = 'spine_pivot';
  spinePivot.position.y = 0.08;
  hipsPivot.add(spinePivot);

  // Crisp athletic waist
  const waistMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: 0.0, rx: 0.175 * buildScale, rz: 0.135 },
        { y: 0.14, rx: 0.205 * buildScale, rz: 0.155 },
        { y: 0.24, rx: 0.245 * buildScale, rz: 0.172 },
      ],
      14
    ),
    palette.primary
  );
  spinePivot.add(waistMesh);

  // Chest pivot (upper V-taper torso, shoulders, neck, muzzleAnchor)
  const chestPivot = new THREE.Group();
  chestPivot.name = 'chest_pivot';
  chestPivot.position.y = 0.2;
  spinePivot.add(chestPivot);

  const chestMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: -0.02, rx: 0.218 * buildScale, rz: 0.162 },
        { y: 0.12, rx: 0.278 * buildScale, rz: 0.186, zOff: 0.012 },
        { y: 0.26, rx: 0.292 * buildScale, rz: 0.178, zOff: 0.008 },
        { y: 0.35, rx: 0.19 * buildScale, rz: 0.14 },
      ],
      16
    ),
    palette.primary
  );
  chestPivot.add(chestMesh);

  // Trapezius & sculpted neck column
  const neckPivot = new THREE.Group();
  neckPivot.name = 'neck_pivot';
  neckPivot.position.set(0, 0.34, 0.008);
  chestPivot.add(neckPivot);

  const neckMesh = new THREE.Mesh(
    createSculptedLoftGeo(
      [
        { y: -0.02, rx: 0.115 * buildScale, rz: 0.1 },
        { y: 0.06, rx: 0.088, rz: 0.086 },
        { y: 0.13, rx: 0.082, rz: 0.082 },
      ],
      12
    ),
    palette.skin
  );
  neckPivot.add(neckMesh);

  // Head group (cranium, face mask, ears, hair, headAnchor)
  const headGroup = new THREE.Group();
  headGroup.name = 'head_group';
  headGroup.position.set(0, 0.34, 0.012);
  neckPivot.add(headGroup);

  const headGeo = createSculptedAnimeHeadGeo(profile.headShape || 'sharp_v');
  const headMesh = new THREE.Mesh(headGeo, palette.skin);
  headMesh.userData.pvpOutlineScale = 1.032;
  headGroup.add(headMesh);

  // Sculpted anime ears flanking skull
  const earGeo = createSculptedOrbGeo(0.042, 0.068, 0.032, 8, 6);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, palette.skinDark);
    ear.position.set(side * 0.258, 0.012, -0.01);
    ear.rotation.z = -side * 0.18;
    ear.userData.isAnimeFaceDetail = true;
    ear.userData.skipPvpOutline = true;
    headGroup.add(ear);
  }

  // Integrated anime face (curved eye planes, 3D brows, reactive mouths)
  const faceCtrl = buildPvpFighterFace3D({ profile, palette, preset });
  headGroup.add(faceCtrl.group);

  // Sculpted tapered-lock hair with damped secondary spring motion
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

  // Headgear accent (e.g. ninja headband if applicable)
  if (profile.headgear === 'headband') {
    const band = new THREE.Mesh(
      createSculptedRingGeo(0.252, 0.028, 22, 1.35),
      palette.secondary
    );
    band.position.set(0, 0.13, 0.01);
    headGroup.add(band);
  }

  // Layered clothing (collar, lapel/armor, back kanji patch, belt, skirt flaps)
  const { beltKnotPivot, skirtFlaps } = buildLayeredTorsoDetails(
    chestPivot,
    hipsPivot,
    profile,
    palette,
    charId,
    faceCtrl.ownedTextures
  );

  // Shared limb geometries (muscular taper matching 1000175847.png!)
  const deltoidGeo = createSculptedOrbGeo(0.118 * buildScale, 0.112 * buildScale, 0.106, 12, 8);
  const sleeveGeo = createSculptedLoftGeo(
    [
      { y: 0.04, rx: 0.105 * buildScale, rz: 0.102 * buildScale },
      { y: -0.09, rx: 0.125 * buildScale, rz: 0.12 * buildScale },
    ],
    10
  );
  const upperArmGeo = createSculptedLoftGeo(
    [
      { y: 0.02, rx: 0.088 * buildScale, rz: 0.086 * buildScale },
      { y: -0.14, rx: 0.095 * buildScale, rz: 0.092 * buildScale },
      { y: -0.28, rx: 0.072 * buildScale, rz: 0.07 * buildScale },
    ],
    10
  );
  const forearmGeo = createSculptedLoftGeo(
    [
      { y: 0.02, rx: 0.074 * buildScale, rz: 0.072 * buildScale },
      { y: -0.12, rx: 0.086 * buildScale, rz: 0.082 * buildScale },
      { y: -0.26, rx: 0.056 * buildScale, rz: 0.054 * buildScale },
    ],
    10
  );
  const wristbandGeo = createSculptedLoftGeo(
    [
      { y: 0.02, rx: 0.074 * buildScale, rz: 0.072 * buildScale },
      { y: -0.095, rx: 0.066 * buildScale, rz: 0.064 * buildScale },
    ],
    10
  );

  const isGloved = profile.outfitStyle === 'saiyan_armor';
  const hasShortSleeves =
    profile.outfitStyle === 'gi_orange' || profile.outfitStyle === 'gi_purple';

  function buildArm(side: -1 | 1): {
    shoulderPivot: THREE.Group;
    armPivot: THREE.Group;
    forearmPivot: THREE.Group;
    hand: PvpHandRig3D;
  } {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.305 * buildScale, 0.255, 0.0);
    chestPivot.add(shoulderPivot);

    const deltoid = new THREE.Mesh(
      deltoidGeo,
      hasShortSleeves ? palette.skin : palette.primary
    );
    shoulderPivot.add(deltoid);

    if (hasShortSleeves) {
      const sleeve = new THREE.Mesh(sleeveGeo, palette.primary);
      sleeve.position.y = 0.03;
      sleeve.rotation.z = side * 0.22;
      shoulderPivot.add(sleeve);
    }

    const armPivot = new THREE.Group();
    armPivot.name = side < 0 ? 'left_arm_pivot' : 'right_arm_pivot';
    shoulderPivot.add(armPivot);

    const upperArm = new THREE.Mesh(
      upperArmGeo,
      hasShortSleeves ? palette.skin : palette.primary
    );
    armPivot.add(upperArm);

    const forearmPivot = new THREE.Group();
    forearmPivot.name = side < 0 ? 'left_forearm_pivot' : 'right_forearm_pivot';
    forearmPivot.position.y = -0.26;
    armPivot.add(forearmPivot);

    const forearm = new THREE.Mesh(
      forearmGeo,
      isGloved ? palette.trim : palette.skin
    );
    forearmPivot.add(forearm);

    const wrist = new THREE.Mesh(
      wristbandGeo,
      isGloved ? palette.trim : palette.secondary
    );
    wrist.position.y = -0.185;
    forearmPivot.add(wrist);

    const hand = buildOrientableHand(side, palette.skin, palette.trim, isGloved);
    hand.pivot.position.y = -0.27;
    forearmPivot.add(hand.pivot);

    return { shoulderPivot, armPivot, forearmPivot, hand };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Hand weapon pivot (attaches cleanly to right hand for swordsmen)
  const handWeaponPivot = new THREE.Group();
  handWeaponPivot.position.set(0, -0.06, 0.04);
  rightArm.hand.pivot.add(handWeaponPivot);
  if (
    profile.handItem === 'katana' ||
    profile.handItem === 'great_sword' ||
    profile.handItem === 'dual_katana'
  ) {
    const blade = new THREE.Mesh(
      createSculptedBladeGeo(profile.handItem === 'great_sword' ? 0.96 : 0.82, 0.065, 0.035),
      palette.trim
    );
    blade.rotation.x = Math.PI * 0.45;
    handWeaponPivot.add(blade);
  }

  // Back gear pivot (cape, wings, halo, turtle shell)
  const backGearPivot = new THREE.Group();
  backGearPivot.position.set(0, 0.14, -0.19);
  chestPivot.add(backGearPivot);

  // Legs (muscular thighs, knee joints, shin/pants, detailed boots!)
  const thighGeo = createSculptedLoftGeo(
    [
      { y: 0.02, rx: 0.125 * buildScale, rz: 0.125 * buildScale },
      { y: -0.16, rx: 0.148 * buildScale, rz: 0.146 * buildScale },
      { y: -0.32, rx: 0.098 * buildScale, rz: 0.098 * buildScale },
    ],
    12
  );
  const shinGeo = createSculptedLoftGeo(
    [
      { y: 0.02, rx: 0.104 * buildScale, rz: 0.102 * buildScale },
      { y: -0.12, rx: 0.118 * buildScale, rz: 0.116 * buildScale },
      { y: -0.26, rx: 0.072 * buildScale, rz: 0.072 * buildScale },
    ],
    12
  );
  const bootCuffGeo = createSculptedLoftGeo(
    [
      { y: 0.04, rx: 0.088 * buildScale, rz: 0.088 * buildScale },
      { y: -0.12, rx: 0.082 * buildScale, rz: 0.084 * buildScale },
    ],
    10
  );

  function buildLeg(side: -1 | 1): {
    legPivot: THREE.Group;
    shinPivot: THREE.Group;
    footPivot: THREE.Group;
  } {
    const legPivot = new THREE.Group();
    legPivot.name = side < 0 ? 'left_leg_pivot' : 'right_leg_pivot';
    legPivot.position.set(side * 0.128 * buildScale, -0.06, 0);
    hipsPivot.add(legPivot);

    const thigh = new THREE.Mesh(
      thighGeo,
      profile.outfitStyle === 'saiyan_armor' ? palette.secondary : palette.primary
    );
    legPivot.add(thigh);

    const shinPivot = new THREE.Group();
    shinPivot.name = side < 0 ? 'left_shin_pivot' : 'right_shin_pivot';
    shinPivot.position.y = -0.31;
    legPivot.add(shinPivot);

    const shin = new THREE.Mesh(
      shinGeo,
      profile.outfitStyle === 'saiyan_armor' ? palette.secondary : palette.primary
    );
    shinPivot.add(shin);

    // Boot cuff + red/gold stripe + sculpted boot sole & toe
    const cuff = new THREE.Mesh(bootCuffGeo, palette.boots);
    cuff.position.y = -0.16;
    shinPivot.add(cuff);

    const bootTrim = new THREE.Mesh(
      createSculptedRingGeo(0.086 * buildScale, 0.015, 12, 0.8),
      isSaiyanTrim(profile) ? palette.trim : palette.primary
    );
    bootTrim.position.y = -0.135;
    shinPivot.add(bootTrim);

    const footPivot = new THREE.Group();
    footPivot.name = side < 0 ? 'left_foot_pivot' : 'right_foot_pivot';
    footPivot.position.set(0, -0.26, 0.02);
    shinPivot.add(footPivot);

    const bootBody = new THREE.Mesh(
      createSculptedSlabGeo(0.138 * buildScale, 0.086, 0.25, 0.022, 0.036),
      palette.boots
    );
    bootBody.position.set(0, -0.02, 0.055);
    footPivot.add(bootBody);

    return { legPivot, shinPivot, footPivot };
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Real world-space combat anchors (read after updateWorldMatrix each frame!)
  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.name = 'muzzleAnchor';
  muzzleAnchor.position.set(0, 0.08, 0.68);
  chestPivot.add(muzzleAnchor);

  const auraAnchor = new THREE.Object3D();
  auraAnchor.name = 'auraAnchor';
  auraAnchor.position.set(0, 0.12, 0);
  bodyGroup.add(auraAnchor);

  const headAnchor = new THREE.Object3D();
  headAnchor.name = 'headAnchor';
  headAnchor.position.set(0, 0.56, 0);
  headGroup.add(headAnchor);

  // Ground shadow & aura meshes (compatible with SemiChibiRig3D contract)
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
    opacity: 0.55,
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

  const auraShellMat = new THREE.MeshBasicMaterial({
    color: transformStyle.auraPrimaryHex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const auraShell = new THREE.Mesh(
    createSculptedOrbGeo(0.56, 0.85, 0.52, 12, 8),
    auraShellMat
  );
  auraShell.position.y = 0.96;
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

  // Apply selective BackSide cel-shaded ink outlines (strictly skips eyes/brows/mouths/marks!)
  if (!skipOutline) {
    const exclude = new Set<THREE.Object3D>([
      shadowMesh,
      auraRing,
      auraShell,
      chargeOrb,
    ]);
    applyPvpSelectiveOutline(bodyGroup, palette.outline, 1.036, exclude);
  }

  return {
    isPvpHeroRig: true,
    root,
    proceduralGroup,
    bodyGroup,
    torsoGroup: spinePivot, // Backward-compatible alias for pvpTechniqueChoreography.ts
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
    anchors: {
      muzzleAnchor,
      auraAnchor,
      headAnchor,
    },
    faceCtrl,
    hairCtrl,
    transformationPreset: preset,
    hitFlashElapsed: 0,
    wasHitFlashing: false,
    prevAuraPct: 0,
    hitFlashMat: new THREE.Color('#FF9F5A'),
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

function isSaiyanTrim(profile: ChibiVisualProfile): boolean {
  return profile.outfitStyle === 'saiyan_armor';
}

/**
 * Full procedural fighter animator for Choque Dimensional 3D / Práctica 3D.
 * Preserves crisp grounded contact, orientable fist/palm poses, reactive anime facial states,
 * damped secondary hair physics, and bounded ~80ms emissive hit-flash.
 */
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
  const isStaggered = (p.staggerTimer ?? 0) > 0.02 || (p.hitFlashTimer ?? 0) > 0.14;
  const isCasting = p.techCastPhase === 'windup' || p.techCastPhase === 'release';
  const castProg = THREE.MathUtils.clamp(p.techCastProgress ?? 0, 0, 1);

  // Align horizontal yaw strictly to facingAngle convention
  const yaw = typeof p.yaw === 'number' ? p.yaw : Math.PI * 0.5 - p.facingAngle;
  rig.root.rotation.y = yaw;

  // Reset base body heights/offsets
  rig.bodyGroup.position.set(0, 0.64 - (p.sinkY ?? 0), 0);
  rig.hipsPivot.rotation.set(0, 0, 0);
  rig.spinePivot.rotation.set(0, 0, 0);
  rig.chestPivot.rotation.set(0, 0, 0);
  rig.neckPivot.rotation.set(0, 0, 0);
  rig.headGroup.rotation.set(0, 0, 0);
  rig.leftFootPivot.rotation.set(0, 0, 0);
  rig.rightFootPivot.rotation.set(0, 0, 0);

  let mood: 'idle' | 'charge' | 'shout' | 'hitstun' | 'fierce' = 'fierce';
  let handPose: PvpHandPose = 'fist';
  let orbScale = 0;

  if (isStaggered) {
    // Hitstun recoil snap
    mood = 'hitstun';
    const w = Math.sin(t * 42) * 0.06;
    rig.bodyGroup.position.z = -0.08;
    rig.bodyGroup.position.y -= 0.05;
    rig.spinePivot.rotation.set(-0.34, w * 2, w);
    rig.chestPivot.rotation.set(-0.18, 0, 0);
    rig.headGroup.rotation.set(-0.28, w * 2.5, 0.12);
    rig.leftArmPivot.rotation.set(-0.45, 0.2, -0.82);
    rig.leftForearmPivot.rotation.set(-0.65, 0, 0);
    rig.rightArmPivot.rotation.set(-0.38, -0.2, 0.88);
    rig.rightForearmPivot.rotation.set(-0.72, 0, 0);
    rig.leftLegPivot.rotation.set(-0.36, 0, -0.14);
    rig.leftShinPivot.rotation.set(0.45, 0, 0);
    rig.rightLegPivot.rotation.set(0.28, 0, 0.16);
    rig.rightShinPivot.rotation.set(0.32, 0, 0);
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
        // Iconic side-hip Kamehameha charging stance
        rig.bodyGroup.position.y -= 0.08;
        rig.spinePivot.rotation.set(0.18, -0.58, -0.06);
        rig.chestPivot.rotation.set(0.08, -0.32, 0);
        rig.headGroup.rotation.set(-0.08, 0.78, 0);
        rig.leftArmPivot.rotation.set(-0.48, -0.55, -0.45);
        rig.leftForearmPivot.rotation.set(-1.12, 0.42, 0);
        rig.rightArmPivot.rotation.set(-0.22, -0.78, 0.36);
        rig.rightForearmPivot.rotation.set(-1.18, -0.36, 0);
        rig.leftLegPivot.rotation.set(-0.48, 0, -0.24);
        rig.leftShinPivot.rotation.set(0.54, 0, 0);
        rig.rightLegPivot.rotation.set(0.34, 0, 0.24);
        rig.rightShinPivot.rotation.set(0.38, 0, 0);
        orbScale = 0.75 + Math.sin(t * 28) * 0.14;
      } else {
        mood = 'shout';
        // Iconic double-palm thrust forward matching 1000175847.png!
        const recoil = Math.sin(t * 36) * 0.025;
        rig.bodyGroup.position.y -= 0.06;
        rig.bodyGroup.position.z = 0.06 - recoil;
        rig.spinePivot.rotation.set(0.32, 0, 0);
        rig.chestPivot.rotation.set(0.12, 0, 0);
        rig.headGroup.rotation.set(-0.24, 0, 0);
        rig.leftArmPivot.rotation.set(-1.42, 0.28, -0.14);
        rig.leftForearmPivot.rotation.set(-0.18, 0.22, 0);
        rig.rightArmPivot.rotation.set(-1.42, -0.28, 0.14);
        rig.rightForearmPivot.rotation.set(-0.18, -0.22, 0);
        rig.leftLegPivot.rotation.set(-0.42, 0, -0.22);
        rig.leftShinPivot.rotation.set(0.46, 0, 0);
        rig.rightLegPivot.rotation.set(0.48, 0, 0.22);
        rig.rightShinPivot.rotation.set(0.28, 0, 0);
        orbScale = Math.max(0, (1 - castProg) * 1.15);
      }
    } else if (isOrb) {
      handPose = 'palm';
      mood = p.techCastPhase === 'windup' ? 'charge' : 'shout';
      rig.spinePivot.rotation.set(p.techCastPhase === 'windup' ? -0.18 : 0.26, 0, 0);
      rig.headGroup.rotation.set(p.techCastPhase === 'windup' ? -0.35 : -0.12, 0, 0);
      const armPitch = p.techCastPhase === 'windup' ? -2.75 : -1.52;
      rig.leftArmPivot.rotation.set(armPitch, 0.18, -0.35);
      rig.leftForearmPivot.rotation.set(-0.22, 0, 0);
      rig.rightArmPivot.rotation.set(armPitch, -0.18, 0.35);
      rig.rightForearmPivot.rotation.set(-0.22, 0, 0);
      rig.leftLegPivot.rotation.set(-0.26, 0, -0.22);
      rig.leftShinPivot.rotation.set(0.32, 0, 0);
      rig.rightLegPivot.rotation.set(0.22, 0, 0.22);
      rig.rightShinPivot.rotation.set(0.24, 0, 0);
      orbScale = 1.1 + Math.sin(t * 24) * 0.16;
    } else {
      // Rapid melee flurry / slash pose
      handPose = 'fist';
      mood = 'shout';
      const flurry = Math.sin(t * 48);
      rig.bodyGroup.position.y -= 0.05;
      rig.spinePivot.rotation.set(0.26, flurry * 0.26, 0);
      rig.headGroup.rotation.set(-0.18, -flurry * 0.18, 0);
      rig.leftArmPivot.rotation.set(-1.26 + flurry * 0.56, 0.12, -0.22);
      rig.leftForearmPivot.rotation.set(-0.34, 0, 0);
      rig.rightArmPivot.rotation.set(-1.26 - flurry * 0.56, -0.12, 0.22);
      rig.rightForearmPivot.rotation.set(-0.34, 0, 0);
      rig.leftLegPivot.rotation.set(-0.38, 0, -0.18);
      rig.leftShinPivot.rotation.set(0.42, 0, 0);
      rig.rightLegPivot.rotation.set(0.34, 0, 0.18);
      rig.rightShinPivot.rotation.set(0.26, 0, 0);
    }
  } else if (isCharging) {
    // Iconic deep Ki-charge brace with tense forward lean & tremor vibration
    mood = 'charge';
    handPose = 'fist';
    const shakeX = Math.sin(t * 64) * 0.016;
    const shakeZ = Math.cos(t * 58) * 0.014;
    rig.bodyGroup.position.x = shakeX;
    rig.bodyGroup.position.z = shakeZ;
    rig.bodyGroup.position.y -= 0.11 + Math.abs(Math.sin(t * 16)) * 0.025;
    rig.spinePivot.rotation.set(0.29, 0, Math.sin(t * 32) * 0.025);
    rig.chestPivot.rotation.set(0.08, 0, 0);
    rig.headGroup.rotation.set(-0.24, 0, 0);
    rig.leftArmPivot.rotation.set(-0.56, 0.42, -0.68);
    rig.leftForearmPivot.rotation.set(-1.18, 0.32, 0);
    rig.rightArmPivot.rotation.set(-0.56, -0.42, 0.68);
    rig.rightForearmPivot.rotation.set(-1.18, -0.32, 0);
    rig.leftLegPivot.rotation.set(-0.52, 0, -0.32);
    rig.leftShinPivot.rotation.set(0.64, 0, 0);
    rig.rightLegPivot.rotation.set(-0.48, 0, 0.32);
    rig.rightShinPivot.rotation.set(0.58, 0, 0);
  } else if (isDashing) {
    mood = 'fierce';
    handPose = 'fist';
    rig.bodyGroup.position.y -= 0.08;
    rig.spinePivot.rotation.set(0.46, 0, 0);
    rig.headGroup.rotation.set(-0.34, 0, 0);
    rig.leftArmPivot.rotation.set(0.68, 0, -0.34);
    rig.leftForearmPivot.rotation.set(-0.38, 0, 0);
    rig.rightArmPivot.rotation.set(0.62, 0, 0.34);
    rig.rightForearmPivot.rotation.set(-0.42, 0, 0);
    rig.leftLegPivot.rotation.set(-0.62, 0, -0.14);
    rig.leftShinPivot.rotation.set(0.58, 0, 0);
    rig.rightLegPivot.rotation.set(0.48, 0, 0.14);
    rig.rightShinPivot.rotation.set(0.35, 0, 0);
  } else if (isMoving) {
    mood = 'fierce';
    handPose = 'fist';
    const w = p.walkPhase;
    const stride = Math.sin(w);
    const bounce = Math.abs(stride) * 0.045;
    rig.bodyGroup.position.y -= 0.04 - bounce;
    rig.spinePivot.rotation.set(0.22, stride * 0.14, 0);
    rig.headGroup.rotation.set(-0.14, -stride * 0.1, 0);
    rig.leftLegPivot.rotation.set(stride * 0.68, 0, -0.08);
    rig.leftShinPivot.rotation.set(Math.max(0.08, -stride * 0.55 + 0.25), 0, 0);
    rig.rightLegPivot.rotation.set(-stride * 0.68, 0, 0.08);
    rig.rightShinPivot.rotation.set(Math.max(0.08, stride * 0.55 + 0.25), 0, 0);
    rig.leftArmPivot.rotation.set(-stride * 0.62 - 0.18, 0, -0.22);
    rig.leftForearmPivot.rotation.set(-0.68, 0, 0);
    rig.rightArmPivot.rotation.set(stride * 0.62 - 0.18, 0, 0.22);
    rig.rightForearmPivot.rotation.set(-0.68, 0, 0);
  } else {
    // Grounded martial-arts combat idle stance (ready, wide base, slight breathing)
    mood = 'idle';
    handPose = 'fist';
    const breathe = Math.sin(t * 2.8);
    rig.bodyGroup.position.y -= 0.035 + breathe * 0.014;
    rig.spinePivot.rotation.set(0.11 + breathe * 0.018, 0.14, 0);
    rig.chestPivot.rotation.set(0.03 + breathe * 0.015, 0.06, 0);
    rig.headGroup.rotation.set(-0.08, -0.18, 0);
    rig.leftArmPivot.rotation.set(-0.66, 0.28, -0.34);
    rig.leftForearmPivot.rotation.set(-1.12, 0.18, 0);
    rig.rightArmPivot.rotation.set(-0.42, -0.28, 0.36);
    rig.rightForearmPivot.rotation.set(-0.98, -0.18, 0);
    rig.leftLegPivot.rotation.set(-0.22, 0, -0.22);
    rig.leftShinPivot.rotation.set(0.28, 0, 0);
    rig.rightLegPivot.rotation.set(0.16, 0, 0.22);
    rig.rightShinPivot.rotation.set(0.22, 0, 0);
  }

  // Update hand poses cleanly (fist vs open palm)
  rig.leftHand.setPose(handPose);
  rig.rightHand.setPose(handPose);

  // Update reactive anime eyes, 3D brows, and mouth shape
  rig.faceCtrl.setExpression(mood, t);

  // Secondary cloth motion on belt ribbon & skirt flaps
  const flare = isCharging ? 0.34 + Math.sin(t * 24) * 0.08 : isDashing ? 0.24 : 0.06 + Math.sin(t * 3.4) * 0.025;
  rig.beltKnotPivot.rotation.x = isDashing ? 0.55 : isCharging ? 0.42 + Math.sin(t * 22) * 0.12 : 0.12 + Math.sin(t * 4.1) * 0.04;
  for (let i = 0; i < rig.skirtFlaps.length; i += 1) {
    rig.skirtFlaps[i].rotation.x = -flare * (i === 2 ? 1.15 : 0.85);
  }

  // Charge orb right at muzzleAnchor
  if (orbScale > 0.02) {
    rig.chargeOrb.visible = true;
    rig.chargeOrb.scale.setScalar(orbScale);
    const oMat = rig.chargeOrb.material as THREE.MeshBasicMaterial;
    oMat.color.set(p.techAccentColor || '#7DD3FC');
    oMat.opacity = 0.82;
  } else {
    rig.chargeOrb.visible = false;
  }

  // Update damped hair secondary motion (with strict anti-interpenetration clamps)
  rig.hairCtrl.updateSecondaryMotion(
    dt,
    t,
    p.worldX ?? rig.root.position.x,
    p.worldZ ?? rig.root.position.z,
    yaw,
    isCharging,
    isDashing,
    isStaggered
  );

  // Controlled ~80ms emissive hit-flash (no full-white blowout!)
  updatePvpFighterEmissiveFlash(rig, dt, {
    hitFlashTimer: p.hitFlashTimer ?? 0,
    guardFlashTimer: p.justDodgeFlashTimer ?? 0,
    isChargingKi: isCharging,
    transformTimer: p.transformTimer ?? 0,
    transformColor: p.transformColor,
    isCrit: p.isCritHit,
  });

  // Update world matrices so muzzleAnchor / auraAnchor / headAnchor stay exact
  rig.root.updateMatrixWorld(true);
}
