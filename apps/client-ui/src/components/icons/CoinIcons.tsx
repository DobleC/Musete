import React from "react";
import { motion } from "motion/react";

export interface CoinMotionSpec {
  readonly key: string;
  readonly initialX?: number;
  readonly initialY?: number;
  readonly initialScale?: number;
  readonly initialOpacity?: number;
  readonly targetX?: number;
  readonly targetY?: number;
  readonly targetScale?: number;
  readonly targetOpacity?: number;
  readonly durationSec: number;
  readonly delaySec?: number;
}

export interface CoinIconProps {
  readonly size?: number;
  readonly className?: string;
  readonly title?: string;
  readonly testId?: string;
  readonly withdrawn?: boolean;
  readonly includeDataCoin?: boolean;
  readonly motionSpec?: CoinMotionSpec | undefined;
}

function getCoinA11yProps(title?: string): {
  role?: "img";
  "aria-label"?: string;
  "aria-hidden"?: boolean;
} {
  return title ? { role: "img", "aria-label": title } : { "aria-hidden": true };
}

function wrapCoinMotion(
  children: React.ReactNode,
  motionSpec?: CoinMotionSpec
): React.ReactNode {
  if (!motionSpec) return children;
  return (
    <motion.g
      key={motionSpec.key}
      initial={{
        x: motionSpec.initialX ?? 0,
        y: motionSpec.initialY ?? 0,
        scale: motionSpec.initialScale ?? 1,
        opacity: motionSpec.initialOpacity ?? 1,
      }}
      animate={{
        x: motionSpec.targetX ?? 0,
        y: motionSpec.targetY ?? 0,
        scale: motionSpec.targetScale ?? 1,
        opacity: motionSpec.targetOpacity ?? 1,
      }}
      transition={{
        duration: motionSpec.durationSec,
        delay: motionSpec.delaySec ?? 0,
        ease: [0.22, 0.88, 0.28, 1],
      }}
      style={{ transformOrigin: "12px 12px" }}
    >
      {children}
    </motion.g>
  );
}

/**
 * Monedilla física artesanal de plata envejecida (1 amarraco = 5 tantos).
 * Custodiada por las sillas 1 y 2 (asientos 0 y 1).
 */
export const SilverCoinIcon: React.FC<CoinIconProps> = ({
  size = 14,
  className = "",
  title,
  testId,
  withdrawn = false,
  includeDataCoin = true,
  motionSpec,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    overflow="visible"
    data-coin={includeDataCoin ? "silver" : undefined}
    data-coin-withdrawn={includeDataCoin ? (withdrawn ? "true" : "false") : undefined}
    data-testid={testId}
    className={`inline-block shrink-0 rounded-full ${
      withdrawn
        ? "opacity-45"
        : "drop-shadow-[0_1px_1.5px_rgba(10,7,5,0.62)]"
    } ${className}`}
    {...getCoinA11yProps(title)}
  >
    {wrapCoinMotion(
      <>
        <circle
          cx="12"
          cy="12"
          r="10.2"
          fill={withdrawn ? "rgba(191, 198, 204, 0.2)" : "var(--color-silver-400)"}
          stroke={withdrawn ? "var(--color-silver-300)" : "var(--color-silver-600)"}
          strokeWidth={withdrawn ? 1.85 : 1.6}
          strokeDasharray={withdrawn ? "3.2 2.4" : undefined}
        />
        <circle
          cx="12"
          cy="12"
          r="7.3"
          fill="none"
          stroke="var(--color-silver-300)"
          strokeWidth={1.15}
          strokeDasharray={withdrawn ? "2.4 2" : undefined}
        />
        {!withdrawn && (
          <path
            d="M5.8 8.3A8.6 8.6 0 0 1 16.7 5.2"
            stroke="var(--color-silver-300)"
            strokeWidth={1.25}
            strokeLinecap="round"
          />
        )}
        <path
          d="M9.7 9.5L12 14.8L14.3 9.5"
          stroke={withdrawn ? "var(--color-silver-300)" : "var(--color-silver-600)"}
          strokeWidth={1.55}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>,
      motionSpec
    )}
  </svg>
);

/**
 * Monedilla física artesanal de cobre bruñido (1 piedra = 1 tanto).
 * Custodiada por las sillas 3 y 4 (asientos 2 y 3).
 */
export const CopperCoinIcon: React.FC<CoinIconProps> = ({
  size = 14,
  className = "",
  title,
  testId,
  includeDataCoin = true,
  motionSpec,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    overflow="visible"
    data-coin={includeDataCoin ? "copper" : undefined}
    data-testid={testId}
    className={`inline-block shrink-0 rounded-full drop-shadow-[0_1px_1.5px_rgba(10,7,5,0.62)] ${className}`}
    {...getCoinA11yProps(title)}
  >
    {wrapCoinMotion(
      <>
        <circle cx="12" cy="12" r="10.2" fill="var(--color-copper-400)" stroke="var(--color-copper-600)" strokeWidth={1.6} />
        <circle cx="12" cy="12" r="7.2" fill="none" stroke="var(--color-copper-300)" strokeWidth={1.15} />
        <path d="M5.8 8.3A8.6 8.6 0 0 1 16.7 5.2" stroke="var(--color-copper-300)" strokeWidth={1.25} strokeLinecap="round" />
        <path d="M12 9.2V14.8" stroke="var(--color-copper-600)" strokeWidth={1.65} strokeLinecap="round" />
      </>,
      motionSpec
    )}
  </svg>
);

/**
 * Indicador de cadencia de mesa con aguja analógica (trazo 1.75px).
 */
export const SpeedGaugeIcon: React.FC<CoinIconProps> = ({
  size = 18,
  className = "",
  title,
  testId,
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
    data-testid={testId}
    className={`inline-block shrink-0 align-[-0.125em] ${className}`}
    {...getCoinA11yProps(title)}
  >
    <path d="M4.5 16.5A8.5 8.5 0 1 1 19.5 16.5" />
    <path d="M12 6.5V8M6.5 14.5H5M19 14.5H17.5" />
    <path d="M12 15L15.8 9.8" />
    <circle cx="12" cy="15" r="1.6" />
  </svg>
);
