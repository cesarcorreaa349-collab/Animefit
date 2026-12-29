export interface CharacterMasteryEntry {
  charId: string;
  wins: number;
  losses: number;
  damageDealt: number;
  bestHit: number;
  lastPlayedIso: string;
}

export type MasteryTierId = 'novice' | 'apprentice' | 'veteran' | 'master';

export interface MasteryTierMeta {
  id: MasteryTierId;
  label: string;
  icon: string;
  colorHex: string;
  minWins: number;
  nextWins: number | null;
}

const TIERS: MasteryTierMeta[] = [
  { id: 'novice', label: 'Novato', icon: '🥋', colorHex: '#94A3B8', minWins: 0, nextWins: 3 },
  { id: 'apprentice', label: 'Aprendiz', icon: '⚔️', colorHex: '#38BDF8', minWins: 3, nextWins: 10 },
  { id: 'veteran', label: 'Veterano', icon: '🔥', colorHex: '#F97316', minWins: 10, nextWins: 25 },
  { id: 'master', label: 'Maestro', icon: '👑', colorHex: '#FACC15', minWins: 25, nextWins: null },
];

function getMasteryKey(username: string): string {
  return `animefit_char_mastery_v1_${(username || 'guest').trim().toLowerCase()}`;
}

export function loadCharacterMasteryMap(
  username: string
): Record<string, CharacterMasteryEntry> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(getMasteryKey(username));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, CharacterMasteryEntry>;
  } catch {
    return {};
  }
}

export function recordCharacterMastery(
  username: string,
  payload: {
    charId: string;
    won: boolean;
    damageDealt?: number;
    bestHit?: number;
  }
): Record<string, CharacterMasteryEntry> {
  const map = loadCharacterMasteryMap(username);
  const key = (payload.charId || 'goku').toLowerCase();
  const prev = map[key] || {
    charId: key,
    wins: 0,
    losses: 0,
    damageDealt: 0,
    bestHit: 0,
    lastPlayedIso: new Date().toISOString(),
  };
  const next: CharacterMasteryEntry = {
    charId: key,
    wins: prev.wins + (payload.won ? 1 : 0),
    losses: prev.losses + (payload.won ? 0 : 1),
    damageDealt: prev.damageDealt + Math.max(0, Math.round(payload.damageDealt || 0)),
    bestHit: Math.max(prev.bestHit, Math.round(payload.bestHit || 0)),
    lastPlayedIso: new Date().toISOString(),
  };
  const updated = { ...map, [key]: next };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(getMasteryKey(username), JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  }
  return updated;
}

export function getMasteryTier(wins: number): MasteryTierMeta {
  let out = TIERS[0];
  for (const tier of TIERS) {
    if (wins >= tier.minWins) out = tier;
  }
  return out;
}

export function getSortedMasteryList(
  username: string
): CharacterMasteryEntry[] {
  const map = loadCharacterMasteryMap(username);
  return Object.values(map).sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    return b.damageDealt - a.damageDealt;
  });
}
