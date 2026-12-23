# Referencia IA: Tauri v2 Core, Comandos, Eventos y Channels

> **Fuente base:** `https://v2.tauri.app/llms.txt` (Tauri v2 Stable).
> **Regla Crítica:** Está PROHIBIDO usar APIs de Tauri v1 (`@tauri-apps/api/tauri`, `tauri.conf.json > build > distDir/devPath` o `allowlist`).

---

## 1. Diferencias Clave Tauri v1 vs. Tauri v2

| Concepto | Tauri v1 (OBSOLETO - NO USAR) | Tauri v2 (OBLIGATORIO EN MUSETE) |
| :--- | :--- | :--- |
| Import JS `invoke` | `import { invoke } from '@tauri-apps/api/tauri'` | `import { invoke, Channel } from '@tauri-apps/api/core'` |
| Import JS Eventos | `import { listen } from '@tauri-apps/api/event'` | `import { listen, emit } from '@tauri-apps/api/event'` |
| Configuración Web | `build.devPath` / `build.distDir` | `build.devUrl` / `build.frontendDist` |
| Permisos | `tauri.allowlist` en `tauri.conf.json` | Archivos JSON en `src-tauri/capabilities/*.json` |
| Punto entrada móvil | No existía | `#[cfg_attr(mobile, tauri::mobile_entry_point)] pub fn run()` en `lib.rs` |
| Detección en navegador | `window.__TAURI__` | `'__TAURI_INTERNALS__' in window` |

---

## 2. Estructura de `src-tauri/src/main.rs` y `src-tauri/src/lib.rs`

En Tauri v2, toda la configuración del `Builder` vive en `src-tauri/src/lib.rs` para que tanto Desktop (`main.rs`) como Android/iOS (librería compartida `cdylib`/`staticlib`) ejecuten el mismo código.

### `src-tauri/src/main.rs`
```rust
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    musete_lib::run();
}
```

### `src-tauri/src/lib.rs`
```rust
mod commands;
mod http_ws_server;
mod mdns_service;
mod network_interfaces;
mod session_hub;
mod state;

use state::AppNetworkState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(AppNetworkState::default())
        .invoke_handler(tauri::generate_handler![
            commands::start_lan_host,
            commands::stop_lan_host,
            commands::send_to_peer,
            commands::broadcast_to_peers,
            commands::start_mdns_scan,
            commands::stop_mdns_scan,
            commands::get_lan_interfaces,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Musete Tauri application");
}
```

---

## 3. Comandos Asíncronos y Streaming de Alto Rendimiento con `Channel`

Para enviar mensajes entrantes de los clientes WebSocket desde Rust hacia el `HostMatchController` en TypeScript sin sobrecarga de serialización global de eventos, usamos `tauri::ipc::Channel`:

### En Rust (`src-tauri/src/commands.rs`)
```rust
use serde::Serialize;
use tauri::{ipc::Channel, State};
use crate::state::AppNetworkState;

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase", tag = "kind")]
pub enum HostInboundEvent {
    PeerConnected { peer_id: String, remote_addr: String },
    PeerMessage { peer_id: String, raw_json: String },
    PeerDisconnected { peer_id: String },
}

#[tauri::command]
pub async fn start_lan_host(
    state: State<'_, AppNetworkState>,
    port: u16,
    room_name: String,
    pin: String,
    on_event: Channel<HostInboundEvent>,
) -> Result<HostServerInfo, String> {
    state.start_server(port, room_name, pin, on_event).await
}
```

### En TypeScript (`apps/client-ui/src/adapters/tauri-platform-adapter.ts`)
```typescript
import { invoke, Channel } from "@tauri-apps/api/core";

export async function startNativeLanHost(
  config: { port: number; roomName: string; pin: string },
  onInbound: (ev: HostInboundEvent) => void
): Promise<HostServerInfo> {
  const channel = new Channel<HostInboundEvent>();
  channel.onmessage = onInbound;

  return await invoke<HostServerInfo>("start_lan_host", {
    port: config.port,
    roomName: config.roomName,
    pin: config.pin,
    onEvent: channel,
  });
}
```

---

## 4. Esquema Exacto de `src-tauri/tauri.conf.json` (Tauri v2)

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "Musete",
  "version": "0.1.0",
  "identifier": "com.musete.app",
  "build": {
    "beforeDevCommand": "pnpm --filter @musete/client-ui dev",
    "devUrl": "http://localhost:5173",
    "beforeBuildCommand": "pnpm --filter @musete/client-ui build",
    "frontendDist": "../apps/client-ui/dist"
  },
  "app": {
    "withGlobalTauri": false,
    "windows": [
      {
        "label": "main",
        "title": "Musete",
        "width": 1200,
        "height": 800,
        "minWidth": 360,
        "minHeight": 640,
        "resizable": true
      }
    ],
    "security": {
      "csp": null
    }
  }
}
```
