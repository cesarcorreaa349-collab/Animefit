import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { MiniPetDef } from '../data/petsCatalog';
import { getChibiVisualProfile } from '../data/roomVisualCatalog';
import { buildChibiRig3D, disposeGroup3D } from './chibiBuilder3D';
import { buildDetailedPetMesh3D, disposePetMesh3D } from './petBuilder3D';

export type ChibiSnapshotPreset = 'bust' | 'full';

interface RenderJob {
  key: string;
  render: () => string | null;
  listeners: Set<(url: string | null) => void>;
}

const SNAPSHOT_CACHE = new Map<string, string>();
const PENDING_JOBS = new Map<string, RenderJob>();
const JOB_QUEUE: RenderJob[] = [];

let studioInitAttempted = false;
let studioFailed = false;
let studioRenderer: THREE.WebGLRenderer | null = null;
let studioScene: THREE.Scene | null = null;
let studioCamera: THREE.PerspectiveCamera | null = null;
let studioRimLight: THREE.DirectionalLight | null = null;
let studioFillPoint: THREE.PointLight | null = null;
let queueRafId = 0;

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function ensureStudio(): boolean {
  if (studioFailed) return false;
  if (studioRenderer && studioScene && studioCamera) return true;
  if (studioInitAttempted) return false;
  studioInitAttempted = true;

  if (typeof document === 'undefined') {
    studioFailed = true;
    return false;
  }

  try {
    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !isSoftwareGl,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    const size = isSoftwareGl ? 192 : 256;
    renderer.setSize(size, size, false);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight('#E0F2FE', '#1E293B', 0.78);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#FFF7ED', 1.48);
    key.position.set(2.8, 4.6, 3.8);
    scene.add(key);

    const bounce = new THREE.DirectionalLight('#CBD5E1', 0.28);
    bounce.position.set(-2.5, 1.2, 3.2);
    scene.add(bounce);

    const rim = new THREE.DirectionalLight('#38BDF8', 1.35);
    rim.position.set(-2.8, 2.6, -3.2);
    scene.add(rim);

    const fillPt = new THREE.PointLight('#FACC15', 0.36, 8);
    fillPt.position.set(1.2, 0.8, 1.8);
    scene.add(fillPt);

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);

    studioRenderer = renderer;
    studioScene = scene;
    studioCamera = camera;
    studioRimLight = rim;
    studioFillPoint = fillPt;
    return true;
  } catch {
    studioFailed = true;
    return false;
  }
}

function renderChibiImmediate(
  charId: string,
  stageIndex: number,
  stageName: string,
  level: number,
  auraColor: string,
  preset: ChibiSnapshotPreset
): string | null {
  if (!ensureStudio() || !studioRenderer || !studioScene || !studioCamera) {
    return null;
  }

  const profile = getChibiVisualProfile(charId, stageName, level, auraColor);
  const rig = buildChibiRig3D({
    charId,
    stageIndex,
    profile,
    isPlayer: stageIndex > 0,
    isBoss: false,
    skipSpriteOverride: true,
  });

  // Heroic 3/4 Chibi figurine pose (normalized studio scale for clean portrait framing)
  rig.bodyPivot.scale.setScalar(profile.bulky ? 1.16 : 1.08);
  rig.bodyPivot.rotation.y = 0.34;
  rig.leftArm.rotation.set(0.32, 0, -0.18);
  rig.rightArm.rotation.set(-0.42, 0, 0.22);
  rig.leftLeg.rotation.x = 0.14;
  rig.rightLeg.rotation.x = -0.14;

  if (studioRimLight) {
    studioRimLight.color.set(profile.trimColor || profile.auraColor || '#38BDF8');
    studioRimLight.intensity = stageIndex > 0 ? 1.55 : 1.15;
  }
  if (studioFillPoint) {
    studioFillPoint.color.set(profile.auraColor || '#38BDF8');
    studioFillPoint.intensity = stageIndex > 0 ? 0.42 : 0.22;
  }

  if (preset === 'bust') {
    studioCamera.fov = 32;
    studioCamera.updateProjectionMatrix();
    studioCamera.position.set(0.2, 1.38, 3.08);
    studioCamera.lookAt(0, 1.18, 0);
  } else {
    studioCamera.fov = 34;
    studioCamera.updateProjectionMatrix();
    studioCamera.position.set(0.24, 1.38, 3.72);
    studioCamera.lookAt(0, 0.98, 0);
  }

  studioScene.add(rig.root);
  studioRenderer.render(studioScene, studioCamera);
  let dataUrl: string | null = null;
  try {
    dataUrl = studioRenderer.domElement.toDataURL('image/png');
  } catch {
    dataUrl = null;
  }
  studioScene.remove(rig.root);
  disposeGroup3D(rig.root);

  return dataUrl;
}

function renderPetImmediate(pet: MiniPetDef): string | null {
  if (!ensureStudio() || !studioRenderer || !studioScene || !studioCamera) {
    return null;
  }

  const mesh = buildDetailedPetMesh3D(pet, { includeFlair: true });
  mesh.rotation.y = 0.38;

  if (studioRimLight) {
    studioRimLight.color.set(pet.accentColor || '#38BDF8');
    studioRimLight.intensity = 1.5;
  }
  if (studioFillPoint) {
    studioFillPoint.color.set(pet.secondaryColor || pet.accentColor || '#FACC15');
    studioFillPoint.intensity = 0.38;
  }

  studioCamera.fov = 32;
  studioCamera.updateProjectionMatrix();
  studioCamera.position.set(0.18, 0.72, 1.98);
  studioCamera.lookAt(0, 0.4, 0);

  studioScene.add(mesh);
  studioRenderer.render(studioScene, studioCamera);
  let dataUrl: string | null = null;
  try {
    dataUrl = studioRenderer.domElement.toDataURL('image/png');
  } catch {
    dataUrl = null;
  }
  studioScene.remove(mesh);
  disposePetMesh3D(mesh);

  return dataUrl;
}

function flushQueue() {
  queueRafId = 0;
  // Render up to 3 figurines per animation frame to avoid any UI jank
  let count = 0;
  while (JOB_QUEUE.length > 0 && count < 3) {
    const job = JOB_QUEUE.shift()!;
    PENDING_JOBS.delete(job.key);

    let url = SNAPSHOT_CACHE.get(job.key) ?? null;
    if (!url) {
      url = job.render();
      if (url) SNAPSHOT_CACHE.set(job.key, url);
    }
    job.listeners.forEach((cb) => cb(url));
    count += 1;
  }
  if (JOB_QUEUE.length > 0 && typeof window !== 'undefined') {
    queueRafId = window.requestAnimationFrame(flushQueue);
  }
}

function enqueueSnapshot(
  key: string,
  render: () => string | null,
  onReady: (url: string | null) => void
): () => void {
  const existing = SNAPSHOT_CACHE.get(key);
  if (existing) {
    onReady(existing);
    return () => {};
  }

  let job = PENDING_JOBS.get(key);
  if (!job) {
    job = {
      key,
      render,
      listeners: new Set(),
    };
    PENDING_JOBS.set(key, job);
    JOB_QUEUE.push(job);
    if (!queueRafId && typeof window !== 'undefined') {
      queueRafId = window.requestAnimationFrame(flushQueue);
    }
  }
  job.listeners.add(onReady);

  return () => {
    job?.listeners.delete(onReady);
  };
}

export function getChibiSnapshotKey(
  charId: string,
  stageIndex: number,
  stageName: string,
  auraColor: string,
  preset: ChibiSnapshotPreset
): string {
  return `chibi:${charId}:${stageIndex}:${stageName}:${auraColor}:${preset}`;
}

export function useChibi3DSnapshot(
  enabled: boolean,
  charId: string,
  stageIndex: number,
  stageName: string,
  level: number,
  auraColor: string,
  preset: ChibiSnapshotPreset
): string | null {
  const key = getChibiSnapshotKey(charId, stageIndex, stageName, auraColor, preset);
  const [url, setUrl] = useState<string | null>(() =>
    enabled ? SNAPSHOT_CACHE.get(key) ?? null : null
  );

  useEffect(() => {
    if (!enabled) {
      setUrl(null);
      return;
    }
    const cached = SNAPSHOT_CACHE.get(key);
    if (cached) {
      setUrl(cached);
      return;
    }
    setUrl(null);
    return enqueueSnapshot(
      key,
      () =>
        renderChibiImmediate(
          charId,
          stageIndex,
          stageName,
          level,
          auraColor,
          preset
        ),
      (rendered) => {
        if (rendered) setUrl(rendered);
      }
    );
  }, [enabled, key, charId, stageIndex, stageName, level, auraColor, preset]);

  return url;
}

export function usePet3DSnapshot(
  enabled: boolean,
  pet: MiniPetDef | null | undefined
): string | null {
  const key = pet ? `pet:${pet.id}:${pet.accentColor}:${pet.secondaryColor}` : '';
  const [url, setUrl] = useState<string | null>(() =>
    enabled && key ? SNAPSHOT_CACHE.get(key) ?? null : null
  );

  useEffect(() => {
    if (!enabled || !pet) {
      setUrl(null);
      return;
    }
    const cached = SNAPSHOT_CACHE.get(key);
    if (cached) {
      setUrl(cached);
      return;
    }
    setUrl(null);
    return enqueueSnapshot(
      key,
      () => renderPetImmediate(pet),
      (rendered) => {
        if (rendered) setUrl(rendered);
      }
    );
  }, [enabled, key, pet]);

  return url;
}
