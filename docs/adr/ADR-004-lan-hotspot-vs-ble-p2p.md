# ADR-004: Conectividad Local LAN / Hotspot Offline en MVP y Abstracción `NetworkTransport`

- **Estado:** Aceptado
- **Fecha:** 2026-12-20

## Contexto
Los 4 jugadores de Mus suelen reunirse presencialmente (en un bar, casa, campo o cafetería) donde puede no haber Wi-Fi disponible o no haber cobertura de Internet. Se requiere evaluar la conexión LAN/Hotspot frente a protocolos P2P nativos (BLE, Apple MultipeerConnectivity, Android Wi-Fi Direct).

## Decisión
1. **Transporte Principal del MVP:** **LAN Wi-Fi / Hotspot Móvil Local sin Internet** (HTTP + WebSocket sobre TCP en `axum` + autodescubrimiento `mdns-sd` `_musete._tcp.local.` + Código QR con IP:Puerto y PIN de 4 dígitos).
2. **Interfaz Abstracta `NetworkTransport`:** Toda comunicación cliente/host se realiza contra la interfaz `NetworkTransport` definida en `packages/shared-protocol`.
3. **Transporte P2P Nativo Puro (BLE):** Aislado como extensión futura (Fase 6 Post-MVP) bajo la misma interfaz `NetworkTransport`.

## Justificación
- **Incompatibilidad iOS ↔ Android en Wi-Fi Direct / Multipeer:** `MultipeerConnectivity` es exclusivo de Apple y `WifiP2pManager` de Android no conecta con iOS.
- **Hotspot Móvil = LAN Universal Instantánea:** Activar "Compartir Internet / Punto de acceso Wi-Fi" en cualquiera de los 4 teléfonos (incluso **sin datos móviles ni tarjeta SIM**) crea un router Wi-Fi local estándar compatible al 100% con iOS, Android, Windows, macOS, Linux y navegadores web vía QR.
- **Enumeración Inteligente de Interfaces en Rust:** El módulo `network_interfaces.rs` inspecciona todas las interfaces IPv4 activas (`wlan*`, `ap*`, `bridge100`, `en0`) descartando interfaces celulares (`rmnet*`, `pdp_ip*`) para mostrar siempre en el QR la IP local correcta del Hotspot o Wi-Fi.
