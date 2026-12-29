# BUGFIX_LOG.md — Registro Vivo de Incidencias y Correcciones (**Musete**)

> **Instrucciones para Agentes y Sub-Agentes:**
> 1. Lee este documento junto con `AGENTS.md` y `TASKS_PROGRESS.md` al iniciar cualquier sesión para conocer errores ya resueltos y restricciones técnicas descubiertas en pruebas reales (*Human-in-the-Loop*).
> 2. Cada vez que diagnostiques y corrijas un bug durante pruebas manuales o automatizadas, añade una nueva entrada secuencial (`BUG-XXX`) detallando **Síntoma**, **Causa Raíz**, **Solución Aplicada**, **Archivos Afectados** y **Barrera Anti-Regresión** (test o check añadido).

---

## Índice Rápido

| ID | Fase / Hito | Resumen del Problema | Estado |
| :--- | :--- | :--- | :--- |
| **BUG-001** | Fase 5 / Hito 3 | `musete.exe` autónomo mostraba `ERR_CONNECTION_REFUSED` (`localhost:5173`) al abrirse sin servidor Vite. | `[x]` Resuelto |
| **BUG-002** | Fase 5 / Hito 3 | Pantalla blanca y errores `404 Not Found` en `/assets/*` y `/cards/*` al conectarse invitados LAN/QR. | `[x]` Resuelto |
| **BUG-003** | Fase 5 / Hito 3-4 | Endurecimiento frente a caché obsoleta en Service Worker (`sw.js`) y `reconnectToken` expirados en invitados LAN. | `[x]` Resuelto |
| **BUG-004** | Fase 5 / Hito 3-4 | Pantallazo blanco en `musete.exe` tras recompilar por secuestro del Service Worker (`sw.js`) sobre `http://tauri.localhost` y fallback HTML en JS/CSS. | `[x]` Resuelto |
| **BUG-005** | Fase 5 / Hito 3 | Invitados Web/QR incapaces de unirse al servidor LAN de `musete.exe` por campos `snake_case` en `HostInboundEvent` (`serde`) y endurecimiento HTTP estático. | `[x]` Resuelto |
| **BUG-006** | Post-MVP / GP-1 | Barajeo idéntico en todas las partidas reales por semilla estática `rngSeed = 1337` no inicializada con entropía criptográfica (Asiento 1 recibe siempre `31`). | `[x]` Resuelto (`T-GP-1.1`) |
| **BUG-007** | Post-MVP / GP-1 & GP-3 | Primera mano de la vaca sin Mus Corrido activo por defecto (`enableMusCorridoFirstHand: false`), permitiendo señas y mostrando corona de Mano antes de cortar. | `[x]` Resuelto (`T-GP-1.2` / `T-GP-3.2`) |
| **BUG-008** | Juiciness / GP-7 | Representación incorrecta de amarracos en asientos como texto multiplicador (`5×N`, `1×N`) en vez de monedillas físicas repetidas en Plata (`5`) y Cobre (`1`). | `[x]` Resuelto (`T-GP-7.1`) |
| **BUG-009** | Juiciness / GP-6 & GP-8 | Espera innecesaria por turno secuencial estricto durante el Descarte (`DISCARD`) tras darse Mus en lugar de selección y vuelo paralelo. | `[x]` Resuelto (`T-GP-6.1` / `T-GP-8.1` / `T-GP-8.2`) |
| **BUG-010** | Juiciness / GP-6 & GP-8 | Flashazo blanco (`bg-ivory-100` sobre `<img src="...svg">` sin decodificar) y salto instantáneo (`0ms`) sin pausa ni anuncio al omitirse Pares/Juego o pasar al acta final. | `[x]` Resuelto (`T-GP-6.1` / `T-GP-8.1` / `T-GP-8.3`) |
| **BUG-011** | Iteración 3 / GP-10 & GP-12 | El lance de **Punto** no permite disputar normalmente la ronda de apuestas cuando nadie lleva Juego ($\le 30$), cerrándose hacia el acta final sin turno efectivo o sin transición clara a `AL PUNTO`. | `[x]` Resuelto (`T-GP-10.2` / `T-GP-12.2`) |
| **BUG-012** | Iteración 3 / GP-10 | Orden incorrecto al hablar el Mus en manos con Mano fijada: gira asiento por asiento en círculo en lugar de consultarse **por parejas** (`Pareja de la Mano -> Pareja del Postre`). | `[x]` Resuelto (`T-GP-10.1`) |
| **BUG-013** | Iteración 3 / GP-11 | Monedillas de amarracos metidas dentro de las tarjetas de jugador y apiladas en hilera solapada (`-space-x-1`) en vez de reposar fuera sobre el paño verde en formaciones geométricas reales (`1`, `2`, `1+2`, `2+2`, `2+3`). | `[x]` Resuelto (`T-GP-11.1`) |
| **BUG-016** | Fase UI-5 / LAN | Fallo al abrir versión web en móviles por `vite preview` atado a `127.0.0.1` y desincronización de estáticos en `musete.exe`. | `[x]` Resuelto (`Fase UI-5`) |
| **BUG-017** | Fase 5 / Android LAN | `ERR_CONNECTION_TIMED_OUT` entre móviles Android (falta de `WifiLock`/`MulticastLock` en `MainActivity.kt` + aislamiento AP en router) y prioridad/selector de coexistencia Wi-Fi vs. Hotspot. | `[x]` Resuelto |
| **BUG-018** | Fase 5 / Android LAN | Caída de conexión a mitad de partida Android LAN (`WebSocket is not open`) e imposibilidad de retomar sesión por caducidad ARP sin `PING`/`PONG`, liberación de `WifiLock` en `onPause`, carreras en `WsClientTransport` y `lastProcessedSeqBySeat` sin reiniciar. | `[x]` Resuelto |
| **BUG-019** | Fase 5 / Android & PC LAN | Salas creadas en Android no visibles por mDNS en PC (restricción Netlink `getifaddrs` en Android 11+ + ausencia de re-consulta/re-anuncio periódico mDNS) y URL/QR `http://tauri.localhost/?pin=XXXX` en clientes invitados de escritorio. | `[x]` Resuelto |
| **BUG-020** | Iteración 4 / UX-3 | Al rechazar un envite (`No quiero`, o cerrar lance con `Quiero` / `Paso`) antes de Pares o Juego, destellan por un instante (`280ms`) los 4 bocadillos de `Pares: Sí/No` o `Juego: Sí/No` a la vez antes del conteo 1 a 1. | `[x]` Resuelto |
| **BUG-021** | Pruebas en vivo | Orden de respuesta a envites según Mano en vez de a la derecha del apostador, salto instantáneo en `No quiero`, bocadillo `"Descarto X"` congelado hasta el 4.º descarte y desglose incompleto en paso/reenvite rechazado. | `[x]` Resuelto |
| **BUG-022** | Iteración 4 / UX-4 | Aviso de seña enviada flotando permanentemente en el dispositivo emisor, cartas propias visibles de cara durante el reparto 1 a 1 antes del 4.º naipe, redundancia del texto de mano en centro y recorte de `Pares/Juego` en compañero. | `[x]` Resuelto |
| **BUG-023** | Pruebas en vivo | Las piedras del recuento de lances aparecían visualmente en la mesa antes de llegar al recuento (durante las pausas de cierre/declaración) en vez de cobrarse en vivo solo las dejadas y mostrarse las del recuento a partir de la siguiente mano. | `[x]` Resuelto |
| **BUG-024** | Pruebas en vivo | Ajustes de reglamento y UX: Piara (4 cerdos), apertura de Grande por quien corta, vaca al mejor de 3/5 con contadores de juegos y vacas, colores Dorado/Plateado por pareja, aviso de lance en paso, limpieza de texto en dejada y acta en 3 columnas. | `[x]` Resuelto |
| **BUG-025** | Fase PS-1 / GitHub Pages | Coexistencia de la App Web de Musete (`/Musete/`) y la Política de Privacidad (`/Musete/privacy/`) en GitHub Pages con resolución dinámica de ruta base (`BASE_URL`) para naipes, fuentes y Service Worker. | `[x]` Resuelto |
| **BUG-026** | Fase PS-1 / Web GitHub Pages | Entrada directa a sala contra CPUs al abrir la web alojada (`!canHostLanServer()`), ocultando el pase QR y el botón «Salir de la sala» en ese modo, restringiendo las sillas a CPUs (`Profesional` de compañera y `Avanzada` de rivales) y eliminando el PIN redundante junto a «Anfitrión de mesa». | `[x]` Resuelto |
| **BUG-027** | Pruebas en vivo | Al completarse una vaca no se podía seguir jugando otra vaca en la misma sala (solo volver al inicio y descartar la partida guardada) en vez de iniciar directamente la siguiente vaca respetando el contador de vacas y *Mus corrido y sin señas*. | `[x]` Resuelto |
| **BUG-028** | Auditoría Técnica / M4 | Las fuentes artesanales locales `Fraunces` e `IBM Plex Mono` no se aplicaban por clases arbitrarias `font-[var(--font-*)]` en Tailwind v4 y el escáner CSS incluía `public/cards/*.svg` inflando el CSS un `+48 %`. | `[x]` Resuelto |
| **BUG-029** | Auditoría Técnica / M2-M5 | Recarga en Web autónoma ignoraba partidas activas guardadas, `tryJoinRoom` permitía reclamar sillas desconectadas sin ventana de gracia por token y `network_interfaces.rs` filtraba `softap0` por subcadena `"tap"`. | `[x]` Resuelto |
| **BUG-030** | Auditoría Técnica / M11-M12 | Estado PRNG de 32 bits insuficiente frente a $40!$ permutaciones de baraja, caza de señas abierta durante `HAND_SHOWDOWN` y desconfianza residual en `EXTREMA` tras prohibirse mentir en señas. | `[x]` Resuelto |
| **BUG-031** | Auditoría Visual / `1280×800` | En escritorio (`1280×800`), cuando el Postre ocupaba la Silla 4 (`leftOf=0`), `table-physical-deck` (`left: 8.2%`) solapaba la esquina superior izquierda del abanico propio ampliado (`my-hand-card-*`). | `[x]` Resuelto |
| **BUG-032** | Conectividad Android / LAN & Sala | Fallos intermitentes al conectar desde navegadores a salas en Android (bloqueo de WebView en segundo plano y ausencia de `WifiLock` inicial), necesidad de reiniciar la app para descubrir salas abiertas y demora/rebote al expulsar jugadores desconectados o salidos. | `[x]` Resuelto |
| **BUG-033** | UX Móvil / Escritorio (Android & `HomeScreen`) | Solapamiento de las barras del sistema Android sobre los menús (`LobbyScreen` / `HomeScreen`), botón grande redundante *"Echar de la sala"* en sillas desconectadas, botón *"Sentarme"* activo en salas llenas (`4/4`) y hueco vacío vertical en `Crear sala` en escritorio al listarse varias salas. | `[x]` Resuelto |
| **BUG-034** | Reglas Castizas y Audio de Reparto | `Escopeta y perro` saltaba también con reyes o caballos repetidos (`>= 1` en vez de `=== 1`), y un `AudioContext` suspendido (p. ej. al volver de segundo plano) descartaba silenciosamente la secuencia completa de barajado/corte/reparto. | `[x]` Resuelto |
| **BUG-035** | UI Mesa / Capas `z-index` | Los bocadillos de voz de lance (`SeatVoiceBubble`) aparecían por encima del menú de opciones (`FloatingTableMenu`) cuando estaba abierto. | `[x]` Resuelto |
| **BUG-036** | UI Mesa / Animación Monedillas | Al cruzar un múltiplo de 5 tantos (`exchangedForFive`), `TableCoinCluster` activaba `fullSweep` retirando y recolocando todas las monedas existentes en vez de animar solo las monedas netas entrantes o salientes. | `[x]` Resuelto |

---

## Detalle Técnico de Correcciones

### BUG-001 — `ERR_CONNECTION_REFUSED` al ejecutar `musete.exe` directamente
- **Fecha:** 2026-12-20
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  - Al ejecutar `.\src-tauri\target\release\musete.exe` compilado mediante `cargo build --release` sin tener un servidor de desarrollo Vite activo, la ventana nativa WebView2 mostraba *"Vaya... no se puede obtener acceso a esta página — localhost rechazó la conexión (`ERR_CONNECTION_REFUSED`)"*.
- **Causa Raíz:**
  - En Tauri v2, cuando se compila directamente con `cargo build --release` (en lugar de `tauri build`), Tauri continúa apuntando a `build.devUrl` (`http://localhost:5173`) a menos que la *feature* `tauri/custom-protocol` esté activada explícitamente en `Cargo.toml`.
- **Solución Aplicada:**
  - Declarada la sección `[features]` en `src-tauri/Cargo.toml` con `default = ["custom-protocol"]` y `custom-protocol = ["tauri/custom-protocol"]` para que el binario incruste siempre `frontendDist` (`../apps/client-ui/dist`) de forma autónoma.
- **Archivos Afectados:**
  - `src-tauri/Cargo.toml`
  - `src-tauri/src/state.rs`
- **Barrera Anti-Regresión:**
  - Verificación de compilación autónoma en `cargo build --release` con assets web incrustados en el ejecutable.

---

### BUG-002 — Pantalla blanca y `404 (Not Found)` en `/assets/*` y `/cards/*` para invitados Web / Móvil QR
- **Fecha:** 2026-12-20
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  - Al crear una sala LAN/Hotspot desde `musete.exe` y conectarse desde el navegador del PC o escaneando el QR desde el teléfono móvil (`http://<IP>:4173/?pin=XXXX`), la página quedaba en blanco y la consola mostraba `404 (Not Found)` para `index-*.js`, `index-*.css` y `/cards/oros_1.svg`.
- **Causa Raíz:**
  1. En `src-tauri/tauri.conf.json`, la regla `"../apps/client-ui/dist/**/*": "dist/"` dentro de `bundle.resources` hacía que `tauri-build` copiara todos los archivos **aplanados** directamente en la raíz de `src-tauri/target/release/dist/` (perdiendo las subcarpetas `dist/assets/` y `dist/cards/`).
  2. `resolve_static_dist_dir` en `src-tauri/src/state.rs` validaba únicamente la existencia de `index.html`, dando por bueno el directorio `target/release/dist/` aplanado aunque careciera de `assets/` y `cards/`.
- **Solución Aplicada:**
  1. Reemplazado el comodín recursivo en `src-tauri/tauri.conf.json` por mapeos explícitos por subdirectorio (`dist/index.html`, `dist/manifest.webmanifest`, `dist/sw.js`, `dist/assets/*` y `dist/cards/*`), preservando intacta la jerarquía en `target/release/dist/` e instaladores.
  2. Añadida la validación `is_valid_static_dist_dir` en `src-tauri/src/state.rs` que exige la presencia simultánea de `index.html`, la carpeta `assets/` y `cards/reverso.svg`.
- **Archivos Afectados:**
  - `src-tauri/tauri.conf.json`
  - `src-tauri/src/state.rs`
  - `scripts/verify-packaging.mjs`
  - `src-tauri/tests/lan_server_and_mdns.rs`
- **Barrera Anti-Regresión:**
  - `scripts/verify-packaging.mjs` (integrado en `pnpm run check:governance`) bloquea cualquier configuración de `bundle.resources` que no mapee explícitamente `dist/assets/*` y `dist/cards/*`.
  - El test de integración `serves_static_bundle_and_routes_four_peers_with_unicast_isolation` en `src-tauri/tests/lan_server_and_mdns.rs` realiza peticiones HTTP reales contra `/cards/oros_1.svg` y `/assets/index-*.js` verificando código `200 OK`.

---

### BUG-003 — Prevención de caché obsoleta en PWA (`sw.js`) y `reconnectToken` expirado en invitados LAN
- **Fecha:** 2026-12-20
- **Estado:** `[x]` Resuelto (Preventivo)
- **Síntoma:**
  1. Con una estrategia *Cache-First* estricta en el Service Worker, un navegador invitado que hubiera visitado previamente la sala local podía servir un `index.html` antiguo tras recompilar la aplicación (apuntando a hashes `index-*.js` antiguos).
  2. Si un navegador invitado conservaba en `localStorage` un `reconnectToken` de una sesión anterior con el mismo PIN, `RECONNECT_SESSION` devolvía `INVALID_RECONNECT_TOKEN` mostrando alerta en lugar de unirlo limpiamente.
- **Solución Aplicada:**
  1. Actualizado `apps/client-ui/public/sw.js` (`musete-pwa-v2`) a estrategia **Network-First con respaldo Offline en caché**, garantizando que en red LAN siempre se sirva el bundle más reciente del Host y manteniendo funcionamiento 100% offline cuando no hay red.
  2. Actualizado `WsClientTransport` (`apps/client-ui/src/adapters/ws-client-transport.ts`) para que, si recibe `ACTION_REJECTED` con código `INVALID_RECONNECT_TOKEN`, descarte automáticamente el token antiguo y envíe `JOIN_ROOM` de inmediato sobre el mismo WebSocket abierto.
- **Archivos Afectados:**
  - `apps/client-ui/public/sw.js`
  - `apps/client-ui/src/adapters/ws-client-transport.ts`
  - `apps/client-ui/tests/multiplayer-pwa.test.ts`
- **Barrera Anti-Regresión:**
  - Validación de versión de caché y registro del Service Worker en `apps/client-ui/tests/multiplayer-pwa.test.ts`.

---

### BUG-004 — Pantallazo blanco en `musete.exe` (Escritorio) por secuestro del Service Worker (`sw.js`) en WebView2 (`http://tauri.localhost`)
- **Fecha:** 2026-12-20
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  - En la primera apertura de `musete.exe` tras `BUG-001`, la aplicación renderizó en escritorio, pero tras las recompilaciones de `BUG-002` y `BUG-003` (que regeneraron los hashes `/assets/index-*.js` e `/assets/index-*.css`), abrir `musete.exe` producía un **pantallazo blanco** inmediato.
- **Causa Raíz:**
  1. `main.tsx` ejecutaba `registerPwaServiceWorker()` incondicionalmente incluso dentro del contenedor nativo Tauri v2 (`http://tauri.localhost`). Como Chromium/WebView2 considera `*.localhost` un contexto seguro, en la primera apertura de `musete.exe` registró y persistió `sw.js` en `%LOCALAPPDATA%\com.musete.app\EBWebView\Default\Service Worker`.
  2. En aperturas posteriores tras recompilar:
     - Bajo `musete-pwa-v1` (*Cache-First*), el Service Worker servía el `index.html` antiguo cacheado apuntando a hashes `/assets/index-<OLD>.js` ya eliminados.
     - Bajo `musete-pwa-v2` (*Network-First*), en Windows WebView2 `ICoreWebView2::AddWebResourceRequestedFilter` intercepta peticiones del documento pero **no intercepta llamadas `fetch()` emitidas desde el contexto de un Service Worker** hacia `http://tauri.localhost/*`, haciendo fallar toda carga de red del SW.
  3. El `.catch()` de `sw.js` devolvía `caches.match("/index.html")` (`Content-Type: text/html`) para **cualquier** recurso fallido (incluidos `.css` y módulos `.js`), dejando la página sin hoja de estilos (fondo blanco `#ffffff` en lugar de `bg-emerald-950`) y abortando la ejecución del módulo JS por tipo MIME inválido.
- **Solución Aplicada:**
  1. Creado `src-tauri/src/webview_cleanup.rs` e invocado al inicio de `musete_lib::run()` (antes de levantar `msedgewebview2.exe`) para purgar automáticamente `Service Worker`, `CacheStorage`, `Code Cache` y `Cache` en `EBWebView\Default` (conservando intacto `Local Storage` con el nombre del jugador y partidas guardadas), auto-reparando instalaciones ya afectadas sin acción manual del usuario.
  2. Actualizado `registerPwaServiceWorker` (`apps/client-ui/src/pwa/register-sw.ts`) para detectar entornos WebView nativos (`__TAURI_INTERNALS__`, `tauri.localhost`, `tauri:`), no registrar nunca el SW allí y desregistrar cualquier registro previo.
  3. Endurecido `apps/client-ui/public/sw.js` (`musete-pwa-v3`) para auto-desregistrarse si detecta `tauri.localhost`, validar tipos MIME antes de cachear y devolver `/index.html` en `.catch()` **exclusivamente** cuando `request.mode === "navigate"`.
  4. Añadido color base oscuro inline en `apps/client-ui/index.html` y componente `AppErrorBoundary.tsx` con botón de limpieza de caché y recarga.
- **Archivos Afectados:**
  - `src-tauri/src/webview_cleanup.rs`
  - `src-tauri/src/lib.rs`
  - `apps/client-ui/src/pwa/register-sw.ts`
  - `apps/client-ui/public/sw.js`
  - `apps/client-ui/index.html`
  - `apps/client-ui/src/components/AppErrorBoundary.tsx`
  - `apps/client-ui/src/main.tsx`
- **Barrera Anti-Regresión:**
  - Test unitario en Rust `webview_cleanup::tests::purges_service_worker_and_cache_storage_while_preserving_local_storage`.
  - Test en `apps/client-ui/tests/multiplayer-pwa.test.ts` que verifica que `registerPwaServiceWorker` bloquea el registro y ejecuta `unregister()` sobre `tauri.localhost` / `__TAURI_INTERNALS__`.

---

### BUG-005 — Descarte silencioso de mensajes WebSocket de invitados LAN/QR por campos `snake_case` en `HostInboundEvent` y resolución de assets embebidos en `axum`
- **Fecha:** 2026-12-20
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  - Al conectarse un invitado desde navegador o móvil QR al servidor LAN/Hotspot del Host (`musete.exe`), el evento WebSocket llegaba a Rust pero la interfaz del Host no procesaba `JOIN_ROOM` ni respondía `WELCOME_SESSION`. Además, mover `musete.exe` fuera de `target/release/` sin carpeta `dist/` adyacente impedía servir los ficheros estáticos a invitados.
- **Causa Raíz:**
  1. En `src-tauri/src/session_hub.rs`, `#[serde(rename_all = "camelCase", tag = "kind")]` sobre el `enum HostInboundEvent` renombraba únicamente los nombres de las variantes (`"peerMessage"`), pero mantenía en **`snake_case`** los campos internos (`peer_id`, `remote_addr`, `raw_json`). En `TauriPlatformAdapter`, `HostInboundEventSchema.safeParse` esperaba `peerId`, `remoteAddr` y `rawJson` (`camelCase`), descartando silenciosamente todos los frames WebSocket entrantes.
  2. `http_ws_server.rs` dependía exclusivamente de `ServeDir` en disco y su `not_found_service(ServeFile(index.html))` devolvía `200 OK` (`text/html`) ante rutas inexistentes en `/assets/*`.
- **Solución Aplicada:**
  1. Añadido `rename_all_fields = "camelCase"` en `HostInboundEvent` (`src-tauri/src/session_hub.rs`).
  2. Conectado `start_lan_host` (`src-tauri/src/commands.rs` y `http_ws_server.rs`) a `AppHandle::asset_resolver()` de Tauri v2 para servir la PWA y las 49 cartas directamente desde los assets embebidos en `musete.exe` (con respaldo a `static_dir`), devolviendo `404 Not Found` real cuando falta un recurso estático con extensión y `Cache-Control: no-cache` en `index.html` y `sw.js`.
  3. Añadida detección prioritaria de la subred `192.168.137.x` (Hotspot Móvil de Windows 10/11) en `src-tauri/src/network_interfaces.rs` y banner explicativo de error de conexión en `use-session-store.ts`.
- **Archivos Afectados:**
  - `src-tauri/src/session_hub.rs`
  - `src-tauri/src/http_ws_server.rs`
  - `src-tauri/src/commands.rs`
  - `src-tauri/src/network_interfaces.rs`
  - `apps/client-ui/src/store/use-session-store.ts`
  - `apps/client-ui/tests/e2e-four-windows-harness.ts`
- **Barrera Anti-Regresión:**
  - Test `session_hub::tests::serializes_host_inbound_event_fields_in_camel_case_matching_zod_schema` y tests HTTP `serves_embedded_assets_when_standalone_exe_has_no_external_dist_dir` + verificación `404` para `/assets/index-stale-hash.js` en `src-tauri/tests/lan_server_and_mdns.rs`.

---

### BUG-006 — Ausencia de aleatoriedad real en partidas en vivo (Asiento 1 recibe siempre 31 en la primera mano)
- **Fecha:** 2026-12-20
- **Estado:** `[x]` Resuelto en Motor (`T-GP-1.1`) + Refresco en Host (`T-GP-2.1`)
- **Síntoma:**
  - En cualquier partida real (tanto *Solitario* como *Mesa Local LAN/Hotspot*), las manos repartidas al iniciar son siempre idénticas: el Asiento 0 (Silla 1 en UI) recibe sistemáticamente `['bastos_10', 'bastos_2', 'bastos_3', 'espadas_3']` (dos reyes, una figura y un pito = **31** en modalidad 8 Reyes), el Asiento 1 recibe `['espadas_10', 'oros_1', 'espadas_6', 'oros_12']`, etc.
- **Causa Raíz:**
  1. `createMatch()` en `packages/mus-engine/src/core/match-reducer.ts:37` aplica el fallback estático `rngSeed: (options.rngSeed ?? 1337) | 0`.
  2. `useSessionStore` (`apps/client-ui/src/store/use-session-store.ts:168-190`) instancia `new HostMatchController(...)` en `startHostLanRoom` y `startSoloMatchWithBots` sin inyectar `rngSeed`.
  3. `HostMatchController` (`apps/client-ui/src/host/host-match-controller.ts:55-58`) omite `rngSeed` cuando `options.rngSeed === undefined`, provocando que el 100 % de las partidas reales arranquen con la semilla fija `1337`.
- **Solución Aplicada (`T-GP-1.1` / `T-GP-2.1`):**
  1. Incorporar `generateCryptoSeed()` mediante `globalThis.crypto.getRandomValues(new Uint32Array(1))` como fuente por defecto en `createMatch()` cuando no se inyecta `options.rngSeed` explícito (reservando semillas fijas únicamente para tests unitarios deterministas) y refrescar entropía criptográfica al ejecutar `START_MATCH` en `HostMatchController` cuando no haya semilla de test forzada.
  2. Endurecer `shuffleCards` en `packages/mus-engine/src/core/deck.ts` con Fisher-Yates sin sesgo de módulo (*rejection sampling* sobre enteros de 32 bits) avanzando y encadenando el estado PRNG en cada nueva mano y reciclado de descartes.
- **Archivos Afectados:**
  - `packages/mus-engine/src/core/deck.ts`
  - `packages/mus-engine/src/core/match-reducer.ts`
  - `apps/client-ui/src/host/host-match-controller.ts`
  - `packages/mus-engine/tests/crypto-shuffle-uniformity.test.ts`
- **Barrera Anti-Regresión:**
  - Test estadístico automatizado de 100+ partidas reales iniciadas sin semilla forzada verificando unicidad de manos iniciales, avance impredecible entre manos y distribución uniforme de cartas por asiento ($\chi^2$ / cotas de frecuencia).

---

### BUG-007 — Primera mano de la vaca sin Mus Corrido obligatorio, señas permitidas y corona de Mano prematura
- **Fecha:** 2026-12-20
- **Estado:** `[x]` Resuelto en Motor (`T-GP-1.2`) + Interfaz de Mesa (`T-GP-3.2`)
- **Síntoma:**
  - Al iniciar una vaca, `DEFAULT_ROOM_RULES.enableMusCorridoFirstHand` estaba en `false`: el Asiento 0 aparecía coronado como Mano definitiva desde el reparto inicial, las señas táctiles podían emitirse durante esa primera ronda y, al cambiar del Juego 1 al Juego 2 dentro de la misma vaca, `match-reducer.ts:98` rotaba desde `nextInitialManoSeat` en lugar de continuar desde `hand.manoSeat`.
- **Causa Raíz:**
  1. `DEFAULT_ROOM_RULES` (`packages/mus-engine/src/types/config.types.ts:34`) desactivaba `enableMusCorridoFirstHand`.
  2. `handleEmitSignal` (`packages/mus-engine/src/core/match-reducer.ts:127`) no verificaba si la mano correspondía a la ronda inicial de Mus corrido de la vaca (`signalsProhibited`).
  3. Los componentes de asiento (`TableSeatAvatar`, `TopPartnerPod`, `SideRivalRail`, `ViewerStatusStrip`) renderizaban las insignias de `Mano` y `Postre` incluso cuando `hand.musCorridoActive === true` (antes de que alguien cortase el Mus).
- **Solución Aplicada (`T-GP-1.2` / `T-GP-3.2`):**
  1. Activar `enableMusCorridoFirstHand: true` por defecto en la primera mano de cada vaca (`gameNumber === 1 && handNumber === 1`), manteniendo `musCorridoActive: true` durante todos los descartes en corrido hasta que el primer jugador diga `CORTAR_MUS` (adjudicándose la Mano oficial y dejando de Postre al asiento a su izquierda) y continuando la rotación normal `nextSeat(hand.manoSeat)` en el resto de manos y juegos de la vaca.
  2. Bloquear en el motor cualquier `EMIT_SIGNAL` durante esa primera mano de Mus corrido (`SIGNALS_PROHIBITED_MUS_CORRIDO`) y deshabilitar/indicar en `TactileSignalsDrawer` *"Sin señas en mano de mus corrido"*, ocultando la corona de Mano/Postre mientras `musCorridoActive === true`.
- **Archivos Afectados:**
  - `packages/mus-engine/src/types/config.types.ts`
  - `packages/mus-engine/src/types/state.types.ts`
  - `packages/mus-engine/src/types/actions.types.ts`
  - `packages/mus-engine/src/core/match-reducer.ts`
  - `packages/mus-engine/src/phases/mus-phase.ts`
  - `packages/shared-protocol/src/security/project-player-view.ts`
  - `apps/client-ui/src/components/table/TactileSignalsDrawer.tsx`
  - `apps/client-ui/src/components/table/TableSeatAvatar.tsx`, `TopPartnerPod.tsx`, `SideRivalRail.tsx`, `ViewerStatusStrip.tsx`
- **Barrera Anti-Regresión:**
  - Suite unitaria de Mus Corrido multi-descarte, rechazo `SIGNALS_PROHIBITED_MUS_CORRIDO`, rotación entre juegos de una vaca y verificación en UI de ausencia de corona de Mano hasta el corte.

---

### BUG-008 — Representación incorrecta de Amarracos como texto multiplicador (`5×N`, `1×N`) en vez de Monedillas Físicas Repetidas
- **Fecha:** 2026-12-21
- **Estado:** `[x]` Resuelto (`T-GP-7.1`)
- **Síntoma:**
  - En las fichas y asientos de jugador (`SeatAmarracosBadge.tsx`), la custodia de tantos se mostraba mediante contadores numéricos de tipo multiplicador (`5×2`, `1×3`) en lugar de objetos físicos reales repetidos sobre el borde del tapete.
- **Causa Raíz:**
  1. `SeatAmarracosBadge.tsx:68` renderizaba `<span>5×{count}</span>` (ocultando además los *pips* en densidades `rail` y `strip`, línea 36) y `SeatAmarracosBadge.tsx:118` renderizaba `<span>1×{count}</span>`.
  2. La paleta `@theme` (`apps/client-ui/src/styles.css`) carecía de tokens materiales específicos de **Plata envejecida/mate** para las monedillas de 5 tantos (sillas 1 y 2 / asientos `0` y `1`) diferenciados de las monedillas de **Cobre** de 1 tanto (sillas 3 y 4 / asientos `2` y `3`).
- **Solución Aplicada (`T-GP-7.1`):**
  1. Incorporados tokens semánticos de plata mate envejecida (`--color-silver-300`, `--color-silver-400`, `--color-silver-600`) y cobre bruñido (`--color-copper-400`, `--color-copper-600` junto a `--color-copper-300`) en `styles.css` y `DESIGN_SYSTEM_MUSETE.md` (cero neón).
  2. Creado `apps/client-ui/src/components/icons/CoinIcons.tsx` con SVGs artesanales `SilverCoinIcon` (`data-coin="silver"`), `CopperCoinIcon` (`data-coin="copper"`) y `SpeedGaugeIcon`, y reconstruido `SeatAmarracosBadge.tsx` + armonizado `StoneCounter.tsx` prohibiendo cualquier texto multiplicador (`Nx5`, `5×N`, `Nx1`, `1×N`): cada unidad custodiada renderiza literalmente su SVG repetido en hilera ligeramente solapada (`-space-x-1`, ocupando `53px <= 62px` para 7 monedas de plata dentro de los `76px` de `SideRivalRail` sin alterar `1px` el alto `100dvh`), manteniendo la retirada de las monedas de plata de 5 al entrar en *"Para salirse"* ($\le 5$ tantos restantes).
- **Archivos Afectados:**
  - `apps/client-ui/src/styles.css`
  - `docs/ui-audit/DESIGN_SYSTEM_MUSETE.md`
  - `apps/client-ui/src/components/icons/CoinIcons.tsx`
  - `apps/client-ui/src/components/table/SeatAmarracosBadge.tsx`
  - `apps/client-ui/src/components/table/StoneCounter.tsx`
  - `scripts/check-anti-ai-ui.mjs` y `apps/client-ui/tests/visual-audit-checks.mjs`
- **Barrera Anti-Regresión:**
  - Regla estática y DOM en `check-anti-ai-ui.mjs` + `visual-audit-checks.mjs` que rechaza expresiones `/\b(?:[15]\s*[x×]\s*\d+|\d+\s*[x×]\s*[15])\b/i`, más tests unitarios verificando el conteo exacto de nodos SVG de monedillas de plata (`0..7`) y cobre (`0..5`) y cero desborde en `360×780`.

---

### BUG-009 — Espera innecesaria por turno estricto durante el Descarte tras darse Mus
- **Fecha:** 2026-12-21
- **Estado:** `[x]` Resuelto (`T-GP-6.1` / `T-GP-8.1` / `T-GP-8.2`)
- **Síntoma:**
  - Cuando los 4 jugadores se dan Mus y comienza la fase `DISCARD`, el juego obligaba a descartarse esperando turno secuencial uno por uno de Mano a Postre, bloqueando la selección del jugador humano y ejecutando a las CPUs en fila india sin feedback inmediato de cartas arrojadas al centro.
- **Causa Raíz:**
  1. `mus-phase.ts:132` fijaba `activeSeat: hand.manoSeat` al entrar en `DISCARD` y `discard-phase.ts:21` rechazaba cualquier `SUBMIT_DISCARD` fuera de `hand.activeSeat` con `NOT_PLAYERS_TURN`, además de devolver `events: []` (`discard-phase.ts:72`) en las confirmaciones parciales.
  2. `GameTableScreen.tsx:40-43` condicionaba `canSelectDiscards` a `hand.activeSeat === viewerSeat`.
  3. `HostMatchController.scheduleBotTurnIfNeeded` (`host-match-controller.ts:237`) y `CpuTurnScheduler` (`cpu-turn-scheduler.ts:78`) mantenían un único `timerId` secuencial ligado a `hand.activeSeat`.
- **Solución Aplicada (`T-GP-6.1` / `T-GP-8.1` / `T-GP-8.2`):**
  1. En `mus-phase.ts` y `discard-phase.ts`, fijado `activeSeat: null` durante `DISCARD`, permitiendo que cualquier asiento con `pendingDiscards[seat] === null` confirme su descarte en cualquier orden (rechazando duplicados con `ALREADY_DISCARDED`) y emitiendo al instante `{ type: "DISCARD_SUBMITTED", seat, count }`. Cuando los 4 asientos han confirmado, repone naipes internamente en orden estricto `Mano -> Postre` y emite `DISCARD_COMPLETED`.
  2. En `CpuTurnScheduler` y `bot-runner.ts`, añadido `chooseBotDiscardForSeat` y soporte multi-temporizador por asiento (`Map<SeatIndex, Timer>`) con *jitter* independiente (`500–1200ms` escalado por velocidad) sin cancelar timers de CPUs pendientes cuando el humano confirma.
  3. En `GameTableScreen`, `PlayerHandFan`, `RivalCardBackFan`, `useTablePresentation` y `DeckDealChoreographyLayer`, habilitada la selección inmediata al entrar en `DISCARD`, disparando al vuelo la animación no bloqueante de las $k$ cartas arrojadas boca abajo al montón central al recibirse `DISCARD_SUBMITTED` (ocultando los huecos descartados `concealed = true` para mostrar $4 - k$ cartas sin saltos de layout) y repartiendo 1 a 1 desde el Postre al recibirse `DISCARD_COMPLETED`.
- **Archivos Afectados:**
  - `packages/mus-engine/src/phases/{mus-phase,discard-phase}.ts`
  - `packages/mus-engine/src/types/actions.types.ts`
  - `packages/mus-engine/src/bots/bot-runner.ts`
  - `packages/shared-protocol/src/schemas/server-messages.schema.ts`
  - `apps/client-ui/src/host/{cpu-turn-scheduler,host-match-controller}.ts`
  - `apps/client-ui/src/presentation/{useTablePresentation,table-presentation-plan,table-presentation-types}.ts`
  - `apps/client-ui/src/components/GameTableScreen.tsx`, `BettingActionBar.tsx`, `PlayerHandFan.tsx`, `DeckDealChoreographyLayer.tsx`
- **Barrera Anti-Regresión:**
  - Tests unitarios en `parallel-discard-and-omissions.test.ts`, `cpu-parallel-and-speed.test.ts` y `table-choreography-and-voices.test.tsx` verificando descartes simultáneos, vuelos `flying-discard-card-*`, ocultación sin salto de layout y voz `"Descarto X"`.

---

### BUG-010 — Flashazo blanco y salto brusco sin feedback cuando se omiten lances (Pares / Juego sin disputa)
- **Fecha:** 2026-12-21
- **Estado:** `[x]` Resuelto (`T-GP-6.1` / `T-GP-8.1` / `T-GP-8.3`)
- **Síntoma:**
  - Cuando nadie lleva Pares, solo una pareja lleva Pares/Juego, o nadie lleva Juego y se salta a Punto o directamente al recuento (`HandShowdownModal`), la interfaz producía un destello blanco fugaz y saltaba en `0ms` a la fase final o al modal sin mostrar las voces de declaración ni explicar por qué se omitió el lance.
- **Causa Raíz (Doble: Renderizado SVG + Transición Síncrona Sin Cola Visual):**
  1. **Causa técnica del flash blanco:** `SpanishCard.tsx:53,85` pintaba un contenedor luminoso `bg-ivory-100` (`#F6F0E2`) detrás de `<img src="/cards/{cardId}.svg">`. Durante la mano los 3 asientos rivales solo renderizaban `/cards/reverso.svg`; al saltar de golpe a `HAND_SHOWDOWN`, se montaban simultáneamente hasta **28 `<img src="/cards/...">` no decodificados** en memoria junto al pliego `bg-ivory-100` del acta sin transición oscura previa ni precarga `.decode()` de SVGs.
  2. **Causa de UX del salto instantáneo:** `lance-declaration.ts` encadenaba síncronamente en el mismo tick `advanceAfterChica` $\rightarrow$ `advanceAfterPares` $\rightarrow$ `settleHandShowdown`, enviando un único `PLAYER_VIEW_SYNC` volcado directamente al DOM, mientras `handleLancePaso` no emitía evento de voz y `table-helpers.ts` ignoraba declaraciones de Pares/Juego.
- **Solución Aplicada (`T-GP-6.1` / `T-GP-8.1` / `T-GP-8.3`):**
  1. **Cero frames blancos:** Creado `card-asset-preloader.ts` para precargar y ejecutar `img.decode()` en memoria de los 41 SVGs reglamentarios al montar la sesión; sustituido `bg-ivory-100` en el contenedor raíz de `SpanishCard.tsx` por `bg-wood-800` (aplicando `bg-ivory-100` en la cara interior únicamente cuando el bitmap está decodificado/cargado); retenidas las manos rivales hasta abrir `showdownGateOpen`; y envuelto `HandShowdownModal` en entrada suave sobre velo oscuro `bg-wood-950/92`.
  2. **Eventos explícitos y Cola de Presentación Visual Síncrona en Render:** Emitidos `LANCE_PASO_SPOKEN` y `LANCE_OMITTED` en `@musete/mus-engine`; implementados `useTablePresentation.ts`, `table-presentation-plan.ts`, `table-transition-beats.ts` y `SeatVoiceBubble.tsx` (coordinados al milisegundo con `CpuTurnScheduler`) reteniendo `showdownGateOpen` desde el frame `0` durante `1050ms` (`x1`) / `525ms` (`x2`) / `0ms` (`Apagadas`) por lance omitido mientras se muestran las declaraciones escalonadas *"Pares: Sí/No"* / *"Juego: Sí/No"* y la placa central `data-testid="center-transition-notice"` en `TableCenterMat`.
- **Archivos Afectados:**
  - `packages/mus-engine/src/phases/{lance-declaration,betting-offers}.ts`
  - `packages/mus-engine/src/types/actions.types.ts`
  - `packages/shared-protocol/src/schemas/server-messages.schema.ts`
  - `apps/client-ui/src/presentation/{card-asset-preloader,presentation-timing,table-presentation-types,table-presentation-plan,table-transition-beats,useTablePresentation}.ts`
  - `apps/client-ui/src/components/table/{SpanishCard,RivalCardBackFan,TableCenterMat,SeatVoiceBubble,HandShowdownModal,table-helpers}.tsx`
  - `apps/client-ui/src/components/GameTableScreen.tsx`
- **Barrera Anti-Regresión:**
  - Suite `apps/client-ui/tests/table-choreography-and-voices.test.tsx` validando con `vi.useFakeTimers()` el cerrojo `showdownGateOpen`, los avisos `center-transition-notice`, la base oscura `bg-wood-800` de `SpanishCard` y los modos `NORMAL`, `FAST` y `OFF`.

---

### BUG-011 — El lance de Punto no permite disputar con claridad su ronda de apuestas cuando nadie lleva Juego ($\le 30$)
- **Fecha:** 2026-12-21
- **Estado:** `[x]` Resuelto (`T-GP-10.2` / `T-GP-12.2` / `T-GP-13.1`)
- **Síntoma:**
  - En pruebas en vivo, cuando ninguno de los 4 jugadores alcanza 31 o más (todos declaran *"Juego: No"*, suma $\le 30$), la partida impide o salta en la práctica la ronda de envites al **Punto**, desembocando directamente en el acta final (`HandShowdownModal`) con el tanto adjudicado al más cercano a 30 sin dar pie a apostar normalmente.
- **Causa Raíz (Combinada en Motor/CPUs y Cola de Presentación):**
  1. **Cierre automático por las CPUs sin deferencia al compañero humano (`optimal-betting.ts:84-115, 196-236` y `bot-strategy.ts:57-64`):** Aunque `lance-declaration.ts:190-205` invoca `transitionToContestedLance(stateWithDecls, "LANCE_PUNTO", "PUNTO", order, events)`, en `optimal-betting.ts` el cálculo en `PUNTO` ignoraba `paresDeclarations` y aplicaba `potOddsBreakEven = (2 - 1) / (4 + 2) = 0.167` con `firstDefenderPassMargin = 0.15` (`umbral = 0.377`) y `postCheckBetEdge = 0.48`. En el 50 %–75 % de las manos donde las CPUs hablan antes que el jugador humano (`manoSeat = 1` o `2`), la primera CPU lanzaba `LANCE_ENVIDO 2` con manos medias y la primera CPU defensora (incluido el propio compañero del humano en `manoSeat = 1`) respondía inmediatamente `LANCE_QUIERO` incluso con Punto flojo (`23..25`), ejecutando `completeLanceAndAdvance("PUNTO")` $\rightarrow$ `settleHandShowdown` (`betting-responses.ts:46-57`) **sin que `activeSeat` llegase jamás al asiento humano**.
  2. **Omisión de estado `JUEGO: SKIPPED` y falta de ceremonia propia de `Al Punto` (`lance-declaration.ts:190-205`, `table-transition-beats.ts:85-113` y `TableCenterMat.tsx:92, 192`):** Al entrar en `LANCE_PUNTO`, `advanceAfterPares` dejaba `completedLances.JUEGO` en `undefined` (en vez de `SKIPPED`) y carecía de un hito ceremonial explícito **`Al Punto`** en el centro del tapete.
  3. **Ambigüedad documental en Dejada de Punto (`docs/domain/REGLAS_MUS_ESPECIFICACION.md:147, 170`):** Faltaba explicitar en la especificación formal que una dejada (`No quiero`) en `PUNTO` otorga en el acto el tanto de dejada (`1` o `previousCommittedBet` en reenvite) y, además, al cierre de la mano suma `+1` tanto adicional por el Punto en mesa, salvo salida anticipada (*"¡Fuera!"*).
- **Solución Aplicada (`T-GP-10.2` y `T-GP-12.2`):**
  1. En `@musete/mus-engine`: registrado `completedLances.JUEGO = { lance: "JUEGO", resolution: "SKIPPED", ... }` antes de abrir `LANCE_PUNTO`, actualizado `scoring-settlement.ts` para seleccionar `PUNTO` siempre que `JUEGO` sea `SKIPPED`, y recalibrados `optimal-equity-eval.ts`, `optimal-betting.ts`, `bot-strategy.ts` y `bot-runner.ts` filtrando el universo rival por `paresDeclarations`, exigiendo valor real (`>= 0.70` al abrir / `>= 0.60` tras checks) y obligando al primer defensor con `partnerStillToDefend` a tener `equity >= 0.56` (`Punto >= 27`) antes de decir `QUIERO` (delegando con `NO_QUIERO` en su compañero de detrás con Puntos flojos).
  2. En `apps/client-ui`: incorporados `LanceTransitionPlaque.tsx` y `lance-herald-descriptors.ts` anunciando **`Al Punto`** (*"Nadie lleva 31 · más cerca de 30"*), tira de progreso `Juego: No hay · Punto: En juego`, y etiqueta `showdown-hand-points-{seat}` en `ShowdownRevealedHandsGrid.tsx`.
- **Archivos Afectados:**
  - `packages/mus-engine/src/phases/{lance-declaration,scoring-settlement}.ts`
  - `packages/mus-engine/src/bots/{optimal-equity-eval,optimal-betting,bot-strategy,bot-runner}.ts`
  - `docs/domain/REGLAS_MUS_ESPECIFICACION.md`
  - `apps/client-ui/src/presentation/{table-transition-beats,lance-herald-descriptors}.ts`
  - `apps/client-ui/src/components/table/{TableCenterMat,LanceTransitionPlaque,ShowdownRevealedHandsGrid}.tsx`
- **Barrera Anti-Regresión:**
  - Suite `packages/mus-engine/tests/punto-betting-and-mus-pairs.test.ts` cubriendo el 100 % de las ramas de `LANCE_PUNTO` (`Paso × 4`, `Envido/Reenvido`, `Dejada` con y sin *"¡Fuera!"*, `Quiero`, `Órdago`, desempate por Mano y deferencia de `CPUs`) + escenario E2E en `apps/client-ui/tests/visual-audit-postre-rotation.mjs` validando `Envido 2 + Quiero (2) -> +3` en `Al Punto` sobre los 5 viewports.

---

### BUG-012 — Orden incorrecto al hablar el Mus en manos normales (rueda individual en lugar de consulta por parejas)
- **Fecha:** 2026-12-21
- **Estado:** `[x]` Resuelto (`T-GP-10.1` / `T-GP-13.1`)
- **Síntoma:**
  - En todas las manos con Mano ya fijada (`musCorridoActive === false`), el turno de hablar Mus saltaba circularmente asiento por asiento (`Mano -> Rival dcha. -> Compañero -> Postre`) en lugar de consultarse reglamentariamente **por parejas**.
- **Causa Raíz:**
  1. `packages/mus-engine/src/core/turn-order.ts:48-55` definía únicamente `getSpeakingOrder(manoSeat)` (`[manoSeat, (manoSeat+1)%4, (manoSeat+2)%4, (manoSeat+3)%4]`).
  2. `packages/mus-engine/src/phases/mus-phase.ts:128-129` (`handleSpeakMus`) calculaba el siguiente hablante con `getSpeakingOrder(hand.manoSeat)` sin distinguir `hand.musCorridoActive`.
- **Solución Aplicada (`T-GP-10.1`):**
  1. Creado y exportado `getMusSpeakingOrder(manoSeat, musCorridoActive)` en `packages/mus-engine/src/core/turn-order.ts`: devuelve `[M, (M+1)%4, (M+2)%4, (M+3)%4]` exclusivamente en *Mus corrido y sin señas*, y **`[M, (M+2)%4, (M+1)%4, (M+3)%4]`** en todas las manos con Mano fijada (`Pareja de la Mano -> Pareja del Postre`), conectado en `handleSpeakMus` (`mus-phase.ts`).
  2. Enriquecido `BotTurnView` con `musResponses` en `bot-types.ts`, `bot-runner.ts` y `optimal-mus-discard.ts`, y actualizados `REGLAS_MUS_ESPECIFICACION.md` y `rules-manual-content.ts`.
- **Archivos Afectados:**
  - `packages/mus-engine/src/core/turn-order.ts`
  - `packages/mus-engine/src/phases/mus-phase.ts`
  - `packages/mus-engine/src/bots/{bot-types,bot-runner,optimal-mus-discard}.ts`
  - `docs/domain/REGLAS_MUS_ESPECIFICACION.md`
  - `apps/client-ui/src/components/rules/rules-manual-content.ts`
- **Barrera Anti-Regresión:**
  - Suite `packages/mus-engine/tests/punto-betting-and-mus-pairs.test.ts` para las 4 rotaciones de `manoSeat (0..3)` y verificación E2E multi-ventana `verifyMusPairSpeakingOrder` en `apps/client-ui/tests/visual-audit-postre-rotation.mjs`.

---

### BUG-013 — Monedillas de Amarracos encerradas dentro de las cajas de jugador y alineadas en hilera solapada antinatural
- **Fecha:** 2026-12-21
- **Estado:** `[x]` Resuelto (`T-GP-11.1` / `T-GP-13.1`)
- **Síntoma:**
  - Las monedillas físicas de Plata (`5`) y Cobre (`1`) estaban renderizadas *dentro* de los contenedores de madera de cada asiento y dispuestas en fila lineal con solape negativo (`-space-x-1`).
- **Causa Raíz:**
  1. `TopPartnerPod.tsx`, `SideRivalRail.tsx`, `ViewerStatusStrip.tsx` y `TableSeatAvatar.tsx` montaban `<SeatAmarracosBadge>` en el interior de `[data-testid="table-seat-{seat}"]`.
  2. `SeatAmarracosBadge.tsx` usaba un único `inline-flex -space-x-1` unidimensional.
- **Solución Aplicada (`T-GP-11.1`):**
  1. Creado `apps/client-ui/src/components/table/TableCoinCluster.tsx` (eliminando `SeatAmarracosBadge.tsx`) con `getCoinRowDistribution(count)` sin solape entre monedas (`gap-[2.5px]` / `gap-[3px]`): `[1]`, `[2]`, `[1, 2]`, `[2, 2]`, `[2, 3]`, `[3, 3]`, `[3, 4]`, `[4, 4]`.
  2. Extraídas las monedillas al paño verde **fuera** de `[data-testid^="table-seat-"]` en `PortraitTableLayout.tsx`, `LandscapeTableLayout.tsx` y `DesktopTableLayout.tsx`: delante de `PlayerHandFan` (`in-front-of-hand`) para el jugador local y debajo de la caja (`below-seat`) para los otros 3 asientos.
- **Archivos Afectados:**
  - `apps/client-ui/src/components/table/TableCoinCluster.tsx` (reemplaza a `SeatAmarracosBadge.tsx`)
  - `apps/client-ui/src/components/cards/{TopPartnerPod,SideRivalRail,ViewerStatusStrip}.tsx`
  - `apps/client-ui/src/components/table/{TableSeatAvatar,PortraitTableLayout,LandscapeTableLayout,DesktopTableLayout}.tsx`
  - `apps/client-ui/tests/{visual-audit-geometry,visual-audit-coin-formations}.mjs`
- **Barrera Anti-Regresión:**
  - Tests unitarios en `game-table-ui.test.tsx` + auditoría geométrica Playwright en `visual-audit-geometry.mjs` y `visual-audit-coin-formations.mjs` (`17`, `28` y `34` piedras en los 5 viewports, cero solape `<svg data-coin>` y cero anidamiento en `table-seat-*`).

---

### BUG-014 — Colisión del mazo físico con las cartas y abanicos de los jugadores según la silla del Postre
- **Fecha:** 2026-12-21
- **Estado:** `[x]` Resuelto (`T-GP-11.2` / `T-GP-13.1`)
- **Síntoma:**
  - Según qué silla ocupase el Postre/Mano, `[data-testid="table-physical-deck"]` se montaba encima de `PlayerHandFan`, `RivalCardBackFan` o cajas laterales.
- **Causa Raíz:**
  1. `DeckDealChoreographyLayer.tsx` compartía `getSeatAnchor` entre el mazo y el aterrizaje de cartas en `SHUFFLING`/`CUTTING`/`DEALING`.
  2. `deck-choreography-anchors.ts` tenía coordenadas en `landscape`, `desktop` y `portrait` que invadían cartas/raíles, además de desfase de `visualViewport` al rotar orientación.
- **Solución Aplicada (`T-GP-11.2` y `T-GP-13.1`):**
  1. Creado `PhysicalDeckStack.tsx` y separado `getCardFlightTargetAnchor` de `getDeckLeftOfSeatAnchor` / `getDeckDealerOrCutterAnchor` en `deck-choreography-anchors.ts` con 4 bolsillos interiores libres en `Portrait`, `Landscape` (`x = 21.5% / 78.5%`) y `Desktop`, más sincronización inmediata de `useResponsiveTable.ts` y `key={density}`.
  2. Añadida matriz Playwright `4 sillas del Postre × 5 viewports` (`20` combinaciones) con `rectsOverlapStrict` (`< 1px`, tolerancia `0`) en `visual-audit-geometry.mjs`.
- **Archivos Afectados:**
  - `apps/client-ui/src/components/table/{deck-choreography-anchors,DeckDealChoreographyLayer,PhysicalDeckStack}.tsx`
  - `apps/client-ui/src/hooks/useResponsiveTable.ts`
  - `apps/client-ui/tests/{visual-audit-checks,visual-audit-geometry,visual-audit-postre-rotation,visual-audit-playwright}.mjs`
- **Barrera Anti-Regresión:**
  - Matriz Playwright `4 sillas × 5 viewports` integrada en `pnpm run test:visual` verificando `< 1px` de solape frente a naipes propios, abanicos rivales, monedas, cajas de asiento, `table-center-mat` y `betting-action-bar`.

---

### BUG-015 — Solapamiento vertical en navegadores móviles con barra de direcciones visible (`~360×670`) y exceso de elementos redundantes
- **Fecha:** 2026-12-21
- **Estado:** `[x]` Resuelto (`Fase UI-5` / `T-UI-5.1..5.3`)
- **Síntoma:**
  - En teléfonos reales con la barra de URL del navegador visible (ej. Brave en Android, `100dvh ≈ 670px`), los elementos se montaban en pantalla: el aviso `"Sin señas · Mus corrido y sin señas"` pisaba el borde superior de `TableCenterMat`, y en el flanco derecho el bocadillo `"Envido 2"` + `"Mazo 15"` colisionaban encima del cuarto naipe propio. Además, la barra superior repetía el tanteo (ya visible con las fichas físicas) y el lance activo (ya visible en el centro), mientras el recuadro inferior (`116px`) consumía demasiado espacio vertical cuando hablaba otro jugador.
- **Causa Raíz:**
  1. `CompactTableHeader` (`44px` + gap) y `BettingActionBar` (`116px` + gap, forzada por un `BetStepper` de 2 filas) restaban `~172px` al tapete, dejando apenas `~484px` útiles con la barra del navegador abierta.
  2. `TactileSignalsDrawer` posicionaba `signals-prohibited-notice` con coordenadas rígidas `fixed top-[142px] left-1/2`.
  3. `SideRivalRail` colocaba `SeatVoiceBubble` debajo de `TableCoinCluster`, empujando la voz hacia el bolsillo inferior del mazo y las cartas propias.
- **Solución Aplicada (`T-UI-5.1..5.3`):**
  1. Eliminada la barra superior (`CompactTableHeader`, `TableHeaderControls`, `AmarracosScoreboard`, `StoneCounter`) en los 3 layouts y creado `FloatingTableMenu.tsx` (`44×44px` de 3 puntos en `top-2 right-2 z-30` sobre `<main>`).
  2. Reducida `BettingActionBar.tsx` de `116px` a `62px` en Portrait (`-46.6%`) y adaptado `BetStepper.tsx` a una única fila táctil (`44×44px` mínimo por botón), liberando `+104px` de altura de paño.
  3. Movido `signals-prohibited-notice` al flujo normal de `TableCenterMat.tsx`, colocado `FloatingSignalsTrigger` en `top-2 left-2 z-30`, ajustado `SeatVoiceBubble` (`placement="above"`) en `SideRivalRail.tsx`, escalado `hand-mobile` con `min(22.5vw, 11.8dvh)` y centrado los bolsillos del mazo en `deck-choreography-anchors.ts`.
- **Archivos Afectados:**
  - `apps/client-ui/src/components/table/{FloatingTableMenu,BettingActionBar,TableCenterMat,TactileSignalsDrawer,PortraitTableLayout,LandscapeTableLayout,DesktopTableLayout,SeatVoiceBubble,SpanishCard,PlayerHandFan,deck-choreography-anchors}.tsx`
  - `apps/client-ui/src/components/controls/{BetStepper,LanceBetControls}.tsx`
  - `apps/client-ui/src/components/cards/{TopPartnerPod,SideRivalRail}.tsx`
  - `apps/client-ui/tests/{game-table-ui.test.tsx,visual-audit-checks.mjs,visual-audit-geometry.mjs,visual-audit-scenarios.mjs,visual-audit-coin-formations.mjs}`
- **Barrera Anti-Regresión:**
  - `visual-audit-geometry.mjs` valida mecánicamente `betting-action-bar.height <= 76px` y `< 1px` de colisión de `table-options-menu-button` y `signalsTrigger` contra asientos, monedas, mazo y centro, incluyendo auditoría explícita de `BetStepper` en `360×780` y `360×670`.

---

### BUG-016 — Fallo al abrir la versión web en móviles por `vite preview` atado a `localhost` y desincronización de hashes entre `dist/` y `musete.exe`
- **Fecha:** 2026-12-21
- **Estado:** `[x]` Resuelto (`Fase UI-5` cierre LAN/Mobile)
- **Síntoma:**
  - Tras actualizar `apps/client-ui`, la interfaz web cargaba con normalidad en escritorio pero fallaba al abrirse desde dispositivos móviles en la red local (`:4173`).
- **Causa Raíz:**
  1. `apps/client-ui/vite.config.ts` definía `host: true` en `server` (`:5173`) pero carecía de bloque `preview`, haciendo que `vite preview` (`:4173`) escuchara exclusivamente en `127.0.0.1` (accesible en escritorio pero inaccesible por IP LAN desde móvil).
  2. `src-tauri/build.rs` no emitía `cargo:rerun-if-changed` sobre `../apps/client-ui/dist`, y `musete.exe` no había sido recompilado tras `build:web`, pudiendo mezclar el `index.html` embebido anterior con un directorio `dist/` cuyos hashes `/assets/index-*.js` habían cambiado (además de mantener `musete-pwa-v4` en `sw.js`).
- **Solución Aplicada:**
  1. Añadido `preview: { port: 4173, strictPort: false, host: true }` en `apps/client-ui/vite.config.ts`.
  2. Añadidos `cargo:rerun-if-changed` sobre `../apps/client-ui/dist/{index.html,sw.js,assets}` en `src-tauri/build.rs`, priorizado `apps/client-ui/dist` fresco en `resolve_static_dist_dir` (`src-tauri/src/state.rs`) y asegurada resolución coherente de un único origen en `lookup_asset_bytes` (`src-tauri/src/http_ws_server.rs`).
  3. Incrementada la versión de caché a `musete-pwa-v5` en `apps/client-ui/public/sw.js`, añadidos fallbacks `100vh`/`min-w-[44px]` y recompilado `src-tauri/target/release/musete.exe` limpio.
  4. Añadido padding superior (`pt-3.5` en Portrait/Desktop y `pt-1.5` en Landscape) al contenedor del compañero superior para escalonarlo visualmente bajo los botones flotantes de esquina.
- **Archivos Afectados:**
  - `apps/client-ui/vite.config.ts`, `apps/client-ui/public/sw.js`, `apps/client-ui/src/styles.css`
  - `src-tauri/build.rs`, `src-tauri/src/state.rs`, `src-tauri/src/http_ws_server.rs`
  - `apps/client-ui/src/components/table/{PortraitTableLayout,LandscapeTableLayout,DesktopTableLayout,TactileSignalsDrawer,deck-choreography-anchors}.tsx`
- **Barrera Anti-Regresión:**
  - `cargo test` (`lan_server_and_mdns.rs`), `multiplayer-pwa.test.ts` (`musete-pwa-v5`), recompilación completa `pnpm run build:desktop` y suite Playwright `pnpm run test:visual`.

---

### BUG-017 — `ERR_CONNECTION_TIMED_OUT` entre móviles Android en LAN y selector de coexistencia Wi-Fi / Punto de acceso
- **Fecha:** 2026-12-21
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  - Al hospedar una partida desde el APK de Android (`192.168.10.243:4173`), el PC (`192.168.10.135`) se conectaba desde navegador y app nativa, pero un segundo móvil Android en el mismo router sufría `ERR_CONNECTION_TIMED_OUT`. Además, al convivir Wi-Fi y Punto de acceso (*Hotspot*), faltaba elegir Wi-Fi por defecto y mostrar un selector limpio (`Wi-Fi` / `Punto de acceso`) únicamente cuando ambos modos estuvieran activos a la vez.
- **Causa Raíz:**
  1. En Android, `MainActivity.kt` no adquiría `WifiManager.WifiLock` (`WIFI_MODE_FULL_LOW_LATENCY`), `WifiManager.MulticastLock` ni `FLAG_KEEP_SCREEN_ON`: el chip Wi-Fi entraba en ahorro de energía DTIM descartando tramas ARP broadcast/multicast entre móviles (sumado al posible *AP Isolation* intra-banda 5 GHz del router).
  2. `src-tauri/src/network_interfaces.rs` priorizaba `"hotspot"` (`100`) por encima de `"wifi"` (`92`), no clasificaba interfaces de Hotspot concurrente Android 11+ (`wlan1`, `wlan2`, `softap*`, `rndis*`) ni filtraba `clat*`, y `QrInviteCard.tsx` no refrescaba interfaces en caliente ni ocultaba/mostraba el selector específicamente ante la convivencia simultánea de Wi-Fi y Hotspot.
- **Solución Aplicada:**
  1. Implementada adquisición/liberación automática en `onResume`/`onPause`/`onDestroy` de `WifiLock` (`WIFI_MODE_FULL_LOW_LATENCY` / `WIFI_MODE_FULL_HIGH_PERF`), `MulticastLock` y `FLAG_KEEP_SCREEN_ON` en `src-tauri/gen/android/app/src/main/java/com/musete/app/MainActivity.kt`.
  2. Ajustado `src-tauri/src/network_interfaces.rs` para priorizar `wifi` (`100`) sobre `lan` (`96`) y `hotspot` (`92`), clasificar `wlan1`, `wlan2`, `softap*`, `rndis*` y subred `192.168.43.x` como `"hotspot"` y descartar `clat*`.
  3. Actualizado `apps/client-ui/src/components/QrInviteCard.tsx` con refresco dinámico de interfaces (`getLanInterfaces()` cada `3s` y en `focus`/`visibilitychange`/`online`), selección automática de Wi-Fi cuando hay Wi-Fi (o Hotspot directo si solo hay Hotspot) y selector segmentado táctil `Wi-Fi` / `Punto de acceso` visible **exclusivamente** cuando ambos conviven.
- **Archivos Afectados:**
  - `src-tauri/gen/android/app/src/main/java/com/musete/app/MainActivity.kt`
  - `src-tauri/src/network_interfaces.rs`
  - `apps/client-ui/src/components/QrInviteCard.tsx`
  - `apps/client-ui/tests/lobby-ui.test.tsx`
  - `scripts/verify-packaging.mjs`
- **Barrera Anti-Regresión:**
  - Verificación de `createWifiLock`, `createMulticastLock` y `FLAG_KEEP_SCREEN_ON` en `scripts/verify-packaging.mjs`, test unitario en Rust `defaults_to_wifi_when_coexisting_with_hotspot_and_rejects_cellular_or_virtual` y test UI en `apps/client-ui/tests/lobby-ui.test.tsx`.

---

### BUG-018 — Caída de WebSocket tras avanzar la partida en Host Android (`WebSocket is not open`) y bloqueo de reconexión
- **Fecha:** 2026-12-21
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  - Con un móvil Android actuando como Host (`192.168.10.243:4173`) y 3 invitados conectados (navegador móvil, navegador de PC y app Windows), todos entran a la sala y arrancan la primera mano, pero pasados ~20–40 segundos sin tráfico continuo se pierde la conexión en el invitado móvil (*"Recuperando conexión con la mesa local..."* seguido de *"WebSocket is not open"* al pulsar `Mus`/`Corto`) sin lograr retomar la sesión.
- **Causa Raíz (Múltiple):**
  1. **Expiración de caché ARP (`~30s`) + desactivación por inactividad de `WIFI_MODE_FULL_LOW_LATENCY` / liberación en `onPause()`:** No existía latido `PING`/`PONG` en la conexión WebSocket. Durante las pausas naturales pensando jugada (`20–40s`), la tabla ARP entre ambos móviles expiraba a `STALE`/`PROBE`, `WIFI_MODE_FULL_LOW_LATENCY` reducía actividad ante ausencia de paquetes y cualquier evento `onPause()` en `MainActivity.kt` soltaba `wifiLock`/`multicastLock` (además de carecer de `PowerManager.PARTIAL_WAKE_LOCK`).
  2. **Carreras, ausencia de timeout TCP y abandono en `WsClientTransport` (`ws-client-transport.ts`):**
     - `new WebSocket(wsUrl)` carecía de *connect timeout* (quedándose hasta `30–60s` colgado en `CONNECTING` ante un `SYN` perdido).
     - `ws.onclose` asignaba `this.socket = null` sin comprobar `if (this.socket !== ws) return`, machacando sockets recién reconectados cuando expiraba un socket anterior.
     - Pulsar `Mus` o `Corto` durante `RECONNECTING` lanzaba el error crudo en inglés `"WebSocket is not open"` (solapándose además con el banner superior en `App.tsx`) y, tras agotarse `maxAttempts`, el cliente dejaba de reintentar definitivamente.
  3. **Bloqueo silencioso tras recargar página (`host-peer-registry.ts`):** `tryReconnectSession` no reiniciaba `lastProcessedSeqBySeat[matchedSeat] = -1`, por lo que si un invitado recargaba el navegador (`seq` reiniciado a `2`), el Host descartaba sus acciones por tener `seq <= lastProcessedSeqBySeat`.
- **Solución Aplicada:**
  1. Retenidos `PowerManager.PARTIAL_WAKE_LOCK` + `WifiLock` + `MulticastLock` + `FLAG_KEEP_SCREEN_ON` durante todo el ciclo `onCreate`..`onDestroy` en `MainActivity.kt` (sin soltarlos en `onPause()`).
  2. Activado `TCP_NODELAY` (`ListenerExt::tap_io`) y envío periódico de tramas RFC 6455 `Message::Ping` cada `8s` desde `axum` en `src-tauri/src/http_ws_server.rs`.
  3. Reconstruido `WsClientTransport` (`ws-client-transport.ts` + `ws-client-keepalive.ts`, ambos `< 240` lín.) con: latido bidireccional `PING`/`PONG` cada `5s` (manteniendo viva la tabla ARP `< 30s` y detectando sockets *half-open* en `14s`), timeout de conexión de `3.5s`, guarda estricta `this.socket === ws`, reintentos continuos sin rendirse una vez dentro de partida, escucha de `online`/`focus`/`visibilitychange`, y encolado automático de la jugada pulsada durante `RECONNECTING` (eliminando `"WebSocket is not open"`).
  4. Reiniciado `this.lastProcessedSeqBySeat[matchedSeat] = -1` en `HostPeerRegistry.tryReconnectSession` y desplazado `errorBanner` (`top-14`) cuando `connectionState === "RECONNECTING"` en `App.tsx`.
- **Archivos Afectados:**
  - `src-tauri/gen/android/app/src/main/java/com/musete/app/MainActivity.kt`
  - `src-tauri/src/http_ws_server.rs`
  - `apps/client-ui/src/adapters/{ws-client-transport,ws-client-keepalive}.ts`
  - `apps/client-ui/src/host/host-peer-registry.ts`
  - `apps/client-ui/src/App.tsx`
  - `apps/client-ui/tests/ws-reconnect-resilience.test.ts`
- **Barrera Anti-Regresión:**
  - Suite `apps/client-ui/tests/ws-reconnect-resilience.test.ts` validando timeout de handshake, inmunidad ante `ws.onclose` obsoletos, latido `PING`/`PONG`, encolado de jugadas en reconexión y reinicio de `lastProcessedSeqBySeat` tras recarga, más verificación de `PARTIAL_WAKE_LOCK` en `scripts/verify-packaging.mjs`.

---

### BUG-019 — Salas creadas desde Android invisibles por mDNS en Windows y URL/QR `http://tauri.localhost` al unirse como invitado en app nativa
- **Fecha:** 2026-12-21
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  1. Al crear una sala desde la app de Android, la app de Windows no la mostraba en *"Mesas abiertas cerca de ti"* (como si no re-escaneara la red Wi-Fi o Android no anunciara su IP real).
  2. Al unirse manualmente por IP + PIN desde la app nativa de Windows (`Invitado en mesa`), el panel `QrInviteCard` mostraba `http://tauri.localhost/?pin=XXXX` y generaba el código QR con esa URL interna inválida.
- **Causa Raíz:**
  1. **Restricción SELinux sobre `getifaddrs()` en Android 11+ (`network_interfaces.rs`):** `local_ip_address::list_afinet_netifas()` utiliza un socket Netlink `RTM_GETLINK`, bloqueado por SELinux en Android 11+ (`EACCES`). Al devolver `Err`, `detect_lan_ipv4_candidates()` devolvía `Vec::new()`, haciendo que `MdnsAdvertiser::register` registrase `"127.0.0.1"` en lugar de la IP Wi-Fi/Hotspot del teléfono.
  2. **Ausencia de re-anuncio y re-consulta periódica en mDNS (`mdns_service.rs`):** `daemon.browse()` y `daemon.register()` solo se invocaban una vez al montar la pantalla; si un paquete UDP multicast `224.0.0.251:5353` se perdía en Wi-Fi o la sala se creaba después, el navegador mDNS no volvía a consultar activamente cada pocos segundos.
  3. **Fallback a `window.location.origin` en invitados Tauri (`use-session-store.ts` y `QrInviteCard.tsx`):** `joinRemoteLanRoom` dejaba `selectedQrUrl: null` y `hostServerInfo: null`, por lo que `QrInviteCard` caía en `window.location.origin` (`http://tauri.localhost` en WebView2/Android).
- **Solución Aplicada:**
  1. Añadido `probe_udp_lan_candidates()` en `src-tauri/src/network_interfaces.rs` mediante sondas en tabla de rutas kernel con `UdpSocket::connect` (100 % permitido en Android 11–15 sin Netlink), detectando siempre la IP real de Wi-Fi (`wlan0`) y/o Punto de acceso (`ap0`/`swlan0`).
  2. Actualizado `src-tauri/src/mdns_service.rs` con `enable_addr_auto()`, tarea de re-anuncio periódico cada `3s` en `MdnsAdvertiser` con IPs refrescadas, y bucle de re-consulta activa cada `4s` en `start_mdns_browser` filtrando direcciones loopback/link-local.
  3. Añadido `buildHttpInviteUrlFromWsUrl(targetWsUrl, normalizedPin)` en `session-url-helpers.ts` y asignado a `selectedQrUrl` dentro de `joinRemoteLanRoom` (`use-session-store.ts`), bloqueando además `tauri.localhost` como fallback en `QrInviteCard.tsx`.
- **Archivos Afectados:**
  - `src-tauri/src/network_interfaces.rs`
  - `src-tauri/src/mdns_service.rs`
  - `apps/client-ui/src/store/{session-url-helpers,use-session-store}.ts`
  - `apps/client-ui/src/components/QrInviteCard.tsx`

---

### BUG-020 — Destello simultáneo de los 4 bocadillos de Pares / Juego al decir `No quiero` a un envite y pasar al conteo
- **Fecha:** 2026-12-22
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  - Al decir `No quiero` a un envite (especialmente al cerrar `La Chica` hacia `Los Pares` / `El Juego`, o al cerrar `Los Pares` hacia `El Juego`, y de forma análoga con `Quiero` o el último `Paso`), se muestran durante un instante (`~280ms`) todos los mensajes de `Pares: Sí/No` o `Juego: Sí/No` en los 4 asientos a la vez (ocultando además el propio bocadillo `"No quiero"`), desaparecen de golpe y acto seguido arranca el conteo 1 a 1 de Mano a Postre.
- **Causa Raíz:**
  1. En `@musete/mus-engine` (`lance-declaration.ts`), cuando se cierra `LANCE_CHICA` o `LANCE_PARES` (vía `handleLanceNoQuiero`, `handleLanceQuiero` o `handleLancePaso`), el mismo lote síncrono `recentEvents` concatena primero `BET_RESPONSE` / `DEJADA_AWARDED` / `LANCE_PASO_SPOKEN` y **detrás** los 4 eventos `PARES_DECLARED` (y los 4 `JUEGO_DECLARED` si Pares se omite).
  2. En `table-transition-beats.ts`, el paso inicial de asentamiento de voz previa (`CHICA_VOICE_SETTLE_MS = 280ms`) definía `suppressEventSpeech: false` y `speechOverrides: null`. Durante esos `280ms`, `useTablePresentation.ts` invocaba `getLatestSpeechDescriptorForSeat(recentEvents, seat)` recorriendo `recentEvents` **de atrás hacia delante**: al estar `PARES_DECLARED` / `JUEGO_DECLARED` al final del array, los 4 asientos coincidían simultáneamente con `Pares: Sí/No` o `Juego: Sí/No` (pisando incluso el `"No quiero"` del defensor) hasta que en `t = 280ms` entraba `appendOneByOneDeclarationRound` con `suppressEventSpeech: true` y `speechOverrides: {}`.
  3. Adicionalmente, `filterEventsForCurrentLanceSpeech` (`table-presentation-types.ts`) no filtraba los eventos automáticos en lote `PARES_DECLARED` / `JUEGO_DECLARED` ni contemplaba transiciones `LANCE_* -> HAND_SHOWDOWN` (`isShowdownPhase`), pudiendo re-montar las 4 voces simultáneamente fuera de la coreografía 1 a 1 o en modo `Apagadas`.
- **Solución Aplicada:**
  1. Añadido `buildClosingVoiceOverridesBeforeDeclarations(recentEvents, epoch)` en `apps/client-ui/src/presentation/table-transition-beats.ts` para extraer únicamente la voz de cierre previa a las declaraciones (`"No quiero"`, `"Quiero"` o `"Paso"`) y fijado `suppressEventSpeech: true` + `speechOverrides` explícito en el paso `CHICA_VOICE_SETTLE_MS`.
  2. Endurecido `filterEventsForCurrentLanceSpeech` en `apps/client-ui/src/presentation/table-presentation-types.ts` excluyendo `PARES_DECLARED` y `JUEGO_DECLARED` del fallback directo de eventos (de modo que solo `appendOneByOneDeclarationRound` gobierne su aparición 1 a 1) y limpiando también tras `PHASE_CHANGED` hacia fases de recuento (`isShowdownPhase`).
- **Archivos Afectados:**
  - `apps/client-ui/src/presentation/table-transition-beats.ts`
  - `apps/client-ui/src/presentation/table-presentation-types.ts`
  - `apps/client-ui/tests/table-declaration-choreography.test.tsx`
- **Barrera Anti-Regresión:**
  - Tests en `apps/client-ui/tests/table-declaration-choreography.test.tsx` verificando que tras `LANCE_NO_QUIERO` en `LANCE_CHICA` y `LANCE_PARES` solo el defensor muestra `"No quiero"` en `t = 0ms` (`null` en los otros 3 asientos) antes de iniciar la declaración progresiva 1 a 1 de Mano a Postre.

---

### BUG-021 — Orden de defensa según Mano en vez de a la derecha del apostador, salto en `No quiero`, `"Descarto X"` retenido y textos de paso/reenvite
- **Fecha:** 2026-12-23
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  1. Al envidar, subir o lanzar órdago (especialmente tras cortar un jugador distinto de Silla 1 en Mus corrido), respondía primero el miembro de la pareja rival más cercano a la Mano en lugar del jugador situado inmediatamente a la derecha de quien apostó.
  2. Al rechazarse un envite (`No quiero`), la mesa saltaba casi al instante (`0ms`–`320ms`) al siguiente lance o al recuento sin pausa para procesar la dejada.
  3. Durante `DISCARD`, los primeros bocadillos `"Descarto X"` se borraban al llegar el evento del siguiente jugador y el 3.º quedaba congelado en pantalla hasta que el 4.º jugador descartaba.
  4. En el acta de recuento, Pares, Juego y Punto en paso no mostraban `"En paso (+X)"` como Grande y Chica, y un reenvite rechazado no se distinguía de una dejada simple de 1 piedra.
- **Causa Raíz:**
  1. `handleLanceEnvidoOrReenvido` y `handleLanceOrdago` (`betting-offers.ts`) seleccionaban `getTeamEligibleSeats(betting, opposingTeam)[0]`, que hereda el orden desde `manoSeat` en vez de girar en sentido antihorario desde `nextSeat(seat)`.
  2. `presentation-timing.ts` y `table-transition-beats.ts` carecían de un paso de retención análogo a `QUIERO_ACCEPTED_HOLD_MS` para `DEJADA_AWARDED` y `BET_RESPONSE(NO_QUIERO)`.
  3. `useTablePresentation.ts` leía `"Descarto X"` directamente del último lote `recentEvents` sin temporizador individual por asiento.
  4. `lance-settlement-calc.ts` no diferenciaba `resolution === "PASS"` frente a `"UNCONTESTED"` en Pares/Juego ni `dejadaPointsAwarded >= 2` (reenvite rechazado) frente a `1`.
- **Solución Aplicada:**
  1. Creado `getOpposingEligibleSeatsFromRight(betting, actorSeat)` en `betting-helpers.ts` e integrado en `betting-offers.ts`.
  2. Añadidos `NO_QUIERO_HOLD_MS = 1050` y `FIRST_NO_QUIERO_BEAT_MS = 450` en `presentation-timing.ts` y `table-transition-beats.ts` con placa `"Envite no querido (+1 piedra)"` / `"Reenvite no querido (+N piedras)"`.
  3. Extraído `useDiscardAnimations.ts` con temporizador independiente por asiento (`DISCARD_SPEECH_HOLD_MS = 1400`) y excluido `DISCARD_SUBMITTED` del fallback perpetuo de eventos.
  4. Actualizados `lance-settlement-calc.ts` y `scoring-settlement.ts` para mostrar `"En paso (+X)"` en todos los lances pasados y `"Reenvite no querido (+N)"` / `"No se quiso (+1)"` con suma exacta en Pares, Juego y Punto.
- **Archivos Afectados:**
  - `packages/mus-engine/src/phases/{betting-helpers,betting-offers,lance-settlement-calc,scoring-settlement}.ts`
  - `apps/client-ui/src/presentation/{presentation-timing,table-presentation-types,table-transition-beats,useDiscardAnimations,useTablePresentation}.ts`
- **Barrera Anti-Regresión:**
  - Aserciones añadidas en `betting-ordago.test.ts`, `punto-betting-and-mus-pairs.test.ts`, `table-choreography-and-voices.test.tsx`, `table-declaration-choreography.test.tsx` y `visual-audit-playwright.mjs`.

---

### BUG-022 — Aviso de seña flotando permanentemente, cartas visibles antes de terminar el reparto y recorte de declaraciones en compañero
- **Fecha:** 2026-12-23
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  1. Al emitir una seña táctil, el mensaje superior (`active-signal-banner`) se quedaba flotando indefinidamente en el dispositivo que la había enviado durante toda la mano.
  2. Durante el reparto inicial y la reposición de descartes, las cartas propias se veían por su cara desde el primer naipe recibido en lugar de permanecer por el dorso hasta que los 4 jugadores tuviesen sus 4 cartas y darse la vuelta con animación.
  3. El texto `Mano X · Fase` en `TableCenterMat` era redundante con el recuadro central, y en el asiento del compañero (`TopPartnerPod`) las declaraciones de Pares y Juego a la derecha de `Compañero` ensanchaban demasiado la caja y se cortaban.
- **Causa Raíz:**
  1. `MatchState.lastSignal` se conserva durante toda la mano para permitir que un rival pulse *«Cazar seña»*, y `TactileSignalsDrawer.tsx` renderizaba `visibleSignal` sin temporizador de auto-ocultación.
  2. `table-presentation-plan.ts` solo controlaba `viewerConcealedSlots` (visibilidad del slot) pero carecía de `viewerFaceDownSlots` y de un paso dedicado de volteo (`DEAL_REVEAL_FLIP_MS`) al completarse las 4 cartas.
  3. `TableCenterMat.tsx` renderizaba una cabecera de texto plano adicional fuera del recuadro central, y `TopPartnerPod.tsx` / `ViewerStatusStrip.tsx` concatenaban `Pares` y `Juego` en la misma fila horizontal (`overflow-hidden whitespace-nowrap`).
- **Solución Aplicada:**
  1. Añadido temporizador de auto-cierre (`SIGNAL_BANNER_AUTO_DISMISS_MS = 3800ms`) en `TactileSignalsDrawer.tsx` reactivado únicamente ante eventos frescos `SIGNAL_EMITTED` / `SIGNAL_INTERCEPTED`.
  2. Incorporado `viewerFaceDownSlots` y paso `DEAL_REVEAL_FLIP_MS = 380ms` en `table-presentation-plan.ts`, `presentation-timing.ts`, `PlayerHandFan.tsx` y `SpanishCard.tsx` (mostrando `/cards/reverso.svg` hasta que todos tienen 4 cartas y animando el giro a la cara real).
  3. Creado `HandTurnCounterBadge` (`data-testid="hand-turn-counter"`) ubicado según orientación (`Portrait` a la derecha del nombre, `Desktop` encima del bloque de lances y `Landscape` a la derecha del bloque de lances), eliminado el texto redundante en `TableCenterMat.tsx` añadiendo `center-phase-box` (incluyendo conteo de `Pares` y `Juego`), y movidas las declaraciones de `Pares: Sí/No` y `Juego: Sí/No` a una nueva fila inferior (`data-testid="seat-declarations-{seat}"`) en `TopPartnerPod.tsx`, `ViewerStatusStrip.tsx` y `TableSeatAvatar.tsx`.
- **Archivos Afectados:**
  - `apps/client-ui/src/components/table/{TactileSignalsDrawer,SpanishCard,PlayerHandFan,TableCenterMat,LanceTransitionPlaque,TableSeatAvatar,PortraitTableLayout,LandscapeTableLayout,DesktopTableLayout}.tsx`
  - `apps/client-ui/src/components/cards/{TopPartnerPod,ViewerStatusStrip}.tsx`
  - `apps/client-ui/src/presentation/{presentation-timing,table-presentation-types,table-presentation-plan,useTablePresentation}.ts`
- **Barrera Anti-Regresión:**
  - Verificaciones unitarias y geométricas en `table-choreography-and-voices.test.tsx`, `visual-audit-checks.mjs`, `visual-audit-geometry.mjs` y `visual-audit-playwright.mjs`.

---

### BUG-023 — Aparición visual prematura en la mesa de las piedras del recuento de lances antes de la siguiente mano
- **Fecha:** 2026-12-23
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  - Al cerrarse el último lance disputado (o al omitirse Pares/Juego rumbo al recuento), las piedras ganadas en los lances al cierre de la mano aparecían visualmente sobre el tapete (`TableCoinCluster`) antes de abrirse siquiera el modal de recuento de lances, cuando en la mesa activa solo deben cobrarse en el acto las piedras de envites no queridos (dejadas) y las piedras del recuento de lances deben añadirse en dicho recuento y reflejarse visualmente sobre el paño a partir de la siguiente mano.
- **Causa Raíz:**
  1. `settleHandShowdown` y `resolveOrdagoShowdown` (`packages/mus-engine/src/phases/scoring-settlement.ts`) actualizan `MatchState.scores` en el mismo lote síncrono de transición hacia `HAND_SHOWDOWN` / `ORDAGO_SHOWDOWN` (incluyendo cuando se encadenan declaraciones 1 a 1 de Pares/Juego omitidos o pausas de `Quiero` de `3000ms`).
  2. `resolveViewAmarracos` (`apps/client-ui/src/components/table/table-helpers.ts`) leía directamente `playerView.scores` / `playerView.physicalAmarracos`, pintando las monedas del recuento final sobre el paño durante toda la coreografía previa al acta y mientras la mano seguía en fase de recuento.
- **Solución Aplicada:**
  1. Añadido `preShowdownScores?: TeamMap<number>` en `HandShowdownSummary` (`packages/mus-engine/src/types/state.types.ts`, `scoring-settlement.ts` y `packages/shared-protocol/src/schemas/public-view.schema.ts`), preservando el tanteo acumulado antes del recuento final (incluidas todas las piedras de envites no queridos cobradas al instante con `applyImmediateDejadaPoints`).
  2. Actualizado `resolveViewAmarracos` en `apps/client-ui/src/components/table/table-helpers.ts` para calcular las monedas físicas del tapete a partir de `playerView.hand?.showdown?.preShowdownScores ?? playerView.scores`. De este modo, durante la mano solo aumentan en vivo las piedras de dejadas; en `HandShowdownModal` se muestra el desglose y suma del recuento; y al pasar a la siguiente mano (`CONTINUE_AFTER_SHOWDOWN`, donde `hand.showdown` pasa a `null`), las piedras del recuento aparecen visualmente sobre el tapete.
- **Archivos Afectados:**
  - `packages/mus-engine/src/types/state.types.ts`
  - `packages/mus-engine/src/phases/scoring-settlement.ts`
  - `packages/shared-protocol/src/schemas/public-view.schema.ts`
  - `apps/client-ui/src/components/table/table-helpers.ts`
  - `apps/client-ui/tests/table-declaration-choreography.test.tsx`
- **Barrera Anti-Regresión:**
  - Test en `apps/client-ui/tests/table-declaration-choreography.test.tsx` verificando que las monedas en `seat-amarracos-*` no suman los puntos de liquidación durante las declaraciones ni en `HAND_SHOWDOWN`, y que aparecen exactamente al ejecutar `CONTINUE_AFTER_SHOWDOWN`.

---

### BUG-024 — Ajustes de reglamento (apertura en Grande por quien corta, vaca al mejor de 3/5, Piara) y pulido visual de equipos, avisos y acta en 3 columnas
- **Fecha:** 2026-12-23
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  1. Los 4 cerdos se rotulaban como `"Barco"` en lugar de `"Piara"`.
  2. Cuando un jugador distinto de la Mano cortaba el Mus en manos normales, `La Grande` empezaba en la Mano en lugar de empezar en quien cortó y seguir en orden natural desde él (volviendo a la Mano al pasar a `La Chica`).
  3. En la sala no se podía elegir si la vaca era al mejor de 3 o al mejor de 5 debajo del selector de piedras, el motor exigía `gamesPerVaca` victorias en lugar de la mayoría (`Math.ceil(gamesPerVaca / 2)`), y en el acta de recuento el icono de vaca contaba juegos en lugar de separar juegos y vacas.
  4. Los colores de texto de ambos equipos no se diferenciaban con suficiente claridad (faltaba distinguir Pareja A en dorado y Pareja B en plateado).
  5. En el acta de recuento, el texto explicativo de los lances podía saltar debajo del nombre del lance en vez de maquetarse en 3 columnas, el título al ganar juego incluía `(1-3)` / `(2-4)` y `· ¡Fuera!`, y encima de las manos descubiertas aparecía el texto redundante `"Mano: asiento X"`.
  6. Al quedar un lance en paso no se mostraba un aviso central indicándolo, y en el cartel de envite no querido se repetían tanto `(+1 piedra)` arriba como `"En <Lance>"` abajo.
- **Solución Aplicada:**
  1. Actualizado `detectCastizoHandBadge` (`packages/mus-engine/src/evaluators/hand-names.ts`) para devolver `label: "Piara"` con 4 cerdos.
  2. Actualizados `handleSpeakMus` (`mus-phase.ts`) y `enterGrandeLance` (`lance-declaration.ts`) para que quien dice `CORTAR_MUS` sea el primero en hablar en `La Grande` (`getSpeakingOrder(cutterSeat)`), manteniendo el inicio en `manoSeat` a partir de `La Chica`.
  3. Actualizado `scoring-settlement.ts` con `gamesToWinVaca = Math.ceil(state.config.gamesPerVaca / 2)` y `vacasWon`, añadido el selector **Mejor de 3 / Mejor de 5** en `RoomRulesForm.tsx`, y creado `JuegoMarkIcon` en `MusIcons.tsx` para mostrar en `HandShowdownModal.tsx` tanto los juegos ganados como las vacas ganadas.
  4. Aplicados colores de texto diferenciados: dorado (`text-brass-300`) para **Pareja A** y plateado (`text-silver-300`) para **Pareja B** en `LobbySeatCard.tsx`, `SideRivalRail.tsx`, `TopPartnerPod.tsx`, `ViewerStatusStrip.tsx`, `TableSeatAvatar.tsx`, `FloatingTableMenu.tsx`, `HandShowdownModal.tsx` y `ShowdownRevealedHandsGrid.tsx`.
  5. Maquetadas las filas de `HandShowdownModal.tsx` en rejilla de 3 columnas (`grid-cols-[4.25rem_minmax(0,1fr)_auto]`), simplificado `formatTeamLabel` a `"Pareja A"` / `"Pareja B"` y el título de juego ganado a `"<Pareja> gana el juego"`, eliminado `"Mano: asiento X"` en `ShowdownRevealedHandsGrid.tsx` y resaltado el contenedor e insignia de la Mano.
  6. Añadido el paso de aviso `"<Lance> en paso / Queda en paso para el recuento"` en `table-bet-resolution-beats.ts` y `presentation-timing.ts`, y transformado el aviso de dejada en `"Envite a <Lance> no querido / Cobran una piedra de dejada"` (o `"Reenvite a <Lance> no querido"`).
- **Archivos Afectados:**
  - `packages/mus-engine/src/{evaluators/hand-names,phases/mus-phase,phases/lance-declaration,phases/scoring-settlement,core/match-reducer,types/state.types}.ts`
  - `packages/shared-protocol/src/{schemas/public-view.schema,security/project-player-view}.ts`
  - `apps/client-ui/src/components/{RoomRulesForm,GameTableScreen,lobby/LobbySeatCard,icons/MusIcons,cards/SideRivalRail,cards/TopPartnerPod,cards/ViewerStatusStrip,table/TableSeatAvatar,table/FloatingTableMenu,table/HandShowdownModal,table/ShowdownRevealedHandsGrid,table/table-helpers}.tsx`
  - `apps/client-ui/src/presentation/{presentation-timing,table-bet-resolution-beats,table-transition-beats}.ts`
- **Barrera Anti-Regresión:**
  - Tests actualizados en `castizo-variants-and-names.test.ts`, `punto-betting-and-mus-pairs.test.ts`, `scoring-adentro.test.ts`, `game-table-ui.test.tsx`, `table-declaration-choreography.test.tsx` y `lobby-ui.test.tsx`.

---

### BUG-025 — Despliegue dual en GitHub Pages (`App Web` en `/Musete/` y `Política de Privacidad` en `/Musete/privacy/`) y soporte de subruta `BASE_URL`
- **Fecha:** 2026-12-25
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  1. El flujo inicial de `.github/workflows/deploy-pages.yml` invocaba `actions/configure-pages@v5` y solo subía `docs/privacy` en la raíz `/Musete/`, impidiendo que la App Web de Musete y la Política de Privacidad convivieran bajo dos URLs diferenciadas en GitHub Pages.
  2. Las rutas de cartas (`/cards/*.svg`) y del Service Worker (`/sw.js`) estaban fijadas a la raíz `/` del dominio, lo que en un subdirectorio de GitHub Pages (`/Musete/`) provocaría peticiones `404` hacia `https://doblec.github.io/cards/...`.
- **Solución Aplicada:**
  1. Añadido `resolvePublicAssetUrl` y `resolveCardAssetUrl` en `apps/client-ui/src/presentation/card-asset-preloader.ts` basados en `import.meta.env.BASE_URL` (conservando `"/"` por defecto en Tauri Desktop, Android y tests, y resolviendo `"/Musete/..."` al compilar con `vite build --base=/Musete/`).
  2. Actualizados `HomeHeaderMasthead.tsx`, `DeckDealChoreographyLayer.tsx`, `PhysicalDeckStack.tsx`, `SpanishCard.tsx`, `register-sw.ts` y `apps/client-ui/public/sw.js` (que ahora calcula dinámicamente `BASE_PATH` según su propia ubicación y excluye `/privacy` de la interceptación del Service Worker).
  3. Actualizado `.github/workflows/deploy-pages.yml` para compilar `@musete/client-ui` con `--base=/Musete/`, empaquetar `docs/privacy/index.html` dentro de `apps/client-ui/dist/privacy/index.html`, ajustar `dist/manifest.webmanifest` a `/Musete/` y desplegar ambos recursos en un único artefacto de GitHub Pages.
- **Archivos Afectados:**
  - `.github/workflows/deploy-pages.yml`
  - `apps/client-ui/public/sw.js`
  - `apps/client-ui/src/pwa/register-sw.ts`
  - `apps/client-ui/src/presentation/card-asset-preloader.ts`
  - `apps/client-ui/src/components/home/HomeHeaderMasthead.tsx`
  - `apps/client-ui/src/components/table/{DeckDealChoreographyLayer,PhysicalDeckStack,SpanishCard}.tsx`

---

### BUG-026 — Entrada directa a sala contra CPUs en Web alojada (GitHub Pages), ocultación de QR/salida en modo Web autónomo y eliminación del PIN redundante en cabecera
- **Fecha:** 2026-12-25
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  1. Al abrir la web estática en GitHub Pages (`https://doblec.github.io/Musete/`), se mostraba `HomeScreen` permitiendo crear una sala con rol `HOST_LAN` que enseñaba un código QR apuntando a `https://doblec.github.io/?pin=XXXX` sin servidor WebSocket detrás, o intentar unirse a una IP local `ws://192.168.x.x:6498/ws` desde un origen `https://` (bloqueado por *Mixed Content* del navegador).
  2. En la cabecera de `LobbyScreen.tsx`, a la derecha de la placa `Anfitrión de mesa` aparecía `PIN: XXXX`, redundante con la sección inferior del QR y su código de acceso.
- **Solución Aplicada:**
  1. En `App.tsx` y `use-session-store.ts`, cuando se accede desde un navegador web sin capacidad de servidor LAN (`!getPlatformAdapter().canHostLanServer()`) y sin parámetros de invitado QR (`resolveQrWebGuestParams() === null`), se entra directamente en una sala pre-creada (`startSoloMatchWithBots()`, con nombre `"Musete"`), sin pasar por `HomeScreen`.
  2. En `LobbyScreen.tsx`, cuando la sesión corre en modo Web autónomo (`role === "SOLO_LOCAL"` / `!canHostLanServer()`), se desactivan (ocultan) tanto el botón `"Salir de la sala"` como la sección `"Pase de entrada a la mesa"` (`QrInviteCard`), conservando intacto `QrInviteCard` cuando un invitado web se conecta por QR a la app nativa de otra persona (`role === "GUEST_LAN"`).
  3. En `PartnerSeatsGrid.tsx`, `LobbySeatCard.tsx` y `LobbySeatCardControls.tsx`, la sala Web autónoma (`onlyCpuSeats = true`) inicializa la silla compañera con `CPU · Profesional` (`EXTREMA`) y las dos sillas rivales con `CPU · Avanzada` (`OPTIMA`), y el selector de cada asiento ofrece únicamente perfiles de CPU (sin `"Silla abierta (Persona)"`).
  4. Eliminado en `LobbyScreen.tsx` el texto redundante `PIN: {lobby.pin}` a la derecha de `Anfitrión de mesa` en todas las plataformas.
- **Archivos Afectados:**
  - `apps/client-ui/src/App.tsx`
  - `apps/client-ui/src/store/use-session-store.ts`
  - `apps/client-ui/src/components/LobbyScreen.tsx`
  - `apps/client-ui/src/components/PartnerSeatsGrid.tsx`
  - `apps/client-ui/src/components/lobby/LobbySeatCard.tsx`
  - `apps/client-ui/src/components/lobby/LobbySeatCardControls.tsx`
  - `apps/client-ui/tests/lobby-ui.test.tsx`

---

### BUG-027 — Continuación directa de múltiples vacas consecutivas en la misma sala conservando el contador `vacasWon` y reiniciando *Mus corrido y sin señas*
- **Fecha:** 2026-12-26
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  - Al completarse una vaca (`matchWinnerTeam !== null`), `HandShowdownModal` ocultaba el botón de continuación y solo mostraba `"Volver al inicio"` (o `"Vaca finalizada"`), impidiendo empezar otra vaca en la misma sala. Además, al volver al inicio el snapshot seguía guardado en estado de vaca concluida, por lo que al reanudarlo seguía bloqueado y la única acción útil era pulsar `"Descartar"`.
- **Causa Raíz:**
  1. `handleContinueAfterShowdown` en `packages/mus-engine/src/core/match-reducer.ts` transitaba a un estado terminal sin salida (`MATCH_FINISHED`) cuando `state.matchWinnerTeam !== null`, en lugar de abrir una nueva vaca reiniciando `gameNumber: 1`, `scores: 0-0` y `gamesWon: 0-0`.
  2. `HandShowdownModal.tsx` reemplazaba el botón `onContinue` por `onLeaveMatch` (`"Volver al inicio"`) cuando `isMatchOver` era `true`.
- **Solución Aplicada:**
  1. Actualizado `handleContinueAfterShowdown` (`match-reducer.ts`) para aceptar también `"MATCH_FINISHED"` y, cuando `state.matchWinnerTeam !== null || state.phase === "MATCH_FINISHED"`, conservar `vacasWon`, reiniciar `gameNumber: 1`, `scores: { TEAM_A: 0, TEAM_B: 0 }`, `gamesWon: { TEAM_A: 0, TEAM_B: 0 }` y `matchWinnerTeam: null`, rotar el asiento inicial (`nextSeat(hand.manoSeat)`) y repartir la Mano 1 de la nueva vaca activando *Mus corrido y sin señas* según `state.config.enableMusCorridoFirstHand`.
  2. Actualizados `HandShowdownModal.tsx` y `BettingActionBar.tsx` para ofrecer siempre la acción `"Iniciar siguiente vaca"` (`CONTINUE_AFTER_SHOWDOWN`), centrado en vertical el marcador del acta de recuento, reemplazado el marcador de `FloatingTableMenu.tsx` por el marcador de iconos en 2 columnas (`Pareja A` / `Pareja B` con piedras, juegos y vacas), creado `PostreCupcakeIcon` (`MusIcons.tsx`) para las insignias de `Postre`, unificado el tamaño de fuente de `Mano / Juego / Vaca` en `HandTurnCounterBadge` (`LanceTransitionPlaque.tsx`), añadido `shouldBotWaitForHumanPartnerInMus` en `host-bot-signals.ts` (`host-lobby-manager.ts`), añadida la línea separadora antes de los créditos y bloqueo de scroll del fondo en `RulesManualModal.tsx`, incorporado el modo de velocidad `"SLOW"` (`Lento`, mitad de velocidad) con etiquetas limpias `"Lento"`, `"Normal"` (por defecto) y `"Rápido"` en `use-ui-preferences-store.ts`, `presentation-timing.ts`, `cpu-turn-scheduler.ts` y `room.schema.ts`, y refrescada la semilla criptográfica en vivo al arrancar cada nueva vaca en `HostMatchController`.
- **Archivos Afectados:**
  - `packages/mus-engine/src/core/match-reducer.ts`
  - `packages/mus-engine/src/bots/bot-runner.ts`
  - `packages/shared-protocol/src/security/project-player-view.ts`
  - `apps/client-ui/src/components/{GameTableScreen.tsx,icons/MusIcons.tsx}`
  - `apps/client-ui/src/components/cards/{ViewerStatusStrip,TopPartnerPod,SideRivalRail}.tsx`
  - `apps/client-ui/src/components/table/{HandShowdownModal,BettingActionBar,FloatingTableMenu,LanceTransitionPlaque,TableSeatAvatar,ShowdownRevealedHandsGrid,PortraitTableLayout,DesktopTableLayout,LandscapeTableLayout}.tsx`
  - `apps/client-ui/src/host/{host-match-controller,host-lobby-commands,host-bot-signals,host-lobby-manager}.ts`
- **Barrera Anti-Regresión:**
  - Tests actualizados en `packages/mus-engine/tests/{scoring-adentro,bot-simulation,castizo-variants-and-names}.test.ts` y `apps/client-ui/tests/qr-guest-and-inactivity.test.tsx`, más ajuste de parada por vaca (`state.matchWinnerTeam !== null`) en `scripts/cpu-arena/match-driver.mjs` y `scripts/calibrate-optimal-cpu.mjs`.

---

### BUG-028 — Inactivación silenciosa de `Fraunces` e `IBM Plex Mono` y contaminación de clases arbitrarias SVG en TailwindCSS v4
- **Fecha:** 2026-12-26
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  1. Los titulares editoriales y contadores numéricos caían a la fuente sans por defecto (`Source Sans 3`) pese a descargarse los ficheros `.woff2` locales de `Fraunces` e `IBM Plex Mono`.
  2. El CSS de producción incluía cientos de reglas espurias (`.m-125\.5`, `.c-1\.2`, etc.) pesando `85.81 kB`.
- **Causa Raíz:**
  1. En TailwindCSS v4, `font-[var(--font-display)]` se interpreta como `font-size: var(--font-display)` (inválido en CSS) en lugar de `font-family`.
  2. `@import "tailwindcss";` escaneaba automáticamente `apps/client-ui/public/cards/*.svg` extrayendo coordenadas de trazados vectoriales como clases utilitarias.
- **Solución Aplicada:**
  1. Sustituidas todas las ocurrencias de `font-[var(--font-display)]` y `font-[var(--font-mono)]` en los 17 componentes `.tsx` por las utilidades nativas `font-display` y `font-mono` generadas desde `@theme`.
  2. Acotado `apps/client-ui/src/styles.css` con `@import "tailwindcss" source(none); @source "../index.html"; @source "./";`, reduciendo el CSS final a `57.76 kB` (`10.59 kB` gzip).
- **Archivos Afectados:**
  - `apps/client-ui/src/styles.css` y 17 componentes `.tsx` en `apps/client-ui/src/components/`.
- **Barrera Anti-Regresión:**
  - Compilación `pnpm run build:web` + auditoría visual Playwright en los 5 viewports (`pnpm run test:visual`).

---

### BUG-029 — Pérdida de vaca activa al recargar en Web autónoma, endurecimiento de reconexión/WebSocket LAN y falso positivo `"tap"` sobre `softap0`
- **Fecha:** 2026-12-26
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  1. Al recargar la página en mitad de una vaca en modo Web autónomo (`!canHostLanServer()`), `App.tsx` ejecutaba siempre `startSoloMatchWithBots()`, sobreescribiendo el snapshot guardado.
  2. En salas LAN con partida iniciada, un `JOIN_ROOM` sin token podía reclamar al instante el asiento de un jugador recién desconectado por microcorte Wi-Fi, y `disconnectPeer` no cerraba el socket subyacente en `axum` tras PIN erróneo o expulsión.
  3. En `src-tauri/src/network_interfaces.rs`, `banned_prefixes` comprobaba `lower.contains("tap")`, descartando por error la interfaz Hotspot Android `softap0` (`"softap0".contains("tap") === true`).
- **Solución Aplicada:**
  1. En `App.tsx` y `use-session-store.ts`, si existe `savedSnapshot` con `matchState.phase !== "LOBBY"`, se invoca `restoreSavedHostSession()`, fijando además el sello síncrono `sessionEpoch` antes de cualquier `await`.
  2. Añadido `disconnect_peer` en `SessionHub` (`src-tauri`), límites de `16 KiB` por trama y `16` peers simultáneos, validación completa `MatchStateSchema` al cargar snapshots, comparación de PIN constante, tokens de 128 bits y ventana exclusiva `RECONNECT_TOKEN_GRACE_MS = 15_000` (permitiendo re-escaneo inmediato de QR cuando coincide el nombre base del asiento).
  3. Corregido `is_virtual_or_cellular_name` en `network_interfaces.rs` para evaluar `"tun"` y `"tap"` con `starts_with` en lugar de `contains`.
- **Archivos Afectados:**
  - `src-tauri/src/{http_ws_server,session_hub,commands,network_interfaces}.rs`
  - `packages/shared-protocol/src/schemas/{match-state,public-view,client-messages}.schema.ts`
  - `apps/client-ui/src/{App.tsx,store/use-session-store.ts,host/host-peer-registry.ts,host/host-match-controller.ts,host/match-snapshot-storage.ts,adapters/tauri-platform-adapter.ts}`
- **Barrera Anti-Regresión:**
  - Nueva suite `apps/client-ui/tests/host-security-and-persistence.test.ts` + test unitario `defaults_to_wifi_when_coexisting_with_hotspot_and_rejects_cellular_or_virtual` en Rust.

---

### BUG-030 — Espacio de estados PRNG de 32 bits ($\ll 40!$), caza tardía de señas en `HAND_SHOWDOWN` y ajuste de confianza en `EXTREMA`
- **Fecha:** 2026-12-26
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  1. El PRNG `mulberry32` mantenía solo 32 bits de estado interno ($4.29 \times 10^9$ estados frente a $40! \approx 8.16 \times 10^{47}$ barajados posibles).
  2. `INTERCEPT_SIGNAL` seguía aceptándose después de descubrir las cartas en `HAND_SHOWDOWN`, y `EXTREMA` aplicaba `falseEps = 0.08` sobre señas pese a que el motor prohíbe mentir en señas (`isSignalValidForHand`).
- **Solución Aplicada:**
  1. Creado `packages/mus-engine/src/core/prng-256.ts` (CSPRNG ChaCha8 de 256 bits con *fast-key-erasure* y encadenamiento inmutable `rngState` en `MatchState`).
  2. Creado `packages/mus-engine/src/phases/signal-phase.ts` bloqueando emisión/caza en `HAND_SHOWDOWN`/`GAME_FINISHED`/`MATCH_FINISHED` y post-descarte, añadida ventana en vivo `SIGNAL_INTERCEPT_WINDOW_MS = 5000` en `HostMatchController`, fijado `falseEps = 0` en `extreme-equity-eval.ts`, eliminada la penalización `untrustedPartner` en `extreme-mus-discard.ts` y aplicado decaimiento `0.65` entre vacas en `public-table-memory.ts`.
- **Archivos Afectados:**
  - `packages/mus-engine/src/{core/prng-256,core/deck,core/match-reducer,phases/signal-phase,bots/extreme-equity-eval,bots/extreme-mus-discard,bots/public-table-memory}.ts`
  - `packages/shared-protocol/src/security/project-player-view.ts`
  - `apps/client-ui/src/host/host-match-controller.ts`
- **Barrera Anti-Regresión:**
  - Suites `packages/mus-engine/tests/{crypto-shuffle-uniformity,extreme-cpu-and-signals}.test.ts` y `apps/client-ui/tests/host-security-and-persistence.test.ts`.

---

### BUG-031 — Colisión del mazo físico con el abanico propio en escritorio (`1280×800`) cuando el Postre ocupa la Silla 4 (`leftOf=0`)
- **Fecha:** 2026-12-26
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  - Tras la ampliación previa de las cartas propias en escritorio (`clamp(116px, min(11.4vw, 18.2dvh), 146px)`), cuando la Mano recaía en el jugador inferior (`deckLeftOfSeat = 0`, `PostreSeat-3`), el mazo en reposo (`left: "8.2%", top: "63%"`) solapaba la esquina superior izquierda de la primera carta propia en `1280×800`. Además, el escalado inicial `0.96` en `HotspotGuideModal` y `TableQrInviteModal` reducía temporalmente el botón de cierre a `43.5×43.5px` durante la transición de apertura.
- **Solución Aplicada:**
  1. Reubicado el bolsillo inferior izquierdo de escritorio en `deck-choreography-anchors.ts` a `{ left: "4.2%", top: "66%" }` tanto para reposo a la izquierda del asiento inferior como para barajado/corte del asiento izquierdo.
  2. Sustituida la animación de entrada con `scale: 0.96` por desplazamiento vertical limpio (`opacity` + `y`) en `HotspotGuideModal.tsx` y `TableQrInviteModal.tsx`, y sincronizado `visual-audit-scenarios.mjs` con el ciclo de velocidad `Normal (x1)` / `Rápida (x2)`.
- **Archivos Afectados:**
  - `apps/client-ui/src/components/table/{deck-choreography-anchors.ts,TableQrInviteModal.tsx}`
  - `apps/client-ui/src/components/HotspotGuideModal.tsx`
  - `apps/client-ui/tests/visual-audit-scenarios.mjs`
- **Barrera Anti-Regresión:**
  - Matriz completa `pnpm run test:visual` (`12/12` escenarios × `5` viewports, incluyendo las 20 combinaciones Postre × Viewport con `< 1px` de colisión).

---

### BUG-032 — Fallo intermitente al conectar desde navegadores a salas en Android (segundo plano / `WifiLock`), descubrimiento discontinuo de salas y demora/rebote al expulsar jugadores
- **Fecha:** 2026-12-27
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  1. Al crear una sala desde Android, a menudo no era posible conectarse desde navegadores web (ni en el propio teléfono ni desde un ordenador), funcionando inicialmente solo desde otras instancias de Musete y logrando conectar desde el navegador únicamente pasados unos minutos.
  2. En ocasiones era necesario reiniciar la aplicación para detectar salas que ya estaban abiertas en la red local.
  3. Cuando un jugador salía de la sala (voluntariamente o por corte/error), pasaban unos segundos hasta que el anfitrión podía expulsarle de forma efectiva (o rebotaba dentro de la silla / no podía ser expulsado con la partida empezada).
- **Causa Raíz:**
  1. **Congelación de `RustWebView` en segundo plano y `WifiLock` inactivo al abrir sala en Android:**
     - `MainActivity.kt` solo evaluaba `isLanHostActive()` en `onCreate`/`onResume` (antes de que el usuario pulsara *"Abrir mesa local"*) y no comprobaba las subrutas `externalCacheDir`/`com.musete.app`: mientras el móvil permanecía en pantalla esperando conexiones, `WIFI_MODE_FULL_LOW_LATENCY` y `PARTIAL_WAKE_LOCK` no llegaban a adquirirse, dejando que el ahorro DTIM Wi-Fi descartara tramas ARP/SYN entrantes desde navegadores hasta que tráfico posterior refrescaba ARP.
     - Al cambiar en el mismo móvil Android de Musete al navegador (o a otra app), `WryActivity.onPause()` ejecutaba `mWebView.onPause()` después de `MainActivity.syncNetworkLocksForLifecycle`, pausando el `HostMatchController` en JS de modo que el handshake `JOIN_ROOM` expiraba en el navegador.
     - Además, abrir `http://<ip>:6498` en un navegador sin `?pin=XXXX` activaba por error el modo solitario offline (`isStandaloneWeb`), y `AssetResolver::get` de Tauri en Android devolvía `index.html` ante rutas inexistentes si no se filtraban las claves embebidas exactas.
  2. **Silencio de re-anuncio mDNS y ausencia de sonda unicast LAN:**
     - `MdnsAdvertiser` (`src-tauri/src/mdns_service.rs`) solo re-registraba el servicio cuando cambiaba la IP (`if active_ips != &last_ips`), quedando mudo tras el anuncio inicial si se perdían paquetes UDP multicast `224.0.0.251:5353`, y `start_mdns_browser` ignoraba `ServiceRemoved` sin respaldo unicast ni refresco al volver de segundo plano en `HomeScreen.tsx`.
  3. **Reingreso automático tras expulsión (`INVALID_RECONNECT_TOKEN -> JOIN_ROOM`), ausencia de `LEAVE_ROOM` y bloqueo de `KICK_PLAYER` fuera de `LOBBY`:**
     - `leaveSession()` no enviaba `LEAVE_ROOM` ni borraba el token local del invitado, dejando su asiento en `"Reconectando"`.
     - Si un jugador desconectado por error era expulsado mientras su `WsClientTransport` reintentaba reconectar, `HostPeerRegistry` rotaba el token sin guardar el token expulsado en `kickedTokens`, devolviendo `INVALID_RECONNECT_TOKEN`; `WsClientTransport` reaccionaba enviando `JOIN_ROOM` automáticamente y volviendo a sentar al jugador expulsado durante varios segundos.
     - Además, `HostMatchController.canExecuteLobbyCommand` bloqueaba `KICK_PLAYER` en cuanto `matchState.phase !== "LOBBY"`.
- **Solución Aplicada:**
  1. **Android + HTTP/WS (`MainActivity.kt`, `commands.rs`, `state.rs`, `http_ws_server.rs`, `App.tsx`, `QrGuestStatusScreen.tsx`):** Adquisición inmediata de `WifiLock` de baja latencia + `MulticastLock` en primer plano, sincronización periódica cada `2s` de `musete_lan_host.active` en todas las rutas de caché/datos, reactivación `appWebView?.onResume()` + `resumeTimers()` tras `super.onPause()`/`onStop()` cuando hay sala activa, filtrado exacto de claves en `asset_resolver()`, detección automática de `/api/health` al abrir `http://<ip>:6498` sin `?pin=` mostrando entrada de PIN en `QrGuestStatusScreen`, y latido WS más ágil (`ping 4s`, `idle 12s`).
  2. **Descubrimiento continuo híbrido (`mdns_service.rs`, `lan_discovery_probe.rs`, `HomeScreen.tsx`, `JoinRoomPanel.tsx`, `use-session-store.ts`):** Re-anuncio mDNS incondicional cada `3s` con metadatos vivos (`update_lan_host_metadata`), renovación periódica del demonio mDNS + manejo de `ServiceRemoved`, nuevo escáner paralelo unicast `lan_discovery_probe.rs` sobre `/api/health` en la subred `/24` y puertas Hotspot cada `4s` (con purga automática de salas cerradas), y auto-refresco en `focus`/`online`/`visibilitychange`.
  3. **Expulsión instantánea siempre y salida limpia (`client-messages.schema.ts`, `host-peer-registry.ts`, `host-lobby-commands.ts`, `host-match-controller.ts`, `ws-client-keepalive.ts`, `LobbySeatCardControls.tsx`, `FloatingTableMenu.tsx`):** Añadido mensaje `LEAVE_ROOM` al salir voluntariamente, conjunto `kickedTokens` que responde `KICKED_FROM_ROOM` deteniendo en seco cualquier reconexión automática, botón explícito *"Echar de la sala"* también en estado `"Reconectando"`, y soporte completo de `KICK_PLAYER` durante la partida activa desde `FloatingTableMenu` relevando al instante el asiento con `CPU · Profesional` (`EXTREMA`).
- **Archivos Afectados:**
  - `src-tauri/gen/android/app/src/main/java/com/musete/app/MainActivity.kt`
  - `src-tauri/src/{lib,state,commands,http_ws_server,mdns_service,lan_discovery_probe,network_interfaces}.rs`
  - `packages/shared-protocol/src/schemas/client-messages.schema.ts`
  - `apps/client-ui/src/adapters/{platform-adapter.types,tauri-platform-adapter,ws-client-keepalive}.ts`
  - `apps/client-ui/src/host/{host-peer-registry,host-outbound-messenger,host-lobby-commands,host-match-controller}.ts`
  - `apps/client-ui/src/store/{session-url-helpers,use-session-store}.ts`
  - `apps/client-ui/src/{App.tsx,components/HomeScreen.tsx,components/JoinRoomPanel.tsx,components/QrGuestStatusScreen.tsx,components/lobby/LobbySeatCard.tsx,components/lobby/LobbySeatCardControls.tsx,components/table/FloatingTableMenu.tsx}`
- **Barrera Anti-Regresión:**
  - Nuevos casos en `apps/client-ui/tests/host-security-and-persistence.test.ts` validando `LEAVE_ROOM` inmediato, bloqueo de reconexión boomerang con `kickedTokens` y expulsión en mitad de partida con relevo por CPU.

---

### BUG-033 — Solapamiento de barras táctiles Android en menús, botón redundante de expulsión, salas `4/4` y maquetación 50/50 en escritorio
- **Fecha:** 2026-12-27
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  1. En `LobbySeatCardControls.tsx`, al desconectarse un invitado aparecía un segundo botón ancho *"Echar de la sala"* redundante con el botón compacto de expulsión a la derecha del icono de editar nombre.
  2. En Android (`targetSdk = 36` con *Edge-to-Edge* obligatorio), la barra inferior de botones táctiles del sistema (`|||  O  <`) y la barra superior se superponían sobre `LobbyScreen` (incluyendo la barra flotante *"Empezar"*), `HomeScreen` y modales, mientras que el tablero activo (`GameTableScreen`) sí respetaba el área segura.
  3. Cuando una sala descubierta tenía ya `4/4` asientos ocupados, el botón amarillo *"Sentarme"* seguía apareciendo activo en `JoinRoomPanel.tsx`.
  4. En la vista de escritorio de `HomeScreen.tsx`, al aparecer múltiples salas en *"Unirse a sala"*, la rejilla estiraba la tarjeta *"Crear sala"* dejando un gran hueco vacío interior y dando anchura desigual (`7/12` vs `5/12`) a las columnas.
- **Solución Aplicada:**
  1. Eliminado el botón inferior redundante *"Echar de la sala"* en `LobbySeatCardControls.tsx` y `LobbySeatCard.tsx`, dejando exclusivamente el botón compacto `kick-seat-btn-*` junto al de editar nombre.
  2. Aplicado `ViewCompat.setOnApplyWindowInsetsListener` (`systemBars() | displayCutout()`, consumiendo insets con fondo `#16110E` e iconos claros de sistema) sobre `android.R.id.content` en `MainActivity.kt`, y añadidas utilidades `.safe-menu-screen`, `.safe-lobby-screen`, `.safe-sticky-bottom`, `.safe-modal-overlay` y `.safe-bottom-sheet` en `styles.css` para navegadores móviles.
  3. Deshabilitado el botón amarillo *"Sentarme"* (`disabled={room.occupiedSeats >= 4}`, renderizado semitransparente en su tono latón) en `JoinRoomPanel.tsx` cuando la sala está completa, contabilizando en `syncHostDiscoveryMetadata` (`host-outbound-messenger.ts`) asientos ocupados activos (`BOT` o `HUMAN` conectado).
  4. Reestructurado `HomeScreen.tsx` en escritorio en dos columnas de igual anchura (`md:grid-cols-2 md:items-start`): columna izquierda con `HomeHeaderMasthead` (*Musete* + *Reglamento*) arriba del todo, seguida de *Nombre* y *Crear sala* sin estiramiento artificial; columna derecha dedicada íntegramente a `JoinRoomPanel` (*Unirse a sala*) para crecer libremente con múltiples salas sin generar huecos vacíos.
- **Archivos Afectados:**
  - `src-tauri/gen/android/app/src/main/java/com/musete/app/MainActivity.kt`
  - `apps/client-ui/src/styles.css`
  - `apps/client-ui/src/components/{HomeScreen,JoinRoomPanel,LobbyScreen,QrGuestStatusScreen,HotspotGuideModal}.tsx`
  - `apps/client-ui/src/components/home/HomeHeaderMasthead.tsx`
  - `apps/client-ui/src/components/lobby/{LobbySeatCard,LobbySeatCardControls}.tsx`
  - `apps/client-ui/src/components/rules/RulesManualModal.tsx`
  - `apps/client-ui/src/components/table/{HandShowdownModal,TableQrInviteModal,TactileSignalsDrawer}.tsx`
  - `apps/client-ui/src/host/host-outbound-messenger.ts`
- **Barrera Anti-Regresión:**
  - Aserciones añadidas en `apps/client-ui/tests/lobby-ui.test.tsx` verificando ausencia del botón redundante *"Echar de la sala"* en sillas desconectadas y estado `disabled` en salas `4/4`.

---

### BUG-034 — Condición exacta de «Escopeta y perro» y pérdida de audio de reparto con `AudioContext` suspendido
- **Fecha:** 2026-12-28
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  1. `detectCastizoHandBadge` etiquetaba como *"Escopeta y perro"* manos con más de un Rey/Cerdo o más de un Caballo (p. ej. dos reyes y un caballo, o un rey y dos caballos).
  2. Aunque tras ganar un juego `CONTINUE_AFTER_SHOWDOWN` sí emite `HAND_DEALT` sin `GAME_WON` y dispara `playShuffleAndCut` + `playDealSequence`, si el `AudioContext` estaba suspendido (p. ej. tras cambiar brevemente de pestaña/app o al reactivarse desde segundo plano, ya que `visibilitychange` lo suspendía sin reanudarlo), `getReadyAudioBus()` lanzaba `resume()` pero devolvía `null`, perdiéndose íntegra la secuencia acústica del reparto.
- **Solución Aplicada:**
  1. Cambiada la condición en `packages/mus-engine/src/evaluators/hand-names.ts` de `cerdos >= 1 && caballos >= 1` a `cerdos === 1 && caballos === 1`.
  2. En `apps/client-ui/src/audio/sound-effects.ts`, añadida reanudación automática de `AudioContext` al volver `visibilityState === "visible"` o desmutear, y sustituido `getReadyAudioBus()` por `withReadyAudioBus()` para ejecutar la reproducción cuando `ctx.resume()` se resuelva en `< 400 ms` en lugar de descartarla.
- **Archivos Afectados:**
  - `packages/mus-engine/src/evaluators/hand-names.ts`
  - `packages/mus-engine/tests/castizo-variants-and-names.test.ts`
  - `apps/client-ui/src/audio/sound-effects.ts`
- **Barrera Anti-Regresión:**
  - Aserciones negativas en `packages/mus-engine/tests/castizo-variants-and-names.test.ts` verificando que manos con reyes o caballos repetidos no reciben la etiqueta `ESCOPETA_Y_PERRO`.

---

### BUG-035 — Bocadillos de voz de lance sobre el menú de opciones abierto
- **Fecha:** 2026-12-29
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  - Con el menú flotante de opciones de mesa (`FloatingTableMenu`) desplegado, cuando aparecía un bocadillo de voz de lance (`SeatVoiceBubble`, p. ej. del rival derecho), este se renderizaba por encima del menú abierto en lugar de quedar debajo.
- **Causa Raíz:**
  - El contenedor raíz de `FloatingTableMenu.tsx` creaba un contexto de apilamiento en `z-30` (atrapando el `z-40` de su panel desplegable hijo), y se renderizaba antes en el DOM que `SideRivalRail`, `TableSeatAvatar` y `ViewerStatusStrip`, cuyos `SeatVoiceBubble` también usaban `z-30` directamente en el contexto de `<main>` (ganando por orden de aparición en DOM).
- **Solución Aplicada:**
  - Elevado el contenedor raíz de `FloatingTableMenu.tsx` de `z-30` a `z-40` para que el menú desplegable quede siempre por encima de los bocadillos de voz (`z-30`), el mazo (`z-20`) y las placas del tapete, manteniendo por encima el aviso efímero de señas táctiles (`active-signal-banner`, `fixed z-40` tras `<main>`) y los modales/alertas globales (`z-50`).
- **Archivos Afectados:**
  - `apps/client-ui/src/components/table/FloatingTableMenu.tsx`

---

### BUG-036 — Recolocación completa de monedas (`fullSweep`) al cambiar 5 piedras por 1 amarraco
- **Fecha:** 2026-12-29
- **Estado:** `[x]` Resuelto
- **Síntoma:**
  - Cuando una pareja cruzaba un múltiplo de 5 tantos (p. ej. de 18 a 22 o de 18 a 23), todas las monedas de plata ya presentes en mesa salían y volvían a entrar animadas desde el borde (y lo mismo ocurría en cobre si `nextCount >= prevCount`, p. ej. `3 -> 3` o `2 -> 3`).
- **Causa Raíz:**
  - En `TableCoinCluster.tsx`, la bandera `fullSweep` se activaba siempre que `exchangedForFive && nextCount >= prevCount`, forzando `keptCount = 0` tanto para plata como para cobre, y el disparo de transición en cobre también se forzaba al crecer `fiveBuckets` aunque `effectiveCount` no cambiara.
- **Solución Aplicada:**
  - Eliminada la rama `fullSweep` y el disparo forzado por `fiveBuckets` en cobre sin cambio de conteo, de modo que en toda transición normal (fuera de *Para salirse* y reinicio de juego) las `Math.min(prevCount, count)` monedas persistentes permanecen fijas y solo se animan las monedas netas que entran o salen, conservando el pequeño retardo (`placeDurationSec * 0.32`) en la entrada de la nueva moneda de plata cuando hay cambio de 5.
- **Archivos Afectados:**
  - `apps/client-ui/src/components/table/TableCoinCluster.tsx`
