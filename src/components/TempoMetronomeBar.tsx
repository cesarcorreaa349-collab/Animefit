import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { TEMPO_PRESETS, type TempoPreset } from '../utils/trainingTools';

interface TempoMetronomeBarProps {
  soundEnabled: boolean;
}

function playSoftTick(freq: number): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.07);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 120);
  } catch {
    // ignore audio errors
  }
}

export function TempoMetronomeBar({ soundEnabled }: TempoMetronomeBarProps) {
  const [preset, setPreset] = useState<TempoPreset>(TEMPO_PRESETS[0]);
  const [running, setRunning] = useState(false);
  const [muteLocal, setMuteLocal] = useState(false);
  const [tickSec, setTickSec] = useState(0);
  const [reps, setReps] = useState(0);
  const prevPhaseRef = useRef<string>('');

  const cycleTotal = preset.downSec + preset.pauseSec + preset.upSec;
  const phaseSec = cycleTotal > 0 ? tickSec % cycleTotal : 0;

  let phaseLabel = 'Baja';
  let phaseColor = 'bg-[#38BDF8]';
  let phaseFreq = 392;
  if (phaseSec >= preset.downSec && phaseSec < preset.downSec + preset.pauseSec) {
    phaseLabel = 'Pausa';
    phaseColor = 'bg-[#FACC15]';
    phaseFreq = 523;
  } else if (phaseSec >= preset.downSec + preset.pauseSec) {
    phaseLabel = 'Sube';
    phaseColor = 'bg-[#22C55E]';
    phaseFreq = 659;
  }

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setTickSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!running) {
      prevPhaseRef.current = '';
      return;
    }
    if (tickSec > 0 && tickSec % cycleTotal === 0) {
      setReps((r) => r + 1);
    }
    if (prevPhaseRef.current !== phaseLabel) {
      prevPhaseRef.current = phaseLabel;
      if (soundEnabled && !muteLocal) {
        playSoftTick(phaseFreq);
      }
    }
  }, [running, tickSec, cycleTotal, phaseLabel, phaseFreq, soundEnabled, muteLocal]);

  const phasePct = Math.round(((phaseSec + 1) / Math.max(1, cycleTotal)) * 100);

  return (
    <div className="mt-2 rounded-xl bg-[#07080B] border border-[#1B1E26] px-2.5 py-2 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1">
          {TEMPO_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPreset(p);
                setTickSec(0);
              }}
              className={`min-h-[26px] px-2 rounded-md border text-[10px] font-black tabular-nums ${
                preset.id === p.id
                  ? 'bg-[#E62129]/18 border-[#E62129] text-[#FCA5A5]'
                  : 'bg-[#101218] border-[#1B1E26] text-[#94A3B8]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMuteLocal((m) => !m)}
            aria-label="Silenciar metrónomo"
            className="min-h-[26px] min-w-[26px] rounded-md bg-[#101218] border border-[#1B1E26] flex items-center justify-center text-[#94A3B8]"
          >
            {muteLocal || !soundEnabled ? (
              <VolumeX className="w-3 h-3" />
            ) : (
              <Volume2 className="w-3 h-3 text-[#4ADE80]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setTickSec(0);
              setReps(0);
            }}
            aria-label="Reiniciar tempo"
            className="min-h-[26px] min-w-[26px] rounded-md bg-[#101218] border border-[#1B1E26] flex items-center justify-center text-[#94A3B8]"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className={`min-h-[26px] px-2.5 rounded-md border text-[10px] font-black inline-flex items-center gap-1 ${
              running
                ? 'bg-[#22C55E]/15 border-[#22C55E]/55 text-[#4ADE80]'
                : 'bg-[#E62129]/15 border-[#E62129]/55 text-[#FCA5A5]'
            }`}
          >
            {running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{running ? 'Pausar' : 'Iniciar'}</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="w-12 text-[10px] font-black uppercase text-[#E2E8F0]">
          {running ? phaseLabel : 'Listo'}
        </span>
        <div className="flex-1 h-2 rounded-full bg-[#131722] overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${running ? phaseColor : 'bg-[#334155]'}`}
            style={{ width: running ? `${phasePct}%` : '0%' }}
          />
        </div>
        <span className="text-[10px] font-black text-[#FACC15] tabular-nums shrink-0">
          {reps} reps
        </span>
      </div>
    </div>
  );
}
