# Máquina de Estados Finitos de una Partida de Mus (`STATE_MACHINE_MUS.md`)

Este documento modela todos los estados y transiciones deterministas de `packages/mus-engine`.

---

## 1. Diagrama de Estados de Partida y Mano

```mermaid
stateDiagram-v2
    [*] --> LOBBY: createMatch(config)
    LOBBY --> DEAL: startMatch() (4 asientos listos)

    state "Ciclo de una Mano" as HandCycle {
        DEAL --> SPEAK_MUS: Reparte 4 cartas por asiento

        SPEAK_MUS --> DISCARD: Los 4 asientos dicen MUS
        SPEAK_MUS --> LANCE_GRANDE: Cualquier asiento dice CORTAR_MUS

        DISCARD --> SPEAK_MUS: Descarta 1..4 cartas (o 0..4 con Perete) simultáneamente y repone del mazo

        LANCE_GRANDE --> LANCE_CHICA: Paso de los 4 / Quiero / Dejada
        LANCE_CHICA --> DECLARE_PARES: Paso de los 4 / Quiero / Dejada

        DECLARE_PARES --> LANCE_PARES: Ambas parejas tienen Pares
        DECLARE_PARES --> DECLARE_JUEGO: Solo 1 o 0 parejas tienen Pares

        LANCE_PARES --> DECLARE_JUEGO: Paso / Quiero / Dejada

        DECLARE_JUEGO --> LANCE_JUEGO: Ambas parejas tienen Juego (>=31)
        DECLARE_JUEGO --> HAND_SHOWDOWN: Solo 1 pareja tiene Juego (sin apuestas)
        DECLARE_JUEGO --> LANCE_PUNTO: Ningún jugador tiene Juego (todos <=30)

        LANCE_JUEGO --> HAND_SHOWDOWN: Paso / Quiero / Dejada
        LANCE_PUNTO --> HAND_SHOWDOWN: Paso / Quiero / Dejada
    }

    LANCE_GRANDE --> ORDAGO_SHOWDOWN: ORDAGO + QUIERO
    LANCE_CHICA --> ORDAGO_SHOWDOWN: ORDAGO + QUIERO
    LANCE_PARES --> ORDAGO_SHOWDOWN: ORDAGO + QUIERO
    LANCE_JUEGO --> ORDAGO_SHOWDOWN: ORDAGO + QUIERO
    LANCE_PUNTO --> ORDAGO_SHOWDOWN: ORDAGO + QUIERO

    HandCycle --> GAME_FINISHED: Dejada ("No Quiero") alcanza 40/30 tantos
    HAND_SHOWDOWN --> DEAL: Liquidación < 40/30 tantos (rota Mano + 1)
    HAND_SHOWDOWN --> GAME_FINISHED: Liquidación alcanza 40/30 tantos ("Fuera")
    ORDAGO_SHOWDOWN --> GAME_FINISHED: Adjudica el Juego completo al ganador del Órdago

    GAME_FINISHED --> DEAL: Siguiente Juego de la Vaca (marcador a 0)
    GAME_FINISHED --> MATCH_FINISHED: Pareja alcanza ceil(gamesPerVaca / 2) juegos (2 en mejor de 3, 3 en mejor de 5)
    MATCH_FINISHED --> [*]
```

---

## 2. Sub-Máquina Interna de Apuestas por Lance (`BettingSubMachine`)

```mermaid
stateDiagram-v2
    [*] --> NO_BET
    NO_BET --> NO_BET: PASO (avanza al siguiente elegible)
    NO_BET --> RESOLVED_IN_PASS: Todos los elegibles dijeron PASO
    NO_BET --> AWAITING_DEFENSE: ENVIDO(n >= 2)
    NO_BET --> AWAITING_ORDAGO_DEFENSE: ORDAGO

    AWAITING_DEFENSE --> AWAITING_DEFENSE: Primer defensor dice NO_QUIERO (consulta al compañero)
    AWAITING_DEFENSE --> RESOLVED_DEJADA: Ambos defensores dicen NO_QUIERO (+max(1, prevBet) inmediato)
    AWAITING_DEFENSE --> RESOLVED_QUIERO: Cualquier defensor dice QUIERO (acumula apuesta al conteo final)
    AWAITING_DEFENSE --> AWAITING_DEFENSE: REENVIDO(m >= 2) (invierte equipo defensor y suma apuesta previa)
    AWAITING_DEFENSE --> AWAITING_ORDAGO_DEFENSE: Defensor lanza ORDAGO

    AWAITING_ORDAGO_DEFENSE --> AWAITING_ORDAGO_DEFENSE: Primer defensor dice NO_QUIERO (consulta al compañero)
    AWAITING_ORDAGO_DEFENSE --> RESOLVED_DEJADA: Ambos defensores dicen NO_QUIERO (+max(1, prevBet) inmediato)
    AWAITING_ORDAGO_DEFENSE --> RESOLVED_ORDAGO_QUIERO: Cualquier defensor dice QUIERO (resolución inmediata de juego)
```
