// The cabin's hub inputs: the mood built from the run snapshot, and the lore lines picked for each set piece.
import { describe, expect, it } from 'vitest';
import { CABIN_HUB } from '../../src/config/cabin';
import { CREW_UI } from '../../src/i18n/en/crew';
import { HUB_PALETTES } from '../../src/render/hub/palette';
import { CabinHotspot, HubMoodId } from '../../src/render/hub/types';
import { loreKeysFor, pickLore } from '../../src/ui/game/cabinLore';
import { hubMoodOf } from '../../src/ui/game/cabinMood';

const LORE_IDS = [CabinHotspot.StatueKing, CabinHotspot.StatueSiren, CabinHotspot.Serpent, CabinHotspot.Titan] as const;
const STAGES = [0, 1, 2] as const;
const BEACONS = [0, 1, 2, 3] as const;

describe('hubMoodOf', () => {
  it('takes the look from the stage and copies the rest', () => {
    const mood = hubMoodOf({ stage: 1, beacons: 2, relics: 4, hull: 0.5 });
    expect(mood.id).toBe(HubMoodId.Abyss);
    expect(mood.palette).toBe(HUB_PALETTES[HubMoodId.Abyss]);
    expect(mood).toMatchObject({ beacons: 2, relics: 4, hull: 0.5 });
  });

  it('clamps beacons, relic niches and hull to what the art shows', () => {
    const mood = hubMoodOf({ stage: 0, beacons: 9, relics: 99, hull: 1.7 });
    expect(mood.beacons).toBe(CABIN_HUB.beacons);
    expect(mood.relics).toBe(CABIN_HUB.relicNiches);
    expect(mood.hull).toBe(1);
    expect(hubMoodOf({ stage: 0, beacons: -1, relics: -3, hull: -0.2 })).toMatchObject({ beacons: 0, relics: 0, hull: 0 });
  });

  it('keeps the last mood for stages past the third', () => {
    expect(hubMoodOf({ stage: 5, beacons: 0, relics: 0, hull: 1 }).id).toBe(HubMoodId.Storm);
  });
});

describe('loreKeysFor', () => {
  it('has a line for every stage of every stage-bound set piece, and every key exists in the text', () => {
    for (const id of LORE_IDS) {
      for (const stage of STAGES) {
        const keys = loreKeysFor(id, { zone: stage, chapter: 0 });
        expect(keys, `${id} stage ${stage}`).not.toBeNull();
        for (const key of keys ?? []) expect(CREW_UI[key]).toBeTruthy();
      }
    }
  });

  it('has a line for every beacon count of the lantern, and every key exists in the text', () => {
    for (const beacons of BEACONS) {
      const keys = loreKeysFor(CabinHotspot.Lantern, { zone: 0, chapter: beacons });
      expect(keys?.length).toBeGreaterThan(1);
      for (const key of keys ?? []) expect(CREW_UI[key]).toBeTruthy();
    }
  });

  it('picks the lantern line by beacons lit and the statue line by stage', () => {
    expect(loreKeysFor(CabinHotspot.Lantern, { zone: 0, chapter: 3 })?.[0]).toBe('object.lantern.3.1');
    expect(loreKeysFor(CabinHotspot.StatueKing, { zone: 2, chapter: 0 })?.[0]).toBe('object.statueKing.2.1');
  });

  it('has no lore for objects that only open a panel or the codex', () => {
    expect(loreKeysFor(CabinHotspot.Bestiary, { zone: 0, chapter: 0 })).toBeNull();
    expect(loreKeysFor(CabinHotspot.Bottle, { zone: 0, chapter: 0 })).toBeNull();
  });
});

describe('pickLore', () => {
  const keys = ['object.titan.0.1', 'object.titan.0.2'] as const;

  it('chooses across the set by a value in [0, 1)', () => {
    expect(pickLore(keys, 0)).toBe('object.titan.0.1');
    expect(pickLore(keys, 0.49)).toBe('object.titan.0.1');
    expect(pickLore(keys, 0.5)).toBe('object.titan.0.2');
    expect(pickLore(keys, 0.999)).toBe('object.titan.0.2');
  });
});
