// User preferences: theme, motion and sound, saved in localStorage.
// An inline script in each page's <head> applies them before first paint.
const KEY = 'joule.prefs';
const root = document.documentElement;
const listeners = new Set();
const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');

function load() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* storage unavailable */ }
  return {
    theme: saved.theme === 'dark' ? 'dark' : 'light',
    motion: saved.motion || (reduceQuery.matches ? 'reduced' : 'full'),
    sound: saved.sound === true,
  };
}

const state = load();

function apply() {
  root.dataset.theme = state.theme;
  root.dataset.motion = state.motion;
  const meta = document.getElementById('meta-theme');
  if (meta) meta.content = state.theme === 'dark' ? '#0B1113' : '#F5F4F0';
}

export const prefs = {
  get: (k) => state[k],
  set(k, v) {
    if (state[k] === v) return;
    state[k] = v;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
    apply();
    listeners.forEach((fn) => fn(k, v));
  },
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  get reduced() { return state.motion === 'reduced'; },
};

apply();
