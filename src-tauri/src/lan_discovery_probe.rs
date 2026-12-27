use serde::Deserialize;
use std::collections::HashSet;
use std::net::{Ipv4Addr, SocketAddr, SocketAddrV4};
use std::sync::Arc;
use std::time::Duration;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpStream;
use tokio::sync::{mpsc, Semaphore};
use tokio::time::timeout;

use crate::mdns_service::DiscoveredLanRoom;
use crate::network_interfaces::detect_lan_ipv4_candidates;

pub const DEFAULT_LAN_HOST_PORT: u16 = 6498;
const TCP_CONNECT_TIMEOUT: Duration = Duration::from_millis(220);
const HTTP_IO_TIMEOUT: Duration = Duration::from_millis(350);
const SUBNET_SCAN_CONCURRENCY: usize = 32;
const SUBNET_SCAN_INTERVAL: Duration = Duration::from_secs(4);

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ProbeHealthPayload {
    app: String,
    room_name: String,
    #[serde(default)]
    port: Option<u16>,
    #[serde(default)]
    occupied_seats: Option<u8>,
    #[serde(default)]
    deck_mode: Option<String>,
    #[serde(default)]
    target_score: Option<u16>,
}

fn probe_fullname(ip: Ipv4Addr, port: u16) -> String {
    format!("musete-http-{ip}-{port}._musete._tcp.local.")
}

fn collect_subnet_probe_targets(local_ips: &[Ipv4Addr]) -> Vec<Ipv4Addr> {
    let local_set: HashSet<Ipv4Addr> = local_ips.iter().copied().collect();
    let mut seen = HashSet::new();
    let mut targets = Vec::with_capacity(260);

    // Prioritize Hotspot / router gateways first for sub-50ms instant discovery
    let priority_gateways = [
        Ipv4Addr::new(192, 168, 43, 1),
        Ipv4Addr::new(192, 168, 137, 1),
        Ipv4Addr::new(172, 20, 10, 1),
    ];
    for gw in priority_gateways {
        if !local_set.contains(&gw) && seen.insert(gw) {
            targets.push(gw);
        }
    }

    for &lip in local_ips {
        let [a, b, c, _] = lip.octets();
        let gw = Ipv4Addr::new(a, b, c, 1);
        if !local_set.contains(&gw) && seen.insert(gw) {
            targets.push(gw);
        }
    }

    for &lip in local_ips {
        let [a, b, c, _] = lip.octets();
        for host in 1..=254u8 {
            let cand = Ipv4Addr::new(a, b, c, host);
            if !local_set.contains(&cand) && seen.insert(cand) {
                targets.push(cand);
            }
        }
    }

    targets
}

async fn probe_single_host(ip: Ipv4Addr, port: u16) -> Option<DiscoveredLanRoom> {
    let addr = SocketAddr::V4(SocketAddrV4::new(ip, port));
    let mut stream = timeout(TCP_CONNECT_TIMEOUT, TcpStream::connect(addr))
        .await
        .ok()?
        .ok()?;
    let _ = stream.set_nodelay(true);

    let req = format!(
        "GET /api/health HTTP/1.1\r\nHost: {ip}:{port}\r\nAccept: application/json\r\nConnection: close\r\n\r\n"
    );
    timeout(HTTP_IO_TIMEOUT, stream.write_all(req.as_bytes()))
        .await
        .ok()?
        .ok()?;

    let mut buf = Vec::with_capacity(512);
    let mut limited = stream.take(4096);
    timeout(HTTP_IO_TIMEOUT, limited.read_to_end(&mut buf))
        .await
        .ok()?
        .ok()?;

    let text = std::str::from_utf8(&buf).ok()?;
    let (head, body) = text.split_once("\r\n\r\n")?;
    if !head.starts_with("HTTP/1.1 200") && !head.starts_with("HTTP/1.0 200") {
        return None;
    }

    let json_start = body.find('{')?;
    let json_end = body.rfind('}')?;
    if json_end < json_start {
        return None;
    }
    let parsed: ProbeHealthPayload = serde_json::from_str(&body[json_start..=json_end]).ok()?;
    if parsed.app != "Musete" {
        return None;
    }

    let effective_port = parsed.port.unwrap_or(port);
    Some(DiscoveredLanRoom {
        fullname: probe_fullname(ip, effective_port),
        room_name: parsed.room_name,
        pin: String::new(),
        addresses: vec![ip.to_string()],
        port: effective_port,
        occupied_seats: parsed.occupied_seats.unwrap_or(1).clamp(1, 4),
        deck_mode: parsed.deck_mode.unwrap_or_else(|| "8_REYES".to_string()),
        target_score: parsed.target_score.unwrap_or(40),
        removed: false,
    })
}

/// Continuously probes port `6498` (`/api/health`) across active LAN/Hotspot `/24` subnets
/// so rooms are always discovered within seconds even when Wi-Fi routers block UDP multicast.
pub fn spawn_continuous_lan_http_probe(
    on_discovered: mpsc::UnboundedSender<DiscoveredLanRoom>,
) -> tokio::task::JoinHandle<()> {
    tokio::spawn(async move {
        let mut known_live: HashSet<(Ipv4Addr, u16)> = HashSet::new();
        let semaphore = Arc::new(Semaphore::new(SUBNET_SCAN_CONCURRENCY));
        let mut interval = tokio::time::interval(SUBNET_SCAN_INTERVAL);

        loop {
            interval.tick().await;
            if on_discovered.is_closed() {
                break;
            }

            let candidates = tokio::task::spawn_blocking(detect_lan_ipv4_candidates)
                .await
                .unwrap_or_default();
            let local_ips: Vec<Ipv4Addr> = candidates
                .into_iter()
                .filter_map(|c| c.ip.parse::<Ipv4Addr>().ok())
                .collect();

            let targets = collect_subnet_probe_targets(&local_ips);
            let mut join_set = tokio::task::JoinSet::new();

            for ip in targets {
                let sem = Arc::clone(&semaphore);
                join_set.spawn(async move {
                    let _permit = sem.acquire_owned().await.ok()?;
                    let found = probe_single_host(ip, DEFAULT_LAN_HOST_PORT).await?;
                    Some((ip, found.port, found))
                });
            }

            let mut current_live = HashSet::new();
            while let Some(res) = join_set.join_next().await {
                if let Ok(Some((ip, port, room))) = res {
                    current_live.insert((ip, port));
                    let _ = on_discovered.send(room);
                }
            }

            for &(gone_ip, gone_port) in known_live.difference(&current_live) {
                let _ = on_discovered.send(DiscoveredLanRoom {
                    fullname: probe_fullname(gone_ip, gone_port),
                    room_name: String::new(),
                    pin: String::new(),
                    addresses: vec![gone_ip.to_string()],
                    port: gone_port,
                    occupied_seats: 0,
                    deck_mode: String::new(),
                    target_score: 0,
                    removed: true,
                });
            }
            known_live = current_live;
        }
    })
}
