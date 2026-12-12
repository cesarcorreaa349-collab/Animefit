import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { MiniPetDef } from '../data/petsCatalog';
import type { ChibiVisualProfile } from '../data/roomVisualCatalog';
import type { AnimeAccessoryDef } from '../types/animefit';
import {
  applyRigExpression3D,
  buildChibiRig3D,
  buildPetRig3D,
  disposeGroup3D,
  getAuraRingTexture,
  getSoftShadowTexture,
  type ChibiRig3D,
  type PetRig3D,
} from './chibiBuilder3D';

export type PvpArenaThemeId =
  | 'sky_temple'
  | 'volcanic_crater'
  | 'martial_arena'
  | 'fractured_void';

export interface PvpArenaThemeMeta {
  id: PvpArenaThemeId;
  name: string;
  shortName: string;
  icon: string;
  subtitle: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  floorPrimary: string;
  floorSecondary: string;
  groutColor: string;
  rimColor: string;
  trimAccent: string;
  keyLightColor: string;
  hemiSky: string;
  hemiGround: string;
  rimLightColor: string;
}

export const PVP_ARENA_THEMES: Record<PvpArenaThemeId, PvpArenaThemeMeta> = {
  sky_temple: {
    id: 'sky_temple',
    name: 'Templo del Cielo',
    shortName: 'Templo',
    icon: '⛩️',
    subtitle: 'Santuario elevado sobre bancos de nubes',
    skyTop: '#0B2347',
    skyBottom: '#38BDF8',
    fogColor: '#13315C',
    floorPrimary: '#CBD5E1',
    floorSecondary: '#94A3B8',
    groutColor: '#334155',
    rimColor: '#475569',
    trimAccent: '#FACC15',
    keyLightColor: '#FFF5E1',
    hemiSky: '#7DD3FC',
    hemiGround: '#1E293B',
    rimLightColor: '#38BDF8',
  },
  volcanic_crater: {
    id: 'volcanic_crater',
    name: 'Cráter Volcánico',
    shortName: 'Volcán',
    icon: '🌋',
    subtitle: 'Caldera basáltica sobre magma incandescente',
    skyTop: '#160709',
    skyBottom: '#7C2D12',
    fogColor: '#240A0D',
    floorPrimary: '#3B2F32',
    floorSecondary: '#272022',
    groutColor: '#7C2D12',
    rimColor: '#1F181A',
    trimAccent: '#E62129',
    keyLightColor: '#FFD6A5',
    hemiSky: '#FB923C',
    hemiGround: '#450A0A',
    rimLightColor: '#EF4444',
  },
  martial_arena: {
    id: 'martial_arena',
    name: 'Arena Marcial',
    shortName: 'Marcial',
    icon: '🏟️',
    subtitle: 'Tatami de losas sagradas con pilares dorados',
    skyTop: '#0D1326',
    skyBottom: '#1E3A5F',
    fogColor: '#10182E',
    floorPrimary: '#D6C7A9',
    floorSecondary: '#B8A684',
    groutColor: '#5C4D3C',
    rimColor: '#4A3D31',
    trimAccent: '#E62129',
    keyLightColor: '#FFF0D4',
    hemiSky: '#93C5FD',
    hemiGround: '#29221A',
    rimLightColor: '#FACC15',
  },
  fractured_void: {
    id: 'fractured_void',
    name: 'Vacío Fracturado',
    shortName: 'Vacío',
    icon: '🌌',
    subtitle: 'Plataforma dimensional entre monolitos rotos',
    skyTop: '#05040E',
    skyBottom: '#2E1065',
    fogColor: '#0E0722',
    floorPrimary: '#242038',
    floorSecondary: '#191528',
    groutColor: '#4C1D95',
    rimColor: '#1E1B2E',
    trimAccent: '#A855F7',
    keyLightColor: '#E0E7FF',
    hemiSky: '#C084FC',
    hemiGround: '#0F0720',
    rimLightColor: '#00D4FF',
  },
};

export const PVP_ARENA_THEME_IDS: PvpArenaThemeId[] = [
  'martial_arena',
  'sky_temple',
  'volcanic_crater',
  'fractured_void',
];

export interface PvpFighterVisualSpec {
  username: string;
  charId: string;
  stageIndex: number;
  stageName: string;
  profile: ChibiVisualProfile;
  auraColor: string;
  equippedAccessories?: AnimeAccessoryDef[];
  hpPct: number;
  auraPct: number;
  guarding: boolean;
}

export interface PvpClashActionTrigger {
  eventId: string;
  actorSide: 'me' | 'rival';
  targetSide: 'me' | 'rival';
  kind:
    | 'strike'
    | 'special'
    | 'guard'
    | 'ultimate'
    | 'clash_win'
    | 'clash_reflect'
    | 'timeout'
    | 'forfeit'
    | 'disconnect';
  accentColor: string;
  crit?: boolean;
  blocked?: boolean;
  damage?: number;
}

export interface PvpClashSyncState {
  me: PvpFighterVisualSpec;
  rival: PvpFighterVisualSpec;
  equippedPet: MiniPetDef | null;
  turnSide: 'me' | 'rival' | null;
  turnUrgent: boolean;
  clashActive: boolean;
  clashBalance: number; // 0..1 where 0.5 is center, >0.5 favors me (pushes right)
  clashColor: string;
  matchStatus: 'active' | 'finished';
  winnerSide: 'me' | 'rival' | null;
  round: number;
}

export interface PvpClash3DInitConfig {
  mountEl: HTMLDivElement;
  arenaId: PvpArenaThemeId;
  initialState: PvpClashSyncState;
  onMeteorImpact?: (variant: 'normal' | 'critical') => void;
  onWebGlFallback?: () => void;
}

// Pre-allocated scratch helpers (zero per-frame allocations)
const _scratchV3A = new THREE.Vector3();
const _scratchV3B = new THREE.Vector3();
const _scratchColor = new THREE.Color();
const _whiteColor = new THREE.Color(0xffffff);
const _crimsonColor = new THREE.Color('#E62129');
const _amberColor = new THREE.Color('#F59E0B');

const ME_HOME_X = -3.35;
const ME_HOME_Z = 0.28;
const RIVAL_HOME_X = 3.35;
const RIVAL_HOME_Z = -0.28;
const PET_HOME_X = -4.65;
const PET_HOME_Z = -1.25;

// Clear sideline/wing coordinates so meteorites NEVER cover fighter feet or the turn ring
const METEOR_SAFE_SPOTS: ReadonlyArray<[number, number]> = [
  [-4.4, 2.25],
  [4.4, -2.15],
  [0.0, -2.5],
  [0.0, 2.5],
  [-1.95, 2.35],
  [1.95, -2.35],
];

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return /SwiftShader|llvmpipe|Software|Mesa|WARP/i.test(rendererStr);
  } catch {
    return false;
  }
}

function createRoundedRectShape(w: number, d: number, radius: number): THREE.Shape {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const r = Math.min(radius, hw * 0.85, hd * 0.85);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  return shape;
}

function createBeveledDeckGeo(
  w: number,
  h: number,
  d: number,
  cornerRadius = 0.55,
  bevel = 0.12
): THREE.BufferGeometry {
  const b = Math.min(bevel, h * 0.35, w * 0.15, d * 0.15);
  const shape = createRoundedRectShape(w - b * 2, d - b * 2, cornerRadius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.06, h - b * 2),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function buildSkyBackdropTexture(theme: PvpArenaThemeMeta): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, theme.skyTop);
    grad.addColorStop(0.65, theme.fogColor);
    grad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle atmospheric stars / dust motes
    for (let i = 0; i < 64; i += 1) {
      const x = (i * 73 + 19) % 256;
      const y = (i * 41 + 11) % 190;
      const r = i % 5 === 0 ? 1.4 : 0.85;
      ctx.fillStyle =
        theme.id === 'volcanic_crater'
          ? 'rgba(251,146,60,0.42)'
          : 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildDuelFloorTexture(theme: PvpArenaThemeMeta): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = theme.groutColor;
    ctx.fillRect(0, 0, 512, 512);

    const cols = 6;
    const rows = 4;
    const cw = 512 / cols;
    const ch = 512 / rows;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const gap = 4;
        const x = c * cw + gap;
        const y = r * ch + gap;
        const w = cw - gap * 2;
        const h = ch - gap * 2;
        const parity = (r + c) % 2 === 0;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 8);
        ctx.clip();

        ctx.fillStyle = parity ? theme.floorPrimary : theme.floorSecondary;
        ctx.fillRect(x, y, w, h);

        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);

        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 1, y + 3, w - 1, h - 1);
        ctx.restore();
      }
    }

    // Center tournament duel line & medallion outline
    ctx.strokeStyle = theme.trimAccent;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(256, 18);
    ctx.lineTo(256, 494);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(256, 256, 86, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(256, 256, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface MeteorPoolSlot {
  active: boolean;
  variant: 'normal' | 'critical';
  x: number;
  z: number;
  phase: 'warn' | 'impact';
  timer: number;
  maxWarn: number;
  impacted: boolean;
  group: THREE.Group;
  outerRing: THREE.Mesh;
  outerMat: THREE.MeshBasicMaterial;
  closingRing: THREE.Mesh;
  closingMat: THREE.MeshBasicMaterial;
  crossA: THREE.Mesh;
  crossB: THREE.Mesh;
  boulder: THREE.Group;
  boulderCoreMat: THREE.MeshStandardMaterial;
  boulderFlameMat: THREE.MeshBasicMaterial;
  shockRing: THREE.Mesh;
  shockMat: THREE.MeshBasicMaterial;
  scorchMesh: THREE.Mesh;
  scorchMat: THREE.MeshBasicMaterial;
}

interface FighterRuntimeState {
  side: 'me' | 'rival';
  spec: PvpFighterVisualSpec;
  rig: ChibiRig3D;
  homeX: number;
  homeZ: number;
  baseYaw: number;
  posX: number;
  posY: number;
  posZ: number;
  attackTimer: number;
  attackKind: 'strike' | 'special' | 'ultimate';
  hitTimer: number;
  guardFlashTimer: number;
  evoTimer: number;
  evoColor: string;
}

export class PvpClash3DController {
  private mountEl: HTMLDivElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private isSoftwareGl: boolean;
  private disposed = false;
  private rafId = 0;
  private lastTickMs = 0;
  private animTime = 0;
  private resizeObserver: ResizeObserver | null = null;

  private arenaTheme: PvpArenaThemeMeta;
  private arenaGroup = new THREE.Group();
  private skyBackdropTex: THREE.CanvasTexture | null = null;
  private floorTex: THREE.CanvasTexture | null = null;
  private ambientFloaters: Array<{
    mesh: THREE.Object3D;
    baseY: number;
    speed: number;
    phase: number;
    spin: number;
  }> = [];

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private clashPointLight: THREE.PointLight;

  private meState: FighterRuntimeState;
  private rivalState: FighterRuntimeState;
  private petRig: PetRig3D | null = null;
  private equippedPetId: string | null = null;
  private petPulseTimer = 0;

  // Ground turn beacon & clash VFX
  private turnRingGroup = new THREE.Group();
  private turnOuterMesh: THREE.Mesh;
  private turnOuterMat: THREE.MeshBasicMaterial;
  private turnInnerMesh: THREE.Mesh;
  private turnInnerMat: THREE.MeshBasicMaterial;

  // Attack projectile / beam pool (zero GC)
  private beamGroup = new THREE.Group();
  private beamTimer = 0;
  private beamDuration = 0.45;
  private beamFromX = 0;
  private beamToX = 0;
  private beamMesh: THREE.Mesh;
  private beamMat: THREE.MeshBasicMaterial;
  private beamCoreMesh: THREE.Mesh;
  private beamCoreMat: THREE.MeshBasicMaterial;
  private beamHeadMesh: THREE.Mesh;
  private beamHeadMat: THREE.MeshBasicMaterial;

  // Live Clash Duel Beams + Central Sphere
  private clashGroup = new THREE.Group();
  private clashMeBeam: THREE.Mesh;
  private clashMeBeamMat: THREE.MeshBasicMaterial;
  private clashRivalBeam: THREE.Mesh;
  private clashRivalBeamMat: THREE.MeshBasicMaterial;
  private clashSphere: THREE.Mesh;
  private clashSphereMat: THREE.MeshBasicMaterial;
  private clashRingA: THREE.Mesh;
  private clashRingAMat: THREE.MeshBasicMaterial;
  private clashRingB: THREE.Mesh;
  private clashRingBMat: THREE.MeshBasicMaterial;

  // Evolution Pillar & Shockwave
  private evoGroup = new THREE.Group();
  private evoPillar: THREE.Mesh;
  private evoPillarMat: THREE.MeshBasicMaterial;
  private evoRing: THREE.Mesh;
  private evoRingMat: THREE.MeshBasicMaterial;
  private evoHalo: THREE.Mesh;
  private evoHaloMat: THREE.MeshBasicMaterial;

  // Guard / Just-Dodge Counter Burst
  private counterBurstRing: THREE.Mesh;
  private counterBurstMat: THREE.MeshBasicMaterial;
  private counterBurstTimer = 0;
  private counterBurstSide: 'me' | 'rival' = 'me';

  // Pooled Sky Meteorites (strict max 3 active)
  private meteorPool: MeteorPoolSlot[] = [];
  private meteorSpawnCooldown = 2.6;
  private meteorSpotCursor = 0;
  private onMeteorImpact?: (variant: 'normal' | 'critical') => void;

  // Dynamic Camera Rig
  private camTargetPos = new THREE.Vector3(0, 4.7, 9.8);
  private camCurrentPos = new THREE.Vector3(0, 4.7, 9.8);
  private camTargetLook = new THREE.Vector3(0, 0.95, 0);
  private camCurrentLook = new THREE.Vector3(0, 0.95, 0);
  private camZoomTimer = 0;
  private camZoomSide: 'me' | 'rival' | 'center' = 'center';
  private camShakeTimer = 0;
  private camShakeStrength = 0;
  private camMicroShiftTimer = 0;
  private camMicroShiftDir = 1;

  private syncState: PvpClashSyncState;

  constructor(config: PvpClash3DInitConfig) {
    this.mountEl = config.mountEl;
    this.arenaTheme = PVP_ARENA_THEMES[config.arenaId] || PVP_ARENA_THEMES.martial_arena;
    this.syncState = config.initialState;
    this.onMeteorImpact = config.onMeteorImpact;
    this.isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
        preserveDrawingBuffer: true,
      });
    } catch {
      config.onWebGlFallback?.();
      throw new Error('WebGL unavailable');
    }

    this.renderer = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !this.isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    this.mountEl.appendChild(renderer.domElement);

    renderer.domElement.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();
    });

    this.scene = new THREE.Scene();

    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      this.envRT = pmrem.fromScene(roomEnv, 0.04);
      this.scene.environment = this.envRT.texture;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      this.envRT = null;
    }

    const w = Math.max(1, this.mountEl.clientWidth || 640);
    const h = Math.max(1, this.mountEl.clientHeight || 360);
    renderer.setSize(w, h, false);

    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 140);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);

    // Warm/cool 3-point lighting rig + clash point light
    this.hemiLight = new THREE.HemisphereLight(
      this.arenaTheme.hemiSky,
      this.arenaTheme.hemiGround,
      1.05
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(this.arenaTheme.keyLightColor, 2.05);
    this.keyLight.position.set(5.5, 11.5, 7.5);
    this.keyLight.castShadow = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.left = -8.5;
      this.keyLight.shadow.camera.right = 8.5;
      this.keyLight.shadow.camera.top = 6.5;
      this.keyLight.shadow.camera.bottom = -6.5;
      this.keyLight.shadow.camera.near = 1;
      this.keyLight.shadow.camera.far = 28;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(this.arenaTheme.rimLightColor, 1.25);
    this.rimLight.position.set(-6.5, 6.2, -7.0);
    this.scene.add(this.rimLight);

    this.clashPointLight = new THREE.PointLight('#FACC15', 0, 12, 1.8);
    this.clashPointLight.position.set(0, 1.4, 0.4);
    this.scene.add(this.clashPointLight);

    this.scene.add(this.arenaGroup);
    this.buildArenaEnvironment(this.arenaTheme);

    // Build Fighter Rigs
    const meRig = this.createFighterRig(config.initialState.me, true);
    meRig.root.position.set(ME_HOME_X, 0, ME_HOME_Z);
    meRig.root.rotation.y = Math.PI * 0.5;
    this.scene.add(meRig.root);
    this.meState = {
      side: 'me',
      spec: config.initialState.me,
      rig: meRig,
      homeX: ME_HOME_X,
      homeZ: ME_HOME_Z,
      baseYaw: Math.PI * 0.5,
      posX: ME_HOME_X,
      posY: 0,
      posZ: ME_HOME_Z,
      attackTimer: 0,
      attackKind: 'strike',
      hitTimer: 0,
      guardFlashTimer: 0,
      evoTimer: 0,
      evoColor: config.initialState.me.auraColor,
    };

    const rivalRig = this.createFighterRig(config.initialState.rival, false);
    rivalRig.root.position.set(RIVAL_HOME_X, 0, RIVAL_HOME_Z);
    rivalRig.root.rotation.y = -Math.PI * 0.5;
    this.scene.add(rivalRig.root);
    this.rivalState = {
      side: 'rival',
      spec: config.initialState.rival,
      rig: rivalRig,
      homeX: RIVAL_HOME_X,
      homeZ: RIVAL_HOME_Z,
      baseYaw: -Math.PI * 0.5,
      posX: RIVAL_HOME_X,
      posY: 0,
      posZ: RIVAL_HOME_Z,
      attackTimer: 0,
      attackKind: 'strike',
      hitTimer: 0,
      guardFlashTimer: 0,
      evoTimer: 0,
      evoColor: config.initialState.rival.auraColor,
    };

    this.syncEquippedPet(config.initialState.equippedPet);

    // Turn Ground Ring
    this.turnOuterMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.turnOuterMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 1.14, 36),
      this.turnOuterMat
    );
    this.turnOuterMesh.rotation.x = -Math.PI / 2;
    this.turnOuterMesh.position.y = 0.045;
    this.turnRingGroup.add(this.turnOuterMesh);

    this.turnInnerMat = new THREE.MeshBasicMaterial({
      map: getAuraRingTexture(),
      color: '#FACC15',
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.turnInnerMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.65, 2.65),
      this.turnInnerMat
    );
    this.turnInnerMesh.rotation.x = -Math.PI / 2;
    this.turnInnerMesh.position.y = 0.038;
    this.turnRingGroup.add(this.turnInnerMesh);
    this.scene.add(this.turnRingGroup);

    // Projectile / Energy Beam Mesh Group
    this.beamMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 1, 14, 1, true),
      this.beamMat
    );
    this.beamMesh.rotation.z = Math.PI / 2;
    this.beamGroup.add(this.beamMesh);

    this.beamCoreMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.beamCoreMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 1, 12),
      this.beamCoreMat
    );
    this.beamCoreMesh.rotation.z = Math.PI / 2;
    this.beamGroup.add(this.beamCoreMesh);

    this.beamHeadMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.beamHeadMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 12),
      this.beamHeadMat
    );
    this.beamGroup.add(this.beamHeadMesh);
    this.beamGroup.visible = false;
    this.scene.add(this.beamGroup);

    // Live Clash Beams + Colliding Core Sphere
    this.clashMeBeamMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.clashMeBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.2, 1, 14),
      this.clashMeBeamMat
    );
    this.clashMeBeam.rotation.z = Math.PI / 2;
    this.clashGroup.add(this.clashMeBeam);

    this.clashRivalBeamMat = new THREE.MeshBasicMaterial({
      color: '#EF4444',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.clashRivalBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.26, 1, 14),
      this.clashRivalBeamMat
    );
    this.clashRivalBeam.rotation.z = Math.PI / 2;
    this.clashGroup.add(this.clashRivalBeam);

    this.clashSphereMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.clashSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 20, 16),
      this.clashSphereMat
    );
    this.clashGroup.add(this.clashSphere);

    this.clashRingAMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.clashRingA = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.06, 10, 28),
      this.clashRingAMat
    );
    this.clashGroup.add(this.clashRingA);

    this.clashRingBMat = new THREE.MeshBasicMaterial({
      color: '#E62129',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.clashRingB = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.045, 10, 28),
      this.clashRingBMat
    );
    this.clashGroup.add(this.clashRingB);
    this.clashGroup.visible = false;
    this.scene.add(this.clashGroup);

    // Evolution Pillar & Shockwaves
    this.evoPillarMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.evoPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 1.15, 7.2, 22, 1, true),
      this.evoPillarMat
    );
    this.evoPillar.position.y = 3.6;
    this.evoGroup.add(this.evoPillar);

    this.evoRingMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.evoRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.15, 32),
      this.evoRingMat
    );
    this.evoRing.rotation.x = -Math.PI / 2;
    this.evoRing.position.y = 0.08;
    this.evoGroup.add(this.evoRing);

    this.evoHaloMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.evoHalo = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.06, 10, 28),
      this.evoHaloMat
    );
    this.evoHalo.rotation.x = Math.PI / 2;
    this.evoGroup.add(this.evoHalo);
    this.evoGroup.visible = false;
    this.scene.add(this.evoGroup);

    // Guard / Just-Dodge Counter Burst
    this.counterBurstMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.counterBurstRing = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 1.05, 28),
      this.counterBurstMat
    );
    this.counterBurstRing.rotation.x = -Math.PI / 2;
    this.counterBurstRing.position.y = 0.09;
    this.counterBurstRing.visible = false;
    this.scene.add(this.counterBurstRing);

    // Pre-allocate Pooled Sky Meteorites (strict cap: 3)
    this.initMeteorPool();

    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // ignore shader prewarm warning
      }
    }

    this.setupResizeObserver();
    this.lastTickMs = performance.now();
    this.scheduleNextTick();
  }

  private createFighterRig(
    spec: PvpFighterVisualSpec,
    isPlayer: boolean
  ): ChibiRig3D {
    return buildChibiRig3D({
      charId: spec.charId,
      stageIndex: spec.stageIndex,
      profile: spec.profile,
      isPlayer,
      isBoss: false,
      equippedAccessories: spec.equippedAccessories || [],
      skipSpriteOverride: true,
    });
  }

  private syncEquippedPet(pet: MiniPetDef | null): void {
    const nextId = pet ? pet.id : null;
    if (this.equippedPetId === nextId) return;
    if (this.petRig) {
      this.scene.remove(this.petRig.root);
      disposeGroup3D(this.petRig.root);
      this.petRig = null;
    }
    this.equippedPetId = nextId;
    if (pet) {
      const rig = buildPetRig3D(pet, { isEnemy: false });
      rig.root.position.set(PET_HOME_X, 0, PET_HOME_Z);
      rig.bodyPivot.rotation.y = Math.PI * 0.42;
      this.scene.add(rig.root);
      this.petRig = rig;
    }
  }

  private initMeteorPool(): void {
    const rockGeo = new THREE.DodecahedronGeometry(0.42, 0);
    const flameGeo = new THREE.ConeGeometry(0.56, 1.45, 10, 1, true);
    const scorchGeo = new THREE.CircleGeometry(0.95, 24);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group();
      group.visible = false;

      const outerMat = new THREE.MeshBasicMaterial({
        color: '#F59E0B',
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.84, 0.98, 28),
        outerMat
      );
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 0.04;
      group.add(outerRing);

      const closingMat = new THREE.MeshBasicMaterial({
        color: '#FACC15',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const closingRing = new THREE.Mesh(
        new THREE.RingGeometry(0.24, 0.36, 24),
        closingMat
      );
      closingRing.rotation.x = -Math.PI / 2;
      closingRing.position.y = 0.044;
      group.add(closingRing);

      const crossGeo = new THREE.PlaneGeometry(1.5, 0.09);
      const crossA = new THREE.Mesh(crossGeo, outerMat);
      crossA.rotation.x = -Math.PI / 2;
      crossA.rotation.z = Math.PI * 0.25;
      crossA.position.y = 0.042;
      group.add(crossA);

      const crossB = new THREE.Mesh(crossGeo, outerMat);
      crossB.rotation.x = -Math.PI / 2;
      crossB.rotation.z = -Math.PI * 0.25;
      crossB.position.y = 0.042;
      group.add(crossB);

      const boulder = new THREE.Group();
      const boulderCoreMat = new THREE.MeshStandardMaterial({
        color: '#2B1B17',
        emissive: '#F59E0B',
        emissiveIntensity: 0.95,
        roughness: 0.68,
        metalness: 0.15,
      });
      const coreMesh = new THREE.Mesh(rockGeo, boulderCoreMat);
      boulder.add(coreMesh);

      const boulderFlameMat = new THREE.MeshBasicMaterial({
        color: '#F97316',
        transparent: true,
        opacity: 0.74,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const flameMesh = new THREE.Mesh(flameGeo, boulderFlameMat);
      flameMesh.position.y = 0.68;
      boulder.add(flameMesh);
      group.add(boulder);

      const shockMat = new THREE.MeshBasicMaterial({
        color: '#F59E0B',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const shockRing = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.95, 28),
        shockMat
      );
      shockRing.rotation.x = -Math.PI / 2;
      shockRing.position.y = 0.06;
      shockRing.visible = false;
      group.add(shockRing);

      const scorchMat = new THREE.MeshBasicMaterial({
        map: getSoftShadowTexture(),
        color: '#1A0B08',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const scorchMesh = new THREE.Mesh(scorchGeo, scorchMat);
      scorchMesh.rotation.x = -Math.PI / 2;
      scorchMesh.position.y = 0.032;
      scorchMesh.visible = false;
      group.add(scorchMesh);

      this.scene.add(group);
      this.meteorPool.push({
        active: false,
        variant: 'normal',
        x: 0,
        z: 0,
        phase: 'warn',
        timer: 0,
        maxWarn: 0.95,
        impacted: false,
        group,
        outerRing,
        outerMat,
        closingRing,
        closingMat,
        crossA,
        crossB,
        boulder,
        boulderCoreMat,
        boulderFlameMat,
        shockRing,
        shockMat,
        scorchMesh,
        scorchMat,
      });
    }
  }

  private buildArenaEnvironment(theme: PvpArenaThemeMeta): void {
    // Clear existing arena children & textures cleanly
    if (this.skyBackdropTex) {
      this.skyBackdropTex.dispose();
      this.skyBackdropTex = null;
    }
    if (this.floorTex) {
      this.floorTex.dispose();
      this.floorTex = null;
    }
    disposeGroup3D(this.arenaGroup);
    while (this.arenaGroup.children.length > 0) {
      this.arenaGroup.remove(this.arenaGroup.children[0]);
    }
    this.ambientFloaters = [];

    this.arenaTheme = theme;
    this.skyBackdropTex = buildSkyBackdropTexture(theme);
    this.scene.background = this.skyBackdropTex;
    this.scene.fog = new THREE.FogExp2(theme.fogColor, 0.024);

    this.hemiLight.color.set(theme.hemiSky);
    this.hemiLight.groundColor.set(theme.hemiGround);
    this.keyLight.color.set(theme.keyLightColor);
    this.rimLight.color.set(theme.rimLightColor);

    // 1. Sculpted Elevated Duel Deck (beveled masonry platform + stone plinth)
    this.floorTex = buildDuelFloorTexture(theme);
    this.floorTex.anisotropy = Math.min(
      8,
      this.renderer.capabilities.getMaxAnisotropy()
    );

    const deckTopMat = new THREE.MeshStandardMaterial({
      map: this.floorTex,
      roughness: 0.62,
      metalness: 0.14,
    });
    const deckRimMat = new THREE.MeshStandardMaterial({
      color: theme.rimColor,
      roughness: 0.72,
      metalness: 0.24,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: theme.trimAccent,
      emissive: theme.trimAccent,
      emissiveIntensity: 0.42,
      roughness: 0.28,
      metalness: 0.75,
    });

    const floorSlab = new THREE.Mesh(
      createBeveledDeckGeo(12.2, 0.42, 6.8, 0.62, 0.1),
      deckTopMat
    );
    floorSlab.position.y = -0.21;
    floorSlab.receiveShadow = true;
    this.arenaGroup.add(floorSlab);

    const plinthUpper = new THREE.Mesh(
      createBeveledDeckGeo(12.7, 0.75, 7.25, 0.7, 0.16),
      deckRimMat
    );
    plinthUpper.position.y = -0.68;
    plinthUpper.receiveShadow = true;
    this.arenaGroup.add(plinthUpper);

    const plinthLower = new THREE.Mesh(
      createBeveledDeckGeo(10.6, 1.35, 5.8, 0.8, 0.22),
      deckRimMat
    );
    plinthLower.position.y = -1.65;
    this.arenaGroup.add(plinthLower);

    // Accent trim rails along front/back edges
    const railGeo = createBeveledDeckGeo(11.4, 0.14, 0.22, 0.08, 0.04);
    const frontRail = new THREE.Mesh(railGeo, trimMat);
    frontRail.position.set(0, -0.02, 3.38);
    this.arenaGroup.add(frontRail);
    const backRail = new THREE.Mesh(railGeo, trimMat);
    backRail.position.set(0, -0.02, -3.38);
    this.arenaGroup.add(backRail);

    // Corner sculpted braziers / beacons
    const cornerBaseGeo = new THREE.CylinderGeometry(0.32, 0.42, 0.56, 8);
    const cornerOrbGeo = new THREE.OctahedronGeometry(0.24, 0);
    const corners: Array<[number, number]> = [
      [-5.65, -3.05],
      [5.65, -3.05],
      [-5.65, 3.05],
      [5.65, 3.05],
    ];
    for (let i = 0; i < corners.length; i += 1) {
      const [cx, cz] = corners[i];
      const pedestal = new THREE.Mesh(cornerBaseGeo, deckRimMat);
      pedestal.position.set(cx, 0.28, cz);
      pedestal.castShadow = !this.isSoftwareGl;
      this.arenaGroup.add(pedestal);

      const orb = new THREE.Mesh(cornerOrbGeo, trimMat);
      orb.position.set(cx, 0.74, cz);
      this.arenaGroup.add(orb);
      this.ambientFloaters.push({
        mesh: orb,
        baseY: 0.74,
        speed: 2.4,
        phase: i * 1.4,
        spin: 1.6,
      });
    }

    // 2. Arena-specific outdoor backdrop landmarks (never boxing the arena indoors)
    if (theme.id === 'sky_temple') {
      const pillarMat = new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        roughness: 0.48,
        metalness: 0.18,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: '#FACC15',
        emissive: '#F59E0B',
        emissiveIntensity: 0.3,
        roughness: 0.22,
        metalness: 0.85,
      });
      const cloudMat = new THREE.MeshStandardMaterial({
        color: '#F1F5F9',
        roughness: 0.92,
        metalness: 0.0,
      });

      const pillarPositions: Array<[number, number, number]> = [
        [-7.5, -5.2, 4.6],
        [7.5, -5.2, 4.6],
        [-4.2, -6.5, 5.4],
        [4.2, -6.5, 5.4],
      ];
      for (const [px, pz, ph] of pillarPositions) {
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.52, ph, 12),
          pillarMat
        );
        col.position.set(px, ph * 0.5 - 1.6, pz);
        this.arenaGroup.add(col);
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.72, 0.56, 0.3, 12),
          goldMat
        );
        cap.position.set(px, ph - 1.5, pz);
        this.arenaGroup.add(cap);
      }

      // Sculpted puffy cloud banks floating in outer horizon
      const cloudGeo = new THREE.DodecahedronGeometry(1.4, 1);
      const cloudCoords: Array<[number, number, number, number]> = [
        [-10, -2.2, -7.5, 1.5],
        [-4.5, -2.6, -9.2, 1.8],
        [3.8, -2.4, -8.8, 1.65],
        [10.2, -2.0, -7.2, 1.45],
        [-9.2, -2.8, 3.8, 1.2],
        [9.4, -2.7, 3.6, 1.25],
      ];
      for (let i = 0; i < cloudCoords.length; i += 1) {
        const [x, y, z, s] = cloudCoords[i];
        const cl = new THREE.Mesh(cloudGeo, cloudMat);
        cl.position.set(x, y, z);
        cl.scale.set(s * 1.6, s * 0.55, s * 1.1);
        this.arenaGroup.add(cl);
        this.ambientFloaters.push({
          mesh: cl,
          baseY: y,
          speed: 0.85,
          phase: i * 1.1,
          spin: 0.04,
        });
      }
    } else if (theme.id === 'volcanic_crater') {
      const basaltMat = new THREE.MeshStandardMaterial({
        color: '#271E20',
        roughness: 0.88,
        metalness: 0.12,
      });
      const lavaSeaMat = new THREE.MeshBasicMaterial({
        color: '#F97316',
        transparent: true,
        opacity: 0.72,
      });
      const lavaGlowPlane = new THREE.Mesh(
        new THREE.CircleGeometry(24, 32),
        lavaSeaMat
      );
      lavaGlowPlane.rotation.x = -Math.PI / 2;
      lavaGlowPlane.position.y = -3.4;
      this.arenaGroup.add(lavaGlowPlane);

      const spireGeo = new THREE.ConeGeometry(1.1, 4.8, 6);
      const spireCoords: Array<[number, number, number, number]> = [
        [-8.2, -5.6, 1.25, 0.15],
        [-4.0, -7.4, 1.5, -0.1],
        [0.4, -8.1, 1.35, 0.08],
        [4.8, -7.1, 1.55, -0.14],
        [8.4, -5.2, 1.2, 0.18],
      ];
      for (const [sx, sz, ss, tilt] of spireCoords) {
        const sp = new THREE.Mesh(spireGeo, basaltMat);
        sp.position.set(sx, -0.9, sz);
        sp.scale.setScalar(ss);
        sp.rotation.z = tilt;
        this.arenaGroup.add(sp);
      }

      // Floating magma embers
      const emberMat = new THREE.MeshBasicMaterial({
        color: '#FF5A1F',
        blending: THREE.AdditiveBlending,
      });
      const emberGeo = new THREE.OctahedronGeometry(0.14, 0);
      for (let i = 0; i < 12; i += 1) {
        const ang = (i / 12) * Math.PI * 2;
        const dist = 6.8 + (i % 3) * 1.4;
        const emb = new THREE.Mesh(emberGeo, emberMat);
        const by = -0.2 + (i % 4) * 0.7;
        emb.position.set(Math.cos(ang) * dist, by, Math.sin(ang) * dist * 0.65 - 1.5);
        this.arenaGroup.add(emb);
        this.ambientFloaters.push({
          mesh: emb,
          baseY: by,
          speed: 2.2 + (i % 3) * 0.4,
          phase: i * 0.7,
          spin: 2.1,
        });
      }
    } else if (theme.id === 'martial_arena') {
      const stoneMat = new THREE.MeshStandardMaterial({
        color: '#786B59',
        roughness: 0.76,
        metalness: 0.12,
      });
      const bannerMat = new THREE.MeshStandardMaterial({
        color: '#E62129',
        emissive: '#991B1B',
        emissiveIntensity: 0.35,
        roughness: 0.55,
      });
      const lanternMat = new THREE.MeshStandardMaterial({
        color: '#FDE047',
        emissive: '#FACC15',
        emissiveIntensity: 0.85,
        roughness: 0.25,
      });

      const gatePosts: Array<[number, number]> = [
        [-6.9, -4.4],
        [6.9, -4.4],
        [-3.6, -5.2],
        [3.6, -5.2],
      ];
      for (let i = 0; i < gatePosts.length; i += 1) {
        const [gx, gz] = gatePosts[i];
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.36, 0.44, 4.2, 8),
          stoneMat
        );
        post.position.set(gx, 0.4, gz);
        this.arenaGroup.add(post);

        const banner = new THREE.Mesh(
          createBeveledDeckGeo(0.95, 1.9, 0.12, 0.08, 0.03),
          bannerMat
        );
        banner.position.set(gx, 1.35, gz + 0.35);
        this.arenaGroup.add(banner);

        const lantern = new THREE.Mesh(
          new THREE.SphereGeometry(0.28, 12, 10),
          lanternMat
        );
        lantern.position.set(gx, 2.7, gz);
        this.arenaGroup.add(lantern);
        this.ambientFloaters.push({
          mesh: lantern,
          baseY: 2.7,
          speed: 1.8,
          phase: i * 0.9,
          spin: 0.4,
        });
      }
    } else {
      // fractured_void
      const shardMat = new THREE.MeshStandardMaterial({
        color: '#312E81',
        emissive: '#7C3AED',
        emissiveIntensity: 0.45,
        roughness: 0.28,
        metalness: 0.65,
      });
      const crystalMat = new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#A855F7',
        emissiveIntensity: 0.72,
        roughness: 0.18,
        metalness: 0.78,
      });
      const shardGeo = new THREE.OctahedronGeometry(1.15, 0);
      const shardCoords: Array<[number, number, number, number]> = [
        [-8.0, 0.9, -4.8, 1.1],
        [-4.2, 2.1, -6.9, 0.95],
        [0.0, 2.6, -7.6, 1.2],
        [4.5, 1.8, -6.6, 0.9],
        [8.1, 0.8, -4.5, 1.15],
        [-7.2, -1.2, 2.6, 0.65],
        [7.4, -1.0, 2.4, 0.7],
      ];
      for (let i = 0; i < shardCoords.length; i += 1) {
        const [sx, sy, sz, ss] = shardCoords[i];
        const shard = new THREE.Mesh(
          shardGeo,
          i % 2 === 0 ? shardMat : crystalMat
        );
        shard.position.set(sx, sy, sz);
        shard.scale.set(ss * 0.7, ss * 1.45, ss * 0.7);
        this.arenaGroup.add(shard);
        this.ambientFloaters.push({
          mesh: shard,
          baseY: sy,
          speed: 1.4 + (i % 3) * 0.35,
          phase: i * 1.25,
          spin: 0.48,
        });
      }
    }
  }

  public setArenaTheme(arenaId: PvpArenaThemeId): void {
    const next = PVP_ARENA_THEMES[arenaId];
    if (!next || next.id === this.arenaTheme.id) return;
    this.buildArenaEnvironment(next);
  }

  public syncStateSnapshot(next: PvpClashSyncState): void {
    this.syncState = next;
    this.meState.spec = next.me;
    this.rivalState.spec = next.rival;
    this.syncEquippedPet(next.equippedPet);
  }

  public triggerEvolution(
    side: 'me' | 'rival',
    nextSpec: PvpFighterVisualSpec,
    accentColor: string
  ): void {
    const target = side === 'me' ? this.meState : this.rivalState;
    const isPlayer = side === 'me';

    // Rebuild 3D rig cleanly for the new evolved phase
    this.scene.remove(target.rig.root);
    disposeGroup3D(target.rig.root);
    const rebuilt = this.createFighterRig(nextSpec, isPlayer);
    rebuilt.root.position.set(target.posX, target.posY, target.posZ);
    rebuilt.root.rotation.y = target.baseYaw;
    this.scene.add(rebuilt.root);
    target.rig = rebuilt;
    target.spec = nextSpec;
    target.evoTimer = 1.25;
    target.evoColor = accentColor || nextSpec.auraColor || '#FACC15';

    this.evoGroup.position.set(target.homeX, 0, target.homeZ);
    this.evoGroup.visible = true;
    this.evoPillarMat.color.set(target.evoColor);
    this.evoHaloMat.color.set(target.evoColor);

    this.camZoomSide = side;
    this.camZoomTimer = 1.15;
    this.camShakeTimer = 0.42;
    this.camShakeStrength = 0.22;

    // Dramatic crimson evolution meteorite on side lane
    this.spawnMeteorite('critical');
  }

  public triggerAction(ev: PvpClashActionTrigger): void {
    const actor = ev.actorSide === 'me' ? this.meState : this.rivalState;
    const target = ev.targetSide === 'me' ? this.meState : this.rivalState;

    if (ev.kind === 'guard') {
      actor.guardFlashTimer = 0.65;
      this.counterBurstSide = ev.actorSide;
      this.counterBurstTimer = 0.48;
      this.counterBurstMat.color.set('#22C55E');
      if (ev.actorSide === 'me') this.petPulseTimer = 0.45;
      return;
    }

    if (ev.kind === 'clash_reflect') {
      target.hitTimer = 0.55;
      actor.guardFlashTimer = 0.65;
      this.counterBurstSide = ev.actorSide;
      this.counterBurstTimer = 0.62;
      this.counterBurstMat.color.set('#E62129');
      this.camMicroShiftTimer = 0.35;
      this.camMicroShiftDir = ev.actorSide === 'me' ? -1 : 1;
      this.camShakeTimer = 0.28;
      this.camShakeStrength = 0.16;
      return;
    }

    if (ev.kind === 'strike') {
      actor.attackKind = 'strike';
      actor.attackTimer = 0.48;
      target.hitTimer = 0.38;
      if (ev.actorSide === 'me') this.petPulseTimer = 0.35;
      if (ev.blocked) {
        this.counterBurstSide = ev.targetSide;
        this.counterBurstTimer = 0.42;
        this.counterBurstMat.color.set('#38BDF8');
        this.camMicroShiftTimer = 0.28;
        this.camMicroShiftDir = ev.targetSide === 'me' ? -1 : 1;
      }
      if (ev.crit) {
        this.camZoomSide = ev.targetSide;
        this.camZoomTimer = 0.52;
        this.camShakeTimer = 0.24;
        this.camShakeStrength = 0.15;
      }
      return;
    }

    if (
      ev.kind === 'special' ||
      ev.kind === 'ultimate' ||
      ev.kind === 'clash_win'
    ) {
      const isUlt = ev.kind === 'ultimate' || ev.kind === 'clash_win';
      actor.attackKind = isUlt ? 'ultimate' : 'special';
      actor.attackTimer = isUlt ? 0.85 : 0.58;
      target.hitTimer = isUlt ? 0.65 : 0.45;
      if (ev.actorSide === 'me') this.petPulseTimer = 0.55;

      this.beamDuration = isUlt ? 0.68 : 0.44;
      this.beamTimer = this.beamDuration;
      this.beamFromX = actor.homeX + (ev.actorSide === 'me' ? 0.65 : -0.65);
      this.beamToX = target.homeX;
      this.beamMat.color.set(ev.accentColor || actor.spec.auraColor || '#38BDF8');
      this.beamHeadMat.color.set(ev.accentColor || '#FACC15');
      this.beamGroup.visible = true;

      if (ev.blocked) {
        this.counterBurstSide = ev.targetSide;
        this.counterBurstTimer = 0.48;
        this.counterBurstMat.color.set('#38BDF8');
        this.camMicroShiftTimer = 0.32;
        this.camMicroShiftDir = ev.targetSide === 'me' ? -1 : 1;
      }
      if (isUlt || ev.crit) {
        this.camZoomSide = isUlt ? 'center' : ev.targetSide;
        this.camZoomTimer = isUlt ? 0.82 : 0.58;
        this.camShakeTimer = isUlt ? 0.42 : 0.26;
        this.camShakeStrength = isUlt ? 0.24 : 0.15;
      }
      if (isUlt) {
        this.spawnMeteorite('critical');
      }
    }
  }

  private spawnMeteorite(forceVariant?: 'normal' | 'critical'): void {
    const slot = this.meteorPool.find((m) => !m.active);
    if (!slot) return;

    const spot =
      METEOR_SAFE_SPOTS[this.meteorSpotCursor % METEOR_SAFE_SPOTS.length];
    this.meteorSpotCursor += 1;

    const st = this.syncState;
    const highIntensity =
      st.clashActive ||
      st.round >= 4 ||
      st.me.hpPct <= 40 ||
      st.rival.hpPct <= 40 ||
      st.me.auraPct >= 85 ||
      st.rival.auraPct >= 85;
    const variant: 'normal' | 'critical' =
      forceVariant || (highIntensity && Math.random() < 0.65 ? 'critical' : 'normal');

    const colorHex = variant === 'critical' ? '#E62129' : '#F59E0B';
    slot.active = true;
    slot.variant = variant;
    slot.x = spot[0] + (Math.random() - 0.5) * 0.45;
    slot.z = spot[1];
    slot.phase = 'warn';
    slot.maxWarn = variant === 'critical' ? 0.85 : 1.0;
    slot.timer = slot.maxWarn;
    slot.impacted = false;

    slot.group.visible = true;
    slot.group.position.set(slot.x, 0, slot.z);
    slot.outerRing.visible = true;
    slot.closingRing.visible = true;
    slot.crossA.visible = true;
    slot.crossB.visible = true;
    slot.boulder.visible = true;
    slot.boulder.position.set(0, 9.5, 0);
    slot.shockRing.visible = false;
    slot.scorchMesh.visible = false;

    slot.outerMat.color.set(colorHex);
    slot.closingMat.color.set(variant === 'critical' ? '#FCA5A5' : '#FACC15');
    slot.boulderCoreMat.emissive.set(colorHex);
    slot.boulderFlameMat.color.set(variant === 'critical' ? '#E62129' : '#F97316');
    slot.shockMat.color.set(colorHex);
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync =
        typeof gl.fenceSync === 'function'
          ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
          : null;
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync
          ? gl.getSyncParameter(sync, gl.SYNC_STATUS)
          : gl.SIGNALED;
        if (sync && status === gl.UNSIGNALED) {
          this.rafId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.rafId = window.setTimeout(() => this.tick(), 65);
        }
      };
      this.rafId = window.setTimeout(poll, 5);
    } else {
      this.rafId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.06, Math.max(0.001, (now - this.lastTickMs) / 1000));
    this.lastTickMs = now;
    this.animTime += dt;

    this.updateScene(dt);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  }

  private updateScene(dt: number): void {
    const st = this.syncState;

    // 1. Ambient background floaters
    for (let i = 0; i < this.ambientFloaters.length; i += 1) {
      const item = this.ambientFloaters[i];
      item.mesh.position.y =
        item.baseY + Math.sin(this.animTime * item.speed + item.phase) * 0.18;
      item.mesh.rotation.y += dt * item.spin;
    }

    // 2. Fighter poses, animations & hit flashes
    this.updateFighter(this.meState, dt, st.matchStatus, st.winnerSide);
    this.updateFighter(this.rivalState, dt, st.matchStatus, st.winnerSide);

    // 3. Allied Pet companion bobbing & support pulse
    if (this.petRig) {
      if (this.petPulseTimer > 0) this.petPulseTimer = Math.max(0, this.petPulseTimer - dt);
      const pulse = this.petPulseTimer > 0 ? 1 + Math.sin((this.petPulseTimer / 0.55) * Math.PI) * 0.18 : 1;
      this.petRig.root.position.set(PET_HOME_X, 0, PET_HOME_Z);
      this.petRig.bodyPivot.position.y = 0.08 + Math.sin(this.animTime * 4.4) * 0.11;
      this.petRig.bodyPivot.rotation.y =
        Math.PI * 0.42 + Math.sin(this.animTime * 2.1) * 0.14;
      this.petRig.bodyPivot.scale.setScalar(pulse);
      if (this.petPulseTimer > 0) {
        const prog = 1 - Math.min(1, this.petPulseTimer / 0.55);
        this.petRig.shockwaveRing.visible = true;
        this.petRig.shockwaveRing.scale.setScalar(1.2 + prog * 2.2);
        (this.petRig.shockwaveRing.material as THREE.MeshBasicMaterial).opacity =
          Math.max(0, (1 - prog) * 0.75);
      } else {
        this.petRig.shockwaveRing.visible = false;
      }
    }

    // 4. Ground Turn Indicator Ring (strictly under active turn fighter feet)
    if (st.matchStatus === 'active' && st.turnSide && !st.clashActive) {
      const turnFighter = st.turnSide === 'me' ? this.meState : this.rivalState;
      this.turnRingGroup.visible = true;
      this.turnRingGroup.position.set(turnFighter.posX, 0, turnFighter.posZ);
      this.turnInnerMesh.rotation.z = this.animTime * 2.4;
      const blink = st.turnUrgent
        ? 0.45 + 0.55 * Math.abs(Math.sin(this.animTime * 11))
        : 0.72 + 0.24 * Math.sin(this.animTime * 4.2);
      this.turnOuterMat.color.copy(st.turnUrgent ? _crimsonColor : _scratchColor.set('#38BDF8'));
      this.turnOuterMat.opacity = blink;
      this.turnInnerMat.color.copy(st.turnUrgent ? _crimsonColor : _scratchColor.set('#FACC15'));
      this.turnInnerMat.opacity = blink * 0.72;
      const ringScale = st.turnUrgent ? 1.0 + Math.sin(this.animTime * 10) * 0.06 : 1.0;
      this.turnRingGroup.scale.setScalar(ringScale);
    } else {
      this.turnRingGroup.visible = false;
    }

    // 5. Attack Energy Beam VFX
    if (this.beamTimer > 0) {
      this.beamTimer = Math.max(0, this.beamTimer - dt);
      const prog = 1 - this.beamTimer / Math.max(0.05, this.beamDuration);
      const curTipX = THREE.MathUtils.lerp(
        this.beamFromX,
        this.beamToX,
        Math.min(1, prog * 1.45)
      );
      const len = Math.max(0.4, Math.abs(curTipX - this.beamFromX));
      const midX = (this.beamFromX + curTipX) * 0.5;
      const pulseW = 1.0 + Math.sin(this.animTime * 42) * 0.18;

      this.beamGroup.visible = true;
      this.beamMesh.position.set(midX, 1.02, 0);
      this.beamMesh.scale.set(pulseW, len, pulseW);
      this.beamCoreMesh.position.set(midX, 1.02, 0);
      this.beamCoreMesh.scale.set(pulseW, len, pulseW);
      this.beamHeadMesh.position.set(curTipX, 1.02, 0);
      this.beamHeadMesh.scale.setScalar(1.1 + Math.sin(prog * Math.PI) * 0.7);
      const fade = Math.min(1, (this.beamTimer / Math.max(0.05, this.beamDuration)) * 1.6);
      this.beamMat.opacity = fade * 0.78;
      this.beamCoreMat.opacity = fade * 0.95;
      this.beamHeadMat.opacity = fade;
    } else {
      this.beamGroup.visible = false;
    }

    // 6. Live Clash Dual-Beam Collision
    if (st.clashActive && st.matchStatus === 'active') {
      this.clashGroup.visible = true;
      const centerX = THREE.MathUtils.lerp(-1.95, 1.95, st.clashBalance);
      const meStart = ME_HOME_X + 0.65;
      const rivalStart = RIVAL_HOME_X - 0.65;
      const meLen = Math.max(0.5, centerX - meStart);
      const rivalLen = Math.max(0.5, rivalStart - centerX);

      this.clashMeBeamMat.color.set(st.me.auraColor || '#38BDF8');
      this.clashMeBeam.position.set((meStart + centerX) * 0.5, 1.04, ME_HOME_Z * 0.4);
      this.clashMeBeam.scale.set(1 + Math.sin(this.animTime * 35) * 0.16, meLen, 1);

      this.clashRivalBeamMat.color.set(st.rival.auraColor || '#EF4444');
      this.clashRivalBeam.position.set((rivalStart + centerX) * 0.5, 1.04, RIVAL_HOME_Z * 0.4);
      this.clashRivalBeam.scale.set(1 + Math.cos(this.animTime * 35) * 0.16, rivalLen, 1);

      const sphereScale = 0.92 + Math.abs(Math.sin(this.animTime * 22)) * 0.34;
      this.clashSphere.position.set(centerX, 1.05, 0);
      this.clashSphere.scale.setScalar(sphereScale);
      this.clashRingA.position.set(centerX, 1.05, 0);
      this.clashRingA.rotation.set(this.animTime * 6.5, this.animTime * 4.2, 0);
      this.clashRingAMat.color.set(st.clashColor || '#FACC15');
      this.clashRingB.position.set(centerX, 1.05, 0);
      this.clashRingB.rotation.set(-this.animTime * 5.2, 0, this.animTime * 7.1);

      this.clashPointLight.position.set(centerX, 1.4, 0.3);
      this.clashPointLight.color.set(st.clashColor || '#FACC15');
      this.clashPointLight.intensity = 3.6 + Math.sin(this.animTime * 26) * 1.1;
    } else {
      this.clashGroup.visible = false;
      this.clashPointLight.intensity = THREE.MathUtils.damp(
        this.clashPointLight.intensity,
        0,
        7,
        dt
      );
    }

    // 7. Evolution Pillar & Shockwave
    const activeEvo =
      this.meState.evoTimer > 0
        ? this.meState
        : this.rivalState.evoTimer > 0
        ? this.rivalState
        : null;
    if (activeEvo) {
      const p = 1 - activeEvo.evoTimer / 1.25;
      const env = Math.sin(Math.min(1, p) * Math.PI);
      this.evoGroup.visible = true;
      this.evoGroup.position.set(activeEvo.posX, 0, activeEvo.posZ);
      this.evoPillarMat.opacity = env * 0.46;
      this.evoPillar.scale.set(0.75 + env * 0.55, 1, 0.75 + env * 0.55);
      this.evoRingMat.opacity = Math.max(0, (1 - p) * 0.85);
      this.evoRing.scale.setScalar(1.0 + p * 4.4);
      this.evoHalo.position.y = 0.3 + p * 2.8;
      this.evoHaloMat.opacity = env * 0.85;
      this.evoHalo.scale.setScalar(0.9 + p * 0.65);
    } else {
      this.evoGroup.visible = false;
    }

    // 8. Guard / Counter Burst
    if (this.counterBurstTimer > 0) {
      this.counterBurstTimer = Math.max(0, this.counterBurstTimer - dt);
      const p = 1 - this.counterBurstTimer / 0.62;
      const cf = this.counterBurstSide === 'me' ? this.meState : this.rivalState;
      this.counterBurstRing.visible = true;
      this.counterBurstRing.position.set(cf.posX, 0.09, cf.posZ);
      this.counterBurstRing.scale.setScalar(1.0 + p * 2.4);
      this.counterBurstMat.opacity = Math.max(0, (1 - p) * 0.85);
    } else {
      this.counterBurstRing.visible = false;
    }

    // 9. Pooled Sky Meteorites (auto-paced, strict max 3 active, clear of feet)
    this.updateMeteorites(dt);

    // 10. Dynamic Choreography Camera
    this.updateCamera(dt);
  }

  private updateFighter(
    f: FighterRuntimeState,
    dt: number,
    matchStatus: 'active' | 'finished',
    winnerSide: 'me' | 'rival' | null
  ): void {
    if (f.attackTimer > 0) f.attackTimer = Math.max(0, f.attackTimer - dt);
    if (f.hitTimer > 0) f.hitTimer = Math.max(0, f.hitTimer - dt);
    if (f.guardFlashTimer > 0) f.guardFlashTimer = Math.max(0, f.guardFlashTimer - dt);
    if (f.evoTimer > 0) f.evoTimer = Math.max(0, f.evoTimer - dt);

    const isWinner = matchStatus === 'finished' && winnerSide === f.side;
    const isDefeated = matchStatus === 'finished' && winnerSide !== null && winnerSide !== f.side;

    const dirSign = f.side === 'me' ? 1 : -1;
    let targetX = f.homeX;
    let targetY = f.spec.profile.hover ? 0.14 + Math.sin(this.animTime * 3.4) * 0.06 : 0;
    let targetZ = f.homeZ;
    let leanX = 0;

    if (this.syncState.clashActive && matchStatus === 'active') {
      targetX = f.homeX + dirSign * 0.35;
      leanX = 0.24;
    } else if (f.attackTimer > 0) {
      if (f.attackKind === 'strike') {
        const dashCurve = Math.sin(Math.min(1, f.attackTimer / 0.48) * Math.PI);
        targetX = f.homeX + dirSign * dashCurve * 4.55;
        targetZ = THREE.MathUtils.lerp(f.homeZ, -f.homeZ, dashCurve * 0.72);
        leanX = 0.34 * dashCurve;
        targetY += dashCurve * 0.24;
      } else {
        targetX = f.homeX - dirSign * 0.22;
        leanX = -0.14;
        targetY += 0.12;
      }
    } else if (f.hitTimer > 0) {
      const recoil = Math.sin(Math.min(1, f.hitTimer / 0.45) * Math.PI);
      targetX = f.homeX - dirSign * recoil * 0.55;
      leanX = -0.28 * recoil;
    } else if (isWinner) {
      targetY += 0.22 + Math.sin(this.animTime * 3.8) * 0.08;
      leanX = -0.06;
    } else if (isDefeated) {
      targetY = -0.18;
      leanX = -0.45;
    }

    f.posX = THREE.MathUtils.damp(f.posX, targetX, 16, dt);
    f.posY = THREE.MathUtils.damp(f.posY, targetY, 14, dt);
    f.posZ = THREE.MathUtils.damp(f.posZ, targetZ, 16, dt);

    const rig = f.rig;
    rig.root.position.set(f.posX, Math.max(-0.24, f.posY), f.posZ);
    rig.root.rotation.y = f.baseYaw;

    // Grounded shadow follows horizontal fighter X/Z and tightens softly on air/hover
    rig.shadowDisc.position.y = Math.max(0.016, 0.018 - Math.max(0, f.posY));
    rig.shadowDisc.scale.setScalar(Math.max(0.72, 1 - Math.max(0, f.posY) * 0.24));

    const breathWave =
      matchStatus === 'active'
        ? Math.sin(this.animTime * (f.spec.profile.bobSpeed || 4.2) + f.homeX)
        : Math.sin(this.animTime * 3.0 + f.homeX) * 0.5;
    const idleBob = matchStatus === 'active' ? breathWave * 0.035 : 0;
    rig.bodyPivot.position.y = idleBob;
    rig.bodyPivot.rotation.x = THREE.MathUtils.damp(
      rig.bodyPivot.rotation.x,
      leanX,
      14,
      dt
    );

    // Expressive torso, head & limbs
    const isAttacking = f.attackTimer > 0 || (this.syncState.clashActive && matchStatus === 'active');
    const isGuarding = f.spec.guarding || f.guardFlashTimer > 0;
    if (isDefeated) {
      rig.torsoGroup.rotation.set(0.18, 0, 0);
      rig.headGroup.rotation.set(0.22, 0, 0);
      rig.leftArm.rotation.x = 0.35;
      rig.rightArm.rotation.x = 0.28;
      rig.leftLeg.rotation.x = 0.45;
      rig.rightLeg.rotation.x = -0.35;
    } else if (isAttacking) {
      rig.torsoGroup.rotation.set(0.12, -0.24, 0);
      rig.headGroup.rotation.set(-0.08, 0.18, 0);
      rig.rightArm.rotation.x = -1.35;
      rig.leftArm.rotation.x = this.syncState.clashActive ? -1.3 : 0.45;
      rig.leftLeg.rotation.x = -0.28;
      rig.rightLeg.rotation.x = 0.32;
    } else if (isGuarding) {
      rig.torsoGroup.rotation.set(-0.04, 0.14, 0);
      rig.headGroup.rotation.set(-0.06, -0.1, 0);
      rig.leftArm.rotation.x = -0.95;
      rig.rightArm.rotation.x = -0.95;
      rig.leftArm.rotation.z = -0.38;
      rig.rightArm.rotation.z = 0.38;
    } else {
      const stanceWave = Math.sin(this.animTime * 4.0) * 0.08;
      rig.torsoGroup.rotation.set(breathWave * 0.032, 0.12 + breathWave * 0.024, 0);
      rig.headGroup.rotation.set(-0.06 - breathWave * 0.018, -0.1, 0);
      rig.leftArm.rotation.x = -0.45 + stanceWave;
      rig.rightArm.rotation.x = -0.32 - stanceWave;
      rig.leftArm.rotation.z = 0.14;
      rig.rightArm.rotation.z = -0.14;
      rig.leftLeg.rotation.x = 0.12;
      rig.rightLeg.rotation.x = -0.12;
    }

    // Shield dome for guarding
    if (rig.shieldDome) {
      rig.shieldDome.visible = isGuarding && !isDefeated;
      if (rig.shieldDome.visible) {
        const s = 1.14 + Math.sin(this.animTime * 6) * 0.04;
        rig.shieldDome.scale.setScalar(s);
      }
    }

    // Aura ring & hit flash feedback
    rig.auraRing.rotation.z = this.animTime * 1.4;
    const hitFlash = f.hitTimer > 0 ? Math.min(1, f.hitTimer / 0.24) : 0;
    for (let i = 0; i < rig.flashMaterials.length; i += 1) {
      const mat = rig.flashMaterials[i];
      const base = rig.baseEmissives[i];
      if (!base) continue;
      if (hitFlash > 0.05) {
        mat.emissive.copy(_whiteColor).lerp(_crimsonColor, 0.35);
        mat.emissiveIntensity = base.intensity + hitFlash * 1.45;
      } else {
        mat.emissive.copy(base.color);
        mat.emissiveIntensity = base.intensity;
      }
    }

    // Facial expressions synced with action
    const expr =
      f.hitTimer > 0 || isDefeated
        ? 'hit'
        : isAttacking || f.evoTimer > 0 || isWinner
        ? 'attack'
        : f.spec.auraPct >= 65
        ? 'fierce'
        : 'default';
    applyRigExpression3D(rig, expr, this.animTime);
  }

  private updateMeteorites(dt: number): void {
    const st = this.syncState;
    if (st.matchStatus === 'active') {
      this.meteorSpawnCooldown -= dt;
      if (this.meteorSpawnCooldown <= 0) {
        this.spawnMeteorite();
        const intense = st.clashActive || st.round >= 4;
        this.meteorSpawnCooldown = intense ? 1.85 : 3.2;
      }
    }

    for (let i = 0; i < this.meteorPool.length; i += 1) {
      const m = this.meteorPool[i];
      if (!m.active) continue;

      if (m.phase === 'warn') {
        m.timer -= dt;
        const prog = 1 - Math.max(0, m.timer / m.maxWarn);
        const closingScale = 2.6 - prog * 1.75;
        m.closingRing.scale.setScalar(Math.max(0.35, closingScale));
        m.outerRing.rotation.z = this.animTime * 2.5;
        m.boulder.position.y = THREE.MathUtils.lerp(9.5, 0.28, Math.pow(prog, 2.2));
        m.boulder.rotation.set(this.animTime * 4, this.animTime * 3, 0);

        if (m.timer <= 0) {
          m.phase = 'impact';
          m.timer = 0.65;
          m.outerRing.visible = false;
          m.closingRing.visible = false;
          m.crossA.visible = false;
          m.crossB.visible = false;
          m.boulder.visible = false;
          m.shockRing.visible = true;
          m.scorchMesh.visible = true;
          if (!m.impacted) {
            m.impacted = true;
            this.camShakeTimer = Math.max(this.camShakeTimer, 0.16);
            this.camShakeStrength = Math.max(
              this.camShakeStrength,
              m.variant === 'critical' ? 0.14 : 0.08
            );
            this.onMeteorImpact?.(m.variant);
          }
        }
      } else {
        m.timer -= dt;
        const p = 1 - Math.max(0, m.timer / 0.65);
        m.shockRing.scale.setScalar(0.85 + p * 2.1);
        m.shockMat.opacity = Math.max(0, (1 - p) * 0.85);
        m.scorchMat.opacity = Math.max(0, (1 - p) * 0.55);
        if (m.timer <= 0) {
          m.active = false;
          m.group.visible = false;
        }
      }
    }
  }

  private updateCamera(dt: number): void {
    const st = this.syncState;

    if (this.camZoomTimer > 0) this.camZoomTimer = Math.max(0, this.camZoomTimer - dt);
    if (this.camShakeTimer > 0) this.camShakeTimer = Math.max(0, this.camShakeTimer - dt);
    if (this.camMicroShiftTimer > 0)
      this.camMicroShiftTimer = Math.max(0, this.camMicroShiftTimer - dt);

    // Base neutral 3/4 wide framing showing both fighters, pet, and turn ring
    let goalPosX = 0;
    let goalPosY = 4.55;
    let goalPosZ = 9.75;
    let goalLookX = 0;
    let goalLookY = 0.96;
    let goalLookZ = 0;

    if (st.matchStatus === 'finished' && st.winnerSide) {
      const winner = st.winnerSide === 'me' ? this.meState : this.rivalState;
      const orbit = Math.sin(this.animTime * 0.7) * 1.15;
      goalPosX = winner.homeX * 0.85 + orbit;
      goalPosY = 2.85;
      goalPosZ = 6.2;
      goalLookX = winner.homeX * 0.85;
      goalLookY = 1.05;
    } else if (st.clashActive) {
      const centerX = THREE.MathUtils.lerp(-1.4, 1.4, st.clashBalance);
      goalPosX = centerX * 0.45;
      goalPosY = 3.55;
      goalPosZ = 7.85;
      goalLookX = centerX * 0.5;
      goalLookY = 1.05;
    } else if (this.camZoomTimer > 0) {
      const focusX =
        this.camZoomSide === 'me'
          ? ME_HOME_X * 0.65
          : this.camZoomSide === 'rival'
          ? RIVAL_HOME_X * 0.65
          : 0;
      goalPosX = focusX;
      goalPosY = 3.25;
      goalPosZ = 7.05;
      goalLookX = focusX;
      goalLookY = 1.04;
    }

    if (this.camMicroShiftTimer > 0) {
      goalPosX += this.camMicroShiftDir * Math.sin((this.camMicroShiftTimer / 0.35) * Math.PI) * 0.55;
    }

    this.camTargetPos.set(goalPosX, goalPosY, goalPosZ);
    this.camTargetLook.set(goalLookX, goalLookY, goalLookZ);

    this.camCurrentPos.x = THREE.MathUtils.damp(this.camCurrentPos.x, this.camTargetPos.x, 6.5, dt);
    this.camCurrentPos.y = THREE.MathUtils.damp(this.camCurrentPos.y, this.camTargetPos.y, 6.5, dt);
    this.camCurrentPos.z = THREE.MathUtils.damp(this.camCurrentPos.z, this.camTargetPos.z, 6.5, dt);

    this.camCurrentLook.x = THREE.MathUtils.damp(this.camCurrentLook.x, this.camTargetLook.x, 7.5, dt);
    this.camCurrentLook.y = THREE.MathUtils.damp(this.camCurrentLook.y, this.camTargetLook.y, 7.5, dt);
    this.camCurrentLook.z = THREE.MathUtils.damp(this.camCurrentLook.z, this.camTargetLook.z, 7.5, dt);

    _scratchV3A.copy(this.camCurrentPos);
    if (this.camShakeTimer > 0) {
      const s = this.camShakeStrength * (this.camShakeTimer / 0.42);
      _scratchV3A.x += (Math.random() - 0.5) * s * 2;
      _scratchV3A.y += (Math.random() - 0.5) * s * 1.4;
    }

    this.camera.position.copy(_scratchV3A);
    this.camera.lookAt(_scratchV3B.copy(this.camCurrentLook));
  }

  private setupResizeObserver(): void {
    const onResize = () => {
      if (this.disposed) return;
      const w = Math.max(1, this.mountEl.clientWidth || 640);
      const h = Math.max(1, this.mountEl.clientHeight || 360);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    };

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(onResize);
      this.resizeObserver.observe(this.mountEl);
    } else {
      window.addEventListener('resize', onResize);
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      window.clearTimeout(this.rafId);
      this.rafId = 0;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    if (this.skyBackdropTex) {
      this.skyBackdropTex.dispose();
      this.skyBackdropTex = null;
    }
    if (this.floorTex) {
      this.floorTex.dispose();
      this.floorTex = null;
    }

    disposeGroup3D(this.scene);

    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.mountEl) {
      this.mountEl.removeChild(this.renderer.domElement);
    }
  }
}
