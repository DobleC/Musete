# Referencia IA: Tauri v2 Mobile (Android / iOS) y Capabilities

> **Propósito:** Evitar bloqueos de red local, fallos de permisos mDNS/WebSocket y errores de compilación móvil en Tauri v2.

---

## 1. Sistema de Capabilities en Tauri v2 (`src-tauri/capabilities/`)

En Tauri v2, los permisos de IPC se definen en archivos JSON dentro de `src-tauri/capabilities/`. Sin una capability válida, la ventana WebView no podrá invocar comandos o plugins.

### `src-tauri/capabilities/default.json`
```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "description": "Default capabilities for Musete across Desktop and Mobile",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "core:event:default",
    "core:window:default"
  ]
}
```

---

## 2. Configuración Crítica para Android (`src-tauri/gen/android`)

Android bloquea por defecto:
1. Las conexiones WebSocket en texto plano (`ws://192.168.x.x:4173/ws`) si `usesCleartextTraffic` es `false`.
2. Los paquetes UDP Multicast de mDNS (`224.0.0.251:5353`) si falta el permiso `CHANGE_WIFI_MULTICAST_STATE`.

### Permisos obligatorios en `AndroidManifest.xml`
```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />
    <uses-permission android:name="android.permission.CHANGE_WIFI_MULTICAST_STATE" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />

    <application
        android:usesCleartextTraffic="true"
        ...>
```

---

## 3. Configuración Crítica para iOS (`Info.ios.plist`)

Desde iOS 14+, cualquier app que abra sockets en la LAN local o anuncie/busque servicios mDNS (Bonjour) debe declarar el servicio en `Info.plist` para que iOS muestre el diálogo de permiso de Red Local.

### `src-tauri/Info.ios.plist`
```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>NSLocalNetworkUsageDescription</key>
    <string>Musete utiliza la red Wi-Fi o Punto de Acceso local para descubrir y conectar a los 4 jugadores de la mesa sin necesidad de Internet.</string>
    <key>NSBonjourServices</key>
    <array>
        <string>_musete._tcp</string>
    </array>
    <key>NSAppTransportSecurity</key>
    <dict>
        <key>NSAllowsLocalNetworking</key>
        <true/>
    </dict>
</dict>
</plist>
```

---

## 4. Mantener Pantalla Encendida (Wake Lock Híbrido)

En partidas de Mus los jugadores miran sus cartas y hablan sin tocar la pantalla durante 30-90 segundos.
1. **Capa Web Estándar (funciona en Android WebView, iOS Safari/WKWebView y Chrome/Edge Desktop):**
   - Usar `navigator.wakeLock.request("screen")` y re-adquirirlo en el evento `document.addEventListener("visibilitychange", ...)`.
2. **Respaldo en Reconexión:**
   - Si el usuario bloquea manualmente el teléfono con el botón físico de encendido, el sistema operativo suspenderá el socket TCP tras unos segundos. Al encender la pantalla (`visibilityState === "visible"`), `WsClientTransport` dispara reconexión inmediata (`0ms` delay) enviando su `reconnectToken`.
