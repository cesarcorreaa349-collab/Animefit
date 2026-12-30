import { useMemo, useState } from 'react';
import { Flame, Scale, Trophy } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import {
  computeDailyStreakSummary,
  getActiveCharacterStage,
  getExerciseById,
} from '../utils/animefit';
import { CharacterAvatar } from './CharacterAvatar';

interface UserMetrics {
  weeklyVolume: number;
  weeklyWorkouts: number;
  best1Rm: number;
  streak: number;
  bestStreak: number;
  byExercise: Map<string, number>;
}

function estimateSet1Rm(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

function computeUserMetrics(user: UserProfile): UserMetrics {
  const cutoffMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
  let weeklyVolume = 0;
  let weeklyWorkouts = 0;
  let best1Rm = 0;
  const byExercise = new Map<string, number>();

  for (const [exId, val] of Object.entries(user.oneRmRecords || {})) {
    const n = Number(val || 0);
    if (n > 0) {
      byExercise.set(exId, Math.max(byExercise.get(exId) || 0, n));
      if (n > best1Rm) best1Rm = n;
    }
  }

  for (const entry of user.history || []) {
    const dt = Date.parse(entry.date);
    if (!Number.isNaN(dt) && dt >= cutoffMs) {
      weeklyVolume += Number(entry.volume || 0);
      weeklyWorkouts += 1;
    }
    for (const ex of entry.exercises || []) {
      for (const s of ex.sets || []) {
        if (!s.done) continue;
        const w = Number(s.weight || 0);
        const r = Number(s.reps || 0);
        if (w <= 0 || r <= 0) continue;
        const est = estimateSet1Rm(w, r);
        byExercise.set(ex.exId, Math.max(byExercise.get(ex.exId) || 0, est));
        if (est > best1Rm) best1Rm = est;
      }
    }
  }

  const sInfo = computeDailyStreakSummary(user);
  return {
    weeklyVolume: Math.round(weeklyVolume),
    weeklyWorkouts,
    best1Rm: Math.round(best1Rm),
    streak: Math.max(user.dailyStreakCount || 0, sInfo.currentStreak || 0),
    bestStreak: Math.max(user.dailyStreakBest || 0, sInfo.bestStreak || 0, sInfo.currentStreak || 0),
    byExercise,
  };
}

function DualBar({
  label,
  myVal,
  otherVal,
  unit,
  icon,
}: {
  label: string;
  myVal: number;
  otherVal: number;
  unit: string;
  icon: string;
}) {
  const total = Math.max(1, myVal + otherVal);
  const myPct = myVal === 0 && otherVal === 0 ? 50 : Math.round((myVal / total) * 100);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] font-black tabular-nums">
        <span className={myVal >= otherVal && myVal > 0 ? 'text-emerald-300' : 'text-slate-300'}>
          {myVal.toLocaleString('es-ES')}
          {unit}
        </span>
        <span className="text-[10px] font-bold text-slate-400">
          {icon} {label}
        </span>
        <span className={otherVal > myVal ? 'text-amber-300' : 'text-slate-300'}>
          {otherVal.toLocaleString('es-ES')}
          {unit}
        </span>
      </div>
      <div className="h-2 rounded-full bg-[#131928] overflow-hidden flex border border-white/5">
        <div
          className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
          style={{ width: `${myPct}%` }}
        />
        <div className="h-full flex-1 bg-gradient-to-l from-amber-500 to-orange-400" />
      </div>
    </div>
  );
}

interface FriendsProgressComparatorProps {
  currentUser: UserProfile;
  candidates: UserProfile[];
  selectedUsername?: string | null;
  onSelectUsername?: (username: string) => void;
}

export function FriendsProgressComparator({
  currentUser,
  candidates,
  selectedUsername,
  onSelectUsername,
}: FriendsProgressComparatorProps) {
  const [internalTarget, setInternalTarget] = useState<string>('');
  const options = useMemo(
    () => candidates.filter((u) => u.username !== currentUser.username),
    [candidates, currentUser.username]
  );

  const activeUsername =
    (selectedUsername && options.some((u) => u.username === selectedUsername)
      ? selectedUsername
      : internalTarget && options.some((u) => u.username === internalTarget)
        ? internalTarget
        : options[0]?.username) || '';

  const targetUser = options.find((u) => u.username === activeUsername) || null;
  const myMetrics = useMemo(() => computeUserMetrics(currentUser), [currentUser]);
  const targetMetrics = useMemo(
    () => (targetUser ? computeUserMetrics(targetUser) : null),
    [targetUser]
  );

  const sharedExercises = useMemo(() => {
    if (!targetUser || !targetMetrics) return [];
    const list: Array<{ exId: string; name: string; me: number; other: number }> = [];
    for (const [exId, myRm] of myMetrics.byExercise.entries()) {
      const otherRm = targetMetrics.byExercise.get(exId);
      if (!otherRm) continue;
      const exDef =
        getExerciseById(exId, currentUser) || getExerciseById(exId, targetUser);
      list.push({
        exId,
        name: exDef?.name || exId,
        me: Math.round(myRm),
        other: Math.round(otherRm),
      });
    }
    return list.sort((a, b) => Math.max(b.me, b.other) - Math.max(a.me, a.other)).slice(0, 3);
  }, [currentUser, targetUser, myMetrics, targetMetrics]);

  if (options.length === 0 || !targetUser || !targetMetrics) return null;

  const myStage = getActiveCharacterStage(currentUser);
  const otherStage = getActiveCharacterStage(targetUser);

  return (
    <section className="bg-[#090C14] border border-cyan-500/35 rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Scale className="w-4 h-4 text-cyan-300 shrink-0" />
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-cyan-300">
              Comparador de Progreso
            </div>
            <h3 className="text-sm font-black text-white">
              Volumen semanal, 1RM y racha
            </h3>
          </div>
        </div>
        <select
          value={activeUsername}
          onChange={(e) => {
            setInternalTarget(e.target.value);
            onSelectUsername?.(e.target.value);
          }}
          className="min-h-[34px] rounded-lg bg-[#05080F] border border-white/15 px-2.5 text-xs font-bold text-white focus:outline-none focus:border-cyan-400"
        >
          {options.map((u) => (
            <option key={u.username} value={u.username}>
              vs {u.username}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-xl bg-[#05080F] border border-white/10 px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <CharacterAvatar
            charId={myStage.char.id}
            stageName={myStage.stageName}
            level={myStage.effectiveLevel}
            frameId={currentUser.equippedCosmetics?.frameId}
            size="xs"
          />
          <div className="min-w-0">
            <div className="text-xs font-black text-emerald-300 truncate">{currentUser.username}</div>
            <div className="text-[10px] text-slate-400 tabular-nums">
              {myMetrics.weeklyWorkouts} entr./7d
            </div>
          </div>
        </div>
        <span className="text-[10px] font-black uppercase text-slate-500">VS</span>
        <div className="flex items-center justify-end gap-2 min-w-0 text-right">
          <div className="min-w-0">
            <div className="text-xs font-black text-amber-300 truncate">{targetUser.username}</div>
            <div className="text-[10px] text-slate-400 tabular-nums">
              {targetMetrics.weeklyWorkouts} entr./7d
            </div>
          </div>
          <CharacterAvatar
            charId={otherStage.char.id}
            stageName={otherStage.stageName}
            level={otherStage.effectiveLevel}
            frameId={targetUser.equippedCosmetics?.frameId}
            size="xs"
          />
        </div>
      </div>

      <div className="space-y-2.5">
        <DualBar
          label="Volumen 7 días"
          myVal={myMetrics.weeklyVolume}
          otherVal={targetMetrics.weeklyVolume}
          unit=" kg"
          icon="🏋️"
        />
        <DualBar
          label="Mejor 1RM est."
          myVal={myMetrics.best1Rm}
          otherVal={targetMetrics.best1Rm}
          unit=" kg"
          icon="🏆"
        />
        <DualBar
          label="Racha activa"
          myVal={myMetrics.streak}
          otherVal={targetMetrics.streak}
          unit="d"
          icon="🔥"
        />
      </div>

      {sharedExercises.length > 0 && (
        <div className="pt-2 border-t border-white/10 space-y-1.5">
          <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <Trophy className="w-3 h-3 text-amber-300" />
            1RM estimado en ejercicios compartidos
          </div>
          {sharedExercises.map((row) => (
            <DualBar
              key={row.exId}
              label={row.name}
              myVal={row.me}
              otherVal={row.other}
              unit=" kg"
              icon="•"
            />
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5 tabular-nums">
        <span className="inline-flex items-center gap-1">
          <Flame className="w-3 h-3 text-emerald-400" /> Tu mejor racha: {myMetrics.bestStreak}d
        </span>
        <span>Mejor racha rival: {targetMetrics.bestStreak}d</span>
      </div>
    </section>
  );
}
