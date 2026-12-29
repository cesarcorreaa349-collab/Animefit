import { useEffect, useState } from 'react';
import { Eye, MessageSquareQuote, Sparkles, Volume2 } from 'lucide-react';
import {
  loadPvpEntranceConfig,
  PVP_INTRO_EFFECTS,
  PVP_INTRO_PRESETS,
  PVP_KO_EFFECTS,
  PVP_KO_PRESETS,
  type PvpEntranceKoConfig,
  savePvpEntranceConfig,
} from '../utils/pvpEntranceKo';
import { speakCombatPhrase } from '../utils/voiceEngine';
import { Modal } from './Modal';
import { PvpIntroOverlay, PvpKoCelebrationBanner } from './PvpEntranceKoOverlay';

interface PvpEntranceKoCustomizerProps {
  open: boolean;
  onClose: () => void;
  username: string;
  charId: string;
  stageName?: string;
  level?: number;
  onSaved?: (config: PvpEntranceKoConfig) => void;
}

export function PvpEntranceKoCustomizer({
  open,
  onClose,
  username,
  charId,
  stageName,
  level = 1,
  onSaved,
}: PvpEntranceKoCustomizerProps) {
  const [draft, setDraft] = useState<PvpEntranceKoConfig>(() =>
    loadPvpEntranceConfig(username)
  );
  const [previewKey, setPreviewKey] = useState<number>(0);
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(loadPvpEntranceConfig(username));
      setSavedFeedback(false);
    }
  }, [open, username]);

  const handleSave = () => {
    const saved = savePvpEntranceConfig(username, draft);
    onSaved?.(saved);
    setSavedFeedback(true);
    window.setTimeout(() => {
      setSavedFeedback(false);
      onClose();
    }, 550);
  };

  const triggerPreview = () => {
    setPreviewKey((k) => k + 1);
    if (draft.speakOnStart) {
      speakCombatPhrase(`preview_${username}`, charId, 'battle_start', draft.introPhrase);
    }
  };

  return (
    <Modal open={open} title="Frase de Entrada y Celebración K.O." onClose={onClose}>
      <div className="flex flex-col gap-3.5 max-h-[75vh] overflow-y-auto pr-0.5">
        {/* Live Preview */}
        <div className="rounded-xl bg-[#06080E] border border-[#1E2538] p-2.5 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 inline-flex items-center gap-1">
              <Eye className="w-3.5 h-3.5 text-amber-300" />
              Vista previa en duelo
            </span>
            <button
              type="button"
              onClick={triggerPreview}
              className="px-2.5 py-1 rounded-lg bg-indigo-500/20 border border-indigo-400/50 text-[10px] font-black text-indigo-200 inline-flex items-center gap-1 hover:bg-indigo-500/30"
            >
              <Volume2 className="w-3 h-3" />
              Probar entrada
            </button>
          </div>
          <PvpIntroOverlay
            triggerKey={previewKey || 'static_preview'}
            username={username}
            charId={charId}
            stageName={stageName}
            level={level}
            config={{ ...draft, showOverlays: true }}
            durationMs={60000}
          />
          <PvpKoCelebrationBanner
            winnerName={username}
            config={{ ...draft, showOverlays: true }}
            compact
          />
        </div>

        {/* Intro Battle Cry */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-black text-amber-200 inline-flex items-center gap-1.5">
            <MessageSquareQuote className="w-3.5 h-3.5" />
            Grito de entrada (máx. 64 caracteres)
          </label>
          <input
            type="text"
            maxLength={64}
            value={draft.introPhrase}
            onChange={(e) => setDraft({ ...draft, introPhrase: e.target.value })}
            placeholder="Escribe tu frase antes de pelear..."
            className="min-h-[40px] rounded-xl bg-[#070910] border border-[#242D42] px-3 text-xs font-bold text-white focus:outline-none focus:border-amber-400"
          />
          <div className="flex flex-wrap gap-1.5">
            {PVP_INTRO_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setDraft({ ...draft, introPhrase: preset })}
                className={`px-2 py-1 rounded-lg border text-[10px] font-bold transition ${
                  draft.introPhrase === preset
                    ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                    : 'bg-[#080B12] border-[#1D2434] text-slate-300 hover:border-slate-500'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5 mt-1">
            {PVP_INTRO_EFFECTS.map((ef) => {
              const selected = draft.introEffect === ef.id;
              return (
                <button
                  key={ef.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, introEffect: ef.id })}
                  className={`rounded-xl border px-2.5 py-2 text-left transition ${
                    selected
                      ? 'bg-[#121622] text-white'
                      : 'bg-[#070910] border-[#1B2232] text-slate-300 hover:border-slate-600'
                  }`}
                  style={selected ? { borderColor: ef.colorHex } : undefined}
                >
                  <div className="text-[11px] font-black flex items-center gap-1">
                    <span>{ef.icon}</span>
                    <span className="truncate">{ef.label}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                    {ef.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* K.O. Celebration */}
        <div className="flex flex-col gap-2 pt-2 border-t border-[#1A2132]">
          <label className="text-xs font-black text-rose-200 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Celebración de K.O. (máx. 64 caracteres)
          </label>
          <input
            type="text"
            maxLength={64}
            value={draft.koPhrase}
            onChange={(e) => setDraft({ ...draft, koPhrase: e.target.value })}
            placeholder="Frase al ganar por K.O...."
            className="min-h-[40px] rounded-xl bg-[#070910] border border-[#242D42] px-3 text-xs font-bold text-white focus:outline-none focus:border-rose-400"
          />
          <div className="flex flex-wrap gap-1.5">
            {PVP_KO_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setDraft({ ...draft, koPhrase: preset })}
                className={`px-2 py-1 rounded-lg border text-[10px] font-bold transition ${
                  draft.koPhrase === preset
                    ? 'bg-rose-500/20 border-rose-400 text-rose-100'
                    : 'bg-[#080B12] border-[#1D2434] text-slate-300 hover:border-slate-500'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5 mt-1">
            {PVP_KO_EFFECTS.map((ef) => {
              const selected = draft.koEffect === ef.id;
              return (
                <button
                  key={ef.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, koEffect: ef.id })}
                  className={`rounded-xl border px-2.5 py-2 text-left transition ${
                    selected
                      ? 'bg-[#121622] text-white'
                      : 'bg-[#070910] border-[#1B2232] text-slate-300 hover:border-slate-600'
                  }`}
                  style={selected ? { borderColor: ef.colorHex } : undefined}
                >
                  <div className="text-[11px] font-black flex items-center gap-1">
                    <span>{ef.icon}</span>
                    <span className="truncate">{ef.label}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                    {ef.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <label className="rounded-xl bg-[#070910] border border-[#1E2538] px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-bold text-slate-200 cursor-pointer">
            <span>Mostrar en duelos</span>
            <input
              type="checkbox"
              checked={draft.showOverlays}
              onChange={(e) => setDraft({ ...draft, showOverlays: e.target.checked })}
              className="accent-amber-400 w-4 h-4"
            />
          </label>
          <label className="rounded-xl bg-[#070910] border border-[#1E2538] px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-bold text-slate-200 cursor-pointer">
            <span>Voz al iniciar duelo</span>
            <input
              type="checkbox"
              checked={draft.speakOnStart}
              onChange={(e) => setDraft({ ...draft, speakOnStart: e.target.checked })}
              className="accent-amber-400 w-4 h-4"
            />
          </label>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-black text-slate-200"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="min-h-[42px] rounded-xl bg-gradient-to-r from-[#E62129] to-amber-500 text-white text-xs font-black hover:brightness-110"
          >
            {savedFeedback ? '✓ Guardado' : 'Guardar estilo'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
