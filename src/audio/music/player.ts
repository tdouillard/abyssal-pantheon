// Music player: plays composed tracks through the music bus with per-track crossfades, a shared reverb and a voice budget.
import { MUSIC } from '../../config/music';
import type { MusicTrackId } from '../../data/music';
import { MUSIC_TRACKS } from '../../data/musicTracks';
import { dbToGain } from '../buses';
import { composeLoop } from './composer';
import { LoopCursor } from './cursor';
import { makeWhiteNoise } from './kit';
import { MusicReverb } from './reverb';
import { midiToHz } from './theory';
import type { ComposedLoop, ScheduledNote, VoiceTarget } from './types';
import { capVoices, VOICES } from './voices';

interface ActiveTrack {
  readonly gain: GainNode;
  readonly cursor: LoopCursor;
  fadeEnd: number | null;
}

type PlannedNote = ScheduledNote & { readonly out: AudioNode };

export class MusicPlayer {
  private readonly reverb: MusicReverb;
  private readonly noise: AudioBuffer;
  private readonly loops = new Map<MusicTrackId, ComposedLoop>();
  private active: ActiveTrack[] = [];
  private voiceEnds: number[] = [];

  /** `dest` is the music bus; every track reaches it dry, and through the reverb wet. */
  constructor(
    private readonly ctx: AudioContext,
    private readonly dest: AudioNode,
  ) {
    this.reverb = new MusicReverb(ctx, dest);
    this.noise = makeWhiteNoise(ctx, MUSIC.noiseSeconds);
  }

  /** Crossfades to a track; every track already playing fades out over the same time. */
  play(id: MusicTrackId): void {
    const now = this.ctx.currentTime;
    this.fadeOutAll(now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(dbToGain(MUSIC.trackDb), now + MUSIC.crossfadeSeconds);
    gain.connect(this.dest);
    gain.connect(this.reverb.input);
    const track = MUSIC_TRACKS[id];
    const cursor = new LoopCursor(this.loopFor(id), 60 / track.tempo, now + MUSIC.startDelaySeconds);
    this.active.push({ gain, cursor, fadeEnd: null });
  }

  /** Fades all music out, used by the silence cue. */
  stop(): void {
    this.fadeOutAll(this.ctx.currentTime);
  }

  /** Called every frame: schedules the notes inside the look-ahead window and retires finished fades. */
  update(now: number): void {
    this.voiceEnds = this.voiceEnds.filter((end) => end > now);
    const until = now + MUSIC.lookaheadSeconds;
    const planned: PlannedNote[] = this.active.flatMap((track) =>
      track.cursor.collect(now, until).map((note) => ({ ...note, out: track.gain })),
    );
    for (const note of capVoices(planned, this.voiceEnds.length, MUSIC.maxVoices)) {
      this.voiceEnds.push(this.playNote(note));
    }
    this.retire(now);
  }

  private fadeOutAll(now: number): void {
    const fadeEnd = now + MUSIC.crossfadeSeconds;
    for (const track of this.active) {
      if (track.fadeEnd !== null) continue;
      track.gain.gain.cancelScheduledValues(now);
      track.gain.gain.setValueAtTime(track.gain.gain.value, now);
      track.gain.gain.linearRampToValueAtTime(0, fadeEnd);
      track.fadeEnd = fadeEnd;
    }
  }

  private retire(now: number): void {
    const done = this.active.filter((track) => track.fadeEnd !== null && track.fadeEnd <= now);
    for (const track of done) track.gain.disconnect();
    this.active = this.active.filter((track) => !done.includes(track));
  }

  private playNote(note: PlannedNote): number {
    const target: VoiceTarget = { ctx: this.ctx, out: note.out, noise: this.noise };
    return VOICES[note.instrument](target, {
      when: note.when,
      seconds: note.seconds,
      freq: midiToHz(note.midi),
      velocity: note.velocity,
    });
  }

  private loopFor(id: MusicTrackId): ComposedLoop {
    const cached = this.loops.get(id);
    if (cached) return cached;
    const loop = composeLoop(MUSIC_TRACKS[id]);
    this.loops.set(id, loop);
    return loop;
  }
}
