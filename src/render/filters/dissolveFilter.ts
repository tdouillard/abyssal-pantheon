// Per-sprite dissolve: pixels drop out by hashed noise (head first), with a pale band at the break-up edge.
import { defaultFilterVert, Filter, GlProgram, UniformGroup } from 'pixi.js';
import { DISSOLVE } from '../../config/postfx';

const f = (v: number): string => v.toFixed(4);

// Same hash and thresholds as dissolveNoise / dissolveValue / dissolveCut in dissolveMath.ts, so the
// particles shed on the CPU leave where the shader removes pixels. Float-only, so it also compiles on WebGL1.
const fragment = `
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform highp vec4 uInputSize;
uniform highp vec4 uOutputFrame;
uniform float uAmount;
uniform float uSeed;

void main() {
  vec4 color = texture(uTexture, vTextureCoord);
  vec2 px = floor(vTextureCoord * uInputSize.xy);
  float a = mod(px.x * ${f(DISSOLVE.hash.x)} + px.y * ${f(DISSOLVE.hash.y)} + uSeed * ${f(DISSOLVE.hash.seed)}, ${f(DISSOLVE.hash.modulus)});
  float noise = mod(a * a + ${f(DISSOLVE.hash.mix)}, ${f(DISSOLVE.hash.modulus)}) / ${f(DISSOLVE.hash.modulus)};
  float value = noise * ${f(DISSOLVE.noiseWeight)} + (px.y / uOutputFrame.w) * ${f(DISSOLVE.heightWeight)};
  float cut = uAmount * ${f(DISSOLVE.spread)} - ${f(DISSOLVE.offset)};
  float keep = value < cut ? 0.0 : 1.0;
  float edge = value < cut + ${f(DISSOLVE.edge)} ? ${f(DISSOLVE.edgeMix)} : 0.0;
  finalColor = vec4(mix(color.rgb, vec3(color.a), edge), color.a) * keep;
}
`;

/** One filter per dying unit; `amount` runs 0 (whole) to 1 (gone). */
export class DissolveFilter {
  readonly filter: Filter;
  private readonly uniforms: UniformGroup;

  constructor(seed: number) {
    this.uniforms = new UniformGroup({
      uAmount: { value: 0, type: 'f32' },
      uSeed: { value: seed, type: 'f32' },
    });
    this.filter = new Filter({
      glProgram: GlProgram.from({ vertex: defaultFilterVert, fragment, name: 'abyssal-dissolve' }),
      resources: { dissolveUniforms: this.uniforms },
    });
  }

  setAmount(amount: number): void {
    this.uniforms.uniforms.uAmount = Math.min(1, Math.max(0, amount));
  }
}
