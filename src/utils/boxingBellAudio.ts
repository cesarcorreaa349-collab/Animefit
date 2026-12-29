// Pure Web Audio synthesizer for boxing bell rings, 3-2-1 countdown beeps, and ambient focus noise

let sharedAudioCtx: AudioContext | null = null;
let focusNodes: {
  source: AudioBufferSourceNode | null;
  gain: GainNode | null;
} | null = null;

function getAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => undefined);
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function triggerSingleBellClang(ctx: AudioContext, startTime: number, volume = 0.28): void {
  // Metallic boxing bell harmonics
  const freqs = [880, 1765, 2410, 3190];
  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(f, startTime);
    const amp = volume / (idx === 0 ? 1 : idx * 1.9);
    const decay = idx === 0 ? 1.45 : idx === 1 ? 1.05 : 0.65;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(amp, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + decay);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + decay + 0.05);
  });
}

export function playBoxingBellSingle(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  triggerSingleBellClang(ctx, ctx.currentTime + 0.01, 0.3);
}

export function playBoxingBellTriple(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  triggerSingleBellClang(ctx, now, 0.28);
  triggerSingleBellClang(ctx, now + 0.22, 0.26);
  triggerSingleBellClang(ctx, now + 0.44, 0.32);
}

export function playCountdownTone(freq = 540, durationSec = 0.14): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.005;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.18, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.03);
}

export function startFocusAmbientNoise(volume = 0.08): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;
  stopFocusAmbientNoise();
  try {
    // Warm brown noise buffer (3s looped)
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 2.4;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.01, Math.min(0.25, volume)), ctx.currentTime + 0.45);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    focusNodes = { source, gain };
    return true;
  } catch {
    focusNodes = null;
    return false;
  }
}

export function setFocusAmbientVolume(volume: number): void {
  if (!focusNodes?.gain || !sharedAudioCtx) return;
  focusNodes.gain.gain.setTargetAtTime(
    Math.max(0.005, Math.min(0.25, volume)),
    sharedAudioCtx.currentTime,
    0.08
  );
}

export function stopFocusAmbientNoise(): void {
  if (!focusNodes) return;
  try {
    focusNodes.source?.stop();
    focusNodes.source?.disconnect();
    focusNodes.gain?.disconnect();
  } catch {
    // ignore already stopped
  }
  focusNodes = null;
}
