/* Mapa interativo CCXP26 — projeto de fã, sem dependências. */
(() => {
  'use strict';
  const D = window.CCXP_DATA;
  const WW = D.world.w, WH = D.world.h;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const svg = (tag, attrs = {}, parent) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  // Estimativas: o PDF não traz escala, então as distâncias são aproximadas.
  const M_PER_UNIT = 0.13;
  const WALK_M_PER_MIN = 50; // passo de evento cheio

  const CATS = {
    marca: { label: 'Marcas parceiras', one: 'Marca parceira', c: '#d9620a' },
    estudio: { label: 'Estúdios', one: 'Estúdio', c: '#146def' },
    loja: { label: 'Lojas', one: 'Loja', c: '#a8791a' },
    experiencia: { label: 'Experiências', one: 'Experiência CCXP', c: '#d30032' },
    area: { label: 'Áreas CCXP', one: 'Área CCXP', c: '#9c1e9b' },
    palco: { label: 'Palcos e espaços', one: 'Palco / espaço', c: '#5825bb' },
    servico: { label: 'Serviços', one: 'Serviço', c: '#222b99' },
    acesso: { label: 'Acessos', one: 'Acesso', c: '#0e8891' },
  };

  // Domínio de cada marca: o logo é o ícone público do site dela (carregado sob demanda).
  const LOGOS = {
    n14: 'marvel.com', n15: 'dc.com', n17: 'toei-animation.com', n18: '3coracoes.com.br', n21: 'bb.com.br', n22: 'capcom.com',
    n25: 'nissin.com.br', n28: 'fanta.com', n29: 'funko.com', n30: 'honda.com.br', n31: 'institutoayrtonsenna.org.br', n32: 'ironstudios.com.br',
    n33: 'jbl.com.br', n34: 'jeep.com.br', n35: 'kfcbrasil.com.br', n36: 'lego.com', n37: 'mentos.com', n38: 'nintendo.com', n39: 'pokemongolive.com',
    n40: 'prefeitura.sp.gov.br', n41: 'pringles.com', n42: 'disney.com.br', n43: 'redbull.com', n44: 'redragon.com.br', n45: 'satocompany.com.br',
    n46: 'seara.com.br', n47: 'sebrae.com.br', n48: 'sesi.org.br', n49: 'sosma.org.br', n50: 'spinvisivel.org', n52: 'audible.com.br',
    n53: 'primevideo.com', n55: 'crunchyroll.com', n56: 'ff.garena.com', n57: 'hbomax.com', n58: 'paramountplus.com', n59: 'pokemon.com',
    n60: 'warnerbros.com', n61: 'editoraaleph.com.br', n63: 'blokees.com', n65: 'sylvanianfamilies.com', n68: 'grokgames.com.br', n69: 'hasbro.com',
    n70: 'heineken.com', n71: 'sanrio.com', n72: 'jamboeditora.com.br', n73: 'editorajbc.com.br', n74: 'krispykreme.com', n75: 'dc.com',
    n76: 'harrypotter.com', n78: 'marvel.com', n80: 'panini.com.br', n82: 'piticas.com.br', n84: 'shein.com', n85: 'shopee.com.br', n87: 'topps.com',
    n88: 'zonacriativa.com.br',
  };
  const logoUrl = (domain) => 'https://www.google.com/s2/favicons?sz=128&domain=' + encodeURIComponent(domain);

  const PLACES = D.places.filter((p) => p.pts.length);
  const byId = Object.fromEntries(PLACES.map((p) => [p.id, p]));
  PLACES.forEach((p) => { p.key = norm(p.name) + ' ' + norm(CATS[p.cat].label) + (p.n ? ' ' + p.n : ''); });

  /* ================= referências (ruas) ================= */
  const ST = D.streets;
  function nearestLandmark(pt, skipId) {
    let best = null, bd = 1e9;
    for (const p of PLACES) { if (p.id === skipId || !['palco', 'area', 'acesso', 'experiencia'].includes(p.cat)) continue; for (const q of p.pts) { const d = dist(pt, q); if (d < bd) { bd = d; best = p; } } }
    return best;
  }
  function refOf(pt, skipId) {
    const [x, y] = pt;
    for (const g of PLACES) if (g.gate && g.id !== skipId && dist(pt, g.pts[0]) < 170 && y > g.pts[0][1] - 40) return 'Junto ao ' + g.name;
    const inGrid = x > ST.v[0].x - 140 && x < ST.v[ST.v.length - 1].x + 140 && y > ST.h[0].y - 150 && y < ST.h[ST.h.length - 1].y + 80;
    if (!inGrid) { const n = nearestLandmark(pt, skipId); return n ? 'Perto de ' + n.name : 'Área externa'; }
    let h = null, dh = 1e9;
    for (const s of ST.h) for (const yy of s.ys) { const d = Math.abs(y - yy); if (d < dh) { dh = d; h = s; } }
    let vi = 0, dv = 1e9;
    ST.v.forEach((s, i) => { const d = Math.abs(x - s.x); if (d < dv) { dv = d; vi = i; } });
    const v = ST.v[vi];
    if (dv < 55) return h.name + ' com ' + v.name;
    const other = x < v.x ? ST.v[vi - 1] : ST.v[vi + 1];
    if (!other) return h.name + ', perto da ' + v.name;
    const [a, b] = x < v.x ? [other, v] : [v, other];
    return h.name + ', entre ' + a.name + ' e ' + b.name;
  }
  function streetTag(x, y, horiz) {
    const hs = () => { if (x < ST.v[0].x - 80 || x > ST.v[ST.v.length - 1].x + 80) return null; for (const s of ST.h) for (const yy of s.ys) if (Math.abs(y - yy) < 42) return s.name; return null; };
    const vs = () => { if (y < ST.h[0].y - 40 || y > ST.h[ST.h.length - 1].y + 40) return null; for (const s of ST.v) if (Math.abs(x - s.x) < 42) return s.name; return null; };
    return horiz ? (hs() || vs()) : (vs() || hs());
  }
  function streetsAlong(pts) {
    const runs = [];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = dist(a, b); if (L < 0.01) continue;
      const tag = streetTag((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]));
      const last = runs[runs.length - 1];
      if (last && last.tag === tag) last.len += L; else runs.push({ tag, len: L });
    }
    const out = [];
    for (const r of runs) if (r.tag && r.len >= 70 && out[out.length - 1] !== r.tag) out.push(r.tag);
    return out;
  }

  /* ================= malha caminhável + A* ================= */
  const gw = D.grid.w, gh = D.grid.h, CELL = D.grid.cell, GN = gw * gh;
  const grid = new Uint8Array(GN);
  { let i = 0; const re = /([ABC])([0-9a-z]+)/g; let m; while ((m = re.exec(D.grid.rle))) { const v = m[1].charCodeAt(0) - 65, n = parseInt(m[2], 36); if (v) grid.fill(v, i, i + n); i += n; } }
  const clear = new Uint8Array(GN); // distância até a parede (até 6 células)
  {
    for (let i = 0; i < GN; i++) clear[i] = grid[i] ? 6 : 0;
    for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) { const i = y * gw + x; if (clear[i]) clear[i] = Math.min(clear[i], clear[i - 1] + 1, clear[i - gw] + 1); }
    for (let y = gh - 2; y > 0; y--) for (let x = gw - 2; x > 0; x--) { const i = y * gw + x; if (clear[i]) clear[i] = Math.min(clear[i], clear[i + 1] + 1, clear[i + gw] + 1); }
  }
  const cellCost = (i) => (grid[i] === 2 ? 2.1 : 1) * (1 + 2.4 / clear[i]);
  const MIN_COST = 1 + 2.4 / 6;
  function snap(pt) {
    const gx = clamp(Math.round(pt[0] / CELL - 0.5), 0, gw - 1), gy = clamp(Math.round(pt[1] / CELL - 0.5), 0, gh - 1);
    for (const R of [5, 14, 40, 140]) {
      let best = -1, bd = 1e9;
      for (let y = Math.max(0, gy - R); y <= Math.min(gh - 1, gy + R); y++) for (let x = Math.max(0, gx - R); x <= Math.min(gw - 1, gx + R); x++) {
        const i = y * gw + x; if (!grid[i]) continue;
        const d = Math.hypot(x - gx, y - gy) + (grid[i] === 2 ? 2.5 : 0) + (clear[i] < 2 ? 1 : 0);
        if (d < bd) { bd = d; best = i; }
      }
      if (best >= 0 && bd <= R) return best;
    }
    return -1;
  }
  const gScore = new Float32Array(GN), came = new Int32Array(GN), state = new Uint8Array(GN);
  function astar(a, b) {
    gScore.fill(Infinity); state.fill(0);
    const bx = b % gw, by = (b / gw) | 0;
    const hf = (i) => { const dx = Math.abs(i % gw - bx), dy = Math.abs(((i / gw) | 0) - by); return (Math.max(dx, dy) + 0.4142 * Math.min(dx, dy)) * MIN_COST; };
    const heapI = [], heapF = [];
    const push = (i, f) => { let k = heapI.length; heapI.push(i); heapF.push(f); while (k > 0) { const p = (k - 1) >> 1; if (heapF[p] <= f) break; heapI[k] = heapI[p]; heapF[k] = heapF[p]; k = p; } heapI[k] = i; heapF[k] = f; };
    const pop = () => { const top = heapI[0], li = heapI.pop(), lf = heapF.pop(), n = heapI.length; if (n) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && heapF[c + 1] < heapF[c]) c++; if (heapF[c] >= lf) break; heapI[k] = heapI[c]; heapF[k] = heapF[c]; k = c; } heapI[k] = li; heapF[k] = lf; } return top; };
    gScore[a] = 0; came[a] = -1; push(a, hf(a));
    while (heapI.length) {
      const c = pop(); if (c === b) break; if (state[c]) continue; state[c] = 1;
      const cx = c % gw, cy = (c / gw) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
        const n = ny * gw + nx; if (!grid[n] || state[n]) continue;
        if (dx && dy && (!grid[cy * gw + nx] || !grid[ny * gw + cx])) continue;
        const g = gScore[c] + (dx && dy ? 1.4142 : 1) * cellCost(n);
        if (g < gScore[n]) { gScore[n] = g; came[n] = c; push(n, g + hf(n)); }
      }
    }
    if (gScore[b] === Infinity) return null;
    const cells = []; for (let c = b; c !== -1; c = came[c]) cells.push(c); cells.reverse(); return cells;
  }
  function simplify(pts, eps) {
    if (pts.length < 3) return pts;
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop(); let md = 0, mi = -1; const [ax, ay] = pts[a], [bx, by] = pts[b], L = Math.hypot(bx - ax, by - ay) || 1;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / L; if (d > md) { md = d; mi = i; } }
      if (md > eps) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
    }
    return pts.filter((_, i) => keep[i]);
  }
  function chaikin(pts, n) {
    for (let k = 0; k < n; k++) {
      const out = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; out.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]); }
      out.push(pts[pts.length - 1]); pts = out;
    }
    return pts;
  }
  const legCache = new Map();
  function routeLeg(from, to) {
    const a = snap(from), b = snap(to); const key = a + '>' + b;
    if (legCache.has(key)) return { ...legCache.get(key), from, to };
    let res;
    if (a < 0 || b < 0) res = { pts: [from, to], len: dist(from, to), off: true };
    else {
      const cells = a === b ? [a] : astar(a, b);
      if (!cells) res = { pts: [from, to], len: dist(from, to), off: true };
      else {
        let pts = cells.map((c) => [(c % gw + 0.5) * CELL, (((c / gw) | 0) + 0.5) * CELL]);
        pts = chaikin(simplify(pts, CELL * 1.1), 2);
        let len = 0; for (let i = 1; i < pts.length; i++) len += dist(pts[i - 1], pts[i]);
        res = { pts, len, streets: streetsAlong(pts) };
      }
    }
    legCache.set(key, res);
    return { ...res, from, to };
  }
  const meters = (u) => u * M_PER_UNIT;
  const fmtDist = (u) => { const m = meters(u); return m < 15 ? 'aqui ao lado' : '≈ ' + (m < 100 ? Math.round(m / 5) * 5 : Math.round(m / 10) * 10) + ' m'; };
  const fmtTime = (u) => Math.max(1, Math.round(meters(u) / WALK_M_PER_MIN)) + ' min';

  /* ================= estado ================= */
  const S = { friends: [], friendNew: null, origin: null, stops: [], sel: null, field: 'dest', q: '', cat: null, tab: 'search', kb: -1 };
  const isCustom = (sp) => sp && sp.id === '@';
  const spotPlace = (sp) => (sp && !isCustom(sp) ? byId[sp.id] : null);
  const spotName = (sp) => (isCustom(sp) ? 'Ponto marcado no mapa' : spotPlace(sp).name);
  function spotPt(sp, from) {
    if (isCustom(sp)) return [sp.x, sp.y];
    const p = spotPlace(sp); if (sp.i >= 0 && p.pts[sp.i]) return p.pts[sp.i];
    const ref = from || (S.origin && spotPt(S.origin)); if (!ref || p.pts.length === 1) return p.pts[0];
    return p.pts.reduce((b, q) => (dist(q, ref) < dist(b, ref) ? q : b));
  }
  const originPt = () => (S.origin ? spotPt(S.origin) : null);
  const sameSpot = (a, b) => a && b && a.id === b.id && (isCustom(a) ? a.x === b.x && a.y === b.y : true);
  const encSpot = (sp) => (isCustom(sp) ? '@' + Math.round(sp.x) + '_' + Math.round(sp.y) : sp.id + (sp.i >= 0 ? '.' + sp.i : ''));
  function decSpot(s) {
    if (!s) return null;
    if (s[0] === '@') { const [x, y] = s.slice(1).split('_').map(Number); return isFinite(x) && isFinite(y) ? { id: '@', x, y } : null; }
    const [id, i] = s.split('.'); if (!byId[id]) return null; const n = i === undefined ? -1 : +i; return { id, i: n >= 0 && n < byId[id].pts.length ? n : -1 };
  }
  function save() {
    const o = S.origin ? encSpot(S.origin) : '', s = S.stops.map(encSpot).join(',');
    try { localStorage.setItem('ccxp26-mapa', JSON.stringify({ o, s })); } catch (e) { /* modo privado */ }
    history.replaceState(null, '', location.pathname + location.search + (o || s ? '#o=' + o + '&s=' + s : ''));
  }
  function load() {
    let o = '', s = '';
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.has('o') || h.has('s')) { o = h.get('o') || ''; s = h.get('s') || ''; }
    else { try { const j = JSON.parse(localStorage.getItem('ccxp26-mapa') || '{}'); o = j.o || ''; s = j.s || ''; } catch (e) { /* ignora */ } }
    S.origin = decSpot(o); if (S.origin && !isCustom(S.origin) && S.origin.i < 0) S.origin.i = 0;
    S.stops = s.split(',').map(decSpot).filter(Boolean);
    loadFriends(h);
  }

  /* ---- amigos: posição recebida por link (#f=local&fn=nome&ft=hora) ---- */
  const FRIEND_TTL = 12 * 3600e3, FRIEND_OLD = 20 * 60e3;
  const myName = () => { try { return localStorage.getItem('ccxp26-nome') || ''; } catch (e) { return ''; } };
  function saveFriends() { try { localStorage.setItem('ccxp26-amigos', JSON.stringify(S.friends)); } catch (e) { /* modo privado */ } }
  function loadFriends(h) {
    let list = []; try { list = JSON.parse(localStorage.getItem('ccxp26-amigos') || '[]'); } catch (e) { /* ignora */ }
    S.friends = (Array.isArray(list) ? list : []).filter((f) => f && decSpot(f.sp) && Date.now() - f.t < FRIEND_TTL);
    S.friendNew = null;
    S.joinCode = h.has('sala') ? cleanCode(h.get('sala')) : '';
    if (h.has('f')) {
      let sp = decSpot(h.get('f')); const name = (h.get('fn') || 'Amigo').trim().slice(0, 20) || 'Amigo'; let t = +h.get('ft');
      if (!isFinite(t) || t <= 0 || t > Date.now() + 60e3) t = Date.now();
      if (sp && name !== myName() && Date.now() - t < FRIEND_TTL) {
        if (!isCustom(sp) && sp.i < 0) sp = { id: sp.id, i: 0 };
        const cur = S.friends.find((f) => f.name === name);
        if (!cur || cur.t <= t) { S.friends = S.friends.filter((f) => f.name !== name); S.friends.push({ name, sp: encSpot(sp), t }); S.friendNew = name; }
      }
    }
    saveFriends();
  }
  const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'agora mesmo' : m < 60 ? `há ${m} min` : `há ${Math.floor(m / 60)} h ${m % 60} min`; };
  const whereText = (sp) => { const pt = spotPt(sp); return isCustom(sp) ? refOf(pt) : spotPlace(sp).name + ' · ' + refOf(pt, sp.id); };

  /* ================= mapa: pan / zoom ================= */
  const mapEl = $('#map'), world = $('#world'), overlay = $('#overlay'), panel = $('#panel');
  world.style.width = WW + 'px'; world.style.height = WH + 'px';
  overlay.setAttribute('viewBox', `0 0 ${WW} ${WH}`);
  const V = { s: 0.3, x: 0, y: 0 };
  // "celular em pé": o painel vira uma folha inferior (deitado, ele fica na lateral)
  const isMobile = () => matchMedia('(max-width: 820px)').matches && !matchMedia('(orientation: landscape) and (max-height: 500px)').matches;
  let sheet = 'peek';
  const peekPx = () => parseFloat(getComputedStyle(panel).getPropertyValue('--peek')) || 200;
  const sheetPx = (mode) => { const H = innerHeight; return mode === 'open' ? H * 0.9 : mode === 'half' ? H * 0.52 : peekPx(); };
  function visibleBox() { // parte do mapa não coberta pelo painel
    const r = mapEl.getBoundingClientRect(); let h = r.height;
    if (isMobile()) h = Math.max(r.height - sheetPx(sheet === 'open' ? 'half' : sheet), r.height * 0.3);
    return { w: r.width, h };
  }
  const minScale = () => { const b = visibleBox(); return Math.max(0.03, Math.min(b.w / WW, b.h / WH) * 0.92); };
  function home() { const b = visibleBox(); V.s = clamp(Math.max(b.w / WW, (b.h / WH) * 0.82), minScale(), 0.9); V.x = b.w / 2 - WW * 0.47 * V.s; V.y = b.h / 2 - WH * 0.52 * V.s; }
  const MAX_SCALE = 2.6;
  let ps = 1;
  function apply() {
    const r = mapEl.getBoundingClientRect();
    if (!(V.s > 0) || !isFinite(V.s) || !isFinite(V.x) || !isFinite(V.y)) home();
    V.x = clamp(V.x, r.width * 0.6 - WW * V.s, r.width * 0.4); V.y = clamp(V.y, r.height * 0.6 - WH * V.s, r.height * 0.4);
    world.style.transform = `translate(${V.x}px,${V.y}px) scale(${V.s})`;
    const f = clamp(V.s / 0.52, 0.5, 1); ps = f / V.s;
    overlay.style.setProperty('--ps', ps);
    overlay.classList.toggle('lod-far', f < 0.72);
    placeTap(); if (walker) positionWalker();
  }
  let anim = 0;
  function animateTo(t, ms = 650) {
    cancelAnimationFrame(anim); if (!(V.s > 0)) home(); const s0 = V.s, r = mapEl.getBoundingClientRect();
    // interpola o centro do mundo visto na tela
    const b = visibleBox(), cx = b.w / 2, cy = b.h / 2;
    const c0 = [(cx - V.x) / V.s, (cy - V.y) / V.s], c1 = t.c, s1 = clamp(t.s, minScale(), MAX_SCALE), t0 = performance.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 1;
    const step = (now) => {
      let k = clamp((now - t0) / ms, 0, 1); k = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      V.s = s0 * Math.pow(s1 / s0, k); const c = [c0[0] + (c1[0] - c0[0]) * k, c0[1] + (c1[1] - c0[1]) * k];
      V.x = cx - c[0] * V.s; V.y = cy - c[1] * V.s; apply(); if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step); void r;
  }
  function flyTo(pts, opt = {}) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const b = visibleBox(); let s;
    if (pts.length === 1 || (x1 - x0 < 40 && y1 - y0 < 40)) s = Math.max(V.s, opt.zoom || 0.85);
    else s = Math.min((b.w - 110) / (x1 - x0), (b.h - 130) / (y1 - y0), 1.15);
    animateTo({ c: [(x0 + x1) / 2, (y0 + y1) / 2], s });
  }
  function zoomAt(px, py, factor) {
    cancelAnimationFrame(anim);
    const s = clamp(V.s * factor, minScale(), MAX_SCALE), k = s / V.s;
    V.x = px - (px - V.x) * k; V.y = py - (py - V.y) * k; V.s = s; apply();
  }
  const toWorld = (px, py) => [(px - V.x) / V.s, (py - V.y) / V.s];
  const toScreen = (p) => [p[0] * V.s + V.x, p[1] * V.s + V.y];

  const ptrs = new Map(); let gesture = null;
  mapEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.zoom, #tap')) return;
    mapEl.setPointerCapture(e.pointerId); cancelAnimationFrame(anim);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) gesture = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, target: e.target };
    else if (gesture) gesture.moved = true;
  });
  mapEl.addEventListener('pointermove', (e) => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    const r = mapEl.getBoundingClientRect();
    if (ptrs.size === 1) {
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (gesture && !gesture.moved && Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) > 7) { gesture.moved = true; mapEl.classList.add('drag'); hideTap(); }
      if (gesture && gesture.moved) { V.x += dx; V.y += dy; apply(); }
      p.x = e.clientX; p.y = e.clientY;
    } else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()]; const d0 = Math.hypot(a.x - b.x, a.y - b.y), m0 = [(a.x + b.x) / 2, (a.y + b.y) / 2];
      p.x = e.clientX; p.y = e.clientY;
      const d1 = Math.hypot(a.x - b.x, a.y - b.y), m1 = [(a.x + b.x) / 2, (a.y + b.y) / 2];
      V.x += m1[0] - m0[0]; V.y += m1[1] - m0[1]; zoomAt(m1[0] - r.left, m1[1] - r.top, d1 / (d0 || 1)); hideTap();
    }
  });
  const endPtr = (e) => {
    if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); mapEl.classList.remove('drag');
    if (ptrs.size === 0 && gesture) {
      const g = gesture; gesture = null;
      if (e.type === 'pointerup' && !g.moved && performance.now() - g.t < 600) onMapClick(g.target, e);
    }
  };
  mapEl.addEventListener('pointerup', endPtr); mapEl.addEventListener('pointercancel', endPtr);
  mapEl.addEventListener('wheel', (e) => { e.preventDefault(); const r = mapEl.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016))); }, { passive: false });
  const zoomBtn = (f) => { const b = visibleBox(); const c = toWorld(b.w / 2, b.h / 2); animateTo({ c, s: V.s * f }, 260); };
  $('#zin').onclick = () => zoomBtn(1.6); $('#zout').onclick = () => zoomBtn(1 / 1.6);
  $('#zfit').onclick = () => animateTo({ c: [WW / 2, WH / 2], s: minScale() });
  $('#zme').onclick = () => { const o = originPt(); if (o) flyTo([o]); else toast('Diga primeiro onde você está: busque um local ou toque no mapa.'); };

  /* ================= símbolos e pinos ================= */
  const defs = $('#defs');
  for (const [k, sym] of Object.entries(D.symbols)) {
    const s = svg('symbol', { id: 'sym-' + k, viewBox: `0 0 ${sym.w} ${sym.h}` }, defs);
    for (const [d, f, eo, st, lw] of sym.p) { const a = { d, fill: f || 'none' }; if (eo) a['fill-rule'] = 'evenodd'; if (st) { a.stroke = st; a['stroke-width'] = lw; } svg('path', a, s); }
  }
  const at = (g, p) => { g.style.transform = `translate(${p[0]}px,${p[1]}px) scale(var(--ps))`; };
  const pinsG = $('#pins');
  const pinEls = [];
  {
    const all = []; PLACES.forEach((p) => p.pts.forEach((pt, i) => all.push({ p, pt, i })));
    all.sort((a, b) => a.pt[1] - b.pt[1]);
    for (const { p, pt, i } of all) {
      const sym = D.symbols[p.id];
      const g = svg('g', { class: 'pin ' + (sym ? (p.cat === 'servico' ? 'svc' : 'badge') : 'num'), 'data-id': p.id, 'data-i': i }, pinsG); at(g, pt);
      svg('title', {}, g).textContent = p.name;
      if (sym) { const h = p.cat === 'servico' ? 36 : 54, w = h * sym.w / sym.h; svg('use', { href: '#sym-' + p.id, x: -w / 2, y: -h, width: w, height: h }, g); svg('rect', { x: -w / 2 - 4, y: -h - 4, width: w + 8, height: h + 8, fill: 'transparent' }, g); }
      else { svg('circle', { class: 'dot', r: 12.5, fill: CATS[p.cat].c }, g); svg('circle', { r: 19, fill: 'transparent' }, g); svg('text', {}, g).textContent = p.n || (p.gate ? 'P' + p.gate : 'M'); }
      pinEls.push({ g, p });
    }
  }
  // nomes das ruas (vetor novo, no lugar das etiquetas do PDF)
  { const sg = $('#streets'); for (const [name, x, y, vert] of D.labels) { const g = svg('g', { class: 'street', transform: `translate(${x} ${y})${vert ? ' rotate(-90)' : ''}` }, sg); svg('text', {}, g).textContent = name; } }
  function refreshPins() {
    for (const { g, p } of pinEls) { const on = !S.cat || p.cat === S.cat || (S.sel && S.sel.id === p.id); g.classList.toggle('dim', !on); g.classList.toggle('keep', !!S.cat && on); }
  }

  /* ================= marcadores e rota ================= */
  const hlG = $('#hl'), routeG = $('#route'), stopsG = $('#stops'), meG = $('#me');
  function renderSel() {
    hlG.textContent = ''; if (!S.sel) return;
    const pts = isCustom(S.sel) ? [[S.sel.x, S.sel.y]] : (S.sel.i >= 0 ? [spotPlace(S.sel).pts[S.sel.i]] : spotPlace(S.sel).pts);
    for (const pt of pts) { const g = svg('g', {}, hlG); at(g, pt); const dy = !isCustom(S.sel) && D.symbols[S.sel.id] ? -20 : 0; svg('circle', { class: 'ring', r: 16, cy: dy }, g); svg('circle', { class: 'ring b', r: 16, cy: dy }, g); if (isCustom(S.sel)) svg('circle', { r: 6, fill: '#ec7807', stroke: '#fff', 'stroke-width': 2.5 }, g); }
  }
  let legs = [], walker = null, walkT0 = 0, walkRAF = 0;
  function computeLegs() {
    legs = []; let prev = originPt();
    for (const st of S.stops) { const pt = spotPt(st, prev); if (prev) legs.push(routeLeg(prev, pt)); else legs.push(null); prev = pt; }
  }
  const pathD = (pts) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
  function renderRoute() {
    computeLegs(); routeG.textContent = ''; stopsG.textContent = ''; meG.textContent = ''; walker = null; cancelAnimationFrame(walkRAF);
    for (let i = legs.length - 1; i >= 0; i--) {
      const L = legs[i]; if (!L) continue; const first = i === 0;
      const full = [L.from, ...(L.off ? [] : L.pts), L.to];
      const d = pathD(L.off ? [L.from, L.to] : L.pts);
      if (!L.off) {
        svg('path', { class: 'leg-case', d, 'stroke-width': first ? 11 : 8, 'vector-effect': 'non-scaling-stroke' }, routeG);
        const main = svg('path', { class: 'leg ' + (first ? 'next' : 'later'), d, 'stroke-width': first ? 7 : 4.5, 'vector-effect': 'non-scaling-stroke' }, routeG);
        if (!first) main.setAttribute('stroke-dasharray', '2 9');
        if (first) { svg('path', { class: 'leg-flow', d, 'stroke-width': 2.5, 'stroke-dasharray': '1 15', 'vector-effect': 'non-scaling-stroke' }, routeG); walker = { path: main, len: main.getTotalLength(), dur: clamp(L.len / 330, 2.5, 9) * 1000 }; }
      }
      // trechos fora da malha (do pino até o caminho)
      const links = L.off ? [[L.from, L.to]] : [[full[0], full[1]], [full[full.length - 2], full[full.length - 1]]];
      for (const [a, b] of links) if (dist(a, b) > 4) svg('path', { class: 'link', d: pathD([a, b]), 'stroke-width': 3, 'stroke-dasharray': '1 7', 'vector-effect': 'non-scaling-stroke' }, routeG);
    }
    if (walker) { walker.el = svg('circle', { class: 'walker', r: 5.5, 'stroke-width': 3 }, routeG); walkT0 = performance.now(); const tick = (now) => { if (!walker) return; walker.k = ((now - walkT0) % walker.dur) / walker.dur; positionWalker(); walkRAF = requestAnimationFrame(tick); }; walkRAF = requestAnimationFrame(tick); }
    let prev = originPt();
    S.stops.forEach((st, i) => {
      const pt = spotPt(st, prev); prev = pt;
      const g = svg('g', { class: 'stop' + (i === 0 ? ' first' : ''), 'data-stop': i }, stopsG); at(g, pt);
      const b = svg('g', { class: 'body' }, g);
      svg('path', { d: 'M0 0C-4-9-14-16-14-26A14 14 0 1 1 14-26C14-16 4-9 0 0Z', fill: i === 0 ? '#ec7807' : '#7a5cc7' }, b);
      svg('text', { y: -26 }, b).textContent = i + 1;
    });
    const o = originPt();
    if (o) { const g = svg('g', {}, meG); at(g, o); svg('circle', { class: 'me-pulse', r: 13 }, g); svg('circle', { class: 'me-core', r: 9 }, g); svg('title', {}, g).textContent = 'Você está aqui'; }
  }
  function positionWalker() { if (!walker || !walker.el) return; const p = walker.path.getPointAtLength((walker.k || 0) * walker.len); walker.el.style.transform = `translate(${p.x}px,${p.y}px) scale(var(--ps))`; }

  /* ================= toque no mapa ================= */
  const tapEl = $('#tap'); let tapPt = null;
  function placeTap() { if (!tapPt) return; const [x, y] = toScreen(tapPt); tapEl.style.left = x + 'px'; tapEl.style.top = y + 'px'; }
  function hideTap() { if (!tapPt) return; tapPt = null; tapEl.hidden = true; if (isCustom(S.sel)) { S.sel = null; renderSel(); } }
  let lastTap = null;
  function onMapClick(target, e) {
    const pin = target.closest && target.closest('.pin');
    const stop = target.closest && target.closest('.stop');
    const fr = target.closest && target.closest('.friend');
    if (fr) { hideTap(); showFriend(+fr.dataset.friend); return; }
    if (pin) { hideTap(); select({ id: pin.dataset.id, i: +pin.dataset.i }, { fly: false }); return; }
    if (stop) { hideTap(); const st = S.stops[+stop.dataset.stop]; if (st) select(isCustom(st) ? st : { id: st.id, i: st.i }, { fly: false }); return; }
    const now = performance.now(), rr = mapEl.getBoundingClientRect();
    const dbl = lastTap && now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 28;
    lastTap = dbl ? null : { t: now, x: e.clientX, y: e.clientY };
    if (dbl) { hideTap(); animateTo({ c: toWorld(e.clientX - rr.left, e.clientY - rr.top), s: V.s * 1.9 }, 280); return; } // toque duplo = zoom
    if (tapPt) { hideTap(); return; }
    const r = mapEl.getBoundingClientRect(); const pt = toWorld(e.clientX - r.left, e.clientY - r.top);
    if (pt[0] < 0 || pt[1] < 0 || pt[0] > WW || pt[1] > WH) return;
    tapPt = pt; S.sel = { id: '@', x: Math.round(pt[0]), y: Math.round(pt[1]) }; renderSel();
    $('.tap-ref', tapEl).textContent = refOf(pt); tapEl.hidden = false; placeTap();
  }
  tapEl.addEventListener('click', (e) => {
    const act = e.target.dataset.act; if (!act || !tapPt) return;
    const sp = { id: '@', x: Math.round(tapPt[0]), y: Math.round(tapPt[1]) }; tapPt = null; tapEl.hidden = true; S.sel = null; renderSel();
    if (act === 'here') setOrigin(sp); else goNow(sp);
  });

  /* ================= logos ================= */
  const initials = (name) => { const w = name.replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter((x) => x && !/^(de|da|do|e|a|o|by|the)$/i.test(x)); return ((w[0] || '?')[0] + (w[1] ? w[1][0] : (w[0] || '')[1] || '')).toUpperCase(); };
  function logoHTML(p, big) {
    const c = CATS[p.cat].c; let inner;
    if (D.symbols[p.id]) { const s = D.symbols[p.id]; inner = `<svg viewBox="0 0 ${s.w} ${s.h}"><use href="#sym-${p.id}"/></svg>`; }
    else if (LOGOS[p.id]) inner = `<img alt="" loading="lazy" referrerpolicy="no-referrer" src="${logoUrl(LOGOS[p.id])}" data-mono="${esc(initials(p.name))}">`;
    else inner = `<span class="mono">${esc(initials(p.name))}</span>`;
    return `<span class="logo${big ? ' big' : ''}" style="--c:${c}">${inner}${p.n ? `<span class="num">${p.n}</span>` : ''}</span>`;
  }
  const toMono = (img) => { const s = document.createElement('span'); s.className = 'mono'; s.textContent = img.dataset.mono; img.replaceWith(s); };
  document.addEventListener('error', (e) => { if (e.target.matches && e.target.matches('.logo img')) toMono(e.target); }, true);
  document.addEventListener('load', (e) => { if (e.target.matches && e.target.matches('.logo img') && e.target.naturalWidth < 32) toMono(e.target); }, true);

  /* ================= painel ================= */
  const fOrigin = $('#f-origin'), fDest = $('#f-dest');
  const toastEl = $('#toast'); let toastT = 0;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 3200); }
  function setSheet(mode) { sheet = mode; panel.style.height = ''; panel.classList.remove('dragging'); panel.classList.toggle('open', mode === 'open'); panel.classList.toggle('half', mode === 'half'); $('#app').classList.toggle('sheet-up', mode !== 'peek'); }
  { // arrastar a alça (ou o cabeçalho) para subir e descer o painel; toque simples alterna
    let drag = null;
    const start = (e) => { if (!isMobile()) return; drag = { y: e.clientY, h: panel.offsetHeight, moved: false, id: e.pointerId, t: performance.now() }; e.currentTarget.setPointerCapture(e.pointerId); };
    const move = (e) => {
      if (!drag || e.pointerId !== drag.id) return; const dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dy) < 6) return; drag.moved = true; panel.classList.add('dragging');
      panel.style.height = clamp(drag.h - dy, peekPx(), innerHeight * 0.9) + 'px';
    };
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null;
      if (!d.moved) { if (e.type === 'pointerup') setSheet(sheet === 'peek' ? 'half' : sheet === 'half' ? 'open' : 'peek'); return; }
      const h = panel.offsetHeight, v = (e.clientY - d.y) / Math.max(1, performance.now() - d.t); // px/ms, >0 = para baixo
      const order = ['peek', 'half', 'open']; let best = order.reduce((b, m) => (Math.abs(sheetPx(m) - h) < Math.abs(sheetPx(b) - h) ? m : b));
      if (Math.abs(v) > 0.6) best = order[clamp(order.indexOf(sheet) + (v < 0 ? 1 : -1), 0, 2)]; // arremesso
      setSheet(best);
    };
    for (const el of [$('#handle'), $('.brand')]) { el.addEventListener('pointerdown', start); el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); }
  }
  function showTab(tab) {
    S.tab = tab;
    $$('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    $('#v-search').hidden = tab !== 'search'; $('#v-place').hidden = tab !== 'place'; $('#v-plan').hidden = tab !== 'plan'; $('#v-friends').hidden = tab !== 'friends';
    $('#view').scrollTop = 0;
  }
  $$('.tabs button').forEach((b) => (b.onclick = () => { showTab(b.dataset.tab); if (isMobile() && sheet === 'peek') setSheet('half'); }));
  function syncFields() {
    S.q = ''; S.kb = -1;
    fOrigin.value = S.origin ? spotName(S.origin) : '';
    fDest.value = S.stops.length ? spotName(S.stops[0]) + (S.stops.length > 1 ? `  (+${S.stops.length - 1})` : '') : '';
    $('[data-clear=origin]').hidden = !S.origin; $('[data-clear=dest]').hidden = !S.stops.length;
    $$('.field').forEach((f) => f.classList.toggle('active', f.dataset.field === S.field));
    const pc = $('#plan-count'); pc.hidden = !S.stops.length; pc.textContent = S.stops.length;
  }
  function renderNav() {
    const nav = $('#nav'); const L = legs[0];
    if (!S.stops.length || !L) { nav.hidden = true; return; }
    nav.hidden = false; $('#nav-name').textContent = spotName(S.stops[0]);
    $('#nav-info').innerHTML = `<em>${fmtDist(L.len)} · ${fmtTime(L.len)}</em>${L.streets && L.streets.length ? ' · ' + L.streets.map(esc).join(' → ') : ''}`;
  }
  function arrive(k) {
    const st = S.stops[k]; if (!st) return;
    let prev = originPt(); for (let j = 0; j < k; j++) prev = spotPt(S.stops[j], prev);
    const pt = spotPt(st, prev);
    S.origin = isCustom(st) ? st : { id: st.id, i: spotPlace(st).pts.indexOf(pt) }; S.stops.splice(k, 1);
    toast(S.stops.length ? 'Boa! Próxima parada: ' + spotName(S.stops[0]) : 'Roteiro concluído 🎉');
    if (navigator.vibrate) navigator.vibrate(30);
    update(); if (S.stops.length) focusRoute();
  }
  $('#nav-done').onclick = () => arrive(0);
  $('.nav-txt').onclick = () => focusRoute();

  /* ================= sala ao vivo (Firebase Realtime Database: REST + EventSource) ================= */
  // Cada aparelho grava a própria posição em /salas/CODIGO/ID e escuta a sala inteira.
  const LIVE_URL = ((window.CCXP_LIVE && window.CCXP_LIVE.databaseURL) || '').trim().replace(/\/+$/, '');
  const live = { room: '', id: '', members: {}, es: null, status: 'off', lastKey: '', myT: 0, pending: false, seen: null };
  const lsGet = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const lsSet = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* modo privado */ } };
  const rnd = (n, abc) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => abc[b % abc.length]).join('');
  const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function cleanCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); }
  const roomUrl = (tail = '') => LIVE_URL + '/salas/' + live.room + tail + '.json';
  function liveFriends() {
    return Object.entries(live.members).filter(([id, m]) => id !== live.id && m && m.sp && decSpot(m.sp) && Date.now() - m.t < FRIEND_TTL)
      .map(([id, m]) => ({ name: String(m.n || 'Amigo').slice(0, 20) || 'Amigo', sp: m.sp, t: +m.t || Date.now(), live: true, id }));
  }
  function allFriends() { const lv = liveFriends(); const names = new Set(lv.map((f) => f.name)); return [...S.friends.filter((f) => !names.has(f.name)), ...lv]; }
  function livePush(force) {
    if (!live.room) return;
    const sp = S.origin ? encSpot(S.origin) : '', n = myName() || 'Amigo', key = sp + '|' + n;
    if (key === live.lastKey && !force && !live.pending) return;
    if (key !== live.lastKey || !live.myT) live.myT = Date.now(); // a hora só muda quando a posição muda
    live.lastKey = key;
    fetch(roomUrl('/' + live.id), { method: 'PUT', body: JSON.stringify({ n, sp, t: live.myT }) })
      .then((r) => { if (!r.ok) throw new Error('http ' + r.status); live.pending = false; if (live.status === 'denied') { live.status = 'on'; renderLive(); } })
      .catch((e) => { live.pending = true; if (/http 40[13]/.test(e.message)) { live.status = 'denied'; renderLive(); } });
  }
  function liveChanged() {
    const now = {}; for (const f of liveFriends()) now[f.id] = f;
    if (live.seen) for (const id in now) { const a = live.seen[id], b = now[id]; if (!a) toast(b.name + ' entrou: ' + whereText(decSpot(b.sp))); else if (a.sp !== b.sp) { toast(b.name + ' agora está em: ' + whereText(decSpot(b.sp))); if (navigator.vibrate) navigator.vibrate(20); } }
    live.seen = now; renderFriends(); renderLive(); apply();
  }
  function liveListen() {
    if (live.es) live.es.close();
    live.status = 'connecting';
    const es = (live.es = new EventSource(roomUrl()));
    const onEv = (e, patch) => {
      let d; try { d = JSON.parse(e.data); } catch (err) { return; } if (!d || typeof d.path !== 'string') return;
      const parts = d.path.split('/').filter(Boolean);
      const setM = (id, v) => { if (v === null || v === undefined) delete live.members[id]; else live.members[id] = patch ? { ...live.members[id], ...v } : v; };
      if (!parts.length) { if (!patch) live.members = {}; for (const id in d.data || {}) setM(id, d.data[id]); }
      else if (parts.length === 1) setM(parts[0], d.data);
      else { const m = (live.members[parts[0]] = live.members[parts[0]] || {}); m[parts[1]] = d.data; }
      live.status = 'on'; liveChanged();
    };
    es.addEventListener('put', (e) => onEv(e, false)); es.addEventListener('patch', (e) => onEv(e, true));
    es.addEventListener('cancel', () => { live.status = 'denied'; renderLive(); });
    es.onopen = () => { if (live.status !== 'denied') live.status = 'on'; if (live.pending) livePush(true); renderLive(); };
    es.onerror = () => { if (live.status !== 'denied') live.status = 'retry'; renderLive(); };
  }
  function liveJoin(code, name) {
    code = cleanCode(code); name = String(name || '').trim().slice(0, 20);
    if (!LIVE_URL) { toast('A sala ao vivo ainda não foi configurada neste site.'); return false; }
    if (!name) { toast('Digite seu nome para entrar na sala.'); return false; }
    if (code.length < 6) { toast('O código da sala tem 6 letras ou números.'); return false; }
    lsSet('ccxp26-nome', name);
    live.id = lsGet('ccxp26-id') || rnd(12, 'abcdefghijkmnpqrstuvwxyz23456789'); lsSet('ccxp26-id', live.id);
    live.room = code; lsSet('ccxp26-sala', code); live.members = {}; live.seen = null; live.lastKey = ''; live.myT = 0; live.pending = false;
    S.joinCode = ''; liveListen(); livePush(true); renderFriends(); renderLive();
    return true;
  }
  function liveLeave() {
    if (!live.room) return;
    fetch(roomUrl('/' + live.id), { method: 'DELETE' }).catch(() => {});
    if (live.es) live.es.close(); live.es = null; live.room = ''; live.members = {}; live.seen = null; live.status = 'off'; lsSet('ccxp26-sala', '');
    renderFriends(); renderLive(); apply(); toast('Você saiu da sala. Sua posição foi apagada dela.');
  }
  async function liveInvite() {
    const url = location.href.split('#')[0] + '#sala=' + live.room;
    const text = 'Entre na minha sala no mapa da CCXP para a gente se achar. Código: ' + live.room;
    if (navigator.share) { try { await navigator.share({ title: 'Sala no mapa da CCXP', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text + '\n' + url); toast('Convite copiado. Cole no WhatsApp.'); } catch (e) { prompt('Copie e envie este link:', url); }
  }
  function renderLive() {
    const box = $('#v-friends'); if (!box) return;
    const lv = liveFriends(); const cnt = $('#live-count'); cnt.hidden = !live.room; cnt.textContent = lv.length + (live.room ? 1 : 0);
    const linkHelp = '<h3>Sem sala: link de posição</h3><div class="hint">O botão azul ao lado de “Onde estou” manda um link com a sua posição daquele momento. Funciona sem sala, mas não se atualiza sozinho.</div>';
    if (!LIVE_URL) { box.innerHTML = '<div class="empty"><b>Sala ao vivo desligada.</b><br>Falta configurar o banco em tempo real deste site (arquivo <code>js/config.js</code>; passo a passo no README).</div>' + linkHelp; return; }
    if (!live.room) {
      if (box.querySelector('#lv-name') && box.dataset.code === (S.joinCode || '')) return; // não apaga o que a pessoa está digitando
      box.dataset.code = S.joinCode || '';
      box.innerHTML = '<h3>Sala ao vivo</h3><div class="hint">Quem está na mesma sala vê no mapa a posição que cada um marcou por último, e ela muda sozinha quando alguém toca em “Estou aqui” ou “Cheguei”.</div>'
        + '<label class="lv-field"><span>Seu nome</span><input id="lv-name" maxlength="20" autocomplete="off" value="' + esc(myName()) + '"></label>'
        + '<button class="btn primary wide" data-l="create">Criar uma sala</button>'
        + '<div class="lv-or">ou entre em uma sala existente</div>'
        + '<div class="lv-join"><label class="lv-field"><span>Código</span><input id="lv-code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC123" value="' + esc(S.joinCode || '') + '"></label><button class="btn" data-l="join">Entrar</button></div>' + linkHelp;
      return;
    }
    const st = { connecting: 'conectando…', on: 'conectado', retry: 'sem conexão, tentando de novo…', denied: 'o banco recusou o acesso (confira as regras)' }[live.status] || '';
    const me = S.origin ? whereText(S.origin) : 'você ainda não marcou onde está';
    const list = allFriends();
    const rows = lv.map((f) => { const k = list.indexOf(list.find((x) => x.id === f.id)); const old = Date.now() - f.t > FRIEND_OLD; return '<div class="fr' + (old ? ' old' : '') + '" data-k="' + k + '"><span class="av">' + esc(f.name[0].toUpperCase()) + '</span><div class="txt"><b>' + esc(f.name) + ' · ' + ago(f.t) + '</b><small>' + esc(whereText(decSpot(f.sp))) + '</small></div><button data-f="go">Ir até</button></div>'; }).join('');
    const waiting = Object.entries(live.members).filter(([id, m]) => id !== live.id && m && !m.sp).map(([, m]) => esc(String(m.n || 'Amigo'))).join(', ');
    box.innerHTML = '<div class="summary"><div class="big">Sala ' + esc(live.room) + '</div><div class="path">' + st + (live.pending ? ' · sua posição ainda não foi enviada' : '') + '<br>Você (' + esc(myName()) + '): <b>' + esc(me) + '</b></div></div>'
      + '<div class="actions"><button class="btn primary" data-l="invite">Convidar</button><button class="btn" data-l="leave">Sair da sala</button></div>'
      + '<h3>Na sala com você</h3>' + (rows || '<div class="empty">Ninguém mais marcou posição ainda.<br>Toque em <b>Convidar</b> e mande o link.</div>')
      + (waiting ? '<div class="hint">Entraram mas ainda não marcaram onde estão: ' + waiting + '</div>' : '');
  }
  $('#v-friends').addEventListener('click', (e) => {
    const act = e.target.dataset.l; const box = $('#v-friends');
    if (act === 'create' || act === 'join') { const name = ($('#lv-name', box) || {}).value; const code = act === 'create' ? rnd(6, CODE_ABC) : ($('#lv-code', box) || {}).value; if (liveJoin(code, name)) { toast(act === 'create' ? 'Sala ' + live.room + ' criada. Toque em Convidar.' : 'Você entrou na sala ' + live.room + '.'); if (!S.origin) setTimeout(() => toast('Marque onde você está para os outros te verem.'), 3400); } return; }
    if (act === 'invite') { liveInvite(); return; }
    if (act === 'leave') { liveLeave(); return; }
    const row = e.target.closest('.fr'); if (!row) return; const k = +row.dataset.k, f = allFriends()[k]; if (!f) return;
    if (e.target.dataset.f === 'go') goNow(decSpot(f.sp)); else { showFriend(k); if (isMobile()) setSheet('peek'); }
  });
  addEventListener('online', () => { if (live.room) { livePush(true); if (!live.es || live.es.readyState === 2) liveListen(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && live.room && (!live.es || live.es.readyState === 2)) liveListen(); });
  function liveStart() { // ao abrir: volta para a sala salva ou entra pela do link (#sala=CODIGO)
    const code = S.joinCode || lsGet('ccxp26-sala'); if (!code || !LIVE_URL) { if (S.joinCode) showTab('friends'); return; }
    if (myName()) { const viaLink = !!S.joinCode; if (liveJoin(code, myName()) && viaLink) { showTab('friends'); toast('Você entrou na sala ' + live.room + '.'); } }
    else { renderLive(); showTab('friends'); if (isMobile()) setSheet('open'); toast('Digite seu nome e toque em Entrar.'); }
  }

  // ---- amigos no mapa e no painel ----
  const frG = $('#friends'), frBar = $('#friends-bar');
  function renderFriends() {
    frG.textContent = '';
    const list = allFriends();
    list.forEach((f, k) => {
      const sp = decSpot(f.sp); if (!sp) return; const pt = spotPt(sp); const old = Date.now() - f.t > FRIEND_OLD;
      const g = svg('g', { class: 'friend' + (old ? ' old' : ''), 'data-friend': k }, frG); at(g, pt);
      svg('circle', { class: 'f-pulse', r: 14 }, g); svg('circle', { class: 'f-core', r: 12 }, g); svg('circle', { r: 22, fill: 'transparent' }, g);
      svg('text', { class: 'f-ini' }, g).textContent = f.name[0].toUpperCase();
      svg('text', { class: 'f-name', y: -24 }, g).textContent = f.name;
      svg('title', {}, g).textContent = `${f.name} · ${ago(f.t)}`;
    });
    frBar.hidden = !list.length;
    frBar.innerHTML = list.map((f, k) => { const sp = decSpot(f.sp); const old = Date.now() - f.t > FRIEND_OLD; return `<div class="fr${old ? ' old' : ''}" data-k="${k}"><span class="av">${esc(f.name[0].toUpperCase())}</span><div class="txt"><b>${esc(f.name)} · ${ago(f.t)}${f.live ? ' <i class="lv">ao vivo</i>' : ''}</b><small>${esc(whereText(sp))}</small></div><button data-f="go">Ir até</button>${f.live ? '' : `<button class="x" data-f="del" aria-label="Remover ${esc(f.name)}">×</button>`}</div>`; }).join('');
    measurePeek();
  }
  function showFriend(k, quiet) { const f = allFriends()[k]; if (!f) return; const sp = decSpot(f.sp); flyTo([spotPt(sp)]); if (!quiet) toast(`${f.name} marcou ${ago(f.t)}: ${whereText(sp)}`); }
  frBar.onclick = (e) => {
    const row = e.target.closest('.fr'); if (!row) return; const k = +row.dataset.k, f = allFriends()[k], act = e.target.dataset.f; if (!f) return;
    if (act === 'del') { S.friends = S.friends.filter((x) => x !== f); saveFriends(); renderFriends(); renderLive(); apply(); }
    else if (act === 'go') goNow(decSpot(f.sp));
    else { showFriend(k); if (isMobile()) setSheet('peek'); }
  };
  setInterval(() => { if (allFriends().length) { renderFriends(); renderLive(); } }, 30000);
  $('#share').onclick = async () => {
    if (!S.origin) { S.field = 'origin'; syncFields(); renderResults(); showTab('search'); fOrigin.focus(); toast('Primeiro diga onde você está: busque um local ou toque no mapa.'); return; }
    let name = myName();
    if (!name) { name = (prompt('Seu nome (aparece no mapa de quem receber o link):', '') || '').trim().slice(0, 20); if (!name) return; try { localStorage.setItem('ccxp26-nome', name); } catch (e) { /* modo privado */ } }
    const url = location.href.split('#')[0] + '#f=' + encSpot(S.origin) + '&fn=' + encodeURIComponent(name) + '&ft=' + Date.now();
    const text = `${name} está aqui na CCXP: ${whereText(S.origin)}`;
    if (location.protocol === 'file:') { toast('O link só funciona para outras pessoas depois que o site estiver publicado.'); return; }
    if (navigator.share) { try { await navigator.share({ title: 'Onde estou na CCXP', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text + '\n' + url); toast('Link da sua posição copiado. Cole no WhatsApp.'); } catch (e) { prompt('Copie e envie este link:', url); }
  };
  function update(opt = {}) { save(); syncFields(); renderRoute(); renderFriends(); livePush(); renderLive(); renderNav(); renderSel(); refreshPins(); renderResults(); renderPlace(); renderPlan(); if (opt.tab) showTab(opt.tab); }

  // ---- ações ----
  function setOrigin(sp) {
    if (!isCustom(sp) && sp.i < 0) { const p = spotPlace(sp); if (p.pts.length > 1) { select(sp); toast(`Há ${p.pts.length} “${p.name}” no mapa: escolha em qual você está.`); return; } sp = { id: sp.id, i: 0 }; }
    S.origin = sp; S.stops = S.stops.filter((s) => !sameSpot(s, sp) || isCustom(s)); S.field = 'dest';
    update(); focusRoute(); toast('Você está em: ' + spotName(sp));
  }
  function goNow(sp) {
    S.stops = S.stops.filter((s) => !sameSpot(s, sp)); S.stops.unshift(sp);
    update(); focusRoute();
    if (legs[0]) toast(`${spotName(sp)}: ${fmtDist(legs[0].len)} · ${fmtTime(legs[0].len)} a pé`);
    else { S.field = 'origin'; syncFields(); toast('Destino marcado. Agora diga onde você está para traçar o caminho.'); }
    if (isMobile()) setSheet('peek');
  }
  function togglePin(sp) {
    const k = S.stops.findIndex((s) => sameSpot(s, sp));
    if (k >= 0) { S.stops.splice(k, 1); toast('Removido do roteiro'); } else { S.stops.push(sp); toast(`Fixado no roteiro (parada ${S.stops.length})`); }
    update();
  }
  function focusRoute() {
    const o = originPt(); const pts = [];
    if (legs[0]) pts.push(legs[0].from, legs[0].to, ...legs[0].pts.filter((_, i) => i % 6 === 0));
    else { if (o) pts.push(o); if (S.stops[0]) pts.push(spotPt(S.stops[0], o)); }
    if (pts.length) flyTo(pts);
  }
  function select(sp, opt = {}) {
    S.sel = sp; renderSel(); refreshPins(); renderPlace(); showTab('place'); $('[data-tab=place]').hidden = false;
    if (isMobile()) setSheet('half');
    if (opt.fly !== false) { const p = spotPlace(sp); const pts = sp.i >= 0 ? [p.pts[sp.i]] : p.pts; flyTo(pts.length > 6 ? [spotPt(sp)] : pts); }
  }

  // ---- busca ----
  const chips = $('#chips');
  chips.innerHTML = `<button class="chip on" data-cat="">Tudo</button>` + Object.entries(CATS).map(([k, c]) => `<button class="chip" data-cat="${k}" style="--c:${c.c}"><i></i>${c.label}</button>`).join('');
  chips.onclick = (e) => { const b = e.target.closest('.chip'); if (!b) return; S.cat = b.dataset.cat || null; $$('.chip', chips).forEach((c) => c.classList.toggle('on', c === b)); refreshPins(); renderResults(); };
  let shown = [];
  function searchPlaces() {
    const toks = norm(S.q).split(/\s+/).filter(Boolean);
    let list = PLACES.filter((p) => (!S.cat || p.cat === S.cat) && toks.every((t) => p.key.includes(t)));
    const q = norm(S.q.trim()); const o = originPt();
    const score = (p) => { const n = norm(p.name); return (q && String(p.n) === q ? 0 : q && n.startsWith(q) ? 1 : q && n.includes(q) ? 2 : 3); };
    const near = (p) => (o ? Math.min(...p.pts.map((pt) => dist(pt, o))) : 0);
    list.sort((a, b) => score(a) - score(b) || (q ? 0 : 0) || a.name.localeCompare(b.name, 'pt'));
    if (!q && S.cat === 'servico' && o) list.sort((a, b) => near(a) - near(b));
    return list;
  }
  function hi(name) {
    const q = norm(S.q.trim()); if (!q) return esc(name); const n = norm(name), k = n.indexOf(q);
    if (k < 0 || n.length !== name.length) return esc(name);
    return esc(name.slice(0, k)) + '<mark>' + esc(name.slice(k, k + q.length)) + '</mark>' + esc(name.slice(k + q.length));
  }
  function rowHTML(p, idx) {
    const o = originPt(); const pt = spotPt({ id: p.id, i: -1 }, o);
    const where = p.pts.length > 1 ? `${p.pts.length} locais · mais próximo: ${refOf(pt, p.id)}` : refOf(pt, p.id);
    const pinned = S.stops.some((s) => s.id === p.id);
    const quick = S.field === 'origin' ? `<button class="quick" data-q="here">Estou aqui</button>` : `<button class="quick" data-q="go">Ir</button>`;
    return `<li class="row${idx === S.kb ? ' kb' : ''}" data-id="${p.id}">${logoHTML(p)}<div class="txt"><div class="nm">${hi(p.name)}</div><div class="sub">${CATS[p.cat].one} · ${esc(where)}</div></div>${quick}<button class="quick${pinned ? ' on' : ''}" data-q="pin" title="${pinned ? 'Remover do roteiro' : 'Fixar no roteiro'}">${pinned ? '✓' : '＋'}</button></li>`;
  }
  function renderResults() {
    shown = searchPlaces();
    $('#results').innerHTML = shown.length ? shown.map(rowHTML).join('') : `<li class="empty">Nada encontrado para “${esc(S.q)}”.<br>Tente o nome da marca, o número do mapa ou algo como “banheiro”.</li>`;
  }
  $('#results').onclick = (e) => {
    const row = e.target.closest('.row'); if (!row) return; const sp = { id: row.dataset.id, i: -1 }; const q = e.target.dataset.q;
    if (q === 'here') setOrigin(sp); else if (q === 'go') goNow(sp); else if (q === 'pin') togglePin(sp); else select(sp);
  };
  for (const [inp, field] of [[fOrigin, 'origin'], [fDest, 'dest']]) {
    inp.addEventListener('focus', () => { S.field = field; S.q = ''; S.kb = -1; inp.select(); $$('.field').forEach((f) => f.classList.toggle('active', f.dataset.field === field)); renderResults(); showTab('search'); if (isMobile()) setSheet('open'); });
    inp.addEventListener('input', () => { S.q = inp.value; S.kb = -1; renderResults(); showTab('search'); });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); S.kb = clamp(S.kb + (e.key === 'ArrowDown' ? 1 : -1), 0, shown.length - 1); renderResults(); const k = $('.row.kb'); if (k) k.scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter') { const p = shown[Math.max(0, S.kb)]; if (p) { inp.blur(); select({ id: p.id, i: -1 }); } }
      else if (e.key === 'Escape') { inp.blur(); syncFields(); renderResults(); }
    });
  }
  $$('.clear').forEach((b) => (b.onclick = (e) => { e.preventDefault(); if (b.dataset.clear === 'origin') S.origin = null; else S.stops.shift(); S.field = b.dataset.clear; update(); }));
  $('#swap').onclick = () => {
    if (!S.origin || !S.stops.length) { toast('Defina origem e destino para inverter.'); return; }
    const o = S.origin, d = S.stops[0]; const pt = spotPt(d, originPt());
    S.origin = isCustom(d) ? d : { id: d.id, i: spotPlace(d).pts.indexOf(pt) }; S.stops[0] = o; update(); focusRoute();
  };

  // ---- detalhes do local ----
  function nearby(pt, skipId) {
    const arr = [];
    for (const p of PLACES) { if (p.id === skipId) continue; let bd = 1e9, bi = 0; p.pts.forEach((q, i) => { const d = dist(pt, q); if (d < bd) { bd = d; bi = i; } }); arr.push({ p, d: bd, i: bi }); }
    arr.sort((a, b) => a.d - b.d);
    const out = arr.filter((a) => a.d < 520).slice(0, 6);
    for (const id of ['banheiro', 'hidratacao', 'alimentacao']) if (id !== skipId && !out.some((a) => a.p.id === id)) { const a = arr.find((x) => x.p.id === id); if (a) out.push(a); }
    return out;
  }
  function renderPlace() {
    const box = $('#v-place'); const sp = S.sel; if (!sp || isCustom(sp)) { if (!sp) box.innerHTML = '<div class="empty">Toque em um pino do mapa ou busque um local.</div>'; return; }
    const p = spotPlace(sp); const cat = CATS[p.cat]; const o = originPt(); const pt = spotPt(sp, o); const multi = p.pts.length > 1;
    const pinned = S.stops.some((s) => s.id === p.id); const here = S.origin && S.origin.id === p.id;
    let distLine = '';
    if (o && !here) { const L = routeLeg(o, pt); distLine = `<small>${fmtDist(L.len)} · ${fmtTime(L.len)} a pé de onde você está</small>`; }
    const spots = multi ? `<h3>${p.pts.length} locais no mapa</h3>` + p.pts.map((q, i) => ({ q, i, d: o ? dist(q, o) : i })).sort((a, b) => a.d - b.d).map(({ q, i, d }) => `<div class="spot${sp.i === i ? ' on' : ''}" data-i="${i}"><div class="txt">${esc(refOf(q, p.id))}${o ? `<small>${fmtDist(d * 1.25)} (estimado)</small>` : ''}</div><button class="quick" data-q="here">Estou neste</button><button class="quick" data-q="go">Ir</button></div>`).join('') : '';
    const nb = nearby(pt, p.id);
    box.innerHTML = `
      <div class="card-head">${logoHTML(p, true)}<div><h2>${esc(p.name)}</h2><span class="tag" style="--c:${cat.c}">${cat.one}${p.n ? ' · nº ' + p.n + ' no mapa' : ''}</span></div></div>
      <div class="ref"><span>📍</span><div><b>${esc(refOf(pt, p.id))}</b>${multi && sp.i < 0 ? '<small>Mostrando o mais próximo de você. </small>' : ''}${distLine}</div></div>
      <div class="actions">
        <button class="btn${S.field === 'origin' ? ' primary' : ''}" data-a="here">${here ? 'Você está aqui' : 'Estou aqui'}</button>
        <button class="btn${S.field !== 'origin' ? ' primary' : ''}" data-a="go">Ir para cá</button>
        <button class="btn" data-a="pin">${pinned ? '✓ No roteiro' : '＋ Fixar no roteiro'}</button>
      </div>
      ${spots}
      <h3>Por perto (para se localizar)</h3>
      <ul class="list">${nb.map(({ p: q, d, i }) => `<li class="row" data-id="${q.id}" data-i="${i}">${logoHTML(q)}<div class="txt"><div class="nm">${esc(q.name)}</div><div class="sub">${fmtDist(d * 1.2)} · ${esc(refOf(q.pts[i], q.id))}</div></div></li>`).join('')}</ul>`;
  }
  $('#v-place').onclick = (e) => {
    const sp = S.sel; if (!sp) return; const a = e.target.dataset.a, q = e.target.dataset.q;
    const spot = e.target.closest('.spot'); const row = e.target.closest('.row');
    if (a === 'here') setOrigin({ ...sp }); else if (a === 'go') goNow({ ...sp }); else if (a === 'pin') togglePin({ ...sp });
    else if (spot) { const s2 = { id: sp.id, i: +spot.dataset.i }; if (q === 'here') setOrigin(s2); else if (q === 'go') goNow(s2); else select(s2); }
    else if (row) select({ id: row.dataset.id, i: +row.dataset.i });
  };

  // ---- roteiro ----
  function renderPlan() {
    const box = $('#v-plan'); const o = originPt();
    if (!S.stops.length) { box.innerHTML = `<div class="empty"><b>Seu roteiro está vazio.</b><br>Busque um local e toque em <b>＋</b> para fixar. As paradas ficam na ordem que você definir e o caminho é traçado de uma para a outra.</div>`; return; }
    let head;
    const total = legs.reduce((s, L) => s + (L ? L.len : 0), 0);
    if (!o) head = `<div class="summary"><div class="big">Onde você está?</div><div class="path">Preencha “Onde estou” (ou toque no mapa) para traçar o caminho até a 1ª parada.</div></div>`;
    else { const L = legs[0]; head = `<div class="summary"><div class="big">${fmtDist(L.len)} · ${fmtTime(L.len)}</div><div class="path">Próxima parada: <b>${esc(spotName(S.stops[0]))}</b>${L.streets && L.streets.length ? '<br>Caminho: ' + L.streets.map(esc).join(' → ') : ''}${S.stops.length > 1 ? `<br>Roteiro completo: ${fmtDist(total)} · ${fmtTime(total)}` : ''}</div></div>`; }
    let prev = o;
    const items = S.stops.map((st, i) => {
      const pt = spotPt(st, prev); prev = pt; const L = legs[i]; const p = spotPlace(st);
      return `<div class="plan-item${i === 0 ? ' first' : ''}" draggable="true" data-k="${i}"><span class="ord">${i + 1}</span>${p ? logoHTML(p) : ''}<div class="txt"><div class="nm">${esc(spotName(st))}</div><div class="sub">${esc(refOf(pt, st.id))}${L ? ' · ' + fmtDist(L.len) : ''}</div></div>
        <button class="icon-btn" data-p="up" ${i === 0 ? 'disabled' : ''} title="Subir">↑</button><button class="icon-btn" data-p="down" ${i === S.stops.length - 1 ? 'disabled' : ''} title="Descer">↓</button><button class="icon-btn ok" data-p="done" title="Cheguei">✓</button><button class="icon-btn" data-p="del" title="Remover">×</button></div>`;
    }).join('');
    box.innerHTML = head + items + `<div class="plan-tools"><button class="btn ghost" data-p="opt" ${S.stops.length < 2 ? 'disabled' : ''}>Otimizar ordem</button><button class="btn ghost" data-p="share">Copiar link</button><button class="btn ghost" data-p="clear">Limpar</button></div>`;
  }
  $('#v-plan').onclick = (e) => {
    const act = e.target.dataset.p; const item = e.target.closest('.plan-item'); const k = item ? +item.dataset.k : -1;
    if (!act) { if (item && e.target.closest('.txt, .logo')) { const st = S.stops[k]; if (isCustom(st)) flyTo([[st.x, st.y]]); else select({ id: st.id, i: st.i }); } return; }
    if (act === 'up' && k > 0) [S.stops[k - 1], S.stops[k]] = [S.stops[k], S.stops[k - 1]];
    else if (act === 'down' && k < S.stops.length - 1) [S.stops[k + 1], S.stops[k]] = [S.stops[k], S.stops[k + 1]];
    else if (act === 'del') S.stops.splice(k, 1);
    else if (act === 'done') { arrive(k); return; }
    else if (act === 'opt') { let cur = originPt() || spotPt(S.stops[0]); const rest = [...S.stops], out = []; while (rest.length) { let bi = 0, bd = 1e9; rest.forEach((s, i) => { const d = dist(cur, spotPt(s, cur)); if (d < bd) { bd = d; bi = i; } }); const [s] = rest.splice(bi, 1); cur = spotPt(s, cur); out.push(s); } S.stops = out; toast('Ordem ajustada pela proximidade'); }
    else if (act === 'clear') { S.stops = []; }
    else if (act === 'share') { save(); const url = location.href; (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('Link do roteiro copiado')).catch(() => prompt('Copie o link do roteiro:', url)); return; }
    update();
  };
  { // arrastar para reordenar (desktop)
    const box = $('#v-plan'); let from = -1;
    box.addEventListener('dragstart', (e) => { const it = e.target.closest('.plan-item'); if (!it) return; from = +it.dataset.k; it.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; });
    box.addEventListener('dragover', (e) => { const it = e.target.closest('.plan-item'); if (!it || from < 0) return; e.preventDefault(); $$('.plan-item.over', box).forEach((x) => x.classList.remove('over')); it.classList.add('over'); });
    box.addEventListener('drop', (e) => { const it = e.target.closest('.plan-item'); if (!it || from < 0) return; e.preventDefault(); const to = +it.dataset.k; const [s] = S.stops.splice(from, 1); S.stops.splice(to, 0, s); from = -1; update(); });
    box.addEventListener('dragend', () => { from = -1; $$('.plan-item', box).forEach((x) => x.classList.remove('dragging', 'over')); });
  }

  /* ================= início ================= */
  function measurePeek() { const t = $('.tabs'); const h = t.offsetTop + t.offsetHeight + 'px'; panel.style.setProperty('--peek', h); mapEl.style.setProperty('--peek', h); }
  function init() {
    load(); measurePeek();
    home(); apply();
    update({ tab: S.stops.length ? 'plan' : 'search' });
    const greet = () => { const k = allFriends().findIndex((f) => !f.live && f.name === S.friendNew); if (k < 0) return false; S.friendNew = null; setTimeout(() => showFriend(k), 350); return true; };
    window.__greetFriend = greet;
    liveStart();
    if (!greet() && (S.origin || S.stops.length)) setTimeout(focusRoute, 350);
  }
  let lastW = mapEl.clientWidth;
  addEventListener('resize', () => { measurePeek(); if (!lastW && mapEl.clientWidth) { home(); apply(); focusRoute(); } else apply(); lastW = mapEl.clientWidth; });
  addEventListener('hashchange', () => { load(); update(); if (S.joinCode) liveStart(); else if (!window.__greetFriend()) focusRoute(); });
  addEventListener('orientationchange', () => setTimeout(() => { measurePeek(); apply(); }, 300));
  // teclado virtual: deixa a lista rolar até o fim por cima dele
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { const kb = Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop); $('#view').style.setProperty('--kb', (kb > 80 ? kb : 0) + 'px'); });
  // uso offline: guarda o app (e a imagem do mapa em uso) no aparelho
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { const im = $('#plan'); const u = im.currentSrc || im.src; if (u) setTimeout(() => fetch(u).catch(() => {}), 1500); }).catch(() => {});
  }
  init();
})();
