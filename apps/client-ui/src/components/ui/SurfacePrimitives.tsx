import React from "react";

export type TactileButtonVariant =
  | "brass"
  | "felt"
  | "wood"
  | "terracotta"
  | "ghost";

export type TactileButtonSize = "md" | "lg" | "icon";

export interface TactileButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: TactileButtonVariant;
  readonly size?: TactileButtonSize;
}

const VARIANT_CLASSES: Record<TactileButtonVariant, string> = {
  brass:
    "bg-brass-500 text-ink-950 border-brass-400/70 hover:bg-brass-400 active:bg-brass-500 shadow-[0_2px_6px_rgba(10,7,5,0.42)]",
  felt:
    "bg-felt-700 text-ivory-100 border-brass-400/25 hover:bg-felt-800 active:bg-felt-900 shadow-[0_2px_5px_rgba(10,7,5,0.38)]",
  wood:
    "bg-wood-800 text-ivory-100 border-wood-700 hover:bg-wood-700/75 active:bg-wood-900",
  terracotta:
    "bg-terracotta-600 text-ivory-100 border-terracotta-400/45 hover:bg-terracotta-600/90 active:bg-terracotta-600 shadow-[0_3px_8px_rgba(10,7,5,0.48)]",
  ghost:
    "bg-transparent text-ivory-200 border-transparent hover:bg-wood-800/80 hover:text-ivory-100 active:bg-wood-800",
};

const SIZE_CLASSES: Record<TactileButtonSize, string> = {
  md: "min-h-[44px] min-w-[44px] px-3.5 py-2 text-[15px] font-bold leading-tight",
  lg: "min-h-[48px] min-w-[48px] px-4 py-2.5 text-[15px] font-bold leading-tight",
  icon: "h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 p-2 text-sm font-semibold",
};

/**
 * Botón táctil artesanal con objetivo mínimo de 44x44px y transiciones explícitas.
 */
export const TactileButton = React.forwardRef<
  HTMLButtonElement,
  TactileButtonProps
>(
  (
    {
      variant = "wood",
      size = "md",
      className = "",
      type = "button",
      children,
      ...rest
    },
    ref
  ) => (
    <button
      ref={ref}
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] border tracking-[0.01em] select-none cursor-pointer transition-[background-color,border-color,color,transform,box-shadow] duration-150 ease-[var(--ease-smooth)] active:translate-y-px disabled:opacity-45 disabled:pointer-events-none disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
);

TactileButton.displayName = "TactileButton";

export interface SurfaceContainerProps
  extends React.HTMLAttributes<HTMLElement> {
  readonly as?:
    | "div"
    | "section"
    | "article"
    | "aside"
    | "header"
    | "footer"
    | "main";
}

/**
 * Marco estructural exterior (--radius-shell: 18px) en bastidor de nogal.
 */
export const WoodShellCard: React.FC<SurfaceContainerProps> = ({
  as: Tag = "section",
  className = "",
  children,
  ...rest
}) => (
  <Tag
    className={`rounded-[var(--radius-shell)] bg-wood-panel border border-wood-700/85 text-ivory-100 ${className}`}
    {...rest}
  >
    {children}
  </Tag>
);

/**
 * Panel principal de sección (--radius-surface: 14px) sobre madera cepillada.
 */
export const WoodSurfacePanel: React.FC<SurfaceContainerProps> = ({
  as: Tag = "div",
  className = "",
  children,
  ...rest
}) => (
  <Tag
    className={`rounded-[var(--radius-surface)] bg-wood-900 border border-wood-700/80 text-ivory-100 shadow-[var(--shadow-frame)] ${className}`}
    {...rest}
  >
    {children}
  </Tag>
);

/**
 * Cajeado interior anidado (--radius-inset: 10px) para estados, cuencos o formularios.
 */
export const WoodInsetWell: React.FC<SurfaceContainerProps> = ({
  as: Tag = "div",
  className = "",
  children,
  ...rest
}) => (
  <Tag
    className={`rounded-[var(--radius-inset)] bg-wood-800/95 border border-wood-700/65 text-ivory-100 ${className}`}
    {...rest}
  >
    {children}
  </Tag>
);

/**
 * Pliego de papel naipe verjurado (#F6F0E2) con tinta de imprenta (#1B1510).
 */
export const IvoryPaperSheet: React.FC<SurfaceContainerProps> = ({
  as: Tag = "div",
  className = "",
  children,
  ...rest
}) => (
  <Tag
    className={`rounded-[var(--radius-surface)] bg-ivory-100 text-ink-950 border border-ink-700/25 shadow-[var(--shadow-card)] ${className}`}
    {...rest}
  >
    {children}
  </Tag>
);

export type StatusPlateTone =
  | "brass"
  | "copper"
  | "sage"
  | "terracotta"
  | "neutral";

export interface StatusPlateProps
  extends React.HTMLAttributes<HTMLSpanElement> {
  readonly tone?: StatusPlateTone;
}

const PLATE_TONE_CLASSES: Record<StatusPlateTone, string> = {
  brass: "bg-wood-800 text-brass-300 border-brass-400/45",
  copper: "bg-wood-800 text-copper-300 border-copper-300/40",
  sage: "bg-wood-800 text-sage-300 border-sage-300/40",
  terracotta: "bg-terracotta-600/20 text-terracotta-400 border-terracotta-400/45",
  neutral: "bg-wood-800 text-ivory-200 border-wood-700",
};

/**
 * Placa rectangular compacta (--radius-tight: 5px) que sustituye a los pill badges.
 */
export const StatusPlate: React.FC<StatusPlateProps> = ({
  tone = "neutral",
  className = "",
  children,
  ...rest
}) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-[var(--radius-tight)] border px-2 py-0.5 text-xs font-semibold leading-snug tabular-nums ${PLATE_TONE_CLASSES[tone]} ${className}`}
    {...rest}
  >
    {children}
  </span>
);
