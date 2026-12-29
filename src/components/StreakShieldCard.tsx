import { useEffect, useState } from 'react';
import { Shield, ShieldCheck } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import { computeDailyStreakSummary } from '../utils/animefit';
import {
  activateStreakShieldForDate,
  getStreakShieldStatus,
} from '../utils/trainingTools';

interface StreakShieldCardProps {
  user: UserProfile;
  onToast: (msg: string) => void;
}

export function StreakShieldCard({ user, onToast }: StreakShieldCardProps) {
  const [, setVersion] = useState(0);

  useEffect(() => {
    setVersion((v) => v + 1);
  }, [user.username, user.workoutsDone]);

  const status = getStreakShieldStatus(user.username);
  const streak = computeDailyStreakSummary(user);
  const isTodaySunday = new Date().getDay() === 0;
  const isYesterdaySunday = new Date(Date.now() - 86400000).getDay() === 0;

  const canProtectYesterday =
    status.available &&
    !status.yesterdayProtected &&
    !isYesterdaySunday &&
    streak.lastWorkoutLocalDate !== null &&
    streak.lastWorkoutLocalDate < status.yesterdayKey;

  const canProtectToday =
    status.available &&
    !streak.trainedToday &&
    !status.todayProtected &&
    !isTodaySunday;

  const handleActivate = (targetDateKey: string, label: string) => {
    const res = activateStreakShieldForDate(user.username, targetDateKey);
    if (!res.ok) {
      onToast(`⚠️ ${res.reason}`);
      return;
    }
    setVersion((v) => v + 1);
    onToast(`🛡️ Escudo semanal activado para ${label}. Tu racha queda protegida.`);
  };

  return (
    <div className="rounded-2xl bg-[linear-gradient(180deg,rgba(14,28,38,0.92)_0%,rgba(8,14,22,0.96)_100%)] border border-cyan-500/35 px-3.5 py-3 flex flex-col gap-2.5 shadow-[inset_0_1px_0_rgba(103,232,249,0.08)]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${
              status.todayProtected || status.yesterdayProtected
                ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-300'
                : status.available
                ? 'bg-cyan-500/20 border-cyan-400/55 text-cyan-200'
                : 'bg-slate-700/30 border-slate-600/50 text-slate-400'
            }`}
          >
            {status.todayProtected || status.yesterdayProtected ? (
              <ShieldCheck className="w-4 h-4" />
            ) : (
              <Shield className="w-4 h-4" />
            )}
          </span>
          <div className="min-w-0">
            <div className="text-[11.5px] font-black uppercase tracking-wider text-cyan-100 truncate">
              Escudo de Racha Semanal
            </div>
            <div className="text-[10.5px] text-slate-300 leading-snug">
              {status.todayProtected
                ? 'Hoy está protegido como descanso sin romper tu racha.'
                : status.yesterdayProtected
                ? 'Ayer quedó protegido por tu escudo semanal.'
                : status.available
                ? 'Tienes 1 día protegido gratis esta semana (se renueva el lunes).'
                : 'Escudo usado esta semana. Disponible de nuevo el próximo lunes.'}
            </div>
          </div>
        </div>
        <span
          className={`px-2 py-0.5 rounded-full border text-[10px] font-black tabular-nums shrink-0 ${
            status.available
              ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200'
              : 'bg-slate-800 border-slate-700 text-slate-400'
          }`}
        >
          {status.available ? '1/1' : '0/1'}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
        <span className="text-slate-300 font-semibold">
          Racha actual: <strong className="text-white">{streak.currentStreak} días</strong>
          {streak.pausedByShield && (
            <span className="ml-1.5 text-emerald-300 font-black">· 🛡️ Protegida</span>
          )}
          {streak.pausedOnSunday && !streak.pausedByShield && (
            <span className="ml-1.5 text-sky-300 font-bold">· Domingo libre</span>
          )}
          {streak.trainedToday && (
            <span className="ml-1.5 text-emerald-300 font-bold">· Entrenaste hoy</span>
          )}
        </span>

        <div className="flex items-center gap-1.5 flex-wrap">
          {canProtectYesterday && (
            <button
              type="button"
              onClick={() => handleActivate(status.yesterdayKey, 'ayer')}
              className="min-h-[30px] px-2.5 rounded-lg bg-amber-500/20 border border-amber-400/55 text-[10.5px] font-black text-amber-100 hover:bg-amber-500/30 transition-colors"
            >
              Proteger ayer
            </button>
          )}
          {canProtectToday && (
            <button
              type="button"
              onClick={() => handleActivate(status.todayKey, 'hoy')}
              className="min-h-[30px] px-2.5 rounded-lg bg-cyan-500/20 border border-cyan-400/60 text-[10.5px] font-black text-cyan-100 hover:bg-cyan-500/30 transition-colors"
            >
              Activar escudo hoy
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
