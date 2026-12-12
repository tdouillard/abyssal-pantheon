// Portrait art for the deep-water folk: Coral Witch, Smuggler, Choir Mother, Tinkerer, Hermit.
import { TONE } from '../ramp';
import { box, dot, ell, poly, type PortraitArt } from './paint';
import { bust, eyes } from './artCrew';

export const CORAL_WITCH: PortraitArt = {
  colors: { s: '#b07ad0', c: '#3a1a4a', o: '#e0607a', q: '#ffa0c0', e: '#f5e6e0', k: '#1a0a20' },
  ops: [
    ...bust('c', 's'),
    poly('o', [7.8, 6.4], [5.6, 1.2], [6.8, 0.6], [9, 4.6]),
    poly('o', [11.4, 4.6], [10.6, -0.2], [12.4, -0.2], [13, 4.6]),
    poly('o', [16.2, 6.4], [18.4, 1.4], [19.4, 2.2], [17, 7.2]),
    ell('o', 12, 5.6, 6.2, 2.2),
    dot('q', 5.8, 1.4, TONE.Lightest),
    dot('q', 10.8, 0.2, TONE.Lightest),
    dot('q', 18.8, 2.4, TONE.Lightest),
    ell('e', 6.6, 12.4, 1.1, 1.1),
    ell('e', 17.4, 12.4, 1.1, 1.1),
    ...eyes('k', 10),
    dot('k', 12, 13, TONE.Base),
  ],
};

export const SMUGGLER: PortraitArt = {
  colors: { s: '#c99a6a', c: '#2a1f2e', h: '#4a3a5a', p: '#1a1a1a', g: '#f2c14a', k: '#1a1210' },
  ops: [
    ...bust('c', 's'),
    poly('h', [4, 22], [5, 7], [8, 2], [12, 0.5], [16, 2], [19, 7], [20, 22]),
    ell('s', 12, 11.4, 3.7, 4.3),
    box('p', 7.6, 9.4, 3, 2.2),
    dot('k', 13, 10),
    dot('g', 12, 13.6, TONE.Specular),
    dot('p', 5.8, 18.4, TONE.Base),
  ],
};

export const CHOIR_MOTHER: PortraitArt = {
  colors: { s: '#5a72aa', c: '#2a3a6a', v: '#dff0ff', g: '#7ff0ff', k: '#0a1a2a' },
  ops: [
    ...bust('c', 's'),
    ell('v', 12, 10.5, 8.2, 10.2),
    ell('s', 12, 11.2, 3.8, 4.2),
    dot('k', 10.2, 10),
    dot('k', 13.8, 10),
    dot('g', 10.2, 10, TONE.Specular),
    dot('g', 13.8, 10, TONE.Specular),
    dot('g', 5, 7, TONE.Lightest),
    dot('g', 19, 8, TONE.Lightest),
    dot('g', 6, 16, TONE.Lightest),
    dot('g', 18, 15, TONE.Lightest),
    dot('g', 12, 21, TONE.Lightest),
  ],
};

export const TINKERER: PortraitArt = {
  colors: { s: '#d8a880', c: '#5a4a3a', h: '#7a4a2a', g: '#d9a94a', l: '#7fd8ff', a: '#c8a060', o: '#2a2420', k: '#1a1210' },
  ops: [
    ...bust('c', 's'),
    ell('h', 12, 5, 5.2, 2.6),
    ell('h', 6.8, 7.6, 1.6, 3),
    ell('h', 17.2, 7.6, 1.6, 3),
    box('g', 6.5, 5.6, 11, 0.9),
    ell('g', 9, 5.6, 2.2, 2.2),
    ell('g', 15, 5.6, 2.2, 2.2),
    ell('l', 9, 5.6, 1.4, 1.4),
    ell('l', 15, 5.6, 1.4, 1.4),
    ...eyes('k', 10),
    poly('a', [17, 16.8], [21, 14.6], [23, 17.8], [19.2, 21]),
    ell('g', 20.4, 17.6, 1.2, 1.2),
    dot('o', 7.6, 14, TONE.Base),
    dot('o', 8.2, 15.2, TONE.Base),
    dot('o', 15.6, 17, TONE.Base),
    dot('o', 9.4, 19, TONE.Base),
  ],
};

export const HERMIT: PortraitArt = {
  colors: { s: '#a8c8e0', c: '#4a5a6a', f: '#e8e4dc', b: '#f0f8ff', r: '#e08a9a', i: '#8fd0ff', e: '#8ff0ff', k: '#1a2a3a' },
  ops: [
    ...bust('c', 's'),
    ell('f', 12, 9, 8.6, 9),
    ell('s', 12, 10, 4.2, 4.8),
    poly('b', [7.5, 12], [16.5, 12], [15, 21], [12, 22.5], [9, 21]),
    ell('r', 8.6, 12.4, 1.2, 1),
    ell('r', 15.4, 12.4, 1.2, 1),
    dot('e', 10, 9, TONE.Specular),
    dot('e', 14, 9, TONE.Specular),
    dot('i', 4, 5, TONE.Specular),
    dot('i', 20, 7, TONE.Specular),
    dot('k', 12, 13, TONE.Darkest),
  ],
};
