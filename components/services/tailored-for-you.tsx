import Image from "next/image";
import Link from "next/link";
import { RevealOnScroll } from "@/components/ui/reveal-on-scroll";
import { fraunces } from "@/lib/fonts";

/** A breathing space mid-page: one large photo running off the screen's left edge, with the text overlapping it. */
export function TailoredForYou() {
  return (
    <section aria-labelledby="tailored-title" className="overflow-x-clip bg-[var(--charcoal)]">
      <RevealOnScroll className="mx-auto grid max-w-7xl items-center gap-12 px-6 pb-24 sm:px-10 sm:pb-32 lg:grid-cols-12 lg:gap-0">
        <div
          data-reveal=""
          className="reveal-start -ml-6 sm:-ml-10 lg:col-span-9 lg:col-start-1 lg:row-start-1 lg:ml-[calc(50%-50vw)] lg:w-[calc(100%+50vw-50%)] lg:max-w-none"
        >
          <div className="photo-frame relative aspect-[4/3] overflow-hidden bg-[var(--graphite)] lg:aspect-[16/9]">
            <div className="photo-drift absolute inset-0">
              <Image
                src="/images/projects/visualization/karnal-stone-concept.jpg"
                alt="Stone residence concept in Karnal, with deep balconies and a timber-lined roof"
                fill
                sizes="(min-width: 1024px) 75vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>

        <div className="relative lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:bg-[var(--charcoal)] lg:py-14 lg:pl-14">
          <h2
            id="tailored-title"
            className={`${fraunces.className} text-balance text-3xl font-light leading-[1.12] tracking-tight text-[var(--ivory)] sm:text-4xl lg:text-5xl`}
          >
            Designed For Every Way Of <em>Living.</em>
          </h2>
          <p className="mt-6 max-w-md text-pretty leading-relaxed text-[var(--ivory-70)]">
            No two clients live the same way, so no two homes should look the same either. Whichever service brings
            you to us, the process is shaped around how you actually live, not a template we repeat.
          </p>
          <Link
            href="/projects"
            className="mt-8 inline-flex min-h-11 items-center text-sm text-[var(--ivory)] underline decoration-[var(--ivory-20)] underline-offset-8 transition-colors duration-200 hover:text-[var(--gold)] hover:decoration-[var(--gold)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--gold)]"
          >
            Projects
          </Link>
        </div>
      </RevealOnScroll>
    </section>
  );
}
