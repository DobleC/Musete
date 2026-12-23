# ADR-002: Máquina de Estados Pura en TypeScript frente a XState v5 en `mus-engine`

- **Estado:** Aceptado
- **Fecha:** 2026-12-20

## Contexto
El motor de reglas del Mus (`packages/mus-engine`) debe modelar un juego con fases jerárquicas (Reparto, Hablar Mus, Descarte, Grande, Chica, Pares, Juego o Punto, Liquidación y Órdago inmediato) con 100% de determinismo y cobertura de pruebas unitarias.

## Decisión
Implementar el motor mediante **Uniones Discriminadas de TypeScript + Funciones Reducer Puras sin dependencias externas** (`(state: MatchState, action: GameAction) => TransitionResult`), descartando XState v5.

## Justificación
1. **Fricción de Tipado en XState v5:** XState v5 rediseñó su API (`setup({...}).createMachine({...})`) respecto a XState v4. Los agentes de IA generan con frecuencia firmas incompatibles entre v4 y v5 o pierden la inferencia estricta del `context`.
2. **Serialización Instantánea y Persistencia:** Un estado plano inmutable en TypeScript se serializa directamente con `JSON.stringify` para guardar instantáneas de recuperación (`MatchSnapshot`) y proyectar vistas filtradas (`PublicPlayerView`) sin actores ni referencias circulares.
3. **Verificación Exhaustiva en Compilación:** El uso de `switch (state.phase)` combinado con la guarda `default: { const _exhaustive: never = state; }` obliga al compilador de TypeScript a detectar cualquier transición no contemplada.

## Consecuencias
- `packages/mus-engine/package.json` tendrá **cero (`0`) dependencias de producción**.
- Cada fase de la mano residirá en su propio archivo modular (`< 200` líneas) dentro de `packages/mus-engine/src/phases/`.
