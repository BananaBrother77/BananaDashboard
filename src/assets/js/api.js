// Connects the frontend to the Rust backend

if (!window.__TAURI__ || !window.__TAURI__.core) {
  throw new Error('Tauri API is not available');
}

const { invoke } = window.__TAURI__.core;
const appWindow = window.__TAURI__.window.getCurrentWindow();

export const api = {
  minimizeWindow: () => appWindow.minimize(),
  toggleMaximizeWindow: () => appWindow.toggleMaximize(),
  closeWindow: () => appWindow.close(),
  setTitle: (title) => appWindow.setTitle(title).catch(console.error),
  getSystemInfo: () => invoke('get_system_info'),
  getDetailedSysInfo: () => invoke('get_detailed_sysinfo'),
  getBundleType: () => invoke('get_bundle_type'),
  getResources: () => invoke('get_resources'),
  getNetworkStatus: () => invoke('get_network_status'),
  getBatteryInfo: () => invoke('get_battery_info'),

  // Boot up app maximized

  setStartMaximized: async (val) => {
    if (val) {
      await appWindow.maximize();
    } else if (await appWindow.isMaximized()) {
      await appWindow.unmaximize();
    }
  },
};
