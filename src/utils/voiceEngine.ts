import { ROSTER_VOICE_SPECS } from '../data/characterVoiceProfiles';
import type { CharacterGender } from '../types/animefit';
import { getCombatAudioContext, getCombatSoundEnabled } from './combatAudio';
import { getPvpAudioMixer } from './pvpAudioMixer';

export type VoicePriority = 'quote' | 'technique' | 'evolution' | 'ko' | 'clash';

export type VoiceEventKind =
  | 'battle_start'
  | 'charge_start'
  | 'evolution'
  | 'crit'
  | 'ko'
  | 'victory'
  | 'clash_start'
  | 'technique';

export interface CharacterVoiceProfile {
  pitch: number;
  rate: number;
  volume: number;
  timbreFreqHz: number;
  gender?: CharacterGender;
  quotes: {
    battle_start: string[];
    charge_start: string[];
    evolution: string[];
    crit: string[];
    ko: string[];
    victory: string[];
    clash_start: string[];
  };
}

const DEFAULT_PROFILE: CharacterVoiceProfile = {
  pitch: 1.0,
  rate: 1.12,
  volume: 0.92,
  timbreFreqHz: 260,
  quotes: {
    battle_start: ['¡Vamos allá!', '¡Prepárate!'],
    charge_start: ['¡Elevo mi energía!'],
    evolution: ['¡Más allá del límite!'],
    crit: ['¡Toma eso!', '¡Impacto directo!'],
    ko: ['¡Se acabó!'],
    victory: ['¡Victoria merecida!'],
    clash_start: ['¡Choque dimensional!'],
  },
};

const CHARACTER_PROFILES: Record<string, CharacterVoiceProfile> = {
  goku: {
    pitch: 1.08,
    rate: 1.16,
    volume: 0.96,
    timbreFreqHz: 310,
    quotes: {
      battle_start: ['¡Qué emoción! ¡Dalo todo!', '¡No te contengas!'],
      charge_start: ['¡Ahhh! ¡Más ki!'],
      evolution: ['¡Esto aún no termina!', '¡Superando mis límites!'],
      crit: ['¡Te atrapé!', '¡Qué buen golpe!'],
      ko: ['¡Qué gran pelea!'],
      victory: ['¡Estuvo increíble! ¡Entrenemos otra vez!'],
      clash_start: ['¡No voy a perder!'],
    },
  },
  vegeta: {
    pitch: 0.86,
    rate: 1.12,
    volume: 0.96,
    timbreFreqHz: 195,
    quotes: {
      battle_start: ['¡Insecto! ¡Conocerás mi orgullo!', '¡No me hagas perder el tiempo!'],
      charge_start: ['¡Contempla mi verdadero poder!'],
      evolution: ['¡Soy el príncipe de los guerreros!'],
      crit: ['¡Patético!', '¡Desaparece!'],
      ko: ['¡Demasiado débil!'],
      victory: ['¡Yo siempre soy el número uno!'],
      clash_start: ['¡Inclínate ante mi poder!'],
    },
  },
  gohan: {
    pitch: 1.14,
    rate: 1.14,
    volume: 0.94,
    timbreFreqHz: 325,
    quotes: {
      battle_start: ['¡No me rendiré!', '¡Protegeré a todos!'],
      charge_start: ['¡Libero todo mi poder!'],
      evolution: ['¡Ya no me contengo!'],
      crit: ['¡Ahora!'],
      ko: ['¡Terminó!'],
      victory: ['¡Lo logramos!'],
      clash_start: ['¡Con todas mis fuerzas!'],
    },
  },
  frieza: {
    pitch: 1.22,
    rate: 1.04,
    volume: 0.92,
    timbreFreqHz: 360,
    quotes: {
      battle_start: ['¡Qué criatura tan divertida!'],
      charge_start: ['¡Solo un pequeño porcentaje!'],
      evolution: ['¡Contempla mi forma perfecta!'],
      crit: ['¡Qué delicioso!'],
      ko: ['¡Fin del espectáculo!'],
      victory: ['¡El universo me pertenece!'],
      clash_start: ['¡Insolente!'],
    },
  },
  broly: {
    pitch: 0.72,
    rate: 1.02,
    volume: 1.0,
    timbreFreqHz: 145,
    quotes: {
      battle_start: ['¡Grrrr! ¡Aplastar!'],
      charge_start: ['¡Mi poder desborda!'],
      evolution: ['¡Raaagh!'],
      crit: ['¡Fuera de mi camino!'],
      ko: ['¡Se terminó!'],
      victory: ['¡Nadie me detiene!'],
      clash_start: ['¡Raaaagh!'],
    },
  },
  naruto: {
    pitch: 1.12,
    rate: 1.2,
    volume: 0.95,
    timbreFreqHz: 330,
    quotes: {
      battle_start: ['¡De veras! ¡No perderé!'],
      charge_start: ['¡Concentrando chakra!'],
      evolution: ['¡Mi camino ninja!'],
      crit: ['¡Aquí voy!'],
      ko: ['¡Lo hice!'],
      victory: ['¡Nunca retrocedo a mi palabra!'],
      clash_start: ['¡Con todo mi chakra!'],
    },
  },
  luffy: {
    pitch: 1.16,
    rate: 1.18,
    volume: 0.95,
    timbreFreqHz: 345,
    quotes: {
      battle_start: ['¡Voy a patearte el trasero!'],
      charge_start: ['¡A toda marcha!'],
      evolution: ['¡Esto se puso bueno!'],
      crit: ['¡Toma esto!'],
      ko: ['¡Gané!'],
      victory: ['¡Shishishi! ¡Fue divertido!'],
      clash_start: ['¡No pienso ceder!'],
    },
  },
  ichigo: {
    pitch: 0.94,
    rate: 1.12,
    volume: 0.94,
    timbreFreqHz: 225,
    quotes: {
      battle_start: ['¡Acabemos con esto rápido!'],
      charge_start: ['¡Siente esta presión espiritual!'],
      evolution: ['¡Aquí vamos!'],
      crit: ['¡Cortando todo!'],
      ko: ['¡Se acabó!'],
      victory: ['¡Eso es todo!'],
      clash_start: ['¡Noretrocederé!'],
    },
  },
  gojo: {
    pitch: 1.0,
    rate: 1.08,
    volume: 0.92,
    timbreFreqHz: 270,
    quotes: {
      battle_start: ['Tranqui, soy el más fuerte.'],
      charge_start: ['¡Energía maldita al máximo!'],
      evolution: ['¿Listo para el infinito?'],
      crit: ['Qué fácil.'],
      ko: ['Listo.'],
      victory: ['Era obvio que ganaría.'],
      clash_start: ['¡Juguemos un poco!'],
    },
  },
  sukuna: {
    pitch: 0.78,
    rate: 1.0,
    volume: 0.96,
    timbreFreqHz: 160,
    quotes: {
      battle_start: ['¡Conoce tu lugar, necio!'],
      charge_start: ['¡Siente el verdadero terror!'],
      evolution: ['¡Qué entretenimiento!'],
      crit: ['¡Arrodíllate!'],
      ko: ['¡Aburrido!'],
      victory: ['¡Nadie iguala mi supremacía!'],
      clash_start: ['¡Muere!'],
    },
  },
};

const PRIORITY_RANK: Record<VoicePriority, number> = {
  quote: 1,
  technique: 2,
  evolution: 3,
  clash: 4,
  ko: 5,
};

let voicesEnabled = true;
let activePriority: VoicePriority | null = null;
let activeUntilMs = 0;
let lastQuoteByFighter = new Map<string, number>();
let lastTechniqueByFighter = new Map<string, number>();
let speechSeq = 0;

function resolveProfileKey(charId?: string): string {
  const raw = String(charId || '').toLowerCase();
  if (!raw) return 'default';
  if (raw.includes('vegeta')) return 'vegeta';
  if (raw.includes('gohan')) return 'gohan';
  if (raw.includes('goku') || raw.includes('kakarot')) return 'goku';
  if (raw.includes('frieza') || raw.includes('freezer')) return 'frieza';
  if (raw.includes('broly')) return 'broly';
  if (raw.includes('naruto')) return 'naruto';
  if (raw.includes('luffy')) return 'luffy';
  if (raw.includes('ichigo')) return 'ichigo';
  if (raw.includes('gojo')) return 'gojo';
  if (raw.includes('sukuna')) return 'sukuna';
  return 'default';
}

export function getCharacterVoiceProfile(charId?: string): CharacterVoiceProfile {
  const raw = String(charId || '').toLowerCase().trim();
  const direct = ROSTER_VOICE_SPECS[raw];
  if (direct) {
    return {
      pitch: direct.pitch,
      rate: direct.rate,
      volume: 0.96,
      timbreFreqHz: direct.timbreFreqHz,
      gender: direct.gender,
      quotes: {
        battle_start: [direct.intro],
        charge_start: [direct.charge],
        evolution: [direct.evolution],
        crit: [direct.crit],
        ko: [direct.ko],
        victory: [direct.victory],
        clash_start: [direct.clash],
      },
    };
  }
  const key = resolveProfileKey(raw);
  return CHARACTER_PROFILES[key] || DEFAULT_PROFILE;
}

export function setVoiceEngineEnabled(enabled: boolean): void {
  voicesEnabled = Boolean(enabled);
  if (!voicesEnabled) {
    stopVoiceEngine();
  }
}

export function isVoiceEngineEnabled(): boolean {
  return voicesEnabled;
}

export function stopVoiceEngine(): void {
  speechSeq += 1;
  activePriority = null;
  activeUntilMs = 0;
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore speech cancel errors
  }
}

export function resetVoiceEngineCooldowns(): void {
  lastQuoteByFighter.clear();
  lastTechniqueByFighter.clear();
}

function playTimbreCue(profile: CharacterVoiceProfile, priority: VoicePriority): void {
  if (!getCombatSoundEnabled()) return;
  const ctx = getCombatAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = priority === 'clash' || priority === 'ko' ? 'sawtooth' : 'triangle';
    const base = profile.timbreFreqHz;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(
      priority === 'evolution' || priority === 'clash' ? base * 1.48 : base * 1.18,
      now + 0.1
    );
    const peak = priority === 'clash' ? 0.065 : priority === 'technique' ? 0.036 : 0.045;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  } catch {
    // silent fallback
  }
}

function speakLine(
  text: string,
  profile: CharacterVoiceProfile,
  priority: VoicePriority,
  forceInterrupt: boolean
): boolean {
  const mixer = getPvpAudioMixer();
  if (!voicesEnabled || !getCombatSoundEnabled() || !text.trim()) return false;
  if (mixer.voiceIntensity === 'muted' || mixer.voiceVolume <= 0.02) return false;
  if (mixer.voiceIntensity === 'techniques' && priority === 'quote') return false;
  const now = Date.now();
  const isBusy = activePriority !== null && now < activeUntilMs;
  if (isBusy && !forceInterrupt) {
    if (PRIORITY_RANK[priority] <= PRIORITY_RANK[activePriority!]) {
      return false;
    }
  }

  speechSeq += 1;
  const seq = speechSeq;
  activePriority = priority;
  const estMs = Math.min(2400, Math.max(850, text.length * 68));
  activeUntilMs = now + estMs;

  playTimbreCue(profile, priority);

  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return true;
    }
    const synth = window.speechSynthesis;
    if (forceInterrupt || priority === 'clash' || priority === 'ko' || (isBusy && PRIORITY_RANK[priority] > PRIORITY_RANK.quote)) {
      synth.cancel();
    }
    const utter = new SpeechSynthesisUtterance(text);
    const voices = synth.getVoices ? synth.getVoices() : [];
    const spanishVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('es'));
    const preferFem = profile.gender === 'F';
    const femRe = /female|mujer|sabina|helena|paulina|monica|lucia|laura|maria|sofia|carmen|elena|camila|mia|valeria|paloma/i;
    const maleRe = /male|hombre|jorge|pablo|diego|raul|carlos|enrique|alvaro|mateo|andres|juan/i;
    const esVoice =
      spanishVoices.find((v) => (preferFem ? femRe.test(v.name) : maleRe.test(v.name))) ||
      spanishVoices.find((v) => v.lang.toLowerCase().startsWith('es-mx')) ||
      spanishVoices.find((v) => v.lang.toLowerCase().startsWith('es-es')) ||
      spanishVoices[0] ||
      null;
    if (esVoice) utter.voice = esVoice;
    utter.lang = esVoice?.lang || 'es-ES';
    utter.pitch = Math.max(0.5, Math.min(1.6, profile.pitch));
    utter.rate = Math.max(0.8, Math.min(1.5, profile.rate));
    utter.volume = Math.max(0, Math.min(1, profile.volume * mixer.voiceVolume));
    utter.onend = () => {
      if (speechSeq === seq) {
        activePriority = null;
        activeUntilMs = 0;
      }
    };
    utter.onerror = () => {
      if (speechSeq === seq) {
        activePriority = null;
        activeUntilMs = 0;
      }
    };
    synth.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export function normalizeTechniqueShout(skillName?: string, slot?: string): string {
  const raw = String(skillName || '').trim();
  const low = raw.toLowerCase();
  if (low.includes('super kamehameha')) return '¡Super Kamehameha!';
  if (low.includes('kamehameha')) return '¡Kamehameha!';
  if (low.includes('orbe') || low.includes('genkidama')) return raw ? `¡${raw}!` : '¡Orbe de Energía!';
  if (low.includes('dash') || slot === 'dash') return '¡Dash!';
  if (low.includes('explosi')) return '¡Explosión!';
  if (low.includes('combo') || slot === 'strike') return raw ? `¡${raw}!` : '¡Combo Rápido!';
  if (raw) return `¡${raw}!`;
  if (slot === 'ultimate') return '¡Técnica Definitiva!';
  if (slot === 'special') return '¡Ataque Especial!';
  return '¡Toma esto!';
}

export function speakTechniqueShout(
  fighterKey: string,
  charId: string | undefined,
  skillName: string | undefined,
  slot: 'strike' | 'special' | 'ultimate' | 'dash' | 'orb' | 'explosion',
  clashActive = false
): boolean {
  if (clashActive || !voicesEnabled || !getCombatSoundEnabled()) return false;
  const now = Date.now();
  const minCooldown = slot === 'strike' || slot === 'dash' ? 2800 : 1200;
  const prev = lastTechniqueByFighter.get(fighterKey) || 0;
  if (now - prev < minCooldown) return false;
  lastTechniqueByFighter.set(fighterKey, now);

  const profile = getCharacterVoiceProfile(charId);
  const shout = normalizeTechniqueShout(skillName, slot);
  const priority: VoicePriority = slot === 'ultimate' ? 'evolution' : 'technique';
  return speakLine(shout, profile, priority, slot === 'ultimate');
}

export function speakCombatPhrase(
  fighterKey: string,
  charId: string | undefined,
  eventKind: Exclude<VoiceEventKind, 'technique'>,
  customQuote?: string
): boolean {
  if (!voicesEnabled || !getCombatSoundEnabled()) return false;
  const now = Date.now();
  const isCriticalInterrupt = eventKind === 'clash_start' || eventKind === 'ko' || eventKind === 'victory';
  const prev = lastQuoteByFighter.get(fighterKey) || 0;
  const cooldownMs = eventKind === 'evolution' ? 4000 : 7500;
  if (!isCriticalInterrupt && now - prev < cooldownMs) return false;
  lastQuoteByFighter.set(fighterKey, now);

  const profile = getCharacterVoiceProfile(charId);
  const pool = profile.quotes[eventKind] || DEFAULT_PROFILE.quotes[eventKind];
  const line = (customQuote && customQuote.trim()) || pool[Math.floor(Math.random() * pool.length)] || '';
  if (!line) return false;

  const priority: VoicePriority =
    eventKind === 'clash_start'
      ? 'clash'
      : eventKind === 'ko' || eventKind === 'victory'
      ? 'ko'
      : eventKind === 'evolution'
      ? 'evolution'
      : 'quote';

  return speakLine(line, profile, priority, isCriticalInterrupt);
}

/** Short crisp Web Audio tick when KI reaches 100% */
export function playKiFullTick(): void {
  if (!getCombatSoundEnabled()) return;
  const ctx = getCombatAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.085);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  } catch {
    // ignore Web Audio failure
  }
}

/** Guarded haptic pulse for impacts and clash start (~25ms default) */
export function triggerClashHaptic(durationMs = 25): void {
  if (!getCombatSoundEnabled() || typeof navigator === 'undefined') return;
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(Math.max(10, Math.min(45, Math.round(durationMs))));
    }
  } catch {
    // unsupported vibration hardware
  }
}

/** Play a quick character voice preview (ignores cooldowns & quote filter so the user hears their character). */
export function previewCharacterVoice(charId: string, customLine?: string): boolean {
  const profile = getCharacterVoiceProfile(charId);
  const text = (customLine && customLine.trim()) || profile.quotes.battle_start[0] || '¡Listo para pelear!';
  try {
    playTimbreCue(profile, 'evolution');
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return true;
    const synth = window.speechSynthesis;
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = synth.getVoices ? synth.getVoices() : [];
    const spanishVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('es'));
    const preferFem = profile.gender === 'F';
    const femRe = /female|mujer|sabina|helena|paulina|monica|lucia|laura|maria|sofia|carmen|elena|camila|mia|valeria|paloma/i;
    const maleRe = /male|hombre|jorge|pablo|diego|raul|carlos|enrique|alvaro|mateo|andres|juan/i;
    const esVoice =
      spanishVoices.find((v) => (preferFem ? femRe.test(v.name) : maleRe.test(v.name))) ||
      spanishVoices.find((v) => v.lang.toLowerCase().startsWith('es-mx')) ||
      spanishVoices.find((v) => v.lang.toLowerCase().startsWith('es-es')) ||
      spanishVoices[0] ||
      null;
    if (esVoice) utter.voice = esVoice;
    utter.lang = esVoice?.lang || 'es-ES';
    utter.pitch = Math.max(0.5, Math.min(1.6, profile.pitch));
    utter.rate = Math.max(0.8, Math.min(1.5, profile.rate));
    utter.volume = Math.max(0.2, Math.min(1, getPvpAudioMixer().voiceVolume || 0.9));
    synth.speak(utter);
    return true;
  } catch {
    return false;
  }
}

