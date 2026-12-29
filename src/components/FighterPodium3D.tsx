import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getChibiVisualProfile } from '../data/roomVisualCatalog';
import {
  animateSemiChibiRig3D,
  buildSemiChibiRig3D,
  createSculptedDiscPlateGeo,
  createSculptedOrbGeo,
  createSculptedRingGeo,
  disposeSemiChibiGroup3D,
  getRadialGlowDataTexture,
  getSoftShadowDataTexture,
  type SemiChibiRig3D,
} from '../three/semiChibiAnime3D';
import { setFaceAtlasMaxAnisotropy } from '../three/characterFaceAtlas';

interface FighterPodium3DProps {
  charId: string;
  stageIndex?: number;
  stageName?: string;
  level?: number;
  auraColor?: string;
  label?: string;
  subtitle?: string;
  height?: number;
  compact?: boolean;
}

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function FighterPodium3D({
  charId,
  stageIndex = 0,
  stageName,
  level = 1,
  auraColor,
  label,
  subtitle,
  height = 240,
  compact = false,
}: FighterPodium3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [charging, setCharging] = useState(false);

  const prefersReducedMotion = () => {
    if (typeof window === 'undefined') return false;
    if (document.documentElement.getAttribute('data-af-reduced-motion') === 'true') {
      return true;
    }
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  };

  const stateRef = useRef({
    yaw: 0.25,
    dragActive: false,
    lastX: 0,
    autoSpinResumeAt: 0,
    charging: false,
    introStartAt: 0,
    introSkipped: false,
  });

  useEffect(() => {
    stateRef.current.charging = charging;
  }, [charging]);

  const fighterRef = useRef<{
    scene: THREE.Scene;
    rig: SemiChibiRig3D | null;
    ringMat: THREE.MeshBasicMaterial | null;
    outerRingMat: THREE.MeshBasicMaterial | null;
    moteMat: THREE.MeshBasicMaterial | null;
    rimLight: THREE.DirectionalLight | null;
    auraLight: THREE.PointLight | null;
    activeAuraHex: string;
  } | null>(null);

  // Mount persistent WebGL podium once
  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let envRT: THREE.WebGLRenderTarget | null = null;
    let frameId = 0;
    let disposed = false;

    try {
      const isSoftwareGl = detectSoftwareGl();
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      setFaceAtlasMaxAnisotropy(renderer.capabilities.getMaxAnisotropy() || 4);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.04;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
      );
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      mountEl.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        const roomEnv = new RoomEnvironment();
        envRT = pmrem.fromScene(roomEnv, 0.04);
        scene.environment = envRT.texture;
        roomEnv.dispose();
        pmrem.dispose();
      } catch {
        // Fallback lights remain active
      }

      const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 40);
      camera.position.set(0, 2.05, 5.45);
      camera.lookAt(0, 1.02, 0);

      // Balanced 3-point warm/cool studio lighting
      const hemi = new THREE.HemisphereLight('#DBEAFE', '#2A1F18', 0.56);
      scene.add(hemi);

      const key = new THREE.DirectionalLight('#FFF3DE', 1.48);
      key.position.set(3.2, 5.2, 4.6);
      scene.add(key);

      const rim = new THREE.DirectionalLight('#38BDF8', 1.2);
      rim.position.set(-3.4, 2.8, -3.5);
      scene.add(rim);

      const fill = new THREE.DirectionalLight('#E2E8F0', 0.34);
      fill.position.set(0, 1.2, 4.8);
      scene.add(fill);

      const auraLight = new THREE.PointLight('#38BDF8', 1.15, 7);
      auraLight.position.set(0, 0.65, 0.65);
      scene.add(auraLight);

      // Composite multi-part 3D turntable pedestal
      const pedestalGroup = new THREE.Group();
      scene.add(pedestalGroup);

      const baseMat = new THREE.MeshStandardMaterial({
        color: '#0E1320',
        roughness: 0.72,
        metalness: 0.28,
      });
      const rimMetalMat = new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.26,
        metalness: 0.82,
      });
      const deckMat = new THREE.MeshStandardMaterial({
        color: '#172033',
        roughness: 0.42,
        metalness: 0.48,
      });

      const lowerPlinth = new THREE.Mesh(
        createSculptedDiscPlateGeo(1.52, 1.38, 0.16, 36),
        baseMat
      );
      lowerPlinth.position.y = -0.18;
      pedestalGroup.add(lowerPlinth);

      const trimCollar = new THREE.Mesh(
        createSculptedRingGeo(1.32, 0.045, 36, 1),
        rimMetalMat
      );
      trimCollar.rotation.x = Math.PI / 2;
      trimCollar.position.y = -0.04;
      pedestalGroup.add(trimCollar);

      const topDeck = new THREE.Mesh(
        createSculptedDiscPlateGeo(1.26, 1.2, 0.08, 36),
        deckMat
      );
      topDeck.position.y = -0.04;
      pedestalGroup.add(topDeck);

      const ringMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const innerKiRing = new THREE.Mesh(
        createSculptedRingGeo(1.06, 0.026, 40, 1),
        ringMat
      );
      innerKiRing.rotation.x = Math.PI / 2;
      innerKiRing.position.y = 0.012;
      pedestalGroup.add(innerKiRing);

      const outerRingMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        map: getRadialGlowDataTexture('ring'),
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const auraPlane = new THREE.Mesh(new THREE.CircleGeometry(1.48, 32), outerRingMat);
      auraPlane.rotation.x = -Math.PI / 2;
      auraPlane.position.y = 0.008;
      pedestalGroup.add(auraPlane);

      const contactShadow = new THREE.Mesh(
        new THREE.CircleGeometry(0.92, 24),
        new THREE.MeshBasicMaterial({
          map: getSoftShadowDataTexture(),
          transparent: true,
          opacity: 0.56,
          depthWrite: false,
        })
      );
      contactShadow.rotation.x = -Math.PI / 2;
      contactShadow.position.y = 0.015;
      pedestalGroup.add(contactShadow);

      // Rising Ki energy motes around pedestal
      const moteGeo = createSculptedOrbGeo(0.036, 0.055, 0.036, 6, 4);
      const moteMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const motes: Array<{ mesh: THREE.Mesh; angle: number; speed: number; radius: number; phase: number }> = [];
      for (let i = 0; i < 12; i += 1) {
        const mesh = new THREE.Mesh(moteGeo, moteMat);
        pedestalGroup.add(mesh);
        motes.push({
          mesh,
          angle: (i / 12) * Math.PI * 2,
          speed: 0.55 + (i % 4) * 0.22,
          radius: 0.82 + (i % 3) * 0.2,
          phase: i * 0.72,
        });
      }

      fighterRef.current = {
        scene,
        rig: null,
        ringMat,
        outerRingMat,
        moteMat,
        rimLight: rim,
        auraLight,
        activeAuraHex: '#38BDF8',
      };

      const resize = () => {
        if (!renderer || !mountEl) return;
        const w = Math.max(120, mountEl.clientWidth || 280);
        const h = Math.max(120, mountEl.clientHeight || height);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
      ro?.observe(mountEl);

      const gl = renderer.getContext() as WebGL2RenderingContext;
      const afterDraw = (cb: () => void) => {
        const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync?.(sync);
            return;
          }
          const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
          if (st === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync?.(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      let lastTs = performance.now();
      let elapsed = 0;
      const INTRO_DURATION_MS = 1050;
      stateRef.current.introStartAt = lastTs;
      stateRef.current.introSkipped = prefersReducedMotion();

      const tick = () => {
        if (disposed || !renderer) return;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;
        elapsed += dt;

        const st = stateRef.current;
        const introRaw = st.introSkipped
          ? 1
          : Math.max(0, Math.min(1, (now - st.introStartAt) / INTRO_DURATION_MS));
        const introEased = 1 - Math.pow(1 - introRaw, 3);
        const ignite = st.introSkipped ? 1 : 0.1 + 0.9 * Math.min(1, introEased * 1.15);

        camera.position.set(
          0,
          2.05 + (1 - introEased) * 0.5,
          5.45 + (1 - introEased) * 1.5
        );
        camera.lookAt(0, 1.02 + (1 - introEased) * 0.14, 0);

        if (!st.dragActive && now > st.autoSpinResumeAt) {
          st.yaw += dt * (st.charging ? 0.42 : 0.62);
        }

        pedestalGroup.rotation.y = elapsed * (st.charging ? 1.45 : 0.55);
        auraPlane.scale.setScalar(
          (st.charging ? 1.08 + Math.sin(elapsed * 8) * 0.08 : 0.98 + Math.sin(elapsed * 2.8) * 0.04) *
            (0.65 + 0.35 * ignite)
        );
        auraLight.intensity =
          (st.charging
            ? 2.25 + Math.sin(elapsed * 12) * 0.45
            : 1.05 + Math.sin(elapsed * 2.6) * 0.14) * ignite;
        ringMat.opacity = (st.charging ? 1.0 : 0.82) * ignite;
        outerRingMat.opacity = (st.charging ? 0.88 : 0.52) * ignite;
        moteMat.opacity = 0.8 * ignite;

        for (let i = 0; i < motes.length; i += 1) {
          const m = motes[i];
          const cyc = ((elapsed * (st.charging ? m.speed * 2.2 : m.speed) + m.phase) % 1 + 1) % 1;
          const ang = m.angle + elapsed * 0.45;
          m.mesh.position.set(
            Math.cos(ang) * m.radius,
            0.08 + cyc * (st.charging ? 2.1 : 1.35),
            Math.sin(ang) * m.radius
          );
          const sc = (1 - cyc) * (st.charging ? 1.35 : 0.85) * (0.4 + 0.6 * ignite);
          m.mesh.scale.setScalar(Math.max(0.01, sc));
        }

        const rig = fighterRef.current?.rig;
        if (rig) {
          rig.root.rotation.y = st.yaw + (1 - introEased) * -0.7;
          animateSemiChibiRig3D(rig, {
            time: elapsed,
            vx: 0,
            vy: 0,
            facingAngle: Math.PI * 0.5,
            walkPhase: 0,
            attackAnimTimer: 0,
            hitFlashTimer: 0,
            telegraphRatio: 0,
            isChargingKi: st.charging,
            isDashing: false,
          });
        }

        renderer.render(scene, camera);
        if (isSoftwareGl) afterDraw(tick);
        else frameId = window.requestAnimationFrame(tick);
      };

      frameId = window.requestAnimationFrame(tick);

      return () => {
        disposed = true;
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        ro?.disconnect();
        if (fighterRef.current?.rig) {
          scene.remove(fighterRef.current.rig.root);
          disposeSemiChibiGroup3D(fighterRef.current.rig.root);
          fighterRef.current.rig = null;
        }
        disposeSemiChibiGroup3D(pedestalGroup);
        envRT?.dispose();
        renderer?.dispose();
        if (renderer && renderer.domElement.parentNode === mountEl) {
          mountEl.removeChild(renderer.domElement);
        }
        fighterRef.current = null;
      };
    } catch {
      setWebglFailed(true);
      envRT?.dispose();
      renderer?.dispose();
      return undefined;
    }
  }, [height]);

  // Swap 3D fighter mesh smoothly when character / stage changes
  useEffect(() => {
    const holder = fighterRef.current;
    if (!holder) return;

    if (holder.rig) {
      holder.scene.remove(holder.rig.root);
      disposeSemiChibiGroup3D(holder.rig.root);
      holder.rig = null;
    }

    const profile = getChibiVisualProfile(charId, stageName, level, auraColor);
    const activeAura = auraColor || profile.auraColor || '#38BDF8';
    holder.activeAuraHex = activeAura;
    holder.ringMat?.color.set(activeAura);
    holder.outerRingMat?.color.set(activeAura);
    holder.moteMat?.color.set(activeAura);
    holder.rimLight?.color.set(activeAura);
    holder.auraLight?.color.set(activeAura);

    const rig = buildSemiChibiRig3D({
      charId,
      stageIndex,
      profile,
      isPlayer: true,
      isBoss: false,
    });
    rig.root.position.set(0, 0.02, 0);
    rig.root.scale.setScalar(1.06);
    rig.shadowMesh.visible = false;
    holder.scene.add(rig.root);
    holder.rig = rig;
    stateRef.current.yaw = 0.25;
    stateRef.current.introStartAt = performance.now();
    stateRef.current.introSkipped = prefersReducedMotion();
  }, [charId, stageIndex, stageName, level, auraColor]);

  if (webglFailed) return null;

  return (
    <div
      className="relative w-full overflow-hidden rounded-2xl border border-white/12 bg-[radial-gradient(circle_at_50%_38%,rgba(30,41,59,0.72)_0%,rgba(6,9,18,0.96)_76%)] select-none"
      style={{ height }}
    >
      <div
        ref={mountRef}
        onPointerDown={(e) => {
          stateRef.current.dragActive = true;
          stateRef.current.introSkipped = true;
          stateRef.current.lastX = e.clientX;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }}
        onPointerMove={(e) => {
          if (!stateRef.current.dragActive) return;
          const dx = e.clientX - stateRef.current.lastX;
          stateRef.current.lastX = e.clientX;
          stateRef.current.yaw += dx * 0.014;
        }}
        onPointerUp={() => {
          stateRef.current.dragActive = false;
          stateRef.current.autoSpinResumeAt = performance.now() + 1800;
        }}
        onPointerCancel={() => {
          stateRef.current.dragActive = false;
          stateRef.current.autoSpinResumeAt = performance.now() + 1800;
        }}
        className="h-full w-full cursor-grab active:cursor-grabbing touch-none"
      />

      {(label || subtitle) && !compact && (
        <div className="pointer-events-none absolute top-2.5 left-3 right-24 min-w-0">
          {label && (
            <div className="truncate text-sm font-black uppercase tracking-tight text-white">
              {label}
            </div>
          )}
          {subtitle && (
            <div className="truncate text-[10.5px] font-bold text-slate-300">
              {subtitle}
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setCharging((v) => !v)}
        className={`absolute top-2.5 right-2.5 min-h-[28px] px-2.5 rounded-lg border text-[10px] font-black uppercase tracking-wider transition ${
          charging
            ? 'border-amber-300 bg-amber-500/25 text-amber-200'
            : 'border-white/20 bg-[#0A0E1A]/90 text-slate-200 hover:border-sky-400/60'
        }`}
      >
        {charging ? '⚡ Ki Activo' : 'Cargar Ki'}
      </button>

      <div className="pointer-events-none absolute bottom-2 inset-x-0 text-center text-[9.5px] font-bold uppercase tracking-widest text-slate-400/85">
        Arrastra para girar 360°
      </div>
    </div>
  );
}
