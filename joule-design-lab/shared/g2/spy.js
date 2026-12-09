// Joule Generation 2 · expandable scrollspy
// A quiet column of dots on the left edge, one per section marked data-spy="Label".
//   · The active section's dot is larger and darker.
//   · When the cursor comes near (or keyboard focus enters), the dots stretch into short lines and
//     their labels fade in. Each line is a progress bar: finished sections are full, the current
//     one fills as you read, later ones stay muted. Scrolling back empties them again.
//   · When the cursor leaves, lines contract back into dots.
// No container, border or background. On touch / narrow screens a small pill at the bottom shows
// the current section and its progress, and opens the list when tapped.
import { ticker, scroll, pointer, clamp } from './core.js';
import { sound } from './sound.js';

export function initSpy({ startAfter = null } = {}) {
  const secs = [...document.querySelectorAll('[data-spy]')];
  if (secs.length < 2) return;
  secs.forEach((s, i) => { if (!s.id) s.id = 's-' + (i + 1); });
  const nav = document.createElement('nav');
  nav.className = 'g2-spy';
  nav.setAttribute('aria-label', 'Sections on this page');
  nav.innerHTML = `<ol>${secs.map((s) => `<li><a href="#${s.id}"><span class="g2-spy-slot"><span class="g2-spy-mark"><i></i></span></span><span class="g2-spy-label">${s.dataset.spy}</span></a></li>`).join('')}</ol>`;
  document.body.appendChild(nav);
  const marks = [...nav.querySelectorAll('li')];

  const pill = document.createElement('div');
  pill.className = 'g2-pill';
  pill.innerHTML = `<button type="button" aria-expanded="false" aria-label="Jump to a section"><span class="g2-pill-label"></span><span class="g2-pill-bar"><i></i></span></button>
    <ol hidden>${secs.map((s) => `<li><a href="#${s.id}">${s.dataset.spy}</a></li>`).join('')}</ol>`;
  document.body.appendChild(pill);
  const pBtn = pill.querySelector('button'), pList = pill.querySelector('ol');
  pBtn.addEventListener('click', () => { const on = pList.hidden; pList.hidden = !on; pBtn.setAttribute('aria-expanded', String(on)); sound.tick(); });
  pList.addEventListener('click', () => { pList.hidden = true; pBtn.setAttribute('aria-expanded', 'false'); });

  let expanded = false, active = -1, lastHover = -1;
  nav.addEventListener('focusin', () => setExpanded(true));
  nav.addEventListener('focusout', () => setTimeout(() => { if (!nav.contains(document.activeElement)) setExpanded(false); }, 0));
  marks.forEach((m, i) => m.addEventListener('pointerenter', () => { if (i !== lastHover) { lastHover = i; sound.tick(); } }));
  function setExpanded(on) { if (on === expanded) return; expanded = on; nav.classList.toggle('is-open', on); }

  ticker.add(() => {
    const h = innerHeight;
    let cur = 0;
    const ps = secs.map((s, i) => {
      const r = s.getBoundingClientRect();
      if (r.top <= h * 0.45) cur = i;
      return clamp((h * 0.45 - r.top) / Math.max(1, r.height));
    });
    // Visibility: fade in once the visitor has left the opening frame.
    const startEl = startAfter ? document.querySelector(startAfter) : null;
    const show = startEl ? startEl.getBoundingClientRect().bottom < h * 0.6 : scrollY > h * 0.3;
    nav.classList.toggle('is-shown', show); pill.classList.toggle('is-shown', show);
    if (cur !== active) {
      active = cur;
      marks.forEach((m, i) => { m.classList.toggle('is-active', i === cur); m.classList.toggle('is-done', i < cur); m.querySelector('a').toggleAttribute('aria-current', i === cur); });
      pill.querySelector('.g2-pill-label').textContent = secs[cur].dataset.spy;
    }
    marks.forEach((m, i) => m.style.setProperty('--p', i < cur ? 1 : i > cur ? 0 : ps[i].toFixed(3)));
    pill.style.setProperty('--p', ps[cur].toFixed(3));
    // Proximity: expand when the cursor is within reach of the column.
    if (pointer.fine && document.activeElement?.closest('.g2-spy') == null) {
      const r = nav.getBoundingClientRect();
      const near = pointer.px >= 0 && pointer.px < r.left + (expanded ? 230 : 70) && pointer.py > r.top - 50 && pointer.py < r.bottom + 50;
      setExpanded(near && show);
    }
  }, 5);
}
