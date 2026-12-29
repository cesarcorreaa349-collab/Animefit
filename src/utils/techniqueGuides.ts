import type { ExerciseDef } from '../types/animefit';

export interface ExerciseTechniqueGuide {
  setup: string;
  breathing: string;
  execution: string;
  mistakes: string[];
}

function normalize(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const SPECIFIC_GUIDES: Array<{
  match: RegExp;
  guide: ExerciseTechniqueGuide;
}> = [
  {
    match: /press.*banca|bench\s*press/,
    guide: {
      setup: 'Retrae y deprime las escápulas contra el banco, pies firmes empujando el suelo (leg drive) y ligero arco torácico natural.',
      breathing: 'Toma aire profundo arriba, activa el abdomen (bracing), mantén la presión al bajar y exhala fuerte al pasar el punto difícil.',
      execution: 'Baja la barra controlada hasta la línea media del pecho con codos a ~45°–60° y empuja hacia arriba y ligeramente hacia atrás.',
      mistakes: [
        'Abrir los codos a 90° sobrecargando los hombros.',
        'Rebotar la barra en el pecho o despegar la cadera del banco.',
        'Perder la retracción escapular al bloquear arriba.',
      ],
    },
  },
  {
    match: /sentadilla|back\s*squat|front\s*squat|squat/,
    guide: {
      setup: 'Pies al ancho de hombros (o algo más) con puntas ligeramente hacia afuera; barra apoyada firme sobre trapecios y mirada neutra.',
      breathing: 'Inhala hacia la barriga 360° arriba (Valsalva), bloquea el tronco antes de flexionar cadera y exhala al completar la subida.',
      execution: 'Baja rompiendo cadera y rodillas a la vez, manteniendo rodillas alineadas con las puntas de los pies y peso repartido en todo el pie.',
      mistakes: [
        'Dejar que las rodillas colapsen hacia adentro (valgo).',
        'Levantar los talones o redondear la zona lumbar abajo.',
        'Hacer "buenos días" subiendo la cadera mucho antes que el pecho.',
      ],
    },
  },
  {
    match: /peso\s*muerto\s*rumano|rdl|stiff/,
    guide: {
      setup: 'Barra pegada a los muslos, rodillas semidesbloqueadas pero fijas, pecho alto y escápulas apretadas como sosteniendo naranjas en las axilas.',
      breathing: 'Inhala y bloquea el core arriba antes de empujar la cadera atrás; exhala al volver a extender completamente.',
      execution: 'Bisagra pura de cadera: empuja el glúteo atrás deslizando la barra pegada a las piernas hasta sentir máximo estiramiento femoral.',
      mistakes: [
        'Flexionar de más las rodillas convirtiéndolo en sentadilla.',
        'Alejar la barra del cuerpo aumentando la tensión lumbar.',
        'Hiperextender la espalda baja al llegar arriba.',
      ],
    },
  },
  {
    match: /peso\s*muerto|deadlift/,
    guide: {
      setup: 'Barra sobre la mitad del pie, espinillas cerca de la barra, agarre firme y "saca la holgura" tirando suavemente antes de despegar.',
      breathing: 'Toma aire profundo llenando el cinturón abdominal, compacta dorsales y mantén el aire hasta bloquear rodillas y cadera.',
      execution: 'Empuja el suelo con las piernas al inicio y luego lleva la cadera hacia la barra manteniendo la columna neutra en todo momento.',
      mistakes: [
        'Tirar de golpe (tironazo) en lugar de eliminar la holgura primero.',
        'Redondear la espalda baja desde el suelo.',
        'Mirar hacia arriba o alejar la barra de las espinillas.',
      ],
    },
  },
  {
    match: /press\s*militar|overhead\s*press|ohp|press.*hombro/,
    guide: {
      setup: 'Agarre ligeramente más ancho que los hombros, antebrazos verticales, glúteos y abdomen apretados desde antes de sacar la barra.',
      breathing: 'Inhala y aprieta el abdomen abajo; empuja con aire retenido y exhala arriba al alinear la barra sobre los hombros.',
      execution: 'Sube la barra en línea recta retirando ligeramente la cabeza atrás y vuelve a adelantarla bajo la barra al bloquear arriba.',
      mistakes: [
        'Arquear exageradamente la lumbar para empujar más peso.',
        'Dejar las muñecas dobladas hacia atrás.',
        'Empujar la barra demasiado por delante de la cara.',
      ],
    },
  },
  {
    match: /hip\s*thrust|empuje\s*de\s*cadera/,
    guide: {
      setup: 'Escápulas apoyadas en el borde del banco, tibias verticales arriba, barbilla recogida y mirada fija al frente.',
      breathing: 'Inhala abajo, bloquea el abdomen y exhala fuerte arriba mientras aprietas glúteos 1 segundo en la contracción.',
      execution: 'Empuja con los talones haciendo retroversión pélvica arriba sin arquear la espalda baja.',
      mistakes: [
        'Mirar al techo hiperextendiendo cuello y zona lumbar.',
        'Colocar los pies demasiado lejos (se lo lleva el femoral) o muy cerca.',
        'No completar el bloqueo ni pausar arriba.',
      ],
    },
  },
  {
    match: /dominada|pull[\s-]*up|jalon|lat\s*pull/,
    guide: {
      setup: 'Manos un poco más anchas que los hombros, cuerpo largo (o muslos firmes en polea) y hombros lejos de las orejas al iniciar.',
      breathing: 'Inhala arriba al estirarte y exhala al llevar el pecho hacia la barra o llevar la barra al pecho alto.',
      execution: 'Inicia el tirón deprimiendo las escápulas y lleva los codos hacia los bolsillos traseros con pausa breve abajo.',
      mistakes: [
        'Encoger los hombros hacia las orejas en la parte alta.',
        'Tirar solo con los bíceps balanceando el tronco.',
        'Recortar el recorrido sin estirar el dorsal arriba.',
      ],
    },
  },
  {
    match: /remo|pendlay|row/,
    guide: {
      setup: 'Espalda neutra y estable, pecho orgulloso, hombros lejos de las orejas y cadera fija (o pecho apoyado si es máquina).',
      breathing: 'Inhala mientras extiendes los brazos con control y exhala al juntar las escápulas y traer el peso hacia la cadera/abdomen.',
      execution: 'Conduce el movimiento con los codos pegados o a ~45°, apretando la espalda 1 segundo en el pico antes de bajar lento.',
      mistakes: [
        'Balancear el torso (impulso lumbar) para mover más carga.',
        'Tirar demasiado alto hacia el cuello activando solo el trapecio.',
        'Soltar el peso sin controlar la bajada.',
      ],
    },
  },
  {
    match: /fondo|dip/,
    guide: {
      setup: 'Hombros firmes hacia abajo (no hundas el cuello), codos controlados y torso levemente inclinado si buscas más pecho.',
      breathing: 'Inhala al descender hasta que el hombro baje de forma cómoda (~90° de codo) y exhala al extender arriba.',
      execution: 'Mantén control absoluto en la bajada de 2 segundos y empuja sin dejar que los hombros rueden hacia adelante.',
      mistakes: [
        'Bajar demasiado rápido perdiendo estabilidad en el hombro.',
        'Encoger los hombros al empujar arriba.',
        'Patear o balancear las piernas para subir.',
      ],
    },
  },
  {
    match: /prensa|leg\s*press/,
    guide: {
      setup: 'Cadera y espalda baja completamente pegadas al respaldo; pies firmes al ancho de hombros (más altos enfatizan glúteo/femoral).',
      breathing: 'Inhala antes de bajar la plataforma y exhala al empujar con toda la planta del pie evitando bloquear de golpe las rodillas.',
      execution: 'Desciende controlado hasta el máximo rango en el que el glúteo NO se despegue del asiento.',
      mistakes: [
        'Levantar la pelvis del asiento al bajar demasiado.',
        'Hiperextender o trabar violentamente las rodillas arriba.',
        'Empujar solo con las puntas de los pies.',
      ],
    },
  },
  {
    match: /curl|bicep/,
    guide: {
      setup: 'Codos fijos ligeramente al frente o pegados al costado, muñecas neutras y abdomen firme.',
      breathing: 'Inhala al estirar completamente los brazos y exhala al subir controlando el pico de contracción.',
      execution: 'Flexiona únicamente el codo, pausa 1 segundo arriba apretando el bíceps y baja en 2–3 segundos.',
      mistakes: [
        'Balancear la espalda baja para iniciar la repetición.',
        'Adelantar excesivamente el codo usando el hombro frontal.',
        'Dejar caer el peso sin extender el brazo abajo.',
      ],
    },
  },
  {
    match: /elevacion.*lateral|vuelos|lateral\s*raise/,
    guide: {
      setup: 'Torso ligeramente inclinado hacia adelante, codos suaves y hombros relajados hacia abajo.',
      breathing: 'Inhala abajo y exhala al elevar los brazos en el plano escapular (unos 20°–30° por delante del cuerpo).',
      execution: 'Piensa en empujar las paredes hacia afuera hasta la altura de los hombros y baja despacio manteniendo tensión.',
      mistakes: [
        'Encoger el trapecio desde el inicio del movimiento.',
        'Balancear el tronco o usar mancuernas demasiado pesadas.',
        'Subir con la mano por encima del codo girando de más el hombro.',
      ],
    },
  },
  {
    match: /face\s*pull/,
    guide: {
      setup: 'Polea a la altura de los ojos o frente, agarre neutro con cuerda y un paso atrás para mantener tensión continua.',
      breathing: 'Inhala al extender brazos hacia la polea y exhala al separar la cuerda hacia las orejas/sienes.',
      execution: 'Lleva los codos altos y realiza rotación externa al final apretando deltoides posterior y espalda alta 1 segundo.',
      mistakes: [
        'Echar el peso del cuerpo hacia atrás.',
        'Tirar con el cuello tenso hacia el pecho en lugar de la cara.',
        'Olvidar la rotación externa de los antebrazos.',
      ],
    },
  },
  {
    match: /plancha|plank|crunch|abdom/,
    guide: {
      setup: 'Pelvis en ligera retroversión (glúteos activos), costillas bajas y cuello alineado con la columna.',
      breathing: 'Respiración corta y controlada manteniendo siempre el abdomen compacto (como preparándote para recibir un golpe suave).',
      execution: 'Mantén tensión continua en la zona media evitando que la espalda baja se hunda o que el cuello tire hacia arriba.',
      mistakes: [
        'Dejar caer la cadera arqueando la lumbar.',
        'Aguantar la respiración poniéndote rígido.',
        'Jalar de la nuca con las manos en los crunch.',
      ],
    },
  },
];

const MUSCLE_FALLBACK_GUIDES: Record<string, ExerciseTechniqueGuide> = {
  Pecho: {
    setup: 'Escápulas retraídas y deprimidas contra el banco o respaldo; pies firmes para estabilizar todo el cuerpo.',
    breathing: 'Inhala y compacta el abdomen durante la fase de apertura/bajada; exhala al juntar o empujar el peso.',
    execution: 'Recorrido controlado de 2–3 s en bajada, estiramiento cómodo sin dolor articular y contracción firme sin chocar.',
    mistakes: [
      'Adelantar los hombros perdiendo el enfoque en el pectoral.',
      'Rebotar en el punto de máximo estiramiento.',
      'No controlar el descenso.',
    ],
  },
  Espalda: {
    setup: 'Columna neutra, pecho alto y hombros lejos de las orejas desde la primera repetición.',
    breathing: 'Inhala al estirar el dorsal y exhala al acercar los codos hacia el torso o la cadera.',
    execution: 'Inicia moviendo las escápulas y tira desde los codos, manteniendo 1 segundo de contracción arriba.',
    mistakes: [
      'Tirar solo con los brazos y muñecas dobladas.',
      'Balancear el tronco para mover más carga.',
      'Acortar el estiramiento final.',
    ],
  },
  Piernas: {
    setup: 'Pies bien plantados repartiendo el apoyo entre talón, metatarso y dedo gordo; abdomen firme antes de bajar.',
    breathing: 'Toma aire profundo al iniciar el descenso, mantén firme el tronco abajo y exhala al superar la parte dura.',
    execution: 'Alinea rodillas con la punta de los pies y controla el rango completo sin rebotar en el fondo.',
    mistakes: [
      'Colapsar las rodillas hacia adentro (valgo).',
      'Despegar los talones o la pelvis del soporte.',
      'Acortar la profundidad por exceso de peso.',
    ],
  },
  'Glúteo': {
    setup: 'Activa el abdomen y evita hiperextender la zona lumbar antes de empezar cada repetición.',
    breathing: 'Inhala al estirar el glúteo y exhala al extender la cadera apretando firme en el punto máximo.',
    execution: 'Busca conexión mente-músculo con una pausa de 1 segundo arriba y bajada lenta y controlada.',
    mistakes: [
      'Usar la espalda baja en lugar de la cadera.',
      'Hacer repeticiones rápidas sin pausa de contracción.',
      'Perder la alineación pélvica.',
    ],
  },
  Hombros: {
    setup: 'Core estable, hombros lejos de las orejas y movimiento guiado dentro de un plano cómodo (ligeramente frontal).',
    breathing: 'Inhala al controlar el descenso y exhala al empujar o elevar el peso hasta la línea objetivo.',
    execution: 'Prioriza control y tensión continua sobre el peso máximo; baja siempre en 2–3 segundos.',
    mistakes: [
      'Compensar balanceando la espalda baja.',
      'Encoger el cuello activando demasiado el trapecio.',
      'Bajar de golpe sin control excéntrico.',
    ],
  },
  'Bíceps': {
    setup: 'Codos estables sin balancear el hombro; muñecas firmes y alineadas con el antebrazo.',
    breathing: 'Inhala al extender completamente y exhala al flexionar buscando el pico de contracción.',
    execution: 'Extensión completa controlada abajo, subida fluida y pausa breve apretando el bíceps.',
    mistakes: [
      'Usar impulso de cadera o espalda.',
      'Acortar el recorrido dejando el brazo medio flexionado.',
      'Soltar la bajada rápido.',
    ],
  },
  'Tríceps': {
    setup: 'Codos fijos apuntando en la misma dirección y hombros firmes hacia abajo durante todo el movimiento.',
    breathing: 'Inhala al flexionar el codo detrás o frente a ti y exhala al extender por completo.',
    execution: 'Mantén la parte superior del brazo quieta para que todo el trabajo caiga en el tríceps.',
    mistakes: [
      'Abrir o mover los codos hacia adelante y atrás.',
      'Encoger los hombros usando el peso del cuerpo.',
      'No bloquear suavemente al final del recorrido.',
    ],
  },
  Abdomen: {
    setup: 'Pelvis neutral o en ligera retroversión y costillas conectadas con la cadera.',
    breathing: 'Exhala suave y largo al acortar el abdomen; inhala sin perder por completo la tensión.',
    execution: 'Prioriza control, postura y tiempo bajo tensión sobre velocidad o repeticiones vacías.',
    mistakes: [
      'Tirar del cuello con las manos.',
      'Dejar que la zona lumbar se despegue o se hunda.',
      'Moverse con inercia.',
    ],
  },
};

export function getExerciseTechniqueGuide(
  ex: Pick<ExerciseDef, 'name' | 'muscle' | 'isCardio'>
): ExerciseTechniqueGuide {
  if (ex.isCardio) {
    return {
      setup: 'Ajusta zancada/sillín o postura erguida con hombros relajados y mirada al frente.',
      breathing: 'Respira de forma rítmica y nasal/mixta acorde al esfuerzo (2–3 pasos por inhalación/exhalación).',
      execution: 'Mantén un ritmo sostenible según tu objetivo (Zona 2 para base aeróbica o intervalos cortos para potencia).',
      mistakes: [
        'Agarrarte fuerte de los pasamanos quitando carga real.',
        'Encorvar la espalda mirando siempre hacia abajo.',
        'Arrancar demasiado rápido sin calentamiento previo.',
      ],
    };
  }

  const normName = normalize(ex.name);
  for (const item of SPECIFIC_GUIDES) {
    if (item.match.test(normName)) {
      return item.guide;
    }
  }

  return (
    MUSCLE_FALLBACK_GUIDES[ex.muscle] || {
      setup: 'Coloca el cuerpo estable, columna neutra y agarre cómodo antes de iniciar la serie.',
      breathing: 'Inhala controlando la bajada (excéntrica 2 s) y exhala con fuerza al empujar o jalar.',
      execution: 'Usa un rango completo, sin tirones ni rebotes, priorizando la calidad de cada repetición.',
      mistakes: [
        'Usar más peso del que puedes controlar técnicamente.',
        'Acortar el recorrido o rebotar abajo.',
        'Perder la tensión del abdomen durante el esfuerzo.',
      ],
    }
  );
}
