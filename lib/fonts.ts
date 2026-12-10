import localFont from "next/font/local";

// The font files live in this project, so builds never depend on Google Fonts
// (see font-files/README.md). Next.js needs every option below written out in
// full, which is why the same character range appears three times.

/**
 * Editorial display serif and body/UI sans. app/layout.tsx puts both CSS
 * variables on <html>, and globals.css wires them into Tailwind's font-serif
 * and font-sans utilities.
 */
export const cormorant = localFont({
  src: [{ path: "./font-files/cormorant-garamond.woff2", weight: "300 600", style: "normal" }],
  variable: "--font-cormorant",
  display: "swap",
  // Sized to match in globals.css.
  adjustFontFallback: false,
  fallback: ["Cormorant Garamond Fallback"],
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});

export const manrope = localFont({
  src: [{ path: "./font-files/manrope.woff2", weight: "300 700", style: "normal" }],
  variable: "--font-manrope",
  display: "swap",
  // Sized to match in globals.css.
  adjustFontFallback: false,
  fallback: ["Manrope Fallback"],
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});

/**
 * Editorial display serif used for large, high-impact headlines — softer,
 * more sculpted letterforms than the site-wide Cormorant Garamond (see
 * app/layout.tsx / globals.css --font-serif), reads as more "designed" at
 * very large sizes. Shared here (rather than redefined per component) so
 * the Home hero and the About page's headlines pick up the exact same font
 * instance. Deliberately NOT wired into the global --font-serif variable —
 * every other page keeps Cormorant Garamond exactly as it is; components
 * opt in explicitly via `fraunces.className`.
 */
export const fraunces = localFont({
  src: [
    { path: "./font-files/fraunces.woff2", weight: "300 600", style: "normal" },
    { path: "./font-files/fraunces-italic.woff2", weight: "300 600", style: "italic" },
  ],
  variable: "--font-fraunces",
  display: "swap",
  // Sized to match in globals.css.
  adjustFontFallback: false,
  fallback: ["Fraunces Fallback"],
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});
