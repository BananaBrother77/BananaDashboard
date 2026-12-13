// Gathers system and OS information

use serde::Serialize;
use sysinfo::{Gpus, System};

/// Enables JSON serialization with camelCase field names
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemInformation {
    user: String,
    hostname: String,
    distro: String,
    release: String,
    cpu_model: String,
    cpu_cores: usize,
    gpu: String,
    total_mem: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DetailedSystemInformation {
    uptime: Option<String>,
    de: Option<String>,
    shell: Option<String>,
    terminal: Option<String>,
}

/// Exposes the `get_system_info` function to the frontend
#[tauri::command]
pub fn get_system_info() -> SystemInformation {
    let mut sys = System::new().expect("Failed to initialize system information");
    sys.refresh_cpu_all();
    sys.refresh_memory();

    SystemInformation {
        user: std::env::var("USER")
            .or_else(|_| std::env::var("USERNAME"))
            .unwrap_or_else(|_| "Unknown".to_string()),
        hostname: System::host_name().unwrap_or_else(|_| "Unknown".to_string()),
        distro: System::name().unwrap_or_else(|_| "Unknown".to_string()),
        release: System::kernel_version().unwrap_or_else(|_| "Unknown".to_string()),
        cpu_model: get_cpu(&sys),
        cpu_cores: sys.cpus().len(),
        gpu: get_gpu(),
        total_mem: sys.total_memory(),
    }
}

#[tauri::command]
pub fn get_detailed_sysinfo() -> DetailedSystemInformation {
    DetailedSystemInformation {
        uptime: System::uptime().ok().map(format_uptime),
        de: get_desktop_environment(),
        shell: first_env(&["SHELL"]),
        terminal: first_env(&["TERM_PROGRAM", "TERM"]),
    }
}

#[tauri::command]
pub fn get_bundle_type() -> Option<String> {
    tauri::utils::platform::bundle_type().map(|b| b.to_string())
}

fn get_cpu(sys: &System) -> String {
    sys.cpus()
        .first()
        .map(|cpu| cpu.brand().to_string())
        .unwrap_or_else(|| "Unknown".to_string())
}

fn get_gpu() -> String {
    Gpus::new_with_refreshed_list()
        .ok()
        .and_then(|gpus: Gpus| {
            gpus.first().map(|g: &sysinfo::Gpu| {
                let vendor = g.vendor().unwrap_or("");
                let model = g.model().unwrap_or("Unknown");
                format!("{vendor} {model}").trim().to_string()
            })
        })
        .unwrap_or_else(|| "Unknown".to_string())
}

fn format_uptime(seconds: u64) -> String {
    let days: u64 = seconds / 86_400;
    let hours: u64 = (seconds % 86_400) / 3_600;
    let minutes: u64 = (seconds % 3_600) / 60;

    if days > 0 {
        format!("{days}d {hours}h {minutes}m")
    } else if hours > 0 {
        format!("{hours}h {minutes}m")
    } else {
        format!("{minutes}m")
    }
}

/// Returns the first environment variable that exists and isn't blank.
fn first_env(keys: &[&str]) -> Option<String> {
    for key in keys {
        if let Ok(value) = std::env::var(key) {
            if !value.trim().is_empty() {
                return Some(value);
            }
        }
    }
    None
}
fn get_desktop_environment() -> Option<String> {
    first_env(&[
        "XDG_CURRENT_DESKTOP",
        "XDG_SESSION_DESKTOP",
        "DESKTOP_SESSION",
        "GDMSESSION",
    ])
}
