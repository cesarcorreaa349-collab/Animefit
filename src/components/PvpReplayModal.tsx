import { useEffect, useState } from 'react';
import { Download, Pause, Play, Share2, X } from 'lucide-react';
import {
  dataUrlToBlob,
  exportReplayAsWebm,
  shareOrDownloadReplay,
  triggerDownloadBlob,
  type ReplayFrame,
} from '../utils/pvpReplayRecorder';

interface PvpReplayModalProps {
  open: boolean;
  frames: ReplayFrame[];
  title: string;
  onClose: () => void;
}

export function PvpReplayModal({ open, frames, title, onClose }: PvpReplayModalProps) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [busy, setBusy] = useState<'save' | 'share' | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setIndex(0);
    setPlaying(true);
    setToast(null);
  }, [open, frames.length]);

  useEffect(() => {
    if (!open || !playing || frames.length <= 1) return;
    const ms = slowMo ? 210 : 105;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1 >= frames.length ? 0 : prev + 1));
    }, ms);
    return () => window.clearInterval(timer);
  }, [open, playing, slowMo, frames.length]);

  if (!open || frames.length === 0) return null;

  const activeFrame = frames[Math.min(index, frames.length - 1)];
  const totalSec = ((frames.length * 0.108)).toFixed(1);

  const handleSave = async () => {
    if (busy) return;
    setBusy('save');
    setToast(null);
    try {
      const video = await exportReplayAsWebm(frames, slowMo ? 6 : 10);
      if (video) {
        triggerDownloadBlob(video, `animefit_replay_${Date.now()}.webm`);
        setToast('✓ Clip WebM descargado');
      } else {
        const blob = await dataUrlToBlob(activeFrame.dataUrl);
        triggerDownloadBlob(blob, `animefit_ko_${Date.now()}.jpg`);
        setToast('✓ Imagen del frame guardada');
      }
    } catch {
      setToast('No se pudo exportar el clip.');
    } finally {
      setBusy(null);
    }
  };

  const handleShare = async () => {
    if (busy) return;
    setBusy('share');
    setToast(null);
    const res = await shareOrDownloadReplay(frames, title, true);
    if (res === 'shared') setToast('✓ Compartido');
    else if (res === 'downloaded-video') setToast('✓ Clip descargado para compartir');
    else if (res === 'downloaded-image') setToast('✓ Imagen guardada para compartir');
    else setToast('No se pudo compartir en este navegador.');
    setBusy(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03050B]/90 p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-amber-400/60 bg-[#0A0E19] p-4 shadow-2xl space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
              Replay · Últimos {totalSec}s
            </div>
            <h4 className="text-sm font-black text-white truncate">{title}</h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar replay"
            className="w-8 h-8 rounded-lg border border-white/10 bg-[#060912] flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-white/15 bg-black aspect-[4/5] max-h-[54vh] mx-auto">
          <img
            src={activeFrame.dataUrl}
            alt={`Frame ${index + 1}`}
            className="w-full h-full object-contain select-none"
            draggable={false}
          />
          {slowMo && (
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-amber-400 text-[#070A12] text-[10px] font-black uppercase">
              0.5× Lenta
            </span>
          )}
          <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/70 border border-white/15 text-[10px] font-black text-white tabular-nums">
            {index + 1}/{frames.length}
          </span>
        </div>

        <div className="space-y-2">
          <input
            type="range"
            min={0}
            max={Math.max(0, frames.length - 1)}
            value={Math.min(index, frames.length - 1)}
            onChange={(e) => {
              setPlaying(false);
              setIndex(Number(e.target.value));
            }}
            className="w-full accent-amber-400"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="flex-1 min-h-[38px] rounded-xl border border-white/15 bg-[#121829] text-xs font-black text-white inline-flex items-center justify-center gap-1.5"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? 'Pausa' : 'Reproducir'}
            </button>
            <button
              type="button"
              onClick={() => setSlowMo((s) => !s)}
              className={`min-h-[38px] px-3 rounded-xl border text-xs font-black ${
                slowMo
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-white/15 bg-[#121829] text-slate-300'
              }`}
            >
              {slowMo ? '0.5×' : '1×'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleSave}
              className="flex-1 min-h-[40px] rounded-xl af-energy-btn text-xs font-black text-white inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              {busy === 'save' ? 'Guardando...' : 'Guardar clip'}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleShare}
              className="flex-1 min-h-[40px] rounded-xl af-crimson-btn text-xs font-black text-white inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <Share2 className="w-3.5 h-3.5" />
              {busy === 'share' ? 'Preparando...' : 'Compartir'}
            </button>
          </div>
          {toast && (
            <div className="text-center text-[11px] font-black text-emerald-300">{toast}</div>
          )}
        </div>
      </div>
    </div>
  );
}
