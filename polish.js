/* "Polish" layer (Jarryl, 27 Dec 2026). Search menu, undo toasts, swipe-down and phone-back for pop-ups, join steps, game sounds.
   Everything is read from the normal page markup, so new events, albums, partners and FAQs show up in the search by themselves.
   Saved in the visitor's browser only: 'sounds' (on/off). */
(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const count = n => { if (window.goatcounter && goatcounter.count) goatcounter.count({ path: n, event: true }); };
  const text = (s, r) => ($(s, r)?.textContent || '').replace(/\s+/g, ' ').trim();

  /* ---- Toasts, with an optional Undo ---- */
  let toastEl = null, toastT = 0;
  function toast(msg, undo) {
    if (toastEl) toastEl.remove(); clearTimeout(toastT);
    const t = toastEl = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.append(msg);
    if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Undo'; b.onclick = () => { undo(); hide(); }; t.append(b); }
    const hide = () => { t.classList.remove('on'); setTimeout(() => t.remove(), 220); };
    ($$('dialog[open]').pop() || document.body).append(t); void t.offsetWidth; t.classList.add('on'); toastT = setTimeout(hide, undo ? 6000 : 2600);
  }
  $('#copy')?.addEventListener('click', () => toast('Email address copied'));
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
    const out = [], add = (g, t, s, k, run) => t && out.push({ g, t, s: s || '', k: (t + ' ' + (s || '') + ' ' + (k || '')).toLowerCase(), run });
    const mem = $('.join a[href*="memberships"]');
    $$('.events > article.card').filter(c => !c.hidden).forEach(c => add('Events', text('.ftitle', c), text('.chip.hot', c), 'event ' + text('.venue b', c), () => go(c.id || 'events')));
    if (mem) add('Quick links', 'Become a member', 'LUU website ↗', 'join buy membership card', () => mem.click());
    add('Quick links', 'Follow us on Instagram', '@leedssingsoc ↗', 'insta contact message', () => $('.join a[href*="instagram.com"]').click());
    add('Quick links', 'Copy our email address', '', 'contact sponsor email', () => { go('sponsors'); $('#copy').click(); });
    [...$$('#menu a'), $('.nav .join-top')].filter(Boolean).forEach(a => { const id = a.getAttribute('href').slice(1); add('Sections', a.textContent.trim(), '', WORDS[id], () => go(id)); });
    $$('.ptile').forEach(t => add('Games', text('.pt-t', t), text('.pt-m', t), 'play game quiz translator', () => t.click()));
    $$('ul.sponsors > li').forEach(li => { const n = text('b', li), dir = $('.links a[href*="google.com/maps"]', li); add('Partners', n, text('.deal strong', li), text('.type', li) + ' ' + (li.dataset.cat || '') + ' boba directions discount', () => {
      $('.spfilter button')?.click(); $('.spview [data-v="list"]')?.click(); li.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'center' }); const s = $('.sp', li); s.classList.remove('found'); void s.offsetWidth; s.classList.add('found'); (dir || $('a', li))?.focus({ preventScroll: true }); }); });
    $$('.albums .acover').forEach(b => add('Albums', text('.t', b), text('.m .hand', b), 'photos album video', () => { b.scrollIntoView({ block: 'center', behavior: 'auto' }); setTimeout(() => b.click(), 60); }));
    $$('.faq details').forEach(d => add('Questions', text('summary', d), '', d.textContent.toLowerCase(), () => { d.open = true; go('faq'); }));
    add('Quick links', 'Privacy, terms and photo removal', '', 'legal cookies data gdpr accessibility delete', () => { location.href = 'privacy.html'; });
    return out;
  }
  let cmd = null, list = [], cur = 0, all = [];
  function openCmd() {
    if (cmd && cmd.open) return cmd.close(); if ($('dialog[open]')) return;
    if (!cmd) {
      cmd = document.createElement('dialog'); cmd.className = 'cmd'; cmd.setAttribute('aria-label', 'Search the site');
      cmd.innerHTML = `<div class="cmd-top">${LENS}<input type="text" role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-label="Search the site" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="Events, partners, photos, questions"><button type="button" aria-label="Close search">×</button></div><div class="cmd-list" id="cmd-list" role="listbox" aria-label="Results"></div><div class="cmd-foot" aria-hidden="true"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>`;
      document.body.append(cmd); const inp = $('input', cmd);
      $('button', cmd).onclick = () => cmd.close(); cmd.addEventListener('click', e => { if (e.target === cmd) cmd.close(); const o = e.target.closest('[role=option]'); if (o) pick(+o.dataset.i); });
      cmd.addEventListener('pointermove', e => { const o = e.target.closest('[role=option]'); if (o && +o.dataset.i !== cur && e.pointerType === 'mouse') mark(+o.dataset.i, true); });
      inp.addEventListener('input', () => draw(inp.value));
      inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); mark((cur + 1) % list.length); } else if (e.key === 'ArrowUp') { e.preventDefault(); mark((cur - 1 + list.length) % list.length); } else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); pick(cur); } });
      cmd.addEventListener('close', () => document.documentElement.classList.remove('noscroll'));
    }
    all = items(); $('input', cmd).value = ''; draw(''); cmd.showModal(); document.documentElement.classList.add('noscroll'); $('input', cmd).focus(); count('open-search');
  }
  const clean = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, '');
  function draw(q) {
    const w = clean(q).split(/\s+/).filter(Boolean), box = $('.cmd-list', cmd);
    if (!w.length) list = all.filter(x => ['Events', 'Quick links', 'Sections', 'Games'].includes(x.g));
    else { const s = x => { const k = clean(x.k), t = clean(x.t); return w.every(a => k.includes(a)) ? w.reduce((n, a) => n + (t.startsWith(a) ? 6 : (' ' + t).includes(' ' + a) ? 4 : t.includes(a) ? 2 : (' ' + k).includes(' ' + a) ? 1 : 0), 1) : 0; };
      const sc = new Map(all.map(x => [x, s(x)])), best = {}; list = all.filter(x => sc.get(x)); list.forEach(x => { best[x.g] = Math.max(best[x.g] || 0, sc.get(x)); }); list.sort((a, b) => best[b.g] - best[a.g] || (a.g < b.g ? -1 : a.g > b.g ? 1 : sc.get(b) - sc.get(a))); list = list.slice(0, 24); }
    if (!w.length) { const ord = ['Events', 'Quick links', 'Sections', 'Games']; list.sort((a, b) => ord.indexOf(a.g) - ord.indexOf(b.g)); }
    box.textContent = ''; if (!list.length) { const p = document.createElement('p'); p.className = 'cmd-none'; p.textContent = 'Nothing found. Try a shorter word, or ask us on Instagram.'; box.append(p); }
    let g = ''; list.forEach((x, i) => { if (x.g !== g) { g = x.g; const h = document.createElement('h3'); h.setAttribute('role', 'presentation'); h.textContent = g; box.append(h); }
      const o = document.createElement('div'); o.setAttribute('role', 'option'); o.id = 'cmd-' + i; o.dataset.i = i; const b = document.createElement('b'); b.textContent = x.t; o.append(b); if (x.s) { const s = document.createElement('small'); s.textContent = x.s; o.append(s); } box.append(o); });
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
    function paint() { const n = $$('input:checked', ol).length; $('span', bar).textContent = ['3 quick steps', '1 of 3 done', '2 of 3, almost there', 'All done. See you soon!'][n]; bar.style.setProperty('--p', n / lis.length); } paint(); }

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
