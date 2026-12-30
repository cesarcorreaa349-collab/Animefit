import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Moon, Palette, RotateCcw, Sparkles, Sun } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import {
  CUSTOM_ACCENT_SWATCHES,
  DEFAULT_VISUAL_PREFERENCES,
  PARTICLE_STYLE_OPTIONS,
  THEME_MODE_OPTIONS,
  loadVisualPreferences,
  resolveActiveThemeAccent,
  saveVisualPreferences,
  type GlowIntensity,
  type ParticleDensity,
  type SurfaceTone,
  type VisualPreferences,
} from '../utils/visualPreferences';

interface VisualPreferencesPanelProps {
  user: UserProfile;
}

export function VisualPreferencesPanel({ user }: VisualPreferencesPanelProps) {
  const [prefs, setPrefs] = useState<VisualPreferences>(() =>
    loadVisualPreferences()
  );
  const [expanded, setExpanded] = useState(false);

  const commit = (patch: Partial<VisualPreferences>) => {
    setPrefs((curr) => {
      const next: VisualPreferences = { ...curr, ...patch };
      saveVisualPreferences(next);
      return next;
    });
  };

  const resetDefaults = () => {
    const next: VisualPreferences = { ...DEFAULT_VISUAL_PREFERENCES };
    setPrefs(next);
    saveVisualPreferences(next);
  };

  const activeTheme = useMemo(
    () =>
      resolveActiveThemeAccent(user, prefs.themeMode, {
        customAccentHex: prefs.customAccentHex,
        glowIntensity: prefs.glowIntensity,
      }),
    [user, prefs.themeMode, prefs.customAccentHex, prefs.glowIntensity]
  );

  const currentOption = useMemo(
    () => THEME_MODE_OPTIONS.find((t) => t.id === prefs.themeMode),
    [prefs.themeMode]
  );

  return (
    <div className="mt-2.5 rounded-xl border border-[#1B1E26] bg-[#07080B] overflow-hidden text-left">
      {/* Compact Header / Live Theme Bar */}
      <div className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className="w-6 h-6 rounded-lg border border-white/15 shrink-0 flex items-center justify-center"
            style={{
              background: `linear-gradient(135deg, ${activeTheme.accentHex}, ${activeTheme.secondaryHex})`,
              boxShadow: `0 0 12px ${activeTheme.glowStrong}`,
            }}
          >
            <Palette className="w-3.5 h-3.5 text-black/85" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Estilo visual
              </span>
              <span
                className="text-[11px] font-black truncate"
                style={{ color: activeTheme.accentHex }}
              >
                {activeTheme.label}
              </span>
            </div>
            <div className="text-[10px] text-slate-500 truncate">
              {currentOption?.shortDesc || 'Personaliza colores, partículas y efectos'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              commit({
                colorScheme: prefs.colorScheme === 'light' ? 'dark' : 'light',
              })
            }
            className="min-h-[28px] px-2.5 rounded-lg text-[10px] font-black border border-[#242C3F] bg-[#101521] text-slate-200 hover:border-white/30 inline-flex items-center gap-1 transition-colors"
            title="Cambiar entre tema oscuro y claro"
          >
            {prefs.colorScheme === 'light' ? (
              <>
                <Sun className="w-3 h-3 text-amber-400" />
                <span>Claro</span>
              </>
            ) : (
              <>
                <Moon className="w-3 h-3 text-slate-300" />
                <span>Oscuro</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              commit({ ambientParticles: !prefs.ambientParticles })
            }
            className={`min-h-[28px] px-2.5 rounded-lg text-[10px] font-black border transition ${
              prefs.ambientParticles && !prefs.reducedMotion
                ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                : 'bg-[#0C1018] border-[#1D2433] text-slate-400'
            }`}
          >
            {prefs.ambientParticles && !prefs.reducedMotion
              ? '✨ Partículas'
              : '🔋 Ahorro'}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="min-h-[28px] px-2.5 rounded-lg text-[10px] font-black border border-[#242C3F] bg-[#101521] text-slate-200 hover:border-white/30 inline-flex items-center gap-1"
          >
            <span>{expanded ? 'Ocultar' : 'Personalizar'}</span>
            {expanded ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>
        </div>
      </div>

      {/* Quick Theme Swatch Row (always visible) */}
      <div className="px-3 pb-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {THEME_MODE_OPTIONS.map((theme) => {
          const active = prefs.themeMode === theme.id;
          const swatchA =
            theme.id === 'custom' ? prefs.customAccentHex : theme.swatchA;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => commit({ themeMode: theme.id })}
              className={`min-h-[30px] px-2.5 rounded-lg text-[10.5px] font-black border transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#151A26] text-white'
                  : 'bg-[#0C1018] border-[#1D2433] text-slate-400 hover:text-white'
              }`}
              style={
                active
                  ? {
                      borderColor: `${activeTheme.accentHex}CC`,
                      boxShadow: `0 0 12px ${activeTheme.glowSoft}`,
                    }
                  : undefined
              }
            >
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${swatchA}, ${theme.swatchB})`,
                }}
              />
              <span>{theme.label}</span>
            </button>
          );
        })}
      </div>

      {/* Custom Accent Picker (when themeMode === 'custom') */}
      {prefs.themeMode === 'custom' && (
        <div className="px-3 pb-2.5 pt-1 border-t border-[#1B1E26]/80 flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Color propio:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {CUSTOM_ACCENT_SWATCHES.map((hex) => {
              const selected =
                prefs.customAccentHex.toUpperCase() === hex.toUpperCase();
              return (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Color ${hex}`}
                  onClick={() =>
                    commit({ themeMode: 'custom', customAccentHex: hex })
                  }
                  className={`w-6 h-6 rounded-full border-2 transition ${
                    selected
                      ? 'border-white scale-110'
                      : 'border-white/20 hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              );
            })}
            <label
              title="Elegir otro color"
              className="w-6 h-6 rounded-full border border-dashed border-white/40 overflow-hidden cursor-pointer flex items-center justify-center bg-[#0C1018]"
            >
              <input
                type="color"
                value={prefs.customAccentHex}
                onChange={(e) =>
                  commit({
                    themeMode: 'custom',
                    customAccentHex: e.target.value,
                  })
                }
                className="w-8 h-8 cursor-pointer opacity-100 border-0 p-0 bg-transparent"
              />
            </label>
          </div>
        </div>
      )}

      {/* Expanded Visual Preferences */}
      {expanded && (
        <div className="px-3 pb-3 pt-2.5 border-t border-[#1B1E26] space-y-3 bg-[#090B10]">
          {/* Surface Tone & Glow */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Tono de fondo
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'midnight', label: 'Medianoche' },
                    { id: 'pitch', label: 'Negro OLED' },
                    { id: 'slate', label: 'Pizarra' },
                  ] as Array<{ id: SurfaceTone; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => commit({ surfaceTone: opt.id })}
                    className={`min-h-[30px] px-2 rounded-lg text-[10px] font-black border transition ${
                      prefs.surfaceTone === opt.id
                        ? 'bg-[#171E2E] border-white/50 text-white'
                        : 'bg-[#0C1018] border-[#1D2433] text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Intensidad de brillo
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'soft', label: 'Suave' },
                    { id: 'normal', label: 'Normal' },
                    { id: 'vivid', label: 'Intenso' },
                  ] as Array<{ id: GlowIntensity; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => commit({ glowIntensity: opt.id })}
                    className={`min-h-[30px] px-2 rounded-lg text-[10px] font-black border transition ${
                      prefs.glowIntensity === opt.id
                        ? 'bg-[#171E2E] border-white/50 text-white'
                        : 'bg-[#0C1018] border-[#1D2433] text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Particle Style & Density */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Partículas ambientales
              </span>
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'low', label: 'Baja' },
                    { id: 'normal', label: 'Media' },
                    { id: 'high', label: 'Alta' },
                  ] as Array<{ id: ParticleDensity; label: string }>
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    disabled={!prefs.ambientParticles || prefs.reducedMotion}
                    onClick={() => commit({ particleDensity: d.id })}
                    className={`min-h-[24px] px-2 rounded-md text-[9.5px] font-black border transition disabled:opacity-40 ${
                      prefs.particleDensity === d.id
                        ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                        : 'bg-[#0C1018] border-[#1D2433] text-slate-400'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {PARTICLE_STYLE_OPTIONS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  disabled={!prefs.ambientParticles || prefs.reducedMotion}
                  onClick={() => commit({ particleStyle: st.id })}
                  className={`min-h-[28px] px-1.5 rounded-lg text-[10px] font-black border transition truncate disabled:opacity-40 ${
                    prefs.particleStyle === st.id
                      ? 'bg-[#171E2E] border-white/50 text-white'
                      : 'bg-[#0C1018] border-[#1D2433] text-slate-400 hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Combat & Motion Toggles */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Efectos de combate y rendimiento
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  {
                    key: 'vsBannerEnabled',
                    label: 'Banner VS',
                    active: prefs.vsBannerEnabled,
                  },
                  {
                    key: 'speedLinesEnabled',
                    label: 'Líneas manga',
                    active: prefs.speedLinesEnabled,
                  },
                  {
                    key: 'avatarAurasEnabled',
                    label: 'Auras avatar',
                    active: prefs.avatarAurasEnabled,
                  },
                  {
                    key: 'reducedMotion',
                    label: 'Mov. reducido',
                    active: prefs.reducedMotion,
                  },
                ] as const
              ).map((item) => {
                const isOn = item.active;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => commit({ [item.key]: !isOn })}
                    className={`min-h-[32px] px-2 rounded-lg text-[10px] font-black border transition flex items-center justify-between gap-1 ${
                      item.key === 'reducedMotion'
                        ? isOn
                          ? 'bg-amber-500/15 border-amber-400/55 text-amber-200'
                          : 'bg-[#0C1018] border-[#1D2433] text-slate-400'
                        : isOn
                          ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                          : 'bg-[#0C1018] border-[#1D2433] text-slate-400'
                    }`}
                  >
                    <span className="truncate">{item.label}</span>
                    <span>{isOn ? 'ON' : 'OFF'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer reset */}
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#1B1E26]/80">
            <span className="text-[10px] text-slate-500">
              Se guarda automáticamente en este dispositivo.
            </span>
            <button
              type="button"
              onClick={resetDefaults}
              className="min-h-[26px] px-2.5 rounded-lg bg-[#101521] border border-[#242C3F] text-[10px] font-black text-slate-300 hover:text-white inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Restablecer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
