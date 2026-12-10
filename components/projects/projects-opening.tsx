"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, ViewTransition } from "react";
import type { Project } from "@/components/projects/project-data";
import { projectFacts, projectName } from "@/components/projects/project-text";
import { fraunces } from "@/lib/fonts";
import { photoName, rememberPhotoPlace } from "@/lib/photo-transition";
import { onScrollFrame } from "@/lib/scroll-frame";
import { usePointerDrift } from "@/lib/use-pointer-drift";
import styles from "./projects-opening.module.css";

/**
 * The top of /projects. The headline starts beside the house and slides
 * behind it as you scroll, while the camera moves in and the house takes over
 * the screen with its label: the first piece of the collection.
 *
 * The house cut-out is drawn by hand around the Residence at Banur image
 * (`.house` in the CSS module), so a different photo needs a new outline.
 */
export function ProjectsOpening({ project }: { project: Project }) {
  const wrapperRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  usePointerDrift(stageRef);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const stage = stageRef.current;
    if (!wrapper || !stage || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return onScrollFrame(() => {
      const { top, height } = wrapper.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -top / (height - window.innerHeight)));
      stage.style.setProperty("--p", progress.toFixed(4));
    });
  }, []);

  return (
    <section ref={wrapperRef} className="relative h-[270svh] bg-[var(--charcoal)] motion-reduce:h-dvh">
      <div ref={stageRef} className={`${styles.stage} sticky top-0 h-dvh overflow-clip`}>
        <ViewTransition name={photoName("opening", project.id)} share="project-photo" default="none">
          <div className={styles.plane}>
            <Image
              src={project.image}
              alt={`${projectName(project)}, ${project.category.toLowerCase()} project, at dusk`}
              fill
              sizes="(min-aspect-ratio: 17/20) 120vw, 230vw"
              loading="eager"
              fetchPriority="high"
              // In the first frame, not just after it: this photo is the page's opening.
              decoding="sync"
            />
            <div aria-hidden="true" className={`${styles.melt} absolute inset-0`} />
            <div aria-hidden="true" className={`${styles.edge} absolute inset-0`} />
          </div>
        </ViewTransition>

        <h1
          className={`${fraunces.className} ${styles.headline} font-light uppercase leading-[0.96] tracking-tight text-[var(--ivory)]`}
        >
          Built With{" "}
          <br />
          Character.
        </h1>

        <div aria-hidden="true" className={`${styles.plane} ${styles.house} pointer-events-none`}>
          <Image
            src={project.image}
            alt=""
            fill
            sizes="(min-aspect-ratio: 17/20) 120vw, 230vw"
            loading="eager"
            fetchPriority="high"
            decoding="sync"
          />
        </div>

        <div
          aria-hidden="true"
          className={`${styles.label} pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(60%_100%_at_0%_100%,rgba(23,22,20,0.9)_0%,rgba(23,22,20,0)_100%)]`}
        />
        <div className={`${styles.label} absolute inset-x-0 bottom-0 mx-auto max-w-7xl px-6 pb-8 sm:px-10 lg:pb-12`}>
          <Link
            href={`/projects/${project.id}`}
            onClick={() => rememberPhotoPlace("opening")}
            className="group inline-block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[var(--gold)]"
          >
            <span
              className={`${fraunces.className} block text-2xl font-light text-[var(--ivory)] transition-colors duration-200 group-hover:text-[var(--gold)] lg:text-4xl`}
            >
              {projectName(project)}
            </span>
            <span className="mt-2 block text-sm text-[var(--ivory-70)]">{projectFacts(project)}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
