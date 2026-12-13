// Applies the saved maximize setting at startup

import { api } from '../api.js';

const maximizeEls = {
  toggle: document.getElementById('maximizeToggle'),
};

function isMaximizeEnabled() {
  return localStorage.getItem('banana-maximize') !== 'off';
}

function updateMaximizeToggle() {
  if (!maximizeEls.toggle) return;

  const enabled = isMaximizeEnabled();
  maximizeEls.toggle.classList.toggle('is-on', enabled);
  maximizeEls.toggle.setAttribute('aria-checked', String(enabled));
}

function toggleMaximize() {
  const enabled = !isMaximizeEnabled();
  localStorage.setItem('banana-maximize', enabled ? 'on' : 'off');
  updateMaximizeToggle();
  api.setStartMaximized(enabled);
}

export function initMaximize() {
  maximizeEls.toggle?.addEventListener('click', toggleMaximize);

  if (isMaximizeEnabled()) {
    api.setStartMaximized(true);
  }

  updateMaximizeToggle();
}
