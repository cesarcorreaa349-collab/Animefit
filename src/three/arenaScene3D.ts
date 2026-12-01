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
    ctx.fillStyle = theme.floorAlt;
    ctx.fillRect(0, 0, 512, 512);

    const cols = 4;
    const rows = 4;
    const cw = 512 / cols;
    const ch = 512 / rows;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = c * cw + 3;
        const y = r * ch + 3;
        const w = cw - 6;
        const h = ch - 6;
        const shade = ((r * 7 + c * 13) % 3) === 0 ? theme.floorBase : theme.floorAlt;
        ctx.fillStyle = shade;
        ctx.fillRect(x, y, w, h);

        // Top bevel gleam
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(x, y, w, 4);
        ctx.fillRect(x, y, 4, h);

        // Bottom mortar shadow
        ctx.fillStyle = 'rgba(2,6,23,0.34)';
        ctx.fillRect(x, y + h - 4, w, 4);
        ctx.fillRect(x + w - 4, y, 4, h);

        // Subtle stone cracks
        ctx.strokeStyle = 'rgba(15,23,42,0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.25, y + h * 0.2);
        ctx.lineTo(x + w * 0.48, y + h * 0.55);
        ctx.lineTo(x + w * 0.65, y + h * 0.72);
        ctx.stroke();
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

  // Portal & animated obstacles references
  private portalVortexMesh: THREE.Mesh | null = null;
  private portalLight: THREE.PointLight | null = null;
  private portalBannerRing: THREE.Mesh | null = null;
  private waterMeshes: THREE.Mesh[] = [];
  private lavaMeshes: THREE.Mesh[] = [];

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

  private camDist = 34;
  private camCenterZ = 0.45;
  private smoothCamTargetX = 0;
  private smoothCamTargetZ = 0.45;
  private vpW = 420;
  private vpH = 740;
  private lastThemeKey = '';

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
    renderer.toneMappingExposure = 1.06;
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

    this.camera = new THREE.PerspectiveCamera(54, 1, 0.5, 220);

    // Three-point + outdoor atmosphere lighting
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.92);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff3de, 1.75);
    keyLight.position.set(11, 24, 14);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 60;
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.68);
    rimLight.position.set(-12, 12, -18);
    this.scene.add(rimLight);

    this.scene.add(this.arenaGroup);
    this.scene.add(this.obstaclesGroup);
    this.scene.add(this.entitiesGroup);
    this.scene.add(this.vfxGroup);

    // Target lock reticle
    const retMat = new THREE.MeshBasicMaterial({
      map: getAuraRingTexture(),
      color: '#FACC15',
      transparent: true,
      opacity: 0.9,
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

    // Responsive Archero framing: ensures entire width fits on portrait phones AND landscape
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov * 0.5);
    const tanHalfY = Math.tan(fovRad);
    const neededHalfW = 10.35;
    const neededHalfH = 15.2;
    const distW = neededHalfW / (tanHalfY * Math.max(0.36, aspect));
    const distH = neededHalfH / tanHalfY;
    this.camDist = Math.max(distW, distH);
  }

  public rebuildBiomeEnvironment(theme: ArenaBiomeTheme, portalOpen: boolean): void {
    const themeKey = `${theme.id}_${theme.backdropKey}_${theme.accentColor}_${theme.floorBase}`;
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

    const horizonMap: Record<ArenaBiomeTheme['backdropType'], string> = {
      konoha_cliff: '#132419',
      city_cranes: '#1B2838',
      ocean_ships: '#102A43',
      wisteria_night: '#1A1128',
      storm_valley: '#141826',
    };
    const horizonHex = horizonMap[theme.backdropType] || '#141A24';
    this.scene.background = new THREE.Color(horizonHex);
    this.scene.fog = new THREE.FogExp2(horizonHex, 0.0155);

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
          ? '#0C4A6E'
          : theme.backdropType === 'konoha_cliff'
          ? '#1B3320'
          : theme.backdropType === 'wisteria_night'
          ? '#1E1630'
          : '#1E293B',
      roughness: theme.backdropType === 'ocean_ships' ? 0.25 : 0.9,
      metalness: theme.backdropType === 'ocean_ships' ? 0.3 : 0.05,
    });
    const extGround = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160),
      extGroundMat
    );
    extGround.rotation.x = -Math.PI / 2;
    extGround.position.y = -1.1;
    extGround.receiveShadow = true;
    this.arenaGroup.add(extGround);

    // 2. Courtyard Stone Floor with procedural PBR Flagstone Texture (+ optional textured floor PNG)
    const stoneTex = buildFlagstoneFloorTexture(theme);
    const floorMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      roughness: 0.78,
      metalness: 0.08,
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

      // Clan Emblem Crest Plaque on North Wall
      const plaque = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.75, 0.16, 18),
        accentMat
      );
      plaque.rotation.x = Math.PI / 2;
      plaque.position.set(seg.position.x, 1.32, minZ + 0.04);
      this.arenaGroup.add(plaque);
    }

    // Left & Right Courtyard Walls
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

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(wallThick + 0.2, 0.28, innerH + wallThick * 2 + 0.15),
        trimMat
      );
      cap.position.set(wallX, wallH - 0.02, midZ);
      this.arenaGroup.add(cap);

      // Wall torch / banner posts
      for (let i = 0; i < 3; i += 1) {
        const bz = minZ + 4.5 + i * 7.8;
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 3.1, 0.32),
          trimMat
        );
        post.position.set(wallX, 1.55, bz);
        post.castShadow = true;
        this.arenaGroup.add(post);

        const lantern = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 10, 8),
          accentMat
        );
        lantern.position.set(wallX - side * 0.35, 2.75, bz);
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

    // 4 Corner Stone Pillars
    for (const cx of [minX - wallThick * 0.5, maxX + wallThick * 0.5]) {
      for (const cz of [minZ - wallThick * 0.5, maxZ + wallThick * 0.5]) {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 3.1, 1.5),
          trimMat
        );
        pillar.position.set(cx, 1.45, cz);
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        this.arenaGroup.add(pillar);
      }
    }

    // 4. Grand North Portal Archway Gate
    const gateZ = minZ - 0.55;
    for (const side of [-1, 1]) {
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 3.8, 1.35),
        trimMat
      );
      tower.position.set(side * (gateHalfGap + 0.3), 1.8, gateZ);
      tower.castShadow = true;
      this.arenaGroup.add(tower);

      const battlement = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.42, 1.55),
        wallMat
      );
      battlement.position.set(tower.position.x, 3.8, gateZ);
      this.arenaGroup.add(battlement);
    }
    const archLintel = new THREE.Mesh(
      new THREE.BoxGeometry(gateHalfGap * 2 + 0.8, 0.85, 1.25),
      trimMat
    );
    archLintel.position.set(midX, 3.2, gateZ);
    archLintel.castShadow = true;
    this.arenaGroup.add(archLintel);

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

    // 5. Exterior 3D World Scenery Beyond Walls (City / Ocean / Forest / Monoliths)
    this.buildExteriorScenery(theme, midX, minZ);
    this.setPortalState(portalOpen, theme);
  }

  private buildExteriorScenery(
    theme: ArenaBiomeTheme,
    midX: number,
    minZ: number
  ): void {
    const bType = theme.backdropType;
    if (bType === 'city_cranes') {
      // Distant ruined skyscrapers + construction cranes (Screenshot 1 aesthetic)
      const bldgMat = new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.85,
        metalness: 0.15,
      });
      const craneMat = new THREE.MeshStandardMaterial({
        color: '#D97706',
        roughness: 0.55,
        metalness: 0.4,
      });
      for (let i = -7; i <= 7; i += 1) {
        if (Math.abs(i) <= 1) continue;
        const h = 7 + ((Math.abs(i * 13) % 7) * 2.2);
        const bx = i * 4.2 + (i % 2) * 1.1;
        const bz = minZ - 14 - (Math.abs(i) % 3) * 6;
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(3.2, h, 3.2), bldgMat);
        bldg.position.set(bx, h * 0.5 - 1.1, bz);
        this.arenaGroup.add(bldg);
      }
      for (const cx of [-11, 12]) {
        const mast = new THREE.Mesh(new THREE.BoxGeometry(0.45, 16, 0.45), craneMat);
        mast.position.set(cx, 7, minZ - 18);
        this.arenaGroup.add(mast);
        const jib = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.38, 0.38), craneMat);
        jib.position.set(cx - Math.sign(cx) * 2.5, 14.2, minZ - 18);
        this.arenaGroup.add(jib);
      }
    } else if (bType === 'ocean_ships') {
      // Marineford tiered curved amphitheater behind north gate (Screenshot 2 aesthetic)
      const stoneMat = new THREE.MeshStandardMaterial({
        color: '#94A3B8',
        roughness: 0.72,
      });
      const arc = new THREE.Mesh(
        new THREE.CylinderGeometry(17, 19, 6.2, 24, 1, true, Math.PI * 0.68, Math.PI * 0.64),
        stoneMat
      );
      arc.material.side = THREE.DoubleSide;
      arc.position.set(midX, 2.0, minZ - 8);
      this.arenaGroup.add(arc);
      // Distant sea pillars
      for (const sx of [-14, -9, 9, 14]) {
        const rock = new THREE.Mesh(new THREE.ConeGeometry(2.4, 8, 7), stoneMat);
        rock.position.set(sx, 2.5, minZ - 16);
        this.arenaGroup.add(rock);
      }
    } else if (bType === 'konoha_cliff') {
      // Lush Konoha giant forest trees & Hokage cliff wall
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#451A03', roughness: 0.85 });
      const leafMat = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.75 });
      for (let i = -6; i <= 6; i += 1) {
        const tx = i * 4.4;
        const tz = minZ - 7 - (Math.abs(i) % 3) * 4.5;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 5.5, 8), trunkMat);
        trunk.position.set(tx, 1.8, tz);
        this.arenaGroup.add(trunk);
        const crown = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), leafMat);
        crown.position.set(tx, 5.1, tz);
        this.arenaGroup.add(crown);
      }
    } else {
      // Wisteria / Domain / Monarch mystical towering monoliths & glowing pillars
      const monoMat = new THREE.MeshStandardMaterial({
        color: '#1E1B4B',
        roughness: 0.6,
        metalness: 0.25,
      });
      const runeMat = new THREE.MeshBasicMaterial({
        color: theme.accentColor,
      });
      for (let i = -5; i <= 5; i += 1) {
        if (i === 0) continue;
        const h = 9 + (Math.abs(i * 5) % 6) * 2.2;
        const mx = i * 4.8;
        const mz = minZ - 10 - (Math.abs(i) % 3) * 5;
        const mono = new THREE.Mesh(new THREE.BoxGeometry(1.8, h, 1.8), monoMat);
        mono.position.set(mx, h * 0.5 - 1.1, mz);
        mono.rotation.z = i * 0.04;
        this.arenaGroup.add(mono);

        const band = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.28, 1.9), runeMat);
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
        const stoneMat = new THREE.MeshStandardMaterial({
          color: '#64748B',
          roughness: 0.82,
          metalness: 0.08,
        });
        const capMat = new THREE.MeshStandardMaterial({
          color: '#94A3B8',
          roughness: 0.74,
          metalness: 0.08,
        });
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(ww * 0.94, 0.85, wh * 0.94),
          stoneMat
        );
        base.position.y = 0.42;
        base.castShadow = true;
        base.receiveShadow = true;
        g.add(base);

        const cap = new THREE.Mesh(
          new THREE.DodecahedronGeometry(Math.min(ww, wh) * 0.48, 0),
          capMat
        );
        cap.position.y = 0.85;
        cap.scale.set(1.15, 0.65, 1.15);
        cap.castShadow = true;
        g.add(cap);
        this.obstaclesGroup.add(g);
      } else if (obs.kind === 'water') {
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        const rimMat = new THREE.MeshStandardMaterial({
          color: '#334155',
          roughness: 0.78,
        });
        const rim = new THREE.Mesh(
          new THREE.CylinderGeometry(ww * 0.52, ww * 0.56, 0.14, 20),
          rimMat
        );
        rim.scale.set(1, 1, wh / Math.max(0.1, ww));
        rim.position.y = 0.03;
        g.add(rim);

        const waterMat = new THREE.MeshStandardMaterial({
          color: '#0EA5E9',
          roughness: 0.12,
          metalness: 0.35,
          emissive: '#0284C7',
          emissiveIntensity: 0.3,
          transparent: true,
          opacity: 0.88,
        });
        const pool = new THREE.Mesh(
          new THREE.CylinderGeometry(ww * 0.46, ww * 0.46, 0.16, 20),
          waterMat
        );
        pool.scale.set(1, 1, wh / Math.max(0.1, ww));
        pool.position.y = 0.04;
        g.add(pool);
        this.waterMeshes.push(pool);
        this.obstaclesGroup.add(g);
      } else {
        // LAVA CRATER
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        const crustMat = new THREE.MeshStandardMaterial({
          color: '#1C1917',
          roughness: 0.9,
        });
        const crust = new THREE.Mesh(
          new THREE.CylinderGeometry(ww * 0.54, ww * 0.58, 0.16, 18),
          crustMat
        );
        crust.scale.set(1, 1, wh / Math.max(0.1, ww));
        crust.position.y = 0.04;
        g.add(crust);

        const magmaMat = new THREE.MeshStandardMaterial({
          color: '#FACC15',
          roughness: 0.35,
          emissive: '#F97316',
          emissiveIntensity: 1.35,
        });
        const magma = new THREE.Mesh(
          new THREE.CylinderGeometry(ww * 0.44, ww * 0.44, 0.18, 18),
          magmaMat
        );
        magma.scale.set(1, 1, wh / Math.max(0.1, ww));
        magma.position.y = 0.05;
        g.add(magma);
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
    if (rig.spriteMesh) {
      // Dedicated sprite stays upright facing camera tilt, flips X only on left/right aim
      const facingLeft = Math.cos(opts.facingAngle) < -0.15;
      rig.spriteMesh.rotation.x = -0.32;
      const sx = Math.abs(rig.spriteMesh.scale.x);
      rig.spriteMesh.scale.x = facingLeft ? -sx : sx;
    } else {
      rig.proceduralGroup.rotation.y = Math.PI * 0.5 - opts.facingAngle;
    }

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

    // Limb swing animation for procedural 3D chibi
    if (!rig.spriteMesh) {
      const swing = opts.isMoving ? Math.sin(opts.walkPhase) * 0.55 : 0;
      rig.leftLeg.rotation.x = swing;
      rig.rightLeg.rotation.x = -swing;
      rig.leftArm.rotation.x = -swing * 0.7;
      rig.rightArm.rotation.x =
        opts.attackAnimTimer > 0 ? -1.15 : swing * 0.7;
    }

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

    // Smooth camera tracking + screen shake
    const targetLeadX = pWX * 0.16;
    const targetLeadZ = this.camCenterZ + (pWZ - this.camCenterZ) * 0.18;
    this.smoothCamTargetX += (targetLeadX - this.smoothCamTargetX) * 0.12;
    this.smoothCamTargetZ += (targetLeadZ - this.smoothCamTargetZ) * 0.12;

    const shakeX = payload.shakeTimer > 0 ? (Math.random() - 0.5) * 0.28 : 0;
    const shakeZ = payload.shakeTimer > 0 ? (Math.random() - 0.5) * 0.28 : 0;

    const elevRad = THREE.MathUtils.degToRad(53);
    const camY = this.camDist * Math.sin(elevRad);
    const camZOffset = this.camDist * Math.cos(elevRad);
    this.camera.position.set(
      this.smoothCamTargetX + shakeX,
      camY,
      this.smoothCamTargetZ + camZOffset + shakeZ
    );
    this.camera.lookAt(this.smoothCamTargetX, 0.4, this.smoothCamTargetZ - 0.9);

    // Animate portal & water/lava shaders
    if (this.portalBannerRing && payload.portalOpen) {
      this.portalBannerRing.rotation.z = payload.animTime * 2.4;
      const ps = 0.95 + Math.sin(payload.animTime * 4) * 0.08;
      this.portalBannerRing.scale.set(ps, ps, 1);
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
        const scr = this.projectToScreen(pWX, 2.22, pWZ);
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
      if (this.petRig.spriteMesh) {
        this.petRig.spriteMesh.rotation.y = -this.petRig.bodyPivot.rotation.y;
        this.petRig.spriteMesh.rotation.x = -0.32;
      }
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
        const headY = e.isBoss ? 3.45 : 2.18;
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
        const scr = this.projectToScreen(this.toWorldX(fl.x), 1.9, this.toWorldZ(fl.y));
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
