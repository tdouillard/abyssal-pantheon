// Colours and glyphs for combat feedback: damage types, heals, shields, hazards and status icons.
import { DamageType, StatusKind } from '../core/content/effects';
import { HazardId } from '../data/ids';
import { tokenColor } from './color';

export const DAMAGE_TINT: Record<DamageType, number> = { [DamageType.Physical]: 0xffe2b8, [DamageType.Magic]: 0xb89bff, [DamageType.True]: 0xffffff };
export const HEAL = 0x6fd08c;
export const SHIELD = 0xbfe7ff;
export const MISS = 0x9aa5ad;
export const HAZARD_TINT: Record<string, number> = {
  [HazardId.Jellyfish]: 0x7df9ff,
  [HazardId.Vent]: 0xff6a1f,
  [HazardId.InkCloud]: 0x161616,
  [HazardId.Lightning]: 0xffd23f,
  [HazardId.KrakenInk]: 0x161616,
  [HazardId.PoisonTide]: 0x39ff9e,
  [HazardId.Whirlpool]: 0x3f7cac,
  [HazardId.SkyLightning]: 0x3df0ff,
  [HazardId.DreamGaze]: 0xb6ff3d,
  [HazardId.Madness]: 0xff3dcb,
};
export const DEFAULT_HAZARD = 0xff4d5e;
let danger: number | null = null;
/** Boss danger-zone colour, read once from the `--danger` design token. */
export function dangerTint(): number {
  danger ??= tokenColor('--danger', DEFAULT_HAZARD);
  return danger;
}
export const STATUS_GLYPH: Record<StatusKind, string> = { [StatusKind.Stun]: '✦', [StatusKind.Blind]: '◐', [StatusKind.Charm]: '♥', [StatusKind.HealBlock]: '✖' };
