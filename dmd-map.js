/* FIG. 01 on the AI4S page: the Koopman–DMD landscape.
   Without JavaScript the chapter lists show every description.
   With it, clicking a dot or chip dims the rest of the picture, zooms the
   camera onto that region and shows a card joined to it by a leader line. */
(() => {
  const fig = document.querySelector('[data-dmd-explore]');
  if (!fig) return;
  const en = document.documentElement.lang.startsWith('en');
  const w = en ? {
    tour: '▶ Guided tour', pause: '❚❚ Pause tour', back: 'Back to overview', next: t => `Next: ${t} →`,
    count: (n, k) => `Seen ${n} / 10 · ${k} more to open`, done: 'All 10 seen ✓ The picture is complete',
    keys: 'Esc or “Back to overview” leaves focus · ← → move between parts',
    coach: '<b>Start with the ring</b>See how Koopman–DMD separates the dynamics'
  } : {
    tour: '▶ 自动导览', pause: '❚❚ 暂停导览', back: '回到总览', next: t => `下一个：${t} →`,
    count: (n, k) => `已看过 ${n} / 10 · 还有 ${k} 个等你点开`, done: '10 个都看过了 ✓ 图景已完整',
    keys: 'Esc 或“回到总览”退出聚焦 · ← → 切换',
    coach: '<b>从中间的环开始</b>看 Koopman–DMD 如何拆开动力学'
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrowMQ = matchMedia('(max-width: 860px)'), narrow = () => narrowMQ.matches;
  const stage = fig.querySelector('[data-stage]'), cam = fig.querySelector('[data-cam]');
  const focusImg = cam.querySelector('.dmd-focus'), hole = cam.querySelector('.dmd-hole');
  const tourBtn = fig.querySelector('[data-tour]'), progress = fig.querySelector('.dmd-progress');
  const num = s => s.trim().split(/\s+/).map(Number);

  // Read every part from the markup, in reading order.
  const R = {}, order = [];
  fig.querySelectorAll('.dmd-chapter').forEach((chap, ch) => {
    const chName = chap.querySelector('h4').lastChild.textContent;
    chap.querySelectorAll('li[data-note]').forEach(li => {
      const id = li.dataset.note, sub = li.querySelector('.dmd-note-sub');
      R[id] = {
        ch, chName, chip: li.querySelector('.dmd-chip'), r: num(li.dataset.region), spot: num(li.dataset.spot), fx: li.dataset.fx,
        t: li.querySelector('.dmd-chip').textContent, s: sub ? sub.textContent : '', p: li.querySelector('.dmd-note-text p').textContent
      };
      order.push(id);
    });
  });

  // Elements that only make sense with JavaScript.
  const make = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; };
  const spots = make('div', 'dmd-spots');
  order.forEach((id, i) => {
    const b = make('button', 'dmd-spot', '<span></span><em class="dmd-tip"></em>');
    b.type = 'button'; b.dataset.id = id; b.setAttribute('aria-label', R[id].t);
    b.querySelector('em').textContent = R[id].t;
    b.style.setProperty('--x', R[id].spot[0] * 100 + '%'); b.style.setProperty('--y', R[id].spot[1] * 100 + '%');
    b.style.setProperty('--d', i * 0.12 + 's');
    b.addEventListener('click', e => { e.stopPropagation(); stop(); show(id); });
    b.addEventListener('pointerenter', () => { if (!current) peek(id); });
    b.addEventListener('pointerleave', () => { if (!current) stage.classList.remove('is-peek'); });
    spots.append(b);
  });
  const coach = make('button', 'dmd-coach', w.coach); coach.type = 'button';
  cam.append(spots, coach);
  const ns = 'http://www.w3.org/2000/svg';
  const leader = document.createElementNS(ns, 'svg'); leader.setAttribute('class', 'dmd-leader'); leader.setAttribute('aria-hidden', 'true');
  const lead = document.createElementNS(ns, 'path'), dot = document.createElementNS(ns, 'circle'); dot.setAttribute('r', '3.5');
  leader.append(lead, dot); stage.append(leader);
  const card = make('div', 'dmd-card',
    '<span class="dmd-card-k"></span><h4></h4><p class="dmd-card-sub"></p><p class="dmd-card-p"></p>' +
    '<div class="dmd-card-actions"><button type="button" data-next></button><button type="button" data-back></button></div>');
  card.setAttribute('aria-live', 'polite');
  const [cK, cT, cS, cP] = ['.dmd-card-k', 'h4', '.dmd-card-sub', '.dmd-card-p'].map(q => card.querySelector(q));
  const nextBtn = card.querySelector('[data-next]'), backBtn = card.querySelector('[data-back]');
  backBtn.textContent = w.back;
  const keys = make('p', 'dmd-keys'); keys.textContent = w.keys; progress.after(keys);
  // On phones the card sits below the picture instead of over it.
  const placeCard = () => (narrow() ? stage.after(card) : stage.append(card));
  placeCard(); narrowMQ.addEventListener('change', () => { placeCard(); if (current) show(current); });
  tourBtn.textContent = w.tour;
  fig.classList.add('is-ready');

  const seen = new Set(); let current = null, timer = null, playing = false, leadTimer = null;
  const setCount = () => {
    const left = order.length - seen.size;
    progress.innerHTML = '';
    if (left) progress.textContent = w.count(seen.size, left);
    else progress.append(make('span', 'dmd-done', w.done));
  };
  setCount();

  function placeHole(id, s = 1) {
    const [rx, ry, rw, rh] = R[id].r, pad = 0.012;
    const L = (rx - pad) * 100, T = (ry - pad) * 100, Rr = (1 - rx - rw - pad) * 100, B = (1 - ry - rh - pad) * 100;
    Object.assign(hole.style, { left: L + '%', top: T + '%', width: (rw + 2 * pad) * 100 + '%', height: (rh + 2 * pad) * 100 + '%', borderRadius: 14 / s + 'px' });
    return [L, T, Rr, B];
  }
  function peek(id) { placeHole(id); stage.classList.add('is-peek'); }

  function show(id) {
    current = id; coach.classList.add('gone'); stage.classList.remove('is-peek');
    const d = R[id], [rx, ry, rw, rh] = d.r, pad = 0.012;
    const W = stage.clientWidth, H = stage.clientHeight;
    const side = narrow() ? 'none' : rx + rw / 2 > 0.5 ? 'left' : 'right';
    const s = Math.max(1, Math.min(0.5 / rw, 0.68 / rh, narrow() ? 2.2 : 2.6));
    const cxT = side === 'right' ? 0.35 * W : side === 'left' ? 0.65 * W : 0.5 * W;
    let tx = cxT - (rx + rw / 2) * W * s, ty = 0.5 * H - (ry + rh / 2) * H * s;
    tx = Math.min(0, Math.max(W - W * s, tx)); ty = Math.min(0, Math.max(H - H * s, ty));
    cam.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
    const [L, T, Rr, B] = placeHole(id, s);
    focusImg.style.clipPath = `inset(${T}% ${Rr}% ${B}% ${L}% round ${14 / s}px)`;
    hole.classList.remove('sweep'); void hole.offsetWidth; hole.classList.toggle('sweep', d.fx === 'sweep');
    stage.classList.add('is-focus'); stage.classList.toggle('show-orbit', d.fx === 'orbit');

    card.classList.remove('ready', 'left', 'right'); lead.classList.remove('ready'); dot.classList.remove('ready');
    card.classList.add(side === 'left' ? 'left' : 'right');
    cK.textContent = `0${d.ch + 1} · ${d.chName}`; cT.textContent = d.t; cS.textContent = d.s; cS.hidden = !d.s; cP.textContent = d.p;
    clearTimeout(leadTimer);
    leadTimer = setTimeout(() => {
      card.classList.add('ready');
      if (side === 'none') return;
      // Leader from the card edge to the nearest edge of the highlighted region, in stage coordinates.
      const hx0 = tx + (rx - pad) * W * s, hx1 = tx + (rx + rw + pad) * W * s, hy = ty + (ry + rh / 2) * H * s;
      const cr = card.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const cx = side === 'right' ? cr.left - sr.left : cr.right - sr.left, cy = cr.top - sr.top + cr.height / 2;
      const ex = side === 'right' ? hx1 : hx0, mx = (cx + ex) / 2;
      lead.setAttribute('d', `M${cx} ${cy} C${mx} ${cy} ${mx} ${hy} ${ex} ${hy}`);
      dot.setAttribute('cx', ex); dot.setAttribute('cy', hy);
      lead.classList.add('ready'); dot.classList.add('ready');
    }, reduce ? 0 : 650);

    seen.add(id);
    spots.querySelectorAll('.dmd-spot').forEach(el => el.classList.toggle('seen', seen.has(el.dataset.id)));
    order.forEach(i => {
      const c = R[i].chip;
      c.classList.toggle('seen', seen.has(i)); c.setAttribute('aria-pressed', String(i === id));
      c.classList.toggle('playing', playing && i === id);
    });
    const left = order.filter(i => !seen.has(i));
    const nextId = left.length ? order.slice(order.indexOf(id) + 1).find(i => !seen.has(i)) || left[0] : null;
    nextBtn.hidden = !nextId;
    if (nextId) { nextBtn.textContent = w.next(R[nextId].t); nextBtn.dataset.target = nextId; }
    setCount();
  }

  function overview() {
    current = null; clearTimeout(leadTimer);
    cam.style.transform = ''; focusImg.style.clipPath = '';
    stage.classList.remove('is-focus', 'show-orbit'); card.classList.remove('ready'); lead.classList.remove('ready'); dot.classList.remove('ready');
    order.forEach(i => { R[i].chip.setAttribute('aria-pressed', 'false'); R[i].chip.classList.remove('playing'); });
  }
  function stop() {
    playing = false; clearTimeout(timer); tourBtn.textContent = w.tour; tourBtn.setAttribute('aria-pressed', 'false');
    order.forEach(i => R[i].chip.classList.remove('playing'));
  }
  function step(i) {
    if (!playing) return;
    if (i >= order.length) { stop(); overview(); return; }
    show(order[i]); timer = setTimeout(() => step(i + 1), 3400);
  }

  order.forEach(id => R[id].chip.addEventListener('click', () => { stop(); show(id); }));
  coach.addEventListener('click', e => { e.stopPropagation(); stop(); show('operator'); });
  nextBtn.addEventListener('click', e => { e.stopPropagation(); stop(); show(nextBtn.dataset.target); });
  backBtn.addEventListener('click', e => { e.stopPropagation(); stop(); overview(); });
  fig.querySelector('[data-overview]').addEventListener('click', () => { stop(); overview(); });
  tourBtn.addEventListener('click', () => {
    coach.classList.add('gone');
    if (playing) { stop(); return; }
    playing = true; tourBtn.textContent = w.pause; tourBtn.setAttribute('aria-pressed', 'true');
    const start = current ? order.indexOf(current) + 1 : 0;
    step(start >= order.length ? 0 : start);
  });
  stage.addEventListener('click', e => {
    if (current && !e.target.closest('.dmd-card, .dmd-spot, .dmd-coach')) { stop(); overview(); }
  });
  // Keys act only while focus is inside the figure.
  fig.addEventListener('keydown', e => {
    if (e.key === 'Escape' && current) { stop(); overview(); }
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && current && !e.target.closest('input, textarea')) {
      e.preventDefault(); stop();
      const i = order.indexOf(current) + (e.key === 'ArrowRight' ? 1 : -1);
      show(order[(i + order.length) % order.length]);
    }
  });
  let resizeTimer = null;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (current) show(current); }, 120); });

  // First time the picture is in view: dots ripple in reading order, then the coach mark appears.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries, o) => {
      if (!entries[0].isIntersecting) return;
      o.disconnect();
      stage.classList.add('intro'); setTimeout(() => stage.classList.remove('intro'), 4000);
      setTimeout(() => { if (!seen.size) coach.classList.add('on'); }, reduce ? 0 : 1400);
    }, { threshold: 0.6 }).observe(stage);
  }
})();
