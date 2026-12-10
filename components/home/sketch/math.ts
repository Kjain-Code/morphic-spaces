export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

/** 0 up to `from`, 1 past `to`, with a soft start and end in between. */
export const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
