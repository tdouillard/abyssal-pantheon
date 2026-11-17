import { describe, expect, it } from 'vitest';
import { EventBus } from '../../src/utils/eventBus';
import { hexDistance, hexLineBetween, hexNeighbors } from '../../src/utils/hex';
import { Registry } from '../../src/utils/registry';
import { hashSeed, Rng } from '../../src/utils/rng';
import { StateMachine } from '../../src/utils/stateMachine';

describe('utils', () => {
  it('rng is seedable and forks independently', () => {
    const a = new Rng(42);
    const b = new Rng(42);
    expect([a.next(), a.next()]).toEqual([b.next(), b.next()]);
    expect(a.fork('x').next()).toBe(b.fork('x').next());
    expect(hashSeed('abc')).toBe(hashSeed('abc'));
  });

  it('hex distance and neighbours agree', () => {
    for (const hex of [{ col: 3, row: 3 }, { col: 2, row: 4 }]) {
      for (const n of hexNeighbors(hex)) expect(hexDistance(hex, n)).toBe(1);
    }
    expect(hexDistance({ col: 0, row: 0 }, { col: 0, row: 4 })).toBe(4);
    expect(hexLineBetween({ col: 0, row: 0 }, { col: 3, row: 0 })).toHaveLength(2);
  });

  it('registry rejects duplicates and unknown ids', () => {
    const registry = new Registry('thing', [{ id: 'a' }]);
    expect(() => registry.add({ id: 'a' })).toThrow();
    expect(() => registry.get('b')).toThrow();
  });

  it('event bus delivers and unsubscribes', () => {
    const bus = new EventBus<{ ping: number }>();
    const seen: number[] = [];
    const off = bus.on('ping', (n) => seen.push(n));
    bus.emit('ping', 1);
    off();
    bus.emit('ping', 2);
    expect(seen).toEqual([1]);
  });

  it('state machine rejects illegal transitions', () => {
    const machine = new StateMachine<'a' | 'b'>('a', { a: ['b'], b: [] });
    machine.go('b');
    expect(() => machine.go('a')).toThrow();
  });
});
