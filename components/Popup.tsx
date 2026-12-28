"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

interface PopupProps {
  label: string;
  onClose: () => void;
  /** more space around the words, on computers */
  roomy?: boolean;
  children: ReactNode;
}

/** The least space, in pixels, between the pop-up and the window's edge. Matches .veil's padding. */
const EDGE = 22;

/** The one pop-up on the site. It closes with the X, Escape, or a click outside. */
export function Popup({ label, onClose, roomy, children }: PopupProps) {
  const pop = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // The page centres the pop-up in the window. The black screen sits a little
  // higher than that, so move the pop-up to the middle of the screen, as far as
  // it can go without leaving the window. With no screen up, it stays put.
  useLayoutEffect(() => {
    const box = pop.current;
    if (!box) return;
    const screen = document.querySelector(".screen");
    const place = () => {
      if (!screen) return;
      const s = screen.getBoundingClientRect();
      const wanted = s.top + s.height / 2 - window.innerHeight / 2;
      const room = Math.max(0, (window.innerHeight - box.offsetHeight) / 2 - EDGE);
      box.style.translate = `0 ${Math.max(-room, Math.min(room, wanted))}px`;
    };
    place();
    const sizes = new ResizeObserver(place);
    sizes.observe(box);
    if (screen) sizes.observe(screen);
    window.addEventListener("resize", place);
    return () => {
      sizes.disconnect();
      window.removeEventListener("resize", place);
    };
  }, []);

  return (
    <div
      className="veil"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={pop}
        className={roomy ? "pop roomy" : "pop"}
        role="dialog"
        aria-modal="true"
        aria-label={label}
      >
        <button type="button" className="x" aria-label="Close" onClick={onClose}>
          ×
        </button>
        {children}
      </div>
    </div>
  );
}
