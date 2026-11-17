// Seedable PRNG (mulberry32). The only source of randomness allowed in core/.

const UINT32_RANGE = 4294967296;
const MULBERRY_INCREMENT = 0x6d2b79f5;
const SHIFT_A = 15;
const SHIFT_B = 7;
const SHIFT_C = 14;
const MIX_CONST = 61;
const HASH_PRIME = 16777619;
const HASH_OFFSET = 2166136261;

/** Deterministic random stream. `state` can be saved and restored. */
export class Rng {
  constructor(public state: number) {}

  /** Float in [0, 1). */
  next(): number {
    this.state = (this.state + MULBERRY_INCREMENT) | 0;
    let t = Math.imul(this.state ^ (this.state >>> SHIFT_A), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> SHIFT_B), MIX_CONST | t)) ^ t;
    return ((t ^ (t >>> SHIFT_C)) >>> 0) / UINT32_RANGE;
  }

  /** Integer in [0, max). */
  int(max: number): number {
    return Math.floor(this.next() * max);
  }

  /** True with the given probability. */
  chance(probability: number): boolean {
    return this.next() < probability;
  }

  /** Random element. Throws on an empty list so content bugs surface early. */
  pick<T>(items: readonly T[]): T {
    const item = items[this.int(items.length)];
    if (item === undefined) throw new Error('Rng.pick on empty list');
    return item;
  }

  /** Index chosen by weight. */
  weighted(weights: readonly number[]): number {
    const total = weights.reduce((sum, w) => sum + w, 0);
    let roll = this.next() * total;
    for (let i = 0; i < weights.length; i++) {
      roll -= weights[i] ?? 0;
      if (roll < 0) return i;
    }
    return weights.length - 1;
  }

  /** Shuffled copy (Fisher-Yates). */
  shuffle<T>(items: readonly T[]): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      [out[i], out[j]] = [out[j] as T, out[i] as T];
    }
    return out;
  }

  /** Independent child stream, so one system's draws never shift another's. */
  fork(label: string): Rng {
    return new Rng(hashSeed(`${this.state}:${label}`));
  }
}

/** FNV-1a hash of a string to a 32-bit seed. */
export function hashSeed(text: string): number {
  let hash = HASH_OFFSET;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, HASH_PRIME);
  }
  return hash >>> 0;
}
