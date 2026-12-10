"use client";

import Image from "next/image";
import Link from "next/link";
import { ViewTransition, type CSSProperties } from "react";
import type { Project } from "@/components/projects/project-data";
import { projectFacts, projectName } from "@/components/projects/project-text";
import { fraunces } from "@/lib/fonts";
import { photoName, rememberPhotoPlace, type PhotoPlace } from "@/lib/photo-transition";

export interface ProjectCardProps {
  project: Project;
  /** Where this card is. Use each place once per project. See lib/photo-transition.ts. */
  place: PhotoPlace;
  /** The photo's own width ÷ height, so nothing is cropped off. */
  ratio: number;
  sizes: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * A project photo with its label. The frame opens and the photo drifts as the
 * card crosses the screen (globals.css), so it needs a parent that drives
 * that: RevealOnScroll or ProjectWalk. Opening it grows the photo into the
 * project's page.
 */
export function ProjectCard({ project, place, ratio, sizes, className = "", style }: ProjectCardProps) {
  return (
    <article data-reveal="" className={`reveal-start ${className}`} style={style}>
      <Link
        href={`/projects/${project.id}`}
        onClick={() => rememberPhotoPlace(place)}
        className="group block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[var(--gold)]"
      >
        <ViewTransition name={photoName(place, project.id)} share="project-photo" default="none">
          <div className="photo-frame relative w-full overflow-hidden bg-[var(--graphite)]" style={{ aspectRatio: ratio }}>
            <div className="photo-drift absolute inset-0">
              <Image
                src={project.image}
                alt={`${projectName(project)}, ${project.category.toLowerCase()} project`}
                fill
                sizes={sizes}
                className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.04]"
              />
            </div>
          </div>
        </ViewTransition>
        <h3
          className={`${fraunces.className} mt-5 text-xl font-light leading-tight text-[var(--ivory-90)] transition-colors duration-200 group-hover:text-[var(--gold)] lg:text-2xl`}
        >
          {projectName(project)}
        </h3>
        <p className="mt-1.5 text-sm text-[var(--ivory-55)]">{projectFacts(project)}</p>
      </Link>
    </article>
  );
}
