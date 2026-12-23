# ADR-001: Elección de React 19 + TypeScript Estricto + `motion` frente a Svelte 5

- **Estado:** Aceptado
- **Fecha:** 2026-12-20

## Contexto
El proyecto **Musete** se desarrolla mediante orquestación agéntica (*Agentic Coding*) y requiere una interfaz gráfica rica en animaciones de naipes (reparto, abanico, descarte, envites y conteo de amarracos) que compile tanto a PWA Web como a Tauri v2 (Desktop y Mobile).

## Decisión
Adoptamos **React 19 + TypeScript 5.x (`strict`) + Vite + TailwindCSS v4 + `motion` (`motion/react`) + `Zustand` v5**.

## Justificación
1. **Confiabilidad Agéntica:** Svelte 5 introdujo un cambio de paradigma con *Runes* (`$state`, `$derived`, `$effect`, `$props`) que invalida la sintaxis clásica de Svelte 3/4. Los modelos de lenguaje actuales mezclan frecuentemente ambas sintaxis produciendo errores sutiles de reactividad. React con TSX posee el mayor volumen de código tipado de entrenamiento y cero ambigüedad sintáctica.
2. **Animaciones Layout Declarativas:** `motion/react` permite animar naipes que viajan entre el mazo central, la mano del jugador y los descartes usando `layoutId` y físicas de muelles (*springs*) en componentes de menos de 120 líneas.
3. **Inyección de Eventos de Red fuera de Ciclo:** `Zustand` v5 permite que el transporte WebSocket o Tauri IPC actualice el estado del cliente (`useTableStore.getState().applyServerEvent(...)`) directamente sin *stale closures* de `useEffect`.

## Consecuencias
- Ningún agente introducirá componentes de Svelte, Vue ni gestores de estado alternativos como Redux.
