import type { CharacterGender } from '../types/animefit';

export interface RosterVoiceSpec {
  pitch: number;
  rate: number;
  timbreFreqHz: number;
  gender: CharacterGender;
  intro: string;
  charge: string;
  crit: string;
  ko: string;
  victory: string;
  clash: string;
  evolution: string;
}

/**
 * Original synthesized voice tuning (pitch/speed/timbre/lines) for every character in the roster.
 * Uses browser speechSynthesis — no copyrighted anime actor audio recordings.
 */
export const ROSTER_VOICE_SPECS: Record<string, RosterVoiceSpec> = {
  // DRAGON BALL
  goku: { pitch: 1.1, rate: 1.16, timbreFreqHz: 315, gender: 'M', intro: '¡Qué emoción! ¡Dalo todo!', charge: '¡Ahhh! ¡Más ki!', crit: '¡Qué buen golpe!', ko: '¡Qué gran pelea!', victory: '¡Estuvo increíble! ¡Entrenemos otra vez!', clash: '¡No voy a perder!', evolution: '¡Superando mis límites!' },
  vegeta: { pitch: 0.85, rate: 1.12, timbreFreqHz: 195, gender: 'M', intro: '¡No me hagas perder el tiempo!', charge: '¡Contempla mi verdadero poder!', crit: '¡Demasiado lento!', ko: '¡Se acabó!', victory: '¡Yo siempre soy el número uno!', clash: '¡Inclínate ante mi poder!', evolution: '¡Soy el príncipe guerrero!' },
  gohan: { pitch: 1.14, rate: 1.14, timbreFreqHz: 325, gender: 'M', intro: '¡No me rendiré!', charge: '¡Libero todo mi poder!', crit: '¡Ahora!', ko: '¡Terminó!', victory: '¡Lo logramos!', clash: '¡Con todas mis fuerzas!', evolution: '¡Ya no me contengo!' },
  piccolo: { pitch: 0.78, rate: 1.0, timbreFreqHz: 165, gender: 'M', intro: 'Concéntrate y mantén la guardia.', charge: '¡Reuniendo energía!', crit: '¡Punto débil!', ko: 'Terminaste.', victory: 'La disciplina siempre vence.', clash: '¡No retrocederé!', evolution: '¡Despertar de poder!' },
  trunks: { pitch: 0.98, rate: 1.16, timbreFreqHz: 255, gender: 'M', intro: '¡Acabaré esto rápido!', charge: '¡Por el futuro!', crit: '¡Corte directo!', ko: 'Misión cumplida.', victory: 'El futuro está a salvo.', clash: '¡No fallaré!', evolution: '¡Poder al máximo!' },
  freezer: { pitch: 1.24, rate: 1.02, timbreFreqHz: 370, gender: 'M', intro: 'Qué rival tan entretenido.', charge: 'Solo un pequeño porcentaje.', crit: '¡Qué delicioso!', ko: 'Fin del espectáculo.', victory: 'Nadie iguala mi elegancia.', clash: '¡Insolente!', evolution: '¡Contempla mi forma perfecta!' },
  cell: { pitch: 0.88, rate: 1.0, timbreFreqHz: 205, gender: 'M', intro: 'Veamos si estás a mi altura.', charge: 'Mi energía es perfecta.', crit: '¡Impecable!', ko: 'Tal como calculé.', victory: 'La perfección no pierde.', clash: '¡Inútil!', evolution: '¡Nivel superior!' },
  buu: { pitch: 1.28, rate: 1.06, timbreFreqHz: 380, gender: 'M', intro: '¡Vamos a jugar!', charge: '¡Buu más fuerte!', crit: '¡Toma esto!', ko: '¡Listo!', victory: '¡Gané! ¿Ahora qué sigue?', clash: '¡Grrrr!', evolution: '¡Más energía!' },
  broly: { pitch: 0.7, rate: 1.02, timbreFreqHz: 140, gender: 'M', intro: '¡Grrrr! ¡A pelear!', charge: '¡Mi poder desborda!', crit: '¡Fuera de mi camino!', ko: '¡Se terminó!', victory: '¡Nadie me detiene!', clash: '¡Raaaagh!', evolution: '¡Poder legendario!' },
  krilin: { pitch: 1.16, rate: 1.15, timbreFreqHz: 335, gender: 'M', intro: '¡Daré todo lo que tengo!', charge: '¡Concentrando ki!', crit: '¡Bien conectado!', ko: '¡Sí, lo logré!', victory: '¡La práctica rinde frutos!', clash: '¡No me subestimes!', evolution: '¡A todo ritmo!' },
  tenshinhan: { pitch: 0.9, rate: 1.08, timbreFreqHz: 215, gender: 'M', intro: 'En guardia.', charge: '¡Elevando espíritu!', crit: '¡Justo en el blanco!', ko: 'Combate cerrado.', victory: 'Mente fría y técnica limpia.', clash: '¡Aguanta esto!', evolution: '¡Máxima concentración!' },
  roshi: { pitch: 0.82, rate: 0.94, timbreFreqHz: 185, gender: 'M', intro: '¡Aún tengo mucha fuerza!', charge: '¡Respiración profunda!', crit: '¡Buen truco!', ko: 'La experiencia pesa.', victory: '¡Entrena duro y come bien!', clash: '¡Escuela Tortuga!', evolution: '¡Modo serio!' },
  a17: { pitch: 0.96, rate: 1.06, timbreFreqHz: 245, gender: 'M', intro: 'Hagamos esto interesante.', charge: 'Energía ilimitada lista.', crit: 'Limpio.', ko: 'Se acabó el tiempo.', victory: 'Buen entrenamiento.', clash: '¡Choque de energía!', evolution: 'Salida al máximo.' },
  hit: { pitch: 0.76, rate: 0.95, timbreFreqHz: 155, gender: 'M', intro: 'El tiempo ya corre.', charge: 'Aumentando salto.', crit: 'No lo viste venir.', ko: 'Trabajo terminado.', victory: 'Sigo mejorando.', clash: '¡Muy lento!', evolution: 'Salto perfeccionado.' },

  // NARUTO
  naruto: { pitch: 1.13, rate: 1.2, timbreFreqHz: 330, gender: 'M', intro: '¡De veras! ¡No perderé!', charge: '¡Concentrando chakra!', crit: '¡Aquí voy!', ko: '¡Lo hice!', victory: '¡Nunca retrocedo a mi palabra!', clash: '¡Con todo mi chakra!', evolution: '¡Mi camino ninja!' },
  sasuke: { pitch: 0.88, rate: 1.05, timbreFreqHz: 205, gender: 'M', intro: 'Muéstrame qué tienes.', charge: 'Enfocando chakra.', crit: 'Patético.', ko: 'Fin.', victory: 'Eso fue sencillo.', clash: '¡No escaparás!', evolution: 'Despertar ocular.' },
  sakura: { pitch: 1.18, rate: 1.14, timbreFreqHz: 385, gender: 'F', intro: '¡Aquí estoy yo!', charge: '¡Control total de chakra!', crit: '¡Shannaro!', ko: '¡Victoria!', victory: '¡Nunca subestimes mi fuerza!', clash: '¡No retrocedo!', evolution: '¡Fuerza desatada!' },
  kakashi: { pitch: 0.86, rate: 1.0, timbreFreqHz: 195, gender: 'M', intro: 'Bueno, empecemos.', charge: 'Preparando técnica.', crit: 'Buen intento.', ko: 'Terminamos por hoy.', victory: 'La táctica gana peleas.', clash: '¡No está mal!', evolution: 'Hora de ponerse serio.' },
  rocklee: { pitch: 1.12, rate: 1.24, timbreFreqHz: 325, gender: 'M', intro: '¡Que arda la juventud!', charge: '¡Más velocidad!', crit: '¡Impacto puro!', ko: '¡Victoria del esfuerzo!', victory: '¡Mil sentadillas para celebrar!', clash: '¡A toda potencia!', evolution: '¡Abriendo puertas!' },
  guy: { pitch: 0.92, rate: 1.22, timbreFreqHz: 225, gender: 'M', intro: '¡El poder de la juventud!', charge: '¡Sin límites!', crit: '¡Golpe dinámico!', ko: '¡Explosivo!', victory: '¡Gran combate, rival!', clash: '¡Con todo!', evolution: '¡Furia esmeralda!' },
  gaara: { pitch: 0.84, rate: 0.95, timbreFreqHz: 185, gender: 'M', intro: 'La arena me protege.', charge: 'Alzando defensa.', crit: 'Atrapado.', ko: 'Se acabó.', victory: 'Solo busco mejorar.', clash: '¡No pasarás!', evolution: 'Escudo absoluto.' },
  itachi: { pitch: 0.82, rate: 0.96, timbreFreqHz: 175, gender: 'M', intro: 'Ya caíste en mi ritmo.', charge: 'Mirada fija.', crit: 'Calculado.', ko: 'Descanse.', victory: 'La calma domina el duelo.', clash: '¡Ilusión!', evolution: 'Técnica prohibida.' },
  minato: { pitch: 0.98, rate: 1.16, timbreFreqHz: 260, gender: 'M', intro: 'En un destello.', charge: 'Marcando objetivo.', crit: '¡Velocidad máxima!', ko: 'Fue rápido.', victory: 'Siempre protejo a los míos.', clash: '¡Relámpago!', evolution: '¡Acelerando!' },
  jiraiya: { pitch: 0.8, rate: 1.06, timbreFreqHz: 175, gender: 'M', intro: '¡El sabio ha llegado!', charge: '¡Energía natural!', crit: '¡Gran golpe!', ko: '¡Excelente material!', victory: '¡Escribiré sobre esto!', clash: '¡Vamos!', evolution: '¡Modo sabio!' },
  tsunade: { pitch: 1.05, rate: 1.06, timbreFreqHz: 345, gender: 'F', intro: '¡No me hagas enojar!', charge: '¡Acumulando fuerza!', crit: '¡Toma esto!', ko: '¡Fuera!', victory: '¡La fuerza bruta manda!', clash: '¡Aguanta!', evolution: '¡Sello liberado!' },
  shikamaru: { pitch: 0.88, rate: 0.92, timbreFreqHz: 200, gender: 'M', intro: 'Qué fastidio... empecemos.', charge: 'Calculando jugada.', crit: 'Jaque.', ko: 'Todo salió según el plan.', victory: 'Hora de descansar.', clash: 'Interesante.', evolution: 'Estrategia lista.' },
  neji: { pitch: 0.92, rate: 1.04, timbreFreqHz: 220, gender: 'M', intro: 'Tu postura tiene huecos.', charge: 'Flujo perfecto.', crit: '¡Sesenta y cuatro!', ko: 'Cerrado.', victory: 'La precisión decide.', clash: '¡Inquebrantable!', evolution: 'Defensa absoluta.' },
  madara: { pitch: 0.74, rate: 0.94, timbreFreqHz: 150, gender: 'M', intro: '¿Quieres bailar conmigo?', charge: 'Siente este peso.', crit: '¡Débil!', ko: '¿Eso es todo?', victory: 'Solo yo decido el ritmo.', clash: '¡Muéstrame más!', evolution: '¡Verdadero poder!' },
  obito: { pitch: 0.84, rate: 1.0, timbreFreqHz: 190, gender: 'M', intro: 'Nadie me tocará.', charge: 'Concentrando vacío.', crit: '¡Inútil!', ko: 'Terminó.', victory: 'El plan continúa.', clash: '¡No me detienes!', evolution: 'Siguiente fase.' },

  // ONE PIECE
  luffy: { pitch: 1.16, rate: 1.18, timbreFreqHz: 345, gender: 'M', intro: '¡Voy a ganar esta pelea!', charge: '¡A toda marcha!', crit: '¡Toma esto!', ko: '¡Gané!', victory: '¡Shishishi! ¡Estuvo genial!', clash: '¡No pienso ceder!', evolution: '¡Esto se puso bueno!' },
  zoro: { pitch: 0.8, rate: 1.0, timbreFreqHz: 170, gender: 'M', intro: 'Más te vale aguantar.', charge: 'Afilando espíritu.', crit: '¡Corte limpio!', ko: 'Siguiente.', victory: 'No perderé nunca más.', clash: '¡No retrocederé!', evolution: '¡Estilo definitivo!' },
  sanji: { pitch: 0.96, rate: 1.14, timbreFreqHz: 245, gender: 'M', intro: '¡El plato principal va caliente!', charge: '¡Encendiendo llama!', crit: '¡Bien servido!', ko: '¡Buen provecho!', victory: 'La cocina y el combate exigen fuego.', clash: '¡A toda llama!', evolution: '¡Temperatura máxima!' },
  nami: { pitch: 1.2, rate: 1.15, timbreFreqHz: 395, gender: 'F', intro: '¡Se acerca tormenta!', charge: '¡Cargando nubes!', crit: '¡Descarga!', ko: '¡Despejado!', victory: '¡Me debes un tesoro!', clash: '¡Tormenta total!', evolution: '¡Clima extremo!' },
  usopp: { pitch: 1.1, rate: 1.16, timbreFreqHz: 300, gender: 'M', intro: '¡Soy el tirador legendario!', charge: '¡Apuntando firme!', crit: '¡En el centro!', ko: '¡Lo logré!', victory: '¡Otra hazaña para mi historia!', clash: '¡No tiemblo!', evolution: '¡Puntería divina!' },
  chopper: { pitch: 1.38, rate: 1.18, timbreFreqHz: 430, gender: 'M', intro: '¡No te rías de mí!', charge: '¡Transformando!', crit: '¡Golpe pesado!', ko: '¡Uf, ganamos!', victory: '¡Los elogios no me hacen feliz!', clash: '¡Voy con todo!', evolution: '¡Máxima forma!' },
  robin: { pitch: 1.02, rate: 0.96, timbreFreqHz: 325, gender: 'F', intro: 'Que florezca el combate.', charge: 'Concentrando calma.', crit: 'Qué descuido.', ko: 'Se acabó.', victory: 'Un resultado elegante.', clash: 'No te muevas.', evolution: 'Florecer total.' },
  franky: { pitch: 0.78, rate: 1.12, timbreFreqHz: 165, gender: 'M', intro: '¡SÚPER listo para pelear!', charge: '¡Recargando energía!', crit: '¡SÚPER impacto!', ko: '¡Totalmente genial!', victory: '¡Una victoria SÚPER!', clash: '¡A toda máquina!', evolution: '¡Modo blindado!' },
  brook: { pitch: 1.06, rate: 1.14, timbreFreqHz: 280, gender: 'M', intro: '¡Yohohoho! ¡A tocar!', charge: '¡Ritmo helado!', crit: '¡Nota aguda!', ko: '¡Solo un bis!', victory: '¡Que siga la música!', clash: '¡Al compás!', evolution: '¡Alma encendida!' },
  jinbe: { pitch: 0.72, rate: 0.96, timbreFreqHz: 145, gender: 'M', intro: 'Mantén firme tu marea.', charge: 'Flujo profundo.', crit: '¡Impacto de ola!', ko: 'Calma total.', victory: 'Honor y constancia.', clash: '¡No cederé!', evolution: 'Corriente máxima.' },
  law: { pitch: 0.88, rate: 1.02, timbreFreqHz: 205, gender: 'M', intro: 'Entraste en mi zona.', charge: 'Preparando táctica.', crit: 'Preciso.', ko: 'Operación cerrada.', victory: 'Todo bajo control.', clash: '¡Cambio!', evolution: 'Técnica despertada.' },
  ace: { pitch: 0.96, rate: 1.12, timbreFreqHz: 245, gender: 'M', intro: '¡Vamos a encender esto!', charge: '¡Fuego al máximo!', crit: '¡Arde!', ko: '¡Buen duelo!', victory: '¡Mi llama no se apaga!', clash: '¡Sin retroceder!', evolution: '¡Llamarada total!' },
  shanks: { pitch: 0.82, rate: 1.0, timbreFreqHz: 180, gender: 'M', intro: 'No hace falta exagerar.', charge: 'Presión real.', crit: 'Directo.', ko: 'Fin de la disputa.', victory: 'Un buen trago para celebrar.', clash: '¡Firme!', evolution: 'Voluntad suprema.' },

  // DEMON SLAYER
  tanjiro: { pitch: 1.06, rate: 1.14, timbreFreqHz: 285, gender: 'M', intro: '¡Controla tu respiración!', charge: '¡Concentración total!', crit: '¡Lo logré!', ko: '¡Gracias por luchar!', victory: '¡Seguiré avanzando!', clash: '¡No me rendiré!', evolution: '¡Danza de fuego!' },
  nezuko: { pitch: 1.28, rate: 1.1, timbreFreqHz: 420, gender: 'F', intro: '¡Mmm! ¡Lista!', charge: '¡Energía intensa!', crit: '¡Impacto!', ko: '¡Bien!', victory: '¡Protegiendo a los míos!', clash: '¡Mmm-hmmm!', evolution: '¡Fuerza despierta!' },
  zenitsu: { pitch: 1.24, rate: 1.24, timbreFreqHz: 375, gender: 'M', intro: '¡Ay no, aquí vamos!', charge: '¡Un solo enfoque!', crit: '¡Destello!', ko: '¿Ya gané?', victory: '¡Increíble velocidad!', clash: '¡Rayo total!', evolution: '¡Velocidad divina!' },
  inosuke: { pitch: 0.94, rate: 1.24, timbreFreqHz: 235, gender: 'M', intro: '¡Arrodíllate ante el rey!', charge: '¡Carga salvaje!', crit: '¡Toma!', ko: '¡Soy el más fuerte!', victory: '¡Nadie me alcanza!', clash: '¡Asalto total!', evolution: '¡Instinto al máximo!' },
  giyu: { pitch: 0.84, rate: 0.96, timbreFreqHz: 185, gender: 'M', intro: 'Sé firme.', charge: 'Agua serena.', crit: 'Preciso.', ko: 'Terminó.', victory: 'La calma vence.', clash: 'Sin dudar.', evolution: 'Postura final.' },
  rengoku: { pitch: 0.94, rate: 1.18, timbreFreqHz: 235, gender: 'M', intro: '¡Enciende tu corazón!', charge: '¡Llama imparable!', crit: '¡Magnífico!', ko: '¡Cumplí mi deber!', victory: '¡Sigue adelante con orgullo!', clash: '¡Arde!', evolution: '¡Espíritu ardiente!' },
  tengen: { pitch: 0.88, rate: 1.14, timbreFreqHz: 210, gender: 'M', intro: '¡Hagámoslo extravagante!', charge: '¡Al ritmo perfecto!', crit: '¡Brillante!', ko: '¡Espectacular!', victory: '¡Una victoria con estilo!', clash: '¡Con ritmo!', evolution: '¡Partitura lista!' },
  muichiro: { pitch: 1.12, rate: 0.98, timbreFreqHz: 310, gender: 'M', intro: '¿De qué hablábamos?', charge: 'Niebla espesa.', crit: 'Justo ahí.', ko: 'Listo.', victory: 'Ya lo olvidé.', clash: 'No tan rápido.', evolution: 'Mente despejada.' },
  mitsuri: { pitch: 1.26, rate: 1.18, timbreFreqHz: 415, gender: 'F', intro: '¡Qué emoción pelear contigo!', charge: '¡Energía a mil!', crit: '¡Sííí!', ko: '¡Lo logramos!', victory: '¡Qué gran duelo!', clash: '¡Con todo!', evolution: '¡Látigo veloz!' },
  shinobu: { pitch: 1.16, rate: 1.04, timbreFreqHz: 390, gender: 'F', intro: 'Vayamos con calma.', charge: 'Sonrisa lista.', crit: 'Qué lástima.', ko: 'Dulces sueños.', victory: 'La técnica vence a la fuerza.', clash: '¡Más rápido!', evolution: 'Danza ligera.' },
  sanemi: { pitch: 0.86, rate: 1.18, timbreFreqHz: 195, gender: 'M', intro: '¡Ven aquí de una vez!', charge: '¡Viento cortante!', crit: '¡Toma eso!', ko: '¡Fuera!', victory: '¡Eso es todo!', clash: '¡No cedo!', evolution: '¡Tifón!' },
  gyomei: { pitch: 0.68, rate: 0.9, timbreFreqHz: 132, gender: 'M', intro: 'Que empiece la prueba.', charge: 'Fuerza de montaña.', crit: 'Contundente.', ko: 'En paz.', victory: 'La humildad da poder.', clash: '¡Inamovible!', evolution: 'Roca firme.' },

  // JUJUTSU KAISEN
  yuji: { pitch: 1.06, rate: 1.16, timbreFreqHz: 285, gender: 'M', intro: '¡Vamos allá con todo!', charge: '¡Concentrando energía!', crit: '¡Destello!', ko: '¡Bien!', victory: '¡Buen combate, compañero!', clash: '¡No me rindo!', evolution: '¡Ritmo perfecto!' },
  megumi: { pitch: 0.9, rate: 1.02, timbreFreqHz: 215, gender: 'M', intro: 'Invocando sombras.', charge: 'Preparando sello.', crit: 'Atrapado.', ko: 'Se acabó.', victory: 'Mantén la cabeza fría.', clash: '¡Ahora!', evolution: 'Sombras libres.' },
  nobara: { pitch: 1.16, rate: 1.16, timbreFreqHz: 380, gender: 'F', intro: '¡Espero que estés listo!', charge: '¡Afilando postura!', crit: '¡Boom!', ko: '¡Obvio que gané!', victory: '¡Con estilo y fuerza!', clash: '¡Toma!', evolution: '¡Resonancia!' },
  gojo: { pitch: 1.0, rate: 1.08, timbreFreqHz: 270, gender: 'M', intro: 'Tranqui, soy el más fuerte.', charge: '¡Energía al máximo!', crit: 'Qué fácil.', ko: 'Listo.', victory: 'Era obvio que ganaría.', clash: '¡Juguemos un poco!', evolution: '¿Listo para el infinito?' },
  yuta: { pitch: 1.02, rate: 1.08, timbreFreqHz: 265, gender: 'M', intro: 'Protegeré a los míos.', charge: 'Flujo enorme.', crit: '¡Impacto!', ko: 'Terminó.', victory: 'Seguimos adelante.', clash: '¡Todo o nada!', evolution: 'Poder desatado.' },
  maki: { pitch: 1.06, rate: 1.14, timbreFreqHz: 345, gender: 'F', intro: 'No necesito trucos.', charge: 'Postura firme.', crit: '¡Limpio!', ko: 'Siguiente.', victory: 'Fuerza real, sin atajos.', clash: '¡Pruébalo!', evolution: 'Límite roto.' },
  nanami: { pitch: 0.8, rate: 0.96, timbreFreqHz: 175, gender: 'M', intro: 'Resolvamos esto rápido.', charge: 'Punto exacto.', crit: 'Siete a tres.', ko: 'Turno terminado.', victory: 'Hora extra completada.', clash: 'Sin errores.', evolution: 'Tiempo extra.' },
  inumaki: { pitch: 1.02, rate: 1.0, timbreFreqHz: 260, gender: 'M', intro: '¡Salmón! ¡Listo!', charge: '¡Atún!', crit: '¡Alto!', ko: '¡Bonito!', victory: '¡Algas!', clash: '¡Muévete!', evolution: '¡Caviar!' },
  todo: { pitch: 0.78, rate: 1.16, timbreFreqHz: 168, gender: 'M', intro: '¡Dime tu estilo de entreno!', charge: '¡Cinco mil de poder!', crit: '¡Magnífico!', ko: '¡Aplausos!', victory: '¡Eso fue puro arte!', clash: '¡Más fuerte!', evolution: '¡Sin freno!' },
  sukuna: { pitch: 0.76, rate: 0.98, timbreFreqHz: 155, gender: 'M', intro: 'Conoce tu lugar.', charge: 'Siente la presión.', crit: 'Arrodíllate.', ko: 'Aburrido.', victory: 'Nadie iguala mi nivel.', clash: '¡Insignificante!', evolution: 'Qué entretenimiento.' },

  // MY HERO ACADEMIA
  deku: { pitch: 1.14, rate: 1.18, timbreFreqHz: 335, gender: 'M', intro: '¡Más allá del límite!', charge: '¡Controlando el porcentaje!', crit: '¡Full power!', ko: '¡Lo logramos!', victory: '¡Cada día un paso más!', clash: '¡Plus ultra!', evolution: '¡Cien por ciento!' },
  bakugo: { pitch: 0.94, rate: 1.24, timbreFreqHz: 235, gender: 'M', intro: '¡No te pongas en mi camino!', charge: '¡Prepárate para volar!', crit: '¡Explosión!', ko: '¡Muévete!', victory: '¡Soy el número uno!', clash: '¡Aplastaré todo!', evolution: '¡Máxima descarga!' },
  todoroki: { pitch: 0.9, rate: 1.0, timbreFreqHz: 215, gender: 'M', intro: 'Hielo y fuego en equilibrio.', charge: 'Subiendo temperatura.', crit: 'Congelado.', ko: 'Fin del combate.', victory: 'Mi poder es mío.', clash: '¡No cedo!', evolution: 'Fuego liberado.' },
  allmight: { pitch: 0.76, rate: 1.1, timbreFreqHz: 165, gender: 'M', intro: '¡Todo está bien! ¡Ya estoy aquí!', charge: '¡Más allá!', crit: '¡SMASH!', ko: '¡Símbolo de victoria!', victory: '¡Nunca dejes de entrenar!', clash: '¡PLUS ULTRA!', evolution: '¡Poder máximo!' },
  uraraka: { pitch: 1.24, rate: 1.16, timbreFreqHz: 410, gender: 'F', intro: '¡A darlo todo!', charge: '¡Flotando en calma!', crit: '¡Liberado!', ko: '¡Sííí!', victory: '¡Esfuerzo recompensado!', clash: '¡No me rindo!', evolution: '¡Sin peso!' },
  iida: { pitch: 0.92, rate: 1.2, timbreFreqHz: 220, gender: 'M', intro: '¡Respeto y velocidad!', charge: '¡Motores al cien!', crit: '¡Turbo!', ko: '¡Objetivo cumplido!', victory: '¡Disciplina ejemplar!', clash: '¡A fondo!', evolution: '¡Sobrecarga!' },
  kirishima: { pitch: 0.96, rate: 1.16, timbreFreqHz: 245, gender: 'M', intro: '¡A dar la cara sin miedo!', charge: '¡Endureciendo!', crit: '¡Muro firme!', ko: '¡Súper duelo!', victory: '¡Eso es tener espíritu!', clash: '¡No me rompo!', evolution: '¡Irrompible!' },
  endeavor: { pitch: 0.74, rate: 1.04, timbreFreqHz: 155, gender: 'M', intro: 'Arde con todo lo que tienes.', charge: 'Llama intensa.', crit: '¡Impacto!', ko: 'Listo.', victory: 'Seguiré superándome.', clash: '¡No caeré!', evolution: 'Calor extremo.' },
  hawks: { pitch: 0.98, rate: 1.14, timbreFreqHz: 255, gender: 'M', intro: 'A ver si me sigues el ritmo.', charge: 'Viento a favor.', crit: 'Velocidad pura.', ko: 'Fácil.', victory: 'Siempre tranquilo.', clash: '¡Vuelo rápido!', evolution: 'Sin frenos.' },

  // ATTACK ON TITAN
  eren: { pitch: 0.96, rate: 1.16, timbreFreqHz: 240, gender: 'M', intro: '¡Seguiré avanzando!', charge: '¡Lucho hasta el final!', crit: '¡Ahora!', ko: '¡Libertad!', victory: '¡No me detengo nunca!', clash: '¡Adelante!', evolution: '¡Transformación!' },
  mikasa: { pitch: 1.02, rate: 1.04, timbreFreqHz: 330, gender: 'F', intro: 'Mantente listo.', charge: 'Enfoque total.', crit: 'Certero.', ko: 'Se acabó.', victory: 'Solo protejo a los míos.', clash: '¡No fallaré!', evolution: 'Sin dudas.' },
  armin: { pitch: 1.14, rate: 1.08, timbreFreqHz: 325, gender: 'M', intro: 'Hay que pensar la estrategia.', charge: 'Preparando plan.', crit: '¡Lo vi!', ko: 'Funcionó.', victory: 'La mente también gana.', clash: '¡Resiste!', evolution: 'Poder decisivo.' },
  levi: { pitch: 0.8, rate: 1.0, timbreFreqHz: 175, gender: 'M', intro: 'Limpia tu guardia.', charge: 'Acero listo.', crit: 'Tch. Lento.', ko: 'Terminado.', victory: 'Sin arrepentimientos.', clash: '¡Cállate y pelea!', evolution: 'Ritmo letal.' },
  erwin: { pitch: 0.78, rate: 1.04, timbreFreqHz: 168, gender: 'M', intro: '¡Entreguen su determinación!', charge: '¡Al frente!', crit: '¡Carga!', ko: '¡Victoria!', victory: '¡Nunca retrocedan!', clash: '¡Avancen!', evolution: '¡Fuerza total!' },
  reiner: { pitch: 0.82, rate: 1.0, timbreFreqHz: 180, gender: 'M', intro: 'Aguantaré el golpe.', charge: 'Coraza cerrada.', crit: '¡Pesado!', ko: 'Fin.', victory: 'Un paso a la vez.', clash: '¡No caigo!', evolution: 'Blindaje total.' },
  annie: { pitch: 1.04, rate: 0.96, timbreFreqHz: 340, gender: 'F', intro: 'Acabemos con esto.', charge: 'Guardia cerrada.', crit: 'Directo.', ko: 'Listo.', victory: 'No me interesa hablar.', clash: '¡Prueba!', evolution: 'Cristal firme.' },
  historia: { pitch: 1.24, rate: 1.08, timbreFreqHz: 410, gender: 'F', intro: '¡Daré lo mejor!', charge: '¡Valor!', crit: '¡Bien!', ko: '¡Lo logramos!', victory: '¡Creo en nosotros!', clash: '¡Firme!', evolution: '¡Fuerza real!' },

  // BLEACH
  ichigo: { pitch: 0.94, rate: 1.12, timbreFreqHz: 225, gender: 'M', intro: '¡Acabemos esto rápido!', charge: '¡Presión espiritual!', crit: '¡Cortando todo!', ko: '¡Se acabó!', victory: '¡Eso es todo!', clash: '¡No retrocederé!', evolution: '¡Aquí vamos!' },
  rukia: { pitch: 1.14, rate: 1.06, timbreFreqHz: 370, gender: 'F', intro: '¡No te descuides!', charge: 'Frío absoluto.', crit: '¡Congelado!', ko: 'Fin del combate.', victory: 'Buen esfuerzo.', clash: '¡Resiste!', evolution: '¡Helada total!' },
  renji: { pitch: 0.9, rate: 1.16, timbreFreqHz: 215, gender: 'M', intro: '¡Muéstrame lo que vales!', charge: '¡A rugir!', crit: '¡Toma!', ko: '¡Gran pelea!', victory: '¡Subiendo de nivel!', clash: '¡Con todo!', evolution: '¡Despertar!' },
  byakuya: { pitch: 0.84, rate: 0.94, timbreFreqHz: 185, gender: 'M', intro: 'No eres digno de descuidarte.', charge: 'Pétalos listos.', crit: 'Precisión absoluta.', ko: 'Dispersa.', victory: 'La nobleza no vacila.', clash: 'Imposible.', evolution: 'Forma final.' },
  toshiro: { pitch: 1.08, rate: 1.08, timbreFreqHz: 295, gender: 'M', intro: 'No me subestimes por mi tamaño.', charge: 'Aire gélido.', crit: '¡Hielo!', ko: 'Terminado.', victory: 'Siempre alerta.', clash: '¡Firmes!', evolution: 'Invierno total.' },
  kenpachi: { pitch: 0.72, rate: 1.08, timbreFreqHz: 145, gender: 'M', intro: '¡Divirtámonos peleando!', charge: '¡Más fuerte!', crit: '¡Genial!', ko: '¿Ya acabó?', victory: '¡Quiero otra pelea!', clash: '¡Más!', evolution: '¡Sin contenerme!' },
  uryu: { pitch: 0.96, rate: 1.04, timbreFreqHz: 245, gender: 'M', intro: 'Todo calculado.', charge: 'Energía concentrada.', crit: 'Exacto.', ko: 'Cálculo perfecto.', victory: 'La precisión triunfa.', clash: '¡Alto!', evolution: 'Tensión máxima.' },
  aizen: { pitch: 0.8, rate: 0.92, timbreFreqHz: 170, gender: 'M', intro: 'Todo va según planeé.', charge: 'Calma suprema.', crit: '¿Sorprendido?', ko: 'Predecible.', victory: 'Apenas comencé.', clash: 'Ilusorio.', evolution: 'Trascendencia.' },

  // HUNTER X HUNTER
  gon: { pitch: 1.18, rate: 1.18, timbreFreqHz: 355, gender: 'M', intro: '¡Daré todo en este duelo!', charge: '¡Concentrando aura!', crit: '¡Sí!', ko: '¡Lo logré!', victory: '¡Fue súper emocionante!', clash: '¡No perderé!', evolution: '¡Sin límite!' },
  killua: { pitch: 1.1, rate: 1.18, timbreFreqHz: 305, gender: 'M', intro: 'Voy a acabar en un segundo.', charge: '¡Corriente lista!', crit: '¡Zas!', ko: 'Fácil.', victory: 'Demasiado lento.', clash: '¡Velocidad!', evolution: '¡Modo rayo!' },
  kurapika: { pitch: 0.98, rate: 1.04, timbreFreqHz: 260, gender: 'M', intro: 'Controla tu impulso.', charge: 'Determinación total.', crit: 'Atrapado.', ko: 'Cerrado.', victory: 'La promesa sigue firme.', clash: '¡Inflexible!', evolution: 'Ojos encendidos.' },
  leorio: { pitch: 0.88, rate: 1.12, timbreFreqHz: 205, gender: 'M', intro: '¡A luchar con honor!', charge: '¡Preparado!', crit: '¡Golpe directo!', ko: '¡Ganamos!', victory: '¡Por el equipo!', clash: '¡Toma!', evolution: '¡Con ganas!' },
  hisoka: { pitch: 1.04, rate: 1.0, timbreFreqHz: 280, gender: 'M', intro: 'Mmm, qué potencial.', charge: 'El espectáculo empieza.', crit: 'Maravilloso.', ko: 'Qué pena.', victory: 'Me divertí bastante.', clash: '¡Qué emoción!', evolution: 'Hora del truco.' },
  netero: { pitch: 0.82, rate: 0.96, timbreFreqHz: 185, gender: 'M', intro: 'Un buen calentamiento.', charge: 'Gratitud y calma.', crit: 'Rápido.', ko: 'Aún puedo mejorar.', victory: '¡Joven aún tienes futuro!', clash: '¡Bien!', evolution: 'Cien golpes.' },

  // OTROS SHONEN
  jinwoo: { pitch: 0.8, rate: 1.0, timbreFreqHz: 172, gender: 'M', intro: 'Levántate y pelea.', charge: 'Sombras reunidas.', crit: 'Crítico.', ko: 'Sombra reclamada.', victory: 'Solo subo de nivel.', clash: '¡No caeré!', evolution: 'Monarca despierto.' },
  saitama: { pitch: 0.92, rate: 0.96, timbreFreqHz: 220, gender: 'M', intro: '¿Listo? Bueno, dale.', charge: 'Mmm, normal.', crit: 'Ok.', ko: '¿Ya?', victory: 'No me pierdo la oferta del súper.', clash: 'Qué aburrido.', evolution: 'Golpe serio.' },
  genos: { pitch: 0.9, rate: 1.1, timbreFreqHz: 215, gender: 'M', intro: 'Sistemas listos.', charge: 'Incrementando salida.', crit: 'Impacto confirmado.', ko: 'Objetivo vencido.', victory: 'Seguiré entrenando.', clash: '¡Potencia!', evolution: 'Modo máximo.' },
  garou: { pitch: 0.86, rate: 1.12, timbreFreqHz: 195, gender: 'M', intro: '¡Muéstrame tu mejor técnica!', charge: '¡Adaptándome!', crit: '¡Leído!', ko: 'Demasiado fácil.', victory: 'Solo soy más fuerte ahora.', clash: '¡Ven!', evolution: '¡Evolución!' },
  denji: { pitch: 1.04, rate: 1.2, timbreFreqHz: 275, gender: 'M', intro: '¡A cortar todo!', charge: '¡Encendiendo motor!', crit: '¡Brutal!', ko: '¡Sííí!', victory: '¡Qué hambre tengo!', clash: '¡A todo gas!', evolution: '¡Motor al máximo!' },
  aki: { pitch: 0.84, rate: 1.0, timbreFreqHz: 185, gender: 'M', intro: 'Mantén la concentración.', charge: 'Listo para el corte.', crit: 'Preciso.', ko: 'Fin.', victory: 'Trabajo hecho.', clash: 'Sin dudar.', evolution: 'Contrato activo.' },
  power: { pitch: 1.22, rate: 1.2, timbreFreqHz: 405, gender: 'F', intro: '¡Inclínate ante mí!', charge: '¡Mi poder crece!', crit: '¡Toma eso!', ko: '¡Victoria suprema!', victory: '¡Soy invencible!', clash: '¡No escaparás!', evolution: '¡Poder total!' },
  asta: { pitch: 1.12, rate: 1.26, timbreFreqHz: 325, gender: 'M', intro: '¡Nunca me rendiré!', charge: '¡Aún no termino!', crit: '¡Superando límites!', ko: '¡Lo logré!', victory: '¡A seguir entrenando!', clash: '¡No me detengo!', evolution: '¡Más allá!' },
  yuno: { pitch: 0.94, rate: 1.02, timbreFreqHz: 230, gender: 'M', intro: 'No perderé.', charge: 'Viento concentrado.', crit: 'Sin fallar.', ko: 'Fin.', victory: 'Siempre un paso adelante.', clash: '¡Imposible!', evolution: 'Espíritu unido.' },
  edward: { pitch: 1.08, rate: 1.18, timbreFreqHz: 295, gender: 'M', intro: '¡Intercambio equivalente!', charge: '¡Alquimia lista!', crit: '¡Toma!', ko: '¡Listo!', victory: '¡No me llames bajito!', clash: '¡Con todo!', evolution: '¡Reacción total!' },
  yusuke: { pitch: 0.94, rate: 1.16, timbreFreqHz: 235, gender: 'M', intro: '¡Vamos a ver de qué estás hecho!', charge: '¡Energía cargada!', crit: '¡Toma eso!', ko: '¡K.O.!', victory: '¡Gran pelea!', clash: '¡Aguanta!', evolution: '¡Todo o nada!' },
  seiya: { pitch: 1.08, rate: 1.18, timbreFreqHz: 295, gender: 'M', intro: '¡Eleva tu energía!', charge: '¡Arde al máximo!', crit: '¡Meteoros!', ko: '¡Victoria!', victory: '¡Mientras haya fuerza, me levanto!', clash: '¡No caigo!', evolution: '¡Séptimo sentido!' },
  jotaro: { pitch: 0.74, rate: 0.96, timbreFreqHz: 152, gender: 'M', intro: 'Yare yare... empecemos.', charge: 'Ya me hartaste.', crit: '¡Ora!', ko: 'Se acabó.', victory: 'No tuve que esforzarme mucho.', clash: '¡Ora, ora!', evolution: 'A máxima velocidad.' },
};
