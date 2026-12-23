# TASKS_PROGRESS.md — Tablero Vivo y Plan Maestro Unificado (**Musete**)

> **Instrucciones para Sub-Agentes:** Marca con `[x]` únicamente las tareas cuyo criterio de verificación automático haya devuelto salida `0`. Añade una breve nota de *Handoff* al completar cada tarea. Consulta y actualiza también `BUGFIX_LOG.md` ante cualquier error detectado en pruebas.
> **Guardarraíles Inquebrantables Vigentes:**
> 1. **Cero Monolitos (`<= 280` líneas efectivas):** Verificado por `node scripts/check-file-limits.mjs` dentro de `pnpm run check:governance`.
> 2. **Tipado Estricto y Cero `any`:** Validación `Zod` obligatoria en todos los mensajes IPC/WebSocket y barrera anti-trampas `projectPlayerView`.
> 3. **Identidad Artesanal Anti-IA (`check-anti-ai-ui.mjs --strict`) y Ergonomía `100dvh`:** Cero emojis, cero fuentes externas (solo `.woff2` locales en `public/fonts/`), tokens materiales congelados (nogal, paño, papel naipe, latón, plata, cobre, terracota), objetivos táctiles $\ge 44\times 44\text{px}$ y cero scroll vertical/horizontal en `GameTableScreen` sobre los 5 viewports obligatorios (`360×780`, `390×844`, `412×915`, `844×390` y `1280×800`).
> 4. **Documentación Base Obligatoria en Tareas UI:** `AGENTS.md`, `TASKS_PROGRESS.md`, `BUGFIX_LOG.md`, `docs/ai-references/anti-ai-design-rules.md`, `docs/ui-audit/DESIGN_SYSTEM_MUSETE.md`, `docs/ui-audit/CURRENT_UI_AUDIT.md` y carga selectiva de `.agents/skills/anti-ai-design/`.

---

## Fase 0: Infraestructura Agéntica, Reglas Oficiales, Docs IA y Baraja SVG
- [x] **T0.1** — Inicialización del Monorepo, Barreras Anti-Monolito (`<= 280` líneas), `AGENTS.md`, `TASKS_PROGRESS.md` y `docs/adr/ADR-001..005`.
- [x] **T0.2** — Investigación y Destilación de Documentación Oficial en `docs/ai-references/`.
- [x] **T0.3** — Extracción y Formalización Matemática del Reglamento del Mus (`docs/domain/REGLAS_MUS_ESPECIFICACION.md` + diagramas de arquitectura y máquina de estados).
- [x] **T0.4** — Pipeline Quirúrgico de Extracción de la Baraja SVG (48 cartas + `reverso.svg` = 49 SVGs en `apps/client-ui/public/cards/`) y eliminación de `assets/`.
- [x] **Hito 1 (Human-in-the-Loop)** — Validación visual de los 49 SVGs por el usuario antes de arrancar la Fase 1.

## Fase 1: Motor Puro del Mus (`packages/mus-engine`) y Protocolo Anti-Trampas (`packages/shared-protocol`)
- [x] **T1.1** — Modelos de Dominio, Baraja Determinista de 40 cartas y Evaluadores de Lances (Grande, Chica, Pares, Juego/Punto en 4 y 8 Reyes/Cerdos).
- [x] **T1.2** — Máquina de Estados de Mano, Apuestas, Órdago y Liquidación ("Fuera" a 40/30 amarracos).
- [x] **T1.3** — CPUs Locales Heurísticas para Relleno de Mesa y Modo Solitario.
- [x] **T1.4** — Esquemas `Zod` de Red y Proyector Anti-Trampas (`projectPlayerView`).
- [x] **Hito 2 (Human-in-the-Loop)** — Revisión de cobertura TDD del motor y verificación/instalación de Rust (`cargo`) antes de la Fase 2.

## Fase 2: Backend Nativo en Rust (`src-tauri`) — Servidor LAN/Hotspot, WebSocket Hub y mDNS
- [x] **T2.1** — Esqueleto Tauri v2, Capabilities y Detección Inteligente de Interfaces LAN/Hotspot.
- [x] **T2.2** — Servidor Embebido `axum` (Bundle Estático Web + Hub WebSocket Unicast).
- [x] **T2.3** — Autodescubrimiento Local `mdns-sd` (`_musete._tcp.local.`) y Guía Operativa Hotspot.

## Fase 3: Adaptador de Plataforma (`PlatformAdapter`), Controlador Host, Reconexión y Lobby QR
- [x] **T3.1** — Implementación de `PlatformAdapter` (Web PWA vs. Tauri Nativo) y `WakeLock`.
- [x] **T3.2** — `HostMatchController` y Persistencia de Instantáneas de Partida.
- [x] **T3.3** — Pantallas de Inicio y Sala de Espera (Lobby de Parejas, QR, mDNS y Ayuda Hotspot).
- [x] **Hito 3 (Human-in-the-Loop)** — Prueba en vivo escaneando el Código QR desde el navegador móvil.

## Fase 4: Interfaz de Mesa de Juego, Animaciones de Naipes, Sonido y UX Táctil
- [x] **T4.1** — Tapete Responsive (Vertical/Horizontal), Marcador de Piedras/Amarracos y Avatares.
- [x] **T4.2** — Componentes de Baraja Española y Animaciones con `motion` (Reparto, Abanico y Descarte).
- [x] **T4.3** — Barra Contextual de Apuestas, Modal de Recuento Paso a Paso, Sonidos y Señas.
- [x] **Hito 4 (Human-in-the-Loop)** — Partida completa de prueba y ajustes estéticos.

## Fase 5: Aseguramiento de Calidad E2E y Empaquetado Multiplataforma
- [x] **T5.1** — Suite E2E Multi-Jugador (4 Ventanas Concurrentes) y PWA Offline.
- [x] **T5.2** — Empaquetado Nativo de Escritorio (Windows, macOS, Linux).
- [x] **T5.3** — Inicialización y Configuración Nativa Android e iOS (Tauri Mobile).

## Plan de Rediseño Artesanal Anti-IA y Mobile-First (`Fases UI-0 a UI-5`)
- [x] **T-UI-0** — Importación de `anti-ai-design` + Guía Tundra, Auditoría Forense (`docs/ui-audit/CURRENT_UI_AUDIT.md`) y Sistema de Diseño (`docs/ui-audit/DESIGN_SYSTEM_MUSETE.md`).
- [x] **T-UI-1.1..1.3 (Fase UI-1)** — Fundación Visual, Fuentes `.woff2` Offline (`Fraunces`, `Source Sans 3`, `IBM Plex Mono`), Tokens Tailwind v4 (`@theme`), Iconografía SVG propia (`MusIcons.tsx`), Primitivas (`SurfacePrimitives.tsx`) y Barrera Estática Anti-IA (`scripts/check-anti-ai-ui.mjs`).
- [x] **T-UI-2.1..2.3 (Fase UI-2)** — Rediseño Artesanal y Mobile-First de `HomeScreen`, `HomeHeaderMasthead`, `SavedMatchBanner`, `JoinRoomPanel`, `LobbyScreen` (QR, Parejas Cruzadas, Reglas) y `HotspotGuideModal`.
- [x] **Hito UI-A (Human-in-the-Loop)** — Validación visual de Fundación + `Home` + `Lobby` en móvil vertical y escritorio.
- [x] **T-UI-3.1..3.3 (Fase UI-3)** — Rediseño Ergonómico de `GameTableScreen` (`100dvh` Portrait + Landscape/Desktop via `useResponsiveTable`), `SpanishCard`, `PlayerHandFan`, `SideRivalRail`, `TopPartnerPod`, `ViewerStatusStrip`, `TableCenterMat`, `BetStepper` y `BettingActionBar` de pulgar.
- [x] **Hito UI-B (Human-in-the-Loop)** — Validación visual de la Mesa en `360×780`, `390×844`, `844×390` y `1280×800`.
- [x] **T-UI-4.1..4.2 (Fase UI-4)** — Modales (`HandShowdownModal`, Señas *Bottom Sheet* `TactileSignalsDrawer`, Alertas flotantes) + Auditoría Automatizada Playwright en 5 viewports (`visual-audit-playwright.mjs`).
- [x] **Hito UI-C (Human-in-the-Loop)** — Aprobación visual final y recompilación de `musete.exe`.
- [x] **T-UI-5.1..5.3 (Fase UI-5 — Despeje Espacial `BUG-015` y `BUG-016`)** — Eliminación total de la barra superior redundante (`CompactTableHeader`, `AmarracosScoreboard`, `StoneCounter`), sustitución por botón flotante de 3 puntos sobre el paño (`FloatingTableMenu.tsx` `44×44px`), reducción `-46.6%` de `BettingActionBar.tsx` (`62px` en Portrait) con `BetStepper.tsx` en 1 fila táctil, integración de `signals-prohibited-notice` en `TableCenterMat` y soporte verificado en `360×670` (móvil con barra de URL).

## Iteración 1 de Refinamiento Post-MVP: Jugabilidad, Reglamento Físico, CPU Maestra e Higiene Git (`Fases GP-1 a GP-5`)
- [x] **T-GP-1.1..1.3 (Fase GP-1 — Motor y Protocolo)** — Aleatoriedad criptográfica real en barajeo (`BUG-006`, Fisher-Yates sin sesgo + test estadístico de 100+ partidas), Mus Corrido obligatorio sin señas en la primera mano de cada vaca (`BUG-007`), estado físico puro de amarracos por silla (`amarracos-state.ts`: `5s` en sillas 1-2 vs `1s` en sillas 3-4 + *"Para salirse"* a $\le 5$ tantos) y partición modular de `public-view.schema.ts` + `server-messages.schema.ts`.
- [x] **T-GP-2.1..2.2 (Fase GP-2 — Sala, Host e IA)** — Autorrelleno automático de sillas vacías con CPUs al iniciar partida, planificador `CpuTurnScheduler` con cadencia humana (`700–1800ms` en vivo, `0ms` en tests) y calibración por simulación Monte-Carlo (`scripts/calibrate-optimal-cpu.mjs`) del perfil `OPTIMA` (*CPU Maestra*, 76.1 % win-rate en 2 880 vacas espejo).
- [x] **T-GP-3.1..3.2 (Fase GP-3 — UI Mesa `100dvh`)** — Custodia física de amarracos por jugador en mesa (retirada de los de 5 e insignia sobria *"Para salirse"*), ocultación de corona de Mano hasta el corte en Mus Corrido y bloqueo visual de señas sin alterar el presupuesto `100dvh`.
- [x] **T-GP-4.1..4.2 (Fase GP-4 — Manual y Terminología)** — Botón y `RulesManualModal` editorial (`max-h-[90dvh]`) accesible desde `HomeScreen`, `LobbyScreen` y `GameTableScreen`, más unificación terminológica (`CPUs`, `Pitos`, `8 Reyes` / `4 Reyes`) con barrera automática en `check-anti-ai-ui.mjs` y `visual-audit-checks.mjs`.
- [x] **T-GP-5.1..5.2 (Fase GP-5 — QA Visual, Higiene Git y Build)** — Capturas Playwright redirigidas a `.artifacts/screenshots/`, purga de artefactos generados fuera del árbol versionado (`coverage/`, `docs/ui-audit/screenshots/`, `ActiveMatchBridgeScreen.tsx`), endurecimiento de `.gitignore` y recompilación de `musete.exe`.

## Iteración 2 de Refinamiento: Ritual Físico ("Juiciness"), Claridad de Transiciones, Reglas Opcionales y Vocabulario de Tembleque (`Fases GP-6 a GP-9`)
- [x] **T-GP-6.1 (Fase GP-6 — Motor: Descarte Simultáneo y Omisiones)** — Descarte sin espera de turno (`BUG-009`) con evento `DISCARD_SUBMITTED`, rotación de repartidor en Mus Corrido y eventos explícitos `LANCE_PASO_SPOKEN` + `LANCE_OMITTED` para nutrir las pausas explicativas de `BUG-010`.
- [x] **T-GP-6.2 (Fase GP-6 — Motor: *La Rebonita*, *El Perete*, Nombres de Jugadas y CPUs)** — Reglas opcionales *La Rebonita / La Real Verdadera* (`7B+7E+7C+10O` bate a cualquier otro 31) y *El Perete* (`4-5-6-7` fuerza al Mus con `PERETE_FORCED_MUS`), detector `detectCastizoHandLabel` (`hand-names.ts`) y adaptación de `CPUs`.
- [x] **T-GP-6.3 (Fase GP-6 — Protocolo y Compatibilidad)** — Esquemas `Zod` para los nuevos eventos de dominio y `enablePerete` (`.default(false)` retrocompatible con snapshots guardados) + proyección segura del conteo de cartas durante descartes en vuelo.
- [x] **T-GP-7.1 (Fase GP-7 — UI Monedillas Físicas `BUG-008`)** — Tokens mate de Plata envejecida y Cobre bruñido + `CoinIcons.tsx` repitiendo literalmente las monedillas SVG (`0..7` de Plata en sillas 1-2, `0..5` de Cobre en sillas 3-4, cero `5×N`/`1×N`).
- [x] **T-GP-7.2 (Fase GP-7 — Terminología de Tembleque y Variantes en Sala)** — Interruptores opcionales en sala (`OptionalCastizoRulesSection.tsx`: *Mus corrido y sin señas*, *La Rebonita*, *El Perete*), migración total `Adentro -> Fuera` (`¡Fuera!`), etiquetas de jugadas en `HandShowdownModal` (`ShowdownRevealedHandsGrid.tsx`), capítulo de Glosario de Tembleque (`rules-castizo-glossary.ts`) en `RulesManualModal` y barrera automática en `check-anti-ai-ui.mjs`.
- [x] **T-GP-8.1 (Fase GP-8 — Velocidad `x1/x2/Off`, Precarga SVG, Audio Físico y Sincronización CPU)** — `useUiPreferencesStore` (`Normal x1` / `Rápida x2` / `Apagadas`), `card-asset-preloader.ts` (decodificación previa de los 41 SVGs contra el flash blanco), `card-acoustics.ts` (barajado, corte, reparto 1 a 1, descarte y toques de madera/moneda en Web Audio) y coordinación de `CpuTurnScheduler` (`Map<SeatIndex, Timer>` en descarte paralelo).
- [x] **T-GP-8.2 (Fase GP-8 — Ritual del Postre, Baraja a la Izquierda de la Mano, Avance en Corrido, Reparto 1 a 1 y Vuelo de Descartes)** — `useTablePresentation.ts` + `DeckDealChoreographyLayer.tsx` animando barajado en el Postre, corte en el asiento a su izquierda, entrega 1 a 1 en sentido antihorario, posado permanente de la baraja a la izquierda de la Mano (derecha del Postre), deslizamiento del mazo al siguiente hablante durante *Mus corrido y sin señas*, y vuelo individual inmediato al confirmar cada descarte.
- [x] **T-GP-8.3 (Fase GP-8 — Bocadillos Expresivos de Voz y Cierre de `BUG-010`)** — `SeatVoiceBubble.tsx` con micro-animación elástica y jerarquía material en los 4 asientos, pausas legibles con placa `center-transition-notice` en `TableCenterMat` al omitirse Pares/Juego o cantarse *Perete*, y entrada controlada sobre velo oscuro de `HandShowdownModal` (cero flash blanco).
- [x] **T-GP-9.1..9.2 (Fase GP-9 — Auditoría E2E Multi-Viewport Playwright y Build)** — Suite Playwright verificando en los 5 viewports los estados de `GP-6..GP-8`, ajuste fino de anclajes de `table-physical-deck` y recompilación de `musete.exe`.

## Iteración 3 de Refinamiento: Reglamento de `Punto` y `Mus por Parejas`, Geometría Física en Paño (`TableCoinCluster` + Mazo sin Colisiones), Cadencia `x1` y Ceremonia de Lance (`Fases GP-10 a GP-13`)
- [x] **T-GP-10.1 (Fase GP-10 — Motor: Hablar Mus por Parejas `BUG-012`)** — `getMusSpeakingOrder` y `getEligibleMusSpeakers` en `turn-order.ts` y `mus-phase.ts` consultando primero a la pareja de la Mano (`M / M+2`) y luego a la pareja del Postre (`M+1 / M+3`) en toda mano con Mano fijada (manteniendo rueda individual únicamente en *Mus corrido y sin señas*).
- [x] **T-GP-10.2 (Fase GP-10 — Motor y CPUs: Apuestas Completas en `PUNTO` `BUG-011`)** — Registro de `JUEGO: SKIPPED` al pasar a `LANCE_PUNTO`, verificación TDD al 100 % de `Paso × 4`, `Envido/Reenvido`, `Dejada` (`+1` inmediato o apuesta previa + `+1` de Punto en mesa salvo *"¡Fuera!"*), `Quiero` y `Órdago` al Punto, y recalibración de `CPUs` en `PUNTO`.
- [x] **T-GP-11.1 (Fase GP-11 — Tapete `100dvh`: `TableCoinCluster` Fuera de Cajas `BUG-013`)** — Componente `TableCoinCluster.tsx` con formaciones geométricas reales sin solape (`1`, `2`, `1+2`, `2+2`, `2+3`, `3+3`, `3+4`) ubicado sobre el paño verde delante de `PlayerHandFan` (abajo) y en el exterior inferior de los otros 3 asientos manteniendo `0px` de scroll.
- [x] **T-GP-11.2 (Fase GP-11 — Tapete `100dvh`: `deckAnchors` sin Colisiones `BUG-014`)** — Separación de `getDeckFeltAnchor` (4 bolsillos interiores libres en `Portrait`, `Landscape` y `Desktop` para barajado, corte, reparto y reposo) respecto de `getCardFlightTargetAnchor` + extracción de `PhysicalDeckStack.tsx`.
- [x] **T-GP-12.1 (Fase GP-12 — Cadencia Humana `Normal x1`, Acústica y Sync CPU)** — Recalibración realista en `presentation-timing.ts` (`SHUFFLE_MS = 1000`, `CUT_MS = 940` con `"CUT_RETURNING"`, `DEAL_CARD_STAGGER_MS = 235`, `DEAL_CARD_FLIGHT_MS = 380`, `DEAL_REVEAL_FLIP_MS = 380`), ajuste acústico en `card-acoustics.ts` y espera exacta en `CpuTurnScheduler`.
- [x] **T-GP-12.2 (Fase GP-12 — Ceremonia Artesanal de Cambio de Lance)** — `LanceTransitionPlaque.tsx` + `lance-herald-descriptors.ts` anunciando cada nuevo lance disputado (`La Grande`, `La Chica`, `Los Pares`, `El Juego`, `Al Punto`) con iluminación en la tira `2×2` de lances y toque acústico.
- [x] **T-GP-13.1..13.2 (Fase GP-13 — Matriz Geométrica Playwright `4 Sillas × 5 Viewports` y Cierre)** — Partición de `visual-audit-geometry.mjs`, `visual-audit-postre-rotation.mjs` y `visual-audit-coin-formations.mjs`, y auditoría E2E rotando el Postre por las 4 sillas (`0..3`) en los 5 viewports con tolerancia estricta `< 1px` de colisión mazo-cartas-monedas.

## Iteración 4 de Experiencia de Usuario, Conectividad LAN/Android y Pulido de Mesa (`T-UX-1 a T-UX-6`)
- [x] **T-UX-1 (Protocolo y Host de Sala)** — Mensajes `SWAP_SEATS`, `KICK_PLAYER`, `RENAME_PLAYER`, `KICKED_FROM_ROOM` y `ROOM_CLOSED` en `@musete/shared-protocol`, nombre por defecto `"Jugador"`, desambiguación automática por silla (`"Jugador 1"`, `"Jugador 2"`), soporte de `hostSeat` dinámico y monitor de inactividad de 10 minutos (`RoomInactivityMonitor`).
- [x] **T-UX-2 (Sala de Espera, Acceso Directo QR y Conectividad Android LAN `BUG-017..019`)** — Drag-and-drop por pulsación larga (`useSeatLongPressDrag.ts`), expulsión y renombrado inline en `LobbySeatCard.tsx`, entrada web directa por QR sin pasar por inicio ni mostrar botones de salida (`QrGuestStatusScreen.tsx`), retención de `PARTIAL_WAKE_LOCK`/`WifiLock`/`MulticastLock` en `MainActivity.kt`, sonda UDP LAN + re-anuncio/re-consulta mDNS periódica y latido WebSocket `PING`/`PONG`.
- [x] **T-UX-3 (Mesa: Declaración Automática 1 a 1 de Pares y Juego, Orden de Defensa a la Derecha y Pausas `BUG-020..021`)** — Coreografía paso a paso de Mano a Postre en `table-declaration-beats.ts` y `table-bet-resolution-beats.ts`, orden de respuesta a envites empezando siempre por el rival a la derecha de quien apuesta (`getOpposingEligibleSeatsFromRight`), pausas de `3000ms` (`~3s`) en `Quiero` / `No quiero` y caducidad individual de bocadillos `"Descarto X"` (`useDiscardAnimations.ts`).
- [x] **T-UX-4 (Caducidad Automática de Señas y Volteo de Cartas tras Reparto Completo)** — Auto-ocultación tras `3.8s` del cartel `active-signal-banner` en `TactileSignalsDrawer.tsx` (`BUG-022`), reparto 1 a 1 mostrando el dorso (`viewerFaceDownSlots` con `/cards/reverso.svg`) hasta que los 4 jugadores tienen sus 4 cartas y animación de volteo sincronizado (`DEAL_REVEAL_FLIP_MS`) en `SpanishCard.tsx`, `PlayerHandFan.tsx` y `table-presentation-plan.ts`.
- [x] **T-UX-5 (Reubicación del Contador de Mano, Recuadro Central Unificado y Salto de Línea de Pares/Juego)** — Eliminación del texto redundante de mano/fase en `TableCenterMat.tsx` e incorporación de `center-phase-box` (mostrando fase activa y conteo de `Pares` / `Juego`), insignia `HandTurnCounterBadge` (`data-testid="hand-turn-counter"`) situada a la derecha del nombre en móvil vertical (centrando el nombre entre el bloque de lances y el de mano), encima del bloque de lances en escritorio y a la derecha del bloque de lances en móvil apaisado (centrando ambos sobre la barra de hablado), y salto de línea de `Pares: Sí/No · Juego: Sí/No` debajo de `Compañero` y del nombre propio en `TopPartnerPod.tsx`, `ViewerStatusStrip.tsx` y `TableSeatAvatar.tsx`.
- [x] **T-UX-6 (Unificación Documental y Verificación Visual Playwright)** — Fusión de `UI_REDESIGN_PLAN.md` y `GAMEPLAY_AND_POLISH_PLAN.md` dentro de este `TASKS_PROGRESS.md` eliminando ficheros e información redundante, y validación integral mediante la suite visual de Playwright en los 5 viewports.

---

## Proyecto Gran Coliseo Estocástico Multi-Modalidad & 5.ª CPU de Élite `EXTREMA` (`Fases EX-1 a EX-4`)

### Fase EX-1: Canal Estocástico Anti-Trampas de Señas/Caza y Memoria Pública de Mesa (`packages/mus-engine`)
- [ ] **T-EX-1.1 — Emisión Estratégica de Señas por CPUs y Caza Estocástica Rival sin Fugas de Información**
  - **Sub-agente ideal:** `Engine & Game-Theory Specialist` (`self`).
  - **Archivos de entrada:** `AGENTS.md`, `docs/domain/REGLAS_MUS_ESPECIFICACION.md`, `packages/mus-engine/src/core/match-reducer.ts`, `packages/mus-engine/src/phases/discard-phase.ts`, `packages/mus-engine/src/bots/{bot-types,bot-runner}.ts`, `packages/shared-protocol/src/security/project-player-view.ts`.
  - **Archivos a crear/modificar (`<= 280` líneas efectivas):**
    - Crear `packages/mus-engine/src/bots/bot-signals.ts` (`chooseBotSignalForView`, `chooseBotSignalForSeat`, `getBotInterceptProbability`, `shouldAttemptSignalInterception` operando estrictamente sobre `canIntercept` público sin leer `SignalCode` oculto).
    - Modificar `packages/mus-engine/src/phases/discard-phase.ts` (limpiar `lastSignal: null` al completarse `DISCARD_COMPLETED` para no arrastrar señas previas sobre manos renovadas).
  - **Comando de verificación (bajo demanda del usuario):** `node scripts/check-file-limits.mjs && corepack pnpm --filter @musete/mus-engine typecheck`

- [ ] **T-EX-1.2 — Rastreador Bayesiano de Perfiles en Mesa (`In-Match Opponent & Partner Modeling`)**
  - **Sub-agente ideal:** `Engine & Game-Theory Specialist` (`self`).
  - **Archivos de entrada:** `packages/mus-engine/src/types/{state.types,actions.types}.ts`, `packages/mus-engine/src/bots/bot-types.ts`, `packages/shared-protocol/src/security/project-player-view.ts`.
  - **Archivos a crear/modificar (`<= 280` líneas efectivas):**
    - Crear `packages/mus-engine/src/bots/public-table-memory.ts` (`SeatBehaviorStats`, `PublicTableMemory`, `createInitialTableMemory`, `recordPublicMatchTransition` alimentado exclusivamente con eventos saneados por asiento y manos reveladas legalmente en `HAND_SHOWDOWN` / `ORDAGO_SHOWDOWN`, con priors Beta-Binomiales para corte de Mus, agresión en `NO_BET`, tasa de abandono `NO_QUIERO`, faroles descubiertos y señas del ronda actual).
    - Modificar `packages/mus-engine/src/bots/bot-types.ts` (añadir `"EXTREMA"` a `BotProfile` y `tableMemory?: PublicTableMemory | null` a `BotTurnView`).
  - **Comando de verificación (bajo demanda del usuario):** `node scripts/check-file-limits.mjs && corepack pnpm --filter @musete/mus-engine typecheck`

### Fase EX-2: Infraestructura Paralela del Gran Coliseo Multi-Regla (`scripts/cpu-arena/`)
- [ ] **T-EX-2.1 — Aleatorizador Completo de Dominio ($2^7 = 128$ Reglamentos + Parejas Mixtas) y Motor Instrumentado de Vacas Espejo**
  - **Sub-agente ideal:** `Simulation & Statistical Systems Engineer` (`self`).
  - **Archivos de entrada:** `scripts/calibrate-optimal-cpu.mjs`, `packages/mus-engine/src/types/config.types.ts`, `packages/mus-engine/src/bots/public-table-memory.ts`, `packages/mus-engine/src/bots/bot-signals.ts`.
  - **Archivos a crear/modificar (`<= 280` líneas efectivas):**
    - Crear `scripts/cpu-arena/ts-loader-hook.mjs` (resolución directa `.js -> .ts` en Node 22+ para hilo principal y *workers*).
    - Crear `scripts/cpu-arena/domain-randomizer.mjs` (estratificación exacta y muestreo de las 128 variantes `RoomRulesConfig`: `8_REYES`/`4_REYES`, `40`/`30` tantos, `3`/`5` juegos, `DIGITAL_TACTIL`/`PRESENCIAL_FISICO`, *Mus corrido*, *La Rebonita*, *El Perete*, mesas espejo puras `A+A vs B+B` y heterogéneas mixtas `A+C vs B+D`, más bancos separados de semillas de entrenamiento y *holdout*).
    - Crear `scripts/cpu-arena/match-driver.mjs` (`playInstrumentedVaca` y `playMirroredPair` con *Common Random Numbers*, PRNG independiente para señas/caza y contadores desagregados por lance, posición, dejadas, faroles, *Mus Negro*, señas y marcador).
  - **Comando de verificación (bajo demanda del usuario):** `node scripts/check-file-limits.mjs && corepack pnpm run lint`

- [ ] **T-EX-2.2 — Pool Paralelo en `node:worker_threads`, Inferencia Estadística (Elo / IC Wilson 95 %) y Coliseo Base 4-CPUs**
  - **Sub-agente ideal:** `Simulation & Statistical Systems Engineer` (`self`).
  - **Archivos de entrada:** `scripts/cpu-arena/{ts-loader-hook,domain-randomizer,match-driver}.mjs`, `.gitignore`.
  - **Archivos a crear/modificar (`<= 280` líneas efectivas):**
    - Crear `scripts/cpu-arena/arena-worker.mjs` y `scripts/cpu-arena/worker-pool.mjs` (ejecución paralela persistente a `0ms` sobre `os.availableParallelism() - 2` hilos).
    - Crear `scripts/cpu-arena/stats-and-elo.mjs` (intervalos de confianza de Wilson al 95 %, test pareado de McNemar / signo sobre vacas espejo, ajuste Bradley-Terry / Elo individual y por parejas mixtas, y curvas de convergencia suerte vs. habilidad).
  - **Comando de verificación (bajo demanda del usuario):** `node scripts/check-file-limits.mjs && corepack pnpm run lint`

### Fase EX-3: Arquitectura Cognitiva y Entrenamiento Evolutivo Minimax de `EXTREMA`
- [ ] **T-EX-3.1 — Módulos Cognitivos Puros de `EXTREMA` en `packages/mus-engine/src/bots/`**
  - **Sub-agente ideal:** `Principal Imperfect-Information Game Theorist` (`self`).
  - **Archivos de entrada:** `packages/mus-engine/src/bots/{optimal-hand-model,optimal-mus-discard,optimal-equity-eval,optimal-betting,public-table-memory,bot-signals}.ts`, `packages/mus-engine/src/phases/scoring-settlement.ts`.
  - **Archivos a crear/modificar (`<= 280` líneas efectivas):**
    - Crear `packages/mus-engine/src/bots/extreme-params.ts` (genoma estructurado `ExtremeCpuParams` de 32 pesos acotados, serialización `paramsToVector` / `vectorToParams` y constante `CALIBRATED_EXTREME_PARAMS`).
    - Crear `packages/mus-engine/src/bots/extreme-game-equity.ts` (tablas exactas DP de probabilidad de ganar el juego $W_{40}(s_A,s_B)$ y $W_{30}(s_A,s_B)$, supervivencia secuencial en el orden de cobro `GRANDE -> CHICA -> PARES -> JUEGO/PUNTO` y asimetría *"Para salirse"* / cobro inmediato de dejadas).
    - Crear `packages/mus-engine/src/bots/extreme-equity-eval.ts` (equidad combinatoria condicionada a señas rivales cazadas $\mathcal{H}(S)$ + bloqueo de naipes + perfil bayesiano observado por asiento $\hat{\theta}_{\text{agg}}, \hat{\theta}_{\text{bluff}}, \hat{\theta}_{\text{cut}}$).
    - Crear `packages/mus-engine/src/bots/extreme-mus-discard.ts` (corte/descarte específico `8_REYES` vs `4_REYES`, *Mus Negro*, protección de lances tempranos ante rival *"Para salirse"* y descarte complementario a la seña del compañero).
    - Crear `packages/mus-engine/src/bots/extreme-betting.ts` (envite/reenvite/órdago valorado en $\Delta P(\text{Juego})$, *bluff-catching* adaptativo frente a `FAROLERO`, robo de dejadas frente a `PRUDENTE`, envite-cebo hacia compañero señado y compensación de pareja mixta).
    - Modificar `packages/mus-engine/src/bots/{bot-runner,bot-strategy}.ts` y `packages/mus-engine/src/index.ts`.
  - **Comando de verificación (bajo demanda del usuario):** `node scripts/check-file-limits.mjs && corepack pnpm --filter @musete/mus-engine typecheck`

- [ ] **T-EX-3.2 — Optimizador Evolutivo `Sep-CEM` con *Racing* Minimax-CVaR, Entrenamiento Masivo y Suite Anti-Trampas / SLA `< 2ms`**
  - **Sub-agente ideal:** `Principal Imperfect-Information Game Theorist` (`self`).
  - **Archivos de entrada:** `packages/mus-engine/src/bots/extreme-*.ts`, `scripts/cpu-arena/{worker-pool,domain-randomizer,stats-and-elo}.mjs`.
  - **Archivos a crear/modificar (`<= 280` líneas efectivas):**
    - Crear `scripts/cpu-arena/cem-optimizer.mjs` (muestreo antitético separable $\boldsymbol{\mu} \pm \boldsymbol{\sigma} \odot \boldsymbol{\epsilon}$, *Racing* en 2 etapas y función objetivo compuesta $J(\boldsymbol{\theta}) = 0.60 \overline{W} + 0.25 \text{CVaR}_{0.25}(W) + 0.15 \min_s W_s + 0.02 \overline{\Delta \text{Juegos}}$).
    - Crear `scripts/train-extreme-cpu.mjs` (CLI maestro `--mode=all|colosseum|train|evaluate` y `--quick`, volcando todos los artefactos exclusivamente en `.artifacts/cpu-arena/`).
    - Actualizar `CALIBRATED_EXTREME_PARAMS` en `packages/mus-engine/src/bots/extreme-params.ts` con el genoma campeón validado fuera de muestra.
    - Crear `packages/mus-engine/tests/extreme-cpu-and-signals.test.ts` (prueba matemática de invariancia *Zero-Cheat* ante mutación de mazo/descartes/manos rivales/señas no cazadas, test de latencia `< 2ms` p99 y tests conductuales de caza, *endgame* y adaptación a `FAROLERO`/`PRUDENTE`) y actualizar `packages/mus-engine/tests/bot-simulation.test.ts`.
  - **Comando de verificación (bajo demanda del usuario):** `node scripts/train-extreme-cpu.mjs --mode=all && corepack pnpm --filter @musete/mus-engine test`

### Fase EX-4: Integración en Producto (`shared-protocol` + `client-ui`), Tratado Empírico y Certificación Final
- [ ] **T-EX-4.1 — Integración Completa de `CPU · Extrema` en Protocolo, Sala, Coordinador Host de Señas/Caza y Barreras UI**
  - **Sub-agente ideal:** `Full-Stack Protocol & Artisanal UI Specialist` (`self`).
  - **Archivos de entrada:** `AGENTS.md`, `docs/ai-references/anti-ai-design-rules.md`, `docs/ui-audit/DESIGN_SYSTEM_MUSETE.md`, `packages/shared-protocol/src/schemas/room.schema.ts`, `apps/client-ui/src/components/PartnerSeatsGrid.tsx`, `apps/client-ui/src/components/lobby/LobbySeatCardControls.tsx`, `apps/client-ui/src/components/table/table-helpers.ts`, `apps/client-ui/src/host/{host-bot-coordinator,cpu-turn-scheduler}.ts`, `apps/client-ui/tests/visual-audit-checks.mjs`.
  - **Archivos a crear/modificar (`<= 280` líneas efectivas):**
    - Modificar `packages/shared-protocol/src/schemas/room.schema.ts` y `packages/shared-protocol/tests/schemas.test.ts` (añadir `"EXTREMA"` a `BotProfileSchema`).
    - Crear `apps/client-ui/src/components/table/table-bot-signal-catalog.ts` (extraer etiquetas de CPUs y `SIGNAL_CATALOG` para bajar `table-helpers.ts` por debajo de `200` líneas efectivas) y modificar `apps/client-ui/src/components/table/table-helpers.ts` (`EXTREMA -> "Extrema"`, `"CPU Extrema"`).
    - Modificar `apps/client-ui/src/components/lobby/LobbySeatCardControls.tsx` (`<option value="EXTREMA">CPU · Extrema</option>` respetando `min-h-[44px]`, `text-base` y cero *AI slop*).
    - Crear `apps/client-ui/src/host/host-bot-signals.ts` y modificar `apps/client-ui/src/host/host-bot-coordinator.ts` (memoria pública de mesa por asiento CPU + emisión orgánica de señas y probabilidad realista de caza en modo `DIGITAL_TACTIL` respetando la cadencia de `CpuTurnScheduler`).
    - Modificar `apps/client-ui/tests/visual-audit-checks.mjs` (añadir `EXTREMA` en mayúsculas a `RAW_ENUM_REGEX`) y `apps/client-ui/tests/lobby-ui.test.tsx`.
  - **Comando de verificación (bajo demanda del usuario):** `corepack pnpm run check:governance && corepack pnpm run typecheck`

- [ ] **T-EX-4.2 — Tratado Analítico Basado en Datos (`docs/domain/ANALISIS_ESTRATEGICO_MUS_EXTREMA.md`) y Certificación Integral**
  - **Sub-agente ideal:** `Lead Statistical Data Scientist & Domain Author` (`self`).
  - **Archivos de entrada:** `.artifacts/cpu-arena/*.json` (métricas reales extraídas del Coliseo, del entrenamiento evolutivo y del *holdout* de 80 000+ vacas espejo), `docs/domain/REGLAS_MUS_ESPECIFICACION.md`.
  - **Archivos a crear/modificar:**
    - Crear `docs/domain/ANALISIS_ESTRATEGICO_MUS_EXTREMA.md` (estudio riguroso 100 % respaldado por las tablas empíricas reales: anatomía evolutiva de `EXTREMA` y matriz Elo/Wilson 95 % en mesas puras y mixtas; matemática del corte, descarte y *Mus Negro* en `8_REYES` vs `4_REYES`; economía real de piedras por lance, dejadas, faroles y Órdago; valor informacional de señas, silencio de Mano y umbral crítico $p^*_{\text{caza}}$; y demostración empírica de convergencia estratégica frente a la suerte de las cartas).
    - Actualizar `docs/tasks/TASKS_PROGRESS.md` y `docs/tasks/BUGFIX_LOG.md` (si aplica).
  - **Comando de verificación (bajo demanda del usuario):** `corepack pnpm run check:governance && corepack pnpm run typecheck && corepack pnpm test && corepack pnpm run test:visual`

- [ ] **Hito EX (Human-in-the-Loop)** — Revisión por el usuario del tratado `docs/domain/ANALISIS_ESTRATEGICO_MUS_EXTREMA.md`, auditoría de tablas Elo/Wilson y partida en vivo junto/contra `CPU · Extrema`.

---

## Registro Consolidado de Notas de Handoff
- **Fases 0 a 5 (Base Multiplataforma Completada):** Monorepo modular con motor determinista `@musete/mus-engine` (`97.69%` cobertura), barrera anti-trampas `projectPlayerView` + `sanitizeEventsForSeat` en `@musete/shared-protocol`, servidor embebido `axum` + `mdns-sd` en `src-tauri` (puerto LAN por defecto `6498`, assets embebidos y `rename_all_fields = "camelCase"`), PWA offline `sw.js` (desactivada en `tauri.localhost` con limpieza automática `webview_cleanup.rs`) y compilación nativa para Windows (`musete.exe`) y Android (`app-arm64-release.apk`).
- **Fases UI-0 a UI-5 (Identidad Artesanal y Ergonomía `100dvh` Completadas):** Paleta material congelada (`DESIGN_SYSTEM_MUSETE.md`), 3 fuentes `.woff2` locales, iconos artesanales `MusIcons.tsx` y `CoinIcons.tsx`, eliminación de la cabecera superior en mesa activa (`FloatingTableMenu.tsx` + `FloatingSignalsTrigger`), barra inferior de pulgar reducida a `62px` en Portrait y `BetStepper` en una sola fila táctil.
- **Fases GP-1 a GP-13 (Fidelidad Reglamentaria y Ritual Físico Completadas):** Barajeo criptográfico Fisher-Yates sin sesgo, *Mus corrido y sin señas* en la primera mano de la vaca, habla de Mus simultánea dentro de la pareja activa (`Pareja de la Mano -> Pareja del Postre`), variantes opcionales *La Rebonita* y *El Perete*, glosario castizo de Tembleque (`¡Fuera!`, CPUs *Maestra*, *Formal*, *Piedrera* y *Bravucona*), `TableCoinCluster` exterior sobre el paño con formaciones geométricas sin solape (`[1]`, `[2]`, `[1,2]`, `[2,2]`, `[2,3]`, `[3,3]`, `[3,4]`) y `PhysicalDeckStack` con bolsillos libres de colisión en las 4 rotaciones de Postre.
- **Iteración 4 UX (`T-UX-1..6` Completada):**
  - **Señas con auto-cierre (`BUG-022`):** `TactileSignalsDrawer.tsx` recibe `recentEvents` desde `GameTableScreen.tsx` y oculta automáticamente `active-signal-banner` a los `3800ms` de emitirse o interceptarse la seña, evitando que quede flotando permanentemente en el dispositivo emisor.
  - **Cartas boca abajo durante el reparto y volteo final:** `table-presentation-plan.ts` mantiene `viewerFaceDownSlots` activado mientras se entregan las cartas 1 a 1 hasta que los 4 asientos completan sus 4 cartas, añadiendo un paso de volteo (`DEAL_REVEAL_FLIP_MS = 380ms`) en el que `SpanishCard.tsx` gira del dorso (`/cards/reverso.svg`) a la cara real con animación de volteo horizontal escalonada (`flipDelaySec`).
  - **Reubicación de `Mano X` y recuadro central unificado:** Creado `HandTurnCounterBadge` (`data-testid="hand-turn-counter"`) en `LanceTransitionPlaque.tsx`, situado a la derecha de `ViewerStatusStrip` en `PortraitTableLayout.tsx`, encima de `LanceProgressStrip` en `DesktopTableLayout.tsx` y a la derecha de `LanceProgressStrip` sobre `BettingActionBar` en `LandscapeTableLayout.tsx`. Eliminada la línea superior redundante de `Mano X · Fase` en `TableCenterMat.tsx` y añadido `center-phase-box` para mostrar en el recuadro central la fase activa y el estado de conteo automático (`"Pares · Declarando de Mano a Postre"`, `"Juego · Declarando de Mano a Postre"`).
  - **Declaraciones `Pares` y `Juego` en nueva línea inferior:** Actualizados `TopPartnerPod.tsx`, `ViewerStatusStrip.tsx` y `TableSeatAvatar.tsx` (`data-testid="seat-declarations-{seat}"`) para que `Pares: Sí/No` y `Juego: Sí/No` salten siempre debajo de la línea de `Compañero` o del nombre del jugador en móvil vertical, móvil apaisado y escritorio, evitando ensanchamientos excesivos y recortes de texto.
  - **Unificación documental:** Fusionados `docs/tasks/UI_REDESIGN_PLAN.md` y `docs/tasks/GAMEPLAY_AND_POLISH_PLAN.md` en `docs/tasks/TASKS_PROGRESS.md` y eliminados ambos archivos redundantes.
  - **Cobro visual diferido de las piedras del recuento (`BUG-023`):** Añadido `preShowdownScores` en `HandShowdownSummary` (`@musete/mus-engine` y `@musete/shared-protocol`) y actualizado `resolveViewAmarracos` (`table-helpers.ts`) para que sobre el tapete solo se sumen en vivo las piedras de envites no queridos (`DEJADA`), mientras que las piedras del recuento de lances se desglosan en `HandShowdownModal` y aparecen visualmente en las monedillas de la mesa a partir de la siguiente mano (`CONTINUE_AFTER_SHOWDOWN`).
  - **Refinamiento de *El Perete*, monedas retiradas, acta de escritorio y tipografía del recuadro central:** Activadas por defecto *La Rebonita* y *El Perete* en `DEFAULT_ROOM_RULES`; *El Perete* introduce una pausa de `2s` (`PERETE_BANNER_MS`) tras voltear las cartas donde el portador canta `¡Perete!` y habla en primer lugar (`peretePrioritySeats`) para elegir entre cortar o forzar Mus (`pereteForcedMus: true`, permitiendo descartar `0..4` cartas al resto); monedas de 5 retiradas representadas como fichas semitransparentes con borde discontinuo (`withdrawn` en `SilverCoinIcon`); `HandTurnCounterBadge` incluye `Juego Y` debajo de `Mano X`; subtítulos de avisos centrales unidos con coma en una misma línea (`table-presentation-types.ts`, `table-bet-resolution-beats.ts`) y expresiones entre paréntesis (`(...)`) envueltas en bloques indivisibles (`inline-block whitespace-nowrap`) en `LanceTransitionPlaque.tsx` y `TableCenterMat.tsx` para que nunca se partan a mitad de renglón.
  - **Animación de colocación/recolocación/retirada de monedillas y +2s en mensajes explicativos centrales (mitad de tiempo en `x2`):** Añadido soporte de animación vectorial (`CoinMotionSpec` en `CoinIcons.tsx` y `getCoinSlotOffsets` en `TableCoinCluster.tsx`) para posar piedras nuevas, deslizar las ya presentes a su nueva formación geométrica y retirar las monedas de 1 necesarias (`seat-amarracos-removing-{seat}`) al canjearlas por una moneda extra de 5; incrementada en `+2000ms` la duración de todos los avisos explicativos del centro (`PERETE_BANNER_MS`, `DECLARATION_CONTESTED_SETTLE_MS`, `LANCE_OMITTED_PAUSE_MS`, `LANCE_TRANSITION_PAUSE_MS`, `QUIERO_ACCEPTED_HOLD_MS`, `NO_QUIERO_HOLD_MS`, `PRE_SHOWDOWN_BEAT_MS`) y creada `scaleCenterNoticeDurationMs` (`presentation-timing.ts`) para que en velocidad `Rápida (x2)` duren exactamente la mitad (`tiempo / 2`).
- **Planificación Proyecto Coliseo & CPU `EXTREMA` (`Fases EX-1 a EX-4` Diseñadas):** Auditado al completo `@musete/mus-engine`, `@musete/shared-protocol`, `calibrate-optimal-cpu.mjs` y selectores/host en `apps/client-ui`. Definida arquitectura modular (`<= 280` líneas efectivas por fichero) para: (1) emisión táctica de señas por CPUs y caza estocástica rival $p_{\text{caza}} \in [0.15, 0.35]$ sin violar jamás `projectPlayerView` + limpieza de `lastSignal` en `DISCARD_COMPLETED`; (2) memoria bayesiana pública por asiento (`PublicTableMemory`); (3) motor multihilo `node:worker_threads` (`scripts/cpu-arena/*.mjs`) sobre las $2^7 = 128$ combinaciones de `RoomRulesConfig` con vacas espejo CRN y artefactos aislados en `.artifacts/cpu-arena/`; y (4) optimización evolutiva `Sep-CEM` con *Racing* y objetivo compuesto Minimax-CVaR del genoma de 32 parámetros de `EXTREMA` valorando jugadas en probabilidad exacta de victoria de juego $W_T(s_A, s_B)$. Pendiente de confirmación del usuario para iniciar ejecución.
