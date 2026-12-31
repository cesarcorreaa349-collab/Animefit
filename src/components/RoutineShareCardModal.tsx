import { useEffect, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import type { Routine, UserProfile } from '../types/animefit';
import { getExerciseById } from '../utils/animefit';
import { Modal } from './Modal';
import { triggerHapticTap } from '../utils/haptics';

interface RoutineShareCardModalProps {
  routine: Routine | null;
  user: UserProfile;
  onClose: () => void;
  onToast?: (msg: string) => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function RoutineShareCardModal({
  routine,
  user,
  onClose,
  onToast,
}: RoutineShareCardModalProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [blobState, setBlobState] = useState<Blob | null>(null);

  useEffect(() => {
    if (!routine) {
      setDataUrl(null);
      setBlobState(null);
      return;
    }

    const canvas = document.createElement('canvas');
    const W = 900;
    const rows = routine.exercises.slice(0, 12);
    const H = Math.max(760, 320 + rows.length * 76 + 130);
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0D1018');
    bg.addColorStop(1, '#06070B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle top accent bar
    const accent = ctx.createLinearGradient(0, 0, W, 0);
    accent.addColorStop(0, '#E62129');
    accent.addColorStop(1, '#F59E0B');
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, W, 10);

    // Brand label
    ctx.fillStyle = '#F87171';
    ctx.font = '800 24px system-ui, -apple-system, sans-serif';
    ctx.fillText('ANIMEFIT · FICHA DE RUTINA', 56, 78);

    // Routine title
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '900 46px system-ui, -apple-system, sans-serif';
    const titleText =
      routine.name.length > 26
        ? `${routine.name.slice(0, 25)}…`
        : routine.name;
    ctx.fillText(titleText, 56, 144);

    // Meta summary
    const totalSets = routine.exercises.reduce((a, b) => a + (b.sets || 0), 0);
    const estMin = Math.max(20, Math.round(totalSets * 2.5));
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `Por ${routine.author || user.username}  ·  ${routine.exercises.length} ejercicios  ·  ${totalSets} series  ·  ~${estMin} min`,
      56,
      190
    );

    // Muscles strip
    const muscles = Array.from(
      new Set(
        routine.exercises
          .map((it) => getExerciseById(it.exId, user)?.muscle)
          .filter((m): m is NonNullable<typeof m> => Boolean(m))
      )
    );
    if (muscles.length > 0) {
      ctx.fillStyle = '#FACC15';
      ctx.font = '700 21px system-ui, -apple-system, sans-serif';
      ctx.fillText(`Músculos: ${muscles.join(' · ')}`, 56, 232);
    }

    // Divider
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(56, 260, W - 112, 2);

    // Exercise rows
    rows.forEach((it, idx) => {
      const y = 290 + idx * 76;
      const exDef = getExerciseById(it.exId, user);
      const exName = exDef?.name || it.exId;
      const clippedName =
        exName.length > 38 ? `${exName.slice(0, 37)}…` : exName;

      drawRoundedRect(ctx, 56, y, W - 112, 62, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#F59E0B';
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(`${idx + 1}.`, 78, y + 39);

      ctx.fillStyle = '#F1F5F9';
      ctx.font = '700 24px system-ui, -apple-system, sans-serif';
      ctx.fillText(clippedName, 118, y + 39);

      const meta = `${it.sets} × ${it.targetReps || '8–12'}`;
      ctx.fillStyle = '#FCA5A5';
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(meta, W - 78, y + 39);
      ctx.textAlign = 'left';
    });

    if (routine.exercises.length > 12) {
      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `+ ${routine.exercises.length - 12} ejercicios más en la app`,
        56,
        H - 90
      );
    }

    // Footer
    ctx.fillStyle = '#64748B';
    ctx.font = '600 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `Generado con AnimeFit · ${new Date().toLocaleDateString('es-ES')}`,
      56,
      H - 42
    );

    setDataUrl(canvas.toDataURL('image/png'));
    canvas.toBlob((b) => setBlobState(b), 'image/png');
  }, [routine, user]);

  const handleDownload = () => {
    if (!dataUrl || !routine) return;
    triggerHapticTap();
    const safeName = routine.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .slice(0, 28);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `rutina_${safeName || 'animefit'}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onToast?.('Ficha PNG de la rutina descargada.');
  };

  const handleShare = async () => {
    if (!blobState || !routine) return;
    triggerHapticTap();
    const nav = navigator as Navigator & {
      canShare?: (data: ShareData) => boolean;
    };
    const file = new File([blobState], 'rutina_animefit.png', {
      type: 'image/png',
    });
    if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
      try {
        await nav.share({
          title: `Rutina: ${routine.name}`,
          text: `Mira mi rutina "${routine.name}" en AnimeFit.`,
          files: [file],
        });
        return;
      } catch {
        // user canceled or unsupported — fall back to download
      }
    }
    handleDownload();
  };

  return (
    <Modal
      open={routine !== null}
      title="Ficha para compartir rutina"
      onClose={onClose}
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col gap-3">
        {dataUrl && (
          <img
            src={dataUrl}
            alt={`Ficha de rutina ${routine?.name || ''}`}
            className="w-full rounded-xl border af-divider shadow-lg"
          />
        )}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[42px] rounded-xl af-control-surface text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            Descargar PNG
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="af-crimson-btn min-h-[42px] rounded-xl text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
          >
            <Share2 className="w-4 h-4" />
            Compartir
          </button>
        </div>
      </div>
    </Modal>
  );
}
