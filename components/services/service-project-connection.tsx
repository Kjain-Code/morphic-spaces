import { ProjectCard } from "@/components/projects/project-card";
import { PROJECTS } from "@/components/projects/project-data";
import { RevealOnScroll } from "@/components/ui/reveal-on-scroll";
import { fraunces } from "@/lib/fonts";

/** Three real projects, one per core discipline, hung at different heights. */
const FEATURED = [
  { id: "147p-panchkula", ratio: 1289 / 1221, layout: "lg:col-span-5" },
  { id: "panchkula-duplex-interior", ratio: 1536 / 1024, layout: "lg:col-span-6 lg:col-start-7 lg:mt-48" },
  { id: "96-20-gurugram", ratio: 1920 / 1080, layout: "lg:col-span-7 lg:col-start-2 lg:mt-4" },
];

export function ServiceProjectConnection() {
  return (
    <section aria-labelledby="craft-title" className="bg-[var(--graphite)]">
      <RevealOnScroll className="mx-auto max-w-7xl px-6 py-24 sm:px-10 sm:py-32">
        <h2
          id="craft-title"
          className={`${fraunces.className} max-w-2xl text-balance text-4xl font-light leading-[1.05] tracking-tight text-[var(--ivory)] sm:text-5xl lg:text-6xl`}
        >
          Design Becomes Real Through <em>Craft.</em>
        </h2>
        <div className="mt-14 grid gap-x-10 gap-y-16 lg:mt-20 lg:grid-cols-12">
          {FEATURED.map(({ id, ratio, layout }) => {
            const project = PROJECTS.find((candidate) => candidate.id === id);
            return project ? (
              <ProjectCard
                key={id}
                project={project}
                place="services"
                ratio={ratio}
                sizes="(min-width: 1024px) 50vw, 100vw"
                className={layout}
              />
            ) : null;
          })}
        </div>
      </RevealOnScroll>
    </section>
  );
}
