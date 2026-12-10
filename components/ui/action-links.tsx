import Link from "next/link";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--gold)]";

export interface ActionLinksProps {
  /** The quieter second link. Use the navbar's own label for that page. */
  secondary: { href: string; label: string };
  className?: string;
}

/**
 * The closing call to action on Home, Projects and Services. Labels match the
 * navbar, so each destination has one name across the site.
 */
export function ActionLinks({ secondary, className = "flex" }: ActionLinksProps) {
  return (
    <div className={`mt-8 flex-wrap items-center gap-x-8 gap-y-4 ${className}`}>
      <Link
        href="/contact"
        className={`inline-flex min-h-12 items-center rounded-full bg-[var(--ivory)] px-7 text-[11px] uppercase tracking-[0.25em] text-[var(--charcoal)] transition-[background-color,scale] duration-200 hover:bg-[var(--gold)] active:scale-[0.97] ${FOCUS}`}
      >
        Contact Us
      </Link>
      <Link
        href={secondary.href}
        className={`inline-flex min-h-12 items-center text-[11px] uppercase tracking-[0.25em] text-[var(--ivory-90)] underline decoration-[var(--ivory-20)] underline-offset-8 transition-colors duration-200 hover:text-[var(--gold)] hover:decoration-[var(--gold)] ${FOCUS}`}
      >
        {secondary.label}
      </Link>
    </div>
  );
}
