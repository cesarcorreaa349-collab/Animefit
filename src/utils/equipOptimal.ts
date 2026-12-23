import {
  ACCESSORY_SLOT_ORDER,
  getAccessoryById,
  getAccessoryMasteryLevel,
  getAccessorySlotKey,
  getEffectiveAccessoryStats,
  getOwnedAccessoryIds,
} from '../data/accessoriesCatalog';
import type { AccessoryStats, UserProfile } from '../types/animefit';

export type OptimalBuildGoal = 'atk' | 'tank' | 'crit';

export const OPTIMAL_BUILD_LABELS: Record<OptimalBuildGoal, { label: string; icon: string; desc: string }> = {
  atk: { label: 'ATK', icon: '⚔️', desc: 'Prioriza ataque y daño' },
  tank: { label: 'HP / DEF', icon: '🛡️', desc: 'Prioriza vida, defensa y escudo' },
  crit: { label: 'Crít', icon: '💥', desc: 'Prioriza crítico, cadencia y Ki' },
};

export function scoreStatsForGoal(stats: AccessoryStats, goal: OptimalBuildGoal): number {
  const atk = stats.atk || 0;
  const hp = stats.hp || 0;
  const def = stats.def || 0;
  const crit = stats.critPct || 0;
  const spd = stats.atkSpeedPct || 0;
  const cd = stats.cooldownPct || 0;
  const ki = stats.kiBonus || 0;
  const shield = stats.roomShield || 0;
  const heal = stats.roomHealPct || 0;
  const wave = stats.roomWaveDmgPct || 0;

  if (goal === 'tank') {
    return hp * 0.45 + def * 3.5 + shield * 6 + heal * 3 + atk * 0.3;
  }
  if (goal === 'crit') {
    return crit * 6 + spd * 2.5 + cd * 2.5 + ki * 2 + atk * 1.1;
  }
  return atk * 3.2 + crit * 3.2 + spd * 2 + wave * 1.6 + ki * 0.8;
}

export function computeOptimalAccessoryIds(user: UserProfile, goal: OptimalBuildGoal): string[] {
  const ownedIds = getOwnedAccessoryIds(user);
  const currentEq = user.equippedAccessories || {};
  const toEquip: string[] = [];

  for (const slot of ACCESSORY_SLOT_ORDER) {
    const slotKey = getAccessorySlotKey(slot);
    const candidates = ownedIds
      .map((id) => getAccessoryById(id))
      .filter((def): def is NonNullable<typeof def> => Boolean(def && def.slot === slot));
    if (candidates.length === 0) continue;

    let best = candidates[0];
    let bestScore = scoreStatsForGoal(
      getEffectiveAccessoryStats(best, getAccessoryMasteryLevel(user, best.id)),
      goal
    );
    for (let i = 1; i < candidates.length; i += 1) {
      const c = candidates[i];
      const sc = scoreStatsForGoal(
        getEffectiveAccessoryStats(c, getAccessoryMasteryLevel(user, c.id)),
        goal
      );
      if (sc > bestScore) {
        bestScore = sc;
        best = c;
      }
    }
    if (currentEq[slotKey] !== best.id) {
      toEquip.push(best.id);
    }
  }
  return toEquip;
}
