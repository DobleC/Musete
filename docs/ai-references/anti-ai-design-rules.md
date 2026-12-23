# Reglas Obligatorias de Diseño Anti-IA y Ergonomía Mobile-First (**Musete**)

> **Fuentes Integradas:**
> - Skill agéntico [`.agents/skills/anti-ai-design/SKILL.md`](../../.agents/skills/anti-ai-design/SKILL.md) y sus 19 referencias (`foundation-tokens.md`, `radius-choreography.md`, `motion-choreography.md`, `platform-rules.md`, `ux-guidelines.md`, `design-critique-rubric.md`), clonado desde `https://github.com/huyhoangnhh98/anti-ai-design/`.
> - Guía [Tundra Anti-AI UI Guide](../../.agents/skills/anti-ai-design/references/tundra-anti-ai-ui-guide.md) (`https://tundraailabs.com/ui-guide`).
> - Especificación de tokens y anatomía de **Musete**: [`docs/ui-audit/DESIGN_SYSTEM_MUSETE.md`](../ui-audit/DESIGN_SYSTEM_MUSETE.md).

Este documento establece las **barreras visuales y ergonómicas inquebrantables** para cualquier agente que cree o modifique archivos en `apps/client-ui`. Donde la guía general `anti-ai-design` ofrece opciones genéricas (por ejemplo *Glass Premium* o salida en carpetas sueltas `html/css/js`), **prevalece siempre esta norma adaptada a React 19 + TailwindCSS v4 + Tapete Artesanal Español**.

---

## 1. Principio Rector: Tomar Decisiones Materiales (Cero Defaults de Plantilla)

Las interfaces generadas por IA se delatan porque mantienen opciones por defecto sin intención material (`bg-emerald-950`, `amber-500`, `indigo-950`, `sky-500`, `rounded-2xl` idéntico en todas las capas, `Sparkles` de Lucide y lluvia de `rounded-full`). En **Musete**, cada superficie responde a un material físico real de partida en España: **paño de lana merina tupida**, **bastidor de nogal español**, **papel naipe verjurado (marfil cálido)**, **latón envejecido / albero** y **garbanzos/piedras de río**.

---

## 2. Patrones Prohibidos Mecánicamente ("AI Slop Tells" — Rechazo Inmediato)

### 2.1 Layout y Estructura
1. **Prohibidas las cuadrículas clónicas de tarjetas (*Feature-Tile Grids*):** Nunca maquetar filas o rejillas de 3–4 cajas iguales con *icono + subtítulo en negrita + 2 líneas*. Usa listas tipo registro de partida, tablas limpias, divisores finos de 1px o composición asimétrica funcional.
2. **Prohibida la cápsula flotante sobre el título (*Announcement Pill*):** Prohibido colocar píldoras tipo `✦ Local-First • 8 Reyes` o `Modo 100% Sin Internet` flotando encima de un `<h1>` o `<h2>`.
3. **Prohibida la lluvia de *Pill Badges* (`rounded-full`):** Queda prohibido salpicar cada cabecera, tarjeta y avatar con chips redondeados (`Fase Activa: SPEAK_MUS`, `Conectado`, `Invitación QR Detectada`, `Pares: Sí`, `Juego: No`). Reserva `rounded-full` exclusivamente para elementos intrínsecamente circulares (piedras físicas, puntos de estado de 6–8px o avatares circulares).
4. **Prohibidos los micro-encabezados en mayúsculas con puntito o regla (*Kicker Slop*):** No repetir `· CONFIGURACIÓN`, `· MESA`, ni abusar de `uppercase tracking-wider text-xs` encima de cada bloque del documento.
5. **Prohibida la numeración decorativa `01 / 02 / 03`:** Solo se numeran pasos cuando existe una secuencia operativa estricta (como encender el Punto de Acceso Wi-Fi antes de escanear el QR).
6. **Prohibida la inflación de radios iguales:** Nunca aplicar el mismo radio (`rounded-2xl`) al contenedor exterior, a la tarjeta hija y al botón interior. Respeta la cascada semántica estricta:
   $$\text{shell} \ge \text{surface} \ge \text{inset} \ge \text{control} \ge \text{tight}$$

### 2.2 Color, Materialidad e Iconografía
1. **Prohibidos los colores de plantilla Tailwind sin tokenizar:** Quedan prohibidas las clases crudas `indigo-*`, `violet-*`, `purple-*`, `sky-*`, `cyan-*`, `emerald-950`, `emerald-900/40` o `amber-500` fuera de los tokens congelados en `@theme` (`apps/client-ui/src/styles.css`).
2. **Prohibidos los lavados de degradado y texto con `bg-clip-text`:** Prohibidos los fondos `bg-gradient-to-br` multi-parada estilo SaaS y textos degradados. La profundidad del tapete se logra con viñeta radial sutil de paño mate y textura SVG de grano finísimo (`opacity <= 0.025`), cero coste de GPU.
3. **Prohibidos el *Glassmorphism* gratuito y los halos de neón:** Prohibido `backdrop-blur-*` en tarjetas o paneles (permitido solo de forma mínima o sustituido por velo opaco cálido en el fondo de un modal), y prohibidas las sombras brillantes coloreadas (`shadow-amber-500/30`, `animate-pulse` en iconos decorativos).
4. **Prohibidos los bordes laterales o superiores coloreados en tarjetas:** Nada de `border-l-4` o `border-t-4` de colores chillones para distinguir equipos.
5. **Cero Emojis en toda la aplicación:** Prohibido cualquier carácter Unicode emoji o pictograma (`🃏`, `🔥`, `✨`, `👑`, `🤖`, `🏆`, `❤️`, `🎉`, etc.) en código JSX, strings de UI, títulos, botones o `alt`. El test E2E fallará automáticamente si detecta un solo emoji en el DOM.
6. **Prohibidos los iconos SaaS genéricos (`Sparkles`, `Flame`, `Bot`, `ShieldAlert`, `Award` de Lucide):** Sustituir por iconografía SVG propia, sobria y coherente de trazo uniforme (`1.75px`) en `components/icons/` inspirada en objetos reales del Mus (piedra/amarraco, corona de Mano, baraja, señal local, atril).

### 2.3 Tipografía y Scaffolding
1. **Prohibidas las fuentes IA por defecto y peticiones externas:** Prohibido usar `Inter`, `Geist`, `Space Grotesk`, `Roboto` o dejar `system-ui` desnudo sin dirección tipográfica. **Prohibido cargar Google Fonts por CDN** (`fonts.googleapis.com`), ya que Musete opera sin Internet en Hotspot local: todas las fuentes `.woff2` viven en `apps/client-ui/public/fonts/`.
2. **Números tabulares obligatorios:** Todo marcador de piedras, amarracos, vacas, PIN de 4 dígitos, contador de mazo/descartes e IP:Puerto debe aplicar `font-variant-numeric: tabular-nums` (`tabular-nums`) para evitar saltos horizontales de layout.
3. **Cero rastros de plantillas:** Prohibido `/vite.svg`, pies de página *"Hecho con amor"* o textos placeholder genéricos.

### 2.4 UI Copy Castizo y Directo (Cero Jerga SaaS o Debug)
1. **Prohibido exponer identificadores internos en la UI:** Jamás mostrar enums crudos como `Fase Activa: SPEAK_MUS`, `ESTANDAR`, `PRUDENTE`, `FAROLERO` o `_musete._tcp.local.` al jugador.
2. **Vocabulario natural de partida de Mus en España:**
   - En vez de *"Crear Mesa Local LAN / Hotspot (con QR)"* → **"Abrir mesa local"** (con subtítulo claro de red local / QR).
   - En vez de *"Jugar Modo Solitario (con 3 Bots)"* → **"Echar un solitario"** (con 3 compañeros de mesa automáticos: *Templado*, *Amarrategui*, *Farolero*).
   - En vez de *"Conectar con PIN"* → **"Unirse con código"**.
   - En vez de *"Cortar Mus (No hay Mus)"* → **"Corto"** / **"No hay mus"**.
   - Voces limpias y directas: **"Mus"**, **"Paso"**, **"Envido"**, **"Órdago"**, **"Quiero"**, **"No quiero"**, **"Dejada"**, **"Fuera"** (**"¡Fuera!"**).
3. **Prohibidas las frases entrecortadas, eslóganes vacíos y preguntas retóricas.**

---

## 3. Reglas Inquebrantables de Ergonomía Mobile-First y Mesa Vertical

1. **Prohibido `h-screen` o `min-h-screen` en la mesa activa:** La mesa de juego (`GameTableScreen`) en móvil vertical (`Portrait`) se fija estrictamente a `height: 100dvh; max-height: 100dvh; overflow: hidden;` respetando `env(safe-area-inset-top)` y `env(safe-area-inset-bottom)`. **Cero scroll vertical ni horizontal** durante la partida (`scrollWidth <= innerWidth` y `scrollHeight <= innerHeight`).
2. **Arquitectura de Vistas Separadas por Orientación:** Siguiendo el principio de separación de plataformas de `anti-ai-design` adaptado a React modular (`<= 280` líneas), el hook `useResponsiveTable.ts` selecciona entre `PortraitTableLayout` (4 zonas verticales ergonómicas para pulgar) y `DesktopTableLayout` (cruz clásica horizontal / escritorio, incluyendo modo compacto para móviles apaisados `max-height: 500px`).
3. **Zona del Pulgar Sagrada (60% inferior en Portrait):**
   - Las **4 cartas del jugador** son las protagonistas visuales absolutas del tercio inferior, renderizadas con alta legibilidad de índice y pinta (`207:318`), justo encima de la barra de acción (`ActionBar`).
   - **Ningún selector de envite (`BetStepper`), bocadillo ni cajón de señas puede tapar las 4 cartas propias.**
   - Todos los controles interactivos en móvil cumplen un área táctil mínima de **$44 \times 44\text{ px}$** con separación $\ge 8\text{ px}$.
   - Tipografía de entradas (`<input>`, `<select>`) en móvil $\ge 16\text{ px}$ para impedir el auto-zoom forzado de iOS Safari.
4. **Coreografía de Movimiento Responsable:**
   - Prohibido `transition-all` (`transition: all`); declara propiedades explícitas (`transition-colors`, `transition-transform`).
   - Respetar siempre `@media (prefers-reduced-motion: reduce)`.
   - No aplicar elevación `:hover` a contenedores informativos estáticos ni depender de `:hover` en pantallas táctiles.
5. **Rúbrica de Autocrítica antes de Entregar (`design-critique-rubric.md`):**
   - Antes de cerrar cualquier tarea `UI-*`, evalúa del 1 al 10: *(1) Coherencia artesanal, (2) Jerarquía visual en un vistazo, (3) Disciplina de espaciado y radios anidados, (4) Credibilidad operativa real a `360px` y `1280px`, (5) Personalidad castiza sin artificios*. Si cualquier dimensión baja de **7/10**, corrige antes de entregar.
