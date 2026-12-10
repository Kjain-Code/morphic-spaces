import { fraunces } from "@/lib/fonts";
import { MORPHIC_APPROACH_POINTS } from "@/lib/services-data";

/**
 * The studio's four principles. The page's one light section: a hard cut from
 * dark to light, with nothing moving, so the words do the work.
 */
export function MorphicApproach() {
  return (
    <section aria-labelledby="approach-title" className="bg-[var(--ivory)] text-[var(--charcoal)]">
      <div className="mx-auto grid max-w-7xl gap-14 px-6 py-24 sm:px-10 sm:py-32 lg:grid-cols-12 lg:gap-0">
        <h2
          id="approach-title"
          className={`${fraunces.className} text-balance text-4xl font-light leading-[1.05] tracking-tight sm:text-5xl lg:sticky lg:top-32 lg:col-span-5 lg:self-start`}
        >
          Four Principles Behind Everything We <em>Shape.</em>
        </h2>
        <dl className="lg:col-span-6 lg:col-start-7">
          {MORPHIC_APPROACH_POINTS.map((point) => (
            <div key={point.title} className="border-t border-[var(--charcoal-20)] py-8 first:border-t-0 first:pt-0 lg:py-10">
              <dt className={`${fraunces.className} text-2xl font-light tracking-tight sm:text-3xl`}>{point.title}</dt>
              <dd className="mt-3 max-w-md text-pretty leading-relaxed text-[rgba(23,22,20,0.72)]">
                {point.description}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
