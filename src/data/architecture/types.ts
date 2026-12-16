import type { Locale } from '../../i18n';
import type { Box, Route } from '../../lib/architecture/geometry';

export type Text = Record<Locale, string>;
/** English and Vietnamese, side by side so neither can be forgotten. */
export const text = (en: string, vi: string): Text => ({ en, vi });

export type NodeType =
  | 'service'
  | 'external'
  | 'database'
  | 'cache'
  | 'broker'
  | 'client'
  | 'infrastructure'
  | 'hardware'
  /** A stage or outcome in a lifecycle rather than a running component. */
  | 'state';

export type ConnectionType =
  /** Synchronous request and response. */
  | 'request'
  /** Asynchronous event. */
  | 'event'
  | 'data'
  /** An instruction to execute something. */
  | 'command'
  /** State reported back. */
  | 'feedback'
  | 'deployment'
  | 'navigation';

export type BoundaryKind = 'runtime' | 'deployment' | 'trust';

export interface ArchitectureNode {
  id: string;
  type: NodeType;
  /** A plain string is a product or service name, the same in every language. */
  name: Text | string;
  /** Technology label. */
  tech?: string;
  /** What is written inside the node; kept short. */
  lines?: Text[];
  /** The explicit responsibility, listed below the drawing. */
  responsibility: Text;
  /** Set when the node belongs to a product, so visibility applies to it. */
  product?: string;
}

export interface Connection {
  id: string;
  from: string;
  to: string;
  type: ConnectionType;
  label: Text;
  /** Number of the step in `steps` that this connection illustrates. */
  step?: number;
}

export interface Boundary {
  id: string;
  kind: BoundaryKind;
  label: Text;
  nodes: string[];
}

export interface Layout {
  view: [width: number, height: number];
  boxes: Record<string, Box>;
  routes: Record<string, Route>;
  boundaries?: Record<string, Box>;
}

export interface Source {
  /** Repository under github.com/st-mich43l. */
  repo: string;
  /** The commit that was read. */
  commit: string;
  files: string[];
}

export interface Diagram {
  id: string;
  /** Position in the showcase, "01" to "09". */
  number: string;
  /** Product slug; the diagram follows that product's visibility. */
  product?: string;
  title: Text;
  description: Text;
  principle: Text;
  nodes: ArchitectureNode[];
  connections: Connection[];
  boundaries?: Boundary[];
  steps: Text[];
  /** Ownership and safety rules that a drawing cannot show. */
  rules?: Text[];
  layouts: { wide: Layout; narrow: Layout };
  sources: Source[];
}
