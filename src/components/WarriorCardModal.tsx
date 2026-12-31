import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Share2, Sparkles } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import { useChibi3DSnapshot } from '../three/chibiStudioRenderer';
import {
  computeDailyStreakSummary,
  getActiveCharacterStage,
  getBestOneRmForExercise,
  getLevelInfo,
} from '../utils/animefit';
import {
  getPvpLeagueForPoints,
  loadPvpSeasonState,
} from '../utils/arenaExtras';
import { kgToDisplay, type WeightUnit } from '../utils/trainingTools';
import { getEquippedGymTitle } from './GymTitlesCard';
import { Modal } from './Modal';

interface WarriorCardModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  weightUnit: WeightUnit;
  titleRefreshKey?: number;
  onToast?: (msg: string) => void;
}

const VOLUME_RANKS = [
  { label: 'Hierro', min: 0, badge: '🔩', color: '#94A3B8' },
  { label: 'Bronce', min: 10000, badge: '🥉', color: '#CD7F32' },
  { label: 'Plata', min: 35000, badge: '🥈', color: '#CBD5E1' },
  { label: 'Oro', min: 80000, badge: '🥇', color: '#FACC15' },
  { label: 'Platino', min: 160000, badge: '💎', color: '#2DD4BF' },
  { label: 'Diamante', min: 300000, badge: '🔷', color: '#38BDF8' },
  { label: 'Maestro', min: 550000, badge: '🔥', color: '#F97316' },
  { label: 'Leyenda', min: 1000000, badge: '👑', color: '#EF4444' },
];

export function WarriorCardModal({
  open,
  onClose,
  user,
  weightUnit,
  titleRefreshKey = 0,
  onToast,
}: WarriorCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const [cardMode, setCardMode] = useState<'stats' | 'victory'>('victory');

  const cardData = useMemo(() => {
    void titleRefreshKey;
    const lv = getLevelInfo(user.xp || 0);
    const stage = getActiveCharacterStage(user);
    const streak = computeDailyStreakSummary(user).currentStreak;
    let totalVolKg = 0;
    for (const e of user.history || []) totalVolKg += Math.max(0, Number(e.volume) || 0);
    let volRank = VOLUME_RANKS[0];
    for (const r of VOLUME_RANKS) {
      if (totalVolKg >= r.min) volRank = r;
    }
    const season = loadPvpSeasonState(user.username);
    const league = getPvpLeagueForPoints(season.points).current;
    const equippedTitle = getEquippedGymTitle(user.username);
    const lifts = [
      {
        label: 'Banca',
        kg: getBestOneRmForExercise(user, 'f_bench_flat', false, 'Press de banca plano con barra'),
      },
      {
        label: 'Sentadilla',
        kg: getBestOneRmForExercise(user, 'f_back_squat', false, 'Sentadilla trasera con barra (Back Squat)'),
      },
      {
        label: 'P. Muerto',
        kg: getBestOneRmForExercise(user, 'f_deadlift', false, 'Peso muerto convencional con barra'),
      },
    ];
    return {
      username: user.username,
      level: lv.level,
      charId: stage.char.id,
      charName: stage.char.name,
      stageName: stage.stageName,
      stageIndex: stage.stageIndex,
      auraColor: stage.char.auraColor || '#E62129',
      streak,
      totalVolKg: Math.round(totalVolKg),
      sessions: (user.history || []).length,
      volRank,
      league,
      equippedTitle,
      lifts,
    };
  }, [user, titleRefreshKey]);

  const portraitUrl = useChibi3DSnapshot(
    open,
    cardData.charId,
    cardData.stageIndex,
    cardData.stageName,
    cardData.level,
    cardData.auraColor,
    'full'
  );

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    setDownloaded(false);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 720;
    const H = cardMode === 'victory' ? 460 : 420;
    canvas.width = W;
    canvas.height = H;

    const drawCard = (portraitImg?: HTMLImageElement | null) => {
      // Background gradient
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#070912');
      bg.addColorStop(0.55, '#111626');
      bg.addColorStop(1, '#1A0B14');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Diagonal energy slash behind character
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(W * 0.52, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, H);
      ctx.lineTo(W * 0.38, H);
      ctx.closePath();
      const slash = ctx.createLinearGradient(W * 0.4, 0, W, H);
      slash.addColorStop(0, `${cardData.auraColor}12`);
      slash.addColorStop(0.6, `${cardData.auraColor}36`);
      slash.addColorStop(1, `${cardData.auraColor}18`);
      ctx.fillStyle = slash;
      ctx.fill();
      ctx.restore();

      // Aura spotlight
      const gx = cardMode === 'victory' ? W - 180 : W - 140;
      const gy = cardMode === 'victory' ? H * 0.48 : 110;
      const glow = ctx.createRadialGradient(gx, gy, 14, gx, gy, 270);
      glow.addColorStop(0, `${cardData.auraColor}66`);
      glow.addColorStop(0.6, `${cardData.auraColor}1A`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // Outer frame
      ctx.strokeStyle = cardData.volRank.color;
      ctx.lineWidth = 3;
      ctx.strokeRect(14, 14, W - 28, H - 28);

      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
      ctx.lineWidth = 1;
      ctx.strokeRect(22, 22, W - 44, H - 44);

      if (cardMode === 'victory') {
        // 3D Victory Pose Hero Showcase on right side
        if (portraitImg) {
          ctx.save();
          // Ground contact glow ring
          const ringG = ctx.createRadialGradient(W - 180, H - 62, 10, W - 180, H - 62, 120);
          ringG.addColorStop(0, `${cardData.auraColor}88`);
          ringG.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = ringG;
          ctx.beginPath();
          ctx.ellipse(W - 180, H - 62, 120, 26, 0, 0, Math.PI * 2);
          ctx.fill();

          const maxH = H - 70;
          const ratio = portraitImg.naturalWidth > 0 ? portraitImg.naturalWidth / portraitImg.naturalHeight : 1;
          const drawH = maxH;
          const drawW = drawH * ratio;
          ctx.drawImage(portraitImg, W - 180 - drawW / 2, H - 56 - drawH, drawW, drawH);
          ctx.restore();
        }

        // Left-side clean editorial victory info
        ctx.fillStyle = '#FACC15';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.fillText('ANIMEFIT · POSE DE VICTORIA', 42, 56);

        ctx.fillStyle = cardData.league.colorHex;
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.fillText(`${cardData.league.badge} Liga ${cardData.league.name}  ·  ${cardData.volRank.badge} ${cardData.volRank.label}`, 42, 80);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 44px system-ui, sans-serif';
        ctx.fillText(cardData.username.toUpperCase(), 42, 134);

        ctx.fillStyle = cardData.auraColor;
        ctx.font = 'bold 18px system-ui, sans-serif';
        ctx.fillText(`${cardData.charName} · ${cardData.stageName} · Nv.${cardData.level}`, 42, 164);

        if (cardData.equippedTitle) {
          ctx.fillStyle = '#CBD5E1';
          ctx.font = '600 14px system-ui, sans-serif';
          ctx.fillText(`${cardData.equippedTitle.icon} ${cardData.equippedTitle.label}`, 42, 190);
        }

        // Hairline divider
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(42, 212);
        ctx.lineTo(395, 212);
        ctx.stroke();

        // Compact 2-stat strip
        ctx.fillStyle = '#94A3B8';
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.fillText('VOLUMEN TOTAL', 42, 238);
        ctx.fillText('RACHA ACTUAL', 228, 238);

        ctx.fillStyle = '#F8FAFC';
        ctx.font = '900 22px system-ui, sans-serif';
        ctx.fillText(`${kgToDisplay(cardData.totalVolKg, weightUnit).toLocaleString()} ${weightUnit}`, 42, 266);
        ctx.fillStyle = '#FB923C';
        ctx.fillText(`${cardData.streak} días`, 228, 266);

        // Top 3 1RMs list
        ctx.fillStyle = '#FACC15';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.fillText('MEJORES 1RM', 42, 310);

        cardData.lifts.forEach((l, i) => {
          const y = 338 + i * 32;
          ctx.fillStyle = '#94A3B8';
          ctx.font = '600 15px system-ui, sans-serif';
          ctx.fillText(l.label, 42, y);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '900 18px system-ui, sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText(l.kg > 0 ? `${kgToDisplay(l.kg, weightUnit)} ${weightUnit}` : '—', 370, y);
          ctx.textAlign = 'left';
          if (i < cardData.lifts.length - 1) {
            ctx.strokeStyle = 'rgba(255,255,255,0.08)';
            ctx.beginPath();
            ctx.moveTo(42, y + 10);
            ctx.lineTo(370, y + 10);
            ctx.stroke();
          }
        });
      } else {
        // Classic Stats Card layout
        ctx.fillStyle = '#FACC15';
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.fillText('ANIMEFIT · TARJETA DE GUERRERO', 44, 58);

        ctx.fillStyle = cardData.league.colorHex;
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`${cardData.league.badge} Liga ${cardData.league.name}`, W - 44, 58);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 42px system-ui, sans-serif';
        ctx.fillText(cardData.username.toUpperCase(), 44, 112);

        ctx.fillStyle = '#FCA5A5';
        ctx.font = 'bold 18px system-ui, sans-serif';
        ctx.fillText(`${cardData.charName} · ${cardData.stageName} · Nv.${cardData.level}`, 44, 142);

        if (cardData.equippedTitle) {
          ctx.fillStyle = '#D8B4FE';
          ctx.font = 'bold 16px system-ui, sans-serif';
          ctx.fillText(`${cardData.equippedTitle.icon} ${cardData.equippedTitle.label}`, 44, 170);
        }

        const stats = [
          { label: 'RANGO GYM', val: `${cardData.volRank.badge} ${cardData.volRank.label}`, col: cardData.volRank.color },
          { label: 'VOLUMEN TOTAL', val: `${kgToDisplay(cardData.totalVolKg, weightUnit).toLocaleString()} ${weightUnit}`, col: '#F1F5F9' },
          { label: 'RACHA ACTUAL', val: `${cardData.streak} días`, col: '#FB923C' },
          { label: 'SESIONES', val: `${cardData.sessions}`, col: '#7DD3FC' },
        ];
        const boxW = (W - 88 - 30) / 4;
        stats.forEach((st, i) => {
          const x = 44 + i * (boxW + 10);
          const y = 200;
          ctx.fillStyle = 'rgba(7,9,16,0.78)';
          ctx.fillRect(x, y, boxW, 74);
          ctx.fillStyle = '#94A3B8';
          ctx.font = 'bold 11px system-ui, sans-serif';
          ctx.fillText(st.label, x + 12, y + 24);
          ctx.fillStyle = st.col;
          ctx.font = '900 18px system-ui, sans-serif';
          ctx.fillText(st.val, x + 12, y + 54);
        });

        ctx.fillStyle = '#FACC15';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.fillText('MEJORES 1RM ESTIMADOS', 44, 306);

        const liftW = (W - 88 - 20) / 3;
        cardData.lifts.forEach((l, i) => {
          const x = 44 + i * (liftW + 10);
          const y = 318;
          ctx.fillStyle = 'rgba(10,12,20,0.84)';
          ctx.fillRect(x, y, liftW, 66);
          ctx.fillStyle = '#CBD5E1';
          ctx.font = 'bold 13px system-ui, sans-serif';
          ctx.fillText(l.label, x + 14, y + 24);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '900 22px system-ui, sans-serif';
          ctx.fillText(l.kg > 0 ? `${kgToDisplay(l.kg, weightUnit)} ${weightUnit}` : '—', x + 14, y + 52);
        });
      }
    };

    if (cardMode === 'victory' && portraitUrl) {
      let cancelled = false;
      const img = new Image();
      img.onload = () => {
        if (!cancelled) drawCard(img);
      };
      img.onerror = () => {
        if (!cancelled) drawCard(null);
      };
      img.src = portraitUrl;
      return () => {
        cancelled = true;
      };
    }

    drawCard(null);
  }, [open, cardData, weightUnit, cardMode, portraitUrl]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const link = document.createElement('a');
      link.download = `animefit-${user.username.toLowerCase()}-${cardMode}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      setDownloaded(true);
      onToast?.('Tarjeta descargada en PNG.');
    } catch {
      onToast?.('No se pudo exportar la imagen en este navegador.');
    }
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (!blob) {
        handleDownload();
        return;
      }
      const file = new File(
        [blob],
        `animefit-${user.username.toLowerCase()}-${cardMode}.png`,
        { type: 'image/png' }
      );
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `AnimeFit · ${cardData.username}`,
          text: `${cardData.charName} (${cardData.stageName}) · Nv.${cardData.level} · Rango ${cardData.volRank.label}`,
          files: [file],
        });
        onToast?.('Tarjeta compartida.');
      } else {
        handleDownload();
      }
    } catch {
      // User dismissed native share sheet or unsupported environment
      onToast?.('Puedes descargar la imagen con el botón PNG.');
    }
  };

  return (
    <Modal open={open} title="Tarjeta de Guerrero" onClose={onClose}>
      <div className="flex flex-col gap-3.5">
        {/* Clean mode switcher: Pose de Victoria vs Tarjeta */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#07090F] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setCardMode('victory')}
            className={`min-h-[38px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
              cardMode === 'victory'
                ? 'bg-[#171D2B] text-[#F8FAFC]'
                : 'text-[#94A3B8] hover:text-[#E2E8F0]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Pose de Victoria
          </button>
          <button
            type="button"
            onClick={() => setCardMode('stats')}
            className={`min-h-[38px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
              cardMode === 'stats'
                ? 'bg-[#171D2B] text-[#F8FAFC]'
                : 'text-[#94A3B8] hover:text-[#E2E8F0]'
            }`}
          >
            Resumen
          </button>
        </div>

        <div className="rounded-xl overflow-hidden bg-[#070910]">
          <canvas ref={canvasRef} className="w-full h-auto block" />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleShare}
            className="min-h-[44px] rounded-xl bg-gradient-to-r from-[#E62129] to-[#F59E0B] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98]"
          >
            <Share2 className="w-4 h-4" />
            Compartir
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[44px] rounded-xl bg-[#10141E] border border-white/[0.1] text-xs font-bold text-[#F1F5F9] inline-flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98]"
          >
            <Download className="w-4 h-4" />
            {downloaded ? 'Descargada' : 'Guardar PNG'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
