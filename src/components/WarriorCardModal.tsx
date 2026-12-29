import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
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
      charName: stage.char.name,
      stageName: stage.stageName,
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

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    setDownloaded(false);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 720;
    const H = 420;
    canvas.width = W;
    canvas.height = H;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#090B14');
    bg.addColorStop(0.55, '#131829');
    bg.addColorStop(1, '#1A0B14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Aura glow
    const glow = ctx.createRadialGradient(W - 140, 110, 15, W - 140, 110, 260);
    glow.addColorStop(0, `${cardData.auraColor}55`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Outer frame
    ctx.strokeStyle = cardData.volRank.color;
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, W - 28, H - 28);

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    // Top badge
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('ANIMEFIT · TARJETA DE GUERRERO', 44, 58);

    ctx.fillStyle = cardData.league.colorHex;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${cardData.league.badge} Liga ${cardData.league.name}`, W - 44, 58);
    ctx.textAlign = 'left';

    // Username & title
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 42px system-ui, sans-serif';
    ctx.fillText(cardData.username.toUpperCase(), 44, 112);

    ctx.fillStyle = '#FCA5A5';
    ctx.font = 'bold 18px system-ui, sans-serif';
    const subLine = `${cardData.charName} · ${cardData.stageName} · Nv.${cardData.level}`;
    ctx.fillText(subLine, 44, 142);

    if (cardData.equippedTitle) {
      ctx.fillStyle = '#D8B4FE';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(`${cardData.equippedTitle.icon} ${cardData.equippedTitle.label}`, 44, 170);
    }

    // Stat pills row
    const stats = [
      { label: 'RANGO GYM', val: `${cardData.volRank.badge} ${cardData.volRank.label}`, col: cardData.volRank.color },
      { label: 'VOLUMEN TOTAL', val: `${kgToDisplay(cardData.totalVolKg, weightUnit).toLocaleString()} ${weightUnit}`, col: '#F1F5F9' },
      { label: 'RACHA ACTUAL', val: `🔥 ${cardData.streak} días`, col: '#FB923C' },
      { label: 'SESIONES', val: `${cardData.sessions}`, col: '#7DD3FC' },
    ];
    const boxW = (W - 88 - 30) / 4;
    stats.forEach((st, i) => {
      const x = 44 + i * (boxW + 10);
      const y = 198;
      ctx.fillStyle = 'rgba(7,9,16,0.85)';
      ctx.fillRect(x, y, boxW, 74);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, boxW, 74);
      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText(st.label, x + 12, y + 24);
      ctx.fillStyle = st.col;
      ctx.font = '900 18px system-ui, sans-serif';
      ctx.fillText(st.val, x + 12, y + 54);
    });

    // Top 3 1RMs
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('MEJORES 1RM ESTIMADOS', 44, 304);

    const liftW = (W - 88 - 20) / 3;
    cardData.lifts.forEach((l, i) => {
      const x = 44 + i * (liftW + 10);
      const y = 316;
      ctx.fillStyle = 'rgba(10,12,20,0.9)';
      ctx.fillRect(x, y, liftW, 66);
      ctx.strokeStyle = `${cardData.auraColor}66`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, liftW, 66);
      ctx.fillStyle = '#CBD5E1';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(l.label, x + 14, y + 24);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 22px system-ui, sans-serif';
      const valStr = l.kg > 0 ? `${kgToDisplay(l.kg, weightUnit)} ${weightUnit}` : '—';
      ctx.fillText(valStr, x + 14, y + 52);
    });
  }, [open, cardData, weightUnit]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const link = document.createElement('a');
      link.download = `animefit-${user.username.toLowerCase()}-card.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      setDownloaded(true);
      onToast?.('Tarjeta de Guerrero descargada en PNG.');
    } catch {
      onToast?.('No se pudo exportar la imagen en este navegador.');
    }
  };

  return (
    <Modal open={open} title="Tarjeta de Guerrero" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div className="rounded-xl overflow-hidden border border-amber-400/40 bg-[#070910]">
          <canvas
            ref={canvasRef}
            className="w-full h-auto block"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[42px] rounded-xl bg-gradient-to-r from-[#E62129] to-[#F59E0B] text-white text-xs font-black inline-flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            {downloaded ? 'Descargada ✓' : 'Descargar PNG'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-black text-[#F1F5F9] inline-flex items-center justify-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            Cerrar
          </button>
        </div>
      </div>
    </Modal>
  );
}
