use axum::{
    body::Body,
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        ConnectInfo, State,
    },
    http::{header, StatusCode, Uri},
    response::{IntoResponse, Response},
    routing::get,
    serve::ListenerExt,
    Json, Router,
};
use futures_util::{SinkExt, StreamExt};
use serde::Serialize;
use std::{
    net::SocketAddr,
    path::{Component, Path, PathBuf},
    sync::Arc,
};
use tokio::sync::{mpsc, oneshot};
use tower_http::cors::CorsLayer;

use crate::session_hub::{HostInboundEvent, SessionHub};

pub type EmbeddedAssetResolver = Arc<dyn Fn(&str) -> Option<(Vec<u8>, String)> + Send + Sync>;

#[derive(Clone)]
pub struct LanServerConfig {
    pub port: u16,
    pub room_name: String,
    pub pin: String,
    pub static_dir: PathBuf,
    pub embedded_assets: Option<EmbeddedAssetResolver>,
}

#[derive(Clone)]
struct AxumSharedState {
    room_name: String,
    pin: String,
    hub: SessionHub,
    inbound_tx: mpsc::UnboundedSender<HostInboundEvent>,
    static_dir: PathBuf,
    embedded_assets: Option<EmbeddedAssetResolver>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct HealthResponse {
    app: &'static str,
    room_name: String,
    pin: String,
    ws_path: &'static str,
}

pub struct RunningHttpWsServer {
    pub bound_port: u16,
    pub hub: SessionHub,
    shutdown_tx: Option<oneshot::Sender<()>>,
}

impl RunningHttpWsServer {
    pub fn stop(&mut self) {
        if let Some(tx) = self.shutdown_tx.take() {
            let _ = tx.send(());
        }
    }
}

impl Drop for RunningHttpWsServer {
    fn drop(&mut self) {
        self.stop();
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

    let hub = SessionHub::new();
    let shared = AxumSharedState {
        room_name: config.room_name,
        pin: config.pin,
        hub: hub.clone(),
        inbound_tx,
        static_dir: config.static_dir,
        embedded_assets: config.embedded_assets,
    };

    let app = Router::new()
        .route("/api/health", get(health_handler))
        .route("/ws", get(ws_upgrade_handler))
        .fallback(get(static_or_spa_handler))
        .layer(CorsLayer::permissive())
        .with_state(shared);

    let (shutdown_tx, shutdown_rx) = oneshot::channel::<()>();

    tokio::spawn(async move {
        let low_latency_listener = listener.tap_io(|tcp_stream| {
            let _ = tcp_stream.set_nodelay(true);
        });
        let server = axum::serve(
            low_latency_listener,
            app.into_make_service_with_connect_info::<SocketAddr>(),
        )
        .with_graceful_shutdown(async {
            let _ = shutdown_rx.await;
        });
        let _ = server.await;
    });

    Ok(RunningHttpWsServer {
        bound_port,
        hub,
        shutdown_tx: Some(shutdown_tx),
    })
}

async fn health_handler(State(state): State<AxumSharedState>) -> Json<HealthResponse> {
    Json(HealthResponse {
        app: "Musete",
        room_name: state.room_name,
        pin: state.pin,
        ws_path: "/ws",
    })
}

fn infer_mime_type(req_path: &str) -> &'static str {
    match req_path.rsplit('.').next().unwrap_or("") {
        "html" => "text/html; charset=utf-8",
        "js" | "mjs" => "application/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "svg" => "image/svg+xml",
        "woff2" => "font/woff2",
        "webmanifest" => "application/manifest+json; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "png" => "image/png",
        "ico" => "image/x-icon",
        _ => "application/octet-stream",
    }
}

fn has_file_extension(req_path: &str) -> bool {
    let last_segment = req_path.rsplit('/').next().unwrap_or(req_path);
    last_segment.contains('.')
}

fn safe_join_static_path(base: &Path, req_path: &str) -> Option<PathBuf> {
    let trimmed = req_path.trim_start_matches('/');
    let rel = Path::new(trimmed);
    let mut joined = base.to_path_buf();
    for comp in rel.components() {
        match comp {
            Component::Normal(part) => joined.push(part),
            _ => return None,
        }
    }
    Some(joined)
}

fn lookup_asset_bytes(state: &AxumSharedState, req_path: &str) -> Option<(Vec<u8>, String)> {
    if state.static_dir.join("index.html").is_file() {
        let disk_path = safe_join_static_path(&state.static_dir, req_path)?;
        let bytes = std::fs::read(&disk_path).ok()?;
        return Some((bytes, infer_mime_type(req_path).to_string()));
    }

    let resolver = state.embedded_assets.as_ref()?;
    if let Some(found) = resolver(req_path) {
        return Some(found);
    }
    let trimmed = req_path.trim_start_matches('/');
    if !trimmed.is_empty() {
        return resolver(trimmed);
    }
    None
}

fn build_asset_response(bytes: Vec<u8>, mime: &str, no_cache: bool) -> Response {
    let cache_ctrl = if no_cache {
        "no-cache, no-store, must-revalidate"
    } else {
        "public, max-age=3600"
    };

    Response::builder()
        .status(StatusCode::OK)
        .header(header::CONTENT_TYPE, mime)
        .header(header::CACHE_CONTROL, cache_ctrl)
        .body(Body::from(bytes))
        .unwrap_or_else(|_| StatusCode::INTERNAL_SERVER_ERROR.into_response())
}

async fn static_or_spa_handler(uri: Uri, State(state): State<AxumSharedState>) -> Response {
    let raw_path = uri.path();
    let target_path = if raw_path == "/" || raw_path.is_empty() {
        "/index.html"
    } else {
        raw_path
    };

    let must_revalidate = target_path.ends_with(".html") || target_path == "/sw.js";
    if let Some((bytes, mime)) = lookup_asset_bytes(&state, target_path) {
        return build_asset_response(bytes, &mime, must_revalidate);
    }

    // Never return index.html for missing JS/CSS/SVG/asset files (avoids MIME-type corruption).
    if has_file_extension(target_path) {
        return (StatusCode::NOT_FOUND, "Static asset not found").into_response();
    }

    if let Some((bytes, mime)) = lookup_asset_bytes(&state, "/index.html") {
        return build_asset_response(bytes, &mime, true);
    }

    (StatusCode::NOT_FOUND, "SPA index.html not found").into_response()
}

async fn ws_upgrade_handler(
    ws: WebSocketUpgrade,
    ConnectInfo(remote_addr): ConnectInfo<SocketAddr>,
    State(state): State<AxumSharedState>,
) -> impl IntoResponse {
    ws.on_upgrade(move |socket| handle_peer_socket(socket, remote_addr, state))
}

async fn handle_peer_socket(
    socket: WebSocket,
    remote_addr: SocketAddr,
    state: AxumSharedState,
) {
    let peer_id = uuid::Uuid::new_v4().to_string();
    let (mut ws_sink, mut ws_stream) = socket.split();
    let (outbound_tx, mut outbound_rx) = mpsc::unbounded_channel::<String>();

    state.hub.register_peer(peer_id.clone(), outbound_tx).await;
    let _ = state.inbound_tx.send(HostInboundEvent::PeerConnected {
        peer_id: peer_id.clone(),
        remote_addr: remote_addr.to_string(),
    });

    let writer_task = tokio::spawn(async move {
        let mut ping_interval = tokio::time::interval(std::time::Duration::from_secs(8));
        ping_interval.tick().await;
        loop {
            tokio::select! {
                maybe_payload = outbound_rx.recv() => {
                    let Some(payload) = maybe_payload else { break; };
                    if ws_sink.send(Message::Text(payload.into())).await.is_err() {
                        break;
                    }
                }
                _ = ping_interval.tick() => {
                    if ws_sink.send(Message::Ping(Vec::new().into())).await.is_err() {
                        break;
                    }
                }
            }
        }
    });

    while let Some(Ok(message)) = ws_stream.next().await {
        match message {
            Message::Text(text) => {
                let _ = state.inbound_tx.send(HostInboundEvent::PeerMessage {
                    peer_id: peer_id.clone(),
                    raw_json: text.to_string(),
                });
            }
            Message::Close(_) => break,
            _ => {}
        }
    }

    state.hub.unregister_peer(&peer_id).await;
    writer_task.abort();
    let _ = state
        .inbound_tx
        .send(HostInboundEvent::PeerDisconnected { peer_id });
}
