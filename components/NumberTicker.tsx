"use client";

import { useEffect, useState } from "react";

interface NumberTickerProps {
  value: number;
  decimals?: number;
  suffix?: string;
  durationMs?: number;
  delayMs?: number;
  className?: string;
}

/** Counts up to `value` with expo-out deceleration; renders instantly under reduced motion. */
export function NumberTicker({
  value,
  decimals = 0,
  suffix = "",
  durationMs = 900,
  delayMs = 0,
  className,
}: NumberTickerProps) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    let start: number | null = null;
    const tick = (t: number) => {
      if (start === null) start = t;
      const p = Math.min((t - start) / durationMs, 1);
      const eased = p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
      setDisplay(value * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    const timeout = setTimeout(() => {
      raf = requestAnimationFrame(tick);
    }, delayMs);
    return () => {
      clearTimeout(timeout);
      cancelAnimationFrame(raf);
    };
  }, [value, durationMs, delayMs]);

  return (
    <span className={`tabular-nums ${className ?? ""}`}>
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}
