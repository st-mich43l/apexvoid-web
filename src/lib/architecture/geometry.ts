/**
 * Orthogonal routing for the architecture drawings. Ends are named by node
 * side, so an arrow starts and finishes on a border by construction.
 */
export type Box = [x: number, y: number, width: number, height: number];
export type Point = [x: number, y: number];
export type Side = 't' | 'r' | 'b' | 'l';
/** A side, and optionally the x (top, bottom) or y (left, right) on it. */
export type Port = Side | [side: Side, at: number];

export interface Route {
  from: Port;
  to: Port;
  /** Corners between the ends. A missing elbow is added. */
  via?: Point[];
  /** Runs out to this x and back, to pass nodes between the two ends. */
  rail?: number;
  /** Where the step number sits; the middle of the longest segment if unset. */
  badge?: Point;
  /** Draws the connection's label here. */
  label?: [x: number, y: number, anchor?: 'start' | 'middle' | 'end'];
}

export const sideOf = (port: Port): Side =>
  typeof port === 'string' ? port : port[0];

export function portPoint([x, y, w, h]: Box, port: Port): Point {
  const at = typeof port === 'string' ? undefined : port[1];
  switch (sideOf(port)) {
    case 't':
      return [at ?? x + w / 2, y];
    case 'b':
      return [at ?? x + w / 2, y + h];
    case 'l':
      return [x, at ?? y + h / 2];
    case 'r':
      return [x + w, at ?? y + h / 2];
  }
}

const horizontal = (side: Side) => side === 'l' || side === 'r';

export function routePoints(route: Route, from: Box, to: Box): Point[] {
  const start = portPoint(from, route.from);
  const end = portPoint(to, route.to);
  const via: Point[] =
    route.rail === undefined
      ? (route.via ?? [])
      : [
          [route.rail, start[1]],
          [route.rail, end[1]],
        ];
  const raw: Point[] = [start, ...via, end];
  const points: Point[] = [raw[0]!];
  for (let i = 1; i < raw.length; i++) {
    const [px, py] = points.at(-1)!;
    const [qx, qy] = raw[i]!;
    if (px !== qx && py !== qy) {
      // Arrive the way the target side is entered; otherwise leave the way
      // the source side points.
      const horizontalFirst =
        i === raw.length - 1 && i > 1
          ? !horizontal(sideOf(route.to))
          : horizontal(sideOf(route.from));
      points.push(horizontalFirst ? [qx, py] : [px, qy]);
    }
    points.push([qx, qy]);
  }
  return points;
}

export const pathData = (points: Point[]): string =>
  points
    .map(([x, y], i) => {
      if (!i) return `M${x} ${y}`;
      return y === points[i - 1]![1] ? `H${x}` : `V${y}`;
    })
    .join(' ');

export function badgePoint(route: Route, points: Point[]): Point {
  if (route.badge) return route.badge;
  let best: Point = points[0]!;
  let longest = -1;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1]!;
    const [bx, by] = points[i]!;
    const length = Math.abs(bx - ax) + Math.abs(by - ay);
    if (length > longest) {
      longest = length;
      best = [(ax + bx) / 2, (ay + by) / 2];
    }
  }
  return best;
}
