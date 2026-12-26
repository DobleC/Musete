import React, { useEffect, useRef, useState } from "react";
import type { PhysicalSeatAmarracos } from "@musete/mus-engine";
import { useUiPreferencesStore } from "../../store/use-ui-preferences-store.js";
import { CopperCoinIcon, SilverCoinIcon, type CoinMotionSpec } from "../icons/CoinIcons.js";

export type TableCoinPlacement = "in-front-of-hand" | "below-seat";
export type TableCoinDensity = "landscape" | "rail" | "pod" | "hand-front" | "desktop";
export type TableCoinEdgeOrigin = "bottom" | "top" | "left" | "right";

export interface TableCoinClusterProps {
  readonly seatAmarracos: PhysicalSeatAmarracos;
  readonly placement: TableCoinPlacement;
  readonly density?: TableCoinDensity | undefined;
  readonly edgeOrigin?: TableCoinEdgeOrigin | undefined;
}

export interface CoinPoint {
  readonly x: number;
  readonly y: number;
}

interface CoinTransitionSnapshot {
  readonly id: number;
  readonly prevCount: number;
  readonly nextCount: number;
  readonly exchangedForFive: boolean;
  readonly enteringWithdrawn: boolean;
}

export function getEdgeTravelOffsetVb(
  edgeOrigin: TableCoinEdgeOrigin,
  coinSize: number
): CoinPoint {
  const pxToVb = (px: number): number => Math.round((px * 24) / Math.max(8, coinSize));
  if (edgeOrigin === "bottom") return { x: 0, y: pxToVb(112) };
  if (edgeOrigin === "top") return { x: 0, y: -pxToVb(82) };
  if (edgeOrigin === "left") return { x: -pxToVb(88), y: -pxToVb(12) };
  return { x: pxToVb(88), y: -pxToVb(12) };
}

/**
 * Distribución geométrica exacta en filas centradas sin solape sobre el paño:
 * 1 -> [1], 2 -> [2], 3 -> [1, 2], 4 -> [2, 2], 5 -> [2, 3],
 * 6 -> [3, 3], 7 -> [3, 4], >=8 -> [4, min(4, count - 4)].
 */
export function getCoinRowDistribution(count: number): readonly number[] {
  const n = Math.max(0, Math.trunc(count));
  if (n <= 0) return [];
  if (n === 1) return [1];
  if (n === 2) return [2];
  if (n === 3) return [1, 2];
  if (n === 4) return [2, 2];
  if (n === 5) return [2, 3];
  if (n === 6) return [3, 3];
  if (n === 7) return [3, 4];
  return [4, Math.min(4, n - 4)];
}

export function getCoinSlotOffsets(
  count: number,
  coinSize: number,
  colGapPx: number,
  rowGapPx = 2
): readonly CoinPoint[] {
  const rows = getCoinRowDistribution(count);
  const points: CoinPoint[] = [];
  rows.forEach((rowCount, rIdx) => {
    const y = (rIdx - (rows.length - 1) / 2) * (coinSize + rowGapPx);
    for (let cIdx = 0; cIdx < rowCount; cIdx += 1) {
      points.push({ x: (cIdx - (rowCount - 1) / 2) * (coinSize + colGapPx), y });
    }
  });
  return points;
}

function getCoinDiameter(density: TableCoinDensity): number {
  if (density === "landscape") return 10;
  if (density === "rail" || density === "pod") return 11;
  return density === "hand-front" ? 12 : 14;
}

function getReservedMinHeightClass(density: TableCoinDensity): string {
  if (density === "landscape") return "min-h-[22px]";
  if (density === "rail" || density === "pod") return "min-h-[24px]";
  return density === "hand-front" ? "min-h-[26px]" : "min-h-[30px]";
}

function renderCoinFormation(
  seat: number,
  kind: "silver" | "copper",
  count: number,
  coinSize: number,
  colGapClass: string,
  colGapPx: number,
  withdrawn: boolean,
  edgeOrigin: TableCoinEdgeOrigin,
  transition: CoinTransitionSnapshot | null,
  placeDurationSec: number
): React.ReactNode {
  const rows = getCoinRowDistribution(count);
  const enteringWithdrawn = Boolean(kind === "silver" && transition?.enteringWithdrawn);
  const fullSweep = Boolean(
    !enteringWithdrawn &&
      transition &&
      transition.exchangedForFive &&
      transition.nextCount >= transition.prevCount
  );
  const keptCount = enteringWithdrawn
    ? count
    : transition
      ? fullSweep
        ? 0
        : Math.min(transition.prevCount, count)
      : count;

  const removedIndices = enteringWithdrawn
    ? Array.from({ length: count }, (_, i) => i)
    : transition
      ? Array.from(
          { length: Math.max(0, transition.prevCount - (fullSweep ? 0 : count)) },
          (_, i) => (fullSweep ? 0 : count) + i
        )
      : [];

  const removeSourceCount = enteringWithdrawn ? count : (transition?.prevCount ?? 0);
  const removeOffsets = removedIndices.length > 0 ? getCoinSlotOffsets(removeSourceCount, coinSize, colGapPx) : [];
  const edgeOffset = getEdgeTravelOffsetVb(edgeOrigin, coinSize);
  const staggerSec = placeDurationSec >= 0.5 ? 0.11 : 0.055;
  const CoinCmp = kind === "silver" ? SilverCoinIcon : CopperCoinIcon;

  let coinCursor = 0;
  return (
    <div className="relative flex shrink-0 flex-col items-center justify-center gap-[2px] leading-none">
      {rows.map((rowCount, rowIdx) => (
        <div
          key={`row-${seat}-${rowIdx}`}
          data-coin-row={rowIdx}
          className={`flex items-center justify-center leading-none ${colGapClass}`}
        >
          {Array.from({ length: rowCount }).map(() => {
            const idx = coinCursor++;
            let motionSpec: CoinMotionSpec | undefined;
            if (transition && placeDurationSec > 0 && !enteringWithdrawn && idx >= keptCount) {
              const baseDelay =
                kind === "silver" && transition.exchangedForFive
                  ? placeDurationSec * 0.32
                  : 0;
              motionSpec = {
                key: `place-${transition.id}-${idx}`,
                initialX: edgeOffset.x,
                initialY: edgeOffset.y,
                initialScale: 1.45,
                initialOpacity: 1,
                durationSec: placeDurationSec,
                delaySec: baseDelay + (idx - keptCount) * staggerSec,
              };
            }
            return (
              <CoinCmp
                key={`${kind}-${seat}-${idx}`}
                size={coinSize}
                withdrawn={kind === "silver" ? withdrawn : false}
                motionSpec={motionSpec}
              />
            );
          })}
        </div>
      ))}

      {transition && placeDurationSec > 0 && removedIndices.length > 0 && (
        <div
          aria-hidden="true"
          data-testid={`seat-amarracos-removing-${seat}`}
          className="pointer-events-none absolute inset-0"
        >
          {removedIndices.map((remIdx, orderIdx) => {
            const pt = removeOffsets[remIdx] ?? { x: 0, y: 0 };
            const removeSpec: CoinMotionSpec = {
              key: `remove-${transition.id}-${remIdx}`,
              initialScale: 1,
              initialOpacity: 0.96,
              targetX: Math.round(edgeOffset.x * 0.85),
              targetY: Math.round(edgeOffset.y * 0.85),
              targetScale: 0.65,
              targetOpacity: 0,
              durationSec: placeDurationSec * 0.82,
              delaySec: orderIdx * 0.045,
            };
            return (
              <div
                key={`rem-${transition.id}-${remIdx}`}
                style={{ left: `calc(50% + ${pt.x}px)`, top: `calc(50% + ${pt.y}px)` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 leading-none"
              >
                <CoinCmp size={coinSize} includeDataCoin={false} motionSpec={removeSpec} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Agrupación física de monedillas de plata (cinco tantos) y cobre (un tanto)
 * posadas directamente sobre el paño verde fuera de las tarjetas de jugador.
 */
export const TableCoinCluster: React.FC<TableCoinClusterProps> = ({
  seatAmarracos,
  placement,
  density = "desktop",
  edgeOrigin,
}) => {
  const animationSpeed = useUiPreferencesStore((s) => s.animationSpeed);
  const resolvedEdgeOrigin: TableCoinEdgeOrigin =
    edgeOrigin ?? (placement === "in-front-of-hand" ? "bottom" : "top");
  const { seat, role, count, paraSalirse, amarracosWithdrawn, remainingToWin, targetScore = 40 } =
    seatAmarracos as PhysicalSeatAmarracos & { readonly targetScore?: number };

  const isSilver = role === "AMARRACOS_5";
  const withdrawnSilverCount = Math.max(1, Math.floor((targetScore - 5) / 5));
  const effectiveCount = isSilver && amarracosWithdrawn ? withdrawnSilverCount : count;
  const fiveBuckets = Math.floor(Math.max(0, targetScore - remainingToWin) / 5);

  const prevRef = useRef({ count: effectiveCount, withdrawn: amarracosWithdrawn, fiveBuckets, seq: 0 });
  const [transition, setTransition] = useState<CoinTransitionSnapshot | null>(null);

  if (
    prevRef.current.count !== effectiveCount ||
    prevRef.current.withdrawn !== amarracosWithdrawn ||
    (!isSilver && prevRef.current.fiveBuckets < fiveBuckets && prevRef.current.count > 0)
  ) {
    const prev = prevRef.current;
    const nextSeq = prev.seq + 1;
    const isNewGameReset =
      effectiveCount === 0 && !amarracosWithdrawn && fiveBuckets === 0 &&
      (prev.count > 0 || prev.withdrawn || prev.fiveBuckets > 0);
    const enteringWithdrawn = Boolean(isSilver && !prev.withdrawn && amarracosWithdrawn);
    const exchangedForFive = !enteringWithdrawn && prev.fiveBuckets < fiveBuckets;
    prevRef.current = { count: effectiveCount, withdrawn: amarracosWithdrawn, fiveBuckets, seq: nextSeq };
    setTransition(
      isNewGameReset || animationSpeed === "OFF"
        ? null
        : { id: nextSeq, prevCount: prev.count, nextCount: effectiveCount, exchangedForFive, enteringWithdrawn }
    );
  }

  const placeDurationSec =
    animationSpeed === "OFF"
      ? 0
      : animationSpeed === "FAST"
        ? 0.34
        : animationSpeed === "SLOW"
          ? 1.36
          : 0.68;

  useEffect(() => {
    if (!transition || placeDurationSec <= 0) return undefined;
    const timer = setTimeout(() => {
      setTransition((curr) => (curr?.id === transition.id ? null : curr));
    }, Math.round(placeDurationSec * 1750));
    return () => clearTimeout(timer);
  }, [transition, placeDurationSec]);

  const coinSize = getCoinDiameter(density);
  const minHeightClass = getReservedMinHeightClass(density);
  const isWideGap = density === "desktop" || density === "hand-front";
  const colGapClass = isWideGap ? "gap-[3px]" : "gap-[2.5px]";
  const colGapPx = isWideGap ? 3 : 2.5;
  const hasTwoRows = getCoinRowDistribution(effectiveCount).length >= 2;
  const twoRowBelowOffsetClass = placement === "below-seat" && hasTwoRows ? "mt-0.5 translate-y-[7%]" : "";

  const label = isSilver
    ? amarracosWithdrawn
      ? "Monedas de plata retiradas en Para salirse"
      : count <= 0
        ? "0 monedas de plata"
        : `${count} ${count === 1 ? "moneda" : "monedas"} de plata (${count * 5} tantos)`
    : paraSalirse
      ? `${count} ${count === 1 ? "moneda" : "monedas"} de cobre · Para salirse a ${remainingToWin}`
      : count <= 0
        ? "0 monedas de cobre"
        : `${count} ${count === 1 ? "moneda" : "monedas"} de cobre`;

  return (
    <div
      data-testid={`seat-amarracos-${seat}`}
      data-coin-placement={placement}
      data-coin-edge-origin={resolvedEdgeOrigin}
      data-amarracos-withdrawn={isSilver && amarracosWithdrawn ? "true" : undefined}
      data-para-salirse={!isSilver ? (paraSalirse ? "true" : "false") : undefined}
      aria-label={label}
      title={label}
      className={`relative z-20 flex shrink-0 items-center justify-center ${minHeightClass} ${twoRowBelowOffsetClass}`}
    >
      {renderCoinFormation(
        seat,
        isSilver ? "silver" : "copper",
        effectiveCount,
        coinSize,
        colGapClass,
        colGapPx,
        isSilver && amarracosWithdrawn,
        resolvedEdgeOrigin,
        transition,
        placeDurationSec
      )}
    </div>
  );
};
