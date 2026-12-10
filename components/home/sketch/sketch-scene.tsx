"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { MotionValue } from "motion/react";
import { journeyView } from "./journey";
import { createSketchRenderer } from "./renderer";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export interface SketchSceneProps {
  /** The tall wrapper CinematicHero sizes; its scroll distance drives the drawing. */
  wrapperRef: RefObject<HTMLElement | null>;
  /** Fed with raw scroll progress (0–1), for the text to read. */
  progress: MotionValue<number>;
}

/** Share of the remaining distance covered per 60fps frame: a little weight, no lag. */
const DAMPING = 0.14;
const POINTER_DAMPING = 0.07;

/**
 * The homepage's scroll-driven line drawing. Scroll position, smoothed by
 * Lenis and eased again here, is the only thing that moves it: scrolling up
 * un-draws it. Frames are only drawn while something is changing.
 *
 * Like the video it replaced, GSAP only reads the scroll position. The section
 * is held by CSS `position: sticky`; GSAP pinning moves DOM nodes React owns
 * and crashes route changes.
 */
export function SketchScene({ wrapperRef, progress }: SketchSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;
    const renderer = createSketchRenderer(canvas, getComputedStyle(document.body).fontFamily);
    if (!renderer) return;

    // Reduced motion: no scroll track (see CinematicHero), so show the
    // finished hall with its light on, as a still.
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = { scroll: reducedMotion ? 1 : 0, x: 0, y: 0 };
    const current = { ...target };
    let frame = 0;
    let lastFrameAt = 0;
    const draw = () =>
      renderer.draw(journeyView(current.scroll, canvas.clientWidth, canvas.clientHeight, current.x, current.y));

    const tick = (now: number) => {
      const frames = Math.min((now - lastFrameAt) / (1000 / 60), 6);
      lastFrameAt = now;
      const ease = (from: number, to: number, damping: number) =>
        Math.abs(to - from) < 0.0002 ? to : from + (to - from) * (1 - (1 - damping) ** frames);
      current.scroll = ease(current.scroll, target.scroll, DAMPING);
      current.x = ease(current.x, target.x, POINTER_DAMPING);
      current.y = ease(current.y, target.y, POINTER_DAMPING);
      draw();
      const settled = current.scroll === target.scroll && current.x === target.x && current.y === target.y;
      frame = settled ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (frame) return;
      lastFrameAt = performance.now();
      frame = requestAnimationFrame(tick);
    };

    // Resizing clears a canvas, so redraw straight away rather than flash.
    const fit = () => {
      renderer.resize(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio || 1);
      draw();
    };
    // Now, not on the observer's first call, so the drawing is there from the start.
    fit();
    const resizeObserver = new ResizeObserver(fit);
    resizeObserver.observe(canvas);

    const follow = (self: ScrollTrigger) => {
      progress.set(self.progress);
      target.scroll = self.progress;
      wake();
    };
    const trigger = reducedMotion
      ? null
      : ScrollTrigger.create({
          trigger: wrapper,
          start: "top top",
          end: "bottom bottom",
          invalidateOnRefresh: true,
          onUpdate: follow,
          onRefresh: follow,
        });

    // Pointer depth: a mouse or trackpad only, and never needed to follow the page.
    const hasPointer = !reducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const onPointerMove = (event: PointerEvent) => {
      target.x = (event.clientX / window.innerWidth) * 2 - 1;
      target.y = (event.clientY / window.innerHeight) * 2 - 1;
      wake();
    };
    if (hasPointer) window.addEventListener("pointermove", onPointerMove, { passive: true });

    // The sheet's lettering needs the site font; redraw once it has loaded.
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (!cancelled) wake();
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      trigger?.kill();
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [wrapperRef, progress]);

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}
