# Musete

**Juego de Mus tradicional multiplataforma, *local-first* y 100 % offline (Web PWA + Tauri v2 para Escritorio y Móvil).**

**Musete** permite organizar una partida de Mus de 4 jugadores en cualquier lugar —un bar, una casa rural o en mitad del campo sin cobertura de Internet— combinando un anfitrión nativo (Windows, macOS, Linux, Android o iOS) con acceso instantáneo por **Código QR** para que el resto de la mesa se una desde el navegador de su teléfono sin instalar nada, o jugar en solitario acompañado por **CPUs** locales.

---

## Tabla de Contenidos

1. [Qué se ha buscado en el desarrollo](#1-qué-se-ha-buscado-en-el-desarrollo)
2. [Características del Juego y Ritual de Mesa](#2-características-del-juego-y-ritual-de-mesa)
3. [Stack Tecnológico](#3-stack-tecnológico)
4. [Arquitectura del Monorepo y Gobernanza](#4-arquitectura-del-monorepo-y-gobernanza)
5. [Requisitos Previos](#5-requisitos-previos)
6. [Instalación y Desarrollo Local](#6-instalación-y-desarrollo-local)
7. [Cómo Compilar (Build) por Plataforma](#7-cómo-compilar-build-por-plataforma)
   - [7.1 Web / PWA Estática Offline](#71-web--pwa-estática-offline)
   - [7.2 Escritorio — Windows (.exe autónomo, NSIS y MSI)](#72-escritorio--windows-exe-autónomo-nsis-y-msi)
   - [7.3 Escritorio — macOS (.app, .dmg y Universal Binary)](#73-escritorio--macos-app-dmg-y-universal-binary)
   - [7.4 Escritorio — Linux (.deb, .rpm y .AppImage)](#74-escritorio--linux-deb-rpm-y-appimage)
   - [7.5 Móvil — Android (.apk y .aab para Google Play)](#75-móvil--android-apk-y-aab-para-google-play)
   - [7.6 Móvil — iOS (.ipa y Xcode)](#76-móvil--ios-ipa-y-xcode)
   - [7.7 Generación Automatizada de Iconos Multiplataforma y Activos de Play Store](#77-generación-automatizada-de-iconos-multiplataforma-y-activos-de-play-store)
8. [Verificación, Gobernanza y Pruebas](#8-verificación-gobernanza-y-pruebas)
9. [Documentación Técnica y Wiki Oficial](#9-documentación-técnica-y-wiki-oficial)
10. [Créditos, Atribuciones y Licencia](#10-créditos-atribuciones-y-licencia)

---

## 1. Qué se ha buscado en el desarrollo

El diseño e implementación de **Musete** parte de cinco pilares técnicos y de producto bien definidos:

### 1.1 Conectividad *Local-First* sin servidores en la nube ni dependencia de Internet
Las partidas presenciales suelen jugarse donde el Wi-Fi falla o no hay cobertura móvil. En lugar de depender de servidores remotos o de protocolos P2P incompatibles entre iOS y Android, el anfitrión Tauri levanta en Rust un servidor embebido **HTTP + Hub WebSocket (`axum`)** junto con autodescubrimiento **mDNS/Bonjour (`_musete._tcp.local.`)**:
- **Modo Hotspot sin datos móviles:** Basta con que uno de los teléfonos active el *Punto de acceso Wi-Fi / Compartir Internet* (incluso sin tarjeta SIM ni tarifa de datos) para formar una red local estándar. El motor de red en Rust detecta y prioriza automáticamente subredes de Hotspot en Android (`192.168.43.x`), iOS (`172.20.10.x`) y Windows (`192.168.137.x`).
- **Fricción cero para invitados vía QR:** Como el binario anfitrión sirve también la PWA estática completa desde memoria/disco en el mismo puerto local, los otros 3 jugadores pueden apuntar con su cámara al **Código QR** (con PIN de 4 dígitos) y entrar directamente desde Safari o Chrome en menos de un segundo, además de reconectarse al instante (`0ms`) tras desbloquear la pantalla del móvil gracias a `reconnectToken` y `Screen Wake Lock`.

### 1.2 Seguridad Anti-Trampas por Diseño (`projectPlayerView`)
Para evitar tanto hacer trampas inspeccionando el tráfico WebSocket como duplicar las reglas del Mus en dos lenguajes (TypeScript y Rust):
- Toda la verdad de la partida (`MatchState`) reside únicamente en el `HostMatchController` del dispositivo anfitrión.
- Ningún paquete de red transmite jamás el estado crudo: antes de enviar cualquier actualización por unicast al asiento `S` (`0..3`), el estado atraviesa obligatoriamente `projectPlayerView(state, S)` y `sanitizeEventsForSeat`, ocultando las cartas privadas de los otros 3 jugadores, el orden del mazo (`drawPile`), los descartes y las señas táctiles no cazadas hasta que llega legalmente la fase de descubrimiento (`HAND_SHOWDOWN`).

### 1.3 Identidad Artesanal («Anti-AI Design») y Ergonomía `100dvh` Mobile-First
Se ha huido deliberadamente de las plantillas genéricas generadas por IA (*glassmorphism*, degradados neón, lluvia de *pill badges* o dependencias externas):
- **Sistema material propio:** Paleta cálida y contrastada (WCAG AA/AAA) inspirada en tapete de paño verde tejido, madera de nogal, papel naipe marfil, latón envejecido, plata mate y cobre bruñido.
- **100 % autónomo en local:** Fuentes `.woff2` empaquetadas localmente (`Fraunces`, `Source Sans 3`, `IBM Plex Mono`), iconografía SVG artesanal propia, los **49 SVGs** vectoriales optimizados de la baraja española y síntesis acústica procedural mediante **Web Audio API** (barajado, corte, reparto, toque en madera y monedas sin archivos de audio externos).
- **Presupuesto espacial `100dvh` sin scroll:** En móvil vertical (`360×670` a `430×932`), la mesa activa ocupa exactamente el alto útil del viewport con `0px` de desplazamiento vertical u horizontal, objetivos táctiles mínimos de `44×44px` en la zona del pulgar y verificación geométrica automatizada con tolerancia `< 1px` frente a solapamientos.

### 1.4 Fidelidad al Reglamento Físico y Ritual Castizo
Más allá de calcular puntos, la mesa reproduce el ritmo y las costumbres reales de una partida presencial: barajeo criptográfico sin sesgo (`crypto.getRandomValues` + Fisher-Yates con *rejection sampling*), ritual físico del Postre, custodia real de monedillas sobre el paño y vocabulario tradicional castizo (inspirado en las peñas clásicas y el glosario de *Amigos del Mus de Tembleque*).

### 1.5 Modularidad Estricta y Código Libre de Monolitos
El repositorio aplica barreras mecánicas automatizadas: ningún archivo de código fuente (`.ts`, `.tsx`, `.rs`, `.mjs`) puede superar las **280 líneas efectivas**, TypeScript compila en modo ultra-estricto (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, cero `any`) y toda entrada/salida de red o IPC se valida en tiempo de ejecución con **Zod**.

---

## 2. Características del Juego y Ritual de Mesa

- **Modalidades y Tanteo Configurables:**
  - **8 Reyes** por defecto (`12` y `3` valen como Rey/Cerdo; `1` y `2` valen como **Pito**) o **4 Reyes** clásicos.
  - Partidas a **40 piedras** (8 amarracos de 5 piedras) o **30 piedras**, disputando la **vaca** al mejor de 3 juegos (a 2 juegos ganados) o al mejor de 5 juegos (a 3 juegos ganados).
  - Variantes tradicionales de sala (activas por defecto): **Mus corrido y sin señas** en la primera mano de cada vaca (sin adjudicar corona de Mano hasta el primer corte), **La Rebonita / Real Verdadera** (`7` de Bastos, `7` de Espadas, `7` de Copas y Sota de Oros batiendo a cualquier otra 31 incluso de Postre) y **El Perete** (`4-5-6-7`: quien la recibe canta *«¡Perete!»*, habla antes que nadie y, si se da Mus, el Mus es obligatorio permitiendo al resto descartar `0..4` cartas).
- **Mecánica Fiel de Turnos, Descartes y Lances:**
  - Consulta de **Mus por parejas** (`Pareja de la Mano -> Pareja del Postre`) en manos con Mano fijada, y rueda individual durante el *Mus corrido y sin señas*.
  - **Descarte simultáneo** sin esperas artificiales de turno, con vuelo inmediato de naipes al centro y reposición de Mano a Postre (reciclando descartes si se agota el mazo), además de reparto 1 a 1 boca abajo con volteo sincronizado al completarse las 4 manos.
  - Quien corta el Mus abre la palabra en **La Grande** siguiendo el orden natural desde su asiento, mientras que **La Chica** retoma el orden desde la Mano (`manoSeat`). Ante cualquier envite, reenvite u órdago responde siempre primero el rival elegible situado físicamente a la derecha de quien ha apostado.
  - Disputa completa de **La Grande**, **La Chica**, **Los Pares** y **El Juego** (o **Al Punto** cuando nadie alcanza 31, con soporte íntegro de Paso, Envido, Reenvido, Dejadas y Órdago), declaración automática paso a paso 1 a 1 de Pares y Juego, anuncios ceremoniales en el centro del paño y corte inmediato de juego al cantar **«¡Fuera!»**.
- **Custodia Física de Monedillas y Coreografía del Mazo:**
  - Las monedillas reposan físicamente sobre el paño fuera de las cajas de jugador en formaciones geométricas naturales: monedas de **Plata** (`5` tantos) en las sillas 1-2 y de **Cobre** (`1` tanto) en las sillas 3-4, pasando las de 5 a verse semitransparentes con borde discontinuo (retiradas) al entrar en **«Para salirse»** (cuando restan 5 o menos tantos). Las piedras de dejada se cobran en vivo sobre el tapete y las del recuento de lances se suman visualmente al pasar a la siguiente mano.
  - Animación del mazo físico en el Postre (barajado, corte en dos mitades por el jugador a su izquierda, reparto carta a carta en sentido antihorario y reposo a la izquierda de la Mano), con selector de velocidad en vivo (`Normal x1`, `Rápida x2`, `Apagadas`) y respeto automático a `prefers-reduced-motion`.
- **Señas Veraces y 5 Perfiles de CPUs (incl. `Profesional` y `Avanzada`):**
  - Modo **`PRESENCIAL_FISICO`** (para jugar mirándose en la misma mesa real) e interruptor **`DIGITAL_TACTIL`** (activado automáticamente al jugar 1 humano con 3 CPUs) con panel deslizable de las 9 señas tradicionales, prohibición reglamentaria de mentir en las señas (validación estricta contra las cartas de la mano) y botón de **Cazar seña** para los rivales.
  - Autorrelleno inteligente de asientos libres y modo Solitario con **5 perfiles de CPU**: **`Profesional`** (`EXTREMA`, asignada por defecto cuando es pareja de un jugador humano; entrenada evolutivamente en el Gran Coliseo Estocástico sobre `371 616` vacas con **1775.6 Elo** y un **76.07 % de victorias** medias), **`Avanzada`** (`OPTIMA`, asignada por defecto en parejas formadas por CPUs; **1697.9 Elo**), **`Formal`** (`ESTANDAR`), **`Piedrera`** (`PRUDENTE`) y **`Bravucona`** (`FAROLERO`).
  - **Reglamento interactivo integrado** accesible desde inicio, sala y mesa activa.

### Perfiles de CPU Disponibles

| Nombre en Mesa | Clave de Motor | Comportamiento y Personalidad |
| :--- | :--- | :--- |
| **CPU · Profesional** *(por defecto como pareja de humano)* | `EXTREMA` | **5.ª CPU de élite (`1775.6` Elo):** entrenada mediante optimización evolutiva `Sep-CEM` Minimax-CVaR en el Gran Coliseo Estocástico (`371 616` vacas sobre las $2^7 = 128$ variantes de reglamento, batiendo en el **62.86 %** de las vacas a `OPTIMA` y en el **76.07 %** al conjunto rival). Combina programación dinámica exacta del tanteo $W_{40}/W_{30}$, supervivencia secuencial en el orden de cobro (`Grande -> Chica -> Pares -> Juego/Punto`), equidad combinatoria condicionada a señas cazadas $\mathcal{H}(S)$, perfilado bayesiano en vivo de rivales y compañero (`PublicTableMemory`), *Mus Negro*, silencio estratégico de Mano y emisión/caza veraz de señas. |
| **CPU · Avanzada** *(por defecto en parejas CPU)* | `OPTIMA` | **Motor combinatorio y probabilístico (`1697.9` Elo):** evalúa las 15 combinaciones posibles de descarte maximizando el valor esperado (*EV*) tras el robo, filtra las manos rivales según declaraciones y descartes, lee las señas de su pareja, gestiona el tanteo global (*«Para salirse»*) y delega la defensa en su compañero cuando lleva jugada débil. |
| **CPU · Formal** | `ESTANDAR` | Jugador clásico y equilibrado de bar sin sesgos artificiales: corta el Mus con manos ligadas (`31`, `32`, `Duples`, `Medias`), conserva Reyes y parejas al descartar y envida de forma proporcional a la fuerza real de sus cartas. |
| **CPU · Piedrera** | `PRUDENTE` | Jugador conservador que va *piedra a piedra*: penaliza el riesgo al evaluar su mano, no tira faroles, rehúye los reenvidos dudosos y prefiere amarrar tantos seguros antes que comprometer el juego. |
| **CPU · Bravucona** | `FAROLERO` | Jugador agresivo y echado para adelante: corta el Mus a la mínima oportunidad para intimidar, infla la valoración de su mano, mete envites de farol sin llevar jugada y busca el *Órdago* con frecuencia. |

---

## 3. Stack Tecnológico

| Capa | Tecnologías Principales | Propósito en Musete |
| :--- | :--- | :--- |
| **Motor de Dominio** (`@musete/mus-engine`) | TypeScript 5.7 (ESM puro, **0 dependencias externas**) | Máquina de estados determinista del Mus, evaluadores de lances, barajeo criptográfico y motores de decisión de CPUs. |
| **Protocolo y Seguridad** (`@musete/shared-protocol`) | TypeScript 5.7, `Zod` 3.24 | Contratos tipados Cliente/Host, validación de mensajes en frontera, interfaz `NetworkTransport` y proyector anti-trampas `projectPlayerView`. |
| **Interfaz y PWA** (`@musete/client-ui`) | React 19, Vite 6, TailwindCSS v4, `motion` 12 (`motion/react`), `Zustand` 5, `qrcode`, Web Audio API, Service Worker | Interfaz artesanal responsive (`100dvh`), adaptadores `TauriPlatformAdapter` / `WebPlatformAdapter`, controlador de partida Host y soporte PWA 100 % offline. |
| **Backend Nativo y Red** (`src-tauri`) | Rust (Edición 2021), **Tauri v2**, `tokio`, `axum` 0.8 (HTTP + WebSocket), `tower-http`, `mdns-sd` 0.13, `local-ip-address` | Contenedor nativo ligero para Escritorio y Móvil, servidor estático LAN/Hotspot, enrutamiento WebSocket unicast y anuncio/escaneo mDNS local. |
| **Calidad, Gobernanza y QA** | `pnpm` 9 Workspaces, ESLint 9 (`typescript-eslint` 8), Vitest 2 + Testing Library, Playwright 1.49, Cargo Test, SVGO | Verificación de límites de archivo (`<= 280` líneas), auditor estático Anti-IA, tests unitarios/estadísticos de motor, tests de red en Rust y auditoría geométrica multi-viewport. |

---

## 4. Arquitectura del Monorepo y Gobernanza

El proyecto se estructura como un monorepo gestionado con `pnpm` workspaces y una separación estricta de responsabilidades donde las reglas del juego residen en un único lugar:

```mermaid
flowchart TD
    subgraph Monorepo["Monorepo Musete (pnpm + Cargo)"]
        Engine["@musete/mus-engine (TS puro, 0 deps)"]
        Protocol["@musete/shared-protocol (Zod + projectPlayerView)"]
        ClientUI["@musete/client-ui (React 19 + Tailwind v4 + motion + Zustand)"]
        TauriRust["src-tauri (Rust: Tauri v2 + Axum HTTP/WS + mdns-sd)"]
    end

    Protocol --> Engine
    ClientUI --> Protocol
    ClientUI --> Engine
    TauriRust -. "Incrusta dist/ + Puente IPC" .-> ClientUI
```

### Estructura de Directorios

```text
Musete/
├── apps/
│   └── client-ui/             # Frontend React 19, PWA offline, HostMatchController y tests visuales
│       ├── public/            # 49 SVGs de baraja española (/cards), fuentes .woff2 (/fonts) y sw.js
│       └── src/               # Componentes artesanales, layouts 100dvh, coreografía, audio y stores
├── packages/
│   ├── mus-engine/            # Motor puro y determinista del Mus + 5 CPUs (incl. Profesional/EXTREMA y Avanzada/OPTIMA)
│   └── shared-protocol/       # Esquemas Zod, contratos WebSocket/IPC y barrera projectPlayerView
├── src-tauri/                 # Backend nativo Rust (Tauri v2, servidor LAN Axum, mDNS, Android/iOS)
│   ├── capabilities/          # Permisos Tauri v2 para escritorio (default.json) y móvil (mobile.json)
│   ├── gen/android/           # Proyecto Gradle Android completo (LAN cleartext, Multicast, WakeLock y BuildTask)
│   ├── Info.ios.plist         # Permisos de Red Local y Bonjour (_musete._tcp) para iOS 14+
│   └── src/                   # Comandos IPC, hub WebSocket unicast, mDNS e inspección de interfaces IP
├── scripts/                   # Gobernanza (<= 280 líneas, Anti-IA, packaging, build:android) y Gran Coliseo (cpu-arena/)
└── docs/                      # Arquitectura, máquina de estados, ADRs (001-005), sistema de diseño y registro de tareas
```

---

## 5. Requisitos Previos

### Comunes (Web y Todas las Plataformas)
- **Node.js** `>= 20.0.0`
- **pnpm** `9.15.4` (recomendado activarlo mediante Corepack incluido en Node.js: `corepack enable`)

### Adicionales para Compilación Nativa (Escritorio y Móvil con Tauri v2)
- **Rust y Cargo** estables instalados vía [rustup](https://rustup.rs/).
- Dependencias nativas según el sistema operativo anfitrión:
  - **Windows:** *Microsoft C++ Build Tools* (Visual Studio 2022 Build Tools con carga de trabajo «Desarrollo para el escritorio con C++») y *WebView2 Runtime* (preinstalado en Windows 10/11).
  - **macOS:** *Xcode Command Line Tools* (`xcode-select --install`).
  - **Linux (Debian/Ubuntu y derivados):**
    ```bash
    sudo apt update && sudo apt install -y \
      libwebkit2gtk-4.1-dev build-essential curl wget file \
      libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev patchelf
    ```
  - **Android:** **JDK 17** (por ejemplo *Microsoft OpenJDK 17*) y *Android SDK / NDK* (ya sea mediante *Android Studio* o únicamente con las *Android Command-Line Tools*: `platform-tools`, `platforms;android-34`, `platforms;android-36`, `build-tools;34.0.0` y `ndk;26.3.11579264`) en `JAVA_HOME`, `ANDROID_HOME` y `NDK_HOME`.
  - **iOS (requiere macOS):** *Xcode* completo (App Store), *Xcode Command Line Tools* y *CocoaPods* (`brew install cocoapods`).

---

## 6. Instalación y Desarrollo Local

1. **Clonar el repositorio e instalar dependencias del monorepo:**
   ```bash
   git clone <URL_DEL_REPOSITORIO>
   cd Musete
   corepack enable
   pnpm install
   ```

2. **Modo desarrollo Web / PWA (para trabajar rápido en interfaz o jugar en Solitario):**
   ```bash
   pnpm --filter @musete/client-ui dev
   ```
   Abre `http://localhost:5173` en el navegador (expuesto también en la red local gracias a `host: true`).

3. **Modo desarrollo Nativo con Tauri v2 (habilita crear salas LAN/Hotspot y mDNS en vivo):**
   ```bash
   pnpm dlx @tauri-apps/cli dev
   ```
   *(O bien `cargo tauri dev` si tienes instalado globalmente `tauri-cli` con `cargo install tauri-cli@^2.0.0`).*

---

## 7. Cómo Compilar (Build) por Plataforma

### 7.1 Web / PWA Estática Offline

Genera la aplicación web optimizada lista para alojar en cualquier servidor estático (GitHub Pages, Cloudflare Pages, Netlify, Nginx) con soporte **PWA instalable y 100 % offline** (precacheando fuentes `.woff2` y las 49 cartas SVG):

```bash
pnpm run build:web
```

- **Salida generada:** `apps/client-ui/dist/`
- **Previsualizar el build de producción en red local (`:4173`):**
  ```bash
  pnpm --filter @musete/client-ui preview
  ```
> **Nota de arquitectura:** La versión Web pura permite jugar en **Modo Solitario contra CPUs** offline o **unirse como cliente** a una sala LAN existente. Para actuar como **Anfitrión (Host)** que abre un servidor local Wi-Fi/Hotspot y genera el QR para otros dispositivos, utiliza cualquiera de las compilaciones nativas (Escritorio o Móvil).

---

### 7.2 Escritorio — Windows (`.exe` autónomo, NSIS y MSI)

En un equipo Windows tienes dos formas de compilar la aplicación:

#### Opción A: Ejecutable autónomo rápido (`musete.exe` portable)
Compila el frontend web y enlaza el binario nativo en modo `release` con la *feature* `custom-protocol` activada por defecto (incrustando dentro del propio `.exe` el HTML/JS/CSS, las fuentes locales y las 49 cartas SVG tanto para la ventana nativa como para el servidor LAN `axum` de invitados QR):

```bash
pnpm run build:desktop
```
- **Binario portable resultante:** `src-tauri/target/release/musete.exe`

#### Opción B: Instaladores oficiales de Windows (`.exe` NSIS y `.msi` WiX)
Ejecuta el empaquetador completo de Tauri v2, que invoca automáticamente `beforeBuildCommand` y empaqueta los recursos declarados en `src-tauri/tauri.conf.json`:

```bash
pnpm dlx @tauri-apps/cli build
```
- **Instaladores generados:**
  - `src-tauri/target/release/bundle/nsis/Musete_0.1.0_x64-setup.exe`
  - `src-tauri/target/release/bundle/msi/Musete_0.1.0_x64_en-US.msi`

---

### 7.3 Escritorio — macOS (`.app`, `.dmg` y Universal Binary)

Ejecutar desde un equipo con **macOS** y *Xcode Command Line Tools*:

1. **Compilar para la arquitectura nativa del Mac actual (Apple Silicon `aarch64` o Intel `x86_64`):**
   ```bash
   pnpm dlx @tauri-apps/cli build
   ```

2. **Compilar un Binario Universal (compatible simultáneamente con Apple Silicon M1/M2/M3/M4 e Intel):**
   ```bash
   rustup target add aarch64-apple-darwin x86_64-apple-darwin
   pnpm dlx @tauri-apps/cli build --target universal-apple-darwin
   ```

- **Artefactos generados:**
  - `src-tauri/target/<target>/release/bundle/macos/Musete.app`
  - `src-tauri/target/<target>/release/bundle/dmg/Musete_0.1.0_<arch>.dmg`

---

### 7.4 Escritorio — Linux (`.deb`, `.rpm` y `.AppImage`)

Ejecutar desde una distribución Linux con las librerías de sistema de WebKitGTK 4.1 instaladas (ver [Requisitos Previos](#5-requisitos-previos)):

```bash
pnpm dlx @tauri-apps/cli build
```

- **Paquetes generados:**
  - `src-tauri/target/release/bundle/deb/musete_0.1.0_amd64.deb`
  - `src-tauri/target/release/bundle/rpm/musete-0.1.0-1.x86_64.rpm`
  - `src-tauri/target/release/bundle/appimage/Musete_0.1.0_amd64.AppImage`

*(También puedes compilar únicamente el binario nativo sin empaquetadores ejecutando `pnpm run build:desktop`, obteniendo `src-tauri/target/release/musete`).*

---

### 7.5 Móvil — Android (`.apk` y `.aab` para Google Play)

El repositorio incluye ya generado y preconfigurado todo el proyecto Gradle en `src-tauri/gen/android/` junto con las *capabilities* móviles (`src-tauri/capabilities/mobile.json`):
- `AndroidManifest.xml` con todos los permisos requeridos para partidas locales sin Internet (`INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE`, `CHANGE_WIFI_MULTICAST_STATE` para mDNS, `WAKE_LOCK` y `android:usesCleartextTraffic="true"` para WebSockets LAN) y sin `LEANBACK_LAUNCHER` para evitar requisitos de Android TV en Play Store.
- `BuildTask.kt` adaptado para copiar automáticamente la librería nativa `libmusete_lib.so` a `jniLibs/` en Windows sin exigir privilegios de administrador ni *Modo Desarrollador* para enlaces simbólicos (*symlinks*).
- `app/build.gradle.kts` configurado con `targetSdk = 35`, `compileSdk = 36`, `ndk { debugSymbolLevel = "FULL" }` y soporte automático de firma de producción mediante `src-tauri/gen/android/keystore.properties` (con respaldo a firma `debug` si aún no se ha generado el keystore local).

> **Importante:** No necesitas ejecutar `tauri android init` (hacerlo sobrescribiría la configuración de `AndroidManifest.xml`, `build.gradle.kts` y `BuildTask.kt`).

1. **Añadir los *targets* de compilación cruzada de Rust para Android (solo la primera vez):**
   ```bash
   rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
   ```

2. **Generar la clave de firma de subida para Google Play (`upload-keystore.jks`, solo la primera vez):**
   ```bash
   pnpm run android:keystore
   ```
   Crea `src-tauri/gen/android/upload-keystore.jks` y `src-tauri/gen/android/keystore.properties` (ambos excluidos de Git en `.gitignore`). Haz una copia de seguridad segura de ambos archivos fuera del ordenador.

3. **Compilar el paquete oficial `.aab` (Android App Bundle) firmado para Google Play Console:**
   ```bash
   pnpm run build:android-aab
   ```
   - **AAB firmado listo para subir a Google Play Console:**
     `src-tauri/gen/android/app/build/outputs/bundle/arm64Release/app-arm64-release.aab`
   - *(Si solo has cambiado iconos o recursos Android y no has tocado código Rust/Web, puedes reempaquetar rápido añadiendo `-- --skip-rust`).*

4. **Compilar el `.apk` firmado para instalar directamente en teléfonos (`arm64-v8a`):**
   ```bash
   pnpm run build:android
   ```
   - **APK firmado listo para instalar:**
     `src-tauri/gen/android/app/build/outputs/apk/arm64/release/app-arm64-release.apk`

5. **Ejecutar en dispositivo físico o emulador en modo desarrollo:**
   ```bash
   pnpm exec tauri android dev
   ```

---

### 7.6 Móvil — iOS (`.ipa` y Xcode)

La compilación para iPhone y iPad requiere **macOS** con **Xcode** y **CocoaPods**:

1. **Añadir los *targets* de Rust para iOS:**
   ```bash
   rustup target add aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim
   ```

2. **Inicializar el proyecto Xcode de Tauri Mobile:**
   ```bash
   pnpm dlx @tauri-apps/cli ios init
   ```
   > **Importante (Permisos de Red Local en iOS 14+):** El repositorio incluye `src-tauri/Info.ios.plist` con las claves obligatorias `NSLocalNetworkUsageDescription`, `NSBonjourServices` (`_musete._tcp`) y `NSAllowsLocalNetworking`. Asegúrate de que dichas claves estén presentes en el `Info.plist` del proyecto generado en `src-tauri/gen/apple/` antes de firmar y desplegar, para que iOS permita abrir el servidor LAN/Hotspot y descubrir mesas por Bonjour.

3. **Probar en el Simulador de iOS o en un iPhone conectado por cable:**
   ```bash
   pnpm dlx @tauri-apps/cli ios dev
   ```

4. **Generar el archivo `.ipa` de distribución (requiere cuenta de Apple Developer configurada en Xcode):**
   ```bash
   pnpm dlx @tauri-apps/cli ios build
   ```
   - **Salida IPA:** `src-tauri/gen/apple/build/arm64/Musete.ipa`

---

### 7.7 Generación Automatizada de Iconos Multiplataforma y Activos de Play Store

Todos los iconos de la aplicación (Android, iOS, Escritorio y Web/PWA), el banner promocional (*Feature Graphic*) y las capturas de pantalla de alta resolución para Google Play se generan de forma 100 % programática y reproducible mediante **Playwright** a partir del propio código del proyecto:

- **Scripts responsables (`scripts/`):**
  - `scripts/play-store-branding-templates.mjs` — Define las plantillas HTML/CSS del icono (versión móvil a sangre y versión escritorio/web con borde amarillo de tapete redondeado), del *Feature Graphic* (`1024×500`), del empaquetador binario `.ico` y de los textos de la ficha (`PLAY_STORE_FICHA_ES.md`).
  - `scripts/play-store-icon-exporter.mjs` — Renderiza el lienzo maestro y exporta automáticamente:
    - **Móvil (sin borde exterior):** `.artifacts/play-store/icon-512x512.png`, `src-tauri/gen/android/app/src/main/res/mipmap-{mdpi..xxxhdpi}/ic_launcher*.png` (incluyendo `ic_launcher_foreground.png` adaptativo con fondo transparente) y los 18 tamaños `src-tauri/icons/ios/AppIcon-*.png`.
    - **Escritorio y Miniatura Web (con borde amarillo redondeado):** `src-tauri/icons/{icon.png,icon.ico,128x128*,32x32.png,Square*Logo.png,StoreLogo.png}` y `apps/client-ui/public/{icon-512.png,icon-192.png,favicon.ico}`.
  - `scripts/play-store-match-scenarios.mjs` — Construye instantáneas deterministas con semillas, manos, posiciones de mazo y formaciones de monedas distintas para cada captura de mesa con los 4 jugadores humanos (*Carlos*, *Laura*, *Paloma* y *Jimena*).
  - `scripts/generate-play-store-assets.mjs` — Orquestador principal de Playwright.

- **Comandos de generación:**
  ```bash
  # Asegúrate primero de tener compilado el frontend web:
  pnpm run build:web

  # 1. Generar TODO (iconos multiplataforma + Feature Graphic + 7 capturas móvil 1080x1920 + 7 tablet 2560x1600):
  pnpm run playstore:assets

  # 2. Regenerar SOLO los iconos multiplataforma (Android/iOS/Desktop/Web) y el Feature Graphic (1024x500):
  node scripts/generate-play-store-assets.mjs --only-brand

  # 3. Regenerar SOLO las capturas de mesa activa (04 a 07 en móvil y tablet):
  node scripts/generate-play-store-assets.mjs --only-table
  ```
- **Política de Privacidad Estática (GitHub Pages):**
  - El archivo `docs/privacy/index.html` se publica automáticamente en `https://doblec.github.io/Musete/` mediante el workflow `.github/workflows/deploy-pages.yml`.

---

## 8. Verificación, Gobernanza y Pruebas

El proyecto cuenta con una batería completa de puertas de calidad automatizadas desde la raíz del monorepo:

```bash
# 1. Gobernanza arquitectónica: límite duro <= 280 líneas efectivas por archivo,
#    ESLint estricto (cero any), validación de empaquetado Desktop/Mobile/PWA
#    y auditor estático Anti-IA / terminología castiza:
pnpm run check:governance

# 2. Comprobación estricta de tipos TypeScript en todos los paquetes:
pnpm run typecheck

# 3. Suite de tests unitarios, de integración y estadísticos (Vitest):
pnpm test

# 4. Tests unitarios y de integración nativa en Rust (servidor HTTP/WS Axum + mDNS):
cargo test --manifest-path src-tauri/Cargo.toml

# 5. Auditoría visual y geométrica E2E con Playwright en 5 viewports
#    (360x780, 390x844, 412x915, 844x390, 1280x800 + rotación de las 4 sillas):
pnpm run test:visual
```

---

## 9. Documentación Técnica y Wiki Oficial

El reglamento formalizado, la guía estratégica en 5 volúmenes y el tratado empírico del Gran Coliseo Estocástico están publicados en la **[Wiki Oficial de Musete en GitHub](https://github.com/DobleC/Musete/wiki)**:

- **[Sección 1 · Reglamento y Especificación del Mus](https://github.com/DobleC/Musete/wiki/1.-Reglamento-y-Especificacion-del-Mus)** — Especificación formal y matemática del reglamento del Mus implementado en `@musete/mus-engine`.
- **[Sección 2 · Guía Maestra y Atlas Táctico del Mus Óptimo](https://github.com/DobleC/Musete/wiki/2.0-Guia-Maestra-y-15-Reglas-de-Mesa)** — Obra estratégica cuantitativa en 5 volúmenes ([Índice y 15 Reglas](https://github.com/DobleC/Musete/wiki/2.0-Guia-Maestra-y-15-Reglas-de-Mesa), [Tomo I: Corte, Descarte y Mazo](https://github.com/DobleC/Musete/wiki/2.1-Tomo-I-Corte-Descarte-y-Mazo), [Tomo II: Sinergia y Señas](https://github.com/DobleC/Musete/wiki/2.2-Tomo-II-Sinergia-de-Pareja-y-Senas), [Tomo III: Ataque, Defensa y Lectura](https://github.com/DobleC/Musete/wiki/2.3-Tomo-III-Ataque-Defensa-y-Lectura-Rival) y [Tomo IV: Final de Juego y Para Salirse](https://github.com/DobleC/Musete/wiki/2.4-Tomo-IV-Final-de-Juego-y-Para-Salirse)).
- **[Sección 3 · Tratado Empírico y Gran Coliseo (`EXTREMA`)](https://github.com/DobleC/Musete/wiki/3.-Analisis-Estrategico-y-Gran-Coliseo-EXTREMA)** — Estudio de teoría de juegos de información imperfecta sobre `EXTREMA` (`CPU · Profesional`, `1775.6` Elo) y las `371 616` vacas simuladas, junto al [Anexo de Artefactos y Datasets JSON (`data/`)](https://github.com/DobleC/Musete/wiki/Anexo-Artefactos-de-Entrenamiento-y-Datos-JSON).

Para profundizar en las decisiones de ingeniería y el sistema de diseño del repositorio, consulta la documentación interna en [`docs/`](./docs):

- [`AGENTS.md`](./AGENTS.md) — Constitución de arquitectura, modularidad y estándares del repositorio.
- [`docs/architecture/SYSTEM_DESIGN.md`](./docs/architecture/SYSTEM_DESIGN.md) — Diseño del sistema, patrón `PlatformAdapter` y proyector anti-trampas `projectPlayerView`.
- [`docs/architecture/STATE_MACHINE_MUS.md`](./docs/architecture/STATE_MACHINE_MUS.md) — Máquina de estados finitos de manos, envites, órdagos y liquidación.
- [`docs/architecture/LAN_HOTSPOT_PLAYBOOK.md`](./docs/architecture/LAN_HOTSPOT_PLAYBOOK.md) — Guía operativa y técnica de subredes en modo Hotspot sin Internet.
- [`docs/ui-audit/DESIGN_SYSTEM_MUSETE.md`](./docs/ui-audit/DESIGN_SYSTEM_MUSETE.md) — Tokens visuales congelados, tipografía offline y anatomía espacial `100dvh`.
- [`docs/adr/`](./docs/adr) — *Architecture Decision Records* (`ADR-001` a `ADR-005`: elección de stack, reductor puro, Host autoridad con relay Rust, transporte LAN/Hotspot y señas presenciales vs. táctiles).

---

## 10. Créditos, Atribuciones y Licencia

### Créditos y Atribuciones
- **Baraja Española Vectorial (`apps/client-ui/public/cards/`):** Las ilustraciones vectoriales de los 49 naipes están basadas en el proyecto **[Baraja Española Vector](https://www.deviantart.com/electrolex/art/Baraja-Espanola-Vector-(Alpha-X1-Draft)-849333154)** de **electrolex**.
- **Vocabulario y Léxico de Mesa:** El glosario de jugadas tradicionales está inspirado en la recopilación de *Amigos del Mus de Tembleque*.

### Licencia (`LICENSE`)
El código fuente de **Musete** se distribuye bajo licencia **GNU Affero General Public License v3.0 (`AGPL-3.0`) con Cláusula Adicional de Exclusividad en Tiendas de Aplicaciones y Uso Comercial (`Commons Clause`)**. Consulta el archivo [`LICENSE`](./LICENSE) en la raíz del repositorio para conocer los términos completos:
- **Copyleft obligatorio:** Cualquier obra derivada, modificación o redistribución del código fuente debe mantenerse libre y publicarse bajo los mismos términos de código abierto.
- **Exclusividad en tiendas oficiales y plataformas de PC/móvil:** Queda prohibida la publicación, distribución o venta de compilaciones o paquetes de la aplicación (con o sin modificaciones) en tiendas de aplicaciones y plataformas de videojuegos (*Steam*, *Epic Games Store*, *GOG*, *itch.io*, *Microsoft Store*, *Mac App Store*, *Google Play Store*, *Apple App Store*, *Amazon Appstore* u otras plataformas equivalentes de PC, móvil o consola) por parte de terceros sin autorización escrita del autor original, quien retiene dicho derecho en exclusiva.
