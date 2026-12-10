"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/**
 * Sitewide smooth scrolling, wired into GSAP's ticker so ScrollTrigger (used
 * by the cinematic hero's video scrubbing) and Lenis share one animation
 * loop and one source of truth for scroll position — no competing scroll
 * systems. Mount once, at the root layout, above everything.
 *
 * Because this lives in the root layout, it never unmounts across a
 * client-side route change (Link navigation) — only the page content below
 * it swaps out. Lenis's own scroll position is a separate, persistent piece
 * of state on top of the browser's, so without the effect below, navigating
 * to a new page kept whatever scroll position the previous page was left
 * at: the new page would render already scrolled down instead of starting
 * at the top, and even a plain `window.scrollTo(0, 0)` gets smoothed back
 * away by Lenis's own render loop, since Lenis doesn't know the page under
 * it just changed. A full browser reload (F5 / the reload button) already
 * lands at the top correctly — see the scroll-restoration script in
 * app/layout.tsx — this effect closes the one gap that script can't reach:
 * in-app navigation between pages.
 */
type WheelInterceptor = (deltaY: number, event: WheelEvent | TouchEvent) => boolean;

let activeLenis: Lenis | null = null;
let wheelInterceptor: WheelInterceptor | null = null;

/**
 * Lets one part of a page take over the wheel for a while (the Services
 * opening pages from photo to photo). Return true to say "handled": Lenis
 * then ignores that event. Returns a function that hands the wheel back.
 */
export function interceptWheel(fn: WheelInterceptor): () => void {
  wheelInterceptor = fn;
  return () => {
    if (wheelInterceptor === fn) wheelInterceptor = null;
  };
}

/** Even start and finish, so a glide reads as one slide rather than a jump. */
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Glides the page to `y` through Lenis, so the two never fight. */
export function glideTo(y: number, seconds: number, onComplete: () => void) {
  if (activeLenis) {
    activeLenis.scrollTo(y, { duration: seconds, easing: easeInOutCubic, lock: true, force: true, onComplete });
  } else {
    window.scrollTo({ top: y, behavior: "smooth" });
    window.setTimeout(onComplete, seconds * 1000);
  }
}

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const pathname = usePathname();
  const isFirstRender = useRef(true);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 0.7,
      easing: (t: number) => Math.min(1, 1.001 - 2 ** (-10 * t)),
      smoothWheel: true,
      virtualScroll: ({ deltaY, event }) => !wheelInterceptor?.(deltaY, event),
    });
    lenisRef.current = lenis;
    activeLenis = lenis;

    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
      activeLenis = null;
    };
  }, []);

  useEffect(() => {
    // Skip the very first run — that's the initial page load, which the
    // beforeInteractive script in app/layout.tsx already puts at the top.
    // Only actual route changes after that need this.
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    lenisRef.current?.scrollTo(0, { immediate: true });
    window.scrollTo(0, 0);
    // Recalculates every ScrollTrigger's start/end positions against the
    // newly mounted page's layout, rather than leaving stale measurements
    // from whichever page was showing a moment ago.
    const rafId = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(rafId);
  }, [pathname]);

  return <>{children}</>;
}
