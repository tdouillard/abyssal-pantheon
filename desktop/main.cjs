// Electron main process: opens the game window and bridges Steam calls over IPC; Steam is optional.
const path = require('node:path');
const { app, BrowserWindow, ipcMain } = require('electron');

// 480 is Valve's public Spacewar test app; replace with the real App ID before release.
const STEAM_APP_ID = 480;
const WINDOW_WIDTH = 1600;
const WINDOW_HEIGHT = 900;

const IPC = {
  achievement: 'steam:achievement',
  cloudWrite: 'steam:cloudWrite',
  quit: 'app:quit',
};

let steam = null;

function initSteam() {
  try {
    steam = require('steamworks.js').init(STEAM_APP_ID);
  } catch (error) {
    steam = null;
    console.warn('Steam unavailable, running without achievements or cloud saves:', error.message);
  }
}

function registerIpc() {
  ipcMain.handle(IPC.achievement, (_event, id) => {
    if (steam && typeof id === 'string') steam.achievement.activate(id);
  });
  ipcMain.handle(IPC.cloudWrite, (_event, name, data) => {
    if (steam && typeof name === 'string' && typeof data === 'string') {
      steam.cloud.writeFile(name, data);
    }
  });
  ipcMain.handle(IPC.quit, () => app.quit());
}

function gameEntry() {
  return app.isPackaged
    ? path.join(__dirname, 'app', 'index.html')
    : path.join(__dirname, '..', 'dist', 'index.html');
}

function createWindow() {
  const win = new BrowserWindow({
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    title: 'Abyssal Pantheon',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });
  win.loadFile(gameEntry());
}

app.whenReady().then(() => {
  initSteam();
  registerIpc();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
