import type { Layout } from '../types';
import { around, stack } from './stack';

const fromRouter = (y: number) => ({
  from: 'r' as const,
  to: 'l' as const,
  via: [
    [440, 334],
    [440, y],
  ] as [number, number][],
});

const wide: Layout = {
  view: [1120, 700],
  boxes: {
    users: [0, 292, 130, 84],
    router: [200, 270, 196, 128],
    web: [492, 88, 290, 76],
    knowledge: [492, 178, 290, 76],
    fate: [492, 268, 290, 96],
    ledger: [492, 378, 290, 96],
    photosite: [492, 488, 290, 76],
    bot: [492, 578, 290, 108],
    services: [880, 604, 220, 80],
    portfolio: [880, 92, 220, 96],
    desktop: [880, 480, 220, 96],
  },
  routes: {
    https: { from: ['r', 334], to: ['l', 334] },
    'to-web': { ...fromRouter(126), badge: [440, 200] },
    'to-knowledge': fromRouter(216),
    'to-fate': fromRouter(316),
    'to-ledger': fromRouter(426),
    'to-photosite': fromRouter(526),
    'to-portfolio': {
      from: 't',
      // Right of centre, clear of the AWS caption.
      to: ['t', 1040],
      via: [
        [65, 20],
        [1040, 20],
      ],
      badge: [400, 20],
    },
    download: { from: 'r', to: ['l', 526], badge: [831, 526] },
    outbound: { from: ['r', 632], to: ['l', 632], badge: [831, 632] },
  },
  boundaries: {
    vps: [176, 48, 630, 650],
    aws: [862, 48, 256, 156],
    device: [862, 440, 256, 152],
  },
};

const boxes = stack(
  [
    ['users', 66],
    ['router', 116, 44],
    ['web', 76, 48],
    ['knowledge', 76, 14],
    ['fate', 92, 14],
    ['ledger', 92, 14],
    ['photosite', 76, 14],
    ['bot', 112, 14],
    ['services', 70, 58],
    ['desktop', 92, 64],
    ['portfolio', 92, 60],
  ],
  44,
  232,
);

const toProduct = { from: 'l', to: 'l', rail: 16 } as const;

const narrow: Layout = {
  view: [320, boxes.portfolio![1] + boxes.portfolio![3] + 16],
  boxes,
  routes: {
    https: {
      from: 'b',
      to: 't',
      badge: [160, boxes.users![1] + boxes.users![3] + 11],
    },
    'to-web': toProduct,
    'to-knowledge': toProduct,
    'to-fate': toProduct,
    'to-ledger': toProduct,
    'to-photosite': toProduct,
    'to-portfolio': { from: 'r', to: 'r', rail: 308 },
    download: { from: 'r', to: 'r', rail: 292 },
    outbound: { from: 'b', to: 't' },
  },
  boundaries: {
    vps: around(boxes, ['router', 'web', 'bot'], 8),
    device: around(boxes, ['desktop']),
    aws: around(boxes, ['portfolio']),
  },
};

export const infrastructureLayouts = { wide, narrow };
