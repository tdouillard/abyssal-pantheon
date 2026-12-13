// Story graph validator: dead ends, unreachable choices, unknown ids, missing text and bad beat offsets.
import { SPINE } from '../../config/balance';
import { AnchorKind, OutcomeKind, RunFlag, type Outcome, type StoryBeat, type StoryChoice, type StoryDef } from './story';

export const StoryIssueKind = {
  DeadEnd: 'deadEnd',
  UnreachableChoice: 'unreachableChoice',
  UnknownRef: 'unknownRef',
  MissingText: 'missingText',
  DuplicateId: 'duplicateId',
  BadOffset: 'badOffset',
  BadChapter: 'badChapter',
  SpineLayout: 'spineLayout',
} as const;
export type StoryIssueKind = (typeof StoryIssueKind)[keyof typeof StoryIssueKind];

export interface StoryIssue {
  readonly storyId: string;
  readonly beat?: number;
  readonly choiceId?: string;
  readonly kind: StoryIssueKind;
  readonly detail: string;
}

/** Anything with a membership test, such as a content Registry. */
export interface IdSet {
  has(id: string): boolean;
}

/** The shape of one story's text bundle; the caller supplies it so core imports no i18n. */
export interface StoryTextRef {
  readonly title: string;
  readonly zone: string;
  readonly length: string;
  readonly hook: string;
  readonly payoff: string;
  readonly beats: readonly string[];
  readonly choices: Readonly<Record<string, unknown>>;
}

/** Registries passed in so the validator needs no data imports. `text` is optional. */
export interface StoryRefs {
  readonly units: IdSet;
  readonly items: IdSet;
  readonly augments: IdSet;
  readonly waves: IdSet;
  readonly worlds: IdSet;
  readonly unlocks: IdSet;
  readonly traits: IdSet;
  readonly speakers: IdSet;
  readonly text?: (storyId: string) => StoryTextRef | undefined;
  /** Display name of a speaker; when given, every speaker a story uses must have one. */
  readonly speakerName?: (speakerId: string) => string | undefined;
}

/** Upper bound for the abstract progress counter; stories only compare against small thresholds. */
const PROGRESS_CAP = 8;
const TRAIT_FLAGS: readonly RunFlag[] = [RunFlag.TraitBonus, RunFlag.TraitCostPenalty];
const TEXT_FIELDS = ['title', 'zone', 'length', 'hook', 'payoff'] as const;

type Report = (issue: Omit<StoryIssue, 'storyId'>) => void;

function refIssues(outcomes: readonly Outcome[], refs: StoryRefs): string[] {
  return outcomes.flatMap((outcome): string[] => {
    const miss = (ok: boolean, label: string): string[] => (ok ? [] : [label]);
    switch (outcome.kind) {
      case OutcomeKind.Item:
        return miss(refs.items.has(outcome.itemId), `item ${outcome.itemId}`);
      case OutcomeKind.Unit:
        return miss(refs.units.has(outcome.unitId), `unit ${outcome.unitId}`);
      case OutcomeKind.Relic:
        return miss(refs.augments.has(outcome.augmentId), `augment ${outcome.augmentId}`);
      case OutcomeKind.Unlock:
        return miss(refs.unlocks.has(outcome.unlockId), `unlock ${outcome.unlockId}`);
      case OutcomeKind.Realm:
        return [...miss(refs.worlds.has(outcome.worldId), `world ${outcome.worldId}`), ...miss(refs.waves.has(outcome.waveId), `wave ${outcome.waveId}`)];
      case OutcomeKind.Fight:
        return [...miss(refs.waves.has(outcome.waveId), `wave ${outcome.waveId}`), ...refIssues(outcome.win, refs), ...refIssues(outcome.lose, refs)];
      case OutcomeKind.ReplaceBoss:
        return [...miss(refs.waves.has(outcome.waveId), `wave ${outcome.waveId}`), ...refIssues(outcome.win, refs)];
      case OutcomeKind.Chapter:
        return [];
      default:
        return [];
    }
  });
}

function checkRefs(story: StoryDef, refs: StoryRefs, report: Report): void {
  const anchor = story.anchor;
  if (anchor.kind === AnchorKind.World) anchor.worldIds.filter((id) => !refs.worlds.has(id)).forEach((id) => report({ kind: StoryIssueKind.UnknownRef, detail: `anchor world ${id}` }));
  if (anchor.kind === AnchorKind.Boss && !refs.waves.has(anchor.bossWaveId)) report({ kind: StoryIssueKind.UnknownRef, detail: `anchor wave ${anchor.bossWaveId}` });
  story.beats.forEach((beat, index) =>
    beat.choices.forEach((choice) => {
      const here = { beat: index, choiceId: choice.id, kind: StoryIssueKind.UnknownRef };
      refIssues(choice.outcomes, refs).forEach((label) => report({ ...here, detail: label }));
      const trait = choice.requires?.trait;
      if (trait && !refs.traits.has(trait.traitId)) report({ ...here, detail: `trait ${trait.traitId}` });
      const unlock = choice.requires?.unlock;
      if (unlock !== undefined && !refs.unlocks.has(unlock)) report({ ...here, detail: `unlock ${unlock}` });
      for (const outcome of choice.outcomes) {
        const traitFlag = outcome.kind === OutcomeKind.Flag && TRAIT_FLAGS.includes(outcome.flag);
        if (traitFlag && outcome.ref && !refs.traits.has(outcome.ref)) report({ ...here, detail: `trait ${outcome.ref}` });
      }
    }),
  );
}

/** The story's speaker and every beat override must exist and, when names are supplied, be named. */
function checkSpeakers(story: StoryDef, refs: StoryRefs, report: Report): void {
  const used: Array<{ id: string | undefined; beat?: number }> = [{ id: story.speaker }, ...story.beats.map((beat, index) => ({ id: beat.speaker, beat: index }))];
  for (const { id, beat } of used) {
    if (id === undefined) continue;
    if (!refs.speakers.has(id)) report({ beat, kind: StoryIssueKind.UnknownRef, detail: `speaker "${id}"` });
    else if (refs.speakerName && !refs.speakerName(id)) report({ beat, kind: StoryIssueKind.MissingText, detail: `no name for speaker "${id}"` });
  }
}

function checkStructure(story: StoryDef, report: Report): void {
  if (story.beats.length === 0) report({ kind: StoryIssueKind.DeadEnd, detail: 'story has no beats' });
  story.beats.forEach((beat, index) => {
    const previous = story.beats[index - 1];
    if (previous && beat.offset <= previous.offset) {
      report({ beat: index, kind: StoryIssueKind.BadOffset, detail: `offset ${beat.offset} is not after ${previous.offset}` });
    }
    const seen = new Set<string>();
    for (const choice of beat.choices) {
      if (seen.has(choice.id)) report({ beat: index, choiceId: choice.id, kind: StoryIssueKind.DuplicateId, detail: 'choice id repeats within the beat' });
      seen.add(choice.id);
    }
  });
}

/** Chapter amounts of an outcome list, looking inside fights and boss replacements. */
function chaptersOf(outcomes: readonly Outcome[]): number[] {
  return outcomes.flatMap((outcome): number[] => {
    if (outcome.kind === OutcomeKind.Chapter) return [outcome.amount];
    if (outcome.kind === OutcomeKind.Fight) return [...chaptersOf(outcome.win), ...chaptersOf(outcome.lose)];
    if (outcome.kind === OutcomeKind.ReplaceBoss) return chaptersOf(outcome.win);
    return [];
  });
}

/** Chapter outcomes must be in range, and a spine story may only set its own chapter. */
function checkChapters(story: StoryDef, report: Report): void {
  story.beats.forEach((beat, index) =>
    beat.choices.forEach((choice) =>
      chaptersOf(choice.outcomes).forEach((amount) => {
        const own = story.spine?.chapter;
        const valid = Number.isInteger(amount) && amount >= 1 && amount <= SPINE.hiddenChapter && (own === undefined || amount === own);
        if (!valid) report({ beat: index, choiceId: choice.id, kind: StoryIssueKind.BadChapter, detail: `chapter ${amount} (story chapter ${own ?? 'none'})` });
      }),
    ),
  );
}

function checkPickedRefs(story: StoryDef, report: Report): void {
  story.beats.forEach((beat, index) =>
    beat.choices.forEach((choice) => {
      const need = choice.requires?.picked;
      if (need === undefined) return;
      const here = { beat: index, choiceId: choice.id };
      const exists = story.beats.some((other) => other.choices.some((entry) => entry.id === need));
      if (!exists) report({ ...here, kind: StoryIssueKind.UnknownRef, detail: `requires picked "${need}" which does not exist` });
    }),
  );
}

function checkText(story: StoryDef, refs: StoryRefs, report: Report): void {
  if (!refs.text) return;
  const words = refs.text(story.id);
  const missing = (detail: string, beat?: number, choiceId?: string): void => report({ beat, choiceId, kind: StoryIssueKind.MissingText, detail });
  if (!words) return missing('no text bundle');
  TEXT_FIELDS.filter((field) => !words[field]).forEach((field) => missing(`empty ${field}`));
  if (words.beats.length !== story.beats.length) missing(`${words.beats.length} beat texts for ${story.beats.length} beats`);
  story.beats.forEach((beat, index) => {
    if (!words.beats[index]) missing('empty beat text', index);
    beat.choices.filter((choice) => !words.choices[choice.id]).forEach((choice) => missing('no choice text', index, choice.id));
  });
}

/** Progress gains a choice can cause, branching over the win and lose outcomes of its fights. */
function gainsOf(outcomes: readonly Outcome[]): number[] {
  return outcomes.reduce<number[]>(
    (totals, outcome) => {
      if (outcome.kind === OutcomeKind.Progress) return totals.map((total) => total + outcome.amount);
      if (outcome.kind !== OutcomeKind.Fight) return totals;
      const branches = [...gainsOf(outcome.win), ...gainsOf(outcome.lose)];
      return totals.flatMap((total) => branches.map((gain) => total + gain));
    },
    [0],
  );
}

/** Mirrors the runtime's progress and picked gates; gold and traits count as "any". */
function visible(choice: StoryChoice, progress: number, picked: ReadonlySet<string>): boolean {
  const need = choice.requires;
  if (!need) return true;
  if (need.minProgress !== undefined && progress < need.minProgress) return false;
  if (need.maxProgress !== undefined && progress > need.maxProgress) return false;
  return need.picked === undefined || picked.has(need.picked);
}

const isFree = (choice: StoryChoice): boolean => {
  const need = choice.requires;
  return need?.minGold === undefined && need?.trait === undefined && need?.flag === undefined && need?.unlock === undefined && need?.notFlag === undefined;
};

interface AbstractState {
  readonly progress: number;
  readonly picked: ReadonlySet<string>;
}

const stateKey = (state: AbstractState): string => `${state.progress}|${[...state.picked].sort().join(',')}`;

/** Progress values reachable before a beat: triggers can add any amount once the story started. */
function withTriggers(story: StoryDef, state: AbstractState, beatIndex: number): AbstractState[] {
  if (beatIndex === 0 || !story.triggers?.length) return [state];
  return Array.from({ length: PROGRESS_CAP - state.progress + 1 }, (_, extra) => ({ ...state, progress: state.progress + extra }));
}

function afterChoice(state: AbstractState, choice: StoryChoice): AbstractState[] {
  return gainsOf(choice.outcomes).map((gain) => ({ progress: Math.min(PROGRESS_CAP, state.progress + gain), picked: new Set([...state.picked, choice.id]) }));
}

/** Plays one abstract state through a beat; reports stalls and returns the states that continue. */
function playBeat(beat: StoryBeat, index: number, state: AbstractState, seen: Set<string>, report: Report): AbstractState[] {
  const shown = beat.choices.filter((choice) => visible(choice, state.progress, state.picked));
  const where = `progress ${state.progress}, picked [${[...state.picked].join(', ')}]`;
  if (beat.choices.length === 0 || shown.length === 0) {
    if (!beat.auto && beat.choices.length > 0) report({ beat: index, kind: StoryIssueKind.DeadEnd, detail: `no choice is shown at ${where}` });
    return [state];
  }
  const playable = beat.auto ? shown.slice(0, 1) : shown;
  if (!playable.some(isFree)) report({ beat: index, kind: StoryIssueKind.DeadEnd, detail: `every shown choice needs gold or a trait at ${where}` });
  playable.forEach((choice) => seen.add(choice.id));
  return playable.filter((choice) => !choice.ends).flatMap((choice) => afterChoice(state, choice));
}

/**
 * Explores beat by beat over (progress, picked) states and flags choice ids no state can show.
 * Ids are judged story-wide because generated beats repeat the same gated choices on purpose.
 */
function checkReachability(story: StoryDef, report: Report): void {
  const seen = new Set<string>();
  const issues: Omit<StoryIssue, 'storyId'>[] = [];
  let frontier: AbstractState[] = [{ progress: 0, picked: new Set() }];
  story.beats.forEach((beat, index) => {
    const unique = new Map(frontier.flatMap((state) => withTriggers(story, state, index)).map((state) => [stateKey(state), state]));
    const next = [...unique.values()].flatMap((state) => playBeat(beat, index, state, seen, (issue) => issues.push(issue)));
    frontier = [...new Map(next.map((state) => [stateKey(state), state])).values()];
  });
  const unique = new Map(issues.map((issue) => [`${issue.beat}|${issue.kind}|${issue.detail.split(' at ')[0]}`, issue]));
  unique.forEach((issue) => report(issue));
  story.beats.forEach((beat, index) =>
    beat.choices
      .filter((choice) => !seen.has(choice.id))
      .forEach((choice) => report({ beat: index, choiceId: choice.id, kind: StoryIssueKind.UnreachableChoice, detail: 'no reachable state shows this choice' })),
  );
}

/** Checks one story against the registries. Returns every problem found (empty when sound). */
export function validateStory(story: StoryDef, ctx: StoryRefs): readonly StoryIssue[] {
  const issues: StoryIssue[] = [];
  const report: Report = (issue) => issues.push({ storyId: story.id, ...issue });
  checkStructure(story, report);
  checkRefs(story, ctx, report);
  checkSpeakers(story, ctx, report);
  checkPickedRefs(story, report);
  checkChapters(story, report);
  checkText(story, ctx, report);
  checkReachability(story, report);
  return issues;
}
