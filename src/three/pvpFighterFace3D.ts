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
 * Generates crisp, expressive chibi-anime eyes (160x96 DataTexture, SRGBColorSpace)
 * tailored to `1000175847.png`: large almond expressive sclera, bold dark upper eyelash,
 * gradient glowing iris, sharp pupil, and clean anime highlights (zero button eyes).
 */
function buildChibiEyeDataTexture(
  side: 'left' | 'right',
  irisHex: string,
  eyeShape: ChibiEyeShape,
  preset: PvpTransformationPreset
): THREE.DataTexture {
  const width = 160;
  const height = 96;
  const data = new Uint8Array(width * height * 4);

  const irisColor = new THREE.Color(
    preset === 'instinct'
      ? '#CBD5E1'
      : preset === 'ssj_blue'
      ? '#0EA5E9'
      : preset === 'ssj'
      ? '#10B981'
      : irisHex || '#1E293B'
  );
  const irisGlow = irisColor.clone().offsetHSL(0, 0.12, 0.28);
  const irisDeep = irisColor.clone().multiplyScalar(0.32);

  const slant =
    eyeShape === 'fierce' || eyeShape === 'demon'
      ? 0.2
      : eyeShape === 'cool'
      ? 0.12
      : eyeShape === 'deadpan'
      ? 0.02
      : eyeShape === 'wide'
      ? -0.05
      : 0.13;
  // Slightly taller/expressive chibi anime proportions
  const openH =
    eyeShape === 'wide'
      ? 0.88
      : eyeShape === 'cool' || eyeShape === 'deadpan'
      ? 0.62
      : eyeShape === 'fierce'
      ? 0.74
      : 0.8;

  for (let py = 0; py < height; py += 1) {
    const v = py / (height - 1);
    for (let px = 0; px < width; px += 1) {
      const uRaw = px / (width - 1);
      // tx: -1 inner corner (nose), +1 outer corner
      const tx = side === 'left' ? 1 - uRaw * 2 : uRaw * 2 - 1;
      const ty = v * 2 - 1;
      const idx = (py * width + px) * 4;

      const yC = ty - tx * slant;
      const archTop = openH * Math.pow(Math.max(0, 1 - Math.pow(tx * 0.96, 2)), 0.56);
      const archBot = -openH * 0.84 * Math.pow(Math.max(0, 1 - Math.pow(tx * 1.0, 2)), 0.66);
      const inX = tx > -0.94 && tx < 0.96;
      const inSclera = inX && yC <= archTop && yC >= archBot;

      const upperThick = 0.2 + Math.max(0, tx) * 0.11;
      const onUpper = inX && yC > archTop - upperThick && yC <= archTop + 0.12;
      const onWing = tx >= 0.85 && tx <= 1.02 && yC >= archTop - 0.08 && yC <= archTop + 0.16;
      const onLower = tx > -0.68 && tx < 0.86 && yC < archBot + 0.065 && yC >= archBot - 0.04;

      if (onUpper || onWing) {
        data[idx] = 8;
        data[idx + 1] = 10;
        data[idx + 2] = 18;
        data[idx + 3] = 255;
        continue;
      }
      if (onLower) {
        data[idx] = 20;
        data[idx + 1] = 22;
        data[idx + 2] = 32;
        data[idx + 3] = 240;
        continue;
      }
      if (!inSclera) {
        data[idx + 3] = 0;
        continue;
      }

      // Soft cel upper sclera shadow
      const sh = THREE.MathUtils.clamp((archTop - yC) / 0.34, 0, 1);
      let r = THREE.MathUtils.lerp(0.84, 1.0, sh);
      let g = THREE.MathUtils.lerp(0.86, 1.0, sh);
      let b = THREE.MathUtils.lerp(0.93, 1.0, sh);

      // Large expressive chibi-anime iris
      const ix = (tx + 0.05) / 0.48;
      const iy = (yC + 0.03) / 0.66;
      const iDist = Math.hypot(ix, iy);
      if (iDist <= 1.0) {
        const gt = THREE.MathUtils.clamp(1 - (iy * 0.5 + 0.5), 0, 1);
        r = THREE.MathUtils.lerp(irisDeep.r, irisColor.r, THREE.MathUtils.clamp(gt * 1.15, 0, 1));
        g = THREE.MathUtils.lerp(irisDeep.g, irisColor.g, THREE.MathUtils.clamp(gt * 1.15, 0, 1));
        b = THREE.MathUtils.lerp(irisDeep.b, irisColor.b, THREE.MathUtils.clamp(gt * 1.15, 0, 1));

        if (iy < -0.14 && iDist < 0.86) {
          const glow = THREE.MathUtils.clamp((-iy - 0.14) * 1.75, 0, 1);
          r = THREE.MathUtils.lerp(r, irisGlow.r, glow * 0.78);
          g = THREE.MathUtils.lerp(g, irisGlow.g, glow * 0.78);
          b = THREE.MathUtils.lerp(b, irisGlow.b, glow * 0.78);
        }
        if (iDist > 0.81) {
          r *= 0.2;
          g *= 0.2;
          b *= 0.24;
        }

        const pRx = eyeShape === 'demon' ? 0.19 : 0.37;
        const pRy = eyeShape === 'demon' ? 0.74 : 0.5;
        if (Math.hypot(ix / pRx, (iy + 0.03) / pRy) < 1.0) {
          r = 0.03;
          g = 0.03;
          b = 0.07;
        }

        const hl1 = Math.hypot((ix + 0.36) / 0.26, (iy - 0.34) / 0.24);
        const hl2 = Math.hypot((ix - 0.36) / 0.14, (iy + 0.42) / 0.13);
        if (hl1 < 1.0 || hl2 < 1.0) {
          r = 1;
          g = 1;
          b = 1;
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

function createCurvedEyeGeo(width: number, height: number, curve = 0.03): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 6, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const hw = width * 0.5;
  for (let i = 0; i < pos.count; i += 1) {
    const nx = pos.getX(i) / Math.max(0.001, hw);
    pos.setZ(i, -nx * nx * curve);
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
  // IDLE: determined confident chibi smirk
  const idle = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-0.048, 0.003);
  s.quadraticCurveTo(0, -0.012, 0.052, 0.009);
  s.lineTo(0.052, 0.002);
  s.quadraticCurveTo(0, -0.02, -0.048, -0.004);
  s.closePath();
  idle.add(new THREE.Mesh(new THREE.ShapeGeometry(s, 8), inkMat));
  idle.traverse(flagFaceDetail);

  // CHARGE: fierce clenched grit teeth
  const charge = new THREE.Group();
  const gOut = new THREE.Mesh(new THREE.PlaneGeometry(0.128, 0.04), inkMat);
  const gTeeth = new THREE.Mesh(new THREE.PlaneGeometry(0.112, 0.026), teethMat);
  gTeeth.position.z = 0.001;
  const gLine = new THREE.Mesh(new THREE.PlaneGeometry(0.106, 0.005), inkMat);
  gLine.position.z = 0.002;
  charge.add(gOut, gTeeth, gLine);
  charge.traverse(flagFaceDetail);
  charge.visible = false;

  // SHOUT: big dynamic battle yell
  const shout = new THREE.Group();
  const sy = new THREE.Shape();
  sy.moveTo(-0.072, 0.036);
  sy.quadraticCurveTo(0, 0.048, 0.072, 0.036);
  sy.quadraticCurveTo(0.078, -0.04, 0, -0.054);
  sy.quadraticCurveTo(-0.078, -0.04, -0.072, 0.036);
  const sBg = new THREE.Mesh(new THREE.ShapeGeometry(sy, 10), cavityMat);
  const tTeeth = new THREE.Mesh(new THREE.PlaneGeometry(0.116, 0.017), teethMat);
  tTeeth.position.set(0, 0.022, 0.002);
  const bTeeth = new THREE.Mesh(new THREE.PlaneGeometry(0.094, 0.012), teethMat);
  bTeeth.position.set(0, -0.032, 0.002);
  const tongue = new THREE.Mesh(new THREE.CircleGeometry(0.035, 10, 0, Math.PI), tongueMat);
  tongue.scale.set(1.22, 0.56, 1);
  tongue.position.set(0, -0.028, 0.0015);
  shout.add(sBg, tTeeth, bTeeth, tongue);
  shout.traverse(flagFaceDetail);
  shout.visible = false;

  // HITSTUN: strained wince
  const hitstun = new THREE.Group();
  const ws = new THREE.Shape();
  ws.moveTo(-0.058, 0.02);
  ws.quadraticCurveTo(0, 0.005, 0.058, 0.022);
  ws.quadraticCurveTo(0.062, -0.024, 0, -0.032);
  ws.quadraticCurveTo(-0.062, -0.024, -0.058, 0.02);
  hitstun.add(new THREE.Mesh(new THREE.ShapeGeometry(ws, 8), cavityMat));
  const wTeeth = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.012), teethMat);
  wTeeth.position.set(0, 0.002, 0.002);
  hitstun.add(wTeeth);
  hitstun.traverse(flagFaceDetail);
  hitstun.visible = false;

  return { idle, charge, shout, hitstun };
}

function addFacialMarks(
  parent: THREE.Group,
  mark: ChibiFacialMark,
  inkMat: THREE.MeshBasicMaterial,
  accentHex: string
): void {
  if (!mark || mark === 'none') return;
  if (mark === 'whiskers' || mark === 'kurama_whiskers') {
    const geo = new THREE.PlaneGeometry(0.064, 0.007);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i += 1) {
        const w = new THREE.Mesh(geo, inkMat);
        w.position.set(side * 0.148, -0.032 - i * 0.024, 0.205);
        w.rotation.y = side * 0.42;
        w.rotation.z = side * (i - 1) * 0.14;
        flagFaceDetail(w);
        parent.add(w);
      }
    }
    return;
  }
  if (mark === 'scar' || mark === 'eye_scar' || mark === 'zoro_scar' || mark === 'kakashi_scar') {
    const sm = new THREE.MeshBasicMaterial({ color: '#991B1B', polygonOffset: true, polygonOffsetFactor: -3 });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 0.13), sm);
    s.position.set(mark === 'zoro_scar' ? -0.092 : 0.09, 0.034, 0.232);
    s.rotation.z = -0.14;
    flagFaceDetail(s);
    parent.add(s);
    return;
  }
  if (mark === 'luffy_scar') {
    const sm = new THREE.MeshBasicMaterial({ color: '#7F1D1D', polygonOffset: true, polygonOffsetFactor: -3 });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.052, 0.011), sm);
    s.position.set(-0.088, -0.022, 0.228);
    flagFaceDetail(s);
    parent.add(s);
    return;
  }
  if (mark === 'majin_m') {
    const m = new THREE.Shape();
    m.moveTo(-0.048, -0.01);
    m.lineTo(-0.028, 0.042);
    m.lineTo(0, 0.01);
    m.lineTo(0.028, 0.042);
    m.lineTo(0.048, -0.01);
    m.lineTo(0.036, -0.01);
    m.lineTo(0.022, 0.02);
    m.lineTo(0, -0.008);
    m.lineTo(-0.022, 0.02);
    m.lineTo(-0.036, -0.01);
    m.closePath();
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(m), inkMat);
    mesh.position.set(0, 0.14, 0.236);
    flagFaceDetail(mesh);
    parent.add(mesh);
    return;
  }
  if (mark === 'sukuna') {
    const sm = new THREE.MeshBasicMaterial({ color: '#111827', polygonOffset: true, polygonOffsetFactor: -3 });
    for (const side of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.01), sm);
      b.position.set(side * 0.112, -0.022, 0.224);
      b.rotation.y = side * 0.34;
      b.rotation.z = side * -0.18;
      flagFaceDetail(b);
      parent.add(b);
    }
    return;
  }
  if (mark === 'third_eye') {
    const em = new THREE.MeshBasicMaterial({ color: accentHex || '#FACC15', polygonOffset: true, polygonOffsetFactor: -3 });
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.024, 8), em);
    eye.scale.set(0.68, 1.35, 1);
    eye.position.set(0, 0.138, 0.236);
    flagFaceDetail(eye);
    parent.add(eye);
  }
}

export function buildPvpFighterFace3D(params: {
  profile: ChibiVisualProfile;
  palette: PvpMaterialPalette;
  preset: PvpTransformationPreset;
}): PvpFaceController {
  const { profile, palette, preset } = params;
  const group = new THREE.Group();
  group.name = 'pvp_chibi_face';

  const ownedTextures: THREE.Texture[] = [];
  const eyeShape: ChibiEyeShape = profile.eyeShape || 'fierce';

  const leftTex = buildChibiEyeDataTexture('left', profile.eyeColor, eyeShape, preset);
  const rightTex = buildChibiEyeDataTexture('right', profile.eyeColor, eyeShape, preset);
  ownedTextures.push(leftTex, rightTex);

  // Larger expressive chibi-anime eye planes flush on skull mask
  const eyeGeo = createCurvedEyeGeo(0.136, 0.098, 0.028);
  const leftMat = new THREE.MeshBasicMaterial({
    map: leftTex,
    transparent: true,
    alphaTest: 0.22,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const rightMat = new THREE.MeshBasicMaterial({
    map: rightTex,
    transparent: true,
    alphaTest: 0.22,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  const eyeLeftMesh = new THREE.Mesh(eyeGeo, leftMat);
  eyeLeftMesh.position.set(-0.088, 0.022, 0.232);
  eyeLeftMesh.rotation.y = -0.24;
  flagFaceDetail(eyeLeftMesh);

  const eyeRightMesh = new THREE.Mesh(eyeGeo, rightMat);
  eyeRightMesh.position.set(0.088, 0.022, 0.232);
  eyeRightMesh.rotation.y = 0.24;
  flagFaceDetail(eyeRightMesh);
  group.add(eyeLeftMesh, eyeRightMesh);

  // Bold expressive 3D angled brows
  const browColor =
    preset === 'ssj'
      ? '#D97706'
      : preset === 'ssj_blue'
      ? '#0284C7'
      : preset === 'instinct'
      ? '#94A3B8'
      : profile.hairColor || '#111827';
  const browMat = new THREE.MeshBasicMaterial({ color: browColor });
  const browGeo = createSculptedSlabGeo(0.146, 0.028, 0.02, 0.005, 0.005);

  const leftBrow = new THREE.Mesh(browGeo, browMat);
  leftBrow.position.set(-0.094, 0.09, 0.238);
  leftBrow.rotation.set(0.06, -0.22, -0.28);
  flagFaceDetail(leftBrow);

  const rightBrow = new THREE.Mesh(browGeo, browMat);
  rightBrow.position.set(0.094, 0.09, 0.238);
  rightBrow.rotation.set(0.06, 0.22, 0.28);
  flagFaceDetail(rightBrow);

  if (profile.facialMark !== 'no_brow_ssj3') {
    group.add(leftBrow, rightBrow);
  }

  // Tiny sharp anime nose shadow wedge
  const noseGeo = new THREE.ConeGeometry(0.022, 0.048, 3);
  noseGeo.rotateX(Math.PI * 0.44);
  const nose = new THREE.Mesh(noseGeo, palette.skinDark);
  nose.position.set(0, -0.036, 0.246);
  nose.scale.set(0.8, 0.9, 0.65);
  flagFaceDetail(nose);
  group.add(nose);

  const inkMat = new THREE.MeshBasicMaterial({ color: '#0E121B', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 });
  const cavityMat = new THREE.MeshBasicMaterial({ color: '#4C0519', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 });
  const teethMat = new THREE.MeshBasicMaterial({ color: '#F8FAFC', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 });
  const tongueMat = new THREE.MeshBasicMaterial({ color: '#E11D48', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 });

  const mouths = buildMouthSet(inkMat, cavityMat, teethMat, tongueMat);
  Object.values(mouths).forEach((m) => {
    m.position.set(0, -0.114, 0.218);
    m.rotation.x = 0.06;
    group.add(m);
  });

  addFacialMarks(group, profile.facialMark, inkMat, profile.auraColor);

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
    const blink = mood === 'idle' && (time % 4.1) > 3.98;
    eyeLeftMesh.scale.y = blink ? 0.14 : mood === 'hitstun' ? 0.62 : mood === 'charge' ? 0.88 : 1.0;
    eyeRightMesh.scale.y = eyeLeftMesh.scale.y;

    if (mood === 'shout') {
      leftBrow.rotation.z = -0.46;
      rightBrow.rotation.z = 0.46;
      leftBrow.position.y = 0.084;
      rightBrow.position.y = 0.084;
      setMouth('shout');
      return;
    }
    if (mood === 'charge') {
      leftBrow.rotation.z = -0.4;
      rightBrow.rotation.z = 0.4;
      leftBrow.position.y = 0.08;
      rightBrow.position.y = 0.08;
      setMouth('charge');
      return;
    }
    if (mood === 'hitstun') {
      leftBrow.rotation.z = 0.22;
      rightBrow.rotation.z = -0.22;
      leftBrow.position.y = 0.096;
      rightBrow.position.y = 0.096;
      setMouth('hitstun');
      return;
    }
    if (mood === 'fierce') {
      leftBrow.rotation.z = -0.34;
      rightBrow.rotation.z = 0.34;
      leftBrow.position.y = 0.086;
      rightBrow.position.y = 0.086;
      setMouth('idle');
      return;
    }
    leftBrow.rotation.z = -0.26;
    rightBrow.rotation.z = 0.26;
    leftBrow.position.y = 0.09;
    rightBrow.position.y = 0.09;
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
