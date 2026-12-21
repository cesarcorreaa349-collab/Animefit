import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronUp, Play, Plus } from 'lucide-react';
import type { Routine, UserProfile } from '../types/animefit';
import { getExerciseById } from '../utils/animefit';
import {
  getRoutinesForDay,
  getWeekdayLabel,
  normalizeAssignedDays,
} from '../utils/trainingTools';

interface TodayRoutineShortcutCardProps {
  user: UserProfile;
  routines: Routine[];
  onStartRoutineWorkout: (routineId: string) => void;
  onAssignRoutineToDay: (routineId: string, dayId: number) => void;
  onScrollToRoutines: () => void;
  onCreateRoutineForDay: (dayId: number) => void;
}

export function TodayRoutineShortcutCard({
  user,
  routines,
  onStartRoutineWorkout,
  onAssignRoutineToDay,
  onScrollToRoutines,
  onCreateRoutineForDay,
}: TodayRoutineShortcutCardProps) {
  const [todayDayId, setTodayDayId] = useState<number>(() => new Date().getDay());

  useEffect(() => {
    const syncDay = () => {
      const current = new Date().getDay();
      setTodayDayId((prev) => (prev === current ? prev : current));
    };
    const onVisibility = () => {
      if (!document.hidden) syncDay();
    };
    const interval = window.setInterval(syncDay, 60_000);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const todayMeta = getWeekdayLabel(todayDayId);

  const todayRoutines = useMemo(
    () => getRoutinesForDay(routines, todayDayId),
    [routines, todayDayId]
  );

  const [selectedId, setSelectedId] = useState<string>('');
  const [assignPickerOpen, setAssignPickerOpen] = useState(false);

  const activeRoutine =
    todayRoutines.find((r) => r.id === selectedId) || todayRoutines[0] || null;

  const activeStats = useMemo(() => {
    if (!activeRoutine) return null;
    const totalSets = activeRoutine.exercises.reduce(
      (acc, ex) => acc + (ex.plannedSets?.length || ex.sets || 1),
      0
    );
    const muscles = Array.from(
      new Set(
        activeRoutine.exercises
          .map((ex) => getExerciseById(ex.exId, user)?.muscle)
          .filter((m): m is NonNullable<typeof m> => Boolean(m))
      )
    );
    return {
      exerciseCount: activeRoutine.exercises.length,
      totalSets,
      musclesLabel: muscles.slice(0, 3).join(' · '),
    };
  }, [activeRoutine, user]);

  if (activeRoutine && activeStats) {
    return (
      <section className="rounded-2xl border border-[#E62129]/55 bg-[linear-gradient(135deg,rgba(44,14,19,0.92)_0%,rgba(14,11,16,0.96)_60%,rgba(28,18,12,0.92)_100%)] p-3.5 sm:p-4 shadow-[0_10px_28px_rgba(230,33,41,0.16)] flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-[#FACC15]">
              <CalendarDays className="w-3.5 h-3.5 shrink-0" />
              <span>Hoy te toca · {todayMeta.full}</span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-[#FFFFFF] leading-snug break-words mt-0.5">
              {activeRoutine.name}
            </h3>
            <p className="text-[11.5px] text-[#CBD5E1] mt-0.5 tabular-nums">
              {activeStats.exerciseCount}{' '}
              {activeStats.exerciseCount === 1 ? 'ejercicio' : 'ejercicios'} ·{' '}
              {activeStats.totalSets} series
              {activeStats.musclesLabel ? ` · ${activeStats.musclesLabel}` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onStartRoutineWorkout(activeRoutine.id)}
            className="af-crimson-btn af-cta-sheen min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-black text-[#F1F5F9] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Iniciar rutina</span>
          </button>
        </div>

        {todayRoutines.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 border-t border-[#E62129]/25">
            <span className="text-[10px] font-bold text-[#FCA5A5] whitespace-nowrap shrink-0 mr-0.5">
              Elegir:
            </span>
            {todayRoutines.map((r) => {
              const isSelected = r.id === activeRoutine.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedId(r.id)}
                  className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-[#E62129] border-[#E62129] text-[#FFFFFF]'
                      : 'bg-[#07080B]/80 border-[#1B1E26] text-[#CBD5E1] hover:border-[#E62129]/50'
                  }`}
                >
                  {r.name}
                </button>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[#1E2534] bg-[#0B0E15] p-3.5 flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0 flex items-center gap-2.5 flex-1">
          <div className="w-9 h-9 rounded-xl bg-[#101420] border border-[#242D40] flex items-center justify-center text-[#94A3B8] shrink-0">
            <CalendarDays className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-black uppercase tracking-wider text-[#94A3B8]">
              Hoy · {todayMeta.full}
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-[#F1F5F9] leading-snug">
              Hoy es día libre / Sin rutina asignada
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {routines.length > 0 ? (
            <button
              type="button"
              onClick={() => setAssignPickerOpen((v) => !v)}
              className="af-chip-btn min-h-[34px] px-3 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Asignar a {todayMeta.short}</span>
              {assignPickerOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onCreateRoutineForDay(todayDayId)}
              className="af-energy-btn min-h-[34px] px-3 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-[#FCA5A5]" />
              <span>Crear para hoy</span>
            </button>
          )}
          <button
            type="button"
            onClick={onScrollToRoutines}
            className="min-h-[34px] px-3 rounded-xl bg-[#101218] border border-[#1B1E26] hover:border-[#334155] text-[11px] font-bold text-[#CBD5E1] whitespace-nowrap"
          >
            Ver rutinas
          </button>
        </div>
      </div>

      {assignPickerOpen && routines.length > 0 && (
        <div className="pt-2 border-t border-[#1B1E26] flex flex-col gap-1.5">
          <span className="text-[10.5px] font-bold text-[#94A3B8]">
            Toca una rutina para asignarla a los {todayMeta.full.toLowerCase()}:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {routines.map((r) => {
              const assigned = normalizeAssignedDays(r.assignedDays).includes(
                todayDayId
              );
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    onAssignRoutineToDay(r.id, todayDayId);
                    setAssignPickerOpen(false);
                  }}
                  className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-bold transition-colors ${
                    assigned
                      ? 'bg-[#E62129]/20 border-[#E62129]/60 text-[#FCA5A5]'
                      : 'bg-[#07080B] border-[#1B1E26] text-[#CBD5E1] hover:border-[#E62129]/55'
                  }`}
                >
                  {r.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
