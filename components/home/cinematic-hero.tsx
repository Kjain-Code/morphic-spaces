"use client";

import { useRef } from "react";
import { useMotionValue } from "motion/react";
import { GrainOverlay } from "@/components/about/grain-overlay";
import { SketchScene } from "@/components/home/sketch/sketch-scene";
import { StageContent } from "@/components/home/stage-content";

/**
 * The entire homepage: one continuous line drawing that scroll draws and
 * un-draws. A single point becomes a drawing sheet, a plan, a building site
 * and then a finished house; the camera walks in through its front door and
 * the light comes on (see components/home/sketch).
 *
 * The section is pinned with plain CSS `position: sticky` inside a tall
 * wrapper, not GSAP's `pin: true`: pinning had GSAP reparent the section into
 * a spacer div it created, which crashed React's unmount on a client-side
 * route change away from "/". GSAP only reads scroll progress here.
 *
 * `progress` (0–1) is shared by the drawing and the text over it, so they
 * never fall out of sync. Lenis (mounted at the root layout) smooths the
 * underlying scroll.
 */
export function CinematicHero() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const progress = useMotionValue(0);

  return (
    // The wrapper's height sets how much scrolling the journey takes. It uses
    // svh so a phone's address bar showing or hiding never changes the page
    // length mid-scroll. Reduced motion collapses it to one screen, with the
    // finished drawing as a still. That is pure CSS on purpose: React's
    // reduced-motion hook differs between server and client and would fail
    // hydration.
    <div ref={wrapperRef} className="relative h-[1100svh] bg-[var(--charcoal)] motion-reduce:h-dvh">
      <section className="sticky top-0 h-dvh w-full overflow-hidden bg-[var(--charcoal)]">
        <SketchScene wrapperRef={wrapperRef} progress={progress} />
        <GrainOverlay />
        <StageContent progress={progress} />
      </section>
    </div>
  );
}
