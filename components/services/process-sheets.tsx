"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { BeforeAfter } from "@/components/services/before-after";
import { fraunces } from "@/lib/fonts";
import { onScrollFrame } from "@/lib/scroll-frame";
import { PROCESS_STEPS } from "@/lib/services-data";

/**
 * The studio's five steps as sheets that stack up as you scroll. Each new
 * sheet slides over the last, which eases back and dims underneath it. The
 * stacking itself is plain CSS (`position: sticky`), so it works without
 * JavaScript too.
 */
export function ProcessSheets() {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = Array.from(list.children) as HTMLElement[];

    return onScrollFrame(() => {
      const tops = items.map((item) => item.getBoundingClientRect().top);
      items.forEach((item, i) => {
        const sheet = item.firstElementChild as HTMLElement | null;
        if (!sheet || i === items.length - 1) return;
        // 0 while the next sheet is off screen, 1 once it has fully arrived.
        const rest = parseFloat(getComputedStyle(items[i + 1]).top);
        const covered = Math.min(1, Math.max(0, 1 - (tops[i + 1] - rest) / (window.innerHeight - rest)));
        sheet.style.transform = `scale(${(1 - covered * 0.05).toFixed(4)})`;
        sheet.style.setProperty("--covered", covered.toFixed(3));
      });
    });
  }, []);

  return (
    <section aria-labelledby="process-title" className="bg-[var(--graphite)]">
      <div className="mx-auto max-w-7xl px-6 pb-24 pt-24 sm:px-10 sm:pt-32">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <h2
            id="process-title"
            className={`${fraunces.className} text-4xl font-light leading-none tracking-tight text-[var(--ivory)] sm:text-5xl lg:col-span-6 lg:text-6xl`}
          >
            One process, start to <em>finish.</em>
          </h2>
          <p className="max-w-lg text-pretty leading-relaxed text-[var(--ivory-70)] lg:col-span-5 lg:col-start-8">
            We listen, understand and collaborate at every stage to create environments that feel authentic and
            enduring. Our process brings together creativity, functionality and precision, ensuring a seamless
            experience from the first conversation to completion.
          </p>
        </div>

        <ol ref={listRef} className="mt-14 lg:mt-20">
          {PROCESS_STEPS.map((step, i) => (
            <li
              key={step.number}
              className="sticky mb-[16svh] last:mb-0"
              // Each sheet stops a little lower, so the edges of the ones beneath still show.
              style={{ top: `calc(5.5rem + ${i * 0.6}rem)` }}
            >
              <article className="relative grid origin-top overflow-hidden border border-[var(--ivory-10)] bg-[var(--charcoal)] lg:grid-cols-12">
                {"compare" in step ? (
                  // These photos are 4:3. Capped so the sheet still fits a short laptop screen.
                  <BeforeAfter
                    before={step.compare.before}
                    after={step.compare.after}
                    beforeAlt="The house under construction, with scaffolding"
                    afterAlt="The same view of the house finished, with balconies, gate and planting"
                    sizes="(min-width: 1024px) 57rem, 100vw"
                    className="aspect-[4/3] w-full lg:col-span-9 lg:max-h-[calc(100svh-9rem)]"
                  />
                ) : (
                  // The photos' own shape: some have captions along the edge that a crop would cut off.
                  <div className="relative aspect-[1672/941] lg:col-span-9">
                    <Image
                      src={step.image}
                      alt={`${step.title}: ${step.tag}`}
                      fill
                      sizes="(min-width: 1024px) 57rem, 100vw"
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="flex min-h-[15rem] flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-3">
                  <p className={`${fraunces.className} text-4xl font-light tabular-nums text-[var(--ivory-55)] lg:text-6xl`}>
                    {Number(step.number)}
                  </p>
                  <div>
                    <h3
                      className={`${fraunces.className} text-2xl font-light tracking-tight text-[var(--ivory)] xl:text-3xl`}
                    >
                      {step.title}
                    </h3>
                    <p className="mt-4 text-pretty text-sm leading-relaxed text-[var(--ivory-70)]">
                      {step.description}
                    </p>
                  </div>
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[var(--charcoal)] [opacity:calc(var(--covered,0)*0.6)]"
                />
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
