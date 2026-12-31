import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Volume2, VolumeX, X } from 'lucide-react';
import { triggerHapticTap } from '../utils/haptics';

interface RestFocusModalProps {
  open: boolean;
  onClose: () => void;
  restRemaining: string;
  restMsLeft: number;
  restTotalMs: number;
  nextExerciseName: string | null;
  nextSetPreview: string | null;
  restSoundEnabled: boolean;
  onToggleSound: () => void;
  onExtend: (sec: number) => void;
  onSkip: () => void;
}

const BREATH_CYCLE_SEC = 10; // 4s inhale · 2s hold · 4s exhale

function getBreathCue(elapsedSec: number): {
  phase: 'inhale' | 'hold' | 'exhale';
  label: string;
  scale: number;
} {
  const t = ((elapsedSec % BREATH_CYCLE_SEC) + BREATH_CYCLE_SEC) % BREATH_CYCLE_SEC;
  if (t < 4) {
    const p = t / 4;
    return {
      phase: 'inhale',
      label: 'Inhala despacio',
      scale: 0.78 + 0.24 * p,
    };
  }
  if (t < 6) {
    return {
      phase: 'hold',
      label: 'Mantén',
      scale: 1.02,
    };
  }
  const p = (t - 6) / 4;
  return {
    phase: 'exhale',
    label: 'Exhala suave',
    scale: 1.02 - 0.24 * p,
  };
}

export function RestFocusModal({
  open,
  onClose,
  restRemaining,
  restMsLeft,
  restTotalMs,
  nextExerciseName,
  nextSetPreview,
  restSoundEnabled,
  onToggleSound,
  onExtend,
  onSkip,
}: RestFocusModalProps) {
  const [elapsedBreathSec, setElapsedBreathSec] = useState(0);

  useEffect(() => {
    if (!open) return;
    setElapsedBreathSec(0);
    const start = Date.now();
    const id = window.setInterval(() => {
      setElapsedBreathSec((Date.now() - start) / 1000);
    }, 120);
    return () => window.clearInterval(id);
  }, [open]);

  const progress = useMemo(() => {
    if (restTotalMs <= 0) return 0;
    return Math.min(1, Math.max(0, restMsLeft / restTotalMs));
  }, [restMsLeft, restTotalMs]);

  const breath = getBreathCue(elapsedBreathSec);

  if (!open) return null;

  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const overlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Descanso en enfoque"
      className="fixed inset-0 z-[90] flex flex-col justify-between bg-[#090B10]/96 dark:bg-[#090B10]/96 backdrop-blur-md px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] af-modal-backdrop af-rest-focus-surface"
    >
      {/* Top Row */}
      <div className="flex items-center justify-between gap-3 max-w-md w-full mx-auto">
        <span className="text-xs font-semibold text-[#94A3B8] af-muted-text">
          Descanso en enfoque
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              triggerHapticTap();
              onToggleSound();
            }}
            aria-label={restSoundEnabled ? 'Silenciar sonido' : 'Activar sonido'}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#10141E] border border-white/10 text-[#E2E8F0] inline-flex items-center justify-center transition-colors af-control-surface"
          >
            {restSoundEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar pantalla de enfoque"
            className="min-h-[40px] px-3 rounded-xl bg-[#10141E] border border-white/10 text-xs font-semibold text-[#E2E8F0] inline-flex items-center gap-1.5 transition-colors af-control-surface"
          >
            <X className="w-4 h-4" />
            <span>Cerrar</span>
          </button>
        </div>
      </div>

      {/* Center Breathing Ring & Large Clock */}
      <div className="flex flex-col items-center justify-center gap-6 my-auto">
        <div className="relative w-60 h-60 flex items-center justify-center">
          {/* Calm breathing aura circle (compositor transform only) */}
          <div
            aria-hidden="true"
            className="w-44 h-44 rounded-full bg-[#E62129]/12 border border-[#E62129]/25 transition-transform duration-150 ease-out"
            style={{
              transform: `scale(${breath.scale.toFixed(3)})`,
            }}
          />

          {/* Progress ring SVG */}
          <svg
            viewBox="0 0 240 240"
            className="absolute inset-0 w-full h-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="120"
              cy="120"
              r={radius}
              fill="none"
              stroke="rgba(148,163,184,0.16)"
              strokeWidth="6"
            />
            <circle
              cx="120"
              cy="120"
              r={radius}
              fill="none"
              stroke="#E62129"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>

          {/* Time & Breath Cue */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <span className="text-5xl font-bold text-[#F8FAFC] tabular-nums tracking-tight af-primary-text">
              {restRemaining}
            </span>
            <span className="mt-2 text-xs font-semibold text-[#94A3B8] af-muted-text">
              {restMsLeft > 0 ? breath.label : 'Listo para seguir'}
            </span>
          </div>
        </div>

        {/* Next exercise preview */}
        {nextExerciseName && (
          <div className="max-w-sm w-full text-center space-y-1 px-3">
            <div className="text-xs text-[#94A3B8] af-muted-text">Siguiente</div>
            <div className="text-base font-bold text-[#F8FAFC] leading-snug af-primary-text">
              {nextExerciseName}
            </div>
            {nextSetPreview && (
              <div className="text-xs font-medium text-[#CBD5E1] tabular-nums af-muted-text">
                {nextSetPreview}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Action Controls */}
      <div className="max-w-sm w-full mx-auto flex flex-col gap-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              triggerHapticTap();
              onExtend(15);
            }}
            className="min-h-[46px] rounded-xl bg-[#10141E] border border-white/10 text-sm font-semibold text-[#F1F5F9] tabular-nums transition-colors af-control-surface"
          >
            +15 s
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHapticTap();
              onExtend(30);
            }}
            className="min-h-[46px] rounded-xl bg-[#10141E] border border-white/10 text-sm font-semibold text-[#F1F5F9] tabular-nums transition-colors af-control-surface"
          >
            +30 s
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            triggerHapticTap();
            onSkip();
            onClose();
          }}
          className="min-h-[48px] rounded-xl af-crimson-btn text-sm font-semibold text-white"
        >
          {restMsLeft > 0 ? 'Saltar descanso' : 'Continuar entrenando'}
        </button>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(overlay, document.body);
  }
  return overlay;
}
