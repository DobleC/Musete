import type { RulesManualChapter } from "./rules-manual-types.js";

/**
 * Capítulos 5 a 7: los cuatro lances, mecánica de envites/órdago y tanteo tradicional.
 */
export const LANCES_AND_BETS_CHAPTERS: readonly RulesManualChapter[] = [
  {
    id: "cuatro-lances",
    shortTitle: "Los 4 Lances",
    title: "Los Cuatro Lances: Grande, Chica, Pares y Juego",
    lead: "Cortado el Mus, con esas mismas cuatro cartas se disputan cuatro fases sucesivas llamadas lances, siempre por este orden: Grande, Chica, Pares y Juego (o Punto).",
    exampleCards: [
      { cardId: "oros_12", caption: "Cerdo · 10 pts" },
      { cardId: "espadas_12", caption: "Cerdo · 10 pts" },
      { cardId: "copas_3", caption: "Cerdo en 8R · 10 pts" },
      { cardId: "bastos_1", caption: "Pito · 1 pto (31)" },
    ],
    sections: [
      {
        heading: "Orden de palabra en los lances",
        body: "En el primer lance (La Grande) abre la palabra el jugador que ha cortado el Mus, continuando el turno hacia su derecha. A partir del segundo lance (La Chica) y en todos los demás, vuelve a abrir siempre la Mano (o el jugador elegible más cercano a la Mano).",
      },
      {
        heading: "1.º La Grande y 2.º La Chica",
        body: "En estos dos primeros lances compiten siempre los cuatro jugadores comparando sus cartas una por una:",
        bullets: [
          "La Grande: vence quien tenga las cartas más altas ordenadas de mayor a menor. Se compara primero la carta más alta de cada mano; si empatan, la segunda; luego la tercera y la cuarta. Ejemplo: Cerdo-6-5-Pito gana a Caballo-Caballo-Caballo-Sota porque el Cerdo supera al Caballo.",
          "La Chica: vence quien lleve las cartas más bajas ordenadas de menor a mayor (mandan los Pitos). Ejemplo: Pito-Pito-Cerdo-Cerdo gana a Pito-4-4-4 porque su segunda carta más baja (Pito) es menor que el 4.",
        ],
      },
      {
        heading: "3.º Los Pares",
        body: "De Mano a Postre, cada jugador declara con la verdad si lleva dos o más cartas de igual valor («Sí» o «No»). Si nadie lleva Pares, el lance se salta; si solo una pareja tiene Pares, no se apuesta y los cobra al final; si ambas parejas tienen, apuestan únicamente quienes llevan Pares. Al recuento, la pareja ganadora cobra la suma de los Pares de sus dos miembros:",
        bullets: [
          "Duples (3 piedras): dos parejas distintas (ej. dos Cerdos y dos Sotas) o cuatro cartas iguales (ej. cuatro Cerdos, que equivalen a dos parejas de Cerdos). Entre dos Duples manda la pareja más alta; si empatan, decide la segunda pareja y después la Mano.",
          "Medias (2 piedras): tres cartas iguales y una desigual. Ganan las Medias de valor más alto.",
          "Par simple (1 piedra): dos cartas iguales y dos desiguales. Gana el Par más alto; las cartas sueltas jamás desempatan ni en Par ni en Medias.",
        ],
      },
      {
        heading: "4.º El Juego o el Punto",
        body: "Se suman los puntos de las cuatro cartas: cada figura (Rey/Cerdo, Caballo y Sota, más el 3 en 8 Reyes) vale 10 puntos, y las demás valen su índice efectivo (el Pito vale 1 punto). Cada jugador declara de Mano a Postre si alcanza 31 o más puntos:",
        bullets: [
          "El Juego (con 31 o más puntos): si solo una pareja tiene Juego, lo cobra al final sin apuestas; si ambas tienen, apuestan solo los jugadores con Juego. La pareja vencedora suma los Juegos de sus dos compañeros.",
          "Jerarquía del Juego (de mejor a peor): 31 («La Una», vale 3 piedras) > 32 > 40 > 37 > 36 > 35 > 34 > 33 (estos siete valen 2 piedras cada uno). Las sumas 38 y 39 no existen al no haber ochos ni nueves.",
          "El Punto (si nadie llega a 31): cuando los cuatro quedan en 30 o menos, compiten todos por acercarse más a 30 (30 > 29 > 28 > ... > 4), con valor base de 1 piedra para la pareja ganadora.",
        ],
      },
    ],
  },
  {
    id: "apuestas-ordago",
    shortTitle: "Apuestas",
    title: "Las Apuestas: Paso, Envido, Dejada y Órdago",
    lead: "En cada lance con disputa los jugadores elegibles deciden por turno si pasan sin arriesgar piedras extra o si desafían a la pareja contraria apostando.",
    sections: [
      {
        heading: "Lance «en paso» y apertura con «Envido»",
        body: "Si todos los participantes del lance dicen «Paso», el lance queda en paso hasta el recuento final: quien lo gane al enseñar las cartas cobrará 1 piedra en Grande, Chica o Punto, o bien los tantos propios de sus jugadas en Pares y Juego. Para abrir apostando se dice «Envido», que equivale al mínimo de 2 piedras, o se anuncia una cifra mayor («Envido 5»).",
      },
      {
        heading: "Respuestas: «Quiero», subida y «No quiero» (Dejada)",
        body: "Ante cualquier apuesta hablan únicamente los rivales elegibles, empezando siempre por el adversario sentado a la derecha de quien apostó; si ese primer defensor dice «No quiero», su compañero (si compite en el lance) puede asumir la defensa:",
        bullets: [
          "«Quiero»: acepta el envite. Las cartas siguen ocultas y la apuesta queda cerrada para pagarse al descubrir las manos en el recuento final.",
          "Subir («Envido más» o «Reenvido»): acepta implícitamente lo apostado y suma al menos 2 piedras más encima. Ejemplo: si una pareja envida 2 y la otra sube 3 más, querer supone jugarse 5 piedras en ese lance.",
          "«No quiero» de ambos rivales (Dejada): la pareja defensora renuncia al lance. Quien apostó cobra en el acto 1 piedra de dejada si fue el primer envite, o bien las piedras que ya estaban puestas antes de la última subida (en el ejemplo de 2 y 3 más, rechazar la subida entrega las 2 piedras iniciales).",
        ],
      },
      {
        heading: "Efecto de la Dejada sobre Pares, Juego y Punto",
        body: "En Grande y Chica, un lance ganado por dejada queda saldado con las piedras cobradas al retirarse el rival. En cambio, en Pares, Juego y Punto, la pareja que forzó el abandono cobra la dejada en el momento y, además, suma en el recuento final el valor propio de sus Pares, de sus Juegos o la piedra del Punto (salvo que alguien cierre antes el juego).",
      },
      {
        heading: "El «Órdago»",
        body: "Del euskera hor dago («ahí está»), el Órdago apuesta de una vez todas las piedras necesarias para ganar el juego entero. Si ambos rivales dicen «No quiero», se cobra como dejada (1 piedra si fue directo, o la apuesta previa si hubo envites anteriores). Si un rival responde «Quiero», se interrumpe la mano: los cuatro descubren sus cartas en el acto y quien gane ese lance se adjudica el juego.",
      },
    ],
  },
  {
    id: "amarracos-salirse",
    shortTitle: "Tanteo",
    title: "El Tanteo: Piedras, Amarracos, «Para salirse» y «¡Fuera!»",
    lead: "En el Mus tradicional la cuenta no se lleva con lápiz y papel, sino repartiendo entre los dos compañeros las piedras unitarias y los amarracos de cinco tantos.",
    sections: [
      {
        heading: "Piedras (1 tanto) y amarracos (5 piedras)",
        body: "En el centro de la mesa se coloca un platillo o montón común de tantos (garbanzos, alubias o piedrecillas). Dentro de cada pareja se dividen las funciones: uno de los jugadores guarda delante de sí las piedras sueltas (cada piedra vale 1 tanto) y su compañero de enfrente custodia los amarracos (cada amarraco vale 5 piedras). Cada vez que el primero reúne 5 piedras, las devuelve al centro y su socio toma 1 amarraco, hasta alcanzar las 40 piedras (8 amarracos) o 30 piedras (6 amarracos) del juego.",
      },
      {
        heading: "Estado «Para salirse» (a 5 o menos piedras)",
        body: "Cuando una pareja llega al menos a 35 piedras en un juego a 40 (o a 25 piedras en un juego a 30), entra en situación de «Para salirse». En ese instante devuelve sus amarracos al centro de la mesa para avisar abiertamente a los contrarios de que está en el último amarraco, manteniendo delante únicamente las piedras sueltas (de 0 a 4) que le restan dentro de ese tramo final.",
      },
      {
        heading: "Orden del recuento final y canto de «¡Fuera!»",
        body: "Concluido el cuarto lance, los cuatro jugadores descubren sus manos y se liquidan los tantos pendientes siguiendo un orden inalterable: 1.º Grande, 2.º Chica, 3.º Pares y 4.º Juego (o Punto). En el instante exacto en que una pareja alcanza las 40 (o 30) piedras —sea cobrando una dejada a mitad de mano o sumando un lance en el recuento— canta «¡Fuera!»: se sale, gana el juego y los lances posteriores ya no se cuentan.",
      },
    ],
    callout:
      "El orden de cobro decide finales ajustados: con 39 piedras propias, ganar la Grande en paso da el juego antes de que llegue a contarse el Juego.",
  },
];
