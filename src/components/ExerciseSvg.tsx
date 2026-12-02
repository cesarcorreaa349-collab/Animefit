import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { ExerciseDef, ExerciseMuscle } from '../types/animefit';

interface ExerciseSvgProps {
  muscle: ExerciseMuscle;
  exercise?: ExerciseDef | null;
}

type MovementPattern =
  | 'bench_press'
  | 'pushup'
  | 'chest_fly'
  | 'dips'
  | 'overhead_press'
  | 'shoulder_raise'
  | 'pulldown_pullup'
  | 'row'
  | 'squat'
  | 'leg_iso'
  | 'hinge_hip'
  | 'bicep_curl'
  | 'tricep_ext'
  | 'calf'
  | 'core'
  | 'cardio';

interface PatternMeta {
  pattern: MovementPattern;
  patternTitle: string;
  postureTip: string;
  tempoLabel: string;
  equipType: 'bar' | 'dumbbell' | 'cable' | 'bodyweight' | 'machine';
}

function classifyMovement(
  muscle: ExerciseMuscle,
  exercise?: ExerciseDef | null
): PatternMeta {
  const id = (exercise?.id || '').toLowerCase();
  const name = (exercise?.name || '').toLowerCase();
  const sub = (exercise?.subTag || '').toLowerCase();
  const isDb =
    sub.includes('manc') ||
    sub.includes('kettlebell') ||
    name.includes('mancuerna') ||
    name.includes('kettlebell');
  const isCable = sub.includes('polea') || name.includes('polea') || name.includes('cable');
  const isBw = Boolean(exercise?.isBodyweight) || sub.includes('peso corporal');

  const equipType: PatternMeta['equipType'] = isBw
    ? 'bodyweight'
    : isCable
    ? 'cable'
    : isDb
    ? 'dumbbell'
    : exercise?.type === 'Máquinas Gym' && !sub.includes('smith')
    ? 'machine'
    : 'bar';

  if (
    exercise?.isCardio ||
    muscle === 'Cardio' ||
    id.startsWith('c_') ||
    name.includes('burpee') ||
    name.includes('mountain')
  ) {
    return {
      pattern: 'cardio',
      patternTitle: 'Movimiento rítmico continuo',
      postureTip: 'Postura erguida, respiración fluida y cadencia constante.',
      tempoLabel: 'Ritmo continuo',
      equipType,
    };
  }

  if (
    id.includes('calf') ||
    name.includes('gemelo')
  ) {
    return {
      pattern: 'calf',
      patternTitle: 'Extensión de tobillo (Gemelos)',
      postureTip: 'Baja el talón completo con 1s de pausa y sube sobre las puntas.',
      tempoLabel: '2s baja · 1s pausa · 1s sube',
      equipType,
    };
  }

  if (
    name.includes('flexion') ||
    name.includes('flexión') ||
    id.includes('pushup')
  ) {
    return {
      pattern: 'pushup',
      patternTitle: 'Empuje horizontal en suelo',
      postureTip: 'Cuerpo alineado de cabeza a talones, codos a ~45° y core firme.',
      tempoLabel: '2s baja · 1s empuja',
      equipType: 'bodyweight',
    };
  }

  if (
    name.includes('fondo') ||
    id.includes('dip')
  ) {
    return {
      pattern: 'dips',
      patternTitle: 'Fondos en paralelas / banco',
      postureTip: 'Hombros lejos de orejas, baja hasta 90° de codo y empuja firme.',
      tempoLabel: '2s baja · 1s sube',
      equipType,
    };
  }

  if (
    id.includes('peck') ||
    id.includes('fly') ||
    id.includes('cross') ||
    name.includes('apertura') ||
    name.includes('cruce') ||
    name.includes('mariposa')
  ) {
    return {
      pattern: 'chest_fly',
      patternTitle: 'Aducción / Apertura pectoral',
      postureTip: 'Codos semiflexionados fijos, abre en arco y junta al centro del pecho.',
      tempoLabel: '2s abre · 1s cierra',
      equipType,
    };
  }

  if (
    id.includes('close_bench') ||
    id.includes('bench') ||
    id.includes('chest_press') ||
    id.includes('incline_hs') ||
    id.includes('decline_press') ||
    id.includes('guillotine') ||
    name.includes('press de pecho') ||
    name.includes('press de banca') ||
    name.includes('press inclinado') ||
    name.includes('press declinado')
  ) {
    return {
      pattern: 'bench_press',
      patternTitle: 'Empuje horizontal en banco / máquina',
      postureTip: 'Escápulas retraídas, pies firmes y control en la bajada al pecho.',
      tempoLabel: '2s baja · 1s empuja',
      equipType,
    };
  }

  if (
    id.includes('ohp') ||
    id.includes('shoulder_press') ||
    id.includes('behind_neck') ||
    id.includes('hspu') ||
    id.includes('pike') ||
    name.includes('press militar') ||
    name.includes('press de hombros') ||
    name.includes('pino')
  ) {
    return {
      pattern: 'overhead_press',
      patternTitle: 'Empuje vertical sobre cabeza',
      postureTip: 'Abdomen y glúteos apretados, empuja sin arquear la espalda baja.',
      tempoLabel: '2s baja · 1s empuja',
      equipType,
    };
  }

  if (
    id.includes('lat_raise') ||
    id.includes('db_lat') ||
    id.includes('front_raise') ||
    id.includes('db_front') ||
    id.includes('rev_peck') ||
    id.includes('db_rear') ||
    id.includes('face_pull') ||
    id.includes('shrugs') ||
    id.includes('upright') ||
    name.includes('elevaciones') ||
    name.includes('vuelos') ||
    name.includes('pájaro') ||
    name.includes('encogimiento') ||
    name.includes('face pull') ||
    name.includes('remo al mentón')
  ) {
    return {
      pattern: 'shoulder_raise',
      patternTitle: 'Elevación / Abducción de hombros',
      postureTip: 'Lidera el movimiento con los codos sin balancear el torso.',
      tempoLabel: '1s sube · 2s baja',
      equipType,
    };
  }

  if (
    id.includes('pulldown') ||
    id.includes('pullup') ||
    id.includes('chinup') ||
    id.includes('neutral_pull') ||
    id.includes('wide_close') ||
    id.includes('chest_bar') ||
    id.includes('weighted_pull') ||
    id.includes('muscleup') ||
    id.includes('gravitron_pull') ||
    name.includes('jalón') ||
    name.includes('dominadas') ||
    name.includes('muscle-up')
  ) {
    return {
      pattern: 'pulldown_pullup',
      patternTitle: 'Tracción vertical de espalda',
      postureTip: 'Deprime escápulas primero y dirige los codos hacia la cadera.',
      tempoLabel: '1s jala · 2s estira',
      equipType,
    };
  }

  if (
    id.includes('row') ||
    id.includes('pullover') ||
    id.includes('front_lever') ||
    name.includes('remo') ||
    name.includes('pullover')
  ) {
    return {
      pattern: 'row',
      patternTitle: 'Tracción horizontal / Remo',
      postureTip: 'Espalda neutra, jala hacia el abdomen/cadera juntando escápulas.',
      tempoLabel: '1s jala · 2s vuelve',
      equipType,
    };
  }

  if (
    id.includes('leg_ext') ||
    id.includes('lying_curl') ||
    id.includes('seated_curl') ||
    id.includes('stand_curl') ||
    name.includes('extensión de piernas') ||
    name.includes('femoral')
  ) {
    return {
      pattern: 'leg_iso',
      patternTitle: 'Aislamiento de rodilla (Cuádriceps / Femoral)',
      postureTip: 'Alinea rodilla con el eje de la máquina y controla todo el recorrido.',
      tempoLabel: '1s contrae · 2s baja',
      equipType: 'machine',
    };
  }

  if (
    id.includes('deadlift') ||
    id.includes('sumo_dl') ||
    id.includes('rdl') ||
    id.includes('good_morn') ||
    id.includes('good_morning') ||
    id.includes('rack_pull') ||
    id.includes('hip_thrust') ||
    id.includes('swing') ||
    id.includes('kick') ||
    id.includes('abductor') ||
    id.includes('adductor') ||
    id.includes('hyperext') ||
    id.includes('sl_rdl') ||
    name.includes('peso muerto') ||
    name.includes('hip thrust') ||
    name.includes('glúteo') ||
    name.includes('buenos días') ||
    name.includes('hiperextension')
  ) {
    return {
      pattern: 'hinge_hip',
      patternTitle: 'Bisagra / Extensión de cadera',
      postureTip: 'Columna neutra, barra/carga cerca del cuerpo y empuje de cadera.',
      tempoLabel: '2s baja · 1s bloquea',
      equipType,
    };
  }

  if (
    id.includes('squat') ||
    id.includes('leg_press') ||
    id.includes('lunge') ||
    id.includes('bulg') ||
    id.includes('pistol') ||
    id.includes('step_up') ||
    name.includes('sentadilla') ||
    name.includes('prensa') ||
    name.includes('zancada') ||
    name.includes('subidas')
  ) {
    return {
      pattern: 'squat',
      patternTitle: 'Sentadilla / Empuje de pierna',
      postureTip: 'Pecho erguido, rodillas alineadas con punteras y empuje con toda la planta.',
      tempoLabel: '2s baja · 1s sube',
      equipType,
    };
  }

  if (
    muscle === 'Bíceps' ||
    id.includes('curl') ||
    id.includes('scott') ||
    id.includes('spider') ||
    id.includes('zottman') ||
    name.includes('curl')
  ) {
    return {
      pattern: 'bicep_curl',
      patternTitle: 'Flexión de codo (Bíceps)',
      postureTip: 'Codos fijos junto al torso, sube controlando sin balancear la espalda.',
      tempoLabel: '1s sube · 2s baja',
      equipType,
    };
  }

  if (
    muscle === 'Tríceps' ||
    id.includes('tricep') ||
    id.includes('skull') ||
    id.includes('french') ||
    id.includes('copa') ||
    id.includes('jm_press') ||
    name.includes('tríceps') ||
    name.includes('francés') ||
    name.includes('copa') ||
    name.includes('patada')
  ) {
    return {
      pattern: 'tricep_ext',
      patternTitle: 'Extensión de codo (Tríceps)',
      postureTip: 'Mantén el brazo y codo fijos; mueve solo el antebrazo hasta extender.',
      tempoLabel: '1s extiende · 2s vuelve',
      equipType,
    };
  }

  if (muscle === 'Abdomen') {
    return {
      pattern: 'core',
      patternTitle: 'Control y flexión de Core',
      postureTip: 'Retroversión pélvica, abdomen compacto y respiración controlada.',
      tempoLabel: 'Controlado',
      equipType,
    };
  }

  if (muscle === 'Pecho') {
    return {
      pattern: 'bench_press',
      patternTitle: 'Empuje pectoral',
      postureTip: 'Hombros atrás, pecho arriba y recorrido completo controlado.',
      tempoLabel: '2s baja · 1s empuja',
      equipType,
    };
  }
  if (muscle === 'Espalda') {
    return {
      pattern: 'row',
      patternTitle: 'Tracción dorsal',
      postureTip: 'Espalda recta y codos atrás apretando escápulas.',
      tempoLabel: '1s jala · 2s estira',
      equipType,
    };
  }
  if (muscle === 'Hombros') {
    return {
      pattern: 'overhead_press',
      patternTitle: 'Trabajo de deltoides',
      postureTip: 'Control escapular sin balanceo lumbar.',
      tempoLabel: '2s baja · 1s sube',
      equipType,
    };
  }
  if (muscle === 'Glúteos' || muscle === 'Piernas') {
    return {
      pattern: 'squat',
      patternTitle: 'Trabajo de tren inferior',
      postureTip: 'Rodillas alineadas y empuje estable desde los pies.',
      tempoLabel: '2s baja · 1s sube',
      equipType,
    };
  }

  return {
    pattern: 'core',
    patternTitle: 'Técnica guiada',
    postureTip: 'Mantén postura neutra y recorrido controlado en todo momento.',
    tempoLabel: '2s · 1s',
    equipType,
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function ExerciseSvg({ muscle, exercise }: ExerciseSvgProps) {
  const [playing, setPlaying] = useState(true);
  const [slowMode, setSlowMode] = useState(false);
  const [rawPhase, setRawPhase] = useState(0);

  const meta = useMemo(
    () => classifyMovement(muscle, exercise),
    [muscle, exercise]
  );

  useEffect(() => {
    setRawPhase(0);
  }, [exercise?.id, muscle]);

  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let lastTs = performance.now();
    const cycleMs = slowMode ? 4000 : 2500;

    const tick = (now: number) => {
      const dt = Math.min(80, Math.max(0, now - lastTs));
      lastTs = now;
      setRawPhase((prev) => (prev + dt / cycleMs) % 1);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [playing, slowMode]);

  // Smooth ping-pong 0 -> 1 -> 0 with slight pause at top/bottom
  const triangle = rawPhase < 0.5 ? rawPhase * 2 : (1 - rawPhase) * 2;
  const repProgress = 0.5 - 0.5 * Math.cos(Math.PI * triangle); // 0 = start, 1 = peak action
  const isReturning = rawPhase >= 0.5;

  const phaseText = useMemo(() => {
    if (meta.pattern === 'cardio') return 'Cadencia continua';
    if (repProgress < 0.2) return '1. Postura inicial';
    if (!isReturning) return '2. Fase de ejecución';
    if (repProgress > 0.85) return '3. Pico de contracción';
    return '4. Retorno controlado';
  }, [meta.pattern, repProgress, isReturning]);

  const highlight = '#FACC15';
  const bodyStroke = '#CBD5E1';
  const bodyDark = '#1E293B';
  const aura = '#38BDF8';
  const equipColor = '#94A3B8';

  const renderAnimatedScene = () => {
    const p = repProgress;
    const t = rawPhase * Math.PI * 2;

    switch (meta.pattern) {
      case 'bench_press': {
        // Person lying on horizontal bench pressing bar up & down
        const barY = lerp(56, 94, p); // 0=extended, 1=lowered to chest (or reverse)
        const elbowX = lerp(124, 128, p);
        const elbowY = lerp(80, 108, p);
        return (
          <g>
            {/* Floor & Bench */}
            <line x1="24" y1="146" x2="216" y2="146" stroke="#1E293B" strokeWidth="2" />
            <rect x="64" y="114" width="96" height="8" rx="3" fill="#334155" />
            <rect x="76" y="122" width="7" height="24" rx="2" fill="#1E293B" />
            <rect x="142" y="122" width="7" height="24" rx="2" fill="#1E293B" />
            {/* Legs & Feet */}
            <line x1="154" y1="110" x2="178" y2="118" stroke={bodyStroke} strokeWidth="7" strokeLinecap="round" />
            <line x1="178" y1="118" x2="180" y2="144" stroke={bodyStroke} strokeWidth="6" strokeLinecap="round" />
            {/* Torso + Chest highlight */}
            <line x1="88" y1="106" x2="152" y2="108" stroke={bodyStroke} strokeWidth="10" strokeLinecap="round" />
            <ellipse cx="112" cy="102" rx="14" ry="6" fill={highlight} opacity={0.7 + p * 0.3} />
            {/* Head */}
            <circle cx="72" cy="103" r="9.5" fill={bodyDark} stroke={aura} strokeWidth="2" />
            {/* Arm pressing */}
            <line x1="108" y1="104" x2={elbowX} y2={elbowY} stroke={bodyStroke} strokeWidth="6.5" strokeLinecap="round" />
            <line x1={elbowX} y1={elbowY} x2="112" y2={barY} stroke={bodyStroke} strokeWidth="6" strokeLinecap="round" />
            <circle cx={elbowX} cy={elbowY} r="3.5" fill={aura} />
            {/* Barbell / Plates */}
            <line x1="84" y1={barY} x2="140" y2={barY} stroke="#E2E8F0" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="79" y={barY - 10} width="7" height="20" rx="2" fill={highlight} />
            <rect x="138" y={barY - 10} width="7" height="20" rx="2" fill={highlight} />
            {/* Direction guide arrow */}
            <line x1="54" y1="58" x2="54" y2="94" stroke={aura} strokeWidth="2" strokeDasharray="3 3" />
            <polygon points={isReturning ? '54,52 49,61 59,61' : '54,100 49,91 59,91'} fill={aura} />
          </g>
        );
      }

      case 'pushup': {
        // Side-view plank pushup
        const shoulderY = lerp(88, 122, p);
        const hipY = lerp(96, 126, p);
        const elbowX = lerp(144, 134, p);
        const elbowY = lerp(116, 128, p);
        return (
          <g>
            <line x1="24" y1="146" x2="216" y2="146" stroke="#334155" strokeWidth="2.5" />
            {/* Body straight line */}
            <line x1="54" y1="142" x2="112" y2={hipY} stroke={bodyStroke} strokeWidth="7" strokeLinecap="round" />
            <line x1="112" y1={hipY} x2="156" y2={shoulderY} stroke={bodyStroke} strokeWidth="9" strokeLinecap="round" />
            {/* Highlighted chest/arms */}
            <ellipse cx="146" cy={shoulderY + 5} rx="10" ry="6" fill={highlight} />
            {/* Head */}
            <circle cx="170" cy={shoulderY - 5} r="9" fill={bodyDark} stroke={aura} strokeWidth="2" />
            {/* Arm */}
            <line x1="154" y1={shoulderY + 2} x2={elbowX} y2={elbowY} stroke={bodyStroke} strokeWidth="6" strokeLinecap="round" />
            <line x1={elbowX} y1={elbowY} x2="156" y2="144" stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <circle cx={elbowX} cy={elbowY} r="3" fill={aura} />
            {/* Arrow */}
            <line x1="194" y1="86" x2="194" y2="124" stroke={aura} strokeWidth="2" strokeDasharray="3 3" />
            <polygon points={isReturning ? '194,80 189,89 199,89' : '194,130 189,121 199,121'} fill={aura} />
          </g>
        );
      }

      case 'chest_fly': {
        // Front-facing fly / cable crossover
        const handSpread = lerp(52, 12, p); // 0=open, 1=closed center
        const handY = lerp(84, 92, p);
        const elbowSpread = lerp(42, 24, p);
        return (
          <g>
            {/* Torso front */}
            <circle cx="120" cy="40" r="11" fill={bodyDark} stroke={aura} strokeWidth="2" />
            <rect x="103" y="56" width="34" height="54" rx="10" fill={bodyDark} stroke={bodyStroke} strokeWidth="2" />
            {/* Chest glow */}
            <rect x="106" y="62" width="28" height="16" rx="5" fill={highlight} opacity={0.6 + p * 0.4} />
            {/* Legs */}
            <line x1="111" y1="110" x2="108" y2="148" stroke={bodyStroke} strokeWidth="7" strokeLinecap="round" />
            <line x1="129" y1="110" x2="132" y2="148" stroke={bodyStroke} strokeWidth="7" strokeLinecap="round" />
            {/* Left & Right Arms hugging */}
            <line x1="103" y1="64" x2={120 - elbowSpread} y2="80" stroke={bodyStroke} strokeWidth="6" strokeLinecap="round" />
            <line x1={120 - elbowSpread} y1="80" x2={120 - handSpread} y2={handY} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <circle cx={120 - handSpread} cy={handY} r="5.5" fill={highlight} />

            <line x1="137" y1="64" x2={120 + elbowSpread} y2="80" stroke={bodyStroke} strokeWidth="6" strokeLinecap="round" />
            <line x1={120 + elbowSpread} y1="80" x2={120 + handSpread} y2={handY} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <circle cx={120 + handSpread} cy={handY} r="5.5" fill={highlight} />

            {/* Arc guide */}
            <path d="M 68 88 Q 120 108 172 88" fill="none" stroke={aura} strokeWidth="2" strokeDasharray="4 4" />
          </g>
        );
      }

      case 'dips': {
        const torsoDrop = lerp(0, 26, p);
        const shoulderY = 58 + torsoDrop;
        const elbowX = lerp(112, 92, p);
        const elbowY = 82 + torsoDrop * 0.45;
        return (
          <g>
            {/* Parallel bar */}
            <line x1="60" y1="146" x2="180" y2="146" stroke="#1E293B" strokeWidth="2" />
            <line x1="92" y1="96" x2="156" y2="96" stroke={equipColor} strokeWidth="4" strokeLinecap="round" />
            <line x1="96" y1="96" x2="96" y2="146" stroke="#475569" strokeWidth="4" />
            <line x1="152" y1="96" x2="152" y2="146" stroke="#475569" strokeWidth="4" />
            {/* Body */}
            <circle cx="128" cy={shoulderY - 16} r="9.5" fill={bodyDark} stroke={aura} strokeWidth="2" />
            <line x1="126" y1={shoulderY} x2="122" y2={shoulderY + 38} stroke={bodyStroke} strokeWidth="10" strokeLinecap="round" />
            <ellipse cx="126" cy={shoulderY + 12} rx="7" ry="10" fill={highlight} />
            <line x1="122" y1={shoulderY + 38} x2="132" y2={shoulderY + 62} stroke={bodyStroke} strokeWidth="6.5" strokeLinecap="round" />
            {/* Arm gripping bar */}
            <line x1="124" y1={shoulderY + 2} x2={elbowX} y2={elbowY} stroke={bodyStroke} strokeWidth="6" strokeLinecap="round" />
            <line x1={elbowX} y1={elbowY} x2="124" y2="96" stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="124" cy="96" r="4" fill={aura} />
          </g>
        );
      }

      case 'overhead_press': {
        const barY = lerp(60, 22, p); // 0=shoulders, 1=overhead
        const elbowY = lerp(84, 42, p);
        const elbowXOffset = lerp(24, 16, p);
        return (
          <g>
            <line x1="36" y1="150" x2="204" y2="150" stroke="#1E293B" strokeWidth="2" />
            {/* Standing body */}
            <circle cx="120" cy="46" r="10" fill={bodyDark} stroke={aura} strokeWidth="2" />
            <rect x="106" y="60" width="28" height="48" rx="9" fill={bodyDark} stroke={bodyStroke} strokeWidth="2" />
            {/* Shoulders highlighted */}
            <circle cx="104" cy="64" r="6.5" fill={highlight} />
            <circle cx="136" cy="64" r="6.5" fill={highlight} />
            <line x1="112" y1="108" x2="108" y2="148" stroke={bodyStroke} strokeWidth="7" strokeLinecap="round" />
            <line x1="128" y1="108" x2="132" y2="148" stroke={bodyStroke} strokeWidth="7" strokeLinecap="round" />
            {/* Arms */}
            <line x1="104" y1="64" x2={120 - elbowXOffset} y2={elbowY} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <line x1={120 - elbowXOffset} y1={elbowY} x2="98" y2={barY} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="136" y1="64" x2={120 + elbowXOffset} y2={elbowY} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <line x1={120 + elbowXOffset} y1={elbowY} x2="142" y2={barY} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            {/* Bar / weights */}
            <line x1="80" y1={barY} x2="160" y2={barY} stroke="#E2E8F0" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="75" y={barY - 8} width="6" height="16" rx="2" fill={highlight} />
            <rect x="159" y={barY - 8} width="6" height="16" rx="2" fill={highlight} />
          </g>
        );
      }

      case 'shoulder_raise': {
        const angle = lerp(1.38, 0.08, p); // radians from horizontal down -> horizontal out
        const armLen = 40;
        const lx = 102 - Math.cos(angle) * armLen;
        const ly = 64 + Math.sin(angle) * armLen;
        const rx = 138 + Math.cos(angle) * armLen;
        const ry = 64 + Math.sin(angle) * armLen;
        return (
          <g>
            <line x1="36" y1="150" x2="204" y2="150" stroke="#1E293B" strokeWidth="2" />
            <circle cx="120" cy="40" r="10.5" fill={bodyDark} stroke={aura} strokeWidth="2" />
            <rect x="104" y="55" width="32" height="52" rx="9" fill={bodyDark} stroke={bodyStroke} strokeWidth="2" />
            <circle cx="103" cy="62" r="7" fill={highlight} opacity={0.7 + p * 0.3} />
            <circle cx="137" cy="62" r="7" fill={highlight} opacity={0.7 + p * 0.3} />
            <line x1="112" y1="107" x2="108" y2="148" stroke={bodyStroke} strokeWidth="7" strokeLinecap="round" />
            <line x1="128" y1="107" x2="132" y2="148" stroke={bodyStroke} strokeWidth="7" strokeLinecap="round" />
            <line x1="103" y1="62" x2={lx} y2={ly} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="137" y1="62" x2={rx} y2={ry} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <rect x={lx - 4} y={ly - 4} width="8" height="8" rx="2" fill={highlight} />
            <rect x={rx - 4} y={ry - 4} width="8" height="8" rx="2" fill={highlight} />
            {/* Arc trajectory */}
            <path d="M 64 96 A 40 40 0 0 1 60 62" fill="none" stroke={aura} strokeWidth="2" strokeDasharray="3 3" />
            <path d="M 176 96 A 40 40 0 0 0 180 62" fill="none" stroke={aura} strokeWidth="2" strokeDasharray="3 3" />
          </g>
        );
      }

      case 'pulldown_pullup': {
        const barY = lerp(24, 56, p);
        const elbowSpread = lerp(30, 26, p);
        const elbowY = lerp(42, 74, p);
        return (
          <g>
            {/* Pulley frame / overhead cable */}
            <line x1="120" y1="8" x2="120" y2={barY} stroke={aura} strokeWidth="2" strokeDasharray="3 2" />
            <line x1="78" y1={barY} x2="162" y2={barY} stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
            {/* Seated figure */}
            <rect x="98" y="120" width="44" height="8" rx="3" fill="#334155" />
            <line x1="112" y1="128" x2="108" y2="148" stroke={bodyStroke} strokeWidth="6.5" strokeLinecap="round" />
            <line x1="128" y1="128" x2="132" y2="148" stroke={bodyStroke} strokeWidth="6.5" strokeLinecap="round" />
            <circle cx="120" cy="48" r="10" fill={bodyDark} stroke={aura} strokeWidth="2" />
            <polygon points="103,64 137,64 130,118 110,118" fill={highlight} opacity={0.65 + p * 0.35} />
            {/* Arms pulling bar */}
            <line x1="103" y1="66" x2={120 - elbowSpread} y2={elbowY} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <line x1={120 - elbowSpread} y1={elbowY} x2="90" y2={barY} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="137" y1="66" x2={120 + elbowSpread} y2={elbowY} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <line x1={120 + elbowSpread} y1={elbowY} x2="150" y2={barY} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
          </g>
        );
      }

      case 'row': {
        // Side-view bent-over / seated row pulling weight to torso
        const handX = lerp(156, 114, p);
        const handY = lerp(104, 90, p);
        const elbowX = lerp(136, 88, p);
        const elbowY = lerp(84, 68, p);
        return (
          <g>
            <line x1="28" y1="146" x2="212" y2="146" stroke="#1E293B" strokeWidth="2" />
            {/* Legs */}
            <line x1="88" y1="96" x2="96" y2="120" stroke={bodyStroke} strokeWidth="7" strokeLinecap="round" />
            <line x1="96" y1="120" x2="94" y2="145" stroke={bodyStroke} strokeWidth="6.5" strokeLinecap="round" />
            {/* Bent torso */}
            <line x1="88" y1="96" x2="132" y2="68" stroke={bodyStroke} strokeWidth="10" strokeLinecap="round" />
            <ellipse cx="110" cy="80" rx="14" ry="7" transform="rotate(-32 110 80)" fill={highlight} />
            <circle cx="144" cy="58" r="9.5" fill={bodyDark} stroke={aura} strokeWidth="2" />
            {/* Arm pulling */}
            <line x1="128" y1="70" x2={elbowX} y2={elbowY} stroke={bodyStroke} strokeWidth="6" strokeLinecap="round" />
            <line x1={elbowX} y1={elbowY} x2={handX} y2={handY} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            {/* Barbell/Dumbbell */}
            <circle cx={handX} cy={handY} r="8" fill={highlight} stroke="#E2E8F0" strokeWidth="2" />
            {/* Arrow */}
            <line x1="164" y1="116" x2="122" y2="116" stroke={aura} strokeWidth="2" strokeDasharray="3 3" />
            <polygon points={isReturning ? '170,116 161,111 161,121' : '116,116 125,111 125,121'} fill={aura} />
          </g>
        );
      }

      case 'squat': {
        // Side-view squat
        const hipX = lerp(112, 86, p);
        const hipY = lerp(84, 114, p);
        const kneeX = lerp(120, 134, p);
        const kneeY = lerp(116, 116, p);
        const shoulderX = lerp(118, 108, p);
        const shoulderY = lerp(46, 76, p);
        return (
          <g>
            <line x1="28" y1="148" x2="212" y2="148" stroke="#1E293B" strokeWidth="2.5" />
            {/* Shin & Foot */}
            <line x1={kneeX} y1={kneeY} x2="114" y2="146" stroke={bodyStroke} strokeWidth="7" strokeLinecap="round" />
            <line x1="114" y1="146" x2="132" y2="146" stroke={bodyStroke} strokeWidth="5" strokeLinecap="round" />
            {/* Thigh highlighted */}
            <line x1={hipX} y1={hipY} x2={kneeX} y2={kneeY} stroke={highlight} strokeWidth="9" strokeLinecap="round" />
            {/* Torso */}
            <line x1={hipX} y1={hipY} x2={shoulderX} y2={shoulderY} stroke={bodyStroke} strokeWidth="10" strokeLinecap="round" />
            <circle cx={shoulderX + 4} cy={shoulderY - 14} r="9.5" fill={bodyDark} stroke={aura} strokeWidth="2" />
            {/* Bar on back */}
            <circle cx={shoulderX - 4} cy={shoulderY - 1} r="8" fill={highlight} stroke="#E2E8F0" strokeWidth="2" />
            {/* Arm holding bar */}
            <line x1={shoulderX} y1={shoulderY + 2} x2={shoulderX - 10} y2={shoulderY + 14} stroke={bodyStroke} strokeWidth="5" strokeLinecap="round" />
            <line x1={shoulderX - 10} y1={shoulderY + 14} x2={shoulderX - 4} y2={shoulderY - 1} stroke={bodyStroke} strokeWidth="5" strokeLinecap="round" />
            {/* Depth guide */}
            <line x1="168" y1="54" x2="168" y2="108" stroke={aura} strokeWidth="2" strokeDasharray="3 3" />
            <polygon points={isReturning ? '168,48 163,57 173,57' : '168,114 163,105 173,105'} fill={aura} />
          </g>
        );
      }

      case 'leg_iso': {
        // Seated leg extension / leg curl
        const isHamstring =
          (exercise?.id || '').includes('curl') ||
          (exercise?.name || '').toLowerCase().includes('femoral');
        const ankleAngle = isHamstring
          ? lerp(0.15, 1.45, p)
          : lerp(1.45, 0.1, p);
        const shinLen = 38;
        const kneeX = 128;
        const kneeY = 104;
        const footX = kneeX + Math.cos(ankleAngle) * shinLen;
        const footY = kneeY + Math.sin(ankleAngle) * shinLen;
        return (
          <g>
            {/* Machine seat */}
            <line x1="68" y1="62" x2="78" y2="112" stroke="#334155" strokeWidth="7" strokeLinecap="round" />
            <line x1="74" y1="112" x2="132" y2="112" stroke="#334155" strokeWidth="7" strokeLinecap="round" />
            <line x1="88" y1="112" x2="88" y2="148" stroke="#1E293B" strokeWidth="5" />
            <line x1="126" y1="112" x2="126" y2="148" stroke="#1E293B" strokeWidth="5" />
            {/* Seated athlete */}
            <circle cx="88" cy="54" r="9.5" fill={bodyDark} stroke={aura} strokeWidth="2" />
            <line x1="86" y1="66" x2="88" y2="104" stroke={bodyStroke} strokeWidth="9.5" strokeLinecap="round" />
            <line x1="88" y1="104" x2={kneeX} y2={kneeY} stroke={highlight} strokeWidth="9" strokeLinecap="round" />
            <line x1={kneeX} y1={kneeY} x2={footX} y2={footY} stroke={bodyStroke} strokeWidth="7" strokeLinecap="round" />
            {/* Pad */}
            <circle cx={footX} cy={footY} r="6.5" fill={aura} />
          </g>
        );
      }

      case 'hinge_hip': {
        // Side-view deadlift / RDL / hip hinge
        const hipX = lerp(96, 114, p);
        const hipY = lerp(96, 86, p);
        const shoulderX = lerp(142, 114, p);
        const shoulderY = lerp(80, 48, p);
        const barY = lerp(130, 94, p);
        const barX = lerp(136, 120, p);
        return (
          <g>
            <line x1="28" y1="148" x2="212" y2="148" stroke="#1E293B" strokeWidth="2.5" />
            {/* Legs */}
            <line x1="114" y1="146" x2="118" y2="118" stroke={bodyStroke} strokeWidth="7" strokeLinecap="round" />
            <line x1="118" y1="118" x2={hipX} y2={hipY} stroke={highlight} strokeWidth="8.5" strokeLinecap="round" />
            {/* Torso */}
            <line x1={hipX} y1={hipY} x2={shoulderX} y2={shoulderY} stroke={bodyStroke} strokeWidth="10" strokeLinecap="round" />
            <ellipse cx={(hipX + shoulderX) / 2 - 2} cy={(hipY + shoulderY) / 2} rx="8" ry="12" fill={highlight} opacity="0.65" />
            <circle cx={shoulderX + 8} cy={shoulderY - 12} r="9.5" fill={bodyDark} stroke={aura} strokeWidth="2" />
            {/* Arms holding bar */}
            <line x1={shoulderX} y1={shoulderY + 3} x2={barX} y2={barY} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <circle cx={barX} cy={barY} r="10" fill={highlight} stroke="#E2E8F0" strokeWidth="2.5" />
            <line x1="176" y1="128" x2="176" y2="86" stroke={aura} strokeWidth="2" strokeDasharray="3 3" />
            <polygon points={isReturning ? '176,134 171,125 181,125' : '176,80 171,89 181,89'} fill={aura} />
          </g>
        );
      }

      case 'bicep_curl': {
        // Side/angled standing curl
        const angle = lerp(1.38, -0.95, p); // forearm angle down -> curled up
        const elbowX = 116;
        const elbowY = 92;
        const handX = elbowX + Math.cos(angle) * 32;
        const handY = elbowY + Math.sin(angle) * 32;
        return (
          <g>
            <line x1="36" y1="150" x2="204" y2="150" stroke="#1E293B" strokeWidth="2" />
            <circle cx="114" cy="40" r="10" fill={bodyDark} stroke={aura} strokeWidth="2" />
            <line x1="112" y1="54" x2="110" y2="102" stroke={bodyStroke} strokeWidth="10" strokeLinecap="round" />
            <line x1="110" y1="102" x2="112" y2="148" stroke={bodyStroke} strokeWidth="7.5" strokeLinecap="round" />
            {/* Bicep glow */}
            <ellipse cx="115" cy="76" rx="5.5" ry="11" fill={highlight} />
            {/* Upper arm pinned */}
            <line x1="114" y1="60" x2={elbowX} y2={elbowY} stroke={bodyStroke} strokeWidth="6" strokeLinecap="round" />
            {/* Moving forearm */}
            <line x1={elbowX} y1={elbowY} x2={handX} y2={handY} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <circle cx={elbowX} cy={elbowY} r="3.5" fill={aura} />
            <circle cx={handX} cy={handY} r="6.5" fill={highlight} stroke="#E2E8F0" strokeWidth="2" />
            <path d="M 134 118 A 32 32 0 0 0 138 66" fill="none" stroke={aura} strokeWidth="2" strokeDasharray="3 3" />
          </g>
        );
      }

      case 'tricep_ext': {
        // Cable pushdown / tricep extension
        const angle = lerp(-0.15, 1.38, p); // elbow bent -> locked down
        const elbowX = 116;
        const elbowY = 86;
        const handX = elbowX + Math.cos(angle) * 32;
        const handY = elbowY + Math.sin(angle) * 32;
        return (
          <g>
            <line x1="36" y1="150" x2="204" y2="150" stroke="#1E293B" strokeWidth="2" />
            <line x1="164" y1="16" x2={handX} y2={handY} stroke={aura} strokeWidth="2" strokeDasharray="3 3" />
            <circle cx="110" cy="40" r="10" fill={bodyDark} stroke={aura} strokeWidth="2" />
            <line x1="108" y1="54" x2="108" y2="102" stroke={bodyStroke} strokeWidth="10" strokeLinecap="round" />
            <line x1="108" y1="102" x2="112" y2="148" stroke={bodyStroke} strokeWidth="7.5" strokeLinecap="round" />
            {/* Triceps glow */}
            <ellipse cx="109" cy="74" rx="5" ry="11" fill={highlight} />
            <line x1="112" y1="60" x2={elbowX} y2={elbowY} stroke={bodyStroke} strokeWidth="6" strokeLinecap="round" />
            <line x1={elbowX} y1={elbowY} x2={handX} y2={handY} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <circle cx={elbowX} cy={elbowY} r="3.5" fill={aura} />
            <rect x={handX - 5} y={handY - 4} width="10" height="8" rx="2" fill={highlight} />
          </g>
        );
      }

      case 'calf': {
        const heelLift = lerp(0, 14, p);
        return (
          <g>
            <line x1="36" y1="150" x2="204" y2="150" stroke="#1E293B" strokeWidth="2" />
            <rect x="102" y="138" width="38" height="12" rx="2" fill="#334155" />
            <circle cx="120" cy="36" r="10" fill={bodyDark} stroke={aura} strokeWidth="2" />
            <line x1="120" y1="50" x2="120" y2="92" stroke={bodyStroke} strokeWidth="10" strokeLinecap="round" />
            <line x1="120" y1="92" x2="120" y2={114 - heelLift * 0.4} stroke={bodyStroke} strokeWidth="8" strokeLinecap="round" />
            {/* Highlighted calf */}
            <ellipse cx="118" cy={122 - heelLift * 0.6} rx="6" ry="10" fill={highlight} />
            <line x1="120" y1={114 - heelLift * 0.4} x2="120" y2={136 - heelLift} stroke={bodyStroke} strokeWidth="6" strokeLinecap="round" />
            {/* Foot pivoting on block */}
            <line x1="112" y1={138 - heelLift} x2="132" y2="138" stroke={highlight} strokeWidth="5" strokeLinecap="round" />
          </g>
        );
      }

      case 'cardio': {
        // Rhythmic runner / stepper / rower animation
        const stride = Math.sin(t);
        const leg1X = 120 + stride * 24;
        const leg2X = 120 - stride * 24;
        const arm1X = 120 - stride * 18;
        const arm2X = 120 + stride * 18;
        const bob = Math.abs(Math.cos(t)) * 5;
        return (
          <g>
            <line x1="36" y1="148" x2="204" y2="148" stroke="#334155" strokeWidth="3" strokeDasharray="10 6" />
            <circle cx="124" cy={42 - bob} r="10" fill={bodyDark} stroke={aura} strokeWidth="2" />
            <line x1="122" y1={54 - bob} x2="116" y2={98 - bob} stroke={bodyStroke} strokeWidth="10" strokeLinecap="round" />
            {/* Heart / cardio pulse */}
            <circle cx="122" cy={68 - bob} r={5 + Math.abs(stride) * 2} fill={highlight} />
            {/* Arms */}
            <line x1="122" y1={58 - bob} x2={arm1X} y2={84 - bob} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="122" y1={58 - bob} x2={arm2X} y2={84 - bob} stroke={aura} strokeWidth="5" strokeLinecap="round" />
            {/* Legs */}
            <line x1="116" y1={98 - bob} x2={leg1X} y2="144" stroke={highlight} strokeWidth="6.5" strokeLinecap="round" />
            <line x1="116" y1={98 - bob} x2={leg2X} y2="144" stroke={bodyStroke} strokeWidth="6.5" strokeLinecap="round" />
          </g>
        );
      }

      case 'core':
      default: {
        // Dynamic crunch / core curl
        const torsoAngle = lerp(0.18, 0.95, p);
        const hipX = 114;
        const hipY = 126;
        const shoulderX = hipX - Math.cos(torsoAngle) * 44;
        const shoulderY = hipY - Math.sin(torsoAngle) * 44;
        return (
          <g>
            <line x1="28" y1="146" x2="212" y2="146" stroke="#334155" strokeWidth="2.5" />
            {/* Bent knees on floor */}
            <line x1={hipX} y1={hipY} x2="148" y2="102" stroke={bodyStroke} strokeWidth="7.5" strokeLinecap="round" />
            <line x1="148" y1="102" x2="174" y2="142" stroke={bodyStroke} strokeWidth="6.5" strokeLinecap="round" />
            {/* Torso curling */}
            <line x1={hipX} y1={hipY} x2={shoulderX} y2={shoulderY} stroke={bodyStroke} strokeWidth="10" strokeLinecap="round" />
            <ellipse
              cx={(hipX + shoulderX) / 2 + 2}
              cy={(hipY + shoulderY) / 2 - 4}
              rx="10"
              ry="6"
              fill={highlight}
            />
            <circle cx={shoulderX - 10} cy={shoulderY - 8} r="9" fill={bodyDark} stroke={aura} strokeWidth="2" />
            <line x1={shoulderX} y1={shoulderY} x2={shoulderX + 16} y2={shoulderY - 12} stroke={bodyStroke} strokeWidth="5" strokeLinecap="round" />
          </g>
        );
      }
    }
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative rounded-2xl border border-[#1B1E26] bg-[#030406] overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-3 pt-2.5 pb-1">
          <span className="text-[11px] font-extrabold text-[#38BDF8] truncate">
            {meta.patternTitle}
          </span>
          <span className="text-[10px] font-bold text-[#FACC15] px-2 py-0.5 rounded-md bg-[#0A0B0F] border border-[#1B1E26] whitespace-nowrap">
            {phaseText}
          </span>
        </div>

        <svg
          viewBox="0 0 240 165"
          aria-label={`Animación de técnica: ${exercise?.name || muscle}`}
          className="w-full max-h-[205px] block"
        >
          <defs>
            <radialGradient id="exStageGlow" cx="50%" cy="55%" r="55%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#030406" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="0" y="0" width="240" height="165" fill="url(#exStageGlow)" />
          {renderAnimatedScene()}
        </svg>

        <div className="px-3 py-2 border-t border-[#1B1E26] bg-[#07080B] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              className="min-h-[30px] px-2.5 rounded-lg bg-[#101218] border border-[#1B1E26] hover:border-[#38BDF8] text-[11px] font-bold text-[#F1F5F9] inline-flex items-center gap-1"
            >
              {playing ? (
                <>
                  <Pause className="w-3 h-3 text-[#38BDF8]" />
                  Pausar
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 text-[#22C55E]" />
                  Reproducir
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSlowMode((v) => !v)}
              className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 ${
                slowMode
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8]/50 text-[#38BDF8]'
                  : 'bg-[#101218] border-[#1B1E26] text-[#94A3B8]'
              }`}
            >
              <RotateCcw className="w-3 h-3" />
              {slowMode ? 'Lento 0.6×' : 'Normal 1×'}
            </button>
          </div>
          <span className="text-[11px] font-bold text-[#94A3B8] tabular-nums">
            ⏱️ {meta.tempoLabel}
          </span>
        </div>
      </div>

      <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-3 py-2 text-xs text-[#CBD5E1]">
        <span className="font-extrabold text-[#22C55E]">Postura: </span>
        {meta.postureTip}
      </div>
    </div>
  );
}
