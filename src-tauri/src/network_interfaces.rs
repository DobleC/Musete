use local_ip_address::list_afinet_netifas;
use serde::{Deserialize, Serialize};
use std::net::{IpAddr, Ipv4Addr, SocketAddrV4, UdpSocket};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LanInterfaceCandidate {
    pub name: String,
    pub ip: String,
    pub priority: u8,
    pub kind: String,
}

/// Inspects all active OS network interfaces and returns usable IPv4 LAN / Hotspot
/// addresses sorted from highest priority (Wi-Fi first by default, then LAN, then Hotspot)
/// to lowest, excluding cellular CGNAT (`rmnet*`, `pdp_ip*`, `clat*`), VPN tunnels, and virtual adapters.
pub fn detect_lan_ipv4_candidates() -> Vec<LanInterfaceCandidate> {
    let mut seen_ips = std::collections::HashSet::new();
    let mut candidates: Vec<LanInterfaceCandidate> = Vec::new();

    if let Ok(ifaces) = list_afinet_netifas() {
        for (name, addr) in ifaces {
            if let IpAddr::V4(v4) = addr {
                if let Some(cand) = classify_ipv4_interface(&name, v4) {
                    if seen_ips.insert(cand.ip.clone()) {
                        candidates.push(cand);
                    }
                }
            }
        }
    }

    // Fallback/supplement for Android 11+ where SELinux blocks Netlink getifaddrs()
    if cfg!(target_os = "android") || candidates.is_empty() {
        for cand in probe_udp_lan_candidates() {
            if seen_ips.insert(cand.ip.clone()) {
                candidates.push(cand);
            }
        }
    }

    candidates.sort_by(|a, b| b.priority.cmp(&a.priority).then_with(|| a.name.cmp(&b.name)));
    candidates
}

fn probe_udp_local_ip(sock: &UdpSocket, target: Ipv4Addr) -> Option<Ipv4Addr> {
    sock.connect(SocketAddrV4::new(target, 53)).ok()?;
    match sock.local_addr().ok()?.ip() {
        IpAddr::V4(v4) if !v4.is_loopback() && !v4.is_link_local() && !v4.is_unspecified() => {
            Some(v4)
        }
        _ => None,
    }
}

fn probe_udp_lan_candidates() -> Vec<LanInterfaceCandidate> {
    let Ok(sock) = UdpSocket::bind("0.0.0.0:0") else {
        return Vec::new();
    };

    let default_ip = probe_udp_local_ip(&sock, Ipv4Addr::new(8, 8, 8, 8));
    let mut results = Vec::new();
    let mut seen = std::collections::HashSet::new();
    let mut has_primary_wifi = false;

    if let Some(ip) = default_ip {
        let o = ip.octets();
        let is_private_lan = o[0] == 192 && o[1] == 168
            || (o[0] == 172 && (16..=31).contains(&o[1]))
            || (o[0] == 10 && probe_udp_local_ip(&sock, Ipv4Addr::new(o[0], o[1], o[2], 1)) == Some(ip));
        if is_private_lan && seen.insert(ip) {
            let is_hotspot_subnet = (o[0] == 192 && o[1] == 168 && (o[2] == 43 || o[2] == 137))
                || (o[0] == 172 && o[1] == 20 && o[2] == 10);
            if !is_hotspot_subnet {
                has_primary_wifi = true;
            }
            results.push(LanInterfaceCandidate {
                name: if is_hotspot_subnet { "ap0" } else { "wlan0" }.to_string(),
                ip: ip.to_string(),
                priority: if is_hotspot_subnet { 92 } else { 100 },
                kind: if is_hotspot_subnet { "hotspot" } else { "wifi" }.to_string(),
            });
        }
    }

    for third in 0..=255u8 {
        for host_byte in [2u8, 1u8] {
            let target = Ipv4Addr::new(192, 168, third, host_byte);
            if let Some(ip) = probe_udp_local_ip(&sock, target) {
                let o = ip.octets();
                if o[0] == 192 && o[1] == 168 && o[2] == third && seen.insert(ip) {
                    let is_hotspot =
                        third == 43 || third == 137 || has_primary_wifi || (o[3] == 1 && default_ip != Some(ip));
                    results.push(LanInterfaceCandidate {
                        name: if is_hotspot { "swlan0" } else { "wlan0" }.to_string(),
                        ip: ip.to_string(),
                        priority: if is_hotspot { 92 } else { 100 },
                        kind: if is_hotspot { "hotspot" } else { "wifi" }.to_string(),
                    });
                }
                break;
            }
        }
    }

    for second in 16..=31u8 {
        let probe_host = if second == 20 { Ipv4Addr::new(172, 20, 10, 2) } else { Ipv4Addr::new(172, second, 0, 1) };
        if let Some(ip) = probe_udp_local_ip(&sock, probe_host) {
            let o = ip.octets();
            if o[0] == 172 && o[1] == second && default_ip != Some(ip) && seen.insert(ip) {
                let is_ios_hs = o[1] == 20 && o[2] == 10;
                results.push(LanInterfaceCandidate {
                    name: if is_ios_hs { "bridge100" } else { "wlan0" }.to_string(),
                    ip: ip.to_string(),
                    priority: if is_ios_hs { 92 } else { 98 },
                    kind: if is_ios_hs { "hotspot" } else { "wifi" }.to_string(),
                });
            }
        }
    }

    results
}

pub fn classify_ipv4_interface(name: &str, ip: Ipv4Addr) -> Option<LanInterfaceCandidate> {
    if ip.is_loopback() || ip.is_link_local() || ip.is_unspecified() || ip.is_broadcast() {
        return None;
    }

    let lower = name.to_lowercase();
    let banned_substrings = [
        "rmnet", "pdp_ip", "ccmni", "clat", "utun", "wg", "tailscale", "docker",
        "veth", "wsl", "vethernet", "vmware", "vbox", "loopback",
    ];
    if banned_substrings.iter().any(|sub| lower.contains(sub))
        || lower.starts_with("tun")
        || lower.starts_with("tap")
    {
        return None;
    }

    let octets = ip.octets();
    let is_ios_hotspot_subnet = octets[0] == 172 && octets[1] == 20 && octets[2] == 10;
    let is_windows_hotspot_subnet = octets[0] == 192 && octets[1] == 168 && octets[2] == 137;
    let is_android_classic_hotspot_subnet = octets[0] == 192 && octets[1] == 168 && octets[2] == 43;
    let is_windows_hotspot_if = lower.contains("wi-fi direct")
        || lower.starts_with("local area connection*")
        || lower.starts_with("conexión de área local*");
    let is_android_or_ios_hotspot_if = lower.starts_with("ap")
        || lower.starts_with("swlan")
        || lower.starts_with("softap")
        || lower == "wlan1"
        || lower == "wlan2"
        || lower.starts_with("rndis")
        || lower.starts_with("bridge");

    if is_android_or_ios_hotspot_if
        || is_ios_hotspot_subnet
        || is_windows_hotspot_subnet
        || is_android_classic_hotspot_subnet
        || is_windows_hotspot_if
    {
        return Some(LanInterfaceCandidate {
            name: name.to_string(),
            ip: ip.to_string(),
            priority: 92,
            kind: "hotspot".to_string(),
        });
    }

    let is_wifi = lower.contains("wi-fi")
        || lower.contains("wifi")
        || lower.contains("wlan")
        || lower.starts_with("en");

    if octets[0] == 192 && octets[1] == 168 {
        return Some(LanInterfaceCandidate {
            name: name.to_string(),
            ip: ip.to_string(),
            priority: if is_wifi { 100 } else { 96 },
            kind: if is_wifi { "wifi" } else { "lan" }.to_string(),
        });
    }

    if ip.is_private() {
        return Some(LanInterfaceCandidate {
            name: name.to_string(),
            ip: ip.to_string(),
            priority: if is_wifi { 98 } else { 70 },
            kind: if is_wifi { "wifi" } else { "private-lan" }.to_string(),
        });
    }

    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn defaults_to_wifi_when_coexisting_with_hotspot_and_rejects_cellular_or_virtual() {
        let home_wifi = classify_ipv4_interface("wlan0", Ipv4Addr::new(192, 168, 10, 243)).unwrap();
        assert_eq!(home_wifi.priority, 100);
        assert_eq!(home_wifi.kind, "wifi");

        let android_ap = classify_ipv4_interface("ap0", Ipv4Addr::new(192, 168, 43, 1)).unwrap();
        assert_eq!(android_ap.priority, 92);
        assert_eq!(android_ap.kind, "hotspot");
        assert!(home_wifi.priority > android_ap.priority);

        let android_concurrent_ap =
            classify_ipv4_interface("wlan1", Ipv4Addr::new(192, 168, 211, 1)).unwrap();
        assert_eq!(android_concurrent_ap.kind, "hotspot");
        assert!(home_wifi.priority > android_concurrent_ap.priority);

        let android_softap =
            classify_ipv4_interface("softap0", Ipv4Addr::new(192, 168, 88, 1)).unwrap();
        assert_eq!(android_softap.kind, "hotspot");

        let win_hotspot = classify_ipv4_interface(
            "Conexión de área local* 10",
            Ipv4Addr::new(192, 168, 137, 1),
        )
        .unwrap();
        assert_eq!(win_hotspot.priority, 92);
        assert_eq!(win_hotspot.kind, "hotspot");

        let ios_bridge =
            classify_ipv4_interface("bridge100", Ipv4Addr::new(172, 20, 10, 1)).unwrap();
        assert_eq!(ios_bridge.priority, 92);
        assert_eq!(ios_bridge.kind, "hotspot");

        assert!(classify_ipv4_interface("rmnet_data0", Ipv4Addr::new(10, 24, 0, 9)).is_none());
        assert!(classify_ipv4_interface("clat4", Ipv4Addr::new(192, 0, 0, 4)).is_none());
        assert!(classify_ipv4_interface("pdp_ip0", Ipv4Addr::new(100, 64, 1, 2)).is_none());
        assert!(classify_ipv4_interface("vEthernet (WSL)", Ipv4Addr::new(172, 25, 16, 1)).is_none());
        assert!(classify_ipv4_interface("lo", Ipv4Addr::LOCALHOST).is_none());
    }
}
