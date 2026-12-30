import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, Check, Crosshair, Flame, Scale, ShieldAlert, Swords, Trophy, UserPlus, Users } from 'lucide-react';
import {
  CommunityGroup,
  RankingSubTab,
  UserProfile,
} from '../types/animefit';
import {
  computeDailyStreakSummary,
  getActiveCharacterStage,
  getCharacterById,
  getCharacterStage,
  getExerciseById,
  getLevelInfo,
} from '../utils/animefit';
import { CharacterAvatar } from './CharacterAvatar';
import { FriendsProgressComparator } from './FriendsProgressComparator';
import { Modal } from './Modal';

interface CoopBossPayload {
  weekKey: string;
  bossName: string;
  bossTitle: string;
  bossColor: string;
  maxHp: number;
  hp: number;
  defeated: boolean;
  contributorCount: number;
  topContributors: Array<{ username: string; damage: number; strikes: number }>;
  myDamage: number;
  myStrikes: number;
  struckToday: boolean;
}

function loadRivalsList(username: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`animefit_rivals_v1_${username}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveRivalsList(username: string, list: string[]) {
  try {
    window.localStorage.setItem(`animefit_rivals_v1_${username}`, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

type ExtendedRankingSubTab = 'pvp_season' | RankingSubTab;

interface RankingTabProps {
  currentUser: UserProfile;
  allUsers: Record<string, UserProfile>;
  groups: CommunityGroup[];
  onToggleFriend: (targetUsername: string) => void;
  onAddFriendByName: (targetUsername: string) => void;
  onCloneRoutine: (authorUsername: string, routineId: string) => void;
  onToggleGroup: (groupId: string) => void;
  onCreateGroup: (name: string, desc: string) => void;
  onChallengeFriend?: (username: string) => void;
  onMarkFriendNotificationsRead?: (ids?: string[]) => void;
  embeddedInPvp?: boolean;
  defaultSubTab?: ExtendedRankingSubTab;
}

export function RankingTab({
  currentUser,
  allUsers,
  groups,
  onToggleFriend,
  onAddFriendByName,
  onCloneRoutine,
  onToggleGroup,
  onCreateGroup,
  onChallengeFriend,
  onMarkFriendNotificationsRead,
  embeddedInPvp = false,
  defaultSubTab = embeddedInPvp ? 'pvp_season' : 'global',
}: RankingTabProps) {
  const [subTab, setSubTab] = useState<ExtendedRankingSubTab>(defaultSubTab);
  const [friendInput, setFriendInput] = useState('');
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [rivals, setRivals] = useState<string[]>(() => loadRivalsList(currentUser.username));
  const [compareTarget, setCompareTarget] = useState<string | null>(null);
  const [coopBoss, setCoopBoss] = useState<CoopBossPayload | null>(null);
  const [bossBusy, setBossBusy] = useState(false);
  const [bossFeedback, setBossFeedback] = useState<string | null>(null);

  useEffect(() => {
    setRivals(loadRivalsList(currentUser.username));
  }, [currentUser.username]);

  const toggleRival = useCallback(
    (targetUsername: string) => {
      if (targetUsername === currentUser.username) return;
      setRivals((prev) => {
        const next = prev.includes(targetUsername)
          ? prev.filter((x) => x !== targetUsername)
          : [...prev, targetUsername].slice(0, 6);
        saveRivalsList(currentUser.username, next);
        return next;
      });
    },
    [currentUser.username]
  );

  useEffect(() => {
    let cancelled = false;
    fetch('/api/coop-boss', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && d?.ok && d.boss) setCoopBoss(d.boss as CoopBossPayload);
      })
      .catch(() => {
        // ignore network hiccup
      });
    return () => {
      cancelled = true;
    };
  }, [currentUser.username]);

  const handleStrikeBoss = async () => {
    if (bossBusy) return;
    setBossBusy(true);
    setBossFeedback(null);
    try {
      const res = await fetch('/api/coop-boss/strike', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data?.ok && data.boss) {
        setCoopBoss(data.boss as CoopBossPayload);
        if (data.alreadyStruck) {
          setBossFeedback('Ya golpeaste hoy al Boss. Vuelve mañana.');
        } else {
          setBossFeedback(`💥 ¡Infligiste ${Number(data.damageDealt || 0).toLocaleString('es-ES')} de daño!`);
        }
      } else {
        setBossFeedback(data?.error || 'Inicia sesión para atacar al Boss.');
      }
    } catch {
      setBossFeedback('No se pudo conectar con el servidor.');
    } finally {
      setBossBusy(false);
    }
  };

  const leaderboard = useMemo(
    () => Object.values(allUsers).sort((a, b) => (b.xp || 0) - (a.xp || 0)),
    [allUsers]
  );

  const pvpLeaderboard = useMemo(
    () =>
      Object.values(allUsers).sort((a, b) => {
        const aw = a.pvpWins || 0;
        const bw = b.pvpWins || 0;
        if (bw !== aw) return bw - aw;
        const aTotal = aw + (a.pvpLosses || 0);
        const bTotal = bw + (b.pvpLosses || 0);
        const aRate = aTotal > 0 ? aw / aTotal : 0;
        const bRate = bTotal > 0 ? bw / bTotal : 0;
        if (bRate !== aRate) return bRate - aRate;
        return (b.xp || 0) - (a.xp || 0);
      }),
    [allUsers]
  );

  const publicRoutines = useMemo(() => {
    const list: { routine: UserProfile['routines'][number]; user: UserProfile }[] = [];
    Object.values(allUsers).forEach((u) => {
      (u.routines || []).forEach((r) => {
        if (r.published) list.push({ routine: r, user: u });
      });
    });
    return list;
  }, [allUsers]);

  const friends = currentUser.friends || [];
  const friendNotifications = useMemo(
    () =>
      (currentUser.friendNotifications || []).filter(
        (n) => !n.read && n.fromUsername !== currentUser.username
      ),
    [currentUser.friendNotifications, currentUser.username]
  );

  const otherUsers = useMemo(
    () =>
      Object.values(allUsers).filter(
        (u) => u.username !== currentUser.username
      ),
    [allUsers, currentUser.username]
  );

  const myPvpRank =
    pvpLeaderboard.findIndex((u) => u.username === currentUser.username) + 1;
  const myKiRank =
    leaderboard.findIndex((u) => u.username === currentUser.username) + 1;

  return (
    <div className="flex flex-col gap-4 af-tab-enter">
      {!embeddedInPvp && (
        <section className="af-glass-card rounded-2xl border border-[#E62129]/45 bg-[linear-gradient(135deg,rgba(230,33,41,0.12),#080B12_65%)] p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-black uppercase tracking-wider text-[#E62129]">
              Clasificación Competitiva
            </div>
            <h2 className="text-base sm:text-lg font-black text-[#F1F5F9]">
              Ranking PvP, Ki y Comunidad
            </h2>
          </div>
          <div className="text-right tabular-nums text-xs">
            <div className="font-black text-[#FACC15]">
              #{myPvpRank || '-'} Arena · #{myKiRank || '-'} Ki
            </div>
          </div>
        </section>
      )}

      {/* Boss Semanal Cooperativo */}
      {coopBoss && (
        <section
          className="af-glass-card rounded-2xl border p-3.5 sm:p-4 space-y-2.5"
          style={{ borderColor: `${coopBoss.bossColor}66` }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-rose-300">
                <ShieldAlert className="w-3.5 h-3.5" style={{ color: coopBoss.bossColor }} />
                Boss Semanal Cooperativo · {coopBoss.weekKey}
              </div>
              <h3 className="text-sm sm:text-base font-black text-white mt-0.5 truncate">
                {coopBoss.bossName}{' '}
                <span className="text-xs font-bold text-slate-400">· {coopBoss.bossTitle}</span>
              </h3>
            </div>
            <button
              type="button"
              disabled={bossBusy || coopBoss.struckToday}
              onClick={handleStrikeBoss}
              className={`min-h-[34px] px-3 rounded-xl text-[11px] font-black whitespace-nowrap transition ${
                coopBoss.struckToday
                  ? 'bg-[#0F1724] border border-emerald-500/40 text-emerald-300 cursor-default'
                  : 'af-crimson-btn text-white disabled:opacity-50'
              }`}
            >
              {coopBoss.struckToday
                ? '✓ Golpeado hoy'
                : bossBusy
                  ? 'Atacando...'
                  : '⚔️ Atacar con mis entrenos'}
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px] font-black tabular-nums">
              <span className="text-slate-300">
                {coopBoss.defeated ? '🏆 ¡Boss derrotado esta semana!' : 'Vida restante'}
              </span>
              <span style={{ color: coopBoss.bossColor }}>
                {coopBoss.hp.toLocaleString('es-ES')} / {coopBoss.maxHp.toLocaleString('es-ES')} HP
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#07090F] border border-white/10 overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${Math.max(0, Math.min(100, (coopBoss.hp / Math.max(1, coopBoss.maxHp)) * 100))}%`,
                  background: `linear-gradient(90deg, ${coopBoss.bossColor}, #FACC15)`,
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-300">
            <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
              <span className="font-bold text-slate-400">
                {coopBoss.contributorCount} participante{coopBoss.contributorCount === 1 ? '' : 's'} · Tu daño:
              </span>
              <span className="font-black text-amber-300">
                {coopBoss.myDamage.toLocaleString('es-ES')}
              </span>
            </div>
            {coopBoss.topContributors.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 text-[10px]">
                {coopBoss.topContributors.slice(0, 3).map((c, idx) => (
                  <span
                    key={c.username}
                    className="px-1.5 py-0.5 rounded bg-[#07090F] border border-white/10 font-bold text-slate-200 tabular-nums"
                  >
                    #{idx + 1} {c.username} ({c.damage.toLocaleString('es-ES')})
                  </span>
                ))}
              </div>
            )}
          </div>
          {bossFeedback && (
            <div className="text-[11px] font-black text-amber-300">{bossFeedback}</div>
          )}
        </section>
      )}

      {/* Rivalidades Directas */}
      {rivals.length > 0 && (
        <section className="af-glass-card rounded-2xl border border-amber-400/35 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-300">
              <Crosshair className="w-3.5 h-3.5" />
              Mis Rivalidades Directas ({rivals.length})
            </div>
            <span className="text-[10px] text-slate-400 font-bold">Comparativa vs Tú</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {rivals.map((rName) => {
              const rUser = allUsers[rName];
              if (!rUser) return null;
              const myLv = getLevelInfo(currentUser.xp || 0).level;
              const rLv = getLevelInfo(rUser.xp || 0).level;
              const myW = currentUser.workoutsDone || 0;
              const rW = rUser.workoutsDone || 0;
              const myS = computeDailyStreakSummary(currentUser).currentStreak;
              const rS = computeDailyStreakSummary(rUser).currentStreak;
              const myV = currentUser.pvpWins || 0;
              const rV = rUser.pvpWins || 0;
              return (
                <div
                  key={rName}
                  className="rounded-xl border border-[#1E2636] bg-[#07090F] p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-white truncate">
                      {currentUser.username} <span className="text-rose-400">vs</span> {rName}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {onChallengeFriend && (
                        <button
                          type="button"
                          onClick={() => onChallengeFriend(rName)}
                          className="px-2 py-1 rounded-md bg-[#E62129] text-white text-[10px] font-black"
                        >
                          Retar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleRival(rName)}
                        className="px-1.5 py-1 rounded-md bg-[#111726] border border-white/10 text-[10px] font-bold text-slate-300"
                        title="Quitar rival"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1 text-center text-[10px] tabular-nums">
                    {[
                      { label: 'Nv', me: myLv, them: rLv },
                      { label: 'Racha', me: myS, them: rS },
                      { label: 'Entr.', me: myW, them: rW },
                      { label: 'PvP V', me: myV, them: rV },
                    ].map((stat) => (
                      <div key={stat.label} className="rounded-lg bg-[#0B101B] border border-white/5 py-1 px-0.5">
                        <div className="text-[8.5px] font-bold text-slate-400 uppercase">{stat.label}</div>
                        <div className="font-black">
                          <span className={stat.me >= stat.them ? 'text-emerald-300' : 'text-slate-300'}>
                            {stat.me}
                          </span>
                          <span className="text-slate-500 mx-0.5">/</span>
                          <span className={stat.them > stat.me ? 'text-rose-300' : 'text-slate-400'}>
                            {stat.them}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {friendNotifications.length > 0 && (
        <section className="bg-[#090C14] border border-[#E62129]/45 rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#160A0D] border border-[#E62129]/45 flex items-center justify-center text-[#E62129] shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-[#F1F5F9]">
                  Nuevos amigos ({friendNotifications.length})
                </h2>
                <p className="text-xs text-[#8A92A2]">
                  Guerreros que te agregaron recientemente
                </p>
              </div>
            </div>
            {onMarkFriendNotificationsRead && (
              <button
                type="button"
                onClick={() => onMarkFriendNotificationsRead()}
                className="min-h-[36px] px-3 rounded-lg bg-[#10141F] border border-[#1E2534] hover:border-[#E62129] text-xs font-bold text-[#CBD5E1] hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                Marcar vistas
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2">
            {friendNotifications.map((notif) => {
              const senderUser = allUsers[notif.fromUsername];
              const charId = senderUser?.charId || notif.fromCharId || 'goku';
              const level = senderUser
                ? getLevelInfo(senderUser.xp || 0).level
                : notif.fromLevel || 1;
              const alreadyFriend = friends.includes(notif.fromUsername);
              const dateLabel = new Date(notif.createdAt).toLocaleDateString(
                'es-ES',
                { day: 'numeric', month: 'short' }
              );
              return (
                <div
                  key={notif.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#07080B] border border-[#1B1E26]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CharacterAvatar
                      charId={charId}
                      stageName={getCharacterStage(charId, level).stageName}
                      level={level}
                      frameId={senderUser?.equippedCosmetics?.frameId}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F1F5F9] truncate">
                        {notif.fromUsername}{' '}
                        <span className="text-xs font-normal text-[#8A92A2]">
                          te agregó como amigo
                        </span>
                      </div>
                      <div className="text-xs text-[#8A92A2] tabular-nums">
                        Nv.{level} · {dateLabel}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!alreadyFriend ? (
                      <button
                        type="button"
                        onClick={() => {
                          onToggleFriend(notif.fromUsername);
                          onMarkFriendNotificationsRead?.([notif.id]);
                        }}
                        className="min-h-[38px] px-3 rounded-lg bg-[#E62129] hover:bg-[#ef2f37] text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Agregar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onMarkFriendNotificationsRead?.([notif.id])
                        }
                        className="min-h-[38px] px-3 rounded-lg bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#22C55E] whitespace-nowrap"
                      >
                        ✓ Amigo
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="af-card grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-2xl">
        <button
          type="button"
          data-active={subTab === 'pvp_season' ? 'true' : 'false'}
          onClick={() => setSubTab('pvp_season')}
          className="af-tab-btn min-h-[40px] px-2 rounded-xl text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <Swords className="w-3.5 h-3.5 shrink-0" />
          <span>Liga PvP</span>
        </button>
        <button
          type="button"
          data-active={subTab === 'global' ? 'true' : 'false'}
          onClick={() => setSubTab('global')}
          className="af-tab-btn min-h-[40px] px-2 rounded-xl text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <Trophy className="w-3.5 h-3.5 shrink-0" />
          <span>Global Ki</span>
        </button>
        <button
          type="button"
          data-active={subTab === 'publicas' ? 'true' : 'false'}
          onClick={() => setSubTab('publicas')}
          className="af-tab-btn min-h-[40px] px-2 rounded-xl text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap tabular-nums"
        >
          <Flame className="w-3.5 h-3.5 shrink-0" />
          <span>Rutinas ({publicRoutines.length})</span>
        </button>
        <button
          type="button"
          data-active={subTab === 'social' ? 'true' : 'false'}
          onClick={() => setSubTab('social')}
          className="af-tab-btn min-h-[40px] px-2 rounded-xl text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <Users className="w-3.5 h-3.5 shrink-0" />
          <span>Amigos & Clanes</span>
        </button>
      </div>

      {subTab === 'pvp_season' && (
        <section className="bg-[#090C14] border border-[#E62129]/35 rounded-2xl p-3.5 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-black text-[#F1F5F9]">
                Ranking de Arena PvP
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Ordenado por victorias oficiales en duelos online y efectividad. Tu puesto: #{myPvpRank || '-'}.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#140A0D] border border-[#E62129]/45 text-[11px] font-black text-[#FCA5A5] tabular-nums">
              {currentUser.pvpWins || 0}V / {currentUser.pvpLosses || 0}D
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {pvpLeaderboard.map((u, idx) => {
              const lv = getLevelInfo(u.xp || 0);
              const st = getActiveCharacterStage(u);
              const isMe = u.username === currentUser.username;
              const isFriend = friends.includes(u.username);
              const wins = u.pvpWins || 0;
              const losses = u.pvpLosses || 0;
              const total = wins + losses;
              const winPct = total > 0 ? Math.round((wins / total) * 100) : 0;

              return (
                <div
                  key={u.username}
                  className={`flex items-center justify-between gap-2 sm:gap-3 px-3 py-2.5 rounded-xl bg-[#07090F] border ${
                    isMe
                      ? 'border-[#E62129] shadow-[0_0_14px_rgba(230,33,41,0.18)]'
                      : idx < 3
                      ? 'border-[#FACC15]/35'
                      : 'border-[#1B2130]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                    <span
                      className={`w-6 text-center font-black text-sm tabular-nums shrink-0 ${
                        idx === 0
                          ? 'text-[#FACC15]'
                          : idx < 3
                          ? 'text-[#E62129]'
                          : 'text-[#8A92A2]'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <CharacterAvatar
                      charId={st.char.id}
                      stageName={st.stageName}
                      level={st.effectiveLevel}
                      frameId={u.equippedCosmetics?.frameId}
                      size="sm"
                      className={idx < 3 || isMe ? 'af-rank-frame' : ''}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-black text-[#F1F5F9] truncate">
                        {u.username}
                        {isMe && (
                          <span className="ml-1.5 text-[10px] font-black text-[#E62129]">
                            · Tú
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#8A92A2] truncate tabular-nums">
                        Nv.{lv.level} · {st.char.name} · {winPct}% winrate
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right tabular-nums">
                      <div className="text-xs sm:text-sm font-black text-[#22C55E]">
                        {wins}V
                      </div>
                      <div className="text-[10px] text-[#94A3B8]">{losses}D</div>
                    </div>
                    {!isMe && (
                      <button
                        type="button"
                        onClick={() => toggleRival(u.username)}
                        title={rivals.includes(u.username) ? 'Quitar de Rivalidades' : 'Marcar como Rival'}
                        className={`min-h-[34px] px-2 rounded-lg border text-[11px] font-black transition ${
                          rivals.includes(u.username)
                            ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                            : 'bg-[#0E1320] border-[#1F2738] text-slate-400 hover:text-amber-200'
                        }`}
                      >
                        <Crosshair className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {!isMe && (
                      <button
                        type="button"
                        onClick={() => {
                          setCompareTarget(u.username);
                          setSubTab('social');
                        }}
                        title="Comparar progreso"
                        className="min-h-[34px] px-2 rounded-lg border bg-[#0E1320] border-[#1F2738] text-cyan-300 hover:border-cyan-400 text-[11px] font-black transition"
                      >
                        <Scale className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {!isMe && onChallengeFriend && (
                      <button
                        type="button"
                        onClick={() => onChallengeFriend(u.username)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[#E62129] hover:bg-[#f02d35] text-white text-[11px] font-black whitespace-nowrap"
                      >
                        Retar
                      </button>
                    )}
                    {!isMe && !onChallengeFriend && (
                      <button
                        type="button"
                        onClick={() => onToggleFriend(u.username)}
                        className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap ${
                          isFriend
                            ? 'bg-[#101218] border border-[#1B1E26] text-[#F1F5F9]'
                            : 'bg-[#E62129] text-white'
                        }`}
                      >
                        {isFriend ? '✓ Amigo' : '+ Amigo'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {subTab === 'global' && (
        <section className="bg-[#090C14] border border-[#1B2230] rounded-2xl p-3.5 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-extrabold text-[#F1F5F9]">
              Top Guerreros por Ki (XP)
            </h2>
            <span className="text-xs text-[#8A92A2] tabular-nums shrink-0">
              {leaderboard.length} guerreros
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {leaderboard.map((u, idx) => {
              const lv = getLevelInfo(u.xp || 0);
              const st = getActiveCharacterStage(u);
              const isMe = u.username === currentUser.username;
              const isFriend = friends.includes(u.username);
              return (
                <div
                  key={u.username}
                  className={`flex items-center justify-between gap-2 sm:gap-3 px-2.5 sm:px-3.5 py-2.5 sm:py-3 rounded-xl bg-[#07080B] border ${
                    isMe ? 'border-[#FACC15]' : 'border-[#1B1E26]'
                  }`}
                >
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <span
                      className={`w-5 sm:w-7 text-center font-black text-sm sm:text-base tabular-nums shrink-0 ${
                        idx < 3 ? 'text-[#FACC15]' : 'text-[#8A92A2]'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <CharacterAvatar
                      charId={st.char.id}
                      stageName={st.stageName}
                      level={st.effectiveLevel}
                      frameId={u.equippedCosmetics?.frameId}
                      size="sm"
                      className={idx < 3 || isMe ? 'af-rank-frame' : ''}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-bold text-[#F1F5F9] truncate">
                        {u.username}
                        {isMe && (
                          <span className="text-[11px] font-extrabold text-[#FACC15]">
                            {' '}
                            · Tú
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] sm:text-xs text-[#8A92A2] truncate">
                        {st.char.name} · {st.stageName}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <div className="text-right tabular-nums">
                      <div className="text-xs sm:text-sm font-black text-[#FACC15]">
                        Nv.{lv.level}
                      </div>
                      <div className="text-[10px] sm:text-xs text-[#8A92A2]">
                        {u.xp || 0} XP
                      </div>
                    </div>
                    {!isMe && (
                      <button
                        type="button"
                        onClick={() => toggleRival(u.username)}
                        title={rivals.includes(u.username) ? 'Quitar de Rivalidades' : 'Marcar como Rival'}
                        className={`min-h-[34px] sm:min-h-[38px] px-2 rounded-lg border text-[11px] font-black transition ${
                          rivals.includes(u.username)
                            ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                            : 'bg-[#0E1320] border-[#1F2738] text-slate-400 hover:text-amber-200'
                        }`}
                      >
                        <Crosshair className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {!isMe && (
                      <button
                        type="button"
                        onClick={() => {
                          setCompareTarget(u.username);
                          setSubTab('social');
                        }}
                        title="Comparar progreso"
                        className="min-h-[34px] sm:min-h-[38px] px-2 rounded-lg border bg-[#0E1320] border-[#1F2738] text-cyan-300 hover:border-cyan-400 text-[11px] font-black transition"
                      >
                        <Scale className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {!isMe && (
                      <button
                        type="button"
                        onClick={() => onToggleFriend(u.username)}
                        className={`min-h-[34px] sm:min-h-[38px] px-2.5 sm:px-3 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors ${
                          isFriend
                            ? 'bg-[#101218] border border-[#1B1E26] text-[#F1F5F9]'
                            : 'af-crimson-btn text-white'
                        }`}
                      >
                        {isFriend ? '✓ Amigo' : '+ Amigo'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {subTab === 'publicas' && (
        <div className="flex flex-col gap-4">
          <div className="bg-[#0A0B0F] border border-[#E62129]/40 rounded-2xl p-4 sm:p-5">
            <h2 className="text-base font-extrabold text-[#F1F5F9]">
              Rutinas Publicadas por la Comunidad ({publicRoutines.length})
            </h2>
            <p className="text-sm text-[#8A92A2] mt-1">
              Copia cualquier rutina a tu perfil con 1 toque o publica las tuyas desde la pestaña Entrenar.
            </p>
          </div>

          {publicRoutines.length === 0 ? (
            <div className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-6 text-center text-sm text-[#8A92A2]">
              Aún no hay rutinas públicas. Publica una desde la pestaña Entrenar.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {publicRoutines.map(({ routine, user }) => {
                const ch = getCharacterById(user.charId);
                const exNames = routine.exercises
                  .map((re) => {
                    const ex =
                      getExerciseById(re.exId, user) ||
                      getExerciseById(re.exId, currentUser);
                    return ex
                      ? `${ex.name} (${re.sets}×${re.targetReps})`
                      : '';
                  })
                  .filter(Boolean);

                return (
                  <article
                    key={`${user.username}_${routine.id}`}
                    className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-base font-extrabold text-[#F1F5F9] leading-snug">
                            {routine.name}
                          </h3>
                          <div className="flex items-center gap-2 text-xs text-[#8A92A2] mt-1.5">
                            <CharacterAvatar
                              charId={ch.id}
                              stageName={getActiveCharacterStage(user).stageName}
                              level={getActiveCharacterStage(user).effectiveLevel}
                              frameId={user.equippedCosmetics?.frameId}
                              size="xs"
                            />
                            <span>
                              Por{' '}
                              <strong className="text-[#F1F5F9]">
                                {user.username}
                              </strong>{' '}
                              · {routine.exercises.length} ejercicios
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onCloneRoutine(user.username, routine.id)}
                          className="min-h-[40px] px-3.5 rounded-xl af-crimson-btn text-white text-xs font-bold whitespace-nowrap shrink-0"
                        >
                          📥 Copiar
                        </button>
                      </div>
                      <p className="text-xs text-[#8A92A2] mt-3 leading-relaxed">
                        {exNames.join(' · ')}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'social' && (
        <div className="flex flex-col gap-4">
          <FriendsProgressComparator
            currentUser={currentUser}
            candidates={
              friends.length > 0
                ? friends
                    .map((fn) => allUsers[fn])
                    .filter((u): u is UserProfile => Boolean(u))
                    .concat(
                      compareTarget &&
                        allUsers[compareTarget] &&
                        !friends.includes(compareTarget)
                        ? [allUsers[compareTarget]]
                        : []
                    )
                : leaderboard
            }
            selectedUsername={compareTarget}
            onSelectUsername={setCompareTarget}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-6 bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5">
            <h2 className="text-base font-extrabold text-[#F1F5F9] mb-3">
              Mis Amigos ({friends.length})
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onAddFriendByName(friendInput);
                setFriendInput('');
              }}
              className="flex gap-2 mb-3"
            >
              <input
                value={friendInput}
                onChange={(e) => setFriendInput(e.target.value)}
                placeholder="Usuario a agregar (ej: vegeta_gym)"
                className="flex-1 min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#E62129]"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl af-crimson-btn text-white text-xs font-bold whitespace-nowrap shrink-0"
              >
                Agregar
              </button>
            </form>

            {friends.length === 0 ? (
              <p className="text-sm text-[#8A92A2]">
                Agrega usuarios desde el Ranking o escribiendo su nombre arriba.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {friends.map((fn) => {
                  const fu = allUsers[fn];
                  if (!fu) return null;
                  const lv = getLevelInfo(fu.xp || 0);
                  const st = getActiveCharacterStage(fu);
                  return (
                    <div
                      key={fn}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#07080B] border border-[#1B1E26]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <CharacterAvatar
                          charId={st.char.id}
                          stageName={st.stageName}
                          level={st.effectiveLevel}
                          frameId={fu.equippedCosmetics?.frameId}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#F1F5F9] truncate">
                            {fu.username}
                          </div>
                          <div className="text-xs text-[#8A92A2] truncate tabular-nums">
                            Nv.{lv.level} · {st.stageName} · {fu.workoutsDone || 0}{' '}
                            entrenos
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setCompareTarget(fu.username)}
                          title="Comparar progreso"
                          className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-black transition ${
                            compareTarget === fu.username
                              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                              : 'bg-[#0E1320] border-[#1F2738] text-cyan-300 hover:border-cyan-400'
                          }`}
                        >
                          <Scale className="w-3.5 h-3.5" />
                        </button>
                        {onChallengeFriend && (
                          <button
                            type="button"
                            onClick={() => onChallengeFriend(fu.username)}
                            className="min-h-[38px] px-3 rounded-lg bg-[#E62129] hover:bg-[#f02d35] text-white text-xs font-black whitespace-nowrap"
                          >
                            ⚔️ PvP
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleFriend(fu.username)}
                          className="min-h-[38px] px-3 rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/35 text-[#FCA5A5] text-xs font-bold whitespace-nowrap"
                        >
                          Quitar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {otherUsers.filter((u) => !friends.includes(u.username)).length > 0 && (
              <div className="mt-4 pt-3 border-t border-[#1B1E26]">
                <div className="text-xs text-[#8A92A2] mb-2">
                  Sugeridos de la comunidad:
                </div>
                <div className="flex flex-wrap gap-2">
                  {otherUsers
                    .filter((u) => !friends.includes(u.username))
                    .slice(0, 6)
                    .map((u) => (
                      <button
                        key={u.username}
                        type="button"
                        onClick={() => onToggleFriend(u.username)}
                        className="min-h-[36px] px-3 rounded-lg bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9] hover:border-[#E62129]"
                      >
                        + {u.username}
                      </button>
                    ))}
                </div>
              </div>
            )}
          </section>

          <section className="lg:col-span-6 bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="text-base font-extrabold text-[#F1F5F9]">
                Grupos / Clanes de Entrenamiento
              </h2>
              <button
                type="button"
                onClick={() => {
                  setGroupName('');
                  setGroupDesc('');
                  setCreateGroupOpen(true);
                }}
                className="min-h-[40px] px-3 rounded-lg af-crimson-btn text-white text-xs font-bold whitespace-nowrap shrink-0"
              >
                + Crear Grupo
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              {groups.map((g) => {
                const isMember = g.members.includes(currentUser.username);
                return (
                  <div
                    key={g.id}
                    className="flex items-start justify-between gap-3 px-3.5 py-3 rounded-xl bg-[#07080B] border border-[#1B1E26]"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-[#F1F5F9]">
                        ⚔️ {g.name}
                      </div>
                      <p className="text-xs text-[#8A92A2] mt-0.5">{g.desc}</p>
                      <div className="text-xs mt-1.5 tabular-nums">
                        <span className="text-[#FACC15] font-semibold">
                          {g.members.length} miembros
                        </span>
                        {isMember && (
                          <span className="text-[#22C55E] font-bold">
                            {' '}
                            · ✓ Unido
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleGroup(g.id)}
                      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 ${
                        isMember
                          ? 'bg-[#101218] border border-[#1B1E26] text-[#F1F5F9]'
                          : 'af-crimson-btn text-white'
                      }`}
                    >
                      {isMember ? 'Salir' : 'Unirme'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
          </div>
        </div>
      )}

      <Modal
        open={createGroupOpen}
        title="Crear Nuevo Grupo / Clan"
        onClose={() => setCreateGroupOpen(false)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!groupName.trim()) return;
            onCreateGroup(groupName.trim(), groupDesc.trim());
            setCreateGroupOpen(false);
          }}
          className="flex flex-col gap-3.5"
        >
          <div>
            <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
              Nombre del Grupo
            </label>
            <input
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Ej: División Saiyajin Argentina"
              className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#E62129]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
              Descripción / Objetivo
            </label>
            <input
              value={groupDesc}
              onChange={(e) => setGroupDesc(e.target.value)}
              placeholder="Ej: Entrenar 4 días por semana y romper PRs"
              className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#E62129]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[46px] w-full rounded-xl af-crimson-btn text-white text-sm font-bold"
          >
            Crear Grupo
          </button>
        </form>
      </Modal>
    </div>
  );
}
