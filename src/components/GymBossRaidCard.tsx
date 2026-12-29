import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Flame, ShieldAlert, Skull, Trophy } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import { getIsoWeekKey } from '../utils/arenaExtras';
import { kgToDisplay, type WeightUnit } from '../utils/trainingTools';

interface GymRaidBoss {
  id: string;
  name: string;
  title: string;
  icon: string;
  targetVolumeKg: number;
  rewardLabel: string;
  accentHex: string;
}

const WEEKLY_RAID_BOSSES: GymRaidBoss[] = [
  {
    id: 'iron_titan',
    name: 'Titán de Hierro',
    title: 'Coloso de la Gravedad',
    icon: '🦾',
    targetVolumeKg: 20000,
    rewardLabel: 'Sello Cazador + +500 XP honoríficos',
    accentHex: '#F97316',
  },
  {
    id: 'crimson_oni',
    name: 'Oni Carmesí',
    title: 'Devorador de Barras',
    icon: '👹',
    targetVolumeKg: 25000,
    rewardLabel: 'Sello Carmesí + +650 XP honoríficos',
    accentHex: '#EF4444',
  },
  {
    id: 'storm_dragon',
    name: 'Dragón de Tormenta',
    title: 'Señor del Volumen',
    icon: '🐉',
    targetVolumeKg: 30000,
    rewardLabel: 'Sello del Dragón + +800 XP honoríficos',
    accentHex: '#38BDF8',
  },
  {
    id: 'abyss_behemoth',
    name: 'Behemoth Abisal',
    title: 'Bestia de la Resistencia',
    icon: '🦍',
    targetVolumeKg: 22000,
    rewardLabel: 'Sello Abisal + +550 XP honoríficos',
    accentHex: '#A855F7',
  },
];

interface GymRaidStorageState {
  claimedWeeks: string[];
  totalDefeated: number;
}

function getRaidStorageKey(username: string): string {
  return `animefit_gym_raid_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadGymRaidState(username: string): GymRaidStorageState {
  try {
    const raw = window.localStorage.getItem(getRaidStorageKey(username));
    if (!raw) return { claimedWeeks: [], totalDefeated: 0 };
    const parsed = JSON.parse(raw) as Partial<GymRaidStorageState>;
    return {
      claimedWeeks: Array.isArray(parsed.claimedWeeks)
        ? parsed.claimedWeeks.filter((w): w is string => typeof w === 'string')
        : [],
      totalDefeated: Math.max(0, Math.floor(Number(parsed.totalDefeated) || 0)),
    };
  } catch {
    return { claimedWeeks: [], totalDefeated: 0 };
  }
}

function saveGymRaidState(username: string, state: GymRaidStorageState): void {
  try {
    window.localStorage.setItem(getRaidStorageKey(username), JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function getWeekBounds(now = new Date()) {
  const start = new Date(now);
  const mondayOffset = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - mondayOffset);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  const daysLeft = Math.max(1, Math.ceil((end.getTime() - now.getTime()) / 86400000));
  return { startMs: start.getTime(), endMs: end.getTime(), daysLeft };
}

interface GymBossRaidCardProps {
  user: UserProfile;
  weightUnit: WeightUnit;
  onToast?: (msg: string) => void;
  onRaidStateChanged?: () => void;
}

export function GymBossRaidCard({
  user,
  weightUnit,
  onToast,
  onRaidStateChanged,
}: GymBossRaidCardProps) {
  const [raidState, setRaidState] = useState<GymRaidStorageState>(() =>
    loadGymRaidState(user.username)
  );

  useEffect(() => {
    setRaidState(loadGymRaidState(user.username));
  }, [user.username]);

  const { weekKey, boss, weeklyVolumeKg, sessionsThisWeek, daysLeft } = useMemo(() => {
    const now = new Date();
    const wk = getIsoWeekKey(now);
    const wkNum = Number(wk.split('-W')[1] || 1);
    const selectedBoss = WEEKLY_RAID_BOSSES[Math.abs(wkNum - 1) % WEEKLY_RAID_BOSSES.length];
    const bounds = getWeekBounds(now);
    let vol = 0;
    let sess = 0;
    for (const entry of user.history || []) {
      const ts = Date.parse(entry.date);
      if (!Number.isFinite(ts)) continue;
      if (ts >= bounds.startMs && ts < bounds.endMs) {
        vol += Math.max(0, Number(entry.volume) || 0);
        sess += 1;
      }
    }
    return {
      weekKey: wk,
      boss: selectedBoss,
      weeklyVolumeKg: Math.round(vol),
      sessionsThisWeek: sess,
      daysLeft: bounds.daysLeft,
    };
  }, [user.history]);

  const maxHp = boss.targetVolumeKg;
  const remainingHpKg = Math.max(0, maxHp - weeklyVolumeKg);
  const dmgPct = Math.min(100, Math.round((weeklyVolumeKg / maxHp) * 100));
  const hpLeftPct = Math.max(0, 100 - dmgPct);
  const defeated = weeklyVolumeKg >= maxHp;
  const alreadyClaimed = raidState.claimedWeeks.includes(weekKey);

  const handleClaim = () => {
    if (!defeated || alreadyClaimed) return;
    const next: GymRaidStorageState = {
      claimedWeeks: [...raidState.claimedWeeks, weekKey],
      totalDefeated: raidState.totalDefeated + 1,
    };
    setRaidState(next);
    saveGymRaidState(user.username, next);
    onRaidStateChanged?.();
    onToast?.(`🏆 ¡${boss.name} derrotado! Sello semanal reclamado (${next.totalDefeated} raids vencidas).`);
  };

  return (
    <section
      className="rounded-2xl bg-[linear-gradient(180deg,rgba(24,11,16,0.96)_0%,rgba(9,10,16,0.98)_100%)] border px-3.5 py-3 flex flex-col gap-2.5"
      style={{ borderColor: defeated ? 'rgba(52,211,153,0.5)' : `${boss.accentHex}55` }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-9 h-9 rounded-xl border flex items-center justify-center text-lg shrink-0"
            style={{
              backgroundColor: `${boss.accentHex}22`,
              borderColor: `${boss.accentHex}66`,
            }}
          >
            {boss.icon}
          </span>
          <div className="min-w-0">
            <div
              className="text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1"
              style={{ color: defeated ? '#4ADE80' : boss.accentHex }}
            >
              <Skull className="w-3 h-3 shrink-0" />
              <span>Boss Raid Semanal · {daysLeft}d restante{daysLeft === 1 ? '' : 's'}</span>
            </div>
            <h3 className="text-sm font-black text-white truncate">
              {boss.name} — <span className="text-slate-300 font-bold text-xs">{boss.title}</span>
            </h3>
          </div>
        </div>
        <span className="px-2 py-0.5 rounded-md bg-[#0E111A] border border-[#232A3C] text-[9.5px] font-black text-amber-200 tabular-nums shrink-0">
          Raids: {raidState.totalDefeated}
        </span>
      </div>

      {/* Boss HP Bar */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-[10.5px] font-bold tabular-nums">
          <span className="text-slate-300 inline-flex items-center gap-1">
            <Flame className="w-3 h-3 text-orange-400" />
            Daño esta semana: {kgToDisplay(weeklyVolumeKg, weightUnit).toLocaleString()} {weightUnit}
          </span>
          <span className={defeated ? 'text-emerald-300 font-black' : 'text-rose-300 font-black'}>
            HP {hpLeftPct}% ({kgToDisplay(remainingHpKg, weightUnit).toLocaleString()} {weightUnit})
          </span>
        </div>
        <div className="h-3 rounded-full bg-[#04060A] border border-[#1E2434] overflow-hidden p-[1px]">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${hpLeftPct}%`,
              background: defeated
                ? 'transparent'
                : `linear-gradient(90deg, ${boss.accentHex}, #FACC15)`,
            }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
          <span>{sessionsThisWeek} sesión{sessionsThisWeek === 1 ? '' : 'es'} aportando daño</span>
          <span>Meta: {kgToDisplay(maxHp, weightUnit).toLocaleString()} {weightUnit}</span>
        </div>
      </div>

      {defeated ? (
        alreadyClaimed ? (
          <div className="rounded-xl bg-emerald-950/40 border border-emerald-400/45 px-3 py-2 flex items-center justify-between gap-2 text-xs font-black text-emerald-200">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              ¡Jefe derrotado esta semana!
            </span>
            <span className="text-[10px] text-emerald-300/90">Sello reclamado</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleClaim}
            className="min-h-[38px] w-full rounded-xl bg-gradient-to-r from-emerald-500 to-lime-400 text-[#050806] text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-[0_0_16px_rgba(52,211,153,0.3)]"
          >
            <Trophy className="w-4 h-4" />
            Reclamar victoria semanal
          </button>
        )
      ) : (
        <div className="rounded-lg bg-[#080A11] border border-[#1B2232] px-2.5 py-1.5 flex items-center gap-1.5 text-[10px] text-slate-300">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>Cada kg levantado en tus entrenos esta semana golpea al jefe. Al caer: {boss.rewardLabel}.</span>
        </div>
      )}
    </section>
  );
}
