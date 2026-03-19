import { contextBridge, ipcRenderer } from 'electron';

// Type definitions for the exposed API
export interface VibecoreAPI {
  // Agent commands
  invoke: <T = unknown>(method: string, params?: unknown) => Promise<T>;

  // Window controls
  window: {
    minimize: () => void;
    maximize: () => void;
    close: () => void;
    isMaximized: () => Promise<boolean>;
  };

  // Settings
  settings: {
    get: <T = unknown>(key: string) => Promise<T>;
    set: (key: string, value: unknown) => Promise<void>;
  };

  // Theme
  theme: {
    get: () => Promise<'light' | 'dark'>;
    set: (theme: 'light' | 'dark') => Promise<void>;
  };

  // Dialogs
  dialog: {
    selectFolder: () => Promise<string | null>;
  };

  // Event listeners
  on: (channel: string, callback: (...args: unknown[]) => void) => () => void;
  once: (channel: string, callback: (...args: unknown[]) => void) => void;
}

// Allowed channels for security
const ALLOWED_CHANNELS = [
  'agent:ready',
  'agent:error',
  'registry:changed',
  'watchlist:changed',
  'theme:changed',
  'autoRefresh:changed',
  'refresh:trigger'
];

// Expose secure API to renderer
contextBridge.exposeInMainWorld('vibecore', {
  // Forward commands to Rust agent via main process
  invoke: async <T = unknown>(method: string, params: unknown = {}): Promise<T> => {
    return ipcRenderer.invoke('vibecore:invoke', method, params);
  },

  // Window controls
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized')
  },

  // Settings
  settings: {
    get: <T = unknown>(key: string): Promise<T> => ipcRenderer.invoke('settings:get', key),
    set: (key: string, value: unknown): Promise<void> => ipcRenderer.invoke('settings:set', key, value)
  },

  // Theme
  theme: {
    get: (): Promise<'light' | 'dark'> => ipcRenderer.invoke('theme:get'),
    set: (theme: 'light' | 'dark'): Promise<void> => ipcRenderer.invoke('theme:set', theme)
  },

  // Dialogs
  dialog: {
    selectFolder: (): Promise<string | null> => ipcRenderer.invoke('dialog:selectFolder')
  },

  // Event listeners with cleanup
  on: (channel: string, callback: (...args: unknown[]) => void): (() => void) => {
    if (!ALLOWED_CHANNELS.includes(channel)) {
      console.warn(`Channel "${channel}" is not in the allowed list`);
      return () => {};
    }

    const subscription = (_event: Electron.IpcRendererEvent, ...args: unknown[]) => {
      callback(...args);
    };

    ipcRenderer.on(channel, subscription);

    // Return cleanup function
    return () => {
      ipcRenderer.removeListener(channel, subscription);
    };
  },

  once: (channel: string, callback: (...args: unknown[]) => void): void => {
    if (!ALLOWED_CHANNELS.includes(channel)) {
      console.warn(`Channel "${channel}" is not in the allowed list`);
      return;
    }

    ipcRenderer.once(channel, (_event, ...args) => {
      callback(...args);
    });
  }
} satisfies VibecoreAPI);

// Augment window type
declare global {
  interface Window {
    vibecore: VibecoreAPI;
  }
}
