// Pitched orchestral voices: strings, plucked, brass, wind, choir, bells and double bass. One note per call.
import type { VoiceFn } from './types';
import { bandpass, decayGain, loopNoise, lowpass, makeOsc, oscStack, shapeGain, startSources, vibrato } from './kit';

const STRINGS = {
  attack: 0.55,
  release: 0.7,
  cutoffHz: 2500,
  level: 0.14,
  detune: [-9, -3, 3, 9],
  vibratoHz: 5,
  vibratoCents: 7,
};

export const playStrings: VoiceFn = ({ ctx, out }, note) => {
  const filter = lowpass(ctx, STRINGS.cutoffHz);
  const amp = ctx.createGain();
  const end = shapeGain(
    amp.gain,
    note.when,
    note.velocity * STRINGS.level,
    STRINGS.attack,
    note.seconds,
    STRINGS.release,
  );
  filter.connect(amp).connect(out);
  const oscs = oscStack(ctx, 'sawtooth', note.freq, STRINGS.detune, filter);
  const lfo = vibrato(
    ctx,
    STRINGS.vibratoHz,
    STRINGS.vibratoCents,
    oscs.map((osc) => osc.detune),
    note.when,
    end,
  );
  startSources(oscs, note.when, end, [filter, amp, ...lfo]);
  return end;
};

const PLUCK = { attack: 0.004, decay: 1.4, level: 0.3, overtone: 0.35 };

/** Harp and pizzicato: a triangle body with a quiet octave shimmer, decaying fast. */
export const playPluck: VoiceFn = ({ ctx, out }, note) => {
  const amp = ctx.createGain();
  const end = decayGain(amp.gain, note.when, note.velocity * PLUCK.level, PLUCK.attack, PLUCK.decay);
  amp.connect(out);
  const body = makeOsc(ctx, 'triangle', note.freq);
  const shimmer = makeOsc(ctx, 'sine', note.freq * 2);
  const overtone = ctx.createGain();
  overtone.gain.value = PLUCK.overtone;
  body.connect(amp);
  shimmer.connect(overtone).connect(amp);
  startSources([body, shimmer], note.when, end, [amp, overtone]);
  return end;
};

const BRASS = {
  attack: 0.07,
  release: 0.2,
  closedHz: 500,
  openHz: 2400,
  sustainHz: 1100,
  q: 2,
  level: 0.1,
  detune: [-7, 7],
};

/** Brass section: detuned saws through a filter that opens on the attack. */
export const playBrass: VoiceFn = ({ ctx, out }, note) => {
  const filter = lowpass(ctx, BRASS.closedHz, BRASS.q);
  const hold = Math.max(note.when + BRASS.attack, note.when + note.seconds);
  filter.frequency.setValueAtTime(BRASS.closedHz, note.when);
  filter.frequency.linearRampToValueAtTime(BRASS.openHz, note.when + BRASS.attack);
  filter.frequency.exponentialRampToValueAtTime(BRASS.sustainHz, hold);
  const amp = ctx.createGain();
  const end = shapeGain(amp.gain, note.when, note.velocity * BRASS.level, BRASS.attack, note.seconds, BRASS.release);
  filter.connect(amp).connect(out);
  const oscs = oscStack(ctx, 'sawtooth', note.freq, BRASS.detune, filter);
  startSources(oscs, note.when, end, [filter, amp]);
  return end;
};

const FLUTE = { attack: 0.12, release: 0.25, level: 0.16, breathHz: 2000, breathQ: 1.5, breathLevel: 0.05 };
const FLUTE_VIBRATO = { hz: 5, fraction: 0.008 };

/** Flute: a sine with a breathy band of noise and gentle pitch vibrato. */
export const playFlute: VoiceFn = ({ ctx, out, noise }, note) => {
  const amp = ctx.createGain();
  const end = shapeGain(amp.gain, note.when, note.velocity * FLUTE.level, FLUTE.attack, note.seconds, FLUTE.release);
  amp.connect(out);
  const tone = makeOsc(ctx, 'sine', note.freq);
  tone.connect(amp);
  const breath = bandpass(ctx, FLUTE.breathHz, FLUTE.breathQ);
  const breathGain = ctx.createGain();
  breathGain.gain.value = FLUTE.breathLevel;
  const hiss = loopNoise(ctx, noise);
  hiss.connect(breath).connect(breathGain).connect(amp);
  const lfo = vibrato(ctx, FLUTE_VIBRATO.hz, note.freq * FLUTE_VIBRATO.fraction, [tone.frequency], note.when, end);
  startSources([tone, hiss], note.when, end, [amp, breath, breathGain, ...lfo]);
  return end;
};

const CHOIR = {
  attack: 0.35,
  release: 0.5,
  level: 0.1,
  formants: [
    [700, 8],
    [1200, 10],
    [2600, 12],
  ],
  vibratoHz: 4.5,
  vibratoCents: 10,
};

/** Choir "aah": a saw through three parallel formant bands. */
export const playChoir: VoiceFn = ({ ctx, out }, note) => {
  const amp = ctx.createGain();
  const end = shapeGain(amp.gain, note.when, note.velocity * CHOIR.level, CHOIR.attack, note.seconds, CHOIR.release);
  amp.connect(out);
  const osc = makeOsc(ctx, 'sawtooth', note.freq);
  const formants = CHOIR.formants.map(([hz, q]) => {
    const band = bandpass(ctx, hz ?? 0, q ?? 1);
    osc.connect(band).connect(amp);
    return band;
  });
  const lfo = vibrato(ctx, CHOIR.vibratoHz, CHOIR.vibratoCents, [osc.detune], note.when, end);
  startSources([osc], note.when, end, [amp, ...formants, ...lfo]);
  return end;
};

const CELESTA = {
  attack: 0.004,
  decay: 1.5,
  level: 0.2,
  partials: [
    [1, 0.7],
    [3.01, 0.2],
    [5.4, 0.08],
  ],
};

/** Celesta and glockenspiel: inharmonic sine partials with a fast decay. */
export const playCelesta: VoiceFn = ({ ctx, out }, note) => {
  const amp = ctx.createGain();
  const end = decayGain(amp.gain, note.when, note.velocity * CELESTA.level, CELESTA.attack, CELESTA.decay);
  amp.connect(out);
  const partials = CELESTA.partials.map(([ratio, level]) => {
    const osc = makeOsc(ctx, 'sine', note.freq * (ratio ?? 1));
    const gain = ctx.createGain();
    gain.gain.value = level ?? 0;
    osc.connect(gain).connect(amp);
    return { osc, gain };
  });
  startSources(
    partials.map((p) => p.osc),
    note.when,
    end,
    [amp, ...partials.map((p) => p.gain)],
  );
  return end;
};

const CONTRABASS = { attack: 0.04, release: 0.2, cutoffHz: 900, level: 0.3 };

/** Double bass: a sine and a triangle through a low-pass. */
export const playContrabass: VoiceFn = ({ ctx, out }, note) => {
  const filter = lowpass(ctx, CONTRABASS.cutoffHz);
  const amp = ctx.createGain();
  const end = shapeGain(
    amp.gain,
    note.when,
    note.velocity * CONTRABASS.level,
    CONTRABASS.attack,
    note.seconds,
    CONTRABASS.release,
  );
  filter.connect(amp).connect(out);
  const sine = makeOsc(ctx, 'sine', note.freq);
  const tri = makeOsc(ctx, 'triangle', note.freq);
  sine.connect(filter);
  tri.connect(filter);
  startSources([sine, tri], note.when, end, [filter, amp]);
  return end;
};

const REED = { attack: 0.02, release: 0.1, cutoffHz: 1400, level: 0.1, detune: [-5, 5] };

/** Reed or accordion: detuned squares softened by a low-pass. */
export const playReed: VoiceFn = ({ ctx, out }, note) => {
  const filter = lowpass(ctx, REED.cutoffHz);
  const amp = ctx.createGain();
  const end = shapeGain(amp.gain, note.when, note.velocity * REED.level, REED.attack, note.seconds, REED.release);
  filter.connect(amp).connect(out);
  const oscs = oscStack(ctx, 'square', note.freq, REED.detune, filter);
  startSources(oscs, note.when, end, [filter, amp]);
  return end;
};
