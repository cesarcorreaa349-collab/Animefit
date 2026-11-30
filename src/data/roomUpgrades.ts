export type RunUpgradeCategory =
  | 'ataque'
  | 'critico'
  | 'movilidad'
  | 'defensa'
  | 'supervivencia'
  | 'elemental'
  | 'mascota';

export type RunUpgradeRarity = 'común' | 'raro' | 'épico' | 'legendario';

export const UPGRADE_CATEGORY_LABELS: Record<RunUpgradeCategory, string> = {
  ataque: 'Ataque',
  critico: 'Crítico',
  movilidad: 'Movilidad',
  defensa: 'Defensa',
  supervivencia: 'Supervivencia',
  elemental: 'Elemental',
  mascota: 'Mascota y Táctica',
};

export const UPGRADE_RARITY_LABELS: Record<RunUpgradeRarity, string> = {
  común: 'Común',
  raro: 'Raro',
  épico: 'Épico',
  legendario: 'Legendario',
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
  maxDamageMult: 1.95,
  maxAttackRate: 2.15,
  maxMultiShot: 2,
  maxSideShot: 1,
  maxRearShot: 1,
  maxTotalProjectilesPerBurst: 3,
  maxPierce: 1,
  maxBounce: 1,
  maxProjSpeedMult: 1.45,
  maxCritChance: 0.36,
  maxCritMult: 2.0,
  maxMoveSpeed: 242,
  minDashCooldownMult: 0.6,
  maxDashDistanceMult: 1.35,
  maxDamageReduction: 0.28,
  maxDodgeChance: 0.22,
  maxShieldPerRoomCap: 2,
  maxVampiricHeal: 6,
  maxPortalHealPct: 0.14,
  maxLavaResist: 0.72,
  maxPetPowerBonus: 0.75,
  minPetCooldownMult: 0.68,
} as const;

export function getTotalBurstProjectiles(p: PlayerRunUpgradeStats): number {
  return p.multiShot + (p.sideShot > 0 ? 2 : 0) + (p.rearShot > 0 ? 1 : 0);
}

function addDamageMult(p: PlayerRunUpgradeStats, pct: number) {
  // Strong diminishing returns above 1.4x so damage never snowballs into one-shots
  const headroom = Math.max(0.08, RUN_CAPS.maxDamageMult - p.damageMult);
  const effective = p.damageMult > 1.4 ? pct * 0.55 : pct;
  p.damageMult = Math.min(
    RUN_CAPS.maxDamageMult,
    Number((p.damageMult + Math.min(headroom, p.damageMult * effective)).toFixed(3))
  );
}

function addAttackRate(p: PlayerRunUpgradeStats, pct: number) {
  const effective = p.attackRate > 1.65 ? pct * 0.55 : pct;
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
    desc: '+1 proyectil frontal en abanico (máx. 2; -14% daño por proyectil).',
    category: 'ataque',
    rarity: 'épico',
    accent: '#38BDF8',
    maxStacks: 1,
    canPick: (p) =>
      p.multiShot < RUN_CAPS.maxMultiShot &&
      getTotalBurstProjectiles(p) < RUN_CAPS.maxTotalProjectilesPerBurst,
    apply: (p) => {
      p.multiShot = Math.min(RUN_CAPS.maxMultiShot, p.multiShot + 1);
      p.damageMult = Math.max(0.78, Number((p.damageMult * 0.86).toFixed(3)));
    },
  },
  {
    id: 'upg_atk_sideshot',
    icon: '📐',
    title: 'Flanqueo Lateral',
    desc: 'Dispara hasta 2 proyectiles laterales extra (45% daño; tope 3 por ráfaga).',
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
    desc: 'Lanza 1 proyectil hacia atrás al disparar (60% daño; máx. 3 por ráfaga).',
    category: 'ataque',
    rarity: 'raro',
    accent: '#60A5FA',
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
    desc: '+8% daño de técnica (con rendimientos decrecientes).',
    category: 'ataque',
    rarity: 'común',
    accent: '#EF4444',
    maxStacks: 3,
    canPick: (p) => p.damageMult < RUN_CAPS.maxDamageMult - 0.03,
    apply: (p) => addDamageMult(p, 0.08),
  },
  {
    id: 'upg_atk_power_2',
    icon: '🔥',
    title: 'Impacto Pesado',
    desc: '+12% daño de técnica, -6% cadencia de tiro.',
    category: 'ataque',
    rarity: 'raro',
    accent: '#F97316',
    maxStacks: 2,
    canPick: (p) => p.damageMult < RUN_CAPS.maxDamageMult - 0.04,
    apply: (p) => {
      addDamageMult(p, 0.12);
      p.attackRate = Math.max(1.05, Number((p.attackRate * 0.94).toFixed(2)));
    },
  },
  {
    id: 'upg_atk_haste_1',
    icon: '💨',
    title: 'Cadencia Ninja',
    desc: '+7% velocidad de ataque al detenerte (respeta cooldown mínimo).',
    category: 'ataque',
    rarity: 'común',
    accent: '#F59E0B',
    maxStacks: 3,
    canPick: (p) => p.attackRate < RUN_CAPS.maxAttackRate - 0.04,
    apply: (p) => addAttackRate(p, 0.07),
  },
  {
    id: 'upg_atk_haste_2',
    icon: '⚙️',
    title: 'Pulso Acelerado',
    desc: '+10% velocidad de ataque y +8% velocidad de proyectil.',
    category: 'ataque',
    rarity: 'raro',
    accent: '#FBBF24',
    maxStacks: 2,
    canPick: (p) => p.attackRate < RUN_CAPS.maxAttackRate - 0.04,
    apply: (p) => {
      addAttackRate(p, 0.1);
      p.projSpeedMult = Math.min(
        RUN_CAPS.maxProjSpeedMult,
        Number((p.projSpeedMult + 0.08).toFixed(2))
      );
    },
  },
  {
    id: 'upg_atk_pierce',
    icon: '🗡️',
    title: 'Hoja Perforante',
    desc: 'Tus proyectiles frontales atraviesan +1 enemigo (máx. 1; 60% daño tras atravesar).',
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
    desc: 'Tus proyectiles frontales rebotan 1 vez en muros (máx. 1 rebote).',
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
    desc: '+12% daño adicional contra Jefes de cada 10 salas (máx. +24%).',
    category: 'ataque',
    rarity: 'legendario',
    accent: '#FACC15',
    maxStacks: 2,
    apply: (p) => {
      p.bossSlayerBonus = Math.min(0.24, Number((p.bossSlayerBonus + 0.12).toFixed(2)));
    },
  },

  // ================= CRÍTICOS TÁCTICOS (6) =================
  {
    id: 'upg_crit_eye',
    icon: '🎯',
    title: 'Ojo de Halcón',
    desc: '+5% probabilidad crítica (tope 36%).',
    category: 'critico',
    rarity: 'común',
    accent: '#FACC15',
    maxStacks: 3,
    canPick: (p) => p.critChance < RUN_CAPS.maxCritChance,
    apply: (p) => addCritChance(p, 0.05),
  },
  {
    id: 'upg_crit_lethal',
    icon: '💎',
    title: 'Filo Letal',
    desc: '+16% multiplicador de daño crítico (tope ×2.00).',
    category: 'critico',
    rarity: 'raro',
    accent: '#FDE047',
    maxStacks: 2,
    canPick: (p) => p.critMult < RUN_CAPS.maxCritMult,
    apply: (p) => {
      p.critMult = Math.min(
        RUN_CAPS.maxCritMult,
        Number((p.critMult + 0.16).toFixed(2))
      );
    },
  },
  {
    id: 'upg_crit_ambush',
    icon: '🦅',
    title: 'Emboscada Letal',
    desc: 'Crítico garantizado contra enemigos que tengan más del 85% de HP.',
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
    accent: '#38BDF8',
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
    desc: '+4% crítico y +5% daño de técnica.',
    category: 'critico',
    rarity: 'común',
    accent: '#F59E0B',
    maxStacks: 3,
    apply: (p) => {
      addCritChance(p, 0.04);
      addDamageMult(p, 0.05);
    },
  },
  {
    id: 'upg_crit_overdrive',
    icon: '🌟',
    title: 'Instinto Maestro',
    desc: '+7% crítico y +12% daño crítico.',
    category: 'critico',
    rarity: 'legendario',
    accent: '#EAB308',
    maxStacks: 1,
    apply: (p) => {
      addCritChance(p, 0.07);
      p.critMult = Math.min(
        RUN_CAPS.maxCritMult,
        Number((p.critMult + 0.12).toFixed(2))
      );
    },
  },

  // ================= MOVILIDAD Y DASH (7) =================
  {
    id: 'upg_mob_swift',
    icon: '👟',
    title: 'Zancada Ligera',
    desc: '+8% velocidad de movimiento para esquivar mejor.',
    category: 'movilidad',
    rarity: 'común',
    accent: '#2DD4BF',
    maxStacks: 3,
    canPick: (p) => p.moveSpeed < RUN_CAPS.maxMoveSpeed,
    apply: (p) => addMoveSpeed(p, 0.08),
  },
  {
    id: 'upg_mob_shunpo',
    icon: '💨',
    title: 'Paso Flash (Shunpo)',
    desc: '-15% tiempo de recarga del Dash.',
    category: 'movilidad',
    rarity: 'raro',
    accent: '#38BDF8',
    maxStacks: 2,
    canPick: (p) => p.dashCooldownMult > RUN_CAPS.minDashCooldownMult,
    apply: (p) => {
      p.dashCooldownMult = Math.max(
        RUN_CAPS.minDashCooldownMult,
        Number((p.dashCooldownMult * 0.85).toFixed(2))
      );
    },
  },
  {
    id: 'upg_mob_dash_reach',
    icon: '🌪️',
    title: 'Impulso Aéreo',
    desc: '+16% distancia de Dash y +5% velocidad de movimiento.',
    category: 'movilidad',
    rarity: 'raro',
    accent: '#22D3EE',
    maxStacks: 2,
    canPick: (p) => p.dashDistanceMult < RUN_CAPS.maxDashDistanceMult,
    apply: (p) => {
      p.dashDistanceMult = Math.min(
        RUN_CAPS.maxDashDistanceMult,
        Number((p.dashDistanceMult + 0.16).toFixed(2))
      );
      addMoveSpeed(p, 0.05);
    },
  },
  {
    id: 'upg_mob_dash_slash',
    icon: '⚔️',
    title: 'Dash Cortante',
    desc: 'Al usar Dash cortas a los enemigos cercanos infligiendo daño.',
    category: 'movilidad',
    rarity: 'épico',
    accent: '#F43F5E',
    maxStacks: 2,
    apply: (p) => {
      p.dashSlashDmg = Math.min(52, p.dashSlashDmg + 22);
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
    accent: '#60A5FA',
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
    accent: '#38BDF8',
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
    desc: '+14% HP máximo y recupera esa vida al instante.',
    category: 'defensa',
    rarity: 'común',
    accent: '#22C55E',
    maxStacks: 3,
    apply: (p) => {
      const bonus = Math.round(p.maxHp * 0.14);
      p.maxHp += bonus;
      p.hp = Math.min(p.maxHp, p.hp + bonus);
    },
  },
  {
    id: 'upg_def_armor',
    icon: '🛡️',
    title: 'Armadura Espiritual',
    desc: 'Reduce un +8% todo el daño recibido (tope 32%).',
    category: 'defensa',
    rarity: 'raro',
    accent: '#60A5FA',
    maxStacks: 3,
    canPick: (p) => p.damageReduction < RUN_CAPS.maxDamageReduction,
    apply: (p) => {
      p.damageReduction = Math.min(
        RUN_CAPS.maxDamageReduction,
        Number((p.damageReduction + 0.08).toFixed(2))
      );
    },
  },
  {
    id: 'upg_def_shield_orb',
    icon: '🔷',
    title: 'Barrera de Ki',
    desc: 'Otorga +1 escudo ahora y regenera hasta 1 escudo al entrar en cada sala.',
    category: 'defensa',
    rarity: 'épico',
    accent: '#38BDF8',
    maxStacks: 2,
    canPick: (p) => p.shieldPerRoomCap < RUN_CAPS.maxShieldPerRoomCap,
    apply: (p) => {
      p.shieldPerRoomCap = Math.min(
        RUN_CAPS.maxShieldPerRoomCap,
        p.shieldPerRoomCap + 1
      );
      p.shieldCharges = Math.min(RUN_CAPS.maxShieldPerRoomCap, p.shieldCharges + 1);
    },
  },
  {
    id: 'upg_def_dodge',
    icon: '🌫️',
    title: 'Reflejo Evasivo',
    desc: '+8% probabilidad de esquivar impactos enemigos (tope 25%).',
    category: 'defensa',
    rarity: 'raro',
    accent: '#94A3B8',
    maxStacks: 3,
    canPick: (p) => p.dodgeChance < RUN_CAPS.maxDodgeChance,
    apply: (p) => {
      p.dodgeChance = Math.min(
        RUN_CAPS.maxDodgeChance,
        Number((p.dodgeChance + 0.08).toFixed(2))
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
      p.thornsPct = Math.min(1.4, Number((p.thornsPct + 0.65).toFixed(2)));
    },
  },
  {
    id: 'upg_def_emergency',
    icon: '🆘',
    title: 'Barrera de Emergencia',
    desc: 'Una vez por sala, al bajar del 30% de HP activa +1 escudo e invulnerabilidad.',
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
    title: 'Bastión Inquebrantable',
    desc: '+18% HP máximo y +6% reducción de daño.',
    category: 'defensa',
    rarity: 'épico',
    accent: '#10B981',
    maxStacks: 2,
    apply: (p) => {
      const bonus = Math.round(p.maxHp * 0.18);
      p.maxHp += bonus;
      p.hp = Math.min(p.maxHp, p.hp + bonus);
      p.damageReduction = Math.min(
        RUN_CAPS.maxDamageReduction,
        Number((p.damageReduction + 0.06).toFixed(2))
      );
    },
  },
  {
    id: 'upg_def_aegis',
    icon: '🔱',
    title: 'Égida Legendaria',
    desc: '+10% reducción de daño, +7% evasión y +1 escudo inmediato.',
    category: 'defensa',
    rarity: 'legendario',
    accent: '#A855F7',
    maxStacks: 1,
    apply: (p) => {
      p.damageReduction = Math.min(
        RUN_CAPS.maxDamageReduction,
        Number((p.damageReduction + 0.1).toFixed(2))
      );
      p.dodgeChance = Math.min(
        RUN_CAPS.maxDodgeChance,
        Number((p.dodgeChance + 0.07).toFixed(2))
      );
      p.shieldCharges = Math.min(RUN_CAPS.maxShieldPerRoomCap + 1, p.shieldCharges + 1);
    },
  },

  // ================= SUPERVIVENCIA Y TERRENO (6) =================
  {
    id: 'upg_surv_vamp',
    icon: '🩸',
    title: 'Sifón Moderado',
    desc: 'Recuperas +2 HP por cada enemigo eliminado (máx. +8 HP por baja).',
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
    desc: 'Curación de +6% HP al limpiar cada sala y entrar al portal.',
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
    title: 'Piel Ignífuga',
    desc: 'Reduce un 45% el daño de lava y retrasa su quemadura.',
    category: 'supervivencia',
    rarity: 'común',
    accent: '#F97316',
    maxStacks: 2,
    canPick: (p) => p.lavaResist < RUN_CAPS.maxLavaResist,
    apply: (p) => {
      p.lavaResist = Math.min(
        RUN_CAPS.maxLavaResist,
        Number((p.lavaResist + 0.38).toFixed(2))
      );
    },
  },
  {
    id: 'upg_surv_water_walk',
    icon: '🌊',
    title: 'Control de Chakra Acuático',
    desc: 'Anula la ralentización del agua y ganas +8% velocidad al pisarla.',
    category: 'supervivencia',
    rarity: 'raro',
    accent: '#38BDF8',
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
    accent: '#38BDF8',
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
    desc: '+28% potencia de ataque/curación de tu mascota equipada.',
    category: 'mascota',
    rarity: 'raro',
    accent: '#FACC15',
    maxStacks: 3,
    canPick: (p) => p.petPowerBonus < RUN_CAPS.maxPetPowerBonus,
    apply: (p) => {
      p.petPowerBonus = Math.min(
        RUN_CAPS.maxPetPowerBonus,
        Number((p.petPowerBonus + 0.28).toFixed(2))
      );
    },
  },
  {
    id: 'upg_pet_haste',
    icon: '⏱️',
    title: 'Compañero Hiperactivo',
    desc: 'Tu mascota activa su habilidad un 18% más rápido.',
    category: 'mascota',
    rarity: 'raro',
    accent: '#2DD4BF',
    maxStacks: 2,
    canPick: (p) => p.petCooldownMult > RUN_CAPS.minPetCooldownMult,
    apply: (p) => {
      p.petCooldownMult = Math.max(
        RUN_CAPS.minPetCooldownMult,
        Number((p.petCooldownMult * 0.82).toFixed(2))
      );
    },
  },
  {
    id: 'upg_pet_dash_sync',
    icon: '🔄',
    title: 'Sincronía de Dash',
    desc: 'Cada vez que usas Dash, el enfriamiento de tu mascota se reduce en 0.7s.',
    category: 'mascota',
    rarity: 'épico',
    accent: '#38BDF8',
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
    desc: 'Cada 3.5s emites un pulso cercano que daña y aleja enemigos pegados a ti.',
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
    desc: 'Los primeros 3.5s de cada sala tienes +18% velocidad y +15% cadencia.',
    category: 'mascota',
    rarity: 'común',
    accent: '#4ADE80',
    maxStacks: 2,
    apply: (p) => {
      p.roomOpeningBoost = Math.min(2, p.roomOpeningBoost + 1);
    },
  },
];

export function rollRunUpgradeChoices(
  playerState: PlayerRunUpgradeStats,
  count = 3
): RunUpgradeDef[] {
  const eligible = RUN_UPGRADES_CATALOG.filter((upg) => {
    const picked = playerState.upgradeCounts[upg.id] || 0;
    if (picked >= upg.maxStacks) return false;
    if (upg.canPick && !upg.canPick(playerState)) return false;
    return true;
  });

  const sourcePool = eligible.length >= count ? eligible : RUN_UPGRADES_CATALOG;
  const rarityWeight: Record<RunUpgradeRarity, number> = {
    común: 1.0,
    raro: 0.78,
    épico: 0.48,
    legendario: 0.24,
  };

  const remaining = [...sourcePool];
  const picked: RunUpgradeDef[] = [];
  const usedCategories = new Set<RunUpgradeCategory>();

  while (picked.length < count && remaining.length > 0) {
    let totalWeight = 0;
    const weights = remaining.map((u) => {
      const catBonus = usedCategories.has(u.category) ? 0.55 : 1.25;
      const w = rarityWeight[u.rarity] * catBonus;
      totalWeight += w;
      return w;
    });

    let r = Math.random() * Math.max(0.0001, totalWeight);
    let chosenIdx = 0;
    for (let i = 0; i < remaining.length; i += 1) {
      r -= weights[i];
      if (r <= 0) {
        chosenIdx = i;
        break;
      }
    }

    const [chosen] = remaining.splice(chosenIdx, 1);
    picked.push(chosen);
    usedCategories.add(chosen.category);
  }

  return picked;
}
