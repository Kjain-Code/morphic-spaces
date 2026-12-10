import { RevealOnScroll } from "@/components/ui/reveal-on-scroll";
import { fraunces } from "@/lib/fonts";
import { WHAT_WE_CREATE } from "@/lib/services-data";

/** The kinds of spaces the studio designs, as large type that lights up line by line as it is read. */
export function WhatWeCreate() {
  return (
    <section aria-labelledby="create-title" className="bg-[var(--charcoal)]">
      <RevealOnScroll className="mx-auto max-w-5xl px-6 py-24 sm:px-10 sm:py-32">
        <h2
          id="create-title"
          className={`${fraunces.className} max-w-3xl text-balance text-2xl font-light leading-snug tracking-tight text-[var(--ivory)] sm:text-3xl`}
        >
          From An Idea To A Complete Spatial <em>Experience.</em>
        </h2>

        <ul className="mt-14 lg:mt-20">
          {WHAT_WE_CREATE.map((item) => (
            <li
              key={item.title}
              className="grid items-baseline gap-x-10 gap-y-4 border-t border-[var(--ivory-10)] py-7 last:border-b lg:grid-cols-12 lg:py-8"
            >
              <h3
                data-reveal="0.9 0.5"
                className={`${fraunces.className} reveal-start reveal-text w-fit text-[1.75rem] font-light leading-none tracking-tight sm:text-4xl lg:col-span-7 lg:text-5xl`}
              >
                {item.title}
              </h3>
              <p className="max-w-md text-pretty leading-relaxed text-[var(--ivory-70)] lg:col-span-5">
                {item.description}
              </p>
            </li>
          ))}
        </ul>
      </RevealOnScroll>
    </section>
  );
}
