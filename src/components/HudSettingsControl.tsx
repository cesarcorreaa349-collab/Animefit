import { useState } from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import {
  DEFAULT_HUD_PREFERENCES,
  HUD_SCALE_LABELS,
  type HudScalePreset,
  useHudPreferences,
} from '../utils/hudPreferences';

interface HudSettingsButtonProps {
  compact?: boolean;
  showCameraSlider?: boolean;
  className?: string;
  label?: string;
}

export function HudSettingsButton({
  compact = false,
  showCameraSlider = true,
  className = '',
  label = 'Controles',
}: HudSettingsButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        title="Ajustar tamaño y sensibilidad de controles"
        aria-label="Ajustar tamaño y sensibilidad de controles"
        className={
          className ||
          (compact
            ? 'w-7 h-7 sm:w-8 sm:h-8 portrait:w-6 portrait:h-6 rounded-full bg-[#090D16]/90 border border-[#384660] hover:border-teal-400 text-slate-200 flex items-center justify-center transition-colors'
            : 'min-h-[38px] px-3 rounded-xl bg-[#0D111A] border border-[#242C3D] hover:border-teal-400/70 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 transition-colors')
        }
      >
        <SlidersHorizontal className={compact ? 'w-3.5 h-3.5' : 'w-3.5 h-3.5 text-teal-300'} />
        {!compact && <span>{label}</span>}
      </button>

      {open && (
        <HudSettingsModal
          showCameraSlider={showCameraSlider}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

interface HudSettingsModalProps {
  showCameraSlider?: boolean;
  onClose: () => void;
}

export function HudSettingsModal({
  showCameraSlider = true,
  onClose,
}: HudSettingsModalProps) {
  const { prefs, updatePrefs, resetPrefs } = useHudPreferences();

  const modalContent = (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[135] bg-[#03050A]/88 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#283348] bg-[#080B13] p-4 sm:p-5 space-y-4 shadow-2xl my-auto">
        <div className="flex items-center justify-between gap-2 border-b border-[#182030] pb-2.5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-teal-300 shrink-0" />
            <h3 className="text-sm font-black text-white">
              Ajustes Cómodos de HUD
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-[#111726] border border-[#232D42] text-slate-300 hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Escala de HUD y botones */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-extrabold text-slate-200">
              Tamaño de controles y HUD
            </span>
            <span className="text-[11px] font-black text-teal-300">
              {HUD_SCALE_LABELS[prefs.hudScale]}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(['compact', 'normal', 'large'] as HudScalePreset[]).map((preset) => {
              const active = prefs.hudScale === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updatePrefs({ hudScale: preset })}
                  className={`min-h-[38px] rounded-xl border text-xs font-black transition-all ${
                    active
                      ? 'bg-teal-500/20 border-teal-400 text-teal-200 shadow-[0_0_12px_rgba(45,212,191,0.22)]'
                      : 'bg-[#0C101B] border-[#1D2638] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {HUD_SCALE_LABELS[preset]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sensibilidad de Joystick */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-extrabold text-slate-200">
              Sensibilidad del Joystick
            </span>
            <span className="text-[11px] font-black text-amber-300 tabular-nums">
              {prefs.joystickSensitivity.toFixed(2)}×
            </span>
          </div>
          <input
            type="range"
            min={0.75}
            max={1.4}
            step={0.05}
            value={prefs.joystickSensitivity}
            onChange={(e) =>
              updatePrefs({ joystickSensitivity: Number(e.target.value) })
            }
            className="w-full accent-teal-400 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-500 font-semibold">
            <span>Suave (0.75×)</span>
            <span>Estándar (1.00×)</span>
            <span>Ágil (1.40×)</span>
          </div>
        </div>

        {/* Sensibilidad de Cámara */}
        {showCameraSlider && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-slate-200">
                Sensibilidad de Cámara (PvP 3D)
              </span>
              <span className="text-[11px] font-black text-amber-300 tabular-nums">
                {prefs.cameraSensitivity.toFixed(2)}×
              </span>
            </div>
            <input
              type="range"
              min={0.75}
              max={1.4}
              step={0.05}
              value={prefs.cameraSensitivity}
              onChange={(e) =>
                updatePrefs({ cameraSensitivity: Number(e.target.value) })
              }
              className="w-full accent-teal-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-semibold">
              <span>Suave (0.75×)</span>
              <span>Estándar (1.00×)</span>
              <span>Rápida (1.40×)</span>
            </div>
          </div>
        )}

        <p className="text-[11px] text-slate-400 leading-snug">
          Se guarda automáticamente en este dispositivo sin modificar tu progreso ni tus récords.
        </p>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            disabled={
              prefs.hudScale === DEFAULT_HUD_PREFERENCES.hudScale &&
              Math.abs(
                prefs.joystickSensitivity -
                  DEFAULT_HUD_PREFERENCES.joystickSensitivity
              ) < 0.01 &&
              Math.abs(
                prefs.cameraSensitivity -
                  DEFAULT_HUD_PREFERENCES.cameraSensitivity
              ) < 0.01
            }
            onClick={resetPrefs}
            className="min-h-[40px] px-3 rounded-xl bg-[#0F1420] border border-[#222B3E] text-xs font-bold text-slate-300 hover:text-white disabled:opacity-45 inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restablecer
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[40px] rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-black"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
