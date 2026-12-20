{
const P = window.PAW;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => Math.floor(n).toLocaleString('en-US');

// ================= Save =================
const SAVE_KEY = 'pawville-save-v1';
const OFFLINE_CAP_H = 4;
const fresh = () => ({
  v: 1, name: '', look: { skin: '#f1c27d', hair: '#4a2f1b', shirt: '#3a7bd5', pants: '#2b3a55', style: 'short' },
  money: 0, xp: 0, homes: ['studio'], activeHome: 'studio', pets: [], nextPet: 1,
  inv: { meals: 3, washes: 3, treats: 0, collars: 0 }, perms: {}, decor: {}, fruit: { apple: 0, orange: 0 },
  stats: { caught: 0, scooped: 0, picked: 0, earned: 0, bestStreak: 0 }, weather: 'sunny',
  lastSeen: Date.now(), room: 'TOWN', trees: {}, jo: { fed: 0, washed: 0, played: 0 },
});
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.v === 1) { const f = fresh(); return { ...f, ...s, inv: { ...f.inv, ...s.inv }, stats: { ...f.stats, ...s.stats }, look: { ...f.look, ...s.look }, fruit: { ...f.fruit, ...s.fruit }, jo: { ...f.jo, ...s.jo } }; }
  } catch (e) {}
  return fresh();
}
let S = load();
function save() { S.lastSeen = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
setInterval(save, 5000);
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

const homeOf = id => P.HOMES.find(h => h.id === id);
const level = () => Math.floor(Math.sqrt(S.xp / 40)) + 1;
const xpFor = l => 40 * (l - 1) ** 2;
const capacity = () => S.homes.reduce((n, id) => n + homeOf(id).cap, 0);

function addMoney(n) {
  n = Math.max(0, Math.round(n * 100) / 100);
  const before = S.money;
  S.money = Math.min(P.MAX_MONEY, S.money + n);
  S.stats.earned += S.money - before;
  if (before < P.MAX_MONEY && S.money >= P.MAX_MONEY) toast('You reached $1,000,000! That is the most money anyone can have.');
  if (/[?&]debug\b/.test(location.search)) window.__paw = { skip: n => (skew += n), me, animals, get S() { return S; }, openPanel };
hud();
}
function addXP(n) {
  const l = level(); S.xp += n;
  if (level() > l) { toast(`Level up! You are now level ${level()}. Catches pay a bit more.`); send({ t: 'look', look: S.look, name: S.name, level: level() }); }
  if (/[?&]debug\b/.test(location.search)) window.__paw = { skip: n => (skew += n), me, animals, get S() { return S; }, openPanel };
hud();
}

// pet earnings per hour
function petRate(p) {
  const br = P.BREEDS[p.b], home = homeOf(p.home) || homeOf('studio');
  const happy = 0.5 + 0.5 * ((p.hunger + p.clean + p.fun) / 300);
  return br.care * 4 * home.mult * (p.collar ? 1.1 : 1) * happy;
}
const totalRate = () => S.pets.reduce((n, p) => n + petRate(p), 0);

// Jo the babysitter keeps needs from dropping too low
function joCheck(p, report) {
  let did = false;
  if (p.hunger < 30) { p.hunger = 60; if (report) S.jo.fed++; did = true; }
  if (p.clean < 30) { p.clean = 60; if (report) S.jo.washed++; did = true; }
  if (p.fun < 30) { p.fun = 60; if (report) S.jo.played++; did = true; }
  return did;
}

// ================= Offline earnings =================
let offlineReport = null;
(function offline() {
  const away = (Date.now() - (S.lastSeen || Date.now())) / 3600000;
  if (away < 0.02 || !S.pets.length) return;
  const hours = Math.min(OFFLINE_CAP_H, away);
  S.jo = { fed: 0, washed: 0, played: 0 };
  for (const p of S.pets) {
    const drop = Math.min(70, hours * 30);
    p.hunger = Math.max(0, p.hunger - drop); p.clean = Math.max(0, p.clean - drop); p.fun = Math.max(0, p.fun - drop);
    joCheck(p, true);
  }
  const earned = Math.round(totalRate() * hours);
  offlineReport = { hours: away, capped: away > OFFLINE_CAP_H, earned, ...S.jo };
})();

// ================= Canvas setup =================
const cv = $('game'), ctx = cv.getContext('2d');
let VW = 0, VH = 0, DPR = 1, ZOOM = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  VW = innerWidth; VH = innerHeight;
  cv.width = VW * DPR; cv.height = VH * DPR;
  ZOOM = clamp(Math.min(VW, VH) / 720, 0.62, 1.15);
  dark.width = cv.width; dark.height = cv.height;
}
const dark = document.createElement('canvas'), dctx = dark.getContext('2d');
addEventListener('resize', resize); resize();

// ================= World state =================
const me = { x: 420, y: 1190, dir: 1, walk: 0, moving: false, tx: null, ty: null, bubble: null, bubbleT: 0, emote: null, emoteT: 0 };
const animals = new Map(), others = new Map(), poops = new Map();
let myId = 0, roomCode = 'TOWN', inLobby = true, videoOK = false;
let clockBase = 0, clockAt = performance.now(), connected = false;
let skew = 0;
const gameTime = () => clockBase + skew + (performance.now() - clockAt) / 1000;
let streak = 0, lastCatch = 0;

// Neighbor kids (computer players)
const KID_NAMES = ['Mia', 'Leo', 'Zoe', 'Sam', 'Ava', 'Noah'];
const KID_LINES = [
  'Have you seen a Greyhound? They are SO fast!', 'Turtles are easy to catch, but they do not pay much.',
  'I am saving up for the Pool House!', 'Owls only come out at night.', 'Catch pets quickly in a row for a streak bonus!',
  'Pick fruit in the orchard and sell it at the Pet Shop.', 'A pet net helps you catch from farther away.',
  'My guinea pig says wheek all day.', 'Jo the babysitter is the best.', 'Did you see that ferret steal a sock?',
  'Birds fly over houses. You have to be quick!', 'I named my hamster Nugget.', 'Want to race to the park?',
  'Happy pets earn more money. Feed them!', 'Clean up dog poop for XP!', 'The Hilltop Mansion costs $900,000. Wow.',
];
const KID_WEATHER = {
  sunny: ['Sunny day! Let us play outside!'], rain: ['I forgot my umbrella!', 'Puddle jumping time!'],
  wind: ['My hat almost blew away!'], snow: ['Snowball fight later?', 'My nose is cold!'], storm: ['That thunder was loud!'],
};
const LOOKS = [
  { skin: '#8d5524', hair: '#1b1b1b', shirt: '#ff6f59', pants: '#2b3a55', style: 'bun' },
  { skin: '#f1c27d', hair: '#e0b04a', shirt: '#2f7d4f', pants: '#4a4a6a', style: 'short' },
  { skin: '#c68642', hair: '#3a2314', shirt: '#9c6bc0', pants: '#2b2b2b', style: 'curly' },
  { skin: '#ffdbac', hair: '#b5482c', shirt: '#ffc93c', pants: '#3a5a8a', style: 'long' },
  { skin: '#e0ac69', hair: '#222', shirt: '#3aa6a0', pants: '#5a4030', style: 'cap' },
  { skin: '#6b4226', hair: '#0e0e0e', shirt: '#e57c5b', pants: '#2b3a55', style: 'short' },
];
const npcs = KID_NAMES.map((name, i) => {
  let x, y; do { x = 100 + Math.random() * (P.W - 200); y = 100 + Math.random() * (P.H - 200); } while (P.blocked(x, y, 16));
  return { name, look: LOOKS[i], x, y, tx: x, ty: y, dir: 1, walk: 0, wait: Math.random() * 4, bubble: null, bubbleT: 0, talkIn: 8 + Math.random() * 20 };
});

// ================= Networking =================
let ws = null, retry = 0;
function connect() {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onopen = () => { retry = 0; connected = true; join(S.room); };
  ws.onclose = () => {
    connected = false; animals.clear(); others.clear();
    log(null, 'Connection lost. Reconnecting...');
    setTimeout(connect, Math.min(10000, 1000 * 2 ** retry++));
  };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } onMsg(m); };
}
function send(m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }
function join(code) { send({ t: 'join', room: code, name: S.name, look: S.look, level: level() }); }

function onMsg(m) {
  switch (m.t) {
    case 'welcome':
      if (m.room !== roomCode) closeVideo();
      myId = m.id; roomCode = m.room; inLobby = m.lobby; videoOK = m.video; S.room = m.room;
      others.clear(); poops.clear(); animals.clear();
      for (const p of m.players) if (p.id !== myId) others.set(p.id, { ...p, x: 420, y: 1190, dx: 420, dy: 1190, dir: 1, walk: 0 });
      for (const p of m.poops) poops.set(p.id, p);
      log(null, inLobby ? 'You are in Town, the public room. Make a private room in Friends to play with just your friends.' : `You joined private room ${m.room}.`);
      $('videoBtn').classList.toggle('off', inLobby);
      if (panelOpen === 'room' || panelOpen === 'video') openPanel(panelOpen);
      break;
    case 'tick': {
      clockBase = m.c; clockAt = performance.now();
      const seen = new Set();
      for (const [id, b, x, y, flee] of m.a) {
        seen.add(id);
        const a = animals.get(id);
        if (a) { if (x !== a.x) a.dir = x > a.x ? 1 : -1; a.moving = x !== a.x || y !== a.y; a.x = x; a.y = y; a.flee = flee; }
        else animals.set(id, { id, b, x, y, dx: x, dy: y, dir: 1, flee, moving: false, bubble: null, bubbleT: 0 });
      }
      for (const id of animals.keys()) if (!seen.has(id)) animals.delete(id);
      for (const [id, x, y, dir] of m.p) {
        if (id === myId) continue;
        const o = others.get(id); if (!o) continue;
        o.moving = x !== o.x || y !== o.y; o.x = x; o.y = y; o.dir = dir;
      }
      break;
    }
    case 'joined': others.set(m.player.id, { ...m.player, x: 420, y: 1190, dx: 420, dy: 1190, dir: 1, walk: 0 }); log(null, `${m.player.name} joined.`); refreshRoomPanel(); break;
    case 'left': { const o = others.get(m.id); if (o) log(null, `${o.name} left.`); others.delete(m.id); refreshRoomPanel(); break; }
    case 'look': { const o = others.get(m.player.id); if (o) Object.assign(o, m.player); break; }
    case 'chat': {
      log(m.name, m.text);
      const who = m.id === myId ? me : others.get(m.id);
      if (who) { who.bubble = m.text; who.bubbleT = 5; }
      break;
    }
    case 'emote': { const who = m.id === myId ? me : others.get(m.id); if (who) { who.emote = m.e; who.emoteT = 3; } break; }
    case 'system': log(null, m.text); break;
    case 'caught': onCaught(m); break;
    case 'miss': toast('It got away! Get closer and try again.'); break;
    case 'gone': {
      animals.delete(m.id);
      const o = others.get(m.by); if (o) { o.bubble = `Caught ${petLabel(P.BREEDS[m.b])}!`; o.bubbleT = 2.5; }
      break;
    }
    case 'poop': poops.set(m.p.id, m.p); break;
    case 'scooped':
      poops.delete(m.id);
      if (m.mine) { S.stats.scooped++; addXP(10); addMoney(1); float(me.x, me.y - 50, '+10 XP'); }
      break;
  }
}

// ================= Catching =================
const reach = () => (S.perms.net ? 98 : 70);
const PET_NAMES = ['Biscuit', 'Pepper', 'Nugget', 'Mochi', 'Luna', 'Max', 'Cocoa', 'Pickles', 'Waffles', 'Ziggy', 'Peanut', 'Daisy', 'Bean', 'Noodle', 'Maple', 'Pip', 'Rocket', 'Sunny', 'Taco', 'Bubbles', 'Clover', 'Mango', 'Pudding', 'Scout'];
const petLabel = br => { const sp = P.SPECIES[br.species].name.toLowerCase(); const n = br.name.toLowerCase().includes(sp) ? br.name : `${br.name} ${sp}`; return (/^[AEIOU]/.test(n) ? 'an ' : 'a ') + n; };
function tryCatch(a) {
  if (!a) return;
  send({ t: 'catch', id: a.id, net: !!S.perms.net });
}
function onCaught(m) {
  const br = P.BREEDS[m.b], sp = P.SPECIES[br.species];
  animals.delete(m.id);
  const now = performance.now() / 1000;
  streak = now - lastCatch < 60 ? streak + 1 : 1; lastCatch = now;
  S.stats.bestStreak = Math.max(S.stats.bestStreak, streak);
  const mult = 1 + Math.min(streak - 1, 10) * 0.1;
  const pay = Math.round(br.pay * mult * (1 + 0.02 * (level() - 1)) * (br.night ? 1.5 : 1));
  S.stats.caught++;
  addMoney(pay); addXP(5);
  float(me.x, me.y - 60, `+$${pay}`);
  me.bubble = `${sp.sound} ${rnd(sp.caught)}`; me.bubbleT = 3;
  // take it home if there is room
  let home = null;
  const count = id => S.pets.filter(p => p.home === id).length;
  if (count(S.activeHome) < homeOf(S.activeHome).cap) home = S.activeHome;
  else home = S.homes.find(id => count(id) < homeOf(id).cap) || null;
  if (home) {
    S.pets.push({ id: S.nextPet++, b: br.i, name: rnd(PET_NAMES), home, hunger: 70, clean: 60, fun: 70, collar: false, cd: {} });
    toast(`Caught ${petLabel(br)}! +$${pay}${mult > 1 ? ` (streak x${mult.toFixed(1)})` : ''}. It went to your ${homeOf(home).name}.`);
  } else {
    toast(`Caught ${petLabel(br)}! +$${pay}. Your homes are full, so it went back to its owner.`);
  }
  hud(); save();
}

// ================= Input =================
const keys = new Set();
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') { if (e.key === 'Escape') e.target.blur(); return; }
  if (e.key === 'Escape') { closePanel(); return; }
  if (!panelOpen && (e.key === 'e' || e.key === 'E' || e.key === ' ')) { e.preventDefault(); doAction(); return; }
  if (e.key === 'Enter' && !panelOpen) { $('chatInput').focus(); e.preventDefault(); return; }
  keys.add(e.key.toLowerCase());
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

let joy = { x: 0, y: 0, on: false, pid: null };
const stick = $('joystick'), knob = $('knob');
stick.addEventListener('pointerdown', e => { joy.on = true; joy.pid = e.pointerId; stick.setPointerCapture(e.pointerId); moveJoy(e); });
stick.addEventListener('pointermove', e => { if (joy.on && e.pointerId === joy.pid) moveJoy(e); });
const endJoy = () => { joy = { x: 0, y: 0, on: false, pid: null }; knob.style.transform = ''; };
stick.addEventListener('pointerup', endJoy); stick.addEventListener('pointercancel', endJoy);
function moveJoy(e) {
  const r = stick.getBoundingClientRect(), R = r.width / 2;
  let dx = e.clientX - r.left - R, dy = e.clientY - r.top - R;
  const l = Math.hypot(dx, dy); if (l > R) { dx = dx / l * R; dy = dy / l * R; }
  joy.x = dx / R; joy.y = dy / R; me.tx = null;
  knob.style.transform = `translate(${dx}px,${dy}px)`;
}
addEventListener('touchstart', () => document.body.classList.add('touch'), { once: true, passive: true });

let cam = { x: 0, y: 0 };
const toWorld = (sx, sy) => ({ x: sx / ZOOM + cam.x, y: sy / ZOOM + cam.y });
cv.addEventListener('pointerdown', e => {
  if (!started) return;
  const w = toWorld(e.clientX, e.clientY);
  // tapped an animal?
  let best = null, bd = 34;
  for (const a of animals.values()) { const d = Math.hypot(a.dx - w.x, a.dy - 8 - w.y); if (d < bd) { bd = d; best = a; } }
  if (best) {
    if (Math.hypot(best.dx - me.x, best.dy - me.y) <= reach()) tryCatch(best);
    else { me.tx = best.dx; me.ty = best.dy; }
    return;
  }
  for (const p of poops.values()) if (Math.hypot(p.x - w.x, p.y - w.y) < 26) { me.tx = p.x; me.ty = p.y; return; }
  for (const n of npcs) if (Math.hypot(n.x - w.x, n.y - 20 - w.y) < 30) {
    if (Math.hypot(n.x - me.x, n.y - me.y) < 120) talkNpc(n); else { me.tx = n.x; me.ty = n.y + 30; }
    return;
  }
  for (const t of P.TREES) if (t.fruit && Math.hypot(t.x - w.x, t.y - 30 - w.y) < 40) {
    if (Math.hypot(t.x - me.x, t.y - me.y) < 90) pick(t); else { me.tx = t.x; me.ty = t.y + 30; }
    return;
  }
  for (const b of P.BUILDINGS) if (b.door && w.x > b.x && w.x < b.x + b.w && w.y > b.y && w.y < b.y + b.h) {
    me.tx = b.x + b.w / 2; me.ty = b.y + b.h + 24; me.enterOnArrive = b; return;
  }
  me.tx = w.x; me.ty = w.y; me.enterOnArrive = null;
});

$('actionBtn').addEventListener('click', doAction);

function nearestAnimal() {
  let best = null, bd = reach();
  for (const a of animals.values()) { const d = Math.hypot(a.dx - me.x, a.dy - me.y); if (d < bd) { bd = d; best = a; } }
  return best;
}
function nearTree() { return P.TREES.find(t => t.fruit && treeReady(t) && Math.hypot(t.x - me.x, t.y - me.y) < 80); }
function nearDoor() { return P.BUILDINGS.find(b => b.door && Math.hypot(b.x + b.w / 2 - me.x, b.y + b.h + 10 - me.y) < 60); }
function nearNpc() { return npcs.find(n => Math.hypot(n.x - me.x, n.y - me.y) < 70); }
function context() {
  const a = nearestAnimal(); if (a) return ['Catch', () => tryCatch(a)];
  const t = nearTree(); if (t) return ['Pick', () => pick(t)];
  const d = nearDoor(); if (d) return ['Enter', () => openPanel(d.type)];
  const n = nearNpc(); if (n) return ['Talk', () => talkNpc(n)];
  return ['Catch', () => toast('Get close to a pet, then catch it!')];
}
function doAction() { context()[1](); }

function talkNpc(n) {
  const w = S.weather !== 'sunny' && Math.random() < 0.4 ? KID_WEATHER[S.weather] : KID_LINES;
  n.bubble = rnd(w); n.bubbleT = 4; n.wait = 3; n.tx = n.x; n.ty = n.y;
  n.dir = me.x > n.x ? 1 : -1;
}

// ================= Fruit =================
const treeReady = t => Date.now() >= (S.trees[t.id] || 0);
function pick(t) {
  if (!treeReady(t)) { toast('No fruit yet. It grows back in a minute.'); return; }
  S.trees[t.id] = Date.now() + 60000;
  S.fruit[t.fruit]++; S.stats.picked++; addXP(1);
  float(t.x, t.y - 60, `+1 ${t.fruit}`);
  toast(`You picked an ${t.fruit}! Sell fruit at the Pet Shop.`);
}

// ================= Speech for roaming animals =================
let chatterIn = 2;
function animalChatter(dt) {
  if ((chatterIn -= dt) > 0) return;
  chatterIn = 2.5 + Math.random() * 3;
  const vis = [...animals.values()].filter(a => Math.abs(a.dx - me.x) < VW / ZOOM / 2 && Math.abs(a.dy - me.y) < VH / ZOOM / 2);
  if (!vis.length) return;
  const a = rnd(vis), sp = P.SPECIES[P.BREEDS[a.b].species];
  let line = Math.random() < 0.35 ? rnd(P.WEATHER_LINES[S.weather]) : rnd(sp.roam);
  if (P.isNight(gameTime()) && Math.random() < 0.3) line = rnd(['It is so dark out here.', 'I see the moon!', 'Shh, everyone is sleeping.']);
  a.bubble = Math.random() < 0.4 ? `${sp.sound} ${line}` : line; a.bubbleT = 3.5;
}

// ================= Update =================
let started = false, posTimer = 0, careTimer = 0;
function update(dt) {
  // movement
  let vx = 0, vy = 0;
  if (!panelOpen) {
    if (keys.has('w') || keys.has('arrowup')) vy -= 1;
    if (keys.has('s') || keys.has('arrowdown')) vy += 1;
    if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
    if (keys.has('d') || keys.has('arrowright')) vx += 1;
    if (joy.on) { vx = joy.x; vy = joy.y; }
  }
  if (vx || vy) me.tx = null;
  else if (me.tx != null) {
    const dx = me.tx - me.x, dy = me.ty - me.y, d = Math.hypot(dx, dy);
    if (d < 6) { me.tx = null; if (me.enterOnArrive) { openPanel(me.enterOnArrive.type); me.enterOnArrive = null; } }
    else { vx = dx / d; vy = dy / d; }
  }
  const l = Math.hypot(vx, vy);
  if (l > 1) { vx /= l; vy /= l; }
  const speed = 175 * (S.perms.sneakers ? 1.25 : 1);
  me.moving = l > 0.1;
  if (me.moving) {
    const nx = me.x + vx * speed * dt, ny = me.y + vy * speed * dt;
    if (!P.blocked(nx, me.y, 14)) me.x = nx; else if (me.tx != null && Math.abs(vy) < 0.2) me.tx = null;
    if (!P.blocked(me.x, ny, 14)) me.y = ny; else if (me.tx != null && Math.abs(vx) < 0.2) me.tx = null;
    if (Math.abs(vx) > 0.1) me.dir = vx > 0 ? 1 : -1;
    me.walk += dt * 10;
  }
  if ((posTimer -= dt) <= 0) { posTimer = 0.1; send({ t: 'pos', x: Math.round(me.x), y: Math.round(me.y), dir: me.dir }); }

  // auto scoop poop you walk over
  for (const p of poops.values()) if (!p.asked && Math.hypot(p.x - me.x, p.y - me.y) < 26) { p.asked = true; send({ t: 'scoop', id: p.id }); setTimeout(() => (p.asked = false), 1500); }

  // smooth other things toward their network positions
  const k = 1 - Math.exp(-dt * 12);
  for (const a of animals.values()) { a.dx += (a.x - a.dx) * k; a.dy += (a.y - a.dy) * k; if (a.bubbleT > 0) a.bubbleT -= dt; a.t = (a.t || 0) + dt * (a.moving ? 1 : 0.2); }
  for (const o of others.values()) {
    o.dx += (o.x - o.dx) * k; o.dy += (o.y - o.dy) * k;
    if (o.moving) o.walk += dt * 10;
    if (o.bubbleT > 0) o.bubbleT -= dt; if (o.emoteT > 0) o.emoteT -= dt;
  }
  if (me.bubbleT > 0) me.bubbleT -= dt; if (me.emoteT > 0) me.emoteT -= dt;

  // neighbor kids wander
  for (const n of npcs) {
    if (n.bubbleT > 0) n.bubbleT -= dt;
    if ((n.talkIn -= dt) <= 0) { n.talkIn = 15 + Math.random() * 25; if (Math.hypot(n.x - me.x, n.y - me.y) < 500) { n.bubble = rnd(Math.random() < 0.3 ? KID_WEATHER[S.weather] : KID_LINES); n.bubbleT = 4; } }
    if (n.wait > 0) { n.wait -= dt; continue; }
    const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
    if (d < 5) { n.wait = 1 + Math.random() * 4; const a = Math.random() * 6.28; n.tx = n.x + Math.cos(a) * 200; n.ty = n.y + Math.sin(a) * 200; continue; }
    const nx = n.x + dx / d * 80 * dt, ny = n.y + dy / d * 80 * dt;
    if (P.blocked(nx, ny, 16)) { n.tx = n.x; n.ty = n.y; continue; }
    n.x = nx; n.y = ny; n.dir = dx > 0 ? 1 : -1; n.walk += dt * 9;
  }
  animalChatter(dt);

  // pets at home slowly get hungry and earn money every few seconds
  if ((careTimer -= dt) <= 0) {
    careTimer = 10;
    for (const p of S.pets) { p.hunger = Math.max(0, p.hunger - 0.5); p.clean = Math.max(0, p.clean - 0.35); p.fun = Math.max(0, p.fun - 0.5); joCheck(p, false); }
    const earn = totalRate() * 10 / 3600;
    if (earn > 0) addMoney(earn);
    if (panelOpen === 'home') refreshNeeds();
  }
  if (streak && performance.now() / 1000 - lastCatch > 60) streak = 0;

  // action button label
  const [label] = context();
  const ab = $('actionBtn');
  if (ab.textContent !== label) ab.textContent = label;
  ab.classList.toggle('dim', label === 'Catch' && !nearestAnimal());
  updateWeather(dt);
}

// ================= Drawing helpers =================
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function ell(c, x, y, rx, ry, fill) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.283); c.fillStyle = fill; c.fill(); }
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  r = clamp(Math.round(r * f), 0, 255); g = clamp(Math.round(g * f), 0, 255); b = clamp(Math.round(b * f), 0, 255);
  return `rgb(${r},${g},${b})`;
}
function hash(x, y) { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); }

function drawGround(x0, y0, x1, y1) {
  const snow = S.weather === 'snow';
  ctx.fillStyle = snow ? '#e9f1f4' : '#7cc46a'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  // tufts and flowers
  const g = 70;
  for (let gx = Math.floor(x0 / g) * g; gx < x1; gx += g) for (let gy = Math.floor(y0 / g) * g; gy < y1; gy += g) {
    const h = hash(gx, gy);
    if (h < 0.5) { ctx.fillStyle = snow ? '#d5e2e8' : '#6ab55a'; ctx.fillRect(gx + h * 50, gy + hash(gy, gx) * 50, 6, 3); }
    else if (h > 0.93 && !snow) { ell(ctx, gx + 20, gy + 30, 3, 3, h > 0.965 ? '#ffd84a' : '#ff8fb1'); }
  }
  // sidewalks then roads
  for (const [x, y, w, h] of P.ROADS) { ctx.fillStyle = '#d8d2c4'; ctx.fillRect(x - 18, y - 18, w + 36, h + 36); }
  for (const [x, y, w, h] of P.ROADS) {
    ctx.fillStyle = '#5b5f66'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#f2d24a'; ctx.lineWidth = 4; ctx.setLineDash([26, 22]);
    ctx.beginPath();
    if (w > h) { ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); } else { ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); }
    ctx.stroke(); ctx.setLineDash([]);
  }
  // crosswalks
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  for (const vx of [980, 1980]) for (const hy of [680, 1440]) for (let i = 0; i < 6; i++) { ctx.fillRect(vx - 16, hy + 6 + i * 14, 12, 8); ctx.fillRect(vx + 94, hy + 6 + i * 14, 12, 8); }
}

function drawBuilding(b, t) {
  const { x, y, w, h, color } = b;
  if (b.type === 'pond') {
    ell(ctx, x + w / 2, y + h / 2, w / 2 + 8, h / 2 + 8, '#c9b48a');
    ell(ctx, x + w / 2, y + h / 2, w / 2, h / 2, S.weather === 'snow' ? '#cfe6f2' : '#4fa3d9');
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + w * (0.3 + i * 0.2), y + h * 0.5 + Math.sin(t + i) * 6, 14, 0.2, 2.9); ctx.stroke(); }
    // ducks
    for (let i = 0; i < 2; i++) { const dx = x + w / 2 + Math.cos(t * 0.3 + i * 3) * 90, dy = y + h / 2 + Math.sin(t * 0.3 + i * 3) * 40; ell(ctx, dx, dy, 12, 8, '#fff'); ell(ctx, dx + 9, dy - 7, 6, 6, '#fff'); ctx.fillStyle = '#ff9f1a'; ctx.fillRect(dx + 13, dy - 8, 6, 3); }
    label(b.name, x + w / 2, y - 6);
    return;
  }
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(x + 8, y + 10, w, h);
  // walls
  const wallTop = y + h * 0.38;
  ctx.fillStyle = b.type === 'apt' ? color : '#f4ead8'; ctx.fillRect(x, wallTop, w, h - (wallTop - y));
  // roof
  ctx.fillStyle = b.type === 'apt' ? shade(color, 0.75) : color;
  ctx.beginPath(); ctx.moveTo(x - 10, wallTop); ctx.lineTo(x + 18, y); ctx.lineTo(x + w - 18, y); ctx.lineTo(x + w + 10, wallTop); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = shade(color, 0.6); ctx.lineWidth = 3; ctx.stroke();
  if (S.weather === 'snow') { ctx.fillStyle = '#fff'; ctx.fillRect(x + 18, y, w - 36, 10); }
  // windows (lit at night)
  const night = P.isNight(gameTime());
  const cols = Math.max(2, Math.floor(w / 70)), rows = b.type === 'apt' ? 2 : 1;
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const wx = x + 20 + c * ((w - 40) / cols) + 6, wy = wallTop + 14 + r * 46;
    if (Math.abs(wx + 15 - (x + w / 2)) < 30 && r === rows - 1) continue;
    ctx.fillStyle = night ? '#ffe38a' : '#a9d8f2'; ctx.fillRect(wx, wy, 30, 26);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(wx, wy, 30, 26);
  }
  // door
  const dx = x + w / 2 - 18, dy = y + h - 50;
  ctx.fillStyle = b.door ? '#7a4a2a' : '#8a6a4a'; rr(ctx, dx, dy, 36, 50, 6); ctx.fill();
  ell(ctx, dx + 28, dy + 28, 3, 3, '#ffd84a');
  if (b.type === 'shop') { // awning
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#fff' : color; ctx.fillRect(x + i * w / 8, wallTop - 4, w / 8, 20); }
  }
  if (b.type === 'home') { ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.moveTo(x + w / 2, dy - 24); ctx.lineTo(x + w / 2 + 14, dy - 8); ctx.lineTo(x + w / 2 - 14, dy - 8); ctx.fill(); }
  label(b.name, x + w / 2, y - 8, b.door);
  if (b.door) {
    const near = Math.hypot(x + w / 2 - me.x, y + h + 10 - me.y) < 60;
    if (near) { ctx.font = '600 13px Fredoka, sans-serif'; ctx.fillStyle = '#1d2b24'; ctx.textAlign = 'center'; ctx.fillText('Press E or tap to go in', x + w / 2, y + h + 32); }
  }
}
function label(text, x, y, strong) {
  ctx.font = `${strong ? 700 : 600} ${strong ? 18 : 15}px Fredoka, sans-serif`; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = strong ? '#1d2b24' : 'rgba(255,250,240,.9)'; rr(ctx, x - w / 2, y - 18, w, 24, 10); ctx.fill();
  ctx.fillStyle = strong ? '#fff' : '#1d2b24'; ctx.fillText(text, x, y);
}

function drawTree(tr, t) {
  const sway = S.weather === 'wind' || S.weather === 'storm' ? Math.sin(t * 3 + tr.id) * 5 : 0;
  ell(ctx, tr.x, tr.y + 4, 26, 9, 'rgba(0,0,0,.18)');
  ctx.fillStyle = '#7a5230'; ctx.fillRect(tr.x - 6, tr.y - 30, 12, 34);
  const snow = S.weather === 'snow';
  ell(ctx, tr.x + sway, tr.y - 52, 34, 30, snow ? '#d9ece4' : '#3f9a4a');
  ell(ctx, tr.x - 14 + sway, tr.y - 44, 22, 18, snow ? '#e8f4ee' : '#4fb35a');
  if (tr.fruit && treeReady(tr)) {
    const c = tr.fruit === 'apple' ? '#e23b3b' : '#ff9b1a';
    [[-16, -60], [12, -66], [18, -44], [-6, -40], [0, -72]].forEach(([fx, fy]) => { ell(ctx, tr.x + fx + sway, tr.y + fy, 5.5, 5.5, c); });
  }
}

function drawKid(x, y, look, dir, walk, moving, name, mine, extra) {
  const sw = moving ? Math.sin(walk) * 5 : 0;
  const bob = extra && extra.emote === 'dance' && extra.emoteT > 0 ? Math.abs(Math.sin(performance.now() / 120)) * 6 : 0;
  y -= bob;
  ell(ctx, x, y + 2 + bob, 14, 5, 'rgba(0,0,0,.2)');
  ctx.fillStyle = look.pants; ctx.fillRect(x - 8 + sw * 0.4, y - 16, 6, 16); ctx.fillRect(x + 2 - sw * 0.4, y - 16, 6, 16);
  ctx.fillStyle = '#333'; ctx.fillRect(x - 9 + sw * 0.4, y - 2, 8, 4); ctx.fillRect(x + 1 - sw * 0.4, y - 2, 8, 4);
  ctx.fillStyle = look.shirt; rr(ctx, x - 11, y - 34, 22, 20, 6); ctx.fill();
  ctx.fillStyle = look.skin; ctx.fillRect(x - 15, y - 32 + sw * 0.3, 5, 14); ctx.fillRect(x + 10, y - 32 - sw * 0.3, 5, 14);
  ell(ctx, x, y - 46, 12, 12, look.skin);
  ctx.fillStyle = look.hair;
  if (look.style === 'cap') { ctx.beginPath(); ctx.arc(x, y - 49, 12, Math.PI, 0); ctx.fill(); ctx.fillRect(x + (dir > 0 ? 0 : -18), y - 51, 18, 4); }
  else {
    ctx.beginPath(); ctx.arc(x, y - 49, 12.5, Math.PI * 1.05, -0.05); ctx.fill();
    if (look.style === 'long') { ctx.fillRect(x - 13, y - 50, 5, 18); ctx.fillRect(x + 8, y - 50, 5, 18); }
    if (look.style === 'bun') ell(ctx, x, y - 62, 7, 6, look.hair);
    if (look.style === 'curly') for (let i = -2; i <= 2; i++) ell(ctx, x + i * 5, y - 58, 5, 5, look.hair);
  }
  ctx.fillStyle = '#1d2b24'; ell(ctx, x - 4 + dir * 2, y - 46, 1.8, 2.2, '#1d2b24'); ell(ctx, x + 4 + dir * 2, y - 46, 1.8, 2.2, '#1d2b24');
  ctx.strokeStyle = '#1d2b24'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + dir * 2, y - 42, 3, 0.2, 2.9); ctx.stroke();
  ctx.font = `${mine ? 700 : 600} 13px Fredoka, sans-serif`; ctx.textAlign = 'center';
  const tw = ctx.measureText(name).width + 12;
  ctx.fillStyle = mine ? '#ffc93c' : 'rgba(29,43,36,.75)'; rr(ctx, x - tw / 2, y - 80, tw, 18, 8); ctx.fill();
  ctx.fillStyle = mine ? '#1d2b24' : '#fff'; ctx.fillText(name, x, y - 67);
}

function drawAnimal(a, t, night) {
  const br = P.BREEDS[a.b], sp = br.species, d = a.dir || 1, x = a.dx, y = a.dy;
  const run = a.moving ? Math.sin(a.t * (a.flee ? 22 : 14)) : 0;
  const c = br.color, ac = br.accent, eye = night && br.night ? '#ffe84a' : '#1d2b24';
  ctx.save(); ctx.translate(x, y);
  if (sp === 'bird') {
    const lift = 26 + Math.sin(t * 3 + a.id) * 4;
    ell(ctx, 0, 2, 9, 3, 'rgba(0,0,0,.15)');
    ctx.translate(0, -lift); ctx.scale(d, 1);
    const flap = Math.sin(t * 18 + a.id) * 8;
    ctx.fillStyle = shade(c, 0.8); ctx.beginPath(); ctx.moveTo(-2, -2); ctx.lineTo(-12, -8 - flap); ctx.lineTo(4, -4); ctx.fill();
    ell(ctx, 0, 0, 10, 8, c);
    ell(ctx, 7, -6, 6, 6, br.name === 'Owl' ? c : ac);
    ctx.fillStyle = '#ff9f1a'; ctx.beginPath(); ctx.moveTo(12, -6); ctx.lineTo(16, -4); ctx.lineTo(12, -3); ctx.fill();
    ell(ctx, 9, -7, br.name === 'Owl' ? 2.5 : 1.5, br.name === 'Owl' ? 2.5 : 1.5, eye);
    ctx.fillStyle = shade(c, 0.8); ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-17, 4); ctx.lineTo(-9, 4); ctx.fill();
    if (br.name === 'Cockatoo' || br.name === 'Cockatiel') { ctx.fillStyle = ac; ctx.beginPath(); ctx.moveTo(5, -11); ctx.lineTo(2, -19); ctx.lineTo(9, -12); ctx.fill(); }
  } else {
    ell(ctx, 0, 2, sp === 'dog' || sp === 'ferret' ? 18 : 13, 4.5, 'rgba(0,0,0,.2)');
    ctx.scale(d, 1);
    if (sp === 'dog') {
      const leg = br.name === 'Corgi' || br.name === 'Bulldog' ? 5 : br.name === 'Greyhound' ? 12 : 8;
      const bw = br.name === 'Greyhound' ? 15 : br.name === 'Bulldog' ? 16 : 17, bh = br.name === 'Greyhound' ? 7 : br.name === 'Bulldog' ? 11 : 9;
      ctx.fillStyle = shade(c, 0.85);
      [[-10, run], [-4, -run], [6, run], [12, -run]].forEach(([lx, s]) => ctx.fillRect(lx - 2 + s * 2, -leg, 4, leg));
      ctx.strokeStyle = shade(c, 0.85); ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-bw + 2, -leg - bh / 2); ctx.quadraticCurveTo(-bw - 8, -leg - bh - 6 + run * 3, -bw - 4, -leg - bh - 10); ctx.stroke();
      ell(ctx, 0, -leg - bh / 2, bw, bh, c);
      if (br.name === 'Dalmatian') [[-8, -leg - 6], [3, -leg - 9], [9, -leg - 3], [-2, -leg - 2]].forEach(([sx, sy]) => ell(ctx, sx, sy, 2.5, 2.5, ac));
      if (br.name === 'Corgi' || br.name === 'Husky' || br.name === 'Shiba Inu') ell(ctx, 4, -leg - 2, bw * 0.6, bh * 0.45, ac);
      const hx = bw - 1, hy = -leg - bh - 4;
      ell(ctx, hx, hy, 9, 8.5, c);
      ell(ctx, hx + 7, hy + 3, 5, 4, br.name === 'Husky' || br.name === 'Corgi' || br.name === 'Shiba Inu' ? ac : shade(c, 0.9));
      ell(ctx, hx + 11, hy + 1, 2, 2, '#1d2b24');
      ell(ctx, hx + 3, hy - 2, 1.6, 1.8, eye);
      ctx.fillStyle = br.name === 'Labrador' || br.name === 'Dalmatian' || br.name === 'Poodle' || br.name === 'Bulldog' ? shade(c, 0.7) : c;
      if (['Husky', 'Corgi', 'Shiba Inu'].includes(br.name)) { ctx.beginPath(); ctx.moveTo(hx - 6, hy - 4); ctx.lineTo(hx - 3, hy - 15); ctx.lineTo(hx + 1, hy - 6); ctx.fill(); }
      else { ell(ctx, hx - 5, hy + 1, 3.5, 7, ctx.fillStyle); }
      if (br.name === 'Poodle') { ell(ctx, hx - 1, hy - 8, 6, 4, ac); ell(ctx, -bw - 4, -leg - bh - 10, 4, 4, ac); }
    } else if (sp === 'cat') {
      ctx.fillStyle = shade(c, 0.85);
      [[-8, run], [-3, -run], [5, run], [9, -run]].forEach(([lx, s]) => ctx.fillRect(lx - 2 + s * 2, -8, 3.5, 8));
      ctx.strokeStyle = br.name === 'Siamese' ? ac : shade(c, 0.85); ctx.lineWidth = br.name === 'Maine Coon' || br.name === 'Persian' ? 6 : 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-13, -12); ctx.quadraticCurveTo(-24, -14, -20, -28 + run * 2); ctx.stroke();
      ell(ctx, 0, -13, 14, 7.5, c);
      if (br.name === 'Tabby') { ctx.strokeStyle = ac; ctx.lineWidth = 2; for (let i = -6; i <= 6; i += 5) { ctx.beginPath(); ctx.moveTo(i, -20); ctx.lineTo(i - 2, -9); ctx.stroke(); } }
      ell(ctx, 13, -22, 8, 7.5, c);
      if (br.name === 'Siamese') ell(ctx, 17, -20, 4.5, 4, ac);
      ctx.fillStyle = br.name === 'Siamese' ? ac : c;
      ctx.beginPath(); ctx.moveTo(7, -26); ctx.lineTo(8, -35); ctx.lineTo(12, -28); ctx.fill();
      ctx.beginPath(); ctx.moveTo(14, -28); ctx.lineTo(18, -35); ctx.lineTo(19, -26); ctx.fill();
      ell(ctx, 16, -23, 1.6, 2, eye);
      ctx.strokeStyle = 'rgba(29,43,36,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(18, -19); ctx.lineTo(27, -20); ctx.moveTo(18, -18); ctx.lineTo(27, -16); ctx.stroke();
    } else if (sp === 'rabbit') {
      const hop = a.moving ? Math.abs(Math.sin(a.t * 10)) * 7 : 0;
      ctx.translate(0, -hop);
      ell(ctx, -11, -10, 5, 5, '#fff');
      ell(ctx, 0, -10, br.name === 'Flemish Giant' ? 15 : 12, br.name === 'Flemish Giant' ? 11 : 9, c);
      if (br.name === 'Dutch') ell(ctx, 2, -8, 6, 6, '#fff');
      ell(ctx, 10, -18, 7.5, 7, br.name === 'Dutch' ? ac : c);
      if (br.name === 'Lionhead') ell(ctx, 7, -18, 9, 9, ac), ell(ctx, 10, -18, 7, 6.5, c);
      ctx.fillStyle = br.name === 'Dutch' ? ac : c;
      if (br.name === 'Holland Lop') { ell(ctx, 5, -14, 3.5, 9, shade(c, 0.85)); }
      else { ell(ctx, 7, -32, 3, 10, ctx.fillStyle); ell(ctx, 11, -31, 3, 10, ctx.fillStyle); ell(ctx, 7, -32, 1.4, 7, '#f4b8c0'); }
      ell(ctx, 13, -19, 1.6, 1.8, eye); ell(ctx, 17, -16, 1.5, 1.2, '#f48aa0');
    } else if (sp === 'guineapig') {
      const wob = a.moving ? Math.sin(a.t * 16) * 1.5 : 0;
      ell(ctx, 0, -8 + wob, 14, 9, c);
      if (br.name === 'Abyssinian') ell(ctx, -3, -9, 7, 6, ac);
      if (br.name === 'Peruvian') { ctx.fillStyle = ac; ctx.fillRect(-14, -8, 28, 6); }
      ell(ctx, 11, -10 + wob, 7, 6.5, br.name === 'Teddy' ? ac : c);
      ell(ctx, 8, -16 + wob, 3, 2.5, '#d48a8a');
      ell(ctx, 13, -11 + wob, 1.5, 1.7, eye);
    } else if (sp === 'hamster') {
      const wob = a.moving ? Math.sin(a.t * 20) * 1.5 : 0;
      ell(ctx, 0, -7 + wob, 10, 8, c);
      ell(ctx, 2, -4 + wob, 6, 4.5, ac);
      ell(ctx, 8, -10 + wob, 6.5, 6, c);
      ell(ctx, 10, -7 + wob, 3.5, 3, ac);
      ell(ctx, 5, -15 + wob, 2.5, 2.5, '#e8a0a0');
      ell(ctx, 11, -11 + wob, 1.4, 1.6, eye);
    } else if (sp === 'ferret') {
      const wig = a.moving ? Math.sin(a.t * 18) * 3 : 0;
      ctx.fillStyle = shade(c, 0.8);
      [[-12, run], [-7, -run], [8, run], [12, -run]].forEach(([lx, s]) => ctx.fillRect(lx - 2 + s * 2, -6, 3.5, 6));
      ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-18, -9); ctx.quadraticCurveTo(-26, -6 + wig, -30, -10); ctx.stroke();
      ell(ctx, 0, -10 + wig * 0.3, 20, 6, c);
      ell(ctx, 19, -12, 7, 5.5, ac);
      ctx.fillStyle = br.name === 'Albino' ? '#f0d8d0' : shade(c, 0.6); ctx.fillRect(16, -15, 8, 3);
      ell(ctx, 21, -14, 1.5, 1.5, br.name === 'Albino' ? '#d04a5a' : eye);
      ell(ctx, 26, -11, 1.6, 1.4, '#f48aa0');
      ell(ctx, 15, -17, 2.5, 2.5, ac);
    } else if (sp === 'turtle') {
      const step = a.moving ? Math.sin(a.t * 6) * 2 : 0;
      ctx.fillStyle = '#9bb06a';
      [[-9, step], [8, -step]].forEach(([lx, s]) => { ell(ctx, lx + s, -2, 4, 3, '#9bb06a'); });
      ell(ctx, 16 + step * 0.5, -7, 5.5, 4.5, '#9bb06a');
      ell(ctx, 18 + step * 0.5, -8, 1.3, 1.3, eye);
      if (br.name === 'Red-eared Slider') ell(ctx, 15 + step * 0.5, -6, 2.5, 1.4, ac);
      ctx.beginPath(); ctx.ellipse(0, -7, 14, 10, 0, Math.PI, 0); ctx.fillStyle = c; ctx.fill();
      ctx.fillStyle = shade(c, 0.7); ctx.fillRect(-14, -8, 28, 3);
      ctx.strokeStyle = br.name === 'Red-eared Slider' ? shade(c, 0.7) : ac; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-6, -15); ctx.lineTo(-2, -9); ctx.lineTo(6, -9); ctx.lineTo(7, -15); ctx.stroke();
    }
  }
  ctx.restore();
  if (br.rare) { const s = Math.sin(t * 4 + a.id) * 0.5 + 0.5; ctx.fillStyle = `rgba(255,216,74,${0.4 + s * 0.6})`; star(x - 14, y - 34, 4 + s * 2); }
  if (a.flee && a.moving) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - (a.dir || 1) * 24, y - 12, 8, 2); ctx.fillRect(x - (a.dir || 1) * 28, y - 7, 10, 2); }
}
function star(x, y, r) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr2 = i % 2 ? r * 0.4 : r; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } ctx.fill(); }

function bubble(x, y, text) {
  ctx.font = '600 13px Fredoka, sans-serif'; ctx.textAlign = 'center';
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (ctx.measureText(n).width > 170 && cur) { lines.push(cur); cur = w; } else cur = n; }
  lines.push(cur);
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 18, h = lines.length * 16 + 10;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1d2b24'; ctx.lineWidth = 2;
  rr(ctx, x - w / 2, y - h - 8, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 6, y - 9); ctx.lineTo(x, y - 1); ctx.lineTo(x + 6, y - 9); ctx.fill();
  ctx.fillStyle = '#1d2b24'; lines.forEach((l, i) => ctx.fillText(l, x, y - h + 8 + i * 16));
}
const EMOJI = { wave: '👋', heart: '❤️', laugh: '😂', wow: '😮', dance: '💃', sad: '😢', thumbs: '👍', paw: '🐾' };
function emoteBadge(x, y, e) { ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(EMOJI[e] || '', x, y); }

const floats = [];
function float(x, y, text) { floats.push({ x, y, text, t: 1.4 }); }

function drawPoop(p) {
  ell(ctx, p.x, p.y + 2, 9, 3, 'rgba(0,0,0,.2)');
  ell(ctx, p.x, p.y - 2, 9, 5, '#7a4a22'); ell(ctx, p.x, p.y - 7, 6, 4, '#8a5a2a'); ell(ctx, p.x + 1, p.y - 11, 3.5, 3, '#9a6a32');
  ctx.strokeStyle = 'rgba(120,140,80,.6)'; ctx.lineWidth = 1.5;
  const k = performance.now() / 300;
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(p.x + i * 5, p.y - 16); ctx.quadraticCurveTo(p.x + i * 5 + Math.sin(k + i) * 3, p.y - 22, p.x + i * 5, p.y - 28); ctx.stroke(); }
}

// ================= Weather =================
const WEATHERS = [['sunny', 'Sunny'], ['rain', 'Rainy'], ['wind', 'Windy'], ['snow', 'Snowy'], ['storm', 'Thunderstorm']];
let parts = [], flash = 0, boomIn = 5;
$('weatherBtn').addEventListener('click', () => {
  const i = WEATHERS.findIndex(w => w[0] === S.weather);
  S.weather = WEATHERS[(i + 1) % WEATHERS.length][0]; parts = [];
  hud(); save();
  const vis = [...animals.values()].filter(a => Math.hypot(a.dx - me.x, a.dy - me.y) < 500);
  if (vis.length) { const a = rnd(vis); a.bubble = rnd(P.WEATHER_LINES[S.weather]); a.bubbleT = 3.5; }
});
function updateWeather(dt) {
  const w = S.weather, want = { sunny: 0, rain: 160, wind: 40, snow: 120, storm: 240 }[w];
  while (parts.length < want) parts.push({ x: Math.random() * VW, y: Math.random() * VH, s: 0.5 + Math.random(), r: Math.random() * 6 });
  if (parts.length > want) parts.length = want;
  for (const p of parts) {
    if (w === 'rain' || w === 'storm') { p.y += 700 * p.s * dt; p.x -= (w === 'storm' ? 200 : 80) * dt; }
    else if (w === 'snow') { p.y += 60 * p.s * dt; p.x += Math.sin(p.y / 40 + p.r) * 30 * dt; }
    else if (w === 'wind') { p.x += 420 * p.s * dt; p.y += Math.sin(p.x / 50 + p.r) * 40 * dt; p.r += dt * 6; }
    if (p.y > VH + 10) { p.y = -10; p.x = Math.random() * VW; }
    if (p.x > VW + 10) { p.x = -10; p.y = Math.random() * VH; }
    if (p.x < -10) p.x = VW + 10;
  }
  if (w === 'storm' && (boomIn -= dt) <= 0) { boomIn = 4 + Math.random() * 7; flash = 1; }
  flash = Math.max(0, flash - dt * 2.5);
}
function drawWeather() {
  const w = S.weather;
  if (w === 'rain' || w === 'storm') {
    ctx.fillStyle = w === 'storm' ? 'rgba(30,40,70,.28)' : 'rgba(60,80,110,.16)'; ctx.fillRect(0, 0, VW, VH);
    ctx.strokeStyle = 'rgba(200,220,255,.6)'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (const p of parts) { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - (w === 'storm' ? 5 : 2), p.y + 14); }
    ctx.stroke();
  } else if (w === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (const p of parts) { ctx.beginPath(); ctx.arc(p.x, p.y, 1.5 + p.s * 1.5, 0, 6.283); ctx.fill(); }
  } else if (w === 'wind') {
    for (const p of parts) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.s > 1 ? '#e0a03c' : '#6ab55a'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 3, 0, 0, 6.283); ctx.fill(); ctx.restore();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const y = (i * 137 + performance.now() / 8) % VH, x = (i * 271 + performance.now() / 2) % (VW + 200) - 100; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 80, y); ctx.stroke(); }
  }
  if (flash > 0) { ctx.fillStyle = `rgba(255,255,240,${flash * 0.7})`; ctx.fillRect(0, 0, VW, VH); }
}

// ================= Day and night =================
function nightAmount(t) {
  const f = (t / P.DAY_LENGTH) % 1, n0 = P.NIGHT_START, fade = 0.04;
  if (f < fade) return 1 - f / fade;          // sunrise
  if (f < n0 - fade) return 0;
  if (f < n0) return (f - (n0 - fade)) / fade; // sunset
  return 1;
}
function clockText(t) {
  const f = (t / P.DAY_LENGTH) % 1, mins = Math.floor(((6 + f * 24) % 24) * 60);
  let h = Math.floor(mins / 60); const m = Math.floor(mins % 60 / 15) * 15, ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${P.isNight(t) ? 'Night' : 'Day'} ${h}:${String(m).padStart(2, '0')} ${ap}`;
}
function drawNight(n) {
  if (n <= 0) return;
  dctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  dctx.globalCompositeOperation = 'source-over';
  dctx.clearRect(0, 0, VW, VH);
  dctx.fillStyle = `rgba(10,16,48,${0.58 * n})`; dctx.fillRect(0, 0, VW, VH);
  dctx.globalCompositeOperation = 'destination-out';
  const hole = (wx, wy, r) => {
    const sx = (wx - cam.x) * ZOOM, sy = (wy - cam.y) * ZOOM, R = r * ZOOM;
    if (sx < -R || sy < -R || sx > VW + R || sy > VH + R) return;
    const g = dctx.createRadialGradient(sx, sy, 0, sx, sy, R); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = g; dctx.fillRect(sx - R, sy - R, R * 2, R * 2);
  };
  for (const [x, y] of P.LAMPS) hole(x, y - 50, 150);
  hole(me.x, me.y - 20, 170);
  for (const b of P.BUILDINGS) if (b.type !== 'pond') hole(b.x + b.w / 2, b.y + b.h * 0.6, 110);
  ctx.drawImage(dark, 0, 0, VW, VH);
}
function drawLamp(x, y, n) {
  ctx.fillStyle = '#3a3f46'; ctx.fillRect(x - 3, y - 60, 6, 60);
  ell(ctx, x, y - 64, 9, 7, n > 0.2 ? '#fff3b0' : '#e8e2d0');
  if (n > 0.2) { ctx.fillStyle = `rgba(255,230,140,${0.25 * n})`; ctx.beginPath(); ctx.arc(x, y - 60, 40, 0, 6.283); ctx.fill(); }
}

// ================= Render loop =================
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (started) update(dt);
  cam.x = clamp(me.x - VW / ZOOM / 2, -40, P.W - VW / ZOOM + 40);
  cam.y = clamp(me.y - VH / ZOOM / 2, -40, P.H - VH / ZOOM + 40);
  if (VW / ZOOM > P.W) cam.x = (P.W - VW / ZOOM) / 2;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#4c8f45'; ctx.fillRect(0, 0, VW, VH);
  ctx.setTransform(DPR * ZOOM, 0, 0, DPR * ZOOM, -cam.x * DPR * ZOOM, -cam.y * DPR * ZOOM);
  const x0 = cam.x - 100, y0 = cam.y - 120, x1 = cam.x + VW / ZOOM + 100, y1 = cam.y + VH / ZOOM + 120;
  const vis = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
  drawGround(Math.max(0, x0), Math.max(0, y0), Math.min(P.W, x1), Math.min(P.H, y1));
  for (const p of poops.values()) if (vis(p.x, p.y)) drawPoop(p);
  const gt = gameTime(), night = P.isNight(gt), n = nightAmount(gt);
  // sort everything by y so things in front draw on top
  const list = [];
  for (const b of P.BUILDINGS) if (b.x + b.w > x0 && b.x < x1 && b.y + b.h > y0 && b.y < y1) list.push([b.y + b.h, () => drawBuilding(b, t)]);
  for (const tr of P.TREES) if (vis(tr.x, tr.y)) list.push([tr.y, () => drawTree(tr, t)]);
  for (const [lx, ly] of P.LAMPS) if (vis(lx, ly)) list.push([ly, () => drawLamp(lx, ly, n)]);
  for (const a of animals.values()) if (vis(a.dx, a.dy)) list.push([a.dy, () => drawAnimal(a, t, night)]);
  for (const k of npcs) if (vis(k.x, k.y)) list.push([k.y, () => drawKid(k.x, k.y, k.look, k.dir, k.walk, k.wait <= 0, k.name, false)]);
  for (const o of others.values()) if (vis(o.dx, o.dy)) list.push([o.dy, () => drawKid(o.dx, o.dy, o.look, o.dir, o.walk, o.moving, `${o.name} Lv${o.level}`, false, o)]);
  if (started) list.push([me.y, () => drawKid(me.x, me.y, S.look, me.dir, me.walk, me.moving, S.name || 'You', true, me)]);
  list.sort((a, b) => a[0] - b[0]).forEach(d => d[1]());
  // catch range ring
  if (started && nearestAnimal()) { ctx.strokeStyle = 'rgba(255,111,89,.7)'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.ellipse(me.x, me.y, reach(), reach() * 0.6, 0, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); }
  if (me.tx != null) { ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(me.tx, me.ty, 12, 6, 0, 0, 6.283); ctx.stroke(); }
  // bubbles on top
  for (const a of animals.values()) if (a.bubbleT > 0 && vis(a.dx, a.dy)) bubble(a.dx, a.dy - (P.BREEDS[a.b].species === 'bird' ? 60 : 40), a.bubble);
  for (const k of npcs) if (k.bubbleT > 0 && vis(k.x, k.y)) bubble(k.x, k.y - 84, k.bubble);
  for (const o of others.values()) {
    if (o.bubbleT > 0) bubble(o.dx, o.dy - 84, o.bubble);
    if (o.emoteT > 0) emoteBadge(o.dx + 22, o.dy - 60, o.emote);
  }
  if (me.bubbleT > 0) bubble(me.x, me.y - 84, me.bubble);
  if (me.emoteT > 0) emoteBadge(me.x + 22, me.y - 60, me.emote);
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t -= dt; f.y -= dt * 40;
    if (f.t <= 0) { floats.splice(i, 1); continue; }
    ctx.globalAlpha = Math.min(1, f.t); ctx.font = '700 20px Fredoka, sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = '#1d2b24'; ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = '#ffc93c'; ctx.fillText(f.text, f.x, f.y); ctx.globalAlpha = 1;
  }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawNight(n);
  drawWeather();
  if (!connected && started) { ctx.fillStyle = 'rgba(29,43,36,.8)'; rr(ctx, VW / 2 - 110, VH - 60, 220, 36, 12); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '600 15px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Connecting to Pawville...', VW / 2, VH - 37); }
  if (frameCount++ % 15 === 0) $('clock').textContent = clockText(gt);
  requestAnimationFrame(frame);
}
let frameCount = 0;
requestAnimationFrame(frame);

// ================= HUD, chat, toast =================
function hud() {
  $('money').textContent = fmt(S.money);
  const l = level(); $('level').textContent = l;
  $('xpbar').style.width = clamp((S.xp - xpFor(l)) / (xpFor(l + 1) - xpFor(l)) * 100, 0, 100) + '%';
  $('weatherName').textContent = WEATHERS.find(w => w[0] === S.weather)[1];
  const m = streak > 1 ? 1 + Math.min(streak - 1, 10) * 0.1 : 0;
  $('streakPill').hidden = !m; if (m) $('streak').textContent = `${streak} in a row x${m.toFixed(1)}`;
}
let toastT;
function toast(text) { const t = $('toast'); t.textContent = text; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200); }
function log(name, text) {
  const d = document.createElement('div');
  if (name) { const b = document.createElement('b'); b.textContent = name + ': '; d.append(b, document.createTextNode(text)); }
  else { d.className = 'sys'; d.textContent = text; }
  const L = $('log'); L.append(d); while (L.children.length > 60) L.firstChild.remove(); L.scrollTop = L.scrollHeight;
}
$('chatForm').addEventListener('submit', e => {
  e.preventDefault();
  const i = $('chatInput'), v = i.value.trim(); if (!v) return;
  if (!connected) { toast('Not connected yet.'); return; }
  send({ t: 'chat', text: v }); i.value = ''; i.blur();
});
$('emotes').innerHTML = Object.entries(EMOJI).map(([k, v]) => `<button data-e="${k}" title="${k}" aria-label="${k} emote">${v}</button>`).join('');
$('emotes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { send({ t: 'emote', e: b.dataset.e }); } });
$('chatToggle').addEventListener('click', () => $('chat').classList.toggle('open'));

// ================= Panels =================
let panelOpen = null, homeView = null;
const body = $('panelBody');
document.querySelectorAll('#menu [data-panel]').forEach(b => b.addEventListener('click', () => openPanel(b.dataset.panel)));
$('closePanel').addEventListener('click', closePanel);
$('panel').addEventListener('pointerdown', e => { if (e.target.id === 'panel') closePanel(); });
function closePanel() { $('panel').hidden = true; panelOpen = null; }
function openPanel(name) {
  if (!started) return;
  panelOpen = name; keys.clear(); me.tx = null;
  body.innerHTML = ({ home: homePanel, shop: shopPanel, realty: realtyPanel, room: roomPanel, video: videoPanel, profile: profilePanel })[name]();
  $('panel').hidden = false;
  if (name === 'profile') bindProfile();
}
function refreshRoomPanel() { if (panelOpen === 'room') openPanel('room'); }
const invRow = () => `<div class="inv"><span>Meals: ${S.inv.meals}</span><span>Baths: ${S.inv.washes}</span><span>Treats: ${S.inv.treats}</span><span>Collars: ${S.inv.collars}</span><span>Apples: ${S.fruit.apple}</span><span>Oranges: ${S.fruit.orange}</span></div>`;

function yardSVG(home, pets) {
  const f = home.features, apt = home.kind === 'apartment';
  let s = `<svg class="yard" viewBox="0 0 600 220" role="img" aria-label="${esc(home.name)} with ${pets.length} pets">`;
  if (apt) {
    s += `<rect width="600" height="220" fill="#f4e3c8"/><rect y="160" width="600" height="60" fill="#c9a77a"/>`;
    s += `<rect x="40" y="30" width="140" height="100" fill="#a9d8f2" stroke="#fff" stroke-width="6"/><rect x="420" y="30" width="140" height="100" fill="#a9d8f2" stroke="#fff" stroke-width="6"/>`;
    s += `<rect x="240" y="120" width="120" height="50" rx="10" fill="#e0634f"/><ellipse cx="300" cy="185" rx="60" ry="12" fill="#e57c5b"/>`;
    if (f.includes('balcony')) s += `<rect x="420" y="130" width="140" height="10" fill="#7a5230"/><g stroke="#7a5230" stroke-width="4">${[0, 1, 2, 3, 4, 5].map(i => `<line x1="${430 + i * 25}" y1="130" x2="${430 + i * 25}" y2="100"/>`).join('')}</g><circle cx="540" cy="95" r="14" fill="#4fb35a"/>`;
  } else {
    s += `<rect width="600" height="220" fill="#8fd17a"/><rect width="600" height="40" fill="#a9d8f2"/>`;
    s += `<g fill="#fffaf0" stroke="#c9b48a">${Array.from({ length: 24 }, (_, i) => `<rect x="${i * 25 + 2}" y="30" width="18" height="40" rx="4"/>`).join('')}</g>`;
    if (f.includes('doghouse')) s += `<rect x="40" y="110" width="80" height="60" fill="#e0634f"/><polygon points="30,112 80,75 130,112" fill="#8a3a2a"/><path d="M65 170v-30a15 15 0 0 1 30 0v30z" fill="#3a2314"/>`;
    if (f.includes('pool')) s += `<rect x="380" y="120" width="190" height="80" rx="20" fill="#fff"/><rect x="390" y="128" width="170" height="64" rx="16" fill="#4fc3f0"/><path d="M400 150q20 -8 40 0t40 0t40 0t30 0" stroke="#fff" stroke-width="3" fill="none"/>`;
    if (f.includes('barn')) s += `<rect x="170" y="60" width="110" height="80" fill="#b5482c"/><polygon points="160,62 225,30 290,62" fill="#7a2a1a"/><rect x="205" y="95" width="40" height="45" fill="#fff" opacity=".8"/>`;
    if (f.includes('fountain')) s += `<ellipse cx="320" cy="90" rx="34" ry="12" fill="#c9c4ba"/><rect x="314" y="62" width="12" height="28" fill="#c9c4ba"/><path d="M320 62q-20 -20 -30 10M320 62q20 -20 30 10" stroke="#4fc3f0" stroke-width="4" fill="none"/>`;
  }
  if (S.decor.gnome) s += `<polygon points="150,190 160,160 170,190" fill="#e23b3b"/><circle cx="160" cy="185" r="6" fill="#f1c27d"/><rect x="152" y="190" width="16" height="12" fill="#3a7bd5"/>`;
  if (S.decor.flowers) s += `<rect x="190" y="195" width="120" height="16" rx="6" fill="#7a5230"/>${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${200 + i * 20}" cy="192" r="7" fill="${i % 2 ? '#ff8fb1' : '#ffd84a'}"/>`).join('')}`;
  if (S.decor.lights) s += `<path d="M0 18q75 20 150 0t150 0t150 0t150 0" stroke="#3a3f46" fill="none"/>${Array.from({ length: 12 }, (_, i) => `<circle cx="${i * 50 + 25}" cy="${20 + (i % 3) * 4}" r="5" fill="${['#ffd84a', '#ff6f59', '#4fc3f0'][i % 3]}"/>`).join('')}`;
  if (S.decor.statue) s += `<rect x="330" y="170" width="40" height="30" fill="#c9c4ba"/><ellipse cx="350" cy="160" rx="18" ry="12" fill="#b8b2a6"/><circle cx="366" cy="148" r="9" fill="#b8b2a6"/>`;
  pets.slice(0, 12).forEach((p, i) => {
    const br = P.BREEDS[p.b], x = 60 + (i * 97) % 500, y = 150 + (i % 3) * 18 - (br.species === 'bird' ? 50 : 0);
    s += `<g><ellipse cx="${x}" cy="${y}" rx="${br.species === 'dog' ? 16 : 11}" ry="9" fill="${br.color}" stroke="#1d2b24" stroke-width="2"/><circle cx="${x + 13}" cy="${y - 8}" r="7" fill="${br.color}" stroke="#1d2b24" stroke-width="2"/><circle cx="${x + 15}" cy="${y - 9}" r="1.6" fill="#1d2b24"/>${p.collar ? `<rect x="${x + 6}" y="${y - 3}" width="10" height="3" fill="#ff6f59"/>` : ''}<text x="${x}" y="${y + 24}" font-size="12" text-anchor="middle" font-family="Fredoka, sans-serif" fill="#1d2b24">${esc(p.name)}</text></g>`;
  });
  return s + '</svg>';
}

function needBar(label, v) { return `<span>${label}</span><i><i style="width:${Math.round(v)}%"></i></i>`; }
function petCard(p) {
  const br = P.BREEDS[p.b], sp = P.SPECIES[br.species];
  return `<div class="item" data-pet="${p.id}">
    <h4>${esc(p.name)} <span class="muted">${esc(br.name)} ${esc(sp.name.toLowerCase())}</span></h4>
    <div>${br.rare ? '<span class="tag rare">Rare</span> ' : ''}${br.night ? '<span class="tag night">Night</span> ' : ''}${p.collar ? '<span class="tag">Sparkly collar</span>' : ''}</div>
    <div class="needs" data-needs="${p.id}">${needBar('Food', p.hunger)}${needBar('Clean', p.clean)}${needBar('Fun', p.fun)}</div>
    <div class="muted">Earns about $${petRate(p).toFixed(0)} an hour</div>
    <div class="speech" id="say${p.id}"></div>
    <div class="row">
      <button class="b" data-act="feed" data-id="${p.id}">Feed</button>
      <button class="b" data-act="wash" data-id="${p.id}">Wash</button>
      <button class="b" data-act="play" data-id="${p.id}">Play</button>
      <button class="b alt" data-act="treat" data-id="${p.id}">Treat</button>
      <button class="b alt" data-act="talk" data-id="${p.id}">Talk</button>
      ${!p.collar && S.inv.collars ? `<button class="b alt" data-act="collar" data-id="${p.id}">Add collar</button>` : ''}
      ${S.homes.length > 1 ? `<button class="b alt" data-act="move" data-id="${p.id}">Move</button>` : ''}
      <button class="b alt" data-act="release" data-id="${p.id}">Let go</button>
    </div></div>`;
}
function homePanel() {
  if (!homeView || !S.homes.includes(homeView)) homeView = S.activeHome;
  const home = homeOf(homeView), pets = S.pets.filter(p => p.home === homeView);
  return `<h2>${esc(home.name)}</h2>
    <p class="muted">${esc(home.blurb)} Room for ${home.cap} pets. Pets here earn ${home.mult}x. You own ${S.homes.length} home${S.homes.length > 1 ? 's' : ''} forever.</p>
    ${S.homes.length > 1 ? `<div class="row" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${S.homes.map(id => `<button class="b ${id === homeView ? 'go' : 'alt'}" data-act="view" data-id="${id}">${esc(homeOf(id).name)}</button>`).join('')}</div>` : ''}
    ${yardSVG(home, pets)}
    <p><b>Jo the babysitter</b> looks after your pets while you are out or offline, so they never go hungry. Pets earn money all the time, even when you are offline (up to ${OFFLINE_CAP_H} hours at a time). Right now you earn about <b>$${totalRate().toFixed(0)} an hour</b>.</p>
    ${invRow()}
    <h3>Pets here (${pets.length}/${home.cap})</h3>
    ${pets.length ? `<div class="grid">${pets.map(petCard).join('')}</div>` : '<p class="muted">No pets here yet. Go catch some in the city!</p>'}`;
}
function refreshNeeds() {
  for (const p of S.pets) { const n = body.querySelector(`[data-needs="${p.id}"]`); if (n) n.innerHTML = needBar('Food', p.hunger) + needBar('Clean', p.clean) + needBar('Fun', p.fun); }
}
function say(p, kind) {
  const sp = P.SPECIES[P.BREEDS[p.b].species];
  const line = kind === 'weather' ? rnd(P.WEATHER_LINES[S.weather]) : rnd(sp[kind]);
  const el = $('say' + p.id); if (el) el.textContent = `${p.name}: "${Math.random() < 0.4 ? sp.sound + ' ' : ''}${line}"`;
}
function care(p, act) {
  const now = Date.now(); p.cd = p.cd || {};
  const br = P.BREEDS[p.b], base = br.care * (p.collar ? 1.1 : 1) * homeOf(p.home).mult;
  if (act === 'talk') { say(p, Math.random() < 0.3 ? 'weather' : 'talk'); return; }
  if (p.cd[act] && now < p.cd[act]) { toast(`${p.name} needs a little break. Try again in ${Math.ceil((p.cd[act] - now) / 1000)} seconds.`); return; }
  let pay = 0;
  if (act === 'feed') {
    if (!S.inv.meals) { toast('You are out of food. Buy a food bag at the Pet Shop.'); return; }
    if (p.hunger > 90) { toast(`${p.name} is full!`); return; }
    S.inv.meals--; p.hunger = Math.min(100, p.hunger + 45); pay = base; say(p, 'eat');
  } else if (act === 'wash') {
    if (!S.inv.washes) { toast('You are out of shampoo. Buy some at the Pet Shop.'); return; }
    if (p.clean > 90) { toast(`${p.name} is already squeaky clean!`); return; }
    S.inv.washes--; p.clean = Math.min(100, p.clean + 55); pay = base; say(p, 'wash');
  } else if (act === 'play') {
    if (p.fun > 90) { toast(`${p.name} is tired from playing. Let them rest.`); return; }
    p.fun = Math.min(100, p.fun + 35); pay = base + (S.perms.ball ? 1 : 0) + (S.perms.frisbee ? 2 : 0); say(p, 'play');
  } else if (act === 'treat') {
    if (!S.inv.treats) { toast('No treats left. The Pet Shop has them.'); return; }
    S.inv.treats--; p.fun = Math.min(100, p.fun + 20); p.hunger = Math.min(100, p.hunger + 10); pay = base * 2; say(p, 'eat');
  }
  p.cd[act] = now + 20000;
  pay = Math.round(pay);
  addMoney(pay); addXP(2);
  toast(`+$${pay} for taking care of ${p.name}.`);
  refreshNeeds(); body.querySelector('.inv').outerHTML = invRow();
  save();
}

function shopPanel() {
  const fruit = S.fruit.apple + S.fruit.orange;
  return `<h2>Pet Shop</h2><p class="muted">You have $${fmt(S.money)}. Supplies for your pets, tools for catching, and decorations for your yard.</p>
    ${invRow()}
    <div class="item" style="margin-bottom:10px"><h4>Sell fruit</h4><p class="muted">Apples and oranges sell for $2 each. You have ${fruit}.</p><div class="row"><button class="b go" data-act="sellfruit" ${fruit ? '' : 'disabled'}>Sell all for $${fruit * 2}</button></div></div>
    <div class="grid">${P.SHOP.map(it => {
      const owned = (it.perm && S.perms[it.perm]) || (it.decor && S.decor[it.decor]);
      return `<div class="item"><h4>${esc(it.name)}</h4><p class="muted">${esc(it.desc)}</p><div class="row">${owned ? '<span class="tag">Owned</span>' : `<button class="b" data-act="buy" data-id="${it.id}" ${S.money >= it.price ? '' : 'disabled'}>Buy $${fmt(it.price)}</button>`}</div></div>`;
    }).join('')}</div>`;
}
function realtyPanel() {
  return `<h2>Home Store</h2><p class="muted">Buy a home once and keep it forever. Every home adds room for more pets, and bigger homes make pets earn more. You have $${fmt(S.money)}.</p>
    <div class="grid">${P.HOMES.map(h => {
      const own = S.homes.includes(h.id);
      return `<div class="item"><h4>${esc(h.name)}</h4><p class="muted">${esc(h.blurb)}</p>
        <div class="muted">Room for ${h.cap} pets. Pets earn ${h.mult}x.${h.features.length ? ' Has: ' + h.features.join(', ') + '.' : ''}</div>
        <div class="row">${own ? (S.activeHome === h.id ? '<span class="tag">Main home</span>' : `<button class="b alt" data-act="main" data-id="${h.id}">Make main home</button>`)
          : `<button class="b go" data-act="buyhome" data-id="${h.id}" ${S.money >= h.price ? '' : 'disabled'}>Buy $${fmt(h.price)}</button>`}</div></div>`;
    }).join('')}</div>`;
}
function roomPanel() {
  const people = [...others.values()];
  return `<h2>Friends</h2>
    <p>You are in <b>${inLobby ? 'Town (public)' : 'private room ' + esc(roomCode)}</b>. ${inLobby ? 'Everyone playing Pawville can be here.' : 'Only people with this code can join.'}</p>
    <h3>Here now (${people.length + 1})</h3>
    <p>${[`${esc(S.name)} (you)`, ...people.map(o => esc(o.name))].join(', ')}</p>
    <h3>Play with friends</h3>
    <p class="muted">Make a private room, then tell your friends the code. Video chat works in private rooms.</p>
    <div class="row" style="display:flex;gap:6px;flex-wrap:wrap">
      <button class="b go" data-act="newroom">Make a private room</button>
      ${inLobby ? '' : '<button class="b alt" data-act="town">Back to Town</button>'}
    </div>
    <label>Join a friend's room <input id="joinCode" maxlength="8" placeholder="Room code, like PUP42" autocapitalize="characters"></label>
    <button class="b" data-act="joinroom">Join</button>
    <p class="muted">Be kind. Never share your real name, address, school or phone number in chat.</p>`;
}
function videoPanel() {
  if (inLobby) return `<h2>Video chat</h2><p>Video chat only works in private rooms, so you only see friends you invited.</p><button class="b go" data-act="newroom">Make a private room</button> <button class="b alt" data-act="gofriends">Join a friend's room</button>`;
  if (!videoOK) return `<h2>Video chat</h2><p>Video chat is not turned on for this server yet.</p>`;
  return `<h2>Video chat</h2><p>Start a video call with everyone in room <b>${esc(roomCode)}</b>. Your browser will ask to use your camera and microphone.</p>
    <p class="muted">Only video chat with people you know.</p><button class="b go" data-act="startvideo">Start video call</button>`;
}
const SKINS = ['#ffdbac', '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#6b4226'];
const HAIRS = ['#0e0e0e', '#3a2314', '#4a2f1b', '#b5482c', '#e0b04a', '#9aa0a6', '#7a4ab5', '#3aa6a0'];
const SHIRTS = ['#3a7bd5', '#ff6f59', '#2f7d4f', '#ffc93c', '#9c6bc0', '#3aa6a0', '#e57c5b', '#f4f4f4'];
const PANTS = ['#2b3a55', '#2b2b2b', '#5a4030', '#4a4a6a', '#3a5a8a', '#c96f8f'];
function sw(key, list) { return `<div class="swatches">${list.map(c => `<button data-look="${key}" data-c="${c}" style="background:${c}" class="${S.look[key] === c ? 'on' : ''}" aria-label="${key} color ${c}"></button>`).join('')}</div>`; }
function profilePanel() {
  const st = S.stats;
  return `<h2>Me</h2>
    <label>Nickname <input id="nameInput" maxlength="16" value="${esc(S.name)}"></label>
    <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">
      <div><b>Skin</b>${sw('skin', SKINS)}</div><div><b>Hair</b>${sw('hair', HAIRS)}</div>
      <div><b>Shirt</b>${sw('shirt', SHIRTS)}</div><div><b>Pants</b>${sw('pants', PANTS)}</div>
    </div>
    <label>Hair style <select id="styleSel">${['short', 'long', 'curly', 'bun', 'cap'].map(s => `<option ${S.look.style === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
    <h3>Stats</h3>
    <div class="stats">
      <div>Money<b>$${fmt(S.money)}</b></div><div>Level<b>${level()}</b></div><div>Pets caught<b>${st.caught}</b></div>
      <div>Best streak<b>${st.bestStreak}</b></div><div>Poop scooped<b>${st.scooped}</b></div><div>Fruit picked<b>${st.picked}</b></div>
      <div>Pets at home<b>${S.pets.length}/${capacity()}</b></div><div>Total earned<b>$${fmt(st.earned)}</b></div>
    </div>
    <h3>How to play</h3>
    <p>Walk with WASD, the arrow keys, the joystick, or by tapping. Get close to a pet and press E or Catch. Fast pets like greyhounds, ferrets and birds pay the most. Catch several in a row within a minute for a streak bonus. Feed, wash and play with pets at home for cash. Pick fruit, scoop dog poop, and save up for a bigger home. Night-only pets come out after dark and pay 50% more.</p>
    <h3>Back up your progress</h3>
    <p class="muted">Your progress is saved in this browser. Copy this code to move it to another device.</p>
    <textarea id="saveCode" readonly>${esc(btoa(unescape(encodeURIComponent(JSON.stringify(S)))))}</textarea>
    <div class="row" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
      <button class="b" data-act="copysave">Copy code</button>
      <button class="b alt" data-act="loadsave">Load a code</button>
      <button class="b red" data-act="reset">Start over</button>
    </div>`;
}
function bindProfile() {
  $('nameInput').addEventListener('change', e => { S.name = e.target.value.trim().slice(0, 16) || S.name; sendLook(); });
  $('styleSel').addEventListener('change', e => { S.look.style = e.target.value; sendLook(); });
}
function sendLook() { save(); send({ t: 'look', look: S.look, name: S.name, level: level() }); }

let confirmReset = false;
body.addEventListener('click', async e => {
  const b = e.target.closest('[data-act],[data-look]'); if (!b) return;
  if (b.dataset.look) { S.look[b.dataset.look] = b.dataset.c; sendLook(); openPanel('profile'); return; }
  const act = b.dataset.act, id = b.dataset.id;
  const pet = id && S.pets.find(p => p.id === +id);
  switch (act) {
    case 'feed': case 'wash': case 'play': case 'treat': case 'talk': if (pet) care(pet, act); break;
    case 'collar': if (pet && S.inv.collars) { S.inv.collars--; pet.collar = true; save(); openPanel('home'); } break;
    case 'release': if (pet) { S.pets = S.pets.filter(p => p !== pet); toast(`${pet.name} ran back into the city. Bye!`); save(); openPanel('home'); } break;
    case 'move': if (pet) {
      const others2 = S.homes.filter(h => h !== pet.home && S.pets.filter(p => p.home === h).length < homeOf(h).cap);
      if (!others2.length) { toast('Your other homes are full.'); break; }
      pet.home = others2[0]; toast(`${pet.name} moved to your ${homeOf(pet.home).name}.`); save(); openPanel('home');
    } break;
    case 'view': homeView = id; openPanel('home'); break;
    case 'buy': {
      const it = P.SHOP.find(i => i.id === id); if (!it || S.money < it.price) break;
      S.money -= it.price;
      if (it.gives) for (const k in it.gives) S.inv[k] += it.gives[k];
      if (it.perm) S.perms[it.perm] = true;
      if (it.decor) S.decor[it.decor] = true;
      toast(`You bought ${it.name}!`); hud(); save(); openPanel('shop'); break;
    }
    case 'sellfruit': { const n = S.fruit.apple + S.fruit.orange; S.fruit = { apple: 0, orange: 0 }; addMoney(n * 2); toast(`Sold ${n} fruit for $${n * 2}.`); save(); openPanel('shop'); break; }
    case 'buyhome': {
      const h = homeOf(id); if (!h || S.money < h.price || S.homes.includes(id)) break;
      S.money -= h.price; S.homes.push(id); S.activeHome = id; homeView = id;
      toast(`You bought the ${h.name}! It is yours forever.`); hud(); save(); openPanel('realty'); break;
    }
    case 'main': S.activeHome = id; save(); openPanel('realty'); break;
    case 'newroom': { const c = Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join(''); join(c); closePanel(); toast(`Your room code is ${c}. Tell your friends!`); break; }
    case 'town': join('TOWN'); closePanel(); break;
    case 'gofriends': openPanel('room'); break;
    case 'joinroom': {
      const c = ($('joinCode').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (c.length < 4) { toast('Room codes have 4 to 8 letters or numbers.'); break; }
      join(c); closePanel(); break;
    }
    case 'startvideo': startVideo(); break;
    case 'copysave': { const t = $('saveCode'); t.select(); try { await navigator.clipboard.writeText(t.value); toast('Save code copied.'); } catch { document.execCommand('copy'); toast('Save code copied.'); } break; }
    case 'loadsave': {
      const code = prompt('Paste your save code:'); if (!code) break;
      try { const s = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if (s.v !== 1) throw 0; localStorage.setItem(SAVE_KEY, JSON.stringify(s)); location.reload(); }
      catch { toast('That code did not work.'); }
      break;
    }
    case 'reset':
      if (!confirmReset) { confirmReset = true; b.textContent = 'Tap again to erase everything'; setTimeout(() => (confirmReset = false), 4000); break; }
      localStorage.removeItem(SAVE_KEY); S = fresh(); location.reload(); break;
  }
});

// ================= Video (Whereby) =================
async function startVideo() {
  try {
    const r = await fetch('/api/video', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room: roomCode }) });
    const d = await r.json();
    if (!r.ok) { toast(d.error || 'Could not start video.'); return; }
    const u = new URL(d.url);
    if (!/^https?:$/.test(u.protocol)) { toast('Could not start video.'); return; }
    $('videoFrame').src = `${u.origin}${u.pathname}?minimal&chat=off&displayName=${encodeURIComponent(S.name || 'Pawville kid')}`;
    $('videoRoom').textContent = `Room ${roomCode}`;
    $('videoWrap').hidden = false; $('videoWrap').classList.remove('min');
    closePanel();
    log(null, 'Video call started. Friends in this room can tap Video to join.');
  } catch { toast('Could not reach the server.'); }
}
function closeVideo() { $('videoFrame').src = 'about:blank'; $('videoWrap').hidden = true; }
$('videoClose').addEventListener('click', closeVideo);
$('videoMin').addEventListener('click', () => { const w = $('videoWrap'); w.classList.toggle('min'); $('videoMin').textContent = w.classList.contains('min') ? 'Show' : 'Minimize'; });

// ================= Start =================
$('startName').value = S.name;
function begin() {
  const n = $('startName').value.trim().slice(0, 16);
  if (!n) { $('startName').focus(); toast('Pick a nickname first.'); return; }
  S.name = n; save();
  $('start').hidden = true; started = true;
  connect(); hud();
  if (offlineReport && offlineReport.earned > 0) {
    addMoney(offlineReport.earned);
    const r = offlineReport, hrs = r.hours >= 1 ? `${Math.floor(r.hours)} hour${r.hours >= 2 ? 's' : ''}` : `${Math.round(r.hours * 60)} minutes`;
    panelOpen = 'report';
    body.innerHTML = `<h2>Welcome back!</h2><p>You were away for ${hrs}. Jo the babysitter looked after your pets.</p>
      <div class="stats"><div>Money earned<b>$${fmt(r.earned)}</b></div><div>Meals Jo gave<b>${r.fed}</b></div><div>Baths<b>${r.washed}</b></div><div>Play times<b>${r.played}</b></div></div>
      ${r.capped ? `<p class="muted">Pets earn for up to ${OFFLINE_CAP_H} hours while you are offline.</p>` : ''}
      <button class="b go" onclick="document.getElementById('closePanel').click()">Thanks, Jo!</button>`;
    $('panel').hidden = false;
  } else if (!S.stats.caught) {
    toast('Pets are loose in the city! Walk up to one and press Catch.');
  }
  offlineReport = null;
}
$('startBtn').addEventListener('click', begin);
$('startName').addEventListener('keydown', e => { if (e.key === 'Enter') begin(); });
if (/[?&]debug\b/.test(location.search)) window.__paw = { skip: n => (skew += n), me, animals, get S() { return S; }, openPanel };
hud();
}
