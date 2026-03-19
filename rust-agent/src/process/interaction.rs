use anyhow::{Result, anyhow};
use std::process::Command;

/// Bring a process window to the foreground
pub async fn bring_to_foreground(pid: u32) -> Result<()> {
    #[cfg(target_os = "windows")]
    {
        bring_to_foreground_windows(pid)
    }

    #[cfg(target_os = "macos")]
    {
        bring_to_foreground_macos(pid)
    }

    #[cfg(target_os = "linux")]
    {
        bring_to_foreground_linux(pid)
    }
}

/// Open file location in file explorer
pub async fn open_file_location(path: &str) -> Result<()> {
    #[cfg(target_os = "windows")]
    {
        // Use explorer.exe /select to highlight the file
        Command::new("explorer.exe")
            .args(["/select,", path])
            .spawn()?;
        Ok(())
    }

    #[cfg(target_os = "macos")]
    {
        // Use open -R to reveal in Finder
        Command::new("open")
            .args(["-R", path])
            .spawn()?;
        Ok(())
    }

    #[cfg(target_os = "linux")]
    {
        // Try xdg-open on the parent directory
        let parent = std::path::Path::new(path)
            .parent()
            .map(|p| p.to_string_lossy().to_string())
            .unwrap_or_else(|| path.to_string());

        Command::new("xdg-open")
            .arg(&parent)
            .spawn()?;
        Ok(())
    }
}

/// Open terminal at working directory
pub async fn open_terminal(working_dir: &str) -> Result<()> {
    #[cfg(target_os = "windows")]
    {
        // Try Windows Terminal first, fall back to cmd.exe
        let wt_result = Command::new("wt.exe")
            .args(["-d", working_dir])
            .spawn();

        match wt_result {
            Ok(_) => Ok(()),
            Err(_) => {
                // Fall back to cmd.exe
                Command::new("cmd.exe")
                    .args(["/c", "start", "cmd.exe", "/k", &format!("cd /d \"{}\"", working_dir)])
                    .spawn()?;
                Ok(())
            }
        }
    }

    #[cfg(target_os = "macos")]
    {
        // Open Terminal.app
        let script = format!(
            r#"tell application "Terminal"
                activate
                do script "cd '{}'"
            end tell"#,
            working_dir
        );

        Command::new("osascript")
            .args(["-e", &script])
            .spawn()?;
        Ok(())
    }

    #[cfg(target_os = "linux")]
    {
        // Try common terminal emulators in order of preference
        let terminals = [
            ("gnome-terminal", vec!["--working-directory", working_dir]),
            ("konsole", vec!["--workdir", working_dir]),
            ("xfce4-terminal", vec!["--working-directory", working_dir]),
            ("xterm", vec!["-e", &format!("cd '{}' && $SHELL", working_dir)]),
        ];

        for (terminal, args) in terminals {
            if Command::new("which")
                .arg(terminal)
                .output()
                .map(|o| o.status.success())
                .unwrap_or(false)
            {
                Command::new(terminal)
                    .args(&args)
                    .spawn()?;
                return Ok(());
            }
        }

        Err(anyhow!("No supported terminal emulator found"))
    }
}

#[cfg(target_os = "windows")]
fn bring_to_foreground_windows(pid: u32) -> Result<()> {
    use windows::Win32::Foundation::{HWND, LPARAM, BOOL, FALSE, TRUE};
    use windows::Win32::UI::WindowsAndMessaging::{
        EnumWindows, GetWindowThreadProcessId, IsIconic, SetForegroundWindow, ShowWindow,
        BringWindowToTop, GetForegroundWindow, IsWindowVisible, FlashWindowEx,
        SW_RESTORE, SW_SHOW, FLASHWINFO, FLASHW_ALL,
    };
    use windows::Win32::System::Threading::{AttachThreadInput, GetCurrentThreadId};
    use std::sync::atomic::{AtomicBool, Ordering};
    use std::mem::size_of;

    static FOUND: AtomicBool = AtomicBool::new(false);

    unsafe extern "system" fn enum_callback(hwnd: HWND, lparam: LPARAM) -> BOOL {
        let target_pid = lparam.0 as u32;
        let mut window_pid: u32 = 0;

        unsafe {
            GetWindowThreadProcessId(hwnd, Some(&mut window_pid));
        }

        if window_pid == target_pid {
            // Skip invisible windows
            if !IsWindowVisible(hwnd).as_bool() {
                return TRUE; // Continue enumeration to find visible window
            }

            unsafe {
                let current_thread = GetCurrentThreadId();
                let foreground_hwnd = GetForegroundWindow();
                let mut foreground_thread = 0u32;

                // Check if foreground window handle is valid (non-zero)
                if foreground_hwnd.0 != 0 {
                    foreground_thread = GetWindowThreadProcessId(foreground_hwnd, None);
                }

                // Attach to foreground thread to gain permission to set foreground
                let mut attached = false;
                if foreground_thread != 0 && foreground_thread != current_thread {
                    let attach_result = AttachThreadInput(current_thread, foreground_thread, TRUE);
                    attached = attach_result.as_bool();
                }

                // Restore if minimized
                if IsIconic(hwnd).as_bool() {
                    let _ = ShowWindow(hwnd, SW_RESTORE);
                } else {
                    let _ = ShowWindow(hwnd, SW_SHOW);
                }

                // Try to bring to foreground
                let _ = BringWindowToTop(hwnd);
                let result = SetForegroundWindow(hwnd);

                // Detach thread input if we attached
                if attached {
                    let _ = AttachThreadInput(current_thread, foreground_thread, FALSE);
                }

                // If SetForegroundWindow failed, flash the window to get attention
                if !result.as_bool() {
                    let flash_info = FLASHWINFO {
                        cbSize: size_of::<FLASHWINFO>() as u32,
                        hwnd,
                        dwFlags: FLASHW_ALL,
                        uCount: 3,
                        dwTimeout: 0,
                    };
                    let _ = FlashWindowEx(&flash_info);
                }

                FOUND.store(true, Ordering::SeqCst);
            }
            // Return FALSE to stop enumeration
            return FALSE;
        }

        TRUE
    }

    FOUND.store(false, Ordering::SeqCst);

    unsafe {
        let _ = EnumWindows(Some(enum_callback), LPARAM(pid as isize));
    }

    if !FOUND.load(Ordering::SeqCst) {
        return Err(anyhow!("No visible window found for PID {}", pid));
    }

    Ok(())
}

#[cfg(target_os = "macos")]
fn bring_to_foreground_macos(pid: u32) -> Result<()> {
    let script = format!(
        r#"tell application "System Events"
            set frontmost of (first process whose unix id is {}) to true
        end tell"#,
        pid
    );

    Command::new("osascript")
        .args(["-e", &script])
        .output()?;

    Ok(())
}

#[cfg(target_os = "linux")]
fn bring_to_foreground_linux(pid: u32) -> Result<()> {
    // Try wmctrl first
    let wmctrl_result = Command::new("wmctrl")
        .args(["-i", "-a", &format!("0x{:x}", pid)])
        .output();

    if wmctrl_result.is_ok() {
        return Ok(());
    }

    // Try xdotool
    let xdotool_result = Command::new("xdotool")
        .args(["search", "--pid", &pid.to_string(), "windowactivate"])
        .output();

    if xdotool_result.is_ok() {
        return Ok(());
    }

    // No window management tool available - not an error, just can't bring to front
    Ok(())
}
