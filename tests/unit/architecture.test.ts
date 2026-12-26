import { describe, expect, it } from 'vitest';
import {
  diagrams,
  productDiagrams,
  publicDiagrams,
  siteDiagrams,
} from '../../src/data/architecture/registry';
import { verifiedOn } from '../../src/data/architecture/sources';
import type { Diagram, Layout } from '../../src/data/architecture/types';
import { products, visibleProducts } from '../../src/data/products';
import {
  badgePoint,
  routePoints,
  sideOf,
  type Box,
  type Point,
  type Side,
} from '../../src/lib/architecture/geometry';
import { headroom, textHeight } from '../../src/lib/architecture/node-shape';

const layouts = ['wide', 'narrow'] as const;
const every = diagrams.flatMap((diagram) =>
  layouts.map(
    (name) =>
      [`${diagram.id} ${name}`, diagram, diagram.layouts[name]] as const,
  ),
);

/** Whether a straight segment passes through the inside of a box. */
function crosses([ax, ay]: Point, [bx, by]: Point, [x, y, w, h]: Box) {
  const [left, right] = [Math.min(ax, bx), Math.max(ax, bx)];
  const [top, bottom] = [Math.min(ay, by), Math.max(ay, by)];
  return ax === bx
    ? ax > x && ax < x + w && bottom > y && top < y + h
    : ay > y && ay < y + h && right > x && left < x + w;
}
const overlap = (a: Box, b: Box) =>
  a[0] < b[0] + b[2] &&
  b[0] < a[0] + a[2] &&
  a[1] < b[1] + b[3] &&
  b[1] < a[1] + a[3];
const outward: Record<Side, (from: Point, to: Point) => boolean> = {
  l: (a, b) => b[1] === a[1] && b[0] < a[0],
  r: (a, b) => b[1] === a[1] && b[0] > a[0],
  t: (a, b) => b[0] === a[0] && b[1] < a[1],
  b: (a, b) => b[0] === a[0] && b[1] > a[1],
};

const routed = (diagram: Diagram, layout: Layout) =>
  diagram.connections.map((link) => {
    const route = layout.routes[link.id]!;
    const points = routePoints(
      route,
      layout.boxes[link.from]!,
      layout.boxes[link.to]!,
    );
    return { link, route, points };
  });

const texts = (value: unknown): { en: string; vi: string }[] => {
  if (!value || typeof value !== 'object') return [];
  if ('en' in value && 'vi' in value)
    return [value as { en: string; vi: string }];
  return Object.values(value).flatMap(texts);
};

describe('architecture registry', () => {
  it('holds the ten numbered diagrams with unique identities', () => {
    expect(diagrams.map((diagram) => diagram.number)).toEqual(
      Array.from({ length: 10 }, (_, i) => String(i + 1).padStart(2, '0')),
    );
    expect(new Set(diagrams.map((diagram) => diagram.id)).size).toBe(10);
    for (const diagram of diagrams)
      for (const list of [
        diagram.nodes,
        diagram.connections,
        diagram.boundaries ?? [],
      ])
        expect(new Set(list.map((item) => item.id)).size, diagram.id).toBe(
          list.length,
        );
  });

  it('connects only components that exist', () => {
    for (const diagram of diagrams) {
      const ids = new Set(diagram.nodes.map((node) => node.id));
      for (const link of diagram.connections) {
        expect(ids, `${diagram.id} ${link.id}`).toContain(link.from);
        expect(ids, `${diagram.id} ${link.id}`).toContain(link.to);
      }
      for (const boundary of diagram.boundaries ?? [])
        for (const id of boundary.nodes) expect(ids).toContain(id);
    }
  });

  it('illustrates every numbered step with a connection', () => {
    for (const diagram of diagrams) {
      const numbers = diagram.connections.flatMap((link) => link.step ?? []);
      expect(
        [...new Set(numbers)].sort((a, b) => a - b),
        diagram.id,
      ).toEqual(diagram.steps.map((_, i) => i + 1));
    }
  });

  it('says everything in both languages', () => {
    for (const diagram of diagrams) {
      const found = texts({ ...diagram, layouts: undefined });
      expect(found.length).toBeGreaterThan(20);
      for (const { en, vi } of found) {
        expect(en.trim(), diagram.id).not.toBe('');
        expect(vi.trim(), `${diagram.id}: ${en}`).not.toBe('');
      }
    }
  });

  it('names the revision it was checked against', () => {
    expect(verifiedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const diagram of diagrams) {
      expect(diagram.sources.length, diagram.id).toBeGreaterThan(0);
      for (const source of diagram.sources) {
        expect(source.commit).toMatch(/^[0-9a-f]{40}([0-9a-f]{24})?$/);
        expect(source.files.length).toBeGreaterThan(0);
      }
    }
  });

  it('publishes no address, port or private endpoint', () => {
    const published = JSON.stringify(diagrams);
    expect(published).not.toMatch(/\b\d{1,3}(\.\d{1,3}){3}\b/);
    expect(published).not.toMatch(/localhost|\.internal\b|:\d{4,5}\b/i);
    expect(published).not.toMatch(/arn:aws|cloudfront\.net|BEGIN [A-Z ]+KEY/);
  });
});

describe('visibility', () => {
  const hide = (slug: string) =>
    products.map((product) =>
      product.slug === slug
        ? { ...product, visibility: 'private' as const }
        : product,
    );

  it('gives every listed product its diagrams and the site the rest', () => {
    expect(siteDiagrams().map((diagram) => diagram.id)).toEqual([
      'ecosystem',
      'infrastructure',
      'delivery',
      'portfolio',
    ]);
    expect(
      visibleProducts(products).map((product) => [
        product.slug,
        productDiagrams(product.slug).map((diagram) => diagram.number),
      ]),
    ).toEqual([
      ['fate', ['08']],
      ['trading', ['04', '05']],
      ['ledger', ['06', '07']],
      ['photobooth', ['09']],
    ]);
  });

  it.each(['fate', 'trading', 'ledger', 'photobooth'])(
    'removes everything about %s when it is not listed',
    (slug) => {
      const shown = publicDiagrams(hide(slug));
      expect(shown.some((diagram) => diagram.product === slug)).toBe(false);
      for (const diagram of shown) {
        expect(diagram.nodes.some((node) => node.product === slug)).toBe(false);
        const ids = new Set(diagram.nodes.map((node) => node.id));
        for (const link of diagram.connections) {
          expect(ids).toContain(link.from);
          expect(ids).toContain(link.to);
        }
        for (const name of layouts) {
          const layout = diagram.layouts[name];
          expect(Object.keys(layout.boxes).sort()).toEqual([...ids].sort());
          expect(Object.keys(layout.routes).length).toBe(
            diagram.connections.length,
          );
        }
      }
    },
  );
});

describe.each(every)('%s', (_, diagram, layout) => {
  const boxes = Object.entries(layout.boxes);

  it('places every component, connection and boundary', () => {
    expect(Object.keys(layout.boxes).sort()).toEqual(
      diagram.nodes.map((node) => node.id).sort(),
    );
    expect(Object.keys(layout.routes).sort()).toEqual(
      diagram.connections.map((link) => link.id).sort(),
    );
    expect(Object.keys(layout.boundaries ?? {}).sort()).toEqual(
      (diagram.boundaries ?? []).map((area) => area.id).sort(),
    );
  });

  it('keeps components apart and inside the drawing', () => {
    const [width, height] = layout.view;
    for (const [id, [x, y, w, h]] of [
      ...boxes,
      ...Object.entries(layout.boundaries ?? {}),
    ]) {
      expect(x >= 0 && y >= 0, `${id} starts outside`).toBe(true);
      expect(x + w <= width && y + h <= height, `${id} ends outside`).toBe(
        true,
      );
    }
    boxes.forEach(([a, first], i) =>
      boxes.slice(i + 1).forEach(([b, second]) => {
        expect(overlap(first, second), `${a} overlaps ${b}`).toBe(false);
      }),
    );
  });

  it('leaves room for the text of every component', () => {
    for (const node of diagram.nodes) {
      const needed =
        textHeight(!!node.tech, node.lines?.length ?? 0) +
        (headroom[node.type] ?? 0) +
        6;
      expect(layout.boxes[node.id]![3], node.id).toBeGreaterThanOrEqual(needed);
    }
  });

  it('encloses exactly the members of each boundary', () => {
    for (const area of diagram.boundaries ?? []) {
      const [x, y, w, h] = layout.boundaries![area.id]!;
      for (const [id, box] of boxes) {
        const inside =
          box[0] >= x &&
          box[1] >= y &&
          box[0] + box[2] <= x + w &&
          box[1] + box[3] <= y + h;
        if (area.nodes.includes(id))
          expect(inside, `${area.id} misses ${id}`).toBe(true);
        else
          expect(overlap(box, [x, y, w, h]), `${area.id} covers ${id}`).toBe(
            false,
          );
      }
    }
  });

  it('keeps a margin between a boundary and what it encloses', () => {
    for (const area of diagram.boundaries ?? []) {
      const [x, y, w, h] = layout.boundaries![area.id]!;
      for (const id of area.nodes) {
        const [left, top, width, height] = layout.boxes[id]!;
        const margin = Math.min(
          left - x,
          top - y,
          x + w - left - width,
          y + h - top - height,
        );
        expect(margin, `${area.id} hugs ${id}`).toBeGreaterThanOrEqual(8);
      }
    }
  });

  it('draws right-angled arrows that leave and arrive by their sides', () => {
    for (const { link, route, points } of routed(diagram, layout)) {
      for (let i = 1; i < points.length; i++) {
        const [a, b] = [points[i - 1]!, points[i]!];
        expect(a[0] === b[0] || a[1] === b[1], `${link.id} is slanted`).toBe(
          true,
        );
      }
      expect(
        outward[sideOf(route.from)](points[0]!, points[1]!),
        `${link.id} leaves ${link.from} the wrong way`,
      ).toBe(true);
      expect(
        outward[sideOf(route.to)](points.at(-1)!, points.at(-2)!),
        `${link.id} enters ${link.to} the wrong way`,
      ).toBe(true);
    }
  });

  it('routes no arrow through a component', () => {
    for (const { link, points } of routed(diagram, layout))
      for (let i = 1; i < points.length; i++)
        for (const [id, box] of boxes)
          expect(
            crosses(points[i - 1]!, points[i]!, box),
            `${link.id} crosses ${id}`,
          ).toBe(false);
  });

  it('keeps step numbers clear of components and of each other', () => {
    const badges = routed(diagram, layout)
      .filter(({ link }) => link.step)
      .map(({ link, route, points }) => {
        const [x, y] = badgePoint(route, points);
        return [link.id, [x - 11, y - 11, 22, 22] as Box] as const;
      });
    badges.forEach(([id, badge], i) => {
      for (const [node, box] of boxes)
        expect(overlap(badge, box), `number of ${id} on ${node}`).toBe(false);
      for (const [other, second] of badges.slice(i + 1))
        expect(overlap(badge, second), `numbers of ${id}, ${other}`).toBe(
          false,
        );
    });
  });
});
