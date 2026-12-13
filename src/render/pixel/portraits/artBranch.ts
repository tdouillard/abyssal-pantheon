// Portrait art for the boss-branch speakers: the Strait Ferryman (pointed hood) and the First Mother (shell crown, long hair).
import { TONE } from '../ramp';
import { dot, ell, poly, type PortraitArt } from './paint';
import { bust, eyes } from './artCrew';

export const FERRYMAN: PortraitArt = {
  colors: { s: '#b98a5e', c: '#3b4a3a', h: '#24302a', b: '#d4a84a', k: '#1a1210' },
  ops: [
    poly('h', [6, 10], [12, -1], [18, 10], [14, 9], [12, 3], [10, 9]),
    ...bust('c', 's'),
    ...eyes('k', 10),
    dot('b', 12, 19.5, TONE.Specular),
  ],
};

export const FIRST_MOTHER: PortraitArt = {
  colors: { s: '#7fd9c4', c: '#0f3b3a', v: '#f5efe0', h: '#1f6f68', g: '#9ff7e0', k: '#06201d' },
  ops: [
    poly('h', [3, 21], [4, 7], [8, 3], [16, 3], [20, 7], [21, 21], [17, 16], [7, 16]),
    ...bust('c', 's'),
    ell('v', 12, 2.6, 6.4, 1.8),
    dot('v', 7, 1.6, TONE.Lightest),
    dot('v', 17, 1.6, TONE.Lightest),
    ...eyes('k', 10),
    dot('g', 12, 19, TONE.Specular),
  ],
};
