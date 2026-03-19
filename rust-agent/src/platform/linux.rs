// Linux-specific implementations

#[cfg(target_os = "linux")]
pub fn get_desktop_environment() -> Option<String> {
    std::env::var("XDG_CURRENT_DESKTOP").ok()
}
