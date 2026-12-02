"use client";

import { useEffect, useRef } from "react";

/**
 * A restrained one-shot burst of tiny white/green squares (the game's mask motif),
 * fired when the player beats the chimp. Hand-rolled canvas, no dependency.
 * Skipped entirely under prefers-reduced-motion.
 */
export function ConfettiBurst() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const parts = Array.from({ length: 36 }, () => ({
      x: w / 2 + (Math.random() - 0.5) * w * 0.45,
      y: h * 0.4,
      vx: (Math.random() - 0.5) * 5.5,
      vy: -(2 + Math.random() * 4.5),
      size: 2 + Math.random() * 3,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      color: Math.random() < 0.7 ? "rgba(255,255,255,0.9)" : "#34d399",
      life: 700 + Math.random() * 500,
      t: 0,
    }));

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(now - last, 32);
      last = now;
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      for (const p of parts) {
        p.t += dt;
        if (p.t > p.life) continue;
        alive = true;
        p.vy += 0.12 * (dt / 16);
        p.x += p.vx * (dt / 16);
        p.y += p.vy * (dt / 16);
        p.rot += p.vr;
        ctx.save();
        ctx.globalAlpha = 1 - Math.pow(p.t / p.life, 2);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }
      if (alive) raf = requestAnimationFrame(loop);
      else ctx.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={ref}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden
    />
  );
}
