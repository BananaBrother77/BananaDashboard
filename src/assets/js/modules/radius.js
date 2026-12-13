// Applies the saved corner radius

import { getTranslation } from '../translations.js';

const radiusEls = {
  slider: document.getElementById('radiusSlider'),
  value: document.getElementById('radiusValue'),
};

// Set the border radius of the dashboard based on the slider value

export function setRadius() {
  const value = Number(radiusEls.slider.value);

  radiusEls.value.textContent =
    value === 0 ? getTranslation('settings_radius_default') : `${value}px`;

  if (value === 0) {
    document.body.style.removeProperty('--radius');
  } else {
    document.body.style.setProperty('--radius', `${value}px`);
  }

  localStorage.setItem('banana-radius', value);
}

radiusEls.slider.value = localStorage.getItem('banana-radius') || '0';

radiusEls.slider.addEventListener('input', setRadius);
