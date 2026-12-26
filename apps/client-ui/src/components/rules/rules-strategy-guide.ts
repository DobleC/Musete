import type { RulesCastizoGlossaryEntry } from "./rules-castizo-glossary.js";
import type { RulesManualCardExample, RulesManualSection } from "./rules-manual-content.js";

export interface RulesStrategyGuideChapterShape {
  readonly id: "estrategia-optima";
  readonly shortTitle: "Estrategia";
  readonly title: "Guía Táctica de Mesa (Lecciones de CPU Profesional)";
  readonly lead: string;
  readonly exampleCards: readonly RulesManualCardExample[];
  readonly sections: readonly RulesManualSection[];
  readonly glossaryTable: readonly RulesCastizoGlossaryEntry[];
  readonly callout: string;
}

/**
 * Compendio táctico de bolsillo con las métricas exactas extraídas del Gran Coliseo Estocástico.
 */
export const STRATEGY_GUIDE_CHAPTER: RulesStrategyGuideChapterShape = {
  id: "estrategia-optima",
  shortTitle: "Estrategia",
  title: "Guía Táctica de Mesa (Lecciones de CPU Profesional)",
  lead: "Principios cuantitativos destilados tras 371 616 vacas espejo sobre los 128 reglamentos de sala, donde CPU Profesional alcanza 1775.6 puntos Elo y vence el 62.9 % de las vacas frente a CPU Avanzada (76.1 % global ante las 4 CPUs).",
  exampleCards: [
    { cardId: "oros_12", caption: "Cerdo · Guardar" },
    { cardId: "copas_7", caption: "7 · Descartar" },
    { cardId: "espadas_7", caption: "7 · Descartar" },
    { cardId: "bastos_4", caption: "4 · Romper par bajo" },
  ],
  sections: [
    {
      heading: "1. Corte posicional y el pecado del Postre",
      body: "La Mano gana todos los empates de la ronda y por eso corta con mucha mayor soltura que el Postre: un 22.6 % frente a un 15.7 % en 8 Reyes, y un 14.2 % frente a un 9.6 % en 4 Reyes.",
      bullets: [
        "El pecado del Postre: cortar suelto con Juego bajo (33–37) sin Pares o con un Par de Caballos seco regala la iniciativa y cuesta piedras a largo plazo.",
        "Emboscada de Mus Negro: camuflar ocasionalmente una jugada hecha dando Mus en Postre tras tres peticiones previas renta +1.49 piedras netas por mano en 8 Reyes (+1.54 en 4 Reyes).",
      ],
    },
    {
      heading: "2. Descarte quirúrgico y el precipicio del mazo",
      body: "Atarse a una pareja baja arruina el potencial de robo en 8 Reyes: romper un par de sietes o inferior acompañado de un Cerdo (guardando solo el Cerdo y tirando tres naipes) eleva el valor esperado de +1.06 a +2.24 piedras con sietes, y de +0.67 a +2.25 piedras con cincos.",
      bullets: [
        "Disciplina en 4 Reyes: solo se tiran las 4 cartas en el 11.1 % de las manos; conserva siempre al menos un Caballo o un Dos como freno defensivo.",
        "Vigilancia del talón: en 8 Reyes la densidad de Cerdos sube hasta el 24.6 % al apurar el mazo virgen, pero se desploma al 5.5 % en cuanto el Postre baraja el montón quemado de descartes.",
      ],
    },
    {
      heading: "3. La regla del menos uno, bloqueadores y lectura rival",
      body: "Tras doble paso rival en un lance, sus manos quedan topadas y basta un 44.3 % de equidad en Postre para envidar con beneficio gracias a las dejadas. A la inversa, saber decir No quiero a tiempo con jugadas dominadas ahorra las sangrías que deciden el 76.1 % de las vacas.",
      bullets: [
        "Rival que descarta 1 sola carta y declara «Juego: Sí»: en 8 Reyes lleva 31 (67.3 %) o 40 (15.0 %) el 82.3 % de las veces, con un 0 % matemático de tener 32 o 33.",
        "Bloqueo por «Pares: No»: quien niega Pares tiene un 0 % de sumar 40 al Juego y jamás guarda dobles figuras iguales ni pareja de Cerdos o Pitos.",
      ],
    },
    {
      heading: "4. Silencio de Mano y orden de cobro en «Para salirse»",
      body: "En Mano y con marcador holgado conviene callar señas máximas autónomas y frenar emisiones cuando la caza rival supera el 20 %, evitando radiografiar nuestra jugada antes de envidar. Al entrar en «Para salirse», gobierna siempre el orden sagrado de cobro (Dejada en vivo → Grande → Chica → Pares → Juego o Punto):",
      bullets: [
        "Con 39 piedras propias y la Grande en paso ganada con una Piara, suelta (No quiero) incluso ante un Órdago al Juego: la Grande cobra antes y te saca «¡Fuera!» sin riesgo.",
        "Con el rival en 39 piedras y siendo último defensor, queda prohibido decir No quiero: la piedra inmediata de la dejada le entrega el juego en el acto.",
      ],
    },
  ],
  glossaryTable: [
    {
      term: "Corte en 8 Reyes",
      composition: "Mano 22.6 % · Postre 15.7 %",
      meaning: "Corta ágil en Mano para atar los desempates; en Postre exige mano redonda de dos lances.",
    },
    {
      term: "Corte en 4 Reyes",
      composition: "Mano 14.2 % · Postre 9.6 %",
      meaning: "Con menos Cerdos y Pitos en baraja, un Cerdo con Pito en Mano ya justifica cerrar el Mus.",
    },
    {
      term: "Mus Negro en Postre",
      composition: "+1.49 / +1.54 piedras",
      meaning: "Camuflar de vez en cuando jugada hecha tras tres Muses previos castiga los envites rivales.",
    },
    {
      term: "Romper par bajo (≤ 7)",
      composition: "+1.06 → +2.24 piedras",
      meaning: "Con Cerdo y pareja de sietes o cincos (+0.67 → +2.25), guarda solo el Cerdo y roba tres.",
    },
    {
      term: "Tiro de 4 en 4 Reyes",
      composition: "Solo 11.1 % de las manos",
      meaning: "No tires las cuatro cartas si llevas Caballo o Dos; limpiar basura a ciegas favorece al rival.",
    },
    {
      term: "Precipicio del mazo",
      composition: "24.6 % → 5.5 % de Cerdos",
      meaning: "Apura el robo al final del talón virgen y frena expectativas en cuanto se barajan descartes.",
    },
    {
      term: "Ataque tras doble paso",
      composition: "Desde 44.3 % de equidad",
      meaning: "En Postre, presiona con manos medias cuando ambos rivales han pasado: sus dejadas pagan.",
    },
    {
      term: "Descarte de 1 + «Juego: Sí»",
      composition: "82.3 % es 31 (67.3 %) o 40",
      meaning: "En 8 Reyes, respeta al máximo al rival que roba una carta y canta Juego: nunca lleva 32 ni 33.",
    },
    {
      term: "Silencio de Mano",
      composition: "Caza rival > 20 %",
      meaning: "Calla señas autónomas al abrir mano con marcador cómodo para no regalar lectura a la contra.",
    },
    {
      term: "Ley del orden en 39",
      composition: "Grande antes que Juego",
      meaning: "Suelta incluso una Piara al Juego si la Grande en paso ya canta «¡Fuera!», y nunca des dejada al rival en 39.",
    },
  ],
  callout:
    "Para consultar las tablas combinatorias completas, matrices de equidad y ejercicios comentados, revisa la Guía Maestra de 5 volúmenes en la Wiki oficial: https://github.com/DobleC/Musete/wiki.",
};
