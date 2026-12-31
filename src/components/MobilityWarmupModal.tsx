import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import type { ExerciseMuscle } from '../types/animefit';
import { Modal } from './Modal';
import { triggerHapticRestDone, triggerHapticTap } from '../utils/haptics';

interface MobilityDrill {
  id: string;
  title: string;
  cue: string;
  durationSec: number;
  tag: string;
}

const GENERAL_DRILLS: MobilityDrill[] = [
  {
    id: 'cat_cow',
    title: 'Gato–Camello espinal',
    cue: 'Alterna flexión y extensión suave al ritmo de tu respiración.',
    durationSec: 40,
    tag: 'Columna',
  },
  {
    id: 'world_greatest',
    title: 'Rotación torácica en zancada',
    cue: 'Mano contraria firme en el suelo, abre el pecho hacia arriba 20s por lado.',
    durationSec: 50,
    tag: 'Movilidad',
  },
];

const MUSCLE_DRILLS: Record<ExerciseMuscle, MobilityDrill[]> = {
  Pecho: [
    {
      id: 'chest_band',
      title: 'Aperturas escapulares y brazos',
      cue: 'Círculos amplios hacia atrás y apertura de pecho sin arquear la lumbar.',
      durationSec: 40,
      tag: 'Pecho',
    },
    {
      id: 'chest_pushup_plus',
      title: 'Escápula en plancha (Push-up plus)',
      cue: 'Empuja el suelo separando omóplatos para activar el serrato.',
      durationSec: 35,
      tag: 'Activación',
    },
  ],
  Hombros: [
    {
      id: 'shoulder_circles',
      title: 'Círculos controlados de hombro',
      cue: 'Primero lentos y cortos, luego más amplios en ambos sentidos.',
      durationSec: 40,
      tag: 'Hombros',
    },
    {
      id: 'shoulder_ext_rot',
      title: 'Rotación externa de manguito',
      cue: 'Codos pegados a las costillas, gira antebrazos hacia afuera con control.',
      durationSec: 40,
      tag: 'Manguito',
    },
  ],
  Espalda: [
    {
      id: 'back_scap_retract',
      title: 'Retracciones escapulares',
      cue: 'Junta y baja los omóplatos manteniendo 2 segundos en cada repetición.',
      durationSec: 40,
      tag: 'Espalda',
    },
    {
      id: 'back_lat_reach',
      title: 'Estiramiento dinámico de dorsal',
      cue: 'Inclina el torso y alarga el brazo contrario por encima de la cabeza.',
      durationSec: 40,
      tag: 'Dorsal',
    },
  ],
  Piernas: [
    {
      id: 'leg_hip_opener',
      title: 'Sentadilla profunda + apertura de cadera',
      cue: 'Baja cómodo, empuja rodillas hacia afuera con los codos y mantén el pecho alto.',
      durationSec: 50,
      tag: 'Cadera',
    },
    {
      id: 'leg_ankle_rock',
      title: 'Balanceo de tobillo',
      cue: 'Adelanta la rodilla sobre la punta del pie sin despegar el talón (20s c/u).',
      durationSec: 40,
      tag: 'Tobillo',
    },
  ],
  Glúteos: [
    {
      id: 'glute_bridge',
      title: 'Puente de glúteo con pausa',
      cue: 'Aprieta arriba 2 segundos sin hiperextender la espalda baja.',
      durationSec: 45,
      tag: 'Glúteos',
    },
    {
      id: 'glute_90_90',
      title: 'Transición de cadera 90/90',
      cue: 'Sentado en el suelo, rota ambas rodillas lado a lado con calma.',
      durationSec: 45,
      tag: 'Cadera',
    },
  ],
  Bíceps: [
    {
      id: 'bicep_wrist',
      title: 'Movilidad de muñecas y antebrazos',
      cue: 'Círculos suaves y extensión ligera de palma para preparar el agarre.',
      durationSec: 35,
      tag: 'Agarre',
    },
  ],
  Tríceps: [
    {
      id: 'tricep_elbow',
      title: 'Extensión suave de codo por encima',
      cue: 'Flexiona y extiende ambos brazos arriba para lubricar el codo.',
      durationSec: 35,
      tag: 'Codo',
    },
  ],
  Abdomen: [
    {
      id: 'core_deadbug',
      title: 'Dead bug controlado',
      cue: 'Mantén la zona lumbar pegada al suelo alternando brazo y pierna opuestos.',
      durationSec: 45,
      tag: 'Core',
    },
  ],
  Cardio: [
    {
      id: 'cardio_march',
      title: 'Elevación de rodillas en el sitio',
      cue: 'Ritmo constante para subir pulsaciones de forma progresiva.',
      durationSec: 45,
      tag: 'Pulso',
    },
  ],
};

function buildGuidedMobilitySequence(muscles: ExerciseMuscle[]): MobilityDrill[] {
  const uniqueMuscles = Array.from(new Set(muscles)).filter(Boolean);
  const picked: MobilityDrill[] = [];
  const usedIds = new Set<string>();

  const pushUnique = (d: MobilityDrill) => {
    if (picked.length >= 5 || usedIds.has(d.id)) return;
    usedIds.add(d.id);
    picked.push(d);
  };

  // Pick 1 primary drill per muscle present in the routine
  for (const m of uniqueMuscles) {
    const list = MUSCLE_DRILLS[m];
    if (list && list[0]) pushUnique(list[0]);
  }

  // Fill with secondary targeted drills if few muscles
  for (const m of uniqueMuscles) {
    const list = MUSCLE_DRILLS[m];
    if (list && list[1]) pushUnique(list[1]);
  }

  // Always add general spine/mobility drills up to 5 items (at least 4 total)
  for (const g of GENERAL_DRILLS) {
    pushUnique(g);
  }

  // If still fewer than 4 (e.g. empty free workout), add balanced lower + upper drills
  if (picked.length < 4) {
    pushUnique(MUSCLE_DRILLS.Hombros[0]);
    pushUnique(MUSCLE_DRILLS.Piernas[0]);
    pushUnique(MUSCLE_DRILLS.Espalda[0]);
  }

  return picked.slice(0, 5);
}

interface MobilityWarmupModalProps {
  open: boolean;
  muscles: ExerciseMuscle[];
  routineName?: string;
  onClose: () => void;
  onComplete?: () => void;
}

export function MobilityWarmupModal({
  open,
  muscles,
  routineName,
  onClose,
  onComplete,
}: MobilityWarmupModalProps) {
  const drills = useMemo(
    () => buildGuidedMobilitySequence(muscles),
    [muscles]
  );
  const totalSec = useMemo(
    () => drills.reduce((acc, d) => acc + d.durationSec, 0),
    [drills]
  );

  const [stepIdx, setStepIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(drills[0]?.durationSec ?? 40);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStepIdx(0);
    setRemainingSec(drills[0]?.durationSec ?? 40);
    setRunning(false);
    setFinished(false);
  }, [open, drills]);

  useEffect(() => {
    if (!open || !running || finished) return;
    const timer = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev > 1) return prev - 1;
        // Advance to next drill automatically
        if (stepIdx + 1 < drills.length) {
          const nextIdx = stepIdx + 1;
          triggerHapticTap();
          setStepIdx(nextIdx);
          return drills[nextIdx]?.durationSec ?? 40;
        }
        setRunning(false);
        setFinished(true);
        triggerHapticRestDone();
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, running, finished, stepIdx, drills]);

  const currentDrill = drills[Math.min(stepIdx, Math.max(0, drills.length - 1))];
  const completedSecBefore = drills
    .slice(0, stepIdx)
    .reduce((acc, d) => acc + d.durationSec, 0);
  const currentElapsed = currentDrill
    ? Math.max(0, currentDrill.durationSec - remainingSec)
    : 0;
  const overallPct = finished
    ? 100
    : totalSec > 0
      ? Math.min(100, Math.round(((completedSecBefore + currentElapsed) / totalSec) * 100))
      : 0;

  const totalMinLabel = `${Math.max(3, Math.round(totalSec / 60))} min`;
  const drillPct =
    currentDrill && currentDrill.durationSec > 0
      ? Math.min(
          100,
          Math.round(((currentDrill.durationSec - remainingSec) / currentDrill.durationSec) * 100)
        )
      : 0;

  const jumpToStep = (nextIdx: number) => {
    const safeIdx = Math.max(0, Math.min(drills.length - 1, nextIdx));
    setFinished(false);
    setStepIdx(safeIdx);
    setRemainingSec(drills[safeIdx]?.durationSec ?? 40);
    triggerHapticTap();
  };

  return (
    <Modal
      open={open}
      title={`Calentamiento guiado (${totalMinLabel})`}
      onClose={onClose}
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2 text-xs af-muted-text -mt-1">
          <span className="truncate">
            {routineName ? `Adaptado a: ${routineName}` : 'Movilidad según los músculos de hoy'}
          </span>
          <span className="font-bold tabular-nums shrink-0">
            {finished ? 'Listo' : `${stepIdx + 1}/${drills.length}`}
          </span>
        </div>

        <div className="h-1.5 w-full rounded-full af-track overflow-hidden">
          <div
            className="h-full bg-[#E62129] transition-all duration-300"
            style={{ width: `${overallPct}%` }}
          />
        </div>

        {finished ? (
          <div className="rounded-2xl af-subsurface border border-emerald-500/40 px-4 py-6 text-center flex flex-col items-center gap-2.5">
            <span className="w-11 h-11 rounded-full bg-emerald-500/15 border border-emerald-400/45 text-emerald-400 flex items-center justify-center">
              <Check className="w-6 h-6 stroke-[2.5]" />
            </span>
            <h4 className="text-base font-extrabold af-primary-text">
              Cuerpo listo para entrenar
            </h4>
            <p className="text-xs af-muted-text max-w-[260px]">
              Completaste la secuencia de movilidad ({drills.length} movimientos). Empieza con tus series de aproximación.
            </p>
            <div className="flex items-center gap-2 pt-1 w-full">
              <button
                type="button"
                onClick={() => jumpToStep(0)}
                className="min-h-[42px] px-3.5 rounded-xl af-control-surface text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Repetir
              </button>
              <button
                type="button"
                onClick={() => {
                  onComplete?.();
                  onClose();
                }}
                className="af-crimson-btn min-h-[42px] flex-1 rounded-xl text-white text-xs font-extrabold"
              >
                Empezar rutina
              </button>
            </div>
          </div>
        ) : currentDrill ? (
          <>
            <div className="rounded-2xl af-subsurface border border-white/10 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-amber-400 inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5" />
                  {currentDrill.tag}
                </span>
                <span className="text-2xl font-black af-primary-text tabular-nums">
                  {String(remainingSec).padStart(2, '0')}s
                </span>
              </div>
              <div>
                <h4 className="text-base font-extrabold af-primary-text leading-snug">
                  {currentDrill.title}
                </h4>
                <p className="text-xs af-muted-text mt-1 leading-relaxed">
                  {currentDrill.cue}
                </p>
              </div>
              <div className="h-1.5 w-full rounded-full af-track overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${drillPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                disabled={stepIdx === 0}
                onClick={() => jumpToStep(stepIdx - 1)}
                aria-label="Anterior"
                className="min-h-[42px] rounded-xl af-control-surface disabled:opacity-40 inline-flex items-center justify-center"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHapticTap();
                  setRunning((r) => !r);
                }}
                className="col-span-2 af-crimson-btn min-h-[42px] rounded-xl text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                {running ? (
                  <>
                    <Pause className="w-4 h-4" />
                    Pausar
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    {remainingSec < currentDrill.durationSec ? 'Reanudar' : 'Iniciar'}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (stepIdx + 1 < drills.length) {
                    jumpToStep(stepIdx + 1);
                  } else {
                    setRunning(false);
                    setFinished(true);
                    triggerHapticRestDone();
                  }
                }}
                aria-label="Siguiente o saltar"
                className="min-h-[42px] rounded-xl af-control-surface inline-flex items-center justify-center"
              >
                {stepIdx + 1 < drills.length ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <SkipForward className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="flex flex-col gap-1 pt-1">
              {drills.map((d, i) => {
                const isCurrent = i === stepIdx;
                const isPast = i < stepIdx;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => jumpToStep(i)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-xs flex items-center justify-between gap-2 transition-colors ${
                      isCurrent
                        ? 'af-active-seg font-bold'
                        : isPast
                          ? 'af-subsurface border-emerald-500/25 af-muted-text'
                          : 'border-transparent hover:bg-white/5 af-muted-text'
                    }`}
                  >
                    <span className="truncate flex items-center gap-1.5">
                      {isPast && (
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      )}
                      <span className="truncate">{d.title}</span>
                    </span>
                    <span className="text-[11px] tabular-nums shrink-0 opacity-80">
                      {d.durationSec}s
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        ) : null}
      </div>
    </Modal>
  );
}
