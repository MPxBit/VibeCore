use anyhow::{Result, anyhow};
use sysinfo::{System, Pid, ProcessRefreshKind};
use tracing::warn;

/// Protected PIDs that should never be killed
const PROTECTED_PIDS: &[u32] = &[
    0,  // System Idle (Windows) / kernel (Unix)
    1,  // init/launchd/systemd
    4,  // System (Windows)
];

/// Protected process names that should never be killed
const PROTECTED_NAMES: &[&str] = &[
    "system",
    "system idle process",
    "smss.exe",
    "csrss.exe",
    "wininit.exe",
    "services.exe",
    "lsass.exe",
    "svchost.exe",
    "init",
    "systemd",
    "launchd",
    "kernel_task",
];

/// Kill a process by PID with safety checks
pub async fn kill_process(pid: u32) -> Result<()> {
    // Check protected PIDs
    if PROTECTED_PIDS.contains(&pid) {
        warn!("Attempted to kill protected PID: {}", pid);
        return Err(anyhow!("Cannot kill system process (PID {})", pid));
    }

    let mut sys = System::new();
    sys.refresh_processes_specifics(ProcessRefreshKind::new());

    let process = sys
        .process(Pid::from_u32(pid))
        .ok_or_else(|| anyhow!("Process not found (PID {})", pid))?;

    // Check protected names
    let name = process.name().to_lowercase();
    if PROTECTED_NAMES.iter().any(|&pn| name.contains(pn)) {
        warn!("Attempted to kill protected process: {} (PID {})", name, pid);
        return Err(anyhow!("Cannot kill system process: {}", name));
    }

    // Attempt to kill the process
    if process.kill() {
        Ok(())
    } else {
        // Try with SIGTERM on Unix
        #[cfg(unix)]
        {
            if process.kill_with(Signal::Term).is_some() {
                return Ok(());
            }
        }

        Err(anyhow!(
            "Failed to kill process {} (PID {}). You may not have sufficient permissions.",
            name,
            pid
        ))
    }
}
