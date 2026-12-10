/**
 * How each service's photo arrives on /services. Each one hints at the work
 * itself. A wipe takes its progress (0–1) and the photo's size in pixels, and
 * returns a CSS clip-path covering the part of the photo to show.
 */
export type Wipe = (progress: number, width: number, height: number) => string;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Progress of one part of a wipe that starts after `delay` and takes `length`. */
const part = (progress: number, delay: number, length: number) => easeOut(clamp((progress - delay) / length));

const round = (value: number) => Math.round(value * 10) / 10;

const rect = (x: number, y: number, width: number, height: number) =>
  `M${round(x)} ${round(y)}h${round(width)}v${round(height)}h${round(-width)}z`;

const circle = (x: number, y: number, radius: number) =>
  `M${round(x - radius)} ${round(y)}a${round(radius)} ${round(radius)} 0 1 0 ${round(radius * 2)} 0a${round(radius)} ${round(radius)} 0 1 0 ${round(-radius * 2)} 0z`;

/** `M0 0` keeps the path valid while nothing is showing yet. */
const path = (shapes: string[]) => `path("M0 0${shapes.join("")}")`;

/** Columns rise from the ground at different speeds, like a street of buildings. */
const RISE_DELAYS = [0.3, 0.08, 0.2, 0, 0.36, 0.14];
const rise: Wipe = (progress, width, height) => {
  const column = width / RISE_DELAYS.length;
  return path(
    RISE_DELAYS.map((delay, i) => {
      const shown = height * part(progress, delay, 0.64);
      // Half a pixel of overlap hides the seams between columns.
      return rect(i * column - 0.5, height - shown, column + 1, shown);
    }),
  );
};

/** Opens from the middle, like a pair of doors. */
const doors: Wipe = (progress) => `inset(0 ${round((1 - easeOut(progress)) * 50)}%)`;

/** Fills in square by square, in no obvious order, the way a 3D render does. */
const TILES_ACROSS = 10;
const TILE_LENGTH = 0.16;
const tiles: Wipe = (progress, width, height) => {
  const size = width / TILES_ACROSS;
  const rows = Math.ceil(height / size);
  const shapes: string[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < TILES_ACROSS; column++) {
      // A repeatable scatter, so scrolling back undoes it in the same order.
      const scatter = ((column * 73 + row * 151 + column * row * 37) % 101) / 100;
      const shown = part(progress, scatter * (1 - TILE_LENGTH), TILE_LENGTH);
      if (shown <= 0) continue;
      const side = (size + 1) * shown;
      shapes.push(rect((column + 0.5) * size - side / 2, (row + 0.5) * size - side / 2, side, side));
    }
  }
  return path(shapes);
};

/** Circles grow up from the ground, like planting filling out. */
const PLANTS = [
  [0.16, 0.95, 0],
  [0.78, 0.9, 0.06],
  [0.46, 0.78, 0.12],
  [0.95, 0.5, 0.2],
  [0.05, 0.48, 0.24],
  [0.6, 0.3, 0.3],
  [0.22, 0.12, 0.36],
] as const;
const grow: Wipe = (progress, width, height) =>
  path(
    PLANTS.map(([x, y, delay]) =>
      circle(x * width, y * height, Math.hypot(width, height) * 0.62 * part(progress, delay, 0.64)),
    ),
  );

/** Strips unfold from the top down, like opening a set of drawings. */
const SHEETS = 6;
const unfold: Wipe = (progress, width, height) => {
  const strip = height / SHEETS;
  return path(
    Array.from({ length: SHEETS }, (_, i) =>
      rect(0, i * strip - 0.5, width, (strip + 1) * part(progress, (i / SHEETS) * 0.5, 0.5)),
    ),
  );
};

/** A straight edge moving across, as in a before-and-after. */
export const slide: Wipe = (progress) => `inset(0 ${round((1 - progress) * 100)}% 0 0)`;

/** By service slug (see lib/services-data.ts). */
const WIPES: Record<string, Wipe> = {
  architecture: rise,
  "interior-design": doors,
  visualization: tiles,
  landscape: grow,
  "design-consultancy": unfold,
  renovation: slide,
};

export function getWipe(slug: string): Wipe {
  return WIPES[slug] ?? slide;
}
