# Phase 1: PortGuardian WinUI Decomposition

## Executive Summary

PortGuardian is a WinUI 3 (.NET 8) desktop application for monitoring development server ports, tracking process metrics, and integrating with AI coding tools. This document maps the existing architecture to the new Rust + Electron + React stack.

---

## System Capabilities Identified

### Port Management
- Enumerate all open/listening ports via `netstat -ano`
- Map ports to processes (PID → process name)
- Group ports by process and by port number
- Detect port conflicts (multiple bindings)
- Track registered vs unregistered development ports

### Process Management
- List all running processes with port bindings
- Real-time CPU usage (two-sample calculation)
- Memory usage (working set in MB)
- Process uptime calculation
- Kill process by PID (with safeguards for system PIDs)
- Bring window to foreground (Win32 SetForegroundWindow)
- Open file location in Explorer
- Open terminal at working directory

### Registry System
- JSON-based port registry (`~/.dev-ports-registry.json`)
- Project name → port mapping
- Tool association (cursor, claude-code, windsurf, etc.)
- CRUD operations with file watching
- Auto-backup on corruption
- Export/import functionality

### Watchlist System
- JSON-based watchlist (`~/.portguardian-watchlist.json`)
- Filter processes to "watched" vs "other"
- Default: `["node"]`
- File watching for external changes

### CLI Tool Integration
- 9 AI coding tools supported
- Prerequisites installation (registry file, port manager script)
- Per-tool configuration files
- Status checking

---

## Data Flows

| Flow Type | Mechanism | Interval/Trigger |
|-----------|-----------|------------------|
| Port enumeration | Polling | 30s auto-refresh or manual |
| Process metrics | Polling | Same as port refresh |
| Registry changes | FileSystemWatcher | Real-time (100ms debounce) |
| Watchlist changes | FileSystemWatcher | Real-time (100ms debounce) |
| UI search/filter | Event-driven | Keypress |
| Last update time | Timer | 1 second |

---

## Privilege Analysis

| Action | Privilege Required | Notes |
|--------|-------------------|-------|
| `netstat -ano` | Standard user | Always accessible |
| Read process metrics | Standard user* | *May fail for non-owned processes |
| Kill process | Owner or Admin | Blocked for PID 0, 4 |
| Write registry/watchlist | Standard user | User home directory |
| SetForegroundWindow | Standard user | Win32 API |
| Open Explorer/Terminal | Standard user | Shell execution |

---

## Component Mapping Table

| WinUI Component | Purpose | React Component | Rust Responsibility |
|-----------------|---------|-----------------|---------------------|
| **Views** ||||
| `MainWindow.xaml` | App shell with Mica backdrop | `<App>` + `<Shell>` | None (Electron handles window) |
| `MainPage.xaml` | Main dashboard with sidebar | `<Dashboard>` | None |
| `OtherProcessesPage.xaml` | Non-watched processes view | `<OtherProcesses>` | None |
| `CLIToolsPage.xaml` | CLI tool configuration | `<CLITools>` | File operations |
| **ViewModels** ||||
| `MainViewModel.cs` | Central state + commands | React Context + hooks | IPC command handlers |
| **Models** ||||
| `ProcessGroup.cs` | Process with ports | `ProcessGroup` type | JSON serialization |
| `PortGroup.cs` | Port with multiple bindings | `PortGroup` type | JSON serialization |
| `PortInfo.cs` | Single port entry | `PortInfo` type | JSON serialization |
| `PortRegistration.cs` | Registry entry | `PortRegistration` type | JSON serialization |
| `PortStatus.cs` | Status enum | `PortStatus` union | Computed in Rust |
| `CLIToolInfo.cs` | Tool configuration | `CLITool` type | File I/O |
| **Services** ||||
| `PortService.cs` | netstat + port management | IPC hooks | **Core Rust module** |
| `ProcessMetricsService.cs` | CPU/memory/uptime | IPC hooks | **Core Rust module** |
| `RegistryService.cs` | Registry CRUD + watching | IPC hooks | **Rust file I/O** |
| `WatchlistService.cs` | Watchlist CRUD + watching | IPC hooks | **Rust file I/O** |
| `ProcessInteractionService.cs` | Window/Explorer/Terminal | IPC commands | **Rust Win32 calls** |
| `ProcessNamingService.cs` | Display name resolution | IPC query | **Rust directory walking** |
| `CLIToolConfigService.cs` | Tool installation | IPC commands | **Rust file I/O** |

---

## UI Components Breakdown

### MainPage (Dashboard)

| UI Section | React Component | Data Source |
|------------|-----------------|-------------|
| Navigation sidebar | `<Sidebar>` | Static + version |
| "Watched Ports" card | `<StatCard>` | `nodePortCount` |
| "Total Ports" card | `<StatCard>` | `totalPortCount` |
| Search box | `<SearchInput>` | Local state |
| Auto-refresh toggle | `<Toggle>` | Local state |
| Refresh button | `<Button>` | IPC trigger |
| Last update timestamp | `<RelativeTime>` | Computed |
| Process list | `<ProcessList>` | `nodeProcesses[]` |
| Process item | `<ProcessItem>` | `ProcessGroup` |
| Port group (expandable) | `<PortGroupItem>` | `PortGroup` |
| Port binding row | `<PortBindingRow>` | `PortInfo` |
| Kill button | `<KillButton>` | IPC command |
| Context menu | `<ContextMenu>` | Actions |
| Registered projects | `<RegisteredProjects>` | `registrations[]` |
| Register dialog | `<RegisterDialog>` | Form state |

### OtherProcessesPage

| UI Section | React Component | Data Source |
|------------|-----------------|-------------|
| Back button | `<BackButton>` | Router |
| Search input | `<SearchInput>` | Local state |
| Process count badge | `<Badge>` | Computed |
| Process list | `<ProcessList>` | `otherProcesses[]` |

### CLIToolsPage

| UI Section | React Component | Data Source |
|------------|-----------------|-------------|
| Prerequisites section | `<Prerequisites>` | `prerequisites[]` |
| Prerequisite item | `<PrerequisiteItem>` | `PrerequisiteInfo` |
| Install All button | `<Button>` | IPC command |
| Tools list | `<ToolsList>` | `tools[]` |
| Tool card | `<ToolCard>` | `CLIToolInfo` |
| Configure button | `<Button>` | IPC command |

---

## State Requirements

### Global State (React Context)

```typescript
interface AppState {
  // Port data
  nodeProcesses: ProcessGroup[];
  otherProcesses: ProcessGroup[];
  registeredProjects: PortRegistration[];

  // Stats
  nodePortCount: number;
  totalPortCount: number;
  conflictCount: number;
  reservedCount: number;
  otherProcessCount: number;
  nextAvailablePort: number;

  // UI state
  searchText: string;
  isAutoRefreshEnabled: boolean;
  lastUpdateTime: Date | null;
  isLoading: boolean;
  selectedProcess: ProcessGroup | null;
  selectedRegistration: PortRegistration | null;

  // Watchlist
  watchlistItems: string[];

  // CLI Tools
  prerequisites: PrerequisiteInfo[];
  cliTools: CLIToolInfo[];
}
```

### IPC Commands Required

| Command | Direction | Payload | Response |
|---------|-----------|---------|----------|
| `get_ports` | UI → Rust | `{ includeMetrics: bool }` | `PortInfo[]` |
| `get_processes` | UI → Rust | `{ pids: number[] }` | `ProcessMetrics[]` |
| `kill_process` | UI → Rust | `{ pid: number }` | `{ success: bool, error?: string }` |
| `bring_to_foreground` | UI → Rust | `{ pid: number }` | `{ success: bool }` |
| `open_file_location` | UI → Rust | `{ path: string }` | `{ success: bool }` |
| `open_terminal` | UI → Rust | `{ workingDir: string }` | `{ success: bool }` |
| `get_registry` | UI → Rust | `{}` | `Record<string, PortRegistration>` |
| `register_port` | UI → Rust | `PortRegistration` | `{ success: bool }` |
| `unregister_port` | UI → Rust | `{ projectName: string }` | `{ success: bool }` |
| `get_watchlist` | UI → Rust | `{}` | `string[]` |
| `update_watchlist` | UI → Rust | `string[]` | `{ success: bool }` |
| `get_display_name` | UI → Rust | `{ path: string, pid: number }` | `{ name: string }` |
| `get_cli_tools` | UI → Rust | `{}` | `CLIToolInfo[]` |
| `get_prerequisites` | UI → Rust | `{}` | `PrerequisiteInfo[]` |
| `install_prerequisite` | UI → Rust | `{ name: string }` | `{ success: bool }` |
| `install_tool_config` | UI → Rust | `{ toolId: string }` | `{ success: bool }` |

### IPC Events (Rust → UI)

| Event | Payload | Purpose |
|-------|---------|---------|
| `registry_changed` | `Record<string, PortRegistration>` | External file modification |
| `watchlist_changed` | `string[]` | External file modification |

---

## Questions Before Proceeding to Phase 2

1. **Platform scope**: Should the Rust agent support macOS/Linux from the start, or Windows-only initially?

2. **Auto-refresh**: Keep the 30-second polling model, or switch to push-based updates from Rust?

3. **Tray icon**: Should the app minimize to system tray? (Not in current WinUI version)

4. **Theming**: Should dark/light mode be system-following or user-selectable?

5. **Window state persistence**: Should window size/position be remembered across sessions?

6. **CLI Tools**: All 9 tools, or start with a subset?
