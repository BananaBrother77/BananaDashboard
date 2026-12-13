// Handles the built-in and custom color themes

const themeEls = {
  cards: document.querySelectorAll('.theme-card[data-theme]'),
  customSection: document.getElementById('customThemeSection'),
  primaryPicker: document.getElementById('customPrimaryPicker'),
  advanced: document.querySelector('.custom-advanced'),
  varGroups: document.getElementById('customVarGroups'),
  accentGroup: document.getElementById('customAccentGroup'),
  textGroup: document.getElementById('customTextGroup'),
  effectsGroup: document.getElementById('customEffectsGroup'),
  surfaceGroup: document.getElementById('customSurfaceGroup'),
  semanticGroup: document.getElementById('customSemanticGroup'),
  varRowTemplate: document.getElementById('customVarRowTemplate'),
  resetBtn: document.getElementById('customThemeResetBtn'),
};

const defaultAccentColor = '#7c58cc';
const savedTheme = localStorage.getItem('banana-theme');

themeEls.cards.forEach((card) => {
  // Remove 'active' class from all theme cards

  card.addEventListener('click', () => {
    switchTheme(card.dataset.theme);
  });
});

// This is so simple, I probably should've used AI to make it more complex

function removeActiveClassFromCards() {
  themeEls.cards.forEach((card) => {
    card.classList.remove('active');
  });
}

// Change the theme by changing the class of the body

function switchTheme(theme) {
  // Add active class to the matching theme card

  const card = document.querySelector(`.theme-card[data-theme="${theme}"]`);
  removeActiveClassFromCards();
  card.classList.add('active');

  // Remove all classes that start with 'theme-' from the body and add the new theme class

  document.body.classList.forEach((className) => {
    if (className.startsWith('theme-')) {
      document.body.classList.remove(className);
    }
  });

  if (theme === 'custom') {
    applyCustomTheme(readCustomTheme());
  } else {
    clearCustomThemeVars();
    document.body.classList.add(`theme-${theme}`);
  }

  localStorage.setItem('banana-theme', theme);
}

// Custom theme section

const CUSTOM_THEME_KEY = 'banana-custom-theme';
// THIS IS BIG
const THEME_VARS = {
  '--bg': { group: 'Surface', label: 'Background' },
  '--bg-elevated': { group: 'Surface', label: 'Background elevated' },
  '--surface': { group: 'Surface', label: 'Surface' },
  '--border': { group: 'Surface', label: 'Border' },
  '--text': { group: 'Text', label: 'Text' },
  '--text-secondary': { group: 'Text', label: 'Text secondary' },
  '--text-tertiary': { group: 'Text', label: 'Text tertiary' },
  '--accent': { group: 'Accent', label: 'Accent' },
  '--accent-tint': { group: 'Accent', label: 'Accent tint' },
  '--online-green': { group: 'Semantic', label: 'Online green' },
  '--offline-red': { group: 'Semantic', label: 'Offline red' },
  '--btn-text': { group: 'Semantic', label: 'Button text' },
  '--hover-bg': { group: 'Effects', label: 'Hover background' },
};

themeEls.primaryPicker.addEventListener('input', () => {
  const customTheme = readCustomTheme();
  customTheme.accent = themeEls.primaryPicker.value;
  localStorage.setItem(CUSTOM_THEME_KEY, JSON.stringify(customTheme));
  applyCustomTheme(customTheme);
});

function clearCustomThemeVars() {
  Object.keys(THEME_VARS).forEach((varName) => {
    document.body.style.removeProperty(varName);
  });
}

function applyCustomTheme({ accent, overrides }) {
  clearCustomThemeVars();
  document.body.classList.add('theme-custom');

  document.body.style.setProperty('--accent', accent);
  themeEls.primaryPicker.value = accent;
  Object.entries(overrides).forEach(([varName, color]) => {
    document.body.style.setProperty(varName, color);
  });

  loadCustomThemeVars();
}

function loadCustomThemeVars() {
  const span = document.createElement('span');
  document.body.appendChild(span);

  // Empty out the rows in each group before adding new ones

  [
    'surfaceGroup',
    'textGroup',
    'accentGroup',
    'semanticGroup',
    'effectsGroup',
  ].forEach((group) => {
    const groupEl = themeEls[group];
    groupEl.querySelector('.custom-var-group-rows').innerHTML = '';
  });

  // Create a row for each theme variable and set its value based on the computed style (I hate this)

  Object.keys(THEME_VARS).forEach((varName) => {
    const varRowClone = themeEls.varRowTemplate.content.cloneNode(true);
    const label = varRowClone.querySelector('.custom-var-label');
    const colorInput = varRowClone.querySelector('.custom-var-input');
    const resetBtn = varRowClone.querySelector('.custom-var-reset');

    label.textContent = THEME_VARS[varName].label;

    span.style.color = `var(${varName})`;
    const resolvedColor = getComputedStyle(span).color;

    const channels = getColorChannels(resolvedColor);
    const rgbChannels = resolvedColor.includes('srgb')
      ? channels.map((channel) => Math.round(channel * 255))
      : channels;

    const [r, g, b] = rgbChannels;
    colorInput.value = `#${valueToHex(r)}${valueToHex(g)}${valueToHex(b)}`;

    // Add cloned row to the appropriate group

    const groupEl = themeEls[`${THEME_VARS[varName].group.toLowerCase()}Group`];
    groupEl.querySelector('.custom-var-group-rows').appendChild(varRowClone);

    // Add event listener to update the CSS variable when the input value changes

    colorInput.addEventListener('input', () => {
      document.body.style.setProperty(varName, colorInput.value);

      // Save the updated variable to localStorage

      const customTheme = readCustomTheme();
      updateCustomThemeColor(customTheme, varName, colorInput.value);
      themeEls.primaryPicker.value = customTheme.accent;

      localStorage.setItem(CUSTOM_THEME_KEY, JSON.stringify(customTheme));
    });

    // Add event listener to reset the input value to the default when the reset button is clicked

    resetBtn.addEventListener('click', () => {
      const customTheme = readCustomTheme();
      updateCustomThemeColor(customTheme, varName, null);

      localStorage.setItem(CUSTOM_THEME_KEY, JSON.stringify(customTheme));
      applyCustomTheme(customTheme);
    });
  });

  span.remove();
}

function updateCustomThemeColor(customTheme, varName, color) {
  if (varName === '--accent') {
    customTheme.accent = color ?? defaultAccentColor;
  } else if (color === null) {
    delete customTheme.overrides[varName];
  } else {
    customTheme.overrides[varName] = color;
  }
}

// Convert RGB color string to an array of numbers

function getColorChannels(color) {
  const numbers = color.match(/-?\d*\.?\d+(?:e[+-]?\d+)?/gi);
  return numbers ? numbers.slice(0, 3).map(Number) : [];
}

// Convert a number to a two-digit hexadecimal string

function valueToHex(channel) {
  var hex = channel.toString(16);
  return hex.length == 1 ? '0' + hex : hex;
}

// Reset custom theme to default

themeEls.resetBtn.addEventListener('click', () => {
  localStorage.removeItem(CUSTOM_THEME_KEY);
  applyCustomTheme(readCustomTheme());
});

function readCustomTheme() {
  const savedCustomTheme =
    JSON.parse(localStorage.getItem(CUSTOM_THEME_KEY)) || {};

  return {
    accent: savedCustomTheme.accent || defaultAccentColor,
    overrides: savedCustomTheme.overrides || {},
  };
}

switchTheme(savedTheme || 'purple');
