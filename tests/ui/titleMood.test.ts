import { describe, expect, it } from 'vitest';
import { HubMoodId } from '../../src/render/hub/types';
import { titleMoodOf } from '../../src/ui/screens/titleMood';

describe('titleMoodOf', () => {
  it('shows the dusk mood with no beacons for a new player', () => {
    const mood = titleMoodOf(0);
    expect(mood.id).toBe(HubMoodId.Dusk);
    expect(mood.beacons).toBe(0);
  });

  it('follows the deepest chapter reached (chapter n lands in stage n - 1)', () => {
    expect(titleMoodOf(1).id).toBe(HubMoodId.Dusk);
    expect(titleMoodOf(2).id).toBe(HubMoodId.Abyss);
    expect(titleMoodOf(3).id).toBe(HubMoodId.Storm);
  });

  it('clamps the hidden ending chapter to the deepest mood and the beacon count', () => {
    const mood = titleMoodOf(4);
    expect(mood.id).toBe(HubMoodId.Storm);
    expect(mood.beacons).toBe(3);
  });
});
