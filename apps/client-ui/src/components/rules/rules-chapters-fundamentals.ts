import type { RulesManualChapter } from "./rules-manual-types.js";

/**
 * Capítulos 1 a 4: fundamentos progresivos desde cero (objetivo, baraja, mesa y flujo de ronda).
 */
export const FUNDAMENTALS_CHAPTERS: readonly [
  RulesManualChapter,
  ...RulesManualChapter[],
] = [
  {
    id: "objetivo-vaca",
    shortTitle: "Objetivo",
    title: "Qué es el Mus y Objetivo de la Partida",
    lead: "El Mus es un juego tradicional español de naipes para cuatro jugadores enfrentados por parejas, donde importan tanto las cartas como la compenetración, la memoria y la palabra.",
    sections: [
      {
        heading: "Un juego de cartas ocultas y palabra",
        body: "A diferencia de otros juegos españoles como el Tute o la Brisca, en el Mus no se tiran cartas al centro para ganar bazas. Cada jugador recibe cuatro cartas, las mantiene ocultas en su mano, dialoga y apuesta contra la pareja rival y solo las enseña al terminar la ronda para comprobar quién tiene mejor combinación.",
      },
      {
        heading: "Marcador común de la pareja",
        body: "Los cuatro participantes forman dos equipos de dos compañeros cada uno. Toda puntuación que gane cualquiera de los dos integrantes sube directamente al marcador único de su pareja: basta con que uno de los dos compañeros tenga la mejor jugada para que gane el equipo.",
      },
      {
        heading: "Piedras, juegos y la vaca",
        body: "Los puntos se llaman piedras (o tantos). Un juego completo lo gana la primera pareja que alcanza la puntuación acordada al sentarse a la mesa, que tradicionalmente es de 40 piedras (o 30 piedras en partidas más breves). El enfrentamiento global se denomina vaca y se disputa habitualmente al mejor de 3 juegos (vence quien gane 2) o al mejor de 5 juegos (vence quien gane 3).",
      },
    ],
    callout:
      "En el Mus no siempre gana quien recibe mejores naipes, sino la pareja que mejor administra sus apuestas y sabe retirarse a tiempo.",
  },
  {
    id: "valor-cartas",
    shortTitle: "La Baraja",
    title: "La Baraja Española y el Valor de las Cartas",
    lead: "Se juega con una baraja española de 40 cartas, retirando siempre los ochos y los nueves. Existen dos modalidades clásicas según el valor que adoptan los treses y los doses: 8 Reyes y 4 Reyes.",
    exampleCards: [
      { cardId: "oros_12", caption: "Rey (Cerdo)" },
      { cardId: "copas_3", caption: "Tres · Cerdo en 8 Reyes" },
      { cardId: "espadas_2", caption: "Dos · Pito en 8 Reyes" },
      { cardId: "bastos_1", caption: "Uno (Pito)" },
    ],
    sections: [
      {
        heading: "Los 40 naipes y la igualdad de palos",
        body: "Cada uno de los cuatro palos (Oros, Copas, Espadas y Bastos) aporta diez cartas: Rey (12), Caballo (11), Sota (10), 7, 6, 5, 4, 3, 2 y 1. En el Mus ningún palo supera a otro: un Rey de Copas vale exactamente lo mismo que un Rey de Espadas. En la jerga tradicional de mesa, a los Reyes se les llama Cerdos y a los unos se les llama Pitos.",
      },
      {
        heading: "Modalidad de 8 Reyes (o Cerdos)",
        body: "Es la modalidad más extendida en la mayor parte de España. En ella, los cuatro treses (3) valen a todos los efectos como Reyes o Cerdos (12), y los cuatro doses (2) valen a todos los efectos como Pitos (1). De este modo, el mazo cuenta con ocho Cerdos y ocho Pitos, y desaparecen el 3 y el 2 como valores intermedios:",
        bullets: [
          "Jerarquía en 8 Reyes (de mayor a menor): Rey o Tres (Cerdo) > Caballo > Sota > 7 > 6 > 5 > 4 > Uno o Dos (Pito).",
        ],
      },
      {
        heading: "Modalidad de 4 Reyes",
        body: "Es la modalidad originaria vasco-navarra y riojana. En 4 Reyes cada carta conserva estrictamente el número impreso: solo hay cuatro Reyes (12) y cuatro Pitos (1) en toda la baraja, mientras que los treses valen tres y los doses valen dos. Al reducirse a la mitad los Reyes y los Pitos, ligar jugadas altas resulta bastante más difícil:",
        bullets: [
          "Jerarquía en 4 Reyes (de mayor a menor): Rey (Cerdo) > Caballo > Sota > 7 > 6 > 5 > 4 > 3 > 2 > Uno (Pito).",
        ],
      },
    ],
    callout:
      "Ilustraciones de los naipes basadas en el proyecto «Baraja Española Vector» de electrolex.",
  },
  {
    id: "mesa-posiciones",
    shortTitle: "La Mesa",
    title: "La Mesa, las Parejas, la Mano y el Postre",
    lead: "Antes de empezar una ronda conviene entender cómo se sientan las parejas, hacia dónde gira el turno y qué privilegio tiene el jugador que actúa como Mano.",
    sections: [
      {
        heading: "Parejas cruzadas y giro hacia la derecha",
        body: "Los compañeros se sientan siempre frente a frente, teniendo a izquierda y derecha a sus dos adversarios. Tanto el reparto de las cartas como el orden para hablar avanzan siempre hacia la derecha (en sentido contrario a las agujas del reloj).",
      },
      {
        heading: "Quién es la Mano y quién es el Postre",
        body: "En cada ronda (llamada también una mano), el jugador encargado de barajar y repartir recibe el nombre de Postre, pues ocupa el cuarto y último lugar de la rueda. El jugador sentado inmediatamente a la derecha del Postre es la Mano (primer puesto), seguido a su derecha por el segundo jugador (rival), luego el tercer jugador (compañero de la Mano) y finalmente el Postre. El mazo sobrante descansa sobre el paño a la izquierda de la Mano.",
      },
      {
        heading: "Desempate universal por la Mano y rotación",
        body: "La posición decide todos los empates del juego: cuando dos rivales presentan exactamente la misma jugada, gana siempre la Mano; si la Mano no interviene en ese empate, vence quien esté sentado antes siguiendo el orden de Mano a Postre. Al terminar una ronda y recoger las cartas, los cargos de Mano y Postre corren un asiento hacia la derecha.",
      },
    ],
    callout:
      "Orden de precedencia en toda ronda: 1.º la Mano, 2.º rival a su derecha, 3.º compañero de la Mano y 4.º el Postre.",
  },
  {
    id: "mus-y-descarte",
    shortTitle: "El Mus",
    title: "Desarrollo de una Mano: Reparto, Mus y Descarte",
    lead: "Cada mano arranca repartiendo cuatro naipes por jugador y decidiendo entre todos si se cambian cartas («Mus») o se pasa a competir con las recibidas («Corto»).",
    sections: [
      {
        heading: "Barajado, corte y reparto",
        body: "El Postre baraja las 40 cartas, las ofrece a cortar al jugador de su izquierda y reparte boca abajo de una en una hacia la derecha hasta entregar 4 cartas a cada jugador (quedando 24 en el mazo). Una vez repartidas las dieciséis cartas, todos levantan y consultan su mano.",
      },
      {
        heading: "Hablar el Mus por parejas",
        body: "Vistas las cartas, cada jugador manifiesta si desea descartarse para mejorar su mano diciendo «Mus» o si prefiere cerrar el cambio diciendo «Corto» (o «No hay mus»). Con la Mano ya fijada, el Mus se consulta por parejas: primero hablan entre sí los dos compañeros de la pareja de la Mano (en cualquier orden dentro de su pareja) y, solo si ambos piden Mus, hablan después los dos integrantes de la pareja del Postre.",
      },
      {
        heading: "Descarte unánime o corte inmediato",
        body: "Para que haya descarte es imprescindible que los cuatro jugadores digan «Mus». Si los cuatro están de acuerdo, cada uno arroja boca abajo al centro entre 1 y 4 cartas y el Postre le repone esa misma cantidad desde el mazo siguiendo el orden de Mano a Postre (si el mazo se agota, se barajan los descartes de rondas previas). Este proceso se repite hasta que cualquier jugador diga «Corto»: basta un solo corte para detener los cambios y abrir la disputa de la mano.",
      },
    ],
  },
];
