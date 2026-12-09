// Zone colour grade (lift/gamma/gain) plus a banded vignette, in one native-resolution pass.
import { defaultFilterVert, Filter, GlProgram, UniformGroup } from 'pixi.js';
import { GRADE, VIGNETTE } from '../../config/postfx';
import type { WorldGrade } from '../../core/content/world';
import { gradeUniforms } from './gradeMath';

const [WR, WG, WB] = GRADE.lumaWeights;
const f = (v: number): string => v.toFixed(4);

// Same formula as gradePixel() in gradeMath.ts; the vignette is four flat bands rather than a smooth falloff.
const fragment = `
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform highp vec4 uInputSize;
uniform highp vec4 uOutputFrame;
uniform vec3 uLift;
uniform vec3 uGain;
uniform vec3 uGammaExp;

void main() {
  vec4 color = texture(uTexture, vTextureCoord);
  vec2 screen = vTextureCoord * uInputSize.xy / uOutputFrame.zw;
  float l = dot(color.rgb, vec3(${f(WR)}, ${f(WG)}, ${f(WB)}));
  vec3 bent = pow(max(color.rgb, vec3(0.0)), uGammaExp);
  bent += (uLift - ${f(GRADE.neutral)}) * ((1.0 - l) * (1.0 - l) * ${f(GRADE.liftStrength)});
  bent *= 1.0 + (uGain - ${f(GRADE.neutral)}) * (l * l * ${f(GRADE.gainStrength)});
  color.rgb = clamp(bent, 0.0, 1.0);
  float d = distance(screen, vec2(0.5, ${f(VIGNETTE.centerY)}));
  float band = floor(smoothstep(${f(VIGNETTE.innerRadius)}, ${f(VIGNETTE.outerRadius)}, d) * ${f(VIGNETTE.bands)}) / ${f(VIGNETTE.bands)};
  color.rgb *= 1.0 - band * ${f(VIGNETTE.strength)};
  finalColor = color;
}
`;

/** Wraps the grade filter; call setGrade when the zone changes. */
export class GradeFilter {
  readonly filter: Filter;
  private readonly uniforms = new UniformGroup({
    uLift: { value: new Float32Array(3).fill(GRADE.neutral), type: 'vec3<f32>' },
    uGain: { value: new Float32Array(3).fill(GRADE.neutral), type: 'vec3<f32>' },
    uGammaExp: { value: new Float32Array([1, 1, 1]), type: 'vec3<f32>' },
  });

  constructor() {
    this.filter = new Filter({
      glProgram: GlProgram.from({ vertex: defaultFilterVert, fragment, name: 'abyssal-grade' }),
      resources: { gradeUniforms: this.uniforms },
    });
  }

  setGrade(grade: WorldGrade): void {
    const { lift, gain, gammaExp } = gradeUniforms(grade);
    this.uniforms.uniforms.uLift = new Float32Array(lift);
    this.uniforms.uniforms.uGain = new Float32Array(gain);
    this.uniforms.uniforms.uGammaExp = new Float32Array(gammaExp);
  }
}
