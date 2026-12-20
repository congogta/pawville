// Pawville art: cozy cartoon drawing for kids, animals, buildings, trees and the ground.
// Everything is drawn with code on a canvas, in world units, with soft outlines and shading.
(function () {
const P = window.PAW;
const OUT = '#3b2a20';
const TAU = Math.PI * 2;

// ---------- colour helpers ----------
function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function hex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function sh(c, f) { const [r, g, b] = rgb(c); return f < 1 ? hex(r * f, g * f, b * f) : hex(r + (255 - r) * (f - 1), g + (255 - g) * (f - 1), b + (255 - b) * (f - 1)); }
function mix(a, b, t) { const A = rgb(a), B = rgb(b); return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
function hash(x, y) { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); }

// ---------- shape helpers (fill + outline) ----------
function fs(c, fill, lw) { c.fillStyle = fill; c.fill(); if (lw !== 0) { c.lineWidth = lw || 2.4; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke(); } }
function E(c, x, y, rx, ry, fill, lw, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); fs(c, fill, lw); }
function Ci(c, x, y, r, fill, lw) { E(c, x, y, r, r, fill, lw); }
function RRp(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function RR(c, x, y, w, h, r, fill, lw) { RRp(c, x, y, w, h, r); fs(c, fill, lw); }
function poly(c, pts, fill, lw) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); fs(c, fill, lw); }
function shadow(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = 'rgba(40,30,20,.18)'; c.fill(); }
function eye(c, x, y, r, col, glow) {
  E(c, x, y, r * 0.9, r * 1.12, glow || col || OUT, 0);
  Ci(c, x - r * 0.3, y - r * 0.45, r * 0.42, '#fff', 0);
  Ci(c, x + r * 0.35, y + r * 0.4, r * 0.18, '#fff', 0);
}
function blush(c, x, y, r) { c.beginPath(); c.ellipse(x, y, r, r * 0.6, 0, 0, TAU); c.fillStyle = 'rgba(255,120,120,.38)'; c.fill(); }
function stroke(c, w, col, fn) { c.beginPath(); fn(); c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = w + 4.4; c.strokeStyle = OUT; c.stroke(); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }

// ================= KIDS (chibi: big head, small body) =================
function drawKid(c, x, y, look, dir, walk, moving, t, o) {
  o = o || {};
  const sw = moving ? Math.sin(walk) : 0;
  let bob = moving ? Math.abs(Math.sin(walk)) * 2.4 : Math.sin(t * 2.2 + x) * 0.8;
  if (o.dance) bob += Math.abs(Math.sin(t * 9)) * 6;
  shadow(c, x, y + 1, 17, 5.5);
  c.save(); c.translate(x, y - bob);
  // legs and shoes
  for (const i of [-1, 1]) {
    const lx = i * 5.5 + sw * i * 2.5 * dir;
    RR(c, lx - 4.5, -15, 9, 12, 3, look.pants, 2.2);
    RR(c, lx - 6 + dir * 1.5, -5, 12, 7, 3.5, '#e2574c', 2.2);
    c.fillStyle = '#fff'; c.fillRect(lx - 5 + dir * 1.5, -0.6, 10, 2);
  }
  // backpack behind
  RR(c, -dir * 15 - 7, -33, 14, 19, 6, '#5aa469', 2.2);
  arm(c, -dir * 12, -30, -sw * 0.6, look);
  // hoodie body
  RR(c, -13, -34, 26, 22, 10, look.shirt, 2.4);
  c.save(); RRp(c, -13, -34, 26, 22, 10); c.clip();
  c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(-13 + (dir > 0 ? 0 : 18), -34, 8, 22);
  c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-13, -34, 26, 4);
  RR(c, -7, -22, 14, 6, 3, sh(look.shirt, 0.85), 0);
  c.restore();
  c.beginPath(); c.moveTo(dir * 6, -34); c.lineTo(dir * 9, -26); c.lineWidth = 2; c.strokeStyle = '#3f8650'; c.stroke();
  if (o.tool && P.TOOLS[o.tool]) net(c, P.TOOLS[o.tool], dir, o.swing || 0, t, o.tool === 'golden');
  arm(c, dir * 12, -30, o.swing > 0 ? 1.2 * dir : sw * 0.6, look);
  // big head
  const hx = dir * 1, hy = -54, R = 21;
  if (look.style === 'long') RR(c, hx - 21, hy - 8, 42, 32, 13, look.hair, 2.4);
  if (look.style !== 'long' && look.style !== 'curly') { Ci(c, hx - R + 0.5, hy + 3, 5, look.skin, 2); Ci(c, hx + R - 0.5, hy + 3, 5, look.skin, 2); }
  Ci(c, hx, hy, R, look.skin, 2.6);
  const fx = hx + dir * 3;
  eye(c, fx - 7, hy + 3, 4.6); eye(c, fx + 7, hy + 3, 4.6);
  blush(c, fx - 12, hy + 10, 4.2); blush(c, fx + 12, hy + 10, 4.2);
  // open smile
  c.beginPath(); c.moveTo(fx - 4, hy + 10); c.quadraticCurveTo(fx, hy + 17, fx + 4, hy + 10); c.closePath(); fs(c, '#7a3a2a', 1.6);
  E(c, fx, hy + 13.5, 2, 1.3, '#ff8fa0', 0);
  hair(c, hx, hy, look, dir, R);
  c.restore();
}
function net(c, tool, dir, swing, t, gold) {
  c.save(); c.translate(dir * 13, -18); c.scale(dir, 1);
  const k = swing > 0 ? Math.sin((1 - swing) * Math.PI) : 0;
  c.rotate(0.5 + k * 1.9);
  RR(c, -2, -36, 4, 40, 2, '#b07848', 2);
  const r = tool.hoop, cy = -36 - r;
  c.save(); c.beginPath(); c.ellipse(0, cy, r, r * 0.85, 0, 0, TAU); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill(); c.clip();
  c.strokeStyle = 'rgba(59,42,32,.35)'; c.lineWidth = 1;
  c.beginPath(); for (let i = -r; i <= r; i += 4.5) { c.moveTo(i, cy - r); c.lineTo(i, cy + r); c.moveTo(-r, cy + i); c.lineTo(r, cy + i); } c.stroke();
  c.restore();
  c.beginPath(); c.ellipse(0, cy, r, r * 0.85, 0, 0, TAU); c.lineWidth = 6.5; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 3.4; c.strokeStyle = tool.rim; c.stroke();
  if (gold) { const s2 = Math.sin(t * 5) * 0.5 + 0.5; c.fillStyle = `rgba(255,255,255,${0.5 + s2 * 0.5})`; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? 1.4 : 4; c.lineTo(r * 0.7 + Math.cos(a) * rr, cy - r * 0.6 + Math.sin(a) * rr); } c.fill(); }
  c.restore();
}
function arm(c, ax, ay, swing, look) {
  c.save(); c.translate(ax, ay); c.rotate(swing);
  RR(c, -4, -2, 8, 12, 4, look.shirt, 2.2);
  Ci(c, 0, 12, 4, look.skin, 2);
  c.restore();
}
function hair(c, x, y, look, dir, R) {
  const h = look.hair, r = R + 1;
  if (look.style === 'cap') {
    c.beginPath(); c.arc(x, y - 3, r, Math.PI * 1.02, -0.02); c.closePath(); fs(c, h, 2.6);
    c.save(); c.beginPath(); c.arc(x, y - 3, r, Math.PI, 0); c.clip(); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x - r, y - r - 3, r, r); c.restore();
    E(c, x + dir * 15, y - 3, 14, 4.5, sh(h, 0.8), 2.2);
    Ci(c, x - dir * 1, y - 13, 6.5, '#fff', 1.8);
    pawPrint(c, x - dir * 1, y - 13, 4.2, h);
    return;
  }
  if (look.style === 'curly') {
    for (let a = Math.PI * 0.92; a <= Math.PI * 2.08; a += 0.28) Ci(c, x + Math.cos(a) * (R - 2), y - 4 + Math.sin(a) * (R - 2), 8, h, 2);
    c.beginPath(); c.arc(x, y - 4, R - 2, Math.PI, 0); c.fillStyle = h; c.fill();
    return;
  }
  c.beginPath();
  c.arc(x, y - 1, r, Math.PI * 1.0, 0);
  const pts = 7;
  for (let i = 0; i <= pts; i++) { const px = x + r - i * (2 * r / pts), py = y - 6 + (i % 2 ? 6 : 0) - (i === 0 || i === pts ? -4 : 0); c.lineTo(px, py); }
  c.closePath(); fs(c, h, 2.6);
  c.beginPath(); c.arc(x - dir * 7, y - 12, 7, Math.PI * 1.1, Math.PI * 1.6); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke();
  if (look.style === 'bun') { Ci(c, x - 13, y - 17, 8, h, 2.4); Ci(c, x + 13, y - 17, 8, h, 2.4); Ci(c, x + 8, y - 20, 3, '#ff8fb1', 1.4); }
}

// ================= ANIMALS =================
// Origin is the point on the ground under the animal; d is 1 (right) or -1 (left).
function drawAnimal(c, x, y, br, d, mv, t, o) {
  o = o || {};
  const sp = br.species, col = br.color, acc = br.accent;
  const eyeGlow = o.nightEyes ? '#ffe84a' : null;
  const run = mv ? Math.sin(t * (o.flee ? 22 : 13)) : 0;
  c.save(); c.translate(x, y);
  const S = o.scale || 1;
  c.scale(S, S);
  if (sp === 'bird') { bird(c, br, d, t, o, eyeGlow); c.restore(); return; }
  shadow(c, 0, 1, sp === 'dog' || sp === 'ferret' ? 19 : sp === 'turtle' ? 17 : 13, 4.5);
  c.scale(d, 1);
  ({ dog, cat, rabbit, guineapig, hamster, ferret, turtle })[sp](c, br, col, acc, run, mv, t, o, eyeGlow);
  c.restore();
}

function headZoom(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); c.translate(-x, -y); }
function collar(c, x, y, col) {
  c.save(); c.translate(x, y); c.rotate(-0.5);
  RR(c, -7, -2.5, 14, 5, 2.5, col, 1.8);
  c.restore();
  Ci(c, x + 1, y + 4.5, 2.8, '#ffc94d', 1.4);
}
function legs(c, xs, len, col, run, w) {
  xs.forEach((lx, i) => { const s = (i % 2 ? -run : run) * 2.5; RR(c, lx - w / 2 + s, -len - 2, w, len + 2, w / 2, i < 2 ? sh(col, 0.82) : col, 2); });
}

function dog(c, br, col, acc, run, mv, t, o, glow) {
  const n = br.name;
  const leg = n === 'Corgi' || n === 'Bulldog' ? 5 : n === 'Greyhound' ? 12 : n === 'Dalmatian' || n === 'Husky' ? 9 : 8;
  const bw = n === 'Greyhound' ? 15 : n === 'Bulldog' ? 15 : n === 'Corgi' ? 16 : 15;
  const bh = n === 'Greyhound' ? 7.5 : n === 'Bulldog' ? 11 : 9.5;
  const by = -leg - bh + 1;
  // tail
  const wag = Math.sin(t * (mv ? 16 : 7)) * 0.5;
  if (n === 'Shiba Inu' || n === 'Husky') { c.save(); c.translate(-bw + 2, by - 3); c.rotate(-0.3 + wag * 0.3); E(c, -4, -7, 6, 8, col, 2.2); E(c, -4, -5, 3, 4.5, acc, 0); c.restore(); }
  else if (n === 'Poodle') { stroke(c, 3, col, () => { c.moveTo(-bw + 2, by - 2); c.lineTo(-bw - 4, by - 10 + wag * 6); }); Ci(c, -bw - 5, by - 13 + wag * 6, 5.5, acc, 2.2); }
  else if (n !== 'Corgi') stroke(c, n === 'Greyhound' ? 2.6 : 3.6, col, () => { c.moveTo(-bw + 3, by - 2); c.quadraticCurveTo(-bw - 8, by - 6 + wag * 4, -bw - 9, by - 14 + wag * 8); });
  legs(c, [-bw + 5, bw - 6, -bw + 9, bw - 2], leg, col, run, n === 'Bulldog' ? 7 : 5.5);
  // body
  E(c, 0, by, bw, bh, col, 2.4);
  c.save(); c.beginPath(); c.ellipse(0, by, bw, bh, 0, 0, TAU); c.clip();
  if (n === 'Dalmatian') [[-8, by - 3], [2, by - 6], [8, by + 1], [-3, by + 3], [-11, by + 2], [11, by - 4]].forEach(([sx, sy], i) => Ci(c, sx, sy, 2 + (i % 2), OUT, 0));
  if (n === 'Corgi' || n === 'Shiba Inu' || n === 'Husky') E(c, 2, by + bh * 0.55, bw * 0.8, bh * 0.55, acc, 0);
  if (n === 'Poodle') for (let i = -2; i <= 2; i++) Ci(c, i * 6, by - bh + 2, 5, sh(col, 1.05), 0);
  c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(-3, by - bh * 0.55, bw * 0.6, bh * 0.25, 0, 0, TAU); c.fill();
  c.restore();
  if (n === 'Corgi') Ci(c, -bw, by - 2, 4, acc, 2);
  // head
  const hr = n === 'Bulldog' ? 11.5 : n === 'Greyhound' ? 9 : 10.5;
  const hx = bw - 2, hy = by - bh - 3;
  headZoom(c, hx - 4, hy + 8, 1.45); if (o.collar) collar(c, hx - 4, hy + 8, o.collar);
  const pointy = n === 'Husky' || n === 'Corgi' || n === 'Shiba Inu';
  const earCol = n === 'Labrador' || n === 'Dalmatian' || n === 'Bulldog' ? sh(col, 0.72) : n === 'Poodle' ? acc : col;
  if (pointy) { poly(c, [[hx - 8, hy - 5], [hx - 6, hy - 18], [hx + 1, hy - 8]], col, 2.2); poly(c, [[hx - 6.5, hy - 7], [hx - 5.5, hy - 14], [hx - 2, hy - 8]], '#f3a7a7', 0); }
  Ci(c, hx, hy, hr, col, 2.4);
  if (n === 'Husky') { c.save(); c.beginPath(); c.arc(hx, hy, hr, 0, TAU); c.clip(); E(c, hx + 3, hy + 5, hr * 0.85, hr * 0.7, acc, 0); poly(c, [[hx - 1, hy - 1], [hx + 3, hy - 9], [hx + 7, hy - 1]], acc, 0); c.restore(); }
  if (n === 'Shiba Inu' || n === 'Corgi') { c.save(); c.beginPath(); c.arc(hx, hy, hr, 0, TAU); c.clip(); E(c, hx + 4, hy + 6, hr * 0.8, hr * 0.5, acc, 0); c.restore(); }
  if (n === 'Poodle') { Ci(c, hx - 1, hy - hr + 1, 6.5, acc, 2.2); }
  if (n === 'Dalmatian') Ci(c, hx - 3, hy - 4, 2.4, OUT, 0);
  // snout
  const snW = n === 'Greyhound' ? 9 : n === 'Bulldog' ? 7 : 7.5;
  E(c, hx + hr - 2, hy + 3.5, snW, n === 'Bulldog' ? 6 : 5, n === 'Husky' || n === 'Shiba Inu' || n === 'Corgi' ? acc : sh(col, 1.12), 2.2);
  E(c, hx + hr - 2 + snW - 2.5, hy + 1.5, 2.8, 2.2, OUT, 0);
  if (mv && o.flee) { E(c, hx + hr + 1, hy + 9, 2.4, 3.2, '#ff8fa0', 1.6); }
  eye(c, hx + 3, hy - 2, 2.4, null, glow);
  blush(c, hx + 1, hy + 4, 2.6);
  if (!pointy) { c.save(); c.translate(hx - 6, hy - 3); c.rotate(0.35); E(c, 0, 5, 4, n === 'Bulldog' ? 4 : 8, earCol, 2.2); c.restore(); }
  c.restore();
}

function cat(c, br, col, acc, run, mv, t, o, glow) {
  const n = br.name, fluffy = n === 'Maine Coon' || n === 'Persian';
  const point = n === 'Siamese' ? acc : col;
  const sway = Math.sin(t * 3) * 3;
  stroke(c, fluffy ? 7 : 4, point, () => { c.moveTo(-12, -14); c.bezierCurveTo(-22, -14, -26, -24 + sway, -19, -32 + sway); });
  legs(c, [-9, 8, -5, 11], 7, col, run, 4.8);
  E(c, 0, -14, 14, fluffy ? 9.5 : 8, col, 2.4);
  c.save(); c.beginPath(); c.ellipse(0, -14, 14, fluffy ? 9.5 : 8, 0, 0, TAU); c.clip();
  if (n === 'Tabby') for (let i = -8; i <= 8; i += 5) { c.beginPath(); c.moveTo(i, -23); c.quadraticCurveTo(i + 2, -16, i - 1, -9); c.lineWidth = 2.4; c.strokeStyle = acc; c.stroke(); }
  if (n === 'Maine Coon' || n === 'Persian') E(c, 4, -8, 9, 4, acc, 0);
  c.restore();
  const hx = 12, hy = -24;
  headZoom(c, hx - 4, hy + 7, 1.45); if (o.collar) collar(c, hx - 4, hy + 7, o.collar);
  // ears
  [[hx - 8, hx - 7, hx - 1], [hx + 1, hx + 6, hx + 8]].forEach(([a, b2, e]) => { poly(c, [[a, hy - 5], [b2, hy - 16], [e, hy - 7]], point, 2.2); poly(c, [[a + 2, hy - 6], [b2, hy - 12], [e - 2, hy - 7]], '#f3a7a7', 0); });
  Ci(c, hx, hy, fluffy ? 10.5 : 9.5, col, 2.4);
  if (n === 'Siamese') E(c, hx + 3, hy + 3, 6, 5, acc, 0);
  if (n === 'Maine Coon') { E(c, hx - 4, hy + 6, 5, 4, acc, 0); E(c, hx + 6, hy + 6, 5, 4, acc, 0); }
  eye(c, hx - 0.5, hy, 2.6, n === 'Black Cat' ? '#9bd36a' : null, glow);
  eye(c, hx + 6, hy, 2.6, n === 'Black Cat' ? '#9bd36a' : null, glow);
  poly(c, [[hx + 3, hy + 4], [hx + 5, hy + 4], [hx + 4, hy + 5.5]], '#f48aa0', 0);
  blush(c, hx - 3, hy + 5, 2.4);
  c.beginPath(); for (const s of [-1, 1]) { c.moveTo(hx + 7, hy + 5 + s); c.lineTo(hx + 16, hy + 4 + s * 3); } c.lineWidth = 1; c.strokeStyle = n === 'Black Cat' ? '#bbb' : 'rgba(59,42,32,.6)'; c.stroke();
  c.restore();
}

function rabbit(c, br, col, acc, run, mv, t, o, glow) {
  const n = br.name, big = n === 'Flemish Giant' ? 1.2 : 1;
  const hop = mv ? Math.abs(Math.sin(t * 9)) * 8 : 0;
  c.translate(0, -hop);
  Ci(c, -12 * big, -10, 5, '#fff', 2);
  E(c, 9, -2, 5, 3, col, 2);
  E(c, 0, -11, 13 * big, 10 * big, col, 2.4);
  if (n === 'Dutch') { c.save(); c.beginPath(); c.ellipse(0, -11, 13, 10, 0, 0, TAU); c.clip(); c.fillStyle = '#fff'; c.fillRect(4, -22, 7, 22); c.restore(); }
  const hx = 11 * big, hy = -21 * big;
  headZoom(c, hx - 3, hy + 6, 1.35); if (o.collar) collar(c, hx - 3, hy + 6, o.collar);
  if (n === 'Lionhead') for (let a = 0; a < TAU; a += 0.6) Ci(c, hx + Math.cos(a) * 9, hy + Math.sin(a) * 9, 5, acc, 2);
  if (n === 'Holland Lop') { c.save(); c.translate(hx - 4, hy); c.rotate(0.3); E(c, 0, 6, 4.5, 10, sh(col, 0.85), 2.2); c.restore(); }
  else for (const ex of [-3, 2]) { E(c, hx + ex, hy - 13, 3.6, 10, n === 'Dutch' ? acc : col, 2.2, ex * 0.04); E(c, hx + ex, hy - 13, 1.6, 7, '#f6b8c4', 0, ex * 0.04); }
  Ci(c, hx, hy, 8.5, n === 'Dutch' ? acc : col, 2.4);
  if (n === 'Dutch') E(c, hx + 3, hy + 4, 5, 4, '#fff', 0);
  eye(c, hx + 2.5, hy - 1, 2.5, null, glow);
  E(c, hx + 8, hy + 2, 1.8, 1.4, '#f48aa0', 0);
  blush(c, hx + 1, hy + 4, 2.4);
  c.restore();
}

function guineapig(c, br, col, acc, run, mv, t, o, glow) {
  const n = br.name, wob = mv ? Math.sin(t * 16) * 1.3 : 0;
  E(c, -8, -1, 3.5, 2.5, '#f2b8a8', 1.6); E(c, 8, -1, 3.5, 2.5, '#f2b8a8', 1.6);
  E(c, 0, -9 + wob, 15, 9.5, col, 2.4);
  c.save(); c.beginPath(); c.ellipse(0, -9 + wob, 15, 9.5, 0, 0, TAU); c.clip();
  if (n === 'Abyssinian') { Ci(c, -5, -12, 6, acc, 0); Ci(c, 6, -4, 5, acc, 0); }
  if (n === 'Peruvian') { for (let i = -14; i <= 14; i += 4) E(c, i, -1, 3, 6, acc, 0); }
  if (n === 'Teddy') E(c, 2, -14, 10, 4, acc, 0);
  c.restore();
  E(c, 6, -18 + wob, 4, 3, '#e8a59a', 2);
  eye(c, 9, -11 + wob, 3.2, null, glow);
  E(c, 14, -8 + wob, 1.6, 1.2, '#c46a6a', 0);
  blush(c, 9, -6 + wob, 2.4);
}

function hamster(c, br, col, acc, run, mv, t, o, glow) {
  const wob = mv ? Math.sin(t * 20) * 1.4 : 0;
  E(c, -5, -1, 3, 2, '#f2b8a8', 1.6); E(c, 5, -1, 3, 2, '#f2b8a8', 1.6);
  Ci(c, -6, -18 + wob, 3.6, sh(col, 0.9), 2); Ci(c, 5, -19 + wob, 3.6, sh(col, 0.9), 2);
  Ci(c, -6, -18 + wob, 1.8, '#f6b8c4', 0); Ci(c, 5, -19 + wob, 1.8, '#f6b8c4', 0);
  E(c, 0, -9 + wob, 12, 10, col, 2.4);
  c.save(); c.beginPath(); c.ellipse(0, -9 + wob, 12, 10, 0, 0, TAU); c.clip();
  E(c, 2, -2 + wob, 9, 6, acc, 0);
  E(c, 8, -7 + wob, 5, 4, acc, 0);
  c.restore();
  eye(c, 2.5, -11 + wob, 2.9, null, glow); eye(c, 9.5, -11 + wob, 2.9, null, glow);
  E(c, 7, -7 + wob, 1.4, 1, '#f48aa0', 0);
  blush(c, 11, -7 + wob, 2.2); blush(c, 0, -7 + wob, 2.2);
}

function ferret(c, br, col, acc, run, mv, t, o, glow) {
  const n = br.name, wig = mv ? Math.sin(t * 17) * 2.5 : 0;
  stroke(c, 4.5, sh(col, 0.85), () => { c.moveTo(-18, -9); c.quadraticCurveTo(-26, -6 + wig, -31, -11); });
  legs(c, [-13, 11, -9, 14], 5, col, run, 4.6);
  RR(c, -20, -16 + wig * 0.3, 38, 11, 5.5, col, 2.4);
  c.save(); RRp(c, -20, -16 + wig * 0.3, 38, 11, 5.5); c.clip(); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-20, -16, 38, 3); c.restore();
  const hx = 19, hy = -15;
  headZoom(c, hx - 4, hy + 5, 1.4); if (o.collar) collar(c, hx - 5, hy + 4, o.collar);
  Ci(c, hx - 4, hy - 6, 3.2, acc, 2);
  E(c, hx, hy, 8.5, 7, acc, 2.4);
  if (n !== 'Albino') { c.save(); c.beginPath(); c.ellipse(hx, hy, 8.5, 7, 0, 0, TAU); c.clip(); E(c, hx + 1, hy - 1, 8, 3, sh(col, 0.75), 0); c.restore(); }
  eye(c, hx + 2.5, hy - 1, 2.2, n === 'Albino' ? '#d04a5a' : null, glow);
  E(c, hx + 8, hy + 1, 1.7, 1.3, '#f48aa0', 0);
  blush(c, hx + 1, hy + 3.5, 2.2);
  c.restore();
}

function turtle(c, br, col, acc, run, mv, t, o, glow) {
  const n = br.name, step = mv ? Math.sin(t * 5) * 2 : 0, skin = n === 'Tortoise' ? '#b8a06a' : '#9bb86a';
  E(c, -10 + step, -2, 4.5, 3.2, skin, 2); E(c, 10 - step, -2, 4.5, 3.2, skin, 2);
  E(c, -16, -5, 3, 2, skin, 1.8);
  const hx = 17 + step * 0.4;
  headZoom(c, hx - 4, -5, 1.4);
  E(c, hx, -8, 6.5, 5.5, skin, 2.2);
  if (n === 'Red-eared Slider') E(c, hx - 2, -6, 2.6, 1.3, acc, 0);
  eye(c, hx + 2, -9.5, 1.8, null, glow);
  blush(c, hx + 1, -5.5, 2);
  c.restore();
  c.beginPath(); c.ellipse(0, -6, 16, n === 'Tortoise' ? 14 : 12, 0, Math.PI, 0); c.closePath(); fs(c, col, 2.4);
  RR(c, -17, -7, 34, 4.5, 2, sh(col, 0.75), 2);
  c.save(); c.beginPath(); c.ellipse(0, -6, 16, n === 'Tortoise' ? 14 : 12, 0, Math.PI, 0); c.clip();
  c.strokeStyle = n === 'Red-eared Slider' ? sh(col, 0.7) : acc; c.lineWidth = 1.6;
  for (const [cx, cy] of [[0, -13], [-9, -9], [9, -9]]) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.lineTo(cx + Math.cos(a) * 4.5, cy + Math.sin(a) * 3.8); } c.closePath(); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(-4, -14, 6, 2.4, -0.3, 0, TAU); c.fill();
  c.restore();
}

function bird(c, br, d, t, o, glow) {
  const n = br.name, col = br.color, acc = br.accent, owl = n === 'Owl';
  const lift = o.perched ? 0 : 26 + Math.sin(t * 3) * 4;
  shadow(c, 0, 1, 9, 3);
  c.translate(0, -lift); c.scale(d, 1);
  const flap = o.perched ? 0.2 : Math.sin(t * 18);
  // tail
  poly(c, [[-8, 0], [-18, 3], [-16, -3]], sh(col, 0.8), 2);
  // back wing
  c.save(); c.translate(-1, -4); c.rotate(-0.5 - flap * 0.6); E(c, -5, 0, 9, 4.5, sh(col, 0.78), 2); c.restore();
  E(c, 0, 0, owl ? 11 : 10, owl ? 10 : 8.5, col, 2.4);
  c.save(); c.beginPath(); c.ellipse(0, 0, owl ? 11 : 10, owl ? 10 : 8.5, 0, 0, TAU); c.clip(); E(c, 3, 4, 7, 5, owl ? acc : sh(col, 1.35), 0); c.restore();
  // head
  const hx = owl ? 3 : 7, hy = owl ? -9 : -7;
  c.save(); c.translate(hx, hy + 3); c.scale(1.35, 1.35); c.translate(-hx, -hy - 3);
  if (n === 'Cockatoo' || n === 'Cockatiel') { poly(c, [[hx - 2, hy - 5], [hx - 6, hy - 16], [hx + 1, hy - 7]], acc, 2); poly(c, [[hx + 1, hy - 6], [hx, hy - 15], [hx + 4, hy - 6]], acc, 2); }
  if (owl) { poly(c, [[hx - 8, hy - 5], [hx - 7, hy - 13], [hx - 2, hy - 7]], col, 2); poly(c, [[hx + 8, hy - 5], [hx + 7, hy - 13], [hx + 2, hy - 7]], col, 2); }
  Ci(c, hx, hy, owl ? 9 : 6.5, n === 'Lovebird' || n === 'Parakeet' ? acc : col, 2.4);
  if (n === 'Cockatiel') Ci(c, hx + 2, hy + 2, 2.2, '#f08a5a', 0);
  if (n === 'Lovebird') Ci(c, hx + 1, hy + 2, 2.6, '#f7a07a', 0);
  if (owl) { Ci(c, hx - 3.5, hy, 4, acc, 0); Ci(c, hx + 3.5, hy, 4, acc, 0); eye(c, hx - 3.5, hy, 2.4, null, glow || '#f5c02a'); eye(c, hx + 3.5, hy, 2.4, null, glow || '#f5c02a'); Ci(c, hx - 3.5, hy, 1.1, OUT, 0); Ci(c, hx + 3.5, hy, 1.1, OUT, 0); poly(c, [[hx - 1.5, hy + 3], [hx + 1.5, hy + 3], [hx, hy + 6]], '#e0a03c', 1.4); }
  else { eye(c, hx + 1.5, hy - 1, 2, null, glow); poly(c, [[hx + 5, hy - 1], [hx + 10, hy + 1], [hx + 5, hy + 3]], '#f5a623', 1.6); blush(c, hx, hy + 3, 1.8); }
  c.restore();
  // front wing
  c.save(); c.translate(-2, -2); c.rotate(-0.2 - flap * 0.9); E(c, -4, 0, 9, 4.5, sh(col, 0.9), 2); c.restore();
  if (o.perched) { E(c, -2, 9, 2, 1.5, '#f5a623', 1.4); E(c, 3, 9, 2, 1.5, '#f5a623', 1.4); }
}

// ================= TREES, BUSHES, DECOR =================
function drawTree(c, tr, t, ready, snow, windy) {
  const sway = windy ? Math.sin(t * 3 + tr.id) * 4 : Math.sin(t * 0.8 + tr.id) * 0.8;
  const x = tr.x, y = tr.y;
  shadow(c, x + 4, y + 2, 30, 9);
  const pine = !tr.fruit && tr.id % 3 === 0;
  RR(c, x - 6, y - 30, 12, 32, 4, '#8a5a36', 2.2);
  c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x + 1, y - 28, 4, 28);
  if (pine) {
    const g = snow ? '#e8f2f0' : '#3d8a55';
    [[0, 34, 30], [-14, 28, 26], [-28, 22, 22]].forEach(([dy, wdt, hgt], i) => poly(c, [[x - wdt + sway * (i * 0.4), y - 26 + dy], [x + sway * (0.5 + i * 0.4), y - 26 + dy - hgt - 10], [x + wdt + sway * (i * 0.4), y - 26 + dy]], i % 2 ? sh(g, 1.08) : g, 2.4));
    return;
  }
  const base = snow ? '#dfeee9' : tr.fruit ? '#4ea65a' : '#5ab463';
  const blobs = [[-16, -46, 20], [16, -46, 20], [0, -62, 24], [-4, -42, 20], [12, -60, 16]];
  c.beginPath(); for (const [bx, by, r] of blobs) { c.moveTo(x + bx + sway + r + 2.4, y + by); c.arc(x + bx + sway, y + by, r + 2.4, 0, TAU); } c.fillStyle = OUT; c.fill();
  for (const [bx, by, r] of blobs) Ci(c, x + bx + sway, y + by, r, base, 0);
  c.fillStyle = snow ? '#fff' : 'rgba(255,255,255,.22)';
  for (const [bx, by, r] of blobs.slice(0, 3)) { c.beginPath(); c.ellipse(x + bx + sway - r * 0.3, y + by - r * 0.45, r * 0.45, r * 0.25, -0.4, 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(0,40,0,.12)'; c.beginPath(); c.ellipse(x + sway + 4, y - 38, 26, 8, 0, 0, TAU); c.fill();
  if (tr.fruit && ready) {
    const fc = tr.fruit === 'apple' ? '#e8453c' : '#ff9a1f';
    [[-18, -54], [12, -66], [20, -44], [-6, -40], [2, -74], [-22, -38]].forEach(([fx, fy]) => {
      Ci(c, x + fx + sway, y + fy, 5.6, fc, 1.8);
      Ci(c, x + fx + sway - 1.8, y + fy - 1.8, 1.6, 'rgba(255,255,255,.7)', 0);
      E(c, x + fx + sway + 2.5, y + fy - 5.5, 2.4, 1.3, '#4ea65a', 0, -0.6);
    });
  }
}
function bush(c, x, y, r, col, flowers) {
  shadow(c, x, y + 2, r * 1.3, r * 0.4);
  const b = [[-r * 0.6, -r * 0.6, r * 0.75], [r * 0.6, -r * 0.6, r * 0.75], [0, -r, r * 0.85]];
  c.beginPath(); for (const [bx, by, rr] of b) { c.moveTo(x + bx + rr + 2.2, y + by); c.arc(x + bx, y + by, rr + 2.2, 0, TAU); } c.fillStyle = OUT; c.fill();
  for (const [bx, by, rr] of b) Ci(c, x + bx, y + by, rr, col, 0);
  c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.ellipse(x - r * 0.3, y - r * 1.3, r * 0.4, r * 0.2, -0.3, 0, TAU); c.fill();
  if (flowers) for (let i = 0; i < 5; i++) { const a = hash(x + i, y) * TAU, d = hash(y, x + i) * r * 0.8; Ci(c, x + Math.cos(a) * d, y - r * 0.8 + Math.sin(a) * d * 0.6, 2.4, flowers, 1); }
}
function drawDecor(c, d, t, snow) {
  const { x, y } = d;
  switch (d.k) {
    case 'bush': bush(c, x, y, d.r || 14, snow ? '#e3efea' : (d.c || '#4f9e57'), snow ? null : d.f); break;
    case 'bench':
      shadow(c, x, y + 2, 32, 6);
      RR(c, x - 28, y - 10, 5, 12, 2, '#5a4636', 2); RR(c, x + 23, y - 10, 5, 12, 2, '#5a4636', 2);
      RR(c, x - 32, y - 16, 64, 8, 3, '#c98a52', 2.2); RR(c, x - 32, y - 30, 64, 8, 3, '#d99a60', 2.2);
      if (snow) RR(c, x - 31, y - 19, 62, 4, 2, '#fff', 0);
      break;
    case 'mailbox':
      RR(c, x - 2.5, y - 22, 5, 22, 2, '#7a5a40', 2);
      RR(c, x - 9, y - 34, 18, 13, 6, d.c || '#e2574c', 2.2);
      RR(c, x + 7, y - 40, 2.5, 10, 1, '#ffc94d', 1.4);
      break;
    case 'hydrant':
      shadow(c, x, y + 1, 8, 3);
      RR(c, x - 6, y - 16, 12, 16, 4, '#e2574c', 2.2); Ci(c, x, y - 18, 6, '#e2574c', 2.2); RR(c, x - 10, y - 11, 20, 5, 2, '#c4443a', 2);
      break;
    case 'rock': E(c, x, y - 5, d.r || 10, (d.r || 10) * 0.7, '#a8a196', 2.2); Ci(c, x - 3, y - 8, 2.5, 'rgba(255,255,255,.35)', 0); break;
    case 'slide':
      shadow(c, x + 10, y + 2, 40, 8);
      RR(c, x - 34, y - 44, 5, 44, 2, '#5a8fd6', 2); RR(c, x - 14, y - 44, 5, 44, 2, '#5a8fd6', 2);
      for (let i = 0; i < 4; i++) RR(c, x - 34, y - 10 - i * 10, 25, 3, 1, '#ffc94d', 1.6);
      RR(c, x - 36, y - 50, 30, 8, 3, '#ff7a59', 2.2);
      poly(c, [[x - 8, y - 48], [x + 34, y - 4], [x + 42, y - 4], [x + 42, y + 2], [x + 30, y + 2], [x - 10, y - 38]], '#ff7a59', 2.2);
      break;
    case 'swings':
      shadow(c, x, y + 2, 44, 8);
      stroke(c, 4, '#5aa469', () => { c.moveTo(x - 40, y); c.lineTo(x - 30, y - 56); c.lineTo(x + 30, y - 56); c.lineTo(x + 40, y); });
      for (const sx of [-14, 14]) { const sw = Math.sin(t * 2 + sx) * 6; c.beginPath(); c.moveTo(x + sx, y - 56); c.lineTo(x + sx + sw, y - 16); c.moveTo(x + sx + 10, y - 56); c.lineTo(x + sx + 10 + sw, y - 16); c.lineWidth = 1.6; c.strokeStyle = OUT; c.stroke(); RR(c, x + sx - 3 + sw, y - 18, 16, 5, 2, '#ffc94d', 1.8); }
      break;
    case 'sandbox':
      RR(c, x - 34, y - 22, 68, 26, 6, '#c98a52', 2.2); RR(c, x - 29, y - 18, 58, 18, 4, snow ? '#f0f4f6' : '#f2d99a', 0);
      Ci(c, x - 10, y - 10, 5, '#ff7a59', 1.6); RR(c, x + 6, y - 14, 10, 7, 2, '#5a8fd6', 1.6);
      break;
    case 'picnic':
      shadow(c, x, y + 2, 34, 7);
      RR(c, x - 30, y - 8, 60, 6, 2, '#b07848', 2); RR(c, x - 30, y - 26, 60, 14, 3, '#c98a52', 2.2);
      c.save(); RRp(c, x - 30, y - 26, 60, 14, 3); c.clip(); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff' : '#e2574c'; c.fillRect(x - 30 + i * 10, y - 26, 10, 14); } c.restore();
      RRp(c, x - 30, y - 26, 60, 14, 3); c.lineWidth = 2.2; c.strokeStyle = OUT; c.stroke();
      break;
    case 'sign':
      RR(c, x - 2.5, y - 30, 5, 30, 2, '#7a5a40', 2);
      RR(c, x - 28, y - 46, 56, 20, 6, '#fff7e8', 2.2);
      c.font = '700 10px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillStyle = OUT; c.fillText(d.text || '', x, y - 32);
      break;
    case 'doghouse':
      shadow(c, x, y + 2, 26, 6);
      RR(c, x - 20, y - 28, 40, 28, 3, '#e2574c', 2.2);
      poly(c, [[x - 26, y - 26], [x, y - 46], [x + 26, y - 26]], '#8a3a2a', 2.2);
      c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x - 8, y - 12); c.arc(x, y - 12, 8, Math.PI, 0); c.lineTo(x + 8, y); c.closePath(); fs(c, '#3b2a20', 0);
      RR(c, x - 10, y - 40, 20, 7, 2, '#fff7e8', 1.6);
      break;
    case 'fence': {
      const n = Math.round(d.w / 18);
      RR(c, x, y - 22, d.w, 5, 2, '#fffaf0', 1.8); RR(c, x, y - 11, d.w, 5, 2, '#fffaf0', 1.8);
      for (let i = 0; i < n; i++) { const px = x + i * d.w / n + 2; c.beginPath(); c.moveTo(px, y); c.lineTo(px, y - 26); c.lineTo(px + 6, y - 32); c.lineTo(px + 12, y - 26); c.lineTo(px + 12, y); c.closePath(); fs(c, '#fffaf0', 2); c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(px + 8, y - 25, 3, 24); }
      if (snow) RR(c, x, y - 34, d.w, 4, 2, '#fff', 0);
      break;
    }
    case 'bowl': E(c, x, y - 3, 13, 6, '#5a8fd6', 2.2); E(c, x, y - 6, 9, 3.5, '#c9884a', 1.4); for (let i = -1; i <= 1; i++) Ci(c, x + i * 4, y - 7, 1.8, '#a86a30', 0); break;
    case 'ball': shadow(c, x, y + 1, 8, 3); Ci(c, x, y - 7, 8, '#ff7a59', 2); c.save(); c.beginPath(); c.arc(x, y - 7, 8, 0, TAU); c.clip(); c.fillStyle = '#fff'; c.fillRect(x - 8, y - 9, 16, 4); c.restore(); Ci(c, x - 3, y - 10, 2, 'rgba(255,255,255,.7)', 0); break;
    case 'flowers':
      for (let i = 0; i < (d.n || 6); i++) { const fx = x + (i - (d.n || 6) / 2) * 9, fy = y - (i % 2) * 4; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - 8); c.lineWidth = 1.6; c.strokeStyle = '#3f8a4a'; c.stroke(); flower(c, fx, fy - 10, ['#ff8fb1', '#ffd84a', '#b48cf0', '#fff'][i % 4]); }
      break;
  }
}
function flower(c, x, y, col) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; Ci(c, x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, 2.2, col, 0); } Ci(c, x, y, 1.6, '#ffc94d', 0); }

function drawLamp(c, x, y, n) {
  shadow(c, x, y + 1, 8, 3);
  RR(c, x - 5, y - 6, 10, 7, 2, '#3f4650', 2);
  RR(c, x - 2.5, y - 62, 5, 58, 2, '#4a525e', 2);
  RR(c, x - 8, y - 78, 16, 18, 5, n > 0.2 ? '#fff1a8' : '#f3efe3', 2.2);
  poly(c, [[x - 11, y - 78], [x, y - 88], [x + 11, y - 78]], '#3f4650', 2);
  if (n > 0.2) { const g = c.createRadialGradient(x, y - 70, 2, x, y - 70, 46); g.addColorStop(0, `rgba(255,230,140,${0.5 * n})`); g.addColorStop(1, 'rgba(255,230,140,0)'); c.fillStyle = g; c.fillRect(x - 46, y - 116, 92, 92); }
}

function drawPoop(c, p, t) {
  shadow(c, p.x, p.y + 2, 10, 3);
  E(c, p.x, p.y - 3, 10, 5.5, '#8a5a2e', 2); E(c, p.x, p.y - 8.5, 7, 4.5, '#9a6634', 2); E(c, p.x + 1, p.y - 13, 4, 3.5, '#a8743c', 2);
  Ci(c, p.x - 3, p.y - 10, 1.4, 'rgba(255,255,255,.5)', 0);
  c.strokeStyle = 'rgba(130,160,80,.65)'; c.lineWidth = 1.6; c.lineCap = 'round';
  for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(p.x + i * 5, p.y - 18); c.quadraticCurveTo(p.x + i * 5 + Math.sin(t * 3 + i) * 3, p.y - 24, p.x + i * 5, p.y - 30); c.stroke(); }
}

// ================= BUILDINGS (pre-rendered sprites) =================
const SPR = 2, PAD = 50, PADT = 70, PADB = 50;
const spriteCache = new Map();
function wallColor(b) { return mix(b.color, '#fff4e0', 0.78); }

function buildingSprite(b) {
  if (spriteCache.has(b)) return spriteCache.get(b);
  const cv = document.createElement('canvas');
  cv.width = (b.w + PAD * 2) * SPR; cv.height = (b.h + PADT + PADB) * SPR;
  const c = cv.getContext('2d');
  c.scale(SPR, SPR); c.translate(PAD, PADT);
  const info = { cv, wins: [], roof: null };
  ({ house: house, home: house, realty: house, apt: apartment, shop: shop, pond: pond })[b.type](c, b, info);
  spriteCache.set(b, info);
  return info;
}
function drawBuildingSprite(c, b) {
  const s = buildingSprite(b);
  c.drawImage(s.cv, b.x - PAD, b.y - PADT, b.w + PAD * 2, b.h + PADT + PADB);
  return s;
}

function windowAt(c, x, y, w, h, shutter, box, info) {
  if (shutter) { RR(c, x - 9, y, 8, h, 2, shutter, 2); RR(c, x + w + 1, y, 8, h, 2, shutter, 2); }
  RR(c, x - 2, y - 2, w + 4, h + 4, 3, '#fffaf0', 2.2);
  const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#bfe6fb'); g.addColorStop(1, '#8cc9ec');
  c.fillStyle = g; c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(x + 3, y + h - 4); c.lineTo(x + w * 0.5, y + 3); c.lineTo(x + w * 0.5 + 5, y + 3); c.lineTo(x + 8, y + h - 4); c.fill();
  c.fillStyle = '#fffaf0'; c.fillRect(x + w / 2 - 1.5, y, 3, h); c.fillRect(x, y + h / 2 - 1.5, w, 3);
  info.wins.push([x, y, w, h]);
  if (box) { RR(c, x - 4, y + h + 2, w + 8, 7, 2, '#b07848', 2); for (let i = 0; i < 4; i++) flower(c, x + 2 + i * (w - 4) / 3, y + h, ['#ff8fb1', '#ffd84a', '#ff7a59', '#b48cf0'][i]); }
}

function house(c, b, info) {
  const w = b.w, h = b.h, wt = Math.round(h * 0.42), roofC = b.type === 'realty' ? '#5a9a62' : b.color;
  // ground shadow
  c.fillStyle = 'rgba(40,30,20,.18)'; RRp(c, 6, 10, w + 6, h + 4, 10); c.fill();
  // chimney
  RR(c, w * 0.7, -34, 24, 44, 3, '#b8644a', 2.4); RR(c, w * 0.7 - 3, -38, 30, 8, 3, '#8a4a3a', 2.2);
  // walls
  const wc = wallColor(b);
  RR(c, 0, wt - 6, w, h - wt + 6, 6, wc, 2.6);
  c.save(); RRp(c, 0, wt - 6, w, h - wt + 6, 6); c.clip();
  c.strokeStyle = sh(wc, 0.92); c.lineWidth = 1.5; for (let yy = wt + 6; yy < h - 10; yy += 11) { c.beginPath(); c.moveTo(0, yy); c.lineTo(w, yy); c.stroke(); }
  c.fillStyle = '#c9bcaa'; c.fillRect(0, h - 10, w, 10); c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(0, wt - 6, w, 10);
  c.restore();
  RRp(c, 0, wt - 6, w, h - wt + 6, 6); c.lineWidth = 2.6; c.strokeStyle = OUT; c.stroke();
  // roof
  const rp = [[-16, wt + 6], [16, -8], [w - 16, -8], [w + 16, wt + 6]];
  poly(c, rp, roofC, 2.8);
  c.save(); c.beginPath(); rp.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip();
  for (let yy = -4, row = 0; yy < wt + 8; yy += 11, row++) {
    c.fillStyle = row % 2 ? sh(roofC, 0.9) : sh(roofC, 0.95);
    for (let xx = -20 + (row % 2) * 9; xx < w + 20; xx += 18) { c.beginPath(); c.arc(xx, yy, 9, 0, Math.PI); c.fill(); }
    c.strokeStyle = sh(roofC, 0.75); c.lineWidth = 1.2; c.beginPath(); c.moveTo(-20, yy); c.lineTo(w + 20, yy); c.stroke();
  }
  c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(0, -8, w, 6);
  c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, wt, w + 20, 6);
  c.restore();
  poly(c, rp, 'rgba(0,0,0,0)', 2.8);
  info.roof = [16, w - 16, -8];
  // round gable window with a paw emblem
  Ci(c, w / 2, wt * 0.48, 17, '#fffaf0', 2.6); Ci(c, w / 2, wt * 0.48, 12, sh(roofC, 1.55), 1.8);
  pawPrint(c, w / 2, wt * 0.48 + 1, 8, sh(roofC, 0.7));
  // windows
  const cols = Math.max(2, Math.floor(w / 80));
  const shutter = sh(roofC, 0.85);
  for (let i = 0; i < cols; i++) {
    const cx = (i + 0.5) * w / cols;
    if (Math.abs(cx - w / 2) < 40) continue;
    windowAt(c, cx - 15, wt + 16, 30, 28, shutter, true, info);
  }
  // door with little roof and steps
  const dx = w / 2 - 17, dy = h - 54;
  RR(c, dx - 8, h - 6, 50, 8, 3, '#c9bcaa', 2); RR(c, dx - 4, h - 2, 42, 7, 3, '#d8cdbd', 2);
  const doorC = b.type === 'home' ? '#e2574c' : ['#4fb3b0', '#e2574c', '#5a8fd6', '#5aa469', '#e0a03c'][(b.name || 'x').length % 5];
  const arch = (px, py, pw, ph) => { c.beginPath(); c.moveTo(px, py + ph); c.lineTo(px, py + pw / 2); c.arc(px + pw / 2, py + pw / 2, pw / 2, Math.PI, 0); c.lineTo(px + pw, py + ph); c.closePath(); };
  arch(dx - 4, dy - 4, 42, 58); fs(c, '#fffaf0', 2.2);
  arch(dx, dy, 34, 51); fs(c, doorC, 2.4);
  Ci(c, dx + 17, dy + 16, 8, '#bfe6fb', 2); c.fillStyle = '#fffaf0'; c.fillRect(dx + 16, dy + 8, 2, 16); c.fillRect(dx + 9, dy + 15, 16, 2);
  RR(c, dx + 6, dy + 30, 22, 15, 3, 'rgba(0,0,0,.1)', 0);
  Ci(c, dx + 27, dy + 33, 2.6, '#ffc94d', 1.6);
  poly(c, [[dx - 10, dy - 2], [w / 2, dy - 18], [dx + 44, dy - 2]], sh(roofC, 0.85), 2.2);
  if (b.type === 'home') {
    // heart sign and a welcome mat
    c.save(); c.translate(w / 2, dy - 30); c.beginPath(); c.moveTo(0, 6); c.bezierCurveTo(-12, -2, -6, -12, 0, -5); c.bezierCurveTo(6, -12, 12, -2, 0, 6); fs(c, '#ff7a59', 2.2); c.restore();
    RR(c, dx - 2, h + 6, 38, 8, 3, '#f2c14e', 2);
  }
  if (b.type === 'realty') {
    RR(c, w / 2 - 56, wt - 30, 112, 26, 8, '#fff7e8', 2.4);
    c.font = '700 15px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#2f6b3c'; c.fillText('HOMES FOR SALE', w / 2, wt - 12);
  }
  // bushes along the front
  bush(c, 14, h + 4, 14, '#4f9e57', '#ff8fb1');
  bush(c, w - 14, h + 4, 14, '#4f9e57', '#ffd84a');
}

function apartment(c, b, info) {
  const w = b.w, h = b.h;
  c.fillStyle = 'rgba(40,30,20,.18)'; RRp(c, 6, 10, w + 6, h + 4, 8); c.fill();
  // walls (brick)
  RR(c, 0, 10, w, h - 10, 6, b.color, 2.6);
  c.save(); RRp(c, 0, 10, w, h - 10, 6); c.clip();
  c.strokeStyle = sh(b.color, 0.88); c.lineWidth = 1;
  for (let yy = 14, r = 0; yy < h; yy += 9, r++) { c.beginPath(); c.moveTo(0, yy); c.lineTo(w, yy); c.stroke(); for (let xx = (r % 2) * 10; xx < w; xx += 20) { c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + 9); c.stroke(); } }
  c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(0, 10, w, 12);
  c.restore();
  // roof top
  RR(c, -6, -4, w + 12, 20, 4, '#9aa0aa', 2.6);
  RR(c, 18, -18, 34, 16, 3, '#c9ced6', 2.2); Ci(c, 35, -10, 5, '#9aa0aa', 1.6);
  RR(c, w - 60, -30, 30, 28, 4, '#b07848', 2.2); RR(c, w - 63, -34, 36, 8, 3, '#8a5a36', 2);
  info.roof = [-6, w + 6, -4];
  // windows with balconies
  const cols = Math.max(2, Math.floor((w - 20) / 62)), rows = Math.max(2, Math.floor((h - 90) / 62));
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
    const cx = 10 + (i + 0.5) * (w - 20) / cols, cy = 34 + r * 62;
    if (r === rows - 1 && Math.abs(cx - w / 2) < 46) continue;
    windowAt(c, cx - 15, cy, 30, 30, null, false, info);
    if ((r + i) % 2 === 0) { RR(c, cx - 22, cy + 26, 44, 6, 2, '#fffaf0', 2); for (let k = 0; k < 6; k++) { c.fillStyle = OUT; c.fillRect(cx - 20 + k * 8, cy + 16, 1.6, 10); } RR(c, cx - 22, cy + 14, 44, 3, 1, '#fffaf0', 1.6); }
    else bush(c, cx + 18, cy + 34, 5, '#4f9e57', '#ff8fb1');
  }
  // entrance
  const ex = w / 2 - 26, ey = h - 58;
  RR(c, ex, ey, 52, 58, 4, '#9fd3ef', 2.4);
  c.fillStyle = '#fffaf0'; c.fillRect(w / 2 - 1.5, ey, 3, 58);
  c.save(); c.beginPath(); c.moveTo(ex - 10, ey - 4); c.lineTo(ex + 62, ey - 4); c.lineTo(ex + 56, ey - 18); c.lineTo(ex - 4, ey - 18); c.closePath(); c.clip();
  for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#fffaf0' : '#ff7a59'; c.fillRect(ex - 10 + i * 8, ey - 18, 8, 14); } c.restore();
  poly(c, [[ex - 10, ey - 4], [ex + 62, ey - 4], [ex + 56, ey - 18], [ex - 4, ey - 18]], 'rgba(0,0,0,0)', 2.2);
  RR(c, ex - 6, h - 4, 64, 8, 3, '#c9bcaa', 2);
  bush(c, 12, h + 4, 13, '#4f9e57', '#ffd84a'); bush(c, w - 12, h + 4, 13, '#4f9e57', '#ff8fb1');
}

function shop(c, b, info) {
  const w = b.w, h = b.h, wt = 40;
  c.fillStyle = 'rgba(40,30,20,.18)'; RRp(c, 6, 10, w + 6, h + 4, 8); c.fill();
  RR(c, 0, wt - 8, w, h - wt + 8, 6, mix(b.color, '#fff4e0', 0.55), 2.6);
  // roof band and sign
  RR(c, -10, -6, w + 20, wt + 4, 8, sh(b.color, 0.8), 2.8);
  c.save(); RRp(c, -10, -6, w + 20, wt + 4, 8); c.clip(); c.fillStyle = 'rgba(255,255,255,.15)'; for (let x = -10; x < w + 20; x += 22) c.fillRect(x, -6, 10, wt + 4); c.restore();
  RR(c, w / 2 - 80, -2, 160, 32, 12, '#fff7e8', 2.6);
  pawPrint(c, w / 2 - 60, 14, 7, '#ff7a59');
  c.font = '700 20px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillStyle = sh(b.color, 0.6); c.fillText('PET SHOP', w / 2 + 10, 21);
  info.roof = [-10, w + 10, -6];
  // awning
  const ay = wt + 4;
  for (let i = 0; i < 10; i++) {
    const x0 = i * w / 10;
    c.beginPath(); c.moveTo(x0, ay); c.lineTo(x0 + w / 10, ay); c.lineTo(x0 + w / 10, ay + 18); c.arc(x0 + w / 20, ay + 18, w / 20, 0, Math.PI); c.closePath();
    c.fillStyle = i % 2 ? '#fffaf0' : '#ff7a59'; c.fill(); c.lineWidth = 2; c.strokeStyle = OUT; c.stroke();
  }
  // display windows
  for (const sx of [18, w - 18 - 90]) {
    RR(c, sx - 3, ay + 38, 96, 70, 6, '#fffaf0', 2.4);
    const g = c.createLinearGradient(sx, ay + 41, sx + 90, ay + 105); g.addColorStop(0, '#c8ecfb'); g.addColorStop(1, '#8cc9ec'); c.fillStyle = g; c.fillRect(sx, ay + 41, 90, 64);
    info.wins.push([sx, ay + 41, 90, 64]);
    pawPrint(c, sx + 45, ay + 70, 12, 'rgba(255,255,255,.75)');
    RR(c, sx + 10, ay + 92, 26, 9, 4, '#ffc94d', 1.6); Ci(c, sx + 70, ay + 94, 7, '#ff7a59', 1.6);
  }
  // door
  const dx = w / 2 - 20;
  RR(c, dx, h - 64, 40, 64, 5, '#9fd3ef', 2.6); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(dx + 6, h - 58, 6, 52);
  Ci(c, dx + 32, h - 32, 2.6, '#ffc94d', 1.6);
  RR(c, dx - 6, h - 2, 52, 8, 3, '#c9bcaa', 2);
  // plants and a chalk board
  for (const px of [dx - 22, dx + 62]) { RR(c, px - 9, h - 18, 18, 18, 4, '#c97a4a', 2.2); bush(c, px, h - 16, 10, '#4f9e57', null); }
  RR(c, w - 40, h - 2, 26, 30, 4, '#3f4650', 2.2);
}
function pawPrint(c, x, y, r, col) { Ci(c, x, y + r * 0.35, r * 0.6, col, 0); for (const [a, d] of [[-2.3, 0.85], [-1.85, 0.95], [-1.3, 0.95], [-0.85, 0.85]]) Ci(c, x + Math.cos(a) * r * d, y + Math.sin(a) * r * d, r * 0.25, col, 0); }

function pond(c, b, info) {
  const cx = b.w / 2, cy = b.h / 2, rx = b.w / 2, ry = b.h / 2;
  E(c, cx, cy + 4, rx + 16, ry + 14, '#d9c08a', 2.4);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; E(c, cx + Math.cos(a) * (rx + 12), cy + 4 + Math.sin(a) * (ry + 10), 7, 5, '#b8b0a2', 1.6); }
  const g = c.createRadialGradient(cx - 30, cy - 20, 10, cx, cy, rx);
  g.addColorStop(0, '#8ad6f5'); g.addColorStop(1, '#3f95cc');
  E(c, cx, cy, rx, ry, g, 2.6);
  for (const [lx, ly] of [[0.25, 0.65], [0.7, 0.3], [0.78, 0.7], [0.35, 0.3]]) { c.beginPath(); c.moveTo(lx * b.w, ly * b.h); c.arc(lx * b.w, ly * b.h, 11, 0.4, TAU - 0.1); c.closePath(); fs(c, '#5aa469', 1.8); }
  flower(c, 0.7 * b.w + 2, 0.3 * b.h - 2, '#ff8fb1');
  for (const [rx2, ry2] of [[-rx * 0.85, ry * 0.3], [rx * 0.82, -ry * 0.4]]) for (let i = 0; i < 4; i++) {
    const x = cx + rx2 + i * 6 - 9, y = cy + ry2;
    c.beginPath(); c.moveTo(x, y + 10); c.lineTo(x + (i - 1.5) * 2, y - 16); c.lineWidth = 2.4; c.strokeStyle = '#3f8a4a'; c.stroke();
    if (i % 2) RR(c, x + (i - 1.5) * 2 - 2.5, y - 24, 5, 12, 2.5, '#8a5a36', 1.4);
  }
}

// ================= GROUND (chunks) =================
const CH = 512;
const chunks = new Map();
let chunkScale = 1;
function groundChunk(ix, iy, snow, scale) {
  if (scale !== chunkScale) { chunks.clear(); chunkScale = scale; }
  const key = ix + ',' + iy + (snow ? 's' : '');
  let ch = chunks.get(key);
  if (ch) { chunks.delete(key); chunks.set(key, ch); return ch; }
  ch = document.createElement('canvas');
  ch.width = ch.height = Math.ceil(CH * scale);
  const c = ch.getContext('2d');
  c.scale(scale, scale); c.translate(-ix * CH, -iy * CH);
  paintGround(c, ix * CH, iy * CH, ix * CH + CH, iy * CH + CH, snow);
  chunks.set(key, ch);
  while (chunks.size > 14) chunks.delete(chunks.keys().next().value);
  return ch;
}
function paintGround(c, x0, y0, x1, y1, snow) {
  const base = snow ? '#eef5f8' : '#8ccc6c';
  c.fillStyle = base; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  // soft colour patches
  for (let gx = Math.floor(x0 / 110) * 110 - 110; gx < x1 + 110; gx += 110) for (let gy = Math.floor(y0 / 110) * 110 - 110; gy < y1 + 110; gy += 110) {
    const h = hash(gx, gy), px = gx + hash(gy, gx) * 110, py = gy + h * 110, r = 50 + h * 60;
    const g = c.createRadialGradient(px, py, 0, px, py, r);
    const col = snow ? (h > 0.5 ? '226,236,241' : '250,253,255') : (h > 0.5 ? '120,188,96' : '160,214,128');
    g.addColorStop(0, `rgba(${col},.55)`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.fillRect(px - r, py - r, r * 2, r * 2);
  }
  // grass blades, clover and flowers
  for (let gx = Math.floor(x0 / 38) * 38; gx < x1; gx += 38) for (let gy = Math.floor(y0 / 38) * 38; gy < y1; gy += 38) {
    const h = hash(gx * 1.3, gy * 0.7), x = gx + hash(gy, gx * 2) * 34, y = gy + h * 34;
    if (h < 0.45) { c.strokeStyle = snow ? '#d3e2e9' : '#6fb257'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x - 5, y - 6); c.moveTo(x, y); c.lineTo(x, y - 8); c.moveTo(x + 3, y); c.lineTo(x + 5, y - 6); c.stroke(); }
    else if (h > 0.9 && !snow) flower(c, x, y, ['#fff', '#ffd84a', '#ff8fb1', '#b48cf0'][Math.floor(hash(x, y) * 4)]);
    else if (h > 0.84 && !snow) { for (let i = 0; i < 3; i++) Ci(c, x + Math.cos(i * 2.1) * 3, y + Math.sin(i * 2.1) * 3, 3, '#79bd5e', 0); }
  }
  // sandy paths (under everything)
  const sand = snow ? '#f4f1ea' : '#ead6a6';
  for (const p of P.PATHS) {
    c.fillStyle = OUT; RRp(c, p[0] - 2, p[1] - 2, p[2] + 4, p[3] + 4, 14); c.fill();
    c.fillStyle = sand; RRp(c, p[0], p[1], p[2], p[3], 12); c.fill();
    for (let i = 0; i < p[2] * p[3] / 500; i++) { const h = hash(p[0] + i, p[1] - i); Ci(c, p[0] + 6 + h * (p[2] - 12), p[1] + 6 + hash(i, p[0]) * (p[3] - 12), 2 + h * 2, snow ? '#e6e2da' : '#d9c08a', 0); }
  }
  // park ring path around the pond
  const pond = P.BUILDINGS.find(b => b.type === 'pond');
  if (pond) {
    const cx = pond.x + pond.w / 2, cy = pond.y + pond.h / 2 + 4;
    c.beginPath(); c.ellipse(cx, cy, pond.w / 2 + 70, pond.h / 2 + 64, 0, 0, TAU); c.lineWidth = 40; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 36; c.strokeStyle = sand; c.stroke();
  }
  // dirt streets with grassy, pebbly edges and paw prints
  const dirt = snow ? '#f3f1ec' : '#f1dba8', edge = snow ? '#e3e0d8' : '#e2c287';
  for (const [x, y, w, h] of P.ROADS) { c.fillStyle = edge; RRp(c, x - 10, y - 10, w + 20, h + 20, 22); c.fill(); }
  for (const [x, y, w, h] of P.ROADS) { c.fillStyle = dirt; RRp(c, x - 4, y - 4, w + 8, h + 8, 18); c.fill(); }
  for (const [x, y, w, h] of P.ROADS) {
    const ax0 = Math.max(x0 - 20, x - 10), ax1 = Math.min(x1 + 20, x + w + 10), ay0 = Math.max(y0 - 20, y - 10), ay1 = Math.min(y1 + 20, y + h + 10);
    // pebbles along the edges
    for (let i = (w > h ? Math.floor(ax0 / 26) * 26 : Math.floor(ay0 / 26) * 26); i < (w > h ? ax1 : ay1); i += 26) {
      for (const side of [0, 1]) {
        const hh = hash(i, side + x + y);
        const px = w > h ? i + hh * 12 : (side ? x + w + 8 : x - 8), py = w > h ? (side ? y + h + 8 : y - 8) : i + hh * 12;
        if (hh > 0.35) E(c, px, py, 4 + hh * 3, 3 + hh * 2, snow ? '#dcd8d0' : '#cfc4b0', 1.3);
      }
    }
    // soft speckles and paw prints
    for (let gx = Math.floor(ax0 / 30) * 30; gx < ax1; gx += 30) for (let gy = Math.floor(ay0 / 30) * 30; gy < ay1; gy += 30) {
      if (gx < x || gx > x + w || gy < y || gy > y + h) continue;
      const hh = hash(gx * 0.7, gy * 1.3);
      if (hh > 0.82) { c.save(); c.translate(gx + hh * 14, gy + hash(gy, gx) * 14); c.rotate(w > h ? 1.57 : 0); pawPrint(c, 0, 0, 6, snow ? 'rgba(160,170,180,.35)' : 'rgba(176,130,70,.35)'); c.restore(); }
      else if (hh < 0.25) { Ci(c, gx + hh * 40, gy + hash(gx, gy) * 26, 1.6 + hh * 4, snow ? 'rgba(200,205,210,.4)' : 'rgba(200,160,100,.35)', 0); }
    }
  }
}

// ================= Yard scene (home panel) =================
function drawYard(c, W, H, home, pets, decor, t, state) {
  const apt = home.kind === 'apartment', f = home.features;
  if (apt) {
    c.fillStyle = '#f6e7cf'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#efd9b8'; for (let x = 0; x < W; x += 40) c.fillRect(x, 0, 20, H * 0.62);
    c.fillStyle = '#c99a6a'; c.fillRect(0, H * 0.62, W, H * 0.38);
    c.strokeStyle = '#b8895a'; c.lineWidth = 1.5; for (let x = 0; x < W; x += 60) { c.beginPath(); c.moveTo(x, H * 0.62); c.lineTo(x - 30, H); c.stroke(); }
    const info = { wins: [] };
    windowAt(c, W * 0.08, H * 0.12, W * 0.22, H * 0.32, '#e0a03c', false, info);
    windowAt(c, W * 0.7, H * 0.12, W * 0.22, H * 0.32, '#e0a03c', false, info);
    E(c, W * 0.5, H * 0.86, W * 0.18, H * 0.07, '#ff9a7a', 2.2);
    RR(c, W * 0.38, H * 0.42, W * 0.24, H * 0.2, 12, '#e2574c', 2.4); RR(c, W * 0.36, H * 0.52, W * 0.28, H * 0.14, 10, '#c4443a', 2.4);
    if (f.includes('balcony')) { RR(c, W * 0.68, H * 0.5, W * 0.26, 6, 2, '#8a5a36', 2); for (let i = 0; i < 7; i++) RR(c, W * 0.69 + i * W * 0.04, H * 0.42, 3, H * 0.08, 1, '#8a5a36', 1.4); bush(c, W * 0.9, H * 0.42, 12, '#4f9e57', '#ff8fb1'); }
    bush(c, W * 0.05, H * 0.64, 14, '#4f9e57', null); RR(c, W * 0.05 - 10, H * 0.62, 20, 16, 4, '#c97a4a', 2);
  } else {
    const sky = c.createLinearGradient(0, 0, 0, H * 0.3); sky.addColorStop(0, '#9fdcf7'); sky.addColorStop(1, '#d6f1fb');
    c.fillStyle = sky; c.fillRect(0, 0, W, H * 0.3);
    c.fillStyle = '#8ccc6c'; c.fillRect(0, H * 0.3, W, H * 0.7);
    for (let i = 0; i < 40; i++) { const x = hash(i, 1) * W, y = H * 0.32 + hash(1, i) * H * 0.66; c.strokeStyle = '#6fb257'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 2, y - 6); c.moveTo(x + 3, y); c.lineTo(x + 4, y - 6); c.stroke(); }
    // fence
    for (let x = 4; x < W; x += 22) { c.beginPath(); c.moveTo(x, H * 0.33); c.lineTo(x, H * 0.16); c.lineTo(x + 8, H * 0.12); c.lineTo(x + 16, H * 0.16); c.lineTo(x + 16, H * 0.33); c.closePath(); fs(c, '#fffaf0', 1.8); }
    RR(c, 0, H * 0.2, W, 5, 2, '#fffaf0', 1.6);
    if (f.includes('barn')) { RR(c, W * 0.3, H * 0.08, W * 0.16, H * 0.26, 3, '#c4443a', 2.4); poly(c, [[W * 0.29, H * 0.1], [W * 0.38, H * 0.0], [W * 0.47, H * 0.1]], '#8a2a1a', 2.4); RR(c, W * 0.35, H * 0.18, W * 0.06, H * 0.16, 2, '#fffaf0', 2); }
    if (f.includes('fountain')) { E(c, W * 0.55, H * 0.46, 34, 12, '#c9c4ba', 2.2); RR(c, W * 0.55 - 5, H * 0.3, 10, H * 0.15, 3, '#c9c4ba', 2); Ci(c, W * 0.55, H * 0.29, 8, '#8ad6f5', 2); }
    if (f.includes('pool')) {
      RR(c, W * 0.62, H * 0.52, W * 0.34, H * 0.4, 22, '#fffaf0', 2.4);
      const g = c.createLinearGradient(0, H * 0.55, 0, H * 0.9); g.addColorStop(0, '#7fd6f7'); g.addColorStop(1, '#3fa6dc');
      RR(c, W * 0.64, H * 0.56, W * 0.3, H * 0.32, 16, g, 2);
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2.5; for (let i = 0; i < 3; i++) { c.beginPath(); for (let x = W * 0.66; x < W * 0.92; x += 8) c.lineTo(x, H * (0.63 + i * 0.08) + Math.sin(x / 10 + t * 2 + i) * 2.5); c.stroke(); }
      E(c, W * 0.7, H * 0.7, 10, 10, '#ff7a59', 2); E(c, W * 0.7, H * 0.7, 5, 5, '#7fd6f7', 0);
    }
    if (f.includes('doghouse')) drawDecor(c, { k: 'doghouse', x: W * 0.12, y: H * 0.6 }, t);
    if (decor.statue) { RR(c, W * 0.47, H * 0.78, 36, 22, 3, '#c9c4ba', 2.2); E(c, W * 0.47 + 18, H * 0.74, 16, 10, '#b8b2a6', 2.2); Ci(c, W * 0.47 + 32, H * 0.66, 9, '#b8b2a6', 2.2); }
  }
  if (decor.lights) { c.beginPath(); for (let x = 0; x <= W; x += 10) c.lineTo(x, 12 + Math.sin(x / W * Math.PI * 4) * 6); c.lineWidth = 1.5; c.strokeStyle = OUT; c.stroke(); for (let i = 0; i < 14; i++) { const x = (i + 0.5) * W / 14; Ci(c, x, 16 + Math.sin(x / W * Math.PI * 4) * 6, 4.5, ['#ffd84a', '#ff7a59', '#7fd6f7', '#9be07a'][i % 4], 1.4); } }
  if (decor.flowers) drawDecor(c, { k: 'flowers', x: W * 0.3, y: H * 0.95, n: 10 }, t);
  if (decor.gnome) { const x = W * 0.06, y = H * 0.95; RR(c, x - 7, y - 14, 14, 14, 4, '#3a7bd5', 2); Ci(c, x, y - 18, 6, '#f1c27d', 2); E(c, x, y - 15, 5, 3, '#fff', 0); poly(c, [[x - 8, y - 20], [x, y - 38], [x + 8, y - 20]], '#e2574c', 2); }
  // pets wander around the yard
  pets.forEach((p, i) => {
    let s = state[p.id];
    if (!s) s = state[p.id] = { x: W * (0.15 + hash(i, 3) * 0.7), y: H * (0.6 + hash(3, i) * 0.32), tx: 0, ty: 0, wait: hash(i, i) * 2, d: 1, mv: false };
    const br = P.BREEDS[p.b];
    if (s.wait > 0) { s.wait -= 1 / 60; s.mv = false; }
    else {
      if (!s.tx) { s.tx = W * (0.08 + Math.random() * 0.84); s.ty = H * (apt ? 0.7 + Math.random() * 0.25 : 0.45 + Math.random() * 0.5); }
      const dx = s.tx - s.x, dy = s.ty - s.y, dd = Math.hypot(dx, dy), v = Math.min(1.4, br.speed / 90);
      if (dd < 2) { s.tx = 0; s.wait = 1 + Math.random() * 3; } else { s.x += dx / dd * v; s.y += dy / dd * v; s.d = dx > 0 ? 1 : -1; s.mv = true; }
    }
  });
  const order = pets.slice().sort((a, b) => state[a.id].y - state[b.id].y);
  for (const p of order) {
    const s = state[p.id], br = P.BREEDS[p.b];
    drawAnimal(c, s.x, s.y, br, s.d, s.mv, t + p.id, { scale: Math.max(1.3, Math.min(1.9, W / 420)), perched: br.species === 'bird' && !s.mv });
    
    c.font = '600 12px Fredoka, sans-serif'; c.textAlign = 'center';
    const tw = c.measureText(p.name).width + 12;
    RR(c, s.x - tw / 2, s.y + 4, tw, 16, 7, p.collar ? '#ffc94d' : 'rgba(255,247,232,.92)', 1.4);
    c.fillStyle = OUT; c.fillText(p.name, s.x, s.y + 16);
  }
}

window.ART = { OUT, drawKid, drawAnimal, drawTree, drawDecor, drawLamp, drawPoop, drawBuildingSprite, buildingSprite, groundChunk, CH, drawYard, RR, RRp, E, Ci, poly, sh, mix, pawPrint };
})();
