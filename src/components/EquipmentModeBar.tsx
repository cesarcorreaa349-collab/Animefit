import { ArrowLeftRight, Briefcase, Building2, Home, Users } from 'lucide-react';
import type { ActiveWorkout, ExerciseDef } from '../types/animefit';
import {
  EQUIPMENT_MODE_OPTIONS,
  isExerciseCompatibleWithMode,
  suggestEquipmentSubstitutes,
  type EquipmentMode,
} from '../utils/equipmentMode';
import { triggerHapticTap } from '../utils/haptics';

const MODE_ICONS: Record<EquipmentMode, typeof Building2> = {
  normal: Building2,
  casa: Home,
  gym_lleno: Users,
  viaje: Briefcase,
};

interface EquipmentModeBarProps {
  mode: EquipmentMode;
  onChangeMode: (next: EquipmentMode) => void;
  compact?: boolean;
  activeWorkout?: ActiveWorkout | null;
  allExercises?: ExerciseDef[];
  onQuickSubstitute?: (exIdx: number, replacement: ExerciseDef) => void;
}

export function EquipmentModeBar({
  mode,
  onChangeMode,
  compact = false,
  activeWorkout,
  allExercises = [],
  onQuickSubstitute,
}: EquipmentModeBarProps) {
  const incompatible =
    mode !== 'normal' && activeWorkout && allExercises.length > 0
      ? activeWorkout.exercises
          .map((item, exIdx) => {
            const def = allExercises.find((e) => e.id === item.exId);
            if (!def || isExerciseCompatibleWithMode(def, mode)) return null;
            const subs = suggestEquipmentSubstitutes(def, allExercises, mode, 1);
            return subs[0] ? { exIdx, current: def, suggested: subs[0] } : null;
          })
          .filter(
            (
              row
            ): row is { exIdx: number; current: ExerciseDef; suggested: ExerciseDef } =>
              row !== null
          )
      : [];

  const activeMeta = EQUIPMENT_MODE_OPTIONS.find((o) => o.id === mode);

  return (
    <div
      className={`rounded-2xl af-card ${
        compact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'
      } flex flex-col gap-2`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-bold af-primary-text leading-tight">
            Equipo de hoy
          </div>
          {!compact && (
            <p className="text-[10.5px] af-muted-text truncate">
              {activeMeta?.hint || 'Filtra y sustituye sin romper tu rutina'}
            </p>
          )}
        </div>
        <div
          role="group"
          aria-label="Modo de equipo"
          className="inline-flex items-center gap-1 p-0.5 rounded-xl af-subsurface overflow-x-auto no-scrollbar max-w-full"
        >
          {EQUIPMENT_MODE_OPTIONS.map((opt) => {
            const Icon = MODE_ICONS[opt.id];
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (opt.id === mode) return;
                  triggerHapticTap();
                  onChangeMode(opt.id);
                }}
                className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap inline-flex items-center gap-1 transition-colors ${
                  active
                    ? 'af-active-seg'
                    : 'af-muted-text hover:text-white'
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span>{compact ? opt.shortLabel : opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {incompatible.length > 0 && onQuickSubstitute && (
        <div className="flex flex-col gap-1.5 pt-1.5 border-t af-divider">
          <div className="text-[10.5px] font-semibold text-amber-400">
            {incompatible.length === 1
              ? '1 ejercicio sugerido para sustituir hoy:'
              : `${incompatible.length} ejercicios sugeridos para sustituir hoy:`}
          </div>
          <div className="flex flex-col gap-1.5">
            {incompatible.slice(0, 4).map(({ exIdx, current, suggested }) => (
              <div
                key={`${current.id}_${exIdx}`}
                className="flex items-center justify-between gap-2 rounded-xl af-subsurface px-2.5 py-1.5"
              >
                <div className="min-w-0 text-[11px]">
                  <span className="af-muted-text line-through mr-1.5 truncate">
                    {current.name}
                  </span>
                  <span className="font-bold af-primary-text truncate">
                    → {suggested.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerHapticTap();
                    onQuickSubstitute(exIdx, suggested);
                  }}
                  className="min-h-[28px] px-2.5 rounded-lg af-control-surface text-[10.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 hover:border-amber-400/50"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  Cambiar
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
