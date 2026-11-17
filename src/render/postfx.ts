// The single global post-process pass: canvas grain, vignette, zone colour grade and impact aberration.
import { defaultFilterVert, Filter, GlProgram, UniformGroup } from 'pixi.js';
import { toUnit } from './color';

const fragment = `
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform highp vec4 uInputSize;
uniform highp vec4 uOutputFrame;
uniform float uTime;
uniform float uGrain;
uniform float uVignette;
uniform vec3 uGrade;
uniform float uGradeAmount;
uniform float uAberration;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  vec2 uv = vTextureCoord;
  vec2 screen = uv * uInputSize.xy / uOutputFrame.zw;
  vec2 offset = (screen - 0.5) * uAberration * 0.012 * uOutputFrame.zw * uInputSize.zw;
  vec4 color = texture(uTexture, uv);
  color.r = texture(uTexture, uv + offset).r;
  color.b = texture(uTexture, uv - offset).b;
  // Canvas weave plus slow paper fibres: static, so it reads as material rather than video noise.
  vec2 px = screen * uOutputFrame.zw;
  float weave = (sin(px.x * 1.7) * sin(px.y * 1.7)) * 0.5 + 0.5;
  float fibre = noise(px * 0.05) * 0.6 + noise(px * 0.4) * 0.4;
  float grain = (weave * 0.35 + fibre * 0.65 - 0.5) * uGrain;
  color.rgb += grain * color.a;
  vec3 graded = color.rgb * mix(vec3(1.0), uGrade * 1.6, uGradeAmount);
  color.rgb = mix(color.rgb, graded, 0.5);
  float d = distance(screen, vec2(0.5, 0.46));
  color.rgb *= 1.0 - smoothstep(0.35, 0.85, d) * uVignette;
  finalColor = color;
}
`;

export interface PostFxParams {
  grain: number;
  vignette: number;
  gradeAmount: number;
}

/** Wraps the filter and its uniforms. */
export class PostFx {
  readonly filter: Filter;
  private readonly uniforms: UniformGroup;
  private aberration = 0;

  constructor(params: PostFxParams = { grain: 0.09, vignette: 0.7, gradeAmount: 0.18 }) {
    this.uniforms = new UniformGroup({
      uTime: { value: 0, type: 'f32' },
      uGrain: { value: params.grain, type: 'f32' },
      uVignette: { value: params.vignette, type: 'f32' },
      uGrade: { value: new Float32Array([1, 1, 1]), type: 'vec3<f32>' },
      uGradeAmount: { value: params.gradeAmount, type: 'f32' },
      uAberration: { value: 0, type: 'f32' },
    });
    this.filter = new Filter({
      glProgram: GlProgram.from({ vertex: defaultFilterVert, fragment, name: 'abyssal-postfx' }),
      resources: { postUniforms: this.uniforms },
    });
  }

  /** Tints the whole frame toward a zone colour. */
  setGrade(hex: string): void {
    this.uniforms.uniforms.uGrade = new Float32Array(toUnit(hex));
  }

  /** Brief chromatic split on heavy impacts. */
  kick(amount: number): void {
    this.aberration = Math.max(this.aberration, amount);
  }

  update(dtSeconds: number): void {
    this.aberration = Math.max(0, this.aberration - dtSeconds * 3);
    this.uniforms.uniforms.uAberration = this.aberration;
    this.uniforms.uniforms.uTime = (this.uniforms.uniforms.uTime as number) + dtSeconds;
  }
}
