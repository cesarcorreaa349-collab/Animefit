import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type BodegaThreePhase = 'focus' | 'shake' | 'burst' | 'reveal';
export type BodegaRelicShape = 'blade' | 'halo' | 'crystal' | 'crown';

export interface BodegaRevealSceneConfig {
  phase: BodegaThreePhase;
  accentColor: string;
  secondaryColor?: string;
  relicShape?: BodegaRelicShape;
}

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl =
      c.getContext('webgl2') ||
      c.getContext('webgl') ||
      c.getContext('experimental-webgl');
    if (!gl) return true;
    const ext = (gl as WebGLRenderingContext).getExtension(
      'WEBGL_debug_renderer_info'
    );
    if (ext) {
      const renderer = String(
        (gl as WebGLRenderingContext).getParameter(ext.UNMASKED_RENDERER_WEBGL) || ''
      ).toLowerCase();
      if (
        renderer.includes('swiftshader') ||
        renderer.includes('llvmpipe') ||
        renderer.includes('software')
      ) {
        return true;
      }
    }
    return false;
  } catch {
    return true;
  }
}

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => m.dispose());
    } else if (mat) {
      mat.dispose();
    }
  });
}

interface SparkParticle {
  mesh: THREE.Mesh;
  angle: number;
  radius: number;
  height: number;
  speed: number;
  burstVel: THREE.Vector3;
}

export class BodegaRevealScene3D {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private isSoftwareGl: boolean;
  private resizeObserver: ResizeObserver | null = null;
  private rafId: number | null = null;
  private disposed = false;
  private contextLost = false;

  private rootGroup: THREE.Group;
  private pedestalGroup: THREE.Group;
  private chestGroup: THREE.Group;
  private lidPivot: THREE.Group;
  private relicGroup: THREE.Group;
  private coreGlowMesh: THREE.Mesh;
  private burstRingMesh: THREE.Mesh;
  private accentLight: THREE.PointLight;
  private rimLight: THREE.DirectionalLight;
  private haloRingMat: THREE.MeshStandardMaterial;
  private chestAccentMat: THREE.MeshStandardMaterial;
  private sparks: SparkParticle[] = [];

  private phase: BodegaThreePhase = 'focus';
  private phaseEnteredAt = performance.now();
  private accentColor = new THREE.Color('#FACC15');
  private secondaryColor = new THREE.Color('#38BDF8');
  private currentRelicShape: BodegaRelicShape = 'crystal';

  constructor(canvas: HTMLCanvasElement, initial: BodegaRevealSceneConfig) {
    this.canvas = canvas;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.phase = initial.phase;
    this.accentColor.set(initial.accentColor || '#FACC15');
    this.secondaryColor.set(initial.secondaryColor || '#38BDF8');
    this.currentRelicShape = initial.relicShape || 'crystal';

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.shadowMap.enabled = !this.isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer = renderer;

    const scene = new THREE.Scene();
    this.scene = scene;

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
    camera.position.set(0, 2.05, 5.1);
    camera.lookAt(0, 0.72, 0);
    this.camera = camera;

    // Environment PBR reflections
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      this.envRT = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = this.envRT.texture;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      // fallback without PMREM if WebGL limits hit
    }

    // Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x090d16, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
    keyLight.position.set(3.4, 5.2, 4.2);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 16;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(this.secondaryColor, 1.4);
    rimLight.position.set(-4.0, 3.2, -3.5);
    scene.add(rimLight);
    this.rimLight = rimLight;

    const accentLight = new THREE.PointLight(this.accentColor, 3.2, 12, 1.6);
    accentLight.position.set(0, 1.35, 1.2);
    scene.add(accentLight);
    this.accentLight = accentLight;

    this.rootGroup = new THREE.Group();
    scene.add(this.rootGroup);

    // 1. Pedestal
    this.pedestalGroup = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.72,
      roughness: 0.28,
    });
    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.72, 0.22, 32),
      baseMat
    );
    baseDisc.position.y = -0.14;
    baseDisc.receiveShadow = true;
    this.pedestalGroup.add(baseDisc);

    this.haloRingMat = new THREE.MeshStandardMaterial({
      color: this.accentColor,
      emissive: this.accentColor,
      emissiveIntensity: 1.5,
      metalness: 0.4,
      roughness: 0.2,
    });
    const pedestalRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.48, 0.045, 12, 48),
      this.haloRingMat
    );
    pedestalRing.rotation.x = Math.PI / 2;
    pedestalRing.position.y = -0.02;
    this.pedestalGroup.add(pedestalRing);
    this.rootGroup.add(this.pedestalGroup);

    // 2. Multi-part 3D Chest
    this.chestAccentMat = new THREE.MeshStandardMaterial({
      color: this.accentColor,
      emissive: this.accentColor,
      emissiveIntensity: 0.9,
      metalness: 0.78,
      roughness: 0.18,
    });
    const chestState = this.buildChestRig();
    this.chestGroup = chestState.chestGroup;
    this.lidPivot = chestState.lidPivot;
    this.coreGlowMesh = chestState.coreGlowMesh;
    this.rootGroup.add(this.chestGroup);

    // 3. Burst Ring
    const burstGeo = new THREE.TorusGeometry(0.9, 0.06, 12, 40);
    const burstMat = new THREE.MeshBasicMaterial({
      color: this.accentColor,
      transparent: true,
      opacity: 0,
    });
    this.burstRingMesh = new THREE.Mesh(burstGeo, burstMat);
    this.burstRingMesh.rotation.x = Math.PI / 2;
    this.burstRingMesh.position.y = 0.75;
    this.rootGroup.add(this.burstRingMesh);

    // 4. Relic Group (for Phase 4 Reveal)
    this.relicGroup = new THREE.Group();
    this.relicGroup.position.y = 1.02;
    this.relicGroup.visible = false;
    this.rootGroup.add(this.relicGroup);
    this.rebuildRelicMesh();

    // 5. Orbital / Burst Sparks
    const sparkGeo = new THREE.OctahedronGeometry(0.065, 0);
    for (let i = 0; i < 28; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? this.secondaryColor : this.accentColor,
        transparent: true,
        opacity: 0.85,
      });
      const mesh = new THREE.Mesh(sparkGeo, mat);
      const angle = (i / 28) * Math.PI * 2;
      const radius = 1.15 + (i % 4) * 0.28;
      const height = 0.25 + (i % 5) * 0.34;
      scene.add(mesh);
      this.sparks.push({
        mesh,
        angle,
        radius,
        height,
        speed: 0.8 + (i % 5) * 0.24,
        burstVel: new THREE.Vector3(
          Math.cos(angle) * (1.8 + (i % 3) * 0.7),
          0.9 + (i % 4) * 0.55,
          Math.sin(angle) * (1.8 + (i % 3) * 0.7)
        ),
      });
    }

    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.handleResize();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(canvas);
    }

    this.startLoop();
  }

  private buildChestRig() {
    const chestGroup = new THREE.Group();
    chestGroup.position.y = 0.04;

    const bodyWoodMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.35,
      roughness: 0.42,
    });
    const metalTrimMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.88,
      roughness: 0.22,
    });

    // Lower box body
    const baseBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.74, 1.08),
      bodyWoodMat
    );
    baseBox.position.y = 0.37;
    baseBox.castShadow = true;
    baseBox.receiveShadow = true;
    chestGroup.add(baseBox);

    // Side & bottom metal trim bands
    [-0.78, 0.78].forEach((x) => {
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.78, 1.14),
        this.chestAccentMat
      );
      band.position.set(x, 0.38, 0);
      chestGroup.add(band);
    });
    [-0.36, 0.36].forEach((x) => {
      const strap = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.77, 1.13),
        metalTrimMat
      );
      strap.position.set(x, 0.38, 0);
      chestGroup.add(strap);
    });

    // Front glowing emblem lockplate
    const lockPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.36, 0.09),
      this.chestAccentMat
    );
    lockPlate.position.set(0, 0.56, 0.55);
    chestGroup.add(lockPlate);

    const lockGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: this.accentColor,
        emissiveIntensity: 2.2,
        roughness: 0.1,
        metalness: 0.2,
      })
    );
    lockGem.position.set(0, 0.58, 0.61);
    chestGroup.add(lockGem);

    // Inner glow core (reveals as lid opens)
    const coreGlowMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 20, 16),
      new THREE.MeshBasicMaterial({
        color: this.accentColor,
        transparent: true,
        opacity: 0.18,
      })
    );
    coreGlowMesh.position.set(0, 0.74, 0);
    chestGroup.add(coreGlowMesh);

    // Hinged curved lid
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.74, -0.54);

    const lidBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.54, 1.56, 20, 1, false, 0, Math.PI),
      bodyWoodMat
    );
    lidBarrel.rotation.z = Math.PI / 2;
    lidBarrel.position.set(0, 0, 0.54);
    lidBarrel.castShadow = true;
    lidPivot.add(lidBarrel);

    [-0.76, -0.36, 0.36, 0.76].forEach((x, idx) => {
      const arc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.565, 0.565, 0.1, 20, 1, false, 0, Math.PI),
        idx === 0 || idx === 3 ? this.chestAccentMat : metalTrimMat
      );
      arc.rotation.z = Math.PI / 2;
      arc.position.set(x, 0, 0.54);
      lidPivot.add(arc);
    });

    const lidCrest = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      this.chestAccentMat
    );
    lidCrest.position.set(0, 0.56, 0.54);
    lidPivot.add(lidCrest);

    chestGroup.add(lidPivot);
    return { chestGroup, lidPivot, coreGlowMesh };
  }

  private rebuildRelicMesh(): void {
    while (this.relicGroup.children.length > 0) {
      const ch = this.relicGroup.children[0];
      this.relicGroup.remove(ch);
      disposeObject3D(ch);
    }

    const gemMat = new THREE.MeshPhysicalMaterial({
      color: this.accentColor,
      emissive: this.accentColor,
      emissiveIntensity: 0.75,
      metalness: 0.15,
      roughness: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    });
    const goldMetalMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: this.secondaryColor,
      emissiveIntensity: 0.25,
      metalness: 0.9,
      roughness: 0.16,
    });

    if (this.currentRelicShape === 'blade') {
      const bladeGroup = new THREE.Group();
      bladeGroup.rotation.z = -0.38;

      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 1.48, 0.045),
        goldMetalMat
      );
      blade.position.y = 0.28;
      bladeGroup.add(blade);

      const bladeEdge = new THREE.Mesh(
        new THREE.ConeGeometry(0.1, 0.28, 4),
        gemMat
      );
      bladeEdge.position.y = 1.15;
      bladeGroup.add(bladeEdge);

      const tsuba = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.07, 16),
        gemMat
      );
      tsuba.position.y = -0.45;
      bladeGroup.add(tsuba);

      const hilt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.075, 0.44, 12),
        new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          metalness: 0.4,
          roughness: 0.5,
        })
      );
      hilt.position.y = -0.7;
      bladeGroup.add(hilt);

      const auraRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.78, 0.032, 10, 36),
        gemMat
      );
      auraRing.rotation.x = Math.PI / 3;
      bladeGroup.add(auraRing);
      this.relicGroup.add(bladeGroup);
    } else if (this.currentRelicShape === 'halo') {
      const outerHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.72, 0.065, 16, 48),
        gemMat
      );
      this.relicGroup.add(outerHalo);

      const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.48, 0.04, 12, 36),
        goldMetalMat
      );
      innerRing.rotation.y = Math.PI / 3;
      this.relicGroup.add(innerRing);

      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 1),
        gemMat
      );
      this.relicGroup.add(core);
    } else if (this.currentRelicShape === 'crown') {
      const baseRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.46, 0.26, 16),
        goldMetalMat
      );
      baseRing.position.y = -0.1;
      this.relicGroup.add(baseRing);

      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.13, 0.42, 6),
          gemMat
        );
        spike.position.set(Math.cos(a) * 0.48, 0.22, Math.sin(a) * 0.48);
        this.relicGroup.add(spike);
      }
      const centerOrb = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.26, 0),
        gemMat
      );
      centerOrb.position.y = 0.25;
      this.relicGroup.add(centerOrb);
    } else {
      // Crystal orb + gyro rings
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.48, 0),
        gemMat
      );
      crystal.scale.set(0.9, 1.25, 0.9);
      this.relicGroup.add(crystal);

      const gyro1 = new THREE.Mesh(
        new THREE.TorusGeometry(0.76, 0.036, 12, 40),
        goldMetalMat
      );
      gyro1.rotation.x = Math.PI / 2.6;
      this.relicGroup.add(gyro1);

      const gyro2 = new THREE.Mesh(
        new THREE.TorusGeometry(0.64, 0.03, 12, 36),
        gemMat
      );
      gyro2.rotation.y = Math.PI / 3;
      this.relicGroup.add(gyro2);
    }
  }

  public updateConfig(next: BodegaRevealSceneConfig): void {
    const prevPhase = this.phase;
    this.phase = next.phase;
    if (prevPhase !== next.phase) {
      this.phaseEnteredAt = performance.now();
    }
    this.accentColor.set(next.accentColor || '#FACC15');
    this.secondaryColor.set(next.secondaryColor || '#38BDF8');

    this.accentLight.color.copy(this.accentColor);
    this.rimLight.color.copy(this.secondaryColor);
    this.haloRingMat.color.copy(this.accentColor);
    this.haloRingMat.emissive.copy(this.accentColor);
    this.chestAccentMat.color.copy(this.accentColor);
    this.chestAccentMat.emissive.copy(this.accentColor);
    (this.coreGlowMesh.material as THREE.MeshBasicMaterial).color.copy(
      this.accentColor
    );
    (this.burstRingMesh.material as THREE.MeshBasicMaterial).color.copy(
      this.accentColor
    );

    const nextShape = next.relicShape || 'crystal';
    if (nextShape !== this.currentRelicShape || (prevPhase !== 'reveal' && next.phase === 'reveal')) {
      this.currentRelicShape = nextShape;
      this.rebuildRelicMesh();
    }
  }

  private handleContextLost = (ev: Event) => {
    ev.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = () => {
    this.contextLost = false;
  };

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(120, this.canvas.clientWidth || 320);
    const height = Math.max(120, this.canvas.clientHeight || 240);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (this.disposed) return;
      this.rafId = window.requestAnimationFrame(tick);
      if (this.contextLost) return;

      const t = now * 0.001;
      const elapsedPhase = Math.max(0, (now - this.phaseEnteredAt) * 0.001);

      const coreMat = this.coreGlowMesh.material as THREE.MeshBasicMaterial;
      const burstMat = this.burstRingMesh.material as THREE.MeshBasicMaterial;

      if (this.phase === 'focus') {
        this.chestGroup.visible = true;
        this.relicGroup.visible = false;
        this.chestGroup.position.set(0, 0.04 + Math.sin(t * 2.4) * 0.04, 0);
        this.chestGroup.rotation.set(0, Math.sin(t * 0.9) * 0.25, 0);
        this.lidPivot.rotation.x = 0;
        this.coreGlowMesh.scale.setScalar(1);
        coreMat.opacity = 0.22;
        burstMat.opacity = 0;
        this.accentLight.intensity = 2.8 + Math.sin(t * 3) * 0.5;
        this.camera.position.set(0, 2.0, 4.95 - Math.min(0.45, elapsedPhase * 0.7));
        this.camera.lookAt(0, 0.75, 0);
      } else if (this.phase === 'shake') {
        this.chestGroup.visible = true;
        this.relicGroup.visible = false;
        const ramp = Math.min(1, elapsedPhase / 0.95);
        const amp = 0.04 + ramp * 0.1;
        this.chestGroup.position.set(
          Math.sin(t * 48) * amp,
          0.06 + Math.abs(Math.sin(t * 28)) * (0.06 + ramp * 0.08),
          Math.cos(t * 41) * amp * 0.5
        );
        this.chestGroup.rotation.set(
          Math.sin(t * 32) * 0.05 * ramp,
          Math.sin(t * 14) * 0.14,
          Math.cos(t * 36) * 0.09 * ramp
        );
        this.lidPivot.rotation.x = -0.14 - Math.abs(Math.sin(t * 22)) * 0.22 * ramp;
        this.coreGlowMesh.scale.setScalar(1 + ramp * 0.7);
        coreMat.opacity = 0.35 + ramp * 0.55;
        burstMat.opacity = 0;
        this.accentLight.intensity = 3.5 + ramp * 5.2;
        this.camera.position.set(
          Math.sin(t * 38) * 0.04 * ramp,
          1.92,
          4.45 - ramp * 0.25
        );
        this.camera.lookAt(0, 0.78, 0);
      } else if (this.phase === 'burst') {
        this.chestGroup.visible = true;
        this.relicGroup.visible = true;
        const p = Math.min(1, elapsedPhase / 0.55);
        this.chestGroup.position.set(0, 0.04, 0);
        this.chestGroup.rotation.set(0, 0, 0);
        this.lidPivot.rotation.x = -Math.PI * 0.58;
        this.coreGlowMesh.scale.setScalar(1.6 + p * 1.4);
        coreMat.opacity = Math.max(0.15, 0.95 - p * 0.65);

        this.burstRingMesh.scale.setScalar(0.8 + p * 2.6);
        burstMat.opacity = Math.max(0, (1 - p) * 0.9);

        this.relicGroup.position.y = 0.55 + p * 0.58;
        this.relicGroup.scale.setScalar(0.25 + p * 0.85);
        this.relicGroup.rotation.y = t * 3.4;

        this.accentLight.intensity = 9.5 - p * 4.2;
        this.camera.position.set(0, 1.98, 4.6);
        this.camera.lookAt(0, 0.88, 0);
      } else {
        // reveal
        this.chestGroup.visible = true;
        this.chestGroup.position.set(0, -0.04, -0.25);
        this.chestGroup.scale.setScalar(0.76);
        this.chestGroup.rotation.set(0, 0, 0);
        this.lidPivot.rotation.x = -Math.PI * 0.58;
        coreMat.opacity = 0.32;
        burstMat.opacity = 0;

        this.relicGroup.visible = true;
        this.relicGroup.scale.setScalar(1.0);
        this.relicGroup.position.y = 1.08 + Math.sin(t * 2.3) * 0.1;
        this.relicGroup.rotation.y = t * 1.15;
        this.relicGroup.rotation.x = Math.sin(t * 1.4) * 0.1;
        this.accentLight.intensity = 4.2 + Math.sin(t * 2.8) * 0.8;
        this.camera.position.set(0, 1.92, 4.55);
        this.camera.lookAt(0, 0.92, 0);
      }

      // Animate sparks
      this.sparks.forEach((sp) => {
        const a = sp.angle + t * sp.speed;
        if (this.phase === 'burst') {
          const p = Math.min(1, elapsedPhase / 0.6);
          sp.mesh.position.set(
            sp.burstVel.x * p,
            0.7 + sp.burstVel.y * p,
            sp.burstVel.z * p
          );
          sp.mesh.scale.setScalar(1.4 - p * 0.4);
        } else if (this.phase === 'shake') {
          const ramp = Math.min(1, elapsedPhase / 0.95);
          const rad = sp.radius * (1.1 - ramp * 0.42);
          sp.mesh.position.set(
            Math.cos(a * 1.8) * rad,
            sp.height + Math.sin(t * 6 + sp.angle) * 0.16,
            Math.sin(a * 1.8) * rad
          );
          sp.mesh.scale.setScalar(0.9 + ramp * 0.45);
        } else {
          sp.mesh.position.set(
            Math.cos(a) * sp.radius,
            sp.height + Math.sin(t * 2.2 + sp.angle) * 0.15,
            Math.sin(a) * sp.radius
          );
          sp.mesh.scale.setScalar(0.95);
        }
        sp.mesh.rotation.x = t * 2.2;
        sp.mesh.rotation.y = t * 1.8;
      });

      this.renderer.render(this.scene, this.camera);
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );
    disposeObject3D(this.scene);
    this.envRT?.dispose();
    this.renderer.dispose();
  }
}
