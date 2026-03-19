# Phase 2: VibeCore Architecture

## Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Platform | Cross-platform | Windows, macOS, Linux from start |
| Data refresh | 30s polling | Proven, simple, predictable |
| Tray | System tray icon | Background monitoring, minimize to tray |
| Theming | User-selectable | Manual toggle, persisted preference |

---

## 1. Folder Structure

```
vibecore/
├── .github/
│   └── workflows/
│       ├── build.yml              # CI/CD for all platforms
│       └── release.yml            # Release automation
├── rust-agent/                    # Rust system agent (privileged)
│   ├── Cargo.toml
│   ├── Cargo.lock
│   └── src/
│       ├── main.rs                # Entry point + IPC server
│       ├── lib.rs                 # Library exports
│       ├── ipc/
│       │   ├── mod.rs
│       │   ├── server.rs          # JSON-RPC over stdin/stdout
│       │   ├── commands.rs        # Command handlers
│       │   └── types.rs           # Request/Response types
│       ├── ports/
│       │   ├── mod.rs
│       │   ├── scanner.rs         # Port enumeration (cross-platform)
│       │   ├── windows.rs         # Windows netstat parsing
│       │   ├── macos.rs           # macOS lsof/netstat
│       │   └── linux.rs           # Linux /proc/net parsing
│       ├── process/
│       │   ├── mod.rs
│       │   ├── metrics.rs         # CPU/memory/uptime
│       │   ├── killer.rs          # Safe process termination
│       │   └── interaction.rs     # Foreground, explorer, terminal
│       ├── registry/
│       │   ├── mod.rs
│       │   ├── file.rs            # JSON file operations
│       │   └── watcher.rs         # File change detection
│       ├── watchlist/
│       │   ├── mod.rs
│       │   └── file.rs            # Watchlist management
│       ├── naming/
│       │   ├── mod.rs
│       │   └── resolver.rs        # Project name detection
│       ├── cli_tools/
│       │   ├── mod.rs
│       │   ├── tools.rs           # Tool definitions
│       │   └── installer.rs       # Config file installation
│       └── platform/
│           ├── mod.rs
│           ├── windows.rs         # Windows-specific (Win32)
│           ├── macos.rs           # macOS-specific
│           └── linux.rs           # Linux-specific
├── electron/                      # Electron main process
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── main.ts                # Electron entry point
│   │   ├── preload.ts             # Secure context bridge
│   │   ├── ipc/
│   │   │   ├── bridge.ts          # Rust agent communication
│   │   │   └── handlers.ts        # IPC handler registration
│   │   ├── agent/
│   │   │   ├── spawn.ts           # Rust agent lifecycle
│   │   │   └── health.ts          # Health check / restart
│   │   ├── tray/
│   │   │   └── tray.ts            # System tray management
│   │   └── window/
│   │       ├── main-window.ts     # Main window management
│   │       └── state.ts           # Window state persistence
│   └── assets/
│       └── icons/                 # App icons (all platforms)
├── ui/                            # React renderer
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── index.html
│   └── src/
│       ├── main.tsx               # React entry
│       ├── App.tsx                # Root component
│       ├── types/
│       │   ├── index.ts           # Shared types
│       │   ├── process.ts         # Process/Port types
│       │   ├── registry.ts        # Registry types
│       │   └── ipc.ts             # IPC command types
│       ├── hooks/
│       │   ├── useIpc.ts          # IPC communication hook
│       │   ├── usePorts.ts        # Port data hook
│       │   ├── useProcesses.ts    # Process data hook
│       │   ├── useRegistry.ts     # Registry hook
│       │   ├── useWatchlist.ts    # Watchlist hook
│       │   ├── useTheme.ts        # Theme management hook
│       │   ├── useAutoRefresh.ts  # Polling hook
│       │   └── useCLITools.ts     # CLI tools hook
│       ├── context/
│       │   ├── AppContext.tsx     # Global state provider
│       │   └── ThemeContext.tsx   # Theme provider
│       ├── components/
│       │   ├── layout/
│       │   │   ├── Shell.tsx      # App shell with sidebar
│       │   │   ├── Sidebar.tsx    # Navigation sidebar
│       │   │   ├── TitleBar.tsx   # Custom title bar
│       │   │   └── StatusBar.tsx  # Footer status
│       │   ├── dashboard/
│       │   │   ├── Dashboard.tsx  # Main dashboard page
│       │   │   ├── StatCard.tsx   # Metric cards
│       │   │   └── SearchBar.tsx  # Search + controls
│       │   ├── process/
│       │   │   ├── ProcessList.tsx
│       │   │   ├── ProcessItem.tsx
│       │   │   ├── ProcessMetrics.tsx
│       │   │   ├── PortGroupItem.tsx
│       │   │   ├── PortBindingRow.tsx
│       │   │   └── ContextMenu.tsx
│       │   ├── registry/
│       │   │   ├── RegisteredProjects.tsx
│       │   │   ├── RegistrationItem.tsx
│       │   │   └── RegisterDialog.tsx
│       │   ├── cli-tools/
│       │   │   ├── CLIToolsPage.tsx
│       │   │   ├── Prerequisites.tsx
│       │   │   └── ToolCard.tsx
│       │   ├── charts/
│       │   │   ├── CPUChart.tsx
│       │   │   ├── MemoryChart.tsx
│       │   │   └── MetricsDashboard.tsx
│       │   └── common/
│       │       ├── Button.tsx
│       │       ├── Badge.tsx
│       │       ├── Toggle.tsx
│       │       ├── Dialog.tsx
│       │       ├── ConfirmDialog.tsx
│       │       ├── Tooltip.tsx
│       │       └── RelativeTime.tsx
│       ├── pages/
│       │   ├── DashboardPage.tsx
│       │   ├── OtherProcessesPage.tsx
│       │   └── CLIToolsPage.tsx
│       └── styles/
│           └── globals.css        # Tailwind imports + base styles
├── shared/                        # Shared types (build-time only)
│   └── types/
│       └── ipc-schema.ts          # TypeScript IPC schema
├── scripts/
│   ├── dev.js                     # Development runner
│   ├── build.js                   # Production build
│   └── package.js                 # Distribution packaging
├── package.json                   # Workspace root
├── pnpm-workspace.yaml            # PNPM workspace config
└── README.md
```

---

## 2. Process Model

```
┌─────────────────────────────────────────────────────────────────┐
│                        Operating System                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              Rust Agent (vibecore-agent)                │   │
│  │                                                         │   │
│  │  • Runs as separate process                             │   │
│  │  • May run elevated (Windows) for full process access   │   │
│  │  • Communicates via stdin/stdout JSON-RPC               │   │
│  │  • Handles ALL system operations                        │   │
│  │                                                         │   │
│  │  Capabilities:                                          │   │
│  │  - Port enumeration (netstat/lsof/proc)                │   │
│  │  - Process metrics (sysinfo crate)                     │   │
│  │  - Process kill (with safeguards)                      │   │
│  │  - Window management (Win32/AppKit/X11)                │   │
│  │  - File I/O (registry, watchlist, configs)             │   │
│  │  - File watching (notify crate)                        │   │
│  └───────────────────────▲─────────────────────────────────┘   │
│                          │                                      │
│                          │ JSON-RPC (stdin/stdout)              │
│                          │                                      │
│  ┌───────────────────────▼─────────────────────────────────┐   │
│  │              Electron Main Process                       │   │
│  │                                                         │   │
│  │  • Spawns & manages Rust agent lifecycle                │   │
│  │  • Routes IPC between renderer and agent                │   │
│  │  • Manages application window                           │   │
│  │  • Handles system tray                                  │   │
│  │  • Window state persistence                             │   │
│  │                                                         │   │
│  │  NO direct system access - all via Rust agent           │   │
│  └───────────────────────▲─────────────────────────────────┘   │
│                          │                                      │
│                          │ contextBridge (secure IPC)           │
│                          │ Context Isolation: ON                │
│                          │                                      │
│  ┌───────────────────────▼─────────────────────────────────┐   │
│  │              Electron Renderer (React UI)                │   │
│  │                                                         │   │
│  │  • Pure React + TypeScript                              │   │
│  │  • Tailwind CSS styling                                 │   │
│  │  • Recharts for visualizations                          │   │
│  │  • No Node.js access                                    │   │
│  │  • No direct file system access                         │   │
│  │  • All operations via preload bridge                    │   │
│  │                                                         │   │
│  │  UNPRIVILEGED - sandboxed renderer                      │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Communication Flow

```
React Component
     │
     │ window.vibecore.invoke('get_ports', {})
     ▼
Preload Script (contextBridge)
     │
     │ ipcRenderer.invoke('vibecore:get_ports', {})
     ▼
Electron Main Process
     │
     │ Write JSON-RPC to agent stdin
     ▼
Rust Agent (stdin)
     │
     │ Process command
     │
     │ Write JSON-RPC response to stdout
     ▼
Electron Main Process
     │
     │ Parse response, resolve Promise
     ▼
Preload Script
     │
     │ Return result
     ▼
React Component
```

---

## 3. IPC Command Schema

### Type Definitions (TypeScript)

```typescript
// === Base Types ===

interface IpcRequest<T = unknown> {
  id: string;
  method: string;
  params: T;
}

interface IpcResponse<T = unknown> {
  id: string;
  result?: T;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

interface IpcEvent<T = unknown> {
  event: string;
  data: T;
}

// === Domain Types ===

type Protocol = 'TCP' | 'UDP';

type PortStatus = 'active' | 'conflict' | 'reserved' | 'unknown';

interface PortInfo {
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

interface PortGroup {
  localPort: number;
  protocol: Protocol;
  primaryState: string;
  pid: number;
  processName: string;
  bindings: PortInfo[];
}

interface ProcessMetrics {
  pid: number;
  cpuUsage: number;        // percentage 0-100
  memoryUsageMB: number;
  startTime: string;       // ISO 8601
  executablePath: string;
  workingDirectory: string;
  commandLine: string;
}

interface ProcessGroup {
  processName: string;
  pid: number;
  ports: PortInfo[];
  groupedPorts: PortGroup[];
  cpuUsage: number;
  memoryUsageMB: number;
  startTime: string;
  executablePath: string;
  displayName: string;
  workingDirectory: string;
  commandLine: string;
}

interface PortRegistration {
  projectName: string;
  port: number;
  reserved: string;        // ISO 8601
  tool: string;
  pid?: number;
  lastActive?: string;     // ISO 8601
  path?: string;
}

interface CLITool {
  id: string;
  name: string;
  icon: string;
  configPath: string;
  description: string;
  instructions: string;
  configType: 'markdown' | 'yaml' | 'json' | 'shell';
  isInstalled: boolean;
}

interface Prerequisite {
  name: string;
  path: string;
  description: string;
  isInstalled: boolean;
}
```

### Command List

| Command | Request Params | Response | Description |
|---------|---------------|----------|-------------|
| `get_ports` | `{ includeMetrics?: boolean }` | `PortInfo[]` | Get all open ports |
| `get_grouped_ports` | `{ watchlist: string[] }` | `{ watched: ProcessGroup[], other: ProcessGroup[] }` | Get ports grouped by process |
| `get_process_metrics` | `{ pids: number[] }` | `ProcessMetrics[]` | Get metrics for specific PIDs |
| `kill_process` | `{ pid: number }` | `{ success: boolean, error?: string }` | Terminate process |
| `bring_to_foreground` | `{ pid: number }` | `{ success: boolean }` | Activate process window |
| `open_file_location` | `{ path: string }` | `{ success: boolean }` | Open in file explorer |
| `open_terminal` | `{ workingDir: string }` | `{ success: boolean }` | Open terminal at path |
| `get_registry` | `{}` | `Record<string, PortRegistration>` | Load registry |
| `register_port` | `PortRegistration` | `{ success: boolean }` | Add/update registration |
| `unregister_port` | `{ projectName: string }` | `{ success: boolean }` | Remove registration |
| `rename_project` | `{ oldName: string, newName: string }` | `{ success: boolean }` | Rename project |
| `update_project_path` | `{ projectName: string, path: string }` | `{ success: boolean }` | Update project path |
| `export_registry` | `{ filePath: string }` | `{ success: boolean }` | Export to file |
| `import_registry` | `{ filePath: string }` | `{ success: boolean }` | Import from file |
| `cleanup_registry` | `{}` | `{ removed: number }` | Remove stale entries |
| `get_next_port` | `{}` | `{ port: number }` | Get next available port |
| `get_watchlist` | `{}` | `string[]` | Load watchlist |
| `set_watchlist` | `{ items: string[] }` | `{ success: boolean }` | Save watchlist |
| `add_to_watchlist` | `{ processName: string }` | `{ success: boolean }` | Add process |
| `remove_from_watchlist` | `{ processName: string }` | `{ success: boolean }` | Remove process |
| `reset_watchlist` | `{}` | `{ success: boolean }` | Reset to defaults |
| `get_display_name` | `{ path: string, pid: number, port?: number }` | `{ name: string }` | Resolve project name |
| `get_cli_tools` | `{}` | `CLITool[]` | List CLI tools |
| `get_prerequisites` | `{}` | `Prerequisite[]` | List prerequisites |
| `check_prerequisites` | `{}` | `{ allInstalled: boolean }` | Check all installed |
| `install_prerequisite` | `{ name: string }` | `{ success: boolean }` | Install prerequisite |
| `install_all_prerequisites` | `{}` | `{ success: boolean }` | Install all |
| `install_tool_config` | `{ toolId: string }` | `{ success: boolean }` | Configure tool |
| `get_platform_info` | `{}` | `{ os: string, version: string }` | Get OS info |

### Events (Rust → Electron → React)

| Event | Payload | Trigger |
|-------|---------|---------|
| `registry:changed` | `Record<string, PortRegistration>` | External file modification |
| `watchlist:changed` | `string[]` | External file modification |
| `agent:error` | `{ message: string }` | Agent error |
| `agent:ready` | `{}` | Agent startup complete |

---

## 4. Privilege & Elevation Strategy

### Windows

```
┌─────────────────────────────────────────────────────────────┐
│                    Standard Launch                          │
│                                                             │
│  Electron (standard user) ──spawns──> Rust Agent (standard) │
│                                                             │
│  Capabilities:                                              │
│  ✓ Port enumeration (netstat -ano)                         │
│  ✓ Process metrics for own-user processes                  │
│  ✓ Kill own-user processes                                 │
│  ✓ File I/O in user directories                            │
│  ✓ Window management (SetForegroundWindow)                 │
│  ✗ Metrics for other-user processes (access denied)        │
│  ✗ Kill other-user processes (access denied)               │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    Elevated Launch (Optional)               │
│                                                             │
│  User right-clicks → "Run as Administrator"                 │
│                                                             │
│  Electron (elevated) ──spawns──> Rust Agent (elevated)      │
│                                                             │
│  Additional Capabilities:                                   │
│  ✓ Metrics for ALL processes                               │
│  ✓ Kill ANY process (except protected system processes)    │
└─────────────────────────────────────────────────────────────┘
```

### Process Kill Safeguards (All Platforms)

```rust
// Blocked PIDs - never kill these
const PROTECTED_PIDS: &[u32] = &[
    0,     // System Idle (Windows) / kernel (Unix)
    1,     // init/launchd/systemd
    4,     // System (Windows)
];

// Blocked process names - never kill these
const PROTECTED_NAMES: &[&str] = &[
    "System",
    "smss.exe",
    "csrss.exe",
    "wininit.exe",
    "services.exe",
    "lsass.exe",
    "init",
    "systemd",
    "launchd",
];
```

### macOS

- No elevation required for most operations
- May need user approval for Accessibility permissions (window management)
- App bundle includes agent binary

### Linux

- Standard user for most operations
- `polkit` prompt if needed for elevated operations
- Desktop file can request elevated launch if configured

---

## 5. Theme System

### CSS Variables (Tailwind)

```css
:root {
  /* Light mode */
  --color-bg-primary: #ffffff;
  --color-bg-secondary: #f8fafc;
  --color-bg-tertiary: #f1f5f9;
  --color-surface: #ffffff;
  --color-surface-hover: #f8fafc;
  --color-border: #e2e8f0;
  --color-text-primary: #0f172a;
  --color-text-secondary: #475569;
  --color-text-muted: #94a3b8;
  --color-accent-green: #10b981;
  --color-accent-blue: #3b82f6;
  --color-accent-red: #ef4444;
  --color-accent-yellow: #f59e0b;
}

:root.dark {
  /* Dark mode */
  --color-bg-primary: #0d1117;
  --color-bg-secondary: #161b22;
  --color-bg-tertiary: #21262d;
  --color-surface: #161b22;
  --color-surface-hover: #21262d;
  --color-border: #30363d;
  --color-text-primary: #f0f6fc;
  --color-text-secondary: #8b949e;
  --color-text-muted: #6e7681;
  --color-accent-green: #3fb950;
  --color-accent-blue: #58a6ff;
  --color-accent-red: #f85149;
  --color-accent-yellow: #d29922;
}
```

### Theme Hook

```typescript
// useTheme.ts
export function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return localStorage.getItem('theme') as 'light' | 'dark' || 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggle = () => setTheme(t => t === 'light' ? 'dark' : 'light');

  return { theme, setTheme, toggle };
}
```

---

## 6. System Tray

### Tray Menu

```
┌─────────────────────────┐
│ VibeCore                │
├─────────────────────────┤
│ ○ 5 Watched Ports       │
│ ○ 12 Total Ports        │
├─────────────────────────┤
│ Show Window             │
│ Refresh Now             │
├─────────────────────────┤
│ ○ Auto-refresh On       │
├─────────────────────────┤
│ Quit                    │
└─────────────────────────┘
```

### Behavior

- Single click: Show/hide window
- Right click: Show menu
- Close button: Minimize to tray (not quit)
- Tray icon: Shows port status (green/yellow/red indicator)

---

## 7. Build & Distribution

### Development

```bash
# Install dependencies
pnpm install

# Build Rust agent (debug)
cd rust-agent && cargo build

# Start Electron dev mode
pnpm dev
```

### Production Build

```bash
# Build all
pnpm build

# Package for distribution
pnpm package
```

### Output Artifacts

| Platform | Format | Contents |
|----------|--------|----------|
| Windows | `.exe` (installer) | Electron app + `vibecore-agent.exe` |
| macOS | `.dmg` | App bundle with agent embedded |
| Linux | `.AppImage`, `.deb` | Electron app + `vibecore-agent` |

---

## 8. Key Dependencies

### Rust Agent

```toml
[dependencies]
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
tokio = { version = "1", features = ["full"] }
sysinfo = "0.30"              # Cross-platform process/system info
notify = "6.0"                # File watching
dirs = "5.0"                  # User directory paths
chrono = "0.4"                # Date/time

# Windows-specific
[target.'cfg(windows)'.dependencies]
windows = { version = "0.52", features = ["Win32_UI_WindowsAndMessaging", "Win32_Foundation"] }

# Unix-specific
[target.'cfg(unix)'.dependencies]
libc = "0.2"
```

### Electron

```json
{
  "dependencies": {
    "electron": "^28.0.0"
  },
  "devDependencies": {
    "@electron/rebuild": "^3.0.0",
    "electron-builder": "^24.0.0",
    "typescript": "^5.0.0"
  }
}
```

### React UI

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.0.0",
    "recharts": "^2.10.0",
    "clsx": "^2.0.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@vitejs/plugin-react": "^4.0.0",
    "autoprefixer": "^10.0.0",
    "postcss": "^8.0.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.0.0",
    "vite": "^5.0.0"
  }
}
```

---

## Ready for Phase 3?

This architecture provides:
- Clear separation of concerns
- Type-safe IPC with full schema
- Cross-platform support from the start
- Security through isolation
- Extensible structure

Confirm to proceed to **Phase 3: Rust System Agent** implementation.
