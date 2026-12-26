/**
 * Every diagram, once. Pages and the homepage render from here; product
 * diagrams follow their product's visibility.
 */
import { products, visibleProducts, type Product } from '../products';
import { delivery } from './delivery';
import { ecosystem } from './ecosystem';
import { fate } from './fate';
import { infrastructure } from './infrastructure';
import { bankSync, ledger } from './ledger';
import { photobooth } from './photobooth';
import { portfolio } from './portfolio';
import { tradingLifecycle, tradingSystem } from './trading';
import type { Diagram, Layout } from './types';

export const diagrams: Diagram[] = [
  ecosystem,
  infrastructure,
  delivery,
  tradingSystem,
  tradingLifecycle,
  ledger,
  bankSync,
  fate,
  photobooth,
  portfolio,
];

const pick = <T>(record: Record<string, T>, keep: Set<string>) =>
  Object.fromEntries(Object.entries(record).filter(([id]) => keep.has(id)));

/**
 * The diagram without anything that belongs to a product that is not listed:
 * its nodes, their connections and any boundary left empty.
 */
function redact(diagram: Diagram, listed: Set<string>): Diagram {
  const nodes = diagram.nodes.filter(
    (node) => !node.product || listed.has(node.product),
  );
  if (nodes.length === diagram.nodes.length) return diagram;
  const ids = new Set(nodes.map((node) => node.id));
  const connections = diagram.connections.filter(
    (link) => ids.has(link.from) && ids.has(link.to),
  );
  const boundaries = diagram.boundaries?.filter((boundary) =>
    boundary.nodes.some((id) => ids.has(id)),
  );
  const links = new Set(connections.map((link) => link.id));
  const areas = new Set(boundaries?.map((boundary) => boundary.id));
  const layout = (value: Layout): Layout => ({
    view: value.view,
    boxes: pick(value.boxes, ids),
    routes: pick(value.routes, links),
    boundaries: pick(value.boundaries ?? {}, areas),
  });
  // A step is only kept while something still illustrates it.
  const used = [
    ...new Set(connections.flatMap((link) => link.step ?? [])),
  ].sort((a, b) => a - b);
  return {
    ...diagram,
    nodes,
    connections: connections.map((link) => ({
      ...link,
      step: link.step ? used.indexOf(link.step) + 1 : undefined,
    })),
    boundaries,
    steps: used.map((step) => diagram.steps[step - 1]!),
    layouts: {
      wide: layout(diagram.layouts.wide),
      narrow: layout(diagram.layouts.narrow),
    },
  };
}

/** The diagrams that may be published with this set of products. */
export function publicDiagrams(list: Product[] = products): Diagram[] {
  const listed = new Set(visibleProducts(list).map((product) => product.slug));
  return diagrams
    .filter((diagram) => !diagram.product || listed.has(diagram.product))
    .map((diagram) => redact(diagram, listed));
}

export const siteDiagrams = (list: Product[] = products) =>
  publicDiagrams(list).filter((diagram) => !diagram.product);

export const productDiagrams = (slug: string, list: Product[] = products) =>
  publicDiagrams(list).filter((diagram) => diagram.product === slug);
