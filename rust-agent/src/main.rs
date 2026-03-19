mod ipc;
mod platform;
mod ports;
mod process;
mod registry;
mod watchlist;
mod naming;
mod cli_tools;

use std::io::{self, BufRead, Write};
use tracing::{info, error, Level};
use tracing_subscriber::FmtSubscriber;

use crate::ipc::{IpcRequest, IpcResponse, handle_command};

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    // Initialize logging to stderr (stdout is for IPC)
    let subscriber = FmtSubscriber::builder()
        .with_max_level(Level::INFO)
        .with_writer(io::stderr)
        .with_ansi(false)
        .finish();
    tracing::subscriber::set_global_default(subscriber)?;

    info!("VibeCore agent starting...");

    // Signal ready
    send_event("agent:ready", serde_json::json!({}));

    // Read commands from stdin, write responses to stdout
    let stdin = io::stdin();
    let reader = stdin.lock();

    for line in reader.lines() {
        match line {
            Ok(input) => {
                if input.trim().is_empty() {
                    continue;
                }

                match serde_json::from_str::<IpcRequest>(&input) {
                    Ok(request) => {
                        let response = handle_command(request).await;
                        send_response(&response);
                    }
                    Err(e) => {
                        error!("Failed to parse request: {}", e);
                        let error_response = IpcResponse::error(
                            "unknown".to_string(),
                            -32700,
                            format!("Parse error: {}", e),
                        );
                        send_response(&error_response);
                    }
                }
            }
            Err(e) => {
                error!("Failed to read stdin: {}", e);
                break;
            }
        }
    }

    info!("VibeCore agent shutting down");
    Ok(())
}

fn send_response(response: &IpcResponse) {
    if let Ok(json) = serde_json::to_string(response) {
        let mut stdout = io::stdout().lock();
        let _ = writeln!(stdout, "{}", json);
        let _ = stdout.flush();
    }
}

fn send_event(event: &str, data: serde_json::Value) {
    let event_msg = serde_json::json!({
        "event": event,
        "data": data
    });
    if let Ok(json) = serde_json::to_string(&event_msg) {
        let mut stdout = io::stdout().lock();
        let _ = writeln!(stdout, "{}", json);
        let _ = stdout.flush();
    }
}
