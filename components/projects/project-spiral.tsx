"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { WALK } from "@/components/projects/featured-projects";
import { glideTo } from "@/components/providers/smooth-scroll-provider";
import { rememberPhotoPlace } from "@/lib/photo-transition";
import { ProjectCard } from "@/components/projects/project-card";
import type { Project } from "@/components/projects/project-data";
import { projectFacts, projectName } from "@/components/projects/project-text";
import { fraunces } from "@/lib/fonts";

/** Photos in one turn of the spiral. */
const PER_TURN = 8;
/** Degrees between neighbouring photos. */
const STEP = 360 / PER_TURN;
/** A photo's height ÷ width. */
const TALL = 4 / 3;
/** Left alone, the spiral turns this many photos a second. */
const IDLE_SPEED = 0.16;
/** Dragging this many photo widths turns it one photo. */
const DRAG_PER_PHOTO = 1.1;
/** Fastest a fling can spin it, in photos a second. */
const MAX_FLING = 5;
/** The camera's distance, in photo widths. */
const PERSPECTIVE = 7;

interface Tile {
  project: Project;
  image: string;
  /** Which of the project's photos this is (0 = its main one). */
  photo: number;
}

/** Folds `value` into [-half, half) of a loop `length` long. */
const wrap = (value: number, length: number) => {
  const half = length / 2;
  return ((((value + half) % length) + length) % length) - half;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Where one photo sits on the spiral, `k` places from the front. */
function place(k: number, count: number, width: number) {
  const radius = (PER_TURN * width * 1.14) / (2 * Math.PI);
  const pitch = (width * TALL * 1.12) / PER_TURN;
  const angle = k * STEP;
  const facing = Math.cos((angle * Math.PI) / 180);
  // The two ends of the loop fade, so photos come and go without a jump.
  const fade = clamp((count / 2 - Math.abs(k)) / 1.6, 0, 1);
  return { angle, facing, fade, y: k * pitch, radius };
}

/**
 * "Selected Work": the selected projects' photos wound round a spiral that
 * loops without end. Drag it (or swipe sideways) to turn it; let go and it
 * coasts, then settles back into a slow turn of its own. Scrolling just
 * scrolls the page past it. The photo at the front is named beside it.
 * Tabbing to a photo turns it to the front. With reduced motion it is a
 * plain grid of projects.
 */
export function ProjectSpiral({ projects }: { projects: Project[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const helixRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef<(HTMLDivElement | null)[]>([]);
  const faceRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shadeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const leaderRef = useRef<HTMLDivElement>(null);
  const perspectiveRef = useRef<HTMLDivElement>(null);
  /** Keyboard focus: the photo to hold at the front, or -1. */
  const holdRef = useRef<(index: number) => void>(() => {});
  const [front, setFront] = useState(0);

  const selected = WALK.flatMap((item) => {
    const project = projects.find((candidate) => candidate.id === item.id);
    return project ? [{ ...item, project }] : [];
  });

  // Every selected project's photos, dealt out in turn: all the main photos
  // first, then each project's second photo, and so on.
  const photoSets = selected.map(({ project }) => [project.image, ...(project.gallery ?? [])]);
  const tiles: Tile[] = [];
  for (let photo = 0; photo < Math.max(...photoSets.map((set) => set.length)); photo++) {
    photoSets.forEach((set, i) => {
      if (set[photo]) tiles.push({ project: selected[i].project, image: set[photo], photo });
    });
  }
  const count = tiles.length;

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const helix = helixRef.current;
    const surface = perspectiveRef.current;
    if (!section || !stage || !helix || !surface) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    /** `turn`: how many photos it has turned. `speed`: photos a second. */
    const state = { turn: 0, speed: IDLE_SPEED, idle: IDLE_SPEED, held: -1 };
    const links = tileRefs.current.map((tile) => tile?.querySelector("a") ?? null);
    let width = 150;
    let shown = -1;
    let running = false;

    const measure = () => {
      const { clientWidth: w, clientHeight: h } = stage;
      width = w > h ? clamp(Math.min(w * 0.09, h * 0.145), 100, 180) : clamp(Math.min(w * 0.22, h * 0.11), 76, 140);
      surface.style.perspective = `${width * PERSPECTIVE}px`;
      helix.style.setProperty("--tile-w", `${width}px`);
    };

    const render = () => {
      let nearest = 0;
      let nearestDistance = Infinity;
      tiles.forEach((_, i) => {
        const k = wrap(i - state.turn, count);
        const { angle, facing, fade, y, radius } = place(k, count, width);
        const tile = tileRefs.current[i];
        const face = faceRefs.current[i];
        const shade = shadeRefs.current[i];
        if (!tile || !face || !shade) return;
        tile.style.transform = `translate3d(-50%, -50%, 0) translateY(${y.toFixed(1)}px) rotateY(${angle.toFixed(2)}deg) translateZ(${radius.toFixed(1)}px)`;
        face.style.opacity = fade.toFixed(3);
        // Seen from behind, a photo is just a dark card; from the side, dimmer.
        shade.style.opacity = (facing > 0 ? (1 - facing) * 0.7 : 0.94).toFixed(3);
        const inView = facing > 0.3 && fade > 0.6;
        tile.style.pointerEvents = inView ? "auto" : "none";
        // Only photos you can see take keyboard focus, so tabbing never
        // reaches one round the back.
        const link = links[i];
        if (link) link.tabIndex = inView || i === state.held ? 0 : -1;
        const distance = Math.abs(k);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = i;
        }
      });
      if (nearest !== shown) {
        shown = nearest;
        setFront(nearest);
      }
      // The caption sits clear of the spiral, its line reaching back to the front photo.
      if (leaderRef.current) {
        const perspective = width * PERSPECTIVE;
        const radius = (PER_TURN * width * 1.14) / (2 * Math.PI);
        const edge = (width / 2) * (perspective / (perspective - radius));
        leaderRef.current.style.setProperty("--edge", `${edge.toFixed(1)}px`);
        leaderRef.current.style.setProperty("--clear", `${(width * 1.85).toFixed(1)}px`);
      }
    };

    // Dragging. A drag that moves more than a few pixels is a turn, not a click.
    const drag = { on: false, x: 0, at: 0, moved: 0, velocity: 0 };
    const photosPerPixel = () => 1 / (width * DRAG_PER_PHOTO);

    const tick = (_time: number, deltaMs: number) => {
      const seconds = Math.min(deltaMs, 50) / 1000;
      if (drag.on) {
        // The pointer moves it; nothing else does.
      } else if (state.held >= 0) {
        // A photo with keyboard focus turns to the front and waits there.
        const k = wrap(state.held - state.turn, count);
        state.turn += k * (1 - Math.pow(0.002, seconds));
        state.speed = 0;
      } else {
        // A fling coasts, then eases back into the slow turn.
        state.speed = state.idle + (state.speed - state.idle) * Math.pow(0.08, seconds);
        state.turn += state.speed * seconds;
      }
      render();
    };
    const run = (on: boolean) => {
      if (on === running) return;
      running = on;
      if (on) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    };

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      drag.on = true;
      drag.x = event.clientX;
      drag.at = event.timeStamp;
      drag.moved = 0;
      drag.velocity = 0;
      state.speed = 0;
      surface.dataset.dragging = "";
    };
    const onMove = (event: PointerEvent) => {
      if (!drag.on) return;
      const dx = event.clientX - drag.x;
      const dt = Math.max(1, event.timeStamp - drag.at) / 1000;
      drag.x = event.clientX;
      drag.at = event.timeStamp;
      drag.moved += Math.abs(dx);
      // Drag right and the photos travel right.
      const photos = -dx * photosPerPixel();
      state.turn += photos;
      drag.velocity = drag.velocity * 0.6 + (photos / dt) * 0.4;
    };
    const onUp = (event: PointerEvent) => {
      if (!drag.on) return;
      drag.on = false;
      delete surface.dataset.dragging;
      // A pointer that rested before letting go does not fling.
      const resting = event.timeStamp - drag.at > 90;
      state.speed = resting || event.type === "pointercancel" ? 0 : clamp(drag.velocity, -MAX_FLING, MAX_FLING);
      // It carries on turning whichever way you last sent it.
      if (Math.abs(drag.velocity) > 0.3) state.idle = Math.sign(drag.velocity) * IDLE_SPEED;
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
    // A sideways two-finger swipe on a trackpad turns it too; up and down still scrolls the page.
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) * 1.2) return;
      event.preventDefault();
      state.turn += event.deltaX * photosPerPixel();
      state.speed = clamp(event.deltaX * photosPerPixel() * 30, -MAX_FLING, MAX_FLING);
      if (Math.abs(event.deltaX) > 2) state.idle = Math.sign(event.deltaX) * IDLE_SPEED;
    };
    surface.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    surface.addEventListener("click", onClick, true);
    surface.addEventListener("wheel", onWheel, { passive: false });

    holdRef.current = (index: number) => {
      state.held = index;
      if (index < 0) return;
      // Tabbed in with the spiral half off screen: bring it fully in.
      const { top, bottom } = section.getBoundingClientRect();
      if (top > 1) glideTo(window.scrollY + top, 0.6, () => {});
      else if (bottom < window.innerHeight - 1) glideTo(window.scrollY + bottom - window.innerHeight, 0.6, () => {});
    };

    measure();
    render();
    // Only turns while it is on screen.
    const visibility = new IntersectionObserver(([entry]) => run(entry.isIntersecting));
    visibility.observe(section);
    const resizeObserver = new ResizeObserver(() => {
      measure();
      render();
    });
    resizeObserver.observe(stage);

    return () => {
      run(false);
      visibility.disconnect();
      resizeObserver.disconnect();
      surface.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      surface.removeEventListener("click", onClick, true);
      surface.removeEventListener("wheel", onWheel);
      holdRef.current = () => {};
    };
    // `tiles` is rebuilt each render from the same props; the effect only needs to run once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = tiles[front]?.project;
  const currentNumber = selected.findIndex(({ project }) => project.id === current?.id) + 1;

  return (
    <section ref={sectionRef} aria-labelledby="spiral-title" className="relative bg-[var(--charcoal)]">
      {/* Moving: the spiral. */}
      <div className="hidden h-dvh min-h-[34rem] overflow-clip motion-safe:block">
        <div ref={stageRef} className="relative h-full w-full">
          <header className="absolute left-6 right-6 top-24 z-10 max-w-sm sm:left-10 wide:left-[8vw] wide:top-1/2 wide:-translate-y-1/2">
            <h2
              id="spiral-title"
              className={`${fraunces.className} text-4xl font-light uppercase leading-none tracking-tight text-[var(--ivory)] sm:text-5xl lg:text-6xl`}
            >
              Selected Work
            </h2>
            <p className="mt-5 text-pretty text-sm leading-relaxed text-[var(--ivory-70)] max-w-xs wide:max-w-none lg:text-base">
              A curated selection of work shaped through architecture, interior design, materiality and detail.
            </p>
            <p className="mt-8 hidden text-pretty text-sm leading-relaxed text-[var(--ivory-55)] wide:block">
              <span className={`${fraunces.className} block text-xl font-light text-[var(--ivory-90)]`}>
                Our Perspective
              </span>
              Every project begins with a way of seeing.
            </p>
            <p className="mt-6 text-[11px] uppercase tracking-[0.28em] text-[var(--ivory-45)] wide:mt-8">
              <span className="pointer-fine:hidden">Swipe sideways to turn</span>
              <span className="hidden pointer-fine:inline">Drag to turn</span>
            </p>
          </header>

          <div
            ref={perspectiveRef}
            className="absolute inset-0 top-[10%] cursor-grab touch-pan-y select-none [perspective:1050px] data-[dragging]:cursor-grabbing wide:top-0"
            style={{ perspectiveOrigin: "50% 50%" }}
          >
            <div
              ref={helixRef}
              className="absolute left-1/2 top-1/2 [--tile-w:150px] [transform-style:preserve-3d] [transform:rotateX(-7deg)] wide:left-[56%]"
            >
              {tiles.map(({ project, image, photo }, i) => {
                const k = wrap(i, count);
                const { angle, facing, fade, y, radius } = place(k, count, 150);
                return (
                  <div
                    key={image}
                    ref={(element) => {
                      tileRefs.current[i] = element;
                    }}
                    className="absolute left-0 top-0 w-[var(--tile-w)] [transform-style:preserve-3d] will-change-transform"
                    style={{
                      transform: `translate3d(-50%, -50%, 0) translateY(${y}px) rotateY(${angle}deg) translateZ(${radius}px)`,
                      pointerEvents: facing > 0.3 && fade > 0.6 ? "auto" : "none",
                    }}
                  >
                    <div
                      ref={(element) => {
                        faceRefs.current[i] = element;
                      }}
                      style={{ opacity: fade }}
                    >
                      <Link
                        href={`/projects/${project.id}`}
                        aria-label={`${projectName(project)}${photo ? `, photo ${photo + 1}` : ""}`}
                        onFocus={(event) => {
                          if (event.currentTarget.matches(":focus-visible")) holdRef.current(i);
                        }}
                        onBlur={() => holdRef.current(-1)}
                        // Not "wall": the project page would grow its photo out of a wall photo off screen.
                        onClick={() => rememberPhotoPlace("walk")}
                        draggable={false}
                        className="group relative block overflow-hidden bg-[var(--graphite)] outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--gold)]"
                        style={{ aspectRatio: `1 / ${TALL}` }}
                      >
                        <Image
                          src={image}
                          alt=""
                          fill
                          sizes="200px"
                          draggable={false}
                          className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                        />
                        <div
                          ref={(element) => {
                            shadeRefs.current[i] = element;
                          }}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-[#24221f]"
                          style={{ opacity: facing > 0 ? (1 - facing) * 0.7 : 0.94 }}
                        />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* The front photo, named, with a line back to it. */}
          {current && (
            <div
              ref={leaderRef}
              className="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden [--clear:240px] [--edge:86px] wide:block wide:left-[56%]"
            >
              <div className="absolute top-0 h-px bg-[var(--ivory-45)] [left:calc(var(--edge)+0.5rem)] [width:calc(var(--clear)-var(--edge)-0.5rem)]" />
              <div className="pointer-events-auto absolute top-0 w-[min(15rem,22vw)] -translate-y-1/2 border-l border-[var(--ivory-20)] pl-4 [left:calc(var(--clear)+1rem)]">
                <p className="text-[11px] uppercase tracking-[0.28em] text-[var(--gold)]">
                  {String(currentNumber).padStart(2, "0")} / {String(selected.length).padStart(2, "0")}
                </p>
                <p className={`${fraunces.className} mt-2 text-lg font-light leading-snug text-[var(--ivory)] lg:text-xl`}>
                  {projectName(current)}
                </p>
                <p className="mt-1 text-xs text-[var(--ivory-55)]">{projectFacts(current)}</p>
                <Link
                  href={`/projects/${current.id}`}
                  tabIndex={-1}
                  className="mt-3 inline-block text-xs uppercase tracking-[0.2em] text-[var(--ivory-70)] underline decoration-[var(--ivory-20)] underline-offset-4 transition-colors hover:text-[var(--gold)]"
                >
                  View project
                </Link>
              </div>
            </div>
          )}
          {current && (
            <div className="absolute bottom-10 left-6 right-6 z-10 sm:left-10 wide:hidden">
              <p className="text-[11px] uppercase tracking-[0.28em] text-[var(--gold)]">
                {String(currentNumber).padStart(2, "0")} / {String(selected.length).padStart(2, "0")}
              </p>
              <Link
                href={`/projects/${current.id}`}
                tabIndex={-1}
                className={`${fraunces.className} mt-2 block text-xl font-light leading-snug text-[var(--ivory)]`}
              >
                {projectName(current)}
              </Link>
              <p className="mt-1 text-xs text-[var(--ivory-55)]">{projectFacts(current)}</p>
            </div>
          )}
        </div>
      </div>

      {/* Reduced motion: the selected projects as a plain grid. */}
      <div className="mx-auto grid max-w-7xl gap-x-10 gap-y-16 px-6 py-24 sm:grid-cols-2 sm:px-10 motion-safe:hidden">
        <header className="sm:col-span-2">
          <h2
            className={`${fraunces.className} text-4xl font-light uppercase leading-none tracking-tight text-[var(--ivory)] sm:text-5xl lg:text-6xl`}
          >
            Selected Work
          </h2>
          <p className="mt-6 max-w-sm text-pretty leading-relaxed text-[var(--ivory-70)] lg:text-lg">
            A curated selection of work shaped through architecture, interior design, materiality and detail.
          </p>
        </header>
        {selected.map(({ project, ratio }) => (
          <ProjectCard
            key={project.id}
            project={project}
            place="walk"
            ratio={ratio}
            sizes="(min-width: 640px) 50vw, 100vw"
          />
        ))}
        <div className="sm:col-span-2">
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
    </section>
  );
}
