// Loads the system information shown on the Overview tab

import { api } from '../api.js';

const overviewEls = {
  osVersion: document.getElementById('osVersionCard'),
  userName: document.getElementById('userName'),
  hostname: document.getElementById('hostnameCard'),
  kernelVersion: document.getElementById('kernelVersionCard'),
  cpu: document.getElementById('cpuCard'),
  cpuCores: document.getElementById('cpuCoresCard'),
  ram: document.getElementById('ramCard'),
  gpu: document.getElementById('gpuCard'),
};

const detailEls = {
  toggle: document.getElementById('detailToggle'),
  grid: document.getElementById('detailGrid'),
};

export async function loadSystemInfo() {
  const info = await api.getSystemInfo();

  overviewEls.osVersion.textContent = info.distro;
  if (overviewEls.userName) overviewEls.userName.textContent = info.user;
  overviewEls.kernelVersion.textContent = info.release;
  overviewEls.cpu.textContent = info.cpuModel;
  overviewEls.cpuCores.textContent = `${info.cpuCores} cores`;
  overviewEls.ram.textContent = `${(info.totalMem / 1024 ** 3).toFixed(2)} GB`;
  if (overviewEls.gpu) overviewEls.gpu.textContent = info.gpu;
  if (overviewEls.hostname)
    overviewEls.hostname.textContent = info.deviceName || info.hostname;
}

// More Info toggle
const detailFields = ['uptime', 'shell', 'de', 'terminal'];

if (detailEls.toggle && detailEls.grid) {
  detailEls.toggle.addEventListener('click', async () => {
    const isOpen = detailEls.toggle.classList.toggle('open');
    detailEls.grid.style.display = isOpen ? 'grid' : 'none';

    if (isOpen && !detailEls.toggle.dataset.loaded) {
      detailEls.toggle.dataset.loaded = 'true';

      try {
        const info = await api.getDetailedSysInfo();

        for (const field of detailFields) {
          const el = document.getElementById(
            'detail' + field.charAt(0).toUpperCase() + field.slice(1),
          );

          if (el) el.textContent = info[field] || '\u2014';
        }
      } catch {}
    }
  });
}
