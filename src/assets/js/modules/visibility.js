// Hides and restores tabs and panels

import { switchTab } from '../app.js';
import { renderIcons } from '../icons.js';
import { getTranslation } from '../translations.js';
import { applyNavSections } from './sidebar.js';

const visibilityEls = {
  hiddenTabsList: document.getElementById('hiddenTabsList'),
  hiddenPanelsList: document.getElementById('hiddenPanelsList'),
};

const hiddenTabs = JSON.parse(
  localStorage.getItem('banana-hidden-tabs') || '[]',
);

export function hideTab(tab) {
  const navItem = document.querySelector(`.nav-item[data-tab="${tab}"]`);

  navItem.classList.add('hidden');

  applyNavSections();

  if (!hiddenTabs.includes(tab)) {
    hiddenTabs.push(tab);
    localStorage.setItem('banana-hidden-tabs', JSON.stringify(hiddenTabs));
  }

  // If the hidden tab is currently active, switch to a visible tab

  if (navItem.classList.contains('active')) {
    const fallback = document.querySelector('.nav-item:not(.hidden)');
    if (fallback) {
      switchTab(fallback.dataset.tab);
    }
  }

  updateSettingsHiddenTabsList();
}

// Show a tab and remove it from the hidden tabs list

function showTab(tab) {
  document
    .querySelector(`.nav-item[data-tab="${tab}"]`)
    .classList.remove('hidden');

  applyNavSections();

  // Remove the tab from the hidden tabs list / localStorage

  const index = hiddenTabs.indexOf(tab);

  if (index !== -1) {
    hiddenTabs.splice(index, 1);
    localStorage.setItem('banana-hidden-tabs', JSON.stringify(hiddenTabs));
  }

  updateSettingsHiddenTabsList();
}

// Hidden panels logic

export const hiddenPanels = JSON.parse(
  localStorage.getItem('banana-hidden-panels') || '[]',
);

export function hidePanel(id) {
  const panel = document.querySelector(`[data-hide-id="${id}"]`);
  if (!panel) return;

  panel.classList.add('hidden');

  if (!hiddenPanels.includes(id)) {
    hiddenPanels.push(id);
    localStorage.setItem('banana-hidden-panels', JSON.stringify(hiddenPanels));
  }

  updateSettingsHiddenPanelsList();
}

function showPanel(id) {
  const panel = document.querySelector(`[data-hide-id="${id}"]`);
  if (!panel) return;

  panel.classList.remove('hidden');

  const index = hiddenPanels.indexOf(id);

  if (index !== -1) {
    hiddenPanels.splice(index, 1);
    localStorage.setItem('banana-hidden-panels', JSON.stringify(hiddenPanels));
  }

  updateSettingsHiddenPanelsList();
}

export function initVisibility() {
  hiddenTabs.forEach(hideTab);
  hiddenPanels.forEach(hidePanel);
  updateSettingsHiddenPanelsList();
}

function updateSettingsHiddenTabsList() {
  if (hiddenTabs.length === 0) {
    visibilityEls.hiddenTabsList.innerHTML = `<div class="hidden-tabs-empty">${getTranslation('settings_hidden_tabs_empty')}</div>`;
  } else {
    let hiddenTabsHTML = ``;

    hiddenTabs.forEach((tab) => {
      const navItem = document.querySelector(`.nav-item[data-tab="${tab}"]`);

      hiddenTabsHTML += `
      <div class="hidden-tab-item">
        ${navItem.firstElementChild.outerHTML}
        <span>${navItem.querySelector('.nav-label').textContent}</span>
        <button class="hidden-tab-show" data-tab="${tab}">
          <i data-lucide="eye" width="16" height="16"></i>
        </button>
      </div>
    `;
    });

    visibilityEls.hiddenTabsList.innerHTML = hiddenTabsHTML;
    renderIcons();
  }
}

// Handle clicks on the hidden tabs list in settings

visibilityEls.hiddenTabsList.addEventListener('click', (e) => {
  const btn = e.target.closest('.hidden-tab-show');
  if (!btn) return;

  showTab(btn.dataset.tab);
});

export function updateSettingsHiddenPanelsList() {
  if (hiddenPanels.length === 0) {
    visibilityEls.hiddenPanelsList.innerHTML = `<div class="hidden-panels-empty">${getTranslation('settings_hidden_panels_empty')}</div>`;
  } else {
    let hiddenPanelsHTML = ``;

    hiddenPanels.forEach((id) => {
      const panel = document.querySelector(`[data-hide-id="${id}"]`);
      if (!panel) return;

      const icon = panel.querySelector('[data-lucide]');
      const iconName =
        icon?.getAttribute('data-lucide') || panel.dataset.hideIcon;

      const iconHTML = icon
        ? icon.outerHTML
        : iconName
          ? `<i data-lucide="${iconName}" width="18" height="18"></i>`
          : '';

      hiddenPanelsHTML += `
      <div class="hidden-panel-item">
        ${iconHTML}
        <span>${getTranslation(panel.dataset.hideName) || panel.dataset.hideName}</span>
        <button class="hidden-panel-show" data-hide-id="${id}">
          <i data-lucide="eye" width="16" height="16"></i>
        </button>
      </div>
    `;
    });

    visibilityEls.hiddenPanelsList.innerHTML = hiddenPanelsHTML;
    renderIcons();
  }
}

// Handle clicks on the hidden panels list in settings

visibilityEls.hiddenPanelsList.addEventListener('click', (e) => {
  const btn = e.target.closest('.hidden-panel-show');
  if (!btn) return;

  showPanel(btn.dataset.hideId);
});
