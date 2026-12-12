import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { MiniPetDef } from '../data/petsCatalog';
import { getChibiVisualProfile } from '../data/roomVisualCatalog';
import {
  applyRigExpression3D,
  buildChibiRig3D,
  disposeGroup3D,
} from './chibiBuilder3D';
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
    const size = isSoftwareGl ? 288 : 384;
    renderer.setSize(size, size, false);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight('#E0F2FE', '#6E5D4F', 0.48);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#FFF7ED', 1.16);
    key.position.set(2.4, 3.6, 4.0);
    scene.add(key);

    const bounce = new THREE.DirectionalLight('#FFF7ED', 0.44);
    bounce.position.set(-2.0, 0.8, 3.8);
    scene.add(bounce);

    const rim = new THREE.DirectionalLight('#38BDF8', 0.96);
    rim.position.set(-2.8, 2.6, -3.2);
    scene.add(rim);

    const fillPt = new THREE.PointLight('#FACC15', 0.18, 8);
    fillPt.position.set(1.2, 0.8, 1.8);
    scene.add(fillPt);

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);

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

  // Compact 3D Chibi 3/4 figurine pose (consistent build proportions across portraits & arena)
  rig.bodyPivot.scale.setScalar(rig.baseScale);
  rig.bodyPivot.rotation.y = preset === 'bust' ? 0.12 : 0.22;
  rig.torsoGroup.rotation.y = preset === 'bust' ? -0.04 : -0.1;
  rig.headGroup.rotation.x = preset === 'bust' ? 0.01 : -0.02;
  rig.headGroup.rotation.y = preset === 'bust' ? -0.02 : 0.06;
  rig.leftArm.rotation.set(preset === 'bust' ? -0.18 : -0.52, preset === 'bust' ? 0.12 : 0.25, preset === 'bust' ? -0.18 : -0.2);
  rig.rightArm.rotation.set(preset === 'bust' ? -0.24 : -0.82, preset === 'bust' ? -0.12 : -0.2, 0.2);
  rig.leftLeg.rotation.set(-0.14, 0, -0.05);
  rig.rightLeg.rotation.set(0.18, 0, 0.05);

  const portraitExpr =
    profile.combatExpression === 'fierce' ||
    profile.combatExpression === 'menacing' ||
    (stageIndex > 0 && profile.eyeShape === 'fierce')
      ? 'fierce'
      : 'default';
  applyRigExpression3D(rig, portraitExpr, 0.35);

  if (studioRimLight) {
    studioRimLight.color.set(profile.trimColor || profile.auraColor || '#38BDF8');
    studioRimLight.intensity = stageIndex > 0 ? 1.24 : 0.94;
  }
  if (studioFillPoint) {
    studioFillPoint.color.set(profile.auraColor || '#38BDF8');
    studioFillPoint.intensity = stageIndex > 0 ? 0.22 : 0.12;
  }

  rig.root.updateMatrixWorld(true);
  const headWorldPos = new THREE.Vector3();
  rig.headGroup.getWorldPosition(headWorldPos);

  if (preset === 'bust') {
    const isTallHair =
      profile.hairStyle === 'spiky_saiyan' ||
      profile.hairStyle === 'ssj2_spiky' ||
      profile.hairStyle === 'spiky_ssj' ||
      profile.hairStyle === 'vegeta_flame' ||
      profile.hairStyle === 'gohan_beast_hair' ||
      profile.hairStyle === 'madara_mane' ||
      profile.hairStyle === 'tall_gon' ||
      profile.hairStyle === 'broly_wild' ||
      profile.hairStyle === 'cloud_nika' ||
      profile.hairStyle === 'rengoku_flame' ||
      profile.hairStyle === 'gojo_tall';
    studioCamera.fov = 30;
    studioCamera.updateProjectionMatrix();
    studioCamera.position.set(
      0.14,
      headWorldPos.y + (isTallHair ? 0.08 : 0.01),
      isTallHair ? 2.78 : 2.24
    );
    studioCamera.lookAt(0, headWorldPos.y + (isTallHair ? 0.05 : -0.02), 0);
  } else {
    const scaleFactor = rig.baseScale / 1.04;
    studioCamera.fov = 35;
    studioCamera.updateProjectionMatrix();
    studioCamera.position.set(0.28 * scaleFactor, 1.18 * scaleFactor, 3.92 * scaleFactor);
    studioCamera.lookAt(0, 0.98 * scaleFactor, 0);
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

  studioCamera.fov = 33;
  studioCamera.updateProjectionMatrix();
  studioCamera.position.set(0.2, 0.78, 2.24);
  studioCamera.lookAt(0, 0.44, 0);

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
  return `chibi18:${charId}:${stageIndex}:${stageName}:${auraColor}:${preset}`;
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
  const key = pet ? `pet3:${pet.id}:${pet.accentColor}:${pet.secondaryColor}` : '';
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
