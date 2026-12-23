# Referencia IA: Patrones React 19 + `Zustand` v5 + `motion` (`motion/react`)

> **Propósito:** Estandarizar cómo se estructuran los componentes de mesa, las stores de estado y las animaciones de naipes en `apps/client-ui` sin superar nunca las 280 líneas por archivo.

---

## 1. Importación Correcta de `motion` v12

El paquete moderno `motion` unifica Framer Motion bajo el punto de entrada `motion/react`:

```tsx
import { motion, AnimatePresence } from "motion/react";
```

---

## 2. Animación Declarativa de Naipes (`SpanishCard.tsx`)

Cada naipe renderiza su SVG optimizado desde `/cards/${cardId}.svg` (o `/cards/reverso.svg` si está oculto) con relación de aspecto exacta `207 / 318`:

```tsx
import { motion } from "motion/react";

export interface SpanishCardProps {
  cardId: string | "reverso";
  selected?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
  layoutId?: string;
  size?: "sm" | "md" | "lg";
}

export function SpanishCard({
  cardId,
  selected = false,
  disabled = false,
  onSelect,
  layoutId,
  size = "md",
}: SpanishCardProps) {
  const sizeClass =
    size === "sm" ? "w-14" : size === "lg" ? "w-28 sm:w-32" : "w-20 sm:w-24";

  return (
    <motion.button
      type="button"
      layoutId={layoutId}
      disabled={disabled}
      onClick={onSelect}
      initial={{ opacity: 0, scale: 0.85, y: -20 }}
      animate={{
        opacity: 1,
        scale: 1,
        y: selected ? -18 : 0,
      }}
      whileHover={disabled ? {} : { y: selected ? -22 : -6 }}
      whileTap={disabled ? {} : { scale: 0.96 }}
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
      className={`relative aspect-[207/318] ${sizeClass} select-none rounded-lg shadow-lg focus:outline-none ${
        selected ? "ring-3 ring-amber-400 shadow-amber-500/30" : ""
      }`}
    >
      <img
        src={`/cards/${cardId}.svg`}
        alt={cardId}
        draggable={false}
        className="h-full w-full rounded-lg object-contain pointer-events-none"
      />
    </motion.button>
  );
}
```

---

## 3. Patrón de Store `Zustand` v5 Desacoplada del Árbol React

En `Zustand` v5 se usa `create<StoreState>()((set, get) => ({ ... }))`:

```typescript
import { create } from "zustand";
import type { PublicPlayerView, GameAction } from "@musete/shared-protocol";

interface TableStoreState {
  view: PublicPlayerView | null;
  selectedDiscardIds: string[];
  applyServerView: (view: PublicPlayerView) => void;
  toggleDiscardCard: (cardId: string) => void;
  clearSelection: () => void;
}

export const useTableStore = create<TableStoreState>()((set) => ({
  view: null,
  selectedDiscardIds: [],
  applyServerView: (view) =>
    set((prev) => ({
      view,
      selectedDiscardIds:
        view.phase === "DISCARD" ? prev.selectedDiscardIds : [],
    })),
  toggleDiscardCard: (cardId) =>
    set((state) => {
      const exists = state.selectedDiscardIds.includes(cardId);
      return {
        selectedDiscardIds: exists
          ? state.selectedDiscardIds.filter((id) => id !== cardId)
          : [...state.selectedDiscardIds, cardId],
      };
    }),
  clearSelection: () => set({ selectedDiscardIds: [] }),
}));
```
