/* "Fly there": 3D directions to a partner from anywhere in the world (Jarryl, 25 Dec 2026). Loaded only when someone taps Directions.
   This file is open source under the MIT licence (a condition of the free Transitous timetable service).
   Free services, no keys, light use only:
     MapLibre GL (vendor/) + OpenFreeMap 3D map · FOSSGIS walking and driving routes (routing.openstreetmap.de)
     Transitous (transitous.org): real bus, tram, train, coach and metro times · postcodes.io: UK postcodes · airports.json (OurAirports, public domain)
     air.json: which airlines link each airport to Leeds, from github.com/Jonty/airline-route-data (rebuild with tools/make_air.py, about twice a year)
   Times of trains and buses are real timetables. PRICES ARE ESTIMATES from the FARES rules below (sources checked 25 Dec 2026); flights are an
   estimate from distance. Always keep the words that say so. The visitor's position is asked for only when they tap, sent only to the route services
   and never stored. window.flyThere({ name, type, deals, logo, tint, ll:[lat,lon], maps }) opens it. */
(function () {
  const LIB = 'vendor/maplibre/maplibre-gl.min.';
  const PLACES = { uni: { ll: [53.80690, -1.55620], label: 'Leeds University Union' }, station: { ll: [53.79560, -1.54760], label: 'Leeds train station' } };
  const BASE = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '');
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const count = p => { if (window.goatcounter && goatcounter.count) goatcounter.count({ path: p, event: true }); };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* Geometry. Points are [lon, lat]. */
  const R = 6371000, rad = Math.PI / 180;
  const dist = (a, b) => { const h = Math.sin((b[1] - a[1]) * rad / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin((b[0] - a[0]) * rad / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(h))); };
  const bearing = (a, b) => (Math.atan2((b[0] - a[0]) * Math.cos((a[1] + b[1]) / 2 * rad), b[1] - a[1]) / rad + 360) % 360;
  const turn = (a, b) => ((b - a + 540) % 360) - 180;
  const metres = m => m >= 99500 ? Math.round(m / 1000).toLocaleString('en-GB') + ' km' : m >= 950 ? (m / 1000).toFixed(1) + ' km' : Math.max(10, Math.round(m / 10) * 10) + ' m';
  const spoken = m => m >= 950 ? (m / 1000).toFixed(1).replace(/\.0$/, '') + ' kilometres' : Math.max(10, Math.round(m / 10) * 10) + ' metres';
  const hm = s => { const m = Math.max(1, Math.round(s / 60)), h = Math.floor(m / 60); return h ? h + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min'; };
  const hmSay = s => { const m = Math.max(1, Math.round(s / 60)), h = Math.floor(m / 60); return [h && h + (h > 1 ? ' hours' : ' hour'), m % 60 && m % 60 + ' minutes'].filter(Boolean).join(' '); };
  const LDS = 'Europe/London';
  const clock = (t, tz) => { try { const o = { timeZone: tz || LDS }, d = new Date(t), day = x => x.toLocaleDateString('en-GB', { ...o, weekday: 'short', day: 'numeric', month: 'short' }), c = d.toLocaleTimeString('en-GB', { ...o, hour: '2-digit', minute: '2-digit' }); return day(d) === day(new Date()) ? c : c + ' ' + day(d); } catch (e) { return clock(t); } };
  const thin = (p, n) => p.length <= n ? p : p.filter((x, i) => i % Math.ceil(p.length / n) === 0 || i === p.length - 1);
  function decode(str, prec) { const f = 10 ** prec, out = []; let i = 0, la = 0, lo = 0; const next = () => { let r = 0, sh = 0, b; do { b = str.charCodeAt(i++) - 63; r += (b & 31) * 2 ** sh; sh += 5; } while (b >= 32); return r % 2 ? -(r + 1) / 2 : r / 2; }; while (i < str.length) { la += next(); lo += next(); out.push([lo / f, la / f]); } return out; }
  function arc(a, b, n = 90) { // great circle, longitudes kept continuous across the date line
    const v = p => [Math.cos(p[1] * rad) * Math.cos(p[0] * rad), Math.cos(p[1] * rad) * Math.sin(p[0] * rad), Math.sin(p[1] * rad)], A = v(a), B = v(b), w = dist(a, b) / R || 1e-9, out = []; let last = a[0];
    for (let i = 0; i <= n; i++) { const t = i / n, x = Math.sin((1 - t) * w) / Math.sin(w), y = Math.sin(t * w) / Math.sin(w), p = [0, 1, 2].map(k => A[k] * x + B[k] * y); let lo = Math.atan2(p[1], p[0]) / rad; while (lo - last > 180) lo -= 360; while (lo - last < -180) lo += 360; last = lo; out.push([lo, Math.atan2(p[2], Math.hypot(p[0], p[1])) / rad]); }
    return out; }

  const css = `
dialog.fly{border:0;padding:0;margin:auto;width:min(1180px,100vw);max-width:100vw;height:min(92vh,100%);max-height:100dvh;border-radius:18px;overflow:hidden;background:#E9EDEB;color:var(--ink);font-family:var(--body);box-shadow:0 30px 80px rgba(0,0,0,.35)}
dialog.fly::backdrop{background:rgba(8,20,23,.6);backdrop-filter:blur(3px)}
@media (max-width:760px){dialog.fly{width:100vw;height:100dvh;border-radius:0;margin:0}}
.fly-map{position:absolute!important;inset:0}
.fly .maplibregl-canvas:focus-visible{outline:none}
.fly button,.fly a{touch-action:manipulation}
.fly :is(button,a,summary):focus-visible{outline:3px solid var(--red);outline-offset:3px}
.fly-x,.fly-v{all:unset;cursor:pointer;position:absolute;z-index:3;right:14px;top:calc(14px + env(safe-area-inset-top,0px));width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-size:24px;background:#fff;box-shadow:0 4px 16px rgba(14,42,47,.22)}
.fly-turn{position:absolute;z-index:2;left:14px;top:calc(14px + env(safe-area-inset-top,0px));max-width:calc(100% - 86px);display:flex;align-items:center;gap:14px;padding:12px 20px 12px 14px;border-radius:14px;background:#0E2A2F;color:#fff;box-shadow:0 8px 26px rgba(14,42,47,.32)}
.fly-turn[hidden],.fly-card [hidden]{display:none!important}
.fly-turn svg{width:38px;height:38px;flex:none;fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.fly-turn b{display:block;font:800 21px/1.15 var(--display);text-wrap:balance}
.fly-turn span{display:block;font-size:15px;font-variant-numeric:tabular-nums}
.fly-card{position:absolute;z-index:2;left:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));width:min(370px,calc(100% - 28px));box-sizing:border-box;max-height:70%;overflow:auto;padding:16px;border-radius:16px;background:#fff;box-shadow:0 12px 34px rgba(14,42,47,.26)}
.fly-who{display:grid;grid-template-columns:64px 1fr;gap:14px;align-items:center}
.fly-who .fl{width:64px;height:64px;border-radius:12px;display:grid;place-items:center;overflow:hidden;border:1px solid var(--line);box-sizing:border-box}
.fly-who .fl img{width:52px;height:52px;object-fit:contain}
.fly-who h3{font:800 23px/1.08 var(--display);margin:0}
.fly-who p{margin:3px 0 0;font-size:14px;line-height:1.35;color:var(--muted)}
.fly-deal{margin:12px 0 0;font-weight:800;color:var(--red-ink);line-height:1.35}
.fly-say{margin:12px 0 0;font-size:15px;line-height:1.45}
.fly-go{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
.fly-go button,.fly-go a{all:unset;box-sizing:border-box;cursor:pointer;text-align:center;font-weight:700;font-size:15px;line-height:1.2;padding:12px 10px;border-radius:10px;border:1.5px solid var(--ink);color:var(--ink);transition:scale .14s cubic-bezier(.23,1,.32,1)}
.fly-go :is(button,a):active{scale:.97}
.fly-go .main{grid-column:1/-1;background:var(--red);border-color:var(--red);color:#fff;font-size:16px;padding:14px 10px}
.fly-g{display:inline-block;margin-top:12px;font-weight:700;font-size:15px;color:var(--red-ink)}
.fly-steps{margin-top:12px;font-size:15px}.fly-steps summary{cursor:pointer;font-weight:700}
.fly-steps ol{margin:8px 0 0;padding-left:22px;display:grid;gap:6px;line-height:1.35}
.fly-priv{margin:10px 0 0;font-size:13px;line-height:1.4;color:var(--muted)}
.fly-dot{width:22px;height:22px;border-radius:50%;background:var(--red);border:4px solid #fff;box-sizing:border-box;box-shadow:0 3px 10px rgba(14,42,47,.45)}
.fly-dot::after{content:"";position:absolute;inset:-14px;border-radius:50%;background:rgba(217,52,62,.28);animation:fly-pulse 1.6s ease-out infinite}
@keyframes fly-pulse{from{transform:scale(.4);opacity:1}to{transform:scale(1.25);opacity:0}}
.fly-pin i{display:grid;place-items:center;width:58px;height:58px;box-sizing:border-box;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:4px solid var(--red);box-shadow:0 10px 22px rgba(14,42,47,.35);overflow:hidden}
.fly-pin img{width:38px;height:38px;object-fit:contain;transform:rotate(45deg)}
.fly-pin.drop i{animation:fly-drop .6s cubic-bezier(.3,1.5,.5,1)}
@keyframes fly-drop{from{transform:translateY(-90px) rotate(-45deg);opacity:0}to{transform:rotate(-45deg);opacity:1}}

.fly-v{cursor:pointer;width:auto;white-space:nowrap;position:absolute;z-index:3;right:68px;top:calc(14px + env(safe-area-inset-top,0px));height:44px;padding:0 14px 0 11px;border-radius:22px;display:flex;align-items:center;gap:7px;font-weight:700;font-size:15px;background:#fff;box-shadow:0 4px 16px rgba(14,42,47,.22)}
.fly-v svg{flex:none;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.fly-v[aria-pressed=true]{background:#0E2A2F;color:#fff}
.fly-turn{top:calc(70px + env(safe-area-inset-top,0px));max-width:min(430px,calc(100% - 28px));box-sizing:border-box}
.fly-find{display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:10px}
.fly-find label{grid-column:1/-1;font-size:14px;font-weight:700}
.fly-find input{min-width:0;box-sizing:border-box;width:100%;font:16px var(--body);padding:11px 12px;border:1.5px solid var(--line);border-radius:10px;color:var(--ink);background:#fff}
.fly-find button{all:unset;cursor:pointer;font-weight:700;padding:0 16px;border-radius:10px;background:var(--ink);color:#fff}
.fly-places{grid-column:1/-1;display:grid;gap:6px}.fly-places:empty{display:none}.fly-find .fly-when{grid-column:1/-1;-webkit-appearance:none;appearance:none;min-height:46px}
.fly-places button{background:#F1F4F3;color:var(--ink);padding:10px 12px;font-size:15px;line-height:1.3}
.fly-places small{display:block;font-weight:400;color:var(--muted)}
.fly-opts{display:grid;gap:8px;margin-top:12px}
.fly-opts button{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:30px 1fr auto;gap:2px 11px;align-items:center;padding:11px 12px;border:1.5px solid var(--line);border-radius:12px;background:#fff;transition:scale .14s cubic-bezier(.23,1,.32,1)}
.fly-opts button:active{scale:.98}
.fly-opts svg{width:28px;height:28px;grid-row:1/3;fill:none;stroke:var(--red);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.fly-opts b{font-size:16px;line-height:1.2}.fly-opts em{text-align:right;font-style:normal;font-weight:800;font-size:16px;font-variant-numeric:tabular-nums;white-space:nowrap}
.fly-opts small{font-size:13.5px;line-height:1.35;color:var(--muted)}.fly-opts small+small{text-align:right;color:var(--ink);font-weight:700}
@media (hover:hover) and (pointer:fine){.fly-opts button:hover{border-color:var(--ink)}}
.fly-opts section{display:grid;gap:6px}.fly-opts section+section,.fly-opts section+.solo,.fly-opts .solo+section{margin-top:8px}
.fly-opts h4{display:flex;align-items:center;gap:8px;margin:0;font:800 17px/1.2 var(--display)}.fly-opts h4 svg{width:24px;height:24px}
.fly-opts .firms{text-align:left!important;white-space:normal!important;font-weight:400!important;color:var(--muted)!important}
.fly-opts p{margin:4px 0 0;font-size:14px;font-weight:700}
.fly-opts section button{grid-template-columns:1fr auto;padding:9px 12px}
.fly-opts section b{font-variant-numeric:tabular-nums}.fly-opts i{font-style:normal;font-size:12.5px;font-weight:700;color:var(--red-ink);background:#FBE9EA;border-radius:6px;padding:2px 6px;margin-left:7px;white-space:nowrap}
.fly-opts small+small{align-self:start;white-space:nowrap}
.fly-opts section .more{display:block;text-align:center;font-weight:700;font-size:15px;border-style:dashed;min-height:44px}
.fly-steps li small{display:block;color:var(--muted);font-size:13.5px}
.fly-note{margin:10px 0 0;font-size:13px;line-height:1.4;color:var(--muted)}
.fly-more{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:10px}.fly-more a{font-weight:700;font-size:14.5px;color:var(--red-ink)}
.fly-ride{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#0E2A2F;border:3px solid #fff;box-sizing:border-box;box-shadow:0 5px 16px rgba(14,42,47,.45)}
.fly-ride svg{width:24px;height:24px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
@media (max-width:760px){.fly-card{left:10px;width:calc(100% - 20px);bottom:calc(10px + env(safe-area-inset-bottom,0px));max-height:64%}.fly .maplibregl-ctrl-bottom-right{bottom:auto;top:176px}.fly.moving .fly-card{padding:12px 14px}.fly.moving .fly-who{grid-template-columns:44px 1fr}.fly.moving .fly-who .fl{width:44px;height:44px}.fly.moving .fly-who .fl img{width:36px;height:36px}.fly.moving .fly-deal{display:none}}
@media (prefers-reduced-motion:reduce){.fly-dot::after,.fly-pin.drop i{animation:none}}`;

  const svg = d => `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="${d}"/></svg>`;
  const ARROWS = {
    left: 'M20 25V14a4 4 0 0 0-4-4H6m5-6L5 10l6 6', right: 'M8 25V14a4 4 0 0 1 4-4h10m-5-6 6 6-6 6', straight: 'M14 25V4m-7 7 7-7 7 7',
    back: 'M20 25V11a6 6 0 0 0-12 0v10m-5-5 5 5 5-5', arrive: 'M14 26s8-8 8-14a8 8 0 0 0-16 0c0 6 8 14 8 14Zm0-11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z' };
  const MODE = {
    walk: 'M15.5 6.2a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM9 26l3.5-8 -1-4.5L14 9l3 3.5 4 1M12.5 18l4 2.5L18 26M14 9l-4.500 2L8 15',
    bus: 'M6 5h16a2 2 0 0 1 2 2v14H4V7a2 2 0 0 1 2-2ZM4 14h20M8 21v3m12-3v3M8 17.600h.1m11.800 0h.1', train: 'M9 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4ZM5 13h18M9 21l-3 4m13-4 3 4M9.500 17h.1m8.800 0h.1',
    plane: 'M14 2.500c1.300 0 2 1.700 2 3.700v4.600l9 5.600v2.300l-9-2.800v5.300l2.600 2v1.800L14 24l-4.600 1v-1.800l2.600-2v-5.300l-9 2.800v-2.300l9-5.600V6.200c0-2 .7-3.700 2-3.700Z',
    boat: 'M5 15l9-3 9 3-2.500 7h-13ZM8 14V8h12v6M14 8V4M3 25c2 0 2-1.500 4-1.500S9.500 25 11.500 25s2-1.500 4-1.500S18 25 20 25s2-1.500 4-1.500', car: 'M4 19v-5l3-7h14l3 7v5ZM4 14h20M7 19v3m14-3v3M8 16.700h.1m11.800 0h.1' };
  MODE.coach = MODE.metro = MODE.tram = null; MODE.coach = MODE.bus; MODE.metro = MODE.tram = MODE.train;
  const SPK = svg('M4 11v6h4l6 5V6l-6 5Z').replace('</svg>', '<path class="yes" pathLength="1" d="M18 10a5.500 5.500 0 0 1 0 8"/><path class="yes" pathLength="1" d="M21 7a10 10 0 0 1 0 14"/><path class="no" pathLength="1" d="M19 11l6 6"/><path class="no" pathLength="1" d="M25 11l-6 6"/></svg>');   // both icons drawn at once, moves.css swaps them

  /* The voice. Uses the device's own voice, slightly flattened so it sounds like a sat nav. On/off is remembered on this device only. */
  const synth = window.speechSynthesis, KEY = 'fly-voice'; let voiceOn = true; try { voiceOn = localStorage.getItem(KEY) !== 'off'; } catch (e) {}
  const hush = () => { if (synth) synth.cancel(); };
  const speak = t => { window.__flySaid && window.__flySaid.push(t); if (!synth || !voiceOn || !t) return; synth.cancel(); const u = new SpeechSynthesisUtterance(t), v = synth.getVoices().filter(x => /^en/i.test(x.lang)); u.lang = 'en-GB'; u.voice = v.find(x => /en.GB/i.test(x.lang)) || v[0] || null; u.rate = 1.08; u.pitch = .75; synth.speak(u); };
  const prime = () => { if (synth && voiceOn && !synth.speaking) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } }; // iPhones only allow speech that starts from a tap
  const need = t => voiceOn && synth ? 900 + t.length * 62 : 0;  // ms one sentence takes

  let libs = null;
  const loadLibs = () => libs || (libs = new Promise((res, rej) => {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = LIB + 'css'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = LIB + 'js'; s.onload = res; s.onerror = () => { libs = null; rej(new Error('map')); }; document.head.appendChild(s);
  }));
  async function get(url, ms = 14000) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(url, { signal: c.signal, referrerPolicy: 'strict-origin' }); if (!r.ok) throw 0; return await r.json(); } finally { clearTimeout(t); } }

  /* ---------- Finding the ways ---------- */
  const fx = p => p.map(x => x.toFixed(5)).join(',');
  const osrm = async (kind, a, b, steps) => { const r = (await get(`https://routing.openstreetmap.de/routed-${kind}/route/v1/${kind === 'foot' ? 'foot' : 'driving'}/${fx(a)};${fx(b)}?overview=${steps ? 'full' : 'simplified'}&geometries=geojson&steps=${!!steps}`)).routes[0]; if (!r || r.geometry.coordinates.length < 2) throw 0; return r; };
  const cache = {};
  const transit = (a, b, when, extra = '', n = 4) => { const k = [fx(a), fx(b), Math.round(when / 3e5), extra, n].join(); return cache[k] || (cache[k] = get(`https://api.transitous.org/api/v5/plan?fromPlace=${a[1].toFixed(5)},${a[0].toFixed(5)}&toPlace=${b[1].toFixed(5)},${b[0].toFixed(5)}&numItineraries=${n}&time=${new Date(when).toISOString().slice(0, 19)}Z${extra}`).then(d => (d.itineraries || []).filter(it => !it.legs.some(l => /AIRPLANE/.test(l.mode)))).catch(() => [])); };
  const KIND = m => /^WALK/.test(m) ? 'walk' : /FERRY/.test(m) ? 'boat' : /AIRPLANE/.test(m) ? 'plane' : /COACH/.test(m) ? 'coach' : /BUS/.test(m) ? 'bus' : /TRAM|FUNICULAR|AERIAL|CABLE/.test(m) ? 'tram' : /SUBWAY|METRO|SUBURBAN/.test(m) ? 'metro' : 'train';
  const NAME = { bus: 'Bus', coach: 'Coach', tram: 'Tram', metro: 'Metro', train: 'Train', boat: 'Ferry', plane: 'Flight' };
  const tidy = s => (x => /[a-z]/.test(x) ? x : x.toLowerCase().replace(/(^|[\s\-(/'])[a-z]/g, c => c.toUpperCase()))(String(s || '').replace(/\s*\((?=[^)]*(Coach|Bus|Stand|Stop)).*?\)/i, '').replace(/ (Rail|Underground|Railway) Station$/i, '').replace(/\s+/g, ' ').trim());
  const firm = l => { const c = (l.agencyName || '').replace(/-(gb|eu|[a-z]{2})$/i, '').replace(/\s*\(TfL\)/, '').trim(); return /eurostar/i.test((l.routeShortName || '') + c + l.mode.replace(/.*/, '')) || /-> ?[A-Z]{5}/.test(l.routeShortName || '') ? 'Eurostar' : /^SNCF/i.test(c) ? 'SNCF' : /^(DB|OEBB|\u00d6BB) /.test(c) ? c.slice(0, c.indexOf(' ')).replace('OEBB', '\u00d6BB') : /->/.test(c) ? '' : /[a-z]/.test(c) || c.length < 6 ? c : tidy(c); };
  const clean = l => { const k = KIND(l.mode), no = (l.routeShortName || '').trim(), co = firm(l);
    if (k === 'bus' && no) return 'Bus ' + no; if (k === 'coach') return co ? co + ' coach' : 'Coach'; if (k === 'train') return /->/.test(co) || !co ? (/HIGHSPEED/.test(l.mode) && /eurostar/i.test(no) ? 'Eurostar' : 'Train') : /eurostar/i.test(no + co) ? 'Eurostar' : co + ' train'; return no && no.length < 14 ? no + ' ' + NAME[k].toLowerCase() : NAME[k]; };
  function legsOf(it, names) {
    const out = it.legs.map((l, i) => { const k = KIND(l.mode), g = l.legGeometry, pts = g && g.points ? thin(decode(g.points, g.precision || 6), 260) : [];
      return { kind: k, name: k === 'walk' ? 'Walk' : clean(l), co: k === 'walk' ? '' : firm(l), no: (l.routeShortName || '').trim(), from: l.from.name === 'START' ? names[0] : tidy(l.from.name), to: l.to.name === 'END' ? names[1] : tidy(l.to.name), secs: l.duration, dep: +new Date(l.startTime), arr: +new Date(l.endTime), tz: l.from.tz, tz2: l.to.tz, m: l.distance, first: !i,
        pts: pts.length > 1 ? pts : [[l.from.lon, l.from.lat], [l.to.lon, l.to.lat]] }; });
    return out.filter((l, i) => l.kind !== 'walk' || i === out.length - 1 || (l.m || dist(l.pts[0], l.pts[l.pts.length - 1])) > 260);
  }
  const best = its => its.slice().sort((a, b) => (new Date(a.endTime) - new Date(b.endTime)) + (a.transfers - b.transfers) * 9e5)[0];
  const span = l => dist(l.pts[0], l.pts[l.pts.length - 1]) / 1000;

  /* Price estimates in pounds [low, high]. Checked 25 Dec 2026: West Yorkshire single £2.50, other English buses up to £3 · trains Manchester £4-25, London from
     £24 · National Express/FlixBus Manchester £2.50-5, London £10-17 · Eurostar £39-£97 and up · Leeds taxi £3.60 flag, £8.40 for 2 miles. */
  const inGB = p => p[1] > 50 && p[1] < 60.9 && p[0] > -8 && p[0] < 1.8 && !inIreland(p) && !inMann(p) && !(p[1] < 51 && p[0] > 1.4);
  const inIreland = p => p[1] > 51.3 && p[1] < 55.45 && p[0] < -5.42 && p[0] > -10.7 && !(p[1] > 55.24 && p[0] > -6);
  const inMann = p => p[1] > 54 && p[1] < 54.45 && p[0] > -4.9 && p[0] < -4.25;
  const inWY = p => p[1] > 53.5 && p[1] < 53.96 && p[0] > -2.2 && p[0] < -1.2;
  function fare(legs) {
    let lo = 0, hi = 0, rail = 0, coach = 0, abroad = 0;
    legs.forEach(l => { const a = l.pts[0], b = l.pts[l.pts.length - 1], km = span(l), gb = inGB(a) && inGB(b);
      if (l.kind === 'walk') return;
      if (l.kind === 'train') { if (/Eurostar/i.test(l.name)) { lo += 39; hi += 160; } else if (gb) rail += km; else abroad += km; }
      else if (l.kind === 'coach') coach += km;
      else if (l.kind === 'boat') { lo += 20; hi += 90; }
      else if (l.kind === 'bus' && gb) { const w = inWY(a) && inWY(b); lo += w ? 2.5 : 2; hi += w ? 2.5 : 3; }
      else { lo += 1; hi += km > 15 ? 6 : 4; } });
    if (rail) { lo += Math.max(2.5, 1 + .08 * rail); hi += 8 + .3 * rail; }
    if (coach) { lo += 2 + .028 * coach; hi += 5 + .06 * coach; }
    if (abroad) { lo += 2 + .05 * abroad; hi += 5 + .2 * abroad; }
    return [lo, hi];
  }
  const taxi = m => { const x = 3.6 + 2.4 * Math.max(0, m / 1609 - .1); return [x * .85, x * 1.35]; };
  const money = r => { if (!r) return ''; if (!r[1]) return 'Free'; const f = v => v < 20 ? Math.round(v) : Math.round(v / 5) * 5, c = v => v.toLocaleString('en-GB'), a = f(r[0]), b = f(r[1]); return r[0] === r[1] ? '£' + (r[0] % 1 ? r[0].toFixed(2) : r[0]) : a === b ? '£' + a : `£${c(a)}–£${c(b)}`; };
  /* Low-cost airlines start lower on short trips (Amsterdam: easyJet from about £47, KLM from about £66, Dec 2026). */
  const flightFare = (km, low) => km < 1500 ? (low ? [20, 150] : [60, 220]) : km < 4000 ? [40, 250] : km < 7000 ? [170, 500] : km < 9500 ? [200, 600] : km < 12500 ? [245, 700] : [400, 1100];

  /* Boats that take FOOT PASSENGERS (checked 25 Dec 2026: seat61, operators, aFerry, Ferryhopper). DFDS and Irish Ferries at Dover, and all Dunkirk boats, are
     cars only, so they're left out. rail = one train-and-ferry ticket for the whole trip. fare null = no reliable price found, so we say "check price". */
  const europe = p => p[0] > -9.6 && p[0] < 24 && p[1] > 36 && p[1] < 60 && !inGB(p) && !inIreland(p) && !inMann(p) && !inCI(p), north = p => inIreland(p) && p[1] > 54.1 && p[0] > -7.6;
  const inCI = p => p[1] > 49.1 && p[1] < 49.8 && p[0] > -2.8 && p[0] < -1.95;
  const PORTS = { dub: [-6.2010, 53.3478], holy: [-4.6310, 53.3078], bel: [-5.9045, 54.6215], birk: [-3.0138, 53.3946], cairn: [-5.0230, 54.9690], ross: [-6.3380, 52.2560], fish: [-4.9870, 52.0060], pem: [-4.9370, 51.6960], doug: [-4.4700, 54.1480], hey: [-2.9130, 54.0330], liv: [-2.9990, 53.4110], euro: [4.1200, 51.9550], hull: [-.3470, 53.7440], ijm: [4.5760, 52.4630], ncl: [-1.4480, 54.9930], hoek: [4.1240, 51.9760], harw: [1.2550, 51.9470], cal: [1.8700, 50.9680], dov: [1.3370, 51.1270], dieppe: [1.0870, 49.9340], newh: [.0560, 50.7900], caen: [-.2500, 49.2800], port: [-1.0880, 50.8130], sant: [-3.8050, 43.4590], jer: [-2.1170, 49.1800], poole: [-1.9900, 50.7080], gue: [-2.5320, 49.4570] };
  const B = (on, co, a, an, b, bn, h, fare, url, x) => ({ on, co, a: PORTS[a], an, b: PORTS[b], bn, secs: h * 3600, fare, url, ...x });
  const SR = { rail: [49, 60] }, IF = 'https://www.irishferries.com/', ST = 'https://www.stenaline.ie/rail-and-sail', SP = 'https://www.steam-packet.com/', DF = 'https://www.dfds.com/en-gb/passenger-ferries', BR = 'https://www.brittany-ferries.co.uk/';
  const BOATS = [
    B(north, 'Stena Line', 'bel', 'Belfast ferry port', 'birk', 'Birkenhead', 8, [19, 99], 'https://www.stenaline.co.uk/'), B(north, 'Stena Line', 'bel', 'Belfast ferry port', 'cairn', 'Cairnryan', 2.25, null, ST, { rail: [55, 65] }),
    B(inIreland, 'Irish Ferries', 'dub', 'Dublin Port', 'holy', 'Holyhead', 3.25, null, IF, SR), B(inIreland, 'Stena Line', 'dub', 'Dublin Port', 'holy', 'Holyhead', 3.4, null, ST, SR),
    B(p => inIreland(p) && p[1] < 53, 'Stena Line', 'ross', 'Rosslare', 'fish', 'Fishguard', 3.5, [38, 60], ST), B(p => inIreland(p) && p[1] < 53, 'Irish Ferries', 'ross', 'Rosslare', 'pem', 'Pembroke Dock', 4, [37, 60], IF),
    B(inMann, 'Isle of Man Steam Packet', 'doug', 'Douglas', 'hey', 'Heysham', 3.75, [30, 94], SP), B(inMann, 'Isle of Man Steam Packet', 'doug', 'Douglas', 'liv', 'Liverpool', 2.75, [28, 94], SP, { some: 1 }),
    B(p => inCI(p) && p[1] < 49.35, 'DFDS', 'jer', 'Jersey', 'port', 'Portsmouth', 9, [54, 90], DF), B(p => inCI(p) && p[1] < 49.35, 'DFDS', 'jer', 'Jersey', 'poole', 'Poole', 4.5, [50, 90], DF, { some: 1 }), B(p => inCI(p) && p[1] > 49.35, 'Brittany Ferries', 'gue', 'Guernsey', 'port', 'Portsmouth', 9.5, null, BR), B(p => inCI(p) && p[1] > 49.35, 'Brittany Ferries', 'gue', 'Guernsey', 'poole', 'Poole', 3, [40, 90], BR, { some: 1 }),
    B(europe, 'P&O overnight', 'euro', 'Rotterdam Europoort', 'hull', 'Hull', 11.25, [29, 220], 'https://www.poferries.com/'), B(europe, 'DFDS overnight', 'ijm', 'IJmuiden, Amsterdam', 'ncl', 'Newcastle', 16.75, [110, 390], DF), B(europe, 'Stena Line', 'hoek', 'Hook of Holland', 'harw', 'Harwich', 7, [58, 110], 'https://www.stenaline.co.uk/rail-and-sail'),
    B(europe, 'P&O', 'cal', 'Calais', 'dov', 'Dover', 1.5, [20, 67], 'https://www.poferries.com/'), B(europe, 'DFDS', 'dieppe', 'Dieppe', 'newh', 'Newhaven', 4, [32, 70], DF), B(europe, 'Brittany Ferries', 'caen', 'Caen Ouistreham', 'port', 'Portsmouth', 6, null, BR), B(europe, 'Brittany Ferries', 'sant', 'Santander', 'port', 'Portsmouth', 28, null, BR)];
  /* Live flight prices: Trip.com has no free price feed and blocks automated reading, so we open its own results for this route and date. */
  const flightLinks = (a, b, t, line) => { const day = new Date(Math.max(t, Date.now() + 864e5)).toISOString().slice(0, 10); return [{ t: 'See live flights on Trip.com', u: `https://uk.trip.com/flights/showfarefirst?dcity=${a.toLowerCase()}&acity=${b.toLowerCase()}&ddate=${day}&triptype=ow&class=y&quantity=1&curr=GBP` }, { t: 'Compare on Google Flights', u: 'https://www.google.com/travel/flights?curr=GBP&q=' + encodeURIComponent(`Flights from ${a} to ${b} on ${day} oneway${line ? ' on ' + line : ''}`) }]; };
  let airports = null; const loadAirports = () => airports || (airports = get(BASE + 'airports.json?v=2').catch(e => { airports = null; throw e; }));
  let air = null; const loadAir = () => air || (air = get(BASE + 'air.json?v=1').catch(e => { air = null; throw e; }));

  /* Getting between a place and a port or airport: public transport if there is any, otherwise by taxi/road. */
  async function ground(a, b, when, names) {
    if (dist(a, b) < 400) return [];
    const d = dist(a, b), fine = (x, t) => x && x.duration < Math.max(5400, d / 6) && new Date(x.endTime) - t < 8 * 36e5; let it, shift = 0;
    // These trips are "the quickest it could take", so if nothing runs at that hour or on that holiday, use the same hour on one of the next days.
    for (const k of [0, 1, 3]) { const t = when + k * 864e5 + (k && new Date(when).getUTCHours() < 7 ? 6 * 36e5 : 0); it = best((await transit(a, b, t, '&maxPreTransitTime=1800&maxPostTransitTime=1800')).filter(x => fine(x, t))); if (it) { shift = t - when; break; } }
    if (it) { const L = legsOf(it, names).map(l => ({ ...l, dep: l.dep - shift, arr: l.arr - shift })), port = /airport/i; return L.filter((l, i) => !(l.kind === 'walk' && L.length > 1 && ((i === L.length - 1 && port.test(names[1])) || (i === 0 && port.test(names[0]))))); }
    try { const r = await osrm('car', a, b); return [{ kind: 'car', gap: 1, name: r.distance > 8e4 ? 'Local bus, taxi or lift' : 'Taxi or lift', from: names[0], to: names[1], secs: r.duration, dep: when, arr: when + r.duration * 1000, m: r.distance, pts: thin(r.geometry.coordinates, 260) }]; }
    catch (e) { return [{ kind: 'car', gap: 1, name: d > 1.5e5 ? 'Local boat or flight' : 'Taxi, boat or lift', from: names[0], to: names[1], secs: d / 14, dep: when, arr: when + d / 14 * 1000, m: d, pts: arc(a, b, 8) }]; }
  }
  const groundFare = l => { const f = fare(l.filter(x => x.kind !== 'car')); l.filter(x => x.kind === 'car').forEach(x => { const t = x.m > 8e4 ? [5 + x.m * 4e-5, 15 + x.m * 2e-4] : taxi(x.m); f[0] += t[0]; f[1] += t[1]; }); return f; };
  const add = (...r) => r.every(Boolean) ? r.reduce((s, x) => [s[0] + x[0], s[1] + x[1]]) : null;
  const done = o => { const f = o.legs[0], l = o.legs[o.legs.length - 1]; o.dep = f.dep; o.arr = l.arr; o.secs = (o.arr - o.dep) / 1000; return o; };

  /* Flights: the airlines that really fly from the nearest airports, direct or with a change, into the airports that work for Leeds. */
  const INTO = { LBA: ['Leeds Bradford Airport', [-1.6600, 53.8689], 45], MAN: ['Manchester Airport', [-2.2725, 53.3650], 95], LPL: ['Liverpool Airport', [-2.8551, 53.3379], 140], EMA: ['East Midlands Airport', [-1.3313, 52.8258], 150], LHR: ['London Heathrow Airport', [-.4523, 51.4713], 250], STN: ['London Stansted Airport', [.2620, 51.8890], 270] };
  async function flights(from, end, now, names, gb) {
    const [list, net] = await Promise.all([loadAirports(), loadAir()]), spot = {}; list.forEach(x => spot[x[0]] = { n: x[1], p: [x[3], x[2]] });
    const near = list.filter(x => net.to[x[0]]).map(x => ({ c: x[0], n: x[1], p: [x[3], x[2]], d: dist(from, [x[3], x[2]]) })).map(x => ({ ...x, r: x.d + (list.find(y => y[0] === x.c)[4] ? 0 : 70000) })).sort((x, y) => x.r - y.r);
    const starts = near.filter(x => x.r < near[0].r + 60000).slice(0, 3), all = [];
    starts.forEach(s => net.to[s.c].forEach(([min, into, line, stop]) => { const co = line.split('-').map(i => net.airlines[i]), stops = stop ? stop.split('-') : [];
      if (gb && stops.length) return; all.push({ s, min, into, co, stops, low: net.low.includes(+line.split('-')[0]), t: s.d / 14 / 60 + min + INTO[into][2] }); }));
    all.sort((x, y) => x.t - y.t); const picks = [], used = {}, ins = new Set(), outs = new Set(), seen = new Set();
    for (const f of all) { const k = f.co.join() + f.into + (f.stops.length ? '' : f.s.c); if (seen.has(k) || (used[f.co[0]] || 0) > (f.stops.length ? 0 : 2) || (!ins.has(f.into) && ins.size > 3) || (!outs.has(f.s.c) && outs.size > 2)) continue; seen.add(k); used[f.co[0]] = (used[f.co[0]] || 0) + 1; ins.add(f.into); outs.add(f.s.c); picks.push(f); }
    if (!picks.length) throw 0;
    const go = {}, on = {}; await Promise.all([...outs].map(async c => { const s = starts.find(x => x.c === c); go[c] = await ground(from, s.p, now, [names[0], s.n]); }));
    if (!go[picks[0].s.c].some(l => l.gap)) for (let i = picks.length - 1; i > 0; i--) if (go[picks[i].s.c].some(l => l.gap)) picks.splice(i, 1); // another island's airport isn't a real choice
    const plan = f => { const a = go[f.s.c], km = dist(f.s.p, INTO[f.into][1]) / 1000, wait = km > 3500 ? 3 : 2, off = (a.length ? a[a.length - 1].arr : now) + wait * 36e5; return { a, km, wait, off, land: off + f.min * 6e4 }; };
    await Promise.all([...new Set(picks.map(f => f.into))].map(async c => { const f = picks.find(x => x.into === c), t = plan(f).land + (c === 'LBA' ? 27e5 : 36e5); on[c] = { t, b: await ground(INTO[c][1], end, t, [INTO[c][0], names[1]]) }; }));
    return picks.map(f => { const { a, km, wait, off, land } = plan(f), I = INTO[f.into], pin = [{ n: `${f.s.n} (${f.s.c})`, p: f.s.p }, ...f.stops.map(c => ({ n: (net.city[c] || c) + ` (${c})`, p: (spot[c] || {}).p || I[1] })), { n: `${I[0]} (${f.into})`, p: I[1] }];
      const hop = pin.slice(1).map((x, i) => dist(pin[i].p, x.p)), sum = hop.reduce((x, y) => x + y, 0) || 1, inAir = (f.min - 110 * f.stops.length) * 6e4; let t = off;
      const fly = hop.map((m, i) => { const l = { kind: 'plane', name: f.co[i] || f.co[f.co.length - 1], from: pin[i].n, to: pin[i + 1].n, secs: Math.max(1800, inAir * m / sum / 1000), dep: t, pts: arc(pin[i].p, pin[i + 1].p), m, wait: i ? 0 : wait }; l.arr = i === hop.length - 1 ? land : t + l.secs * 1000; t = l.arr + 66e5; return l; });
      const shift = land + (f.into === 'LBA' ? 27e5 : 36e5) - on[f.into].t, b = on[f.into].b.map(l => ({ ...l, dep: l.dep + shift, arr: l.arr + shift })), line = [...new Set(f.co)].join(' + ');
      return done({ id: 'plane', icon: 'plane', title: 'Fly', who: line, rough: true, local: a.some(l => l.gap) ? net.local[net.land[f.s.c]] : '', legs: [...a, ...fly, ...b], fare: add(groundFare(a), flightFare(km, f.low && !f.stops.length), groundFare(b)), sum: `${f.s.c} to ${f.into}, ${f.stops.length ? 'change in ' + f.stops.map(c => net.city[c] || c).join(' and ') + (new Set(f.co).size > 1 ? ', may need separate tickets' : '') : 'direct'}`, links: flightLinks(f.s.c, f.into, off, f.co[0]) }); });
  }

  async function options(from, end, label, name) {
    const now = when(), d = dist(from, end), gb = inGB(from), names = [label === 'you' ? 'where you are' : label, name], jobs = [], pt = x => x.map(v => +v.toFixed(5)).join(',');
    const gm = m => `https://www.google.com/maps/dir/?api=1${label === 'you' ? '' : `&origin=${from[1]},${from[0]}`}&destination=${end[1]},${end[0]}&travelmode=${m}`;
    if (d < 9000) jobs.push(osrm('foot', from, end, true).then(r => ({ id: 'walk', icon: 'walk', title: 'Walk', secs: r.duration, dep: now, arr: now + r.duration * 1000, fare: [0, 0], route: r, legs: [], sum: metres(r.distance), links: [{ t: 'Open in Google Maps', u: gm('walking') }] })));
    if (d > 700 && d < 2.5e6) {
      const SLOW = '&slowDirect=true', LOCAL = SLOW + '&transitModes=COACH,BUS,SUBWAY,TRAM', // slowDirect: also list slower direct services, otherwise the faster operator hides the others
        far = d > 30000;
      /* Every departure becomes its own choice, so people can compare operators and times. `only` = train, coach or bus when asked for later ones. */
      const ask = async (t, only, lite) => {
        const [a, b, c] = await Promise.all([only === 'coach' ? [] : transit(from, end, t, SLOW, 12), far && !lite && only !== 'train' ? transit(from, end, t, LOCAL, 12) : [], far && !lite && d < 6e5 && (!only || only === 'train') ? transit(from, end, t, SLOW + '&maxPreTransitTime=1800&maxPostTransitTime=1800&transitModes=REGIONAL_RAIL,SUBURBAN,SUBWAY,TRAM', 8) : []]), got = {};
        a.concat(b, c).forEach(it => {
          if (!it.legs.some(l => l.mode !== 'WALK') || it.duration > Math.max(4 * 3600, d / 1000 * 95 + (gb ? 0 : 8 * 3600))) return;
          const L = legsOf(it, names), rides = L.filter(l => l.kind !== 'walk'), main = rides.slice().sort((x, y) => span(y) - span(x))[0]; if (!main) return;
          const kind = main.kind === 'coach' ? 'coach' : main.kind === 'train' ? 'train' : 'bus'; if (only && only !== kind) return;
          const big = kind === 'bus' ? rides : rides.filter(l => l.kind === main.kind || span(l) > 25), firms = [...new Set(big.map(l => l.co || l.name))];
          const who = kind === 'bus' ? big.map((l, i) => l.kind === 'bus' ? (big.findIndex(x => x.co === l.co) === i && l.co ? l.co + ' ' : '') + l.no : l.co || l.name).join(', then ') : firms.join(' + ');
          const o = done({ id: kind, icon: kind, title: kind === 'bus' ? (rides.length > 1 ? 'Public transport' : rides[0].name) : /Eurostar/.test(who) ? 'Eurostar and train' : NAME[kind], who, firms: firms.join(), fare: fare(L), legs: L, sum: rides.length > 1 ? (rides.length - 1) + (rides.length > 2 ? ' changes' : ' change') : 'direct', timed: true, key: kind + main.dep + main.co + main.no,
            links: [{ t: 'Check times and tickets', u: gm('transit') }].concat(kind === 'train' && gb ? [{ t: 'National Rail fares', u: 'https://www.nationalrail.co.uk/' }] : kind === 'coach' ? [{ t: 'National Express', u: 'https://www.nationalexpress.com/' }, { t: 'FlixBus', u: 'https://www.flixbus.co.uk/' }] : []) });
          if (!got[o.key] || o.secs < got[o.key].secs) got[o.key] = o; });
        const all = Object.values(got), quick = {}; all.forEach(o => quick[o.id] = Math.min(quick[o.id] || 1e9, o.secs));
        return all.filter(o => o.secs < quick[o.id] * 1.7 + 1800).sort((x, y) => x.dep - y.dep || x.arr - y.arr); };
      ctx.later = ask;
      jobs.push((async () => { // no service (Christmas Day, middle of the night)? Look at the next two mornings.
        let its = await ask(now); for (let k = 1; k < 3 && !its.length; k++) { const t = new Date(now + k * 864e5); t.setUTCHours(8, 0, 0, 0); its = await ask(+t, '', true); if (its.length) its = await ask(+t); } return its; })());
    }
    if (gb && d > 700 && d < 8e5) jobs.push(osrm('car', from, end).then(r => { const far = r.distance > 60000, km = r.distance / 1000;
      return { id: 'car', icon: 'car', title: far ? 'Drive' : 'Taxi', dep: now, arr: now + r.duration * 1000, secs: r.duration, fare: far ? [km * .12, km * .18] : taxi(r.distance), sum: metres(r.distance), fuel: far,
        legs: [{ kind: 'car', name: far ? 'Drive' : 'Taxi', from: names[0], to: names[1], secs: r.duration, dep: now, arr: now + r.duration * 1000, m: r.distance, pts: thin(r.geometry.coordinates, 400) }], links: [{ t: 'Open in Google Maps', u: gm('driving') }] }; }));
    const sea = BOATS.filter(b => b.on(from) && dist(from, b.a) < 6e5).map(b => ({ b, t: b.secs + (dist(from, b.a) + dist(b.b, end)) / 18 })).sort((x, y) => x.t - y.t);
    sea.filter(x => x.t < sea[0].t * 1.8).slice(0, 4).forEach(({ b: boat }) => jobs.push((async () => {
      const a = await ground(from, boat.a, now, [names[0], boat.an]); if (a.some(l => l.gap && l.m > 12e4)) return []; const sail = (a.length ? a[a.length - 1].arr : now) + 54e5, land = sail + boat.secs * 1000, b = await ground(boat.b, end, land + 18e5, [boat.bn, name]);
      return done({ id: 'boat', icon: 'boat', title: 'Ferry', who: boat.co, rough: true, some: boat.some, legs: [...a, { kind: 'boat', name: boat.co + ' ferry', from: boat.an, to: boat.bn, secs: boat.secs, dep: sail, arr: land, pts: arc(boat.a, boat.b, 40) }, ...b], fare: boat.rail ? add(groundFare(a), boat.rail) : add(groundFare(a), boat.fare, groundFare(b)), sum: `${boat.an} to ${boat.bn}${boat.some ? ', not all year' : ''}`, links: [{ t: 'Sailing times and tickets', u: boat.url }] });
    })()));
    if (d > (gb ? 3.5e5 : 2e5) || inMann(from)) jobs.push(flights(from, end, now, names, gb).catch(() => []));
    let out = (await Promise.all(jobs.map(j => Promise.resolve(j).catch(() => [])))).flat();
    const w = out.find(o => o.id === 'walk'); if (w) out = out.filter(o => !(o.timed && (o.secs > w.secs * 1.3 || (o.arr > w.arr + 6e5 && o.dep < now + 3 * 36e5)))); // waiting for a bus that arrives after you'd have walked there
    const quick = Math.min(...out.map(o => o.secs)), sky = Math.min(...out.filter(o => o.id === 'plane').map(o => o.secs));
    out = out.filter(o => o.id === 'plane' ? o.secs < Math.max(quick * 2.2, sky * 1.6) && !(gb && o.secs > quick * 1.5) : !(o.timed && o.secs > sky * (d < 1e6 ? 4 : 2.5)));
    const lead = {}; out.forEach(o => lead[o.id] = Math.min(lead[o.id] || 1e12, o.secs));
    return out.sort((x, y) => lead[x.id] - lead[y.id] || (x.timed ? x.dep - y.dep : x.secs - y.secs));
  }

  /* Turn the route service's many small steps into the few turns a person needs. Each has `at` = metres from the start. */
  function plan(route, name) {
    const out = []; let at = 0;
    route.legs[0].steps.forEach(s => {
      const m = s.maneuver, mod = m.modifier || '', street = s.name || '';
      const real = /left|right|uturn/.test(mod) && !/slight/.test(mod) && m.type !== 'depart' && m.type !== 'arrive';
      const last = out[out.length - 1];
      if (real && (street || s.distance > 45)) {
        const way = /uturn/.test(mod) ? 'back' : /left/.test(mod) ? 'left' : 'right';
        if (!(last && last.way === way && last.street === street && at - last.at < 60)) out.push({ at, way, street, text: way === 'back' ? 'Turn around' : 'Turn ' + way });
      } else if (street && m.type !== 'arrive' && (!last || last.street !== street) && s.distance > 60) out.push({ at, way: 'straight', street, text: 'Go straight' });
      at += s.distance;
    });
    out.push({ at: route.distance, way: 'arrive', street: '', text: name });
    return out;
  }
  const measure = pts => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i])); return { pts, cum, total: cum[cum.length - 1] || 1 }; };
  function walkSeg(route, name) { const g = measure(route.geometry.coordinates), k = g.total / (route.distance || g.total); return { ...g, kind: 'walk', steps: plan(route, name).map(s => ({ ...s, at: s.at * k })), secs: route.duration, m: route.distance }; }
  const sayStep = (s, left, now) => s.way === 'arrive' ? (now ? `You have arrived at ${s.text}.` : `In ${spoken(left)}, you will arrive at ${s.text}.`) : (now ? '' : `In ${spoken(left)}, `) + (s.way === 'straight' ? `continue straight along ${s.street}` : `${now ? s.text : s.text.toLowerCase()}${s.street ? ' onto ' + s.street : ''}`) + (now ? ' now.' : '.');

  /* ---------- The dialog ---------- */
  let dlg = null, map = null, run = 0, trip = null, ctx = null, lock = null, watch = null;
  function stopLive() { if (watch != null) navigator.geolocation.clearWatch(watch); watch = null; if (lock) lock.release().catch(() => {}); lock = null; }
  function build() {
    dlg = document.createElement('dialog'); dlg.className = 'fly'; document.body.appendChild(dlg);
    dlg.addEventListener('close', () => { run++; hush(); stopLive(); if (map) { map.remove(); map = null; } trip = ctx = null; dlg.textContent = ''; dlg.classList.remove('moving'); document.documentElement.classList.remove('noscroll'); });
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  }
  const $ = s => dlg.querySelector(s);
  const pad = () => { const w = dlg.clientWidth, h = dlg.clientHeight; return w <= 760 ? { top: 120, bottom: Math.min(h * .5, ($('.fly-card')?.offsetHeight || 200) + 20), left: 0, right: 0 } : { top: 60, bottom: 0, left: Math.min(300, w * .28), right: 0 }; };
  const say = t => { const s = $('.fly-say'); if (s) { s.hidden = !t; s.textContent = t; } };

  window.flyThere = async function (to) {
    if (!dlg) build();
    const id = ++run;
    await loadLibs(); if (id !== run) return;
    dlg.setAttribute('aria-label', 'Directions to ' + to.name);
    dlg.innerHTML = `<div class="fly-map"></div>
      <div class="fly-turn" hidden></div>
      <button class="fly-v" type="button"></button>
      <button class="fly-x" type="button" aria-label="Close directions">×</button>
      <div class="fly-card"><div class="fly-who"><span class="fl" style="background:${esc(to.tint)}"><img src="${esc(to.logo)}" alt=""></span><div><h3>${esc(to.name)}</h3><p class="fly-sub">${esc(to.type)}</p></div></div>
        ${to.deals ? `<p class="fly-deal">${esc(to.deals)}</p>` : ''}
        <p class="fly-say" role="status"></p>
        <div class="fly-opts" hidden></div>
        <div class="fly-go"></div>
        <form class="fly-find"><label for="fly-q">Or start from anywhere in the world</label><input id="fly-q" type="text" autocomplete="off" enterkeyhint="search" placeholder="Town, postcode or airport"><button>Find</button><div class="fly-places"></div><label for="fly-when">Leaving on (empty means now)</label><input class="fly-when" id="fly-when" type="datetime-local"></form>
        <details class="fly-steps" hidden><summary>The whole journey</summary><ol></ol></details>
        <div class="fly-more" hidden></div>
        <p class="fly-note" hidden></p>
        <a class="fly-g" href="${esc(to.maps)}" target="_blank" rel="noopener">Open in Google Maps</a>
        <p class="fly-priv">Your location goes to free map services just to work out the route. We don't see it or keep it. <a href="privacy.html#others" target="_blank">Which services?</a></p></div>`;
    $('.fly-x').addEventListener('click', () => dlg.close());
    const vb = $('.fly-v'), paint = () => { if (!vb.firstChild) vb.innerHTML = SPK + '<span></span>'; vb.querySelector('span').textContent = voiceOn ? 'Voice on' : 'Voice off'; vb.setAttribute('aria-pressed', voiceOn); vb.setAttribute('aria-label', 'Voice directions'); }; paint(); vb.hidden = !synth; if (!synth) vb.style.display = 'none';
    vb.addEventListener('click', () => { voiceOn = !voiceOn; try { localStorage.setItem(KEY, voiceOn ? 'on' : 'off'); } catch (e) {} paint(); if (voiceOn) speak(vb.dataset.last || 'Voice on.'); else hush(); });
    if (!dlg.open) { dlg.showModal(); document.documentElement.classList.add('noscroll'); }
    count('fly-open');
    const end = [to.ll[1], to.ll[0]];
    map = new maplibregl.Map({ container: $('.fly-map'), style: 'https://tiles.openfreemap.org/styles/positron', center: end, zoom: 15.6, pitch: 58, bearing: -20, maxPitch: 70, attributionControl: false, fadeDuration: 100 });
    map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: 'Routes: <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noopener">FOSSGIS</a> · Timetables: <a href="https://transitous.org/sources/" target="_blank" rel="noopener">Transitous</a> · Airlines: <a href="https://github.com/Jonty/airline-route-data" target="_blank" rel="noopener">airline-route-data</a>' }), 'bottom-right');
    map.setPadding(pad()); if (dlg.clientWidth <= 760) setTimeout(() => { const a = $('.maplibregl-ctrl-attrib'); if (a) { a.classList.remove('maplibregl-compact-show'); a.removeAttribute('open'); } }, 5000); // credits fold into the (i) button on phones
    const el = document.createElement('div'); el.className = 'fly-pin drop'; el.innerHTML = `<i style="background:${esc(to.tint)}"><img src="${esc(to.logo)}" alt=""></i>`;
    new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -10] }).setLngLat(end).addTo(map);
    const mine = map;
    const ready = new Promise(res => map.on('load', () => { if (mine === map) dress(); res(); }));
    if (!calm()) map.once('idle', () => { if (mine === map && !trip) map.easeTo({ bearing: 25, zoom: 16.3, duration: 9000, easing: t => 1 - (1 - t) ** 2 }); });
    ctx = { to, end, ready }; choices();
  };

  const COL = ['match', ['get', 'k'], 'walk', '#D9343E', 'plane', '#2F6FB0', 'boat', '#2F6FB0', 'car', '#B7791F', '#146C78'];
  function dress() {
    const set = (l, p, v) => { if (map.getLayer(l)) map.setPaintProperty(l, p, v); };
    try { map.setProjection({ type: 'globe' }); map.setSky({ 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, .7, 5, .4, 7, 0] }); } catch (e) {}
    set('background', 'background-color', '#EDF0EE'); set('park', 'fill-color', '#CFE6CF'); set('landcover_wood', 'fill-color', '#BFDDC1'); set('water', 'fill-color', '#A9CFE0');
    set('landuse_residential', 'fill-color', '#EDF0EE'); set('highway_minor', 'line-color', '#ffffff'); set('highway_path', 'line-color', '#ffffff');
    map.setLight({ anchor: 'viewport', color: '#ffffff', intensity: .22, position: [1.3, 210, 35] });
    map.getStyle().layers.forEach(l => { if (/shield/.test(l.id)) map.setLayoutProperty(l.id, 'visibility', 'none'); });
    const label = map.getStyle().layers.find(l => l.type === 'symbol');
    map.addLayer({ id: 'b3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 14, filter: ['!=', ['get', 'hide_3d'], true],
      paint: { 'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 6], 0, '#FFFFFF', 20, '#F4F1EA', 60, '#E9E5DC'], 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': .9 } }, label && label.id);
    ['plan', 'way'].forEach(s => map.addSource(s, { type: 'geojson', data: lines([]) }));
    const w = f => ['interpolate', ['linear'], ['zoom'], 2, 3 * f, 13, 5 * f, 17, 12 * f, 19, 22 * f], round = { 'line-cap': 'round', 'line-join': 'round' }, at = label && label.id;
    map.addLayer({ id: 'plan', type: 'line', source: 'plan', layout: round, paint: { 'line-color': COL, 'line-width': w(.6), 'line-opacity': .32 } }, at);
    map.addLayer({ id: 'way-edge', type: 'line', source: 'way', layout: round, paint: { 'line-color': '#fff', 'line-width': w(1.6) } }, at);
    map.addLayer({ id: 'way', type: 'line', source: 'way', layout: round, paint: { 'line-color': COL, 'line-width': w(1) } }, at);
  }
  const lines = a => ({ type: 'FeatureCollection', features: a.filter(x => x.pts.length > 1).map(x => ({ type: 'Feature', properties: { k: x.kind }, geometry: { type: 'LineString', coordinates: x.pts } })) });
  const paintWay = a => { const s = map && map.getSource('way'); if (s) s.setData(lines(a)); }, paintPlan = a => { const s = map && map.getSource('plan'); if (s) s.setData(lines(a)); };

  /* The chosen travel date, or now. Everything (timetables, flight links) follows it. */
  const when = () => { const v = $('#fly-when') && $('#fly-when').value, t = v ? +new Date(v) : 0; return Math.max(Date.now(), t || 0); };
  const later = () => when() - Date.now() > 6e4;

  /* Step 1: where from */
  function choices() {
    run++; hush(); stopLive(); dlg.classList.remove('moving'); $('.fly-turn').hidden = true;
    if (trip && trip.dot) trip.dot.remove(); trip = null; paintWay([]); paintPlan([]);
    $('.fly-opts').hidden = $('.fly-steps').hidden = $('.fly-more').hidden = $('.fly-note').hidden = true; $('.fly-g').hidden = $('.fly-priv').hidden = $('.fly-find').hidden = false; $('.fly-places').textContent = '';
    if ($('.fly-deal')) $('.fly-deal').hidden = false; $('.fly-sub').textContent = ctx.to.type;
    say('Where are you starting from?');
    const go = $('.fly-go'); go.inert = false; go.hidden = false;
    go.innerHTML = '<button class="main" type="button" data-f="me">From where I am</button><button type="button" data-f="uni">From the Union</button><button type="button" data-f="station">From the station</button>';
    go.onclick = e => { const b = e.target.closest('button'); if (!b) return; prime();
      if (b.dataset.f === 'me') locate(); else { const p = PLACES[b.dataset.f]; compare([p.ll[1], p.ll[0]], p.label, b.dataset.f); } };
    $('.fly-find').onsubmit = find;
    const wi = $('#fly-when'), iso = t => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16); wi.min = iso(Date.now()); wi.max = iso(Date.now() + 330 * 864e5);
  }
  function locate() {
    const id = run;
    if (!navigator.geolocation) return say("This browser can't share your location. Type where you are below instead.");
    say('Finding you… tap Allow if your phone asks.');
    navigator.geolocation.getCurrentPosition(p => { if (id === run) compare([p.coords.longitude, p.coords.latitude], 'you', 'me'); },
      () => { if (id === run) say("We couldn't get your location. Type where you are below, or pick a starting point."); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  }
  async function find(e) {
    e.preventDefault(); prime(); const q = $('#fly-q').value.trim(), box = $('.fly-places'), id = run; if (q.length < 2) return;
    $('#fly-q').blur(); box.textContent = 'Looking…'; let list = [];
    try {
      if (/^[a-z]{1,2}\d[a-z\d]?\s*\d[a-z]{2}$/i.test(q)) { const r = (await get('https://api.postcodes.io/postcodes/' + encodeURIComponent(q.replace(/\s/g, '')))).result; list = [{ n: r.postcode, s: r.admin_district || '', p: [r.longitude, r.latitude] }]; }
      else { const seen = {}, r = await get(`https://api.transitous.org/api/v1/geocode?language=en&text=${encodeURIComponent(q)}`);
        const code = /^[a-z]{3}$/i.test(q) && (await loadAirports().catch(() => [])).find(x => x[0] === q.toUpperCase()); if (code) list.push({ n: `${code[1]} (${code[0]})`, s: 'Airport', p: [code[3], code[2]] });
        const land = c => { try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(c); } catch (x) { return c; } };
        r.forEach(x => { const area = (x.areas || []).filter(a => a.name !== x.name && a.adminLevel >= 4).map(a => a.name).slice(0, 2).reverse(), s = [...new Set([...area, x.country && land(x.country)].filter(Boolean))].filter(a => a !== x.name).join(', '), k = x.name.toLowerCase() + s; if (!seen[k] && list.length < 4) { seen[k] = 1; list.push({ n: x.name === x.name.toUpperCase() ? x.name.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) : x.name, s, p: [x.lon, x.lat] }); } }); }
    } catch (x) {}
    if (id !== run) return; box.textContent = list.length ? '' : "Can't find that place. Try the nearest town or city.";
    list.forEach(x => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `${esc(x.n)}<small>${esc(x.s)}</small>`; b.onclick = () => { prime(); compare(x.p, x.n, 'typed'); }; box.appendChild(b); });
    if (list.length === 1) box.firstChild.click();
  }

  /* Step 2: the ways to get there */
  const memo = new Map();
  // What is really being looked up for this distance (same limits as options()), two lines at a time. Stops at the end, never loops.
  function thinking(d, from, name) {
    const gb = inGB(from), L = [`Measuring the way to ${name}`];
    if (d < 9000) L.push('Working out the walk'); if (d > 700 && d < 2.5e6) L.push('Looking up bus and train times', 'Comparing departures'); if (gb && d > 30000 && d < 2.5e6) L.push('Checking coaches too');
    if (gb && d > 700 && d < 8e5) L.push('Working out the drive or taxi'); if (d > (gb ? 3.5e5 : 2e5) || inMann(from)) L.push('Looking at flights'); L.push('Sorting the options');
    return '<div class="fly-think" aria-hidden="true"><div>' + L.map(x => `<p>${esc(x)}…</p>`).join('') + '</div></div>';
  }
  function roll(box) { if (!box) return; const el = box.firstChild, n = el.children.length; let i = 0; const t = setInterval(() => { if (!box.isConnected || i + 2 >= n) return clearInterval(t); i = Math.min(i + 2, n - 2); el.style.translate = `0 ${-22 * i}px`; }, 1300); }
  async function compare(from, label, tag) {
    const id = ++run, to = ctx.to; count('fly-go-' + tag); $('.fly-go').inert = true; $('.fly-find').hidden = true;
    say(dist(from, ctx.end) > 6e5 ? 'Checking flights, trains and boats…' : 'Checking walking, buses, trains and taxis…');
    // Placeholder rows straight away, and the same trip asked again within 3 minutes comes from memory (kinder to the free timetable service).
    const sk = $('.fly-opts'); sk.onclick = null; sk.innerHTML = thinking(dist(from, ctx.end), from, to.name) + '<div class="sk" style="height:22px;width:42%"></div>' + '<div class="sk" style="height:62px"></div>'.repeat(4); sk.setAttribute('aria-busy', 'true'); sk.hidden = false; roll($('.fly-think', sk));
    const key = [from.map(x => x.toFixed(4)), ctx.end, label, later() ? when() : 'now'].join('|'), old = memo.get(key); let list;
    if (old && Date.now() - old.t < 18e4) { list = old.list; ctx.later = old.later; } else { list = await options(from, ctx.end, label, to.name); if (ctx && list.length) memo.set(key, { t: Date.now(), list, later: ctx.later }); }
    sk.removeAttribute('aria-busy'); await Promise.race([ctx.ready, wait(9000)]);
    if (id !== run || !map) return;
    $('.fly-go').inert = false;
    if (!list.length || !map.getSource('way')) sk.hidden = true;
    if (!list.length) { $('.fly-find').hidden = false; return say("Couldn't work out a route just now. Google Maps below will still take you there."); }
    if (!map.getSource('way')) { $('.fly-find').hidden = false; return say('The map is slow to load. Try again, or use Google Maps below.'); }
    ctx.from = from; ctx.label = label; ctx.list = list; ctx.open = {}; showOptions();
  }
  function showOptions(stay) {
    const id = ++run; hush(); stopLive(); dlg.classList.remove('moving'); $('.fly-turn').hidden = true; if (trip && trip.dot) trip.dot.remove(); trip = {}; paintWay([]);
    const { list, from, end, label } = ctx, box = $('.fly-opts'), fast = Math.min(...list.map(o => o.secs)), paid = list.filter(o => o.fare && !o.fuel).sort((a, b) => a.fare[1] - b.fare[1])[0];
    $('.fly-find').hidden = $('.fly-priv').hidden = $('.fly-steps').hidden = $('.fly-more').hidden = $('.fly-g').hidden = true; if ($('.fly-deal')) $('.fly-deal').hidden = true;
    $('.fly-sub').textContent = `${metres(dist(from, end))} from ${label === 'you' ? 'where you are' : label}`;
    say(later() ? `Leaving ${new Date(when()).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}. Pick a way to see the trip.` : 'Pick a way to see the trip.'); box.hidden = false;
    const day = t => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: LDS }), hhmm = (t, tz) => { try { return new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz || LDS }); } catch (e) { return clock(t).slice(0, 5); } };
    const HEAD = { train: 'Trains', coach: 'Coaches', bus: 'Buses and local trains', plane: 'Flights', boat: 'Ferries', car: '', walk: '' }, tag = o => list.length > 1 && o === quickest ? '<i>fastest</i>' : list.length > 1 && o === paid ? '<i>cheapest</i>' : '', cost = o => o.fare ? (o.fare[1] ? 'about ' : '') + money(o.fare) : 'check price';
    const kinds = [...new Set(list.map(o => o.id))]; const quickest = list.find(o => o.secs === fast);
    box.innerHTML = kinds.map(k => {
      const all = list.filter(o => o.id === k); if (!HEAD[k]) { const o = all[0]; return `<button type="button" class="solo" data-i="${list.indexOf(o)}">${svg(MODE[o.icon])}<b>${esc(o.title)}${tag(o)}</b><em>${hm(o.secs)}</em><small>${esc(o.sum)}</small><small>${cost(o)}</small></button>`; }
      let show = all; if (!ctx.open[k]) { const n = k === 'plane' ? 4 : 3; show = all.slice(0, n); if (all[0].timed && new Set(show.map(o => o.firms)).size < 2) { const alt = all.find(o => o.firms !== show[0].firms); if (alt) show = [...show.slice(0, n - 1), alt]; } all.filter(o => o === quickest || o === paid).forEach(o => { if (!show.includes(o)) show.push(o); }); show.sort((x, y) => all.indexOf(x) - all.indexOf(y)); }
      const names = [...new Set(all.flatMap(o => o.who && k !== 'bus' ? o.who.split(' + ') : (o.firms || '').split(',')))].filter(Boolean); const rest = all.length - show.length, live = all[0].timed; let was = day(Date.now());
      return `<section><h4>${svg(MODE[k])}${live && !later() && show[0].dep - Date.now() < 12 * 36e5 ? 'Next ' + HEAD[k].toLowerCase() : HEAD[k]}</h4>` + (names.length > 1 ? `<small class="firms">${names.length} operators: ${esc(names.slice(0, 6).join(', '))}${names.length > 6 ? ` and ${names.length - 6} more in the list` : ''}</small>` : '') + show.map(o => { let d = ''; if (live && day(o.dep) !== was) { was = day(o.dep); d = `<p>${was}</p>`; } const mins = Math.round((o.dep - Date.now()) / 6e4);
        return `${d}<button type="button" data-i="${list.indexOf(o)}">${live ? `<b>${hhmm(o.dep, o.legs[0].tz)} → ${hhmm(o.arr)}${day(o.arr) !== day(o.dep) ? ' ' + day(o.arr).slice(0, 3) : ''}${tag(o)}</b><em>${hm(o.secs)}</em><small>${esc(o.who)} · ${esc(o.sum)}${mins >= 0 && mins < 60 ? ` · in ${Math.max(1, mins)} min` : ''}</small>` : `<b>${esc(o.who)}${tag(o)}</b><em>from ${hm(o.secs)}</em><small>${esc(o.sum)}</small>`}<small>${cost(o)}</small></button>`; }).join('')
        + (rest || live ? `<button type="button" class="more" data-more="${k}">${rest ? `Show ${rest} more` : k === 'bus' ? 'Later buses' : k === 'train' ? 'Later trains' : 'Later coaches'}</button>` : '') + '</section>'; }).join('');
    const notes = []; if (list.some(o => o.timed)) { const first = Math.min(...list.filter(o => o.timed).map(o => o.dep)); notes.push((first - when() > 6 * 36e5 ? 'Nothing runs before then. ' : '') + 'Train, bus and coach times come from the real timetables for that day.'); } if (list.some(o => o.rough)) notes.push('Flights and ferries: who runs them and the quickest it could take. Not every one runs every day, so tap one for live times and prices.'); if (list.some(o => o.legs.some(l => l.gap))) { const loc = list.map(o => o.local).find(Boolean); notes.push('Where we found no bus or train times for part of a trip, it shows the road trip instead.' + (loc ? ` Local operators to check: ${loc}.` : '')); } notes.push('Prices are estimates for one adult, one way.');
    const n = $('.fly-note'); n.textContent = notes.join(' '); n.hidden = false;
    box.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (!b.dataset.more) { prime(); return pick(list[+b.dataset.i]); }
      const k = b.dataset.more, all = list.filter(o => o.id === k), top = $('.fly-card').scrollTop; if (/^Show/.test(b.textContent)) ctx.open[k] = 1;
      else { b.disabled = true; b.textContent = 'Looking…'; const more = (await ctx.later(all[all.length - 1].dep + 6e4, k).catch(() => [])).filter(o => !list.some(x => x.key === o.key)).slice(0, 6); if (id !== run) return; if (!more.length) { b.textContent = 'No later ones found'; return; } ctx.open[k] = 1; list.splice(list.indexOf(all[all.length - 1]) + 1, 0, ...more); }
      showOptions(true); $('.fly-card').scrollTop = top; };
    const go = $('.fly-go'); go.innerHTML = '<button type="button" style="grid-column:1/-1">Change start</button>'; go.onclick = choices;
    if (stay) return;
    paintPlan([{ kind: 'x', pts: dist(from, end) > 3e5 ? arc(from, end) : [from, end] }]);
    fit([from, end].concat(dist(from, end) > 3e5 ? arc(from, end, 12) : []), calm() ? 0 : 2200);
  }

  /* Step 3: build the film of that trip, one segment per walk, train, flight... */
  async function pick(o) {
    const id = ++run, { to, end, label } = ctx; count('fly-by-' + o.id); say('Getting the trip ready…'); $('.fly-opts').inert = true;
    const legs = o.legs.slice(), segs = []; let last = null;
    if (o.route) segs.push(walkSeg(o.route, to.name));
    else {
      if (legs[legs.length - 1].kind === 'walk') { last = legs.pop(); try { last.route = await osrm('foot', legs[legs.length - 1].pts.slice(-1)[0], end, true); } catch (e) {} }
      if (id !== run || !map) return;
      legs.forEach(l => { const g = measure(l.pts); segs.push({ ...l, ...g }); });
      if (last) segs.push(last.route ? { ...walkSeg(last.route, to.name), from: last.from, to: last.to } : { ...last, ...measure(last.pts) });
    }
    $('.fly-opts').inert = false;
    trip = { o, segs, label }; $('.fly-opts').hidden = $('.fly-note').hidden = true; if ($('.fly-deal')) $('.fly-deal').hidden = false;
    $('.fly-sub').textContent = `${o.who || o.title} · ${o.rough ? 'from ' : ''}${hm(o.secs)}${o.fare ? ' · ' + (o.fare[1] ? 'about ' : '') + money(o.fare) : ''}`;
    const turns = s => s.steps.map((x, i) => `<li>${esc(x.way === 'arrive' ? 'Arrive at ' + x.text : x.text + (x.street ? (x.way === 'straight' ? ' along ' : ' onto ') + x.street : ''))}${i < s.steps.length - 1 ? `, ${metres(s.steps[i + 1].at - x.at)}` : ''}</li>`).join('');
    $('.fly-steps ol').innerHTML = segs.map(s => s.steps ? (segs.length > 1 ? `<li><b>Walk ${metres(s.m)}</b><small>${hm(s.secs)}</small></li>` : '') + turns(s) : `<li><b>${esc(s.name)}</b> ${s.kind === 'walk' ? '' : (s.co && !s.name.includes(s.co) ? '(' + esc(s.co) + ') ' : '') + esc(s.from) + ' '}to ${esc(s.to)}<small>${o.timed && s.dep ? `${clock(s.dep, s.tz).slice(0, 5)} to ${clock(s.arr, s.tz2).slice(0, 5)} · ` : ''}${hm(s.secs)}${s.kind === 'plane' ? ` in the air${s.wait ? ` · be there ${s.wait} h before` : ''}` : ''}</small></li>`).join('');
    const more = $('.fly-more'); more.innerHTML = o.links.map(l => `<a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.t)}</a>`).join('');
    paintPlan(segs); film();
  }

  const at = (g, d) => { const { pts, cum } = g; let lo = 1, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < d) lo = m + 1; else hi = m; } const i = lo, t = Math.min(1, Math.max(0, (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1))); return { i, p: [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t] }; };
  const nextStep = (s, d) => s.steps.find(x => x.at > d + 4) || s.steps[s.steps.length - 1];
  function banner(s, d) {
    const b = $('.fly-turn'); let key, icon, top, sub;
    if (s.steps) { const n = nextStep(s, d); key = n.way + n.at; icon = svg(ARROWS[n.way]); top = n.way === 'arrive' ? n.text : n.street || n.text; sub = (n.way === 'arrive' ? 'Arriving in ' : n.street && n.way !== 'straight' ? n.text + ' in ' : 'In ') + metres(Math.max(0, n.at - d)); }
    else { key = s.name + s.from; icon = svg(MODE[s.kind]); top = `${s.name} to ${s.to}`; sub = `From ${s.from} · ${hm(s.secs)}`; }
    if (b.dataset.k !== key) { b.dataset.k = key; b.innerHTML = icon + `<div><b>${esc(top)}</b><span></span></div>`; }
    b.querySelector('span').textContent = sub; b.hidden = false;
  }
  function fit(pts, ms, pitch = 30) {
    const b = pts.reduce((b, p) => b.extend(p), new maplibregl.LngLatBounds(pts[0], pts[0])), pd = pad(); map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    const far = dist(pts[0], pts[pts.length - 1]) > 2e6;
    if (far) { // show the whole globe, turned to the middle of the trip
      const w = dlg.clientWidth - pd.left - (pd.left ? 60 : 0), h = dlg.clientHeight - pd.top - pd.bottom, L = arc(pts[0], ctx.end, 2); map.setPadding({ ...pd, top: pd.top, left: pd.left + (pd.left ? 60 : 0) });
      return map.flyTo({ center: L[1], zoom: Math.log2(Math.min(w, h) * .96 * Math.PI / 512), pitch: 0, bearing: 0, duration: ms, essential: true }); }
    map.fitBounds(b, { padding: { top: pd.top + 30, bottom: pd.bottom + 20, left: pd.left + (pd.left ? 110 : 40), right: 50 }, pitch: pitch, bearing: 0, duration: ms, maxZoom: 17 });
  }
  function marker(kind) { if (trip.dot) trip.dot.remove(); const e = document.createElement('div'); e.className = kind === 'walk' ? 'fly-dot' : 'fly-ride'; if (kind !== 'walk') e.innerHTML = svg(MODE[kind]); return trip.dot = new maplibregl.Marker({ element: e }).setLngLat([0, 0]).addTo(map); }
  const zoomFor = (s, p) => s.steps ? 17 : Math.max(2.2, Math.min(16.2, Math.log2(78271 * Math.cos(p[1] * rad) * Math.min(1000, dlg.clientWidth) / (s.total * (s.kind === 'plane' ? .75 : .5)))));
  const legSay = s => s.kind === 'walk' ? `Walk ${spoken(s.total)} to ${s.to}.` : s.kind === 'plane' ? `Fly from ${s.from.replace(/ \(.*/, '')} to ${s.to.replace(/ \(.*/, '')}. About ${hmSay(s.secs)} in the air.` : s.kind === 'car' ? `Go by road to ${s.to}. About ${hmSay(s.secs)}.` : `Take the ${s.name.replace(/^Bus (.*)/, 'number $1 bus')} from ${s.from} to ${s.to}. ${hmSay(s.secs)}.`;
  const call = t => { const v = $('.fly-v'); if (v) v.dataset.last = t; speak(t); };

  /* Position along a segment for a given time: each stretch between two turns is long enough for the voice to finish its sentence. */
  function timeline(s) {
    if (!s.steps) { const t = legSay(s), ms = Math.max(s.kind === 'plane' ? 6500 : 3400, Math.min(6500, s.total / 60), need(t)); return { ms, cues: [{ t: 0, say: t }], pos: x => (x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2) * s.total }; }
    const base = Math.min(17000, Math.max(8000, s.total * 8)) / s.total, k = [[0, 0]], cues = []; let t = 0, d = 0;
    s.steps.forEach(x => { if (x.at - d < 1 && x.way !== 'arrive') return; const line = sayStep(x, x.at - d); cues.push({ t, say: line }); t += Math.max((x.at - d) * base, need(line), 350); d = x.at; k.push([t, d]); });
    return { ms: t, cues, pos: x => { const m = x * t; let i = 1; while (i < k.length - 1 && k[i][0] < m) i++; const f = Math.min(1, (m - k[i - 1][0]) / ((k[i][0] - k[i - 1][0]) || 1)); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * f; } };
  }

  async function film() {
    const id = ++run, T = trip, ok = () => id === run && map;
    dlg.classList.add('moving'); const at0 = dlg.querySelector('.maplibregl-ctrl-attrib'); if (at0) { at0.classList.remove('maplibregl-compact-show'); at0.removeAttribute('open'); }
    ['.fly-steps', '.fly-priv', '.fly-g', '.fly-more', '.fly-find'].forEach(s => { $(s).hidden = true; }); say('');
    const go = $('.fly-go'); go.innerHTML = '<button class="main" type="button">Skip to the end</button>';
    if (calm()) { paintWay(T.segs); fit(T.segs.flatMap(s => s.pts), 0); return arrive(id, true); }
    go.onclick = () => { if (id === run) { map.stop(); hush(); paintWay(T.segs); arrive(id, false, true); } };
    paintWay([]);
    for (let n = 0; n < T.segs.length; n++) {
      const s = T.segs[n], first = s.pts[0], zoom = zoomFor(s, first), close = zoom > 13.5, look = d => bearing(at(s, d).p, at(s, Math.min(s.total, d + Math.max(45, s.total * .05))).p);
      let brg = close ? look(0) : 0; const dot = marker(s.kind); dot.setLngLat(first);
      const pitch = close ? 62 : zoom > 8 ? 48 : zoom > 5 ? 30 : 0, prevDone = T.segs.slice(0, n);
      map.stop(); map.setPadding(pad()); banner(s, 0);
      const hop = n ? 1700 : 2800; map.flyTo({ center: first, zoom, pitch, bearing: brg, duration: hop, essential: true }); await wait(hop + 150); if (!ok()) return;
      const tl = timeline(s); let cue = 0;
      await new Promise(res => { let t0 = 0, prev = 0, last = 0;
        const frame = now => {
          if (!ok()) return res(); if (!t0) t0 = prev = now;
          const x = Math.min(1, (now - t0) / tl.ms), d = tl.pos(x), dt = Math.min(100, now - prev); prev = now;
          while (tl.cues[cue] && now - t0 >= tl.cues[cue].t) call(tl.cues[cue++].say);
          const { i, p } = at(s, d); if (close) brg = (brg + turn(brg, d > s.total - 25 ? brg : look(d)) * (1 - Math.exp(-dt / 480)) + 360) % 360;
          map.jumpTo({ center: p, bearing: brg, pitch, zoom }); dot.setLngLat(p);
          if (s.kind === 'plane') { const e = dot.getElement().firstChild; if (e) e.style.transform = `rotate(${Math.round(look(d))}deg)`; }
          if (now - last > 45 || x === 1) { last = now; paintWay(prevDone.concat([{ kind: s.kind, pts: s.pts.slice(0, i).concat([p]) }])); banner(s, d); }
          if (x < 1) requestAnimationFrame(frame); else res();
        }; requestAnimationFrame(frame); });
      if (!ok()) return; for (let k = 0; k < 12 && voiceOn && synth && synth.speaking && ok(); k++) await wait(200);
      if (!ok()) return;
    }
    arrive(id);
  }

  function arrive(was, still, skipped) {
    if (was !== run) return; const id = ++run, T = trip, o = T.o, walk = o.id === 'walk', mine = ctx.label === 'you';
    dlg.classList.remove('moving'); $('.fly-turn').hidden = true; $('.fly-steps').hidden = $('.fly-more').hidden = false;
    say(still ? "Here's the trip." : "And you're there lah. Now for the real one."); if (!still && !skipped) call(`You have arrived at ${ctx.to.name}.`);
    const n = $('.fly-note'); n.textContent = (walk ? '' : o.fuel ? 'Price is fuel only, before parking. ' : 'Price is an estimate for one adult, one way. ') + (walk ? 'Voice directions on the walk need this page open and your screen on.' : o.rough ? 'Times are the quickest possible, not a booking. Check visas and passport rules yourself.' : ''); n.hidden = walk && !mine;
    const go = $('.fly-go'), l0 = o.links[0];
    go.innerHTML = (walk && mine ? '<button class="main" type="button" data-a="live">Start walking with voice</button>' : `<a class="main" href="${esc(l0.u)}" target="_blank" rel="noopener">${esc(walk ? 'Start walking in Google Maps' : l0.t)}</a>`) + (still ? '' : '<button type="button" data-a="again">Play again</button>') + '<button type="button" data-a="ways">Other ways</button>';
    if (!(walk && mine)) $('.fly-more').innerHTML = o.links.slice(1).map(l => `<a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.t)}</a>`).join(''); 
    go.onclick = e => { const b = e.target.closest('button'); if (!b) return; prime(); if (b.dataset.a === 'again') film(); else if (b.dataset.a === 'live') live(); else { map.stop(); showOptions(); } };
    if (still) return;
    if (T.dot) T.dot.remove(); T.dot = null;
    const pin = dlg.querySelector('.fly-pin'); pin.classList.remove('drop'); void pin.offsetWidth; pin.classList.add('drop');
    map.setPadding(pad());
    if (skipped) return fit(T.segs.flatMap(s => s.pts), 1800);
    map.easeTo({ center: ctx.end, zoom: 17.4, pitch: 60, bearing: map.getBearing() + 50, duration: 3200, easing: t => 1 - (1 - t) ** 3, essential: true });
    setTimeout(() => { if (id === run && map) fit(T.segs.flatMap(s => s.pts), 2800); }, 4300);
  }

  /* Step 4: the real walk. Follows the phone, speaks each turn early and again at the corner, and finds a new way if they wander off. */
  async function live() {
    const id = ++run; let s = trip.segs[0], done = 0, off = 0, told = '', busy = false, brg = map.getBearing(); count('fly-live');
    dlg.classList.add('moving'); ['.fly-steps', '.fly-more', '.fly-note'].forEach(x => { $(x).hidden = true; }); say('Finding you…');
    const go = $('.fly-go'); go.innerHTML = '<button class="main" type="button">Stop</button>'; go.onclick = () => { stopLive(); hush(); arrive(run, false, true); };
    const dot = marker('walk'); dot.setLngLat(s.pts[0]); paintWay([s]); map.stop(); map.setPadding(pad());
    try { lock = await navigator.wakeLock.request('screen'); } catch (e) {}
    if (id !== run) return stopLive();
    const near = p => { let b = { d: Infinity, at: 0 }; const k = Math.cos(p[1] * rad); for (let i = 1; i < s.pts.length; i++) { const a = s.pts[i - 1], c = s.pts[i], vx = (c[0] - a[0]) * k, vy = c[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * k * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy || 1))), q = [a[0] + (c[0] - a[0]) * t, a[1] + vy * t], d = dist(p, q), where = s.cum[i - 1] + (s.cum[i] - s.cum[i - 1]) * t, cost = d + Math.max(0, done - where - 40) * .3 + Math.max(0, where - done - 250) * .1; if (cost < (b.cost ?? Infinity)) b = { d, at: where, p: q, cost }; } return b; };
    watch = navigator.geolocation.watchPosition(async g => {
      if (id !== run || !map || busy) return; const p = [g.coords.longitude, g.coords.latitude], acc = g.coords.accuracy || 20, n = near(p); say('');
      if (n.d > Math.max(45, acc * 1.3)) { if (++off >= 3) { busy = true; call('Finding a new way.'); try { s = trip.segs[0] = walkSeg(await osrm('foot', p, ctx.end, true), ctx.to.name); done = 0; told = ''; if (id === run && map) { paintPlan([s]); paintWay([s]); } } catch (e) {} off = 0; busy = false; } dot.setLngLat(p); return; }
      off = 0; done = n.at; dot.setLngLat(n.d < 25 ? n.p : p); banner(s, done);
      const next = nextStep(s, done), left = next.at - done, brgTo = bearing(at(s, done).p, at(s, Math.min(s.total, done + 40)).p); brg = brg + turn(brg, brgTo);
      map.easeTo({ center: n.d < 25 ? n.p : p, zoom: 17.5, pitch: 60, bearing: brg, duration: 900, essential: true });
      if (s.total - done < 18 || dist(p, ctx.end) < 18) { call(`You have arrived at ${ctx.to.name}.`); stopLive(); return arrive(id, false, true); }
      const key = next.at + (left < 28 ? 'now' : left < 120 ? 'soon' : 'far'); if (told !== key) { const far = /far$/.test(key); if (!(far && told.startsWith(String(next.at)))) call(sayStep(next, left, left < 28)); told = key; }
    }, () => { if (id === run) say("Lost your location. Check that it's allowed, or use Google Maps."); }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
  }
})();
