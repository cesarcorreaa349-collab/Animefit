import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { unlockRestAudio } from '../utils/animefit';
import { Modal } from './Modal';

interface HiitTimerModalProps {
  open: boolean;
  onClose: () => void;
}

interface HiitPreset {
  id: string;
  label: string;
  workSec: number;
  restSec: number;
  rounds: number;
}

const HIIT_PRESETS: HiitPreset[] = [
  { id: 'tabata', label: 'Tabata 20/10', workSec: 20, restSec: 10, rounds: 8 },
  { id: 'hiit30', label: 'HIIT 30/30', workSec: 30, restSec: 30, rounds: 6 },
  { id: 'power', label: 'Potencia 40/20', workSec: 40, restSec: 20, rounds: 6 },
  { id: 'core', label: 'Core 45/15', workSec: 45, restSec: 15, rounds: 4 },
];

type PhaseKind = 'ready' | 'work' | 'rest' | 'done';

function playHiitBeep(freq: number, durationSec = 0.14): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.value = 0.14;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec);
    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, Math.round(durationSec * 1000) + 120);
  } catch {
    // ignore audio restrictions
  }
}

export function HiitTimerModal({ open, onClose }: HiitTimerModalProps) {
  const [workSec, setWorkSec] = useState(20);
  const [restSec, setRestSec] = useState(10);
  const [rounds, setRounds] = useState(8);
  const [phase, setPhase] = useState<PhaseKind>('ready');
  const [currentRound, setCurrentRound] = useState(1);
  const [secondsLeft, setSecondsLeft] = useState(20);
  const [running, setRunning] = useState(false);

  const phaseRef = useRef(phase);
  const roundRef = useRef(currentRound);
  phaseRef.current = phase;
  roundRef.current = currentRound;

  const resetTimer = useCallback(
    (nextWork = workSec, nextRest = restSec, nextRounds = rounds) => {
      setRunning(false);
      setWorkSec(nextWork);
      setRestSec(nextRest);
      setRounds(nextRounds);
      setPhase('ready');
      setCurrentRound(1);
      setSecondsLeft(nextWork);
    },
    [workSec, restSec, rounds]
  );

  useEffect(() => {
    if (!open) {
      setRunning(false);
    }
  }, [open]);

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) {
          if (prev <= 4) playHiitBeep(520, 0.08);
          return prev - 1;
        }
        // Transition phase
        if (phaseRef.current === 'work') {
          if (roundRef.current >= rounds) {
            setRunning(false);
            setPhase('done');
            playHiitBeep(880, 0.35);
            return 0;
          }
          setPhase('rest');
          playHiitBeep(420, 0.22);
          return Math.max(5, restSec);
        }
        if (phaseRef.current === 'rest') {
          setCurrentRound((r) => r + 1);
          setPhase('work');
          playHiitBeep(740, 0.22);
          return Math.max(5, workSec);
        }
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running, rounds, workSec, restSec]);

  const handleStartPause = () => {
    unlockRestAudio();
    if (phase === 'done') {
      resetTimer();
      setPhase('work');
      setRunning(true);
      playHiitBeep(740, 0.18);
      return;
    }
    if (phase === 'ready') {
      setPhase('work');
      setSecondsLeft(workSec);
      playHiitBeep(740, 0.18);
    }
    setRunning((r) => !r);
  };

  const totalPhaseSec = phase === 'rest' ? restSec : workSec;
  const pct =
    phase === 'done'
      ? 100
      : Math.min(100, Math.round(((totalPhaseSec - secondsLeft) / Math.max(1, totalPhaseSec)) * 100));

  const phaseStyle =
    phase === 'work'
      ? 'border-rose-400/70 bg-rose-950/35 text-rose-100'
      : phase === 'rest'
      ? 'border-cyan-400/70 bg-cyan-950/35 text-cyan-100'
      : phase === 'done'
      ? 'border-emerald-400/70 bg-emerald-950/35 text-emerald-100'
      : 'border-[#252C3E] bg-[#080B12] text-slate-100';

  const totalMin = Math.round(((workSec + restSec) * rounds) / 60 * 10) / 10;

  return (
    <Modal open={open} title="Temporizador HIIT / Tabata" onClose={onClose}>
      <div className="flex flex-col gap-3">
        {/* Presets */}
        <div className="grid grid-cols-2 gap-1.5">
          {HIIT_PRESETS.map((p) => {
            const active =
              workSec === p.workSec && restSec === p.restSec && rounds === p.rounds;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => resetTimer(p.workSec, p.restSec, p.rounds)}
                className={`min-h-[34px] rounded-lg border text-[11px] font-black transition-colors ${
                  active
                    ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                    : 'bg-[#080B12] border-[#1F2536] text-slate-300 hover:border-amber-400/50'
                }`}
              >
                {p.label} × {p.rounds}
              </button>
            );
          })}
        </div>

        {/* Custom config */}
        <div className="grid grid-cols-3 gap-2 text-[10px]">
          <label className="flex flex-col gap-1">
            <span className="font-bold uppercase text-rose-300">Trabajo (s)</span>
            <input
              type="number"
              min={5}
              max={180}
              disabled={running}
              value={workSec}
              onChange={(e) => {
                const v = Math.max(5, Math.min(180, Number(e.target.value) || 20));
                resetTimer(v, restSec, rounds);
              }}
              className="h-8 px-2 rounded-lg bg-[#05070C] border border-[#242C40] text-white font-black text-center tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-bold uppercase text-cyan-300">Descanso (s)</span>
            <input
              type="number"
              min={5}
              max={180}
              disabled={running}
              value={restSec}
              onChange={(e) => {
                const v = Math.max(5, Math.min(180, Number(e.target.value) || 10));
                resetTimer(workSec, v, rounds);
              }}
              className="h-8 px-2 rounded-lg bg-[#05070C] border border-[#242C40] text-white font-black text-center tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-bold uppercase text-amber-300">Rondas</span>
            <input
              type="number"
              min={1}
              max={30}
              disabled={running}
              value={rounds}
              onChange={(e) => {
                const v = Math.max(1, Math.min(30, Number(e.target.value) || 8));
                resetTimer(workSec, restSec, v);
              }}
              className="h-8 px-2 rounded-lg bg-[#05070C] border border-[#242C40] text-white font-black text-center tabular-nums"
            />
          </label>
        </div>

        {/* Live countdown display */}
        <div className={`rounded-2xl border p-5 flex flex-col items-center gap-2 ${phaseStyle}`}>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest">
            <Timer className="w-3.5 h-3.5" />
            {phase === 'work'
              ? '¡TRABAJO INTENSO!'
              : phase === 'rest'
              ? 'DESCANSA Y RESPIRA'
              : phase === 'done'
              ? '¡BLOQUE COMPLETADO!'
              : 'LISTO PARA INICIAR'}
          </div>
          <div className="text-5xl font-black tabular-nums leading-none">
            {phase === 'done' ? '✓' : `${secondsLeft}s`}
          </div>
          <div className="text-xs font-bold opacity-85 tabular-nums">
            Ronda {Math.min(currentRound, rounds)} / {rounds} · Total ~{totalMin} min
          </div>
          <div className="w-full h-2 rounded-full bg-black/40 overflow-hidden mt-1">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${pct}%`,
                backgroundColor:
                  phase === 'rest' ? '#22D3EE' : phase === 'done' ? '#34D399' : '#FB7185',
              }}
            />
          </div>
        </div>

        {/* Controls */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleStartPause}
            className="col-span-2 min-h-[44px] rounded-xl bg-gradient-to-r from-[#E62129] to-[#F59E0B] text-white text-xs font-black inline-flex items-center justify-center gap-2"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pausar' : phase === 'done' ? 'Repetir' : 'Iniciar'}
          </button>
          <button
            type="button"
            onClick={() => resetTimer()}
            className="min-h-[44px] rounded-xl bg-[#10131C] border border-[#242C40] text-slate-200 text-xs font-black inline-flex items-center justify-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>
    </Modal>
  );
}
