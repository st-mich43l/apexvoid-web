import type { Box } from './geometry';
import type { NodeType } from '../../data/architecture/types';

/** Heights of the three kinds of text in a node, in drawing units. */
export const rowHeight = { name: 21, tech: 18, line: 18 };

/** Room a shape's own decoration takes above the text. */
export const headroom: Partial<Record<NodeType, number>> = {
  client: 12,
  database: 14,
};

export const textHeight = (tech: boolean, lines: number) =>
  rowHeight.name + (tech ? rowHeight.tech : 0) + lines * rowHeight.line;

/** Outline of a node; extra strokes that tell the types apart come after. */
export function nodeShape(type: NodeType, [x, y, w, h]: Box) {
  const rect = (r: number) =>
    `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}` +
    `Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}` +
    `Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
  switch (type) {
    case 'database': {
      const rx = w / 2;
      return {
        outline:
          `M${x} ${y + 9}a${rx} 9 0 0 1 ${w} 0V${y + h - 9}` +
          `a${rx} 9 0 0 1 ${-w} 0Z`,
        detail: `M${x} ${y + 9}a${rx} 9 0 0 0 ${w} 0`,
      };
    }
    case 'client':
      return { outline: rect(12), detail: `M${x} ${y + 13}H${x + w}` };
    case 'cache':
      return {
        outline: rect(12),
        detail: `M${x + 5} ${y + 5}h${w - 10}v${h - 10}h${10 - w}Z`,
      };
    case 'broker':
      return {
        outline: rect(6),
        detail: `M${x + 8} ${y}v${h}M${x + w - 8} ${y}v${h}`,
      };
    case 'infrastructure':
      return {
        outline:
          `M${x + 14} ${y}H${x + w - 14}L${x + w} ${y + 14}V${y + h - 14}` +
          `L${x + w - 14} ${y + h}H${x + 14}L${x} ${y + h - 14}V${y + 14}Z`,
        detail: undefined,
      };
    case 'hardware':
      return {
        outline: rect(3),
        detail: `M${x} ${y + h - 5}H${x + w}`,
      };
    case 'state':
      return { outline: rect(Math.min(h / 2, 30)), detail: undefined };
    default:
      return { outline: rect(12), detail: undefined };
  }
}
