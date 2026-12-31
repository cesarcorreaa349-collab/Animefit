import { BatteryCharging, Check, X } from 'lucide-react';
import {
  getDeloadDaysRemaining,
  type DeloadModeState,
} from '../utils/deloadMode';
import { triggerHapticTap } from '../utils/haptics';

interface DeloadBannerCardProps {
  suggested: boolean;
  reason?: string;
  recommendation?: string;
  state: DeloadModeState;
  onActivate: (loadPct: 85 | 90) => void;
  onDeactivate: () => void;
}

export function DeloadBannerCard({
  suggested,
  reason,
  recommendation,
  state,
  onActivate,
  onDeactivate,
}: DeloadBannerCardProps) {
  if (!state.active && !suggested) return null;

  if (state.active) {
    const daysLeft = getDeloadDaysRemaining(state);
    return (
      <section className="rounded-2xl af-card border border-cyan-500/45 px-3.5 py-3 flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-cyan-400 flex items-center justify-center shrink-0">
              <BatteryCharging className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-extrabold af-primary-text">
                Semana de descarga activa · {daysLeft}{' '}
                {daysLeft === 1 ? 'día restante' : 'días restantes'}
              </div>
              <p className="text-[11px] af-muted-text leading-snug mt-0.5">
                Sugerimos {state.loadPct}% de carga y −1 serie en ejercicios de hoy. Tus rutinas originales no se modifican.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHapticTap();
              onDeactivate();
            }}
            className="min-h-[30px] px-2.5 rounded-lg af-control-surface text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0"
          >
            <X className="w-3 h-3" />
            Finalizar
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl af-card border border-amber-500/45 px-3.5 py-3 flex flex-col gap-2.5">
      <div className="flex items-start gap-2.5 min-w-0">
        <span className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-400 flex items-center justify-center shrink-0">
          <BatteryCharging className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <div className="text-xs font-extrabold af-primary-text">
            Sugerencia de semana de descarga (Deload)
          </div>
          <p className="text-[11px] af-muted-text leading-snug mt-0.5">
            {reason} {recommendation}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            triggerHapticTap();
            onActivate(90);
          }}
          className="af-crimson-btn min-h-[34px] px-3 rounded-xl text-white text-[11px] font-bold inline-flex items-center gap-1.5"
        >
          <Check className="w-3.5 h-3.5" />
          Activar descarga (−10% carga)
        </button>
        <button
          type="button"
          onClick={() => {
            triggerHapticTap();
            onActivate(85);
          }}
          className="min-h-[34px] px-3 rounded-xl af-control-surface text-[11px] font-bold"
        >
          Descarga suave (−15%)
        </button>
      </div>
    </section>
  );
}
