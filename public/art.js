// Pawville art: kids, buildings, trees, decorations and the ground, in a bright cartoon style.
// Everything is drawn with code on a canvas, in world units, with bold outlines and simple shading.
(function () {
const P = window.PAW;
const OUT = '#3b2a20';
const TAU = Math.PI * 2;
const sin = Math.sin, cos = Math.cos, abs = Math.abs;

// ---------- colour helpers ----------
const rgbCache = new Map();
function rgb(h) { let v = rgbCache.get(h); if (!v) { const s = h.length === 4 ? h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h.slice(1), n = parseInt(s, 16); v = [n >> 16, (n >> 8) & 255, n & 255]; rgbCache.set(h, v); } return v; }
function hex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
const shCache = new Map();
function sh(c, f) { const k = c + f; let v = shCache.get(k); if (!v) { const [r, g, b] = rgb(c); v = f < 1 ? hex(r * f, g * f, b * f) : hex(r + (255 - r) * (f - 1), g + (255 - g) * (f - 1), b + (255 - b) * (f - 1)); if (shCache.size > 3000) shCache.clear(); shCache.set(k, v); } return v; }
function mix(a, b, t) { const A = rgb(a), B = rgb(b); return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
function hash(x, y) { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); }

// ---------- shape helpers (fill + outline) ----------
function fs(c, fill, lw) { c.fillStyle = fill; c.fill(); if (lw !== 0) { c.lineWidth = lw || 2.4; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke(); } }
function E(c, x, y, rx, ry, fill, lw, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); fs(c, fill, lw); }
function Ci(c, x, y, r, fill, lw) { E(c, x, y, r, r, fill, lw); }
function RRp(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function RR(c, x, y, w, h, r, fill, lw) { RRp(c, x, y, w, h, r); fs(c, fill, lw); }
function poly(c, pts, fill, lw) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); fs(c, fill, lw); }
function line(c, w, col, pts, curve) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); if (curve) c.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); else for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.stroke(); }
function shadow(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = 'rgba(38,52,30,.24)'; c.fill(); }
// Any outlined shape with markings, a soft shade along the bottom and a shine on top. box = [cx, cy, rx, ry]
function shape(c, path, col, marks, box, o) {
  const [x, y, rx, ry] = box;
  c.save(); path(); c.fillStyle = col; c.fill(); c.clip();
  if (marks) marks();
  c.beginPath(); c.rect(x - rx * 2.5, y - ry * 2.5, rx * 5, ry * 5); c.ellipse(x - rx * 0.1, y - ry * 0.24, rx * 1.04, ry * 1.02, 0, 0, TAU); c.fillStyle = 'rgba(84,28,84,.17)'; c.fill('evenodd');
  if (!o || o.hl !== 0) { c.beginPath(); c.ellipse(x - rx * 0.34, y - ry * 0.62, rx * 0.32, ry * 0.15, -0.35, 0, TAU); c.fillStyle = 'rgba(255,255,255,.42)'; c.fill(); }
  c.restore(); path(); c.lineWidth = (o && o.lw) || 2.3; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke();
}
// Round shapes without markings are drawn without clipping (much faster): the shade is a crescent along the bottom right.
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
// A puffy cloud of circles with one outline around all of them (bushes, tree tops, hair).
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

// ================= KIDS =================
// dir: 1 right, -1 left, and 2 / -2 when walking away from the camera
function drawKid(c, x, y, look, dir, walk, moving, t, o) {
  o = o || {};
  const back = abs(dir) === 2, d = dir < 0 ? -1 : 1, z = o.z || 0, air = z > 3;
  const s = moving && !air ? sin(walk) : 0, dance = o.dance;
  let bob = moving && !air ? abs(sin(walk)) * 3.2 : sin(t * 2.4 + (o.id || 0)) * 0.7;
  if (dance) bob += abs(sin(t * 8)) * 8;
  if (!o.noShadow) { const k = 1 / (1 + z / 60); shadow(c, x, y + 1, 18 * k, 6 * k); }
  c.save(); c.translate(x, y - bob - z);
  if (o.spin) { c.translate(0, -36); c.rotate(o.spin * d); c.translate(0, 36); }
  let sy = (moving && !air ? 1 + sin(walk * 2) * 0.025 : 1 + sin(t * 2.4 + (o.id || 0)) * 0.012) * (o.squash || 1);
  c.scale(1 / sy, sy);
  if (o.board && (moving || air)) board(c, d, walk);
  else if (dance) c.rotate(sin(t * 8) * 0.12);
  const lean = moving && !back ? d * 0.05 : 0; if (lean) c.rotate(lean);
  // legs and sneakers
  for (const i of [-1, 1]) {
    const roll = o.board && moving, lx = i * 6 + (roll ? i * 3 : s * i * 4.4 * (back ? 0.3 : 1) * d), up = air ? 3 + (i > 0 ? 3 : 0) : roll ? 0 : Math.max(0, i * cos(walk) * (moving ? 1 : 0)) * 4.4;
    RR(c, lx - 4.8, -17 - up, 9.6, 14, 4, i * d < 0 ? sh(look.pants, 0.84) : look.pants, 2.3);
    const fx = back ? lx : lx + d * 2; RR(c, fx - 7, -6.4 - up, 14, 8, 4, '#ff5a4d', 2.3); RR(c, fx - 6, -1.6 - up, 12, 2.6, 1.3, '#fff', 0);
  }
  const armA = dance ? 2.4 + sin(t * 8) * 0.5 : air ? 1.5 : s * 0.75, wave = o.wave ? 2.5 + sin(t * 12) * 0.35 : 0;
  const hx = back ? 0 : d * 1.4, hy = -57;
  const onHead = fn => { c.save(); c.translate(hx, hy); c.rotate(moving ? sin(walk) * 0.035 : sin(t * 1.3 + (o.id || 0)) * 0.02); c.scale(d, 1); fn(moving ? sin(walk * 2) : 0); c.restore(); };
  if (!back) { onHead(q => backHair(c, look, q)); RR(c, -d * 14 - 8, -37, 16, 21, 7, '#4fb56b', 2.3); }
  arm(c, -d * 11.5, -33, (dance || air ? d * armA : -armA * d), look, true);
  // hoodie
  const torso = () => { c.beginPath(); c.moveTo(-10, -37); c.quadraticCurveTo(-15, -28, -14, -15); c.quadraticCurveTo(0, -11, 14, -15); c.quadraticCurveTo(15, -28, 10, -37); c.closePath(); };
  shape(c, torso, look.shirt, () => {
    if (!back) { RR(c, -7.5 + d * 1.6, -24, 15, 7.4, 3.4, sh(look.shirt, 0.84), 0); c.fillStyle = 'rgba(255,255,255,.9)'; pawPrint(c, d * 1.6, -30, 3, 'rgba(255,255,255,.85)'); }
    c.fillStyle = sh(look.shirt, 0.78); c.fillRect(-16, -16.6, 32, 6);
  }, [0, -26, 14, 12], { hl: 0 });
  if (back) { RR(c, -11, -38, 22, 23, 8, '#4fb56b', 2.3); RR(c, -8, -27, 16, 10, 4, '#3f9a59', 2); Ci(c, 0, -22, 1.6, '#ffd23f', 1.2); RR(c, -3.4, -41, 6.8, 5, 2.4, '#3f9a59', 1.8); }
  if (o.tool && P.TOOLS[o.tool] && !dance) net(c, P.TOOLS[o.tool], d, o.swing || 0, t, o.tool === 'golden', back);
  arm(c, d * 11.5, -33, wave ? -wave * d : dance ? -d * (2.4 - sin(t * 8) * 0.5) : o.swing > 0 ? -1.3 * d : air ? -d * 1.5 : armA * d, look);
  // big head
  onHead(q => head(c, look, back, t, q, o));
  c.restore();
}
function board(c, d, walk) {
  for (const x of [-13, 13]) { Ci(c, x, 3.4, 4, '#ffd23f', 2); Ci(c, x, 3.4, 1.3, OUT, 0); }
  c.beginPath(); c.moveTo(-25, -5); c.quadraticCurveTo(-21, 1, -14, 0.6); c.lineTo(14, 0.6); c.quadraticCurveTo(21, 1, 25, -5); c.lineWidth = 8.4; c.lineCap = 'round'; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ff6fae'; c.stroke();
}
function arm(c, ax, ay, a, look, far) {
  c.save(); c.translate(ax, ay); c.rotate(a);
  Ci(c, 0, 16, 4.6, far ? sh(look.skin, 0.9) : look.skin, 2.2);
  RR(c, -4.6, -3, 9.2, 17, 4.6, far ? sh(look.shirt, 0.84) : look.shirt, 2.3);
  c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(-3.4, 9.6, 6.8, 2.4);
  c.restore();
}
function net(c, tool, d, swing, t, gold, back) {
  c.save(); c.translate(d * 15, -20); c.scale(d, 1);
  const k = swing > 0 ? sin((1 - swing) * Math.PI) : 0;
  c.rotate(0.45 + k * 2);
  RR(c, -2.4, -36, 4.8, 42, 2.4, '#c98a52', 2.1); RR(c, -2.8, -4, 5.6, 10, 2.8, '#ff7a59', 1.8);
  const r = tool.hoop + 1, cy = -36 - r;
  if (k > 0.1) { c.globalAlpha = 0.5 * k; c.beginPath(); c.arc(0, 0, 36 + r, -1.57 - 1.1 * k, -1.57 + 0.1); c.lineWidth = r * 1.6; c.lineCap = 'butt'; c.strokeStyle = gold ? '#ffe89a' : '#fff'; c.stroke(); c.globalAlpha = 1; }
  // the mesh bag hangs behind the hoop
  c.save(); c.beginPath(); c.moveTo(-r, cy); c.quadraticCurveTo(-r * 1.1, cy + r * 1.5, -r * 0.2 - k * 5, cy + r * 1.7); c.quadraticCurveTo(r * 1.1, cy + r * 1.5, r, cy); c.ellipse(0, cy, r, r * 0.8, 0, 0, Math.PI, true); c.closePath(); c.fillStyle = 'rgba(255,255,255,.72)'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = OUT; c.stroke(); c.clip();
  c.strokeStyle = 'rgba(59,42,32,.35)'; c.lineWidth = 1.1; c.beginPath(); for (let i = -r * 2; i <= r * 2; i += 5) { c.moveTo(i - r, cy - r); c.lineTo(i + r * 2, cy + r * 2); c.moveTo(i + r, cy - r); c.lineTo(i - r * 2, cy + r * 2); } c.stroke(); c.restore();
  c.beginPath(); c.ellipse(0, cy, r, r * 0.8, 0, 0, TAU); c.lineWidth = 7.4; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 3.6; c.strokeStyle = tool.rim; c.stroke();
  c.beginPath(); c.ellipse(0, cy, r, r * 0.8, 0, 3.5, 4.6); c.lineWidth = 1.4; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.8)'; c.stroke();
  if (gold) twinkle(c, r * 0.8, cy - r * 0.6, 3 + sin(t * 5) * 2.4, '#fff');
  c.restore();
}
// Some hats hide the hairstyle under them.
const styleOf = look => (look.hat && (look.style === 'cap' || (look.style === 'spiky' && !['catears', 'bunny', 'unihorn', 'flower'].includes(look.hat))) ? 'short' : look.style);
// Hair that hangs down behind the head and body.
function backHair(c, look, flop) {
  const H = look.hair, st = styleOf(look);
  if (st === 'long') shape(c, () => { c.beginPath(); c.moveTo(-21, -6); c.quadraticCurveTo(-29, 16, -23 + flop, 25); c.quadraticCurveTo(0, 30, 22 + flop, 25); c.quadraticCurveTo(27, 14, 21, -6); c.closePath(); }, sh(H, 0.84), null, [0, 8, 26, 20], { hl: 0 });
  if (st === 'pony') { shape(c, () => { c.beginPath(); c.moveTo(-15, -12); c.quadraticCurveTo(-38, -18 - flop * 2, -36, 8 + flop * 3); c.quadraticCurveTo(-34, 16 + flop * 3, -29, 13 + flop * 3); c.quadraticCurveTo(-24, 2, -14, 0); c.closePath(); }, H, null, [-26, 0, 12, 16]); Ci(c, -19, -9, 4.4, '#ff6fae', 2); }
}
// Head is drawn facing right around (0,0); the caller flips it.
function head(c, look, back, t, flop, o) {
  const H = look.hair, st = styleOf(look), HL = sh(H, 1.28), R = 22, hat = look.hat;
  if (!back) { Ci(c, -20.4, 4, 5, look.skin, 2.2); if (st !== 'long' && st !== 'curly') Ci(c, 20, 4, 4.4, look.skin, 2.2); }
  if (st === 'bun') for (const s of [-1, 1]) { blob(c, s * 15, -19, 9, 8.6, H); E(c, s * 11, -14.6, 4, 2.6, '#ff6fae', 1.6, s * -0.6); }
  blob(c, 0, 0, R, 20, look.skin, null, { hl: 0 });
  if (!back) face(c, look, t, o);
  // hair on top
  const topPath = pts => () => { c.beginPath(); c.moveTo(-22.6, 5); c.bezierCurveTo(-25, -15, -13, -23, 0, -23); c.bezierCurveTo(13, -23, 25, -15, 22.6, 5); pts(); c.closePath(); };
  if (back) {
    const p = () => { c.beginPath(); c.moveTo(-22.6, 5); c.bezierCurveTo(-25, -15, -13, -23, 0, -23); c.bezierCurveTo(13, -23, 25, -15, 22.6, 5); c.quadraticCurveTo(20, st === 'long' ? 30 : 17, 0, st === 'long' ? 31 : 19); c.quadraticCurveTo(-20, st === 'long' ? 30 : 17, -22.6, 5); c.closePath(); };
    if (st === 'curly') puff(c, curls(true), H, { light: HL });
    else if (st === 'cap') { shape(c, p, sh(H, 1), null, [0, 0, 23, 20]); shape(c, () => { c.beginPath(); c.moveTo(-23.4, 2); c.bezierCurveTo(-25, -17, -13, -25, 0, -25); c.bezierCurveTo(13, -25, 25, -17, 23.4, 2); c.quadraticCurveTo(0, 8, -23.4, 2); c.closePath(); }, '#ff5a4d', null, [0, -10, 23, 14]); }
    else { shape(c, p, H, () => { for (const x of [-10, 0, 10]) line(c, 1.6, sh(H, 0.78), [[x, 4], [x * 1.1, 10], [x * 1.05, 15]], true); }, [0, -2, 23, 20]); if (st === 'spiky') spikes(c, H); }
    if (st === 'pony') { shape(c, () => { c.beginPath(); c.moveTo(-6, -8); c.quadraticCurveTo(-12, 10, -4 + flop * 2, 24); c.quadraticCurveTo(0, 28, 4 + flop * 2, 24); c.quadraticCurveTo(12, 10, 6, -8); c.closePath(); }, sh(H, 1.08), null, [0, 8, 10, 18]); Ci(c, 0, -8, 5, '#ff6fae', 2); }
  } else if (st === 'curly') puff(c, curls(), H, { light: HL });
  else if (st === 'cap') {
    shape(c, () => { c.beginPath(); c.moveTo(-22.6, 6); c.quadraticCurveTo(-23, -6, -18, -9); c.lineTo(-12, -8); c.quadraticCurveTo(-14, 0, -17, 6); c.closePath(); }, H, null, [-18, 0, 6, 8], { hl: 0 });
    const cc = '#ff5a4d';
    shape(c, () => { c.beginPath(); c.moveTo(-23.4, -4); c.bezierCurveTo(-24, -20, -12, -26, 0, -26); c.bezierCurveTo(13, -26, 23, -18, 23, -5); c.quadraticCurveTo(0, -12, -23.4, -4); c.closePath(); }, cc, () => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(9, -14, 11, 12, 0.2, 0, TAU); c.fill(); pawPrint(c, 10, -15, 6, cc); }, [0, -13, 23, 13]);
    shape(c, () => { c.beginPath(); c.moveTo(2, -8); c.quadraticCurveTo(22, -12, 36, -3); c.quadraticCurveTo(36, 2, 28, 0.6); c.quadraticCurveTo(14, -3.4, 2, -3.4); c.closePath(); }, sh(cc, 0.84), null, [20, -4, 18, 5], { hl: 0 }); Ci(c, 0, -26, 2.4, sh(cc, 0.8), 1.8);
  } else {
    const bangs = {
      short: () => { c.quadraticCurveTo(21, -4, 17, -8); c.quadraticCurveTo(14, -2, 8, -3); c.quadraticCurveTo(9, -7, 8, -10); c.quadraticCurveTo(2, -1, -7, -1.6); c.quadraticCurveTo(-5, -5, -5, -8); c.quadraticCurveTo(-12, -1, -18, 1); c.quadraticCurveTo(-20, 5, -22.6, 5); },
      long: () => { c.quadraticCurveTo(22, 12, 19, 14); c.quadraticCurveTo(17, 2, 15, -7); c.quadraticCurveTo(0, -10, -4, -12); c.quadraticCurveTo(-13, -4, -17, 14); c.quadraticCurveTo(-21, 12, -22.6, 5); },
      bun: () => { c.quadraticCurveTo(20, -4, 16, -8); c.quadraticCurveTo(8, -3, 1, -9); c.quadraticCurveTo(-7, -2, -16, -4); c.quadraticCurveTo(-20, 1, -22.6, 5); },
      spiky: () => { c.lineTo(18, -4); c.lineTo(13, -9); c.lineTo(9, -2.6); c.lineTo(3, -10); c.lineTo(-3, -2.6); c.lineTo(-8, -9); c.lineTo(-13, -1); c.lineTo(-17, -5); c.lineTo(-22.6, 5); },
      pony: () => { c.quadraticCurveTo(21, -2, 17, -7); c.quadraticCurveTo(10, 0, -2, -11); c.quadraticCurveTo(-9, -1, -17, 1); c.quadraticCurveTo(-20, 5, -22.6, 5); },
    }[st] || (() => {});
    if (st === 'spiky') spikes(c, H);
    shape(c, topPath(bangs), H, () => { c.beginPath(); c.ellipse(-4, -17, 13, 3.4, -0.12, 0, TAU); c.fillStyle = HL; c.fill(); }, [0, -8, 23, 15], { hl: 0 });
    if (st === 'short') { c.beginPath(); c.moveTo(-2, -22); c.quadraticCurveTo(-3, -30, 5, -30); c.quadraticCurveTo(2, -26, 5, -22); c.closePath(); fs(c, H, 2); c.fillStyle = H; c.fillRect(-1.4, -23, 6, 3); }
    if (st === 'long') { E(c, 13, -13, 4.2, 3, '#ff6fae', 1.7, 0.4); E(c, 19, -9, 3.8, 3, '#ff6fae', 1.7, 0.9); Ci(c, 16, -11, 2, '#ffd23f', 1.4); }
  }
  if (hat) drawHat(c, hat, 0, -17, t, back);
}
const curls = back => { const a = []; for (let i = 0; i <= 8; i++) { const q = Math.PI * (0.95 + i / 8 * 1.06); a.push([cos(q) * 21 - 0.6, -4 + sin(q) * 18, i > 6 ? 6.4 : 8.2]); } a.push([-10, -12, 9], [0, -14, 9.4], [10, -12, 8.4]); if (back) a.push([-12, 2, 10], [0, 4, 12], [12, 2, 10], [0, -6, 14], [-10, 10, 7], [10, 10, 7]); return a; };
function spikes(c, H) { c.beginPath(); c.moveTo(-21, -4); for (const [x, y] of [[-30, -13], [-19, -15], [-21, -28], [-8, -21], [-2, -35], [6, -21], [18, -30], [17, -15], [29, -16], [21, -4]]) c.lineTo(x, y); c.closePath(); fs(c, H, 2.4); }
function face(c, look, t, o) {
  const A = window.ART, blink = ((t + (o.id || 0) * 1.7) * 0.29) % 1 > 0.965, mood = o.mood || (o.dance ? 'happy' : undefined), fx = 3.4;
  A.eyes(c, fx, 3, 7.8, 5.2, { mood, blink, iris: '#8a5230' });
  A.cheeks(c, fx, 10.4, 13.4, 3.8);
  for (const s of [-1, 1]) line(c, 2, sh(look.hair, 0.8), [[fx + s * 7.8 - 3.2, -5.4 + (s < 0 ? 1 : 0)], [fx + s * 7.8, -7.4], [fx + s * 7.8 + 3.2, -5.4 + (s > 0 ? 1 : 0)]], true);
  c.beginPath(); c.moveTo(fx - 5, 9.6); c.quadraticCurveTo(fx, 11.4, fx + 5, 9.6); c.quadraticCurveTo(fx + 4.4, 16.6, fx, 16.8); c.quadraticCurveTo(fx - 4.4, 16.6, fx - 5, 9.6); c.closePath();
  c.save(); c.fillStyle = '#8a2f3a'; c.fill(); c.clip(); E(c, fx, 16.6, 4, 3, '#ff8fa0', 0); c.fillStyle = '#fff'; c.fillRect(fx - 5, 9, 10, 2.6); c.restore(); c.lineWidth = 1.8; c.strokeStyle = OUT; c.stroke();
}
// Hats sit on the head with (x,y) at the brim.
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

// ================= TREES (pre-drawn once, then swayed) =================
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
function bush(c, x, y, r, col, flowers) {
  shadow(c, x, y + 2, r * 1.6, r * 0.46);
  puff(c, [[x - r * 0.78, y - r * 0.55, r * 0.72], [x + r * 0.78, y - r * 0.55, r * 0.72], [x, y - r * 0.6, r * 0.8], [x, y - r * 1.08, r * 0.82]], col);
  if (flowers) for (let i = 0; i < 6; i++) { const a = hash(x + i, y) * TAU, q = hash(y, x + i) * r * 0.95; flower(c, x + cos(a) * q, y - r * 0.85 + sin(a) * q * 0.6, flowers, 0.75); }
}

// ================= DECORATIONS =================
// Things that never move are painted once at the exact screen size and then stamped, which keeps slow phones fast.
// v is the world view: { k: pixels per world unit, tx, ty }.
const STILL = new Set(['bush', 'bench', 'mailbox', 'hydrant', 'rock', 'slide', 'sandbox', 'picnic', 'sign', 'doghouse', 'fence', 'bowl', 'ball', 'umbrella', 'castle', 'lifeguard', 'surf', 'boat', 'starfish', 'shell', 'tent', 'log', 'bus']);
const stills = new Map(), stillKeys = new WeakMap(), ruler = document.createElement('canvas'), RW = 520, RH = 260;
let stillK = 0;
function still(c, v, key, x, y, paint) {
  if (v.k !== stillK) { stills.clear(); stillK = v.k; }
  let s = stills.get(key);
  if (!s) {
    // a small test drawing shows how big the picture is
    ruler.width = RW / 2; ruler.height = RH / 2; const rc = ruler.getContext('2d', { willReadFrequently: true }); rc.setTransform(0.5, 0, 0, 0.5, RW / 4, RH * 0.35); rc.translate(-x, -y); paint(rc);
    const px = rc.getImageData(0, 0, RW / 2, RH / 2).data; let x0 = RW, y0 = RH, x1 = 0, y1 = 0;
    for (let j = 0; j < RH / 2; j++) for (let i = 0; i < RW / 2; i++) if (px[(j * RW / 2 + i) * 4 + 3]) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    const ox = Math.floor(((x0 - 1) * 2 - RW / 2) * v.k), oy = Math.floor(((y0 - 1) * 2 - RH * 0.7) * v.k), cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.ceil((x1 - x0 + 3) * 2 * v.k)); cv.height = Math.max(1, Math.ceil((y1 - y0 + 3) * 2 * v.k));
    const sc = cv.getContext('2d'); sc.setTransform(v.k, 0, 0, v.k, -ox, -oy); sc.translate(-x, -y); paint(sc);
    stills.set(key, s = { cv, ox, oy });
  }
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(s.cv, Math.round(x * v.k + v.tx) + s.ox, Math.round(y * v.k + v.ty) + s.oy); c.setTransform(v.k, 0, 0, v.k, v.tx, v.ty);
}
function stampDecor(c, d, t, snow, n, v) {
  if (!STILL.has(d.k)) return drawDecor(c, d, t, snow, n);
  let key = stillKeys.get(d); if (!key) { const { x, y, ...rest } = d; key = JSON.stringify(rest) + (d.f || d.k === 'starfish' ? Math.round(x + y) % 4 : ''); stillKeys.set(d, key); }
  still(c, v, key + (snow ? 's' : ''), d.x, d.y, q => drawDecor(q, d, 0, snow, 0));
}
const stampLamp = (c, x, y, n, v) => still(c, v, n > 0.2 ? 'lampOn' : 'lamp', x, y, q => drawLamp(q, x, y, n));
const clearStills = () => stills.clear();
function drawDecor(c, d, t, snow, n) {
  const { x, y } = d;
  switch (d.k) {
    case 'bush': bush(c, x, y, (d.r || 14) + 3, snow ? '#e3f0ec' : (d.c || '#4fb05a'), snow ? null : d.f); break;
    case 'bench':
      shadow(c, x, y + 2, 36, 7);
      RR(c, x - 27, y - 12, 6, 14, 2, '#6a5040', 2.2); RR(c, x + 21, y - 12, 6, 14, 2, '#6a5040', 2.2);
      RR(c, x - 34, y - 38, 68, 9, 4, '#f0ac68', 2.4); RR(c, x - 34, y - 27, 68, 7, 3, '#e09a58', 2.2); RR(c, x - 36, y - 18, 72, 10, 4, '#f0ac68', 2.4);
      if (snow) puff(c, [[x - 22, y - 39, 5], [x - 8, y - 40, 6], [x + 8, y - 39, 5.6], [x + 22, y - 39, 5]], '#fff', { hl: 0, shade: '#dbe8f2', lw: 1.6 });
      break;
    case 'mailbox':
      shadow(c, x, y + 1, 9, 3); RR(c, x - 3, y - 24, 6, 24, 2, '#96683e', 2.2);
      shape(c, () => { c.beginPath(); c.moveTo(x - 12, y - 22); c.lineTo(x - 12, y - 32); c.arc(x, y - 32, 12, Math.PI, 0); c.lineTo(x + 12, y - 22); c.closePath(); }, d.c || '#f0564a', null, [x, y - 32, 12, 11]); line(c, 2, OUT, [[x - 5, y - 30], [x + 5, y - 30]]);
      RR(c, x + 11, y - 46, 3, 14, 1, '#ffd23f', 1.6); RR(c, x + 12, y - 47, 9, 6, 1, '#ffd23f', 1.6); break;
    case 'hydrant':
      shadow(c, x, y + 1, 12, 4); RR(c, x - 10, y - 5, 20, 6, 2.6, '#c93f38', 2.2); RR(c, x - 7.6, y - 23, 15.2, 20, 4, '#f0564a', 2.3); Ci(c, x - 9, y - 14, 4, '#c93f38', 2); Ci(c, x + 9, y - 14, 4, '#c93f38', 2); Ci(c, x, y - 14, 4, '#ffd23f', 1.8);
      shape(c, () => { c.beginPath(); c.arc(x, y - 23, 9, Math.PI, 0); c.closePath(); }, '#f0564a', null, [x, y - 26, 9, 6]); Ci(c, x, y - 33, 2.6, '#ffd23f', 1.7); break;
    case 'rock': { const r = d.r || 10; shadow(c, x, y, r * 1.4, r * 0.5); shape(c, () => { c.beginPath(); c.moveTo(x - r * 1.2, y); c.quadraticCurveTo(x - r * 1.2, y - r, x - r * 0.3, y - r * 1.25); c.quadraticCurveTo(x + r, y - r * 1.2, x + r * 1.25, y); c.quadraticCurveTo(x, y + r * 0.3, x - r * 1.2, y); c.closePath(); }, snow ? '#e4edf2' : '#b3b3c4', null, [x, y - r * 0.6, r * 1.2, r * 0.8]); break; }
    case 'slide':
      shadow(c, x + 6, y + 2, 48, 9);
      for (const lx of [-36, -12]) RR(c, x + lx, y - 52, 6, 53, 2.4, '#4a90f0', 2.2);
      for (let i = 0; i < 4; i++) RR(c, x - 34, y - 12 - i * 11, 26, 4, 2, '#ffd23f', 1.8);
      shape(c, () => { c.beginPath(); c.moveTo(x - 14, y - 56); c.quadraticCurveTo(x + 12, y - 50, x + 24, y - 20); c.quadraticCurveTo(x + 30, y - 6, x + 48, y - 6); c.lineTo(x + 48, y + 2); c.quadraticCurveTo(x + 22, y + 3, x + 12, y - 16); c.quadraticCurveTo(x + 2, y - 40, x - 14, y - 44); c.closePath(); }, '#ff5a4d', null, [x + 16, y - 28, 34, 30]);
      RR(c, x - 40, y - 60, 32, 10, 4, '#6fdc7a', 2.4); poly(c, [[x - 42, y - 78], [x - 24, y - 96], [x - 6, y - 78]], '#ffd23f', 2.4); RR(c, x - 38, y - 78, 4, 20, 1, '#4a90f0', 1.8); RR(c, x - 14, y - 78, 4, 20, 1, '#4a90f0', 1.8); break;
    case 'swings': {
      shadow(c, x, y + 2, 50, 9);
      for (const [w, col] of [[10, OUT], [5.4, '#5ec46f']]) { line(c, w, col, [[x - 46, y], [x - 36, y - 66], [x - 26, y]]); line(c, w, col, [[x + 46, y], [x + 36, y - 66], [x + 26, y]]); line(c, w, col, [[x - 38, y - 66], [x + 38, y - 66]]); }
      for (const sx of [-14, 14]) { const a = sin(t * 2 + sx) * 0.24; c.save(); c.translate(x + sx, y - 64); c.rotate(a); line(c, 1.8, OUT, [[-7, 0], [-7, 44]]); line(c, 1.8, OUT, [[7, 0], [7, 44]]); RR(c, -10, 42, 20, 6, 2.6, sx < 0 ? '#ffd23f' : '#ff6fae', 2.1); c.restore(); } break;
    }
    case 'sandbox': RR(c, x - 42, y - 34, 84, 40, 8, '#e09a58', 2.5); RR(c, x - 35, y - 28, 70, 27, 5, snow ? '#eff5fa' : '#ffe39a', 1.8); E(c, x + 12, y - 12, 16, 7, snow ? '#fff' : '#ffeeb8', 0); castle(c, x - 14, y - 5, 0.52); poly(c, [[x + 12, y - 20], [x + 26, y - 20], [x + 23, y - 6], [x + 15, y - 6]], '#4a90f0', 2); break;
    case 'picnic':
      shadow(c, x, y + 2, 42, 8); RR(c, x - 26, y - 22, 6, 24, 2, '#a86f42', 2); RR(c, x + 20, y - 22, 6, 24, 2, '#a86f42', 2);
      shape(c, () => RRp(c, x - 38, y - 34, 76, 17, 5), '#fff', () => { c.fillStyle = '#ff5a4d'; for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) if ((i + k) % 2) c.fillRect(x - 38 + i * 9, y - 34 + k * 9, 9, 9); }, [x, y - 26, 38, 9], { hl: 0 });
      blob(c, x - 14, y - 38, 9, 6, '#ff5a6a', () => { c.fillStyle = '#6fdc7a'; c.fillRect(x - 24, y - 36, 20, 6); }); RR(c, x + 6, y - 47, 14, 11, 3, '#c98a52', 2); Ci(c, x + 10, y - 48, 4, '#f0463f', 1.6); Ci(c, x + 16, y - 48, 4, '#ff9a1f', 1.6); break;
    case 'sign': {
      c.font = '700 13px Fredoka, sans-serif'; const w = c.measureText(d.text || '').width + 34;
      shadow(c, x, y + 1, 10, 3); RR(c, x - 3.4, y - 34, 6.8, 35, 2, '#96683e', 2.2);
      shape(c, () => { c.beginPath(); c.moveTo(x - w / 2, y - 56); c.lineTo(x + w / 2 - 8, y - 56); c.lineTo(x + w / 2 + 4, y - 44); c.lineTo(x + w / 2 - 8, y - 32); c.lineTo(x - w / 2, y - 32); c.closePath(); }, '#ffd98a', null, [x, y - 44, w / 2, 12], { hl: 0 });
      c.textAlign = 'center'; c.fillStyle = OUT; c.fillText(d.text || '', x - 2, y - 39.4); break;
    }
    case 'doghouse':
      shadow(c, x, y + 2, 34, 8); RR(c, x - 25, y - 34, 50, 35, 4, '#ff7a59', 2.5); c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(x - 23, y - 32, 46, 7);
      shape(c, () => { c.beginPath(); c.moveTo(x - 34, y - 28); c.quadraticCurveTo(x - 12, y - 40, x, y - 58); c.quadraticCurveTo(x + 12, y - 40, x + 34, y - 28); c.quadraticCurveTo(x, y - 36, x - 34, y - 28); c.closePath(); }, '#4a90f0', null, [x, y - 42, 32, 14]);
      c.beginPath(); c.moveTo(x - 11, y); c.lineTo(x - 11, y - 14); c.arc(x, y - 14, 11, Math.PI, 0); c.lineTo(x + 11, y); c.closePath(); fs(c, '#5a3226', 2.2); boneShape(c, x, y - 31, 9, '#fff'); break;
    case 'fence': {
      const m = Math.max(1, Math.round(d.w / 20)); shadow(c, x + d.w / 2, y + 1, d.w / 2 + 4, 4);
      RR(c, x, y - 25, d.w, 6, 2.6, '#fff', 2); RR(c, x, y - 12, d.w, 6, 2.6, '#fff', 2);
      for (let i = 0; i < m; i++) { const px = x + (i + 0.5) * d.w / m - 6.5; c.beginPath(); c.moveTo(px, y + 1); c.lineTo(px, y - 28); c.quadraticCurveTo(px, y - 32, px + 6.5, y - 37); c.quadraticCurveTo(px + 13, y - 32, px + 13, y - 28); c.lineTo(px + 13, y + 1); c.closePath(); fs(c, '#fff', 2.2); c.fillStyle = '#dfe3f0'; c.fillRect(px + 8.6, y - 28, 3.2, 28); }
      if (snow) for (let i = 0; i < m; i++) E(c, x + (i + 0.5) * d.w / m, y - 36, 6, 3, '#fff', 0); break;
    }
    case 'bowl': E(c, x, y - 4, 16, 8, '#4a90f0', 2.3); E(c, x, y - 7.6, 11.6, 4.6, '#b8733a', 1.6); for (let i = -1; i <= 1; i++) Ci(c, x + i * 5, y - 9, 2.6, '#d9924e', 1.1); break;
    case 'ball': shadow(c, x, y + 1, 10, 3.4); blob(c, x, y - 9, 10, 10, '#ff5a4d', () => { c.fillStyle = '#ffd23f'; c.fillRect(x - 12, y - 12, 24, 6); }); break;
    case 'flowers': for (let i = 0; i < (d.n || 6); i++) { const fx = x + (i - (d.n || 6) / 2) * 11, fy = y - (i % 2) * 6, q = sin(t * 1.6 + i) * 1.4; line(c, 2.4, '#3f9a4a', [[fx, fy], [fx + q * 0.4, fy - 6], [fx + q, fy - 11]], true); E(c, fx + 3.4, fy - 4, 3.4, 1.7, '#5fbf5a', 0, -0.5); flower(c, fx + q, fy - 13, ['#ff7fb0', '#ffd23f', '#a97cff', '#fff'][i % 4], 1.25); } break;
    case 'umbrella':
      shadow(c, x + 12, y + 3, 44, 12); RR(c, x - 34, y - 9, 40, 17, 4, sh(d.c, 1.55), 2.2); c.fillStyle = d.c; for (let i = 0; i < 3; i++) c.fillRect(x - 28 + i * 12, y - 7.6, 5, 14.4);
      line(c, 8, OUT, [[x + 14, y], [x + 6, y - 72]]); line(c, 3.8, '#fff', [[x + 14, y], [x + 6, y - 72]]);
      shape(c, () => { c.beginPath(); c.moveTo(x - 38, y - 58); c.bezierCurveTo(x - 32, y - 100, x + 40, y - 104, x + 52, y - 66); for (let i = 0; i < 5; i++) { const x1 = x + 52 - (i + 1) * 18, y1 = y - 66 + (i + 1) * 1.6; c.quadraticCurveTo(x1 + 9, y1 - 9, x1, y1); } c.closePath(); }, '#fff', () => { c.fillStyle = d.c; for (const [a, b, e, f] of [[-40, -22, -8, 4], [-2, 14, 6, 12], [32, 56, 14, 24]]) { c.beginPath(); c.moveTo(x + 5, y - 97); c.lineTo(x + a, y - 50); c.lineTo(x + b, y - 50); c.closePath(); c.fill(); } }, [x + 6, y - 78, 46, 20]); Ci(c, x + 5, y - 97, 3.4, '#ffd23f', 2); break;
    case 'castle': shadow(c, x, y + 2, 34, 8); castle(c, x, y, 1); break;
    case 'lifeguard': shadow(c, x, y + 2, 36, 8); for (const [a, b] of [[-28, -18], [28, 18]]) { line(c, 9, OUT, [[x + a, y], [x + b, y - 52]]); line(c, 4.6, '#fff', [[x + a, y], [x + b, y - 52]]); } for (let i = 0; i < 3; i++) RR(c, x - 24 + i * 2, y - 14 - i * 14, 48 - i * 4, 5, 2, '#fff', 2); RR(c, x - 26, y - 62, 52, 12, 4, '#ff5a4d', 2.4); RR(c, x - 22, y - 92, 44, 32, 6, '#ff7a6a', 2.4); shape(c, () => { c.beginPath(); c.moveTo(x - 36, y - 104); c.quadraticCurveTo(x, y - 128, x + 36, y - 104); c.closePath(); }, '#ffd23f', null, [x, y - 112, 36, 10]); RR(c, x - 28, y - 104, 4, 44, 1.4, '#fff', 1.8); RR(c, x + 24, y - 104, 4, 44, 1.4, '#fff', 1.8); Ci(c, x, y - 76, 9, '#fff', 2); Ci(c, x, y - 76, 4, '#ff7a6a', 1.6); break;
    case 'surf': for (const [dx, a, k] of [[-14, -0.12, '#ff6fae'], [12, 0.1, '#38c6c0']]) { c.save(); c.translate(x + dx, y); c.rotate(a); E(c, 0, 0, 10, 3, 'rgba(38,52,30,.24)', 0); shape(c, () => { c.beginPath(); c.ellipse(0, -36, 10.6, 37, 0, 0, TAU); }, k, () => { c.fillStyle = '#fff'; c.fillRect(-2, -80, 4, 90); }, [0, -36, 10, 36]); c.restore(); } break;
    case 'boat': shadow(c, x, y + 4, 46, 9); shape(c, () => { c.beginPath(); c.moveTo(x - 50, y - 22); c.quadraticCurveTo(x - 42, y + 6, x - 14, y + 5); c.lineTo(x + 20, y + 5); c.quadraticCurveTo(x + 46, y + 4, x + 54, y - 26); c.quadraticCurveTo(x, y - 12, x - 50, y - 22); c.closePath(); }, '#ff7a59', () => { c.fillStyle = '#fff'; c.fillRect(x - 60, y - 10, 120, 5); }, [x, y - 8, 50, 14], { hl: 0 }); RR(c, x - 24, y - 24, 9, 9, 2, '#c98a52', 2); break;
    case 'starfish': star(c, x, y, 9.6, '#ff9a5a', 2, hash(x, y) * 3, 0.52); for (let i = 0; i < 5; i++) { const a = -1.57 + i * 1.257 + hash(x, y) * 3; Ci(c, x + cos(a) * 4.6, y + sin(a) * 4.6, 1, '#ffe0c0', 0); } break;
    case 'shell': shape(c, () => { c.beginPath(); c.moveTo(x, y + 5); c.quadraticCurveTo(x - 13, y - 2, x - 7, y - 9); c.quadraticCurveTo(x, y - 13, x + 7, y - 9); c.quadraticCurveTo(x + 13, y - 2, x, y + 5); c.closePath(); }, '#ffd0de', () => { for (const a of [-5, 0, 5]) line(c, 1.4, '#ea8fae', [[x, y + 4], [x + a, y - 11]]); }, [x, y - 4, 10, 8], { hl: 0, lw: 2 }); break;
    case 'campfire': {
      shadow(c, x, y + 2, 36, 12); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; blob(c, x + cos(a) * 29, y - 2 + sin(a) * 13, 7, 5.6, '#a9a9ba', null, { hl: 0 }); if (i === 4) { for (const r of [-0.34, 0.34]) { c.save(); c.translate(x, y - 3); c.rotate(r); RR(c, -21, -4.6, 42, 9.2, 4.6, '#9a6238', 2.2); c.restore(); } } }
      const f = (w, h, col, ph) => { const q = sin(t * 9 + ph) * 4, q2 = sin(t * 13 + ph) * 3; c.beginPath(); c.moveTo(x - w, y - 5); c.bezierCurveTo(x - w * 1.3, y - h * 0.5, x - w * 0.2 + q2, y - h * 0.6, x + q, y - h + q2); c.bezierCurveTo(x + w * 0.4 + q2, y - h * 0.6, x + w * 1.3, y - h * 0.5, x + w, y - 5); c.quadraticCurveTo(x, y + 3, x - w, y - 5); c.closePath(); fs(c, col, w > 15 ? 2.4 : 0); };
      f(17, 52, '#ff6a2e', 0); f(12, 38, '#ffab2e', 1); f(6.4, 22, '#fff0a0', 2); break;
    }
    case 'tent': shadow(c, x, y + 3, 56, 12); shape(c, () => { c.beginPath(); c.moveTo(x - 52, y); c.quadraticCurveTo(x - 14, y - 26, x - 2, y - 70); c.quadraticCurveTo(x + 14, y - 26, x + 52, y); c.quadraticCurveTo(x, y + 8, x - 52, y); c.closePath(); }, d.c, () => { c.fillStyle = 'rgba(255,255,255,.35)'; for (const k of [-34, 26]) { c.beginPath(); c.moveTo(x - 2, y - 74); c.lineTo(x + k, y + 8); c.lineTo(x + k + 10, y + 8); c.closePath(); c.fill(); } }, [x, y - 28, 44, 34]); c.beginPath(); c.moveTo(x - 15, y + 3); c.quadraticCurveTo(x - 4, y - 14, x - 1, y - 44); c.quadraticCurveTo(x + 5, y - 14, x + 15, y + 3); c.closePath(); fs(c, n > 0.4 ? '#ffe08a' : '#5a3a4a', 2.2); line(c, 2, OUT, [[x - 2, y - 70], [x - 2, y - 82]]); poly(c, [[x - 2, y - 82], [x + 12, y - 78], [x - 2, y - 73]], '#ffd23f', 1.7); break;
    case 'log': shadow(c, x, y + 2, 34, 6); RR(c, x - 32, y - 17, 62, 18, 9, '#a86f42', 2.4); line(c, 1.6, '#7f4f2c', [[x - 18, y - 10], [x + 6, y - 11]]); line(c, 1.6, '#7f4f2c', [[x - 10, y - 5], [x + 12, y - 5]]); E(c, x + 26, y - 8, 7, 9, '#f0c890', 2.2); E(c, x + 26, y - 8, 3.4, 4.6, 'rgba(0,0,0,0)', 1.3); if (!snow) E(c, x - 18, y - 17, 9, 3, '#6fc45a', 1.6); break;
    case 'mushrooms': for (const [dx, k] of [[-14, 0.8], [13, 0.66], [0, 1.15]]) mushroom(c, x + dx, y + (k > 1 ? 4 : 0), k, d.c, n, t); break;
    case 'fountain': {
      shadow(c, x, y + 4, 62, 16); E(c, x, y - 4, 58, 20, '#d5d9e8', 2.6); E(c, x, y - 9, 50, 15.4, '#5cc8f5', 2.2); for (let i = 0; i < 3; i++) { const r = (t * 14 + i * 16) % 48; c.globalAlpha = 1 - r / 48; c.beginPath(); c.ellipse(x, y - 9, r, r * 0.3, 0, 0, TAU); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); } c.globalAlpha = 1;
      RR(c, x - 8, y - 46, 16, 38, 5, '#d5d9e8', 2.4); E(c, x, y - 46, 26, 9, '#d5d9e8', 2.4); E(c, x, y - 48.6, 20, 5.4, '#5cc8f5', 1.8);
      if (!snow) for (let i = 0; i < 9; i++) { const q = (t * 0.9 + i / 9) % 1, s = i % 2 ? 1 : -1, w = 20 + (i % 3) * 12; c.globalAlpha = 1 - q * 0.6; E(c, x + s * q * w, y - 74 + (q * q * 72 - q * 12), 2.6, 4, '#c8efff', 1.2); } c.globalAlpha = 1; line(c, 5, '#c8efff', [[x, y - 50], [x, y - 72 + sin(t * 8) * 2]]); pawPrint(c, x, y - 27, 6, '#9aa3bd'); break;
    }
    case 'bus': {
      shadow(c, x, y + 15, 13, 4); RR(c, x - 3, y - 50, 6, 65, 2, '#6a7488', 2.2);
      shape(c, () => RRp(c, x - 21, y - 84, 42, 42, 11), '#4a90f0', null, [x, y - 63, 21, 21], { hl: 0, lw: 2.6 }); RR(c, x - 14, y - 77, 28, 22, 6, '#ffd23f', 2); RR(c, x - 11, y - 74, 10, 8, 2, '#dff4ff', 1.4); RR(c, x + 1, y - 74, 10, 8, 2, '#dff4ff', 1.4); Ci(c, x - 7, y - 54, 3.6, OUT, 0); Ci(c, x + 7, y - 54, 3.6, OUT, 0); break;
    }
  }
}
function castle(c, x, y, k) {
  c.save(); c.translate(x, y); c.scale(k, k); const s = '#ffd98a';
  RR(c, -27, -22, 54, 24, 4, s, 2.3); for (const [tx, h] of [[-22, 42], [22, 42], [0, 52]]) { RR(c, tx - 11, -h, 22, h + 1, 3, s, 2.3); for (const q of [-8, 0, 8]) RR(c, tx + q - 3.4, -h - 6, 6.8, 8, 1.4, s, 2); c.fillStyle = s; c.fillRect(tx - 9.4, -h - 0.4, 18.8, 5); c.fillStyle = 'rgba(190,120,40,.2)'; c.fillRect(tx + 3, -h + 2, 6.6, h - 4); }
  c.beginPath(); c.arc(0, -8, 6, Math.PI, 0); c.lineTo(6, 1); c.lineTo(-6, 1); c.closePath(); fs(c, '#a86f42', 1.8); line(c, 1.8, OUT, [[0, -58], [0, -76]]); poly(c, [[0, -76], [14, -71], [0, -66]], '#ff5a4d', 1.8); c.restore();
}
function mushroom(c, x, y, k, col, n, t) {
  c.save(); c.translate(x, y); c.scale(k, k); shadow(c, 0, 1, 14, 4);
  if (n > 0.3) { const g = c.createRadialGradient(0, -16, 2, 0, -16, 34); g.addColorStop(0, 'rgba(160,240,255,.5)'); g.addColorStop(1, 'rgba(160,240,255,0)'); c.fillStyle = g; c.fillRect(-34, -50, 68, 68); }
  shape(c, () => { c.beginPath(); c.moveTo(-6, 1); c.quadraticCurveTo(-4, -8, -5, -14); c.lineTo(5, -14); c.quadraticCurveTo(4, -8, 6, 1); c.closePath(); }, '#fff3dd', null, [0, -7, 6, 8], { hl: 0 });
  shape(c, () => { c.beginPath(); c.moveTo(-17, -12); c.bezierCurveTo(-17, -34, 17, -34, 17, -12); c.quadraticCurveTo(0, -6, -17, -12); c.closePath(); }, col, () => { Ci(c, -7, -17, 3.4, '#fff', 0); Ci(c, 5, -22, 3, '#fff', 0); Ci(c, 11, -14, 2.4, '#fff', 0); }, [0, -18, 17, 10]); c.restore();
}
// Trampolines and giant mushrooms. sq is how squashed it is right now (0 to 1).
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

function drawLamp(c, x, y, n) {
  shadow(c, x, y + 1, 10, 3.6); RR(c, x - 7, y - 8, 14, 9, 3, '#46506e', 2.2); RR(c, x - 3, y - 68, 6, 62, 2.4, '#56618a', 2.2); RR(c, x - 6, y - 40, 12, 5, 2, '#46506e', 1.8);
  shape(c, () => { c.beginPath(); c.moveTo(x - 8, y - 68); c.lineTo(x - 11, y - 88); c.lineTo(x + 11, y - 88); c.lineTo(x + 8, y - 68); c.closePath(); }, n > 0.2 ? '#fff3a0' : '#fff8e4', null, [x, y - 78, 11, 10], { hl: 0 }); shape(c, () => { c.beginPath(); c.moveTo(x - 15, y - 86); c.quadraticCurveTo(x - 4, y - 92, x, y - 102); c.quadraticCurveTo(x + 4, y - 92, x + 15, y - 86); c.closePath(); }, '#46506e', null, [x, y - 92, 14, 7]); Ci(c, x, y - 103, 2.6, '#ffd23f', 1.7);
}
function drawPoop(c, p, t) {
  const x = p.x, y = p.y, q = sin(t * 3 + p.id) * 0.04; c.save(); c.translate(x, y); c.scale(1 + q, 1 - q); shadow(c, 0, 2, 12, 3.6);
  puff(c, [[-5, -3.4, 5], [5, -3.4, 5], [0, -3.6, 5.4]], '#a86a3a', { hl: 0, lw: 2 }); puff(c, [[0, -9.4, 5.6]], '#b87842', { lw: 2 }); c.beginPath(); c.moveTo(-3.6, -13); c.quadraticCurveTo(-1, -21, 4, -20); c.quadraticCurveTo(1.4, -17, 3.8, -13); c.closePath(); fs(c, '#c98850', 1.9);
  window.ART.eyes(c, 0.6, -7.4, 3, 2, { blink: (t * 0.4 + p.id * 0.13) % 1 > 0.95 }); line(c, 1.3, OUT, [[-1.4, -4], [0.6, -2.6], [2.6, -4]], true); c.restore();
  c.lineWidth = 1.8; c.lineCap = 'round'; c.strokeStyle = 'rgba(130,180,80,.75)'; for (const i of [-1, 1]) { c.beginPath(); c.moveTo(x + i * 9, y - 18); c.quadraticCurveTo(x + i * 9 + sin(t * 3 + i) * 5, y - 24, x + i * 9, y - 31); c.stroke(); }
}
function drawGift(c, x, y, t, i, big) {
  const cols = [['#ff5a6a', '#ffd23f'], ['#4a90f0', '#fff'], ['#6fdc7a', '#ff6fae'], ['#a97cff', '#ffd23f']][i % 4], k = big ? 1.7 : 1, q = abs(sin(t * 3 + i)) * 5, s = 1 + sin(t * 6 + i * 2) * 0.03;
  c.save(); c.translate(x, y); c.scale(k, k); shadow(c, 0, 1, 18 - q, 5.4); c.translate(0, -q); c.scale(1 / s, s); if (big) c.rotate(sin(t * 9) * 0.04);
  RR(c, -15, -25, 30, 26, 4, cols[0], 2.4); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(6, -23, 7.6, 22); RR(c, -4, -25, 8, 26, 0, cols[1], 1.8); RR(c, -18, -34, 36, 11, 4, sh(cols[0], 1.16), 2.4); RR(c, -4.4, -34, 8.8, 11, 0, cols[1], 1.8);
  for (const e of [-1, 1]) { E(c, e * 8, -39, 8, 5, cols[1], 2.1, e * -0.4); E(c, e * 8, -39, 3.4, 1.8, sh(cols[0], 0.8), 0, e * -0.4); } Ci(c, 0, -37, 3.6, cols[1], 2); c.restore();
}
function drawBalloon(c, x, y, col, t, k) { c.save(); c.translate(x, y); c.rotate(sin(t * 1.5 + x * 0.01) * 0.1); c.scale(k || 1, k || 1); c.beginPath(); c.moveTo(0, 21); c.quadraticCurveTo(6 + sin(t * 3) * 4, 36, 0, 50); c.lineWidth = 1.8; c.strokeStyle = OUT; c.stroke(); poly(c, [[-4, 23], [0, 17], [4, 23]], sh(col, 0.8), 2); shape(c, () => { c.beginPath(); c.moveTo(0, 20); c.bezierCurveTo(-25, 6, -20, -23, 0, -23); c.bezierCurveTo(20, -23, 25, 6, 0, 20); c.closePath(); }, col, null, [0, -3, 18, 20]); E(c, -7, -11, 3.4, 6, 'rgba(255,255,255,.75)', 0, 0.5); c.restore(); }
function drawTreat(c, x, y, s) { boneShape(c, x, y - 5, 8 * (s || 1), '#ffdf9a'); }
function drawCoin(c, x, y, r, t) { const k = Math.max(0.16, abs(cos(t * 5))); E(c, x, y, r * k, r, '#ffc21f', 2); if (k > 0.4) { E(c, x, y, r * 0.72 * k, r * 0.72, '#ffdf6a', 0); c.save(); c.translate(x, y); c.scale(k, 1); pawPrint(c, 0, -r * 0.06, r * 0.5, '#d98a10'); c.restore(); } }

// ================= BUILDINGS (pre-drawn sprites) =================
const SPR = 2, PAD = 56, PADT = 96, PADB = 50;
const spriteCache = new Map();
function buildingSprite(b) {
  if (spriteCache.has(b)) return spriteCache.get(b);
  const cv = document.createElement('canvas'); cv.width = (b.w + PAD * 2) * SPR; cv.height = (b.h + PADT + PADB) * SPR;
  const c = cv.getContext('2d'); c.scale(SPR, SPR); c.translate(PAD, PADT);
  const info = { cv, wins: [], roof: null, chimney: null, w: b.w + PAD * 2, h: b.h + PADT + PADB };
  ({ house, home: house, realty: house, apt: apartment, shop, race: raceStand, pond })[b.type](c, b, info);
  spriteCache.set(b, info); return info;
}
function drawBuildingSprite(c, b) { const s = buildingSprite(b); c.drawImage(s.cv, b.x - PAD, b.y - PADT, s.w, s.h); return s; }
function groundShade(c, w, h) { c.fillStyle = 'rgba(38,52,30,.24)'; c.beginPath(); c.moveTo(0, h - 40); c.lineTo(w, h - 60); c.lineTo(w + 34, h - 16); c.quadraticCurveTo(w + 36, h + 8, w + 14, h + 9); c.lineTo(4, h + 9); c.closePath(); c.fill(); }
function windowAt(c, x, y, w, h, o, info) {
  o = o || {}; const arch = o.arch, path = (g) => { c.beginPath(); if (arch) { c.moveTo(x - g, y + h + g); c.lineTo(x - g, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2 + g, Math.PI, 0); c.lineTo(x + w + g, y + h + g); c.closePath(); } else RRp(c, x - g, y - g, w + g * 2, h + g * 2, 5); };
  if (o.shutter) for (const s of [x - 13, x + w + 3]) { RR(c, s, y + (arch ? 5 : -1), 10, h - (arch ? 4 : -2), 3, o.shutter, 2.1); for (let i = 0; i < 3; i++) line(c, 1.4, sh(o.shutter, 0.7), [[s + 3, y + 12 + i * 7], [s + 7, y + 12 + i * 7]]); }
  path(4); fs(c, '#fff', 2.4); c.save(); path(0); c.fillStyle = '#7fd0f7'; c.fill(); c.clip(); c.fillStyle = '#b5e8ff'; c.beginPath(); c.moveTo(x - 2, y + h * 0.8); c.lineTo(x + w * 0.8, y - 4); c.lineTo(x + w * 1.2, y - 4); c.lineTo(x + w * 0.2, y + h + 4); c.lineTo(x - 4, y + h + 4); c.fill();
  if (o.curtain) { c.fillStyle = o.curtain; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + w / 2 + s * w / 2, y - 4); c.lineTo(x + w / 2 + s * w * 0.12, y - 4); c.quadraticCurveTo(x + w / 2 + s * w * 0.42, y + h * 0.4, x + w / 2 + s * w / 2, y + h * 0.7); c.closePath(); c.fill(); } }
  c.fillStyle = '#fff'; c.fillRect(x + w / 2 - 1.6, y - 4, 3.2, h + 8); c.fillRect(x - 2, y + h * 0.52, w + 4, 3.2); c.restore(); path(0); c.lineWidth = 1.6; c.strokeStyle = OUT; c.stroke();
  info.wins.push([x, y, w, h, arch]);
  if (o.box) { for (let i = 0; i < 5; i++) { E(c, x - 2 + i * (w + 4) / 4, y + h + 3, 5, 3.6, '#4fb757', 0); } for (let i = 0; i < 4; i++) flower(c, x + 1 + i * (w - 2) / 3, y + h + 1, ['#ff7fb0', '#ffd23f', '#fff', '#a97cff'][(i + Math.floor(x)) % 4], 1); RR(c, x - 6, y + h + 4, w + 12, 9, 3, '#c98a52', 2.2); }
}
function shingles(c, x0, x1, y0, y1, col) {
  for (let yy = y0, r = 0; yy < y1; yy += 15, r++) for (let xx = x0 + (r % 2) * 12; xx < x1; xx += 24) { const h = hash(xx, yy); if (h < 0.36) { c.fillStyle = h < 0.16 ? sh(col, 1.18) : sh(col, 0.86); c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + 24, yy); c.lineTo(xx + 24, yy + 8); c.arc(xx + 12, yy + 7, 12, 0, Math.PI); c.closePath(); c.fill(); } c.beginPath(); c.arc(xx + 12, yy + 6, 12, 0.15, Math.PI - 0.15); c.lineWidth = 2; c.strokeStyle = sh(col, 0.72); c.stroke(); }
}
function house(c, b, info) {
  const w = b.w, h = b.h, wt = Math.round(h * 0.42), roofC = b.type === 'realty' ? '#4dbd6a' : b.color, wc = b.type === 'realty' ? '#fff3cf' : mix(b.color, '#fff6e2', 0.8);
  groundShade(c, w, h);
  // tilted chimney
  c.save(); c.translate(w * 0.78, -4); c.rotate(0.07); RR(c, -13, -44, 26, 56, 3, '#d9765a', 2.6); for (let i = 0; i < 4; i++) line(c, 1.8, '#a85040', [[-8 + (i % 2) * 8, -30 + i * 9], [-1 + (i % 2) * 8, -30 + i * 9]]); RR(c, -18, -52, 36, 12, 4, '#b05a46', 2.5); c.restore(); info.chimney = [w * 0.78 + 3, -54];
  // walls, a little wider at the bottom
  shape(c, () => { c.beginPath(); c.moveTo(8, wt - 8); c.lineTo(w - 8, wt - 8); c.quadraticCurveTo(w - 3, h * 0.7, w + 2, h - 4); c.quadraticCurveTo(w + 1, h, w - 4, h); c.lineTo(4, h); c.quadraticCurveTo(-1, h, -2, h - 4); c.quadraticCurveTo(3, h * 0.7, 8, wt - 8); c.closePath(); }, wc, () => {
    for (let i = 0; i < 14; i++) { const x = 14 + hash(i, w) * (w - 50), y = wt + 26 + hash(w, i) * (h - wt - 50); line(c, 2, sh(wc, 0.87), [[x, y], [x + 14 + hash(i, i) * 14, y]]); }
    for (let x = -10; x < w + 10; x += 22) RR(c, x, h - 15, 22, 18, 5, x % 44 ? '#c3c6d8' : '#d3d6e4', 1.8);
    c.fillStyle = 'rgba(84,28,84,.2)'; c.fillRect(-10, wt - 10, w + 20, 26);
  }, [w / 2, (wt + h) / 2, w * 0.62, (h - wt) * 0.8], { hl: 0, lw: 2.8 });
  // windows
  const cols = Math.max(2, Math.floor(w / 80));
  for (let i = 0; i < cols; i++) { const cx = (i + 0.5) * w / cols; if (abs(cx - w / 2) < 44) continue; windowAt(c, cx - 16, wt + 24, 32, 36, { shutter: sh(roofC, 0.92), box: true, arch: true, curtain: 'rgba(255,255,255,.55)' }, info); }
  // big swoopy roof
  const roof = () => { c.beginPath(); c.moveTo(-28, wt + 16); c.quadraticCurveTo(-2, wt - 6, 16, -12); c.quadraticCurveTo(w / 2, -24, w - 16, -12); c.quadraticCurveTo(w + 2, wt - 6, w + 28, wt + 16); c.quadraticCurveTo(w * 0.75, wt + 6, w / 2, wt + 7); c.quadraticCurveTo(w * 0.25, wt + 6, -28, wt + 16); c.closePath(); };
  shape(c, roof, roofC, () => {
    shingles(c, -34, w + 34, -12, wt + 14, roofC);
    c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(14, -14); c.quadraticCurveTo(w / 2, -26, w - 14, -14); c.lineTo(w - 12, -6); c.quadraticCurveTo(w / 2, -18, 12, -6); c.fill();
    c.fillStyle = 'rgba(84,28,84,.2)'; c.beginPath(); c.moveTo(-34, wt + 18); c.quadraticCurveTo(w * 0.25, wt + 8, w / 2, wt + 8); c.quadraticCurveTo(w * 0.75, wt + 8, w + 34, wt + 18); c.lineTo(w + 20, wt + 3); c.quadraticCurveTo(w * 0.75, wt - 5, w / 2, wt - 4); c.quadraticCurveTo(w * 0.25, wt - 5, -20, wt + 3); c.fill();
  }, [w / 2, wt / 2, w * 0.8, wt], { hl: 0, lw: 3 });
  info.roof = [16, w - 16, -14];
  // round paw window in the roof
  if (b.type !== 'realty') { Ci(c, w / 2, wt * 0.4, 21, '#fff', 2.7); Ci(c, w / 2, wt * 0.4, 15, sh(roofC, 1.5), 2); pawPrint(c, w / 2, wt * 0.4 + 1, 10, sh(roofC, 0.78)); }
  // front door with a porch roof
  const dx = w / 2 - 20, dy = h - 62;
  RR(c, dx - 12, h - 7, 64, 10, 4, '#d3d6e4', 2.2); RR(c, dx - 7, h - 1, 54, 9, 4, '#e6e8f2', 2.2);
  const doorC = b.type === 'home' ? '#ff5a4d' : ['#2fb5ac', '#ff5a4d', '#4a90f0', '#4dbd6a', '#f5a83a'][(b.name || 'x').length % 5];
  const arch = (px, py, pw, ph) => { c.beginPath(); c.moveTo(px, py + ph); c.lineTo(px, py + pw / 2); c.arc(px + pw / 2, py + pw / 2, pw / 2, Math.PI, 0); c.lineTo(px + pw, py + ph); c.closePath(); };
  arch(dx - 5, dy - 5, 50, 63); fs(c, '#fff', 2.5); shape(c, () => arch(dx, dy, 40, 57), doorC, () => { line(c, 1.8, sh(doorC, 0.74), [[dx + 13, dy], [dx + 13, dy + 60]]); line(c, 1.8, sh(doorC, 0.74), [[dx + 27, dy], [dx + 27, dy + 60]]); }, [w / 2, dy + 28, 20, 30], { hl: 0, lw: 2.5 });
  Ci(c, w / 2, dy + 18, 9.4, '#b5e8ff', 2.2); c.fillStyle = '#fff'; c.fillRect(w / 2 - 1.2, dy + 9.4, 2.4, 17); c.fillRect(w / 2 - 8.6, dy + 16.8, 17.2, 2.4); Ci(c, dx + 32, dy + 38, 3.4, '#ffd23f', 1.8);
  shape(c, () => { c.beginPath(); c.moveTo(dx - 17, dy + 2); c.quadraticCurveTo(w / 2 - 10, dy - 10, w / 2, dy - 27); c.quadraticCurveTo(w / 2 + 10, dy - 10, dx + 57, dy + 2); c.quadraticCurveTo(w / 2, dy - 8, dx - 17, dy + 2); c.closePath(); }, sh(roofC, 0.9), null, [w / 2, dy - 12, 36, 14], { hl: 0, lw: 2.5 });
  if (b.type === 'home') { window.ART.pathHeart ? (c.lineWidth = 2.4, c.strokeStyle = OUT, window.ART.pathHeart(c, w / 2, dy - 33, 8.4, '#ff5a7a'), c.stroke()) : 0; RR(c, dx - 3, h + 10, 46, 10, 4, '#ffd23f', 2.2); pawPrint(c, w / 2, h + 15, 3.4, '#c98a10'); }
  if (b.type === 'realty') {
    RR(c, w / 2 - 74, wt * 0.1, 148, 34, 11, '#fff', 2.8); RR(c, w / 2 - 68, wt * 0.1 + 5, 136, 24, 8, '#4dbd6a', 0); c.font = '700 16px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('HOMES FOR SALE', w / 2, wt * 0.1 + 22.4);
    c.save(); c.translate(w * 0.2, -34); c.rotate(-0.06); RR(c, -20, -8, 40, 30, 3, '#ff7a59', 2.5); poly(c, [[-28, -6], [0, -30], [28, -6]], '#4a90f0', 2.6); RR(c, -6, 4, 12, 18, 2, '#fff', 2); c.restore();
  }
  bush(c, 16, h + 6, 15, '#4fb05a', '#ff7fb0'); bush(c, w - 16, h + 6, 15, '#4fb05a', '#ffd23f');
}
function apartment(c, b, info) {
  const w = b.w, h = b.h, wc = b.color; groundShade(c, w, h);
  shape(c, () => RRp(c, 0, 8, w, h - 8, 8), wc, () => { for (let i = 0; i < 40; i++) { const x = hash(i, 9) * w, y = 26 + hash(9, i) * (h - 40); RR(c, x, y, 17, 8, 2, hash(i, i) > 0.5 ? sh(wc, 1.16) : sh(wc, 0.9), 0); } c.fillStyle = 'rgba(84,28,84,.18)'; c.fillRect(0, 8, w, 18); c.fillStyle = sh(wc, 0.72); c.fillRect(0, h - 12, w, 12); }, [w / 2, h / 2, w * 0.62, h * 0.62], { hl: 0, lw: 2.8 });
  RR(c, 22, -30, 42, 26, 4, '#c9cede', 2.4); Ci(c, 43, -17, 8, '#9aa3bd', 2); line(c, 2, '#6a7488', [[37, -17], [49, -17]]); line(c, 2, '#6a7488', [[43, -23], [43, -11]]);
  if (w > 180) { for (const x of [w - 72, w - 42]) RR(c, x, -20, 5, 20, 1, '#8a5a36', 1.8); shape(c, () => RRp(c, w - 78, -56, 47, 38, 5), '#c98a52', () => { for (let i = 0; i < 4; i++) line(c, 1.7, '#9a6238', [[w - 70 + i * 11, -56], [w - 70 + i * 11, -18]]); }, [w - 54, -38, 24, 20], { hl: 0 }); poly(c, [[w - 84, -54], [w - 54, -78], [w - 25, -54]], '#ff5a4d', 2.5); }
  RR(c, -9, -8, w + 18, 25, 7, sh(wc, 1.5), 2.8); for (let x = 4; x < w; x += 24) RR(c, x, 4, 12, 7, 3, sh(wc, 1.2), 0);
  info.roof = [-6, w + 6, -8];
  const cols = Math.max(2, Math.floor((w - 20) / 66)), rows = Math.max(2, Math.floor((h - 88) / 62));
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
    const cx = 10 + (i + 0.5) * (w - 20) / cols, cy = 38 + r * 62; if (r === rows - 1 && abs(cx - w / 2) < 52) continue;
    windowAt(c, cx - 16, cy, 32, 33, { box: (r + i) % 2 === 1, curtain: ['rgba(255,150,170,.75)', 'rgba(255,255,255,.6)', 'rgba(150,200,255,.75)'][(r * 2 + i) % 3] }, info);
    if ((r + i) % 2 === 0) { RR(c, cx - 25, cy + 33, 50, 8, 3, '#fff', 2.1); for (let k = 0; k < 6; k++) RR(c, cx - 23 + k * 8.8, cy + 21, 3.4, 13, 1, '#fff', 1.5); RR(c, cx - 26, cy + 17, 52, 5, 2, '#fff', 2); }
  }
  const ex = w / 2 - 30, ey = h - 64;
  RR(c, ex - 5, ey - 4, 70, 68, 6, '#fff', 2.5); RR(c, ex, ey, 60, 64, 4, '#7fd0f7', 2.2); c.fillStyle = '#b5e8ff'; poly(c, [[ex + 4, ey + 50], [ex + 40, ey + 2], [ex + 56, ey + 2], [ex + 14, ey + 62], [ex + 4, ey + 62]], '#b5e8ff', 0); c.fillStyle = '#fff'; c.fillRect(w / 2 - 2, ey, 4, 64); Ci(c, w / 2 - 8, ey + 36, 2.6, '#ffd23f', 1.5); Ci(c, w / 2 + 8, ey + 36, 2.6, '#ffd23f', 1.5);
  awning(c, ex - 16, ey - 24, 92, 5, '#ff5a4d', 14); RR(c, ex - 12, h - 5, 84, 10, 4, '#d3d6e4', 2.2);
  bush(c, 16, h + 5, 14, '#4fb05a', '#ffd23f'); bush(c, w - 16, h + 5, 14, '#4fb05a', '#ff7fb0');
}
function awning(c, x, y, w, n, col, drop) {
  const s = w / n; for (let i = 0; i < n; i++) { const x0 = x + i * s; c.beginPath(); c.moveTo(x0 + (i === 0 ? 5 : 0), y); c.lineTo(x0 + s - (i === n - 1 ? 5 : 0), y); c.lineTo(x0 + s, y + drop); c.arc(x0 + s / 2, y + drop, s / 2, 0, Math.PI); c.closePath(); fs(c, i % 2 ? '#fff' : col, 2.3); c.save(); c.clip(); c.fillStyle = 'rgba(84,28,84,.14)'; c.fillRect(x0, y + drop - 2, s, s); c.restore(); }
}
function shop(c, b, info) {
  const w = b.w, h = b.h, wt = 44, wc = '#c8f3ec'; groundShade(c, w, h);
  // a giant puppy watches over the shop
  c.save(); c.translate(w / 2, -22); for (const s of [-1, 1]) { c.save(); c.translate(s * 41, -26); c.rotate(-s * 0.32); blob(c, 0, 12, 13, 25, '#a8652e'); c.restore(); } blob(c, 0, -4, 47, 41, '#f0b05a', () => { E(c, 0, 18, 26, 22, '#fff0d2', 0); E(c, -17, -12, 13, 15, '#fff0d2', 0); }); if (window.ART.eyes) { window.ART.eyes(c, 0, -10, 17, 9.4, {}); window.ART.cheeks(c, 0, 5, 31, 7.4); } E(c, 0, 0, 8, 5.6, '#2a1a18', 0); E(c, -2.4, -2, 2.6, 1.4, '#fff', 0); line(c, 3, OUT, [[-9, 9], [-4, 14], [0, 8]], true); line(c, 3, OUT, [[0, 8], [4, 14], [9, 9]], true); c.restore();
  shape(c, () => RRp(c, 0, wt - 10, w, h - wt + 10, 8), wc, () => { for (let x = 0; x < w; x += 28) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x, 0, 14, h); } c.fillStyle = '#2fb5ac'; c.fillRect(0, h - 14, w, 14); c.fillStyle = 'rgba(84,28,84,.16)'; c.fillRect(0, wt + 6, w, 34); }, [w / 2, h / 2, w * 0.66, h * 0.7], { hl: 0, lw: 2.8 });
  RR(c, -14, -8, w + 28, wt + 4, 13, '#2fb5ac', 3); RR(c, -7, -3, w + 14, 9, 5, 'rgba(255,255,255,.3)', 0);
  c.font = '700 29px Fredoka, sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = OUT; c.strokeText('PET SHOP', w / 2, 24); c.fillStyle = '#fff'; c.fillText('PET SHOP', w / 2, 24); pawPrint(c, 34, 16, 10, '#ffd23f'); pawPrint(c, w - 34, 16, 10, '#ffd23f');
  info.roof = [-14, w + 14, -8];
  const ay = wt + 1; awning(c, -4, ay, w + 8, 10, '#ff7a59', 17);
  for (const [sx, k] of [[16, 0], [w - 104, 1]]) {
    RR(c, sx - 5, ay + 41, 98, 74, 8, '#fff', 2.6); c.save(); RRp(c, sx, ay + 46, 88, 64, 5); c.fillStyle = '#7fd0f7'; c.fill(); c.clip(); poly(c, [[sx, ay + 100], [sx + 60, ay + 40], [sx + 84, ay + 40], [sx + 10, ay + 120]], '#b5e8ff', 0); RR(c, sx - 4, ay + 98, 98, 20, 0, '#ffe39a', 2); c.restore(); RRp(c, sx, ay + 46, 88, 64, 5); c.lineWidth = 2; c.strokeStyle = OUT; c.stroke();
    info.wins.push([sx, ay + 46, 88, 52]);
    if (k) { blob(c, sx + 25, ay + 88, 12, 12, '#ff5a4d', () => { c.fillStyle = '#ffd23f'; c.fillRect(sx, ay + 84, 60, 6); }); RR(c, sx + 46, ay + 72, 25, 28, 4, '#a97cff', 2.2); boneShape(c, sx + 58, ay + 86, 5, '#fff'); } else { blob(c, sx + 28, ay + 86, 15, 13, '#c98a52'); Ci(c, sx + 16, ay + 74, 5, '#c98a52', 2); Ci(c, sx + 40, ay + 74, 5, '#c98a52', 2); if (window.ART.eyes) window.ART.eyes(c, sx + 28, ay + 84, 5, 2.8, {}); E(c, sx + 28, ay + 91, 3, 2, OUT, 0); E(c, sx + 66, ay + 97, 13, 5, '#4a90f0', 2.2); E(c, sx + 66, ay + 94, 9, 3, '#b8733a', 1.4); }
  }
  const dx = w / 2 - 23; RR(c, dx - 5, h - 77, 56, 77, 8, '#fff', 2.6); RR(c, dx, h - 72, 46, 72, 5, '#ff7a59', 2.4); RR(c, dx + 7, h - 64, 32, 34, 5, '#b5e8ff', 2.1); pawPrint(c, w / 2, h - 47, 10, '#fff'); Ci(c, dx + 38, h - 22, 3.4, '#ffd23f', 1.8); RR(c, dx - 10, h - 5, 66, 11, 4, '#d3d6e4', 2.2);
  for (const px of [dx - 20, dx + 66]) { bush(c, px, h - 14, 11, '#4fb757', '#ff7fb0'); RR(c, px - 11, h - 18, 22, 19, 5, '#ff9a5a', 2.3); }
}
function raceStand(c, b, info) {
  const w = b.w, h = b.h; groundShade(c, w, h);
  shape(c, () => RRp(c, 0, 40, w, h - 40, 10), '#ffe9bd', () => { for (let x = 0; x < w; x += 32) { c.fillStyle = 'rgba(255,122,89,.2)'; c.fillRect(x, 40, 16, h); } c.fillStyle = 'rgba(84,28,84,.18)'; c.fillRect(0, 60, w, 24); }, [w / 2, h / 2 + 20, w * 0.66, h * 0.6], { hl: 0, lw: 2.8 });
  for (const s of [18, w - 24]) { RR(c, s, -56, 6, 80, 2, '#fff', 2.1); for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { c.fillStyle = (i + k) % 2 ? '#fff' : OUT; c.fillRect(s + 6 + i * 9, -55 + k * 8, 9, 8); } RRp(c, s + 6, -55, 36, 24, 1); c.lineWidth = 2.2; c.strokeStyle = OUT; c.stroke(); }
  RR(c, -16, 2, w + 32, 52, 14, '#ff5a4d', 3); RR(c, -8, 7, w + 16, 11, 6, 'rgba(255,255,255,.28)', 0);
  c.font = '700 32px Fredoka, sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 7.4; c.strokeStyle = OUT; c.strokeText('PET RACES', w / 2, 39); c.fillStyle = '#ffd23f'; c.fillText('PET RACES', w / 2, 39); info.roof = [-16, w + 16, 2];
  trophy(c, w / 2, 1, 1.15);
  for (let i = 0; i < 12; i++) poly(c, [[4 + i * (w - 8) / 12, 55], [4 + (i + 1) * (w - 8) / 12, 55], [4 + (i + 0.5) * (w - 8) / 12, 73]], ['#ffd23f', '#5ab8ff', '#6fdc7a', '#ff6fae'][i % 4], 1.9);
  for (const sx of [22, w - 88]) windowAt(c, sx, 92, 66, 48, { box: true }, info);
  const dx = w / 2 - 27; RR(c, dx - 5, h - 87, 64, 87, 8, '#fff', 2.6); c.save(); RRp(c, dx, h - 82, 54, 82, 5); c.fillStyle = '#5a3a6a'; c.fill(); c.clip(); for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) { c.fillStyle = (i + k) % 2 ? '#fff' : '#2f3550'; c.fillRect(dx + i * 9, h - 82 + k * 9, 9, 9); } c.restore(); RRp(c, dx, h - 82, 54, 82, 5); c.lineWidth = 2.4; c.strokeStyle = OUT; c.stroke(); RR(c, dx - 8, h - 4, 70, 10, 4, '#e09a58', 2.3);
}
function trophy(c, x, y, k, col) { c.save(); c.translate(x, y); c.scale(k, k); col = col || '#ffd23f'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 14, -26, 7, 0, TAU); c.lineWidth = 7.4; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 3.2; c.strokeStyle = col; c.stroke(); } RR(c, -12, -6, 24, 8, 3, '#8a5a36', 2.2); RR(c, -3.4, -15, 6.8, 10, 1, col, 2.1); shape(c, () => { c.beginPath(); c.moveTo(-15, -38); c.lineTo(15, -38); c.quadraticCurveTo(14, -14, 0, -12); c.quadraticCurveTo(-14, -14, -15, -38); c.closePath(); }, col, () => star(c, 0, -26, 7, '#fff', 0), [0, -26, 15, 13]); c.restore(); }
function pond(c, b, info) {
  const cx = b.w / 2, cy = b.h / 2, rx = b.w / 2, ry = b.h / 2;
  E(c, cx, cy + 4, rx + 18, ry + 16, '#f0d590', 2.8);
  E(c, cx, cy, rx, ry, '#3fb0ea', 2.8); E(c, cx, cy - 5, rx - 12, ry - 13, '#5cc8f5', 0); E(c, cx - 14, cy - 13, rx - 42, ry - 33, '#7ddcff', 0);
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, k = 0.8 + hash(i, 3) * 0.5; blob(c, cx + cos(a) * (rx + 13), cy + 4 + sin(a) * (ry + 11), 11 * k, 8 * k, i % 3 ? '#b8bccf' : '#cdd1e0'); }
  for (const [lx, ly, r] of [[0.2, 0.62, 15], [0.72, 0.24, 13], [0.82, 0.62, 16], [0.36, 0.22, 11], [0.6, 0.84, 12]]) { const x = lx * b.w, y = ly * b.h; c.beginPath(); c.moveTo(x, y); c.ellipse(x, y, r, r * 0.66, 0, 0.5, TAU - 0.1); c.closePath(); fs(c, '#5ec46f', 2.1); line(c, 1.4, '#3f9a4a', [[x, y], [x - r * 0.6, y - r * 0.2]]); }
  for (const [lx, ly, k] of [[0.72, 0.2, '#ff8fc0'], [0.2, 0.58, '#fff']]) for (let i = 0; i < 5; i++) E(c, lx * b.w + (i - 2) * 4, ly * b.h - 4 - (2 - abs(i - 2)) * 2, 3, 5.6, k, 1.4, (i - 2) * 0.35);
  for (const [a, q] of [[-rx * 0.86, ry * 0.3], [rx * 0.84, -ry * 0.44]]) for (let i = 0; i < 5; i++) { const x = cx + a + i * 7 - 14, y = cy + q, l = (i - 2) * 2.4; line(c, 5, OUT, [[x, y + 12], [x + l, y - 22]]); line(c, 2.4, '#4fb757', [[x, y + 12], [x + l, y - 22]]); if (i % 2) RR(c, x + l - 3.6, y - 36, 7.2, 18, 3.6, '#a0683e', 2); }
}

// ================= GROUND (drawn once in chunks) =================
const CH = 512, MARGIN = 90, chunks = new Map();
let chunkScale = 1;
const hasChunk = (ix, iy, snow, scale) => scale === chunkScale && chunks.has(ix + ',' + iy + (snow ? 's' : ''));
function groundChunk(ix, iy, snow, scale) {
  if (scale !== chunkScale) { chunks.clear(); chunkScale = scale; }
  const key = ix + ',' + iy + (snow ? 's' : ''); let ch = chunks.get(key);
  if (ch) { chunks.delete(key); chunks.set(key, ch); return ch; }
  ch = document.createElement('canvas'); ch.width = ch.height = Math.round(CH * scale);
  const c = ch.getContext('2d', { alpha: false }); c.scale(scale, scale); c.translate(-ix * CH, -iy * CH);
  paintGround(c, ix * CH, iy * CH, ix * CH + CH, iy * CH + CH, snow);
  chunks.set(key, ch); while (chunks.size > 26) chunks.delete(chunks.keys().next().value);
  return ch;
}
function wobble(c, x, y, r, seed, sq) { c.beginPath(); const N = 9, pts = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, q = r * (0.72 + hash(seed + i, seed) * 0.5); pts.push([x + cos(a) * q, y + sin(a) * q * (sq || 0.7)]); } for (let i = 0; i < N; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % N]; const mx = (ax + bx) / 2, my = (ay + by) / 2; if (!i) { const [zx, zy] = pts[N - 1]; c.moveTo((zx + ax) / 2, (zy + ay) / 2); } c.quadraticCurveTo(ax, ay, mx, my); } c.closePath(); }
const hits = (x0, y0, x1, y1, x, y, w, h, m) => x - m < x1 && x + w + m > x0 && y - m < y1 && y + h + m > y0;
const woodsEdge = x => P.WOODS_Y + sin(x / 90) * 13 + sin(x / 37) * 6;
function paintGround(c, x0, y0, x1, y1, snow) {
  const grass = snow ? '#edf6fb' : '#8fdb63', dark = snow ? '#dfecf5' : '#80cf57', light = snow ? '#fafdff' : '#a4e677';
  c.fillStyle = grass; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  const woods = y1 > P.WOODS_Y - 40;
  // crisp patches of lighter and darker grass
  const S = 170, loop = (step, pad, fn) => { for (let gx = Math.floor((x0 - pad) / step) * step; gx < x1 + pad; gx += step) for (let gy = Math.floor((y0 - pad) / step) * step; gy < y1 + pad; gy += step) fn(gx, gy); };
  loop(S, S, (gx, gy) => { const h = hash(gx, gy); if (h < 0.7) { c.fillStyle = h < 0.36 ? dark : light; wobble(c, gx + hash(gy, gx) * S, gy + h * S, 44 + h * 80, gx * 0.13 + gy * 0.7); c.fill(); } });
  if (woods) {
    const wg = snow ? '#e3eef4' : '#5cb765';
    c.beginPath(); c.moveTo(x0 - 40, y1 + 40); for (let x = Math.floor((x0 - 60) / 26) * 26; x <= x1 + 60; x += 26) c.quadraticCurveTo(x - 13, woodsEdge(x) - 11, x, woodsEdge(x)); c.lineTo(x1 + 60, y1 + 40); c.closePath(); c.save(); c.lineWidth = 12; c.strokeStyle = snow ? '#d5e4ee' : '#6fc866'; c.stroke(); c.fillStyle = wg; c.fill(); c.clip();
    loop(S, S, (gx, gy) => { const h = hash(gx + 7, gy); c.fillStyle = h < 0.45 ? (snow ? '#d5e4ee' : '#4fa65c') : (snow ? '#f4fafd' : '#6bc56e'); wobble(c, gx + hash(gy, gx) * S, gy + h * S, 40 + h * 70, gx * 0.17 + gy); c.fill(); });
    if (!snow) loop(46, 46, (gx, gy) => { const h = hash(gx * 1.7, gy); if (h > 0.6) { c.save(); c.translate(gx + h * 40, gy + hash(gy, gx) * 40); c.rotate(h * 20); E(c, 0, 0, 5, 2.6, ['#e0903a', '#c96a2e', '#e8b84a'][Math.floor(h * 30) % 3], 1.1); c.restore(); } });
    c.restore();
    const cp = P.CAMP; if (hits(x0, y0, x1, y1, cp.x - 230, cp.y - 150, 460, 300, 0)) { c.fillStyle = snow ? '#efe9e0' : '#e0bd84'; wobble(c, cp.x, cp.y - 4, 220, 5, 0.6); c.fill(); c.lineWidth = 5; c.strokeStyle = snow ? '#d9d2c6' : '#c99a5e'; c.stroke(); }
  }
  // tufts, clover, daisies
  loop(42, 20, (gx, gy) => {
    const h = hash(gx * 1.3, gy * 0.7), x = gx + hash(gy, gx * 2) * 38, y = gy + h * 38, w = y > woodsEdge(x);
    if (x > P.BOARD_X - 20 || Math.hypot((x - P.CAMP.x) / 1.6, y - P.CAMP.y) < 140) return;
    if (h < 0.36) { c.fillStyle = snow ? '#c9dce9' : w ? '#3f9450' : '#63b944'; c.beginPath(); c.moveTo(x - 7, y); c.quadraticCurveTo(x - 7, y - 6, x - 9, y - 9); c.quadraticCurveTo(x - 3, y - 6, x - 2.4, y - 3); c.quadraticCurveTo(x - 2, y - 9, x, y - 13); c.quadraticCurveTo(x + 2, y - 8, x + 2.4, y - 3); c.quadraticCurveTo(x + 4, y - 6, x + 9, y - 8); c.quadraticCurveTo(x + 7, y - 4, x + 7, y); c.quadraticCurveTo(x, y + 2, x - 7, y); c.fill(); }
    else if (h > 0.9 && !snow && !w) { const k = ['#fff', '#ffd23f', '#ff8fb8', '#b48cff'][Math.floor(hash(x, y) * 4)]; flower(c, x, y, k, 1.2); if (h > 0.95) { flower(c, x + 13, y + 5, k, 0.95); flower(c, x + 3, y + 13, k, 0.85); } }
    else if (h > 0.84 && !snow) for (let i = 0; i < 4; i++) Ci(c, x + cos(i * 1.57) * 3.6, y + sin(i * 1.57) * 3.6, 3.4, w ? '#4a9f58' : '#6ec44e', 0);
  });
  // sandy paths
  const sand = snow ? '#f8f3e8' : '#ffe3a3', sandD = snow ? '#e6dfd0' : '#efc87a', edge = snow ? '#cfc6b4' : '#d9a552';
  for (const p of P.PATHS) {
    if (!hits(x0, y0, x1, y1, ...p, 20)) continue;
    c.fillStyle = edge; RRp(c, p[0] - 7, p[1] - 4, p[2] + 14, p[3] + 10, 17); c.fill(); c.fillStyle = sand; RRp(c, p[0] - 2.5, p[1] - 1, p[2] + 5, p[3] + 4, 14); c.fill();
    for (let yy = p[1] + 22, i = 0; yy < p[1] + p[3] - 8; yy += 27, i++) { const q = hash(p[0], yy), px = p[0] + p[2] / 2 + (i % 2 ? 6 : -6); wobble(c, px, yy, 13, p[0] + i, 0.72); c.fillStyle = sandD; c.fill(); c.save(); c.translate(-1, -2); wobble(c, px, yy, 11.4, p[0] + i, 0.7); c.fillStyle = snow ? '#fff' : '#fff0c9'; c.fill(); c.restore(); }
  }
  // path around the pond
  const pond = P.BUILDINGS.find(b => b.type === 'pond'), cx = pond.x + pond.w / 2, cy = pond.y + pond.h / 2 + 4;
  if (hits(x0, y0, x1, y1, pond.x, pond.y, pond.w, pond.h, 110)) { const ring = (w, k) => { c.beginPath(); c.ellipse(cx, cy, pond.w / 2 + 68, pond.h / 2 + 62, 0, 0, TAU); c.lineWidth = w; c.strokeStyle = k; c.stroke(); }; ring(52, edge); ring(42, sand); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, q = hash(i, 2) * 20 - 10; E(c, cx + cos(a) * (pond.w / 2 + 68 + q), cy + sin(a) * (pond.h / 2 + 62 + q), 6, 4, sandD, 0); } }
  // plaza by the shops
  const px = 2560, py = 1240; if (hits(x0, y0, x1, y1, px - 150, py - 90, 300, 180, 20)) { E(c, px, py, 146, 78, edge, 0); E(c, px, py - 2, 138, 71, sand, 0); for (let r = 1; r < 4; r++) { const N = r * 9; for (let i = 0; i < N; i++) { const a = i / N * TAU + r; E(c, px + cos(a) * r * 38, py + sin(a) * r * 19.4, 11, 6, (i + r) % 3 ? sandD : '#ffd0a8', 0); } } }
  // streets
  const dirt = snow ? '#faf6ee' : '#ffe0a0', dirtD = snow ? '#ece5d6' : '#f7cd82', curb = snow ? '#d5cfc2' : '#c98f4a';
  const seen = P.ROADS.filter(r => hits(x0, y0, x1, y1, ...r, 30));
  for (const [x, y, w, h] of seen) { c.fillStyle = curb; RRp(c, x - 11, y - 11, w + 22, h + 24, 24); c.fill(); }
  for (const [x, y, w, h] of seen) { c.fillStyle = dirt; RRp(c, x - 6, y - 6, w + 12, h + 12, 20); c.fill(); }
  for (const [x, y, w, h] of seen) {
    const across = w > h;
    c.save(); RRp(c, x - 6, y - 6, w + 12, h + 12, 20); c.clip();
    loop(74, 74, (gx, gy) => { const q = hash(gx, gy + 3); if (q > 0.5) { c.fillStyle = dirtD; wobble(c, gx + q * 60, gy + hash(gy, gx) * 60, 17 + q * 18, gx + gy, 0.6); c.fill(); } });
    c.restore();
    const a0 = Math.max(across ? x0 - 30 : y0 - 30, across ? x : y), a1 = Math.min(across ? x1 + 30 : y1 + 30, across ? x + w : y + h);
    for (let i = Math.floor(a0 / 24) * 24; i < a1; i += 24) for (const s of [0, 1]) { const q = hash(i, s + x + y), bx = across ? i + q * 9 : (s ? x + w + 8 : x - 8), by = across ? (s ? y + h + 8 : y - 8) : i + q * 9; if (seen.some(r => r[0] !== x && r[2] > r[3] !== across && bx > r[0] - 14 && bx < r[0] + r[2] + 14 && by > r[1] - 14 && by < r[1] + r[3] + 14)) continue; blob(c, bx, by, 7 + q * 4, 5.4 + q * 2.4, q > 0.5 ? '#c9cddd' : '#b4b8cc', null, { lw: 1.9 }); }
    loop(68, 68, (gx, gy) => { const q = hash(gx * 0.7, gy * 1.3); if (q < 0.62 || gx < x || gx > x + w - 14 || gy < y || gy > y + h - 14) return; c.save(); c.translate(gx + q * 14, gy + hash(gy, gx) * 14); c.rotate((across ? 1.57 : 0) + (q - 0.8)); pawPrint(c, 0, 0, 7.4, snow ? 'rgba(150,165,190,.4)' : 'rgba(214,150,70,.55)'); c.restore(); });
  }
  if (x1 > P.BOARD_X - 30) paintBeach(c, x0, y0, x1, y1, snow);
  // a hedge around the edge of the world
  const hedge = (x, y, r, i) => { if (x + r > x0 - 6 && x - r < x1 + 6 && y + r > y0 - 6 && y - r < y1 + 6) puff(c, [[x, y, r], [x - r * 0.7, y + r * 0.35, r * 0.7], [x + r * 0.7, y + r * 0.3, r * 0.7]], snow ? '#dcebef' : ['#3f9a52', '#48a85a', '#37904c'][((i % 3) + 3) % 3], { lw: 3 }); };
  if (y0 < 60) for (let row = 0; row < 3; row++) for (let x = Math.floor((x0 - 60) / 46) * 46 - 40; x < Math.min(x1 + 60, P.BOARD_X - 10); x += 46) hedge(x + row * 23, -66 + row * 26, 26, Math.floor(x / 46) + row);
  if (x0 < 60) for (let col = 0; col < 3; col++) for (let y = Math.floor((y0 - 60) / 42) * 42; y < y1 + 60; y += 42) hedge(-66 + col * 25, y + col * 20, 26, Math.floor(y / 42) + col);
  if (y1 > P.H - 60) for (let row = 0; row < 3; row++) for (let x = Math.floor((x0 - 60) / 46) * 46 - 40; x < Math.min(x1 + 60, P.BOARD_X - 10); x += 46) hedge(x + row * 23, P.H + 12 + row * 28, 27, Math.floor(x / 46) + row);
}
function paintBeach(c, x0, y0, x1, y1, snow) {
  const bx = P.BOARD_X, bw = P.BOARD_W, col = snow ? '#fbf8f0' : '#ffeab0', dk = snow ? '#ece6d8' : '#fbd98c';
  c.fillStyle = col; c.fillRect(bx + 20, y0, x1 - bx, y1 - y0);
  const edgePath = off => { c.beginPath(); c.moveTo(x1 + 60, y0 - 40); for (let y = y0 - 40; y <= y1 + 40; y += 16) c.lineTo(P.shore(y) + off, y); c.lineTo(x1 + 60, y1 + 40); c.closePath(); };
  for (let gx = Math.floor(x0 / 120) * 120 - 120; gx < x1 + 120; gx += 120) for (let gy = Math.floor(y0 / 90) * 90 - 90; gy < y1 + 90; gy += 90) {
    const h = hash(gx, gy + 1), x = gx + h * 100, y = gy + hash(gy, gx) * 80; if (x < bx + bw + 24 || x > P.shore(y) - 40) continue;
    if (h < 0.55) { c.fillStyle = dk; wobble(c, x, y, 24 + h * 40, gx + gy, 0.42); c.fill(); } else { for (let i = 0; i < 3; i++) line(c, 2, dk, [[x - 14 + i * 3, y + i * 7], [x, y - 5 + i * 7], [x + 14 + i * 3, y + i * 7]], true); }
    if (h > 0.8) Ci(c, x + 30, y + 10, 2.4, '#e8b45a', 0);
  }
  if (x1 > 3400) {
    edgePath(-26); c.fillStyle = snow ? '#e6dcc6' : '#f0c878'; c.fill();
    for (const [off, k] of [[6, '#fff'], [15, '#8fe8f2'], [60, '#5cd2ee'], [130, '#3fb8e6'], [230, '#2f9fd8']]) { edgePath(off); c.fillStyle = k; c.fill(); }
    for (let gx = 3660; gx < x1 + 60; gx += 90) for (let gy = Math.floor(y0 / 60) * 60; gy < y1 + 30; gy += 60) { const h = hash(gx, gy); if (h > 0.5) line(c, 3, 'rgba(255,255,255,.4)', [[gx + h * 40, gy], [gx + h * 40 + 11, gy - 7], [gx + h * 40 + 22, gy]], true); }
  }
  // boardwalk
  if (x0 < bx + bw + 20) {
    c.fillStyle = 'rgba(120,80,30,.3)'; c.fillRect(bx + 6, y0, bw + 4, y1 - y0); c.fillStyle = '#e8a765'; c.fillRect(bx, y0, bw, y1 - y0);
    for (let y = Math.floor(y0 / 20) * 20; y < y1 + 20; y += 20) { const h = hash(y, 4); c.fillStyle = h > 0.66 ? '#f2b878' : h > 0.33 ? '#e8a765' : '#dc9855'; c.fillRect(bx, y, bw, 20); c.fillStyle = '#a8683a'; c.fillRect(bx, y, bw, 2.2); if (snow) { c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(bx, y + 4, bw, 13); } Ci(c, bx + 9, y + 11, 1.7, '#8a5230', 0); Ci(c, bx + bw - 9, y + 11, 1.7, '#8a5230', 0); }
    for (const x of [bx - 1, bx + bw - 5]) { c.fillStyle = OUT; c.fillRect(x - 1.4, y0, 8.8, y1 - y0); c.fillStyle = '#c98246'; c.fillRect(x + 0.8, y0, 4.4, y1 - y0); }
  }
}
// moving foam along the shore, drawn on top of the ground every frame
function drawSea(c, x0, y0, x1, y1, t) {
  if (x1 < 3520) return;
  for (let k = 0; k < 3; k++) { const q = (t * 0.16 + k / 3) % 1, off = 74 - q * 72 + sin(t + k) * 3; c.beginPath(); for (let y = Math.max(-60, y0 - 20), i = 0; y <= y1 + 20; y += 18, i++) { const x = P.shore(y) + off + sin(y / 46 + k * 2 + t * 0.8) * 7; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.lineWidth = 3 + q * 5; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = `rgba(255,255,255,${(0.25 + q * 0.65) * (q > 0.86 ? (1 - q) / 0.14 : 1)})`; c.stroke(); }
}
function drawDuck(c, x, y, d, t, baby) {
  const k = baby ? 0.62 : 1.1, col = baby ? '#ffe14a' : '#fff'; c.save(); c.translate(x, y + sin(t * 3 + x) * 1.2); c.scale(d * k, k);
  c.beginPath(); c.ellipse(0, 6, 22, 6, 0, 0, TAU); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill();
  shape(c, () => { c.beginPath(); c.moveTo(-20, -8); c.quadraticCurveTo(-16, 8, 2, 8); c.quadraticCurveTo(19, 7, 15, -8); c.quadraticCurveTo(2, -4, -8, -6); c.quadraticCurveTo(-15, -6, -20, -8); c.closePath(); }, col, null, [0, 0, 18, 9], { hl: 0 }); E(c, -3, -1, 8, 4.6, sh(col, 0.92), 1.8);
  blob(c, 11, -14, 9.4, 9, col); poly(c, [[18, -15], [29, -12], [18, -9]], '#ff9a2a', 2); window.ART.eyes(c, 13, -15, 3, 2, { blink: (t * 0.3 + x) % 1 > 0.95 }); c.restore();
}

// ================= The yard scene in the home panel =================
function drawYard(c, W, H, home, pets, decor, t, state, dt) {
  const A = window.ART, apt = home.kind === 'apartment', f = home.features, hz = apt ? H * 0.56 : H * 0.36;
  if (apt) {
    c.fillStyle = '#ffe3c2'; c.fillRect(0, 0, W, hz); c.fillStyle = '#ffd6a8'; for (let x = 0; x < W; x += 44) c.fillRect(x, 0, 22, hz); for (let x = 0, i = 0; x < W; x += 66, i++) pawPrint(c, x + 11, 24 + (i % 2) * 34, 7, 'rgba(255,160,110,.4)');
    c.fillStyle = '#e8a765'; c.fillRect(0, hz, W, H - hz); for (let y = hz, i = 0; y < H; y += 22, i++) { c.fillStyle = i % 2 ? '#e0994f' : '#eaae6e'; c.fillRect(0, y, W, 22); for (let x = (i % 2) * 60; x < W; x += 120) line(c, 2, '#b8743c', [[x, y + 2], [x, y + 20]]); } RR(c, -5, hz - 7, W + 10, 11, 0, '#fff', 2.4);
    const info = { wins: [] }; windowAt(c, W * 0.09, H * 0.1, W * 0.17, H * 0.3, { curtain: '#ff8fb0', box: true }, info); windowAt(c, W * 0.74, H * 0.1, W * 0.17, H * 0.3, { curtain: '#ff8fb0', box: f.includes('balcony') }, info);
    E(c, W * 0.5, H * 0.82, W * 0.27, H * 0.13, '#5ab8ff', 2.6); E(c, W * 0.5, H * 0.82, W * 0.21, H * 0.098, '#8ad4ff', 0); pawPrint(c, W * 0.5, H * 0.82, H * 0.06, '#5ab8ff');
    RR(c, W * 0.36, H * 0.3, W * 0.28, H * 0.27, 16, '#ff5a6a', 2.7); RR(c, W * 0.33, H * 0.42, W * 0.34, H * 0.18, 13, '#ff7a86', 2.7); RR(c, W * 0.41, H * 0.36, W * 0.07, H * 0.12, 6, '#ffd23f', 2.2); RR(c, W * 0.53, H * 0.36, W * 0.07, H * 0.12, 6, '#6fdc7a', 2.2);
    bush(c, W * 0.04, H * 0.56, 17, '#4fb757', null); RR(c, W * 0.04 - 14, H * 0.55, 28, 22, 5, '#4a90f0', 2.4);
  } else {
    const g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#5cc0fa'); g.addColorStop(1, '#c9f0ff'); c.fillStyle = g; c.fillRect(0, 0, W, hz);
    for (let i = 0; i < 3; i++) { const x = ((t * 6 + i * W * 0.4) % (W + 160)) - 80, y = 20 + (i % 2) * 22; puff(c, [[x - 20, y, 11], [x, y - 7, 15], [x + 21, y, 11], [x, y + 3, 12]], '#fff', { shade: '#d5ecfb', hl: 0, lw: 2 }); }
    E(c, W * 0.22, hz + 8, W * 0.34, H * 0.2, '#7ed06a', 2.4); E(c, W * 0.8, hz + 8, W * 0.36, H * 0.17, '#8fdb73', 2.4);
    if (f.includes('barn')) { const x = W * 0.36, y = hz + 6; RR(c, x - 44, y - 58, 88, 60, 4, '#f0463f', 2.7); poly(c, [[x - 56, y - 54], [x - 38, y - 88], [x, y - 104], [x + 38, y - 88], [x + 56, y - 54]], '#8a94a6', 2.7); RR(c, x - 17, y - 36, 34, 38, 2, '#fff', 2.3); line(c, 3, '#f0463f', [[x - 15, y - 34], [x + 15, y]]); line(c, 3, '#f0463f', [[x + 15, y - 34], [x - 15, y]]); Ci(c, x, y - 74, 8, '#fff', 2.2); }
    for (let x = -6; x < W; x += 26) { c.beginPath(); c.moveTo(x, hz + 16); c.lineTo(x, hz - 16); c.quadraticCurveTo(x + 4, hz - 24, x + 10, hz - 28); c.quadraticCurveTo(x + 16, hz - 24, x + 20, hz - 16); c.lineTo(x + 20, hz + 16); c.closePath(); fs(c, '#fff', 2.2); c.fillStyle = '#dfe3f0'; c.fillRect(x + 14, hz - 16, 4, 30); } RR(c, -4, hz - 6, W + 8, 7, 3, '#fff', 2);
    c.fillStyle = '#8fdb63'; c.fillRect(0, hz + 13, W, H); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#80cf57' : '#a4e677'; wobble(c, hash(i, 2) * W, hz + 34 + hash(2, i) * (H - hz), 34 + hash(i, i) * 40, i * 3.3, 0.42); c.fill(); }
    for (let i = 0; i < 12; i++) flower(c, hash(i, 6) * W, hz + 28 + hash(6, i) * (H - hz - 34), ['#fff', '#ffd23f', '#ff8fb8'][i % 3], 1.1);
    if (f.includes('fountain')) drawDecor(c, { k: 'fountain', x: W * 0.54, y: hz + H * 0.2 }, t);
    if (f.includes('pool')) {
      RR(c, W * 0.65, H * 0.56, W * 0.33, H * 0.4, 30, '#fff', 2.8); RR(c, W * 0.67, H * 0.6, W * 0.29, H * 0.32, 22, '#5cc8f5', 2.3); c.save(); RRp(c, W * 0.67, H * 0.6, W * 0.29, H * 0.32, 22); c.clip(); for (let i = 0; i < 5; i++) { c.beginPath(); for (let x = W * 0.65; x < W; x += 8) c.lineTo(x, H * (0.63 + i * 0.07) + sin(x / 12 + t * 2 + i) * 3); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke(); } c.restore();
      const rx = W * 0.75 + sin(t) * 8, ry = H * 0.74 + cos(t * 1.4) * 3; E(c, rx, ry, 17, 10, '#ffd23f', 2.4); E(c, rx, ry - 1, 8, 4.4, '#5cc8f5', 2); drawDuck(c, W * 0.9 + sin(t * 0.7) * 10, H * 0.76, 1, t, true);
    }
    if (f.includes('doghouse')) drawDecor(c, { k: 'doghouse', x: W * 0.09, y: H * 0.66 }, t);
    if (decor.statue) { const x = W * 0.42, y = H * 0.62; RR(c, x - 24, y - 12, 48, 18, 4, '#d3d6e4', 2.4); c.save(); c.filter = 'grayscale(1) brightness(1.15)'; A.drawAnimal(c, x, y - 12, P.BREEDS[0], 1, false, 0.5, { scale: 0.9, noShadow: true }); c.restore(); }
  }
  if (decor.lights) { const ly = x => 11 + sin(x / W * Math.PI * 5) * 7; c.beginPath(); for (let x = 0; x <= W; x += 10) c.lineTo(x, ly(x)); c.lineWidth = 2; c.strokeStyle = OUT; c.stroke(); for (let i = 0; i < 16; i++) { const x = (i + 0.5) * W / 16, on = (Math.floor(t * 2) + i) % 3; c.globalAlpha = 0.3; if (on) Ci(c, x, ly(x) + 7, 12, '#fff3a0', 0); c.globalAlpha = 1; E(c, x, ly(x) + 7, 5, 6.4, ['#ffd23f', '#ff5a6a', '#5ab8ff', '#6fdc7a'][i % 4], 1.8); } }
  if (decor.flowers) drawDecor(c, { k: 'flowers', x: W * 0.3, y: H * 0.985, n: 14 }, t);
  if (decor.gnome) { const x = W * 0.045, y = H * 0.96; RR(c, x - 10, y - 20, 20, 21, 6, '#4a90f0', 2.3); blob(c, x, y - 25, 9.4, 9, '#ffd0a8', null, { hl: 0 }); A.eyes(c, x, y - 26, 3.4, 2, {}); puff(c, [[x - 5, y - 18, 4.6], [x + 5, y - 18, 4.6], [x, y - 15, 5.4]], '#fff', { hl: 0, shade: '#dfe3f0', lw: 2 }); shape(c, () => { c.beginPath(); c.moveTo(x - 12, y - 29); c.quadraticCurveTo(x - 2, y - 40, x + 4, y - 58); c.quadraticCurveTo(x + 10, y - 40, x + 12, y - 29); c.closePath(); }, '#ff5a4d', null, [x, y - 40, 12, 14]); }
  // pets wander around
  const k = dt || 1 / 60, size = Math.max(1.05, Math.min(1.7, W / 500)) * (pets.length > 10 ? 0.84 : 1);
  pets.forEach((p, i) => {
    let s = state[p.id]; if (!s) s = state[p.id] = { x: W * (0.12 + hash(p.id, 3) * 0.76), y: H * (0.62 + hash(3, p.id) * 0.32), tx: 0, ty: 0, wait: hash(i, i) * 2, d: 1, mv: false, fx: null };
    const br = P.BREEDS[p.b]; if (s.fx && (s.fx.t += k) > 1.8) s.fx = null;
    if (s.fx || s.wait > 0) { s.wait -= k; s.mv = false; }
    else {
      if (!s.tx) { s.tx = W * (0.08 + Math.random() * 0.84); s.ty = Math.min(H * 0.94, hz + H * 0.16 + Math.random() * (H - hz - H * 0.2)); }
      const dx = s.tx - s.x, dy = s.ty - s.y, dd = Math.hypot(dx, dy), v = Math.max(22, Math.min(80, br.speed * 0.6)) * k; if (dd < 3) { s.tx = 0; s.wait = 1 + Math.random() * 4; } else { s.x += dx / dd * Math.min(dd, v); s.y += dy / dd * Math.min(dd, v); s.d = dx > 0 ? 1 : -1; s.mv = true; }
    }
  });
  for (const p of pets.slice().sort((a, b) => state[a.id].y - state[b.id].y)) {
    const s = state[p.id], br = P.BREEDS[p.b], sad = Math.min(p.hunger, p.clean, p.fun) < 25, hop = s.fx ? abs(sin(s.fx.t * 9)) * 13 : 0;
    A.drawAnimal(c, s.x, s.y, br, s.d, s.mv, t + p.id, { scale: size, perched: br.species === 'bird' && !s.mv, gold: p.gold, collar: p.collar ? '#ff5a8a' : null, mood: s.fx ? 'happy' : !s.mv && s.wait > 3.2 ? 'sleep' : undefined, z: hop });
    if (s.fx) for (let i = 0; i < 5; i++) { const q = (s.fx.t * 0.9 + i / 5) % 1; c.globalAlpha = 1 - q; if (s.fx.k === 'wash') Ci(c, s.x + sin(i * 3 + t * 2) * 24, s.y - 20 - q * 50, 4 + i, 'rgba(210,244,255,.8)', 1.4); else { A.pathHeart(c, s.x + sin(i * 2.6) * 24, s.y - 40 - q * 36, 6, '#ff5a7a'); c.lineWidth = 1.8; c.strokeStyle = OUT; c.stroke(); } c.globalAlpha = 1; }
    else if (!s.mv && s.wait > 3.2) { c.font = '700 15px Fredoka, sans-serif'; c.fillStyle = '#5a6ab0'; c.fillText('z', s.x + 20 + sin(t * 2) * 3, s.y - 50 - (t * 10 % 12)); }
    else if (sad) { c.font = '18px sans-serif'; c.textAlign = 'center'; c.fillText(p.hunger < 25 ? '🍖' : p.clean < 25 ? '🧼' : '🎾', s.x + 22, s.y - 52); }
    c.font = '700 12px Fredoka, sans-serif'; c.textAlign = 'center'; const tw = c.measureText(p.name).width + 14; RR(c, s.x - tw / 2, s.y + 5, tw, 17, 8, p.collar ? '#ffd23f' : '#fff', 1.7); c.fillStyle = OUT; c.fillText(p.name, s.x, s.y + 17.6);
  }
}

window.ART = { quality: 1, stampDecor, stampLamp, clearStills, OUT, TAU, hash, drawKid, drawHat, head, drawTree, drawDecor, drawBouncer, drawLamp, drawPoop, drawGift, drawBalloon, drawTreat, drawCoin, drawDuck, drawSea, drawBuildingSprite, buildingSprite, groundChunk, hasChunk, CH, MARGIN, drawYard, bush, puff, trophy, castle, windowAt, boneShape, RR, RRp, E, Ci, poly, shape, blob, line, star, twinkle, shadow, flower, wobble, sh, mix, pawPrint, awning };
})();
