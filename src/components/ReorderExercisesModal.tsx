import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, GripVertical } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import { getExerciseById } from '../utils/animefit';
import { Modal } from './Modal';
import { triggerHapticTap } from '../utils/haptics';

interface ReorderExercisesModalProps {
  open: boolean;
  title?: string;
  items: Array<{ exId: string; exName?: string; detail?: string }>;
  user: UserProfile;
  onReorder: (fromIdx: number, toIdx: number) => void;
  onClose: () => void;
}

export function ReorderExercisesModal({
  open,
  title = 'Reordenar ejercicios',
  items,
  user,
  onReorder,
  onClose,
}: ReorderExercisesModalProps) {
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState<number>(0);

  const onReorderRef = useRef(onReorder);
  onReorderRef.current = onReorder;

  const dragRef = useRef<{
    pointerId: number | null;
    activeIdx: number | null;
    originY: number;
  }>({ pointerId: null, activeIdx: null, originY: 0 });

  useEffect(() => {
    if (draggingIdx === null) return;
    const preventTouch = (e: TouchEvent) => {
      if (dragRef.current.pointerId !== null) e.preventDefault();
    };
    window.addEventListener('touchmove', preventTouch, { passive: false });
    return () => window.removeEventListener('touchmove', preventTouch);
  }, [draggingIdx]);

  useEffect(() => {
    const handleMove = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (d.pointerId === null || ev.pointerId !== d.pointerId || d.activeIdx === null) {
        return;
      }
      const curIdx = d.activeIdx;
      const curEl = rowRefs.current[curIdx];
      const nextEl = rowRefs.current[curIdx + 1];
      const prevEl = rowRefs.current[curIdx - 1];

      if (curEl && nextEl) {
        const curRect = curEl.getBoundingClientRect();
        const nextRect = nextEl.getBoundingClientRect();
        if (ev.clientY > nextRect.top + nextRect.height * 0.45) {
          const delta = nextRect.top + nextRect.height / 2 - (curRect.top + curRect.height / 2);
          onReorderRef.current(curIdx, curIdx + 1);
          triggerHapticTap();
          d.activeIdx = curIdx + 1;
          d.originY += delta || 56;
          setDraggingIdx(curIdx + 1);
          setDragOffsetY(ev.clientY - d.originY);
          return;
        }
      }

      if (curEl && prevEl) {
        const curRect = curEl.getBoundingClientRect();
        const prevRect = prevEl.getBoundingClientRect();
        if (ev.clientY < prevRect.top + prevRect.height * 0.55) {
          const delta = prevRect.top + prevRect.height / 2 - (curRect.top + curRect.height / 2);
          onReorderRef.current(curIdx, curIdx - 1);
          triggerHapticTap();
          d.activeIdx = curIdx - 1;
          d.originY += delta || -56;
          setDraggingIdx(curIdx - 1);
          setDragOffsetY(ev.clientY - d.originY);
          return;
        }
      }

      setDragOffsetY(ev.clientY - d.originY);
    };

    const handleUp = (ev: PointerEvent) => {
      if (dragRef.current.pointerId === null || ev.pointerId !== dragRef.current.pointerId) {
        return;
      }
      dragRef.current.pointerId = null;
      dragRef.current.activeIdx = null;
      setDraggingIdx(null);
      setDragOffsetY(0);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, []);

  const startDrag = (ev: React.PointerEvent<HTMLButtonElement>, idx: number) => {
    if (!ev.isPrimary) return;
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    ev.preventDefault();
    triggerHapticTap();
    dragRef.current = {
      pointerId: ev.pointerId,
      activeIdx: idx,
      originY: ev.clientY,
    };
    setDraggingIdx(idx);
    setDragOffsetY(0);
  };

  return (
    <Modal open={open} title={title} onClose={onClose} maxWidthClass="max-w-md">
      <div className="flex flex-col gap-3">
        <p className="text-xs af-muted-text leading-snug">
          Arrastra desde el icono lateral o usa las flechas para cambiar el orden al instante.
        </p>

        <div className="flex flex-col gap-1.5 max-h-[55dvh] overflow-y-auto pr-0.5">
          {items.map((item, idx) => {
            const ex = getExerciseById(item.exId, user);
            const name = item.exName || ex?.name || 'Ejercicio';
            const muscle = ex?.muscle || '';
            const isDragging = draggingIdx === idx;

            return (
              <div
                key={`${item.exId}_${idx}`}
                ref={(el) => {
                  rowRefs.current[idx] = el;
                }}
                style={
                  isDragging
                    ? { transform: `translate3d(0, ${dragOffsetY}px, 0) scale(1.02)` }
                    : undefined
                }
                className={`rounded-xl px-2 py-2 flex items-center gap-2 select-none ${
                  isDragging
                    ? 'af-card ring-2 ring-amber-400/70 z-30 shadow-xl relative'
                    : 'af-subsurface relative'
                }`}
              >
                <button
                  type="button"
                  aria-label={`Arrastrar ${name}`}
                  onPointerDown={(e) => startDrag(e, idx)}
                  style={{ touchAction: 'none' }}
                  className="min-h-[38px] min-w-[34px] rounded-lg flex items-center justify-center af-muted-text hover:af-primary-text cursor-grab active:cursor-grabbing shrink-0"
                >
                  <GripVertical className="w-4 h-4" />
                </button>

                <span className="text-xs font-black text-amber-400 tabular-nums w-5 text-center shrink-0">
                  {idx + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold af-primary-text truncate">
                    {name}
                  </div>
                  {(muscle || item.detail) && (
                    <div className="text-[10.5px] af-muted-text truncate">
                      {[muscle, item.detail].filter(Boolean).join(' · ')}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    aria-label={`Subir ${name}`}
                    onClick={() => {
                      triggerHapticTap();
                      onReorder(idx, idx - 1);
                    }}
                    className="min-h-[34px] min-w-[32px] rounded-lg af-control-surface flex items-center justify-center disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    aria-label={`Bajar ${name}`}
                    onClick={() => {
                      triggerHapticTap();
                      onReorder(idx, idx + 1);
                    }}
                    className="min-h-[34px] min-w-[32px] rounded-lg af-control-surface flex items-center justify-center disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="af-crimson-btn min-h-[42px] w-full rounded-xl text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
        >
          <Check className="w-4 h-4" />
          Listo
        </button>
      </div>
    </Modal>
  );
}
