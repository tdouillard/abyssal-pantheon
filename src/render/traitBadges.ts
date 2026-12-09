// Trait badges above a unit: a dark tile framed in the trait colour with its glyph inside; the unit view hides them with the bars.
import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { HUD_COLOR, MARK } from '../config/art';
import type { TraitDef } from '../core/content/trait';
import { toNumber } from './color';
import { BADGE_ICON_SIZE, glyphCanvas } from './pixel/itemIcon';
import { pixelTexture } from './pixel/spriteCache';
import { badgeLeft, badgeRowTop } from './unitMarks';

const GLYPH_INSET = MARK.badgeOutline;
const glyphTextures = new Map<string, Texture>();

/** Pixel texture of a trait glyph at badge size (cached per glyph). */
function glyphTexture(glyph: string): Texture {
  let texture = glyphTextures.get(glyph);
  if (!texture) {
    texture = pixelTexture(glyphCanvas(glyph, BADGE_ICON_SIZE));
    glyphTextures.set(glyph, texture);
  }
  return texture;
}

/** One row of trait badges; `set` redraws only when the traits or the row position change. */
export class TraitBadges {
  readonly container = new Container();
  private readonly frames = new Graphics();
  private readonly icons = new Container();
  private key = '';

  constructor() {
    this.container.addChild(this.frames, this.icons);
  }

  /** Draws one badge per trait in a row above the star pips centred on `starY`. */
  set(traits: readonly TraitDef[], starY: number): void {
    const key = `${starY}|${traits.map((trait) => trait.id).join(',')}`;
    if (key === this.key) return;
    this.key = key;
    this.frames.clear();
    this.icons.removeChildren().forEach((child) => child.destroy());
    const top = badgeRowTop(starY);
    traits.forEach((trait, i) => {
      const left = badgeLeft(traits.length, i);
      // Trait-colour frame around a dark tile: the emoji keeps its own colours readable on any trait hue.
      this.frames.rect(left, top, MARK.badgeSize, MARK.badgeSize).fill(toNumber(trait.color));
      this.frames.rect(left + GLYPH_INSET, top + GLYPH_INSET, BADGE_ICON_SIZE, BADGE_ICON_SIZE).fill(HUD_COLOR.ink);
      const icon = new Sprite(glyphTexture(trait.icon));
      icon.position.set(left + GLYPH_INSET, top + GLYPH_INSET);
      this.icons.addChild(icon);
    });
  }
}
