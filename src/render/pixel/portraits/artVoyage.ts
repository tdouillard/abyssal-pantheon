// Portrait art for the voyage crew: Cook, Diver, Navigator, Pearl Merchant, Ghost Captain.
import { TONE } from '../ramp';
import { box, dot, ell, poly, type PortraitArt } from './paint';
import { bust, eyes } from './artCrew';

export const COOK: PortraitArt = {
  colors: { s: '#b8794a', c: '#f0ead8', p: '#7a3a2a', r: '#d33c3c', m: '#9aa0a8', h: '#3a2418', k: '#1a1210' },
  ops: [
    ...bust('c', 's'),
    box('p', 8, 17.5, 8, 6.5),
    ell('r', 12, 5.6, 5.4, 2.2),
    poly('r', [16, 5.2], [19, 3.4], [18.4, 6.4]),
    ...eyes('k', 10),
    box('h', 10, 12.4, 4, 0.8),
    poly('h', [8, 13.4], [16, 13.4], [15, 15.6], [9, 15.6]),
    box('m', 18.8, 11.4, 0.9, 8),
    ell('m', 19.2, 10, 1.7, 1.4),
    dot('m', 19, 9, TONE.Specular),
  ],
};

export const DIVER: PortraitArt = {
  colors: { s: '#6a3a24', c: '#2e4a52', b: '#c9a040', a: '#f2d27a', h: '#140c08', z: '#c97a6a', k: '#1a1210' },
  ops: [
    ...bust('c', 's'),
    ell('h', 12, 6.4, 4.9, 2.6),
    ell('b', 12, 19.6, 5.4, 2.4),
    dot('a', 8, 19.4, TONE.Lightest),
    dot('a', 16, 19.4, TONE.Lightest),
    dot('z', 8, 8.4, TONE.Specular),
    dot('z', 9, 9.4, TONE.Specular),
    dot('z', 9, 10.4, TONE.Lightest),
    ...eyes('k', 10),
    dot('k', 12, 13, TONE.Base),
  ],
};

export const NAVIGATOR: PortraitArt = {
  colors: { s: '#e0b08a', c: '#5a4a3a', n: '#1e2a5a', h: '#5a3a1e', f: '#d4b060', l: '#9fe0ff', a: '#fff1a8', k: '#1a1210' },
  ops: [
    ...bust('c', 's'),
    ell('h', 12, 5.8, 6.2, 3.2),
    poly('h', [6, 7], [5.4, 2.4], [8.6, 3.6], [9.6, 0.4], [12, 2.8], [14.6, 0.6], [15.4, 3.8], [18.4, 2.2], [18, 6.6]),
    ell('f', 9.2, 10, 2.2, 2.2),
    ell('f', 14.8, 10, 2.2, 2.2),
    ell('l', 9.2, 10, 1.4, 1.4),
    ell('l', 14.8, 10, 1.4, 1.4),
    box('f', 11.2, 9.6, 1.6, 0.8),
    dot('k', 9, 10),
    dot('k', 15, 10),
    poly('n', [6.4, 15], [17.6, 15], [16.4, 19.6], [7.6, 19.6]),
    poly('n', [15, 18.6], [18.4, 18.4], [19.6, 23.2], [16.4, 23.2]),
    dot('a', 9, 17, TONE.Specular),
    dot('a', 13, 19, TONE.Specular),
    dot('a', 17, 16, TONE.Lightest),
    dot('a', 17, 21, TONE.Specular),
  ],
};

export const PEARL_MERCHANT: PortraitArt = {
  colors: { s: '#e6b89a', h: '#e8e4f0', w: '#2aa8a0', p: '#f4efe6', a: '#e8c26a', r: '#c0506a', k: '#1a1210' },
  ops: [
    ...bust('w', 's'),
    ell('h', 12, 5.6, 5.6, 3.2),
    ell('h', 12, 1.8, 2.2, 2),
    ell('h', 6.6, 10, 1.6, 4),
    ell('h', 17.4, 10, 1.6, 4),
    ell('p', 7.8, 16, 0.9, 0.9),
    ell('p', 9.6, 17.4, 0.9, 0.9),
    ell('p', 12, 18.2, 0.9, 0.9),
    ell('p', 14.4, 17.4, 0.9, 0.9),
    ell('p', 16.2, 16, 0.9, 0.9),
    ell('a', 6.4, 12.4, 0.8, 1.1),
    ell('a', 17.6, 12.4, 0.8, 1.1),
    ...eyes('k', 10),
    box('r', 11, 13, 2, 0.9),
  ],
};

export const GHOST_CAPTAIN: PortraitArt = {
  colors: { s: '#a8f0f0', h: '#2a2e3a', c: '#3a3a4a', d: '#202430', g: '#6affff', k: '#1a1210' },
  ops: [
    ...bust('c', 's'),
    poly('d', [9, 15.5], [12, 21], [15, 15.5], [13, 14.8], [11, 14.8]),
    poly('h', [2.5, 7.5], [21.5, 7.5], [17, 4], [15, 1], [9, 1], [7, 4]),
    box('h', 2.5, 6.6, 19, 1.4),
    dot('g', 9, 10, TONE.Specular),
    dot('g', 14, 10, TONE.Specular),
    dot('g', 3, 19, TONE.Lightest),
    dot('g', 20, 16, TONE.Lightest),
    dot('g', 19, 21, TONE.Lightest),
    dot('k', 12, 13, TONE.Base),
  ],
};
