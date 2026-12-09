// Tiny 3-vector helpers for the pixel rig (model space: x left, y up, z toward the facing direction).

export type Vec3 = readonly [number, number, number];
/** Three orthonormal axes (columns of a rotation). */
export type Frame3 = readonly [Vec3, Vec3, Vec3];

export const DEG = Math.PI / 180;
export const SIDE_X: Vec3 = [1, 0, 0];
const IDENTITY: Frame3 = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
/** Above this |y| a direction is treated as vertical when choosing a helper axis. */
const NEAR_VERTICAL = 0.9;

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const length = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
export const normalize = (a: Vec3): Vec3 => scale(a, 1 / (length(a) || 1));
export const midpoint = (a: Vec3, b: Vec3): Vec3 => scale(add(a, b), 0.5);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Rotation around the x axis (positive tilts +y toward +z). */
export function rotateX(v: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
}

/**
 * Orthonormal frame whose first axis follows `dir`. When `thin` is given, the third axis is as
 * close to it as possible (used for blades and fins that must stay flat in one plane).
 */
export function frameAlong(dir?: Vec3, thin?: Vec3): Frame3 {
  if (!dir) return IDENTITY;
  const a = normalize(dir);
  const helper = thin ?? (Math.abs(a[1]) < NEAR_VERTICAL ? [0, 1, 0] : SIDE_X);
  const b = normalize(cross(helper, a));
  return [a, b, cross(a, b)];
}
