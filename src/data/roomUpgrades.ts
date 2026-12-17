import type { RunAttackSlot } from './movesets';
import { rollRoomTowerTechniques } from './roomTowerTechniques';

export type RunUpgradeCategory =
  | 'ataque'
  | 'critico'
  | 'movilidad'
  | 'defensa'
  | 'supervivencia'
  | 'elemental'
  | 'mascota';

export type RunUpgradeRarity =
  | 'común'
  | 'raro'
  | 'épico'
  | 'legendario'
  | 'mítico';

export const UPGRADE_CATEGORY_LABELS: Record<RunUpgradeCategory, string> = {
  ataque: 'Ataque',
  critico: 'Crítico',
  movilidad: 'Movilidad',
  defensa: 'Defensa',
  supervivencia: 'Resistencia',
  elemental: 'Elemental',
  mascota: 'Mascota y Táctica',
};

export const UPGRADE_RARITY_LABELS: Record<RunUpgradeRarity, string> = {
  común: 'Común',
  raro: 'Raro',
  épico: 'Épico',
  legendario: 'Legendario',
  mítico: 'Mítico',
};

export interface PlayerRunUpgradeStats {
  hp: number;
  maxHp: number;
  baseDmg: number;
  damageMult: number;
  moveSpeed: number;
  attackRate: number;
  multiShot: number;
  sideShot: number;
  rearShot: number;
  pierce: number;
  bounce: number;
  projSpeedMult: number;
  critChance: number;
  critMult: number;
  ambushCrit: boolean;
  dashCritReady: boolean;
  dashCritEnabled: boolean;
  dashCooldownMult: number;
  dashDistanceMult: number;
  dashSlashDmg: number;
  damageReduction: number;
  dodgeChance: number;
  thornsPct: number;
  emergencyBarrierReady: boolean;
  emergencyBarrierEnabled: boolean;
  shieldCharges: number;
  shieldPerRoomCap: number;
  vampiricHeal: number;
  portalHealPct: number;
  lavaResist: number;
  waterMastery: boolean;
  respiteBonusPct: number;
  burnLevel: number;
  chillLevel: number;
  chainLightningLevel: number;
  poisonLevel: number;
  killBlastLevel: number;
  knockbackBonus: number;
  petPowerBonus: number;
  petCooldownMult: number;
  petDashSync: boolean;
  auraPulseLevel: number;
  roomOpeningBoost: number;
  bossSlayerBonus: number;
  upgradeCounts: Record<string, number>;
}

export interface RunUpgradeDef {
  id: string;
  icon: string;
  title: string;
  desc: string;
  category: RunUpgradeCategory;
  rarity: RunUpgradeRarity;
  accent: string;
  maxStacks: number;
  canPick?: (p: PlayerRunUpgradeStats) => boolean;
  apply: (p: PlayerRunUpgradeStats) => void;
}

export const RUN_CAPS = {
  maxDamageMult: 1.85,
  maxAttackRate: 1.65,
  maxMultiShot: 2,
  maxSideShot: 1,
  maxRearShot: 1,
  maxTotalProjectilesPerBurst: 3,
  maxPierce: 1,
  maxBounce: 1,
  maxProjSpeedMult: 1.32,
  maxCritChance: 0.36,
  maxCritMult: 1.98,
  maxMoveSpeed: 150,
  minDashCooldownMult: 0.58,
  maxDashDistanceMult: 1.36,
  maxDamageReduction: 0.28,
  maxDodgeChance: 0.2,
  maxShieldPerRoomCap: 1,
  maxVampiricHeal: 6,
  maxPortalHealPct: 0.12,
  maxLavaResist: 0.72,
  maxPetPowerBonus: 0.75,
  minPetCooldownMult: 0.68,
} as const;

export function getTotalBurstProjectiles(p: PlayerRunUpgradeStats): number {
  return p.multiShot + (p.sideShot > 0 ? 2 : 0) + (p.rearShot > 0 ? 1 : 0);
}

function addDamageMult(p: PlayerRunUpgradeStats, pct: number) {
  // Moderate diminishing returns above 1.52x so damage scales satisfyingly without breaking balance
  const headroom = Math.max(0.08, RUN_CAPS.maxDamageMult - p.damageMult);
  const effective = p.damageMult > 1.52 ? pct * 0.6 : pct;
  p.damageMult = Math.min(
    RUN_CAPS.maxDamageMult,
    Number((p.damageMult + Math.min(headroom, p.damageMult * effective)).toFixed(3))
  );
}

function addAttackRate(p: PlayerRunUpgradeStats, pct: number) {
  const effective = p.attackRate > 1.78 ? pct * 0.6 : pct;
  p.attackRate = Math.min(
    RUN_CAPS.maxAttackRate,
    Number((p.attackRate * (1 + effective)).toFixed(2))
  );
}

function addCritChance(p: PlayerRunUpgradeStats, delta: number) {
  p.critChance = Math.min(
    RUN_CAPS.maxCritChance,
    Number((p.critChance + delta).toFixed(2))
  );
}

function addMoveSpeed(p: PlayerRunUpgradeStats, pct: number) {
  p.moveSpeed = Math.min(RUN_CAPS.maxMoveSpeed, Math.round(p.moveSpeed * (1 + pct)));
}

function healPlayerPct(p: PlayerRunUpgradeStats, pct: number) {
  const amt = Math.max(6, Math.round(p.maxHp * pct));
  p.hp = Math.min(p.maxHp, p.hp + amt);
}

export const RUN_UPGRADES_CATALOG: RunUpgradeDef[] = [
  // ================= ATAQUE Y PROYECTILES (10) =================
  {
    id: 'upg_atk_multishot',
    icon: '⚡',
    title: 'Disparo Doble Controlado',
    desc: '+1 proyectil frontal en abanico (máx. 2; -9% daño por proyectil).',
    category: 'ataque',
    rarity: 'épico',
    accent: '#F43F5E',
    maxStacks: 1,
    canPick: (p) =>
      p.multiShot < RUN_CAPS.maxMultiShot &&
      getTotalBurstProjectiles(p) < RUN_CAPS.maxTotalProjectilesPerBurst,
    apply: (p) => {
      p.multiShot = Math.min(RUN_CAPS.maxMultiShot, p.multiShot + 1);
      p.damageMult = Math.max(0.84, Number((p.damageMult * 0.91).toFixed(3)));
    },
  },
  {
    id: 'upg_atk_sideshot',
    icon: '📐',
    title: 'Flanqueo Lateral',
    desc: 'Dispara 2 proyectiles laterales extra (55% daño; tope 3 por ráfaga).',
    category: 'ataque',
    rarity: 'épico',
    accent: '#22D3EE',
    maxStacks: 1,
    canPick: (p) =>
      p.sideShot < RUN_CAPS.maxSideShot &&
      getTotalBurstProjectiles(p) < RUN_CAPS.maxTotalProjectilesPerBurst,
    apply: (p) => {
      p.sideShot = 1;
    },
  },
  {
    id: 'upg_atk_rearshot',
    icon: '↩️',
    title: 'Disparo de Retaguardia',
    desc: 'Lanza 1 proyectil hacia atrás al disparar (72% daño; máx. 3 por ráfaga).',
    category: 'ataque',
    rarity: 'raro',
    accent: '#FB7185',
    maxStacks: 1,
    canPick: (p) =>
      p.rearShot < RUN_CAPS.maxRearShot &&
      getTotalBurstProjectiles(p) < RUN_CAPS.maxTotalProjectilesPerBurst,
    apply: (p) => {
      p.rearShot = 1;
    },
  },
  {
    id: 'upg_atk_power_1',
    icon: '💥',
    title: 'Ki Concentrado',
    desc: '+10% daño de técnica acumulado.',
    category: 'ataque',
    rarity: 'común',
    accent: '#EF4444',
    maxStacks: 3,
    canPick: (p) => p.damageMult < RUN_CAPS.maxDamageMult - 0.03,
    apply: (p) => addDamageMult(p, 0.1),
  },
  {
    id: 'upg_atk_power_2',
    icon: '🔥',
    title: 'Impacto Pesado',
    desc: '+15% daño de técnica, -5% cadencia de tiro.',
    category: 'ataque',
    rarity: 'raro',
    accent: '#F97316',
    maxStacks: 2,
    canPick: (p) => p.damageMult < RUN_CAPS.maxDamageMult - 0.04,
    apply: (p) => {
      addDamageMult(p, 0.15);
      p.attackRate = Math.max(1.08, Number((p.attackRate * 0.95).toFixed(2)));
    },
  },
  {
    id: 'upg_atk_haste_1',
    icon: '💨',
    title: 'Cadencia Ninja',
    desc: '+9% velocidad de ataque al detenerte.',
    category: 'ataque',
    rarity: 'común',
    accent: '#F59E0B',
    maxStacks: 3,
    canPick: (p) => p.attackRate < RUN_CAPS.maxAttackRate - 0.04,
    apply: (p) => addAttackRate(p, 0.09),
  },
  {
    id: 'upg_atk_haste_2',
    icon: '⚙️',
    title: 'Pulso Acelerado',
    desc: '+12% velocidad de ataque y +10% velocidad de proyectil.',
    category: 'ataque',
    rarity: 'raro',
    accent: '#FBBF24',
    maxStacks: 2,
    canPick: (p) => p.attackRate < RUN_CAPS.maxAttackRate - 0.04,
    apply: (p) => {
      addAttackRate(p, 0.12);
      p.projSpeedMult = Math.min(
        RUN_CAPS.maxProjSpeedMult,
        Number((p.projSpeedMult + 0.1).toFixed(2))
      );
    },
  },
  {
    id: 'upg_atk_pierce',
    icon: '🗡️',
    title: 'Hoja Perforante',
    desc: 'Tus proyectiles atraviesan +1 enemigo (75% daño tras atravesar).',
    category: 'ataque',
    rarity: 'épico',
    accent: '#A855F7',
    maxStacks: 1,
    canPick: (p) => p.pierce < RUN_CAPS.maxPierce,
    apply: (p) => {
      p.pierce = Math.min(RUN_CAPS.maxPierce, p.pierce + 1);
    },
  },
  {
    id: 'upg_atk_bounce',
    icon: '🌀',
    title: 'Rebote de Muro',
    desc: 'Tus proyectiles frontales rebotan 1 vez en muros.',
    category: 'ataque',
    rarity: 'raro',
    accent: '#2DD4BF',
    maxStacks: 1,
    canPick: (p) => p.bounce < RUN_CAPS.maxBounce,
    apply: (p) => {
      p.bounce = 1;
    },
  },
  {
    id: 'upg_atk_boss_slayer',
    icon: '👑',
    title: 'Cazador de Jefes',
    desc: '+15% daño adicional contra Jefes de cada 10 salas (máx. +30%).',
    category: 'ataque',
    rarity: 'legendario',
    accent: '#FACC15',
    maxStacks: 2,
    apply: (p) => {
      p.bossSlayerBonus = Math.min(0.3, Number((p.bossSlayerBonus + 0.15).toFixed(2)));
    },
  },

  // ================= CRÍTICOS TÁCTICOS (6) =================
  {
    id: 'upg_crit_eye',
    icon: '🎯',
    title: 'Ojo de Halcón',
    desc: '+7% probabilidad crítica (tope 42%).',
    category: 'critico',
    rarity: 'común',
    accent: '#FACC15',
    maxStacks: 3,
    canPick: (p) => p.critChance < RUN_CAPS.maxCritChance,
    apply: (p) => addCritChance(p, 0.07),
  },
  {
    id: 'upg_crit_lethal',
    icon: '💎',
    title: 'Filo Letal',
    desc: '+20% multiplicador de daño crítico (tope ×2.15).',
    category: 'critico',
    rarity: 'raro',
    accent: '#FDE047',
    maxStacks: 2,
    canPick: (p) => p.critMult < RUN_CAPS.maxCritMult,
    apply: (p) => {
      p.critMult = Math.min(
        RUN_CAPS.maxCritMult,
        Number((p.critMult + 0.2).toFixed(2))
      );
    },
  },
  {
    id: 'upg_crit_ambush',
    icon: '🦅',
    title: 'Emboscada Letal',
    desc: 'Crítico garantizado contra enemigos con más del 80% de HP.',
    category: 'critico',
    rarity: 'épico',
    accent: '#FB923C',
    maxStacks: 1,
    canPick: (p) => !p.ambushCrit,
    apply: (p) => {
      p.ambushCrit = true;
    },
  },
  {
    id: 'upg_crit_dash',
    icon: '⚡',
    title: 'Contraataque Tras Dash',
    desc: 'Tu primer disparo después de hacer Dash es crítico garantizado.',
    category: 'critico',
    rarity: 'épico',
    accent: '#F43F5E',
    maxStacks: 1,
    canPick: (p) => !p.dashCritEnabled,
    apply: (p) => {
      p.dashCritEnabled = true;
      p.dashCritReady = true;
    },
  },
  {
    id: 'upg_crit_balance',
    icon: '⚖️',
    title: 'Precisión Marcial',
    desc: '+5% crítico y +7% daño de técnica.',
    category: 'critico',
    rarity: 'común',
    accent: '#F59E0B',
    maxStacks: 3,
    apply: (p) => {
      addCritChance(p, 0.05);
      addDamageMult(p, 0.07);
    },
  },
  {
    id: 'upg_crit_overdrive',
    icon: '🌟',
    title: 'Instinto Maestro',
    desc: '+9% crítico y +16% daño crítico.',
    category: 'critico',
    rarity: 'legendario',
    accent: '#EAB308',
    maxStacks: 1,
    apply: (p) => {
      addCritChance(p, 0.09);
      p.critMult = Math.min(
        RUN_CAPS.maxCritMult,
        Number((p.critMult + 0.16).toFixed(2))
      );
    },
  },

  // ================= MOVILIDAD Y DASH (7) =================
  {
    id: 'upg_mob_swift',
    icon: '👟',
    title: 'Zancada Ligera',
    desc: '+10% velocidad de movimiento para esquivar mejor.',
    category: 'movilidad',
    rarity: 'común',
    accent: '#2DD4BF',
    maxStacks: 3,
    canPick: (p) => p.moveSpeed < RUN_CAPS.maxMoveSpeed,
    apply: (p) => addMoveSpeed(p, 0.1),
  },
  {
    id: 'upg_mob_shunpo',
    icon: '💨',
    title: 'Paso Flash (Shunpo)',
    desc: '-18% tiempo de recarga del Dash.',
    category: 'movilidad',
    rarity: 'raro',
    accent: '#F43F5E',
    maxStacks: 2,
    canPick: (p) => p.dashCooldownMult > RUN_CAPS.minDashCooldownMult,
    apply: (p) => {
      p.dashCooldownMult = Math.max(
        RUN_CAPS.minDashCooldownMult,
        Number((p.dashCooldownMult * 0.82).toFixed(2))
      );
    },
  },
  {
    id: 'upg_mob_dash_reach',
    icon: '🌪️',
    title: 'Impulso Aéreo',
    desc: '+18% distancia de Dash y +6% velocidad de movimiento.',
    category: 'movilidad',
    rarity: 'raro',
    accent: '#22D3EE',
    maxStacks: 2,
    canPick: (p) => p.dashDistanceMult < RUN_CAPS.maxDashDistanceMult,
    apply: (p) => {
      p.dashDistanceMult = Math.min(
        RUN_CAPS.maxDashDistanceMult,
        Number((p.dashDistanceMult + 0.18).toFixed(2))
      );
      addMoveSpeed(p, 0.06);
    },
  },
  {
    id: 'upg_mob_dash_slash',
    icon: '⚔️',
    title: 'Dash Cortante',
    desc: 'Al usar Dash cortas a enemigos cercanos infligiendo daño.',
    category: 'movilidad',
    rarity: 'épico',
    accent: '#F43F5E',
    maxStacks: 2,
    apply: (p) => {
      p.dashSlashDmg = Math.min(64, p.dashSlashDmg + 28);
    },
  },
  {
    id: 'upg_mob_wind_step',
    icon: '🍃',
    title: 'Brisa Táctica',
    desc: '+7% velocidad y +7% velocidad de ataque.',
    category: 'movilidad',
    rarity: 'raro',
    accent: '#4ADE80',
    maxStacks: 2,
    apply: (p) => {
      addMoveSpeed(p, 0.07);
      addAttackRate(p, 0.07);
    },
  },
  {
    id: 'upg_mob_proj_swift',
    icon: '🏹',
    title: 'Trayectoria Veloz',
    desc: '+18% velocidad de tus proyectiles para acertar a enemigos móviles.',
    category: 'movilidad',
    rarity: 'común',
    accent: '#FB7185',
    maxStacks: 2,
    canPick: (p) => p.projSpeedMult < RUN_CAPS.maxProjSpeedMult,
    apply: (p) => {
      p.projSpeedMult = Math.min(
        RUN_CAPS.maxProjSpeedMult,
        Number((p.projSpeedMult + 0.18).toFixed(2))
      );
    },
  },
  {
    id: 'upg_mob_godspeed',
    icon: '⚡',
    title: 'Velocidad Kanmuru',
    desc: '+12% velocidad, -12% cooldown de Dash y +6% evasión.',
    category: 'movilidad',
    rarity: 'legendario',
    accent: '#F43F5E',
    maxStacks: 1,
    apply: (p) => {
      addMoveSpeed(p, 0.12);
      p.dashCooldownMult = Math.max(
        RUN_CAPS.minDashCooldownMult,
        Number((p.dashCooldownMult * 0.88).toFixed(2))
      );
      p.dodgeChance = Math.min(
        RUN_CAPS.maxDodgeChance,
        Number((p.dodgeChance + 0.06).toFixed(2))
      );
    },
  },

  // ================= DEFENSA Y ESCUDOS (8) =================
  {
    id: 'upg_def_vitality',
    icon: '❤️',
    title: 'Coraza de Acero',
    desc: '+17% HP máximo y recupera esa vida al instante.',
    category: 'defensa',
    rarity: 'común',
    accent: '#22C55E',
    maxStacks: 3,
    apply: (p) => {
      const bonus = Math.round(p.maxHp * 0.17);
      p.maxHp += bonus;
      p.hp = Math.min(p.maxHp, p.hp + bonus);
    },
  },
  {
    id: 'upg_def_armor',
    icon: '🛡️',
    title: 'Armadura Espiritual',
    desc: 'Reduce un +9% todo el daño recibido (tope 32%).',
    category: 'defensa',
    rarity: 'raro',
    accent: '#FB7185',
    maxStacks: 3,
    canPick: (p) => p.damageReduction < RUN_CAPS.maxDamageReduction,
    apply: (p) => {
      p.damageReduction = Math.min(
        RUN_CAPS.maxDamageReduction,
        Number((p.damageReduction + 0.09).toFixed(2))
      );
    },
  },
  {
    id: 'upg_def_shield_orb',
    icon: '🔷',
    title: 'Barrera de Ki',
    desc: 'Otorga +1 escudo ahora y regenera hasta 1 escudo por sala.',
    category: 'defensa',
    rarity: 'épico',
    accent: '#F43F5E',
    maxStacks: 2,
    canPick: (p) => p.shieldPerRoomCap < RUN_CAPS.maxShieldPerRoomCap,
    apply: (p) => {
      p.shieldPerRoomCap = Math.min(
        RUN_CAPS.maxShieldPerRoomCap,
        p.shieldPerRoomCap + 1
      );
      p.shieldCharges = Math.min(RUN_CAPS.maxShieldPerRoomCap + 1, p.shieldCharges + 1);
    },
  },
  {
    id: 'upg_def_dodge',
    icon: '🌫️',
    title: 'Reflejo Evasivo',
    desc: '+7% probabilidad de esquivar impactos enemigos (tope 20%).',
    category: 'defensa',
    rarity: 'raro',
    accent: '#94A3B8',
    maxStacks: 3,
    canPick: (p) => p.dodgeChance < RUN_CAPS.maxDodgeChance,
    apply: (p) => {
      p.dodgeChance = Math.min(
        RUN_CAPS.maxDodgeChance,
        Number((p.dodgeChance + 0.07).toFixed(2))
      );
    },
  },
  {
    id: 'upg_def_thorns',
    icon: '🌵',
    title: 'Contraataque de Chakra',
    desc: 'Al recibir daño devuelves un pulso de energía a enemigos cercanos.',
    category: 'defensa',
    rarity: 'raro',
    accent: '#EC4899',
    maxStacks: 2,
    apply: (p) => {
      p.thornsPct = Math.min(1.3, Number((p.thornsPct + 0.65).toFixed(2)));
    },
  },
  {
    id: 'upg_def_emergency',
    icon: '🆘',
    title: 'Barrera de Emergencia',
    desc: 'Una vez por sala, al bajar del 28% HP activa +1 escudo e invulnerabilidad breve.',
    category: 'defensa',
    rarity: 'épico',
    accent: '#F59E0B',
    maxStacks: 1,
    canPick: (p) => !p.emergencyBarrierEnabled,
    apply: (p) => {
      p.emergencyBarrierEnabled = true;
      p.emergencyBarrierReady = true;
    },
  },
  {
    id: 'upg_def_bastion',
    icon: '🏰',
    title: 'Bastión Firme',
    desc: '+16% HP máximo y +5% reducción de daño.',
    category: 'defensa',
    rarity: 'épico',
    accent: '#10B981',
    maxStacks: 2,
    apply: (p) => {
      const bonus = Math.round(p.maxHp * 0.16);
      p.maxHp += bonus;
      p.hp = Math.min(p.maxHp, p.hp + bonus);
      p.damageReduction = Math.min(
        RUN_CAPS.maxDamageReduction,
        Number((p.damageReduction + 0.05).toFixed(2))
      );
    },
  },
  {
    id: 'upg_def_aegis',
    icon: '🔱',
    title: 'Égida Templada',
    desc: '+8% reducción de daño, +6% evasión y +1 escudo inmediato.',
    category: 'defensa',
    rarity: 'legendario',
    accent: '#A855F7',
    maxStacks: 1,
    apply: (p) => {
      p.damageReduction = Math.min(
        RUN_CAPS.maxDamageReduction,
        Number((p.damageReduction + 0.08).toFixed(2))
      );
      p.dodgeChance = Math.min(
        RUN_CAPS.maxDodgeChance,
        Number((p.dodgeChance + 0.06).toFixed(2))
      );
      p.shieldCharges = Math.min(RUN_CAPS.maxShieldPerRoomCap + 1, p.shieldCharges + 1);
    },
  },

  // ================= SUPERVIVENCIA Y TERRENO (6) =================
  {
    id: 'upg_surv_vamp',
    icon: '🩸',
    title: 'Sifón Moderado',
    desc: 'Recuperas +2 HP por cada enemigo eliminado (máx. +6 HP por baja).',
    category: 'supervivencia',
    rarity: 'raro',
    accent: '#22C55E',
    maxStacks: 3,
    canPick: (p) => p.vampiricHeal < RUN_CAPS.maxVampiricHeal,
    apply: (p) => {
      p.vampiricHeal = Math.min(RUN_CAPS.maxVampiricHeal, p.vampiricHeal + 2);
    },
  },
  {
    id: 'upg_surv_portal_heal',
    icon: '🌿',
    title: 'Aliento del Portal',
    desc: 'Curación de +6% HP al limpiar cada sala y avanzar.',
    category: 'supervivencia',
    rarity: 'común',
    accent: '#34D399',
    maxStacks: 2,
    canPick: (p) => p.portalHealPct < RUN_CAPS.maxPortalHealPct,
    apply: (p) => {
      p.portalHealPct = Math.min(
        RUN_CAPS.maxPortalHealPct,
        Number((p.portalHealPct + 0.06).toFixed(2))
      );
    },
  },
  {
    id: 'upg_surv_lava_ward',
    icon: '🌋',
    title: 'Piel Elemental',
    desc: 'Reduce un 45% el daño de lava, arena movediza y pads eléctricos.',
    category: 'supervivencia',
    rarity: 'común',
    accent: '#F97316',
    maxStacks: 2,
    canPick: (p) => p.lavaResist < RUN_CAPS.maxLavaResist,
    apply: (p) => {
      p.lavaResist = Math.min(
        RUN_CAPS.maxLavaResist,
        Number((p.lavaResist + 0.36).toFixed(2))
      );
    },
  },
  {
    id: 'upg_surv_water_walk',
    icon: '🌊',
    title: 'Control de Chakra Acuático',
    desc: 'Anula la lentitud de agua/arena, estabiliza el hielo y da +8% velocidad en agua.',
    category: 'supervivencia',
    rarity: 'raro',
    accent: '#F43F5E',
    maxStacks: 1,
    canPick: (p) => !p.waterMastery,
    apply: (p) => {
      p.waterMastery = true;
    },
  },
  {
    id: 'upg_surv_ration',
    icon: '🍙',
    title: 'Semilla Senzu',
    desc: 'Cura un 28% de HP inmediatamente y +10% HP máximo.',
    category: 'supervivencia',
    rarity: 'raro',
    accent: '#4ADE80',
    maxStacks: 2,
    apply: (p) => {
      const bonus = Math.round(p.maxHp * 0.1);
      p.maxHp += bonus;
      healPlayerPct(p, 0.28);
    },
  },
  {
    id: 'upg_surv_sanctuary',
    icon: '⛩️',
    title: 'Bendición del Santuario',
    desc: '+25% curación extra en salas Santuario y +3 HP por enemigo derrotado.',
    category: 'supervivencia',
    rarity: 'épico',
    accent: '#10B981',
    maxStacks: 2,
    apply: (p) => {
      p.respiteBonusPct = Math.min(0.5, Number((p.respiteBonusPct + 0.25).toFixed(2)));
      p.vampiricHeal = Math.min(RUN_CAPS.maxVampiricHeal, p.vampiricHeal + 2);
    },
  },

  // ================= EFECTOS ELEMENTALES (8) =================
  {
    id: 'upg_elem_burn',
    icon: '🔥',
    title: 'Flama Persistente',
    desc: 'Tus ataques queman al enemigo infligiendo daño ígneo por 2.5s.',
    category: 'elemental',
    rarity: 'raro',
    accent: '#F97316',
    maxStacks: 2,
    apply: (p) => {
      p.burnLevel = Math.min(2, p.burnLevel + 1);
    },
  },
  {
    id: 'upg_elem_chill',
    icon: '❄️',
    title: 'Toque Glacial',
    desc: 'Tus proyectiles ralentizan a los enemigos un 25% durante 2s.',
    category: 'elemental',
    rarity: 'raro',
    accent: '#F43F5E',
    maxStacks: 2,
    apply: (p) => {
      p.chillLevel = Math.min(2, p.chillLevel + 1);
    },
  },
  {
    id: 'upg_elem_chain',
    icon: '🌩️',
    title: 'Arco Voltaico',
    desc: 'Cada 3 impactos salta una descarga eléctrica a un enemigo cercano (48% daño).',
    category: 'elemental',
    rarity: 'épico',
    accent: '#FACC15',
    maxStacks: 2,
    apply: (p) => {
      p.chainLightningLevel = Math.min(2, p.chainLightningLevel + 1);
    },
  },
  {
    id: 'upg_elem_poison',
    icon: '☠️',
    title: 'Veneno Maldito',
    desc: 'Aplica veneno acumulable (hasta 3 cargas) que daña por segundo y debilita.',
    category: 'elemental',
    rarity: 'raro',
    accent: '#A855F7',
    maxStacks: 2,
    apply: (p) => {
      p.poisonLevel = Math.min(2, p.poisonLevel + 1);
    },
  },
  {
    id: 'upg_elem_blast',
    icon: '💣',
    title: 'Detonación Espiritual',
    desc: 'Los enemigos derrotados explotan dañando a enemigos cercanos.',
    category: 'elemental',
    rarity: 'épico',
    accent: '#FB7185',
    maxStacks: 2,
    apply: (p) => {
      p.killBlastLevel = Math.min(2, p.killBlastLevel + 1);
    },
  },
  {
    id: 'upg_elem_knockback',
    icon: '💨',
    title: 'Impacto de Choque',
    desc: 'Tus impactos empujan a los enemigos normales hacia atrás para ganar espacio.',
    category: 'elemental',
    rarity: 'común',
    accent: '#CBD5E1',
    maxStacks: 2,
    apply: (p) => {
      p.knockbackBonus = Math.min(18, p.knockbackBonus + 9);
    },
  },
  {
    id: 'upg_elem_frostburn',
    icon: '💠',
    title: 'Choque Térmico',
    desc: 'Combina Quemadura + Escarcha de nivel 1 al impactar.',
    category: 'elemental',
    rarity: 'legendario',
    accent: '#22D3EE',
    maxStacks: 1,
    apply: (p) => {
      p.burnLevel = Math.min(2, Math.max(1, p.burnLevel) + 0);
      if (p.burnLevel === 0) p.burnLevel = 1;
      if (p.chillLevel === 0) p.chillLevel = 1;
      addDamageMult(p, 0.08);
    },
  },
  {
    id: 'upg_elem_storm',
    icon: '⛈️',
    title: 'Tormenta Elemental',
    desc: 'Potencia descarga eléctrica y explosión al eliminar enemigos.',
    category: 'elemental',
    rarity: 'legendario',
    accent: '#C084FC',
    maxStacks: 1,
    apply: (p) => {
      p.chainLightningLevel = Math.min(2, p.chainLightningLevel + 1);
      p.killBlastLevel = Math.min(2, p.killBlastLevel + 1);
    },
  },

  // ================= MASCOTA Y TÁCTICA (5) =================
  {
    id: 'upg_pet_power',
    icon: '🐾',
    title: 'Vínculo de Mascota',
    desc: '+34% potencia de ataque/curación de tu mascota equipada.',
    category: 'mascota',
    rarity: 'raro',
    accent: '#FACC15',
    maxStacks: 3,
    canPick: (p) => p.petPowerBonus < RUN_CAPS.maxPetPowerBonus,
    apply: (p) => {
      p.petPowerBonus = Math.min(
        RUN_CAPS.maxPetPowerBonus,
        Number((p.petPowerBonus + 0.34).toFixed(2))
      );
    },
  },
  {
    id: 'upg_pet_haste',
    icon: '⏱️',
    title: 'Compañero Hiperactivo',
    desc: 'Tu mascota activa su habilidad un 22% más rápido.',
    category: 'mascota',
    rarity: 'raro',
    accent: '#2DD4BF',
    maxStacks: 2,
    canPick: (p) => p.petCooldownMult > RUN_CAPS.minPetCooldownMult,
    apply: (p) => {
      p.petCooldownMult = Math.max(
        RUN_CAPS.minPetCooldownMult,
        Number((p.petCooldownMult * 0.78).toFixed(2))
      );
    },
  },
  {
    id: 'upg_pet_dash_sync',
    icon: '🔄',
    title: 'Sincronía de Dash',
    desc: 'Cada Dash reduce en 0.85s el enfriamiento de tu mascota.',
    category: 'mascota',
    rarity: 'épico',
    accent: '#F43F5E',
    maxStacks: 1,
    canPick: (p) => !p.petDashSync,
    apply: (p) => {
      p.petDashSync = true;
    },
  },
  {
    id: 'upg_tac_aura_pulse',
    icon: '💫',
    title: 'Aura de Presión',
    desc: 'Cada 3.2s emites un pulso cercano que daña y aleja enemigos.',
    category: 'mascota',
    rarity: 'épico',
    accent: '#8B5CF6',
    maxStacks: 2,
    apply: (p) => {
      p.auraPulseLevel = Math.min(2, p.auraPulseLevel + 1);
    },
  },
  {
    id: 'upg_tac_opening',
    icon: '🚀',
    title: 'Iniciativa de Sala',
    desc: 'Los primeros 4s de cada sala tienes +20% velocidad y +16% cadencia.',
    category: 'mascota',
    rarity: 'común',
    accent: '#4ADE80',
    maxStacks: 2,
    apply: (p) => {
      p.roomOpeningBoost = Math.min(2, p.roomOpeningBoost + 1);
    },
  },

  // ================= MÍTICAS TEMPORALES (5% TIER) =================
  {
    id: 'upg_mit_supernova',
    icon: '☄️',
    title: 'Impacto Supernova',
    desc: '+22% daño total, +12% cadencia de ataque y +12% velocidad de disparo.',
    category: 'ataque',
    rarity: 'mítico',
    accent: '#E62129',
    maxStacks: 1,
    apply: (p) => {
      addDamageMult(p, 0.22);
      addAttackRate(p, 0.12);
      p.projSpeedMult = Math.min(
        RUN_CAPS.maxProjSpeedMult,
        Number((p.projSpeedMult * 1.12).toFixed(2))
      );
    },
  },
  {
    id: 'upg_mit_crimson_crit',
    icon: '💥',
    title: 'Juicio Carmesí',
    desc: '+10% probabilidad crítica y +0.35x multiplicador de daño crítico.',
    category: 'critico',
    rarity: 'mítico',
    accent: '#E62129',
    maxStacks: 1,
    apply: (p) => {
      p.critChance = Math.min(
        RUN_CAPS.maxCritChance,
        Number((p.critChance + 0.1).toFixed(3))
      );
      p.critMult = Math.min(
        RUN_CAPS.maxCritMult,
        Number((p.critMult + 0.35).toFixed(2))
      );
    },
  },
  {
    id: 'upg_mit_ultra_instinct',
    icon: '🌀',
    title: 'Instinto Evasivo',
    desc: '+11% evasión, -18% recarga de Dash y +14% velocidad de movimiento.',
    category: 'movilidad',
    rarity: 'mítico',
    accent: '#F43F5E',
    maxStacks: 1,
    apply: (p) => {
      p.dodgeChance = Math.min(
        RUN_CAPS.maxDodgeChance,
        Number((p.dodgeChance + 0.11).toFixed(3))
      );
      p.dashCooldownMult = Math.max(
        RUN_CAPS.minDashCooldownMult,
        Number((p.dashCooldownMult * 0.82).toFixed(2))
      );
      p.moveSpeed = Math.min(RUN_CAPS.maxMoveSpeed, Math.round(p.moveSpeed * 1.14));
    },
  },
  {
    id: 'upg_mit_immortal_core',
    icon: '🛡️',
    title: 'Núcleo Inmortal',
    desc: '+24% HP máx. (curado al instante), +8% reducción de daño y +1 escudo.',
    category: 'defensa',
    rarity: 'mítico',
    accent: '#FACC15',
    maxStacks: 1,
    apply: (p) => {
      const gain = Math.max(24, Math.round(p.maxHp * 0.24));
      p.maxHp += gain;
      p.hp = Math.min(p.maxHp, p.hp + gain);
      p.damageReduction = Math.min(
        RUN_CAPS.maxDamageReduction,
        Number((p.damageReduction + 0.08).toFixed(3))
      );
      p.shieldPerRoomCap = Math.min(
        RUN_CAPS.maxShieldPerRoomCap,
        p.shieldPerRoomCap + 1
      );
      p.shieldCharges = Math.min(p.shieldPerRoomCap, p.shieldCharges + 1);
    },
  },
  {
    id: 'upg_mit_omega_resonance',
    icon: '⚡',
    title: 'Resonancia Omega',
    desc: 'Activa Rayo, Escarcha y Quemadura a la vez + 28% potencia de mascota.',
    category: 'elemental',
    rarity: 'mítico',
    accent: '#E62129',
    maxStacks: 1,
    apply: (p) => {
      p.chainLightningLevel = Math.min(2, Math.max(1, p.chainLightningLevel));
      p.chillLevel = Math.min(2, Math.max(1, p.chillLevel));
      p.burnLevel = Math.min(2, Math.max(1, p.burnLevel));
      p.petPowerBonus = Math.min(
        RUN_CAPS.maxPetPowerBonus,
        Number((p.petPowerBonus + 0.28).toFixed(2))
      );
    },
  },
];

// ================= SINERGIAS / COMBOS DE BOOSTS =================

export type BoostSynergyId =
  | 'syn_tormenta_voltaica'
  | 'syn_fusion_termica'
  | 'syn_corte_relampago'
  | 'syn_rafaga_precisa'
  | 'syn_vinculo_bestial'
  | 'syn_plaga_explosiva'
  | 'syn_voluntad_inmortal';

export interface BoostSynergyDef {
  id: BoostSynergyId;
  icon: string;
  title: string;
  desc: string;
  accent: string;
  /** Player activates synergy when holding at least 1 upgrade from EACH required group */
  requiredGroups: string[][];
}

export const BOOST_SYNERGIES: BoostSynergyDef[] = [
  {
    id: 'syn_tormenta_voltaica',
    icon: '⛈️',
    title: 'Tormenta Voltaica',
    desc: 'El rayo salta cada 2 golpes con +25% de daño eléctrico.',
    accent: '#FACC15',
    requiredGroups: [
      ['upg_elem_chain', 'upg_elem_storm'],
      ['upg_atk_haste_1', 'upg_atk_haste_2', 'upg_elem_chill'],
    ],
  },
  {
    id: 'syn_fusion_termica',
    icon: '💠',
    title: 'Fusión Térmica',
    desc: 'Enemigos quemados y ralentizados reciben +16% de daño total.',
    accent: '#22D3EE',
    requiredGroups: [
      ['upg_elem_burn', 'upg_elem_frostburn'],
      ['upg_elem_chill'],
    ],
  },
  {
    id: 'syn_corte_relampago',
    icon: '⚡',
    title: 'Corte Relámpago',
    desc: 'Dash libera onda expansiva y +22% daño tras esquivar.',
    accent: '#F43F5E',
    requiredGroups: [
      ['upg_crit_dash', 'upg_mob_dash_slash'],
      ['upg_mob_shunpo', 'upg_mob_dash_reach', 'upg_mob_godspeed'],
    ],
  },
  {
    id: 'syn_rafaga_precisa',
    icon: '🏹',
    title: 'Ráfaga Precisa',
    desc: '+12% velocidad de proyectil y +15% daño crítico adicional.',
    accent: '#A855F7',
    requiredGroups: [
      ['upg_atk_multishot', 'upg_atk_sideshot', 'upg_atk_rearshot'],
      ['upg_atk_pierce', 'upg_atk_bounce', 'upg_mob_proj_swift'],
    ],
  },
  {
    id: 'syn_vinculo_bestial',
    icon: '🐾',
    title: 'Resonancia Bestial',
    desc: 'Tu mascota gana +20% potencia y te cura +2 HP al atacar.',
    accent: '#FBBF24',
    requiredGroups: [
      ['upg_pet_power', 'upg_pet_haste'],
      ['upg_pet_dash_sync', 'upg_tac_aura_pulse'],
    ],
  },
  {
    id: 'syn_plaga_explosiva',
    icon: '☠️',
    title: 'Cadena Maldita',
    desc: 'Enemigos envenenados detonan con +38% radio y daño al caer.',
    accent: '#C084FC',
    requiredGroups: [
      ['upg_elem_poison'],
      ['upg_elem_blast', 'upg_elem_storm'],
    ],
  },
  {
    id: 'syn_voluntad_inmortal',
    icon: '🛡️',
    title: 'Voluntad Inmortal',
    desc: '+6% reducción de daño extra y +2 HP por baja o portal.',
    accent: '#34D399',
    requiredGroups: [
      ['upg_def_shield_orb', 'upg_def_emergency', 'upg_def_aegis'],
      ['upg_surv_vamp', 'upg_surv_portal_heal', 'upg_def_bastion'],
    ],
  },
];

export function isSynergyActive(
  synergy: BoostSynergyDef,
  upgradeCounts: Record<string, number>
): boolean {
  return synergy.requiredGroups.every((group) =>
    group.some((id) => (upgradeCounts[id] || 0) > 0)
  );
}

export function getActiveBoostSynergies(
  upgradeCounts: Record<string, number>
): BoostSynergyDef[] {
  return BOOST_SYNERGIES.filter((syn) => isSynergyActive(syn, upgradeCounts));
}

export function getSynergiesUnlockedBy(
  upgradeCounts: Record<string, number>,
  candidateUpgradeId: string
): BoostSynergyDef[] {
  const simulated = {
    ...upgradeCounts,
    [candidateUpgradeId]: (upgradeCounts[candidateUpgradeId] || 0) + 1,
  };
  return BOOST_SYNERGIES.filter(
    (syn) => !isSynergyActive(syn, upgradeCounts) && isSynergyActive(syn, simulated)
  );
}

export interface UpgradeSynergyLinkInfo {
  synergy: BoostSynergyDef;
  unlockedNow: boolean;
  alreadyActive: boolean;
  ownedPartnerTitles: string[];
}

export function getSynergyLinksForUpgrade(
  upgradeCounts: Record<string, number>,
  candidateUpgradeId: string
): UpgradeSynergyLinkInfo[] {
  const simulated = {
    ...upgradeCounts,
    [candidateUpgradeId]: (upgradeCounts[candidateUpgradeId] || 0) + 1,
  };
  const results: UpgradeSynergyLinkInfo[] = [];
  for (const syn of BOOST_SYNERGIES) {
    const participates = syn.requiredGroups.some((grp) =>
      grp.includes(candidateUpgradeId)
    );
    if (!participates) continue;
    const wasActive = isSynergyActive(syn, upgradeCounts);
    const nowActive = isSynergyActive(syn, simulated);
    const ownedPartnerTitles: string[] = [];
    for (const grp of syn.requiredGroups) {
      if (grp.includes(candidateUpgradeId)) continue;
      for (const id of grp) {
        if ((upgradeCounts[id] || 0) > 0) {
          const found = RUN_UPGRADES_CATALOG.find((u) => u.id === id);
          if (found) ownedPartnerTitles.push(found.title);
        }
      }
    }
    results.push({
      synergy: syn,
      unlockedNow: !wasActive && nowActive,
      alreadyActive: wasActive,
      ownedPartnerTitles,
    });
  }
  return results;
}

export const RUN_UPGRADE_RARITY_PROBABILITIES: Record<RunUpgradeRarity, number> = {
  común: 0.4,
  raro: 0.3,
  épico: 0.15,
  legendario: 0.1,
  mítico: 0.05,
};

const RARITY_ROLL_ORDER: RunUpgradeRarity[] = [
  'común',
  'raro',
  'épico',
  'legendario',
  'mítico',
];

function sampleRarityTier(remaining: RunUpgradeDef[]): RunUpgradeRarity {
  const availableTiers = RARITY_ROLL_ORDER.filter((tier) =>
    remaining.some((u) => u.rarity === tier)
  );
  if (availableTiers.length === 0) return 'común';

  let totalProb = 0;
  for (const tier of availableTiers) {
    totalProb += RUN_UPGRADE_RARITY_PROBABILITIES[tier];
  }

  let r = Math.random() * Math.max(0.0001, totalProb);
  for (const tier of availableTiers) {
    r -= RUN_UPGRADE_RARITY_PROBABILITIES[tier];
    if (r <= 0) return tier;
  }
  return availableTiers[availableTiers.length - 1];
}

export function rollRunUpgradeChoices(
  playerState: PlayerRunUpgradeStats,
  count = 3,
  options?: { synergyFocus?: boolean }
): RunUpgradeDef[] {
  const eligible = RUN_UPGRADES_CATALOG.filter((upg) => {
    const picked = playerState.upgradeCounts[upg.id] || 0;
    if (picked >= upg.maxStacks) return false;
    if (upg.canPick && !upg.canPick(playerState)) return false;
    return true;
  });

  const sourcePool = eligible.length >= count ? eligible : RUN_UPGRADES_CATALOG;
  const remaining = [...sourcePool];
  const picked: RunUpgradeDef[] = [];
  const usedCategories = new Set<RunUpgradeCategory>();
  const synMult = options?.synergyFocus ? 1.65 : 1.45;

  while (picked.length < count && remaining.length > 0) {
    // 1. Sample exact rarity tier (40% Común, 30% Raro, 15% Épico, 10% Legendario, 5% Mítico)
    const targetRarity = sampleRarityTier(remaining);
    const tierCandidates = remaining.filter((u) => u.rarity === targetRarity);
    const pool = tierCandidates.length > 0 ? tierCandidates : remaining;

    let totalWeight = 0;
    const weights = pool.map((u) => {
      const catBonus = usedCategories.has(u.category) ? 0.55 : 1.25;
      const synBonus =
        getSynergiesUnlockedBy(playerState.upgradeCounts, u.id).length > 0 ? synMult : 1.0;
      const w = catBonus * synBonus;
      totalWeight += w;
      return w;
    });

    let r = Math.random() * Math.max(0.0001, totalWeight);
    let chosenCandidate = pool[0];
    for (let i = 0; i < pool.length; i += 1) {
      r -= weights[i];
      if (r <= 0) {
        chosenCandidate = pool[i];
        break;
      }
    }

    const idxInRemaining = remaining.findIndex((u) => u.id === chosenCandidate.id);
    if (idxInRemaining >= 0) {
      remaining.splice(idxInRemaining, 1);
    }
    picked.push(chosenCandidate);
    usedCategories.add(chosenCandidate.category);
  }

  return picked;
}

// ============================================================================
// STRICTLY TEMPORARY TIMED BUFFS (5-WAVE / 5-FLOOR MILESTONES IN SALAS & TORRE)
// ============================================================================

export type TemporaryRunBuffKind =
  | 'ki_charge_discount'
  | 'basic_burst_bounce'
  | 'special_rapid_surge'
  | 'just_dodge_dash_sync'
  | 'pet_overdrive_boost'
  | 'aura_ki_barrier';

export interface TemporaryRunBuffDef {
  id: string;
  kind: TemporaryRunBuffKind;
  icon: string;
  title: string;
  desc: string;
  shortEffect?: string;
  accent: string;
  rarity: RunUpgradeRarity;
  durationSec: number;
  durationRooms: number;
  boostedSlot?: RunAttackSlot;
  boostedTechName?: string;
  boostedTechAnime?: string;
  boostedTechAccent?: string;
  boostedTechDmgBonusPct?: number;
}

export interface ActiveTemporaryRunBuff extends TemporaryRunBuffDef {
  remainingSec: number;
  remainingRooms: number;
}

export const TEMPORARY_RUN_BUFFS_CATALOG: TemporaryRunBuffDef[] = [
  {
    id: 'tmp_ki_charge_discount',
    kind: 'ki_charge_discount',
    icon: '⚡',
    title: 'Canalización Eficiente',
    desc: 'Reduce el costo de Ki para Especial a 22% y acelera Cargar Ki +50%.',
    shortEffect: 'Especial desde 22% y Cargar Ki +50% más rápido.',
    accent: '#2DD4BF',
    rarity: 'raro',
    durationSec: 36,
    durationRooms: 3,
  },
  {
    id: 'tmp_basic_burst_bounce',
    kind: 'basic_burst_bounce',
    icon: '🌀',
    title: 'Ráfaga con Rebote',
    desc: 'Tu Ataque Básico gana +1 rebote corto en muro y +20% alcance/velocidad.',
    shortEffect: 'Ataque Básico gana +1 rebote y +20% velocidad.',
    accent: '#FACC15',
    rarity: 'común',
    durationSec: 38,
    durationRooms: 3,
  },
  {
    id: 'tmp_special_rapid_surge',
    kind: 'special_rapid_surge',
    icon: '💥',
    title: 'Sobrecarga Especial',
    desc: 'Cargar Ki +55% más rápido y tu Especial dispara +1 proyectil extra.',
    shortEffect: 'Cargar Ki +55% y Especial lanza +1 proyectil.',
    accent: '#38BDF8',
    rarity: 'épico',
    durationSec: 32,
    durationRooms: 3,
  },
  {
    id: 'tmp_just_dodge_dash_sync',
    kind: 'just_dodge_dash_sync',
    icon: '🛡️',
    title: 'Sinergia Reflejo & Orbe',
    desc: 'Esquiva Justa, Dash y Orbe recargan 28% más rápido y potencian +22% el siguiente golpe.',
    shortEffect: 'Dash/Esquiva -28% recarga y +22% siguiente golpe.',
    accent: '#A855F7',
    rarity: 'épico',
    durationSec: 40,
    durationRooms: 3,
  },
  {
    id: 'tmp_pet_overdrive_boost',
    kind: 'pet_overdrive_boost',
    icon: '🐾',
    title: 'Vínculo de Mascota Boost',
    desc: 'Tu mascota reduce su enfriamiento 35% y gana +40% potencia táctica.',
    shortEffect: 'Mascota -35% enfriamiento y +40% potencia.',
    accent: '#F97316',
    rarity: 'legendario',
    durationSec: 36,
    durationRooms: 3,
  },
  {
    id: 'tmp_aura_ki_barrier',
    kind: 'aura_ki_barrier',
    icon: '💠',
    title: 'Escudo de Aura Temporal',
    desc: '+18% mitigación de daño y pulso cortante alrededor al ejecutar Dash.',
    shortEffect: '+18% defensa y pulso de área al hacer Dash.',
    accent: '#34D399',
    rarity: 'raro',
    durationSec: 34,
    durationRooms: 3,
  },
];

export function rollTemporaryRunBuffChoices(
  count = 3,
  hasPet = true,
  preferredSlot?: RunAttackSlot
): TemporaryRunBuffDef[] {
  const pool = TEMPORARY_RUN_BUFFS_CATALOG.filter(
    (b) => hasPet || b.kind !== 'pet_overdrive_boost'
  );
  const allSlots: RunAttackSlot[] = ['physical', 'special', 'ultimate'];
  const rolledSlot: RunAttackSlot =
    preferredSlot || allSlots[Math.floor(Math.random() * allSlots.length)];
  const rolledTechs = rollRoomTowerTechniques(rolledSlot, count);
  const slotBonusPct =
    rolledSlot === 'ultimate' ? 20 : rolledSlot === 'special' ? 18 : 16;

  const remaining = [...pool];
  const picked: TemporaryRunBuffDef[] = [];
  while (picked.length < count && remaining.length > 0) {
    const tierOrder: RunUpgradeRarity[] = ['común', 'raro', 'épico', 'legendario', 'mítico'];
    const availTiers = tierOrder.filter((t) => remaining.some((b) => b.rarity === t));
    let totalProb = 0;
    for (const t of availTiers) totalProb += RUN_UPGRADE_RARITY_PROBABILITIES[t];
    let r = Math.random() * Math.max(0.001, totalProb);
    let chosenTier = availTiers[0] || 'común';
    for (const t of availTiers) {
      r -= RUN_UPGRADE_RARITY_PROBABILITIES[t];
      if (r <= 0) {
        chosenTier = t;
        break;
      }
    }
    const candidates = remaining.filter((b) => b.rarity === chosenTier);
    const bucket = candidates.length > 0 ? candidates : remaining;
    const item = bucket[Math.floor(Math.random() * bucket.length)];
    const techMatch = rolledTechs[picked.length % Math.max(1, rolledTechs.length)];

    picked.push({
      ...item,
      boostedSlot: rolledSlot,
      boostedTechName: techMatch?.name,
      boostedTechAnime: techMatch?.anime,
      boostedTechAccent: techMatch?.accentColor || item.accent,
      boostedTechDmgBonusPct: slotBonusPct,
    });

    const idx = remaining.findIndex((b) => b.id === item.id);
    if (idx >= 0) remaining.splice(idx, 1);
  }
  return picked;
}

