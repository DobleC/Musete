export function buildAppIconHtml() {
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <style>
      @font-face {
        font-family: "Fraunces";
        src: url("/fonts/fraunces-latin-wght-normal.woff2") format("woff2");
        font-weight: 600 800;
      }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body { width: 512px; height: 512px; overflow: hidden; background: #16110E; font-family: "Fraunces", Georgia, serif; }
      .canvas {
        position: relative; width: 512px; height: 512px;
        background: radial-gradient(circle at 50% 44%, #264736 0%, #1D3729 62%, #15281E 100%);
        border: 18px solid #211914;
        box-shadow: inset 0 0 0 2px #46362B, inset 0 20px 44px rgba(10, 7, 5, 0.55);
      }
      .stitch-ring { position: absolute; inset: 14px; border: 2px solid rgba(227, 176, 84, 0.34); pointer-events: none; }
      .corner-ornament { position: absolute; width: 18px; height: 18px; border: 2px solid #D49A3A; opacity: 0.65; }
      .c-tl { top: 22px; left: 22px; border-right: 0; border-bottom: 0; }
      .c-tr { top: 22px; right: 22px; border-left: 0; border-bottom: 0; }
      .c-bl { bottom: 22px; left: 22px; border-right: 0; border-top: 0; }
      .c-br { bottom: 22px; right: 22px; border-left: 0; border-top: 0; }
      .card-wrap {
        position: absolute; left: 50%; top: 48%; width: 246px; height: 378px;
        transform: translate(-54%, -50%) rotate(-7deg);
        border-radius: 14px; background: #F6F0E2; padding: 6px;
        box-shadow: 0 22px 36px rgba(10, 7, 5, 0.68), 0 4px 10px rgba(10, 7, 5, 0.45);
      }
      .card-wrap img { width: 100%; height: 100%; display: block; border-radius: 10px; }
      .coin {
        position: absolute; border-radius: 9999px; display: flex; align-items: center; justify-content: center;
        box-shadow: 0 10px 18px rgba(10, 7, 5, 0.62), inset 0 2px 2px rgba(255, 250, 240, 0.38);
      }
      .coin-silver {
        width: 96px; height: 96px; right: 48px; bottom: 66px;
        background: radial-gradient(circle at 35% 30%, #DCE1E5 0%, #BFC6CC 58%, #6E767E 100%);
        border: 3px solid #6E767E;
      }
      .coin-copper {
        width: 74px; height: 74px; right: 118px; bottom: 42px;
        background: radial-gradient(circle at 35% 30%, #E4A988 0%, #C97D55 60%, #7D4427 100%);
        border: 3px solid #7D4427;
      }
      .coin-inner {
        width: 76%; height: 76%; border-radius: 9999px; border: 1.5px dashed rgba(27, 21, 16, 0.42);
        display: flex; align-items: center; justify-content: center; font-weight: 800; color: #1B1510;
      }
      .coin-silver .coin-inner { font-size: 34px; }
      .coin-copper .coin-inner { font-size: 26px; }
    </style>
  </head>
  <body>
    <div class="canvas">
      <div class="stitch-ring"></div>
      <div class="corner-ornament c-tl"></div><div class="corner-ornament c-tr"></div>
      <div class="corner-ornament c-bl"></div><div class="corner-ornament c-br"></div>
      <div class="card-wrap"><img src="/cards/oros_1.svg" alt="As de Oros" /></div>
      <div class="coin coin-silver"><div class="coin-inner">5</div></div>
      <div class="coin coin-copper"><div class="coin-inner">1</div></div>
    </div>
  </body>
</html>`;
}

export function buildFeatureGraphicHtml() {
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <style>
      @font-face { font-family: "Fraunces"; src: url("/fonts/fraunces-latin-wght-normal.woff2") format("woff2"); font-weight: 600 800; }
      @font-face { font-family: "Source Sans 3"; src: url("/fonts/source-sans-3-latin-wght-normal.woff2") format("woff2"); font-weight: 400 700; }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body { width: 1024px; height: 500px; overflow: hidden; background: #16110E; color: #F6F0E2; font-family: "Source Sans 3", sans-serif; }
      .banner {
        position: relative; width: 1024px; height: 500px;
        background: radial-gradient(ellipse at 65% 48%, #264736 0%, #1D3729 58%, #15281E 100%);
        border: 14px solid #211914; box-shadow: inset 0 0 0 2px #46362B;
        display: flex; align-items: center; justify-content: space-between; padding: 40px 54px;
      }
      .stitch { position: absolute; inset: 12px; border: 1.5px solid rgba(227, 176, 84, 0.28); pointer-events: none; }
      .copy-col { position: relative; z-index: 2; max-width: 500px; }
      .eyebrow { font-size: 15px; font-weight: 700; color: #ECC478; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 10px; }
      h1 { font-family: "Fraunces", Georgia, serif; font-size: 68px; font-weight: 800; line-height: 1.02; letter-spacing: -0.02em; color: #F6F0E2; margin-bottom: 14px; }
      .subtitle { font-size: 22px; font-weight: 600; line-height: 1.35; color: #E8DEC8; margin-bottom: 26px; }
      .tags { display: flex; flex-wrap: wrap; gap: 10px; }
      .tag { background: #211914; border: 1px solid #46362B; color: #ECC478; font-size: 15px; font-weight: 700; padding: 8px 14px; border-radius: 8px; }
      .tag-primary { background: #D49A3A; border-color: #E3B054; color: #1B1510; }
      .fan-col { position: relative; width: 410px; height: 390px; }
      .fan-card {
        position: absolute; width: 162px; height: 249px; background: #F6F0E2; border-radius: 10px; padding: 4px;
        box-shadow: 0 16px 28px rgba(10, 7, 5, 0.62), 0 3px 8px rgba(10, 7, 5, 0.42); transform-origin: bottom center;
      }
      .fan-card img { width: 100%; height: 100%; display: block; border-radius: 7px; }
      .c1 { left: 22px; top: 72px; transform: rotate(-18deg); }
      .c2 { left: 88px; top: 50px; transform: rotate(-6deg); }
      .c3 { left: 156px; top: 52px; transform: rotate(7deg); }
      .c4 { left: 220px; top: 78px; transform: rotate(19deg); }
      .coins-cluster { position: absolute; bottom: 16px; left: 118px; display: flex; align-items: center; gap: 12px; }
      .coin {
        border-radius: 9999px; display: flex; align-items: center; justify-content: center;
        font-family: "Fraunces", serif; font-weight: 800; color: #1B1510;
        box-shadow: 0 8px 16px rgba(10, 7, 5, 0.6), inset 0 1.5px 2px rgba(255, 250, 240, 0.4);
      }
      .silver { width: 58px; height: 58px; font-size: 22px; background: radial-gradient(circle at 35% 30%, #DCE1E5 0%, #BFC6CC 58%, #6E767E 100%); border: 2.5px solid #6E767E; }
      .copper { width: 46px; height: 46px; font-size: 18px; background: radial-gradient(circle at 35% 30%, #E4A988 0%, #C97D55 60%, #7D4427 100%); border: 2.5px solid #7D4427; }
    </style>
  </head>
  <body>
    <div class="banner">
      <div class="stitch"></div>
      <div class="copy-col">
        <div class="eyebrow">Tapete Artesanal Español · 8 y 4 Reyes</div>
        <h1>Musete</h1>
        <p class="subtitle">
          El Mus tradicional en tu mesa: solitario frente a 5 niveles de CPU o en red local y Punto Wi-Fi con código QR sin Internet.
        </p>
        <div class="tags">
          <span class="tag tag-primary">100 % Sin Internet</span>
          <span class="tag">Mesa LAN / QR</span>
          <span class="tag">La Rebonita y El Perete</span>
        </div>
      </div>
      <div class="fan-col">
        <div class="fan-card c1"><img src="/cards/bastos_7.svg" alt="7 de Bastos" /></div>
        <div class="fan-card c2"><img src="/cards/espadas_7.svg" alt="7 de Espadas" /></div>
        <div class="fan-card c3"><img src="/cards/copas_7.svg" alt="7 de Copas" /></div>
        <div class="fan-card c4"><img src="/cards/oros_10.svg" alt="Sota de Oros" /></div>
        <div class="coins-cluster">
          <div class="coin silver">5</div><div class="coin silver">5</div>
          <div class="coin copper">1</div><div class="coin copper">1</div>
        </div>
      </div>
    </div>
  </body>
</html>`;
}

export function buildPlayStoreListingMarkdown() {
  return [
    "# Ficha Oficial de Google Play Store — Musete (`com.musete.app`)",
    "",
    "## 1. Textos de la Ficha (Español — `es-ES`)",
    "- **Nombre de la aplicación (máx. 30 caracteres):** `Musete: Juego de Mus Local` (26 caracteres)",
    "- **Descripción breve (máx. 80 caracteres):** `Mus tradicional a 4 y 8 reyes. Solitario con 5 CPUs o en red local por QR.` (74 caracteres)",
    "",
    "### Descripción completa (máx. 4000 caracteres)",
    "Musete lleva la experiencia auténtica de una partida de Mus de bar y sobremesa a tu teléfono o tablet, cuidando cada detalle material: paño de lana, bastidor de nogal, baraja española de 40 naipes y tanteo físico con monedillas de plata (amarracos de 5) y cobre (piedras de 1).",
    "",
    "MODO SOLITARIO CON 5 NIVELES DE CPU",
    "• Profesional (Extrema): cálculo combinatorio exacto, lectura de mesa y finales «Para salirse».",
    "• Avanzada (Óptima): equilibrio sólido en corte, descarte y envites.",
    "• Formal (Estándar): juego clásico de manual.",
    "• Piedrera (Prudente): amarra cada piedra y mide los riesgos.",
    "• Bravucona (Farolero): presión constante, envites fuertes y órdagos.",
    "",
    "MESA MULTIJUGADOR LOCAL (WIFI LAN / PUNTO DE ACCESO CON QR)",
    "• Un jugador abre la mesa desde la app y muestra el código QR en pantalla.",
    "• El resto de jugadores pueden unirse desde la app o escaneando el QR desde el navegador de su móvil, sin conexión a Internet.",
    "• Soporta señas presenciales o señas táctiles en pantalla con opción de cazar la seña rival.",
    "",
    "REGLAMENTO FIEL Y VARIANTES CASTIZAS",
    "• Modalidad de 8 Reyes (3 como Rey y 2 como Pito) o 4 Reyes clásicos, a 40 o 30 piedras y vacas al mejor de 3 o 5 juegos.",
    "• Variantes tradicionales: Mus corrido y sin señas, La Rebonita (7-7-7-Sota) y El Perete (4-5-6-7).",
    "",
    "PRIVACIDAD TOTAL Y CERO ANUNCIOS",
    "Musete no muestra publicidad, no requiere cuentas, no recopila datos personales y no contiene compras ni apuestas con dinero real.",
    "",
    "## 2. URL de Política de Privacidad (GitHub Pages)",
    "- **URL pública:** `https://doblec.github.io/Musete/`",
  ].join("\n");
}
