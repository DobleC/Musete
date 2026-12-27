pub mod commands;
pub mod http_ws_server;
pub mod lan_discovery_probe;
pub mod mdns_service;
pub mod network_interfaces;
pub mod session_hub;
pub mod state;
pub mod static_asset_cache;
pub mod webview_cleanup;

use commands::collect_host_marker_dirs;
use state::{AppNetworkState, LAN_HOST_ACTIVE_MARKER};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    webview_cleanup::purge_stale_webview_service_workers();

    tauri::Builder::default()
        .manage(AppNetworkState::default())
        .setup(|app| {
            for dir in collect_host_marker_dirs(app.handle()) {
                let _ = std::fs::remove_file(dir.join(LAN_HOST_ACTIVE_MARKER));
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_lan_interfaces,
            commands::start_lan_host,
            commands::update_lan_host_metadata,
            commands::stop_lan_host,
            commands::send_to_peer,
            commands::disconnect_peer,
            commands::broadcast_to_peers,
            commands::start_mdns_scan,
            commands::stop_mdns_scan,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Musete Tauri application");
}
