// Shows battery status and keeps it updated

import { api } from '../api.js';
import { getTranslation } from '../translations.js';
import { getRefreshMs } from './refresh.js';

const batteryEls = {
  level: document.getElementById('batteryLevel'),
  status: document.getElementById('batteryStatus'),
  time: document.getElementById('batteryTime'),
  timeLabel: document.getElementById('batteryTimeLabel'),
  icon: document.getElementById('batteryIcon'),
  fill: document.getElementById('batteryFill'),
};

export const battery = {
  active: false,

  async displayBatteryInfo() {
    const data = await api.getBatteryInfo();
    if (!data) return;

    batteryEls.level.textContent = data.capacity + '%';
    batteryEls.fill.style.width = data.capacity + '%';
    batteryEls.status.textContent = getTranslation(
      `battery_status_${data.status}`,
    );
    batteryEls.time.textContent = formatBatteryTime(data.timeRemaining);

    batteryEls.timeLabel.textContent = getTranslation(
      data.status === 'Charging' ? 'battery_time_to_full' : 'battery_time',
    );
  },

  // Start the interval using number set in settings and fetched from refresh.js function

  startPolling() {
    if (!this.active || document.visibilityState === 'hidden' || this.interval)
      return;

    const ms = getRefreshMs('battery');
    if (ms > 0)
      this.interval = setInterval(() => this.displayBatteryInfo(), ms);
  },

  // Stop the interval

  stopPolling() {
    clearInterval(this.interval);
    this.interval = null;
  },

  init() {
    this.active = true;
    this.displayBatteryInfo();
    this.startPolling(getRefreshMs('battery'));
  },

  // Cancel all battery tab processes

  destroy() {
    ((this.active = false), this.stopPolling());
  },
};

function formatBatteryTime(time) {
  if (time == null) return 'N/A';
  if (!time || time <= 0) return 'N/A';
  if (typeof time === 'string') return time;

  const h = Math.floor(time / 60);
  const m = Math.round(time % 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
