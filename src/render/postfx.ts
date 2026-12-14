// The post stack at native resolution: bloom, grade and fog, each switched by the effects a quality level allows.
import type { Container, Filter, Renderer } from 'pixi.js';
import { PostFxEffect } from '../config/postfx';
import type { WorldDef } from '../core/content/world';
import { EmissiveBloom } from './filters/emissiveBloom';
import { FogLayer } from './filters/fogLayer';
import { GradeFilter } from './filters/gradeFilter';

export class PostFx {
  readonly fog = new FogLayer();
  readonly bloom: EmissiveBloom;
  private readonly grade = new GradeFilter();
  private effects: ReadonlySet<PostFxEffect> = new Set();
  private size = { width: 0, height: 0 };
  private world: WorldDef | null = null;

  constructor(width: number, height: number) {
    this.bloom = new EmissiveBloom(width, height);
    this.size = { width, height };
  }

  has(effect: PostFxEffect): boolean {
    return this.effects.has(effect);
  }

  setEffects(effects: ReadonlySet<PostFxEffect>): void {
    this.effects = effects;
    this.fog.graphics.visible = effects.has(PostFxEffect.Fog);
    this.repaintFog();
  }

  /** Switches the grade tokens and fog colour to a zone's. */
  setWorld(world: WorldDef): void {
    this.world = world;
    this.grade.setGrade(world.grade);
    this.repaintFog();
  }

  resize(width: number, height: number): void {
    this.size = { width, height };
    this.bloom.resize(width, height);
    this.repaintFog();
  }

  /** Filters for the world container, in draw order (bloom adds light, then the grade tints everything). */
  filters(): Filter[] {
    const list: Filter[] = [];
    if (this.has(PostFxEffect.Bloom)) list.push(this.bloom.filter);
    if (this.has(PostFxEffect.Grade)) list.push(this.grade.filter);
    return list;
  }

  /** Draws the emissive marks into the small target; call before rendering the world. */
  renderEmissive(renderer: Renderer): void {
    if (this.has(PostFxEffect.Bloom)) this.bloom.render(renderer);
  }

  /** Copies the units layer's shake offset and visibility onto the emissive marks. */
  syncUnits(units: Container): void {
    this.bloom.units.position.copyFrom(units.position);
    this.bloom.units.visible = units.visible;
    this.bloom.units.alpha = units.alpha;
  }

  private repaintFog(): void {
    if (this.world && this.has(PostFxEffect.Fog)) this.fog.paint(this.size.width, this.size.height, this.world.depth, this.world.grade.fog);
  }
}
