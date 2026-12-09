// WebAudio manager: routes synthesized sound to buses, runs zone ambience, boss swells and story ducking.
import { DuckReason } from '../config/audio';
import type { Settings } from '../config/settings';
import { BOSS_AUDIO, type BossAudio } from '../data/audio';
import { AmbienceMixer } from './ambience';
import { Buses, STORY_DUCK } from './buses';
import { AMBIENT, SFX_GAP_MS, SOUND_BANK, UI_SFX, Sfx } from './sounds';
import { makeNoiseBuffer, NOISE_SECONDS_SFX, playLayer, swellToLayers } from './synth';

const MIN_GAP_MS = 35;

export class AudioManager {
  private ctx: AudioContext | null = null;
  private buses: Buses | null = null;
  private ambience: AmbienceMixer | null = null;
  private noise: AudioBuffer | null = null;
  private zone: { id: string; depth: number } = { id: '', depth: 0 };
  private bossDuckUntil = 0;
  private storyOpen = false;
  private lastPlayed = new Map<Sfx, number>();
  private settings: Settings | null = null;

  /** Browsers only allow audio after a user gesture, so the context starts lazily. */
  unlock(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.buses = new Buses(ctx);
    this.noise = makeNoiseBuffer(ctx, Math.max(AMBIENT.noiseSeconds, NOISE_SECONDS_SFX));
    this.ambience = new AmbienceMixer(ctx, this.buses.ambienceFilter, this.noise);
    if (this.settings) this.applySettings(this.settings);
    this.setZone(this.zone.id, this.zone.depth);
    if (this.storyOpen) this.duckForStory(true);
  }

  applySettings(settings: Settings): void {
    this.settings = settings;
    this.buses?.applySettings(settings);
  }

  /** Switches the ambience to a world's layers and darkens it with depth (idempotent per world). */
  setZone(worldId: string, depth: number): void {
    this.zone = { id: worldId, depth };
    this.ambience?.setZone(worldId, depth);
  }

  play(sfx: Sfx): void {
    const ctx = this.ctx;
    if (!ctx || !this.buses) return;
    const now = performance.now();
    if (now - (this.lastPlayed.get(sfx) ?? 0) < (SFX_GAP_MS[sfx] ?? MIN_GAP_MS)) return;
    this.lastPlayed.set(sfx, now);
    const bus = UI_SFX.has(sfx) ? this.buses.ui : this.buses.sfx;
    SOUND_BANK[sfx].forEach((layer) => playLayer(ctx, layer, bus, this.noise));
  }

  /** Dips music and ambience while story text is on screen. */
  duckForStory(open: boolean): void {
    this.storyOpen = open;
    this.buses?.setDuck(DuckReason.Story, open ? STORY_DUCK : null);
  }

  /** Swell and duck for a boss entrance; bosses with no audio entry use the generic swell. */
  bossEntrance(bossId: string): void {
    const audio = BOSS_AUDIO.find((entry) => entry.bossId === bossId);
    if (!audio) return this.play(Sfx.BossSwell);
    this.swell(audio, audio.entrance);
  }

  /** A shorter swell on each boss phase change. */
  bossPhase(bossId: string): void {
    const audio = BOSS_AUDIO.find((entry) => entry.bossId === bossId);
    if (!audio) return this.play(Sfx.Phase);
    this.swell(audio, audio.phase);
  }

  private swell(audio: BossAudio, steps: BossAudio['entrance']): void {
    const ctx = this.ctx;
    if (!ctx || !this.buses) return;
    // Swells connect past the music duck, so they stay audible while everything else dips.
    for (const layer of swellToLayers(steps)) playLayer(ctx, layer, this.buses.music, this.noise);
    const { musicDb, ambienceDb, holdSeconds } = audio.duck;
    this.buses.setDuck(DuckReason.Boss, { music: musicDb, ambience: ambienceDb });
    this.bossDuckUntil = ctx.currentTime + holdSeconds;
  }

  /** Called every frame: releases the boss duck and fires whale calls. */
  update(): void {
    const ctx = this.ctx;
    if (!ctx || !this.buses) return;
    if (this.buses.isDucked(DuckReason.Boss) && ctx.currentTime >= this.bossDuckUntil) {
      this.buses.setDuck(DuckReason.Boss, null);
    }
    this.ambience?.update();
  }
}
