"use client";

import Image from "next/image";
import { useEffect, useRef, type PointerEvent } from "react";
import styles from "./before-after.module.css";

interface BeforeAfterProps {
  before: string;
  after: string;
  beforeAlt: string;
  afterAlt: string;
  sizes: string;
  className?: string;
}

/** Where the line starts: half of each photo. */
const START = 50;

/** When the line has to jump (the pointer comes back, a tap, a key), it glides there this fast. */
const CATCH_UP_MS = 140;

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Two photos of one view with a line between them: under construction on its
 * left, finished on its right. The line follows the mouse exactly, or a finger
 * dragged sideways, and stays where it was left until the pointer comes back.
 * Arrow keys move it too. The construction photo has been warped to line up
 * with the finished one (see public/images/services/approach).
 */
export function BeforeAfter({ before, after, beforeAlt, afterAlt, sizes, className = "" }: BeforeAfterProps) {
  const beforeRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLSpanElement>(null);
  const beforeLabelRef = useRef<HTMLSpanElement>(null);
  const afterLabelRef = useRef<HTMLSpanElement>(null);
  const rangeRef = useRef<HTMLInputElement>(null);

  const shown = useRef(START);
  const target = useRef(START);
  const glide = useRef<{ from: number; start: number } | null>(null);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  /** Draws the line at `split` (0–100), straight onto the elements: no re-render. */
  const paint = (split: number) => {
    shown.current = split;
    beforeRef.current?.style.setProperty("clip-path", `inset(0 ${(100 - split).toFixed(3)}% 0 0)`);
    trackRef.current?.style.setProperty("transform", `translateX(${split.toFixed(3)}%)`);
    // A label fades once the line leaves its photo too little room.
    beforeLabelRef.current?.style.setProperty("opacity", clamp((split - 30) / 10).toFixed(2));
    afterLabelRef.current?.style.setProperty("opacity", clamp((70 - split) / 10).toFixed(2));
    if (rangeRef.current) rangeRef.current.value = String(Math.round(split));
  };

  const draw = (now: number) => {
    frame.current = 0;
    let split = target.current;
    const g = glide.current;
    if (g) {
      const t = (now - g.start) / CATCH_UP_MS;
      if (t < 1) {
        split = g.from + (target.current - g.from) * easeOut(Math.max(0, t));
        frame.current = requestAnimationFrame(draw);
      } else {
        glide.current = null;
      }
    }
    paint(split);
  };

  const aim = (split: number, jump: boolean) => {
    target.current = clamp(split, 0, 100);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (jump && !reduced && Math.abs(target.current - shown.current) > 1.5) {
      glide.current = { from: shown.current, start: performance.now() };
    }
    if (!frame.current) frame.current = requestAnimationFrame(draw);
  };

  // A finger resting on the photo to scroll the page must not move the line:
  // touch moves it only once the finger drags sideways (the browser keeps
  // vertical drags for scrolling, see touch-action in the CSS).
  const touchStarted = useRef(false);

  const fromPointer = (event: PointerEvent<HTMLDivElement>, jump: boolean) => {
    if (event.pointerType === "touch") {
      if (jump) {
        touchStarted.current = true;
        return;
      }
      jump = touchStarted.current;
      touchStarted.current = false;
    }
    const { left, width } = event.currentTarget.getBoundingClientRect();
    if (width > 0) aim(((event.clientX - left) / width) * 100, jump);
  };

  return (
    <div
      className={`${styles.frame} ${className}`}
      onPointerEnter={(event) => fromPointer(event, true)}
      onPointerDown={(event) => fromPointer(event, true)}
      onPointerMove={(event) => fromPointer(event, false)}
    >
      <Image src={after} alt={afterAlt} fill sizes={sizes} draggable={false} />
      <div ref={beforeRef} className={styles.before} style={{ clipPath: `inset(0 ${100 - START}% 0 0)` }}>
        <Image src={before} alt={beforeAlt} fill sizes={sizes} draggable={false} />
      </div>

      <span ref={beforeLabelRef} aria-hidden="true" className={`${styles.label} ${styles.labelBefore}`}>
        Under Construction
      </span>
      <span ref={afterLabelRef} aria-hidden="true" className={`${styles.label} ${styles.labelAfter}`}>
        Final Result
      </span>

      <span
        ref={trackRef}
        aria-hidden="true"
        className={styles.track}
        style={{ transform: `translateX(${START}%)` }}
      >
        <span className={styles.line}>
          <span className={styles.handle}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </span>
      </span>

      <input
        ref={rangeRef}
        type="range"
        min={0}
        max={100}
        defaultValue={START}
        aria-label="Compare under construction with the final result"
        className="sr-only"
        onChange={(event) => aim(Number(event.target.value), true)}
      />
    </div>
  );
}
