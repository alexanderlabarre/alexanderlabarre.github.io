// Joule — entry point. Each feature is an independent module so new
// sections (products, support, etc.) can be added without touching others.
import { prefs } from './prefs.js';
import './smooth-scroll.js';
import { initNav } from './nav.js';
import { createWarp } from './warp.js';
import { initTypewriter } from './type.js';
import { initHero } from './hero.js';
import { initEnergyDemo } from './energy-demo.js';
import {
  initReveals, initCarousel, initScale, initMagnetic, initCopy, initSunCounter,
} from './widgets.js';

const safe = (name, fn) => {
  try { return fn(); } catch (err) { console.error(`[joule] ${name} failed`, err); }
};

safe('nav', initNav);
safe('typewriter', initTypewriter);
safe('reveals', initReveals);
const warp = safe('warp', createWarp) || { ripple() {}, setGlow() {}, setHeroTilt() {}, active: false };
safe('hero', () => initHero(warp));
safe('carousel', () => initCarousel(document.querySelector('[data-carousel]')));
safe('energy demo', () => initEnergyDemo(document.querySelector('[data-demo]')));
safe('joule scale', () => initScale(document.querySelector('[data-scale]')));
safe('magnetic', initMagnetic);
safe('copy', initCopy);
safe('sun counter', initSunCounter);

// Reveals switch on/off live when the motion preference changes
prefs.on((key) => {
  if (key === 'motion') document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in'));
});

console.log('%cJoule', 'font: 600 28px system-ui; color: #307C82', '\nCurious how this works? So are we. connect.joule@gmail.com');
