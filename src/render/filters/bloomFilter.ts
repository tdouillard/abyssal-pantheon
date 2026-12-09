// Stepped pixel bloom: blurs the small emissive target, quantises it into flat levels and adds it to the frame.
import { defaultFilterVert, Filter, GlProgram, UniformGroup, type TextureSource } from 'pixi.js';
import { BLOOM } from '../../config/postfx';

const f = (v: number): string => v.toFixed(4);

// Same ladder as bloomLevel() in bloomMath.ts. The target is sampled with nearest filtering, so each level
// lands as a flat block of `downscale` native pixels.
const fragment = `
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform sampler2D uEmissive;
uniform highp vec4 uInputSize;
uniform highp vec4 uOutputFrame;
uniform vec2 uTexel;

void main() {
  vec4 color = texture(uTexture, vTextureCoord);
  vec2 screen = vTextureCoord * uInputSize.xy / uOutputFrame.zw;
  vec3 glow = vec3(0.0);
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      float w = (2.0 - abs(float(dx))) * (2.0 - abs(float(dy))) / 16.0;
      glow += w * texture(uEmissive, screen + vec2(float(dx), float(dy)) * uTexel * ${f(BLOOM.blurRadius)}).rgb;
    }
  }
  float b = min(1.0, max(glow.r, max(glow.g, glow.b)) * ${f(BLOOM.boost)});
  float level = b < ${f(BLOOM.threshold)} ? 0.0 : min(1.0, ceil((b - ${f(BLOOM.threshold)}) / ${f(1 - BLOOM.threshold)} * ${f(BLOOM.steps)}) / ${f(BLOOM.steps)});
  vec3 hue = glow / max(max(glow.r, max(glow.g, glow.b)), 0.001);
  color.rgb += hue * level * ${f(BLOOM.strength)};
  finalColor = color;
}
`;

/** Bloom composite; rebuilt when the emissive target is resized because the texture binding is fixed at creation. */
export function createBloomFilter(emissive: TextureSource): Filter {
  const uniforms = new UniformGroup({ uTexel: { value: new Float32Array([1 / emissive.width, 1 / emissive.height]), type: 'vec2<f32>' } });
  return new Filter({
    glProgram: GlProgram.from({ vertex: defaultFilterVert, fragment, name: 'abyssal-bloom' }),
    resources: { bloomUniforms: uniforms, uEmissive: emissive },
  });
}
