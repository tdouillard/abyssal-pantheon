// The board plane: hex grid, world feature hexes, placement highlights and hazard telegraphs.
import { Container, Graphics } from 'pixi.js';
import { BOARD } from '../config/balance';
import { FeatureKind } from '../core/content/world';
import type { Hex } from '../utils/hex';
import { toNumber } from './color';
import { hexCorners, hexToScreen, TILT, type BoardLayout } from './layout';
import { TEAM_COLOR } from './unitArt';

const GRID_LINE = 0xbfe7ff;
const TELEGRAPH = 0xff4d5e;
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
  private readonly grid = new Graphics();
  private readonly features = new Graphics();
  private readonly marks = new Graphics();
  private telegraphs: Telegraph[] = [];
  private highlights: Array<{ hex: Hex; color: number }> = [];
  private time = 0;

  constructor() {
    this.container.addChild(this.grid, this.features, this.marks);
  }

  /** Redraws the static grid. `showEnemyHalf` dims the enemy rows during planning. */
  drawGrid(layout: BoardLayout): void {
    const g = this.grid;
    g.clear();
    for (let row = 0; row < BOARD.totalRows; row++) {
      for (let col = 0; col < BOARD.cols; col++) {
        const corners = hexCorners(layout, { col, row }, 0.96);
        const playerHalf = row >= BOARD.playerRows;
        g.poly(corners.flatMap((p) => [p.x, p.y])).fill({ color: toNumber(playerHalf ? TEAM_COLOR.player : TEAM_COLOR.enemy), alpha: 0.07 });
        g.poly(corners.flatMap((p) => [p.x, p.y])).stroke({ color: GRID_LINE, alpha: 0.35, width: 1.5 });
      }
    }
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

  clearTelegraphs(): void {
    this.telegraphs = [];
  }

  update(dt: number, layout: BoardLayout): void {
    this.time += dt;
    this.telegraphs = this.telegraphs.filter((entry) => (entry.left -= dt) > 0);
    const g = this.marks;
    g.clear();
    for (const { hex, color } of this.highlights) {
      g.poly(hexCorners(layout, hex, 0.9).flatMap((p) => [p.x, p.y])).fill({ color, alpha: 0.3 }).stroke({ color, width: 2, alpha: 0.9 });
    }
    for (const entry of this.telegraphs) {
      // Pulses faster as the strike approaches, and the fill grows toward the edge.
      const progress = 1 - entry.left / entry.total;
      const pulse = 0.35 + 0.35 * Math.abs(Math.sin(this.time * (4 + progress * 10)));
      for (const hex of entry.hexes) {
        g.poly(hexCorners(layout, hex, 0.95).flatMap((p) => [p.x, p.y])).stroke({ color: entry.color, width: 3, alpha: 0.95 });
        g.poly(hexCorners(layout, hex, 0.95 * progress).flatMap((p) => [p.x, p.y])).fill({ color: entry.color, alpha: pulse });
      }
    }
  }
}
