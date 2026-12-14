// The board plane: pixel hex tiles, world feature hexes, placement highlights and hazard telegraphs.
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { FeatureKind, type WorldDef } from '../core/content/world';
import type { Hex } from '../utils/hex';
import { DANGER } from '../config/art';
import { centroid, hexCorners, hexToScreen, TILT, type BoardLayout } from './layout';
import { paintBoardTiles } from './pixel/boardTiles';
import { pixelTexture } from './pixel/spriteCache';

const TELEGRAPH = 0xff4d5e;
/** Range cells: a dark inner edge plus a bright outline so they read on light (shallows) and dark (trench) tiles alike. */
const HIGHLIGHT = { inset: 0.86, fill: 0.45, edge: 2, shadow: 0x05070d, shadowAlpha: 0.7, rim: 0xffffff, rimAlpha: 0.85 } as const;
const FEATURE_COLOR: Record<FeatureKind, number> = {
  [FeatureKind.Kelp]: 0x4f9a3a,
  [FeatureKind.Pillar]: 0xcfd6dc,
  [FeatureKind.Glow]: 0x00f5d4,
  [FeatureKind.Gear]: 0xd9a441,
  [FeatureKind.Wreck]: 0x8a6a3a,
  [FeatureKind.Treasure]: 0xf2cc6b,
  [FeatureKind.Brine]: 0x2de0c0,
};

export interface Telegraph {
  hexes: Hex[];
  color: number;
  /** Seconds until the strike lands. */
  left: number;
  total: number;
}

export class BoardView {
  readonly container = new Container();
  private readonly tiles = new Sprite();
  private readonly features = new Graphics();
  private readonly marks = new Graphics();
  private telegraphs: Telegraph[] = [];
  private highlights: Array<{ hex: Hex; color: number }> = [];
  private time = 0;
  private calm = false;
  private paintedKey = '';

  constructor() {
    this.container.addChild(this.tiles, this.features, this.marks);
  }

  /** Repaints the stone tiles when the world, the layout or the native size changes. */
  paint(layout: BoardLayout, world: WorldDef, width: number, height: number): void {
    const key = `${world.id}:${width}x${height}:${layout.radius}:${layout.originX}:${layout.originY}`;
    if (key === this.paintedKey) return;
    this.paintedKey = key;
    const old = this.tiles.texture === Texture.EMPTY ? null : this.tiles.texture;
    this.tiles.texture = pixelTexture(paintBoardTiles(layout, world, width, height));
    old?.destroy(true);
  }

  /** Tile opacity: lowered in boss rounds so the arena shows through the board. */
  setTileAlpha(alpha: number): void {
    this.tiles.alpha = alpha;
  }

  /** Deck mode hides the stone tiles and world features; marks (highlights, telegraphs) stay. */
  setGroundVisible(visible: boolean): void {
    this.tiles.visible = visible;
    this.features.visible = visible;
  }

  /** Draws world feature hexes (kelp, pillars, gears...). */
  drawFeatures(layout: BoardLayout, features: ReadonlyMap<string, FeatureKind>): void {
    const g = this.features;
    g.clear();
    const r = layout.radius;
    for (const [key, kind] of features) {
      const [col, row] = key.split(',').map(Number);
      const hex = { col: col ?? 0, row: row ?? 0 };
      const c = hexToScreen(layout, hex);
      const color = FEATURE_COLOR[kind];
      g.poly(hexCorners(layout, hex, 0.9).flatMap((p) => [p.x, p.y])).fill({ color, alpha: 0.16 });
      if (kind === FeatureKind.Kelp) {
        for (const dx of [-0.3, 0, 0.3]) {
          g.moveTo(c.x + dx * r, c.y).quadraticCurveTo(c.x + (dx + 0.2) * r, c.y - r * 0.6, c.x + dx * r, c.y - r * 1.1).stroke({ color, width: r * 0.08, alpha: 0.9 });
        }
      } else if (kind === FeatureKind.Pillar) {
        g.rect(c.x - r * 0.18, c.y - r * 1.3, r * 0.36, r * 1.3).fill(color);
        g.rect(c.x - r * 0.28, c.y - r * 1.4, r * 0.56, r * 0.14).fill(color);
      } else if (kind === FeatureKind.Gear) {
        g.circle(c.x, c.y, r * 0.42 * TILT * 1.4).stroke({ color, width: r * 0.1 });
      } else if (kind === FeatureKind.Treasure) {
        for (const dx of [-0.2, 0, 0.2]) g.ellipse(c.x + dx * r, c.y - Math.abs(dx) * r * 0.2, r * 0.16, r * 0.08).fill(color);
      } else if (kind === FeatureKind.Wreck) {
        g.poly([c.x - r * 0.5, c.y, c.x + r * 0.4, c.y - r * 0.2, c.x + r * 0.5, c.y - r * 0.05, c.x - r * 0.4, c.y + r * 0.12]).fill(color);
      } else {
        g.ellipse(c.x, c.y, r * 0.6, r * 0.6 * TILT).fill({ color, alpha: 0.35 });
      }
    }
  }

  setHighlights(highlights: Array<{ hex: Hex; color: number }>): void {
    this.highlights = highlights;
  }

  addTelegraph(hexes: Hex[], seconds: number, color = TELEGRAPH): void {
    this.telegraphs.push({ hexes, color, left: seconds, total: seconds });
  }

  /** Calm mode (reduced motion or Low quality) keeps telegraphs steady instead of pulsing. */
  setCalm(calm: boolean): void {
    this.calm = calm;
  }

  clearTelegraphs(): void {
    this.telegraphs = [];
  }

  update(dt: number, layout: BoardLayout): void {
    this.time += dt;
    this.telegraphs = this.telegraphs.filter((entry) => (entry.left -= dt) > 0);
    const g = this.marks;
    g.clear();
    for (const { hex, color } of this.highlights) {
      const outline = hexCorners(layout, hex, HIGHLIGHT.inset).flatMap((p) => [p.x, p.y]);
      g.poly(outline).fill({ color, alpha: HIGHLIGHT.fill }).stroke({ color: HIGHLIGHT.shadow, width: HIGHLIGHT.edge + 1, alpha: HIGHLIGHT.shadowAlpha });
      g.poly(outline).stroke({ color, width: HIGHLIGHT.edge, alpha: 1 });
      g.poly(hexCorners(layout, hex, HIGHLIGHT.inset - HIGHLIGHT.edge / layout.radius).flatMap((p) => [p.x, p.y])).stroke({ color: HIGHLIGHT.rim, width: 1, alpha: HIGHLIGHT.rimAlpha });
    }
    this.telegraphs.forEach((entry) => this.drawTelegraph(g, entry, layout));
  }

  /** Danger zone: a full hex tint (pulsing faster near the strike unless calm) and a countdown ring. */
  private drawTelegraph(g: Graphics, entry: Telegraph, layout: BoardLayout): void {
    const progress = 1 - entry.left / entry.total;
    const pulse = this.calm ? 0 : DANGER.pulse * Math.abs(Math.sin(this.time * (DANGER.pulseHz + progress * DANGER.pulseHzGain)));
    for (const hex of entry.hexes) {
      const outline = hexCorners(layout, hex, DANGER.inset).flatMap((p) => [p.x, p.y]);
      g.poly(outline).fill({ color: entry.color, alpha: DANGER.fill + pulse });
      g.poly(outline).stroke({ color: entry.color, width: 1, alpha: DANGER.edge });
    }
    const centre = centroid(entry.hexes.map((hex) => hexToScreen(layout, hex)));
    const radius = layout.radius * DANGER.ringRadius;
    g.circle(centre.x, centre.y, radius).stroke({ color: 0x000000, width: DANGER.ringWidth + 1, alpha: DANGER.ringTrack });
    const start = -Math.PI / 2;
    // moveTo first: Pixi's arc would otherwise join the previous path point to the arc start.
    g.moveTo(centre.x, centre.y - radius).arc(centre.x, centre.y, radius, start, start + Math.PI * 2 * progress).stroke({ color: 0xffffff, width: DANGER.ringWidth });
  }
}
