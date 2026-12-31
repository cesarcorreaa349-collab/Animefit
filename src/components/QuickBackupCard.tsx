import { useEffect, useRef, useState } from 'react';
import { Download, ShieldCheck, Upload } from 'lucide-react';
import type { ActiveWorkout, UserProfile } from '../types/animefit';
import {
  buildUserBackupJson,
  validateUserBackupJson,
  type AnimeFitUserBackupPayload,
} from '../utils/backupJson';
import { getLastBackupAt, saveLastBackupAt } from '../utils/appEnhancements';
import { triggerHapticTap } from '../utils/haptics';
import { safeWarn } from '../utils/safeLog';

interface QuickBackupCardProps {
  user: UserProfile;
  activeWorkout?: ActiveWorkout | null;
  onRestoreBackup?: (payload: AnimeFitUserBackupPayload) => boolean | void;
  onToast?: (msg: string) => void;
}

function formatBackupDate(ts: number | null): string {
  if (!ts) return 'Aún sin respaldo local';
  const d = new Date(ts);
  if (!Number.isFinite(d.getTime())) return 'Aún sin respaldo local';
  return d.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function QuickBackupCard({
  user,
  activeWorkout,
  onRestoreBackup,
  onToast,
}: QuickBackupCardProps) {
  const [lastBackupTs, setLastBackupTs] = useState<number | null>(() =>
    getLastBackupAt(user.username)
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setLastBackupTs(getLastBackupAt(user.username));
    setFeedback(null);
  }, [user.username]);

  const handleExport = () => {
    try {
      triggerHapticTap();
      const jsonStr = buildUserBackupJson(user, activeWorkout || null);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `animefit_backup_${user.username}_${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      const now = Date.now();
      saveLastBackupAt(user.username, now);
      setLastBackupTs(now);
      setFeedback('Respaldo exportado con rutinas, historial, notas y metas.');
      onToast?.('Respaldo JSON descargado correctamente.');
    } catch (err) {
      safeWarn('QuickBackupCard.export', err);
      setFeedback('No se pudo crear el respaldo.');
      onToast?.('No se pudo crear el archivo de respaldo.');
    }
  };

  return (
    <section className="rounded-2xl af-card px-3.5 py-3 flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg af-subsurface text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-xs font-extrabold af-primary-text truncate">
              Copia de seguridad rápida
            </h3>
            <p className="text-[10.5px] af-muted-text tabular-nums truncate">
              Último respaldo: {formatBackupDate(lastBackupTs)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="min-h-[34px] px-3 rounded-xl af-control-surface text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap hover:border-emerald-400/50"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            Exportar
          </button>

          {onRestoreBackup && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  try {
                    const text = await file.text();
                    const check = validateUserBackupJson(text);
                    if (!check.ok) {
                      setFeedback(check.error);
                      onToast?.(check.error);
                      return;
                    }
                    onRestoreBackup(check.payload);
                    const now = Date.now();
                    saveLastBackupAt(user.username, now);
                    setLastBackupTs(now);
                    setFeedback('Respaldo restaurado al instante.');
                  } catch (err) {
                    safeWarn('QuickBackupCard.restore', err);
                    setFeedback('No se pudo leer el archivo seleccionado.');
                    onToast?.('No se pudo leer el archivo seleccionado.');
                  }
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="min-h-[34px] px-3 rounded-xl af-control-surface text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap hover:border-sky-400/50"
              >
                <Upload className="w-3.5 h-3.5 text-sky-400" />
                Restaurar
              </button>
            </>
          )}
        </div>
      </div>

      {feedback && (
        <p className="text-[11px] af-muted-text leading-snug">{feedback}</p>
      )}
    </section>
  );
}
