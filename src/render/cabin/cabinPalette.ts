// Cabin materials: each base colour expands to a hue-shifted ramp (tone 0 outline .. 4 highlight) via the shared pixel ramps.
import { toneOf, rampOf } from '../pixel/ramp';
import type { Rgb } from '../../utils/color';

export const MAT = {
  beam: '#3b2415',
  wood: '#7a4a25',
  woodLight: '#9a6236',
  woodDark: '#4e2e17',
  floor: '#5f3c20',
  brass: '#c9994a',
  brassDark: '#7d5820',
  iron: '#4b5561',
  ironLight: '#7c8794',
  leather: '#8c2c20',
  leatherDark: '#5a1b13',
  cloth: '#2f6c72',
  clothDark: '#1d4348',
  rug: '#8b3a2b',
  coat: '#2e4262',
  apron: '#d8d0b4',
  shirt: '#6b7f8c',
  waistcoat: '#6d4a2e',
  skinA: '#b97a52',
  skinB: '#d9a070',
  skinC: '#c4906a',
  skinD: '#a56d47',
  hairDark: '#2a1c14',
  hairGrey: '#a6a2a0',
  hairRed: '#9a3d1f',
  hairBlond: '#d0a458',
  trouser: '#3a3630',
  boot: '#2a1a10',
  parchment: '#e6d3a0',
  parchmentDark: '#b89a63',
  ink: '#2b2232',
  sea: '#1f7282',
  seaDeep: '#0e3b4e',
  seaLight: '#63d2c6',
  glass: '#9fd6d4',
  ginger: '#c4733b',
  gingerLight: '#e8a263',
  cream: '#efe6cc',
  lamp: '#ffd27a',
  candle: '#f0e2b8',
  flame: '#ffb34a',
  clay: '#9a6a48',
  coral: '#d9675a',
  jade: '#5fa08a',
  gold: '#e8b04a',
  bandana: '#b23a2c',
  alert: '#f6f2e6',
  alertRed: '#b8352a',
  notes: '#8fe6dc',
  white: '#ffffff',
  black: '#120c10',
} as const;

export type Material = keyof typeof MAT;

/** One shade of a material: 0 darkest (outline) .. 2 base .. 5 specular; steps are rounded and clamped. */
export function tone(material: Material, step: number): Rgb {
  return toneOf(rampOf(MAT[material]), step);
}

/** A shade of a raw hex colour, for one-off colours that are not named materials. */
export function hexTone(hex: string, step: number): Rgb {
  return toneOf(rampOf(hex), step);
}
