// Figure 1: pick an agent, see its part of the record. Reads the table on the page; sends and saves nothing.
(() => {
  const fig = document.getElementById('ntk');
  if (!fig) return;
  const pick = document.getElementById('ntk-pick'), bar = document.getElementById('ntk-bar');
  const part = document.getElementById('ntk-part'), say = document.getElementById('ntk-say');
  const rows = [...fig.querySelectorAll('tbody tr')];
  const whole = Math.max(...rows.map((r) => Number(r.dataset.n)));
  const buttons = [];
  const show = (i) => {
    rows.forEach((r, n) => { r.hidden = i >= 0 && n !== i; });
    buttons.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i + 1)));
    const count = i < 0 ? 0 : Number(rows[i].dataset.n);
    part.setAttribute('width', String(100 * count / whole));
    bar.hidden = i < 0;
    say.textContent = i < 0 ? 'Pick an agent to see its part of the index.'
      : count ? `${Math.round(100 * count / whole)}% of the index` : 'None of the index';
  };
  ['All agents', ...rows.map((r) => r.cells[0].textContent)].forEach((name, n) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = name;
    b.addEventListener('click', () => show(n - 1));
    buttons.push(b); pick.append(b);
  });
  pick.hidden = false; say.hidden = false; show(-1);
})();
