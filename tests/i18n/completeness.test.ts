import { describe, expect, it } from 'vitest';
import { format, isMissing, text } from '../../src/i18n';
import { content } from '../helpers';

describe('i18n completeness', () => {
  it('names every unit and every ability', () => {
    for (const unit of content.units.all()) {
      expect(isMissing(text.unit(unit.id)), unit.id).toBe(false);
      if (unit.ability) expect(isMissing(text.ability(unit.id)), `ability ${unit.id}`).toBe(false);
    }
  });

  it('names every trait, item and augment', () => {
    content.traits.all().forEach((trait) => expect(isMissing(text.trait(trait.id)), trait.id).toBe(false));
    content.items.all().forEach((item) => expect(isMissing(text.item(item.id)), item.id).toBe(false));
    content.augments.all().forEach((augment) => expect(isMissing(text.augmentDesc(augment.id)), augment.id).toBe(false));
  });

  it('describes every world and boss', () => {
    for (const world of content.worlds.all()) expect(isMissing(text.worldRule(world.id)), world.id).toBe(false);
    for (const boss of content.bosses.all()) {
      boss.phases.forEach((_, index) => expect(isMissing(text.bossPhase(boss.id, index)), `${boss.id} ${index}`).toBe(false));
      boss.parts.forEach((part) => expect(isMissing(text.bossPart(boss.id, part.partId)), part.partId).toBe(false));
      boss.phases.flatMap((phase) => phase.hazards).forEach((hazard) => expect(isMissing(text.hazard(hazard.id)), hazard.id).toBe(false));
    }
  });

  it('has text for every story beat and choice', () => {
    for (const story of content.stories.all()) {
      const words = text.story(story.id);
      expect(words, story.id).toBeDefined();
      expect(words?.beats.length, story.id).toBe(story.beats.length);
      for (const choice of story.beats.flatMap((beat) => beat.choices)) {
        expect(words?.choices[choice.id], `${story.id}.${choice.id}`).toBeDefined();
      }
    }
  });

  it('fills placeholders', () => {
    expect(format('{a} and {b}', { a: 1, b: 'two' })).toBe('1 and two');
  });
});
