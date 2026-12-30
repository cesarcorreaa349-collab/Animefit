import { useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import { Modal } from './Modal';
import { triggerHapticTap } from '../utils/haptics';

export interface ShareableSessionPayload {
  title: string;
  dateLabel: string;
  athleteName: string;
  volumeLabel: string;
  setsCount: number;
  durationLabel: string;
  prCount: number;
  streakCount?: number;
  subtitle?: string;
}

interface SessionShareCardModalProps {
  open: boolean;
  onClose: () => void;
  session: ShareableSessionPayload | null;
  onToast?: (msg: string) => void;
}

function drawShareCardCanvas(
  session: ShareableSessionPayload,
  variant: 'dark' | 'light'
): HTMLCanvasElement {
  const W = 720;
  const H = 900;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const isLight = variant === 'light';
  const bg = isLight ? '#F6F7F9' : '#090B10';
  const cardBg = isLight ? '#FFFFFF' : '#10141E';
  const border = isLight ? 'rgba(15,23,42,0.10)' : 'rgba(255,255,255,0.10)';
  const primaryText = isLight ? '#0F172A' : '#F8FAFC';
  const mutedText = isLight ? '#64748B' : '#94A3B8';
  const accent = '#E62129';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top accent line
  ctx.fillStyle = accent;
  ctx.fillRect(64, 72, 48, 4);

  // Brand mark
  ctx.textAlign = 'left';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = primaryText;
  ctx.fillText('ANIME', 64, 122);
  const wAnime = ctx.measureText('ANIME').width;
  ctx.fillStyle = accent;
  ctx.fillText('FIT', 64 + wAnime + 2, 122);

  // Date right-aligned
  ctx.textAlign = 'right';
  ctx.font = '500 18px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = mutedText;
  ctx.fillText(session.dateLabel, W - 64, 120);

  // Workout Title
  ctx.textAlign = 'left';
  ctx.font = '700 44px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = primaryText;
  ctx.fillText(session.title.slice(0, 26), 64, 210);

  // Athlete subtitle
  ctx.font = '500 22px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = mutedText;
  const sub = [session.athleteName, session.subtitle].filter(Boolean).join(' · ');
  ctx.fillText(sub.slice(0, 42), 64, 252);

  // Main Minimal Metrics Panel
  const px = 64;
  const py = 310;
  const pw = W - 128;
  const ph = 350;
  ctx.fillStyle = cardBg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 28);
  ctx.fill();
  ctx.stroke();

  const cells = [
    { label: 'Volumen total', value: session.volumeLabel, highlight: false },
    { label: 'Récords (PR)', value: String(session.prCount), highlight: session.prCount > 0 },
    { label: 'Series completadas', value: String(session.setsCount), highlight: false },
    { label: 'Duración', value: session.durationLabel, highlight: false },
  ];

  // Hairline dividers
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px + 32, py + ph / 2);
  ctx.lineTo(px + pw - 32, py + ph / 2);
  ctx.moveTo(px + pw / 2, py + 32);
  ctx.lineTo(px + pw / 2, py + ph - 32);
  ctx.stroke();

  cells.forEach((cell, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = px + col * (pw / 2) + 42;
    const cy = py + row * (ph / 2) + 74;

    ctx.textAlign = 'left';
    ctx.font = '500 17px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = mutedText;
    ctx.fillText(cell.label, cx, cy);

    ctx.font = '700 42px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = cell.highlight ? accent : primaryText;
    ctx.fillText(cell.value, cx, cy + 54);
  });

  // Streak line below card
  if (session.streakCount && session.streakCount > 0) {
    ctx.textAlign = 'left';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = primaryText;
    ctx.fillText(`Racha activa: ${session.streakCount} días`, 64, 732);
  }

  // Quiet footer
  ctx.textAlign = 'left';
  ctx.font = '500 17px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = mutedText;
  ctx.fillText('Constancia y progreso real.', 64, H - 72);

  return canvas;
}

export function SessionShareCardModal({
  open,
  onClose,
  session,
  onToast,
}: SessionShareCardModalProps) {
  const [variant, setVariant] = useState<'dark' | 'light'>('dark');
  const [busy, setBusy] = useState(false);

  if (!open || !session) return null;

  const isLight = variant === 'light';

  const handleDownload = () => {
    triggerHapticTap();
    try {
      const canvas = drawShareCardCanvas(session, variant);
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `animefit-resumen-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onToast?.('Tarjeta PNG descargada.');
    } catch {
      onToast?.('No se pudo generar la imagen en este dispositivo.');
    }
  };

  const handleShare = async () => {
    triggerHapticTap();
    setBusy(true);
    try {
      const canvas = drawShareCardCanvas(session, variant);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      const shareText = `${session.title} · ${session.volumeLabel} · ${session.setsCount} series · ${session.prCount} PR${session.streakCount ? ` · Racha ${session.streakCount}d` : ''}`;

      if (blob && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        const file = new File([blob], 'animefit-resumen.png', { type: 'image/png' });
        const canShareFiles =
          typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
        if (canShareFiles) {
          await navigator.share({
            title: session.title,
            text: shareText,
            files: [file],
          });
          setBusy(false);
          return;
        }
        await navigator.share({ title: session.title, text: shareText });
        setBusy(false);
        return;
      }

      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        onToast?.('Resumen copiado al portapapeles.');
      }
      handleDownload();
    } catch {
      // user canceled share dialog or unsupported
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} title="Resumen compartible" onClose={onClose}>
      <div className="flex flex-col gap-4">
        {/* Card Theme Toggle */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-[#94A3B8] af-muted-text">
            Estilo de tarjeta
          </span>
          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#07090F] border border-white/[0.08] af-subsurface">
            {(
              [
                { id: 'dark', label: 'Oscuro' },
                { id: 'light', label: 'Claro' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  triggerHapticTap();
                  setVariant(opt.id);
                }}
                className={`min-h-[30px] px-3 rounded-md text-xs font-semibold transition-colors ${
                  variant === opt.id
                    ? 'bg-[#171D2B] text-[#F8FAFC] af-active-seg'
                    : 'text-[#94A3B8] af-muted-text'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Minimal Card Preview */}
        <div
          className={`rounded-2xl p-5 border transition-colors ${
            isLight
              ? 'bg-[#F6F7F9] border-slate-200 text-slate-900'
              : 'bg-[#090B10] border-white/10 text-[#F8FAFC]'
          }`}
        >
          <div className="w-9 h-0.5 bg-[#E62129] mb-3" />
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold tracking-wider">
              ANIME<span className="text-[#E62129]">FIT</span>
            </span>
            <span className={isLight ? 'text-slate-500' : 'text-[#94A3B8]'}>
              {session.dateLabel}
            </span>
          </div>

          <div className="mt-4 space-y-0.5">
            <h4 className="text-xl font-bold leading-tight">{session.title}</h4>
            <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-[#94A3B8]'}`}>
              {session.athleteName}
              {session.subtitle ? ` · ${session.subtitle}` : ''}
            </p>
          </div>

          <div
            className={`mt-4 rounded-xl border grid grid-cols-2 overflow-hidden tabular-nums ${
              isLight
                ? 'bg-white border-slate-200 divide-slate-200'
                : 'bg-[#10141E] border-white/[0.08] divide-white/[0.08]'
            }`}
          >
            <div
              className={`p-3 border-b border-r ${
                isLight ? 'border-slate-200' : 'border-white/[0.08]'
              }`}
            >
              <div className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-[#94A3B8]'}`}>
                Volumen
              </div>
              <div className="text-lg font-bold mt-0.5">{session.volumeLabel}</div>
            </div>
            <div
              className={`p-3 border-b ${
                isLight ? 'border-slate-200' : 'border-white/[0.08]'
              }`}
            >
              <div className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-[#94A3B8]'}`}>
                Récords (PR)
              </div>
              <div
                className={`text-lg font-bold mt-0.5 ${
                  session.prCount > 0 ? 'text-[#E62129]' : ''
                }`}
              >
                {session.prCount}
              </div>
            </div>
            <div
              className={`p-3 border-r ${
                isLight ? 'border-slate-200' : 'border-white/[0.08]'
              }`}
            >
              <div className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-[#94A3B8]'}`}>
                Series
              </div>
              <div className="text-lg font-bold mt-0.5">{session.setsCount}</div>
            </div>
            <div className="p-3">
              <div className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-[#94A3B8]'}`}>
                Duración
              </div>
              <div className="text-lg font-bold mt-0.5">{session.durationLabel}</div>
            </div>
          </div>

          {session.streakCount !== undefined && session.streakCount > 0 && (
            <p className="mt-3 text-xs font-semibold tabular-nums">
              Racha activa: {session.streakCount}{' '}
              {session.streakCount === 1 ? 'día' : 'días'}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[44px] rounded-xl bg-[#141925] border border-white/10 text-xs font-semibold text-[#F1F5F9] inline-flex items-center justify-center gap-1.5 af-control-surface"
          >
            <Download className="w-4 h-4" />
            <span>Descargar PNG</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleShare()}
            className="min-h-[44px] rounded-xl af-crimson-btn text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <Share2 className="w-4 h-4" />
            <span>{busy ? 'Preparando...' : 'Compartir'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
