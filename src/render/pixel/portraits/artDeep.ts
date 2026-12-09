// Portrait art for the strange ones: Bell-ringer, Siren, Vault Warden, Bone-gatherer, Serpent Priest, Whisper.
import { TONE } from '../ramp';
import { box, dot, ell, poly, type PortraitArt } from './paint';
import { eyes } from './artCrew';

export const BELL_RINGER: PortraitArt = {
  colors: { c: '#355a54', h: '#0e1a1c', b: '#d9a94a', a: '#f2cc6b', e: '#5ff2e0' },
  ops: [
    ell('c', 12, 23, 10.5, 6.5),
    poly('c', [12, 0], [18.5, 9], [18, 17.5], [6, 17.5], [5.5, 9]),
    ell('h', 12, 10.5, 3.9, 4.8),
    dot('e', 10, 10),
    dot('e', 13, 10),
    dot('e', 10, 11, TONE.Lightest),
    dot('e', 13, 11, TONE.Lightest),
    box('a', 4.6, 14.5, 1.2, 1.6),
    poly('b', [3.6, 16], [6.8, 16], [9, 21], [1.4, 21]),
    box('a', 1, 21, 8.4, 1.2),
    dot('e', 5, 23, TONE.Specular),
  ],
};

export const SIREN: PortraitArt = {
  colors: { s: '#a8d8d0', h: '#7a2a8c', c: '#2a8c8a', a: '#ff8fd8', k: '#1a0f2a' },
  ops: [
    ell('h', 12, 12, 10.2, 11.5),
    ell('c', 12, 23, 8, 5.8),
    box('s', 10, 14, 4, 3),
    ell('s', 12, 10, 4.6, 5.2),
    ell('h', 12, 5.9, 5.4, 2.6),
    ell('h', 7, 13, 2, 6.5),
    ell('h', 17, 13, 2, 6.5),
    poly('a', [7, 8.5], [1.5, 4.5], [3, 11]),
    poly('a', [17, 8.5], [22.5, 4.5], [21, 11]),
    dot('a', 12, 13, TONE.Lightest),
    dot('a', 9, 17, TONE.Specular),
    dot('a', 12, 18, TONE.Specular),
    dot('a', 15, 17, TONE.Specular),
    ...eyes('k', 10),
  ],
};

export const VAULT_WARDEN: PortraitArt = {
  colors: { s: '#c99a6a', h: '#dcd6c4', c: '#6a4a1c', a: '#f2cc6b', k: '#1a1210' },
  ops: [
    ell('c', 12, 23, 11.4, 6.5),
    ell('a', 3.6, 18.6, 3.2, 2.1),
    ell('a', 20.4, 18.6, 3.2, 2.1),
    box('s', 10, 14, 4, 3),
    ell('s', 12, 10, 4.6, 5.2),
    poly('h', [7.5, 11], [16.5, 11], [15.5, 18], [12, 21.5], [8.5, 18]),
    box('a', 7.4, 3.6, 9.2, 2.2),
    poly('a', [7.6, 3.6], [8.4, 0.5], [9.8, 3.6]),
    poly('a', [10.8, 3.6], [12, 0], [13.2, 3.6]),
    poly('a', [14.2, 3.6], [15.6, 0.5], [16.4, 3.6]),
    dot('a', 12, 4, TONE.Specular),
    ...eyes('k', 9),
  ],
};

export const BONE_GATHERER: PortraitArt = {
  colors: { s: '#e8e0cc', c: '#3d3c52', r: '#cdbf9c', e: '#5ff2e0', k: '#0c0c14' },
  ops: [
    ell('c', 12, 22.5, 11.6, 7),
    ell('c', 12, 9.5, 7.8, 8.6),
    poly('r', [7, 1.5], [8.4, 0.5], [8.8, 2.4], [5.8, 7.5], [4.5, 14.5], [2.6, 14.5], [3.6, 6.6]),
    poly('r', [17, 1.5], [15.6, 0.5], [15.2, 2.4], [18.2, 7.5], [19.5, 14.5], [21.4, 14.5], [20.4, 6.6]),
    ell('s', 12, 10.8, 4.3, 5.1),
    box('k', 9.2, 8.8, 2.4, 2.6),
    box('k', 12.4, 8.8, 2.4, 2.6),
    dot('e', 10, 10),
    dot('e', 13, 10),
    dot('k', 12, 12.6, TONE.Darkest),
    dot('k', 10, 14.4, TONE.Darkest),
    dot('k', 12, 14.4, TONE.Darkest),
    dot('k', 13, 14.4, TONE.Darkest),
  ],
};

export const SERPENT_PRIEST: PortraitArt = {
  colors: { c: '#8c1f2a', g: '#3da86a', h: '#12432c', a: '#f2cc6b', e: '#ffe14a', w: '#efe6d0' },
  ops: [
    ell('c', 12, 23, 10.5, 6.5),
    poly('g', [12, 5], [21.5, 9.5], [19, 17.5], [5, 17.5], [2.5, 9.5]),
    ell('h', 12, 11, 5.8, 6.6),
    ell('g', 12, 3.6, 2.8, 3.4),
    dot('e', 11, 2),
    dot('e', 13, 2),
    dot('w', 12, 6, TONE.Specular),
    ell('a', 12, 18, 5.6, 1.6),
    box('e', 9, 9, 2, 1),
    box('e', 13, 9, 2, 1),
    dot('h', 10, 9, TONE.Darkest),
    dot('h', 14, 9, TONE.Darkest),
    dot('w', 10, 14, TONE.Specular),
    dot('w', 14, 14, TONE.Specular),
    dot('a', 12, 5, TONE.Lightest),
    dot('a', 12, 7, TONE.Base),
  ],
};

export const WHISPER: PortraitArt = {
  colors: { c: '#2b1a4d', t: '#4a2a7a', v: '#8a5ad4', e: '#f4f0ff', p: '#c13cff', k: '#08040f' },
  ops: [
    box('t', 2.5, 17, 2, 6.5),
    box('t', 6.5, 19.5, 2, 4.5),
    box('t', 11, 20, 2, 4),
    box('t', 15.5, 19.5, 2, 4.5),
    box('t', 19.5, 17, 2, 6.5),
    ell('c', 12, 13.5, 10.2, 9.6),
    poly('v', [6, 5], [7, 0.5], [9.5, 3.5]),
    poly('v', [18, 5], [17, 0.5], [14.5, 3.5]),
    ell('e', 12, 11.4, 7, 4.8),
    ell('p', 12, 11.4, 3, 4.6),
    box('k', 11.2, 7.4, 1.6, 8),
    dot('e', 10, 9, TONE.Specular),
    dot('p', 3, 8, TONE.Specular),
    dot('p', 20, 7, TONE.Specular),
    dot('p', 4, 15, TONE.Specular),
    dot('p', 19, 15, TONE.Specular),
  ],
};
