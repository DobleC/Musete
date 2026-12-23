# Auditoría Forense de UI y Ergonomía Móvil (`apps/client-ui`)

> **Alcance:** Inspección exhaustiva línea por línea de los 23 archivos de interfaz, shell, estilos y configuración estática de `apps/client-ui` tras completar las Fases 0–5.
> **Marco de Evaluación:** [`docs/ai-references/anti-ai-design-rules.md`](../ai-references/anti-ai-design-rules.md), [`.agents/skills/anti-ai-design/SKILL.md`](../../.agents/skills/anti-ai-design/SKILL.md) y [`tundra-anti-ai-ui-guide.md`](../../.agents/skills/anti-ai-design/references/tundra-anti-ai-ui-guide.md).

---

## 1. Resumen Ejecutivo de Hallazgos Críticos

1. **Ausencia total de arquitectura responsive de mesa (`hooks/useResponsiveTable.ts` inexistente):**
   - No existe la carpeta `apps/client-ui/src/hooks/` ni subcarpetas modulares (`home/`, `lobby/`, `cards/`, `controls/`, `signals/`, `modals/`). Todos los componentes generales conviven planos en `src/components/` y `GameTableScreen.tsx` roza el límite duro de tamaño (**279 líneas totales**) apilando cabecera, marcador doble, cajón de señas, tapete en columna (`grid-cols-1 md:grid-cols-12`), mano de cartas y barra de apuestas en un flujo vertical con `min-h-screen`.
2. **Colapso geométrico en Móvil Vertical (`360x740`–`430x932`):**
   - En un teléfono `360x780`, la mesa renderiza **7 bloques verticales consecutivos** que suman **$> 1\,080\text{ px}$ de altura**, forzando al jugador a hacer scroll continuo hacia arriba para ver qué dijo su compañero o cuántos amarracos lleva, y hacia abajo para tocar sus cartas o envidar.
   - Peor aún: `PlayerHandFan.tsx` + `SpanishCard.tsx` (`size="lg"` = `w-24` = `96px`) renderizan `4 × 96px + 3 × 8px (gap-2) + 48px (paddings) = 456px` dentro de un viewport de `360px`, provocando recorte/compresión de naipes o desbordamiento horizontal.
3. **Síndrome agudo de "AI Slop Dashboard":**
   - **Tipografía:** `src/styles.css` tiene literalmente **1 línea** (`@import "tailwindcss";`). Cero fuentes `.woff2` locales, cero `@theme`, cayendo en `system-ui` desnudo sin `tabular-nums` en marcadores.
   - **Paleta:** Uso masivo del cliché fallback de IA (`bg-emerald-950` `#022c22` neón oscuro + `amber-500` + parches incoherentes de `indigo-950/60`, `indigo-500` y `sky-500` SaaS).
   - **Lluvia de *Pill Badges* e Iconos Cliché:** Más de **22 cápsulas `rounded-full`** repartidas por toda la interfaz (incluyendo *announcement pills* con `<Sparkles />` sobre los `h1`/`h2`), inflamación de `rounded-2xl` / `rounded-3xl` idénticos entre padres e hijos, y abuso de `<Sparkles />`, `<Flame />`, `<Bot />` y `<ShieldAlert />` de `lucide-react`.
   - **Fuga de Enums y Jerga Técnica al Usuario:** En pantalla se leen literales como `Fase Activa: SPEAK_MUS`, `Bot (ESTANDAR)`, `_musete._tcp.local.` y `transition` genérico en decenas de botones.

---

## 2. Inventario Estructural Faltante frente a la Arquitectura Objetivo

| Ruta Esperada / Requerida | Estado Actual en `apps/client-ui/src/` | Impacto |
| :--- | :--- | :--- |
| `src/hooks/useResponsiveTable.ts` | **No existe** | **CRÍTICO:** La mesa no distingue entre Portrait móvil (`100dvh`), Landscape móvil compacto (`max-height: 500px`) y Escritorio. |
| `apps/client-ui/public/fonts/*.woff2` | **No existe** | **CRÍTICO:** Sin tipografía con carácter ni soporte garantizado de fuentes locales en Hotspot sin Internet. |
| `src/styles.css` (`@theme` tokens) | Solo contiene `@import "tailwindcss";` (1 línea) | **CRÍTICO:** Cero tokens congelados de color, tipografía, radios semánticos ni sombras materiales. |
| `src/components/icons/*` | **No existe** (todo depende de `lucide-react`) | **ALTO:** Uso de iconos SaaS genéricos (`Sparkles`, `Flame`, `Bot`, `Trophy`) en vez de iconografía propia del Mus. |
| Submódulos `home/`, `lobby/`, `cards/`, `controls/`, `signals/`, `modals/` | Aplanados en `src/components/` y `src/components/table/` | **MEDIO:** Dificulta crear layouts diferenciados (`PortraitTableLayout` vs `DesktopTableLayout`) bajo el límite de `<= 280` líneas. |

---

## 3. Auditoría Forense Archivo por Archivo

### 3.1 Shell, Entrada y Configuración Base

#### [`apps/client-ui/index.html`](../../apps/client-ui/index.html)
- **`[CRÍTICO]` Responsive / Safe Areas (Línea 5):** `<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />` **omite `viewport-fit=cover`**, por lo que `env(safe-area-inset-top)` y `env(safe-area-inset-bottom)` devuelven `0px` en iOS/Android con notch o barra gestual, provocando solapamiento de la `ActionBar` con la barra inferior del sistema. Además, `user-scalable=no` penaliza accesibilidad fuera del tapete táctil.
- **`[ALTO]` AI Slop — Paleta por defecto (Líneas 2, 6, 14):** Hardcodea `#022c22` (`bg-emerald-950`) como fondo global en lugar de un bastidor cálido de madera/paño mate.
- **`[MEDIO]` Scaffolding / Preload:** No precarga fuentes `.woff2` locales (`<link rel="preload" as="font" type="font/woff2" crossorigin />`).

#### [`apps/client-ui/src/styles.css`](../../apps/client-ui/src/styles.css)
- **`[CRÍTICO]` AI Slop — Cero Sistema de Diseño (Línea 1):** Solo contiene `@import "tailwindcss";`. No define `@font-face` locales, ni bloque `@theme` de Tailwind v4, ni escala de radios semánticos (`--radius-shell` → `--radius-tight`), ni regla obligatoria `@media (prefers-reduced-motion: reduce)`, ni utilidades de bloqueo `100dvh`.

#### [`apps/client-ui/src/App.tsx`](../../apps/client-ui/src/App.tsx)
- **`[CRÍTICO]` Responsive Vertical (Línea 15):** Envuelve toda la app —incluida `GameTableScreen`— en `<div className="min-h-screen bg-emerald-950 text-stone-100">`. Usar `min-h-screen` (`100vh`) rompe en Safari iOS y Chrome Android (ignora la barra de direcciones dinámica) y permite scroll de documento en mitad de una partida.
- **`[ALTO]` Responsive / Solapamiento de Alertas (Líneas 16–41):** Los banners `RECONNECTING` y `errorBanner` (`mt-4`) empujan el flujo vertical del documento hacia abajo, desplazando la mesa fuera del área visible en Portrait.
- **`[MEDIO]` Accesibilidad Táctil (Líneas 32–39):** El botón de cerrar alerta (`p-1` + `h-4 w-4` = `24×24px`) incumple el mínimo obligatorio de `44×44px`.

#### [`apps/client-ui/src/components/AppErrorBoundary.tsx`](../../apps/client-ui/src/components/AppErrorBoundary.tsx)
- **`[MEDIO]` AI Slop — Color y Superficie (Líneas 50–65):** Usa el mismo contenedor cliché `rounded-2xl bg-emerald-900/70 shadow-2xl` con colores crudos `emerald-950` y `amber-500`, además de `min-h-screen` en lugar de `min-h-dvh`.

#### [`apps/client-ui/src/components/ActiveMatchBridgeScreen.tsx`](../../apps/client-ui/src/components/ActiveMatchBridgeScreen.tsx)
- **`[MEDIO]` Higiene Modular (Líneas 1–2):** Re-export residual de transición entre las Fases 3 y 4; revisar si algún test lo importa y mantener limpio o deprecar ordenadamente.

---

### 3.2 Pantallas Fuera de Mesa (`Home`, `Lobby`, `Hotspot`)

#### [`apps/client-ui/src/components/HomeScreen.tsx`](../../apps/client-ui/src/components/HomeScreen.tsx)
- **`[CRÍTICO]` AI Slop — Hero "Announcement Pill" Canónico (Líneas 63–65):** `<span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 ..."><Sparkles /> Local-First • 8 Reyes y 40 Piedras</span>` flotando justo encima del `<h1>Musete</h1>`. Es literalmente el anti-patrón #1 denunciado en la guía de Tundra (`"✨ Now in public beta"`).
- **`[ALTO]` AI Slop — Lavado de Degradado y Cajas Clónicas (Líneas 55, 82, 150–195):** Cabecera con `bg-gradient-to-br from-emerald-900/70 via-emerald-950 to-stone-950 rounded-3xl shadow-2xl`, seguida de cajas repetitivas `rounded-2xl border-emerald-800/80 bg-emerald-900/40 p-5 shadow-xl` y micro-kicker en mayúsculas `uppercase tracking-wider` (Línea 83).
- **`[ALTO]` AI Slop — UI Copy Robótico y Fuga de Estado Interno (Líneas 127–128, 155, 183, 192):**
  - Muestra al usuario el enum crudo de máquina de estados: `Fase: ${savedSnapshot.matchState.phase}` (ej. `LANCE_GRANDE` o `SPEAK_MUS`).
  - Copy artificial estilo dashboard: *"Crear Mesa Local LAN / Hotspot (con QR)"* y *"Jugar Modo Solitario (con 3 Bots)"* con icono `<Bot />` en vez de lenguaje natural de partida (*"Abrir mesa local"*, *"Echar un solitario"*).
- **`[ALTO]` Responsive Móvil / iOS Auto-Zoom (Líneas 93, 171):** Los `<input>` usan `text-sm` (`14px`), lo que fuerza a Safari en iPhone a hacer **auto-zoom brusco** al tocar el campo de nombre, descolocando el viewport. Además, los botones secundarios (`py-2` = `32px`) quedan por debajo de `44px` de alto, y usan `transition` ambiguo.

#### [`apps/client-ui/src/components/JoinRoomPanel.tsx`](../../apps/client-ui/src/components/JoinRoomPanel.tsx)
- **`[CRÍTICO]` Responsive en `360px` — Inputs Aplastados (Líneas 99–117):** `<div className="grid grid-cols-3 gap-2">` divide el ancho interior disponible (`360px - 32px - 40px = 288px`) dejando la caja del PIN en apenas **`90px` de ancho** con `placeholder="PIN (4 dígitos)"` cortado, y ambos `<input>` a `text-xs` (`12px` → provoca zoom forzado en iOS y altura de `34px < 44px`).
- **`[ALTO]` AI Slop — Copy Técnico Expuesto (Líneas 41, 53):** Muestra literales de ingeniería de red al jugador de bar: `"Escaneo mDNS"` y ``No se han detectado salas `_musete._tcp.local.` todavía``.
- **`[MEDIO]` Tipografía:** El listado de salas e IPs carece de `tabular-nums`, y el botón *"Unirse"* mide solo `28px` de alto (`py-1.5 text-xs`).

#### [`apps/client-ui/src/components/LobbyScreen.tsx`](../../apps/client-ui/src/components/LobbyScreen.tsx)
- **`[ALTO]` AI Slop — Paleta Índigo, Píldoras y `Sparkles` (Líneas 45, 62, 125–127):**
  - Píldora `rounded-full` sobre el título de la sala (Línea 45).
  - Botón *"Rellenar huecos con Bots"* en **índigo SaaS** (`border-indigo-400/40 bg-indigo-950/60 text-indigo-200`, Línea 62), rompiendo por completo la paleta de mesa española.
  - Banner inferior de espera con `<Sparkles />` (Línea 126).
- **`[ALTO]` Responsive Vertical (`360x780`) — Acción Principal Enterrada:** Apila verticalmente Cabecera + `QrInviteCard` + `PartnerSeatsGrid` (4 tarjetas) + `RoomRulesForm` (3 bloques) + Pie de inicio, superando los `1\,250\text{ px}` de alto. En móvil vertical el botón **"Repartir Cartas e Iniciar Partida"** queda oculto muy por debajo del pliegue sin barra inferior fija (*sticky footer*).

#### [`apps/client-ui/src/components/PartnerSeatsGrid.tsx`](../../apps/client-ui/src/components/PartnerSeatsGrid.tsx)
- **`[CRÍTICO]` AI Slop — Cuadrícula de Tarjetas con Bordes Coloreados, Índigo/Azul Cielo y Enums Crudos (Líneas 30–53, 66–80, 133):**
  - Distingue equipos con azul cielo digital (`sky-500/40 bg-sky-950/20 text-sky-300`) y bots con violeta/índigo (`indigo-500/20 text-indigo-300`).
  - Lluvia de *pill badges* `rounded-full` en cada asiento (`Asiento Libre`, `Bot (ESTANDAR)`, `Conectado`).
  - Muestra literales en mayúsculas crudas: `Bot (ESTANDAR)`, `Estrategia: FAROLERO`.
  - No representa visualmente la geometría real de **mesa cruzada** (compañero enfrente, rivales a los lados); parece un directorio de empleados SaaS.
- **`[ALTO]` Responsive en `360px` (Líneas 104–170):** Dentro de cada tarjeta (`288px` útiles), la fila inferior intenta meter en horizontal: Avatar (`36px`) + Nombre/Subtítulo + `<select>` (`Configurar Bot`), provocando colisión y truncado en nombres de longitud media y controles de `28px` de altura (`py-1 text-xs`).

#### [`apps/client-ui/src/components/QrInviteCard.tsx`](../../apps/client-ui/src/components/QrInviteCard.tsx)
- **`[ALTO]` Responsive en `360px` — Desbordamiento de URL `<code>` (Líneas 75–116):** El contenedor hijo `<div className="flex-1 space-y-3">` no tiene `min-w-0`, por lo que `<code className="block truncate ...">{activeUrl}</code>` con URLs largas (`http://192.168.137.1:4173/?pin=4821`) expande el flex item en `360px` rompiendo el ancho de tarjeta.
- **`[MEDIO]` AI Slop / Materialidad (Líneas 34, 76):** El QR usa fondo blanco puro `#ffffff` frío y tinta `#042f2e` en vez de papel naipe marfil cálido (`#F6F0E2`) y tinta nogal oscuro (`#16110E`) con excelente contraste de lectura óptica (>15:1). Botones `"¿Sin Wi-Fi?"` y copiar enlace miden `< 32px` (incumplen `44×44px`).

#### [`apps/client-ui/src/components/RoomRulesForm.tsx`](../../apps/client-ui/src/components/RoomRulesForm.tsx)
- **`[ALTO]` AI Slop — Inflación de Cajas Anidadas y Píldoras (Líneas 12–23, 26, 56, 86):** Tarjeta `rounded-2xl` que encierra 3 sub-tarjetas `rounded-xl` que a su vez encierran botones `rounded-lg` + píldora `rounded-full` (`"Configuradas por el Anfitrión"`). Tres niveles de cajas con bordes y fondos para elegir apenas 3 interruptores de partida.
- **`[MEDIO]` Ergonomía Táctil (Líneas 33, 45, 63, 75):** Botones de selector con `py-1.5 text-xs` (`~30px` de alto, inferior al mínimo táctil de `44px`).

#### [`apps/client-ui/src/components/HotspotGuideModal.tsx`](../../apps/client-ui/src/components/HotspotGuideModal.tsx)
- **`[ALTO]` AI Slop — Píldora sobre Título, Glassmorphism y Trío de Tarjetas Clónicas (Líneas 14, 28–30, 46–85):**
  - Fondo con `backdrop-blur-sm` y *announcement pill* `rounded-full` (`Modo 100% Sin Internet`) encima del `<h2>`.
  - Tres cajas clónicas `rounded-xl bg-emerald-900/50 border` en lugar de una lista editorial numerada limpia con divisores finos de 1px.
- **`[ALTO]` Responsive Móvil (`360x740` y `844x390` Landscape) (Línea 24):** El contenedor del diálogo **carece de `max-h-[90dvh]` y `overflow-y-auto`**. En pantallas verticales bajas (`360x640` / `360x740`) o en móvil apaisado (`844x390`), el botón **"Entendido"** y el botón de cierre quedan cortados fuera del viewport sin posibilidad de hacer scroll.

---

### 3.3 Mesa de Juego, Naipes, Controles y Modales (`table/`)

#### [`apps/client-ui/src/components/GameTableScreen.tsx`](../../apps/client-ui/src/components/GameTableScreen.tsx)
- **`[CRÍTICO]` Responsive Vertical Roto — Apilamiento de 7 Pisos y `min-h-screen` (Líneas 118, 184–242):**
  1. Usa `min-h-screen` sin `height: 100dvh; overflow: hidden`.
  2. En móvil (`< 768px`), `grid-cols-1 md:grid-cols-12` (Línea 191) apila **uno debajo de otro**:
     - Header (`~64px`)
     - `AmarracosScoreboard` en 2 filas (`~148px`)
     - `TactileSignalsDrawer` (`~56px` cerrado / `~260px` abierto)
     - Asiento Compañero + cartas (`~135px`)
     - Rival Izquierdo + cartas (`~135px`)
     - `TableCenterMat` (`~165px`)
     - Rival Derecho + cartas (`~135px`)
     - `PlayerHandFan` + `TableSeatAvatar` propio (`~240px`)
     - `BettingActionBar` (`~110px`)
     - **Suma vertical en `360x780`: $\approx 1\,188\text{ px}$** (un **152% de la pantalla**, destruyendo por completo la experiencia de juego a una mano).
  3. En móvil girado en horizontal (`844x390`, `md:` activo), los 5 bloques verticales siguen sumando `> 680px` sobre `390px` de alto.
- **`[CRÍTICO]` AI Slop — Fuga de Código Interno en Cabecera (Líneas 123–125):** `<span className="rounded-full ...">Fase Activa: {playerView.phase} • {formatPhaseTitle(playerView.phase)}</span>` imprime `Fase Activa: SPEAK_MUS` o `Fase Activa: LANCE_GRANDE` directamente en la cabecera.
- **`[ALTO]` Gobernabilidad de Tamaño (Línea 279):** El archivo tiene 279 líneas totales; necesita dividirse limpiamente en `GameTableScreen.tsx` (orquestador fino) + `PortraitTableLayout.tsx` + `DesktopTableLayout.tsx`.

#### [`apps/client-ui/src/components/table/AmarracosScoreboard.tsx`](../../apps/client-ui/src/components/table/AmarracosScoreboard.tsx)
- **`[CRÍTICO]` Responsive Vertical (Línea 116):** `grid-cols-1 gap-2 sm:grid-cols-2` apila las dos tarjetas de puntuación verticalmente por debajo de `640px`, devorando `~150px` de altura crítica en el móvil antes siquiera de empezar a pintar el tapete.
- **`[ALTO]` AI Slop — Estética de Widget SaaS en vez de Piedras Físicas (Líneas 36–38, 49, 73–98):**
  - Usa `sky-400/50 bg-sky-950/40` para la Pareja B, píldora `rounded-full` para `"Tú"`, icono `<Trophy />` de Lucide y cuadraditos/puntos planos de `8px–10px` con sombra neón `shadow-amber-300/60`, en lugar de representar amarracos y piedras/garbanzos con materialidad artesanal sobre madera y números `tabular-nums`.

#### [`apps/client-ui/src/components/table/TableSeatAvatar.tsx`](../../apps/client-ui/src/components/table/TableSeatAvatar.tsx)
- **`[CRÍTICO]` AI Slop — Explosión de *Pill Badges* (Líneas 49–55, 75, 89, 94, 105–144):** Un solo avatar llega a renderizar simultáneamente **hasta 6 chips/píldoras redondeadas** (`speechBubbleText`, `Tú`, `Mano`, `Postre`, `¡No hay Mus!`, `Descarta 2`, `Pares: Sí`, `Juego: No`) usando además `bg-indigo-500/30` y `bg-sky-500/25`.
- **`[ALTO]` Bug CSS y Desplazamiento de Layout (Línea 52):** `className=" -top-3 rounded-full bg-amber-400 ..."` tiene `-top-3` **sin `absolute`**, por lo que cuando un jugador habla (`"Mus"`, `"Envido 2"`), el bocadillo entra en el flujo normal y **aumenta la altura del avatar `24px`**, haciendo saltar verticalmente todo el tapete y las cartas del jugador en cada turno.
- **`[ALTO]` Invasión Lateral en Portrait:** Con `max-w-28` + icono + paddings (`~165px` de ancho), no cabe en un flanco lateral compacto de móvil vertical (`76px–84px`).

#### [`apps/client-ui/src/components/table/RivalCardBackFan.tsx`](../../apps/client-ui/src/components/table/RivalCardBackFan.tsx)
- **`[ALTO]` Responsive en Flancos Laterales (Líneas 21, 41):** Renderiza siempre 4 `SpanishCard` `size="xs"` (`w-10` = `40px` × `61px` de alto) en horizontal (`~124px` de ancho). En móvil vertical, colocar esto en los asientos izquierdo y derecho aplasta el centro del tapete o obliga a apilar los rivales en una sola columna vertical. Requiere una variante compacta para flancos laterales en Portrait.

#### [`apps/client-ui/src/components/table/TableCenterMat.tsx`](../../apps/client-ui/src/components/table/TableCenterMat.tsx)
- **`[ALTO]` AI Slop — Lluvia de Cápsulas e Iconos Cliché (Líneas 60, 86–95, 127–138):**
  - Cápsula superior `rounded-full` repitiendo la fase que ya mostraba el header (`Mano #1 • Hablar Mus`).
  - Iconos `<Flame />` y `<Sparkles />` en cada lance completado (`rounded-full` × 5 lances), además de `animate-pulse` infinito en el texto de Órdago.
- **`[ALTO]` Exceso de Altura en Portrait (Líneas 57–141):** Tres filas de cajas con `py-4` y bordes anidados ocupan `160px–210px` de alto incluso cuando no hay envites activos.

#### [`apps/client-ui/src/components/table/SpanishCard.tsx`](../../apps/client-ui/src/components/table/SpanishCard.tsx)
- **`[CRÍTICO]` Responsive en `360px` (Líneas 25–31):** `size="lg"` fija `w-24` (`96px`) sin escala fluida `clamp()`. Cuatro cartas de `96px` sin solapamiento controlado desbordan pantallas de `360px`.
- **`[ALTO]` Accesibilidad y Halo Artificial (Líneas 51–53):**
  - `focus:outline-none` **elimina por completo el anillo de foco de teclado (`:focus-visible`)**, violando WCAG 2.4.7 y las reglas de `platform-rules.md`.
  - Usa halo coloreado `shadow-amber-500/30` en vez de sombra física de naipe elevado sobre paño y marco nítido de selección.
  - Cuando `size="xs"` (`40px`), si llegara a ser interactivo quedaría por debajo de `44px` (actualmente `xs` es solo lectura, pero debe documentarse explícitamente como no interactivo).

#### [`apps/client-ui/src/components/table/PlayerHandFan.tsx`](../../apps/client-ui/src/components/table/PlayerHandFan.tsx)
- **`[CRÍTICO]` Desbordamiento Horizontal y Saltos de Altura en Móvil (Líneas 31, 57–67):**
  - `flex items-center justify-center gap-2` con 4 cartas `w-24` (`96px`) rotadas `-6deg..+6deg` requiere **`~416px` de ancho neto** más paddings de contenedores padres, rompiendo en `360px` y `390px`.
  - Los párrafos condicionales (`canSelectDiscards` y `pendingSubmittedCardIds` con texto `text-indigo-300`, Líneas 57–67) aparecen y desaparecen cambiando la altura del bloque en `+24px` y desplazando las cartas hacia arriba/abajo.

#### [`apps/client-ui/src/components/table/BettingActionBar.tsx`](../../apps/client-ui/src/components/table/BettingActionBar.tsx)
- **`[CRÍTICO]` Ergonomía de Una Sola Mano y Altura Variable en Portrait (Líneas 85–274):**
  - En `AWAITING_DEFENSE` (Líneas 219–272), escupe **6 botones sueltos con `flex-wrap`** (`No Quiero`, `Quiero (N)`, `Reenvido +2`, `Reenvido +5`, `Reenvido +10`, `¡Órdago!`) más la fila `"¡Es tu turno!"`, envolviéndose en **3 o 4 filas de altura variable (`~165px`)** en `360px`, lo que empuja las cartas propias hacia arriba o fuera de pantalla.
  - En `NO_BET` (Líneas 149–213), mezcla **7 controles en una sola bolsa `flex-wrap`**, incluyendo un `<input type="number">` minúsculo (`w-12 text-xs` → auto-zoom en iOS y difícil de pulsar con el pulgar) en lugar de un `BetStepper` táctil (`-` / `+` / `+2` / `+5` / `+10`) limpio de `>= 44×44px`.
  - Todos los botones miden `32px–36px` de alto (`py-2 text-xs`), por debajo del estándar táctil obligatorio de `44×44px`.
- **`[ALTO]` AI Slop — Colores Índigo, Iconos Cliché y `animate-pulse` (Líneas 62, 75, 89, 211, 255):**
  - Botones `Reenvido` en `bg-indigo-500` (color SaaS ajeno al Mus).
  - Iconos `<Flame />`, `<Sparkles />`, `<ShieldAlert />` y `<Hand className="animate-pulse" />`.
  - Uso repetido de `transition` sin propiedades explícitas.

#### [`apps/client-ui/src/components/table/TactileSignalsDrawer.tsx`](../../apps/client-ui/src/components/table/TactileSignalsDrawer.tsx)
- **`[CRÍTICO]` Invasión de Espacio Vertical en la Mesa (Líneas 35–119):** Cuando `signalsMode === "DIGITAL_TACTIL"`, inserta una barra fija morada/índigo (`border-indigo-400/40 bg-indigo-950/60`) en mitad del flujo vertical del tapete; al abrirla (`isOpen`), despliega una **rejilla de 9 botones (5 filas en móvil = `~260px` de alto)** que empuja todo el tapete y las cartas fuera del viewport. Debe convertirse en un *bottom sheet* / cajón superpuesto efímero activado desde un botón discreto en la barra de control, con aviso flotante compacto para *"Cazar seña"*.
- **`[ALTO]` AI Slop — Estética Cyberpunk Índigo (Líneas 37, 86, 111):** Toda la paleta del componente usa `indigo-950`, `indigo-900`, `indigo-300` e icono `<Radio />`.

#### [`apps/client-ui/src/components/table/HandShowdownModal.tsx`](../../apps/client-ui/src/components/table/HandShowdownModal.tsx)
- **`[ALTO]` AI Slop — Píldoras, Degradados y `Sparkles`/`Flame` (Líneas 45, 48–59, 140, 182):**
  - *Announcement pill* `rounded-full` con `<Flame />` o `<Award />` sobre el `<h2>`.
  - Píldora `rounded-full` en `"¡Adentro! (Cierra el juego)"` y `<Sparkles />` en el botón *"Siguiente Mano"*.
  - Contenedor `max-h-[90vh]` (usa `vh` en vez de `dvh`), y la botonera inferior no está fijada (`sticky bottom-0`), obligando en móvil vertical a hacer scroll largo tras las 4 manos descubiertas y los 4 lances para poder pulsar *"Siguiente Mano"*.
- **`[MEDIO]` Responsive en `360px` (Líneas 69–76, 104–113):** El resumen de piedras/juegos usa azul cielo (`text-sky-300`) sin `tabular-nums`, y las 4 cartas descubiertas por asiento tienen poco contraste jerárquico respecto a la pareja ganadora.

#### [`apps/client-ui/src/components/table/table-helpers.ts`](../../apps/client-ui/src/components/table/table-helpers.ts)
- **`[MEDIO]` Copy de Dominio Mejorable (Líneas 40–86):** `formatTeamLabel` devuelve `"Pareja A (1-3)"` / `"Pareja B (2-4)"` en vez de permitir etiquetas contextuales humanas (*"Nosotros"* / *"Ellos"* en mesa activa, manteniendo nombres de pareja en modales). La geometría antihoraria `getRelativeTableSeats` (Líneas 21–28) es **matemáticamente impecable** y debe preservarse intacta.

---

## 4. Contratos de Test Existentes que el Rediseño DEBE Preservar

Para no romper ninguna suite de `vitest` ni el arnés E2E de 4 ventanas (`tests/game-table-ui.test.tsx`, `tests/lobby-ui.test.tsx`, `tests/e2e-four-windows-harness.ts`), el rediseño conservará estos selectores y roles semánticos (o actualizará limpiamente solo los textos de copy si se acuerda en la fase de tests):

- `id="player-name-input"` en `HomeScreen`.
- `data-testid="lobby-seat-card-{0..3}"` y `data-testid="room-pin-badge"` en `LobbyScreen`.
- `data-testid="game-table-screen"`, `data-testid="amarracos-scoreboard"`, `data-testid="scoreboard-TEAM_A"`, `data-testid="scoreboard-TEAM_B"`.
- `data-testid="seat-slot-{bottom,top,left,right}"`, `data-testid="table-seat-{0..3}"`, `data-testid="seat-speech-{0..3}"`.
- `data-testid="player-hand-fan"`, `data-testid="my-hand-card-${card.id}"`, `data-testid="rival-hand-hidden-${seat}"`, `data-testid="rival-hand-revealed-${seat}"`.
- `data-testid="table-center-mat"`, `data-testid="center-draw-pile"`, `data-testid="center-active-bet"`.
- `data-testid="betting-action-bar"`, `data-testid="tactile-signals-panel"`, `data-testid="active-signal-banner"`, `data-testid="emit-signal-${code}"`.
- `data-testid="hand-showdown-modal"`, `data-testid="showdown-hand-seat-{0..3}"`, `data-testid="settlement-step-${lance}"`.

> **Nota sobre aserciones textuales actuales en `lobby-ui.test.tsx` y `game-table-ui.test.tsx`:**
> `lobby-ui.test.tsx` busca actualmente `/Fase Activa: SPEAK_MUS/i`, `/Guía Modo Hotspot/i`, `/Jugar Modo Solitario/i` y `/Repartir Cartas e Iniciar Partida/i`. En las Fases UI-2 y UI-3, al limpiar los enums crudos (`SPEAK_MUS` → *"Hablar mus"*) y refinar el copy castizo (*"Echar un solitario"*, *"Abrir mesa local"*, *"Repartir"*), se actualizarán de forma sincronizada las expresiones regulares de `lobby-ui.test.tsx`, `game-table-ui.test.tsx` y `e2e-four-windows-harness.ts` manteniendo el 100 % de las garantías funcionales y anti-trampas.
