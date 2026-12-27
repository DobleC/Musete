import type {
  RulesCastizoGlossaryEntry,
  RulesManualCardExample,
  RulesManualSection,
} from "./rules-manual-types.js";

export interface RulesStrategyGuideChapterShape {
  readonly id: "estrategia-basica";
  readonly shortTitle: "Estrategia";
  readonly title: string;
  readonly lead: string;
  readonly exampleCards: readonly RulesManualCardExample[];
  readonly sections: readonly RulesManualSection[];
  readonly glossaryTable: readonly RulesCastizoGlossaryEntry[];
  readonly callout: string;
}

/**
 * Guía pedagógica de estrategia tradicional de mesa para aprender a tomar decisiones con criterio.
 */
export const STRATEGY_GUIDE_CHAPTER: RulesStrategyGuideChapterShape = {
  id: "estrategia-basica",
  shortTitle: "Estrategia",
  title: "Principios de Estrategia Básica",
  lead: "Dominadas las reglas, mejorar en el Mus consiste en aprovechar la posición de la Mano, descartar sin apego a jugadas flojas y leer lo que delatan los rivales al hablar.",
  exampleCards: [
    { cardId: "oros_12", caption: "Cerdo · Conservar" },
    { cardId: "copas_7", caption: "7 · Descartar" },
    { cardId: "espadas_7", caption: "7 · Romper par bajo" },
    { cardId: "bastos_4", caption: "4 · Descartar" },
  ],
  sections: [
    {
      heading: "1. Respetar la posición: Mano frente a Postre",
      body: "Ir de Mano o ir de Postre cambia por completo el valor de unas mismas cartas. Como la Mano gana todos los empates, puede cortar el Mus con una sola jugada fuerte bien respaldada; en cambio, cortar siendo Postre con cartas vulnerables (como un Juego bajo de 33 a 36 sin Pares) regala la iniciativa y los desempates a la pareja contraria.",
      bullets: [
        "En Postre conviene exigir manos que peleen al menos dos lances claros antes de decir «Corto».",
        "De vez en cuando, pedir «Mus» llevando ya una gran jugada cuando los otros tres han pedido Mus antes (jugar de Mus Negro fingido) permite camuflar la fuerza si alguien corta detrás.",
      ],
    },
    {
      heading: "2. Cómo descartarse para ligar jugadas grandes",
      body: "En modalidad de 8 Reyes abundan los Cerdos y los Pitos en el mazo, por lo que quedarse atado a una pareja intermedia suele ser un error. Si tienes un Cerdo acompañado de una pareja baja (de cuatros, cincos, seises o sietes), compensa romper ese par bajo: guarda solo el Cerdo y tira las otras tres cartas buscando robar más Cerdos, figuras o Pitos.",
      bullets: [
        "En 4 Reyes, donde escasean las figuras y los Pitos, conviene ser más conservador y guardar un Caballo o un Dos como freno defensivo en vez de tirar las cuatro cartas a ciegas.",
        "Fíjate siempre en cuántas cartas quedan en el mazo: cuando aún no se han barajado los descartes y han salido pocos Cerdos, el robo final concentra las mejores cartas.",
      ],
    },
    {
      heading: "3. Lectura de mesa, envites y dejadas",
      body: "Escuchar los descartes y las declaraciones previas da pistas muy fiables. Quien declara «Pares: No» jamás puede sumar 40 al Juego ni esconder pareja de Cerdos o de Pitos; y quien solo tira 1 carta en el descarte y canta «Juego: Sí» suele haber buscado completar 31 o 40 teniendo tres figuras en la mano.",
      bullets: [
        "Si los dos rivales dicen «Paso» en un lance, han confesado no llevar jugada máxima: envidar 2 piedras desde el Postre fuerza muchas dejadas rentables.",
        "Saber decir «No quiero» a tiempo ante una subida fuerte ahorra las pérdidas grandes que acaban costando el juego.",
      ],
    },
    {
      heading: "4. Trabajo en pareja y sangre fría en «Para salirse»",
      body: "No envides pisando el lance donde tu compañero ya te ha pasado seña de jugada máxima, salvo para provocar al rival sabiendo que tu socio defenderá detrás. Cuando cualquiera de las dos parejas entra en «Para salirse», manda el orden de cobro (Dejada inmediata → Grande → Chica → Pares → Juego o Punto):",
      bullets: [
        "Si tu pareja tiene 39 piedras y llevas la Grande asegurada en paso, nunca aceptes un Órdago rival en lances posteriores: deja pasar la apuesta, pues la Grande se cuenta primero y os da el «¡Fuera!» sin riesgo.",
        "Si la pareja rival está a falta de 1 sola piedra (39 en juego a 40, o 29 en juego a 30), jamás podéis conceder una dejada: decir ambos «No quiero» les entrega esa piedra en el acto y pierdes el juego.",
      ],
    },
  ],
  glossaryTable: [
    {
      term: "Cortar con criterio",
      composition: "Suelto en Mano · Exigente en Postre",
      meaning: "La Mano gana todo empate; en Postre evita cortar con Juegos bajos aislados o pares medios.",
    },
    {
      term: "Romper pares bajos",
      composition: "En 8 Reyes (pares del 4 al 7)",
      meaning: "Con un Cerdo y pareja baja, guarda solo el Cerdo y roba tres cartas buscando Pares altos y 31.",
    },
    {
      term: "Pista de «Pares: No»",
      composition: "Imposible tener 40 ni dobles figuras",
      meaning: "Un jugador sin Pares nunca suma 40 al Juego ni lleva dos Cerdos o dos Pitos.",
    },
    {
      term: "Presión tras doble paso",
      composition: "Envidar 2 desde atrás",
      meaning: "Cuando ambos rivales pasan, apostar corto desde el Postre recoge numerosas piedras de dejada.",
    },
    {
      term: "Ahorrar en defensa",
      composition: "Decir «No quiero» a tiempo",
      meaning: "Ceder 1 piedra de dejada con cartas dominadas evita perder 5 o 10 piedras al recuento.",
    },
    {
      term: "Regla de las 39 piedras",
      composition: "Dejada en vivo y orden de cobro",
      meaning: "Con el rival a 1 piedra de salirse está prohibido abandonar un envite; con 39 propias, fía el cierre al primer lance ganado.",
    },
  ],
  callout:
    "Consejo clásico de peña: las piedras de una en una dan la vaca; los envites temerarios sin posición la regalan.",
};
