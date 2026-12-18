import { useCallback, useEffect, useState } from 'react';

export type HudScalePreset = 'compact' | 'normal' | 'large';

export interface HudPreferences {
  hudScale: HudScalePreset;
  joystickSensitivity: number;
  cameraSensitivity: number;
}

const HUD_PREFS_STORAGE_KEY = 'animefit_hud_prefs_v1';
const HUD_PREFS_EVENT = 'animefit_hud_prefs_changed';

export const DEFAULT_HUD_PREFERENCES: HudPreferences = {
  hudScale: 'normal',
  joystickSensitivity: 1.0,
  cameraSensitivity: 1.0,
};

export const HUD_SCALE_FACTORS: Record<HudScalePreset, number> = {
  compact: 0.86,
  normal: 1.0,
  large: 1.14,
};

export const HUD_SCALE_LABELS: Record<HudScalePreset, string> = {
  compact: 'Compacto',
  normal: 'Normal',
  large: 'Amplio',
};

function clampSens(val: unknown, fallback = 1.0): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0.75, Math.min(1.4, Math.round(n * 20) / 20));
}

export function loadHudPreferences(): HudPreferences {
  if (typeof window === 'undefined') return DEFAULT_HUD_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(HUD_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_HUD_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<HudPreferences>;
    const hudScale: HudScalePreset =
      parsed.hudScale === 'compact' ||
      parsed.hudScale === 'normal' ||
      parsed.hudScale === 'large'
        ? parsed.hudScale
        : 'normal';
    return {
      hudScale,
      joystickSensitivity: clampSens(parsed.joystickSensitivity, 1.0),
      cameraSensitivity: clampSens(parsed.cameraSensitivity, 1.0),
    };
  } catch {
    return DEFAULT_HUD_PREFERENCES;
  }
}

export function saveHudPreferences(next: HudPreferences): HudPreferences {
  const normalized: HudPreferences = {
    hudScale:
      next.hudScale === 'compact' ||
      next.hudScale === 'normal' ||
      next.hudScale === 'large'
        ? next.hudScale
        : 'normal',
    joystickSensitivity: clampSens(next.joystickSensitivity, 1.0),
    cameraSensitivity: clampSens(next.cameraSensitivity, 1.0),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HUD_PREFS_STORAGE_KEY, JSON.stringify(normalized));
      window.dispatchEvent(new CustomEvent(HUD_PREFS_EVENT, { detail: normalized }));
    } catch {
      // ignore storage errors cleanly
    }
  }
  return normalized;
}

export function useHudPreferences(): {
  prefs: HudPreferences;
  updatePrefs: (patch: Partial<HudPreferences>) => void;
  resetPrefs: () => void;
  hudScaleFactor: number;
} {
  const [prefs, setPrefs] = useState<HudPreferences>(() => loadHudPreferences());

  useEffect(() => {
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<HudPreferences>).detail;
      if (detail) {
        setPrefs(detail);
      } else {
        setPrefs(loadHudPreferences());
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === HUD_PREFS_STORAGE_KEY) {
        setPrefs(loadHudPreferences());
      }
    };
    window.addEventListener(HUD_PREFS_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(HUD_PREFS_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const updatePrefs = useCallback((patch: Partial<HudPreferences>) => {
    setPrefs((curr) => {
      const merged = saveHudPreferences({ ...curr, ...patch });
      return merged;
    });
  }, []);

  const resetPrefs = useCallback(() => {
    setPrefs(saveHudPreferences(DEFAULT_HUD_PREFERENCES));
  }, []);

  return {
    prefs,
    updatePrefs,
    resetPrefs,
    hudScaleFactor: HUD_SCALE_FACTORS[prefs.hudScale],
  };
}
