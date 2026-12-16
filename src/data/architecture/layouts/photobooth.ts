import type { Layout } from '../types';
import { around, stack } from './stack';

const wide: Layout = {
  view: [1120, 560],
  boxes: {
    studio: [24, 46, 210, 80],
    booth: [24, 144, 210, 80],
    bridge: [300, 82, 200, 108],
    session: [590, 80, 260, 112],
    camera: [590, 270, 260, 108],
    metadata: [24, 278, 230, 90],
    media: [300, 278, 220, 90],
    enhance: [24, 444, 230, 90],
    compose: [300, 444, 220, 90],
    print: [590, 444, 260, 90],
    canon: [920, 236, 196, 72],
    webcam: [920, 336, 196, 72],
    printer: [920, 453, 196, 72],
  },
  routes: {
    operate: {
      from: ['r', 86],
      to: ['l', 118],
      via: [
        [268, 86],
        [268, 118],
      ],
    },
    guest: {
      from: ['r', 184],
      to: ['l', 154],
      via: [
        [268, 184],
        [268, 154],
      ],
      badge: [268, 169],
    },
    call: { from: ['r', 136], to: ['l', 136] },
    shoot: { from: 'b', to: 't' },
    'canon-link': {
      from: ['r', 300],
      to: ['l', 272],
      via: [
        [886, 300],
        [886, 272],
      ],
    },
    'webcam-link': {
      from: ['r', 346],
      to: ['l', 372],
      via: [
        [886, 346],
        [886, 372],
      ],
    },
    originals: {
      from: ['l', 324],
      to: ['r', 324],
      label: [555, 314, 'middle'],
    },
    record: {
      from: ['b', 640],
      to: ['t', 139],
      via: [
        [640, 244],
        [139, 244],
      ],
      label: [380, 238, 'middle'],
    },
    chosen: {
      from: ['b', 330],
      to: ['t', 139],
      via: [
        [330, 406],
        [139, 406],
      ],
      badge: [234, 406],
    },
    plain: { from: ['b', 410], to: ['t', 410] },
    graded: { from: 'r', to: 'l', badge: [277, 489] },
    save: { from: ['t', 485], to: ['b', 485], badge: [485, 406] },
    send: { from: 'r', to: 'l', badge: [555, 489] },
    paper: { from: 'r', to: 'l' },
  },
  boundaries: { app: [6, 8, 866, 546] },
};

// The camera adapters come last inside the application so that all the
// hardware can sit together below its boundary.
const s = stack(
  [
    ['studio', 62, 0],
    ['bridge', 92, 40],
    ['session', 112, 40],
    ['metadata', 74, 40],
    ['media', 74, 36],
    ['enhance', 74, 40],
    ['compose', 74, 40],
    ['print', 74, 40],
    ['camera', 92, 36],
    ['canon', 58, 52],
    ['printer', 46, 40],
  ],
  44,
  232,
  32,
);
// The two screens, and the two kinds of camera, sit side by side.
const [, screenY, , screenH] = s.studio!;
s.studio = [44, screenY, 108, screenH];
s.booth = [168, screenY, 108, screenH];
const [, cameraY, , cameraH] = s.canon!;
s.canon = [44, cameraY, 108, cameraH];
s.webcam = [168, cameraY, 108, cameraH];

const narrow: Layout = {
  view: [320, s.printer![1] + s.printer![3] + 16],
  boxes: s,
  routes: {
    operate: { from: ['b', 98], to: ['t', 98] },
    guest: { from: ['b', 222], to: ['t', 222] },
    call: { from: 'b', to: 't' },
    shoot: { from: 'l', to: 'l', rail: 16 },
    'canon-link': { from: ['b', 98], to: ['t', 98] },
    'webcam-link': { from: ['b', 222], to: ['t', 222] },
    originals: { from: 'r', to: ['r', s.media![1] + 24], rail: 306 },
    record: { from: 'b', to: 't' },
    chosen: { from: 'b', to: 't' },
    plain: {
      from: ['l', s.media![1] + 50],
      to: ['l', s.compose![1] + 24],
      rail: 30,
    },
    graded: { from: 'b', to: 't' },
    save: {
      from: ['r', s.compose![1] + 24],
      to: ['r', s.media![1] + 50],
      rail: 292,
    },
    send: { from: 'b', to: 't' },
    paper: { from: ['l', s.print![1] + 50], to: 'l', rail: 30 },
  },
  boundaries: { app: around(s, ['studio', 'booth', 'camera'], 40, 28) },
};

export const photoboothLayouts = { wide, narrow };
