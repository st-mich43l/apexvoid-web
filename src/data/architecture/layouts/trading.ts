import type { Box } from '../../../lib/architecture/geometry';
import type { Layout } from '../types';
import { around, stack } from './stack';

// The composition of the portfolio's drawing of the same system.
const systemWide: Layout = {
  view: [1180, 500],
  boxes: {
    broker: [0, 348, 136, 130],
    executor: [240, 348, 270, 130],
    redis: [240, 226, 720, 72],
    analysis: [240, 46, 270, 130],
    kafka: [566, 46, 150, 130],
    bot: [772, 46, 238, 130],
    postgres: [884, 372, 134, 84],
    telegram: [1064, 76, 116, 70],
  },
  routes: {
    market: {
      from: ['r', 388],
      to: ['l', 388],
      badge: [178, 388],
      label: [178, 366, 'middle'],
    },
    orders: {
      from: ['l', 440],
      to: ['r', 440],
      badge: [178, 440],
      label: [178, 470, 'middle'],
    },
    bars: {
      from: ['t', 320],
      to: ['b', 320],
      badge: [320, 323],
      label: [338, 328, 'start'],
    },
    claim: {
      from: ['b', 450],
      to: ['t', 450],
      badge: [450, 323],
      label: [468, 328, 'start'],
    },
    wake: {
      from: ['t', 375],
      to: ['b', 375],
      badge: [375, 201],
      label: [393, 206, 'start'],
    },
    publish: { from: ['r', 111], to: ['l', 111] },
    consume: { from: ['r', 111], to: ['l', 111] },
    plan: {
      from: ['b', 830],
      to: ['t', 830],
      badge: [830, 201],
      label: [812, 206, 'end'],
    },
    state: {
      from: ['t', 900],
      to: ['b', 900],
      badge: [900, 201],
      label: [916, 206, 'start'],
    },
    ledger: { from: ['b', 990], to: ['t', 990] },
    notify: { from: ['r', 111], to: ['l', 111] },
  },
  boundaries: { runtime: [218, 12, 814, 482] },
};

const boxes: Record<string, Box> = {
  ...stack(
    [
      ['broker', 82],
      ['executor', 140, 80],
      ['redis', 84, 58],
      ['analysis', 140, 58],
      ['kafka', 90, 48],
      ['bot', 140, 48],
      ['postgres', 82, 48],
      ['telegram', 66, 66],
    ],
    40,
    240,
  ),
};

const systemNarrow: Layout = {
  view: [320, boxes.telegram![1] + boxes.telegram![3] + 16],
  boxes,
  routes: {
    market: { from: ['b', 100], to: ['t', 100] },
    orders: { from: ['t', 220], to: ['b', 220] },
    bars: { from: ['b', 100], to: ['t', 100] },
    claim: { from: ['t', 220], to: ['b', 220] },
    wake: { from: 'b', to: 't' },
    publish: { from: 'b', to: 't' },
    consume: { from: 'b', to: 't' },
    plan: { from: 'r', to: 'r', rail: 298 },
    state: { from: 'l', to: 'l', rail: 22 },
    ledger: { from: 'b', to: 't' },
    notify: {
      from: ['r', boxes.bot![1] + 110],
      to: 'r',
      rail: 308,
    },
  },
  boundaries: {
    runtime: around(boxes, ['executor', 'redis', 'postgres'], 26, 30),
  },
};

export const tradingSystemLayouts = {
  wide: systemWide,
  narrow: systemNarrow,
};

const lifecycleWide: Layout = {
  view: [1120, 812],
  boxes: {
    data: [0, 8, 220, 92],
    analyse: [300, 8, 220, 92],
    opportunity: [600, 8, 220, 92],
    kafka: [900, 8, 220, 92],
    ended: [600, 152, 220, 92],
    admission: [900, 304, 220, 92],
    risk: [600, 304, 220, 92],
    plan: [300, 304, 220, 92],
    held: [740, 444, 260, 80],
    claim: [300, 572, 220, 92],
    execution: [600, 572, 220, 92],
    reconcile: [900, 572, 220, 92],
    orderend: [300, 712, 220, 92],
  },
  routes: {
    read: { from: 'r', to: 'l' },
    create: { from: 'r', to: 'l' },
    emit: { from: 'r', to: 'l' },
    consume: { from: 'b', to: 't' },
    eligible: { from: 'l', to: 'r' },
    accepted: { from: 'l', to: 'r' },
    take: { from: 'b', to: 't', badge: [410, 484] },
    submit: { from: 'r', to: 'l' },
    deals: { from: 'r', to: 'l' },
    terminal: { from: 'b', to: 't' },
    withdraw: {
      from: 'l',
      to: 'l',
      rail: 260,
      label: [430, 188, 'middle'],
    },
    'not-admitted': { from: ['b', 950], to: ['t', 950] },
    refused: { from: ['b', 790], to: ['t', 790] },
    'order-ended': { from: 'b', to: 't' },
  },
};

const column = stack(
  [
    ['data', 56],
    ['analyse', 92, 40],
    ['opportunity', 72, 40],
    ['ended', 72, 36],
    ['kafka', 72, 36],
    ['admission', 72, 40],
    ['risk', 72, 40],
    ['held', 72, 36],
    ['plan', 72, 36],
    ['claim', 72, 40],
    ['execution', 72, 40],
    ['reconcile', 72, 40],
    ['orderend', 72, 36],
  ],
  40,
  240,
);

const lifecycleNarrow: Layout = {
  view: [320, column.orderend![1] + column.orderend![3] + 16],
  boxes: column,
  routes: {
    read: { from: 'b', to: 't' },
    create: { from: 'b', to: 't' },
    terminal: { from: 'b', to: 't' },
    emit: { from: 'l', to: 'l', rail: 16 },
    consume: { from: 'b', to: 't' },
    eligible: { from: 'b', to: 't' },
    refused: { from: 'b', to: 't' },
    accepted: { from: 'l', to: 'l', rail: 16 },
    'not-admitted': { from: 'r', to: 'r', rail: 294 },
    take: { from: 'b', to: 't' },
    withdraw: { from: 'r', to: ['r', column.claim![1] + 24], rail: 310 },
    submit: { from: 'b', to: 't' },
    deals: { from: 'b', to: 't' },
    'order-ended': {
      from: ['l', column.claim![1] + 36],
      to: 'l',
      rail: 16,
    },
  },
};

export const lifecycleLayouts = {
  wide: lifecycleWide,
  narrow: lifecycleNarrow,
};
