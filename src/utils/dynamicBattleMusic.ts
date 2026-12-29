import { getCombatAudioContext, getCombatSoundEnabled } from './combatAudio';
import { getPvpAudioMixer, subscribePvpAudioMixer } from './pvpAudioMixer';

export type BattleMusicPhase = 'normal' | 'danger' | 'clash';

let timerId: number | null = null;
let stepIdx = 0;
let currentPhase: BattleMusicPhase = 'normal';
let running = false;
let musicGain: GainNode | null = null;

// Minor pentatonic bassline (A minor energetic anime duel progression)
const BASS_NORMAL = [110, 110, 130.81, 110, 146.83, 130.81, 98, 123.47];
const BASS_DANGER = [110, 146.83, 130.81, 164.81, 146.83, 196, 164.81, 130.81];
const ARP_CLASH = [440, 523.25, 659.25, 880, 659.25, 523.25, 587.33, 783.99];

function getStepIntervalMs(phase: BattleMusicPhase): number {
  if (phase === 'clash') return 190; // ~158 BPM eighth notes
  if (phase === 'danger') return 217; // ~138 BPM
  return 263; // ~114 BPM
}

function ensureMusicGain(ctx: AudioContext): GainNode {
  if (!musicGain || musicGain.context !== ctx) {
    musicGain = ctx.createGain();
    musicGain.gain.value = getEffectiveGain();
    musicGain.connect(ctx.destination);
  }
  return musicGain;
}

function getEffectiveGain(): number {
  const mixer = getPvpAudioMixer();
  if (!getCombatSoundEnabled() || !mixer.musicEnabled) return 0;
  return Math.max(0, Math.min(1, mixer.musicVolume)) * 0.14;
}

function playMusicStep(): void {
  if (!running) return;
  const vol = getEffectiveGain();
  if (vol <= 0.001) return;

  const ctx = getCombatAudioContext();
  if (!ctx || ctx.state !== 'running') return;

  try {
    const out = ensureMusicGain(ctx);
    out.gain.setTargetAtTime(vol, ctx.currentTime, 0.04);

    const now = ctx.currentTime;
    const bassSeq = currentPhase === 'normal' ? BASS_NORMAL : BASS_DANGER;
    const freq = bassSeq[stepIdx % bassSeq.length];

    // Kick on even beats
    if (stepIdx % 2 === 0 || currentPhase === 'clash') {
      const kick = ctx.createOscillator();
      const kGain = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(currentPhase === 'clash' ? 145 : 120, now);
      kick.frequency.exponentialRampToValueAtTime(38, now + 0.09);
      kGain.gain.setValueAtTime(0.0001, now);
      kGain.gain.linearRampToValueAtTime(0.9, now + 0.006);
      kGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      kick.connect(kGain);
      kGain.connect(out);
      kick.start(now);
      kick.stop(now + 0.12);
    }

    // Bass synth pulse
    const bass = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const bGain = ctx.createGain();
    bass.type = 'sawtooth';
    bass.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(
      currentPhase === 'clash' ? 920 : currentPhase === 'danger' ? 680 : 460,
      now
    );
    bGain.gain.setValueAtTime(0.0001, now);
    bGain.gain.linearRampToValueAtTime(0.38, now + 0.01);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    bass.connect(filter);
    filter.connect(bGain);
    bGain.connect(out);
    bass.start(now);
    bass.stop(now + 0.18);

    // Arpeggio shimmer during danger or clash
    if (currentPhase !== 'normal') {
      const arpFreq = ARP_CLASH[stepIdx % ARP_CLASH.length];
      const arp = ctx.createOscillator();
      const aGain = ctx.createGain();
      arp.type = 'triangle';
      arp.frequency.setValueAtTime(arpFreq, now);
      aGain.gain.setValueAtTime(0.0001, now);
      aGain.gain.linearRampToValueAtTime(
        currentPhase === 'clash' ? 0.24 : 0.14,
        now + 0.01
      );
      aGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      arp.connect(aGain);
      aGain.connect(out);
      arp.start(now);
      arp.stop(now + 0.13);
    }

    stepIdx = (stepIdx + 1) % 16;
  } catch {
    // ignore audio scheduling errors
  }
}

function scheduleLoop(): void {
  if (timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
  if (!running || typeof window === 'undefined') return;
  const interval = getStepIntervalMs(currentPhase);
  timerId = window.setInterval(playMusicStep, interval);
}

export function startDynamicBattleMusic(phase: BattleMusicPhase = 'normal'): void {
  currentPhase = phase;
  if (running) {
    scheduleLoop();
    return;
  }
  running = true;
  stepIdx = 0;
  playMusicStep();
  scheduleLoop();
}

export function setDynamicBattleMusicPhase(phase: BattleMusicPhase): void {
  if (currentPhase === phase) return;
  currentPhase = phase;
  if (running) {
    scheduleLoop();
  }
}

export function stopDynamicBattleMusic(): void {
  running = false;
  if (typeof window !== 'undefined' && timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
  if (musicGain && musicGain.context) {
    try {
      const now = musicGain.context.currentTime;
      musicGain.gain.cancelScheduledValues(now);
      musicGain.gain.setTargetAtTime(0, now, 0.05);
    } catch {
      // ignore gain cleanup errors
    }
  }
}

// React live to mixer changes
if (typeof window !== 'undefined') {
  subscribePvpAudioMixer(() => {
    if (!musicGain || !musicGain.context) return;
    try {
      musicGain.gain.setTargetAtTime(getEffectiveGain(), musicGain.context.currentTime, 0.05);
    } catch {
      // ignore
    }
  });
}
