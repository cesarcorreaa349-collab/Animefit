import * as THREE from 'three';
import type { ChibiVisualProfile } from '../data/roomVisualCatalog';
import type { TechPoseId } from '../data/roomTowerTechniques';

export interface HeroAnimeRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torsoGroup: THREE.Group;
  pelvisGroup: THREE.Group;
  headGroup: THREE.Group;
  hairGroup: THREE.Group;
  armL: THREE.Group;
  forearmL: THREE.Group;
  armR: THREE.Group;
  forearmR: THREE.Group;
  legL: THREE.Group;
  shinL: THREE.Group;
  legR: THREE.Group;
  shinR: THREE.Group;
  sashTailL?: THREE.Mesh;
  sashTailR?: THREE.Mesh;
  capeMesh?: THREE.Mesh;
  weaponMesh?: THREE.Group;
  auraGroup: THREE.Group;
  auraCone: THREE.Mesh;
  auraConeMat: THREE.MeshBasicMaterial;
  auraRing: THREE.Mesh;
  auraRingMat: THREE.MeshBasicMaterial;
  auraOrbsGroup: THREE.Group;
  auraOrbs: THREE.Mesh[];
  auraOrbsMat: THREE.MeshBasicMaterial;
  groundRing: THREE.Mesh;
  shadowMesh: THREE.Mesh;
  flashMats: THREE.MeshToonMaterial[];
  baseEmissiveColors: THREE.Color[];
  baseEmissiveIntensities: number[];
  baseScale: number;
  charId: string;
  auraColor: string;
  idlePhase: number;
  dispose: () => void;
}

export interface HeroAnimeAnimParams {
  dt: number;
  time: number;
  vx: number;
  vy: number;
  facingAngle: number;
  isMoving: boolean;
  isChargingKi: boolean;
  isDashing: boolean;
  attackAnimTimer: number;
  hitFlashTimer: number;
  staggerTimer: number;
  techPoseId?: TechPoseId;
  techCastPhase?: 'none' | 'windup' | 'release';
  techCastProgress?: number;
  techAccentColor?: string;
  roundPose?: 'none' | 'victory' | 'defeat';
}

// Shared crisp 3-band anime cel gradient ramp (hard steps = clean figure shading)
let SHARED_TOON_RAMP: THREE.DataTexture | null = null;
function getAnimeToonRamp(): THREE.DataTexture {
  if (SHARED_TOON_RAMP) return SHARED_TOON_RAMP;
  const data = new Uint8Array([
    118, 118, 134, 255,
    190, 190, 202, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  SHARED_TOON_RAMP = tex;
  return tex;
}

// Warm-slate ink outline (thinner & cleaner for miniature chibi figures)
let SHARED_OUTLINE_MAT: THREE.MeshBasicMaterial | null = null;
function getInkOutlineMat(): THREE.MeshBasicMaterial {
  if (!SHARED_OUTLINE_MAT) {
    SHARED_OUTLINE_MAT = new THREE.MeshBasicMaterial({
      color: 0x161a28,
      side: THREE.BackSide,
    });
  }
  return SHARED_OUTLINE_MAT;
}

// Procedural soft vertical aura gradient texture (eliminates white blowout & hard top edge)
let SHARED_AURA_GRAD_TEX: THREE.CanvasTexture | null = null;
function getAuraGradientTex(): THREE.CanvasTexture {
  if (SHARED_AURA_GRAD_TEX) return SHARED_AURA_GRAD_TEX;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const vGrad = ctx.createLinearGradient(0, canvas.height, 0, 0);
    vGrad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    vGrad.addColorStop(0.08, 'rgba(255,255,255,0.62)');
    vGrad.addColorStop(0.32, 'rgba(255,255,255,0.34)');
    vGrad.addColorStop(0.68, 'rgba(255,255,255,0.12)');
    vGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle soft vertical energy streaks modulated onto alpha
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 8; i += 1) {
      const cx = (i + 0.5) * (canvas.width / 8);
      const sGrad = ctx.createLinearGradient(cx - 7, 0, cx + 7, 0);
      sGrad.addColorStop(0, 'rgba(255,255,255,0.0)');
      sGrad.addColorStop(0.5, 'rgba(255,255,255,0.22)');
      sGrad.addColorStop(1, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = sGrad;
      ctx.fillRect(cx - 7, 0, 14, canvas.height);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  SHARED_AURA_GRAD_TEX = tex;
  return tex;
}

const _targetQuat = new THREE.Quaternion();
const _yAxis = new THREE.Vector3(0, 1, 0);
const _tmpAuraCol = new THREE.Color();

function saturateAuraColor(hex: string): THREE.Color {
  const c = new THREE.Color(hex || '#38bdf8');
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  // Keep luminance controlled so bright/UI tints never blow out to solid white on sunlit stone
  c.setHSL(
    hsl.h,
    Math.min(0.95, Math.max(0.62, hsl.s)),
    Math.min(0.56, Math.max(0.38, hsl.l * 0.82))
  );
  return c;
}

function enrichAnimeColor(hex: string, role: 'skin' | 'cloth' | 'hair' | 'dark'): THREE.Color {
  const c = new THREE.Color(hex || '#38bdf8');
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  if (role === 'skin') {
    c.setHSL(hsl.h, Math.min(0.56, Math.max(0.34, hsl.s * 1.12)), Math.min(0.75, Math.max(0.6, hsl.l * 0.94)));
  } else if (role === 'hair') {
    c.setHSL(hsl.h, Math.min(0.94, hsl.s * 1.15), Math.min(0.68, Math.max(0.14, hsl.l * 0.9)));
  } else if (role === 'dark') {
    c.setHSL(hsl.h, Math.min(0.6, hsl.s), Math.min(0.26, hsl.l * 0.85));
  } else {
    c.setHSL(hsl.h, Math.min(0.94, hsl.s * 1.2), Math.min(0.56, Math.max(0.19, hsl.l * 0.88)));
  }
  return c;
}

function addOutline(mesh: THREE.Mesh, thickness = 1.048): void {
  const outline = new THREE.Mesh(mesh.geometry, getInkOutlineMat());
  outline.scale.setScalar(thickness);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
}

// Smooth tapered elliptical anime hair lock with natural bend (layered chibi silhouette)
function createLayeredLockGeo(
  width: number,
  depth: number,
  length: number,
  bendZ = 0.08,
  bendX = 0
): THREE.BufferGeometry {
  const radialSegs = 8;
  const heightSegs = 5;
  const geo = new THREE.CylinderGeometry(0.012, 1, length, radialSegs, heightSegs, false);
  geo.translate(0, length * 0.5, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, y / Math.max(0.01, length)));
    // Full rounded base that swells slightly around 20% then sweeps cleanly to a fine tip
    const profile = t < 0.22
      ? THREE.MathUtils.lerp(0.86, 1.06, t / 0.22)
      : Math.pow(1 - (t - 0.22) / 0.78, 0.72) * 1.06;
    const curveZ = -t * t * bendZ;
    const curveX = t * t * bendX;
    pos.setXYZ(
      i,
      x * width * profile + curveX,
      y,
      z * depth * profile + curveZ
    );
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

// Sculpted chibi torso via LatheGeometry (defined waist -> rounded chest -> smooth shoulders, zero boxes)
function createChibiTorsoGeo(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.165, 0.01),
    new THREE.Vector2(0.205, 0.08),
    new THREE.Vector2(0.225, 0.21),
    new THREE.Vector2(0.275, 0.36),
    new THREE.Vector2(0.295, 0.45),
    new THREE.Vector2(0.245, 0.52),
    new THREE.Vector2(0.135, 0.55),
    new THREE.Vector2(0.0, 0.555),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  // Slightly flatten front-to-back for clean heroic chibi shoulders & profile
  geo.scale(1.06, 1.0, 0.78);
  geo.computeVertexNormals();
  return geo;
}

// Soft sculpted hip/pelvis silhouette
function createChibiPelvisGeo(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.1),
    new THREE.Vector2(0.17, -0.09),
    new THREE.Vector2(0.235, -0.02),
    new THREE.Vector2(0.22, 0.09),
    new THREE.Vector2(0.175, 0.14),
    new THREE.Vector2(0.0, 0.145),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.scale(1.06, 1.0, 0.84);
  geo.computeVertexNormals();
  return geo;
}

// Soft curved ribbon sash tail (replaces rigid BoxGeometry strips)
function createSashTailGeo(): THREE.BufferGeometry {
  const geo = new THREE.CapsuleGeometry(0.048, 0.3, 5, 10);
  geo.translate(0, -0.19, 0);
  geo.scale(1.05, 1.0, 0.38);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, -y / 0.38));
    pos.setX(i, pos.getX(i) * (0.85 + t * 0.45));
    pos.setZ(i, pos.getZ(i) - t * t * 0.055);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildAnimePalette(charId: string, stageIndex: number, profile: ChibiVisualProfile) {
  const id = (charId || 'goku').toLowerCase();
  const isSsg = id === 'goku' && stageIndex >= 3;
  const isBlue = id === 'goku' && stageIndex === 4;
  const isUi = id === 'goku' && stageIndex >= 5;
  const isSsj = (id === 'goku' || id === 'vegeta' || id === 'gohan' || id === 'trunks') && stageIndex > 0;

  let skin = profile.skinColor || '#E5B28C';
  let hair = profile.hairColor || '#15171F';
  let primary = profile.primaryColor || '#EA580C';
  let secondary = profile.secondaryColor || '#1E3A8A';
  let trim = profile.trimColor || '#FACC15';
  let eye = '#111827';
  let aura = profile.auraColor || '#38BDF8';
  let hasCape = false;
  let hasSword = false;
  let hasHeadband = false;
  let isBald = false;
  let isStrawHat = false;
  let hairStyle: 'goku' | 'vegeta' | 'naruto' | 'sasuke' | 'ichigo' | 'gojo' | 'tanjiro' | 'zoro' | 'sukuna' | 'luffy' | 'freezer' | 'spiky' = 'spiky';

  if (id === 'goku') {
    hairStyle = 'goku';
    primary = '#EA580C';
    secondary = '#1D4ED8';
    trim = '#1D4ED8';
    skin = '#E4AC82';
    hair = isUi ? '#E2E8F0' : isBlue ? '#0EA5E9' : isSsg ? '#DC2626' : isSsj ? '#F59E0B' : '#141720';
    eye = isUi ? '#94A3B8' : isBlue ? '#06B6D4' : isSsg ? '#EF4444' : isSsj ? '#0D9488' : '#111827';
    aura = isUi ? '#7DD3FC' : isBlue ? '#0EA5E9' : isSsg ? '#EF4444' : isSsj ? '#F59E0B' : '#3B82F6';
  } else if (id === 'vegeta') {
    hairStyle = 'vegeta';
    primary = '#1E3A8A';
    secondary = '#F8FAFC';
    trim = '#D97706';
    skin = '#E6B38D';
    hair = stageIndex >= 3 ? '#0EA5E9' : isSsj ? '#F59E0B' : '#141720';
    eye = isSsj ? '#0D9488' : '#111827';
    aura = stageIndex >= 3 ? '#0EA5E9' : isSsj ? '#F59E0B' : '#3B82F6';
  } else if (id === 'naruto') {
    hairStyle = 'naruto';
    hasHeadband = true;
    primary = '#EA580C';
    secondary = '#18181B';
    trim = '#1D4ED8';
    hair = '#EAB308';
    eye = '#0284C7';
    aura = '#F59E0B';
  } else if (id === 'sasuke') {
    hairStyle = 'sasuke';
    hasSword = true;
    primary = '#E2E8F0';
    secondary = '#1E293B';
    trim = '#7C3AED';
    hair = '#121521';
    eye = '#DC2626';
    aura = '#8B5CF6';
  } else if (id === 'ichigo') {
    hairStyle = 'ichigo';
    hasSword = true;
    primary = '#11131A';
    secondary = '#DC2626';
    trim = '#F8FAFC';
    hair = '#EA580C';
    eye = '#7C2D12';
    aura = '#0EA5E9';
  } else if (id === 'gojo') {
    hairStyle = 'gojo';
    primary = '#111827';
    secondary = '#0F172A';
    trim = '#38BDF8';
    hair = '#E2E8F0';
    eye = '#0EA5E9';
    aura = '#0EA5E9';
  } else if (id === 'sukuna') {
    hairStyle = 'sukuna';
    primary = '#F8FAFC';
    secondary = '#111827';
    trim = '#DC2626';
    hair = '#EC4899';
    eye = '#DC2626';
    aura = '#EF4444';
  } else if (id === 'tanjiro') {
    hairStyle = 'tanjiro';
    hasSword = true;
    primary = '#15803D';
    secondary = '#111827';
    trim = '#111827';
    hair = '#7F1D1D';
    eye = '#991B1B';
    aura = '#0EA5E9';
  } else if (id === 'zoro') {
    hairStyle = 'zoro';
    hasSword = true;
    primary = '#14532D';
    secondary = '#1E293B';
    trim = '#16A34A';
    hair = '#16A34A';
    eye = '#1F2937';
    aura = '#22C55E';
  } else if (id === 'luffy') {
    hairStyle = 'luffy';
    isStrawHat = true;
    primary = '#DC2626';
    secondary = '#1D4ED8';
    trim = '#FACC15';
    hair = '#141720';
    eye = '#111827';
    aura = '#F97316';
  } else if (id === 'saitama') {
    isBald = true;
    hasCape = true;
    primary = '#EAB308';
    secondary = '#DC2626';
    trim = '#F8FAFC';
    eye = '#111827';
    aura = '#EAB308';
  } else if (id === 'freezer' || id === 'frieza') {
    hairStyle = 'freezer';
    skin = '#E2E8F0';
    primary = '#F8FAFC';
    secondary = '#7E22CE';
    trim = '#A855F7';
    eye = '#DC2626';
    aura = '#A855F7';
  } else if (id === 'piccolo') {
    isBald = true;
    hasCape = true;
    skin = '#4D9B3D';
    primary = '#5B21B6';
    secondary = '#F8FAFC';
    trim = '#DC2626';
    eye = '#111827';
    aura = '#84CC16';
  } else if (id === 'jinwoo') {
    hairStyle = 'sasuke';
    hasSword = true;
    primary = '#0F172A';
    secondary = '#312E81';
    trim = '#6366F1';
    hair = '#11131A';
    eye = '#38BDF8';
    aura = '#6366F1';
  }

  return {
    skin,
    hair,
    primary,
    secondary,
    trim,
    eye,
    aura,
    hasCape,
    hasSword,
    hasHeadband,
    isBald,
    isStrawHat,
    hairStyle,
  };
}

export function buildHeroAnimeFighter3D(opts: {
  charId: string;
  stageIndex: number;
  profile: ChibiVisualProfile;
  isOpponent?: boolean;
}): HeroAnimeRig3D {
  const { charId, stageIndex, profile, isOpponent } = opts;
  const pal = buildAnimePalette(charId, stageIndex, profile);
  const ramp = getAnimeToonRamp();

  const flashMats: THREE.MeshToonMaterial[] = [];
  const baseEmissiveColors: THREE.Color[] = [];
  const baseEmissiveIntensities: number[] = [];

  const mkMat = (hex: string, role: 'skin' | 'cloth' | 'hair' | 'dark', emissiveHex?: string, emInt = 0) => {
    const m = new THREE.MeshToonMaterial({
      color: enrichAnimeColor(hex, role),
      gradientMap: ramp,
      emissive: emissiveHex ? new THREE.Color(emissiveHex) : new THREE.Color(0x000000),
      emissiveIntensity: emInt,
    });
    flashMats.push(m);
    baseEmissiveColors.push(m.emissive.clone());
    baseEmissiveIntensities.push(emInt);
    return m;
  };

  const skinMat = mkMat(pal.skin, 'skin');
  const hairMat = mkMat(pal.hair, 'hair');
  const primaryMat = mkMat(pal.primary, 'cloth');
  const secondaryMat = mkMat(pal.secondary, 'cloth');
  const trimMat = mkMat(pal.trim, 'cloth');
  const bootMat = mkMat('#1A1D29', 'dark');
  const blushMat = new THREE.MeshBasicMaterial({
    color: 0xf472b6,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const darkEyeMat = new THREE.MeshBasicMaterial({ color: 0x0e121e });
  const irisMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.eye) });

  const disposables: Array<{ dispose: () => void }> = [whiteMat, darkEyeMat, irisMat, blushMat];
  const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const root = new THREE.Group();

  // Soft grounded contact shadow disc (volumetric 3D cylinder)
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0f121d,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  disposables.push(shadowMat);
  const shadowMesh = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.56, 0.68, 0.016, 28)),
    shadowMat
  );
  shadowMesh.position.y = 0.012;
  root.add(shadowMesh);

  // Crisp, sharp status/team floor ring (kept vivid & clean via NormalBlending)
  const ringColor = isOpponent ? '#FB7185' : '#10B981';
  const groundRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(ringColor),
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  disposables.push(groundRingMat);
  const groundRing = new THREE.Mesh(
    regGeo(new THREE.TorusGeometry(0.76, 0.044, 10, 36)),
    groundRingMat
  );
  groundRing.rotation.x = Math.PI / 2;
  groundRing.position.y = 0.042;
  root.add(groundRing);

  // Soft tinted Ki aura shell (NormalBlending + FrontSide + vertical gradient = zero white blowout!)
  const auraGroup = new THREE.Group();
  root.add(auraGroup);
  const auraColorObj = saturateAuraColor(pal.aura);

  const auraConeMat = new THREE.MeshBasicMaterial({
    color: auraColorObj,
    map: getAuraGradientTex(),
    transparent: true,
    opacity: 0,
    blending: THREE.NormalBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  disposables.push(auraConeMat);
  const auraCone = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.36, 0.84, 2.02, 24, 1, true)),
    auraConeMat
  );
  auraCone.position.y = 1.02;
  auraGroup.add(auraCone);

  const auraRingMat = new THREE.MeshBasicMaterial({
    color: auraColorObj,
    transparent: true,
    opacity: 0,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });
  disposables.push(auraRingMat);
  const auraRing = new THREE.Mesh(
    regGeo(new THREE.TorusGeometry(0.96, 0.036, 10, 36)),
    auraRingMat
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.068;
  auraGroup.add(auraRing);

  // 6 compact tinted orbiting 3D Ki crystals (visible during charge / cast / dash)
  const auraOrbsGroup = new THREE.Group();
  auraOrbsGroup.visible = false;
  auraGroup.add(auraOrbsGroup);
  const auraOrbsMat = new THREE.MeshBasicMaterial({
    color: auraColorObj,
    transparent: true,
    opacity: 0,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });
  disposables.push(auraOrbsMat);
  const orbGeo = regGeo(new THREE.OctahedronGeometry(0.082, 0));
  const auraOrbs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i += 1) {
    const om = new THREE.Mesh(orbGeo, auraOrbsMat);
    auraOrbsGroup.add(om);
    auraOrbs.push(om);
  }

  // Body pivot (feet touch y = 0)
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // 1. SCULPTED CHIBI PELVIS / HIPS (y = 0.78)
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.y = 0.78;
  bodyPivot.add(pelvisGroup);

  const hips = new THREE.Mesh(regGeo(createChibiPelvisGeo()), secondaryMat);
  hips.castShadow = true;
  addOutline(hips, 1.055);
  pelvisGroup.add(hips);

  // Rounded obi sash / belt torus wrap
  const belt = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.228, 0.052, 10, 24)), trimMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.06, 0.84, 1.0);
  belt.position.y = 0.105;
  addOutline(belt, 1.06);
  pelvisGroup.add(belt);

  // Sculpted back belt knot (clear rear landmark when running away from camera)
  const knot = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.088, 12, 10)), trimMat);
  knot.position.set(0, 0.105, -0.228);
  knot.scale.set(1.22, 0.86, 0.78);
  addOutline(knot, 1.06);
  pelvisGroup.add(knot);

  // Soft curved fluttering sash tails (zero BoxGeometry)
  const tailGeo = regGeo(createSashTailGeo());
  const sashTailL = new THREE.Mesh(tailGeo, trimMat);
  sashTailL.position.set(-0.075, 0.06, -0.22);
  sashTailL.rotation.set(0.32, 0, -0.2);
  addOutline(sashTailL, 1.07);
  pelvisGroup.add(sashTailL);

  const sashTailR = new THREE.Mesh(tailGeo, trimMat);
  sashTailR.position.set(0.075, 0.06, -0.22);
  sashTailR.rotation.set(0.26, 0, 0.2);
  addOutline(sashTailR, 1.07);
  pelvisGroup.add(sashTailR);

  // 2. CLEAN ARTICULATED CHIBI LEGS (rounded thigh + shin + curved boots)
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145, -0.05, 0);
    pelvisGroup.add(hip);

    const thigh = new THREE.Mesh(regGeo(new THREE.CapsuleGeometry(0.118, 0.22, 6, 12)), primaryMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    addOutline(thigh, 1.055);
    hip.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.36, 0);
    hip.add(shin);

    const calf = new THREE.Mesh(regGeo(new THREE.CapsuleGeometry(0.098, 0.2, 6, 12)), bootMat);
    calf.position.y = -0.15;
    calf.castShadow = true;
    addOutline(calf, 1.058);
    shin.add(calf);

    // Rounded boot cuff torus
    const bootTop = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.102, 0.025, 8, 18)), trimMat);
    bootTop.rotation.x = Math.PI / 2;
    bootTop.position.y = -0.03;
    shin.add(bootTop);

    // Rounded chibi boot pointing +Z (replaces blocky BoxGeometry shoe)
    const foot = new THREE.Mesh(regGeo(new THREE.CapsuleGeometry(0.088, 0.125, 6, 12)), bootMat);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1.02, 1.0, 0.72);
    foot.position.set(0, -0.305, 0.062);
    foot.castShadow = true;
    addOutline(foot, 1.06);
    shin.add(foot);

    return { hip, shin };
  };
  const legLeft = buildLeg(-1);
  const legRight = buildLeg(1);

  // 3. SCULPTED CHIBI TORSO (defined waist, chest & rounded shoulders — zero boxy chest!)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.095;
  pelvisGroup.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(regGeo(createChibiTorsoGeo()), primaryMat);
  torsoMesh.castShadow = true;
  addOutline(torsoMesh, 1.048);
  torsoGroup.add(torsoMesh);

  // Inner undershirt / gi V-neck collar sculpted smoothly along chest curve
  const vNeck = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.145, 0.24, 12)), secondaryMat);
  vNeck.position.set(0, 0.42, 0.195);
  vNeck.rotation.x = Math.PI - 0.16;
  vNeck.scale.set(1.05, 1.0, 0.34);
  torsoGroup.add(vNeck);

  // Rounded collar ring framing neck cleanly
  const collar = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.132, 0.028, 8, 20)), secondaryMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.54, 0.01);
  torsoGroup.add(collar);

  // Compact smooth neck
  const neck = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.092, 0.112, 0.14, 14)), skinMat);
  neck.position.y = 0.59;
  addOutline(neck, 1.055);
  torsoGroup.add(neck);

  // Optional flowing curved hero cape (Saitama / Piccolo — smooth arc, zero flat board)
  let capeMesh: THREE.Mesh | undefined;
  if (pal.hasCape) {
    const capeMat = charId.toLowerCase() === 'saitama' ? whiteMat : secondaryMat;
    const capeGeo = regGeo(
      new THREE.CylinderGeometry(0.24, 0.48, 0.88, 16, 4, true, Math.PI * 0.72, Math.PI * 0.56)
    );
    capeGeo.translate(0, -0.44, 0);
    capeMesh = new THREE.Mesh(capeGeo, capeMat);
    capeMesh.position.set(0, 0.52, -0.04);
    capeMesh.rotation.x = 0.24;
    capeMesh.castShadow = true;
    addOutline(capeMesh, 1.04);
    torsoGroup.add(capeMesh);
  }

  // Sculpted back emblem disc (readable rear silhouette when moving up/away from camera)
  const lowCharId = charId.toLowerCase();
  if (lowCharId === 'goku' || lowCharId === 'naruto' || lowCharId === 'luffy') {
    const backCrestColor =
      lowCharId === 'naruto' ? '#DC2626' : lowCharId === 'goku' ? '#F8FAFC' : '#FACC15';
    const backCrestMat = mkMat(backCrestColor, 'cloth');
    const crest = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.125, 0.125, 0.026, 20)), backCrestMat);
    crest.rotation.x = Math.PI / 2;
    crest.position.set(0, 0.36, -0.222);
    addOutline(crest, 1.06);
    torsoGroup.add(crest);
  }

  // Optional iconic back katana/sword (tracked for strict dispose)
  let weaponMesh: THREE.Group | undefined;
  if (pal.hasSword) {
    weaponMesh = new THREE.Group();
    weaponMesh.position.set(0.14, 0.39, -0.24);
    weaponMesh.rotation.set(0.12, 0, -0.58);
    const hilt = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.3, 10)), trimMat);
    hilt.position.y = 0.3;
    const guard = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.056, 0.016, 8, 16)), trimMat);
    guard.rotation.x = Math.PI / 2;
    guard.position.y = 0.14;
    const bladeMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    disposables.push(bladeMat);
    const blade = new THREE.Mesh(regGeo(new THREE.CapsuleGeometry(0.022, 0.86, 4, 8)), bladeMat);
    blade.scale.set(1.1, 1.0, 0.42);
    blade.position.y = -0.32;
    addOutline(blade, 1.1);
    weaponMesh.add(hilt, guard, blade);
    torsoGroup.add(weaponMesh);
  }

  // 4. CLEAN ARTICULATED 2-SEGMENT ARMS (rounded shoulders, capsules & soft fists)
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.315, 0.44, 0);
    torsoGroup.add(shoulder);

    const delt = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.118, 12, 10)), primaryMat);
    addOutline(delt, 1.055);
    shoulder.add(delt);

    const bicep = new THREE.Mesh(regGeo(new THREE.CapsuleGeometry(0.078, 0.165, 6, 10)), skinMat);
    bicep.position.y = -0.145;
    bicep.castShadow = true;
    addOutline(bicep, 1.06);
    shoulder.add(bicep);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.275, 0);
    shoulder.add(forearm);

    const armSeg = new THREE.Mesh(regGeo(new THREE.CapsuleGeometry(0.072, 0.155, 6, 10)), skinMat);
    armSeg.position.y = -0.12;
    armSeg.castShadow = true;
    addOutline(armSeg, 1.06);
    forearm.add(armSeg);

    // Rounded wristband torus
    const wrap = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.074, 0.022, 8, 16)), trimMat);
    wrap.rotation.x = Math.PI / 2;
    wrap.position.y = -0.175;
    addOutline(wrap, 1.06);
    forearm.add(wrap);

    // Soft rounded chibi fist (replaces blocky BoxGeometry hand)
    const fist = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.095, 10, 10)), skinMat);
    fist.scale.set(0.96, 1.02, 1.08);
    fist.position.set(0, -0.265, 0.015);
    addOutline(fist, 1.065);
    forearm.add(fist);

    return { shoulder, forearm };
  };
  const armLeft = buildArm(-1);
  const armRight = buildArm(1);

  // 5. PROPORTIONAL CHIBI HEAD & EXPRESSIVE ANIME FACE
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.9, 0.015);
  torsoGroup.add(headGroup);

  // Rounded chibi head with soft full cheeks & gentle tapered chin
  const headGeo = regGeo(new THREE.SphereGeometry(0.34, 22, 18));
  const hPos = headGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hPos.count; i += 1) {
    const x = hPos.getX(i);
    const y = hPos.getY(i);
    const z = hPos.getZ(i);
    let nx = x * 1.03;
    let ny = y * 0.98;
    let nz = z * 0.96;
    if (y < 0) {
      const t = Math.min(1, -y / 0.34);
      // Slight soft cheek fullness before tapering delicately at the chin
      const cheek = Math.sin(t * Math.PI) * 0.07;
      nx *= 1 + cheek - t * 0.24;
      if (z > 0) nz *= 1 + t * 0.06;
    }
    hPos.setXYZ(i, nx, ny, nz);
  }
  hPos.needsUpdate = true;
  headGeo.computeVertexNormals();
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  addOutline(headMesh, 1.045);
  headGroup.add(headMesh);

  // Rounded ears
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.064, 10, 8)), skinMat);
    ear.scale.set(0.46, 1.02, 0.72);
    ear.position.set(side * 0.342, -0.02, -0.01);
    addOutline(ear, 1.06);
    headGroup.add(ear);
  }

  // Smooth expressive oval anime eyes (zero BoxGeometry rectangles)
  for (const side of [-1, 1] as const) {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(side * 0.125, -0.018, 0.305);
    eyeGrp.rotation.y = side * 0.24;
    headGroup.add(eyeGrp);

    const sclera = new THREE.Mesh(regGeo(new THREE.CircleGeometry(0.062, 16)), whiteMat);
    sclera.scale.set(0.95, 1.08, 1);
    eyeGrp.add(sclera);

    const iris = new THREE.Mesh(regGeo(new THREE.CircleGeometry(0.044, 16)), irisMat);
    iris.scale.set(0.88, 1.1, 1);
    iris.position.set(-side * 0.008, -0.004, 0.004);
    eyeGrp.add(iris);

    const pupil = new THREE.Mesh(regGeo(new THREE.CircleGeometry(0.022, 12)), darkEyeMat);
    pupil.position.set(-side * 0.008, -0.006, 0.008);
    eyeGrp.add(pupil);

    const spark = new THREE.Mesh(regGeo(new THREE.CircleGeometry(0.015, 10)), whiteMat);
    spark.position.set(side * 0.014, 0.022, 0.012);
    eyeGrp.add(spark);

    // Subtle soft cheek blush
    const blush = new THREE.Mesh(regGeo(new THREE.CircleGeometry(0.036, 12)), blushMat);
    blush.scale.set(1.25, 0.65, 1);
    blush.position.set(side * 0.032, -0.085, -0.004);
    eyeGrp.add(blush);

    // Rounded slanted brow capsule
    const brow = new THREE.Mesh(regGeo(new THREE.CapsuleGeometry(0.014, 0.082, 4, 8)), hairMat);
    brow.rotation.z = Math.PI * 0.5 - side * 0.2;
    brow.position.set(-side * 0.005, 0.078, 0.01);
    eyeGrp.add(brow);
  }

  // Subtle nose & confident rounded mouth
  const nose = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.022, 8, 8)), skinMat);
  nose.scale.set(0.85, 0.72, 1.1);
  nose.position.set(0, -0.068, 0.33);
  headGroup.add(nose);

  const mouth = new THREE.Mesh(regGeo(new THREE.CapsuleGeometry(0.009, 0.064, 4, 8)), darkEyeMat);
  mouth.rotation.z = Math.PI * 0.5;
  mouth.position.set(0, -0.15, 0.296);
  headGroup.add(mouth);

  // Optional ninja forehead headband (smooth curved band + rounded metal plate)
  if (pal.hasHeadband) {
    const band = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.348, 0.342, 0.09, 24)), trimMat);
    band.scale.set(1.03, 1.0, 0.97);
    band.position.y = 0.115;
    headGroup.add(band);
    const plateMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });
    disposables.push(plateMat);
    const plate = new THREE.Mesh(regGeo(new THREE.CapsuleGeometry(0.036, 0.15, 4, 10)), plateMat);
    plate.rotation.z = Math.PI * 0.5;
    plate.scale.set(1.0, 1.0, 0.42);
    plate.position.set(0, 0.115, 0.336);
    addOutline(plate, 1.06);
    headGroup.add(plate);
  }

  // 6. LAYERED SCULPTED CHIBI HAIR (full crown/nape base + 2 layers of curved locks)
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  if (pal.isStrawHat) {
    const hatMat = mkMat('#EAB308', 'cloth');
    const ribbonMat = mkMat('#DC2626', 'cloth');
    const brim = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.56, 0.58, 0.038, 28)), hatMat);
    brim.position.y = 0.16;
    addOutline(brim, 1.038);
    const dome = new THREE.Mesh(
      regGeo(new THREE.SphereGeometry(0.338, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      hatMat
    );
    dome.position.y = 0.16;
    addOutline(dome, 1.042);
    const band = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.344, 0.344, 0.062, 24)), ribbonMat);
    band.position.y = 0.188;
    // Dark inner hair locks peeking under the straw hat brim
    const underCap = new THREE.Mesh(
      regGeo(new THREE.SphereGeometry(0.352, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62)),
      hairMat
    );
    underCap.position.set(0, 0.03, -0.02);
    underCap.rotation.x = -0.22;
    hairGroup.add(underCap, brim, dome, band);
  } else if (!pal.isBald) {
    // Full solid crown + back-of-head volume cap (zero bald gaps from front, side, or back!)
    const cap = new THREE.Mesh(
      regGeo(new THREE.SphereGeometry(0.362, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.66)),
      hairMat
    );
    cap.position.set(0, 0.035, -0.025);
    cap.rotation.x = -0.28;
    addOutline(cap, 1.042);
    hairGroup.add(cap);

    // Lower nape hair cushion so rear silhouette always looks rich & finished
    const nape = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.285, 16, 12)), hairMat);
    nape.scale.set(1.08, 0.72, 0.78);
    nape.position.set(0, -0.08, -0.145);
    addOutline(nape, 1.045);
    hairGroup.add(nape);

    const addLock = (
      px: number,
      py: number,
      pz: number,
      rx: number,
      ry: number,
      rz: number,
      w: number,
      d: number,
      len: number,
      bendZ = 0.08,
      bendX = 0
    ) => {
      const m = new THREE.Mesh(regGeo(createLayeredLockGeo(w, d, len, bendZ, bendX)), hairMat);
      m.position.set(px, py, pz);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      addOutline(m, 1.048);
      hairGroup.add(m);
    };

    if (pal.hairStyle === 'goku') {
      // Layer 1: wide iconic side/back volume locks
      addLock(-0.22, 0.14, -0.03, 0.12, 0, 1.24, 0.15, 0.11, 0.44, 0.1);
      addLock(-0.21, 0.02, -0.06, 0.1, 0, 1.72, 0.14, 0.1, 0.42, 0.08);
      addLock(0.22, 0.16, -0.03, 0.1, 0, -1.08, 0.15, 0.11, 0.43, 0.1);
      addLock(0.21, 0.03, -0.06, 0.08, 0, -1.66, 0.135, 0.1, 0.38, 0.08);
      // Layer 2: top/back sweeping crown spikes
      addLock(0, 0.27, -0.09, -0.34, 0, 0.14, 0.15, 0.11, 0.42, 0.13);
      addLock(-0.11, 0.24, -0.14, -0.58, 0, 0.46, 0.14, 0.105, 0.39, 0.11);
      addLock(0.11, 0.24, -0.14, -0.62, 0, -0.44, 0.14, 0.105, 0.39, 0.11);
      // Layer 2: framing curved forehead bangs
      addLock(-0.11, 0.21, 0.24, 2.58, 0, 0.26, 0.092, 0.068, 0.26, 0.04);
      addLock(0.11, 0.21, 0.24, 2.58, 0, -0.26, 0.092, 0.068, 0.26, 0.04);
      addLock(0.0, 0.22, 0.26, 2.66, 0, 0.04, 0.075, 0.058, 0.2, 0.03);
    } else if (pal.hairStyle === 'vegeta') {
      // Layer 1: full flame base
      addLock(0, 0.22, -0.05, -0.16, 0, 0, 0.2, 0.145, 0.46, 0.08);
      addLock(-0.16, 0.19, -0.03, -0.12, 0, 0.36, 0.16, 0.12, 0.42, 0.06);
      addLock(0.16, 0.19, -0.03, -0.12, 0, -0.36, 0.16, 0.12, 0.42, 0.06);
      // Layer 2: sculpted back ridge & widow's peak bangs
      addLock(-0.11, 0.16, -0.17, -0.48, 0, 0.24, 0.135, 0.1, 0.38, 0.08);
      addLock(0.11, 0.16, -0.17, -0.48, 0, -0.24, 0.135, 0.1, 0.38, 0.08);
      addLock(0, 0.22, 0.22, 2.7, 0, 0, 0.09, 0.062, 0.18, 0.02);
    } else if (pal.hairStyle === 'naruto') {
      // Layer 1: golden ring halo of soft spiky locks around headband
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        addLock(
          Math.sin(a) * 0.21,
          0.23,
          Math.cos(a) * 0.19 - 0.04,
          -0.44 + Math.cos(a) * 0.36,
          0,
          -Math.sin(a) * 0.92,
          0.115,
          0.086,
          0.29,
          0.05
        );
      }
      // Layer 2: top tuft locks
      addLock(-0.07, 0.3, -0.05, -0.24, 0, 0.25, 0.11, 0.08, 0.25, 0.05);
      addLock(0.08, 0.3, -0.04, -0.18, 0, -0.22, 0.11, 0.08, 0.24, 0.05);
    } else if (pal.hairStyle === 'sasuke' || pal.hairStyle === 'freezer') {
      // Layer 1: swept-back crest locks
      addLock(0, 0.2, -0.17, -1.16, 0, 0, 0.17, 0.125, 0.42, 0.1);
      addLock(-0.17, 0.16, -0.16, -1.04, 0, 0.56, 0.145, 0.105, 0.38, 0.08);
      addLock(0.17, 0.16, -0.16, -1.04, 0, -0.56, 0.145, 0.105, 0.38, 0.08);
      // Layer 2: face-framing cheek locks + layered bangs
      addLock(-0.24, 0.14, 0.16, 2.74, 0, 0.14, 0.09, 0.064, 0.36, 0.05);
      addLock(0.24, 0.14, 0.16, 2.74, 0, -0.14, 0.09, 0.064, 0.36, 0.05);
      addLock(-0.06, 0.22, 0.25, 2.58, 0, 0.1, 0.085, 0.058, 0.24, 0.03);
      addLock(0.08, 0.21, 0.25, 2.54, 0, -0.16, 0.082, 0.056, 0.22, 0.03);
    } else {
      // Layer 1: rich rear/crown layered shonen volume (Ichigo / Gojo / Tanjiro / Zoro / Sukuna)
      for (let i = 0; i < 7; i += 1) {
        const spread = (i - 3) * 0.38;
        addLock(
          Math.sin(spread) * 0.22,
          0.23,
          -0.1 - Math.abs(spread) * 0.045,
          -0.44,
          0,
          -spread * 0.85,
          0.128,
          0.096,
          0.34,
          0.07
        );
      }
      // Layer 2: expressive layered bangs framing eyes
      addLock(-0.15, 0.21, 0.24, 2.48, 0, 0.2, 0.086, 0.062, 0.26, 0.03);
      addLock(-0.01, 0.22, 0.26, 2.54, 0, 0.04, 0.092, 0.066, 0.25, 0.03);
      addLock(0.14, 0.21, 0.24, 2.48, 0, -0.2, 0.086, 0.062, 0.26, 0.03);
    }
  }

  return {
    root,
    bodyPivot,
    torsoGroup,
    pelvisGroup,
    headGroup,
    hairGroup,
    armL: armLeft.shoulder,
    forearmL: armLeft.forearm,
    armR: armRight.shoulder,
    forearmR: armRight.forearm,
    legL: legLeft.hip,
    shinL: legLeft.shin,
    legR: legRight.hip,
    shinR: legRight.shin,
    sashTailL,
    sashTailR,
    capeMesh,
    weaponMesh,
    auraGroup,
    auraCone,
    auraConeMat,
    auraRing,
    auraRingMat,
    auraOrbsGroup,
    auraOrbs,
    auraOrbsMat,
    groundRing,
    shadowMesh,
    flashMats,
    baseEmissiveColors,
    baseEmissiveIntensities,
    baseScale: 1.28,
    charId,
    auraColor: pal.aura,
    idlePhase: Math.random() * Math.PI * 2,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      flashMats.forEach((m) => m.dispose());
    },
  };
}

export function animateHeroAnimeFighter3D(
  rig: HeroAnimeRig3D,
  p: HeroAnimeAnimParams
): void {
  const { time } = p;
  const clampedDt = Math.min(0.05, Math.max(0.001, p.dt));
  const isCasting = Boolean(p.techCastPhase && p.techCastPhase !== 'none');
  const k = 1 - Math.exp(-(isCasting ? 20 : 14) * clampedDt);

  // Camera-relative directional orientation (model forward = +Z):
  // - Moving UP on screen (away from camera, vy < 0): Math.PI (back visible)
  // - Moving DOWN on screen (toward camera, vy > 0): 0 (front visible)
  // - Moving LEFT / RIGHT (vx < 0 / vx > 0): profile left (-PI/2) / right (+PI/2)
  const moveSpeed = Math.hypot(p.vx, p.vy);
  const targetYaw =
    moveSpeed > 14 && p.techCastPhase !== 'release'
      ? Math.atan2(p.vx, p.vy)
      : Math.atan2(Math.cos(p.facingAngle), Math.sin(p.facingAngle));
  _targetQuat.setFromAxisAngle(_yAxis, targetYaw);
  rig.bodyPivot.quaternion.slerp(_targetQuat, 1 - Math.exp(-(isCasting ? 20 : 14) * clampedDt));

  let rootY = 0;
  let torsoRx = 0.04;
  let torsoRy = 0;
  let armLRx = -0.6;
  let armLRz = 0.28;
  let foreLRx = -1.08;
  let armRRx = -0.76;
  let armRRz = -0.28;
  let foreRRx = -1.16;
  let legLRx = -0.16;
  let shinLRx = 0.22;
  let legRRx = 0.14;
  let shinRRx = 0.2;
  let auraOp = 0;
  let tremorX = 0;

  if (p.roundPose === 'victory') {
    const hop = Math.abs(Math.sin(time * 5.2));
    rootY = hop * 0.2;
    armRRx = -2.5;
    foreRRx = -0.25;
    armLRx = -0.35;
    foreLRx = -0.9;
    auraOp = 0.16;
  } else if (p.roundPose === 'defeat') {
    rootY = -0.2;
    torsoRx = 0.62;
    armLRx = -0.1;
    armRRx = -0.1;
    foreLRx = -0.2;
    foreRRx = -0.2;
    legLRx = -0.88;
    shinLRx = 1.35;
    legRRx = -0.82;
    shinRRx = 1.3;
  } else if (p.isChargingKi) {
    tremorX = Math.sin(time * 48) * 0.022;
    rootY = -0.06 + Math.sin(time * 11) * 0.02;
    torsoRx = 0.2;
    legLRx = -0.34;
    shinLRx = 0.5;
    legRRx = 0.34;
    shinRRx = 0.48;
    armLRx = -0.32;
    armLRz = 0.56;
    foreLRx = -1.38;
    armRRx = -0.32;
    armRRz = -0.56;
    foreRRx = -1.38;
    auraOp = 0.28 + Math.sin(time * 16) * 0.06;
  } else if (p.techCastPhase === 'windup') {
    const pr = Math.min(1, p.techCastProgress ?? 0.5);
    torsoRy = 0.62 * pr;
    torsoRx = 0.14;
    armLRx = -0.82;
    armRRx = -0.62;
    foreLRx = -0.78;
    foreRRx = -0.88;
    legLRx = -0.32;
    legRRx = 0.32;
    auraOp = 0.16 + pr * 0.14;
  } else if (p.techCastPhase === 'release') {
    torsoRx = 0.24;
    torsoRy = 0;
    armLRx = -1.52;
    armLRz = -0.16;
    foreLRx = -0.1;
    armRRx = -1.52;
    armRRz = 0.16;
    foreRRx = -0.1;
    legLRx = -0.38;
    shinLRx = 0.5;
    legRRx = 0.4;
    shinRRx = 0.16;
    auraOp = 0.22 * Math.max(0, 1 - (p.techCastProgress ?? 0));
  } else if (p.isDashing) {
    torsoRx = 0.44;
    armLRx = 0.68;
    armRRx = 0.68;
    foreLRx = -0.35;
    foreRRx = -0.35;
    legLRx = -0.44;
    legRRx = 0.4;
    auraOp = 0.16;
  } else if (p.isMoving) {
    const ph = time * 13.5;
    const sw = Math.sin(ph);
    rootY = Math.abs(sw) * 0.07;
    torsoRx = 0.2;
    torsoRy = -sw * 0.16;
    legLRx = sw * 0.64;
    shinLRx = Math.max(0.08, -sw * 0.54 + 0.2);
    legRRx = -sw * 0.64;
    shinRRx = Math.max(0.08, sw * 0.54 + 0.2);
    armLRx = -sw * 0.58 - 0.3;
    armRRx = sw * 0.58 - 0.3;
    foreLRx = -0.85;
    foreRRx = -0.85;
  } else if (p.attackAnimTimer > 0) {
    const snap = Math.min(1, p.attackAnimTimer / 0.22);
    torsoRx = 0.16;
    torsoRy = -0.38 * snap;
    armRRx = -1.5;
    foreRRx = -0.15;
    armLRx = -0.44;
    foreLRx = -1.24;
  } else {
    const b = Math.sin(time * 3.4 + rig.idlePhase);
    rootY = Math.max(0, b * 0.028);
    torsoRx = 0.05 + b * 0.02;
    armLRx = -0.62 + b * 0.045;
    armRRx = -0.78 - b * 0.045;
  }

  if (p.staggerTimer > 0) {
    torsoRx = -0.32;
    tremorX = Math.sin(time * 54) * 0.048;
    armLRx = -0.28;
    armRRx = -0.28;
    armLRz = 0.68;
    armRRz = -0.68;
  }

  rig.bodyPivot.position.x = tremorX;
  rig.bodyPivot.position.y += (rootY - rig.bodyPivot.position.y) * k;
  rig.torsoGroup.rotation.x += (torsoRx - rig.torsoGroup.rotation.x) * k;
  rig.torsoGroup.rotation.y += (torsoRy - rig.torsoGroup.rotation.y) * k;
  rig.armL.rotation.x += (armLRx - rig.armL.rotation.x) * k;
  rig.armL.rotation.z += (armLRz - rig.armL.rotation.z) * k;
  rig.forearmL.rotation.x += (foreLRx - rig.forearmL.rotation.x) * k;
  rig.armR.rotation.x += (armRRx - rig.armR.rotation.x) * k;
  rig.armR.rotation.z += (armRRz - rig.armR.rotation.z) * k;
  rig.forearmR.rotation.x += (foreRRx - rig.forearmR.rotation.x) * k;
  rig.legL.rotation.x += (legLRx - rig.legL.rotation.x) * k;
  rig.shinL.rotation.x += (shinLRx - rig.shinL.rotation.x) * k;
  rig.legR.rotation.x += (legRRx - rig.legR.rotation.x) * k;
  rig.shinR.rotation.x += (shinRRx - rig.shinR.rotation.x) * k;

  // Dynamic cloth sway
  const wind = p.isChargingKi ? 0.52 : p.isMoving ? 0.38 : 0.14;
  if (rig.sashTailL) rig.sashTailL.rotation.x = 0.25 + wind + Math.sin(time * 9 + rig.idlePhase) * 0.15;
  if (rig.sashTailR) rig.sashTailR.rotation.x = 0.22 + wind + Math.cos(time * 8 + rig.idlePhase) * 0.15;
  if (rig.capeMesh) rig.capeMesh.rotation.x = 0.22 + wind * 0.65 + Math.sin(time * 7) * 0.1;

  // Soft tinted gradient Ki cone (never washes out into solid white over bright stone!)
  _tmpAuraCol.copy(
    saturateAuraColor(p.techAccentColor && p.techCastPhase !== 'none' ? p.techAccentColor : rig.auraColor)
  );
  rig.auraConeMat.color.copy(_tmpAuraCol);
  rig.auraConeMat.opacity += (auraOp - rig.auraConeMat.opacity) * 0.2;
  rig.auraCone.scale.set(
    0.94 + Math.sin(time * 14) * 0.05,
    0.9 + auraOp * 0.35 + Math.sin(time * 11) * 0.06,
    0.94 + Math.cos(time * 14) * 0.05
  );
  rig.auraCone.rotation.y = time * 2.2;

  rig.auraRingMat.color.copy(_tmpAuraCol);
  rig.auraRingMat.opacity = Math.min(0.62, auraOp * 1.45);
  rig.auraRing.rotation.z = -time * 2.8;

  // Compact orbiting 3D Ki crystals (clean color via NormalBlending)
  const showOrbs = auraOp > 0.12;
  rig.auraOrbsGroup.visible = showOrbs;
  if (showOrbs) {
    rig.auraOrbsMat.color.copy(_tmpAuraCol);
    rig.auraOrbsMat.opacity = Math.min(0.68, auraOp * 1.9);
    for (let i = 0; i < rig.auraOrbs.length; i += 1) {
      const om = rig.auraOrbs[i];
      const ang = time * 3.8 + (i * Math.PI * 2) / rig.auraOrbs.length;
      const cycle = (time * 1.65 + i * 0.29) % 1;
      const rad = 0.84 + Math.sin(cycle * Math.PI) * 0.2;
      om.position.set(
        Math.cos(ang) * rad,
        0.22 + cycle * 1.65,
        Math.sin(ang) * rad
      );
      om.rotation.set(time * 2.6, ang, 0);
      const os = Math.sin(cycle * Math.PI) * 0.92;
      om.scale.set(os, os * 1.35, os);
    }
  }

  // Hit flash tint (kept crisp and readable, never blinding)
  const flash = p.hitFlashTimer > 0 ? Math.min(0.55, p.hitFlashTimer * 2.8) : 0;
  for (let i = 0; i < rig.flashMats.length; i += 1) {
    const m = rig.flashMats[i];
    if (flash > 0.02) {
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity = flash;
    } else {
      m.emissive.copy(rig.baseEmissiveColors[i]);
      m.emissiveIntensity = rig.baseEmissiveIntensities[i];
    }
  }
}
