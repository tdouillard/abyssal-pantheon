// What each hub hotspot says: crew and cat lines from the data, lore from the set pieces, object labels from i18n.
import type { Content } from '../../core/content';
import type { SpeakerDef } from '../../core/content/story';
import { CrewMemory, hasNews, pickCrewLine, type CrewContext, type CrewLine } from '../../core/run/crewTalk';
import { CAT_LINES, CREW_LINES, CrewVoice, type CrewSpeaker } from '../../data/crew';
import { SpeakerId } from '../../data/ids';
import { text } from '../../i18n';
import type { CrewUiKey } from '../../i18n/en/crew';
import { CabinHotspot } from '../../render/hub/types';
import { loreKeysFor, pickLore } from './cabinLore';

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
    if (!seat.crew || !this.content.speakers.has(seat.voice)) return null;
    return this.content.speakers.get(seat.voice);
  }
}
