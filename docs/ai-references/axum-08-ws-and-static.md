# Referencia IA: Servidor Local `axum` 0.8 + WebSockets + SPA Estática en Rust

> **Propósito:** Proveer el patrón exacto y libre de errores de compilación para `axum` 0.8 + `tokio` 1.x en `src-tauri`, sirviendo en un único puerto TCP tanto el bundle Web (para jugadores que entran vía QR) como el endpoint WebSocket (`/ws`).

---

## 1. Dependencias Exactas (`src-tauri/Cargo.toml`)

```toml
[dependencies]
tauri = { version = "2", features = [] }
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
tokio = { version = "1", features = ["rt-multi-thread", "macros", "net", "sync", "time"] }
axum = { version = "0.8", features = ["ws"] }
tower-http = { version = "0.6", features = ["fs", "cors"] }
futures-util = { version = "0.3", default-features = false, features = ["sink", "std"] }
mdns-sd = "0.13"
local-ip-address = "0.6"
uuid = { version = "1", features = ["v4"] }
```

---

## 2. Cambios Importantes en `axum` 0.8 (Evitar Alucinaciones de v0.6/v0.7)

1. **Sintaxis de parámetros de ruta:** En `axum` 0.8 los parámetros de ruta usan llaves `{id}` en lugar de `:id` (ej. `.route("/api/room/{pin}", get(...))`).
2. **Inicio del servidor:** Se usa `let listener = tokio::net::TcpListener::bind(addr).await?; axum::serve(listener, app).await?;` (NUNCA usar `axum::Server::bind` de `axum` 0.6).
3. **Mensajes WebSocket (`axum::extract::ws::Message`):** En `axum` 0.8, `Message::Text` envuelve `Utf8Bytes` (`Message::Text(text.into())` al enviar, y `text.to_string()` al recibir).

---

## 3. Patrón de Hub WebSocket Unicast + Servidor Estático

```rust
use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        State,
    },
    response::IntoResponse,
    routing::get,
    Router,
};
use futures_util::{SinkExt, StreamExt};
use std::{collections::HashMap, sync::Arc};
use tokio::sync::{mpsc, RwLock};

pub type PeerMap = Arc<RwLock<HashMap<String, mpsc::UnboundedSender<String>>>>;

#[derive(Clone)]
pub struct ServerSharedState {
    pub peers: PeerMap,
    pub inbound_tx: mpsc::UnboundedSender<(String, String)>,
}

pub async fn ws_handler(
    ws: WebSocketUpgrade,
    State(state): State<ServerSharedState>,
) -> impl IntoResponse {
    ws.on_upgrade(move |socket| handle_socket(socket, state))
}

async fn handle_socket(socket: WebSocket, state: ServerSharedState) {
    let peer_id = uuid::Uuid::new_v4().to_string();
    let (mut ws_sender, mut ws_receiver) = socket.split();
    let (tx, mut rx) = mpsc::unbounded_channel::<String>();

    state.peers.write().await.insert(peer_id.clone(), tx);

    let send_task = tokio::spawn(async move {
        while let Some(msg) = rx.recv().await {
            if ws_sender.send(Message::Text(msg.into())).await.is_err() {
                break;
            }
        }
    });

    while let Some(Ok(msg)) = ws_receiver.next().await {
        if let Message::Text(text) = msg {
            let _ = state.inbound_tx.send((peer_id.clone(), text.to_string()));
        }
    }

    state.peers.write().await.remove(&peer_id);
    send_task.abort();
}
```

---

## 4. Envío Unicast Anti-Trampas (`send_to_peer`)

El Host nunca hace broadcast del estado privado de las manos. Envía a cada `peer_id` exclusivamente el JSON producido por `projectPlayerView(state, seat)`:

```rust
pub async fn send_json_to_peer(peers: &PeerMap, peer_id: &str, payload: String) -> Result<(), String> {
    let map = peers.read().await;
    if let Some(tx) = map.get(peer_id) {
        tx.send(payload).map_err(|e| e.to_string())
    } else {
        Err(format!("Peer {peer_id} not connected"))
    }
}
```
