import { useEffect, useState } from 'react';
import { Megaphone, Mic, Music, SlidersHorizontal, Volume2 } from 'lucide-react';
import { triggerArenaAnnouncer } from '../utils/arenaAnnouncer';
import {
  getPvpAudioMixer,
  type PvpAudioMixerState,
  subscribePvpAudioMixer,
  updatePvpAudioMixer,
  type VoiceIntensityMode,
} from '../utils/pvpAudioMixer';
import { previewCharacterVoice } from '../utils/voiceEngine';
import { Modal } from './Modal';

interface PvpAudioMixerModalProps {
  open: boolean;
  onClose: () => void;
  charId: string;
  charName: string;
}

export function PvpAudioMixerModal({
  open,
  onClose,
  charId,
  charName,
}: PvpAudioMixerModalProps) {
  const [mixer, setMixer] = useState<PvpAudioMixerState>(() => getPvpAudioMixer());

  useEffect(() => subscribePvpAudioMixer(setMixer), []);

  const setIntensity = (mode: VoiceIntensityMode) => {
    updatePvpAudioMixer({ voiceIntensity: mode });
  };

  return (
    <Modal open={open} title="Mezclador de Audio PvP" onClose={onClose}>
      <div className="flex flex-col gap-3.5">
        <p className="text-[11px] text-slate-300 leading-relaxed">
          Ajusta por separado el volumen de efectos, voces sintetizadas por personaje, narrador de arena y música dinámica.
        </p>

        {/* SFX Volume */}
        <div className="rounded-xl bg-[#070910] border border-[#1E2538] p-3 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="inline-flex items-center gap-1.5 text-rose-200">
              <Volume2 className="w-3.5 h-3.5 text-rose-400" />
              Efectos de combate (SFX)
            </span>
            <span className="tabular-nums text-slate-200">
              {Math.round(mixer.sfxVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(mixer.sfxVolume * 100)}
            onChange={(e) =>
              updatePvpAudioMixer({ sfxVolume: Number(e.target.value) / 100 })
            }
            className="w-full accent-rose-500"
          />
        </div>

        {/* Character Voices Volume & Intensity */}
        <div className="rounded-xl bg-[#070910] border border-[#1E2538] p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="inline-flex items-center gap-1.5 text-amber-200">
              <Mic className="w-3.5 h-3.5 text-amber-400" />
              Voces de personajes
            </span>
            <span className="tabular-nums text-slate-200">
              {Math.round(mixer.voiceVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(mixer.voiceVolume * 100)}
            onChange={(e) =>
              updatePvpAudioMixer({ voiceVolume: Number(e.target.value) / 100 })
            }
            className="w-full accent-amber-400"
          />
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'full', label: 'Completo' },
                { id: 'techniques', label: 'Solo técnicas' },
                { id: 'muted', label: 'Silencio' },
              ] as Array<{ id: VoiceIntensityMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setIntensity(opt.id)}
                className={`min-h-[32px] rounded-lg border text-[10px] font-black transition ${
                  mixer.voiceIntensity === opt.id
                    ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                    : 'bg-[#0B0E17] border-[#1D2434] text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => previewCharacterVoice(charId)}
            className="min-h-[34px] rounded-lg bg-amber-500/15 border border-amber-400/45 text-[11px] font-black text-amber-200 hover:bg-amber-500/25 inline-flex items-center justify-center gap-1.5"
          >
            <Mic className="w-3.5 h-3.5" />
            Escuchar voz de {charName}
          </button>
        </div>

        {/* Arena Announcer */}
        <div className="rounded-xl bg-[#070910] border border-[#1E2538] p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs font-black">
            <span className="inline-flex items-center gap-1.5 text-sky-200">
              <Megaphone className="w-3.5 h-3.5 text-sky-400" />
              Narrador de arena
            </span>
            <div className="flex items-center gap-2">
              <span className="tabular-nums text-slate-200">
                {Math.round(mixer.announcerVolume * 100)}%
              </span>
              <input
                type="checkbox"
                checked={mixer.announcerEnabled}
                onChange={(e) =>
                  updatePvpAudioMixer({ announcerEnabled: e.target.checked })
                }
                className="accent-sky-400 w-4 h-4"
                aria-label="Activar narrador de arena"
              />
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            disabled={!mixer.announcerEnabled}
            value={Math.round(mixer.announcerVolume * 100)}
            onChange={(e) =>
              updatePvpAudioMixer({ announcerVolume: Number(e.target.value) / 100 })
            }
            className="w-full accent-sky-400 disabled:opacity-40"
          />
          <button
            type="button"
            disabled={!mixer.announcerEnabled}
            onClick={() => triggerArenaAnnouncer('round_1')}
            className="min-h-[34px] rounded-lg bg-sky-500/15 border border-sky-400/45 text-[11px] font-black text-sky-200 hover:bg-sky-500/25 disabled:opacity-40 inline-flex items-center justify-center gap-1.5"
          >
            <Megaphone className="w-3.5 h-3.5" />
            Probar narrador
          </button>
        </div>

        {/* Dynamic Battle Music */}
        <div className="rounded-xl bg-[#070910] border border-[#1E2538] p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs font-black">
            <span className="inline-flex items-center gap-1.5 text-purple-200">
              <Music className="w-3.5 h-3.5 text-purple-400" />
              Música dinámica en combate
            </span>
            <div className="flex items-center gap-2">
              <span className="tabular-nums text-slate-200">
                {Math.round(mixer.musicVolume * 100)}%
              </span>
              <input
                type="checkbox"
                checked={mixer.musicEnabled}
                onChange={(e) =>
                  updatePvpAudioMixer({ musicEnabled: e.target.checked })
                }
                className="accent-purple-400 w-4 h-4"
                aria-label="Activar música dinámica"
              />
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            disabled={!mixer.musicEnabled}
            value={Math.round(mixer.musicVolume * 100)}
            onChange={(e) =>
              updatePvpAudioMixer({ musicVolume: Number(e.target.value) / 100 })
            }
            className="w-full accent-purple-400 disabled:opacity-40"
          />
          <div className="text-[10px] text-slate-400">
            Se acelera automáticamente cuando un luchador baja del 30% de vida o entra en choque.
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-h-[42px] w-full rounded-xl bg-gradient-to-r from-[#E62129] to-[#B91C1C] text-white text-xs font-black inline-flex items-center justify-center gap-1.5"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Listo
        </button>
      </div>
    </Modal>
  );
}
