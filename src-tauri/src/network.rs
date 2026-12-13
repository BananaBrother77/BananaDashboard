// Parts of this file were AI-generated while I was learning Rust
// Gathers network interface and traffic data

use netdev::interface::types::InterfaceType;
use netdev::stats::counters::InterfaceStats;
use serde::Serialize;
use std::collections::{HashMap, HashSet};
use std::sync::Mutex;
use std::time::{Duration, Instant};

// One row in the interfaces list
#[derive(Serialize)]
pub struct NetworkInterface {
    iface: String,
    #[serde(rename = "type")]
    interface_type: String,
    internal: bool,
    operstate: String,
    ip4: Option<String>,
    ip6: Option<String>,
    mac: Option<String>,
    netmask: Option<String>,
    speed: Option<u64>,
    dhcp: Option<bool>,
    rx_sec: Option<f64>,
    tx_sec: Option<f64>,
}

// The whole payload the frontend gets
#[derive(Serialize)]
pub struct NetworkStatus {
    interfaces: Vec<NetworkInterface>,
    gateway: Option<String>,
    latency: Option<f64>,
}

struct RateSample {
    rx_bytes: u64,
    tx_bytes: u64,
    at: Instant,
}

static RATE_SAMPLES: Mutex<Option<HashMap<String, RateSample>>> = Mutex::new(None);

#[tauri::command]
pub async fn get_network_status() -> NetworkStatus {
    tauri::async_runtime::spawn_blocking(network_status)
        .await
        .unwrap_or_else(|_| NetworkStatus {
            interfaces: Vec::new(),
            gateway: None,
            latency: None,
        })
}

fn network_status() -> NetworkStatus {
    // Sort the network interfaces by alphabetical order

    let mut os_interfaces: Vec<netdev::prelude::Interface> = netdev::get_interfaces();
    let dhcp_interfaces: Option<HashSet<String>> = dhcp_route_interfaces();

    os_interfaces.sort_by(
        |left: &netdev::prelude::Interface, right: &netdev::prelude::Interface| {
            left.name.cmp(&right.name)
        },
    );

    let interfaces: Vec<NetworkInterface> = os_interfaces
        .into_iter()
        .map(|iface: netdev::prelude::Interface| {
            let interface_type: String = get_interface_type_name(iface.if_type).to_string();
            let internal: bool = iface.is_loopback();
            let operstate: String = iface.oper_state.as_str().to_string();
            let ip4: Option<String> = iface
                .ipv4
                .first()
                .map(|net: &netdev::prelude::Ipv4Net| net.addr().to_string());
            let ip6: Option<String> = iface
                .ipv6
                .first()
                .map(|net: &netdev::prelude::Ipv6Net| net.addr().to_string());
            let mac: Option<String> = iface
                .mac_addr
                .map(|addr: netdev::prelude::MacAddr| addr.to_string());
            let netmask: Option<String> = iface
                .ipv4
                .first()
                .map(|net: &netdev::prelude::Ipv4Net| net.netmask().to_string());
            let speed: Option<u64> = link_speed_mbps(&iface);
            let dhcp: Option<bool> = iface.dhcp_v4_enabled.or_else(|| {
                dhcp_interfaces
                    .as_ref()
                    .map(|names: &HashSet<String>| names.contains(&iface.name))
            });
            let (rx_sec, tx_sec) = traffic_rates(&iface.name, iface.stats.as_ref());

            NetworkInterface {
                iface: iface.name,
                interface_type,
                internal,
                operstate,
                ip4,
                ip6,
                mac,
                netmask,
                speed,
                dhcp,
                rx_sec,
                tx_sec,
            }
        })
        .collect();

    let gateway: Option<String> =
        netdev::get_default_gateway()
            .ok()
            .and_then(|device: netdev::prelude::NetworkDevice| {
                device
                    .ipv4
                    .first()
                    .map(|ip: &std::net::Ipv4Addr| ip.to_string())
            });

    NetworkStatus {
        interfaces,
        gateway,
        latency: internet_latency(),
    }
}

// Returns proper "wireless / wired" value based on what InterfaceType is used

fn get_interface_type_name(if_type: InterfaceType) -> &'static str {
    match if_type {
        InterfaceType::Wireless80211
        | InterfaceType::Wman
        | InterfaceType::Wwan
        | InterfaceType::Wwanpp
        | InterfaceType::Wwanpp2 => "wireless",

        InterfaceType::Loopback
        | InterfaceType::Ppp
        | InterfaceType::Slip
        | InterfaceType::Tunnel
        | InterfaceType::ProprietaryVirtual
        | InterfaceType::Bridge
        | InterfaceType::PeerToPeerWireless => "virtual",

        _ => "wired",
    }
}

fn dhcp_route_interfaces() -> Option<HashSet<String>> {
    let output: std::process::Output = std::process::Command::new("ip")
        .args(["-o", "route"])
        .output()
        .ok()?;

    if !output.status.success() {
        return None;
    }

    let text: std::borrow::Cow<'_, str> = String::from_utf8_lossy(&output.stdout);
    let mut names: HashSet<String> = HashSet::new();

    for line in text.lines() {
        if !line.contains("proto dhcp") {
            continue;
        }
        let Some(rest) = line.split("dev ").nth(1) else {
            continue;
        };
        let Some(name) = rest.split_whitespace().next() else {
            continue;
        };
        names.insert(name.to_string());
    }

    Some(names)
}

fn link_speed_mbps(iface: &netdev::Interface) -> Option<u64> {
    // Wired / virtual
    if let Some(bits) = iface.transmit_speed {
        return Some(bits / 1_000_000);
    }

    // WiFi on Linux has no sysfs speed so use iw for wireless
    if iface.if_type != InterfaceType::Wireless80211 {
        return None;
    }

    let output: std::process::Output = std::process::Command::new("iw")
        .args(["dev", iface.name.as_str(), "link"])
        .output()
        .ok()?;

    if !output.status.success() {
        return None;
    }

    let text: std::borrow::Cow<'_, str> = String::from_utf8_lossy(&output.stdout);
    let line: &str = text.lines().find(|line: &&str| line.contains("bitrate:"))?;
    let number: &str = line
        .split("bitrate:")
        .nth(1)?
        .trim()
        .split_whitespace()
        .next()?;

    let mbps: f64 = number.parse().ok()?;

    Some(mbps.round() as u64)
}

fn traffic_rates(name: &str, stats: Option<&InterfaceStats>) -> (Option<f64>, Option<f64>) {
    let mut guard: std::sync::MutexGuard<'_, Option<HashMap<String, RateSample>>> =
        RATE_SAMPLES.lock().unwrap();
    let samples: &mut HashMap<String, RateSample> = guard.get_or_insert_with(HashMap::new);

    let Some(stats) = stats else {
        return (None, None);
    };

    let now: Instant = Instant::now();
    let previous: Option<RateSample> = samples.insert(
        name.to_string(),
        RateSample {
            rx_bytes: stats.rx_bytes,
            tx_bytes: stats.tx_bytes,
            at: now,
        },
    );

    let Some(previous) = previous else {
        return (None, None);
    };

    let elapsed: f64 = now.saturating_duration_since(previous.at).as_secs_f64();
    if elapsed <= 0.0 {
        return (None, None);
    }

    (
        Some(stats.rx_bytes.saturating_sub(previous.rx_bytes) as f64 / elapsed),
        Some(stats.tx_bytes.saturating_sub(previous.tx_bytes) as f64 / elapsed),
    )
}

static LAST_LATENCY: Mutex<Option<(Instant, Option<f64>)>> = Mutex::new(None);
const LATENCY_CACHE: Duration = Duration::from_secs(30);

fn ping_latency() -> Option<f64> {
    let output: std::process::Output = std::process::Command::new("ping")
        .args(["-c", "1", "-W", "1", "8.8.8.8"])
        .output()
        .ok()?;

    if !output.status.success() {
        return None;
    }

    let text: std::borrow::Cow<'_, str> = String::from_utf8_lossy(&output.stdout);
    let line: &str = text.lines().find(|line: &&str| line.contains("time="))?;
    let number: &str = line.split("time=").nth(1)?.split_whitespace().next()?;

    number.parse::<f64>().ok()
}

fn internet_latency() -> Option<f64> {
    let mut guard: std::sync::MutexGuard<'_, Option<(Instant, Option<f64>)>> = LAST_LATENCY.lock().unwrap();

    if let Some((at, value)) = &*guard {
        if at.elapsed() < LATENCY_CACHE {
            return *value;
        }
    }

    let value: Option<f64> = ping_latency();
    *guard = Some((Instant::now(), value));
    value
}
