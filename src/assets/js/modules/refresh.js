// Manages how often each live section refreshes

import { getTranslation } from '../translations.js';

const refreshEls = {
  refreshSelects: document.querySelectorAll('.refresh-row .refresh-select'),
};

const REFRESH_KEY = 'banana-refresh-config';

function getRefreshConfig() {
  return JSON.parse(localStorage.getItem(REFRESH_KEY) || '{}');
}

export function getRefreshMs(name) {
  const config = getRefreshConfig();
  return config[name] ?? config.default ?? 2000;
}

// It started pretty simple, but now this may be even worse than theme.js

refreshEls.refreshSelects.forEach((refreshSelect) => {
  const refreshSelectButton = refreshSelect.querySelector(
    '.refresh-select-button',
  );
  const refreshSelectOptions = refreshSelect.querySelector(
    '.refresh-select-options',
  );

  refreshSelectButton.addEventListener('click', () => {
    // Close all other open refresh selects

    refreshEls.refreshSelects.forEach((otherRefreshSelect) => {
      if (otherRefreshSelect !== refreshSelect) {
        closeRefreshSelect(otherRefreshSelect);
      }
    });

    // Toggle the refresh select that was clicked

    refreshSelectOptions.classList.toggle('hidden');
    refreshSelect.classList.toggle('is-open');
  });

  refreshSelectOptions.addEventListener('click', (e) => {
    const clickedOption = e.target.closest('.refresh-select-option');
    if (!clickedOption) return;

    const config = getRefreshConfig();
    const module = refreshSelect.dataset.refreshModule;
    const value = clickedOption.dataset.value;

    // Check if value is empty, if so delete the value out of the object

    if (value === '') {
      delete config[module];
    } else {
      config[module] = Number(value);
    }

    localStorage.setItem(REFRESH_KEY, JSON.stringify(config));

    applyRefreshConfig();
    closeRefreshSelect(refreshSelect);
  });
});

function closeRefreshSelect(refreshSelect) {
  refreshSelect.classList.remove('is-open');
  refreshSelect
    .querySelector('.refresh-select-options')
    .classList.add('hidden');
}

function applyRefreshConfig() {
  const config = getRefreshConfig();

  // Show the correct textContent for each refreshSelectValue

  refreshEls.refreshSelects.forEach((refreshSelect) => {
    const module = refreshSelect.dataset.refreshModule;
    const refreshSelectValue = refreshSelect.querySelector(
      '.refresh-select-value',
    );

    const saved =
      module === 'default' ? (config.default ?? 2000) : config[module];
    const target = saved == null ? '' : String(saved);

    if (saved === undefined) {
      refreshSelectValue.textContent = getTranslation(
        'settings_refresh_follow',
      );
    } else if (saved === 0) {
      refreshSelectValue.textContent = getTranslation('settings_refresh_off');
    } else {
      refreshSelectValue.textContent = `${saved / 1000}s`;
    }

    // Make the currently selected value bold

    const options = refreshSelect.querySelectorAll('.refresh-select-option');
    const match = [...options].find(
      (option) => option.dataset.value === target,
    );
    if (!match) return;

    options.forEach((option) =>
      option.classList.toggle('selected', option === match),
    );
  });
}

applyRefreshConfig();
