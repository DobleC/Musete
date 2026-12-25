/**
 * Barreras geométricas estrictas de tapete 100dvh para Playwright (BUG-013 y BUG-014).
 * Ningún elemento físico (mazo, naipes, abanicos, monedillas, asientos) puede colisionar >= 1px.
 */

export function rectsOverlapStrict(a, b) {
  return (
    Math.min(a.right, b.right) - Math.max(a.left, b.left) >= 1 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) >= 1
  );
}

export function rectsOverlap(a, b, tolerancePx = 2) {
  return !(
    a.right <= b.left + tolerancePx ||
    a.left >= b.right - tolerancePx ||
    a.bottom <= b.top + tolerancePx ||
    a.top >= b.bottom - tolerancePx
  );
}

function formatRect(r) {
  return `(${Math.round(r.left * 10) / 10},${Math.round(r.top * 10) / 10}..${Math.round(r.right * 10) / 10},${Math.round(r.bottom * 10) / 10})`;
}

function getExpectedCoinRowDistribution(count) {
  if (count <= 0) return [];
  if (count === 1) return [1];
  if (count === 2) return [2];
  if (count === 3) return [1, 2];
  if (count === 4) return [2, 2];
  if (count === 5) return [2, 3];
  if (count === 6) return [3, 3];
  if (count === 7) return [3, 4];
  return [4, Math.min(4, count - 4)];
}

/**
 * Evalúa sobre el snapshot DOM de la mesa todas las invariantes de BUG-013 y BUG-014.
 */
export function evaluateTableGeometryFailures(snapshot) {
  const failures = [];

  if (snapshot.handCards.length !== 4) {
    failures.push(`Se esperaban 4 cartas propias y hay ${snapshot.handCards.length}`);
  }

  for (const card of snapshot.handCards) {
    if (!card.concealed && !card.imgLoaded) {
      failures.push(`SVG sin dimensiones válidas en ${card.id}`);
    }
    if (card.rect.left < 0 || card.rect.right > snapshot.innerWidth) {
      failures.push(`Carta ${card.id} recortada horizontalmente ${formatRect(card.rect)}`);
    }
    if (snapshot.actionBar && rectsOverlap(card.rect, snapshot.actionBar)) {
      failures.push(`Colisión entre ${card.id} y betting-action-bar`);
    }
    if (snapshot.centerMat && rectsOverlap(card.rect, snapshot.centerMat)) {
      failures.push(`Colisión entre ${card.id} y table-center-mat`);
    }
  }

  if (snapshot.actionBar && snapshot.actionBar.height > 76) {
    failures.push(
      `[UI-5] betting-action-bar demasiado alta (${Math.round(snapshot.actionBar.height)}px > 76px; debe ser >= 33% menor que 116px)`
    );
  }
  if (!snapshot.handCounter || !snapshot.lanceStrip) {
    failures.push("Falta hand-turn-counter o lance-progress-strip en la mesa activa");
  } else {
    const hc = snapshot.handCounter;
    const ls = snapshot.lanceStrip;
    if (rectsOverlapStrict(hc, ls)) {
      failures.push(`Colisión >= 1px entre hand-turn-counter y lance-progress-strip ${formatRect(hc)} vs ${formatRect(ls)}`);
    }
    if (snapshot.layoutMode === "portrait-mobile") {
      const viewerBox = snapshot.seatBoxes.find((s) => s.rect.top > snapshot.innerHeight * 0.5);
      if (viewerBox && (hc.left < viewerBox.rect.right - 1.5 || ls.right > viewerBox.rect.left + 1.5)) {
        failures.push(`En portrait-mobile hand-turn-counter debe ir a la derecha del jugador y lance-progress-strip a su izquierda`);
      }
    } else if (snapshot.layoutMode === "desktop-table" || snapshot.layoutMode === "landscape-compact") {
      if (hc.left < ls.right - 1.5) {
        failures.push(`En ${snapshot.layoutMode} hand-turn-counter debe ir a la derecha de lance-progress-strip ${formatRect(hc)} vs ${formatRect(ls)}`);
      }
      const viewerBox = snapshot.seatBoxes.find((s) => s.rect.top > snapshot.innerHeight * 0.5);
      if (viewerBox && viewerBox.rect.right > ls.left + 1.5) {
        failures.push(`En ${snapshot.layoutMode} el nombre del jugador debe ir a la izquierda de lance-progress-strip ${formatRect(viewerBox.rect)} vs ${formatRect(ls)}`);
      }
      if (viewerBox && snapshot.actionBar && viewerBox.rect.bottom > snapshot.actionBar.top + 1.5) {
        failures.push(`En ${snapshot.layoutMode} el nombre del jugador debe ir encima de betting-action-bar ${formatRect(viewerBox.rect)} vs ${formatRect(snapshot.actionBar)}`);
      }
    }
  }
  if (snapshot.partnerDeclarations && snapshot.partnerRoleLine) {
    if (snapshot.partnerDeclarations.top < snapshot.partnerRoleLine.bottom - 1.5) {
      failures.push(`Las declaraciones de Pares/Juego del compañero deben ir debajo de 'Compañero'`);
    }
  }
  if (snapshot.viewerDeclarations && snapshot.viewerNameLine) {
    if (snapshot.viewerDeclarations.top < snapshot.viewerNameLine.bottom - 1.5) {
      failures.push(`Las declaraciones de Pares/Juego del jugador deben ir debajo de su nombre`);
    }
  }
  if (snapshot.centerMat && snapshot.leftPod && rectsOverlap(snapshot.centerMat, snapshot.leftPod)) {
    failures.push("Colisión entre table-center-mat y seat-slot-left");
  }
  if (snapshot.centerMat && snapshot.rightPod && rectsOverlap(snapshot.centerMat, snapshot.rightPod)) {
    failures.push("Colisión entre table-center-mat y seat-slot-right");
  }
  for (const [label, trig] of [
    ["botón Señas", snapshot.signalsTrigger],
    ["menú flotante ⋮", snapshot.optionsMenuTrigger],
  ]) {
    if (!trig) continue;
    if (snapshot.centerMat && rectsOverlapStrict(snapshot.centerMat, trig)) {
      failures.push(`Colisión >= 1px entre ${label} y table-center-mat ${formatRect(trig)} vs ${formatRect(snapshot.centerMat)}`);
    }
    for (const seatBox of snapshot.seatBoxes) {
      if (rectsOverlapStrict(trig, seatBox.rect)) {
        failures.push(`Colisión >= 1px entre ${label} y ${seatBox.id} ${formatRect(trig)} vs ${formatRect(seatBox.rect)}`);
      }
    }
    for (const cluster of snapshot.coinClusters) {
      if (cluster.visibleContentRect && rectsOverlapStrict(trig, cluster.visibleContentRect)) {
        failures.push(`Colisión >= 1px entre ${label} y monedas de ${cluster.id} ${formatRect(trig)} vs ${formatRect(cluster.visibleContentRect)}`);
      }
    }
  }

  // --- BUG-013: TableCoinCluster fuera de cajas de jugador y cero solape entre monedas ---
  if (snapshot.coinClusters.length !== 4) {
    failures.push(
      `Se esperaban 4 clústeres [data-testid^="seat-amarracos-"] y hay ${snapshot.coinClusters.length}`
    );
  }

  const minHandCardTop =
    snapshot.handCards.length > 0
      ? Math.min(...snapshot.handCards.map((c) => c.rect.top))
      : null;

  for (const cluster of snapshot.coinClusters) {
    if (cluster.insideSeatBox) {
      failures.push(
        `[BUG-013] ${cluster.id} está anidado dentro de [data-testid^="table-seat-"]`
      );
    }

    if (cluster.placement === "below-seat") {
      const seatBox = snapshot.seatBoxes.find((s) => s.seat === cluster.seat);
      if (!seatBox) {
        failures.push(`[BUG-013] No se encontró table-seat-${cluster.seat} para ${cluster.id}`);
      } else if (cluster.rect.top < seatBox.rect.bottom - 1.5) {
        failures.push(
          `[BUG-013] ${cluster.id} no está debajo de table-seat-${cluster.seat}: cluster.top=${Math.round(cluster.rect.top * 10) / 10} < seat.bottom=${Math.round(seatBox.rect.bottom * 10) / 10}`
        );
      }
      if (
        cluster.railBounds &&
        cluster.visibleContentRect &&
        (cluster.visibleContentRect.left < cluster.railBounds.left - 1.5 ||
          cluster.visibleContentRect.right > cluster.railBounds.right + 1.5)
      ) {
        failures.push(
          `[BUG-013] ${cluster.id} desborda horizontalmente su flanco lateral ${formatRect(cluster.visibleContentRect)} vs ${formatRect(cluster.railBounds)}`
        );
      }
    } else if (cluster.placement === "in-front-of-hand") {
      if (minHandCardTop !== null && cluster.rect.bottom > minHandCardTop + 2) {
        failures.push(
          `[BUG-013] ${cluster.id} no está delante (por encima) de PlayerHandFan: cluster.bottom=${Math.round(cluster.rect.bottom * 10) / 10} > minCardTop=${Math.round(minHandCardTop * 10) / 10}`
        );
      }
    } else {
      failures.push(
        `[BUG-013] data-coin-placement inválido en ${cluster.id}: "${cluster.placement}"`
      );
    }

    const coinCount = cluster.coinRects.length;
    for (let i = 0; i < coinCount; i += 1) {
      for (let j = i + 1; j < coinCount; j += 1) {
        if (rectsOverlapStrict(cluster.coinRects[i], cluster.coinRects[j])) {
          failures.push(
            `[BUG-013] Solape >= 1px entre monedas ${i} y ${j} dentro de ${cluster.id}`
          );
        }
      }
    }

    if (coinCount >= 1) {
      const expectedRows = getExpectedCoinRowDistribution(coinCount);
      const actualRows = cluster.rows.map((r) => r.coinCount);
      if (
        actualRows.length !== expectedRows.length ||
        actualRows.some((v, idx) => v !== expectedRows[idx])
      ) {
        failures.push(
          `[BUG-013] Formación de filas inesperada en ${cluster.id} para N=${coinCount}: [${actualRows.join(",")}] !== [${expectedRows.join(",")}]`
        );
      }
    }

    if (coinCount >= 3 && coinCount <= 8) {
      if (cluster.rows.length !== 2) {
        failures.push(
          `[BUG-013] ${cluster.id} con ${coinCount} monedas debe tener 2 filas [data-coin-row], tiene ${cluster.rows.length}`
        );
      } else if (cluster.rows[0].rect.bottom > cluster.rows[1].rect.top + 0.5) {
        failures.push(
          `[BUG-013] Fila 0 no está estrictamente por encima de fila 1 en ${cluster.id}`
        );
      }
    }
  }

  // --- BUG-014: Cero colisión >= 1px de table-physical-deck ---
  if (!snapshot.physicalDeck) {
    failures.push('No se encontró la baraja física [data-testid="table-physical-deck"]');
    return failures;
  }

  const d = snapshot.physicalDeck.rect;
  const deckCtx = `[deck stage=${snapshot.physicalDeck.stage} leftOf=${snapshot.physicalDeck.leftOfSeat} ${formatRect(d)}]`;

  if (d.left < 0 || d.right > snapshot.innerWidth || d.top < 0 || d.bottom > snapshot.innerHeight) {
    failures.push(`[BUG-014] table-physical-deck fuera del viewport ${deckCtx}`);
  }
  if (!snapshot.physicalDeck.imgsLoaded) {
    failures.push("reverso.svg sin cargar en table-physical-deck");
  }
  if (snapshot.actionBar && rectsOverlapStrict(d, snapshot.actionBar)) {
    failures.push(
      `[BUG-014] Colisión >= 1px entre table-physical-deck y betting-action-bar ${deckCtx} vs ${formatRect(snapshot.actionBar)}`
    );
  }
  if (snapshot.centerMat && rectsOverlapStrict(d, snapshot.centerMat)) {
    failures.push(
      `[BUG-014] Colisión >= 1px entre table-physical-deck y table-center-mat ${deckCtx} vs ${formatRect(snapshot.centerMat)}`
    );
  }
  for (const card of snapshot.handCards) {
    if (rectsOverlapStrict(d, card.rect)) {
      failures.push(
        `[BUG-014] Colisión >= 1px entre table-physical-deck y ${card.id} ${deckCtx} vs ${formatRect(card.rect)}`
      );
    }
  }
  for (const rivalEl of snapshot.rivalElements) {
    if (rectsOverlapStrict(d, rivalEl.rect)) {
      failures.push(
        `[BUG-014] Colisión >= 1px entre table-physical-deck y ${rivalEl.id} ${deckCtx} vs ${formatRect(rivalEl.rect)}`
      );
    }
  }
  for (const seatBox of snapshot.seatBoxes) {
    if (rectsOverlapStrict(d, seatBox.rect)) {
      failures.push(
        `[BUG-014] Colisión >= 1px entre table-physical-deck y ${seatBox.id} ${deckCtx} vs ${formatRect(seatBox.rect)}`
      );
    }
  }
  for (const cluster of snapshot.coinClusters) {
    if (cluster.visibleContentRect && rectsOverlapStrict(d, cluster.visibleContentRect)) {
      failures.push(
        `[BUG-014] Colisión >= 1px entre table-physical-deck y monedas de ${cluster.id} ${deckCtx} vs ${formatRect(cluster.visibleContentRect)}`
      );
    }
  }

  return failures;
}
