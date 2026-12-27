use axum::{
    extract::{
        ws::{rejection::WebSocketUpgradeRejection, Message, WebSocket, WebSocketUpgrade},
        ConnectInfo, State,
    },
    http::{header, HeaderMap, StatusCode, Uri},
    response::{IntoResponse, Response},
    routing::get,
    serve::ListenerExt,
    Json, Router,
};
use futures_util::{SinkExt, StreamExt};
use serde::Serialize;
use std::{
    net::SocketAddr,
    path::PathBuf,
    sync::{Arc, RwLock},
    time::Duration,
};
use tokio::{
    sync::{mpsc, watch},
    task::JoinHandle,
    time::timeout,
};

use crate::{
    session_hub::{
        HostInboundEvent, SessionHub, MAX_CONCURRENT_WS_PEERS, PEER_OUTBOUND_QUEUE_CAPACITY,
    },
    state::{LiveRoomPublicMeta, SharedRoomPublicMeta},
    static_asset_cache::{build_cached_asset_response, has_file_extension, StaticAssetCache},
};

pub use crate::static_asset_cache::EmbeddedAssetResolver;

const MAX_WS_FRAME_BYTES: usize = 16 * 1024;
const WS_PING_INTERVAL: Duration = Duration::from_secs(4);
const WS_WRITE_TIMEOUT: Duration = Duration::from_secs(4);
const WS_READ_IDLE_TIMEOUT: Duration = Duration::from_secs(12);

#[derive(Clone)]
pub struct LanServerConfig {
    pub port: u16,
    pub room_name: String,
    pub pin: String,
    pub static_dir: PathBuf,
    pub embedded_assets: Option<EmbeddedAssetResolver>,
    pub live_meta: Option<SharedRoomPublicMeta>,
}

#[derive(Clone)]
struct AxumSharedState {
    bound_port: u16,
    live_meta: SharedRoomPublicMeta,
    hub: SessionHub,
    inbound_tx: mpsc::UnboundedSender<HostInboundEvent>,
    static_dir: PathBuf,
    embedded_assets: Option<EmbeddedAssetResolver>,
    asset_cache: StaticAssetCache,
    shutdown_rx: watch::Receiver<bool>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct HealthResponse {
    app: &'static str,
    room_name: String,
    port: u16,
    occupied_seats: u8,
    deck_mode: String,
    target_score: u16,
    ws_path: &'static str,
}

pub struct RunningHttpWsServer {
    pub bound_port: u16,
    pub hub: SessionHub,
    shutdown_tx: Option<watch::Sender<bool>>,
    server_task: Option<JoinHandle<()>>,
}

impl RunningHttpWsServer {
    pub fn stop(&mut self) {
        if let Some(tx) = self.shutdown_tx.take() {
            let _ = tx.send(true);
        }
    }

    pub async fn shutdown(&mut self) {
        self.stop();
        self.hub.close_all_peers().await;
        if let Some(handle) = self.server_task.take() {
            let _ = timeout(Duration::from_secs(2), handle).await;
        }
    }
}

impl Drop for RunningHttpWsServer {
    fn drop(&mut self) {
        self.stop();
        if let Some(handle) = self.server_task.take() {
            handle.abort();
        }
    }
}

pub async fn start_http_ws_server(
    config: LanServerConfig,
    inbound_tx: mpsc::UnboundedSender<HostInboundEvent>,
) -> Result<RunningHttpWsServer, String> {
    let bind_addr = SocketAddr::from(([0, 0, 0, 0], config.port));
    let listener = tokio::net::TcpListener::bind(bind_addr)
        .await
        .map_err(|e| format!("Failed to bind LAN server on {bind_addr}: {e}"))?;
    let bound_port = listener
        .local_addr()
        .map_err(|e| format!("Failed to read bound local_addr: {e}"))?
        .port();

    let live_meta = config.live_meta.unwrap_or_else(|| {
        Arc::new(RwLock::new(LiveRoomPublicMeta {
            room_name: config.room_name,
            occupied_seats: 1,
            deck_mode: "8_REYES".to_string(),
            target_score: 40,
        }))
    });

    let hub = SessionHub::new();
    let (shutdown_tx, shutdown_rx) = watch::channel(false);
    let shared = AxumSharedState {
        bound_port,
        live_meta,
        hub: hub.clone(),
        inbound_tx,
        static_dir: config.static_dir,
        embedded_assets: config.embedded_assets,
        asset_cache: StaticAssetCache::new(),
        shutdown_rx: shutdown_rx.clone(),
    };

    let app = Router::new()
        .route("/api/health", get(health_handler))
        .route("/ws", get(ws_upgrade_handler))
        .fallback(get(static_or_spa_handler))
        .with_state(shared);

    let mut server_shutdown_rx = shutdown_rx;
    let server_task = tokio::spawn(async move {
        let low_latency = listener.tap_io(|s| { let _ = s.set_nodelay(true); });
        let svc = app.into_make_service_with_connect_info::<SocketAddr>();
        let _ = axum::serve(low_latency, svc)
            .with_graceful_shutdown(async move { let _ = server_shutdown_rx.changed().await; })
            .await;
    });

    Ok(RunningHttpWsServer { bound_port, hub, shutdown_tx: Some(shutdown_tx), server_task: Some(server_task) })
}

async fn health_handler(State(state): State<AxumSharedState>) -> Json<HealthResponse> {
    let meta = state.live_meta.read().expect("live_meta poisoned").clone();
    Json(HealthResponse {
        app: "Musete",
        room_name: meta.room_name,
        port: state.bound_port,
        occupied_seats: meta.occupied_seats,
        deck_mode: meta.deck_mode,
        target_score: meta.target_score,
        ws_path: "/ws",
    })
}

async fn static_or_spa_handler(uri: Uri, headers: HeaderMap, State(state): State<AxumSharedState>) -> Response {
    let raw_path = uri.path();
    let target_path = if raw_path == "/" || raw_path.is_empty() { "/index.html" } else { raw_path };
    let must_revalidate = target_path.ends_with(".html") || target_path == "/sw.js";

    if let Some(asset) = state.asset_cache.resolve(&state.static_dir, &state.embedded_assets, target_path).await {
        return build_cached_asset_response(asset, &headers, target_path, must_revalidate);
    }
    if has_file_extension(target_path) {
        return (StatusCode::NOT_FOUND, "Static asset not found").into_response();
    }
    if let Some(idx) = state.asset_cache.resolve(&state.static_dir, &state.embedded_assets, "/index.html").await {
        return build_cached_asset_response(idx, &headers, "/index.html", true);
    }
    (StatusCode::NOT_FOUND, "SPA index.html not found").into_response()
}

fn is_allowed_ws_origin(headers: &HeaderMap) -> bool {
    let Some(origin_val) = headers.get(header::ORIGIN) else { return true };
    let Ok(origin) = origin_val.to_str() else { return false };
    let lower = origin.trim().to_ascii_lowercase();
    matches!(lower.as_str(), "null" | "tauri://localhost" | "http://tauri.localhost" | "https://tauri.localhost")
        || lower.starts_with("http://")
}

async fn ws_upgrade_handler(
    headers: HeaderMap,
    ConnectInfo(remote_addr): ConnectInfo<SocketAddr>,
    State(state): State<AxumSharedState>,
    ws: Result<WebSocketUpgrade, WebSocketUpgradeRejection>,
) -> Response {
    if !is_allowed_ws_origin(&headers) {
        return (StatusCode::FORBIDDEN, "Disallowed WebSocket Origin").into_response();
    }
    let ws = match ws {
        Ok(upgrade) => upgrade,
        Err(rejection) => return rejection.into_response(),
    };
    if state.hub.connected_count().await >= MAX_CONCURRENT_WS_PEERS {
        return (StatusCode::SERVICE_UNAVAILABLE, "Room connection limit reached").into_response();
    }
    ws.max_message_size(MAX_WS_FRAME_BYTES)
        .max_frame_size(MAX_WS_FRAME_BYTES)
        .on_upgrade(move |socket| handle_peer_socket(socket, remote_addr, state))
}

async fn handle_peer_socket(socket: WebSocket, remote_addr: SocketAddr, state: AxumSharedState) {
    let peer_id = uuid::Uuid::new_v4().to_string();
    let (outbound_tx, mut outbound_rx) = mpsc::channel::<Arc<str>>(PEER_OUTBOUND_QUEUE_CAPACITY);
    if !state.hub.try_register_peer(peer_id.clone(), outbound_tx).await {
        return;
    }

    let (mut ws_sink, mut ws_stream) = socket.split();
    let (peer_closed_tx, mut peer_closed_rx) = watch::channel(false);
    let mut writer_shutdown = state.shutdown_rx.clone();
    let _ = state.inbound_tx.send(HostInboundEvent::PeerConnected { peer_id: peer_id.clone(), remote_addr: remote_addr.to_string() });

    let writer_task = tokio::spawn(async move {
        let mut ping_interval = tokio::time::interval(WS_PING_INTERVAL);
        ping_interval.tick().await;
        loop {
            tokio::select! {
                _ = writer_shutdown.changed() => {
                    let _ = timeout(Duration::from_millis(400), ws_sink.send(Message::Close(None))).await;
                    break;
                }
                maybe_payload = outbound_rx.recv() => {
                    let Some(payload) = maybe_payload else {
                        let _ = timeout(Duration::from_millis(400), ws_sink.send(Message::Close(None))).await;
                        break;
                    };
                    if timeout(WS_WRITE_TIMEOUT, ws_sink.send(Message::Text(payload.as_ref().into()))).await.map_or(true, |r| r.is_err()) {
                        break;
                    }
                }
                _ = ping_interval.tick() => {
                    if timeout(WS_WRITE_TIMEOUT, ws_sink.send(Message::Ping(Vec::new().into()))).await.map_or(true, |r| r.is_err()) {
                        break;
                    }
                }
            }
        }
        let _ = peer_closed_tx.send(true);
    });

    let mut reader_shutdown = state.shutdown_rx.clone();
    while !*reader_shutdown.borrow() && !*peer_closed_rx.borrow() {
        tokio::select! {
            _ = reader_shutdown.changed() => break,
            _ = peer_closed_rx.changed() => break,
            next_frame = timeout(WS_READ_IDLE_TIMEOUT, ws_stream.next()) => {
                let Ok(Some(Ok(message))) = next_frame else { break; };
                match message {
                    Message::Text(text) => {
                        let _ = state.inbound_tx.send(HostInboundEvent::PeerMessage { peer_id: peer_id.clone(), raw_json: text.to_string() });
                    }
                    Message::Close(_) => break,
                    _ => {}
                }
            }
        }
    }

    state.hub.unregister_peer(&peer_id).await;
    writer_task.abort();
    let _ = state.inbound_tx.send(HostInboundEvent::PeerDisconnected { peer_id });
}
