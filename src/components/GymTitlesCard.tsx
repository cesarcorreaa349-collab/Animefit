import { useEffect, useMemo, useState } from 'react';
import { Award, Check, Lock } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import {
  computeDailyStreakSummary,
  getBestOneRmForExercise,
} from '../utils/animefit';
import { loadGymRaidState } from './GymBossRaidCard';

export interface GymTitleDef {
  id: string;
  label: string;
  icon: string;
  requirement: string;
  check: (ctx: GymTitleContext) => boolean;
}

interface GymTitleContext {
  totalSessions: number;
  totalVolumeKg: number;
  bench1Rm: number;
  squat1Rm: number;
  deadlift1Rm: number;
  streak: number;
  hasEarlyWorkout: boolean;
  maxSessionsInWeek: number;
  raidsDefeated: number;
}

export const GYM_TITLES_CATALOG: GymTitleDef[] = [
  {
    id: 'first_blood',
    label: 'Iniciado del Hierro',
    icon: '⚔️',
    requirement: 'Completa 1 entrenamiento',
    check: (c) => c.totalSessions >= 1,
  },
  {
    id: 'ten_sessions',
    label: 'Guerrero Incansable',
    icon: '🔥',
    requirement: 'Completa 10 sesiones',
    check: (c) => c.totalSessions >= 10,
  },
  {
    id: 'fifty_sessions',
    label: 'Veterano del Gimnasio',
    icon: '🛡️',
    requirement: 'Completa 50 sesiones',
    check: (c) => c.totalSessions >= 50,
  },
  {
    id: 'streak_steel',
    label: 'Constancia de Acero',
    icon: '⚡',
    requirement: 'Racha de 14 días',
    check: (c) => c.streak >= 14,
  },
  {
    id: 'early_bird',
    label: 'Madrugador',
    icon: '🌅',
    requirement: 'Entrena antes de las 8:00 AM',
    check: (c) => c.hasEarlyWorkout,
  },
  {
    id: 'bench_100',
    label: 'Club 100 kg Banca',
    icon: '🏋️',
    requirement: '1RM ≥ 100 kg en Press Banca',
    check: (c) => c.bench1Rm >= 100,
  },
  {
    id: 'squat_140',
    label: 'Piernas de Acero',
    icon: '🦵',
    requirement: '1RM ≥ 140 kg en Sentadilla',
    check: (c) => c.squat1Rm >= 140,
  },
  {
    id: 'deadlift_180',
    label: 'Señor de la Gravedad',
    icon: '💀',
    requirement: '1RM ≥ 180 kg en Peso Muerto',
    check: (c) => c.deadlift1Rm >= 180,
  },
  {
    id: 'volume_titan',
    label: 'Titán del Volumen',
    icon: '👑',
    requirement: '100,000 kg acumulados',
    check: (c) => c.totalVolumeKg >= 100000,
  },
  {
    id: 'raid_hunter',
    label: 'Cazador de Raid',
    icon: '🐉',
    requirement: 'Derrota 1 Boss Raid semanal',
    check: (c) => c.raidsDefeated >= 1,
  },
];

function getEquippedTitleKey(username: string): string {
  return `animefit_gym_title_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadEquippedGymTitleId(username: string): string | null {
  try {
    const raw = window.localStorage.getItem(getEquippedTitleKey(username));
    return raw || null;
  } catch {
    return null;
  }
}

export function getEquippedGymTitle(username: string): GymTitleDef | null {
  const id = loadEquippedGymTitleId(username);
  if (!id) return null;
  return GYM_TITLES_CATALOG.find((t) => t.id === id) || null;
}

interface GymTitlesCardProps {
  user: UserProfile;
  refreshKey?: number;
  onTitleChange?: () => void;
  onToast?: (msg: string) => void;
}

export function GymTitlesCard({
  user,
  refreshKey = 0,
  onTitleChange,
  onToast,
}: GymTitlesCardProps) {
  const [equippedId, setEquippedId] = useState<string | null>(() =>
    loadEquippedGymTitleId(user.username)
  );
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setEquippedId(loadEquippedGymTitleId(user.username));
  }, [user.username]);

  const evaluated = useMemo(() => {
    void refreshKey;
    const hist = user.history || [];
    let totalVolumeKg = 0;
    let hasEarlyWorkout = false;
    const weekCounts = new Map<string, number>();
    for (const entry of hist) {
      totalVolumeKg += Math.max(0, Number(entry.volume) || 0);
      const d = new Date(entry.date);
      if (!Number.isNaN(d.getTime())) {
        if (d.getHours() >= 4 && d.getHours() < 8) hasEarlyWorkout = true;
        const wk = `${d.getFullYear()}-${Math.floor(d.getTime() / (7 * 86400000))}`;
        weekCounts.set(wk, (weekCounts.get(wk) || 0) + 1);
      }
    }
    const maxSessionsInWeek = Math.max(0, ...Array.from(weekCounts.values()));
    const streak = computeDailyStreakSummary(user).currentStreak;
    const raid = loadGymRaidState(user.username);

    const ctx: GymTitleContext = {
      totalSessions: hist.length,
      totalVolumeKg,
      bench1Rm: getBestOneRmForExercise(user, 'f_bench_flat', false, 'Press de banca plano con barra'),
      squat1Rm: getBestOneRmForExercise(user, 'f_back_squat', false, 'Sentadilla trasera con barra (Back Squat)'),
      deadlift1Rm: getBestOneRmForExercise(user, 'f_deadlift', false, 'Peso muerto convencional con barra'),
      streak,
      hasEarlyWorkout,
      maxSessionsInWeek,
      raidsDefeated: raid.totalDefeated,
    };

    return GYM_TITLES_CATALOG.map((def) => ({
      ...def,
      unlocked: def.check(ctx),
    }));
  }, [user, refreshKey]);

  const unlockedCount = evaluated.filter((t) => t.unlocked).length;
  const activeTitle = evaluated.find((t) => t.id === equippedId && t.unlocked) || null;
  const visible = expanded ? evaluated : evaluated.slice(0, 4);

  const toggleEquip = (id: string, label: string, unlocked: boolean) => {
    if (!unlocked) return;
    const next = equippedId === id ? null : id;
    setEquippedId(next);
    try {
      if (next) {
        window.localStorage.setItem(getEquippedTitleKey(user.username), next);
      } else {
        window.localStorage.removeItem(getEquippedTitleKey(user.username));
      }
    } catch {
      // ignore storage errors
    }
    onTitleChange?.();
    onToast?.(next ? `Título equipado: ${label}` : 'Título retirado.');
  };

  return (
    <section className="rounded-2xl bg-[linear-gradient(180deg,rgba(16,14,26,0.95)_0%,rgba(8,10,16,0.98)_100%)] border border-purple-500/35 px-3.5 py-3 flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-purple-500/20 border border-purple-400/50 text-purple-200 flex items-center justify-center shrink-0">
            <Award className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[11.5px] font-black uppercase tracking-wider text-purple-100 truncate">
              Títulos de Gimnasio ({unlockedCount}/{GYM_TITLES_CATALOG.length})
            </h3>
            <p className="text-[10px] text-slate-400 truncate">
              {activeTitle
                ? `Equipado: ${activeTitle.icon} ${activeTitle.label}`
                : 'Desbloquea hitos y equípate un título'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="min-h-[28px] px-2.5 rounded-lg bg-[#10131C] border border-[#242B3D] text-[10px] font-black text-purple-200 shrink-0"
        >
          {expanded ? 'Menos' : 'Todos'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {visible.map((t) => {
          const isEquipped = activeTitle?.id === t.id;
          return (
            <button
              key={t.id}
              type="button"
              disabled={!t.unlocked}
              onClick={() => toggleEquip(t.id, t.label, t.unlocked)}
              className={`rounded-xl border px-2.5 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                isEquipped
                  ? 'bg-purple-500/25 border-purple-400 text-white'
                  : t.unlocked
                  ? 'bg-[#080B12] border-[#252D42] text-slate-100 hover:border-purple-400/50'
                  : 'bg-[#06080D] border-[#161B28] text-slate-500 opacity-65 cursor-not-allowed'
              }`}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-black truncate">
                  {t.icon} {t.label}
                </div>
                <div className="text-[9.5px] text-slate-400 truncate">
                  {t.requirement}
                </div>
              </div>
              {isEquipped ? (
                <Check className="w-4 h-4 text-purple-200 shrink-0 stroke-[3]" />
              ) : !t.unlocked ? (
                <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              ) : (
                <span className="text-[9px] font-black text-purple-300 shrink-0">Equipar</span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
