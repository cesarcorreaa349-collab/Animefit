import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarDays,
  Check,
  Dumbbell,
  FileText,
  Minus,
  PlayCircle,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  Routine,
  RoutineExerciseItem,
  RoutineSetTemplate,
  UserProfile,
} from '../types/animefit';
import {
  getExerciseById,
  getLastExerciseSetsHistory,
  reorderArrayItem,
} from '../utils/animefit';
import { DraggableExerciseStrip } from './DraggableExerciseStrip';
import { ReorderExercisesModal } from './ReorderExercisesModal';
import {
  formatAssignedDaysLabel,
  normalizeAssignedDays,
  toggleDayInAssignedDays,
  WEEKDAY_OPTIONS,
} from '../utils/trainingTools';
import {
  loadMachineSetupsByExercise,
  saveMachineSetupForExercise,
} from '../utils/gymPreferences';

interface RoutineBuilderOverlayProps {
  open: boolean;
  draft: Routine | null;
  user: UserProfile;
  selectedIdx: number;
  onSelectIdx: (idx: number) => void;
  onChangeDraft: (next: Routine) => void;
  onOpenAddExercise: () => void;
  onOpenReplaceExercise: (idx: number) => void;
  onOpenTutorial?: (exId: string) => void;
  onMachineSetupChanged?: (next: Record<string, string>) => void;
  onClose: () => void;
  onSave: (routine: Routine) => void;
  onToast: (msg: string) => void;
}

function normalizePlannedSets(item: RoutineExerciseItem): RoutineSetTemplate[] {
  if (item.plannedSets && item.plannedSets.length > 0) {
    return item.plannedSets;
  }
  const count = Math.max(1, item.sets || 1);
  return Array.from({ length: count }, () => ({
    weight: '',
    reps: '',
  }));
}

export function RoutineBuilderOverlay({
  open,
  draft,
  user,
  selectedIdx,
  onSelectIdx,
  onChangeDraft,
  onOpenAddExercise,
  onOpenReplaceExercise,
  onOpenTutorial,
  onMachineSetupChanged,
  onClose,
  onSave,
  onToast,
}: RoutineBuilderOverlayProps) {
  const [notesOpen, setNotesOpen] = useState(false);
  const [reorderOpen, setReorderOpen] = useState(false);
  const [machineSetups, setMachineSetups] = useState<Record<string, string>>(() =>
    loadMachineSetupsByExercise(user.username)
  );

  useEffect(() => {
    setNotesOpen(false);
  }, [selectedIdx, open]);

  useEffect(() => {
    if (open) {
      setMachineSetups(loadMachineSetupsByExercise(user.username));
    } else {
      setReorderOpen(false);
    }
  }, [open, user.username]);

  if (!open || !draft) return null;

  const safeIdx =
    draft.exercises.length === 0
      ? 0
      : Math.min(selectedIdx, draft.exercises.length - 1);
  const activeItem = draft.exercises[safeIdx] || null;
  const activeEx = activeItem ? getExerciseById(activeItem.exId, user) : null;
  const prevHist =
    activeItem && activeEx
      ? getLastExerciseSetsHistory(user, activeItem.exId)
      : null;

  const plannedSets = activeItem ? normalizePlannedSets(activeItem) : [];

  const updateActiveItem = (
    updater: (item: RoutineExerciseItem) => RoutineExerciseItem
  ) => {
    if (!activeItem) return;
    const nextExercises = draft.exercises.map((it, idx) =>
      idx === safeIdx ? updater(it) : it
    );
    onChangeDraft({ ...draft, exercises: nextExercises });
  };

  const handleSetChange = (
    sIdx: number,
    field: 'weight' | 'reps',
    rawVal: string
  ) => {
    const parsed: number | '' =
      rawVal.trim() === ''
        ? ''
        : Number.isNaN(parseFloat(rawVal))
        ? ''
        : parseFloat(rawVal);

    updateActiveItem((it) => {
      const currSets = normalizePlannedSets(it);
      const nextSets = currSets.map((row, i) =>
        i === sIdx ? { ...row, [field]: parsed } : row
      );
      const firstReps = nextSets.find((r) => r.reps !== '')?.reps;
      return {
        ...it,
        sets: nextSets.length,
        targetReps: firstReps !== undefined && firstReps !== '' ? String(firstReps) : it.targetReps,
        plannedSets: nextSets,
      };
    });
  };

  const handleAddSet = () => {
    updateActiveItem((it) => {
      const currSets = normalizePlannedSets(it);
      const nextSets: RoutineSetTemplate[] = [
        ...currSets,
        { weight: '', reps: '' },
      ];
      return {
        ...it,
        sets: nextSets.length,
        plannedSets: nextSets,
      };
    });
  };

  const handleRemoveSet = (sIdx: number) => {
    updateActiveItem((it) => {
      const currSets = normalizePlannedSets(it);
      if (currSets.length <= 1) return it;
      const nextSets = currSets.filter((_, i) => i !== sIdx);
      return {
        ...it,
        sets: nextSets.length,
        plannedSets: nextSets,
      };
    });
  };

  const handleRemoveExercise = () => {
    const nextExercises = draft.exercises.filter((_, i) => i !== safeIdx);
    onChangeDraft({ ...draft, exercises: nextExercises });
    onSelectIdx(Math.max(0, safeIdx - 1));
  };

  const handleReorderExercise = (fromIdx: number, toIdx: number) => {
    const nextExercises = reorderArrayItem(draft.exercises, fromIdx, toIdx);
    if (nextExercises === draft.exercises) return;
    onChangeDraft({ ...draft, exercises: nextExercises });
    if (safeIdx === fromIdx) {
      onSelectIdx(toIdx);
    } else if (fromIdx < safeIdx && toIdx >= safeIdx) {
      onSelectIdx(safeIdx - 1);
    } else if (fromIdx > safeIdx && toIdx <= safeIdx) {
      onSelectIdx(safeIdx + 1);
    }
  };

  const handleSaveClick = () => {
    if (!draft.name.trim()) {
      onToast('Escribe un nombre para tu rutina.');
      return;
    }
    if (draft.exercises.length === 0) {
      onToast('Añade al menos un ejercicio.');
      return;
    }
    const normalizedExercises = draft.exercises.map((it) => {
      const setsArr = normalizePlannedSets(it);
      const firstReps = setsArr.find((r) => r.reps !== '')?.reps;
      return {
        ...it,
        sets: setsArr.length,
        targetReps:
          firstReps !== undefined && firstReps !== ''
            ? String(firstReps)
            : it.targetReps || '',
        plannedSets: setsArr,
      };
    });
    const cleanDays = normalizeAssignedDays(draft.assignedDays);
    onSave({
      ...draft,
      name: draft.name.trim(),
      assignedDays: cleanDays.length > 0 ? cleanDays : undefined,
      exercises: normalizedExercises,
    });
  };

  const overlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Editor de rutina"
      className="fixed inset-0 z-[75] bg-[#030406] text-[#F1F5F9] flex flex-col overflow-hidden"
    >
      {/* Top Header Bar (Symmetry-inspired clean navigation in AnimeFit colors) */}
      <header className="h-14 px-3 sm:px-5 border-b border-[#1B1E26] bg-[#07080B] flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar editor de rutina"
          className="min-h-[40px] min-w-[40px] rounded-xl bg-[#0A0B0F] border border-[#1B1E26] text-[#8A92A2] hover:text-[#F1F5F9] flex items-center justify-center shrink-0"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-sm sm:text-base font-black text-[#F1F5F9] truncate">
          {draft.name.trim() || 'Crear rutina'}
        </h2>

        <button
          type="button"
          onClick={handleSaveClick}
          aria-label="Guardar rutina"
          className="af-crimson-btn min-h-[40px] min-w-[40px] px-3 rounded-xl text-[#F1F5F9] font-black flex items-center justify-center gap-1 shrink-0"
        >
          <Check className="w-5 h-5 stroke-[2.5]" />
        </button>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 pb-[max(2rem,env(safe-area-inset-bottom))] max-w-2xl w-full mx-auto flex flex-col gap-5">
        {/* Routine Name Input + Optional Folder Picker */}
        <div className="flex flex-col gap-2.5">
          <input
            value={draft.name}
            onChange={(e) => onChangeDraft({ ...draft, name: e.target.value })}
            placeholder="Nombre de tu rutina (ej: Día de Empuje)"
            className="w-full min-h-[46px] bg-[#0A0B0F] border border-[#1B1E26] rounded-xl px-4 text-sm font-bold text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:border-[#E62129]"
          />
          {(user.routineFolders || []).length > 0 && (
            <select
              aria-label="Carpeta de la rutina"
              value={draft.folderId || ''}
              onChange={(e) => {
                const nextFolderId = e.target.value || undefined;
                onChangeDraft({ ...draft, folderId: nextFolderId });
              }}
              className="w-full min-h-[42px] bg-[#0A0B0F] border border-[#1B1E26] rounded-xl px-3.5 text-xs font-bold text-[#F1F5F9] focus:outline-none focus:border-[#E62129]"
            >
              <option value="">📁 Sin carpeta (Lista principal)</option>
              {(user.routineFolders || []).map((f) => (
                <option key={f.id} value={f.id}>
                  📁 Carpeta: {f.name}
                </option>
              ))}
            </select>
          )}

          {/* Selector compacto de días de la semana */}
          <div className="rounded-xl bg-[#0A0B0F] border border-[#1B1E26] p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-[#CBD5E1] inline-flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 text-[#FACC15]" />
                <span>Días asignados</span>
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[10.5px] font-bold text-[#94A3B8]">
                  {formatAssignedDaysLabel(draft.assignedDays) || 'Sin día asignado'}
                </span>
                {normalizeAssignedDays(draft.assignedDays).length > 0 && (
                  <button
                    type="button"
                    onClick={() => onChangeDraft({ ...draft, assignedDays: undefined })}
                    className="text-[10px] font-bold text-[#FCA5A5] hover:text-[#FECACA]"
                  >
                    Limpiar
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {WEEKDAY_OPTIONS.map((opt) => {
                const active = normalizeAssignedDays(draft.assignedDays).includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      const nextDays = toggleDayInAssignedDays(draft.assignedDays, opt.id);
                      onChangeDraft({
                        ...draft,
                        assignedDays: nextDays.length > 0 ? nextDays : undefined,
                      });
                    }}
                    className={`min-h-[34px] rounded-lg border text-[10.5px] font-black transition-colors ${
                      active
                        ? 'bg-[#E62129] border-[#E62129] text-[#FFFFFF]'
                        : 'bg-[#07080B] border-[#1B1E26] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#334155]'
                    }`}
                  >
                    {opt.short}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Horizontal Exercise Bubbles Strip (Long-press to reorder) + Add (+) Circle */}
        <DraggableExerciseStrip
          items={draft.exercises}
          user={user}
          selectedIdx={safeIdx}
          onSelectIdx={onSelectIdx}
          onReorder={handleReorderExercise}
          onAddClick={onOpenAddExercise}
          addLabel="Añadir"
          onOpenReorderModal={() => setReorderOpen(true)}
        />

        {draft.exercises.length > 0 && (() => {
          const muscleCounts = new Map<string, number>();
          let totalPlannedSets = 0;
          draft.exercises.forEach((it) => {
            const exDef = getExerciseById(it.exId, user);
            const m = exDef?.muscle || 'Otros';
            const cnt = normalizePlannedSets(it).length;
            totalPlannedSets += cnt;
            muscleCounts.set(m, (muscleCounts.get(m) || 0) + cnt);
          });
          const entries = Array.from(muscleCounts.entries());
          return (
            <div className="rounded-xl bg-[#0A0B0F] border border-[#1B1E26] px-3 py-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
              <span className="font-black text-[#FCA5A5] uppercase tracking-wider">
                Series ({totalPlannedSets}):
              </span>
              {entries.map(([muscle, cnt]) => (
                <span
                  key={muscle}
                  className="text-[#CBD5E1] font-semibold tabular-nums"
                >
                  {muscle}{' '}
                  <strong className="text-[#F1F5F9] font-black">{cnt}</strong>
                </span>
              ))}
            </div>
          );
        })()}

        {/* Active Exercise Detail & Per-Set Table (No center anatomical image!) */}
        {!activeItem || !activeEx ? (
          <div className="rounded-2xl border border-dashed border-[#1B1E26] bg-[#0A0B0F]/60 p-8 text-center flex flex-col items-center gap-3">
            <Dumbbell className="w-9 h-9 text-[#E62129]" />
            <div className="text-base font-extrabold text-[#F1F5F9]">
              Arma tu rutina sin límites
            </div>
            <p className="text-xs text-[#8A92A2] max-w-sm">
              Toca el botón <strong className="text-[#FCA5A5]">+ Añadir</strong> de arriba para elegir tus ejercicios (incluye máquina Smith, pesas libres, calistenia y más). Tú eliges el peso y repeticiones de cada serie.
            </p>
            <button
              type="button"
              onClick={onOpenAddExercise}
              className="af-crimson-btn mt-1 min-h-[44px] px-5 rounded-xl text-[#F1F5F9] text-xs font-black"
            >
              + Añadir Primer Ejercicio
            </button>
          </div>
        ) : (
          <section className="rounded-2xl bg-[#0A0B0F] border border-[#1B1E26] p-4 sm:p-5 flex flex-col gap-4">
            {/* Active Exercise Title & Metadata */}
            <div>
              <h3 className="text-lg font-black text-[#F1F5F9] leading-snug">
                {activeEx.name}
              </h3>
              <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[#8A92A2]">
                <span className="text-[#FCA5A5] font-bold">
                  {activeEx.muscle}
                </span>
                <span>·</span>
                <span>{activeEx.type}</span>
                <span>·</span>
                <span className="text-[#FACC15] font-semibold">
                  {activeEx.subTag}
                </span>
                {prevHist && prevHist.bestWeight > 0 && (
                  <span className="text-[#22C55E] font-bold">
                    · Última vez: {prevHist.bestWeight}
                    {activeEx.isCardio ? ' min' : ' kg'}
                  </span>
                )}
              </div>
            </div>

            {/* Action Buttons Row */}
            <div className="flex flex-wrap items-center gap-2">
              {onOpenTutorial && (
                <button
                  type="button"
                  onClick={() => onOpenTutorial(activeEx.id)}
                  aria-label={`Ver animación de cómo se hace ${activeEx.name}`}
                  className="min-h-[38px] px-3.5 rounded-xl bg-[#E62129]/12 border border-[#E62129]/45 hover:border-[#E62129] text-xs font-extrabold text-[#FCA5A5] inline-flex items-center gap-1.5"
                >
                  <PlayCircle className="w-4 h-4" />
                  Cómo se hace
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenReplaceExercise(safeIdx)}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#101218] border border-[#1B1E26] hover:border-[#E62129] text-xs font-bold text-[#F1F5F9] inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#FCA5A5]" />
                Reemplazar
              </button>
              <button
                type="button"
                onClick={() => setNotesOpen((v) => !v)}
                className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 ${
                  notesOpen || activeItem.notes
                    ? 'bg-[#E62129]/15 border-[#E62129]/55 text-[#FCA5A5]'
                    : 'bg-[#101218] border-[#1B1E26] text-[#F1F5F9]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Notas
              </button>
              <button
                type="button"
                onClick={handleRemoveExercise}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#EF4444]/12 border border-[#EF4444]/35 text-xs font-bold text-[#FCA5A5] inline-flex items-center gap-1.5 ml-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Quitar
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#8A92A2]">
                Agrupación:
              </span>
              {[
                { val: '', label: 'Normal' },
                { val: 'Sup. A', label: '🔗 Sup. A' },
                { val: 'Sup. B', label: '🔗 Sup. B' },
                { val: 'Circuito', label: '🔁 Circuito' },
              ].map((opt) => {
                const isSel = (activeItem.supersetGroup || '') === opt.val;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() =>
                      updateActiveItem((it) => ({
                        ...it,
                        supersetGroup: opt.val || undefined,
                      }))
                    }
                    className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-bold transition-colors ${
                      isSel
                        ? 'bg-[#E62129]/15 border-[#E62129]/60 text-[#FCA5A5]'
                        : 'bg-[#07080B] border-[#1B1E26] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {(notesOpen || activeItem.notes || machineSetups[activeEx.id]) && (
              <div className="flex flex-col gap-1.5">
                <input
                  value={activeItem.notes || ''}
                  onChange={(e) =>
                    updateActiveItem((it) => ({ ...it, notes: e.target.value }))
                  }
                  placeholder="Nota opcional (ej: pausa 1s abajo, tempo 3-1-1...)"
                  className="w-full min-h-[40px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3 text-xs text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:border-[#E62129]"
                />
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                    Ajuste de máquina fijo
                  </label>
                  <input
                    value={machineSetups[activeEx.id] || ''}
                    maxLength={90}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMachineSetups((prev) => ({ ...prev, [activeEx.id]: val }));
                    }}
                    onBlur={(e) => {
                      const updated = saveMachineSetupForExercise(
                        user.username,
                        activeEx.id,
                        e.target.value
                      );
                      setMachineSetups(updated);
                      onMachineSetupChanged?.(updated);
                    }}
                    placeholder="Ej: Asiento 4 · Polea 12 · Agarre neutro"
                    className="w-full min-h-[38px] bg-[#07080B] border border-sky-400/35 rounded-xl px-3 text-xs text-[#E0F2FE] placeholder:text-[#64748B] focus:outline-none focus:border-sky-400"
                  />
                </div>
                {user.exerciseNotes?.[activeEx.id] &&
                  user.exerciseNotes[activeEx.id] !== (activeItem.notes || '') && (
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveItem((it) => ({
                          ...it,
                          notes: user.exerciseNotes?.[activeEx.id] || '',
                        }))
                      }
                      className="self-start text-[11px] font-bold text-[#FACC15] hover:underline text-left"
                    >
                      Usar nota guardada del ejercicio: &ldquo;
                      {user.exerciseNotes[activeEx.id]}&rdquo;
                    </button>
                  )}
              </div>
            )}

            {/* Per-Set Table (SERIE | PREVIA | KG | REPES | -) with NO prefilled default numbers */}
            <div>
              <div className="grid grid-cols-[40px_1fr_84px_84px_38px] gap-2 items-center text-[11px] font-extrabold uppercase tracking-wider text-[#8A92A2] text-center pb-2">
                <div>Serie</div>
                <div>Previa</div>
                <div>
                  {activeEx.isCardio
                    ? 'Min'
                    : activeEx.isBodyweight
                    ? 'Lastre'
                    : 'Kg'}
                </div>
                <div>{activeEx.isCardio ? 'Km/Nv' : 'Repes'}</div>
                <div />
              </div>

              <div className="flex flex-col gap-2">
                {plannedSets.map((row, sIdx) => {
                  const prevSet =
                    prevHist?.sets[sIdx] ||
                    (prevHist && prevHist.sets.length > 0
                      ? prevHist.sets[prevHist.sets.length - 1]
                      : null);
                  const prevText = prevSet
                    ? `${prevSet.weight === '' ? 0 : prevSet.weight} × ${
                        prevSet.reps === '' ? 0 : prevSet.reps
                      }`
                    : '—';

                  return (
                    <div
                      key={sIdx}
                      className="grid grid-cols-[40px_1fr_84px_84px_38px] gap-2 items-center"
                    >
                      <div className="text-center text-sm font-black text-[#FCA5A5] tabular-nums">
                        {sIdx + 1}
                      </div>
                      <div className="text-center text-xs font-semibold text-[#8A92A2] truncate tabular-nums">
                        {prevText}
                      </div>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        placeholder="—"
                        value={row.weight === '' ? '' : row.weight}
                        onChange={(e) =>
                          handleSetChange(sIdx, 'weight', e.target.value)
                        }
                        className="min-h-[42px] w-full bg-[#07080B] border border-[#1B1E26] rounded-xl px-2 text-center text-sm font-bold text-[#F1F5F9] placeholder:text-[#475569] tabular-nums focus:outline-none focus:border-[#FACC15]"
                      />
                      <input
                        type="number"
                        step="1"
                        min="0"
                        placeholder="—"
                        value={row.reps === '' ? '' : row.reps}
                        onChange={(e) =>
                          handleSetChange(sIdx, 'reps', e.target.value)
                        }
                        className="min-h-[42px] w-full bg-[#07080B] border border-[#1B1E26] rounded-xl px-2 text-center text-sm font-bold text-[#F1F5F9] placeholder:text-[#475569] tabular-nums focus:outline-none focus:border-[#E62129]"
                      />
                      <button
                        type="button"
                        disabled={plannedSets.length <= 1}
                        aria-label={`Eliminar serie ${sIdx + 1}`}
                        onClick={() => handleRemoveSet(sIdx)}
                        className="w-9 h-9 rounded-full bg-[#EF4444]/85 text-white flex items-center justify-center disabled:opacity-25 disabled:cursor-not-allowed mx-auto"
                      >
                        <Minus className="w-4 h-4 stroke-[3]" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleAddSet}
                className="mt-3.5 min-h-[44px] w-full rounded-xl bg-[#101218] border border-[#1B1E26] hover:border-[#E62129] text-xs font-extrabold text-[#F1F5F9] inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4 text-[#FCA5A5]" />
                Añadir serie
              </button>
            </div>
          </section>
        )}

        {/* Community Publish Option */}
        <label className="flex items-center gap-2.5 text-xs sm:text-sm text-[#8A92A2] cursor-pointer px-1">
          <input
            type="checkbox"
            checked={draft.published}
            onChange={(e) =>
              onChangeDraft({ ...draft, published: e.target.checked })
            }
            className="w-4 h-4 accent-[#E62129]"
          />
          Publicar en la Comunidad para que otros guerreros puedan copiarla
        </label>
      </div>

      <ReorderExercisesModal
        open={reorderOpen}
        title="Reordenar rutina"
        items={draft.exercises.map((it) => ({
          exId: it.exId,
          detail: `${normalizePlannedSets(it).length} series${
            it.targetReps ? ` · ${it.targetReps} reps` : ''
          }`,
        }))}
        user={user}
        onReorder={handleReorderExercise}
        onClose={() => setReorderOpen(false)}
      />
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(overlay, document.body);
  }
  return overlay;
}
