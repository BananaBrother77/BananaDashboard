// Handles tab navigation

import { api } from './api.js';
import { resources } from './modules/resources.js';
import { network } from './modules/network.js';
import { battery } from './modules/battery.js';

// Elements

export const navEls = {
  pageTitle: document.querySelector('.page-title'),
  titleBarTitle: document.querySelector('.title-bar-title'),
  tabButtons: document.querySelectorAll('.nav-item[data-tab]'),
  tabLabels: document.querySelectorAll('.nav-label'),
  tabContents: document.querySelectorAll('.tab-content'),
};

// Add a listener to all tab btns

navEls.tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

// Switch to a different tab

export function switchTab(tabName) {
  const tabButton = document.querySelector(`.nav-item[data-tab="${tabName}"]`);
  const tabContent = document.querySelector(
    `.tab-content[data-tab="${tabName}"]`,
  );

  if (!tabButton || !tabContent) return;

  // Remove active class from all tab buttons and div containers

  navEls.tabButtons.forEach((btn) => {
    btn.classList.remove('active');
  });

  navEls.tabContents.forEach((content) => content.classList.remove('active'));

  tabButton.classList.add('active');
  tabContent.classList.add('active');

  // Change window title

  const label = tabButton.querySelector('.nav-label');
  const text = label ? label.textContent.trim() : tabButton.textContent.trim();
  const windowTitle = `${text} | BananaDashboard`;

  navEls.pageTitle.textContent = text;
  navEls.titleBarTitle.textContent = windowTitle;
  api.setTitle(windowTitle);

  activateTab(tabName);
  history.replaceState(null, '', `?tab=${tabName}`);
}

// Activate tab processes when switching to them

const tabs = { resources, network, battery };

function activateTab(tabName) {
  for (const [name, tab] of Object.entries(tabs)) {
    if (name !== tabName && tab.active) {
      tab.destroy();
    }
  }

  const tab = tabs[tabName];
  if (tab && !tab.active) {
    const delay = tabName === 'resources' ? 100 : 0;
    setTimeout(() => tab.init(), delay);
  }
}

function getTabFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('tab') || 'overview';
}

export function initNavigation() {
  switchTab(getTabFromUrl());
}

document.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});
