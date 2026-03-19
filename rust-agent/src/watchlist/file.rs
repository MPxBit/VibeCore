use std::path::PathBuf;
use anyhow::{Result, anyhow};
use tokio::fs;
use tracing::info;

const WATCHLIST_FILENAME: &str = ".portguardian-watchlist.json";
const DEFAULT_WATCHLIST: &[&str] = &["node"];

/// Get the watchlist file path
fn get_watchlist_path() -> Result<PathBuf> {
    dirs::home_dir()
        .map(|h| h.join(WATCHLIST_FILENAME))
        .ok_or_else(|| anyhow!("Could not determine home directory"))
}

/// Load the watchlist from disk
pub async fn get_watchlist() -> Result<Vec<String>> {
    let path = get_watchlist_path()?;

    if !path.exists() {
        // Return defaults and create file
        let defaults: Vec<String> = DEFAULT_WATCHLIST.iter().map(|s| s.to_string()).collect();
        save_watchlist(&defaults).await?;
        return Ok(defaults);
    }

    let content = fs::read_to_string(&path).await?;

    if content.trim().is_empty() {
        return Ok(DEFAULT_WATCHLIST.iter().map(|s| s.to_string()).collect());
    }

    let list: Vec<String> = serde_json::from_str(&content)?;
    Ok(list)
}

/// Save the watchlist to disk
async fn save_watchlist(items: &[String]) -> Result<()> {
    let path = get_watchlist_path()?;
    let content = serde_json::to_string_pretty(&items)?;
    fs::write(&path, content).await?;
    info!("Watchlist saved to {:?}", path);
    Ok(())
}

/// Set the entire watchlist
pub async fn set_watchlist(items: Vec<String>) -> Result<()> {
    // Normalize to lowercase
    let normalized: Vec<String> = items.into_iter().map(|s| s.to_lowercase()).collect();
    save_watchlist(&normalized).await
}

/// Add a process to the watchlist
pub async fn add_to_watchlist(process_name: &str) -> Result<()> {
    let mut list = get_watchlist().await?;
    let normalized = process_name.to_lowercase();

    if !list.contains(&normalized) {
        list.push(normalized);
        save_watchlist(&list).await?;
    }

    Ok(())
}

/// Remove a process from the watchlist
pub async fn remove_from_watchlist(process_name: &str) -> Result<()> {
    let mut list = get_watchlist().await?;
    let normalized = process_name.to_lowercase();

    let original_len = list.len();
    list.retain(|s| s != &normalized);

    if list.len() < original_len {
        save_watchlist(&list).await?;
    }

    Ok(())
}

/// Reset watchlist to defaults
pub async fn reset_watchlist() -> Result<()> {
    let defaults: Vec<String> = DEFAULT_WATCHLIST.iter().map(|s| s.to_string()).collect();
    save_watchlist(&defaults).await
}
