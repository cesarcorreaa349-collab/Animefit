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

// Shared crisp 3-band anime cel gradient ramp (hard steps = zero washed-out PBR look!)
let SHARED_TOON_RAMP: THREE.DataTexture | null = null;
function getAnimeToonRamp(): THREE.DataTexture {
  if (SHARED_TOON_RAMP) return SHARED_TOON_RAMP;
  // Deep shadow -> crisp midtone -> clean highlight
  const data = new Uint8Array([
    108, 108, 122, 255,
    182, 182, 194, 255,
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

let SHARED_OUTLINE_MAT: THREE.MeshBasicMaterial | null = null;
function getInkOutlineMat(): THREE.MeshBasicMaterial {
  if (!SHARED_OUTLINE_MAT) {
    SHARED_OUTLINE_MAT = new THREE.MeshBasicMaterial({
      color: 0x0a0d14,
      side: THREE.BackSide,
    });
  }
  return SHARED_OUTLINE_MAT;
}

// Shared crisp 3D aura & shadow helpers (zero flat 2D sprite planes)
const _targetQuat = new THREE.Quaternion();
const _yAxis = new THREE.Vector3(0, 1, 0);

// Saturate anime palette so colors look vivid and authentic under sunlit lighting (never chalky!)
function enrichAnimeColor(hex: string, role: 'skin' | 'cloth' | 'hair' | 'dark'): THREE.Color {
  const c = new THREE.Color(hex || '#38bdf8');
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  if (role === 'skin') {
    c.setHSL(hsl.h, Math.min(0.58, Math.max(0.32, hsl.s * 1.15)), Math.min(0.74, Math.max(0.58, hsl.l * 0.92)));
  } else if (role === 'hair') {
    c.setHSL(hsl.h, Math.min(0.96, hsl.s * 1.18), Math.min(0.68, Math.max(0.14, hsl.l * 0.88)));
  } else if (role === 'dark') {
    c.setHSL(hsl.h, Math.min(0.65, hsl.s), Math.min(0.26, hsl.l * 0.85));
  } else {
    c.setHSL(hsl.h, Math.min(0.96, hsl.s * 1.24), Math.min(0.56, Math.max(0.18, hsl.l * 0.86)));
  }
  return c;
}

function addOutline(mesh: THREE.Mesh, thickness = 1.07): void {
  const outline = new THREE.Mesh(mesh.geometry, getInkOutlineMat());
  outline.scale.setScalar(thickness);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
}

function createTaperedSpikeGeo(width: number, length: number, bend = 0.08): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(width, length, 6, 4);
  geo.translate(0, length * 0.5, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.max(0, y / Math.max(0.01, length));
    const curveZ = -t * t * bend;
    const flatten = 0.72;
    pos.setX(i, pos.getX(i) * (1 - t * 0.14));
    pos.setZ(i, pos.getZ(i) * flatten + curveZ);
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
    eye = isUi ? '#CBD5E1' : isBlue ? '#06B6D4' : isSsg ? '#EF4444' : isSsj ? '#0D9488' : '#111827';
    aura = isUi ? '#E0F2FE' : isBlue ? '#38BDF8' : isSsg ? '#EF4444' : isSsj ? '#FACC15' : '#60A5FA';
  } else if (id === 'vegeta') {
    hairStyle = 'vegeta';
    primary = '#1E3A8A';
    secondary = '#F8FAFC';
    trim = '#D97706';
    skin = '#E6B38D';
    hair = stageIndex >= 3 ? '#0EA5E9' : isSsj ? '#F59E0B' : '#141720';
    eye = isSsj ? '#0D9488' : '#111827';
  } else if (id === 'naruto') {
    hairStyle = 'naruto';
    hasHeadband = true;
    primary = '#EA580C';
    secondary = '#18181B';
    trim = '#1D4ED8';
    hair = '#EAB308';
    eye = '#0284C7';
    aura = '#FACC15';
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
    aura = '#38BDF8';
  } else if (id === 'gojo') {
    hairStyle = 'gojo';
    primary = '#111827';
    secondary = '#0F172A';
    trim = '#38BDF8';
    hair = '#F1F5F9';
    eye = '#0EA5E9';
    aura = '#38BDF8';
  } else if (id === 'sukuna') {
    hairStyle = 'sukuna';
    primary = '#F8FAFC';
    secondary = '#111827';
    trim = '#DC2626';
    hair = '#F472B6';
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
    aura = '#38BDF8';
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
    aura = '#FDE047';
  } else if (id === 'freezer' || id === 'frieza') {
    hairStyle = 'freezer';
    skin = '#E2E8F0';
    primary = '#F8FAFC';
    secondary = '#7E22CE';
    trim = '#A855F7';
    eye = '#DC2626';
    aura = '#C084FC';
  } else if (id === 'piccolo') {
    isBald = true;
    hasCape = true;
    skin = '#4D9B3D';
    primary = '#5B21B6';
    secondary = '#F8FAFC';
    trim = '#DC2626';
    eye = '#111827';
    aura = '#A3E635';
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
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const darkEyeMat = new THREE.MeshBasicMaterial({ color: 0x0a0d14 });
  const irisMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.eye) });

  const disposables: Array<{ dispose: () => void }> = [whiteMat, darkEyeMat, irisMat];
  const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const root = new THREE.Group();

  // Volumetric soft contact shadow disc under feet (real 3D cylinder, zero flat PlaneGeometry texture)
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0f121d,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  disposables.push(shadowMat);
  const shadowMesh = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.62, 0.72, 0.018, 22)),
    shadowMat
  );
  shadowMesh.position.y = 0.014;
  root.add(shadowMesh);

  // Volumetric 3D torus status/team ring around feet
  const ringColor = isOpponent ? '#FB7185' : '#34D399';
  const groundRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(ringColor),
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  disposables.push(groundRingMat);
  const groundRing = new THREE.Mesh(
    regGeo(new THREE.TorusGeometry(0.78, 0.042, 8, 32)),
    groundRingMat
  );
  groundRing.rotation.x = Math.PI / 2;
  groundRing.position.y = 0.045;
  root.add(groundRing);

  // Volumetric 3D Ki aura shell, torus ring & orbiting energy crystals (NEVER flat opaque planes!)
  const auraGroup = new THREE.Group();
  root.add(auraGroup);
  const auraColorObj = new THREE.Color(pal.aura);

  const auraConeMat = new THREE.MeshBasicMaterial({
    color: auraColorObj,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposables.push(auraConeMat);
  const auraCone = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.46, 0.94, 2.38, 12, 1, true)),
    auraConeMat
  );
  auraCone.position.y = 1.19;
  auraGroup.add(auraCone);

  const auraRingMat = new THREE.MeshBasicMaterial({
    color: auraColorObj,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(auraRingMat);
  const auraRing = new THREE.Mesh(
    regGeo(new THREE.TorusGeometry(1.06, 0.055, 8, 32)),
    auraRingMat
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.08;
  auraGroup.add(auraRing);

  // 6 orbiting 3D volumetric Ki energy crystals
  const auraOrbsGroup = new THREE.Group();
  auraOrbsGroup.visible = false;
  auraGroup.add(auraOrbsGroup);
  const auraOrbsMat = new THREE.MeshBasicMaterial({
    color: auraColorObj,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(auraOrbsMat);
  const orbGeo = regGeo(new THREE.OctahedronGeometry(0.11, 0));
  const auraOrbs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i += 1) {
    const om = new THREE.Mesh(orbGeo, auraOrbsMat);
    auraOrbsGroup.add(om);
    auraOrbs.push(om);
  }

  // Body pivot (feet touch y = 0!)
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // 1. PELVIS / HIPS (y = 0.95)
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.y = 0.96;
  bodyPivot.add(pelvisGroup);

  const hips = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.24, 0.22, 0.22, 10)), secondaryMat);
  hips.castShadow = true;
  addOutline(hips, 1.08);
  pelvisGroup.add(hips);

  // Obi sash / belt wrap
  const belt = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.27, 0.255, 0.14, 10)), trimMat);
  belt.position.y = 0.09;
  addOutline(belt, 1.07);
  pelvisGroup.add(belt);

  // Sculpted back belt knot (clearly visible when running away from camera / de espaldas)
  const knot = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.11, 8, 8)), trimMat);
  knot.position.set(0, 0.08, -0.255);
  knot.scale.set(1.2, 0.9, 0.75);
  addOutline(knot, 1.09);
  pelvisGroup.add(knot);

  // Dynamic fluttering sash tails
  const tailGeo = regGeo(new THREE.BoxGeometry(0.11, 0.44, 0.045));
  const sashTailL = new THREE.Mesh(tailGeo, trimMat);
  sashTailL.position.set(-0.1, -0.06, -0.24);
  sashTailL.rotation.set(0.32, 0, -0.18);
  addOutline(sashTailL, 1.09);
  pelvisGroup.add(sashTailL);

  const sashTailR = new THREE.Mesh(tailGeo, trimMat);
  sashTailR.position.set(0.1, -0.06, -0.24);
  sashTailR.rotation.set(0.26, 0, 0.18);
  addOutline(sashTailR, 1.09);
  pelvisGroup.add(sashTailR);

  // 2. ATHLETIC LEGS (hip -> thigh -> knee -> shin -> boot)
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.165, -0.06, 0);
    pelvisGroup.add(hip);

    const thigh = new THREE.Mesh(regGeo(new THREE.CapsuleGeometry(0.13, 0.34, 4, 8)), primaryMat);
    thigh.position.y = -0.24;
    thigh.castShadow = true;
    addOutline(thigh, 1.08);
    hip.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.46, 0);
    hip.add(shin);

    const calf = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.105, 0.088, 0.38, 8)), bootMat);
    calf.position.y = -0.2;
    calf.castShadow = true;
    addOutline(calf, 1.09);
    shin.add(calf);

    // Boot trim stripe
    const bootTop = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.118, 0.112, 0.065, 8)), trimMat);
    bootTop.position.y = -0.04;
    shin.add(bootTop);

    // Athletic anime foot/boot pointing +Z
    const foot = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.17, 0.12, 0.28)), bootMat);
    foot.position.set(0, -0.4, 0.07);
    foot.castShadow = true;
    addOutline(foot, 1.09);
    shin.add(foot);

    return { hip, shin };
  };
  const legLeft = buildLeg(-1);
  const legRight = buildLeg(1);

  // 3. ATHLETIC V-TAPER TORSO (waist -> broad shoulders -> neck)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.12;
  pelvisGroup.add(torsoGroup);

  const absMesh = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.28, 0.215, 0.32, 10)), primaryMat);
  absMesh.position.y = 0.16;
  absMesh.castShadow = true;
  addOutline(absMesh, 1.07);
  torsoGroup.add(absMesh);

  const chestMesh = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.62, 0.34, 0.34)), primaryMat);
  chestMesh.position.y = 0.44;
  chestMesh.castShadow = true;
  addOutline(chestMesh, 1.06);
  torsoGroup.add(chestMesh);

  // Inner undershirt / gi V-neck collar detail
  const vNeck = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.16, 0.28, 4)), secondaryMat);
  vNeck.position.set(0, 0.48, 0.16);
  vNeck.rotation.x = Math.PI;
  vNeck.scale.set(1.05, 1, 0.42);
  torsoGroup.add(vNeck);

  // Neck
  const neck = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.095, 0.11, 0.18, 8)), skinMat);
  neck.position.y = 0.66;
  addOutline(neck, 1.08);
  torsoGroup.add(neck);

  // Optional flowing hero cape (Saitama / Piccolo)
  let capeMesh: THREE.Mesh | undefined;
  if (pal.hasCape) {
    capeMesh = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.68, 1.05, 0.04)),
      charId.toLowerCase() === 'saitama' ? whiteMat : secondaryMat
    );
    capeMesh.position.set(0, 0.12, -0.24);
    capeMesh.rotation.x = 0.22;
    addOutline(capeMesh, 1.05);
    torsoGroup.add(capeMesh);
  }

  // Sculpted back emblem (gives unmistakable rear silhouette when running toward background!)
  const lowCharId = charId.toLowerCase();
  if (lowCharId === 'goku' || lowCharId === 'naruto' || lowCharId === 'luffy') {
    const backCrestColor =
      lowCharId === 'naruto' ? '#DC2626' : lowCharId === 'goku' ? '#F8FAFC' : '#FACC15';
    const backCrestMat = mkMat(backCrestColor, 'cloth');
    const crest = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.145, 0.145, 0.032, 12)), backCrestMat);
    crest.rotation.x = Math.PI / 2;
    crest.position.set(0, 0.46, -0.175);
    addOutline(crest, 1.08);
    torsoGroup.add(crest);
  }

  // Optional iconic back sword / katana (material tracked for strict dispose!)
  let weaponMesh: THREE.Group | undefined;
  if (pal.hasSword) {
    weaponMesh = new THREE.Group();
    weaponMesh.position.set(0.16, 0.45, -0.22);
    weaponMesh.rotation.set(0.12, 0, -0.62);
    const hilt = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 8)), trimMat);
    hilt.position.y = 0.34;
    const guard = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.16, 0.035, 0.1)), trimMat);
    guard.position.y = 0.16;
    const bladeMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    disposables.push(bladeMat);
    const blade = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.045, 1.08, 0.025)), bladeMat);
    blade.position.y = -0.38;
    addOutline(blade, 1.12);
    weaponMesh.add(hilt, guard, blade);
    torsoGroup.add(weaponMesh);
  }

  // 4. ARTICULATED 2-SEGMENT ARMS
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.4, 0.54, 0);
    torsoGroup.add(shoulder);

    const delt = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.125, 8, 8)), primaryMat);
    addOutline(delt, 1.09);
    shoulder.add(delt);

    const bicep = new THREE.Mesh(regGeo(new THREE.CapsuleGeometry(0.088, 0.24, 4, 8)), skinMat);
    bicep.position.y = -0.18;
    bicep.castShadow = true;
    addOutline(bicep, 1.09);
    shoulder.add(bicep);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.36, 0);
    shoulder.add(forearm);

    const armSeg = new THREE.Mesh(regGeo(new THREE.CapsuleGeometry(0.078, 0.22, 4, 8)), skinMat);
    armSeg.position.y = -0.15;
    armSeg.castShadow = true;
    addOutline(armSeg, 1.09);
    forearm.add(armSeg);

    // Wristband / glove wrap
    const wrap = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.088, 0.084, 0.11, 8)), trimMat);
    wrap.position.y = -0.22;
    addOutline(wrap, 1.09);
    forearm.add(wrap);

    // Clenched battle fist
    const fist = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.145, 0.145, 0.15)), skinMat);
    fist.position.set(0, -0.34, 0.015);
    addOutline(fist, 1.1);
    forearm.add(fist);

    return { shoulder, forearm };
  };
  const armLeft = buildArm(-1);
  const armRight = buildArm(1);

  // 5. SHARP PROPORTIONAL ANIME HEAD & FACE (smaller heroic size — NOT bobblehead!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.94, 0.02);
  torsoGroup.add(headGroup);

  // Sculpted angular jaw head base
  const headGeo = regGeo(new THREE.SphereGeometry(0.275, 14, 12));
  const hPos = headGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hPos.count; i++) {
    const x = hPos.getX(i);
    const y = hPos.getY(i);
    const z = hPos.getZ(i);
    let nx = x * 0.92;
    let ny = y * 1.06;
    let nz = z * 0.96;
    // Taper lower front into sharp shonen anime chin
    if (y < 0) {
      const t = Math.min(1, -y / 0.275);
      nx *= 1 - t * 0.36;
      if (z > 0) nz *= 1 + t * 0.1;
    }
    hPos.setXYZ(i, nx, ny, nz);
  }
  hPos.needsUpdate = true;
  headGeo.computeVertexNormals();
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  addOutline(headMesh, 1.07);
  headGroup.add(headMesh);

  // Ears
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.055, 6, 6)), skinMat);
    ear.scale.set(0.5, 1.05, 0.72);
    ear.position.set(side * 0.255, -0.02, -0.01);
    headGroup.add(ear);
  }

  // Fierce Anime Eyes (almond sclera + colored iris + pupil + highlight + angled brows)
  for (const side of [-1, 1] as const) {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(side * 0.095, -0.01, 0.238);
    eyeGrp.rotation.y = side * 0.22;
    headGroup.add(eyeGrp);

    const sclera = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.095, 0.068, 0.015)), whiteMat);
    eyeGrp.add(sclera);

    const iris = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.052, 0.058, 0.02)), irisMat);
    iris.position.set(-side * 0.008, -0.002, 0.006);
    eyeGrp.add(iris);

    const pupil = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.024, 0.032, 0.022)), darkEyeMat);
    pupil.position.set(-side * 0.008, -0.004, 0.009);
    eyeGrp.add(pupil);

    const spark = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.02, 0.02, 0.024)), whiteMat);
    spark.position.set(side * 0.012, 0.016, 0.01);
    eyeGrp.add(spark);

    // Sharp slanted anime brow
    const brow = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.118, 0.028, 0.024)), hairMat);
    brow.position.set(-side * 0.005, 0.056, 0.012);
    brow.rotation.z = -side * 0.22;
    eyeGrp.add(brow);
  }

  // Subtle sharp anime nose & confident battle mouth
  const nose = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.022, 0.055, 4)), skinMat);
  nose.position.set(0, -0.062, 0.265);
  nose.rotation.x = Math.PI * 0.45;
  headGroup.add(nose);

  const mouth = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.095, 0.016, 0.016)), darkEyeMat);
  mouth.position.set(0, -0.145, 0.242);
  headGroup.add(mouth);

  // Optional Naruto/ninja forehead headband with shiny metal plate (material tracked for dispose!)
  if (pal.hasHeadband) {
    const band = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.268, 0.262, 0.082, 14)), trimMat);
    band.position.y = 0.1;
    headGroup.add(band);
    const plateMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });
    disposables.push(plateMat);
    const plate = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.21, 0.072, 0.03)), plateMat);
    plate.position.set(0, 0.1, 0.258);
    addOutline(plate, 1.09);
    headGroup.add(plate);
  }

  // 6. ICONIC SWEPT ANIME HAIR
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  if (pal.isStrawHat) {
    const hatMat = mkMat('#EAB308', 'cloth');
    const ribbonMat = mkMat('#DC2626', 'cloth');
    const brim = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.46, 0.48, 0.04, 18)), hatMat);
    brim.position.y = 0.14;
    addOutline(brim, 1.05);
    const dome = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.27, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)), hatMat);
    dome.position.y = 0.14;
    addOutline(dome, 1.06);
    const band = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.276, 0.276, 0.055, 16)), ribbonMat);
    band.position.y = 0.165;
    hairGroup.add(brim, dome, band);
  } else if (!pal.isBald) {
    // Solid inner hair crown cap so ZERO bald patches show from overhead/side angles!
    const cap = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.292, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)), hairMat);
    cap.position.set(0, 0.04, -0.02);
    cap.rotation.x = -0.18;
    addOutline(cap, 1.06);
    hairGroup.add(cap);

    const addSpike = (px: number, py: number, pz: number, rx: number, ry: number, rz: number, w: number, len: number, bend = 0.08) => {
      const m = new THREE.Mesh(regGeo(createTaperedSpikeGeo(w, len, bend)), hairMat);
      m.position.set(px, py, pz);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      addOutline(m, 1.07);
      hairGroup.add(m);
    };

    if (pal.hairStyle === 'goku') {
      // Iconic sweeping dragon-ball side/crown spikes
      addSpike(-0.18, 0.16, -0.02, 0.15, 0, 1.25, 0.14, 0.44, 0.1);
      addSpike(-0.16, 0.06, -0.04, 0.1, 0, 1.68, 0.125, 0.4, 0.08);
      addSpike(0.18, 0.18, -0.02, 0.1, 0, -1.08, 0.14, 0.42, 0.1);
      addSpike(0.17, 0.06, -0.04, 0.1, 0, -1.62, 0.125, 0.36, 0.08);
      addSpike(0, 0.25, -0.08, -0.35, 0, 0.18, 0.15, 0.42, 0.12);
      addSpike(-0.08, 0.24, -0.12, -0.58, 0, 0.48, 0.14, 0.38, 0.1);
      addSpike(0.08, 0.24, -0.12, -0.62, 0, -0.42, 0.14, 0.38, 0.1);
      // Forehead bangs
      addSpike(-0.08, 0.18, 0.2, 2.55, 0, 0.26, 0.09, 0.24, 0.04);
      addSpike(0.08, 0.18, 0.2, 2.55, 0, -0.26, 0.09, 0.24, 0.04);
    } else if (pal.hairStyle === 'vegeta') {
      // Sharp upward flame crown
      addSpike(0, 0.2, -0.06, -0.16, 0, 0, 0.18, 0.48, 0.08);
      addSpike(-0.14, 0.18, -0.04, -0.12, 0, 0.34, 0.15, 0.42, 0.06);
      addSpike(0.14, 0.18, -0.04, -0.12, 0, -0.34, 0.15, 0.42, 0.06);
      addSpike(-0.08, 0.14, -0.15, -0.45, 0, 0.22, 0.13, 0.38, 0.08);
      addSpike(0.08, 0.14, -0.15, -0.45, 0, -0.22, 0.13, 0.38, 0.08);
    } else if (pal.hairStyle === 'naruto') {
      // Full spiky golden burst around headband
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        addSpike(Math.sin(a) * 0.18, 0.22, Math.cos(a) * 0.16 - 0.04, -0.45 + Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.95, 0.115, 0.28, 0.04);
      }
      addSpike(0, 0.28, -0.04, -0.2, 0, 0, 0.12, 0.26, 0.04);
    } else if (pal.hairStyle === 'sasuke' || pal.hairStyle === 'freezer') {
      // Swept-back sharp anime spikes + framing side locks
      addSpike(0, 0.18, -0.14, -1.15, 0, 0, 0.16, 0.42, 0.1);
      addSpike(-0.14, 0.14, -0.14, -1.05, 0, 0.55, 0.14, 0.38, 0.08);
      addSpike(0.14, 0.14, -0.14, -1.05, 0, -0.55, 0.14, 0.38, 0.08);
      addSpike(-0.21, 0.12, 0.14, 2.75, 0, 0.15, 0.085, 0.34, 0.05);
      addSpike(0.21, 0.12, 0.14, 2.75, 0, -0.15, 0.085, 0.34, 0.05);
    } else {
      // Crisp layered shonen spikes for Ichigo/Gojo/Tanjiro/Zoro/Sukuna
      for (let i = 0; i < 7; i++) {
        const spread = (i - 3) * 0.38;
        addSpike(Math.sin(spread) * 0.18, 0.22, -0.08 - Math.abs(spread) * 0.04, -0.42, 0, -spread * 0.85, 0.125, 0.34, 0.06);
      }
      addSpike(-0.11, 0.19, 0.2, 2.45, 0, 0.18, 0.085, 0.25, 0.03);
      addSpike(0.02, 0.2, 0.21, 2.52, 0, 0.05, 0.09, 0.24, 0.03);
      addSpike(0.12, 0.19, 0.2, 2.45, 0, -0.18, 0.085, 0.25, 0.03);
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
    baseScale: 1.24,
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
  const k = 1 - Math.exp(-(isCasting ? 22 : 15) * clampedDt);

  // Mandatory camera-relative directional orientation (model forward = +Z):
  // - Moving UP on screen (away from camera, vy < 0): Math.atan2(0, -1) = Math.PI (back visible!)
  // - Moving DOWN on screen (toward camera, vy > 0): Math.atan2(0, +1) = 0 (front visible!)
  // - Moving LEFT/RIGHT (vx < 0 / vx > 0): profile left (-PI/2) / right (+PI/2)
  // - When stationary or releasing a technique: orient toward rival facingAngle
  const moveSpeed = Math.hypot(p.vx, p.vy);
  const targetYaw =
    moveSpeed > 14 && p.techCastPhase !== 'release'
      ? Math.atan2(p.vx, p.vy)
      : Math.atan2(Math.cos(p.facingAngle), Math.sin(p.facingAngle));
  _targetQuat.setFromAxisAngle(_yAxis, targetYaw);
  const slerpAlpha = 1 - Math.exp(-(isCasting ? 22 : 15) * clampedDt);
  rig.bodyPivot.quaternion.slerp(_targetQuat, slerpAlpha);

  let rootY = 0;
  let torsoRx = 0.04;
  let torsoRy = 0;
  let armLRx = -0.65;
  let armLRz = 0.25;
  let foreLRx = -1.15;
  let armRRx = -0.82;
  let armRRz = -0.25;
  let foreRRx = -1.25;
  let legLRx = -0.18;
  let shinLRx = 0.25;
  let legRRx = 0.16;
  let shinRRx = 0.22;
  let auraOp = 0;
  let tremorX = 0;

  if (p.roundPose === 'victory') {
    const hop = Math.abs(Math.sin(time * 5.2));
    rootY = hop * 0.22;
    armRRx = -2.6;
    foreRRx = -0.25;
    armLRx = -0.35;
    foreLRx = -0.9;
    auraOp = 0.35;
  } else if (p.roundPose === 'defeat') {
    rootY = -0.22;
    torsoRx = 0.65;
    armLRx = -0.1;
    armRRx = -0.1;
    foreLRx = -0.2;
    foreRRx = -0.2;
    legLRx = -0.9;
    shinLRx = 1.4;
    legRRx = -0.85;
    shinRRx = 1.35;
  } else if (p.isChargingKi) {
    // Classic Dragon Ball grounded power-up stance!
    tremorX = Math.sin(time * 54) * 0.025;
    rootY = -0.08 + Math.sin(time * 12) * 0.025;
    torsoRx = 0.22;
    legLRx = -0.38;
    shinLRx = 0.56;
    legRRx = 0.36;
    shinRRx = 0.52;
    armLRx = -0.32;
    armLRz = 0.58;
    foreLRx = -1.45;
    armRRx = -0.32;
    armRRz = -0.58;
    foreRRx = -1.45;
    auraOp = 0.44 + Math.sin(time * 22) * 0.12;
  } else if (p.techCastPhase === 'windup') {
    const pr = Math.min(1, p.techCastProgress ?? 0.5);
    torsoRy = 0.68 * pr;
    torsoRx = 0.14;
    armLRx = -0.85;
    armRRx = -0.65;
    foreLRx = -0.8;
    foreRRx = -0.9;
    legLRx = -0.35;
    legRRx = 0.35;
    auraOp = 0.3 + pr * 0.22;
  } else if (p.techCastPhase === 'release') {
    // Dramatic Kamehameha / beam thrust forward!
    torsoRx = 0.28;
    torsoRy = 0;
    armLRx = -1.58;
    armLRz = -0.18;
    foreLRx = -0.1;
    armRRx = -1.58;
    armRRz = 0.18;
    foreRRx = -0.1;
    legLRx = -0.42;
    shinLRx = 0.55;
    legRRx = 0.44;
    shinRRx = 0.18;
    auraOp = 0.38 * Math.max(0, 1 - (p.techCastProgress ?? 0));
  } else if (p.isDashing) {
    torsoRx = 0.48;
    armLRx = 0.72;
    armRRx = 0.72;
    foreLRx = -0.35;
    foreRRx = -0.35;
    legLRx = -0.48;
    legRRx = 0.42;
    auraOp = 0.28;
  } else if (p.isMoving) {
    const ph = time * 13.5;
    const sw = Math.sin(ph);
    rootY = Math.abs(sw) * 0.08;
    torsoRx = 0.22;
    torsoRy = -sw * 0.18;
    legLRx = sw * 0.68;
    shinLRx = Math.max(0.08, -sw * 0.58 + 0.22);
    legRRx = -sw * 0.68;
    shinRRx = Math.max(0.08, sw * 0.58 + 0.22);
    armLRx = -sw * 0.62 - 0.32;
    armRRx = sw * 0.62 - 0.32;
    foreLRx = -0.88;
    foreRRx = -0.88;
  } else if (p.attackAnimTimer > 0) {
    const snap = Math.min(1, p.attackAnimTimer / 0.22);
    torsoRx = 0.18;
    torsoRy = -0.42 * snap;
    armRRx = -1.55;
    foreRRx = -0.15;
    armLRx = -0.45;
    foreLRx = -1.3;
  } else {
    // Heroic breathing martial-arts guard stance
    const b = Math.sin(time * 3.4 + rig.idlePhase);
    rootY = Math.max(0, b * 0.032);
    torsoRx = 0.06 + b * 0.025;
    armLRx = -0.68 + b * 0.05;
    armRRx = -0.88 - b * 0.05;
  }

  if (p.staggerTimer > 0) {
    torsoRx = -0.35;
    tremorX = Math.sin(time * 58) * 0.055;
    armLRx = -0.3;
    armRRx = -0.3;
    armLRz = 0.72;
    armRRz = -0.72;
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
  const wind = p.isChargingKi ? 0.55 : p.isMoving ? 0.42 : 0.14;
  if (rig.sashTailL) rig.sashTailL.rotation.x = 0.25 + wind + Math.sin(time * 9 + rig.idlePhase) * 0.16;
  if (rig.sashTailR) rig.sashTailR.rotation.x = 0.22 + wind + Math.cos(time * 8 + rig.idlePhase) * 0.16;
  if (rig.capeMesh) rig.capeMesh.rotation.x = 0.2 + wind * 0.85 + Math.sin(time * 7) * 0.12;

  // Clean subtle translucent Ki aura cone (NEVER opaque white egg!)
  const auraCol = p.techAccentColor && p.techCastPhase !== 'none'
    ? new THREE.Color(p.techAccentColor)
    : new THREE.Color(rig.auraColor);
  rig.auraConeMat.color.copy(auraCol);
  rig.auraConeMat.opacity += (auraOp - rig.auraConeMat.opacity) * 0.22;
  rig.auraCone.scale.set(
    0.92 + Math.sin(time * 18) * 0.08,
    0.88 + auraOp * 0.5 + Math.sin(time * 14) * 0.12,
    0.92 + Math.cos(time * 18) * 0.08
  );
  rig.auraCone.rotation.y = time * 3.8;
  rig.auraRingMat.color.copy(auraCol);
  rig.auraRingMat.opacity = auraOp * 1.1;
  rig.auraRing.rotation.z = -time * 3.2;

  // Volumetric 3D orbiting energy crystals (front + back depth during charge / cast / dash)
  const showOrbs = auraOp > 0.14;
  rig.auraOrbsGroup.visible = showOrbs;
  if (showOrbs) {
    rig.auraOrbsMat.color.copy(auraCol);
    rig.auraOrbsMat.opacity = Math.min(0.88, auraOp * 1.65);
    for (let i = 0; i < rig.auraOrbs.length; i += 1) {
      const om = rig.auraOrbs[i];
      const ang = time * 4.2 + (i * Math.PI * 2) / rig.auraOrbs.length;
      const cycle = (time * 1.85 + i * 0.29) % 1;
      const rad = 0.88 + Math.sin(cycle * Math.PI) * 0.28;
      om.position.set(
        Math.cos(ang) * rad,
        0.24 + cycle * 1.85,
        Math.sin(ang) * rad
      );
      om.rotation.set(time * 3, ang, 0);
      const os = Math.sin(cycle * Math.PI) * 1.15;
      om.scale.set(os, os * 1.45, os);
    }
  }

  // Hit flash tint
  const flash = p.hitFlashTimer > 0 ? Math.min(0.65, p.hitFlashTimer * 3.2) : 0;
  for (let i = 0; i < rig.flashMats.length; i++) {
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
