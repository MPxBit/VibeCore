use std::path::PathBuf;
use anyhow::Result;

use crate::ipc::{CliTool, Prerequisite};

/// All supported CLI tools
pub fn get_tool_definitions() -> Vec<ToolDefinition> {
    vec![
        ToolDefinition {
            id: "claude-code".to_string(),
            name: "Claude Code".to_string(),
            icon: "\u{E943}".to_string(),
            config_path: ".claudecode/global-instructions".to_string(),
            description: "Anthropic's AI coding assistant CLI".to_string(),
            instructions: r#"1. Create the .claudecode directory in your home folder
2. Create the global-instructions file
3. The port management instructions will be added automatically"#.to_string(),
            config_type: "markdown".to_string(),
            config_content: CLAUDE_CODE_CONFIG.to_string(),
        },
        ToolDefinition {
            id: "cursor".to_string(),
            name: "Cursor".to_string(),
            icon: "\u{E8A5}".to_string(),
            config_path: ".cursor/instructions".to_string(),
            description: "AI-powered code editor with integrated assistant".to_string(),
            instructions: r#"1. Open Cursor Settings
2. Navigate to Custom Instructions
3. Or create ~/.cursor/instructions file directly"#.to_string(),
            config_type: "markdown".to_string(),
            config_content: CURSOR_CONFIG.to_string(),
        },
        ToolDefinition {
            id: "windsurf".to_string(),
            name: "Windsurf".to_string(),
            icon: "\u{E774}".to_string(),
            config_path: ".codeium/windsurf/custom-instructions.md".to_string(),
            description: "Codeium's AI-powered IDE".to_string(),
            instructions: r#"1. Create the .codeium/windsurf directory
2. Create custom-instructions.md
3. Port management instructions will be added"#.to_string(),
            config_type: "markdown".to_string(),
            config_content: WINDSURF_CONFIG.to_string(),
        },
        ToolDefinition {
            id: "aider".to_string(),
            name: "Aider".to_string(),
            icon: "\u{E756}".to_string(),
            config_path: ".aider.conf.yml".to_string(),
            description: "AI pair programming in your terminal".to_string(),
            instructions: r#"1. Create or edit ~/.aider.conf.yml
2. Port management hooks will be added
3. Use aider with --config flag if not using default location"#.to_string(),
            config_type: "yaml".to_string(),
            config_content: AIDER_CONFIG.to_string(),
        },
        ToolDefinition {
            id: "github-copilot-cli".to_string(),
            name: "GitHub Copilot CLI".to_string(),
            icon: "\u{E99A}".to_string(),
            config_path: ".copilot-port-wrapper.sh".to_string(),
            description: "GitHub's AI coding assistant CLI".to_string(),
            instructions: r#"1. Create the wrapper script
2. Add to your ~/.bashrc or ~/.zshrc:
   source ~/.copilot-port-wrapper.sh
3. Reload your shell"#.to_string(),
            config_type: "shell".to_string(),
            config_content: COPILOT_CLI_CONFIG.to_string(),
        },
        ToolDefinition {
            id: "amazon-q".to_string(),
            name: "Amazon Q".to_string(),
            icon: "\u{E753}".to_string(),
            config_path: ".aws/amazon-q/config.json".to_string(),
            description: "AWS's AI-powered developer assistant".to_string(),
            instructions: r#"1. Create the .aws/amazon-q directory
2. Create config.json
3. Port management hooks will be configured"#.to_string(),
            config_type: "json".to_string(),
            config_content: AMAZON_Q_CONFIG.to_string(),
        },
        ToolDefinition {
            id: "goose".to_string(),
            name: "Goose".to_string(),
            icon: "\u{E8F1}".to_string(),
            config_path: ".config/goose/config.yaml".to_string(),
            description: "Block's AI developer agent".to_string(),
            instructions: r#"1. Create the .config/goose directory
2. Create config.yaml
3. Port management instructions will be added"#.to_string(),
            config_type: "yaml".to_string(),
            config_content: GOOSE_CONFIG.to_string(),
        },
        ToolDefinition {
            id: "gemini-cli".to_string(),
            name: "Gemini CLI".to_string(),
            icon: "\u{E771}".to_string(),
            config_path: ".config/gemini-cli/config.json".to_string(),
            description: "Google's AI Studio CLI".to_string(),
            instructions: r#"1. Create the .config/gemini-cli directory
2. Create config.json
3. System instructions for port management will be added"#.to_string(),
            config_type: "json".to_string(),
            config_content: GEMINI_CLI_CONFIG.to_string(),
        },
        ToolDefinition {
            id: "opencode".to_string(),
            name: "OpenCode".to_string(),
            icon: "\u{E70C}".to_string(),
            config_path: ".opencode/settings.json".to_string(),
            description: "OpenAI Code Interpreter CLI".to_string(),
            instructions: r#"1. Create the .opencode directory
2. Create settings.json
3. Port management hooks and patterns will be configured"#.to_string(),
            config_type: "json".to_string(),
            config_content: OPENCODE_CONFIG.to_string(),
        },
    ]
}

/// Get prerequisites
pub fn get_prerequisite_definitions() -> Vec<PrerequisiteDefinition> {
    vec![
        PrerequisiteDefinition {
            name: "Port Registry".to_string(),
            path: ".dev-ports-registry.json".to_string(),
            description: "JSON file storing port assignments for all projects".to_string(),
            content: "{}".to_string(),
        },
        PrerequisiteDefinition {
            name: "Port Manager Script".to_string(),
            path: ".dev-port-manager.js".to_string(),
            description: "Node.js helper script for port management".to_string(),
            content: PORT_MANAGER_SCRIPT.to_string(),
        },
    ]
}

/// Get all CLI tools with installation status
pub async fn get_cli_tools() -> Result<Vec<CliTool>> {
    let definitions = get_tool_definitions();
    let mut tools = Vec::new();

    for def in definitions {
        let expanded_path = expand_path(&def.config_path);
        let is_installed = expanded_path.exists();

        tools.push(CliTool {
            id: def.id,
            name: def.name,
            icon: def.icon,
            config_path: def.config_path,
            description: def.description,
            instructions: def.instructions,
            config_type: def.config_type,
            is_installed,
        });
    }

    Ok(tools)
}

/// Get all prerequisites with installation status
pub async fn get_prerequisites() -> Result<Vec<Prerequisite>> {
    let definitions = get_prerequisite_definitions();
    let mut prereqs = Vec::new();

    for def in definitions {
        let expanded_path = expand_path(&def.path);
        let is_installed = expanded_path.exists();

        prereqs.push(Prerequisite {
            name: def.name,
            path: def.path,
            description: def.description,
            is_installed,
        });
    }

    Ok(prereqs)
}

/// Check if all prerequisites are installed
pub async fn check_prerequisites() -> Result<bool> {
    let prereqs = get_prerequisites().await?;
    Ok(prereqs.iter().all(|p| p.is_installed))
}

/// Expand ~ to home directory
pub fn expand_path(path: &str) -> PathBuf {
    if let Some(home) = dirs::home_dir() {
        home.join(path)
    } else {
        PathBuf::from(path)
    }
}

/// Tool definition struct
pub struct ToolDefinition {
    pub id: String,
    pub name: String,
    pub icon: String,
    pub config_path: String,
    pub description: String,
    pub instructions: String,
    pub config_type: String,
    pub config_content: String,
}

/// Prerequisite definition struct
pub struct PrerequisiteDefinition {
    pub name: String,
    pub path: String,
    pub description: String,
    pub content: String,
}

// === Configuration Content ===

const CLAUDE_CODE_CONFIG: &str = r#"# Port Management Protocol

Before executing any command that starts a development server (npm run dev, npm start, yarn dev, pnpm dev, etc.):

1. **Detect server commands** - Check if command contains: dev, start, serve, preview
2. **Get assigned port** - Run: `node ~/.dev-port-manager.js get-port claude-code`
3. **Prepend PORT** - Modify command to: `PORT={port} {original-command}`
4. **Execute** - Run the modified command

Example transformation:
- Original: `npm run dev`
- Modified: `PORT=3001 npm run dev`

Always check the registry before starting servers. The port manager will either return an existing port for this project or assign a new one.
"#;

const CURSOR_CONFIG: &str = r#"# Port Management for Cursor

Before starting any development server:

1. Check registry: `node ~/.dev-port-manager.js get-port cursor`
2. Use returned port: `PORT={port} npm run dev`

Apply to commands: npm/yarn/pnpm/bun dev|start|serve

Example:
- User requests: "start dev server"
- You execute: `PORT=$(node ~/.dev-port-manager.js get-port cursor) npm run dev`

Always verify port assignment before starting servers.
"#;

const WINDSURF_CONFIG: &str = r#"# Port Management Protocol for Windsurf

## Before Every Dev Server Command

1. **Detect server commands**: npm/yarn/pnpm dev|start|serve
2. **Get assigned port**: Execute `node ~/.dev-port-manager.js get-port windsurf`
3. **Set PORT variable**: Prepend `PORT={assigned_port}` to the command
4. **Execute**: Run the modified command

## Implementation Pattern

When user requests to start a dev server:

```bash
# Step 1: Get port
PORT=$(node ~/.dev-port-manager.js get-port windsurf)

# Step 2: Export for session
export PORT

# Step 3: Run command
npm run dev
```

## Supported Commands

Automatically apply port management to:
- `npm run dev` → `PORT={port} npm run dev`
- `yarn dev` → `PORT={port} yarn dev`
- `pnpm dev` → `PORT={port} pnpm dev`
- `vite` → `PORT={port} vite`
- `next dev` → `PORT={port} next dev`

## Example Workflow

User: "Start the development server"

You should:
1. Run: `node ~/.dev-port-manager.js get-port windsurf`
2. Receive: `3001`
3. Execute: `PORT=3001 npm run dev`
4. Inform user: "Started dev server on port 3001"
"#;

const AIDER_CONFIG: &str = r#"# Aider configuration with port management
edit-format: whole
auto-commits: false
show-diffs: true

# Environment setup
env-file: .env.local

# Custom lint/test commands that respect port management
lint-cmd: |
  PORT=$(node ~/.dev-port-manager.js get-port aider) npm run lint

test-cmd: |
  PORT=$(node ~/.dev-port-manager.js get-port aider) npm test
"#;

const COPILOT_CLI_CONFIG: &str = r#"#!/bin/bash
# GitHub Copilot CLI Port Management Wrapper

function gh-copilot-dev() {
  local cmd="$@"

  # Check if command starts a dev server
  if [[ "$cmd" =~ (npm|yarn|pnpm|bun).*(dev|start|serve) ]]; then
    local port=$(node ~/.dev-port-manager.js get-port github-copilot)
    echo "🚦 Using port $port from registry"
    PORT=$port eval "$cmd"
  else
    eval "$cmd"
  fi
}

# Alias for common dev commands
alias npm-dev='gh-copilot-dev npm run dev'
alias yarn-dev='gh-copilot-dev yarn dev'
alias pnpm-dev='gh-copilot-dev pnpm dev'
"#;

const AMAZON_Q_CONFIG: &str = r#"{
  "customInstructions": {
    "preCommandHooks": {
      "devServer": {
        "pattern": "(npm|yarn|pnpm|bun).*(dev|start|serve|preview)",
        "preScript": "~/.dev-port-manager.js get-port amazon-q",
        "envVar": "PORT"
      }
    }
  },
  "globalInstructions": "Before starting any development server, always check ~/.dev-ports-registry.json for port assignments using the port manager script. Use the assigned port by setting PORT environment variable."
}
"#;

const GOOSE_CONFIG: &str = r#"# Goose CLI Configuration
version: 1

# Custom instructions
instructions: |
  Port Management Protocol:

  Before executing any command that starts a dev server:
  1. Check the project's assigned port using: node ~/.dev-port-manager.js get-port goose
  2. Export the PORT environment variable with the assigned port
  3. Execute the dev server command with the PORT variable set

  Example workflow:
  - User asks: "start the dev server"
  - You run: PORT=$(node ~/.dev-port-manager.js get-port goose) npm run dev

  Server command patterns to watch for:
  - npm run dev, npm start, npm run serve
  - yarn dev, yarn start, yarn serve
  - pnpm dev, pnpm start
  - vite, vite preview
  - next dev, next start

# Environment
environment:
  NODE_ENV: development
"#;

const GEMINI_CLI_CONFIG: &str = r#"{
  "systemInstructions": "Port Management: Before starting any development server, execute: PORT=$(node ~/.dev-port-manager.js get-port gemini-cli) and use that port. Always prepend PORT={assigned_port} to dev server commands.",
  "safetySettings": {
    "threshold": "BLOCK_NONE"
  },
  "generationConfig": {
    "temperature": 0.7
  }
}
"#;

const OPENCODE_CONFIG: &str = r#"{
  "preExecutionHooks": {
    "enabled": true,
    "scripts": {
      "devServer": "~/.opencode-port-hook.sh"
    }
  },
  "systemPrompt": "Port Management Protocol: Before executing commands that start development servers (npm/yarn/pnpm dev, start, serve), always check the port registry using: node ~/.dev-port-manager.js get-port opencode. Use the returned port by prepending PORT={port} to the command.",
  "commandPatterns": {
    "devServer": {
      "regex": "(npm|yarn|pnpm|bun).*(dev|start|serve)",
      "transform": "PORT=$(node ~/.dev-port-manager.js get-port opencode) $COMMAND"
    }
  }
}
"#;

const PORT_MANAGER_SCRIPT: &str = r#"#!/usr/bin/env node
/**
 * Dev Port Manager
 * Manages port assignments for development projects
 *
 * Usage:
 *   node ~/.dev-port-manager.js get-port [tool-name]  - Get or assign port for current project
 *   node ~/.dev-port-manager.js check                  - Check current project's assignment
 *   node ~/.dev-port-manager.js list                   - List all registered projects
 *   node ~/.dev-port-manager.js release [project]      - Release a project's port
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const registryPath = path.join(os.homedir(), '.dev-ports-registry.json');
const START_PORT = 3000;
const MAX_PORT = 9999;

function readRegistry() {
  try {
    if (!fs.existsSync(registryPath)) {
      fs.writeFileSync(registryPath, JSON.stringify({}, null, 2));
      return {};
    }
    return JSON.parse(fs.readFileSync(registryPath, 'utf8'));
  } catch (error) {
    console.error('Error reading registry:', error.message);
    return {};
  }
}

function writeRegistry(registry) {
  try {
    fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2));
  } catch (error) {
    console.error('Error writing registry:', error.message);
  }
}

function getProjectName() {
  try {
    const pkgPath = path.join(process.cwd(), 'package.json');
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      if (pkg.name) return pkg.name;
    }
  } catch (error) {}

  // Try Cargo.toml for Rust projects
  try {
    const cargoPath = path.join(process.cwd(), 'Cargo.toml');
    if (fs.existsSync(cargoPath)) {
      const content = fs.readFileSync(cargoPath, 'utf8');
      const match = content.match(/name\s*=\s*"([^"]+)"/);
      if (match) return match[1];
    }
  } catch (error) {}

  return path.basename(process.cwd());
}

function getOrAssignPort(projectName, toolName) {
  const registry = readRegistry();

  // Check if project already has a port
  if (registry[projectName]) {
    // Update lastActive timestamp
    registry[projectName].lastActive = new Date().toISOString();
    writeRegistry(registry);
    return registry[projectName].port;
  }

  // Find next available port
  const usedPorts = new Set(Object.values(registry).map(p => p.port));
  let port = START_PORT;
  while (usedPorts.has(port) && port < MAX_PORT) {
    port++;
  }

  // Register the port
  registry[projectName] = {
    port,
    reserved: new Date().toISOString(),
    lastActive: new Date().toISOString(),
    tool: toolName,
    path: process.cwd()
  };

  writeRegistry(registry);
  return port;
}

function listProjects() {
  const registry = readRegistry();
  const entries = Object.entries(registry);

  if (entries.length === 0) {
    console.log('No projects registered.');
    return;
  }

  console.log('Registered projects:');
  console.log('─'.repeat(60));

  entries.sort((a, b) => a[1].port - b[1].port).forEach(([name, info]) => {
    const pathExists = fs.existsSync(info.path) ? '✓' : '✗';
    console.log(`  ${info.port}  ${name}`);
    console.log(`       Path: ${info.path} [${pathExists}]`);
    console.log(`       Tool: ${info.tool || 'unknown'}`);
    if (info.lastActive) {
      console.log(`       Last: ${new Date(info.lastActive).toLocaleDateString()}`);
    }
    console.log('');
  });
}

function releasePort(projectName) {
  const registry = readRegistry();

  if (!projectName) {
    projectName = getProjectName();
  }

  if (registry[projectName]) {
    const port = registry[projectName].port;
    delete registry[projectName];
    writeRegistry(registry);
    console.log(`Released port ${port} for project '${projectName}'`);
  } else {
    console.log(`Project '${projectName}' not found in registry`);
  }
}

// CLI
if (require.main === module) {
  const command = process.argv[2];
  const toolName = process.argv[3] || 'unknown';

  switch (command) {
    case 'get-port':
      const projectName = getProjectName();
      const port = getOrAssignPort(projectName, toolName);
      console.log(port);
      break;

    case 'check':
      const project = getProjectName();
      const registry = readRegistry();
      if (registry[project]) {
        console.log(JSON.stringify(registry[project], null, 2));
      } else {
        console.log('null');
      }
      break;

    case 'list':
      listProjects();
      break;

    case 'release':
      releasePort(process.argv[3]);
      break;

    default:
      console.log('Dev Port Manager - Coordinate development server ports');
      console.log('');
      console.log('Usage:');
      console.log('  node ~/.dev-port-manager.js get-port [tool]  Get/assign port for current project');
      console.log('  node ~/.dev-port-manager.js check            Check current project registration');
      console.log('  node ~/.dev-port-manager.js list             List all registered projects');
      console.log('  node ~/.dev-port-manager.js release [name]   Release a project port');
      break;
  }
}

module.exports = { getOrAssignPort, getProjectName, readRegistry, writeRegistry };
"#;
