/**
 * The editorial content shown over the homepage's line drawing (see
 * components/home/sketch). The copy is about the studio, never a description
 * of what is being drawn.
 *
 * Only real client-provided copy is used, in four beats. Each shows between
 * `start` and `end` (scroll progress, 0–1). The long gap before the last beat
 * is deliberate: nothing competes with walking into the house, so the hall's
 * light coming on is the moment people remember.
 *
 * `position` applies on landscape screens, and the drawing's camera
 * (components/home/sketch/camera.ts) is framed around it: move one and the
 * other needs to follow. On portrait screens every beat sits below the drawing.
 */
export type StagePosition = "bottom-left" | "bottom-right" | "top-left" | "top-right" | "center-left" | "center-right";

export interface StageContent {
  start: number;
  end: number;
  position: StagePosition;
  label: string;
  headlineLines: string[];
  supportingText: string;
}

export const STAGE_CONTENT: StageContent[] = [
  {
    // Hero
    start: 0,
    end: 0.165,
    position: "bottom-left",
    label: "Morphic Spaces",
    headlineLines: ["BEYOND FORM.", "SHAPING EXPERIENCE."],
    // Positioning
    supportingText:
      "A premium spatial design studio focused on contemporary residential, commercial and hospitality projects.",
  },
  {
    // Studio introduction
    start: 0.185,
    end: 0.36,
    position: "center-right",
    label: "Studio",
    headlineLines: ["DESIGNING PLACES", "WITH INTENTION."],
    supportingText:
      "Morphic Spaces is a contemporary spatial design studio creating thoughtful environments for living, working and experiencing. We focus on functional planning, refined materiality and attention to detail to give every project its own character.",
  },
  {
    // Design philosophy / approach
    start: 0.385,
    end: 0.6,
    position: "top-left",
    label: "Design Philosophy",
    headlineLines: ["CONSIDERED,", "DISTINCTIVE, TIMELESS."],
    supportingText:
      "We believe good design begins with understanding the people, purpose and context of a place. Our approach combines functionality, proportion, materiality and detail to create work that feels considered, distinctive and timeless.",
  },
  {
    // Closing invitation — the journey's final beat and the homepage's only
    // call to action, since nothing renders below this pinned section (the
    // links are in components/home/stage-content.tsx).
    start: 0.8,
    end: 1,
    position: "bottom-left",
    label: "Begin",
    headlineLines: ["EVERY VISION", "STARTS SOMEWHERE."],
    supportingText:
      "Ours begin with a conversation about your site, your life within it, and the place you want it to become.",
  },
];
