"use client";

import { useEffect, useId, useRef, useState } from "react";
import { WHATSAPP_NUMBER } from "@/components/contact/contact-details";

const OPTION =
  "flex min-h-11 items-center rounded-sm px-4 text-sm text-[var(--ivory-90)] transition-colors duration-150 hover:bg-[var(--ivory-10)] hover:text-[var(--ivory)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--gold)]";

/**
 * The footer's phone number. Choosing it offers WhatsApp or a call, above the
 * number. Both use WHATSAPP_NUMBER, so only show that number here. It closes
 * on Escape, on a click or tap elsewhere, and when focus moves away.
 */
export function PhoneMenu({ label, className }: { label: string; className: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  return (
    <div
      ref={containerRef}
      className="relative"
      onBlur={(event) => {
        // Safari doesn't focus a clicked button, so an empty target isn't a move away.
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((open) => !open)}
        className={`${className} cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--gold)]`}
      >
        {label}
      </button>
      {isOpen && (
        <div
          id={panelId}
          // Fades in from its number. The `starting:` values are where that begins.
          className="absolute bottom-full left-0 z-20 mb-3 w-48 origin-bottom-left rounded-md border border-[var(--ivory-10)] bg-[var(--graphite)] p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] starting:opacity-0 motion-safe:starting:scale-95"
        >
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setIsOpen(false)}
            className={OPTION}
          >
            WhatsApp
          </a>
          <a href={`tel:+${WHATSAPP_NUMBER}`} onClick={() => setIsOpen(false)} className={OPTION}>
            Call
          </a>
        </div>
      )}
    </div>
  );
}
