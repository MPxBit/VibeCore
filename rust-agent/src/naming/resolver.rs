use std::path::{Path, PathBuf};
use anyhow::Result;
use tokio::fs;

use crate::registry;

/// Project indicator files (in priority order)
const PROJECT_INDICATORS: &[&str] = &[
    "package.json",      // Node.js
    "Cargo.toml",        // Rust
    "go.mod",            // Go
    "pyproject.toml",    // Python (modern)
    "setup.py",          // Python (legacy)
    "requirements.txt",  // Python
    "pom.xml",           // Java Maven
    "build.gradle",      // Java Gradle
    "composer.json",     // PHP
    "Gemfile",           // Ruby
    "mix.exs",           // Elixir
    "pubspec.yaml",      // Dart/Flutter
];

/// Generic directory names to skip
const SKIP_DIRECTORIES: &[&str] = &[
    "node_modules",
    "dist",
    "build",
    "target",
    "bin",
    "obj",
    ".git",
    ".vscode",
    "system32",
    "windows",
    "program files",
    "appdata",
    "temp",
    "tmp",
];

/// Maximum directory depth to walk up
const MAX_DEPTH: usize = 10;

/// Get display name for a process
pub async fn get_display_name(
    executable_path: &str,
    pid: u32,
    port: Option<u16>,
) -> Result<String> {
    // 1. Check registry first
    if let Some(port) = port {
        if let Ok(registry) = registry::get_registry().await {
            if let Some(reg) = registry.values().find(|r| r.port == port) {
                return Ok(reg.project_name.clone());
            }
        }
    }

    // 2. Try to find project name from executable path directory
    if !executable_path.is_empty() {
        if let Some(name) = find_project_name(executable_path).await {
            return Ok(name);
        }
    }

    // 3. Try to get working directory from process and find project there
    if let Some(name) = find_project_name_from_pid(pid).await {
        return Ok(name);
    }

    // 4. Fall back to executable name (without extension)
    let exe_name = Path::new(executable_path)
        .file_stem()
        .map(|s| s.to_string_lossy().to_string())
        .filter(|s| !s.is_empty() && s != "node" && s != "python" && s != "ruby" && s != "java")
        .unwrap_or_else(|| format!("PID {}", pid));

    Ok(exe_name)
}

/// Try to find project name by getting process info directly
async fn find_project_name_from_pid(pid: u32) -> Option<String> {
    use sysinfo::{System, Pid, ProcessRefreshKind};

    let mut sys = System::new();
    sys.refresh_processes_specifics(ProcessRefreshKind::new());

    let process = sys.process(Pid::from_u32(pid))?;

    // Try working directory first
    if let Some(cwd) = process.cwd() {
        let cwd_str = cwd.to_string_lossy().to_string();
        if !cwd_str.is_empty() {
            if let Some(name) = find_project_name(&cwd_str).await {
                return Some(name);
            }
        }
    }

    // Try command line arguments - look for paths
    let cmd = process.cmd();
    for arg in cmd.iter().skip(1) {
        // Skip flags
        if arg.starts_with('-') {
            continue;
        }
        // Check if it looks like a path
        let path = Path::new(arg);
        if path.is_absolute() || arg.contains('/') || arg.contains('\\') {
            if let Some(name) = find_project_name(arg).await {
                return Some(name);
            }
        }
    }

    None
}

/// Walk up directory tree to find project name
async fn find_project_name(start_path: &str) -> Option<String> {
    let mut current = PathBuf::from(start_path);

    // Normalize path separators for Windows
    let start_path_normalized = start_path.replace('\\', "/");
    if start_path_normalized != start_path {
        current = PathBuf::from(&start_path_normalized);
    }

    // If path has a file extension, start from parent directory
    if current.extension().is_some() {
        current = current.parent()?.to_path_buf();
    }

    // Try metadata check to determine if it's a file
    if let Ok(metadata) = fs::metadata(&current).await {
        if metadata.is_file() {
            current = current.parent()?.to_path_buf();
        }
    }

    for _ in 0..MAX_DEPTH {
        // Skip generic directories
        if let Some(dir_name) = current.file_name() {
            let name_lower = dir_name.to_string_lossy().to_lowercase();
            if SKIP_DIRECTORIES.iter().any(|&skip| name_lower.contains(skip)) {
                current = current.parent()?.to_path_buf();
                continue;
            }
        }

        // Look for project indicators
        for indicator in PROJECT_INDICATORS {
            let indicator_path = current.join(indicator);
            // Use async metadata check
            if fs::metadata(&indicator_path).await.is_ok() {
                // Try to extract name from indicator file
                if let Some(name) = extract_name_from_indicator(&indicator_path).await {
                    return Some(name);
                }

                // Fall back to directory name
                if let Some(dir_name) = current.file_name() {
                    let name = dir_name.to_string_lossy().to_string();
                    if !is_generic_name(&name) {
                        return Some(name);
                    }
                }
            }
        }

        // Move up
        current = current.parent()?.to_path_buf();
    }

    None
}

/// Extract project name from indicator file
async fn extract_name_from_indicator(path: &Path) -> Option<String> {
    let filename = path.file_name()?.to_string_lossy();

    match filename.as_ref() {
        "package.json" => extract_from_package_json(path).await,
        "Cargo.toml" => extract_from_cargo_toml(path).await,
        "pyproject.toml" => extract_from_pyproject(path).await,
        "composer.json" => extract_from_composer_json(path).await,
        "go.mod" => extract_from_go_mod(path).await,
        _ => None,
    }
}

async fn extract_from_package_json(path: &Path) -> Option<String> {
    let content = fs::read_to_string(path).await.ok()?;
    let json: serde_json::Value = serde_json::from_str(&content).ok()?;
    json.get("name")?.as_str().map(|s| s.to_string())
}

async fn extract_from_cargo_toml(path: &Path) -> Option<String> {
    let content = fs::read_to_string(path).await.ok()?;

    // Simple TOML parsing for [package] name
    for line in content.lines() {
        let line = line.trim();
        if line.starts_with("name") && line.contains('=') {
            let value = line.split('=').nth(1)?.trim();
            let name = value.trim_matches('"').trim_matches('\'');
            if !name.is_empty() {
                return Some(name.to_string());
            }
        }
    }

    None
}

async fn extract_from_pyproject(path: &Path) -> Option<String> {
    let content = fs::read_to_string(path).await.ok()?;

    // Look for name in [project] or [tool.poetry]
    let mut in_project = false;
    for line in content.lines() {
        let line = line.trim();

        if line == "[project]" || line == "[tool.poetry]" {
            in_project = true;
            continue;
        }

        if line.starts_with('[') {
            in_project = false;
        }

        if in_project && line.starts_with("name") && line.contains('=') {
            let value = line.split('=').nth(1)?.trim();
            let name = value.trim_matches('"').trim_matches('\'');
            if !name.is_empty() {
                return Some(name.to_string());
            }
        }
    }

    None
}

async fn extract_from_composer_json(path: &Path) -> Option<String> {
    let content = fs::read_to_string(path).await.ok()?;
    let json: serde_json::Value = serde_json::from_str(&content).ok()?;

    // Composer names are usually "vendor/package"
    let name = json.get("name")?.as_str()?;
    let package_name = name.split('/').last().unwrap_or(name);
    Some(package_name.to_string())
}

async fn extract_from_go_mod(path: &Path) -> Option<String> {
    let content = fs::read_to_string(path).await.ok()?;

    // First line is usually: module github.com/user/project
    let first_line = content.lines().next()?;
    if first_line.starts_with("module") {
        let module_path = first_line.strip_prefix("module")?.trim();
        let project_name = module_path.split('/').last()?;
        return Some(project_name.to_string());
    }

    None
}

fn is_generic_name(name: &str) -> bool {
    let lower = name.to_lowercase();
    SKIP_DIRECTORIES.iter().any(|&skip| lower.contains(skip))
        || lower == "src"
        || lower == "app"
        || lower == "lib"
}

/// AI Tool indicator files/directories mapping
const TOOL_INDICATORS: &[(&str, &str)] = &[
    (".claude", "claude-code"),
    ("CLAUDE.md", "claude-code"),
    (".cursor", "cursor"),
    (".windsurf", "windsurf"),
    (".aider.conf.yml", "aider"),
    (".aider", "aider"),
    (".github/copilot", "github-copilot-cli"),
    (".amazonq", "amazon-q"),
    (".goose", "goose"),
    (".gemini", "gemini-cli"),
];

/// Detect AI coding tools configured in a directory
pub async fn detect_tools(path: &str) -> Result<crate::ipc::DetectedToolsResponse> {
    let dir_path = Path::new(path);
    let mut detected_tools = Vec::new();

    // Check for each tool indicator
    for (indicator, tool_id) in TOOL_INDICATORS {
        let indicator_path = dir_path.join(indicator);
        if fs::metadata(&indicator_path).await.is_ok() {
            if !detected_tools.contains(&tool_id.to_string()) {
                detected_tools.push(tool_id.to_string());
            }
        }
    }

    // Get project name from directory
    let project_name = if let Some(name) = find_project_name(path).await {
        name
    } else {
        // Fallback to directory name
        dir_path
            .file_name()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_else(|| "Unnamed Project".to_string())
    };

    Ok(crate::ipc::DetectedToolsResponse {
        detected_tools,
        project_name,
    })
}
