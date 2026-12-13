// Adds the right-click menu for tabs and panels

import { navEls } from '../app.js';
import { renameTab } from './sidebar.js';
import { hidePanel, hideTab } from './visibility.js';

const menuEls = {
  menu: document.getElementById('contextMenu'),
  navActions: document.getElementById('contextNavActions'),
  panelActions: document.getElementById('contextPanelActions'),
};

// Open contextmenu when navtab is right-clicked

navEls.tabButtons.forEach((btn) => {
  btn.addEventListener('contextmenu', (e) => {
    e.preventDefault();

    if (btn.dataset.tab === 'settings') return;

    menuEls.menu.dataset.tab = btn.dataset.tab;

    menuEls.menu.hidden = false;
    menuEls.navActions.hidden = false;
    menuEls.panelActions.hidden = true;

    positionMenu(e);
  });
});

// Open contextmenu when a panel is right-clicked

document.addEventListener('contextmenu', (e) => {
  const panel = e.target.closest('[data-hideable]');
  if (!panel) return;

  e.preventDefault();

  menuEls.menu.dataset.hideId = panel.dataset.hideId;
  menuEls.menu.hidden = false;
  menuEls.navActions.hidden = true;
  menuEls.panelActions.hidden = false;

  positionMenu(e);
});

function positionMenu(e) {
  // Calculate the maximum left and top positions to ensure the context menu stays within the viewport

  const maxLeft =
    e.clientX > window.innerWidth - menuEls.menu.offsetWidth
      ? window.innerWidth - menuEls.menu.offsetWidth
      : e.clientX;
  const maxTop =
    e.clientY > window.innerHeight - menuEls.menu.offsetHeight
      ? window.innerHeight - menuEls.menu.offsetHeight
      : e.clientY;

  // Position the context menu at the mouse cursor

  menuEls.menu.style.left = maxLeft + 'px';
  menuEls.menu.style.top = maxTop + 'px';
}

// Hide context menu when clicking outside of it

document.addEventListener('click', (e) => {
  if (!menuEls.menu.contains(e.target)) {
    menuEls.menu.hidden = true;
  }
});

// Handle context menu item clicks

menuEls.menu.addEventListener('click', (e) => {
  const item = e.target.closest('.context-item');
  if (!item) return;

  const action = item.dataset.action;
  menuEls.menu.hidden = true;

  if (action === 'hide-tab') {
    hideTab(menuEls.menu.dataset.tab);
  } else if (action === 'rename') {
    renameTab(menuEls.menu.dataset.tab);
  } else if (action === 'hide-panel') {
    hidePanel(menuEls.menu.dataset.hideId);
  }
});
