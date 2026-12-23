# Tomo II — Sinergia de Pareja, Protocolo de Señas y Guerra de Caza (`Bloques 3 y 6`)

**Navegación de la Colección:** [Índice Maestro](./GUIA_MAESTRA_MUS_OPTIMO.md) · [Tomo I: Corte, Descarte y Mazo](./01_CORTE_DESCARTE_Y_MAZO.md) · **[Tomo II: Sinergia de Pareja y Señas](./02_SINERGIA_PAREJA_Y_SENAS.md)** · [Tomo III: Ataque, Defensa y Lectura Rival](./03_ATAQUE_DEFENSA_Y_LECTURA_RIVAL.md) · [Tomo IV: Final de Juego («Para salirse»)](./04_FINAL_DE_JUEGO_PARA_SALIRSE.md)

---

> [!IMPORTANT]
> **Base Empírica Verificada (`100 %` Exactitud de Motor y Coliseo):** Todas las matrices de corte cruzado, giros de descarte complementario (`discardFlips`), márgenes de deferencia defensiva, frecuencias de envite-cebo, umbrales bayesianos de emisión y respuestas de contra-explotación por *caza* de este tomo emanan sin redondeos inventados de `playbook-stats.json`, del barrido controlado `signal-caza-sweep.json` (`11 264` vacas / `475 133` manos con números aleatorios comunes) y de los módulos cognitivos de **`CPU · Extrema`** (`extreme-mus-discard.ts`, `extreme-betting.ts`, `extreme-equity-eval.ts` y `bot-signals.ts`).

El aficionado juega al Mus mirando sus `4` cartas contra otras tres personas. El campeón juega al Mus **administrando un inventario conjunto de `8` cartas repartidas en dos sillas**, conectadas por un canal de señas estrecho, ruidoso y vigilado por cuatro ojos enemigos. Este segundo tomo reúne los dos bloques donde una pareja compenetrada multiplica su Elo sin necesitar mejores cartas: la **Sinergia Interna de Pareja (`Bloque 3`)** y la **Guerra de Información, Silencio de Mano y *Playbook* de Caza (`Bloque 6`)**.

---

## Bloque 3 — Sinergia Total con el Compañero (Jugar con 8 Cartas)

### 3.1 Matriz Maestra `(Tu Mano × Las 9 Señas del Socio)`: Cuándo Cortar, Cuándo Dar Mus y la Trampa Mortal de *«Para salirse»*

Cuando tu compañero te pasa una seña reglamentaria antes de hablar el Mus (en cualquier mano con Mano fijada; recuerda que en **Mus corrido y sin señas** toda comunicación está prohibida), las nueve señas del catálogo oficial no pesan igual. `EXTREMA` las divide en **tres escalones tácticos** con efectos matemáticos radicalmente distintos sobre tu umbral de corte:

1. **Las 5 Señas Mayores de Corte Automático (`Treinta y una`, `Duples`, `Tres Cerdos`, `Tres Pitos` y `Medias`):** Ordenan **cortar inmediatamente** aunque tú sostengas *Mus Negro* absoluto en el Postre (`11-7-6-4`)... **salvo en las dos excepciones vitales que verás justo debajo**.
2. **Las 3 Señas de Apoyo Intermedio (`Treinta al Punto`, `Dos Cerdos` y `Dos Pitos`):** No fuerzan un corte suicida si vas ciego, pero **rebajan tu umbral posicional en `-0.65` puntos de EV**, convirtiendo manos bisagra que en solitario pedían Mus en cortes ganadores de pareja.
3. **La Seña de Alerta Defensiva (`Ciego` / *Mus Negro*):** Significa *"estoy vacío en los cuatro lances; no cuentes conmigo"*. **Penaliza tu umbral sumándole `+0.85` puntos de EV**, vetando cortes marginales donde ibas a pelear uno contra dos.

#### Tabla 3.1A — Matriz Maestra en el Postre con Marcador Abierto (`10–10`, `8 Reyes`) y Frontera de Señas Intermedias

| Tu Mano Propia (`Rangos Efectivos`) | Sin Seña | **`31`** | **`Duples`** | **`3 Cerdos`** | **`3 Pitos`** | **`Medias`** | **`30 Punto`** (`-0.65`) | **`2 Cerdos`** (`-0.65`) | **`2 Pitos`** (`-0.65`) | **`Ciego`** (`+0.85`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| ***Mus Negro*** (`11-7-6-4`) | Mus | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | Mus | Mus | Mus | Mus |
| **`1 Cerdo + basura`** (`12-7-6-4`) | Mus | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | Mus | Mus | Mus | Mus |
| **`1 Pito + basura`** (`7-6-4-1`) | Mus | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | Mus | Mus | Mus | Mus |
| **`Cerdo + Pito + 7 + 4`** (`12-7-4-1`) | Mus | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | Mus | Mus | Mus | Mus |
| **`2 Pitos secos`** (`7-5-1-1`) | Mus | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | Mus | Mus | Mus | Mus |
| **`Par de Sotas seco`** (`10-10-6-4`) | Mus | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | Mus | Mus | Mus | Mus |
| **`30 al Punto`** (`12-10-6-4`) | Mus | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | Mus | Mus | Mus | Mus |
| ***Besugo* en Postre** (`12-1-1-1`) | **Mus** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **Mus** |
| **`2 Cerdos + 31`** (`12-12-7-4`) | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** |
| **`Juego 33` con Cerdo** (`12-10-7-4`) | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** |
| ***La Ley del Mus* (`31`)** (`12-11-10-1`) | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** |
| **`3 Cerdos`** (`12-12-12-5`) | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** |
| *Frontera Mano:* **`2 Cerdos secos`** (`12-12-6-4`, `30` Punto) | **Mus** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **Mus** |
| *Frontera Mano:* ***Las de Madrid*** (`12-12-11-7`) o **`11-1-1-1`** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **Mus (Veto)** |

Observa con lupa las tres filas resaltadas en la parte inferior de la Tabla 3.1A:
- **El efecto `-0.65` en acción:** Un ***Besugo* (`12-1-1-1`) en el Postre** (o unos **`2 Cerdos secos` `12-12-6-4` en Mano**) pide **Mus** si el socio está callado, pero en cuanto el socio guiña **`Dos Cerdos`**, **`Dos Pitos`** o **`Treinta al Punto`**, los cuatro lances encajan como un guante y pasa a **CORTAR**. (Y si es **tu propia pareja** quien está *"Para salirse"* con `38–20` a favor, `stopperOpp38Postre`, el *Besugo* en Postre corta incluso `Sin Seña` para rematar en Chica y Medias).
- **El veto `+0.85` de `Ciego`:** Si eres Mano con **`12-12-11-7`** (*Las de Madrid*) o **`11-1-1-1`** (tres Pitos sin Cerdo), en condiciones normales cortarías (`NONE: CORTA`); pero si tu socio te avisa **`Ciego`**, `EXTREMA` **cancela el corte y da Mus** porque tus dos Cerdos o tres Pitos solos no bastan para sostener cuatro lances frente a dos rivales vivos cuando tu compañero aporta cero piedras.

---

#### Tabla 3.1B — ¡LA EXCEPCIÓN MORTAL DE *«PARA SALIRSE»* (`oppRem <= 2`, Marcador `20–38` en Contra)!

> [!WARNING]
> **El Error que Cuesta Campeonatos:** Los lances del Mus se cobran en orden estricto e inalterable: **`1.º Grande -> 2.º Chica -> 3.º Pares -> 4.º Juego / Punto`**, y el juego termina en el milisegundo exacto en que una pareja toca `40` (o `30`) piedras cantando **«¡Fuera!»**. Si los rivales están a `1` o `2` piedras de salirse (`oppRem <= 2`, p. ej. `38` o `39` tantos) y tu socio te pasa la seña de **`Treinta y una` (`31`)**, **`Duples`**, **`Medias`** o **`Tres Pitos`**, **CORTAR CON BASURA ES SUICIDIO MATEMÁTICO**: tu socio lleva `12-11-10-1` o `10-7-7-7`, tú llevas `0` Cerdos y `0` Pitos, y los rivales cobran `+1` en **Grande** y `+1` en **Chica** (o una Dejada) cantando **«¡Fuera!»** antes de que la gloriosa `31` de tu compañero llegue jamás a mostrarse en el cuarto lance.

Comprueba cómo se invierte de cuajo la matriz en el Postre cuando el rival tiene **`38` piedras (`oppRem = 2`)** y tu mano tiene los lances tempranos descubiertos (`earlyLancesExposed`: $\le 1$ Cerdo, $\le 1$ Pito y sin Medias ni Duples):

| Tu Mano en Postre con Rival en `38` (`oppRem = 2`) | ¿Lances Tempranos Cubiertos? | Socio seña **`31`** | Socio seña **`Duples`** | Socio seña **`Medias`** | Socio seña **`3 Pitos`** | Socio seña **`3 Cerdos`** (`1.º Grande`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| ***Mus Negro*** (`11-7-6-4`, `0` Cerdos, `0` Pitos) | **No (Vendidos)** | **MUS (Prohibido cortar)** | **MUS** | **MUS** | **MUS** | **CORTA (Frena en 1.er lance)** |
| **`1 Cerdo + basura`** (`12-7-6-4`) o **`1 Pito + basura`** (`7-6-4-1`) | **No (Vendidos)** | **MUS (Prohibido cortar)** | **MUS** | **MUS** | **MUS** | **CORTA** |
| **`Cerdo + Pito + 7 + 4`** (`12-7-4-1`) | **No (Vendidos)** | **MUS (Prohibido cortar)** | **MUS** | **MUS** | **MUS** | **CORTA** |
| **`Par de Sotas`** (`10-10-6-4`) o **`30 Punto`** (`12-10-6-4`) | **No (Vendidos)** | **MUS (Prohibido cortar)** | **MUS** | **MUS** | **MUS** | **CORTA** |
| **`2 Pitos secos`** (`7-5-1-1`, blinda `Chica`) | **Sí (`2` Pitos)** | **CORTA (Tapón en Chica)** | **CORTA** | **CORTA** | **CORTA** | **CORTA** |
| **`2 Cerdos`** (`12-12-7-4`) o ***Besugo*** (`12-1-1-1`) | **Sí (Tapón firme)** | **CORTA** | **CORTA** | **CORTA** | **CORTA** | **CORTA** |

- **Segunda salvaguarda automática (El Socio Farolero):** Además de la cláusula *"Para salirse"*, si en la memoria pública de la partida tu propio compañero ya acumula peso muestral (`sampleWeight > 0.35`) con una tasa demostrada de faroles y señas falsas superior al **`36 %`** (`bluffRate > 0.36`, arquetipo `COMPA_GATILLO_FACIL`), `EXTREMA` **desactiva por completo el corte automático por seña del socio** (`trustsPartner31AutoCut = false`) y atenúa su crédito de equidad para no inmolarse en órdagos fantasma.

---

### 3.2 Tabla de Descarte Complementario (`PARTNER_GRANDE`, `PARTNER_CHICA`, `PARTNER_PARES`, `PARTNER_JUEGO`)

Cuando la pareja decide darse Mus **después** de haber visto una seña del compañero (por ejemplo, tu socio Mano pasó `Dos Cerdos` o `Dos Pitos` y pidió Mus, o un rival en Postre aún no ha cortado y ya preparas el descarte), **queda prohibido descartar de forma egoísta**.

En `extreme-mus-discard.ts` (`evaluateSynergyTupleEv`), `EXTREMA` modifica el valor de cada mano final según el lance que ya domina tu compañero. El impacto es masivo: en **`8 Reyes`**, la seña del socio **cambia literalmente las cartas que debes tirar en hasta el `29.95 %` de todos los repartos de la baraja**:

| Régimen de Sinergia del Socio | Seña del Compañero | Manos Canónicas que Cambian Descarte (`8R` / `4R`) | **`% de Repartos que Cambian Descarte` (`8R` / `4R`)** | Modificadores Exactos de `evaluateSynergyTupleEv` |
| :--- | :--- | :---: | :---: | :--- |
| **`PARTNER_JUEGO`** | `Treinta y una` (`31`) | `81` / `26` | **`29.95 %`** / `4.15 %` | Bonifica cubrir los lances que el socio deja libres: **`+0.30`** por `>= 2` Pitos, **`+0.26`** por `>= 2` Cerdos y **`+0.16`** por ligar cualquier Par. |
| **`PARTNER_GRANDE`** | `Tres Cerdos` o `Dos Cerdos` | `68` / `27` | **`26.32 %`** / `3.54 %` | **Penaliza `-0.32`** quedarse con `1` Cerdo suelto sin Juego (`-0.22` por `2` Cerdos sin Juego ni Pitos); bonifica **`+0.42`** por `>= 2` Pitos (`+0.14` por `1` Pito), **`+0.28`** por Juego y **`+0.20`** por Par sin Cerdos. |
| **`PARTNER_CHICA`** | `Tres Pitos` o `Dos Pitos` | `59` / `98` | **`21.31 %`** / **`20.86 %`** | **Penaliza `-0.28`** acabar con `1` Pito suelto salvo `31` (`-0.20` por `2` Pitos sin Cerdos); bonifica **`+0.40`** por `>= 2` Cerdos y **`+0.32`** por Juego. |
| **`PARTNER_PARES`** | `Duples` o `Medias` | `20` / `10` | **`12.54 %`** / `0.86 %` | Deja de perseguir parejas bajas estériles y premia extremos puros: **`+0.24`** por `>= 2` Cerdos, **`+0.24`** por `>= 2` Pitos y **`+0.30`** por clavar `31`. |

#### Tabla 3.2B — Ejemplos Reales de Giros de Descarte Complementario (`discardFlips` Verificados)

| Régimen (`Seña Socio`) | Modalidad | Tu Mano (`Rangos`) | `% Repartos` | Descarte Egoísta (Sin Seña) | **Descarte Sinérgico (`EXTREMA`)** | Lógica Maestra de las 8 Cartas |
| :--- | :---: | :--- | :---: | :---: | :---: | :--- |
| **`PARTNER_GRANDE`** *(Socio lleva Cerdos)* | `8 Reyes` | **`12-7-1-1`** *(o `6-1-1`, `5-1-1`)* | `2.9412 %` | Tira `[7, 1, 1]` *(rompe Pitos)* | **Tira solo `[7]`** *(blinda `[12, 1, 1]`)* | Tu socio ya manda en Grande: **prohibido tirar tus dos Pitos** para perseguir Cerdos repetidos. Guardas los Pitos, cierras la Chica y tiras `1` a *Duples Gallegos*. |
| **`PARTNER_GRANDE`** *(Socio lleva Cerdos)* | `8 Reyes` | **`12-10-7-1`** *(o `6-1`, `5-1`, `4-1`)* | `4.4820 %` | Tira `[10, 7, 1]` *(solo Cerdo)* | **Tira `[7, 1]`** *(guarda `[12, 10]`)* | Quedarse con un Cerdo pelado ya no aporta nada (`-0.32`): retienes `[12, 10]` (`20` pts) para fabricar **Juego** que acompañe la Grande del socio. |
| **`PARTNER_GRANDE`** *(Socio lleva Cerdos)* | `8 Reyes` | **`12-7-7-7`** *(o 3 de Rebonita + Cerdo)* | `0.0350 %` | Tira `[7, 7, 7]` | **Tira `[12]` (¡Tira el Cerdo!)** | Con Grande ya comprada por el socio, arrojas sin miedo el **Cerdo aislado** y conservas las Medias de Sietes rumbo a *Cuatro Sietes* o *La Rebonita*. |
| **`PARTNER_GRANDE`** *(Socio lleva Reyes)* | `4 Reyes` | **`10-7-6-1`** *(o `5-1`, `4-1`, `3-1`, `2-1`)* | `1.4005 %` | Tira `[10, 7, 6]` *(guarda Pito)* | **Tira `[7, 6]`** *(guarda `[10, 1]`)* | En `4R`, con Grande asegurada, retienes tanto el **Pito** (Chica) como la **Sota** (`11` pts base hacia `31`). |
| **`PARTNER_CHICA`** *(Socio lleva Pitos)* | `4 Reyes` | **`12-11-7-1`** y **`12-10-7-1`** *(y `6/5/4/3/2-1`)* | `2.8010 %` | Tira `[7]` *(guarda el Pito)* | **Tira `[7, 1]` (¡Arroja el Pito!)** | Como tu socio ya es dueño de la Chica y un Pito suma solo `1` punto, **el Pito estorba para ligar Juego**: lo tiras junto a la carta media para robar figuras y Reyes sobre `[12, 11]`. |
| **`PARTNER_CHICA`** *(Socio lleva Pitos)* | `8 Reyes` | **`12-10-1-1`** | `0.9804 %` | Tira `[10]` *(guarda Pitos)* | **Tira `[1, 1]` (¡Tira los 2 Pitos!)** | Giro radical: desmantelas tu pareja de Pitos redundante y te quedas con `[12, 10]` (`20` pts) para atacar Grande y Juego. |
| **`PARTNER_PARES`** *(Socio lleva Duples)* | `4 Reyes` | **`10-6-6-1`** *(o `5-5`, `4-4`, `3-3`)* | `0.4200 %` | Tira `[6, 6]` *(guarda `[10, 1]`)* | **Tira `[10, 6, 6]`** *(ancla en `[1]`)* | Con Pares blindados por los Duples del socio, rompes la pareja baja y la Sota para pescar `3` cartas limpias apoyado en el Pito de Chica (`[1]`). |
| **`PARTNER_PARES`** *(Socio lleva Duples)* | `8 Reyes` | **`12-11-1-1`** | `0.9804 %` | Tira `[1, 1]` *(busca Juego/Grande)* | **Tira `[11]`** *(guarda `[12, 1, 1]`)* | Como no necesitas fabricar Pares grandes, aseguras simultáneamente los dos extremos (**Chica** con `2` Pitos + ayuda en **Grande** con el Cerdo). |
| **`PARTNER_JUEGO`** *(Socio lleva 31)* | `4 Reyes` | **`10-6-5-1`** *(y todas las `10-x-y-1`)* | `2.8010 %` | Tira `[6, 5]` *(guarda Sota + Pito)* | **Tira `[10, 6, 5]`** *(solo Pito `[1]`)* | Tu socio ya gana el Juego con `31`: perseguir un Juego menor con una triste Sota es inútil; **tiras la Sota** y dejas el **Pito solo** para adueñarte de la Chica y pescar Reyes. |
| **`PARTNER_JUEGO`** *(Socio lleva 31)* | `8 Reyes` | **`12-11-7-6`** *(o `7-5`, `7-4`)* | `1.6806 %` | Tira `[7, 6]` *(guarda `[12, 11]`)* | **Tira `[11, 7, 6]`** *(solo Cerdo `[12]`)* | Renuncias al proyecto de Juego (`[12, 11]`) porque el socio ya tiene `31`, y tiras el Caballo para abrir `3` huecos a **Cerdos y Pitos**. |

> [!TIP]
> **Asimetría Clave entre Tirar un Pito y Tirar un Cerdo:** Fíjate por qué cuando tu socio lleva Chica (`PARTNER_CHICA`) **tiras tus Pitos casi siempre**, mientras que cuando tu socio lleva Grande (`PARTNER_GRANDE`) rara vez tiras tu Cerdo salvo con Medias de Sietes (`12-7-7-7`): ¡porque **el Cerdo sigue valiendo `10` puntos para ligar Juego y `31`**, mientras que el Pito vale `1` mísero punto y bloquea huecos de robo! Con `PARTNER_GRANDE`, en vez de tirar el Cerdo, **dejas de tirar tus Pitos y tus Sotas** para construir Chica y Juego alrededor de él.

---

### 3.3 Coreografía de Apuestas en Pareja: Deferencia Defensiva y Envite-Cebo

Una pareja de élite no solo coordina el Mus; baila sincronizada cuando vuelan las monedas sobre el paño. En Musete el orden reglamentario de respuesta a cualquier envite empieza siempre por el **rival sentado a la derecha del apostador** (primer defensor) y solo pasa a su compañero (segundo defensor) si el primero dice **`No quiero`**.

#### Regla 1 — La Deferencia del Primer Defensor (`+11.32 %` de margen extra, y suelo del `56.00 %` en Punto)

El vicio más caro en defensa consiste en precipitarte a decir **`Quiero`** siendo el primer defensor con una jugada tibia cuando tu compañero todavía habla detrás de ti y aún no ha mostrado debilidad. Al pagar tú con una mano mediocre, **le robas la palabra a tu socio** (que quizá tenía jugada superior para hacer `Reenvido`, o quizá también iba flojo y prefería entregar `-1` piedra limpia).

`EXTREMA` codifica la **Deferencia del Primer Defensor** (`extreme-betting.ts:63, 106-108`) mediante tres candados exactos siempre que tu compañero sea elegible en el lance, hable detrás de ti y no haya emitido seña previa:

1. **En envites normales (`AWAITING_DEFENSE`):** Suma **`firstDefenderDeferMargin = +11.32 %`** (`0.1132`) a la equidad mínima necesaria para decir `Quiero`.
2. **En el lance de `Punto` (`puntoFloor = 56.00 %`):** Impone un **suelo infranqueable del `56.00 %` de equidad condicionada** al primer defensor (incluso bajo presión de cierre salvo último recurso): con `27` o `28` al Punto nunca atascas el bote delante de tu compañero; dices **`No quiero`** y le cedes el testigo por si él esconde `29` o `30`.
3. **Ante un `Órdago` rival (`AWAITING_ORDAGO_DEFENSE`):** Exige un margen adicional de $0.45 \times 11.32\,\% = \mathbf{+5.09\,\%}$ antes de jugarse el juego entero sin consultar al socio. (Y cuando tú eres el **segundo defensor** después de que tu socio haya dicho `No quiero`, `EXTREMA` aplica la actualización bayesiana `1 - (1 - equity) * 0.95` descontando ligeramente los bloqueos perdidos antes de decidir la última trinchera).

| Modalidad y Lance | Mano Propia ante `Envido 2` Rival | Equidad Condicionada (`Mano`) | **1.er Defensor** *(Socio habla detrás)* | **Último Defensor** *(Socio ya dijo No quiero)* | Por Qué Funciona la Delegación |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **`8 Reyes` · `PUNTO`** | **`28 al Punto`** (`12-11-7-1`) | `47.13 %` | **`NO QUIERO`** *(Suelo `56 %`)* | **`QUIERO`** | Como último bastión en Mano `28` defiende rentable (`47.1 %`), pero delante del socio pasas el testigo por si él sostiene `29` o `30`. |
| **`4 Reyes` · `PUNTO`** | **`28 al Punto`** (`12-11-7-1`) y **`27`** (`12-11-6-1`) | `49.66 %` / `32.68 %` | **`NO QUIERO`** *(Suelo `56 %`)* | **`QUIERO`** *(en Mano)* | Evitas pagar contra `29` rival cuando tu socio detrás podría incluso contraatacar con `30`. |
| **`4 Reyes` · `GRANDE`** | **`1 Rey seco`** (`12-7-6-4`) | `39.29 %` | **`NO QUIERO`** *(+`11.32 %`)* | **`QUIERO`** | Un Rey pelado sufre contra `Rey-Caballo`; delegas primero por si tu socio guarda `2 Reyes` o `Rey-Caballo`. |
| **`4 Reyes` · `CHICA`** | **`Pito + 4-4-5`** y **`Pito + 4-6-Rey`** | `46.29 %` / `42.28 %` | **`NO QUIERO`** *(+`11.32 %`)* | **`QUIERO`** | Cedes el turno a tu socio por si él porta `Dos Pitos` o `Pito-Dos`; si ya foldeó, un Pito en Mano paga el envite corto. |
| **`4 Reyes` · `PARES`** | **`Par de Sotas`** (`10-10-7-4`) | `31.23 %` | **`NO QUIERO`** *(+`11.32 %`)* | **`QUIERO`** | Si ambos compañeros declaráis *"Pares: Sí"*, jamás pagues primero con Sotas cuando tu socio detrás puede llevar Reyes, Medias o Duples. |

---

#### Regla 2 — El Envite-Cebo de 2 Piedras (`28.08 %` de Frecuencia Efectiva hacia la Guillotina del Socio)

Imagina esta escena real de campeonato: estás en Mano o silla intermedia con `11-7-6-4` (basura total en Grande), nadie ha apostado todavía (`NO_BET`), y tu compañero sentado detrás de ti te ha pasado limpiamente la seña de **`Tres Cerdos`** (sin ser cazado). ¿Qué hace un novato entusiasmado? Abre `Envido 5` de cara con basura *"porque vamos ganando"*, espantando al instante a los dos rivales y cobrando `1` triste piedra de Dejada. ¿Y qué hace un jugador pasivo? Dice `Paso` el `100 %` de las veces, volviéndose transparente.

`EXTREMA` ejecuta una obra de arte de teoría de juegos (`extreme-betting.ts:134-163`):

1. **Prohibido inflar el bote con el dinero del socio (`activeLeadEquity = soloEquity`):** Cuando tu compañero habla detrás con seña máxima, `EXTREMA` evalúa su apertura de valor mirando **solo sus propias cartas** (`soloEquity`), de modo que el **`71.92 %` de las veces dice `Paso`** con cara de póquer para dejar que los rivales ataquen de farol o que el socio envide con naturalidad.
2. **El Envite-Cebo de `2` piedras (`0.5 * partnerBaitBetFreq = 0.5 * 0.5616 = 28.08 %`):** Exactamente en el **`28.08 %` de las ocasiones** (algo más de **una de cada cuatro veces**) en que se cumplen las **5 condiciones del cebo** —(i) lance en `NO_BET`, (ii) socio elegible sentado detrás de ti, (iii) socio con seña reina exacta del lance (`31` en Juego, `Duples` en Pares, `3 Cerdos` en Grande o `3 Pitos` en Chica), (iv) seña **no interceptada** en la ronda, y (v) tu propia mano es basura (`soloEquity < 45 %`)—, tú abres suavemente **`Envido 2`**.
3. **El efecto guillotina:** El rival que lleva `Dos Cerdos` o `Juego de 32` mira tu silla, te cree intentando robar en posición adelantada y te suelta un alegre **`Reenvido 2` (o `4`)**... aterrizando de cabeza en las fauces de tu compañero trasero, que descarga el mazo con un nuevo `Reenvido` u `Órdago`. Esta maniobra explica por qué en el *holdout* los ataques con mano propia ligera de `EXTREMA` ganan el **`37.75 %` de los showdowns pagados** y acumulan **`+192 733` piedras netas (`+0.4241` por envite)**, mientras que `FAROLERO` pierde `-3 030` piedras.

```mermaid
flowchart TD
    A["Tu turno en NO_BET · Socio habla detrás con Seña Reina\n(31 / Duples / 3 Cerdos / 3 Pitos) NO cazada"] --> B{"¿Tu mano propia tiene\nsoloEquity >= Umbral?"}
    B -- "Sí (ambos vais fuertes)" --> C["Abre por valor normal\n(Envido 2..5)"]
    B -- "No: llevas basura (< 45%)" --> D["Estrategia Mixta de Emboscada"]
    D -- "71.92% de las veces" --> E["Di PASO con calma:\ndeja farolear al rival o que abra tu socio"]
    D -- "28.08% de las veces (Cebo)" --> F["Abre ENVIDO 2:\nProvoca el Reenvido rival directo a la guillotina de tu socio"]
```

---

## Bloque 6 — Guerra de Información: Protocolo de Señas, Silencio de Mano y *Playbook* de Caza

### 6.1 La Ley Cóncava de Intercepción Dual y la Matriz Óptima de Emisión

Cada vez que lanzas una seña, **dos rivales independientes** intentan cazarla con probabilidad individual $p$ por silla. La probabilidad de que el **equipo enemigo** intercepte tu telegrama sigue la curva cóncava:

$$P_{\text{equipo}}(p) = 1 - (1 - p)^2 = 2p - p^2$$

Esto significa que el peligro real en mesa es casi el doble de lo que aparenta cada rival por separado: con apenas un **$20\,\%$ de atención por silla**, los rivales te cazan más de **una de cada tres señas ($36.00\,\%$)**; con un $35\,\%$ individual, te cazan el **$57.75\,\%$**; y con un $50\,\%$ frente a cazadores expertos, te leen las cartas el **$75.00\,\%$** de las veces.

Por eso `EXTREMA` jamás seña por rutina: actualiza en vivo el riesgo posterior de caza de la mesa $\hat{r}_{\text{caza}} = \frac{I_{\text{equipo}} + 1.08}{E_{\text{equipo}} + 3}$ (elevándolo a $\ge 0.58$ si ya te cazaron en la ronda actual) y solo emite una seña veraz de utilidad base $u_{\text{base}}$ cuando supera la cota evolucionada **`signalEmitMinUtility = 0.3063`**:

$$U_{\text{neta}} = u_{\text{base}} + b_{\text{coord}} - \mathbb{I}_{\text{ManoAutónoma}} \cdot \mathbf{0.7371} - r_{\text{efectivo}} \cdot c_{\text{fuga}} \ge \mathbf{0.3063}$$

con $c_{\text{fuga}} = 0.36$ en las cinco señas mayores y $c_{\text{fuga}} = 0.42$ en las cuatro señas menores/ciegas.

#### Tabla 6.1A — Matriz Exacta de Emisión Óptima según Silla, Marcador y Riesgo de Caza (`emissionMatrix`)

Riesgos posteriores de equipo evaluados en `playbook-stats.json`: `2.7 %` (mesa distraída), `15.2 %`, `25.2 %`, `35.2 %` (punto de inflexión `p ≈ 20 %`) y `50.2 %` (mesa de halcones).

| Seña Oficial | Mano Prototipo | $u_{\text{base}}$ | **Mano (`0–0`)** *(Riesgo `2.7 % .. 50.2 %`)* | **Compañero (`0–0`)** *(`2.7 % .. 35.2 %` / `50.2 %`)* | **Postre (`0–0`)** *(`2.7 % .. 35.2 %` / `50.2 %`)* | **Mano *«Para salirse»* (`36–35`)** *(`2.7 % .. 50.2 %`)* |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **`Treinta y una` (`31`)** | `12-11-10-1` | `0.78` | **SILENCIO TOTAL (`0 %`)** | **EMITE** / **EMITE** | **EMITE** / **EMITE** | **EMITE SIEMPRE** |
| **`Duples`** | `12-12-1-1` | `0.75` | **SILENCIO TOTAL (`0 %`)** | **EMITE** / **EMITE** | **EMITE** / **EMITE** | **EMITE SIEMPRE** |
| **`Tres Cerdos`** | `12-12-12-5` | `0.70` | **SILENCIO TOTAL (`0 %`)** | **EMITE** / **EMITE** | **EMITE** / **EMITE** | **EMITE SIEMPRE** |
| **`Tres Pitos`** | `5-1-1-1` | `0.68` | **SILENCIO TOTAL (`0 %`)** | **EMITE** / **EMITE** | **EMITE** / **EMITE** | **EMITE SIEMPRE** |
| **`Medias`** *(bajas)* | `7-7-7-4` | `0.62` | **EMITE** *(pide Mus)* | **EMITE** / **EMITE** | **EMITE** / **EMITE** | **EMITE SIEMPRE** |
| **`Treinta al Punto`** | `12-10-6-4` | `0.54` | **EMITE** *(pide Mus)* | **EMITE** / **EMITE** | **EMITE** / **EMITE** | **EMITE SIEMPRE** |
| **`Ciego`** (*Mus Negro*) | `11-7-6-4` | `0.50` | **EMITE** *(avisa vacío)* | **EMITE** / **EMITE** | **EMITE** / **EMITE** | **EMITE SIEMPRE** |
| **`Dos Cerdos`** *(con 31)* | `12-12-7-4` | `0.46` | **SILENCIO TOTAL (`0 %`)** | **EMITE** / **EMITE** | **EMITE** / **EMITE** | **EMITE SIEMPRE** |
| **`Dos Pitos`** *(secos)* | `7-5-1-1` | `0.44` | **EMITE** hasta `35.2 %` / **CALLA en `50.2 %`** | **EMITE** hasta `35.2 %` / **CALLA en `50.2 %`** | **EMITE** hasta `35.2 %` / **CALLA en `50.2 %`** | **EMITE SIEMPRE** |

*(Nota fina: si en Mano tienes `Dos Cerdos` sin corte autónomo, como `12-12-6-4` donde vas a pedir Mus, sí emites hasta riesgo moderado, apagando la seña en cuanto el riesgo de caza escala hacia el `45 %`–`50 %`, igual que ocurre con `Dos Pitos`: $0.44 + 0.06 - 0.502 \times 0.42 = 0.2892 < 0.3063 \implies \text{Silencio}$).*

#### Tabla 6.1B — El Punto de Inflexión Empírico `20 %` Individual / `36 %` de Pareja (`signal-caza-sweep.json`, `11 264` Vacas)

| Régimen del Canal | $p_{\text{caza}}$ Silla | **`P_equipo` Teórica / Empírica** | `% Emisión Mano` (`EXTREMA` vs `OPTIMA`) | `% Emisión Interm.` (`EXTREMA` vs `OPTIMA`) | **`% Victoria EXTREMA vs OPTIMA`** | Brecha Elo (`EXT - OPT`) | Daño por Caza en `FAROLERO` (`Piedras/Mano`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`PRESENCIAL_FISICO`** | `0 %` | `0.00 %` / `0.00 %` | `0.00 %` / `0.00 %` | `0.00 %` / `0.00 %` | **`64.06 %`** | `+88.7` | — |
| **`TACTIL_P00`** *(Inmune)* | `0 %` | `0.00 %` / `0.00 %` | `24.80 %` / `23.30 %` | **`40.98 %`** / `28.55 %` | **`62.89 %`** | `+79.4` | `0.000` |
| **`TACTIL_P10`** *(Baja)* | `10 %` | `19.00 %` / `18.94 %` | `24.54 %` / `23.42 %` | `39.04 %` / `28.55 %` | **`63.28 %`** | `+83.8` | `-0.166` *(aún compensa)* |
| **`TACTIL_P20` (INFLEXIÓN)** | **`20 %`** | **`36.00 %` / `35.73 %`** | **`22.88 %`** / `23.78 %` | **`34.49 %`** / `28.60 %` | **`66.41 %` (+3.13 pp)** | **`+98.3`** | **`+0.196` perdidas** |
| **`TACTIL_P25`** *(Media)* | `25 %` | `43.75 %` / `43.85 %` | `21.48 %` / `23.64 %` | `31.71 %` / `28.45 %` | **`66.80 %`** | `+97.5` | `+0.264` perdidas |
| **`TACTIL_P35`** *(Alta)* | `35 %` | `57.75 %` / `58.00 %` | **`17.55 %`** / `24.12 %` | `26.48 %` / `28.77 %` | **`67.19 %`** | `+99.1` | `+0.150` perdidas |
| **`TACTIL_P50`** *(Muy Alta)* | `50 %` | `75.00 %` / `75.51 %` | **`13.12 %`** / `23.99 %` | `22.41 %` / `28.71 %` | **`69.92 %` (Récord)** | **`+110.6`** | **`+0.377` perdidas** |
| **`TACTIL_P75`** *(Extrema)* | `75 %` | `93.75 %` / `93.88 %` | **`10.14 %`** / `23.88 %` | `20.29 %` / `28.69 %` | **`67.19 %`** | `+100.0` | `+0.217` perdidas |

> [!IMPORTANT]
> **La Frontera Crítica del `20 %` (`36 %` de Pareja):** En cuanto cada rival presta al menos un **`20 %` de atención visual** ($P_{\text{equipo}} = 36\,\%$), seguir tirando señas rutinarias como hacen los jugadores de club (`OPTIMA` clavada en `~23.9 %` y `FAROLERO` en `~36.5 %`) se vuelve deficitario. A partir de ese punto exacto, cerrar el grifo en Mano (`24.80 % -> 10.14 %`, un **`-59.1 %` de reducción**) dispara la ventaja de `EXTREMA` sobre `OPTIMA` desde el `62.89 %` hasta rozar el **`70 %` (`69.92 %`, `+110.6` Elo)**.

---

### 6.2 La Doctrina del Silencio de Mano (`manoSilencePenalty = 0.7371`) y la Seña Falsa de Remontada

#### Por Qué la Mano con Cañón Corta con Rostro de Piedra en `0–0` (`+0.141` vs `-0.407` Piedras/Mano)

Pregúntate durante un segundo: eres **Mano** con `0–0` en el marcador, levantas tus naipes y ves **`Treinta y una`** (`12-11-10-1`), **`Duples Gallegos`** (`12-12-1-1`) o **`Tres Cerdos`** (`12-12-12-5`). Vas a decir *«No hay Mus»* tú mismo dentro de medio segundo. **¿Qué ganas pasándole la seña a tu compañero antes de cortar?** En la fase de Mus, **absolutamente nada** (porque ya cortas tú solo); y en los lances, como tú eres Mano y hablas primero, tú mismo llevarás la voz cantante de los envites. En cambio, **¿qué pierdes si uno de los dos rivales te caza el guiño?** Destrozas tu emboscada: nadie te pagará el envite en Juego o Grande y además les regalas el mapa exacto de tus cartas bloqueadas.

Por el contrario, si eres Mano con **`Medias de Sietes` (`7-7-7-4`)**, **`30 al Punto` (`12-10-6-4`)**, **`Dos Pitos` (`7-5-1-1`)** o **`Ciego` (`11-7-6-4`)**, **vas a pedir Mus**, así que ahí **SÍ emites la seña** para que tu socio sentado en el asiento `3` sepa si debe cortar por ti o cómo moldear su descarte.

El premio estadístico de esta asimetría en las `1 246 538` manos del *holdout* es demoledor:
- En las **`296 538` manos elegibles donde `EXTREMA` decide callar**, gana una media positiva de **`+0.141` piedras netas por mano** (`+41 677` piedras acumuladas), porque los rivales jamás saben si su silencio en Mano esconde basura o esconde una `31` mortal.
- En cambio, los jugadores parlanchines que señan siempre que ligan algo sufren una sangría brutal cada vez que se quedan callados: **`OPTIMA` pierde `-0.407` piedras/mano** en sus manos silenciosas (`-0.503` `ESTANDAR`, `-0.517` `FAROLERO`), porque **su propio silencio les delata como débiles** y les deja vendidos ante cualquier robo.

#### Por Qué se Rompe el Silencio de Mano en *«Para salirse»* (`36–35`, `myRem <= 6` o `oppRem <= 6`)

Cuando a cualquiera de las dos parejas le faltan **`6` piedras o menos para cerrar el juego** (`closeEndgame`, p. ej. **`36–35`** a `40` piedras), la ecuación da un vuelco de `180°`: `manoSelfCutPenalty` se anula a **`0`** y entra el bono de emergencia `endgameCoordinationBonus = +0.26` (`+0.2963` a `30` piedras). Con `36–35`, **DEBES romper el Silencio de Mano y señar tu `31`, tus `Duples` o tus `3 Cerdos` incluso siendo Mano**, porque un error de coordinación con tu compañero en Grande o Chica (aceptar o rechazar mal una Dejada o un Órdago tapón) cuesta el juego entero en el acto.

#### Protocolo Quirúrgico de la Seña Falsa de Remontada (`8.24 %` Paramétrico · `9.80 %` Empírico en `14–32`)

Tirar señas falsas por deporte como `FAROLERO` (`~24.1 %` de sus señas emitidas son mentira) destroza la confianza de tu propio compañero y hunde tu Elo. `EXTREMA` mantiene un **`99.31 %` de veracidad global** en partida, pero guarda bajo la manga una única arma nuclear de desinformación (`bot-signals.ts:135-141`) que tú solo debes activar si se cumplen **4 condiciones estrictas**:

1. **Tu mano real no tiene ninguna seña legítima** (`!truthful`, p. ej. `12-7-6-4`).
2. **Marcador desesperado de remontada:** Vas perdiendo por **`12` o más piedras de desventaja** (`oppScore - myScore >= 12`), o bien al rival le faltan $\le 8$ tantos mientras a ti te faltan $\ge 18$ (ej. **`14–32`**).
3. **Mesa cazadora alerta:** Los rivales ya os han cazado una seña en esta ronda o están muy pendientes de vuestros gestos (`highCazaContext`).
4. **Dosis homeopática (`deceptiveSignalFreq = 8.24 %`):** Incluso en ese escenario límite (`14–32` tras caza previa, donde la tasa efectiva medida en `500` semillas es del **`9.80 %`**), solo mientes **menos de una de cada diez veces**, eligiendo exclusivamente entre las cuatro señas intimidatorias (**`Treinta y una`**, **`Duples`**, **`Tres Cerdos`** o **`Medias`**) con el objetivo deliberado de **dejarte cazar** por el rival para que se asuste, regale un Mus que no debía dar o foldee un lance crítico.

---

### 6.3 *Playbook* Quirúrgico al Cazar una Seña Rival (`cazaExploitConfidence = 93.60 %`)

Cuando cazas en el aire el gesto de un rival, acabas de obtener rayos X sobre la mesa: salvo que estés ante un mentiroso patológico, esa seña es auténtica el **`93.60 %` de las veces** (`falseEps ≈ 6.40 %`, ajustado al alza solo si ese rival concreto ya ha sido fichado faroleando). Aplica en tres segundos este manual exacto de nueve filas extraído de `playbook-stats.json` (`cazaExploitation`):

#### Tabla 6.3 — Manual Completo de Acción en las 9 Señas Cazadas al Rival (`8 Reyes`, Rival Emisor en Silla `1` vs Tú en Mano `0` / Postre `3`)

*(Referencia base en Grande: con `2 Cerdos + Caballo + 7` `[12-12-11-7]` en Mano defendiendo un `Envido 2` sin información previa, tu equidad base es **`87.60 %`** y tu acción estándar es **`REENVIDO 2`**. Contra el segundo rival no cazado en mano abierta, la equidad base sin señas es **`98.57 %`**).*

| Seña Cazada al Rival (`Silla 1`) | ¿Cortas en Mano con `31`? | ¿Cortas en Postre con `32`? (`Rival 0` cazado) | ¿Cortas en Mano con `2 Cerdos` (`12-12-11-7`)? | Equidad de `2 Cerdos+Cab` vs `Envido 2` en Grande | **Acción Exacta en Grande vs `Envido 2`** | Equidad Cruzada (`spilloverEq`) | Directriz Táctica Inmediata en Mesa |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`Treinta y una` (`31`)** | **SÍ (`CORTA`)** *(La ganas por Mano)* | **NO (`MUS`)** *(Escapa del matadero)* | **NO (`MUS`!)** *(Fuga táctica: `+1.26` al umbral)* | `85.18 %` | **`REENVIDO 2`** | `97.45 %` | **¡Huida o Emboscada!** Si no ganas su `31` por Mano ni con *La Rebonita*, **da Mus incluso llevando `2 Cerdos + Juego 37`** (`12-12-11-7`) para mejorar y negarle sus `3+` piedras cantadas. Si tú llevas `31` delante de él, **corta en seco y degüéllalo**. |
| **`Duples`** | **SÍ (`CORTA`)** | **NO (`MUS`)** | **NO (`MUS`!)** *(Fuga táctica: `+1.03` al umbral)* | `88.26 %` | **`REENVIDO 2`** | `98.10 %` | Idéntica disciplina: con `2 Cerdos` simples **huyes al Mus** para no financiar sus Duples; pero si tú tienes Duples de Cerdos por delante (o *Barco*), **corta para cazarlo**. |
| **`Tres Cerdos`** | **SÍ (`CORTA`)** | **NO (`MUS`)** | **SÍ (`CORTA`)** *(Atacas Juego/Pares)* | **`61.51 %`** *(Cae `-26.1 pp`!)* | **Frena a `QUIERO`** *(o `NO QUIERO` sin Caballo)* | **`85.52 %`** | **Freno de emergencia en Grande:** tus dos Cerdos acaban de estrellarse contra un muro; **prohibido reenvidar** (solo pagas con `12-12-11` por si el otro rival fue quien envidó de farol, y foldeas `2 Cerdos` débiles si envida el cazado). Si llevas `4 Cerdos` o `3 Cerdos` en Mano, **corta y tiéndele el cepo**. |
| **`Tres Pitos`** | **SÍ (`CORTA`)** | **NO (`MUS`)** | **SÍ (`CORTA`)** | `87.21 %` | **`REENVIDO 2`** | `98.99 %` | En Chica abandona toda mano de `1` o `2` Pitos (`NO QUIERO`), pero **ataca sin piedad Grande y Juego**: el rival cazado tiene al menos tres casillas ocupadas por Pitos de `1` punto. |
| **`Medias`** | **SÍ (`CORTA`)** | **NO (`MUS`)** | **SÍ (`CORTA`)** | **`61.79 %`** *(Alerta Medias de Cerdos)* | **Frena a `QUIERO`** | `90.29 %` | En `8 Reyes`, una gran fracción de las `Medias` son **Medias de Cerdos** (`3.584 / 4.448` formas): modera el `Reenvido` en Grande a `QUIERO`, y si tú portas **Duples**, corta en el acto para emboscarle los Pares. |
| **`Treinta al Punto`** | **SÍ (`CORTA`)** | **NO (`MUS`)** | **SÍ (`CORTA`)** | **`89.79 %`** | **Sube a `REENVIDO 4`!** | `99.03 %` | **¡Radiografía de oro!** Quien tiene `30` al Punto **NO tiene Juego** y rarísima vez junta tres Cerdos (`30` ya agotaría la suma): tus `2 Cerdos` en Mano se agigantan y escalan el castigo a **`REENVIDO 4`**. |
| **`Dos Cerdos`** | **SÍ (`CORTA`)** | **NO (`MUS`)** | **SÍ (`CORTA`)** | **`94.08 %`** *(Salta `+6.5 pp`!)* | **Machaca con `REENVIDO 4`!** | `97.32 %` | **El golpe maestro de posición:** sabes que lleva **exactamente `2` Cerdos** (si tuviera `3`, habría señado `Tres Cerdos`). Como tú en Mano llevas `12-12-11-7`, **le empatas los dos Cerdos y le ganas por Mano y por Caballo (`94.08 %`)**: ¡métele **`REENVIDO 4`** directo al cuello! |
| **`Dos Pitos`** | **SÍ (`CORTA`)** | **NO (`MUS`)** | **SÍ (`CORTA`)** | **`90.57 %`** | **Sube a `REENVIDO 4`!** | **`99.61 %`** | Dos huecos de su mano son Pitos: casi imposible que te supere `2 Cerdos + Caballo` en Grande (`90.57 %`), así que aprietas el acelerador a **`REENVIDO 4`**. |
| **`Ciego`** (*Mus Negro*) | **SÍ (`CORTA`)** | **NO (`MUS`)** | **SÍ (`CORTA`)** *(`-0.66` al umbral!)* | `88.40 %` | **`REENVIDO 2`** | `99.05 %` | **Sangre en el agua (`-0.70 * 0.936 = -0.6552` EV al umbral de corte):** uno de los dos rivales está **muerto en los cuatro lances**. Corta mucho más ligero para impedirle ir al Mus, y recuerda que en todos los lances estás jugando **`2 contra 1`**. |

```mermaid
flowchart LR
    C["¡Cazas Seña Rival!\n(Confianza 93.60%)"] --> Q1{"¿Es 31 o Duples que\nte gana por posición?"}
    Q1 -- "Sí (y tienes mejora > 0.25)" --> ESC["HUIDA AL MUS (+1.26 / +1.03 al umbral):\nEscapa incluso con 2 Cerdos y Juego 37"]
    Q1 -- "No: tú la bates por Mano / Rebonita / Duples" --> TRAP["CONTRA-CORTE TRAMPA:\nCorta en seco y embóscalo en su propio lance"]
    C --> Q2{"¿Es Ciego?"}
    Q2 -- "Sí" --> ATT["ATAQUE 2 CONTRA 1 (-0.66 al umbral):\nCorta ligero y congela al rival muerto"]
    C --> Q3["Efecto Rebote (buildSpilloverDeck)"]
    Q3 --> SP["Descuenta -3 o -2 Cerdos/Pitos del mazo del OTRO rival:\nRecalibra tus envites en Juego, Pares, Grande y Chica"]
```

> [!TIP]
> **El Secreto Superior del Efecto Rebote sobre el *Segundo* Rival (`buildSpilloverDeck`):** Cazar la seña del **Rival 1** no solo te dice qué tiene el Rival 1; **altera matemáticamente la baraja disponible para el Rival 2** (`extreme-equity-eval.ts:47-56`). Cuando cazas `Tres Cerdos` (`-3` Cerdos del mazo) o `Tres Pitos` (`-3` Pitos del mazo, ponderado por $\text{round}(3 \times 0.9360) = 3$), `EXTREMA` descuenta esos naipes del mazo residual del otro oponente.
>
> **Ejemplo práctico letal en vivo:** Cazas **`Tres Pitos`** al Rival 1. Llega el lance de **Juego**: el Rival 1 canta *"Juego: No"*, pero el **Rival 2** canta *"Juego: Sí"*, y tú llevas *Las de Madrid* (`37`, `12-11-10-7`). Un jugador normal teme que el Rival 2 lleve `31`; tú, en cambio, sabes que el Rival 1 **ha secuestrado `3` de los Pitos de la baraja**, dejando al Rival 2 con muchísimas menos combinaciones de `30 + Pito = 31` y empujando su rango hacia `32..40` y `33..36`: ¡tu equidad real en Juego contra el Rival 2 **sube automáticamente `+3.46` puntos porcentuales (`45.26 % -> 48.72 %`)** gracias a una seña emitida por un jugador que ni siquiera está jugando el lance!

---

**Siguiente lectura recomendada:** Con el corte, el descarte, las señas y la caza dominados, continúa al **[Tomo III — Ataque, Defensa, *La Regla del Menos Uno*, Maestría al Punto y Lectura Bayesiana del Rival](./03_ATAQUE_DEFENSA_Y_LECTURA_RIVAL.md)** y remata tu formación en el **[Tomo IV — Ingeniería del Final de Juego y Puzzles Tácticos «Para salirse»](./04_FINAL_DE_JUEGO_PARA_SALIRSE.md)**.
