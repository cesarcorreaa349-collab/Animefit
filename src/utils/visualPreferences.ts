import type { MainTab, UserProfile } from '../types/animefit';
import { getActiveCharacterStage } from './animefit';

export type VisualThemeMode =
  | 'warrior'
  | 'alignment'
  | 'classic'
  | 'cyber'
  | 'sakura'
  | 'golden'
  | 'eclipse'
  | 'obsidian'
  | 'custom';

export type SurfaceTone = 'midnight' | 'pitch' | 'slate';
export type ColorScheme = 'dark' | 'light';
export type GlowIntensity = 'soft' | 'normal' | 'vivid';
export type ParticleDensity = 'low' | 'normal' | 'high';
export type ParticleStyle = 'auto' | 'embers' | 'sparks' | 'petals' | 'stars';

export interface VisualPreferences {
  colorScheme: ColorScheme;
  themeMode: VisualThemeMode;
  customAccentHex: string;
  surfaceTone: SurfaceTone;
  glowIntensity: GlowIntensity;
  ambientParticles: boolean;
  particleDensity: ParticleDensity;
  particleStyle: ParticleStyle;
  vsBannerEnabled: boolean;
  speedLinesEnabled: boolean;
  avatarAurasEnabled: boolean;
  reducedMotion: boolean;
}

export const DEFAULT_VISUAL_PREFERENCES: VisualPreferences = {
  colorScheme: 'dark',
  themeMode: 'warrior',
  customAccentHex: '#E62129',
  surfaceTone: 'midnight',
  glowIntensity: 'normal',
  ambientParticles: true,
  particleDensity: 'normal',
  particleStyle: 'auto',
  vsBannerEnabled: true,
  speedLinesEnabled: true,
  avatarAurasEnabled: true,
  reducedMotion: false,
};

export interface ThemeModeOption {
  id: VisualThemeMode;
  label: string;
  shortDesc: string;
  swatchA: string;
  swatchB: string;
}

export const THEME_MODE_OPTIONS: ThemeModeOption[] = [
  {
    id: 'warrior',
    label: 'Aura Guerrero',
    shortDesc: 'Cambia según tu personaje y fase',
    swatchA: '#F97316',
    swatchB: '#FACC15',
  },
  {
    id: 'alignment',
    label: 'Alineación',
    shortDesc: 'Honor, Furia o Estrategia',
    swatchA: '#10B981',
    swatchB: '#38BDF8',
  },
  {
    id: 'classic',
    label: 'Clásico',
    shortDesc: 'Carmesí y dorado original',
    swatchA: '#E62129',
    swatchB: '#FACC15',
  },
  {
    id: 'cyber',
    label: 'Ciber Neón',
    shortDesc: 'Cian eléctrico y magenta',
    swatchA: '#06B6D4',
    swatchB: '#EC4899',
  },
  {
    id: 'sakura',
    label: 'Sakura',
    shortDesc: 'Cerezo nocturno y violeta',
    swatchA: '#FB7185',
    swatchB: '#C084FC',
  },
  {
    id: 'golden',
    label: 'Sol Dorado',
    shortDesc: 'Ámbar real de torneo',
    swatchA: '#F59E0B',
    swatchB: '#FEF08A',
  },
  {
    id: 'eclipse',
    label: 'Eclipse',
    shortDesc: 'Violeta astral e índigo',
    swatchA: '#8B5CF6',
    swatchB: '#38BDF8',
  },
  {
    id: 'obsidian',
    label: 'Obsidiana',
    shortDesc: 'Minimalista en acero limpio',
    swatchA: '#94A3B8',
    swatchB: '#E2E8F0',
  },
  {
    id: 'custom',
    label: 'Propio',
    shortDesc: 'Elegí tu propio color',
    swatchA: '#22D3EE',
    swatchB: '#A78BFA',
  },
];

export const CUSTOM_ACCENT_SWATCHES = [
  '#E62129',
  '#F97316',
  '#FACC15',
  '#10B981',
  '#06B6D4',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#F43F5E',
  '#94A3B8',
];

export const PARTICLE_STYLE_OPTIONS: Array<{
  id: ParticleStyle;
  label: string;
}> = [
  { id: 'auto', label: 'Auto' },
  { id: 'embers', label: 'Brasas' },
  { id: 'sparks', label: 'Chispas' },
  { id: 'petals', label: 'Pétalos' },
  { id: 'stars', label: 'Estrellas' },
];

const PREFS_KEY = 'animefit_visual_prefs_v1';
const EVENT_NAME = 'animefit:visual-prefs-changed';

const VALID_THEME_MODES = new Set<VisualThemeMode>([
  'warrior',
  'alignment',
  'classic',
  'cyber',
  'sakura',
  'golden',
  'eclipse',
  'obsidian',
  'custom',
]);

const VALID_SURFACE_TONES = new Set<SurfaceTone>(['midnight', 'pitch', 'slate']);
const VALID_GLOW_LEVELS = new Set<GlowIntensity>(['soft', 'normal', 'vivid']);
const VALID_DENSITIES = new Set<ParticleDensity>(['low', 'normal', 'high']);
const VALID_PARTICLE_STYLES = new Set<ParticleStyle>([
  'auto',
  'embers',
  'sparks',
  'petals',
  'stars',
]);

function normalizeHex(value: unknown, fallback = '#E62129'): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function loadVisualPreferences(): VisualPreferences {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_VISUAL_PREFERENCES };
  }
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_VISUAL_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<VisualPreferences>;
    return {
      colorScheme: parsed.colorScheme === 'light' ? 'light' : 'dark',
      themeMode:
        parsed.themeMode && VALID_THEME_MODES.has(parsed.themeMode)
          ? parsed.themeMode
          : DEFAULT_VISUAL_PREFERENCES.themeMode,
      customAccentHex: normalizeHex(
        parsed.customAccentHex,
        DEFAULT_VISUAL_PREFERENCES.customAccentHex
      ),
      surfaceTone:
        parsed.surfaceTone && VALID_SURFACE_TONES.has(parsed.surfaceTone)
          ? parsed.surfaceTone
          : DEFAULT_VISUAL_PREFERENCES.surfaceTone,
      glowIntensity:
        parsed.glowIntensity && VALID_GLOW_LEVELS.has(parsed.glowIntensity)
          ? parsed.glowIntensity
          : DEFAULT_VISUAL_PREFERENCES.glowIntensity,
      ambientParticles:
        typeof parsed.ambientParticles === 'boolean'
          ? parsed.ambientParticles
          : DEFAULT_VISUAL_PREFERENCES.ambientParticles,
      particleDensity:
        parsed.particleDensity && VALID_DENSITIES.has(parsed.particleDensity)
          ? parsed.particleDensity
          : DEFAULT_VISUAL_PREFERENCES.particleDensity,
      particleStyle:
        parsed.particleStyle && VALID_PARTICLE_STYLES.has(parsed.particleStyle)
          ? parsed.particleStyle
          : DEFAULT_VISUAL_PREFERENCES.particleStyle,
      vsBannerEnabled:
        typeof parsed.vsBannerEnabled === 'boolean'
          ? parsed.vsBannerEnabled
          : DEFAULT_VISUAL_PREFERENCES.vsBannerEnabled,
      speedLinesEnabled:
        typeof parsed.speedLinesEnabled === 'boolean'
          ? parsed.speedLinesEnabled
          : DEFAULT_VISUAL_PREFERENCES.speedLinesEnabled,
      avatarAurasEnabled:
        typeof parsed.avatarAurasEnabled === 'boolean'
          ? parsed.avatarAurasEnabled
          : DEFAULT_VISUAL_PREFERENCES.avatarAurasEnabled,
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean'
          ? parsed.reducedMotion
          : DEFAULT_VISUAL_PREFERENCES.reducedMotion,
    };
  } catch {
    return { ...DEFAULT_VISUAL_PREFERENCES };
  }
}

export function applyVisualPreferencesToDocument(prefs: VisualPreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const isLight = prefs.colorScheme === 'light';
  root.setAttribute('data-af-scheme', isLight ? 'light' : 'dark');
  root.classList.toggle('dark', !isLight);
  root.classList.toggle('light', isLight);
  root.setAttribute('data-af-surface', prefs.surfaceTone);
  root.setAttribute('data-af-glow', prefs.glowIntensity);
  root.setAttribute(
    'data-af-reduced-motion',
    prefs.reducedMotion ? 'true' : 'false'
  );
  root.setAttribute(
    'data-af-disable-auras',
    prefs.avatarAurasEnabled ? 'false' : 'true'
  );
}

export function saveVisualPreferences(next: VisualPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    applyVisualPreferencesToDocument(next);
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: next }));
  } catch {
    // ignore storage quota errors
  }
}

export function subscribeVisualPreferences(
  cb: (prefs: VisualPreferences) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (ev: Event) => {
    const detail = (ev as CustomEvent<VisualPreferences>).detail;
    if (detail) cb(detail);
    else cb(loadVisualPreferences());
  };
  window.addEventListener(EVENT_NAME, handler);
  return () => window.removeEventListener(EVENT_NAME, handler);
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = normalizeHex(hex).replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 230;
  const g = parseInt(clean.slice(2, 4), 16) || 33;
  const b = parseInt(clean.slice(4, 6), 16) || 41;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function shiftHueForSecondary(hex: string): string {
  const clean = normalizeHex(hex).replace('#', '');
  const r = (parseInt(clean.slice(0, 2), 16) || 230) / 255;
  const g = (parseInt(clean.slice(2, 4), 16) || 33) / 255;
  const b = (parseInt(clean.slice(4, 6), 16) || 41) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  const d = max - min;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  const h2 = (h + 44) % 360;
  const s2 = Math.min(0.95, Math.max(0.55, s));
  const l2 = Math.min(0.72, Math.max(0.56, l + 0.08));
  const c = (1 - Math.abs(2 * l2 - 1)) * s2;
  const x = c * (1 - Math.abs(((h2 / 60) % 2) - 1));
  const m = l2 - c / 2;
  let rr = 0;
  let gg = 0;
  let bb = 0;
  if (h2 < 60) [rr, gg, bb] = [c, x, 0];
  else if (h2 < 120) [rr, gg, bb] = [x, c, 0];
  else if (h2 < 180) [rr, gg, bb] = [0, c, x];
  else if (h2 < 240) [rr, gg, bb] = [0, x, c];
  else if (h2 < 300) [rr, gg, bb] = [x, 0, c];
  else [rr, gg, bb] = [c, 0, x];
  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(rr)}${toHex(gg)}${toHex(bb)}`.toUpperCase();
}

export function getGlowMultiplier(intensity: GlowIntensity): number {
  if (intensity === 'soft') return 0.55;
  if (intensity === 'vivid') return 1.45;
  return 1;
}

export function resolveActiveThemeAccent(
  user: UserProfile | null,
  mode: VisualThemeMode,
  options?: {
    customAccentHex?: string;
    glowIntensity?: GlowIntensity;
  }
): {
  accentHex: string;
  secondaryHex: string;
  glowSoft: string;
  glowStrong: string;
  glowSecondarySoft: string;
  label: string;
} {
  const mult = getGlowMultiplier(options?.glowIntensity || 'normal');
  const build = (
    accentHex: string,
    secondaryHex: string,
    baseSoft: number,
    baseStrong: number,
    label: string
  ) => ({
    accentHex,
    secondaryHex,
    glowSoft: hexToRgba(accentHex, Math.min(0.45, baseSoft * mult)),
    glowStrong: hexToRgba(accentHex, Math.min(0.75, baseStrong * mult)),
    glowSecondarySoft: hexToRgba(secondaryHex, Math.min(0.36, baseSoft * 0.78 * mult)),
    label,
  });

  if (mode === 'cyber') {
    return build('#06B6D4', '#EC4899', 0.17, 0.42, 'Ciber Neón');
  }
  if (mode === 'sakura') {
    return build('#FB7185', '#C084FC', 0.16, 0.38, 'Sakura Nocturno');
  }
  if (mode === 'golden') {
    return build('#F59E0B', '#FEF08A', 0.17, 0.42, 'Sol Dorado');
  }
  if (mode === 'eclipse') {
    return build('#8B5CF6', '#38BDF8', 0.17, 0.42, 'Eclipse Astral');
  }
  if (mode === 'obsidian') {
    return build('#94A3B8', '#E2E8F0', 0.11, 0.28, 'Obsidiana Minimal');
  }
  if (mode === 'custom') {
    const customHex = normalizeHex(options?.customAccentHex, '#22D3EE');
    return build(customHex, shiftHueForSecondary(customHex), 0.16, 0.4, 'Tema Propio');
  }

  if (!user || mode === 'classic') {
    return build('#E62129', '#FACC15', 0.14, 0.36, 'Clásico Carmesí');
  }

  if (mode === 'alignment') {
    const a = user.story?.alignment || { honor: 0, fury: 0, strategy: 0 };
    if (a.honor >= a.fury && a.honor >= a.strategy && a.honor > 0) {
      return build('#10B981', '#6EE7B7', 0.16, 0.38, 'Honor Esmeralda');
    }
    if (a.strategy >= a.honor && a.strategy >= a.fury && a.strategy > 0) {
      return build('#38BDF8', '#93C5FD', 0.16, 0.38, 'Estrategia Zafiro');
    }
    return build('#EF4444', '#FB923C', 0.17, 0.4, 'Furia Carmesí');
  }

  const st = getActiveCharacterStage(user);
  const auraHex = st.char.auraColor || '#E62129';
  return build(auraHex, '#FACC15', 0.15, 0.38, `Aura · ${st.char.name}`);
}

export function getAmbientParticlePalette(
  tab: MainTab,
  fallbackHex: string,
  secondaryHex = '#FACC15',
  styleOverride: ParticleStyle = 'auto',
  themeMode: VisualThemeMode = 'warrior'
): {
  colorA: string;
  colorB: string;
  kind: 'sparks' | 'embers' | 'gold' | 'mist' | 'petals' | 'stars';
} {
  if (styleOverride !== 'auto') {
    return {
      colorA: fallbackHex,
      colorB: secondaryHex,
      kind: styleOverride,
    };
  }

  if (themeMode === 'sakura') {
    return { colorA: '#FDA4AF', colorB: '#C084FC', kind: 'petals' };
  }
  if (themeMode === 'cyber') {
    return { colorA: '#22D3EE', colorB: '#F472B6', kind: 'sparks' };
  }
  if (themeMode === 'eclipse') {
    return { colorA: '#A78BFA', colorB: '#38BDF8', kind: 'stars' };
  }
  if (themeMode === 'golden') {
    return { colorA: '#FACC15', colorB: '#F59E0B', kind: 'gold' };
  }
  if (themeMode === 'obsidian') {
    return { colorA: '#CBD5E1', colorB: '#64748B', kind: 'mist' };
  }

  switch (tab) {
    case 'entrenar':
      return { colorA: '#F97316', colorB: '#FACC15', kind: 'sparks' };
    case 'historia':
      return { colorA: fallbackHex, colorB: '#2DD4BF', kind: 'embers' };
    case 'bodega':
      return { colorA: '#FACC15', colorB: '#FDE68A', kind: 'gold' };
    case 'tienda':
      return { colorA: '#F59E0B', colorB: '#38BDF8', kind: 'gold' };
    case 'pvp':
      return { colorA: '#FB7185', colorB: secondaryHex, kind: 'embers' };
    default:
      return { colorA: fallbackHex, colorB: secondaryHex, kind: 'mist' };
  }
}
