# Tomo IV — Matemática Exacta del Final de Juego y Manual Quirúrgico de *"Para Salirse"* (`Bloque 7`)

**Navegación de la Colección:** [Índice Maestro](./GUIA_MAESTRA_MUS_OPTIMO.md) · [Tomo I: Corte, Descarte y Mazo](./01_CORTE_DESCARTE_Y_MAZO.md) · [Tomo II: Sinergia de Pareja y Señas](./02_SINERGIA_PAREJA_Y_SENAS.md) · [Tomo III: Ataque, Defensa y Lectura Rival](./03_ATAQUE_DEFENSA_Y_LECTURA_RIVAL.md) · **Tomo IV: Final de Juego y Para Salirse**  
**Referencia Técnica del Motor:** [Tratado Empírico de EXTREMA](../domain/ANALISIS_ESTRATEGICO_MUS_EXTREMA.md)  
**Base Empírica Verificada:** Programación dinámica exacta $W _ {40}(s, o)$ y $W _ {30}(s, o)$ · `136 563` órdagos auditados en el *holdout* · `10` problemas tácticos certificados de `block8_paraSalirseTacticalPuzzles`.

---

## Introducción: La Frontera Absorbente del *«¡Fuera!»*

Durante los primeros veinte tantos de un juego, pensar en «valor esperado en piedras» funciona razonablemente bien: ganar `4` piedras vale aproximadamente el doble que ganar `2`. Pero en el instante en que cualquiera de las dos parejas divisa la orilla de las **`35` piedras** (o `25` en juegos a `30`), la aritmética lineal salta en pedazos.

En el reglamento oficial del Mus, el tanteo posee una **frontera absorbente instantánea**: en cuanto una pareja suma la piedra `40` (o `30`), canta ***«¡Fuera!»*** y el juego concluye en ese mismo milisegundo, **anulando todos los lances pendientes de cobro**. De esa única regla brotan tres distorsiones que separan al maestro del aficionado:

1. **Utilidad marginal nula por encima de `40`:** Estando `38–36`, ganar `2` piedras (`40 = 100 %`) vale **exactamente lo mismo** que ganar `15` piedras (`40 = 100 %`). Arriesgar piedras de más no compra nada cuando ganas, pero regala el partido cuando pierdes.
2. **Muerte súbita en vivo por Dejada:** Todo `No quiero` se apunta **en el acto**, antes de seguir jugando el resto de la mano. Si el rival está en `39` (o en `38` tras un envite previo de `2`), decir `No quiero` como último defensor equivale al `100 %` de derrota inmediata.
3. **El Orden Sagrado de Liquidación al Cierre:** Al terminar las apuestas del cuarto lance, las piedras pendientes no se suman de golpe, sino en cascada estricta: **Grande → Chica → Pares → Juego / Punto**. Un *Barco* de cuatro Cerdos en Mano o unos *Duples* sin oposición cobran **antes** de que nadie pueda enseñar su `31` en `JUEGO`.

Este cuarto tomo entrega las tablas completas de probabilidad de victoria $W _ {40}$ y $W _ {30}$, el valor real en puntos porcentuales de cada piedra de dejada, los umbrales asimétricos de pago y de `Órdago`, y la disección jugada por jugada de los **10 Problemas Tácticos Maestros (`P01..P10`)**.

---

## 7.1 Mapa de Calor Exacto de Probabilidad de Ganar el Juego ( $W _ {40}$ y $W _ {30}$ )

En `extreme-game-equity.ts`, `EXTREMA` resuelve mediante programación dinámica retrógrada la probabilidad exacta $W _ T(s, o)$ de alcanzar antes $T \in \lbrace 40, 30 \rbrace$ desde cualquier marcador $(s, o)$ bajo el núcleo empírico simétrico de cobro por evento $\mathcal{K} = \lbrace (1, 0.40), (2, 0.24), (3, 0.15), (4, 0.09), (5, 0.05), (6, 0.03), (8, 0.02), (40, 0.02) \rbrace$:


$$
W _ T(s, o) = \begin{cases} 1 & \text{si } s \ge T \land o < T, \\ 0 & \text{si } o \ge T \land s < T, \\ 0.50 & \text{si } s = o, \\ \displaystyle\sum _ {(d, p) \in \mathcal{K}} \frac{p}{2}\Big[W _ T\big(\min(T, s + d), o\big) + W _ T\big(s, \min(T, o + d)\big)\Big] & \text{si } s \ne o \text{ y } s, o < T. \end{cases}
$$



### Tabla 7.1A — Matriz Exacta $W _ {40}(s _ {\text{propio}}, s _ {\text{rival}})$ en Porcentaje (`40` Piedras / `8` Amarracos, `13 x 13`)

*(Filas = piedras propias $s$; Columnas = piedras rivales $o$. Valores expresados en `%` exacto a dos decimales a partir de `matrix40`)*

| $s \backslash o$ | **`0`** | **`10`** | **`15`** | **`20`** | **`25`** | **`30`** | **`32`** | **`34`** | **`35`** | **`36`** | **`37`** | **`38`** | **`39`** |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`0`** | `50.00` | `34.56` | `26.78` | `19.79` | `13.96` | `9.21` | `7.51` | `5.89` | `5.09` | `4.30` | `3.51` | `2.74` | `1.96` |
| **`10`** | `65.44` | `50.00` | `39.93` | `29.33` | `19.45` | `11.42` | `8.81` | `6.56` | `5.53` | `4.57` | `3.66` | `2.81` | `1.99` |
| **`15`** | `73.22` | `60.07` | `50.00` | `38.08` | `25.65` | `14.58` | `10.90` | `7.77` | `6.39` | `5.14` | `4.01` | `2.99` | `2.06` |
| **`20`** | `80.21` | `70.67` | `61.92` | `50.00` | `35.60` | `20.78` | `15.40` | `10.67` | `8.58` | `6.69` | `5.02` | `3.58` | `2.32` |
| **`25`** | `86.04` | `80.55` | `74.35` | `64.40` | `50.00` | `31.98` | `24.43` | `17.24` | `13.88` | `10.76` | `7.93` | `5.44` | `3.30` |
| **`30`** | `90.79` | `88.58` | `85.42` | `79.22` | `68.02` | `50.00` | `40.80` | `30.95` | `25.85` | `20.78` | `15.86` | `11.21` | `6.90` |
| **`32`** | `92.49` | `91.19` | `89.10` | `84.60` | `75.57` | `59.20` | `50.00` | `39.57` | `33.87` | `27.99` | `22.05` | `16.22` | `10.53` |
| **`34`** | `94.11` | `93.44` | `92.23` | `89.33` | `82.76` | `69.05` | `60.43` | `50.00` | `43.93` | `37.39` | `30.49` | `23.38` | `16.04` |
| **`35`** | `94.91` | `94.47` | `93.61` | `91.42` | `86.12` | `74.15` | `66.13` | `56.07` | `50.00` | `43.29` | `36.04` | `28.36` | `20.18` |
| **`36`** | `95.70` | `95.43` | `94.86` | `93.31` | `89.24` | `79.22` | `72.01` | `62.61` | `56.71` | `50.00` | `42.54` | `34.41` | `25.45` |
| **`37`** | `96.49` | `96.34` | `95.99` | `94.98` | `92.07` | `84.14` | `77.95` | `69.51` | `63.96` | `57.46` | `50.00` | `41.60` | `32.00` |
| **`38`** | `97.26` | `97.19` | `97.01` | `96.42` | `94.56` | `88.79` | `83.78` | `76.62` | `71.64` | `65.59` | `58.40` | `50.00` | `40.00` |
| **`39`** | `98.04` | `98.01` | `97.94` | `97.68` | `96.70` | `93.10` | `89.47` | `83.96` | `79.82` | `74.55` | `68.00` | `60.00` | `50.00` |

---

### Tabla 7.1B — Matriz Exacta $W _ {30}(s _ {\text{propio}}, s _ {\text{rival}})$ en Porcentaje (`30` Piedras / `6` Amarracos, `12 x 12`)

*(Filas = piedras propias $s$; Columnas = piedras rivales $o$. Valores expresados en `%` exacto a partir de `matrix30`)*

| $s \backslash o$ | **`0`** | **`5`** | **`10`** | **`15`** | **`20`** | **`22`** | **`24`** | **`25`** | **`26`** | **`27`** | **`28`** | **`29`** |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`0`** | `50.00` | `39.93` | `29.33` | `19.45` | `11.42` | `8.81` | `6.56` | `5.53` | `4.57` | `3.66` | `2.81` | `1.99` |
| **`5`** | `60.07` | `50.00` | `38.08` | `25.65` | `14.58` | `10.90` | `7.77` | `6.39` | `5.14` | `4.01` | `2.99` | `2.06` |
| **`10`** | `70.67` | `61.92` | `50.00` | `35.60` | `20.78` | `15.40` | `10.67` | `8.58` | `6.69` | `5.02` | `3.58` | `2.32` |
| **`15`** | `80.55` | `74.35` | `64.40` | `50.00` | `31.98` | `24.43` | `17.24` | `13.88` | `10.76` | `7.93` | `5.44` | `3.30` |
| **`20`** | `88.58` | `85.42` | `79.22` | `68.02` | `50.00` | `40.80` | `30.95` | `25.85` | `20.78` | `15.86` | `11.21` | `6.90` |
| **`22`** | `91.19` | `89.10` | `84.60` | `75.57` | `59.20` | `50.00` | `39.57` | `33.87` | `27.99` | `22.05` | `16.22` | `10.53` |
| **`24`** | `93.44` | `92.23` | `89.33` | `82.76` | `69.05` | `60.43` | `50.00` | `43.93` | `37.39` | `30.49` | `23.38` | `16.04` |
| **`25`** | `94.47` | `93.61` | `91.42` | `86.12` | `74.15` | `66.13` | `56.07` | `50.00` | `43.29` | `36.04` | `28.36` | `20.18` |
| **`26`** | `95.43` | `94.86` | `93.31` | `89.24` | `79.22` | `72.01` | `62.61` | `56.71` | `50.00` | `42.54` | `34.41` | `25.45` |
| **`27`** | `96.34` | `95.99` | `94.98` | `92.07` | `84.14` | `77.95` | `69.51` | `63.96` | `57.46` | `50.00` | `41.60` | `32.00` |
| **`28`** | `97.19` | `97.01` | `96.42` | `94.56` | `88.79` | `83.78` | `76.62` | `71.64` | `65.59` | `58.40` | `50.00` | `40.00` |
| **`29`** | `98.01` | `97.94` | `97.68` | `96.70` | `93.10` | `89.47` | `83.96` | `79.82` | `74.55` | `68.00` | `60.00` | `50.00` |

> [!NOTE]
> **Invariancia por Distancia a Meta ( $T - s$ ):** Observa que toda celda $W _ {30}(s, o)$ coincide exactamente con $W _ {40}(s + 10, o + 10)$ (`W_{30}(0, 0) = W_{40}(10, 10) = 50.00 %`, `W_{30}(15, 20) = W_{40}(25, 30) = 31.98 %`, `W_{30}(28, 29) = W_{40}(38, 39) = 40.00 %`). Jugar una vaca a `30` piedras equivale matemáticamente a **empezar todos los juegos ya en `10–10` de una partida a `40`**, suprimiendo el tercio inicial de tanteo. Por eso `EXTREMA` evoluciona `score30TempoScale = 1.1398`, acelerando un `+13.98 %` el corte en Mano y la coordinación de cierre desde la primera mano.

---

### 7.2 El Valor Real de `1` Sola Piedra de Dejada según el Marcador

¿Cuánto cuesta realmente decir *«No quiero»* o cuánto vale robar `+1` piedra en Postre? En `0–0` a `40` piedras, la diferencia entre robar `+1` (`1–0`, `51.43 %`) y conceder `-1` (`0–1`, `48.57 %`) es un suave vaivén de **`2.87` puntos porcentuales**. En `35–35`, esa misma piedra mueve **`13.41` puntos porcentuales** (casi `5 veces` más!). En `38–38`, mueve **`20.00` puntos porcentuales** (`60.00 %` frente a `40.00 %`). Y en `39–39`, una sola piedra de dejada vale **el `100.00 %` del juego**.

#### Tabla 7.2 — Inflación No Lineal del Valor de `1` Piedra de Dejada (`marginalStoneValue40` y `marginalStoneValue30`)

| Tanteo Meta | Marcador Actual (`s-o`) | $W _ T(s, o)$ Base (`%`) | Ganancia de Robar `+1` Dejada (`pp`) | Coste de Ceder `-1` Dejada (`pp`) | **Oscilación Total Robar vs Ceder (`pp`)** | Lectura Táctica de Mesa |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`40`** | **`0–0`** | `50.00 %` | `+1.4334 pp` | `-1.4334 pp` | **`2.87 pp`** (`2.8668`) | Fase lineal: jamás pagues dudoso; `-1.43 pp` es calderilla. |
| **`40`** | **`15–15`** | `50.00 %` | `+2.2667 pp` | `-2.2667 pp` | **`4.53 pp`** (`4.5334`) | Cada dejada ya pesa `+58 %` más que al inicio del juego. |
| **`40`** | **`25–25`** | `50.00 %` | `+3.3838 pp` | `-3.3838 pp` | **`6.77 pp`** (`6.7676`) | Ecuador tenso: robar dos dejadas en una mano vale `+6.8 pp`. |
| **`40`** | **`30–30`** | `50.00 %` | `+4.4491 pp` | `-4.4491 pp` | **`8.90 pp`** (`8.8982`) | Entrada en zona pre-cierre (`2 amarracos` restantes). |
| **`40`** | **`34–34`** | `50.00 %` | `+6.0668 pp` | `-6.0668 pp` | **`12.13 pp`** (`12.1335`) | Umbral de `6` piedras: cada dejada cuadruplica su valor inicial. |
| **`40`** | **`35–35`** | `50.00 %` | `+6.7061 pp` | `-6.7061 pp` | **`13.41 pp`** (`13.4122`) | Entrada oficial en ***Para salirse*** (`5` piedras a meta). |
| **`40`** | **`36–36`** | `50.00 %` | `+7.4560 pp` | `-7.4560 pp` | **`14.91 pp`** (`14.9120`) | Cada robo coloca a tu pareja a un solo `Juego` limpio de salir. |
| **`40`** | **`37–37`** | `50.00 %` | `+8.4000 pp` | `-8.4000 pp` | **`16.80 pp`** (`16.8000`) | Tres piedras a meta: máxima alerta a los Pares y `31`. |
| **`40`** | **`38–38`** | `50.00 %` | `+10.0000 pp` | `-10.0000 pp` | **`20.00 pp`** (`20.0000`) | Un simple `Envido 2` querido decide el `100 %`; la dejada vale `20 pp`. |
| **`40`** | **`39–39`** | `50.00 %` | **`+50.0000 pp`** | **`-50.0000 pp`** | **`100.00 pp`** (`100.0000`) | **Muerte súbita pura:** prohibido `No quiero` como último defensor. |
| **`40`** | **`38–20` / `20–38`** | `96.42 % / 3.58 %` | `+1.2541 / +0.2240 pp` | `-0.2240 / -1.2541 pp` | **`1.48 pp`** (`1.4780`) | **Asimetría `5.6 : 1`:** al líder en `38`, ceder `-1` le cuesta solo `-0.22 pp`, pero cobrar `+1` (`39`) le acerca `+1.25 pp` al cierre! |
| **`40`** | **`39–35` / `35–39`** | `79.82 % / 20.18 %` | **`+20.1800 / +5.2700 pp`** | **`-5.2700 / -20.1800 pp`** | **`25.45 pp`** (`25.4500`) | En `39–35`, robar `+1` cierra el juego (`+20.18 pp`), mientras ceder `-1` (`39–36`) solo cuesta `-5.27 pp`. |
| **`30`** | **`0–0`** | `50.00 %` | `+1.9222 pp` | `-1.9222 pp` | **`3.84 pp`** (`3.8443`) | En juegos a `30`, ya la primera piedra vale `+34 %` más que a `40`. |
| **`30`** | **`15–15` / `24–24` / `26–26`** | `50.00 %` | `+3.38 / +6.07 / +7.46 pp` | `-3.38 / -6.07 / -7.46 pp` | **`6.77 / 12.13 / 14.91 pp`** | Curva acelerada idéntica a `25–25`, `34–34` y `36–36` sobre `40`. |
| **`30`** | **`27–27` / `28–28` / `29–29`** | `50.00 %` | `+8.40 / +10.00 / +50.00 pp` | `-8.40 / -10.00 / -50.00 pp` | **`16.80 / 20.00 / 100.00 pp`** | Cierre explosivo en el sexto amarraco. |
| **`30`** | **`28–15` / `15–28`** | `94.56 % / 5.44 %` | `+2.1448 / +0.7066 pp` | `-0.7066 / -2.1448 pp` | **`2.85 pp`** (`2.8513`) | Asimetría `3.0 : 1` a favor de proteger la ventaja de `28` piedras. |

```mermaid
xychart-beta
    title "Inflacion del Valor de 1 Piedra de Dejada en Empates Simetricos (Partida a 40)"
    x-axis ["0-0", "15-15", "25-25", "30-30", "34-34", "35-35", "36-36", "37-37", "38-38", "39-39"]
    y-axis "Oscilacion Total Robar vs Ceder (Puntos %)" 0 --> 100
    line "Impacto en W_40 (pp)" [2.87, 4.53, 6.77, 8.90, 12.13, 13.41, 14.91, 16.80, 20.00, 100.00]
```

---

## 7.3 Fronteras Exactas de Pago y de `Órdago` según el Marcador (`asymmetricCallThresholds`)

Cuando un rival te lanza un envite o un `Órdago`, tu umbral de pago **no depende de cuántas piedras hay en el bote, sino de cuánta probabilidad de ganar el juego $W _ T$ arriesgas frente a cuánta compras**:


$$
\tau _ {\text{call}}^{\text{Markov}} = \text{clamp} _ {[0,1]}\!\left(\frac{W _ {\text{fold}} - W _ {\text{lose}}}{W _ {\text{win}} - W _ {\text{lose}}}\right), \qquad \tau _ {\text{órdago}}^{\text{Markov}} = W _ T\big(s,\ o + \max(0, d _ {\text{fold}})\big).
$$



La tabla siguiente (`asymmetricCallThresholds`) recoge los **15 marcadores canónicos** a `40` y `30` piedras, comparando el punto de equilibrio Markoviano puro con los umbrales efectivos exactos de `EXTREMA`:

### Tabla 7.3 — Umbrales Asimétricos Exactos de Pago ante `Órdago`, `Envido 2`, `Envido 5` y `Reenvido`

| Marcador (`Propio-Rival`) | Meta $T$ | `Break-Even` `Órdago` (`Dej.=1` / `Dej.=2`) | **Umbral `EXTREMA` Pago `Órdago` (`Últ.`)** | `Break-Even` `Env2` Grande | **Umbral `EXTREMA` `Env2` (`Últ.` / `1.º` Def.)** | `Break-Even` `Env2` Juego (`+3/+2`) | `Break-Even` `Env5` Grande | `Break-Even` `Reenv. 2/2` |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`0–0`** | `40` | `48.57 % / 47.10 %` | **`87.31 %`** | `25.31 %` | **`39.05 %` / `50.37 %`** | `11.40 %` | `40.43 %` | `25.54 %` |
| **`20–20`** | `40` | `47.27 % / 44.46 %` | **`87.31 %`** | `25.42 %` | **`39.16 %` / `50.48 %`** | `11.47 %` | `40.53 %` | `25.68 %` |
| **`38–12`** | `40` | **`97.11 % / 97.07 %`** | **`97.00 %`** *(tope duro; `98 %` en `39`)* | **`1.48 %`** | **`15.22 %` / `26.54 %`** | `2.28 %` | `8.15 %` | `4.08 %` |
| **`38–25`** | `40` | **`93.85 % / 92.97 %`** | **`93.85 %`** | `12.51 %` | **`26.25 %` / `37.57 %`** | `14.45 %` | `45.15 %` | `26.04 %` |
| **`35–35`** | `40` | `43.29 % / 36.04 %` | **`87.31 %`** | `25.98 %` | **`39.72 %` / `51.04 %`** | `10.25 %` | `43.29 %` | `26.60 %` |
| **`36–38`** | `40` | `25.45 %` / **`0.00 %`** | **`79.71 %`** | **`50.90 %`** | **`64.64 %` / `75.96 %`** | **`0.00 %`** | `25.45 %` | **`0.00 %`** |
| **`38–36`** | `40` | `58.40 % / 50.00 %` | **`87.31 %`** | `16.80 %` | **`30.54 %` / `41.86 %`** | `40.00 %` | `58.40 %` | `50.00 %` |
| **`39–37`** | `40` | `60.00 % / 50.00 %` | **`87.31 %`** | `20.00 %` | **`33.74 %` / `45.06 %`** | **`0.00 %`** | `60.00 %` | `50.00 %` |
| **`37–39`** | `40` | **`0.00 % / 0.00 %`** | **`1.00 %` (Forzado)** | **`0.00 %`** | **`1.00 %` / `25.06 %`** | **`0.00 %`** | **`0.00 %`** | **`0.00 %`** |
| **`39–39`** | `40` | **`0.00 % / 0.00 %`** | **`1.00 %` (Forzado)** | **`0.00 %`** | **`1.00 %` / `25.06 %`** | **`0.00 %`** | **`0.00 %`** | **`0.00 %`** |
| **`15–38`** | `40` | **`2.06 % / 0.00 %`** | **`62.87 %`** | **`65.41 %`** | **`79.15 %` / `90.47 %`** | **`0.00 %`** | `57.55 %` | **`0.00 %`** |
| **`28–28`** | `30` | `40.00 %` / **`0.00 %`** | **`87.31 %`** | `40.00 %` | **`53.74 %` / `65.06 %`** | **`0.00 %`** | `40.00 %` | **`0.00 %`** |
| **`28–15`** | `30` | **`93.85 % / 92.97 %`** | **`93.85 %`** | `12.51 %` | **`26.25 %` / `37.57 %`** | `14.45 %` | `45.15 %` | `26.04 %` |
| **`15–28`** | `30` | **`3.30 % / 0.00 %`** | **`63.77 %`** | `46.93 %` | **`60.67 %` / `71.99 %`** | **`0.00 %`** | `29.42 %` | **`0.00 %`** |
| **`29–29`** | `30` | **`0.00 % / 0.00 %`** | **`1.00 %` (Forzado)** | **`0.00 %`** | **`1.00 %` / `25.06 %`** | **`0.00 %`** | **`0.00 %`** | **`0.00 %`** |

### Tres Joyas Contra-Intuitivas que Debes Dominar en la Tabla 7.3

1. **La Ley del Líder Escapado (`38–12` y `39–12`):** Si ganas **`38–12`**, decir `No quiero` a un `Órdago` deja el marcador `38–13`, donde conservas un **`97.11 %`** exacto de ganar el juego (`97.98 %`–`98.04 %` si estás en `39`). En consecuencia, para aceptar un `Órdago` en `38–12` necesitas **`>= 97.11 %` de probabilidad posterior de ganar el lance** (`97.00 %` tope operativo de `EXTREMA`), lo que te obliga a **foldear hasta un `31` en Postre**! En cambio, ante un `Envido 2` barato en `38–12`, ocurre **justo lo contrario**: tu umbral cae al **`15.22 %`** (`1.48 %` Markoviano), porque ganar esas `2` piedras cierra el juego en el acto (`40–12 = 100 %`) mientras perderlas apenas te mueve de `97.14 %` a `97.07 %`!
2. **La Paradoja del Perdedor Desesperado (`15–38`):** Muchos jugadores que pierden `15–38` pagan alegremente cualquier `Envido 2` rival «para intentar recortar». ¡Suicidio matemático! Mira la fila `15–38`: el `break-even` para pagar un `Envido 2` en `GRANDE` se dispara al **`65.41 %` (`79.15 %` en `EXTREMA`)**, mientras que el umbral para pagar un `Órdago` cae al **`62.87 %`** (`2.06 %` Markoviano). ¿Por qué? Porque en `15–38`, perder un `Envido 2` **te mata en el acto (`38 + 2 = 40 ¡Fuera!`, `0 %`)** exactamente igual que perder un `Órdago`, pero ganar un `Envido 2` solo te sube a `17–38` (`~3.19 %` de ganar el juego), mientras ganar un `Órdago` te da el **`100 %` del juego**! Por tanto, en `15–38` ante un `Envido 2`, o abandonas (`15–39`, vivo al `2.06 %`) esperando un lance mejor, o si tienes mano viva empujas **`Órdago`**; pagar `2` piedras con mano media es el peor negocio del Mus.
3. **Por qué `Envido 2` en `JUEGO` cae a `0.00 %` de `break-even` en `36–38` y `15–38`:** Porque cuando el rival tiene `38` piedras y ha cantado Juego, incluso si dices `No quiero` (`38 -> 39` en vivo), al llegar el recuento el rival cobrará gratis sus **`>= 2` piedras intrínsecas de Juego (`39 + 2 = 41 ¡Fuera!`)**! Como abandonar también pierde el juego al cierre (`W_fold = 0`), cualquier equidad positiva hace preferible pelear (o lanzar `Órdago` si vas por detrás).

---

## 7.4 Manual Quirúrgico de *"Para Salirse"* y los 10 Problemas Tácticos Resueltos (`P01..P10`)

Cuando el marcador entra en zona roja, no mires primero tus cartas: **lee de izquierda a derecha el reloj de liquidación**.

```mermaid
flowchart TD
    S["Inicio de Turno en Zona Para Salirse"] --> Q1{"1. ¿Decir NO_QUIERO da >=40 al rival EN VIVO? (oppScore + dejada >= T)"}
    Q1 -- "Si y socio aun habla detras (Mano muy floja)" --> D1["NO_QUIERO Tactico: Delegar defensa en el companero (P04)"]
    Q1 -- "Si y somos ULTIMO defensor (Eq > 1%)" --> D2["PROHIBIDO NO_QUIERO: Pagar QUIERO u ORDAGO forzoso (P01, P02, P03)"]
    Q1 -- "No" --> Q2{"2. ¿Ya tenemos salida 100% garantizada en un lance ANTERIOR?"}
    Q2 -- "Si (ej. Grande c/4 Cerdos o Duples de Mano)" --> D3["CONGELAR ACCION: PASO o NO_QUIERO aunque llevemos Barco o Duples (P07, P08)"]
    Q2 -- "No" --> Q3{"3. ¿Rival en >=37 se sale con >=84% en lance ANTERIOR ya jugado?"}
    Q3 -- "Si (ej. Pares rivales sin rival en 30-38)" --> D4["ORDAGO TAPON INMEDIATO con equidad moderada >=33.2% (P06)"]
    Q3 -- "No" --> Q4{"4. ¿Lideramos escapados (ej. 38-12) ante Ordago rival?"}
    Q4 -- "Si (Umbral >= 97.00%)" --> D5["NO_QUIERO de Campeon incluso con 31 de Postre (P09)"]
    Q4 -- "No" --> D6{"5. ¿Atacamos por valor?"}
    D6 -- "Rival a <=2 piedras y cañon en Grande/Chica" --> D7["ORDAGO Tapon Preventivo (P05)"]
    D6 -- "Nos faltan myRem <= 5 piedras (rival lejos)" --> D8["ENVIDO EXACTO de myRem piedras (P10)"]
```

### Tabla Resumen de los `10` Problemas Tácticos Verificados (`block8_paraSalirseTacticalPuzzles`, `8 Reyes` a `40`)

| Código | Situación y Título Táctico | Marcador (`A-B`) | Silla | Lance y Estado | Naipes Propios | `Eq Posterior` | Horizonte (`myRem / oppRem / priorMío / peligroRiv`) | **Decisión Exacta `EXTREMA`** |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`P01`** | Prohibido `No quiero` con rival en `39` (últ. def.) | `36–39` | `0` (`Mano`) | `GRANDE` (`vs Env2`) | `12-7-5-4` | `13.24 %` | `4 / 1 / 0 / 0` (`dejada Pierde = true`) | **`QUIERO`** |
| **`P02`** | Prohibido `No quiero` en `38` tras `Env2 + Reenv2` | `35–38` | `0` (`Mano`) | `CHICA` (`vs Reenv2`) | `12-7-5-1` | `11.69 %` | `5 / 2 / 0 / 0` (`dejada Pierde = true`) | **`QUIERO`** |
| **`P03`** | Defensa obligatoria de `Órdago` con rival en `39` | `34–39` | `0` (`Mano`) | `GRANDE` (`vs Órdago`) | `12-12-6-4` | `27.15 %` | `6 / 1 / 0 / 0` (`dejada Pierde = true`) | **`QUIERO`** |
| **`P04`** | Primer defensor débil delega en compañero (`36–39`) | `36–39` | `0` (`Mano`) | `GRANDE` (`vs Env2`, 1.º) | `12-7-5-4` | `8.67 %` | `4 / 1 / 0 / 0` (socio aún por hablar) | **`NO_QUIERO`** |
| **`P05`** | `Órdago` tapón preventivo en `Grande` con rival en `38` | `33–38` | `0` (`Mano`) | `GRANDE` (`NO_BET`) | `12-12-12-6` | `99.58 %` | `7 / 2 / 0 / 0` | **`ORDAGO`** |
| **`P06`** | `Órdago` desesperado en `Juego` con rival saliendo por `Pares` | `30–38` | `0` (`Mano`) | `JUEGO` (`NO_BET`) | `11-10-7-4` | `100.00 %` | `10 / 2 / 0 / 4` (`amenazaSalida = 100 %`) | **`ORDAGO`** |
| **`P07`** | `No quiero` con **Barco (`4 Cerdos`)** en `Juego` (`39–36`) | `39–36` | `0` (`Mano`) | `JUEGO` (`vs Órdago`) | `12-12-12-12` | `5.93 %` | `1 / 4 / +1 / 0` (`salidaGarantizada = true`) | **`NO_QUIERO`** |
| **`P08`** | `No quiero` en `Juego` (`38–34`) con *Duples Castellanos* | `38–34` | `0` (`Mano`) | `JUEGO` (`vs Env2`) | `12-12-11-11` | `14.73 %` | `2 / 6 / +4 / 0` (`salidaGarantizada = true`) | **`NO_QUIERO`** |
| **`P09`** | `No quiero` con **`31` de Postre** liderando **`38–12`** vs `Órdago` | `12–38` *(B=38)* | `3` (`Postre`) | `JUEGO` (`vs Órdago`) | `12-11-10-1` | `12.30 %` | `2 / 28 / 0 / 0` | **`NO_QUIERO`** |
| **`P10`** | Dimensionado exacto **`Envido 3`** para salirse en `37–34` | `37–34` | `0` (`Mano`) | `GRANDE` (`NO_BET`) | `12-12-12-1` | `99.17 %` | `3 / 6 / 0 / 0` | **`ENVIDO_3`** |

---

### Disección Magistral Caso por Caso (`P01` a `P10`)

#### `P01` — Prohibido `No quiero` con el rival en `39` siendo último defensor (`36–39`)
- **Escena:** Pierdes `36–39`. En `GRANDE`, tu compañero ya ha dicho `No quiero`, un rival envida `2` piedras y tú eres Mano con un triste Cerdo pelado (`12-7-5-4`, equidad posterior del **`13.24 %`**).
- **Error de bulto:** Decir `No quiero` por reflejo al ver un solo Cerdo.
- **Solución `EXTREMA` (`QUIERO`):** Si dices `No quiero`, el rival suma `+1` de dejada en vivo: **`39 + 1 = 40 ¡Fuera!`** (`0.00 %` de victoria). Diciendo `Quiero`, compras un **`13.24 %`** real de cazar un farol rival o empatar a un Cerdo por la Mano (`36 + 2 = 38`). Pasar de `0.00 %` a `13.24 %` es ganancia pura infinita en términos relativos.

#### `P02` — La Trampa Mortal de la Dejada Doble tras `Envido 2 + Reenvido` (`35–38`)
- **Escena:** Pierdes `35–38` (`oppRem = 2`). En `CHICA`, tu pareja abrió `Envido 2`, el rival te devuelve `Reenvido 2` (`4` piedras totales), tu socio ya se retiró y tú sostienes un único Pito alto (`12-7-5-1`, equidad posterior **`11.69 %`**).
- **Error de bulto:** Creer que abandonar cuesta `1` piedra (`38 -> 39`).
- **Solución `EXTREMA` (`QUIERO`):** Cuando ya había `2` piedras comprometidas antes del reenvite (`previousCommittedBet = 2`), decir `No quiero` entrega **las `2` piedras previas en vivo**: `38 + 2 = 40 ¡Fuera!`. `dejadaLosesGameToRival` se activa en `true` y te obliga a defender con tu **`11.69 %`**.

#### `P03` — Defensa Obligatoria de `Órdago` con Rival en `39` y Mano Viva (`34–39`)
- **Escena:** Pierdes `34–39`. El rival lanza `Órdago` directo en `GRANDE`; tu socio ya dijo `No quiero` y tú tienes dos Cerdos bajos (`12-12-6-4`, equidad posterior **`27.15 %`** frente al rango de `Órdago`).
- **Solución `EXTREMA` (`QUIERO`):** En `10–10` jamás pagarías un `Órdago` con `27.15 %` (necesitas `87.31 %`). Pero con el rival en `39`, abandonar entrega la piedra `40` en el acto (`0 %`), mientras decir `Quiero` te regala un **`27.15 %` de ganar el juego entero de golpe (`40–39 ¡Fuera!`)**.

#### `P04` — La Sutileza de Oro: Cuándo SÍ decir `No quiero` con el rival en `39` (`36–39`, Primer Defensor)
- **Escena:** Idéntico marcador (`36–39`) e idénticas cartas (`12-7-5-4`) que en `P01`, pero ahora **hablas tú primero en defensa y tu compañero sentado en la silla `2` aún NO ha respondido** (`partnerStillToDefend = true`, equidad `8.67 %`).
- **Error de aficionado:** Gritar `¡Quiero!` precipitadamente «porque están en `39` y no nos podemos ir».
- **Solución `EXTREMA` (`NO_QUIERO` de delegación):** Reglamentariamente, la pareja solo concede la dejada si **ambos** defensores dicen `No quiero`. Si tú dices `Quiero` con tu basura de `8.67 %`, **cierras la subasta en `2` piedras e impides que tu compañero (que podría llevar `3` o `4` Cerdos) meta `Órdago` para ganar el juego `40–39`**, además de aceptar tú el envite a ciegas! Al decir tú `No quiero`, delegas limpiamente la decisión final en tu compañero: si él lleva cañón reenvidará u ordagueará, y si lleva basura él mismo pagará el `Quiero` forzoso de `P01`.

> [!IMPORTANT]
> Compara juntas **`P01` (`QUIERO`)** y **`P04` (`NO_QUIERO`)** con la misma mano (`12-7-5-4`) y el mismo marcador (`36–39`): esta pareja de problemas resume toda la elegancia del juego en equipo. **El primer defensor con basura pasa el testigo; el último defensor se atrinchera hasta la muerte.**

#### `P05` — El `Órdago` Tapón Preventivo en `GRANDE` (`33–38`)
- **Escena:** Pierdes `33–38` (`oppRem = 2`). Eres Mano en `GRANDE` con tres Cerdos (`12-12-12-6`, equidad **`99.58 %`**).
- **Error pasivo:** Abrir `Envido 2` o `Envido 4` «para asegurar unas piedrecitas». Si el rival dice `No quiero`, subes a `34–38` y le dejas tres lances enteros (`CHICA`, `PARES`, `JUEGO`) para rascar `2` míseras piedras y sacarte de la mesa.
- **Solución `EXTREMA` (`ORDAGO`):** Con `oppRem <= 2` y mano dominante en `GRANDE`/`CHICA` (`>= 76.00 %`), `EXTREMA` lanza **`Órdago` directo**: o el rival acepta casi muerto al **`0.42 %`**, o dice `No quiero` bajo presión psicológica máxima sabiendo que te niegas a dejarle llegar vivo a sus Pares y su Juego.

#### `P06` — El `Órdago` Horizonte cuando el Rival ya está *«¡Fuera!»* por `PARES` (`30–38`)
- **Escena:** Pierdes `30–38` (`oppRem = 2`). Nadie de tu pareja tiene Pares, pero **los dos rivales han cantado «Pares: Sí»** (`PARES` queda `UNCONTESTED` a favor del enemigo, garantizándoles `>= 2` piedras —media esperada `4` piedras—). Llega `JUEGO` mano a mano entre tú (Mano, silla `0`) y un rival (`silla 1`), y llevas `11-10-7-4` (`31` limpia, `100 %` en Mano —y el veredicto es idéntico incluso con **`32` limpia `11-10-7-5`** donde superas de sobra el suelo del `33.18 %`!).
- **Error mortal de café:** Envidar `2` o `5` piedras en `JUEGO`. Si el rival dice `Quiero` o `No quiero`, tú **NO llegas a `40`** (`30 + 1 = 31`, o al recuento el orden sagrado liquida **primero `PARES`**, dando `38 + 2 = 40 ¡Fuera!` al rival **antes** de que tu `JUEGO` exista!).
- **Solución `EXTREMA` (`ORDAGO`):** `computeEndgameHorizon` detecta `oppThreatensEarlyExit = 100.00 %`. La **única** vía reglamentaria que puentea el orden de liquidación y adjudica el juego antes del recuento ordinario es un **`Órdago` aceptado** (o forzar el abandono si te pusiera en `40`, y aquí obliga al rival a jugarse el partido en el único lance donde tú mandas).

#### `P07` — Disciplina Suprema: Foldear un *Barco* (`4 Cerdos`) en `39–36` (`JUEGO`)
- **Escena:** Lideras **`39–36`** (`myRem = 1`). Eres Mano con **Barco (`12-12-12-12`, cuatro Cerdos = `40` de Juego)**. En la primera calle, `GRANDE` pasó sin apuestas (`PASS` = `1` piedra pendiente). Ahora en `JUEGO`, un rival lanza **`Órdago`** (`posteriorEquity = 5.93 %`, lleva `31` casi seguro).
- **Solución `EXTREMA` (`NO_QUIERO`):** ¿Por qué arriesgar el `94.07 %` de perder el juego pagando con `40` de Juego cuando **ya has ganado matemáticamente la partida**? Con cuatro Cerdos en Mano, la piedra de `GRANDE` en `Paso` es **`100 %` tuya** (`myGuaranteedPriorExit = true`). Dices `No quiero` al `Órdago` de `JUEGO`, el rival sube en vivo de `36` a `37` (`< 40`), se abre inmediatamente el recuento empezando por **`GRANDE`**, te apuntas tu piedra (`39 + 1 = 40`) y cantas ***«¡Fuera!»*** en su cara antes de llegar a `PARES` ni a `JUEGO`!

#### `P08` — Disciplina en `PARES`: Foldear *Duples Castellanos* en `JUEGO` (`38–34`)
- **Escena:** Lideras **`38–34`** (`myRem = 2`). Eres Mano con **Duples Castellanos (`12-12-11-11` = `40` de Juego)**. En `PARES`, tú y un rival teníais pares y el lance quedó en `Paso` (`1` piedra de paso + `3` intrínsecos de tus Duples = **`+4` piedras garantizadas al `100 %`** porque unos *Duples* de Cerdos en Mano son imbatibles). Llega `JUEGO` y el rival te envida `2` piedras (`posteriorEquity = 14.73 %`).
- **Solución `EXTREMA` (`NO_QUIERO`):** Abrir la puerta pagando `Quiero` con solo un `14.73 %` de equidad es absurdo cuando tu victoria ya es determinista: expones la subasta innecesariamente y regalas información sobre tu mano. Diciendo `No quiero`, el rival sube en vivo de `34` a `35`, concluye la mano, el árbitro liquida `PARES` **antes que `JUEGO`**, cobras tus `4` piedras seguras (`38 + 4 = 42`) y cierras **`40–35 ¡Fuera!`** con **`100.00 %` de certeza**.

#### `P09` — Sangre de Hielo: Foldear `31` en Postre Liderando `38–12` ante `Órdago`
- **Escena:** Tu pareja domina **`38–12`** (`TEAM_B = 38, TEAM_A = 12`). Estás en el **Postre** (`silla 3`) con ***La Ley del Mus* (`12-11-10-1` = `31`)** y un rival delantero te estampa un **`Órdago`** en `JUEGO`.
- **Error emocional:** *«¡Llevo 31, nadie tira una 31 a un órdago!»*
- **Solución `EXTREMA` (`NO_QUIERO`):** Contra un `Órdago` lanzado desde delante en `8 Reyes`, tu `31` en Postre solo gana el **`12.30 %`** de las veces (pierde contra cualquier `31` de Mano o Intermedio). Entretanto, como vimos en la Tabla 7.3, en `38–12` tu umbral de pago es **`97.11 %` (`97.00 %` operativo)**. Dices `No quiero` con una sonrisa, el rival pasa de `12` a `13` piedras, y tú conservas intacto tu **`97.11 %` de ganar el juego** en la mano siguiente.

#### `P10` — Bisturí en Mano: `Envido 3` Exacto en `37–34` con *Solomillo*
- **Escena:** Lideras **`37–34`** (`myRem = 3, oppRem = 6`). Eres Mano en `GRANDE` con ***Solomillo* (`12-12-12-1`, equidad `99.17 %`)**.
- **Error descuidado:** Cantar `Envido 5` u `Órdago` por euforia. Si por el `0.83 %` residual te topas con `3 Cerdos + Caballo` (`12-12-12-11`) o `4 Cerdos`, habrás regalado `34 + 5 = 39` (o `40`) al rival sin haber ganado nada extra por encima de `3` piedras.
- **Solución `EXTREMA` (`ENVIDO_3`):** Cuando `myRem <= 5` y la equidad supera el `74 %`, la apuesta exacta es **`myRem = 3` piedras**. Si aceptan y ganas (`94 %+`), haces **`40–34 ¡Fuera!`**; si tropiezas contra el milagro rival, el marcador queda en empate `37–37` y sigues teniendo `31` de Mano en `JUEGO` para rematar la faena.

---

**Síntesis ejecutiva lista para llevar a la partida:** Regresa ahora al **[Índice Maestro y Chuleta Ejecutiva de Bolsillo](./GUIA_MAESTRA_MUS_OPTIMO.md)** para repasar en una sola página las **15 Reglas Cuantitativas de Mesa** que condensan los cuatro tomos de la colección.
