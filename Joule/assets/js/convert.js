// Joule converter: any amount of energy in joules, watt-hours and everyday terms.
// Equivalents use round, stated reference values (see the note under each converter).
const UNITS = { J: 1, kJ: 1e3, MJ: 1e6, GJ: 1e9, Wh: 3600, kWh: 3.6e6, kcal: 4184 };
const REFS = [
  { key: 'led', label: 'of a 10 W LED bulb', J: 10, fmt: 'time' },
  { key: 'phone', label: 'phone charges', J: 54_000, fmt: 'count' },  // ~15 Wh
  { key: 'kettle', label: 'litres of water brought to a boil', J: 396_000, fmt: 'count' }, // ~0.11 kWh from 15 °C, incl. kettle losses
  { key: 'ev', label: 'km of driving in a typical electric car', J: 612_000, fmt: 'count' }, // ~0.17 kWh/km
  { key: 'home', label: 'of an average US home’s electricity', J: (10_500 * 3.6e6) / (365 * 24 * 3600), fmt: 'time' }, // ~10,500 kWh a year ≈ 1.2 kW average
];

function human(n) {
  if (n === 0) return '0';
  const a = Math.abs(n);
  if (a >= 1e12) return (n / 1e12).toPrecision(3).replace(/\.?0+$/, '') + ' trillion';
  if (a >= 1e9) return (n / 1e9).toPrecision(3).replace(/\.?0+$/, '') + ' billion';
  if (a >= 1e6) return (n / 1e6).toPrecision(3).replace(/\.?0+$/, '') + ' million';
  if (a >= 100) return Math.round(n).toLocaleString('en-US');
  if (a >= 1) return n.toPrecision(3).replace(/\.0+$|(\.\d*?)0+$/, '$1');
  return n.toPrecision(2);
}

function duration(sec) {
  if (sec < 1) return `${(sec * 1000).toPrecision(2)} ms`;
  if (sec < 120) return `${human(sec)} seconds`;
  if (sec < 7200) return `${human(sec / 60)} minutes`;
  if (sec < 172800) return `${human(sec / 3600)} hours`;
  if (sec < 3.15e7 * 2) return `${human(sec / 86400)} days`;
  return `${human(sec / 3.156e7)} years`;
}

export function initConverters() {
  for (const root of document.querySelectorAll('[data-converter]')) {
    const amt = root.querySelector('[data-amt]');
    const unit = root.querySelector('[data-unit]');
    const range = root.querySelector('[data-range]');
    const outJ = root.querySelector('[data-out-j]');
    const outWh = root.querySelector('[data-out-wh]');
    const list = root.querySelector('[data-equiv]');
    const render = () => {
      const v = Math.max(0, parseFloat(amt.value) || 0);
      const J = v * UNITS[unit.value];
      outJ.textContent = `${human(J)} J`;
      const wh = J / 3600;
      outWh.textContent = wh >= 1000 ? `${human(wh / 1000)} kWh` : `${human(wh)} Wh`;
      if (list) list.innerHTML = REFS.map((r) => {
        const x = r.fmt === 'time' ? duration(J / r.J) : human(J / r.J);
        return `<li><strong>${x}</strong> <span>${r.label}</span></li>`;
      }).join('');
      if (range && document.activeElement !== range) range.value = String(Math.log10(Math.max(1, J)));
    };
    amt.addEventListener('input', render);
    unit.addEventListener('change', render);
    range?.addEventListener('input', () => {
      const J = Math.pow(10, +range.value);
      // Pick a readable unit for the slider position.
      const u = J >= 3.6e6 ? 'kWh' : J >= 3600 ? 'Wh' : 'J';
      unit.value = u;
      const v = J / UNITS[u];
      amt.value = v >= 100 ? Math.round(v) : +v.toPrecision(3);
      render();
    });
    render();
  }
}
