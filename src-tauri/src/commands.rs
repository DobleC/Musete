use serde::Deserialize;
use std::collections::HashSet;
use std::path::PathBuf;
use std::sync::{Arc, RwLock};
use tauri::{ipc::Channel, AppHandle, Manager, State};
use tokio::sync::mpsc;

use crate::{
    http_ws_server::{start_http_ws_server, EmbeddedAssetResolver, LanServerConfig},
    lan_discovery_probe::{spawn_continuous_lan_http_probe, DEFAULT_LAN_HOST_PORT},
    mdns_service::{start_mdns_browser, DiscoveredLanRoom, MdnsAdvertiser, MdnsRoomMetadata},
    network_interfaces::{detect_lan_ipv4_candidates, LanInterfaceCandidate},
    session_hub::HostInboundEvent,
    state::{
        resolve_static_dist_dir, ActiveHostInstance, ActiveScannerInstance, AppNetworkState,
        HostServerInfo, LiveRoomPublicMeta, LAN_HOST_ACTIVE_MARKER,
    },
};

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StartHostParams {
    pub port: Option<u16>,
    pub room_name: String,
    pub pin: String,
    pub deck_mode: Option<String>,
    pub target_score: Option<u16>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateHostMetaParams {
    pub room_name: Option<String>,
    pub occupied_seats: u8,
    pub deck_mode: String,
    pub target_score: u16,
}

pub fn collect_host_marker_dirs(app: &AppHandle) -> Vec<PathBuf> {
    let mut dirs = Vec::new();
    let candidates = [
        app.path().app_cache_dir().ok(),
        app.path().cache_dir().ok(),
        app.path().app_data_dir().ok(),
        app.path().data_dir().ok(),
    ];
    for dir in candidates.into_iter().flatten() {
        if !dirs.contains(&dir) {
            dirs.push(dir);
        }
    }
    #[cfg(target_os = "android")]
    {
        for raw in [
            "/data/user/0/com.musete.app/cache",
            "/data/data/com.musete.app/cache",
        ] {
            let p = PathBuf::from(raw);
            if p.is_dir() && !dirs.contains(&p) {
                dirs.push(p);
            }
        }
    }
    dirs
}

fn is_disguised_html_fallback(req_path: &str, bytes: &[u8]) -> bool {
    if req_path.ends_with(".html") {
        return false;
    }
    let trimmed = bytes.trim_ascii_start();
    trimmed.len() >= 14
        && (trimmed[..14].eq_ignore_ascii_case(b"<!doctype html")
            || trimmed.starts_with(b"<html")
            || trimmed.starts_with(b"<HTML"))
}

#[tauri::command]
pub async fn get_lan_interfaces() -> Result<Vec<LanInterfaceCandidate>, String> {
    tokio::task::spawn_blocking(detect_lan_ipv4_candidates)
        .await
        .map_err(|e| format!("Failed to inspect LAN interfaces: {e}"))
}

#[tauri::command]
pub async fn start_lan_host(
    app: AppHandle,
    net_state: State<'_, AppNetworkState>,
    params: StartHostParams,
    on_event: Channel<HostInboundEvent>,
) -> Result<HostServerInfo, String> {
    net_state.stop_host().await;

    let resource_dir = app.path().resource_dir().ok();
    let static_dir = resolve_static_dist_dir(resource_dir);

    let known_embedded_keys: Arc<HashSet<String>> = Arc::new(
        app.asset_resolver()
            .iter()
            .map(|(k, _)| k.into_owned())
            .collect(),
    );
    let resolver_app = app.clone();
    let embedded_assets: EmbeddedAssetResolver = Arc::new(move |req_path: &str| {
        let normalized = if req_path.starts_with('/') {
            req_path.to_string()
        } else {
            format!("/{req_path}")
        };
        if !known_embedded_keys.is_empty() && !known_embedded_keys.contains(&normalized) {
            return None;
        }
        let asset = resolver_app.asset_resolver().get(normalized.clone())?;
        if is_disguised_html_fallback(&normalized, &asset.bytes) {
            return None;
        }
        Some((asset.bytes, asset.mime_type))
    });

    let (inbound_tx, mut inbound_rx) = mpsc::unbounded_channel::<HostInboundEvent>();
    tokio::spawn(async move {
        while let Some(ev) = inbound_rx.recv().await {
            let _ = on_event.send(ev);
        }
    });

    let deck_mode = params.deck_mode.unwrap_or_else(|| "8_REYES".to_string());
    let target_score = params.target_score.unwrap_or(40);
    let live_meta = Arc::new(RwLock::new(LiveRoomPublicMeta {
        room_name: params.room_name.clone(),
        occupied_seats: 1,
        deck_mode: deck_mode.clone(),
        target_score,
    }));

    let requested_port = params.port.unwrap_or(DEFAULT_LAN_HOST_PORT);
    let server = start_http_ws_server(
        LanServerConfig {
            port: requested_port,
            room_name: params.room_name.clone(),
            pin: params.pin.clone(),
            static_dir,
            embedded_assets: Some(embedded_assets),
            live_meta: Some(Arc::clone(&live_meta)),
        },
        inbound_tx,
    )
    .await?;

    let bound_port = server.bound_port;
    let interfaces = tokio::task::spawn_blocking(detect_lan_ipv4_candidates)
        .await
        .unwrap_or_default();
    let ip_strings: Vec<String> = interfaces.iter().map(|i| i.ip.clone()).collect();

    let all_urls: Vec<String> = if ip_strings.is_empty() {
        vec![format!("http://127.0.0.1:{bound_port}/?pin={}", params.pin)]
    } else {
        ip_strings
            .iter()
            .map(|ip| format!("http://{ip}:{bound_port}/?pin={}", params.pin))
            .collect()
    };

    let primary_url = all_urls
        .first()
        .cloned()
        .unwrap_or_else(|| format!("http://127.0.0.1:{bound_port}/?pin={}", params.pin));

    let mdns_meta = MdnsRoomMetadata {
        room_name: params.room_name.clone(),
        pin: params.pin.clone(),
        occupied_seats: 1,
        deck_mode,
        target_score,
    };

    let mdns = MdnsAdvertiser::register(bound_port, &ip_strings, &mdns_meta).ok();

    let info = HostServerInfo {
        port: bound_port,
        pin: params.pin,
        room_name: params.room_name,
        interfaces,
        primary_url,
        all_urls,
    };

    let mut marker_paths = Vec::new();
    for dir in collect_host_marker_dirs(&app) {
        let _ = std::fs::create_dir_all(&dir);
        let marker = dir.join(LAN_HOST_ACTIVE_MARKER);
        if std::fs::write(&marker, b"1").is_ok() {
            marker_paths.push(marker);
        }
    }

    let mut guard = net_state.active_host.lock().await;
    *guard = Some(ActiveHostInstance {
        info: info.clone(),
        live_meta,
        server,
        mdns,
        marker_paths,
    });

    Ok(info)
}

#[tauri::command]
pub async fn update_lan_host_metadata(
    net_state: State<'_, AppNetworkState>,
    params: UpdateHostMetaParams,
) -> Result<(), String> {
    net_state
        .update_host_metadata(
            params.room_name,
            params.occupied_seats,
            params.deck_mode,
            params.target_score,
        )
        .await;
    Ok(())
}

#[tauri::command]
pub async fn stop_lan_host(net_state: State<'_, AppNetworkState>) -> Result<(), String> {
    net_state.stop_host().await;
    Ok(())
}

#[tauri::command]
pub async fn send_to_peer(
    net_state: State<'_, AppNetworkState>,
    peer_id: String,
    payload: String,
) -> Result<(), String> {
    let hub = net_state.get_hub().await?;
    hub.send_to_peer(&peer_id, payload).await
}

#[tauri::command]
pub async fn disconnect_peer(
    net_state: State<'_, AppNetworkState>,
    peer_id: String,
) -> Result<bool, String> {
    let hub = net_state.get_hub().await?;
    Ok(hub.disconnect_peer(&peer_id).await)
}

#[tauri::command]
pub async fn broadcast_to_peers(
    net_state: State<'_, AppNetworkState>,
    payload: String,
) -> Result<usize, String> {
    let hub = net_state.get_hub().await?;
    Ok(hub.broadcast(&payload).await)
}

#[tauri::command]
pub async fn start_mdns_scan(
    net_state: State<'_, AppNetworkState>,
    on_room: Channel<DiscoveredLanRoom>,
) -> Result<(), String> {
    net_state.stop_scanner().await;

    let (tx, mut rx) = mpsc::unbounded_channel::<DiscoveredLanRoom>();
    tokio::spawn(async move {
        while let Some(room) = rx.recv().await {
            let _ = on_room.send(room);
        }
    });

    let mdns = start_mdns_browser(tx.clone()).ok();
    let probe_task = spawn_continuous_lan_http_probe(tx);

    let mut guard = net_state.active_scanner.lock().await;
    *guard = Some(ActiveScannerInstance { mdns, probe_task });
    Ok(())
}

#[tauri::command]
pub async fn stop_mdns_scan(net_state: State<'_, AppNetworkState>) -> Result<(), String> {
    net_state.stop_scanner().await;
    Ok(())
}
