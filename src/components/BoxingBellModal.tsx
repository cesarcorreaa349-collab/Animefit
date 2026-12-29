import { useEffect, useRef, useState } from 'react';
import { Bell, Headphones, Volume2, VolumeX } from 'lucide-react';
import {
  playBoxingBellSingle,
  playBoxingBellTriple,
  playCountdownTone,
  setFocusAmbientVolume,
  startFocusAmbientNoise,
  stopFocusAmbientNoise,
} from '../utils/boxingBellAudio';
import { Modal } from './Modal';

interface BoxingBellModalProps {
  open: boolean;
  onClose: () => void;
}

export function BoxingBellModal({ open, onClose }: BoxingBellModalProps) {
  const [ambientOn, setAmbientOn] = useState(false);
  const [ambientVol, setAmbientVol] = useState(0.08);
  const [countdown, setCountdown] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearCountdown = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setCountdown(null);
  };

  useEffect(() => {
    if (!open) {
      clearCountdown();
    }
  }, [open]);

  useEffect(() => {
    return () => {
      clearCountdown();
      stopFocusAmbientNoise();
    };
  }, []);

  const handleToggleAmbient = () => {
    if (ambientOn) {
      stopFocusAmbientNoise();
      setAmbientOn(false);
    } else {
      const started = startFocusAmbientNoise(ambientVol);
      setAmbientOn(started);
    }
  };

  const handleVolumeChange = (next: number) => {
    setAmbientVol(next);
    if (ambientOn) setFocusAmbientVolume(next);
  };

  const handleStartCountdownBell = () => {
    clearCountdown();
    setCountdown(3);
    playCountdownTone(480, 0.14);
    let step = 3;
    timerRef.current = window.setInterval(() => {
      step -= 1;
      if (step > 0) {
        setCountdown(step);
        playCountdownTone(step === 1 ? 660 : 540, 0.14);
      } else {
        clearCountdown();
        playBoxingBellSingle();
      }
    }, 900);
  };

  return (
    <Modal open={open} title="Campana de Boxeo y Enfoque" onClose={onClose}>
      <div className="flex flex-col gap-3">
        {countdown !== null && (
          <div className="rounded-2xl bg-amber-500/20 border border-amber-400/70 py-5 text-center">
            <div className="text-[11px] font-black uppercase tracking-widest text-amber-200">
              ¡Prepárate!
            </div>
            <div className="text-5xl font-black text-white tabular-nums leading-none mt-1">
              {countdown}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => {
              clearCountdown();
              playBoxingBellSingle();
            }}
            className="min-h-[44px] rounded-xl bg-gradient-to-r from-[#E62129] to-[#B91C1C] border border-rose-400/50 text-white text-xs font-black inline-flex items-center justify-center gap-2 hover:brightness-110 transition"
          >
            <Bell className="w-4 h-4 text-yellow-200" />
            Campana de Inicio (1 toque)
          </button>

          <button
            type="button"
            onClick={handleStartCountdownBell}
            className="min-h-[44px] rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-100 text-xs font-black inline-flex items-center justify-center gap-2 hover:bg-amber-500/30 transition"
          >
            <Bell className="w-4 h-4" />
            Cuenta regresiva 3-2-1 + Campana
          </button>

          <button
            type="button"
            onClick={() => {
              clearCountdown();
              playBoxingBellTriple();
            }}
            className="min-h-[44px] rounded-xl bg-[#101420] border border-slate-500/60 text-slate-100 text-xs font-black inline-flex items-center justify-center gap-2 hover:border-amber-400/60 transition"
          >
            <Bell className="w-4 h-4 text-amber-300" />
            Campana Final de Round (Triple)
          </button>
        </div>

        <div className="rounded-xl bg-[#070910] border border-[#1E2538] p-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Headphones className="w-4 h-4 text-sky-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-black text-white truncate">
                  Sonido de enfoque (Brown Noise)
                </div>
                <div className="text-[10px] text-slate-400">
                  Ruido grave suave para concentrarte sin salir de la app
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleAmbient}
              className={`min-h-[34px] px-3 rounded-lg border text-[11px] font-black inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                ambientOn
                  ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                  : 'bg-[#10131D] border-[#252D40] text-slate-300'
              }`}
            >
              {ambientOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{ambientOn ? 'ON' : 'OFF'}</span>
            </button>
          </div>
          <label className="flex items-center gap-2 text-[10px] text-slate-400">
            <span>Volumen</span>
            <input
              type="range"
              min={0.02}
              max={0.22}
              step={0.01}
              value={ambientVol}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              className="flex-1 accent-sky-400"
            />
            <span className="tabular-nums w-8 text-right">{Math.round((ambientVol / 0.22) * 100)}%</span>
          </label>
          <p className="text-[9.5px] text-slate-500 leading-tight">
            El sonido continúa activo mientras entrenas hasta que lo apagues aquí o cierres la sesión.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] w-full rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-black text-[#F1F5F9]"
        >
          Listo
        </button>
      </div>
    </Modal>
  );
}
