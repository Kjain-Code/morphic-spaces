"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { onScrollFrame } from "@/lib/scroll-frame";

/** Where an item's top edge is, as a share of the screen height, when its reveal starts and ends. */
const DEFAULT_RANGE = [0.95, 0.4];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Sets `--reveal` and `--drift` (see globals.css) on every `[data-reveal]`
 * inside it as that item scrolls up the screen. `data-reveal="0.9 0.5"` sets
 * a different reveal range. Add the `reveal-start` class to each item too, so
 * it starts out hidden. With reduced motion, nothing moves.
 */
export function RevealOnScroll({ children, className }: { children: ReactNode; className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const items = Array.from(container.querySelectorAll<HTMLElement>("[data-reveal]"), (element) => {
      const [from, to] = (element.dataset.reveal ?? "").split(" ").map(Number);
      return from > to ? { element, from, to } : { element, from: DEFAULT_RANGE[0], to: DEFAULT_RANGE[1] };
    });

    return onScrollFrame(() => {
      const screen = window.innerHeight;
      // Read every position before changing any style.
      const rects = items.map(({ element }) => element.getBoundingClientRect());
      items.forEach(({ element, from, to }, i) => {
        const { top, height } = rects[i];
        const reveal = clamp((from - top / screen) / (from - to), 0, 1);
        const drift = clamp((top + height / 2 - screen / 2) / ((screen + height) / 2), -1, 1);
        element.style.setProperty("--reveal", reveal.toFixed(4));
        element.style.setProperty("--drift", drift.toFixed(4));
      });
    });
  }, []);

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}
