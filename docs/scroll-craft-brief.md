# Home, Projects and Services: design brief

December 2026. Built with the [scroll-craft](https://github.com/nateherkai/scroll-craft)
design guide (MIT). Only its method is used here. Its scroll engine is not:
the site already has Lenis and GSAP, and two scroll systems would fight.

**Self-authored, not interviewed.** The direction below comes from short chat
messages, and everything else was decided while building.

## What was asked for

- **Home:** replace the scroll video with something like
  continental-studio-delta.vercel.app, where the page draws itself as you
  scroll. Drawing only, with no real photo at the end. Keep it close to that
  flow. The house, code and copy here are Morphic's own.
- **Projects and Services:** redesign them because they looked boring. No
  sketches here: photos, animations and transitions only.
- **All Projects:** the first version, a list of names, was rejected. It is now
  a wall of photos.
- **Footer:** choosing the phone number offers WhatsApp or a call.

## Home: one continuous drawing

"It's the site where you draw a house by scrolling, then walk in and its light
comes on."

| Scroll | Feeling | What causes it |
|---|---|---|
| 0–17% | Curiosity | One gold point becomes lines, then a drawing sheet |
| 17–36% | Focus | The floor plan draws itself |
| 36–60% | Momentum | The plan tilts up; a crane builds it into the house |
| 60–80% | Quiet | No text. The door opens and the camera walks in |
| 80–100% | Warmth (**the peak**) | The gold point climbs to the chandelier and the light comes on |

- The long gap in the text before the last part is deliberate, not dead scroll.
- Gold is used only for that point and its light.
- The house is the Residence at Banur, its facade traced from the project
  image. The floor plan and the hall are **illustrative**, which is why the
  sheet says "Concept sketch" and "Not to scale" and has no dimensions.
- Code: `components/home/sketch/`. `scene.ts` is what gets drawn, `camera.ts`
  is the viewpoint, and `journey.ts` is what shows when. Text timing is in
  `lib/stage-content.ts`; its positions and the camera framing go together.

## Projects: a gallery you walk through

"It's the site where the headline walks behind the house."

1. **Opening (the peak).** The headline slides behind the Banur house as the
   camera moves in. The house is a cut-out traced by hand around that photo, so
   a new photo needs a new outline (`projects-opening.module.css`).
2. **Walk.** Seven projects pass sideways, each with the same label. On phones,
   portrait screens and with reduced motion, it is a normal grid.
3. **Wall.** All projects. Columns slide at different speeds, and filtering
   moves photos to their new places.
4. **Close.** One photo, one line, two links.

Opening a project grows its photo into the top of the project's page. That uses
React's `<ViewTransition>`; browsers without it just change page. Each copy of a
photo needs its own name: see `lib/photo-transition.ts`.

## Services: each service arrives its own way

"It's the site where the 3D render builds itself tile by tile."

| Service | How its photo arrives |
|---|---|
| Architecture | Columns rise from the ground |
| Interior Design | Opens from the middle, like doors |
| Visualization | Square by square, like a 3D render |
| Landscape | Circles grow up from the ground |
| Consultancy | Strips unfold, like a set of drawings |
| Renovation (**the peak**) | Before and after photos of the same house. It gets the most scroll room |

These are in `components/services/service-wipes.ts`. After them come the five
process steps as stacking sheets, large type that lights up as you read, one
light section, three projects, and a doorway that opens onto the closing line.

## Rules worth keeping

- Labels match the navbar ("Contact Us", "Projects", "Services").
- No scroll arrows, "01 / 06" counters or invented numbers.
- Anything that moves has a still version for reduced motion, and the text is
  always ordinary page content.
- The first photo on Projects and Services uses `decoding="sync"`. Without it,
  the page can appear for a moment without its photo.

## Open questions

- "A Panchkula Interior" and "A Panchkula Duplex, Interior" have nearly
  identical photos, and they sit close together on the wall. Are they two
  projects or one?
- For a sharper opening on large screens, we need the original Residence at
  Banur image. The current file is 1672 px wide.
- A real Banur floor plan (PDF or CAD) would let the home page draw the true
  layout.
- These are no longer used. They were kept so the old version is easy to bring
  back, and can be deleted once the new pages are approved: `video-scrubber.tsx`,
  `lib/cinematic-journey.ts`, the 14 MB hero video and its `/videos` cache rule
  in `next.config.ts`, plus the old Projects and Services sections
  (`projects-hero`, `project-filmstrip`, `projects-gallery`, `featured-project`,
  `our-perspective`, `services-hero`, `services-overview`, `services-approach`).
