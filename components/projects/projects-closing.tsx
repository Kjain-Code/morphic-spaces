import Image from "next/image";
import { ActionLinks } from "@/components/ui/action-links";
import { RevealOnScroll } from "@/components/ui/reveal-on-scroll";
import { fraunces } from "@/lib/fonts";

/** The end of /projects: one last photo, the studio's closing line, and what to do next. */
export function ProjectsClosing() {
  return (
    <section className="bg-[var(--charcoal)]">
      <RevealOnScroll className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-24 sm:px-10 sm:py-32 lg:grid-cols-12 lg:gap-0">
        <div data-reveal="" className="reveal-start lg:col-span-8 lg:col-start-5 lg:row-start-1">
          <div className="photo-frame relative aspect-[4/3] overflow-hidden bg-[var(--graphite)] lg:aspect-[16/10]">
            <div className="photo-drift absolute inset-0">
              <Image
                src="/images/projects/visualization/karnal-modern-concept.jpg"
                alt="Modern residence concept in Karnal, with a timber lattice and glazed entrance"
                fill
                sizes="(min-width: 1024px) 60vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>

        {/* Overlaps the photo on large screens, on its own solid panel. */}
        <div className="relative lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:bg-[var(--charcoal)] lg:py-14 lg:pr-14">
          <h2
            className={`${fraunces.className} text-balance text-3xl font-light leading-[1.12] tracking-tight text-[var(--ivory)] sm:text-4xl lg:text-5xl`}
          >
            Design Is Not Just Built. It Is <em>Experienced.</em>
          </h2>
          <p className="mt-6 max-w-md text-pretty leading-relaxed text-[var(--ivory-70)]">
            At Morphic Spaces, we approach every project as an opportunity to create environments that feel
            purposeful, distinctive and enduring.
          </p>
          <ActionLinks secondary={{ href: "/services", label: "Services" }} />
        </div>
      </RevealOnScroll>
    </section>
  );
}
