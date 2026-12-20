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
  stats: { caught: 0, scooped: 0, picked: 0, earned: 0, bestStreak: 0 }, weather: 'sunny', quest: { i: 0, p: 0 }, sound: true,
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
  ZOOM = clamp(Math.min(VW, VH) / 520, 0.8, 1.75);
  dark.width = cv.width; dark.height = cv.height;
}
const dark = document.createElement('canvas'), dctx = dark.getContext('2d');
addEventListener('resize', resize); resize();

// ================= World state =================
const me = { x: 400, y: 1265, dir: 1, walk: 0, moving: false, tx: null, ty: null, bubble: null, bubbleT: 0, emote: null, emoteT: 0 };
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
  return { name, look: { ...LOOKS[i], tool: i % 2 ? 'net' : null }, x, y, tx: x, ty: y, dir: 1, walk: 0, wait: Math.random() * 4, bubble: null, bubbleT: 0, talkIn: 8 + Math.random() * 20 };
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
      myId = m.id; roomCode = m.room; firstTick = true; inLobby = m.lobby; videoOK = m.video; S.room = m.room;
      others.clear(); poops.clear(); animals.clear();
      for (const p of m.players) if (p.id !== myId) others.set(p.id, { ...p, x: 400, y: 1265, dx: 400, dy: 1265, dir: 1, walk: 0 });
      for (const p of m.poops) poops.set(p.id, p);
      log(null, inLobby ? 'You are in Town, the public room. Make a private room in Friends to play with just your friends.' : `You joined private room ${m.room}.`);
      $('videoBtn').classList.toggle('off', inLobby);
      if (panelOpen === 'room' || panelOpen === 'video') openPanel(panelOpen);
      break;
    case 'tick': {
      clockBase = m.c; clockAt = performance.now();
      if (m.w && m.w !== S.weather) weatherChanged(m.w, !firstTick);
      firstTick = false; weatherLeft = m.wl || 0;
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
    case 'joined': others.set(m.player.id, { ...m.player, x: 400, y: 1265, dx: 400, dy: 1265, dir: 1, walk: 0 }); log(null, `${m.player.name} joined.`); refreshRoomPanel(); break;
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
    case 'miss': break;
    case 'gone': {
      animals.delete(m.id);
      const o = others.get(m.by); if (o) { o.swing = 0.4; o.bubble = `Caught ${petLabel(P.BREEDS[m.b])}!`; o.bubbleT = 2.5; }
      break;
    }
    case 'poop': poops.set(m.p.id, m.p); break;
    case 'scooped':
      poops.delete(m.id);
      if (m.mine) { quest('scoop', 1); sfx('scoop'); S.stats.scooped++; addXP(10); addMoney(1); float(me.x, me.y - 50, '+10 XP'); }
      break;
  }
}

// ================= Catching =================
const toolOf = () => (S.perms.golden ? 'golden' : S.perms.net ? 'bignet' : 'net');
const reach = () => P.TOOLS[toolOf()].reach;
const tried = new Map();
const PET_NAMES = ['Biscuit', 'Pepper', 'Nugget', 'Mochi', 'Luna', 'Max', 'Cocoa', 'Pickles', 'Waffles', 'Ziggy', 'Peanut', 'Daisy', 'Bean', 'Noodle', 'Maple', 'Pip', 'Rocket', 'Sunny', 'Taco', 'Bubbles', 'Clover', 'Mango', 'Pudding', 'Scout'];
const petLabel = br => { const sp = P.SPECIES[br.species].name.toLowerCase(); const n = br.name.toLowerCase().includes(sp) ? br.name : `${br.name} ${sp}`; return (/^[AEIOU]/.test(n) ? 'an ' : 'a ') + n; };
function tryCatch(a) {
  if (!a) return;
  const now = performance.now();
  if (now - (tried.get(a.id) || 0) < 500) return;
  tried.set(a.id, now); me.swing = 0.4;
  send({ t: 'catch', id: a.id, tool: toolOf() });
}
function onCaught(m) {
  const br = P.BREEDS[m.b], sp = P.SPECIES[br.species];
  animals.delete(m.id);
  const now = performance.now() / 1000;
  streak = now - lastCatch < 60 ? streak + 1 : 1; lastCatch = now;
  S.stats.bestStreak = Math.max(S.stats.bestStreak, streak);
  const mult = 1 + Math.min(streak - 1, 10) * 0.1;
  const pay = Math.round(br.pay * mult * (1 + 0.02 * (level() - 1)) * (br.night ? 1.5 : 1) * (1 + P.TOOLS[toolOf()].bonus));
  S.stats.caught++; quest('catch', 1); quest('streak', 0, streak); sfx('catch');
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
  S.fruit[t.fruit]++; S.stats.picked++; addXP(1); quest('fruit', 1); sfx('pick');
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
  const speed = 185 * (S.perms.sneakers ? 1.25 : 1) * P.WEATHER[S.weather].speed;
  me.moving = l > 0.1;
  if (me.moving) {
    const nx = me.x + vx * speed * dt, ny = me.y + vy * speed * dt;
    if (!P.blocked(nx, me.y, 14)) me.x = nx; else if (me.tx != null && Math.abs(vy) < 0.2) me.tx = null;
    if (!P.blocked(me.x, ny, 14)) me.y = ny; else if (me.tx != null && Math.abs(vx) < 0.2) me.tx = null;
    if (Math.abs(vx) > 0.1) me.dir = vx > 0 ? 1 : -1;
    me.walk += dt * 10;
  }
  // catch automatically when a pet is in reach of your net
  if (me.swing > 0) me.swing -= dt;
  for (const a of animals.values()) if (Math.hypot(a.dx - me.x, a.dy - me.y) <= reach()) tryCatch(a);
  if ((posTimer -= dt) <= 0) { posTimer = 0.1; send({ t: 'pos', x: Math.round(me.x), y: Math.round(me.y), dir: me.dir }); }

  // auto scoop poop you walk over
  for (const p of poops.values()) if (!p.asked && Math.hypot(p.x - me.x, p.y - me.y) < 26) { p.asked = true; send({ t: 'scoop', id: p.id }); setTimeout(() => (p.asked = false), 1500); }

  // smooth other things toward their network positions
  const k = 1 - Math.exp(-dt * 12);
  for (const a of animals.values()) { a.dx += (a.x - a.dx) * k; a.dy += (a.y - a.dy) * k; if (a.bubbleT > 0) a.bubbleT -= dt; a.t = (a.t || 0) + dt * (a.moving ? 1 : 0.2); }
  for (const o of others.values()) {
    o.dx += (o.x - o.dx) * k; o.dy += (o.y - o.dy) * k;
    if (o.moving) o.walk += dt * 10;
    if (o.bubbleT > 0) o.bubbleT -= dt; if (o.emoteT > 0) o.emoteT -= dt; if (o.swing > 0) o.swing -= dt;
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
  const ab = $('actionBtn'), al = $('actionLabel');
  if (al.textContent !== label) al.textContent = label;
  if (me.moving && !hintGone) { movedFor += dt; if (movedFor > 2.5) { hintGone = true; $('hint').classList.add('gone'); } }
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

const A = window.ART;
function drawGround(x0, y0, x1, y1) {
  const snow = S.weather === 'snow', CH = A.CH, sc = Math.min(2, Math.round(DPR * ZOOM * 2) / 2);
  for (let ix = Math.floor(x0 / CH); ix * CH < x1; ix++) for (let iy = Math.floor(y0 / CH); iy * CH < y1; iy++) {
    if (ix < 0 || iy < 0 || ix * CH >= P.W || iy * CH >= P.H) continue;
    ctx.drawImage(A.groundChunk(ix, iy, snow, sc), ix * CH, iy * CH, CH, CH);
  }
}

function drawBuilding(b, t, n) {
  const { x, y, w, h } = b;
  const s = A.drawBuildingSprite(ctx, b);
  if (b.type === 'pond') {
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const r = ((t * 12 + i * 14) % 40); ctx.globalAlpha = 1 - r / 40; ctx.beginPath(); ctx.ellipse(x + w * (0.35 + i * 0.15), y + h * 0.55, r, r * 0.45, 0, 0, 6.283); ctx.stroke(); }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 2; i++) {
      const a = t * 0.25 + i * 3, dx = x + w / 2 + Math.cos(a) * 95, dy = y + h / 2 + Math.sin(a) * 42, d = -Math.sin(a) > 0 ? 1 : -1;
      ctx.save(); ctx.translate(dx, dy); ctx.scale(d, 1);
      A.E(ctx, 0, 0, 13, 8, '#fffaf0', 2.2); A.E(ctx, -6, -2, 6, 4, '#f0e8d8', 0); A.Ci(ctx, 9, -9, 6.5, '#fffaf0', 2.2);
      A.poly(ctx, [[14, -10], [21, -8], [14, -6]], '#f5a623', 1.6); A.Ci(ctx, 10, -10.5, 1.5, A.OUT, 0);
      ctx.restore();
    }
    label(b.name, x + w / 2, y - 22);
    return;
  }
  if (n > 0.05) for (const [wx, wy, ww, wh] of s.wins) {
    ctx.fillStyle = `rgba(255,214,110,${0.9 * n})`; ctx.fillRect(x + wx, y + wy, ww, wh);
    ctx.fillStyle = `rgba(255,240,190,${0.6 * n})`; ctx.fillRect(x + wx + 3, y + wy + 3, ww * 0.4, wh * 0.4);
  }
  if (S.weather === 'snow' && s.roof) {
    const [rx0, rx1, ry] = s.roof;
    ctx.beginPath(); ctx.moveTo(x + rx0 - 4, y + ry + 6);
    for (let xx = rx0; xx <= rx1; xx += 14) ctx.arc(x + xx + 7, y + ry + 6, 7, Math.PI, 0, true);
    ctx.lineTo(x + rx1 + 4, y + ry - 2); ctx.lineTo(x + rx0 - 4, y + ry - 2); ctx.closePath();
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = A.OUT; ctx.stroke();
  }
  label(b.name, x + w / 2, y - (b.type === 'apt' ? 44 : 26), b.door);
  if (b.door && Math.hypot(x + w / 2 - me.x, y + h + 10 - me.y) < 60) {
    const bob = Math.sin(t * 5) * 3;
    ctx.fillStyle = '#ffc94d'; ctx.strokeStyle = A.OUT; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x + w / 2 - 10, y + h - 78 + bob); ctx.lineTo(x + w / 2 + 10, y + h - 78 + bob); ctx.lineTo(x + w / 2, y + h - 64 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}
function label(text, x, y, strong) {
  ctx.font = `700 ${strong ? 17 : 14}px Fredoka, sans-serif`; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + (strong ? 26 : 18), h = strong ? 28 : 22;
  A.RR(ctx, x - w / 2, y - h + 4, w, h, h / 2, strong ? '#ff7a59' : '#fff7e8', 2.4);
  ctx.fillStyle = strong ? '#fff' : A.OUT; ctx.fillText(text, x, y - (strong ? 5 : 3));
}

function drawTree(tr, t) { A.drawTree(ctx, tr, t, tr.fruit ? treeReady(tr) : false, S.weather === 'snow', S.weather === 'wind' || S.weather === 'storm'); }

function drawKid(x, y, look, dir, walk, moving, name, mine, extra) {
  const t = performance.now() / 1000;
  A.drawKid(ctx, x, y, look, dir, walk, moving, t, { dance: extra && extra.emote === 'dance' && extra.emoteT > 0, tool: look.tool, swing: extra && extra.swing > 0 ? extra.swing / 0.4 : 0 });
  ctx.font = `700 13px Fredoka, sans-serif`; ctx.textAlign = 'center';
  const tw = ctx.measureText(name).width + 16;
  A.RR(ctx, x - tw / 2, y - 98, tw, 19, 9.5, mine ? '#ffc94d' : 'rgba(255,247,232,.95)', 2);
  ctx.fillStyle = A.OUT; ctx.fillText(name, x, y - 84);
}

function drawAnimal(a, t, night) {
  const br = P.BREEDS[a.b], x = a.dx, y = a.dy;
  A.drawAnimal(ctx, x, y, br, a.dir || 1, a.moving, (a.t || 0) + a.id, { flee: a.flee, nightEyes: night && br.night, scale: 1.3, collar: ['#ff7a59', '#5a8fd6', '#5aa469', '#9c7ad8', '#e2789a'][a.id % 5] });
  if (br.rare) { const s = Math.sin(t * 4 + a.id) * 0.5 + 0.5; ctx.fillStyle = `rgba(255,216,74,${0.5 + s * 0.5})`; ctx.strokeStyle = A.OUT; ctx.lineWidth = 1.5; star(x - 20, y - (br.species === 'bird' ? 78 : 50), 5 + s * 2); ctx.stroke(); }
  if (a.flee && a.moving) { ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; const d = a.dir || 1; ctx.beginPath(); ctx.moveTo(x - d * 22, y - 14); ctx.lineTo(x - d * 32, y - 14); ctx.moveTo(x - d * 24, y - 7); ctx.lineTo(x - d * 36, y - 7); ctx.stroke(); }
}
function star(x, y, r) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr2 = i % 2 ? r * 0.4 : r; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } ctx.fill(); }

function excl(x, y, text) {
  ctx.font = '800 15px Fredoka, sans-serif'; ctx.textAlign = 'center';
  const w = text === '!' ? 26 : 38;
  A.RRp(ctx, x - w / 2, y - 30, w, 26, 12); ctx.moveTo(x - 5, y - 4.5); ctx.lineTo(x, y + 3); ctx.lineTo(x + 5, y - 4.5);
  ctx.fillStyle = '#fffdf6'; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = A.OUT; ctx.stroke(); ctx.fillStyle = '#fffdf6'; ctx.fillRect(x - 4, y - 7, 8, 4);
  ctx.fillStyle = text === '!' ? '#e2574c' : A.OUT; ctx.fillText(text, x, y - 11);
}
function bubble(x, y, text) {
  ctx.font = '600 13px Fredoka, sans-serif'; ctx.textAlign = 'center';
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (ctx.measureText(n).width > 170 && cur) { lines.push(cur); cur = w; } else cur = n; }
  lines.push(cur);
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 22, h = lines.length * 16 + 12;
  A.RRp(ctx, x - w / 2, y - h - 10, w, h, 12);
  ctx.moveTo(x - 7, y - 10.5); ctx.lineTo(x, y - 1); ctx.lineTo(x + 7, y - 10.5);
  ctx.fillStyle = '#fffdf6'; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = A.OUT; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.fillStyle = '#fffdf6'; ctx.fillRect(x - 6, y - 13, 12, 4);
  ctx.fillStyle = A.OUT; lines.forEach((l, i) => ctx.fillText(l, x, y - h + 7 + i * 16));
}
const EMOJI = { wave: '👋', heart: '❤️', laugh: '😂', wow: '😮', dance: '💃', sad: '😢', thumbs: '👍', paw: '🐾' };
function emoteBadge(x, y, e) { ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(EMOJI[e] || '', x, y); }

const floats = [];
function float(x, y, text) { floats.push({ x, y, text, t: 1.4 }); }

function drawPoop(p) { A.drawPoop(ctx, p, performance.now() / 1000); }

// ================= Weather =================
const WEATHERS = [['sunny', 'Sunny'], ['rain', 'Rainy'], ['wind', 'Windy'], ['snow', 'Snowy'], ['storm', 'Thunderstorm']];
let parts = [], flash = 0, boomIn = 5;
let firstTick = true, weatherLeft = 0;
function weatherChanged(w, announce) {
  S.weather = w; parts = []; hud();
  if (!announce) return;
  toast(`The weather changed: ${P.WEATHER[w].name}! ${P.WEATHER[w].effect}`);
  const vis = [...animals.values()].filter(a => Math.hypot(a.dx - me.x, a.dy - me.y) < 500);
  if (vis.length) { const a = rnd(vis); a.bubble = rnd(P.WEATHER_LINES[w]); a.bubbleT = 3.5; }
}
$('weatherBtn').addEventListener('click', () => {
  const m = Math.ceil(weatherLeft / 60);
  toast(`${P.WEATHER[S.weather].name}: ${P.WEATHER[S.weather].effect} The weather changes by itself${weatherLeft ? ` in about ${m} minute${m > 1 ? 's' : ''}` : ''}.`);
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
function drawLamp(x, y, n) { A.drawLamp(ctx, x, y, n); }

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
  ctx.fillStyle = '#6fb257'; ctx.fillRect(0, 0, VW, VH);
  ctx.setTransform(DPR * ZOOM, 0, 0, DPR * ZOOM, -cam.x * DPR * ZOOM, -cam.y * DPR * ZOOM);
  const x0 = cam.x - 100, y0 = cam.y - 120, x1 = cam.x + VW / ZOOM + 100, y1 = cam.y + VH / ZOOM + 120;
  const vis = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
  drawGround(Math.max(0, x0), Math.max(0, y0), Math.min(P.W, x1), Math.min(P.H, y1));
  for (const p of poops.values()) if (vis(p.x, p.y)) drawPoop(p);
  const gt = gameTime(), night = P.isNight(gt), n = nightAmount(gt);
  // sort everything by y so things in front draw on top
  const list = [];
  for (const b of P.BUILDINGS) if (b.x + b.w > x0 && b.x < x1 && b.y + b.h > y0 && b.y < y1) list.push([b.type === 'pond' ? b.y : b.y + b.h, () => drawBuilding(b, t, n)]);
  for (const tr of P.TREES) if (vis(tr.x, tr.y)) list.push([tr.y, () => drawTree(tr, t)]);
  for (const [lx, ly] of P.LAMPS) if (vis(lx, ly)) list.push([ly, () => drawLamp(lx, ly, n)]);
  for (const d of P.DECOR) if (vis(d.x, d.y)) list.push([d.y, () => A.drawDecor(ctx, d, t, S.weather === 'snow')]);
  for (const a of animals.values()) if (vis(a.dx, a.dy)) list.push([a.dy, () => drawAnimal(a, t, night)]);
  for (const k of npcs) if (vis(k.x, k.y)) list.push([k.y, () => drawKid(k.x, k.y, k.look, k.dir, k.walk, k.wait <= 0, k.name, false)]);
  for (const o of others.values()) if (vis(o.dx, o.dy)) list.push([o.dy, () => drawKid(o.dx, o.dy, o.look, o.dir, o.walk, o.moving, `${o.name} Lv${o.level}`, false, o)]);
  if (started) list.push([me.y, () => { ctx.beginPath(); ctx.ellipse(me.x, me.y + 2, 30, 11, 0, 0, 6.283); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke(); drawKid(me.x, me.y, S.look, me.dir, me.walk, me.moving, S.name || 'You', true, me); }]);
  list.sort((a, b) => a[0] - b[0]).forEach(d => d[1]());
  // catch range ring
  if (started && [...animals.values()].some(a => Math.hypot(a.dx - me.x, a.dy - me.y) < reach() * 1.8)) { ctx.strokeStyle = 'rgba(255,111,89,.7)'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.ellipse(me.x, me.y, reach(), reach() * 0.6, 0, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); }
  if (started) { const b2 = Math.sin(t * 4) * 4; ctx.fillStyle = '#ffc94d'; ctx.strokeStyle = A.OUT; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(me.x - 11, me.y - 124 + b2); ctx.lineTo(me.x + 11, me.y - 124 + b2); ctx.lineTo(me.x, me.y - 110 + b2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  for (const a of animals.values()) if (a.flee && a.moving && vis(a.dx, a.dy) && !(a.bubbleT > 0)) excl(a.dx + 12, a.dy - (P.BREEDS[a.b].species === 'bird' ? 84 : 58), '!');
  for (const k of npcs) if (!(k.bubbleT > 0) && k.talkIn < 6 && vis(k.x, k.y)) excl(k.x, k.y - 100, '...');
  if (me.tx != null) { ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(me.tx, me.ty, 12, 6, 0, 0, 6.283); ctx.stroke(); }
  // bubbles on top
  for (const a of animals.values()) if (a.bubbleT > 0 && vis(a.dx, a.dy)) bubble(a.dx, a.dy - (P.BREEDS[a.b].species === 'bird' ? 80 : 52), a.bubble);
  for (const k of npcs) if (k.bubbleT > 0 && vis(k.x, k.y)) bubble(k.x, k.y - 100, k.bubble);
  for (const o of others.values()) {
    if (o.bubbleT > 0) bubble(o.dx, o.dy - 100, o.bubble);
    if (o.emoteT > 0) emoteBadge(o.dx + 26, o.dy - 66, o.emote);
  }
  if (me.bubbleT > 0) bubble(me.x, me.y - 100, me.bubble);
  if (me.emoteT > 0) emoteBadge(me.x + 26, me.y - 66, me.emote);
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t -= dt; f.y -= dt * 40;
    if (f.t <= 0) { floats.splice(i, 1); continue; }
    ctx.globalAlpha = Math.min(1, f.t); ctx.font = '700 20px Fredoka, sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = A.OUT; ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = '#ffc94d'; ctx.fillText(f.text, f.x, f.y); ctx.globalAlpha = 1;
  }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawNight(n);
  drawWeather();
  if (!connected && started) { ctx.fillStyle = 'rgba(29,43,36,.8)'; rr(ctx, VW / 2 - 110, VH - 60, 220, 36, 12); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '600 15px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Connecting to Pawville...', VW / 2, VH - 37); }
  if (frameCount++ % 15 === 0) { $('clock').textContent = clockText(gt); if (lastNightIco !== night) { lastNightIco = night; $('clockIco').innerHTML = night ? MOON_ICO : SUN_ICO; } }
  requestAnimationFrame(frame);
}
let frameCount = 0;
requestAnimationFrame(frame);

// ================= HUD, chat, toast =================
const WICO = {
  sunny: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="#ffc94d" stroke="#3b2a20" stroke-width="1.6"/><g stroke="#e0a020" stroke-width="2" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></g></svg>',
  rain: '<svg viewBox="0 0 24 24"><path d="M6 15a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1 3.5 3.5 0 0 1 1 7z" fill="#dfe9f2" stroke="#3b2a20" stroke-width="1.6"/><g stroke="#4fa8d6" stroke-width="2" stroke-linecap="round"><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/></g></svg>',
  wind: '<svg viewBox="0 0 24 24" fill="none" stroke="#4fa8d6" stroke-width="2.2" stroke-linecap="round"><path d="M3 9h12a3 3 0 1 0-3-3M3 14h16a3 3 0 1 1-3 3M3 19h8"/></svg>',
  snow: '<svg viewBox="0 0 24 24" stroke="#4fa8d6" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M3.5 7l17 10M3.5 17l17-10M9 4l3 2 3-2M9 20l3-2 3 2"/></svg>',
  storm: '<svg viewBox="0 0 24 24"><path d="M6 14a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1 3.5 3.5 0 0 1 1 7z" fill="#9aa3b8" stroke="#3b2a20" stroke-width="1.6"/><path d="M12 13l-3 5h3l-1 4 4-6h-3l1-3z" fill="#ffc94d" stroke="#3b2a20" stroke-width="1.2"/></svg>',
};
const SUN_ICO = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="#ffc94d" stroke="#3b2a20" stroke-width="1.6"/></svg>';
const MOON_ICO = '<svg viewBox="0 0 24 24"><path d="M15 3a8 8 0 1 0 6 13 7 7 0 0 1-6-13z" fill="#fff1a8" stroke="#3b2a20" stroke-width="1.6"/></svg>';
let lastNightIco = null;
function hud() {
  $('money').textContent = fmt(S.money);
  const l = level(); $('level').textContent = l;
  $('xpbar').style.width = clamp((S.xp - xpFor(l)) / (xpFor(l + 1) - xpFor(l)) * 100, 0, 100) + '%';
  $('weatherName').textContent = WEATHERS.find(w => w[0] === S.weather)[1];
  $('weatherIco').innerHTML = WICO[S.weather];
  const m = streak > 1 ? 1 + Math.min(streak - 1, 10) * 0.1 : 0;
  $('streakPill').hidden = !m; if (m) $('streak').textContent = `Streak: ${streak} in a row x${m.toFixed(1)}`;
  $('pname').textContent = S.name || 'You';
  $('locName').textContent = inLobby ? 'Pawville' : `Room ${roomCode}`;
  const q = QUESTS[S.quest.i % QUESTS.length];
  $('questText').textContent = q.text; $('questNum').textContent = `${Math.min(S.quest.p, q.n)}/${q.n}`;
  $('questBar').style.width = Math.min(100, S.quest.p / q.n * 100) + '%';
  const lookKey = JSON.stringify(S.look);
  if (lookKey !== portraitKey) { portraitKey = lookKey; drawPortrait(); }
}
let portraitKey = '';
function drawPortrait() {
  const cv = $('portrait'), w = cv.clientWidth || 66; cv.width = cv.height = w * 2;
  const c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0);
  c.save(); c.translate(w / 2, w * 1.62); const k = w / 52; c.scale(k, k); A.drawKid(c, 0, 0, S.look, 1, 0, false, 0, {}); c.restore();
}

// ---- goals (shown under your profile) ----
const QUESTS = [
  { id: 'catch', text: 'Catch 3 pets', n: 3, reward: 20 }, { id: 'care', text: 'Care for pets 3 times', n: 3, reward: 20 },
  { id: 'fruit', text: 'Pick 4 fruit', n: 4, reward: 12 }, { id: 'scoop', text: 'Scoop 2 poops', n: 2, reward: 15 },
  { id: 'streak', text: 'Catch 3 pets in a row', n: 3, reward: 30 }, { id: 'catch', text: 'Catch 8 pets', n: 8, reward: 45 },
  { id: 'care', text: 'Care for pets 6 times', n: 6, reward: 40 }, { id: 'fruit', text: 'Pick 8 fruit', n: 8, reward: 25 },
];
function quest(kind, add, setTo) {
  const q = QUESTS[S.quest.i % QUESTS.length];
  if (q.id !== kind) return;
  S.quest.p = setTo != null ? Math.max(S.quest.p, setTo) : S.quest.p + add;
  if (S.quest.p >= q.n) {
    S.quest = { i: S.quest.i + 1, p: 0 };
    addMoney(q.reward); sfx('quest');
    setTimeout(() => toast(`Goal done: ${q.text}! +$${q.reward}`), 1600);
    $('quest').classList.add('done'); setTimeout(() => $('quest').classList.remove('done'), 1500);
  }
  hud();
}

// ---- little sound effects (made with Web Audio, no files) ----
let actx = null;
function sfx(kind) {
  if (!S.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { catch: [660, 880, 1320], coin: [988, 1319], pick: [520, 780], scoop: [300, 220], quest: [523, 659, 784, 1047] }[kind] || [600];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + i * 0.08;
      o.type = 'triangle'; o.frequency.value = f; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      o.start(t0); o.stop(t0 + 0.2);
    });
  } catch (e) {}
}
$('soundBtn').addEventListener('click', () => { S.sound = !S.sound; $('soundBtn').classList.toggle('off', !S.sound); $('soundBtn').setAttribute('aria-label', S.sound ? 'Sound on' : 'Sound off'); save(); if (S.sound) sfx('coin'); });
$('soundBtn').classList.toggle('off', !S.sound);
let hintGone = false, movedFor = 0;

// ---- picture icons for the right-hand buttons ----
function paintMenuIcons() {
  document.querySelectorAll('#menu canvas[data-icon]').forEach(cv => {
    const w = cv.clientWidth || 76; cv.width = cv.height = w * 2;
    const c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0);
    const k = w / 76, m = w / 2;
    c.save(); c.translate(m, m); c.scale(k, k); c.translate(-38, -38);
    switch (cv.dataset.icon) {
      case 'pets': A.drawAnimal(c, 34, 62, P.BREEDS.find(b => b.name === 'Corgi'), 1, false, 0, { scale: 1.75, collar: '#5a8fd6' }); break;
      case 'homes': { const b = HOME_PICS.town, spr = A.buildingSprite(b), sw2 = b.w + 100, sh2 = b.h + 120, kk = 66 / sw2; c.drawImage(spr.cv, 38 - sw2 * kk / 2, 74 - sh2 * kk, sw2 * kk, sh2 * kk); break; }
      case 'shop': {
        A.RR(c, 14, 36, 48, 28, 8, '#c98a52', 2.4);
        c.beginPath(); c.arc(38, 38, 20, Math.PI, 0); c.lineWidth = 7; c.strokeStyle = A.OUT; c.stroke(); c.lineWidth = 3.5; c.strokeStyle = '#c98a52'; c.stroke();
        [[24, 34, '#e8453c'], [38, 30, '#ff9a1f'], [52, 34, '#e8453c'], [31, 26, '#9be07a']].forEach(([x, y, col]) => A.Ci(c, x, y, 8, col, 2));
        for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(18, 44 + i * 7, 40, 2.5); }
        break;
      }
      case 'friends':
        A.drawKid(c, 26, 76, { skin: '#c68642', hair: '#0e0e0e', shirt: '#ff7a59', pants: '#3b4a6a', style: 'curly' }, 1, 0, false, 0, {});
        A.drawKid(c, 52, 78, { skin: '#ffdbac', hair: '#e2574c', shirt: '#5a8fd6', pants: '#2b3a55', style: 'cap' }, -1, 0, false, 0, {});
        break;
      case 'video':
        A.RR(c, 12, 24, 38, 30, 8, '#9c7ad8', 2.6); A.poly(c, [[50, 34], [64, 26], [64, 52], [50, 44]], '#7a58b8', 2.6); A.Ci(c, 31, 39, 8, '#fff', 2); A.Ci(c, 31, 39, 4, '#3b2a20', 0);
        break;
    }
    c.restore();
  });
}
addEventListener('resize', () => { paintMenuIcons(); portraitKey = ''; hud(); });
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
$('emotes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { send({ t: 'emote', e: b.dataset.e }); $('emotes').hidden = true; } });
$('emoteToggle').addEventListener('click', () => { $('emotes').hidden = !$('emotes').hidden; });
$('chatToggle').addEventListener('click', () => { const o = $('chat').classList.toggle('open'); if (o) $('chatInput').focus(); });

// ================= Panels =================
let panelOpen = null, homeView = null;
const body = $('panelBody');
document.querySelectorAll('[data-panel]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); openPanel(b.dataset.panel); }));
$('closePanel').addEventListener('click', closePanel);
$('panel').addEventListener('pointerdown', e => { if (e.target.id === 'panel') closePanel(); });
function closePanel() { $('panel').hidden = true; panelOpen = null; }
function openPanel(name) {
  if (!started) return;
  panelOpen = name; keys.clear(); me.tx = null;
  body.innerHTML = ({ home: homePanel, shop: shopPanel, realty: realtyPanel, room: roomPanel, video: videoPanel, profile: profilePanel })[name]();
  $('panel').hidden = false;
  if (name === 'profile') bindProfile();
  paintPics();
  if (name === 'home') startYard();
}
const ph = (title, sub, col) => `<div class="ph" style="--hc:${col}"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>`;
function fitCanvas(cv) { const w = cv.clientWidth || 200, h = cv.clientHeight || 96; cv.width = w * 2; cv.height = h * 2; const c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); return [c, w, h]; }
function paintPics() {
  body.querySelectorAll('canvas[data-pet]').forEach(cv => { const [c, w, h] = fitCanvas(cv); const br = P.BREEDS[+cv.dataset.pet]; A.drawAnimal(c, w / 2, h - 14, br, 1, false, 0, { scale: 1.7, perched: true }); });
  body.querySelectorAll('canvas[data-item]').forEach(cv => { const [c, w, h] = fitCanvas(cv); drawIcon(c, cv.dataset.item, w, h); });
  body.querySelectorAll('canvas[data-home]').forEach(cv => { const [c, w, h] = fitCanvas(cv); drawHomePic(c, cv.dataset.home, w, h); });
  body.querySelectorAll('canvas[data-kid]').forEach(cv => {
    const [c, w, h] = fitCanvas(cv);
    const look = cv.dataset.kid === 'jo' ? { skin: '#e0ac69', hair: '#7a4ab5', shirt: '#5aa469', pants: '#3b4a6a', style: 'bun' } : S.look;
    c.save(); c.translate(w / 2, h - 8); const k = (h - 10) / 72; c.scale(k, k); A.drawKid(c, 0, 0, look, 1, 0, false, 1, {}); c.restore();
  });
}
const HOME_PICS = {
  studio: { type: 'apt', x: 0, y: 0, w: 150, h: 150, color: '#e0b04a' }, apt: { type: 'apt', x: 0, y: 0, w: 210, h: 200, color: '#8a8fa8' },
  town: { type: 'house', x: 0, y: 0, w: 200, h: 160, color: '#e57c5b' }, pool: { type: 'house', x: 0, y: 0, w: 220, h: 160, color: '#5f86c9' },
  ranch: { type: 'house', x: 0, y: 0, w: 260, h: 170, color: '#b5482c' }, mansion: { type: 'house', x: 0, y: 0, w: 300, h: 200, color: '#9c6bc0' },
};
function drawHomePic(c, id, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#bfe6fb'); g.addColorStop(0.62, '#e4f5fc'); g.addColorStop(0.62, '#8ccc6c'); g.addColorStop(1, '#7cbd5e');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const b = HOME_PICS[id], spr = A.buildingSprite(b), home = homeOf(id);
  const sw2 = b.w + 100, sh2 = b.h + 120, k = Math.min((w * 0.62) / sw2, (h * 0.96) / sh2);
  c.drawImage(spr.cv, w * 0.3 - sw2 * k / 2, h - sh2 * k + 4, sw2 * k, sh2 * k);
  if (home.features.includes('pool')) { A.RR(c, w * 0.66, h * 0.68, w * 0.3, h * 0.24, 10, '#fffaf0', 2); A.RR(c, w * 0.68, h * 0.72, w * 0.26, h * 0.16, 7, '#5fc3ee', 1.6); }
  if (home.features.includes('doghouse')) A.drawDecor(c, { k: 'doghouse', x: w * 0.75, y: h * 0.66 }, 0);
  if (home.features.includes('barn')) { A.RR(c, w * 0.84, h * 0.3, w * 0.13, h * 0.3, 2, '#c4443a', 2); }
}
function drawIcon(c, id, w, h) {
  c.fillStyle = '#eaf6e0'; c.fillRect(0, 0, w, h);
  const x = w / 2, y = h / 2 + 4;
  const R = A.RR, E = A.E, C = A.Ci, Pl = A.poly;
  switch (id) {
    case 'food': R(c, x - 22, y - 30, 44, 54, 8, '#ff7a59', 2.4); R(c, x - 22, y - 36, 44, 12, 4, '#d9573a', 2.2); C(c, x, y, 13, '#fff7e8', 2); A.pawPrint(c, x, y + 2, 9, '#ff7a59'); break;
    case 'shampoo': R(c, x - 16, y - 24, 32, 46, 10, '#8fd3f4', 2.4); R(c, x - 6, y - 36, 12, 13, 3, '#fff', 2); C(c, x, y, 8, '#fff', 0); for (const [bx, by, r] of [[22, -26, 6], [30, -12, 4], [-26, -20, 5]]) C(c, x + bx, y + by, r, 'rgba(255,255,255,.9)', 1.6); break;
    case 'treats': for (const dx of [-14, 12]) { c.save(); c.translate(x + dx, y - 2); c.rotate(dx > 0 ? 0.5 : -0.4); R(c, -16, -5, 32, 10, 5, '#e8c890', 2); for (const ex of [-16, 16]) for (const ey of [-5, 5]) C(c, ex, ey, 5.5, '#e8c890', 2); R(c, -15, -4, 30, 8, 4, '#e8c890', 0); c.restore(); } break;
    case 'golden': case 'net': c.save(); c.translate(x, y); c.rotate(-0.6); R(c, -3, 0, 6, 38, 3, '#b07848', 2.2); E(c, 0, -14, 18, 15, 'rgba(255,255,255,.6)', 2.4); c.beginPath(); c.ellipse(0, -14, 18, 15, 0, 0, 6.283); c.lineWidth = 4; c.strokeStyle = id === 'golden' ? '#ffc94d' : '#ff7a59'; c.stroke(); c.beginPath(); for (let i = -12; i <= 12; i += 6) { c.moveTo(i, -28); c.lineTo(i, 0); c.moveTo(-18, -14 + i); c.lineTo(18, -14 + i); } c.lineWidth = 1; c.strokeStyle = '#7a6650'; c.stroke(); c.restore(); break;
    case 'sneakers': R(c, x - 28, y - 4, 56, 18, 9, '#fff', 2.4); R(c, x - 24, y - 20, 30, 22, 10, '#ff7a59', 2.4); R(c, x - 28, y + 8, 56, 7, 3, '#5aa469', 2); for (let i = 0; i < 3; i++) R(c, x - 18 + i * 7, y - 16, 4, 10, 2, '#fff', 0); Pl(c, [[x + 18, y - 14], [x + 32, y - 20], [x + 26, y - 8]], '#ffc94d', 1.6); break;
    case 'ball': C(c, x, y - 4, 22, '#ff7a59', 2.4); c.save(); c.beginPath(); c.arc(x, y - 4, 22, 0, 6.283); c.clip(); c.fillStyle = '#ffc94d'; c.fillRect(x - 22, y - 10, 44, 10); c.restore(); C(c, x - 8, y - 14, 5, 'rgba(255,255,255,.6)', 0); break;
    case 'frisbee': E(c, x, y, 30, 12, '#5a8fd6', 2.4); E(c, x, y - 3, 20, 7, '#8fd3f4', 1.6); break;
    case 'collar': E(c, x, y, 24, 16, 'rgba(0,0,0,0)', 0); c.beginPath(); c.ellipse(x, y, 24, 14, 0, 0, 6.283); c.lineWidth = 10; c.strokeStyle = '#3b2a20'; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#ff7a59'; c.stroke(); C(c, x, y + 16, 7, '#ffc94d', 2); for (let i = 0; i < 6; i++) C(c, x + Math.cos(i) * 24, y + Math.sin(i) * 14, 1.6, '#fff', 0); break;
    case 'gnome': R(c, x - 12, y - 6, 24, 26, 8, '#5a8fd6', 2.2); C(c, x, y - 12, 10, '#f1c27d', 2.2); E(c, x, y - 5, 9, 7, '#fff', 2); Pl(c, [[x - 13, y - 16], [x, y - 44], [x + 13, y - 16]], '#e2574c', 2.2); break;
    case 'flowers': A.drawDecor(c, { k: 'flowers', x, y: y + 18, n: 5 }, 0); R(c, x - 30, y + 16, 60, 10, 4, '#b07848', 2); break;
    case 'lights': c.beginPath(); for (let i = 0; i <= w; i += 6) c.lineTo(i, y - 16 + Math.sin(i / w * 6.28) * 10); c.lineWidth = 1.6; c.strokeStyle = '#3b2a20'; c.stroke(); for (let i = 0; i < 7; i++) { const lx = (i + 0.5) * w / 7; C(c, lx, y - 8 + Math.sin(lx / w * 6.28) * 10, 6, ['#ffd84a', '#ff7a59', '#7fd6f7', '#9be07a'][i % 4], 1.6); } break;
    case 'statue': R(c, x - 20, y + 4, 40, 20, 3, '#c9c4ba', 2.2); E(c, x, y - 4, 18, 11, '#b8b2a6', 2.2); C(c, x + 14, y - 16, 10, '#b8b2a6', 2.2); E(c, x + 8, y - 22, 4, 7, '#a8a296', 1.6); break;
  }
}
let yardState = {}, yardRaf = 0;
function startYard() {
  cancelAnimationFrame(yardRaf);
  const cv = $('yardCv'); if (!cv) return;
  const view = homeView;
  const loop = now => {
    if (panelOpen !== 'home' || homeView !== view || !cv.isConnected) return;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== w * 2) { cv.width = w * 2; cv.height = h * 2; }
    const c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0);
    A.drawYard(c, w, h, homeOf(view), S.pets.filter(p => p.home === view), S.decor, now / 1000, yardState);
    yardRaf = requestAnimationFrame(loop);
  };
  yardRaf = requestAnimationFrame(loop);
}
function refreshRoomPanel() { if (panelOpen === 'room') openPanel('room'); }
const invRow = () => `<div class="inv"><span>Meals <b>${S.inv.meals}</b></span><span>Baths <b>${S.inv.washes}</b></span><span>Treats <b>${S.inv.treats}</b></span><span>Collars <b>${S.inv.collars}</b></span><span>Apples <b>${S.fruit.apple}</b></span><span>Oranges <b>${S.fruit.orange}</b></span></div>`;

function needBar(label, v) { return `<span>${label}</span><i class="${v < 35 ? 'low' : ''}"><i style="width:${Math.round(v)}%"></i></i>`; }
function petCard(p) {
  const br = P.BREEDS[p.b], sp = P.SPECIES[br.species];
  return `<div class="item">
    <canvas class="pic" data-pet="${br.i}" aria-hidden="true"></canvas>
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
  return `${ph(esc(home.name), `${esc(home.blurb)} Room for ${home.cap} pets. Pets here earn ${home.mult}x.`, 'var(--coral)')}
    ${S.homes.length > 1 ? `<div class="tabs">${S.homes.map(id => `<button class="b ${id === homeView ? 'go' : 'alt'}" data-act="view" data-id="${id}">${esc(homeOf(id).name)}</button>`).join('')}</div>` : ''}
    <canvas class="yard" id="yardCv" style="aspect-ratio:5/2" role="img" aria-label="${esc(home.name)} with ${pets.length} pets"></canvas>
    <div class="jo"><canvas data-kid="jo" aria-hidden="true"></canvas><div><b>Jo the babysitter</b> looks after your pets while you're out or offline, so they never go hungry. Pets keep earning while you're offline, for up to ${OFFLINE_CAP_H} hours. Right now you earn about <b>$${totalRate().toFixed(0)} an hour</b>.</div></div>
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
  addMoney(pay); addXP(2); quest('care', 1); sfx('coin');
  toast(`+$${pay} for taking care of ${p.name}.`);
  refreshNeeds(); body.querySelector('.inv').outerHTML = invRow();
  save();
}

function shopPanel() {
  const fruit = S.fruit.apple + S.fruit.orange;
  return `${ph('Pet Shop', `You have $${fmt(S.money)}. Supplies for your pets, tools for catching, and decorations for your yard.`, 'var(--leaf)')}
    ${invRow()}
    <div class="item" style="margin-bottom:12px;flex-direction:row;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:180px"><h4>Sell fruit</h4><p class="muted" style="margin:0">Apples and oranges sell for $2 each. You have ${fruit}.</p></div><button class="b go" data-act="sellfruit" ${fruit ? '' : 'disabled'}>Sell all for $${fruit * 2}</button></div>
    <div class="grid">${P.SHOP.map(it => {
      const owned = (it.perm && S.perms[it.perm]) || (it.decor && S.decor[it.decor]);
      return `<div class="item"><canvas class="pic" data-item="${it.id}" aria-hidden="true"></canvas><h4>${esc(it.name)}</h4><p class="muted" style="margin:0">${esc(it.desc)}</p><div class="row">${owned ? '<span class="tag own">Owned</span>' : `<button class="b" data-act="buy" data-id="${it.id}" ${S.money >= it.price ? '' : 'disabled'}>Buy $${fmt(it.price)}</button>`}</div></div>`;
    }).join('')}</div>`;
}
function realtyPanel() {
  return `${ph('Home Store', `Buy a home once and keep it forever. Each one adds room for pets, and bigger homes make pets earn more. You have $${fmt(S.money)}.`, 'var(--sun-d)')}
    <div class="grid">${P.HOMES.map(h => {
      const own = S.homes.includes(h.id);
      return `<div class="item"><canvas class="pic" data-home="${h.id}" style="height:120px" aria-hidden="true"></canvas><h4>${esc(h.name)}</h4><p class="muted" style="margin:0">${esc(h.blurb)}</p>
        <div class="muted">Room for ${h.cap} pets. Pets earn ${h.mult}x.${h.features.length ? ' Has: ' + h.features.join(', ') + '.' : ''}</div>
        <div class="row">${own ? (S.activeHome === h.id ? '<span class="tag own">Main home</span>' : `<button class="b alt" data-act="main" data-id="${h.id}">Make main home</button>`)
          : `<button class="b go" data-act="buyhome" data-id="${h.id}" ${S.money >= h.price ? '' : 'disabled'}>Buy $${fmt(h.price)}</button>`}</div></div>`;
    }).join('')}</div>`;
}
function roomPanel() {
  const people = [...others.values()];
  return `${ph('Friends', inLobby ? 'You are in Town, the public room.' : 'You are in private room ' + esc(roomCode) + '.', 'var(--sky-d)')}
    <p>You are in <b>${inLobby ? 'Town (public)' : 'private room ' + esc(roomCode)}</b>. ${inLobby ? 'Everyone playing Pawville can be here.' : 'Only people with this code can join.'}</p>
    <h3>Here now (${people.length + 1})</h3>
    <p>${[`${esc(S.name)} (you)`, ...people.map(o => esc(o.name))].join(', ')}</p>
    <h3>Play with friends</h3>
    <p class="muted">Make a private room, then tell your friends the code. Video chat works in private rooms.</p>
    <div class="row">
      <button class="b go" data-act="newroom">Make a private room</button>
      ${inLobby ? '' : '<button class="b alt" data-act="town">Back to Town</button>'}
    </div>
    <label>Join a friend's room <input id="joinCode" maxlength="8" placeholder="Room code, like PUP42" autocapitalize="characters"></label>
    <button class="b" data-act="joinroom">Join</button>
    <p class="muted">Be kind. Never share your real name, address, school or phone number in chat.</p>`;
}
function videoPanel() {
  if (inLobby) return `${ph('Video chat', '', 'var(--grape)')}<p>Video chat only works in private rooms, so you only see friends you invited.</p><button class="b go" data-act="newroom">Make a private room</button> <button class="b alt" data-act="gofriends">Join a friend's room</button>`;
  if (!videoOK) return `${ph('Video chat', '', 'var(--grape)')}<p>Video chat is not turned on for this server yet.</p>`;
  return `${ph('Video chat', '', 'var(--grape)')}<p>Start a video call with everyone in room <b>${esc(roomCode)}</b>. Your browser will ask to use your camera and microphone.</p>
    <p class="muted">Only video chat with people you know.</p><button class="b go" data-act="startvideo">Start video call</button>`;
}
const SKINS = ['#ffdbac', '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#6b4226'];
const HAIRS = ['#0e0e0e', '#3a2314', '#4a2f1b', '#b5482c', '#e0b04a', '#9aa0a6', '#7a4ab5', '#3aa6a0'];
const SHIRTS = ['#3a7bd5', '#ff6f59', '#2f7d4f', '#ffc93c', '#9c6bc0', '#3aa6a0', '#e57c5b', '#f4f4f4'];
const PANTS = ['#2b3a55', '#2b2b2b', '#5a4030', '#4a4a6a', '#3a5a8a', '#c96f8f'];
function sw(key, list) { return `<div class="swatches">${list.map(c => `<button data-look="${key}" data-c="${c}" style="background:${c}" class="${S.look[key] === c ? 'on' : ''}" aria-label="${key} color ${c}"></button>`).join('')}</div>`; }
function profilePanel() {
  const st = S.stats;
  return `${ph('Me', 'Change how you look and see your stats.', '#e2789a')}
    <div class="avatar"><canvas data-kid="me" aria-hidden="true"></canvas><div style="flex:1;min-width:200px">
    <label>Nickname <input id="nameInput" maxlength="16" value="${esc(S.name)}"></label></div></div>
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
    <p>Walk with WASD, the arrow keys, the joystick, or by tapping. Get close to a pet and your net catches it automatically. Bigger nets reach farther. Weather changes by itself: wind makes everyone faster, and rain, storms and snow make everyone slower. Fast pets like greyhounds, ferrets and birds pay the most. Catch several in a row within a minute for a streak bonus. Feed, wash and play with pets at home for cash. Pick fruit, scoop dog poop, and save up for a bigger home. Night-only pets come out after dark and pay 50% more.</p>
    <h3>Back up your progress</h3>
    <p class="muted">Your progress is saved in this browser. Copy this code to move it to another device.</p>
    <textarea id="saveCode" readonly>${esc(btoa(unescape(encodeURIComponent(JSON.stringify(S)))))}</textarea>
    <div class="row" style="margin-top:6px">
      <button class="b" data-act="copysave">Copy code</button>
      <button class="b alt" data-act="loadsave">Load a code</button>
      <button class="b red" data-act="reset">Start over</button>
    </div>`;
}
function bindProfile() {
  $('nameInput').addEventListener('change', e => { S.name = e.target.value.trim().slice(0, 16) || S.name; sendLook(); });
  $('styleSel').addEventListener('change', e => { S.look.style = e.target.value; sendLook(); paintPics(); });
}
function sendLook() { S.look.tool = toolOf(); save(); send({ t: 'look', look: S.look, name: S.name, level: level() }); }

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
      if (it.perm) { S.perms[it.perm] = true; if (it.id === 'net' || it.id === 'golden') sendLook(); }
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
function drawStartArt() {
  const cv = $('startArt'); if (!cv || $('start').hidden) return;
  const w = innerWidth, h = innerHeight; cv.width = w * DPR; cv.height = h * DPR;
  const c = cv.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7fcdf2'); g.addColorStop(0.6, '#cdeefb'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  A.Ci(c, w * 0.82, h * 0.16, 46, '#ffd84a', 3); A.Ci(c, w * 0.82, h * 0.16, 34, '#ffe68a', 0);
  for (const [cx, cy, k] of [[0.15, 0.14, 1], [0.55, 0.1, 0.8], [0.35, 0.26, 0.6]]) { for (const [dx, dy, r] of [[-30, 0, 24], [0, -12, 30], [32, 0, 22]]) A.Ci(c, w * cx + dx * k, h * cy + dy * k, r * k, '#fff', 2.4); for (const [dx, dy, r] of [[-30, 0, 24], [0, -12, 30], [32, 0, 22]]) A.Ci(c, w * cx + dx * k, h * cy + dy * k, r * k - 2.4, '#fff', 0); }
  A.E(c, w * 0.2, h * 0.86, w * 0.55, h * 0.3, '#7cbd5e', 3); A.E(c, w * 0.85, h * 0.9, w * 0.55, h * 0.32, '#8ccc6c', 3);
  c.fillStyle = '#8ccc6c'; c.fillRect(0, h * 0.86, w, h);
  const k = clamp(Math.min(w, h) / 600, 0.7, 1.6), gy = h * 0.9;
  A.drawTree(c, { id: 4, x: w * 0.08, y: gy - 10, fruit: 'apple' }, 0, true, false, false);
  A.drawTree(c, { id: 3, x: w * 0.93, y: gy - 6, fruit: null }, 0, false, false, false);
  const cast = [['dog', 'Corgi'], ['cat', 'Tabby'], ['rabbit', 'Holland Lop'], ['hamster', 'Syrian'], ['bird', 'Parakeet'], ['turtle', 'Box Turtle'], ['ferret', 'Sable'], ['dog', 'Dalmatian'], ['guineapig', 'Abyssinian']];
  cast.forEach(([sp, name], i) => {
    const br = P.BREEDS.find(b => b.species === sp && b.name === name);
    const x = w * (0.1 + i / (cast.length - 1) * 0.8), y = gy + (i % 2) * 18 * k;
    A.drawAnimal(c, x, y, br, i < cast.length / 2 ? 1 : -1, false, i, { scale: 1.6 * k, perched: sp === 'bird' });
  });
}
drawStartArt(); addEventListener('resize', drawStartArt);
function begin() {
  const n = $('startName').value.trim().slice(0, 16);
  if (!n) { $('startName').focus(); toast('Pick a nickname first.'); return; }
  S.name = n; save();
  $('start').hidden = true; started = true;
  S.look.tool = toolOf(); connect(); hud(); paintMenuIcons(); drawPortrait();
  if (offlineReport && offlineReport.earned > 0) {
    addMoney(offlineReport.earned);
    const r = offlineReport, hrs = r.hours >= 1 ? `${Math.floor(r.hours)} hour${r.hours >= 2 ? 's' : ''}` : `${Math.round(r.hours * 60)} minutes`;
    panelOpen = 'report';
    body.innerHTML = `${ph('Welcome back!', '', 'var(--leaf)')}<p>You were away for ${hrs}. Jo the babysitter looked after your pets.</p>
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
