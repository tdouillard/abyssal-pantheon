// The boss arena layers: the back replaces the world layers, the body bobs, the glow pulses additively.
import { Sprite } from 'pixi.js';
import { AssetFolder, assetKey } from '../assets/manifest';
import { BOSS_MOTION } from '../config/art';
import type { BossDef } from '../core/content/wave';
import { paintBossArena, type BossArena } from './boss';
import { clamp } from '../utils/math';
import type { TextureStore } from './textures';

const PULSE_DECAY = 1.5;
const TAU = Math.PI * 2;

/** Owns the three boss sprites, their painted arenas (one per size) and their motion. */
export class BossLayer {
  readonly back = new Sprite();
  readonly body = new Sprite();
  readonly glow = new Sprite();
  private readonly arenas = new Map<string, BossArena>();
  private current: BossDef | null = null;
  private pulseLevel = 0;

  constructor(private readonly textures: TextureStore) {
    this.glow.blendMode = 'add';
  }

  /** True while a boss arena is shown. */
  get active(): boolean {
    return this.current !== null;
  }

  /** The boss on show, or null. */
  get boss(): BossDef | null {
    return this.current;
  }

  /** Sets the boss to show; call `paint` afterwards to refresh the textures for the native size. */
  setBoss(boss: BossDef | null): void {
    this.current = boss;
  }

  /** Paints the textures for the current boss at a native size and shows or hides the sprites. */
  paint(width: number, height: number): void {
    const boss = this.current;
    const on = boss !== null;
    this.back.visible = on;
    this.body.visible = on;
    this.glow.visible = on;
    if (!boss) return;
    const arena = this.arena(boss, width, height);
    const size = `${width}x${height}`;
    this.back.texture = this.textures.get(assetKey(AssetFolder.Bosses, `${boss.id}-back@${size}`), () => arena.back);
    this.body.texture = this.textures.get(assetKey(AssetFolder.Bosses, `${boss.id}-body@${size}`), () => arena.body);
    this.glow.texture = this.textures.get(assetKey(AssetFolder.Bosses, `${boss.id}-glow@${size}`), () => arena.glow);
  }

  /** Brightens the boss backlight briefly (phase changes, telegraphs). */
  pulse(): void {
    this.pulseLevel = 1;
  }

  /** Bobs the body in whole pixels and pulses the glow (the pulse is off when `glows` is false). */
  update(dt: number, time: number, glows: boolean): void {
    this.pulseLevel = Math.max(0, this.pulseLevel - dt * PULSE_DECAY);
    if (!this.current) return;
    this.body.position.set(0, Math.round(Math.sin(time * TAU * BOSS_MOTION.bobHz) * BOSS_MOTION.bobPx));
    const wave = glows ? Math.sin(time * TAU * BOSS_MOTION.glowHz) * BOSS_MOTION.glowPulse : 0;
    this.glow.alpha = clamp(BOSS_MOTION.glowBase + wave + this.pulseLevel * BOSS_MOTION.glowFlash, 0, 1);
  }

  /** Drops the painted arenas (the native size changed). */
  clearArenas(): void {
    this.arenas.clear();
  }

  /** Paints a boss arena once per size and keeps it, so the three layers share one painting pass. */
  private arena(boss: BossDef, width: number, height: number): BossArena {
    const key = `${boss.id}@${width}x${height}`;
    let arena = this.arenas.get(key);
    if (!arena) {
      arena = paintBossArena(boss, width, height);
      this.arenas.set(key, arena);
    }
    return arena;
  }
}
