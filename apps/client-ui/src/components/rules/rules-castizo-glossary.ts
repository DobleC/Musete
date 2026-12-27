import type {
  RulesCastizoGlossaryEntry,
  RulesManualCardExample,
  RulesManualSection,
} from "./rules-manual-types.js";

export type { RulesCastizoGlossaryEntry };

export interface RulesCastizoGlossaryChapterShape {
  readonly id: "vocabulario-castizo";
  readonly shortTitle: "Vocabulario";
  readonly title: string;
  readonly lead: string;
  readonly exampleCards: readonly RulesManualCardExample[];
  readonly sections: readonly RulesManualSection[];
  readonly glossaryTable: readonly RulesCastizoGlossaryEntry[];
}

/**
 * Glosario tradicional de jugadas y expresiones clásicas del Mus español.
 */
export const CASTIZO_GLOSSARY_CHAPTER: RulesCastizoGlossaryChapterShape = {
  id: "vocabulario-castizo",
  shortTitle: "Vocabulario",
  title: "Vocabulario Castizo",
  lead: "Nombres propios con los que la tradición española bautiza las jugadas y combinaciones más célebres sobre el paño.",
  exampleCards: [
    { cardId: "bastos_7", caption: "7 de Bastos" },
    { cardId: "espadas_7", caption: "7 de Espadas" },
    { cardId: "copas_7", caption: "7 de Copas" },
    { cardId: "oros_10", caption: "Sota de Oros · Real verdadera" },
  ],
  sections: [
    {
      heading: "El habla tradicional de las peñas de Mus",
      body: "A lo largo de generaciones, los jugadores han puesto apodo propio a las manos más redondas, a las parejas dobles con solera regional y a las combinaciones singulares de 31 puntos o de cartas intermedias.",
    },
  ],
  glossaryTable: [
    {
      term: "Cerdos",
      composition: "Reyes (12, y los 3 en 8 Reyes)",
      meaning: "Nombre castizo tradicional que reciben los Reyes en la mesa de Mus.",
    },
    {
      term: "Piara (o Barco)",
      composition: "Cuatro Cerdos",
      meaning: "Jugada cumbre en Grande y Duples máximos de Reyes, con 40 puntos al Juego.",
    },
    {
      term: "Solomillo (o La Bonita)",
      composition: "Tres Cerdos y un Pito",
      meaning: "Combinación rotunda de 31 puntos al Juego acompañada de Medias de Cerdos.",
    },
    {
      term: "Besugo",
      composition: "Tres Pitos y un Cerdo",
      meaning: "Jugada puntera a Chica escoltada por Medias de Pitos (13 tantos al Punto).",
    },
    {
      term: "Duples Castellanos",
      composition: "Dos Cerdos y dos Caballos",
      meaning: "Doble pareja mayor de figuras que suma además 40 puntos al Juego.",
    },
    {
      term: "Duples Vascos",
      composition: "Dos Cerdos y dos Sotas",
      meaning: "Doble pareja clásica de Cerdos y Sotas que alcanza 40 puntos al Juego.",
    },
    {
      term: "Duples Gallegos",
      composition: "Dos Cerdos y dos Pitos",
      meaning: "Doble pareja de extremos que disputa con firmeza Grande, Chica y Pares (22 al Punto).",
    },
    {
      term: "Duples de Abajo (o Perrera)",
      composition: "Cuatro Pitos",
      meaning: "Mano imbatible a la Chica acompañada de Duples de Pitos (4 tantos al Punto).",
    },
    {
      term: "El Banco Bilbao",
      composition: "Tres o cuatro Caballos",
      meaning: "Jugada clásica de Medias o Duples de Caballos.",
    },
    {
      term: "Cordobeses",
      composition: "Tres Sotas y un Pito",
      meaning: "Jugada de 31 puntos al Juego escoltada por Medias de Sotas.",
    },
    {
      term: "Juego Jesusiano",
      composition: "Sota, Caballo, 7 y 4 (o Sota, Caballo, 6 y 5)",
      meaning: "Combinación de 31 puntos al Juego sin Cerdos ni Pitos formada por dos figuras menores y dos cartas que suman 11.",
    },
    {
      term: "La jugada ladrona",
      composition: "Cerdo, Caballo y dos Pitos",
      meaning: "Mano versátil que suma 22 al Punto con Par de Pitos y buenas opciones a Grande y Chica.",
    },
    {
      term: "Del sastre",
      composition: "Tres cuatros",
      meaning: "Medias de cuatros (tres cartas de índice 4 en la mano).",
    },
    {
      term: "Escopeta, perro y gato",
      composition: "Cerdo, Caballo y Sota",
      meaning: "Trío de las tres figuras distintas en la misma mano.",
    },
    {
      term: "Escopeta y perro",
      composition: "Un Cerdo y un Caballo",
      meaning: "Pareja de figuras mayores acompañando al resto de la mano.",
    },
    {
      term: "Boticarias",
      composition: "Dos Sotas",
      meaning: "Par de Sotas en la mano.",
    },
    {
      term: "Toribio",
      composition: "Dos Pitos",
      meaning: "Par de Pitos en la mano.",
    },
    {
      term: "La Una",
      composition: "Cualquier suma exacta de 31 puntos",
      meaning: "Nombre clásico del mejor Juego posible (31), premiado con 3 piedras de valor propio.",
    },
    {
      term: "La Ley del Mus",
      composition: "Cerdo, Caballo, Sota y Pito",
      meaning: "Las tres figuras distintas más un Pito: 31 puntos al Juego limpios sin llevar Pares.",
    },
    {
      term: "Real verdadera (La Rebonita)",
      composition: "7 de Bastos, 7 de Espadas, 7 de Copas y Sota de Oros",
      meaning: "Variante tradicional de 31 con palos exactos y Medias de sietes; vence a cualquier otro 31 incluso frente a la Mano.",
    },
    {
      term: "Real gitana",
      composition: "Tres sietes y cualquier figura",
      meaning: "Combinación de 31 puntos al Juego con Medias de sietes y una figura (Sota, Caballo o Cerdo) sin reunir los palos exactos de la Real verdadera; puntúa como un 31 ordinario.",
    },
    {
      term: "Las de Madrid (37)",
      composition: "Tres figuras y un 7",
      meaning: "Juego clásico de 37 puntos, cuarto mejor Juego de la escala tras 31, 32 y 40.",
    },
    {
      term: "El Perete (Tanganete / Peterete)",
      composition: "4, 5, 6 y 7 de cualquier palo",
      meaning: "Escalera baja de 22 al Punto sin Pares; en la variante tradicional permite cantar «¡Perete!», hablar primero y obligar al Mus aunque otros descarten 0 cartas.",
    },
    {
      term: "Equidistante",
      composition: "Cerdo, Caballo, 4 y Pito",
      meaning: "Mano repartida simétricamente por la baraja que suma 25 tantos al Punto.",
    },
    {
      term: "Mus Negro",
      composition: "Pedir Mus con una gran jugada",
      meaning: "Farol que consiste en dar Mus llevando una mano muy fuerte (como Duples o 31) esperando que un rival corte para sorprenderle; si los demás también dan Mus, obliga a descartar al menos una carta y puede romper la jugada.",
    },
    {
      term: "Mus Visto",
      composition: "Carta descubierta al repartir",
      meaning: "Incidencia propia de la mesa física que ocurre si al repartir queda una carta boca arriba por accidente; según la costumbre local, la Mano decide tras ver solo sus cartas si se juega así o se vuelve a repartir.",
    },
    {
      term: "Mus Revuelto",
      composition: "Error grave en el reparto físico",
      meaning: "Situación de mesa presencial en la que se reparte un número incorrecto de cartas o se altera el orden del reparto; se anula la mano, se recogen todos los naipes y se vuelve a barajar y dar.",
    },
  ],
};
