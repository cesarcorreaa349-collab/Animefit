import { useState } from 'react';
import { getCombatAudioContext, getCombatSoundEnabled } from '../utils/combatAudio';
import { getPvpAudioMixer } from '../utils/pvpAudioMixer';

interface ReactionDef {
  id: string;
  label: string;
  icon: string;
  toast: string;
  freqs: number[];
}

const REACTIONS: ReactionDef[] = [
  { id: 'gg', label: '¡Buena pelea!', icon: '🤝', toast: 'Enviaste: ¡Buena pelea!', freqs: [523.25, 659.25] },
  { id: 'rematch', label: '¡Revancha ya!', icon: '🔥', toast: 'Enviaste: ¡Revancha ya!', freqs: [440, 587.33, 880] },
  { id: 'close', label: '¡Por poco!', icon: '😅', toast: 'Enviaste: ¡Me salvé por poco!', freqs: [392, 523.25, 493.88] },
  { id: 'respect', label: '¡Respeto!', icon: '👑', toast: 'Enviaste: ¡Respeto total!', freqs: [587.33, 783.99, 1046.5] },
];

function playReactionMicroSound(freqs: number[]): void {
  const mixer = getPvpAudioMixer();
  if (!getCombatSoundEnabled() || mixer.sfxVolume <= 0.02) return;
  const ctx = getCombatAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  try {
    const now = ctx.currentTime;
    const peak = Math.min(0.11, 0.08 * mixer.sfxVolume);
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  } catch {
    // ignore WebAudio failures
  }
}

interface PvpPostMatchReactionsProps {
  onSend?: (message: string) => void;
}

export function PvpPostMatchReactions({ onSend }: PvpPostMatchReactionsProps) {
  const [lastSentId, setLastSentId] = useState<string | null>(null);

  const handleReact = (r: ReactionDef) => {
    playReactionMicroSound(r.freqs);
    setLastSentId(r.id);
    onSend?.(r.toast);
    window.setTimeout(() => {
      setLastSentId((curr) => (curr === r.id ? null : curr));
    }, 1800);
  };

  return (
    <div className="rounded-xl bg-[#070910] border border-[#1D2436] p-2.5 flex flex-col gap-2">
      <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
        Reacciones rápidas con sonido
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {REACTIONS.map((r) => {
          const active = lastSentId === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => handleReact(r)}
              className={`min-h-[36px] px-2 rounded-lg border text-[11px] font-black inline-flex items-center justify-center gap-1 transition active:scale-95 ${
                active
                  ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                  : 'bg-[#0C101B] border-[#222B40] text-slate-200 hover:border-amber-400/50'
              }`}
            >
              <span>{r.icon}</span>
              <span className="truncate">{r.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
