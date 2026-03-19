# Phase 7: Validation Checklist

## Feature Parity with WinUI PortGuardian

### Port Monitoring
- [x] Enumerate all open ports (netstat/lsof/ss)
- [x] Map ports to processes by PID
- [x] Group ports by process
- [x] Group port bindings by port number
- [x] Display port protocol (TCP/UDP)
- [x] Display port state (LISTENING, ESTABLISHED)
- [x] Display local and foreign addresses

### Process Management
- [x] List processes with port bindings
- [x] Real-time CPU usage
- [x] Memory usage (MB)
- [x] Process uptime calculation
- [x] Process display name resolution
- [x] Kill process with confirmation
- [x] Bring process window to foreground
- [x] Open file location in explorer
- [x] Open terminal at working directory

### Port Registry
- [x] JSON-based registry file (~/.dev-ports-registry.json)
- [x] Register port with project name
- [x] Unregister port
- [x] Port status indicators (Active, Conflict, Reserved, Unknown)
- [x] Get next available port
- [x] Export/import registry
- [x] File watching for external changes

### Watchlist
- [x] JSON-based watchlist file (~/.portguardian-watchlist.json)
- [x] Filter processes to watched vs other
- [x] Add/remove from watchlist
- [x] Reset to defaults
- [x] File watching for external changes

### CLI Tools Integration
- [x] 9 AI coding tools supported
- [x] Prerequisites installation
- [x] Per-tool configuration
- [x] Status checking

### UI Features
- [x] Dashboard with stats cards
- [x] Process list with expansion
- [x] Search/filter functionality
- [x] Auto-refresh (30s interval)
- [x] Manual refresh button
- [x] Last update timestamp
- [x] Other processes page
- [x] CLI tools configuration page
- [x] Dark/light theme toggle
- [x] System tray integration
- [x] Minimize to tray

### Charts (New)
- [x] CPU usage over time (AreaChart)
- [x] Memory usage over time (AreaChart)
- [x] Port count over time (BarChart)
- [x] Live updating
- [x] Responsive layouts

---

## Security Requirements

### Privilege Separation
- [x] Rust agent handles all system operations
- [x] Electron main process routes IPC
- [x] React renderer is sandboxed
- [x] No Node.js access in renderer
- [x] Context isolation enabled

### Protected Processes
- [x] PID 0, 1, 4 cannot be killed
- [x] System process names blocked
- [x] Error handling for permission denied

### IPC Security
- [x] JSON-RPC protocol
- [x] Typed request/response
- [x] Allowed channels whitelist
- [x] No arbitrary code execution

---

## Cross-Platform Support

### Windows
- [x] netstat -ano parsing
- [x] SetForegroundWindow (Win32)
- [x] explorer.exe /select
- [x] Windows Terminal / cmd.exe

### macOS
- [x] lsof parsing
- [x] AppleScript for window management
- [x] Finder reveal
- [x] Terminal.app

### Linux
- [x] ss -tulnp parsing
- [x] wmctrl/xdotool for windows
- [x] xdg-open for files
- [x] Multiple terminal emulator support

---

## Build & Distribution

### Development
```bash
# Install dependencies
pnpm install

# Build Rust agent
cd rust-agent && cargo build --release

# Start development
pnpm dev
```

### Production
```bash
# Build all
pnpm build:all

# Package for distribution
pnpm package
```

### Output Formats
- [x] Windows: NSIS installer (.exe)
- [x] macOS: DMG disk image
- [x] Linux: AppImage, .deb

---

## Files Created

### Rust Agent (rust-agent/)
```
├── Cargo.toml
└── src/
    ├── main.rs
    ├── lib.rs
    ├── ipc/
    │   ├── mod.rs
    │   ├── types.rs
    │   └── commands.rs
    ├── ports/
    │   ├── mod.rs
    │   └── scanner.rs
    ├── process/
    │   ├── mod.rs
    │   ├── metrics.rs
    │   ├── killer.rs
    │   └── interaction.rs
    ├── registry/
    │   ├── mod.rs
    │   └── file.rs
    ├── watchlist/
    │   ├── mod.rs
    │   └── file.rs
    ├── naming/
    │   ├── mod.rs
    │   └── resolver.rs
    ├── cli_tools/
    │   ├── mod.rs
    │   ├── tools.rs
    │   └── installer.rs
    └── platform/
        ├── mod.rs
        ├── windows.rs
        ├── macos.rs
        └── linux.rs
```

### Electron (electron/)
```
├── package.json
├── tsconfig.json
└── src/
    ├── main.ts
    ├── preload.ts
    ├── agent/
    │   └── bridge.ts
    ├── tray/
    │   └── tray.ts
    └── window/
        └── manager.ts
```

### React UI (ui/)
```
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
├── index.html
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── types/
    │   └── index.ts
    ├── context/
    │   ├── AppContext.tsx
    │   └── ThemeContext.tsx
    ├── pages/
    │   ├── DashboardPage.tsx
    │   ├── OtherProcessesPage.tsx
    │   └── CLIToolsPage.tsx
    ├── components/
    │   ├── layout/
    │   │   ├── Shell.tsx
    │   │   ├── Sidebar.tsx
    │   │   └── TitleBar.tsx
    │   ├── dashboard/
    │   │   ├── StatCard.tsx
    │   │   └── SearchBar.tsx
    │   ├── process/
    │   │   ├── ProcessList.tsx
    │   │   ├── ProcessItem.tsx
    │   │   ├── ProcessMetrics.tsx
    │   │   └── PortGroupItem.tsx
    │   ├── registry/
    │   │   ├── RegisteredProjects.tsx
    │   │   └── RegisterDialog.tsx
    │   ├── charts/
    │   │   ├── MetricsDashboard.tsx
    │   │   ├── CPUChart.tsx
    │   │   ├── MemoryChart.tsx
    │   │   └── PortsChart.tsx
    │   └── common/
    │       ├── Toggle.tsx
    │       ├── Dialog.tsx
    │       └── ConfirmDialog.tsx
    ├── utils/
    │   └── time.ts
    └── styles/
        └── globals.css
```

---

## Summary

**All WinUI features have been preserved** in the new Rust + Electron + React architecture:

1. **Privileged operations** are handled exclusively by the Rust agent
2. **UI never runs elevated** - pure React in sandboxed renderer
3. **IPC is explicit and typed** - JSON-RPC with full schemas
4. **Cross-platform from the start** - Windows, macOS, Linux
5. **New features added:**
   - System tray with minimize-to-tray
   - Live-updating charts with Recharts
   - User-selectable dark/light theme

The application is ready for signing and distribution.
