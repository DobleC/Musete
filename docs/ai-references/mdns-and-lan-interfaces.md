# Referencia IA: Descubrimiento mDNS (`mdns-sd`) y Detección de Interfaces LAN/Hotspot

> **Propósito:** Garantizar que el Host anuncie y muestre en el Código QR la IP local correcta tanto en una red Wi-Fi doméstica como cuando un móvil crea un Punto de Acceso (Hotspot) sin conexión a Internet.

---

## 1. El Problema de `local_ip()` en Móviles sin Internet

Cuando un teléfono activa su **Punto de Acceso Wi-Fi (Hotspot)** con los datos móviles apagados o sin cobertura:
1. No existe ruta por defecto (`default gateway`) hacia Internet, por lo que las funciones simples que abren un socket UDP a `8.8.8.8:80` fallan con `NetworkUnreachable`.
2. Si los datos móviles sí están activos, el socket a `8.8.8.8` devuelve la IP celular (`rmnet_data0` / `pdp_ip0`, rango `10.x.x.x` CGNAT de la operadora), a la cual los otros 3 jugadores **no pueden conectarse**.

---

## 2. Algoritmo Obligatorio de Selección de IPv4 Local (`network_interfaces.rs`)

Debemos enumerar todas las interfaces con `local_ip_address::list_afinet_netifas()` y clasificarlas por prioridad:

```rust
use local_ip_address::list_afinet_netifas;
use std::net::{IpAddr, Ipv4Addr};

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LanInterfaceCandidate {
    pub name: String,
    pub ip: String,
    pub priority: u8,
}

pub fn detect_lan_ipv4_candidates() -> Vec<LanInterfaceCandidate> {
    let Ok(ifaces) = list_afinet_netifas() else {
        return vec![];
    };

    let mut candidates: Vec<LanInterfaceCandidate> = ifaces
        .into_iter()
        .filter_map(|(name, ip)| match ip {
            IpAddr::V4(v4) if is_usable_lan_ipv4(&name, v4) => {
                let priority = score_interface(&name, v4);
                Some(LanInterfaceCandidate {
                    name,
                    ip: v4.to_string(),
                    priority,
                })
            }
            _ => None,
        })
        .collect();

    candidates.sort_by(|a, b| b.priority.cmp(&a.priority));
    candidates
}

fn is_usable_lan_ipv4(name: &str, ip: Ipv4Addr) -> bool {
    if ip.is_loopback() || ip.is_link_local() || ip.is_unspecified() {
        return false;
    }
    let lower = name.to_lowercase();
    // Excluir interfaces celulares móviles, túneles VPN y adaptadores virtuales Docker/WSL
    let banned_prefixes = ["rmnet", "pdp_ip", "ccmni", "utun", "tun", "tap", "docker", "veth", "wsl"];
    !banned_prefixes.iter().any(|p| lower.starts_with(p))
}

fn score_interface(name: &str, ip: Ipv4Addr) -> u8 {
    let lower = name.to_lowercase();
    let octets = ip.octets();
    // Prioridad máxima (100): interfaces Hotspot móvil Android/iOS (ap0, wlan1, swlan0, bridge100)
    if lower.starts_with("ap") || lower.starts_with("swlan") || lower.starts_with("bridge") {
        return 100;
    }
    // Prioridad alta (90): Wi-Fi estándar (wlan0, en0, wi-fi) en subred 192.168.x.x o 172.20.10.x (Hotspot iOS)
    if octets[0] == 192 && octets[1] == 168 {
        return 90;
    }
    if octets[0] == 172 && octets[1] == 20 && octets[2] == 10 {
        return 95; // Subred nativa de Personal Hotspot en iOS
    }
    if ip.is_private() {
        return 70;
    }
    10
}
```

---

## 3. Publicación y Exploración con `mdns-sd`

- **Tipo de servicio estándar:** `"_musete._tcp.local."`
- **Propiedades TXT anunciadas:**
  - `room`: Nombre visible de la mesa (ej. `"Mesa de Carlos"`).
  - `pin`: Código numérico de 4 dígitos (ej. `"4821"`).
  - `seats`: Asientos ocupados (`"2/4"`).
  - `kings`: Modalidad (`"8"` o `"4"`).
  - `target`: Tantos por juego (`"40"` o `"30"`).
