// Handles renaming and restoring sidebar tabs and sections

import { navEls } from '../app.js';

const sidebarEls = {
  labels: document.querySelectorAll('.nav-section-label'),
};

// Hide nav section titles / dividers when all items in that section are hidden

export function applyNavSections() {
  sidebarEls.labels.forEach((label) => {
    const section = label.dataset.section;
    const items = document.querySelectorAll(
      `.nav-item[data-section="${section}"]`,
    );
    const divider = document.querySelector(
      `.sidebar-divider[data-section="${section}"]`,
    );

    const allHidden = [...items].every((item) =>
      item.classList.contains('hidden'),
    );

    label.classList.toggle('hidden', allHidden);
    divider.classList.toggle('hidden', allHidden);
  });
}

function beginRename(el, onCommit) {
  const oldText = el.textContent.trim();

  el.contentEditable = true;
  el.focus();

  // Select all text

  const selection = window.getSelection();
  const range = document.createRange();

  range.selectNodeContents(el);
  selection.removeAllRanges();
  selection.addRange(range);

  function onBlur() {
    el.removeEventListener('blur', onBlur);
    el.removeEventListener('keydown', onKeydown);

    el.contentEditable = false;
    const newText = el.textContent.trim();

    if (!newText) {
      el.textContent = oldText;
    } else if (newText !== oldText) {
      onCommit(newText);
    }
  }

  function onKeydown(e) {
    switch (e.key) {
      case 'Escape':
        el.textContent = oldText;
        el.blur();
        break;

      case 'Enter':
        e.preventDefault();
        el.blur();
        break;
    }
  }

  el.addEventListener('blur', onBlur);
  el.addEventListener('keydown', onKeydown);
}

// Sidebar section rename

let renamedSections =
  JSON.parse(localStorage.getItem('banana-renamed-sections')) || {};

sidebarEls.labels.forEach((label) => {
  label.addEventListener('dblclick', () => {
    beginRename(label, (newName) => {
      renamedSections[label.dataset.section] = newName;

      localStorage.setItem(
        'banana-renamed-sections',
        JSON.stringify(renamedSections),
      );
    });
  });
});

function loadRenamedSections() {
  sidebarEls.labels.forEach((label) => {
    const section = label.dataset.section;

    if (renamedSections[section]) {
      label.textContent = renamedSections[section];
    }
  });
}

loadRenamedSections();

// Sidebar tab rename

let renamedTabs = JSON.parse(localStorage.getItem('banana-renamed-tabs')) || {};

export function renameTab(tab) {
  const navLabel = document.querySelector(
    `.nav-item[data-tab="${tab}"] .nav-label`,
  );

  if (!navLabel) return;

  beginRename(navLabel, (newName) => {
    renamedTabs[tab] = newName;
    navLabel.removeAttribute('data-i18n');

    localStorage.setItem('banana-renamed-tabs', JSON.stringify(renamedTabs));
  });
}

export function loadRenamedTabs() {
  navEls.tabLabels.forEach((label) => {
    const tab = label.closest('.nav-item').dataset.tab;

    if (renamedTabs[tab]) {
      label.textContent = renamedTabs[tab];
      label.removeAttribute('data-i18n');
    }
  });
}

// Sidebar toggle (Ctrl/Cmd + B)

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
    const el = e.target;
    if (el.isContentEditable || el.matches('input, textarea')) return;

    e.preventDefault();
    document.body.classList.toggle('sidebar-collapsed');
  }
});
