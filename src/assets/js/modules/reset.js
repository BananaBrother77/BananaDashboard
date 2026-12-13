// Resets renamed tabs/sections and hidden tabs/panels

const resetEls = {
  resetNamesBtn: document.getElementById('resetNamesBtn'),
  resetHiddenTabsBtn: document.getElementById('resetHiddenTabsBtn'),
  resetHiddenPanelsBtn: document.getElementById('resetHiddenPanelsBtn'),
  resetAllBtn: document.getElementById('resetAllBtn'),
};

export function initResetButtons() {
  Object.values(resetEls).forEach((button) => {
    button.addEventListener('click', () => {
      clearSavedState(button.dataset.reset);
      window.location.reload();
    });
  });
}

function clearSavedState(action) {
  if (action === 'all') {
    localStorage.removeItem('banana-renamed-tabs');
    localStorage.removeItem('banana-renamed-sections');
    localStorage.removeItem('banana-hidden-tabs');
    localStorage.removeItem('banana-hidden-panels');
  } else {
    localStorage.removeItem(`banana-${action}`);
  }
}
