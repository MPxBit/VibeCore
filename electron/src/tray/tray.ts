import { Tray, Menu, nativeImage, app } from 'electron';
import * as path from 'path';

interface TrayMenuOptions {
  watchedCount: number;
  totalCount: number;
  autoRefresh: boolean;
  onShow: () => void;
  onRefresh: () => void;
  onToggleAutoRefresh: () => void;
  onQuit: () => void;
}

export function createTray(onShow: () => void): Tray {
  const iconPath = getTrayIconPath();
  const icon = nativeImage.createFromPath(iconPath);

  // Resize for tray (16x16 on most platforms)
  const resized = icon.resize({ width: 16, height: 16 });

  const tray = new Tray(resized);
  tray.setToolTip('VibeCore - Port Guardian');

  // Click to show window
  tray.on('click', () => {
    onShow();
  });

  return tray;
}

export function updateTrayMenu(tray: Tray, options: TrayMenuOptions): void {
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'VibeCore',
      enabled: false
    },
    { type: 'separator' },
    {
      label: `○ ${options.watchedCount} Watched Ports`,
      enabled: false
    },
    {
      label: `○ ${options.totalCount} Total Ports`,
      enabled: false
    },
    { type: 'separator' },
    {
      label: 'Show Window',
      click: options.onShow
    },
    {
      label: 'Refresh Now',
      click: options.onRefresh
    },
    { type: 'separator' },
    {
      label: `${options.autoRefresh ? '●' : '○'} Auto-refresh ${options.autoRefresh ? 'On' : 'Off'}`,
      click: options.onToggleAutoRefresh
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: options.onQuit
    }
  ]);

  tray.setContextMenu(contextMenu);
}

export function updateTrayIcon(tray: Tray, status: 'normal' | 'warning' | 'error'): void {
  // Could use different icons for different statuses
  // For now, just update tooltip
  const statusText = {
    normal: 'All ports healthy',
    warning: 'Port conflicts detected',
    error: 'Error monitoring ports'
  };

  tray.setToolTip(`VibeCore - ${statusText[status]}`);
}

function getTrayIconPath(): string {
  const iconName = process.platform === 'win32' ? 'icon.ico' : 'icon.png';

  if (process.env.NODE_ENV === 'development') {
    return path.join(__dirname, '../../assets/icons', iconName);
  }

  return path.join(process.resourcesPath!, 'assets/icons', iconName);
}
