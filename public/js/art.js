/* Shared drawing helpers, from an earlier version of the game. Origin of every shape is given in canvas units. */
(function () {
const OUT = '#3b2a20', TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const rgbCache = new Map();
function rgb(h) { let v = rgbCache.get(h); if (!v) { const s = h.length === 4 ? h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h.slice(1), n = parseInt(s, 16); v = [n >> 16, (n >> 8) & 255, n & 255]; rgbCache.set(h, v); } return v; }
function hex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
const shCache = new Map();
function sh(c, f) { const k = c + f; let v = shCache.get(k); if (!v) { const [r, g, b] = rgb(c); v = f < 1 ? hex(r * f, g * f, b * f) : hex(r + (255 - r) * (f - 1), g + (255 - g) * (f - 1), b + (255 - b) * (f - 1)); if (shCache.size > 3000) shCache.clear(); shCache.set(k, v); } return v; }
function mix(a, b, t) { const A = rgb(a), B = rgb(b); return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
function hash(x, y) { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); }
function fs(c, fill, lw) { c.fillStyle = fill; c.fill(); if (lw !== 0) { c.lineWidth = lw || 2.4; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke(); } }
function E(c, x, y, rx, ry, fill, lw, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); fs(c, fill, lw); }
function Ci(c, x, y, r, fill, lw) { E(c, x, y, r, r, fill, lw); }
function RRp(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function RR(c, x, y, w, h, r, fill, lw) { RRp(c, x, y, w, h, r); fs(c, fill, lw); }
function poly(c, pts, fill, lw) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); fs(c, fill, lw); }
function line(c, w, col, pts, curve) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); if (curve) c.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); else for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.stroke(); }
function shadow(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = 'rgba(38,52,30,.24)'; c.fill(); }
function shape(c, path, col, marks, box, o) {
  const [x, y, rx, ry] = box;
  c.save(); path(); c.fillStyle = col; c.fill(); c.clip();
  if (marks) marks();
  c.beginPath(); c.rect(x - rx * 2.5, y - ry * 2.5, rx * 5, ry * 5); c.ellipse(x - rx * 0.1, y - ry * 0.24, rx * 1.04, ry * 1.02, 0, 0, TAU); c.fillStyle = 'rgba(84,28,84,.17)'; c.fill('evenodd');
  if (!o || o.hl !== 0) { c.beginPath(); c.ellipse(x - rx * 0.34, y - ry * 0.62, rx * 0.32, ry * 0.15, -0.35, 0, TAU); c.fillStyle = 'rgba(255,255,255,.42)'; c.fill(); }
  c.restore(); path(); c.lineWidth = (o && o.lw) || 2.3; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke();
}
const SA = Math.atan2(-0.24, -0.1), SB = 1.558, SC = 1.812;
function blob(c, x, y, rx, ry, col, marks, o) {
  if (!marks) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = col; c.fill();
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, SA + SB, SA + TAU - SB); c.ellipse(x - rx * 0.1, y - ry * 0.24, rx * 1.03, ry * 1.03, 0, SA - SC, SA + SC - TAU, true); c.fillStyle = 'rgba(84,28,84,.17)'; c.fill();
    if (!o || o.hl !== 0) { c.beginPath(); c.ellipse(x - rx * 0.34, y - ry * 0.62, rx * 0.32, ry * 0.15, -0.35, 0, TAU); c.fillStyle = 'rgba(255,255,255,.42)'; c.fill(); }
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.lineWidth = (o && o.lw) || 2.3; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke(); return;
  }
  shape(c, () => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); }, col, marks, [x, y, rx, ry], o);
}
function puff(c, list, col, o) {
  o = o || {}; const lw = o.lw || 2.6;
  c.beginPath(); for (const [x, y, r] of list) { c.moveTo(x + r + lw, y); c.arc(x, y, r + lw, 0, TAU); } c.fillStyle = OUT; c.fill();
  c.beginPath(); for (const [x, y, r] of list) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fillStyle = o.shade || sh(col, 0.8); c.fill();
  c.beginPath(); for (const [x, y, r] of list) { const q = r * 0.86; c.moveTo(x - r * 0.1 + q, y - r * 0.13); c.arc(x - r * 0.1, y - r * 0.13, q, 0, TAU); } c.fillStyle = col; c.fill();
  if (o.hl !== 0) { c.fillStyle = o.light || sh(col, 1.24); for (const [x, y, r] of list) { if (r < 5) continue; c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.42, r * 0.42, r * 0.26, -0.5, 0, TAU); c.fill(); } }
}
function star(c, x, y, r, col, lw, rot, k) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + (rot || 0), q = i % 2 ? r * (k || 0.5) : r; c.lineTo(x + cos(a) * q, y + sin(a) * q); } c.closePath(); fs(c, col, lw); }
function twinkle(c, x, y, r, col) { if (r < 0.4) return; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.3 : r; c.lineTo(x + cos(a) * q, y + sin(a) * q); } c.closePath(); c.fillStyle = col; c.fill(); }
function flower(c, x, y, col, s) { s = s || 1; c.fillStyle = 'rgba(40,70,30,.25)'; c.beginPath(); c.ellipse(x + 0.6, y + 1.4, 5 * s, 4.4 * s, 0, 0, TAU); c.fill(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 0.3; Ci(c, x + cos(a) * 2.9 * s, y + sin(a) * 2.9 * s, 2.5 * s, col, 0); } Ci(c, x, y, 1.9 * s, '#ffc21f', 0); }
function pawPrint(c, x, y, r, col) { E(c, x, y + r * 0.35, r * 0.62, r * 0.52, col, 0); for (const [a, d] of [[-2.35, 0.86], [-1.85, 0.98], [-1.29, 0.98], [-0.79, 0.86]]) E(c, x + cos(a) * r * d, y + sin(a) * r * d + r * 0.08, r * 0.23, r * 0.29, col, 0); }
const TW = 170, TH = 190, TS = 2.2, treeCache = new Map();
function treeSprite(kind, fruit, ready, snow, v) {
  const key = [kind, fruit, ready ? 1 : 0, snow ? 1 : 0, v].join();
  let cv = treeCache.get(key); if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = TW * TS; cv.height = TH * TS;
  const c = cv.getContext('2d'); c.scale(TS, TS); c.translate(TW / 2, TH - 14); paintTree(c, kind, fruit, ready, snow, v);
  treeCache.set(key, cv); return cv;
}
function trunk(c, w, h, col) {
  shape(c, () => { c.beginPath(); c.moveTo(-w * 1.5, 1); c.quadraticCurveTo(-w * 0.7, -5, -w * 0.62, -h); c.lineTo(w * 0.62, -h); c.quadraticCurveTo(w * 0.7, -5, w * 1.5, 1); c.quadraticCurveTo(0, 5, -w * 1.5, 1); c.closePath(); }, col, () => { c.fillStyle = 'rgba(60,20,20,.2)'; c.fillRect(w * 0.1, -h, w * 2, h + 6); line(c, 1.6, sh(col, 0.68), [[-w * 0.2, -h * 0.5], [-w * 0.4, -h * 0.3], [-w * 0.2, -h * 0.15]], true); }, [0, -h / 2, w * 1.4, h / 2], { hl: 0, lw: 2.6 });
}
function paintTree(c, kind, fruit, ready, snow, v) {
  if (kind === 'palm') {
    c.save(); const lean = v % 2 ? 1 : -1; c.scale(lean, 1);
    for (let i = 0; i < 8; i++) { const q = i / 8, x = q * q * 22, y = -i * 12.6; RR(c, x - 8 + q * 2, y - 13, 16 - q * 4, 14.6, 4.4, i % 2 ? '#c98f52' : '#dba263', 2.4); }
    const tx = 24, ty = -108;
    const frond = (a, l, col) => { c.save(); c.translate(tx, ty); c.rotate(a); shape(c, () => { c.beginPath(); c.moveTo(0, -3); c.quadraticCurveTo(l * 0.5, -20, l, 6); for (let i = 5; i > 0; i--) { c.lineTo(l * i / 6 + 3, 3 - (5 - i) * 1.4); c.lineTo(l * i / 6 - 5, 9 - (5 - i) * 1.7); } c.lineTo(0, 4); c.closePath(); }, col, () => line(c, 1.8, sh(col, 0.72), [[0, 0], [l * 0.5, -13], [l - 4, 4]], true), [l / 2, -3, l / 2, 11], { hl: 0, lw: 2.5 }); c.restore(); };
    const g = snow ? '#e2f1ee' : '#4fc06a';
    frond(-2.5, 50, sh(g, 0.84)); frond(-0.7, 50, sh(g, 0.84)); frond(3.4, 54, g); frond(-0.05, 54, g); frond(2.7, 50, sh(g, 1.12)); frond(0.6, 50, sh(g, 1.12)); frond(-1.6, 36, sh(g, 1.18));
    if (ready) for (const [x, y] of [[-8, 7], [6, 9], [-1, 14]]) { blob(c, tx + x, ty + y, 7, 7, '#9a6236'); }
    c.restore(); return;
  }
  if (kind === 'pine') {
    trunk(c, 6.4, 34, '#96603a');
    const g = v % 2 ? '#2f9a62' : '#3aa85a', hts = [[-18, 44, 46], [-50, 36, 42], [-80, 27, 42]];
    hts.forEach(([y, w, h], i) => {
      const col = sh(g, 1 + i * 0.06);
      shape(c, () => { c.beginPath(); c.moveTo(0, y - h); c.quadraticCurveTo(w * 0.35, y - h * 0.4, w, y - 2); const n = 5; for (let k = 0; k < n; k++) { const x0 = w - k * 2 * w / n, x1 = x0 - 2 * w / n; c.quadraticCurveTo((x0 + x1) / 2, y + 11, x1, y - 2); } c.quadraticCurveTo(-w * 0.35, y - h * 0.4, 0, y - h); c.closePath(); }, col, () => {
        c.fillStyle = sh(col, 0.8); c.beginPath(); c.moveTo(w * 0.1, y - h); c.quadraticCurveTo(w * 0.1, y - h * 0.3, w * 0.35, y + 12); c.lineTo(w + 6, y + 12); c.lineTo(w, y - h); c.fill();
        if (snow) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-w, y - h - 4); c.lineTo(w, y - h - 4); c.lineTo(w * 0.5, y - h * 0.42); c.quadraticCurveTo(w * 0.3, y - h * 0.2, w * 0.12, y - h * 0.42); c.quadraticCurveTo(-w * 0.1, y - h * 0.16, -w * 0.3, y - h * 0.4); c.lineTo(-w, y - h * 0.3); c.fill(); }
        else { line(c, 3, sh(col, 1.25), [[-w * 0.36, y - h * 0.36], [-w * 0.24, y - h * 0.56], [-w * 0.1, y - h * 0.76]], true); }
      }, [0, y - h / 2, w, h / 2 + 4], { hl: 0, lw: 2.7 });
    });
    return;
  }
  if (kind === 'berry') {
    const g = snow ? '#e2f1ee' : '#46a85c'; puff(c, [[-18, -13, 14], [18, -13, 14], [0, -11, 14], [-9, -26, 14], [10, -26, 14]], g, { light: snow ? '#fff' : undefined });
    if (ready) for (const [x, y] of [[-20, -14], [-10, -26], [2, -14], [12, -28], [19, -13], [-2, -34]]) { for (const [a, b] of [[-2.4, 1.4], [2.4, 1.4], [0, -2.2]]) Ci(c, x + a, y + b, 3.5, '#7a4ae0', 1.4); Ci(c, x - 1.4, y - 3, 1.1, '#fff', 0); }
    return;
  }
  const blossom = kind === 'blossom', big = kind === 'oak';
  trunk(c, big ? 9 : 7.4, big ? 46 : 38, '#a0683e');
  if (big && v === 1) { // some old trees have sleepy faces
    line(c, 1.8, OUT, [[-6, -25], [-4, -22.6], [-2, -25]], true); line(c, 1.8, OUT, [[2, -25], [4, -22.6], [6, -25]], true); line(c, 1.6, OUT, [[-2.6, -17.4], [0, -15], [2.6, -17.4]], true); E(c, -7, -19.6, 2, 1.2, 'rgba(255,110,110,.5)', 0); E(c, 7, -19.6, 2, 1.2, 'rgba(255,110,110,.5)', 0);
  }
  const base = snow ? '#dcefeb' : blossom ? '#ff9ec6' : big ? '#58b850' : '#4fb757';
  const L = big ? [[-28, -60, 23], [28, -60, 23], [0, -52, 24], [-18, -86, 25], [19, -86, 25], [0, -104, 23], [0, -76, 28]] : [[-24, -50, 20], [24, -50, 20], [0, -44, 20], [-15, -72, 22], [16, -72, 22], [0, -86, 20], [0, -62, 24]];
  puff(c, L, base, { lw: 3, light: snow ? '#fff' : sh(base, 1.28), shade: snow ? '#b9d5dc' : blossom ? '#ea74a8' : sh(base, 0.76) });
  if (!snow) { c.lineCap = 'round'; c.lineWidth = 2.2; c.strokeStyle = blossom ? '#ffd0e4' : sh(base, 0.72); for (let i = 0; i < 9; i++) { const x = (hash(i, v + 3) - 0.5) * 62, y = (big ? -78 : -64) + (hash(v + 5, i) - 0.5) * 50; c.beginPath(); c.arc(x, y, 3.8, 0.3, 2.4); c.stroke(); } }
  if (fruit && ready) for (const [fx, fy] of [[-24, -58], [15, -78], [27, -50], [-6, -46], [-4, -92], [-19, -80], [4, -64]]) {
    const fc = fruit === 'apple' ? '#f0463f' : '#ff9a1f';
    line(c, 2, '#7a4a26', [[fx, fy - 6], [fx + 1, fy - 9]]); blob(c, fx, fy, 6.8, 6.6, fc, null, { lw: 2 }); E(c, fx + 4, fy - 7.6, 3.4, 1.8, '#8fe06a', 1.2, -0.5);
  }
}
function drawTree(c, tr, t, ready, snow, windy, shake) {
  const { x, y } = tr, k = windy ? sin(t * 3 + tr.id) * 0.055 + 0.04 : sin(t * 0.9 + tr.id * 1.7) * 0.012, kind = tr.kind || (tr.fruit ? 'fruit' : 'oak');
  const small = kind === 'berry';
  shadow(c, x + (small ? 2 : 8), y + 2, small ? 30 : kind === 'pine' ? 34 : 38, small ? 8 : 12);
  c.save(); c.translate(x, y); c.transform(1, 0, -(k + (shake ? sin(t * 40) * 0.05 * shake : 0)), 1, 0, 0);
  c.drawImage(treeSprite(kind, tr.fruit, ready, snow, tr.id % 4), -TW / 2, -TH + 14, TW, TH); c.restore();
}
function drawBouncer(c, b, sq, t) {
  const { x, y } = b;
  if (b.k === 'shroom') {
    c.save(); c.translate(x, y + 8); c.scale(1 + sq * 0.18, 1 - sq * 0.35 + sin(t * 3 + x) * 0.012); shadow(c, 0, 0, 44, 11);
    shape(c, () => { c.beginPath(); c.moveTo(-17, 1); c.quadraticCurveTo(-11, -12, -13, -26); c.lineTo(13, -26); c.quadraticCurveTo(11, -12, 17, 1); c.quadraticCurveTo(0, 6, -17, 1); c.closePath(); }, '#fff3dd', null, [0, -12, 15, 15], { hl: 0 });
    line(c, 2, OUT, [[-7, -13], [-5, -11], [-3, -13]], true); line(c, 2, OUT, [[3, -13], [5, -11], [7, -13]], true); line(c, 1.8, OUT, [[-2.6, -8], [0, -6], [2.6, -8]], true);
    shape(c, () => { c.beginPath(); c.moveTo(-46, -22); c.bezierCurveTo(-46, -64, 46, -64, 46, -22); c.quadraticCurveTo(0, -8, -46, -22); c.closePath(); }, '#ff5a7a', () => { for (const [a, q, r] of [[-26, -34, 8], [-4, -46, 9], [20, -34, 8.4], [36, -25, 5], [-39, -24, 4]]) E(c, a, q, r, r * 0.76, '#fff', 0); }, [0, -36, 46, 20], { lw: 2.8 }); c.restore(); return;
  }
  shadow(c, x, y + 6, 50, 14); for (const a of [-36, -14, 14, 36]) RR(c, x + a - 2.6, y - 14 + (abs(a) < 20 ? 8 : 0), 5.2, 20, 2, '#8a94a6', 2);
  E(c, x, y - 12, 50, 18, '#4a90f0', 2.6); E(c, x, y - 14, 41, 13.4, '#2f3550', 2); E(c, x, y - 14 + sq * 9, 34 - sq * 6, 10 - sq * 2, '#454d70', 0); star(c, x, y - 14 + sq * 9, 9, '#ffd23f', 0);
  c.beginPath(); c.ellipse(x, y - 12, 45.6, 15.6, 0, 3.5, 4.8); c.lineWidth = 2.4; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.7)'; c.stroke();
}
function boneShape(c, x, y, w, col) { c.beginPath(); for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { c.moveTo(x + a * w + 4.6, y + b * 2.6); c.arc(x + a * w, y + b * 2.6, 4.6, 0, TAU); } c.rect(x - w, y - 4, w * 2, 8); c.fillStyle = OUT; c.fill(); c.beginPath(); for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { c.moveTo(x + a * w + 3, y + b * 2.4); c.arc(x + a * w, y + b * 2.4, 3, 0, TAU); } c.rect(x - w, y - 2.4, w * 2, 4.8); c.fillStyle = col; c.fill(); }
function drawGift(c, x, y, t, i, big) {
  const cols = [['#ff5a6a', '#ffd23f'], ['#4a90f0', '#fff'], ['#6fdc7a', '#ff6fae'], ['#a97cff', '#ffd23f']][i % 4], k = big ? 1.7 : 1, q = abs(sin(t * 3 + i)) * 5, s = 1 + sin(t * 6 + i * 2) * 0.03;
  c.save(); c.translate(x, y); c.scale(k, k); shadow(c, 0, 1, 18 - q, 5.4); c.translate(0, -q); c.scale(1 / s, s); if (big) c.rotate(sin(t * 9) * 0.04);
  RR(c, -15, -25, 30, 26, 4, cols[0], 2.4); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(6, -23, 7.6, 22); RR(c, -4, -25, 8, 26, 0, cols[1], 1.8); RR(c, -18, -34, 36, 11, 4, sh(cols[0], 1.16), 2.4); RR(c, -4.4, -34, 8.8, 11, 0, cols[1], 1.8);
  for (const e of [-1, 1]) { E(c, e * 8, -39, 8, 5, cols[1], 2.1, e * -0.4); E(c, e * 8, -39, 3.4, 1.8, sh(cols[0], 0.8), 0, e * -0.4); } Ci(c, 0, -37, 3.6, cols[1], 2); c.restore();
}
function drawBalloon(c, x, y, col, t, k) { c.save(); c.translate(x, y); c.rotate(sin(t * 1.5 + x * 0.01) * 0.1); c.scale(k || 1, k || 1); c.beginPath(); c.moveTo(0, 21); c.quadraticCurveTo(6 + sin(t * 3) * 4, 36, 0, 50); c.lineWidth = 1.8; c.strokeStyle = OUT; c.stroke(); poly(c, [[-4, 23], [0, 17], [4, 23]], sh(col, 0.8), 2); shape(c, () => { c.beginPath(); c.moveTo(0, 20); c.bezierCurveTo(-25, 6, -20, -23, 0, -23); c.bezierCurveTo(20, -23, 25, 6, 0, 20); c.closePath(); }, col, null, [0, -3, 18, 20]); E(c, -7, -11, 3.4, 6, 'rgba(255,255,255,.75)', 0, 0.5); c.restore(); }
function drawTreat(c, x, y, s) { boneShape(c, x, y - 5, 8 * (s || 1), '#ffdf9a'); }
function drawCoin(c, x, y, r, t) { const k = Math.max(0.16, abs(cos(t * 5))); E(c, x, y, r * k, r, '#ffc21f', 2); if (k > 0.4) { E(c, x, y, r * 0.72 * k, r * 0.72, '#ffdf6a', 0); c.save(); c.translate(x, y); c.scale(k, 1); pawPrint(c, 0, -r * 0.06, r * 0.5, '#d98a10'); c.restore(); } }
function trophy(c, x, y, k, col) { c.save(); c.translate(x, y); c.scale(k, k); col = col || '#ffd23f'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 14, -26, 7, 0, TAU); c.lineWidth = 7.4; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 3.2; c.strokeStyle = col; c.stroke(); } RR(c, -12, -6, 24, 8, 3, '#8a5a36', 2.2); RR(c, -3.4, -15, 6.8, 10, 1, col, 2.1); shape(c, () => { c.beginPath(); c.moveTo(-15, -38); c.lineTo(15, -38); c.quadraticCurveTo(14, -14, 0, -12); c.quadraticCurveTo(-14, -14, -15, -38); c.closePath(); }, col, () => star(c, 0, -26, 7, '#fff', 0), [0, -26, 15, 13]); c.restore(); }
function drawHat(c, id, x, y, t, back) {
  c.save(); c.translate(x, y);
  const S = (path, col, m, b, o) => shape(c, path, col, m, b, o);
  switch (id) {
    case 'party': S(() => { c.beginPath(); c.moveTo(-13, 1); c.lineTo(1, -31); c.lineTo(14, 1); c.quadraticCurveTo(0, 6, -13, 1); c.closePath(); }, '#5ab8ff', () => { for (let i = 0; i < 4; i++) line(c, 4.4, ['#ffd23f', '#ff6fae'][i % 2], [[-16, -2 - i * 8], [16, -9 - i * 8]]); }, [0, -12, 14, 18]); puff(c, [[1, -32, 4.4], [-3, -34, 3.4], [5, -34, 3.4]], '#ff6fae', { hl: 0, lw: 2 }); break;
    case 'flower': for (let i = 0; i < 7; i++) { const a = Math.PI * (1.04 + i / 6 * 0.92); const fx = cos(a) * 21, fy = 10 + sin(a) * 15; E(c, fx + 4, fy + 3, 4, 2.2, '#5fbf5a', 1.4, i); for (let k = 0; k < 5; k++) Ci(c, fx + cos(k * 1.256) * 3.6, fy + sin(k * 1.256) * 3.6, 3.3, ['#ff8fb8', '#ffe14a', '#fff', '#b48cff'][i % 4], 1.3); for (let k = 0; k < 5; k++) Ci(c, fx + cos(k * 1.256) * 2.8, fy + sin(k * 1.256) * 2.8, 2.6, ['#ff8fb8', '#ffe14a', '#fff', '#b48cff'][i % 4], 0); Ci(c, fx, fy, 2.2, '#ffab2e', 0); } break;
    case 'catears': case 'bunny': {
      c.beginPath(); c.ellipse(0, 13, 22.6, 19, 0, Math.PI * 1.1, Math.PI * 1.9); c.lineWidth = 7; c.lineCap = 'round'; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 3; c.strokeStyle = id === 'bunny' ? '#fff' : '#3c3a4a'; c.stroke();
      for (const s of [-1, 1]) { c.save(); if (id === 'bunny') { c.translate(s * 9, -5); c.rotate(s * 0.2 + sin(t * 3) * 0.05); blob(c, 0, -13, 5.6, 15, '#fff', () => E(c, 0, -11, 2.8, 10.6, '#ffb0c8', 0), { hl: 0 }); } else { c.translate(s * 13, -2); c.rotate(s * 0.4); poly(c, [[-8, 2], [0, -16], [8, 2]], '#3c3a4a', 2.4); poly(c, [[-4, 0], [0, -9.6], [4, 0]], '#ff9fc0', 0); } c.restore(); } break;
    }
    case 'santa': S(() => { c.beginPath(); c.moveTo(-19, 2); c.bezierCurveTo(-16, -22, 4, -30, 18, -18); c.quadraticCurveTo(29, -10, 27, 3); c.quadraticCurveTo(20, -8, 18, 2); c.closePath(); }, '#f0463f', null, [0, -8, 22, 15]); puff(c, [[27, 5, 5.4]], '#fff', { hl: 0, shade: '#dfe6f0', lw: 2.2 }); puff(c, [[-18, 2, 5], [-10, -0.4, 5.4], [-1, -1.2, 5.6], [8, -0.8, 5.4], [17, 1.4, 5]], '#fff', { hl: 0, shade: '#dfe6f0', lw: 2.2 }); break;
    case 'cowboy': S(() => { c.beginPath(); c.moveTo(-14, 0); c.bezierCurveTo(-16, -22, -8, -25, 0, -19); c.bezierCurveTo(8, -25, 16, -22, 14, 0); c.closePath(); }, '#b8743c', () => { c.fillStyle = '#ff5a4d'; c.fillRect(-20, -7, 40, 5); }, [0, -10, 15, 13]); S(() => { c.beginPath(); c.moveTo(-35, -8); c.quadraticCurveTo(-24, 0, 0, -3); c.quadraticCurveTo(24, 0, 35, -8); c.quadraticCurveTo(27, 9, 0, 6); c.quadraticCurveTo(-27, 9, -35, -8); c.closePath(); }, '#c98448', null, [0, 0, 34, 8], { hl: 0 }); star(c, 0, -4.4, 4.4, '#ffd23f', 1.4); break;
    case 'froggy': S(() => { c.beginPath(); c.moveTo(-23.6, 11); c.bezierCurveTo(-25, -10, -12, -14, 0, -14); c.bezierCurveTo(12, -14, 25, -10, 23.6, 11); c.quadraticCurveTo(0, -5, -23.6, 11); c.closePath(); }, '#7ed04b', null, [0, -3, 24, 13]); for (const s of [-1, 1]) { Ci(c, s * 11, -14, 7.4, '#7ed04b', 2.3); if (!back) { Ci(c, s * 11 + 0.8, -14, 4.6, '#fff', 1.4); Ci(c, s * 11 + 1.8, -13.6, 2.5, OUT, 0); } } if (!back) line(c, 2, OUT, [[-7, -5], [0, -1.6], [7, -5]], true); break;
    case 'propeller': S(() => { c.beginPath(); c.moveTo(-22, 4); c.bezierCurveTo(-23, -14, -10, -17, 0, -17); c.bezierCurveTo(10, -17, 23, -14, 22, 4); c.quadraticCurveTo(0, -5, -22, 4); c.closePath(); }, '#5ab8ff', () => { poly(c, [[-22, 6], [-8, 2], [0, -18], [-22, -18]], '#ff5a4d', 0); poly(c, [[22, 6], [8, 2], [0, -18], [22, -18]], '#ffd23f', 0); }, [0, -6, 22, 12]); { RR(c, -1.6, -24, 3.2, 8, 1.4, '#8a94a6', 1.6); const q = cos(t * 14) * 15; E(c, q / 2, -25, abs(q) / 2 + 1, 3.4, '#ff5a4d', 2); E(c, -q / 2, -25, abs(q) / 2 + 1, 3.4, '#ffd23f', 2); Ci(c, 0, -25, 2.4, '#fff', 1.6); } break;
    case 'wizard': S(() => { c.beginPath(); c.moveTo(-17, 0); c.quadraticCurveTo(-8, -22, -4, -38); c.quadraticCurveTo(4, -46, 15, -36); c.quadraticCurveTo(7, -36, 9, -24); c.quadraticCurveTo(13, -10, 17, 0); c.closePath(); }, '#7a5ae0', () => { star(c, -3, -13, 4.6, '#ffe14a', 0); star(c, 7, -24, 3.2, '#ffe14a', 0); Ci(c, 7, -8, 2, '#ffe14a', 0); }, [0, -18, 18, 22]); S(() => { c.beginPath(); c.ellipse(0, 1, 31, 7.6, 0, 0, TAU); }, '#6a4ad0', null, [0, 1, 31, 8], { hl: 0 }); RR(c, -16, -7, 32, 6, 3, '#ffd23f', 2); break;
    case 'unihorn': c.save(); c.translate(5, 0); c.rotate(0.14); poly(c, [[-6, 1], [0, -27], [6, 1]], '#ffd23f', 2.4); for (const q of [-5, -11, -17]) line(c, 1.8, '#e8a01a', [[-5 - q * 0.2, q], [5 + q * 0.2, q - 3]]); c.restore(); for (const [s, k] of [[-1, '#ff9ad5'], [1, '#8ad4ff']]) { c.save(); c.translate(s * 16, -1); c.rotate(s * 0.5); poly(c, [[-5, 2], [0, -12], [5, 2]], '#fff', 2.2); poly(c, [[-2.4, 0], [0, -7], [2.4, 0]], k, 0); c.restore(); } twinkle(c, 12, -24, 3 + sin(t * 5) * 2, '#fff'); break;
    case 'crown': S(() => { c.beginPath(); c.moveTo(-17, 2); c.lineTo(-20, -18); c.lineTo(-9.5, -9); c.lineTo(0, -23); c.lineTo(9.5, -9); c.lineTo(20, -18); c.lineTo(17, 2); c.quadraticCurveTo(0, 6, -17, 2); c.closePath(); }, '#ffd23f', null, [0, -7, 18, 12]); for (const [q, w, k] of [[-20, -19, '#5ab8ff'], [0, -24, '#ff5a7a'], [20, -19, '#5ab8ff']]) Ci(c, q, w, 3, k, 1.6); for (const [q, k] of [[-9, '#6fdc7a'], [0, '#ff5a7a'], [9, '#6fdc7a']]) E(c, q, -1, 2.8, 2.8, k, 1.4); twinkle(c, -11, -14, 3 + sin(t * 4) * 2, '#fff'); break;
  }
  c.restore();
}
window.ART = { drawHat, quality: 1, OUT, TAU, hash, drawTree, drawBouncer, drawGift, drawBalloon, drawTreat, drawCoin, trophy, puff, boneShape, RR, RRp, E, Ci, poly, shape, blob, line, star, twinkle, shadow, flower, sh, mix, pawPrint };
})();
// Hats sit on top of the kids' hair. Both use their own scale, so line them up here.
const hatFit={party:[2,6,1.42],flower:[0,12,1.62],catears:[0,12,1.62],bunny:[0,14,1.62],santa:[-1,19,1.55],cowboy:[0,17,1.42],froggy:[0,20,1.62],propeller:[0,21,1.62],wizard:[0,16,1.5],unihorn:[0,8,1.6],crown:[0,12,1.42]};
function drawHat(c,id,t){const f=hatFit[id];if(!f)return;c.save();c.translate(f[0],f[1]);c.scale(f[2],f[2]);ART.drawHat(c,id,0,0,t);c.restore()}
// A hat on its own, for the shop.
function hatPicture(id){
 const a=document.createElement('canvas'),c=a.getContext('2d');a.width=a.height=200;c.lineJoin=c.lineCap='round';c.translate(100,id==='wizard'?146:130);c.scale(2.3,2.3);ART.drawHat(c,id,0,0,1);return a
}
