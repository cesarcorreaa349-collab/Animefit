import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Share2 } from 'lucide-react';
import type { UserProfile, WorkoutHistoryEntry } from '../types/animefit';
import {
  calculateEstimated1RM,
  formatDuration,
  getExerciseById,
  getLevelInfo,
} from '../utils/animefit';
import { kgToDisplay, type WeightUnit } from '../utils/trainingTools';
import { Modal } from './Modal';
import { triggerHapticTap } from '../utils/haptics';

interface MonthlyShareCardModalProps {
  open: boolean;
  user: UserProfile;
  weightUnit: WeightUnit;
  onClose: () => void;
  onToast?: (msg: string) => void;
}

interface MonthOption {
  year: number;
  month: number; // 0-11
  label: string;
}

interface MonthlyStats {
  label: string;
  sessionsCount: number;
  totalVolumeKg: number;
  prevVolumeKg: number;
  volumeDeltaKg: number | null;
  totalSets: number;
  totalDurationMs: number;
  totalXp: number;
  bestStreak: number;
  topMuscles: Array<{ muscle: string; sets: number }>;
  topLifts: Array<{ name: string; weightKg: number; reps: number; isPr: boolean }>;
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

function formatMonthLabel(year: number, month: number): string {
  const dt = new Date(year, month, 1);
  const raw = dt.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function computeBestDayStreak(entries: WorkoutHistoryEntry[]): number {
  const dayKeys = Array.from(
    new Set(
      entries
        .map((e) => {
          const dt = new Date(e.date);
          if (Number.isNaN(dt.getTime())) return '';
          return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
            dt.getDate()
          ).padStart(2, '0')}`;
        })
        .filter(Boolean)
    )
  ).sort();
  if (dayKeys.length === 0) return 0;

  let best = 1;
  let current = 1;
  for (let i = 1; i < dayKeys.length; i++) {
    const prev = new Date(`${dayKeys[i - 1]}T12:00:00`).getTime();
    const cur = new Date(`${dayKeys[i]}T12:00:00`).getTime();
    const diffDays = Math.round((cur - prev) / 86400000);
    if (diffDays === 1) {
      current += 1;
      if (current > best) best = current;
    } else if (diffDays > 1) {
      current = 1;
    }
  }
  return best;
}

function buildMonthlyStats(
  user: UserProfile,
  year: number,
  month: number
): MonthlyStats {
  const startMs = new Date(year, month, 1, 0, 0, 0, 0).getTime();
  const endMs = new Date(year, month + 1, 0, 23, 59, 59, 999).getTime();
  const prevStartMs = new Date(year, month - 1, 1, 0, 0, 0, 0).getTime();
  const prevEndMs = startMs - 1;

  const entries: WorkoutHistoryEntry[] = [];
  const prevEntries: WorkoutHistoryEntry[] = [];

  for (const h of user.history || []) {
    const t = new Date(h.date).getTime();
    if (!Number.isFinite(t)) continue;
    if (t >= startMs && t <= endMs) entries.push(h);
    else if (t >= prevStartMs && t <= prevEndMs) prevEntries.push(h);
  }

  let totalVolumeKg = 0;
  let totalSets = 0;
  let totalDurationMs = 0;
  let totalXp = 0;
  const muscleCounts = new Map<string, number>();
  const bestByExercise = new Map<
    string,
    { name: string; weightKg: number; reps: number; est1Rm: number; isPr: boolean }
  >();

  for (const e of entries) {
    totalVolumeKg += Number.isFinite(e.volume) ? Math.max(0, Math.round(e.volume)) : 0;
    totalSets += Number.isFinite(e.sets) ? Math.max(0, Math.round(e.sets)) : 0;
    totalDurationMs += Number.isFinite(e.durationMs) ? Math.max(0, e.durationMs) : 0;
    totalXp += Number.isFinite(e.xp) ? Math.max(0, Math.round(e.xp)) : 0;

    for (const exItem of e.exercises || []) {
      const def = getExerciseById(exItem.exId, user);
      const exName = exItem.exName || def?.name || 'Ejercicio';
      const doneSets = (exItem.sets || []).filter((s) => s.done);
      if (doneSets.length > 0 && def?.muscle && def.muscle !== 'Cardio') {
        muscleCounts.set(def.muscle, (muscleCounts.get(def.muscle) || 0) + doneSets.length);
      }
      if (!def?.isCardio) {
        for (const s of doneSets) {
          const w = Number(s.weight) || 0;
          const r = Number(s.reps) || 0;
          if (w <= 0 || r <= 0) continue;
          const est = calculateEstimated1RM(w, r);
          const key = exName.toLowerCase();
          const prev = bestByExercise.get(key);
          const isPr = Boolean(s.isPR || s.isOneRmPR);
          if (
            !prev ||
            (isPr && !prev.isPr) ||
            (isPr === prev.isPr && est > prev.est1Rm)
          ) {
            bestByExercise.set(key, { name: exName, weightKg: w, reps: r, est1Rm: est, isPr });
          }
        }
      }
    }
  }

  const prevVolumeKg = prevEntries.reduce(
    (acc, e) => acc + (Number.isFinite(e.volume) ? Math.max(0, Math.round(e.volume)) : 0),
    0
  );

  const topMuscles = Array.from(muscleCounts.entries())
    .map(([muscle, sets]) => ({ muscle, sets }))
    .sort((a, b) => b.sets - a.sets)
    .slice(0, 3);

  const topLifts = Array.from(bestByExercise.values())
    .sort((a, b) => {
      if (a.isPr !== b.isPr) return a.isPr ? -1 : 1;
      return b.est1Rm - a.est1Rm;
    })
    .slice(0, 3)
    .map(({ name, weightKg, reps, isPr }) => ({ name, weightKg, reps, isPr }));

  return {
    label: formatMonthLabel(year, month),
    sessionsCount: entries.length,
    totalVolumeKg,
    prevVolumeKg,
    volumeDeltaKg: prevEntries.length > 0 ? totalVolumeKg - prevVolumeKg : null,
    totalSets,
    totalDurationMs,
    totalXp,
    bestStreak: computeBestDayStreak(entries),
    topMuscles,
    topLifts,
  };
}

export function MonthlyShareCardModal({
  open,
  user,
  weightUnit,
  onClose,
  onToast,
}: MonthlyShareCardModalProps) {
  const monthOptions = useMemo<MonthOption[]>(() => {
    const now = new Date();
    const seen = new Set<string>();
    const list: MonthOption[] = [];
    const add = (y: number, m: number) => {
      const k = `${y}-${m}`;
      if (seen.has(k)) return;
      seen.add(k);
      list.push({ year: y, month: m, label: formatMonthLabel(y, m) });
    };
    add(now.getFullYear(), now.getMonth());
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    add(prevDate.getFullYear(), prevDate.getMonth());
    for (const h of user.history || []) {
      const dt = new Date(h.date);
      if (!Number.isNaN(dt.getTime())) {
        add(dt.getFullYear(), dt.getMonth());
      }
    }
    return list.sort((a, b) => b.year - a.year || b.month - a.month).slice(0, 12);
  }, [user.history]);

  const [monthIdx, setMonthIdx] = useState(0);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [blobState, setBlobState] = useState<Blob | null>(null);

  useEffect(() => {
    if (open) setMonthIdx(0);
  }, [open]);

  const activeOpt = monthOptions[Math.min(monthIdx, Math.max(0, monthOptions.length - 1))];
  const stats = useMemo(
    () =>
      activeOpt
        ? buildMonthlyStats(user, activeOpt.year, activeOpt.month)
        : null,
    [user, activeOpt]
  );

  useEffect(() => {
    if (!open || !stats) {
      setDataUrl(null);
      setBlobState(null);
      return;
    }

    const canvas = document.createElement('canvas');
    const W = 900;
    const H = 1040;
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

    // Top accent stripe
    const accent = ctx.createLinearGradient(0, 0, W, 0);
    accent.addColorStop(0, '#E62129');
    accent.addColorStop(1, '#F59E0B');
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, W, 10);

    // Header
    ctx.fillStyle = '#F87171';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('ANIMEFIT · RESUMEN MENSUAL', 56, 74);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '900 48px system-ui, -apple-system, sans-serif';
    ctx.fillText(stats.label, 56, 136);

    const level = getLevelInfo(user.xp || 0).level;
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${user.username}  ·  Nivel ${level}  ·  +${stats.totalXp} XP`, 56, 182);

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(56, 214, W - 112, 2);

    // 2x2 KPI Grid
    const volDisp = Math.round(kgToDisplay(stats.totalVolumeKg, weightUnit));
    const deltaText =
      stats.volumeDeltaKg === null
        ? ''
        : `${stats.volumeDeltaKg >= 0 ? '+' : ''}${Math.round(
            kgToDisplay(stats.volumeDeltaKg, weightUnit)
          ).toLocaleString('es-ES')} ${weightUnit} vs mes ant.`;

    const cards = [
      { label: 'SESIONES', value: String(stats.sessionsCount), sub: `Mejor racha: ${stats.bestStreak}d`, color: '#F8FAFC' },
      { label: 'VOLUMEN TOTAL', value: `${volDisp.toLocaleString('es-ES')} ${weightUnit}`, sub: deltaText || 'Primer mes registrado', color: '#FACC15' },
      { label: 'SERIES COMPLETADAS', value: String(stats.totalSets), sub: 'Series efectivas', color: '#F8FAFC' },
      { label: 'TIEMPO ENTRENANDO', value: stats.totalDurationMs > 0 ? formatDuration(stats.totalDurationMs) : '0m', sub: 'Tiempo acumulado', color: '#FCA5A5' },
    ];

    cards.forEach((c, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 56 + col * 404;
      const y = 248 + row * 158;
      drawRoundedRect(ctx, x, y, 384, 138, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#94A3B8';
      ctx.font = '700 18px system-ui, -apple-system, sans-serif';
      ctx.fillText(c.label, x + 28, y + 40);

      ctx.fillStyle = c.color;
      ctx.font = '900 40px system-ui, -apple-system, sans-serif';
      ctx.fillText(c.value, x + 28, y + 88);

      ctx.fillStyle = '#64748B';
      ctx.font = '600 18px system-ui, -apple-system, sans-serif';
      ctx.fillText(c.sub, x + 28, y + 118);
    });

    // Top Muscles
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 24px system-ui, -apple-system, sans-serif';
    ctx.fillText('Grupos más trabajados', 56, 616);

    if (stats.topMuscles.length === 0) {
      ctx.fillStyle = '#64748B';
      ctx.font = '600 22px system-ui, -apple-system, sans-serif';
      ctx.fillText('Sin sesiones registradas este mes.', 56, 658);
    } else {
      stats.topMuscles.forEach((m, idx) => {
        const x = 56 + idx * 270;
        drawRoundedRect(ctx, x, 636, 250, 74, 14);
        ctx.fillStyle = 'rgba(230,33,41,0.12)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(230,33,41,0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#F8FAFC';
        ctx.font = '800 22px system-ui, -apple-system, sans-serif';
        ctx.fillText(m.muscle, x + 22, 670);

        ctx.fillStyle = '#FCA5A5';
        ctx.font = '700 19px system-ui, -apple-system, sans-serif';
        ctx.fillText(`${m.sets} series`, x + 22, 696);
      });
    }

    // Top Lifts / PRs
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 24px system-ui, -apple-system, sans-serif';
    ctx.fillText('Mejores marcas del mes', 56, 766);

    if (stats.topLifts.length === 0) {
      ctx.fillStyle = '#64748B';
      ctx.font = '600 22px system-ui, -apple-system, sans-serif';
      ctx.fillText('Registra cargas para destacar tus marcas aquí.', 56, 808);
    } else {
      stats.topLifts.forEach((lift, idx) => {
        const y = 786 + idx * 66;
        drawRoundedRect(ctx, 56, y, W - 112, 54, 12);
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fill();
        ctx.strokeStyle = lift.isPr
          ? 'rgba(250,204,21,0.45)'
          : 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        const clipped =
          lift.name.length > 34 ? `${lift.name.slice(0, 33)}…` : lift.name;
        ctx.fillStyle = '#F1F5F9';
        ctx.font = '700 22px system-ui, -apple-system, sans-serif';
        ctx.fillText(clipped, 80, y + 35);

        const dispW = Math.round(kgToDisplay(lift.weightKg, weightUnit) * 2) / 2;
        const metric = `${lift.isPr ? 'PR · ' : ''}${dispW} ${weightUnit} × ${lift.reps}`;
        ctx.fillStyle = lift.isPr ? '#FACC15' : '#CBD5E1';
        ctx.font = '800 21px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(metric, W - 80, y + 35);
        ctx.textAlign = 'left';
      });
    }

    // Footer
    ctx.fillStyle = '#64748B';
    ctx.font = '600 19px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `Generado con AnimeFit · ${new Date().toLocaleDateString('es-ES')}`,
      56,
      H - 28
    );

    setDataUrl(canvas.toDataURL('image/png'));
    canvas.toBlob((b) => setBlobState(b), 'image/png');
  }, [open, stats, user, weightUnit]);

  const handleDownload = () => {
    if (!dataUrl || !activeOpt) return;
    triggerHapticTap();
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `resumen_${activeOpt.year}_${String(activeOpt.month + 1).padStart(2, '0')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onToast?.('Tarjeta mensual descargada.');
  };

  const handleShare = async () => {
    if (!blobState || !stats) return;
    triggerHapticTap();
    const nav = navigator as Navigator & {
      canShare?: (data: ShareData) => boolean;
    };
    const file = new File([blobState], 'resumen_mensual_animefit.png', {
      type: 'image/png',
    });
    if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
      try {
        await nav.share({
          title: `Mi mes en AnimeFit · ${stats.label}`,
          text: `${stats.sessionsCount} sesiones en ${stats.label}.`,
          files: [file],
        });
        return;
      } catch {
        // canceled or unsupported — fall back to download
      }
    }
    handleDownload();
  };

  return (
    <Modal
      open={open}
      title="Tarjeta mensual descargable"
      onClose={onClose}
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col gap-3">
        {monthOptions.length > 1 && (
          <div className="flex items-center justify-between gap-2 rounded-xl af-subsurface px-2 py-1.5">
            <button
              type="button"
              disabled={monthIdx >= monthOptions.length - 1}
              onClick={() => setMonthIdx((i) => Math.min(monthOptions.length - 1, i + 1))}
              aria-label="Mes anterior"
              className="min-h-[34px] min-w-[34px] rounded-lg af-control-surface flex items-center justify-center disabled:opacity-35"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-extrabold af-primary-text truncate">
              {activeOpt?.label}
            </span>
            <button
              type="button"
              disabled={monthIdx <= 0}
              onClick={() => setMonthIdx((i) => Math.max(0, i - 1))}
              aria-label="Mes siguiente"
              className="min-h-[34px] min-w-[34px] rounded-lg af-control-surface flex items-center justify-center disabled:opacity-35"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {dataUrl && (
          <img
            src={dataUrl}
            alt={`Resumen mensual ${stats?.label || ''}`}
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
