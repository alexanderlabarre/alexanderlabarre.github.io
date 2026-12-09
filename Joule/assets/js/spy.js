// Left-edge scrollspy. Each section is a dot; when the cursor comes near (or a link has keyboard
// focus) the dots stretch into progress lines with labels. Completed sections are full, the current
// one fills as you read, upcoming ones stay muted. On small screens it becomes a pill at the bottom
// of the screen that shows the current section and opens a list.
import { ticker, pointer, scroll } from './core.js';

export function initSpy() {
  const sections = [...document.querySelectorAll('[data-spy]')];
  if (sections.length < 3) return;
  const nav = document.createElement('nav');
  nav.className = 'spy'; nav.setAttribute('aria-label', 'Sections on this page');
  const ol = document.createElement('ol');
  const items = sections.map((s, i) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `#${s.id}`;
    a.innerHTML = `<span class="spy-mark" aria-hidden="true"><i></i></span><span class="spy-label">${s.dataset.spy}</span>`;
    li.appendChild(a); ol.appendChild(li);
    return { s, li, a, p: 0, near: 0 };
  });
  nav.appendChild(ol);

  // Mobile pill
  const pill = document.createElement('div');
  pill.className = 'spy-pill';
  pill.innerHTML = `<button type="button" aria-expanded="false" aria-controls="spy-sheet"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" class="trk"/><circle cx="10" cy="10" r="8" class="val" pathLength="100"/></svg><span class="pill-label"></span></button>
    <ol id="spy-sheet" hidden>${sections.map((s) => `<li><a href="#${s.id}">${s.dataset.spy}</a></li>`).join('')}</ol>`;
  const pillBtn = pill.querySelector('button'), sheet = pill.querySelector('ol'), pillLabel = pill.querySelector('.pill-label'), ring = pill.querySelector('.val');
  pillBtn.addEventListener('click', () => { sheet.hidden = !sheet.hidden; pillBtn.setAttribute('aria-expanded', String(!sheet.hidden)); });
  sheet.addEventListener('click', (e) => { if (e.target.closest('a')) { sheet.hidden = true; pillBtn.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('click', (e) => { if (!pill.contains(e.target)) { sheet.hidden = true; pillBtn.setAttribute('aria-expanded', 'false'); } });

  document.body.append(nav, pill);
  let active = -1, tops = [], lastLabel = '';
  function measure() { tops = sections.map((s) => { const r = s.getBoundingClientRect(); return { top: r.top + window.scrollY, h: r.height }; }); }
  measure(); addEventListener('resize', measure); new ResizeObserver(measure).observe(document.body);

  ticker.add(() => {
    const mid = scroll.y + innerHeight * 0.45;
    let idx = 0;
    tops.forEach((t, i) => { if (mid >= t.top) idx = i; });
    items.forEach((it, i) => {
      const t = tops[i];
      const p = i < idx ? 1 : i > idx ? 0 : Math.max(0, Math.min(1, (mid - t.top) / t.h));
      if (Math.abs(p - it.p) > 0.002) { it.p = p; it.li.style.setProperty('--p', p.toFixed(3)); }
    });
    if (idx !== active) {
      items.forEach((it, i) => {
        it.li.classList.toggle('is-active', i === idx);
        it.li.classList.toggle('is-done', i < idx);
        if (i === idx) it.a.setAttribute('aria-current', 'location'); else it.a.removeAttribute('aria-current');
      });
      active = idx;
    }
    // Proximity: near the left edge, the column opens; each item swells a little with closeness.
    const r = nav.getBoundingClientRect();
    const near = pointer.fine && pointer.px >= 0 && pointer.px < 190 && pointer.py > r.top - 80 && pointer.py < r.bottom + 80;
    nav.classList.toggle('is-near', near);
    if (near) items.forEach((it) => {
      const b = it.li.getBoundingClientRect();
      const d = Math.abs(pointer.py - (b.top + b.height / 2));
      it.li.style.setProperty('--n', Math.max(0, 1 - d / 90).toFixed(3));
    });
    // Hide over the hero, show once reading starts.
    nav.classList.toggle('is-shown', scroll.y > innerHeight * 0.5);
    pill.classList.toggle('is-shown', scroll.y > innerHeight * 0.5);
    const label = sections[idx].dataset.spy;
    if (label !== lastLabel) { pillLabel.textContent = label; lastLabel = label; }
    const total = (idx + items[idx].p) / sections.length;
    ring.style.strokeDashoffset = String(100 - total * 100);
  }, 5);
}
