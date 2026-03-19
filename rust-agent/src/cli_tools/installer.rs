use anyhow::{Result, anyhow};
use tokio::fs;
use tracing::info;

use super::tools::{expand_path, get_tool_definitions, get_prerequisite_definitions};

/// Install a single prerequisite
pub async fn install_prerequisite(name: &str) -> Result<()> {
    let definitions = get_prerequisite_definitions();
    let def = definitions
        .iter()
        .find(|d| d.name == name)
        .ok_or_else(|| anyhow!("Prerequisite '{}' not found", name))?;

    let path = expand_path(&def.path);

    // Create parent directories
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).await?;
    }

    // Write content
    fs::write(&path, &def.content).await?;

    // Make executable if it's a script
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        if def.path.ends_with(".js") || def.path.ends_with(".sh") {
            let mut perms = fs::metadata(&path).await?.permissions();
            perms.set_mode(0o755);
            fs::set_permissions(&path, perms).await?;
        }
    }

    info!("Installed prerequisite '{}' at {:?}", name, path);
    Ok(())
}

/// Install all prerequisites
pub async fn install_all_prerequisites() -> Result<()> {
    let definitions = get_prerequisite_definitions();

    for def in definitions {
        let path = expand_path(&def.path);

        if !path.exists() {
            install_prerequisite(&def.name).await?;
        }
    }

    Ok(())
}

/// Install tool configuration
pub async fn install_tool_config(tool_id: &str) -> Result<()> {
    let definitions = get_tool_definitions();
    let def = definitions
        .iter()
        .find(|d| d.id == tool_id)
        .ok_or_else(|| anyhow!("Tool '{}' not found", tool_id))?;

    let path = expand_path(&def.config_path);

    // Create parent directories
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).await?;
    }

    // Backup existing file if present
    if path.exists() {
        let backup_path = path.with_extension("bak");
        fs::copy(&path, &backup_path).await?;
        info!("Backed up existing config to {:?}", backup_path);
    }

    // Write new content
    fs::write(&path, &def.config_content).await?;

    // Make executable if it's a shell script
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        if def.config_type == "shell" {
            let mut perms = fs::metadata(&path).await?.permissions();
            perms.set_mode(0o755);
            fs::set_permissions(&path, perms).await?;
        }
    }

    info!("Installed config for '{}' at {:?}", def.name, path);
    Ok(())
}
