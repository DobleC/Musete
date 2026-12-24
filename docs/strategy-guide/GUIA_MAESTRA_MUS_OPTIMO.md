# Guía Maestra del Mus Óptimo — Índice General, Manifiesto Aplicado y Chuleta Ejecutiva de Bolsillo

**Colección Completa de Estrategia Cuantitativa (`Musete`):**
- **Índice Maestro y Bloque 0 (este documento):** [Índice Maestro](./GUIA_MAESTRA_MUS_OPTIMO.md)
- **Volumen I (`Bloques 1 y 2`):** [Tomo I: Corte, Descarte y Mazo](./01_CORTE_DESCARTE_Y_MAZO.md)
- **Volumen II (`Bloques 3 y 6`):** [Tomo II: Sinergia de Pareja y Señas](./02_SINERGIA_PAREJA_Y_SENAS.md)
- **Volumen III (`Bloques 4 y 5`):** [Tomo III: Ataque, Defensa y Lectura Rival](./03_ATAQUE_DEFENSA_Y_LECTURA_RIVAL.md)
- **Volumen IV (`Bloque 7`):** [Tomo IV: Final de Juego y Para Salirse](./04_FINAL_DE_JUEGO_PARA_SALIRSE.md)
- **Tratado Matemático y Auditoría del Motor:** [Tratado Empírico de EXTREMA](../domain/ANALISIS_ESTRATEGICO_MUS_EXTREMA.md)

---

## 1. Prólogo de Gran Maestro: Cómo Convertir `234 208` Vacas en Intuición Instantánea de Mesa

Durante siglos, el Mus español se ha enseñado por tradición oral entre cafés, casinos y peñas universitarias: refranes certeros mezclados con dogmas ruinosos que nadie había podido medir sin sesgo de cartas. Cuando un veterano ganaba una vaca pagando en el Postre con dos Cerdos pelados porque el rival iba de farol, recordaba aquella hazaña durante diez años y olvidaba las cuatro veces seguidas en que ese mismo pago le había costado el juego contra tres Cerdos o *Medias*.

Para separar de una vez por todas el folclore de la verdad matemática —respetando a rajatabla la información oculta reglamentaria (`projectPlayerView`, cero lectura de cartas ajenas ni de orden de mazo)—, el motor de **Musete** levantó el **Gran Coliseo Estocástico**:

- **`91 390` repartos iniciales exactos ( $\binom{40}{4}$ ):** Evaluados exhaustivamente sobre los `331` arquetipos canónicos de **`8 Reyes`** (*Cerdos*, con *La Rebonita*) y los `716` arquetipos canónicos de **`4 Reyes`**, cruzando las $2^4 - 1 = 15$ máscaras posibles de descarte con el mazo residual exacto ( $\binom{36}{k}$ ).
- **`234 208` vacas completas simuladas (`> 10 000 000` de manos):** Ejecutadas mediante **Vacas Espejo Pareadas** (*Common Random Numbers*, donde ambas parejas juegan exactamente las mismas secuencias de cartas en asientos invertidos) sobre las $2^7 = 128$ **combinaciones reglamentarias** de modalidad (`8 Reyes` / `4 Reyes`), tanteo (`40` / `30` piedras), duración (`3` / `5` juegos), señas (`Táctil` / `Físico`), *Mus corrido y sin señas*, *La Rebonita* y *El Perete*.
- **`9 789 005` piedras auditadas fuera de muestra (`holdout`):** Donde la 5.ª inteligencia artificial evolutiva **`EXTREMA` (`1833.1` Elo)** batió a la maestra clásica **`OPTIMA` (`1744.6` Elo)** en el **`64.84 %`** de las vacas (`515` barridos espejo frente a `59`, razón `8.73 : 1`, $p = 2.16 \times 10^{-80}$ ) y aplastó al conjunto de los cuatro arquetipos rivales en el **`79.62 %`** de las vacas (`10 752` series puras `2 contra 2`).

### La Prueba Definitiva contra el Mito de *«En el Mus Mandan las Cartas»*

¿Cuánto tarda el juego óptimo en doblegar a la suerte del barajeo? La tabla siguiente (`horizonConvergence` sobre el *holdout*) mide la probabilidad exacta de terminar por delante desde **una sola mano** hasta **una temporada de peña**:

| Horizonte Real de Partida | vs `OPTIMA` (Maestra) | vs `FAROLERO` (Bravucón) | vs `ESTANDAR` (Club) | vs `PRUDENTE` (Piedrero) | **Media vs Todos los Rivales** |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **`1 sola mano`** *(azar puro dominante)* | `51.93 %` | `49.27 %` *(alta varianza)* | `52.38 %` | `52.75 %` | **`51.63 %`** |
| **`1 juego`** *(a `40` o `30` piedras)* | `57.07 %` | **`66.09 %`** | **`70.82 %`** | **`70.59 %`** | **`65.52 %`** |
| **`1 vaca`** *(sobremesa estándar)* | **`64.84 %`** | **`81.48 %`** | **`87.89 %`** | **`87.23 %`** | **`79.62 %`** |
| **`5 vacas`** *(tarde larga de campeonato)* | **`76.10 %`** | **`95.50 %`** | **`98.23 %`** | **`98.83 %`** | **`94.20 %`** |
| **`15 vacas`** *(liga mensual)* | **`88.60 %`** | **`99.78 %`** | **`99.98 %`** | **`100.00 %`** | **`99.43 %`** |
| **`50 vacas`** *(temporada anual)* | **`98.96 %`** | **`100.00 %`** | **`100.00 %`** | **`100.00 %`** | **`100.00 %`** |
| **`100 vacas`** *(muestra larga)* | **`99.88 %`** | **`100.00 %`** | **`100.00 %`** | **`100.00 %`** | **`100.00 %`** |

> [!TIP]
> Fíjate en la columna de **`FAROLERO`**: en **una sola mano aislada**, un bravucón temerario te gana más manos sueltas de las que pierde (`47.57 %` frente a `46.12 %` de `EXTREMA`, media `49.27 %`) a base de robar dejadas temerarias; pero en cuanto termina **un juego a 40 piedras** ya cae el `66.09 %` de las veces, en **una vaca** pierde el **`81.48 %`**, y en **cinco vacas** está liquidado al **`95.50 %`**. El Mus premia la paciencia combinatoria con interés compuesto.

---

### Mapa de Estudio de los Cuatro Tomos (Ruta Recomendada para Humanos)

No intentes memorizar tablas en bruto: recorre los cuatro volúmenes siguiendo el orden cronológico exacto en que transcurre una mano de Mus alrededor del tapete.

```mermaid
flowchart LR
    I["Indice Maestro y Chuleta de 15 Reglas"] --> T1["Tomo I: Corte, Descarte Quirurgico y Agotamiento del Mazo"]
    T1 --> T2["Tomo II: Sinergia de Pareja, Silencio de Mano y Caza de Senas"]
    T2 --> T3["Tomo III: Ataque, Regla del -1, Punto, Remocion y Lectura en <5 Manos"]
    T3 --> T4["Tomo IV: Matrices W_40/W_30 y 10 Problemas de Para Salirse"]
```

| Volumen de la Guía Maestra | Bloques Cubiertos | Pregunta Central que Resuelve en Mesa | Lectura |
| :--- | :---: | :--- | :---: |
| **[Tomo I: Corte, Descarte y Mazo](./01_CORTE_DESCARTE_Y_MAZO.md)** | `Bloques 1 y 2` | *¿Cuándo corto en Mano vs Postre o en Mus corrido, qué parejas rompo al descartar y qué queda vivo en el mazo tras dos o tres rondas?* | Ir al Tomo I |
| **[Tomo II: Sinergia de Pareja y Señas](./02_SINERGIA_PAREJA_Y_SENAS.md)** | `Bloques 3 y 6` | *¿Cómo transformo mi corte y mi descarte al ver la seña de mi socio, cuándo debo callar en Mano y cómo destruyo una seña cazada al rival?* | Ir al Tomo II |
| **[Tomo III: Ataque, Defensa y Lectura Rival](./03_ATAQUE_DEFENSA_Y_LECTURA_RIVAL.md)** | `Bloques 4 y 5` | *¿Con qué manos abro, robo en Postre o digo `No quiero`, cómo juego el Punto y qué revelan `"Pares: No"`, tirar `1` carta o 5 manos de historial?* | Ir al Tomo III |
| **[Tomo IV: Final de Juego y Para Salirse](./04_FINAL_DE_JUEGO_PARA_SALIRSE.md)** | `Bloque 7` | *¿Cuánto vale cada piedra cerca de `40`/`30`, cuándo está prohibido abandonar y cuándo debo foldear un Barco o lanzar un Órdago tapón?* | Ir al Tomo IV |

---

## 2. Las Dos Modalidades Frente a Frente (`8 Reyes` vs `4 Reyes` en un Vistazo)

Cambiar en sala el interruptor de **`8 Reyes`** (*Cerdos*, donde el `3` funciona como Cerdo `12` y el `2` como **Pito** `1`) a **`4 Reyes`** (baraja natural de 10 rangos) no es un matiz cosmético: **es cambiar de deporte**. Aquí tienes todas las constantes estructurales y pesos económicos verificados del motor para calibrar tu cerebro antes de la primera mano:

| Dimensión Combinatoria y Económica | Modalidad **`8 Reyes`** (*Cerdos* y *Pitos* Dobles) | Modalidad **`4 Reyes`** (Baraja Natural) | Cambio Clave que Debes Aplicar en Mesa |
| :--- | :---: | :---: | :--- |
| **Rangos efectivos / Manos canónicas (`con La Rebonita`)** | `8` rangos / **`331`** manos | `10` rangos / **`716`** manos | En `8R` se multiplican los empates decididos por la **Mano**. |
| **Densidad de Cerdos (`12`) y Pitos (`1`) en el mazo (`40`)** | **`20.00 %`** (`8`) y **`20.00 %`** (`8`) | **`10.00 %`** (`4`) y **`10.00 %`** (`4`) | En `4R` un solo Rey + Caballo (`89.7 %`) o Pito + Dos ya mandan. |
| **Naipes de valor `10` para Juego** | **`40.00 %`** (`16 / 40`) | **`30.00 %`** (`12 / 40`) | Tirar `1` naipe con `30` puntos liga mucho más Juego en `8R`. |
| **Frecuencia inicial individual de `PARES`** | **`56.58 %`** (`51 708 / 91 390`) | **`41.18 %`** (`37 635 / 91 390`) | En `4R`, cobrar Pares sin rival sube del `25.29 %` al **`38.51 %`**. |
| — Desglose `Par` / `Medias` / `Duples` | `47.90 %` / **`4.87 %`** / `3.81 %` | `37.82 %` / **`1.58 %`** / **`1.78 %`** | En `4R`, las `Medias` (`1.58 %`) son **más raras** que los `Duples` (`1.78 %`). |
| **Frecuencia inicial individual de `JUEGO` ( $\ge 31$ )** | **`26.75 %`** (`31` = **`9.17 %`**) | **`12.82 %`** (`31` = **`3.33 %`**) | Un `31` en Postre choca casi `3x` más contra otro `31` en `8R`. |
| **Frecuencia inicial de Mano Ciega (`CIEGO`)** | **`3.08 %`** (`2 816 / 91 390`) | **`18.49 %`** (`16 896 / 91 390`) | En `4R` la basura pura es **`6 veces` más frecuente**: da Mus paciente en Postre. |
| **Umbral `EXTREMA` de Corte (`Mano` vs `Postre`, EV)** | **`1.8794`** vs **`2.4867`** ( $\Delta = +0.607$ ) | **`1.9521`** vs **`2.9045`** ( $\Delta = +0.952$ ) | Brecha posicional récord en `4R`: corta ágil en Mano, filtra duro en Postre. |
| **Tasa de Corte en Mazo Virgen (`40` pts: `Mano` / `Postre` / `Corrido R0`)** | `22.58 % / 15.68 % / 22.58 %` | `13.85 % / 8.86 % / 13.72 %` | Tasa empírica global en *holdout*: `27.33 % vs 20.25 %` (`8R`) y `21.70 % vs 14.52 %` (`4R`). |
| **Umbral de Apertura de Cara (`NO_BET`) / Tras `Paso`** | **`62.97 %`** / **`44.36 %`** | **`47.99 %`** / **`44.36 %`** | En `4R` abre incisivo desde el **`47.99 %`** para cosechar dejadas rivales. |
| **Ritmo Medio de Puntuación por Mano** | **`8.62` piedras / mano** | **`7.21` piedras / mano** | Las partidas en `4R` son más tácticas, largas y de desgaste. |
| **Peso en Piedras de `PARES` + `JUEGO`** | **`32.93 %` + `31.19 %` = `64.12 %`** | **`29.77 %` + `25.24 %` = `55.01 %`** | En `8R`, dos tercios de la vaca se deciden en `PARES` y `JUEGO`. |
| **Peso en Piedras de `GRANDE` + `CHICA` + `PUNTO`** | `17.46 % + 14.91 % +` **`3.50 %`** `= 35.87 %` | `19.17 % + 17.52 % +` **`8.29 %`** `= 44.98 %` | En `4R`, las manos de **`PUNTO` se duplican (`15.08 % -> 30.90 %`)** y pesan **`2.37x` más**. |
| **Cuota Global de las `DEJADAS` sobre el Total de Piedras** | **`29.08 %`** (`2.ª` fuente tras `Quiero` `30.12 %`) | **`29.22 %`** (**`1.ª` fuente absoluta**, supera a `Quiero` `26.62 %`) | Casi `1` de cada `3` piedras del Mus se gana sin llegar a enseñar naipes. |

---

## 3. Bloque 0 — Chuleta Ejecutiva de Bolsillo: «Las 15 Reglas Cuantitativas de Mesa»

Imprime mentalmente este decálogo ampliado. **Cada una de las 15 reglas lleva incrustado su número exacto del motor `@musete/mus-engine` y de `playbook-stats.json`** para que nunca dudes bajo fuego real:

### Fase I — Corte, Descarte y Lectura del Mazo ([Tomo I](./01_CORTE_DESCARTE_Y_MAZO.md))

1. **Defiende la Mano como Oro (`+7.1 pp` de Gradiente) y Cobra el *Mus Negro* (`+1.72` piedras/mano):**
   En **Mano**, corta ágil desde `EV >= 1.8794` en `8R` (`27.33 %` empírico / `22.58 %` en reparto virgen) y `1.9521` en `4R` (`21.70 %` / `13.85 %`), porque la Mano gana el **`100 %`** de los empates en dos Cerdos, Par de Cerdos, `31` y `30` de Punto; en *Mus corrido y sin señas*, cortar te proclama Mano, pero exige `+0.2092` EV en la 1.ª vuelta. En **Postre**, sube el listón a `2.4867` (`8R`, `20.25 %`) y `2.9045` (`4R`, `14.52 %`). Solo date *Mus Negro* en Postre con jugada semifuerte en 1.ª ronda, lejos de meta (`> 8` piedras) y cuando **ambos rivales ya pidieron Mus** (`+1.720` piedras netas/mano en `8R`, `3.27x` más que `OPTIMA`).

2. **Rompe Pares Bajos (`<= 7`), Blinda `Cerdo + Par de Sotas` (`12-10-10`) y Protege *El Perete*:**
   Jamás te cases con una pareja baja que encadena tu mano: con **`Cerdo + Par de Cincos + 4` (`12-5-5-4`)**, romper la pareja tirando **`5-5-4`** dispara tu EV en `8R` de `+0.6667` a **`+2.2483`** (`+1.4858 -> +2.4808` en `4R`); con `Cerdo + Par de Sietes + 4` (`12-7-7-4`), tirar `7-7-4` sube de `+1.0564` a **`+2.2408`**; y con `Par de Cuatros` sin Cerdo (`7-5-4-4`), tirar las **4 cartas** pasa de pérdidas (`-0.0414`) a **`+1.1098` EV**. En cambio, con **`Cerdo + Par de Sotas + 5` (`12-10-10-5`)**, tira **solo el `5`** (`+2.5206` EV en `8R`, **`+3.7728` EV** en `4R`), comprando a la vez `31`, `40`, `Medias` y `Duples`. Si fuerzan Mus con *El Perete* (`4-5-6-7`, `0.280 %`), descarta **`0` cartas** el `22.58 %` de las veces en Mano (`8R`) para blindar tus cañones hechos.

3. **Alerta Roja al Precipicio del Rebarajeo en 3.ª Ronda (`-78.8 %` de Cerdos):**
   En `8 Reyes`, como nadie arroja Cerdos al descarte (`0.08 %` en `R1`, `0.27 %` en `R2`), el mazo virgen se **enriquece** en Cerdos de **`19.99 %` (`R0`) -> `21.33 %` (`R1`) -> `24.75 %` (`R2`)**, disparando el `31` por silla del `16.23 %` al **`22.70 %`**. Pero en la **Ronda `3`**, al agotarse el mazo y reciclarse la basura previa (`52.63 %` reciclado, lleno en un `61.5 %–65.8 %` de cartas `4..7`), **la densidad de Cerdos en el robo se desploma un `-78.79 %` relativo (`24.75 % -> 5.25 %`)**! Nunca des un tercer Mus esperando pescar Cerdos en los descartes reciclados.

---

### Fase II — Señas, Silencio Táctico y Sinergia de Pareja ([Tomo II](./02_SINERGIA_PAREJA_Y_SENAS.md))

4. **Silencio Absoluto de Mano fuera del Cierre (`< 35` Piedras, Penalización `-0.7371`):**
   Si eres **Mano** con marcador abierto (`< 34..35` piedras, faltando `> 6` a ambos equipos) y ya portas **`31`**, **`Duples`**, **`Tres Cerdos`** o **`Tres Pitos`** con fuerza autónoma de corte, **corta sin emitir seña (`0 %` en `mano_0_0`)**. Señar antes de cortar tú mismo no ayuda a tu compañero a decidir el Mus y regala tu mano exacta a los dos rivales si te cazan. Reserva la seña en Mano exclusivamente para jugadas medias de consulta o para coordinar el golpe final en *Para salirse* (`36–35`).

5. **La Inflexión del `20 %` de *Caza* (`36.0 %` de Equipo) y el Descarte Complementario (`26.3 %` de Giros):**
   Dos rivales atentos con probabilidad individual $p _ {\text{caza}} = 0.20$ (`20 %`) interceptan el **`36.00 %`** de tus señas ( $1 - (1 - p)^2$; con $p = 0.25$ (`25 %`), cazan el **`43.75 %`**). A partir de $p _ {\text{caza}} \ge 0.20$ (`20 %`), estrangula las señas prescindibles (bajando la emisión en Mano del `24.80 %` al `13.12 %`–`10.14 %`), manteniendo un saldo positivo de **`+0.141` piedras/mano** en silencio. Cuando tu compañero sí seña **`Tres Cerdos`** en `8R`, invierte tu descarte en el **`26.32 %`** de los repartos (`68` manos canónicas: guarda Pitos y busca Juego en vez de solapar Grande); tras seña de **`Tres Pitos`** en `4R`, gira tu descarte en el **`20.86 %`** de los repartos (`98` manos canónicas).

6. **El Envite-Cebo del `28.08 %` y la Explotación al `93.60 %` de la Caza Rival:**
   Cuando hablas delante de tu socio con mano floja (`< 45 %`), pero él ya te señó jugada máxima (`31`, `Duples`, `Tres Cerdos` o `Tres Pitos`) sin haber sido cazado, lanza **`Envido 2` de cebo el `28.08 %` de las veces** (`partnerBaitBetFreq = 56.16 % x 0.5`) para provocar el `Quiero` o `Reenvido` rival hacia las fauces de tu compañero. Simétricamente, si **cazas una seña rival**, colapsa su rango al **`93.60 %`** de certeza (`cazaExploitConfidence`): si le cazas `31` o `Duples` al Mano estando tú en Postre con `32` (`12-12-7-1`/`5`), **pide Mus (`0 %` corte)** para romper el matadero anunciado y descuenta sus Cerdos/Pitos bloqueados del mazo del otro rival (*spillover* de `87.60 % -> 94.08 %` en Grande al cazar `Dos Cerdos`!).

---

### Fase III — Fuego en los Lances, Regla del `-1` y Lectura Rival ([Tomo III](./03_ATAQUE_DEFENSA_Y_LECTURA_RIVAL.md))

7. **Doble Marcha de Apertura (`62.97 %` en `8R` vs `47.99 %` en `4R`) y Asalto en Postre (`44.36 %`):**
   Al abrir de cara quedando rivales detrás, exige **`62.97 %`** en `8 Reyes`, pero ataca desde el **`47.99 %`** en `4 Reyes`. En cuanto los dos rivales dicen `Paso`, ataca sistemáticamente desde el **`44.36 %`** en el Postre (`58.00 %` en `PUNTO`), escalando a **`Envido 4`** cuando tu equidad supere el **`90.00 %`**. En farol puro (`+192 733` piedras ganadas por `EXTREMA`), respeta la ley de hierro: **`0 %` fuera del Postre, `0 %` en `JUEGO`** y **`10.87 %`** base en Postre con bloqueadores (`>= 24 %` estándar, `>= 35 %` en Punto).

8. **La Regla de Oro del `-1` (`86.24 %` de `No quiero` Gana el `79.62 %` de las Vacas):**
   Los rivales envidan polarizados (`baseRivalBetSkew = 4.1713`, hasta `8.97` en `Órdago`). Añade siempre **`+13.74 %`** sobre *pot-odds* Markovianas (`minCall = 39.08 %` en `10–10`, y **`87.31 %`** para pagar un `Órdago` neutro) más **`+11.32 %`** si tu socio aún defiende detrás sin seña. Foldea sin remordimiento las **Manos-Trampa** en el Postre: `Par de Cerdos` en `8R` (`74.88 %` libre -> **`22.81 %`** vs `Env2`), `Cerdo + 2 Caballos` (`70.13 % -> 29.97 %`), `27 de Punto` en `4R` (`75.65 % -> 27.74 %`), *Solomillo*/*Besugo* ante `Órdago` en `8R` (`80.25 %` / `77.62 % < 87.31 %`), y `31` en Postre ante `Envido 5`, `Reenvido` u `Órdago` (`17.63 %` / `12.30 %`).

9. **El Teorema del Descarte de `1` Carta seguido de `"Juego: Sí"` (`82.26 %` lleva `31` o `40`):**
   Si en `8 Reyes` un jugador racional se tira **`1` sola carta** en el Mus y luego canta *«Juego: Sí»*, lleva **`31` el `67.30 %`** de las veces y **`40` el `14.96 %`** (**`82.26 %` monstruo**, con **`0.00 %` exacto de llevar `32` o `33`**; en `4R`, `44.05 %` `31` + `15.36 %` `40` = `59.41 %`). Jamás le pagues un envite con `34`, `35`, `36` ni `37` (*Madrid*).

10. **El Teorema de `"Pares: No"` (`0.00 %` Dobles y `40`) y el Interruptor Maestro del `PUNTO`:**
    Por el Principio del Palomar, un rival que canta *«Pares: No»* tiene **`0.00 %` exacto** de esconder `2+ Cerdos`, `2+ Pitos` o `40` de Juego, baja su probabilidad de Juego al **`20.65 %`** en `8R` (`9.05 %` en `4R`) y solo puede tener `31` con manos sin pareja tipo *La Ley del Mus* (`12-11-10-1`). En `PUNTO` (donde las dejadas valen doble y generan el **`43.05 %–46.96 %`** de las piedras), si ambos rivales cantaron *«Pares: Sí»* y *«Juego: No»*, sus parejas bajas hunden sus puntos y activan el **`Envido 2` con `27` en `8R` (`69.14 %` Mano / `62.93 %` Postre)** y con **`26` en Postre en `4R` (`58.48 %`)**.

11. **Perfilado Psicológico de Rivales en `< 5` Manos (`w >= 0.65`):**
    No juegues contra sillas vacías; juega contra personas:
    - **Bravucón / Farolero (`aggr ~60 %`, `bluff ~50 %`):** Bájale `minCall` (`39.08 % -> 33.53 %`), corta tus faroles (`7.97 %`) y ábrele **`Envido 5` directo con `3 Cerdos`** porque te pagará igual.
    - **Piedrero / Amarrategui (`fold 88 %`, `aggr 18 %`):** Róbale sin tregua en Postre (`12.82 %`, suelo rebajado al `14 %`), pero cuando él envide activa respeto máximo (`adaptTightRespectGain = 0.5426`, `minCall` sube a `40.23 %`) y entrégale `-1` piedra.

12. **Protocolo de Supervivencia al Propio Compañero (`55.31 %` de Ventaja Mixta):**
    Si tu socio es un **gatillo-fácil impulsivo** (`cutRate ~65 %` y farolea `~50 %` en envites), sube tu exigencia de corte en Mano (`1.8794 -> 1.9200`) y **desactiva el corte automático por sus señas (`untrustedPartner`)** para no comprometer el juego en botes temerarios. Si tu socio es **ultrapasivo** (`cutRate ~11.5 %`), baja tu umbral de corte (`1.8714`) y dirige tú toda la subasta.

---

### Fase IV — Las Tres Leyes de Oro de *"Para Salirse"* ([Tomo IV](./04_FINAL_DE_JUEGO_PARA_SALIRSE.md))

13. **Primera Ley de *"Para Salirse"* — Inflación de la Dejada y Prohibición del `No quiero` Mortal (`P01..P04`):**
    El vaivén de `1` piedra de dejada pasa de **`2.87 pp`** en `0–0` a **`13.41 pp`** en `35–35`, **`20.00 pp`** en `38–38` y **`100.00 pp`** en `39–39` (y en juegos a `30`, todo corre `+10` piedras adelantado: `score30TempoScale = 1.1398`). Si al rival le falta `1` piedra (`39`, o `38` tras `Envido 2 + Reenvido`) y eres el **último defensor**, **decir `No quiero` está prohibido** con cualquier mano viva (`> 1 %`, `P01..P03`). Pero si eres el **primer defensor** con basura (`8.67 %`), di **`No quiero` táctico (`P04`)** para dejar que tu compañero decida si pagar o contra-ordaguear.

14. **Segunda Ley de *"Para Salirse"* — El Reloj Sagrado de Liquidación (`Dejada -> Grande -> Chica -> Pares -> Juego/Punto`, `P05..P08`):**
    - **Si ya te sales seguro antes:** Teniendo salida `100 %` garantizada en una calle anterior —como **`39–36` con *Barco* (`4 Cerdos`) y `GRANDE` en `Paso` (`P07`)**, o **`38–34` con *Duples Castellanos* de Mano y `PARES` en `Paso` (`P08`)**—, **di `Paso` o `No quiero`** en `JUEGO` aunque te lancen `Órdago` (siempre que la dejada no ponga al rival en `40`). Cobrarás tu calle previa y cantarás ***«¡Fuera!»*** antes de enseñar el Juego.
    - **Si el rival se sale seguro antes:** Si pierdes **`30–38`** y el enemigo tiene `PARES` sin oposición que cerrarán el juego antes del `JUEGO` (`oppThreatensEarlyExit = 100 %`, `P06`), o tiene `38` piedras en `GRANDE` (`P05`), **lanza `Órdago` tapón inmediato**: esperar al recuento es derrota certificada.

15. **Tercera Ley de *"Para Salirse"* — Sangre Fría del Líder (`97.11 %`) y Bisturí de Meta (`P09, P10`):**
    Cuando dominas **`38–12`** (`28–15` a `30`), ceder una dejada deja tu victoria en el **`97.11 %`** (`93.85 %` en `28–15`, y **`97.98 %–98.04 %`** desde `39`): **foldea sin dudar hasta un `31` en Postre ante un `Órdago` desesperado (`12.30 % < 97.00 %`, `P09`)**; en cambio, si vas hundido **`15–38`**, no pagues `Envido 2` con manos medias (`minCall = 79.15 %`): o foldeas para sobrevivir o empujas `Órdago` (`umbral = 62.87 %`). Y cuando ataques para salirte faltándote `myRem <= 5` piedras (`37–34`, `P10`), apuesta **exactamente `Envido myRem` (`Envido 3`)**: cero piedras regaladas por vanidad.

---

> [!IMPORTANT]
> **Consejo Final de Mesa:** Antes de tu próxima partida presencial o en sala local de **Musete**, elige **solo tres hábitos** de esta chuleta para tu primera tarde: (1) cortar ágil en Mano y exigir cañón en Postre, (2) aplicar sin piedad la **Regla del `-1`** en el Postre frente a envites rivales, y (3) contar siempre el orden **Dejada → Grande → Chica → Pares → Juego/Punto** a partir de `35` piedras. Solo esos tres reflejos capturan más del `70 %` de la brecha de `+333` puntos Elo entre el jugador de club y el Gran Maestro.
