# Guía Operativa y Técnica: Modo "Sin Wi-Fi" con Punto de Acceso Móvil (Hotspot)

> **Escenario:** 4 amigos quieren echar una partida de **Musete** en un lugar sin router Wi-Fi (o en una zona rural sin cobertura de Internet).

---

## 1. Flujo de Usuario en 3 Pasos (Cero Internet Requerido)

1. **En el Móvil del Anfitrión (Jugador 1):**
   - Abre los ajustes rápidos del teléfono y activa **"Punto de acceso Wi-Fi" / "Compartir Internet"** (*Personal Hotspot*).
   - **Nota importante:** No hace falta tener datos móviles encendidos ni gastar tarifa de datos; el chip Wi-Fi del teléfono crea una red de área local (LAN) completa por sí mismo.
2. **En los otros 3 Dispositivos (Jugadores 2, 3 y 4):**
   - Se conectan por Wi-Fi a la red creada por el teléfono del Jugador 1.
3. **Unirse a la Mesa:**
   - El Jugador 1 pulsa **"Crear Mesa Local"** en Musete y muestra su pantalla con el **Código QR** y el **PIN de 4 dígitos**.
   - Los otros 3 jugadores:
     - **Si tienen la App Musete instalada:** ven aparecer la mesa automáticamente en su pantalla gracias a mDNS o introducen el PIN.
     - **Si NO tienen la App instalada:** apuntan con la cámara de su móvil al Código QR y se abre la mesa directamente en Safari / Chrome en menos de 1 segundo.

---

## 2. Comportamiento de Subredes por Sistema Operativo en Modo Hotspot

| Rol del Teléfono que crea el Hotspot | Subred habitual asignada | Interfaz de red interna | Particularidades técnicas contempladas en `src-tauri` |
| :--- | :--- | :--- | :--- |
| **Android (Samsung, Xiaomi, Pixel)** | `192.168.43.1/24`, `192.168.137.1/24` o `192.168.x.x/24` | `ap0`, `wlan1`, `wlan2`, `swlan0`, `softap0`, `rndis0` | `network_interfaces.rs` clasifica todas como `"hotspot"` (`priority: 92`) por debajo de `"wifi"` (`priority: 100`), eligiendo Wi-Fi por defecto y mostrando el selector **Wi-Fi / Punto de acceso** en `QrInviteCard` solo cuando ambas conviven. |
| **iOS (iPhone / iPad)** | `172.20.10.1/28` | `bridge100` | `network_interfaces.rs` detecta `bridge*` y subred `172.20.10.x` como `"hotspot"`. |
| **Windows Mobile Hotspot** | `192.168.137.1/24` | `Local Area Connection*` | Soportado automáticamente cuando el Host es un portátil Windows (con selector si convive con Wi-Fi/Ethernet). |

---

## 3. Respaldo si el Teléfono Anfitrión NO es quien creó el Hotspot

- Funciona indistintamente: el Teléfono A puede encender el Hotspot y el Teléfono B (o un PC/Tablet conectado a ese Hotspot) puede ser el **Host de la partida** en Musete.
- Si algún fabricante móvil aplica *AP Client Isolation* entre clientes invitados del Hotspot, la guía en pantalla (`HotspotGuideModal.tsx`) recomienda que **el mismo móvil que encendió el Hotspot sea quien cree la partida ("Crear Mesa")**, ya que la comunicación Host $\leftrightarrow$ Cliente directo jamás es bloqueada por ningún sistema operativo.
