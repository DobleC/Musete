# Arquitectura del Sistema — Proyecto **Musete**

Este documento describe la arquitectura de módulos, el patrón `PlatformAdapter`, el flujo de red local Host-Cliente y el mecanismo de filtrado de estado oculto.

---

## 1. Grafo de Dependencias del Monorepo

```mermaid
flowchart TD
    subgraph Workspaces["Monorepo pnpm (Musete)"]
        Engine["@musete/mus-engine<br/>(Reglas puras TS, FSM, Evaluadores, 5 CPUs)<br/>0 dependencias externas"]
        Protocol["@musete/shared-protocol<br/>(Esquemas Zod, NetworkTransport, projectPlayerView)"]
        ClientUI["@musete/client-ui<br/>(React 19, Zustand, motion, TailwindCSS v4)"]
        TauriRust["src-tauri (Rust)<br/>(Axum HTTP+WS, mdns-sd, Interfaces LAN)"]
    end

    Protocol --> Engine
    ClientUI --> Protocol
    ClientUI --> Engine
    TauriRust -. "Empaqueta dist/ + IPC Bridge" .-> ClientUI
```

---

## 2. Patrón `PlatformAdapter` (Compatibilidad Dual PWA Web y Tauri v2)

Para que `@musete/client-ui` funcione tanto como **PWA Web independiente** (o servida por HTTP a móviles invitados que escanean el QR) como dentro del contenedor nativo **Tauri v2**, toda llamada a capacidades del dispositivo atraviesa la interfaz `PlatformAdapter`:

```mermaid
classDiagram
    class PlatformAdapter {
        <<interface>>
        +kind: "tauri" | "web"
        +canHostLanServer(): boolean
        +startLanHost(config, onInbound): Promise~HostServerInfo~
        +stopLanHost(): Promise~void~
        +sendToPeer(peerId, jsonPayload): Promise~void~
        +scanLanRooms(onDiscovered): Promise~StopScanFn~
        +requestWakeLock(): Promise~void~
    }

    class TauriPlatformAdapter {
        +kind = "tauri"
        +canHostLanServer() = true
        +Usa @tauri-apps/api/core invoke + Channel
        +Controla Axum + mdns-sd en Rust
    }

    class WebPlatformAdapter {
        +kind = "web"
        +canHostLanServer() = false
        +Conecta por WebSocket estándar ws://host:port/ws
        +Soporta Modo Solitario vía LocalLoopbackTransport
    }

    PlatformAdapter <|.. TauriPlatformAdapter
    PlatformAdapter <|.. WebPlatformAdapter
```

---

## 3. Barrera de Seguridad Anti-Trampas (`projectPlayerView`)

Ningún cliente recibe jamás información privada de otros asientos ni del mazo:

```mermaid
flowchart LR
    FullState["MatchState (Host Autoridad)<br/>- drawPile (24 cartas)<br/>- previousDiscards<br/>- hands[0..3] (16 cartas privadas)"]
    Projector["projectPlayerView(state, viewerSeat)"]
    View0["PublicPlayerView (Asiento S)<br/>- myHand: Card[4] (visible)<br/>- otherSeats: { cardCount: 4 } (oculto)<br/>- drawPileCount: number<br/>- showdownHands: null | Record (solo en HAND_SHOWDOWN)"]

    FullState --> Projector --> View0
```
