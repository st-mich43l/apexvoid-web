import type { Layout } from '../types';
import { around, stack } from './stack';

const wide: Layout = {
  view: [1120, 700],
  boxes: {
    calendar: [440, 46, 220, 80],
    school: [700, 46, 220, 80],
    input: [24, 180, 230, 104],
    validate: [302, 180, 220, 104],
    core: [570, 180, 250, 104],
    chart: [868, 180, 230, 104],
    views: [24, 340, 230, 100],
    contracts: [302, 340, 220, 100],
    analysis: [570, 340, 250, 100],
    knowledge: [868, 340, 230, 100],
    narrative: [302, 544, 230, 104],
    mongo: [590, 544, 220, 104],
    model: [880, 544, 218, 104],
  },
  routes: {
    submit: { from: 'r', to: 'l' },
    validated: { from: 'r', to: 'l' },
    dates: { from: ['b', 610], to: ['t', 610] },
    policy: { from: ['b', 780], to: ['t', 780] },
    place: { from: 'r', to: 'l' },
    facts: {
      from: 'b',
      to: ['t', 695],
      via: [
        [983, 312],
        [695, 312],
      ],
      badge: [840, 312],
    },
    doctrine: { from: 'l', to: 'r' },
    release: { from: 'l', to: 'r' },
    render: { from: 'l', to: 'r' },
    show: { from: ['t', 139], to: ['b', 139] },
    ask: {
      from: 'l',
      to: 'l',
      rail: 12,
      label: [24, 520, 'start'],
    },
    prompt: {
      from: ['b', 417],
      to: ['b', 989],
      via: [
        [417, 680],
        [989, 680],
      ],
      badge: [700, 680],
      label: [700, 672, 'middle'],
    },
    stream: {
      from: ['t', 989],
      to: ['t', 480],
      via: [
        [989, 494],
        [480, 494],
      ],
      badge: [760, 494],
    },
    save: { from: 'r', to: 'l' },
  },
  boundaries: {
    browser: [0, 8, 1120, 454],
    server: [278, 510, 556, 154],
  },
};

const b = {
  ...stack(
    [
      ['input', 92, 0],
      ['validate', 74, 40],
      ['calendar', 74, 40],
      ['core', 92, 44],
      ['chart', 74, 40],
      ['knowledge', 74, 36],
      ['analysis', 74, 40],
      ['contracts', 74, 40],
      ['views', 74, 40],
      ['narrative', 92, 78],
      ['mongo', 74, 40],
      ['model', 74, 40],
    ],
    44,
    232,
    32,
  ),
};
// Two sources side by side, with the validated input running between them.
const [, calendarY, , calendarH] = b.calendar!;
b.calendar = [40, calendarY, 112, calendarH];
b.school = [168, calendarY, 112, calendarH];

const narrow: Layout = {
  view: [320, b.model![1] + b.model![3] + 16],
  boxes: b,
  routes: {
    submit: { from: 'b', to: 't' },
    // Numbered above the pair of sources it runs between.
    validated: {
      from: ['b', 160],
      to: ['t', 160],
      badge: [160, calendarY - 20],
    },
    dates: { from: ['b', 98], to: ['t', 98] },
    policy: { from: ['b', 222], to: ['t', 222] },
    place: { from: 'b', to: 't' },
    facts: { from: 'l', to: ['l', b.analysis![1] + 24], rail: 30 },
    doctrine: { from: 'b', to: 't' },
    release: { from: 'b', to: 't' },
    render: { from: 'b', to: 't' },
    show: { from: 'r', to: 'r', rail: 298 },
    ask: { from: 'l', to: 'l', rail: 12 },
    prompt: {
      from: ['r', b.narrative![1] + 46],
      to: 'r',
      rail: 298,
    },
    stream: {
      from: 'l',
      to: ['l', b.narrative![1] + 66],
      rail: 28,
    },
    save: { from: 'b', to: 't' },
  },
  boundaries: {
    browser: around(b, ['input', 'views'], 40, 26),
    server: around(b, ['narrative', 'mongo']),
  },
};

export const fateLayouts = { wide, narrow };
