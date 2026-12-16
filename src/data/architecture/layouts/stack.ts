import type { Box } from '../../../lib/architecture/geometry';

/** The width every narrow drawing is made at. */
export const narrowWidth = 320;

/**
 * Boxes for a top-to-bottom column: each row is [id, height, gap above].
 * The sides stay free for the rails that skip over nodes.
 */
export function stack(
  rows: [id: string, height: number, gap?: number][],
  x = 40,
  width = narrowWidth - 2 * x,
  top = 4,
): Record<string, Box> {
  const boxes: Record<string, Box> = {};
  let y = top;
  for (const [id, height, gap = 44] of rows) {
    if (Object.keys(boxes).length) y += gap;
    boxes[id] = [x, y, width, height];
    y += height;
  }
  return boxes;
}

/** A boundary drawn around the named boxes, with room for its label on top. */
export function around(
  boxes: Record<string, Box>,
  ids: string[],
  pad = 12,
  head = 24,
): Box {
  const all = ids.map((id) => boxes[id]!);
  const left = Math.min(...all.map(([x]) => x)) - pad;
  const top = Math.min(...all.map(([, y]) => y)) - head;
  const right = Math.max(...all.map(([x, , w]) => x + w)) + pad;
  const bottom = Math.max(...all.map(([, y, , h]) => y + h)) + pad;
  return [left, top, right - left, bottom - top];
}
