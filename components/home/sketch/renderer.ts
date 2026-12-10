import type { Camera, Vec3 } from "./camera";
import { clamp, smooth } from "./math";
import { buildScene, CRANE, HINGE, LAMP, type Group, type SketchLine, type Tone } from "./scene";

/** Same values as --charcoal, --ivory and --gold in globals.css. */
const CHARCOAL = "23, 22, 20";
const TONES: Record<Tone, string> = { ivory: "243, 238, 231", gold: "230, 197, 128" };

/** Warm bulb light. --gold itself turns olive when it is thin over charcoal. */
const LIGHT = "255, 178, 100";

/** Anything closer to the camera than this (metres) is cut off. */
const NEAR = 0.2;

/** Canvas pixels are capped so large high-density screens stay smooth. */
const MAX_PIXELS = 5_000_000;

interface Turn {
  x: number;
  z: number;
  cos: number;
  sin: number;
}

/** Each stroke starts quickly and settles, like a hand finishing a line. */
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Everything that changes from one frame of the drawing to the next. */
export interface SketchView {
  camera: Camera;
  /** Drawing progress, 0–1: how much of each line is drawn (see scene.ts). */
  p: number;
  opacity: Record<Group, number>;
  /** 0 is off, 1 is the hall's light fully on. */
  light: number;
  /** Radians. */
  craneTurn: number;
  doorTurn: number;
  /** The gold point: its height above the ground, and how visible it is. */
  point: { y: number; alpha: number };
}

export interface SketchRenderer {
  resize(width: number, height: number, density: number): void;
  draw(view: SketchView): void;
}

export function createSketchRenderer(canvas: HTMLCanvasElement, fontFamily: string): SketchRenderer | null {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) return null;
  const ctx = context;

  const scene = buildScene();
  let width = 0;
  let height = 0;
  let density = 1;
  let camera: Camera;

  // The last point converted to camera space. Reused, so drawing a frame
  // doesn't allocate thousands of small arrays.
  let vx = 0;
  let vy = 0;
  let vz = 0;
  const toView = (x: number, y: number, z: number) => {
    const dx = x - camera.position[0];
    const dy = y - camera.position[1];
    const dz = z - camera.position[2];
    vx = dx * camera.right[0] + dy * camera.right[1] + dz * camera.right[2];
    vy = dx * camera.up[0] + dy * camera.up[1] + dz * camera.up[2];
    vz = dx * camera.forward[0] + dy * camera.forward[1] + dz * camera.forward[2];
  };
  const screenX = (x: number, z: number) => camera.cx + (camera.f * x) / z;
  const screenY = (y: number, z: number) => camera.cy - (camera.f * y) / z;

  /** Like `toView`, for a point that may be turned around an upright axis first. */
  const toViewTurned = ([x, y, z]: Vec3, turn: Turn | undefined) => {
    if (!turn) return toView(x, y, z);
    const dx = x - turn.x;
    const dz = z - turn.z;
    toView(turn.x + dx * turn.cos - dz * turn.sin, y, turn.z + dx * turn.sin + dz * turn.cos);
  };

  /** Adds the drawn part of a line to `path`. */
  function trace(path: Path2D, line: SketchLine, amount: number, turn: Turn | undefined) {
    const { points, lengths, bow } = line;
    const drawn = amount * lengths[lengths.length - 1];

    toViewTurned(points[0], turn);
    let ax = vx;
    let ay = vy;
    let az = vz;
    let connected = false;

    for (let i = 1; i < points.length && lengths[i - 1] < drawn; i++) {
      toViewTurned(points[i], turn);
      const t = Math.min(1, (drawn - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1));
      const bx = ax + (vx - ax) * t;
      const by = ay + (vy - ay) * t;
      const bz = az + (vz - az) * t;

      if (az < NEAR && bz < NEAR) {
        connected = false;
      } else {
        const cutStart = az < NEAR ? (NEAR - az) / (bz - az) : 0;
        const cutEnd = bz < NEAR ? (NEAR - az) / (bz - az) : 1;
        const sz = az + (bz - az) * cutStart;
        const ez = az + (bz - az) * cutEnd;
        const x0 = screenX(ax + (bx - ax) * cutStart, sz);
        const y0 = screenY(ay + (by - ay) * cutStart, sz);
        const x1 = screenX(ax + (bx - ax) * cutEnd, ez);
        const y1 = screenY(ay + (by - ay) * cutEnd, ez);
        if (!connected || cutStart > 0) path.moveTo(x0, y0);
        if (bow) {
          const length = Math.hypot(x1 - x0, y1 - y0) || 1;
          const bend = bow * Math.min(1, length / 160);
          path.quadraticCurveTo(
            (x0 + x1) / 2 - ((y1 - y0) / length) * bend,
            (y0 + y1) / 2 + ((x1 - x0) / length) * bend,
            x1,
            y1,
          );
        } else {
          path.lineTo(x1, y1);
        }
        connected = cutEnd === 1;
      }

      ax = bx;
      ay = by;
      az = bz;
    }
  }

  /** Fills a flat shape, cutting off whatever is behind the camera. */
  function fillFace(points: Vec3[], alpha: number, turn: Turn | undefined) {
    const clipped: [number, number, number][] = [];
    const view = points.map((point) => {
      toViewTurned(point, turn);
      return [vx, vy, vz] as [number, number, number];
    });
    view.forEach((current, i) => {
      const next = view[(i + 1) % view.length];
      if (current[2] >= NEAR) clipped.push(current);
      if (current[2] >= NEAR !== next[2] >= NEAR) {
        const t = (NEAR - current[2]) / (next[2] - current[2]);
        clipped.push([current[0] + (next[0] - current[0]) * t, current[1] + (next[1] - current[1]) * t, NEAR]);
      }
    });
    if (clipped.length < 3) return;
    ctx.beginPath();
    clipped.forEach(([x, y, z], i) => {
      if (i === 0) ctx.moveTo(screenX(x, z), screenY(y, z));
      else ctx.lineTo(screenX(x, z), screenY(y, z));
    });
    ctx.closePath();
    ctx.fillStyle = `rgba(${TONES.ivory}, ${alpha})`;
    ctx.fill();
  }

  /** A soft pool of warm light around a point in the world. */
  function glow(x: number, y: number, z: number, radius: number, alpha: number, squash = 1) {
    toView(x, y, z);
    if (vz < NEAR || alpha <= 0) return;
    ctx.save();
    ctx.translate(screenX(vx, vz), screenY(vy, vz));
    ctx.scale(1, squash);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    gradient.addColorStop(0, `rgba(${LIGHT}, ${alpha})`);
    gradient.addColorStop(0.35, `rgba(${LIGHT}, ${alpha * 0.36})`);
    gradient.addColorStop(1, `rgba(${LIGHT}, 0)`);
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = gradient;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
  }

  function drawLabels(p: number, sheetOpacity: number) {
    // Lettering only makes sense while the sheet is seen from straight above.
    const facing = smooth(82, 89, camera.elevation) * sheetOpacity;
    if (facing <= 0.01) return;
    for (const label of scene.labels) {
      const alpha = facing * label.alpha * smooth(label.start, label.end, p);
      if (alpha <= 0.01) continue;
      const [x, y, z] = label.origin;
      toView(x, y, z);
      if (vz < NEAR) continue;
      const x0 = screenX(vx, vz);
      const y0 = screenY(vy, vz);
      const size = (camera.f / vz) * label.size;
      ctx.save();
      ctx.translate(x0, y0);
      toView(x + 1, y, z);
      ctx.rotate(Math.atan2(screenY(vy, vz) - y0, screenX(vx, vz) - x0));
      ctx.font = `500 ${size}px ${fontFamily}`;
      ctx.letterSpacing = `${size * 0.14}px`;
      ctx.fillStyle = `rgba(${TONES.ivory}, ${alpha})`;
      ctx.fillText(label.text, 0, 0);
      ctx.restore();
    }
  }

  return {
    resize(nextWidth, nextHeight, nextDensity) {
      width = nextWidth;
      height = nextHeight;
      density = Math.min(nextDensity, 2, Math.sqrt(MAX_PIXELS / Math.max(1, width * height)));
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
    },

    draw(view) {
      if (width === 0 || height === 0) return;
      camera = view.camera;
      const { p, light, opacity } = view;

      ctx.setTransform(density, 0, 0, density, 0, 0);
      ctx.fillStyle = `rgb(${CHARCOAL})`;
      ctx.fillRect(0, 0, width, height);

      const turnAround = (pivot: { x: number; z: number }, angle: number): Turn => ({
        x: pivot.x,
        z: pivot.z,
        cos: Math.cos(angle),
        sin: Math.sin(angle),
      });
      const turns: Partial<Record<Group, Turn>> = {
        crane: turnAround(CRANE, view.craneTurn),
        door: turnAround(HINGE, view.doorTurn),
      };

      // Light first, so the lines stay crisp on top of it.
      const reach = Math.max(width, height);
      glow(LAMP.x, LAMP.y, LAMP.z, reach * 0.62, light * 0.42);
      glow(LAMP.x, 0.35, LAMP.z, reach * 0.42, light * 0.3, 0.3);

      for (const face of scene.faces) {
        const alpha = face.alpha * opacity[face.group] * smooth(face.start, face.end, p);
        if (alpha > 0.004) fillFace(face.points, alpha * (1 + light * 0.6), turns[face.group]);
      }

      // Strokes that share a style go into one path: far fewer canvas calls.
      const strokes = new Map<string, { path: Path2D; style: string; width: number }>();
      for (const line of scene.lines) {
        if (p <= line.start) continue;
        let alpha = line.alpha * opacity[line.group];
        if (alpha <= 0.01) continue;
        if (line.tone === "gold") alpha *= 0.4 + light * 0.6;

        // Farther lines are fainter and thinner.
        const middle = line.points[line.points.length >> 1];
        toView(middle[0], middle[1], middle[2]);
        const distance = Math.max(vz, 0) / camera.dist;
        alpha = Math.round(clamp(alpha * clamp(1.34 - distance * 0.36, 0.35)) * 24) / 24;
        if (alpha === 0) continue;
        const weight = Math.round(line.width * clamp(1.25 - distance * 0.22, 0.75, 1.3) * 4) / 4;

        const key = `${line.tone}${alpha}/${weight}`;
        let stroke = strokes.get(key);
        if (!stroke) {
          stroke = { path: new Path2D(), style: `rgba(${TONES[line.tone]}, ${alpha})`, width: weight };
          strokes.set(key, stroke);
        }
        const amount = easeOut(clamp((p - line.start) / (line.end - line.start)));
        trace(stroke.path, line, amount, turns[line.group]);
      }
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const stroke of strokes.values()) {
        ctx.strokeStyle = stroke.style;
        ctx.lineWidth = stroke.width;
        ctx.stroke(stroke.path);
      }

      drawLabels(p, opacity.sheet);

      const { y: pointY, alpha: pointAlpha } = view.point;
      if (pointAlpha <= 0.004) return;
      glow(LAMP.x, pointY, LAMP.z, 46 + light * 70, (0.5 + light * 0.4) * pointAlpha);
      toView(LAMP.x, pointY, LAMP.z);
      if (vz > NEAR) {
        ctx.beginPath();
        ctx.arc(screenX(vx, vz), screenY(vy, vz), 4 + light * 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${TONES.gold}, ${pointAlpha})`;
        ctx.fill();
      }
    },
  };
}
