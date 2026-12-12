// Percussion voices: timpani and frame drum (pitch drops onto the note), and a cymbal swell. One hit per call.
import type { VoiceFn } from './types';
import { bandpass, decayGain, highpass, loopNoise, makeOsc, shapeGain, startSources } from './kit';

const TIMPANI = {
  attack: 0.004,
  decay: 1.2,
  level: 0.45,
  dropRatio: 1.5,
  dropSeconds: 0.12,
  strikeHz: 800,
  strikeLevel: 0.25,
};

/** Timpani: a sine that drops from 1.5x onto the note, with a short noise strike. */
export const playTimpani: VoiceFn = ({ ctx, out, noise }, note) => {
  const amp = ctx.createGain();
  const end = decayGain(amp.gain, note.when, note.velocity * TIMPANI.level, TIMPANI.attack, TIMPANI.decay);
  amp.connect(out);
  const body = makeOsc(ctx, 'sine', note.freq * TIMPANI.dropRatio);
  body.frequency.exponentialRampToValueAtTime(note.freq, note.when + TIMPANI.dropSeconds);
  body.connect(amp);
  const strike = addStrike(ctx, noise, amp, note, TIMPANI.strikeHz, TIMPANI.strikeLevel);
  startSources([body, strike.source], note.when, end, [amp, ...strike.nodes]);
  return end;
};

const FRAME = {
  attack: 0.003,
  decay: 0.35,
  level: 0.35,
  dropRatio: 1.4,
  dropSeconds: 0.06,
  strikeHz: 1800,
  strikeLevel: 0.3,
};

/** Frame drum: a short, dry pitch drop with a bright strike. */
export const playFrameDrum: VoiceFn = ({ ctx, out, noise }, note) => {
  const amp = ctx.createGain();
  const end = decayGain(amp.gain, note.when, note.velocity * FRAME.level, FRAME.attack, FRAME.decay);
  amp.connect(out);
  const body = makeOsc(ctx, 'sine', note.freq * FRAME.dropRatio);
  body.frequency.exponentialRampToValueAtTime(note.freq, note.when + FRAME.dropSeconds);
  body.connect(amp);
  const strike = addStrike(ctx, noise, amp, note, FRAME.strikeHz, FRAME.strikeLevel);
  startSources([body, strike.source], note.when, end, [amp, ...strike.nodes]);
  return end;
};

const STRIKE_SECONDS = 0.03;

/** A very short band of noise that gives a drum its attack. */
function addStrike(
  ctx: AudioContext,
  noise: AudioBuffer,
  amp: AudioNode,
  note: { readonly when: number; readonly velocity: number },
  hz: number,
  level: number,
): { source: AudioBufferSourceNode; nodes: AudioNode[] } {
  const source = loopNoise(ctx, noise);
  const band = bandpass(ctx, hz, 1);
  const gain = ctx.createGain();
  decayGain(gain.gain, note.when, note.velocity * level, 0.001, STRIKE_SECONDS);
  source.connect(band).connect(gain).connect(amp);
  return { source, nodes: [band, gain] };
}

const CYMBAL = { release: 0.8, highpassHz: 6000, level: 0.12 };

/** Cymbal swell: highpassed noise that crescendos over the note's length, then releases. */
export const playCymbal: VoiceFn = ({ ctx, out, noise }, note) => {
  const hp = highpass(ctx, CYMBAL.highpassHz);
  const amp = ctx.createGain();
  const end = shapeGain(amp.gain, note.when, note.velocity * CYMBAL.level, note.seconds, 0, CYMBAL.release);
  hp.connect(amp).connect(out);
  const hiss = loopNoise(ctx, noise);
  hiss.connect(hp);
  startSources([hiss], note.when, end, [hp, amp]);
  return end;
};
