import { useEffect, useMemo, useState } from 'react';
import { Award, ChevronDown, ChevronUp, Lock, Star } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import {
  evaluateTrainingAchievements,
  loadFeaturedBadgeId,
  saveFeaturedBadgeId,
  type AchievementTier,
} from '../utils/trainingAchievements';

interface AchievementsPanelProps {
  user: UserProfile;
  onToast: (msg: string) => void;
}

const TIER_STYLES: Record<
  AchievementTier,
  { badge: string; bar: string; label: string }
> = {
  bronce: {
    badge: 'bg-amber-900/35 border-amber-600/55 text-amber-200',
    bar: 'bg-amber-500',
    label: 'Bronce',
  },
  plata: {
    badge: 'bg-slate-700/35 border-slate-300/50 text-slate-100',
    bar: 'bg-slate-300',
    label: 'Plata',
  },
  oro: {
    badge: 'bg-[#FACC15]/18 border-[#FACC15]/60 text-[#FEF08A]',
    bar: 'bg-[#FACC15]',
    label: 'Oro',
  },
  mitico: {
    badge: 'bg-[#E62129]/20 border-[#F43F5E]/65 text-[#FECDD3]',
    bar: 'bg-gradient-to-r from-[#E62129] to-[#FACC15]',
    label: 'Mítico',
  },
};

export function AchievementsPanel({ user, onToast }: AchievementsPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [featuredId, setFeaturedId] = useState<string | null>(() =>
    loadFeaturedBadgeId(user.username)
  );

  useEffect(() => {
    setFeaturedId(loadFeaturedBadgeId(user.username));
  }, [user.username]);

  const achievements = useMemo(
    () => evaluateTrainingAchievements(user),
    [user]
  );

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const featuredBadge =
    achievements.find((a) => a.id === featuredId && a.unlocked) || null;

  const visibleList = useMemo(() => {
    if (filter === 'unlocked') return achievements.filter((a) => a.unlocked);
    if (filter === 'locked') return achievements.filter((a) => !a.unlocked);
    return achievements;
  }, [achievements, filter]);

  const toggleFeatured = (id: string, title: string) => {
    const next = featuredId === id ? null : id;
    setFeaturedId(next);
    saveFeaturedBadgeId(user.username, next);
    onToast(
      next
        ? `Insignia destacada: ${title}`
        : 'Se quitó la insignia destacada.'
    );
  };

  return (
    <section className="rounded-2xl bg-[#0A0B0F] border border-[#1B1E26] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-[#101218]/60 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#2A1F0A] border border-[#FACC15]/50 flex items-center justify-center text-[#FACC15] shrink-0">
            <Award className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black uppercase tracking-wider text-[#F1F5F9] flex items-center gap-1.5 flex-wrap">
              <span>Logros e insignias</span>
              <span className="text-[10px] font-black text-[#FACC15] tabular-nums">
                {unlockedCount}/{achievements.length}
              </span>
            </div>
            <div className="text-[10.5px] text-[#94A3B8] truncate">
              {featuredBadge
                ? `Insignia activa: ${featuredBadge.title}`
                : 'Desbloquea medallas por constancia, volumen, PRs y fuerza x BW'}
            </div>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-[#94A3B8] shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#94A3B8] shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="px-3.5 pb-3.5 pt-2 border-t border-[#1B1E26]/80 flex flex-col gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all', label: `Todos (${achievements.length})` },
                { id: 'unlocked', label: `Desbloqueados (${unlockedCount})` },
                {
                  id: 'locked',
                  label: `Pendientes (${achievements.length - unlockedCount})`,
                },
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`min-h-[30px] px-2.5 rounded-lg border text-[10.5px] font-extrabold transition-colors tabular-nums ${
                  filter === chip.id
                    ? 'bg-[#E62129] border-[#E62129] text-[#FFFFFF]'
                    : 'bg-[#07080B] border-[#1B1E26] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {visibleList.length === 0 ? (
            <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-4 text-center text-xs text-[#8A92A2]">
              Aún no hay logros en esta vista. ¡Sigue sumando sesiones!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-96 overflow-y-auto pr-0.5">
              {visibleList.map((ach) => {
                const st = TIER_STYLES[ach.tier];
                const isFeatured = featuredBadge?.id === ach.id;
                return (
                  <article
                    key={ach.id}
                    className={`rounded-xl border p-2.5 flex flex-col gap-1.5 ${
                      ach.unlocked
                        ? 'bg-[#0E1117] border-[#FACC15]/35'
                        : 'bg-[#07080B] border-[#1B1E26] opacity-80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {ach.unlocked ? (
                            <Award className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                          ) : (
                            <Lock className="w-3 h-3 text-[#64748B] shrink-0" />
                          )}
                          <h4 className="text-xs font-black text-[#F1F5F9] leading-tight">
                            {ach.title}
                          </h4>
                          <span
                            className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded border ${st.badge}`}
                          >
                            {st.label}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-[#94A3B8] mt-0.5 leading-snug">
                          {ach.desc}
                        </p>
                      </div>
                      {ach.unlocked && (
                        <button
                          type="button"
                          onClick={() => toggleFeatured(ach.id, ach.title)}
                          title={
                            isFeatured
                              ? 'Quitar insignia destacada'
                              : 'Destacar esta insignia'
                          }
                          className={`min-h-[26px] px-2 rounded-lg border text-[10px] font-black inline-flex items-center gap-1 shrink-0 ${
                            isFeatured
                              ? 'bg-[#FACC15]/20 border-[#FACC15]/70 text-[#FEF08A]'
                              : 'bg-[#07080B] border-[#1B1E26] text-[#94A3B8] hover:text-[#F1F5F9]'
                          }`}
                        >
                          <Star
                            className={`w-3 h-3 ${isFeatured ? 'fill-current' : ''}`}
                          />
                          <span>{isFeatured ? 'Activa' : 'Destacar'}</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 tabular-nums">
                      <div className="h-1.5 flex-1 rounded-full bg-[#151A24] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${st.bar}`}
                          style={{ width: `${ach.progressPct}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-[#CBD5E1] shrink-0">
                        {ach.current} / {ach.target} {ach.unitLabel}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
