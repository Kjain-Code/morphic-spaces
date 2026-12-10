# Fonts

The site's fonts, kept here and loaded in `lib/fonts.ts`. They used to be
fetched from Google Fonts during every build. Google sometimes answers with
`/l/font?kit=...` links, which the Next.js 16.3.4 build can't read. It then
fails with "next/font/google queries have exactly one entry".

| File | Font | Copyright |
|---|---|---|
| `cormorant-garamond.woff2` | Cormorant Garamond | 2015 The Cormorant Project Authors (github.com/CatharsisFonts/Cormorant) |
| `fraunces.woff2`, `fraunces-italic.woff2` | Fraunces | 2020 The Fraunces Project Authors (github.com/undercasetype/Fraunces) |
| `manrope.woff2` | Manrope | 2019 The Manrope Project Authors (github.com/googlefonts/manrope) |

All are under the SIL Open Font License 1.1 (https://openfontlicense.org). The
copyright notice and a link to the licence are also inside each file.

These are Google's own files, unchanged. Each is a variable font, so one file
holds every weight. They cover Google's "latin" set: English and most Western
European text. Characters outside it, such as ₹, → or Hindi, use the visitor's
system font. For ₹ in a site font, add Google's "latin-ext" files too.
