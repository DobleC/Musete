import React from "react";

export interface MusIconProps {
  readonly size?: number;
  readonly className?: string;
  readonly title?: string;
}

function getSvgA11yProps(title?: string): {
  role?: "img";
  "aria-label"?: string;
  "aria-hidden"?: boolean;
} {
  if (title) {
    return { role: "img", "aria-label": title };
  }
  return { "aria-hidden": true };
}

const MusSvgFrame: React.FC<
  MusIconProps & { readonly children: React.ReactNode }
> = ({ size = 18, className = "", title, children }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`inline-block shrink-0 align-[-0.125em] ${className}`}
    {...getSvgA11yProps(title)}
  >
    {children}
  </svg>
);

/**
 * Piedra / monedilla redonda de tanteo (acorde a las fichas del tapete).
 */
export const PiedraIcon: React.FC<MusIconProps> = (props) => (
  <MusSvgFrame size={18} {...props}>
    <circle cx="12" cy="12" r="9.5" />
    <circle cx="12" cy="12" r="6.5" strokeOpacity={0.65} />
    <path d="M6.8 8.5A6.8 6.8 0 0 1 15.5 6.2" strokeOpacity={0.75} />
    <path d="M12 9.5V14.5" />
  </MusSvgFrame>
);

/**
 * Agrupación tradicional en cruz de 5 piedras (1 amarraco = 5 tantos).
 */
export const AmarracoIcon: React.FC<MusIconProps> = (props) => (
  <MusSvgFrame size={20} {...props}>
    <rect x="3" y="3" width="18" height="18" rx="4" />
    <circle cx="8" cy="8" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="16" cy="8" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.75" fill="currentColor" stroke="none" />
    <circle cx="8" cy="16" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="16" cy="16" r="1.6" fill="currentColor" stroke="none" />
  </MusSvgFrame>
);

/**
 * Corona castiza de tres puntas rectas para distinguir al jugador Mano.
 */
export const ManoCrownIcon: React.FC<MusIconProps> = (props) => (
  <MusSvgFrame size={18} {...props}>
    <path d="M2.5 16L4.2 6.5L9.5 11.2L12 4.8L14.5 11.2L19.8 6.5L21.5 16H2.5Z" />
    <path d="M2.5 19.2H21.5" />
  </MusSvgFrame>
);

/**
 * Pastelito / cupcake con cereza superior para distinguir al jugador Postre.
 */
export const PostreCupcakeIcon: React.FC<MusIconProps> = (props) => (
  <MusSvgFrame size={18} {...props}>
    <circle cx="12" cy="6" r="2.2" />
    <path d="M12.5 3.9C13.3 2.7 14.4 2.2 15.8 2.2" />
    <path d="M3.5 13.8C2.5 13.8 2.2 11.8 3.3 10.7C4.1 9.9 5.4 9.9 6.3 10.3C7.3 8.7 9.3 8 12 8C14.7 8 16.7 8.7 17.7 10.3C18.6 9.9 19.9 9.9 20.7 10.7C21.8 11.8 21.5 13.8 20.5 13.8H3.5Z" />
    <path d="M5 13.8L6.8 20.2H17.2L19 13.8H5Z" />
    <path d="M9.7 13.8L10.3 20.2" />
    <path d="M14.3 13.8L13.7 20.2" />
  </MusSvgFrame>
);

/**
 * Emblema de juego ganado (estandarte / corona de laurel con naipe) dentro de la Vaca.
 */
export const JuegoMarkIcon: React.FC<MusIconProps> = (props) => (
  <MusSvgFrame size={18} {...props}>
    <rect x="6" y="3.5" width="12" height="17" rx="2" />
    <path d="M12 7.5L13.4 10.3L16.5 10.7L14.2 12.9L14.8 16L12 14.5L9.2 16L9.8 12.9L7.5 10.7L10.6 10.3L12 7.5Z" />
  </MusSvgFrame>
);

/**
 * Cabeza de vaca de trazo simple para representar las Vacas ganadas.
 */
export const VacaMarkIcon: React.FC<MusIconProps> = (props) => (
  <MusSvgFrame size={20} {...props}>
    <path d="M5.5 7C3.8 5 4.2 2.8 6.8 3.5L8.5 6" />
    <path d="M18.5 7C20.2 5 19.8 2.8 17.2 3.5L15.5 6" />
    <path d="M6.5 8.5L3.5 9.5L5.8 11.8" />
    <path d="M17.5 8.5L20.5 9.5L18.2 11.8" />
    <path d="M7.2 6H16.8L18.2 13.5C18.2 17.5 15.6 20.5 12 20.5C8.4 20.5 5.8 17.5 5.8 13.5L7.2 6Z" />
    <circle cx="9.5" cy="11.2" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="14.5" cy="11.2" r="0.9" fill="currentColor" stroke="none" />
    <path d="M6.4 15.2C8.2 14 15.8 14 17.6 15.2" />
    <circle cx="10.2" cy="17.5" r="0.8" fill="currentColor" stroke="none" />
    <circle cx="13.8" cy="17.5" r="0.8" fill="currentColor" stroke="none" />
  </MusSvgFrame>
);

/**
 * Mazo español biselado con marco interior de naipe (pinta tradicional).
 */
export const BarajaIcon: React.FC<MusIconProps> = (props) => (
  <MusSvgFrame size={20} {...props}>
    <rect x="5" y="3" width="12" height="17" rx="2" />
    <path d="M17 6H18.5C19.3284 6 20 6.67157 20 7.5V19.5C20 20.3284 19.3284 21 18.5 21H8.5" />
    <circle cx="11" cy="11.5" r="2.75" />
  </MusSvgFrame>
);

/**
 * Señal concéntrica limpia para red local LAN / Hotspot sin Internet.
 */
export const HotspotWaveIcon: React.FC<MusIconProps> = (props) => (
  <MusSvgFrame size={20} {...props}>
    <circle cx="12" cy="13" r="2" fill="currentColor" stroke="none" />
    <path d="M8.2 9.8C10.3 7.7 13.7 7.7 15.8 9.8" />
    <path d="M5 6.8C8.9 2.9 15.1 2.9 19 6.8" />
    <path d="M12 15V20" />
    <path d="M9 20H15" />
  </MusSvgFrame>
);

/**
 * Sello esquinero de código QR para invitación rápida en mesa.
 */
export const QrStampIcon: React.FC<MusIconProps> = (props) => (
  <MusSvgFrame size={20} {...props}>
    <rect x="4" y="4" width="6.5" height="6.5" rx="1" />
    <rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" />
    <path d="M14 14H16.5V16.5H14V14Z" />
    <path d="M17.5 17.5H20V20H17.5V17.5Z" />
    <path d="M14 19.5H15.5" />
    <path d="M19.5 14V15.5" />
  </MusSvgFrame>
);

/**
 * Peón geométrico de madera torneada para asientos de CPU.
 */
export const AutomataSeatIcon: React.FC<MusIconProps> = (props) => (
  <MusSvgFrame size={18} {...props}>
    <circle cx="12" cy="7" r="3" />
    <path d="M9 11.5H15L16.5 17.5H7.5L9 11.5Z" />
    <path d="M6 20H18" />
  </MusSvgFrame>
);

/**
 * Libreta cosida abierta para el manual de reglamento del Mus.
 */
export const ReglamentoBookIcon: React.FC<MusIconProps> = (props) => (
  <MusSvgFrame size={20} {...props}>
    <path d="M12 5.5C10.2 4.3 7.4 4 4 4.5V18.5C7.4 18 10.2 18.3 12 19.5C13.8 18.3 16.6 18 20 18.5V4.5C16.6 4 13.8 4.3 12 5.5Z" />
    <path d="M12 5.5V19.5" />
    <path d="M6.8 8.5H9.5" />
    <path d="M6.8 12H9.5" />
    <path d="M14.5 8.5H17.2" />
    <path d="M14.5 12H17.2" />
  </MusSvgFrame>
);
