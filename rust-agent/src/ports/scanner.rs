use std::collections::HashMap;
use anyhow::Result;
use sysinfo::{System, Pid, ProcessRefreshKind};

use crate::ipc::*;
use crate::registry;
use crate::process;
use crate::naming;

/// Get raw port info without registry enrichment (used by registry module to avoid circular dep)
pub async fn get_raw_port_list() -> Result<Vec<PortInfo>> {
    get_raw_ports().await
}

/// Get all open ports on the system
pub async fn get_all_ports(_include_metrics: bool) -> Result<Vec<PortInfo>> {
    let raw_ports = get_raw_ports().await?;
    let registry = registry::load_registry_raw().await.unwrap_or_default();

    let ports: Vec<PortInfo> = raw_ports
        .into_iter()
        .map(|mut port| {
            // Apply registration status
            port.status = determine_status(&port, &registry);
            if let Some(reg) = registry.values().find(|r| r.port == port.local_port) {
                port.registration = Some(reg.clone());
            }
            port
        })
        .collect();

    Ok(ports)
}

/// Get ports grouped by process, split into watched and other
pub async fn get_grouped_ports(watchlist: &[String]) -> Result<GroupedPortsResponse> {
    let ports = get_all_ports(true).await?;

    // Group by (process_name, pid)
    let mut process_map: HashMap<(String, u32), Vec<PortInfo>> = HashMap::new();

    for port in ports {
        let key = (port.process_name.clone(), port.pid);
        process_map.entry(key).or_default().push(port);
    }

    // Get metrics for all PIDs
    let pids: Vec<u32> = process_map.keys().map(|(_, pid)| *pid).collect();
    let metrics_map = get_metrics_map(&pids).await;

    let mut watched = Vec::new();
    let mut other = Vec::new();

    for ((process_name, pid), ports) in process_map {
        let is_watched = watchlist
            .iter()
            .any(|w| process_name.to_lowercase().contains(&w.to_lowercase()));

        let metrics = metrics_map.get(&pid).cloned().unwrap_or_default();

        // Group ports by port number
        let grouped_ports = group_ports_by_number(&ports);

        // Get display name
        let display_name = naming::get_display_name(
            &metrics.executable_path,
            pid,
            ports.first().map(|p| p.local_port),
        )
        .await
        .unwrap_or_else(|_| process_name.clone());

        let process_group = ProcessGroup {
            process_name: process_name.clone(),
            pid,
            ports,
            grouped_ports,
            cpu_usage: metrics.cpu_usage,
            memory_usage_mb: metrics.memory_usage_mb,
            start_time: metrics.start_time,
            executable_path: metrics.executable_path,
            display_name,
            working_directory: metrics.working_directory,
            command_line: metrics.command_line,
        };

        if is_watched {
            watched.push(process_group);
        } else {
            other.push(process_group);
        }
    }

    // Sort by process name
    watched.sort_by(|a, b| a.process_name.cmp(&b.process_name));
    other.sort_by(|a, b| a.process_name.cmp(&b.process_name));

    Ok(GroupedPortsResponse { watched, other })
}

/// Group ports by port number
fn group_ports_by_number(ports: &[PortInfo]) -> Vec<PortGroup> {
    let mut port_map: HashMap<(u16, Protocol), Vec<PortInfo>> = HashMap::new();

    for port in ports {
        let key = (port.local_port, port.protocol.clone());
        port_map.entry(key).or_default().push(port.clone());
    }

    port_map
        .into_iter()
        .map(|((local_port, protocol), bindings)| {
            let first = bindings.first().unwrap();
            PortGroup {
                local_port,
                protocol,
                primary_state: first.state.clone(),
                pid: first.pid,
                process_name: first.process_name.clone(),
                bindings,
            }
        })
        .collect()
}

/// Determine port status based on registry
fn determine_status(port: &PortInfo, registry: &HashMap<String, PortRegistration>) -> PortStatus {
    let is_registered = registry.values().any(|r| r.port == port.local_port);
    let is_dev_port = port.local_port >= 3000 && port.local_port <= 9999;

    if is_registered {
        PortStatus::Active
    } else if is_dev_port {
        PortStatus::Conflict
    } else {
        PortStatus::Unknown
    }
}

/// Get metrics for multiple PIDs as a map
async fn get_metrics_map(pids: &[u32]) -> HashMap<u32, ProcessMetrics> {
    let metrics = process::get_metrics(pids).await.unwrap_or_default();
    metrics.into_iter().map(|m| (m.pid, m)).collect()
}

#[derive(Default)]
struct DefaultMetrics;

impl From<DefaultMetrics> for ProcessMetrics {
    fn from(_: DefaultMetrics) -> Self {
        ProcessMetrics {
            pid: 0,
            cpu_usage: 0.0,
            memory_usage_mb: 0,
            start_time: None,
            executable_path: String::new(),
            working_directory: String::new(),
            command_line: String::new(),
        }
    }
}

// Platform-specific port scanning

#[cfg(target_os = "windows")]
async fn get_raw_ports() -> Result<Vec<PortInfo>> {
    use std::process::Command;

    let output = Command::new("netstat")
        .args(["-ano"])
        .output()?;

    let stdout = String::from_utf8_lossy(&output.stdout);
    parse_netstat_output(&stdout).await
}

#[cfg(target_os = "macos")]
async fn get_raw_ports() -> Result<Vec<PortInfo>> {
    use std::process::Command;

    // Use lsof on macOS
    let output = Command::new("lsof")
        .args(["-iTCP", "-iUDP", "-P", "-n"])
        .output()?;

    let stdout = String::from_utf8_lossy(&output.stdout);
    parse_lsof_output(&stdout).await
}

#[cfg(target_os = "linux")]
async fn get_raw_ports() -> Result<Vec<PortInfo>> {
    use std::process::Command;

    // Use ss on Linux (faster than netstat)
    let output = Command::new("ss")
        .args(["-tulnp"])
        .output()?;

    let stdout = String::from_utf8_lossy(&output.stdout);
    parse_ss_output(&stdout).await
}

#[cfg(target_os = "windows")]
async fn parse_netstat_output(output: &str) -> Result<Vec<PortInfo>> {
    let mut ports = Vec::new();
    let mut sys = System::new();
    sys.refresh_processes_specifics(ProcessRefreshKind::new());

    for line in output.lines().skip(4) {
        // Skip header lines
        let parts: Vec<&str> = line.split_whitespace().collect();
        if parts.len() < 5 {
            continue;
        }

        let protocol = match parts[0].to_uppercase().as_str() {
            "TCP" => Protocol::Tcp,
            "UDP" => Protocol::Udp,
            _ => continue,
        };

        // Parse local address
        let local_parts: Vec<&str> = parts[1].rsplitn(2, ':').collect();
        if local_parts.len() != 2 {
            continue;
        }
        let local_port: u16 = match local_parts[0].parse() {
            Ok(p) => p,
            Err(_) => continue,
        };
        let local_address = local_parts[1].to_string();

        // Parse foreign address
        let foreign_parts: Vec<&str> = parts[2].rsplitn(2, ':').collect();
        let foreign_port: u16 = foreign_parts[0].parse().unwrap_or(0);
        let foreign_address = foreign_parts.get(1).unwrap_or(&"*").to_string();

        // State and PID
        let (state, pid_str) = if protocol == Protocol::Tcp {
            (parts.get(3).unwrap_or(&"").to_string(), parts.get(4).unwrap_or(&"0"))
        } else {
            ("".to_string(), parts.get(3).unwrap_or(&"0"))
        };

        let pid: u32 = pid_str.parse().unwrap_or(0);

        // Get process name
        let process_name = sys
            .process(Pid::from_u32(pid))
            .map(|p| p.name().to_string())
            .unwrap_or_else(|| get_system_process_name(pid));

        ports.push(PortInfo {
            protocol,
            local_address,
            local_port,
            foreign_address,
            foreign_port,
            state,
            pid,
            process_name,
            status: PortStatus::Unknown,
            registration: None,
        });
    }

    Ok(ports)
}

#[cfg(target_os = "macos")]
async fn parse_lsof_output(output: &str) -> Result<Vec<PortInfo>> {
    let mut ports = Vec::new();

    for line in output.lines().skip(1) {
        // Skip header
        let parts: Vec<&str> = line.split_whitespace().collect();
        if parts.len() < 9 {
            continue;
        }

        let process_name = parts[0].to_string();
        let pid: u32 = parts[1].parse().unwrap_or(0);

        let proto_str = parts[7];
        let protocol = if proto_str.contains("TCP") {
            Protocol::Tcp
        } else if proto_str.contains("UDP") {
            Protocol::Udp
        } else {
            continue;
        };

        // Parse name field (address:port)
        let name_field = parts[8];
        let addr_parts: Vec<&str> = name_field.rsplitn(2, ':').collect();
        if addr_parts.len() != 2 {
            continue;
        }

        let local_port: u16 = addr_parts[0]
            .split_once("->")
            .map(|(p, _)| p)
            .unwrap_or(addr_parts[0])
            .parse()
            .unwrap_or(0);
        let local_address = addr_parts[1].to_string();

        // State
        let state = parts.get(9).unwrap_or(&"").to_string();

        ports.push(PortInfo {
            protocol,
            local_address,
            local_port,
            foreign_address: "*".to_string(),
            foreign_port: 0,
            state,
            pid,
            process_name,
            status: PortStatus::Unknown,
            registration: None,
        });
    }

    Ok(ports)
}

#[cfg(target_os = "linux")]
async fn parse_ss_output(output: &str) -> Result<Vec<PortInfo>> {
    let mut ports = Vec::new();
    let mut sys = System::new();
    sys.refresh_processes_specifics(ProcessRefreshKind::new());

    for line in output.lines().skip(1) {
        // Skip header
        let parts: Vec<&str> = line.split_whitespace().collect();
        if parts.len() < 5 {
            continue;
        }

        let protocol = match parts[0].to_lowercase().as_str() {
            "tcp" => Protocol::Tcp,
            "udp" => Protocol::Udp,
            _ => continue,
        };

        let state = parts[1].to_string();

        // Parse local address (4th column)
        let local_full = parts[4];
        let addr_parts: Vec<&str> = local_full.rsplitn(2, ':').collect();
        if addr_parts.len() != 2 {
            continue;
        }
        let local_port: u16 = addr_parts[0].parse().unwrap_or(0);
        let local_address = addr_parts[1].to_string();

        // Parse process info from last column
        let proc_info = parts.last().unwrap_or(&"");
        let pid: u32 = proc_info
            .split("pid=")
            .nth(1)
            .and_then(|s| s.split(',').next())
            .and_then(|s| s.parse().ok())
            .unwrap_or(0);

        let process_name = sys
            .process(Pid::from_u32(pid))
            .map(|p| p.name().to_string())
            .unwrap_or_else(|| "unknown".to_string());

        ports.push(PortInfo {
            protocol,
            local_address,
            local_port,
            foreign_address: "*".to_string(),
            foreign_port: 0,
            state,
            pid,
            process_name,
            status: PortStatus::Unknown,
            registration: None,
        });
    }

    Ok(ports)
}

fn get_system_process_name(pid: u32) -> String {
    match pid {
        0 => "System Idle Process".to_string(),
        4 => "System".to_string(),
        _ => "Unknown".to_string(),
    }
}
