import type { RulesManualCardExample, RulesManualSection } from "./rules-manual-content.js";

export interface RulesCastizoGlossaryEntry {
  readonly term: string;
  readonly composition: string;
  readonly meaning: string;
}

export interface RulesCastizoGlossaryChapterShape {
  readonly id: "vocabulario-castizo";
  readonly shortTitle: "Vocabulario";
  readonly title: string;
  readonly lead: string;
  readonly exampleCards: readonly RulesManualCardExample[];
  readonly sections: readonly RulesManualSection[];
  readonly glossaryTable: readonly RulesCastizoGlossaryEntry[];
  readonly callout: string;
}

/**
 * Glosario tradicional inspirado en Amigos del Mus de Tembleque.
 */
export const CASTIZO_GLOSSARY_CHAPTER: RulesCastizoGlossaryChapterShape = {
  id: "vocabulario-castizo",
  shortTitle: "Vocabulario",
  title: "Vocabulario Castizo (Amigos del Mus de Tembleque)",
  lead: "Nombres propios con los que la tradición española bautiza las jugadas más célebres sobre el paño.",
  exampleCards: [
    { cardId: "bastos_7", caption: "7 de Bastos" },
    { cardId: "espadas_7", caption: "7 de Espadas" },
    { cardId: "copas_7", caption: "7 de Copas" },
    { cardId: "oros_10", caption: "Sota de Oros · La Rebonita" },
  ],
  sections: [
    {
      heading: "Habla viva de mesa y variantes de sala",
      body: "En el acta de recuento Musete distingue automáticamente estas manos clásicas junto al asiento que las descubre, y permite activar en la sala tanto La Rebonita (Real verdadera) como El Perete.",
    },
  ],
  glossaryTable: [
    {
      term: "Cerdos",
      composition: "Reyes (12, y los 3 en 8 Reyes)",
      meaning: "Nombre castizo tradicional que reciben los Reyes en la mesa de Mus.",
    },
    {
      term: "Barco (o Piara)",
      composition: "Cuatro Cerdos",
      meaning: "Jugada cumbre en Grande y Duples máximos de Reyes (40 puntos al Juego).",
    },
    {
      term: "Solomillo (o La Bonita)",
      composition: "Tres Cerdos y un Pito",
      meaning: "Combinación rotunda de 31 puntos acompañada de Medias de Cerdos.",
    },
    {
      term: "Besugo",
      composition: "Tres Pitos y un Cerdo",
      meaning: "Jugada puntera a Chica escoltada por Medias de Pitos (13 al Punto).",
    },
    {
      term: "Duples Gallegos",
      composition: "Dos Cerdos y dos Pitos",
      meaning: "Doble pareja de extremos que pelea con firmeza tanto Grande como Chica.",
    },
    {
      term: "Duples Castellanos",
      composition: "Dos Cerdos y dos Caballos",
      meaning: "Doble pareja mayor de figuras que suma 40 puntos al Juego.",
    },
    {
      term: "Duples Vascos",
      composition: "Dos Cerdos y dos Sotas",
      meaning: "Doble pareja clásica de Cerdos y Sotas con 40 puntos al Juego.",
    },
    {
      term: "La Ley del Mus («Llegó la ley»)",
      composition: "Cerdo, Caballo, Sota y Pito",
      meaning: "Las tres figuras distintas más un Pito: 31 al Juego limpio sin llevar Pares.",
    },
    {
      term: "La Rebonita (Real verdadera)",
      composition: "7 de Bastos, 7 de Espadas, 7 de Copas y Sota de Oros",
      meaning:
        "31 exacta con palos fijados (activa por defecto en sala); gana a cualquier otro 31 incluso frente a la Mano.",
    },
    {
      term: "El Perete (Tanganete / Peterete)",
      composition: "4, 5, 6 y 7 de cualquier palo",
      meaning:
        "Escalera baja de 22 al Punto sin Pares (activa por defecto): quien la tiene canta «¡Perete!», actúa antes que nadie y, si se da Mus, obliga al Mus aunque otros no tiren ni roben ninguna carta.",
    },
    {
      term: "Mus Negro",
      composition: "Sin Cerdos, sin Pitos, sin Pares y sin Juego",
      meaning: "Mano apagada de cartas intermedias donde dar Mus resulta obligado.",
    },
    {
      term: "Equidistante",
      composition: "Cerdo, Caballo, 4 y Pito",
      meaning: "Mano repartida simétricamente por la baraja que suma 25 al Punto.",
    },
    {
      term: "Las de Madrid (37)",
      composition: "Tres figuras de 10 puntos y un 7",
      meaning: "Juego clásico de 37 puntos, cuarto mejor Juego tras 31, 32 y 40.",
    },
  ],
  callout:
    "Recopilación inspirada en el léxico tradicional de mesa de Amigos del Mus de Tembleque.",
};
