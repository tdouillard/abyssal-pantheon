// What each hub hotspot says: crew and cat lines from the data, lore from the set pieces, object labels from i18n.
import type { Content } from '../../core/content';
import type { SpeakerDef } from '../../core/content/story';
import { CrewMemory, hasNews, pickCrewLine, type CrewContext, type CrewLine } from '../../core/run/crewTalk';
import { CAT_LINES, CREW_LINES, CrewVoice, type CrewSpeaker } from '../../data/crew';
import { SpeakerId } from '../../data/ids';
import { text } from '../../i18n';
import type { CrewUiKey } from '../../i18n/en/crew';
import { CabinHotspot } from '../../render/hub/types';
import { loreKeysFor, pickLore, type LoreKeys } from './cabinLore';
import type { StoryVisitor } from '../../core/run/visitors';

/** A hotspot's line in the cabin: who speaks, how they are named, and the words. */
export interface Talker {
  readonly name: string;
  readonly speaker: SpeakerDef | null;
  readonly line: string;
}

interface Seat {
  readonly hotspot: CabinHotspot;
  /** Speaker id for crew; the cat has none. */
  readonly voice: string;
  readonly lines: readonly CrewLine[];
  /** Crew have a name from i18n and can raise an alert; the cat only has a label. */
  readonly crew: boolean;
}

function crewSeat(hotspot: CabinHotspot, speaker: CrewSpeaker): Seat {
  return { hotspot, voice: speaker, lines: CREW_LINES[speaker], crew: true };
}

const SEATS: readonly Seat[] = [
  crewSeat(CabinHotspot.FirstMate, SpeakerId.FirstMate),
  crewSeat(CabinHotspot.Cook, SpeakerId.Cook),
  crewSeat(CabinHotspot.Navigator, SpeakerId.Navigator),
  crewSeat(CabinHotspot.Diver, SpeakerId.Diver),
  { hotspot: CabinHotspot.Cat, voice: CrewVoice.Cat, lines: CAT_LINES, crew: false },
];

const OBJECT_LINE: Partial<Record<CabinHotspot, CrewUiKey>> = {
  [CabinHotspot.Bottle]: 'object.bottle',
  [CabinHotspot.Bell]: 'object.bell',
  [CabinHotspot.Lamp0]: 'object.lamp',
  [CabinHotspot.Lamp1]: 'object.lamp',
  [CabinHotspot.Lamp2]: 'object.lamp',
  [CabinHotspot.Lamp3]: 'object.lamp',
};
const GULL_LINES: LoreKeys = ['object.gull.1', 'object.gull.2'];
const OBJECT_POOL: Partial<Record<CabinHotspot, LoreKeys>> = {
  [CabinHotspot.Water]: ['object.water.1', 'object.water.2'],
  [CabinHotspot.Gull0]: GULL_LINES,
  [CabinHotspot.Gull1]: GULL_LINES,
  [CabinHotspot.Gull2]: GULL_LINES,
};

/** Label for each hotspot that is not a crew member (crew are named after their speaker). */
const LABEL: Record<CabinHotspot, CrewUiKey | null> = {
  [CabinHotspot.Window]: 'label.window',
  [CabinHotspot.Log]: 'label.log',
  [CabinHotspot.FirstMate]: null,
  [CabinHotspot.Cook]: null,
  [CabinHotspot.Navigator]: null,
  [CabinHotspot.Diver]: null,
  [CabinHotspot.Cat]: 'name.cat',
  [CabinHotspot.RelicShelf]: 'label.relicShelf',
  [CabinHotspot.MusicBox]: 'label.musicBox',
  [CabinHotspot.Chart]: 'label.chart',
  [CabinHotspot.Compass]: 'label.compass',
  [CabinHotspot.Lantern]: 'label.lantern',
  [CabinHotspot.Bottle]: 'label.bottle',
  [CabinHotspot.StatueKing]: 'label.statueKing',
  [CabinHotspot.StatueSiren]: 'label.statueSiren',
  [CabinHotspot.Serpent]: 'label.serpent',
  [CabinHotspot.Titan]: 'label.titan',
  [CabinHotspot.Bestiary]: 'label.bestiary',
  [CabinHotspot.Water]: 'label.water',
  [CabinHotspot.Campfire]: 'label.campfire',
  [CabinHotspot.Bell]: 'label.bell',
  [CabinHotspot.Lamp0]: 'label.lamp',
  [CabinHotspot.Lamp1]: 'label.lamp',
  [CabinHotspot.Lamp2]: 'label.lamp',
  [CabinHotspot.Lamp3]: 'label.lamp',
  [CabinHotspot.Gull0]: 'label.gull',
  [CabinHotspot.Gull1]: 'label.gull',
  [CabinHotspot.Gull2]: 'label.gull',
  [CabinHotspot.Visitor]: 'label.visitor',
};

function seatOf(id: CabinHotspot): Seat | null {
  return SEATS.find((seat) => seat.hotspot === id) ?? null;
}

/** Owns the per-run memory of lines said, and turns clicks into lines. */
export class CabinTalk {
  private ctx: CrewContext | null = null;
  private readonly memory = new CrewMemory();

  constructor(
    private readonly content: Content,
    private readonly random: () => number,
  ) {}

  /** Sets the run snapshot the next lines are chosen from. */
  setContext(ctx: CrewContext): void {
    this.ctx = ctx;
  }

  /** Display name of a hotspot. */
  nameOf(id: CabinHotspot): string {
    const seat = seatOf(id);
    if (seat?.crew) return text.speaker(seat.voice) ?? seat.voice;
    const key = LABEL[id];
    return key ? text.crewUi(key) : id;
  }

  /** Every crew member (not the cat), and whether they have news for an alert. */
  alertState(): ReadonlyArray<{ readonly hotspot: CabinHotspot; readonly news: boolean }> {
    return SEATS.filter((seat) => seat.crew).map((seat) => ({ hotspot: seat.hotspot, news: this.ctx !== null && hasNews(seat.lines, this.ctx, this.memory) }));
  }

  /** The next line a hotspot says: crew or cat from the data, lore from the set pieces; null when nothing is eligible. */
  talk(id: CabinHotspot): Talker | null {
    const seat = seatOf(id);
    if (seat) return this.crewTalk(seat);
    return this.lore(id);
  }

  /** The line of an object, the gulls or the water, or the cook at the fire; null when the hotspot has none of these. */
  objectTalk(id: CabinHotspot): Talker | null {
    if (id === CabinHotspot.Campfire) return this.speakerLine(SpeakerId.Cook, 'object.campfire');
    const pool = OBJECT_POOL[id];
    if (pool) return this.pooledLine(id, pool);
    const key = OBJECT_LINE[id];
    return key ? this.objectLine(id, key) : null;
  }

  /** A line picked at random from a few lines of one object (the water, the gulls). */
  pooledLine(id: CabinHotspot, keys: LoreKeys): Talker {
    return this.objectLine(id, pickLore(keys, this.random()));
  }

  /** A line said by someone other than the hotspot's own seat, with their portrait (the cook at the campfire). */
  speakerLine(speakerId: string, key: CrewUiKey): Talker {
    return { name: text.speaker(speakerId) ?? speakerId, speaker: this.speakerDef(speakerId), line: text.crewUi(key) };
  }

  /** The story visitor's hook: who they are and the line that says why they came. */
  visitorLine(visitor: StoryVisitor): Talker {
    return { name: text.speaker(visitor.speakerId) ?? visitor.speakerId, speaker: this.speakerDef(visitor.speakerId), line: text.story(visitor.storyId)?.hook ?? '' };
  }

  /** A line from an object (the bottle, the lantern, the statues) with no speaker portrait. */
  objectLine(id: CabinHotspot, key: CrewUiKey): Talker {
    return { name: this.nameOf(id), speaker: null, line: text.crewUi(key) };
  }

  private crewTalk(seat: Seat): Talker | null {
    if (this.ctx === null) return null;
    const line = pickCrewLine(seat.lines, this.ctx, this.memory, this.random);
    if (!line) return null;
    return { name: this.nameOf(seat.hotspot), speaker: this.speakerOf(seat), line: text.crew(line.id) };
  }

  private lore(id: CabinHotspot): Talker | null {
    if (this.ctx === null) return null;
    const keys = loreKeysFor(id, this.ctx);
    if (!keys) return null;
    return this.objectLine(id, pickLore(keys, this.random()));
  }

  private speakerOf(seat: Seat): SpeakerDef | null {
    return seat.crew ? this.speakerDef(seat.voice) : null;
  }

  private speakerDef(id: string): SpeakerDef | null {
    return this.content.speakers.has(id) ? this.content.speakers.get(id) : null;
  }
}
