const { app, BrowserWindow, ipcMain, screen, shell, systemPreferences, Tray, Menu, nativeImage } = require('electron');
const path = require('node:path');
const os = require('node:os');

let setupWindow = null;
let orbWindow = null;
let tray = null;
let captionsEnabled = true;

function getPermissionStatus() {
  if (process.platform !== 'darwin') {
    return { microphone: 'granted', screen: 'granted', accessibility: true };
  }
  return {
    microphone: systemPreferences.getMediaAccessStatus('microphone'),
    screen: systemPreferences.getMediaAccessStatus('screen'),
    accessibility: systemPreferences.isTrustedAccessibilityClient(false),
  };
}

function createSetupWindow() {
  if (setupWindow && !setupWindow.isDestroyed()) {
    setupWindow.show();
    setupWindow.focus();
    return;
  }
  setupWindow = new BrowserWindow({
    width: 440,
    height: 620,
    resizable: false,
    minimizable: true,
    maximizable: false,
    backgroundColor: '#0B0C0E',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 14 },
    title: 'max',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  setupWindow.loadFile(path.join(__dirname, 'setup.html'));
  setupWindow.on('closed', () => {
    setupWindow = null;
  });
}

function createOrbWindow() {
  if (orbWindow && !orbWindow.isDestroyed()) {
    orbWindow.show();
    return;
  }
  const { workArea } = screen.getPrimaryDisplay();
  const width = 460;
  const height = 140;

  orbWindow = new BrowserWindow({
    width,
    height,
    x: workArea.x + workArea.width - width - 24,
    y: workArea.y + workArea.height - height - 24,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    hasShadow: false,
    resizable: false,
    skipTaskbar: true,
    focusable: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  orbWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  orbWindow.loadFile(path.join(__dirname, 'orb.html'));
  orbWindow.webContents.on('did-finish-load', () => {
    orbWindow.webContents.send('max:captions-state', captionsEnabled);
  });
  orbWindow.on('closed', () => {
    orbWindow = null;
  });
}

function createTray() {
  const icon = nativeImage.createEmpty();
  tray = new Tray(icon);
  tray.setTitle('max');
  const rebuildMenu = () => {
    tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: 'Show Setup', click: () => createSetupWindow() },
        { label: 'Show Floating Orb', click: () => createOrbWindow() },
        {
          label: captionsEnabled ? 'Hide Captions (CC)' : 'Show Captions (CC)',
          click: () => {
            captionsEnabled = !captionsEnabled;
            orbWindow?.webContents.send('max:captions-state', captionsEnabled);
            rebuildMenu();
          },
        },
        { type: 'separator' },
        { label: 'Open Documents', click: () => shell.openPath(path.join(os.homedir(), 'Documents')) },
        { type: 'separator' },
        { label: 'Quit Max OS', role: 'quit' },
      ])
    );
  };
  rebuildMenu();
}

ipcMain.handle('max:get-permissions', () => getPermissionStatus());

ipcMain.handle('max:request-permission', async (_event, kind) => {
  if (process.platform !== 'darwin') {
    return getPermissionStatus();
  }
  if (kind === 'microphone') {
    await systemPreferences.askForMediaAccess('microphone');
  } else if (kind === 'screen') {
    await shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture');
  } else if (kind === 'accessibility') {
    systemPreferences.isTrustedAccessibilityClient(true);
    await shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility');
  }
  return getPermissionStatus();
});

ipcMain.handle('max:set-captions', (_event, on) => {
  captionsEnabled = Boolean(on);
  orbWindow?.webContents.send('max:captions-state', captionsEnabled);
  return captionsEnabled;
});

ipcMain.handle('max:start-orb', (_event, opts) => {
  if (opts && typeof opts.captions === 'boolean') {
    captionsEnabled = opts.captions;
  }
  createOrbWindow();
  if (setupWindow && !setupWindow.isDestroyed()) {
    setupWindow.hide();
  }
  return true;
});

ipcMain.handle('max:open-setup', () => {
  createSetupWindow();
  return true;
});

ipcMain.handle('max:open-documents', async () => {
  await shell.openPath(path.join(os.homedir(), 'Documents'));
  return true;
});

ipcMain.handle('max:quit', () => {
  app.quit();
});

app.whenReady().then(() => {
  createTray();
  createSetupWindow();

  app.on('activate', () => {
    if (!setupWindow && !orbWindow) {
      createSetupWindow();
    } else if (setupWindow) {
      setupWindow.show();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
