"use client";

import { Fragment, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, type MotionValue } from "motion/react";
import { ActionLinks } from "@/components/ui/action-links";
import { fraunces } from "@/lib/fonts";
import { STAGE_CONTENT, type StagePosition } from "@/lib/stage-content";

export interface StageContentProps {
  progress: MotionValue<number>;
}

/** The beat showing at the given progress, or -1 in the gaps between beats. */
function resolveActiveIndex(latest: number): number {
  return STAGE_CONTENT.findIndex((beat, index) => {
    const isLast = index === STAGE_CONTENT.length - 1;
    return latest >= beat.start && (isLast || latest < beat.end);
  });
}

/** Landscape: where each beat's text sits. Portrait: always below the drawing. */
const POSITION_CLASSES: Record<StagePosition, string> = {
  "bottom-left": "wide:pb-12 lg:wide:pb-16",
  "bottom-right": "wide:items-end wide:pb-12 wide:text-right lg:wide:pb-16",
  "top-left": "wide:justify-start wide:pb-0 wide:pt-24 lg:wide:pt-36",
  "top-right": "wide:items-end wide:justify-start wide:pb-0 wide:pt-24 wide:text-right lg:wide:pt-36",
  "center-left": "wide:justify-center wide:pb-0",
  "center-right": "wide:items-end wide:justify-center wide:pb-0 wide:text-right",
};

/** Where the dark patch behind each beat's text is centred (landscape only). */
const SCRIM_ORIGIN: Record<StagePosition, string> = {
  "bottom-left": "0% 100%",
  "bottom-right": "100% 100%",
  "top-left": "0% 24%",
  "top-right": "100% 24%",
  "center-left": "0% 50%",
  "center-right": "100% 50%",
};

const EASE = [0.22, 1, 0.36, 1] as const;

const PROJECTS_LINK = { href: "/projects", label: "Projects" };

/**
 * The studio's own story over the drawing, in four beats (see
 * lib/stage-content.ts). The copy and where it sits both change per beat.
 *
 * Each beat carries its own position classes and is absolutely stacked, so
 * text that is still fading out keeps its place while the next beat fades in.
 */
export function StageContent({ progress }: StageContentProps) {
  const [activeStage, setActiveStage] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  useMotionValueEvent(progress, "change", (latest) => {
    const stage = resolveActiveIndex(latest);
    setActiveStage((prev) => (prev === stage ? prev : stage));
  });

  const content = STAGE_CONTENT[activeStage];
  const isRight = content?.position.endsWith("right");

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <AnimatePresence initial={false}>
        {content && (
          <motion.div
            key={activeStage}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="absolute inset-0"
          >
            {/* Darkens only the area behind the text, so lines never cut through it. */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(to_top,var(--charcoal)_22%,rgba(23,22,20,0.82)_42%,transparent_62%)] wide:hidden"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 hidden wide:block"
              style={{
                background: `radial-gradient(62% 78% at ${SCRIM_ORIGIN[content.position]}, rgba(23,22,20,0.94) 0%, rgba(23,22,20,0.78) 48%, rgba(23,22,20,0) 100%)`,
              }}
            />

            <motion.div
              initial={prefersReducedMotion ? false : { y: 10 }}
              animate={{ y: 0 }}
              exit={prefersReducedMotion ? undefined : { y: -10 }}
              transition={{ duration: 0.5, ease: EASE }}
              className={`relative mx-auto flex h-full w-full max-w-7xl flex-col items-start justify-end px-6 pb-10 sm:px-10 sm:pb-14 ${POSITION_CLASSES[content.position]}`}
            >
              <div className="max-w-2xl">
                {activeStage === 0 ? (
                  // The opening beat is the page's one H1 (it's what renders
                  // on load, and what crawlers see): brand + headline in a
                  // single heading.
                  <h1>
                    <span className="mb-5 block text-[11px] uppercase tracking-[0.4em] text-[var(--ivory-70)]">
                      {content.label}
                      <span className="sr-only">: </span>
                    </span>
                    <StageHeadline lines={content.headlineLines} />
                  </h1>
                ) : (
                  <h2>
                    <StageHeadline lines={content.headlineLines} />
                  </h2>
                )}
                <p
                  className={`mt-5 max-w-md text-pretty text-sm leading-relaxed text-[var(--ivory-70)] sm:text-base lg:mt-6 lg:text-lg ${isRight ? "wide:ml-auto" : ""}`}
                >
                  {content.supportingText}
                </p>
                {activeStage === STAGE_CONTENT.length - 1 && (
                  <ActionLinks secondary={PROJECTS_LINK} className="pointer-events-auto flex" />
                )}
                {/* With reduced motion only this beat is shown, so it carries the links too. */}
                {activeStage === 0 && (
                  <ActionLinks secondary={PROJECTS_LINK} className="pointer-events-auto hidden motion-reduce:flex" />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The large editorial headline of a beat: a block span so it can sit inside either an h1 or an h2. */
function StageHeadline({ lines }: { lines: string[] }) {
  return (
    <span
      className={`${fraunces.className} block text-4xl font-light uppercase leading-none tracking-tight text-[var(--ivory)] sm:text-5xl lg:text-6xl`}
    >
      {lines.map((line, index) => (
        <Fragment key={line}>
          {index > 0 && <br />}
          {index > 0 && " "}
          {line}
        </Fragment>
      ))}
    </span>
  );
}
