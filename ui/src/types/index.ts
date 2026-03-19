// === Domain Types ===

export type Protocol = 'TCP' | 'UDP';

export type PortStatus = 'active' | 'conflict' | 'reserved' | 'unknown';

export interface PortInfo {
  protocol: Protocol;
  localAddress: string;
  localPort: number;
  foreignAddress: string;
  foreignPort: number;
  state: string;
  pid: number;
  processName: string;
  status: PortStatus;
  registration?: PortRegistration;
}

export interface PortGroup {
  localPort: number;
  protocol: Protocol;
  primaryState: string;
  pid: number;
  processName: string;
  bindings: PortInfo[];
}

export interface ProcessMetrics {
  pid: number;
  cpuUsage: number;
  memoryUsageMB: number;
  startTime: string | null;
  executablePath: string;
  workingDirectory: string;
  commandLine: string;
}

export interface ProcessGroup {
  processName: string;
  pid: number;
  ports: PortInfo[];
  groupedPorts: PortGroup[];
  cpuUsage: number;
  memoryUsageMB: number;
  startTime: string | null;
  executablePath: string;
  displayName: string;
  workingDirectory: string;
  commandLine: string;
  isExpanded?: boolean;
}

export interface PortRegistration {
  projectName: string;
  port: number;
  reserved: string;
  tool: string;
  pid?: number;
  lastActive?: string;
  path?: string;
}

export interface CLITool {
  id: string;
  name: string;
  icon: string;
  configPath: string;
  description: string;
  instructions: string;
  configType: 'markdown' | 'yaml' | 'json' | 'shell';
  isInstalled: boolean;
}

export interface Prerequisite {
  name: string;
  path: string;
  description: string;
  isInstalled: boolean;
}

// === IPC Types ===

export interface GroupedPortsResponse {
  watched: ProcessGroup[];
  other: ProcessGroup[];
}

export interface SuccessResponse {
  success: boolean;
  error?: string;
}

// === App State ===

export interface MetricsHistory {
  watchedPorts: number[];
  totalPorts: number[];
  conflicts: number[];
  reserved: number[];
}

export interface PeakMetrics {
  peakCpu: number;
  peakMemoryMB: number;
}

export interface AppState {
  // Port data
  watchedProcesses: ProcessGroup[];
  otherProcesses: ProcessGroup[];
  registrations: Record<string, PortRegistration>;

  // Stats
  watchedPortCount: number;
  totalPortCount: number;
  conflictCount: number;
  reservedCount: number;

  // Metrics history for sparklines
  metricsHistory: MetricsHistory;

  // Peak metrics per process (keyed by PID)
  peakMetrics: Record<number, PeakMetrics>;

  // UI state
  searchText: string;
  isAutoRefreshEnabled: boolean;
  lastUpdateTime: Date | null;
  isLoading: boolean;
  selectedProcess: ProcessGroup | null;

  // Watchlist
  watchlist: string[];

  // CLI Tools
  cliTools: CLITool[];
  prerequisites: Prerequisite[];
}

// === Navigation ===

export type NavPage = 'dashboard' | 'other-processes' | 'cli-tools';
