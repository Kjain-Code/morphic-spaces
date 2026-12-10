/** The house at the top of /projects. projects-opening.module.css has a cut-out traced from its photo. */
export const OPENING_PROJECT_ID = "residence-at-banur";

export interface WalkItem {
  id: string;
  /** The photo's width ÷ height. */
  ratio: number;
  /** Photo height in the walk, in svh. */
  height: number;
  /** Hung high, or standing low. */
  hang: "high" | "low";
}

/** The sideways walk. Mixes homes, interiors and commercial work, and tall, square and wide photos. */
export const WALK: WalkItem[] = [
  { id: "147p-panchkula", ratio: 1289 / 1221, height: 62, hang: "low" },
  { id: "residence-at-karnal", ratio: 1672 / 941, height: 52, hang: "low" },
  { id: "residence-at-mohali", ratio: 1448 / 1086, height: 64, hang: "high" },
  { id: "residence-at-banur-interior", ratio: 1774 / 887, height: 46, hang: "low" },
  { id: "arora-residence-panchkula", ratio: 1512 / 1040, height: 60, hang: "high" },
  { id: "96-20-gurugram", ratio: 1920 / 1080, height: 54, hang: "low" },
];
