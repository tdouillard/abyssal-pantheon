// Hex grid math on "odd-r" offset coordinates (pointy-top rows, odd rows shifted right).

export interface Hex {
  readonly col: number;
  readonly row: number;
}

interface Cube {
  x: number;
  y: number;
  z: number;
}

const EVEN_ROW_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1],
];
const ODD_ROW_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1],
];

function toCube(hex: Hex): Cube {
  const x = hex.col - (hex.row - (hex.row & 1)) / 2;
  const z = hex.row;
  return { x, y: -x - z, z };
}

function fromCube(cube: Cube): Hex {
  return { col: cube.x + (cube.z - (cube.z & 1)) / 2, row: cube.z };
}

function roundCube(cube: Cube): Cube {
  let x = Math.round(cube.x);
  let y = Math.round(cube.y);
  let z = Math.round(cube.z);
  const dx = Math.abs(x - cube.x);
  const dy = Math.abs(y - cube.y);
  const dz = Math.abs(z - cube.z);
  if (dx > dy && dx > dz) x = -y - z;
  else if (dy > dz) y = -x - z;
  else z = -x - y;
  return { x, y, z };
}

/** Number of hex steps between two cells. */
export function hexDistance(a: Hex, b: Hex): number {
  const ca = toCube(a);
  const cb = toCube(b);
  return Math.max(Math.abs(ca.x - cb.x), Math.abs(ca.y - cb.y), Math.abs(ca.z - cb.z));
}

/** The six adjacent cells (not bounds-checked). */
export function hexNeighbors(hex: Hex): Hex[] {
  const dirs = hex.row & 1 ? ODD_ROW_DIRS : EVEN_ROW_DIRS;
  return dirs.map(([dc, dr]) => ({ col: hex.col + dc, row: hex.row + dr }));
}

/** Cells strictly between two hexes on a straight line (for line-of-sight checks). */
export function hexLineBetween(a: Hex, b: Hex): Hex[] {
  const steps = hexDistance(a, b);
  const ca = toCube(a);
  const cb = toCube(b);
  const out: Hex[] = [];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    out.push(
      fromCube(
        roundCube({ x: ca.x + (cb.x - ca.x) * t, y: ca.y + (cb.y - ca.y) * t, z: ca.z + (cb.z - ca.z) * t }),
      ),
    );
  }
  return out;
}

export function hexEquals(a: Hex, b: Hex): boolean {
  return a.col === b.col && a.row === b.row;
}

/** Stable string key for maps and sets. */
export function hexKey(hex: Hex): string {
  return `${hex.col},${hex.row}`;
}
