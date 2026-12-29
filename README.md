# Musete

![Musete — Juego de Mus tradicional local-first](./docs/assets/banner-musete.png)

**Juego de Mus tradicional multiplataforma, *local-first* y 100 % offline (Web PWA + Tauri v2).**

Organiza una partida de Mus de 4 jugadores en cualquier sitio —un bar, una casa rural o sin cobertura móvil— con un anfitrión nativo y entrada instantánea por **Código QR** desde el navegador del resto de teléfonos (sin instalar nada), o juega en solitario contra **CPUs** locales.

[**Jugar ahora (Web PWA)**](https://doblec.github.io/Musete/) · [**Descargas (Releases)**](https://github.com/DobleC/Musete/releases) · [**Wiki y Guía Estratégica**](https://github.com/DobleC/Musete/wiki) · [**Guía de Compilación (`BUILDING.md`)**](./docs/BUILDING.md) · [**Política de Privacidad**](https://doblec.github.io/Musete/privacy/)

---

## Estado por Plataforma [![Última versión](https://img.shields.io/github/v/release/DobleC/Musete?label=versi%C3%B3n&color=D49A3A)](https://github.com/DobleC/Musete/releases/latest)

| Plataforma | Rol Soportado | Estado |
| :--- | :--- | :--- |
| **Web / PWA** | Solitario vs CPUs · Invitado QR en sala LAN | **En producción** ([Web](https://doblec.github.io/Musete/)) |
| **Windows** | Anfitrión LAN/Hotspot (`.exe` / NSIS / MSI) · Solitario | **Compilado y verificado** |
| **Android** | Anfitrión LAN/Hotspot (`.apk` / `.aab` API 36) · Solitario | **Compilado y verificado** |
| **macOS** | Anfitrión LAN/Hotspot (`.dmg` Universal) · Solitario | **Compilado en GitHub Actions** |
| **Linux** | Anfitrión LAN/Hotspot (`.AppImage`) · Solitario | **Compilado en GitHub Actions** |
| **iOS** | Anfitrión LAN/Hotspot (`.ipa` + `Info.ios.plist`) | Sin compilar *(requiere macOS)* |

---

## Características Principales

### Conectividad *Local-First* sin Internet y Seguridad Anti-Trampas
- **Servidor embebido en Rust (`axum`, puerto `6498`):** El anfitrión sirve la PWA completa (caché en RAM + `gzip`) y el Hub WebSocket unicast en la red local, con autodescubrimiento continuo híbrido (**mDNS/Bonjour `_musete._tcp.local.`** + sonda HTTP `/api/health` en la subred `/24`).
- **Modo Hotspot sin datos móviles:** Detecta y prioriza subredes de Punto de Acceso en Android (`192.168.43.x`), iOS (`172.20.10.x`) y Windows (`192.168.137.x`), reteniendo `WifiLock`, `MulticastLock` y `PARTIAL_WAKE_LOCK` en Android únicamente mientras hay una sala anfitriona activa.
- **Invitados por Código QR sin fricción:** Acceso desde Safari o Chrome con PIN de 4 dígitos, QR de reconexión disponible también durante la partida activa, `reconnectToken` (128 bits CSPRNG) y `Screen Wake Lock`.
- **Anti-trampas por diseño (`projectPlayerView`):** Toda la verdad de la partida (`MatchState`) vive en el `HostMatchController` del anfitrión. Cada actualización unicast al asiento `S` se proyecta y sanea antes de salir por red, ocultando cartas rivales, mazo, descartes y señas no cazadas hasta `HAND_SHOWDOWN`.

### Fidelidad al Reglamento y Ritual de Mesa
- **Modalidades y variantes configurables:** **8 Reyes** por defecto (`12`/`3` como Rey/Cerdo y `1`/`2` como **Pito**) o **4 Reyes**; partidas a **40** o **30 piedras** y vaca al mejor de **3** o **5 juegos** (con continuación indefinida de vacas en la misma sala). Activas por defecto: **Mus corrido y sin señas** en la primera mano de cada vaca, **La Rebonita / Real Verdadera** (`7B+7E+7C+10O`) y **El Perete** (`4-5-6-7`).
- **Ritmo físico y barajeo sin sesgo:** **CSPRNG ChaCha8 de 256 bits** (`crypto.getRandomValues` + Fisher-Yates con *rejection sampling*), consulta de **Mus por parejas**, **descarte simultáneo**, apertura de **La Grande** por quien corta el Mus, respuesta defensiva empezando por la derecha del apostador, declaración paso a paso de Pares y Juego, y corte inmediato al cantar **«¡Fuera!»**.
- **Identidad artesanal `100dvh` sin scroll:** Paleta de paño verde, nogal, papel naipe, latón, plata y cobre; fuentes `.woff2` locales, 49 SVGs vectoriales de baraja española (41 reglamentarios precacheados en PWA), síntesis acústica procedural con **Web Audio API**, custodia física de monedillas sobre el paño y selector global de velocidad (`Lento`, `Normal`, `Rápido`).
- **Señas veraces y reglamento integrado:** Modo **`PRESENCIAL_FISICO`** o **`DIGITAL_TACTIL`** (automático con 1 humano + 3 CPUs), validación estricta contra la mano (prohibido mentir), botón de **Cazar seña** (ventana de 5 s), espera de la CPU compañera al humano en `SPEAK_MUS` y **reglamento interactivo de 11 capítulos**.

<p align="center">
  <img src="./docs/assets/screenshot-lobby-qr.png" alt="Sala de espera con Código QR y parejas" width="260" />
  &nbsp;&nbsp;
  <img src="./docs/assets/screenshot-table-mobile.png" alt="Mesa activa móvil 100dvh con envite a La Grande y monedillas" width="260" />
</p>

---

## Perfiles de CPU Disponibles

| Nombre en Mesa | Clave | Comportamiento y Personalidad |
| :--- | :--- | :--- |
| **CPU · Profesional** *(por defecto)* | `EXTREMA` | **CPU de élite (`1775.6` Elo):** entrenada con `Sep-CEM` Minimax-CVaR en el Gran Coliseo Estocástico (`371 616` vacas sobre las $2^7 = 128$ variantes de reglamento; **62.86 %** frente a `OPTIMA` y **76.07 %** global). Combina DP exacta $W_{40}/W_{30}$, supervivencia secuencial de cobro, equidad condicionada a señas cazadas, memoria bayesiana en vivo (`PublicTableMemory`), *Mus Negro*, silencio estratégico de Mano y emisión/caza veraz de señas. |
| **CPU · Avanzada** | `OPTIMA` | **Motor combinatorio (`1697.9` Elo):** evalúa los 15 descartes maximizando *EV*, filtra manos rivales por declaraciones y descartes, lee señas de su pareja y gestiona el tanteo (*«Para salirse»*). |
| **CPU · Formal** | `ESTANDAR` | Jugador clásico y equilibrado: corta el Mus con manos ligadas (`31`, `32`, `Duples`, `Medias`), conserva Reyes/parejas y envida según la fuerza real de su mano. |
| **CPU · Piedrera** | `PRUDENTE` | Jugador conservador: penaliza el riesgo, evita faroles y reenvidos dudosos y prioriza amarrar piedras seguras. |
| **CPU · Bravucona** | `FAROLERO` | Jugador agresivo: corta pronto para presionar, infla la valoración de su mano, mete faroles y busca el *Órdago* con frecuencia. |

---

## Arquitectura y Stack Tecnológico

El monorepo (`pnpm` workspaces + Cargo) mantiene las reglas del Mus en un único motor puro sin dependencias de UI ni red, con barreras mecánicas de gobernanza (`<= 280` líneas efectivas por archivo, TypeScript ultra-estricto sin `any` y validación `Zod` en toda frontera de red/IPC):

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

| Capa | Tecnologías Principales |
| :--- | :--- |
| **`packages/mus-engine`** | TypeScript 5.7 ESM puro (0 dependencias): máquina de estados, evaluadores, ChaCha8 256-bit y 5 CPUs. |
| **`packages/shared-protocol`** | TypeScript 5.7, `Zod` 3.24: esquemas cliente/host, `NetworkTransport` y `projectPlayerView`. |
| **`apps/client-ui`** | React 19, Vite 6, TailwindCSS v4, `motion` 12, `Zustand` 5, `qrcode`, Web Audio API y Service Worker PWA. |
| **`src-tauri`** | Rust 2021, **Tauri v2**, `tokio`, `axum` 0.8 (HTTP + WS), `flate2` (gzip), `mdns-sd` 0.13, `local-ip-address` 0.6. |
| **QA y Gobernanza** | `pnpm` 9, ESLint 9, Vitest 2 + Testing Library, Playwright 1.49, Cargo Test, SVGO. |

---

## Inicio Rápido para Desarrolladores

Requiere **Node.js `>= 20`** y **pnpm `9.15.4`** (`corepack enable`), más **Rust/Cargo** para compilar con Tauri v2.

```bash
git clone https://github.com/DobleC/Musete.git
cd Musete
corepack enable
pnpm install

# Desarrollo Web / PWA (http://localhost:5173):
pnpm --filter @musete/client-ui dev

# Desarrollo Nativo Tauri v2 (habilita salas LAN/Hotspot y mDNS):
pnpm exec tauri dev
```

### Comandos Principales

```bash
pnpm run build:web           # Build Web/PWA offline (apps/client-ui/dist/, preview en :6498)
pnpm run build:desktop       # Ejecutable nativo portable (Windows: musete.exe)
pnpm run build:android       # APK firmado arm64-v8a (API 36)
pnpm run build:android-aab   # AAB firmado para Google Play Console
pnpm run check:governance    # Límites <= 280 líneas + ESLint + empaquetado + auditor Anti-IA
pnpm run typecheck           # TypeScript estricto en todo el monorepo
pnpm test                    # Tests unitarios y de integración (Vitest)
```

Consulta [**`docs/BUILDING.md`**](./docs/BUILDING.md) para la guía completa de requisitos por sistema operativo, firma de Android (`keystore`), compilación en macOS/Linux/iOS, generación de activos con Playwright (`playstore:assets`) y pruebas E2E/Rust.

---

## Documentación Técnica y Wiki Oficial

El reglamento formalizado, la guía estratégica en 5 volúmenes y el tratado empírico del Gran Coliseo Estocástico están publicados en la **[Wiki Oficial de Musete](https://github.com/DobleC/Musete/wiki)**:

- **[Sección 1 · Reglamento y Especificación del Mus](https://github.com/DobleC/Musete/wiki/1.-Reglamento-y-Especificacion-del-Mus)**
- **[Sección 2 · Guía Maestra y Atlas Táctico del Mus Óptimo](https://github.com/DobleC/Musete/wiki/2.0-Guia-Maestra-y-15-Reglas-de-Mesa)** ([15 Reglas](https://github.com/DobleC/Musete/wiki/2.0-Guia-Maestra-y-15-Reglas-de-Mesa) · [Tomo I](https://github.com/DobleC/Musete/wiki/2.1-Tomo-I-Corte-Descarte-y-Mazo) · [Tomo II](https://github.com/DobleC/Musete/wiki/2.2-Tomo-II-Sinergia-de-Pareja-y-Senas) · [Tomo III](https://github.com/DobleC/Musete/wiki/2.3-Tomo-III-Ataque-Defensa-y-Lectura-Rival) · [Tomo IV](https://github.com/DobleC/Musete/wiki/2.4-Tomo-IV-Final-de-Juego-y-Para-Salirse))
- **[Sección 3 · Tratado Empírico y Gran Coliseo (`EXTREMA`)](https://github.com/DobleC/Musete/wiki/3.-Analisis-Estrategico-y-Gran-Coliseo-EXTREMA)** y [Anexo de Datasets JSON (`data/`)](https://github.com/DobleC/Musete/wiki/Anexo-Artefactos-de-Entrenamiento-y-Datos-JSON)

Documentación interna de ingeniería en [`docs/`](./docs):
- [`AGENTS.md`](./AGENTS.md) — Constitución de arquitectura, modularidad y estándares del repositorio.
- [`docs/BUILDING.md`](./docs/BUILDING.md) — Guía detallada de compilación multiplataforma, Play Store y QA.
- [`docs/architecture/SYSTEM_DESIGN.md`](./docs/architecture/SYSTEM_DESIGN.md) · [`STATE_MACHINE_MUS.md`](./docs/architecture/STATE_MACHINE_MUS.md) · [`LAN_HOTSPOT_PLAYBOOK.md`](./docs/architecture/LAN_HOTSPOT_PLAYBOOK.md)
- [`docs/ui-audit/DESIGN_SYSTEM_MUSETE.md`](./docs/ui-audit/DESIGN_SYSTEM_MUSETE.md) · [`docs/adr/`](./docs/adr) (`ADR-001` a `ADR-005`).

---

## Créditos, Atribuciones y Licencia

- **Baraja Española Vectorial (`apps/client-ui/public/cards/`):** Basada en **[Baraja Española Vector](https://www.deviantart.com/electrolex/art/Baraja-Espanola-Vector-(Alpha-X1-Draft)-849333154)** de **electrolex**.
- **Vocabulario y Léxico de Mesa:** Inspirado en la recopilación de *Amigos del Mus de Tembleque*.
- **Licencia ([`LICENSE`](./LICENSE)):** **GNU Affero General Public License v3.0 (`AGPL-3.0`) con Cláusula Adicional de Exclusividad en Tiendas de Aplicaciones y Uso Comercial (`Commons Clause`)**. El código derivado debe mantenerse libre bajo los mismos términos y queda prohibida la publicación o venta de compilaciones por terceros en tiendas oficiales de PC, móvil o consola sin autorización escrita del autor original.
