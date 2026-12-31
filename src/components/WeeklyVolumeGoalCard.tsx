import React, { useEffect, useMemo, useState } from 'react';
import { Trophy, Target, CheckCircle2, Settings2 } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import { safeWarn } from '../utils/safeLog';

interface WeeklyGoalState {
  targetSessions: number;
  targetVolumeKg: number;
  claimedWeekKey: string;
}

interface WeeklyVolumeGoalCardProps {
  user: UserProfile;
  onToast: (msg: string) => void;
}

function getIsoWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function getStorageKey(username: string): string {
  return `animefit_weekly_goal_v1_${username}`;
}

function loadGoal(username: string): WeeklyGoalState {
  try {
    const raw = localStorage.getItem(getStorageKey(username));
    if (raw) {
      const p = JSON.parse(raw);
      return {
        targetSessions: Math.max(1, Math.min(14, Number(p.targetSessions) || 4)),
        targetVolumeKg: Math.max(1000, Math.min(200000, Number(p.targetVolumeKg) || 10000)),
        claimedWeekKey: typeof p.claimedWeekKey === 'string' ? p.claimedWeekKey : '',
      };
    }
  } catch (err) {
    safeWarn('WeeklyVolumeGoal.read', err);
  }
  return { targetSessions: 4, targetVolumeKg: 10000, claimedWeekKey: '' };
}

function saveGoal(username: string, st: WeeklyGoalState): void {
  try {
    localStorage.setItem(getStorageKey(username), JSON.stringify(st));
  } catch (err) {
    safeWarn('WeeklyVolumeGoal.write', err);
  }
}

export function WeeklyVolumeGoalCard({ user, onToast }: WeeklyVolumeGoalCardProps) {
  const weekKey = useMemo(() => getIsoWeekKey(), []);
  const [goal, setGoal] = useState<WeeklyGoalState>(() => loadGoal(user.username));
  const [editing, setEditing] = useState(false);
  const [sessInput, setSessInput] = useState(String(goal.targetSessions));
  const [volInput, setVolInput] = useState(String(goal.targetVolumeKg));

  useEffect(() => {
    const next = loadGoal(user.username);
    setGoal(next);
    setSessInput(String(next.targetSessions));
    setVolInput(String(next.targetVolumeKg));
    setEditing(false);
  }, [user.username]);

  const stats = useMemo(() => {
    let sessions = 0;
    let volume = 0;
    for (const h of user.history || []) {
      const dt = new Date(h.date);
      if (Number.isNaN(dt.getTime())) continue;
      if (getIsoWeekKey(dt) === weekKey) {
        sessions += 1;
        volume += Math.max(0, Number(h.volume) || 0);
      }
    }
    return { sessions, volume: Math.round(volume) };
  }, [user.history, weekKey]);

  const sessPct = Math.min(100, Math.round((stats.sessions / goal.targetSessions) * 100));
  const volPct = Math.min(100, Math.round((stats.volume / goal.targetVolumeKg) * 100));
  const completed = stats.sessions >= goal.targetSessions && stats.volume >= goal.targetVolumeKg;
  const claimed = goal.claimedWeekKey === weekKey;

  const handleSaveTargets = () => {
    const next: WeeklyGoalState = {
      ...goal,
      targetSessions: Math.max(1, Math.min(14, Math.round(Number(sessInput) || 4))),
      targetVolumeKg: Math.max(1000, Math.min(200000, Math.round(Number(volInput) || 10000))),
    };
    setGoal(next);
    saveGoal(user.username, next);
    setEditing(false);
    onToast(`Meta semanal actualizada: ${next.targetSessions} ent. · ${next.targetVolumeKg.toLocaleString('es-ES')} kg.`);
  };

  const handleClaim = () => {
    if (!completed || claimed) return;
    const next: WeeklyGoalState = { ...goal, claimedWeekKey: weekKey };
    setGoal(next);
    saveGoal(user.username, next);
    onToast('🏆 ¡Desafío semanal completado! Medalla registrada en tu semana.');
  };

  return (
    <section className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
            <Target className="w-4 h-4 text-amber-300" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-black text-white leading-tight truncate">
              Desafío semanal · {weekKey}
            </h3>
            <p className="text-[11px] text-[#94A3B8]">
              {claimed
                ? 'Sello semanal completado'
                : completed
                  ? '¡Meta cumplida! Reclama tu sello'
                  : 'Supera sesiones y volumen total'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setSessInput(String(goal.targetSessions));
            setVolInput(String(goal.targetVolumeKg));
            setEditing((v) => !v);
          }}
          className="h-8 px-2.5 rounded-lg bg-[#12151E] border border-[#1E2430] hover:border-amber-400/50 text-[#CBD5E1] text-[10px] font-bold inline-flex items-center gap-1 shrink-0"
        >
          <Settings2 className="w-3.5 h-3.5" />
          Ajustar
        </button>
      </div>

      {editing ? (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <label className="flex flex-col gap-1 text-[10px] font-bold text-[#94A3B8]">
            Sesiones
            <input
              type="number"
              min={1}
              max={14}
              value={sessInput}
              onChange={(e) => setSessInput(e.target.value)}
              className="h-8 rounded-lg bg-[#101218] border border-[#1E2430] px-2.5 text-xs font-bold text-white"
            />
          </label>
          <label className="flex flex-col gap-1 text-[10px] font-bold text-[#94A3B8]">
            Volumen (kg)
            <input
              type="number"
              min={1000}
              step={500}
              value={volInput}
              onChange={(e) => setVolInput(e.target.value)}
              className="h-8 rounded-lg bg-[#101218] border border-[#1E2430] px-2.5 text-xs font-bold text-white"
            />
          </label>
          <button
            type="button"
            onClick={handleSaveTargets}
            className="col-span-2 h-8 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-black"
          >
            Guardar meta semanal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold tabular-nums">
              <span className="text-[#CBD5E1]">Sesiones</span>
              <span className="text-amber-300">
                {stats.sessions} / {goal.targetSessions}
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#151822] overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-400 transition-all duration-300"
                style={{ width: `${sessPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold tabular-nums">
              <span className="text-[#CBD5E1]">Volumen</span>
              <span className="text-sky-300">
                {stats.volume.toLocaleString('es-ES')} / {goal.targetVolumeKg.toLocaleString('es-ES')} kg
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#151822] overflow-hidden">
              <div
                className="h-full rounded-full bg-sky-400 transition-all duration-300"
                style={{ width: `${volPct}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {completed && !editing && (
        <button
          type="button"
          disabled={claimed}
          onClick={handleClaim}
          className={`w-full h-9 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 ${
            claimed
              ? 'bg-emerald-950/35 border-emerald-400/45 text-emerald-300 cursor-default'
              : 'bg-amber-500/20 border-amber-400 text-amber-200 hover:bg-amber-500/30'
          }`}
        >
          {claimed ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              Sello semanal reclamado
            </>
          ) : (
            <>
              <Trophy className="w-3.5 h-3.5" />
              Reclamar sello semanal
            </>
          )}
        </button>
      )}
    </section>
  );
}
