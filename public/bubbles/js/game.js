// Songbird bubbles: the board, the controls and everything the player sees.
{
const $ = id => document.getElementById(id), root = document.documentElement, body = document.body, R = Rules, A = Art;
const { RAINBOW, FIREWORK, ROWS, OY, TALL, RH } = R;
const pic = (inner, box = '0 0 100 100') => A.svg(box, inner, 'aria-hidden="true"');

/* ---------- Saved data (this browser only) ---------- */
const KEY = 'songbird-bubbles';
let db = { v: 1, pref: { fire: 'go', text: 'm', easy: false, short: false, shapes: true, plain: false, sound: true, move: true }, at: 1, max: 1, stars: {}, birds: {}, kit: { r: 2, f: 2 }, seen: [], game: null };
let S = null, over = '';
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.v === 1) db = { ...db, ...d, pref: { ...db.pref, ...d.pref } }; } catch { /* start fresh */ } };
const save = () => { db.game = S && over !== 'win' ? S : null; try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* private window */ } window.claude?.hot?.snapshot?.(() => ({ db })); };

/* ---------- Words ---------- */
const say = t => { const m = $('msg'); m.textContent = m.textContent === t ? t + '\u00a0' : t; };   // the extra space makes a repeated message read out again
const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
const place = lv => A.PLACES[Math.floor((lv - 1) / 10) % A.PLACES.length];
const PRAISE = [[24, 'Magnificent!'], [15, 'Wonderful!'], [9, 'Lovely shot!'], [6, 'Very nice!']];
/* Something new, shown once at the start of the level that brings it in */
const FRESH = {
  2: { t: 'Rainbow bubbles', p: 'You have two rainbow bubbles. A rainbow bubble matches any color it touches. Press Rainbow when you want to use one. Pop bubbles four turns in a row to earn another.', i: () => A.rainbow() },
  3: { t: 'Firework bubbles', p: 'You have two firework bubbles. A firework pops everything around it. Drop a big bunch of eight or more to earn another.', i: () => A.firework() },
  5: { t: 'A new color: green leaf', p: 'From now on there are four kinds of bubbles to match.', i: () => A.bubble(4) },
  8: { t: 'New rows from the top', p: 'When a few of your bubbles don’t pop anything, a new row comes down. The box beside the elephant shows how many misses you have left. You can turn this off in Settings with “Relaxed play”.', i: () => A.bubble(1) },
  12: { t: 'Stones', p: 'Stones have no color, so they can’t be matched. Pop the bubbles that hold them up and they fall. A firework breaks them too.', i: () => A.stone() },
  15: { t: 'A new color: purple flower', p: 'There are now five kinds of bubbles to match.', i: () => A.bubble(5) },
  22: { t: 'Frosty bubbles', p: 'Frosty bubbles are frozen shut. Pop any bubble next to one to thaw it. After that it matches like the others.', i: () => A.frost(3) },
  35: { t: 'A new color: orange sun', p: 'This is the last one. There are six kinds of bubbles to match.', i: () => A.bubble(6) } };

/* ---------- Pictures for the board ---------- */
const ART = {}, cache = new Map();
function paintArt() {
  const s = db.pref.shapes, box = '-6 -6 112 112', o = { st: [A.stone()], k7: [A.rainbow()], k8: [A.firework()], ear: [A.elephant.ear, '-4 -4 108 114'], h0: [A.elephant.head(0), '0 0 120 130'], h1: [A.elephant.head(1), '0 0 120 130'] };
  for (let k = 1; k < 7; k++) { o['k' + k] = [A.bubble(k, s)]; o['i' + k] = [A.frost(k, s)]; }
  A.BIRDS.forEach((_, i) => { o['b' + i] = [A.clear(A.bird(i))]; o['u' + i] = [A.bird(i, 1), box]; o['d' + i] = [A.bird(i, 2), box]; });
  for (const [k, [inner, b = '0 0 100 100']] of Object.entries(o)) {
    const [, , w, h] = b.split(' ').map(Number), im = new Image();
    im.onload = () => { ART[k] = { im, r: h / w }; for (const c of [...cache.keys()]) if (c.startsWith(k + ':')) cache.delete(c); wake(); };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(A.svg(b, inner, `width="${w * 3}" height="${h * 3}"`));
  }
}
const nameOf = v => R.isBird(v) ? 'b' + (v - 31) : R.isIce(v) ? 'i' + (v - 10) : v === R.STONE ? 'st' : 'k' + v;
function sprite(k, w) {
  const a = ART[k]; if (!a) return null;
  const px = Math.max(8, Math.round(w * dpr)), id = k + ':' + px; let c = cache.get(id);
  if (!c) { if (cache.size > 220) cache.clear(); c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * a.r); c.getContext('2d').drawImage(a.im, 0, 0, c.width, c.height); cache.set(id, c); }
  return c;
}

/* ---------- The board on screen ---------- */
const cv = $('board'), cx = cv.getContext('2d'), stage = cv.parentElement;
let dpr = 1, W = 0, H = 0, D = 40, X0 = 0, Y0 = 0;
const px = x => X0 + x * D, py = y => Y0 + y * D;
function fit() {
  if (!S) return;
  W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
  dpr = Math.min(3, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const w = R.wide(S); D = Math.min((W - 8) / (w + 0.5), (H - 6) / (TALL + 0.24), 84);
  X0 = (W - w * D) / 2; const spare = H - TALL * D; Y0 = Math.max(0.24 * D, spare * 0.35);
  if (Y0 + TALL * D < H) Y0 = H - TALL * D;
  const b = $('rows'), room = w / 2 - 2.05; b.style.left = px(w / 2 + 2.05) + 'px'; b.style.width = Math.min(Math.max(room * D, 74), 150) + 'px'; b.style.bottom = '8px';
  wake();
}
const moving = () => db.pref.move && !matchMedia('(prefers-reduced-motion:reduce)').matches;
let fx = [], ball = null, bump = null, slideAt = -1e9, growAt = -1e9, kickAt = -1e9, joyTill = 0, until = 0;
const now = () => performance.now(), wake = (ms = 80) => { until = Math.max(until, now() + ms); };
const add = (delay, dur, draw, before) => fx.push({ at: now() + delay, dur, draw, before });
function stamp(k, x, y, w = 1, rot = 0, flip = 1, alpha = 1) {
  const c = sprite(k, w * D); if (!c) return;
  const pw = c.width / dpr, ph = c.height / dpr;
  if (!rot && flip === 1 && alpha === 1) { cx.drawImage(c, px(x) - pw / 2, py(y) - ph / 2, pw, ph); return; }
  cx.save(); cx.translate(px(x), py(y)); cx.rotate(rot); cx.scale(flip, 1); cx.globalAlpha = alpha; cx.drawImage(c, -pw / 2, -ph / 2, pw, ph); cx.restore();
}
const ring = (x, y, r, col, w) => { cx.beginPath(); cx.arc(px(x), py(y), Math.max(0, r * D), 0, 7); cx.strokeStyle = col; cx.lineWidth = w; cx.stroke(); };
const words = (t, x, y, size, fill = '#fff') => { cx.font = `700 ${size}px "Atkinson Hyperlegible",Verdana,Arial,sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; const half = cx.measureText(t).width / 2 + 8; x = Math.max(half, Math.min(W - half, x)); cx.lineJoin = 'round'; cx.strokeStyle = '#4a103b'; cx.lineWidth = Math.max(5, size * 0.24); cx.strokeText(t, x, y); cx.fillStyle = fill; cx.fillText(t, x, y); };
const out = p => 1 - (1 - p) ** 3;

/* Effects */
function popFx({ r, c, v }, delay, k) {
  const x = R.xOf(S, r, c), y = R.yOf(r), n = nameOf(v), col = A.COL[R.colOf(v)]?.c || (k === FIREWORK ? '#ffe14d' : '#fff');
  if (!moving()) { add(0, 160, p => stamp(n, x, y, 1, 0, 1, 1 - p)); return; }
  add(delay, 380, p => {
    if (p < 0.3) stamp(n, x, y, 1 + p, 0, 1, 1 - p * 2.5);
    ring(x, y, 0.45 + out(p) * 0.45, col, (1 - p) * D * 0.14);
    cx.fillStyle = col; for (let i = 0; i < 6; i++) { const a = i * 1.047 + r, q = 0.35 + out(p) * 0.75; cx.beginPath(); cx.arc(px(x + Math.cos(a) * q), py(y + Math.sin(a) * q), D * 0.09 * (1 - p), 0, 7); cx.fill(); }
  }, () => stamp(n, x, y));
}
function fallFx({ r, c, v }, delay) {
  const x = R.xOf(S, r, c), y = R.yOf(r), n = nameOf(v); if (!moving()) { add(0, 200, p => stamp(n, x, y, 1, 0, 1, 1 - p)); return; }
  const vx = (Math.random() - 0.5) * 3, end = (H - Y0) / D + 1, g = 34, up = 2.5 + Math.random() * 2.5, T = (up + Math.sqrt(up * up + 2 * g * (end - y))) / g;
  add(delay, T * 1000, p => { const t = p * T; stamp(n, x + vx * t, y - up * t + g * t * t / 2, 1, vx * t * 0.5); }, () => stamp(n, x, y));
}
function flyFx({ r, c, v }, delay) {
  const x = R.xOf(S, r, c), y = R.yOf(r), i = v - 31; if (!moving()) return;
  const right = Math.random() < 0.5 ? -1 : 1, ex = right > 0 ? (W - X0) / D + 1.5 : -X0 / D - 1.5, ey = y - 2 - Math.random() * 3, bx = x + right * 1.2, by = y + 1.8;
  add(delay, 380, p => ring(x, y, 0.5 + out(p) * 0.6, '#fff', (1 - p) * D * 0.16), () => stamp('b' + i, x, y));
  add(delay, 2300, p => { const q = p * p * (3 - 2 * p), u = 1 - q; stamp((Math.floor(p * 20) % 2 ? 'u' : 'd') + i, u * u * x + 2 * u * q * bx + q * q * ex, u * u * y + 2 * u * q * by + q * q * ey - Math.abs(Math.sin(p * 31)) * 0.12, 1.15 + q * 0.5, -0.15 * right, right); });
}
const floatFx = (t, x, y, delay = 0, fill = '#fff') => { const size = Math.max(24, Math.min(40, D * 0.72)) * (parseFloat(getComputedStyle(root).fontSize) / 16) ** 0.5; add(delay, 1700, p => { cx.globalAlpha = p > 0.75 ? (1 - p) * 4 : 1; const s = moving() ? Math.min(1, 0.5 + p * 5) : 1; words(t, px(x), py(y) - (moving() ? out(p) * D * 0.9 : 0), size * s, fill); cx.globalAlpha = 1; }); };
function petals() {
  if (!moving()) return; const cs = ['#ff8bb0', '#ffd23f', '#fff', '#9fdcf5', '#b7e59a'];
  for (let i = 0; i < 46; i++) { const x = Math.random() * W, d = 1600 + Math.random() * 1400, s = 7 + Math.random() * 8, sw = Math.random() * 7; add(Math.random() * 1300, d, p => { cx.save(); cx.translate(x + Math.sin(p * 6 + sw) * 30, -20 + p * (H + 40)); cx.rotate(p * 7 + sw); cx.fillStyle = cs[i % 5]; cx.beginPath(); cx.ellipse(0, 0, s, s * 0.55, 0, 0, 7); cx.fill(); cx.restore(); }); }
}

/* ---------- Aiming ---------- */
let aim = Math.PI / 2, show = false, tip = null, seen = null;       // tip: the hint; seen: where the current aim leads
const loaded = () => S.sp || S.cur;
function setAim(a) { a = R.clampAim(a); if (tip && Math.abs(a - tip.ang) < 0.045) a = tip.ang; if (a !== aim) { aim = a; seen = null; } wake(); }   // near the gold line, the aim settles onto it
function look() {
  const key = loaded() + '/' + S.shots;
  if (seen && seen.key === key) return seen;
  const t = R.trace(S, aim); seen = { key, ...t, pop: [] };
  if (t.cell) { const T = R.copy(S), o = R.land(T, ...t.cell, loaded()); seen.pop = o.pop.filter(q => !(q.r === t.cell[0] && q.c === t.cell[1])).concat(o.free); }
  return seen;
}
function drawPath(t, gold) {
  const short = db.pref.short && !gold, max = short ? 4.2 : 99; let gone = 0.75, left = 0;
  const dots = []; for (let i = 1; i < t.pts.length; i++) { const [ax, ay] = t.pts[i - 1], [bx, by] = t.pts[i], L = Math.hypot(bx - ax, by - ay); for (; gone - left < L && gone < max; gone += 0.42) { const q = (gone - left) / L; dots.push([ax + (bx - ax) * q, ay + (by - ay) * q]); } left += L; }
  const r = Math.max(3.5, D * 0.1);
  for (const [o, f] of [[r + 2, '#4a103b'], [r, gold ? '#ffd23f' : '#fff']]) { cx.fillStyle = f; for (const [x, y] of dots) { cx.beginPath(); cx.arc(px(x), py(y), o, 0, 7); cx.fill(); } }
  if (!short && t.cell) {
    const x = R.xOf(S, ...t.cell), y = R.yOf(t.cell[0]); stamp('k' + loaded(), x, y, 0.94, 0, 1, 0.55); ring(x, y, 0.47, '#4a103b', D * 0.13); ring(x, y, 0.47, gold ? '#ffd23f' : '#fff', D * 0.07);
    if (t.pop) for (const q of t.pop) { const a = R.xOf(S, q.r, q.c), b = R.yOf(q.r); ring(a, b, 0.46, '#4a103b', D * 0.14); ring(a, b, 0.46, '#fff', D * 0.08); }
  }
}

/* ---------- Drawing ---------- */
function drawField(t) {
  const w = R.wide(S), P = place(S.lv), night = P.n === 'Starry night', top = py(0), post = Math.max(6, D * 0.2);
  cx.fillStyle = night ? '#ffffff2e' : '#ffffff70'; cx.fillRect(px(0), top, w * D, H - top);
  cx.save(); cx.beginPath(); cx.rect(px(0) - 2, top, w * D + 4, H); cx.clip();
  const sl = Math.min(1, (t - slideAt) / 450), dy = sl < 1 ? -(1 - out(sl)) * RH : 0;
  R.each(S, (v, r, c) => {
    let x = R.xOf(S, r, c), y = R.yOf(r) + dy;
    if (bump) { const p = (t - bump.t) / 220, a = x - bump.x, b = y - bump.y, d = Math.hypot(a, b); if (p < 1 && d > 0.1 && d < 1.9) { const k = Math.sin(p * Math.PI) * 0.09 / d; x += a * k; y += b * k; } }
    if (R.isBird(v) && moving()) y += Math.sin(t / 420 + r * 2 + c) * 0.025;
    stamp(nameOf(v), x, y);
  });
  cx.restore();
  cx.fillStyle = P.post; cx.strokeStyle = P.edge; cx.lineWidth = 2;
  for (const x of [px(0) - post, px(w)]) { cx.fillRect(x, top - post * 0.5, post, H); cx.strokeRect(x, top - post * 0.5, post, H + 9); }
  cx.fillRect(px(0) - post * 1.8, top - post, w * D + post * 3.6, post); cx.strokeRect(px(0) - post * 1.8, top - post, w * D + post * 3.6, post);
  if (R.lowest(S) >= ROWS - 3 && over !== 'win') { const y = py(R.yOf(ROWS - 1) + 0.56); cx.setLineDash([D * 0.3, D * 0.2]); for (const [c, l] of [['#fff', 7], ['#a3170f', 4]]) { cx.strokeStyle = c; cx.lineWidth = l; cx.beginPath(); cx.moveTo(px(0) + 4, y); cx.lineTo(px(w) - 4, y); cx.stroke(); } cx.setLineDash([]); }
}
function drawElephant(t) {
  const c = R.wide(S) / 2, E = A.elephant.col, joy = t < joyTill, flap = joy && moving() ? Math.sin(t / 70) * 0.16 : moving() ? Math.sin(t / 900) * 0.03 : 0;
  stamp('ear', c - 1.2, OY + 1.22, 1.5, flap); stamp('ear', c + 1.2, OY + 1.22, 1.5, -flap, -1);
  stamp('h' + (joy ? 1 : 0), c, OY + 1.42, 2.05);
  const kick = Math.max(0, 1 - (t - kickAt) / 160) * (moving() ? 0.16 : 0), dx = Math.cos(aim), dy = -Math.sin(aim);
  const tx = c - dx * (0.46 + kick), ty = OY - dy * (0.46 + kick), qx = tx - dx * 0.5, qy = ty - dy * 0.5, by = OY + 1.62, pts = [];
  for (let i = 0; i <= 18; i++) { const q = i / 18, u = 1 - q; pts.push([px(u * u * c + 2 * u * q * qx + q * q * tx), py(u * u * by + 2 * u * q * qy + q * q * ty), D * (0.31 - 0.13 * q)]); }
  for (const [o, f] of [[2.5, E.line], [0, E.c]]) { cx.fillStyle = f; for (const [x, y, r] of pts) { cx.beginPath(); cx.arc(x, y, r + o, 0, 7); cx.fill(); } }
  cx.strokeStyle = E.d; cx.lineWidth = Math.max(1.5, D * 0.045); cx.lineCap = 'round';
  for (let i = 3; i < 17; i += 3) { const [x, y, r] = pts[i], a = Math.atan2(pts[i + 1][1] - y, pts[i + 1][0] - x); cx.beginPath(); cx.arc(x, y, r * 0.9, a - 1, a + 1); cx.stroke(); }
  cx.save(); cx.translate(px(tx), py(ty)); cx.rotate(Math.atan2(dy, dx)); cx.beginPath(); cx.ellipse(D * 0.1, 0, D * 0.07, D * 0.15, 0, 0, 7); cx.fillStyle = '#d98a9e'; cx.fill(); cx.strokeStyle = E.line; cx.lineWidth = 2; cx.stroke(); cx.restore();
  if (!ball && over !== 'win') { const g = Math.min(1, (t - growAt) / 260); stamp('k' + loaded(), c, OY, moving() ? 0.35 + out(g) * 0.65 : 1); }
  const nx = nextX(), ny = OY + 1.1; cx.beginPath(); cx.arc(px(nx), py(ny), D * 0.6, 0, 7); cx.fillStyle = '#ffffffe6'; cx.fill(); cx.strokeStyle = '#5b1a4a'; cx.lineWidth = 2; cx.stroke();
  stamp('k' + (S.sp ? S.cur : S.next), nx, ny, 0.86); words('Next', px(nx), py(ny + 0.78), Math.max(16, D * 0.36));
}
const nextX = () => Math.max(0.75, R.wide(S) / 2 - 3);
function draw(t) {
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
  drawField(t);
  const free = !ball && !over;
  if (free && tip && Math.abs(aim - tip.ang) > 0.001) drawPath(tip.path, true);
  if (free && show) drawPath(look(), !!tip && aim === tip.ang);
  drawElephant(t);
  if (ball) {
    const gone = Math.min(ball.len, (t - ball.t) / 1000 * 17); let left = gone, i = 1;
    for (; i < ball.pts.length - 1; i++) { const L = Math.hypot(ball.pts[i][0] - ball.pts[i - 1][0], ball.pts[i][1] - ball.pts[i - 1][1]); if (left <= L) break; left -= L; }
    if (i > ball.i) { ball.i = i; Sound.play('bounce'); }
    const [ax, ay] = ball.pts[i - 1], [bx, by] = ball.pts[i], L = Math.hypot(bx - ax, by - ay) || 1; stamp('k' + ball.k, ax + (bx - ax) * left / L, ay + (by - ay) * left / L);
    if (gone >= ball.len) arrive();
  }
  fx = fx.filter(f => t < f.at + f.dur); for (const f of fx) { if (t < f.at) f.before?.(); else f.draw(Math.min(1, (t - f.at) / f.dur)); }
}
let last = 0;
function frame(t) {
  requestAnimationFrame(frame);
  if (!S || document.hidden) return;
  const busy = ball || fx.length || down || t < until || t < joyTill || t - slideAt < 500 || t - growAt < 300 || t - kickAt < 200;
  if (!busy && (t - last < 90 || !moving() || document.querySelector('dialog[open]'))) return;      // rest between moves, to spare the battery
  last = t; draw(now());
}

/* ---------- Playing ---------- */
const HOW = () => db.pref.fire === 'btn' ? 'Touch the board to aim, then press Blow bubble.' : 'Touch where you want the bubble to go, then let go.';
function start(lv) {
  over = ''; ball = null; fx = []; bump = null; tip = null; seen = null; show = false; aim = Math.PI / 2;
  S = R.make(lv); Object.assign(S, { sp: 0, miss: 0, shots: 0, streak: 0, freed: [], hist: [] });
  S.cur = R.draw(S); S.next = R.draw(S); db.at = lv; db.max = Math.max(db.max, lv);
  scene(); fit(); paint(); save(); growAt = now(); idle();
  if (lv === 1 && !db.stars[1]) { hint(true); say('Welcome! Touch the board and follow the gold line, then let go.'); }
  else say(`Level ${lv}. ${many(S.birds, 'songbird')} to free.`);
  const f = FRESH[lv]; if (f && !db.seen.includes(lv)) { $('freshPic').innerHTML = pic(place(lv).s(), '0 0 1200 800').replace('<svg', '<svg preserveAspectRatio="xMidYMax slice"') + `<div class="big">${pic(f.i())}</div>`; $('freshT').textContent = f.t; $('freshP').textContent = f.p; db.seen.push(lv); save(); open('fresh'); }
}
let sceneOf = '';
function scene() { const P = place(S.lv); if (sceneOf === P.n) return; sceneOf = P.n; $('scene').innerHTML = A.svg('0 0 1200 800', P.s(), 'preserveAspectRatio="xMidYMax slice"'); }
const drops = () => db.pref.easy ? 0 : R.plan(Math.min(S.lv, 60)).drop;
function paint() {
  const n = R.birds(S), d = drops(), left = d - S.miss, set = (id, off) => $(id).setAttribute('aria-disabled', !!off);
  $('name').innerHTML = `Level ${S.lv}<span>, ${place(S.lv).n}</span>`; $('n').textContent = n; $('nWord').textContent = n === 1 ? 'bird to free' : 'birds to free';
  $('rows').hidden = !d; $('rows').classList.toggle('near', left <= 2); $('rowsT').innerHTML = `Misses left <b>${left}</b>`;
  $('rain').hidden = db.max < 2; $('fire').hidden = db.max < 3; $('rainN').textContent = db.kit.r; $('fireN').textContent = db.kit.f;
  set('undo', !S.hist.length); set('rain', !db.kit.r); set('fire', !db.kit.f);
  $('rain').setAttribute('aria-pressed', S.sp === RAINBOW); $('fire').setAttribute('aria-pressed', S.sp === FIREWORK);
  $('shoot').hidden = db.pref.fire !== 'btn'; if (db.pref.fire === 'btn') show = true;
  wake();
}
const ready = () => S && !ball && !over;
let shotAt = -1e9;
function shoot() {
  if (!ready() || now() - shotAt < 450) return;                                                      // a second tap by accident is ignored
  const t = R.trace(S, aim); if (!t.cell) return;
  let len = 0; for (let i = 1; i < t.pts.length; i++) len += Math.hypot(t.pts[i][0] - t.pts[i - 1][0], t.pts[i][1] - t.pts[i - 1][1]);
  ball = { ...t, len, k: loaded(), t: now(), i: 1 }; shotAt = kickAt = now(); Sound.play('blow'); idle();
}
const KEEP = ['g', 'par', 'cur', 'next', 'sp', 'miss', 'shots', 'streak', 'freed'];
function arrive() {
  const { cell, k } = ball; ball = null; tip = null; seen = null; if (db.pref.fire === 'go' && !hover) show = false;
  S.hist.push({ ...Object.fromEntries(KEEP.map(p => [p, structuredClone(S[p])])), kit: { ...db.kit } }); if (S.hist.length > 20) S.hist.shift();
  const x = R.xOf(S, ...cell), y = R.yOf(cell[0]), o = R.land(S, ...cell, k), gifts = [];
  S.shots++; bump = moving() ? { x, y, t: now() } : null; growAt = now();
  if (S.sp) { db.kit[S.sp === RAINBOW ? 'r' : 'f']--; S.sp = 0; } else { S.cur = S.next; S.next = R.draw(S); }
  const got = o.pop.length + o.fall.length + o.free.length; let msg = '';
  if (o.pop.length) {
    const step = Math.min(55, 700 / o.pop.length), far = q => Math.hypot(R.xOf(S, q.r, q.c) - x, R.yOf(q.r) - y);
    o.pop.sort((a, b) => far(a) - far(b)).forEach((q, i) => popFx(q, i * step, k)); const after = o.pop.length * step;
    o.fall.forEach((q, i) => fallFx(q, after * 0.6 + i * 25)); o.free.forEach((q, i) => flyFx(q, after * 0.5 + i * 160));
    Sound.play('pop', o.pop.length); if (o.fall.length) Sound.play('fall', o.fall.length); if (o.free.length) Sound.play('bird');
    S.streak++; S.freed.push(...o.free.map(q => q.v - 31));
    if (S.streak % 4 === 0 && db.max >= 2 && db.kit.r < 9) { db.kit.r++; gifts.push('rainbow'); }
    if (o.fall.length + o.free.length >= 8 && db.max >= 3 && db.kit.f < 9) { db.kit.f++; gifts.push('firework'); }
    const n = R.birds(S), cheer = o.free.length ? (o.free.length > 1 ? `${o.free.length} birds are free!` : `${A.BIRDS[o.free[0].v - 31].n} is free!`) : PRAISE.find(p => got >= p[0])?.[1];
    if (cheer) { floatFx(cheer, x, Math.max(1.4, y), 120, o.free.length ? '#ffe14d' : '#fff'); joyTill = now() + 1500; }
    msg = o.free.length ? `${cheer} ${n ? many(n, 'bird') + ' to go.' : ''}` : `${cheer ? cheer + ' ' : ''}${got} bubbles popped.`;
    if (gifts.length) { Sound.play('gift'); msg += ` You earned a ${gifts.join(' and a ')} bubble!`; }
  } else {
    Sound.play('land'); S.streak = 0; const d = drops(); msg = S.shots < 3 && S.lv < 3 ? 'Three of the same color will pop. Tap Hint for some help.' : 'No match this time.';
    if (d && ++S.miss >= d) { S.miss = 0; R.addRow(S); slideAt = now(); bump = null; Sound.play('row'); msg = 'A new row came down.'; }
    else if (d) msg += ` ${many(d - S.miss, 'miss', 'misses')} until a new row.`;
  }
  tidy(); say(msg); paint();
  if (!R.birds(S)) return win();
  if (R.lowest(S) >= ROWS) { over = 'lost'; Sound.play('lost'); setTimeout(() => open('lost'), 700); }
  save(); idle();
}
/* Never hand out a color that is no longer on the board */
function tidy() { const cs = R.colors(S); if (!cs.length) return; if (!cs.includes(S.cur)) S.cur = cs.includes(S.next) ? S.next : R.draw(S); if (!cs.includes(S.next)) S.next = R.draw(S); }
function undo() {
  if (ball || over === 'win') return;
  const h = S.hist.pop(); if (!h) { say('Nothing to undo yet.'); return; }
  const { kit, ...rest } = h; Object.assign(S, rest); db.kit = kit; over = ''; fx = []; tip = null; seen = null; joyTill = 0; growAt = now(); shotAt = -1e9;
  paint(); save(); say('Your last bubble is back.'); Sound.play('tap'); idle();
}
function swap() {
  if (!ready()) return;
  if (S.sp) { S.sp = 0; say('Back to your colored bubble.'); }
  else { [S.cur, S.next] = [S.next, S.cur]; say(S.cur === S.next ? 'Both bubbles are the same color.' : `Swapped. Now you have a ${A.COL[S.cur].n}.`); }
  tip = null; seen = null; growAt = now(); Sound.play('tap'); paint(); save(); idle();
}
function special(k) {
  if (!ready()) return; const r = k === RAINBOW, id = r ? 'r' : 'f';
  if (S.sp === k) { S.sp = 0; say('Put away for later.'); }
  else if (!db.kit[id]) { say(r ? 'None left. Pop bubbles four turns in a row to earn a rainbow.' : 'None left. Drop a bunch of eight or more to earn a firework.'); return; }
  else { S.sp = k; say(r ? 'Rainbow ready. It matches any color it touches.' : 'Firework ready. It pops everything around it.'); }
  tip = null; seen = null; growAt = now(); Sound.play('tap'); paint(); save(); idle();
}
function hint(quiet) {
  if (!ready()) return;
  const spots = R.reach(S); let b = R.best(S, loaded(), spots), did = false; if (!b) return;
  if (!S.sp && S.cur !== S.next && b.w < 15) { const c = R.best(S, S.next, spots); if (c && c.w > 15) { [S.cur, S.next] = [S.next, S.cur]; growAt = now(); did = true; b = c; } }
  tip = { ang: b.ang, path: R.trace(S, b.ang) }; seen = null; if (db.pref.fire === 'btn' || keys) aim = b.ang;
  if (!quiet) { say((did ? 'Bubbles swapped. ' : '') + (b.w > 15 ? 'Aim along the gold line.' : 'Nothing pops just now. The gold line is a good place to build.')); Sound.play('tap'); }
  paint(); save(); idle();
}
/* After a long pause, offer help once in the message bar. Nothing moves and nothing runs out. */
let idleT = 0;
function idle() { clearTimeout(idleT); idleT = setTimeout(() => { if (ready() && !document.querySelector('dialog[open]') && !tip) say('Take your time. Tap Hint if you would like some help.'); }, 40000); }

/* ---------- Finishing a level ---------- */
let partyT = 0, partyAt = 0;
const CHEERS = ['Well done!', 'Beautifully done!', 'Lovely work!', 'Bravo!'];
function win() {
  over = 'win'; clearTimeout(idleT); show = false;
  const lv = S.lv, [three, two] = R.par(lv), stars = S.shots <= three ? 3 : S.shots <= two ? 2 : 1, best = db.stars[lv] || 0, fresh = [...new Set(S.freed)].filter(i => !db.birds[i]);
  S.freed.forEach(i => { db.birds[i] = (db.birds[i] || 0) + 1; });
  db.stars[lv] = Math.max(best, stars); db.max = Math.max(db.max, lv + 1); db.at = lv + 1;
  const gift = !best && lv % 5 === 0; if (gift) { db.kit.r = Math.min(9, db.kit.r + 1); db.kit.f = Math.min(9, db.kit.f + 1); }
  // the bubbles that are left burst like a string of firecrackers
  const rest = []; R.each(S, (v, r, c) => rest.push({ r, c, v })); rest.sort((a, b) => b.r - a.r || a.c - b.c).forEach((q, i) => popFx(q, 700 + i * 32, 0)); S.g = [];
  if (rest.length) setTimeout(() => Sound.play('pop', rest.length), 700);
  setTimeout(() => { if (over === 'win') { Sound.play('win'); petals(); joyTill = now() + 3000; } }, 700);
  save(); paint(); const cheer = CHEERS[lv % CHEERS.length]; say(`${cheer} All the birds are free.`);
  floatFx(cheer, R.wide(S) / 2, 4.6, 1300, '#ffe14d');
  const next = lv + 1, move = place(next).n !== place(lv).n;
  $('wonT').textContent = cheer;
  $('wonP').textContent = `You finished level ${lv} with ${many(S.shots, 'bubble')} and earned ${many(stars, 'star')}. ` + (stars < 3 ? `Use ${three} or fewer for three stars. ` : '') + (gift ? 'Here is a gift: one more rainbow and one more firework. ' : '') + (move ? `Next stop: ${place(next).n}!` : '');
  $('wonPic').innerHTML = pic(place(lv).s(), '0 0 1200 800').replace('<svg', '<svg preserveAspectRatio="xMidYMax slice"') + `<div class="big stars" role="img" aria-label="${stars} of 3 stars">${[1, 2, 3].map(i => pic(A.star(i <= stars)).replace('<svg', `<svg class="${i <= stars ? '' : 'off'}"`)).join('')}</div><div class="flock" aria-hidden="true">${S.freed.slice(0, 8).map(i => pic(A.bird(i))).join('')}</div>`;
  $('wonNew').innerHTML = fresh.slice(0, 2).map(i => card(i, 'New in your bird book')).join('');
  $('next').textContent = `Play level ${next}`;
  partyAt = now(); partyT = setTimeout(finish, moving() ? 3600 : 1300);
}
function finish() { if (!partyT) return; clearTimeout(partyT); partyT = 0; open('won'); }
const skip = () => { if (partyT && now() - partyAt > 900) { finish(); return true; } return !!partyT; };

/* ---------- Windows ---------- */
function shut() { document.querySelectorAll('dialog[open]').forEach(d => d.close()); }
function open(id) { shut(); const d = $(id); d.showModal(); d.scrollTop = 0; }
const card = (i, note) => `<article>${pic(A.bird(i))}<b>${A.BIRDS[i].n}</b><p>${A.BIRDS[i].f}</p><p class="soft">${note}</p></article>`;
function openBook() {
  const have = A.BIRDS.filter((_, i) => db.birds[i]).length, all = Object.values(db.birds).reduce((a, b) => a + b, 0);
  $('bookP').textContent = have ? `You have met ${have} of ${A.BIRDS.length} kinds of songbirds and freed ${many(all, 'bird')}.` : 'Free songbirds to fill your book. There are 12 kinds to meet.';
  $('flock').innerHTML = A.BIRDS.map((b, i) => db.birds[i] ? card(i, `Freed ${many(db.birds[i], 'time')}`) : `<article class="no">${pic('<text x="50" y="74" font-size="72" font-weight="700" text-anchor="middle" fill="currentColor">?</text>')}<b>Not met yet</b><p class="soft">Look for it from level ${i * 5 + 1}</p></article>`).join('');
  open('book');
}
function openLevels() {
  const top = Math.max(60, Math.ceil(db.max / 10) * 10), sum = Object.values(db.stars).reduce((a, b) => a + b, 0); let h = '';
  for (let f = 1; f <= top; f += 10) h += `<section><h3>${pic(place(f).s(), '0 0 1200 800')}${place(f).n}</h3><div class="lv">${Array.from({ length: 10 }, (_, i) => { const n = f + i, ok = n <= db.max, st = db.stars[n] || 0, cur = n === S.lv; return `<button type="button" data-l="${n}"${ok ? '' : ' aria-disabled="true"'}${cur ? ' aria-current="true"' : ''} aria-label="Level ${n}${ok ? st ? `, ${many(st, 'star')}` : '' : ', locked'}">${n}<span>${st ? [1, 2, 3].map(k => pic(A.star(k <= st))).join('') : ''}</span></button>`; }).join('')}</div></section>`;
  $('levelsP').textContent = `You have ${many(sum, 'star')}. Finish a level to open the next one. You can play any open level again.`;
  $('places').innerHTML = h; open('levels'); $('places').querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
}
function openHelp() {
  $('helpMore').innerHTML = [2, 3, 8, 12, 22].filter(n => db.max >= n).map(n => `<div class="demo">${pic(FRESH[n].i())}<p><b>${FRESH[n].t}.</b> ${FRESH[n].p.replace('You have two rainbow bubbles. ', '').replace('You have two firework bubbles. ', '')}</p></div>`).join('');
  open('help');
}
function helpPics() {
  const b = (k, x, y, s = 30) => `<g transform="translate(${x - s / 2} ${y - s / 2}) scale(${s / 100})">${k}</g>`, dots = '<path d="M84 92L124 34" stroke="#4a103b" stroke-width="7" stroke-linecap="round" stroke-dasharray="0 11"/><path d="M84 92L124 34" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 11"/>';
  $('d1').innerHTML = pic(b(A.bubble(3), 24, 16) + b(A.bubble(2), 54, 16) + b(A.bubble(1), 114, 16) + b(A.bubble(1), 144, 16) + dots + b(A.bubble(1), 84, 90), '0 0 168 104');
  const mark = (x, y) => `<circle cx="${x}" cy="${y}" r="17" fill="none" stroke="#4a103b" stroke-width="6"/><circle cx="${x}" cy="${y}" r="17" fill="none" stroke="#fff" stroke-width="3"/>`;
  $('d2').innerHTML = pic(b(A.bubble(2), 24, 28) + b(A.bubble(3), 144, 28) + b(A.bubble(1), 64, 28) + b(A.bubble(1), 104, 28) + b(A.bubble(1), 84, 66) + mark(64, 28) + mark(104, 28) + mark(84, 66), '0 0 168 104');
  $('d3').innerHTML = pic(b(A.clear(A.bird(0)), 40, 62, 44) + b(A.bubble(3), 40, 22) + b(A.bird(0, 1), 116, 44, 62), '0 0 168 104');
}
function prefs() {
  const p = db.pref; root.dataset.text = p.text; body.classList.toggle('plain', p.plain); body.classList.toggle('move', p.move); Sound.set(p.sound);
  for (const n of ['fire', 'text']) document.querySelectorAll(`[name=${n}]`).forEach(e => { e.checked = e.value === p[n]; });
  for (const [id, k] of Object.entries(BOX)) $(id).checked = p[k];
}
const BOX = { oEasy: 'easy', oShort: 'short', oShapes: 'shapes', oPlain: 'plain', oSound: 'sound', oMove: 'move' };
$('set').addEventListener('change', e => { const t = e.target, p = db.pref; if (t.name) p[t.name] = t.value; else p[BOX[t.id]] = t.checked; prefs(); if (t.id === 'oShapes') paintArt(); if (t.name === 'fire') show = t.value === 'btn'; paint(); fit(); save(); });

/* ---------- Input ---------- */
let down = null, hover = false, keys = false;
const spot = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left - X0) / D, (e.clientY - b.top - Y0) / D]; };
const toward = ([x, y]) => setAim(Math.atan2(Math.max(0.05, OY - y), x - R.wide(S) / 2));
const low = p => p[1] > OY + 0.45;                                   // on the elephant, not the board
cv.addEventListener('pointerdown', e => {
  if (e.button > 0 || down) return; keys = false; if (skip() || !ready()) return;
  const p = spot(e); down = { id: e.pointerId, swap: low(p), off: false }; try { cv.setPointerCapture(e.pointerId); } catch { /* fine without */ }
  if (!down.swap) { show = true; toward(p); } idle();
});
cv.addEventListener('pointermove', e => {
  if (!S || over) return; const p = spot(e);
  if (down && down.id === e.pointerId) { if (down.swap) return; const off = low(p); if (off !== down.off) { down.off = off; show = !off || db.pref.fire === 'btn'; if (off) say('Let go here to keep your bubble.'); wake(); } if (!off) toward(p); }
  else if (!down && e.pointerType === 'mouse' && db.pref.fire === 'go') { hover = show = !low(p); keys = false; if (hover) toward(p); wake(); }
});
cv.addEventListener('pointerup', e => {
  if (!down || down.id !== e.pointerId) return; const d = down, p = spot(e); down = null; wake();
  if (d.swap) { if (low(p)) swap(); return; }
  if (d.off) { if (db.pref.fire === 'go') { show = false; say('Your bubble is still here. ' + HOW()); } return; }
  if (db.pref.fire === 'go') shoot(); else say('Press Blow bubble when you are ready.');              // uses the last steady aim, so a wobble while lifting does not matter
});
cv.addEventListener('pointercancel', () => { down = null; if (db.pref.fire === 'go') show = false; wake(); });
cv.addEventListener('pointerleave', () => { hover = false; if (!down && !keys && db.pref.fire === 'go') show = false; wake(); });
cv.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || (e.target !== cv && e.target !== body)) return;
  const k = e.key; if (partyT) { if ([' ', 'Enter', 'Escape'].includes(k) && !e.repeat) { e.preventDefault(); skip(); } return; }
  const step = e.shiftKey ? 0.008 : 0.035;
  if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); keys = show = true; const d = k === 'ArrowLeft' ? step : -step; if (tip && Math.abs(aim + d - tip.ang) < 0.045 && aim === tip.ang) { aim += d * 1.4; seen = null; wake(); } else setAim(aim + d); idle(); }
  else if (k === ' ' || k === 'ArrowUp' || k === 'Enter') { e.preventDefault(); if (!e.repeat) { keys = show = true; shoot(); } }
  else if (k === 's' || k === 'S') swap(); else if (k === 'h' || k === 'H') { keys = show = true; hint(); } else if (k === 'u' || k === 'U') undo();
});
/* Unsteady hands: a second tap on the same button within 0.4 s counts as one. Undo is left out so it can be tapped quickly. */
let tapT = -1e9, tapE = null;
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!e.detail || !b || b.id === 'undo') return; const again = now() - tapT < 400 && b === tapE; tapT = now(); tapE = b; if (again) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
const back = () => cv.focus({ preventScroll: true });
$('hint').onclick = () => hint(); $('undo').onclick = undo; $('swap').onclick = swap; $('shoot').onclick = shoot;
$('rain').onclick = () => special(RAINBOW); $('fire').onclick = () => special(FIREWORK);
$('tools').addEventListener('click', e => { if (e.detail) back(); });                                 // after a tap or click, the keyboard goes back to the board
$('bMenu').onclick = () => { if (partyT) { finish(); return; } open('menu'); };
$('mAgain').onclick = $('retry').onclick = () => { shut(); start(S.lv); back(); };
$('mLevels').onclick = openLevels; $('mBirds').onclick = openBook; $('mHelp').onclick = openHelp; $('mSet').onclick = () => open('set');
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', shut));
$('next').onclick = () => { shut(); start(S.lv + 1); back(); }; $('same').onclick = () => { shut(); start(S.lv); back(); };
$('places').onclick = e => { const b = e.target.closest('[data-l]'); if (b && b.getAttribute('aria-disabled') !== 'true') { shut(); start(+b.dataset.l); back(); } };
const carry = () => { if (over !== 'lost') return; R.rescue(S).forEach((q, i) => { if (R.isBird(q.v)) { S.freed.push(q.v - 31); flyFx(q, i * 20); } else popFx(q, i * 20, 0); }); over = ''; S.hist = []; S.miss = 0; tidy(); seen = null; Sound.play('pop', 8); if (!R.birds(S)) return win(); paint(); save(); say('Whoosh! The lowest bubbles are gone. Carry on.'); idle(); };
$('carry').onclick = () => { shut(); carry(); back(); }; $('lUndo').onclick = () => { shut(); undo(); back(); };
$('lost').addEventListener('cancel', e => { e.preventDefault(); shut(); carry(); });
$('won').addEventListener('close', () => { if (over === 'win') setTimeout(() => { if (over === 'win' && !document.querySelector('dialog[open]')) open('won'); }, 0); });   // there is always a way forward
for (const d of ['levels', 'book', 'help', 'set', 'menu', 'fresh']) $(d).addEventListener('close', () => { wake(200); if (over === 'win' && !partyT) setTimeout(() => { if (over === 'win' && !document.querySelector('dialog[open]')) open('won'); }, 0); });

/* ---------- Start ---------- */
const ro = new ResizeObserver(() => fit());
function boot(d) {
  load(); if (d?.db?.v === 1) db = d.db; prefs(); paintArt(); helpPics();
  $('leftPic').innerHTML = pic(A.bird(0)); $('rainPic').innerHTML = pic(A.rainbow()); $('firePic').innerHTML = pic(A.firework());
  const g = db.game;
  if (g && Array.isArray(g.g) && g.hist && R.birds(g)) { S = g; scene(); fit(); paint(); if (R.lowest(S) >= ROWS) { over = 'lost'; open('lost'); } say('Welcome back. Your game is just as you left it.'); idle(); }
  else start(db.at || 1);
  ro.observe(stage); document.fonts?.ready.then(() => wake()); requestAnimationFrame(frame);
}
const hot = window.claude?.hot;
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
