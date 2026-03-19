use std::collections::HashMap;
use std::path::PathBuf;
use anyhow::{Result, anyhow};
use tokio::fs;
use chrono::Utc;
use tracing::{info, warn, debug, error};

use crate::ipc::PortRegistration;
use crate::ports;

const REGISTRY_FILENAME: &str = ".dev-ports-registry.json";
const DEFAULT_START_PORT: u16 = 3000;
const MAX_PORT: u16 = 9999;

/// Get the registry file path
fn get_registry_path() -> Result<PathBuf> {
    let path = dirs::home_dir()
        .map(|h| h.join(REGISTRY_FILENAME))
        .ok_or_else(|| anyhow!("Could not determine home directory"))?;

    debug!("Registry path: {:?}", path);
    Ok(path)
}

/// Load the raw registry from disk (without active PID enrichment)
/// Public so ports module can use it without circular dependency
pub async fn load_registry_raw() -> Result<HashMap<String, PortRegistration>> {
    load_registry_from_disk().await
}

async fn load_registry_from_disk() -> Result<HashMap<String, PortRegistration>> {
    let path = get_registry_path()?;

    if !path.exists() {
        return Ok(HashMap::new());
    }

    let content = fs::read_to_string(&path).await?;

    if content.trim().is_empty() {
        return Ok(HashMap::new());
    }

    // Parse as raw JSON first to handle the file format
    let raw: serde_json::Value = serde_json::from_str(&content)
        .map_err(|e| {
            warn!("Failed to parse registry JSON: {}", e);
            anyhow!("Invalid registry file format")
        })?;

    let obj = raw.as_object().ok_or_else(|| anyhow!("Registry must be an object"))?;

    let mut registry = HashMap::new();

    for (project_name, value) in obj {
        // Parse the registration, adding the project name
        if let Ok(mut reg) = serde_json::from_value::<PortRegistration>(value.clone()) {
            reg.project_name = project_name.clone();
            registry.insert(project_name.clone(), reg);
        }
    }

    Ok(registry)
}

/// Load the registry from disk, enriched with active PIDs from currently running processes
pub async fn get_registry() -> Result<HashMap<String, PortRegistration>> {
    let mut registry = load_registry_from_disk().await?;

    // Get currently active ports to match PIDs (use raw port list to avoid circular dependency)
    if let Ok(active_ports) = ports::get_raw_port_list().await {
        // Build a map of port -> PID from active ports
        let port_to_pid: HashMap<u16, u32> = active_ports
            .iter()
            .filter(|p| p.pid > 0)
            .map(|p| (p.local_port, p.pid))
            .collect();

        // Update registry entries with active PIDs
        for reg in registry.values_mut() {
            if let Some(&pid) = port_to_pid.get(&reg.port) {
                reg.pid = Some(pid);
                reg.last_active = Some(Utc::now().to_rfc3339());
            } else {
                reg.pid = None;
            }
        }
    }

    Ok(registry)
}

/// Save the registry to disk
async fn save_registry(registry: &HashMap<String, PortRegistration>) -> Result<()> {
    let path = get_registry_path()?;

    // Convert to the file format (without project_name in each entry)
    let mut file_data = serde_json::Map::new();

    for (name, reg) in registry {
        let mut entry = serde_json::to_value(reg)?;
        if let Some(obj) = entry.as_object_mut() {
            obj.remove("projectName"); // Remove redundant field
        }
        file_data.insert(name.clone(), entry);
    }

    let content = serde_json::to_string_pretty(&file_data)?;
    fs::write(&path, content).await?;

    info!("Registry saved to {:?}", path);
    Ok(())
}

/// Register a port
pub async fn register_port(registration: PortRegistration) -> Result<()> {
    info!(
        "Registering port {} for project '{}'",
        registration.port, registration.project_name
    );
    debug!("Registration details: {:?}", registration);

    let mut registry = get_registry().await.map_err(|e| {
        error!("Failed to load registry: {}", e);
        e
    })?;

    // Validate port range (port is u16, so max is 65535 by definition)
    if registration.port < 1024 {
        let err = anyhow!("Port must be 1024 or greater");
        error!("{}", err);
        return Err(err);
    }

    // Validate project name
    if registration.project_name.trim().is_empty() {
        let err = anyhow!("Project name cannot be empty");
        error!("{}", err);
        return Err(err);
    }

    // Check for port conflicts (different project using same port)
    for (name, reg) in &registry {
        if reg.port == registration.port && name != &registration.project_name {
            let err = anyhow!(
                "Port {} is already registered to project '{}'",
                registration.port,
                name
            );
            error!("{}", err);
            return Err(err);
        }
    }

    registry.insert(registration.project_name.clone(), registration.clone());

    save_registry(&registry).await.map_err(|e| {
        error!("Failed to save registry: {}", e);
        e
    })?;

    info!(
        "Successfully registered port {} for project '{}'",
        registration.port, registration.project_name
    );

    Ok(())
}

/// Unregister a port by project name
pub async fn unregister_port(project_name: &str) -> Result<()> {
    let mut registry = get_registry().await?;

    if registry.remove(project_name).is_none() {
        return Err(anyhow!("Project '{}' not found in registry", project_name));
    }

    save_registry(&registry).await
}

/// Rename a project
pub async fn rename_project(old_name: &str, new_name: &str) -> Result<()> {
    let mut registry = get_registry().await?;

    if registry.contains_key(new_name) {
        return Err(anyhow!("Project '{}' already exists", new_name));
    }

    if let Some(mut reg) = registry.remove(old_name) {
        reg.project_name = new_name.to_string();
        registry.insert(new_name.to_string(), reg);
        save_registry(&registry).await
    } else {
        Err(anyhow!("Project '{}' not found", old_name))
    }
}

/// Update project path
pub async fn update_project_path(project_name: &str, path: &str) -> Result<()> {
    let mut registry = get_registry().await?;

    if let Some(reg) = registry.get_mut(project_name) {
        reg.path = Some(path.to_string());
        save_registry(&registry).await
    } else {
        Err(anyhow!("Project '{}' not found", project_name))
    }
}

/// Export registry to a file
pub async fn export_registry(file_path: &str) -> Result<()> {
    let registry = get_registry().await?;
    let content = serde_json::to_string_pretty(&registry)?;
    fs::write(file_path, content).await?;
    Ok(())
}

/// Import registry from a file
pub async fn import_registry(file_path: &str) -> Result<()> {
    let content = fs::read_to_string(file_path).await?;
    let imported: HashMap<String, PortRegistration> = serde_json::from_str(&content)?;

    // Merge with existing registry
    let mut registry = get_registry().await?;

    for (name, reg) in imported {
        registry.insert(name, reg);
    }

    save_registry(&registry).await
}

/// Cleanup stale entries (entries not used in 30+ days)
pub async fn cleanup_registry() -> Result<usize> {
    let mut registry = get_registry().await?;
    let now = Utc::now();
    let mut removed = 0;

    let to_remove: Vec<String> = registry
        .iter()
        .filter(|(_, reg)| {
            if let Some(last_active) = &reg.last_active {
                if let Ok(dt) = chrono::DateTime::parse_from_rfc3339(last_active) {
                    let age = now.signed_duration_since(dt);
                    return age.num_days() > 30 && reg.pid.is_none();
                }
            }
            false
        })
        .map(|(name, _)| name.clone())
        .collect();

    for name in to_remove {
        registry.remove(&name);
        removed += 1;
    }

    if removed > 0 {
        save_registry(&registry).await?;
    }

    Ok(removed)
}

/// Get next available port starting from 3000
pub async fn get_next_port() -> Result<u16> {
    let registry = get_registry().await?;
    let used_ports: std::collections::HashSet<u16> = registry.values().map(|r| r.port).collect();

    for port in DEFAULT_START_PORT..=MAX_PORT {
        if !used_ports.contains(&port) {
            // Also check if port is actually in use
            if !is_port_in_use(port).await {
                return Ok(port);
            }
        }
    }

    Err(anyhow!("No available ports in range {}-{}", DEFAULT_START_PORT, MAX_PORT))
}

/// Check if a port is currently in use
async fn is_port_in_use(port: u16) -> bool {
    use std::net::TcpListener;
    TcpListener::bind(format!("127.0.0.1:{}", port)).is_err()
}
