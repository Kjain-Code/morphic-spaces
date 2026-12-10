"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { getWipe, slide, type Wipe } from "@/components/services/service-wipes";
import { fraunces } from "@/lib/fonts";
import { glideTo, interceptWheel } from "@/components/providers/smooth-scroll-provider";
import { onScrollFrame } from "@/lib/scroll-frame";
import { SERVICES } from "@/lib/services-data";

interface Layer {
  src: string;
  alt: string;
  /** How it arrives. The opening photo is simply there. */
  wipe?: Wipe;
  objectPosition?: string;
}

const AFTER_PHOTO = "/images/projects/renovation/panchkula-gallery-2.jpg";

/** Back to front: the opening photo, one per service, then Renovation's "after". */
const LAYERS: Layer[] = [
  {
    src: "/images/projects/architecture/residence-arora-panchkula.jpg",
    alt: "Arora Residence in Panchkula, lit up at dusk",
    objectPosition: "42% 50%",
  },
  ...SERVICES.map((service) => ({
    src: service.heroImage,
    alt: `${service.title} by Morphic Spaces`,
    wipe: getWipe(service.slug),
  })),
  { src: AFTER_PHOTO, alt: "The same residence, completed", wipe: slide, objectPosition: "60% 40%" },
];

const LAST = LAYERS.length - 1;
const RENOVATION = SERVICES.findIndex((service) => service.slug === "renovation") + 1;

/** Seconds a photo takes to arrive when its name is hovered in the list. */
const PREVIEW_SECONDS = 0.9;

/** How far through Renovation its "after" photo has fully arrived. */
const AFTER_STOP = 0.85;

/** Seconds one wheel step takes to glide to the next photo. */
const PAGE_SECONDS = 1.1;
/** Extra seconds for each further photo a hard flick skips through. */
const EXTRA_PAGE_SECONDS = 0.22;
/** The most photos one flick can move. */
const MAX_PAGES = 6;
/**
 * How long the start of a flick is weighed. A glide starts so gently that
 * stretching it to a further photo within this time is never seen.
 */
const WEIGH_MS = 180;
/** Wheel travel in that time for one photo, and for each one more. */
const ONE_PAGE_PUSH = 250;
const MORE_PAGE_PUSH = 160;
/** Wheel events still arriving this soon after a glide are the same flick. */
const SETTLE_MS = 150;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * The opening of /services. The text scrolls past a photo that stays put, and
 * each service's photo arrives in its own way (see service-wipes.ts). Scroll
 * drives every change, so scrolling back undoes it. Hovering a name in the
 * opening list previews that service's photo.
 *
 * All the text is ordinary page content. In portrait, the photo sticks to the
 * top of the screen with the text below it. With reduced motion, photos
 * simply swap.
 */
export function ServiceStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const panelsRef = useRef<HTMLDivElement>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const edgeRef = useRef<HTMLSpanElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  /** Layer being previewed from the list, or 0 for none. */
  const previewRef = useRef(0);
  const startPreviewRef = useRef<() => void>(() => {});

  useEffect(() => {
    const stage = stageRef.current;
    const panels = panelsRef.current;
    if (!stage || !panels) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const landscape = window.matchMedia("(min-aspect-ratio: 17/20)");
    const sections = Array.from(panels.children) as HTMLElement[];
    /** How far each layer has arrived: from scrolling, and from the list. */
    const scrolled = LAYERS.map(() => 0);
    const previewed = LAYERS.map(() => 0);
    let previewFrame = 0;
    let lastFrameAt = 0;

    const paint = () => {
      const { clientWidth: width, clientHeight: height } = stage;
      const shown = LAYERS.map((_, i) => (i === 0 ? 1 : Math.max(scrolled[i], previewed[i])));

      LAYERS.forEach(({ wipe }, i) => {
        const layer = layerRefs.current[i];
        if (!layer) return;
        // Skip anything that hasn't arrived, or is completely covered.
        const covered = shown.some((value, j) => j > i && value >= 1);
        const visible = shown[i] > 0 && !covered;
        layer.style.visibility = visible ? "visible" : "hidden";
        if (!visible) return;

        if (reducedMotion) {
          layer.style.opacity = shown[i] >= 0.5 ? "1" : "0";
          return;
        }
        layer.style.clipPath = wipe && shown[i] < 1 ? wipe(shown[i], width, height) : "none";
        // Settles as it arrives, then eases forward as the next one covers it.
        const photo = layer.firstElementChild as HTMLElement | null;
        const next = i < LAST ? shown[i + 1] : 0;
        if (photo) photo.style.transform = `scale(${(1.12 - 0.12 * shown[i] + 0.05 * next).toFixed(4)})`;
      });

      const after = shown[LAST];
      if (edgeRef.current) {
        edgeRef.current.style.transform = `translateX(${((after - 1) * 100).toFixed(2)}%)`;
        edgeRef.current.style.opacity = !reducedMotion && after > 0 && after < 1 ? "1" : "0";
      }
      if (labelsRef.current) {
        labelsRef.current.style.opacity = String(clamp((shown[RENOVATION] - 0.85) / 0.15));
        labelsRef.current.style.setProperty("--after", after.toFixed(3));
      }
    };

    const update = () => {
      const { innerHeight } = window;
      // The part of the screen the text is read in, and its middle.
      const span = landscape.matches ? innerHeight : innerHeight - stage.clientHeight;
      const readingLine = innerHeight - span / 2;
      const rects = sections.map((section) => section.getBoundingClientRect());
      const middles = rects.map(({ top, height }) => top + Math.min(height, span) / 2);

      // In landscape the wheel glides from photo to photo, so each one slides
      // in across the whole glide. Elsewhere it starts and ends early, so each
      // photo holds still while it is read about.
      const paged = landscape.matches && !reducedMotion;
      for (let i = 1; i < sections.length; i++) {
        const travelled = (readingLine - middles[i - 1]) / (middles[i] - middles[i - 1]);
        scrolled[i] = paged ? clamp(travelled) : clamp((travelled - 0.2) / 0.6);
      }
      const renovation = rects[RENOVATION];
      const through = (readingLine - middles[RENOVATION]) / Math.max(1, renovation.height - Math.min(renovation.height, span));
      scrolled[LAST] = renovation.height > span ? (paged ? clamp(through / AFTER_STOP) : clamp((through - 0.12) / 0.68)) : 0;
      paint();
    };

    const stepPreview = (now: number) => {
      const step = reducedMotion ? 1 : (now - lastFrameAt) / 1000 / PREVIEW_SECONDS;
      lastFrameAt = now;
      let moving = false;
      previewed.forEach((value, i) => {
        const target = i > 0 && i === previewRef.current ? 1 : 0;
        previewed[i] = value < target ? Math.min(target, value + step) : Math.max(target, value - step);
        if (previewed[i] !== target) moving = true;
      });
      paint();
      previewFrame = moving ? requestAnimationFrame(stepPreview) : 0;
    };
    startPreviewRef.current = () => {
      if (previewFrame) return;
      lastFrameAt = performance.now();
      previewFrame = requestAnimationFrame(stepPreview);
    };

    const stopFollowing = onScrollFrame(update);

    // In landscape, one flick of the wheel goes straight to the next photo
    // and its text (and Renovation gets one more stop, for its "after").
    // Touch, keys and the scrollbar still scroll freely.
    const stops = () => {
      const { innerHeight, scrollY } = window;
      const at = sections.map((section) => {
        const { top, height } = section.getBoundingClientRect();
        return { top: top + scrollY, height };
      });
      const list = at.map(({ top, height }) => top + Math.min(height, innerHeight) / 2 - innerHeight / 2);
      const renovation = at[RENOVATION];
      if (renovation.height > innerHeight) list.push(renovation.top + AFTER_STOP * (renovation.height - innerHeight));
      return list.map((y) => Math.max(0, Math.round(y)));
    };
    let glideEndsAt = 0;
    let quietAt = 0;
    let lastWheelAt = 0;
    let lastSize = 0;
    let streamFrom = 0;
    /** The flick now gliding: where it set off, which way, how hard. */
    let flick: { at: number; from: number; direction: 1 | -1; push: number; pages: number } | null = null;

    const glide = (list: number[], pages: number) => {
      if (!flick) return;
      const index = Math.min(list.length - 1, Math.max(0, flick.from + (pages - 1) * flick.direction));
      const seconds = PAGE_SECONDS + EXTRA_PAGE_SECONDS * (Math.abs(index - flick.from));
      flick.pages = pages;
      glideEndsAt = performance.now() + seconds * 1000 + 400;
      glideTo(list[index], seconds, () => {
        glideEndsAt = 0;
        flick = null;
        quietAt = performance.now() + SETTLE_MS;
      });
    };

    const stopPaging = interceptWheel((deltaY, event) => {
      if (reducedMotion || !landscape.matches || !(event instanceof WheelEvent) || event.ctrlKey) return false;
      const now = performance.now();
      const size = Math.abs(deltaY);
      // A pause, or a push harder than the last event, is a new flick; a
      // fading run of events is the trackpad's own momentum.
      // A swipe that keeps going (not a dying tail) counts again after a beat.
      const gap = now - lastWheelAt;
      if (gap > 160) streamFrom = now;
      const steady = size >= 3 && now - Math.max(streamFrom, quietAt) > 450;
      const fresh = gap > 160 || size > lastSize * 1.25 + 1 || steady;
      lastWheelAt = now;
      lastSize = size;

      const y = window.scrollY;
      const list = stops();
      const first = list[0];
      const last = list[list.length - 1];
      if (y < first - 2 || y > last + 2) return false;

      // Never stay locked if a glide somehow doesn't report back.
      if (glideEndsAt && now > glideEndsAt) {
        glideEndsAt = 0;
        flick = null;
      }
      if (glideEndsAt) {
        event.preventDefault();
        // The harder the start of the flick, the more photos it moves.
        if (flick && gap < 160 && Math.sign(deltaY) === flick.direction && now - flick.at < WEIGH_MS) {
          flick.push += size;
          const pages = Math.min(MAX_PAGES, 1 + Math.max(0, Math.floor((flick.push - ONE_PAGE_PUSH) / MORE_PAGE_PUSH) + 1));
          if (pages > flick.pages) glide(list, pages);
        }
        return true;
      }
      if (now < quietAt || !fresh) {
        event.preventDefault();
        return true;
      }
      if (size < 1) return false;
      const direction = deltaY > 0 ? 1 : -1;
      const from = direction > 0 ? list.findIndex((stop) => stop > y + 2) : list.findLastIndex((stop) => stop < y - 2);
      // Past the last stop, or above the first: the page scrolls on as normal.
      if (from === -1 || (direction > 0 && y >= last - 2)) return false;
      event.preventDefault();
      flick = { at: now, from, direction, push: size, pages: 0 };
      glide(list, 1);
      return true;
    });
    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(stage);

    return () => {
      stopFollowing();
      stopPaging();
      resizeObserver.disconnect();
      cancelAnimationFrame(previewFrame);
      startPreviewRef.current = () => {};
    };
  }, []);

  const preview = (layer: number) => {
    previewRef.current = layer;
    startPreviewRef.current();
  };

  return (
    <section className="relative bg-[var(--charcoal)] wide:grid wide:grid-cols-[minmax(0,3.6fr)_minmax(0,8.4fr)]">
      <div
        ref={stageRef}
        className="sticky top-0 z-10 h-[44svh] overflow-clip bg-[var(--graphite)] wide:order-2 wide:h-dvh wide:self-start"
      >
        {LAYERS.map(({ src, alt, objectPosition }, i) => (
          <div
            key={src}
            ref={(element) => {
              layerRefs.current[i] = element;
            }}
            className={`absolute inset-0 motion-reduce:transition-opacity motion-reduce:duration-200 ${i > 0 ? "invisible" : ""}`}
          >
            <div className="absolute inset-0">
              <Image
                src={src}
                alt={alt}
                fill
                sizes="(min-aspect-ratio: 17/20) 67vw, 100vw"
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "low"}
                decoding={i === 0 ? "sync" : "async"}
                className="object-cover"
                style={{ objectPosition }}
              />
            </div>
          </div>
        ))}

        {/* Melts the photo into the text side in landscape. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 hidden w-1/4 bg-[linear-gradient(90deg,var(--charcoal)_0%,rgba(23,22,20,0)_100%)] wide:block"
        />
        <span
          ref={edgeRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 border-r-2 border-[var(--ivory)] opacity-0"
        />
        <div
          ref={labelsRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-between bg-[linear-gradient(0deg,rgba(23,22,20,0.75)_0%,rgba(23,22,20,0)_100%)] px-6 pb-5 pt-16 text-sm text-[var(--ivory)] opacity-0 sm:px-10 wide:pb-8"
        >
          <span className="[opacity:calc(0.45+var(--after,0)*0.55)]">After</span>
          <span className="[opacity:calc(1-var(--after,0)*0.55)]">Before</span>
        </div>
      </div>

      <div ref={panelsRef} className="wide:order-1">
        <header className="flex min-h-[56svh] flex-col justify-center px-6 py-12 sm:px-10 wide:min-h-svh wide:py-28 wide:pl-[clamp(2.5rem,3.2vw,4.5rem)] wide:pr-4">
          <h1
            className={`${fraunces.className} text-4xl font-light uppercase leading-none tracking-tight text-[var(--ivory)] sm:text-5xl xl:text-6xl wide:text-[length:clamp(2.25rem,3.1vw,3.5rem)] xl:wide:text-[length:clamp(2.25rem,3.1vw,3.5rem)]`}
          >
            Designing With Intent. Shaping Experiences.
          </h1>
          <p className="mt-6 max-w-md text-pretty leading-relaxed text-[var(--ivory-70)]">
            At Morphic Spaces, we approach every project as an opportunity to create something distinctive, purposeful
            and timeless. From architecture and interiors to visualization and landscape, we integrate design
            thinking, functionality and material expression to create work that is both refined and enduring.
          </p>
          <nav aria-label="Our services" className="mt-8">
            <ul className="grid max-w-md grid-cols-2 gap-x-6">
              {SERVICES.map((service, i) => (
                <li key={service.slug} className="border-t border-[var(--ivory-10)]">
                  <a
                    href={`#${service.slug}`}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") preview(i + 1);
                    }}
                    onPointerLeave={() => preview(0)}
                    onFocus={(event) => {
                      if (event.currentTarget.matches(":focus-visible")) preview(i + 1);
                    }}
                    onBlur={() => preview(0)}
                    className="flex min-h-11 items-center text-sm text-[var(--ivory-90)] transition-colors duration-200 hover:text-[var(--gold)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--gold)] sm:text-base"
                  >
                    {service.shortTitle}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </header>

        {SERVICES.map((service, i) => (
          <article
            key={service.slug}
            id={service.slug}
            aria-labelledby={`${service.slug}-title`}
            className={`scroll-mt-[44svh] wide:scroll-mt-0 ${
              // Renovation stays longer, for its before-and-after.
              i + 1 === RENOVATION ? "min-h-[110svh] wide:min-h-[165svh]" : "min-h-[60svh] wide:min-h-[78svh]"
            }`}
          >
            <div
              className={`flex min-h-[56svh] flex-col justify-center px-6 py-10 sm:px-10 wide:pl-[clamp(2.5rem,3.2vw,4.5rem)] wide:pr-4 ${
                i + 1 === RENOVATION ? "sticky top-[44svh] wide:top-0 wide:min-h-svh wide:pt-28" : "wide:min-h-[78svh]"
              }`}
            >
              <h2
                id={`${service.slug}-title`}
                className={`${fraunces.className} text-balance text-3xl font-light leading-[1.08] tracking-tight text-[var(--ivory)] sm:text-4xl xl:text-5xl`}
              >
                {service.title}
              </h2>
              <p className="mt-5 max-w-md text-pretty text-lg leading-snug text-[var(--ivory-90)] xl:text-xl">
                {service.tagline}
              </p>
              <p className="mt-5 max-w-md text-pretty leading-relaxed text-[var(--ivory-70)]">{service.description}</p>
              <Link
                href={`/services/${service.slug}`}
                className="mt-8 inline-flex min-h-11 w-fit items-center text-sm text-[var(--ivory)] underline decoration-[var(--ivory-20)] underline-offset-8 transition-colors duration-200 hover:text-[var(--gold)] hover:decoration-[var(--gold)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--gold)]"
              >
                Explore {service.shortTitle}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
