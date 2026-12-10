import { cameraAt, pace } from "./camera";
import { clamp, smooth } from "./math";
import type { SketchView } from "./renderer";
import { LAMP, type Group } from "./scene";

/** How visible each group is at a given drawing progress: [progress, opacity]. */
const GROUP_OPACITY: Record<Group, readonly (readonly [number, number])[]> = {
  deep: [[0, 1], [0.39, 1], [0.48, 0]],
  near: [[0, 1], [0.05, 1], [0.13, 0]],
  ground: [[0.4, 1], [0.7, 0.8], [0.78, 0]],
  axes: [[0, 1], [0.2, 0.7], [0.42, 0.4], [0.55, 0]],
  sheet: [[0, 1], [0.42, 1], [0.52, 0.45], [0.72, 0.25], [0.78, 0]],
  plan: [[0, 1], [0.44, 1], [0.53, 0.45], [0.62, 0]],
  structure: [[0.4, 1], [0.58, 0.9], [0.66, 0.3], [0.74, 0.2], [0.785, 0]],
  crane: [[0.42, 1], [0.59, 1], [0.66, 0]],
  door: [[0.6, 1], [0.8, 1], [0.825, 0]],
  facade: [[0.55, 1], [0.785, 1], [0.815, 0]],
  context: [[0.6, 0.85], [0.75, 0.85], [0.795, 0]],
  interior: [[0.755, 0], [0.8, 1]],
};

function opacityAt(stops: readonly (readonly [number, number])[], p: number): number {
  if (p <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [end, to] = stops[i];
    if (p <= end) {
      const [start, from] = stops[i - 1];
      return from + ((to - from) * (p - start)) / (end - start);
    }
  }
  return stops[stops.length - 1][1];
}

/** The homepage's drawing at a raw scroll progress. The pointer runs from -1 to 1. */
export function journeyView(
  progress: number,
  width: number,
  height: number,
  pointerX: number,
  pointerY: number,
): SketchView {
  const p = pace(clamp(progress));
  const opacity = {} as Record<Group, number>;
  for (const name of Object.keys(GROUP_OPACITY) as Group[]) {
    opacity[name] = opacityAt(GROUP_OPACITY[name], p);
  }
  return {
    camera: cameraAt(p, width, height, pointerX, pointerY),
    p,
    opacity,
    light: smooth(0.93, 0.975, p),
    craneTurn: (p - 0.5) * 5,
    doorTurn: smooth(0.735, 0.785, p) * 1.8,
    // Fades back while the house goes up around it, then climbs to the
    // chandelier and becomes its light.
    point: {
      y: 0.35 * smooth(0.42, 0.47, p) + (LAMP.y - 0.35) * smooth(0.85, 0.935, p),
      alpha: 1 - smooth(0.46, 0.6, p) * 0.65 + smooth(0.79, 0.84, p) * 0.65,
    },
  };
}
