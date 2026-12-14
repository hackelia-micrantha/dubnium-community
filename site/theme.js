(() => {
  'use strict';
  const key = 'dubnium.theme';
  const root = document.documentElement;
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const normalize = value => value === 'light' || value === 'dark' ? value : 'system';
  let mode = 'system';
  try { mode = normalize(window.localStorage.getItem(key)); } catch { /* optional preference */ }

  function apply() {
    const scheme = mode === 'system' ? (media.matches ? 'dark' : 'light') : mode;
    root.dataset.phyllotaxisScheme = scheme;
    if (themeColor) themeColor.content = scheme === 'dark' ? '#181a1b' : '#ffffff';
    const toggle = document.getElementById('theme-toggle');
    const state = document.getElementById('theme-state');
    if (toggle) toggle.setAttribute('aria-pressed', String(scheme === 'dark'));
    if (state) state.textContent = mode === 'system' ? `System: ${scheme}` : `Selected: ${scheme}`;
  }

  function select(next) {
    mode = normalize(next);
    try {
      if (mode === 'system') window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, mode);
    } catch { /* theme still works in this document */ }
    apply();
  }

  apply();
  media.addEventListener('change', () => { if (mode === 'system') apply(); });
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    try { if (event.storageArea !== window.localStorage) return; } catch { return; }
    mode = normalize(event.newValue);
    apply();
  });
  document.addEventListener('DOMContentLoaded', () => {
    const settings = document.getElementById('theme-settings');
    const toggle = document.getElementById('theme-toggle');
    const reset = document.getElementById('theme-system');
    if (!settings || !toggle || !reset) return;
    toggle.addEventListener('click', () => select(root.dataset.phyllotaxisScheme === 'dark' ? 'light' : 'dark'));
    reset.addEventListener('click', () => select('system'));
    apply();
    toggle.hidden = false;
    settings.hidden = false;
  });
})();
