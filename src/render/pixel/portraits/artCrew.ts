// Portrait art for the Captain and the people of the surface and spine: Captain, Wick, First Mate, Cartographer, Pilgrim.
import { TONE } from '../ramp';
import { box, dot, ell, poly, type PortraitArt, type PortraitOp } from './paint';

/** Shoulders, neck and head every human bust starts from. */
export const bust = (cloth: string, skin: string, shoulderRx = 10.5): PortraitOp[] => [
  ell(cloth, 12, 23, shoulderRx, 6.5),
  box(skin, 10, 14, 4, 3),
  ell(skin, 12, 10, 4.6, 5.2),
];

/** Two dark eyes at the same height. */
export const eyes = (slot: string, y: number, tone: number = TONE.Darkest): PortraitOp[] => [dot(slot, 10, y, tone), dot(slot, 13, y, tone)];

export const CAPTAIN: PortraitArt = {
  colors: { s: '#d9a066', h: '#4a3020', c: '#1f6a8a', a: '#f2cc6b', b: '#14405a', k: '#1a1210' },
  ops: [
    ...bust('c', 's'),
    ell('a', 4.8, 18.4, 2.6, 1.5),
    ell('a', 19.2, 18.4, 2.6, 1.5),
    dot('a', 12, 19, TONE.Lightest),
    dot('a', 12, 21, TONE.Lightest),
    ell('h', 7.7, 10, 1.1, 3),
    ell('h', 16.3, 10, 1.1, 3),
    ell('b', 12, 4.8, 6.2, 3),
    box('a', 6.2, 6.2, 11.6, 1.2),
    poly('b', [6, 7.4], [18, 7.4], [20, 9], [4, 9]),
    dot('a', 12, 4, TONE.Lightest),
    ...eyes('k', 10),
    dot('k', 12, 13, TONE.Base),
  ],
};

export const WICK: PortraitArt = {
  colors: { s: '#d9a066', h: '#a89880', c: '#3b5b7a', a: '#ffd24a', b: '#5a3a24', k: '#1a1210' },
  ops: [
    ...bust('c', 's', 9.5),
    ell('h', 12, 14.2, 3.9, 2.9),
    box('b', 3, 16, 1, 6),
    poly('b', [4, 16], [8, 16], [8, 18], [4, 18]),
    ell('b', 12, 6.4, 8.6, 1.7),
    poly('b', [8, 6.4], [9, 1.5], [15, 1.5], [16, 6.4]),
    box('a', 8.4, 4.6, 7.2, 1.1),
    ...eyes('k', 9),
    box('b', 17.4, 15, 5, 1),
    box('a', 17.8, 16, 4.2, 4.6),
    dot('a', 19, 17, TONE.Specular),
    dot('a', 20, 18, TONE.Specular),
    box('b', 17.4, 20.6, 5, 1),
    box('b', 19.4, 13.4, 1, 1.8),
  ],
};

export const FIRST_MATE: PortraitArt = {
  colors: { m: '#c8963c', c: '#2f4a5a', g: '#4fe0d0', r: '#7a5a24', s: '#d9a066', k: '#1a1210' },
  ops: [
    ell('c', 12, 23, 10.5, 6.5),
    ell('m', 12, 17.2, 6.8, 2.2),
    ell('m', 12, 9.2, 7.8, 7.6),
    ell('g', 12, 9.4, 5, 4.8),
    ell('s', 12, 10, 2.8, 3.4),
    ...eyes('k', 9),
    dot('g', 9, 6, TONE.Specular),
    dot('g', 10, 6, TONE.Specular),
    dot('r', 4, 9, TONE.Lightest),
    dot('r', 20, 9, TONE.Lightest),
    dot('r', 12, 2, TONE.Lightest),
    dot('r', 7, 3, TONE.Lightest),
    dot('r', 17, 3, TONE.Lightest),
    box('m', 18.5, 6, 3.5, 2.4),
    ell('r', 20.4, 16, 2.1, 3.8),
    box('r', 19, 9, 1.4, 4),
  ],
};

export const CARTOGRAPHER: PortraitArt = {
  colors: { s: '#c99a6a', h: '#e0dccb', c: '#8c3a2a', a: '#e8d9b5', g: '#f2cc6b', l: '#bfe8f0', k: '#1a1210' },
  ops: [
    ...bust('c', 's'),
    ell('h', 12, 5.4, 5.4, 2.6),
    ell('h', 7.4, 9, 1.4, 3.6),
    ell('h', 16.6, 9, 1.4, 3.6),
    poly('h', [7, 5.5], [4.5, 2], [9, 3.8]),
    poly('h', [17, 5.5], [19.5, 2], [15, 3.8]),
    ell('g', 10.5, 9.6, 2.3, 2.1),
    ell('g', 13.5, 9.6, 2.3, 2.1),
    ell('l', 10.5, 9.6, 1.5, 1.3),
    ell('l', 13.5, 9.6, 1.5, 1.3),
    dot('k', 10, 9, TONE.Darkest),
    dot('k', 13, 9, TONE.Darkest),
    dot('g', 12, 9, TONE.Base),
    dot('h', 12, 13, TONE.Lightest),
    poly('a', [15, 17.5], [17.5, 18], [23.5, 11], [21, 9.5]),
    box('c', 20.4, 9.2, 3.4, 1.4),
  ],
};

export const PILGRIM: PortraitArt = {
  colors: { s: '#c99a6a', c: '#3a7a8a', h: '#dcc58c', b: '#8a6a30', a: '#3dd9a0', k: '#1a1210' },
  ops: [
    ...bust('c', 's'),
    ...eyes('k', 10),
    dot('k', 12, 13, TONE.Base),
    poly('h', [12, 0], [19.5, 7.5], [4.5, 7.5]),
    ell('h', 12, 7.8, 11.6, 2.3),
    box('b', 6.6, 6.2, 10.8, 0.9),
    dot('b', 12, 3, TONE.Darkest),
    dot('b', 10, 5, TONE.Darkest),
    dot('b', 14, 5, TONE.Darkest),
    poly('a', [17, 6.5], [19, 0.5], [21.5, 4], [18.5, 8.5]),
    dot('a', 19, 4, TONE.Specular),
  ],
};
