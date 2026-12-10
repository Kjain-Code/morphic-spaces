/**
 * Camera for the homepage sketch (see ./scene.ts and ./renderer.ts).
 *
 * World units are roughly metres: X right, Y up, Z away from the street. The
 * house's main front wall sits on Z = 0 and the ground on Y = 0.
 *
 * Everything is projected into a fixed 1672 × 941 frame and only then scaled
 * to the screen, so the framing below works at any screen size.
 */
export type Vec3 = readonly [number, number, number];

const FRAME = { w: 1672, h: 941, tallWidth: 780 } as const;

/**
 * The viewpoint of the Residence at Banur image (1672 × 941, shot front-on)
 * that the facade in scene.ts is traced from: focal length and vanishing
 * point in pixels, eye height, and distance to the main front wall.
 */
const TRACE = { f: 1448, cx: 755, cy: 690, eye: 1.64, dist: 20.7 } as const;

/** A pixel traced from that image, placed in the world on the plane Z = z. */
export function at(u: number, v: number, z: number): Vec3 {
  const depth = z + TRACE.dist;
  return [((u - TRACE.cx) * depth) / TRACE.f, TRACE.eye + ((TRACE.cy - v) * depth) / TRACE.f, z];
}

interface CameraKey {
  /** Drawing progress, 0–1 (scroll progress after `pace`). */
  p: number;
  /** Point the camera looks at. */
  target: Vec3;
  dist: number;
  /** Degrees. 0 faces the house; negative moves the camera to its right. */
  az: number;
  /** Degrees. 90 looks straight down (plan view), 0 is level. */
  el: number;
  f: number;
  /** Landscape screens: where `target` lands in the frame (text sits on the left). */
  wide: readonly [number, number];
  /** Portrait screens: zoom on top of `f` (the drawing sits above the text). */
  tallZoom: number;
}

/** Framing leaves room for each beat's text (positions in lib/stage-content.ts). */
const KEYS: CameraKey[] = [
  // Beat 1, text bottom-left: one point, then the drawing sheet.
  { p: 0, target: [3, 0, 6.45], dist: 22, az: -10, el: 90, f: 1448, wide: [1110, 380], tallZoom: 1 },
  { p: 0.09, target: [2.4, 0, 5.4], dist: 31, az: -6, el: 90, f: 1448, wide: [1090, 420], tallZoom: 1 },
  { p: 0.2, target: [1.65, 0, 4.4], dist: 43, az: 0, el: 90, f: 1448, wide: [1010, 470], tallZoom: 0.82 },
  // Beat 2, text centre-right: the plan.
  { p: 0.29, target: [1.65, 0, 5.8], dist: 30, az: 0, el: 90, f: 1448, wide: [560, 480], tallZoom: 1.05 },
  { p: 0.39, target: [1.65, 0, 6], dist: 27, az: 2, el: 90, f: 1448, wide: [540, 480], tallZoom: 1.05 },
  // Beat 3, text top-left: construction, then the finished house.
  { p: 0.48, target: [1.65, 1.8, 5.2], dist: 37, az: -18, el: 50, f: 1448, wide: [1060, 520], tallZoom: 1.1 },
  { p: 0.58, target: [1.65, 5, 4.5], dist: 40, az: -38, el: 19, f: 1448, wide: [1150, 530], tallZoom: 1.15 },
  { p: 0.66, target: [1.65, 4.8, 3.5], dist: 33, az: -22, el: 8, f: 1448, wide: [1190, 530], tallZoom: 1.3 },
  // No text: the house stands still, then we walk through the front door.
  { p: 0.73, target: [1.65, 4.5, 1], dist: 28, az: 4, el: 4, f: 1448, wide: [880, 500], tallZoom: 1.25 },
  { p: 0.775, target: [2.65, 2.1, 1.2], dist: 10, az: 2, el: 1.5, f: 1250, wide: [836, 500], tallZoom: 1.1 },
  { p: 0.8, target: [2.7, 1.8, 4], dist: 5.6, az: 0, el: 0, f: 950, wide: [836, 500], tallZoom: 1 },
  { p: 0.835, target: [2.6, 2.5, 8], dist: 6.6, az: 1, el: -3, f: 710, wide: [880, 490], tallZoom: 1 },
  // Beat 4, text bottom-left: the hall, and the light.
  { p: 0.91, target: [2.6, 2.7, 8], dist: 6.5, az: 3, el: -4, f: 690, wide: [1040, 500], tallZoom: 1 },
  { p: 1, target: [2.5, 2.6, 8], dist: 6.6, az: -2, el: -3, f: 690, wide: [1040, 500], tallZoom: 1 },
];

/**
 * Monotone cubic interpolation (Fritsch–Carlson): smooth speed through every
 * key with no overshoot, so the camera never wobbles between beats.
 */
function monotone(xs: number[], ys: number[]): (x: number) => number {
  const n = xs.length;
  const slopes = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
  const tangents = xs.map((_, i) => {
    if (i === 0) return slopes[0];
    if (i === n - 1) return slopes[n - 2];
    return slopes[i - 1] * slopes[i] <= 0 ? 0 : (slopes[i - 1] + slopes[i]) / 2;
  });
  slopes.forEach((slope, i) => {
    if (slope === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
      return;
    }
    const a = tangents[i] / slope;
    const b = tangents[i + 1] / slope;
    const length = Math.hypot(a, b);
    if (length > 3) {
      tangents[i] = ((3 * a) / length) * slope;
      tangents[i + 1] = ((3 * b) / length) * slope;
    }
  });

  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const span = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / span;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * ys[i] +
      (t3 - 2 * t2 + t) * span * tangents[i] +
      (3 * t2 - 2 * t3) * ys[i + 1] +
      (t3 - t2) * span * tangents[i + 1]
    );
  };
}

/**
 * Scroll progress → drawing progress. The last beat (stepping inside, and the
 * light) gets more scroll room than any other, so it reads as the peak.
 */
export const pace = monotone([0, 0.17, 0.36, 0.63, 1], [0, 0.21, 0.43, 0.745, 1]);

const track = (pick: (key: CameraKey) => number) =>
  monotone(
    KEYS.map((key) => key.p),
    KEYS.map(pick),
  );

const tracks = {
  x: track((k) => k.target[0]),
  y: track((k) => k.target[1]),
  z: track((k) => k.target[2]),
  dist: track((k) => k.dist),
  az: track((k) => k.az),
  el: track((k) => k.el),
  f: track((k) => k.f),
  wideU: track((k) => k.wide[0]),
  wideV: track((k) => k.wide[1]),
  tallZoom: track((k) => k.tallZoom),
};

export interface Camera {
  position: Vec3;
  right: Vec3;
  up: Vec3;
  forward: Vec3;
  dist: number;
  /** Degrees. */
  elevation: number;
  /** Focal length and centre, already in CSS pixels. */
  f: number;
  cx: number;
  cy: number;
}

/** How far the pointer can slide the camera, as a share of its distance to the target. */
const PARALLAX = 0.035;

/**
 * The camera for a drawing progress, on a screen of the given CSS size.
 * `pointerX` / `pointerY` run from -1 to 1. They slide the camera sideways
 * while holding the target in place, so nearer and farther lines shift by
 * different amounts.
 */
export function cameraAt(p: number, width: number, height: number, pointerX: number, pointerY: number): Camera {
  const az = (tracks.az(p) * Math.PI) / 180;
  const el = (tracks.el(p) * Math.PI) / 180;
  const dist = tracks.dist(p);
  // This basis stays well defined looking straight down, so the tilt from
  // plan view to eye level never flips.
  const forward: Vec3 = [Math.sin(az) * Math.cos(el), -Math.sin(el), Math.cos(az) * Math.cos(el)];
  const up: Vec3 = [Math.sin(az) * Math.sin(el), Math.cos(el), Math.cos(az) * Math.sin(el)];
  const right: Vec3 = [Math.cos(az), 0, -Math.sin(az)];
  const slideX = pointerX * PARALLAX;
  const slideY = -pointerY * PARALLAX;
  const position = [tracks.x(p), tracks.y(p), tracks.z(p)].map(
    (value, i) => value + (right[i] * slideX + up[i] * slideY - forward[i]) * dist,
  ) as [number, number, number];

  // Landscape: the frame covers the screen. Portrait: the drawing fits the
  // width and sits in the upper part, clear of the text below it.
  const tall = width / height < 0.85;
  const scale = tall ? width / FRAME.tallWidth : Math.max(width / FRAME.w, height / FRAME.h);
  const f = tracks.f(p) * scale * (tall ? tracks.tallZoom(p) : 1);

  return {
    position,
    right,
    up,
    forward,
    dist,
    elevation: tracks.el(p),
    f,
    cx: (tall ? width / 2 : width / 2 + (tracks.wideU(p) - FRAME.w / 2) * scale) + f * slideX,
    cy: (tall ? height * 0.36 : height / 2 + (tracks.wideV(p) - FRAME.h / 2) * scale) - f * slideY,
  };
}
