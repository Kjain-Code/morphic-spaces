import type { Project } from "@/components/projects/project-data";

/** The project's name as shown in lists ("147-P, Sector 26, Panchkula"). */
export function projectName(project: Project) {
  return project.title.replace(" — ", ", ");
}

/** The same three facts, in the same order, under every project. */
export function projectFacts(project: Project) {
  return `${project.category} · ${project.location} · ${project.year}`;
}
