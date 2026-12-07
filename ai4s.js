/* FIG. 02 on the AI4S page: exact DMD run on synthetic lattice data.
   The numbers come from ai4s-dmd-data.js (scripts/make-dmd-data.py):
   for every snapshot count m the three DMD modes were computed with numpy. */
(() => {
  const fig = document.querySelector('[data-dmd-live]');
  const D = window.DMD_DATA;
  if (!fig || !D) return;
  const en = document.documentElement.lang.startsWith('en');
  const w = en
    ? { play: '▶ Play', pause: '❚❚ Pause', m: 'Snapshots', err: 'error', k: 'wavevector k' }
    : { play: '▶ 播放', pause: '❚❚ 暂停', m: '快照数', err: '误差', k: '波矢 k' };
  const css = getComputedStyle(document.documentElement);
  const token = name => css.getPropertyValue(name).trim();
  const rgb = hex => { const h = hex.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const colors = ['--color-fig-green', '--color-fig-warm', '--color-fig-violet'].map(token);
  const truthK = D.truth.map(t => t.k);
  const nearest = k => truthK.reduce((b, tk, i) => (Math.abs(tk - k) < Math.abs(truthK[b] - k) ? i : b), 0);
  const ns = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(ns, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent.append(n); return n;
  };
  const q = s => fig.querySelector(s);

  // 01 · Space–time heat map of Re ψ: positive green, negative rose.
  const cv = q('[data-heat]'), ctx = cv.getContext('2d'), img = ctx.createImageData(D.N, D.M), scan = q('[data-scan]');
  const pos = rgb(token('--color-fig-green')), neg = rgb(token('--color-rose')), zero = rgb(token('--color-white')), empty = rgb(token('--color-bg'));
  function paintHeat(m) {
    for (let n = 0; n < D.M; n++) for (let x = 0; x < D.N; x++) {
      const i = (n * D.N + x) * 4;
      let c = empty;
      if (n < m) {
        const v = Math.max(-1, Math.min(1, D.field[n][x] / 2.2)), t = Math.abs(v), end = v > 0 ? pos : neg;
        c = zero.map((z, j) => z + (end[j] - z) * t);
      }
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    scan.style.top = (m / D.M) * 100 + '%';
    scan.style.opacity = m >= D.M ? 0 : 1;
  }

  // 02 · Eigenvalues on the unit circle; dashed rings mark the true values.
  const C = q('[data-circle]'), cx = 110, cy = 110, rad = 82;
  const ax = el('g', { class: 'dmd-live-axes' }, C);
  el('line', { x1: 18, y1: cy, x2: 202, y2: cy }, ax); el('line', { x1: cx, y1: 18, x2: cx, y2: 202 }, ax);
  el('circle', { class: 'dmd-live-unit', cx, cy, r: rad }, C);
  el('text', { x: 204, y: cy - 6, 'text-anchor': 'end' }, ax).textContent = 'Re λ';
  el('text', { x: cx + 6, y: 26 }, ax).textContent = 'Im λ';
  const trails = colors.map(c => { const p = el('path', { class: 'dmd-live-trail' }, C); p.style.stroke = c; return p; });
  D.truth.forEach(t => {
    const a = -t.w * D.dt, r = rad * Math.exp(t.g * D.dt);
    el('circle', { class: 'dmd-live-truth', cx: cx + r * Math.cos(a), cy: cy - r * Math.sin(a), r: 7 }, C);
  });
  const dots = [0, 1, 2].map(() => el('circle', { class: 'dmd-live-dot', r: 6 }, C));

  // 03 · Band diagram with the true dispersion ω = −2J cos k.
  const B = q('[data-band]'), x0 = 34, x1 = 250, y0 = 18, y1 = 188;
  const X = k => x0 + ((k + Math.PI) / (2 * Math.PI)) * (x1 - x0), Y = om => y0 + ((2.4 - om) / 4.8) * (y1 - y0);
  const bx = el('g', { class: 'dmd-live-axes' }, B);
  el('path', { class: 'ax', d: `M${x0} ${y0}V${y1}H${x1}` }, bx);
  el('line', { x1: x0, y1: Y(0), x2: x1, y2: Y(0), 'stroke-dasharray': '2 3' }, bx);
  [['−π', -Math.PI], ['0', 0], ['π', Math.PI]].forEach(([s, k]) => { el('text', { x: X(k), y: y1 + 15, 'text-anchor': 'middle' }, bx).textContent = s; });
  el('text', { x: x1, y: y1 + 30, 'text-anchor': 'end' }, bx).textContent = w.k;
  el('text', { x: x0 - 6, y: Y(2) + 4, 'text-anchor': 'end' }, bx).textContent = '2J';
  el('text', { x: x0 - 6, y: Y(-2) + 4, 'text-anchor': 'end' }, bx).textContent = '−2J';
  el('text', { x: x0 + 6, y: y0 + 4 }, bx).textContent = 'ω';
  let band = '';
  for (let i = 0; i <= 120; i++) {
    const k = -Math.PI + (i / 120) * 2 * Math.PI;
    band += (i ? 'L' : 'M') + X(k).toFixed(1) + ' ' + Y(-2 * D.J * Math.cos(k)).toFixed(1);
  }
  el('path', { class: 'dmd-live-band', d: band }, B);
  const bdots = [0, 1, 2].map(() => el('circle', { class: 'dmd-live-dot', r: 6 }, B));

  const legend = q('[data-legend]'), mLabel = q('[data-m]'), range = q('[data-range]'), play = q('[data-play]');
  function draw(m) {
    paintHeat(m);
    const modes = D.steps[m];
    modes.forEach((d, i) => {
      const col = colors[nearest(d.k)], sz = 4 + (4 * d.amp) / modes[0].amp;
      dots[i].setAttribute('cx', cx + rad * d.re); dots[i].setAttribute('cy', cy - rad * d.im);
      bdots[i].setAttribute('cx', X(d.k)); bdots[i].setAttribute('cy', Y(Math.max(-2.4, Math.min(2.4, d.w))));
      [dots[i], bdots[i]].forEach(n => { n.style.fill = col; n.setAttribute('r', sz); });
    });
    // Each mode's eigenvalue path from m = 4 up to now.
    trails.forEach((tr, j) => {
      let p = '';
      for (let s = 4; s <= m; s++) {
        const d = D.steps[s].find(e => nearest(e.k) === j);
        if (d) p += (p ? 'L' : 'M') + (cx + rad * d.re).toFixed(1) + ' ' + (cy - rad * d.im).toFixed(1);
      }
      tr.setAttribute('d', p);
    });
    mLabel.textContent = `${w.m} m = ${m}`;
    legend.innerHTML = '';
    modes.forEach(d => {
      const j = nearest(d.k), s = document.createElement('span');
      s.style.setProperty('--c', colors[j]);
      const f = (x, n) => x.toFixed(n).replace('-', '−');
      s.textContent = `k = ${f(d.k / Math.PI, 2)}π · ω = ${f(d.w, 2)} (${w.err} ${Math.abs(d.w - D.truth[j].w).toFixed(2)})`;
      legend.append(s);
    });
  }

  let raf = null, last = 0;
  function stopPlay() { cancelAnimationFrame(raf); raf = null; play.textContent = w.play; play.setAttribute('aria-pressed', 'false'); }
  function tick(t) {
    if (t - last > 140) {
      last = t;
      const m = +range.value + 1;
      if (m > D.M) { stopPlay(); return; }
      range.value = m; draw(m);
    }
    raf = requestAnimationFrame(tick);
  }
  function startPlay() {
    if (+range.value >= D.M) range.value = 4;
    play.textContent = w.pause; play.setAttribute('aria-pressed', 'true');
    draw(+range.value); raf = requestAnimationFrame(tick);
  }
  range.addEventListener('input', () => { stopPlay(); draw(+range.value); });
  play.addEventListener('click', () => (raf ? stopPlay() : startPlay()));
  play.textContent = w.play;
  fig.classList.add('is-ready');

  // With reduced motion the finished result stays on screen; otherwise it plays once when first seen.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    draw(+range.value);
  } else {
    range.value = 4; draw(4);
    new IntersectionObserver((entries, o) => {
      if (entries[0].isIntersecting) { o.disconnect(); if (!raf && +range.value === 4) startPlay(); }
    }, { threshold: 0.25 }).observe(q('.dmd-live-grid'));
  }
})();
