"use client";

import { useEffect, type RefObject } from "react";

/** Share of the remaining distance covered each frame. */
const EASE = 0.08;

/**
 * Sets `--px` and `--py` on an element to the pointer's position across the
 * screen, from -1 to 1, easing as it moves. Use them to shift layers by
 * different amounts. Mouse and trackpad only, and off with reduced motion:
 * never the only way to see something.
 */
export function usePointerDrift(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = ref.current;
    const allowed = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    ).matches;
    if (!element || !allowed) return;

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let frame = 0;

    const tick = () => {
      current.x += (target.x - current.x) * EASE;
      current.y += (target.y - current.y) * EASE;
      const settled = Math.abs(target.x - current.x) + Math.abs(target.y - current.y) < 0.002;
      element.style.setProperty("--px", current.x.toFixed(4));
      element.style.setProperty("--py", current.y.toFixed(4));
      frame = settled ? 0 : requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      target.x = (event.clientX / window.innerWidth) * 2 - 1;
      target.y = (event.clientY / window.innerHeight) * 2 - 1;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}
