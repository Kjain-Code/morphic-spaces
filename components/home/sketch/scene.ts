import { at, type Vec3 } from "./camera";

/**
 * Everything the homepage sketch draws, as plain 3D lines.
 *
 * The facade is traced from the studio's own Residence at Banur image. The
 * hall borrows features from that project's interior image: the floating
 * stair, the gallery with its bookshelf, the tub chairs and the chandelier.
 * The floor plan and everything behind the front wall are illustrative, not
 * the project's real drawings, which is why the sheet says "Concept sketch"
 * and carries no dimensions.
 */
export type Group = "deep" | "near" | "ground" | "axes" | "sheet" | "plan" | "structure" | "crane" | "door" | "facade" | "context" | "interior";
export type Tone = "ivory" | "gold";

export interface SketchLine {
  group: Group;
  points: Vec3[];
  /** Length from the first point to each point, in metres. */
  lengths: number[];
  /** Scroll progress over which the line is drawn. */
  start: number;
  end: number;
  width: number;
  alpha: number;
  tone: Tone;
  /** Slight bend, in CSS pixels, that keeps straight lines looking hand-drawn. */
  bow: number;
}

export interface SketchFace {
  group: Group;
  points: Vec3[];
  start: number;
  end: number;
  alpha: number;
}

/** Lettering that lies flat on the sheet. `size` is in metres. */
export interface SketchLabel {
  text: string;
  origin: Vec3;
  size: number;
  start: number;
  end: number;
  alpha: number;
}

export interface SketchScene {
  lines: SketchLine[];
  faces: SketchFace[];
  labels: SketchLabel[];
}

/**
 * The one gold point. It opens the drawing on the ground, directly below the
 * hall's chandelier; at the end it climbs to `LAMP.y` and the light comes on.
 * Gold is used for nothing else.
 */
export const LAMP = { x: 3, z: 6.45, y: 4.5 } as const;

/** The crane's mast, which its jib turns around (see renderer.ts). */
export const CRANE = { x: 10.4, z: 9.5 } as const;

/** The front door's hinge: the door swings open as the camera reaches it. */
export const HINGE = { x: at(896, 700, 1.2)[0], z: 1.2 } as const;

interface Style {
  width?: number;
  alpha?: number;
  tone?: Tone;
}

/** Depth of the projecting frame, the main wall, and the recessed entrance wall. */
const FRONT = -2;
const WALL = 0;
const RECESS = 1.2;

/** House outline in plan, and the finished level of each floor. */
const X0 = -3;
const X1 = 2.02;
const X2 = 6.3;
const BACK = 13;
const LEVELS = [0.35, 3.75, 6.8, 10] as const;

export function buildScene(): SketchScene {
  const lines: SketchLine[] = [];
  const faces: SketchFace[] = [];
  const labels: SketchLabel[] = [];

  let group: Group = "ground";
  let base: Style = {};

  // Repeatable pseudo-random numbers: the sketch looks the same on every visit.
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  const line = (points: Vec3[], style: Style = {}) => {
    const lengths = [0];
    for (let i = 1; i < points.length; i++) {
      const [ax, ay, az] = points[i - 1];
      const [bx, by, bz] = points[i];
      lengths.push(lengths[i - 1] + Math.hypot(bx - ax, by - ay, bz - az));
    }
    lines.push({
      group,
      points,
      lengths,
      start: 0,
      end: 1,
      width: style.width ?? base.width ?? 1,
      alpha: style.alpha ?? base.alpha ?? 0.8,
      tone: style.tone ?? base.tone ?? "ivory",
      bow: points.length === 2 ? (random() - 0.5) * 2.4 : 0,
    });
  };

  const face = (points: Vec3[], alpha = 0.04) => {
    faces.push({ group, points, start: 0, end: 1, alpha });
  };

  /** Draws a set of lines one after another between two scroll positions. */
  const layer = (name: Group, start: number, end: number, draw: () => void, style: Style = {}) => {
    group = name;
    base = style;
    const firstLine = lines.length;
    const firstFace = faces.length;
    draw();
    const span = end - start;
    const count = lines.length - firstLine;
    for (let i = 0; i < count; i++) {
      const item = lines[firstLine + i];
      item.start = start + span * 0.62 * (count > 1 ? i / (count - 1) : 0);
      item.end = item.start + span * 0.38;
    }
    for (let i = firstFace; i < faces.length; i++) {
      faces[i].start = start + span * 0.5;
      faces[i].end = end;
    }
  };

  // ---- Shape helpers -----------------------------------------------------

  const closed = (points: Vec3[], style?: Style) => line([...points, points[0]], style);

  const rectFlat = (x0: number, z0: number, x1: number, z1: number, y = 0, style?: Style) =>
    closed(
      [
        [x0, y, z0],
        [x1, y, z0],
        [x1, y, z1],
        [x0, y, z1],
      ],
      style,
    );

  const rectFacing = (x0: number, y0: number, x1: number, y1: number, z: number, style?: Style) =>
    closed(
      [
        [x0, y0, z],
        [x1, y0, z],
        [x1, y1, z],
        [x0, y1, z],
      ],
      style,
    );

  /** A rectangle traced from the image. */
  const traced = (u0: number, v0: number, u1: number, v1: number, z: number, style?: Style) =>
    closed([at(u0, v0, z), at(u1, v0, z), at(u1, v1, z), at(u0, v1, z)], style);

  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, style?: Style) => {
    rectFlat(x0, z0, x1, z1, y0, style);
    const corners: [number, number][] = [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ];
    corners.forEach(([x, z]) =>
      line(
        [
          [x, y0, z],
          [x, y1, z],
        ],
        style,
      ),
    );
    rectFlat(x0, z0, x1, z1, y1, style);
  };

  const arc = (cx: number, cz: number, r: number, from: number, to: number, y = 0, steps = 14): Vec3[] =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const angle = from + ((to - from) * i) / steps;
      return [cx + Math.cos(angle) * r, y, cz + Math.sin(angle) * r] as const;
    });

  const circle = (cx: number, cz: number, r: number, y = 0, style?: Style) =>
    line(arc(cx, cz, r, 0, Math.PI * 2, y, 20), style);

  // ---- Beat 1: point, construction lines, sheet --------------------------

  // Three planes at different depths, so the flat sheet already has space
  // around it: a grid far below, the drawing itself, and loose lines close by.
  const grid = (y: number, reach: number) => {
    for (let offset = -reach; offset <= reach; offset += 2) {
      line([
        [2 + offset, y, 5 - reach],
        [2 + offset, y, 5 + reach],
      ]);
      line([
        [2 - reach, y, 5 + offset],
        [2 + reach, y, 5 + offset],
      ]);
    }
  };
  layer("deep", -0.6, -0.1, () => grid(-9, 44), { alpha: 0.2, width: 0.75 });
  layer("ground", 0.4, 0.5, () => grid(0, 26), { alpha: 0.13, width: 0.75 });
  layer(
    "near",
    -0.6,
    -0.1,
    () => {
      line([
        [-30, 11, -2],
        [30, 11, 10],
      ]);
      line([
        [11, 11, -24],
        [5, 11, 30],
      ]);
    },
    { alpha: 0.12, width: 2 },
  );

  layer(
    "axes",
    -0.05,
    0.12,
    () => {
      for (const [x, z] of [
        [26, LAMP.z],
        [-22, LAMP.z],
        [LAMP.x, 28],
        [LAMP.x, -18],
      ]) {
        line([
          [LAMP.x, 0, LAMP.z],
          [x, 0, z],
        ]);
      }
      line([
        [X0, 0, -18],
        [X0, 0, 28],
      ]);
      line([
        [X2, 0, 28],
        [X2, 0, -18],
      ]);
      line([
        [-22, 0, 0],
        [26, 0, 0],
      ]);
      line([
        [26, 0, BACK],
        [-22, 0, BACK],
      ]);
    },
    { alpha: 0.5, width: 0.8 },
  );

  layer(
    "sheet",
    0.05,
    0.2,
    () => {
      rectFlat(-11.8, -6.6, 15.1, 15.4, 0, { width: 1.5 });
      rectFlat(-11.4, -6.2, 14.7, 15, 0, { alpha: 0.6 });
      // Title block.
      rectFlat(8, -6.2, 14.7, -3.2, 0);
      line([
        [8, 0, -4.2],
        [14.7, 0, -4.2],
      ]);
      line([
        [8, 0, -5.2],
        [14.7, 0, -5.2],
      ]);
      line([
        [12.2, 0, -5.2],
        [12.2, 0, -6.2],
      ]);
      // North point.
      circle(-9.6, 13.1, 0.9);
      line([
        [-9.6, 0, 11.9],
        [-9.6, 0, 14.5],
      ]);
      line([
        [-9.95, 0, 13.7],
        [-9.6, 0, 14.5],
        [-9.25, 0, 13.7],
      ]);
      // Fold marks.
      for (const x of [-5, 1.65, 8.3]) {
        line([
          [x, 0, 15],
          [x, 0, 15.4],
        ]);
      }
    },
    { alpha: 0.85 },
  );

  labels.push(
    { text: "MORPHIC SPACES", origin: [8.35, 0, -3.95], size: 0.5, start: 0.15, end: 0.19, alpha: 0.9 },
    { text: "RESIDENCE AT BANUR", origin: [8.35, 0, -4.93], size: 0.42, start: 0.165, end: 0.205, alpha: 0.75 },
    { text: "CONCEPT SKETCH", origin: [8.35, 0, -5.88], size: 0.34, start: 0.18, end: 0.22, alpha: 0.6 },
    { text: "NOT TO SCALE", origin: [12.35, 0, -5.86], size: 0.24, start: 0.18, end: 0.22, alpha: 0.6 },
  );

  // ---- Beat 2: the plan --------------------------------------------------

  const T = 0.11;
  /** A wall along X or Z, drawn as two parallel lines with closed ends. */
  const wall = (x0: number, z0: number, x1: number, z1: number) =>
    x0 === x1 ? rectFlat(x0 - T, z0, x0 + T, z1, 0) : rectFlat(x0, z0 - T, x1, z0 + T, 0);

  const planWindow = (x0: number, x1: number, z: number) => {
    for (const offset of [-T, 0, T]) {
      line(
        [
          [x0, 0, z + offset],
          [x1, 0, z + offset],
        ],
        { alpha: 0.6, width: 0.8 },
      );
    }
  };

  const planDoor = (x: number, z: number, width: number, closedAngle: number, openAngle: number) => {
    line([
      [x, 0, z],
      [x + Math.cos(openAngle) * width, 0, z + Math.sin(openAngle) * width],
    ]);
    line(arc(x, z, width, openAngle, closedAngle), { alpha: 0.45, width: 0.8 });
  };

  layer(
    "plan",
    0.21,
    0.32,
    () => {
      wall(X0, 0, -2.14, 0);
      planWindow(-2.14, 1.3, 0);
      wall(1.3, 0, X1, 0);
      wall(X1, 0, X1, RECESS);
      planDoor(2.13, RECESS, 1.12, 0, Math.PI / 2);
      wall(3.25, RECESS, 3.96, RECESS);
      planWindow(3.96, 5.57, RECESS);
      wall(5.57, RECESS, X2, RECESS);
      wall(X2, RECESS, X2, BACK);
      wall(4.9, BACK, X2, BACK);
      planWindow(3.1, 4.9, BACK);
      wall(-0.4, BACK, 3.1, BACK);
      planWindow(-2.2, -0.4, BACK);
      wall(X0, BACK, -2.2, BACK);
      wall(X0, 0, X0, BACK);
      // Rear rooms.
      wall(X0, 9.4, -1.9, 9.4);
      planDoor(-1.9, 9.4, 0.9, 0, Math.PI / 2);
      wall(-1, 9.4, 1.8, 9.4);
      planDoor(2.7, 9.4, 0.9, Math.PI, Math.PI / 2);
      wall(2.7, 9.4, X2, 9.4);
      wall(1.6, 9.4, 1.6, BACK);
      wall(4.5, 11.5, X2, 11.5);
      wall(4.5, 11.5, 4.5, 12.2);
    },
    { width: 1.25, alpha: 0.95 },
  );

  layer(
    "plan",
    0.29,
    0.4,
    () => {
      // Stair.
      rectFlat(2.6, 8.1, 6, 9.2);
      for (let i = 1; i < 12; i++) {
        const x = 2.6 + (3.4 * i) / 12;
        line([
          [x, 0, 8.1],
          [x, 0, 9.2],
        ]);
      }
      line([
        [2.8, 0, 8.65],
        [5.7, 0, 8.65],
      ]);
      line([
        [5.4, 0, 8.48],
        [5.7, 0, 8.65],
        [5.4, 0, 8.82],
      ]);
      // Gallery overhead, dashed as on a real plan.
      for (let x = X0 + 0.3; x < 1.4; x += 0.55) {
        line([
          [x, 0, 6.8],
          [x + 0.32, 0, 6.8],
        ]);
      }
      // Hall seating.
      for (const [cx, cz, turn] of CHAIRS) {
        line(arc(cx, cz, 0.46, turn + 0.5, turn + Math.PI * 2 - 0.5));
        line(arc(cx, cz, 0.32, turn + 0.7, turn + Math.PI * 2 - 0.7), { alpha: 0.4 });
      }
      for (const [x0, z0, x1, z1] of TABLES) rectFlat(x0, z0, x1, z1);
      // Living room.
      rectFlat(-2.7, 1.1, -1.8, 3.9);
      rectFlat(-2.7, 1.1, -2.45, 3.9);
      rectFlat(-1.2, 1.8, -0.2, 3.1);
      rectFlat(0.9, 1.5, 1.2, 3.6);
      // Dining.
      rectFlat(-2.3, 6, -1.2, 8.4);
      for (const z of [6.3, 7.1, 7.9]) {
        rectFlat(-2.8, z - 0.2, -2.42, z + 0.2);
        rectFlat(-1.08, z - 0.2, -0.7, z + 0.2);
      }
      // Kitchen, bedroom and bathroom.
      line([
        [-2.3, 0, 9.6],
        [-2.3, 0, 12.3],
        [1.4, 0, 12.3],
      ]);
      circle(-2.6, 11.2, 0.16);
      circle(-2.6, 10.8, 0.16);
      rectFlat(-0.2, 12.45, 0.5, 12.8);
      rectFlat(1.8, 10.7, 3.8, 12.5);
      rectFlat(1.8, 10.8, 2.3, 11.5);
      rectFlat(1.8, 11.7, 2.3, 12.4);
      rectFlat(5.5, 11.8, 6.1, 12.7);
      // Entrance steps and paving.
      for (const z of [0.9, 0.6, 0.3]) {
        line([
          [X1 + 0.1, 0, z],
          [4, 0, z],
        ]);
      }
      for (let x = -2; x <= 5.5; x += 1.5) {
        line(
          [
            [x, 0, -0.4],
            [x, 0, -5],
          ],
          { alpha: 0.28 },
        );
      }
      for (const z of [-2, -3.5, -5]) {
        line(
          [
            [X0, 0, z],
            [X2, 0, z],
          ],
          { alpha: 0.28 },
        );
      }
      // Trees in plan.
      for (const [x, z, r] of PLAN_TREES) {
        circle(x, z, r, 0, { alpha: 0.6 });
        for (let i = 0; i < 7; i++) {
          const angle = (i / 7) * Math.PI * 2;
          line(
            [
              [x, 0, z],
              [x + Math.cos(angle) * r * 0.85, 0, z + Math.sin(angle) * r * 0.85],
            ],
            { alpha: 0.32, width: 0.7 },
          );
        }
      }
      // Dimension strings, deliberately without figures.
      for (const x of [X0, X1, X2]) {
        line([
          [x - 0.18, 0, 13.82],
          [x + 0.18, 0, 14.18],
        ]);
      }
      line([
        [X0 - 0.4, 0, 14],
        [X2 + 0.4, 0, 14],
      ]);
      line([
        [-4.3, 0, -0.4],
        [-4.3, 0, BACK + 0.4],
      ]);
      for (const z of [0, 9.4, BACK]) {
        line([
          [-4.48, 0, z - 0.18],
          [-4.12, 0, z + 0.18],
        ]);
      }
    },
    { alpha: 0.6, width: 0.85 },
  );

  // ---- Beat 3: construction ----------------------------------------------

  const slab = (y: number, x0: number, z0: number, x1: number, z1: number) => {
    rectFlat(x0, z0, x1, z1, y);
    rectFlat(x0, z0, x1, z1, y - 0.2, { alpha: 0.5 });
    for (const [x, z] of [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ]) {
      line([
        [x, y - 0.2, z],
        [x, y, z],
      ]);
    }
    for (let x = x0 + 1; x < x1; x += 1) {
      line(
        [
          [x, y, z0],
          [x, y, z1],
        ],
        { alpha: 0.14, width: 0.7 },
      );
    }
    face(
      [
        [x0, y, z0],
        [x1, y, z0],
        [x1, y, z1],
        [x0, y, z1],
      ],
      0.05,
    );
  };

  const columns = (y0: number, y1: number, xs: number[], zs: number[]) => {
    for (const x of xs) {
      for (const z of zs) {
        for (const [dx, dz] of [
          [-0.14, -0.14],
          [0.14, -0.14],
          [0.14, 0.14],
          [-0.14, 0.14],
        ]) {
          line(
            [
              [x + dx, y0, z + dz],
              [x + dx, y1, z + dz],
            ],
            { alpha: 0.55 },
          );
        }
      }
    }
  };

  const DEPTHS = [0.15, 4.6, 9.4, BACK - 0.15];
  layer("structure", 0.415, 0.465, () => {
    rectFlat(X0 - 0.3, -0.3, X2 + 0.3, BACK + 0.3, 0);
    slab(LEVELS[0], X0, 0, X2, BACK);
  });
  layer("structure", 0.445, 0.505, () => {
    columns(LEVELS[0], LEVELS[1] - 0.2, [X0 + 0.15, X1, X2 - 0.15], DEPTHS);
    slab(LEVELS[1], X0, 0, X2, BACK);
  });
  layer("structure", 0.49, 0.55, () => {
    columns(LEVELS[1], LEVELS[2] - 0.2, [X0 + 0.15, X1, X2 - 0.15], DEPTHS);
    slab(LEVELS[2], X0, 0, X2, BACK);
  });
  layer("structure", 0.535, 0.59, () => {
    columns(LEVELS[2], LEVELS[3] - 0.2, [X0 + 0.15, X1 - 0.15], DEPTHS);
    slab(LEVELS[3], X0, 0, X1, BACK);
  });
  // The envelope that stays once the columns fade back.
  layer(
    "facade",
    0.565,
    0.62,
    () => {
      for (const [x, y, z] of [
        [X0, LEVELS[3], BACK],
        [X1, LEVELS[3], BACK],
        [X2, LEVELS[2], BACK],
        [X2, LEVELS[2], RECESS],
      ]) {
        line([
          [x, 0, z],
          [x, y, z],
        ]);
      }
      line([
        [X0, LEVELS[3], 0],
        [X0, LEVELS[3], BACK],
        [X1, LEVELS[3], BACK],
        [X1, LEVELS[3], 0],
      ]);
      line([
        [X2, LEVELS[2], RECESS],
        [X2, LEVELS[2], BACK],
        [X1, LEVELS[2], BACK],
      ]);
      for (const y of [LEVELS[1], LEVELS[2]]) {
        line(
          [
            [X0, y, 0],
            [X0, y, BACK],
          ],
          { alpha: 0.45 },
        );
      }
      line(
        [
          [X2, LEVELS[1], RECESS],
          [X2, LEVELS[1], BACK],
        ],
        { alpha: 0.45 },
      );
      // Side windows.
      for (const [x, levels] of [
        [X0, [1.3, 4.7, 7.8]],
        [X2, [1.3, 4.7]],
      ] as const) {
        for (const y of levels) {
          for (const z of [3.2, 8]) {
            closed(
              [
                [x, y, z],
                [x, y, z + 1.5],
                [x, y + 1.4, z + 1.5],
                [x, y + 1.4, z],
              ],
              { alpha: 0.6 },
            );
          }
        }
      }
    },
    { alpha: 0.7 },
  );

  // Crane.
  layer(
    "crane",
    0.43,
    0.53,
    () => {
      const { x, z } = CRANE;
      const h = 0.45;
      const top = 15.5;
      rectFlat(x - 1.1, z - 1.1, x + 1.1, z + 1.1);
      for (const [dx, dz] of [
        [-h, -h],
        [h, -h],
        [h, h],
        [-h, h],
      ]) {
        line([
          [x + dx, 0, z + dz],
          [x + dx, top, z + dz],
        ]);
      }
      for (const side of [-h, h]) {
        const zig: Vec3[] = [];
        for (let i = 0; i <= 16; i++) zig.push([x + (i % 2 ? h : -h), (top * i) / 16, z + side]);
        line(zig, { alpha: 0.5 });
      }
      // Jib, pointing over the house; the renderer turns it around the mast.
      for (const dz of [-0.35, 0.35]) {
        line([
          [x + 4.6, top, z + dz],
          [x - 13, top, z + dz],
        ]);
      }
      line([
        [x + 0.4, top + 1.1, z],
        [x - 12.4, top + 0.5, z],
      ]);
      const lattice: Vec3[] = [];
      for (let i = 0; i <= 26; i++) {
        lattice.push([x - i * 0.48, i % 2 ? top + 1 - i * 0.018 : top, z + (i % 4 === 0 ? -0.35 : i % 2 ? 0 : 0.35)]);
      }
      line(lattice, { alpha: 0.5 });
      line([
        [x, top, z],
        [x, top + 3, z],
      ]);
      line([
        [x - 11, top + 0.6, z],
        [x, top + 3, z],
        [x + 4.4, top, z],
      ]);
      box(x + 3.2, top - 1.1, z - 0.5, x + 4.6, top, z + 0.5, { alpha: 0.6 });
      // Hook and load.
      line([
        [x - 8.4, top, z],
        [x - 8.4, 12.4, z],
      ]);
      line([
        [x - 9.6, 11.4, z],
        [x - 8.4, 12.4, z],
        [x - 7.2, 11.4, z],
      ]);
      box(x - 9.6, 11.2, z - 0.5, x - 7.2, 11.4, z + 0.5, { alpha: 1 });
    },
    { alpha: 0.75 },
  );

  // ---- Beat 3: the finished house, traced from the image -----------------

  layer(
    "facade",
    0.575,
    0.655,
    () => {
      // Projecting frame that folds down into the balcony.
      const outer: [number, number][] = [
        [1231, 534],
        [548, 536],
        [535, 532],
        [527, 525],
        [524, 512],
        [524, 60],
        [528, 47],
        [535, 40],
        [547, 37],
        [930, 37],
        [943, 40],
        [951, 48],
        [953, 60],
      ];
      const frameFront = outer.map(([u, v]) => at(u, v, FRONT));
      line(frameFront, { width: 1.5, alpha: 1 });
      line(
        [
          [1231, 509],
          [545, 509],
          [540, 504],
          [539, 70],
          [542, 60],
          [552, 54],
          [925, 54],
          [940, 58],
          [948, 68],
        ].map(([u, v]) => at(u, v, FRONT)),
        { width: 1.25 },
      );
      line([at(1231, 509, FRONT), at(1231, 534, FRONT)]);
      // The same frame where it meets the wall, and the edges joining the two.
      line(
        frameFront.map(([x, y]) => [x, y, WALL] as const),
        { alpha: 0.35 },
      );
      for (const i of [0, 1, 4, 5, 8, 9, 12]) {
        const [x, y] = frameFront[i];
        line(
          [
            [x, y, FRONT],
            [x, y, WALL],
          ],
          { alpha: 0.6 },
        );
      }
      face([at(524, 37, FRONT), at(953, 37, FRONT), at(925, 54, FRONT), at(539, 54, FRONT)], 0.09);
      face([at(524, 37, FRONT), at(539, 54, FRONT), at(539, 509, FRONT), at(524, 534, FRONT)], 0.09);
      face([at(539, 509, FRONT), at(1231, 509, FRONT), at(1231, 534, FRONT), at(539, 534, FRONT)], 0.09);
      line([at(953, 60, FRONT), at(934, 183, WALL)]);

      // Wall planes.
      line([at(564, 509, WALL), at(564, 109, WALL), at(896, 109, WALL), at(896, 808, WALL)], { width: 1.25 });
      line([at(546, 540, WALL), at(546, 808, WALL), at(896, 808, WALL)], { width: 1.25 });
      line([at(566, 555, WALL), at(896, 555, WALL)]);
      line([at(896, 573, RECESS), at(1172, 573, RECESS), at(1172, 803, RECESS)]);
      line([at(1194, 565, RECESS), at(1194, 803, RECESS), at(1041, 803, RECESS)]);
      face([at(564, 109, WALL), at(896, 109, WALL), at(896, 808, WALL), at(546, 808, WALL), at(546, 540, WALL)], 0.05);
      face([at(896, 573, RECESS), at(1194, 573, RECESS), at(1194, 803, RECESS), at(896, 803, RECESS)], 0.03);

      // Windows on the main wall.
      traced(597, 176, 854, 509, WALL, { alpha: 0.6 });
      traced(605, 182, 846, 303, WALL, { width: 1.25 });
      traced(613, 193, 638, 296, WALL);
      traced(651, 195, 839, 300, WALL);
      traced(605, 369, 846, 509, WALL, { width: 1.25 });
      line([at(724, 369, WALL), at(724, 509, WALL)]);
      traced(596, 601, 854, 785, WALL, { alpha: 0.6 });
      traced(605, 608, 846, 775, WALL, { width: 1.25 });
      traced(616, 617, 836, 766, WALL);
      line([at(724, 608, WALL), at(724, 775, WALL)]);

      // Front door, steps and the small window.
      traced(896, 620, 970, 775, RECESS, { width: 1.25 });
      for (const [v, u1, z] of [
        [776, 1001, 0.9],
        [787, 1021, 0.6],
        [798, 1041, 0.3],
      ]) {
        line([at(896, v, z), at(u1, v, z), at(u1, v + 10, z)]);
      }
      traced(1017, 620, 1123, 707, RECESS, { width: 1.25 });
      traced(1024, 628, 1114, 700, RECESS, { alpha: 0.6 });
      line([at(1066, 628, RECESS), at(1066, 700, RECESS)]);

      // Terraces on the right.
      line([at(897, 331, WALL), at(1096, 331, WALL), at(1096, 353, WALL), at(897, 353, WALL)]);
      line([at(897, 339, WALL), at(1096, 339, WALL)], { alpha: 0.5 });
      closed([at(930, 367, 0.6), at(1094, 367, 0.6), at(1094, 393, 1.2), at(923, 393, 1.2)]);
      traced(1096, 274, 1142, 508, WALL);
      line([at(1100, 274, WALL), at(1100, 258, WALL), at(1150, 247, WALL), at(1193, 226, WALL), at(1193, 508, WALL)]);
      for (const v of [279, 289, 299, 309, 319, 328]) {
        line([at(897, v, WALL), at(1096, v, WALL)], { alpha: 0.55 });
      }
      line([at(943, 279, WALL), at(943, 331, WALL)]);
      line([at(897, 231, 3), at(897, 331, 3)], { alpha: 0.5 });
      closed([at(934, 183, 2), at(1016, 183, 2), at(1016, 196, 2), at(1003, 231, 3), at(897, 231, 3)]);

      // Glass balcony rail.
      line([at(541, 447, FRONT), at(1228, 447, FRONT), at(1228, 509, FRONT)], { width: 1.25 });
      for (const u of [716, 896, 990, 1143]) line([at(u, 447, FRONT), at(u, 509, FRONT)], { alpha: 0.5 });
      face([at(541, 447, FRONT), at(1228, 447, FRONT), at(1228, 509, FRONT), at(541, 509, FRONT)], 0.05);
    },
    { alpha: 0.85 },
  );

  layer("door", 0.62, 0.68, () => {
    traced(898, 623, 968, 775, RECESS);
    line([at(946, 623, RECESS), at(946, 775, RECESS)], { alpha: 0.5 });
    line([at(942, 680, RECESS), at(942, 740, RECESS)], { width: 1.5 });
    face([at(898, 623, RECESS), at(968, 623, RECESS), at(968, 775, RECESS), at(898, 775, RECESS)], 0.1);
  });

  layer(
    "facade",
    0.625,
    0.71,
    () => {
      // Light strip around the frame.
      line(
        [
          [544, 505],
          [544, 78],
          [548, 70],
          [558, 66],
          [908, 66],
          [915, 68],
          [917, 75],
        ]
          .map(([u, v]) => at(u, v, FRONT + 0.3))
          .concat([at(897, 223, WALL)]),
        { width: 1.5, alpha: 0.95 },
      );
      // Timber soffit and slats.
      for (let i = 1; i < 20; i++) {
        const t = i / 20;
        line([at(552 + 373 * t, 56, FRONT), at(566 + 329 * t, 109, WALL)], { alpha: 0.35, width: 0.75 });
      }
      traced(605, 304, 846, 369, WALL, { alpha: 0.7 });
      for (let i = 1; i < 26; i++) {
        const u = 605 + (241 * i) / 26;
        line([at(u, 304, WALL), at(u, 369, WALL)], { alpha: 0.4, width: 0.75 });
      }
      for (const u of [1107, 1119, 1131]) {
        line([at(u, 274, WALL), at(u, 508, WALL)], { alpha: 0.35, width: 0.75 });
      }
      // Curtains.
      for (const [u0, u1, v0, v1] of [
        [620, 832, 619, 765],
        [655, 835, 198, 299],
      ]) {
        for (let u = u0; u <= u1; u += 15) {
          line([at(u, v0, WALL), at(u + (random() - 0.5) * 4, v1, WALL)], { alpha: 0.2, width: 0.7 });
        }
      }
      // Wall lights.
      for (const [u, v, z] of [
        [580, 660, WALL],
        [870, 660, WALL],
        [996, 667, RECESS],
        [1145, 667, RECESS],
      ]) {
        traced(u - 4, v, u + 4, v + 24, z);
      }
      // Planters along the balcony.
      for (const u of [603, 687, 775, 859, 939, 1022, 1102, 1180]) {
        line([at(u - 13, 493, -1.6), at(u - 11, 508, -1.6), at(u + 11, 508, -1.6), at(u + 13, 493, -1.6)]);
        line([at(u - 13, 493, -1.6), at(u + 13, 493, -1.6)]);
        for (const lean of [-30, -18, -5, 8, 20, 31]) {
          const rise = 66 - Math.abs(lean) * 0.8;
          line(
            [
              at(u, 493, -1.6),
              at(u + lean * 0.35, 493 - rise * 0.6, -1.6),
              at(u + lean * 0.75, 493 - rise, -1.6),
              at(u + lean, 493 - rise * 0.86, -1.6),
            ],
            { alpha: 0.6, width: 0.8 },
          );
        }
      }
    },
    { alpha: 0.8 },
  );

  // ---- Beat 3: the ground around it --------------------------------------

  /** A round tree with the same outline as its symbol on the plan. */
  const tree = (x: number, z: number, r: number) => {
    const height = r * 4;
    const middle = height - r * 1.25;
    line([
      [x, 0, z],
      [x, middle, z],
    ]);
    line([
      [x, middle - r * 0.7, z],
      [x + r * 0.5, middle + r * 0.2, z + r * 0.2],
    ]);
    line([
      [x, middle - r * 0.4, z],
      [x - r * 0.45, middle + r * 0.4, z - r * 0.2],
    ]);
    for (let i = 0; i < 5; i++) {
      const turn = (i / 5) * Math.PI;
      const wobble = 0.92 + random() * 0.16;
      line(
        Array.from({ length: 25 }, (_, j) => {
          const angle = (j / 24) * Math.PI * 2;
          const reach = Math.cos(angle) * r * wobble;
          return [
            x + Math.cos(turn) * reach,
            middle + Math.sin(angle) * r * 1.25,
            z + Math.sin(turn) * reach,
          ] as const;
        }),
        { alpha: 0.4 },
      );
    }
    circle(x, z, r, middle, { alpha: 0.4 });
    circle(x, z, r * 0.78, middle + r * 0.78, { alpha: 0.35 });
    circle(x, z, r * 0.78, middle - r * 0.78, { alpha: 0.35 });
  };

  const palm = (x: number, z: number, height: number, reach: number) => {
    const lean = (random() - 0.5) * 0.8;
    line([
      [x, 0, z],
      [x + lean * 0.4, height * 0.5, z],
      [x + lean, height, z],
    ]);
    line([
      [x + 0.18, 0, z],
      [x + 0.14 + lean * 0.4, height * 0.5, z],
      [x + 0.1 + lean, height, z],
    ]);
    for (let i = 0; i < 13; i++) {
      const angle = (i / 13) * Math.PI * 2 + random() * 0.3;
      const lift = 0.5 + random() * 0.9;
      const frond: Vec3[] = [];
      for (let j = 0; j <= 7; j++) {
        const t = j / 7;
        const r = reach * t;
        frond.push([
          x + lean + Math.cos(angle) * r,
          height + lift * Math.sin(t * Math.PI * 0.8) - t * t * reach * 0.55,
          z + Math.sin(angle) * r,
        ]);
      }
      line(frond, { alpha: 0.6 });
    }
  };

  layer(
    "context",
    0.63,
    0.735,
    () => {
      // Boundary walls, drive and street.
      box(6.5, 0, -2.7, 6.7, 1.4, 0.2, { alpha: 0.6 });
      box(6.7, 0, -2.9, 16, 1.4, -2.7, { alpha: 0.6 });
      for (const y of [0.35, 0.7, 1.05]) {
        line(
          [
            [6.7, y, -2.9],
            [16, y, -2.9],
          ],
          { alpha: 0.25 },
        );
      }
      box(-3.4, 0, -1.2, -3.2, 1.4, 0.2, { alpha: 0.6 });
      box(-14, 0, -1.4, -3.4, 1.4, -1.2, { alpha: 0.6 });
      for (const z of [-9.4, -9.9]) {
        line([
          [-18, 0, z],
          [20, 0, z],
        ]);
      }
      for (let x = -9; x <= 12; x += 3) {
        line(
          [
            [x * 0.55 + 0.7, 0, -1.6],
            [x, 0, -9.4],
          ],
          { alpha: 0.2 },
        );
      }
      // Planting.
      for (const [x, z, r] of [...PLAN_TREES, ...BACK_TREES]) tree(x, z, r);
      palm(-5.6, 3.2, 6.4, 2.5);
      palm(-7.8, 0.8, 4.2, 2);
      palm(8.4, 4.4, 7.2, 2.6);
      palm(9.6, 0.6, 4.4, 2);
      palm(12, 0.2, 3.8, 1.9);
      // Car, parked in front on the left.
      const profile: [number, number][] = [
        [0, 0.45],
        [0.05, 0.95],
        [0.5, 1.05],
        [1.15, 1.42],
        [2.4, 1.45],
        [3.3, 1.05],
        [4.5, 0.88],
        [4.75, 0.65],
        [4.75, 0.35],
        [0.1, 0.3],
      ];
      const carX = -6.6;
      for (const z of [-7, -5.3]) {
        closed(profile.map(([x, y]) => [carX + x, y, z] as const));
        closed(
          [
            [carX + 0.75, 1.05, z],
            [carX + 1.25, 1.35, z],
            [carX + 2.35, 1.37, z],
            [carX + 3.05, 1.05, z],
          ],
          { alpha: 0.5 },
        );
        for (const wheel of [0.95, 3.8]) {
          for (const r of [0.34, 0.2]) {
            line(
              Array.from({ length: 17 }, (_, i) => {
                const angle = (i / 16) * Math.PI * 2;
                return [carX + wheel + Math.cos(angle) * r, 0.34 + Math.sin(angle) * r, z] as const;
              }),
            );
          }
        }
      }
      for (const [x, y] of profile) {
        line(
          [
            [carX + x, y, -7],
            [carX + x, y, -5.3],
          ],
          { alpha: 0.4 },
        );
      }
    },
    { alpha: 0.65, width: 0.85 },
  );

  // ---- Beat 4: the double-height hall ------------------------------------

  const floor = LEVELS[0];
  const gallery = LEVELS[1];
  const ceiling = LEVELS[2];
  const L = X0 + 0.2;
  const R = X2 - 0.2;
  const END = 9.3;

  layer(
    "interior",
    0.76,
    0.835,
    () => {
      // Room shell.
      rectFacing(L, floor, R, ceiling, END, { width: 1.25, alpha: 1 });
      for (const [x, y] of [
        [L, floor],
        [R, floor],
        [R, ceiling],
        [L, ceiling],
      ]) {
        line(
          [
            [x, y, END],
            [x, y, 0.8],
          ],
          { width: 1.25 },
        );
      }
      for (let x = L + 0.6; x < R; x += 0.6) {
        line(
          [
            [x, floor, END],
            [x, floor, 0.8],
          ],
          { alpha: 0.16, width: 0.75 },
        );
      }
      face(
        [
          [L, floor, 0.8],
          [R, floor, 0.8],
          [R, floor, END],
          [L, floor, END],
        ],
        0.05,
      );
      face(
        [
          [R, floor, 0.8],
          [R, ceiling, 0.8],
          [R, ceiling, END],
          [R, floor, END],
        ],
        0.035,
      );
      // Gallery slab on its column.
      box(L, gallery - 0.3, 6.8, 1.6, gallery, END);
      face(
        [
          [L, gallery - 0.3, 6.8],
          [1.6, gallery - 0.3, 6.8],
          [1.6, gallery, 6.8],
          [L, gallery, 6.8],
        ],
        0.14,
      );
      box(1.35, floor, 6.8, 1.6, gallery - 0.3, 7.05);
      // Doors in the side walls.
      for (const x of [L, R]) {
        for (const inset of [0, 0.1]) {
          line(
            [
              [x, floor, 3.4 + inset],
              [x, 2.6 - inset, 3.4 + inset],
              [x, 2.6 - inset, 4.5 - inset],
              [x, floor, 4.5 - inset],
            ],
            { alpha: 0.7 },
          );
        }
        for (let y = 0.7; y < 2.4; y += 0.28) {
          line(
            [
              [x, y, 3.6],
              [x, y, 4.3],
            ],
            { alpha: 0.28, width: 0.75 },
          );
        }
      }
    },
    { alpha: 0.85 },
  );

  layer(
    "interior",
    0.8,
    0.885,
    () => {
      // Feature wall behind the stair.
      for (let y = floor + 0.4; y < ceiling; y += 0.32) {
        line(
          [
            [2.6, y, END],
            [R, y, END],
          ],
          { alpha: 0.2, width: 0.75 },
        );
      }
      face(
        [
          [2.6, floor, END],
          [R, floor, END],
          [R, ceiling, END],
          [2.6, ceiling, END],
        ],
        0.05,
      );
      // Floating stair with a glass rail.
      const steps = 14;
      const run = 3.4 / steps;
      const rise = (gallery - floor) / steps;
      for (let i = 0; i < steps; i++) {
        const x = 2.6 + run * i;
        const y = floor + rise * (i + 1);
        box(x, y - 0.09, 8.1, x + run + 0.05, y, 9.2, { alpha: 0.75 });
        face(
          [
            [x, y, 8.1],
            [x + run, y, 8.1],
            [x + run, y, 9.2],
            [x, y, 9.2],
          ],
          0.16,
        );
      }
      const railTop: Vec3[] = [
        [2.6, floor + 1.05, 8.05],
        [6, gallery + 1, 8.05],
      ];
      line(railTop, { width: 1.5 });
      line([
        [2.6, floor, 8.05],
        railTop[0],
      ]);
      line(
        [
          [2.6, floor, 8.05],
          [6, gallery, 8.05],
        ],
        { alpha: 0.5 },
      );
      for (const t of [0.33, 0.66]) {
        const x = 2.6 + 3.4 * t;
        const y = floor + (gallery - floor) * t;
        line(
          [
            [x, y, 8.05],
            [x, y + 1.02, 8.05],
          ],
          { alpha: 0.5 },
        );
      }
      face([[2.6, floor, 8.05], [6, gallery, 8.05], railTop[1], railTop[0]], 0.06);
      // Gallery rail.
      line(
        [
          [L, gallery + 1, 6.8],
          [1.6, gallery + 1, 6.8],
          [1.6, gallery + 1, END],
        ],
        { width: 1.5 },
      );
      for (const x of [L + 1.1, L + 2.2, L + 3.3, 1.6]) {
        line(
          [
            [x, gallery, 6.8],
            [x, gallery + 1, 6.8],
          ],
          { alpha: 0.5 },
        );
      }
      face(
        [
          [L, gallery, 6.8],
          [1.6, gallery, 6.8],
          [1.6, gallery + 1, 6.8],
          [L, gallery + 1, 6.8],
        ],
        0.05,
      );
      // Bookshelf on the gallery.
      rectFacing(-1.5, gallery, 1.3, 6.3, END - 0.05);
      for (let i = 1; i < 6; i++) {
        const x = -1.5 + (2.8 * i) / 6;
        line(
          [
            [x, gallery, END - 0.05],
            [x, 6.3, END - 0.05],
          ],
          { alpha: 0.6 },
        );
      }
      for (let i = 1; i < 6; i++) {
        const y = gallery + (2.55 * i) / 6;
        line(
          [
            [-1.5, y, END - 0.05],
            [1.3, y, END - 0.05],
          ],
          { alpha: 0.6 },
        );
      }
      for (let i = 0; i < 26; i++) {
        const x = -1.45 + (2.8 / 6) * Math.floor(random() * 6) + random() * 0.36;
        const y = gallery + (2.55 / 6) * Math.floor(random() * 6);
        line(
          [
            [x, y, END - 0.06],
            [x, y + 0.2 + random() * 0.14, END - 0.06],
          ],
          { alpha: 0.5 },
        );
      }
      // Lattice screen beside the column.
      rectFacing(1.6, floor, 2.5, gallery - 0.3, 7.6);
      for (let y = floor + 0.3; y < gallery - 0.8; y += 0.3) {
        line(
          [
            [1.6, y, 7.6],
            [2.05, y + 0.42, 7.6],
            [2.5, y, 7.6],
          ],
          { alpha: 0.45, width: 0.8 },
        );
      }
      // Painting above the stair.
      rectFacing(4.1, 4.95, 5.7, 6.25, END - 0.05);
      rectFacing(4.2, 5.05, 5.6, 6.15, END - 0.05, { alpha: 0.4 });
      for (const [cx, cy, r, from, to] of [
        [4.75, 5.62, 0.36, 0.4, 5.2],
        [5.05, 5.55, 0.24, 2.4, 7.6],
        [4.95, 5.2, 0.5, 0.5, 2.5],
      ]) {
        line(
          Array.from({ length: 19 }, (_, i) => {
            const angle = from + ((to - from) * i) / 18;
            return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r * 0.8, END - 0.05] as const;
          }),
          { alpha: 0.5 },
        );
      }
    },
    { alpha: 0.85 },
  );

  layer(
    "interior",
    0.85,
    0.925,
    () => {
      // Tub chairs around the coffee tables.
      for (const [cx, cz, turn] of CHAIRS) {
        const from = turn + 0.5;
        const to = turn + Math.PI * 2 - 0.5;
        line(arc(cx, cz, 0.46, from, to, floor + 0.82));
        line(arc(cx, cz, 0.46, from, to, floor + 0.14), { alpha: 0.6 });
        circle(cx, cz, 0.34, floor + 0.44, { alpha: 0.7 });
        for (let i = 0; i <= 9; i++) {
          const angle = from + ((to - from) * i) / 9;
          line(
            [
              [cx + Math.cos(angle) * 0.46, floor + 0.14, cz + Math.sin(angle) * 0.46],
              [cx + Math.cos(angle) * 0.46, floor + 0.82, cz + Math.sin(angle) * 0.46],
            ],
            { alpha: 0.5, width: 0.8 },
          );
        }
        face(arc(cx, cz, 0.34, 0, Math.PI * 2, floor + 0.44, 12), 0.12);
      }
      TABLES.forEach(([x0, z0, x1, z1], i) => {
        const y = floor + (i % 2 ? 0.4 : 0.46);
        rectFlat(x0, z0, x1, z1, y);
        rectFlat(x0, z0, x1, z1, y - 0.05, { alpha: 0.5 });
        for (const [x, z] of [
          [x0 + 0.05, z0 + 0.05],
          [x1 - 0.05, z1 - 0.05],
        ]) {
          line([
            [x, floor, z],
            [x, y - 0.05, z],
          ]);
        }
        face(
          [
            [x0, y, z0],
            [x1, y, z0],
            [x1, y, z1],
            [x0, y, z1],
          ],
          0.16,
        );
      });
      // Spiral chandelier, centred over LAMP.
      rectFlat(LAMP.x - 0.5, LAMP.z - 0.5, LAMP.x + 0.5, LAMP.z + 0.5, ceiling - 0.03);
      for (const [cx, cz, length] of [
        [LAMP.x - 0.25, LAMP.z - 0.2, 2],
        [LAMP.x + 0.25, LAMP.z, 2.3],
        [LAMP.x, LAMP.z + 0.25, 1.6],
      ]) {
        line(
          [
            [cx, ceiling, cz],
            [cx, ceiling - length, cz],
          ],
          { alpha: 0.4 },
        );
        line(
          Array.from({ length: 61 }, (_, i) => {
            const t = i / 60;
            const angle = t * Math.PI * 7;
            const r = 0.2 * (1 - t * 0.6);
            return [cx + Math.cos(angle) * r, ceiling - 0.2 - t * (length - 0.2), cz + Math.sin(angle) * r] as const;
          }),
          { tone: "gold", width: 1.25 },
        );
      }
      // Recessed ceiling light.
      rectFlat(-1.6, 3, 1.6, 5.6, ceiling - 0.02, { tone: "gold", alpha: 0.6 });
    },
    { alpha: 0.85 },
  );

  return { lines, faces, labels };
}

/** Hall seating, shared by the plan and the interior: centre, and the way each chair faces. */
const CHAIRS: readonly (readonly [x: number, z: number, turn: number])[] = [
  [0.5, 4.9, 0],
  [0.6, 6.1, 0],
  [3.5, 4.8, Math.PI],
  [3.6, 6, Math.PI],
];

const TABLES: readonly (readonly [x0: number, z0: number, x1: number, z1: number])[] = [
  [1.4, 4.6, 2.05, 5.2],
  [2.1, 4.7, 2.75, 5.3],
  [1.35, 5.3, 2, 5.9],
  [2.05, 5.4, 2.7, 6],
];

const PLAN_TREES: readonly (readonly [x: number, z: number, r: number])[] = [
  [-7.6, 8.4, 1.5],
  [-8.4, 3.6, 1.2],
  [-6.8, -2.4, 0.9],
  [12.6, 11.4, 1.4],
  [10.6, 6, 1.1],
  [9.2, 1.6, 0.9],
];

/** Taller trees beyond the sheet, for depth behind the house. */
const BACK_TREES: typeof PLAN_TREES = [
  [-13, 13, 2.2],
  [-15.5, 6.5, 1.8],
  [17, 12, 2.1],
  [18.5, 5.5, 1.7],
];
