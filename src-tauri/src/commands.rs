use serde::Deserialize;
use std::sync::Arc;
use tauri::{ipc::Channel, AppHandle, Manager, State};
use tokio::sync::mpsc;

use crate::{
    http_ws_server::{start_http_ws_server, EmbeddedAssetResolver, LanServerConfig},
    mdns_service::{start_mdns_browser, DiscoveredLanRoom, MdnsAdvertiser, MdnsRoomMetadata},
    network_interfaces::{detect_lan_ipv4_candidates, LanInterfaceCandidate},
    session_hub::HostInboundEvent,
    state::{
        resolve_static_dist_dir, ActiveHostInstance, AppNetworkState, HostServerInfo,
        LAN_HOST_ACTIVE_MARKER,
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

    let resolver_app = app.clone();
    let embedded_assets: EmbeddedAssetResolver = Arc::new(move |req_path: &str| {
        let asset = resolver_app.asset_resolver().get(req_path.to_string())?;
        Some((asset.bytes, asset.mime_type))
    });

    let (inbound_tx, mut inbound_rx) = mpsc::unbounded_channel::<HostInboundEvent>();
    tokio::spawn(async move {
        while let Some(ev) = inbound_rx.recv().await {
            let _ = on_event.send(ev);
        }
    });

    let requested_port = params.port.unwrap_or(6498);
    let server = start_http_ws_server(
        LanServerConfig {
            port: requested_port,
            room_name: params.room_name.clone(),
            pin: params.pin.clone(),
            static_dir,
            embedded_assets: Some(embedded_assets),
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
        deck_mode: params.deck_mode.unwrap_or_else(|| "8_REYES".to_string()),
        target_score: params.target_score.unwrap_or(40),
    };

    // Best-effort mDNS advertisement: even if multicast is blocked by router, QR/HTTP works.
    let mdns = MdnsAdvertiser::register(bound_port, &ip_strings, &mdns_meta).ok();

    let info = HostServerInfo {
        port: bound_port,
        pin: params.pin,
        room_name: params.room_name,
        interfaces,
        primary_url,
        all_urls,
    };

    let marker_path = app.path().app_cache_dir().ok().map(|cache_dir| {
        let _ = std::fs::create_dir_all(&cache_dir);
        let marker = cache_dir.join(LAN_HOST_ACTIVE_MARKER);
        let _ = std::fs::write(&marker, b"1");
        marker
    });

    let mut guard = net_state.active_host.lock().await;
    *guard = Some(ActiveHostInstance {
        info: info.clone(),
        server,
        mdns,
        marker_path,
    });

    Ok(info)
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

    let handle = start_mdns_browser(tx)?;
    let mut guard = net_state.active_scanner.lock().await;
    *guard = Some(handle);
    Ok(())
}

#[tauri::command]
pub async fn stop_mdns_scan(net_state: State<'_, AppNetworkState>) -> Result<(), String> {
    net_state.stop_scanner().await;
    Ok(())
}
