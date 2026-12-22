// Pawville pets: every animal, drawn with code. Big heads, big eyes, bouncy walks.
// Each animal is drawn facing right with the origin on the ground under it.
(function () {
const A = window.ART, { OUT, E, Ci, RR, RRp, poly, sh, mix, blob, shape, shadow, line, flower } = A;
const TAU = Math.PI * 2, LW = 2.3;
const sin = Math.sin, cos = Math.cos, abs = Math.abs;

// ---------- faces ----------
// f: { iris, mood, blink, glow }  mood: 'happy' | 'scared' | 'sleep' | undefined
function eyes(c, x, y, gap, r, f) {
  for (const s of [-1, 1]) {
    const ex = x + s * gap, k = s > 0 ? 0.94 : 1, R = r * k;
    if (f.mood === 'happy') { line(c, 2.1, OUT, [[ex - R * 0.85, y + R * 0.3], [ex, y - R * 0.75], [ex + R * 0.85, y + R * 0.3]], true); continue; }
    if (f.mood === 'sleep' || f.blink) { line(c, 2.1, OUT, [[ex - R * 0.85, y], [ex, y + R * 0.7], [ex + R * 0.85, y]], true); continue; }
    if (f.mood === 'scared') { E(c, ex, y, R * 1.02, R * 1.22, '#fff', 1.7); E(c, ex + R * 0.2, y + R * 0.1, R * 0.42, R * 0.55, '#2a1a18', 0); Ci(c, ex, y - R * 0.2, R * 0.2, '#fff', 0); continue; }
    E(c, ex, y, R * 0.92, R * 1.16, f.glow ? '#ffe94a' : '#2a1a18', f.glow ? 1.6 : 0);
    if (f.glow) { E(c, ex + R * 0.1, y, R * 0.3, R * 0.8, '#2a1a18', 0); Ci(c, ex - R * 0.3, y - R * 0.4, R * 0.24, '#fff', 0); continue; }
    if (f.iris) { E(c, ex, y + R * 0.12, R * 0.74, R * 0.92, f.iris, 0); E(c, ex, y, R * 0.46, R * 0.66, '#2a1a18', 0); }
    else E(c, ex, y + R * 0.62, R * 0.56, R * 0.38, 'rgba(190,120,90,.55)', 0);
    Ci(c, ex - R * 0.3, y - R * 0.46, R * 0.4, '#fff', 0); Ci(c, ex + R * 0.34, y + R * 0.36, R * 0.2, '#fff', 0);
  }
}
function cheeks(c, x, y, gap, r) { for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * gap, y, r, r * 0.62, 0, 0, TAU); c.fillStyle = 'rgba(255,96,110,.42)'; c.fill(); } }
// nose with a smile under it. open = 0..1 for an open mouth
function nose(c, x, y, r, col, open) {
  if (open > 0) {
    c.beginPath(); c.moveTo(x - r * 1.5, y + r * 1.3); c.quadraticCurveTo(x, y + r * 1.9, x + r * 1.5, y + r * 1.3); c.quadraticCurveTo(x + r * 1.1, y + r * (2.2 + open * 2.4), x, y + r * (2.3 + open * 2.4)); c.quadraticCurveTo(x - r * 1.1, y + r * (2.2 + open * 2.4), x - r * 1.5, y + r * 1.3); c.closePath();
    c.fillStyle = '#8a2f3a'; c.fill(); c.save(); c.clip(); E(c, x, y + r * (2.4 + open * 2), r * 1.1, r * 1.1, '#ff8fa0', 0); c.restore(); c.lineWidth = 1.6; c.strokeStyle = OUT; c.stroke();
  } else {
    c.beginPath(); c.moveTo(x - r * 1.5, y + r * 1.3); c.quadraticCurveTo(x - r * 0.7, y + r * 2.4, x, y + r * 1.3); c.quadraticCurveTo(x + r * 0.7, y + r * 2.4, x + r * 1.5, y + r * 1.3);
    c.lineWidth = 1.6; c.lineCap = 'round'; c.strokeStyle = OUT; c.stroke();
  }
  c.beginPath(); c.moveTo(x, y + r * 0.6); c.lineTo(x, y + r * 1.4); c.lineWidth = 1.5; c.strokeStyle = OUT; c.stroke();
  E(c, x, y, r * 1.15, r * 0.85, col, col === '#2a1a18' ? 0 : 1.3); E(c, x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.22, 'rgba(255,255,255,.75)', 0);
}
function whiskers(c, x, y, gap, col) { c.lineWidth = 1.1; c.lineCap = 'round'; c.strokeStyle = col || 'rgba(59,42,32,.55)'; c.beginPath(); for (const s of [-1, 1]) for (const k of [-1, 1]) { c.moveTo(x + s * gap, y + k * 1.4); c.lineTo(x + s * (gap + 8), y + k * 3); } c.stroke(); }

// ---------- body parts ----------
const swing = (p, i) => (p.mv ? sin(p.ph + (i === 0 || i === 3 ? 0 : Math.PI)) : 0);
const lift = (p, i) => (p.mv ? Math.max(0, cos(p.ph + (i === 0 || i === 3 ? 0 : Math.PI))) * 3 : 0);
// legs: xs = [far back, far front, near back, near front]
function legs(c, p, xs, len, w, col, sock) {
  xs.forEach((x, i) => {
    const px = x + swing(p, i) * 3.6, up = lift(p, i), k = i < 2 ? sh(col, 0.8) : col, s = sock && (i < 2 ? sh(sock, 0.86) : sock);
    RR(c, px - w / 2, -len - 5 - up, w, len + 5, w * 0.5, k, LW);
    if (s) { c.save(); RRp(c, px - w / 2, -len - 5 - up, w, len + 5, w * 0.5); c.clip(); c.fillStyle = s; c.fillRect(px - w, -5 - up, w * 2, 6); c.restore(); RRp(c, px - w / 2, -len - 5 - up, w, len + 5, w * 0.5); c.lineWidth = LW; c.strokeStyle = OUT; c.stroke(); }
  });
}
function tube(c, w, col, pts) { // outlined curvy tail or neck
  const path = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); if (pts.length === 4) c.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); else c.quadraticCurveTo(...pts[1], ...pts[2]); };
  c.lineCap = 'round'; c.lineJoin = 'round'; path(); c.lineWidth = w + LW * 2; c.strokeStyle = OUT; c.stroke(); path(); c.lineWidth = w; c.strokeStyle = col; c.stroke();
}
function collar(c, x, y, rx, col) {
  c.beginPath(); c.ellipse(x, y, rx, rx * 0.42, 0, 0.1, Math.PI - 0.1); c.lineCap = 'round'; c.lineWidth = 4 + LW * 2 - 0.6; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 4; c.strokeStyle = col; c.stroke();
  Ci(c, x + 1, y + rx * 0.42 + 3, 3.4, '#ffd23f', 1.7); Ci(c, x + 0.2, y + rx * 0.42 + 2, 1, '#fff', 0);
}
function pointEar(c, x, y, s, w, h, col, inner, tilt) {
  c.save(); c.translate(x, y); c.rotate(tilt || 0); c.scale(s, 1);
  const p = (k, o) => { c.beginPath(); c.moveTo(-w * k, 2); c.quadraticCurveTo(-w * 0.55 * k, -h * k + o, 0, -h * k + o); c.quadraticCurveTo(w * 0.85 * k, -h * 0.7 * k + o, w * k, 3); c.closePath(); };
  p(1, 0); c.fillStyle = col; c.fill(); c.lineWidth = LW; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke();
  if (inner) { p(0.56, -0.5); c.fillStyle = inner; c.fill(); }
  c.restore();
}
function flopEar(c, x, y, s, w, h, col, rot) { c.save(); c.translate(x, y); c.rotate(rot * s); blob(c, 0, h * 0.75, w, h, col, null, { hl: 0 }); c.restore(); }
function spots(c, list, col) { for (const [x, y, r, r2] of list) E(c, x, y, r, r2 || r * 0.85, col, 0); }

// ================= DOGS =================
const DOGS = {
  Labrador: { ear: 'flop', leg: 8 }, Bulldog: { ear: 'fold', leg: 5, bw: 16, bh: 11.5 }, Greyhound: { ear: 'back', leg: 14, bw: 15, bh: 8, hr: 12.5 }, Dalmatian: { ear: 'flop', leg: 9 },
  Corgi: { ear: 'big', leg: 4, bw: 17, bh: 10.5 }, Husky: { ear: 'point', leg: 8, iris: '#4fb0f0' }, Poodle: { ear: 'pouf', leg: 9 }, 'Shiba Inu': { ear: 'point', leg: 7 },
};
function dog(c, br, p, o) {
  const n = br.name, D = DOGS[n], col = br.color, acc = br.accent, leg = D.leg, bw = D.bw || 15.5, bh = D.bh || 10.5, by = -leg - bh + 1;
  const wag = sin(p.t * (p.mv ? 15 : 8)), hr = D.hr || 15, hx = 9, hy = by - bh - hr * 0.52 + 2 + p.bob;
  const masked = n === 'Husky' || n === 'Shiba Inu' || n === 'Corgi';
  // tail
  if (n === 'Shiba Inu' || n === 'Husky') { c.save(); c.translate(-bw + 1, by - 5); c.rotate(-0.25 + wag * 0.16); blob(c, -2, -7, 7.5, 9, col, () => E(c, 1, -5, 4.5, 6.5, acc, 0)); c.restore(); }
  else if (n === 'Poodle') { tube(c, 3.4, col, [[-bw + 3, by - 3], [-bw - 3, by - 8], [-bw - 4 + wag * 3, by - 14]]); blob(c, -bw - 4 + wag * 3.4, by - 17, 6.4, 6.4, acc); }
  else if (n === 'Bulldog') tube(c, 3.6, col, [[-bw + 3, by - 4], [-bw - 2, by - 6], [-bw - 3, by - 8 + wag * 1.5]]);
  else if (n === 'Corgi') blob(c, -bw + 0.5, by - 4, 4.6 + abs(wag) * 0.5, 4.6, acc);
  else tube(c, n === 'Greyhound' ? 2.8 : 4.6, n === 'Dalmatian' ? col : col, [[-bw + 3, by - 2], [-bw - 9, by - 4 + wag * 2], [-bw - 8 + wag * 3, by - 15]]);
  legs(c, p, [-bw + 7, bw - 9, -bw + 4, bw - 5], leg, n === 'Bulldog' ? 8 : n === 'Greyhound' ? 5 : 7, col, masked || n === 'Bulldog' ? acc : n === 'Poodle' ? null : sh(col, 1.25));
  if (n === 'Poodle') for (const [i, x] of [[2, -bw + 4], [3, bw - 5]]) blob(c, x + swing(p, i) * 3.6, -5 - lift(p, i), 5, 4, acc, null, { hl: 0 });
  // body
  blob(c, 0, by, bw, bh, col, () => {
    if (masked) E(c, 5, by + bh * 0.75, bw * 0.95, bh * 0.75, acc, 0);
    if (n === 'Bulldog') { E(c, 8, by + 4, 9, 10, acc, 0); }
    if (n === 'Labrador' || n === 'Greyhound') E(c, 6, by + bh * 0.8, bw * 0.7, bh * 0.55, sh(col, 1.3), 0);
    if (n === 'Dalmatian') spots(c, [[-9, by - 4, 2.8], [-2, by - 7, 2.2], [-4, by + 2, 2.6], [3, by - 1, 2], [-12, by + 3, 2], [9, by + 6, 2.2]], acc);
    if (n === 'Poodle') for (let i = -3; i <= 3; i++) for (let j = -1; j < 2; j++) { c.beginPath(); c.arc(i * 6 + (j & 1) * 3, by + j * 6, 3.6, Math.PI, 0); c.lineWidth = 1.2; c.strokeStyle = sh(col, 0.84); c.stroke(); }
  });
  if (o.collar) collar(c, hx - 1, hy + hr * 0.72, hr * 0.62, o.collar);
  // ears behind the head
  const flap = p.mv ? abs(sin(p.ph)) * 0.35 : sin(p.t * 1.3) > 0.96 ? 0.2 : 0;
  if (D.ear === 'point') { pointEar(c, hx - 9, hy - 8, 1, 6.5, 13, col, '#ff9fa8', -0.22 - flap * 0.3); pointEar(c, hx + 9, hy - 8, -1, 6, 13, col, '#ff9fa8', 0.26 + flap * 0.3); }
  if (D.ear === 'big') { pointEar(c, hx - 9, hy - 7, 1, 7.5, 18, col, '#ff9fa8', -0.3 - flap * 0.3); pointEar(c, hx + 10, hy - 7, -1, 7, 18, col, '#ff9fa8', 0.34 + flap * 0.3); }
  if (D.ear === 'back') { flopEar(c, hx - 9, hy - 8, 1, 4, 7, sh(col, 0.82), 0.9 + flap); flopEar(c, hx + 9, hy - 8, -1, 4, 7, sh(col, 0.82), 0.9 + flap); }
  // head
  blob(c, hx, hy, hr, hr * 0.9, col, () => {
    if (n === 'Husky') { E(c, hx + 2, hy + 8, hr * 0.95, hr * 0.66, acc, 0); E(c, hx - 4, hy - 1, 5.4, 6, acc, 0); E(c, hx + 8, hy - 1, 5.2, 6, acc, 0); poly(c, [[hx, hy - 14], [hx + 4, hy - 14], [hx + 3, hy], [hx + 1, hy]], acc, 0); }
    if (n === 'Corgi') { poly(c, [[hx, hy - 15], [hx + 5, hy - 15], [hx + 7, hy + 4], [hx - 2, hy + 4]], acc, 0); E(c, hx + 2.5, hy + 9, 10, 8, acc, 0); }
    if (n === 'Shiba Inu') { E(c, hx - 6, hy + 8, 9, 7, acc, 0); E(c, hx + 10, hy + 8, 8, 7, acc, 0); E(c, hx - 4.5, hy - 7.5, 2.4, 1.6, acc, 0); E(c, hx + 8.5, hy - 7.5, 2.4, 1.6, acc, 0); }
    if (n === 'Dalmatian') spots(c, [[hx - 9, hy - 6, 2.6], [hx + 5, hy - 10, 2], [hx + 12, hy + 3, 1.8]], acc);
    if (n === 'Bulldog') E(c, hx + 9, hy - 4, 8, 11, acc, 0);
    if (n === 'Greyhound') poly(c, [[hx + 1, hy - 12], [hx + 4, hy - 12], [hx + 6, hy + 8], [hx - 1, hy + 8]], acc, 0);
  });
  // muzzle
  const mx = hx + 3, my = hy + 5.5, light = masked ? acc : n === 'Dalmatian' || n === 'Poodle' ? '#ffffff' : sh(col, 1.38);
  const open = p.mood === 'scared' ? 0.5 : p.mv || p.mood === 'happy' || sin(p.t * 0.7 + 1) > 0.2 ? 0.9 : 0;
  if (n === 'Bulldog') { E(c, mx - 4.6, my + 2, 6, 5, '#fffaf2', LW - 0.3); E(c, mx + 4.6, my + 2, 5.8, 5, '#fffaf2', LW - 0.3); poly(c, [[mx - 5, my + 7], [mx - 4, my + 3.6], [mx - 3, my + 7]], '#fff', 1.1); poly(c, [[mx + 3, my + 7], [mx + 4, my + 3.6], [mx + 5, my + 7]], '#fff', 1.1); E(c, mx, my - 1.6, 3.4, 2.5, '#2a1a18', 0); E(c, mx - 1, my - 2.4, 1.2, 0.7, 'rgba(255,255,255,.75)', 0); }
  else { E(c, mx, my + 1.4, n === 'Greyhound' ? 6 : 7.6, n === 'Greyhound' ? 6.4 : 5.6, light, 0); nose(c, mx, my - 1.6, 2.5, '#2a1a18', open); }
  eyes(c, hx + 2.4, hy - 1.6, 6.6, n === 'Greyhound' ? 3.4 : 3.9, { ...p.eye, iris: D.iris });
  cheeks(c, hx + 2.4, hy + 5, 10.6, 2.9);
  if (D.ear === 'flop') { const ec = n === 'Dalmatian' ? acc : sh(col, 0.72); flopEar(c, hx - 11, hy - 9, 1, 4.8, 9, ec, 0.3 + flap); flopEar(c, hx + 13, hy - 9, -1, 4.4, 8.6, ec, 0.3 + flap); }
  if (D.ear === 'fold') { flopEar(c, hx - 11, hy - 10, 1, 4.4, 4, sh(col, 0.78), 0.7); flopEar(c, hx + 11, hy - 10, -1, 4.2, 4, sh(col, 0.78), 0.7); }
  if (D.ear === 'pouf') {
    blob(c, hx - 13, hy + 1, 6, 8.6, acc); blob(c, hx + 15, hy + 1, 5.4, 8.2, acc);
    for (const [x, y, r] of [[-6, -13, 6], [7, -13, 6], [0.5, -17, 7.6]]) blob(c, hx + x, hy + y, r, r * 0.92, acc);
    E(c, hx + 9, hy - 12.5, 3.4, 2.6, '#ff7fb0', 1.6); E(c, hx + 14, hy - 14, 3.4, 2.6, '#ff7fb0', 1.6); Ci(c, hx + 11.4, hy - 13, 1.7, '#ffd23f', 1.3);
  }
}

// ================= CATS =================
const CATS = { Tabby: { iris: '#6cc04a' }, Siamese: { iris: '#5ab8f5' }, 'Black Cat': { iris: '#ffd84a' }, Persian: { iris: '#f5a02a', fluff: 1 }, 'Maine Coon': { iris: '#5ec48a', fluff: 1 } };
function cat(c, br, p, o) {
  const n = br.name, K = CATS[n], col = br.color, acc = br.accent, pt = n === 'Siamese' ? acc : col, by = -15.5, sw = sin(p.t * 2.6) * 4;
  const hx = 8, hy = by - 13.5 + p.bob, fl = K.fluff;
  tube(c, fl ? 9 : 5, pt, [[-10, by + 1], [-22, by + 2], [-28, by - 10 + sw], [-19 + sw * 0.4, by - 19]]);
  if (n === 'Tabby' || n === 'Maine Coon') { c.lineWidth = 2.4; c.strokeStyle = n === 'Tabby' ? acc : sh(col, 0.66); for (const k of [0, 1]) { c.beginPath(); c.moveTo(-26 + k * 3 + sw * 0.2, by - 8 - k * 6); c.lineTo(-20 + k * 3 + sw * 0.2, by - 6 - k * 6); c.stroke(); } }
  legs(c, p, [-7, 5, -10, 9], 7, 6.4, col, n === 'Siamese' ? acc : n === 'Black Cat' ? null : sh(col, 1.4));
  blob(c, 0, by, 14, fl ? 10.4 : 9.4, col, () => {
    if (n === 'Tabby') for (let i = -11; i <= 6; i += 5.4) line(c, 2.6, acc, [[i, by - 11], [i + 2.4, by - 5], [i, by + 1]], true);
    if (n !== 'Black Cat') E(c, 6, by + 6, 9, 7, n === 'Tabby' ? '#ffe9c9' : fl ? acc : sh(col, 1.3), 0);
  });
  if (fl) { for (const [x, y, r] of [[2, 9, 6], [8, 11, 7], [14, 8, 5.4]]) blob(c, x, hy + y, r, r * 0.85, sh(acc, 1.2), null, { hl: 0 }); }
  if (o.collar) collar(c, hx - 1, hy + 9.6, 8.6, o.collar);
  const tw = sin(p.t * 1.7) > 0.95 ? 0.16 : 0;
  pointEar(c, hx - 9.4, hy - 6, 1, 6.6, 14, pt, '#ff9fb0', -0.26 - tw); pointEar(c, hx + 9.4, hy - 6, -1, 6.2, 14, pt, '#ff9fb0', 0.3);
  if (n === 'Maine Coon') { line(c, 2, OUT, [[hx - 12, hy - 18], [hx - 14, hy - 23]]); line(c, 2, OUT, [[hx + 13, hy - 18], [hx + 15, hy - 23]]); }
  if (fl) { blob(c, hx - 13, hy + 4, 5.6, 6, n === 'Persian' ? col : acc, null, { hl: 0 }); blob(c, hx + 14, hy + 4, 5, 6, n === 'Persian' ? col : acc, null, { hl: 0 }); }
  blob(c, hx, hy, 15.6, 13, col, () => {
    if (n === 'Tabby') { for (const s of [-4, 1.6, 7]) line(c, 2.4, acc, [[hx + s, hy - 14], [hx + s, hy - 8]]); line(c, 2, acc, [[hx - 16, hy + 1], [hx - 10.5, hy + 2]]); line(c, 2, acc, [[hx + 16, hy + 1], [hx + 13, hy + 2]]); }
    if (n === 'Siamese') E(c, hx + 2.4, hy + 5, 9, 7.6, acc, 0);
    if (n === 'Maine Coon') { E(c, hx + 2.4, hy + 8, 9, 6, '#fff3dd', 0); for (const s of [-3, 2.4, 8]) line(c, 2.2, sh(col, 0.66), [[hx + s, hy - 14], [hx + s, hy - 8.6]]); }
    if (n === 'Tabby') E(c, hx + 2.4, hy + 8, 7.6, 5, '#ffe9c9', 0);
  });
  eyes(c, hx + 2, hy - 0.4, 6.6, 4.4, { ...p.eye, iris: K.iris });
  nose(c, hx + 2.4, hy + 4.6, 1.8, '#ff8fa8', p.mood === 'happy' ? 0.7 : p.mood === 'scared' ? 0.6 : 0);
  whiskers(c, hx + 2.4, hy + 5.6, 9.4, n === 'Black Cat' ? '#c9c9d6' : null); cheeks(c, hx + 2, hy + 5, 10.4, 2.6);
}

// ================= RABBITS =================
function rabbit(c, br, p, o) {
  const n = br.name, col = br.color, acc = br.accent, k = n === 'Flemish Giant' ? 1.18 : 1, head = n === 'Dutch' ? acc : col;
  c.scale(k, k);
  const by = -11, hx = 7, hy = -25 + p.bob, fl = p.mv ? -0.25 - p.hop * 0.05 : sin(p.t * 1.9) > 0.93 ? 0.2 : 0;
  blob(c, -13, -11, 5.4, 5.2, '#ffffff'); // tail
  RR(c, 5 + (p.mv ? 2 : 0), -6, 7, 7, 3.4, n === 'Dutch' ? '#fff' : sh(col, 0.86), LW);
  blob(c, 0, by, 13, 10.6, n === 'Dutch' ? acc : col, () => { if (n === 'Dutch') { c.fillStyle = '#fff'; c.fillRect(0, -24, 26, 30); } else E(c, 7, by + 5, 7, 8, sh(col, 1.4), 0); });
  E(c, -5, -1.6, 7.6, 3.6, n === 'Dutch' ? '#fff' : col, LW); RR(c, 9, -7, 7, 8, 3.5, n === 'Dutch' ? '#fff' : sh(col, 1.15), LW);
  if (o.collar) collar(c, hx, hy + 9.4, 8, o.collar);
  if (n === 'Lionhead') for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; blob(c, hx + cos(a) * 13.4, hy + sin(a) * 11.4, 6, 5.6, acc, null, { hl: 0 }); }
  if (n !== 'Holland Lop') for (const s of [-1, 1]) {
    c.save(); c.translate(hx + s * 5, hy - 9); c.rotate(s * 0.14 + fl * (s < 0 ? 1.4 : 0.9)); blob(c, 0, -10.5, 4.9, 13, head, () => E(c, 0.6, -9.5, 2.5, 9, '#ffb0c0', 0), { hl: 0 }); c.restore();
  }
  blob(c, hx, hy, 14, 12.2, head, () => { if (n === 'Dutch') { poly(c, [[hx, hy - 14], [hx + 5, hy - 14], [hx + 8, hy + 3], [hx - 3, hy + 3]], '#fff', 0); E(c, hx + 2.4, hy + 8, 9.6, 7.6, '#fff', 0); } else E(c, hx + 2.4, hy + 8, 7.6, 5.6, sh(col, 1.45), 0); });
  if (n === 'Holland Lop') { flopEar(c, hx - 11, hy - 8, 1, 5.2, 10.6, sh(col, 0.8), 0.22 - fl); flopEar(c, hx + 13, hy - 8, -1, 5, 10.4, sh(col, 0.8), 0.2 - fl); }
  RR(c, hx + 0.7, hy + 8.2, 3.6, 3.8, 1, '#fff', 1.2);
  eyes(c, hx + 2, hy - 0.6, 6.4, 4, p.eye); nose(c, hx + 2.4, hy + 4.4, 1.7, '#ff8fa8', 0); cheeks(c, hx + 2, hy + 4.6, 9.8, 2.7);
}

// ================= GUINEA PIGS AND HAMSTERS =================
function guineapig(c, br, p, o) {
  const n = br.name, col = br.color, acc = br.accent, y = -11.5 + p.bob * 0.5;
  for (const x of [-9, -1, 8]) E(c, x + swing(p, x > 0 ? 3 : 2) * 2, -1.4, 4.2, 2.7, '#ffb8a8', 1.9);
  if (n === 'Peruvian') { for (let i = -15; i <= 5; i += 5) blob(c, i, -3.6, 4.4, 5.2, acc, null, { hl: 0 }); }
  E(c, -3.6, y - 10, 5, 4, sh(col, 0.72), LW, -0.4);
  blob(c, 0, y, 17.6, 11.4, col, () => {
    if (n === 'Abyssinian') { E(c, -9, y - 3, 8, 9, acc, 0); E(c, 10, y - 8, 5, 10, acc, 0); for (const [x, yy] of [[-9, y - 2], [-1, y + 4]]) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.moveTo(x, yy); c.lineTo(x + cos(a) * 4, yy + sin(a) * 3.4); } c.lineWidth = 1.3; c.strokeStyle = 'rgba(80,40,20,.35)'; c.stroke(); } }
    if (n === 'Peruvian') { poly(c, [[4, y - 12], [12, y - 12], [11, y + 2], [7, y + 2]], '#fff8e6', 0); for (let i = -15; i < 4; i += 4) line(c, 1.6, acc, [[i + 2, y - 9], [i, y], [i + 1, y + 10]], true); }
    if (n === 'Teddy') { E(c, 9, y + 5, 9, 7, acc, 0); for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(-14 + (i % 5) * 5, y - 5 + (i > 4 ? 6 : 0), 2.4, Math.PI, 0); c.lineWidth = 1.2; c.strokeStyle = 'rgba(60,30,15,.3)'; c.stroke(); } }
  });
  E(c, 13, y - 9, 4, 3.6, sh(col, 0.72), LW, 0.5); E(c, 13, y - 8.6, 2, 1.8, '#ffb0b8', 0);
  if (n === 'Abyssinian') poly(c, [[3, y - 10], [4, y - 17], [7, y - 12], [10, y - 17], [11, y - 9]], acc, 1.9);
  if (o.collar) { E(c, -2, y - 12, 3.6, 2.6, o.collar, 1.6); E(c, 4, y - 12.6, 3.6, 2.6, o.collar, 1.6); Ci(c, 1, y - 12, 1.8, '#ffd23f', 1.3); }
  eyes(c, 8, y - 1.4, 5, 3.5, p.eye); RR(c, 7.6, y + 5.8, 3.4, 3, 0.9, '#fff', 1.1); nose(c, 9.2, y + 2.8, 1.5, '#ff8fa0', 0); cheeks(c, 8.6, y + 3, 7.6, 2.4);
}
function hamster(c, br, p, o) {
  const col = br.color, acc = br.accent, y = -13 + p.bob * 0.6, chew = p.mv ? 0 : sin(p.t * 14) * 0.5;
  for (const x of [-6, 7]) E(c, x + swing(p, x > 0 ? 3 : 2) * 2.4, -1.4, 4.4, 2.6, '#ffb8a8', 1.9);
  for (const s of [-1, 1]) { Ci(c, 2 + s * 9.4, y - 10.4, 4.6, sh(col, 0.9), LW); Ci(c, 2 + s * 9.2, y - 10, 2.3, '#ffa8b8', 0); }
  blob(c, 1, y, 14.6, 13, col, () => { E(c, 4, y + 9, 11, 10, acc, 0); E(c, -7, y + 4, 6, 5, acc, 0); E(c, 13.4, y + 4, 5, 5, acc, 0); poly(c, [[1, y - 14], [6, y - 14], [4.6, y - 3], [2.6, y - 3]], br.name === 'Syrian' ? acc : sh(col, 0.7), 0); });
  eyes(c, 3.6, y - 2, 5.6, 3.9, p.eye); nose(c, 3.8, y + 2.6, 1.5, '#ff8fa0', 0); cheeks(c, 3.6, y + 3.4 + chew, 8.8, 3);
  if (!p.mv && !p.mood) { c.save(); c.translate(4, y + 9); c.rotate(0.1); E(c, 0, 0, 3, 4, '#e8a84a', 1.7); line(c, 1, '#8a5a20', [[0, -3], [0, 3]]); c.restore(); }
  E(c, -0.8, y + 9, 2.7, 2.3, '#ffb8a8', 1.6); E(c, 8.4, y + 9, 2.7, 2.3, '#ffb8a8', 1.6);
  if (o.collar) { E(c, 6.8, y - 12.6, 3.4, 2.5, o.collar, 1.6); E(c, 12, y - 12, 3.4, 2.5, o.collar, 1.6); Ci(c, 9.4, y - 12, 1.7, '#ffd23f', 1.3); }
}

// ================= FERRETS =================
function ferret(c, br, p, o) {
  const n = br.name, col = br.color, acc = br.accent, w = p.mv ? sin(p.ph) * 5 : sin(p.t * 2) * 0.8, alb = n === 'Albino';
  tube(c, 6, alb ? col : sh(col, 0.76), [[-17, -9], [-28, -6 + w], [-33, -14 - w]]);
  legs(c, p, [-15, 6, -18, 10], 4, 6, alb ? col : sh(col, 0.76));
  const body = () => { c.beginPath(); c.moveTo(-20, -4); c.quadraticCurveTo(-24, -17, -12, -17 - w * 0.4); c.quadraticCurveTo(-3, -19 - w, 8, -18); c.quadraticCurveTo(19, -16, 15, -5); c.quadraticCurveTo(0, -1 - w * 0.4, -20, -4); c.closePath(); };
  shape(c, body, col, () => E(c, 0, -2, 18, 5, acc, 0), [-3, -11, 21, 9]);
  const hx = 14, hy = -23 + p.bob;
  if (o.collar) collar(c, hx - 1, hy + 8.4, 7.6, o.collar);
  for (const s of [-1, 1]) { Ci(c, hx + s * 9, hy - 8, 4.2, alb ? '#fff' : sh(col, 0.9), LW); Ci(c, hx + s * 9, hy - 7.6, 2, '#ffb0b8', 0); }
  blob(c, hx, hy, 13, 11, acc, () => { if (!alb) { E(c, hx + 2, hy - 0.6, 13, 4.8, sh(col, 0.74), 0); E(c, hx, hy - 11, 10, 6, col, 0); } });
  eyes(c, hx + 2, hy - 0.4, 5.8, 3.5, { ...p.eye, iris: alb ? '#f05a6a' : null }); nose(c, hx + 2.4, hy + 4.4, 1.8, '#ff8fa0', p.mood === 'happy' || p.mv ? 0.7 : 0); cheeks(c, hx + 2, hy + 5, 8.8, 2.4); whiskers(c, hx + 2.4, hy + 5, 8);
}

// ================= TURTLES =================
function turtle(c, br, p, o) {
  const n = br.name, col = br.color, acc = br.accent, tort = n === 'Tortoise', skin = tort ? '#d9bd7c' : '#a4d66a', st = p.mv ? sin(p.ph * 0.4) * 2.6 : 0, hide = p.mood === 'scared' ? 5 : 0;
  for (const [x, s] of [[-11, 1], [9, -1]]) RR(c, x - 4.4 + st * s, -7, 8.8, 8, 4, skin, LW);
  poly(c, [[-17, -7], [-24, -4], [-16, -3]], skin, LW - 0.3);
  const hx = 19 - hide, hy = -15 + sin(p.t * 1.6) * 0.8 + hide * 0.5;
  tube(c, 7, skin, [[10, -7], [15, -7], [hx - 2, hy + 3]]);
  blob(c, hx, hy, 11, 10, skin, () => { if (n === 'Red-eared Slider') E(c, hx - 8, hy + 1, 4, 2.2, acc, 0); if (tort) spots(c, [[hx - 6, hy - 6, 2], [hx + 1, hy - 8, 1.6]], sh(skin, 0.82)); });
  eyes(c, hx + 2.4, hy - 1.6, 4.4, 3.2, p.eye); cheeks(c, hx + 2.4, hy + 2.8, 6.8, 2.1); line(c, 1.7, OUT, [[hx - 1, hy + 3.6], [hx + 2.6, hy + 6.2], [hx + 6, hy + 3.6]], true);
  const H = tort ? 20 : 17, dome = () => { c.beginPath(); c.moveTo(-18, -6); c.bezierCurveTo(-18, -6 - H * 1.3, 14, -6 - H * 1.3, 14, -6); c.closePath(); };
  shape(c, dome, col, () => {
    for (const [x, y, r] of [[-2, -15 - (tort ? 2 : 0), 6], [-12, -10, 5], [8, -10, 5]]) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.lineTo(x + cos(a) * r, y + sin(a) * r * 0.86); } c.closePath(); c.fillStyle = n === 'Red-eared Slider' ? sh(col, 1.28) : acc; c.fill(); c.lineWidth = 1.7; c.strokeStyle = sh(col, 0.62); c.stroke(); }
  }, [-2, -14, 17, 12]);
  RR(c, -20, -8.4, 36, 5.4, 2.7, tort ? '#e8cf94' : '#f3e2a0', LW);
  if (o.collar) { E(c, -5, -6 - H * 0.98, 4, 3, o.collar, 1.6); E(c, 2, -6 - H * 0.98, 4, 3, o.collar, 1.6); Ci(c, -1.5, -6 - H * 0.98, 1.9, '#ffd23f', 1.3); }
}

// ================= BIRDS =================
function bird(c, br, p, o) {
  const n = br.name, col = br.color, acc = br.accent, owl = n === 'Owl', fly = !o.perched;
  c.translate(0, -(fly ? 30 + sin(p.t * 3) * 4 : 6));
  const flap = fly ? sin(p.t * 17) : 0.75 + sin(p.t * 2) * 0.03, R = owl ? 14 : 12;
  if (!fly) for (const x of [-3, 4]) { line(c, 2, '#f59a2a', [[x, 9], [x, 13]]); line(c, 2, '#f59a2a', [[x - 2.4, 13.4], [x + 2.8, 13.4]]); }
  poly(c, [[-9, 1], [-23, 5], [-24, 0], [-21, -4], [-9, -5]], sh(col, 0.78), LW);
  const wing = (x, k, dark) => { c.save(); c.translate(fly ? x : x + 1, fly ? -3 : 1); if (!fly) c.scale(0.7, 0.8); c.rotate(-0.15 - flap * 0.75); c.beginPath(); c.moveTo(2, -3); c.bezierCurveTo(-7, -9 * k, -19, -6 * k, -20, 1); c.quadraticCurveTo(-16, 1, -16, 4); c.quadraticCurveTo(-12, 3, -11, 6); c.quadraticCurveTo(-3, 6, 3, 3); c.closePath(); c.fillStyle = dark; c.fill(); c.lineWidth = LW; c.lineJoin = 'round'; c.strokeStyle = OUT; c.stroke(); line(c, 1.6, sh(col, 0.62), [[-13, -2], [-7, 0]]); c.restore(); };
  if (fly) wing(4, 1, sh(col, 0.7));
  const face = n === 'Parakeet' || n === 'Lovebird' ? acc : col;
  if (n === 'Cockatoo' || n === 'Cockatiel') for (const [a, l] of [[-0.75, 12], [-0.35, 15], [0.02, 13]]) { c.save(); c.translate(3, -R - 1); c.rotate(a); E(c, 0, -l * 0.42, 3.2, l * 0.62, acc, LW - 0.2); c.restore(); }
  if (owl) { pointEar(c, -4, -R + 1, 1, 5, 9, sh(col, 0.85), null, -0.4); pointEar(c, 10, -R + 1, -1, 5, 9, sh(col, 0.85), null, 0.4); }
  blob(c, 2, -3, R, R * 0.98, face, () => {
    if (!owl) { E(c, 1, 9, R * 1.3, R * 0.74, col, 0); if (n === 'Cockatiel' || n === 'Cockatoo') E(c, 5, 7, 8, 5, sh(col, 1.3), 0); else E(c, 6, 8, 7, 5, sh(col, 1.35), 0); }
    else { E(c, 3, 7, 10, 7, acc, 0); for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-3 + (i % 3) * 5, 4 + (i > 2 ? 4 : 0), 1.8, 0, Math.PI); c.lineWidth = 1.3; c.strokeStyle = sh(col, 0.8); c.stroke(); } }
  });
  if (n === 'Cockatiel') { Ci(c, -2.5, 0.6, 3, '#ff8a4a', 0); Ci(c, 11, 0.6, 2.8, '#ff8a4a', 0); }
  if (owl) { Ci(c, -1.6, -5, 6, acc, 1.6); Ci(c, 8.4, -5, 5.8, acc, 1.6); eyes(c, 3.4, -5, 5, 4.4, { ...p.eye, iris: '#ffb52a' }); poly(c, [[1.4, -2], [5.4, -2], [3.4, 3]], '#ffb03a', 1.6); }
  else {
    eyes(c, 3.6, -5, 5.2, 3.6, p.eye); cheeks(c, 3.6, -0.4, 7.8, 2.2);
    const chirp = p.mood === 'happy' || sin(p.t * 1.1) > 0.7 ? 1.6 : 0;
    if (chirp) poly(c, [[1, -0.6], [6.6, -0.6], [3.8, 4.4]], '#d9782a', 1.5);
    poly(c, [[0.4, -1.4], [7.4, -1.4], [3.9, 2.8 - chirp]], '#ffb03a', 1.7);
  }
  wing(-3, 1.05, sh(col, 0.88));
  if (o.collar) { c.save(); c.translate(3, 6.4); poly(c, [[-5, -2.6], [0, 0], [-5, 2.6]], o.collar, 1.5); poly(c, [[5, -2.6], [0, 0], [5, 2.6]], o.collar, 1.5); Ci(c, 0, 0, 1.6, '#ffd23f', 1.2); c.restore(); }
}

// ================= WILD AND WEATHER FRIENDS =================
function frog(c, br, p, o) {
  const col = br.color, acc = br.accent, straw = br.name === 'Strawberry Frog', y = -10, puff = p.mv ? 0 : Math.max(0, sin(p.t * 3)) * 2;
  for (const s of [-1, 1]) { E(c, s * 12, -4, 6.6, 5, straw ? acc : sh(col, 0.86), LW); for (const k of [-3, 0, 3]) Ci(c, s * 15 + k, -0.4, 1.9, straw ? acc : '#ffb03a', 1.3); }
  blob(c, 0, y, 14.6, 10.6, col, () => { E(c, 1.6, y + 7, 11, 8, acc === '#4a78e0' ? '#ffd8b0' : acc, 0); spots(c, [[-9, y - 3, 1.8], [-6, y - 7, 1.4], [10, y - 5, 1.6]], sh(col, 0.72)); });
  E(c, 2, y + 6, 5 + puff, 2.6 + puff, '#fffbe0', puff > 0.4 ? 1.6 : 0);
  for (const s of [-1, 1]) Ci(c, 1.6 + s * 7.4, y - 11, 6, col, LW);
  eyes(c, 1.8, y - 11, 7.4, 4, p.eye);
  line(c, 2, OUT, [[-7, y - 1], [1.8, y + 5], [10.6, y - 1]], true); cheeks(c, 1.8, y - 0.4, 10.6, 2.6);
  for (const s of [-1, 1]) { RR(c, 1 + s * 6.4 - 2.4, y + 4, 5, 7.4, 2.4, straw ? acc : col, LW - 0.2); }
  if (o.collar) { E(c, -2.4, y - 15.4, 3.4, 2.4, o.collar, 1.5); E(c, 5.4, y - 15.4, 3.4, 2.4, o.collar, 1.5); Ci(c, 1.5, y - 15.4, 1.7, '#ffd23f', 1.2); }
}
function axolotl(c, br, p, o) {
  const col = br.color, acc = br.accent, w = sin(p.t * 6) * 3, hx = 8, hy = -17 + p.bob;
  tube(c, 8, col, [[-6, -8], [-18, -6], [-27, -9 + w]]); poly(c, [[-14, -11], [-28, -18 + w], [-32, -8 + w], [-22, -8 + w]], sh(col, 1.3), LW - 0.3);
  legs(c, p, [-7, 4, -10, 9], 3, 6, col);
  blob(c, -1, -9.6, 13, 7.6, col, () => E(c, 2, -4, 11, 4, sh(col, 1.4), 0));
  for (const s of [-1, 1]) for (const [a, l] of [[-0.75, 11], [-0.15, 12], [0.42, 10]]) { c.save(); c.translate(hx + s * 11, hy - 2); c.scale(s, 1); c.rotate(a + sin(p.t * 3 + a) * 0.1); c.beginPath(); c.moveTo(0, -2.6); c.quadraticCurveTo(l * 0.7, -5.4, l, 0); c.quadraticCurveTo(l * 0.7, 4.4, 0, 2.6); c.closePath(); c.fillStyle = acc; c.fill(); c.lineWidth = LW - 0.4; c.strokeStyle = OUT; c.stroke(); c.restore(); }
  blob(c, hx, hy, 15, 11.4, col, () => spots(c, [[hx - 8, hy - 6, 1.6], [hx - 4, hy - 8, 1.2], [hx + 9, hy - 6, 1.4]], acc));
  eyes(c, hx + 1.6, hy - 0.6, 7.6, 3.2, p.eye); line(c, 1.9, OUT, [[hx - 4, hy + 3], [hx + 1.8, hy + 7], [hx + 7.6, hy + 3]], true); cheeks(c, hx + 1.6, hy + 3.4, 10.4, 2.8);
  if (o.collar) { E(c, hx - 2, hy - 11.6, 3.6, 2.6, o.collar, 1.5); E(c, hx + 6, hy - 11.6, 3.6, 2.6, o.collar, 1.5); Ci(c, hx + 2, hy - 11.6, 1.8, '#ffd23f', 1.2); }
}
function penguin(c, br, p, o) {
  const col = br.color, acc = br.accent, emp = br.name === 'Emperor Penguin', w = p.mv ? sin(p.ph) * 0.13 : 0;
  for (const s of [-1, 1]) E(c, 1 + s * 5.6 + (p.mv ? sin(p.ph) * s * 2 : 0), -1.4, 5.4, 3, '#ffab3a', 2);
  c.save(); c.rotate(w); const y = -19, fl = p.mv ? 0.6 + abs(sin(p.ph)) * 0.5 : 0.14;
  c.save(); c.translate(-12, y - 2); c.rotate(fl); E(c, 0, 8, 4, 9.6, sh(col, 0.8), LW); c.restore();
  const body = () => { c.beginPath(); c.moveTo(0, y - 20); c.bezierCurveTo(16, y - 20, 17, y - 2, 15.4, y + 8); c.bezierCurveTo(14, y + 19, -14, y + 19, -15.4, y + 8); c.bezierCurveTo(-17, y - 2, -16, y - 20, 0, y - 20); c.closePath(); };
  shape(c, body, col, () => { E(c, 3, y + 8, 11, 13, '#fff', 0); if (emp) { E(c, -9.6, y - 3, 5, 6, acc, 0); E(c, 14, y - 3, 4.6, 6, acc, 0); E(c, 3, y - 1, 9, 5, '#fff3c0', 0); } E(c, -2, y - 7, 6.4, 7, '#fff', 0); E(c, 8, y - 7, 6, 7, '#fff', 0); }, [0, y, 17, 20]);
  c.save(); c.translate(13, y - 2); c.rotate(-fl); E(c, 0, 8, 4, 9.6, col, LW); c.restore();
  eyes(c, 3, y - 7, 5, 3.7, p.eye); cheeks(c, 3, y - 1.8, 8.4, 2.4); poly(c, [[0, y - 4.6], [6.4, y - 4.6], [3.2, y - 0.4]], '#ffab3a', 1.7);
  // cozy scarf
  const sc = o.collar || '#ff5a5a'; RR(c, -11, y + 1.4, 26, 5.6, 2.8, sc, 2); RR(c, 7, y + 4, 6, 11, 2.4, sc, 2); line(c, 1.6, '#fff', [[8, y + 11.4], [12, y + 11.4]]);
  c.restore();
}
function fox(c, br, p, o) {
  const col = br.color, acc = br.accent, arc = br.name === 'Arctic Fox', dk = arc ? sh(col, 0.86) : '#5a3226', by = -16, hx = 9, hy = by - 13 + p.bob, w = sin(p.t * 4) * 3;
  const tail = () => { c.beginPath(); c.moveTo(-9, by + 3); c.bezierCurveTo(-22, by + 10, -36, by - 2 + w, -31, by - 20 + w); c.bezierCurveTo(-24, by - 18 + w, -14, by - 12, -9, by - 5); c.closePath(); };
  shape(c, tail, col, () => E(c, -31, by - 17 + w, 9, 10, arc ? '#cfe4fb' : acc, 0), [-21, by - 6, 14, 14]);
  legs(c, p, [-7, 5, -10, 9], 8, 6, col, dk);
  blob(c, 0, by, 14, 9.6, col, () => E(c, 8, by + 4, 8, 9, acc, 0));
  if (o.collar) collar(c, hx - 1, hy + 9.4, 8.4, o.collar);
  pointEar(c, hx - 9, hy - 6, 1, 7.6, 17, col, dk, -0.24); pointEar(c, hx + 10, hy - 6, -1, 7, 17, col, dk, 0.3);
  blob(c, hx, hy, 15.4, 12.6, col, () => { E(c, hx - 8, hy + 7, 10, 8, acc, 0); E(c, hx + 13, hy + 7, 9, 8, acc, 0); });
  poly(c, [[hx - 3, hy + 3], [hx + 2.6, hy + 11.4], [hx + 8, hy + 3], [hx + 2.6, hy + 1]], acc, 0);
  eyes(c, hx + 2, hy - 0.6, 6.6, 3.9, { ...p.eye, iris: arc ? '#6ab4f0' : '#f0a030' }); nose(c, hx + 2.6, hy + 4.8, 2, '#2a1a18', p.mv || p.mood === 'happy' ? 0.7 : 0); cheeks(c, hx + 2, hy + 4.6, 10.4, 2.6);
}
function hedgehog(c, br, p, o) {
  const col = br.color, acc = br.accent, y = -11;
  for (const x of [-7, 1, 9]) E(c, x + swing(p, x > 0 ? 3 : 2) * 2, -1.2, 3.6, 2.4, sh(acc, 0.86), 1.8);
  const spikes = (R, k) => { c.beginPath(); const N = 13; for (let i = 0; i <= N * 2; i++) { const a = Math.PI * 0.9 + i / (N * 2) * Math.PI * 1.02, r = i % 2 ? R + 5 * k : R - 1; c.lineTo(-2 + cos(a) * r * 1.1, y + 3 + sin(a) * r); } c.closePath(); };
  shape(c, () => spikes(17, 1), col, () => { c.lineWidth = 1.8; c.strokeStyle = sh(col, 0.7); for (let i = 0; i < 15; i++) { const a = Math.PI * 0.95 + (i % 5) / 4 * Math.PI * 0.8, r = 5 + Math.floor(i / 5) * 4.4; c.beginPath(); c.moveTo(-2 + cos(a) * r, y + 2 + sin(a) * r); c.lineTo(-2 + cos(a) * (r + 3.4), y + 2 + sin(a) * (r + 3.4)); c.stroke(); } }, [-2, y - 4, 20, 18]);
  blob(c, 7, y + 1.6, 11.6, 9.4, acc); for (const s of [-1, 1]) Ci(c, 7 + s * 7.6, y - 7, 3.4, acc, 2);
  eyes(c, 9, y - 0.4, 4.6, 3.3, p.eye); nose(c, 10, y + 4, 1.9, '#2a1a18', p.mood === 'happy' ? 0.7 : 0); cheeks(c, 9, y + 4.4, 7, 2.2);
  if (o.collar) { E(c, -5, y - 15, 3.8, 2.8, o.collar, 1.6); E(c, 2, y - 15.6, 3.8, 2.8, o.collar, 1.6); Ci(c, -1.5, y - 15.2, 1.8, '#ffd23f', 1.2); }
}
function redpanda(c, br, p, o) {
  const col = br.color, acc = br.accent, dk = '#4a2a26', by = -16, hx = 7, hy = by - 13 + p.bob, w = sin(p.t * 2.6) * 3;
  const pts = [[-9, by + 2], [-22, by + 4], [-32, by - 8 + w], [-25, by - 20 + w]];
  tube(c, 11, col, pts); c.lineCap = 'butt'; c.beginPath(); c.moveTo(...pts[0]); c.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); c.setLineDash([4.5, 5.5]); c.lineWidth = 11; c.strokeStyle = '#ffc48a'; c.stroke(); c.setLineDash([]);
  legs(c, p, [-7, 4, -10, 8], 6, 7.4, dk);
  blob(c, 0, by, 14, 10.4, col, () => E(c, 6, by + 9, 13, 6, dk, 0));
  if (o.collar) collar(c, hx - 1, hy + 9.6, 8.6, o.collar);
  for (const s of [-1, 1]) { Ci(c, hx + s * 11.4, hy - 8.4, 5.4, acc, LW); Ci(c, hx + s * 11, hy - 8, 2.7, dk, 0); }
  blob(c, hx, hy, 15.6, 12.8, col, () => { E(c, hx - 11, hy + 4, 6.4, 7, acc, 0); E(c, hx + 15, hy + 4, 5.6, 7, acc, 0); E(c, hx - 5, hy - 7, 3.2, 2, acc, 0); E(c, hx + 9, hy - 7, 3.2, 2, acc, 0); });
  E(c, hx + 2.4, hy + 6.4, 7, 5, acc, 0); eyes(c, hx + 2, hy - 0.6, 6.4, 3.8, p.eye); nose(c, hx + 2.4, hy + 4, 2, '#2a1a18', p.mood === 'happy' ? 0.7 : 0);
}
function capybara(c, br, p, o) {
  const col = br.color, acc = br.accent, by = -17, hx = 12, hy = by - 10 + p.bob * 0.5;
  legs(c, p, [-11, 6, -15, 10], 6, 7, sh(col, 0.82));
  blob(c, -2, by, 19, 12, col, () => { for (let i = 0; i < 9; i++) line(c, 1.4, sh(col, 0.8), [[-16 + (i % 5) * 6, by - 5 + (i > 4 ? 6 : 0)], [-18 + (i % 5) * 6, by - 2 + (i > 4 ? 6 : 0)]]); });
  for (const s of [-1, 1]) { E(c, hx - 1 + s * 8, hy - 9, 3.4, 3, acc, 2); }
  RRp(c, hx - 13, hy - 10, 28, 20, 9.6); const head = () => RRp(c, hx - 13, hy - 10, 28, 20, 9.6);
  shape(c, head, col, () => E(c, hx + 9, hy + 5, 10, 9, acc, 0), [hx + 1, hy, 15, 11]);
  eyes(c, hx + 1.6, hy - 2.4, 7, 2.9, { ...p.eye, blink: p.eye.blink || (!p.mood && sin(p.t * 0.5) > 0) });
  E(c, hx + 6.4, hy + 1.6, 1.3, 1, OUT, 0); E(c, hx + 10.6, hy + 1.6, 1.3, 1, OUT, 0); line(c, 1.8, OUT, [[hx + 4, hy + 5.4], [hx + 8.4, hy + 7.4], [hx + 12.6, hy + 5.4]], true); cheeks(c, hx + 2, hy + 3, 9, 2.2);
  Ci(c, hx - 1, hy - 14, 5.4, '#ff9a2a', 2); Ci(c, hx - 2.6, hy - 15.6, 1.5, '#fff', 0); E(c, hx + 1.4, hy - 19, 3, 1.7, '#5fbf5a', 1.4, -0.4); // the famous orange
  if (o.collar) collar(c, hx - 4, hy + 8, 8, o.collar);
}
function crab(c, br, p, o) {
  const col = br.color, y = -11 + p.bob * 0.5, k = sin(p.t * 5);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const q = p.mv ? sin(p.ph * 1.4 + i * 2 + s) * 2.4 : 0; line(c, 3 + LW * 1.6, OUT, [[s * 9, y + 4], [s * (15 + i * 2), y + 2 + i * 2], [s * (14 + i * 3) + q, 0]]); line(c, 3, sh(col, 0.85), [[s * 9, y + 4], [s * (15 + i * 2), y + 2 + i * 2], [s * (14 + i * 3) + q, 0]]); }
  for (const s of [-1, 1]) { c.save(); c.translate(s * 15, y - 5); c.rotate(s * (0.3 + k * 0.12) + (p.mood === 'happy' ? s * -0.5 : 0)); tube(c, 4, col, [[-s * 3, 6], [0, 2], [s * 2, -3]]); const claw = () => { c.beginPath(); c.arc(s * 3, -9, 7.4, -Math.PI / 2 + 0.42, Math.PI * 1.5 - 0.42); c.lineTo(s * 3, -10); c.closePath(); }; claw(); c.fillStyle = col; c.fill(); c.lineWidth = LW; c.lineJoin = 'round'; c.strokeStyle = OUT; c.stroke(); c.restore(); }
  blob(c, 0, y, 15, 10, col, () => { E(c, 0, y + 9, 13, 5, br.accent, 0); spots(c, [[-8, y - 4, 1.8], [8, y - 5, 1.5], [-4, y - 7, 1.2]], sh(col, 1.4)); });
  for (const s of [-1, 1]) { tube(c, 2.4, col, [[1 + s * 4.6, y - 8], [1 + s * 5, y - 11], [1 + s * 5.4, y - 13]]); Ci(c, 1 + s * 5.4, y - 15, 5, '#fff', LW - 0.2); }
  eyes(c, 1.4, y - 15, 5.4, 3.1, p.eye); line(c, 1.9, OUT, [[-4, y], [1, y + 4.4], [6, y]], true); cheeks(c, 1, y + 0.6, 8.6, 2.6);
  if (o.collar) { E(c, -8, y - 8.6, 3.4, 2.5, o.collar, 1.5); E(c, -14, y - 7.4, 3.2, 2.4, o.collar, 1.5); Ci(c, -11, y - 8, 1.7, '#ffd23f', 1.2); }
}
const RAINBOW = ['#ff6b8a', '#ffb03a', '#ffe14a', '#6fdc7a', '#5ab8ff', '#b07cff'];
function unicorn(c, br, p, o) {
  const by = -21, hx = 13, hy = by - 17 + p.bob, col = '#fffdff', w = sin(p.t * 4);
  const strand = i => { c.beginPath(); c.moveTo(-12, by - 5 + i * 1.2); c.bezierCurveTo(-22 - (5 - i) * 1.4, by - 12 + i * 2.6, -28 - (5 - i) + w, by + 6 + i, -22 - (5 - i) * 2 + w * 1.6, by + 17); };
  c.lineCap = 'round'; c.strokeStyle = OUT; c.lineWidth = 8; for (let i = 0; i < 6; i++) { strand(i); c.stroke(); } c.lineWidth = 3.6; RAINBOW.forEach((k, i) => { strand(i); c.strokeStyle = k; c.stroke(); });
  legs(c, p, [-9, 5, -12, 9], 12, 6.4, col, '#ffc0e0');
  blob(c, -1, by, 15.4, 10.4, col, () => E(c, -8, by - 1, 0, 0, col, 0)); pathHeart(c, -7, by, 4, '#ff8fc0');
  tube(c, 11, col, [[6, by - 4], [9, by - 8], [hx - 2, hy + 5]]);
  if (o.collar) collar(c, hx - 3, hy + 9, 7, o.collar);
  RAINBOW.forEach((k, i) => blob(c, hx - 13 + i * 0.5 + w * 0.5, hy - 9 + i * 5.2, 5.4, 5, k, null, { hl: 0 }));
  pointEar(c, hx - 5, hy - 9, 1, 5, 11, col, '#ffb0d0', -0.3); pointEar(c, hx + 9, hy - 9, -1, 4.6, 11, col, '#ffb0d0', 0.34);
  blob(c, hx, hy, 13.8, 12.4, col, () => E(c, hx + 4, hy + 9, 10, 6, '#ffd8ea', 0));
  [['#ff6b8a', -6, -9], ['#ffb03a', -1, -11], ['#5ab8ff', -9, -5]].forEach(([k, x, y]) => blob(c, hx + x, hy + y, 4.8, 4.2, k, null, { hl: 0 }));
  c.save(); c.translate(hx + 5, hy - 9); c.rotate(0.12); poly(c, [[-4.4, 0], [0.4, -20], [4.8, 0]], '#ffd23f', LW); for (const q of [-4, -8, -12]) line(c, 1.4, '#e09a1a', [[-2.6 - q * 0.12, q], [2.6 + q * 0.16, q - 2]]); c.restore();
  eyes(c, hx + 2.4, hy - 0.4, 6, 4.1, { ...p.eye, iris: '#b07cff' }); cheeks(c, hx + 2.4, hy + 4.6, 8.8, 2.8);
  E(c, hx + 4.6, hy + 6.4, 1, 0.8, OUT, 0); E(c, hx + 8.4, hy + 6.4, 1, 0.8, OUT, 0); line(c, 1.7, OUT, [[hx + 2.6, hy + 8.4], [hx + 6.2, hy + 10.4], [hx + 9.8, hy + 8.4]], true);
}
function pathHeart(c, x, y, s, col) { c.beginPath(); c.moveTo(x, y + s); c.bezierCurveTo(x - s * 2, y - s * 0.4, x - s, y - s * 1.6, x, y - s * 0.6); c.bezierCurveTo(x + s, y - s * 1.6, x + s * 2, y - s * 0.4, x, y + s); c.fillStyle = col; c.fill(); }

const DRAW = { dog, cat, rabbit, guineapig, hamster, ferret, turtle, bird, frog, axolotl, penguin, fox, hedgehog, redpanda, capybara, crab, unicorn };
const HOPS = { rabbit: 9, frog: 12 }, WIDE = { dog: 19, cat: 17, ferret: 22, capybara: 21, turtle: 19, unicorn: 19, crab: 19, fox: 17, redpanda: 17 };
const golds = new Map();
function golden(br) {
  if (!golds.has(br.i)) golds.set(br.i, { ...br, color: mix(mix(br.color, '#ffffff', 0.15), '#ffc81f', 0.82), accent: mix(br.accent, '#fff0a8', 0.78) });
  return golds.get(br.i);
}
// o: { scale, flee, mood, perched, collar, nightEyes, gold, z, squash, noShadow }
function drawAnimal(c, x, y, br, d, mv, t, o) {
  o = o || {};
  const sp = br.species, S = o.scale || 1, ph = t * (o.flee ? 21 : 13), hopH = HOPS[sp];
  const hop = mv && hopH ? abs(sin(t * 7.5)) * hopH : 0, step = mv ? abs(sin(ph)) : 0;
  const mood = o.mood || (o.flee ? 'scared' : undefined);
  const p = { mv, ph, t, hop, mood, bob: mv ? -step * 1.6 : sin(t * 2.4) * 0.7, eye: { mood, blink: (t * 0.31 + br.i * 0.37) % 1 > 0.955, glow: o.nightEyes && !mood } };
  const z = (o.z || 0) + hop + (mv && !hopH && sp !== 'turtle' && sp !== 'crab' ? step * 2.6 : 0);
  c.save(); c.translate(x, y); c.scale(S, S);
  if (!o.noShadow) { const k = 1 / (1 + (o.z || 0) / 60 + hop / 40); shadow(c, 0, 1, (WIDE[sp] || 14) * k, 5.2 * k); }
  c.translate(0, -z);
  // squash and stretch
  let sy = mv ? 1 + (hopH ? (hop / hopH - 0.45) * 0.16 : sin(ph * 2) * 0.035) : 1 + sin(t * 2.4) * 0.014;
  if (o.squash) sy *= o.squash;
  c.scale(d / sy, sy);
  if (o.tilt) c.rotate(o.tilt);
  DRAW[sp](c, o.gold ? golden(br) : br, p, o);
  c.restore();
  if (o.gold || br.legend) for (let i = 0; i < 4; i++) { // twinkles
    const a = (t * 0.7 + i * 0.25) % 1, sx = x + sin(i * 2.4 + br.i) * 20 * S, yy = y - (8 + ((i * 13) % 34)) * S - a * 8;
    A.twinkle(c, sx, yy - (sp === 'bird' && !o.perched ? 26 : 0), sin(a * Math.PI) * 5 * S, br.legend && !o.gold ? RAINBOW[(i + Math.floor(t)) % 6] : '#fff6c0');
  }
}
Object.assign(A, { drawAnimal, eyes, cheeks, RAINBOW, pathHeart });
})();
