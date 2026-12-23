import { useCallback, useEffect, useRef, useState } from "react";
import type React from "react";
import type { SeatIndex } from "@musete/mus-engine";

export const SEAT_LONG_PRESS_MS = 230;
const CANCEL_SCROLL_THRESHOLD_PX = 10;

export interface PointerCoords {
  readonly x: number;
  readonly y: number;
}

export interface SeatLongPressDragState {
  readonly pressingSeat: SeatIndex | null;
  readonly draggingSeat: SeatIndex | null;
  readonly dropTargetSeat: SeatIndex | null;
  readonly pointerPos: PointerCoords | null;
  readonly handleSeatPointerDown: (
    seat: SeatIndex,
    canDrag: boolean,
    ev: React.PointerEvent<HTMLElement>
  ) => void;
}

function parseLobbySeatAttr(raw: string | null): SeatIndex | null {
  if (raw === "0") return 0;
  if (raw === "1") return 1;
  if (raw === "2") return 2;
  if (raw === "3") return 3;
  return null;
}

function resolveSeatAtPoint(x: number, y: number): SeatIndex | null {
  if (typeof document === "undefined") return null;

  if (typeof document.elementFromPoint === "function") {
    const hit = document.elementFromPoint(x, y);
    const card = hit?.closest("[data-lobby-seat]");
    if (card) {
      const parsed = parseLobbySeatAttr(card.getAttribute("data-lobby-seat"));
      if (parsed !== null) return parsed;
    }
  }

  const nodes = document.querySelectorAll("[data-lobby-seat]");
  for (const node of nodes) {
    const rect = node.getBoundingClientRect();
    if (
      rect.width > 0 &&
      rect.height > 0 &&
      x >= rect.left &&
      x <= rect.right &&
      y >= rect.top &&
      y <= rect.bottom
    ) {
      const parsed = parseLobbySeatAttr(node.getAttribute("data-lobby-seat"));
      if (parsed !== null) return parsed;
    }
  }
  return null;
}

/**
 * Gestiona el gesto de mantener pulsado un jugador y arrastrarlo a otra silla
 * para intercambiar posiciones en la sala sin interferir con el scroll táctil.
 */
export function useSeatLongPressDrag(
  enabled: boolean,
  onSwapSeats: (seatA: SeatIndex, seatB: SeatIndex) => void
): SeatLongPressDragState {
  const [pressingSeat, setPressingSeat] = useState<SeatIndex | null>(null);
  const [draggingSeat, setDraggingSeat] = useState<SeatIndex | null>(null);
  const [dropTargetSeat, setDropTargetSeat] = useState<SeatIndex | null>(null);
  const [pointerPos, setPointerPos] = useState<PointerCoords | null>(null);

  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gestureRef = useRef<{
    seat: SeatIndex;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    dragging: boolean;
    dropTarget: SeatIndex | null;
  } | null>(null);

  const clearGesture = useCallback(() => {
    if (holdTimerRef.current !== null) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    gestureRef.current = null;
    setPressingSeat(null);
    setDraggingSeat(null);
    setDropTargetSeat(null);
    setPointerPos(null);
  }, []);

  useEffect(() => {
    if (!enabled) clearGesture();
  }, [enabled, clearGesture]);

  useEffect(() => {
    if (pressingSeat === null && draggingSeat === null) return undefined;

    const onPointerMove = (ev: PointerEvent): void => {
      const g = gestureRef.current;
      if (!g) return;
      g.currentX = ev.clientX;
      g.currentY = ev.clientY;

      if (!g.dragging) {
        const dist = Math.hypot(ev.clientX - g.startX, ev.clientY - g.startY);
        if (dist > CANCEL_SCROLL_THRESHOLD_PX) {
          clearGesture();
        }
        return;
      }

      setPointerPos({ x: ev.clientX, y: ev.clientY });
      const target = resolveSeatAtPoint(ev.clientX, ev.clientY);
      const validTarget = target !== null && target !== g.seat ? target : null;
      g.dropTarget = validTarget;
      setDropTargetSeat(validTarget);
    };

    const onTouchMove = (ev: TouchEvent): void => {
      if (gestureRef.current?.dragging && ev.cancelable) {
        ev.preventDefault();
      }
    };

    const onPointerUp = (): void => {
      const g = gestureRef.current;
      if (g?.dragging && g.dropTarget !== null && g.dropTarget !== g.seat) {
        onSwapSeats(g.seat, g.dropTarget);
      }
      clearGesture();
    };

    const onKeyDown = (ev: KeyboardEvent): void => {
      if (ev.key === "Escape") clearGesture();
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", clearGesture);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", clearGesture);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [pressingSeat, draggingSeat, onSwapSeats, clearGesture]);

  useEffect(() => () => clearGesture(), [clearGesture]);

  const handleSeatPointerDown = useCallback(
    (
      seat: SeatIndex,
      canDrag: boolean,
      ev: React.PointerEvent<HTMLElement>
    ): void => {
      if (!enabled || !canDrag) return;
      if (ev.pointerType === "mouse" && ev.button !== 0) return;

      const targetEl = ev.target as HTMLElement | null;
      if (targetEl?.closest("button, input, select, label, a")) return;

      clearGesture();
      gestureRef.current = {
        seat,
        startX: ev.clientX,
        startY: ev.clientY,
        currentX: ev.clientX,
        currentY: ev.clientY,
        dragging: false,
        dropTarget: null,
      };
      setPressingSeat(seat);

      holdTimerRef.current = setTimeout(() => {
        holdTimerRef.current = null;
        const g = gestureRef.current;
        if (!g || g.seat !== seat) return;
        g.dragging = true;
        setPressingSeat(null);
        setDraggingSeat(seat);
        setPointerPos({ x: g.currentX, y: g.currentY });
        if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
          navigator.vibrate(16);
        }
      }, SEAT_LONG_PRESS_MS);
    },
    [enabled, clearGesture]
  );

  return {
    pressingSeat,
    draggingSeat,
    dropTargetSeat,
    pointerPos,
    handleSeatPointerDown,
  };
}
