// Chip view models for story outcomes: one icon and short label per consequence, toned good, bad or neutral. Pure: names come in through ChipNames.
import type { AugmentTier } from '../../core/content/augment';
import { OutcomeKind, RunFlag, type Outcome } from '../../core/content/story';
import { t, type UiKey } from '../../i18n';

export const ChipTone = { Good: 'good', Bad: 'bad', Neutral: 'neutral' } as const;
export type ChipTone = (typeof ChipTone)[keyof typeof ChipTone];

/** One glyph per consequence kind (and the lock on locked choices). */
export const CHIP_ICON = {
  coin: '🪙',
  hull: '⚓',
  maxHull: '🛠',
  component: '⚙',
  completed: '🔱',
  item: '🧰',
  unit: '🦑',
  relic: '🏺',
  choice: '🎴',
  upgrade: '✨',
  loss: '🪤',
  fight: '⚔',
  win: '🏆',
  lose: '💀',
  flag: '🚩',
  unlock: '🗝',
  realm: '🌊',
  boss: '👑',
  chapter: '🏮',
  interest: '💰',
  progress: '🕯',
  lock: '🔒',
} as const;

export interface ChipView {
  readonly icon: string;
  readonly label: string;
  readonly tone: ChipTone;
}

/** Name lookups the chips need. The game fills them from content; tests use stubs. */
export interface ChipNames {
  unit(id: string): string;
  item(id: string): string;
  itemIcon(id: string): string;
  augment(id: string): string;
  world(id: string): string;
  trait(id: string): string;
  unlock(id: string): string;
  /** Name of the boss a wave fights, or undefined when the wave has none. */
  waveBoss(waveId: string): string | undefined;
}

type AmountKind = Extract<Outcome, { amount: number }>['kind'];
type FlagOutcome = Extract<Outcome, { kind: typeof OutcomeKind.Flag }>;
type FightOutcome = Extract<Outcome, { kind: typeof OutcomeKind.Fight }>;
type ReplaceOutcome = Extract<Outcome, { kind: typeof OutcomeKind.ReplaceBoss }>;

interface AmountChip {
  readonly key: UiKey;
  readonly icon: string;
  /** Plain chips name the consequence and do not show the amount. */
  readonly plain?: boolean;
}

const AMOUNT_CHIPS: Record<AmountKind, AmountChip> = {
  [OutcomeKind.Gold]: { key: 'chip.gold', icon: CHIP_ICON.coin },
  [OutcomeKind.Hull]: { key: 'chip.hull', icon: CHIP_ICON.hull },
  [OutcomeKind.MaxHull]: { key: 'chip.maxHull', icon: CHIP_ICON.maxHull },
  [OutcomeKind.Components]: { key: 'chip.components', icon: CHIP_ICON.component },
  [OutcomeKind.CompletedItems]: { key: 'chip.completed', icon: CHIP_ICON.completed },
  [OutcomeKind.InterestCap]: { key: 'chip.interestCap', icon: CHIP_ICON.interest },
  [OutcomeKind.Progress]: { key: 'chip.progress', icon: CHIP_ICON.progress },
  [OutcomeKind.Chapter]: { key: 'chip.chapter', icon: CHIP_ICON.chapter, plain: true },
};

interface FlagChip {
  readonly key: UiKey;
  readonly tone: ChipTone;
  /** The flag's ref is a trait id, shown after the label. */
  readonly named?: boolean;
}

/** Flags without an entry show a generic chip, so new story flags never break the scene. */
const FLAG_CHIP: Partial<Record<RunFlag, FlagChip>> = {
  [RunFlag.RevealNextWave]: { key: 'chip.flag.revealNextWave', tone: ChipTone.Good },
  [RunFlag.ExtraElite]: { key: 'chip.flag.extraElite', tone: ChipTone.Bad },
  [RunFlag.EnemyAttackSpeed]: { key: 'chip.flag.enemyAttackSpeed', tone: ChipTone.Bad },
  [RunFlag.TraitCostPenalty]: { key: 'chip.flag.traitCostPenalty', tone: ChipTone.Bad, named: true },
  [RunFlag.TraitBonus]: { key: 'chip.flag.traitBonus', tone: ChipTone.Good, named: true },
  [RunFlag.BossHp]: { key: 'chip.flag.bossHp', tone: ChipTone.Neutral },
  [RunFlag.BossHaste]: { key: 'chip.flag.bossHaste', tone: ChipTone.Neutral },
  [RunFlag.BossMissingPart]: { key: 'chip.flag.bossMissingPart', tone: ChipTone.Good },
  [RunFlag.BossBonusItems]: { key: 'chip.flag.bossBonusItems', tone: ChipTone.Good },
  [RunFlag.SkipWave]: { key: 'chip.flag.skipWave', tone: ChipTone.Good },
  [RunFlag.StormCurse]: { key: 'chip.flag.stormCurse', tone: ChipTone.Bad },
  [RunFlag.CarrierHaste]: { key: 'chip.flag.carrierHaste', tone: ChipTone.Good },
  [RunFlag.WickLamp]: { key: 'flag.wickLamp', tone: ChipTone.Good },
};

const MINUS = '−';
const PERCENT = 100;
const toneOf = (n: number): ChipTone => (n > 0 ? ChipTone.Good : n < 0 ? ChipTone.Bad : ChipTone.Neutral);

/** Signed number as shown in a chip: +4, −2. */
export function signed(n: number): string {
  return `${n >= 0 ? '+' : MINUS}${Math.abs(n)}`;
}

const chip = (icon: string, label: string, tone: ChipTone): ChipView => ({ icon, label, tone });

function amountChip(kind: AmountKind, amount: number): ChipView {
  const entry = AMOUNT_CHIPS[kind];
  const label = entry.plain ? t(entry.key) : t(entry.key, { n: signed(amount) });
  return chip(entry.icon, label, entry.plain ? ChipTone.Good : toneOf(amount));
}

const GENERIC_FLAG: FlagChip = { key: 'chip.flag.generic', tone: ChipTone.Neutral };

function flagChip(outcome: FlagOutcome, names: ChipNames): ChipView {
  const entry = FLAG_CHIP[outcome.flag] ?? GENERIC_FLAG;
  const n = signed(Math.round(outcome.value * PERCENT));
  let label = t(entry.key, { n });
  if (entry.named && outcome.ref) label = t('chip.withName', { label, name: names.trait(outcome.ref) });
  if (outcome.rounds) label = t(outcome.rounds === 1 ? 'chip.rounds.one' : 'chip.rounds.many', { label, n: outcome.rounds });
  return chip(CHIP_ICON.flag, label, entry.tone);
}

/** One chip listing the labels of a list of outcomes, e.g. the rewards of a won fight. */
function summaryChip(icon: string, key: 'chip.win' | 'chip.lose', outcomes: readonly Outcome[], names: ChipNames, tone: ChipTone): ChipView {
  const summary = outcomeChips(outcomes, names).map((entry) => entry.label).join(' · ') || t('chip.nothing');
  return chip(icon, t(key, { summary }), tone);
}

function fightChips(outcome: FightOutcome, names: ChipNames): ChipView[] {
  const boss = names.waveBoss(outcome.waveId);
  const chips = [chip(CHIP_ICON.fight, boss ? t('chip.fightBoss', { name: boss }) : t('chip.fight'), ChipTone.Neutral)];
  if (outcome.win.length > 0) chips.push(summaryChip(CHIP_ICON.win, 'chip.win', outcome.win, names, ChipTone.Good));
  if (outcome.lose.length > 0) chips.push(summaryChip(CHIP_ICON.lose, 'chip.lose', outcome.lose, names, ChipTone.Bad));
  return chips;
}

function replaceChips(outcome: ReplaceOutcome, names: ChipNames): ChipView[] {
  const boss = names.waveBoss(outcome.waveId);
  const label = boss ? t('chip.replaceBoss', { name: boss }) : t('chip.replaceBossUnknown');
  const head = chip(CHIP_ICON.boss, label, ChipTone.Neutral);
  return outcome.win.length > 0 ? [head, summaryChip(CHIP_ICON.win, 'chip.win', outcome.win, names, ChipTone.Good)] : [head];
}

function augmentTierLabel(tier: AugmentTier): string {
  return t(`tier.${tier}`);
}

/** Chips for one outcome. Fights and boss swaps can show several. */
function chipsFor(outcome: Outcome, names: ChipNames): ChipView[] {
  switch (outcome.kind) {
    case OutcomeKind.Item:
      return [chip(names.itemIcon(outcome.itemId), t('chip.item', { name: names.item(outcome.itemId) }), ChipTone.Good)];
    case OutcomeKind.Unit:
      return [chip(CHIP_ICON.unit, t('chip.unit', { name: names.unit(outcome.unitId), stars: '★'.repeat(outcome.star) }), ChipTone.Good)];
    case OutcomeKind.Relic:
      return [chip(CHIP_ICON.relic, t('chip.relic', { name: names.augment(outcome.augmentId) }), ChipTone.Good)];
    case OutcomeKind.RelicChoice:
      return [chip(CHIP_ICON.relic, t('chip.relicChoice', { tier: augmentTierLabel(outcome.tier) }), ChipTone.Good)];
    case OutcomeKind.AugmentChoice:
      return [chip(CHIP_ICON.choice, t('chip.augmentChoice'), ChipTone.Neutral)];
    case OutcomeKind.UpgradeAugment:
      return [chip(CHIP_ICON.upgrade, t('chip.upgrade'), ChipTone.Good)];
    case OutcomeKind.LoseBestItem:
      return [chip(CHIP_ICON.loss, t('chip.loseItem'), ChipTone.Bad)];
    case OutcomeKind.Fight:
      return fightChips(outcome, names);
    case OutcomeKind.Flag:
      return [flagChip(outcome, names)];
    case OutcomeKind.Unlock:
      return [chip(CHIP_ICON.unlock, t('chip.unlock', { name: names.unlock(outcome.unlockId) }), ChipTone.Good)];
    case OutcomeKind.Realm:
      return [chip(CHIP_ICON.realm, t('chip.realm', { name: names.world(outcome.worldId) }), ChipTone.Good)];
    case OutcomeKind.ReplaceBoss:
      return replaceChips(outcome, names);
    default:
      return [amountChip(outcome.kind, outcome.amount)];
  }
}

/** Chip view models for a choice's outcomes, in order. */
export function outcomeChips(outcomes: readonly Outcome[], names: ChipNames): ChipView[] {
  return outcomes.flatMap((outcome) => chipsFor(outcome, names));
}
