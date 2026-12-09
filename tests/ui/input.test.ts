// Focus candidate filtering: with a modal open, only its own elements may take focus.
import { describe, expect, it } from 'vitest';
import { limitToModal } from '../../src/ui/input';

const fakeNode = (name: string): Node => ({ name }) as unknown as Node;

describe('limitToModal', () => {
  const inside = fakeNode('inside');
  const outside = fakeNode('outside');
  const modal = { contains: (node: Node | null) => node === inside } as unknown as Node;

  it('keeps everything when no modal is open', () => {
    expect(limitToModal([inside, outside], null)).toEqual([inside, outside]);
  });

  it('drops candidates outside the topmost modal', () => {
    expect(limitToModal([inside, outside], modal)).toEqual([inside]);
  });
});
