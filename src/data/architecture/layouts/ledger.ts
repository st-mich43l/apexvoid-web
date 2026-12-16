import type { Layout } from '../types';
import { around, stack } from './stack';

const ledgerWide: Layout = {
  view: [1120, 500],
  boxes: {
    browser: [0, 182, 148, 90],
    frontend: [222, 172, 196, 110],
    close: [500, 46, 340, 80],
    backend: [500, 162, 340, 130],
    database: [500, 380, 340, 84],
    sepay: [944, 172, 172, 110],
    rates: [944, 380, 172, 84],
  },
  routes: {
    load: { from: ['r', 227], to: ['l', 227] },
    api: { from: ['r', 227], to: ['l', 227] },
    store: { from: 'b', to: 't', badge: [670, 320] },
    snapshot: { from: 'b', to: 't' },
    lookup: {
      from: ['r', 196],
      to: ['l', 196],
      badge: [892, 196],
      label: [892, 178, 'middle'],
    },
    webhook: {
      from: ['l', 258],
      to: ['r', 258],
      badge: [892, 258],
      label: [892, 240, 'middle'],
    },
    fx: {
      from: ['r', 280],
      to: 'l',
      via: [
        [920, 280],
        [920, 422],
      ],
    },
  },
  boundaries: { trust: [476, 12, 388, 476] },
};

const l = stack(
  [
    ['browser', 74],
    ['frontend', 92, 44],
    ['backend', 158, 66],
    ['database', 74, 44],
    ['close', 74, 36],
    ['sepay', 92, 62],
    ['rates', 74, 30],
  ],
  44,
  232,
);

const ledgerNarrow: Layout = {
  view: [320, l.rates![1] + l.rates![3] + 16],
  boxes: l,
  routes: {
    load: { from: 'b', to: 't' },
    api: { from: 'b', to: 't' },
    store: { from: 'b', to: 't' },
    snapshot: { from: 'l', to: ['l', l.backend![1] + 130], rail: 22 },
    lookup: {
      from: ['r', l.backend![1] + 40],
      to: ['r', l.sepay![1] + 26],
      rail: 294,
    },
    webhook: {
      from: ['l', l.sepay![1] + 46],
      to: ['l', l.backend![1] + 60],
      rail: 12,
    },
    fx: { from: ['r', l.backend![1] + 110], to: 'r', rail: 308 },
  },
  boundaries: { trust: around(l, ['backend', 'close'], 8, 26) },
};

export const ledgerLayouts = { wide: ledgerWide, narrow: ledgerNarrow };

const syncWide: Layout = {
  view: [1120, 476],
  boxes: {
    bank: [0, 20, 196, 96],
    sepay: [260, 20, 180, 96],
    endpoint: [504, 20, 250, 96],
    dedupe: [858, 20, 260, 96],
    inbox: [858, 212, 260, 96],
    classify: [560, 212, 250, 96],
    records: [280, 212, 220, 96],
    views: [0, 212, 208, 96],
    balance: [504, 370, 250, 92],
  },
  routes: {
    movement: { from: 'r', to: 'l' },
    call: { from: 'r', to: 'l' },
    check: { from: 'r', to: 'l' },
    accept: { from: 'b', to: 't' },
    sort: { from: 'l', to: 'r' },
    post: { from: 'l', to: 'r' },
    report: { from: 'l', to: 'r', badge: [234, 260] },
    trigger: {
      from: ['b', 532],
      to: ['t', 532],
      label: [544, 344, 'start'],
    },
    query: {
      from: ['l', 396],
      to: ['b', 350],
      via: [
        [262, 396],
        [262, 164],
        [350, 164],
      ],
      badge: [376, 396],
    },
    verified: {
      from: ['l', 438],
      to: ['b', 104],
      label: [360, 458, 'middle'],
    },
  },
};

const s = stack(
  [
    ['bank', 58],
    ['sepay', 74, 40],
    ['endpoint', 92, 40],
    ['dedupe', 74, 40],
    ['inbox', 74, 40],
    ['classify', 74, 40],
    ['records', 74, 40],
    ['views', 74, 40],
    ['balance', 74, 48],
  ],
  44,
  232,
);

const syncNarrow: Layout = {
  view: [320, s.balance![1] + s.balance![3] + 16],
  boxes: s,
  routes: {
    movement: { from: 'b', to: 't' },
    call: { from: 'b', to: 't' },
    check: { from: 'b', to: 't' },
    accept: { from: 'b', to: 't' },
    sort: { from: 'b', to: 't' },
    post: { from: 'b', to: 't' },
    report: { from: 'b', to: 't' },
    trigger: { from: 'r', to: 'r', rail: 300 },
    query: { from: 'l', to: 'l', rail: 20 },
    verified: { from: 't', to: 'b' },
  },
};

export const bankSyncLayouts = { wide: syncWide, narrow: syncNarrow };
