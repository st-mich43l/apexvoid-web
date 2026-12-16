import type { Box } from '../../../lib/architecture/geometry';
import type { Layout } from '../types';
import { around, stack } from './stack';

const across = { from: 'r', to: 'l' } as const;
const back = { from: 'l', to: 'r' } as const;

const column = [14, 300, 586, 872];
const main = (i: number, y: number): Box => [column[i]!, y, 234, 112];
const lane = (i: number, y: number): Box => [column[i]!, y, 234, 92];

const wideBoxes: Record<string, Box> = {
  pr: main(0, 8),
  checks: main(1, 8),
  environment: main(2, 8),
  build: main(3, 8),
  registry: main(3, 184),
  deploy: main(2, 184),
  verify: main(1, 184),
  health: main(0, 184),
  shared: lane(0, 356),
  sharedhost: lane(1, 356),
  winbuild: lane(0, 504),
  wingates: lane(1, 504),
  winstore: lane(2, 504),
  sitebuild: lane(0, 652),
  sitehost: lane(1, 652),
};

const wide: Layout = {
  view: [1120, 760],
  boxes: wideBoxes,
  routes: {
    validate: across,
    merge: across,
    start: across,
    publish: { from: 'b', to: 't' },
    digest: back,
    rollout: back,
    observe: back,
    'shared-deploy': across,
    gate: across,
    store: across,
    upload: across,
  },
  boundaries: {
    others: around(wideBoxes, ['shared', 'sharedhost'], 14, 30),
    windows: around(wideBoxes, ['winbuild', 'winstore'], 14, 30),
    founder: around(wideBoxes, ['sitebuild', 'sitehost'], 14, 30),
  },
};

const boxes = stack(
  [
    ['pr', 92],
    ['checks', 112, 40],
    ['environment', 112, 40],
    ['build', 112, 40],
    ['registry', 100, 40],
    ['deploy', 92, 40],
    ['verify', 112, 40],
    ['health', 92, 40],
    ['shared', 92, 70],
    ['sharedhost', 92, 36],
    ['winbuild', 92, 68],
    ['wingates', 92, 36],
    ['winstore', 100, 36],
    ['sitebuild', 92, 68],
    ['sitehost', 92, 36],
  ],
  40,
  240,
);

const down = { from: 'b', to: 't' } as const;

const narrow: Layout = {
  view: [320, boxes.sitehost![1] + boxes.sitehost![3] + 16],
  boxes,
  routes: {
    validate: down,
    merge: down,
    start: down,
    publish: down,
    digest: down,
    rollout: down,
    observe: down,
    'shared-deploy': down,
    gate: down,
    store: down,
    upload: down,
  },
  boundaries: {
    others: around(boxes, ['shared', 'sharedhost']),
    windows: around(boxes, ['winbuild', 'winstore']),
    founder: around(boxes, ['sitebuild', 'sitehost']),
  },
};

export const deliveryLayouts = { wide, narrow };
