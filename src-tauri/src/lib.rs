// Sets up the Tauri app and registers the backend commands

// Load other rust files
mod battery;
mod network;
mod resources;
mod system;

// Configures plugins, registers backend commands and starts the application
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            system::get_system_info,
            system::get_detailed_sysinfo,
            system::get_bundle_type,
            resources::get_resources,
            network::get_network_status,
            battery::get_battery_info,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
