export interface RealLifeEquivalenceItem {
  id: string;
  emoji: string;
  singular: string;
  plural: string;
  weightKg: number;
}

export const REAL_LIFE_OBJECTS: RealLifeEquivalenceItem[] = [
  { id: 'bike', emoji: '🏍️', singular: 'moto', plural: 'motos', weightKg: 200 },
  { id: 'bear', emoji: '🐻', singular: 'oso grizzly', plural: 'osos grizzly', weightKg: 350 },
  { id: 'piano', emoji: '🎹', singular: 'piano de cola', plural: 'pianos de cola', weightKg: 480 },
  { id: 'car', emoji: '🚗', singular: 'auto compacto', plural: 'autos compactos', weightKg: 1200 },
  { id: 'hippo', emoji: '🦛', singular: 'hipopótamo', plural: 'hipopótamos', weightKg: 1800 },
  { id: 'elephant', emoji: '🐘', singular: 'elefante', plural: 'elefantes', weightKg: 5000 },
  { id: 'trex', emoji: '🦖', singular: 'T-Rex', plural: 'T-Rex', weightKg: 8000 },
  { id: 'bus', emoji: '🚌', singular: 'autobús escolar', plural: 'autobuses escolares', weightKg: 11000 },
  { id: 'whale', emoji: '🐋', singular: 'ballena azul', plural: 'ballenas azules', weightKg: 140000 },
];

export interface EquivalenceResult {
  item: RealLifeEquivalenceItem;
  count: number;
  formattedCount: string;
  phrase: string;
}

export function formatEquivalenceCount(count: number): string {
  if (count >= 100) return Math.round(count).toLocaleString('es-ES');
  if (count >= 10) return count.toFixed(1).replace(/\.0$/, '');
  return count.toFixed(2).replace(/\.?0+$/, '');
}

export function pickBestEquivalence(volumeKg: number): EquivalenceResult {
  const safe = Math.max(0, Number(volumeKg) || 0);
  if (safe <= 0) {
    const item = REAL_LIFE_OBJECTS[0];
    return { item, count: 0, formattedCount: '0', phrase: `0 ${item.plural}` };
  }

  // Pick the largest object where count >= 0.8 (or fallback to smallest)
  let picked = REAL_LIFE_OBJECTS[0];
  for (const obj of REAL_LIFE_OBJECTS) {
    if (safe / obj.weightKg >= 0.8) {
      picked = obj;
    }
  }
  const count = safe / picked.weightKg;
  const formattedCount = formatEquivalenceCount(count);
  const label = Math.abs(count - 1) < 0.08 ? picked.singular : picked.plural;
  return {
    item: picked,
    count,
    formattedCount,
    phrase: `${formattedCount} ${label}`,
  };
}

export function getEquivalenceComparisons(volumeKg: number, limit = 3): EquivalenceResult[] {
  const safe = Math.max(0, Number(volumeKg) || 0);
  if (safe <= 0) return [];
  const best = pickBestEquivalence(safe);
  const bestIdx = REAL_LIFE_OBJECTS.findIndex((o) => o.id === best.item.id);
  const indices = new Set<number>([bestIdx]);
  if (bestIdx - 1 >= 0) indices.add(bestIdx - 1);
  if (bestIdx + 1 < REAL_LIFE_OBJECTS.length) indices.add(bestIdx + 1);
  if (indices.size < limit && bestIdx - 2 >= 0) indices.add(bestIdx - 2);
  if (indices.size < limit && bestIdx + 2 < REAL_LIFE_OBJECTS.length) indices.add(bestIdx + 2);

  return Array.from(indices)
    .sort((a, b) => a - b)
    .slice(0, limit)
    .map((idx) => {
      const item = REAL_LIFE_OBJECTS[idx];
      const count = safe / item.weightKg;
      const formattedCount = formatEquivalenceCount(count);
      const label = Math.abs(count - 1) < 0.08 ? item.singular : item.plural;
      return {
        item,
        count,
        formattedCount,
        phrase: `${formattedCount} ${label}`,
      };
    });
}
