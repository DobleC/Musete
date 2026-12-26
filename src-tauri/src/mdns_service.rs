use mdns_sd::{ServiceDaemon, ServiceEvent, ServiceInfo};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::time::Duration;
use tokio::sync::mpsc;

use crate::network_interfaces::detect_lan_ipv4_candidates;

pub const MUSETE_MDNS_SERVICE_TYPE: &str = "_musete._tcp.local.";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MdnsRoomMetadata {
    pub room_name: String,
    pub pin: String,
    pub occupied_seats: u8,
    pub deck_mode: String,
    pub target_score: u16,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DiscoveredLanRoom {
    pub fullname: String,
    pub room_name: String,
    pub pin: String,
    pub addresses: Vec<String>,
    pub port: u16,
    pub occupied_seats: u8,
    pub deck_mode: String,
    pub target_score: u16,
}

pub struct MdnsAdvertiser {
    daemon: ServiceDaemon,
    fullname: String,
    announce_task: tokio::task::JoinHandle<()>,
}

fn build_mdns_service_info(
    port: u16,
    ips: &[String],
    meta: &MdnsRoomMetadata,
) -> Result<ServiceInfo, String> {
    let instance_name = format!("musete-{}", meta.pin);
    let host_name = format!("musete-{}.local.", meta.pin);
    let ip_list = ips.join(",");

    let mut properties = HashMap::new();
    properties.insert("room".to_string(), meta.room_name.clone());
    properties.insert("pin".to_string(), meta.pin.clone());
    properties.insert("seats".to_string(), meta.occupied_seats.to_string());
    properties.insert("kings".to_string(), meta.deck_mode.clone());
    properties.insert("target".to_string(), meta.target_score.to_string());

    let info = ServiceInfo::new(
        MUSETE_MDNS_SERVICE_TYPE,
        &instance_name,
        &host_name,
        &ip_list,
        port,
        Some(properties),
    )
    .map_err(|e| format!("Invalid mDNS ServiceInfo: {e}"))?;

    Ok(if ips.is_empty() {
        info.enable_addr_auto()
    } else {
        info
    })
}

impl MdnsAdvertiser {
    pub fn register(
        port: u16,
        ips: &[String],
        meta: &MdnsRoomMetadata,
    ) -> Result<Self, String> {
        let daemon =
            ServiceDaemon::new().map_err(|e| format!("Failed to create mDNS daemon: {e}"))?;

        let service_info = build_mdns_service_info(port, ips, meta)?;
        let fullname = service_info.get_fullname().to_string();
        daemon
            .register(service_info)
            .map_err(|e| format!("Failed to register mDNS service: {e}"))?;

        let daemon_clone = daemon.clone();
        let meta_clone = meta.clone();
        let initial_ips = ips.to_vec();
        let announce_task = tokio::spawn(async move {
            let mut last_ips = initial_ips.clone();
            let mut interval = tokio::time::interval(Duration::from_secs(3));
            interval.tick().await;
            loop {
                interval.tick().await;
                let detected = tokio::task::spawn_blocking(detect_lan_ipv4_candidates)
                    .await
                    .unwrap_or_default();
                let fresh_ips: Vec<String> = detected.into_iter().map(|c| c.ip).collect();
                let active_ips = if fresh_ips.is_empty() {
                    &initial_ips
                } else {
                    &fresh_ips
                };
                if active_ips != &last_ips {
                    last_ips = active_ips.to_vec();
                    if let Ok(info) = build_mdns_service_info(port, active_ips, &meta_clone) {
                        let _ = daemon_clone.register(info);
                    }
                }
            }
        });

        Ok(Self {
            daemon,
            fullname,
            announce_task,
        })
    }

    pub fn shutdown(self) {
        // Drop implementation performs deterministic abort, unregister, and daemon shutdown.
    }
}

impl Drop for MdnsAdvertiser {
    fn drop(&mut self) {
        self.announce_task.abort();
        let _ = self.daemon.unregister(&self.fullname);
        let _ = self.daemon.shutdown();
    }
}

pub struct MdnsBrowserHandle {
    daemon: ServiceDaemon,
    task: tokio::task::JoinHandle<()>,
}

impl MdnsBrowserHandle {
    pub fn stop(self) {
        // Drop implementation aborts background task and stops browse daemon.
    }
}

impl Drop for MdnsBrowserHandle {
    fn drop(&mut self) {
        self.task.abort();
        let _ = self.daemon.stop_browse(MUSETE_MDNS_SERVICE_TYPE);
        let _ = self.daemon.shutdown();
    }
}

pub fn start_mdns_browser(
    on_discovered: mpsc::UnboundedSender<DiscoveredLanRoom>,
) -> Result<MdnsBrowserHandle, String> {
    let daemon =
        ServiceDaemon::new().map_err(|e| format!("Failed to create mDNS browser daemon: {e}"))?;
    let initial_receiver = daemon
        .browse(MUSETE_MDNS_SERVICE_TYPE)
        .map_err(|e| format!("Failed to browse mDNS: {e}"))?;
    let daemon_for_loop = daemon.clone();

    let task = tokio::spawn(async move {
        let mut receiver = initial_receiver;
        let mut rebrowse_interval = tokio::time::interval(Duration::from_secs(4));
        rebrowse_interval.tick().await;

        loop {
            tokio::select! {
                _ = rebrowse_interval.tick() => {
                    let _ = daemon_for_loop.stop_browse(MUSETE_MDNS_SERVICE_TYPE);
                    if let Ok(new_rx) = daemon_for_loop.browse(MUSETE_MDNS_SERVICE_TYPE) {
                        receiver = new_rx;
                    }
                }
                ev = receiver.recv_async() => {
                    let Ok(event) = ev else {
                        tokio::time::sleep(Duration::from_millis(250)).await;
                        continue;
                    };
                    if let ServiceEvent::ServiceResolved(info) = event {
                        let mut addresses: Vec<String> = info
                            .get_addresses_v4()
                            .into_iter()
                            .filter(|ip| !ip.is_loopback() && !ip.is_link_local() && !ip.is_unspecified())
                            .map(|ip| ip.to_string())
                            .collect();
                        addresses.sort_by(|a, b| {
                            let a_hotspot = a.starts_with("192.168.43.") || a.starts_with("192.168.137.");
                            let b_hotspot = b.starts_with("192.168.43.") || b.starts_with("192.168.137.");
                            a_hotspot.cmp(&b_hotspot).then_with(|| a.cmp(b))
                        });

                        if addresses.is_empty() {
                            continue;
                        }

                        let room_name = info
                            .get_property_val_str("room")
                            .unwrap_or("Musete")
                            .to_string();
                        let pin = info
                            .get_property_val_str("pin")
                            .unwrap_or("0000")
                            .to_string();
                        let occupied_seats = info
                            .get_property_val_str("seats")
                            .and_then(|v| v.parse::<u8>().ok())
                            .unwrap_or(1);
                        let deck_mode = info
                            .get_property_val_str("kings")
                            .unwrap_or("8_REYES")
                            .to_string();
                        let target_score = info
                            .get_property_val_str("target")
                            .and_then(|v| v.parse::<u16>().ok())
                            .unwrap_or(40);

                        let _ = on_discovered.send(DiscoveredLanRoom {
                            fullname: info.get_fullname().to_string(),
                            room_name,
                            pin,
                            addresses,
                            port: info.get_port(),
                            occupied_seats,
                            deck_mode,
                            target_score,
                        });
                    }
                }
            }
        }
    });

    Ok(MdnsBrowserHandle { daemon, task })
}
