# Tomo III — Ataque, Defensa, Dimensionado de Apuestas y Lectura Rival (`Bloques 4 y 5`)

**Navegación de la Colección:** [Índice Maestro](./GUIA_MAESTRA_MUS_OPTIMO.md) · [Tomo I: Corte, Descarte y Mazo](./01_CORTE_DESCARTE_Y_MAZO.md) · [Tomo II: Sinergia de Pareja y Señas](./02_SINERGIA_PAREJA_Y_SENAS.md) · **Tomo III: Ataque, Defensa y Lectura Rival** · [Tomo IV: Final de Juego y Para Salirse](./04_FINAL_DE_JUEGO_PARA_SALIRSE.md)  
**Referencia Técnica del Motor:** [Tratado Empírico de EXTREMA](../domain/ANALISIS_ESTRATEGICO_MUS_EXTREMA.md)  
**Base Empírica Verificada:** `234 208` vacas simuladas · `9 789 005` piedras auditadas fuera de muestra (`holdout`) · `91 390` repartos exactos ($\binom{40}{4}$) evaluados con `CALIBRATED_EXTREME_PARAMS`.

---

## Introducción: Donde Realmente se Ganan las Vacas

En los cafés y peñas de toda España se repite una media verdad peligrosa: *«quien bien descarta, bien envida»*. Cortar con criterio en Mano y afinar el descarte (véase el [Tomo I: Corte, Descarte y Mazo](./01_CORTE_DESCARTE_Y_MAZO.md)) prepara la munición, pero **las piedras se cobran y se desangran en la subasta de los cuatro lances**. Cuando el Gran Coliseo Estocástico enfrentó a **`EXTREMA`** (`1833.1` Elo) contra **`OPTIMA`** (`1744.6` Elo) sobre `3 072` vacas espejo idénticas naipe por naipe, la diferencia entre ambas no estuvo en quién ligaba más veces *Solomillo* o *Duples*: estuvo en que `EXTREMA` barrió **`515` pares espejo frente a `59`** (`8.73 : 1`) cobrando implacablemente las **dejadas** huérfanas y negándose en redondo a financiar los envites polarizados del enemigo.

La contabilidad íntegra de las **`9 789 005` piedras** liquidadas en el *holdout* (`4 912 354` piedras en **`8 Reyes`** y `4 876 651` en **`4 Reyes`**) demuestra dos leyes que todo jugador humano debe tatuarse antes de abrir la boca en `GRANDE`:

1. **La Economía del `30 %` de Dejadas:** El **`29.08 %`** de todas las piedras en `8 Reyes` y el **`29.22 %`** en `4 Reyes` provienen de **Dejadas** (`No quiero`). En `4 Reyes`, las dejadas superan incluso a los envites aceptados (`26.62 %` en `Quiero`) como **primera fuente absoluta de puntuación de toda la partida**. Más de la mitad de todas las manos de `GRANDE` (`51.17 %` en `8R`, `52.15 %` en `4R`) y `CHICA` (`50.84 %` en `8R`, `53.79 %` en `4R`) jamás ven las cartas: mueren en `No quiero`.
2. **La Asimetría Defensiva del `-1`:** Abandonar a tiempo cuesta **exactamente `1` piedra**. Pagar con una jugada «bonita» de segunda fila contra un rival cuyo rango de apuesta está exponencialmente sesgado hacia los monstruos (`baseRivalBetSkew = 4.1713`) regala botes de `2`, `4`, `5` piedras más los tantos intrínsecos dobles de `PARES` y `JUEGO`.

Este tercer volumen desglosa, con precisión de diezmilésima extraída directamente del motor `@musete/mus-engine` y de `.artifacts/cpu-arena/playbook-stats.json`, la doctrina completa de fuego, tamaño de envite, disciplina de abandono, robo posicional, dominio del `PUNTO`, conteo combinatorio de cartas declaradas (*card removal*) y lectura psicológica de rivales y compañeros en menos de **5 manos**.

---

## Bloque 4 — Guía de Ataque, Defensa y Tamaño de Apuesta Lance por Lance (`8 Reyes` y `4 Reyes`)

### 4.1 Doctrina de Apertura, Robo Posicional y Dimensionado Exacto del Envite

Antes de consultar las tablas por lance, necesitas comprender **cómo traduce `EXTREMA` tu equidad combinatoria en una orden concreta de mesa** (`Paso`, `Envido 2`, `Envido 4`, `Envido 5`, `Reenvido` u `Órdago`):

#### A. Los Tres Umbrales Maestros de Iniciativa (`NO_BET`)

- **Apertura de cara en `8 Reyes` (`openValueEdge8R = 62.97 %`):** Cuando aún quedan rivales por hablar detrás de ti (`Mano` o `Intermedio`), abrir el fuego en `8 Reyes` exige una equidad mínima del **`62.97 %`**. Con `8` Cerdos (`20.00 %` del mazo) y `8` Pitos (`20.00 %` del mazo) en circulación, abrir flojo fuera de posición choca con demasiada frecuencia contra dos Cerdos o dos Pitos sentados a tu derecha.
- **Apertura incisiva de cara en `4 Reyes` (`openValueEdge4R = 47.99 %`):** Al pasar a `4 Reyes` (baraja natural sin Treses como Cerdos ni Doses como Pitos), la densidad de Cerdos y Pitos cae a la mitad (`10.00 %`) y los Juegos se desploman del `26.75 %` al `12.82 %`. Aquí `EXTREMA` protagoniza uno de sus mayores descubrimientos evolutivos: **abre de cara desde el `47.99 %` de equidad** (en `GRANDE`, `CHICA` y `PARES`), sometiendo a presión constante a los jugadores formales que esperan dobles figuras que rara vez llegan.
- **Ataque posicional tras `Paso` rival (`postCheckStealEdge = 44.36 %`):** Cuando los dos rivales elegibles ya han cantado `Paso` y la palabra llega al **Postre** (`allRivalsChecked = true`), ambos oponentes han capado parcialmente su techo de fuerza (`baseRivalPassCap = 0.3022`, descontando un `30.22 %` la presencia de cañones lentos sin caer en exceso de confianza). En ese instante, el umbral de ataque cae al **`44.36 %`** tanto en `8 Reyes` como en `4 Reyes` (y al **`58.00 %`** en `PUNTO`, frente al **`69.00 %`** exigido para abrir `PUNTO` de cara).

> [!IMPORTANT]
> **Regla Práctica del Cambio de Marcha en Postre:** Una mano fronteriza como **Cerdo-Caballo-7-4** (`[12, 11, 7, 4]`) en `GRANDE` de `8 Reyes` tiene `61.61 %` en Mano y `62.15 %` en Intermedio: en ambas sillas debes decir **`Paso`** (`< 62.97 %`). Pero si llega en `Paso` hasta ti en el **Postre**, su equidad tras el doble chequeo rival es **`62.70 %`**, superando con holgura el listón del `44.36 %`: ahí es **`Envido 2` obligatorio**. Lo mismo ocurre con **Pito-4-6-Cerdo** (`60.94 % -> Paso` en Mano, `61.22 % -> Envido 2` en Postre) y con **Par de Cerdos seco** (`12-12-7-4` en `PARES` `8R`: `58.64 % -> Paso` en Intermedio, `47.50 % -> Envido 2` en Postre).

#### B. Ley Exacta de Tamaño de Apuesta (`Sizing Doctrine`)

El jugador amateur envida «dos» por rutina y «cinco» por capricho emocional. `EXTREMA` dimensiona el proyectil con arreglo a cinco leyes exactas verificadas en `chooseExtremeCpuBettingAction`:

| Situación de Mesa | Condición Cuantitativa Exacta | Tamaño Óptimo de Apuesta | Justificación Matemática |
| :--- | :--- | :---: | :--- |
| **Apertura estándar de presión o robo** | Equidad activa entre el umbral de apertura (`62.97 %` `8R` / `47.99 %` `4R` / `44.36 %` tras `Paso`) y `< 90.00 %` ante mesa normal (`foldRate >= 62 %`) | **`Envido 2`** | Arriesga `2` piedras para capturar `1` de dejada inmediata minimizando la pérdida si te cazan con cañón lento. |
| **Apertura pesada por valor puro** | Equidad activa **`>= 90.00 %`** en frecuencia mixta (`> 48 %` de las veces; determinista en `u = 0.50`), o `Envido 6` con **`>= 95.00 %`** (`> 78 %` de corte aleatorio) | **`Envido 4`** *(y mezcla `Envido 6` / `Órdago` en `>= 96 %`)* | Cuando llevas `3 Cerdos`, *Duples* altos o `31` de Mano, cobrar `2` piedras cuando te pagan deja dinero encima del tapete. |
| **Castigo contra pagadores sueltos (*Loose Callers*)** | Tasa media de abandono rival **`foldRate < 62.00 %`** y equidad **`80.00 %–89.99 %`** (`4` piedras) o **`>= 90.00 %`** (`5` piedras) | **`Envido 4` / `Envido 5`** | Si el rival odia decir `No quiero` (perfil *Bravucón*), tus manos fuertes dejan de buscar dejadas y pasan a cobrar peaje máximo. |
| **Dimensionado exacto a meta (*Exact Exit*)** | Te faltan **`myRem <= 5`** piedras para `40` (o `30`) y tu equidad activa es **`>= 74.00 %`** | **`Envido myRem`** (`2`, `3`, `4` o `5`) | Apostar `5` faltándote `3` piedras regala `2` piedras gratis al rival cuando pierdes sin darte ni una décima extra al ganar (`40 = ¡Fuera!`). |
| **Escalera de `Reenvido` y `Órdago`** | En defensa con equidad **`>= 81.64 %`** (`reenvidoEdge`): `+2` estándar o **`+4`** con **`>= 89.00 %`**. `Órdago` ofensivo en **`>= 90.72 %`** (`oppRem <= 4` o bote previo `>= 6`); pago de `Órdago` neutro en **`>= 87.31 %`** | **`Reenvido 2 / 4`** u **`Órdago`** | Solo reenvida el tramo superior capaz de batir el rango ya polarizado del agresor inicial. |

```mermaid
flowchart LR
    A["Turno en NO_BET (Lance Activo)"] --> B{"¿Ya ganamos el juego en lance previo?"}
    B -- "Si (Eq < 93%)" --> P0["PASO (No regalar dejada)"]
    B -- "No" --> C{"¿Ambos rivales dijeron PASO?"}
    C -- "Si (Postre)" --> D{"¿Equidad >= 44.36%? (58% en Punto)"}
    C -- "No (De cara)" --> E{"¿Equidad >= 62.97% (8R) o 47.99% (4R)?"}
    D -- "Si" --> SZ["Dimensionar Valor: Envido myRem (<=5) | Envido 4/5 (vs pagador o Eq>=90%) | Envido 2"]
    D -- "No" --> BL{"¿Ventana legal de farol en Postre?"}
    E -- "Si" --> SZ
    E -- "No" --> BT{"¿Socio detras seno canon maximo?"}
    BT -- "Si (28.08% cebo)" --> EB["ENVIDO 2 (Envite-Cebo)"]
    BT -- "No" --> P1["PASO"]
    BL -- "Si (10.87% base ajustado)" --> EF["ENVIDO 2 (Robo de Dejada)"]
    BL -- "No" --> P1
```

---

### 4.2 Matrices Tácticas Completas por Lance, Modalidad y Posición (`10–10` a `40` Piedras)

En todas las tablas siguientes (`block4_lancePlaybook.tables`), el marcador de referencia es neutro (`10–10` sobre `40` piedras, primera ronda sin desgaste de mazo y perfil rival a priori neutro). Para cada jugada arquetípica y cada posición —**`Mano`** (asiento `0`), **`Intermedio`** (asiento `1`, primer rival tras la Mano) y **`Postre`** (asiento `3`, última palabra tras `Paso` previo)— se reportan exactamente:

- **`Eq Libre` (`eqNoBet`):** Equidad combinatoria antes de que haya apuesta (en `Postre`, condicionada a que los rivales precedentes hayan dicho `Paso`).
- **`Eq vs E2` / `Eq vs E5` / `Eq vs Órd`:** Colapso posterior de tu equidad cuando un rival envida `2` piedras (`skew = 4.1713`, o `2.4194` en `JUEGO`), envida `5` piedras (`skew = 6.0484`) o lanza `Órdago` (`skew = 8.9683`).
- **`Abrir`:** Acción óptima en `NO_BET` (`u = 0.50`, por lo que las manos con `Eq >= 90.00 %` ejecutan su escalada estándar a `ENVIDO_4`).
- **`Def E2 (1.º)` vs `Def E2 (Últ.)`:** Respuesta ante `Envido 2` cuando tu compañero aún habla detrás sin haber hecho seña (`+11.32 %` de margen de delegación) frente a cuando tu compañero ya dijo `No quiero` y eres el **último bastión** de la pareja.
- **`Def E5` / `Def R2/2` / `Def Órd`:** Respuesta como último defensor ante `Envido 5`, ante `Reenvido 2` sobre tu `Envido 2` previo (`4` piedras totales en juego, `2` de dejada si abandonas) y ante `Órdago` directo.

---

#### 4.2.1 Lance de `GRANDE`: Cerdos, Posición y el Abismo entre `8 Reyes` y `4 Reyes`

##### Tabla 4.1A — Matriz Táctica Exacta de `GRANDE` en Modalidad `8 Reyes` (*Cerdos*)

| Mano Arquetípica (Naipes) | Pos. | `Eq Libre` | `Eq vs E2` | `Eq vs E5` | `Eq vs Órd` | Abrir (`NO_BET`) | Def `E2` (`1.º`) | Def `E2` (`Últ.`) | Def `E5` (`Últ.`) | Def `R2/2` (`Últ.`) | Def `Órd` (`Últ.`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Barco** (`12-12-12-12`) | `Mano` | `100.00 %` | `100.00 %` | `100.00 %` | `100.00 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **Barco** (`12-12-12-12`) | `Interm.` | `100.00 %` | `99.99 %` | `99.97 %` | `99.93 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **Barco** (`12-12-12-12`) | `Postre` | `100.00 %` | `99.97 %` | `99.94 %` | `99.87 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **3 Cerdos + Caballo** (`12-12-12-11`) | `Mano` | `99.98 %` | `99.89 %` | `99.80 %` | `99.60 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **3 Cerdos + Caballo** (`12-12-12-11`) | `Interm.` | `99.94 %` | `99.56 %` | `99.21 %` | `98.38 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **3 Cerdos + Caballo** (`12-12-12-11`) | `Postre` | `99.90 %` | `99.22 %` | `98.62 %` | `97.17 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **Solomillo** (`12-12-12-1`) | `Mano` | `99.17 %` | `94.58 %` | `90.35 %` | `80.25 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`NO_QUIERO`** |
| **Solomillo** (`12-12-12-1`) | `Interm.` | `99.12 %` | `93.81 %` | `88.98 %` | `77.44 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_2` | `REENVIDO_2` | **`NO_QUIERO`** |
| **Solomillo** (`12-12-12-1`) | `Postre` | `99.07 %` | `93.04 %` | `87.61 %` | `74.63 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_2` | `REENVIDO_2` | **`NO_QUIERO`** |
| **2 Cerdos + Cab + Sota** (`12-12-11-10`) | `Mano` | `97.77 %` | `88.48 %` | `81.57 %` | `66.71 %` | `ENVIDO_4` | `REENVIDO_2` | `REENVIDO_4` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **2 Cerdos + Cab + Sota** (`12-12-11-10`) | `Interm.` | `97.69 %` | `87.90 %` | `80.92 %` | `66.06 %` | `ENVIDO_4` | `REENVIDO_2` | `REENVIDO_2` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **2 Cerdos + Cab + Sota** (`12-12-11-10`) | `Postre` | `97.61 %` | `87.33 %` | `80.27 %` | `65.41 %` | `ENVIDO_4` | `REENVIDO_2` | `REENVIDO_2` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **2 Cerdos + 7 + 4** (`12-12-7-4`) | `Mano` | `86.63 %` | `60.67 %` | `50.26 %` | `35.53 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | **`NO_QUIERO`** | `QUIERO` | `NO_QUIERO` |
| **2 Cerdos + 7 + 4** (`12-12-7-4`) | `Interm.` | `86.89 %` | `60.15 %` | `49.68 %` | `34.95 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | **`NO_QUIERO`** | `QUIERO` | `NO_QUIERO` |
| **2 Cerdos + 7 + 4** (`12-12-7-4`) | `Postre` | `87.16 %` | `59.63 %` | `49.10 %` | `34.37 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | **`NO_QUIERO`** | `QUIERO` | `NO_QUIERO` |
| **Cerdo + 2 Cab + Sota** (`12-11-11-10`) | `Mano` | `70.13 %` | `30.00 %` | `19.87 %` | `8.84 %` | `ENVIDO_2` | `NO_QUIERO` | **`NO_QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Cerdo + 2 Cab + Sota** (`12-11-11-10`) | `Interm.` | `71.01 %` | `29.99 %` | `19.86 %` | `8.84 %` | `ENVIDO_2` | `NO_QUIERO` | **`NO_QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Cerdo + 2 Cab + Sota** (`12-11-11-10`) | `Postre` | `71.89 %` | `29.97 %` | `19.85 %` | `8.84 %` | `ENVIDO_2` | `NO_QUIERO` | **`NO_QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Cerdo + Cab + 7 + 4** (`12-11-7-4`) | `Mano` | `61.61 %` | `25.49 %` | `17.51 %` | `8.20 %` | **`PASO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Cerdo + Cab + 7 + 4** (`12-11-7-4`) | `Interm.` | `62.15 %` | `25.36 %` | `17.44 %` | `8.18 %` | **`PASO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Cerdo + Cab + 7 + 4** (`12-11-7-4`) | `Postre` | `62.70 %` | `25.23 %` | `17.37 %` | `8.16 %` | **`ENVIDO_2`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Cerdo + 7 + 6 + 4** (`12-7-6-4`) | `M / I / P` | `30.18–30.61 %` | `9.59–9.42 %` | `9.27–9.19 %` | `5.97–5.95 %` | `PASO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **2 Cab + Sota + 7** (`11-11-10-7`) | `M / I / P` | `12.08–12.48 %` | `2.04–2.03 %` | `5.64 %` | `5.07 %` | `PASO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |

##### Tabla 4.1B — Matriz Táctica Exacta de `GRANDE` en Modalidad `4 Reyes` (Baraja Natural)

| Mano Arquetípica (Naipes) | Pos. | `Eq Libre` | `Eq vs E2` | `Eq vs E5` | `Eq vs Órd` | Abrir (`NO_BET`) | Def `E2` (`1.º`) | Def `E2` (`Últ.`) | Def `E5` (`Últ.`) | Def `R2/2` (`Últ.`) | Def `Órd` (`Últ.`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Barco / 3R+Cab / Solomillo** | `M / I / P` | `100.00 %` | `100.00 %` | `100.00 %` | `100.00 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **2 Reyes + Cab + Sota** (`12-12-11-10`) | `Mano` | `99.99 %` | `99.95 %` | `99.92 %` | `99.82 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **2 Reyes + Cab + Sota** (`12-12-11-10`) | `Interm.` | `99.98 %` | `99.87 %` | `99.79 %` | `99.55 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **2 Reyes + Cab + Sota** (`12-12-11-10`) | `Postre` | `99.96 %` | `99.80 %` | `99.66 %` | `99.29 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **2 Reyes + 7 + 4** (`12-12-7-4`) | `Mano` | `99.11 %` | `95.75 %` | `92.80 %` | `84.64 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`NO_QUIERO`** |
| **2 Reyes + 7 + 4** (`12-12-7-4`) | `Interm.` | `99.15 %` | `95.68 %` | `92.67 %` | `84.38 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`NO_QUIERO`** |
| **2 Reyes + 7 + 4** (`12-12-7-4`) | `Postre` | `99.18 %` | `95.60 %` | `92.55 %` | `84.11 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`NO_QUIERO`** |
| **Rey + 2 Cab + Sota** (`12-11-11-10`) | `M / I / P` | `94.59–95.13 %` | `78.79–78.75 %` | `68.90–68.86 %` | `47.86–47.83 %` | `ENVIDO_4` | **`QUIERO`** | **`QUIERO`** | **`QUIERO`** | **`QUIERO`** | `NO_QUIERO` |
| **Rey + Cab + 7 + 4** (`12-11-7-4`) | `Mano` | `89.68 %` | `72.27 %` | `63.07 %` | `43.52 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **Rey + Cab + 7 + 4** (`12-11-7-4`) | `Interm.` | `89.89 %` | `72.08 %` | `62.90 %` | `43.39 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **Rey + Cab + 7 + 4** (`12-11-7-4`) | `Postre` | `90.10 %` | `71.90 %` | `62.73 %` | `43.27 %` | `ENVIDO_4` | `QUIERO` | `QUIERO` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **Rey + 7 + 6 + 4** (`12-7-6-4`) | `Mano` | `64.98 %` | `39.29 %` | `33.19 %` | `21.39 %` | **`ENVIDO_2`** | `NO_QUIERO` | **`QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Rey + 7 + 6 + 4** (`12-7-6-4`) | `Interm.` | `65.42 %` | `39.14 %` | `33.06 %` | `21.29 %` | **`ENVIDO_2`** | `NO_QUIERO` | **`QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Rey + 7 + 6 + 4** (`12-7-6-4`) | `Postre` | `65.86 %` | `39.00 %` | `32.93 %` | `21.20 %` | **`ENVIDO_2`** | `NO_QUIERO` | **`QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **2 Cab + Sota + 7** (`11-11-10-7`) | `M / I / P` | `37.26–38.66 %` | `9.49–9.48 %` | `9.03 %` | `5.89 %` | `PASO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |

**Claves de Gran Maestro en `GRANDE`:**

1. **La Paradoja del *Solomillo* (`12-12-12-1`) ante el `Órdago` en `8 Reyes`:** Con tres Cerdos y un Pito, el jugador visceral grita `¡Quiero!` sin pestañear. Error grave en marcador abierto (`10–10`): como tú bloqueas solo `3` de los `8` Cerdos, quedan `5` en el mazo y tu cuarto naipe es la peor carta posible para desempatar (`1`). Frente a un `Órdago` polarizado (`skew = 8.9683`), tu equidad cae al **`80.25 %` en Mano y al `74.63 %` en Postre**, por debajo del umbral óptimo del **`87.31 %`**. En cambio, **tres Cerdos con Caballo (`12-12-12-11`)** mantienen un **`99.60 %` en Mano y `97.17 %` en Postre**: esa única figura de acompañamiento separa un `No quiero` disciplinado de un `Quiero` demoledor.
2. **En `4 Reyes`, un solo Rey acompañado manda la mesa:** En `8 Reyes`, `Cerdo + 2 Caballos + Sota` (`12-11-11-10`) se desploma al `30.00 %` ante un `Envido 2` (`No quiero` obligatorio). En `4 Reyes`, como solo quedan otros `3` Reyes en las `36` cartas ajenas, esa misma mano conserva un **`78.79 %` contra `Envido 2` y un `68.90 %` contra `Envido 5` (`Quiero` en todas las sillas)**, e incluso un modesto **`Rey-7-6-4` abre a `Envido 2` y paga el `Envido 2` como último defensor (`39.29 % >= 39.16 %`)**.

---

#### 4.2.2 Lance de `CHICA`: El Valor Oculto del Cuarto Naipe en el *Besugo*

##### Tabla 4.2A — Matriz Táctica Exacta de `CHICA` en Modalidad `8 Reyes`

| Mano Arquetípica (Naipes) | Pos. | `Eq Libre` | `Eq vs E2` | `Eq vs E5` | `Eq vs Órd` | Abrir (`NO_BET`) | Def `E2` (`1.º`) | Def `E2` (`Últ.`) | Def `E5` (`Últ.`) | Def `R2/2` (`Últ.`) | Def `Órd` (`Últ.`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **4 Pitos** (`1-1-1-1`) | `Mano` | `100.00 %` | `100.00 %` | `100.00 %` | `100.00 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **4 Pitos** (`1-1-1-1`) | `Interm.` | `100.00 %` | `99.99 %` | `99.97 %` | `99.92 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **4 Pitos** (`1-1-1-1`) | `Postre` | `100.00 %` | `99.97 %` | `99.94 %` | `99.85 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **3 Pitos + Cinco** (`5-1-1-1`) | `Mano` | `99.85 %` | `98.94 %` | `98.05 %` | **`95.87 %`** | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **3 Pitos + Cinco** (`5-1-1-1`) | `Interm.` | `99.81 %` | `98.59 %` | `97.40 %` | **`94.50 %`** | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **3 Pitos + Cinco** (`5-1-1-1`) | `Postre` | `99.78 %` | `98.23 %` | `96.75 %` | **`93.13 %`** | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **Besugo** (`12-1-1-1`) | `Mano` | `99.17 %` | `94.25 %` | `89.42 %` | **`77.62 %`** | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`NO_QUIERO`** |
| **Besugo** (`12-1-1-1`) | `Interm.` | `99.12 %` | `93.43 %` | `87.92 %` | **`74.43 %`** | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_2` | `REENVIDO_2` | **`NO_QUIERO`** |
| **Besugo** (`12-1-1-1`) | `Postre` | `99.07 %` | `92.61 %` | `86.42 %` | **`71.25 %`** | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_2` | `REENVIDO_2` | **`NO_QUIERO`** |
| **2 Pitos + dos Cuatros** (`4-4-1-1`) | `M / I / P` | `97.92–98.13 %` | `88.18–88.05 %` | `80.37–80.23 %` | `63.29–63.15 %` | `ENVIDO_4` | `REENVIDO_2` | `REENVIDO_2` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **2 Pitos + Cerdo + 7** (`12-7-1-1`) | `Mano` | `82.97 %` | `51.75 %` | `39.81 %` | `24.44 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `NO_QUIERO` | `QUIERO` | `NO_QUIERO` |
| **2 Pitos + Cerdo + 7** (`12-7-1-1`) | `Interm.` | `83.04 %` | `50.60 %` | `38.54 %` | `23.22 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **2 Pitos + Cerdo + 7** (`12-7-1-1`) | `Postre` | `83.12 %` | `49.46 %` | `37.27 %` | `22.01 %` | `ENVIDO_2` | **`NO_QUIERO`** | `QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Pito + 4-4-5** (`5-4-4-1`) | `M / I / P` | `70.13–71.77 %` | `30.03–30.00 %` | `19.68–19.66 %` | `8.61–8.60 %` | `ENVIDO_2` | `NO_QUIERO` | **`NO_QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Pito + 4-6-Cerdo** (`12-6-4-1`) | `Mano / Int.` | `60.94–61.08 %` | `25.22–24.91 %` | `17.19–17.04 %` | `7.96–7.92 %` | **`PASO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Pito + 4-6-Cerdo** (`12-6-4-1`) | `Postre` | `61.22 %` | `24.61 %` | `16.88 %` | `7.88 %` | **`ENVIDO_2`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Pito + 7-Cab-Cerdo** (`12-11-7-1`) | `M / I / P` | `21.29–21.11 %` | `5.68–5.38 %` | `7.26–7.11 %` | `5.41–5.37 %` | `PASO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |

##### Tabla 4.2B — Matriz Táctica Exacta de `CHICA` en Modalidad `4 Reyes`

| Mano Arquetípica (Naipes) | Pos. | `Eq Libre` | `Eq vs E2` | `Eq vs E5` | `Eq vs Órd` | Abrir (`NO_BET`) | Def `E2` (`1.º`) | Def `E2` (`Últ.`) | Def `E5` (`Últ.`) | Def `R2/2` (`Últ.`) | Def `Órd` (`Últ.`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **4 Pitos / Besugo / 3P+5** | `M / I / P` | `100.00 %` | `100.00 %` | `100.00 %` | `100.00 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **2 Pitos + dos Cuatros** (`4-4-1-1`) | `Mano / Int.` | `99.20–99.24 %` | `96.69–96.68 %` | `94.44–94.43 %` | `87.35–87.32 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **2 Pitos + dos Cuatros** (`4-4-1-1`) | `Postre` | `99.29 %` | `96.68 %` | `94.41 %` | `87.30 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`NO_QUIERO`** |
| **2 Pitos + Rey + 7** (`12-7-1-1`) | `M / I / P` | `98.32–98.48 %` | `93.06–92.94 %` | `88.33–88.12 %` | `73.47–73.00 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_2` | `REENVIDO_2` | `NO_QUIERO` |
| **Escalera Pito-Dos-3-4** (`4-3-2-1`) | `M / I / P` | `93.60–93.94 %` | `79.33–78.99 %` | `69.81–69.50 %` | `47.53–47.30 %` | `ENVIDO_4` | **`QUIERO`** | **`QUIERO`** | **`QUIERO`** | **`QUIERO`** | `NO_QUIERO` |
| **Pito + 4-4-5** (`5-4-4-1`) | `M / I / P` | `65.90–66.86 %` | `46.29–46.26 %` | `40.61–40.58 %` | `26.56–26.54 %` | `ENVIDO_2` | `NO_QUIERO` | **`QUIERO`** | `NO_QUIERO` | **`QUIERO`** | `NO_QUIERO` |
| **Pito + 4-6-Rey** (`12-6-4-1`) | `M / I / P` | `62.49–63.29 %` | `42.28–42.02 %` | `37.04–36.82 %` | `23.97–23.80 %` | `ENVIDO_2` | `NO_QUIERO` | **`QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Pito + 7-Cab-Rey** (`12-11-7-1`) | `M / I / P` | `49.37–50.31 %` | `27.31–27.10 %` | `23.81–23.62 %` | `14.43–14.30 %` | **`ENVIDO_2`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Chica al Dos** (`6-5-4-2`) | `M / I / P` | `26.67–27.43 %` | `8.74–8.66 %` | `9.80–9.75 %` | `6.77–6.74 %` | `PASO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |

> [!TIP]
> **Lección de Campeón — *Besugo* (`12-1-1-1`) frente a `3 Pitos + Cinco` (`5-1-1-1`) en `8 Reyes`:** A simple vista ambas son «tres Pitos». En realidad, frente a un `Órdago` en `CHICA`, cualquier rival que te empuje toda la partida con tres Pitos lleva como cuarta carta un `4`, `5`, `6`, `7` o figura. Como el *Besugo* arrastra un Cerdo (`12`), pierde contra absolutamente todos los `3 Pitos` acompañados de carta baja o media: su equidad contra `Órdago` cae a **`77.62 %` en Mano y `71.25 %` en Postre (`No quiero`)**. En cambio, `5-1-1-1` aplasta a todos los `3 Pitos` con `6, 7, 10, 11, 12`, sosteniendo un **`95.87 %` en Mano y `93.13 %` en Postre (`Quiero` rotundo)**. Y en `4 Reyes`, mira el filo de navaja en `4-4-1-1`: `87.35 %` en Mano (`Quiero` al `Órdago`) frente a `87.30 %` en Postre (`No quiero` por una centésima bajo `87.31 %`!).

---

#### 4.2.3 Lance de `PARES`: *Duples Castellanos*, *Duples Gallegos* y el Efecto de los Tantos Intrínsecos

En `PARES` (32.93 % de todas las piedras en `8R` y 29.77 % en `4R`), el umbral de equilibrio Markoviano baja respecto a `GRANDE` y `CHICA` porque si ganas el `Quiero` sumas tus tantos intrínsecos (`Par = 1`, `Medias = 2`, `Duples = 3`) más los de tu compañero elegible. Observa cómo ese bono modifica quirúrgicamente las defensas:

##### Tabla 4.3A — Matriz Táctica Exacta de `PARES` en Modalidad `8 Reyes`

| Mano Arquetípica (Naipes) | Pos. | `Eq Libre` | `Eq vs E2` | `Eq vs E5` | `Eq vs Órd` | Abrir (`NO_BET`) | Def `E2` (`1.º`) | Def `E2` (`Últ.`) | Def `E5` (`Últ.`) | Def `R2/2` (`Últ.`) | Def `Órd` (`Últ.`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **4 Cerdos** (`12-12-12-12`) | `M / I / P` | `100.00–99.99 %` | `100.00–99.98 %` | `100.00–99.97 %` | `100.00–99.96 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **Duples Castellanos** (`12-12-11-11`) | `M / I / P` | `99.91–99.84 %` | `99.72–99.44 %` | `99.63–99.26 %` | `99.50–99.00 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **Duples Gallegos** (`12-12-1-1`) | `Mano` | `96.46 %` | `88.41 %` | `84.34 %` | **`78.21 %`** | `ENVIDO_4` | `REENVIDO_2` | `REENVIDO_2` | `REENVIDO_2` | `REENVIDO_2` | **`NO_QUIERO`** |
| **Duples Gallegos** (`12-12-1-1`) | `Interm.` | `96.02 %` | `86.10 %` | `81.22 %` | **`73.87 %`** | `ENVIDO_4` | `REENVIDO_2` | `REENVIDO_2` | `QUIERO` | `QUIERO` | **`NO_QUIERO`** |
| **Duples Gallegos** (`12-12-1-1`) | `Postre` | `95.57 %` | `83.82 %` | `78.14 %` | **`69.58 %`** | `ENVIDO_4` | `REENVIDO_2` | `REENVIDO_2` | `QUIERO` | `QUIERO` | **`NO_QUIERO`** |
| **Duples Sota-5** (`10-10-5-5`) | `Mano` | `89.67 %` | `71.57 %` | `63.53 %` | `50.52 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **Duples Sota-5** (`10-10-5-5`) | `Int. / Pos.` | `90.19–90.71 %` | `71.56 %` | `63.52–63.51 %` | `50.51–50.50 %` | `ENVIDO_4` | `QUIERO` | `QUIERO` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **Medias de Cerdos** (`12-12-12-5`) | `M / I / P` | `87.64–87.24 %` | `60.57–57.57 %` | `47.82–44.91 %` | `29.27–26.94 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | **`QUIERO`** | `QUIERO` | `NO_QUIERO` |
| **Medias de Sotas** (`10-10-10-4`) | `M / I / P` | `76.87–78.70 %` | `47.87 %` | `37.58 %` | `22.16 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `NO_QUIERO` | `QUIERO` | `NO_QUIERO` |
| **Medias de Seises** (`6-6-6-1`) | `M / I / P` | `75.98–77.84 %` | `46.16 %` | `35.54 %` | `19.96 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `NO_QUIERO` | `QUIERO` | `NO_QUIERO` |
| **Par de Cerdos** (`12-12-7-4`) | `Mano` | `72.39 %` | `37.56 %` | `26.28 %` | `12.19 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Par de Cerdos** (`12-12-7-4`) | `Interm.` | `58.64 %` | `26.10 %` | `18.67 %` | `9.00 %` | **`PASO`** | **`NO_QUIERO`** | **`QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Par de Cerdos** (`12-12-7-4`) | `Postre` | `47.50 %` | `17.73 %` | `13.26 %` | `6.80 %` | **`ENVIDO_2`** | `NO_QUIERO` | **`NO_QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Par de Caballos** (`11-11-7-4`) | `M / I / P` | `31.97–31.53 %` | `10.82–10.30 %` | `9.95–9.71 %` | `6.09–6.03 %` | `PASO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Par de Sotas** (`10-10-7-4`) | `M / I / P` | `24.36–23.85 %` | `8.24–7.79 %` | `8.77–8.56 %` | `5.83–5.78 %` | `PASO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Par de Seises** (`6-6-7-4`) | `M / I / P` | `14.68–14.14 %` | `4.97–4.62 %` | `7.27–7.11 %` | `5.50–5.46 %` | `PASO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |

##### Tabla 4.3B — Matriz Táctica Exacta de `PARES` en Modalidad `4 Reyes`

| Mano Arquetípica (Naipes) | Pos. | `Eq Libre` | `Eq vs E2` | `Eq vs E5` | `Eq vs Órd` | Abrir (`NO_BET`) | Def `E2` (`1.º`) | Def `E2` (`Últ.`) | Def `E5` (`Últ.`) | Def `R2/2` (`Últ.`) | Def `Órd` (`Últ.`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **4 Reyes / Duples Castellanos** | `M / I / P` | `100.00–99.99 %` | `100.00–99.98 %` | `100.00–99.97 %` | `100.00–99.95 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **Duples Gallegos** (`12-12-1-1`) | `M / I / P` | `99.61–99.65 %` | `99.03–99.01 %` | `98.66–98.63 %` | **`97.77–97.73 %`** | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **Duples Sota-5** (`10-10-5-5`) | `M / I / P` | `95.97–96.38 %` | `89.96–89.94 %` | `86.10–86.07 %` | `76.92–76.88 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_2` | `REENVIDO_2` | `NO_QUIERO` |
| **Medias de Reyes** (`12-12-12-5`) | `M / I / P` | `91.04–91.96 %` | `77.62 %` | `69.00 %` | `48.86 %` | `ENVIDO_4` | `QUIERO` | `QUIERO` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **Medias de Sotas** (`10-10-10-4`) | `Mano / Int.` | `89.12–89.62 %` | `74.91 %` | `66.23 %` | `46.19 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **Medias de Sotas** (`10-10-10-4`) | `Postre` | `90.13 %` | `74.91 %` | `66.23 %` | `46.19 %` | `ENVIDO_4` | `QUIERO` | `QUIERO` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **Medias de Seises** (`6-6-6-1`) | `M / I / P` | `87.22–88.27 %` | `73.75 %` | `66.12 %` | `47.83 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **Par de Reyes** (`12-12-7-4`) | `M / I / P` | `84.06–81.54 %` | `68.46–64.38 %` | `60.01–56.37 %` | `40.66–37.91 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | **`QUIERO`** | `QUIERO` | `NO_QUIERO` |
| **Par de Caballos** (`11-11-7-4`) | `Mano` | `64.93 %` | `48.20 %` | `41.98 %` | `27.10 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **Par de Caballos** (`11-11-7-4`) | `Int. / Pos.` | `64.02–63.14 %` | `46.44–44.74 %` | `40.43–38.93 %` | `25.94–24.82 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | **`NO_QUIERO`** | `QUIERO` | `NO_QUIERO` |
| **Par de Sotas** (`10-10-7-4`) | `Mano` | `48.26 %` | `31.23 %` | `27.08 %` | `16.08 %` | **`ENVIDO_2`** | `NO_QUIERO` | `QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Par de Sotas** (`10-10-7-4`) | `Interm.` | `47.67 %` | `29.79 %` | `25.83 %` | `15.16 %` | **`PASO`** | `NO_QUIERO` | `QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Par de Sotas** (`10-10-7-4`) | `Postre` | `47.08 %` | `28.40 %` | `24.62 %` | `14.29 %` | **`ENVIDO_2`** | `NO_QUIERO` | `QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **Par de Seises** (`6-6-7-4`) | `M / I / P` | `27.51–26.50 %` | `16.17–14.91 %` | `16.02–15.15 %` | `10.22–9.81 %` | `PASO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |

> [!WARNING]
> **Cuidado con los *Duples Gallegos* (`12-12-1-1`) en `8 Reyes` frente a `4 Reyes`:** En `8 Reyes`, los Cerdos y Pitos abundan tanto que otro rival puede ligar perfectamente *Duples Vascos* o *Castellanos* (`12-12-11-11`, `12-12-10-10`, `12-12-7-7`, `12-12-12-12`): ante un `Órdago` en `8 Reyes`, tus *Duples Gallegos* bajan al **`78.21 %` en Mano y `69.58 %` en Postre (`No quiero`)**. En cambio, en **`4 Reyes`**, como tú tienes `2` de los únicos `4` Reyes del mazo, solo existe `1` combinación rival posible con los otros dos Reyes más una pareja superior a Pitos: tu equidad ante `Órdago` salta al **`97.77 %`–`97.73 %` (`Quiero` inmediato en cualquier silla)**.

---

#### 4.2.4 Lance de `JUEGO`: El Precipicio Posicional del `31` y la Muerte de los Juegos Blandos (`33–37`)

En `JUEGO` todos los participantes han cantado públicamente *«Juego: Sí»* ($S \ge 31$). Por eso el motor aplica `betSkewScale = 0.58` ante un `Envido 2` inicial (el rango elegible ya está prefiltrado a manos de Juego), pero recupera toda su ferocidad (`1.45x` y `2.15x`) ante `Envido 5`, `Reenvido` y `Órdago`. En las tablas siguientes presentamos todas las filas de `playbook-stats.json` indicando explícitamente la suma reglamentaria exacta de cada cuádrupla (incluyendo las lecturas directas del motor para `32` real `[12-12-7-5]` / `[11-10-7-5]`, `36` `[12-11-10-6]` y `35` `[12-10-10-5]`):

##### Tabla 4.4A — Matriz Táctica Exacta de `JUEGO` en Modalidad `8 Reyes`

| Jugada y Naipes Exactos | Pos. | `Eq Libre` | `Eq vs E2` | `Eq vs E5` | `Eq vs Órd` | Abrir (`NO_BET`) | Def `E2` (`1.º`) | Def `E2` (`Últ.`) | Def `E5` (`Últ.`) | Def `R2/2` (`Últ.`) | Def `Órd` (`Últ.`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **La Rebonita** (`7B+7E+7C+10O`) | `M / I / P` | `100.00 %` | `100.00 %` | `100.00 %` | `100.00 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **31 Solomillo** (`12-12-12-1`) | `Mano` | `99.98 %` | `99.98 %` | `99.97 %` | `99.97 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **31 Solomillo** (`12-12-12-1`) | `Interm.` | `68.36 %` | `53.94 %` | `45.82 %` | `41.76 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `QUIERO` | `QUIERO` | **`NO_QUIERO`** |
| **31 Solomillo** (`12-12-12-1`) | `Postre` | `46.74 %` | `27.72 %` | `17.63 %` | **`12.30 %`** | `ENVIDO_2` | **`NO_QUIERO`** | `QUIERO` | **`NO_QUIERO`** | **`NO_QUIERO`** | **`NO_QUIERO`** |
| **31 La Ley del Mus** (`12-11-10-1`) | `Mano` | `99.99 %` | `99.98 %` | `99.98 %` | `99.98 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **31 La Ley del Mus** (`12-11-10-1`) | `Interm.` | `68.36 %` | `53.94 %` | `45.82 %` | `41.77 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `QUIERO` | `QUIERO` | **`NO_QUIERO`** |
| **31 La Ley del Mus** (`12-11-10-1`) | `Postre` | `46.74 %` | `27.72 %` | `17.63 %` | **`12.30 %`** | `ENVIDO_2` | **`NO_QUIERO`** | `QUIERO` | **`NO_QUIERO`** | **`NO_QUIERO`** | **`NO_QUIERO`** |
| **31 sin Cerdos** (`11-10-7-4` / `12-10-7-4`) | `Mano` | `100.00 %` | `100.00 %` | `100.00 %` | `99.99 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **31 sin Cerdos** (`11-10-7-4` / `12-10-7-4`) | `Interm.` | `66.36 %` | `51.77 %` | `44.01 %` | `40.18 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **31 sin Cerdos** (`11-10-7-4` / `12-10-7-4`) | `Postre` | `44.03 %` | `25.39 %` | `16.19 %` | `11.30 %` | **`PASO`** | `NO_QUIERO` | `QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **32 Real** (`12-12-7-5` / `11-10-7-5`) | `Mano` | `40.11 %` | `24.67 %` | `15.36 %` | `10.63 %` | `PASO` | `NO_QUIERO` | `QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **32 Real** (`12-12-7-5` / `11-10-7-5`) | `Interm.` | `35.87 %` | `19.11 %` | `11.69 %` | `8.13 %` | `PASO` | `NO_QUIERO` | `QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **32 Real** (`12-12-7-5` / `11-10-7-5`) | `Postre` | `32.07 %` | `14.68 %` | `8.90 %` | `6.27 %` | `PASO` | `NO_QUIERO` | **`NO_QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **40 Barco** (`12-12-12-12`) | `M / I / P` | `25.44–23.91 %` | `12.49–9.64 %` | `8.09–6.98 %` | `5.93–5.46 %` | `PASO` | `NO_QUIERO` | **`NO_QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **37 Madrid** (`12-11-10-7`) | `M / I / P` | `20.48–16.55 %` | `9.34–6.63 %` | `6.91–6.35 %` | `5.44–5.31 %` | `PASO` | `NO_QUIERO` | **`NO_QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **36 de Juego** (`12-11-10-6`) | `M / I / P` | `13.43–10.04 %` | `6.17–4.06 %` | `6.27–5.83 %` | `5.29–5.19 %` | `PASO` | `NO_QUIERO` | **`NO_QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **35 de Juego** (`12-10-10-5`) | `M / I / P` | `8.64–5.78 %` | `4.02–2.38 %` | `5.83–5.49 %` | `5.19–5.11 %` | `PASO` | `NO_QUIERO` | **`NO_QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **33 de Juego** (`12-10-7-6`) | `Mano` | `0.36 %` | `0.16 %` | `5.03 %` | `5.01 %` | `PASO` | `NO_QUIERO` | **`NO_QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **33 de Juego** (`12-10-7-6`) | `Int. / Pos.` | **`0.00 %`** | **`0.00 %`** | `5.00 %` | `5.00 %` | `PASO` | `NO_QUIERO` | **`NO_QUIERO`** | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |

*(Nota de verificación combinatoria: en `playbook-stats.json`, la fila etiquetada `32 con Reyes` `[12-12-7-1]` suma `28` puntos —no tiene Juego, por lo que registra `0.00 %` y pasa a competir en `PUNTO` como `28`—, mientras que `[11-10-7-4]` y `[12-10-7-4]` suman `31` y `[12-10-7-6]` evalúa exactamente el `33` reglamentario).*

##### Tabla 4.4B — Matriz Táctica Exacta de `JUEGO` en Modalidad `4 Reyes`

| Jugada y Naipes Exactos | Pos. | `Eq Libre` | `Eq vs E2` | `Eq vs E5` | `Eq vs Órd` | Abrir (`NO_BET`) | Def `E2` (`1.º`) | Def `E2` (`Últ.`) | Def `E5` (`Últ.`) | Def `R2/2` (`Últ.`) | Def `Órd` (`Últ.`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **La Rebonita** (`7B+7E+7C+10O`) | `M / I / P` | `100.00 %` | `100.00 %` | `100.00 %` | `100.00 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **31 Solomillo / La Ley** | `Mano` | `99.96–99.97 %` | `99.94–99.96 %` | `99.93–99.94 %` | `99.91–99.93 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **31 Solomillo / La Ley** | `Interm.` | `74.31 %` | `61.94 %` | `53.54 %` | `48.58–48.59 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **31 Solomillo / La Ley** | `Postre` | `55.24 %` | `37.35 %` | `25.63 %` | **`18.49 %`** | `ENVIDO_2` | **`QUIERO`** | `QUIERO` | **`NO_QUIERO`** | **`QUIERO`** | **`NO_QUIERO`** |
| **31 con 7-4** (`11-10-7-4` / `12-10-7-4`) | `Mano` | `99.99 %` | `99.99 %` | `99.99 %` | `99.99 %` | `ENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | `REENVIDO_4` | **`QUIERO`** |
| **31 con 7-4** (`11-10-7-4` / `12-10-7-4`) | `Interm.` | `75.01 %` | `62.81 %` | `54.28 %` | `49.20 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `QUIERO` | `QUIERO` | `NO_QUIERO` |
| **31 con 7-4** (`11-10-7-4` / `12-10-7-4`) | `Postre` | `56.27 %` | `38.45 %` | `26.39 %` | `18.99 %` | `ENVIDO_2` | `QUIERO` | `QUIERO` | `NO_QUIERO` | `QUIERO` | `NO_QUIERO` |
| **32 Real** (`12-12-7-5` / `11-10-7-5`) | `Mano` | `52.98 %` | `37.94 %` | `25.55 %` | `18.21 %` | **`ENVIDO_2`** | `NO_QUIERO` | `QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **32 Real** (`12-12-7-5` / `11-10-7-5`) | `Interm.` | `40.54 %` | `23.66 %` | `15.00 %` | `10.56 %` | `PASO` | `NO_QUIERO` | `QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **32 Real** (`12-12-7-5` / `11-10-7-5`) | `Postre` | `31.02 %` | `14.36 %` | `8.70 %` | `6.12 %` | `PASO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **40 Barco** (`12-12-12-12`) | `M / I / P` | `22.61–23.69 %` | `10.87–9.74 %` | `7.54–7.09 %` | `5.70–5.50 %` | `PASO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **37 Madrid** (`12-11-10-7`) | `M / I / P` | `21.57–18.97 %` | `10.19–7.93 %` | `7.21–6.72 %` | `5.53–5.41 %` | `PASO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |
| **36 / 35 / 33 de Juego** | `M / I / P` | `16.00–0.00 %` | `7.61–0.00 %` | `6.66–5.00 %` | `5.40–5.00 %` | `PASO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO` |

**Tres verdades quirúrgicas en `JUEGO`:**

1. **Un `31` en Postre en `8 Reyes` NO es un monstruo invencible:** Cuando los cuatro jugadores cantan Juego en `8 Reyes`, tu `31` en Postre solo gana el **`46.74 %`** antes de apostar, cae al **`27.72 %`** ante un `Envido 2`, se desploma al **`17.63 %`** ante un `Envido 5` y queda en un mísero **`12.30 %`** frente a un `Órdago` rival (`No quiero` inmediato!). ¿Por qué? Porque cualquiera de los dos rivales sentados delante que tenga otro `31` te gana por la Mano. Solo *La Rebonita* (`7B+7E+7C+10O`) conserva el **`100.00 %`** desde el Postre.
2. **Por qué `[11-10-7-4]` tiene menos equidad en Postre (`44.03 %`) que *Solomillo* (`46.74 %`) en `8 Reyes`:** Fíjate en esa sutileza de bloqueadores. Aunque ambas valen `31`, *Solomillo* (`12-12-12-1`) secuestra `3` Cerdos y `1` Pito, reduciendo las combinaciones de `31` disponibles para los rivales delanteros; en cambio, `11-10-7-4` consume un `7` y un `4` (cartas de rellenar juegos malos rivales) y deja intactos los `8` Pitos y `8` Cerdos ajenos, bajando su equidad en Postre por debajo del umbral de robo (`44.03 % < 44.36 % -> PASO`!).
3. **De `40` para abajo (`40, 37, 36, 35, 34, 33`), cero heroísmos:** Ni siquiera el `40` (*Barco*) alcanza el `26 %` de equidad cuando hay múltiples Juegos en mesa (`25.44 %` en Mano, `12.49 %` ante `Envido 2`). Con `33` fuera de Mano, tu probabilidad de ganar sin error rival es literalmente **`0.00 %`** (pues el peor Juego posible es `33` y el rival delantero te gana hasta empatando a `33`).

---

### 4.3 La Regla de Oro del `-1` (*Fold Discipline* y Catálogo de Manos-Trampa)

¿Por qué el jugador aficionado pierde temporada tras temporada contra los veteranos de club aunque ligue las mismas cartas? Porque evalúa su mano **en el vacío** (*«tengo dos Cerdos, gana el `74 %` de las veces, ¿cómo no voy a querer dos piedras?»*).

Ese razonamiento viola el **Teorema de Bayes**. Tu rival no envida con una mano elegida al azar entre las `91 390` del mazo: envida con el subconjunto polarizado de manos que superan su propio umbral de ataque. En `extreme-equity-eval.ts`, cada mano rival $h$ con fuerza normalizada $\text{str}(h) \in [0, 1]$ recibe ante una apuesta de intensidad $S _ {\text{silla}}$ el peso posterior:

$$
w _ {\text{ataque}}(h) = w _ {\text{previa}}(h)\cdot\left(f _ {\text{bluff}} + e^{S _ {\text{silla}}\cdot\,\text{str}(h)}\right)
$$

Con `baseRivalBetSkew = 4.1713` y suelo de farol `bluffFloor = 0.08`, una mano rival máxima ($\text{str} = 0.95$) multiplica su verosimilitud por $0.08 + e^{4.1713 \times 0.95} \approx \mathbf{52.68}$ frente a una mano débil ($\text{str} = 0$, peso $1.08$). Ante un `Envido 5` (`skew = 6.0484`), el factor de concentración salta a **$313\times$**, y ante un `Órdago` (`skew = 8.9683`) supera **$5\,000\times$**. Al mismo tiempo, para decir `Quiero` en `10–10` sobre `40` piedras, `EXTREMA` exige superar no solo el punto de equilibrio Markoviano (`25.34 %`), sino un margen evolutivo adicional `callMarginBase = +13.74 %` (**`minCall = 39.08 %`** en `GRANDE`/`CHICA`).

Las dos tablas siguientes (`reglaDelMenosUnoTrapHands` más síntesis transversal de los 5 lances) muestran las **Manos-Trampa** más letales del Mus: jugadas con **`64 %` a `86 %` de equidad incondicional en Mano** que se derrumban al **`13 %`–`30 %`** en el Postre frente a un envite rival.

#### Tabla 4.5 — Catálogo Verificado de Manos-Trampa (`reglaDelMenosUnoTrapHands` y Cruces de Lance)

| Modalidad | Lance | Mano-Trampa (Naipes) | `Eq Libre` en Mano (Ilusión Óptica) | `Eq Posterior` en Postre vs `Envido 2` | Veredicto vs `Envido 2` (`Últ.`) | `Eq Posterior` en Postre vs `Envido 5` | Veredicto vs `Envido 5` (`Últ.`) | Diagnóstico de la Trampa |
| :---: | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **`8_REYES`** | `PUNTO` | **28 con Medias de 6s** (`12/11/10-6-6-6`) | **`85.79 %`** | **`30.78 %`** | **`NO_QUIERO`** | **`18.13 %`** | **`NO_QUIERO`** | Tus tres Seises bloquean cartas medias ajenas y empujan el rango rival que envida hacia `29` y `30` (o `28` de Mano). |
| **`8_REYES`** | `PARES` | **Par de Cerdos + Fig + Pito** (`12-12-11/10/7/6/5/4-1`) | **`74.88 %`** | **`22.81 %`** | **`NO_QUIERO`** | **`13.85 %`** | **`NO_QUIERO`** | Cualquier rival delante con Par de Cerdos te gana por la Mano, y contra `Medias`/`Duples` estás muerto. |
| **`8_REYES`** | `PUNTO` | **27 con Medias de 7s** (`7-7-7-6`) | **`73.84 %`** | **`25.00 %`** | **`NO_QUIERO`** | **`13.79 %`** | **`NO_QUIERO`** | `27` de Postre pierde todos los empates a `27` y choca contra el muro de `28–30` cuando te envidan. |
| **`8_REYES`** | `PARES` | **Par de Cerdos limpio** (`12-12-11-10` .. `12-12-7-6`) | **`72.39 %`** | **`21.84 %`** | **`NO_QUIERO`** | **`13.26 %`** | **`NO_QUIERO`** | El clásico desangre de peña: pagar `Par de Cerdos` en Postre regala `2 + intrínsecos` casi 4 de cada 5 veces. |
| **`8_REYES`** | `GRANDE` | **Cerdo + 2 Caballos + Sota** (`12-11-11-10`) | **`70.13 %`** | **`29.97 %`** | **`NO_QUIERO`** | **`19.85 %`** | **`NO_QUIERO`** | Con `7` Cerdos fuera, quien abre `GRANDE` representa `2+` Cerdos; tus Caballos jamás entran al desempate. |
| **`8_REYES`** | `CHICA` | **Pito + dos Cuatros + 5** (`5-4-4-1`) | **`70.13 %`** | **`30.00 %`** | **`NO_QUIERO`** | **`19.66 %`** | **`NO_QUIERO`** | Espejo exacto en `CHICA`: un solo Pito en `8 Reyes` es papel mojado frente a agresión directa. |
| **`8_REYES`** | `GRANDE` | **2 Cerdos bajos** (`12-12-7-4`) | **`86.63 %`** | `59.63 %` | `QUIERO` | **`49.10 %`** | **`NO_QUIERO`** | Paga `Envido 2`, pero ante `Envido 5` cae por debajo del umbral de `5` piedras (`40.53 % + 13.74 % = 54.27 %`). |
| **`8_REYES`** | `JUEGO` | **31 en Postre** (`12-12-12-1` / `12-11-10-1`) | **`99.99 %`** | `27.72 %` | `QUIERO` *(por bono +3)* | **`17.63 %`** | **`NO_QUIERO`** | Paga `2` por el bono de `3` tantos del `31`, pero foldea sin dudar ante `Envido 5`, `Reenvido` u `Órdago` (`12.30 %`). |
| **`4_REYES`** | `PUNTO` | **27 Punto** (`7-7-7-6` / `Fig-7-7-3` / `Fig-7-6-4`) | **`77.12–75.92 %`** | **`28.67–28.01 %`** | **`NO_QUIERO`** | **`15.54–15.08 %`** | **`NO_QUIERO`** | En `4 Reyes` `27` sirve para robar de cara (`75.65 % -> Envido 2`), **nunca** para pagar en Postre. |
| **`4_REYES`** | `PUNTO` | **27 con Figuras/Pareja** (`Fig-6-6-5` / `12-12-6-1` / `12-12-5-2`) | **`75.84–75.54 %`** | **`28.27–27.30 %`** | **`NO_QUIERO`** | **`15.20–14.63 %`** | **`NO_QUIERO`** | De `75.6 %` de cara a `27.7 %` defendiendo: un colapso de `-47.9` puntos porcentuales por Bayes + posición. |
| **`4_REYES`** | `PARES` | **Par de Caballos** (`11-11-7-4`) | **`64.93 %`** | `44.74 %` | `QUIERO` | **`38.93 %`** | **`NO_QUIERO`** | Paga `Envido 2` en `4R`, pero abandona disciplinadamente ante un `Envido 5` fuerte. |

> [!CAUTION]
> **Por Qué la Regla del `-1` Gana el `~80 %` de las Vacas (`79.62 %` Certificado):** En el *holdout* global, `EXTREMA` dice `No quiero` el **`86.24 %`** de las veces que afronta una apuesta (`10.47 %` `Quiero`, `3.29 %` `Reenvido`/`Órdago`), mientras que `OPTIMA` paga más del doble (`22.69 %` `Quiero`) y `FAROLERO` casi el cuádruple (`37.91 %` `Quiero`). Cuando dices `No quiero` con `Par de Cerdos` en Postre (`8R`) o con `27 de Punto` en Postre (`4R`), tu orgullo pierde `-1` piedra, pero tu probabilidad de ganar el juego $W _ {40}$ apenas cede `1.43`–`3.38` puntos porcentuales en lugar de desplomarse `-8` a `-18` puntos pagando un bote dominado.

---

### 4.4 El Arte del Farol Rentable y Guía Maestra Absoluta de `PUNTO`

#### A. Ventanas Exactas del Farol Rentable (`bluffWindows`)

En `holdout-evaluation.json`, los ataques con mano ligera (`strength < 0.42`) del perfil `FAROLERO` perdieron **`-3 030` piedras netas (`-0.0130` piedras/envite)**, mientras que los ataques ligeros de `EXTREMA` cosecharon **`+192 733` piedras netas (`+0.4241` piedras/envite, y `+0.7117` en *"Para salirse"*)** con `283 187` dejadas ganadas. La receta humana para replicar exactamente esa ganancia consiste en respetar **tres prohibiciones de hierro** y **una ventana quirúrgica**:

1. **Prohibición 1 — Cero faroles puros en `Mano` o `Intermedio` (`0.00 %`):** Jamás abras de farol quedando rivales por hablar detrás ni dejando a tu propio compañero detrás sin información (`!allRivalsChecked || partnerAfterMe`). La única excepción con mano propia `< 45 %` delante de tu socio es el **envite-cebo (`partnerBaitBetFreq = 56.16 %`, `28.08 %` efectivo)**: envidar `2` piedras porque tu compañero sentado detrás ya te señó `31`, `Duples`, `Tres Cerdos` o `Tres Pitos` sin haber sido cazado.
2. **Prohibición 2 — Cero faroles en `JUEGO`, con rival a `<= 3` piedras o bajo *caza* (`0.00 %`):** Sobre `58 701` aperturas de `EXTREMA` en `JUEGO`, el número de faroles fue exactamente **`0`**. Tampoco farolees jamás si al rival le faltan `<= 3` piedras (`oppRem <= 3`, donde te pagará o te meterá `Órdago` por necesidad), ni si te cazaron tu propia seña en la ronda, ni si cazaste una seña rival fuerte para ese lance.
3. **Prohibición 3 — Cero faroles con basura muerta bajo el suelo combinatorio (`minBluffFloor`):** Incluso desde el Postre tras doble `Paso` rival, `EXTREMA` exige tener bloqueadores o *outs* de desempate (`soloEquity >= 24.00 %` en `GRANDE`/`CHICA`/`PARES`, `>= 35.00 %` en `PUNTO`, y rebajado a `>= 14.00 %` únicamente contra rivales ultraconservadores con `foldRate > 80 %`).

##### Tabla 4.6 — Modulación Adaptativa de la Frecuencia de Farol en Postre tras `Paso` Rival (`bluffWindows.byRivalArchetype`)

| Arquetipo Rival Observado | `foldRate` Rival | Frecuencia Efectiva de Farol (`Envido 2` en Postre) | Suelo Mínimo de Equidad (`minFloorStd`) | Regla Práctica de Aplicación en Mesa |
| :--- | :---: | :---: | :---: | :--- |
| **Mesa Desconocida (`neutralPrior`)** | `74.00 %` | **`10.87 %`** (`bluffRateBase`) | `24.00 %` (`35.00 %` en Punto) | Roba ~1 de cada 9 veces que te llegue en `Paso` al Postre con un Cerdo suelto o Pito suelto (`~25–43 %`). |
| **Piedrero / Amarrategui (`PRUDENTE`)** | `88.00 %` | **`12.48 %`** *(hasta `12.82 %` en 5 manos)* | **`14.00 %`** | Amplía drásticamente el rango de robo: como abandona casi 9 de cada 10 veces, hasta cartas medias roban `+1` rentable. |
| **Bravucón / Pagador (`FAROLERO`)** | `52.00 %` | **`8.34 %`** *(baja a `7.97 %` en 5 manos)* | `24.00 %` | Cierra los faroles y traslada toda tu agresión a manos de valor pesado (`Envido 4` y `Envido 5`). |

---

#### B. Guía Maestra de `PUNTO` (`24` a `30` en `8 Reyes` y `4 Reyes`)

`PUNTO` es el lance peor jugado por los aficionados porque ignoran dos realidades matemáticas:

1. **La Doble Piedra de la Dejada en `PUNTO`:** Cuando envidas `2` al Punto y el rival dice `No quiero`, te apuntas **`+1` piedra inmediata de dejada en vivo** y, además, al llegar el recuento final (si nadie se salió antes), te apuntas **`+1` piedra obligatoria del Punto en mesa** (`2` piedras totales ganadas sin enseñar las cartas). Por eso las dejadas generan el **`43.05 %` de todas las piedras de `PUNTO` en `8 Reyes` y el `46.96 %` en `4 Reyes`**, y por eso en **`4 Reyes`** (donde el `30.90 %` de todas las manos van al Punto, el doble que el `15.08 %` de `8 Reyes`) dominar este lance decide vacas enteras.
2. **La Inferencia Cruzada desde el Cante de `PARES`:** Antes de jugar el `PUNTO`, los cuatro jugadores ya han declarado públicamente *«Pares: Sí»* o *«Pares: No»*. Esa información **transforma radicalmente la distribución de puntos rivales**.

##### Tabla 4.7A — Matriz Maestra de `PUNTO` (`24` a `30`) condicionada a `"Pares: No"` vs `"Pares: Sí"` Rival (`puntoMaster`)

| Modalidad | Suma y Mano Tipo | Rivales Cantaron **`"Pares: No"`**: `Eq Mano` (`Acción`) | Rivales **`"Pares: No"`**: `Eq Postre tras Paso` (`Acción`) | Rivales Cantaron **`"Pares: Sí"`**: `Eq Mano` (`Acción`) | Rivales **`"Pares: Sí"`**: `Eq Postre tras Paso` (`Acción`) | Defensa `Envido 2` (`1.º` / `Últ.` Defensor) |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| **`8_REYES`** | **`30` Punto** (`12-10-6-4`) | `100.00 %` (`ENVIDO_4`) | `95.22 %` (`ENVIDO_4`) | `100.00 %` (`ENVIDO_4`) | `92.33 %` (`ENVIDO_4`) | `REENVIDO_4` / `QUIERO` |
| **`8_REYES`** | **`29` Punto** (`12-10-5-4`) | `92.86 %` (`ENVIDO_4`) | `88.84 %` (`ENVIDO_2`) | `92.05 %` (`ENVIDO_4`) | `86.68 %` (`ENVIDO_2`) | `QUIERO` / `QUIERO` |
| **`8_REYES`** | **`28` Punto** (`12-11-7-1`) | `82.39 %` (`ENVIDO_2`) | `68.50 %` (`ENVIDO_2`) | `82.75 %` (`ENVIDO_2`) | `74.07 %` (`ENVIDO_2`) | **`NO_QUIERO`** / **`QUIERO`** |
| **`8_REYES`** | **`27` Punto** (`12-11-6-1`) | `64.71 %` (**`PASO`**) | `52.14 %` (**`PASO`**) | **`69.14 %`** (**`ENVIDO_2`**) | **`62.93 %`** (**`ENVIDO_2`**) | `NO_QUIERO` / `NO_QUIERO` |
| **`8_REYES`** | **`26` Punto** (`12-11-5-1`) | `46.22 %` (`PASO`) | `35.52 %` (`PASO`) | **`60.24 %`** (`PASO`) | **`53.98 %`** (`PASO`) | `NO_QUIERO` / `NO_QUIERO` |
| **`8_REYES`** | **`25` Punto** (`12-11-4-1`) | `32.80 %` (`PASO`) | `23.58 %` (`PASO`) | **`49.52 %`** (`PASO`) | **`41.48 %`** (`PASO`) | `NO_QUIERO` / `NO_QUIERO` |
| **`8_REYES`** | **`24` Punto** (`12-7-6-1`) | `19.07 %` (`PASO`) | `15.78 %` (`PASO`) | **`42.52 %`** (`PASO`) | **`39.48 %`** (`PASO`) | `NO_QUIERO` / `NO_QUIERO` |
| **`4_REYES`** | **`30` Punto** (`12-10-6-4`) | `100.00 %` (`ENVIDO_4`) | `95.52 %` (`ENVIDO_4`) | `100.00 %` (`ENVIDO_4`) | `93.67 %` (`ENVIDO_4`) | `REENVIDO_4` / `QUIERO` |
| **`4_REYES`** | **`29` Punto** (`12-10-5-4`) | `94.34 %` (`ENVIDO_4`) | `87.60 %` (`ENVIDO_2`) | `93.18 %` (`ENVIDO_4`) | `86.18 %` (`ENVIDO_2`) | `QUIERO` / `QUIERO` |
| **`4_REYES`** | **`28` Punto** (`12-11-7-1`) | `85.78 %` (`ENVIDO_2`) | `77.20 %` (`ENVIDO_2`) | `85.51 %` (`ENVIDO_2`) | `79.08 %` (`ENVIDO_2`) | **`NO_QUIERO`** / **`QUIERO`** |
| **`4_REYES`** | **`27` Punto** (`12-11-6-1`) | `75.64 %` (**`ENVIDO_2`**) | `67.51 %` (**`ENVIDO_2`**) | `75.67 %` (**`ENVIDO_2`**) | `68.20 %` (**`ENVIDO_2`**) | `NO_QUIERO` / `NO_QUIERO` |
| **`4_REYES`** | **`26` Punto** (`12-11-5-1`) | `64.71 %` (`PASO`) | `56.62 %` (**`PASO`**) | `66.46 %` (`PASO`) | **`58.48 %`** (**`ENVIDO_2`**) | `NO_QUIERO` / `NO_QUIERO` |
| **`4_REYES`** | **`25` Punto** (`12-11-4-1`) | `55.31 %` (`PASO`) | `44.96 %` (`PASO`) | `55.30 %` (`PASO`) | `49.43 %` (`PASO`) | `NO_QUIERO` / `NO_QUIERO` |
| **`4_REYES`** | **`24` Punto** (`12-7-6-1`) | `42.47 %` (`PASO`) | `34.16 %` (`PASO`) | `49.36 %` (`PASO`) | `42.23 %` (`PASO`) | `NO_QUIERO` / `NO_QUIERO` |

##### Tabla 4.7B — Desglose Completo de `PUNTO` sin Filtro Previo de Pares (`Mano`, `Intermedio`, `Postre` y Escalera Defensiva)

| Modalidad | Punto | `Eq Libre` (`M / I / P`) | `Eq vs E2` (`M / I / P`) | `Eq vs E5` (`M / I / P`) | `Eq vs Órd` (`M / I / P`) | Abrir (`M / I / P`) | Def `E2` `1.º` / `Últ.` (`Mano`) | Def `E2` `Últ.` (`Postre`) | Def `Órd` (`Mano` / `Postre`) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`8_REYES`** | **`30`** | `100 / 96.77 / 93.64 %` | `100 / 85.35 / 71.63 %` | `100 / 79.76 / 60.88 %` | `100 / 70.71 / 43.44 %` | `E4 / E4 / E4` | `REENVIDO_4 / REENVIDO_4` | `QUIERO` | **`QUIERO`** / **`NO_QUIERO`** |
| **`8_REYES`** | **`29`** | `92.42 / 90.01 / 87.66 %` | `70.41 / 62.85 / 55.71 %` | `59.33 / 50.98 / 43.12 %` | `41.43 / 33.11 / 25.31 %` | `E4 / E4 / E2` | `QUIERO / QUIERO` | `QUIERO` | `NO_QUIERO / NO_QUIERO` |
| **`8_REYES`** | **`28`** | `82.58 / 76.78 / 71.38 %` | `47.13 / 37.13 / 28.47 %` | `34.87 / 26.35 / 19.04 %` | `19.30 / 13.74 / 9.01 %` | `E2 / E2 / E2` | `NO_QUIERO / QUIERO` | `NO_QUIERO` | `NO_QUIERO / NO_QUIERO` |
| **`8_REYES`** | **`27`** | `67.01 / 62.17 / 57.67 %` | `26.72 / 22.12 / 18.12 %` | `18.08 / 15.13 / 12.59 %` | `8.71 / 7.51 / 6.49 %` | `PASO / PASO / PASO` | `NO_QUIERO / NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO / NO_QUIERO` |
| **`8_REYES`** | **`26..24`** | `53.30..26.71 %` | `16.64..6.21 %` | `11.87..7.17 %` | `6.32..5.29 %` | `PASO / PASO / PASO` | `NO_QUIERO / NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO / NO_QUIERO` |
| **`4_REYES`** | **`30`** | `100 / 97.36 / 94.80 %` | `100 / 86.09 / 72.93 %` | `100 / 80.30 / 61.70 %` | `100 / 71.61 / 44.84 %` | `E4 / E4 / E4` | `REENVIDO_4 / REENVIDO_4` | `QUIERO` | **`QUIERO`** / **`NO_QUIERO`** |
| **`4_REYES`** | **`29`** | `93.89 / 90.40 / 87.05 %` | `72.42 / 60.63 / 49.74 %` | `61.33 / 48.03 / 35.80 %` | `44.69 / 31.50 / 19.39 %` | `E4 / E4 / E2` | `QUIERO / QUIERO` | `QUIERO` | `NO_QUIERO / NO_QUIERO` |
| **`4_REYES`** | **`28`** | `85.67 / 81.71 / 77.93 %` | `49.66 / 41.19 / 33.51 %` | `35.70 / 28.06 / 21.19 %` | `19.25 / 14.02 / 9.33 %` | `E2 / E2 / E2` | `NO_QUIERO / QUIERO` | `QUIERO` | `NO_QUIERO / NO_QUIERO` |
| **`4_REYES`** | **`27`** | `75.65 / 71.61 / 67.78 %` | `32.68 / 28.08 / 23.93 %` | `20.67 / 17.62 / 14.89 %` | `9.16 / 7.91 / 6.80 %` | `E2 / E2 / E2` | `NO_QUIERO / QUIERO` | `NO_QUIERO` | `NO_QUIERO / NO_QUIERO` |
| **`4_REYES`** | **`26..24`** | `65.39..37.15 %` | `23.10..10.51 %` | `14.47..8.83 %` | `6.71..5.53 %` | `PASO / PASO / PASO` | `NO_QUIERO / NO_QUIERO` | `NO_QUIERO` | `NO_QUIERO / NO_QUIERO` |

> [!TIP]
> **El Interruptor Secreto del `27` en `8 Reyes` y del `26` en `4 Reyes`:** Mira la Tabla 4.7A. Si llevas **`27` de Punto** en `8 Reyes` y ambos rivales cantaron *«Pares: No»*, en `8 Reyes` eso les prohíbe tener dos Pitos (`1+1`) y les fuerza cuatro rangos distintos que acumulan muchos `28–30` (`15.48 %` de todo el mazo sin pares, o `19.51 %` condicionado a no tener Juego): tu equidad es `64.71 %` en Mano y `52.14 %` en Postre -> **`PASO`**. Pero si ambos rivales cantaron **«Pares: Sí»** y luego **«Juego: No»**, muchas de sus manos están atadas en parejas bajas (`Pitos`, `Cuatros`, `Cincos`) que hunden su suma de puntos: tu `27` salta a **`69.14 %` en Mano y `62.93 %` en Postre -> `ENVIDO_2` en ambas sillas**! Exactamente el mismo fenómeno enciende el robo con **`26` de Punto en Postre en `4 Reyes`** (`56.62 % -> PASO` contra `"Pares: No"`, subiendo a **`58.48 % >= 58.00 % -> ENVIDO_2`** contra `"Pares: Sí"`). Y con `24` de Punto en `8 Reyes`, que el rival tenga Pares sin Juego **más que duplica tu equidad** (`19.07 % -> 42.52 %`).

---

## Bloque 5 — Inferencia de Cartas Declaradas (*Card Removal*) y Lectura Psicológica en `< 5` Manos

### 5.1 Los Tres Teoremas Exactos de Remoción e Inferencia Cruzada

En el Mus no hace falta «adivinar el alma» del contrario cuando la combinatoria exacta ya ha eliminado la mitad de sus jugadas posibles. Cada palabra reglamentaria pronunciada antes de tu turno recorta determinísticamente las `91 390` manos posibles del rival.

#### Teorema I — El Teorema de `"Pares: No"` y el Principio del Palomar (`Pigeonhole Principle`)

En **`8 Reyes`**, todo Tres es un Cerdo (`12`) y todo Dos es un Pito (`1`). En consecuencia, **es matemáticamente imposible sostener `2` o más Cerdos, `2` o más Pitos, o `40` de Juego sin tener Pares** (en el caso del `40`, cuatro figuras entre los tres rangos `{12, 11, 10}` fuerzan al menos una pareja por el Principio del Palomar!). Observa el colapso exacto sobre las `91 390` manos iniciales (`block5_cardRemovalAndAdaptation.removal.paresConditioning`):

##### Tabla 5.1 — Radiografía Combinatoria Exacta de un Rival según su Cante de `PARES` (`8 Reyes` vs `4 Reyes`)

| Métrica de la Mano Rival | `8R` Incondicional (`91 390`) | `8R` Dado **`"Pares: No"`** (`39 680`) | `8R` Dado **`"Pares: Sí"`** (`51 710`) | `4R` Incondicional (`91 390`) | `4R` Dado **`"Pares: No"`** (`53 760`) | `4R` Dado **`"Pares: Sí"`** (`37 630`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Cuota del universo total de repartos** | `100.00 %` | **`43.42 %`** (`43.4183 %`) | **`56.58 %`** (`56.5817 %`) | `100.00 %` | **`58.82 %`** (`58.8248 %`) | **`41.18 %`** (`41.1752 %`) |
| **Probabilidad de llevar `2+ Cerdos` (Reyes)** | `17.23 %` | **`0.00 %` (Imposible)** | **`30.46 %`** (`30.4583 %`) | `4.29 %` | **`0.00 %` (Imposible)** | **`10.43 %`** (`10.4305 %`) |
| **Probabilidad de llevar `3+ Cerdos`** | `2.04 %` | **`0.00 %` (Imposible)** | **`3.60 %`** (`3.6009 %`) | `0.16 %` | **`0.00 %` (Imposible)** | **`0.39 %`** (`0.3853 %`) |
| **Probabilidad de llevar `2+ Pitos`** | `17.23 %` | **`0.00 %` (Imposible)** | **`30.46 %`** (`30.4583 %`) | `4.29 %` | **`0.00 %` (Imposible)** | **`10.43 %`** (`10.4305 %`) |
| **Probabilidad de llevar `3+ Pitos`** | `2.04 %` | **`0.00 %` (Imposible)** | **`3.60 %`** (`3.6009 %`) | `0.16 %` | **`0.00 %` (Imposible)** | **`0.39 %`** (`0.3853 %`) |
| **Probabilidad total de llevar `JUEGO` ($\ge 31$)** | `26.75 %` | **`20.65 %`** (`20.6452 %`) | **`31.43 %`** (`31.4291 %`) | `12.82 %` | **`9.05 %`** (`9.0476 %`) | **`18.22 %`** (`18.2168 %`) |
| **Probabilidad exacta de llevar `31`** | `9.17 %` | **`9.03 %`** (`9.0323 %`) | `9.28 %` (`9.2825 %`) | `3.33 %` | `3.33 %` (`3.3333 %`) | `3.32 %` (`3.3165 %`) |
| **Probabilidad exacta de llevar `32`** | `2.89 %` | `3.23 %` (`3.2258 %`) | `2.63 %` (`2.6301 %`) | `2.55 %` | `1.90 %` (`1.9048 %`) | `3.48 %` (`3.4760 %`) |
| **Probabilidad exacta de llevar `40`** | `1.99 %` | **`0.00 %` (Imposible)** | **`3.52 %`** (`3.5196 %`) | `0.54 %` | **`0.00 %` (Imposible)** | **`1.32 %`** (`1.3154 %`) |
| **Probabilidad de `Punto >= 28` (sin Juego)** | `12.85 %` | **`15.48 %`** (`15.4839 %`) | `10.83 %` (`10.8316 %`) | `12.27 %` | `12.86 %` (`12.8571 %`) | `11.42 %` (`11.4191 %`) |
| **Probabilidad exacta de `30 de Punto`** | `3.31 %` | `3.23 %` (`3.2258 %`) | `3.37 %` (`3.3727 %`) | `3.06 %` | `2.86 %` (`2.8571 %`) | `3.35 %` (`3.3484 %`) |

**Aplicación inmediata en mesa del Teorema de `"Pares: No"`:**
- Si en `GRANDE` un rival te envida fuerte y dos calles después canta **«Pares: No»**, ya sabes con certeza del **`100 %`** que su envite en `GRANDE` **era un farol o como máximo un solo Cerdo (`Cerdo-Caballo-Sota-*`)**: anótalo mentalmente en el acto como agresor capaz de envidar sin dobles Cerdos!
- Cuando un rival canta **«Pares: No»** y acto seguido **«Juego: Sí»** en `8 Reyes`, su probabilidad condicional de llevar **`31`** es $\frac{9.0323}{20.6452} = \mathbf{0.4375}$ (`43.75 %`), tiene **`0.00 %` de llevar `40`**, y todo `31` que porte procede obligatoriamente de estructuras limpias sin pareja como ***La Ley del Mus* (`Cerdo-Caballo-Sota-Pito`)** o `Figura-Figura-7-4` (jamás de *Solomillo* `12-12-12-1`, ni de `12-12-10-1`, ni de `11-11-12-1`).

---

#### Teorema II — El Teorema del Descarte de `1` Carta seguido de `"Juego: Sí"` (`82.26 %` Monstruo!)

Este es, posiblemente, **el hallazgo más rentable para un jugador humano en toda la guía**. Supón que hay Mus, observas que un rival **se descarta exactamente de `1` sola carta** y, al cortarse el Mus en la siguiente vuelta, ese mismo jugador canta **«Juego: Sí»**. ¿Qué suma exacta esconde en la mano cuando juega con racionalidad óptima (`EXTREMA`)?

##### Tabla 5.2 — Distribución Posterior Exacta del Juego Rival tras Descartar `1` Carta y Cantar `"Juego: Sí"`

| Suma Exacta del Juego Rival | Posterior en **`8 Reyes`** (`%`) | Posterior en **`4 Reyes`** (`%`) | Explicación Combinatoria del Descarte Racional de `1` Carta |
| :---: | :---: | :---: | :--- |
| **`31`** | **`67.30 %`** (`67.2993 %`) | **`44.05 %`** (`44.0503 %`) | En `8R`, tirar `1` carta retiene tres figuras (`30` pts) buscando cualquiera de los `8` Pitos (`8/36` de impacto directo a `31`!). |
| **`32`** | **`0.00 %`** (`0.0000 %`) | **`7.09 %`** (`7.0947 %`) | En `8R` **jamás** se retienen `22` puntos tirando `1` carta (no existen Doses de `2` puntos!). En `4R` sí se retiene `12-10-2` o `12-12-2`. |
| **`33`** | **`0.00 %`** (`0.0000 %`) | **`6.65 %`** (`6.6457 %`) | En `8R` tampoco existen Treses de `3` puntos (`3 = Cerdo = 10` pts): `23` puntos con 3 naipes exigiría `10-7-6` (se tiran `2` o `3`, nunca `1`). |
| **`34`** | `4.43 %` (`4.4343 %`) | `6.65 %` (`6.6457 %`) | Tres figuras (`30` pts) que roban un `4` del mazo (`4` copias frente a `8` Pitos y `13` figuras restantes). |
| **`35`** | `4.43 %` (`4.4343 %`) | `6.51 %` (`6.5110 %`) | Tres figuras (`30` pts) que roban un `5` del mazo. |
| **`36`** | `4.43 %` (`4.4343 %`) | `6.51 %` (`6.5110 %`) | Tres figuras (`30` pts) que roban un `6` del mazo. |
| **`37`** | `4.43 %` (`4.4343 %`) | `7.18 %` (`7.1846 %`) | Tres figuras (`30` pts) que roban un `7` (o `27 + figura` en `4R`). |
| **`40`** | **`14.96 %`** (`14.9635 %`) | **`15.36 %`** (`15.3570 %`) | Tres figuras (`30` pts, p. ej. `Medias` de Cerdos/Caballos/Sotas) que enganchan una cuarta figura (`10` pts). |
| **Suma Monstruo (`31` + `40`)** | **`82.26 %`** (`82.2628 %`) | **`59.41 %`** (`59.4073 %`) | **En `8 Reyes`, más de 4 de cada 5 veces lleva `31` (`67.30 %`) o `40` (`14.96 %`)!** |

```mermaid
xychart-beta
    title "Posterior Exacto de Juego tras Descartar 1 Carta y Cantar Juego: Si (8 Reyes vs 4 Reyes)"
    x-axis ["31", "32", "33", "34", "35", "36", "37", "40"]
    y-axis "Probabilidad Posterior (%)" 0 --> 70
    bar "8 Reyes (%)" [67.30, 0.00, 0.00, 4.43, 4.43, 4.43, 4.43, 14.96]
    bar "4 Reyes (%)" [44.05, 7.09, 6.65, 6.65, 6.51, 6.51, 7.18, 15.36]
```

> [!WARNING]
> **Mandamiento Anti-Suicidio en `8 Reyes`:** Cuando un jugador competente se tira **una sola carta** en `8 Reyes` y después canta Juego, lleva **`31` dos tercios largos de las veces (`67.30 %`)** y **`31` o `40` el `82.26 %` de las veces**, con **`0.00 %` exacto de llevar `32` o `33`**. Pagarle un envite con `36` o `37` (*Madrid*) esperando pillarle con `34` o `35` es regalar piedras contra un muro del **`82.26 %`** (y `> 91 %` en cuanto él mismo decide abrir apuesta).

---

#### Teorema III — Inferencia Cruzada de `GRANDE` hacia `CHICA` (`grandeToChicaShift`)

Aunque el desplazamiento es sutil, cierra el círculo de información entre los dos primeros lances:

- Si `GRANDE` acaba de resolverse en **`Paso` unánime** (`grandeSignalMode = -1`), los rivales tienen un `62 %` menos de probabilidad de esconder `3+` Cerdos (`w * 0.38`), lo que deja más huecos libres en sus manos de 4 cartas para alojar Pitos y cartas chicas.
- Si, por el contrario, un rival **atacó o cobró dejada de `2+` piedras en `GRANDE`** (`grandeSignalMode = +1`), sus manos con `2+` Cerdos pesan `1.35x` más; cada Cerdo alojado en la mano rival consume uno de sus 4 huecos e impide que esa carta sea un Pito.
- Medido sobre **`6-4-1-1`** (`Dos Pitos con 6 y 4`): en `8 Reyes` la equidad en `CHICA` pasa de `97.12 %` (tras `Grande` en `Paso`) a `97.17 %` (neutra) y sube a **`97.36 %`** tras `Grande` envidada (`99.12 % -> 99.15 % -> 99.22 %` en `4 Reyes`). En manos fronterizas de un solo Pito en Postre, esa décima adicional inclina los robos ajustados cuando los rivales acaban de exhibir músculo en `GRANDE`.

---

### 5.2 Manual Anti-Arquetipos Humanos en `< 5` Manos (`PublicTableMemory` y `adaptationMatrix`)

¿Cuántas manos necesita `EXTREMA` para radiografiar psicológicamente a un desconocido sin hacer trampas? **Menos de cinco manos.** En `public-table-memory.ts`, cada decisión pública (cortar o dar Mus, abrir en `NO_BET`, abandonar ante envite y mostrar cartas ligeras `< 0.33` tras apostar en un recuento legal) actualiza cuatro estimadores Beta-Binomiales en línea:

$$
\hat{\theta} _ {\text{cut}} = \frac{c + 1.50}{n _ {\text{mus}} + 5}, \quad \hat{\theta} _ {\text{aggr}} = \frac{a + 1.92}{n _ {\text{nobet}} + 6}, \quad \hat{\theta} _ {\text{fold}} = \frac{f + 4.44}{n _ {\text{def}} + 6}, \quad \hat{\theta} _ {\text{bluff}} = \frac{b _ {\text{lig}} + 0.48}{n _ {\text{sd}} + 4}, \quad w = \frac{N _ {\text{obs}}}{N _ {\text{obs}} + 14}
$$

Al cabo de apenas **5 manos** (`~25` a `30` micro-observaciones públicas entre Mus, lances y dos o tres recuentos), el peso muestral alcanza **`w = 0.6500` a `0.6818`** (dos tercios de la confianza asintótica total!). La tabla siguiente (`block5_cardRemovalAndAdaptation.adaptationMatrix`) certifica cómo recalibra el motor sus gatillos exactos frente a los cuatro arquetipos rivales y los dos extremos de compañero:

#### Tabla 5.3 — Matriz Exacta de Adaptación Bayesiana en `< 5` Manos (`adaptationMatrix`, Marcador `10–10` en `8 Reyes`)

| Arquetipo Detectado (`< 5` Manos) | Perfil Posterior (`cut / aggr / fold / bluff`, `w`) | `minCall` Grande (`Últ.` Def.) | Umbral Pago `Órdago` | Frec. Farol en Postre | Apertura Valor con `3 Cerdos` | Defensa `2R+Cab` vs `Envido 2` | Umbral Corte Mano (`8R`) | ¿Auto-Corte Ciego si Socio Seña `31`? |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`NEUTRAL_PRIOR`** *(Mano 1, sin datos)* | `30.0 / 32.0 / 74.0 / 12.0 %` (`w=0.0000`) | **`39.08 %`** | **`87.31 %`** | **`10.87 %`** | `ENVIDO_2` | `REENVIDO_2` | `1.8794` | **`SÍ`** (`true`) |
| **`RIVAL_BRAVUCON_FAROLERO`** | `45.0 / 59.5 / 53.7 / 49.8 %` (`w=0.6818`) | **`33.53 %`** | **`82.55 %`** | **`7.97 %`** | **`ENVIDO_5`** | `REENVIDO_2` | `1.8794` | **`SÍ`** (`true`) |
| **`RIVAL_PIEDRERO_PRUDENTE`** | `25.0 / 18.3 / 88.0 / 6.9 %` (`w=0.6667`) | **`40.23 %`** | **`88.04 %`** | **`12.82 %`** | `ENVIDO_2` | `REENVIDO_2` | `1.8794` | **`SÍ`** (`true`) |
| **`RIVAL_CLUB_SOLIDO`** (`ESTANDAR`/`OPTIMA`) | `35.0 / 32.8 / 70.3 / 6.9 %` (`w=0.6500`) | **`39.08 %`** | **`87.31 %`** | **`10.37 %`** | `ENVIDO_2` | `REENVIDO_2` | `1.8794` | **`SÍ`** (`true`) |
| **`COMPA_GATILLO_FACIL`** *(Socio maníaco)* | Socio: `cut 65.4 %`, `bluff 49.8 %` (`w=0.5625`) | `39.08 %` | `87.31 %` | `10.87 %` | `ENVIDO_2` | `REENVIDO_2` | **`1.9200`** | **`NO` (`false`)** |
| **`COMPA_PIEDRERO`** *(Socio pasivo)* | Socio: `cut 11.5 %`, `bluff 12.0 %` (`w=0.3636`) | `39.08 %` | `87.31 %` | `10.87 %` | `ENVIDO_2` | `REENVIDO_2` | **`1.8714`** | **`SÍ`** (`true`) |

---

### 5.3 Guía de Campo para Explotar a Cada Perfil Humano desde la Quinta Mano

#### 1. Contra el Bravucón / Farolero (`RIVAL_BRAVUCON_FAROLERO`)
- **Cómo ficharlo en 4–5 manos:** Corta casi la mitad de las manos sin mirar silla (`cutRate ~45 %`), abre fuego en más de la mitad de los lances libres (`aggrRate = 59.47 %`), odia abandonar (`foldRate = 53.67 %`) y en el primer o segundo recuento enseña haber envidado `GRANDE` con un solo Cerdo pelado o `CHICA` sin Pitos (`bluffRate = 49.78 %`).
- **Triple ajuste letal:**
  1. **Aplana su polarización y baja tu listón de pago (`39.08 % -> 33.53 %`):** Gracias a `adaptBluffCatchGain = 0.3442`, `EXTREMA` rebaja `-5.55` puntos porcentuales su `minCall` y `-4.76` puntos su umbral de `Órdago` (`87.31 % -> 82.55 %`), cazándole faroles con dos Cerdos pelados, pareja media o `28` de Punto.
  2. **Apaga tus faroles (`10.87 % -> 7.97 %`):** No intentes tirar de un bote a quien no sabe doblar las cartas.
  3. **Dispara el tamaño por valor (`ENVIDO_2 -> ENVIDO_5` con `3 Cerdos`):** Mira la columna `valueOpenActionWith3Reyes`: mientras a una mesa desconocida le abres `Envido 2` (`u = 0.40`) para no espantar clientes, al *Bravucón* (`foldRate = 53.67 % < 62 %`) le estampas **`Envido 5` de salida** con `3 Cerdos + 5` (`12-12-12-5`) porque te va a pagar igual con un Cerdo y Caballo!

#### 2. Contra el Piedrero / Amarrategui (`RIVAL_PIEDRERO_PRUDENTE`)
- **Cómo ficharlo en 4–5 manos:** Pasa casi todo (`aggrRate = 18.25 %`), solo enseña cañones cuando apuesta (`bluffRate = 6.86 %`) y entrega la piedra cada vez que le envidas (`foldRate = 88.00 %`).
- **Doble ajuste letal:**
  1. **Asedio incesante de `+1` piedra desde el Postre:** Sube tu frecuencia de robo al **`12.82 %`** y baja el suelo de equidad del farol del `24 %` al **`14.00 %`**. En `4 Reyes`, combinando aperturas de valor desde el `47.99 %` con robos en Postre, `EXTREMA` aplasta a `PRUDENTE` ganando el **`92.50 %` de las vacas** (`963` barridos espejo contra `10`!).
  2. **Respeto reverencial cuando por fin envida (`adaptTightRespectGain = 0.5426`):** Cuando el *Piedrero* rompe su silencio y envida `2` piedras, **lleva el cañón**. Eleva tu `minCall` (`39.08 % -> 40.23 %`) y tu umbral de `Órdago` (`87.31 % -> 88.04 %`), regálale su triste piedra de dejada (`-1`) y déjale morirse de hambre con sus cuatro Cerdos.

#### 3. Contra el Jugador Formal de Club (`RIVAL_CLUB_SOLIDO`: `ESTANDAR` / `OPTIMA`)
- **Sus tres grietas invisibles:**
  1. **Paga demasiado en defensa (`OPTIMA` dice `Quiero` el `22.69 %` frente al `10.47 %` de `EXTREMA`):** En `PARES` y `JUEGO`, el jugador de club «se enamora» de sus `Medias` o su `32` fuera de posición; sácale valor implacable con `Envido 4` y `Reenvido`.
  2. **Emite señas a ritmo fijo en Mano (`~23.8 %`):** Como no calla cuando es Mano autónoma, cázale sus señas de `31` y `Duples` (véase el [Tomo II: Sinergia de Pareja y Señas](./02_SINERGIA_PAREJA_Y_SENAS.md)) y niégale toda acción posterior.
  3. **Rigidez en `4 Reyes`:** El jugador acostumbrado a `8 Reyes` corta mal y tira las 4 cartas el `40.38 %` de las veces en `4 Reyes`; castígale abriendo desde el **`47.99 %`**.

#### 4. Supervivencia al Propio Compañero (`COMPA_GATILLO_FACIL` vs `COMPA_PIEDRERO`)
En partida real de peña o sala abierta, la mitad de las veces tu mayor enemigo está sentado **frente a ti**. `EXTREMA` demostró en `6 144` vacas mixtas (`55.31 %` de victoria sustituyendo una sola silla frente a `OPTIMA`, $p = 7.06 \times 10^{-24}$) cómo sobrevivir a ambos extremos:

- **Con un compañero gatillo-fácil y farolero (`COMPA_GATILLO_FACIL`, `cutRate = 65.38 %`, `bluffRate = 49.78 %`):**
  1. **Endurece tu propio corte en Mano (`1.8794 -> 1.9200`):** Como él ya corta con cualquier pretexto, cuando por milagro te llega el Mus debes exigir manos más selectas (`partnerCompensationGain = 0.1544`).
  2. **Revoca el corte automático por seña ajena (`untrustedPartner`) y atenúa su peso en defensa:** En cuanto el socio acumula muestra (`w > 0.35`) enseñando faroles constantes en el recuento (`bluffRate > 0.36`), `EXTREMA` **desactiva los cortes ciegos** (`extreme-mus-discard.ts:183`) y rebaja la confianza en su apoyo defensivo hasta un suelo de seguridad del `55 %` (`extreme-equity-eval.ts:152`). Así evitas inmolarte pagando botes desmesurados u órdagos cuando tu pareja juega de forma temeraria.
- **Con un compañero apocado (`COMPA_PIEDRERO`, `cutRate = 11.54 %`):**
  - **Toma el timón de la pareja (`1.8794 -> 1.8714` y bajando con `w`):** Si tu socio solo corta cuando liga *Barco*, asume tú la iniciativa cortando más ágil en Mano, emitiendo señas de guía desde Intermedio/Postre y lanzando **envites-cebo (`28.08 %`)** para obligarle a rentabilizar los cañones que él solito pasaría por timidez.

---

**Siguiente lectura obligatoria:** Cuando cualquiera de los dos marcadores cruza la barrera de las `30`–`35` piedras, las *pot-odds* lineales de este tomo ceden el mando a la frontera absorbente del *«¡Fuera!»*. Pasa ahora al **[Tomo IV: Final de Juego y Para Salirse](./04_FINAL_DE_JUEGO_PARA_SALIRSE.md)** para dominar los mapas exactos $W _ {40}/W _ {30}$ y los `10` problemas quirúrgicos de cierre.
