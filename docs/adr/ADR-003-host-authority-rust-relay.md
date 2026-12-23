# ADR-003: Host Autoridad en TypeScript + Relay Nativo Rust (`axum`) y Cero Fugas de Estado

- **Estado:** Aceptado
- **Fecha:** 2026-12-20

## Contexto
Una partida de **Musete** conecta 4 dispositivos en red local. Necesitamos evitar que los clientes hagan trampas inspeccionando el tráfico WebSocket (viendo las cartas de los rivales o las cartas venideras del mazo), pero también debemos evitar programar y mantener el complejo reglamento del Mus dos veces (una en TypeScript y otra en Rust).

## Decisión
1. **Fuente Única de Verdad (`packages/mus-engine`):** Toda la lógica del Mus reside una sola vez en TypeScript.
2. **El Host Tauri ejecuta `HostMatchController`:** En el dispositivo que crea la partida, el controlador TypeScript mantiene el `MatchState` completo en memoria, valida cada acción con `Zod`, aplica la transición en `mus-engine` y calcula para cada asiento $S \in \{0,1,2,3\}$ su vista exclusiva mediante `projectPlayerView(state, S)`.
3. **`src-tauri` (Rust) actúa como Servidor HTTP Estático + Hub WebSocket Unicast:** El backend Rust levanta `axum` para servir el bundle estático de la Web App en `/` y gestionar las conexiones WebSocket en `/ws`, exponiendo el comando `send_to_peer(peer_id, payload)` para entregar a cada cliente únicamente su JSON filtrado.

## Justificación
- **Seguridad Real Anti-Trampas:** Los teléfonos invitados nunca reciben por el cable las cartas de los demás jugadores ni el mazo; físicamente esos bytes jamás salen del dispositivo Host.
- **Mantenibilidad DRY:** Cero duplicidad de reglas entre Rust y TypeScript.
- **Acceso Universal vía QR:** Como `axum` sirve también el frontend estático por HTTP en el mismo puerto, cualquier amigo puede unirse desde Safari o Chrome escaneando el QR sin instalar la app nativa.
