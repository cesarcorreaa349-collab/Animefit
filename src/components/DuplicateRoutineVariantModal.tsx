import { useEffect, useState } from 'react';
import { Copy } from 'lucide-react';
import type { Routine } from '../types/animefit';
import { Modal } from './Modal';
import { triggerHapticTap } from '../utils/haptics';

interface DuplicateRoutineVariantModalProps {
  routine: Routine | null;
  author: string;
  onDuplicate: (newRoutine: Routine) => void;
  onClose: () => void;
}

const VARIANT_PRESETS = [
  { id: 'fuerza', label: 'Fuerza', suffix: 'Fuerza', reps: '4-6', hint: 'Cargas más altas, menos reps' },
  { id: 'hipertrofia', label: 'Hipertrofia', suffix: 'Hipertrofia', reps: '8-12', hint: 'Rango clásico equilibrado' },
  { id: 'bombeo', label: 'Bombeo', suffix: 'Bombeo', reps: '12-15', hint: 'Cargas moderadas, más reps' },
];

export function DuplicateRoutineVariantModal({
  routine,
  author,
  onDuplicate,
  onClose,
}: DuplicateRoutineVariantModalProps) {
  const [selectedPreset, setSelectedPreset] = useState<string>('fuerza');
  const [nameInput, setNameInput] = useState<string>('');
  const [repsInput, setRepsInput] = useState<string>('4-6');

  useEffect(() => {
    if (!routine) return;
    setSelectedPreset('fuerza');
    setNameInput(`${routine.name} (Fuerza)`);
    setRepsInput('4-6');
  }, [routine]);

  const applyPreset = (presetId: string) => {
    const preset = VARIANT_PRESETS.find((p) => p.id === presetId);
    if (!preset || !routine) return;
    triggerHapticTap();
    setSelectedPreset(preset.id);
    setNameInput(`${routine.name} (${preset.suffix})`);
    setRepsInput(preset.reps);
  };

  const handleConfirm = () => {
    if (!routine) return;
    const cleanName = nameInput.trim();
    const cleanReps = repsInput.trim() || '8-12';
    if (!cleanName) return;
    triggerHapticTap();
    const newRoutine: Routine = {
      ...routine,
      id: `r_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      published: false,
      likes: 0,
      author,
      exercises: routine.exercises.map((ex) => ({
        ...ex,
        targetReps: cleanReps,
        plannedSets: ex.plannedSets ? ex.plannedSets.map((s) => ({ ...s })) : undefined,
      })),
    };
    onDuplicate(newRoutine);
    onClose();
  };

  return (
    <Modal
      open={routine !== null}
      title="Duplicar rutina en variante"
      onClose={onClose}
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col gap-3">
        <p className="text-xs af-muted-text leading-snug">
          Crea una copia independiente sin modificar{' '}
          <strong className="af-primary-text">{routine?.name}</strong>.
        </p>

        <div className="grid grid-cols-3 gap-1.5">
          {VARIANT_PRESETS.map((preset) => {
            const active = selectedPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`min-h-[52px] rounded-xl px-2 py-1.5 flex flex-col items-center justify-center gap-0.5 text-center transition-colors border ${
                  active ? 'af-active-seg' : 'af-subsurface border-transparent af-muted-text'
                }`}
              >
                <span className="text-[11px] font-extrabold leading-tight">
                  {preset.label}
                </span>
                <span className="text-[10px] tabular-nums opacity-80">
                  {preset.reps} reps
                </span>
              </button>
            );
          })}
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-bold af-muted-text">Nombre de la variante</span>
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Ej: Torso A (Fuerza)"
            className="min-h-[42px] rounded-xl af-input-surface px-3 text-sm font-bold focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-bold af-muted-text">
            Rango objetivo de repeticiones
          </span>
          <input
            type="text"
            value={repsInput}
            onChange={(e) => {
              setSelectedPreset('custom');
              setRepsInput(e.target.value);
            }}
            placeholder="Ej: 4-6, 8-12, 12-15"
            className="min-h-[42px] rounded-xl af-input-surface px-3 text-sm font-bold tabular-nums focus:outline-none"
          />
        </label>

        <button
          type="button"
          disabled={!nameInput.trim()}
          onClick={handleConfirm}
          className="af-crimson-btn min-h-[44px] w-full rounded-xl text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
        >
          <Copy className="w-4 h-4" />
          Crear variante
        </button>
      </div>
    </Modal>
  );
}
