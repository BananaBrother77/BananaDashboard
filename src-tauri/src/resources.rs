// Gathers CPU, RAM, GPU, and disk usage

use serde::Serialize;
use std::{collections::HashSet, thread::sleep, path::Path};
use sysinfo::{Components, Disks, Gpus, MINIMUM_CPU_UPDATE_INTERVAL, System};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ResourceSnapshot {
    cpu: CpuInfo,
    ram: RamInfo,
    gpu: Option<GpuInfo>,
    temp: Option<f32>,
    disk: Vec<DiskInfo>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CpuInfo {
    usage: f32,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RamInfo {
    used: u64,
    total: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GpuInfo {
    usage: Option<f32>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DiskInfo {
    target: String,
    size: u64,
    used: u64,
    avail: u64,
}

#[tauri::command]
pub fn get_resources() -> ResourceSnapshot {
    let mut sys: System = System::new().expect("Failed to initialize system information");
    sys.refresh_memory();

    ResourceSnapshot {
        cpu: CpuInfo {
            usage: cpu_usage_percent(),
        },
        ram: RamInfo {
            used: sys.used_memory(),
            total: sys.total_memory(),
        },
        gpu: get_gpu_info(),
        temp: get_highest_temperature(),
        disk: get_disks(),
    }
}

fn cpu_usage_percent() -> f32 {
    let mut sys: System = System::new().expect("Failed to initialize CPU usage information");

    sys.refresh_cpu_usage();
    sleep(MINIMUM_CPU_UPDATE_INTERVAL);
    sys.refresh_cpu_usage();
    sys.global_cpu_usage()
}

fn get_gpu_info() -> Option<GpuInfo> {
    let gpus: Gpus = Gpus::new_with_refreshed_list().ok()?;
    let gpu: &sysinfo::Gpu = gpus.first()?;

    Some(GpuInfo { usage: gpu.usage() })
}

fn get_highest_temperature() -> Option<f32> {
    let components: Components = Components::new_with_refreshed_list().ok()?;
    let mut hottest: Option<f32> = None;

    for component in &components {
        if let Some(temp) = component.temperature() {
            hottest = Some(hottest.map_or(temp, |h: f32| h.max(temp)));
        }
    }

    hottest
}

fn get_disks() -> Vec<DiskInfo> {
    let Ok(disks) = Disks::new_with_refreshed_list() else {
        return Vec::new();
    };

    let mut seen: HashSet<String> = HashSet::new();
    let mut disk_list: Vec<DiskInfo> = Vec::new();

    for disk in &disks {
        // Ignore temporary filesytems

        if disk.mount_point().starts_with(Path::new("/tmp")) {
            continue;
        }

        let used_space: u64 = disk.total_space().saturating_sub(disk.available_space());

        let key: String = if cfg!(windows) {
            disk.id()
                .map(|id: u64| id.to_string())
                .unwrap_or_else(|| disk.mount_point().to_string_lossy().into_owned())
        } else {
            disk.name().to_string_lossy().to_string()
        };

        if seen.insert(key) {
            disk_list.push(DiskInfo {
                target: disk.mount_point().to_string_lossy().to_string(),
                size: disk.total_space(),
                used: used_space,
                avail: disk.available_space(),
            })
        }
    }

    disk_list
}
