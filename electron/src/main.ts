import { app, BrowserWindow, ipcMain, Menu, Tray, nativeImage, dialog } from 'electron';
import * as path from 'path';
import { AgentBridge } from './agent/bridge';
import { createTray, updateTrayMenu } from './tray/tray';
import { WindowManager } from './window/manager';
import Store from 'electron-store';

// Initialize store for settings
const store = new Store({
  defaults: {
    theme: 'dark',
    autoRefresh: true,
    minimizeToTray: true,
    windowBounds: { width: 1000, height: 750 }
  }
});

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let agentBridge: AgentBridge | null = null;
let windowManager: WindowManager | null = null;

async function createWindow(): Promise<BrowserWindow> {
  const bounds = store.get('windowBounds') as { width: number; height: number };

  mainWindow = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    minWidth: 800,
    minHeight: 600,
    frame: false,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#0d1117',
      symbolColor: '#f0f6fc',
      height: 32
    },
    backgroundColor: '#0d1117',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  // Load the React app
  if (process.env.NODE_ENV === 'development') {
    await mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    await mainWindow.loadFile(path.join(__dirname, '../../ui/dist/index.html'));
  }

  // Save window bounds on resize
  mainWindow.on('resize', () => {
    if (mainWindow) {
      const [width, height] = mainWindow.getSize();
      store.set('windowBounds', { width, height });
    }
  });

  // Handle close - minimize to tray instead
  mainWindow.on('close', (event) => {
    if (store.get('minimizeToTray') && tray) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  return mainWindow;
}

async function initializeAgent(): Promise<void> {
  agentBridge = new AgentBridge();

  // Handle agent events
  agentBridge.on('ready', () => {
    console.log('Rust agent ready');
    mainWindow?.webContents.send('agent:ready');
  });

  agentBridge.on('error', (error: Error) => {
    console.error('Agent error:', error);
    mainWindow?.webContents.send('agent:error', { message: error.message });
  });

  agentBridge.on('event', (event: { event: string; data: unknown }) => {
    mainWindow?.webContents.send(event.event, event.data);
  });

  await agentBridge.start();
}

function setupIpcHandlers(): void {
  // Generic command handler - forwards to Rust agent
  ipcMain.handle('vibecore:invoke', async (_event, method: string, params: unknown) => {
    if (!agentBridge) {
      throw new Error('Agent not initialized');
    }
    return agentBridge.invoke(method, params);
  });

  // Window control handlers
  ipcMain.handle('window:minimize', () => {
    mainWindow?.minimize();
  });

  ipcMain.handle('window:maximize', () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow?.maximize();
    }
  });

  ipcMain.handle('window:close', () => {
    mainWindow?.close();
  });

  ipcMain.handle('window:isMaximized', () => {
    return mainWindow?.isMaximized() ?? false;
  });

  // Settings handlers
  ipcMain.handle('settings:get', (_event, key: string) => {
    return store.get(key);
  });

  ipcMain.handle('settings:set', (_event, key: string, value: unknown) => {
    store.set(key, value);
  });

  // Theme handler
  ipcMain.handle('theme:get', () => {
    return store.get('theme');
  });

  ipcMain.handle('theme:set', (_event, theme: 'light' | 'dark') => {
    store.set('theme', theme);
    mainWindow?.webContents.send('theme:changed', theme);
  });

  // Dialog handlers
  ipcMain.handle('dialog:selectFolder', async () => {
    if (!mainWindow) return null;

    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory'],
      title: 'Select Project Directory'
    });

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    return result.filePaths[0];
  });
}

async function initialize(): Promise<void> {
  // Initialize window manager
  windowManager = new WindowManager(store);

  // Setup IPC handlers FIRST (before window loads and makes calls)
  setupIpcHandlers();

  // Start Rust agent (before window so it's ready for calls)
  await initializeAgent();

  // Create main window (after handlers are ready)
  await createWindow();

  // Create system tray
  tray = createTray(() => {
    mainWindow?.show();
    mainWindow?.focus();
  });

  // Update tray with initial stats
  if (agentBridge && tray) {
    try {
      const ports = await agentBridge.invoke('get_ports', {});
      updateTrayMenu(tray, {
        watchedCount: 0,
        totalCount: Array.isArray(ports) ? ports.length : 0,
        autoRefresh: store.get('autoRefresh') as boolean,
        onShow: () => {
          mainWindow?.show();
          mainWindow?.focus();
        },
        onRefresh: async () => {
          mainWindow?.webContents.send('refresh:trigger');
        },
        onToggleAutoRefresh: () => {
          const current = store.get('autoRefresh') as boolean;
          store.set('autoRefresh', !current);
          mainWindow?.webContents.send('autoRefresh:changed', !current);
        },
        onQuit: () => {
          app.quit();
        }
      });
    } catch (error) {
      console.error('Failed to get initial port count:', error);
    }
  }
}

// App lifecycle
app.whenReady().then(initialize);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  } else {
    mainWindow?.show();
  }
});

app.on('before-quit', () => {
  // Clean up agent
  agentBridge?.stop();
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});
