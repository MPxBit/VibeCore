use anyhow::Result;
use sysinfo::{System, Pid, ProcessRefreshKind, UpdateKind};
use chrono::DateTime;
use tracing::debug;

use crate::ipc::ProcessMetrics;

/// Get metrics for specified PIDs
pub async fn get_metrics(pids: &[u32]) -> Result<Vec<ProcessMetrics>> {
    let mut sys = System::new_all();

    // First refresh to populate process list
    sys.refresh_processes_specifics(
        ProcessRefreshKind::everything()
            .with_cpu()
            .with_memory()
            .with_disk_usage()
            .with_user(UpdateKind::Always),
    );

    // Longer delay then refresh again for accurate CPU measurement
    tokio::time::sleep(tokio::time::Duration::from_millis(200)).await;

    sys.refresh_processes_specifics(
        ProcessRefreshKind::everything()
            .with_cpu()
            .with_memory(),
    );

    debug!("Getting metrics for {} PIDs", pids.len());

    let mut metrics = Vec::new();

    for &pid in pids {
        if let Some(process) = sys.process(Pid::from_u32(pid)) {
            let start_time = process
                .start_time()
                .checked_sub(0)
                .map(|ts| {
                    DateTime::from_timestamp(ts as i64, 0)
                        .map(|dt| dt.to_rfc3339())
                })
                .flatten();

            let exe_path = process
                .exe()
                .map(|p| p.to_string_lossy().to_string())
                .unwrap_or_default();

            let working_dir = process
                .cwd()
                .map(|p| p.to_string_lossy().to_string())
                .unwrap_or_default();

            let cmd_line = process.cmd().join(" ");

            let cpu = process.cpu_usage();
            let mem_bytes = process.memory();
            let mem_mb = mem_bytes / (1024 * 1024);

            debug!(
                "PID {}: CPU={:.1}%, Memory={}MB ({}bytes)",
                pid, cpu, mem_mb, mem_bytes
            );

            metrics.push(ProcessMetrics {
                pid,
                cpu_usage: cpu,
                memory_usage_mb: mem_mb,
                start_time,
                executable_path: exe_path,
                working_directory: working_dir,
                command_line: cmd_line,
            });
        } else {
            // Process not found - return empty metrics
            metrics.push(ProcessMetrics {
                pid,
                cpu_usage: 0.0,
                memory_usage_mb: 0,
                start_time: None,
                executable_path: String::new(),
                working_directory: String::new(),
                command_line: String::new(),
            });
        }
    }

    Ok(metrics)
}
