"use client";

import { useEffect, useRef, type CSSProperties, type FocusEvent } from "react";
import { WALK } from "@/components/projects/featured-projects";
import { ProjectCard } from "@/components/projects/project-card";
import type { Project } from "@/components/projects/project-data";
import { fraunces } from "@/lib/fonts";
import { onScrollFrame } from "@/lib/scroll-frame";

/** Must match the `walk` variant in globals.css. */
const WALK_QUERY =
  "(min-width: 1024px) and (min-aspect-ratio: 17/20) and (prefers-reduced-motion: no-preference)";

/** Pixels the row travels sideways for each pixel scrolled. */
const SPEED = 1.15;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Selected projects, walked past sideways while you scroll down, like a
 * gallery wall. On phones, portrait screens and with reduced motion it is a
 * normal grid.
 */
export function ProjectWalk({ projects }: { projects: Project[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);

  const items = WALK.flatMap((item) => {
    const project = projects.find((candidate) => candidate.id === item.id);
    return project ? [{ ...item, project }] : [];
  });

  useEffect(() => {
    const section = sectionRef.current;
    const row = rowRef.current;
    if (!section || !row || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const walkQuery = window.matchMedia(WALK_QUERY);
    const cards = Array.from(row.querySelectorAll<HTMLElement>("[data-reveal]"));
    let travel = 0;

    const update = () => {
      const { innerWidth, innerHeight } = window;
      if (travel > 0) {
        const scrolled = -section.getBoundingClientRect().top * SPEED;
        row.style.transform = `translate3d(${-clamp(scrolled, 0, travel)}px, 0, 0)`;
      }
      // Read every position before changing any style.
      const rects = cards.map((card) => card.getBoundingClientRect());
      cards.forEach((card, i) => {
        const { left, top, width, height } = rects[i];
        const reveal = travel > 0 ? (0.98 - left / innerWidth) / 0.42 : (0.95 - top / innerHeight) / 0.5;
        const drift =
          travel > 0
            ? (left + width / 2 - innerWidth / 2) / ((innerWidth + width) / 2)
            : (top + height / 2 - innerHeight / 2) / ((innerHeight + height) / 2);
        card.style.setProperty("--reveal", clamp(reveal, 0, 1).toFixed(4));
        card.style.setProperty("--drift", clamp(drift, -1, 1).toFixed(4));
      });
    };

    // The section is exactly tall enough for the row to pass once.
    const measure = () => {
      travel = walkQuery.matches ? Math.max(0, row.scrollWidth - window.innerWidth) : 0;
      section.style.height = travel > 0 ? `${travel / SPEED + window.innerHeight}px` : "";
      if (travel === 0) row.style.transform = "";
      update();
    };
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(row);
    window.addEventListener("resize", measure);
    const stopFollowing = onScrollFrame(update);

    return () => {
      stopFollowing();
      resizeObserver.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  /** In the walk, tabbing to a card scrolls the page to where that card is in view. */
  const showFocusedCard = (event: FocusEvent<HTMLDivElement>) => {
    const section = sectionRef.current;
    const card = event.target.closest<HTMLElement>("[data-reveal]");
    if (!section || !card || !event.target.matches(":focus-visible")) return;
    if (!window.matchMedia(WALK_QUERY).matches) return;
    const offset = card.offsetLeft + card.offsetWidth / 2 - window.innerWidth / 2;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + Math.max(0, offset) / SPEED, behavior: "instant" });
  };

  return (
    <section ref={sectionRef} aria-labelledby="walk-title" className="relative bg-[var(--charcoal)]">
      {/* overflow-clip, not hidden: a hidden box can still be scrolled sideways by keyboard focus. */}
      <div className="walk:sticky walk:top-0 walk:h-dvh walk:overflow-clip">
        <div
          ref={rowRef}
          onFocus={showFocusedCard}
          className="relative mx-auto grid max-w-7xl gap-x-10 gap-y-16 px-6 py-24 sm:grid-cols-2 sm:px-10 walk:mx-0 walk:flex walk:h-full walk:w-max walk:max-w-none walk:gap-[6vw] walk:px-[8vw] walk:pb-8 walk:pt-28 walk:will-change-transform"
        >
          <header className="sm:col-span-2 walk:flex walk:w-[30vw] walk:flex-col walk:justify-center">
            <h2
              id="walk-title"
              className={`${fraunces.className} text-4xl font-light uppercase leading-none tracking-tight text-[var(--ivory)] sm:text-5xl lg:text-6xl`}
            >
              Selected Work
            </h2>
            <p className="mt-6 max-w-sm text-pretty leading-relaxed text-[var(--ivory-70)] lg:text-lg">
              A curated selection of work shaped through architecture, interior design, materiality and detail.
            </p>
          </header>

          {items.map(({ project, ratio, height, hang }, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              place="walk"
              ratio={ratio}
              sizes={`(min-width: 1024px) ${Math.round(height * ratio)}vh, (min-width: 640px) 50vw, 100vw`}
              className={`[--drift-x:0%] [--drift-y:4%] walk:w-[calc(var(--photo-height)*var(--photo-ratio))] walk:shrink-0 walk:[--drift-x:5%] walk:[--drift-y:0%] ${
                hang === "high" ? "walk:self-start" : "walk:self-end"
              } ${index % 2 ? "max-sm:ml-[14%]" : "max-sm:mr-[6%]"}`}
              style={{ "--photo-height": `${height}svh`, "--photo-ratio": ratio } as CSSProperties}
            />
          ))}

          <div className="sm:col-span-2 walk:flex walk:w-[34vw] walk:flex-col walk:justify-center">
            <h2
              className={`${fraunces.className} text-3xl font-light leading-tight tracking-tight text-[var(--ivory)] sm:text-4xl lg:text-5xl`}
            >
              Our Perspective
            </h2>
            <p className="mt-5 max-w-sm text-pretty leading-relaxed text-[var(--ivory-70)] lg:text-lg">
              Every project begins with a way of seeing.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
