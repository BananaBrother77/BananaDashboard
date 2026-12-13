// Gathers battery status for the frontend

use ::battery::units::ratio::percent;
use battery::units::time::second;
use battery::{Manager, State};
use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BatteryInfo {
    capacity: u32,
    status: String,
    time_remaining: String,
}

#[tauri::command]
pub fn get_battery_info() -> Result<BatteryInfo, String> {
    // Get the batteries via Battery package

    let manager: Manager = Manager::new().map_err(|err: battery::Error| err.to_string())?;
    let mut batteries: battery::Batteries = manager
        .batteries()
        .map_err(|err: battery::Error| err.to_string())?;

    // Unwrap Some(OK(battery)) into a usable battery variable

    let battery: battery::Battery = batteries
        .next()
        .ok_or("No battery")?
        .map_err(|err: battery::Error| err.to_string())?;

    let percentage: u32 = battery.state_of_charge().get::<percent>().round() as u32;
    let state: battery::State = battery.state();

    // Get proper value based on if the battery is charging or not

    let total_seconds: u32 = match state {
        State::Charging => battery
            .time_to_full()
            .map(|duration| duration.get::<second>().round() as u32)
            .unwrap_or(0),
        State::Discharging => battery
            .time_to_empty()
            .map(|duration| duration.get::<second>().round() as u32)
            .unwrap_or(0),
        _ => 0,
    };

    let time_h: u32 = total_seconds / 3600;
    let time_m: u32 = (total_seconds % 3600) / 60;

    let time_remaining = if total_seconds > 0 {
        format!("{}h {}m", time_h, time_m)
    } else {
        String::from("N/A")
    };

    Ok(BatteryInfo {
        capacity: percentage,
        status: state.to_string(),
        time_remaining,
    })
}
