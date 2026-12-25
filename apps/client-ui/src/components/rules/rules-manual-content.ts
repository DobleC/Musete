import {
  CASTIZO_GLOSSARY_CHAPTER,
  type RulesCastizoGlossaryEntry,
} from "./rules-castizo-glossary.js";
import { STRATEGY_GUIDE_CHAPTER } from "./rules-strategy-guide.js";

export { STRATEGY_GUIDE_CHAPTER, type RulesCastizoGlossaryEntry };

export interface RulesManualCardExample {
  readonly cardId: string;
  readonly caption: string;
}

export interface RulesManualSignalRow {
  readonly name: string;
  readonly meaning: string;
  readonly gesture: string;
}

export interface RulesManualSection {
  readonly heading: string;
  readonly body: string;
  readonly bullets?: readonly string[];
}

export interface RulesManualChapter {
  readonly id: string;
  readonly shortTitle: string;
  readonly title: string;
  readonly lead: string;
  readonly exampleCards?: readonly RulesManualCardExample[];
  readonly sections: readonly RulesManualSection[];
  readonly signalsTable?: readonly RulesManualSignalRow[];
  readonly glossaryTable?: readonly RulesCastizoGlossaryEntry[];
  readonly callout?: string;
}

export const RULES_CHAPTERS: readonly [
  RulesManualChapter,
  ...RulesManualChapter[],
] = [
  {
    id: "objetivo-vaca",
    shortTitle: "La Vaca",
    title: "Objetivo y la Vaca",
    lead: "El Mus se disputa entre cuatro jugadores formando dos parejas cruzadas con una baraja española de 40 naipes.",
    sections: [
      {
        heading: "Parejas cruzadas y giro de palabra",
        body: "Los compañeros se sientan frente a frente: la Pareja A ocupa las Sillas 1 y 3, y la Pareja B ocupa las Sillas 2 y 4. El reparto y los cuatro lances giran siempre hacia la derecha (sentido antihorario: 1 → 2 → 3 → 4), mientras que con la Mano ya fijada el Mus se consulta por parejas.",
      },
      {
        heading: "Piedras, juegos y vaca",
        body: "Cada juego se disputa por defecto a 40 piedras (8 amarracos de 5 tantos), pudiendo fijarse en sala a 30 piedras (6 amarracos). La vaca se juega por defecto al mejor de 3 juegos (gana quien cierre 2 juegos) o configurable al mejor de 5 juegos (gana quien cierre 3 juegos).",
      },
    ],
    callout:
      "Todo lo que gana un jugador en cualquier lance o dejada sube directamente al tanteo común de su pareja.",
  },
  {
    id: "valor-cartas",
    shortTitle: "Cartas",
    title: "Valor de las Cartas (8 Reyes / Cerdos y 4 Reyes)",
    lead: "Se juega con los 40 naipes reglamentarios (sin ochos ni nueves). Los cuatro palos valen lo mismo salvo en la variante opcional de La Rebonita.",
    exampleCards: [
      { cardId: "oros_12", caption: "Rey (Cerdo) · 10 pts" },
      { cardId: "copas_3", caption: "Cerdo en 8 Reyes" },
      { cardId: "espadas_2", caption: "Pito en 8 Reyes" },
      { cardId: "bastos_1", caption: "Pito · 1 pto" },
    ],
    sections: [
      {
        heading: "Modalidad 8 Reyes o Cerdos (por defecto)",
        body: "En el habla castiza a los Reyes se les llama tradicionalmente Cerdos. En 8 Reyes, los treses (3) valen a todos los efectos como Reyes/Cerdos (12, sumando 10 puntos en el Juego) y los doses (2) valen como Pitos (1, sumando 1 punto).",
      },
      {
        heading: "Modalidad 4 Reyes y variante de El Perete",
        body: "En 4 Reyes cada naipe conserva su índice impreso (los 3 valen tres y los 2 valen dos). Además, la variante de El Perete (4, 5, 6 y 7 de cualquier palo) viene activa por defecto en la sala: cuando sale un Perete, tras descubrirse las cartas hay una pausa de 2 segundos en la que el jugador dice «¡Perete!» y pasa a hablar antes que todo el mundo para decidir si corta o se da Mus; si se da Mus, el Mus queda obligado para toda la mesa sin que nadie pueda cortar, aunque los demás no tiren ninguna carta (0 cartas) y por tanto no roben ninguna.",
      },
    ],
    callout:
      "Ilustraciones de los naipes basadas en el proyecto «Baraja Española Vector» de electrolex.",
  },
  {
    id: "mus-corrido",
    shortTitle: "Mus corrido",
    title: "Mus corrido y sin señas y Descarte",
    lead: "Por defecto, la primera mano de cada vaca se abre en Mus corrido y sin señas para adjudicar sobre el paño quién lleva la Mano.",
    sections: [
      {
        heading: "El mazo corre sin Mano fija ni señas",
        body: "Durante toda esa mano inaugural las señas están prohibidas. En mesa española el mazo reposa siempre a la izquierda de la Mano (derecha del Postre); mientras nadie corta en Mus corrido y sin señas, el mazo corre un puesto hacia la derecha en cada ronda de descarte.",
      },
      {
        heading: "Descarte simultáneo y adjudicación al cortar",
        body: "Cuando los cuatro jugadores dicen Mus, las cartas se ven por el dorso durante el reparto hasta que todos tienen las 4 y se descubren a la vez; entonces todos eligen simultáneamente de 1 a 4 naipes a descartar y el Postre repone desde el mazo. En cuanto alguien dice Corto (No hay mus), ese jugador queda coronado como Mano oficial y quien está a su izquierda queda de Postre.",
      },
      {
        heading: "Hablar el Mus por parejas en el resto de la vaca",
        body: "Fijada la primera Mano, las señas quedan habilitadas y el Mus se habla siempre por parejas: primero habla la pareja de la Mano (la Mano y su compañero de enfrente pueden pedir Mus en cualquier orden entre ellos) y, solo si ambos se dan Mus, habla después la pareja del Postre (los otros dos jugadores, también en cualquier orden dentro de su pareja). Quien corta el Mus habla primero en la Grande (siguiendo el orden natural desde él) y en la Chica vuelve a empezar la Mano.",
      },
    ],
  },
  {
    id: "cuatro-lances",
    shortTitle: "Los 4 Lances",
    title: "Los Cuatro Lances (Orden y Jerarquía)",
    lead: "Cortado el Mus, la mano se disputa siempre por este orden: Grande, Chica, Pares y Juego (o Punto). Ante jugadas iguales gana quien esté antes de Mano a Postre.",
    exampleCards: [
      { cardId: "oros_12", caption: "Cerdo · 10 pts" },
      { cardId: "espadas_12", caption: "Cerdo · 10 pts" },
      { cardId: "copas_3", caption: "Cerdo · 10 pts" },
      { cardId: "bastos_1", caption: "Pito · Solomillo (31)" },
    ],
    sections: [
      {
        heading: "1. La Grande y 2. La Chica",
        body: "En Grande vence quien tenga las cartas más altas comparadas una a una de mayor a menor (mandan los Cerdos, seguidos de Caballos, Sotas y Sietes). En Chica vence quien lleve las cartas más bajas comparadas de menor a mayor: aquí mandan los Pitos.",
      },
      {
        heading: "3. Los Pares",
        body: "Cada jugador declara con la verdad si lleva Pares y solo apuestan quienes tienen jugada. Al recuento, la pareja ganadora cobra la suma de los Pares de sus dos miembros:",
        bullets: [
          "Duples (+3 tantos): cuatro cartas iguales (como el Barco de 4 Cerdos) o dos parejas distintas.",
          "Medias (+2 tantos): tres cartas del mismo rango.",
          "Par (+1 tanto): dos cartas iguales (las sueltas no desempatan).",
        ],
      },
      {
        heading: "4. El Juego, El Solomillo y La Rebonita",
        body: "Las figuras (12, 11, 10, y el 3 en 8 Reyes) suman 10 puntos. Con 31 o más hay Juego (destacando el Solomillo o La Bonita: 3 Cerdos y 1 Pito = 31); si nadie llega a 31 se disputa el Punto:",
        bullets: [
          "Orden de Juego: 31 (+3 tantos, La Una) > 32 (+2) > 40 > 37 > 36 > 35 > 34 > 33 (+2 tantos).",
          "La Rebonita (Real verdadera, activa por defecto en sala): tres sietes (Bastos, Espadas y Copas) más Sota de Oros (31) gana a cualquier otro 31 incluso yendo de Postre.",
          "Orden de Punto: 30 > 29 > 28 > ... > 4 (+1 tanto de punto a la pareja ganadora).",
        ],
      },
    ],
  },
  {
    id: "apuestas-ordago",
    shortTitle: "Apuestas",
    title: "Las Apuestas (Paso, Envido, Dejada y Órdago)",
    lead: "En cada lance con disputa los jugadores elegibles hablan de Mano a Postre decidiendo si pasan o apuestan tantos.",
    sections: [
      {
        heading: "Paso, Envido y Reenvido",
        body: "Si todos dicen Paso, el lance queda en paso para el recuento (1 tanto en Grande, Chica o Punto; valor propio en Pares y Juego). Envidar apuesta un mínimo de 2 tantos, y ante cualquier envite, subida (Reenvido) u Órdago responde siempre primero el rival elegible situado físicamente a la derecha de quien ha apostado.",
      },
      {
        heading: "Quiero y No quiero (Dejada)",
        body: "Si el primer defensor dice No quiero, la palabra pasa a su compañero (si compite en el lance) para que decida si defiende. Con Quiero la apuesta queda cerrada para resolverse al final de la mano; si ninguno de los dos rivales quiere, se produce Dejada: quien apostó cobra en el acto 1 tanto (o la apuesta previa ya aceptada si hubo reenvite) y, en Pares, Juego o Punto, suma además en el recuento final el valor de su jugada o el tanto del Punto.",
      },
      {
        heading: "Órdago",
        body: "El Órdago pone en juego todos los tantos necesarios para cerrar el juego entero en ese lance. Si un rival responde Quiero, se descubren las cuatro manos inmediatamente sobre el tapete y se resuelve el juego en el acto.",
      },
    ],
  },
  {
    id: "amarracos-salirse",
    shortTitle: "Amarracos",
    title: "Monedillas en Mesa, «Para salirse» y «¡Fuera!»",
    lead: "Musete reproduce la contabilidad física tradicional con monedillas de cobre de 1 tanto y monedillas de plata de 5 tantos.",
    sections: [
      {
        heading: "Custodia física de Plata (5) y Cobre (1)",
        body: "Las Sillas 1 y 2 custodian las monedillas de plata de 5 tantos de su pareja, mientras sus compañeros enfrente (Sillas 3 y 4) custodian las monedillas de cobre de 1 tanto (de 0 a 4). Al reunir 5 de cobre, se cambian por 1 moneda de plata.",
      },
      {
        heading: "Estado «Para salirse» (a 5 o menos tantos)",
        body: "Cuando una pareja alcanza al menos 35 tantos en juego a 40 (o 25 en juego a 30), entra en Para salirse: sus monedillas de plata de 5 pasan a verse semitransparentes con borde discontinuo (retiradas) y quedan activas únicamente las monedillas de cobre de 1 tanto.",
      },
      {
        heading: "Liquidación en orden y «¡Fuera!»",
        body: "El recuento sigue el orden inalterable Grande → Chica → Pares → Juego o Punto. En el instante en que una pareja alcanza los 40 (o 30) tantos, bien por dejada o durante el recuento, está Fuera (¡Fuera!): se sale y gana el juego sin contar lances posteriores.",
      },
    ],
  },
  {
    id: "senas-tradicionales",
    shortTitle: "Señas",
    title: "Señas Tradicionales",
    lead: "Pasar señas al compañero es legal y parte esencial del Mus, salvo en la mano de Mus corrido y sin señas donde están prohibidas.",
    sections: [
      {
        heading: "Señas presenciales y modo táctil",
        body: "En partida presencial los gestos se hacen cara a cara cuidando que los rivales no los pillen. En modo de señas táctiles (o jugando con CPUs) puedes emitirlas desde el panel de Señas; mientras viajan, cualquier rival atento puede pulsar Cazar seña para interceptarla.",
      },
    ],
    signalsTable: [
      { name: "2 Reyes", meaning: "Pareja de cerdos", gesture: "Morder el labio inferior" },
      { name: "3 Reyes", meaning: "Medias de cerdos", gesture: "Morder el labio hacia un lado" },
      { name: "2 Pitos", meaning: "Pareja de pitos", gesture: "Sacar la punta de la lengua" },
      { name: "3 Pitos", meaning: "Medias de pitos", gesture: "Sacar la lengua hacia un lado" },
      { name: "Medias", meaning: "Tres cartas iguales", gesture: "Torcer la boca a un lado" },
      { name: "Duples", meaning: "Doble pareja o 4 iguales", gesture: "Elevar ambas cejas" },
      { name: "31 — La Una", meaning: "Juego máximo de 31", gesture: "Guiñar un ojo" },
      { name: "30 al Punto", meaning: "Punto máximo sin juego", gesture: "Alzar ambos hombros" },
      { name: "Ciego", meaning: "Sin pares ni juego", gesture: "Cerrar ambos ojos" },
    ],
  },
  CASTIZO_GLOSSARY_CHAPTER,
];
