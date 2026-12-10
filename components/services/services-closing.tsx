"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { ActionLinks } from "@/components/ui/action-links";
import { fraunces } from "@/lib/fonts";
import { onScrollFrame } from "@/lib/scroll-frame";
import styles from "./services-closing.module.css";

/** The end of /services: a doorway opens onto a finished house, then the closing line arrives and stays. */
export function ServicesClosing() {
  const wrapperRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const stage = stageRef.current;
    if (!wrapper || !stage || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return onScrollFrame(() => {
      const { top, height } = wrapper.getBoundingClientRect();
      // Starts opening while the section is still sliding into view.
      const lead = window.innerHeight * 0.5;
      const progress = (lead - top) / (lead + height - window.innerHeight);
      stage.style.setProperty("--p", Math.min(1, Math.max(0, progress)).toFixed(4));
    });
  }, []);

  return (
    <section
      ref={wrapperRef}
      aria-labelledby="closing-title"
      className="relative h-[180svh] bg-[var(--charcoal)] motion-reduce:h-dvh"
    >
      <div ref={stageRef} className={`${styles.stage} sticky top-0 h-dvh overflow-clip`}>
        <div className={`${styles.photo} absolute inset-0`}>
          <div className={`${styles.image} absolute inset-0`}>
            <Image
              src="/images/projects/architecture/residence-kaithal.jpg"
              alt="Residence at Kaithal, with stone and timber volumes and a planted forecourt"
              fill
              sizes="100vw"
              className="object-cover"
              style={{ objectPosition: "46% 50%" }}
            />
          </div>
        </div>

        <div
          aria-hidden="true"
          className={`${styles.words} pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(23,22,20,0.94)_0%,rgba(23,22,20,0.82)_45%,rgba(23,22,20,0)_85%)] wide:bg-[linear-gradient(90deg,rgba(23,22,20,0.94)_0%,rgba(23,22,20,0.82)_38%,rgba(23,22,20,0)_72%)]`}
        />
        <div
          className={`${styles.words} relative mx-auto flex h-full max-w-7xl flex-col items-start justify-end px-6 pb-12 sm:px-10 wide:justify-center wide:pb-0 wide:pt-16`}
        >
          <h2
            id="closing-title"
            className={`${fraunces.className} max-w-xl text-balance text-4xl font-light leading-[1.05] tracking-tight text-[var(--ivory)] sm:text-5xl lg:text-6xl`}
          >
            Design That Goes Beyond <em>Function.</em>
          </h2>
          <p className="mt-6 max-w-md text-pretty text-sm leading-relaxed text-[var(--ivory-90)] sm:text-base">
            At Morphic Spaces, we believe great design is not simply about creating beautiful spaces. It is about
            understanding how a space will be lived, experienced and remembered. We bring architecture, interiors,
            materials, light and visualization together to create environments that are purposeful, expressive and
            uniquely yours.
          </p>
          <ActionLinks secondary={{ href: "/projects", label: "Projects" }} />
        </div>
      </div>
    </section>
  );
}
