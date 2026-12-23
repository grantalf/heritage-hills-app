/** Average letter width of the bold label font, as a share of its size. */
const LETTER = 0.6;
/** The rounded highlight behind the icon. A tab is never narrower than this. */
export const TAB_MIN_WIDTH = 48;
const GAP = 6;
const SMALLEST = 11;

export const tabWidth = (label: string, size: number) => Math.max(TAB_MIN_WIDTH, label.length * LETTER * size) + GAP;

/**
 * The largest size, up to `wanted`, at which every tab label fits on one line.
 * Labels used to break in the middle of a word on small phones (R-10).
 */
export function tabLabelSize(labels: readonly string[], wanted: number, barWidth: number): number {
  let size = wanted;
  while (size > SMALLEST && labels.reduce((sum, l) => sum + tabWidth(l, size), 0) > barWidth) size -= 0.5;
  return Math.max(SMALLEST, size);
}
