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
      color: '#38BDF8',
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
      color: '#38BDF8',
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
      label: '👥 Horda en Ascenso',
      shortRule: '+2 enemigos en el piso (HP -10%) · +28% carga de Ki de evolución',
      color: '#FB7185',
      enemySpeedMult: 1.0,
      playerSpeedMult: 1.04,
      extraEnemies: 2,
      timeLimitSec: 0,
      bonusRewardMult: 1.25,
      kiGainMult: 1.28,
      critBonus: 0,
      hasMeteors: false,
      enemyHpMult: 0.9,
      projSpeedMult: 1.0,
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

export function getTowerCheckpointStageIndex(
  floorNum: number,
  maxStageIdx: number
): number {
  const floor = Math.max(1, Math.floor(floorNum));
  if (maxStageIdx <= 0) return 0;
  if (floor >= 61) return Math.min(maxStageIdx, 3);
  if (floor >= 31) return Math.min(maxStageIdx, 2);
  if (floor >= 11) return Math.min(maxStageIdx, 1);
  return 0;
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
    desc: '+18% Daño total, +28% Ki de evolución y +1 Maestría de Fase.',
    category: 'ataque',
    rarity: 'épico',
    icon: '🔥',
    accent: '#F97316',
    maxStacks: 6,
    masteryBonus: 1,
    evolutionKiGrant: 28,
    healPct: 0.16,
    apply: (s) => {
      s.damageMult = Math.min(3.2, Number((s.damageMult + 0.18).toFixed(3)));
      s.critChance = Math.min(0.68, Number((s.critChance + 0.05).toFixed(3)));
    },
  },
  {
    id: 'bless_tower_aegis',
    title: 'Égida del Guardián de Torre',
    desc: '+45 HP Máx., cura +34% HP, +2 Escudos y +1 Maestría defensiva.',
    category: 'defensa',
    rarity: 'épico',
    icon: '🛡️',
    accent: '#38BDF8',
    maxStacks: 6,
    masteryBonus: 1,
    evolutionKiGrant: 22,
    healPct: 0.34,
    apply: (s) => {
      s.maxHp += 45;
      s.hp = Math.min(s.maxHp, s.hp + 45);
      s.shieldCharges += 2;
      s.damageReduction = Math.min(0.45, Number((s.damageReduction + 0.04).toFixed(3)));
    },
  },
  {
    id: 'bless_sky_tempest',
    title: 'Bendición Tempestad Celestial',
    desc: '+18% Vel. Ataque, +14% Vel. Movimiento y +1 Proyectil si aún puedes sumar.',
    category: 'movilidad',
    rarity: 'legendario',
    icon: '⚡',
    accent: '#FACC15',
    maxStacks: 4,
    masteryBonus: 1,
    evolutionKiGrant: 25,
    healPct: 0.18,
    apply: (s) => {
      s.attackRate = Math.min(3.1, Number((s.attackRate + 0.2).toFixed(3)));
      s.moveSpeed = Math.min(285, Math.round(s.moveSpeed * 1.1));
      if (s.multiShot < 3) s.multiShot += 1;
    },
  },
  {
    id: 'bless_awaken_ki',
    title: 'Despertar del Siguiente Piso',
    desc: '+50% Ki de evolución inmediato, +12% Crítico y +2 Maestría de Evolución.',
    category: 'supervivencia',
    rarity: 'legendario',
    icon: '✨',
    accent: '#C084FC',
    maxStacks: 6,
    masteryBonus: 2,
    evolutionKiGrant: 50,
    healPct: 0.2,
    apply: (s) => {
      s.critChance = Math.min(0.7, Number((s.critChance + 0.12).toFixed(3)));
      s.critMult = Math.min(2.6, Number((s.critMult + 0.14).toFixed(3)));
    },
  },
  {
    id: 'bless_vampiric_climb',
    title: 'Pacto de Sangre Ascendente',
    desc: '+4 HP al derrotar enemigos, +10% curación por piso y +12% Daño.',
    category: 'supervivencia',
    rarity: 'raro',
    icon: '❤️‍🔥',
    accent: '#FB7185',
    maxStacks: 5,
    masteryBonus: 1,
    evolutionKiGrant: 24,
    healPct: 0.26,
    apply: (s) => {
      s.vampiricHeal += 4;
      s.portalHealPct = Math.min(0.28, Number((s.portalHealPct + 0.08).toFixed(3)));
      s.damageMult = Math.min(3.2, Number((s.damageMult + 0.12).toFixed(3)));
    },
  },
  {
    id: 'bless_elemental_crown',
    title: 'Corona Elemental de la Torre',
    desc: 'Potencia Rayo en Cadena + Quemadura + +16% Daño y +1 Maestría.',
    category: 'elemental',
    rarity: 'épico',
    icon: '🌩️',
    accent: '#2DD4BF',
    maxStacks: 5,
    masteryBonus: 1,
    evolutionKiGrant: 30,
    healPct: 0.18,
    apply: (s) => {
      s.chainLightningLevel += 1;
      s.burnLevel += 1;
      s.damageMult = Math.min(3.2, Number((s.damageMult + 0.16).toFixed(3)));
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
