// macOS-specific implementations

#[cfg(target_os = "macos")]
pub fn request_accessibility_permission() -> bool {
    // On macOS, we may need accessibility permissions for window management
    // This is typically handled by the system when the app tries to use those APIs
    true
}
