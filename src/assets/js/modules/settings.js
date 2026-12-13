// Controls the settings page, search, and category navigation

const settingsEls = {
  navItems: document.querySelectorAll('.settings-nav-item'),
  panels: document.querySelectorAll('.settings-panel'),
  search: document.getElementById('settingsSearch'),
};

// Search for the settings tab

settingsEls.search.addEventListener('input', (e) => {
  const query = e.target.value;

  // Check if any panel's .textContent includes the search query and hide / show panels based on it

  settingsEls.panels.forEach((panel) => {
    const text = panel.textContent.toLowerCase();

    panel.classList.toggle('active', text.includes(query));
  });
});

export function switchSettingsCategory(category) {
  settingsEls.navItems.forEach((navItem) => {
    navItem.classList.toggle('active', navItem.dataset.category === category);
  });

  settingsEls.panels.forEach((panel) => {
    panel.classList.toggle(
      'active',
      category === 'all' || panel.dataset.category === category,
    );
  });
}

settingsEls.navItems.forEach((navItem) => {
  navItem.addEventListener('click', () => {
    switchSettingsCategory(navItem.dataset.category);
  });
});
