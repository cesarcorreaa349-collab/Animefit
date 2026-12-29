export type PvpIntroEffectId =
  | 'aura_burst'
  | 'speed_dash'
  | 'guard_stance'
  | 'titan_roar';

export type PvpKoEffectId =
  | 'crimson_slash'
  | 'golden_nova'
  | 'lightning_drop'
  | 'shadow_eclipse';

export interface PvpEffectOption<T extends string> {
  id: T;
  label: string;
  icon: string;
  description: string;
  colorHex: string;
  gradientClass: string;
}

export const PVP_INTRO_EFFECTS: PvpEffectOption<PvpIntroEffectId>[] = [
  {
    id: 'aura_burst',
    label: 'Estallido de Aura',
    icon: '🔥',
    description: 'Explosión energética circular al pisar la arena',
    colorHex: '#F97316',
    gradientClass: 'from-orange-500/35 via-amber-500/15 to-transparent',
  },
  {
    id: 'speed_dash',
    label: 'Entrada Relámpago',
    icon: '⚡',
    description: 'Destello veloz con líneas de impacto',
    colorHex: '#FACC15',
    gradientClass: 'from-yellow-400/35 via-sky-500/15 to-transparent',
  },
  {
    id: 'guard_stance',
    label: 'Postura de Hierro',
    icon: '🛡️',
    description: 'Escudo templado que marca respeto y control',
    colorHex: '#38BDF8',
    gradientClass: 'from-sky-400/35 via-indigo-500/15 to-transparent',
  },
  {
    id: 'titan_roar',
    label: 'Rugido de Titán',
    icon: '🦁',
    description: 'Onda carmesí intimidante antes del primer golpe',
    colorHex: '#EF4444',
    gradientClass: 'from-red-500/35 via-rose-600/15 to-transparent',
  },
];

export const PVP_KO_EFFECTS: PvpEffectOption<PvpKoEffectId>[] = [
  {
    id: 'crimson_slash',
    label: 'Corte Carmesí',
    icon: '⚔️',
    description: 'Remate rojo intenso de final épico',
    colorHex: '#EF4444',
    gradientClass: 'from-red-600/35 via-rose-500/20 to-[#07080B]',
  },
  {
    id: 'golden_nova',
    label: 'Nova Dorada',
    icon: '👑',
    description: 'Celebración triunfal con brillo de campeón',
    colorHex: '#FACC15',
    gradientClass: 'from-amber-400/35 via-yellow-500/20 to-[#07080B]',
  },
  {
    id: 'lightning_drop',
    label: 'Impacto del Rayo',
    icon: '🌩️',
    description: 'Descarga eléctrica que sella el K.O.',
    colorHex: '#38BDF8',
    gradientClass: 'from-sky-400/35 via-cyan-500/20 to-[#07080B]',
  },
  {
    id: 'shadow_eclipse',
    label: 'Eclipse Sombrío',
    icon: '🌑',
    description: 'Cierre oscuro y elegante con halo violeta',
    colorHex: '#A855F7',
    gradientClass: 'from-purple-500/35 via-fuchsia-500/20 to-[#07080B]',
  },
];

export const PVP_INTRO_PRESETS: string[] = [
  '¡Hoy no vine a entrenar, vine a ganar!',
  '¡Sube el ritmo, que esto va con todo!',
  '¡Sin excusas y sin bajar la guardia!',
  '¡Cada serie me preparó para este duelo!',
  '¡No te contengas, muéstrame tu máximo!',
  '¡El hierro no miente y la arena tampoco!',
];

export const PVP_KO_PRESETS: string[] = [
  '¡K.O. limpio! Buen combate.',
  '¡Disciplina y potencia hasta el final!',
  '¡Una victoria más para el historial!',
  '¡Entrenamiento cobrado en la arena!',
  '¡Gracias por la pelea, nos vemos en la revancha!',
  '¡Fin del round! ¿Otra?',
];

export interface PvpEntranceKoConfig {
  introPhrase: string;
  introEffect: PvpIntroEffectId;
  koPhrase: string;
  koEffect: PvpKoEffectId;
  speakOnStart: boolean;
  showOverlays: boolean;
}

export const DEFAULT_PVP_ENTRANCE_CONFIG: PvpEntranceKoConfig = {
  introPhrase: PVP_INTRO_PRESETS[0],
  introEffect: 'aura_burst',
  koPhrase: PVP_KO_PRESETS[0],
  koEffect: 'golden_nova',
  speakOnStart: true,
  showOverlays: true,
};

function getStorageKey(username: string): string {
  return `animefit_pvp_entrance_ko_v1_${(username || 'guest').trim().toLowerCase()}`;
}

function sanitizeText(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().slice(0, 64);
  return trimmed || fallback;
}

export function loadPvpEntranceConfig(username: string): PvpEntranceKoConfig {
  if (typeof window === 'undefined') return DEFAULT_PVP_ENTRANCE_CONFIG;
  try {
    const raw = window.localStorage.getItem(getStorageKey(username));
    if (!raw) return DEFAULT_PVP_ENTRANCE_CONFIG;
    const parsed = JSON.parse(raw) as Partial<PvpEntranceKoConfig>;
    const validIntro = new Set(PVP_INTRO_EFFECTS.map((e) => e.id));
    const validKo = new Set(PVP_KO_EFFECTS.map((e) => e.id));
    return {
      introPhrase: sanitizeText(parsed.introPhrase, DEFAULT_PVP_ENTRANCE_CONFIG.introPhrase),
      introEffect:
        parsed.introEffect && validIntro.has(parsed.introEffect)
          ? parsed.introEffect
          : DEFAULT_PVP_ENTRANCE_CONFIG.introEffect,
      koPhrase: sanitizeText(parsed.koPhrase, DEFAULT_PVP_ENTRANCE_CONFIG.koPhrase),
      koEffect:
        parsed.koEffect && validKo.has(parsed.koEffect)
          ? parsed.koEffect
          : DEFAULT_PVP_ENTRANCE_CONFIG.koEffect,
      speakOnStart:
        typeof parsed.speakOnStart === 'boolean'
          ? parsed.speakOnStart
          : DEFAULT_PVP_ENTRANCE_CONFIG.speakOnStart,
      showOverlays:
        typeof parsed.showOverlays === 'boolean'
          ? parsed.showOverlays
          : DEFAULT_PVP_ENTRANCE_CONFIG.showOverlays,
    };
  } catch {
    return DEFAULT_PVP_ENTRANCE_CONFIG;
  }
}

export function savePvpEntranceConfig(
  username: string,
  config: PvpEntranceKoConfig
): PvpEntranceKoConfig {
  const clean: PvpEntranceKoConfig = {
    introPhrase: sanitizeText(config.introPhrase, DEFAULT_PVP_ENTRANCE_CONFIG.introPhrase),
    introEffect: config.introEffect,
    koPhrase: sanitizeText(config.koPhrase, DEFAULT_PVP_ENTRANCE_CONFIG.koPhrase),
    koEffect: config.koEffect,
    speakOnStart: Boolean(config.speakOnStart),
    showOverlays: Boolean(config.showOverlays),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(getStorageKey(username), JSON.stringify(clean));
    } catch {
      // ignore storage errors
    }
  }
  return clean;
}

export function getIntroEffectOption(
  id: PvpIntroEffectId
): PvpEffectOption<PvpIntroEffectId> {
  return PVP_INTRO_EFFECTS.find((e) => e.id === id) || PVP_INTRO_EFFECTS[0];
}

export function getKoEffectOption(id: PvpKoEffectId): PvpEffectOption<PvpKoEffectId> {
  return PVP_KO_EFFECTS.find((e) => e.id === id) || PVP_KO_EFFECTS[0];
}
