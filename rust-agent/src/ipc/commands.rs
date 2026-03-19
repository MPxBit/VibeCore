use tracing::{info, error};

use crate::ipc::types::*;
use crate::ports;
use crate::process;
use crate::registry;
use crate::watchlist;
use crate::naming;
use crate::cli_tools;

pub async fn handle_command(request: IpcRequest) -> IpcResponse {
    info!("Handling command: {}", request.method);

    let id = request.id.clone();

    match request.method.as_str() {
        // Port commands
        "get_ports" => {
            let params: GetPortsParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(_) => GetPortsParams { include_metrics: false },
            };
            match ports::get_all_ports(params.include_metrics).await {
                Ok(ports) => IpcResponse::success(id, ports),
                Err(e) => IpcResponse::error(id, -32000, e.to_string()),
            }
        }

        "get_grouped_ports" => {
            let params: GetGroupedPortsParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match ports::get_grouped_ports(&params.watchlist).await {
                Ok(grouped) => IpcResponse::success(id, grouped),
                Err(e) => IpcResponse::error(id, -32000, e.to_string()),
            }
        }

        // Process commands
        "get_process_metrics" => {
            let params: GetProcessMetricsParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match process::get_metrics(&params.pids).await {
                Ok(metrics) => IpcResponse::success(id, metrics),
                Err(e) => IpcResponse::error(id, -32000, e.to_string()),
            }
        }

        "kill_process" => {
            let params: KillProcessParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match process::kill_process(params.pid).await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        "bring_to_foreground" => {
            let params: BringToForegroundParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match process::bring_to_foreground(params.pid).await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        "open_file_location" => {
            let params: OpenFileLocationParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match process::open_file_location(&params.path).await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        "open_terminal" => {
            let params: OpenTerminalParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match process::open_terminal(&params.working_dir).await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        // Registry commands
        "get_registry" => {
            match registry::get_registry().await {
                Ok(reg) => IpcResponse::success(id, reg),
                Err(e) => IpcResponse::error(id, -32000, e.to_string()),
            }
        }

        "register_port" => {
            let registration: PortRegistration = match serde_json::from_value(request.params) {
                Ok(r) => r,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match registry::register_port(registration).await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        "unregister_port" => {
            let params: UnregisterPortParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match registry::unregister_port(&params.project_name).await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        "rename_project" => {
            let params: RenameProjectParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match registry::rename_project(&params.old_name, &params.new_name).await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        "update_project_path" => {
            let params: UpdateProjectPathParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match registry::update_project_path(&params.project_name, &params.path).await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        "export_registry" => {
            let params: FilePathParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match registry::export_registry(&params.file_path).await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        "import_registry" => {
            let params: FilePathParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match registry::import_registry(&params.file_path).await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        "cleanup_registry" => {
            match registry::cleanup_registry().await {
                Ok(removed) => IpcResponse::success(id, serde_json::json!({ "removed": removed })),
                Err(e) => IpcResponse::error(id, -32000, e.to_string()),
            }
        }

        "get_next_port" => {
            match registry::get_next_port().await {
                Ok(port) => IpcResponse::success(id, serde_json::json!({ "port": port })),
                Err(e) => IpcResponse::error(id, -32000, e.to_string()),
            }
        }

        // Watchlist commands
        "get_watchlist" => {
            match watchlist::get_watchlist().await {
                Ok(list) => IpcResponse::success(id, list),
                Err(e) => IpcResponse::error(id, -32000, e.to_string()),
            }
        }

        "set_watchlist" => {
            let params: SetWatchlistParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match watchlist::set_watchlist(params.items).await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        "add_to_watchlist" => {
            let params: ProcessNameParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match watchlist::add_to_watchlist(&params.process_name).await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        "remove_from_watchlist" => {
            let params: ProcessNameParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match watchlist::remove_from_watchlist(&params.process_name).await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        "reset_watchlist" => {
            match watchlist::reset_watchlist().await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        // Naming commands
        "get_display_name" => {
            let params: GetDisplayNameParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match naming::get_display_name(&params.path, params.pid, params.port).await {
                Ok(name) => IpcResponse::success(id, serde_json::json!({ "name": name })),
                Err(e) => IpcResponse::error(id, -32000, e.to_string()),
            }
        }

        // CLI Tools commands
        "get_cli_tools" => {
            match cli_tools::get_cli_tools().await {
                Ok(tools) => IpcResponse::success(id, tools),
                Err(e) => IpcResponse::error(id, -32000, e.to_string()),
            }
        }

        "get_prerequisites" => {
            match cli_tools::get_prerequisites().await {
                Ok(prereqs) => IpcResponse::success(id, prereqs),
                Err(e) => IpcResponse::error(id, -32000, e.to_string()),
            }
        }

        "check_prerequisites" => {
            match cli_tools::check_prerequisites().await {
                Ok(all_installed) => IpcResponse::success(id, serde_json::json!({ "allInstalled": all_installed })),
                Err(e) => IpcResponse::error(id, -32000, e.to_string()),
            }
        }

        "install_prerequisite" => {
            let params: PrerequisiteNameParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match cli_tools::install_prerequisite(&params.name).await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        "install_all_prerequisites" => {
            match cli_tools::install_all_prerequisites().await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        "install_tool_config" => {
            let params: ToolIdParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            match cli_tools::install_tool_config(&params.tool_id).await {
                Ok(_) => IpcResponse::success(id, SuccessResponse::ok()),
                Err(e) => IpcResponse::success(id, SuccessResponse::fail(e.to_string())),
            }
        }

        "get_platform_info" => {
            let info = serde_json::json!({
                "os": std::env::consts::OS,
                "arch": std::env::consts::ARCH,
                "family": std::env::consts::FAMILY,
            });
            IpcResponse::success(id, info)
        }

        "detect_tools" => {
            let params: DetectToolsParams = match serde_json::from_value(request.params) {
                Ok(p) => p,
                Err(e) => return IpcResponse::error(id, -32602, format!("Invalid params: {}", e)),
            };
            let result: Result<DetectedToolsResponse, anyhow::Error> = naming::detect_tools(&params.path).await;
            match result {
                Ok(data) => IpcResponse::success(id, data),
                Err(e) => IpcResponse::error(id, -32000, e.to_string()),
            }
        }

        _ => {
            error!("Unknown method: {}", request.method);
            IpcResponse::error(id, -32601, format!("Method not found: {}", request.method))
        }
    }
}
