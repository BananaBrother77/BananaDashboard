// Handles the update banner, status, and their controls

import { getTranslation } from '../translations.js';
import { getVersion } from '@tauri-apps/api/app';
import { check } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';
import { api } from '../api.js';
import { switchTab } from '../app.js';
import { switchSettingsCategory } from './settings.js';

const updaterEls = {
  statusBar: document.getElementById('updateStatusBar'),
  statusText: document.getElementById('updateStatusText'),
  progressBar: document.getElementById('updateProgressBar'),
  progressFill: document.getElementById('updateProgressFill'),
  checkBtn: document.getElementById('updateCheckBtn'),
  installBtn: document.getElementById('updateInstallBtn'),
  banner: document.getElementById('updateBanner'),
  dismissBtn: document.getElementById('updateBannerClose'),
};

function showUpdateBanner() {
  updaterEls.banner.hidden = false;
}

function hideUpdateBanner() {
  updaterEls.banner.hidden = true;
}

function openUpdateSettings() {
  hideUpdateBanner();
  switchTab('settings');
  switchSettingsCategory('updates');
}

updaterEls.banner.addEventListener('click', openUpdateSettings);

updaterEls.banner.addEventListener('keydown', (e) => {
  if (e.target !== updaterEls.banner) return;
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openUpdateSettings();
  }
});

updaterEls.dismissBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  hideUpdateBanner();
});

// showUpdateBanner(); // TEMP: preview update banner

let pendingUpdate = null;
let downloaded = false;

// Set the update status

function setStatus(state, text) {
  updaterEls.statusBar.className = `update-status ${state}`;
  updaterEls.statusText.textContent = text;
}

// Get current app version and display it

getVersion().then((version) => {
  document.getElementById('appVersion').textContent = `v${version}`;
});

// Check if there is an update available

export async function checkForUpdates() {
  updaterEls.checkBtn.disabled = true;
  updaterEls.progressFill.style.width = '0%';
  updaterEls.progressBar.classList.add('hidden');
  updaterEls.installBtn.classList.add('hidden');

  try {
    if (pendingUpdate) {
      await pendingUpdate.close();
      pendingUpdate = null;
    }

    const bundleType = await api.getBundleType();
    const update = await check();

    if (!update) {
      setStatus('current', getTranslation('update_current'));
      return;
    }

    pendingUpdate = update;
    downloaded = false;

    if (bundleType === null || bundleType === 'pacman') {
      setStatus('available', getTranslation('update_aur_available'));
      await update.close();
      pendingUpdate = null;
      return;
    }

    setStatus(
      'available',
      `${getTranslation('update_available')} (v${update.version})`,
    );
    updaterEls.installBtn.querySelector('span').textContent = getTranslation(
      'update_download_btn',
    );
    updaterEls.installBtn.classList.remove('hidden');

    showUpdateBanner();
  } catch (err) {
    console.error(err);
    setStatus('error', getTranslation('update_error'));
  } finally {
    updaterEls.checkBtn.disabled = false;
  }
}

// Download the update, if available

async function downloadUpdate() {
  if (!pendingUpdate) return;

  let total = 0;
  let received = 0;

  setStatus('downloading', getTranslation('update_downloading'));
  updaterEls.progressBar.classList.remove('hidden');
  updaterEls.progressFill.style.width = '0%';
  updaterEls.checkBtn.disabled = true;
  updaterEls.installBtn.classList.add('hidden');

  try {
    await pendingUpdate.download((e) => {
      if (e.event === 'Started') {
        total = e.data.contentLength ?? 0;
      } else if (e.event === 'Progress') {
        received += e.data.chunkLength;
        if (!total) return;

        const percent = Math.round((received / total) * 100);
        updaterEls.progressFill.style.width = `${percent}%`;
        updaterEls.statusText.textContent = `${getTranslation('update_downloading')} ${percent}%`;
      }
    });

    downloaded = true;
    setStatus('downloaded', getTranslation('update_downloaded'));
    updaterEls.progressBar.classList.add('hidden');
    updaterEls.installBtn.querySelector('span').textContent =
      getTranslation('update_install_btn');
    updaterEls.installBtn.classList.remove('hidden');
  } catch (err) {
    console.error(err);
    setStatus('error', getTranslation('update_error'));
  } finally {
    updaterEls.checkBtn.disabled = false;
  }
}

// Install the downloaded update

async function installUpdate() {
  if (!pendingUpdate) return;

  try {
    await pendingUpdate.install();
    await relaunch();
  } catch (err) {
    console.error(err);
    setStatus('error', getTranslation('update_error'));
  }
}

updaterEls.checkBtn.addEventListener('click', checkForUpdates);
updaterEls.installBtn.addEventListener('click', () => {
  if (downloaded) installUpdate();
  else downloadUpdate();
});
