// Enables privacy mode to hide sensitive values

const privacyEls = {
  toggle: document.getElementById('privacyToggle'),
};

function isPrivacyEnabled() {
  return localStorage.getItem('banana-privacy') !== 'off';
}

function applyPrivacyMode() {
  const enabled = isPrivacyEnabled();
  document.body.classList.toggle('privacy-mode', enabled);

  if (privacyEls.toggle) {
    privacyEls.toggle.classList.toggle('is-on', enabled);
    privacyEls.toggle.setAttribute('aria-checked', String(enabled));
  }

  document
    .querySelectorAll('.sensitive')
    .forEach((el) => el.classList.remove('revealed'));
}

function toggleSensitiveElement(e) {
  const el = e.target.closest?.('.sensitive');
  if (el) el.classList.toggle('revealed');
}

function togglePrivacy() {
  localStorage.setItem('banana-privacy', isPrivacyEnabled() ? 'off' : 'on');
  applyPrivacyMode();
}

export function initPrivacy() {
  document.addEventListener('click', toggleSensitiveElement);
  privacyEls.toggle?.addEventListener('click', togglePrivacy);

  applyPrivacyMode();
}
