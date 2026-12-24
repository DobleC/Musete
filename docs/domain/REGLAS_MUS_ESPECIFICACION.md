# Especificación Computacional Exacta del Reglamento del Mus (`mus-engine`)

Este documento traduce el reglamento oficial del Mus a reglas lógicas deterministas sin ninguna ambigüedad para la implementación de `packages/mus-engine`.

---

## 1. Configuración de Sala (`RoomRulesConfig`) y Valores por Defecto en **Musete**

```typescript
export interface RoomRulesConfig {
  /** '8_REYES' (12 y 3 son Reyes/Cerdos; 1 y 2 son Pitos) | '4_REYES' (valor facial natural) */
  deckMode: "8_REYES" | "4_REYES";
  /** Tantos necesarios para ganar un Juego (por defecto 40: 8 amarracos de 5 tantos) */
  targetScore: 40 | 30;
  /** Juegos necesarios para ganar una Vaca (por defecto 3 juegos) */
  gamesPerVaca: 3 | 5;
  /** Si La Rebonita / Real verdadera (7B+7E+7C+10O) gana a cualquier otra 31 incluso siendo Postre */
  enableLaReal: boolean;
  /** Si en la primera mano de cada vaca hay Mus corrido y sin señas hasta cortar */
  enableMusCorridoFirstHand: boolean;
  /** Si cuando quien tiene El Perete (4, 5, 6 y 7) pide Mus se fuerza el descarte permitiendo tirar 0 cartas */
  enablePerete: boolean;
  /** Modo de señas: presencial por defecto; digital opcional o con CPUs */
  signalsMode: "PRESENCIAL_FISICO" | "DIGITAL_TACTIL";
}

export const DEFAULT_ROOM_RULES: RoomRulesConfig = {
  deckMode: "8_REYES",
  targetScore: 40,
  gamesPerVaca: 3,
  enableLaReal: true,
  enableMusCorridoFirstHand: true,
  enablePerete: true,
  signalsMode: "PRESENCIAL_FISICO",
};
```

---

## 2. Geometría de la Mesa, Parejas y Orden de Turno

- **Asientos (`SeatIndex`):** `0 | 1 | 2 | 3` dispuestos circularmente en orden de habla ($0 \to 1 \to 2 \to 3 \to 0$).
- **Parejas (`TeamId`):**
  - `TEAM_A`: Asientos `0` y `2` (sentados frente a frente).
  - `TEAM_B`: Asientos `1` y `3` (sentados frente a frente).
- **Jerarquía Posicional en cada Mano (`manoSeat: SeatIndex`):**
  - Si `manoSeat = M`, el orden de precedencia de los 4 asientos es:
    $$
\text{Orden}(M) = [M,\ (M+1)\bmod 4,\ (M+2)\bmod 4,\ (M+3)\bmod 4]
$$
  - El primero ($M$) es **Mano** y el último ($(M+3)\bmod 4$) es **Postre**.
  - **Regla Universal de Desempate:** En cualquier lance (Grande, Chica, Pares, Juego o Punto), si dos jugadores rivales tienen exactamente la misma jugada normalizada, **gana siempre el jugador que aparezca antes en $\text{Orden}(M)$**.
  - Al terminar una mano (sin que termine el juego), `manoSeat` avanza a `(manoSeat + 1) % 4`.

---

## 3. Baraja, Equivalencia de Rangos y Valor de Cartas

El mazo de juego de `@musete/mus-engine` consta exactamente de **40 cartas**:
- Palos (`Suit`): `'oros' | 'copas' | 'espadas' | 'bastos'` (los palos **nunca** tienen jerarquía entre sí en el Mus).
- Valores faciales en el mazo (`FaceValue`): `1, 2, 3, 4, 5, 6, 7, 10, 11, 12` (los `8` y `9` jamás entran al mazo de Mus).

### 3.1 Función de Normalización de Rango (`EffectiveRank`)
Para comparar cartas en Grande, Chica y Pares, cada carta se transforma según `deckMode`:
- En modo **`8_REYES`** (por defecto):
  - `3` $\mapsto$ `12` (Rey)
  - `2` $\mapsto$ `1` (Pito)
  - El conjunto de rangos efectivos posibles es $\lbrace 12, 11, 10, 7, 6, 5, 4, 1 \rbrace$.
- En modo **`4_REYES`**:
  - Cada carta conserva su valor facial $\lbrace 12, 11, 10, 7, 6, 5, 4, 3, 2, 1 \rbrace$.

### 3.2 Función de Valor Puntual para el Lance de Juego (`CardGamePoints`)
- Si el rango efectivo es `12`, `11` o `10` (Reyes, Treses en 8 Reyes, Caballos y Sotas) $\implies$ **`10` puntos**.
- En cualquier otro caso $\implies$ su **rango efectivo** (`7, 6, 5, 4, 3, 2, 1`; por tanto en 8 Reyes el `2` suma `1` punto y el `3` suma `10` puntos).

---

## 4. Fases de una Mano: Mus y Descarte

1. **Reparto Inicial (`DEAL`):** Se entregan 4 cartas a cada jugador y el resto ($40 - 16 = 24$ cartas) queda en `drawPile`.
2. **Fase de Hablar Mus (`SPEAK_MUS`):**
   - **En *Mus corrido y sin señas* (`musCorridoActive === true`, primera mano de la vaca antes de cortar):** la palabra gira individualmente asiento por asiento hacia la derecha según $\text{Orden}(M) = [M,\ (M+1)\bmod 4,\ (M+2)\bmod 4,\ (M+3)\bmod 4]$. Quien dice `CORTAR_MUS` queda proclamado **Mano** oficial ($M$) de esa mano (y el jugador a su izquierda queda de **Postre**).
   - **En manos con Mano fijada (`musCorridoActive === false`):** el Mus se consulta reglamentariamente **por parejas** (`getEligibleMusSpeakers(M, false, musResponses)`):
     1. Habla primero la **Pareja de la Mano** ($M$ y su compañero de enfrente $(M+2)\bmod 4$): ambos miembros tienen el turno habilitado a la vez y pueden pedir `MUS` en cualquier orden entre ellos.
     2. Solo si ambos miembros de la pareja de la Mano se han dado `MUS`, habla la **Pareja del Postre** (el rival situado a la derecha de la Mano $(M+1)\bmod 4$ y el **Postre** $(M+3)\bmod 4$, también en cualquier orden dentro de su pareja).
   - Si los 4 jugadores dicen `MUS`, se pasa a la fase `DISCARD` (selección simultánea sin turno estricto y reposición interna en orden $\text{Orden}(M)$).
   - **Regla de El Perete (`enablePerete === true`):** Si al terminar el reparto o la reposición un jugador recibe `4, 5, 6 y 7`, tras descubrirse las cartas se abre una pausa de feedback de `2s` en la que dicho jugador anuncia `¡Perete!` y pasa a tener **prioridad absoluta para hablar por delante de toda la mesa** (`peretePrioritySeats`): decide si dice `CORTAR_MUS` o `MUS`. Si se da `MUS`, **el Mus queda obligado inmediatamente para todos (`DISCARD`, `pereteForcedMus: true`)** sin que nadie pueda cortar, aunque otros jugadores decidan descartar **`0` cartas** (y no robar ninguna).
   - En el instante en que **cualquiera** de los hablantes dice `CORTAR_MUS` (*"Corto / No hay mus"*), queda cortado de inmediato para toda la mesa y arranca el lance de `GRANDE` abriendo la palabra **el jugador que ha cortado el Mus** (siguiendo el orden circular natural desde su asiento; a partir de `CHICA` se retoma el orden habitual desde la Mano $\text{Orden}(M)$).
3. **Fase de Descarte (`DISCARD`):**
   - Cada jugador selecciona entre **1 y 4 cartas** (o entre **0 y 4 cartas** si el descarte fue forzado por *El Perete*).
   - **Algoritmo de Reposición del Mazo (Invariante de No Contaminación):**
     1. Las cartas descartadas en la ronda actual por los 4 jugadores se colocan en un buffer separado `currentRoundDiscards`.
     2. Se reparten cartas nuevas de `drawPile` en orden $\text{Orden}(M)$.
     3. Si `drawPile` se queda sin cartas suficientes para completar las manos, se baraja `previousDiscards` (descartes de rondas de Mus **anteriores**) usando el generador determinista PRNG y se añade a `drawPile`. Como hay 24 cartas fuera de las manos y a lo sumo se piden 16, **jamás** hace falta usar `currentRoundDiscards` salvo en el caso extremo de que los 4 jugadores pidan exactamente 4 cartas y `drawPile + previousDiscards` sumen 24 (que sigue siendo $\ge 16$).
     4. Terminado el reparto, `currentRoundDiscards` pasa a integrarse en `previousDiscards` y vuelve a empezar `SPEAK_MUS`.

---

## 5. Evaluación Matemática de los Cuatro Lances

### 5.1 La Grande (`GRANDE`)
- Participan siempre los 4 jugadores.
- La mano de cada jugador se ordena por `EffectiveRank` de mayor a menor: $[r _ 1 \ge r _ 2 \ge r _ 3 \ge r _ 4]$.
- Se comparan dos manos **lexicográficamente**: gana quien tenga mayor $r _ 1$; si empatan, mayor $r _ 2$; luego $r _ 3$; luego $r _ 4$. Si las 4 coinciden, gana el más cercano a la Mano.

### 5.2 La Chica (`CHICA`)
- Participan siempre los 4 jugadores.
- La mano de cada jugador se ordena por `EffectiveRank` de menor a mayor: $[r _ 1 \le r _ 2 \le r _ 3 \le r _ 4]$.
- Se comparan dos manos **lexicográficamente hacia abajo**: gana quien tenga menor $r _ 1$ (el Pito `1` es el mejor); si empatan, menor $r _ 2$; luego $r _ 3$; luego $r _ 4$. En empate total, gana el más cercano a la Mano.

### 5.3 Los Pares (`PARES`)
1. **Declaración (en orden $\text{Orden}(M)$):** Cada jugador declara automáticamente con la verdad si lleva Pares (`true` / `false`).
2. **Condición de Disputa del Lance:**
   - Si **ningún jugador** tiene Pares, el lance se salta por completo (0 tantos).
   - Si **solo una pareja** tiene Pares (uno o ambos miembros) y en la pareja rival ninguno tiene Pares, **no hay apuestas**: la pareja con Pares se anota al final de la mano los tantos de valor de sus Pares de paso.
   - Si **al menos un jugador de cada pareja** tiene Pares, el lance se disputa con apuestas (hablando únicamente los jugadores que sí tienen Pares).
3. **Clasificación y Jerarquía de Pares:**
   - **Duples (Categoría 3 — Vale 3 tantos):** Cuatro cartas del mismo rango efectivo $[a, a, a, a]$ (tratado como doble pareja de $a$ y $a$) o dos parejas distintas $[a, a, b, b]$ con $a > b$. Se desempatan comparando primero la pareja alta $a$ y luego la pareja baja $b$.
   - **Medias (Categoría 2 — Vale 2 tantos):** Tres cartas del mismo rango efectivo $[a, a, a, b]$. Se desempata por el rango del trío $a$ (la cuarta carta $b$ **no** influye en Pares).
   - **Par Simple (Categoría 1 — Vale 1 tanto):** Dos cartas iguales $[a, a, b, c]$. Se desempata únicamente por el rango de la pareja $a$ (las cartas sueltas $b, c$ **no** desempatan).
   - **Jerarquía:** $\text{Duples} > \text{Medias} > \text{Par Simple}$. En igualdad total, gana el más cercano a la Mano.

### 5.4 El Juego (`JUEGO`) o El Punto (`PUNTO`)
Sea $S = \sum _ {i=1}^4 \text{CardGamePoints}(c _ i)$ la suma de puntos de la mano:
1. **Caso A — Al menos un jugador tiene $S \ge 31$ (Lance de `JUEGO`):**
   - Declaración en orden $\text{Orden}(M)$ ("Juego sí" si $S \ge 31$, "Juego no" si $S \le 30$).
   - **Jerarquía de sumas de Juego:**
     $$
31 > 32 > 40 > 37 > 36 > 35 > 34 > 33
$$
     *(Nota: 38 y 39 son matemáticamente imposibles con cartas que valen 10 o $\le 7$).*
   - Si solo una pareja tiene jugadores con Juego, no hay apuestas y cobran sus tantos de Juego al final. Si ambas parejas tienen al menos un jugador con Juego, apuestan entre los jugadores con Juego.
   - **Valor de cobro en Juego:** Cada mano con $S = 31$ vale **3 tantos**; cualquier otro Juego ($32..40$) vale **2 tantos**.
2. **Caso B — Ningún jugador de la mesa llega a 31 ($S \le 30$ para los 4) $\implies$ Lance de `PUNTO`:**
   - Participan los 4 jugadores.
   - **Jerarquía de Punto:** Gana quien más se acerque a 30:
     $$
30 > 29 > 28 > \dots > 4
$$
   - **Valor de cobro del Punto:** **1 tanto** base para la pareja ganadora (más la apuesta aceptada si se envidó al Punto).

---

## 6. Máquina de Apuestas en cada Lance Disputado

Dentro de un lance disputado, los jugadores elegibles hablan por orden $\text{Orden}(M)$:
1. **Estado `SIN_APUESTA`:**
   - Si todos los elegibles dicen `PASO`:
     - En Grande y Chica el lance queda **en Paso** (se cobrará **1 tanto** al final de la mano para la mejor jugada).
     - En Pares, Juego y Punto, queda **en Paso** (se cobrarán al final únicamente los tantos propios de las jugadas de la pareja ganadora).
   - Si un jugador $J$ del equipo $T _ 1$ lanza `ENVIDO(n)` (mínimo $n = 2$, donde "Envido" estándar equivale a $n=2$) o `ORDAGO`:
     - Se guarda `previousCommittedBet = 0` y `currentOffer = n` (o `'ORDAGO'`).
     - El turno de respuesta pasa **exclusivamente a los jugadores elegibles del equipo rival $T _ 2$**, empezando siempre por el rival situado físicamente a la derecha de quien acaba de apostar ($(J+1)\bmod 4$ y después $(J+3)\bmod 4$).
2. **Respuesta del Equipo Rival $T _ 2$ ante una Apuesta o Reenvite:**
   - Si el primer miembro elegible de $T _ 2$ dice `NO_QUIERO`, el turno pasa a su compañero (si también es elegible en ese lance) para darle oportunidad de defender el envite.
   - Si **ambos** (o el único elegible de $T _ 2$) dicen `NO_QUIERO` (**Dejada**):
     - **Cálculo de Tantos de Dejada (Cobro Inmediato):**
       - Si `previousCommittedBet === 0` (envite inicial no querido): el equipo atacante $T _ 1$ suma **1 tanto** inmediatamente.
       - Si `previousCommittedBet > 0` (hubo envite previo y luego reenvite u órdago no querido): el equipo atacante $T _ 1$ suma **`previousCommittedBet` tantos** inmediatamente.
       - Si con ese cobro inmediato $T _ 1$ alcanza `targetScore`, el juego se cierra en el acto (*«¡Fuera!»*) sin descubrir cartas ni liquidar lances posteriores.
     - **Efecto de la Dejada en el Recuento Final (`HAND_SHOWDOWN`):**
       - En `GRANDE` y `CHICA`: ya cobrado en dejada (`0` tantos adicionales al cierre).
       - En `PARES` y `JUEGO`: la pareja ganadora de la dejada ($T _ 1$) cobra al cierre el valor intrínseco de los Pares o Juego de sus dos miembros.
       - En `PUNTO`: la pareja ganadora de la dejada ($T _ 1$) cobra también al cierre **1 tanto adicional por el Punto en mesa** (`"Punto tras dejada (+1)"`), siempre que ninguna pareja se haya salido antes.
   - Si algún miembro elegible de $T _ 2$ dice `QUIERO`:
     - Si la oferta era `ORDAGO`: **Resolución Inmediata de Órdago**. Se descubren las 4 manos en el acto, se evalúa exclusivamente ese lance y la pareja ganadora se adjudica el Juego completo (40/30 tantos) inmediatamente.
     - Si la oferta era numérica: queda cerrada y aceptada en `committedBet = previousCommittedBet + currentOffer` para cobrarse al final de la mano.
   - Si algún miembro elegible de $T _ 2$ responde con `REENVIDO(m)` ($m \ge 2$) o `ORDAGO`:
     - `previousCommittedBet` pasa a ser `previousCommittedBet + currentOffer`.
     - `currentOffer` pasa a ser $m$ (o `'ORDAGO'`).
     - La palabra vuelve a los jugadores elegibles de $T _ 1$, empezando por el situado a la derecha del jugador que acaba de reenvidar.

---

## 7. Liquidación al Final de la Mano y Regla de "Estar Fuera" («¡Fuera!»)

Al concluir el último lance (`JUEGO` o `PUNTO`), se descubren las 4 manos (`HAND_SHOWDOWN`) y se liquidan los tantos pendientes en **orden estricto e inalterable**:

1. **Grande:** Si quedó en Paso $\to +1$ tanto a la pareja con mejor Grande. Si hubo apuesta querida (`QUIERO`) $\to +\text{committedBet}$ tantos a la pareja con mejor Grande. (Si hubo dejada `NO_QUIERO`, ya se cobró en el acto y no vuelve a cobrar apuesta aquí).
2. **Chica:** Igual que Grande ($+1$ en Paso, o $+\text{committedBet}$ si hubo `QUIERO`).
3. **Pares:** La pareja con mejores Pares suma la apuesta querida (si hubo `QUIERO`) **más** la suma de tantos intrínsecos de Pares de **los dos miembros de esa pareja ganadora** ($\text{Par}=1, \text{Medias}=2, \text{Duples}=3$).
4. **Juego o Punto:**
   - En `JUEGO`: La pareja con mejor Juego suma la apuesta querida (si hubo `QUIERO`) **más** los tantos intrínsecos de Juego de **los dos miembros de esa pareja ganadora** ($31 \implies 3$ tantos; $32..40 \implies 2$ tantos; sin juego $\implies 0$).
   - **Las 4 variantes de resolución en `PUNTO` (cuando los 4 jugadores declaran *"Juego: No"*, $S \le 30$, quedando `JUEGO` registrado como `SKIPPED`):**
     1. **`Paso × 4`:** al cierre de la mano la pareja con mejor Punto ($30 > 29 > \dots > 4$, desempatando por orden de Mano $\text{Orden}(M)$) cobra **1 tanto de punto** (`"Punto (+1)"`).
     2. **`Envite + No quiero` (Dejada):** la pareja atacante cobra **en el acto 1 tanto de dejada** (o `previousCommittedBet` si era reenvite), cerrando el juego inmediatamente si alcanza `targetScore` (*«¡Fuera!»*); si el juego sigue vivo al llegar al cuarto lance del recuento, esa pareja cobra **también 1 tanto adicional por el Punto en mesa** (`"Punto tras dejada (+1)"`).
     3. **`Envite + Quiero`:** al cierre de la mano la pareja con mejor Punto cobra **`1 + committedBet`** tantos (`Apuesta + Punto (1)`).
     4. **`¡Órdago! + Quiero`:** se resuelve inmediatamente en `ORDAGO_SHOWDOWN` descubriendo las 4 manos al mejor Punto ($30 > 29 > \dots > 4$, desempatando por $\text{Orden}(M)$) y adjudicando el juego completo.

> **Regla Crítica de Corte ("Estar Fuera" / «¡Fuera!»):** Cada lance (y cada cobro inmediato de dejada durante la mano) incrementa el marcador del equipo ganador paso a paso. En el exacto instante en que el marcador de un equipo alcanza o supera `targetScore` (`40` o `30`), la pareja **está Fuera** (**¡Fuera!**): **el Juego termina inmediatamente** y no se contabilizan los lances posteriores pendientes. La pareja que alcanza $\lceil \text{gamesPerVaca} / 2 \rceil$ juegos ganados (`2` en mejor de 3, `3` en mejor de 5) se adjudica la **Vaca**.

---

## 8. Canal de Señas (`EMIT_SIGNAL`), Veracidad Obligatoria y Caza (`INTERCEPT_SIGNAL`)

En modo `DIGITAL_TACTIL` (y fuera de la primera mano de *Mus corrido y sin señas*, donde `signalsProhibited === true`), cualquier jugador puede emitir una de las 9 señas codificadas (`SignalCode`):

- **Prohibición de mentir en las señas (`isSignalValidForHand`):** El motor valida estrictamente que la seña emitida corresponda a las cartas actuales del emisor (rechazando con `UNTRUTHFUL_SIGNAL` cualquier seña falsa):
  - `DOS_REYES` / `DOS_ASES`: exactamente `2` Reyes (Cerdos) o `2` Pitos.
  - `TRES_REYES` / `TRES_ASES`: `3` o `4` Reyes o Pitos.
  - `MEDIAS`: trío exacto (`category === "MEDIAS"`).
  - `DUPLES`: doble pareja o cuatro cartas iguales (`category === "DUPLES"`).
  - `TREINTA_Y_UNA`: Juego exacto de `31` puntos.
  - `TREINTA_PUNTO`: `30` al Punto (sin Juego).
  - `CIEGO`: sin Pares (`category === "NONE"`) y sin Juego ($S \le 30$).
- **Intercepción Rival (`INTERCEPT_SIGNAL`):** Mientras `lastSignal` permanece activa y no interceptada en la ronda actual de descarte (limpiándose al completarse `DISCARD_COMPLETED`), cualquiera de los dos jugadores del equipo rival puede ejecutar `INTERCEPT_SIGNAL`, revelando públicamente el `SignalCode` cazado para toda la mesa.
