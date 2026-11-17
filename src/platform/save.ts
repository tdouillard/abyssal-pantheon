// Save adapters: local storage on the web, the same interface backs Steam cloud saves in the desktop build.
import type { z } from 'zod';
import { DEFAULT_SETTINGS, type Settings } from '../config/settings';
import { emptyMeta, type MetaProgress } from '../core/meta';
import type { RunState } from '../core/run/state';
import { metaSchema, runSchema, settingsSchema } from './schemas';

export const StorageKey = {
  Settings: 'abyssal.settings.v1',
  Meta: 'abyssal.meta.v1',
  Run: 'abyssal.run.v1',
} as const;
export type StorageKey = (typeof StorageKey)[keyof typeof StorageKey];

/** Raw key-value persistence. */
export interface SaveAdapter {
  read(key: StorageKey): string | null;
  write(key: StorageKey, value: string): void;
  remove(key: StorageKey): void;
}

export class LocalStorageSave implements SaveAdapter {
  read(key: StorageKey): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  write(key: StorageKey, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Storage full or disabled (private mode): the game keeps running without saving.
    }
  }

  remove(key: StorageKey): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // See write().
    }
  }
}

/** Typed, validated access to the three save slots. Corrupt data falls back to defaults. */
export class SaveStore {
  constructor(private readonly adapter: SaveAdapter) {}

  private load<T>(key: StorageKey, schema: z.ZodType<T>): T | null {
    const raw = this.adapter.read(key);
    if (!raw) return null;
    try {
      const parsed = schema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  }

  loadSettings(): Settings {
    return { ...DEFAULT_SETTINGS, ...(this.load(StorageKey.Settings, settingsSchema) ?? {}) };
  }

  saveSettings(settings: Settings): void {
    this.adapter.write(StorageKey.Settings, JSON.stringify(settings));
  }

  loadMeta(): MetaProgress {
    return this.load(StorageKey.Meta, metaSchema) ?? emptyMeta();
  }

  saveMeta(meta: MetaProgress): void {
    this.adapter.write(StorageKey.Meta, JSON.stringify(meta));
  }

  loadRun(): RunState | null {
    return this.load(StorageKey.Run, runSchema) as RunState | null;
  }

  saveRun(state: RunState): void {
    this.adapter.write(StorageKey.Run, JSON.stringify(state));
  }

  clearRun(): void {
    this.adapter.remove(StorageKey.Run);
  }

  eraseAll(): void {
    Object.values(StorageKey).forEach((key) => this.adapter.remove(key));
  }
}
