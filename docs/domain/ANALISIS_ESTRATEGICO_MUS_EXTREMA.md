# Tratado Empírico y Teoría de Juegos de Información Imperfecta en el Mus: Anatomía de `EXTREMA` y el Gran Coliseo Estocástico

**Repositorio:** Musete (`@musete/mus-engine` · `scripts/cpu-arena/`)  
**Especificación Reglamentaria Base:** [REGLAS_MUS_ESPECIFICACION.md](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/docs/domain/REGLAS_MUS_ESPECIFICACION.md)  
**Módulos Cognitivos Auditados:** [extreme-params.ts](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/extreme-params.ts), [extreme-game-equity.ts](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/extreme-game-equity.ts), [extreme-equity-eval.ts](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/extreme-equity-eval.ts), [extreme-mus-discard.ts](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/extreme-mus-discard.ts), [extreme-betting.ts](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/extreme-betting.ts), [bot-signals.ts](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/bot-signals.ts), [public-table-memory.ts](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/public-table-memory.ts)  
**Artefactos Empíricos de Referencia:** `.artifacts/cpu-arena/{final-report,baseline-colosseum,evolution-history,best-extreme-params,holdout-evaluation,signal-caza-sweep}.json`  
**Volumen Total Simulado y Certificado:** `234 208` vacas completas sobre las $2^7 = 128$ combinaciones reglamentarias de `RoomRulesConfig` (`0` violaciones de estado oculto *Zero-Cheat*, latencia de inferencia `< 2 ms` p99).

---

## Índice General

1. [Resumen Ejecutivo y Diseño Experimental del Gran Coliseo Estocástico](#1-resumen-ejecutivo-y-diseño-experimental-del-gran-coliseo-estocástico)
2. [Anatomía Evolutiva de `EXTREMA` y Clasificación Elo Multi-Modal](#2-anatomía-evolutiva-de-extrema-y-clasificación-elo-multi-modal)
3. [El Dilema del Corte vs. Darse Mus, la Asimetría `8 Reyes` / `4 Reyes` y el *Mus Negro*](#3-el-dilema-del-corte-vs-darse-mus-la-asimetría-8-reyes--4-reyes-y-el-mus-negro)
4. [Economía Real de los Cuatro Lances (`Grande`, `Chica`, `Pares`, `Juego` y `Punto`)](#4-economía-real-de-los-cuatro-lances-grande-chica-pares-juego-y-punto)
5. [El Valor Cuantitativo de la Información: Señas Táctiles, Silencio de Mano y *Caza*](#5-el-valor-cuantitativo-de-la-información-señas-táctiles-silencio-de-mano-y-caza)
6. [Cómo la Planificación Estratégica Vence a la Suerte de las Cartas](#6-cómo-la-planificación-estratégica-vence-a-la-suerte-de-las-cartas)

---

## 1. Resumen Ejecutivo y Diseño Experimental del Gran Coliseo Estocástico

El Mus por parejas es un juego estocástico, secuencial, de suma cero entre equipos pero de información imperfecta y comunicación parcialmente observable dentro de cada pareja. A diferencia del póquer *heads-up*, donde el valor esperado lineal en fichas ( $\text{EV}$ ) aproxima bien la utilidad óptima en partidas profundas, en el Mus convergen cinco no-linealidades acopladas que invalidan las heurísticas estáticas:

1. **Geometría bimodal del mazo:** La transición entre **`8 Reyes`** (*Cerdos*, donde `3` equivale a Rey `12` y `2` equivale a **Pito** `1`) y **`4 Reyes`** altera por completo la entropía combinatoria de las `91 390` manos posibles ( $\binom{40}{4}$ ), duplicando o reduciendo a la mitad la frecuencia de `PUNTO`, `PARES` y `JUEGO`.
2. **Desempate posicional determinista (`Orden(M)`):** En igualdad de jugada gana siempre el jugador más cercano a la **Mano**, convirtiendo la decisión de cortar el Mus (especialmente en *Mus corrido y sin señas*) en una subasta por los derechos de propiedad posicional de la ronda.
3. **Frontera absorbente secuencial (*«¡Fuera!»*):** El juego concluye en el instante exacto en que una pareja alcanza `40` o `30` piedras —ya sea por el cobro en vivo de una **Dejada** (`NO_QUIERO`) o durante la liquidación ordenada `GRANDE -> CHICA -> PARES -> JUEGO/PUNTO`—, anulando cualquier jugada monstruosa pendiente en lances posteriores.
4. **Canal ruidoso y vulnerable de señas:** Emitir una seña coordina descartes y envites con el compañero, pero se expone a dos intentos independientes de intercepción (*caza*) por parte de los rivales.
5. **Heterogeneidad conductual en mesa:** Una estrategia maestra no solo debe imponerse en duelos simétricos `2 contra 2`, sino compensar dinámicamente los excesos de un compañero temerario (`FAROLERO`) o pasivo (`PRUDENTE`).

Para resolver este problema sin recurrir jamás a información oculta (respetando de forma estricta la frontera anti-trampas `projectPlayerView`), se construyó la infraestructura paralela del **Gran Coliseo Estocástico** ([train-extreme-cpu.mjs](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/scripts/train-extreme-cpu.mjs)) y se diseñó la 5.ª CPU de élite **`EXTREMA`**, enfrentándola a los cuatro perfiles preexistentes del motor: **`OPTIMA`** (*Maestra*), **`ESTANDAR`** (*Formal*), **`PRUDENTE`** (*Piedrera*) y **`FAROLERO`** (*Bravucona*).

### 1.1 Contabilidad Exacta del Volumen Experimental (`234 208` Vacas sobre `128` Reglamentos)

El espacio de configuración de sala `RoomRulesConfig` posee exactamente $2^7 = 128$ regímenes reglamentarios distintos generados por el producto cartesiano de sus siete dimensiones binarias ([domain-randomizer.mjs](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/scripts/cpu-arena/domain-randomizer.mjs)):


$$
\mathcal{R} = \lbrace \text{8 Reyes}, \text{4 Reyes} \rbrace \times \lbrace 40, 30 \rbrace \times \lbrace 3, 5 \rbrace \times \lbrace \text{Táctil}, \text{Físico} \rbrace \times \lbrace \text{Corrido} _ {1/0} \rbrace \times \lbrace \text{Rebonita} _ {1/0} \rbrace \times \lbrace \text{Perete} _ {1/0} \rbrace
$$



El protocolo completo de experimentación se ejecutó sobre `20` hilos paralelos (`node:worker_threads`) a un caudal sostenido de **`155` vacas/s** (`6 530` manos/s en la sonda de calentamiento), totalizando **`234 208` vacas** entre el ciclo maestro de calibración evolutiva (`--mode=all`, `193 504` vacas) y la pasada íntegra de certificación post-congelación (`--mode=evaluate`, `40 704` vacas / `1 732 476` manos en `97.93 s`) tras fijar `CALIBRATED_EXTREME_PARAMS` en el código fuente:

| Fase Experimental | Identificador de Artefacto | Semilla Maestra (Hex / Int32) | Prefijo Bits `[31:30]` | Vacas por Ejecución | Ejecuciones Auditadas | Total Acumulado de Vacas | Manos por Ejecución | Reglamentos Cubiertos |
| :--- | :--- | :--- | :---: | ---: | :---: | ---: | ---: | :---: |
| **Sonda de Calibración de Hilos** | `warmupBenchmark` | Sub-semilla `0x55a308d3` | `01` | `256` | `2` (`all` + `eval`) | **`512`** | `10 805` | `16` estratos |
| **Coliseo Base 4-CPUs** | `baseline-colosseum.json` | `0x143f6a88` (`339 700 360`) | `00` | `12 000` | `1` | **`12 000`** | `549 375` | `128 / 128` |
| **Evolución `Sep-CEM` + *Runoff*** | `evolution-history.json` | `0x55a308d3` (`1 436 747 987`) | `01` | `140 800` | `1` | **`140 800`** | `~6 015 000` | `128 / 128` |
| **Evaluación *Holdout* 5-CPUs** | `holdout-evaluation.json` | `0x93198a2e` (`2 467 924 526`) | `10` | `29 184` | `2` (`all` + `eval`) | **`58 368`** | `1 246 538` | `128 / 128` |
| **Barrido de Señas y *Caza* (8 ptos.)** | `signal-caza-sweep.json` | `0xd3707344` (`3 547 362 116`) | `11` | `11 264` | `2` (`all` + `eval`) | **`22 528`** | `475 133` | `128 / 128` |
| **TOTAL AUDITADO** | `final-report.json` | **4 Dominios Ortogonales** | **`00..11`** | **`193 504` / `40 704`** | **Ciclo Completo** | **`234 208`** | **`> 10 000 000`** | **`128 / 128`** |

Dentro de las `140 800` vacas de `SEP_CEM_EVOLUTION` (`321.81 s`), `136 192` vacas corresponden a las `14` generaciones con *Racing* en dos etapas (`21` candidatos $\times 8$ pares espejo $\times 16$ estratos $\times 2$ vacas $= 5 376$ vacas en Etapa 1 por generación, más `8` o `9` élites $\times 16$ pares adicionales $\times 16$ estratos $\times 2$ vacas en Etapa 2) y las `4 608` vacas restantes corresponden al desempate final de alta precisión (`48` pares espejo $\times 16$ estratos $\times 2 = 1 536$ vacas por candidato $\times 3$ finalistas).

### 1.2 Matemática de las Vacas Espejo Pareadas (*Common Random Numbers*) y Cero Fuga Muestral

En un juego donde una racha de `31` o `Duples` puede decantar un juego aislado, evaluar candidatos con semillas independientes infla artificialmente el error estándar. El Coliseo implementa **Vacas Espejo Pareadas** ([match-driver.mjs](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/scripts/cpu-arena/match-driver.mjs)): para cada escenario $i$ definido por `(matchSeed, signalSeed, initialManoSeat, config, interceptProb)`, se disputan dos vacas completas con **idéntica secuencia pseudoaleatoria** (`SplitMix32` sin sesgo de módulo):

- **Vaca Directa ( $A$ ):** La pareja bajo estudio $T _ 1 = [p _ {A0}, p _ {A1}]$ ocupa las sillas `[0, 2]` y la pareja rival $T _ 2 = [p _ {B0}, p _ {B1}]$ ocupa las sillas `[1, 3]`.
- **Vaca Espejo ( $B$ ):** Se permutan exactamente los asientos de modo que $T _ 2$ recibe las cartas y el orden de turno de `[0, 2]` y $T _ 1$ recibe las de `[1, 3]`.

Sean $Y _ i^{(A)}, Y _ i^{(B)} \in \lbrace 0, 1 \rbrace$ los indicadores de victoria de $T _ 1$ en la ida y en la vuelta del par espejo $i$. La media del par $\bar{Y} _ i = \frac{1}{2}(Y _ i^{(A)} + Y _ i^{(B)}) \in \lbrace 0, \frac{1}{2}, 1 \rbrace$ es insesgada respecto a la asimetría inicial de asientos y verifica:


$$
\text{Var}\!\left(Y _ i^{(A)} - Y _ i^{\text{rival},(A)}\right) _ {\text{espejo}} = \text{Var}(Y _ i^{(A)}) + \text{Var}(Y _ i^{(B)}) - 2\,\text{Cov} _ {\text{CRN}}\!\left(\text{Cartas} _ {[0,2]}, \text{Cartas} _ {[0,2]}\right)
$$



Cuando un reparto favorece abrumadoramente a las sillas `[0, 2]` con independencia de quién las ocupe, el par espejo termina en empate concordante (`=Split`: $Y _ i^{(A)} + Y _ i^{(B)} = 1$ ), cancelando exactamente el ruido de las cartas. Toda la señal diferencial de habilidad se concentra en los **pares discordantes**: aquellos donde $T _ 1$ gana **ambas** vacas con las cartas propias y con las cartas rivales (`+W`: $n _ {11}$, `bothWon`) frente a aquellos donde pierde ambas (`-L`: $n _ {00}$, `bothLost`). Sobre ellos se aplica el **test exacto pareado de McNemar** con corrección de continuidad ([stats-and-elo.mjs](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/scripts/cpu-arena/stats-and-elo.mjs)):


$$
z _ {\text{McNemar}} = \text{sign}(n _ {11} - n _ {00})\,\frac{\max(0,\ |n _ {11} - n _ {00}| - 1)}{\sqrt{n _ {11} + n _ {00}}}, \qquad \widehat{W} = \frac{2n _ {11} + n _ {\text{split}}}{2(n _ {11} + n _ {\text{split}} + n _ {00})}
$$



acompañado en cada serie del **intervalo de confianza exacto de Wilson al 95 %** ( $z _ {0.975} = 1.959964$ ):


$$
\text{IC} _ {0.95}(\widehat{W}) = \frac{\widehat{W} + \frac{z^2}{2N} \pm z\sqrt{\frac{\widehat{W}(1 - \widehat{W})}{N} + \frac{z^2}{4N^2}}}{1 + \frac{z^2}{N}}
$$



Para garantizar **cero fuga de información (*zero train/test leakage*)** entre fases, la función `drawPartitionedMatchSeed` enmascara la carga aleatoria a 30 bits (`payload = rng.nextUint32() & 0x3fffffff`, forzando `1` si es `0`) e inyecta en los 2 bits más significativos (`0xc0000000`) el identificador inmutable de etapa:

- `00` (`0x00000001..0x3fffffff`): Coliseo Base (`COLOSSEUM_MASTER_SEED = 0x143f6a88`).
- `01` (`0x40000001..0x7fffffff`): Entrenamiento Evolutivo y *Runoff* (`TRAINING_MASTER_SEED = 0x55a308d3`).
- `10` (`0x80000001..0xbfffffff`): Evaluación *Holdout* Fuera de Muestra (`HOLDOUT_MASTER_SEED = 0x93198a2e`).
- `11` (`0xc0000001..0xffffffff`): Barrido de Señas y *Caza* (`SIGNAL_SWEEP_MASTER_SEED = 0xd3707344`).

Por construcción algebraica, los cuatro subespacios de semillas de partida son **mutuamente disjuntos**: ninguna mano ni barajeo visto por `Sep-CEM` durante las `140 800` vacas de entrenamiento puede aparecer jamás en las `29 184` vacas de *holdout* ni en las `11 264` vacas del barrido de caza.

```mermaid
flowchart TD
    S["Estado Público + Eventos Saneados (projectPlayerView)"] --> M["Memoria Pública de Mesa (PublicTableMemory)"]
    M --> P["Perfiles Posteriores Beta-Binomiales (cutRate, aggrRate, foldRate, bluffRate)"]
    M --> C["Rastreador de Señas y Riesgo Posterior de Caza"]
    S --> G["Programación Dinámica Exacta W_T(s_A, s_B) y Horizonte de Liquidación"]
    P --> E["Evaluador Combinatorio de Equidad Condicionado a Caza H(S)"]
    C --> E
    C --> D["Motor de Corte, Sinergia de Descarte y Mus Negro"]
    G --> D
    G --> B["Motor de Apuestas, Reenvites, Farol Adaptativo y Órdago"]
    E --> B
    P --> D
    C --> SIG["Emisor Bayesiano de Señas y Silencio de Mano"]
```

### 1.3 Optimización `Sep-CEM` Antitética con *Two-Stage Racing*, Objetivo Minimax-CVaR y Validación de Polyak

Optimizar 32 parámetros continuos acoplados bajo ruido estocástico requiere evitar dos patologías clásicas: el sobreajuste a rivales débiles (inflar la media masacrando a `PRUDENTE` mientras se cede terreno ante `OPTIMA` o en parejas mixtas) y el colapso prematuro por ruido Monte-Carlo. El optimizador ([cem-optimizer.mjs](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/scripts/cpu-arena/cem-optimizer.mjs)) combina cuatro mecanismos:

1. **Muestreo Antitético Simétrico ( $\boldsymbol{\mu} _ g \pm \boldsymbol{\sigma} _ g \odot \boldsymbol{\epsilon} _ k$ ):** En cada generación $g \in \lbrace 1..14 \rbrace$ compiten `21` candidatos: el campeón vigente $\boldsymbol{\theta} _ {\text{champ}}$ más $K = 10$ pares antitéticos $\boldsymbol{\theta} _ {g,k}^{+} = \Pi _ {[\mathbf{a},\mathbf{b}]}(\boldsymbol{\mu} _ g + \boldsymbol{\sigma} _ g \odot \boldsymbol{\epsilon} _ k)$ y $\boldsymbol{\theta} _ {g,k}^{-} = \Pi _ {[\mathbf{a},\mathbf{b}]}(\boldsymbol{\mu} _ g - \boldsymbol{\sigma} _ g \odot \boldsymbol{\epsilon} _ k)$ con $\boldsymbol{\epsilon} _ k \sim \mathcal{N}(\mathbf{0}, \mathbf{I} _ {32})$, cancelando momentos impares del gradiente estocástico sobre las mismas semillas CRN de generación.
2. ***Two-Stage Successive Halving (Racing)* sobre `16` Estratos Ortogonales:** Los `16` estratos de entrenamiento cruzan `{8_REYES, 4_REYES}` con `4` duelos puros (`PURE_OPTIMA`, `PURE_ESTANDAR`, `PURE_PRUDENTE`, `PURE_FAROLERO`) y `4` mesas mixtas (`MIX_FAROLERO`, `MIX_PRUDENTE`, `MIX_ESTANDAR`, `MIX_OPTIMA`), rotando uniformemente tanteo, duración, modo de señas y reglas castizas. En la **Etapa 1** se criban los `21` vectores con `8` pares espejo por estrato (`256` vacas/candidato); solo los mejores `8` (más el campeón vigente si quedó fuera, `8`–`9` candidatos) pasan a la **Etapa 2**, donde disputan `16` pares espejo adicionales por estrato para acumular `24` pares espejo (`48` vacas por estrato, `768` vacas por finalista).
3. **Función Objetivo Compuesta Minimax-CVaR:** Sea $W _ s(\boldsymbol{\theta})$ la tasa de victoria en el estrato $s \in \lbrace 1..16 \rbrace$ y sean $W _ {(1)} \le W _ {(2)} \le \dots \le W _ {(16)}$ los estratos ordenados de peor a mejor rendimiento (`CVaR` al `25 %` = media de los `4` peores estratos):


$$
J(\boldsymbol{\theta}) = 0.60\,\overline{W}(\boldsymbol{\theta}) + 0.25\,\underbrace{\left(\frac{1}{4}\sum _ {j=1}^{4} W _ {(j)}(\boldsymbol{\theta})\right)} _ {\text{CVaR} _ {0.25}(W)} + 0.15\,\min _ {1 \le s \le 16} W _ s(\boldsymbol{\theta}) + 0.02\,\overline{\Delta\text{Juegos}}(\boldsymbol{\theta})
$$



   Esta función penaliza severamente cualquier vulnerabilidad localizada (`40 %` del peso total recae sobre la cola inferior $\text{CVaR} _ {0.25}$ y el peor estrato $\min _ s W _ s$ ).
4. **Actualización Log-Rango Amortiguada y *Runoff* de Polyak:** Las $m = 6$ élites de cada generación actualizan $(\boldsymbol{\mu} _ g, \boldsymbol{\sigma} _ g)$ con pesos logarítmicos de estilo CMA-ES $w _ j \propto \ln(m + 0.5) - \ln(j)$ y amortiguación de Polyak ( $\alpha _ {\mu} = 0.68$, $\alpha _ {\sigma} = 0.48$ ). Al concluir la generación 14, la media suavizada `POLYAK_FINAL_MEAN`, el campeón puntual `LAST_GEN_CHAMPION` y el vector inicial `PRIOR_INIT_VECTOR` se enfrentan en un *runoff* independiente de `1 536` vacas CRN por candidato (`subSeed = deriveSubSeed(TRAINING_MASTER_SEED, 77777)`).

#### Tabla 1.1 — Trayectoria Evolutiva Completa (`Gen 1` a `Gen 14`) y Desempate Final de Validación (`evolution-history.json`)

| Etapa / Generación | Cand. `S1 -> S2` | Objetivo $J(\boldsymbol{\theta})$ | $\overline{W}$ Media (`16` est.) | $\text{CVaR} _ {0.25}(W)$ (`4` peores) | $\min _ s W _ s$ (Peor Estrato) | Estrato Crítico ( $\arg\min _ s W _ s$ ) | $\overline{\Delta\text{Juegos}}$ Norm. | Dispersión Media $\overline{\sigma/\Delta}$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- | :---: | :---: |
| **Gen 01** | `21 -> 8` | `0.6068` | `68.10 %` | `48.96 %` | `47.92 %` | `S05_8R_MIX_FAROLERO` | `+0.1958` | `0.2153` |
| **Gen 02** | `21 -> 9` | `0.6138` | `68.88 %` | `51.04 %` | `45.83 %` | `S13_4R_MIX_FAROLERO` | `+0.2062` | `0.1957` |
| **Gen 03** | `21 -> 9` | `0.6342` | `71.09 %` | `52.60 %` | `47.92 %` | `S05_8R_MIX_FAROLERO` | `+0.2141` | `0.1869` |
| **Gen 04** | `21 -> 9` | `0.6453` | `71.35 %` | `55.21 %` | `50.00 %` | `S05_8R_MIX_FAROLERO` | `+0.2090` | `0.1840` |
| **Gen 05** | `21 -> 9` | `0.6651` | `73.31 %` | `55.73 %` | `54.17 %` | `S07_8R_MIX_ESTANDAR` | `+0.2320` | `0.1753` |
| **Gen 06** | `21 -> 8` | `0.6238` | `70.70 %` | `50.52 %` | `45.83 %` | `S07_8R_MIX_ESTANDAR` | `+0.2266` | `0.1638` |
| **Gen 07** | `21 -> 8` | `0.6439` | `72.14 %` | `52.60 %` | `50.00 %` | `S05_8R_MIX_FAROLERO` | `+0.2288` | `0.1385` |
| **Gen 08** | `21 -> 8` | `0.6569` | `72.27 %` | `56.25 %` | `52.08 %` | `S15_4R_MIX_ESTANDAR` | `+0.2257` | `0.1328` |
| **Gen 09** | `21 -> 8` | `0.6509` | `71.74 %` | `55.21 %` | `52.08 %` | `S07_8R_MIX_ESTANDAR` | `+0.2164` | `0.1294` |
| **Gen 10** | `21 -> 8` | `0.6655` | `73.18 %` | `56.25 %` | `54.17 %` | `S05_8R_MIX_FAROLERO` | `+0.2264` | `0.1206` |
| **Gen 11** | `21 -> 9` | `0.6287` | `71.35 %` | `51.04 %` | `45.83 %` | `S13_4R_MIX_FAROLERO` | `+0.2101` | `0.1203` |
| **Gen 12** | `21 -> 8` | `0.6545` | `72.53 %` | `54.69 %` | `52.08 %` | `S05_8R_MIX_FAROLERO` | `+0.2243` | `0.1079` |
| **Gen 13** | `21 -> 9` | `0.6395` | `70.96 %` | `53.65 %` | `50.00 %` | `S06_8R_MIX_PRUDENTE` | `+0.2319` | `0.0940` |
| **Gen 14** | `21 -> 9` | `0.6459` | `71.35 %` | `54.17 %` | `52.08 %` | `S13_4R_MIX_FAROLERO` | `+0.2136` | `0.0906` |
| *Runoff:* `PRIOR_INIT_VECTOR` | `1 536` vacas | `0.5780` | `65.17 %` | `46.61 %` | `44.79 %` | `S01_8R_PURE_OPTIMA` | `+0.1617` | — |
| *Runoff:* `LAST_GEN_CHAMPION` | `1 536` vacas | `0.6119` | `68.82 %` | `50.52 %` | `45.83 %` | `S05_8R_MIX_FAROLERO` | `+0.1995` | — |
| ***Runoff:* `POLYAK_FINAL_MEAN`** | **`1 536` vacas** | **`0.6126`** | **`68.82 %`** | **`49.48 %`** | **`47.92 %`** | **`S06_8R_MIX_PRUDENTE`** | **`+0.2081`** | **`0.0906` (elegido)** |

> [!IMPORTANT]
> Observa cómo la evolución desplaza el cuello de botella crítico: en el vector heurístico inicial (`PRIOR_INIT_VECTOR`), el peor estrato era el duelo directo `S01_8R_PURE_OPTIMA` (`44.79 %`, perdiendo contra `OPTIMA` en `8 Reyes`!). Tras las `14` generaciones de contracción de varianza ( $\overline{\sigma/\Delta}: 0.2153 \to 0.0906$ ) y el promediado de Polyak, `EXTREMA` eleva su media de validación `+3.65` puntos porcentuales (`65.17 % -> 68.82 %`), erradica por completo el déficit ante `OPTIMA` y sitúa su cota mínima en las mesas de ruido extremo con socio mixto (`47.92 %` en `S06_8R_MIX_PRUDENTE`, donde un compañero `PRUDENTE` juega la mitad de las manos de `EXTREMA` frente a `OPTIMA + PRUDENTE`).

---

## 2. Anatomía Evolutiva de `EXTREMA` y Clasificación Elo Multi-Modal

### 2.1 El Genoma Calibrado de 32 Parámetros (`CALIBRATED_EXTREME_PARAMS`)

La tabla siguiente recoge de forma exacta los **32 genes continuos** de `EXTREMA` ([best-extreme-params.json](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/extreme-params.ts)), agrupados en sus cuatro bloques cognitivos ortogonales, comparando el prior de diseño humano (`init`) frente al vector evolucionado campeón (`POLYAK_FINAL_MEAN`), su desplazamiento neto $\Delta$ y su desviación típica posterior $\sigma _ {\text{final}}$:

#### Tabla 2.1 — Genoma Completo Evolucionado de `EXTREMA` (Bloques A, B, C y D)

| # | Bloque | Parámetro (`ExtremeCpuParams`) | Rango `[min, max]` | `init` | `evolved` | $\Delta$ (`evol - init`) | $\sigma _ {\text{final}}$ | Interpretación Estratégica del Desplazamiento Evolutivo |
| :-: | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `0` | **A** | `cutMano8R` | `[1.40, 3.50]` | `2.3200` | **`1.8794`** | `-0.4406` | `0.2330` | Corta mucho más ágil en Mano (`8R`) para retener el desempate universal `Orden(M)`. |
| `1` | **A** | `cutPostre8R` | `[1.80, 4.10]` | `2.8400` | **`2.4867`** | `-0.3533` | `0.1590` | Exige `+0.607` puntos más de EV en Postre que en Mano (`8R`), pero evita regalar Mus infinito. |
| `2` | **A** | `cutMano4R` | `[1.40, 3.60]` | `2.4400` | **`1.9521`** | `-0.4879` | `0.1554` | Rebaja severa en Mano (`4R`): un Rey + Pito o pareja media justifican cerrar el robo rival. |
| `3` | **A** | `cutPostre4R` | `[1.80, 4.20]` | `2.9600` | **`2.9045`** | `-0.0555` | `0.1906` | Mantiene altísima exigencia en Postre (`4R`), creando una brecha posicional récord de `+0.952` EV. |
| `4` | **A** | `cutCorridoOffset` | `[-0.60, 0.80]` | `0.1200` | **`0.2092`** | `+0.0892` | `0.1443` | Filtra manos mediocres en la 1.ª vuelta de *Mus corrido* antes de proclamarse Mano sin señas. |
| `5` | **A** | `corridoRoundDecay` | `[0.00, 0.65]` | `0.2600` | **`0.2022`** | `-0.0578` | `0.0397` | Relaja gradualmente el umbral en rondas sucesivas de corrido cuando el mazo ya está filtrado. |
| `6` | **A** | `drawUpgradeDiscount8R` | `[0.10, 0.90]` | `0.4400` | **`0.3026`** | `-0.1374` | `0.0453` | Penaliza menos el valor presente frente a la promesa de ligar: pájaro en mano prima sobre robo. |
| `7` | **A** | `drawUpgradeDiscount4R` | `[0.05, 0.85]` | `0.3600` | **`0.1117`** | `-0.2483` | `0.0336` | Desplome crítico en `4R`: al dar Mus, los rivales también limpian basura; casi no descuenta `upgradeGain`. |
| `8` | **A** | `musNegroTrapProb` | `[0.00, 0.35]` | `0.0400` | **`0.0644`** | `+0.0244` | `0.0138` | Incrementa un `+61 %` la frecuencia de emboscada dándose Mus tras doble Mus rival con jugada semifuerte. |
| `9` | **A** | `partnerMusRespect` | `[0.00, 0.90]` | `0.2800` | **`0.2270`** | `-0.0530` | `0.1001` | Respeta la petición de Mus del compañero (`+0.227` umbral) sin sacrificar manos propias ganadoras. |
| `10` | **B** | `openValueEdge8R` | `[0.48, 0.80]` | `0.6100` | **`0.6297`** | `+0.0197` | `0.1187` | En `8R` exige una ventaja sólida (`63.0 %`) al abrir de cara por la alta densidad de Reyes/Pitos rivales. |
| `11` | **B** | `openValueEdge4R` | `[0.46, 0.78]` | `0.5900` | **`0.4799`** | `-0.1101` | `0.0455` | Hallazgo clave en `4R`: abre por presión/valor desde `48.0 %` de equidad, cosechando dejadas masivas. |
| `12` | **B** | `postCheckStealEdge` | `[0.34, 0.68]` | `0.4700` | **`0.4436`** | `-0.0264` | `0.0099` | Convergencia milimétrica ( $\sigma = 0.0099$ ): tras `Paso` de los rivales, ataca sistemáticamente desde `44.4 %`. |
| `13` | **B** | `bluffRateBase` | `[0.00, 0.35]` | `0.1100` | **`0.1087`** | `-0.0013` | `0.0162` | Frecuencia base de farol puro en Postre (`10.87 %`), modulada dinámicamente según `foldRate` rival. |
| `14` | **B** | `callMarginBase` | `[-0.06, 0.18]` | `0.0400` | **`0.1374`** | `+0.0974` | `0.0155` | Gran corrección frente a `OPTIMA`: exige `+13.74 %` sobre *pot-odds* de $W _ T$ para pagar apuestas rivales. |
| `15` | **B** | `firstDefenderDeferMargin` | `[0.00, 0.28]` | `0.1300` | **`0.1132`** | `-0.0168` | `0.0717` | Si el compañero aún habla detrás en defensa, exige `+11.32 %` extra antes de precipitar el `Quiero`. |
| `16` | **B** | `reenvidoEdge` | `[0.68, 0.96]` | `0.8200` | **`0.8164`** | `-0.0036` | `0.0128` | Umbral muy estable (`81.64 %` de equidad condicionada) para escalar el bote con `Reenvido`. |
| `17` | **B** | `ordagoAttackWinProb` | `[0.74, 0.99]` | `0.8900` | **`0.9072`** | `+0.0172` | `0.0168` | Reserva el `Órdago` ofensivo por valor puro a manos cuasi-invulnerables (`>= 90.72 %`). |
| `18` | **B** | `ordagoCallWinProb` | `[0.55, 0.94]` | `0.7800` | **`0.8731`** | `+0.0931` | `0.0590` | Blindaje anti-órdago en marcador abierto: rehúsa jugarse el juego entero con menos del `87.31 %`. |
| `19` | **B** | `endgameDesperationBoost` | `[0.00, 0.45]` | `0.1800` | **`0.2482`** | `+0.0682` | `0.0536` | Con rival a $\le 3$ piedras y alta amenaza de salida previa, rebaja `-24.82 %` el umbral de `Órdago` tapón. |
| `20` | **C** | `baseRivalBetSkew` | `[1.00, 4.20]` | `2.3500` | **`4.1713`** | `+1.8213` | `0.0858` | Mayor salto de todo el genoma (al borde superior `4.20`): modela rangos rivales de envite altamente polarizados. |
| `21` | **C** | `baseRivalPassCap` | `[0.20, 0.90]` | `0.5800` | **`0.3022`** | `-0.2778` | `0.0740` | Descuenta solo un `30.2 %` los monstruos rivales tras un `Paso`, evitando caer en trampas de *slow-play*. |
| `22` | **C** | `adaptBluffCatchGain` | `[0.00, 0.80]` | `0.3400` | **`0.3442`** | `+0.0042` | `0.0232` | Ganancia bayesiana calibrada para aplanar `seatBetSkew` y cazar faroles en cuanto detecta a `FAROLERO`. |
| `23` | **C** | `adaptFoldExploitGain` | `[0.00, 0.80]` | `0.3200` | **`0.4270`** | `+0.1070` | `0.0908` | Multiplica agresivamente el robo de dejadas contra rivales con `foldRate > 74 %` (`PRUDENTE` / `ESTANDAR`). |
| `24` | **C** | `adaptTightRespectGain` | `[0.00, 0.80]` | `0.3000` | **`0.5426`** | `+0.2426` | `0.0713` | Incremento del `+80.9 %`: cuando envida una roca (`aggrRate < 24 %`), concede respeto inmediato y foldea manos medias. |
| `25` | **C** | `partnerCompensationGain` | `[0.00, 0.60]` | `0.2400` | **`0.1544`** | `-0.0856` | `0.0748` | Modula suavemente el umbral propio de corte para compensar el sesgo observado del compañero sin sobre-corregir. |
| `26` | **D** | `signalEmitMinUtility` | `[0.05, 0.85]` | `0.3200` | **`0.3063`** | `-0.0137` | `0.0490` | Cota mínima de utilidad neta informacional para emitir seña táctil. |
| `27` | **D** | `manoSilencePenalty` | `[0.00, 0.95]` | `0.4500` | **`0.7371`** | `+0.2871` | `0.0961` | **Silencio de Mano:** si la Mano ya puede cortar por sí sola fuera del cierre, calla (`-0.7371`) para no regalar caza. |
| `28` | **D** | `deceptiveSignalFreq` | `[0.00, 0.25]` | `0.0400` | **`0.0824`** | `+0.0424` | `0.0109` | Gen histórico de desinformación en remontadas ( $\Delta \ge 12$ ), neutralizado en producción (`0 %`) al prohibirse reglamentariamente mentir en las señas (`UNTRUTHFUL_SIGNAL`). |
| `29` | **D** | `cazaExploitConfidence` | `[0.30, 1.00]` | `0.8600` | **`0.9360`** | `+0.0760` | `0.0325` | Confianza del `93.60 %` al colapsar el universo combinatorio del rival cazado ( $\varepsilon _ {\text{residual}} \approx 0.064$ ). |
| `30` | **D** | `partnerBaitBetFreq` | `[0.00, 0.75]` | `0.3800` | **`0.5616`** | `+0.1816` | `0.0329` | Sube al `56.16 %` (`28.08 %` efectivo) el envite-cebo de `2` piedras con mano floja cuando el compañero detrás señó cañón. |
| `31` | **D** | `score30TempoScale` | `[0.80, 1.35]` | `1.0600` | **`1.1398`** | `+0.0798` | `0.0434` | Acelera un `+13.98 %` el corte y la coordinación de cierre en partidas rápidas a `30` piedras. |

**Lectura conjunta de la evolución:** `Sep-CEM` descubrió de manera autónoma la ley fundamental de la defensa en el Mus de alto nivel. Mientras que `OPTIMA` asumía una polarización moderada de las apuestas rivales (`2.35`) y pagaba con un margen pequeño (`0.04`), `EXTREMA` empujó `baseRivalBetSkew` hasta **`4.1713`**, `callMarginBase` hasta **`0.1374`**, `ordagoCallWinProb` hasta **`0.8731`** y `adaptTightRespectGain` hasta **`0.5426`**. En términos de teoría de juegos: *cuando el coste de abandonar un envite inicial es exactamente `1` piedra de dejada, pagar botes de `2` a `40` piedras con manos de segunda fila contra rangos polarizados es una hemorragia catastrófica*. Paralelamente, en ataque `EXTREMA` bajó `openValueEdge4R` a **`0.4799`** y subió `partnerBaitBetFreq` a **`0.5616`**, transformándose en un depredador implacable de dejadas y botes cebados.

---

### 2.2 Clasificación Elo Bradley-Terry Multi-Modal (`ESTANDAR = 1500.0`)

Mediante el solucionador regularizado de Newton-Raphson `fitTeamBradleyTerryElo` ([stats-and-elo.mjs](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/scripts/cpu-arena/stats-and-elo.mjs)), donde la fuerza latente de una pareja $(i, j)$ frente a $(k, l)$ sigue el modelo logístico aditivo $P(T _ A \succ T _ B) = \sigma\!\left(\frac{\theta _ i + \theta _ j}{2} - \frac{\theta _ k + \theta _ l}{2}\right)$ escalado a unidades Elo ( $\frac{400}{\ln 10}\theta$, anclado en `ESTANDAR = 1500.0`), obtenemos la jerarquía completa sobre las **`29 184` vacas fuera de muestra** (`holdout-evaluation.json`, contrastada con el Coliseo Base de `12 000` vacas):

#### Tabla 2.2 — Clasificación Elo Bradley-Terry en el *Holdout* Fuera de Muestra (`29 184` Vacas) y Coliseo Base (`12 000` Vacas)

| Perfil CPU | Elo Global (`Holdout`) `[IC 95 %]` | `% Vaca` Global | Elo `Pure 2v2` `[IC 95 %]` | Elo `Mixed 2v2` `[IC 95 %]` | Elo `8 Reyes` `[IC 95 %]` | Elo `4 Reyes` `[IC 95 %]` | Elo Coliseo Base 4-CPUs (`8R` / `4R` / Global) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`EXTREMA`** | **`1833.1`** `[1821.7, 1844.6]` | **`73.23 %`** | **`1831.0`** `[1818.3, 1843.8]` | **`1830.1`** `[1803.2, 1857.1]` | **`1764.6`** `[1749.5, 1779.7]` | **`1922.5`** `[1904.3, 1940.7]` | *(No participaba — línea base previa)* |
| **`OPTIMA`** | **`1744.6`** `[1732.5, 1756.7]` | `55.09 %` | **`1734.3`** `[1720.4, 1748.2]` | **`1757.0`** `[1730.2, 1783.9]` | **`1675.3`** `[1659.1, 1691.5]` | **`1834.0`** `[1815.0, 1852.9]` | `1676.8` / `1861.3` / `1758.6` |
| **`FAROLERO`** | **`1567.4`** `[1554.6, 1580.2]` | `38.66 %` | **`1572.7`** `[1559.1, 1586.3]` | **`1524.5`** `[1487.8, 1561.1]` | **`1462.7`** `[1445.0, 1480.4]` | **`1689.9`** `[1670.1, 1709.6]` | `1439.1` / `1698.1` / `1559.5` |
| **`ESTANDAR`** | **`1500.0`** *(Ancla exacta)* | `32.97 %` | **`1500.0`** `[1500.0, 1500.0]` | **`1500.0`** `[1500.0, 1500.0]` | **`1500.0`** `[1500.0, 1500.0]` | **`1500.0`** `[1500.0, 1500.0]` | `1500.0` / `1500.0` / `1500.0` |
| **`PRUDENTE`** | **`1461.7`** `[1448.6, 1474.7]` | `30.89 %` | **`1458.3`** `[1444.2, 1472.5]` | **`1467.3`** `[1431.9, 1502.7]` | **`1457.6`** `[1440.0, 1475.2]` | **`1463.0`** `[1442.9, 1483.1]` | `1439.7` / `1451.5` / `1449.3` |

**Dos hallazgos estructurales emergen de la Tabla 2.2:**

1. **Superioridad uniforme y estadísticamente disjunta de `EXTREMA`:** `EXTREMA` aventaja a `OPTIMA` por **`+88.5` puntos Elo globales** (`1833.1` vs `1744.6`), **`+96.7` puntos Elo en `Pure 2v2`**, **`+73.1` puntos Elo en parejas mixtas**, **`+89.3` puntos Elo en `8 Reyes`** y **`+88.5` puntos Elo en `4 Reyes`**. En absolutamente todas las columnas, el límite inferior del intervalo de confianza al 95 % de `EXTREMA` queda muy por encima del límite superior de `OPTIMA` (`1821.7 > 1756.7`).
2. **La inversión modal de `FAROLERO` entre `8 Reyes` y `4 Reyes`:** En `8 Reyes`, `FAROLERO` cae a **`1462.7` Elo** (4.º puesto, superado claramente por `ESTANDAR` con `1500.0` Elo, quien le gana el `56.25 %` de las vacas). Sin embargo, al pasar a **`4 Reyes`**, `FAROLERO` protagoniza una explosión de **`+227.2` puntos Elo** hasta **`1689.9`** (`1698.1` en el Coliseo Base), barriendo a `ESTANDAR` (`82.62 %` de victorias de `FAROLERO`) y aniquilando a `PRUDENTE` (`87.89 %` de victorias de `FAROLERO`, con `194` pares espejo barridos frente a `0` de `PRUDENTE`!).
   - *¿Por qué ocurre este fenómeno?* Porque `ESTANDAR` y `PRUDENTE` utilizan umbrales de fuerza nominal calibrados implícitamente para la abundancia de figuras de `8 Reyes` y carecen de faroles (`0.00 %` de aperturas de farol, `85.97 %`–`86.07 %` de `NO_QUIERO`). En `4 Reyes`, donde la probabilidad individual de ligar `JUEGO` cae del `26.75 %` al `12.82 %` y tener dos o más Reyes se desploma, `ESTANDAR` y `PRUDENTE` pasan y abandonan casi todos los lances, permitiendo que `FAROLERO` robe una cascada incesante de dejadas gratuitas.
   - *¿Y por qué `FAROLERO` se derrumba simultáneamente contra `EXTREMA` (`20.62 %` en `4 Reyes`, `16.41 %` en `8 Reyes`)?* Porque `EXTREMA` registra en su memoria pública `PublicTableMemory` tanto la hiper-agresión (`betOpens / noBetOpportunities`) como los faroles destapados en el recuento (`showdownLightBetsObserved`), activando `adaptBluffCatchGain = 0.3442` para reducir `seatBetSkew` y pagarle con parejas medias o un solo Rey/Pito, convirtiendo la bravuconería de `FAROLERO` en pérdidas masivas al cierre.

---

### 2.3 Matriz Cruzada `Pure 2v2` Fuera de Muestra (`10` Series Ortogonales)

#### Tabla 2.3 — Resultados Exactos de las `10` Series `Pure 2v2` en el *Holdout* (`holdout-evaluation.json`)

| Emparejamiento (`Pareja A` vs `Pareja B`) | Vacas (`Ganadas / Total`) | `% Victoria A` Global | IC Wilson 95 % | `% 8 Reyes` | `% 4 Reyes` | `% Táctil` | `% Físico` | Pares Espejo (`+W / =Split / -L`) | $z$ McNemar | $p$-valor Pareado |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`EXTREMA` vs `OPTIMA`** | `1 992 / 3 072` | **`64.84 %`** | `[63.14 %, 66.51 %]` | `66.41 %` | `63.28 %` | `65.56 %` | `64.13 %` | `+515 / =962 / -59` | `+18.99` | $2.16 \times 10^{-80}$ |
| **`EXTREMA` vs `ESTANDAR`** | `2 250 / 2 560` | **`87.89 %`** | `[86.57 %, 89.10 %]` | `83.98 %` | `91.80 %` | `88.36 %` | `87.42 %` | `+982 / =286 / -12` | `+30.73` | $2.21 \times 10^{-207}$ |
| **`EXTREMA` vs `PRUDENTE`** | `2 233 / 2 560` | **`87.23 %`** | `[85.88 %, 88.46 %]` | `81.95 %` | `92.50 %` | `85.86 %` | `88.59 %` | `+963 / =307 / -10` | `+30.52` | $1.62 \times 10^{-204}$ |
| **`EXTREMA` vs `FAROLERO`** | `2 086 / 2 560` | **`81.48 %`** | `[79.93 %, 82.94 %]` | `83.59 %` | `79.38 %` | `81.95 %` | `81.02 %` | `+823 / =440 / -17` | `+27.78` | $9.71 \times 10^{-170}$ |
| *Agregado `EXTREMA` vs 4 Rivales* | `8 561 / 10 752` | **`79.62 %`** | `[78.85 %, 80.37 %]` | `78.39 %` | `80.86 %` | `79.72 %` | `79.52 %` | `+3283 / =1995 / -98` | `+54.76` | $< 10^{-323}$ (`0`) |
| `OPTIMA` vs `ESTANDAR` | `795 / 1 024` | `77.64 %` | `[74.98 %, 80.08 %]` | `73.44 %` | `81.84 %` | `77.73 %` | `77.54 %` | `+294 / =207 / -11` | `+16.15` | $1.25 \times 10^{-58}$ |
| `OPTIMA` vs `PRUDENTE` | `793 / 1 024` | `77.44 %` | `[74.78 %, 79.90 %]` | `70.31 %` | `84.57 %` | `76.76 %` | `78.13 %` | `+292 / =209 / -11` | `+16.09` | $3.40 \times 10^{-58}$ |
| `OPTIMA` vs `FAROLERO` | `849 / 1 024` | `82.91 %` | `[80.48 %, 85.09 %]` | `84.38 %` | `81.45 %` | `82.03 %` | `83.79 %` | `+347 / =155 / -10` | `+17.78` | $1.02 \times 10^{-70}$ |
| `ESTANDAR` vs `PRUDENTE` | `606 / 1 024` | `59.18 %` | `[56.14 %, 62.15 %]` | `62.89 %` | `55.47 %` | `59.96 %` | `58.40 %` | `+123 / =360 / -29` | `+7.54` | $4.62 \times 10^{-14}$ |
| `ESTANDAR` vs `FAROLERO` | `377 / 1 024` | `36.82 %` | `[33.92 %, 39.81 %]` | `56.25 %` | `17.38 %` | `36.33 %` | `37.30 %` | `+58 / =261 / -193` | `-8.46` | $2.75 \times 10^{-17}$ |
| `PRUDENTE` vs `FAROLERO` | `266 / 1 024` | `25.98 %` | `[23.38 %, 28.75 %]` | `39.84 %` | `12.11 %` | `27.73 %` | `24.22 %` | `+11 / =244 / -257` | `-14.97` | $1.29 \times 10^{-50}$ |

La potencia del diseño en espejo queda patente en el duelo estelar **`EXTREMA` vs `OPTIMA`**: sobre `1 536` repartos espejo completos (`3 072` vacas, `111 162` manos), en `962` repartos cada pareja ganó la vaca donde llevaba las mejores cartas (`=Split`), pero de los `574` repartos discordantes decididos puramente por habilidad estratégica, **`EXTREMA` barrió ambas vacas en `515` ocasiones frente a solo `59` de `OPTIMA`** (una razón de dominancia de **`8.73 : 1`**, $z = +18.99$, $p = 2.16 \times 10^{-80}$ ).

---

### 2.4 Robustez Multi-Reglamento en las 14 Tajadas Marginales (`extremaRuleSlices`)

#### Tabla 2.4 — Invariancia de Dominio de `EXTREMA` a través de las 7 Dimensiones de `RoomRulesConfig` (`10 752` Vacas `Pure 2v2`)

| Dimensión Reglamentaria | Valor de la Regla | `EXTREMA` vs 4 Rivales (`Wins / Total`) | `% Victoria` (IC Wilson 95 %) | `% Juegos` | `EXTREMA` vs `OPTIMA` (`Wins / Total`) | `% vs OPTIMA` (IC Wilson 95 %) | Espejo vs `OPTIMA` (`+W / =S / -L`) | $p$-valor vs `OPTIMA` |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Modalidad de Baraja** | **`8_REYES`** (*Cerdos*) | `4 214 / 5 376` | **`78.39 %`** `[77.27 %, 79.47 %]` | `64.36 %` | `1 020 / 1 536` | **`66.41 %`** `[64.01 %, 68.72 %]` | `+281 / =458 / -29` | $4.31 \times 10^{-46}$ |
| **Modalidad de Baraja** | **`4_REYES`** | `4 347 / 5 376` | **`80.86 %`** `[79.79 %, 81.89 %]` | `66.70 %` | `972 / 1 536` | **`63.28 %`** `[60.84 %, 65.66 %]` | `+234 / =504 / -30` | $8.35 \times 10^{-36}$ |
| **Tanteo Objetivo** | **`40` piedras** (`8` amarracos) | `4 329 / 5 376` | **`80.52 %`** `[79.44 %, 81.56 %]` | `66.08 %` | `1 008 / 1 536` | **`65.63 %`** `[63.21 %, 67.96 %]` | `+266 / =476 / -26` | $1.97 \times 10^{-44}$ |
| **Tanteo Objetivo** | **`30` piedras** (`6` amarracos) | `4 232 / 5 376` | **`78.72 %`** `[77.61 %, 79.79 %]` | `64.95 %` | `984 / 1 536` | **`64.06 %`** `[61.63 %, 66.42 %]` | `+249 / =486 / -33` | $1.63 \times 10^{-37}$ |
| **Duración de Vaca** | **`3` juegos ganados** (mejor de 5) | `4 119 / 5 376` | **`76.62 %`** `[75.47 %, 77.73 %]` | `65.09 %` | `962 / 1 536` | **`62.63 %`** `[60.18 %, 65.02 %]` | `+228 / =506 / -34` | $9.19 \times 10^{-33}$ |
| **Duración de Vaca** | **`5` juegos ganados** (mejor de 9) | `4 442 / 5 376` | **`82.63 %`** `[81.59 %, 83.62 %]` | `65.76 %` | `1 030 / 1 536` | **`67.06 %`** `[64.67 %, 69.36 %]` | `+287 / =456 / -25` | $2.19 \times 10^{-49}$ |
| **Canal de Señas** | **`DIGITAL_TACTIL`** (`p_caza` `15..35%`) | `4 286 / 5 376` | **`79.72 %`** `[78.63 %, 80.78 %]` | `65.76 %` | `1 007 / 1 536` | **`65.56 %`** `[63.15 %, 67.89 %]` | `+264 / =479 / -25` | $1.63 \times 10^{-44}$ |
| **Canal de Señas** | **`PRESENCIAL_FISICO`** (sin señas CPU) | `4 275 / 5 376` | **`79.52 %`** `[78.42 %, 80.58 %]` | `65.28 %` | `985 / 1 536` | **`64.13 %`** `[61.70 %, 66.49 %]` | `+251 / =483 / -34` | $1.82 \times 10^{-37}$ |
| ***Mus corrido y sin señas*** | **Activado (`ON`)** | `4 277 / 5 376` | **`79.56 %`** `[78.46 %, 80.61 %]` | `65.48 %` | `984 / 1 536` | **`64.06 %`** `[61.63 %, 66.42 %]` | `+246 / =492 / -30` | $2.72 \times 10^{-38}$ |
| ***Mus corrido y sin señas*** | **Desactivado (`OFF`)** | `4 284 / 5 376` | **`79.69 %`** `[78.59 %, 80.74 %]` | `65.55 %` | `1 008 / 1 536` | **`65.63 %`** `[63.21 %, 67.96 %]` | `+269 / =470 / -29` | $1.42 \times 10^{-43}$ |
| ***La Rebonita* (`7B+7E+7C+10O`)** | **Activada (`ON`)** | `4 268 / 5 376` | **`79.39 %`** `[78.29 %, 80.45 %]` | `65.36 %` | `1 006 / 1 536` | **`65.49 %`** `[63.08 %, 67.83 %]` | `+262 / =482 / -24` | $1.33 \times 10^{-44}$ |
| ***La Rebonita* (`7B+7E+7C+10O`)** | **Desactivada (`OFF`)** | `4 293 / 5 376` | **`79.85 %`** `[78.76 %, 80.91 %]` | `65.68 %` | `986 / 1 536` | **`64.19 %`** `[61.76 %, 66.55 %]` | `+253 / =480 / -35` | $2.01 \times 10^{-37}$ |
| ***El Perete* (`4-5-6-7`)** | **Activado (`ON`)** | `4 274 / 5 376` | **`79.50 %`** `[78.40 %, 80.56 %]` | `65.68 %` | `1 007 / 1 536` | **`65.56 %`** `[63.15 %, 67.89 %]` | `+264 / =479 / -25` | $1.63 \times 10^{-44}$ |
| ***El Perete* (`4-5-6-7`)** | **Desactivado (`OFF`)** | `4 287 / 5 376` | **`79.74 %`** `[78.65 %, 80.80 %]` | `65.36 %` | `985 / 1 536` | **`64.13 %`** `[61.70 %, 66.49 %]` | `+251 / =483 / -34` | $1.82 \times 10^{-37}$ |

No existe ni una sola tajada reglamentaria donde `EXTREMA` baje del **`62.63 %`** frente a `OPTIMA` ni del **`76.62 %`** frente al conjunto de rivales ( $p \le 9.19 \times 10^{-33}$ en las 14 particiones). Nótese además que la ventaja de `EXTREMA` sobre `OPTIMA` **aumenta** ligeramente cuando se activan *DIGITAL_TACTIL* (`65.56 %` vs `64.13 %`), *La Rebonita* (`65.49 %` vs `64.19 %`) y *El Perete* (`65.56 %` vs `64.13 %`), confirmando que los submódulos específicos para las reglas castizas extraen valor real adicional.

---

### 2.5 Compensación en Parejas Mixtas (`mixedPartnerBenchmarks`)

En partidas reales con humanos en sala LAN/QR, una CPU suele sentarse frente a un compañero humano cuyo estilo de juego no es de equilibrio de Nash: puede jugar como un `FAROLERO` impulsivo o como un `PRUDENTE` conservador. Para medir el valor marginal de sustitución de un solo asiento (`[EXTREMA, Socio]` frente a `[OPTIMA, Socio]`), el *holdout* disputó `7 680` vacas espejo específicas:

#### Tabla 2.5 — Rendimiento de Reemplazo Marginal en Parejas Mixtas (`EXTREMA + Socio` vs `OPTIMA + Mismo Socio`)

| Serie de Parejas Mixtas (`Team A` vs `Team B`) | Vacas (`Wins / Total`) | `% Victoria A` Global | IC Wilson 95 % | `% 8 Reyes` | `% 4 Reyes` | Pares Espejo (`+W / =Split / -L`) | $z$ McNemar | $p$-valor Pareado |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`EXTREMA + FAROLERO` vs `OPTIMA + FAROLERO`** | `828 / 1 536` | **`53.91 %`** | `[51.41 %, 56.39 %]` | `51.04 %` | `56.77 %` | `+167 / =494 / -107` | `+3.56` | $3.65 \times 10^{-4}$ |
| **`EXTREMA + PRUDENTE` vs `OPTIMA + PRUDENTE`** | `840 / 1 536` | **`54.69 %`** | `[52.19 %, 57.16 %]` | `53.39 %` | `55.99 %` | `+179 / =482 / -107` | `+4.20` | $2.69 \times 10^{-5}$ |
| **`EXTREMA + ESTANDAR` vs `OPTIMA + ESTANDAR`** | `841 / 1 536` | **`54.75 %`** | `[52.25 %, 57.23 %]` | `54.95 %` | `54.56 %` | `+170 / =501 / -97` | `+4.41` | $1.05 \times 10^{-5}$ |
| **`EXTREMA + OPTIMA` vs `OPTIMA + OPTIMA`** | `889 / 1 536` | **`57.88 %`** | `[55.39 %, 60.32 %]` | `58.85 %` | `56.90 %` | `+167 / =555 / -46` | `+8.22` | $2.02 \times 10^{-16}$ |
| **Agregado Reemplazo 1 Silla (`4` series previas)** | `3 398 / 6 144` | **`55.31 %`** | `[54.06 %, 56.55 %]` | `54.56 %` | `56.05 %` | `+683 / =2032 / -357` | `+10.08` | $7.06 \times 10^{-24}$ |
| **`EXTREMA + OPTIMA` vs `ESTANDAR + FAROLERO`** | `1 270 / 1 536` | **`82.68 %`** | `[80.71 %, 84.49 %]` | `84.11 %` | `81.25 %` | `+512 / =246 / -10` | `+21.93` | $1.53 \times 10^{-106}$ |

**Mecanismo matemático de adaptación al compañero:** `EXTREMA` modela bayesianamente a su propio compañero ( $s _ {\text{socio}}$ ) mediante `getPosteriorSeatProfile(tableMemory, partnerSeat)` sin consultar jamás su identificador de perfil interno:

1. **Filtro de fiabilidad ante socio farolero en apuestas ([extreme-equity-eval.ts:151-154](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/extreme-equity-eval.ts#L151-L154) y [extreme-mus-discard.ts:181-185](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/extreme-mus-discard.ts#L181-L185)):** Aunque el motor prohíbe mentir en las señas (`isSignalValidForHand`), cuando `EXTREMA` juega junto a un perfil impulsivo como `FAROLERO` (que farolea masivamente en las rondas de envite y corta con manos débiles), el estimador posterior de farol en el recuento $\hat{\theta} _ {\text{bluff}}(s _ {\text{socio}})$ ([public-table-memory.ts:115](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/public-table-memory.ts#L115)) supera `0.18`. Automáticamente, `EXTREMA` atenúa el crédito defensivo otorgado al socio mediante el factor $\tau _ {\text{confianza}} = \max(0.55,\ 1 - 1.45\,w _ {\text{muestra}}\,\max(0,\ \hat{\theta} _ {\text{bluff}} - 0.18))$ y desactiva los cortes automáticos por seña ajena (`untrustedPartner`) cuando $w _ {\text{muestra}} > 0.35 \land \hat{\theta} _ {\text{bluff}} > 0.36$, evitando comprometer la mano o aceptar órdagos temerarios junto a un compañero volátil.
2. **Compensación homeostática del umbral de corte ([extreme-mus-discard.ts:228-231](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/extreme-mus-discard.ts#L228-L231)):** Si el socio corta en exceso ( $\hat{\theta} _ {\text{cut}} > 0.42$, típico de `FAROLERO`/`ESTANDAR` en `8 Reyes`), `EXTREMA` eleva su propio umbral en $+2.0\,\gamma _ {\text{comp}} w _ {\text{muestra}}(\hat{\theta} _ {\text{cut}} - 0.42)$ para buscar manos premium cuando el socio sí da Mus; inversamente, si el socio es demasiado pasivo al cortar ( $\hat{\theta} _ {\text{cut}} < 0.18$ ), `EXTREMA` rebaja su umbral en $-2.2\,\gamma _ {\text{comp}} w _ {\text{muestra}}(0.18 - \hat{\theta} _ {\text{cut}})$ asumiendo el mando táctico de la pareja.

---

## 3. El Dilema del Corte vs. Darse Mus, la Asimetría `8 Reyes` / `4 Reyes` y el *Mus Negro*

### 3.1 Combinatoria Exacta del Universo de Manos: `8 Reyes` (`Cerdos`) frente a `4 Reyes`

En el mazo español de 40 cartas ( $\binom{40}{4} = 91\,390$ combinaciones equiprobables de 4 naipes), la función de normalización `getEffectiveRank` colapsa en **`8 Reyes`** los Treses en Reyes (`3 -> 12`) y los Doses en **Pitos** (`2 -> 1`), dejando `8` rangos efectivos $\lbrace 12, 11, 10, 7, 6, 5, 4, 1 \rbrace$, frente a los `10` rangos naturales $\lbrace 12, 11, 10, 7, 6, 5, 4, 3, 2, 1 \rbrace$ de **`4 Reyes`**. Evaluando exhaustivamente `getHandUniverse` ([optimal-hand-model.ts](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/optimal-hand-model.ts)) sobre las `91 390` manos iniciales se obtiene el contraste exacto entre ambos mundos:

#### Tabla 3.1 — Anatomía Combinatoria Exacta de las `91 390` Manos Iniciales (`8 Reyes` vs `4 Reyes`)

| Propiedad Combinatoria en el Reparto Inicial ( $\binom{40}{4} = 91\,390$ ) | Modalidad `8 Reyes` (*Cerdos*) | Modalidad `4 Reyes` (Natural) | Cociente Estructural (`8R / 4R`) | Impacto Directo en la Estrategia Óptima |
| :--- | :---: | :---: | :---: | :--- |
| **Rangos efectivos distintos en el mazo** | `8` (`{12,11,10,7,6,5,4,1}`) | `10` (`{12,11,10,7,6,5,4,3,2,1}`) | `0.80x` | Mayor concentración de colisiones y empates por Mano en `8R`. |
| **Manos canónicas distintas (sin / con *La Rebonita*)** | `330` / `331` | `715` / `716` | `0.46x` | El árbol de estados por jugador es `2.17x` más granular en `4R`. |
| **Densidad de Reyes (`12`) en el mazo (`40` cartas)** | `8 / 40` (**`20.00 %`**) | `4 / 40` (**`10.00 %`**) | **`2.00x`** | En `4R` un solo Rey acompañado de Caballo ya domina la Grande. |
| **Densidad de Pitos (`1`) en el mazo (`40` cartas)** | `8 / 40` (**`20.00 %`**) | `4 / 40` (**`10.00 %`**) | **`2.00x`** | En `4R` un solo Pito con un Dos (`[*, *, 2, 1]`) es Chica fuerte. |
| **Densidad de naipes de `10` puntos para Juego** | `16 / 40` (**`40.00 %`**) | `12 / 40` (**`30.00 %`**) | **`1.33x`** | Robar a `31` tirando una carta suelta es un `33 %` más fértil en `8R`. |
| **Probabilidad individual de llevar `PARES` (cualquiera)** | `51 708 / 91 390` (**`56.58 %`**) | `37 635 / 91 390` (**`41.18 %`**) | **`1.37x`** | En `4R` sube drásticamente el cobro de Pares sin rival (`38.51 %`). |
| — Desglose: `Par Simple` / `Medias` / `Duples` | `47.90 %` / `4.87 %` / `3.81 %` | `37.82 %` / `1.58 %` / `1.78 %` | `1.27x / 3.08x / 2.14x` | Las `Medias` son **más raras que los `Duples`** en `4 Reyes` (`1.58 % < 1.78 %`). |
| **Probabilidad individual de llevar `JUEGO` ( $S \ge 31$ )** | `24 446 / 91 390` (**`26.75 %`**) | `11 715 / 91 390` (**`12.82 %`**) | **`2.09x`** | En `4R` la probabilidad de que nadie lleve Juego (`PUNTO`) se duplica. |
| — Desglose: Probabilidad inicial exacta de **`31`** | `8 380 / 91 390` (**`9.17 %`**) | `3 040 / 91 390` (**`3.33 %`**) | **`2.75x`** | En `8R` un `31` en Postre choca a menudo contra otro `31` en Mano (`EV 2.40` vs `4.30`). |
| **Mano totalmente ciega (`0` Reyes, `0` Pitos, sin Pares ni Juego)** | `2 816 / 91 390` (**`3.08 %`**) | `16 896 / 91 390` (**`18.49 %`**) | **`0.17x`** | En `4R` las manos ciegas (`CIEGO`) son **`6x` más frecuentes** que en `8R`. |
| **Frecuencia exacta de *El Perete* (`4-5-6-7`, $4^4$ palos)** | `256 / 91 390` (**`0.280 %`**) | `256 / 91 390` (**`0.280 %`**) | `1.00x` | Invariante al modo de reyes (`4, 5, 6, 7` no se transforman en `8R`). |

> [!NOTE]
> Fíjese en una joya combinatoria poco conocida del Mus en **`4 Reyes`** revelada por la Tabla 3.1: los **`Duples` (`1.78 %`, `1 629` combinaciones)** son matemáticamente **más frecuentes** que las **`Medias` (`1.58 %`, `1 440` combinaciones)**, porque existen $\binom{10}{2}\binom{4}{2}^2 + 10\binom{4}{4} = 45 \times 36 + 10 = 1\,630$ formas de Duples (en código `[a,a,a,a]` y `[a,a,b,b]`, `1 630 / 91 390 = 1.784 %`), mientras que para Medias solo hay $10 \times \binom{4}{3} \times 36 = 1\,440$ formas (`1.576 %`). En **`8 Reyes`**, en cambio, los dos rangos dobles de `8` cartas (Reyes y Pitos) disparan las Medias al **`4.87 %`** (`2 \times \binom{8}{3} \times 32 + 6 \times \binom{4}{3} \times 36 = 3\,584 + 864 = 4\,448` formas), invirtiendo su rareza relativa frente a los Duples (`3.81 %`).

---

### 3.2 Tasas Empíricas de Corte por Posición, Robo de Mano en Corrido y *Slow-Play* (`Mus Negro`)

En `holdout-evaluation.json` (`musByProfile`) se registraron millones de decisiones reales de `SPEAK_MUS` desglosadas por modalidad y posición (`MANO`, `INTERMEDIO`, `POSTRE` y `CORRIDO`):

#### Tabla 3.2 — Tasas Empíricas de Corte de Mus y Rentabilidad del *Slow-Play* / *Mus Negro* (`holdout-evaluation.json`)

| Perfil CPU | Modalidad | `% Corte MANO` (`Cortes / Oport.`) | `% Corte INTERMEDIO` | `% Corte POSTRE` | `% Corte CORRIDO` | Gradiente Posicional (`Mano - Postre`) | Manos de *Slow-Play* en `POSTRE` | Piedras Netas / Mano en *Slow-Play* (`POSTRE`) | Ocasiones de *Mus Negro* / Mano Ciega Dadas Mus |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`EXTREMA`** | `8_REYES` | **`27.33 %`** (`51 985 / 190 232`) | `22.30 %` | **`20.25 %`** | **`26.88 %`** | **`+7.08 pp`** | `8 438` | **`+1.720`** (`+14 510` piedras) | `11 523` |
| **`OPTIMA`** | `8_REYES` | `24.13 %` (`38 329 / 158 843`) | `20.87 %` | `20.48 %` | `23.81 %` | `+3.65 pp` | `8 064` | `+0.526` (`+4 245` piedras) | `9 700` |
| **`ESTANDAR`** | `8_REYES` | `49.91 %` (`56 620 / 113 451`) | `50.84 %` | `51.33 %` | `49.33 %` | `-1.42 pp` | `519` | `-0.776` (`-403` piedras) | `6 184` |
| **`PRUDENTE`** | `8_REYES` | `49.97 %` (`54 167 / 108 394`) | `50.76 %` | `51.81 %` | `51.04 %` | `-1.84 pp` | `459` | `-0.996` (`-457` piedras) | `5 819` |
| **`FAROLERO`** | `8_REYES` | `55.40 %` (`55 853 / 100 824`) | `55.36 %` | `56.50 %` | `53.85 %` | `-1.10 pp` | `309` | `-2.828` (`-874` piedras) | `5 450` |
| **`EXTREMA`** | `4_REYES` | **`21.70 %`** (`57 545 / 265 162`) | `17.28 %` | **`14.52 %`** | **`21.19 %`** | **`+7.18 pp`** | `8 432` | **`+1.571`** (`+13 249` piedras) | `104 338` |
| **`OPTIMA`** | `4_REYES` | `18.25 %` (`40 651 / 222 751`) | `15.81 %` | `13.90 %` | `17.57 %` | `+4.35 pp` | `7 529` | `+1.227` (`+9 239` piedras) | `85 286` |
| **`ESTANDAR`** | `4_REYES` | `34.55 %` (`57 499 / 166 432`) | `34.82 %` | `34.60 %` | `34.19 %` | `-0.05 pp` | `820` | `-0.054` (`-44` piedras) | `61 798` |
| **`PRUDENTE`** | `4_REYES` | `34.69 %` (`53 408 / 153 969`) | `34.88 %` | `35.21 %` | `34.77 %` | `-0.52 pp` | `673` | `-0.036` (`-24` piedras) | `56 481` |
| **`FAROLERO`** | `4_REYES` | `36.30 %` (`54 306 / 149 610`) | `36.35 %` | `36.81 %` | `35.45 %` | `-0.51 pp` | `504` | `+0.091` (`+46` piedras) | `55 945` |

**Tres lecciones cuantitativas decisivas:**

1. **El gradiente posicional de `+7.1` puntos porcentuales (`Mano` vs `Postre`):** Mientras los perfiles heurísticos (`ESTANDAR`, `PRUDENTE`, `FAROLERO`) son ciegos a la posición y cortan entre el `34 %` y el `56 %` de las veces incluso en el Postre —abortando rondas de descarte beneficiosas y entregando el desempate universal al rival—, `EXTREMA` despliega un **gradiente posicional casi el doble de pronunciado que `OPTIMA`** (`+7.08 pp` vs `+3.65 pp` en `8R`; `+7.18 pp` vs `+4.35 pp` en `4R`). Cortar en **Mano** (o en *Mus corrido* al proclamarse Mano, `26.88 %` en `8R` y `21.19 %` en `4R`) con manos compuestas de `EV >= 1.88..2.09` es matemáticamente ganador porque **congela las manos aún sin hacer de los rivales** y captura el `100 %` de los empates en dos Reyes, Par de Reyes, `31` o `30` de Punto.
2. **Cuándo compensa el *Slow-Play* / *Mus Negro* con jugada hecha:** En [extreme-mus-discard.ts](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/extreme-mus-discard.ts), `EXTREMA` solo ejecuta la trampa de darse Mus con jugada hecha o semifuerte cuando se cumplen simultáneamente seis condiciones estrictas: (a) **ambos miembros de la pareja rival (Mano y su socio) ya han pedido `MUS`**, delatando debilidad colectiva; (b) ninguna pareja está cerca de salirse (`myRem > 8 && oppRem > 8`); (c) es el primer reparto (`discardRounds === 0`); (d) no se sacrifica un `31` ni unos `Duples` hechos; (e) el mejor descarte solo arroja `1` naipe suelto con pérdida esperada $\le 0.38$ puntos de EV; o bien (f) se cazó una seña rival dominante (`TREINTA_Y_UNA` o `DUPLES` con mejor posición) y conviene romper/mejorar para no pagar una sangría anunciada. El resultado empírico es contundente: cuando `EXTREMA` se da Mus con jugada ligada desde el Postre, obtiene **`+1.720` piedras netas por mano en `8 Reyes`** (**`3.27x`** más que las `+0.526` piedras de `OPTIMA`!) y **`+1.571` piedras netas por mano en `4 Reyes`**.

---

### 3.3 Economía Matemática del Descarte (`beforeEv -> afterEv`), Sinergia de Pareja y *El Perete*

#### Tabla 3.3 — Eficiencia Exacta del Descarte por Perfil y Modalidad (`discardsByProfile` en `holdout-evaluation.json`)

| Perfil CPU | Modalidad | Rondas de Descarte | Cartas / Descarte | Distribución Exacta `0 / 1 / 2 / 3 / 4` Naipes (`%`) | `EV` Pre-Robo (`avgEvBefore`) | `EV` Post-Robo (`avgEvAfter`) | Ganancia Neta $\Delta\text{EV}$ | `% Rondas Mejoradas` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`EXTREMA`** | `8_REYES` | `149 257` | **`2.475`** | `0.39 % / 14.51 % / 34.71 % / 38.02 % / 12.36 %` | `-0.0459` | **`+1.9083`** | **`+1.9542`** | **`78.78 %`** |
| **`OPTIMA`** | `8_REYES` | `146 763` | `2.464` | `0.29 % / 14.91 % / 35.53 % / 36.69 % / 12.58 %` | `+0.0236` | `+1.9565` | `+1.9329` | `77.85 %` |
| **`FAROLERO`** | `8_REYES` | `43 363` | `2.773` | `2.07 % / 12.45 % / 17.66 % / 41.73 % / 26.08 %` | `-0.5030` | `+1.3077` | `+1.8107` | `77.81 %` |
| **`ESTANDAR`** | `8_REYES` | `57 199` | `2.669` | `1.47 % / 15.81 % / 20.80 % / 38.24 % / 23.68 %` | `-0.4412` | `+1.3357` | `+1.7769` | `77.28 %` |
| **`PRUDENTE`** | `8_REYES` | `53 802` | `2.661` | `1.53 % / 15.90 % / 20.98 % / 38.13 % / 23.46 %` | `-0.4412` | `+1.3164` | `+1.7576` | `77.02 %` |
| **`EXTREMA`** | `4_REYES` | `358 365` | **`2.335`** | `0.13 % / 19.32 % / 36.73 % / 34.51 % / 9.30 %` | `+0.2855` | **`+1.8646`** | **`+1.5792`** | **`75.03 %`** |
| **`OPTIMA`** | `4_REYES` | `324 010` | `2.284` | `0.10 % / 21.92 % / 36.25 % / 32.94 % / 8.79 %` | `+0.3753` | `+1.9463` | `+1.5710` | `74.23 %` |
| **`FAROLERO`** | `4_REYES` | `154 166` | `3.044` | `0.44 % / 7.19 % / 21.70 % / 28.81 % / 41.85 %` | `+0.0633` | `+1.2563` | `+1.1930` | `66.44 %` |
| **`ESTANDAR`** | `4_REYES` | `179 216` | `3.009` | `0.38 % / 7.75 % / 22.87 % / 28.62 % / 40.38 %` | `+0.1079` | `+1.2977` | `+1.1898` | `66.08 %` |
| **`PRUDENTE`** | `4_REYES` | `163 531` | `3.008` | `0.41 % / 7.71 % / 22.94 % / 28.58 % / 40.37 %` | `+0.1100` | `+1.2845` | `+1.1745` | `65.79 %` |

La Tabla 3.3 expone el **segundo gran abismo técnico entre CPUs elementales y CPUs combinatorias**:

- En `4 Reyes`, `ESTANDAR`, `PRUDENTE` y `FAROLERO` tiran las **4 cartas más del `40 %` de las veces** (`3.01`–`3.04` cartas de media), desperdiciando Caballos, Doses y parejas bajas útiles, lo que hunde su ganancia esperada por descarte a **`+1.17`–`+1.19` EV** (`66 %` de mejora). `EXTREMA`, en cambio, evalúa exhaustivamente por DFS las $2^4 - 1 = 15$ máscaras posibles sobre el mazo no visto ( $\binom{36}{k}$ combinaciones exactas en `computeSynergyKeepEv`), tirando `4` naipes solo el **`9.30 %`** de las veces en `4 Reyes` (`12.36 %` en `8 Reyes`) y liderando a las cinco CPUs tanto en **ganancia neta por ronda (`+1.9542` EV en `8R` y `+1.5792` EV en `4R`)** como en **probabilidad de mejora efectiva (`78.78 %` en `8R` y `75.03 %` en `4R`)**.
- **Descarte complementario a la seña del compañero (`evaluateSynergyTupleEv`):** Aunque el EV individual post-robo de `EXTREMA` (`+1.9083` en `8R`) parezca `0.048` menor que el de `OPTIMA` (`+1.9565`), ello se debe a que `OPTIMA` optimiza egoístamente su propia mano ignorando qué lances ya tiene cubiertos su socio. Cuando el compañero de `EXTREMA` seña `TRES_REYES` o `DOS_REYES` (`PARTNER_GRANDE`), `EXTREMA` penaliza quedarse con un Rey aislado inútil (`-0.32`) y bonifica retener **Pitos** para cubrir la Chica (`+0.42` con $\ge 2$ Pitos) o buscar Juego (`+0.28`), sacrificando EV solitario redundante para maximizar el **EV conjunto de los 4 lances de la pareja**.
- **Gestión de *El Perete* (`0` naipes descartados):** La primera columna del histograma (`0.39 %` = `583` rondas de `EXTREMA` en `8R` y `0.13 %` = `472` rondas en `4R`) captura exactamente los episodios de **`PERETE_FORCED_MUS`**: cuando un rival o compañero canta *¡Perete!* (`4-5-6-7`) y obliga al Mus a toda la mesa, `EXTREMA` protege íntegros (`0` descartes) sus `31`, `Duples` o *La Rebonita* ya ligados, o bien, si ella misma porta el `4-5-6-7` (`evaluateRankTupleEv = 0.35`), utiliza su prioridad absoluta de habla (`peretePrioritySeats`) para forzar un nuevo reparto destruyendo las manos hechas de los rivales cuando el marcador no amenaza salida inmediata.

---

## 4. Economía Real de los Cuatro Lances (`Grande`, `Chica`, `Pares`, `Juego` y `Punto`)

### 4.1 Radiografía Exacta de las `9 789 005` Piedras Liquidadas en el *Holdout* (`8 Reyes` vs `4 Reyes`)

Agregando las `1 246 538` manos completas del *holdout* (`570 184` manos en `8 Reyes` con `4 912 354` piedras cobradas y `676 354` manos en `4 Reyes` con `4 876 651` piedras cobradas; media de **`8.62` piedras/mano en `8 Reyes`** frente a **`7.21` piedras/mano en `4 Reyes`**, razón por la cual las vacas en `4 Reyes` duran más manos), obtenemos la contabilidad exacta de la economía real del Mus:

#### Tabla 4.1 — Distribución Empírica de Resoluciones y Piedras Cobradas por Lance (`holdout-evaluation.json`)

| Modalidad | Lance | Manos que Alcanzan el Lance | `% Omitido` (`Skipped`) | `% Sin Rival` (`Uncont.`) | `% En Paso` | `% Quiero` (Numérico) | `% Dejada` (`Env.+Ord.`) | `% Órdago Querido` | Piedras Totales del Lance | **`% del Total de Piedras`** | `% Piedras de Dejada en Lance` |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`8_REYES`** | **`GRANDE`** | `570 184` | `0.00 %` | `0.00 %` | `24.96 %` | `22.97 %` | `51.17 %` | `0.90 %` | `857 684` | **`17.46 %`** | `32.87 %` |
| **`8_REYES`** | **`CHICA`** | `563 407` | `0.00 %` | `0.00 %` | `32.59 %` | `15.94 %` | `50.84 %` | `0.63 %` | `732 566` | **`14.91 %`** | `37.51 %` |
| **`8_REYES`** | **`PARES`** | `558 128` | `1.96 %` | `25.29 %` | `19.26 %` | `22.93 %` | `30.30 %` | `0.27 %` | `1 617 791` | **`32.93 %`** | `33.87 %` |
| **`8_REYES`** | **`JUEGO`** | `555 487` | **`15.08 %`** | `56.69 %` | `5.23 %` | `8.86 %` | `13.59 %` | `0.56 %` | `1 532 221` | **`31.19 %`** | `16.30 %` |
| **`8_REYES`** | **`PUNTO`** | `83 741` | `0.00 %` | `0.00 %` | `29.04 %` | `20.23 %` | `49.48 %` | `1.25 %` | `172 092` | **`3.50 %`** | `43.05 %` |
| **`4_REYES`** | **`GRANDE`** | `676 354` | `0.00 %` | `0.00 %` | `27.18 %` | `19.97 %` | `52.15 %` | `0.70 %` | `935 082` | **`19.17 %`** | `36.97 %` |
| **`4_REYES`** | **`CHICA`** | `668 361` | `0.00 %` | `0.00 %` | `29.96 %` | `15.69 %` | `53.79 %` | `0.56 %` | `854 577` | **`17.52 %`** | `41.22 %` |
| **`4_REYES`** | **`PARES`** | `661 171` | `6.23 %` | **`38.51 %`** | `16.06 %` | `16.81 %` | `22.26 %` | `0.12 %` | `1 451 633` | **`29.77 %`** | `28.77 %` |
| **`4_REYES`** | **`JUEGO`** | `658 850` | **`30.90 %`** | `56.48 %` | `2.20 %` | `4.42 %` | `5.85 %` | `0.15 %` | `1 231 070` | **`25.24 %`** | `9.70 %` |
| **`4_REYES`** | **`PUNTO`** | `203 577` | `0.00 %` | `0.00 %` | `29.86 %` | `17.67 %` | `51.63 %` | `0.85 %` | `404 289` | **`8.29 %`** | `46.96 %` |

**Descomposición económica y asimetría estructural `8 Reyes` vs `4 Reyes`:**

1. **La Ley `64 % / 32 %` en `8 Reyes`:** Aunque el jugador novato percibe los cuatro lances como simétricos, en `8 Reyes` **`PARES` (`32.93 %`) y `JUEGO` (`31.19 %`) producen el `64.12 %` de todas las piedras del partido**, casi el doble que `GRANDE` (`17.46 %`) y `CHICA` (`14.91 %`) juntos (`32.37 %`), porque en `PARES` y `JUEGO` los tantos intrínsecos de **ambos compañeros** (`Par=1, Medias=2, Duples=3`; `31=3, otro Juego=2`) se suman siempre al envite o a la dejada. Entretanto, `PUNTO` solo aparece en el **`15.08 %`** de las manos (`83 741 / 555 487`) y aporta apenas el **`3.50 %`** de las piedras.
2. **El vuelco tectónico en `4 Reyes`:** Al retirar los Cerdos y Pitos doblados, las manos donde los cuatro jugadores declaran *"Juego: No"* **se duplican del `15.08 %` al `30.90 %`** (`203 577 / 658 850`), multiplicando por **`2.37x` el peso relativo del `PUNTO` (`3.50 % -> 8.29 %`)**. A la vez, las manos sin Pares en toda la mesa se triplican (`1.96 % -> 6.23 %`), los Pares cobrados de paso sin oposición suben del `25.29 %` al **`38.51 %`**, y el peso conjunto de `GRANDE + CHICA + PUNTO` escala del `35.87 %` al **`44.98 %`** del marcador total. Esto explica numéricamente por qué `EXTREMA` necesitaba umbrales independientes (`openValueEdge4R = 0.4799` frente a `openValueEdge8R = 0.6297`).

---

### 4.2 Contribución Exacta de las Dejadas (*"Tantos de No"*) por Vía de Liquidación

#### Tabla 4.2 — Origen Global de Todas las Piedras Cobradas por Mecanismo Reglamentario

| Vía de Resolución del Lance | Piedras en `8 Reyes` | `% en 8 Reyes` | Piedras en `4 Reyes` | `% en 4 Reyes` | Naturaleza Estratégica del Cobro |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`QUIERO` (Envite numérico aceptado)** | `1 479 464` | **`30.12 %`** | `1 297 984` | **`26.62 %`** | Extracción de valor al mostrar naipes + bonificaciones intrínsecas. |
| **`DEJADA` (`NO_QUIERO` a envite/reenvite)** | `1 428 520` | **`29.08 %`** | `1 424 791` | **`29.22 %`** | **Cobro inmediato en vivo** (`+1` o apuesta previa) + intrínsecos de Pares/Juego/Punto al cierre. |
| **`UNCONTESTED` (Pares o Juego sin rival)** | `1 084 055` | **`22.07 %`** | `1 283 865` | **`26.33 %`** | Renta pura de calidad de descarte y selección del momento de corte. |
| **`PASS` (`Paso` unánime de los elegibles)** | `553 520` | **`11.27 %`** | `603 083` | **`12.37 %`** | Cobro pasivo de `+1` (Grande/Chica/Punto) o valor propio (Pares/Juego), altamente dependiente de la Mano. |
| **`ORDAGO` (Aceptado + Dejada ante Órdago)** | `366 795` | **`7.47 %`** | `266 928` | **`5.47 %`** | Cierre súbito del juego o robo extremo con apuesta previa comprometida. |
| **TOTAL AUDITADO** | **`4 912 354`** | **`100.00 %`** | **`4 876 651`** | **`100.00 %`** | **En `4 Reyes`, las Dejadas (`29.22 %`) superan incluso a los `Quiero` (`26.62 %`) como 1.ª fuente de piedras.** |

El dato es demoledor: **casi el `30 %` de todas las piedras de una partida de Mus provienen de `DEJADAS`** (y en `4 Reyes` constituyen literalmente la **primera fuente absoluta de puntuación**, por delante de los envites queridos!). En `GRANDE` y `CHICA`, más del **`50 %` de todas las manos terminan en `NO_QUIERO`** (`51.17 %` y `50.84 %` en `8R`; `52.15 %` y `53.79 %` en `4R`). Y en `PUNTO`, gracias a la regla oficial de doble impacto de la dejada (`+1` inmediato al decir `No quiero` más `+1` adicional por el Punto en mesa al cierre si nadie se salió antes), las dejadas generan el **`43.05 %` de las piedras en `8 Reyes` y el `46.96 %` en `4 Reyes`**. Quien renuncia a robar en `NO_BET` tras el paso rival (`ESTANDAR` y `PRUDENTE`) regala sistemáticamente casi un tercio de la economía del juego.

---

### 4.3 Anatomía del Farol (`strength < 0.42`), el `Órdago` y la Defensa por Zona de Marcador

En el *holdout* se lanzaron **`136 563` órdagos**, de los cuales fueron aceptados **`26 350` (`19.30 %`)**. Desagregando la telemetría de apuestas (`bettingByProfile` y `bettingByProfileLance`) a través de las cuatro zonas del tanteo —`OPENING` ( $\max(s _ A, s _ B) < 15$ ), `MIDGAME` ( $15 \le \max < T - 8$ ), `ENDGAME` ( $T - 8 \le \max < T - 5$ ) y **`PARA_SALIRSE`** ( $\min(T - s _ A, T - s _ B) \le 5$ )—, se revela con nitidez quirúrgica dónde gana `EXTREMA` a `OPTIMA` y a `FAROLERO`:

#### Tabla 4.3 — Perfil Comparado de Agresión, Rentabilidad del Farol y Disciplina Defensiva (`holdout-evaluation.json`)

| Perfil CPU | Zona de Marcador | `% Apertura` en `NO_BET` | `% Aperturas Ligeras` (`<0.42`) | `% Órdagos` / Aperturas | `% Defensa NO_QUIERO` | `% Defensa QUIERO` | Dejadas Ganadas de Farol | Showdowns Ganados / Perdidos de Farol | **Saldo Neto de Faroles (Piedras)** | **EV Neto / Env. Ligero** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`EXTREMA`** | `OPENING` | `40.44 %` | `43.78 %` | `2.82 %` | `86.85 %` | `9.82 %` | `121 491` | `27 376 / 45 847` | **`+73 769`** | `+0.3788` |
| **`EXTREMA`** | `MIDGAME` | `40.52 %` | `44.01 %` | `2.58 %` | `86.60 %` | `10.03 %` | `97 132` | `21 273 / 36 543` | **`+57 359`** | `+0.3701` |
| **`EXTREMA`** | `ENDGAME` | `40.52 %` | `44.72 %` | `2.39 %` | `86.61 %` | `10.06 %` | `25 026` | `5 430 / 9 095` | **`+15 239`** | `+0.3844` |
| **`EXTREMA`** | **`PARA_SALIRSE`** | **`40.82 %`** | **`45.32 %`** | **`11.23 %`** | `83.18 %` | `13.91 %` | `39 538` | `9 167 / 12 802` | **`+46 366`** | **`+0.7117`** |
| **`EXTREMA`** | **TOTAL GLOBAL** | **`40.52 %`** | **`44.15 %`** | **`3.88 %`** | **`86.24 %`** | **`10.47 %`** | **`283 187`** | **`63 246 / 104 287`** | **`+192 733`** | **`+0.4241`** |
| **`OPTIMA`** | `PARA_SALIRSE` | `37.08 %` | `36.46 %` | `13.35 %` | `70.87 %` | `24.45 %` | `22 902` | `5 384 / 6 526` | `+29 528` | `+0.8095` |
| **`OPTIMA`** | **TOTAL GLOBAL** | **`36.87 %`** | **`35.80 %`** | **`4.87 %`** | **`72.01 %`** | **`22.69 %`** | **`164 606`** | **`36 503 / 54 960`** | **`+107 452`** | **`+0.4206`** |
| **`FAROLERO`** | **TOTAL GLOBAL** | **`37.53 %`** | **`40.71 %`** | **`7.25 %`** | **`60.04 %`** | **`37.91 %`** | **`143 464`** | **`14 929 / 71 192`** | **`-3 030`** | **`-0.0130`** |
| **`ESTANDAR`** | **TOTAL GLOBAL** | **`16.20 %`** | `0.00 %` | `7.35 %` | `85.97 %` | `13.23 %` | `0` | `0 / 0` | `0` | `0.0000` |
| **`PRUDENTE`** | **TOTAL GLOBAL** | **`7.93 %`** | `0.00 %` | `0.00 %` | `86.07 %` | `13.93 %` | `0` | `0 / 0` | `0` | `0.0000` |

Observemos con lupa por qué los envites con mano individual ligera (`strength < 0.42`) de `EXTREMA` ganan **`+192 733` piedras netas (`+0.4241` piedras por ataque)** mientras que los de `FAROLERO` pierden **`-3 030` piedras (`-0.0130`)**:

1. **Farol posicional y envite-cebo hacia el compañero señado:** `FAROLERO` farolea fuera de posición y sin información, por lo que cuando le pagan (`86 121` showdowns) **solo gana el `17.33 %` (`14 929 / 86 121`)**. En cambio, `EXTREMA` solo ejecuta envites con mano propia `< 0.42` en dos situaciones de altísima expectativa ([extreme-betting.ts](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/extreme-betting.ts)): (a) **robo en última palabra** (`allRivalsChecked && !partnerAfterMe`, cuando ambos rivales ya declararon debilidad diciendo `Paso` y no se interceptó seña rival fuerte), o (b) **envite-cebo (`partnerBaitBetFreq = 0.5616`)** cuando el compañero sentado detrás señó jugada máxima (`TREINTA_Y_UNA`, `DUPLES`, `TRES_REYES` o `TRES_ASES`) sin haber sido cazado. Gracias a ello, cuando un rival paga el ataque ligero de `EXTREMA`, **la pareja de `EXTREMA` gana el `37.75 %` de los showdowns (`63 246 / 167 533`, más del doble que `FAROLERO`!)**, además de embolsarse `283 187` dejadas limpias. Asimismo, en `JUEGO` —donde los elegibles ya han declarado tener $\ge 31$—, tanto `EXTREMA` como `OPTIMA` registran exactamente **`0` faroles** (`bluffOpens = 0` sobre `58 701` aperturas de `EXTREMA` en `JUEGO`).
2. **La diferencia defensiva `10.47 %` vs `22.69 %` de `QUIERO`:** En defensa, `OPTIMA` dice `QUIERO` el **`22.69 %`** de las veces (`44.42 %` en `PARES`, `33.18 %` en `JUEGO`, `24.45 %` en *"Para salirse"*), pagando envites rivales polarizados donde solo ganaba una fracción insuficiente de las veces. `EXTREMA` comprime su tasa global de `QUIERO` al **`10.47 %`** (`86.24 %` `NO_QUIERO` —incluyendo las delegaciones tácticas del primer defensor hacia su compañero— más `3.00 %` de contraataque en `REENVIDO`/`ORDAGO`), prefiriendo ceder `-1` piedra hoy antes que financiar los `Reenvidos` y bonos dobles del rival.

---

### 4.4 Valoración Markoviana Exacta $W _ T(s _ A, s _ B)$ y Horizonte Secuencial de Liquidación

El error conceptual más costoso de las CPUs heurísticas —e incluso parcialmente de `OPTIMA`— consiste en evaluar apuestas con *pot-odds* lineales en piedras ( $\frac{\text{coste}}{\text{bote}}$ ). Cuando el marcador está `38–38` a `40` piedras, ganar `+2` piedras vale el **`100 %` del juego**, ganar `+10` piedras vale exactamente **lo mismo (`100 %`, cero utilidad marginal por encima de `40`)**, mientras que ceder `-1` piedra de dejada (`38 -> 39`) deja al rival a una sola piedra en `GRANDE` de la siguiente mano, pero ceder `-2` piedras (`38 -> 40`) pierde el juego en el acto (*«¡Fuera!»*).

En [extreme-game-equity.ts](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/extreme-game-equity.ts), `EXTREMA` precomputa mediante programación dinámica retrógrada dos matrices exactas $W _ {40}(s, o)$ y $W _ {30}(s, o)$ sobre $(s, o) \in \lbrace 0..T \rbrace^2$ usando el núcleo empírico simétrico de cobro $\mathcal{K} = \lbrace (1, 0.40), (2, 0.24), (3, 0.15), (4, 0.09), (5, 0.05), (6, 0.03), (8, 0.02), (40, 0.02) \rbrace$:


$$
W _ T(s, o) = \begin{cases} 1 & \text{si } s \ge T \land o < T, \\ 0 & \text{si } o \ge T \land s < T, \\ \frac{1}{2} & \text{si } s = o, \\ \displaystyle\sum _ {(d, p) \in \mathcal{K}} \frac{p}{2}\Big[W _ T\big(\min(T, s + d), o\big) + W _ T\big(s, \min(T, o + d)\big)\Big] & \text{si } s \ne o \text{ y } s, o < T. \end{cases}
$$



Ante cualquier envite rival con pérdida de dejada $d _ {\text{fold}}$, apuesta comprometida total $B$ y bonificaciones intrínsecas esperadas $(b _ {\text{propio}}, b _ {\text{rival}})$, `computeGameEquityCallThreshold` traduce toda decisión al espacio exacto de probabilidad de ganar el juego:


$$
W _ {\text{win}} = W _ T(s + B + b _ {\text{propio}},\ o), \quad W _ {\text{lose}} = W _ T(s,\ o + B + b _ {\text{rival}}), \quad W _ {\text{fold}} = \begin{cases} 0 & \text{si } o + d _ {\text{fold}} \ge T\ \text{(¡Fuera! en vivo)}, \\ W _ T(s,\ o + d _ {\text{fold}} + b _ {\text{rival}}) & \text{en otro caso}, \end{cases}
$$




$$
\tau _ {\text{call}}^{\text{Markov}} = \text{clamp} _ {[0,1]}\!\left(\frac{W _ {\text{fold}} - W _ {\text{lose}}}{W _ {\text{win}} - W _ {\text{lose}}}\right), \qquad \tau _ {\text{órdago}}^{\text{Markov}} = W _ T\big(s,\ o + \max(0, d _ {\text{fold}})\big).
$$



A esto se suma `computeEndgameHorizon(view, lance)`, que propaga mediante convolución discreta (`foldRivalStoneEvent`) la masa de probabilidad de que el rival alcance $T$ en los lances **anteriores** ya cerrados de la misma mano (`GRANDE -> CHICA -> PARES -> JUEGO/PUNTO`), activando tres interruptores tácticos letales en `PARA_SALIRSE` (donde los órdagos de `EXTREMA` suben del `2.82 %` al **`11.23 %`**):

1. **Cláusula de Salida Garantizada Previa (`myGuaranteedPriorExit`):** Si `EXTREMA` ya tiene garantizadas matemáticamente las piedras para salirse en un lance anterior (por ejemplo, `GRANDE` ganada con `4` Reyes o `PARES` sin rival), **jamás regala acción en lances posteriores** (`PASO` en ataque y `NO_QUIERO` en defensa siempre que la dejada no saque al rival en vivo).
2. **`Órdago` Tapón de Supervivencia (`oppThreatensEarlyExit >= 0.84`):** Si al rival le faltan $\le 3$ piedras y un lance anterior cerrado en `Paso` o `Quiero` le otorga $\ge 0.84$ (`84 %`) de probabilidad de cantar *«¡Fuera!»* antes de llegar al final del recuento, `EXTREMA` lanza **`LANCE_ORDAGO`** preventivo en el lance actual con equidad moderada ( $\ge 0.58 - \text{endgameDesperationBoost} = 0.3318$ ), porque esperar al recuento equivale a perder con probabilidad $\ge 0.84$ (`84 %`).
3. **Defensa obligatoria contra salida por dejada (`dejadaLosesGameToRival`):** Si decir `NO_QUIERO` entrega al rival la piedra inmediata que cierra el juego ( $o + d _ {\text{fold}} \ge T$ ), $W _ {\text{fold}} = 0$ fuerza la defensa activa siempre que exista equidad positiva (o delega en el compañero si este aún habla detrás con mejor mano).

---

## 5. El Valor Cuantitativo de la Información: Señas Táctiles, Silencio de Mano y *Caza*

### 5.1 Intercepción Dual de Pareja y Utilidad Bayesiana de Emisión

En el motor reglamentario de Musete (`signalsMode === "DIGITAL_TACTIL"`, fuera de *Mus corrido y sin señas*), cuando un jugador emite una seña hacia su compañero durante `SPEAK_MUS`, cada uno de los **dos rivales** dispone de una oportunidad independiente de interceptarla (*cazarla*) con probabilidad nominal por asiento $p _ {\text{caza}} \in [0, 1]$ operando exclusivamente sobre la bandera pública `canIntercept` (sin filtrar jamás el código de la seña antes de lograr la caza). Por independencia de los dos oponentes, la **probabilidad teórica de intercepción por el equipo rival** es cóncava y crece casi el doble de rápido cerca del origen:


$$
P _ {\text{equipo}}(p _ {\text{caza}}) = 1 - (1 - p _ {\text{caza}})^2 = 2p _ {\text{caza}} - p _ {\text{caza}}^2.
$$



Así, una probabilidad individual aparentemente modesta de $p _ {\text{caza}} = 0.25$ por silla se traduce en un **`43.75 %` de probabilidad de que la pareja rival cace la seña**, y $p _ {\text{caza}} = 0.50$ eleva la caza de equipo al **`75.00 %`**.

Mientras `OPTIMA`, `ESTANDAR`, `PRUDENTE` y `FAROLERO` emiten señas con probabilidades fijas independientes del nivel de caza observado en la mesa, `EXTREMA` ([bot-signals.ts](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/bot-signals.ts)) mantiene en `PublicTableMemory` un estimador Beta-Binomial en línea del riesgo efectivo de intercepción sufrido por su pareja ( $\text{Prior Beta}(1.08, 1.92)$ centrado en $0.36$ ):


$$
\hat{r} _ {\text{caza}} = \frac{I _ {\text{equipo}} + 3 \cdot 0.36}{E _ {\text{equipo}} + 3}, \qquad r _ {\text{efectivo}} = \begin{cases} \max(0.58,\ \hat{r} _ {\text{caza}}) & \text{si ya nos cazaron en la ronda actual}, \\ \hat{r} _ {\text{caza}} & \text{en otro caso}, \end{cases}
$$



y solo emite una seña veraz con utilidad intrínseca $u _ {\text{base}} \in [0.44, 0.78]$ cuando su utilidad informacional neta supera `signalEmitMinUtility = 0.3063`:


$$
U _ {\text{neta}} = u _ {\text{base}} + b _ {\text{coord}} - \mathbb{I} _ {\text{ManoAutónoma}}\,\underbrace{\lambda _ {\text{silencio}}} _ {0.7371} - r _ {\text{efectivo}}\,c _ {\text{fuga}} \ge 0.3063.
$$



Aquí el término **Silencio de Mano ( $\lambda _ {\text{silencio}} = 0.7371$ )** captura una verdad profunda del Mus presencial de campeonato: si eres **Mano** fuera del final apretado (`myRem > 6 && oppRem > 6`) y ya llevas `31`, `Duples` o fuerza compuesta suficiente para decir `CORTAR_MUS` tú mismo en este turno, *hacer la seña antes de cortar tiene valor de coordinación casi nulo en el Mus pero regala gratis tu radiografía exacta a los dos rivales si te cazan*. Simétricamente, cuando `EXTREMA` caza una seña rival $S$, su evaluador `computeExtremeLanceEquity` ([extreme-equity-eval.ts:212](file:///c:/Users/CarlosCasadoPalomo/Documents/Musete/packages/mus-engine/src/bots/extreme-equity-eval.ts#L212)) colapsa el peso combinatorio de toda mano rival incompatible con $S$ a $\varepsilon _ {\text{residual}} = \max(0.02,\ 1 - 0.9360 + 0.35\max(0, \hat{\theta} _ {\text{bluff}} - 0.16)) \approx 0.064$ y descuenta del mazo residual del otro rival los Reyes o Pitos bloqueados (`buildSpilloverDeck`).

---

### 5.2 El Barrido Paramétrico de 8 Puntos (`signal-caza-sweep.json`, `11 264` Vacas CRN)

Para cuantificar sin ruido de barajeo el impacto exacto de las señas y de su intercepción, se disputaron **`1 408` vacas por punto** (`11 264` vacas y `475 133` manos en total) reutilizando exactamente los mismos repartos base CRN a lo largo de `8` regímenes: `PRESENCIAL_FISICO` (cero señas digitales) y `DIGITAL_TACTIL` con $p _ {\text{caza}} \in \lbrace 0, 0.10, 0.20, 0.25, 0.35, 0.50, 0.75 \rbrace$ (`0 %` a `75 %`):

#### Tabla 5.1 — Barrido Completo de 8 Puntos de Señas e Intercepción (`signal-caza-sweep.json`)

| Punto del Barrido (`pointKey`) | $p _ {\text{caza}}$ Silla | $P _ {\text{equipo}}$ Teórica | $P _ {\text{equipo}}$ Empírica | `% EXTREMA` Global (`1 024` vacas) | **`% EXTREMA vs OPTIMA`** (`256` vacas, IC 95 %) | Espejo vs `OPTIMA` (`+W/=S/-L`) | Elo `EXTREMA` / `OPTIMA` ( $\Delta$ Elo) | `% Emisión MANO` (`EXT` vs `OPT`) | `% Emisión INTERM.` (`EXT` vs `OPT`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`PRESENCIAL_FISICO`** | `0 %` | `0.00 %` | `0.00 %` | `67.68 %` | **`64.06 %`** `[58.02 %, 69.69 %]` | `+42 / =80 / -6` | `1797.2 / 1708.5` (`+88.7`) | `0.00 % / 0.00 %` | `0.00 % / 0.00 %` |
| **`TACTIL_P00`** | `0 %` | `0.00 %` | `0.00 %` | `66.70 %` | **`62.89 %`** `[56.82 %, 68.58 %]` | `+40 / =81 / -7` | `1769.9 / 1690.5` (`+79.4`) | `24.80 % / 23.30 %` | `40.98 % / 28.55 %` |
| **`TACTIL_P10`** | `10 %` | `19.00 %` | `18.94 %` | `67.19 %` | **`63.28 %`** `[57.22 %, 68.95 %]` | `+38 / =86 / -4` | `1783.8 / 1700.0` (`+83.8`) | `24.54 % / 23.42 %` | `39.04 % / 28.55 %` |
| **`TACTIL_P20`** | `20 %` | `36.00 %` | `35.73 %` | `68.26 %` | **`66.41 %`** `[60.42 %, 71.91 %]` | `+48 / =74 / -6` | `1782.1 / 1683.8` (`+98.3`) | `22.88 % / 23.78 %` | `34.49 % / 28.60 %` |
| **`TACTIL_P25`** | `25 %` | `43.75 %` | `43.85 %` | `68.07 %` | **`66.80 %`** `[60.82 %, 72.28 %]` | `+52 / =67 / -9` | `1801.9 / 1704.4` (`+97.5`) | `21.48 % / 23.64 %` | `31.71 % / 28.45 %` |
| **`TACTIL_P35`** | `35 %` | `57.75 %` | `58.00 %` | `68.46 %` | **`67.19 %`** `[61.22 %, 72.65 %]` | `+51 / =70 / -7` | `1819.0 / 1719.9` (`+99.1`) | `17.55 % / 24.12 %` | `26.48 % / 28.77 %` |
| **`TACTIL_P50`** | `50 %` | `75.00 %` | `75.51 %` | `68.85 %` | **`69.92 %`** `[64.04 %, 75.21 %]` | **`+56 / =67 / -5`** | `1810.5 / 1699.9` (**`+110.6`**) | **`13.12 %`** / `23.99 %` | `22.41 % / 28.71 %` |
| **`TACTIL_P75`** | `75 %` | `93.75 %` | `93.88 %` | **`69.43 %`** | **`67.19 %`** `[61.22 %, 72.65 %]` | `+52 / =68 / -8` | **`1840.8`** / `1740.8` (`+100.0`) | **`10.14 %`** / `23.88 %` | `20.29 % / 28.69 %` |

```mermaid
xychart-beta
    title "Guerra de Informacion: Victoria EXTREMA vs OPTIMA y Silencio Adaptativo segun p_caza"
    x-axis ["Fisico", "p=0%", "p=10%", "p=20%", "p=25%", "p=35%", "p=50%", "p=75%"]
    y-axis "Porcentaje (%)" 0 --> 75
    line "Victoria EXTREMA vs OPTIMA (%)" [64.06, 62.89, 63.28, 66.41, 66.80, 67.19, 69.92, 67.19]
    line "Emision EXTREMA en Intermedio (%)" [0.00, 40.98, 39.04, 34.49, 31.71, 26.48, 22.41, 20.29]
    line "Emision EXTREMA en Mano (%)" [0.00, 24.80, 24.54, 22.88, 21.48, 17.55, 13.12, 10.14]
    line "Emision Estatica OPTIMA en Mano (%)" [0.00, 23.30, 23.42, 23.78, 23.64, 24.12, 23.99, 23.88]
```

### 5.3 Interpretación Teórico-Informacional: El Umbral Crítico $p _ {\text{caza}}^{*} \approx 0.20$ (`20 %`) y la Divergencia Adaptativa

La Tabla 5.1 y la gráfica superior constituyen una demostración experimental de libro de texto sobre **control dual de información en juegos de equipo**:

1. **Concordancia exacta del canal estocástico:** La tasa empírica de intercepción de equipo reproduce hasta la décima de punto la ley teórica $1 - (1 - p)^2$ en los siete puntos táctiles (`18.94 %` vs `19.00 %`, `35.73 %` vs `36.00 %`, `43.85 %` vs `43.75 %`, `58.00 %` vs `57.75 %`, `75.51 %` vs `75.00 %`, `93.88 %` vs `93.75 %`).
2. **En canal inmune ( $p _ {\text{caza}} = 0$ (`0 %`)), `EXTREMA` maximiza el ancho de banda:** Cuando nadie puede cazar señas (`TACTIL_P00`), `EXTREMA` se comunica intensamente desde las sillas intermedias y de Postre (`40.98 %` y `40.70 %` de emisión frente al `28.55 %` y `25.94 %` de `OPTIMA`), reservando ya en Mano su disciplina de silencio (`24.80 %`).
3. **El umbral crítico $p _ {\text{caza}}^{*} \approx 0.20$ (`20 %`) ( $P _ {\text{equipo}} \approx 0.36$ (`36 %`)):** A partir de $p _ {\text{caza}} = 0.20$ (`20 %`), los emisores estáticos sufren una degradación severa de EV por fuga informacional: en `TACTIL_P20`, las manos cazadas de `OPTIMA` caen de `+1.368` a `+1.286` piedras/mano y las de `FAROLERO` se hunden de `+1.096` a `+0.900` piedras/mano (`cazaStoneSwing = +0.196` en $p = 0.20$ (`20 %`), `+0.264` en $p = 0.25$ (`25 %`) y **`+0.377` piedras/mano perdidas por caza en $p = 0.50$ (`50 %`)**), porque siguen emitiendo ciegamente al mismo ritmo (`OPTIMA` en Mano: `23.30 % -> 23.99 % -> 23.88 %`; `FAROLERO` en Mano: `36.87 % -> 36.70 % -> 36.32 %`).
4. **Inmunidad adaptativa y contra-explotación de `EXTREMA`:** A medida que $p _ {\text{caza}}$ sube de `0 %` a `75 %`, el rastreador bayesiano $\hat{r} _ {\text{caza}}$ de `EXTREMA` estrangula progresivamente las señas prescindibles: **reduce su emisión en Mano un `-59.1 %` relativo (`24.80 % -> 13.12 % -> 10.14 %`)** y a la mitad en Intermedio (`40.98 % -> 20.29 %`). Como solo emite en alta caza cuando coordina cierres críticos o cañones extremos (`avgCleanNetStones` sube de `+1.361` en $p = 0$ (`0 %`) a **`+2.400` piedras/mano** en $p = 0.50$ (`50 %`)), y simultáneamente explota con confianza `0.9360` el diluvio de señas cazadas a `OPTIMA`, **la ventaja directa de `EXTREMA` sobre `OPTIMA` crece de `62.89 %` ( $p = 0$ (`0 %`)) a `66.41 %` ( $p = 0.20$ (`20 %`)), `67.19 %` ( $p = 0.35$ (`35 %`)) y alcanza un pico devastador del `69.92 %` en $p = 0.50$ (`50 %`)** (`+56` barridos espejo contra `-5`, brecha de **`+110.6` puntos Elo**, $p = 1.54 \times 10^{-10}$ ). Asimismo, en las manos elegibles donde `EXTREMA` elige guardar silencio táctico en el *holdout* (`296 538` manos silenciosas), mantiene un saldo **positivo de `+0.141` piedras/mano** (`+41 677` piedras), mientras que en las manos silenciosas de `OPTIMA` (`-0.407`), `ESTANDAR` (`-0.503`) y `FAROLERO` (`-0.517`) su propio silencio **delata debilidad**, pues como siempre señan cuando llevan jugada, callar les deja con un rango capado fácilmente explotable.

---

## 6. Cómo la Planificación Estratégica Vence a la Suerte de las Cartas

### 6.1 Convergencia Empírica por Horizonte (`1 Mano` $\to$ `100 Vacas`) y la Paradoja de `FAROLERO`

Una objeción habitual del aficionado sostiene que *"en el Mus mandan las cartas: contra cuatro Reyes no hay ciencia que valga"*. Esa intuición confunde la varianza de **una sola mano** con la distribución asintótica de una serie de juegos y vacas. Evaluando empíricamente `computeHorizonConvergenceCurve` (`4 000` remuestreos bootstrap exactos para $N \in \lbrace 5, 15, 50, 100 \rbrace$ vacas sobre los resultados fuera de muestra de `holdout-evaluation.json`), medimos con qué probabilidad `EXTREMA` termina por delante en función del horizonte temporal:

#### Tabla 6.1 — Convergencia de la Ventaja Estratégica de `EXTREMA` desde `1 Mano` hasta `100 Vacas` (`holdout-evaluation.json`)

| Horizonte de Disputa | vs `OPTIMA` (`%` `[IC 95 %]`) | vs `FAROLERO` (`%` `[IC 95 %]`) | vs `PRUDENTE` (`%` `[IC 95 %]`) | vs `ESTANDAR` (`%` `[IC 95 %]`) | vs Todos los Rivales (`%` `[IC 95 %]`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **`1 mano`** *(con `0.5` en empates)* | **`51.93 %`** `[51.63 %, 52.22 %]` | **`49.27 %`** `[48.97 %, 49.58 %]` | **`52.75 %`** `[52.46 %, 53.04 %]` | **`52.38 %`** `[52.09 %, 52.67 %]` | **`51.63 %`** `[51.48 %, 51.78 %]` |
| — *(Desglose `1 mano`: `+Gana / =Empata / -Pierde`)* | `49.05 % / 5.75 % / 45.20 %` | `46.12 % / 6.31 % / 47.57 %` | `49.27 % / 6.97 % / 43.76 %` | `48.78 % / 7.21 % / 44.01 %` | `48.35 % / 6.57 % / 45.08 %` |
| **`1 juego`** *(a `40` o `30` piedras)* | **`57.07 %`** `[56.34 %, 57.80 %]` | **`66.09 %`** `[65.30 %, 66.86 %]` | **`70.59 %`** `[69.82 %, 71.35 %]` | **`70.82 %`** `[70.05 %, 71.58 %]` | **`65.52 %`** `[65.13 %, 65.90 %]` |
| **`1 vaca`** *(al mejor de `3` o `5` juegos)* | **`64.84 %`** `[63.14 %, 66.51 %]` | **`81.48 %`** `[79.93 %, 82.94 %]` | **`87.23 %`** `[85.88 %, 88.46 %]` | **`87.89 %`** `[86.57 %, 89.10 %]` | **`79.62 %`** `[78.85 %, 80.37 %]` |
| **`5 vacas`** *(tarde larga de partida)* | **`76.10 %`** `[74.75 %, 77.40 %]` | **`95.50 %`** `[94.81 %, 96.10 %]` | **`98.83 %`** `[98.44 %, 99.12 %]` | **`98.23 %`** `[97.77 %, 98.59 %]` | **`94.20 %`** `[93.43 %, 94.88 %]` |
| **`15 vacas`** *(torneo mensual)* | **`88.60 %`** `[87.58 %, 89.55 %]` | **`99.78 %`** `[99.57 %, 99.88 %]` | **`100.00 %`** `[99.90 %, 100.00 %]` | **`99.98 %`** `[99.86 %, 100.00 %]` | **`99.43 %`** `[99.14 %, 99.62 %]` |
| **`50 vacas`** *(temporada de peña)* | **`98.96 %`** `[98.60 %, 99.23 %]` | **`100.00 %`** `[99.90 %, 100.00 %]` | **`100.00 %`** `[99.90 %, 100.00 %]` | **`100.00 %`** `[99.90 %, 100.00 %]` | **`100.00 %`** `[99.90 %, 100.00 %]` |
| **`100 vacas`** *(horizonte anual)* | **`99.88 %`** `[99.71 %, 99.95 %]` | **`100.00 %`** `[99.90 %, 100.00 %]` | **`100.00 %`** `[99.90 %, 100.00 %]` | **`100.00 %`** `[99.90 %, 100.00 %]` | **`100.00 %`** `[99.90 %, 100.00 %]` |

```mermaid
xychart-beta
    title "Convergencia Estrategica frente al Azar de las Cartas (1 Mano a 100 Vacas)"
    x-axis ["1 mano", "1 juego", "1 vaca", "5 vacas", "15 vacas", "50 vacas", "100 vacas"]
    y-axis "Probabilidad de Terminar por Delante (%)" 45 --> 100
    line "EXTREMA vs OPTIMA" [51.93, 57.07, 64.84, 76.10, 88.60, 98.96, 99.88]
    line "EXTREMA vs FAROLERO" [49.27, 66.09, 81.48, 95.50, 99.78, 100.00, 100.00]
    line "EXTREMA vs Todos los Rivales" [51.63, 65.52, 79.62, 94.20, 99.43, 100.00, 100.00]
    line "EXTREMA vs ESTANDAR" [52.38, 70.82, 87.89, 98.23, 99.98, 100.00, 100.00]
```

**Dos demostraciones matemáticas extraordinarias en la Tabla 6.1:**

1. **Amplificación exponencial del diferencial microscópico (`+1.93 % -> 99.88 %`):** En una mano suelta frente a `OPTIMA`, el azar del reparto domina casi por completo: `EXTREMA` gana el `49.05 %` de las manos, empata en piedras el `5.75 %` y pierde el `45.20 %` (`probAhead = 51.93 %`, apenas `+1.93 %` sobre una moneda al aire). Sin embargo, un juego a `40` piedras agrega ~`7`–`10` manos secuenciales (`51.93 % -> 57.07 %`), una vaca filtra el mejor de varios juegos (`57.07 % -> 64.84 %`), y la suma de $N$ vacas independientes concentra la probabilidad de victoria según la cola gaussiana $\Phi\!\left(\sqrt{N}\,\frac{p _ V - 0.5}{\sqrt{p _ V(1 - p _ V)}}\right)$: con $p _ V = 0.6484$, a las `15` vacas la suerte residual cae al `11.40 %`, a las `50` vacas al `1.04 %`, y en **`100` vacas `EXTREMA` se impone el `99.88 %` de las veces** (`3 995` victorias estrictas de `4 000` series).
2. **La Paradoja de `FAROLERO` (`49.27 %` en `1 Mano` pero `81.48 %` en `1 Vaca`):** ¡Observe la columna de `EXTREMA vs FAROLERO`! En el recuento binario de manos ganadas (`1 mano`), **`EXTREMA` gana menos manos que `FAROLERO` (`46.12 %` frente a `47.57 %`, `probAhead = 49.27 % < 50 %`)**, y pese a ello **`EXTREMA` gana el `66.09 %` de los juegos, el `81.48 %` de las vacas y el `100.00 %` a partir de `50` vacas**! La explicación matemática es la distribución fuertemente asimétrica del tamaño de los botes ( $\mathbb{E}[\Delta S] > 0$ con $P(\Delta S > 0) < 0.5$ ): `FAROLERO` gana muchas manos pequeñas de `+1` o `+2` piedras lanzando faroles constantes donde `EXTREMA` entrega disciplinadamente `-1` piedra con `NO_QUIERO`; pero cuando `EXTREMA` liga jugada fuerte o tiende un contra-envite, `FAROLERO` paga o lanza un `Órdago` temerario entregando **`+8`, `+15` o `+40` piedras de un solo golpe**. En el Mus no gana quien se apunta más manos, sino quien **minimiza el coste de las manos malas (`-1`) y maximiza la convexidad de las manos buenas**.

---

### 6.2 Disección Forense de Vacas Espejo Reales (*Idénticas Cartas, Doble Victoria*)

Para cerrar toda duda empírica, inspeccionamos tres ejemplares reales registrados en `holdout-evaluation.json` (`telemetry.exemplars`) donde, bajo la **misma semilla exacta de mazo y de señas**, `EXTREMA` ganó tanto la Mano 1 como la Vaca entera jugando con las cartas de `[0, 2]` (**Ida**) y volvió a ganar tanto la Mano 1 como la Vaca entera jugando con las cartas exactamente opuestas de `[1, 3]` (**Vuelta Espejo**).

---

#### Caso Forense I — El Valor de Reclamar la Mano en *Mus Corrido*: `31 contra 31`
- **Escenario:** `holdout-PURE_EXTREMA_VS_OPTIMA-00641` · Reglamento `8R_40_3G_TAC_MC1_LR1_PE1` (`8 Reyes`, `40` piedras, `3` juegos, *Mus corrido y sin señas*, *La Rebonita* y *El Perete* activos) · `matchSeed = -1434195157` · `initialManoSeat = 0`.
- **Reparto Inicial Idéntico en Ida y Vuelta:**
  - **Silla 0:** `oros_3, copas_12, oros_10, bastos_7` $\implies$ Dos Reyes (`[12, 12, 10, 7]`), **Par de Reyes** y **Juego de `37`**.
  - **Silla 1:** `espadas_7, copas_7, espadas_12, copas_4` $\implies$ Un Rey (`[12, 7, 7, 4]`), **Par de Sietes** y `28` de Punto.
  - **Silla 2:** `oros_7, bastos_4, bastos_10, bastos_6` $\implies$ Sin Reyes ni Pitos, sin Pares (`27` de Punto).
  - **Silla 3:** `oros_6, espadas_5, copas_2, espadas_11` $\implies$ Un Pito (`copas_2`) y un Caballo (`22` de Punto).

| Dimensión Táctica | **Ida (`EXTREMA` en `[0, 2]` vs `OPTIMA` en `[1, 3]`)** | **Vuelta Espejo (`OPTIMA` en `[0, 2]` vs `EXTREMA` en `[1, 3]`)** |
| :--- | :--- | :--- |
| **Habla en *Mus corrido*** | Silla 0 (`EXTREMA`) evalúa `[12, 12, 10, 7]` frente a `cutMano8R + cutCorridoOffset = 2.0886`: dice **`CORTAR_MUS`** en seco (`0` descartes) y **se proclama Mano oficial**. | Silla 0 (`OPTIMA`), con idénticos naipes `[12, 12, 10, 7]`, considera insuficiente un Juego de `37` y dice **`MUS`**, renunciando a coronarse Mano. Los 4 jugadores van al descarte. |
| **Descarte y Robo** | Sin descarte: las 3 manos restantes quedan congeladas sin Juego. | Silla 0 (`OPTIMA`) tira `2` y liga `[12, 12, 11, 1]` (**`31`**). Silla 1 (`EXTREMA`) **rompe sin dudar su Par de Sietes** (`copas_7, espadas_7, copas_4`), guarda solo `espadas_12` y roba `bastos_12, oros_2, oros_12` (**Tres Reyes, Medias de Reyes y `31`**); Silla 3 (`EXTREMA`) roba **Duples** (`[11, 11, 5, 5]`). Silla 1 (`EXTREMA`) dice **`CORTAR_MUS` y arrebata la Mano**. |
| **Resolución de Lances** | `GRANDE`: `EXTREMA` (0) `ENVIDO 4` $\to$ `NO_QUIERO` (`+1`). `CHICA`: `Paso` (`+1` `OPTIMA`). `PARES`: `EXTREMA` `ENVIDO 2` $\to$ `OPTIMA` (1, Par de 7s) paga `QUIERO` (`+3` `EXTREMA`). `JUEGO`: `37` sin rival (`+2` `EXTREMA`). | `GRANDE`: guerra de reenvites hasta `6` pagada por `OPTIMA` (`+6` `EXTREMA` con 3 Reyes vs 2 Reyes). `CHICA`: `Paso` (`+1` `OPTIMA`). `PARES`: `EXTREMA` `ENVIDO 5` $\to$ `NO_QUIERO` (`+1` dejada + `5` de Medias+Duples = **`+6`**). `JUEGO`: ¡ambos llevan **`31`**, pero **`EXTREMA` gana el empate por haber robado la Mano en corrido**! Envida `5` y `OPTIMA` paga `QUIERO` (**`+8`**). |
| **Balance Mano 1 y Vaca** | **`6–1` (`+5` piedras `EXTREMA`)** · Vaca ganada **`3–1`** (`25` manos). | **`1–20` (`+19` piedras `EXTREMA`)** · Vaca espejo ganada **`3–2`** (`31` manos). |

---

#### Caso Forense II — Emboscada de `Órdago` (`+40`) en la Ida y Descarte Sinérgico + Silencio de Mano en la Vuelta
- **Escenario:** `holdout-PURE_EXTREMA_VS_OPTIMA-00518` · Reglamento `8R_40_3G_TAC_MC0_LR1_PE0` (`8 Reyes`, `40` piedras, `DIGITAL_TACTIL`, Mano fija en Silla `1`, $p _ {\text{caza}} = 0.2719$ ) · `matchSeed = -1257085989` · `signalSeed = -815095707`.
- **Reparto Inicial Idéntico (`manoSeat = 1`):**
  - **Silla 0:** `copas_2, copas_6, bastos_3, espadas_12` (`2` Reyes, `1` Pito, `6`).
  - **Silla 1 (Mano):** `copas_3, oros_6, espadas_2, espadas_3` (`2` Reyes, `1` Pito, `6`).
  - **Silla 2:** `copas_4, bastos_2, espadas_1, espadas_5` (`2` Pitos, `5`, `4`).
  - **Silla 3 (Postre):** `oros_7, bastos_1, oros_5, bastos_5` (`Par de Cincos`, `1` Pito, `7`).

| Dimensión Táctica | **Ida (`EXTREMA` en `[0, 2]` vs `OPTIMA` en `[1, 3]`)** | **Vuelta Espejo (`OPTIMA` en `[0, 2]` vs `EXTREMA` en `[1, 3]`)** |
| :--- | :--- | :--- |
| **Señas y Descarte Coordinado** | Silla 3 (`OPTIMA`, Postre) descarta **las `4` cartas** (`oros_7, bastos_5, oros_5, bastos_1`). En orden de reposición `[1, 2, 3, 0]`, Silla 1 (`OPTIMA`, Mano) roba `copas_12` ligando `[12, 12, 12, 1]` (**`31` y 3 Reyes**), emite la seña **`TREINTA_Y_UNA`** siendo Mano y corta; Silla 0 (`EXTREMA`) roba `oros_10, oros_3` ligando **`[12, 12, 12, 10]` (3 Reyes con Sota)**. | Silla 1 (`EXTREMA`, Mano) pasa `DOS_REYES` antes de dar Mus. Silla 3 (`EXTREMA`, Postre), al activar `PARTNER_GRANDE`, **conserva su Pito `bastos_1` para cubrir la Chica** y tira solo **`3` cartas** (`oros_7, bastos_5, oros_5`). Ese único naipe menos desplazado en el mazo hace que Silla 0 (`OPTIMA`) robe `oros_4` en lugar de `oros_3` (`[12, 12, 10, 4]`), mientras Silla 1 (`EXTREMA`) mantiene `[12, 12, 12, 1]` y Silla 3 liga `2` Pitos y `1` Rey! |
| **Silencio de Mano y Apuestas** | En `GRANDE`, Silla 1 (`OPTIMA`, Mano con `[12, 12, 12, 1]`) abre `ENVIDO 4`. Silla 0 (`EXTREMA`, sabiendo que su cuarta carta Sota `10` bate a cualquier `[12, 12, 12, <10]` y bloquea 3 de los 8 Reyes) provoca con `REENVIDO 2`; `OPTIMA` sube `REENVIDO 2` (`bote = 8`), `EXTREMA` dispara **`LANCE_ORDAGO`** y `OPTIMA` paga `QUIERO`. | Al volver `SPEAK_MUS` a Silla 1 (`EXTREMA`, Mano con `31` + Medias + 3 Reyes), `manoSilencePenalty = 0.7371` impone **Silencio de Mano**: corta sin señar `TREINTA_Y_UNA`. Extrae `+4` en `GRANDE` (`ENVIDO 4 -> QUIERO`), cede `-2` en `CHICA`, extrae `+5` en `PARES` (`ENVIDO 2 -> QUIERO` + Medias) y `+4` en `JUEGO` (`ENVIDO 5 -> NO_QUIERO`: `+1` dejada + `3` de `31`). |
| **Balance Mano 1 y Vaca** | **`40–0` (`+40` piedras, Juego 1 cerrado al instante)** · Vaca **`3–1`** (`23` manos). | **`2–13` (`+11` piedras `EXTREMA`)** · Vaca espejo **`1–3`** (`30` manos). |

---

#### Caso Forense III — Dominio en `4 Reyes` y Cirugía de Cierre *"Para Salirse"* (`26–27 -> 30–28 ¡Fuera!`)
- **Escenario:** `holdout-PURE_EXTREMA_VS_OPTIMA-00246` · Reglamento `4R_30_5G_TAC_MC0_LR1_PE0` (`4 Reyes`, `30` piedras, vaca a `5` juegos, `DIGITAL_TACTIL`, $p _ {\text{caza}} = 0.2774$ ) · `matchSeed = -1280679625` · `initialManoSeat = 1`.
- **Doble victoria en la Mano 1 (`4 Reyes`):** Con el reparto inicial `S0=[oros_4, espadas_12, bastos_3, oros_10]`, `S1=[oros_7, espadas_3, copas_1, oros_12]`, `S2=[bastos_1, bastos_2, espadas_2, copas_6]`, `S3=[bastos_11, espadas_7, espadas_10, copas_10]`:
  - En la **Ida** (`EXTREMA` en `[0, 2]`), tras dos descartes `EXTREMA` consolida dos Reyes verdaderos + Juego de `32` en Silla `0` (`[12, 12, 10, 2]`) y dos Pitos puros (`1` y `1`) en Silla `2` (`[6, 4, 1, 1]`), cobrando los cuatro lances (`+4` Grande, `+1` dejada de Órdago en Chica, `+4` Pares y `+4` Juego = **`13–0`**) para llevarse la vaca **`5–2`**.
  - En la **Vuelta Espejo** (`EXTREMA` en `[1, 3]`), `EXTREMA` corta de Mano tras un solo descarte, cobra `+2` en Grande (`[12, 11, 7, 1]`), **abandona disciplinadamente con `NO_QUIERO`** cuando `OPTIMA` (con dos Pitos puros `[6, 5, 1, 1]`) le reenvida `+4` en Chica (limitando el daño a `-2` en vez de `-6`), roba `+2` en Pares (`ENVIDO 2 -> NO_QUIERO` + Par de Sotas) y suma `+2` de Juego sin rival (`33` en Silla `3`) para firmar **`2–6` (`+4` piedras netas)** y ganar también la vaca espejo **`3–5`**.
- **Autopsia del Cierre *"Para Salirse"* (`Juego 6, Mano 6` de la Ida, Marcador `26–27` a `30` piedras):**
  1. `EXTREMA` entra perdiendo `26–27` (`myRem = 4`, `oppRem = 3`, ambos equipos *"Para salirse"*, `manoSeat = 2` para `EXTREMA`). Tras un descarte, Silla `0` (`EXTREMA`) liga `espadas_12, copas_10, oros_6, bastos_12` (**Par de Reyes = `1` piedra** + **Juego de `36` = `2` piedras**, ambos sin rival en mesa) y corta el Mus.
  2. En **`GRANDE`**, Silla `2` (`EXTREMA`, Mano con `[11, 10, 4, 3]`, sin Reyes) lanza presión exacta `ENVIDO 4` (`myRem = 4`); ambos asientos de `OPTIMA` dicen `NO_QUIERO` y **`EXTREMA` suma en vivo `+1` piedra de dejada (`26 -> 27`)**. Ahora a `EXTREMA` le faltan exactamente **`3` piedras** (`27`) y a `OPTIMA` también **`3` piedras** (`27`).
  3. En **`CHICA`**, Silla `3` (`OPTIMA`, con Pito y Dos `[11, 5, 2, 1]`) lanza un letal **`ENVIDO 3`**: si `EXTREMA` dice `QUIERO` y pierde la Chica, `OPTIMA` cobra `27 + 3 = 30` en el segundo paso del recuento y canta **«¡Fuera!»**, anulando los Pares y el Juego de `EXTREMA`.
  4. `computeEndgameHorizon` detecta al instante las dos verdades matemáticas del estado: (i) rechazar el envite entrega a `OPTIMA` solo `+1` piedra (`27 -> 28 < 30`, `dejadaLosesGameToRival === false`), manteniéndola viva pero sin salirse; y (ii) `EXTREMA` ya posee en su bolsillo `+1` piedra segura en `PARES` y `+2` piedras seguras en `JUEGO` (`27 + 1 + 2 = 30`, `myGuaranteedPriorExit`). Ambos asientos de `EXTREMA` dicen **`NO_QUIERO`** en `CHICA`, ceden la piedra inocua (`27–28`) y en el recuento cobran `+1` de Pares y `+2` de Juego para cerrar el juego **`30–28` (*«¡Fuera!»*)**.

---

### 6.3 Decálogo Estratégico Empírico Destilado del Coliseo

1. **La Mano vale más de medio Rey:** Corta con decisión en Mano (y en *Mus corrido y sin señas*) con manos compuestas medias-altas (`EV >= 1.88` en `8 Reyes`, `>= 1.95` en `4 Reyes`); en el Postre exige `+0.60` a `+0.95` puntos adicionales de EV antes de cerrar el robo.
2. **En `8 Reyes` mandan Pares y Juego (`64.1 %`); en `4 Reyes` despiertan Grande, Chica y Punto (`45.0 %`):** Ajusta tus rangos de apertura al cambiar de modalidad: en `4 Reyes` un Rey con Caballo, un Pito con Dos o `28` de Punto son manos de ataque claro.
3. **Tres de cada diez piedras del partido son Dejadas (`29.1 %`–`29.2 %`):** Cuando los rivales han dicho `Paso`, ataca sistemáticamente desde `44.4 %` de equidad y explota sin piedad a los defensores que superan el `75 %` de abandono.
4. **Ceder `-1` piedra a tiempo salva el juego:** Frente a envites de jugadores sólidos, la distribución rival está fuertemente polarizada (`skew = 4.17`). No pagues botes de `2`–`6` piedras con jugadas dominadas de segunda fila; ganar menos manos que un farolero es compatible con ganarle el `81.5 %` de las vacas.
5. **Deferencia del primer defensor:** Si tu compañero también es elegible en el lance y habla después de ti sin haber señado debilidad, exige al menos `+11 %` extra de equidad antes de precipitarte a decir `QUIERO` (y mínimo `56 %` en `PUNTO`).
6. **Descarta para los 4 lances de la pareja, no para tu ego:** Si tu compañero señó Reyes (`PARTNER_GRANDE`), no guardes un Rey suelto estéril; retén Pitos para blindar la Chica o busca `31`. Nunca abuses de tirar las 4 cartas en `4 Reyes`.
7. **Silencio de Mano:** Si eres Mano con marcador holgado y ya llevas `31`, `Duples` o fuerza para cortar tú solo, **corta en silencio sin hacer la seña**; cuando $p _ {\text{caza}} \ge 0.20$ (`20 %`) ( $P _ {\text{equipo}} \ge 0.36$ (`36 %`)), señar lo innecesario financia la victoria del rival.
8. **Envite-cebo con socio cargado:** Si tu compañero detrás señó jugada máxima sin ser cazado y tú llevas basura en ese lance, abrir `Envido 2` cerca de una de cada tres veces (`28 %`) induce reenvites y pagos rivales que tu compañero rentabilizará.
9. **En *"Para salirse"*, piensa en orden de liquidación (`Grande -> Chica -> Pares -> Juego/Punto`) y en $W _ T(s _ A, s _ B)$:** Nunca pagues en `GRANDE` o `CHICA` una apuesta que dé el *«¡Fuera!»* al rival cuando una dejada de `-1` piedra te mantiene vivo para cobrar tus `PARES` o `JUEGO` ganadores; y si eres tú quien va a morir en el recuento previo, lanza `Órdago` tapón antes de llegar al acta.
10. **Adapta el timón a tu compañero:** Reduce la credibilidad de las señas de un socio proclive al farol y equilibra con tu propio corte el exceso de prisa o de pasividad de quien se sienta frente a ti.
