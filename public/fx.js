// Pawville effects: particles, comic words, flying coins, balloons in the sky and little living things.
(function () {
const A = window.ART, { OUT, TAU } = A;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const parts = [], words = [], coins = [], floats = [];
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const CONFETTI = ['#ff5a6a', '#ffd23f', '#5ab8ff', '#6fdc7a', '#a97cff', '#ff8fc0'];

function add(k, x, y, o) { if (parts.length < 420) parts.push({ k, x, y, vx: 0, vy: 0, g: 0, t: 0, life: 0.8, r: 6, rot: Math.random() * 6, vr: 0, col: '#fff', ...o }); }
function burst(k, x, y, n, o) {
  o = o || {}; const sp = o.speed || 120;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + Math.random() * 0.6, v = sp * rnd(0.5, 1.1);
    add(k, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - (o.up || 0), g: o.g || 0, life: rnd(0.5, 0.9) * (o.life || 1), r: rnd(0.7, 1.2) * (o.r || 6), vr: rnd(-6, 6), col: Array.isArray(o.col) ? pick(o.col) : o.col || '#fff' });
  }
}
const dust = (x, y, n, col) => { for (let i = 0; i < n; i++) add('dust', x + rnd(-8, 8), y + rnd(-2, 3), { vx: rnd(-50, 50), vy: rnd(-34, -6), life: rnd(0.3, 0.55), r: rnd(4, 8), col: col || '#fff6e0' }); };
const confetti = (x, y, n) => { for (let i = 0; i < n; i++) add('confetti', x, y, { vx: rnd(-190, 190), vy: rnd(-330, -120), g: 420, life: rnd(1, 1.8), r: rnd(4, 7), vr: rnd(-12, 12), col: pick(CONFETTI) }); };
const hearts = (x, y, n) => { for (let i = 0; i < n; i++) add('heart', x + rnd(-18, 18), y + rnd(-10, 6), { vx: rnd(-22, 22), vy: rnd(-80, -40), life: rnd(0.8, 1.3), r: rnd(5, 8), col: '#ff5a7a', rot: 0 }); };
const ring = (x, y, r, col) => add('ring', x, y, { r, life: 0.45, col: col || '#fff' });
const splash = (x, y, n) => { for (let i = 0; i < n; i++) add('drop', x, y, { vx: rnd(-90, 90), vy: rnd(-190, -80), g: 620, life: rnd(0.35, 0.6), r: rnd(2.4, 4.4), col: '#8adcff' }); ring(x, y, 26, 'rgba(255,255,255,.9)'); };
const word = (text, x, y, col, big) => { words.push({ text, x, y, t: 0, col: col || '#ffd23f', big: big || 1, rot: rnd(-0.12, 0.12) }); if (words.length > 6) words.shift(); };
const float = (x, y, text, col) => floats.push({ x, y, text, t: 1.5, col: col || '#ffd23f' });

function update(dt) {
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.life) { parts.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (!p.g) { p.vx *= 1 - dt * 3; p.vy *= 1 - dt * 3; } }
  for (let i = words.length - 1; i >= 0; i--) if ((words[i].t += dt) > 1.1) words.splice(i, 1);
  for (let i = floats.length - 1; i >= 0; i--) { floats[i].t -= dt; floats[i].y -= dt * 42; if (floats[i].t <= 0) floats.splice(i, 1); }
  for (let i = coins.length - 1; i >= 0; i--) { const c = coins[i]; c.t += dt; if (c.t > c.life) { coins.splice(i, 1); if (c.done) c.done(); } }
}
function drawPart(c, p) {
  const k = p.t / p.life, r = p.r;
  switch (p.k) {
    case 'dust': { const q = r * (0.7 + k * 0.8); c.globalAlpha = 1 - k * k; A.Ci(c, p.x, p.y, q, p.col, 1.7); break; }
    case 'star': c.globalAlpha = 1 - k * k; A.star(c, p.x, p.y, r * (1 - k * 0.4), p.col, 1.8, p.rot); break;
    case 'spark': A.twinkle(c, p.x, p.y, r * Math.sin((1 - k) * Math.PI * 0.9 + 0.1), p.col); break;
    case 'heart': c.globalAlpha = 1 - k * k; A.pathHeart(c, p.x, p.y, r * (0.8 + Math.sin(k * 9) * 0.1), p.col); c.lineWidth = 1.7; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke(); break;
    case 'confetti': c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, Math.cos(p.t * 11)); c.globalAlpha = Math.min(1, (1 - k) * 3); c.fillStyle = p.col; c.fillRect(-r / 2, -r * 0.8, r, r * 1.6); c.restore(); break;
    case 'drop': A.Ci(c, p.x, p.y, r, p.col, 1.3); break;
    case 'ring': c.globalAlpha = 1 - k; c.beginPath(); c.ellipse(p.x, p.y, r * (0.4 + k), r * (0.4 + k) * 0.55, 0, 0, TAU); c.lineWidth = 6 * (1 - k) + 1; c.strokeStyle = p.col; c.stroke(); break;
    case 'smoke': c.globalAlpha = 0.75 * (1 - k); A.Ci(c, p.x, p.y, r * (0.6 + k * 1.4), '#f6f3ff', 1.5); break;
    case 'ember': c.globalAlpha = 1 - k; A.Ci(c, p.x, p.y, r, p.col, 0); break;
    case 'petal': c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, (1 - k) * 3); A.E(c, 0, 0, r, r * 0.55, p.col, 1.1); c.restore(); break;
    case 'bubble': c.globalAlpha = 1 - k; A.Ci(c, p.x, p.y, r, 'rgba(210,244,255,.55)', 1.4); A.Ci(c, p.x - r * 0.3, p.y - r * 0.3, r * 0.25, '#fff', 0); break;
    case 'print': c.globalAlpha = 0.5 * (1 - k); A.E(c, p.x, p.y, 4.6, 3, p.col, 0); break;
  }
  c.globalAlpha = 1;
}
const drawGroundParts = c => { for (const p of parts) if (p.k === 'print') drawPart(c, p); };
function drawParts(c) { for (const p of parts) if (p.k !== 'print') drawPart(c, p); }
function drawWords(c) {
  c.textAlign = 'center'; c.lineJoin = 'round';
  for (const f of floats) { c.globalAlpha = Math.min(1, f.t); c.font = '700 21px Fredoka, sans-serif'; c.lineWidth = 6; c.strokeStyle = OUT; c.strokeText(f.text, f.x, f.y); c.fillStyle = f.col; c.fillText(f.text, f.x, f.y); }
  for (const w of words) {
    const s = (w.t < 0.12 ? w.t / 0.12 * 1.35 : w.t < 0.22 ? 1.35 - (w.t - 0.12) * 3.5 : 1) * w.big; c.globalAlpha = w.t > 0.8 ? (1.1 - w.t) / 0.3 : 1;
    c.save(); c.translate(w.x, w.y - w.t * 26); c.rotate(w.rot); c.scale(s, s); c.font = '700 27px Fredoka, sans-serif'; const hw = c.measureText(w.text).width / 2 + 25;
    // comic-book burst behind the word
    c.beginPath(); const N = 22; for (let i = 0; i <= N; i++) { const a = i / N * TAU, q = i % 2 ? 1 : 0.77; c.lineTo(Math.cos(a) * hw * q, -8 + Math.sin(a) * 33 * q); } c.closePath(); c.fillStyle = w.col; c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    c.lineWidth = 7; c.strokeText(w.text, 0, 1); c.fillStyle = '#fff'; c.fillText(w.text, 0, 1); c.restore();
  }
  c.globalAlpha = 1;
}
// coins fly in screen space from a point to the money counter
function flyCoins(sx, sy, tx, ty, n, done) { for (let i = 0; i < n; i++) coins.push({ sx, sy, tx, ty, mx: sx + rnd(-90, 90), my: sy - rnd(40, 130), t: -i * 0.05, life: 0.62, done: i === 0 ? done : null }); }
function drawCoins(c) { for (const q of coins) { if (q.t < 0) continue; const k = q.t / q.life, e = k * k * (3 - 2 * k), x = (1 - e) ** 2 * q.sx + 2 * e * (1 - e) * q.mx + e * e * q.tx, y = (1 - e) ** 2 * q.sy + 2 * e * (1 - e) * q.my + e * e * q.ty; A.drawCoin(c, x, y, 12, q.t * 3 + q.mx); } }

// ---------- little living things around the player ----------
const flies = [], clouds = [];
for (let i = 0; i < 7; i++) clouds.push({ x: Math.random() * 4600, y: Math.random() * 3000, r: rnd(130, 230), s: i * 7.7 });
function ambient(dt, t, view, env) {
  const [x0, y0, x1, y1] = view, wantBut = env.night > 0.3 || env.weather === 'rain' || env.weather === 'storm' || env.weather === 'snow' ? 0 : 7, wantFire = env.night > 0.6 && env.weather !== 'rain' && env.weather !== 'storm' && env.weather !== 'snow' ? 22 : 0;
  for (let i = flies.length - 1; i >= 0; i--) { const f = flies[i]; f.age += dt; f.x += Math.cos(t * f.w + f.p) * 34 * dt + f.vx * dt; f.y += Math.sin(t * f.w * 1.3 + f.p) * 30 * dt + f.vy * dt; if (f.x < x0 - 60 || f.x > x1 + 60 || f.y < y0 - 60 || f.y > y1 + 60 || (f.k === 'b' ? !wantBut : !wantFire)) flies.splice(i, 1); }
  let nb = 0, nf = 0; for (const f of flies) f.k === 'b' ? nb++ : nf++;
  const spawn = (k, first) => flies.push({ k, x: rnd(x0, x1), y: rnd(y0, y1), vx: rnd(-14, 14), vy: rnd(-10, 10), w: rnd(1, 2.4), p: rnd(0, 6), age: 0, col: pick(['#ffd23f', '#ff8fc0', '#8ad4ff', '#fff', '#b48cff']) });
  if (nb < wantBut) spawn('b'); if (nf < wantFire) spawn('f');
  for (const q of clouds) { q.x += dt * (env.weather === 'wind' ? 60 : 16); if (q.x > 4300) q.x = -400; }
  // blossom petals, chimney smoke and campfire sparks
  for (const tr of env.trees) if (tr.kind === 'blossom' && Math.random() < dt * (env.weather === 'wind' ? 3 : 0.9)) add('petal', tr.x + rnd(-34, 34), tr.y - rnd(50, 90), { vx: rnd(4, 30) * (env.weather === 'wind' ? 4 : 1), vy: rnd(16, 30), g: 1, life: rnd(2, 3.2), r: 3.8, vr: rnd(-3, 3), col: '#ffb3d3' });
  for (const b of env.buildings) { const s = b.type !== 'pond' && A.buildingSprite(b).chimney; if (s && Math.random() < dt * 1.5) add('smoke', b.x + s[0], b.y + s[1], { vx: rnd(6, 16), vy: rnd(-40, -28), g: -2, life: rnd(1.6, 2.4), r: rnd(6, 9) }); }
  if (env.fire && Math.random() < dt * 9) add('ember', env.fire.x + rnd(-9, 9), env.fire.y - 26, { vx: rnd(-14, 14), vy: rnd(-90, -50), g: -8, life: rnd(0.8, 1.5), r: rnd(1.4, 2.8), col: pick(['#ffd23f', '#ff9a2a', '#ff6a2e']) });
}
function drawFlies(c, t, glowOnly) {
  for (const f of flies) {
    if (f.k === 'f') { if (!glowOnly) continue; const k = Math.max(0, Math.sin(t * 2.2 + f.p * 3)) * Math.min(1, f.age * 2); c.globalAlpha = k; const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, 15); g.addColorStop(0, 'rgba(230,255,120,.9)'); g.addColorStop(0.25, 'rgba(210,255,90,.5)'); g.addColorStop(1, 'rgba(200,255,80,0)'); c.fillStyle = g; c.fillRect(f.x - 15, f.y - 15, 30, 30); c.globalAlpha = 1; continue; }
    if (glowOnly) continue;
    const w = Math.abs(Math.sin(t * 13 + f.p)) * 0.8 + 0.2; c.globalAlpha = Math.min(1, f.age * 2); A.shadow(c, f.x, f.y + 26, 5, 2); c.save(); c.translate(f.x, f.y); c.rotate(Math.cos(t * f.w + f.p) * 0.4);
    for (const s of [-1, 1]) { A.E(c, s * 5 * w, -3, 5 * w, 5.4, f.col, 1.5, s * 0.4); A.E(c, s * 4 * w, 3.6, 3.6 * w, 3.8, f.col, 1.5, s * -0.3); } A.E(c, 0, 0, 1.5, 6, OUT, 0); c.restore(); c.globalAlpha = 1;
  }
}
function drawCloudShadows(c, view, amount) { if (amount <= 0) return; c.fillStyle = `rgba(30,60,110,${0.09 * amount})`; for (const q of clouds) if (q.x + q.r * 1.4 > view[0] && q.x - q.r * 1.4 < view[2] && q.y + q.r > view[1] && q.y - q.r < view[3]) { A.wobble(c, q.x, q.y, q.r, q.s, 0.62); c.fill(); } }

window.FX = { calm, add, burst, dust, confetti, hearts, ring, splash, word, float, update, drawGroundParts, drawParts, drawWords, flyCoins, drawCoins, ambient, drawFlies, drawCloudShadows, rnd, pick, CONFETTI };
})();
