/* "Polish" layer (Jarryl, 27 Dec 2026). Search menu, undo toasts, swipe-down and phone-back for pop-ups, join steps, game sounds.
   Everything is read from the normal page markup, so new events, albums, partners and FAQs show up in the search by themselves.
   Saved in the visitor's browser only: 'sounds' (on/off). */
(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const count = n => { if (window.goatcounter && goatcounter.count) goatcounter.count({ path: n, event: true }); };
  const text = (s, r) => ($(s, r)?.textContent || '').replace(/\s+/g, ' ').trim();

  /* ---- Toasts, with an optional Undo ---- */
  let pile = [];   // newest first; older ones shrink and fade behind it (moves.css)
  const restack = () => pile.forEach((t, i) => { t.classList.remove('b1', 'b2', 'b3'); if (i) t.classList.add('b' + Math.min(i, 3)); t.inert = i > 0; });
  function toast(msg, undo) {
    const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.append(msg);
    if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Undo'; b.onclick = () => { undo(); hide(); }; t.append(b); }
    const hide = () => { t.classList.remove('on'); pile = pile.filter(x => x !== t); restack(); setTimeout(() => t.remove(), 340); };
    ($$('dialog[open]').pop() || document.body).append(t); void t.offsetWidth; t.classList.add('on'); pile = [t, ...pile.filter(x => x.isConnected)]; restack(); pile.slice(3).forEach(x => x.hide()); t.hide = hide; setTimeout(hide, undo ? 6000 : 2600);
  }
  $('#copy')?.addEventListener('click', e => { const b = e.currentTarget; setTimeout(() => { if (/^Copied/.test(b.textContent)) toast('Email address copied'); }, 120); });   // only when it really was copied
  // Clearing the Singlish translator can be undone.
  document.addEventListener('click', e => {
    if (!e.target.closest || !e.target.closest('[data-sg="clear"]')) return; const box = $('.sg-in'), was = box && box.value; if (!was || !was.trim()) return;
    setTimeout(() => toast('Text cleared', () => { box.value = was; box.dispatchEvent(new Event('input', { bubbles: true })); box.focus(); }), 0);
  }, true);

  /* ---- Pop-ups: swipe down to close, and the phone's back gesture closes the pop-up instead of leaving the site ---- */
  const wired = new WeakSet(), stack = []; let serial = 0;
  const useHistory = !('CloseWatcher' in window) && matchMedia('(pointer:coarse)').matches;   // Android Chrome already does this itself
  const ask = d => { if (d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close(); };
  const show = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function () {
    show.call(this); if (!wired.has(this)) { wired.add(this); swipe(this); this.addEventListener('close', () => left(this)); }
    if (!useHistory) return;
    const n = this._n = ++serial, st = { sheet: n }; stack.push(this);
    if (history.state && history.state.sheet) history.replaceState(st, ''); else history.pushState(st, '');
  };
  function left(d) { const i = stack.indexOf(d); if (i < 0) return; stack.splice(i, 1); if (!d.open && history.state && history.state.sheet === d._n) history.back(); }
  addEventListener('popstate', () => { const d = stack[stack.length - 1]; if (d && d.open && !(history.state && history.state.sheet === d._n)) ask(d); });
  function swipe(d) {
    let y0 = 0, x0 = 0, base = 0, on = 0, last = 0, lastT = 0, v = 0;
    const zone = t => t.closest('.sheet-top,.qz-top') || (d.matches('.sheet') && t.closest('.sheet-body') && $('.sheet-body', d).scrollTop <= 0 && !t.closest('video,button,a'));
    d.addEventListener('touchstart', e => { on = 0; if (innerWidth > 760 || e.touches.length > 1 || !zone(e.target)) return;
      base = new DOMMatrix(getComputedStyle(d).transform).m42 || 0; y0 = last = e.touches[0].clientY; x0 = e.touches[0].clientX; lastT = e.timeStamp; v = 0; on = 1; }, { passive: true });
    d.addEventListener('touchmove', e => { if (!on) return; const y = e.touches[0].clientY, dy = y - y0, dx = e.touches[0].clientX - x0;
      if (on === 1) { if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return; if (dy <= 0 || Math.abs(dx) > dy) { on = 0; return; } on = 2; d.classList.remove('back'); d.classList.add('dragging'); }
      e.preventDefault(); v = (y - last) / Math.max(1, e.timeStamp - lastT); last = y; lastT = e.timeStamp; d.style.transform = `translateY(${Math.max(0, base + dy)}px)`; }, { passive: false });
    const end = () => { if (on !== 2) { on = 0; return; } on = 0; const gone = last - y0 + base; d.classList.remove('dragging'); d.classList.add('back'); void d.offsetWidth;
      const away = gone > 120 || v > .55; d.style.transform = away ? 'translateY(100%)' : 'translateY(0)';
      const done = () => { if (on) return; if (away) d.close(); d.classList.remove('back'); if (away) setTimeout(() => { d.style.transform = ''; }, 200); else d.style.transform = ''; };
      calm() ? done() : setTimeout(done, 220); };
    d.addEventListener('touchend', end); d.addEventListener('touchcancel', end);
  }

  /* ---- Search menu: Ctrl K / Cmd K, "/" or the button in the menu bar ---- */
  const LENS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/></svg>';
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent), slot = $('.nav .join-top');
  if (slot) { const b = document.createElement('button'); b.type = 'button'; b.className = 'findbtn'; b.setAttribute('aria-haspopup', 'dialog'); b.innerHTML = LENS + `<span>Search</span><kbd aria-hidden="true">${mac ? '⌘' : 'Ctrl'} K</kbd><i class="sr">the site</i>`; b.onclick = () => openCmd(); slot.before(b); }
  const go = id => { const a = document.createElement('a'); a.href = '#' + id; a.hidden = true; document.body.append(a); a.click(); a.remove(); };
  const WORDS = { events: 'whats on party trip social calendar tickets', gallery: 'photos pictures videos albums', play: 'games fun', committee: 'team president vice treasurer secretary people who', sponsors: 'partners discounts deals food perks', faq: 'questions help', join: 'member membership sign up' };
  function items() {
    const out = [], add = (g, t, s, k, run, b) => t && out.push({ g, t, s: s || '', k: hay(t + ' ' + (s || '') + ' ' + (k || '') + ' ' + (b || '')), ct: hay(t), cs: hay(s || ''), b: (b || '').replace(/\s+/g, ' ').trim(), run });
    const mem = $('.join a[href*="memberships"]');
    $$('.events > article.card').filter(c => !c.hidden).forEach(c => add('Events', text('.ftitle', c), text('.chip.hot', c), 'event', () => go(c.id || 'events'), said(c)));
    // People: name, role, course and everything on their profile.
    $$('.team .member').forEach(m => add('People', text('h3', m), text('.role', m), 'committee team who', () => { const t = $('.mtoggle', m); if (t && t.getAttribute('aria-expanded') === 'false') t.click(); land(m); }, [text('.course', m), ...$$('.about div', m).map(d => text('dt', d) + ': ' + text('dd', d)), text('.says', m)].join('. ')));
    // Past events keep the details of their old event card (line-up, venue, prices).
    $$('.past .row').filter(x => !x.hidden).forEach(x => { const c = x.dataset.after && $(`.events > article.card[data-until="${x.dataset.after}"]`);
      add('Past events', text('h4', x), text('.when', x), 'past event', () => { if (!x.offsetParent) $('.pastmore')?.click(); land(x); }, text(':scope > div > p', x) + (c ? ' ' + said(c) : '')); });
    if (mem) add('Quick links', 'Become a member', 'LUU website ↗', 'join buy membership card', () => mem.click());
    add('Quick links', 'Follow us on Instagram', '@leedssingsoc ↗', 'insta contact message', () => $('.join a[href*="instagram.com"]').click());
    add('Quick links', 'Copy our email address', '', 'contact sponsor email', () => { go('sponsors'); $('#copy').click(); });
    [...$$('#menu a'), $('.nav .join-top')].filter(Boolean).forEach(a => { const id = a.getAttribute('href').slice(1); add('Sections', a.textContent.trim(), '', WORDS[id], () => go(id)); });
    $$('.ptile').forEach(t => add('Games', text('.pt-t', t), text('.pt-m', t), 'play game quiz translator', () => t.click(), (t.dataset.words || '') + ' ' + $$('dialog.quizbox').filter(d => text('b', d) === text('.pt-t', t)).map(d => d.textContent).join(' ')));
    if ($('.sponsors')) add('Quick links', 'Directions and trip times to our partners', '', 'train bus coach flight ferry drive walk travel route map transport how to get there', () => { go('sponsors'); setTimeout(() => $('.spview [data-v="map"]')?.click(), 600); });
    $$('ul.sponsors > li').forEach(li => { const n = text('b', li), dir = $('.links a[href*="google.com/maps"]', li); add('Partners', n, text('.deal strong', li), text('.type', li) + ' ' + (li.dataset.cat || '').replace('night', 'nightlife') + ' boba directions discount', () => {
      $('.spfilter button')?.click(); $('.spview [data-v="list"]')?.click(); li.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'center' }); const s = $('.sp', li); s.classList.remove('found'); void s.offsetWidth; s.classList.add('found'); (dir || $('a', li))?.focus({ preventScroll: true }); }, said(li)); });
    $$('.albums .acover').forEach(b => add('Albums', text('.t', b), text('.m .hand', b), 'photos album video', () => album(b)));
    // Every photo caption, photo description and video line inside the albums.
    const covers = $$('.albums .acover');
    $$('.album-store .album').forEach((al, i) => { const where = text('.album-title h3', al), day = text('.album-title .hand', al);
      $$('figure,.vid-cap', al).forEach(f => { if (f.matches('.vid-cap') && f.closest('figure')) return; const vid = $('video', f), row = f.closest('.vidrow'), cap = text('figcaption', f) || (f.matches('figure') ? '' : f.textContent.replace(/\s+/g, ' ').trim());
        const alt = vid ? vid.getAttribute('aria-label') || '' : $('img', f)?.alt || '', lines = vid && row ? $$('.vcaps li', row).map(l => l.textContent.trim()).join(' · ') : '';
        add(vid ? 'Videos' : 'Photos', cap || alt || where, where, day + ' ' + (vid ? 'video' : 'photo'), () => album(covers[i], f), [cap ? alt : '', lines].filter(Boolean).join('. ')); }); });
    $$('.faq details').forEach(d => add('Questions', text('summary', d), '', '', () => { d.open = true; land(d); }, $$(':scope > :not(summary)', d).map(x => x.textContent).join(' ')));
    add('Quick links', 'Privacy, terms and photo removal', '', 'legal cookies data gdpr accessibility delete', () => { location.href = 'privacy.html'; });
    // Whatever is left: any other sentence on the page, so nothing written here is out of reach.
    const seen = new Set(), NAMES = { top: 'Home', FOOTER: 'Bottom of the page' };
    $$('body > *:not(script):not(style):not(dialog):not(nav):not(.nav):not(.nextbar):not(.toast):not(#intro)').forEach(root => $$('h1,h2,h3,h4,p,li,dt,dd,figcaption,.pdesc,.q-lang,.bh-langs,.city,span,small,a,b', root).concat(root).forEach(el => {
      if (el.closest('.team .member,.reel,article.card,.past .row,ul.sponsors > li,.faq details,.albums,.album-store,.ptile,.nextup,.flap,script,style,button,[aria-hidden="true"]') || !el.offsetParent) return;
      if (!/^(H\d|P|LI|DT|DD|FIGCAPTION)$/.test(el.tagName) && el.closest('h1,h2,h3,h4,p,li,dt,dd,figcaption')) return;
      if ($('h1,h2,h3,h4,p,li,dt,dd,figcaption', el)) return; if (el.tagName === 'SPAN' && $('span', el)) return;
      const t = el.textContent.replace(/\s+/g, ' ').trim(), key = hay(t); if (t.length < 2 || !/[\p{L}\p{N}]/u.test(t) || seen.has(key)) return; seen.add(key);
      const sec = el.closest('section,header,footer'), name = sec ? NAMES[sec.id] || NAMES[sec.tagName] || text(`#menu a[href="#${sec.id}"]`) || text('h2', sec) : 'Home';
      out.push({ g: 'On the page', t, s: name, k: key, ct: '', cs: '', b: '', long: true, run: () => land(el) }); }));
    const band = $('.band'); if (band) new Set($$('span', band).map(x => x.textContent.trim())).forEach(t => t && out.push({ g: 'On the page', t, s: 'Moving strip', k: hay(t), ct: '', cs: '', b: '', long: true, run: () => land(band) }));
    $$('[id^="q-"][id$="-say"]').forEach(x => { const t = x.closest('p,li,div').textContent.replace(/\s+/g, ' ').trim(); out.push({ g: 'On the page', t, s: 'Phrase of the day', k: hay(t), ct: '', cs: '', b: '', long: true, run: () => land(x.closest('p,li,div')) }); });
    return out.concat(legal);
  }
  // All the words in an element, with a space between blocks and without buttons or live countdowns.
  function said(el) { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, n => n.parentElement.closest('button,script,style,.calbtn,[data-cd],.vidrow,video') ? 2 : 1), a = []; let n; while ((n = w.nextNode())) { const t = n.data.trim(); if (t) a.push(t); } return a.concat($$('img[alt],video[aria-label]', el).map(i => i.alt || i.getAttribute('aria-label') || '')).filter(Boolean).join(' '); }
  // Go to a spot on the page and ring it, correcting once pictures above have loaded.
  function land(el, box) {
    const to = b => el.scrollIntoView({ behavior: b, block: el.offsetHeight > innerHeight * .7 ? 'start' : 'center' }), seen = () => { const r = el.getBoundingClientRect(); return r.top > 60 && r.top < innerHeight * .6; };
    el.style.scrollMarginTop = '92px';
    to(calm() || box ? 'auto' : 'smooth'); let n = 0; const stop = () => clearInterval(t), t = setInterval(() => { if (++n > 5) return stop(); if (n > 2 && !seen()) to('auto'); }, 350);
    ['wheel', 'touchstart', 'keydown'].forEach(e => addEventListener(e, stop, { once: true, passive: true }));
    el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 3200);
  }
  function album(cover, spot) { cover.scrollIntoView({ block: 'center', behavior: 'auto' }); setTimeout(() => { cover.click(); if (spot) setTimeout(() => land(spot, true), calm() ? 60 : 520); }, 60); }
  // The privacy page is searched too. It's read once, the first time someone opens the search.
  let legal = [], asked = false;
  function readLegal() {
    if (asked) return; asked = true;
    fetch('privacy.html').then(r => r.ok ? r.text() : Promise.reject()).then(h => { const d = new DOMParser().parseFromString(h, 'text/html'); let id = '', head = 'Privacy and terms';
      $$('h2[id],main p,main li,body p,body li', d).filter((x, i, a) => a.indexOf(x) === i).forEach(x => { if (x.tagName === 'H2') { id = x.id; head = x.textContent.trim(); } if ($('p,li', x)) return; const t = x.textContent.replace(/\s+/g, ' ').trim(), at = id; if (t.length > 2) legal.push({ g: 'Privacy and terms', t, s: x.tagName === 'H2' ? '' : head, k: hay(t + ' ' + head), ct: x.tagName === 'H2' ? hay(t) : '', cs: '', b: '', long: true, run: () => { location.href = 'privacy.html' + (at ? '#' + at : ''); } }); });
      if (cmd && cmd.open) { all = items(); const q = $('input', cmd).value; if (q) draw(q); } }).catch(() => { asked = false; });
  }
  let cmd = null, list = [], cur = 0, all = [];
  function openCmd() {
    if (cmd && cmd.open) return cmd.close(); if ($('dialog[open]')) return;
    if (!cmd) {
      cmd = document.createElement('dialog'); cmd.className = 'cmd'; cmd.setAttribute('aria-label', 'Search the site');
      cmd.innerHTML = `<div class="cmd-top">${LENS}<input type="text" role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-label="Search the site" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="Search names, events, deals, photos"><button type="button" aria-label="Close search">×</button></div><div class="cmd-list" id="cmd-list" role="listbox" aria-label="Results"></div><div class="cmd-foot" aria-hidden="true"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>`;
      document.body.append(cmd); const inp = $('input', cmd);
      $('button', cmd).onclick = () => cmd.close(); cmd.addEventListener('click', e => { if (e.target === cmd) cmd.close(); const o = e.target.closest('[role=option]'); if (o) pick(+o.dataset.i); });
      cmd.addEventListener('pointermove', e => { const o = e.target.closest('[role=option]'); if (o && +o.dataset.i !== cur && e.pointerType === 'mouse') mark(+o.dataset.i, true); });
      inp.addEventListener('input', () => draw(inp.value));
      inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); mark((cur + 1) % list.length); } else if (e.key === 'ArrowUp') { e.preventDefault(); mark((cur - 1 + list.length) % list.length); } else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); pick(cur); } });
      cmd.addEventListener('close', () => document.documentElement.classList.remove('noscroll'));
    }
    all = items(); readLegal(); $('input', cmd).value = ''; draw(''); cmd.showModal(); document.documentElement.classList.add('noscroll'); $('input', cmd).focus(); count('open-search');
  }
  // Words are compared without accents or capitals, in any language. "K-pop", "kpop" and "k pop" all match.
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/['’‘]/g, '');
  const words = s => plain(s).split(/\s+/).map(x => x.replace(/[^\p{L}\p{M}\p{N}]/gu, '')).filter(Boolean);
  function hay(s) { const a = plain(s).replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim(), b = words(s).join(' '); return ' ' + a + (a === b ? '' : ' ' + b) + ' '; }
  const has = (h, a) => a.length < 3 && /^[a-z0-9]+$/.test(a) ? h.includes(' ' + a) : h.includes(a);   // one or two letters: starts of words only
  function score(x, w) {
    if (!w.every(a => has(x.k, a))) return 0;
    return w.reduce((n, a) => n + (x.ct.startsWith(' ' + a) ? 7 : x.ct.includes(' ' + a) ? 5 : x.cs.includes(' ' + a) ? 4 : has(x.ct, a) ? 3 : x.k.includes(' ' + a + ' ') ? 2 : x.k.includes(' ' + a) ? 1.5 : 1), x.long ? 0 : 1);
  }
  // A small typo ("Yadria", "haloween"): swap the word for the closest one that is really on the site.
  function near(a, v) {
    if (a.length < 4 || v.length < 3 || Math.abs(a.length - v.length) > 1) return false; let i = 0; while (i < a.length && a[i] === v[i]) i++;
    return a.slice(i + 1) === v.slice(i + 1) || a.slice(i + 1) === v.slice(i) || a.slice(i) === v.slice(i + 1) || (a[i] === v[i + 1] && a[i + 1] === v[i] && a.slice(i + 2) === v.slice(i + 2));
  }
  function mend(w) { const vocab = new Map(); all.forEach(x => x.k.split(' ').forEach(v => v && vocab.set(v, (vocab.get(v) || 0) + (x.long ? 1 : 3)))); return w.map(a => { if (all.some(x => has(x.k, a))) return a; let b = a, n = 0; vocab.forEach((c, v) => { if (c > n && near(a, v)) { b = v; n = c; } }); return b; }); }
  // The bit of the text that matched, so it's clear why a result is there.
  function bit(t, w, max) {
    if (t.length <= max) return t; const low = t.toLowerCase(); let i = -1; for (const a of w) { i = low.indexOf(a); if (i > -1) break; }
    if (i < 0) i = 0; let from = Math.max(0, i - Math.round(max * .35)); if (from) from = t.indexOf(' ', from) + 1; let to = Math.min(t.length, from + max); if (to < t.length) to = Math.max(t.lastIndexOf(' ', to), i + 1);
    return (from ? '… ' : '') + t.slice(from, to).trim() + (to < t.length ? ' …' : '');
  }
  function lit(el, t, w) { const re = w.length && new RegExp('(' + w.map(a => a.replace(/[^\p{L}\p{M}\p{N}]/gu, '')).filter(Boolean).sort((a, b) => b.length - a.length).join('|') + ')', 'giu'); (re ? t.split(re) : [t]).forEach((p, i) => { if (i % 2) { const m = document.createElement('mark'); m.textContent = p; el.append(m); } else el.append(p); }); }
  function draw(q) {
    let w = words(q), fixed = ''; const typed = w.length > 0, box = $('.cmd-list', cmd);
    if (!typed) list = all.filter(x => ['Events', 'Quick links', 'Sections', 'Games'].includes(x.g));
    else {
      const run = () => { const sc = new Map(all.map(x => [x, score(x, w)])), best = {}; list = all.filter(x => sc.get(x)); list.forEach(x => { best[x.g] = Math.max(best[x.g] || 0, sc.get(x)); }); list.sort((a, b) => best[b.g] - best[a.g] || (a.g < b.g ? -1 : a.g > b.g ? 1 : sc.get(b) - sc.get(a))); };
      run(); if (!list.length) { const m = mend(w); if (m.join() !== w.join()) { w = m; run(); if (list.length) fixed = m.join(' '); } } list = list.slice(0, 80);
    }
    if (!typed) { const ord = ['Events', 'Quick links', 'Sections', 'Games']; list.sort((a, b) => ord.indexOf(a.g) - ord.indexOf(b.g)); }
    box.textContent = ''; if (fixed) { const p = document.createElement('p'); p.className = 'cmd-fix'; p.textContent = `Showing results for “${fixed}”`; box.append(p); } if (!list.length) { const p = document.createElement('p'); p.className = 'cmd-none'; p.textContent = 'Nothing found. Try a shorter word, or ask us on Instagram.'; box.append(p); }
    let g = ''; list.forEach((x, i) => { if (x.g !== g) { g = x.g; const h = document.createElement('h3'); h.setAttribute('role', 'presentation'); h.textContent = g; box.append(h); }
      const o = document.createElement('div'); o.setAttribute('role', 'option'); o.id = 'cmd-' + i; o.dataset.i = i; const b = document.createElement('b'); lit(b, typed && x.long ? bit(x.t, w, 110) : x.t, typed ? w : []); if (typed && x.b && !w.every(a => has(x.ct, a) || has(x.cs, a))) { const e = document.createElement('em'); lit(e, bit(x.b, w.filter(a => !has(x.ct, a)), 90), w); b.append(e); } o.append(b); if (x.s) { const s = document.createElement('small'); s.textContent = x.s; o.append(s); } box.append(o); });
    cur = 0; mark(0); box.scrollTop = 0;
  }
  function mark(i, quiet) { cur = i || 0; $$('[role=option]', cmd).forEach((o, k) => { o.setAttribute('aria-selected', k === cur); if (k === cur && !quiet) o.scrollIntoView({ block: 'nearest' }); }); const inp = $('input', cmd); list.length ? inp.setAttribute('aria-activedescendant', 'cmd-' + cur) : inp.removeAttribute('aria-activedescendant'); }
  function pick(i) { const x = list[i]; if (!x) return; count('search-pick-' + x.g.toLowerCase().replace(/\s/g, '-')); cmd.addEventListener('close', () => setTimeout(x.run, 0), { once: true }); cmd.close(); }
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmd(); }
    else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); openCmd(); }
  });

  /* ---- Albums: left and right arrow keys, with the hint on the buttons ---- */
  const sheet = $('dialog.sheet');
  if (sheet) { const [nw, old] = $$('.sheet-nav button', sheet), k = c => { const x = document.createElement('kbd'); x.textContent = c; x.setAttribute('aria-hidden', 'true'); return x; }; nw.prepend(k('←')); nw.childNodes[1].textContent = ' Newer album'; old.append(k('→')); old.firstChild.textContent = 'Older album ';
    sheet.addEventListener('keydown', e => { if (e.target.closest('video')) return; if (e.key === 'ArrowLeft' && !nw.disabled) nw.click(); if (e.key === 'ArrowRight' && !old.disabled) old.click(); }); }

  /* ---- Join: tick the steps off, and see how little is left ---- */
  const ol = $('#join ol');
  if (ol) { const lis = $$('li', ol), bar = document.createElement('div'); bar.className = 'joinbar'; bar.innerHTML = '<span role="status"></span><i aria-hidden="true"></i>'; ol.before(bar); ol.classList.add('ticks');
    lis.forEach(li => { const l = document.createElement('label'), c = document.createElement('input'), s = document.createElement('span'); c.type = 'checkbox'; s.append(...li.childNodes); l.append(c, s); li.append(l); c.addEventListener('change', paint); });
    function paint() { const n = $$('input:checked', ol).length; $('span', bar).textContent = ['3 quick steps', '1 done, 2 to go', '2 done, just 1 to go', 'All done. See you soon!'][n]; bar.style.setProperty('--p', Math.max(.08, n / lis.length)); } paint(); }

  /* ---- Game sounds, made live in the browser. Off until someone turns them on. ---- */
  let ac = null, on = false; try { on = localStorage.getItem('sounds') === 'on'; } catch (e) {}
  const CUE = { tap: [[520, 0, .06]], good: [[660, 0, .07], [990, .06, .1]], bad: [[220, 0, .14]], win: [[523, 0, .1], [659, .1, .1], [784, .2, .22]] };
  function cue(n) { if (!on) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const t = ac.currentTime;
    CUE[n].forEach(([f, at, len]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t + at); g.gain.exponentialRampToValueAtTime(.12, t + at + .008); g.gain.exponentialRampToValueAtTime(.0001, t + at + len); o.connect(g).connect(ac.destination); o.start(t + at); o.stop(t + at + len + .02); }); } catch (e) {} }
  const games = $$('dialog.quizbox').filter(d => !d.matches('.sgt')), sw = [];
  games.forEach(d => { const b = document.createElement('button'); b.type = 'button'; b.className = 'snd'; $('.qz-x', d).before(b); sw.push(b);
    b.onclick = () => { on = !on; try { localStorage.setItem('sounds', on ? 'on' : 'off'); } catch (e) {} label(); cue('good'); };
    d.addEventListener('pointerdown', e => { const t = e.target.closest('.cg-t'); if (t) cue(t.dataset.s === 'free' ? 'good' : t.dataset.s === 'aunty' ? 'bad' : 'tap'); }, true);
    d.addEventListener('click', e => { if (e.target.closest('.qz-body button') && !e.target.closest('.cg-t')) cue('tap'); }, true);
    new MutationObserver(m => { if (m.some(x => [...x.addedNodes].some(n => n.nodeType === 1 && (n.matches('.qz-res') || $('.qz-res', n))))) cue('win'); }).observe($('.qz-body', d), { childList: true, subtree: true }); });
  function label() { sw.forEach(b => { b.textContent = on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', on); }); } label();
})();
