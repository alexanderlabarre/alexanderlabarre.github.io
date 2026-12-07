// User preferences: theme, motion, effects, sound. Persisted in localStorage.
const KEY = 'joule.prefs';
const root = document.documentElement;
const listeners = new Set();

const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');

function load() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* private mode */ }
  return {
    theme: saved.theme === 'dark' ? 'dark' : 'light',
    motion: saved.motion || (reduceQuery.matches ? 'reduced' : 'full'),
    effects: saved.effects || 'high',
    sound: saved.sound === true,
  };
}

const state = load();

export const prefs = {
  get: (k) => state[k],
  all: () => ({ ...state }),
  set(k, v) {
    if (state[k] === v) return;
    state[k] = v;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
    apply();
    listeners.forEach((fn) => fn(k, v, state));
  },
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  get reducedMotion() { return state.motion === 'reduced'; },
  get lowEffects() { return state.effects === 'low'; },
};

function apply() {
  root.dataset.theme = state.theme;
  root.dataset.motion = state.motion;
  root.dataset.effects = state.effects;
  const meta = document.getElementById('meta-theme');
  if (meta) meta.content = state.theme === 'dark' ? '#0E1619' : '#F6F9F9';
}
apply();
