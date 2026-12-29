import { getCombatAudioContext, getCombatSoundEnabled } from './combatAudio';
import { getPvpAudioMixer } from './pvpAudioMixer';

export type AnnouncerEventKind =
  | 'round_1'
  | 'first_blood'
  | 'comeback'
  | 'clash'
  | 'ko'
  | 'victory'
  | 'defeat';

export interface AnnouncerCallout {
  id: string;
  kind: AnnouncerEventKind;
  headline: string;
  subline: string;
  spokenText: string;
  colorHex: string;
  icon: string;
  ts: number;
}

const CALLOUT_DEFS: Record<
  AnnouncerEventKind,
  Omit<AnnouncerCallout, 'id' | 'kind' | 'ts'>
> = {
  round_1: {
    headline: '¡ROUND 1!',
    subline: '¡Que comience el combate!',
    spokenText: '¡Round uno! ¡Que comience el combate!',
    colorHex: '#FACC15',
    icon: '🔔',
  },
  first_blood: {
    headline: '¡PRIMER GOLPE!',
    subline: 'Se rompe la defensa inicial',
    spokenText: '¡Primer golpe!',
    colorHex: '#F97316',
    icon: '💥',
  },
  comeback: {
    headline: '¡REMONTADA!',
    subline: '¡Al borde del K.O. y contraatacando!',
    spokenText: '¡Tremenda remontada!',
    colorHex: '#38BDF8',
    icon: '⚡',
  },
  clash: {
    headline: '¡CHOQUE DE TÉCNICAS!',
    subline: '¡Toca lo más rápido que puedas!',
    spokenText: '¡Choque de técnicas!',
    colorHex: '#A855F7',
    icon: '🌀',
  },
  ko: {
    headline: '¡K.O.!',
    subline: '¡Combate decidido!',
    spokenText: '¡K. O.!',
    colorHex: '#EF4444',
    icon: '🥊',
  },
  victory: {
    headline: '¡VICTORIA!',
    subline: '¡Dominio total en la arena!',
    spokenText: '¡Victoria!',
    colorHex: '#22C55E',
    icon: '🏆',
  },
  defeat: {
    headline: '¡DERROTA!',
    subline: '¡Vuelve más fuerte en la revancha!',
    spokenText: 'Fin del combate.',
    colorHex: '#EF4444',
    icon: '🔥',
  },
};

function playStadiumSting(kind: AnnouncerEventKind, volume: number): void {
  if (!getCombatSoundEnabled() || volume <= 0.01) return;
  const ctx = getCombatAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  try {
    const now = ctx.currentTime;
    const peak = Math.min(0.16, 0.1 * volume);
    const notes =
      kind === 'ko' || kind === 'victory'
        ? [
            { f: 392, t: 0, d: 0.14 },
            { f: 523.25, t: 0.1, d: 0.16 },
            { f: 659.25, t: 0.22, d: 0.28 },
          ]
        : kind === 'clash'
        ? [
            { f: 293.66, t: 0, d: 0.1 },
            { f: 440, t: 0.07, d: 0.12 },
            { f: 587.33, t: 0.14, d: 0.22 },
          ]
        : [
            { f: 261.63, t: 0, d: 0.12 },
            { f: 392, t: 0.09, d: 0.2 },
          ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now + n.t);
      osc.frequency.setValueAtTime(n.f, now + n.t);
      gain.gain.setValueAtTime(0.0001, now + n.t);
      gain.gain.linearRampToValueAtTime(peak, now + n.t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    }
  } catch {
    // ignore Web Audio failures
  }
}

export function triggerArenaAnnouncer(
  kind: AnnouncerEventKind,
  customSubline?: string
): AnnouncerCallout {
  const def = CALLOUT_DEFS[kind];
  const callout: AnnouncerCallout = {
    id: `ann_${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    headline: def.headline,
    subline: customSubline || def.subline,
    spokenText: def.spokenText,
    colorHex: def.colorHex,
    icon: def.icon,
    ts: Date.now(),
  };

  const mixer = getPvpAudioMixer();
  if (!getCombatSoundEnabled() || !mixer.announcerEnabled || mixer.announcerVolume <= 0.02) {
    return callout;
  }

  playStadiumSting(kind, mixer.announcerVolume);

  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const synth = window.speechSynthesis;
      const utter = new SpeechSynthesisUtterance(def.spokenText);
      const voices = synth.getVoices ? synth.getVoices() : [];
      const esVoice =
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('es-mx')) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('es-es')) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('es')) ||
        null;
      if (esVoice) utter.voice = esVoice;
      utter.lang = esVoice?.lang || 'es-ES';
      utter.pitch = 0.78;
      utter.rate = 1.08;
      utter.volume = Math.max(0, Math.min(1, mixer.announcerVolume));
      synth.speak(utter);
    }
  } catch {
    // silent fallback
  }

  return callout;
}
