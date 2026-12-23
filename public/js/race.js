// Pet Races: a one-button hurdle race. Tap or press Space to jump.
(function () {
const A = window.ART, FX = window.FX, SND = window.SND, { OUT, TAU } = A;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const JUMP = 570, GRAV = 1700, CLEAR = 24;
// Every breed can race: the original pets use their own artwork, the rest use ART.
const speedOf = b => b < 24 ? [120, 140, 130, 78][kindOf(b)] : Math.min(210, 40 + paceOf(b) * 1.7);
function drawRacer(c, x, y, b, d, mv, t, o) {
  o = o || {};
  if (b >= 24) return A.drawAnimal(c, x, y, wild[b - 24], d, mv, t, o);
  const S = o.scale || 1, sq = o.squash || 1;
  if (!o.noShadow) A.shadow(c, x, y + 1, 17 * S, 5 * S);
  c.save(); c.translate(x, y - (o.z || 0) * S); c.scale(S * 0.62 / sq, S * 0.62 * sq); if (o.tilt) c.rotate(o.tilt * d);
  drawPet(c, b, t, mv ? 1 : 0, d, o.mood === 'happy' ? 'happy' : 'normal', o.gold); c.restore();
}
const LANES = ['#ffcf8a', '#ffd99c', '#ffcf8a', '#ffd99c'], WORDS = ['1st!', '2nd!', '3rd!', '4th!'];
let R = null, cv, c, W = 0, H = 0, DPR = 1, K = 1, raf = 0, last = 0;

function size() { if (!R) return; DPR = Math.max(0.8, Math.min(2, devicePixelRatio || 1) * A.quality); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; K = clamp(Math.min(H / 640, W / 620), 0.62, 1.35); }
addEventListener('resize', size);

// opts: { cup, pet: { b, gold, name }, rivals: [{ b, name }], onDone(place) }
function start(opts) {
  cv = $('raceCv'); c = cv.getContext('2d'); $('race').hidden = false; $('raceCard').hidden = true;
  const cup = opts.cup, gap = 430, hurdles = []; let x = 900;
  for (let i = 0; i < cup.hurdles; i++) { hurdles.push({ x, hit: [0, 0, 0, 0] }); x += rnd(gap, gap + 210) * (cup.pace > 1 ? 0.94 : 1); }
  const stars = []; hurdles.forEach((h, i) => { if (i % 2 && hurdles[i + 1]) stars.push({ x: (h.x + hurdles[i + 1].x) / 2, got: false }); });
  const runner = (p, lane, me) => ({ ...p, lane, me, d: 0, v: 0, z: 0, vz: 0, stumble: 0, boost: 0, next: 0, plan: null, buffer: 0, combo: 0, sq: 1, base: (285 + clamp(speedOf(p.b), 18, 220) * 0.12) * (me ? 1 : cup.pace * rnd(0.95, 1.03)), place: 0, t: Math.random() * 9 });
  R = { cup, opts, len: x + 420, hurdles, stars, t: 0, count: 3.6, said: 4, finished: 0, over: 0, run: [runner(opts.rivals[0], 0), runner(opts.rivals[1], 1), runner(opts.rivals[2], 2), runner(opts.pet, 3, true)], parts: [], crowd: Array.from({ length: 60 }, (_, i) => ({ b: Math.floor(A.hash(i, 5) * 49), s: A.hash(5, i) })), jumped: false, flash: '' , flashT: 0 };
  size(); SND.set({ fast: true }); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
function press() {
  if (!R || R.over) return; const me = R.run[3];
  if (R.count > 0.5) return; me.buffer = 0.13; R.jumped = true;
}
addEventListener('keydown', e => { if (!R) return; if ([' ', 'ArrowUp', 'w', 'W', 'Enter'].includes(e.key) && !R.over) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) press(); } else if (e.key === 'Escape') { e.stopPropagation(); quit(); } else if (!R.over) e.stopPropagation(); }, true);
$('raceCv').addEventListener('pointerdown', press); $('raceQuit').addEventListener('click', quit);
function quit() { if (!R) return; const o = R.opts, done = R.over; stop(); if (!done && o.onQuit) o.onQuit(); }
function stop() { cancelAnimationFrame(raf); R = null; $('race').hidden = true; SND.set({ fast: false }); }

const say = (t, col) => { R.flash = t; R.flashT = 0.9; R.flashCol = col || '#ffd23f'; };
function hop(r) { r.vz = JUMP; r.z = 1; r.sq = 1.25; if (r.me) SND.play('jump'); }
function step(dt) {
  R.t += dt; if (R.flashT > 0) R.flashT -= dt;
  if (R.count > 0) { R.count -= dt; const n = Math.ceil(R.count - 0.6); if (n < R.said) { R.said = n; if (n > 0) SND.play('beep'); else if (n === 0) SND.play('go'); } }
  const go = R.count <= 0.6, me = R.run[3];
  for (const r of R.run) {
    r.sq += (1 - r.sq) * Math.min(1, dt * 11); r.t += dt * (go ? 0.6 + r.v / 460 : 0.25);
    if (!go) continue;
    if (r.stumble > 0) r.stumble -= dt; if (r.boost > 0) r.boost -= dt;
    const done = r.d >= R.len, rubber = r.me ? 1 : 1 + clamp((me.d - r.d) / 5200, -0.05, 0.07);
    const target = done ? Math.max(0, 200 - (r.d - R.len)) : r.base * rubber * (r.stumble > 0 ? 0.4 : r.boost > 0 ? 1.34 : 1);
    r.v += (target - r.v) * Math.min(1, dt * (r.stumble > 0 ? 9 : 5)); const before = r.d; r.d += r.v * dt;
    // jumping
    if (r.me) { if (r.buffer > 0) { r.buffer -= dt; if (r.z <= 0) { hop(r); r.buffer = 0; } } }
    else if (r.next < R.hurdles.length) { const h = R.hurdles[r.next]; if (!r.plan) r.plan = Math.random() < (R.cup.pace < 1 ? 0.7 : R.cup.pace > 1 ? 0.92 : 0.83) ? 'jump' : 'trip'; if (r.plan === 'jump' && r.z <= 0 && h.x - r.d < r.v * 0.3) hop(r); }
    if (r.z > 0 || r.vz > 0) { r.vz -= GRAV * dt; r.z += r.vz * dt; if (r.z <= 0) { r.z = 0; r.vz = 0; r.sq = 0.74; dust(r); } }
    // hurdles
    while (r.next < R.hurdles.length && R.hurdles[r.next].x <= r.d) {
      const h = R.hurdles[r.next++]; r.plan = null;
      if (r.z < CLEAR) { r.stumble = 0.62; r.combo = 0; h.hit[r.lane] = 0.01; r.sq = 0.7; if (r.me) { SND.play('bump'); say('Oops!', '#ff8f7a'); } for (let i = 0; i < 5; i++) part('star', r, '#ffd23f'); }
      else if (r.me) { r.combo++; r.boost = Math.max(r.boost, 0.3); SND.play('ding'); if (r.combo % 3 === 0) { r.boost = 0.9; say(['Great!', 'Awesome!', 'On fire!'][Math.min(2, r.combo / 3 - 1)], '#6fdc7a'); SND.play('boost'); } }
    }
    if (r.me) for (const s of R.stars) if (!s.got && Math.abs(s.x - r.d) < 34 && r.z > 30) { s.got = true; r.boost = 1.1; SND.play('boost'); say('Zoom!', '#5ab8ff'); for (let i = 0; i < 8; i++) part('star', r, FX.pick(FX.CONFETTI)); }
    if (before < R.len && r.d >= R.len) { r.place = ++R.finished; if (r.me) { SND.play(r.place === 1 ? 'level' : 'quest'); say(WORDS[r.place - 1], r.place === 1 ? '#ffd23f' : '#8ad4ff'); R.end = 1.7; } }
    if (go && r.z <= 0 && r.v > 150 && Math.random() < dt * 8) dust(r, 1);
  }
  for (const h of R.hurdles) for (let i = 0; i < 4; i++) if (h.hit[i]) h.hit[i] = Math.min(1, h.hit[i] + dt * 4);
  for (let i = R.parts.length - 1; i >= 0; i--) { const p = R.parts[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.rot += dt * 5; if (p.t > p.life) R.parts.splice(i, 1); }
  if (R.end > 0) { if (me.place === 1 && Math.random() < dt * 40) R.parts.push({ k: 'c', x: me.d + rnd(-400, 700), y: 420, vx: rnd(-40, 40), vy: -rnd(20, 80), g: -120, t: 0, life: 2.6, col: FX.pick(FX.CONFETTI), rot: 0, lane: 3, r: 6 }); R.end -= dt; if (R.end <= 0) finish(); }
}
function part(k, r, col) { R.parts.push({ k, x: r.d + rnd(-10, 20), y: r.z + rnd(10, 40), vx: r.v * 0.5 + rnd(-120, 120), vy: rnd(60, 230), g: -500, t: 0, life: rnd(0.5, 0.9), col, rot: rnd(0, 6), lane: r.lane, r: rnd(5, 9) }); }
function dust(r, n) { for (let i = 0; i < (n || 4); i++) R.parts.push({ k: 'd', x: r.d - rnd(0, 24), y: rnd(0, 6), vx: rnd(-40, 30), vy: rnd(5, 40), g: 0, t: 0, life: rnd(0.25, 0.45), col: '#fff3d8', rot: 0, lane: r.lane, r: rnd(4, 8) }); }
function finish() { R.over = 1; const o = R.opts; o.onDone(R.run[3].place, R.run.slice().sort((a, b) => (a.place || 9) - (b.place || 9) || b.d - a.d)); }

// ---------- drawing ----------
function draw() {
  const me = R.run[3], t = R.t, top = H * 0.5, laneH = H * 0.4 / 4, cam = me.d - W / K * 0.27, X = d => (d - cam) * K, laneY = l => top + laneH * (l + 0.78), skew = l => (3 - l) * 13 * K;
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, top); g.addColorStop(0, '#48b8fa'); g.addColorStop(1, '#d3f4ff'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // sun with turning rays
  c.save(); c.translate(W * 0.82, H * 0.13); c.rotate(t * 0.1); for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); A.poly(c, [[-7, -42 * K], [0, -62 * K], [7, -42 * K]], '#ffd23f', 2); } A.blob(c, 0, 0, 36 * K, 36 * K, '#ffe14a'); c.restore();
  for (let i = 0; i < 6; i++) { const q = 420 * K, x = (((i * q - cam * 0.06 * K - t * 5) % (q * 6)) + q * 6) % (q * 6) - 120, y = H * (0.08 + (i % 3) * 0.07); A.puff(c, [[x - 26 * K, y, 15 * K], [x, y - 9 * K, 21 * K], [x + 28 * K, y, 15 * K], [x, y + 4 * K, 16 * K]], '#fff', { shade: '#cfeafb', hl: 0 }); }
  // sea with sailboats
  const sea = top - 118 * K; c.fillStyle = '#3fb8e6'; c.fillRect(0, sea, W, 130 * K); c.fillStyle = '#5cd2ee'; c.fillRect(0, sea + 34 * K, W, 100 * K); c.lineWidth = 2.4; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const x = (((i * 97 - cam * 0.16) * K) % (W + 100) + W + 100) % (W + 100) - 50, y = sea + (9 + (i * 37) % 48) * K; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y - 5, x + 16, y); c.stroke(); }
  for (let i = 0; i < 3; i++) { const q = 700 * K, x = (((i * q - cam * 0.14 * K) % (q * 3)) + q * 3) % (q * 3) - 80, y = sea + 17 * K + Math.sin(t * 2 + i) * 2; c.save(); c.translate(x, y); c.scale(K, K); A.poly(c, [[-22, 0], [22, 0], [14, 11], [-14, 11]], ['#ff5a4d', '#ffd23f', '#a97cff'][i], 2.2); A.poly(c, [[-2, -4], [-2, -46], [-22, -4]], '#fff', 2.2); A.poly(c, [[2, -4], [2, -38], [20, -4]], '#ffe39a', 2.2); c.restore(); }
  // sand, palms and the cheering crowd
  c.fillStyle = '#ffeab0'; c.fillRect(0, top - 62 * K, W, H); c.fillStyle = '#fff'; c.fillRect(0, top - 64 * K, W, 5 * K);
  for (let i = 0; i < 9; i++) { const q = 330, x = (((i * q - cam * 0.62) % (q * 9)) + q * 9) % (q * 9) - 140; c.save(); c.translate(x * K, top - 44 * K); c.scale(K, K); A.drawTree(c, { id: i, x: 0, y: 0, kind: 'palm', fruit: 'coconut' }, t, true, false, false); c.restore(); }
  const cs = 62, first = Math.floor(cam / cs) - 1; for (let i = first; i * cs < cam + W / K + 60; i++) { const q = R.crowd[((i % 60) + 60) % 60], z = Math.abs(Math.sin(t * (4 + q.s * 3) + q.s * 9)) * (me.place ? 20 : 9); drawRacer(c, X(i * cs + q.s * 20), top - 7 * K, q.b, i % 2 ? 1 : -1, false, t + q.s * 9, { scale: 0.86 * K, z, mood: q.s > 0.4 ? 'happy' : undefined, perched: true, noShadow: true }); }
  A.RR(c, -10, top - 14 * K, W + 20, 17 * K, 0, '#ff5a4d', 2.4); for (let i = Math.floor(cam / 120) - 1; i * 120 < cam + W / K + 120; i++) A.pawPrint(c, X(i * 120), top - 5.4 * K, 6 * K, '#fff');
  // lanes
  for (let l = 0; l < 4; l++) { c.fillStyle = LANES[l]; c.fillRect(0, top + laneH * l + 3 * K, W, laneH); c.fillStyle = 'rgba(214,140,60,.28)'; for (let i = Math.floor(cam / 90) - 1; i * 90 < cam + W / K + 90; i++) { const h = A.hash(i, l); c.beginPath(); c.ellipse(X(i * 90 + h * 60), top + laneH * (l + 0.2 + h * 0.6), (8 + h * 12) * K, (2.4 + h * 2.4) * K, 0, 0, TAU); c.fill(); } if (l) { c.fillStyle = '#fff'; c.fillRect(0, top + laneH * l, W, 4 * K); } }
  c.fillStyle = '#8fdb63'; c.fillRect(0, top + laneH * 4 + 3 * K, W, H); c.fillStyle = OUT; c.fillRect(0, top + laneH * 4 + 1 * K, W, 3 * K);
  for (let i = Math.floor(cam / 70) - 1; i * 70 < cam + W / K + 70; i++) { const h = A.hash(i, 9); A.flower(c, X(i * 70 + h * 40), top + laneH * 4 + (18 + h * 26) * K, ['#fff', '#ffd23f', '#ff8fb8'][Math.floor(h * 3)], 1.5 * K); }
  // start and finish lines
  for (const [d, txt] of [[20, 'START'], [R.len, 'FINISH']]) { const x = X(d); if (x < -200 || x > W + 200) continue; for (let l = 0; l < 4; l++) for (let j = 0; j < 4; j++) for (let k = 0; k < 2; k++) { c.fillStyle = (j + k) % 2 ? '#fff' : OUT; c.fillRect(x + skew(l) + k * 10 * K, top + 3 * K + laneH * l + j * laneH / 4, 10 * K, laneH / 4); } gate(x, top, laneH, txt); }
  // hurdles, stars and runners, back lane to front lane
  const px = R.hurdles.filter(h => X(h.x) > -80 && X(h.x) < W + 120);
  for (let l = 0; l < 4; l++) {
    const y = laneY(l);
    for (const h of px) hurdle(X(h.x) + skew(l), y, h.hit[l], l === 3 && !h.hit[3] && me.next < R.hurdles.length && R.hurdles[me.next] === h && h.x - me.d < me.v * 0.42 && me.z <= 0);
    if (l === 3) for (const s of R.stars) if (!s.got) { const x = X(s.x); if (x > -40 && x < W + 40) { const q = Math.sin(t * 5 + s.x) * 4; A.star(c, x, y - (74 + q) * K, 17 * K, '#ffe14a', 2.8, Math.sin(t * 3) * 0.2); A.twinkle(c, x + 11 * K, y - 86 * K, 5 * K, '#fff'); } }
    for (const p of R.parts) if (p.lane === l) { const k = p.t / p.life, x = X(p.x) + skew(l), yy = y - p.y * K; c.globalAlpha = 1 - k * k; if (p.k === 'star') A.star(c, x, yy, p.r * K, p.col, 1.8, p.rot); else if (p.k === 'd') A.Ci(c, x, yy, p.r * (0.7 + k) * K, p.col, 1.6); else { c.save(); c.translate(x, yy); c.rotate(p.rot); c.fillStyle = p.col; c.fillRect(-4, -6, 8, 12); c.restore(); } c.globalAlpha = 1; }
    const r = R.run[l], x = X(r.d) + skew(l);
    if (r.me) { c.beginPath(); c.ellipse(x, y + 2, 38 * K, 12 * K, 0, 0, TAU); c.lineWidth = 4; c.strokeStyle = '#ffd23f'; c.stroke(); }
    if (r.boost > 0.05 && r.v > 100) { c.lineCap = 'round'; c.lineWidth = 5 * K; ['#ff5a6a', '#ffd23f', '#5ab8ff'].forEach((q, i) => { c.strokeStyle = q; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(x - 32 * K, y - (12 + i * 11 + r.z) * K); c.lineTo(x - (66 + Math.sin(t * 30 + i) * 14) * K, y - (12 + i * 11 + r.z) * K); c.stroke(); }); c.globalAlpha = 1; }
    drawRacer(c, x, y, r.b, 1, r.v > 20 && r.z <= 0, r.t, { scale: 1.34 * K, z: r.z / 1.34, squash: r.sq, gold: r.gold, collar: ['#5ab8ff', '#6fdc7a', '#a97cff', '#ff5a6a'][l], perched: true, flee: r.v > 340, mood: r.stumble > 0 ? 'scared' : r.place || r.boost > 0.4 ? 'happy' : 'run', tilt: r.z > 0 ? -r.vz / 3600 : r.stumble > 0 ? 0.3 : 0 });
    c.font = `700 ${Math.round(13 * K + 2)}px Fredoka, sans-serif`; c.textAlign = 'center'; const nm = r.me ? r.name : r.name, tw = c.measureText(nm).width + 16; A.RR(c, x - tw / 2, y + 7 * K, tw, 20 * K, 9, r.me ? '#ffd23f' : '#fff', 2); c.fillStyle = OUT; c.fillText(nm, x, y + 21.4 * K);
  }
  hudDraw(me, t);
}
function gate(x, top, laneH, txt) { const l = x + 39 * K + 6 * K, y0 = top - 120 * K, r = x + 6 * K; A.RR(c, l - 5 * K, y0 + 20 * K, 10 * K, 118 * K, 4, '#fff', 2.4); c.save(); c.translate((l + r) / 2, y0 + 10 * K); A.RR(c, -78 * K, -26 * K, 156 * K, 46 * K, 12, '#ff5a4d', 3); c.font = `700 ${28 * K}px Fredoka, sans-serif`; c.textAlign = 'center'; c.lineWidth = 6 * K; c.lineJoin = 'round'; c.strokeStyle = OUT; c.strokeText(txt, 0, 7 * K); c.fillStyle = '#ffd23f'; c.fillText(txt, 0, 7 * K); c.restore(); }
function hurdle(x, y, hit, glow) {
  c.save(); c.translate(x, y); c.scale(K, K); A.shadow(c, 0, 2, 17, 5); if (hit) c.rotate(hit * 1.35);
  if (glow) { c.beginPath(); c.arc(0, -17, 34, 0, TAU); c.fillStyle = 'rgba(255,240,120,.55)'; c.fill(); }
  for (const s of [-10, 10]) A.RR(c, s - 3, -32 + s * 0.3, 6, 34, 2, '#fff', 2.2); A.shape(c, () => A.RRp(c, -15, -36, 30, 13, 4), '#ff5a4d', () => { c.fillStyle = '#fff'; for (const s of [-9, 5]) c.fillRect(s, -40, 7, 20); }, [0, -30, 15, 7], { hl: 0 }); c.restore();
}
function big(txt, x, y, s, col) { c.font = `700 ${s}px Fredoka, sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = s * 0.2; c.strokeStyle = OUT; c.strokeText(txt, x, y); c.fillStyle = col; c.fillText(txt, x, y); }
function hudDraw(me, t) {
  // progress bar with every racer on it
  const bw = Math.min(W * 0.56, 520), bx = W / 2 - bw / 2, by = W < 640 ? 92 : 32; A.RR(c, bx, by, bw, 16, 8, '#fff', 3); A.RR(c, bx + 3, by + 3, Math.max(8, (bw - 6) * clamp(me.d / R.len, 0, 1)), 10, 5, '#6fdc7a', 0);
  for (const r of [...R.run].reverse().sort((a, b) => a.me - b.me)) drawRacer(c, bx + bw * clamp(r.d / R.len, 0, 1), by + 13, r.b, 1, false, 1, { scale: r.me ? 0.7 : 0.48, noShadow: true, gold: r.gold, perched: true });
  const pos = me.place || R.run.filter(r => !r.me && (r.place || r.d > me.d)).length + 1; big(['1st', '2nd', '3rd', '4th'][pos - 1], 52, 58, 38, ['#ffd23f', '#e6ebf5', '#ffb27a', '#fff'][pos - 1]);
  if (R.count > 0) { const n = Math.ceil(R.count - 0.6), k = 1 + ((R.count - 0.6) % 1 + 1) % 1 * 0.7; big(n > 0 ? n : 'GO!', W / 2, H * 0.4, 96 * K * (n > 0 ? k : 1.25), n > 0 ? '#fff' : '#6fdc7a'); }
  if (R.flashT > 0) big(R.flash, W / 2, H * 0.3 - (0.9 - R.flashT) * 30, 54 * K * Math.min(1, (0.95 - R.flashT) * 9), R.flashCol);
  if (R.t < 9 && !R.over && me.next < 2) { const s = 23 * Math.max(0.8, K), y = H - 26; c.globalAlpha = 0.96; big('Tap or press Space to jump the hurdles!', W / 2, y, Math.min(s, W / 19), '#fff'); c.globalAlpha = 1; }
}
function loop(now) { if (!R) return; const dt = Math.min(0.034, (now - last) / 1000); last = now; if (!R.over || R.parts.length) step(R.over ? dt * 0.6 : dt); if (R) { draw(); raf = requestAnimationFrame(loop); } }
window.RACE = { start, stop, get active() { return !!R; }, get state() { return R; } };
})();

$('#crew').innerHTML=[1,13,43,31,46,24,17].map(b=>pic('dog',b)).join('');images();
SND.set({sound:S.sound,music:S.music});checkSitter(true);save();init();moveButtons();
if(/^#join=/i.test(location.hash||''))$('#splash p').textContent='Your friends are waiting for you!';
$('[data-do="start"]').focus({preventScroll:true});
