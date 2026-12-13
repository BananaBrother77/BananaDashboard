// Shows the Resources charts and keeps them updated

import Chart from 'chart.js/auto';
import { api } from '../api.js';
import { getTranslation } from '../translations.js';
import { getRefreshMs } from './refresh.js';

const resourceEls = {
  cpuValue: document.getElementById('cpuValue'),
  ramValue: document.getElementById('ramValue'),
  gpuValue: document.getElementById('gpuValue'),
  tempValue: document.getElementById('tempValue'),
  diskValue: document.getElementById('diskValue'),
  cpuChart: document.getElementById('cpuChart'),
  gpuChart: document.getElementById('gpuChart'),
  gpuChartEmpty: document.getElementById('gpuChartEmpty'),
  ramChart: document.getElementById('ramChart'),
  diskChart: document.getElementById('diskChart'),
  diskList: document.getElementById('diskList'),
};

const colors = [
  getCssVar('--accent'),
  '#50fa7b',
  '#f1fa8c',
  '#ff5555',
  '#8be9fd',
  '#ff79c6',
  '#bd93f9',
];

export const resources = {
  active: false,

  async fetchAndUpdate() {
    const data = await api.getResources();
    const gpuSupported = data.gpu && data.gpu.usage != null;

    // Sum up totalUsed & totalSize from all disks
    const totalUsed = data.disk.reduce((sum, d) => sum + d.used, 0);
    const totalSize = data.disk.reduce((sum, d) => sum + d.size, 0);

    // Display resource information into the appropriate resource cards

    resourceEls.cpuValue.textContent = Math.round(data.cpu.usage) + '%';
    resourceEls.gpuValue.textContent = gpuSupported
      ? Math.round(data.gpu.usage) + '%'
      : getTranslation('resources_unavailable');
    resourceEls.gpuChartEmpty.hidden = gpuSupported;
    resourceEls.tempValue.textContent =
      data.temp != null
        ? `${Math.round(data.temp)}°C`
        : getTranslation('resources_unavailable');
    resourceEls.ramValue.textContent = `${bytesToGB(data.ram.used, 1)} / ${bytesToGB(data.ram.total, 1)} GB`;
    resourceEls.diskValue.textContent = `${bytesToGB(totalUsed, 0)} / ${bytesToGB(totalSize, 0)} GB`;

    // Update charts

    const label = new Date().toLocaleTimeString();

    pushReading(this.cpuChart, data.cpu.usage, label);
    if (gpuSupported) pushReading(this.gpuChart, data.gpu.usage, label);
    pushReading(this.ramChart, data.ram.used, label);
    this.updateDiskChart(data.disk);

    // Update disk list

    this.updateDiskListPanel(data.disk);
  },

  // Create all charts

  createCharts() {
    // CPU chart

    this.cpuChart = createLineChart(
      resourceEls.cpuChart,
      getCssVar('--text-secondary'),
      (value) => `${value}%`,
      100,
    );

    // GPU Chart

    this.gpuChart = createLineChart(
      resourceEls.gpuChart,
      getCssVar('--text-secondary'),
      (value) => `${value}%`,
      100,
    );

    // RAM Chart

    this.ramChart = createLineChart(
      resourceEls.ramChart,
      getCssVar('--text-secondary'),
      (value) => `${bytesToGB(value, 0)} GB`,
    );

    // Disk chart

    this.diskChart = createDiskChart(resourceEls.diskChart);
  },

  // Update the disk chart

  updateDiskChart(partitions) {
    if (!this.diskChart) return;

    const chartData = this.diskChart.data;

    // Reset data before updating

    chartData.labels.length = 0;
    chartData.datasets[0].data.length = 0;
    chartData.datasets[0].backgroundColor.length = 0;

    // Put all partitions inside of the chart including their data

    partitions.forEach((disk, index) => {
      const color = colors[index % colors.length];

      chartData.labels.push(`${disk.target} (used)`);
      chartData.datasets[0].data.push(disk.used);
      chartData.datasets[0].backgroundColor.push(color);

      chartData.labels.push(`${disk.target} (free)`);
      chartData.datasets[0].data.push(disk.avail);
      chartData.datasets[0].backgroundColor.push(`${color}44`);
    });

    this.diskChart.update();
  },

  // Update the disk list panel to list all partitions

  updateDiskListPanel(partitions) {
    const panelContainer = resourceEls.diskList;

    // Clear previous rows
    panelContainer.innerHTML = '';

    // Add a new row for each partition

    partitions.forEach((disk, index) => {
      const pct = disk.size > 0 ? Math.round((disk.used / disk.size) * 100) : 0;
      const color = colors[index % colors.length];

      // Add the new row

      panelContainer.innerHTML += `
          <div class="disk-row">
            <span class="disk-mount">${disk.target}</span>
            <div class="disk-bar">
              <div class="disk-fill"></div>
            </div>
            <span class="disk-pct">${pct}%</span>
            <span class="disk-used">${bytesToGB(disk.used, 0)} GB</span>
            <span class="disk-free">${bytesToGB(disk.avail, 0)} GB</span>
          </div>
        `;

      // Fill in the disk-fill bar

      const row = panelContainer.lastElementChild;

      row.style.setProperty('--disk-color', color);
      row.querySelector('.disk-fill').style.width = `${pct}%`;
    });
  },

  // Start the interval using number set in settings and fetched from refresh.js function

  startPolling() {
    if (!this.active || document.visibilityState === 'hidden' || this.interval)
      return;

    const ms = getRefreshMs('resources');
    if (ms > 0) this.interval = setInterval(() => this.fetchAndUpdate(), ms);
  },

  // Stop the interval

  stopPolling() {
    clearInterval(this.interval);
    this.interval = null;
  },

  async init() {
    this.active = true;
    this.createCharts();
    await this.fetchAndUpdate();
    this.startPolling();
  },

  // Cancel all resources tab processes

  destroy() {
    this.active = false;

    // Destroy all Charts

    this.cpuChart.destroy();
    this.gpuChart.destroy();
    this.ramChart.destroy();
    this.diskChart.destroy();

    this.stopPolling();
  },
};

// If the window is hidden (e.g minimized) stop all resource fetches

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    resources.stopPolling();
  } else {
    resources.startPolling();
  }
});

// Define the chart preset for all charts

function createLineChart(canvas, color, format, max) {
  return new Chart(canvas, {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        {
          data: [],
          borderColor: color,
          backgroundColor: getCssVar('--accent-tint'),
          fill: true,
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.3,
        },
      ],
    },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color } },
        y: {
          min: 0,
          max: max,
          grid: { color: 'rgba(255,255,255,0.04)' },
          ticks: { color, callback: format },
        },
      },
    },
  });
}

// Create disk chart

function createDiskChart(canvas) {
  return new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: [],
      datasets: [
        {
          data: [],
          backgroundColor: [],
          borderColor: 'rgba(0,0,0,0)',
          borderWidth: 2,
        },
      ],
    },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      cutout: '60%',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) =>
              ctx.label +
              ': ' +
              bytesToGB(ctx.dataset.data[ctx.dataIndex]) +
              ' GB',
          },
        },
      },
    },
  });
}

// Formats bytes into Gigabytes

function bytesToGB(bytes, decimals = 2) {
  return parseFloat((bytes / 1024 ** 3).toFixed(decimals));
}

// Returns parsed css var name as a string so all charts can use it

function getCssVar(name) {
  return getComputedStyle(document.body).getPropertyValue(name).trim();
}

// Update parsed chart with it's parsed value

function pushReading(chart, value, label) {
  if (!chart) return;

  chart.data.labels.push(label);
  chart.data.datasets[0].data.push(value);

  if (chart.data.datasets[0].data.length > 30) {
    chart.data.labels.shift();
    chart.data.datasets[0].data.shift();
  }

  chart.update();
}
