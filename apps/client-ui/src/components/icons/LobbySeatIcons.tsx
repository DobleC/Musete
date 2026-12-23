import React from "react";
import type { MusIconProps } from "./MusIcons.js";

function getA11yProps(title?: string): {
  role?: "img";
  "aria-label"?: string;
  "aria-hidden"?: boolean;
} {
  if (title) {
    return { role: "img", "aria-label": title };
  }
  return { "aria-hidden": true };
}

/**
 * Pluma / lápiz de carpintero para renombrar jugador en sala.
 */
export const EditNameIcon: React.FC<MusIconProps> = ({
  size = 17,
  className = "",
  title,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`inline-block shrink-0 ${className}`}
    {...getA11yProps(title)}
  >
    <path d="M15.5 4.5L19.5 8.5L8.5 19.5H4.5V15.5L15.5 4.5Z" />
    <path d="M13 7L17 11" />
  </svg>
);

/**
 * Salida lateral para retirar / echar a un jugador de la silla.
 */
export const KickSeatIcon: React.FC<MusIconProps> = ({
  size = 17,
  className = "",
  title,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`inline-block shrink-0 ${className}`}
    {...getA11yProps(title)}
  >
    <path d="M10 4H5.5C4.67 4 4 4.67 4 5.5V18.5C4 19.33 4.67 20 5.5 20H10" />
    <path d="M15.5 8L20 12L15.5 16" />
    <path d="M9.5 12H19.5" />
  </svg>
);

/**
 * Agarre sutil de seis puntos para indicar arrastre por pulsación prolongada.
 */
export const DragSeatGripIcon: React.FC<MusIconProps> = ({
  size = 16,
  className = "",
  title,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`inline-block shrink-0 ${className}`}
    {...getA11yProps(title)}
  >
    <circle cx="9" cy="6.5" r="1.15" fill="currentColor" stroke="none" />
    <circle cx="15" cy="6.5" r="1.15" fill="currentColor" stroke="none" />
    <circle cx="9" cy="12" r="1.15" fill="currentColor" stroke="none" />
    <circle cx="15" cy="12" r="1.15" fill="currentColor" stroke="none" />
    <circle cx="9" cy="17.5" r="1.15" fill="currentColor" stroke="none" />
    <circle cx="15" cy="17.5" r="1.15" fill="currentColor" stroke="none" />
  </svg>
);

/**
 * Icono clásico móvil de copiar (dos rectángulos superpuestos).
 */
export const CopyRectIcon: React.FC<MusIconProps> = ({
  size = 18,
  className = "",
  title,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`inline-block shrink-0 ${className}`}
    {...getA11yProps(title)}
  >
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15H4C2.9 15 2 14.1 2 13V4C2 2.9 2.9 2 4 2H13C14.1 2 15 2.9 15 4V5" />
  </svg>
);

/**
 * Trazo de confirmación tras copiar al portapapeles.
 */
export const CopiedCheckIcon: React.FC<MusIconProps> = ({
  size = 18,
  className = "",
  title,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`inline-block shrink-0 ${className}`}
    {...getA11yProps(title)}
  >
    <path d="M5 12.5L10 17.5L19 7.5" />
  </svg>
);
