export type VoiceIntensityMode = 'full' | 'techniques' | 'muted';

export interface PvpAudioMixerState {
  sfxVolume: number;       // 0..1
  voiceVolume: number;     // 0..1
  announcerVolume: number; // 0..1
  announcerEnabled: boolean;
  musicVolume: number;     // 0..1
  musicEnabled: boolean;
  voiceIntensity: VoiceIntensityMode;
}

const MIXER_KEY = 'animefit_pvp_audio_mixer_v1';

export const DEFAULT_PVP_AUDIO_MIXER: PvpAudioMixerState = {
  sfxVolume: 0.9,
  voiceVolume: 0.95,
  announcerVolume: 0.85,
  announcerEnabled: true,
  musicVolume: 0.35,
  musicEnabled: true,
  voiceIntensity: 'full',
};

function clamp01(val: unknown, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

function loadInitialMixer(): PvpAudioMixerState {
  if (typeof window === 'undefined') return DEFAULT_PVP_AUDIO_MIXER;
  try {
    const raw = window.localStorage.getItem(MIXER_KEY);
    if (!raw) return DEFAULT_PVP_AUDIO_MIXER;
    const parsed = JSON.parse(raw) as Partial<PvpAudioMixerState>;
    const intensity: VoiceIntensityMode =
      parsed.voiceIntensity === 'techniques' ||
      parsed.voiceIntensity === 'muted' ||
      parsed.voiceIntensity === 'full'
        ? parsed.voiceIntensity
        : DEFAULT_PVP_AUDIO_MIXER.voiceIntensity;
    return {
      sfxVolume: clamp01(parsed.sfxVolume, DEFAULT_PVP_AUDIO_MIXER.sfxVolume),
      voiceVolume: clamp01(parsed.voiceVolume, DEFAULT_PVP_AUDIO_MIXER.voiceVolume),
      announcerVolume: clamp01(
        parsed.announcerVolume,
        DEFAULT_PVP_AUDIO_MIXER.announcerVolume
      ),
      announcerEnabled:
        typeof parsed.announcerEnabled === 'boolean'
          ? parsed.announcerEnabled
          : DEFAULT_PVP_AUDIO_MIXER.announcerEnabled,
      musicVolume: clamp01(parsed.musicVolume, DEFAULT_PVP_AUDIO_MIXER.musicVolume),
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean'
          ? parsed.musicEnabled
          : DEFAULT_PVP_AUDIO_MIXER.musicEnabled,
      voiceIntensity: intensity,
    };
  } catch {
    return DEFAULT_PVP_AUDIO_MIXER;
  }
}

let currentMixer: PvpAudioMixerState = loadInitialMixer();
const listeners = new Set<(state: PvpAudioMixerState) => void>();

export function getPvpAudioMixer(): PvpAudioMixerState {
  return currentMixer;
}

export function updatePvpAudioMixer(
  patch: Partial<PvpAudioMixerState>
): PvpAudioMixerState {
  currentMixer = {
    sfxVolume:
      patch.sfxVolume !== undefined
        ? clamp01(patch.sfxVolume, currentMixer.sfxVolume)
        : currentMixer.sfxVolume,
    voiceVolume:
      patch.voiceVolume !== undefined
        ? clamp01(patch.voiceVolume, currentMixer.voiceVolume)
        : currentMixer.voiceVolume,
    announcerVolume:
      patch.announcerVolume !== undefined
        ? clamp01(patch.announcerVolume, currentMixer.announcerVolume)
        : currentMixer.announcerVolume,
    announcerEnabled:
      patch.announcerEnabled !== undefined
        ? Boolean(patch.announcerEnabled)
        : currentMixer.announcerEnabled,
    musicVolume:
      patch.musicVolume !== undefined
        ? clamp01(patch.musicVolume, currentMixer.musicVolume)
        : currentMixer.musicVolume,
    musicEnabled:
      patch.musicEnabled !== undefined
        ? Boolean(patch.musicEnabled)
        : currentMixer.musicEnabled,
    voiceIntensity: patch.voiceIntensity ?? currentMixer.voiceIntensity,
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MIXER_KEY, JSON.stringify(currentMixer));
    } catch {
      // ignore storage errors
    }
  }

  for (const fn of listeners) {
    try {
      fn(currentMixer);
    } catch {
      // ignore listener errors
    }
  }
  return currentMixer;
}

export function subscribePvpAudioMixer(
  listener: (state: PvpAudioMixerState) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
