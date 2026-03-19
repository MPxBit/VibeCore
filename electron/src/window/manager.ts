import { BrowserWindow, screen } from 'electron';
import Store from 'electron-store';

interface WindowState {
  x?: number;
  y?: number;
  width: number;
  height: number;
  isMaximized?: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class WindowManager {
  private store: Store<any>;
  private stateKey = 'windowState';

  constructor(store: Store<any>) {
    this.store = store;
  }

  getState(): WindowState {
    const defaultState: WindowState = {
      width: 1000,
      height: 750
    };

    const savedState = this.store.get(this.stateKey) as WindowState | undefined;

    if (!savedState) {
      return defaultState;
    }

    // Validate that the window is on a visible display
    if (this.isVisibleOnDisplay(savedState)) {
      return savedState;
    }

    // Reset position if not visible
    return {
      width: savedState.width,
      height: savedState.height
    };
  }

  saveState(window: BrowserWindow): void {
    if (!window) return;

    const bounds = window.getBounds();
    const isMaximized = window.isMaximized();

    // Don't save position if maximized (save previous position)
    if (isMaximized) {
      const current = this.store.get(this.stateKey) as WindowState | undefined;
      this.store.set(this.stateKey, {
        ...current,
        isMaximized: true
      });
    } else {
      this.store.set(this.stateKey, {
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
        isMaximized: false
      });
    }
  }

  private isVisibleOnDisplay(state: WindowState): boolean {
    if (state.x === undefined || state.y === undefined) {
      return false;
    }

    const displays = screen.getAllDisplays();

    return displays.some((display) => {
      const { x, y, width, height } = display.bounds;

      // Check if window center is within display bounds
      const windowCenterX = state.x! + state.width / 2;
      const windowCenterY = state.y! + state.height / 2;

      return (
        windowCenterX >= x &&
        windowCenterX <= x + width &&
        windowCenterY >= y &&
        windowCenterY <= y + height
      );
    });
  }

  centerWindow(window: BrowserWindow): void {
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.workAreaSize;
    const bounds = window.getBounds();

    const x = Math.round((width - bounds.width) / 2);
    const y = Math.round((height - bounds.height) / 2);

    window.setPosition(x, y);
  }
}
