// Content validation: zod shape checks plus cross-reference checks between tables.
import { z } from 'zod';
import type { Content } from '../core/content';
import { EffectKind, type Effect } from '../core/content/effects';
import { OutcomeKind, type Outcome } from '../core/content/story';
import { validateSpine } from '../core/content/storySpineValidate';
import { validateStory } from '../core/content/storyValidate';
import { WaveKind } from '../core/content/wave';
import { RuleKind } from '../core/content/world';

const MAX_STAR = 3;
const MAX_COST = 5;

const statsSchema = z.object({
  hp: z.number().positive(),
  attackDamage: z.number().nonnegative(),
  attackSpeed: z.number().positive(),
  range: z.number().int().min(1),
  armor: z.number(),
  resist: z.number(),
  maxMana: z.number().positive(),
  startMana: z.number().nonnegative(),
});

const unitSchema = z.object({ id: z.string().min(1), cost: z.number().int().min(0).max(MAX_COST), stats: statsSchema });
const waveUnitSchema = z.object({ unitId: z.string(), star: z.number().int().min(1).max(MAX_STAR), col: z.number().int(), row: z.number().int() });

function effectRefs(effects: readonly Effect[]): string[] {
  return effects.flatMap((effect) => {
    if (effect.kind === EffectKind.Summon) return [effect.unitId];
    if (effect.kind === EffectKind.Area) return effectRefs(effect.effects);
    return [];
  });
}

/** Validates the bundle and returns a list of human-readable problems (empty when valid). */
export function validateContent(content: Content): string[] {
  const problems: string[] = [];
  const need = (ok: boolean, message: string): void => {
    if (!ok) problems.push(message);
  };
  const unit = (id: string, where: string): void => need(content.units.has(id), `${where}: unknown unit ${id}`);

  for (const def of content.units.all()) {
    const parsed = unitSchema.safeParse(def);
    need(parsed.success, `unit ${def.id}: ${parsed.success ? '' : parsed.error.message}`);
    def.traits.forEach((trait) => need(content.traits.has(trait), `unit ${def.id}: unknown trait ${trait}`));
    effectRefs(def.ability?.effects ?? []).forEach((id) => unit(id, `unit ${def.id}`));
  }
  for (const item of content.items.all()) {
    item.recipe?.forEach((id) => need(content.items.has(id), `item ${item.id}: unknown component ${id}`));
    if (item.emblemTrait) need(content.traits.has(item.emblemTrait), `item ${item.id}: unknown trait`);
  }
  for (const wave of content.waves.all()) {
    wave.units.forEach((entry) => {
      need(waveUnitSchema.safeParse(entry).success, `wave ${wave.id}: bad unit entry`);
      unit(entry.unitId, `wave ${wave.id}`);
    });
    if (wave.kind === WaveKind.Boss) need(content.bosses.has(wave.bossId ?? ''), `wave ${wave.id}: unknown boss`);
  }
  for (const boss of content.bosses.all()) {
    boss.parts.forEach((part) => unit(part.unitId, `boss ${boss.id}`));
    need(boss.parts.filter((part) => part.core).length === 1, `boss ${boss.id}: needs exactly one core`);
    need(boss.phases[0]?.hpBelow === 1, `boss ${boss.id}: first phase must start at full HP`);
    boss.phases.forEach((phase, i) => need(i === 0 || phase.hpBelow < (boss.phases[i - 1]?.hpBelow ?? 1), `boss ${boss.id}: phase ${i} is out of order`));
  }
  for (const world of content.worlds.all()) {
    if (world.rule.kind === RuleKind.Revive) unit(world.rule.unitId, `world ${world.id}`);
  }
  for (const stage of content.stages) {
    stage.rounds.forEach((round) => round.waveIds.forEach((id) => need(content.waves.has(id), `stage ${stage.id}: unknown wave ${id}`)));
    stage.segments.forEach((seg) => seg.worldPool.forEach((id) => need(content.worlds.has(id), `stage ${stage.id}: unknown world ${id}`)));
  }
  for (const story of content.stories.all()) {
    story.beats.forEach((beat) =>
      beat.choices.forEach((choice) => outcomeRefs(choice.outcomes).forEach((ref) => need(ref.ok(content), `story ${story.id}: ${ref.label}`))),
    );
  }
  validateSpine(content.stories.all(), content.stages).forEach((issue) => problems.push(`spine ${issue.storyId} [${issue.kind}]: ${issue.detail}`));
  for (const story of content.stories.all()) {
    validateStory(story, content).forEach((issue) => problems.push(`story ${issue.storyId} [${issue.kind}] beat ${issue.beat ?? '-'} ${issue.choiceId ?? ''}: ${issue.detail}`));
  }
  for (const speaker of content.speakers.all()) need(speaker.portraitKey.length > 0, `speaker ${speaker.id}: no portrait key`);
  for (const unlock of content.unlocks.all()) {
    const target = unlock.targetId;
    need(content.units.has(target) || content.augments.has(target) || content.worlds.has(target) || content.bosses.has(target), `unlock ${unlock.id}: unknown target`);
  }
  return problems;
}

interface Ref {
  label: string;
  ok: (content: Content) => boolean;
}

function outcomeRefs(outcomes: readonly Outcome[]): Ref[] {
  return outcomes.flatMap((outcome): Ref[] => {
    switch (outcome.kind) {
      case OutcomeKind.Item:
        return [{ label: `item ${outcome.itemId}`, ok: (c) => c.items.has(outcome.itemId) }];
      case OutcomeKind.Unit:
        return [{ label: `unit ${outcome.unitId}`, ok: (c) => c.units.has(outcome.unitId) }];
      case OutcomeKind.Relic:
        return [{ label: `relic ${outcome.augmentId}`, ok: (c) => c.augments.has(outcome.augmentId) }];
      case OutcomeKind.Unlock:
        return [{ label: `unlock ${outcome.unlockId}`, ok: (c) => c.unlocks.has(outcome.unlockId) }];
      case OutcomeKind.Fight:
        return [{ label: `wave ${outcome.waveId}`, ok: (c) => c.waves.has(outcome.waveId) }, ...outcomeRefs(outcome.win), ...outcomeRefs(outcome.lose)];
      case OutcomeKind.ReplaceBoss:
        return [{ label: `wave ${outcome.waveId}`, ok: (c) => c.waves.has(outcome.waveId) }, ...outcomeRefs(outcome.win)];
      case OutcomeKind.Realm:
        return [{ label: `realm ${outcome.worldId}/${outcome.waveId}`, ok: (c) => c.worlds.has(outcome.worldId) && c.waves.has(outcome.waveId) }];
      default:
        return [];
    }
  });
}
