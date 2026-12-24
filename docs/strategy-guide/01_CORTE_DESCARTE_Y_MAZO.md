# Tomo I — Corte, Descarte Quirúrgico y Física del Mazo (`Bloques 1 y 2`)

**Navegación de la Colección:** [Índice Maestro](./GUIA_MAESTRA_MUS_OPTIMO.md) · **[Tomo I: Corte, Descarte y Mazo](./01_CORTE_DESCARTE_Y_MAZO.md)** · [Tomo II: Sinergia de Pareja y Señas](./02_SINERGIA_PAREJA_Y_SENAS.md) · [Tomo III: Ataque, Defensa y Lectura Rival](./03_ATAQUE_DEFENSA_Y_LECTURA_RIVAL.md) · [Tomo IV: Final de Juego («Para salirse»)](./04_FINAL_DE_JUEGO_PARA_SALIRSE.md)

---

> [!IMPORTANT]
> **Base Empírica Verificada (`0 %` Intuición sin Prueba):** Cada porcentaje, umbral de corte, valor esperado ( $\text{EV}$ ), máscara de descarte y curva de agotamiento de este tomo procede de la enumeración combinatoria exacta de las **`91 390` manos posibles** de la baraja española de `40` naipes ( $\binom{40}{4}$ ), de `20 000` secuencias completas de reciclado físico de mazo por modalidad y del banco *holdout* fuera de muestra del Gran Coliseo Estocástico de **Musete** (`234 208` vacas auditadas, `1 246 538` manos en evaluación ciega), gobernado por el perfil campeón **`CPU · Extrema`** (`1833.1` Elo).

En una mesa de Mus —sea en el tapete de nogal de una peña o en un campeonato— el `70 %` de las piedras que pierdes en una tarde ya estaban perdidas **antes de pronunciar el primer «Envido»**. Se pierden en dos decisiones silenciosas que duran tres segundos: **cuándo cortar el Mus** según la silla que ocupas y **qué naipes arrojar al centro** cuando la ronda se da Mus. Este primer tomo desmonta los vicios clásicos de bar y te entrega las reglas exactas de bolsillo para dominar ambas fases tanto en **`8 Reyes`** (donde los `12` y los `3` operan como **Cerdos** o Reyes, y los `1` y los `2` operan como **Pitos**) como en **`4 Reyes`** (baraja natural de diez rangos).

---

## Bloque 1 — Atlas Posicional de Corte vs. Mus (`8 Reyes` y `4 Reyes`)

### 1.1 La Geometría de los Dos Mazos y el Precio Real de la Mano

Antes de decidir si dices *«No hay Mus»* o *«Mus»*, necesitas grabar a fuego cómo cambia el universo de cartas bajo tus dedos al conmutar la sala entre **`8 Reyes`** y **`4 Reyes`**. De las `91 390` combinaciones iniciales de cuatro naipes (con *La Rebonita* activa), la baraja se comprime en **`331` manos canónicas distintas en `8 Reyes`**, pero se despliega en **`716` manos canónicas en `4 Reyes`**:

| Magnitud Estructural en el Reparto Inicial (`40` cartas, `91 390` manos) | Modalidad `8 Reyes` | Modalidad `4 Reyes` | Lectura Inmediata de Mesa |
| :--- | :---: | :---: | :--- |
| **Manos canónicas distintas (con *La Rebonita*)** | `331` | `716` | En `4 Reyes` hay más del doble de texturas intermedias y desempates finos. |
| **Cerdos (Reyes efectivos `12`) en la baraja** | `8` (`20.00 %`) | `4` (`10.00 %`) | En `8 Reyes` chocar dos Cerdos contra dos Cerdos es rutina; en `4 Reyes` dos Cerdos son oro puro. |
| **Pitos (`1` efectivo) en la baraja** | `8` (`20.00 %`) | `4` (`10.00 %`) | En `4 Reyes` un Pito escoltado por un Dos ya manda en Chica la mayoría de las manos. |
| **Incidencia exacta de *Mus Negro* puro** (`0` Cerdos, `0` Pitos, sin Pares ni Juego) | `2 816` (`3.0813 %`) | `16 896` (`18.4878 %`) | Recibir basura absoluta es **seis veces más frecuente** en `4 Reyes` (`18.49 %` vs `3.08 %`). |
| **Probabilidad individual de llevar Pares / Juego inicial** | `56.58 %` / `26.75 %` | `41.18 %` / `12.82 %` | En `4 Reyes` el Juego escasea a la mitad y el Punto duplica su protagonismo. |
| **Probabilidad individual de `31` de mano** | `9.17 %` | `3.33 %` | En `8 Reyes` una `31` en el Postre se estrella a menudo contra otra `31` delantera. |

¿Por qué ser **Mano** altera de forma tan radical el valor de tus cuatro cartas? Por dos privilegios que operan a la vez en la misma ronda:

1. **Propiedad universal del empate en los cuatro lances:** En igualdad de Cerdos a la Grande, igualdad de Pitos a la Chica, igualdad de Par o Duples a los Pares, e igualdad de `31` o `30` al Punto (con la única excepción reglamentaria de *La Rebonita*, `7 de Bastos + 7 de Espadas + 7 de Copas + Sota de Oros`, que bate por decreto a cualquier otra `31`), **cobra siempre el jugador sentado más cerca de la Mano**. Una `31` ordinaria vale **`+4.30` piedras de EV en Mano** en `8 Reyes`, pero se desploma a **`+2.40` piedras en el Postre** (`+4.50` frente a `+3.45` en `4 Reyes`).
2. **Iniciativa del primer golpe (`Envido` de cara):** Quien corta siendo Mano —o quien corta en **Mus corrido y sin señas** adjudicándose en ese mismo instante la corona de Mano oficial— congela las manos a medio hacer de los otros tres jugadores y abre el fuego en Grande y Chica obligando al rival a defender a ciegas o regalar la **Dejada** (`+1` piedra en vivo).

El optimizador evolutivo de `EXTREMA` cuantificó con precisión quirúrgica esta brecha posicional en su ecuación maestra de corte (marcador abierto, sin señas cazadas):


$$
\text{EV} _ {\text{actual}}(\text{silla}) - \gamma _ {\text{robo}} \cdot \max\!\big(0,\ \text{EV} _ {\text{tras robo}} - \text{EV} _ {\text{actual}}\big) \ge \Theta(\text{silla},\ \text{tanteo},\ \text{contexto})
$$



donde los parámetros campeones revelan la distancia abismal entre abrir la mano y cerrarla:

- **En `8 Reyes`:** $\Theta _ {\text{Mano}} = \mathbf{1.8794}$ frente a $\Theta _ {\text{Postre}} = \mathbf{2.4867}$ (brecha de **`+0.6073` piedras de EV**, con descuento de mejora $\gamma _ {\text{robo, 8R}} = \mathbf{0.3026}$ ).
- **En `4 Reyes`:** $\Theta _ {\text{Mano}} = \mathbf{1.9521}$ frente a $\Theta _ {\text{Postre}} = \mathbf{2.9045}$ (brecha récord de **`+0.9524` piedras de EV**, casi una piedra entera de exigencia extra en el Postre, con $\gamma _ {\text{robo, 4R}} = \mathbf{0.1117}$ ).
- **Acelerador de partidas a `30` piedras (`score30TempoScale = 1.1398`):** Cuando la sala se configura a `30` tantos (seis amarracos de cinco piedras) en lugar de `40`, cada piedra vale un `+13.98 %` más de partido y el umbral $\Theta$ se divide por **`1.1398`**, adelantando los cortes tácticos para no morir esperando una mano perfecta que llega tarde.
- **Sillas intermedias y respeto al socio:** El asiento `2` respecto a la Mano pondera $0.48\,(\Theta _ {\text{Mano}} + \Theta _ {\text{Postre}})$ (`2.0957` en `8R`, `2.3312` en `4R`); si su compañero Mano ya pidió `"MUS"`, suma la penalización de respeto **`partnerMusRespect = +0.2270`**. El rival derecho de la Mano (`precIndex = 1`) arranca en $0.54\,(\Theta _ {\text{Mano}} + \Theta _ {\text{Postre}})$ (`2.3577` en `8R`, `2.6226` en `4R`), pero cuando **ambos rivales de la pareja Mano han cantado `"MUS"`**, descuenta **`-0.14`** porque la pareja delantera acaba de confesar debilidad colectiva.
- **Dinámica en *Mus corrido y sin señas*:** En la vuelta `0` y `1` exige $\Theta _ {\text{Mano}} + \text{cutCorridoOffset}$ (`+0.2092`, esto es, **`2.0886` en `8R`** y **`2.1613` en `4R`**) para no proclamarse Mano a ciegas con jugadas tibias; pero desde la vuelta `2` en adelante rebaja **`corridoRoundDecay = -0.2022`** por cada ronda adicional porque el mazo restante ya viene cargado de figuras.

---

### 1.2 Tasas Exactas de Corte por Silla, Tanteo (`40` vs `30`) y Vuelta de *Mus corrido y sin señas*

Al ponderar cada una de las `331` / `716` manos canónicas por su frecuencia exacta sobre los `91 390` repartos posibles (`playbook-stats.json`), obtenemos el mapa completo de frecuencias de corte en el reparto inicial (`0–0`), junto a la tasa empírica global observada incluyendo rondas posteriores tras descarte en el *holdout* (`1 246 538` manos):

| Posición y Contexto de Habla | `8 Reyes` (`40` piedras) | `8 Reyes` (`30` piedras) | `4 Reyes` (`40` piedras) | `4 Reyes` (`30` piedras) | Regla Mental de 3 Segundos en Mesa |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **1. Mano** (abre el habla de su pareja) | **`22.58 %`** | **`22.58 %`** | **`13.85 %`** | **`15.75 %`** | Corta casi `1` de cada `4` manos en `8R` (`1` de `7` en `4R`) para robar la iniciativa y todos los empates. |
| **2. Compañero de la Mano** *(habla antes que la Mano)* | **`17.26 %`** | **`18.80 %`** | **`11.61 %`** | **`13.04 %`** | Sin el desempate directo de la silla `1`, exige un escalón más de calidad antes de cerrar el robo de tu Mano. |
| **3. Compañero de la Mano** *(después de que Mano pida Mus)* | **`17.23 %`** | **`17.26 %`** | **`10.80 %`** | **`11.61 %`** | Tu socio ya confesó que quiere cambiar cartas (`+0.2270` al umbral): no le cortes con jugadas raspadas. |
| **4. Rival derecho de la Mano** *(tras doble Mus rival)* | **`18.63 %`** | **`19.64 %`** | **`11.71 %`** | **`12.73 %`** | La pareja de la Mano acaba de pedir Mus a dúo (`-0.14`): castiga su debilidad con manos medias-sólidas. |
| **5. Postre** *(tras tres votos previos de Mus)* | **`15.68 %`** | **`15.72 %`** | **`8.86 %`** | **`10.54 %`** | Silla de máxima exigencia: pierdes todos los empates y hablas último; corta solo con cañones o dobles lances. |
| **6. *Mus corrido y sin señas* — Vuelta `0`** (reparto virgen) | **`22.58 %`** | **`23.56 %`** | **`13.72 %`** | **`15.44 %`** | Quien corta se corona **Mano** al instante: exige mano compuesta firme (`EV >= 2.09` en `8R`, `>= 2.16` en `4R`). |
| **7. *Mus corrido y sin señas* — Vuelta `1`** (tras 1.er descarte) | **`22.58 %`** | **`23.56 %`** | **`13.72 %`** | **`15.44 %`** | Mantiene el filtro selectivo inicial mientras el talón virgen sigue nutriendo manos fuertes. |
| **8. *Mus corrido y sin señas* — Vuelta `2`** (decaimiento `-0.2022`) | **`22.58 %`** | **`24.05 %`** | **`14.16 %`** | **`15.86 %`** | El umbral cede dos décimas: manos como `Las de Madrid` (`12-11-10-7`) en `4R` a `30` tantos ya reclaman la Mano. |
| **9. *Mus corrido y sin señas* — Vuelta `3`** (decaimiento `-0.4044`) | **`24.05 %`** | **`25.63 %`** | **`15.75 %`** | **`20.80 %`** | Con el mazo agotándose, aferrarse a coronarse Mano sube hasta el `25.63 %` (`8R-30`) y `20.80 %` (`4R-30`). |
| *Referencia Empírica Global Holdout (incluyendo post-robo)* | *Mano `27.33 %` / Postre `20.25 %`* | *(Integrado)* | *Mano `21.70 %` / Postre `14.52 %`* | *(Integrado)* | *Tras un descarte las manos mejoran y la tasa efectiva sube ~`+5..8 pp`, manteniendo intacto el salto Mano-Postre (`+7.1 pp`).* |

```mermaid
flowchart LR
    A["Reparto de 4 Cartas"] --> B{"¿Mus corrido y sin señas?"}
    B -- "Sí: Cortar te corona Mano" --> C["Umbral Vuelta 0-1: 2.09 (8R) / 2.16 (4R)\nBaja -0.2022 por vuelta desde Vuelta 2"]
    B -- "No: Mano ya fijada" --> D{"¿Qué silla ocupas?"}
    D -- "Mano (Silla 1)" --> E["Umbral agresivo: 1.88 (8R) / 1.95 (4R)\nCortas 22.58% (8R) / 13.85% (4R)"]
    D -- "Compañero de Mano" --> F["Umbral medio: 2.10 (8R) / 2.33 (4R)\n+0.227 si tu Mano ya pidió Mus"]
    D -- "Rival Dcha. tras doble Mus" --> G["Ataque oportunista (-0.14):\nCortas 18.63% (8R) / 11.71% (4R)"]
    D -- "Postre (Silla 4)" --> H["Filtro de hierro: 2.49 (8R) / 2.90 (4R)\nSolo cortas 15.68% (8R) / 8.86% (4R)"]
```

> [!TIP]
> **El Efecto `30` Piedras y la Vuelta `3` del Corrido (`topTempo30vs40` y `topCorridoLateDecay`):** En **`4 Reyes`**, manos como **`12-11-10-7`** (*Las de Madrid*, `EV Mano = 2.02`), **`12-11-10-6`** (`36` al Juego, `EV = 2.02`), **`12-10-10-4`** (`EV = 2.10`), **`12-11-7-7`** (`EV = 2.00`) o **`12-2-2-1`** (Cerdo, dos Doses y Pito, `EV = 1.82`) **piden Mus a `40` piedras**, pero **cortan inmediatamente en Mano a `30` piedras** (y también cortan en la **Vuelta `3` de *Mus corrido y sin señas***) porque esperar otra ronda cuesta demasiado tiempo sobre un juego corto. En **`8 Reyes`**, ese mismo giro en la Vuelta `3` del corrido lo protagonizan **`12-12-11-4`** (`EV = 2.29`), **`12-12-10-4`** (`EV = 2.29`) y **`12-12-6-4`** (`EV = 2.24`): piden Mus en las vueltas `0..2`, pero cortan en la `3` para robar la Mano.

---

### 1.3 Tabla Completa de «Manos Bisagra» (*Hinge Hands*: Cortar en Mano, Dar Mus en Postre)

Existen exactamente **`21` manos canónicas en `8 Reyes` (`6.8979 %` de todos los repartos, casi `1` de cada `14` manos)** y **`55` manos canónicas en `4 Reyes` (`4.9896 %` de los repartos)** cuya decisión óptima cambia de signo única y exclusivamente por la silla en que te sientas: **son corte obligatorio en Mano y Mus obligatorio en Postre**.

Estudia estas dos tablas con cariño de artesano; dominar esta frontera te separa al instante del jugador mecánico que mira solo sus cartas olvidando dónde está el mazo.

#### A. Las Manos Bisagra Principales en `8 Reyes` (`21` manos canónicas · `6.90 %` del total de repartos)

| Mano (`Rangos Efectivos`) | Lectura Castiza / Jugada | `% Repartos` (`Formas`) | `currentEv` (Mano / Postre) | `postDrawEv` (Mano) | `upgradeGain` | Mano | Compa (antes) | Compa (tras Mus) | Rival Dcha. (`2 Mus`) | Postre |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`12-11-7-5`** | Cerdo, Caballo, 7, 5 (`32` limpia) | `0.5602 %` (`512`) | `2.28` / `1.72` | `2.2323` | `0.0000` | **CORTA** | Mus | Mus | **CORTA** | Mus |
| **`12-10-7-5`** | Cerdo, Sota, 7, 5 (`32` limpia) | `0.5602 %` (`512`) | `2.01` / `1.45` | `2.1472` | `0.1372` | **CORTA** | Mus | Mus | **CORTA** | Mus |
| **`12-12-11-10`** | 2 Cerdos, Caballo, Sota (`40` + Par Reyes) | `0.4902 %` (`448`) | `3.37` / `2.11` | `4.3617` | `0.9917` | **CORTA** | **CORTA** | **CORTA** | **CORTA** | Mus |
| **`12-12-11-7`** | *Las de Madrid* con 2 Cerdos (`37` + Par Reyes) | `0.4902 %` (`448`) | `2.59` / `1.69` | `4.3909` | `1.8009` | **CORTA** | Mus | Mus | Mus | Mus |
| **`12-12-11-6`** *(y `12-12-11-5`)* | 2 Cerdos, Caballo y `6` o `5` (`36`/`35` + Par) | `0.9804 %` (`896`) | `2.59` / `1.69` | `4.4001` | `1.8101` | **CORTA** | Mus | Mus | Mus | Mus |
| **`12-12-10-7`** | *Las de Madrid* con Sota (`37` + Par Reyes) | `0.4902 %` (`448`) | `2.59` / `1.69` | `4.3909` | `1.8009` | **CORTA** | Mus | Mus | Mus | Mus |
| **`12-12-10-6`** *(y `12-12-10-5`)* | 2 Cerdos, Sota y `6` o `5` (`36`/`35` + Par) | `0.9804 %` (`896`) | `2.59` / `1.69` | `4.4001` | `1.8101` | **CORTA** | Mus | Mus | Mus | Mus |
| **`12-1-1-1`** | ***Besugo*** (Cerdo y 3 Pitos: Chica + Medias) | `0.4902 %` (`448`) | `2.94` / `2.18` | `3.1728` | `0.2328` | **CORTA** | **CORTA** | **CORTA** | **CORTA** | Mus |
| **`11-10-7-5`** | Caballo, Sota, 7, 5 (`32` sin Cerdos ni Pares) | `0.2801 %` (`256`) | `1.68` / `1.12` | `1.0886` | `0.0000` | **CORTA** | Mus | Mus | **CORTA** | Mus |
| **`11-1-1-1`**, **`10-1-1-1`**, **`7-1-1-1`** | Figura o `7` con **3 Pitos** (Chica + Medias) | `0.7353 %` (`672`) | `2.61` / `1.85` | `3.1819` | `0.5719` | **CORTA** | Mus | Mus | Mus | Mus |

**Disección de Gran Maestro sobre tres joyas de la tabla `8 Reyes`:**
- **¿Por qué un *Besugo* (`12-1-1-1`) corta en las tres primeras sillas pero pide Mus en el Postre?** En Mano (`EV = 2.94`), tus tres Pitos ganan cualquier choque contra otros tres Pitos y tus Medias de Pitos cobran de cara; en el Postre (`EV = 2.18 < 2.4867`), tras tres jugadores que han dicho Mus, estás frito a la Grande, no llevas Juego y si alguien en la pareja delantera esconde tres Pitos o Medias superiores te remata por posición. Tirar el Cerdo o jugar con seña cambia la película, pero en frío sin señas en el Postre se da Mus.
- **¿Por qué `12-12-11-10` (`40` al Juego con Par de Cerdos) pide Mus en el Postre?** Parece herejía de cantina dar Mus con dos Cerdos y `40`, pero mira la columna `postDrawEv`: tirando Caballo o Sota —o tirando solo una figura— su valor en el Postre (`2.11`, donde pierde los empates de Grande y Par de Cerdos y es aplastado por cualquier `31` o `32`) no alcanza el listón `2.4867`, mientras que robar una carta hacia `Solomillo` (`12-12-12-1`), tres Cerdos o `31` dispara el EV a `4.3617`. En cambio, en Mano, Compañero o Rival Derecho corta sin pestañear.
- **La regla de la `32` limpia (`12-11-7-5`, `12-10-7-5`, `11-10-7-5`):** Con `32` sin Cerdos dobles ni Pares, la cláusula estructural de `EXTREMA` corta en **Mano** y en el **Rival derecho de la Mano** (`precIfCut <= 1`), pero **jamás** desde las sillas traseras (`Compañero` o `Postre`), donde la `32` pierde contra toda `31` de la mesa y contra otra `32` adelantada sin aportar nada en Grande, Chica ni Pares.

#### B. Las Manos Bisagra Principales en `4 Reyes` (`55` manos canónicas · `4.99 %` del total de repartos)

| Mano (`Rangos Naturales`) | Lectura Castiza / Jugada | `% Repartos` (`Formas`) | `currentEv` (Mano / Postre) | `postDrawEv` (Mano) | `upgradeGain` | Mano | Compa (antes) | Compa (tras Mus) | Rival Dcha. (`2 Mus`) | Postre |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`12-11-7-1`** | Cerdo, Caballo, 7 y Pito (`28` Punto + ambos extremos) | `0.2801 %` (`256`) | `2.37` / `1.55` | `3.3800` | `1.0100` | **CORTA** | Mus | Mus | Mus | Mus |
| **`12-10-7-1`** | Cerdo, Sota, 7 y Pito (`28` Punto + Grande/Chica) | `0.2801 %` (`256`) | `2.23` / `1.41` | `3.2331` | `1.0031` | **CORTA** | Mus | Mus | Mus | Mus |
| **`12-10-7-5`** | Cerdo, Sota, 7, 5 (`32` limpia) | `0.2801 %` (`256`) | `3.86` / `2.98` | `2.7951` | `0.0000` | **CORTA** | **CORTA** | **CORTA** | **CORTA** | Mus |
| **`11-10-7-5`** | Caballo, Sota, 7, 5 (`32` sin Cerdo) | `0.2801 %` (`256`) | `2.50` / `1.94` | `1.5124` | `0.0000` | **CORTA** | Mus | Mus | **CORTA** | Mus |
| **`12-12-7-3`** *(y `12-12-6-4`)* | 2 Reyes puros + `30` al Punto (`Par de Reyes`) | `0.2101 %` (`192`) | `4.28` / `3.12` | `5.4592` | `1.1792` | **CORTA** | **CORTA** | **CORTA** | **CORTA** | Mus |
| **`12-12-7-2`** *(y `6-3`, `6-2`, `5-4`, `5-3`)* | 2 Reyes puros + `28..29` al Punto | `0.5252 %` (`480`) | `3.78` / `2.82` | `5.4433` | `1.6633` | **CORTA** | **CORTA** | **CORTA** | **CORTA** | Mus |
| **`12-12-6-1`** *(y `12-12-5-1`)* | 2 Reyes puros + Pito + media (`26..27` Punto) | `0.2101 %` (`192`) | `4.06` / `3.00` | `6.0572` | `1.9972` | **CORTA** | **CORTA** | **CORTA** | **CORTA** | Mus |
| **`12-12-5-2`** | 2 Reyes puros + 5 + Dos (`27` Punto) | `0.1050 %` (`96`) | `2.91` / `2.15` | `5.4426` | `2.5326` | **CORTA** | Mus | Mus | Mus | Mus |

Observa la primera fila de `4 Reyes` (**`12-11-7-1`**): ni llevas Pares ni llevas Juego, pero en `4 Reyes` sostener Rey-Caballo siendo Mano domina la Grande, el Pito pelea la Chica y `28` al Punto con la Mano roba infinidad de finales sin Juego (`EV = 2.37 >= 1.9521`). En el Postre (`EV = 1.55`), esa misma mano se desintegra en los empates y está obligada a pedir Mus tirando el `7`.

---

### 1.4 Catálogo de Errores Típicos del Aficionado

#### Error 1 — El Pecado Capital del Postre (`40.37 %` de falsos cortes en `8 Reyes`, `19.78 %` en `4 Reyes`)

El agujero financiero más sangrante del jugador medio (`ESTANDAR`) e impulsivo (`FAROLERO`) consiste en **enamorarse de una jugada nominal de un solo lance sentado en el Postre** cuando los otros tres jugadores ya han pedido Mus. En **`8 Reyes`**, un jugador aficionado corta erróneamente en el Postre en el **`40.3720 %` de todos los repartos de la baraja** (`19.7833 %` en **`4 Reyes`**), regalando el derecho a ligar `31` o `Medias` cuando tenía tiro franco de una carta y aceptando pelear los cuatro lances con desempate en contra.

| Modalidad | Mano Trampa de Aficionado en Postre | Qué ve el Aficionado | Realidad Combinatoria en Postre (`currentEv` vs `postDrawEv`) | Veredicto `EXTREMA` |
| :---: | :--- | :--- | :--- | :---: |
| **`8 Reyes`** | **`12-12-7-1`** (`0.9804 %` deals) y **`12-12-6-1` / `5-1` / `4-1`** (`2.9412 %`) | *"¡Llevo dos Cerdos y un Pito, corto!"* | Suma `28..25` al Punto, pierde empates de 2 Cerdos y de Par. `evPostre = 1.04` (`0.70` con `6/5/4`), mientras que tirar la carta media dispara `postDrawEv` a **`4.68`–`4.69`** (`upgradeGain` hasta **`+3.09`**!). | **MUS ROTUNDO** |
| **`8 Reyes`** | **`12-11-10-7`** (*Las de Madrid*, `37`) y **`12-11-10-6` / `5` / `4`** (`36..34` pelados, `2.2408 %`) | *"¡Tengo Juego de 37 / 36 / 35 con un Cerdo!"* | Sin Pares, sin Pitos, un solo Cerdo en `8R` y `Juego` de cola que pierde contra `31`, `32` y `40`. `evPostre = 0.40` (`0.10` con `34`), frente a `postDrawEv = 2.19`–`2.22` (`upgradeGain` hasta **`+2.12`**). | **MUS ROTUNDO** |
| **`8 Reyes`** | **`12-11-1-1`**, **`12-10-1-1`**, **`12-7-1-1`**, **`12-6-1-1`** (`3.9216 %` conjunto) | *"Dos Pitos, Par de Pitos y un Cerdo"* | En Postre `evPostre` cae a **`0.04`–`0.31`**: tus dos Pitos y tu Par de Pitos pierden todos los empates del mazo y no llevas Juego (`upgradeGain = +1.47..+1.74`). | **MUS ROTUNDO** |
| **`4 Reyes`** | **`12-11-10-7` / `6` / `5` / `4` / `3`** (`Juego 33..37` pelado, `1.4005 %`) | *"¡Juego ligado en 4 Reyes con Rey-Caballo-Sota!"* | Aunque tengas Juego y Rey-Caballo, en Postre `evPostre = 1.40`–`1.70` queda muy lejos de `cutPostre4R = 2.9045`; tirando la cuarta carta (`7..3`) para buscar `31`, `40` o Par, `postDrawEv` sube a **`3.19`** (`upgradeGain = +1.17..+1.47`). | **MUS ROTUNDO** |
| **`4 Reyes`** | **`12-11-7-6`**, **`12-11-7-3`**, **`12-10-7-6`** (`29–30` al Punto sin Pares) y **Par de Caballos seco** (`11-11-7-4`) | *"¡29 o 30 al Punto / Par de Caballos hecho!"* | En Postre pierdes todo empate a `30` o a Caballos, cedes Chica y quedas muy por debajo de `2.9045` (`evPostre = 0.86`–`1.40`, `upgradeGain = +1.21..+1.27`). | **MUS ROTUNDO** |

> [!WARNING]
> **Regla Antídoto de Tres Segundos para el Postre:** Sentado en el Postre con marcador normal y sin seña de tu compañero, **nunca cortes con `Juego 33..37` pelado sin Pares, ni con `Par de Caballos` seco, ni con `29–30` al Punto, ni con dos Cerdos sueltos sin Juego en `8 Reyes`**. Si tirar una sola carta te compra billete directo a `31`, `Medias` o `Solomillo` tras tres rivales que ya confesaron no llevar nada, cortar es perdonarles la vida.

#### Error 2 — Los Cortes Invisibles de Mano (El Pecado del Jugador Timorato)

En el extremo opuesto, el jugador conservador —e incluso la antigua `OPTIMA`— regala la iniciativa de la Mano pidiendo Mus con manos compuestas multi-lance porque *"no llevo ni 31 ni Duples"*. `EXTREMA` demuestra que estas manos deben **cortar en Mano** sin dudar:

| Modalidad | Mano Invisible de Corte en Mano | `dealPct` | `evMano` | `evPostre` | ¿Corta `ESTANDAR`? | ¿Corta `OPTIMA`? | Por qué `EXTREMA` Corta y Gana Dinero |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **`8 Reyes`** | **`12-12-11-7`** (*Las de Madrid*) y **`12-12-10-7`** | `0.9804 %` | **`2.59`** | `1.69` | Sí | **No (Error)** | Dos Cerdos en Mano + Par de Cerdos en Mano + `37` al Juego: cobras `3` lances contra manos sin hacer. |
| **`8 Reyes`** | **`12-12-11-6` / `5`** y **`12-12-10-6` / `5`** | `1.9608 %` | **`2.59`** | `1.69` | Sí | **No (Error)** | Misma tenaza triple (Grande + Par de Reyes con desempate + Juego `35`–`36`) antes de que el rival robe Cerdos. |
| **`4 Reyes`** | **`12-11-7-1`** y **`12-10-7-1`** (`28`–`29` Punto) | `0.5602 %` | **`2.37` / `2.23`** | `1.55` / `1.41` | **No (Error)** | **No (Error)** | Rey + figura alta en Mano manda en Grande, el Pito en Mano manda en Chica y `28` en Mano arrasa si no hay Juego. |
| **`4 Reyes`** | **`12-11-1-1`**, **`12-10-1-1`**, **`12-7-1-1`**, **`12-6-1-1`** | `0.4200 %` | **`2.94`–`2.66`** | `2.30`–`2.02` | **No (Error)** | Sí | En `4 Reyes`, dos Pitos puros + Par de Pitos + un Rey con la Mano es un cerrojo casi imbatible en tres lances. |
| **`4 Reyes`** | **`12-11-11-4` / `3`** y **`12-10-10-7` / `6` / `5`** | `0.5250 %` | **`2.65` / `2.40`** | `2.03` / `2.08` | Sí | **No (Error)** | Rey + Par de figuras altas (con Juego en el caso de Sotas) bloquea figuras rivales y exprime Dejadas desde Mano. |

---

### 1.5 Guía Práctica del *Mus Negro* y *Slow-Play* en Postre (`+1.72` piedras/mano en `8R`, `+1.57` en `4R`)

En el léxico de Tembleque, **Mus Negro** designa de raíz la mano apagada sin Cerdos, sin Pitos, sin Pares y sin Juego (`3.08 %` en `8R`, `18.49 %` en `4R`), pero en la jerga táctica de mesa denomina también **la emboscada de darse Mus fingiendo llevar *Mus Negro* cuando en realidad sostienes una mano hecha** en la pareja del Postre.

Los aficionados que intentan esta trampa a destiempo se suicidan: en el *holdout*, el *slow-play* en Postre de `ESTANDAR` pierde **`-0.776` piedras/mano** y el de `FAROLERO` pierde una catástrofe de **`-2.828` piedras/mano** en `8 Reyes`, porque destruyen `31` hechas o regalan cartas cuando el rival está *"Para salirse"*. En cambio, cuando `EXTREMA` activa su emboscada desde el Postre, cosecha una media espectacular de **`+1.720` piedras netas por mano en `8 Reyes`** (`+1.72`, más del triple que las `+0.526` de `OPTIMA`) y **`+1.571` piedras netas por mano en `4 Reyes`** (`+1.57`).

#### Lista de Verificación Exacta de 6 Puntos para Ejecutar la Emboscada sin Suicidarse

Solo tienes permiso matemático para darte Mus camuflado si marcas **`SÍ` en las 6 casillas simultáneamente**:

1. **Posición y lectura previa (`rivalsBothSaidMus`):** No estamos en *Mus corrido y sin señas*, tú perteneces a la **pareja del Postre**, y **tanto la Mano rival como su compañero acaban de pedir `"MUS"`**. Ya sabes que ninguno de los dos rivales lleva `31` ni `Duples`.
2. **Marcador con colchón (`myRem > 8` y `oppRem > 8`):** A ambas parejas les faltan **más de `8` piedras** para salirse (p. ej., menos de `32` tantos en partida a `40`). Con `33` o más en cualquier casillero, **prohibido trampear**: se corta y se cobra.
3. **Baraja virgen (`discardRounds === 0`):** Es el **primer reparto de la mano**. Jamás regales una segunda vuelta cuando el talón ya viene comprimido en Cerdos.
4. **Techo intocable (`sum !== 31` y `pares !== DUPLES`):** Nunca jamás des Mus llevando **`31`** ni **`Duples`** (a menos que hayas cazado una `31` o `Duples` rival que te gana por Mano). La trampa se hace con **tres Cerdos y carta suelta (`Medias` + `Juego 34..40`)** en `8 Reyes`, o **dos Reyes + figura + carta suelta** en `4 Reyes`.
5. **Cirugía de un solo naipe (`bestDiscard === 1` y coste $\le 0.38$ EV):** Tu descarte óptimo arroja **exactamente `1` carta acompañante** conservando el núcleo pesado (`[12, 12, 12]` en `8R` o `[12, 12, 11/10]` en `4R`), de modo que tu EV esperado tras robar supera `currentEv - 0.38` (de hecho, suele **subir** más de `+1.0` EV).
6. **Dosificación impredecible (`musNegroTrapProb = 6.44 %`):** Incluso cumpliendo los cinco requisitos anteriores sobre manos que por sí solas cortarían (`1.4706 %` de los repartos en `8R` y `1.8208 %` en `4R`), `EXTREMA` solo ejecuta la trampa pura el **`6.44 %` de las ocasiones** (aproximadamente **una de cada quince veces**, reservando el resto de sus pases en Postre a las manos bisagra donde robar ya es rentable por derecho propio) para que ningún rival pueda leer que tu corte significa debilidad.

| Modalidad | Mejores Manos Candidatas al *Slow-Play* en Postre (`topTrapCandidates`) | `evPostre` Actual | `postDrawEv` (Tirando `1`) | Salto de Mejora (`upgradeGain`) | Qué Buscas Cazar al Dar Mus |
| :---: | :--- | :---: | :---: | :---: | :--- |
| **`8 Reyes`** | **`12-12-12-4`** (`34` + Medias de Cerdos) | `4.05` | **`6.6428`** | **`+1.7928`** | Tirar el `4` conservando `3` Cerdos: cualquier Pito te da *Solomillo* (`31`) y otro Cerdo te da *Barco* (`4` Cerdos), mientras los rivales ligan manos segundonas para pagarte. |
| **`8 Reyes`** | **`12-12-12-7`** (*Las de Madrid*), **`12-12-12-6`**, **`12-12-12-5`** | `4.35` | **`6.6344`** | **`+1.4844`** | Conservas Grande y Medias blindadas y compras `8` Pitos + `5` Cerdos restantes en el talón virgen. |
| **`8 Reyes`** | **`12-12-12-11`** y **`12-12-12-10`** (`40` + Medias de Cerdos) | `5.02` | **`6.6058`** | **`+0.4258`** | Sacrificas un `40` vulnerable en Postre tirando la figura (`11`/`10`) para saltar a `31` (*Solomillo*) o *Barco*. |
| **`4 Reyes`** | **`12-12-11-4`**, **`12-12-11-3`**, **`12-12-10-4`** (`34`–`33` + Par de Reyes) | `3.72` | **`5.9717`** | **`+1.4917`** | Guardas `[12, 12, 11/10]` (`30` puntos exactos) y tiras el `4`/`3`: cualquier Pito clava `31` y otro Rey clava Medias. |
| **`4 Reyes`** | **`12-12-11-7`** (*Las de Madrid*), **`12-12-11-6` / `5`**, **`12-12-10-7` / `6` / `5`** | `4.02` | **`5.9633`** | **`+1.1833`** | Con la pareja Mano débil, conviertes un `35..37` de Postre en una emboscada de `31` o `40` con dos Reyes puros. |

---

## Bloque 2 — Manual Quirúrgico del Descarte y Física en Dos Fases del Mazo Gastado

### 2.1 Anatomía Cuantitativa del Descarte: Por Qué Tirar las 4 Cartas en `4 Reyes` es una Hemorragia

Cuando la ronda se da Mus, `EXTREMA` no usa recetas rígidas: evalúa de forma exacta las $2^4 - 1 = 15$ máscaras de descarte sobre los `36` naipes desconocidos ( $\binom{36}{k}$ combinaciones). En el *holdout*, este motor logra la mayor ganancia neta de EV por descarte de todas las CPUs (**`+1.9542` EV en `8 Reyes`** con **`78.78 %`** de manos mejoradas; **`+1.5792` EV en `4 Reyes`** con **`75.03 %`** de mejora, frente al pobre `+1.1898` y `66.08 %` de `ESTANDAR`).

Mira la radiografía exacta de cuántas cartas descarta `EXTREMA` frente al aficionado (`ESTANDAR`) según modalidad, posición y urgencia de marcador (`distributions` sobre los `91 390` repartos):

| Modalidad y Escenario | Perfil | `0` Cartas | `1` Carta | `2` Cartas | `3` Cartas | **`4` Cartas (Limpia Total)** | `0` Cartas en Mus Forzado por *El Perete* |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`8 Reyes` · Mano Normal (`0–0`)** | `ESTANDAR` (Universo) | `0.00 %` | `23.39 %` | `33.19 %` | `28.01 %` | `15.41 %` | — |
| **`8 Reyes` · Mano Normal (`0–0`)** | **`EXTREMA` (Universo)** | `0.00 %` | `19.43 %` | `33.64 %` | **`34.26 %`** | **`12.67 %`** | **`22.58 %`** |
| **`8 Reyes` · Mano Normal *(al pedir Mus)*** | **`EXTREMA` (Efectivo)** | `0.00 %` | `13.14 %` | `28.99 %` | **`41.81 %`** | **`16.06 %`** | — |
| **`8 Reyes` · Postre Normal *(al pedir Mus)*** | **`EXTREMA` (Efectivo)** | `0.00 %` | `8.37 %` | **`39.00 %`** | `36.98 %` | `15.66 %` | **`15.68 %`** |
| **`8 Reyes` · Mano *Stopper* (`20–38`, rival a 2)** | **`EXTREMA` (Efectivo)** | `0.00 %` | `17.38 %` | `19.61 %` | **`55.12 %`** | **`7.89 %`** | **`26.78 %`** |
| **`8 Reyes` · Mano *Close-Fast* (`38–20`, tú a 2)** | **`EXTREMA` (Efectivo)** | `0.00 %` | `11.56 %` | `12.42 %` | **`63.92 %`** | `12.10 %` | **`28.96 %`** |
| **`4 Reyes` · Mano Normal (`0–0`)** | `ESTANDAR` (Universo) | `0.00 %` | `10.92 %` | `30.25 %` | `23.53 %` | **`35.29 %` (Fuga grave)** | — |
| **`4 Reyes` · Mano Normal (`0–0`)** | **`EXTREMA` (Universo)** | `0.00 %` | **`16.41 %`** | **`37.29 %`** | **`35.21 %`** | **`11.10 %`** | **`13.85 %`** |
| **`4 Reyes` · Mano Normal *(al pedir Mus)*** | **`EXTREMA` (Efectivo)** | `0.00 %` | `10.53 %` | `36.58 %` | **`40.70 %`** | **`12.19 %`** | — |
| **`4 Reyes` · Postre Normal *(al pedir Mus)*** | **`EXTREMA` (Efectivo)** | `0.00 %` | `14.02 %` | `34.58 %` | **`39.88 %`** | **`11.53 %`** | **`8.86 %`** |
| **`4 Reyes` · Mano *Stopper* (`20–38`)** | **`EXTREMA` (Efectivo)** | `0.00 %` | `9.75 %` | `29.56 %` | **`47.76 %`** | `12.94 %` | **`16.12 %`** |
| **`4 Reyes` · Mano *Close-Fast* (`38–20`)** | **`EXTREMA` (Efectivo)** | `0.00 %` | `5.44 %` | `25.32 %` | **`54.46 %`** | `14.78 %` | **`26.57 %`** |

Fíjate en el dato más revelador de toda la tabla: en **`4 Reyes`**, un jugador estándar tira las **cuatro cartas en el `35.29 %` del universo inicial** (y en más del `40.38 %` de sus descartes reales en partida), mientras que **`EXTREMA` solo tira las cuatro cartas en el `11.10 %` del universo (`12.19 %` al dar Mus en Mano; `9.30 %` en partida real)**, ¡reduciendo a menos de un tercio las limpias totales! ¿Por qué? Porque en `4 Reyes` solo hay cuatro Reyes en todo el mazo: **un `Caballo` (`11`) e incluso una `Sota` (`10`) son anclas de `10` puntos con tracción real en Grande, Pares y Juego** que jamás deben regalarse al montón de basura cuando el resto de tu mano son cartas muertas `4..7`.

---

### 2.2 Tabla Completa de las 23 Manos de Descarte Contraintuitivo (`EXTREMA` vs `ESTANDAR`)

Aquí tienes las **23 manos de referencia exactas** extraídas en `playbook-stats.json` (`counterintuitiveHands`). Memoriza los cuatro bloques lógicos en que se agrupan y ganarás casi dos piedras extra de expectativa en cada ronda de Mus:

| # | Mano de Referencia (`Rangos`) | Modalidad | Descarte `ESTANDAR` | `EV` `ESTANDAR` | Descarte Óptimo `EXTREMA` (Mano) | **`EV` `EXTREMA`** | Ganancia Neta ( $\Delta\text{EV}$ ) | Descarte en *Stopper* (`20–38`) | Regla Quirúrgica de Mesa |
| :-: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `1` | **Cerdo + Par 5s + 4** (`[12, 5, 5, 4]`) | `8 Reyes` | `[4]` | `+0.6667` | **`[5, 5, 4]`** | **`+2.2483`** | **`+1.5816`** | `[5, 5, 4]` | **Rompe sin piedad parejas bajas (`4s..7s`) junto a un Cerdo:** guardar `[12, 5, 5]` mata el Juego (`20` base) y te ata a un Par perdedor. Deja el Cerdo solo (`+2.25` vs `+0.67`). |
| `2` | **Cerdo + Par 5s + 4** (`[12, 5, 5, 4]`) | `4 Reyes` | `[4]` | `+1.4858` | **`[5, 5, 4]`** | **`+2.4808`** | **`+0.9950`** | `[5, 5, 4]` | Incluso en `4 Reyes`, donde el Par de 5s vale más que en `8R`, romperlo y anclar en el Rey puro gana **`+1.00` EV** entero. |
| `3` | **Cerdo + Par 7s + 4** (`[12, 7, 7, 4]`) | `8 Reyes` | `[4]` | `+1.0564` | **`[7, 7, 4]`** | **`+2.2408`** | **`+1.1844`** | `[7, 7, 4]` | Trampa clásica: `[12, 7, 7]` suma `24` (solo el `7` da `31`, ninguna figura da `31` ni `32`, solo `34`). **Rompe los Sietes** (`+2.24` vs `+1.06`). |
| `4` | **Cerdo + Par 7s + 4** (`[12, 7, 7, 4]`) | `4 Reyes` | `[4]` | `+2.0694` | **`[7, 7, 4]`** | **`+2.4481`** | **`+0.3787`** | `[7, 7, 4]` | También en `4 Reyes` compensa romper los Sietes y buscar figuras/Reyes sobre `[12]` (`+0.38` EV). |
| `5` | **Cerdo + Par Sotas + 5** (`[12, 10, 10, 5]`) | `8 Reyes` | `[5]` | `+2.5206` | **`[5]`** *(Guarda `[12,10,10]`)* | **`+2.5206`** | `0.0000` | `[5]` | **¡LA EXCEPCIÓN DE ORO (`30` pts base)!** Jamás rompas un Par de Sotas o Caballos escoltado por Cerdo: `[12, 10, 10]` suma **`30` puntos**, así que los `7` Pitos/Cerdos/Figuras dan `31`, `40`, `Medias` o `Duples Vascos` (`+2.52` EV). |
| `6` | **Cerdo + Par Sotas + 5** (`[12, 10, 10, 5]`) | `4 Reyes` | `[5]` | `+3.7728` | **`[5]`** *(Guarda `[12,10,10]`)* | **`+3.7728`** | `0.0000` | `[5]` | En `4 Reyes` conservar `[12, 10, 10]` (`30` puntos) es directamente un cañón nuclear de **`+3.77` EV**. |
| `7` | **2 Cerdos + Pito + 6** (`[12, 12, 6, 1]`) | `8 Reyes` | `[6, 1]` | `+4.3825` | **`[6]`** *(Guarda el Pito)* | **`+4.6922`** | **`+0.3097`** | `[6]` | Con **dos Cerdos y un Pito** (`21` puntos), **nunca tires el Pito**: cualquier figura (`15` naipes de `10` pts en `8R`!) te clava **`31` exacta** y otro Pito te da *Duples Gallegos*. |
| `8` | **2 Cerdos + Pito + 6** (`[12, 12, 6, 1]`) | `4 Reyes` | `[6, 1]` | `+5.3677` | **`[6]`** *(Guarda el Pito)* | **`+6.0572`** | **`+0.6895`** | `[6]` | En `4 Reyes` tirar el Pito de `[12, 12, 6, 1]` quema **`-0.69` EV**: `[12, 12, 1]` amenaza `31`, Grande, Chica y Duples a la vez. |
| `9` | **Cerdo + Pito + 7 + 4** (`[12, 7, 4, 1]`) | `8 Reyes` | `[7, 4, 1]` | `+2.1950` | **`[7, 4, 1]`** | **`+2.1950`** | `0.0000` | `[7, 4, 1]` | En **`8 Reyes`**, con **un solo Cerdo y un Pito**, **tira el Pito** y guarda solo el Cerdo: necesitas tres cartas libres para ligar Cerdos dobles y Juego. |
| `10` | **Cerdo + Pito + 7 + 4** (`[12, 7, 4, 1]`) | `4 Reyes` | `[7, 4, 1]` | `+2.3980` | **`[7, 4]`** *(Guarda `[12, 1]`)* | **`+2.6587`** | **`+0.2607`** | `[7, 4]` | **¡Giro modal `4R`!** En **`4 Reyes`**, como solo existen 4 Reyes y 4 Pitos, **conserva `[12, 1]`** y tira solo `[7, 4]` (`+0.26` EV). |
| `11` | **Cerdo + Caballo + Pito + 5** (`[12, 11, 5, 1]`) | `8 Reyes` | `[11, 5, 1]` | `+2.0983` | **`[5, 1]`** *(Guarda `[12, 11]`)* | **`+2.1857`** | **`+0.0874`** | **`[5]`** *(Guarda `[12,11,1]`)* | En `8R` normal guarda las dos figuras `[12, 11]` (`20` pts); pero si el rival está *"Para salirse"* (`20–38`), **retén también el Pito** tirando solo `[5]` para no regalar Chica y cazar `31` al tiro. |
| `12` | **Cerdo + Caballo + Pito + 5** (`[12, 11, 5, 1]`) | `4 Reyes` | `[11, 5, 1]` | `+2.3025` | **`[5]`** *(Guarda `[12, 11, 1]`)* | **`+3.4042`** | **`+1.1017`** | `[5]` | En `4 Reyes` tirar Caballo y Pito es un crimen (`-1.10` EV): `[12, 11, 1]` suma `21` puntos, domina Grande, pelea Chica y tiene `10` cartas directas a *La Ley del Mus* (`31`). |
| `13` | **Par 6s + 7 + 4** (`[7, 6, 6, 4]`) | `8 Reyes` | `[7, 4]` | `+0.3749` | **`[7, 6, 6, 4]`** | **`+1.0924`** | **`+0.7175`** | `[7, 6, 6, 4]` | Sin Cerdo que acompañe, **jamás guardes una pareja muerta de 6s**: tiras las 4 cartas y triplicas tu EV. |
| `14` | **Par 6s + 7 + 4** (`[7, 6, 6, 4]`) | `4 Reyes` | `[7, 4]` | `+0.6225` | **`[7, 6, 6, 4]`** | **`+0.9529`** | **`+0.3304`** | `[7, 6, 6, 4]` | Tampoco en `4 Reyes` se salva el Par de 6s pelado: limpia las 4 cartas (`+0.95` vs `+0.62`). |
| `15` | **Par 4s + 7 + 5** (`[7, 5, 4, 4]`) | `8 Reyes` | `[7, 5]` | **`-0.0414`** | **`[7, 5, 4, 4]`** | **`+1.1098`** | **`+1.1512`** | `[7, 5, 4, 4]` | Quedarse un Par de Cuatros en `8 Reyes` tiene **EV negativo (`-0.04`)**: destruye Grande, Chica y Juego a cambio del peor Par de la baraja. |
| `16` | **Par 4s + 7 + 5** (`[7, 5, 4, 4]`) | `4 Reyes` | `[7, 5]` | `+0.2703` | **`[7, 5, 4, 4]`** | **`+0.9826`** | **`+0.7123`** | `[7, 5, 4, 4]` | En `4 Reyes` la limpia de las 4 cartas sigue batiendo por **`+0.71` EV** a retener `[4, 4]`. |
| `17` | **Caballo + 7 + 6 + 4** (`[11, 7, 6, 4]`) | `4 Reyes` | `[11, 7, 6, 4]` | `+0.8551` | **`[7, 6, 4]`** *(Ancla `[11]`)* | **`+1.2788`** | **`+0.4237`** | `[7, 6, 4]` | **El Ancla del Caballo en `4 Reyes`:** nunca tires un `Caballo` en medio de basura; guardarlo vale **`+0.42` EV** extra (es segunda carta máxima del mazo y vale `10` al Juego). |
| `18` | **Caballo + 7 + 6 + 4** (`[11, 7, 6, 4]`) | `8 Reyes` | `[11, 7, 6, 4]` | `+0.9921` | **`[7, 6, 4]`** *(Ancla `[11]`)* | **`+1.1098`** | **`+0.1177`** | `[7, 6, 4]` | Incluso en `8 Reyes`, conservar el Caballo y pedir `3` cartas supera en `+0.12` EV a pedir `4` a ciegas. |
| `19` | **7 + 6 + 5 + Dos** (`[7, 6, 5, 2]`) | `4 Reyes` | `[7, 6, 5, 2]` | `+0.9414` | **`[7, 6, 5, 2]`** | **`+0.9414`** | `0.0000` | `[7, 6, 5, 2]` | **Cuándo SÍ y cuándo NO anclar en un `Dos` en `4R`:** un `Dos` huérfano sin Pito se tira con las 4 cartas (`+0.94`), **pero** si llevas `Pito + Dos` (`[*, *, 2, 1]`), el `Dos` es el mejor escudero de Chica (`+0.32` EV extra) y se blinda junto al Pito si no persigues `31` con dos figuras. |
| `20` | **Sota + 7 + 5 + Dos** (`[10, 7, 5, 2]`) | `4 Reyes` | `[10, 7, 5, 2]` | `+0.8711` | **`[7, 5, 2]`** *(Ancla `[10]`)* | **`+1.0780`** | **`+0.2069`** | `[7, 5, 2]` | Entre una `Sota` y un `Dos` suelto en `4 Reyes`, **guarda la Sota y tira `[7, 5, 2]`** (`+1.08` vs `+0.87` de tirar las 4). |
| `21` | ***El Perete* (`7-6-5-4`)** | `8 Reyes` | `[7, 6, 5, 4]` | `+1.0911` | **`[7, 6, 5, 4]`** | **`+1.0911`** | `0.0000` | `[7, 6, 5, 4]` | Tras cantar *¡Perete!* y forzar el Mus, arrojas las **4 cartas** al centro (`EV` salta de `0.35` a `+1.09`). |
| `22` | ***El Perete* (`7-6-5-4`)** | `4 Reyes` | `[7, 6, 5, 4]` | `+0.9562` | **`[7, 6, 5, 4]`** | **`+0.9562`** | `0.0000` | `[7, 6, 5, 4]` | Idéntica limpia completa en `4 Reyes` tras usar tu prerrogativa de habla prioritaria (`0.35 -> +0.96`). |
| `23a` | **3 de *La Rebonita* + Cerdo** (`7B, 7E, 7C, 12O`) | `8 Reyes` | — | — | **Tira `oros_12` (Cerdo)** | *(Caza Rebonita)* | — | **Tira `7E, 7B, 7C` (Guarda Cerdo)** | **Protocolo *La Rebonita*:** en marcador normal (`0–0`), conservas los `3` naipes exactos de *La Rebonita* y **tiras incluso un Cerdo** buscando `oros_10` (o el 4.º Siete); **pero en *Stopper* (`oppRem <= 2`)**, la supervivencia en `Grande` manda: **rompes los tres Sietes y guardas `oros_12`**. |
| `23b` | **3 de *La Rebonita* + 5** (`7B, 7E, 7C, 5O`) | `8 Reyes` | — | — | **Tira `oros_5`** | *(Medias 7s hechas)* | — | **Tira `oros_5`** | Cuando el cuarto naipe no es un Cerdo (`oros_5`), guardas siempre las 3 piezas de *La Rebonita* tanto en Normal como en *Stopper*. |

> [!TIP]
> **Protocolo Exacto ante Mus Forzado por *El Perete* (`0` Cartas Descartadas):** Cuando otro asiento canta *«¡Perete!»* (`4-5-6-7`) y obliga a toda la mesa a ir al descarte (`PERETE_FORCED_MUS`), el reglamento te autoriza a **descartar `0` naipes** y quedarte servido. La regla exacta de `EXTREMA` es cristalina: **descarta `0` cartas si y solo si tu mano actual habría dicho «Cortar» en tu silla**. Eso ocurre en el **`22.58 %` de las manos en Mano** y **`15.68 %` en Postre** en `8 Reyes` (`13.85 %` y `8.86 %` en `4 Reyes`), escalando hasta el **`28.96 %`** (`8R`) y **`26.57 %`** (`4R`) cuando estás a dos piedras de salirte (*Close-Fast*). Si tu mano era de Mus, aprovecha el *Perete* ajeno para descartar normalmente (`1..4` cartas).

---

### 2.3 La Ley Física en Dos Fases del Mazo Gastado (`0`, `1`, `2` y `3` Vueltas de Mus)

En los bares corre un mito a medias: *"cuando hay mucho Mus, en el mazo ya no quedan Reyes"*. Las `20 000` partidas simuladas con contabilidad física carta a carta en `playbook-stats.json` (`depletion`) demuestran algo mucho más fascinante y rentable: **el mazo atraviesa dos regímenes físicos opuestos separados por el instante exacto en que el Postre recoge los descartes y los baraja**.

#### Tabla 2.3A — Evolución Real del Talón de Robo (`drawPile`) y del Montón de Descartes (`previousDiscards`) en `8 Reyes` (`20 000` repartos)

| Vuelta (`round`) | Zona Física de la Mesa | Muestras | Tamaño Medio (Cartas) | `% Mazos Ya Barajeados` | **`% Cerdos` (`12/3`)** | `% Pitos` (`1/2`) | `% Figuras` (`10/11`) | **`% Medias Basura` (`4..7`)** |
| :-: | :--- | ---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`0`** | **Talón Virgen Inicial** (`drawPile`) | `20 000` | `24.00` | `0.00 %` | **`19.99 %`** (`19.9931 %`) | `19.96 %` | `19.99 %` | `40.05 %` |
| **`1`** | **Talón Virgen tras 1 Mus** (`drawPile`) | `8 560` | `13.78` | `0.00 %` | **`21.33 %`** (`21.3257 %`) | `19.52 %` | `20.22 %` | `38.93 %` |
| **`2`** | **Talón Virgen Apurado tras 2 Mus** (`drawPile`) | `1 307` | `5.90` | `0.08 %` | **`24.75 %`** (`24.7506 %`) | `19.20 %` | `19.84 %` | `36.21 %` |
| **`3`** | **Mazo tras Barajeo del Postre** (`drawPile`) | `38` | `10.03` | **`52.63 %`** | **`5.25 %`** (`5.2493 %`) | **`23.88 %`** | `17.06 %` | **`53.81 %`** |
| `1` | *Montón de Descartes en Centro* (`previousDiscards`) | `8 560` | `10.23` | `0.00 %` | **`0.08 %`** (`0.0765 %`) | `20.96 %` | `13.18 %` | **`65.79 %`** |
| `2` | *Montón de Descartes en Centro* (`previousDiscards`) | `1 314` | `18.13` | `0.08 %` | **`0.27 %`** (`0.2729 %`) | `21.89 %` | `16.34 %` | **`61.50 %`** |
| `3` | *Montón de Descartes en Centro* (`previousDiscards`) | `43` | `15.14` | `46.51 %` | **`0.46 %`** (`0.4608 %`) | `18.74 %` | `21.97 %` | **`58.83 %`** |

#### Tabla 2.3B — Réplica Exacta del Fenómeno en `4 Reyes` (`20 000` repartos)

| Vuelta (`round`) | Zona Física de la Mesa | Muestras | Tamaño Medio | `% Reciclado` | **`% Reyes` (`12`)** | `% Pitos` (`1`) | `% Figuras` (`10/11`) | `% Medias` (`4..7`) |
| :-: | :--- | ---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`0`** | **Talón Virgen Inicial** (`drawPile`) | `20 000` | `24.00` | `0.00 %` | **`9.99 %`** | `10.05 %` | `20.01 %` | `39.95 %` |
| **`1`** | **Talón Virgen tras 1 Mus** (`drawPile`) | `12 198` | `14.09` | `0.00 %` | **`10.77 %`** | `9.72 %` | `20.31 %` | `39.74 %` |
| **`2`** | **Talón Virgen tras 2 Mus** (`drawPile`) | `3 479` | `7.52` | `0.00 %` | **`13.02 %`** | `8.84 %` | `20.99 %` | `38.25 %` |
| **`3`** | **Talón al Borde del Reciclado** (`drawPile`) | `415` | `4.40` | `4.82 %` | **`12.61 %`** | `6.74 %` | `18.59 %` | `40.79 %` |
| `1..2` | *Montón de Descartes* (`previousDiscards`) | `12 198 -> 3 480` | `9.91 -> 16.49` | `0.00 %` | **`0.01 %`–`0.02 %`** | `0.02 %`–`0.03 %` | `1.01 %`–`2.54 %` | **`65.17 %`–`64.68 %`** |

```mermaid
xychart-beta
    title "Ley en Dos Fases del Mazo en 8 Reyes: Compresion Virgen vs Precipicio de Reciclado"
    x-axis ["Vuelta 0 (24 naipes)", "Vuelta 1 (13.8 naipes)", "Vuelta 2 (5.9 naipes)", "Vuelta 3 Reciclada"]
    y-axis "Densidad en el Talon de Robo (%)" 0 --> 60
    line "Cerdos en Talon (%)" [19.99, 21.33, 24.75, 5.25]
    line "Cartas Medias 4..7 en Talon (%)" [40.05, 38.93, 36.21, 53.81]
    line "Pitos en Talon (%)" [19.96, 19.52, 19.20, 23.88]
```

#### Cómo Explotar en Vivo las Dos Fases Físicas del Mazo

1. **Fase I — La Compresión del Talón Virgen (`Vueltas 0 -> 1 -> 2`, antes de barajar descartes):**
   - Mientras el Postre sigue repartiendo del **mazo original posado sobre el paño** (`24 -> 13.78 -> 5.90` cartas), la concentración de Cerdos **NO baja: ¡SUBE del `19.99 %` al `21.33 %` y hasta el `24.75 %` en `8 Reyes` (`9.99 % -> 13.02 %` en `4 Reyes`)!**
   - *¿De dónde sale esta magia matemática?* Del **sesgo de supervivencia de cuatro votos de `"MUS"`**: cuando las `16` primeras cartas repartidas absorbieron muchos Cerdos, alguien ligó `31`, `Duples` o tres Cerdos y cortó en la vuelta `0` (`57.20 %` de las manos en `8R`). Por tanto, siempre que los cuatro jugadores piden Mus, las `16` cartas de sus manos tenían **déficit de Cerdos** y el talón virgen de `24` cartas quedó **sobrecargado de Cerdos** (casi **`1` de cada `4` cartas** en la vuelta `2`). Entretanto, el montón de descartes acumula **`65.79 %` de morralla `4..7`**, un `20.96 %` de Pitos sueltos desechados en `8 Reyes`, y **menos del `0.3 %` de Cerdos** (`0.08 %` en vuelta `1` y `0.27 %` en vuelta `2`; prácticamente `0.01 %` en `4 Reyes`, porque nadie tira jamás un Rey).
   - **Acción humana en Fase I:** Mientras quede talón virgen sin barajar los descartes, **sé valiente buscando Cerdos a 1 o 3 cartas**: el mazo está más rico en Reyes que al empezar la mano.

2. **Fase II — El Precipicio del Barajeo de Descartes (`Vuelta 2 -> 3`, cuando el Postre recoge el centro):**
   - En el instante físico en que al Postre se le acaban las `~5.9` últimas cartas del mazo virgen y **recoge con las manos las `~18.1` cartas tiradas al centro para barajarlas y seguir dando**, la composición del mazo sufre un **desplome instantáneo del `-78.8 %` en la densidad de Cerdos: cae en picado del `24.75 %` al `5.25 %`** (`-78.79 %`), mientras la basura `4..7` salta al **`53.81 %`** y los Pitos reciclados suben al **`23.88 %`**! (Nota para el jugador atento en mesa: quien habla primero en ese descarte aún roba las últimas `2..5` joyas del talón virgen al `24.75 %` de Cerdos; quienes roban detrás, tras el barajeo, tragan directamente del desierto reciclado al `5.25 %`).
   - **Acción humana en Fase II:** En cuanto veas al Postre recoger y barajar los descartes, **queda terminantemente prohibido romper jugadas hechas o tirar cartas esperando robar Cerdos**: prácticamente los `8` Cerdos ya están secuestrados en las cuatro manos de la mesa. A partir de ese barajeo:
     - **Al cortar:** Corta más ligero si ya tienes dos Cerdos o Juego hecho, porque el mazo reciclado casi no da Reyes; y si buscas robar tras el barajeo, **ancla para Chica (`Pitos` al `23.88 %`) o Pares bajos**, nunca para Grande.

#### Tabla 2.3C — Escalada de Monstruos en Mesa según la Vuelta en que se Corta el Mus (`cutHandsByRound`)

| Modalidad | Vuelta del Corte | `% de Todas las Manos` | **`% Mesas con al menos una 31`** | `% 31` por Asiento | `% Juego` por Asiento | `% Duples` por Asiento | **`% Medias` por Asiento** | **`% 3+ Cerdos` por Asiento** |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`8 Reyes`** | **Vuelta `0`** *(sin descarte)* | `57.20 %` (`11 440`) | **`56.97 %`** | `16.23 %` | `35.03 %` | `6.64 %` | **`6.99 %`** | **`3.46 %`** |
| **`8 Reyes`** | **Vuelta `1`** *(1 descarte)* | `36.23 %` (`7 246`) | **`62.23 %`** | `20.01 %` | `51.99 %` | `8.56 %` | **`13.20 %`** | **`8.37 %`** |
| **`8 Reyes`** | **Vuelta `2+`** *(2 o más descartes)* | `6.57 %` (`1 314`) | **`65.83 %`** | **`22.70 %`** | **`64.38 %`** | **`11.42 %`** | **`20.87 %`** | **`15.96 %`** |
| **`4 Reyes`** | **Vuelta `0`** *(sin descarte)* | `39.01 %` (`7 802`) | **`32.43 %`** | `8.44 %` | `23.66 %` | `4.49 %` | `2.43 %` | `0.36 %` |
| **`4 Reyes`** | **Vuelta `1`** *(1 descarte)* | `43.59 %` (`8 718`) | **`44.09 %`** | `12.40 %` | `35.48 %` | `3.36 %` | `3.63 %` | `0.51 %` |
| **`4 Reyes`** | **Vuelta `2+`** *(2 o más descartes)* | `17.40 %` (`3 480`) | **`61.64 %`** | **`19.51 %`** | **`45.99 %`** | `4.20 %` | `3.85 %` | `0.41 %` |

> [!WARNING]
> **Aviso de Supervivencia tras Dos o Más Vueltas de Mus (`Vuelta 2+`):** Cuando una mano de **`8 Reyes`** se corta tras dos o más descartes, **dos de cada tres jugadores en la mesa llevan Juego (`64.38 %`)**, **uno de cada cinco asientos sostiene Medias (`20.87 %`, el triple que de mano)**, **uno de cada seis esconde tres o cuatro Cerdos (`15.96 %`, `4.6` veces más que en vuelta `0`)** y en el **`65.83 %` de las mesas hay al menos una `31`** (y en **`4 Reyes`**, las mesas con `31` casi se duplican del `32.43 %` al **`61.64 %`**). Tras dos Muses, tu par simple, tus dos Cerdos pelados y tu Juego de `35` han perdido la mitad de su valor defensivo: **juega los envites rivales con respeto máximo**.

---

**Siguiente lectura recomendada:** Pasa ahora al **[Tomo II — Sinergia Total con el Compañero, Señas, Silencio de Mano y Playbook de Caza](./02_SINERGIA_PAREJA_Y_SENAS.md)** para aprender a transformar tus `4` cartas individuales en una máquina coordinada de `8` cartas, o consulta las tablas de equidad por lance en el **[Tomo III](./03_ATAQUE_DEFENSA_Y_LECTURA_RIVAL.md)** y la matemática de cierre en el **[Tomo IV](./04_FINAL_DE_JUEGO_PARA_SALIRSE.md)**.
