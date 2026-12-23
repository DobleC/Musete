# Síntesis de Fuentes Reglamentarias Oficiales del Mus

Este archivo registra el contraste y extracción de las fuentes normativas empleadas para formalizar `docs/domain/REGLAS_MUS_ESPECIFICACION.md`:

1. **Fuente 1 (`https://www.cccj.es/reglaments/mus.htm`) — Reglamento Clásico de Competición:**
   - Define la estructura de mesa de 4 jugadores formando 2 parejas cruzadas.
   - Orden de juego de derecha a izquierda (sentido antihorario en mesa física, o índice secuencial $0 \to 1 \to 2 \to 3 \to 0$ donde $0$ es Mano y $3$ es Postre).
   - Regula el Mus corrido en la primera mano tras el sorteo inicial, la petición de Mus ("Mus" / "No hay mus"), y la prohibición de enseñar o declarar cartas durante la mano.

2. **Fuente 2 (`https://www.asesmus.com/wp-content/uploads/2022/06/RegMusBIZKAIA.pdf`) — Reglamento ASESMUS / Federación:**
   - Detalla el régimen de competición, el valor de los amarracos (5 piedras o tantos equivalen a 1 amarraco), la liquidación en orden estricto de lances (Grande, Chica, Pares, Juego o Punto), y las situaciones de "Estar Adentro" (cuando a una pareja le faltan pocos tantos para alcanzar el límite del juego).
   - Especifica la regla de oro de los desempates: en caso de igualdad exacta de jugada en cualquier lance, gana el jugador más cercano a la Mano (o la Mano misma).

3. **Fuente 3 (`https://www.nhfournier.es/como-jugar/mus/`) — Reglamento Oficial Naipes Heraclio Fournier:**
   - Establece la composición de la baraja española para el Mus: **40 cartas** (suprimiendo todos los `8` y `9` de los cuatro palos: Oros, Copas, Espadas y Bastos).
   - Distingue claramente la modalidad de **4 Reyes** (jerarquía natural: `R, C, S, 7, 6, 5, 4, 3, 2, A`) y la modalidad mayoritaria en España de **8 Reyes y 8 Ases/Pitos** (donde los `3` tienen exactamente el mismo valor y rango que los Reyes `12`, y los `2` tienen exactamente el mismo valor y rango que los Ases/Pitos `1`).
   - Fija la tabla de puntos para el lance de Juego: figuras (`12, 11, 10` y `3` en modo 8 reyes) valen `10` puntos; las demás cartas valen su índice facial (con el `2` valiendo `1` punto en modo 8 reyes/8 pitos).
   - Orden de Juego: `31 > 32 > 40 > 37 > 36 > 35 > 34 > 33`. Si nadie suma 31 o más, se juega al **Punto**, donde la mejor jugada es `30`, seguida de `29`, `28`... hasta `4`.

4. **Fuente 4 (`https://tiltbilliardclub.com/wp-content/uploads/2018/07/reglas-mus.pdf`) — Manual de Club y Torneos (8 Reyes / 40 Tantos):**
   - Formaliza los cobros adicionales por jugadas ganadoras:
     - **Grande y Chica:** 1 tanto en paso (si todos pasan y nadie envida), o los tantos de la apuesta aceptada +0 extra (en Grande/Chica solo se cobra la apuesta, o 1 tanto de paso si nadie apostó, o el tanto de dejada si no se quiso el envite).
     - **Pares:** Además de la apuesta aceptada (o en paso), la pareja ganadora del lance suma los tantos propios de las jugadas de **ambos miembros de la pareja ganadora**: Par = 1 tanto, Medias = 2 tantos, Duples = 3 tantos.
     - **Juego:** Además de la apuesta aceptada (o en paso), la pareja ganadora del lance suma por las jugadas de Juego de **ambos miembros de la pareja ganadora**: tener `31` vale 3 tantos; cualquier otro Juego (`32..40`) vale 2 tantos.
     - **Punto:** Vale 1 tanto de bonificación base para la pareja ganadora más la apuesta aceptada (si la hubo).
