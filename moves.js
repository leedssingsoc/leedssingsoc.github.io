/* "Moves" layer (Jarryl, 27 Dec 2026): the script half of moves.css. Nothing is stored or sent. */
(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* 1. Pick up a photo at the top: it leans with your speed, then springs back to its place. Sideways only on phones, so scrolling still works. */
  $$('.prints .print').forEach(el => {
    let id = null, x = 0, y = 0, vx = 0, vy = 0, r = 0, vr = 0, sx = 0, sy = 0, tx = 0, ty = 0, raf = 0, t0 = 0;
    const paint = () => { el.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`; el.style.rotate = r.toFixed(2) + 'deg'; };
    function step(t) {
      let dt = Math.min(.05, (t - t0) / 1000 || .016); t0 = t;
      const held = id !== null, k = held ? 900 : 170, c = held ? 52 : 15;
      for (; dt > 0; dt -= .008) { const h = Math.min(.008, dt);
        vx += ((tx - x) * k - vx * c) * h; vy += ((ty - y) * k - vy * c) * h; x += vx * h; y += vy * h;
        const lean = held ? Math.max(-22, Math.min(22, vx * .016)) : 0; vr += ((lean - r) * 260 - vr * 17) * h; r += vr * h; }
      if (!held && Math.abs(x) + Math.abs(y) + Math.abs(r) < .15 && Math.abs(vx) + Math.abs(vy) + Math.abs(vr) < 3) { raf = 0; x = y = r = vx = vy = vr = 0; el.style.translate = el.style.rotate = ''; el.classList.remove('held'); return; }
      paint(); raf = requestAnimationFrame(step);
    }
    el.addEventListener('dragstart', e => e.preventDefault());
    el.addEventListener('pointerdown', e => { if (e.button || id !== null || calm()) return; id = e.pointerId; try { el.setPointerCapture(id); } catch (x) {} sx = e.clientX - x; sy = e.clientY - y; tx = x; ty = y; el.classList.add('held'); if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(step); } });
    el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; tx = e.clientX - sx; ty = e.clientY - sy; });
    const drop = e => { if (e.pointerId === id) { id = null; tx = ty = 0; } };
    el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop); el.addEventListener('lostpointercapture', drop);
  });

  if (!('IntersectionObserver' in window)) return;
  const seen = (el, fn, o) => { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, o); io.observe(el); };

  /* 2. The colours go round twice when the word comes into view, then rest. */
  $$('.hue').forEach(h => seen(h, () => h.classList.add('go'), { threshold: 1 }));

  /* 8. How many things are coming up, until Events has been looked at. The number is counted from the cards. */
  const ev = $('#events'), n = ev ? $$('article.card', ev).filter(c => !c.hidden).length : 0;
  if (n) { const pop = () => { if ($('#intro')) return setTimeout(pop, 400);
      const bs = [$('.nav ul a[href="#events"]'), $('#menu-btn')].filter(Boolean).map(h => { const b = document.createElement('span'); b.className = 'badge'; b.innerHTML = `<span aria-hidden="true">${n}</span><span class="sr"> (${n} coming up)</span>`; h.append(b); return b; });
      seen(ev, () => bs.forEach(b => { b.classList.add('bye'); setTimeout(() => b.remove(), 220); }), { rootMargin: '0px 0px -40% 0px' }); };
    setTimeout(pop, 900); }

  /* 9. Partner filters: the list changes size fast then slows, and the cards glide to their new places. */
  const list = $('ul.sponsors'), filt = $('.spfilter'); let grow = null, after = null;
  if (list && filt) filt.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.closest('.spview') || list.hidden || calm() || !list.animate) return;
    const lis = $$(':scope > li', list), h0 = list.getBoundingClientRect().height, was = new Map(lis.filter(l => !l.hidden).map(l => [l, l.getBoundingClientRect()]));
    after = () => {
      if (grow) grow.cancel(); const h1 = list.getBoundingClientRect().height, o = { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' };
      if (Math.abs(h1 - h0) > 1) { list.style.overflow = 'clip'; list.style.overflowClipMargin = '14px'; const a = grow = list.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], o); a.onfinish = a.oncancel = () => { if (grow === a) { grow = null; list.style.overflow = list.style.overflowClipMargin = ''; } }; }
      lis.forEach(l => { if (l.hidden) return; const r = l.getBoundingClientRect(), w = was.get(l);
        if (!w) l.animate([{ opacity: 0, scale: .96 }, { opacity: 1, scale: 1 }], o); else if (Math.abs(w.left - r.left) + Math.abs(w.top - r.top) > 1) l.animate([{ translate: `${w.left - r.left}px ${w.top - r.top}px` }, { translate: '0 0' }], o); });
    };
  }, true);
  if (filt) filt.addEventListener('click', () => { const f = after; after = null; if (f) f(); });   // after the filter itself, before anything is drawn

  /* 10. Dots blink over a gallery photo while it loads, then the photo fades in. Quick loads never show them. */
  const io = new IntersectionObserver(es => es.forEach(({ target: im, isIntersecting }) => { if (!isIntersecting) return; io.unobserve(im); if (im.complete) return;
    setTimeout(() => { const box = im.parentElement; if (im.complete || !box || im.offsetHeight < 60) return;
      const d = document.createElement('span'); d.className = 'dotload'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<i></i><i></i><i></i>';
      const fit = () => { d.style.cssText = `left:${im.offsetLeft}px;top:${im.offsetTop}px;width:${im.offsetWidth}px;height:${im.offsetHeight}px`; }; fit(); box.append(d); const ro = 'ResizeObserver' in window ? new ResizeObserver(fit) : null; ro && ro.observe(im);
      const end = () => { ro && ro.disconnect(); d.classList.add('bye'); setTimeout(() => d.remove(), 460); }; im.addEventListener('load', end, { once: true }); im.addEventListener('error', () => { ro && ro.disconnect(); d.remove(); }, { once: true });
    }, 140); }), { rootMargin: '150px' });
  $$('.acover .ph, .album figure.print img').forEach(im => io.observe(im));

  /* Finishing something (all three join steps, the quiz, a round of Chope a seat) ends on a small burst of confetti. */
  function party(at) {
    if (calm() || !at || !at.animate) return;
    const r = at.getBoundingClientRect(), X = r.left + r.width / 2, Y = r.top + r.height / 2, box = document.createElement('div');
    box.className = 'party'; box.setAttribute('aria-hidden', 'true'); box.style.left = X + 'px'; box.style.top = Y + 'px'; (at.closest('dialog') || document.body).append(box);
    const o = box.getBoundingClientRect(); box.style.left = 2 * X - o.left + 'px'; box.style.top = 2 * Y - o.top + 'px';   // a pop-up can shift where "fixed" starts from
    const C = ['#D9343E', '#FFC72C', '#2A9D8F', '#F4F1E8', '#1F6F78']; let left = 26;
    for (let k = 0; k < 26; k++) {
      const p = document.createElement('i'), a = Math.random() * 6.28, d = 60 + Math.random() * 120, x = Math.cos(a) * d, y = Math.sin(a) * d * .8 - 50; p.style.background = C[k % 5]; box.append(p);
      p.animate([{ transform: 'translate(0,0) scale(.4)', opacity: 1 }, { transform: `translate(${x}px,${y}px) rotate(${a * 90}deg)`, opacity: 1, offset: .45, easing: 'ease-in' }, { transform: `translate(${x * 1.15}px,${y + 150}px) rotate(${a * 220}deg)`, opacity: 0 }],
        { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' }).onfinish = () => { if (!--left) box.remove(); };
    }
  }
  const ol = $('#join ol'); if (ol) ol.addEventListener('change', e => { if (e.target.checked && !$('input:not(:checked)', ol)) party($('.joinbar') || ol); });
  $$('dialog.quizbox .qz-body').forEach(b => new MutationObserver(m => { if (m.some(x => [...x.addedNodes].some(n => n.nodeType === 1 && n.matches('.qz-res')))) setTimeout(() => party($('.qz-res .big', b)), 180); }).observe(b, { childList: true }));
})();
