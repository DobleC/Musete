use serde::Serialize;
use std::path::PathBuf;
use std::sync::{Arc, RwLock};
use tokio::sync::Mutex;

use crate::{
    http_ws_server::RunningHttpWsServer,
    mdns_service::{MdnsAdvertiser, MdnsBrowserHandle, MdnsRoomMetadata},
    network_interfaces::LanInterfaceCandidate,
    session_hub::SessionHub,
};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HostServerInfo {
    pub port: u16,
    pub pin: String,
    pub room_name: String,
    pub interfaces: Vec<LanInterfaceCandidate>,
    pub primary_url: String,
    pub all_urls: Vec<String>,
}

pub const LAN_HOST_ACTIVE_MARKER: &str = "musete_lan_host.active";

#[derive(Debug, Clone)]
pub struct LiveRoomPublicMeta {
    pub room_name: String,
    pub occupied_seats: u8,
    pub deck_mode: String,
    pub target_score: u16,
}

pub type SharedRoomPublicMeta = Arc<RwLock<LiveRoomPublicMeta>>;

pub struct ActiveHostInstance {
    pub info: HostServerInfo,
    pub live_meta: SharedRoomPublicMeta,
    pub server: RunningHttpWsServer,
    pub mdns: Option<MdnsAdvertiser>,
    pub marker_paths: Vec<PathBuf>,
}

pub struct ActiveScannerInstance {
    pub mdns: Option<MdnsBrowserHandle>,
    pub probe_task: tokio::task::JoinHandle<()>,
}

impl ActiveScannerInstance {
    pub fn stop(self) {
        self.probe_task.abort();
        if let Some(mdns) = self.mdns {
            mdns.stop();
        }
    }
}

#[derive(Default)]
pub struct AppNetworkState {
    pub active_host: Mutex<Option<ActiveHostInstance>>,
    pub active_scanner: Mutex<Option<ActiveScannerInstance>>,
}

impl AppNetworkState {
    pub async fn stop_host(&self) {
        let mut guard = self.active_host.lock().await;
        if let Some(mut active) = guard.take() {
            for marker in active.marker_paths.drain(..) {
                let _ = std::fs::remove_file(marker);
            }
            if let Some(mdns) = active.mdns.take() {
                mdns.shutdown();
            }
            active.server.shutdown().await;
        }
    }

    pub async fn stop_scanner(&self) {
        let mut guard = self.active_scanner.lock().await;
        if let Some(scanner) = guard.take() {
            scanner.stop();
        }
    }

    pub async fn get_hub(&self) -> Result<SessionHub, String> {
        let guard = self.active_host.lock().await;
        let Some(active) = guard.as_ref() else {
            return Err("LAN Host server is not currently running".to_string());
        };
        Ok(active.server.hub.clone())
    }

    pub async fn update_host_metadata(
        &self,
        room_name: Option<String>,
        occupied_seats: u8,
        deck_mode: String,
        target_score: u16,
    ) {
        let guard = self.active_host.lock().await;
        let Some(active) = guard.as_ref() else {
            return;
        };
        let next_room_name = {
            let mut meta = active.live_meta.write().expect("live_meta poisoned");
            if let Some(ref name) = room_name {
                meta.room_name = name.clone();
            }
            meta.occupied_seats = occupied_seats.clamp(1, 4);
            meta.deck_mode = deck_mode.clone();
            meta.target_score = target_score;
            meta.room_name.clone()
        };
        if let Some(ref mdns) = active.mdns {
            mdns.update_metadata(MdnsRoomMetadata {
                room_name: next_room_name,
                pin: active.info.pin.clone(),
                occupied_seats: occupied_seats.clamp(1, 4),
                deck_mode,
                target_score,
            });
        }
    }
}

fn is_valid_static_dist_dir(dir: &std::path::Path) -> bool {
    dir.join("index.html").is_file()
        && dir.join("assets").is_dir()
        && dir.join("cards").join("reverso.svg").is_file()
}

/// Resolves the static SPA directory (`apps/client-ui/dist`) for serving QR web guests.
pub fn resolve_static_dist_dir(resource_dir: Option<PathBuf>) -> PathBuf {
    let dev_candidates = [
        PathBuf::from("../apps/client-ui/dist"),
        PathBuf::from("apps/client-ui/dist"),
        PathBuf::from("../../../apps/client-ui/dist"),
    ];
    for candidate in dev_candidates {
        if is_valid_static_dist_dir(&candidate) {
            return candidate;
        }
    }

    if let Ok(exe_path) = std::env::current_exe() {
        if let Some(exe_dir) = exe_path.parent() {
            let workspace_candidates = [
                exe_dir.join("../../../apps/client-ui/dist"),
                exe_dir.join("../../apps/client-ui/dist"),
            ];
            for candidate in workspace_candidates {
                if is_valid_static_dist_dir(&candidate) {
                    return candidate;
                }
            }
        }
    }

    if let Some(res) = resource_dir {
        let candidate = res.join("dist");
        if is_valid_static_dist_dir(&candidate) {
            return candidate;
        }
        if is_valid_static_dist_dir(&res) {
            return res;
        }
    }

    if let Ok(exe_path) = std::env::current_exe() {
        if let Some(exe_dir) = exe_path.parent() {
            let local_dist = exe_dir.join("dist");
            if is_valid_static_dist_dir(&local_dist) {
                return local_dist;
            }
        }
    }

    PathBuf::from("../apps/client-ui/dist")
}
