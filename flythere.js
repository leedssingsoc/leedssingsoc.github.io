/* "Fly there": 3D walking directions to a partner (Jarryl, 25 Dec 2026). Loaded only when someone taps Directions on a partner.
   Free services, no keys: MapLibre GL (cdnjs), OpenFreeMap 3D map, FOSSGIS walking routes (routing.openstreetmap.de, light use).
   The visitor's position is asked for only when they tap "From where I am"; it goes to the route service and is never stored.
   window.flyThere({ name, type, deals, logo, tint, ll:[lat,lon], maps }) opens it. */
(function () {
  const LIB = 'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.min.';
  const PLACES = { uni: { ll: [53.80690, -1.55620], label: 'Leeds University Union' }, station: { ll: [53.79560, -1.54760], label: 'Leeds train station' } };
  const MAX_WALK = 7000;  // metres in a straight line; further than this we send people to Google Maps for a bus or train
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const count = p => { if (window.goatcounter && goatcounter.count) goatcounter.count({ path: p, event: true }); };

  /* Geometry. Points are [lon, lat]. */
  const R = 6371000, rad = Math.PI / 180;
  const dist = (a, b) => { const x = (b[0] - a[0]) * rad * Math.cos((a[1] + b[1]) / 2 * rad), y = (b[1] - a[1]) * rad; return Math.hypot(x, y) * R; };
  const bearing = (a, b) => (Math.atan2((b[0] - a[0]) * Math.cos((a[1] + b[1]) / 2 * rad), b[1] - a[1]) / rad + 360) % 360;
  const turn = (a, b) => ((b - a + 540) % 360) - 180;
  const metres = m => m >= 950 ? (m / 1000).toFixed(1) + ' km' : Math.max(10, Math.round(m / 10) * 10) + ' m';

  const css = `
dialog.fly{border:0;padding:0;margin:auto;width:min(1180px,100vw);max-width:100vw;height:min(92vh,100%);max-height:100dvh;border-radius:18px;overflow:hidden;background:#E9EDEB;color:var(--ink);font-family:var(--body);box-shadow:0 30px 80px rgba(0,0,0,.35)}
dialog.fly::backdrop{background:rgba(8,20,23,.6);backdrop-filter:blur(3px)}
@media (max-width:760px){dialog.fly{width:100vw;height:100dvh;border-radius:0;margin:0}}
.fly-map{position:absolute!important;inset:0}
.fly .maplibregl-canvas:focus-visible{outline:none}
.fly button,.fly a{touch-action:manipulation}
.fly :is(button,a,summary):focus-visible{outline:3px solid var(--red);outline-offset:3px}
.fly-x{all:unset;cursor:pointer;position:absolute;z-index:3;right:14px;top:calc(14px + env(safe-area-inset-top,0px));width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-size:24px;background:#fff;box-shadow:0 4px 16px rgba(14,42,47,.22)}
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
@media (max-width:760px){.fly-card{left:10px;width:calc(100% - 20px);bottom:calc(10px + env(safe-area-inset-bottom,0px));max-height:64%}.fly .maplibregl-ctrl-bottom-right{bottom:auto;top:72px}.fly.moving .fly-card{padding:12px 14px}.fly.moving .fly-who{grid-template-columns:44px 1fr}.fly.moving .fly-who .fl{width:44px;height:44px}.fly.moving .fly-who .fl img{width:36px;height:36px}.fly.moving .fly-deal{display:none}}
@media (prefers-reduced-motion:reduce){.fly-dot::after,.fly-pin.drop i{animation:none}}`;

  const ARROWS = {
    left: 'M20 25V14a4 4 0 0 0-4-4H6m5-6L5 10l6 6', right: 'M8 25V14a4 4 0 0 1 4-4h10m-5-6 6 6-6 6', straight: 'M14 25V4m-7 7 7-7 7 7',
    back: 'M20 25V11a6 6 0 0 0-12 0v10m-5-5 5 5 5-5', arrive: 'M14 26s8-8 8-14a8 8 0 0 0-16 0c0 6 8 14 8 14Zm0-11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z' };
  const arrow = k => `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="${ARROWS[k]}"/></svg>`;

  let libs = null;
  const loadLibs = () => libs || (libs = new Promise((res, rej) => {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = LIB + 'css'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = LIB + 'js'; s.onload = res; s.onerror = () => { libs = null; rej(new Error('map')); }; document.head.appendChild(s);
  }));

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

  let dlg = null, map = null, run = 0, trip = null;
  function build() {
    dlg = document.createElement('dialog'); dlg.className = 'fly'; document.body.appendChild(dlg);
    dlg.addEventListener('close', () => { run++; if (map) { map.remove(); map = null; } trip = null; dlg.textContent = ''; document.documentElement.classList.remove('noscroll'); });
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  }
  const $ = s => dlg.querySelector(s);
  const pad = () => { const w = dlg.clientWidth, h = dlg.clientHeight; return w <= 760 ? { top: 110, bottom: Math.min(h * .5, ($('.fly-card')?.offsetHeight || 200) + 20), left: 0, right: 0 } : { top: 60, bottom: 0, left: Math.min(300, w * .28), right: 0 }; };

  window.flyThere = async function (to) {
    if (!dlg) build();
    const id = ++run;
    await loadLibs(); if (id !== run) return;
    dlg.setAttribute('aria-label', 'Directions to ' + to.name);
    dlg.innerHTML = `<div class="fly-map"></div>
      <div class="fly-turn" hidden></div>
      <button class="fly-x" type="button" aria-label="Close directions">×</button>
      <div class="fly-card"><div class="fly-who"><span class="fl" style="background:${esc(to.tint)}"><img src="${esc(to.logo)}" alt=""></span><div><h3>${esc(to.name)}</h3><p class="fly-sub">${esc(to.type)}</p></div></div>
        ${to.deals ? `<p class="fly-deal">${esc(to.deals)}</p>` : ''}
        <p class="fly-say" role="status">Where are you starting from?</p>
        <div class="fly-go"></div>
        <details class="fly-steps" hidden><summary>All the turns</summary><ol></ol></details>
        <a class="fly-g" href="${esc(to.maps)}" target="_blank" rel="noopener">Open in Google Maps</a>
        <p class="fly-priv">Your location goes to a free map service just to draw the route. We don't see it or keep it.</p></div>`;
    $('.fly-x').addEventListener('click', () => dlg.close());
    if (!dlg.open) { dlg.showModal(); document.documentElement.classList.add('noscroll'); }
    count('fly-open');
    const end = [to.ll[1], to.ll[0]];
    map = new maplibregl.Map({ container: $('.fly-map'), style: 'https://tiles.openfreemap.org/styles/positron', center: end, zoom: 15.6, pitch: 58, bearing: -20, maxPitch: 70, attributionControl: false, fadeDuration: 100 });
    map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: 'Routes: <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noopener">FOSSGIS</a>' }), 'bottom-right');
    map.setPadding(pad());
    const el = document.createElement('div'); el.className = 'fly-pin drop'; el.innerHTML = `<i style="background:${esc(to.tint)}"><img src="${esc(to.logo)}" alt=""></i>`;
    new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -10] }).setLngLat(end).addTo(map);
    const mine = map;
    const ready = new Promise(res => map.on('load', () => { if (mine === map) dress(); res(); }));
    if (!calm()) map.once('idle', () => { if (mine === map && !trip) map.easeTo({ bearing: 25, zoom: 16.3, duration: 9000, easing: t => 1 - (1 - t) ** 2 }); });
    choices(to, end, ready);
  };

  function dress() {
    const set = (l, p, v) => { if (map.getLayer(l)) map.setPaintProperty(l, p, v); };
    set('background', 'background-color', '#EDF0EE'); set('park', 'fill-color', '#CFE6CF'); set('landcover_wood', 'fill-color', '#BFDDC1'); set('water', 'fill-color', '#A9CFE0');
    set('landuse_residential', 'fill-color', '#EDF0EE'); set('highway_minor', 'line-color', '#ffffff'); set('highway_path', 'line-color', '#ffffff');
    map.setLight({ anchor: 'viewport', color: '#ffffff', intensity: .22, position: [1.3, 210, 35] });
    map.getStyle().layers.forEach(l => { if (/shield/.test(l.id)) map.setLayoutProperty(l.id, 'visibility', 'none'); });
    const label = map.getStyle().layers.find(l => l.type === 'symbol');
    map.addLayer({ id: 'b3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 14, filter: ['!=', ['get', 'hide_3d'], true],
      paint: { 'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 6], 0, '#FFFFFF', 20, '#F4F1EA', 60, '#E9E5DC'], 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': .9 } }, label && label.id);
    map.addSource('way', { type: 'geojson', data: line([]) });
    const w = f => ['interpolate', ['linear'], ['zoom'], 13, 5 * f, 17, 12 * f, 19, 22 * f];
    map.addLayer({ id: 'way-edge', type: 'line', source: 'way', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': w(1.6) } }, label && label.id);
    map.addLayer({ id: 'way', type: 'line', source: 'way', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#D9343E', 'line-width': w(1) } }, label && label.id);
  }
  const line = c => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: c } });

  function choices(to, end, ready) {
    const go = $('.fly-go');
    go.innerHTML = '<button class="main" type="button" data-f="me">From where I am</button><button type="button" data-f="uni">From the Union</button><button type="button" data-f="station">From the station</button>';
    go.onclick = e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.f === 'me') locate(to, end, ready); else start(to, end, [PLACES[b.dataset.f].ll[1], PLACES[b.dataset.f].ll[0]], PLACES[b.dataset.f].label, ready); };
  }
  const say = (t) => { const s = $('.fly-say'); if (s) { s.hidden = !t; s.textContent = t; } };

  function locate(to, end, ready) {
    const id = run;
    if (!navigator.geolocation) return say("This browser can't share your location. Pick a starting point below, or use Google Maps.");
    say('Finding you… tap Allow if your phone asks.');
    navigator.geolocation.getCurrentPosition(p => {
      if (id !== run) return;
      const me = [p.coords.longitude, p.coords.latitude], d = dist(me, end);
      if (d > MAX_WALK) return say(`You're about ${Math.round(d / 1000)} km away, too far to walk lah. Google Maps can find you a bus or train, or start from the station.`);
      start(to, end, me, 'you', ready);
    }, () => { if (id === run) say("We couldn't get your location. Pick a starting point below, or use Google Maps."); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  }

  async function start(to, end, from, label, ready) {
    const id = run; say('Finding the way…'); $('.fly-go').inert = true;
    let route;
    try {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
      const r = await fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${from.map(x => x.toFixed(5))};${end}?overview=full&geometries=geojson&steps=true`, { signal: c.signal, referrerPolicy: 'strict-origin' });
      clearTimeout(t); route = (await r.json()).routes[0]; if (!route || route.geometry.coordinates.length < 2) throw 0;
    } catch (e) { if (id === run) { $('.fly-go').inert = false; say("Couldn't find the walking route just now. Google Maps below will still take you there."); } return; }
    await Promise.race([ready, new Promise(r => setTimeout(r, 9000))]);
    if (id !== run || !map) return;
    if (!map.getSource('way')) { $('.fly-go').inert = false; return say('The map is slow to load. Try again, or use Google Maps below.'); }
    count('fly-go-' + (label === 'you' ? 'me' : label === PLACES.uni.label ? 'uni' : 'station'));
    const pts = route.geometry.coordinates, cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
    const total = cum[cum.length - 1], k = total / (route.distance || total), steps = plan(route, to.name).map(s => ({ ...s, at: s.at * k }));
    trip = { to, end, from, label, ready, pts, cum, total, steps, mins: Math.max(1, Math.round(route.duration / 60)) };
    const sub = $('.fly-sub'); sub.textContent = `${trip.mins} min walk · ${metres(total)} from ${label === 'you' ? 'where you are' : label}`;
    $('.fly-steps ol').innerHTML = steps.map((s, i) => `<li>${esc(s.way === 'arrive' ? 'Arrive at ' + s.text : s.text + (s.street ? (s.way === 'straight' ? ' along ' : ' onto ') + s.street : ''))}${i < steps.length - 1 ? `, ${metres(steps[i + 1].at - s.at)}` : ''}</li>`).join('');
    // Google Maps gets the same start and end, for the real walk.
    $('.fly-g').href = `https://www.google.com/maps/dir/?api=1${label === 'you' ? '' : '&origin=' + encodeURIComponent(label + ', Leeds')}&destination=${encodeURIComponent(new URL(to.maps).searchParams.get('query') || to.ll.join(','))}&travelmode=walking`;
    fly();
  }

  const at = d => { const { pts, cum } = trip; let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const t = Math.min(1, Math.max(0, (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1))); return { i, p: [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t] }; };
  function banner(d) {
    const s = trip.steps.find(x => x.at > d + 4) || trip.steps[trip.steps.length - 1], key = s.way + s.at, b = $('.fly-turn');
    if (b.dataset.k !== key) { b.dataset.k = key; b.innerHTML = arrow(s.way) + `<div><b>${esc(s.way === 'arrive' ? s.text : s.street || s.text)}</b><span></span></div>`; }
    b.querySelector('span').textContent = (s.way === 'arrive' ? 'Arriving in ' : s.street && s.way !== 'straight' ? s.text + ' in ' : 'In ') + metres(Math.max(0, s.at - d)); b.hidden = false;
  }

  function overview(ms) {
    const b = trip.pts.reduce((b, p) => b.extend(p), new maplibregl.LngLatBounds(trip.pts[0], trip.pts[0])).extend(trip.end), pd = pad();
    map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    map.fitBounds(b, { padding: { top: pd.top + 40, bottom: pd.bottom + 30, left: pd.left + (pd.left ? 110 : 40), right: 60 }, pitch: 35, bearing: 0, duration: ms, maxZoom: 17 });
  }

  function fly() {
    const id = ++run, T = trip; let dot = T.dot;
    dlg.classList.add('moving'); dlg.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'); dlg.querySelector('.maplibregl-ctrl-attrib')?.removeAttribute('open'); $('.fly-steps').hidden = true; $('.fly-priv').hidden = true; $('.fly-g').hidden = true; say('');
    if (!dot) { const e = document.createElement('div'); e.className = 'fly-dot'; dot = T.dot = new maplibregl.Marker({ element: e }).setLngLat(T.pts[0]).addTo(map); }
    dot.setLngLat(T.pts[0]);
    const go = $('.fly-go'); go.inert = false; go.innerHTML = '<button class="main" type="button">Skip to the end</button>';
    if (calm()) { map.getSource('way').setData(line(T.pts)); overview(0); return arrive(id, true); }
    go.onclick = () => { if (id === run) { map.stop(); map.getSource('way').setData(line(T.pts)); dot.setLngLat(T.pts[T.pts.length - 1]); arrive(id); } };
    map.getSource('way').setData(line([]));
    // 1. Swoop down to the start, 2. follow the route, 3. arrive. Longer walks fly faster, 10 to 20 seconds in all.
    const look = d => bearing(at(d).p, at(Math.min(T.total, d + Math.max(45, T.total * .05))).p);
    let brg = look(0); map.stop(); map.setPadding(pad()); banner(0);
    map.flyTo({ center: T.pts[0], zoom: 17, pitch: 62, bearing: brg, duration: 2800, essential: true });
    const ms = Math.min(17000, Math.max(8000, T.total * 8)); let t0 = 0, prev = 0, last = 0;
    const frame = now => {
      if (id !== run || !map) return;
      if (!t0) { t0 = prev = now; }
      const x = Math.min(1, (now - t0) / ms), e = x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2, d = (.35 * x + .65 * e) * T.total, dt = Math.min(100, now - prev); prev = now;
      const { i, p } = at(d);
      brg = (brg + turn(brg, d > T.total - 25 ? brg : look(d)) * (1 - Math.exp(-dt / 480)) + 360) % 360;
      map.jumpTo({ center: p, bearing: brg, pitch: 62, zoom: 17 }); dot.setLngLat(p);
      if (now - last > 40 || x === 1) { last = now; map.getSource('way').setData(line(T.pts.slice(0, i).concat([p]))); banner(d); }
      if (x < 1) requestAnimationFrame(frame); else arrive(id);
    };
    setTimeout(() => { if (id === run) requestAnimationFrame(frame); }, 3100);
  }

  function arrive(was, still) {
    if (was !== run) return; const id = ++run;
    dlg.classList.remove('moving'); $('.fly-turn').hidden = true; $('.fly-g').hidden = false; $('.fly-steps').hidden = false;
    say(still ? `Here's the walk from ${trip.label === 'you' ? 'where you are' : trip.label}.` : "And you're there lah. Now for the real walk.");
    const go = $('.fly-go'); go.innerHTML = `<a class="main" href="${esc($('.fly-g').href)}" target="_blank" rel="noopener">Start walking in Google Maps</a>${still ? '' : '<button type="button" data-a="again">Fly again</button>'}<button type="button" data-a="from">Change start</button>`; $('.fly-g').hidden = true;
    go.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'again') fly(); else { run++; map.stop(); const t = trip; $('.fly-steps').hidden = true; $('.fly-g').hidden = false; $('.fly-priv').hidden = false; t.dot.remove(); map.getSource('way').setData(line([])); say('Where are you starting from?'); choices(t.to, t.end, t.ready); } };
    if (still) return;
    const pin = dlg.querySelector('.fly-pin'); pin.classList.remove('drop'); void pin.offsetWidth; pin.classList.add('drop');
    map.setPadding(pad());
    map.easeTo({ center: trip.end, zoom: 17.4, pitch: 60, bearing: map.getBearing() + 50, duration: 3200, easing: t => 1 - (1 - t) ** 3, essential: true });
    setTimeout(() => { if (id === run && map) overview(2600); }, 4200);
  }
})();
