{
const P = window.PAW, A = window.ART, FX = window.FX, SND = window.SND;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => Math.floor(n).toLocaleString('en-US');
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);

// ================= Save =================
const SAVE_KEY = 'pawville-save-v1';
const OFFLINE_CAP_H = 4;
const fresh = () => ({
  v: 1, name: '', look: { skin: '#f1c27d', hair: '#4a2f1b', shirt: '#3a7bd5', pants: '#2b3a55', style: 'short', hat: '' },
  money: 0, xp: 0, homes: ['studio'], activeHome: 'studio', pets: [], nextPet: 1,
  inv: { meals: 3, washes: 3, treats: 3, collars: 0 }, perms: {}, decor: {}, fruit: { apple: 0, orange: 0, coconut: 0, berry: 0 },
  stats: { caught: 0, scooped: 0, picked: 0, earned: 0, bestStreak: 0, balloons: 0, gifts: 0, races: 0, wins: 0, helped: 0, golden: 0 }, weather: 'sunny', quest: { i: 0, p: 0 }, sound: true, music: true,
  lastSeen: Date.now(), room: 'TOWN', trees: {}, jo: { fed: 0, washed: 0, played: 0 },
  album: {}, sets: {}, hats: [], buddy: null, daily: { day: '', n: 0 }, cups: {}, req: null, tour: 0,
});
// Bring any save, old or pasted from a code, into the current shape.
function tidy(s) {
  const f = fresh(), out = { ...f, ...s };
  for (const k of ['inv', 'stats', 'look', 'fruit', 'jo', 'daily']) out[k] = { ...f[k], ...s[k] };
  for (const k of ['album', 'sets', 'cups', 'perms', 'decor', 'trees']) out[k] = { ...s[k] };
  out.hats = (Array.isArray(s.hats) ? s.hats : []).filter(h => P.HATS.some(x => x.id === h));
  out.homes = (Array.isArray(s.homes) ? s.homes : []).filter(id => P.HOMES.some(h => h.id === id)); if (!out.homes.includes('studio')) out.homes.unshift('studio');
  if (!out.homes.includes(out.activeHome)) out.activeHome = 'studio';
  out.pets = (Array.isArray(s.pets) ? s.pets : []).filter(p => p && P.BREEDS[p.b]).map(p => ({ ...p, id: +p.id || 0, b: +p.b, name: String(p.name || 'Pet').slice(0, 20), home: out.homes.includes(p.home) ? p.home : 'studio', hunger: +p.hunger || 0, clean: +p.clean || 0, fun: +p.fun || 0, love: clamp(+p.love || 0, 0, 100), gold: !!p.gold, cd: {} }));
  for (const p of out.pets) if (!out.album[p.b]) out.album[p.b] = 1;
  if (out.tour !== 2) { out.tour = 2; out.quest = { i: 0, p: 0 }; } // the goal list changed, so start it from the top
  if (out.req && !(P.SPECIES[out.req.sp] && KID_NAMES[out.req.kid])) out.req = null;
  if (!P.WEATHER[out.weather]) out.weather = 'sunny';
  return out;
}
const KID_NAMES = ['Mia', 'Leo', 'Zoe', 'Sam', 'Ava', 'Noah', 'Ruby', 'Kai', 'Lily', 'Omar'];
function load() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.v === 1) return tidy(s); } catch (e) {} return { ...fresh(), tour: 2 }; }
let S = load(), noSave = false;
function save() { if (noSave) return; S.lastSeen = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
setInterval(save, 5000);
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

const homeOf = id => P.HOMES.find(h => h.id === id);
const level = () => Math.floor(Math.sqrt(S.xp / 40)) + 1;
const xpFor = l => 40 * (l - 1) ** 2;
const capacity = () => S.homes.reduce((n, id) => n + homeOf(id).cap, 0);
const albumCount = () => Object.keys(S.album).length;

// at: { x, y } in the world makes coins fly from there to the money counter
function addMoney(n, at) {
  n = Math.max(0, Math.round(n * 100) / 100);
  const before = S.money;
  S.money = Math.min(P.MAX_MONEY, S.money + n);
  S.stats.earned += S.money - before;
  if (before < P.MAX_MONEY && S.money >= P.MAX_MONEY) toast('You reached $1,000,000! That is the most money anyone can have.');
  if (at && n >= 1) { const r = $('moneyPill').getBoundingClientRect(), s = toScreen(at.x, at.y); FX.flyCoins(s.x, s.y, r.left + 24, r.top + r.height / 2, clamp(Math.round(Math.log2(n + 1)) + 1, 2, 9), () => { SND.play('coin'); const m = $('moneyPill'); m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop'); }); }
  hud();
}
function addXP(n) {
  const l = level(); S.xp += n * (perk === 'unicorn' ? 2 : 1);
  if (level() > l) {
    const now = level(), cash = now * 10; S.inv.treats += 2;
    SND.play('level'); FX.confetti(me.x, me.y - 60, 40); FX.word(`Level ${now}!`, me.x, me.y - 130, '#a97cff', 1.25);
    toast(`Level up! You are level ${now}. You got $${cash} and 2 treats.`); addMoney(cash, { x: me.x, y: me.y - 40 }); sendLook();
  }
  hud();
}

// ---------- pets ----------
const hearts = p => Math.min(5, Math.floor((p.love || 0) / 20));
function petRate(p) { // earnings per hour
  const br = P.BREEDS[p.b], home = homeOf(p.home) || homeOf('studio');
  const happy = 0.5 + 0.5 * ((p.hunger + p.clean + p.fun) / 300);
  return br.care * 4 * home.mult * (p.collar ? 1.1 : 1) * (p.gold ? 2 : 1) * (1 + hearts(p) * 0.06) * happy;
}
const totalRate = () => S.pets.reduce((n, p) => n + petRate(p), 0);
const buddyPet = () => S.pets.find(p => p.id === S.buddy);
let perk = '';
function refreshBuddy() { const p = buddyPet(); if (!p) S.buddy = null; perk = p ? P.BREEDS[p.b].species : ''; me.follow = null; }

// Jo the babysitter keeps needs from dropping too low
function joCheck(p, report) {
  if (p.hunger < 30) { p.hunger = 60; if (report) S.jo.fed++; }
  if (p.clean < 30) { p.clean = 60; if (report) S.jo.washed++; }
  if (p.fun < 30) { p.fun = 60; if (report) S.jo.played++; }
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
  offlineReport = { hours: away, capped: away > OFFLINE_CAP_H, earned: Math.round(totalRate() * hours), ...S.jo };
})();

// ================= Canvas setup =================
const cv = $('game'), ctx = cv.getContext('2d', { alpha: false });
const dark = document.createElement('canvas'), dctx = dark.getContext('2d');
let VW = 0, VH = 0, DPR = 1, ZOOM = 1;
function resize() {
  DPR = Math.max(0.8, Math.min(2, window.devicePixelRatio || 1) * A.quality);
  VW = innerWidth; VH = innerHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  ZOOM = Math.round(clamp(Math.min(VW, VH) / 640, 0.72, 1.7) * DPR * A.CH) / A.CH / DPR; // ground tiles are a whole number of pixels
  dark.width = Math.ceil(VW / 2); dark.height = Math.ceil(VH / 2);
}
addEventListener('resize', resize); resize();
// On slow devices the picture gets a little less sharp, one step at a time, until the game runs smoothly.
const SHARP = [1, 0.78, 0.6], pace = { d: [], old: 0, step: 0, done: false, wait: 2500, sum: 0 };
function setPace(n) { pace.step = n; A.quality = SHARP[n]; resize(); pace.wait = 600; }
function keepSmooth(ms) {
  if (pace.done || ms > 250 || (pace.wait -= ms) > 0) return;
  pace.d.push(ms); pace.sum += ms; if (pace.d.length < 15 || pace.sum < 1200) return;
  const m = pace.d.sort((a, b) => a - b)[pace.d.length >> 1]; pace.d = []; pace.sum = 0;
  if (pace.old && m > pace.old * 0.94) { setPace(pace.step - 1); pace.done = true; return; } // it did not help (some phones cap the speed), so step back
  pace.old = 0; if (m > 25 && pace.step < SHARP.length - 1) { pace.old = m; setPace(pace.step + 1); }
}
let cam = { x: 0, y: 0, lx: 0, ly: 0, shake: 0 };
const toWorld = (sx, sy) => ({ x: sx / ZOOM + cam.x, y: sy / ZOOM + cam.y });
const toScreen = (x, y) => ({ x: (x - cam.x) * ZOOM, y: (y - cam.y) * ZOOM });

// ================= World state =================
const me = { id: 3, x: 400, y: 1265, z: 0, vz: 0, dir: 1, walk: 0, moving: false, tx: null, ty: null, bubble: null, bubbleT: 0, emote: null, emoteT: 0, sq: 1, spin: 0, dash: 0, dashCd: 0, dx: 1, dy: 0, follow: null };
const animals = new Map(), others = new Map(), poops = new Map(), gifts = new Map();
const lures = [], tosses = [], flyers = [], balloons = [];
let myId = 0, roomCode = 'TOWN', inLobby = true, videoOK = false;
let clockBase = 0, clockAt = performance.now(), connected = false, skew = 0;
const gameTime = () => clockBase + skew + (performance.now() - clockAt) / 1000;
let streak = 0, lastCatch = 0, event = null, rainbow = false, rainbowA = 0;
const streakTime = () => 60 + (perk === 'turtle' ? 45 : 0);

// Neighbor kids (computer players)
const KID_LINES = [
  'Have you seen a Greyhound? They are SO fast!', 'Turtles are easy to catch, but they do not pay much.', 'I am saving up for the Pool House!', 'Owls only come out at night. Try the woods!',
  'Catch pets quickly in a row for a streak bonus!', 'I sell my coconuts at the Pet Shop.', 'A bigger net helps you catch from farther away.', 'My guinea pig says wheek all day.', 'Jo the babysitter is the best.',
  'Did you see that ferret steal a sock?', 'Birds fly over houses. You have to be quick!', 'I named my hamster Nugget.', 'Want to race to the park?', 'Happy pets earn more money. Feed them!', 'Clean up dog poop for XP!',
  'The Hilltop Mansion costs $900,000. Wow.', 'Toss a treat and pets come running!', 'Frogs only come out in the rain!', 'I saw a penguin when it snowed!', 'After the rain, look for the rainbow. Something magical shows up!',
  'Bounce on a trampoline, then pop a balloon!', 'Foxes and red pandas live in the woods.', 'There are crabs at the beach! They walk sideways.', 'Have you tried the Pet Races at the beach?', 'Golden pets pay five times more!', 'Every kind of buddy pet has a special power.',
];
const KID_WEATHER = {
  sunny: ['Sunny day! Let us play outside!', 'Beach weather!'], rain: ['I forgot my umbrella!', 'Puddle jumping time!', 'Listen, frogs!'],
  wind: ['My hat almost blew away!', 'I feel so fast today!'], snow: ['Snowball fight later?', 'My nose is cold!', 'Penguins! I see penguins!'], storm: ['That thunder was loud!', 'Whoa, lightning!'],
};
const LOOKS = [
  { skin: '#8d5524', hair: '#2b1a14', shirt: '#ff6f59', pants: '#2b3a55', style: 'bun', hat: '' }, { skin: '#f1c27d', hair: '#e0b04a', shirt: '#3fae6a', pants: '#4a4a6a', style: 'spiky', hat: '' },
  { skin: '#c68642', hair: '#3a2314', shirt: '#a86fd6', pants: '#3a3a4a', style: 'curly', hat: 'flower' }, { skin: '#ffdbac', hair: '#c9502c', shirt: '#ffc93c', pants: '#3a5a8a', style: 'long', hat: '' },
  { skin: '#e0ac69', hair: '#2a2222', shirt: '#2fb5ac', pants: '#5a4030', style: 'cap', hat: '' }, { skin: '#6b4226', hair: '#1a1414', shirt: '#f0785a', pants: '#2b3a55', style: 'short', hat: 'propeller' },
  { skin: '#ffdbac', hair: '#f0c04a', shirt: '#ff7fb0', pants: '#4a5ab0', style: 'pony', hat: '' }, { skin: '#e0ac69', hair: '#3a2314', shirt: '#4a90f0', pants: '#3a3a4a', style: 'spiky', hat: '' },
  { skin: '#8d5524', hair: '#3a2018', shirt: '#6fdc7a', pants: '#6a4ab0', style: 'pony', hat: 'bunny' }, { skin: '#c68642', hair: '#1a1414', shirt: '#ff9a3a', pants: '#2b3a55', style: 'curly', hat: '' },
];
const breedNamed = n => P.BREEDS.findIndex(b => b.name === n);
const KID_BUDDY = ['Dalmatian', null, 'Holland Lop', null, 'Husky', 'Box Turtle', 'Siamese', null, 'Teddy', 'Labrador'].map(n => (n ? breedNamed(n) : -1));
const npcs = KID_NAMES.map((name, i) => {
  let x, y; const z = ['park', 'town', 'orchard', 'beach', 'town', 'park', 'beach', 'woods', 'town', 'woods'][i], near = i === 1 ? { x: 620, y: 1330, r: 170 } : null;
  do { x = near ? near.x + (Math.random() - 0.5) * near.r * 2 : 100 + Math.random() * (P.W - 200); y = near ? near.y + (Math.random() - 0.5) * 100 : 100 + Math.random() * (P.H - 200); } while (P.blocked(x, y, 20) || (!near && P.zoneOf(x, y) !== z));
  return { i, id: i + 10, name, look: { ...LOOKS[i], tool: i % 2 ? 'net' : null, buddy: KID_BUDDY[i] }, x, y, z: 0, tx: x, ty: y, dir: 1, walk: 0, wait: Math.random() * 4, bubble: null, bubbleT: 0, talkIn: 8 + Math.random() * 20, offer: null, follow: null };
});

// ================= Networking =================
let ws = null, retry = 0;
function connect() {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onopen = () => { retry = 0; connected = true; join(S.room); };
  ws.onclose = () => {
    connected = false; animals.clear(); others.clear(); gifts.clear(); lures.length = 0; event = null; showEvent();
    log(null, 'Connection lost. Reconnecting...');
    setTimeout(connect, Math.min(10000, 1000 * 2 ** retry++));
  };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } onMsg(m); };
}
function send(m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }
let myLook = null;
function netLook() { const b = buddyPet(); return { ...S.look, tool: toolOf(), board: !!S.perms.board, buddy: b ? b.b : -1, buddyGold: !!(b && b.gold) }; }
function join(code) { myLook = netLook(); send({ t: 'join', room: code, name: S.name, look: myLook, level: level(), x: Math.round(me.x), y: Math.round(me.y) }); }
function sendLook() { myLook = netLook(); save(); send({ t: 'look', look: myLook, name: S.name, level: level() }); }
const newOther = p => ({ ...p, x: 400, y: 1265, dx: 400, dy: 1265, z: 0, dz: 0, dir: 1, walk: 0, movT: 0, fresh: true, follow: null });

function onMsg(m) {
  switch (m.t) {
    case 'welcome':
      if (m.room !== roomCode) closeVideo();
      myId = m.id; roomCode = m.room; firstTick = true; inLobby = m.lobby; videoOK = m.video; S.room = m.room;
      others.clear(); poops.clear(); animals.clear(); gifts.clear(); lures.length = 0;
      for (const p of m.players) if (p.id !== myId) others.set(p.id, newOther(p));
      for (const p of m.poops) poops.set(p.id, p);
      for (const g of m.gifts || []) gifts.set(g.id, g);
      log(null, inLobby ? 'You are in Town, the public room. Make a private room in Friends to play with just your friends.' : `You joined private room ${m.room}.`);
      $('videoBtn').classList.toggle('off', inLobby); hud();
      if (panelOpen === 'room' || panelOpen === 'video') openPanel(panelOpen);
      break;
    case 'tick': {
      clockBase = m.c; clockAt = performance.now();
      if (m.w && m.w !== S.weather) weatherChanged(m.w, !firstTick);
      firstTick = false; weatherLeft = m.wl || 0; rainbow = !!m.r;
      event = m.e || null; showEvent();
      const seen = new Set();
      for (const [id, b, x, y, state, gold] of m.a) {
        seen.add(id);
        const a = animals.get(id);
        if (a) { if (Math.abs(x - a.x) > 0) a.dir = x > a.x ? 1 : -1; if (x !== a.x || y !== a.y) a.movT = 0.26; a.x = x; a.y = y; a.flee = state === 1; a.lured = state === 2; }
        else animals.set(id, { id, b, x, y, dx: x, dy: y, dir: id % 2 ? 1 : -1, flee: state === 1, lured: state === 2, gold: !!gold, movT: 0, t: id * 1.7, bubble: null, bubbleT: 0, born: firstSnap ? 1 : 0 });
      }
      firstSnap = false;
      for (const id of animals.keys()) if (!seen.has(id)) animals.delete(id);
      for (const [id, x, y, dir, z] of m.p) {
        if (id === myId) continue;
        const o = others.get(id); if (!o) continue;
        if (x !== o.x || y !== o.y) o.movT = 0.26;
        if (o.fresh || dist(x, y, o.dx, o.dy) > 500) { o.dx = x; o.dy = y; o.fresh = false; o.follow = null; }
        o.x = x; o.y = y; o.dir = dir; o.z = z || 0;
      }
      break;
    }
    case 'joined': others.set(m.player.id, newOther(m.player)); log(null, `${m.player.name} joined.`); refreshRoomPanel(); break;
    case 'left': { const o = others.get(m.id); if (o) log(null, `${o.name} left.`); others.delete(m.id); refreshRoomPanel(); break; }
    case 'look': { const o = others.get(m.player.id); if (o) { if (o.look.buddy !== m.player.look.buddy) o.follow = null; Object.assign(o, m.player); } break; }
    case 'chat': {
      log(m.name, m.text);
      const who = m.id === myId ? me : others.get(m.id);
      if (who) { who.bubble = m.text; who.bubbleT = 5; }
      break;
    }
    case 'emote': { const who = m.id === myId ? me : others.get(m.id); if (who) { who.emote = m.e; who.emoteT = 3; if (m.e === 'heart') FX.hearts(who.dx && who !== me ? who.dx : who.x, (who !== me ? who.dy : who.y) - 80, 6); } break; }
    case 'system': log(null, m.text); break;
    case 'caught': onCaught(m); break;
    case 'miss': break;
    case 'gone': {
      const a = animals.get(m.id), o = others.get(m.by); animals.delete(m.id);
      if (a) FX.burst('star', a.dx, a.dy - 24, 6, { col: '#ffd23f', speed: 110 });
      if (o) { o.swing = 0.4; o.bubble = `Caught ${petLabel(P.BREEDS[m.b], m.g)}!`; o.bubbleT = 2.5; }
      break;
    }
    case 'poop': poops.set(m.p.id, m.p); break;
    case 'scooped': {
      const p = poops.get(m.id); poops.delete(m.id);
      if (m.mine) { quest('scoop', 1); SND.play('scoop'); S.stats.scooped++; if (p) FX.dust(p.x, p.y - 6, 5, '#d9f2b0'); addXP(10); addMoney(1); FX.float(me.x, me.y - 60, '+10 XP', '#9be07a'); }
      break;
    }
    case 'gifts': gifts.clear(); for (const g of m.list) gifts.set(g.id, { ...g, fall: 1 + Math.random() * 0.8 }); break;
    case 'gifted': { const g = gifts.get(m.id); gifts.delete(m.id); if (g) { FX.confetti(g.x, g.y - 20, 14); if (m.by === myId) openGift(g); } break; }
    case 'lure': lures.push({ x: m.x, y: m.y, t: 7, by: m.by }); FX.ring(m.x, m.y, 60, '#ffd98a'); break;
    case 'rainbow': toast('A rainbow! Something magical is running around Pawville...'); SND.voice('unicorn'); break;
    case 'event': eventStart(m); break;
    case 'eventend': if (m.k === 'gifts') gifts.clear(); if (event) log(null, m.done ? 'Everyone got them all! Great job!' : 'The event is over. Another one is coming soon.'); event = null; showEvent(); SND.set({ fast: false }); break;
  }
}
let firstSnap = true;

// ================= Town events =================
const EVENT_ICON = { parade: '🐾', gifts: '🎁', gold: '⭐' };
const plural = sp => ({ guineapig: 'guinea pigs' }[sp] || P.SPECIES[sp].name.toLowerCase() + 's');
function eventStart(m) {
  const T = {
    parade: [`${P.SPECIES[m.sp || 'dog'].name} parade!`, `${m.sp ? plural(m.sp) : 'Pets'} are running around ${m.name}. Catch as many as you can!`],
    gifts: ['Present drop!', `Presents are falling at ${m.name}! Grab them!`],
    gold: ['Golden pet!', `A golden ${m.b != null ? P.BREEDS[m.b].name : 'pet'} is hiding at ${m.name}. It pays 5 times more!`],
  }[m.k]; if (!T) return;
  splash(T[0], T[1][0].toUpperCase() + T[1].slice(1), EVENT_ICON[m.k]); log(null, T[1][0].toUpperCase() + T[1].slice(1)); SND.play('fanfare'); SND.set({ fast: true });
}
let evKey = '';
function showEvent() {
  const el = $('event'), on = event && started; el.hidden = !on; if (!on) { evKey = ''; return; }
  const key = event.k + event.l + event.n; if (key === evKey) return; evKey = key;
  $('eventIco').textContent = EVENT_ICON[event.k]; $('eventText').textContent = { parade: `Pet parade: ${event.n} left`, gifts: `Presents: ${event.n} left`, gold: 'Find the golden pet!' }[event.k];
  $('eventTime').textContent = `${Math.floor(event.l / 60)}:${String(event.l % 60).padStart(2, '0')}`; $('event').classList.toggle('hurry', event.l <= 10);
}
function openGift(g) {
  S.stats.gifts++; quest('gift', 1); SND.play('gift'); const k = perk === 'redpanda' ? 2 : 1, r = Math.random();
  if (r < 0.62) { const n = Math.round((8 + Math.random() * 22) * (1 + 0.05 * (level() - 1))) * k; FX.word(`+$${n}`, g.x, g.y - 60, '#6fdc7a'); addMoney(n, { x: g.x, y: g.y - 20 }); }
  else if (r < 0.82) { S.inv.treats += 2 * k; FX.word(`${2 * k} treats!`, g.x, g.y - 60, '#ffb27a'); }
  else if (r < 0.94) { S.inv.meals += 3 * k; FX.word(`${3 * k} meals!`, g.x, g.y - 60, '#ff8fc0'); }
  else { const n = 100 * k; FX.word('Jackpot!', g.x, g.y - 60, '#ffd23f', 1.2); addMoney(n, { x: g.x, y: g.y - 20 }); }
  addXP(4); hud();
}
let splashT;
function splash(title, sub, ico) { $('splashIco').textContent = ico || ''; $('splashTitle').textContent = title; $('splashSub').textContent = sub || ''; const el = $('splash'); el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(splashT); splashT = setTimeout(() => { el.hidden = true; }, sub ? 3600 : 2200); }

// ================= Catching =================
const toolOf = () => (S.perms.golden ? 'golden' : S.perms.net ? 'bignet' : 'net');
const reach = () => P.TOOLS[toolOf()].reach + (perk === 'bird' ? 25 : 0);
const tried = new Map();
const PET_NAMES = ['Biscuit', 'Pepper', 'Nugget', 'Mochi', 'Luna', 'Max', 'Cocoa', 'Pickles', 'Waffles', 'Ziggy', 'Peanut', 'Daisy', 'Bean', 'Noodle', 'Maple', 'Pip', 'Rocket', 'Sunny', 'Taco', 'Bubbles', 'Clover', 'Mango', 'Pudding', 'Scout', 'Pancake', 'Sprinkle', 'Dumpling', 'Cookie', 'Turbo', 'Jellybean'];
const petLabel = (br, gold) => { const sp = P.SPECIES[br.species].name.toLowerCase(); let n = br.name.toLowerCase().includes(sp) ? br.name : `${br.name} ${sp}`; if (gold) n = 'golden ' + n; return (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n; };
function tryCatch(a) {
  if (!a) return;
  const now = performance.now();
  if (now - (tried.get(a.id) || 0) < 500) return;
  if (tried.size > 400) tried.clear();
  tried.set(a.id, now); me.swing = 0.4;
  send({ t: 'catch', id: a.id, tool: toolOf() });
}
const WORDS = ['Gotcha!', 'Double!', 'Triple!', 'Super!', 'Amazing!', 'Unstoppable!', 'Wow!', 'Legendary!'];
function onCaught(m) {
  const br = P.BREEDS[m.b], sp = P.SPECIES[br.species], a = animals.get(m.id), gold = !!m.g, ax = a ? a.dx : m.x || me.x, ay = a ? a.dy : m.y || me.y;
  animals.delete(m.id);
  const now = performance.now() / 1000;
  streak = now - lastCatch < streakTime() ? streak + 1 : 1; lastCatch = now;
  S.stats.bestStreak = Math.max(S.stats.bestStreak, streak);
  const mult = 1 + Math.min(streak - 1, 10) * 0.1, isNew = !S.album[br.i];
  let pay = Math.round(br.pay * mult * (1 + 0.02 * (level() - 1)) * (br.night ? 1.5 : 1) * (1 + P.TOOLS[toolOf()].bonus) * (gold ? P.GOLD_PAY : 1) * (perk === 'cat' ? 1.15 : perk === 'unicorn' ? 1.3 : 1));
  if (isNew) pay += 10 + br.pay;
  S.album[br.i] = (S.album[br.i] || 0) + 1; S.stats.caught++; if (gold) S.stats.golden++;
  quest('catch', 1); quest('streak', 0, streak); quest('album', 0, albumCount());
  // the pet jumps into your arms
  flyers.push({ b: br.i, gold, x: ax, y: ay, t: 0 });
  FX.burst('star', ax, ay - 24, gold ? 16 : 9, { col: gold ? ['#ffd23f', '#fff6c0'] : FX.CONFETTI, speed: 150 }); FX.ring(ax, ay, 46, gold ? '#ffd23f' : '#fff'); FX.hearts(ax, ay - 30, 3);
  FX.word(gold ? 'Golden!' : WORDS[Math.min(streak - 1, WORDS.length - 1)], ax, ay - 74, gold ? '#ffc21f' : ['#ff7a59', '#ff8fc0', '#a97cff', '#5ab8ff', '#6fdc7a', '#ffc21f'][(streak - 1) % 6], gold ? 1.3 : 1 + Math.min(streak, 6) * 0.05);
  if (!FX.calm) cam.shake = gold ? 7 : 3;
  SND.play('catch'); setTimeout(() => SND.voice(br.species), 160);
  addMoney(pay, { x: ax, y: ay - 20 }); addXP(isNew ? 20 : 5); FX.float(me.x, me.y - 104, `+$${pay}`);
  me.bubble = `${sp.sound} ${rnd(sp.caught)}`; me.bubbleT = 3;
  // a lost pet goes back to the kid who asked for it
  if (S.req && S.req.st === 'find' && S.req.sp === br.species) {
    S.req.st = 'back'; S.req.b = br.i; S.req.gold = gold;
    toast(`You found ${KID_NAMES[S.req.kid]}'s ${sp.name.toLowerCase()}! Follow the arrow to take it back.`);
  } else {
    let home = null; const count = id => S.pets.filter(p => p.home === id).length;
    if (count(S.activeHome) < homeOf(S.activeHome).cap) home = S.activeHome; else home = S.homes.find(id => count(id) < homeOf(id).cap) || null;
    if (home) {
      S.pets.push({ id: S.nextPet++, b: br.i, name: rnd(PET_NAMES), home, hunger: 70, clean: 60, fun: 70, love: 0, gold, collar: false, cd: {} });
      if (!isNew) toast(`Caught ${petLabel(br, gold)}! +$${pay}${mult > 1 ? ` (streak x${mult.toFixed(1)})` : ''}. It went to your ${homeOf(home).name}.`);
    } else if (!isNew) toast(`Caught ${petLabel(br, gold)}! +$${pay}. Your homes are full, so it went back to its owner.`);
  }
  if (isNew) { reveal(br, gold, pay); checkSet(br.species); }
  hud(); save();
}
// finishing every breed of one animal pays a bonus
function checkSet(sp) {
  const set = P.BREEDS.filter(b => b.species === sp); if (S.sets[sp] || !set.every(b => S.album[b.i])) return;
  S.sets[sp] = 1; const bonus = Math.round(set.reduce((n, b) => n + b.pay, 0) * 3 / 10) * 10 + 20;
  setTimeout(() => { splash(`${P.SPECIES[sp].name} set complete!`, `You found every kind of ${P.SPECIES[sp].name.toLowerCase()}! +$${bonus}`, '🏆'); SND.play('level'); FX.confetti(me.x, me.y - 60, 60); addMoney(bonus, { x: me.x, y: me.y - 40 });
    if (albumCount() >= P.BREEDS.length && !S.sets.all) { S.sets.all = 1; setTimeout(() => { splash('The whole album!', 'You discovered every pet in Pawville! +$25,000', '👑'); addMoney(25000, me); }, 4200); } }, 3900);
}

// ---------- "new friend" card ----------
const revealQ = []; let revealOn = null, revealTimer;
const stars = br => (br.legend ? 5 : br.rare ? 4 : br.night || br.weather ? 3 : br.pay >= 12 ? 2 : 1);
function reveal(br, gold, pay) { revealQ.push({ br, gold, pay }); if (!revealOn) nextReveal(); }
function nextReveal() {
  clearTimeout(revealTimer); revealOn = revealQ.shift() || null; const el = $('reveal'); el.hidden = !revealOn; if (!revealOn) return;
  const { br, pay } = revealOn, sp = P.SPECIES[br.species]; $('revealName').textContent = br.name; $('revealStars').textContent = '★'.repeat(stars(br)) + '☆'.repeat(5 - stars(br));
  $('revealSub').textContent = `${sp.name} · ${albumCount()} of ${P.BREEDS.length} found · +$${pay}`; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  SND.play('newpet'); revealOn.t = 0; revealTimer = setTimeout(nextReveal, revealQ.length ? 2200 : 3400);
}
$('reveal').addEventListener('click', nextReveal);
function drawReveal(dt) {
  if (!revealOn) return; const cv2 = $('revealCv'), w = 260, h = 190; if (cv2.width !== w * 2) { cv2.width = w * 2; cv2.height = h * 2; }
  const c = cv2.getContext('2d'); revealOn.t += dt; const t = revealOn.t; c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, w, h);
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.fillStyle = revealOn.br.rare || revealOn.gold ? '#ffb52e' : '#5ab8ff'; c.fillRect(0, 0, w, h); c.translate(w / 2, h * 0.56); c.rotate(t * 0.5);
  for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(-38, -260); c.lineTo(38, -260); c.closePath(); c.fillStyle = 'rgba(255,255,255,.28)'; c.fill(); } c.restore();
  const hop = Math.abs(Math.sin(t * 5)) * 13, s = Math.min(1, t * 5) * (t < 0.35 ? 1.12 : 1) * 2.3;
  A.drawAnimal(c, w / 2 - 6, h - 26, revealOn.br, 1, false, t + 1, { scale: s, z: hop / 2, mood: 'happy', perched: true, gold: revealOn.gold, squash: 1 + Math.cos(t * 10) * 0.04 });
  for (let i = 0; i < 6; i++) A.twinkle(c, 24 + i * 42, 24 + (i % 3) * 38, Math.abs(Math.sin(t * 3 + i)) * 9, '#fff');
}

// ================= Input =================
const keys = new Set();
addEventListener('keydown', e => {
  if (window.RACE.active) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) { if (e.key === 'Escape') e.target.blur(); return; }
  if (e.key === 'Escape') { closePanel(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (!panelOpen && started && !e.repeat) {
    if (k === 'e') { doAction(); return; }
    if (k === ' ') { e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); jump(); return; }
    if (k === 'f') { dash(); return; }
    if (k === 'q') { toss(); return; }
    if (k === 'm') { openPanel('map'); return; }
    if (k === 'enter' && document.activeElement === document.body) { $('chat').classList.add('open'); $('chatInput').focus(); e.preventDefault(); return; }
  } else if (panelOpen === 'map' && k === 'm') { closePanel(); return; }
  keys.add(k);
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

function goTo(x, y, then) { me.tx = x; me.ty = y; me.arrive = then || null; }
cv.addEventListener('pointerdown', e => {
  if (!started) return;
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const w = toWorld(e.clientX, e.clientY);
  let best = null, bd = 38;
  for (const a of animals.values()) { const d = dist(a.dx, a.dy - (P.SPECIES[P.BREEDS[a.b].species].flies ? 40 : 18), w.x, w.y); if (d < bd) { bd = d; best = a; } }
  if (best) { if (dist(best.dx, best.dy, me.x, me.y) <= reach()) tryCatch(best); else goTo(best.dx, best.dy); return; }
  for (const b of balloons) if (dist(b.x, b.y - b.h, w.x, w.y) < 34) { goTo(b.x, b.y, jump); return; }
  if (giftReady() && dist(GIFT.x, GIFT.y - 20, w.x, w.y) < 46) { if (dist(GIFT.x, GIFT.y, me.x, me.y) < 90) openDaily(); else goTo(GIFT.x, GIFT.y + 26, openDaily); return; }
  for (const p of poops.values()) if (dist(p.x, p.y, w.x, w.y) < 26) { goTo(p.x, p.y); return; }
  for (const n of npcs) if (dist(n.x, n.y - 34, w.x, w.y) < 38) { if (dist(n.x, n.y, me.x, me.y) < 120) talkNpc(n); else goTo(n.x, n.y + 30, () => talkNpc(n)); return; }
  for (const s of P.STOPS) if (dist(s.x, s.y - 50, w.x, w.y) < 36) { if (dist(s.x, s.y, me.x, me.y) < 90) openPanel('map'); else goTo(s.x, s.y + 18, () => openPanel('map')); return; }
  for (const t of P.TREES) if (t.fruit && dist(t.x, t.y - (t.kind === 'berry' ? 14 : 54), w.x, w.y) < 42) { if (dist(t.x, t.y, me.x, me.y) < 90) pick(t); else goTo(t.x, t.y + 26, () => pick(t)); return; }
  for (const b of P.BUILDINGS) if (b.door && w.x > b.x && w.x < b.x + b.w && w.y > b.y && w.y < b.y + b.h) { goTo(b.x + b.w / 2, b.y + b.h + 24, () => openPanel(b.type)); return; }
  goTo(w.x, w.y); FX.ring(w.x, w.y, 18, '#fff');
});

$('actionBtn').addEventListener('click', () => doAction());
for (const [id, fn] of [['jumpBtn', () => jump()], ['dashBtn', () => dash()], ['treatBtn', () => toss()]]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); if (started && !panelOpen) fn(); });

function nearestAnimal(r) {
  let best = null, bd = r || reach();
  for (const a of animals.values()) { const d = dist(a.dx, a.dy, me.x, me.y); if (d < bd) { bd = d; best = a; } }
  return best;
}
const nearTree = () => P.TREES.find(t => t.fruit && treeReady(t) && dist(t.x, t.y, me.x, me.y) < 80);
const nearDoor = () => P.BUILDINGS.find(b => b.door && dist(b.x + b.w / 2, b.y + b.h + 10, me.x, me.y) < 60);
const nearNpc = r => npcs.filter(n => dist(n.x, n.y, me.x, me.y) < (r || 74)).sort((a, b) => dist(a.x, a.y, me.x, me.y) - dist(b.x, b.y, me.x, me.y))[0];
const nearStop = () => P.STOPS.find(s => dist(s.x, s.y, me.x, me.y) < 56);
const wantsTalk = n => (S.req ? S.req.kid === n.i : !!n.offer);
function context() {
  if (giftReady() && dist(GIFT.x, GIFT.y, me.x, me.y) < 84) return ['Open', '🎁', openDaily];
  const n = nearNpc(90); if (n && wantsTalk(n)) return ['Talk', '💬', () => talkNpc(n)];
  const d = nearDoor(); if (d) return ['Enter', '🚪', () => openPanel(d.type)];
  const t = nearTree(); if (t) return ['Pick', { apple: '🍎', orange: '🍊', coconut: '🥥', berry: '🫐' }[t.fruit], () => pick(t)];
  const s = nearStop(); if (s) return ['Bus', '🚌', () => openPanel('map')];
  const a = nearestAnimal(); if (a) return ['Catch', '', () => tryCatch(a)];
  if (n && dist(n.x, n.y, me.x, me.y) < 74) return ['Talk', '💬', () => talkNpc(n)];
  return ['Catch', '', () => { me.swing = 0.4; toast('Get close to a pet and your net catches it!'); }];
}
function doAction() { if (started) context()[2](); }

// ---------- jumping, dashing and treats ----------
function jump(power) {
  if (me.z > 0) return;
  me.vz = power || 345 * (S.perms.springs ? 1.32 : 1) * (perk === 'rabbit' ? 1.15 : 1); me.z = 0.1; me.sq = 1.22; me.spin = 0; FX.dust(me.x, me.y, 5); SND.play('jump');
}
function dash() {
  if (me.dashCd > 0) return;
  me.dash = 0.3; me.dashMax = me.dashCd = perk === 'fox' ? 1.1 : 2.2; me.sq = 0.84; SND.play('dash'); FX.dust(me.x, me.y, 8); quest('dash', 1);
}
let tossCd = 0;
function toss() {
  if (tossCd > 0) return;
  if (!connected) { toast('Not connected yet.'); return; }
  if (S.inv.treats < 1) { SND.play('sad'); toast('No treats left. Buy some at the Pet Shop, or find presents!'); return; }
  const a = nearestAnimal(430); let dx = me.dx, dy = me.dy, r = 120;
  if (a) { const d = dist(a.dx, a.dy, me.x, me.y) || 1; dx = (a.dx - me.x) / d; dy = (a.dy - me.y) / d; r = clamp(d * 0.55, 46, 170); }
  S.inv.treats--; tossCd = 1.4; me.swing = 0.3; SND.play('toss'); tosses.push({ x0: me.x, y0: me.y - 30, x1: clamp(me.x + dx * r, 20, P.W - 20), y1: clamp(me.y + dy * r, 20, P.H - 20), t: 0 }); quest('lure', 1); hud();
}

// ---------- neighbor kids ----------
const KID_ASKS = ['dog', 'cat', 'rabbit', 'guineapig', 'hamster', 'turtle', 'bird', 'ferret'];
const spName = sp => P.SPECIES[sp].name.toLowerCase();
function talkNpc(n) {
  n.wait = 4; n.tx = n.x; n.ty = n.y; n.dir = me.x > n.x ? 1 : -1; n.wave = 1.2; SND.play('pick');
  const say = t => { n.bubble = t; n.bubbleT = 5; };
  if (S.req && S.req.kid === n.i) {
    if (S.req.st === 'find') { say(`Any luck finding my ${spName(S.req.sp)}? Any ${spName(S.req.sp)} you catch could be it!`); return; }
    const pay = 40 + level() * 8; say(`My ${spName(S.req.sp)}! Thank you so much, you are the best!`);
    FX.confetti(n.x, n.y - 60, 40); FX.hearts(n.x, n.y - 70, 8); FX.word('Thank you!', n.x, n.y - 130, '#ff8fc0', 1.15); SND.play('quest');
    S.req = null; S.stats.helped++; addMoney(pay, { x: n.x, y: n.y - 30 }); addXP(30); S.inv.treats += 1; toast(`You helped ${n.name}! +$${pay}, 30 XP and a treat.`); quest('help', 1); offerIn = 25; hud(); save(); return;
  }
  if (!S.req && n.offer) {
    S.req = { kid: n.i, sp: n.offer, st: 'find' }; for (const k of npcs) k.offer = null;
    say(`Oh no, my ${spName(S.req.sp)} ran away! Can you find it for me?`); toast(`${n.name} lost a ${spName(S.req.sp)}. Catch one and bring it back!`); SND.play('quest'); hud(); save(); return;
  }
  say(rnd(S.weather !== 'sunny' && Math.random() < 0.4 ? KID_WEATHER[S.weather] : KID_LINES));
}
let offerIn = 6;
function updateOffers(dt) {
  if (S.req || npcs.some(n => n.offer) || (offerIn -= dt) > 0) return;
  const c = npcs.slice().sort((a, b) => dist(a.x, a.y, me.x, me.y) - dist(b.x, b.y, me.x, me.y)); rnd(c.slice(0, 3)).offer = rnd(KID_ASKS);
}

// ================= Fruit =================
const treeReady = t => Date.now() >= (S.trees[t.id] || 0);
function pick(t) {
  if (!treeReady(t)) { toast('Nothing to pick yet. It grows back in a minute.'); return; }
  const n = perk === 'hedgehog' ? 2 : 1, name = P.FRUIT[t.fruit].name;
  S.trees[t.id] = Date.now() + 60000; S.fruit[t.fruit] += n; S.stats.picked += n; t.shake = 1;
  addXP(1); quest('fruit', n); SND.play('pick'); FX.burst('petal', t.x, t.y - (t.kind === 'berry' ? 16 : 60), 8, { col: '#6fdc7a', speed: 90, r: 5, g: 120 });
  FX.float(t.x, t.y - 70, `+${n} ${name}${n > 1 ? (name === 'berry' ? '' : 's') : ''}`, '#9be07a');
}

// ================= Daily present =================
const GIFT = { x: 320, y: 1296 };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
let dayNow = today(); setInterval(() => (dayNow = today()), 30000);
const giftReady = () => S.daily.day !== dayNow;
function openDaily() {
  if (!giftReady() || dist(GIFT.x, GIFT.y, me.x, me.y) > 130) return;
  const n = S.daily.n % 7; S.daily = { day: dayNow, n: S.daily.n + 1 }; let text = '', cash = 0;
  const hat = ['party', 'flower', 'catears', 'bunny', 'santa', 'cowboy'].find(h => !S.hats.includes(h));
  if (n === 0) { cash = 25; S.inv.treats += 3; text = '3 treats and $25'; } else if (n === 1) { S.inv.meals += 5; S.inv.washes += 5; text = '5 meals and 5 baths'; } else if (n === 2) { cash = 75; text = '$75'; }
  else if (n === 3) { S.inv.treats += 5; S.inv.collars++; text = '5 treats and a sparkly collar'; } else if (n === 4) { cash = 125; text = '$125'; }
  else if (n === 5 && hat) { S.hats.push(hat); S.look.hat = hat; sendLook(); text = `a ${P.HATS.find(h => h.id === hat).name.toLowerCase()}`; } else { cash = 250; S.inv.treats += 10; text = '10 treats and $250'; }
  FX.confetti(GIFT.x, GIFT.y - 30, 60); FX.burst('star', GIFT.x, GIFT.y - 30, 14, { col: FX.CONFETTI, speed: 190 }); SND.play('level'); splash('Daily present!', `You got ${text}. Come back tomorrow for another one.`, '🎁');
  if (cash) addMoney(cash, { x: GIFT.x, y: GIFT.y - 20 }); hud(); save();
}

// ================= Speech for roaming animals =================
let chatterIn = 2;
function animalChatter(dt) {
  if ((chatterIn -= dt) > 0) return;
  chatterIn = 2.5 + Math.random() * 3;
  const vis = [...animals.values()].filter(a => Math.abs(a.dx - me.x) < VW / ZOOM / 2 && Math.abs(a.dy - me.y) < VH / ZOOM / 2);
  if (!vis.length) return;
  const a = rnd(vis), spk = P.BREEDS[a.b].species, sp = P.SPECIES[spk];
  let line = Math.random() < 0.35 ? rnd(P.WEATHER_LINES[S.weather]) : rnd(sp.roam);
  if (P.isNight(gameTime()) && Math.random() < 0.3) line = rnd(['It is so dark out here.', 'I see the moon!', 'Shh, everyone is sleeping.']);
  a.bubble = Math.random() < 0.4 ? `${sp.sound} ${line}` : line; a.bubbleT = 3.5;
  if (Math.random() < 0.35 && dist(a.dx, a.dy, me.x, me.y) < 260) SND.voice(spk);
}

// ================= Goals =================
const QUESTS = [
  { id: 'catch', text: 'Catch 3 pets', n: 3, reward: 25 }, { id: 'balloon', text: 'Jump up and pop 2 balloons', n: 2, reward: 25 },
  { id: 'care', text: 'Take care of your pets 3 times', n: 3, reward: 25 }, { id: 'buddy', text: 'Pick a buddy pet to follow you', n: 1, reward: 40 },
  { id: 'lure', text: 'Toss 2 treats to call pets', n: 2, reward: 25 }, { id: 'fruit', text: 'Pick 4 fruit', n: 4, reward: 20 },
  { id: 'bounce', text: 'Bounce on a trampoline 3 times', n: 3, reward: 30 }, { id: 'beach', text: 'Visit the beach', n: 1, reward: 40 },
  { id: 'race', text: 'Enter a pet race', n: 1, reward: 50 }, { id: 'streak', text: 'Catch 4 pets in a row', n: 4, reward: 40 },
  { id: 'help', text: 'Help a kid find a lost pet', n: 1, reward: 60 }, { id: 'woods', text: 'Explore the woods', n: 1, reward: 40 },
  { id: 'album', text: 'Discover 10 kinds of pets', n: 10, reward: 100 }, { id: 'scoop', text: 'Scoop 3 poops', n: 3, reward: 25 },
  { id: 'gift', text: 'Open 3 presents', n: 3, reward: 50 }, { id: 'catch', text: 'Catch 12 pets', n: 12, reward: 90 },
  { id: 'balloon', text: 'Pop 6 balloons', n: 6, reward: 50 }, { id: 'care', text: 'Take care of your pets 8 times', n: 8, reward: 60 },
  { id: 'racewin', text: 'Win a pet race', n: 1, reward: 120 }, { id: 'album', text: 'Discover 20 kinds of pets', n: 20, reward: 250 },
  { id: 'streak', text: 'Catch 8 pets in a row', n: 8, reward: 120 }, { id: 'help', text: 'Help 3 kids find lost pets', n: 3, reward: 150 },
  { id: 'fruit', text: 'Pick 12 fruit', n: 12, reward: 60 }, { id: 'album', text: 'Discover 34 kinds of pets', n: 34, reward: 600 },
];
const curQuest = () => QUESTS[S.quest.i % QUESTS.length];
const questPay = q => q.reward * (1 + Math.floor(S.quest.i / QUESTS.length));
// album and buddy goals can already be done when their turn comes: move on to the next one
function skipDone() { for (let k = 0; k < QUESTS.length; k++) { const q = curQuest(); if ((q.id === 'album' && albumCount() >= q.n) || (q.id === 'buddy' && buddyPet())) S.quest = { i: S.quest.i + 1, p: 0 }; else return; } }
function quest(kind, add, setTo) {
  const q = curQuest();
  if (q.id !== kind) return;
  S.quest.p = setTo != null ? Math.max(S.quest.p, setTo) : S.quest.p + add;
  if (S.quest.p >= q.n) {
    const pay = questPay(q); S.quest = { i: S.quest.i + 1, p: 0 }; skipDone();
    addMoney(pay, { x: me.x, y: me.y - 60 }); addXP(15); SND.play('quest'); FX.confetti(me.x, me.y - 70, 26);
    setTimeout(() => toast(`Goal done: ${q.text}! +$${pay} and 15 XP`), 1200);
    $('quest').classList.add('done'); setTimeout(() => $('quest').classList.remove('done'), 1500);
  }
  hud();
}

// ================= Update =================
let started = false, posTimer = 0, careTimer = 0, zone = 'town', zoneAt = {}, finds = 9, buddyT = 0, stepT = 0, posKey = '', posAge = 0;
// A buddy pet trots along behind its owner.
function follow(o, x, y, dir, b, dt, t) {
  let f = o.follow; if (!(b >= 0) || !P.BREEDS[b]) { o.follow = null; return; }
  if (!f || f.b !== b || dist(f.x, f.y, x, y) > 420) f = o.follow = { b, x: x - dir * 40, y: y + 4, d: dir > 0 ? 1 : -1, mv: false, z: 0, vz: 0, sq: 1 };
  const tx = x - (dir > 0 ? 44 : -44), ty = y + 7, d = dist(tx, ty, f.x, f.y), away = dist(x, y, f.x, f.y);
  f.mv = f.mv ? d > 7 : d > 26 && away > 40;
  if (f.mv) { const v = Math.min(d, Math.max(110, d * 3.6) * dt); f.x += (tx - f.x) / d * v; f.y += (ty - f.y) / d * v; f.d = tx > f.x ? 1 : -1; } else if (Math.abs(x - f.x) > 10) f.d = x > f.x ? 1 : -1;
  if (o.z > 24 && f.z <= 0) f.vz = 250; // hop along when their kid jumps
  if (f.vz || f.z > 0) { f.vz -= 1000 * dt; f.z += f.vz * dt; if (f.z <= 0) { f.z = 0; f.vz = 0; f.sq = 0.8; } }
  f.sq += (1 - f.sq) * Math.min(1, dt * 10);
}
function weatherSpeed() {
  const s = P.WEATHER[S.weather].speed;
  if (s < 1 && ((perk === 'frog' && S.weather !== 'snow') || (perk === 'penguin' && S.weather === 'snow'))) return 1;
  return s;
}
function update(dt, t) {
  // movement
  let vx = 0, vy = 0;
  if (!panelOpen) {
    if (keys.has('w') || keys.has('arrowup')) vy -= 1;
    if (keys.has('s') || keys.has('arrowdown')) vy += 1;
    if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
    if (keys.has('d') || keys.has('arrowright')) vx += 1;
    if (keys.has('shift') && (vx || vy)) dash();
    if (joy.on) { vx = joy.x; vy = joy.y; }
  }
  if (vx || vy) { me.tx = null; me.arrive = null; }
  else if (me.tx != null) {
    const dx = me.tx - me.x, dy = me.ty - me.y, d = Math.hypot(dx, dy);
    if (d < 8) { me.tx = null; const then = me.arrive; me.arrive = null; if (then) then(); }
    else { vx = dx / d; vy = dy / d; }
  }
  const l = Math.hypot(vx, vy);
  if (l > 1) { vx /= l; vy /= l; }
  if (l > 0.15) { me.dx = vx / Math.hypot(vx, vy); me.dy = vy / Math.hypot(vx, vy); }
  me.rolling = !!S.perms.board && P.onStreet(me.x, me.y);
  let speed = 190 * (S.perms.sneakers ? 1.25 : 1) * weatherSpeed() * (perk === 'rabbit' ? 1.08 : 1) * (me.rolling ? 1.35 : 1);
  if (me.dash > 0) { me.dash -= dt; speed *= 2.5; if (l <= 0.1) { vx = me.dx; vy = me.dy; } if ((me.ghostT = (me.ghostT || 0) - dt) <= 0) { me.ghostT = 0.045; ghosts.push({ x: me.x, y: me.y, z: me.z, dir: me.dir, walk: me.walk, t: 0.26 }); FX.dust(me.x, me.y, 1); } }
  if (me.dashCd > 0) me.dashCd -= dt; if (tossCd > 0) tossCd -= dt;
  me.moving = l > 0.1 || me.dash > 0;
  if (me.moving) {
    // jump over a fence; if you land on top of one you can always walk off it
    const air = me.z > 8 || P.blocked(me.x, me.y, 14), stuck = P.blocked(me.x, me.y, 14, false, true), n = Math.ceil(speed * dt / 10), sx = vx * speed * dt / n, sy = vy * speed * dt / n;
    for (let i = 0; i < n; i++) {
      if (stuck || !P.blocked(me.x + sx, me.y, 14, false, air)) me.x += sx; else if (me.tx != null && Math.abs(vy) < 0.2) me.tx = null;
      if (stuck || !P.blocked(me.x, me.y + sy, 14, false, air)) me.y += sy; else if (me.tx != null && Math.abs(vx) < 0.2) me.tx = null;
    }
    me.x = clamp(me.x, 14, P.W - 14); me.y = clamp(me.y, 14, P.H - 14);
    const side = Math.abs(vx) > 0.1 ? (vx > 0 ? 1 : -1) : me.dir < 0 ? -1 : 1;
    me.dir = vy < -0.75 && Math.abs(vx) < 0.6 ? side * 2 : side;
    me.walk += dt * (me.rolling ? 5 : 10) * Math.min(1.7, speed / 185);
    // little footsteps: puddle splashes, dust, and prints in snow and sand
    if (me.z <= 0 && (stepT -= dt * speed / 185) <= 0) {
      stepT = 0.23; me.foot = -(me.foot || 1); const wet = wetness > 0.35 && puddleAt(me.x, me.y);
      if (wet) { FX.splash(me.x, me.y, 7); SND.play('splash'); }
      else if (S.weather === 'snow') FX.add('print', me.x + me.foot * 4, me.y + 1, { life: 5, col: '#7fa3d8' });
      else if (zone === 'beach' && me.x > P.BOARD_X + P.BOARD_W) FX.add('print', me.x + me.foot * 4, me.y + 1, { life: 4, col: '#b07a35' });
      else if (Math.random() < 0.5) FX.dust(me.x - me.dx * 8, me.y, 1);
    }
  }
  // jumping and bouncing
  const boing = me.z < 14 && me.vz <= 0 && P.BOUNCERS.find(b => dist(b.x, b.y, me.x, me.y) < 32);
  if (boing) { me.z = 0; me.vz = 0; jump(620); me.spinning = 1; boing.sq = 1; me.sq = 1.32; SND.play('boing'); FX.word('Boing!', me.x, me.y - 60, '#5ab8ff'); quest('bounce', 1); }
  if (me.z > 0) {
    me.vz -= 1100 * dt; me.z += me.vz * dt; if (me.spinning) me.spin += dt * 6.8;
    if (me.z <= 0) { me.z = 0; me.vz = 0; me.spin = 0; me.spinning = 0; me.sq = 0.76; FX.dust(me.x, me.y, 6); SND.play('land'); if (wetness > 0.35 && puddleAt(me.x, me.y)) { FX.splash(me.x, me.y, 14); SND.play('splash'); } }
  }
  me.sq += (1 - me.sq) * Math.min(1, dt * 10);
  for (const b of P.BOUNCERS) if (b.sq > 0.01) b.sq *= 1 - Math.min(1, dt * 5);
  for (let i = ghosts.length - 1; i >= 0; i--) if ((ghosts[i].t -= dt) <= 0) ghosts.splice(i, 1);
  follow(me, me.x, me.y, me.dir, buddyPet() ? buddyPet().b : -1, dt, t);

  // catch automatically when a pet is in reach of your net
  if (me.swing > 0) me.swing -= dt;
  for (const a of animals.values()) if (dist(a.dx, a.dy, me.x, me.y) <= reach()) tryCatch(a);
  if ((posTimer -= dt) <= 0) {
    posTimer = 0.1; const m = { t: 'pos', x: Math.round(me.x), y: Math.round(me.y), dir: me.dir, z: Math.round(me.z) }, k = m.x + ',' + m.y + ',' + m.dir + ',' + m.z;
    if (k !== posKey || ++posAge > 9) { posKey = k; posAge = 0; send(m); }
  }

  // things you collect by walking over them
  for (const p of poops.values()) if (!p.asked && dist(p.x, p.y, me.x, me.y) < 28) { p.asked = true; send({ t: 'scoop', id: p.id }); setTimeout(() => (p.asked = false), 1500); }
  for (const g of gifts.values()) { if (g.fall > 0) g.fall -= dt; else if (!g.asked && dist(g.x, g.y, me.x, me.y) < 40) { g.asked = true; send({ t: 'gift', id: g.id }); setTimeout(() => (g.asked = false), 1000); } }
  updateBalloons(dt, t);
  for (let i = tosses.length - 1; i >= 0; i--) { const q = tosses[i]; if ((q.t += dt / 0.5) >= 1) { tosses.splice(i, 1); send({ t: 'lure', x: Math.round(q.x1), y: Math.round(q.y1) }); FX.dust(q.x1, q.y1, 3); } }
  for (let i = lures.length - 1; i >= 0; i--) { const u = lures[i]; u.t -= dt; if (Math.random() < dt * 3) FX.add('heart', u.x + (Math.random() - 0.5) * 40, u.y - 14, { vy: -50, life: 1, r: 4.5, col: '#ff8fb0', rot: 0 }); if (u.t <= 0) lures.splice(i, 1); }
  for (let i = flyers.length - 1; i >= 0; i--) if ((flyers[i].t += dt / 0.5) >= 1) { flyers.splice(i, 1); FX.hearts(me.x, me.y - 50, 4); me.sq = 0.86; }

  // smooth other things toward their network positions
  const k = 1 - Math.exp(-dt * 12);
  for (const a of animals.values()) {
    a.dx += (a.x - a.dx) * k; a.dy += (a.y - a.dy) * k; if (a.bubbleT > 0) a.bubbleT -= dt; if (a.movT > 0) a.movT -= dt; a.moving = a.movT > 0 || dist(a.x, a.y, a.dx, a.dy) > 2.5; if (a.born < 1) a.born = Math.min(1, a.born + dt * 3);
    a.t += dt * (a.moving ? 0.9 : 1); if (a.gold && Math.random() < dt * 5) FX.add('spark', a.dx + (Math.random() - 0.5) * 50, a.dy - Math.random() * 50, { r: 7, col: '#fff1a0', life: 0.6 });
  }
  for (const o of others.values()) {
    o.dx += (o.x - o.dx) * k; o.dy += (o.y - o.dy) * k; o.dz += (o.z - o.dz) * k; if (o.movT > 0) o.movT -= dt; o.moving = o.movT > 0;
    if (o.moving) o.walk += dt * 10; follow(o, o.dx, o.dy, o.dir, o.look.buddy, dt, t);
    if (o.bubbleT > 0) o.bubbleT -= dt; if (o.emoteT > 0) o.emoteT -= dt; if (o.swing > 0) o.swing -= dt;
  }
  if (me.bubbleT > 0) me.bubbleT -= dt; if (me.emoteT > 0) me.emoteT -= dt;

  // neighbor kids wander
  updateOffers(dt);
  for (const n of npcs) {
    follow(n, n.x, n.y, n.dir, n.look.buddy, dt, t);
    if (n.bubbleT > 0) n.bubbleT -= dt; if (n.wave > 0) n.wave -= dt;
    if (n.vz || n.z > 0) { n.vz -= 1000 * dt; n.z += n.vz * dt; if (n.z <= 0) { n.z = 0; n.vz = 0; } }
    if ((n.talkIn -= dt) <= 0) { n.talkIn = 15 + Math.random() * 25; if (dist(n.x, n.y, me.x, me.y) < 500 && !wantsTalk(n)) { n.bubble = rnd(Math.random() < 0.3 ? KID_WEATHER[S.weather] : KID_LINES); n.bubbleT = 4; if (Math.random() < 0.5) n.vz = 280; } }
    if (wantsTalk(n)) { n.wait = 1; n.dir = me.x > n.x ? 1 : -1; if (Math.random() < dt * 0.7 && n.z <= 0) n.vz = 230; } // stand still and hop to get your attention
    if (n.wait > 0) { n.wait -= dt; continue; }
    const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
    if (d < 5) { n.wait = 1 + Math.random() * 4; const a = Math.random() * 6.28; n.tx = n.x + Math.cos(a) * 200; n.ty = n.y + Math.sin(a) * 200; continue; }
    const nx = n.x + dx / d * 80 * dt, ny = n.y + dy / d * 80 * dt;
    if (P.blocked(nx, ny, 16)) { n.tx = n.x; n.ty = n.y; continue; }
    n.x = nx; n.y = ny; n.dir = (dx > 0 ? 1 : -1) * (dy < -Math.abs(dx) * 1.4 ? 2 : 1); n.walk += dt * 9;
  }
  animalChatter(dt);

  // new places say hello
  const z = P.zoneOf(me.x, me.y);
  if (z !== zone) { zone = z; if (t - (zoneAt[z] || -99) > (z === 'town' ? 90 : 30)) splash(P.ZONES[z].name); zoneAt[z] = t; if (z === 'beach' || z === 'woods') quest(z, 1); }

  // treasure-hunting buddies dig up coins, and every buddy loves a walk
  if (me.moving && buddyPet()) {
    if ((perk === 'ferret' || perk === 'crab') && (finds -= dt) <= 0) { finds = 11 + Math.random() * 9; const n = 2 + Math.floor(Math.random() * 5) + level(); FX.word(`Found $${n}!`, me.follow ? me.follow.x : me.x, me.y - 60, '#ffc21f', 0.8); addMoney(n, me.follow || me); }
    if ((buddyT += dt) > 12) { buddyT = 0; const p = buddyPet(), h = hearts(p); p.love = Math.min(100, p.love + 1); if (hearts(p) > h) loveUp(p); }
  }

  // pets at home slowly get hungry and earn money every few seconds
  if ((careTimer -= dt) <= 0) {
    careTimer = 10; const q = perk === 'axolotl' ? 0.5 : 1;
    for (const p of S.pets) { p.hunger = Math.max(0, p.hunger - 0.5 * q); p.clean = Math.max(0, p.clean - 0.35 * q); p.fun = Math.max(0, p.fun - 0.5 * q); joCheck(p, false); }
    const earn = totalRate() * 10 / 3600;
    if (earn > 0) addMoney(earn);
    if (panelOpen === 'home') refreshNeeds();
  }
  const left = streak ? streakTime() - (performance.now() / 1000 - lastCatch) : 0;
  if (streak && left <= 0) { streak = 0; hud(); }
  if (streak > 1) $('streakBar').style.transform = `scaleX(${clamp(left / streakTime(), 0, 1)})`;

  // buttons
  const [lab, ico] = context(), al = $('actionLabel'), ab = $('actionBtn');
  if (al.textContent !== lab) { al.textContent = lab; ab.classList.toggle('alt', !!ico); $('actionIco').textContent = ico; }
  if (me.moving && !hintGone) { movedFor += dt; if (movedFor > 9) { hintGone = true; $('hint').classList.add('gone'); } }
  ab.classList.toggle('dim', lab === 'Catch' && !nearestAnimal());
  $('dashBtn').style.setProperty('--cd', me.dashCd > 0 ? (me.dashCd / (me.dashMax || 1)).toFixed(2) : 0); $('treatBtn').classList.toggle('dim', S.inv.treats < 1);
  updateWeather(dt, t);
}
const ghosts = [];
const loveUp = p => { SND.voice(P.BREEDS[p.b].species); toast(`${p.name} loves you more! ${hearts(p)} heart${hearts(p) > 1 ? 's' : ''}: earns ${hearts(p) * 6}% extra.`); if (me.follow) FX.hearts(me.follow.x, me.follow.y - 40, 8); };

// ---------- balloons to pop ----------
const BAL = ['#ff5a6a', '#ffd23f', '#5ab8ff', '#6fdc7a', '#a97cff', '#ff8fc0'];
let balloonIn = 0;
function updateBalloons(dt, t) {
  for (let i = balloons.length - 1; i >= 0; i--) {
    const b = balloons[i]; b.x += Math.sin(t * 0.7 + b.p) * 9 * dt + (S.weather === 'wind' ? 16 * dt : 0); b.life -= dt; b.age = Math.min(1, b.age + dt * 1.4);
    if (b.life < 0) b.h += 60 * dt;
    if (b.life < -6 || dist(b.x, b.y, me.x, me.y) > 1500) { balloons.splice(i, 1); continue; }
    if (me.z > 26 && me.z < b.h + 10 && Math.abs(b.x - me.x) < 42 && Math.abs(b.y - me.y) < 40 && me.z + 104 > b.h - 24) {
      balloons.splice(i, 1); S.stats.balloons++; quest('balloon', 1); SND.play('pop'); const by = b.y - b.h;
      FX.burst('confetti', b.x, by, 16, { col: [b.col, '#fff', '#ffd23f'], speed: 220, g: 380 }); FX.ring(b.x, by, 40, b.col); FX.word('Pop!', b.x, by - 20, b.col, 0.9);
      const n = Math.round((b.gold ? 30 : 4 + Math.random() * 4) * (1 + 0.04 * (level() - 1))) * (perk === 'redpanda' ? 2 : 1); addMoney(n, { x: b.x, y: by }); addXP(3); FX.float(b.x, by + 26, `+$${n}`);
      if (Math.random() < 0.18) { S.inv.treats++; hud(); FX.float(b.x, by + 50, '+1 treat', '#ffb27a'); }
    }
  }
  if ((balloonIn -= dt) > 0 || balloons.length >= 9) return;
  balloonIn = 2.2;
  for (let i = 0; i < 12; i++) {
    const a = Math.random() * 6.28, r = balloons.length < 3 ? 160 + Math.random() * 330 : 420 + Math.random() * 520, x = me.x + Math.cos(a) * r, y = me.y + Math.sin(a) * r;
    if (P.blocked(x, y, 30) || P.TREES.some(q => dist(q.x, q.y, x, y) < 60) || balloons.some(q => dist(q.x, q.y, x, y) < 130)) continue;
    const gold = Math.random() < 0.07; balloons.push({ x, y, h: 138, col: gold ? '#ffc21f' : rnd(BAL), gold, p: Math.random() * 6, life: 70 + Math.random() * 40, age: 0 }); break;
  }
}

// ================= Drawing helpers =================
const label = (text, x, y, strong) => {
  ctx.font = `700 ${strong ? 17 : 14}px Fredoka, sans-serif`; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + (strong ? 26 : 18), h = strong ? 28 : 22;
  A.RR(ctx, x - w / 2, y - h + 4, w, h, h / 2, strong ? '#ff7a59' : '#fff7e8', 2.4);
  ctx.fillStyle = strong ? '#fff' : A.OUT; ctx.fillText(text, x, y - (strong ? 5 : 3));
};
const chunkScale = () => DPR * ZOOM;
const chunkOK = (ix, iy) => ix >= -1 && iy >= -1 && ix * A.CH < P.W + 90 && iy * A.CH < P.H + 90;
const view = { k: 1, tx: 0, ty: 0 };
function setView() { ctx.setTransform(view.k, 0, 0, view.k, view.tx, view.ty); }
function drawGround(x0, y0, x1, y1) {
  const snow = S.weather === 'snow', CH = A.CH, sc = chunkScale(), px = Math.round(CH * sc); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let ix = Math.floor(x0 / CH); ix * CH < x1; ix++) for (let iy = Math.floor(y0 / CH); iy * CH < y1; iy++) if (chunkOK(ix, iy)) ctx.drawImage(A.groundChunk(ix, iy, snow, sc), view.tx + ix * px, view.ty + iy * px);
  setView();
}
// paint one chunk just outside the screen now and then, so walking never stutters
function prefetch(x0, y0, x1, y1) {
  const snow = S.weather === 'snow', CH = A.CH, sc = chunkScale(), m = 300;
  for (let ix = Math.floor((x0 - m) / CH); ix * CH < x1 + m; ix++) for (let iy = Math.floor((y0 - m) / CH); iy * CH < y1 + m; iy++) if (chunkOK(ix, iy) && !A.hasChunk(ix, iy, snow, sc)) { A.groundChunk(ix, iy, snow, sc); return; }
}

function drawBuilding(b, t, n) {
  const { x, y, w, h } = b, s = A.drawBuildingSprite(ctx, b);
  if (b.type === 'pond') {
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const r = ((t * 12 + i * 14) % 40); ctx.globalAlpha = 1 - r / 40; ctx.beginPath(); ctx.ellipse(x + w * (0.35 + i * 0.15), y + h * 0.55, r, r * 0.45, 0, 0, 6.283); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // a duck family swims in circles
    const at = q => [x + w / 2 + Math.cos(q) * 82, y + h / 2 + Math.sin(q) * 34, -Math.sin(q) > 0 ? 1 : -1];
    [0, 1, 2, 3].map(i => [...at(t * 0.3 - i * 0.36), i > 0]).concat([[...at(t * 0.3 + 3.1), false]]).sort((a, c) => a[1] - c[1]).forEach(d => A.drawDuck(ctx, d[0], d[1], d[2], t, d[3]));
    label(b.name, x + w / 2, y - 26); return;
  }
  if (n > 0.05) for (const [wx, wy, ww, wh, arch] of s.wins) {
    ctx.fillStyle = `rgba(255,216,110,${0.86 * n})`; A.RRp(ctx, x + wx, y + wy, ww, wh, arch ? Math.min(ww, wh) / 2 : 4); ctx.fill();
    ctx.fillStyle = `rgba(255,246,200,${0.6 * n})`; ctx.fillRect(x + wx + 4, y + wy + 4, ww * 0.36, wh * 0.34);
  }
  if (S.weather === 'snow' && s.roof) {
    const [rx0, rx1, ry] = s.roof;
    ctx.beginPath(); ctx.moveTo(x + rx0 - 4, y + ry + 6);
    for (let xx = rx0; xx <= rx1; xx += 14) ctx.arc(x + xx + 7, y + ry + 6, 7, Math.PI, 0, true);
    ctx.lineTo(x + rx1 + 4, y + ry - 2); ctx.lineTo(x + rx0 - 4, y + ry - 2); ctx.closePath();
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = A.OUT; ctx.stroke();
  }
  label(b.name, x + w / 2, y - (b.type === 'apt' ? 60 : 72), b.door);
  if (b.door) {
    const bob = Math.sin(t * 5) * 4, k = dist(x + w / 2, y + h + 10, me.x, me.y) < 130 ? 1.35 : 1, ax = x + w / 2, ay = y + h - 100 + bob;
    A.poly(ctx, [[ax - 11 * k, ay - 14 * k], [ax + 11 * k, ay - 14 * k], [ax, ay + 2]], '#ffd23f', 2.6);
  }
}
function drawTree(tr, t) { if (tr.shake > 0) tr.shake -= 0.02; A.drawTree(ctx, tr, t, tr.fruit ? treeReady(tr) : false, S.weather === 'snow', S.weather === 'wind' || S.weather === 'storm', tr.shake > 0 ? tr.shake : 0); }

const tagCache = new Map();
function nameTag(name, x, y, mine) {
  ctx.font = '700 13px Fredoka, sans-serif'; ctx.textAlign = 'center';
  let tw = tagCache.get(name); if (!tw) { tw = ctx.measureText(name).width + 18; if (fontsReady) tagCache.set(name, tw); }
  A.RR(ctx, x - tw / 2, y - 14, tw, 20, 10, mine ? '#ffd23f' : '#fff', 2.2);
  ctx.fillStyle = A.OUT; ctx.fillText(name, x, y + 0.6);
}
let fontsReady = false; if (document.fonts) document.fonts.ready.then(() => { fontsReady = true; portraitKey = ''; A.clearStills(); });
const headTop = look => (look.hat ? (look.hat === 'bunny' || look.hat === 'wizard' ? 128 : 116) : 102);
function drawPerson(o, x, y, look, name, mine, t) {
  const z = mine ? o.z : o.dz != null ? o.dz : o.z;
  A.drawKid(ctx, x, y, look, o.dir, o.walk, o.moving, t, { id: o.id, tool: look.tool, swing: o.swing > 0 ? o.swing / 0.4 : 0, dance: o.emote === 'dance' && o.emoteT > 0, wave: (o.emote === 'wave' && o.emoteT > 0) || o.wave > 0, mood: o.emoteT > 0 && o.emote === 'sad' ? 'sad' : undefined, z, squash: mine ? o.sq : 1, spin: mine ? o.spin : 0, board: look.board && P.onStreet(x, y) });
  nameTag(name, x, y - headTop(look) - z, mine);
}
function drawFollow(o, t, collar, gold) {
  const f = o.follow; if (!f) return; const br = P.BREEDS[f.b], fly = br.species === 'bird';
  A.drawAnimal(ctx, f.x, f.y, br, f.d, f.mv || fly, t + (o.id || 0) * 3, { scale: 1.15, collar: collar || '#ff5a8a', gold, z: f.z, squash: f.sq, mood: f.z > 4 ? 'happy' : undefined, nightEyes: false });
}

const COLLARS = ['#ff7a59', '#5a8fd6', '#5aa469', '#9c7ad8', '#e2789a'];
const petTop = br => (P.SPECIES[br.species].flies ? 88 : { unicorn: 92, capybara: 62, penguin: 66, dog: 62, fox: 60, redpanda: 60 }[br.species] || 54);
function drawPet(a, t, night) {
  const br = P.BREEDS[a.b], x = a.dx, y = a.dy, pop = a.born < 1 ? a.born * (1.25 - a.born * 0.25) : 1, eat = a.lured && !a.moving;
  if (br.legend || a.gold) { const g = 0.5 + Math.sin(t * 4) * 0.2; ctx.globalAlpha = g; A.E(ctx, x, y, 34, 12, br.legend ? '#ffc0ec' : '#ffe680', 0); ctx.globalAlpha = 1; }
  A.drawAnimal(ctx, x, y, br, a.dir || 1, a.moving, a.t, { flee: a.flee && a.moving, nightEyes: night && br.night, scale: 1.3 * pop, gold: a.gold, collar: br.zones || br.weather ? null : COLLARS[a.id % 5], mood: a.lured ? 'happy' : undefined, squash: eat ? 1 + Math.sin(t * 14) * 0.07 : 1 });
  if (br.rare && !a.gold) A.star(ctx, x - 24, y - petTop(br) + 6, 7 + Math.sin(t * 4 + a.id) * 1.6, br.legend ? '#ff8fd8' : '#ffd23f', 2, Math.sin(t * 2) * 0.3);
  if (a.flee && a.moving) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; const d = a.dir || 1; ctx.beginPath(); for (const [q, r] of [[30, 16], [34, 8], [28, 25]]) { const w = (t * 90 + q) % 9; ctx.moveTo(x - d * (q + w), y - r); ctx.lineTo(x - d * (q + 12 + w), y - r); } ctx.stroke(); }
}

function excl(x, y, text, col) {
  ctx.font = '700 19px Fredoka, sans-serif'; ctx.textAlign = 'center';
  const w = text.length < 2 ? 28 : 40;
  A.RRp(ctx, x - w / 2, y - 32, w, 28, 13); ctx.moveTo(x - 5, y - 4.5); ctx.lineTo(x, y + 4); ctx.lineTo(x + 5, y - 4.5);
  ctx.fillStyle = col || '#fffdf6'; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = A.OUT; ctx.stroke(); ctx.fillStyle = col || '#fffdf6'; ctx.fillRect(x - 4, y - 8, 8, 5);
  ctx.fillStyle = text === '!' && !col ? '#ff4d5a' : A.OUT; ctx.fillText(text, x, y - 11);
}
const wraps = new Map();
function bubble(x, y, text) {
  ctx.font = '600 14px Fredoka, sans-serif'; ctx.textAlign = 'center';
  let q = wraps.get(text);
  if (!q) {
    const lines = []; let cur = '';
    for (const w of text.split(' ')) { const n = cur ? cur + ' ' + w : w; if (ctx.measureText(n).width > 176 && cur) { lines.push(cur); cur = w; } else cur = n; }
    lines.push(cur); q = [lines, Math.max(...lines.map(l => ctx.measureText(l).width)) + 24]; if (wraps.size > 200) wraps.clear(); if (fontsReady) wraps.set(text, q);
  }
  const [lines, w] = q, h = lines.length * 17 + 12;
  A.RRp(ctx, x - w / 2, y - h - 10, w, h, 14);
  ctx.moveTo(x - 7, y - 10.5); ctx.lineTo(x, y); ctx.lineTo(x + 7, y - 10.5);
  ctx.fillStyle = '#fffdf6'; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = A.OUT; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.fillStyle = '#fffdf6'; ctx.fillRect(x - 6, y - 13.5, 12, 5);
  ctx.fillStyle = A.OUT; lines.forEach((l, i) => ctx.fillText(l, x, y - h + 7.5 + i * 17));
}
const EMOJI = { wave: '👋', heart: '❤️', laugh: '😂', wow: '😮', dance: '💃', sad: '😢', thumbs: '👍', paw: '🐾' };
function emoteBadge(x, y, o) { const k = Math.min(1, (3 - o.emoteT) * 6), bob = Math.sin(o.emoteT * 6) * 3; A.Ci(ctx, x, y - 9 + bob, 20 * k, '#fff', 2.4); ctx.font = `${24 * k}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(EMOJI[o.emote] || '', x, y + bob); }

// ---------- arrows that point the way ----------
function guides() {
  const g = [], near = f => { let b = null, bd = 1e9; for (const a of animals.values()) if (f(a)) { const d = dist(a.dx, a.dy, me.x, me.y); if (d < bd) { bd = d; b = a; } } return b && { x: b.dx, y: b.dy, a: b, d: bd }; };
  const q = curQuest();
  if (S.req && S.req.st === 'back') { const n = npcs[S.req.kid]; g.push({ x: n.x, y: n.y, col: '#ff8fc0', kid: n }); }
  else if (S.req) { const a = near(v => P.BREEDS[v.b].species === S.req.sp); if (a) g.push({ ...a, col: '#ff8fc0' }); }
  if (event && event.k !== 'gifts') g.push({ x: event.x, y: event.y, col: '#ffd23f', star: 1 }); else if (event) g.push({ x: event.x, y: event.y, col: '#ffd23f', gift: 1 });
  if (S.stats.caught < 3 && !S.req) { const a = near(() => true); if (a) g.push({ ...a, col: '#6fdc7a' }); }
  if (perk === 'dog') { const a = near(v => P.BREEDS[v.b].rare || v.gold); if (a && a.d < 1100) g.push({ ...a, col: '#b48cff' }); }
  if (q.id === 'beach') g.push({ x: 3190, y: 1300, col: '#5ab8ff', b: 'Beach Crab' }); if (q.id === 'woods') g.push({ x: 1150, y: 2330, col: '#6fdc7a', b: 'Red Fox' });
  if ((q.id === 'race' || q.id === 'racewin') && !event) { const b = P.BUILDINGS.find(v => v.type === 'race'); g.push({ x: b.x + b.w / 2, y: b.y + b.h + 20, col: '#5ab8ff', star: 1 }); }
  if (q.id === 'bounce') { const b = P.BOUNCERS.slice().sort((u, v) => dist(u.x, u.y, me.x, me.y) - dist(v.x, v.y, me.x, me.y))[0]; g.push({ x: b.x, y: b.y, col: '#5ab8ff', up: 1 }); }
  return g.slice(0, 3);
}
function drawGuides(t) {
  const used = [];
  for (const g of guides()) {
    const d = dist(g.x, g.y, me.x, me.y); if (d < 190) continue;
    let a = Math.atan2(g.y - me.y, g.x - me.x); while (used.some(u => Math.abs(Math.atan2(Math.sin(a - u), Math.cos(a - u))) < 0.36)) a += 0.38; used.push(a);
    const R = Math.min(VW, VH) / ZOOM * 0.29 + Math.sin(t * 5) * 5, x = me.x + Math.cos(a) * R, y = me.y - 40 + Math.sin(a) * R * 0.92;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); A.poly(ctx, [[14, -14], [38, 0], [14, 14]], g.col, 3); ctx.restore(); A.Ci(ctx, x, y, 22, '#fff', 3); A.Ci(ctx, x, y, 18, g.col, 0);
    const br = g.a ? P.BREEDS[g.a.b] : g.b ? P.BREEDS[breedNamed(g.b)] : null;
    if (br) A.drawAnimal(ctx, x - 2, y + 13, br, 1, false, 1, { scale: 0.62, noShadow: true, gold: g.a && g.a.gold, perched: true });
    else if (g.kid) A.pathHeart(ctx, x, y - 2, 11 + Math.sin(t * 8), '#fff'); else if (g.gift) A.drawGift(ctx, x, y + 11, t, 1, 0.62); else if (g.up) A.poly(ctx, [[0, -11], [11, 3], [5, 3], [5, 11], [-5, 11], [-5, 3], [-11, 3]], '#fff', 2.2); else A.star(ctx, x, y, 13, '#fff', 2.2, t);
  }
}

// ================= Weather =================
const WEATHERS = [['sunny', 'Sunny'], ['rain', 'Rainy'], ['wind', 'Windy'], ['snow', 'Snowy'], ['storm', 'Thunderstorm']];
let parts = [], flash = 0, boomIn = 5, bolt = null, wetness = 0, gloom = 0;
let firstTick = true, weatherLeft = 0;
function weatherChanged(w, announce) {
  S.weather = w; parts = []; hud();
  if (!announce) return;
  const extra = { rain: ' Look for frogs!', storm: ' Look for frogs!', snow: ' Look for penguins!' }[w] || '';
  toast(`The weather changed: ${P.WEATHER[w].name}! ${P.WEATHER[w].effect}${extra}`);
  const vis = [...animals.values()].filter(a => dist(a.dx, a.dy, me.x, me.y) < 500);
  if (vis.length) { const a = rnd(vis); a.bubble = rnd(P.WEATHER_LINES[w]); a.bubbleT = 3.5; }
}
$('weatherBtn').addEventListener('click', () => {
  const m = Math.ceil(weatherLeft / 60);
  toast(`${P.WEATHER[S.weather].name}: ${P.WEATHER[S.weather].effect} The weather changes by itself${weatherLeft ? ` in about ${m} minute${m > 1 ? 's' : ''}` : ''}.`);
});
const isWet = () => S.weather === 'rain' || S.weather === 'storm';
const puddles = new Map();
function puddle(ix, iy) {
  const key = ix + ',' + iy; let p = puddles.get(key); if (p !== undefined) return p; p = null;
  if (A.hash(ix * 1.7, iy * 2.3) < 0.46) { const x = (ix + 0.2 + A.hash(ix, iy + 9) * 0.6) * 230, y = (iy + 0.2 + A.hash(iy, ix + 4) * 0.6) * 230; if (x < P.BOARD_X - 30 && !P.blocked(x, y, 46) && !P.TREES.some(t => dist(t.x, t.y, x, y) < 60)) p = { x, y, r: 26 + A.hash(ix, iy) * 26, s: ix * 3.1 + iy }; }
  puddles.set(key, p); return p;
}
function puddleAt(x, y) { const ix = Math.floor(x / 230), iy = Math.floor(y / 230), p = puddle(ix, iy); return p && ((x - p.x) / p.r) ** 2 + ((y - p.y) / (p.r * 0.6)) ** 2 < 1; }
function drawPuddles(x0, y0, x1, y1, t) {
  if (wetness < 0.05 || S.weather === 'snow') return;
  for (let ix = Math.floor(x0 / 230); ix * 230 < x1; ix++) for (let iy = Math.floor(y0 / 230); iy * 230 < y1; iy++) {
    const p = puddle(ix, iy); if (!p) continue; const r = p.r * (0.5 + wetness * 0.5);
    ctx.globalAlpha = Math.min(1, wetness * 1.4); A.wobble(ctx, p.x, p.y, r, p.s, 0.55); ctx.fillStyle = '#6fbcec'; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = 'rgba(48,96,150,.55)'; ctx.stroke();
    A.wobble(ctx, p.x - r * 0.1, p.y - r * 0.08, r * 0.62, p.s, 0.5); ctx.fillStyle = '#a9ddfa'; ctx.fill();
    if (isWet()) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; for (let i = 0; i < 2; i++) { const q = (t * 1.6 + p.s + i * 0.5) % 1; ctx.globalAlpha = (1 - q) * wetness; ctx.beginPath(); ctx.ellipse(p.x + (i ? r * 0.3 : -r * 0.3), p.y + (i ? 3 : -4), 3 + q * 13, (3 + q * 13) * 0.5, 0, 0, 6.283); ctx.stroke(); } }
    ctx.globalAlpha = 1;
  }
}
function updateWeather(dt, t) {
  const w = S.weather, area = clamp(VW * VH / 900000, 0.5, 1.6), want = Math.round({ sunny: 0, rain: 130, wind: 26, snow: 120, storm: 210 }[w] * area);
  wetness = clamp(wetness + dt * (isWet() ? 0.12 : -0.03), 0, 1); gloom += ((w === 'storm' ? 1 : w === 'rain' ? 0.5 : w === 'snow' ? 0.16 : 0) - gloom) * Math.min(1, dt * 0.8); rainbowA += ((rainbow ? 1 : 0) - rainbowA) * Math.min(1, dt * 0.7);
  while (parts.length < want) parts.push({ x: Math.random() * VW, y: Math.random() * VH, s: 0.5 + Math.random(), r: Math.random() * 6 });
  if (parts.length > want) parts.length = want;
  const camX = cam.x - (cam.px == null ? cam.x : cam.px), camY = cam.y - (cam.py == null ? cam.y : cam.py); cam.px = cam.x; cam.py = cam.y; const mvx = Math.abs(camX) < 60 ? camX * ZOOM : 0, mvy = Math.abs(camY) < 60 ? camY * ZOOM : 0;
  for (const p of parts) {
    p.x -= mvx * 0.8; p.y -= mvy * 0.8;
    if (w === 'rain' || w === 'storm') { p.y += 760 * p.s * dt; p.x -= (w === 'storm' ? 240 : 90) * dt; }
    else if (w === 'snow') { p.y += 62 * p.s * dt; p.x += Math.sin(p.y / 40 + p.r) * 30 * dt; }
    else if (w === 'wind') { p.x += 400 * p.s * dt; p.y += Math.sin(p.x / 50 + p.r) * 50 * dt; p.r += dt * 6; }
    if (p.y > VH + 20) { p.y = -20; p.x = Math.random() * (VW + 100); } if (p.y < -30) p.y = VH + 10;
    if (p.x > VW + 20) { p.x = -20; p.y = Math.random() * VH; } if (p.x < -30) p.x = VW + 20;
  }
  if (isWet()) for (let i = 0; i < 2; i++) if (Math.random() < dt * 26) { const x = cam.x + Math.random() * VW / ZOOM, y = cam.y + Math.random() * VH / ZOOM; FX.add('ring', x, y, { r: 9, life: 0.3, col: 'rgba(255,255,255,.75)' }); }
  if (w === 'storm' && (boomIn -= dt) <= 0) {
    boomIn = 5 + Math.random() * 8; flash = 1; const x = VW * (0.1 + Math.random() * 0.8), pts = [[x, -10]]; for (let i = 1; i < 8; i++) pts.push([x + (Math.random() - 0.5) * 110, i * VH * 0.075]); bolt = { pts, t: 0.38 }; setTimeout(() => SND.play('thunder'), 350); if (!FX.calm) cam.shake = 5;
  }
  if (bolt && (bolt.t -= dt) <= 0) bolt = null;
  flash = Math.max(0, flash - dt * 2.5);
}
const LEAVES = ['#ffb03a', '#f0785a', '#8fdb63', '#ffd23f', '#ff8fc0'];
function drawWeather(t) {
  const w = S.weather; ctx.lineCap = 'round';
  if (rainbowA > 0.02 && !panelOpen) {
    const cx = VW * 0.5, cy = VH * 1.02, R = Math.max(VW * 0.56, VH * 0.86), b = R * 0.028; ctx.lineWidth = b;
    ['#ff5a6a', '#ff9f3a', '#ffe14a', '#6fdc7a', '#5ab8ff', '#a97cff'].forEach((c, i) => { ctx.globalAlpha = rainbowA * 0.26; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(cx, cy, R - i * b, Math.PI, 0); ctx.stroke(); }); ctx.globalAlpha = 1;
  }
  if (w === 'rain' || w === 'storm') {
    ctx.strokeStyle = 'rgba(214,236,255,.72)';
    for (const big of [0, 1]) { ctx.lineWidth = big ? 3 : 1.8; ctx.beginPath(); for (const p of parts) if ((p.s > 1) === !!big) { const l = 12 + p.s * 10; ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - (w === 'storm' ? 0.3 : 0.1) * l, p.y + l); } ctx.stroke(); }
  } else if (w === 'snow') {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(110,150,210,.5)'; ctx.lineWidth = 1.2;
    for (const p of parts) { const r = 2 + p.s * 2.4; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill(); if (p.s > 0.9) ctx.stroke(); }
  } else if (w === 'wind') {
    parts.forEach((p, i) => { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); A.E(ctx, 0, 0, 5 + p.s * 4, 3 + p.s * 1.6, LEAVES[i % 5], 1.6); ctx.restore(); });
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3.4;
    for (let i = 0; i < 6; i++) { const y = (i * 137 + t * 30) % VH, x = (i * 271 + t * 420) % (VW + 320) - 220; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + 50, y - 9, x + 90, y + 7, x + 136, y - 2); if (i % 2) ctx.arc(x + 136, y - 13, 11, Math.PI / 2, -Math.PI * 0.8, true); ctx.stroke(); }
  }
  if (bolt) { ctx.lineJoin = 'round'; for (const [lw, c] of [[15, A.OUT], [9, '#ffe14a'], [3.4, '#fff']]) { ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.globalAlpha = Math.min(1, bolt.t * 6); ctx.beginPath(); bolt.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); } ctx.globalAlpha = 1; }
  if (flash > 0 && !FX.calm) { ctx.fillStyle = `rgba(255,255,240,${flash * 0.32})`; ctx.fillRect(0, 0, VW, VH); }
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
// one soft light, stamped wherever something glows
const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(255,240,205,1)'); r.addColorStop(0.45, 'rgba(255,214,150,.6)'); r.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c; })();
const mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// Night, dusk and storm colors are multiplied over the world, and lamps push them back.
function drawNight(n, t) {
  const dusk = n > 0 && n < 1 ? Math.sin(n * Math.PI) : 0;
  let col = mixc([255, 255, 255], [108, 118, 204], n); col = mixc(col, [255, 176, 128], dusk * 0.62); col = mixc(col, [138, 152, 196], gloom * (1 - n * 0.7) * 0.72);
  if (Math.min(...col) > 250) return;
  dctx.setTransform(1, 0, 0, 1, 0, 0); dctx.globalCompositeOperation = 'source-over'; dctx.globalAlpha = 1;
  dctx.fillStyle = `rgb(${col.map(Math.round)})`; dctx.fillRect(0, 0, dark.width, dark.height);
  if (n > 0.02) {
    dctx.globalCompositeOperation = 'lighter';
    const lamp = (wx, wy, r, a) => { const sx = (wx - cam.x) * ZOOM / 2, sy = (wy - cam.y) * ZOOM / 2, R = r * ZOOM / 2; if (sx < -R || sy < -R || sx > dark.width + R || sy > dark.height + R) return; dctx.globalAlpha = n * a; dctx.drawImage(glow, sx - R, sy - R, R * 2, R * 2); };
    for (const [x, y] of P.LAMPS) lamp(x, y - 46, 190, 0.95);
    for (const b of P.BUILDINGS) if (b.type !== 'pond') lamp(b.x + b.w / 2, b.y + b.h * 0.7, Math.max(b.w, b.h) * 0.86, 0.75);
    lamp(P.CAMP.x, P.CAMP.y - 16, 300 + Math.sin(t * 11) * 10 + Math.sin(t * 17) * 8, 1);
    if (started) lamp(me.x, me.y - 34, 170, 0.62);
    for (const o of others.values()) lamp(o.dx, o.dy - 34, 130, 0.45);
    for (const b of P.BOUNCERS) if (b.k === 'shroom') lamp(b.x, b.y - 20, 90, 0.7);
    for (const a of animals.values()) if (a.gold || P.BREEDS[a.b].legend) lamp(a.dx, a.dy - 24, 130, 0.9);
  }
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(dark, 0, 0, VW, VH); ctx.globalCompositeOperation = 'source-over';
}

// ================= Render loop =================
let last = performance.now(), frameCount = 0;
function moveCamera(dt, snap) {
  const w = VW / ZOOM, h = VH / ZOOM; cam.lx += ((me.moving ? me.dx * 46 : 0) - cam.lx) * Math.min(1, dt * 2.2); cam.ly += ((me.moving ? me.dy * 34 : 0) - cam.ly) * Math.min(1, dt * 2.2);
  const edge = (v, size, view) => (view > size + 80 ? (size - view) / 2 : clamp(v, -50, size - view + 50));
  const tx = edge(me.x + cam.lx - w / 2, P.W, w), ty = edge(me.y - 30 - me.z * 0.22 + cam.ly - h / 2, P.H, h);
  if (snap || dist(tx, ty, cam.x, cam.y) > 700) { cam.x = tx; cam.y = ty; cam.px = null; } else { const k = 1 - Math.exp(-dt * 9); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; }
}
function frame(now) {
  requestAnimationFrame(frame);
  const ms = now - last, dt = Math.min(0.05, ms / 1000), t = now / 1000; last = now;
  if (window.RACE.active) { if (started) keepAlive(dt); return; } // the race draws its own screen
  if (!started) { drawStart(t); return; }
  if (!panelOpen && !document.hidden) keepSmooth(ms);
  update(dt, t); moveCamera(dt); FX.update(dt);
  const sh = cam.shake > 0.2 ? cam.shake : 0, ox = sh ? (Math.random() - 0.5) * sh : 0, oy = sh ? (Math.random() - 0.5) * sh : 0; cam.shake *= 1 - Math.min(1, dt * 7);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = S.weather === 'snow' ? '#e6f2ff' : '#6cc04a'; ctx.fillRect(0, 0, VW, VH);
  view.k = DPR * ZOOM; view.tx = Math.round((-cam.x + ox) * view.k); view.ty = Math.round((-cam.y + oy) * view.k); setView();
  const vx0 = cam.x, vy0 = cam.y, vx1 = cam.x + VW / ZOOM, vy1 = cam.y + VH / ZOOM, x0 = vx0 - 110, y0 = vy0 - 60, x1 = vx1 + 110, y1 = vy1 + 150;
  const vis = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
  drawGround(vx0, vy0, vx1, vy1); A.drawSea(ctx, vx0, vy0, vx1, vy1, t); drawPuddles(x0, y0, x1, y1, t); FX.drawGroundParts(ctx);
  for (const p of poops.values()) if (vis(p.x, p.y)) A.drawPoop(ctx, p, t);
  for (const u of lures) { A.drawTreat(ctx, u.x, u.y + 4, 1.1); }
  const gt = gameTime(), night = P.isNight(gt), n = nightAmount(gt);
  // sort everything by y so things in front draw on top
  const list = [], put = (y, f) => list.push([y, f]), trees = [], blds = [];
  for (const b of P.BUILDINGS) if (b.x + b.w > x0 && b.x < x1 && b.y + b.h > y0 && b.y - 90 < y1) { blds.push(b); put(b.type === 'pond' ? b.y : b.y + b.h, () => drawBuilding(b, t, n)); }
  for (const tr of P.TREES) if (vis(tr.x, tr.y)) { trees.push(tr); put(tr.y, () => drawTree(tr, t)); }
  for (const [lx, ly] of P.LAMPS) if (vis(lx, ly)) put(ly, () => A.stampLamp(ctx, lx, ly, n, view));
  for (const d of P.DECOR) if (vis(d.x, d.y)) put(d.y, () => A.stampDecor(ctx, d, t, S.weather === 'snow', n, view));
  for (const b of P.BOUNCERS) if (vis(b.x, b.y)) put(b.y - 14, () => A.drawBouncer(ctx, b, b.sq || 0, t));
  for (const a of animals.values()) if (vis(a.dx, a.dy)) put(a.dy, () => drawPet(a, t, night));
  for (const g of gifts.values()) if (vis(g.x, g.y)) put(g.y, () => { const f = Math.max(0, g.fall || 0); if (f > 0) A.shadow(ctx, g.x, g.y, 14, 5); A.drawGift(ctx, g.x, g.y - f * f * 420, t, g.id); });
  for (const k of npcs) { if (k.follow && vis(k.follow.x, k.follow.y)) put(k.follow.y, () => drawFollow(k, t, k.look.shirt)); if (vis(k.x, k.y)) { k.moving = k.wait <= 0; put(k.y, () => drawPerson(k, k.x, k.y, k.look, k.name, false, t)); } }
  for (const o of others.values()) { if (o.follow && vis(o.follow.x, o.follow.y)) put(o.follow.y, () => drawFollow(o, t, o.look.shirt, o.look.buddyGold)); if (vis(o.dx, o.dy)) put(o.dy, () => drawPerson(o, o.dx, o.dy, o.look, `${o.name} Lv${o.level}`, false, t)); }
  for (const b of balloons) if (vis(b.x, b.y)) put(b.y, () => { A.shadow(ctx, b.x, b.y, 10, 4); A.drawBalloon(ctx, b.x, b.y - b.h * (0.3 + b.age * 0.7) + Math.sin(t * 2 + b.p) * 4, b.col, t, 1.12); if (b.gold) A.star(ctx, b.x, b.y - b.h + Math.sin(t * 2 + b.p) * 4, 9, '#fff', 0, t); });
  if (giftReady() && vis(GIFT.x, GIFT.y)) put(GIFT.y, () => A.drawGift(ctx, GIFT.x, GIFT.y, t, 0, 1.7));
  // you
  put(me.y - 0.1, () => { const near = [...animals.values()].some(a => dist(a.dx, a.dy, me.x, me.y) < reach() * 2); ctx.beginPath(); ctx.ellipse(me.x, me.y + 1, 31, 12, 0, 0, 6.283); ctx.fillStyle = 'rgba(255,255,255,.34)'; ctx.fill(); ctx.lineWidth = 3.4; ctx.strokeStyle = '#fff'; ctx.stroke();
    if (near) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4; ctx.setLineDash([13, 12]); ctx.lineDashOffset = -t * 26; ctx.beginPath(); ctx.ellipse(me.x, me.y, reach(), reach() * 0.62, 0, 0, 6.283); ctx.stroke(); ctx.restore(); }
    for (const g of ghosts) { ctx.globalAlpha = g.t * 1.6; A.drawKid(ctx, g.x, g.y, S.look, g.dir, g.walk, true, t, { z: g.z, noShadow: true, tool: toolOf() }); } ctx.globalAlpha = 1; });
  if (me.follow) { const p = buddyPet(); put(me.follow.y, () => drawFollow(me, t, '#ffd23f', p && p.gold)); }
  put(me.y, () => { drawPerson(me, me.x, me.y, mine(), S.name || 'You', true, t); });
  list.sort((a, b) => a[0] - b[0]); for (const d of list) d[1]();
  for (const q of tosses) A.drawTreat(ctx, q.x0 + (q.x1 - q.x0) * q.t, q.y0 + (q.y1 - q.y0) * q.t - Math.sin(q.t * Math.PI) * 70, 1.2);
  for (const f of flyers) { const e = f.t * f.t * (3 - 2 * f.t); A.drawAnimal(ctx, f.x + (me.x - f.x) * e, f.y + (me.y - 34 - f.y) * e - Math.sin(f.t * Math.PI) * 74, P.BREEDS[f.b], me.x > f.x ? 1 : -1, true, t, { scale: 1.3 * (1 - e * 0.55), noShadow: true, gold: f.gold, mood: 'happy', tilt: Math.sin(f.t * Math.PI * 2) * 0.4 }); }
  FX.ambient(dt, t, [vx0, vy0, vx1, vy1], { night: n, weather: S.weather, trees, buildings: blds, fire: vis(P.CAMP.x, P.CAMP.y) ? P.CAMP : null });
  FX.drawParts(ctx); FX.drawFlies(ctx, t, false);
  FX.drawCloudShadows(ctx, [vx0, vy0, vx1, vy1], S.weather === 'sunny' || S.weather === 'wind' ? 1 - n : 0);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); drawNight(n, t);
  // speech, arrows and words stay bright at night
  setView();
  FX.drawFlies(ctx, t, true);
  if (night && giftReady() && vis(GIFT.x, GIFT.y)) A.twinkle(ctx, GIFT.x, GIFT.y - 40, 12, '#fff');
  if (!me.bubbleT || me.bubbleT <= 0) { const b2 = Math.sin(t * 4) * 4, y = me.y - headTop(S.look) - me.z - 20 + b2; A.poly(ctx, [[me.x - 11, y - 13], [me.x + 11, y - 13], [me.x, y + 1]], '#ffd23f', 2.6); }
  for (const a of animals.values()) if (a.flee && a.moving && vis(a.dx, a.dy) && !(a.bubbleT > 0)) excl(a.dx + 12, a.dy - petTop(P.BREEDS[a.b]) - 4, '!');
  for (const k of npcs) if (vis(k.x, k.y) && !(k.bubbleT > 0)) { const y = k.y - k.z - headTop(k.look) - 18; if (S.req && S.req.kid === k.i) excl(k.x, y + Math.sin(t * 5) * 3, S.req.st === 'back' ? '♥' : '?', S.req.st === 'back' ? '#ff8fc0' : '#8ad4ff'); else if (k.offer) excl(k.x, y + Math.sin(t * 6) * 5, '!', '#ffd23f'); }
  if (me.tx != null) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; const q = 12 + Math.sin(t * 8) * 2; ctx.beginPath(); ctx.ellipse(me.tx, me.ty, q, q / 2, 0, 0, 6.283); ctx.stroke(); }
  for (const a of animals.values()) if (a.bubbleT > 0 && vis(a.dx, a.dy)) bubble(a.dx, a.dy - petTop(P.BREEDS[a.b]) - 2, a.bubble);
  for (const k of npcs) if (k.bubbleT > 0 && vis(k.x, k.y)) bubble(k.x, k.y - headTop(k.look) - 16, k.bubble);
  for (const o of others.values()) { if (o.bubbleT > 0) bubble(o.dx, o.dy - headTop(o.look) - 16 - o.dz, o.bubble); if (o.emoteT > 0) emoteBadge(o.dx + 34, o.dy - 74 - o.dz, o); }
  if (me.bubbleT > 0) bubble(me.x, me.y - headTop(S.look) - 16 - me.z, me.bubble);
  if (me.emoteT > 0) emoteBadge(me.x + 34, me.y - 74 - me.z, me);
  if (!panelOpen) drawGuides(t); FX.drawWords(ctx);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawWeather(t); FX.drawCoins(ctx);
  if (!connected) { const w = 250; A.RR(ctx, VW / 2 - w / 2, VH - 74, w, 40, 16, '#fff7e8', 3); ctx.fillStyle = A.OUT; ctx.font = '700 16px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Connecting to Pawville' + '.'.repeat(1 + Math.floor(t * 2) % 3), VW / 2, VH - 48); }
  drawReveal(dt);
  if (++frameCount % 15 === 0) { $('clock').textContent = clockText(gt); if (lastNightIco !== night) { lastNightIco = night; $('clockIco').innerHTML = night ? MOON_ICO : SUN_ICO; SND.set({ night }); } drawMini(); }
  if (frameCount % 7 === 0) prefetch(vx0, vy0, vx1, vy1);
}
// while you are in a race, the town keeps your place
function keepAlive(dt) { if ((posTimer -= dt) <= 0) { posTimer = 0.5; send({ t: 'pos', x: Math.round(me.x), y: Math.round(me.y), dir: 1, z: 0 }); } }
const mine = () => ({ ...S.look, tool: toolOf(), board: !!S.perms.board });

// ================= HUD, chat, toast =================
const WICO = {
  sunny: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="#ffd23f" stroke="#3b2a20" stroke-width="1.6"/><g stroke="#f0a020" stroke-width="2.2" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></g></svg>',
  rain: '<svg viewBox="0 0 24 24"><path d="M6 15a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1 3.5 3.5 0 0 1 1 7z" fill="#dfe9f2" stroke="#3b2a20" stroke-width="1.6"/><g stroke="#4aa8f0" stroke-width="2.2" stroke-linecap="round"><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/></g></svg>',
  wind: '<svg viewBox="0 0 24 24" fill="none" stroke="#4aa8f0" stroke-width="2.4" stroke-linecap="round"><path d="M3 9h12a3 3 0 1 0-3-3M3 14h16a3 3 0 1 1-3 3M3 19h8"/></svg>',
  snow: '<svg viewBox="0 0 24 24" stroke="#4aa8f0" stroke-width="2.2" stroke-linecap="round"><path d="M12 2v20M3.5 7l17 10M3.5 17l17-10M9 4l3 2 3-2M9 20l3-2 3 2"/></svg>',
  storm: '<svg viewBox="0 0 24 24"><path d="M6 14a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1 3.5 3.5 0 0 1 1 7z" fill="#9aa3b8" stroke="#3b2a20" stroke-width="1.6"/><path d="M12 13l-3 5h3l-1 4 4-6h-3l1-3z" fill="#ffd23f" stroke="#3b2a20" stroke-width="1.2"/></svg>',
};
const SUN_ICO = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="#ffd23f" stroke="#3b2a20" stroke-width="1.6"/></svg>';
const MOON_ICO = '<svg viewBox="0 0 24 24"><path d="M15 3a8 8 0 1 0 6 13 7 7 0 0 1-6-13z" fill="#fff1a8" stroke="#3b2a20" stroke-width="1.6"/></svg>';
let lastNightIco = null, portraitKey = '';
function hud() {
  $('money').textContent = fmt(S.money);
  const l = level(); $('level').textContent = l;
  $('xpbar').style.width = clamp((S.xp - xpFor(l)) / (xpFor(l + 1) - xpFor(l)) * 100, 0, 100) + '%';
  $('weatherName').textContent = WEATHERS.find(w => w[0] === S.weather)[1];
  $('weatherIco').innerHTML = WICO[S.weather];
  const m = streak > 1 ? 1 + Math.min(streak - 1, 10) * 0.1 : 0;
  $('streakPill').hidden = !m; if (m) $('streak').textContent = `${streak} in a row! x${m.toFixed(1)}`;
  $('pname').textContent = S.name || 'You';
  $('locName').textContent = inLobby ? 'Pawville' : `Room ${roomCode}`;
  const q = curQuest();
  $('questText').textContent = q.text; $('questNum').textContent = `${Math.min(S.quest.p, q.n)}/${q.n}`; $('questPay').textContent = `$${questPay(q)}`;
  $('questBar').style.width = Math.min(100, S.quest.p / q.n * 100) + '%';
  $('treatNum').textContent = S.inv.treats; $('albumNum').textContent = `${albumCount()}/${P.BREEDS.length}`;
  const r = $('req'); r.hidden = !S.req;
  if (S.req) { $('reqText').textContent = S.req.st === 'back' ? `Take the ${spName(S.req.sp)} back to ${KID_NAMES[S.req.kid]}` : `Find ${KID_NAMES[S.req.kid]}'s lost ${spName(S.req.sp)}`; if (r.dataset.sp !== S.req.sp) { r.dataset.sp = S.req.sp; const [c, w, h] = fitCanvas($('reqCv')); A.drawAnimal(c, w / 2, h - 5, P.BREEDS.find(b => b.species === S.req.sp), 1, false, 1, { scale: 0.95, noShadow: true, perched: true }); } } else r.dataset.sp = '';
  const lookKey = JSON.stringify(S.look);
  if (lookKey !== portraitKey) { portraitKey = lookKey; drawPortrait(); }
}
function drawPortrait() {
  const el = $('portrait'), w = el.clientWidth || 66; el.width = el.height = w * 2;
  const c = el.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0);
  c.save(); const k = w / (S.look.hat ? 66 : 56); c.translate(w / 2, w * 0.5 + 60 * k + (S.look.hat ? 6 * k : 0)); c.scale(k, k); A.drawKid(c, 0, 0, S.look, 1, 0, false, 0, { noShadow: true }); c.restore();
}
$('soundBtn').addEventListener('click', () => { S.sound = !S.sound; soundUI(); save(); if (S.sound) SND.play('coin'); });
function soundUI() { SND.set({ sound: S.sound, music: S.music }); $('soundBtn').classList.toggle('off', !S.sound); $('soundBtn').setAttribute('aria-label', S.sound ? 'Sound on' : 'Sound off'); }
soundUI();
let hintGone = false, movedFor = 0;

// ---- picture icons for the right-hand buttons ----
function paintMenuIcons() {
  document.querySelectorAll('#menu canvas[data-icon]').forEach(el => {
    const w = el.clientWidth || 76; el.width = el.height = w * 2;
    const c = el.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0);
    const k = w / 76, m = w / 2;
    c.save(); c.translate(m, m); c.scale(k, k); c.translate(-38, -38);
    switch (el.dataset.icon) {
      case 'pets': A.drawAnimal(c, 35, 60, P.BREEDS[breedNamed('Corgi')], 1, false, 0, { scale: 1.12, collar: '#5a8fd6', mood: 'happy' }); break;
      case 'album': {
        c.save(); c.translate(38, 36); c.rotate(-0.08); A.RR(c, -24, -24, 48, 50, 7, '#a97cff', 2.8); A.RR(c, -17, -24, 41, 50, 5, '#c9a8ff', 2.4); A.RR(c, -10, -16, 27, 27, 6, '#fff', 2.2); A.pawPrint(c, 3.5, -1, 9, '#ff7a59'); A.star(c, 18, -21, 9, '#ffd23f', 2.4); c.restore(); break;
      }
      case 'homes': { const b = HOME_PICS.town, spr = A.buildingSprite(b), kk = 72 / spr.w; c.drawImage(spr.cv, 38 - spr.w * kk / 2, 68 - spr.h * kk, spr.w * kk, spr.h * kk); break; }
      case 'shop': {
        c.beginPath(); c.arc(38, 36, 18, Math.PI, 0); c.lineWidth = 8; c.strokeStyle = A.OUT; c.stroke(); c.lineWidth = 3.6; c.strokeStyle = '#ffb27a'; c.stroke();
        [[25, 32, '#ff5a6a'], [38, 27, '#ffd23f'], [51, 32, '#5ab8ff']].forEach(([x, y, col]) => A.Ci(c, x, y, 9, col, 2.4));
        A.RR(c, 13, 33, 50, 28, 9, '#e8985a', 2.8); for (let i = 0; i < 3; i++) A.RR(c, 18 + i * 14, 39, 11, 5, 2.4, '#ffc08a', 0); for (let i = 0; i < 2; i++) A.RR(c, 25 + i * 14, 49, 11, 5, 2.4, '#ffc08a', 0); break;
      }
      case 'friends':
        c.save(); c.scale(0.9, 0.9);
        A.drawKid(c, 28, 88, { skin: '#c68642', hair: '#2a1a14', shirt: '#ff7a59', pants: '#3b4a6a', style: 'curly' }, 1, 0, false, 0, { noShadow: true });
        A.drawKid(c, 58, 92, { skin: '#ffdbac', hair: '#f0a03a', shirt: '#5a8fd6', pants: '#2b3a55', style: 'pony' }, -1, 0, false, 0, { noShadow: true }); c.restore(); break;
      case 'video':
        A.RR(c, 11, 22, 40, 32, 10, '#a97cff', 2.8); A.poly(c, [[50, 34], [65, 25], [65, 52], [50, 43]], '#7a58d8', 2.8); A.Ci(c, 31, 38, 10, '#fff', 2.4); A.Ci(c, 31, 38, 5, '#5ab8ff', 2); A.Ci(c, 29, 36, 1.8, '#fff', 0); break;
    }
    c.restore();
  });
}
addEventListener('resize', () => { paintMenuIcons(); portraitKey = ''; if (started) hud(); });
let toastT;
function toast(text) { const t = $('toast'); t.textContent = text; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3400); }
function log(name, text) {
  const d = document.createElement('div');
  if (name) { const b = document.createElement('b'); b.textContent = name + ': '; d.append(b, document.createTextNode(text)); }
  else { d.className = 'sys'; d.textContent = text; }
  const l = $('log'); l.append(d); while (l.children.length > 40) l.firstChild.remove(); l.scrollTop = l.scrollHeight;
  if (!name) setTimeout(() => d.classList.add('old'), 9000);
}
$('chatForm').addEventListener('submit', e => { e.preventDefault(); const i = $('chatInput'), t = i.value.trim(); if (t) send({ t: 'chat', text: t }); i.value = ''; i.blur(); $('chat').classList.remove('open'); });
$('emotes').innerHTML = Object.entries(EMOJI).map(([k, v]) => `<button data-e="${k}" title="${k}" aria-label="${k} emote">${v}</button>`).join('');
$('emotes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { send({ t: 'emote', e: b.dataset.e }); $('emotes').hidden = true; } });
$('emoteToggle').addEventListener('click', () => { $('emotes').hidden = !$('emotes').hidden; });
$('chatToggle').addEventListener('click', () => { const o = $('chat').classList.toggle('open'); if (o) $('chatInput').focus(); });

// ================= Map =================
// A little painted map, used for the round mini map and the big one.
function paintMap(c, w) {
  const k = w / P.W, h = P.H * k, r = (x, y, ww, hh, col) => { c.fillStyle = col; c.fillRect(x * k, y * k, ww * k, hh * k); };
  r(0, 0, P.W, P.H, '#9be36a'); r(0, P.WOODS_Y, P.BOARD_X, P.H - P.WOODS_Y, '#5cc06a'); r(1070, 770, 910, 670, '#b4ee7e'); r(P.BOARD_X, 0, P.W - P.BOARD_X, P.H, '#ffe6a6');
  c.beginPath(); c.moveTo(w, 0); for (let y = 0; y <= P.H; y += 40) c.lineTo(P.shore(y) * k, y * k); c.lineTo(w, h); c.closePath(); c.fillStyle = '#4cc4f0'; c.fill(); c.lineWidth = Math.max(1.5, 14 * k); c.strokeStyle = '#fff'; c.stroke();
  for (const p of P.PATHS || []) if (Array.isArray(p) && p.length === 4) r(...p, '#f5d79a');
  for (const q of P.ROADS) r(...q, '#8b90a8'); r(P.BOARD_X, 0, P.BOARD_W, P.H, '#d99a5a');
  for (const t of P.TREES) { c.beginPath(); c.arc(t.x * k, t.y * k - 20 * k, (t.kind === 'berry' ? 20 : 40) * k, 0, 6.283); c.fillStyle = t.kind === 'blossom' ? '#ffa6cc' : t.kind === 'pine' ? '#2f9a58' : '#46b552'; c.fill(); if (w > 500) { c.lineWidth = 1.6; c.strokeStyle = 'rgba(59,33,64,.55)'; c.stroke(); } }
  for (const b of P.BUILDINGS) { if (b.type === 'pond') A.E(c, (b.x + b.w / 2) * k, (b.y + b.h / 2) * k, b.w / 2 * k, b.h / 2 * k, '#5cc8f5', w > 500 ? 2.6 : 1); else { A.RR(c, b.x * k, (b.y + b.h * 0.3) * k, b.w * k, b.h * 0.7 * k, 14 * k, '#fff3dc', w > 500 ? 2.6 : 1); A.poly(c, [[(b.x - 14) * k, (b.y + b.h * 0.42) * k], [(b.x + 40) * k, b.y * k], [(b.x + b.w - 40) * k, b.y * k], [(b.x + b.w + 14) * k, (b.y + b.h * 0.42) * k]], b.color, w > 500 ? 2.6 : 1); } }
  A.poly(c, [[(P.CAMP.x - 60) * k, P.CAMP.y * k], [P.CAMP.x * k, (P.CAMP.y - 90) * k], [(P.CAMP.x + 60) * k, P.CAMP.y * k]], '#ff9a5a', w > 500 ? 2.6 : 1);
}
let miniMap = null;
function drawMini() {
  const el = $('miniCv'), w = el.clientWidth; if (!w) return; if (el.width !== w * 2) el.width = el.height = w * 2;
  if (!miniMap) { miniMap = document.createElement('canvas'); miniMap.width = 780; miniMap.height = Math.round(780 * P.H / P.W); const m = miniMap.getContext('2d'); paintMap(m, 780); }
  const c = el.getContext('2d'), k = w / 1500, X = x => w / 2 + (x - me.x) * k, Y = y => w / 2 + (y - me.y) * k; c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = '#7ad85a'; c.fillRect(0, 0, w, w); c.fillStyle = '#4cc4f0'; c.fillRect(X(P.W) - 1, 0, w, w); c.drawImage(miniMap, X(0), Y(0), P.W * k, P.H * k);
  for (const a of animals.values()) { const br = P.BREEDS[a.b]; A.Ci(c, X(a.dx), Y(a.dy), a.gold || br.rare ? 4 : 2.7, a.gold ? '#ffd23f' : br.rare ? '#c9a8ff' : '#fff', 1.2); }
  if (S.req) { const n = npcs[S.req.kid]; A.Ci(c, X(n.x), Y(n.y), 5, '#ff8fc0', 1.8); } for (const n of npcs) if (n.offer) A.Ci(c, X(n.x), Y(n.y), 5, '#ffd23f', 1.8);
  if (event) { const a = Math.atan2(event.y - me.y, event.x - me.x), d = Math.min(w / 2 - 11, dist(event.x, event.y, me.x, me.y) * k); A.star(c, w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d, 9, '#ffd23f', 2.2, last / 400); }
  for (const o of others.values()) A.Ci(c, X(o.dx), Y(o.dy), 4.4, '#5ab8ff', 1.8);
  A.Ci(c, w / 2, w / 2, 6, '#ff5a6a', 2.4);
}
function mapPanel() {
  const pin = (x, y, html, cls) => `<span class="pin ${cls || ''}" style="left:${(x / P.W * 100).toFixed(2)}%;top:${(y / P.H * 100).toFixed(2)}%">${html}</span>`;
  const near = P.STOPS.slice().sort((a, b) => dist(a.x, a.y, me.x, me.y) - dist(b.x, b.y, me.x, me.y))[0];
  return `${ph('Pawville map', 'Tap a bus stop to ride there for free.', 'var(--sky-d)')}
    <div class="map"><canvas id="mapCv" style="aspect-ratio:${P.W}/${P.H}" role="img" aria-label="Map of Pawville"></canvas>
      ${Object.entries({ park: [1500, 850], orchard: [1500, 1760], beach: [3330, 330], woods: [2050, 2820] }).map(([z, [x, y]]) => pin(x, y, P.ZONES[z].name, 'zone')).join('')}
      ${P.STOPS.map(s => `<button class="stop" data-act="ride" data-id="${s.id}" style="left:${s.x / P.W * 100}%;top:${s.y / P.H * 100}%"><i aria-hidden="true">🚌</i>${esc(s.name)}</button>`).join('')}
      ${event ? pin(event.x, event.y, EVENT_ICON[event.k], 'ev') : ''}${S.req && S.req.st === 'back' ? pin(npcs[S.req.kid].x, npcs[S.req.kid].y, '💗', 'ev') : ''}
      ${pin(me.x, me.y, '<canvas data-kid="me" aria-hidden="true"></canvas>', 'me')}
    </div>
    <div class="row rides">${P.STOPS.map(s => `<button class="b ${s === near ? 'alt' : ''}" data-act="ride" data-id="${s.id}">${esc(s.name)}</button>`).join('')}</div>
    <p class="muted">Frogs come out in the rain, penguins in the snow, and owls at night. Foxes and red pandas live in the woods. Crabs and capybaras love the beach.</p>`;
}
function ride(id) {
  const s = P.STOPS.find(q => q.id === id); if (!s) return;
  closePanel(); if (!connected) { toast('Not connected yet.'); return; }
  FX.burst('smoke', me.x, me.y - 30, 8, { speed: 80, r: 12 }); send({ t: 'warp', to: id }); me.x = s.x; me.y = s.y + 16; me.tx = null; me.z = 0; me.vz = 0; me.spin = 0; me.follow = null; posKey = ''; moveCamera(0, true); SND.play('bus'); FX.burst('smoke', me.x, me.y - 30, 10, { speed: 90, r: 13 }); FX.word('Beep beep!', me.x, me.y - 120, '#ffc21f');
}

// ================= Panels =================
let panelOpen = null, homeView = null, shopTab = 'care', raceCup = null, racePet = null;
const body = $('panelBody');
document.querySelectorAll('[data-panel]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); if (started) { SND.play('click'); openPanel(b.dataset.panel); } }));
$('closePanel').addEventListener('click', closePanel);
$('panel').addEventListener('pointerdown', e => { if (e.target.id === 'panel') closePanel(); });
function closePanel() { $('panel').hidden = true; panelOpen = null; pics = []; }
const PANELS = { home: () => homePanel(), shop: () => shopPanel(), realty: () => realtyPanel(), room: () => roomPanel(), video: () => videoPanel(), profile: () => profilePanel(), album: () => albumPanel(), map: () => mapPanel(), race: () => racePanel() };
function openPanel(name) {
  if (!started || !PANELS[name]) return;
  const same = panelOpen === name, card = $('panel').querySelector('.card'), top = card.scrollTop;
  panelOpen = name; keys.clear(); me.tx = null; endJoy();
  body.innerHTML = PANELS[name]();
  $('panel').hidden = false; if (!same) { card.classList.remove('in'); void card.offsetWidth; card.classList.add('in'); }
  card.scrollTop = same ? top : 0;
  if (name === 'profile') bindProfile();
  if (name === 'map') { const el = $('mapCv'), w = el.clientWidth; el.width = w * 2; el.height = w * 2 * P.H / P.W; const c = el.getContext('2d'); paintMap(c, w * 2); }
  paintPics();
  if (name === 'home') startYard();
}
const ph = (title, sub, col) => `<div class="ph" style="--hc:${col}"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>`;
function fitCanvas(el) { const w = el.clientWidth || 200, h = el.clientHeight || 96; el.width = w * 2; el.height = h * 2; const c = el.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); return [c, w, h]; }
// Pets on cards are alive: they breathe, blink and hop when you care for them.
let pics = []; const cardFx = {};
const BACKS = { dog: '#ffe0b0', cat: '#ffd6e4', rabbit: '#e2f5c8', guineapig: '#ffe8c0', hamster: '#fff0b8', ferret: '#e4dcff', bird: '#cdeeff', turtle: '#d4f2d0', frog: '#c8f0ff', axolotl: '#ffdcec', penguin: '#dcefff', fox: '#ffe2c8', hedgehog: '#e8f0c4', redpanda: '#ffd9c4', capybara: '#ffeec0', crab: '#ffe9b4', unicorn: '#f3dcff' };
function petPic(q, t) {
  const { c, w, h, el, br } = q, fx = q.id && cardFx[q.id], s = q.scale, hop = fx ? Math.abs(Math.sin((t - fx.t0) * 9)) * 12 : 0;
  c.clearRect(0, 0, w, h);
  if (el.dataset.unknown) {
    A.drawAnimal(c, w / 2, h - 12, br, 1, false, 1, { scale: s, perched: true, noShadow: true }); c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#b9aed2'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#e9e3f5'; c.fillRect(0, 0, w, h); c.restore();
    c.font = '700 34px Fredoka, sans-serif'; c.textAlign = 'center'; c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = '#7b6d9c'; c.strokeText('?', w / 2, h / 2 + 14); c.fillStyle = '#fff'; c.fillText('?', w / 2, h / 2 + 14); return;
  }
  c.fillStyle = BACKS[br.species] || '#eaf6e0'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 5; i++) A.pawPrint(c, (i + 0.5) * w / 5, 18 + (i % 2) * 26, 7, 'rgba(255,255,255,.6)'); A.E(c, w / 2, h + 6, w * 0.62, 26, 'rgba(255,255,255,.55)', 0);
  A.drawAnimal(c, w / 2, h - 13, br, 1, false, t + (q.id || br.i), { scale: s, perched: true, gold: el.dataset.gold === '1', collar: el.dataset.collar === '1' ? '#ff5a8a' : null, mood: fx ? 'happy' : undefined, z: hop });
  if (fx) { for (let i = 0; i < 5; i++) { const k = ((t - fx.t0) * 0.9 + i / 5) % 1; c.globalAlpha = 1 - k; if (fx.k === 'wash') A.Ci(c, w / 2 + Math.sin(i * 2.6) * 42, h - 20 - k * 60, 4 + i, 'rgba(210,244,255,.85)', 1.5); else { A.pathHeart(c, w / 2 + Math.sin(i * 2.6) * 42, h - 34 - k * 44, 7, '#ff5a7a'); c.lineWidth = 1.8; c.strokeStyle = A.OUT; c.stroke(); } } c.globalAlpha = 1; if (t - fx.t0 > 1.6) delete cardFx[q.id]; }
}
function animPics() { const t = performance.now() / 1000; for (const q of pics) if (q.live) petPic(q, t); }
setInterval(() => { if (panelOpen && !window.RACE.active) animPics(); }, 50);
function paintPics() {
  const t = performance.now() / 1000; pics = [];
  body.querySelectorAll('canvas[data-pet]').forEach(el => { const [c, w, h] = fitCanvas(el), br = P.BREEDS[+el.dataset.pet], tall = petTop(br) > 80 ? 0.76 : 1, q = { c, w, h, el, br, id: +el.dataset.id || 0, scale: Math.min(1.5, h / 68) * tall, live: !el.dataset.unknown }; pics.push(q); petPic(q, t); });
  body.querySelectorAll('canvas[data-item]').forEach(el => { const [c, w, h] = fitCanvas(el); drawIcon(c, el.dataset.item, w, h); });
  body.querySelectorAll('canvas[data-home]').forEach(el => { const [c, w, h] = fitCanvas(el); drawHomePic(c, el.dataset.home, w, h); });
  body.querySelectorAll('canvas[data-cup]').forEach(el => { const [c, w, h] = fitCanvas(el); A.trophy(c, w / 2, h - 12, h / 58, { puppy: '#ffb27a', silver: '#dfe6f5', gold: '#ffd23f' }[el.dataset.cup]); });
  body.querySelectorAll('canvas[data-kid]').forEach(el => {
    const [c, w, h] = fitCanvas(el), d = el.dataset;
    const look = d.kid === 'jo' ? { skin: '#e0ac69', hair: '#7a4ab5', shirt: '#5aa469', pants: '#3b4a6a', style: 'bun' } : { ...S.look, ...(d.style ? { style: d.style, hat: '' } : {}), ...(d.hat ? { hat: d.hat === 'none' ? '' : d.hat } : {}) };
    const headOnly = d.style || d.hat; c.save(); const k = headOnly ? h / 78 : (h - 10) / (look.hat ? 118 : 98); c.translate(w / 2, headOnly ? h * 0.9 + 34 * k : h - 8); c.scale(k, k); A.drawKid(c, 0, 0, look, 1, 0, false, 1, { noShadow: !!headOnly, mood: 'happy' }); c.restore();
  });
}
const HOME_PICS = {
  studio: { type: 'apt', x: 0, y: 0, w: 150, h: 150, color: '#f2bd48' }, apt: { type: 'apt', x: 0, y: 0, w: 210, h: 200, color: '#8f97d6' },
  town: { type: 'house', x: 0, y: 0, w: 200, h: 160, color: '#f0785a' }, pool: { type: 'house', x: 0, y: 0, w: 220, h: 160, color: '#5a83e0' },
  ranch: { type: 'house', x: 0, y: 0, w: 260, h: 170, color: '#d95a3c' }, mansion: { type: 'house', x: 0, y: 0, w: 300, h: 200, color: '#a86fd6' },
};
function drawHomePic(c, id, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6cc8fa'); g.addColorStop(0.7, '#dcf5ff'); c.fillStyle = g; c.fillRect(0, 0, w, h); A.Ci(c, w * 0.88, h * 0.18, 12, '#ffe14a', 2.2); A.puff(c, [[w * 0.62, 24, 8], [w * 0.68, 19, 11], [w * 0.74, 24, 8]], '#fff', { shade: '#d5ecfb', hl: 0, lw: 2 });
  c.fillStyle = '#8fdb63'; c.fillRect(0, h * 0.7, w, h); c.fillStyle = A.OUT; c.fillRect(0, h * 0.7 - 1.4, w, 2.4);
  const b = HOME_PICS[id], spr = A.buildingSprite(b), home = homeOf(id), k = Math.min((w * 0.66) / spr.w, (h * 1.18) / spr.h);
  c.drawImage(spr.cv, w * 0.32 - spr.w * k / 2, h * 0.93 - (spr.h - 50) * k, spr.w * k, spr.h * k);
  if (home.features.includes('pool')) { A.RR(c, w * 0.64, h * 0.74, w * 0.32, h * 0.2, 10, '#fff', 2.2); A.RR(c, w * 0.665, h * 0.775, w * 0.27, h * 0.13, 7, '#5cc8f5', 1.8); }
  c.save(); c.translate(w * 0.76, h * 0.72); c.scale(0.62, 0.62); if (home.features.includes('doghouse')) A.drawDecor(c, { k: 'doghouse', x: 0, y: 0 }, 0); c.restore();
}
function drawIcon(c, id, w, h) {
  c.fillStyle = '#e4f6ff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) A.pawPrint(c, (i + 0.5) * w / 6, 20 + (i % 2) * 44, 7, 'rgba(255,255,255,.75)');
  const x = w / 2, y = h / 2 + 4;
  const R = A.RR, E = A.E, C = A.Ci, Pl = A.poly;
  switch (id) {
    case 'food': R(c, x - 22, y - 30, 44, 54, 8, '#ff7a59', 2.8); R(c, x - 22, y - 36, 44, 12, 4, '#ffd23f', 2.6); C(c, x, y, 13, '#fff7e8', 2.2); A.pawPrint(c, x, y + 2, 9, '#ff7a59'); break;
    case 'shampoo': R(c, x - 16, y - 24, 32, 46, 10, '#8ad4ff', 2.8); R(c, x - 6, y - 36, 12, 13, 3, '#fff', 2.4); C(c, x, y, 8, '#fff', 0); for (const [bx, by, r] of [[22, -26, 6], [30, -12, 4], [-26, -20, 5]]) C(c, x + bx, y + by, r, 'rgba(255,255,255,.9)', 1.8); break;
    case 'treats': c.save(); c.translate(x - 12, y - 6); c.rotate(-0.4); A.drawTreat(c, 0, 6, 1.9); c.restore(); c.save(); c.translate(x + 16, y + 8); c.rotate(0.5); A.drawTreat(c, 0, 6, 1.9); c.restore(); break;
    case 'golden': case 'net': c.save(); c.translate(x, y); c.rotate(-0.6); R(c, -3, 0, 6, 38, 3, '#c98650', 2.4); E(c, 0, -14, 18, 15, 'rgba(255,255,255,.7)', 2.4); c.beginPath(); for (let i = -12; i <= 12; i += 6) { c.moveTo(i, -26); c.lineTo(i, -2); c.moveTo(-16, -14 + i * 0.8); c.lineTo(16, -14 + i * 0.8); } c.lineWidth = 1.2; c.strokeStyle = '#9aa3b8'; c.stroke(); c.beginPath(); c.ellipse(0, -14, 18, 15, 0, 0, 6.283); c.lineWidth = 8; c.strokeStyle = A.OUT; c.stroke(); c.lineWidth = 4; c.strokeStyle = id === 'golden' ? '#ffd23f' : '#ff7a59'; c.stroke(); c.restore(); break;
    case 'sneakers': R(c, x - 28, y - 4, 56, 18, 9, '#fff', 2.8); R(c, x - 24, y - 20, 30, 22, 10, '#ff5a6a', 2.8); R(c, x - 28, y + 8, 56, 8, 3, '#5ab8ff', 2.4); for (let i = 0; i < 3; i++) R(c, x - 18 + i * 7, y - 16, 4, 10, 2, '#fff', 0); Pl(c, [[x + 16, y - 14], [x + 34, y - 24], [x + 27, y - 8]], '#ffd23f', 2.2); break;
    case 'board': c.save(); c.translate(x, y); c.rotate(-0.16); for (const q of [-18, 18]) { C(c, q, 13, 6.5, '#ffd23f', 2.6); C(c, q, 13, 2, A.OUT, 0); } R(c, -36, -2, 72, 11, 5.5, '#ff5a6a', 2.8); A.star(c, -2, 3, 5, '#fff', 0); c.restore(); break;
    case 'springs': for (const q of [-17, 17]) { c.beginPath(); for (let i = 0; i <= 5; i++) c.lineTo(x + q + (i % 2 ? 9 : -9), y - 2 + i * 5.4); c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = A.OUT; c.stroke(); c.lineWidth = 3.4; c.strokeStyle = '#c3cde0'; c.stroke(); R(c, x + q - 14, y - 22, 29, 20, 8, '#6fdc7a', 2.8); R(c, x + q - 14, y - 9, 30, 8, 4, '#fff', 2.4); } break;
    case 'ball': C(c, x, y - 4, 24, '#ff5a6a', 2.8); c.save(); c.beginPath(); c.arc(x, y - 4, 22.6, 0, 6.283); c.clip(); c.fillStyle = '#ffd23f'; c.fillRect(x - 24, y - 11, 48, 13); c.restore(); C(c, x - 9, y - 15, 5, 'rgba(255,255,255,.7)', 0); break;
    case 'frisbee': E(c, x, y, 32, 14, '#5a8fd6', 2.8); E(c, x, y - 3, 21, 8, '#8ad4ff', 2); break;
    case 'collar': c.beginPath(); c.ellipse(x, y - 4, 26, 15, 0, 0, 6.283); c.lineWidth = 11; c.strokeStyle = A.OUT; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#ff5a8a'; c.stroke(); C(c, x, y + 14, 8, '#ffd23f', 2.4); for (let i = 0; i < 6; i++) C(c, x + Math.cos(i) * 26, y - 4 + Math.sin(i) * 15, 1.8, '#fff', 0); break;
    case 'gnome': R(c, x - 12, y - 6, 24, 26, 8, '#4a90f0', 2.6); C(c, x, y - 12, 10, '#ffd0a8', 2.6); E(c, x, y - 5, 9, 7, '#fff', 2.2); Pl(c, [[x - 13, y - 16], [x, y - 44], [x + 13, y - 16]], '#ff4d5a', 2.6); break;
    case 'flowers': A.drawDecor(c, { k: 'flowers', x, y: y + 16, n: 5 }, 0); R(c, x - 32, y + 16, 64, 12, 4, '#c98650', 2.6); break;
    case 'lights': c.beginPath(); for (let i = 0; i <= w; i += 6) c.lineTo(i, y - 16 + Math.sin(i / w * 6.28) * 10); c.lineWidth = 2; c.strokeStyle = A.OUT; c.stroke(); for (let i = 0; i < 7; i++) { const lx = (i + 0.5) * w / 7; C(c, lx, y - 8 + Math.sin(lx / w * 6.28) * 10, 7, ['#ffe14a', '#ff7a59', '#7fd6f7', '#9be07a'][i % 4], 2); } break;
    case 'statue': R(c, x - 26, y + 14, 52, 14, 3, '#d3d6e4', 2.6); c.save(); c.filter = 'grayscale(1) brightness(1.15)'; A.drawAnimal(c, x, y + 14, P.BREEDS[0], 1, false, 0.5, { scale: 0.95, noShadow: true }); c.restore(); break;
  }
}
let yardState = {}, yardRaf = 0;
function startYard() {
  cancelAnimationFrame(yardRaf);
  const el = $('yardCv'); if (!el) return;
  const view = homeView; let was = performance.now();
  const loop = now => {
    if (panelOpen !== 'home' || homeView !== view || !el.isConnected) return;
    const w = el.clientWidth, h = el.clientHeight;
    if (el.width !== w * 2) { el.width = w * 2; el.height = h * 2; }
    const c = el.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0);
    A.drawYard(c, w, h, homeOf(view), S.pets.filter(p => p.home === view), S.decor, now / 1000, yardState, Math.min(0.05, (now - was) / 1000)); was = now;
    yardRaf = requestAnimationFrame(loop);
  };
  yardRaf = requestAnimationFrame(loop);
}
function refreshRoomPanel() { if (panelOpen === 'room' && document.activeElement !== $('joinCode')) openPanel('room'); }
const FRUIT_ICO = { apple: '🍎', orange: '🍊', coconut: '🥥', berry: '🫐' };
const invRow = () => `<div class="inv"><span>Meals <b>${S.inv.meals}</b></span><span>Baths <b>${S.inv.washes}</b></span><span>Treats <b>${S.inv.treats}</b></span>${S.inv.collars ? `<span>Collars <b>${S.inv.collars}</b></span>` : ''}</div>`;

function needBar(lab, v) { return `<span>${lab}</span><i class="${v < 35 ? 'low' : ''}"><i style="width:${Math.round(v)}%"></i></i>`; }
const heartRow = p => `<span class="hearts" title="${Math.round(p.love || 0)}% love">${'<i>♥</i>'.repeat(hearts(p))}${'♥'.repeat(5 - hearts(p))}</span>`;
function petCard(p) {
  const br = P.BREEDS[p.b], sp = P.SPECIES[br.species], bud = S.buddy === p.id;
  return `<div class="item pet ${bud ? 'bud' : ''}">
    <canvas class="pic" data-pet="${br.i}" data-id="${p.id}" data-gold="${p.gold ? 1 : 0}" data-collar="${p.collar ? 1 : 0}" aria-hidden="true"></canvas>
    <h4>${esc(p.name)} <span data-love="${p.id}">${heartRow(p)}</span></h4>
    <div class="muted">${esc(br.name.toLowerCase().includes(sp.name.toLowerCase()) ? br.name : br.name + ' ' + sp.name.toLowerCase())}</div>
    <div>${p.gold ? '<span class="tag gold">Golden x2</span> ' : ''}${br.rare ? '<span class="tag rare">Rare</span> ' : ''}${br.night ? '<span class="tag night">Night</span> ' : ''}${p.collar ? '<span class="tag">Sparkly collar</span>' : ''}</div>
    <div class="needs" data-needs="${p.id}">${needBar('Food', p.hunger)}${needBar('Clean', p.clean)}${needBar('Fun', p.fun)}</div>
    <div class="muted">Earns about $${petRate(p).toFixed(0)} an hour</div>
    <div class="speech" id="say${p.id}"></div>
    <div class="row care">
      <button class="b" data-act="feed" data-id="${p.id}">Feed</button>
      <button class="b" data-act="wash" data-id="${p.id}">Wash</button>
      <button class="b" data-act="play" data-id="${p.id}">Play</button>
      <button class="b" data-act="treat" data-id="${p.id}">Treat</button>
    </div>
    <button class="b wide ${bud ? 'alt' : 'go'}" data-act="buddy" data-id="${p.id}">${bud ? 'Buddy, stay home' : 'Make buddy'}</button>
    <div class="perk">${esc(P.PERKS[br.species])}</div>
    <div class="row more">
      <button class="b alt sm" data-act="talk" data-id="${p.id}">Talk</button>
      <button class="b alt sm" data-act="rename" data-id="${p.id}">Rename</button>
      ${!p.collar && S.inv.collars ? `<button class="b alt sm" data-act="collar" data-id="${p.id}">Add collar</button>` : ''}
      ${S.homes.length > 1 ? `<button class="b alt sm" data-act="move" data-id="${p.id}">Move</button>` : ''}
      <button class="b alt sm" data-act="release" data-id="${p.id}">Let go</button>
    </div></div>`;
}
function homePanel() {
  if (!homeView || !S.homes.includes(homeView)) homeView = S.activeHome;
  const home = homeOf(homeView), pets = S.pets.filter(p => p.home === homeView);
  return `${ph(esc(home.name), `${esc(home.blurb)} Room for ${home.cap} pets. Pets here earn ${home.mult}x.`, 'var(--coral)')}
    ${S.homes.length > 1 ? `<div class="tabs">${S.homes.map(id => `<button class="b ${id === homeView ? 'go' : 'alt'}" data-act="view" data-id="${id}">${esc(homeOf(id).name)}</button>`).join('')}</div>` : ''}
    <canvas class="yard" id="yardCv" style="aspect-ratio:5/2" role="img" aria-label="${esc(home.name)} with ${pets.length} pets"></canvas>
    ${invRow()}
    <h3>Pets here (${pets.length}/${home.cap})</h3>
    ${pets.length ? `<div class="grid">${pets.map(petCard).join('')}</div>` : '<p class="muted">No pets here yet. Go catch some in the city!</p>'}
    <div class="jo"><canvas data-kid="jo" aria-hidden="true"></canvas><div><b>Jo the babysitter</b> looks after your pets while you're out or offline, so they never go hungry. Pets keep earning while you're offline, for up to ${OFFLINE_CAP_H} hours. Right now you earn about <b>$${totalRate().toFixed(0)} an hour</b>.</div></div>`;
}
function refreshNeeds() {
  for (const p of S.pets) { const n = body.querySelector(`[data-needs="${p.id}"]`); if (n) n.innerHTML = needBar('Food', p.hunger) + needBar('Clean', p.clean) + needBar('Fun', p.fun); const h = body.querySelector(`[data-love="${p.id}"]`); if (h) h.innerHTML = heartRow(p); }
}
function say(p, kind) {
  const sp = P.SPECIES[P.BREEDS[p.b].species];
  const line = kind === 'weather' ? rnd(P.WEATHER_LINES[S.weather]) : rnd(sp[kind]);
  const el = $('say' + p.id); if (el) el.textContent = `${p.name}: "${Math.random() < 0.4 ? sp.sound + ' ' : ''}${line}"`;
}
function care(p, act) {
  const now = Date.now(); p.cd = p.cd || {};
  const br = P.BREEDS[p.b], base = br.care * (p.collar ? 1.1 : 1) * homeOf(p.home).mult;
  if (act === 'talk') { say(p, Math.random() < 0.3 ? 'weather' : 'talk'); SND.voice(br.species); cardFx[p.id] = { k: 'talk', t0: performance.now() / 1000 }; return; }
  if (p.cd[act] && now < p.cd[act]) { toast(`${p.name} needs a little break. Try again in ${Math.ceil((p.cd[act] - now) / 1000)} seconds.`); return; }
  let pay = 0, love = 4;
  if (act === 'feed') {
    if (!S.inv.meals) { toast('You are out of food. Buy a food bag at the Pet Shop.'); return; }
    if (p.hunger > 90) { toast(`${p.name} is full!`); return; }
    S.inv.meals--; p.hunger = Math.min(100, p.hunger + 45); pay = base; say(p, 'eat'); SND.play('munch');
  } else if (act === 'wash') {
    if (!S.inv.washes) { toast('You are out of shampoo. Buy some at the Pet Shop.'); return; }
    if (p.clean > 90) { toast(`${p.name} is already squeaky clean!`); return; }
    S.inv.washes--; p.clean = Math.min(100, p.clean + 55); pay = base; say(p, 'wash'); SND.play('bath');
  } else if (act === 'play') {
    if (p.fun > 90) { toast(`${p.name} is tired from playing. Let them rest.`); return; }
    p.fun = Math.min(100, p.fun + 35); pay = base + (S.perms.ball ? 1 : 0) + (S.perms.frisbee ? 2 : 0); say(p, 'play'); SND.play('boing'); setTimeout(() => SND.voice(br.species), 250);
  } else if (act === 'treat') {
    if (!S.inv.treats) { toast('No treats left. The Pet Shop has them.'); return; }
    S.inv.treats--; p.fun = Math.min(100, p.fun + 20); p.hunger = Math.min(100, p.hunger + 10); pay = base * 2; say(p, 'eat'); love = 10; SND.play('munch');
  }
  p.cd[act] = now + 20000; const was = hearts(p); p.love = Math.min(100, (p.love || 0) + love);
  pay = Math.max(1, Math.round(pay * (perk === 'guineapig' ? 1.5 : 1)));
  cardFx[p.id] = { k: act, t0: performance.now() / 1000 }; if (yardState[p.id]) yardState[p.id].fx = { k: act, t: 0 };
  addMoney(pay); addXP(2); quest('care', 1);
  toast(`+$${pay} for taking care of ${p.name}.`); if (hearts(p) > was) setTimeout(() => loveUp(p), 900);
  refreshNeeds(); body.querySelector('.inv').outerHTML = invRow(); hud();
  save();
}

// ---------- pet album ----------
const hintFor = br => (br.legend ? 'Follow the rainbow after the rain' : br.weather === 'rain' ? 'Comes out in the rain' : br.weather === 'snow' ? 'Comes out in the snow' : br.night ? (br.zones ? 'Woods and orchard, at night' : 'Comes out at night') : br.zones ? (br.zones[0] === 'woods' ? 'Lives in the woods' : 'Lives at the beach') : br.rare ? 'Rare! Look everywhere' : 'Look around town');
function albumPanel() {
  const n = albumCount(), all = P.BREEDS.length, kinds = [...new Set(P.BREEDS.map(b => b.species))];
  return `${ph('Pet Album', `You have found ${n} of ${all} pets. Finish a whole set for a big bonus!`, 'var(--grape)')}
    <div class="bigbar"><i style="width:${n / all * 100}%"></i><span>${n} / ${all}</span></div>
    ${kinds.map(sp => { const set = P.BREEDS.filter(b => b.species === sp), got = set.filter(b => S.album[b.i]).length;
      return `<h3 class="seth">${esc(P.SPECIES[sp].name)} <span class="tag ${got === set.length ? 'own' : ''}">${got}/${set.length}</span></h3><p class="perk">Buddy power: ${esc(P.PERKS[sp])}</p>
      <div class="grid album">${set.map(b => { const have = S.album[b.i]; return `<div class="item cell ${have ? '' : 'unk'}"><canvas class="pic" data-pet="${b.i}" ${have ? '' : 'data-unknown="1"'} aria-hidden="true"></canvas><h4>${have ? esc(b.name) : '???'}</h4><div class="stars">${'★'.repeat(stars(b))}</div><div class="muted">${have ? `Caught ${have} time${have > 1 ? 's' : ''}. Pays $${b.pay}.` : esc(hintFor(b))}</div></div>`; }).join('')}</div>`; }).join('')}`;
}

// ---------- pet races ----------
function racePanel() {
  const cups = P.CUPS, open = i => !i || S.cups[cups[i - 1].id]; if (!raceCup || !open(cups.findIndex(c => c.id === raceCup))) raceCup = cups.filter((c, i) => open(i)).pop().id;
  if (!S.pets.some(p => p.id === racePet)) racePet = S.buddy || (S.pets.slice().sort((a, b) => P.BREEDS[b.b].speed - P.BREEDS[a.b].speed)[0] || {}).id;
  return `${ph('Pet Races', 'Jump the hurdles, grab the stars and race for the cup!', 'var(--coral)')}
    <h3>1. Pick a cup</h3><div class="grid cups">${cups.map((c, i) => `<button class="item cup ${raceCup === c.id ? 'on' : ''}" data-act="cup" data-id="${c.id}" ${open(i) ? '' : 'disabled'}><canvas class="pic" data-cup="${c.id}" aria-hidden="true"></canvas><h4>${esc(c.name)}</h4><span class="muted">${open(i) ? esc(c.blurb) : `Win the ${esc(cups[i - 1].name)} to unlock.`}</span><span class="tag gold">1st: $${c.prizes[0]}</span>${S.cups[c.id] ? `<span class="tag own">Won ${S.cups[c.id]}x</span>` : ''}</button>`).join('')}</div>
    <h3>2. Pick a racer</h3>${S.pets.length ? `<div class="grid racers">${S.pets.map(p => `<button class="item cup ${racePet === p.id ? 'on' : ''}" data-act="racer" data-id="${p.id}"><canvas class="pic" data-pet="${p.b}" data-id="${p.id}" data-gold="${p.gold ? 1 : 0}" data-collar="${p.collar ? 1 : 0}" aria-hidden="true"></canvas><h4>${esc(p.name)}</h4><span class="needs">${needBar('Speed', clamp(P.BREEDS[p.b].speed / 2.2, 8, 100))}</span></button>`).join('')}</div>
    <button class="b go wide huge" data-act="race">Race!</button>` : '<p>Catch a pet first, then come back to race with it.</p>'}`;
}
function startRace() {
  const cup = P.CUPS.find(c => c.id === raceCup), p = S.pets.find(q => q.id === racePet); if (!cup || !p) return;
  const pool = P.BREEDS.filter(b => !b.legend && !['turtle', 'axolotl', 'crab', 'hedgehog'].includes(b.species) && b.i !== p.b), names = PET_NAMES.filter(n => n !== p.name).sort(() => Math.random() - 0.5);
  const rivals = [0, 1, 2].map(i => ({ b: pool.splice(Math.floor(Math.random() * pool.length), 1)[0].i, name: names[i] }));
  closePanel(); S.stats.races++; quest('race', 1);
  window.RACE.start({ cup, pet: { b: p.b, gold: p.gold, name: p.name }, rivals, onQuit: () => { last = performance.now(); }, onDone: (place, order) => {
    const prize = cup.prizes[place - 1]; p.love = Math.min(100, (p.love || 0) + 6); addMoney(prize); addXP([25, 15, 10, 5][place - 1]);
    let extra = ''; if (place === 1) { const first = !S.cups[cup.id]; S.stats.wins++; S.cups[cup.id] = (S.cups[cup.id] || 0) + 1; quest('racewin', 1); const nx = P.CUPS[P.CUPS.indexOf(cup) + 1]; if (first && nx) extra = `You unlocked the ${nx.name}!`; }
    $('raceCard').innerHTML = `<canvas id="raceTrophy" aria-hidden="true"></canvas><h2>${['You won!', 'Second place!', 'Third place!', 'Good try!'][place - 1]}</h2>
      <ol>${order.map((r, i) => `<li class="${r.me ? 'me' : ''}"><b>${i + 1}</b> ${esc(r.name)}</li>`).join('')}</ol><p>${esc(p.name)} earned <b>$${prize}</b>. ${extra}</p>
      <div class="row"><button class="b go" id="raceAgain">Race again</button><button class="b" id="raceDone">Done</button></div>`;
    $('raceCard').hidden = false; const [c, w, h] = fitCanvas($('raceTrophy')); if (place < 4) A.trophy(c, w / 2, h - 10, h / 58, ['#ffd23f', '#dfe6f5', '#ffb27a'][place - 1]); else A.drawAnimal(c, w / 2, h - 10, P.BREEDS[p.b], 1, false, 1, { scale: 1.3, gold: p.gold, mood: 'happy', perched: true });
    $('raceAgain').onclick = () => { window.RACE.stop(); startRace(); }; $('raceDone').onclick = () => { window.RACE.stop(); last = performance.now(); hud(); }; save(); hud();
  } });
}

// ---------- shop ----------
const TABS = [['care', 'Supplies'], ['gear', 'Gear'], ['hats', 'Hats'], ['yard', 'Yard']];
const tabOf = it => (it.decor ? 'yard' : it.perm ? 'gear' : 'care');
const fruitValue = () => Object.entries(S.fruit).reduce((n, [k, v]) => n + v * P.FRUIT[k].price, 0) * (perk === 'hamster' ? 2 : 1);
function shopPanel() {
  const total = Object.values(S.fruit).reduce((a, b) => a + b, 0), pay = fruitValue();
  const buyBtn = (price, act, id) => `<button class="b" data-act="${act}" data-id="${id}" ${S.money >= price ? '' : 'disabled'}>Buy $${fmt(price)}</button>`;
  let grid = '';
  if (shopTab === 'hats') grid = P.HATS.map(h => `<div class="item"><canvas class="pic" data-kid="me" data-hat="${h.id}" aria-hidden="true"></canvas><h4>${esc(h.name)}</h4><div class="row">${S.hats.includes(h.id) ? (S.look.hat === h.id ? '<button class="b alt" data-act="wear" data-id="">Take off</button>' : `<button class="b go" data-act="wear" data-id="${h.id}">Wear</button>`) : buyBtn(h.price, 'buyhat', h.id)}</div></div>`).join('');
  else grid = P.SHOP.filter(it => tabOf(it) === shopTab).map(it => {
    const owned = (it.perm && S.perms[it.perm]) || (it.decor && S.decor[it.decor]);
    return `<div class="item"><canvas class="pic" data-item="${it.id}" aria-hidden="true"></canvas><h4>${esc(it.name)}</h4><p class="muted" style="margin:0">${esc(it.desc)}</p><div class="row">${owned ? '<span class="tag own">Owned</span>' : buyBtn(it.price, 'buy', it.id)}</div></div>`;
  }).join('');
  return `${ph('Pet Shop', `You have $${fmt(S.money)}.`, 'var(--leaf)')}
    <div class="tabs">${TABS.map(([id, n]) => `<button class="b ${id === shopTab ? 'go' : 'alt'}" data-act="tab" data-id="${id}">${n}</button>`).join('')}</div>
    ${shopTab === 'care' ? `${invRow()}<div class="item sell"><div><h4>Sell your fruit</h4><p class="muted" style="margin:0">${Object.keys(P.FRUIT).map(k => `${FRUIT_ICO[k]} ${S.fruit[k]}`).join(' &nbsp; ')}</p></div><button class="b go" data-act="sellfruit" ${total ? '' : 'disabled'}>${total ? `Sell all for $${pay}` : 'Pick some fruit first'}</button></div>` : ''}
    <div class="grid">${grid}</div>`;
}
function realtyPanel() {
  return `${ph('Home Store', `Buy a home once and keep it forever. Each one adds room for pets, and bigger homes make pets earn more. You have $${fmt(S.money)}.`, 'var(--sun-d)')}
    <div class="grid homes">${P.HOMES.map(h => {
      const own = S.homes.includes(h.id);
      return `<div class="item"><canvas class="pic" data-home="${h.id}" style="height:140px" aria-hidden="true"></canvas><h4>${esc(h.name)}</h4><p class="muted" style="margin:0">${esc(h.blurb)}</p>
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
const HAIRS = ['#1a1414', '#4a2f1b', '#8a4a24', '#c9502c', '#e0b04a', '#9aa0a6', '#ff7fb0', '#a97cff', '#3aa6e0', '#5cc06a'];
const SHIRTS = ['#3a7bd5', '#ff6f59', '#3fae6a', '#ffc93c', '#a97cff', '#2fb5ac', '#ff7fb0', '#f4f4f4', '#3b3b52'];
const PANTS = ['#2b3a55', '#2b2b2b', '#5a4030', '#4a4a6a', '#3a7bd5', '#ff7fb0', '#3fae6a', '#e0a03c'];
function sw(key, list) { return `<div class="swatches">${list.map(c => `<button data-look="${key}" data-c="${c}" style="background:${c}" class="${S.look[key] === c ? 'on' : ''}" aria-label="${key} color ${c}"></button>`).join('')}</div>`; }
function profilePanel() {
  const st = S.stats;
  return `${ph('Me', 'Change how you look and see your stats.', '#ff7fb0')}
    <div class="avatar"><canvas data-kid="me" aria-hidden="true"></canvas><div style="flex:1;min-width:200px">
    <label>Nickname <input id="nameInput" maxlength="16" value="${esc(S.name)}"></label>
    <div class="row"><button class="b ${S.sound ? 'go' : 'alt'}" data-act="sound">Sound ${S.sound ? 'on' : 'off'}</button><button class="b ${S.music ? 'go' : 'alt'}" data-act="music">Music ${S.music ? 'on' : 'off'}</button></div></div></div>
    <h3>Hair style</h3><div class="faces">${P.HAIRSTYLES.map(s => `<button data-look="style" data-c="${s}" class="${S.look.style === s ? 'on' : ''}" aria-label="${s} hair"><canvas data-kid="me" data-style="${s}" aria-hidden="true"></canvas></button>`).join('')}</div>
    <h3>Hat</h3><div class="faces"><button data-look="hat" data-c="" class="${S.look.hat ? '' : 'on'}" aria-label="No hat"><canvas data-kid="me" data-hat="none" aria-hidden="true"></canvas></button>${S.hats.map(h => `<button data-look="hat" data-c="${h}" class="${S.look.hat === h ? 'on' : ''}" aria-label="${esc(P.HATS.find(x => x.id === h).name)}"><canvas data-kid="me" data-hat="${h}" aria-hidden="true"></canvas></button>`).join('')}<button class="plusHat" data-act="hatshop" aria-label="Get more hats">+</button></div>
    <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr));margin-top:14px">
      <div><b>Skin</b>${sw('skin', SKINS)}</div><div><b>Hair</b>${sw('hair', HAIRS)}</div>
      <div><b>Shirt</b>${sw('shirt', SHIRTS)}</div><div><b>Pants</b>${sw('pants', PANTS)}</div>
    </div>
    <h3>Stats</h3>
    <div class="stats">
      <div>Money<b>$${fmt(S.money)}</b></div><div>Level<b>${level()}</b></div><div>Pets caught<b>${st.caught}</b></div>
      <div>Kinds found<b>${albumCount()}/${P.BREEDS.length}</b></div><div>Golden pets<b>${st.golden}</b></div><div>Best streak<b>${st.bestStreak}</b></div>
      <div>Balloons popped<b>${st.balloons}</b></div><div>Presents opened<b>${st.gifts}</b></div><div>Kids helped<b>${st.helped}</b></div>
      <div>Races won<b>${st.wins}/${st.races}</b></div><div>Poop scooped<b>${st.scooped}</b></div><div>Fruit picked<b>${st.picked}</b></div>
      <div>Pets at home<b>${S.pets.length}/${capacity()}</b></div><div>Total earned<b>$${fmt(st.earned)}</b></div>
    </div>
    <h3>How to play</h3>
    <ul class="how">
      <li><b>Move</b> with WASD, the arrow keys, the joystick, or by tapping.</li>
      <li><b>Catch</b> pets by walking up to them. Your net does it by itself. Catch several in a row for a streak bonus.</li>
      <li><b>Jump</b> with Space to pop balloons and hop over fences. Trampolines and giant mushrooms bounce you sky high.</li>
      <li><b>Dash</b> with Shift to catch fast pets. <b>Toss a treat</b> with Q and pets come running.</li>
      <li><b>Take care</b> of pets at home. Happy pets earn money, and pets that love you earn even more.</li>
      <li><b>Pick a buddy</b> pet to walk with you. Every animal has its own power.</li>
      <li><b>Explore</b> the beach and the woods. Some pets only come out at night, in the rain, in the snow or after a rainbow.</li>
      <li><b>Join in</b> when the town has a parade, a present drop or a golden pet, and race your pets at the beach.</li>
    </ul>
    <h3>Back up your progress</h3>
    <p class="muted">Your progress is saved in this browser. Copy this code to move it to another device.</p>
    <textarea id="saveCode" readonly>${esc(btoa(unescape(encodeURIComponent(JSON.stringify(S)))))}</textarea>
    <div class="row" style="margin-top:6px">
      <button class="b" data-act="copysave">Copy code</button>
      <button class="b alt" data-act="loadsave">Load a code</button>
      <button class="b red" data-act="reset">Start over</button>
    </div>`;
}
function bindProfile() { $('nameInput').addEventListener('change', e => { S.name = e.target.value.trim().slice(0, 16) || S.name; sendLook(); hud(); }); }

let confirmReset = false, confirmGo = 0;
body.addEventListener('click', async e => {
  const b = e.target.closest('[data-act],[data-look]'); if (!b) return;
  if (b.dataset.look) { S.look[b.dataset.look] = b.dataset.c; SND.play('pick'); sendLook(); hud(); openPanel('profile'); return; }
  const act = b.dataset.act, id = b.dataset.id;
  const pet = id && S.pets.find(p => p.id === +id);
  if (!['feed', 'wash', 'play', 'treat', 'talk', 'buy', 'buyhat', 'buyhome'].includes(act)) SND.play('click');
  switch (act) {
    case 'feed': case 'wash': case 'play': case 'treat': case 'talk': if (pet) care(pet, act); break;
    case 'buddy': if (pet) {
      const on = S.buddy !== pet.id; S.buddy = on ? pet.id : null; refreshBuddy(); sendLook(); if (on) { quest('buddy', 1); SND.voice(P.BREEDS[pet.b].species); toast(`${pet.name} is your buddy now! ${P.PERKS[P.BREEDS[pet.b].species]}`); } else toast(`${pet.name} will wait for you at home.`); hud(); openPanel('home');
    } break;
    case 'rename': if (pet) { const n = (prompt('A new name for ' + pet.name + ':', pet.name) || '').replace(/\s+/g, ' ').trim().slice(0, 14); if (n) { pet.name = n; save(); openPanel('home'); } } break;
    case 'collar': if (pet && S.inv.collars) { S.inv.collars--; pet.collar = true; save(); openPanel('home'); } break;
    case 'release': if (pet) {
      if (confirmGo !== pet.id) { confirmGo = pet.id; b.textContent = `Really let ${pet.name} go?`; setTimeout(() => { confirmGo = 0; if (b.isConnected) b.textContent = 'Let go'; }, 3500); break; }
      confirmGo = 0; S.pets = S.pets.filter(p => p !== pet); if (S.buddy === pet.id) { refreshBuddy(); sendLook(); } toast(`${pet.name} ran back into the city. Bye!`); save(); openPanel('home');
    } break;
    case 'move': if (pet) {
      const free = S.homes.filter(h => h !== pet.home && S.pets.filter(p => p.home === h).length < homeOf(h).cap);
      if (!free.length) { toast('Your other homes are full.'); break; }
      pet.home = free[0]; toast(`${pet.name} moved to your ${homeOf(pet.home).name}.`); save(); openPanel('home');
    } break;
    case 'view': homeView = id; openPanel('home'); break;
    case 'tab': shopTab = id; openPanel('shop'); break;
    case 'hatshop': shopTab = 'hats'; openPanel('shop'); break;
    case 'buy': {
      const it = P.SHOP.find(i => i.id === id); if (!it || S.money < it.price || (it.perm && S.perms[it.perm]) || (it.decor && S.decor[it.decor])) break;
      S.money -= it.price; SND.play('buy');
      if (it.gives) for (const k in it.gives) S.inv[k] += it.gives[k];
      if (it.perm) { S.perms[it.perm] = true; sendLook(); }
      if (it.decor) S.decor[it.decor] = true;
      toast(`You bought ${it.name}!`); hud(); save(); openPanel('shop'); break;
    }
    case 'buyhat': { const h = P.HATS.find(i => i.id === id); if (!h || S.money < h.price || S.hats.includes(h.id)) break; S.money -= h.price; S.hats.push(h.id); S.look.hat = h.id; SND.play('buy'); sendLook(); toast(`You bought the ${h.name.toLowerCase()}! Looking good.`); hud(); openPanel('shop'); break; }
    case 'wear': S.look.hat = S.hats.includes(id) ? id : ''; sendLook(); hud(); openPanel('shop'); break;
    case 'sellfruit': { const n = Object.values(S.fruit).reduce((x, y) => x + y, 0), pay = fruitValue(); S.fruit = { apple: 0, orange: 0, coconut: 0, berry: 0 }; SND.play('buy'); addMoney(pay); toast(`Sold ${n} fruit for $${pay}.`); save(); openPanel('shop'); break; }
    case 'buyhome': {
      const h = homeOf(id); if (!h || S.money < h.price || S.homes.includes(id)) break;
      S.money -= h.price; S.homes.push(id); S.activeHome = id; homeView = id; SND.play('level');
      toast(`You bought the ${h.name}! It is yours forever.`); hud(); save(); openPanel('realty'); break;
    }
    case 'main': S.activeHome = id; save(); openPanel('realty'); break;
    case 'ride': ride(id); break;
    case 'cup': raceCup = id; openPanel('race'); break;
    case 'racer': racePet = +id; openPanel('race'); break;
    case 'race': startRace(); break;
    case 'sound': S.sound = !S.sound; soundUI(); save(); openPanel('profile'); break;
    case 'music': S.music = !S.music; soundUI(); save(); openPanel('profile'); break;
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
      try { const s = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if (s.v !== 1) throw 0; const t = tidy(s); noSave = true; localStorage.setItem(SAVE_KEY, JSON.stringify(t)); location.reload(); }
      catch { toast('That code did not work.'); }
      break;
    }
    case 'reset':
      if (!confirmReset) { confirmReset = true; b.textContent = 'Tap again to erase everything'; setTimeout(() => { confirmReset = false; if (b.isConnected) b.textContent = 'Start over'; }, 4000); break; }
      noSave = true; localStorage.removeItem(SAVE_KEY); location.reload(); break;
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
// The start screen is a little cartoon: a parade of pets runs through the hills.
const PARADE = ['Corgi', 'Red Panda', 'Parakeet', 'Holland Lop', 'Tree Frog', 'Dalmatian', 'Little Penguin', 'Tabby', 'Red Fox', 'Rainbow Unicorn', 'Syrian', 'Capybara', 'Pink Axolotl', 'Husky', 'Forest Hedgehog', 'Box Turtle'];
function drawStart(t) {
  const el = $('startArt'), w = innerWidth, h = innerHeight; if ($('start').hidden) return; if (el.width !== Math.round(w * DPR) || el.height !== Math.round(h * DPR)) { el.width = Math.round(w * DPR); el.height = Math.round(h * DPR); }
  const c = el.getContext('2d'), k = clamp(Math.min(w / 700, h / 640), 0.62, 1.5); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, h * 0.8); g.addColorStop(0, '#42b4fb'); g.addColorStop(1, '#d6f5ff'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.save(); c.translate(w * 0.5, h * 0.62); c.rotate(t * 0.05); for (let i = 0; i < 14; i++) { c.rotate(Math.PI / 7); c.beginPath(); c.moveTo(0, 0); c.lineTo(-w * 0.13, -Math.max(w, h)); c.lineTo(w * 0.13, -Math.max(w, h)); c.closePath(); c.fillStyle = 'rgba(255,255,255,.17)'; c.fill(); } c.restore();
  c.save(); c.translate(w * 0.86, h * 0.15); c.rotate(t * 0.15); for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); A.poly(c, [[-9 * k, -50 * k], [0, -72 * k], [9 * k, -50 * k]], '#ffd23f', 2.6); } c.rotate(-t * 0.15); A.blob(c, 0, 0, 43 * k, 43 * k, '#ffe14a'); c.restore();
  for (let i = 0; i < 5; i++) { const x = ((i * w * 0.31 + t * (9 + i * 2)) % (w + 260)) - 130, y = h * (0.08 + (i * 0.37 % 0.26)), q = k * (0.8 + (i % 3) * 0.25); A.puff(c, [[x - 34 * q, y, 20 * q], [x, y - 13 * q, 28 * q], [x + 38 * q, y, 20 * q], [x, y + 5 * q, 21 * q]], '#fff', { shade: '#cfeafb', hl: 0 }); }
  const gy = h * 0.83; A.E(c, w * 0.16, gy + 40 * k, w * 0.5, h * 0.26, '#6fce5f', 3); A.E(c, w * 0.88, gy + 50 * k, w * 0.55, h * 0.3, '#82d968', 3);
  const house = (b, x, y, q) => { const s = A.buildingSprite(b); c.drawImage(s.cv, x - s.w * q / 2, y - (s.h - 50) * q, s.w * q, s.h * q); };
  house(HOME_PICS.pool, w * 0.1, gy - 26 * k, 0.72 * k); house(HOME_PICS.town, w * 0.9, gy - 32 * k, 0.76 * k);
  const tree = (id, x, y, kind, fruit) => { c.save(); c.translate(x, y); c.scale(k * 1.1, k * 1.1); A.drawTree(c, { id, x: 0, y: 0, kind, fruit }, t, true, false, false, 0); c.restore(); };
  tree(4, w * 0.24, gy - 10 * k, 'fruit', 'apple'); tree(3, w * 0.77, gy - 6 * k, 'blossom', null); tree(8, w * -0.005, gy + 4 * k, 'pine', null); tree(6, w * 1.0, gy + 6 * k, 'oak', null);
  c.fillStyle = '#8fdb63'; c.fillRect(0, gy, w, h); c.fillStyle = A.OUT; c.fillRect(0, gy - 1.5, w, 3); c.fillStyle = '#ffd99a'; c.fillRect(0, gy + h * 0.055, w, h * 0.07); c.fillStyle = 'rgba(59,33,64,.25)'; c.fillRect(0, gy + h * 0.055, w, 3); c.fillRect(0, gy + h * 0.125, w, 3);
  for (let i = 0; i < w / 60; i++) { const q = A.hash(i, 3); A.flower(c, i * 62 + q * 30, gy + h * (i % 2 ? 0.032 : 0.15) + q * 6, ['#fff', '#ffd23f', '#ff8fb8'][i % 3], 1.7 * k); }
  // the parade, with a kid chasing it
  const gap = 118 * k, len = gap * (PARADE.length + 2), y = gy + h * 0.105;
  const at = i => ((t * 92 * k - i * gap) % len + len * 2) % len - gap;
  c.save(); c.translate(at(PARADE.length), y); c.scale(1.12 * k, 1.12 * k); A.drawKid(c, 0, 0, { ...S.look, tool: 'net' }, 1, t * 11, true, t, { tool: 'net', swing: (t % 2.4) < 0.4 ? 1 - (t % 2.4) / 0.4 : 0 }); c.restore();
  PARADE.forEach((n, i) => { const x = at(i); if (x < w + 90) A.drawAnimal(c, x, y, P.BREEDS[breedNamed(n)], 1, true, t + i, { scale: 1.42 * k, mood: 'happy', collar: COLLARS[i % 5] }); });
  for (let i = 0; i < 3; i++) A.drawBalloon(c, w * [0.06, 0.94, 0.3][i], h * [0.42, 0.4, 0.2][i] + Math.sin(t * 1.4 + i * 2) * 10, BAL[i * 2], t, 1.5 * k);
}
function begin() {
  if (started) return;
  const n = $('startName').value.trim().slice(0, 16);
  if (!n) { $('startName').focus(); $('startName').classList.add('shake'); setTimeout(() => $('startName').classList.remove('shake'), 500); toast('Pick a nickname first.'); return; }
  S.name = n; save(); SND.init(); SND.play('go');
  $('start').hidden = true; document.body.classList.add('playing'); $('startName').blur(); started = true; last = performance.now(); skipDone();
  refreshBuddy(); moveCamera(0, true); connect(); hud(); paintMenuIcons(); drawPortrait(); drawMini();
  if (offlineReport && offlineReport.earned > 0) {
    addMoney(offlineReport.earned);
    const r = offlineReport, hrs = r.hours >= 1 ? `${Math.floor(r.hours)} hour${r.hours >= 2 ? 's' : ''}` : `${Math.max(1, Math.round(r.hours * 60))} minutes`;
    panelOpen = 'report';
    body.innerHTML = `${ph('Welcome back!', '', 'var(--leaf)')}<p>You were away for ${hrs}. Jo the babysitter looked after your pets.</p>
      <div class="stats"><div>Money earned<b>$${fmt(r.earned)}</b></div><div>Meals Jo gave<b>${r.fed}</b></div><div>Baths<b>${r.washed}</b></div><div>Play times<b>${r.played}</b></div></div>
      ${r.capped ? `<p class="muted">Pets earn for up to ${OFFLINE_CAP_H} hours while you are offline.</p>` : ''}
      ${giftReady() ? '<p>A new daily present is waiting in front of your home!</p>' : ''}
      <button class="b go" id="thanks">Thanks, Jo!</button>`;
    $('panel').hidden = false; $('thanks').onclick = closePanel;
  } else if (!S.stats.caught) {
    splash('Welcome to Pawville!', 'Pets are loose all over town. Follow the green arrow and walk up to one!', '🐾');
  } else if (giftReady()) toast('A new daily present is waiting in front of your home!');
  offlineReport = null;
}
$('startBtn').addEventListener('click', begin);
$('startName').addEventListener('keydown', e => { if (e.key === 'Enter') begin(); });
if (/[?&]debug\b/.test(location.search)) window.__paw = { pace, skip: n => (skew += n), me, cam, animals, npcs, balloons, gifts, get S() { return S; }, get event() { return event; }, openPanel, closePanel, ride, jump, dash, toss, send, onMsg, startRace, talkNpc, refreshBuddy, hud, addMoney };
hud();
requestAnimationFrame(frame);
}
