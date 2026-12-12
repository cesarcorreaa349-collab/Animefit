import type { RunUpgradeDef } from './roomUpgrades';

export const TOWER_CHECKPOINTS = [11, 21, 31, 41, 51, 61, 71, 81, 91] as const;

export type TowerFloorModifierId =
  | 'standard'
  | 'haste'
  | 'horde'
  | 'timed'
  | 'meteor'
  | 'precision'
  | 'golden'
  | 'block_guardian'
  | 'tower_boss';

export interface TowerFloorModifier {
  id: TowerFloorModifierId;
  label: string;
  shortRule: string;
  color: string;
  enemySpeedMult: number;
  playerSpeedMult: number;
  extraEnemies: number;
  timeLimitSec: number;
  bonusRewardMult: number;
  kiGainMult: number;
  critBonus: number;
  hasMeteors: boolean;
  enemyHpMult: number;
  projSpeedMult: number;
}

export interface TowerAscentFloorInfo {
  floor: number;
  towerNumber: number;
  towerRoman: string;
  blockNumber: number;
  floorInTower: number;
  blockInTower: 1 | 2;
  floorInBlock: number;
  isBlockEnd: boolean;
  isTowerBoss: boolean;
  isBlockGuardian: boolean;
  modifier: TowerFloorModifier;
}

const ROMAN_NUMS = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
];

export function toTowerRoman(num: number): string {
  const n = Math.max(1, Math.floor(num));
  return ROMAN_NUMS[n - 1] || `${n}`;
}

export function getTowerFloorModifier(floorNum: number): TowerFloorModifier {
  const floor = Math.max(1, Math.floor(floorNum));
  const towerNumber = Math.floor((floor - 1) / 10) + 1;
  const blockNumber = Math.floor((floor - 1) / 5) + 1;

  if (floor % 10 === 0) {
    return {
      id: 'tower_boss',
      label: `👑 Jefe de Torre ${toTowerRoman(towerNumber)}`,
      shortRule:
        'Jefe de fin de Torre · +1 Maestría, Bendición Suprema, Cofre y Checkpoint al vencer',
      color: '#FACC15',
      enemySpeedMult: 1.04,
      playerSpeedMult: 1.04,
      extraEnemies: 0,
      timeLimitSec: 0,
      bonusRewardMult: 1.5,
      kiGainMult: 1.35,
      critBonus: 0.05,
      hasMeteors: floor >= 20,
      enemyHpMult: 1.0,
      projSpeedMult: 1.04,
    };
  }

  if (floor % 5 === 0) {
    return {
      id: 'block_guardian',
      label: `🛡️ Guardián de Bloque ${blockNumber}`,
      shortRule:
        'Cierre de Bloque (×5) · Bendición de Bloque + Maestría de Evolución al superar',
      color: '#34D399',
      enemySpeedMult: 1.06,
      playerSpeedMult: 1.05,
      extraEnemies: 0,
      timeLimitSec: 0,
      bonusRewardMult: 1.3,
      kiGainMult: 1.3,
      critBonus: 0.04,
      hasMeteors: false,
      enemyHpMult: 1.08,
      projSpeedMult: 1.04,
    };
  }

  if (floor === 1) {
    return {
      id: 'standard',
      label: '⚔️ Ascenso Inicial',
      shortRule: 'Inicio de Torre I · +25% Ki de evolución por baja en el primer piso',
      color: '#F97316',
      enemySpeedMult: 0.96,
      playerSpeedMult: 1.05,
      extraEnemies: 0,
      timeLimitSec: 0,
      bonusRewardMult: 1.15,
      kiGainMult: 1.25,
      critBonus: 0.04,
      hasMeteors: false,
      enemyHpMult: 0.96,
      projSpeedMult: 0.96,
    };
  }

  const slot = (floor + blockNumber) % 6;
  if (slot === 1) {
    return {
      id: 'haste',
      label: '⚡ Furia Acelerada',
      shortRule: 'Enemigos +16% velocidad · Tú +14% velocidad y cadencia · +18% Ki',
      color: '#F43F5E',
      enemySpeedMult: 1.16,
      playerSpeedMult: 1.14,
      extraEnemies: 0,
      timeLimitSec: 0,
      bonusRewardMult: 1.2,
      kiGainMult: 1.18,
      critBonus: 0.03,
      hasMeteors: false,
      enemyHpMult: 0.98,
      projSpeedMult: 1.08,
    };
  }

  if (slot === 2) {
    return {
      id: 'horde',
      label: '👥 Horda Táctica',
      shortRule: 'Escuadrón completo (máx. 5) con +6% vel. y mascota extra · +28% Ki de evolución',
      color: '#FB7185',
      enemySpeedMult: 1.06,
      playerSpeedMult: 1.04,
      extraEnemies: 1,
      timeLimitSec: 0,
      bonusRewardMult: 1.25,
      kiGainMult: 1.28,
      critBonus: 0,
      hasMeteors: false,
      enemyHpMult: 1.04,
      projSpeedMult: 1.04,
    };
  }

  if (slot === 3) {
    const limit = Math.max(30, 38 - Math.floor(floor / 30) * 2);
    return {
      id: 'timed',
      label: `⏱️ Contrarreloj (${limit}s)`,
      shortRule: `Limpia antes de ${limit}s para +35% botín y +25% Ki (si expira, enemigos +20% vel.)`,
      color: '#F59E0B',
      enemySpeedMult: 1.02,
      playerSpeedMult: 1.1,
      extraEnemies: 0,
      timeLimitSec: limit,
      bonusRewardMult: 1.35,
      kiGainMult: 1.25,
      critBonus: 0.06,
      hasMeteors: false,
      enemyHpMult: 0.95,
      projSpeedMult: 1.04,
    };
  }

  if (slot === 4) {
    return {
      id: 'meteor',
      label: '☄️ Lluvia Astral',
      shortRule: 'Meteoros telegrafiados dañan rivales cercanos · +10% crítico y +20% botín',
      color: '#F97316',
      enemySpeedMult: 1.0,
      playerSpeedMult: 1.04,
      extraEnemies: 0,
      timeLimitSec: 0,
      bonusRewardMult: 1.2,
      kiGainMult: 1.15,
      critBonus: 0.1,
      hasMeteors: true,
      enemyHpMult: 1.0,
      projSpeedMult: 1.04,
    };
  }

  if (slot === 5) {
    return {
      id: 'precision',
      label: '🎯 Sello Letal',
      shortRule: '+14% probabilidad crítica y proyectiles veloces · rivales +12% vel. disparo',
      color: '#A855F7',
      enemySpeedMult: 1.05,
      playerSpeedMult: 1.06,
      extraEnemies: 0,
      timeLimitSec: 0,
      bonusRewardMult: 1.22,
      kiGainMult: 1.2,
      critBonus: 0.14,
      hasMeteors: false,
      enemyHpMult: 1.0,
      projSpeedMult: 1.12,
    };
  }

  return {
    id: 'golden',
    label: '💎 Piso Dorado',
    shortRule: 'Enemigos +16% HP · +50% recompensa y +30% Ki de evolución al derrotarlos',
    color: '#FACC15',
    enemySpeedMult: 1.0,
    playerSpeedMult: 1.04,
    extraEnemies: 0,
    timeLimitSec: 0,
    bonusRewardMult: 1.5,
    kiGainMult: 1.3,
    critBonus: 0.04,
    hasMeteors: false,
    enemyHpMult: 1.16,
    projSpeedMult: 1.0,
  };
}

export function getTowerAscentFloorInfo(floorNum: number): TowerAscentFloorInfo {
  const floor = Math.max(1, Math.floor(floorNum));
  const towerNumber = Math.floor((floor - 1) / 10) + 1;
  const blockNumber = Math.floor((floor - 1) / 5) + 1;
  const floorInTower = ((floor - 1) % 10) + 1;
  const blockInTower: 1 | 2 = floorInTower <= 5 ? 1 : 2;
  const floorInBlock = ((floor - 1) % 5) + 1;
  const isTowerBoss = floor % 10 === 0;
  const isBlockGuardian = floor % 5 === 0 && !isTowerBoss;
  const isBlockEnd = floor % 5 === 0;

  return {
    floor,
    towerNumber,
    towerRoman: toTowerRoman(towerNumber),
    blockNumber,
    floorInTower,
    blockInTower,
    floorInBlock,
    isBlockEnd,
    isTowerBoss,
    isBlockGuardian,
    modifier: getTowerFloorModifier(floor),
  };
}

export function getSteppedPhaseCapForWave(
  waveNum: number,
  maxStageIdx: number
): number {
  const wave = Math.max(1, Math.floor(waveNum));
  if (maxStageIdx <= 0) return 0;
  if (wave >= 90) return maxStageIdx;
  if (wave < 10 || maxStageIdx === 1) return 0;
  const step10 = Math.floor(wave / 10); // 1..8 across waves 10..89
  return Math.min(
    maxStageIdx - 1,
    Math.max(1, Math.floor(((step10 - 1) * (maxStageIdx - 1)) / 7) + 1)
  );
}

export function getNextEvolutionUnlockWave(
  currentStageIdx: number,
  maxStageIdx: number
): number | null {
  if (maxStageIdx <= 0 || currentStageIdx >= maxStageIdx) return null;
  for (let w = 10; w <= 90; w += 10) {
    if (getSteppedPhaseCapForWave(w, maxStageIdx) > currentStageIdx) {
      return w;
    }
  }
  return 90;
}

export function getTowerCheckpointStageIndex(
  floorNum: number,
  maxStageIdx: number
): number {
  return getSteppedPhaseCapForWave(floorNum, maxStageIdx);
}

export interface TowerBlessingDef extends RunUpgradeDef {
  masteryBonus: number;
  evolutionKiGrant: number;
  healPct: number;
}

export const TOWER_BLESSINGS_CATALOG: TowerBlessingDef[] = [
  {
    id: 'bless_ascension_flame',
    title: 'Bendición de la Llama Ascendente',
    desc: '+12% Daño total, +14% Daño vs Jefes/Élites, +26% Ki y +1 Maestría.',
    category: 'ataque',
    rarity: 'épico',
    icon: '🔥',
    accent: '#F97316',
    maxStacks: 6,
    masteryBonus: 1,
    evolutionKiGrant: 26,
    healPct: 0.12,
    apply: (s) => {
      s.damageMult = Math.min(2.35, Number((s.damageMult + 0.12).toFixed(3)));
      s.bossSlayerBonus = Math.min(0.5, Number((s.bossSlayerBonus + 0.14).toFixed(3)));
      s.critChance = Math.min(0.55, Number((s.critChance + 0.04).toFixed(3)));
    },
  },
  {
    id: 'bless_tower_aegis',
    title: 'Égida del Guardián de Torre',
    desc: '+30 HP Máx., cura +20% HP, +1 Escudo, +5% Defensa y +1 Maestría.',
    category: 'defensa',
    rarity: 'épico',
    icon: '🛡️',
    accent: '#34D399',
    maxStacks: 6,
    masteryBonus: 1,
    evolutionKiGrant: 22,
    healPct: 0.2,
    apply: (s) => {
      s.maxHp += 30;
      s.hp = Math.min(s.maxHp, s.hp + 30);
      s.shieldCharges = Math.min(2, s.shieldCharges + 1);
      s.damageReduction = Math.min(0.34, Number((s.damageReduction + 0.05).toFixed(3)));
    },
  },
  {
    id: 'bless_sky_tempest',
    title: 'Tempestad Celestial (Dash 360°)',
    desc: '-14% Recarga Dash 360°, +12% Vel. Ataque/Mov. y Crítico garantizado tras Dash.',
    category: 'movilidad',
    rarity: 'legendario',
    icon: '⚡',
    accent: '#FACC15',
    maxStacks: 4,
    masteryBonus: 1,
    evolutionKiGrant: 24,
    healPct: 0.12,
    apply: (s) => {
      s.dashCooldownMult = Math.max(
        0.52,
        Number((s.dashCooldownMult * 0.86).toFixed(3))
      );
      s.dashDistanceMult = Math.min(
        1.38,
        Number((s.dashDistanceMult + 0.06).toFixed(3))
      );
      s.dashCritEnabled = true;
      s.attackRate = Math.min(2.55, Number((s.attackRate + 0.14).toFixed(3)));
      s.moveSpeed = Math.min(272, Math.round(s.moveSpeed * 1.07));
    },
  },
  {
    id: 'bless_awaken_ki',
    title: 'Despertar del Siguiente Piso',
    desc: '+45% Ki de evolución inmediato, +9% Crítico y +2 Maestría de Fase.',
    category: 'supervivencia',
    rarity: 'legendario',
    icon: '✨',
    accent: '#C084FC',
    maxStacks: 6,
    masteryBonus: 2,
    evolutionKiGrant: 45,
    healPct: 0.14,
    apply: (s) => {
      s.critChance = Math.min(0.58, Number((s.critChance + 0.09).toFixed(3)));
      s.critMult = Math.min(2.35, Number((s.critMult + 0.1).toFixed(3)));
    },
  },
  {
    id: 'bless_vampiric_climb',
    title: 'Pacto de Resistencia Ascendente',
    desc: '+3 HP al derrotar enemigos, +5% curación por piso, +5% Esquiva y +9% Daño.',
    category: 'supervivencia',
    rarity: 'raro',
    icon: '❤️‍🔥',
    accent: '#FB7185',
    maxStacks: 5,
    masteryBonus: 1,
    evolutionKiGrant: 22,
    healPct: 0.18,
    apply: (s) => {
      s.vampiricHeal = Math.min(9, s.vampiricHeal + 3);
      s.portalHealPct = Math.min(0.18, Number((s.portalHealPct + 0.05).toFixed(3)));
      s.dodgeChance = Math.min(0.24, Number((s.dodgeChance + 0.05).toFixed(3)));
      s.damageMult = Math.min(2.35, Number((s.damageMult + 0.09).toFixed(3)));
    },
  },
  {
    id: 'bless_elemental_crown',
    title: 'Corona Elemental & Verdugo',
    desc: 'Rayo en Cadena + Quemadura, +13% Daño vs Jefes y +12% Daño total.',
    category: 'elemental',
    rarity: 'épico',
    icon: '🌩️',
    accent: '#2DD4BF',
    maxStacks: 5,
    masteryBonus: 1,
    evolutionKiGrant: 26,
    healPct: 0.12,
    apply: (s) => {
      s.chainLightningLevel = Math.min(2, s.chainLightningLevel + 1);
      s.burnLevel += 1;
      s.bossSlayerBonus = Math.min(0.5, Number((s.bossSlayerBonus + 0.13).toFixed(3)));
      s.damageMult = Math.min(2.35, Number((s.damageMult + 0.12).toFixed(3)));
    },
  },
];

export function rollTowerBlessingChoices(
  playerCounts: Record<string, number>,
  count = 3
): TowerBlessingDef[] {
  const eligible = TOWER_BLESSINGS_CATALOG.filter(
    (b) => (playerCounts[b.id] || 0) < b.maxStacks
  );
  const pool = [...(eligible.length >= count ? eligible : TOWER_BLESSINGS_CATALOG)];
  const picked: TowerBlessingDef[] = [];
  while (picked.length < count && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}
