// Shared hall reverb for the music bus: a decaying-noise stereo impulse in a convolver, mixed in by wet level.
import { MUSIC } from '../../config/music';

/** Stereo impulse of decaying noise; the long tail gives the room its orchestral size. */
export function makeImpulse(ctx: BaseAudioContext, seconds: number, decayPower: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** decayPower;
  }
  return buffer;
}

export class MusicReverb {
  /** Every music track feeds this node; the wet signal returns to `dest`. */
  readonly input: GainNode;

  constructor(ctx: AudioContext, dest: AudioNode) {
    this.input = ctx.createGain();
    const convolver = ctx.createConvolver();
    convolver.buffer = makeImpulse(ctx, MUSIC.reverbSeconds, MUSIC.reverbDecay);
    const wet = ctx.createGain();
    wet.gain.value = MUSIC.reverbWet;
    this.input.connect(convolver).connect(wet).connect(dest);
  }
}
