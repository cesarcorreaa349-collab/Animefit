import * as THREE from 'three';
import type {
  ChibiEyeShape,
  ChibiFacialMark,
  ChibiVisualProfile,
} from '../data/roomVisualCatalog';
import type {
  PvpFaceController,
  PvpMaterialPalette,
  PvpMouthState,
  PvpTransformationPreset,
} from './pvpFighterMaterials3D';
import { createSculptedSlabGeo } from './semiChibiAnime3D';

function flagFaceDetail(obj: THREE.Object3D): void {
  obj.userData.isAnimeFaceDetail = true;
  obj.userData.skipPvpOutline = true;
}

/**
 * Generates a crisp procedural shōnen anime eye DataTexture (128x64, SRGBColorSpace).
 * No external images, no HTML <canvas> elements.
 */
function buildAnimeEyeDataTexture(
  side: 'left' | 'right',
  irisHex: string,
  eyeShape: ChibiEyeShape,
  preset: PvpTransformationPreset
): THREE.DataTexture {
  const width = 128;
  const height = 64;
  const data = new Uint8Array(width * height * 4);

  const irisColor = new THREE.Color(
    preset === 'instinct'
      ? '#CBD5E1'
      : preset === 'ssj_blue'
      ? '#38BDF8'
      : preset === 'ssj'
      ? '#14B8A6'
      : irisHex || '#1E293B'
  );
  const irisBright = irisColor.clone().offsetHSL(0, 0.08, 0.24);
  const irisDeep = irisColor.clone().multiplyScalar(0.38);

  const slant =
    eyeShape === 'fierce' || eyeShape === 'demon'
      ? 0.24
      : eyeShape === 'cool'
      ? 0.14
      : eyeShape === 'deadpan'
      ? 0.04
      : eyeShape === 'wide'
      ? -0.06
      : 0.16;
  const openH =
    eyeShape === 'wide'
      ? 0.84
      : eyeShape === 'cool' || eyeShape === 'deadpan'
      ? 0.56
      : eyeShape === 'fierce'
      ? 0.68
      : 0.74;

  // Inner corner towards center of face (left eye has inner on +X; right eye has inner on -X)
  for (let py = 0; py < height; py += 1) {
    // v: 0 bottom, 1 top
    const v = py / (height - 1);
    for (let px = 0; px < width; px += 1) {
      const uRaw = px / (width - 1);
      // Canonical coordinate: tx in [-1, 1] where -1 is inner corner (nose side), +1 is outer corner
      const tx = side === 'left' ? 1 - uRaw * 2 : uRaw * 2 - 1;
      const ty = v * 2 - 1;

      const idx = (py * width + px) * 4;

      // Almond contour tilted upward on outer corner (shōnen determination)
      const tiltOffset = tx * slant;
      const yCentered = ty - tiltOffset;

      const archTop = openH * Math.pow(Math.max(0, 1 - Math.pow(tx * 0.98, 2)), 0.58);
      const archBot = -openH * 0.78 * Math.pow(Math.max(0, 1 - Math.pow(tx * 1.02, 2)), 0.68);
      const inEyeX = tx > -0.94 && tx < 0.96;
      const insideSclera = inEyeX && yCentered <= archTop && yCentered >= archBot;

      // Thick expressive upper anime eyelash ink band
      const upperLashThick =
        0.19 + Math.max(0, tx) * 0.12 + (eyeShape === 'fierce' ? 0.04 : 0);
      const onUpperLash =
        inEyeX &&
        yCentered > archTop - upperLashThick &&
        yCentered <= archTop + 0.11;

      // Crisp thin lower lid crease
      const onLowerLid =
        tx > -0.68 &&
        tx < 0.84 &&
        yCentered < archBot + 0.065 &&
        yCentered >= archBot - 0.035;

      // Winged outer lash tip
      const outerWing =
        tx >= 0.86 &&
        tx <= 1.02 &&
        yCentered >= archTop - 0.06 &&
        yCentered <= archTop + 0.15;

      if (onUpperLash || outerWing) {
        data[idx] = 10;
        data[idx + 1] = 12;
        data[idx + 2] = 20;
        data[idx + 3] = 255;
        continue;
      }

      if (onLowerLid) {
        data[idx] = 24;
        data[idx + 1] = 26;
        data[idx + 2] = 36;
        data[idx + 3] = 235;
        continue;
      }

      if (!insideSclera) {
        data[idx] = 0;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
        data[idx + 3] = 0;
        continue;
      }

      // Base sclera with subtle cool upper lid shadow
      const lidShadow = THREE.MathUtils.clamp((archTop - yCentered) / 0.34, 0, 1);
      let r = THREE.MathUtils.lerp(0.84, 0.99, lidShadow);
      let g = THREE.MathUtils.lerp(0.86, 0.99, lidShadow);
      let b = THREE.MathUtils.lerp(0.92, 1.0, lidShadow);

      // Slanted oval anime iris centered slightly toward inner gaze
      const ix = (tx + 0.06) / 0.44;
      const iy = (yCentered + 0.04) / 0.62;
      const iDist = Math.hypot(ix, iy);

      if (iDist <= 1.0) {
        const irisT = THREE.MathUtils.clamp(1 - (iy * 0.5 + 0.5), 0, 1);
        r = THREE.MathUtils.lerp(irisDeep.r, irisColor.r, THREE.MathUtils.clamp(irisT * 1.15, 0, 1));
        g = THREE.MathUtils.lerp(irisDeep.g, irisColor.g, THREE.MathUtils.clamp(irisT * 1.15, 0, 1));
        b = THREE.MathUtils.lerp(irisDeep.b, irisColor.b, THREE.MathUtils.clamp(irisT * 1.15, 0, 1));

        // Bright lower crescent glow inside iris
        if (iy < -0.18 && iDist < 0.86) {
          const glow = THREE.MathUtils.clamp((-iy - 0.18) * 1.6, 0, 1);
          r = THREE.MathUtils.lerp(r, irisBright.r, glow * 0.72);
          g = THREE.MathUtils.lerp(g, irisBright.g, glow * 0.72);
          b = THREE.MathUtils.lerp(b, irisBright.b, glow * 0.72);
        }

        // Bold dark outer limbal ring around iris
        if (iDist > 0.82) {
          r *= 0.22;
          g *= 0.22;
          b *= 0.26;
        }

        // Sharp dark pupil (slit for demon, tight heroic core otherwise)
        const pRx = eyeShape === 'demon' ? 0.18 : 0.36;
        const pRy = eyeShape === 'demon' ? 0.72 : 0.48;
        const pDist = Math.hypot(ix / pRx, (iy + 0.04) / pRy);
        if (pDist < 1.0) {
          r = 0.04;
          g = 0.04;
          b = 0.08;
        }

        // Tiny crisp primary catchlight (upper inner)
        const hl1 = Math.hypot((ix + 0.38) / 0.24, (iy - 0.34) / 0.22);
        // Tiny secondary gleam (lower outer)
        const hl2 = Math.hypot((ix - 0.36) / 0.13, (iy + 0.44) / 0.12);
        if (hl1 < 1.0 || hl2 < 1.0) {
          r = 1.0;
          g = 1.0;
          b = 1.0;
        }
      }

      data[idx] = Math.round(THREE.MathUtils.clamp(r, 0, 1) * 255);
      data[idx + 1] = Math.round(THREE.MathUtils.clamp(g, 0, 1) * 255);
      data[idx + 2] = Math.round(THREE.MathUtils.clamp(b, 0, 1) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Curved thin plane that hugs the front contour of the anime skull
 * eliminating button-sphere floating and Z-fighting.
 */
function createCurvedEyePlaneGeo(width: number, height: number, curveDepth = 0.028): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 6, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const hw = width * 0.5;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const nx = x / Math.max(0.001, hw);
    pos.setZ(i, -nx * nx * curveDepth);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildMouthSet(
  inkMat: THREE.MeshBasicMaterial,
  cavityMat: THREE.MeshBasicMaterial,
  teethMat: THREE.MeshBasicMaterial,
  tongueMat: THREE.MeshBasicMaterial
): Record<PvpMouthState, THREE.Object3D> {
  // IDLE: calm confident smirk line
  const idle = new THREE.Group();
  const smirkShape = new THREE.Shape();
  smirkShape.moveTo(-0.048, 0.002);
  smirkShape.quadraticCurveTo(0.0, -0.011, 0.052, 0.007);
  smirkShape.lineTo(0.052, 0.001);
  smirkShape.quadraticCurveTo(0.0, -0.019, -0.048, -0.004);
  smirkShape.closePath();
  const idleMesh = new THREE.Mesh(new THREE.ShapeGeometry(smirkShape, 8), inkMat);
  flagFaceDetail(idleMesh);
  idle.add(idleMesh);
  flagFaceDetail(idle);

  // CHARGE: fierce clenched teeth grit bar
  const charge = new THREE.Group();
  const gritOuter = new THREE.Mesh(new THREE.PlaneGeometry(0.118, 0.036), inkMat);
  const gritTeeth = new THREE.Mesh(new THREE.PlaneGeometry(0.104, 0.024), teethMat);
  gritTeeth.position.z = 0.001;
  const gritLine = new THREE.Mesh(new THREE.PlaneGeometry(0.098, 0.0045), inkMat);
  gritLine.position.z = 0.002;
  charge.add(gritOuter, gritTeeth, gritLine);
  charge.traverse(flagFaceDetail);
  charge.visible = false;

  // SHOUT: dynamic wide-open battle yell
  const shout = new THREE.Group();
  const sShape = new THREE.Shape();
  sShape.moveTo(-0.068, 0.032);
  sShape.quadraticCurveTo(0, 0.042, 0.068, 0.032);
  sShape.quadraticCurveTo(0.072, -0.036, 0.0, -0.048);
  sShape.quadraticCurveTo(-0.072, -0.036, -0.068, 0.032);
  const shoutBg = new THREE.Mesh(new THREE.ShapeGeometry(sShape, 10), cavityMat);
  const topTeeth = new THREE.Mesh(new THREE.PlaneGeometry(0.108, 0.016), teethMat);
  topTeeth.position.set(0, 0.02, 0.002);
  const botTeeth = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.011), teethMat);
  botTeeth.position.set(0, -0.029, 0.002);
  const tongue = new THREE.Mesh(new THREE.CircleGeometry(0.032, 10, 0, Math.PI), tongueMat);
  tongue.scale.set(1.2, 0.55, 1);
  tongue.position.set(0, -0.024, 0.0015);
  shout.add(shoutBg, topTeeth, botTeeth, tongue);
  shout.traverse(flagFaceDetail);
  shout.visible = false;

  // HITSTUN: strained wince oval
  const hitstun = new THREE.Group();
  const wShape = new THREE.Shape();
  wShape.moveTo(-0.056, 0.018);
  wShape.quadraticCurveTo(0, 0.004, 0.056, 0.02);
  wShape.quadraticCurveTo(0.06, -0.022, 0, -0.03);
  wShape.quadraticCurveTo(-0.06, -0.022, -0.056, 0.018);
  const wBg = new THREE.Mesh(new THREE.ShapeGeometry(wShape, 8), cavityMat);
  const wTeeth = new THREE.Mesh(new THREE.PlaneGeometry(0.084, 0.012), teethMat);
  wTeeth.position.set(0, 0.002, 0.002);
  hitstun.add(wBg, wTeeth);
  hitstun.traverse(flagFaceDetail);
  hitstun.visible = false;

  return { idle, charge, shout, hitstun };
}

function addFacialMarkDetails(
  parent: THREE.Group,
  mark: ChibiFacialMark,
  inkMat: THREE.MeshBasicMaterial,
  accentHex: string
): void {
  if (!mark || mark === 'none') return;

  if (mark === 'whiskers' || mark === 'kurama_whiskers') {
    const whiskerGeo = new THREE.PlaneGeometry(0.058, 0.0065);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i += 1) {
        const w = new THREE.Mesh(whiskerGeo, inkMat);
        w.position.set(side * 0.145, -0.028 - i * 0.022, 0.195);
        w.rotation.y = side * 0.42;
        w.rotation.z = side * (i - 1) * 0.14;
        flagFaceDetail(w);
        parent.add(w);
      }
    }
    return;
  }

  if (mark === 'scar' || mark === 'eye_scar' || mark === 'zoro_scar' || mark === 'kakashi_scar') {
    const sMat = new THREE.MeshBasicMaterial({ color: '#991B1B', polygonOffset: true, polygonOffsetFactor: -3 });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.125), sMat);
    s.position.set(mark === 'zoro_scar' ? -0.092 : 0.088, 0.036, 0.228);
    s.rotation.z = -0.14;
    flagFaceDetail(s);
    parent.add(s);
    return;
  }

  if (mark === 'luffy_scar') {
    const sMat = new THREE.MeshBasicMaterial({ color: '#7F1D1D', polygonOffset: true, polygonOffsetFactor: -3 });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.048, 0.01), sMat);
    s.position.set(-0.088, -0.016, 0.225);
    s.rotation.z = -0.08;
    flagFaceDetail(s);
    parent.add(s);
    return;
  }

  if (mark === 'majin_m') {
    const mShape = new THREE.Shape();
    mShape.moveTo(-0.045, -0.01);
    mShape.lineTo(-0.026, 0.038);
    mShape.lineTo(0, 0.008);
    mShape.lineTo(0.026, 0.038);
    mShape.lineTo(0.045, -0.01);
    mShape.lineTo(0.034, -0.01);
    mShape.lineTo(0.022, 0.018);
    mShape.lineTo(0, -0.008);
    mShape.lineTo(-0.022, 0.018);
    mShape.lineTo(-0.034, -0.01);
    mShape.closePath();
    const mMesh = new THREE.Mesh(new THREE.ShapeGeometry(mShape), inkMat);
    mMesh.position.set(0, 0.135, 0.232);
    flagFaceDetail(mMesh);
    parent.add(mMesh);
    return;
  }

  if (mark === 'sukuna') {
    const mMat = new THREE.MeshBasicMaterial({ color: '#111827', polygonOffset: true, polygonOffsetFactor: -3 });
    for (const side of [-1, 1]) {
      const band = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.009), mMat);
      band.position.set(side * 0.11, -0.018, 0.22);
      band.rotation.y = side * 0.34;
      band.rotation.z = side * -0.18;
      flagFaceDetail(band);
      parent.add(band);
    }
    return;
  }

  if (mark === 'todoroki_burn') {
    const bMat = new THREE.MeshBasicMaterial({
      color: '#B91C1C',
      transparent: true,
      opacity: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    const patch = new THREE.Mesh(new THREE.CircleGeometry(0.066, 10), bMat);
    patch.scale.set(0.95, 0.72, 1);
    patch.position.set(-0.088, 0.056, 0.222);
    patch.rotation.y = -0.26;
    flagFaceDetail(patch);
    parent.add(patch);
    return;
  }

  if (mark === 'third_eye') {
    const eMat = new THREE.MeshBasicMaterial({ color: accentHex || '#FACC15', polygonOffset: true, polygonOffsetFactor: -3 });
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.022, 8), eMat);
    eye.scale.set(0.65, 1.35, 1);
    eye.position.set(0, 0.132, 0.232);
    flagFaceDetail(eye);
    parent.add(eye);
  }
}

/**
 * Builds the integrated anime face rig (curved almond eye planes with sharp iris/pupils,
 * 3D angled brows, wedge nose shadow, reactive mouth set, and signature marks).
 * Every piece carries `userData.isAnimeFaceDetail = true` to stay excluded from ink outlines.
 */
export function buildPvpFighterFace3D(params: {
  profile: ChibiVisualProfile;
  palette: PvpMaterialPalette;
  preset: PvpTransformationPreset;
}): PvpFaceController {
  const { profile, palette, preset } = params;
  const group = new THREE.Group();
  group.name = 'pvp_anime_face';

  const ownedTextures: THREE.Texture[] = [];

  const eyeShape: ChibiEyeShape = profile.eyeShape || 'fierce';
  const leftTex = buildAnimeEyeDataTexture('left', profile.eyeColor, eyeShape, preset);
  const rightTex = buildAnimeEyeDataTexture('right', profile.eyeColor, eyeShape, preset);
  ownedTextures.push(leftTex, rightTex);

  const eyeGeo = createCurvedEyePlaneGeo(0.118, 0.082, 0.024);

  const leftEyeMat = new THREE.MeshBasicMaterial({
    map: leftTex,
    transparent: true,
    alphaTest: 0.22,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const rightEyeMat = new THREE.MeshBasicMaterial({
    map: rightTex,
    transparent: true,
    alphaTest: 0.22,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  const eyeLeftMesh = new THREE.Mesh(eyeGeo, leftEyeMat);
  eyeLeftMesh.position.set(-0.086, 0.032, 0.228);
  eyeLeftMesh.rotation.y = -0.24;
  flagFaceDetail(eyeLeftMesh);

  const eyeRightMesh = new THREE.Mesh(eyeGeo, rightEyeMat);
  eyeRightMesh.position.set(0.086, 0.032, 0.228);
  eyeRightMesh.rotation.y = 0.24;
  flagFaceDetail(eyeRightMesh);
  group.add(eyeLeftMesh, eyeRightMesh);

  // Expressive 3D angled brows sitting just proud of brow ridge
  const browColor =
    preset === 'ssj'
      ? '#EAB308'
      : preset === 'ssj_blue'
      ? '#0284C7'
      : preset === 'instinct'
      ? '#CBD5E1'
      : profile.hairColor || '#111827';
  const browMat = new THREE.MeshBasicMaterial({ color: browColor });
  const browGeo = createSculptedSlabGeo(0.132, 0.022, 0.018, 0.004, 0.004);

  const leftBrow = new THREE.Mesh(browGeo, browMat);
  leftBrow.position.set(-0.09, 0.088, 0.236);
  leftBrow.rotation.set(0.06, -0.22, -0.24);
  flagFaceDetail(leftBrow);

  const rightBrow = new THREE.Mesh(browGeo, browMat);
  rightBrow.position.set(0.09, 0.088, 0.236);
  rightBrow.rotation.set(0.06, 0.22, 0.24);
  flagFaceDetail(rightBrow);

  if (profile.facialMark !== 'no_brow_ssj3') {
    group.add(leftBrow, rightBrow);
  }

  // Subtle sculpted anime nose bridge / wedge
  const noseGeo = new THREE.ConeGeometry(0.022, 0.056, 3);
  noseGeo.rotateX(Math.PI * 0.42);
  const noseMesh = new THREE.Mesh(noseGeo, palette.skinDark);
  noseMesh.position.set(0, -0.024, 0.242);
  noseMesh.scale.set(0.85, 1.0, 0.72);
  flagFaceDetail(noseMesh);
  group.add(noseMesh);

  // Pre-built reactive mouths (zero geometry allocation in render loop)
  const inkMat = new THREE.MeshBasicMaterial({
    color: '#111827',
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const cavityMat = new THREE.MeshBasicMaterial({
    color: '#450A0A',
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const teethMat = new THREE.MeshBasicMaterial({
    color: '#F8FAFC',
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
  const tongueMat = new THREE.MeshBasicMaterial({
    color: '#E11D48',
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });

  const mouths = buildMouthSet(inkMat, cavityMat, teethMat, tongueMat);
  Object.values(mouths).forEach((m) => {
    m.position.set(0, -0.106, 0.214);
    m.rotation.x = 0.06;
    group.add(m);
  });

  // Signature facial marks (scars, whiskers, Sukuna, Majin M, etc.)
  addFacialMarkDetails(group, profile.facialMark, inkMat, profile.auraColor);

  let currentMouth: PvpMouthState = 'idle';

  const setMouth = (state: PvpMouthState) => {
    if (currentMouth === state) return;
    currentMouth = state;
    mouths.idle.visible = state === 'idle';
    mouths.charge.visible = state === 'charge';
    mouths.shout.visible = state === 'shout';
    mouths.hitstun.visible = state === 'hitstun';
  };

  const setExpression = (
    mood: 'idle' | 'charge' | 'shout' | 'hitstun' | 'fierce',
    time: number
  ) => {
    // Periodic natural blink when calm (never during charge/shout/hitstun)
    const blinkCycle = time % 4.3;
    const isBlinking = mood === 'idle' && blinkCycle > 4.18;
    eyeLeftMesh.scale.y = isBlinking ? 0.14 : mood === 'hitstun' ? 0.62 : mood === 'charge' ? 0.88 : 1.0;
    eyeRightMesh.scale.y = eyeLeftMesh.scale.y;

    if (mood === 'shout') {
      leftBrow.rotation.z = -0.44;
      rightBrow.rotation.z = 0.44;
      leftBrow.position.y = 0.082;
      rightBrow.position.y = 0.082;
      setMouth('shout');
      return;
    }

    if (mood === 'charge') {
      leftBrow.rotation.z = -0.38;
      rightBrow.rotation.z = 0.38;
      leftBrow.position.y = 0.079;
      rightBrow.position.y = 0.079;
      setMouth('charge');
      return;
    }

    if (mood === 'hitstun') {
      leftBrow.rotation.z = 0.22;
      rightBrow.rotation.z = -0.22;
      leftBrow.position.y = 0.094;
      rightBrow.position.y = 0.094;
      setMouth('hitstun');
      return;
    }

    if (mood === 'fierce') {
      leftBrow.rotation.z = -0.31;
      rightBrow.rotation.z = 0.31;
      leftBrow.position.y = 0.084;
      rightBrow.position.y = 0.084;
      setMouth('idle');
      return;
    }

    leftBrow.rotation.z = -0.22;
    rightBrow.rotation.z = 0.22;
    leftBrow.position.y = 0.088;
    rightBrow.position.y = 0.088;
    setMouth('idle');
  };

  return {
    group,
    leftBrow,
    rightBrow,
    eyeLeftMesh,
    eyeRightMesh,
    mouths,
    get currentMouth() {
      return currentMouth;
    },
    ownedTextures,
    setMouth,
    setExpression,
  };
}
