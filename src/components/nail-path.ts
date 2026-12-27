/** Vertical radius of the top corners, as part of the height. */
export const NAIL_TOP = 0.34;
export const NAIL_BOTTOM = 1 - NAIL_TOP;
/** Width to height of the nail box. */
export const NAIL_ASPECT_RATIO = 7 / 10;

/** The nail outline of the website inside a box, `inset` from its edges. */
export function nailPath(width: number, height: number, inset = 0): string {
  const rx = width / 2 - inset;
  const top = height * NAIL_TOP - inset;
  const bottom = height * NAIL_BOTTOM - inset;
  const middle = height * NAIL_TOP;
  const right = width - inset;
  const center = width / 2;
  return [
    `M${inset} ${middle}`,
    `A${rx} ${top} 0 0 1 ${center} ${inset}`,
    `A${rx} ${top} 0 0 1 ${right} ${middle}`,
    `A${rx} ${bottom} 0 0 1 ${center} ${height - inset}`,
    `A${rx} ${bottom} 0 0 1 ${inset} ${middle}`,
    "Z",
  ].join("");
}
