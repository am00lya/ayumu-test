"use client";

import { useEffect, type ReactNode } from "react";

interface PopupProps {
  label: string;
  onClose: () => void;
  children: ReactNode;
}

/** The one pop-up on the site. It closes with the X, Escape, or a click outside. */
export function Popup({ label, onClose, children }: PopupProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="veil"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pop" role="dialog" aria-modal="true" aria-label={label}>
        <button type="button" className="x" aria-label="Close" onClick={onClose}>
          ×
        </button>
        {children}
      </div>
    </div>
  );
}
