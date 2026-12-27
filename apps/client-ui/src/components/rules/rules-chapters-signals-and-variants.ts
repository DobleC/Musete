import type { RulesManualChapter } from "./rules-manual-types.js";

/**
 * Capítulos 8 y 9: repertorio reglamentario de señas y variantes tradicionales españolas.
 */
export const SIGNALS_AND_VARIANTS_CHAPTERS: readonly RulesManualChapter[] = [
  {
    id: "senas-tradicionales",
    shortTitle: "Señas",
    title: "Las Señas Tradicionales entre Compañeros",
    lead: "Pasar señas al compañero mediante gestos discretos es completamente legal en el Mus y constituye una de sus señas de identidad frente a cualquier otro juego de cartas.",
    sections: [
      {
        heading: "Para qué sirven y prohibición de mentir",
        body: "Como los compañeros no pueden hablarse en voz alta sobre sus cartas, emplean gestos codificados del rostro y los hombros para orientarse al cortar el Mus, pedir descarte o decidir quién ataca y quién defiende un envite. Rige una norma estricta: está terminantemente prohibido pasar señas falsas; solo es lícito hacer una seña cuando se tienen de verdad las cartas que anuncia.",
      },
      {
        heading: "El riesgo de que el rival «cace» la seña",
        body: "Las señas deben enviarse con disimulo mirando al compañero de enfrente. Si cualquiera de los dos adversarios sorprende el gesto en el momento de realizarse, ha cazado la seña: conoce con exactitud esa jugada y puede aprovechar esa ventaja en los envites. Durante la mano inaugural en la variante de Mus corrido y sin señas, todo gesto queda prohibido.",
      },
    ],
    signalsTable: [
      { name: "2 Reyes", meaning: "Pareja exacta de Cerdos", gesture: "Morder el centro del labio inferior" },
      { name: "3 Reyes", meaning: "Medias (o cuatro) de Cerdos", gesture: "Morder un lado del labio inferior" },
      { name: "2 Pitos", meaning: "Pareja exacta de Pitos", gesture: "Sacar la punta de la lengua al centro" },
      { name: "3 Pitos", meaning: "Medias (o cuatro) de Pitos", gesture: "Sacar la lengua hacia un lado" },
      { name: "Medias", meaning: "Tres cartas iguales", gesture: "Torcer la boca hacia un lado" },
      { name: "Duples", meaning: "Doble pareja o cuatro iguales", gesture: "Elevar ambas cejas a la vez" },
      { name: "31 — La Una", meaning: "Juego máximo de 31 puntos", gesture: "Guiñar un ojo" },
      { name: "30 al Punto", meaning: "Punto máximo sin llegar a Juego", gesture: "Alzar ambos hombros" },
      { name: "Ciego", meaning: "Sin Pares ni Juego", gesture: "Cerrar ambos ojos un instante" },
    ],
  },
  {
    id: "variantes-tradicionales",
    shortTitle: "Variantes",
    title: "Variantes y Costumbres Tradicionales",
    lead: "Aunque el esqueleto de los cuatro lances es común en toda España, la tradición del Mus reúne modalidades y lances especiales que las parejas acuerdan antes de empezar la vaca.",
    sections: [
      {
        heading: "Modalidades de baraja y extensión de la vaca",
        body: "La diferencia histórica principal separa el Mus de 8 Reyes (predominante en ambas Castillas, Madrid, Andalucía, Aragón y Levante, con abundancia de Duples y Juego) del Mus de 4 Reyes (propio del País Vasco, Navarra y La Rioja, más táctico y de cartas bajas). Del mismo modo, las mesas acuerdan jugar cada juego a 40 piedras (8 amarracos) o a 30 piedras (6 amarracos), y disputar la vaca al mejor de 3 o al mejor de 5 juegos.",
      },
      {
        heading: "Mus corrido y sin señas en la primera mano",
        body: "Es la fórmula tradicional para adjudicar sobre el paño quién lleva la primera Mano al comenzar una vaca. En esa mano inicial nadie es Mano todavía y las señas están prohibidas hasta que termine la ronda. Los jugadores hablan de uno en uno hacia la derecha; cada vez que los cuatro piden Mus y se descartan, el mazo corre un puesto a la derecha. El primer jugador que dice «Corto» queda proclamado Mano oficial de esa ronda (y el de su izquierda, Postre).",
      },
      {
        heading: "La Rebonita (o 31 Real verdadera)",
        body: "En reglamentos estrictos como el de Fournier todas las combinaciones de 31 puntos empatan entre sí y se resuelven por la Mano. Sin embargo, en numerosas regiones se reconoce la 31 Real o Rebonita: reunir exactamente el 7 de Bastos, el 7 de Espadas, el 7 de Copas y la Sota de Oros. Es la única jugada del Mus donde importan los palos y vence en el Juego a cualquier otro 31 aunque vaya de Postre contra la Mano.",
      },
      {
        heading: "El Perete (Tanganete o Peterete)",
        body: "Recibir un 4, un 5, un 6 y un 7 de cualquier palo conforma una mano célebre por su nulidad (suma 22 al Punto, sin Pares y sin cartas altas ni bajas). En las mesas que juegan con El Perete, quien descubre estas cuatro cartas canta «¡Perete!» y pasa a hablar antes que nadie para elegir entre cortar o pedir Mus; si pide Mus, el descarte queda obligado para los cuatro jugadores sin que nadie pueda cortar, permitiendo a los demás tirar entre 0 y 4 cartas (pudiendo descartar 0 para conservar una mano ya ligada).",
      },
    ],
  },
];
