import React, { createContext, useContext, useReducer, useEffect, useCallback, ReactNode } from 'react';
import type {
  AppState,
  ProcessGroup,
  PortRegistration,
  GroupedPortsResponse,
  CLITool,
  Prerequisite,
  MetricsHistory,
  PeakMetrics
} from '../types';

const MAX_HISTORY_LENGTH = 20;

// Initial state
const initialState: AppState = {
  watchedProcesses: [],
  otherProcesses: [],
  registrations: {},
  watchedPortCount: 0,
  totalPortCount: 0,
  conflictCount: 0,
  reservedCount: 0,
  metricsHistory: {
    watchedPorts: [],
    totalPorts: [],
    conflicts: [],
    reserved: []
  },
  peakMetrics: {},
  searchText: '',
  isAutoRefreshEnabled: true,
  lastUpdateTime: null,
  isLoading: false,
  selectedProcess: null,
  watchlist: ['node'],
  cliTools: [],
  prerequisites: []
};

// Actions
type Action =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_PORTS_DATA'; payload: GroupedPortsResponse }
  | { type: 'SET_REGISTRATIONS'; payload: Record<string, PortRegistration> }
  | { type: 'SET_WATCHLIST'; payload: string[] }
  | { type: 'SET_SEARCH_TEXT'; payload: string }
  | { type: 'SET_AUTO_REFRESH'; payload: boolean }
  | { type: 'SET_LAST_UPDATE'; payload: Date }
  | { type: 'TOGGLE_PROCESS_EXPANDED'; payload: number }
  | { type: 'SET_SELECTED_PROCESS'; payload: ProcessGroup | null }
  | { type: 'SET_CLI_TOOLS'; payload: CLITool[] }
  | { type: 'SET_PREREQUISITES'; payload: Prerequisite[] };

// Reducer
function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };

    case 'SET_PORTS_DATA': {
      const { watched, other } = action.payload;

      // Preserve expansion state
      const preserveExpanded = (processes: ProcessGroup[], existing: ProcessGroup[]) => {
        const expandedPids = new Set(existing.filter(p => p.isExpanded).map(p => p.pid));
        return processes.map(p => ({
          ...p,
          isExpanded: expandedPids.has(p.pid)
        }));
      };

      const watchedProcesses = preserveExpanded(watched, state.watchedProcesses);
      const otherProcesses = preserveExpanded(other, state.otherProcesses);

      // Calculate stats
      const watchedPortCount = watchedProcesses.reduce((sum, p) => sum + p.ports.length, 0);
      const totalPortCount = watchedPortCount + otherProcesses.reduce((sum, p) => sum + p.ports.length, 0);

      const conflictCount = [...watchedProcesses, ...otherProcesses]
        .flatMap(p => p.ports)
        .filter(port => port.status === 'conflict')
        .length;

      // Update metrics history
      const addToHistory = (arr: number[], value: number): number[] => {
        const newArr = [...arr, value];
        return newArr.length > MAX_HISTORY_LENGTH ? newArr.slice(-MAX_HISTORY_LENGTH) : newArr;
      };

      const metricsHistory: MetricsHistory = {
        watchedPorts: addToHistory(state.metricsHistory.watchedPorts, watchedPortCount),
        totalPorts: addToHistory(state.metricsHistory.totalPorts, totalPortCount),
        conflicts: addToHistory(state.metricsHistory.conflicts, conflictCount),
        reserved: addToHistory(state.metricsHistory.reserved, state.reservedCount)
      };

      // Update peak metrics for all processes
      const allProcesses = [...watchedProcesses, ...otherProcesses];
      const updatedPeakMetrics: Record<number, PeakMetrics> = { ...state.peakMetrics };

      for (const process of allProcesses) {
        const existing = updatedPeakMetrics[process.pid];
        updatedPeakMetrics[process.pid] = {
          peakCpu: Math.max(existing?.peakCpu ?? 0, process.cpuUsage),
          peakMemoryMB: Math.max(existing?.peakMemoryMB ?? 0, process.memoryUsageMB)
        };
      }

      // Clean up peaks for processes that no longer exist
      const activePids = new Set(allProcesses.map(p => p.pid));
      for (const pid of Object.keys(updatedPeakMetrics)) {
        if (!activePids.has(Number(pid))) {
          delete updatedPeakMetrics[Number(pid)];
        }
      }

      return {
        ...state,
        watchedProcesses,
        otherProcesses,
        watchedPortCount,
        totalPortCount,
        conflictCount,
        metricsHistory,
        peakMetrics: updatedPeakMetrics
      };
    }

    case 'SET_REGISTRATIONS': {
      const registrations = action.payload;
      const reservedCount = Object.values(registrations).filter(r => !r.pid).length;
      return { ...state, registrations, reservedCount };
    }

    case 'SET_WATCHLIST':
      return { ...state, watchlist: action.payload };

    case 'SET_SEARCH_TEXT':
      return { ...state, searchText: action.payload };

    case 'SET_AUTO_REFRESH':
      return { ...state, isAutoRefreshEnabled: action.payload };

    case 'SET_LAST_UPDATE':
      return { ...state, lastUpdateTime: action.payload };

    case 'TOGGLE_PROCESS_EXPANDED': {
      const pid = action.payload;

      const toggleInList = (processes: ProcessGroup[]) =>
        processes.map(p =>
          p.pid === pid ? { ...p, isExpanded: !p.isExpanded } : p
        );

      return {
        ...state,
        watchedProcesses: toggleInList(state.watchedProcesses),
        otherProcesses: toggleInList(state.otherProcesses)
      };
    }

    case 'SET_SELECTED_PROCESS':
      return { ...state, selectedProcess: action.payload };

    case 'SET_CLI_TOOLS':
      return { ...state, cliTools: action.payload };

    case 'SET_PREREQUISITES':
      return { ...state, prerequisites: action.payload };

    default:
      return state;
  }
}

// Context
interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  refreshData: () => Promise<void>;
  killProcess: (pid: number) => Promise<boolean>;
  registerPort: (registration: PortRegistration) => Promise<boolean | string>;
  unregisterPort: (projectName: string) => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Refresh all data
  const refreshData = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', payload: true });

    try {
      // Fetch watchlist first
      const watchlist = await window.vibecore.invoke<string[]>('get_watchlist');
      dispatch({ type: 'SET_WATCHLIST', payload: watchlist });

      // Fetch grouped ports
      const portsData = await window.vibecore.invoke<GroupedPortsResponse>('get_grouped_ports', {
        watchlist
      });
      dispatch({ type: 'SET_PORTS_DATA', payload: portsData });

      // Fetch registry
      const registrations = await window.vibecore.invoke<Record<string, PortRegistration>>('get_registry');
      dispatch({ type: 'SET_REGISTRATIONS', payload: registrations });

      dispatch({ type: 'SET_LAST_UPDATE', payload: new Date() });
    } catch (error) {
      console.error('Failed to refresh data:', error);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  // Kill process
  const killProcess = useCallback(async (pid: number): Promise<boolean> => {
    try {
      const result = await window.vibecore.invoke<{ success: boolean; error?: string }>('kill_process', { pid });
      if (result.success) {
        await refreshData();
      }
      return result.success;
    } catch (error) {
      console.error('Failed to kill process:', error);
      return false;
    }
  }, [refreshData]);

  // Register port
  const registerPort = useCallback(async (registration: PortRegistration): Promise<boolean | string> => {
    try {
      const result = await window.vibecore.invoke<{ success: boolean; error?: string }>('register_port', registration);
      if (result.success) {
        await refreshData();
        return true;
      }
      // Return the error message if available
      return result.error || 'Registration failed';
    } catch (error) {
      console.error('Failed to register port:', error);
      return error instanceof Error ? error.message : 'Registration failed';
    }
  }, [refreshData]);

  // Unregister port
  const unregisterPort = useCallback(async (projectName: string): Promise<boolean> => {
    try {
      const result = await window.vibecore.invoke<{ success: boolean }>('unregister_port', { projectName });
      if (result.success) {
        await refreshData();
      }
      return result.success;
    } catch (error) {
      console.error('Failed to unregister port:', error);
      return false;
    }
  }, [refreshData]);

  // Initial data load
  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Auto-refresh
  useEffect(() => {
    if (!state.isAutoRefreshEnabled) return;

    const interval = setInterval(() => {
      refreshData();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [state.isAutoRefreshEnabled, refreshData]);

  // Listen for external changes
  useEffect(() => {
    const unsubscribeRegistry = window.vibecore?.on('registry:changed', (data) => {
      dispatch({ type: 'SET_REGISTRATIONS', payload: data as Record<string, PortRegistration> });
    });

    const unsubscribeWatchlist = window.vibecore?.on('watchlist:changed', (data) => {
      dispatch({ type: 'SET_WATCHLIST', payload: data as string[] });
      refreshData();
    });

    const unsubscribeRefresh = window.vibecore?.on('refresh:trigger', () => {
      refreshData();
    });

    return () => {
      unsubscribeRegistry?.();
      unsubscribeWatchlist?.();
      unsubscribeRefresh?.();
    };
  }, [refreshData]);

  return (
    <AppContext.Provider value={{ state, dispatch, refreshData, killProcess, registerPort, unregisterPort }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
