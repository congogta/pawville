// The rules of Songbird bubbles: levels, aiming, matching and hints. No drawing here, so it also runs in Node.
//
// The board is a honeycomb. Distances are measured in bubbles: one bubble is 1 wide.
// A cell holds a number: 0 empty, 1-6 a color, 11-16 a frosted color, 20 a stone, 31-42 a songbird.
const Rules = (() => {
const ROWS = 10;                 // a bubble resting below this many rows ends the try
const RH = Math.sqrt(3) / 2;     // height of one row
const REACH = 0.86;              // less than 1, so a bubble can squeeze through narrow gaps
const OY = 1 + (ROWS - 1) * RH + 1.15, TALL = OY + 2.15;   // where bubbles are blown from, and the height of the whole field
const RAINBOW = 7, FIREWORK = 8, STONE = 20;
const isCol = v => v > 0 && v < 7, isIce = v => v > 10 && v < 17, isBird = v => v > 30, colOf = v => isIce(v) ? v - 10 : isCol(v) ? v : 0;

const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = (a, R) => a[R() * a.length | 0];
const xOf = (S, r, c) => 0.5 + c + ((r + S.par) & 1) * 0.5, yOf = r => 0.5 + r * RH;
const wide = S => S.cols + 0.5;
const near = (S, r, c) => { const o = (r + S.par) & 1; return [[r, c - 1], [r, c + 1], [r - 1, c - 1 + o], [r - 1, c + o], [r + 1, c - 1 + o], [r + 1, c + o]].filter(([a, b]) => a >= 0 && b >= 0 && b < S.cols); };
const at = (S, r, c) => S.g[r] ? S.g[r][c] || 0 : 0;
const each = (S, f) => S.g.forEach((row, r) => row.forEach((v, c) => { if (v) f(v, r, c); }));
const birds = S => { let n = 0; each(S, v => { if (isBird(v)) n++; }); return n; };
const lowest = S => { let m = -1; each(S, (v, r) => { m = Math.max(m, r); }); return m; };
const colors = S => { const s = new Set(); each(S, v => { if (colOf(v)) s.add(colOf(v)); }); return [...s].sort(); };

/* ---------- Levels ----------
   Everything that makes a level harder is in plan(). It moves a little at a time,
   and the first level of each new place is a rest. */
function plan(n) {
  const rest = n > 1 && n % 10 === 1;
  return {
    cols: n <= 20 ? 8 : 9,
    colors: n <= 4 ? 3 : n <= 14 ? 4 : n <= 34 ? 5 : 6,
    rows: Math.min(7, 5 + Math.floor(n / 16)) - (rest ? 1 : 0),
    birds: Math.min(7, 3 + Math.floor(n / 9)) - (rest ? 1 : 0),
    mess: Math.min(0.5, 0.2 + n * 0.006),                                     // how broken up the color patterns are
    stones: n < 12 || rest ? 0 : Math.min(5, 1 + Math.floor((n - 12) / 11)),
    frost: n < 22 ? 0 : Math.min(0.15, 0.05 + (n - 22) * 0.003),
    drop: n < 8 ? 0 : Math.max(7, 9 - Math.floor((n - 8) / 12)),              // misses before a new row comes down
    kind: Math.max(0.6, 1 - n * 0.009),                                       // how often the next bubble is one you can use
    species: Math.min(12, 1 + Math.floor((n - 1) / 5)),                       // a new songbird every five levels
  };
}
const SHAPES = [
  () => true,
  (x, r, w) => Math.abs(x - w / 2) < w / 2 - r * 0.75 + 0.6,                  // funnel
  (x, r, w, n) => r < 2 || Math.abs(x - w / 2) > 1.1,                         // two curtains
  (x, r, w, n) => r < n - 1 || Math.floor(x / 1.5) % 2 === 0,                 // fringe
  (x, r, w, n) => r < 1 || Math.abs(x - w / 2) < 1.2 + r * 0.6,               // bell
  (x, r, w, n) => r < n - 2 || Math.sin(x * 1.6) > -0.2,                      // waves
  (x, r, w, n) => r < 1 || Math.hypot(x - w / 2, (r - n / 2) * 1.1) > 1.15,   // ring
  (x, r, w) => (x + r * 0.5) % 3 > 0.8 || r < 1,                              // slanted stripes
  (x, r, w, n) => r < n - 2 || x < w * 0.36 || x > w * 0.64,                  // arch
  (x, r, w, n) => { const h = Math.abs(x - w / 2); return r < 1 ? h > 0.7 : h < w / 2 - Math.max(0, r - 1.5) * 0.85; },  // heart
];
const PATTERNS = [
  (x, r) => Math.floor(x / 1.5) + Math.floor(r / 2) * 2,
  (x, r) => Math.floor((x + r * 0.5) / 2) + (r >> 1),
  (x, r, w, n) => Math.floor(Math.hypot(x - w / 2, r - n / 2) / 1.2) + (x > w / 2 ? 1 : 0),
  (x, r) => Math.floor((x - r * 0.5 + 8) / 1.6) + Math.floor(r / 3),
  (x, r, w) => Math.floor(Math.abs(x - w / 2) / 1.4) + Math.floor(r / 2),
  (x, r) => Math.floor(x / 2) * 2 + r,
  (x, r) => Math.floor((x + (r % 4 < 2 ? 0 : 1.5)) / 2) + Math.floor(r / 2),
];
// Layouts and star targets chosen by playing every level many times with simulated players: [layout, three stars, two stars].
// After level 60 the harder layouts come round again.
const TUNED = [
  [0, 6, 11], [3, 7, 12], [8, 7, 12], [7, 9, 16], [2, 10, 17], [0, 8, 14], [6, 11, 18], [7, 11, 18], [5, 11, 18], [8, 11, 18],
  [0, 10, 17], [5, 13, 22], [7, 13, 22], [5, 14, 23], [5, 13, 22], [3, 16, 28], [0, 15, 24], [0, 14, 23], [1, 15, 26], [1, 17, 29],
  [5, 11, 18], [2, 21, 35], [0, 16, 28], [4, 18, 30], [2, 18, 30], [6, 18, 30], [1, 19, 32], [2, 18, 30], [4, 21, 35], [4, 15, 26],
  [1, 15, 26], [2, 19, 32], [8, 19, 32], [0, 25, 42], [4, 17, 29], [3, 27, 46], [3, 22, 36], [0, 31, 52], [1, 29, 48], [1, 28, 47],
  [5, 23, 38], [2, 24, 41], [3, 32, 53], [5, 15, 26], [2, 22, 36], [4, 17, 29], [0, 33, 54], [5, 22, 36], [4, 31, 52], [4, 33, 54],
  [5, 28, 47], [0, 33, 54], [3, 32, 53], [1, 32, 53], [3, 20, 34], [0, 36, 60], [3, 33, 56], [5, 22, 36], [3, 33, 56], [5, 35, 59]];
const LAST = 60, base = n => n <= LAST ? n : 31 + (n - LAST - 1) % 30;
function make(lv, v = (TUNED[base(lv) - 1] || [0])[0]) {
  const n = base(lv), p = plan(n), R = rng(n * 7919 + 17 + v * 104729), S = { lv, cols: p.cols, par: 0, g: [] };
  const shape = SHAPES[(n - 1) % 10], pat = PATTERNS[(n * 3 + Math.floor(n / 10)) % PATTERNS.length], w = wide(S);
  const order = [1, 2, 3, 4, 5, 6].slice(0, p.colors); for (let i = order.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  for (let r = 0; r < p.rows; r++) S.g.push(Array.from({ length: p.cols }, (_, c) => { const x = xOf(S, r, c); return !shape(x, r, w, p.rows) ? 0 : R() < p.mess ? pick(order, R) : order[(pat(x, r, w, p.rows) % order.length + order.length) % order.length]; }));
  loose(S).forEach(([r, c]) => { S.g[r][c] = 0; });
  // songbirds: spread out, never low down, and always with colors around them
  const kinds = Array.from({ length: p.species }, (_, i) => i), fresh = (n - 1) % 5 === 0 && n <= 56;
  const spots = []; each(S, (v, r, c) => { if (r <= Math.max(1, p.rows - 3) && near(S, r, c).filter(q => colOf(at(S, ...q))).length >= 3) spots.push([r, c]); });
  const got = [];
  for (let gap = 2.6; got.length < p.birds && gap > 0.9; gap -= 0.4) {
    for (let k = 0; k < 60 && got.length < p.birds; k++) {
      const s = pick(spots, R), x = xOf(S, ...s), y = yOf(s[0]);
      if (!got.every(q => Math.hypot(xOf(S, ...q) - x, yOf(q[0]) - y) > gap)) continue;
      S.g[s[0]][s[1]] = 31 + (fresh && !got.length ? p.species - 1 : R() < 0.5 ? pick(kinds.slice(-3), R) : pick(kinds, R)); got.push(s);
    }
  }
  const extra = []; each(S, (v, r, c) => { if (isCol(v) && r > 0) extra.push([r, c]); });
  for (let i = 0; i < p.stones && extra.length; i++) { const [[r, c]] = extra.splice(R() * extra.length | 0, 1); S.g[r][c] = STONE; }
  each(S, (v, r, c) => { if (isCol(v) && R() < p.frost) S.g[r][c] = v + 10; });
  S.birds = birds(S); return S;
}
const par = lv => (TUNED[base(lv) - 1] || [0, 20, 35]).slice(1);          // bubbles to use for three and two stars

/* ---------- Matching ---------- */
function group(S, r, c) { const v = at(S, r, c); if (!isCol(v)) return []; const seen = new Set([r * 99 + c]), out = [[r, c]]; for (let i = 0; i < out.length; i++) for (const [a, b] of near(S, ...out[i])) if (at(S, a, b) === v && !seen.has(a * 99 + b)) { seen.add(a * 99 + b); out.push([a, b]); } return out; }
function loose(S) { const seen = new Set(), q = []; const go = (r, c) => { if (at(S, r, c) && !seen.has(r * 99 + c)) { seen.add(r * 99 + c); q.push([r, c]); } }; for (let c = 0; c < S.cols; c++) go(0, c); for (let i = 0; i < q.length; i++) near(S, ...q[i]).forEach(p => go(...p)); const out = []; each(S, (v, r, c) => { if (!seen.has(r * 99 + c)) out.push([r, c]); }); return out; }
/* Put bubble k in a cell and work out what happens. Changes S.g and returns what popped, fell, thawed and flew free. */
function land(S, r, c, k) {
  while (S.g.length <= r) S.g.push(Array(S.cols).fill(0));
  S.g[r][c] = k;
  let pop = [];
  if (k === FIREWORK) { const x = xOf(S, r, c), y = yOf(r); each(S, (v, a, b) => { if (Math.hypot(xOf(S, a, b) - x, yOf(a) - y) < 2.05) pop.push([a, b]); }); }
  else if (k === RAINBOW) { const m = new Map([[r * 99 + c, [r, c]]]); near(S, r, c).forEach(p => group(S, ...p).forEach(q => m.set(q[0] * 99 + q[1], q))); pop = [...m.values()]; }
  else { pop = group(S, r, c); if (pop.length < 3) pop = []; }
  const out = { pop: [], fall: [], thaw: [], free: [] };
  const take = (list, [a, b]) => { const v = at(S, a, b); if (!v) return; (isBird(v) ? out.free : list).push({ r: a, c: b, v }); S.g[a][b] = 0; };
  const nudge = p => near(S, ...p).forEach(q => { const v = at(S, ...q); if (isBird(v)) take(out.free, q); });
  const frost = []; pop.forEach(p => near(S, ...p).forEach(q => { if (isIce(at(S, ...q)) && !pop.some(z => z[0] === q[0] && z[1] === q[1])) frost.push(q); }));
  pop.forEach(p => take(out.pop, p)); pop.forEach(nudge);
  frost.forEach(([a, b]) => { if (isIce(at(S, a, b))) { S.g[a][b] -= 10; out.thaw.push({ r: a, c: b, v: S.g[a][b] }); } });
  for (let l; (l = loose(S)).length;) { l.forEach(p => take(out.fall, p)); l.forEach(nudge); }
  while (S.g.length && S.g[S.g.length - 1].every(v => !v)) S.g.pop();
  return out;
}
/* A new row from the top */
function addRow(S, R = Math.random) {
  const cs = colors(S), list = cs.length ? cs : [1, 2, 3], mess = 0.3 + plan(S.lv).mess / 2; let v = pick(list, R);
  S.par ^= 1; S.g.unshift(Array.from({ length: S.cols }, () => { if (R() < mess) v = pick(list, R); return v; }));
}

/* ---------- Aiming ----------
   Angles are in radians: 0 points right, a quarter turn points straight up. */
const LOW = 0.16, clampAim = a => Math.max(LOW, Math.min(Math.PI - LOW, a));
function trace(S, ang) {
  const W = wide(S), st = 0.06; let x = W / 2, y = OY, dx = Math.cos(ang), dy = -Math.sin(ang), hit = null; const pts = [[x, y]];
  const cells = []; each(S, (v, r, c) => cells.push([xOf(S, r, c), yOf(r)]));
  for (let i = 0; i < 900 && !hit; i++) {
    x += dx * st; y += dy * st;
    if (x < 0.5) { x = 1 - x; dx = -dx; pts.push([0.5, y]); } else if (x > W - 0.5) { x = 2 * W - 1 - x; dx = -dx; pts.push([W - 0.5, y]); }
    if (y <= 0.5) { y = 0.5; hit = true; }
    for (const p of cells) { const a = p[0] - x, b = p[1] - y; if (a * a + b * b < REACH * REACH) { hit = true; break; } }
  }
  pts.push([x, y]);
  let best = null, bd = 9;                                                   // settle in the closest empty cell that touches something
  for (let r = 0; r <= S.g.length; r++) for (let c = 0; c < S.cols; c++) { if (at(S, r, c)) continue; const d = Math.hypot(xOf(S, r, c) - x, yOf(r) - y); if (d < bd && (r === 0 || near(S, r, c).some(q => at(S, ...q)))) { bd = d; best = [r, c]; } }
  return { pts, cell: best };
}
/* Every cell that can be reached, with the aim that gets there most safely (the middle of the widest run of angles) */
function reach(S, steps = 150) {
  const runs = {}; let last = '', from = 0;
  const end = i => { if (!last) return; const n = i - from, o = runs[last]; if (!o || n > o.n) runs[last] = { n, ang: LOW + (Math.PI - 2 * LOW) * (from + (n - 1) / 2) / (steps - 1), cell: last.split(',').map(Number) }; };
  for (let i = 0; i < steps; i++) { const t = trace(S, LOW + (Math.PI - 2 * LOW) * i / (steps - 1)), k = t.cell ? t.cell.join() : ''; if (k !== last) { end(i); last = k; from = i; } }
  end(steps);
  return Object.values(runs).filter(o => { const t = trace(S, o.ang).cell; return t && t.join() === o.cell.join(); });
}
const copy = S => ({ ...S, g: S.g.map(r => r.slice()) });
function worth(S, cell, k) {
  const T = copy(S), o = land(T, ...cell, k);
  if (o.pop.length) return 20 + o.free.length * 40 + o.pop.length + o.fall.length * 1.5 + o.thaw.length * 2;
  let s = -cell[0] * 1.2; near(T, ...cell).forEach(q => { const v = at(T, ...q); if (v === k) s += 6; else if (isBird(v)) s += 2; }); return s;
}
function best(S, k, spots = reach(S)) { let b = null; for (const o of spots) { const w = worth(S, o.cell, k) + Math.min(o.n, 6) * 0.3; if (!b || w > b.w) b = { ...o, w }; } return b; }
/* The next bubble to blow. Early levels nearly always give one that can pop something. */
function draw(S, R = Math.random) {
  const cs = colors(S), list = cs.length ? cs : [1]; if (list.length < 2) return list[0];
  if (R() < plan(S.lv).kind) { const spots = reach(S, 50), ok = list.filter(k => spots.some(o => near(S, ...o.cell).some(q => group(S, ...q).length > 1 && at(S, ...q) === k))); if (ok.length) return pick(ok, R); }
  return pick(list, R);
}
/* When a try ends: clear the lowest rows so the player can carry on */
function rescue(S) { const out = []; each(S, (v, r, c) => { if (r >= 5) out.push({ r, c, v }); }); out.forEach(o => { S.g[o.r][o.c] = 0; }); return out; }

return { ROWS, RH, OY, TALL, RAINBOW, FIREWORK, STONE, isCol, isIce, isBird, colOf, rng, xOf, yOf, wide, near, at, each, birds, lowest, colors, plan, make, par, group, land, addRow, clampAim, trace, reach, best, worth, draw, rescue, copy };
})();
if (typeof module !== 'undefined') module.exports = Rules;
