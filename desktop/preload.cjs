// Preload: exposes the SteamBridge shape from src/platform/platform.ts without leaking Node APIs.
const { contextBridge, ipcRenderer } = require('electron');

const CHANNEL = {
  achievement: 'steam:achievement',
  cloudWrite: 'steam:cloudWrite',
  quit: 'app:quit',
};

contextBridge.exposeInMainWorld('abyssalSteam', {
  activateAchievement: (id) => ipcRenderer.invoke(CHANNEL.achievement, id),
  cloudWrite: (name, data) => ipcRenderer.invoke(CHANNEL.cloudWrite, name, data),
  quit: () => ipcRenderer.invoke(CHANNEL.quit),
});
