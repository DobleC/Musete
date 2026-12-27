use mdns_sd::{IfKind, ServiceDaemon, ServiceEvent, ServiceInfo};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::{Arc, RwLock};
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
    #[serde(default)]
    pub removed: bool,
}

pub struct MdnsAdvertiser {
    daemon: ServiceDaemon,
    fullname: String,
    shared_meta: Arc<RwLock<MdnsRoomMetadata>>,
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
        let _ = daemon.enable_interface(IfKind::All);

        let service_info = build_mdns_service_info(port, ips, meta)?;
        let fullname = service_info.get_fullname().to_string();
        daemon
            .register(service_info)
            .map_err(|e| format!("Failed to register mDNS service: {e}"))?;

        let shared_meta = Arc::new(RwLock::new(meta.clone()));
        let meta_for_task = Arc::clone(&shared_meta);
        let daemon_clone = daemon.clone();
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
                    let _ = daemon_clone.enable_interface(IfKind::All);
                }
                let snapshot = meta_for_task.read().expect("mdns meta poisoned").clone();
                if let Ok(info) = build_mdns_service_info(port, active_ips, &snapshot) {
                    let _ = daemon_clone.register(info);
                }
            }
        });

        Ok(Self {
            daemon,
            fullname,
            shared_meta,
            announce_task,
        })
    }

    pub fn update_metadata(&self, next: MdnsRoomMetadata) {
        if let Ok(mut guard) = self.shared_meta.write() {
            *guard = next;
        }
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
    daemon: Arc<RwLock<Option<ServiceDaemon>>>,
    task: tokio::task::JoinHandle<()>,
}

impl MdnsBrowserHandle {
    pub fn stop(self) {}
}

impl Drop for MdnsBrowserHandle {
    fn drop(&mut self) {
        self.task.abort();
        if let Ok(mut guard) = self.daemon.write() {
            if let Some(d) = guard.take() {
                let _ = d.stop_browse(MUSETE_MDNS_SERVICE_TYPE);
                let _ = d.shutdown();
            }
        }
    }
}

fn map_resolved_room(info: &ServiceInfo) -> Option<DiscoveredLanRoom> {
    let mut addresses: Vec<String> = info
        .get_addresses_v4()
        .into_iter()
        .filter(|ip| !ip.is_loopback() && !ip.is_link_local() && !ip.is_unspecified())
        .map(|ip| ip.to_string())
        .collect();
    addresses.sort_by(|a, b| {
        let a_hs = a.starts_with("192.168.43.") || a.starts_with("192.168.137.");
        let b_hs = b.starts_with("192.168.43.") || b.starts_with("192.168.137.");
        a_hs.cmp(&b_hs).then_with(|| a.cmp(b))
    });
    if addresses.is_empty() {
        return None;
    }

    Some(DiscoveredLanRoom {
        fullname: info.get_fullname().to_string(),
        room_name: info.get_property_val_str("room").unwrap_or("Musete").to_string(),
        pin: info.get_property_val_str("pin").unwrap_or("0000").to_string(),
        addresses,
        port: info.get_port(),
        occupied_seats: info.get_property_val_str("seats").and_then(|v| v.parse().ok()).unwrap_or(1),
        deck_mode: info.get_property_val_str("kings").unwrap_or("8_REYES").to_string(),
        target_score: info.get_property_val_str("target").and_then(|v| v.parse().ok()).unwrap_or(40),
        removed: false,
    })
}

pub fn start_mdns_browser(
    on_discovered: mpsc::UnboundedSender<DiscoveredLanRoom>,
) -> Result<MdnsBrowserHandle, String> {
    let initial_daemon =
        ServiceDaemon::new().map_err(|e| format!("Failed to create mDNS browser daemon: {e}"))?;
    let _ = initial_daemon.enable_interface(IfKind::All);
    let initial_rx = initial_daemon
        .browse(MUSETE_MDNS_SERVICE_TYPE)
        .map_err(|e| format!("Failed to browse mDNS: {e}"))?;

    let daemon_slot = Arc::new(RwLock::new(Some(initial_daemon)));
    let daemon_for_task = Arc::clone(&daemon_slot);

    let task = tokio::spawn(async move {
        let mut receiver = initial_rx;
        let mut requery_interval = tokio::time::interval(Duration::from_secs(5));
        requery_interval.tick().await;
        let mut cycle_count: u32 = 0;

        loop {
            tokio::select! {
                _ = requery_interval.tick() => {
                    cycle_count = cycle_count.wrapping_add(1);
                    let recreate = cycle_count % 3 == 0;
                    if recreate {
                        if let Ok(fresh_daemon) = ServiceDaemon::new() {
                            let _ = fresh_daemon.enable_interface(IfKind::All);
                            if let Ok(new_rx) = fresh_daemon.browse(MUSETE_MDNS_SERVICE_TYPE) {
                                receiver = new_rx;
                                if let Ok(mut guard) = daemon_for_task.write() {
                                    if let Some(old) = guard.replace(fresh_daemon) {
                                        let _ = old.stop_browse(MUSETE_MDNS_SERVICE_TYPE);
                                        let _ = old.shutdown();
                                    }
                                }
                            }
                        }
                    } else if let Ok(guard) = daemon_for_task.read() {
                        if let Some(ref d) = *guard {
                            let _ = d.enable_interface(IfKind::All);
                            if let Ok(new_rx) = d.browse(MUSETE_MDNS_SERVICE_TYPE) {
                                receiver = new_rx;
                            }
                        }
                    }
                }
                ev = receiver.recv_async() => {
                    let Ok(event) = ev else {
                        tokio::time::sleep(Duration::from_millis(200)).await;
                        continue;
                    };
                    match event {
                        ServiceEvent::ServiceResolved(info) => {
                            if let Some(room) = map_resolved_room(&info) {
                                let _ = on_discovered.send(room);
                            }
                        }
                        ServiceEvent::ServiceRemoved(_ty, fullname) => {
                            let _ = on_discovered.send(DiscoveredLanRoom {
                                fullname,
                                room_name: String::new(),
                                pin: String::new(),
                                addresses: Vec::new(),
                                port: 0,
                                occupied_seats: 0,
                                deck_mode: String::new(),
                                target_score: 0,
                                removed: true,
                            });
                        }
                        _ => {}
                    }
                }
            }
        }
    });

    Ok(MdnsBrowserHandle {
        daemon: daemon_slot,
        task,
    })
}
