"use client";

import Image from "next/image";
import Link from "next/link";
import { addTransitionType, startTransition, useEffect, useRef, useState, ViewTransition } from "react";
import gsap from "gsap";
import type { Project } from "@/components/projects/project-data";
import { projectFacts, projectName } from "@/components/projects/project-text";
import { fraunces } from "@/lib/fonts";
import { photoName, rememberPhotoPlace, type PhotoPlace } from "@/lib/photo-transition";

const ALL = "All";

/** Marks filter changes, so only they fade the rows (not page changes). */
const FILTER = "filter-projects";

/** Long buildings that would lose their ends in a square crop, so they get a wider frame. */
const WIDE_PROJECTS = new Set([
  "96-20-gurugram",
  "kaushik-clinic-kaithal",
  "karnal-corner-concept",
  "residential-apartments-concept",
  "commercial-building-concept",
  "pg-building-concept",
]);

/** A row repeats its photos until it has at least this many, so it always spans the screen. */
const MIN_PER_ROW = 6;
/** Left alone, each row slides this many pixels a second; neighbours go opposite ways. */
const ROW_SPEED = [26, -32, 22, -36];
/** How far each row shifts sideways for every pixel the page scrolls. */
const ROW_SCROLL = [0.12, -0.2, 0.16, -0.28];
/** Fastest a fling can throw a row, in pixels a second. */
const MAX_FLING = 3200;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
/** `value` folded into [0, length). */
const mod = (value: number, length: number) => ((value % length) + length) % length;

/** Splits the projects into rows, taking turns, so each row mixes kinds of work. */
function intoRows(projects: Project[]) {
  const count = clamp(Math.round(projects.length / 6), 1, 4);
  return Array.from({ length: count }, (_, row) => projects.filter((_, i) => i % count === row));
}

/**
 * Every project, in rows of photos that slide past without end, each row its
 * own way and speed, like ccrch.com's draggable slider. Drag a row (or swipe
 * it sideways) to throw it; it coasts, then settles back into its slow slide.
 * Scrolling the page nudges the rows apart. Hovering a row slows it so a
 * photo is easy to click. Choosing a category swaps in its projects. With
 * reduced motion the rows stand still and scroll sideways like any list.
 */
export function ProjectWall({ projects }: { projects: Project[] }) {
  const wallRef = useRef<HTMLDivElement>(null);
  const [category, setCategory] = useState(ALL);

  const categories = [ALL, ...new Set(projects.map((project) => project.category))];
  const inCategory = (project: Project, name: string) => name === ALL || project.category === name;
  const shown = projects.filter((project) => inCategory(project, category));
  const rows = intoRows(shown);

  useEffect(() => {
    const wall = wallRef.current;
    if (!wall || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rows = Array.from(wall.querySelectorAll<HTMLElement>("[data-row]")).map((element, r) => ({
      element,
      track: element.querySelector<HTMLElement>("[data-track]"),
      group: element.querySelector<HTMLElement>("[data-group]"),
      width: 1,
      pos: 0,
      base: ROW_SPEED[r % ROW_SPEED.length],
      speed: ROW_SPEED[r % ROW_SPEED.length],
      scroll: ROW_SCROLL[r % ROW_SCROLL.length],
      /** This frame's sideways shift from the page's scroll. */
      shift: 0,
      hovered: false,
      /**
       * Keyboard focus: the row holds still with the focused photo on screen.
       * `m` is how far the row is slid (unwrapped), easing to `target`.
       */
      hold: null as null | { m: number; target: number },
    }));
    let running = false;

    const measure = () => {
      rows.forEach((row) => {
        row.width = Math.max(1, row.group?.offsetWidth ?? 1);
      });
    };

    // Dragging: one row at a time. A drag that moves more than a few pixels
    // is a throw, not a click.
    const drag = { row: -1, x: 0, at: 0, moved: 0, velocity: 0 };

    const tick = (_time: number, deltaMs: number) => {
      const seconds = Math.min(deltaMs, 50) / 1000;
      const { top, height } = wall.getBoundingClientRect();
      const fromMiddle = top + height / 2 - window.innerHeight / 2;
      rows.forEach((row, r) => {
        let slid: number;
        row.shift = fromMiddle * row.scroll;
        if (row.hold) {
          row.hold.m += (row.hold.target - row.hold.m) * (1 - Math.pow(0.0005, seconds));
          slid = row.hold.m;
        } else {
          if (drag.row !== r) {
            if (row.hovered) {
              // Slows to a stop under the pointer, so a photo is easy to click.
              row.speed *= Math.pow(0.02, seconds);
            } else {
              // A throw coasts, then eases back into the row's own slide.
              row.speed = row.base + (row.speed - row.base) * Math.pow(0.15, seconds);
            }
            row.pos += row.speed * seconds;
          }
          slid = mod(row.pos + row.shift, row.width);
        }
        // The real photos are the middle of three copies; the copies either side
        // are identical, so wrapping by a copy's width never shows.
        const x = -row.width - slid;
        if (row.track) row.track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      });
    };
    const run = (on: boolean) => {
      if (on === running) return;
      running = on;
      if (on) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    };

    const rowOf = (target: EventTarget | null) =>
      target instanceof Element ? rows.findIndex((row) => row.element.contains(target)) : -1;

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const r = rowOf(event.target);
      if (r < 0) return;
      drag.row = r;
      drag.x = event.clientX;
      drag.at = event.timeStamp;
      drag.moved = 0;
      drag.velocity = 0;
      release(rows[r]);
      rows[r].speed = 0;
      rows[r].element.dataset.dragging = "";
    };
    const onMove = (event: PointerEvent) => {
      if (drag.row < 0) return;
      const dx = event.clientX - drag.x;
      const dt = Math.max(1, event.timeStamp - drag.at) / 1000;
      drag.x = event.clientX;
      drag.at = event.timeStamp;
      drag.moved += Math.abs(dx);
      // Drag right and the row travels right.
      rows[drag.row].pos -= dx;
      drag.velocity = drag.velocity * 0.6 + (-dx / dt) * 0.4;
    };
    const onUp = (event: PointerEvent) => {
      if (drag.row < 0) return;
      const row = rows[drag.row];
      delete row.element.dataset.dragging;
      // A pointer that rested before letting go does not throw.
      const resting = event.timeStamp - drag.at > 90 || event.type === "pointercancel";
      row.speed = resting ? 0 : clamp(drag.velocity, -MAX_FLING, MAX_FLING);
      drag.row = -1;
    };
    const onClick = (event: MouseEvent) => {
      // Enter on a focused photo is a click too (detail 0); it always opens.
      if (event.detail === 0) return;
      if (drag.moved > 6) {
        event.preventDefault();
        event.stopPropagation();
      }
      drag.moved = 0;
    };
    // A sideways two-finger swipe on a trackpad slides the row under the
    // pointer (and never swipes the browser back a page); up and down still
    // scrolls the page.
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) * 1.2) return;
      const r = rowOf(event.target);
      if (r < 0) return;
      event.preventDefault();
      const row = rows[r];
      release(row);
      row.pos += event.deltaX;
      row.speed = clamp(event.deltaX * 20, -MAX_FLING, MAX_FLING);
    };
    const onEnter = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const r = rowOf(event.target);
      rows.forEach((row, i) => {
        row.hovered = i === r;
      });
    };
    const onLeave = () => {
      rows.forEach((row) => {
        row.hovered = false;
      });
    };
    /** Lets a held row slide on from where it stands. */
    const release = (row: (typeof rows)[number]) => {
      if (!row.hold) return;
      row.pos = row.hold.m - row.shift;
      row.hold = null;
      row.speed = 0;
    };
    const onFocus = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !target.matches(":focus-visible")) return;
      const r = rowOf(target);
      rows.forEach((row, i) => {
        if (i !== r) release(row);
      });
      if (r < 0) return;
      // Hold the row, slid just enough to show the focused photo whole.
      const row = rows[r];
      const now = row.hold ? row.hold.m : mod(row.pos + row.shift, row.width);
      const { left, width } = target.getBoundingClientRect();
      const margin = 24;
      const wanted = clamp(left, margin, Math.max(margin, window.innerWidth - margin - width));
      row.hold = { m: now, target: now + left - wanted };
    };
    const onBlur = (event: FocusEvent) => {
      const from = rowOf(event.target);
      if (from >= 0 && rowOf(event.relatedTarget) !== from) release(rows[from]);
    };

    wall.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    wall.addEventListener("click", onClick, true);
    wall.addEventListener("wheel", onWheel, { passive: false });
    wall.addEventListener("pointerover", onEnter);
    wall.addEventListener("pointerleave", onLeave);
    wall.addEventListener("focusin", onFocus);
    wall.addEventListener("focusout", onBlur);

    measure();
    // Only slides while it is on screen.
    const visibility = new IntersectionObserver(([entry]) => run(entry.isIntersecting), { rootMargin: "20% 0px" });
    visibility.observe(wall);
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(wall);

    return () => {
      run(false);
      visibility.disconnect();
      resizeObserver.disconnect();
      wall.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      wall.removeEventListener("click", onClick, true);
      wall.removeEventListener("wheel", onWheel);
      wall.removeEventListener("pointerover", onEnter);
      wall.removeEventListener("pointerleave", onLeave);
      wall.removeEventListener("focusin", onFocus);
      wall.removeEventListener("focusout", onBlur);
    };
  }, [category]);

  const choose = (name: string) =>
    startTransition(() => {
      addTransitionType(FILTER);
      setCategory(name);
    });

  return (
    <section id="gallery" aria-labelledby="wall-title" className="scroll-mt-20 overflow-x-clip bg-[var(--graphite)]">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-6 pb-16 pt-24 sm:px-10 sm:pt-32 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2
            id="wall-title"
            className={`${fraunces.className} text-5xl font-light uppercase leading-none tracking-tight text-[var(--ivory)] sm:text-6xl lg:text-7xl`}
          >
            All Projects
          </h2>
          <p className="mt-6 text-[11px] uppercase tracking-[0.28em] text-[var(--ivory-45)] motion-reduce:hidden">
            <span className="pointer-fine:hidden">Swipe a row sideways</span>
            <span className="hidden pointer-fine:inline">Drag a row to slide it</span>
          </p>
        </div>
        <div role="group" aria-label="Filter projects" className="-mx-3 flex flex-wrap lg:-mb-1.5">
          {categories.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={category === name}
              onClick={() => choose(name)}
              className={`${fraunces.className} group flex min-h-11 items-start px-3 text-xl font-light text-[var(--ivory-55)] transition-colors duration-200 hover:text-[var(--ivory)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--gold)] active:translate-y-px aria-pressed:text-[var(--ivory)] sm:text-2xl`}
            >
              <span className="border-b border-transparent pb-1 transition-colors duration-200 group-aria-pressed:border-[var(--gold)]">
                {name}
              </span>
              <span className="ml-1 text-xs tabular-nums">
                {projects.filter((project) => inCategory(project, name)).length}
              </span>
            </button>
          ))}
        </div>
      </div>
      <p role="status" className="sr-only">
        Showing {shown.length} projects
      </p>

      <ViewTransition
        key={category}
        enter={{ [FILTER]: "wall-enter", default: "none" }}
        exit={{ [FILTER]: "wall-exit", default: "none" }}
        default="none"
      >
        <div ref={wallRef} className="flex flex-col gap-[4vw] pb-28 md:gap-[2vw]">
          {rows.map((row, r) => (
            <SlideRow key={r} projects={row} row={r} category={category} />
          ))}
        </div>
      </ViewTransition>
    </section>
  );
}

function SlideRow({ projects, row, category }: { projects: Project[]; row: number; category: string }) {
  // The row's photos, repeated until there are enough to span the screen.
  const repeats = Math.ceil(MIN_PER_ROW / projects.length);
  const group = Array.from({ length: repeats }, () => projects).flat();

  return (
    <div
      data-row=""
      className="motion-safe:cursor-grab motion-safe:overflow-clip motion-safe:touch-pan-y motion-safe:select-none motion-safe:data-[dragging]:cursor-grabbing motion-reduce:overflow-x-auto"
    >
      {/* Three copies of the row side by side, the real one in the middle; sliding
          one copy's width loops without a seam. */}
      <div data-track="" className="flex w-max will-change-transform">
        {[0, 1, 2].map((copy) => (
          <div
            key={copy}
            data-group={copy === 1 ? "" : undefined}
            aria-hidden={copy !== 1 || undefined}
            className={`flex shrink-0 gap-[4vw] pr-[4vw] md:gap-[2vw] md:pr-[2vw] ${copy !== 1 ? "motion-reduce:hidden" : ""}`}
          >
            {group.map((project, i) => {
              const slot = copy * group.length + i;
              // Only the first of each project is for keyboards and screen readers.
              const repeat = copy !== 1 || i >= projects.length;
              return (
                <SlidePhoto
                  key={slot}
                  project={project}
                  place={`wall-${category.toLowerCase()}-${row}-${slot}`}
                  repeat={repeat}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function SlidePhoto({ project, place, repeat }: { project: Project; place: PhotoPlace; repeat: boolean }) {
  const wide = WIDE_PROJECTS.has(project.id);
  return (
    <article aria-hidden={repeat || undefined} className="shrink-0">
      <Link
        href={`/projects/${project.id}`}
        tabIndex={repeat ? -1 : undefined}
        draggable={false}
        onClick={() => rememberPhotoPlace(place)}
        className="group relative block overflow-hidden rounded-[clamp(14px,2.2vw,36px)] outline-none after:pointer-events-none after:absolute after:inset-0 after:z-10 after:rounded-[inherit] after:opacity-0 after:ring-2 after:ring-inset after:ring-[var(--gold)] focus-visible:after:opacity-100"
      >
        <ViewTransition name={photoName(place, project.id)} share="project-photo" default="none">
          <div
            className="relative h-[44vw] overflow-hidden bg-[var(--charcoal)] md:h-[min(26vw,58svh)]"
            style={{ aspectRatio: wide ? 3 / 2 : 1 }}
          >
            <Image
              src={project.image}
              alt={`${projectName(project)}, ${project.category.toLowerCase()} project`}
              fill
              draggable={false}
              sizes={wide ? "(min-width: 768px) 40vw, 66vw" : "(min-width: 768px) 27vw, 44vw"}
              className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:hoverable:group-hover:scale-[1.05]"
            />
          </div>
        </ViewTransition>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-[linear-gradient(0deg,rgba(23,22,20,0.82)_0%,rgba(23,22,20,0)_100%)] p-4 pt-16 sm:p-6 sm:pt-20">
          <h3
            className={`${fraunces.className} text-base font-light leading-tight text-[var(--ivory)] sm:text-xl lg:text-2xl`}
          >
            {projectName(project)}
          </h3>
          <p className="mt-1 hidden text-xs text-[var(--ivory-70)] sm:block sm:text-sm">{projectFacts(project)}</p>
        </div>
      </Link>
    </article>
  );
}
