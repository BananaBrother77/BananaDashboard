// Shows the Network tab and keeps its data updated

import { api } from '../api.js';
import { renderIcons } from '../icons.js';
import { getTranslation } from '../translations.js';
import { getRefreshMs } from './refresh.js';
import { hiddenPanels, updateSettingsHiddenPanelsList } from './visibility.js';

const networkEls = {
  ip4Display: document.getElementById('ip4Display'),
  ip6Display: document.getElementById('ip6Display'),
  macDisplay: document.getElementById('macDisplay'),
  netmaskDisplay: document.getElementById('netmaskDisplay'),
  typeDisplay: document.getElementById('typeDisplay'),
  dhcpDisplay: document.getElementById('dhcpDisplay'),
  downDisplay: document.getElementById('downDisplay'),
  upDisplay: document.getElementById('upDisplay'),
  gatewayDisplay: document.getElementById('gatewayDisplay'),
  latencyDisplay: document.getElementById('latencyDisplay'),
  interfacesList: document.getElementById('interfacesList'),
};

const ifaceIcons = {
  wireless: 'wifi',
  wired: 'ethernet-port',
  virtual: 'cloud',
};

export const network = {
  active: false,

  async fetchAndRenderNetworkData() {
    try {
      const data = await api.getNetworkStatus();

      const activeInterface = data.interfaces.find(
        (iface) => !iface.internal && iface.operstate === 'up' && iface.ip4,
      );

      // Render iface cards

      let html = '';

      data.interfaces.forEach((iface) => {
        html += `
<div class="interface-card ${hiddenPanels.includes('iface-' + iface.iface) ? 'hidden' : ''}" data-hideable data-hide-id="iface-${iface.iface}" data-hide-name="Network Interface | ${iface.iface}" data-hide-icon="${ifaceIcons[iface.type] || 'network'}">
  <div class="interface-card-head">
    <span class="interface-name">${iface.iface}</span>
    <span class="interface-status ${iface.operstate === 'up' ? 'up' : 'down'}">
      ${getTranslation(iface.operstate === 'up' ? 'net_status_up' : 'net_status_down')}
    </span>
  </div>
  <div class="interface-card-row">
    <span class="interface-card-label">${getTranslation('net_down')}</span>
    <span class="interface-card-value">${formatRate(iface.rx_sec)}</span>
  </div>
  <div class="interface-card-row">
    <span class="interface-card-label">${getTranslation('net_up')}</span>
    <span class="interface-card-value">${formatRate(iface.tx_sec)}</span>
  </div>
  <div class="interface-card-row">
    <span class="interface-card-label">${getTranslation('net_ipv4')}</span>
    <span class="interface-card-value sensitive">${iface.ip4 || 'N/A'}</span>
  </div>
  <div class="interface-card-row">
    <span class="interface-card-label">${getTranslation('net_mac')}</span>
    <span class="interface-card-value sensitive">${iface.mac || 'N/A'}</span>
  </div>
  ${
    iface.speed
      ? `
  <div class="interface-card-row">
    <span class="interface-card-label">${getTranslation('net_speed')}</span>
    <span class="interface-card-value">${iface.speed} Mbps</span>
  </div>`
      : ''
  }
</div>
`;
      });

      networkEls.interfacesList.innerHTML = html;

      updateSettingsHiddenPanelsList();
      renderIcons();
      this.renderNetworkSummary(data, activeInterface);
    } catch (error) {
      console.error('Failed to fetch network data:', error);

      networkEls.interfacesList.innerHTML = `
    <div class="interface-error">
      ${getTranslation('net_error')}
    </div>
  `;

      this.renderNetworkSummary();
    }
  },

  // Renders all network data
  // if no parameters where given / some data doesn't exist it renders N/A to all undefined values

  renderNetworkSummary(data = {}, activeInterface) {
    networkEls.gatewayDisplay.textContent = data.gateway || 'N/A';
    networkEls.latencyDisplay.textContent =
      data.latency == null ? 'N/A' : `${Math.round(data.latency)} ms`;

    networkEls.downDisplay.textContent = formatRate(activeInterface?.rx_sec);
    networkEls.upDisplay.textContent = formatRate(activeInterface?.tx_sec);
    networkEls.ip4Display.textContent = activeInterface?.ip4 || 'N/A';
    networkEls.ip6Display.textContent = activeInterface?.ip6 || 'N/A';
    networkEls.macDisplay.textContent = activeInterface?.mac || 'N/A';
    networkEls.netmaskDisplay.textContent = activeInterface?.netmask || 'N/A';
    networkEls.typeDisplay.textContent =
      getTranslation(`net_type_${activeInterface?.type}`) ||
      activeInterface?.type ||
      'N/A';
    networkEls.dhcpDisplay.textContent =
      activeInterface?.dhcp == null
        ? 'N/A'
        : getTranslation(
            activeInterface.dhcp ? 'net_dhcp_enabled' : 'net_dhcp_disabled',
          );
  },

  // Start the interval using number set in settings and fetched from refresh.js function

  startPolling() {
    if (!this.active || document.visibilityState === 'hidden' || this.interval)
      return;

    const ms = getRefreshMs('network');
    if (ms > 0)
      this.interval = setInterval(() => this.fetchAndRenderNetworkData(), ms);
  },

  // Stop the interval

  stopPolling() {
    clearInterval(this.interval);
    this.interval = null;
  },

  async init() {
    this.active = true;
    this.fetchAndRenderNetworkData();
    this.startPolling(getRefreshMs('network'));
  },

  // Cancel all network tab processes

  destroy() {
    ((this.active = false), this.stopPolling());
  },
};

function formatRate(bytesPerSec) {
  if (bytesPerSec == null || !Number.isFinite(Number(bytesPerSec))) {
    return 'N/A';
  }

  const units = ['B/s', 'KB/s', 'MB/s', 'GB/s', 'TB/s'];
  let rate = Number(bytesPerSec);
  let unitIndex = 0;

  while (rate >= 1024 && unitIndex < units.length - 1) {
    rate /= 1024;
    unitIndex++;
  }

  return `${rate.toFixed(2)} ${units[unitIndex]}`;
}
