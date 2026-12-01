import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { MiniPetDef } from '../data/petsCatalog';
import type {
  ArenaBiomeTheme,
  ArenaObstacle,
  ChibiVisualProfile,
  EnemyTelegraphPattern,
  ProjectileVisualStyle,
} from '../data/roomVisualCatalog';
import { getArenaAssetPath } from '../data/sagasCatalog';
import type { AnimeAccessoryDef } from '../types/animefit';
import {
  buildChibiRig3D,
  buildPetRig3D,
  disposeGroup3D,
  getAuraRingTexture,
  getSoftShadowTexture,
  type ChibiRig3D,
  type PetRig3D,
} from './chibiBuilder3D';

export const WORLD_SCALE = 1 / 24;

// Pre-allocated scratch math objects (zero GC per frame)
const _v3 = new THREE.Vector3();
const _v3Proj = new THREE.Vector3();
const _flashColor = new THREE.Color(0xffffff);

export interface SyncEnemyInput {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  facingAngle: number;
  walkPhase: number;
  attackAnimTimer: number;
  hitFlashTimer: number;
  isBoss: boolean;
  bossPhase2: boolean;
  telegraphKind: 'none' | EnemyTelegraphPattern;
  telegraphTimer: number;
  telegraphMax: number;
  targetX: number;
  targetY: number;
  aoePoints: Array<{ x: number; y: number; r: number }>;
  telegraphColor: string;
}

export interface SyncProjectileInput {
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  style: ProjectileVisualStyle;
  color: string;
  coreColor: string;
}

export interface SyncHazardInput {
  x: number;
  y: number;
  r: number;
  timer: number;
  maxTimer: number;
  color: string;
}

export interface SyncParticleInput {
  x: number;
  y: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface SyncFloatInput {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface ArenaFrameSyncPayload {
  animTime: number;
  shakeTimer: number;
  portalOpen: boolean;
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facingAngle: number;
    walkPhase: number;
    isMoving: boolean;
    attackAnimTimer: number;
    hitFlashTimer: number;
    invulnTimer: number;
    dashTimer: number;
    hp: number;
    maxHp: number;
    shieldCharges: number;
  };
  pet: {
    x: number;
    y: number;
    angle: number;
    castFlashTimer: number;
    shockwaveTimer: number;
    shockwaveX: number;
    shockwaveY: number;
  } | null;
  enemies: SyncEnemyInput[];
  projectiles: SyncProjectileInput[];
  antiCampStrikes: SyncHazardInput[];
  particles: SyncParticleInput[];
  floats: SyncFloatInput[];
  lockTargetId: number | null;
  hudOverlay: {
    playerHpFill: HTMLDivElement | null;
    playerBarWrap: HTMLDivElement | null;
    enemyBars: Map<
      number,
      {
        wrap: HTMLDivElement | null;
        hpFill: HTMLDivElement | null;
        phase2Badge: HTMLSpanElement | null;
      }
    >;
    floatLayer: HTMLDivElement | null;
  };
}

export interface ArenaSceneInitConfig {
  mountEl: HTMLDivElement;
  arenaW: number;
  arenaH: number;
  wallPad: number;
  wallTop: number;
  theme: ArenaBiomeTheme;
  obstacles: ArenaObstacle[];
  portalOpen: boolean;
  playerMeta: {
    charId: string;
    stageIndex: number;
    profile: ChibiVisualProfile;
    equippedAccessories: AnimeAccessoryDef[];
  };
  equippedPet: MiniPetDef | null;
  onWebGlFallback?: () => void;
}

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
    return /SwiftShader|llvmpipe|Software|Mesa/i.test(rendererStr);
  } catch {
    return false;
  }
}

function buildFlagstoneFloorTexture(theme: ArenaBiomeTheme): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = theme.tileCrack || '#0B1120';
    ctx.fillRect(0, 0, 512, 512);

    const cols = 4;
    const rows = 4;
    const cw = 512 / cols;
    const ch = 512 / rows;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = c * cw + 4;
        const y = r * ch + 4;
        const w = cw - 8;
        const h = ch - 8;
        const parity = (r + c) % 2 === 0;
        const baseColor = ((r * 7 + c * 13) % 3) === 0 ? theme.floorBase : theme.floorAlt;

        // Subtle sculpted bevel gradient across each flagstone
        const tileGrad = ctx.createLinearGradient(x, y, x + w, y + h);
        tileGrad.addColorStop(0, baseColor);
        tileGrad.addColorStop(0.55, parity ? theme.floorHighlight : baseColor);
        tileGrad.addColorStop(1, theme.floorAlt);
        ctx.fillStyle = tileGrad;
        ctx.fillRect(x, y, w, h);

        // Chiseled top/left catchlight + deep bottom/right grout shadow
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(x, y, w, 4);
        ctx.fillRect(x, y, 4, h);
        ctx.fillStyle = 'rgba(2,6,23,0.58)';
        ctx.fillRect(x, y + h - 5, w, 5);
        ctx.fillRect(x + w - 5, y, 5, h);

        // Weathered mineral speckles
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(x + ((c * 29 + 14) % (w - 22)), y + ((r * 37 + 16) % (h - 22)), 8, 5);
        ctx.fillStyle = 'rgba(2,6,23,0.18)';
        ctx.fillRect(x + ((r * 41 + 22) % (w - 22)), y + ((c * 19 + 28) % (h - 22)), 10, 6);

        // Carved stone fissure + biome inset fleck
        ctx.strokeStyle = 'rgba(2,6,23,0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.22, y + h * 0.18);
        ctx.lineTo(x + w * 0.46, y + h * 0.52);
        ctx.lineTo(x + w * 0.68, y + h * 0.72);
        ctx.stroke();

        if ((r * 3 + c) % 4 === 0) {
          ctx.fillStyle = theme.accentColor;
          ctx.globalAlpha = 0.18;
          ctx.fillRect(x + w * 0.44, y + h * 0.44, 12, 12);
          ctx.globalAlpha = 1;
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 5.0);
  return tex;
}

function buildFloorBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep mortar seams
    ctx.fillStyle = '#141414';
    ctx.fillRect(0, 0, 512, 512);

    const cols = 4;
    const rows = 4;
    const cw = 512 / cols;
    const ch = 512 / rows;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = c * cw + 4;
        const y = r * ch + 4;
        const w = cw - 8;
        const h = ch - 8;
        ctx.fillStyle = '#B8B8B8';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#E5E5E5';
        ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
        // Carved fissure recess
        ctx.strokeStyle = '#404040';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.22, y + h * 0.18);
        ctx.lineTo(x + w * 0.46, y + h * 0.52);
        ctx.lineTo(x + w * 0.68, y + h * 0.72);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 5.0);
  return tex;
}

function buildEmblemDecalTexture(
  emblemType: ArenaBiomeTheme['emblemType'],
  color: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    ctx.strokeStyle = color;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.28;

    if (emblemType === 'leaf') {
      ctx.beginPath();
      ctx.arc(128, 128, 56, 0.2, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(128, 128, 28, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(165, 165);
      ctx.lineTo(212, 206);
      ctx.stroke();
    } else if (emblemType === 'capsule_z') {
      ctx.beginPath();
      ctx.arc(128, 128, 86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(78, 82);
      ctx.lineTo(178, 82);
      ctx.lineTo(78, 174);
      ctx.lineTo(178, 174);
      ctx.stroke();
    } else if (emblemType === 'pirate_marine') {
      ctx.beginPath();
      ctx.arc(128, 118, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(64, 64);
      ctx.lineTo(192, 192);
      ctx.moveTo(192, 64);
      ctx.lineTo(64, 192);
      ctx.stroke();
    } else if (emblemType === 'demon_ward') {
      ctx.beginPath();
      ctx.moveTo(128, 36);
      ctx.lineTo(220, 128);
      ctx.lineTo(128, 220);
      ctx.lineTo(36, 128);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(128, 128, 32, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(128, 116, 52, Math.PI, 0);
      ctx.lineTo(128, 186);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(128, 186);
      ctx.lineTo(128, 226);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ArenaScene3DController {
  private mountEl: HTMLDivElement;
  private arenaW: number;
  private arenaH: number;
  private wallPad: number;
  private wallTop: number;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private isSoftwareGl: boolean;
  private disposed = false;

  private arenaGroup = new THREE.Group();
  private entitiesGroup = new THREE.Group();
  private obstaclesGroup = new THREE.Group();
  private vfxGroup = new THREE.Group();

  private playerRig: ChibiRig3D | null = null;
  private petRig: PetRig3D | null = null;
  private enemyRigs = new Map<number, ChibiRig3D>();

  // Dynamic Scene Lighting & Key-Moment Emphasis
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private momentFlashLight: THREE.PointLight;
  private portalVortexMesh: THREE.Mesh | null = null;
  private portalLight: THREE.PointLight | null = null;
  private portalBannerRing: THREE.Mesh | null = null;
  private waterMeshes: THREE.Mesh[] = [];
  private lavaMeshes: THREE.Mesh[] = [];
  private ambientMotes: Array<{
    mesh: THREE.Mesh;
    baseX: number;
    baseY: number;
    baseZ: number;
    speed: number;
    phase: number;
    drift: number;
  }> = [];

  // Camera framing & key-moment kinetic focus timers
  private camDist = 34;
  private camCenterZ = 0.45;
  private smoothCamTargetX = 0;
  private smoothCamTargetZ = 0.45;
  private smoothCamZoom = 1;
  private roomEnterTimer = 0;
  private bossIntroTimer = 0;
  private portalFocusTimer = 0;
  private celebrationFlashTimer = 0;
  private prevPortalOpen = false;
  private prevBossPhase2 = false;
  private lastSyncAnimTime = 0;
  private vpW = 420;
  private vpH = 740;
  private lastThemeKey = '';

  // Target reticle
  private reticleMesh: THREE.Mesh;

  // Pooled 3D VFX meshes (zero GC)
  private projectilePool: Array<{
    group: THREE.Group;
    core: THREE.Mesh;
    glow: THREE.Mesh;
    coreMat: THREE.MeshBasicMaterial;
    glowMat: THREE.MeshBasicMaterial;
  }> = [];
  private telegraphPool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
  }> = [];
  private particlePool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
  }> = [];

  constructor(config: ArenaSceneInitConfig) {
    this.mountEl = config.mountEl;
    this.arenaW = config.arenaW;
    this.arenaH = config.arenaH;
    this.wallPad = config.wallPad;
    this.wallTop = config.wallTop;
    this.camCenterZ =
      ((config.wallTop + config.arenaH - config.wallPad) * 0.5 -
        config.arenaH * 0.5) *
      WORLD_SCALE;

    this.isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      config.onWebGlFallback?.();
      throw new Error('WebGL unavailable');
    }

    this.renderer = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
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

    // Environment PBR reflections via RoomEnvironment
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      this.envRT = pmrem.fromScene(roomEnv, 0.04);
      this.scene.environment = this.envRT.texture;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      // Safe fallback lighting still illuminates PBR cleanly
    }

    // 51 deg FOV + ~50 deg camera pitch creates deeper spatial depth while keeping courtyard readable
    this.camera = new THREE.PerspectiveCamera(51, 1, 0.5, 220);

    // Three-point + outdoor biome-responsive atmosphere lighting
    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x161d2b, 0.96);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff3de, 1.85);
    this.keyLight.position.set(11, 24, 13);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 4;
    this.keyLight.shadow.camera.far = 60;
    this.keyLight.shadow.camera.left = -14;
    this.keyLight.shadow.camera.right = 14;
    this.keyLight.shadow.camera.top = 18;
    this.keyLight.shadow.camera.bottom = -18;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.88);
    this.rimLight.position.set(-12, 13, -18);
    this.scene.add(this.rimLight);

    this.momentFlashLight = new THREE.PointLight('#FACC15', 0, 22);
    this.momentFlashLight.position.set(0, 4.5, -2);
    this.scene.add(this.momentFlashLight);

    this.scene.add(this.arenaGroup);
    this.scene.add(this.obstaclesGroup);
    this.scene.add(this.entitiesGroup);
    this.scene.add(this.vfxGroup);

    // Target lock reticle
    const retMat = new THREE.MeshBasicMaterial({
      map: getAuraRingTexture(),
      color: '#FACC15',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.reticleMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), retMat);
    this.reticleMesh.rotation.x = -Math.PI / 2;
    this.reticleMesh.position.y = 0.06;
    this.reticleMesh.visible = false;
    this.vfxGroup.add(this.reticleMesh);

    this.initPools();
    this.rebuildBiomeEnvironment(config.theme, config.portalOpen);
    this.rebuildObstacles(config.obstacles);
    this.setPlayerAndPet(config.playerMeta, config.equippedPet);
    this.resize();
  }

  private toWorldX(px: number): number {
    return (px - this.arenaW * 0.5) * WORLD_SCALE;
  }

  private toWorldZ(py: number): number {
    return (py - this.arenaH * 0.5) * WORLD_SCALE;
  }

  private initPools(): void {
    const sphereGeo = new THREE.SphereGeometry(1, 12, 10);
    const ringGeo = new THREE.RingGeometry(0.75, 1, 28);
    const planeGeo = new THREE.PlaneGeometry(1, 1);

    for (let i = 0; i < 64; i += 1) {
      const group = new THREE.Group();
      const coreMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
      const glowMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const core = new THREE.Mesh(sphereGeo, coreMat);
      const glow = new THREE.Mesh(sphereGeo, glowMat);
      glow.scale.setScalar(1.65);
      group.add(core);
      group.add(glow);
      group.visible = false;
      this.vfxGroup.add(group);
      this.projectilePool.push({ group, core, glow, coreMat, glowMat });
    }

    for (let i = 0; i < 14; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#EF4444',
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(i < 10 ? ringGeo : planeGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.06;
      mesh.visible = false;
      this.vfxGroup.add(mesh);
      this.telegraphPool.push({ mesh, mat });
    }

    for (let i = 0; i < 84; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#FACC15',
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(sphereGeo, mat);
      mesh.visible = false;
      this.vfxGroup.add(mesh);
      this.particlePool.push({ mesh, mat });
    }
  }

  public resize(): void {
    if (this.disposed) return;
    const rect = this.mountEl.getBoundingClientRect();
    const w = Math.max(300, Math.round(rect.width || window.innerWidth));
    const h = Math.max(420, Math.round(rect.height || window.innerHeight));
    this.vpW = w;
    this.vpH = h;

    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);

    // Responsive Archero framing: keeps full width readable on portrait phones + deeper 3D perspective
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov * 0.5);
    const tanHalfY = Math.tan(fovRad);
    const neededHalfW = 10.45;
    const neededHalfH = 14.85;
    const distW = neededHalfW / (tanHalfY * Math.max(0.36, aspect));
    const distH = neededHalfH / tanHalfY;
    this.camDist = Math.max(distW, distH);
  }

  public triggerRoomEnter(isBossRoom: boolean, accentColor = '#2DD4BF'): void {
    this.roomEnterTimer = 0.62;
    this.prevBossPhase2 = false;
    if (isBossRoom) {
      this.triggerBossIntro(accentColor);
    } else {
      this.momentFlashLight.color.set(accentColor);
      this.momentFlashLight.position.set(0, 5.5, -2.5);
      this.celebrationFlashTimer = 0.45;
    }
  }

  public triggerBossIntro(accentColor = '#EF4444'): void {
    this.bossIntroTimer = 1.25;
    this.momentFlashLight.color.set(accentColor);
    this.momentFlashLight.position.set(0, 4.2, -5.8);
    this.celebrationFlashTimer = 0.95;
  }

  public triggerPortalFocus(portalColor = '#2DD4BF'): void {
    this.portalFocusTimer = 1.15;
    this.momentFlashLight.color.set(portalColor);
    this.momentFlashLight.position.set(0, 3.8, -10.5);
    this.celebrationFlashTimer = 0.85;
  }

  public triggerCelebrationFlash(accentColor = '#FACC15'): void {
    this.momentFlashLight.color.set(accentColor);
    this.momentFlashLight.position.set(0, 4.8, 0);
    this.celebrationFlashTimer = 0.9;
  }

  public rebuildBiomeEnvironment(theme: ArenaBiomeTheme, portalOpen: boolean): void {
    const themeKey = `${theme.id}_${theme.backdropKey}_${theme.propStyle || ''}_${theme.waveBand ?? 0}_${theme.accentColor}_${theme.floorBase}`;
    if (this.lastThemeKey === themeKey) {
      this.setPortalState(portalOpen, theme);
      return;
    }
    this.lastThemeKey = themeKey;

    while (this.arenaGroup.children.length > 0) {
      const child = this.arenaGroup.children[0];
      this.arenaGroup.remove(child);
      disposeGroup3D(child);
    }
    this.ambientMotes = [];

    const horizonMap: Record<ArenaBiomeTheme['backdropType'], string> = {
      konoha_cliff: '#102318',
      city_cranes: '#162030',
      ocean_ships: '#0D253C',
      wisteria_night: '#170E28',
      storm_valley: '#101222',
    };
    const horizonHex = theme.horizonColor || horizonMap[theme.backdropType] || '#141A24';
    this.scene.background = new THREE.Color(horizonHex);
    this.scene.fog = new THREE.FogExp2(horizonHex, 0.0138);

    // Shift scene lighting temperature to match current saga/tier biome
    this.hemiLight.color.set(theme.ambientColor || '#E0F2FE');
    this.hemiLight.groundColor.set(horizonHex);
    this.keyLight.color.set(theme.keyLightColor || '#FFF3DE');
    this.rimLight.color.set(theme.rimLightColor || '#93C5FD');

    const innerW = (this.arenaW - this.wallPad * 2) * WORLD_SCALE;
    const innerH = (this.arenaH - this.wallPad - this.wallTop) * WORLD_SCALE;
    const minX = this.toWorldX(this.wallPad);
    const maxX = this.toWorldX(this.arenaW - this.wallPad);
    const minZ = this.toWorldZ(this.wallTop);
    const maxZ = this.toWorldZ(this.arenaH - this.wallPad);
    const midX = (minX + maxX) * 0.5;
    const midZ = (minZ + maxZ) * 0.5;

    // 1. Vast Exterior World Ground (eliminates floating box in void)
    const extGroundMat = new THREE.MeshStandardMaterial({
      color:
        theme.backdropType === 'ocean_ships'
          ? '#0A3E63'
          : theme.backdropType === 'konoha_cliff'
          ? '#182E1D'
          : theme.backdropType === 'wisteria_night'
          ? '#1A132B'
          : theme.propStyle === 'desert_spires'
          ? '#3E2A1A'
          : '#192232',
      roughness: theme.backdropType === 'ocean_ships' ? 0.22 : 0.9,
      metalness: theme.backdropType === 'ocean_ships' ? 0.34 : 0.06,
    });
    const extGround = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160),
      extGroundMat
    );
    extGround.rotation.x = -Math.PI / 2;
    extGround.position.y = -1.1;
    extGround.receiveShadow = true;
    this.arenaGroup.add(extGround);

    // 2. Courtyard Stone Floor with procedural PBR Flagstone + Bump Relief (+ optional textured floor PNG)
    const stoneTex = buildFlagstoneFloorTexture(theme);
    const bumpTex = buildFloorBumpTexture();
    const floorMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      bumpMap: bumpTex,
      bumpScale: 0.14,
      roughness: 0.74,
      metalness: 0.1,
    });
    const floorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(innerW + 0.6, 0.5, innerH + 0.6),
      floorMat
    );
    floorMesh.position.set(midX, -0.25, midZ);
    floorMesh.receiveShadow = true;
    this.arenaGroup.add(floorMesh);

    if (theme.isTexturedFloor) {
      const arenaAsset = getArenaAssetPath(theme.backdropKey || 'konoha');
      new THREE.TextureLoader().load(arenaAsset.src, (tex) => {
        if (this.disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2.4, 3.6);
        floorMat.map = tex;
        floorMat.needsUpdate = true;
      });
    }

    // Center Clan Emblem Carved Decal
    const emblemTex = buildEmblemDecalTexture(theme.emblemType, theme.accentColor);
    const emblemMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      new THREE.MeshBasicMaterial({
        map: emblemTex,
        transparent: true,
        depthWrite: false,
      })
    );
    emblemMesh.rotation.x = -Math.PI / 2;
    emblemMesh.position.set(midX, 0.012, midZ);
    this.arenaGroup.add(emblemMesh);

    // 3. Beveled 3D Masonry Perimeter Walls
    const wallMat = new THREE.MeshStandardMaterial({
      color: theme.wallSide,
      roughness: 0.72,
      metalness: 0.12,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: theme.wallTop,
      roughness: 0.58,
      metalness: 0.16,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: theme.accentColor,
      roughness: 0.35,
      metalness: 0.4,
      emissive: theme.accentColor,
      emissiveIntensity: 0.24,
    });

    const wallThick = 1.15;
    const wallH = 2.45;

    // North Wall (split left & right around portal gate)
    const gateHalfGap = 2.1;
    const northSegW = (innerW - gateHalfGap * 2) * 0.5 + wallThick;
    for (const side of [-1, 1]) {
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(northSegW, wallH, wallThick),
        wallMat
      );
      seg.position.set(
        side * (gateHalfGap + northSegW * 0.5),
        wallH * 0.5 - 0.1,
        minZ - wallThick * 0.5
      );
      seg.castShadow = true;
      seg.receiveShadow = true;
      this.arenaGroup.add(seg);

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(northSegW + 0.12, 0.28, wallThick + 0.2),
        trimMat
      );
      cap.position.set(seg.position.x, wallH - 0.02, seg.position.z);
      cap.castShadow = true;
      this.arenaGroup.add(cap);

      // Stepped inner plinth along North Wall
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(northSegW, 0.28, 0.34),
        trimMat
      );
      plinth.position.set(seg.position.x, 0.14, minZ + 0.12);
      plinth.receiveShadow = true;
      this.arenaGroup.add(plinth);

      // Clan Emblem Crest Plaque on North Wall
      const plaque = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.75, 0.16, 18),
        accentMat
      );
      plaque.rotation.x = Math.PI / 2;
      plaque.position.set(seg.position.x, 1.32, minZ + 0.04);
      this.arenaGroup.add(plaque);
    }

    // Left & Right Courtyard Walls + Stepped Plinths & Stone Buttresses
    for (const side of [-1, 1]) {
      const wallX = side < 0 ? minX - wallThick * 0.5 : maxX + wallThick * 0.5;
      const sideWall = new THREE.Mesh(
        new THREE.BoxGeometry(wallThick, wallH, innerH + wallThick * 2),
        wallMat
      );
      sideWall.position.set(wallX, wallH * 0.5 - 0.1, midZ);
      sideWall.castShadow = true;
      sideWall.receiveShadow = true;
      this.arenaGroup.add(sideWall);

      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.28, innerH),
        trimMat
      );
      plinth.position.set(side < 0 ? minX + 0.12 : maxX - 0.12, 0.14, midZ);
      plinth.receiveShadow = true;
      this.arenaGroup.add(plinth);

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(wallThick + 0.2, 0.28, innerH + wallThick * 2 + 0.15),
        trimMat
      );
      cap.position.set(wallX, wallH - 0.02, midZ);
      this.arenaGroup.add(cap);

      // Wall stone buttresses + sculpted iron lantern housings
      for (let i = 0; i < 3; i += 1) {
        const bz = minZ + 4.5 + i * 7.8;
        const buttress = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, wallH + 0.22, 0.85),
          trimMat
        );
        buttress.position.set(wallX - side * 0.24, wallH * 0.5, bz);
        buttress.castShadow = true;
        buttress.receiveShadow = true;
        this.arenaGroup.add(buttress);

        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 3.1, 0.32),
          trimMat
        );
        post.position.set(wallX, 1.55, bz);
        post.castShadow = true;
        this.arenaGroup.add(post);

        const lanternCap = new THREE.Mesh(
          new THREE.ConeGeometry(0.34, 0.24, 4),
          wallMat
        );
        lanternCap.rotation.y = Math.PI / 4;
        lanternCap.position.set(wallX - side * 0.36, 3.02, bz);
        this.arenaGroup.add(lanternCap);

        const lantern = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 10, 8),
          accentMat
        );
        lantern.position.set(wallX - side * 0.36, 2.74, bz);
        this.arenaGroup.add(lantern);
      }
    }

    // Low South Parapet Wall (frames courtyard without obstructing camera)
    const southWall = new THREE.Mesh(
      new THREE.BoxGeometry(innerW + wallThick * 2, 0.75, wallThick),
      trimMat
    );
    southWall.position.set(midX, 0.28, maxZ + wallThick * 0.5);
    southWall.receiveShadow = true;
    this.arenaGroup.add(southWall);

    // 4 Corner Stone Pillars with Pyramid Finial Caps
    for (const cx of [minX - wallThick * 0.5, maxX + wallThick * 0.5]) {
      for (const cz of [minZ - wallThick * 0.5, maxZ + wallThick * 0.5]) {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(1.55, 3.15, 1.55),
          trimMat
        );
        pillar.position.set(cx, 1.45, cz);
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        this.arenaGroup.add(pillar);

        const capFinial = new THREE.Mesh(
          new THREE.ConeGeometry(1.08, 0.65, 4),
          wallMat
        );
        capFinial.rotation.y = Math.PI / 4;
        capFinial.position.set(cx, 3.35, cz);
        this.arenaGroup.add(capFinial);
      }
    }

    // 4. Grand North Portal Archway Gate (stylized by biome gateStyle)
    const gateZ = minZ - 0.55;
    for (const side of [-1, 1]) {
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(1.24, 3.85, 1.4),
        trimMat
      );
      tower.position.set(side * (gateHalfGap + 0.32), 1.8, gateZ);
      tower.castShadow = true;
      this.arenaGroup.add(tower);

      const towerPlinth = new THREE.Mesh(
        new THREE.BoxGeometry(1.52, 0.42, 1.68),
        wallMat
      );
      towerPlinth.position.set(tower.position.x, 0.21, gateZ);
      this.arenaGroup.add(towerPlinth);

      const battlement = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.44, 1.6),
        wallMat
      );
      battlement.position.set(tower.position.x, 3.84, gateZ);
      this.arenaGroup.add(battlement);
    }
    const archLintel = new THREE.Mesh(
      new THREE.BoxGeometry(gateHalfGap * 2 + 0.85, 0.85, 1.3),
      trimMat
    );
    archLintel.position.set(midX, 3.2, gateZ);
    archLintel.castShadow = true;
    this.arenaGroup.add(archLintel);

    if (theme.gateStyle === 'torii' || theme.gateStyle === 'shoji_demon') {
      const kasagiMat = new THREE.MeshStandardMaterial({
        color: theme.gateStyle === 'torii' ? '#B91C1C' : '#1E1B4B',
        roughness: 0.45,
      });
      const kasagi = new THREE.Mesh(new THREE.BoxGeometry(gateHalfGap * 2 + 2.5, 0.36, 1.5), kasagiMat);
      kasagi.position.set(midX, 4.18, gateZ);
      kasagi.castShadow = true;
      this.arenaGroup.add(kasagi);
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.26, 1.4), kasagiMat);
        wing.position.set(side * (gateHalfGap + 1.55), 4.3, gateZ);
        wing.rotation.z = side * 0.22;
        this.arenaGroup.add(wing);
      }
    } else if (theme.gateStyle === 'cell_tech' || theme.gateStyle === 'monarch_arch') {
      const glowBar = new THREE.Mesh(new THREE.BoxGeometry(gateHalfGap * 2 + 1.2, 0.22, 1.38), accentMat);
      glowBar.position.set(midX, 3.72, gateZ);
      this.arenaGroup.add(glowBar);
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.25, 4), accentMat);
        horn.position.set(side * (gateHalfGap + 0.42), 4.45, gateZ);
        horn.rotation.z = -side * 0.24;
        this.arenaGroup.add(horn);
      }
    } else {
      // marine_fort keystone crest
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), accentMat);
      crest.position.set(midX, 3.92, gateZ + 0.45);
      this.arenaGroup.add(crest);
    }

    // Portal Door & Glowing Vortex
    const vortexMat = new THREE.MeshBasicMaterial({
      color: theme.portalGlow,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const vortex = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.7), vortexMat);
    vortex.position.set(midX, 1.38, gateZ + 0.18);
    this.arenaGroup.add(vortex);
    this.portalVortexMesh = vortex;

    const ringMat = new THREE.MeshBasicMaterial({
      map: getAuraRingTexture(),
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const portalRing = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), ringMat);
    portalRing.position.set(midX, 1.42, gateZ + 0.26);
    this.arenaGroup.add(portalRing);
    this.portalBannerRing = portalRing;

    const pLight = new THREE.PointLight(theme.portalGlow, 1.5, 14);
    pLight.position.set(midX, 2.1, gateZ + 1.4);
    this.arenaGroup.add(pLight);
    this.portalLight = pLight;

    // 5. Inner Perimeter Stone Runner + Exterior 3D Scenery + Ambient Floating Motes
    const borderStripMat = new THREE.MeshStandardMaterial({
      color: theme.accentColor,
      roughness: 0.45,
      metalness: 0.35,
      emissive: theme.accentColor,
      emissiveIntensity: 0.16,
    });
    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.04, innerH - 0.8),
        borderStripMat
      );
      strip.position.set(side < 0 ? minX + 0.18 : maxX - 0.18, 0.02, midZ);
      this.arenaGroup.add(strip);
    }

    this.buildExteriorScenery(theme, midX, minZ, minX, maxX, midZ);
    this.buildAmbientMotes(theme, minX, maxX, minZ, maxZ);
    this.setPortalState(portalOpen, theme);
  }

  private buildAmbientMotes(
    theme: ArenaBiomeTheme,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number
  ): void {
    const moteColor = theme.moteColor || theme.accentColor;
    const moteMat = new THREE.MeshBasicMaterial({
      color: moteColor,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const moteGeo = new THREE.OctahedronGeometry(0.11, 0);
    for (let i = 0; i < 20; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const baseX =
        side < 0
          ? minX - 1.2 - (i % 4) * 1.4
          : maxX + 1.2 + (i % 4) * 1.4;
      const baseZ = minZ + ((i * 1.9) % Math.max(4, maxZ - minZ + 3));
      const baseY = 1.2 + (i % 5) * 0.75;
      const mesh = new THREE.Mesh(moteGeo, moteMat);
      mesh.position.set(baseX, baseY, baseZ);
      this.arenaGroup.add(mesh);
      this.ambientMotes.push({
        mesh,
        baseX,
        baseY,
        baseZ,
        speed: 0.9 + (i % 4) * 0.35,
        phase: i * 0.85,
        drift: 0.45 + (i % 3) * 0.25,
      });
    }
  }

  private buildExteriorScenery(
    theme: ArenaBiomeTheme,
    midX: number,
    minZ: number,
    minX: number,
    maxX: number,
    midZ: number
  ): void {
    const pStyle = theme.propStyle || (
      theme.backdropType === 'konoha_cliff'
        ? 'konoha_trees'
        : theme.backdropType === 'ocean_ships'
        ? 'marine_fortress'
        : theme.backdropType === 'city_cranes'
        ? 'tournament_lights'
        : theme.backdropType === 'wisteria_night'
        ? 'wisteria_lanterns'
        : 'monarch_obelisks'
    );

    if (pStyle === 'konoha_trees') {
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#451A03', roughness: 0.86 });
      const leafMat = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.72 });
      const bambooMat = new THREE.MeshStandardMaterial({ color: '#22C55E', roughness: 0.55 });
      for (let i = -6; i <= 6; i += 1) {
        const tx = i * 4.3;
        const tz = minZ - 7 - (Math.abs(i) % 3) * 4.2;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.82, 5.6, 8), trunkMat);
        trunk.position.set(tx, 1.8, tz);
        this.arenaGroup.add(trunk);
        const crown = new THREE.Mesh(new THREE.SphereGeometry(2.7, 10, 8), leafMat);
        crown.position.set(tx, 5.2, tz);
        this.arenaGroup.add(crown);
      }
      // Side bamboo stalks flanking courtyard
      for (const side of [-1, 1]) {
        const bxBase = side < 0 ? minX - 2.3 : maxX + 2.3;
        for (let j = -2; j <= 2; j += 1) {
          const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 6.2, 6), bambooMat);
          stalk.position.set(bxBase + (j % 2) * 0.4 * side, 2.2, midZ + j * 4.2);
          stalk.rotation.z = side * 0.06;
          this.arenaGroup.add(stalk);
        }
      }
    } else if (pStyle === 'desert_spires') {
      const rockMat = new THREE.MeshStandardMaterial({ color: '#9A6B44', roughness: 0.88 });
      const mesaMat = new THREE.MeshStandardMaterial({ color: '#784F2D', roughness: 0.9 });
      for (let i = -6; i <= 6; i += 1) {
        if (i === 0) continue;
        const h = 6.5 + ((Math.abs(i) * 3) % 5) * 2.1;
        const rx = i * 4.5;
        const rz = minZ - 9 - (Math.abs(i) % 3) * 5;
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.6, h, 7), i % 2 === 0 ? rockMat : mesaMat);
        spire.position.set(rx, h * 0.5 - 1.1, rz);
        this.arenaGroup.add(spire);
      }
    } else if (pStyle === 'marine_fortress') {
      const stoneMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.72 });
      const woodMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.8 });
      const sailMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.65, side: THREE.DoubleSide });
      const arc = new THREE.Mesh(
        new THREE.CylinderGeometry(17, 19, 6.2, 24, 1, true, Math.PI * 0.68, Math.PI * 0.64),
        stoneMat
      );
      arc.material.side = THREE.DoubleSide;
      arc.position.set(midX, 2.0, minZ - 8);
      this.arenaGroup.add(arc);
      for (const sx of [-13.5, 13.5]) {
        const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 7.2), woodMat);
        hull.position.set(sx, -0.3, minZ - 12);
        this.arenaGroup.add(hull);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 9.5, 8), woodMat);
        mast.position.set(sx, 4.4, minZ - 12);
        this.arenaGroup.add(mast);
        const sail = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.4), sailMat);
        sail.position.set(sx, 5.1, minZ - 11.4);
        this.arenaGroup.add(sail);
      }
    } else if (pStyle === 'wisteria_lanterns') {
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#3B234A', roughness: 0.85 });
      const wisteriaMat = new THREE.MeshStandardMaterial({
        color: '#C084FC',
        emissive: '#A855F7',
        emissiveIntensity: 0.35,
        roughness: 0.55,
      });
      for (let i = -5; i <= 5; i += 1) {
        if (i === 0) continue;
        const tx = i * 4.6;
        const tz = minZ - 7 - (Math.abs(i) % 2) * 4.5;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.7, 5.2, 7), trunkMat);
        trunk.position.set(tx, 1.7, tz);
        this.arenaGroup.add(trunk);
        const canopy = new THREE.Mesh(new THREE.SphereGeometry(2.5, 10, 8), wisteriaMat);
        canopy.scale.set(1.25, 0.72, 1.1);
        canopy.position.set(tx, 4.8, tz);
        this.arenaGroup.add(canopy);
      }
    } else if (pStyle === 'domain_shrines') {
      const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#450A0A', roughness: 0.68 });
      const crimsonMat = new THREE.MeshStandardMaterial({
        color: '#EF4444',
        emissive: '#DC2626',
        emissiveIntensity: 0.55,
        roughness: 0.4,
      });
      for (const sx of [-9, 9]) {
        for (const px of [-1.8, 1.8]) {
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 7.5, 8), darkWoodMat);
          pillar.position.set(sx + px, 2.8, minZ - 9);
          this.arenaGroup.add(pillar);
        }
        const beam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.55, 0.65), crimsonMat);
        beam.position.set(sx, 6.2, minZ - 9);
        this.arenaGroup.add(beam);
      }
    } else if (pStyle === 'tournament_lights') {
      const bldgMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.78, metalness: 0.2 });
      const glowBarMat = new THREE.MeshBasicMaterial({ color: theme.accentColor });
      for (let i = -6; i <= 6; i += 1) {
        if (Math.abs(i) <= 1) continue;
        const h = 7 + ((Math.abs(i * 11) % 6) * 2.2);
        const bx = i * 4.3;
        const bz = minZ - 13 - (Math.abs(i) % 3) * 5.5;
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(3.0, h, 3.0), bldgMat);
        bldg.position.set(bx, h * 0.5 - 1.1, bz);
        this.arenaGroup.add(bldg);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(3.08, 0.25, 3.08), glowBarMat);
        strip.position.set(bx, h - 1.7, bz);
        this.arenaGroup.add(strip);
      }
      for (const lx of [-10, 10]) {
        const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 13, 8), bldgMat);
        pylon.position.set(lx, 5.5, minZ - 10);
        this.arenaGroup.add(pylon);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.75, 0.6), glowBarMat);
        lamp.position.set(lx, 12.1, minZ - 9.6);
        this.arenaGroup.add(lamp);
      }
    } else if (pStyle === 'soul_torii') {
      const whiteWallMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.68 });
      const roofMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75 });
      const goldMat = new THREE.MeshStandardMaterial({
        color: '#FACC15',
        emissive: '#F59E0B',
        emissiveIntensity: 0.32,
        roughness: 0.35,
      });
      for (let i = -5; i <= 5; i += 1) {
        if (i === 0) continue;
        const x = i * 4.8;
        const z = minZ - 10 - (Math.abs(i) % 2) * 4.5;
        const tower = new THREE.Mesh(new THREE.BoxGeometry(2.6, 6.2, 2.6), whiteWallMat);
        tower.position.set(x, 2.2, z);
        this.arenaGroup.add(tower);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.8, 4), roofMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(x, 6.1, z);
        this.arenaGroup.add(roof);
        const fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), goldMat);
        fin.position.set(x, 7.2, z);
        this.arenaGroup.add(fin);
      }
    } else {
      // monarch_obelisks: obsidian floating monoliths & glowing mana crystals
      const monoMat = new THREE.MeshStandardMaterial({ color: '#1E1B4B', roughness: 0.55, metalness: 0.32 });
      const runeMat = new THREE.MeshBasicMaterial({ color: theme.accentColor });
      for (let i = -5; i <= 5; i += 1) {
        if (i === 0) continue;
        const h = 9 + (Math.abs(i * 5) % 6) * 2.2;
        const mx = i * 4.8;
        const mz = minZ - 10 - (Math.abs(i) % 3) * 5;
        const mono = new THREE.Mesh(new THREE.BoxGeometry(1.75, h, 1.75), monoMat);
        mono.position.set(mx, h * 0.5 - 1.1, mz);
        mono.rotation.z = i * 0.04;
        this.arenaGroup.add(mono);
        const band = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.32, 1.88), runeMat);
        band.position.set(mx, h * 0.65, mz);
        band.rotation.z = i * 0.04;
        this.arenaGroup.add(band);
      }
    }
  }

  public setPortalState(portalOpen: boolean, theme: ArenaBiomeTheme): void {
    if (this.portalVortexMesh) {
      const mat = this.portalVortexMesh.material as THREE.MeshBasicMaterial;
      mat.color.set(portalOpen ? theme.portalGlow : '#0F172A');
      mat.opacity = portalOpen ? 0.92 : 0.78;
    }
    if (this.portalBannerRing) {
      this.portalBannerRing.visible = portalOpen;
    }
    if (this.portalLight) {
      this.portalLight.intensity = portalOpen ? 3.2 : 0.6;
      this.portalLight.color.set(portalOpen ? theme.portalGlow : theme.accentColor);
    }
  }

  public rebuildObstacles(obstacles: ArenaObstacle[]): void {
    while (this.obstaclesGroup.children.length > 0) {
      const c = this.obstaclesGroup.children[0];
      this.obstaclesGroup.remove(c);
      disposeGroup3D(c);
    }
    this.waterMeshes = [];
    this.lavaMeshes = [];

    for (const obs of obstacles) {
      const cx = this.toWorldX(obs.x + obs.w * 0.5);
      const cz = this.toWorldZ(obs.y + obs.h * 0.5);
      const ww = obs.w * WORLD_SCALE;
      const wh = obs.h * WORLD_SCALE;

      if (obs.kind === 'stone') {
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        const shadow = new THREE.Mesh(
          new THREE.PlaneGeometry(ww * 1.28, wh * 1.28),
          new THREE.MeshBasicMaterial({
            map: getSoftShadowTexture(),
            transparent: true,
            opacity: 0.72,
            depthWrite: false,
          })
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.015;
        g.add(shadow);

        const darkPlinthMat = new THREE.MeshStandardMaterial({
          color: '#334155',
          roughness: 0.88,
          metalness: 0.08,
        });
        const stoneMat = new THREE.MeshStandardMaterial({
          color: '#64748B',
          roughness: 0.78,
          metalness: 0.1,
        });
        const capMat = new THREE.MeshStandardMaterial({
          color: '#94A3B8',
          roughness: 0.7,
          metalness: 0.1,
        });

        const plinth = new THREE.Mesh(
          new THREE.BoxGeometry(ww * 1.02, 0.28, wh * 1.02),
          darkPlinthMat
        );
        plinth.position.y = 0.14;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        g.add(plinth);

        const column = new THREE.Mesh(
          new THREE.CylinderGeometry(
            Math.min(ww, wh) * 0.42,
            Math.min(ww, wh) * 0.5,
            0.78,
            8
          ),
          stoneMat
        );
        column.position.y = 0.62;
        column.scale.set(
          ww / Math.max(0.1, Math.min(ww, wh)),
          1,
          wh / Math.max(0.1, Math.min(ww, wh))
        );
        column.castShadow = true;
        column.receiveShadow = true;
        g.add(column);

        const cap = new THREE.Mesh(
          new THREE.DodecahedronGeometry(Math.min(ww, wh) * 0.48, 0),
          capMat
        );
        cap.position.y = 1.06;
        cap.rotation.set(0.2, 0.45, 0.12);
        cap.scale.set(1.16, 0.62, 1.16);
        cap.castShadow = true;
        g.add(cap);
        this.obstaclesGroup.add(g);
      } else if (obs.kind === 'water') {
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        const bankMat = new THREE.MeshStandardMaterial({
          color: '#1E293B',
          roughness: 0.85,
        });
        const rimMat = new THREE.MeshStandardMaterial({
          color: '#475569',
          roughness: 0.74,
        });
        const outerBank = new THREE.Mesh(
          new THREE.CylinderGeometry(ww * 0.56, ww * 0.6, 0.1, 20),
          bankMat
        );
        outerBank.scale.set(1, 1, wh / Math.max(0.1, ww));
        outerBank.position.y = 0.02;
        outerBank.receiveShadow = true;
        g.add(outerBank);

        const rim = new THREE.Mesh(
          new THREE.CylinderGeometry(ww * 0.5, ww * 0.54, 0.15, 20),
          rimMat
        );
        rim.scale.set(1, 1, wh / Math.max(0.1, ww));
        rim.position.y = 0.04;
        g.add(rim);

        const waterMat = new THREE.MeshStandardMaterial({
          color: '#0EA5E9',
          roughness: 0.08,
          metalness: 0.45,
          emissive: '#0284C7',
          emissiveIntensity: 0.36,
          transparent: true,
          opacity: 0.86,
        });
        const pool = new THREE.Mesh(
          new THREE.CylinderGeometry(ww * 0.44, ww * 0.44, 0.17, 20),
          waterMat
        );
        pool.scale.set(1, 1, wh / Math.max(0.1, ww));
        pool.position.y = 0.05;
        g.add(pool);

        const ripple = new THREE.Mesh(
          new THREE.RingGeometry(ww * 0.18, ww * 0.24, 20),
          new THREE.MeshBasicMaterial({
            color: '#BAE6FD',
            transparent: true,
            opacity: 0.52,
            side: THREE.DoubleSide,
          })
        );
        ripple.rotation.x = -Math.PI / 2;
        ripple.scale.set(1, wh / Math.max(0.1, ww), 1);
        ripple.position.y = 0.145;
        g.add(ripple);

        this.waterMeshes.push(pool);
        this.obstaclesGroup.add(g);
      } else {
        // LAVA CRATER: Basalt rim + glowing magma + floating obsidian crust
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        const crustMat = new THREE.MeshStandardMaterial({
          color: '#1C1917',
          roughness: 0.92,
        });
        const basaltRimMat = new THREE.MeshStandardMaterial({
          color: '#44403C',
          roughness: 0.86,
        });
        const crust = new THREE.Mesh(
          new THREE.CylinderGeometry(ww * 0.56, ww * 0.6, 0.16, 16),
          crustMat
        );
        crust.scale.set(1, 1, wh / Math.max(0.1, ww));
        crust.position.y = 0.04;
        crust.receiveShadow = true;
        g.add(crust);

        const rimRing = new THREE.Mesh(
          new THREE.CylinderGeometry(ww * 0.48, ww * 0.54, 0.2, 16),
          basaltRimMat
        );
        rimRing.scale.set(1, 1, wh / Math.max(0.1, ww));
        rimRing.position.y = 0.05;
        g.add(rimRing);

        const magmaMat = new THREE.MeshStandardMaterial({
          color: '#FACC15',
          roughness: 0.28,
          emissive: '#F97316',
          emissiveIntensity: 1.45,
        });
        const magma = new THREE.Mesh(
          new THREE.CylinderGeometry(ww * 0.42, ww * 0.42, 0.22, 18),
          magmaMat
        );
        magma.scale.set(1, 1, wh / Math.max(0.1, ww));
        magma.position.y = 0.06;
        g.add(magma);

        const emberRock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(Math.min(ww, wh) * 0.16, 0),
          crustMat
        );
        emberRock.position.set(ww * 0.1, 0.15, -wh * 0.08);
        emberRock.scale.set(1.2, 0.55, 1.0);
        g.add(emberRock);

        this.lavaMeshes.push(magma);
        this.obstaclesGroup.add(g);
      }
    }
  }

  public setPlayerAndPet(
    playerMeta: ArenaSceneInitConfig['playerMeta'],
    equippedPet: MiniPetDef | null
  ): void {
    if (this.playerRig) {
      this.entitiesGroup.remove(this.playerRig.root);
      disposeGroup3D(this.playerRig.root);
      this.playerRig = null;
    }
    this.playerRig = buildChibiRig3D({
      charId: playerMeta.charId,
      stageIndex: playerMeta.stageIndex,
      profile: playerMeta.profile,
      isPlayer: true,
      isBoss: false,
      equippedAccessories: playerMeta.equippedAccessories,
    });
    this.entitiesGroup.add(this.playerRig.root);

    if (this.petRig) {
      this.entitiesGroup.remove(this.petRig.root);
      disposeGroup3D(this.petRig.root);
      this.petRig = null;
    }
    if (equippedPet) {
      this.petRig = buildPetRig3D(equippedPet);
      this.entitiesGroup.add(this.petRig.root);
    }
  }

  public syncEnemyWave(
    enemies: Array<{
      id: number;
      charId: string;
      stageIndex: number;
      profile: ChibiVisualProfile;
      isBoss: boolean;
    }>
  ): void {
    const aliveIds = new Set(enemies.map((e) => e.id));
    for (const [id, rig] of this.enemyRigs.entries()) {
      if (!aliveIds.has(id)) {
        this.entitiesGroup.remove(rig.root);
        disposeGroup3D(rig.root);
        this.enemyRigs.delete(id);
      }
    }
    for (const e of enemies) {
      if (!this.enemyRigs.has(e.id)) {
        const rig = buildChibiRig3D({
          charId: e.charId,
          stageIndex: e.stageIndex,
          profile: e.profile,
          isPlayer: false,
          isBoss: e.isBoss,
        });
        this.entitiesGroup.add(rig.root);
        this.enemyRigs.set(e.id, rig);
      }
    }
  }

  private animateRig(
    rig: ChibiRig3D,
    opts: {
      worldX: number;
      worldZ: number;
      facingAngle: number;
      walkPhase: number;
      isMoving: boolean;
      attackAnimTimer: number;
      hitFlashTimer: number;
      animTime: number;
      dashTimer?: number;
      invulnTimer?: number;
      shieldCharges?: number;
      bossPhase2?: boolean;
    }
  ): void {
    rig.root.position.set(opts.worldX, 0, opts.worldZ);

    // Rotate 3D figurine cleanly toward movement / target
    // In Three.js XZ plane: facingAngle=0 (+X), facingAngle=-PI/2 (-Z north)
    // Character front faces +Z in local space, so yaw = Math.PI / 2 - facingAngle
    rig.proceduralGroup.rotation.y = Math.PI * 0.5 - opts.facingAngle;

    const bob = opts.isMoving
      ? Math.abs(Math.sin(opts.walkPhase)) * 0.14
      : Math.abs(Math.sin(opts.animTime * 3.4 + opts.worldX)) * 0.05;
    const lunge = opts.attackAnimTimer > 0 ? 1.12 : 1.0;
    const isDashing = (opts.dashTimer || 0) > 0;
    const dashStretch = isDashing ? 1.16 : 1.0;
    rig.bodyPivot.position.y = bob;
    rig.proceduralGroup.rotation.x = isDashing ? 0.18 : opts.isMoving ? 0.06 : 0;
    rig.bodyPivot.scale.set(
      rig.baseScale * lunge,
      rig.baseScale * lunge * dashStretch,
      rig.baseScale * lunge
    );

    // Limb swing animation for sculpted 3D chibi
    const swing = opts.isMoving ? Math.sin(opts.walkPhase) * 0.55 : 0;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftArm.rotation.x = -swing * 0.7;
    rig.rightArm.rotation.x =
      opts.attackAnimTimer > 0 ? -1.15 : swing * 0.7;

    // Orbiting accessory gems
    if (rig.accessoryNodes.length > 0) {
      const n = rig.accessoryNodes.length;
      for (let i = 0; i < n; i += 1) {
        const ang = opts.animTime * 2.2 + (i * Math.PI * 2) / n;
        rig.accessoryNodes[i].position.set(
          Math.cos(ang) * 0.72,
          0.95 + Math.sin(opts.animTime * 3 + i) * 0.12,
          Math.sin(ang) * 0.72
        );
      }
    }

    // Rotating floor aura ring
    rig.auraRing.rotation.z = opts.animTime * (opts.bossPhase2 ? 3.2 : 1.4);
    if (opts.bossPhase2) {
      (rig.auraRing.material as THREE.MeshBasicMaterial).color.set('#EF4444');
      (rig.auraShell.material as THREE.MeshBasicMaterial).color.set('#EF4444');
      (rig.auraShell.material as THREE.MeshBasicMaterial).opacity = 0.34;
    }
    rig.auraShell.scale.y = 1.85 + Math.sin(opts.animTime * 6) * 0.18;

    if (rig.shieldDome) {
      rig.shieldDome.visible = (opts.shieldCharges || 0) > 0;
      rig.shieldDome.rotation.y = opts.animTime * 0.8;
    }

    // Hit flash & invuln blink
    const invulnBlink =
      (opts.invulnTimer || 0) > 0 && Math.floor(opts.animTime * 20) % 2 === 0;
    rig.bodyPivot.visible = !invulnBlink;

    const flashing = opts.hitFlashTimer > 0;
    for (let i = 0; i < rig.flashMaterials.length; i += 1) {
      const mat = rig.flashMaterials[i];
      if (flashing) {
        mat.emissive.copy(_flashColor);
        mat.emissiveIntensity = 0.85;
      } else {
        mat.emissive.copy(rig.baseEmissives[i].color);
        mat.emissiveIntensity = rig.baseEmissives[i].intensity;
      }
    }
    if (rig.spriteMat) {
      rig.spriteMat.color.setHex(flashing ? 0xffcccc : 0xffffff);
    }
  }

  private projectToScreen(wx: number, wy: number, wz: number): { x: number; y: number; visible: boolean } {
    _v3Proj.set(wx, wy, wz).project(this.camera);
    const sx = (_v3Proj.x * 0.5 + 0.5) * this.vpW;
    const sy = (-_v3Proj.y * 0.5 + 0.5) * this.vpH;
    return { x: sx, y: sy, visible: _v3Proj.z >= -1 && _v3Proj.z <= 1 };
  }

  public syncFrame(payload: ArenaFrameSyncPayload): void {
    if (this.disposed) return;

    const pWX = this.toWorldX(payload.player.x);
    const pWZ = this.toWorldZ(payload.player.y);

    const dt =
      this.lastSyncAnimTime > 0 && payload.animTime > this.lastSyncAnimTime
        ? Math.min(0.05, payload.animTime - this.lastSyncAnimTime)
        : 0.016;
    this.lastSyncAnimTime = payload.animTime;

    // Detect Portal open transition & Boss Phase 2 transitions automatically
    if (payload.portalOpen && !this.prevPortalOpen) {
      this.triggerPortalFocus();
    }
    this.prevPortalOpen = payload.portalOpen;

    const anyBossPhase2 = payload.enemies.some((e) => e.isBoss && e.bossPhase2);
    if (anyBossPhase2 && !this.prevBossPhase2) {
      this.triggerBossIntro('#EF4444');
    }
    this.prevBossPhase2 = anyBossPhase2;

    if (this.roomEnterTimer > 0) this.roomEnterTimer = Math.max(0, this.roomEnterTimer - dt);
    if (this.bossIntroTimer > 0) this.bossIntroTimer = Math.max(0, this.bossIntroTimer - dt);
    if (this.portalFocusTimer > 0) this.portalFocusTimer = Math.max(0, this.portalFocusTimer - dt);
    if (this.celebrationFlashTimer > 0) {
      this.celebrationFlashTimer = Math.max(0, this.celebrationFlashTimer - dt);
      this.momentFlashLight.intensity = (this.celebrationFlashTimer / 0.95) * 4.2;
    } else {
      this.momentFlashLight.intensity = 0;
    }

    // Animate exterior ambient motes cleanly
    for (let i = 0; i < this.ambientMotes.length; i += 1) {
      const m = this.ambientMotes[i];
      const t = payload.animTime * m.speed + m.phase;
      m.mesh.position.set(
        m.baseX + Math.sin(t * 0.7) * m.drift,
        m.baseY + Math.sin(t) * 0.45,
        m.baseZ + Math.cos(t * 0.6) * m.drift
      );
      m.mesh.rotation.y = t;
    }

    // Smooth camera tracking + key-moment zoom/focus + screen shake
    const focusZShift =
      this.portalFocusTimer > 0
        ? -1.65 * Math.sin((this.portalFocusTimer / 1.15) * Math.PI)
        : this.bossIntroTimer > 0
        ? -0.95 * Math.sin((this.bossIntroTimer / 1.25) * Math.PI)
        : 0;
    const targetLeadX = pWX * 0.16;
    const targetLeadZ = this.camCenterZ + (pWZ - this.camCenterZ) * 0.18 + focusZShift;
    this.smoothCamTargetX += (targetLeadX - this.smoothCamTargetX) * 0.12;
    this.smoothCamTargetZ += (targetLeadZ - this.smoothCamTargetZ) * 0.12;

    const desiredZoom =
      this.bossIntroTimer > 0
        ? 0.91
        : this.portalFocusTimer > 0
        ? 0.93
        : this.roomEnterTimer > 0
        ? 1.04 - (1 - this.roomEnterTimer / 0.62) * 0.04
        : 1.0;
    this.smoothCamZoom += (desiredZoom - this.smoothCamZoom) * 0.1;

    const shakeX = payload.shakeTimer > 0 ? (Math.random() - 0.5) * 0.28 : 0;
    const shakeZ = payload.shakeTimer > 0 ? (Math.random() - 0.5) * 0.28 : 0;

    const elevRad = THREE.MathUtils.degToRad(50.5);
    const activeDist = this.camDist * this.smoothCamZoom;
    const camY = activeDist * Math.sin(elevRad);
    const camZOffset = activeDist * Math.cos(elevRad);
    this.camera.position.set(
      this.smoothCamTargetX + shakeX,
      camY,
      this.smoothCamTargetZ + camZOffset + shakeZ
    );
    this.camera.lookAt(this.smoothCamTargetX, 0.48, this.smoothCamTargetZ - 1.1);

    // Animate portal & water/lava shaders
    if (this.portalBannerRing && payload.portalOpen) {
      this.portalBannerRing.rotation.z = payload.animTime * 2.6;
      const ps = 0.98 + Math.sin(payload.animTime * 4.6) * 0.1;
      this.portalBannerRing.scale.set(ps, ps, 1);
    }
    if (this.portalLight && payload.portalOpen) {
      this.portalLight.intensity =
        (this.portalFocusTimer > 0 ? 5.6 : 3.4) + Math.sin(payload.animTime * 5) * 0.45;
    }
    for (let i = 0; i < this.lavaMeshes.length; i += 1) {
      const m = this.lavaMeshes[i].material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = 1.15 + Math.sin(payload.animTime * 4 + i) * 0.35;
    }
    for (let i = 0; i < this.waterMeshes.length; i += 1) {
      this.waterMeshes[i].position.y = 0.04 + Math.sin(payload.animTime * 3 + i) * 0.012;
    }

    // 1. Player Rig + projected HP bar
    if (this.playerRig) {
      this.animateRig(this.playerRig, {
        worldX: pWX,
        worldZ: pWZ,
        facingAngle: payload.player.facingAngle,
        walkPhase: payload.player.walkPhase,
        isMoving: payload.player.isMoving,
        attackAnimTimer: payload.player.attackAnimTimer,
        hitFlashTimer: payload.player.hitFlashTimer,
        animTime: payload.animTime,
        dashTimer: payload.player.dashTimer,
        invulnTimer: payload.player.invulnTimer,
        shieldCharges: payload.player.shieldCharges,
      });

      const bar = payload.hudOverlay.playerBarWrap;
      const fill = payload.hudOverlay.playerHpFill;
      if (bar) {
        const scr = this.projectToScreen(pWX, 2.48, pWZ);
        bar.style.display = scr.visible ? 'flex' : 'none';
        bar.style.transform = `translate3d(${scr.x.toFixed(1)}px, ${scr.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
      if (fill) {
        fill.style.width = `${Math.max(
          0,
          Math.min(100, (payload.player.hp / Math.max(1, payload.player.maxHp)) * 100)
        ).toFixed(1)}%`;
      }
    }

    // 2. Mini Pet Rig
    if (this.petRig && payload.pet) {
      const petWX = this.toWorldX(payload.pet.x);
      const petWZ = this.toWorldZ(payload.pet.y);
      this.petRig.root.position.set(petWX, 0, petWZ);
      this.petRig.bodyPivot.position.y = Math.sin(payload.animTime * 5.2) * 0.14;
      this.petRig.bodyPivot.rotation.y = -payload.pet.angle + Math.PI * 0.5;
      const pScale = payload.pet.castFlashTimer > 0 ? 1.24 : 1.0;
      this.petRig.bodyPivot.scale.setScalar(pScale);

      if (payload.pet.shockwaveTimer > 0) {
        const prog = 1 - payload.pet.shockwaveTimer / 0.42;
        const swWX = this.toWorldX(payload.pet.shockwaveX);
        const swWZ = this.toWorldZ(payload.pet.shockwaveY);
        this.petRig.shockwaveRing.visible = true;
        this.petRig.shockwaveRing.position.set(swWX - petWX, 0.05, swWZ - petWZ);
        this.petRig.shockwaveRing.scale.setScalar(1.5 + prog * 4.5);
        (this.petRig.shockwaveRing.material as THREE.MeshBasicMaterial).opacity =
          Math.max(0, 1 - prog);
      } else {
        this.petRig.shockwaveRing.visible = false;
      }
    }

    // 3. Enemies & Bosses Rigs + Projected HP bars
    let lockWX = 0;
    let lockWZ = 0;
    let lockRadius = 0;
    let hasLock = false;

    for (const e of payload.enemies) {
      const eWX = this.toWorldX(e.x);
      const eWZ = this.toWorldZ(e.y);
      if (payload.lockTargetId === e.id) {
        lockWX = eWX;
        lockWZ = eWZ;
        lockRadius = e.radius * WORLD_SCALE;
        hasLock = true;
      }

      const rig = this.enemyRigs.get(e.id);
      if (rig) {
        this.animateRig(rig, {
          worldX: eWX,
          worldZ: eWZ,
          facingAngle: e.facingAngle,
          walkPhase: e.walkPhase,
          isMoving: Math.hypot(e.vx, e.vy) > 10,
          attackAnimTimer: e.attackAnimTimer,
          hitFlashTimer: e.hitFlashTimer,
          animTime: payload.animTime,
          bossPhase2: e.bossPhase2,
        });
      }

      const barInfo = payload.hudOverlay.enemyBars.get(e.id);
      if (barInfo) {
        const headY = e.isBoss ? 3.84 : 2.44;
        const scr = this.projectToScreen(eWX, headY, eWZ);
        if (barInfo.wrap) {
          barInfo.wrap.style.display = scr.visible ? 'flex' : 'none';
          barInfo.wrap.style.transform = `translate3d(${scr.x.toFixed(1)}px, ${scr.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
        if (barInfo.hpFill) {
          barInfo.hpFill.style.width = `${Math.max(
            0,
            Math.min(100, (e.hp / Math.max(1, e.maxHp)) * 100)
          ).toFixed(1)}%`;
        }
        if (barInfo.phase2Badge) {
          barInfo.phase2Badge.style.display = e.bossPhase2 ? 'inline' : 'none';
        }
      }
    }

    // 4. Target Lock Reticle
    if (hasLock) {
      this.reticleMesh.visible = true;
      this.reticleMesh.position.set(lockWX, 0.06, lockWZ);
      this.reticleMesh.rotation.z = payload.animTime * 2.2;
      const rscl = (lockRadius + 0.35) * 2.3;
      this.reticleMesh.scale.set(rscl, rscl, 1);
    } else {
      this.reticleMesh.visible = false;
    }

    // 5. Pooled Telegraphs & Anti-Camping Strikes
    let telSlot = 0;
    for (const e of payload.enemies) {
      if (e.telegraphKind === 'none' || telSlot >= this.telegraphPool.length) continue;
      const prog = 1 - Math.max(0, e.telegraphTimer / Math.max(0.1, e.telegraphMax));
      if (e.telegraphKind === 'aoe_blast') {
        for (const z of e.aoePoints) {
          if (telSlot >= this.telegraphPool.length) break;
          const slot = this.telegraphPool[telSlot++];
          const rW = z.r * WORLD_SCALE * (0.45 + prog * 0.55);
          slot.mesh.visible = true;
          slot.mesh.position.set(this.toWorldX(z.x), 0.07, this.toWorldZ(z.y));
          slot.mesh.rotation.set(-Math.PI / 2, 0, 0);
          slot.mesh.scale.set(rW, rW, 1);
          slot.mat.color.set(e.telegraphColor);
          slot.mat.opacity = 0.45 + prog * 0.5;
        }
      } else {
        const slot = this.telegraphPool[telSlot++];
        const rW = (e.isBoss ? 2.2 : 1.55) * (0.65 + prog * 0.4);
        const tx =
          e.telegraphKind === 'dash_strike' ? e.targetX : e.x;
        const ty =
          e.telegraphKind === 'dash_strike' ? e.targetY : e.y;
        slot.mesh.visible = true;
        slot.mesh.position.set(this.toWorldX(tx), 0.07, this.toWorldZ(ty));
        slot.mesh.rotation.set(-Math.PI / 2, 0, 0);
        slot.mesh.scale.set(rW, rW, 1);
        slot.mat.color.set(e.telegraphColor);
        slot.mat.opacity = 0.45 + prog * 0.5;
      }
    }
    for (const st of payload.antiCampStrikes) {
      if (telSlot >= this.telegraphPool.length) break;
      const slot = this.telegraphPool[telSlot++];
      const prog = 1 - Math.max(0, st.timer / Math.max(0.1, st.maxTimer));
      const rW = st.r * WORLD_SCALE * (0.4 + prog * 0.6);
      slot.mesh.visible = true;
      slot.mesh.position.set(this.toWorldX(st.x), 0.08, this.toWorldZ(st.y));
      slot.mesh.rotation.set(-Math.PI / 2, 0, 0);
      slot.mesh.scale.set(rW, rW, 1);
      slot.mat.color.set(st.color);
      slot.mat.opacity = 0.55 + prog * 0.45;
    }
    for (let i = telSlot; i < this.telegraphPool.length; i += 1) {
      this.telegraphPool[i].mesh.visible = false;
    }

    // 6. Pooled 3D Projectiles
    const pCount = Math.min(payload.projectiles.length, this.projectilePool.length);
    for (let i = 0; i < pCount; i += 1) {
      const pr = payload.projectiles[i];
      const slot = this.projectilePool[i];
      slot.group.visible = true;
      slot.group.position.set(this.toWorldX(pr.x), 0.72, this.toWorldZ(pr.y));
      const ang = Math.atan2(pr.vy, pr.vx);
      slot.group.rotation.set(0, -ang + Math.PI * 0.5, 0);
      const rW = pr.radius * WORLD_SCALE;

      if (pr.style === 'ki_beam' || pr.style === 'lightning_spear' || pr.style === 'shadow_dagger') {
        slot.group.scale.set(rW * 1.15, rW * 1.05, rW * 2.55);
      } else if (pr.style === 'sword_crescent' || pr.style === 'flame_arc') {
        slot.group.scale.set(rW * 2.35, rW * 0.85, rW * 1.2);
      } else {
        slot.group.scale.set(rW * 1.35, rW * 1.35, rW * 1.35);
      }
      slot.coreMat.color.set(pr.coreColor);
      slot.glowMat.color.set(pr.color);
    }
    for (let i = pCount; i < this.projectilePool.length; i += 1) {
      this.projectilePool[i].group.visible = false;
    }

    // 7. Pooled 3D Particles
    const ptCount = Math.min(payload.particles.length, this.particlePool.length);
    for (let i = 0; i < ptCount; i += 1) {
      const pt = payload.particles[i];
      const slot = this.particlePool[i];
      slot.mesh.visible = true;
      slot.mesh.position.set(this.toWorldX(pt.x), 0.55, this.toWorldZ(pt.y));
      const s = Math.max(0.08, pt.radius * WORLD_SCALE * 1.25);
      slot.mesh.scale.setScalar(s);
      slot.mat.color.set(pt.color);
      slot.mat.opacity = Math.max(0, pt.life / pt.maxLife);
    }
    for (let i = ptCount; i < this.particlePool.length; i += 1) {
      this.particlePool[i].mesh.visible = false;
    }

    // 8. Projected Floating Damage Numbers
    const flLayer = payload.hudOverlay.floatLayer;
    if (flLayer) {
      const children = flLayer.children;
      const fCount = Math.min(payload.floats.length, children.length);
      for (let i = 0; i < fCount; i += 1) {
        const fl = payload.floats[i];
        const el = children[i] as HTMLElement;
        const scr = this.projectToScreen(this.toWorldX(fl.x), 2.12, this.toWorldZ(fl.y));
        if (scr.visible) {
          el.style.display = 'block';
          if (el.textContent !== fl.text) el.textContent = fl.text;
          el.style.color = fl.color;
          el.style.opacity = String(Math.min(1, fl.life * 2).toFixed(2));
          el.style.transform = `translate3d(${scr.x.toFixed(1)}px, ${scr.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        } else {
          el.style.display = 'none';
        }
      }
      for (let i = fCount; i < children.length; i += 1) {
        (children[i] as HTMLElement).style.display = 'none';
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    disposeGroup3D(this.scene);

    if (this.playerRig) {
      disposeGroup3D(this.playerRig.root);
      this.playerRig = null;
    }
    if (this.petRig) {
      disposeGroup3D(this.petRig.root);
      this.petRig = null;
    }
    for (const rig of this.enemyRigs.values()) {
      disposeGroup3D(rig.root);
    }
    this.enemyRigs.clear();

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
