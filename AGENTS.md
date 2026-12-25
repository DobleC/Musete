# AGENTS.md — Constitución de Desarrollo Agéntico para **Musete**

Este documento define las reglas inquebrantables de ingeniería para cualquier agente o sub-agente que intervenga en el repositorio **Musete**. Su cumplimiento es obligatorio antes de dar por completada cualquier tarea.

---

## 1. Principios Arquitectónicos Inquebrantables

1. **Separación Estricta de Capas (Monorepo Modular):**
   - `packages/mus-engine`: Motor puro y determinista de las reglas del Mus en TypeScript. **PROHIBIDO** importar librerías de UI (React, DOM), red (WebSockets, Fetch) o Tauri.
   - `packages/shared-protocol`: Esquemas `Zod`, contratos de mensajes cliente/servidor y función crítica de seguridad `projectPlayerView(matchState, viewerSeat)`. Solo puede depender de `@musete/mus-engine` y `zod`.
   - `apps/client-ui`: Interfaz gráfica en React 19 + TailwindCSS v4 + `motion` + `Zustand`. Interactúa con el sistema subyacente exclusivamente a través del patrón **`PlatformAdapter`** (`WebPlatformAdapter` para PWA o `TauriPlatformAdapter` para App Nativa).
   - `src-tauri`: Backend nativo en Rust encargado **exclusivamente** de capacidades del sistema operativo: servidor HTTP estático + Hub WebSocket local (`axum`), descubrimiento mDNS (`mdns-sd`) e inspección de interfaces de red LAN/Hotspot. **PROHIBIDO duplicar lógica o reglas del Mus en Rust.**

2. **Prohibición Absoluta de Código Monolítico:**
   - **Límite duro:** Ningún archivo de código (`.ts`, `.tsx`, `.rs`, `.mjs`) puede superar las **280 líneas efectivas** (sin contar líneas en blanco ni comentarios).
   - El comando `pnpm run check:governance` verifica este límite mecánicamente y bloquea cualquier entrega que lo supere. Si un archivo se acerca a 240 líneas, divídelo en submódulos cohesivos.

3. **Tipado Estricto y Cero `any`:**
   - TypeScript corre con `"strict": true`, `"noUncheckedIndexedAccess": true` y `"exactOptionalPropertyTypes": true`.
   - Está terminantemente prohibido usar `any`, `@ts-ignore` o `@ts-expect-error` sin justificación arquitectónica.
   - Todo mensaje recibido por WebSocket o Tauri IPC debe ser validado en tiempo de ejecución mediante esquemas `Zod`.

4. **Anti-Trampas por Diseño (Seguridad de Estado Oculto):**
   - El Host Autoridad jamás transmite `MatchState` crudo por la red.
   - Antes de emitir por WebSocket a cualquier asiento $S \in \{0, 1, 2, 3\}$, el estado pasa obligatoriamente por `projectPlayerView(state, S)`, que reemplaza las cartas privadas de los otros 3 jugadores por su conteo y elimina el orden del mazo (`drawPile`) y de los descartes (`discardPile`) salvo cuando las cartas se descubren legalmente en `HAND_SHOWDOWN`.

5. **Identidad Artesanal Anti-IA y Ergonomía Mobile-First (`apps/client-ui`):**
   - Todo diseño o modificación visual en `apps/client-ui` está sujeto obligatoriamente a [`docs/ai-references/anti-ai-design-rules.md`](docs/ai-references/anti-ai-design-rules.md), a los tokens congelados de [`docs/ui-audit/DESIGN_SYSTEM_MUSETE.md`](docs/ui-audit/DESIGN_SYSTEM_MUSETE.md) y al skill local [`.agents/skills/anti-ai-design/SKILL.md`](.agents/skills/anti-ai-design/SKILL.md) (junto a [`tundra-anti-ai-ui-guide.md`](.agents/skills/anti-ai-design/references/tundra-anti-ai-ui-guide.md)).
   - **Prohibición mecánica de "AI Slop":** Cero emojis en código/UI, cero peticiones a Google Fonts externas (solo `.woff2` locales en `public/fonts/`), cero clases de color fuera del sistema de tokens de tapete/nogal/naipe/latón/albero, cero lluvia de *pill badges* (`rounded-full`) o cápsulas sobre títulos, y cero *glassmorphism*/neón gratuito.
   - **Mobile-First Vertical Real:** En móvil vertical (`360x740`–`430x932`), la mesa activa corre bloqueada a `100dvh` sin scroll de página, con objetivos táctiles $\ge 44\times 44\text{px}$ y las 4 cartas propias despejadas sobre la barra de pulgar.

---

## 2. Reglas de Dominio por Defecto (Musete)

- **Configuración predeterminada de sala (`DEFAULT_ROOM_RULES`):**
  - Modalidad: **8 Reyes** (`12` y `3` equivalen a Rey/Cerdo, valor 10 en Juego; `1` y `2` equivalen a **Pito**, valor 1 en Juego). Configurable en sala a **4 Reyes**.
  - Tanteo: **40 tantos / piedras** por juego (8 amarracos de 5 piedras c/u), vaca al mejor de 3 juegos (a 2 juegos ganados). Configurable a 30 tantos y al mejor de 5 juegos (a 3 juegos ganados).
  - Variantes tradicionales activas por defecto (`true`): *Mus corrido y sin señas* en la primera mano de cada vaca (`enableMusCorridoFirstHand`), *La Rebonita / Real verdadera* (`enableLaReal`) y *El Perete* (`enablePerete`).
  - Señas: Modo **`PRESENCIAL_FISICO`** por defecto (los 4 jugadores están juntos físicamente), con interruptor opcional en sala para activar **`DIGITAL_TACTIL`** en pantalla (forzado automáticamente cuando juega 1 humano con 3 CPUs, con prohibición estricta de mentir en las señas).
  - Perfiles de CPU: 5 niveles en `@musete/mus-engine` (`EXTREMA` / *Profesional*, `OPTIMA` / *Avanzada*, `ESTANDAR` / *Formal*, `PRUDENTE` / *Piedrera* y `FAROLERO` / *Bravucona*). Al autorrellenar sillas vacías, el compañero de un humano es por defecto `EXTREMA` (*Profesional*) y las parejas formadas por CPUs son `OPTIMA` (*Avanzada*).
- **Baraja e Iconografía Generada:**
  - `apps/client-ui/public/cards/` contiene los **49 archivos SVG** optimizados (`{oros,copas,espadas,bastos}_{1..12}.svg` incluyendo 8s y 9s + `reverso.svg`). El motor `@musete/mus-engine` filtra y utiliza exclusivamente los **40 naipes reglamentarios** del Mus (excluyendo 8 y 9).
  - Todos los iconos de la app (Móvil Android/iOS a sangre y Escritorio/Web con borde amarillo de tapete) y los activos de tienda (`.artifacts/play-store/`) se generan programáticamente mediante `pnpm run playstore:assets` (`scripts/play-store-*.mjs`). **Prohibido sobrescribirlos manualmente con `tauri icon`.**

---

## 3. Protocolo de Trabajo para Sub-Agentes

1. **Lectura Previa Obligatoria:**
   - Antes de escribir código, lee este `AGENTS.md`, el estado actual en `docs/tasks/TASKS_PROGRESS.md`, el historial de incidencias en `docs/tasks/BUGFIX_LOG.md` y los documentos de `docs/ai-references/` y `docs/adr/` indicados en tu tarea.
   - Si tu tarea toca `apps/client-ui`, es **obligatorio** leer antes `docs/ai-references/anti-ai-design-rules.md`, `docs/ui-audit/DESIGN_SYSTEM_MUSETE.md` y `docs/tasks/TASKS_PROGRESS.md`.
2. **Prohibido Usar APIs Obsoletas:**
   - En **Tauri v2**, usa `@tauri-apps/api/core` (`invoke`, `Channel`) y `src-tauri/capabilities/*.json`. Nunca uses `@tauri-apps/api/tauri` ni `allowlist` de Tauri v1.
   - En **Animaciones**, usa `motion/react` (no el paquete antiguo `framer-motion` legado si ya está `motion`).
3. **Ejecución de Tests Bajo Demanda Explícita del Usuario:**
   - **NO ejecutes de forma automática la batería de tests al finalizar cada serie de cambios** (`pnpm test`, `pnpm run test:visual`, `cargo test` ni suites de auditoría E2E/Playwright). Toda la fase de ejecución de tests **solo debe llevarse a cabo cuando el usuario lo pida activamente**.
   - Cuando el usuario solicite explícitamente pasar la verificación/tests, las comprobaciones de referencia son:
     - `pnpm run check:governance` (límites de 280 líneas + ESLint + reglas Anti-IA)
     - `pnpm run typecheck`
     - `pnpm test` / `cargo test` / `pnpm run test:visual` (según alcance solicitado)
   - Actualiza `docs/tasks/TASKS_PROGRESS.md` al finalizar tu tarea dejando notas de *handoff* claras para el siguiente agente, y registra cualquier corrección de errores en `docs/tasks/BUGFIX_LOG.md`.
4. **Prohibición de Commits Automáticos (`git commit` / `git push`):**
   - **PROHIBIDO ejecutar `git commit` o `git push` por iniciativa propia.** Solo se debe hacer commit o push cuando el usuario lo ordene explícitamente en ese turno concreto.
