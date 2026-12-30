import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import { getAllExercisesForUser } from '../utils/animefit';
import { triggerHapticTap } from '../utils/haptics';
import { Modal } from './Modal';

interface ExerciseNotesModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  onSaveNote: (exId: string, note: string) => void;
  initialExerciseId?: string | null;
}

export function ExerciseNotesModal({
  open,
  onClose,
  user,
  onSaveNote,
  initialExerciseId = null,
}: ExerciseNotesModalProps) {
  const [query, setQuery] = useState('');
  const [editingExId, setEditingExId] = useState<string | null>(initialExerciseId);
  const [draft, setDraft] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);

  const allExercises = useMemo(() => getAllExercisesForUser(user), [user]);
  const noteMap = user.exerciseNotes || {};

  const savedEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: Array<{ exId: string; name: string; muscle: string; note: string }> = [];
    for (const [exId, raw] of Object.entries(noteMap)) {
      const note = (raw || '').trim();
      if (!note) continue;
      const ex = allExercises.find((e) => e.id === exId);
      const name = ex?.name || exId;
      const muscle = ex?.muscle || 'General';
      if (
        !q ||
        name.toLowerCase().includes(q) ||
        note.toLowerCase().includes(q) ||
        muscle.toLowerCase().includes(q)
      ) {
        list.push({ exId, name, muscle, note });
      }
    }
    return list.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [noteMap, allExercises, query]);

  const pickerMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allExercises
      .filter((ex) => {
        if (!q) return true;
        return (
          ex.name.toLowerCase().includes(q) ||
          ex.muscle.toLowerCase().includes(q)
        );
      })
      .slice(0, 20);
  }, [allExercises, query]);

  const startEdit = (exId: string) => {
    triggerHapticTap();
    setEditingExId(exId);
    setDraft(noteMap[exId] || '');
    setPickerOpen(false);
  };

  const commitSave = () => {
    if (!editingExId) return;
    triggerHapticTap();
    onSaveNote(editingExId, draft.trim());
    setEditingExId(null);
    setDraft('');
  };

  const editingExercise = editingExId
    ? allExercises.find((e) => e.id === editingExId)
    : null;

  return (
    <Modal open={open} title="Notas por ejercicio" onClose={onClose}>
      <div className="flex flex-col gap-3">
        {/* Search & Add */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar ejercicio, músculo o nota..."
              aria-label="Buscar notas de ejercicios"
              className="w-full min-h-[42px] pl-9 pr-8 rounded-xl bg-[#07090F] border border-white/10 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:border-[#E62129]/60 af-input-surface"
            />
            {query && (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#F1F5F9]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHapticTap();
              setPickerOpen((v) => !v);
              setEditingExId(null);
            }}
            className="min-h-[42px] px-3 rounded-xl bg-[#141925] border border-white/10 text-xs font-semibold text-[#F1F5F9] inline-flex items-center gap-1 whitespace-nowrap shrink-0 af-control-surface"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva</span>
          </button>
        </div>

        {/* Inline Editor */}
        {editingExId && (
          <div className="rounded-xl bg-[#10141E] border border-white/10 p-3 space-y-2.5 af-subsurface">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#F8FAFC] truncate af-primary-text">
                  {editingExercise?.name || editingExId}
                </div>
                <div className="text-[11px] text-[#94A3B8] af-muted-text">
                  Agarre, altura de banco o sensaciones clave
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingExId(null)}
                className="text-xs font-semibold text-[#94A3B8] hover:text-white shrink-0"
              >
                Cancelar
              </button>
            </div>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
              maxLength={280}
              placeholder="Ej: Banco en punto 4, agarre medio, escápulas fijas..."
              className="w-full rounded-xl bg-[#07090F] border border-white/10 p-2.5 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:border-[#E62129]/60 af-input-surface resize-none"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#64748B] tabular-nums">
                {draft.length} / 280
              </span>
              <button
                type="button"
                onClick={commitSave}
                className="min-h-[38px] px-4 rounded-xl af-crimson-btn text-xs font-semibold text-white"
              >
                Guardar nota
              </button>
            </div>
          </div>
        )}

        {/* Exercise Picker to add a new note */}
        {pickerOpen && (
          <div className="max-h-60 overflow-y-auto divide-y divide-white/[0.06] border border-white/10 rounded-xl bg-[#0B0E16] af-subsurface">
            {pickerMatches.length === 0 ? (
              <div className="p-4 text-center text-xs text-[#94A3B8] af-muted-text">
                No se encontraron ejercicios con ese filtro.
              </div>
            ) : (
              pickerMatches.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => startEdit(ex.id)}
                  className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.04] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#F1F5F9] truncate af-primary-text">
                      {ex.name}
                    </div>
                    <div className="text-[11px] text-[#94A3B8] af-muted-text">
                      {ex.muscle}
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-[#94A3B8] shrink-0">
                    {noteMap[ex.id]?.trim() ? 'Editar' : 'Añadir'}
                  </span>
                </button>
              ))
            )}
          </div>
        )}

        {/* Saved Notes List */}
        <div className="flex flex-col divide-y divide-white/[0.06] max-h-72 overflow-y-auto">
          {savedEntries.length === 0 ? (
            <div className="py-8 text-center space-y-1">
              <div className="text-sm font-semibold text-[#CBD5E1] af-primary-text">
                {query ? 'Sin coincidencias' : 'Aún no tienes notas guardadas'}
              </div>
              <p className="text-xs text-[#94A3B8] af-muted-text">
                Toca «Nueva» para guardar ajustes de banco, agarre o recordatorios técnicos.
              </p>
            </div>
          ) : (
            savedEntries.map((item) => (
              <div
                key={item.exId}
                className="py-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-[#F8FAFC] truncate af-primary-text">
                      {item.name}
                    </span>
                    <span className="text-[#94A3B8] shrink-0 af-muted-text">
                      · {item.muscle}
                    </span>
                  </div>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed whitespace-pre-wrap af-muted-text">
                    {item.note}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Editar nota de ${item.name}`}
                    onClick={() => startEdit(item.exId)}
                    className="min-h-[34px] min-w-[34px] rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] inline-flex items-center justify-center transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Eliminar nota de ${item.name}`}
                    onClick={() => {
                      triggerHapticTap();
                      onSaveNote(item.exId, '');
                    }}
                    className="min-h-[34px] min-w-[34px] rounded-lg text-[#94A3B8] hover:text-[#F87171] inline-flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
