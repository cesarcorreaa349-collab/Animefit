import * as THREE from 'three';

interface PuffParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  vx: number;
  vy: number;
  vz: number;
  startScale: number;
  endScale: number;
  baseOpacity: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  startScale: number;
  spin: number;
}

export interface FighterAtmosphereInput {
  key: string;
  x: number;
  y: number;
  z: number;
  facingAngle: number;
  hpRatio: number;
  isChargingKi: boolean;
  isEnemyOrRival: boolean;
  scale?: number;
  isBoss?: boolean;
  auraColor?: string;
  stageIndex?: number;
}

const BREATH_POOL_SIZE = 26;
const WOUND_POOL_SIZE = 26;
const AURA_POOL_SIZE = 44;

/**
 * Lightweight pooled 3D VFX for:
 * - Breath/vapor puffs when exhausted (hpRatio <= 0.32) or charging Ki
 * - Wounded sparks/crimson scuffs when enemies/bosses/rivals drop below 30% HP
 * Zero per-frame allocations.
 */
export class CombatAtmosphere3D {
  private readonly group: THREE.Group;
  private readonly puffGeo: THREE.SphereGeometry;
  private readonly sparkGeo: THREE.OctahedronGeometry;
  private readonly puffs: PuffParticle[] = [];
  private readonly sparks: SparkParticle[] = [];
  private readonly auraMotes: SparkParticle[] = [];
  private readonly auraGeo: THREE.OctahedronGeometry;
  private readonly cooldowns = new Map<string, number>();
  private readonly woundCooldowns = new Map<string, number>();
  private readonly auraCooldowns = new Map<string, number>();
  private readonly tmpColor = new THREE.Color();
  private readonly tmpHsl = { h: 0, s: 0, l: 0 };
  private puffCursor = 0;
  private sparkCursor = 0;
  private auraCursor = 0;
  private activeDt = 0.016;
  private seed = 17;

  constructor(parent: THREE.Object3D) {
    this.group = new THREE.Group();
    this.group.name = 'CombatAtmosphere3D';
    parent.add(this.group);

    this.puffGeo = new THREE.SphereGeometry(0.14, 6, 5);
    this.sparkGeo = new THREE.OctahedronGeometry(0.085, 0);
    this.auraGeo = new THREE.OctahedronGeometry(0.072, 0);

    for (let i = 0; i < BREATH_POOL_SIZE; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#E0F2FE',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.puffGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.puffs.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.65,
        vx: 0,
        vy: 0,
        vz: 0,
        startScale: 0.45,
        endScale: 1.55,
        baseOpacity: 0.46,
      });
    }

    for (let i = 0; i < WOUND_POOL_SIZE; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#FB7185',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.sparks.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.42,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 5.5,
        startScale: 1,
        spin: 8,
      });
    }

    for (let i = 0; i < AURA_POOL_SIZE; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#FACC15',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(this.auraGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.auraMotes.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.58,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: -0.9,
        startScale: 0.85,
        spin: 5,
      });
    }
  }

  private rand(): number {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return (this.seed & 0xffffff) / 0x1000000;
  }

  public beginFrame(dt: number): void {
    this.activeDt = Math.max(0.001, Math.min(0.05, dt));
  }

  private spawnPuff(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    color: string,
    life: number,
    startScale: number,
    endScale: number,
    opacity: number
  ): void {
    const p = this.puffs[this.puffCursor];
    this.puffCursor = (this.puffCursor + 1) % this.puffs.length;
    p.active = true;
    p.age = 0;
    p.life = life;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.startScale = startScale;
    p.endScale = endScale;
    p.baseOpacity = opacity;
    p.mat.color.set(color);
    p.mat.opacity = opacity;
    p.mesh.position.set(x, y, z);
    p.mesh.scale.setScalar(startScale);
    p.mesh.visible = true;
  }

  private spawnWoundSpark(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    color: string,
    scale: number
  ): void {
    const s = this.sparks[this.sparkCursor];
    this.sparkCursor = (this.sparkCursor + 1) % this.sparks.length;
    s.active = true;
    s.age = 0;
    s.life = 0.34 + this.rand() * 0.24;
    s.vx = vx;
    s.vy = vy;
    s.vz = vz;
    s.gravity = 4.6 + this.rand() * 2.2;
    s.startScale = scale;
    s.spin = (this.rand() > 0.5 ? 1 : -1) * (7 + this.rand() * 9);
    s.mat.color.set(color);
    s.mat.opacity = 0.92;
    s.mesh.position.set(x, y, z);
    s.mesh.scale.setScalar(scale);
    s.mesh.visible = true;
  }

  private spawnAuraMote(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex: string,
    life: number,
    startScale: number,
    gravity: number,
    spin: number
  ): void {
    const m = this.auraMotes[this.auraCursor];
    this.auraCursor = (this.auraCursor + 1) % this.auraMotes.length;
    m.active = true;
    m.age = 0;
    m.life = life;
    m.vx = vx;
    m.vy = vy;
    m.vz = vz;
    m.gravity = gravity;
    m.startScale = startScale;
    m.spin = spin;
    m.mat.color.set(colorHex);
    m.mat.opacity = 0.85;
    m.mesh.position.set(x, y, z);
    m.mesh.scale.set(startScale * 0.72, startScale * 1.45, startScale * 0.72);
    m.mesh.visible = true;
  }

  public emitFighterEffects(input: FighterAtmosphereInput): void {
    const sc = input.scale ?? 1;
    const isExhausted = input.hpRatio > 0 && input.hpRatio <= 0.32;
    const isWounded = input.hpRatio > 0 && input.hpRatio <= 0.30;

    // 1. Breath / vapor puffs from mouth when low HP or charging Ki
    if (isExhausted || input.isChargingKi) {
      const prevCd = this.cooldowns.get(input.key) ?? 0;
      const nextCd = prevCd - this.activeDt;
      if (nextCd <= 0) {
        const dirX = Math.cos(input.facingAngle);
        const dirZ = Math.sin(input.facingAngle);
        const mouthY = input.y + (input.isBoss ? 2.05 : 1.52) * sc;
        const mouthX = input.x + dirX * 0.34 * sc;
        const mouthZ = input.z + dirZ * 0.34 * sc;
        const spread = (this.rand() - 0.5) * 0.55;
        const speed = input.isChargingKi ? 1.45 : 0.85;
        this.spawnPuff(
          mouthX,
          mouthY,
          mouthZ,
          dirX * speed + spread * 0.5,
          0.95 + this.rand() * 0.45,
          dirZ * speed + spread * 0.5,
          input.isChargingKi ? '#BAE6FD' : '#F1F5F9',
          input.isChargingKi ? 0.52 : 0.72,
          (input.isChargingKi ? 0.42 : 0.38) * sc,
          (input.isChargingKi ? 1.6 : 1.35) * sc,
          input.isChargingKi ? 0.48 : 0.38
        );
        this.cooldowns.set(
          input.key,
          input.isChargingKi ? 0.14 + this.rand() * 0.08 : 0.36 + this.rand() * 0.22
        );
      } else {
        this.cooldowns.set(input.key, nextCd);
      }
    } else if (this.cooldowns.has(input.key)) {
      this.cooldowns.delete(input.key);
    }

    // 2. Wounded sparks & scuff droplets for enemies, bosses, and PvP rivals below 30% HP
    if (input.isEnemyOrRival && isWounded) {
      const prevW = this.woundCooldowns.get(input.key) ?? 0;
      const nextW = prevW - this.activeDt;
      if (nextW <= 0) {
        const ang = this.rand() * Math.PI * 2;
        const r = (0.28 + this.rand() * 0.24) * sc;
        const sy = input.y + (0.75 + this.rand() * 0.9) * sc;
        const sx = input.x + Math.cos(ang) * r;
        const sz = input.z + Math.sin(ang) * r;
        const isCrimson = this.rand() > 0.42;
        this.spawnWoundSpark(
          sx,
          sy,
          sz,
          Math.cos(ang) * (1.2 + this.rand() * 1.1),
          1.7 + this.rand() * 1.2,
          Math.sin(ang) * (1.2 + this.rand() * 1.1),
          isCrimson ? '#FB7185' : '#FDE047',
          (input.isBoss ? 1.18 : 0.85) * sc
        );
        const urgency = input.hpRatio <= 0.16 ? 0.16 : 0.28;
        this.woundCooldowns.set(input.key, urgency + this.rand() * 0.16);
      } else {
        this.woundCooldowns.set(input.key, nextW);
      }
    } else if (this.woundCooldowns.has(input.key)) {
      this.woundCooldowns.delete(input.key);
    }

    // 3. Transformation-specific ambient aura particles (gold flames, god cyan motes, UI silver wisps, crimson embers, void shards)
    const stageIdx = input.stageIndex ?? 0;
    const shouldEmitAura =
      Boolean(input.auraColor) &&
      (stageIdx >= 1 || input.isChargingKi || Boolean(input.isBoss) || !input.isEnemyOrRival);
    if (shouldEmitAura && input.auraColor) {
      const prevA = this.auraCooldowns.get(input.key) ?? 0;
      const nextA = prevA - this.activeDt;
      if (nextA <= 0) {
        this.tmpColor.set(input.auraColor);
        this.tmpColor.getHSL(this.tmpHsl);
        const hue = this.tmpHsl.h;
        const sat = this.tmpHsl.s;
        const isSilverUi = sat < 0.22;
        const isGold = !isSilverUi && hue >= 0.08 && hue < 0.17;
        const isCrimson = !isSilverUi && (hue < 0.06 || hue >= 0.92);
        const isBlueGod = !isSilverUi && hue >= 0.49 && hue < 0.68;
        const isVoid = !isSilverUi && hue >= 0.68 && hue < 0.92;

        const ang = this.rand() * Math.PI * 2;
        const radius = (0.34 + this.rand() * 0.46) * sc;
        const ax = input.x + Math.cos(ang) * radius;
        const az = input.z + Math.sin(ang) * radius;
        const ay = input.y + (0.08 + this.rand() * (input.isChargingKi ? 1.15 : 0.68)) * sc;
        const swirl = (this.rand() > 0.5 ? 1 : -1) * (isSilverUi ? 0.55 : isVoid ? 0.9 : 0.35);
        const rise = input.isChargingKi
          ? 2.8 + this.rand() * 1.4
          : isGold || isCrimson
            ? 1.9 + this.rand() * 1.1
            : isSilverUi
              ? 0.95 + this.rand() * 0.55
              : 1.4 + this.rand() * 0.8;
        const driftX = -Math.sin(ang) * swirl + (this.rand() - 0.5) * 0.25;
        const driftZ = Math.cos(ang) * swirl + (this.rand() - 0.5) * 0.25;
        const moteColor =
          isBlueGod && this.rand() > 0.55
            ? '#E0F2FE'
            : isGold && this.rand() > 0.6
              ? '#FEF08A'
              : isCrimson && this.rand() > 0.62
                ? '#FDE047'
                : input.auraColor;
        const gravity = isGold || isCrimson ? -1.4 : isSilverUi ? -0.35 : isVoid ? -0.75 : -1.0;
        const moteScale = (input.isBoss ? 1.18 : 0.72 + Math.min(0.45, stageIdx * 0.14)) * sc * (input.isChargingKi ? 1.25 : 0.88);
        this.spawnAuraMote(
          ax,
          ay,
          az,
          driftX,
          rise,
          driftZ,
          moteColor,
          isSilverUi ? 0.82 + this.rand() * 0.35 : 0.44 + this.rand() * 0.28,
          moteScale,
          gravity,
          (this.rand() > 0.5 ? 1 : -1) * (isBlueGod ? 10 : isVoid ? 8 : 5)
        );
        const baseInterval = input.isChargingKi
          ? 0.06
          : input.isBoss
            ? 0.14
            : stageIdx >= 2
              ? 0.15
              : stageIdx === 1
                ? 0.22
                : 0.36;
        this.auraCooldowns.set(input.key, baseInterval + this.rand() * 0.08);
      } else {
        this.auraCooldowns.set(input.key, nextA);
      }
    } else if (this.auraCooldowns.has(input.key)) {
      this.auraCooldowns.delete(input.key);
    }
  }

  public endFrame(): void {
    const dt = this.activeDt;

    for (let i = 0; i < this.puffs.length; i += 1) {
      const p = this.puffs[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.age / p.life;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const sc = p.startScale + (p.endScale - p.startScale) * t;
      p.mesh.scale.setScalar(sc);
      p.mat.opacity = p.baseOpacity * (1 - t) * Math.min(1, t * 5);
    }

    for (let i = 0; i < this.sparks.length; i += 1) {
      const s = this.sparks[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      const t = s.age / s.life;
      s.vy -= s.gravity * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.mesh.rotation.x += s.spin * dt;
      s.mesh.rotation.y += s.spin * 0.7 * dt;
      s.mesh.scale.setScalar(Math.max(0.05, s.startScale * (1 - t * 0.75)));
      s.mat.opacity = (1 - t) * 0.92;
    }

    for (let i = 0; i < this.auraMotes.length; i += 1) {
      const m = this.auraMotes[i];
      if (!m.active) continue;
      m.age += dt;
      if (m.age >= m.life) {
        m.active = false;
        m.mesh.visible = false;
        continue;
      }
      const t = m.age / m.life;
      m.vy -= m.gravity * dt;
      m.mesh.position.x += m.vx * dt;
      m.mesh.position.y += m.vy * dt;
      m.mesh.position.z += m.vz * dt;
      m.mesh.rotation.y += m.spin * dt;
      const pulse = Math.max(0.06, m.startScale * (1 - t * 0.8));
      m.mesh.scale.set(pulse * 0.72, pulse * (1.35 + (1 - t) * 0.65), pulse * 0.72);
      m.mat.opacity = Math.sin(t * Math.PI) * 0.82;
    }
  }

  public reset(): void {
    this.cooldowns.clear();
    this.woundCooldowns.clear();
    this.auraCooldowns.clear();
    for (let i = 0; i < this.puffs.length; i += 1) {
      this.puffs[i].active = false;
      this.puffs[i].mesh.visible = false;
    }
    for (let i = 0; i < this.sparks.length; i += 1) {
      this.sparks[i].active = false;
      this.sparks[i].mesh.visible = false;
    }
    for (let i = 0; i < this.auraMotes.length; i += 1) {
      this.auraMotes[i].active = false;
      this.auraMotes[i].mesh.visible = false;
    }
  }

  public dispose(): void {
    this.reset();
    for (let i = 0; i < this.puffs.length; i += 1) {
      this.puffs[i].mat.dispose();
    }
    for (let i = 0; i < this.sparks.length; i += 1) {
      this.sparks[i].mat.dispose();
    }
    for (let i = 0; i < this.auraMotes.length; i += 1) {
      this.auraMotes[i].mat.dispose();
    }
    this.puffGeo.dispose();
    this.sparkGeo.dispose();
    this.auraGeo.dispose();
    this.group.parent?.remove(this.group);
  }
}
