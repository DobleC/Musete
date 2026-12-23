import { evaluateTableGeometryFailures } from "./visual-audit-geometry.mjs";

export const REQUIRED_VIEWPORTS = [
  { slug: "360x780", width: 360, height: 780, isMobile: true },
  { slug: "390x844", width: 390, height: 844, isMobile: true },
  { slug: "412x915", width: 412, height: 915, isMobile: true },
  { slug: "844x390", width: 844, height: 390, isMobile: true },
  { slug: "1280x800", width: 1280, height: 800, isMobile: false },
];

const EMOJI_REGEX = /\p{Extended_Pictographic}/u;
const RAW_ENUM_REGEX =
  /\b(?:SPEAK_MUS|LANCE_GRANDE|LANCE_CHICA|LANCE_PARES|LANCE_JUEGO|LANCE_PUNTO|GRANDE|CHICA|PARES|JUEGO|PUNTO|HAND_SHOWDOWN|ORDAGO_SHOWDOWN|ESTANDAR|PRUDENTE|FAROLERO|OPTIMA|_musete\._tcp\.local\.)\b/;
const BANNED_UI_TERMS_REGEX =
  /\b(?:Bots?|Autómatas?|Ases|Adentro)\b|Mus corrido inicial|8 Reyes y 8 Pitos|\bAs de (?:Oros|Copas|Espadas|Bastos)\b|La casa\s*·/i;
const BANNED_COIN_MULTIPLIER_REGEX =
  /\b(?:[15]\s*[x×]\s*\d+|\d+\s*[x×]\s*[15])\b/i;
const BANNED_DOM_CLASS_REGEX =
  /\b(?:bg|text|border|ring|from|to|via)-(?:indigo|violet|purple|sky|cyan)-\d{2,3}\b|\b(?:bg|text|border)-emerald-950\b|\btransition-all\b/;

/**
 * Ejecuta las verificaciones geométricas, táctiles, de baraja física, monedillas y Anti-Slop.
 */
export async function auditPageScreen(
  page,
  {
    screenName,
    viewport,
    requireNoVerticalScroll = false,
    checkTableCollisions = false,
    requirePhysicalCoins = false,
  }
) {
  const snapshot = await page.evaluate(
    ({ mobileCheck, tableCheck }) => {
      const win = globalThis.window;
      const doc = globalThis.document;
      const docEl = doc.documentElement;

      const toPlainRect = (r) => ({
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
      });

      const getRect = (sel) => {
        const el = doc.querySelector(sel);
        return el ? toPlainRect(el.getBoundingClientRect()) : null;
      };

      const unionRects = (rects) => {
        if (rects.length === 0) return null;
        const left = Math.min(...rects.map((r) => r.left));
        const top = Math.min(...rects.map((r) => r.top));
        const right = Math.max(...rects.map((r) => r.right));
        const bottom = Math.max(...rects.map((r) => r.bottom));
        return { left, top, right, bottom, width: right - left, height: bottom - top };
      };

      const handCards = tableCheck
        ? Array.from(doc.querySelectorAll('[data-testid^="my-hand-card-"]')).map((el) => {
            const img = el.querySelector("img");
            return {
              id: el.getAttribute("data-testid") ?? "card",
              concealed: el.getAttribute("aria-hidden") === "true",
              rect: toPlainRect(el.getBoundingClientRect()),
              imgLoaded: Boolean(img && img.complete && img.naturalWidth > 0),
            };
          })
        : [];

      const rivalElements = tableCheck
        ? Array.from(
            doc.querySelectorAll('[data-testid^="rival-hand-"], [data-testid^="rival-card-"]')
          )
            .filter((el) => el.getAttribute("aria-hidden") !== "true")
            .map((el) => ({
              id: el.getAttribute("data-testid") ?? "rival",
              rect: toPlainRect(el.getBoundingClientRect()),
            }))
            .filter((item) => item.rect.width > 0 && item.rect.height > 0)
        : [];

      const seatBoxes = tableCheck
        ? Array.from(doc.querySelectorAll('[data-testid^="table-seat-"]')).map((el) => {
            const id = el.getAttribute("data-testid") ?? "table-seat-0";
            return {
              id,
              seat: Number(id.replace("table-seat-", "")),
              rect: toPlainRect(el.getBoundingClientRect()),
            };
          })
        : [];

      const coinClusters = tableCheck
        ? Array.from(doc.querySelectorAll('[data-testid^="seat-amarracos-"]')).map((el) => {
            const id = el.getAttribute("data-testid") ?? "seat-amarracos-0";
            const seat = Number(id.replace("seat-amarracos-", ""));
            const coinRects = Array.from(el.querySelectorAll("svg[data-coin]")).map((svg) =>
              toPlainRect(svg.getBoundingClientRect())
            );
            const rows = Array.from(el.querySelectorAll("[data-coin-row]")).map((rowEl) => ({
              rowIdx: Number(rowEl.getAttribute("data-coin-row") ?? "0"),
              coinCount: rowEl.querySelectorAll("svg[data-coin]").length,
              rect: toPlainRect(rowEl.getBoundingClientRect()),
            }));
            const visibleNodes = Array.from(el.querySelectorAll("svg, span"))
              .map((n) => toPlainRect(n.getBoundingClientRect()))
              .filter((r) => r.width > 0 && r.height > 0);
            const railHost = el.closest('[data-testid="seat-slot-left"], [data-testid="seat-slot-right"]');

            return {
              id,
              seat,
              placement: el.getAttribute("data-coin-placement") ?? "",
              insideSeatBox: Boolean(el.closest('[data-testid^="table-seat-"]')),
              rect: toPlainRect(el.getBoundingClientRect()),
              visibleContentRect: unionRects(visibleNodes),
              railBounds: railHost ? toPlainRect(railHost.getBoundingClientRect()) : null,
              coinRects,
              rows,
            };
          })
        : [];

      const spanishCardIssues = [];
      const cardNodes = doc.querySelectorAll(
        '[data-testid^="my-hand-card-"], [data-testid^="rival-card-"], [data-testid^="spanish-card-"], [data-testid^="rules-card-"]'
      );
      for (const cardEl of cardNodes) {
        if (cardEl.getAttribute("aria-hidden") === "true") continue;
        const cls = typeof cardEl.className === "string" ? cardEl.className : "";
        const img = cardEl.querySelector("img");
        const loaded = Boolean(img && img.complete && img.naturalWidth > 0);
        const id = cardEl.getAttribute("data-testid") ?? "spanish-card";
        if (!cls.includes("bg-wood-800") || cls.includes("bg-ivory-100")) {
          spanishCardIssues.push(`Base clara anti-BUG-010 ausente en ${id}`);
        }
        if (!loaded) {
          spanishCardIssues.push(`SVG sin rasterizar en ${id}`);
        }
      }

      const deckEl = tableCheck ? doc.querySelector('[data-testid="table-physical-deck"]') : null;
      const physicalDeck = deckEl
        ? {
            stage: deckEl.getAttribute("data-deck-stage") ?? "",
            leftOfSeat: deckEl.getAttribute("data-deck-left-of-seat") ?? "",
            rect: toPlainRect(deckEl.getBoundingClientRect()),
            imgsLoaded: Array.from(deckEl.querySelectorAll("img")).every(
              (img) => img.complete && img.naturalWidth > 0
            ),
          }
        : null;

      const undersizedTargets = [];
      if (mobileCheck) {
        for (const btn of doc.querySelectorAll("button")) {
          if (btn.disabled) continue;
          if (btn.getAttribute("data-testid")?.startsWith("my-hand-card-")) continue;
          const style = win.getComputedStyle(btn);
          if (style.display === "none" || style.visibility === "hidden") continue;
          const r = btn.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          if (r.width < 43.5 || r.height < 43.5) {
            undersizedTargets.push({
              label: (btn.textContent || btn.getAttribute("aria-label") || "button")
                .trim()
                .slice(0, 36),
              width: Math.round(r.width * 10) / 10,
              height: Math.round(r.height * 10) / 10,
            });
          }
        }
      }

      const classListJoined = Array.from(doc.querySelectorAll("*"))
        .map((el) => (typeof el.className === "string" ? el.className : ""))
        .filter(Boolean)
        .join(" ");

      const ariaAndAltJoined = Array.from(doc.querySelectorAll("[aria-label], [alt], [title]"))
        .map((el) =>
          [el.getAttribute("aria-label"), el.getAttribute("alt"), el.getAttribute("title")]
            .filter(Boolean)
            .join(" ")
        )
        .join(" ");

      return {
        scrollWidth: docEl.scrollWidth,
        scrollHeight: docEl.scrollHeight,
        innerWidth: win.innerWidth,
        innerHeight: win.innerHeight,
        layoutMode: doc.querySelector('[data-testid="game-table-screen"]')?.getAttribute("data-layout-mode") ?? "",
        bodyText: doc.body?.innerText ?? "",
        ariaAndAltJoined,
        classListJoined,
        undersizedTargets,
        handCards,
        rivalElements,
        seatBoxes,
        coinClusters,
        spanishCardIssues,
        physicalDeck,
        silverCoinCount: doc.querySelectorAll('svg[data-coin="silver"]').length,
        copperCoinCount: doc.querySelectorAll('svg[data-coin="copper"]').length,
        actionBar: tableCheck ? getRect('[data-testid="betting-action-bar"]') : null,
        centerMat: tableCheck ? getRect('[data-testid="table-center-mat"]') : null,
        lanceStrip: tableCheck ? getRect('[data-testid="lance-progress-strip"]') : null,
        handCounter: tableCheck ? getRect('[data-testid="hand-turn-counter"]') : null,
        signalsTrigger: tableCheck ? getRect('[aria-label="Pasar seña al compañero"]') : null,
        optionsMenuTrigger: tableCheck ? getRect('[data-testid="table-options-menu-button"]') : null,
        leftPod: tableCheck ? getRect('[data-testid="seat-slot-left"]') : null,
        rightPod: tableCheck ? getRect('[data-testid="seat-slot-right"]') : null,
        partnerDeclarations: tableCheck ? getRect('[data-testid="seat-slot-top"] [data-testid^="seat-declarations-"]') : null,
        partnerRoleLine: tableCheck
          ? (() => {
              const topEl = doc.querySelector('[data-testid="seat-slot-top"]');
              if (!topEl) return null;
              const spans = Array.from(topEl.querySelectorAll("span")).filter(
                (s) => s.textContent?.trim() === "Compañero"
              );
              return spans[0] ? toPlainRect(spans[0].getBoundingClientRect()) : null;
            })()
          : null,
        viewerDeclarations: tableCheck ? getRect('[data-testid="seat-slot-bottom"] [data-testid^="seat-declarations-"]') : null,
        viewerNameLine: tableCheck ? getRect('[data-testid="seat-slot-bottom"] [data-testid^="table-seat-"] > div:first-of-type') : null,
      };
    },
    { mobileCheck: viewport.isMobile, tableCheck: checkTableCollisions }
  );

  const failures = [];

  if (snapshot.scrollWidth > snapshot.innerWidth) {
    failures.push(
      `Desborde horizontal: scrollWidth (${snapshot.scrollWidth}) > innerWidth (${snapshot.innerWidth})`
    );
  }
  if (requireNoVerticalScroll && snapshot.scrollHeight > snapshot.innerHeight) {
    failures.push(
      `Desborde vertical en mesa 100dvh: scrollHeight (${snapshot.scrollHeight}) > innerHeight (${snapshot.innerHeight})`
    );
  }
  if (snapshot.spanishCardIssues.length > 0) {
    failures.push(...snapshot.spanishCardIssues);
  }
  if (checkTableCollisions) {
    failures.push(...evaluateTableGeometryFailures(snapshot));
  }
  if (requirePhysicalCoins && (snapshot.silverCoinCount === 0 || snapshot.copperCoinCount === 0)) {
    failures.push(
      `Se esperaban monedillas SVG repetidas de plata y cobre (silver=${snapshot.silverCoinCount}, copper=${snapshot.copperCoinCount})`
    );
  }
  if (snapshot.undersizedTargets.length > 0) {
    failures.push(`Botones móviles < 44x44px: ${JSON.stringify(snapshot.undersizedTargets)}`);
  }

  const combinedText = `${snapshot.bodyText}\n${snapshot.ariaAndAltJoined}`;
  if (EMOJI_REGEX.test(combinedText)) failures.push("Emoji Unicode detectado en el DOM renderizado");
  const enumHit = combinedText.match(RAW_ENUM_REGEX);
  if (enumHit) failures.push(`Enum técnico crudo expuesto al usuario: "${enumHit[0]}"`);
  const termHit = combinedText.match(BANNED_UI_TERMS_REGEX);
  if (termHit) failures.push(`Término prohibido expuesto en UI: "${termHit[0]}"`);
  const multHit = combinedText.match(BANNED_COIN_MULTIPLIER_REGEX);
  if (multHit) failures.push(`Multiplicador de monedas prohibido en UI: "${multHit[0]}"`);
  const classHit = snapshot.classListJoined.match(BANNED_DOM_CLASS_REGEX);
  if (classHit) failures.push(`Clase Tailwind prohibida en DOM: "${classHit[0]}"`);

  if (failures.length > 0) {
    throw new Error(
      `FALLO AUDITORÍA VISUAL [${screenName} @ ${viewport.slug}]:\n  - ${failures.join("\n  - ")}`
    );
  }
}
