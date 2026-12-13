// Platform adapters: the web build, and the Steam desktop build talking to steamworks.js through Electron's preload.
import { LocalStorageSave, type SaveAdapter } from './save';

export const Achievement = {
  FirstVictory: 'ACH_FIRST_VICTORY',
  KrakenSlain: 'ACH_KRAKEN',
  JormungandrSlain: 'ACH_JORMUNGANDR',
  QuetzalcoatlSlain: 'ACH_QUETZALCOATL',
  SleeperWoken: 'ACH_SLEEPER',
  ScyllaSlain: 'ACH_SCYLLA',
  LeviathanSlain: 'ACH_LEVIATHAN',
  TiamatSlain: 'ACH_TIAMAT',
  ThreeStar: 'ACH_THREE_STAR',
} as const;
export type Achievement = (typeof Achievement)[keyof typeof Achievement];

export interface PlatformAdapter {
  readonly name: string;
  readonly saves: SaveAdapter;
  unlockAchievement(id: Achievement): void;
  /** Pushes saves to the cloud when the platform has one. */
  syncCloud(): void;
  canQuit: boolean;
  quit(): void;
}

/** Shape of the bridge exposed by desktop/preload.cjs. Absent in the browser. */
interface SteamBridge {
  activateAchievement(id: string): void;
  cloudWrite(name: string, data: string): void;
  quit(): void;
}

declare global {
  interface Window {
    abyssalSteam?: SteamBridge;
  }
}

class WebPlatform implements PlatformAdapter {
  readonly name = 'web';
  readonly saves = new LocalStorageSave();
  readonly canQuit = false;
  unlockAchievement(): void {}
  syncCloud(): void {}
  quit(): void {}
}

/** Mirrors every local save into Steam Remote Storage and forwards achievements. */
class SteamPlatform implements PlatformAdapter {
  readonly name = 'steam';
  readonly canQuit = true;
  readonly saves: SaveAdapter;

  constructor(private readonly bridge: SteamBridge) {
    const local = new LocalStorageSave();
    this.saves = {
      read: (key) => local.read(key),
      write: (key, value) => {
        local.write(key, value);
        bridge.cloudWrite(key, value);
      },
      remove: (key) => local.remove(key),
    };
  }

  unlockAchievement(id: Achievement): void {
    this.bridge.activateAchievement(id);
  }

  syncCloud(): void {}

  quit(): void {
    this.bridge.quit();
  }
}

export function detectPlatform(): PlatformAdapter {
  return window.abyssalSteam ? new SteamPlatform(window.abyssalSteam) : new WebPlatform();
}
