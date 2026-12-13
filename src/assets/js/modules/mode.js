// Applies the light, dark, or OLED mode

const modeEls = {
  cards: document.querySelectorAll('.mode-card[data-mode]'),
};

function setMode(name) {
  modeEls.cards.forEach((card) => {
    card.classList.toggle('active', card.dataset.mode === name);
  });

  document.body.classList.remove('mode-dark', 'mode-light', 'mode-oled');
  document.body.classList.add(`mode-${name}`);
  localStorage.setItem('banana-mode', name);
}

export function initMode() {
  modeEls.cards.forEach((card) => {
    card.addEventListener('click', () => {
      setMode(card.dataset.mode);
    });
  });

  setMode(localStorage.getItem('banana-mode') || 'dark');
}
