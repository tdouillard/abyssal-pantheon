// Cabin crew and the ship's cat: which lines each can say, and when. Words live in i18n/en/crew.ts under the same ids.
import { BossId, SpeakerId } from './ids';
import { CrewCond, CrewPriority, type CrewCondition, type CrewLine } from '../core/run/crewTalk';
import { RunFlag } from '../core/content/story';

/** Speaker of the ship's cat, which has no portrait. */
export const CrewVoice = { Cat: 'cat' } as const;

/** The people in the cabin who talk when clicked. */
export const CREW_SPEAKERS = [SpeakerId.FirstMate, SpeakerId.Cook, SpeakerId.Navigator, SpeakerId.Diver] as const;
export type CrewSpeaker = (typeof CREW_SPEAKERS)[number];

const { Generic, News, Urgent } = CrewPriority;

const when = {
  zone: (zone: number): CrewCondition => ({ kind: CrewCond.Zone, zone }),
  runStart: { kind: CrewCond.RunStart } as CrewCondition,
  hullBelow: (fraction: number): CrewCondition => ({ kind: CrewCond.HullBelow, fraction }),
  goldAtLeast: (amount: number): CrewCondition => ({ kind: CrewCond.GoldAtLeast, amount }),
  won: { kind: CrewCond.LastRound, won: true } as CrewCondition,
  lost: { kind: CrewCond.LastRound, won: false } as CrewCondition,
  winStreak: (count: number): CrewCondition => ({ kind: CrewCond.Streak, won: true, count }),
  lossStreak: (count: number): CrewCondition => ({ kind: CrewCond.Streak, won: false, count }),
  bossAhead: (bossId?: string): CrewCondition => ({ kind: CrewCond.BossAhead, bossId }),
  flag: (flag: RunFlag): CrewCondition => ({ kind: CrewCond.Flag, flag }),
  chapter: (chapter: number): CrewCondition => ({ kind: CrewCond.ChapterAtLeast, chapter }),
} as const;

/** Line ids are `<voice>.<slug>`; the text lives at the same id in i18n. */
function line(voice: string, slug: string, priority: CrewPriority, conditions: readonly CrewCondition[] = []): CrewLine {
  return { id: `${voice}.${slug}`, speaker: voice, priority, conditions };
}

const FIRST_MATE: readonly CrewLine[] = [
  line(SpeakerId.FirstMate, 'start', News, [when.runStart]),
  line(SpeakerId.FirstMate, 'dock', Generic),
  line(SpeakerId.FirstMate, 'rope', Generic),
  line(SpeakerId.FirstMate, 'ledger', Generic),
  line(SpeakerId.FirstMate, 'stand', Generic),
  line(SpeakerId.FirstMate, 'veteran', Generic),
  line(SpeakerId.FirstMate, 'wickLamp', News, [when.flag(RunFlag.WickLamp)]),
  line(SpeakerId.FirstMate, 'lowHull', News, [when.hullBelow(0.5)]),
  line(SpeakerId.FirstMate, 'critical', Urgent, [when.hullBelow(0.25)]),
  line(SpeakerId.FirstMate, 'goldRich', News, [when.goldAtLeast(30)]),
  line(SpeakerId.FirstMate, 'lossStreak', News, [when.lossStreak(2)]),
  line(SpeakerId.FirstMate, 'winStreak', News, [when.winStreak(3)]),
  line(SpeakerId.FirstMate, 'lastWon', News, [when.won]),
  line(SpeakerId.FirstMate, 'lastLost', News, [when.lost]),
  line(SpeakerId.FirstMate, 'zone1', News, [when.zone(1)]),
  line(SpeakerId.FirstMate, 'bossNext', Urgent, [when.bossAhead()]),
  line(SpeakerId.FirstMate, 'jormungandr', Urgent, [when.bossAhead(BossId.Jormungandr)]),
  line(SpeakerId.FirstMate, 'quetzalcoatl', Urgent, [when.bossAhead(BossId.Quetzalcoatl)]),
];

const COOK: readonly CrewLine[] = [
  line(SpeakerId.Cook, 'start', News, [when.runStart]),
  line(SpeakerId.Cook, 'stew', Generic),
  line(SpeakerId.Cook, 'salt', Generic),
  line(SpeakerId.Cook, 'bread', Generic),
  line(SpeakerId.Cook, 'fish', Generic),
  line(SpeakerId.Cook, 'gull', Generic),
  line(SpeakerId.Cook, 'lamp', Generic),
  line(SpeakerId.Cook, 'cat', Generic),
  line(SpeakerId.Cook, 'lowHull', News, [when.hullBelow(0.5)]),
  line(SpeakerId.Cook, 'critical', Urgent, [when.hullBelow(0.25)]),
  line(SpeakerId.Cook, 'goldRich', News, [when.goldAtLeast(30)]),
  line(SpeakerId.Cook, 'winStreak', News, [when.winStreak(3)]),
  line(SpeakerId.Cook, 'lossStreak', News, [when.lossStreak(2)]),
  line(SpeakerId.Cook, 'lastWon', News, [when.won]),
  line(SpeakerId.Cook, 'lastLost', News, [when.lost]),
  line(SpeakerId.Cook, 'zone1', News, [when.zone(1)]),
  line(SpeakerId.Cook, 'bossNext', Urgent, [when.bossAhead()]),
  line(SpeakerId.Cook, 'jormungandr', Urgent, [when.bossAhead(BossId.Jormungandr)]),
  line(SpeakerId.Cook, 'quetzalcoatl', Urgent, [when.bossAhead(BossId.Quetzalcoatl)]),
];

const NAVIGATOR: readonly CrewLine[] = [
  line(SpeakerId.Navigator, 'start', News, [when.runStart]),
  line(SpeakerId.Navigator, 'stars', Generic),
  line(SpeakerId.Navigator, 'ys', Generic),
  line(SpeakerId.Navigator, 'atlantis', Generic),
  line(SpeakerId.Navigator, 'compass', Generic),
  line(SpeakerId.Navigator, 'sextant', Generic),
  line(SpeakerId.Navigator, 'banter', Generic),
  line(SpeakerId.Navigator, 'cook', Generic),
  line(SpeakerId.Navigator, 'wickLamp', News, [when.flag(RunFlag.WickLamp)]),
  line(SpeakerId.Navigator, 'zone0', News, [when.zone(0)]),
  line(SpeakerId.Navigator, 'chapter2', News, [when.chapter(2)]),
  line(SpeakerId.Navigator, 'lowHull', News, [when.hullBelow(0.5)]),
  line(SpeakerId.Navigator, 'critical', Urgent, [when.hullBelow(0.25)]),
  line(SpeakerId.Navigator, 'lastWon', News, [when.won]),
  line(SpeakerId.Navigator, 'lastLost', News, [when.lost]),
  line(SpeakerId.Navigator, 'bossNext', Urgent, [when.bossAhead()]),
  line(SpeakerId.Navigator, 'jormungandr', Urgent, [when.bossAhead(BossId.Jormungandr)]),
  line(SpeakerId.Navigator, 'quetzalcoatl', Urgent, [when.bossAhead(BossId.Quetzalcoatl)]),
];

const DIVER: readonly CrewLine[] = [
  line(SpeakerId.Diver, 'start', News, [when.runStart]),
  line(SpeakerId.Diver, 'trench', Generic),
  line(SpeakerId.Diver, 'light', Generic),
  line(SpeakerId.Diver, 'suit', Generic),
  line(SpeakerId.Diver, 'breath', Generic),
  line(SpeakerId.Diver, 'quiet', Generic),
  line(SpeakerId.Diver, 'cook', Generic),
  line(SpeakerId.Diver, 'wickLamp', News, [when.flag(RunFlag.WickLamp)]),
  line(SpeakerId.Diver, 'zone1', News, [when.zone(1)]),
  line(SpeakerId.Diver, 'zone2', News, [when.zone(2)]),
  line(SpeakerId.Diver, 'lowHull', News, [when.hullBelow(0.5)]),
  line(SpeakerId.Diver, 'critical', Urgent, [when.hullBelow(0.25)]),
  line(SpeakerId.Diver, 'lastWon', News, [when.won]),
  line(SpeakerId.Diver, 'lastLost', News, [when.lost]),
  line(SpeakerId.Diver, 'bossNext', Urgent, [when.bossAhead()]),
  line(SpeakerId.Diver, 'jormungandr', Urgent, [when.bossAhead(BossId.Jormungandr)]),
  line(SpeakerId.Diver, 'quetzalcoatl', Urgent, [when.bossAhead(BossId.Quetzalcoatl)]),
];

const CAT: readonly CrewLine[] = [
  line(CrewVoice.Cat, 'purr', Generic),
  line(CrewVoice.Cat, 'log', Generic),
  line(CrewVoice.Cat, 'stretch', Generic),
  line(CrewVoice.Cat, 'meow', Generic),
  line(CrewVoice.Cat, 'highShelf', Generic, [when.hullBelow(0.5)]),
  line(CrewVoice.Cat, 'tribute', Generic, [when.won]),
];

/** Lines each crew member can say, by speaker. */
export const CREW_LINES: Readonly<Record<CrewSpeaker, readonly CrewLine[]>> = {
  [SpeakerId.FirstMate]: FIRST_MATE,
  [SpeakerId.Cook]: COOK,
  [SpeakerId.Navigator]: NAVIGATOR,
  [SpeakerId.Diver]: DIVER,
};

/** The ship's cat: a click gives one of these. */
export const CAT_LINES: readonly CrewLine[] = CAT;

/** Every line in the cabin, for completeness checks. */
export const ALL_CREW_LINES: readonly CrewLine[] = [...FIRST_MATE, ...COOK, ...NAVIGATOR, ...DIVER, ...CAT];
