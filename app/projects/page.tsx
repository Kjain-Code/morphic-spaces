import type { Metadata } from "next";
import { OPENING_PROJECT_ID } from "@/components/projects/featured-projects";
import { ProjectSpiral } from "@/components/projects/project-spiral";
import { ProjectWall } from "@/components/projects/project-wall";
import { ProjectsClosing } from "@/components/projects/projects-closing";
import { ProjectsOpening } from "@/components/projects/projects-opening";
import { Footer } from "@/components/layout/footer";
import { PROJECTS } from "@/components/projects/project-data";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Architecture & Interior Design Projects in Panchkula, Mohali & Karnal",
  description:
    "Residences, interiors, commercial buildings and design concepts by Morphic Spaces across Panchkula, Mohali, Banur, Karnal, Kaithal, Yamuna Nagar and Gurugram.",
  path: "/projects",
  imageAlt: "Selected Morphic Spaces residential architecture project",
});

// The collection, in order: one house up close, selected work on a turning spiral,
// then every project as a wall of photos. See docs/scroll-craft-brief.md.
const openingProject = PROJECTS.find((project) => project.id === OPENING_PROJECT_ID) ?? PROJECTS[0];

export default function ProjectsPage() {
  return (
    <main className="bg-[var(--charcoal)]">
      <ProjectsOpening project={openingProject} />
      <ProjectSpiral projects={PROJECTS} />
      <ProjectWall projects={PROJECTS} />
      <ProjectsClosing />
      <Footer />
    </main>
  );
}
