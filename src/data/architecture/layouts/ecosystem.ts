import type { Layout } from '../types';
import { around, stack } from './stack';

const wide: Layout = {
  view: [1120, 516],
  boxes: {
    visitor: [0, 200, 140, 84],
    web: [216, 186, 220, 112],
    portfolio: [216, 408, 220, 90],
    knowledge: [560, 40, 250, 84],
    fate: [560, 140, 250, 84],
    ledger: [560, 240, 250, 84],
    photosite: [560, 340, 250, 84],
    bot: [880, 40, 220, 84],
    desktop: [880, 340, 220, 84],
  },
  routes: {
    visit: { from: 'r', to: 'l', badge: [178, 242] },
    'to-knowledge': {
      from: 'r',
      to: 'l',
      via: [
        [496, 242],
        [496, 82],
      ],
      badge: [496, 150],
    },
    'to-fate': {
      from: 'r',
      to: 'l',
      via: [
        [496, 242],
        [496, 182],
      ],
    },
    'to-ledger': {
      from: 'r',
      to: 'l',
      via: [
        [496, 242],
        [496, 282],
      ],
    },
    'to-photosite': {
      from: 'r',
      to: 'l',
      via: [
        [496, 242],
        [496, 382],
      ],
    },
    download: { from: 'r', to: 'l', badge: [847, 382] },
    'to-portfolio': { from: ['b', 276], to: ['t', 276] },
    snapshot: {
      from: ['t', 376],
      to: ['b', 376],
      badge: [376, 353],
      label: [392, 357, 'start'],
    },
  },
  boundaries: {
    products: [540, 8, 290, 432],
    private: [862, 8, 256, 132],
    device: [862, 308, 256, 132],
  },
};

const boxes = stack(
  [
    ['visitor', 66],
    ['web', 94],
    ['portfolio', 70],
    ['knowledge', 70, 62],
    ['fate', 70, 14],
    ['ledger', 70, 14],
    ['photosite', 70, 14],
    ['desktop', 70, 64],
    ['bot', 70, 58],
  ],
  44,
  232,
);

const toProduct = { from: 'l', to: 'l', rail: 16 } as const;

const narrow: Layout = {
  view: [320, boxes.bot![1] + boxes.bot![3] + 16],
  boxes,
  routes: {
    visit: { from: 'b', to: 't' },
    'to-portfolio': { from: ['b', 100], to: ['t', 100] },
    snapshot: { from: ['t', 220], to: ['b', 220] },
    'to-knowledge': toProduct,
    'to-fate': toProduct,
    'to-ledger': toProduct,
    'to-photosite': toProduct,
    download: { from: 'b', to: 't' },
  },
  boundaries: {
    products: around(boxes, ['knowledge', 'fate', 'ledger', 'photosite']),
    device: around(boxes, ['desktop']),
    private: around(boxes, ['bot']),
  },
};

export const ecosystemLayouts = { wide, narrow };
