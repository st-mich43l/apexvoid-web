import type { Box } from '../../../lib/architecture/geometry';
import type { Layout } from '../types';
import { around, stack } from './stack';

const column = [24, 246, 468, 690, 912];
const at = (i: number, y: number, height = 104): Box => [
  column[i]!,
  y,
  184,
  height,
];

const wideBoxes: Record<string, Box> = {
  contract: at(0, 40),
  content: at(1, 40),
  build: at(2, 40),
  checks: at(3, 40),
  terraform: at(4, 40),
  snapshot: at(0, 252),
  cdn: at(1, 252),
  routes: at(2, 252),
  bucket: at(3, 252),
  dns: at(4, 252),
  page: at(0, 428, 84),
  visitor: at(1, 428, 84),
};

const wide: Layout = {
  view: [1120, 536],
  boxes: wideBoxes,
  routes: {
    render: { from: 'r', to: 'l' },
    check: { from: 'r', to: 'l' },
    export: { from: 'l', to: 'r' },
    upload: { from: ['b', 740], to: ['t', 740], label: [720, 196, 'end'] },
    'define-files': {
      from: ['b', 960],
      to: ['t', 824],
      via: [
        [960, 190],
        [824, 190],
      ],
      label: [892, 182, 'middle'],
    },
    'define-dns': { from: ['b', 1030], to: ['t', 1030] },
    visit: { from: 't', to: 'b' },
    route: { from: 'r', to: 'l' },
    read: { from: 'r', to: 'l' },
    lookup: { from: 'r', to: 'b', label: [716, 462, 'middle'] },
    sync: { from: ['b', 160], to: ['t', 160] },
    publish: { from: 'b', to: 't' },
  },
  boundaries: {
    repository: around(
      wideBoxes,
      ['contract', 'content', 'build', 'checks', 'terraform'],
      14,
      30,
    ),
    aws: around(wideBoxes, ['cdn', 'routes', 'bucket', 'dns'], 14, 30),
    apexvoid: around(wideBoxes, ['snapshot', 'page'], 14, 30),
  },
};

const boxes = stack(
  [
    ['terraform', 80],
    ['contract', 92, 24],
    ['content', 92, 40],
    ['build', 80, 40],
    ['checks', 92, 40],
    ['bucket', 92, 70],
    ['routes', 80, 40],
    ['cdn', 92, 40],
    ['dns', 80, 24],
    ['visitor', 76, 48],
    ['snapshot', 92, 56],
    ['page', 76, 40],
  ],
  48,
  224,
  34,
);

const down = { from: 'b', to: 't' } as const;
const up = { from: 't', to: 'b' } as const;

const narrow: Layout = {
  view: [320, boxes.page![1] + boxes.page![3] + 16],
  boxes,
  routes: {
    render: down,
    check: down,
    export: up,
    upload: down,
    'define-files': {
      from: ['r', boxes.terraform![1] + 30],
      to: 'r',
      rail: 296,
    },
    'define-dns': { from: ['r', boxes.terraform![1] + 50], to: 'r', rail: 308 },
    lookup: up,
    visit: { from: 'l', to: 'l', rail: 26 },
    route: up,
    read: up,
    sync: { from: 'l', to: 'l', rail: 11 },
    publish: down,
  },
  boundaries: {
    repository: around(boxes, ['terraform', 'checks']),
    aws: around(boxes, ['bucket', 'dns']),
    apexvoid: around(boxes, ['snapshot', 'page']),
  },
};

export const portfolioLayouts = { wide, narrow };
