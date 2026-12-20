// Pawville server: serves the game, runs shared animal roaming and chat,
// and creates Whereby video rooms (the API key never reaches the browser).
const path = require('path');
const http = require('http');
const express = require('express');
const { WebSocketServer } = require('ws');
const PAW = require('./public/data.js');

const PORT = process.env.PORT || 3000;
const WHEREBY_API_KEY = process.env.WHEREBY_API_KEY || '';
const LOBBY = 'TOWN';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '4kb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '5m' }));
app.get('/healthz', (req, res) => res.send('ok'));

// ---------- Chat filter (kid-safe) ----------
const BAD = ['fuck', 'shit', 'bitch', 'cunt', 'dick', 'pussy', 'asshole', 'bastard', 'slut', 'whore', 'nigger', 'nigga', 'faggot', 'retard', 'porn', 'sex', 'kill yourself', 'kys'];
function clean(text, max) {
  let t = String(text || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
  t = t.replace(/https?:\/\/\S+|www\.\S+|\S+\.(com|net|org|io|gg|ly|me|tv|xyz)\b\S*/gi, '[link removed]');
  t = t.replace(/(\d[\s-.()]*){7,}/g, '[number removed]');
  t = t.replace(/\S+@\S+\.\S+/g, '[email removed]');
  for (const w of BAD) t = t.replace(new RegExp('\\b' + w.split('').join('[^a-z]?'), 'gi'), m => '*'.repeat(m.length));
  return t;
}
const EMOTES = ['wave', 'heart', 'laugh', 'wow', 'dance', 'sad', 'thumbs', 'paw'];

// ---------- Rooms ----------
const rooms = new Map(); // code -> room
const start = Date.now() - PAW.DAY_LENGTH * 0.1 * 1000; // begin in the morning
const clock = () => (Date.now() - start) / 1000;
let nextId = 1;

function makeRoom(code) {
  const room = { code, players: new Map(), animals: new Map(), poops: new Map(), video: null, weather: 'sunny', weatherUntil: clock() + (+process.env.WEATHER_SECONDS || 150) };
  rooms.set(code, room);
  return room;
}

function openSpot(flying) {
  for (let i = 0; i < 50; i++) {
    const x = 60 + Math.random() * (PAW.W - 120), y = 60 + Math.random() * (PAW.H - 120);
    if (!PAW.blocked(x, y, 20, flying)) return { x, y };
  }
  return { x: 1025, y: 725 };
}

function spawnAnimal(room, night) {
  const pool = PAW.BREEDS.filter(b => night || !b.night);
  let total = 0;
  const weights = pool.map(b => { const w = (b.rare ? 0.3 : 1) * (b.night && night ? 2 : 1); total += w; return w; });
  let r = Math.random() * total, breed = pool[0];
  for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) { breed = pool[i]; break; } }
  const flying = PAW.SPECIES[breed.species].flies;
  const p = openSpot(flying);
  const a = { id: nextId++, b: breed.i, x: p.x, y: p.y, tx: p.x, ty: p.y, wait: Math.random() * 3, poopIn: 30 + Math.random() * 60, flee: false };
  room.animals.set(a.id, a);
}

const WEATHER_TEST = +process.env.WEATHER_SECONDS || 0; // only for testing
const TARGET_ANIMALS = 34, MAX_POOP = 25, TICK = 100;

function nextWeather(cur) {
  const opts = Object.entries(PAW.WEATHER_ODDS).filter(([w]) => w !== cur);
  let r = Math.random() * opts.reduce((n, [, o]) => n + o, 0);
  for (const [w, o] of opts) if ((r -= o) <= 0) return w;
  return 'sunny';
}

function stepRoom(room, dt) {
  const now = clock(), night = PAW.isNight(now);
  // the weather changes by itself every 2 to 4 minutes
  if (now > room.weatherUntil) {
    room.weather = nextWeather(room.weather);
    room.weatherUntil = now + (WEATHER_TEST || 120 + Math.random() * 120);
  }
  const wSpeed = PAW.WEATHER[room.weather].speed;
  // night animals go home at sunrise
  if (!night) for (const [id, a] of room.animals) if (PAW.BREEDS[a.b].night) room.animals.delete(id);
  while (room.animals.size < TARGET_ANIMALS) spawnAnimal(room, night);

  const players = [...room.players.values()].filter(p => p.ready);
  for (const a of room.animals.values()) {
    const br = PAW.BREEDS[a.b], sp = PAW.SPECIES[br.species];
    // closest player
    let near = null, nd = 1e9;
    for (const p of players) { const d = Math.hypot(p.x - a.x, p.y - a.y); if (d < nd) { nd = d; near = p; } }
    // pets wander slowly and only run when you get quite close (easier to catch)
    let speed = br.speed * 0.32 * wSpeed;
    a.flee = false;
    if (near && nd < 115) {
      a.flee = true; speed = br.speed * 0.7 * wSpeed;
      const dx = a.x - near.x, dy = a.y - near.y, l = Math.hypot(dx, dy) || 1;
      a.tx = a.x + dx / l * 120 + (Math.random() - 0.5) * 60;
      a.ty = a.y + dy / l * 120 + (Math.random() - 0.5) * 60;
      a.wait = 0;
    } else if (a.wait > 0) { a.wait -= dt; continue; }
    const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
    if (d < 6) {
      a.wait = Math.random() * 3;
      const ang = Math.random() * Math.PI * 2, len = 80 + Math.random() * 260;
      a.tx = a.x + Math.cos(ang) * len; a.ty = a.y + Math.sin(ang) * len;
      continue;
    }
    const step = Math.min(d, speed * dt);
    const nx = a.x + dx / d * step, ny = a.y + dy / d * step;
    if (!PAW.blocked(nx, ny, 14, sp.flies)) { a.x = nx; a.y = ny; }
    else if (!PAW.blocked(nx, a.y, 14, sp.flies)) { a.x = nx; a.ty = a.y; }
    else if (!PAW.blocked(a.x, ny, 14, sp.flies)) { a.y = ny; a.tx = a.x; }
    else { a.tx = a.x - dx; a.ty = a.y - dy; }
    // dogs poop now and then
    if (sp.poops && (a.poopIn -= dt) <= 0) {
      a.poopIn = 45 + Math.random() * 75;
      if (room.poops.size < MAX_POOP) {
        const p = { id: nextId++, x: Math.round(a.x - 10), y: Math.round(a.y + 8) };
        room.poops.set(p.id, p);
        broadcast(room, { t: 'poop', p });
      }
    }
  }
}

function snapshot(room) {
  return {
    t: 'tick', c: Math.round(clock() * 10) / 10, w: room.weather, wl: Math.max(0, Math.round(room.weatherUntil - clock())),
    a: [...room.animals.values()].map(a => [a.id, a.b, Math.round(a.x), Math.round(a.y), a.flee ? 1 : 0]),
    p: [...room.players.values()].filter(p => p.ready).map(p => [p.id, Math.round(p.x), Math.round(p.y), p.dir]),
  };
}

function send(ws, msg) { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); }
function broadcast(room, msg, except) {
  const s = JSON.stringify(msg);
  for (const p of room.players.values()) if (p.ws !== except && p.ws.readyState === 1) p.ws.send(s);
}
function publicPlayer(p) { return { id: p.id, name: p.name, look: p.look, level: p.level }; }

setInterval(() => {
  for (const room of rooms.values()) {
    stepRoom(room, TICK / 1000);
    broadcast(room, snapshot(room));
  }
}, TICK);

// ---------- WebSocket ----------
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });

function validCode(c) { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); return c.length >= 4 ? c : LOBBY; }
function cleanLook(l) {
  const col = v => (/^#[0-9a-f]{6}$/i.test(v) ? v : '#888888');
  l = l || {};
  return { skin: col(l.skin), hair: col(l.hair), shirt: col(l.shirt), pants: col(l.pants), style: ['short', 'long', 'curly', 'bun', 'cap'].includes(l.style) ? l.style : 'short', tool: PAW.TOOLS[l.tool] ? l.tool : 'net' };
}

wss.on('connection', ws => {
  const me = { id: nextId++, ws, x: 400, y: 1180, dir: 1, name: 'Kid', look: cleanLook(), level: 1, room: null, ready: false, msgTimes: [], chatTimes: [] };

  function leave() {
    const room = me.room; if (!room) return;
    room.players.delete(me.id);
    broadcast(room, { t: 'left', id: me.id });
    if (room.players.size === 0 && room.code !== LOBBY) rooms.delete(room.code);
    me.room = null; me.ready = false;
  }

  ws.on('message', raw => {
    // simple flood protection
    const now = Date.now();
    me.msgTimes = me.msgTimes.filter(t => now - t < 1000); me.msgTimes.push(now);
    if (me.msgTimes.length > 40) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;

    if (m.t === 'join') {
      leave();
      const code = validCode(m.room);
      const room = rooms.get(code) || makeRoom(code);
      me.name = clean(m.name, 16) || 'Kid';
      me.look = cleanLook(m.look);
      me.level = Math.max(1, Math.min(999, m.level | 0));
      me.x = 400 + Math.random() * 60; me.y = 1180;
      me.room = room; me.ready = true;
      room.players.set(me.id, me);
      send(ws, {
        t: 'welcome', id: me.id, room: code, lobby: code === LOBBY, video: !!WHEREBY_API_KEY && code !== LOBBY,
        players: [...room.players.values()].map(publicPlayer), poops: [...room.poops.values()],
      });
      broadcast(room, { t: 'joined', player: publicPlayer(me) }, ws);
      return;
    }
    const room = me.room; if (!room) return;

    switch (m.t) {
      case 'pos': {
        const x = +m.x, y = +m.y;
        if (Number.isFinite(x) && Number.isFinite(y)) {
          // no teleporting: allow at most ~ one second of fast running per message
          const d = Math.hypot(x - me.x, y - me.y);
          if (d < 400) { me.x = Math.max(0, Math.min(PAW.W, x)); me.y = Math.max(0, Math.min(PAW.H, y)); }
        }
        me.dir = m.dir === -1 ? -1 : 1;
        break;
      }
      case 'look': {
        me.look = cleanLook(m.look); me.name = clean(m.name, 16) || me.name; me.level = Math.max(1, Math.min(999, m.level | 0));
        broadcast(room, { t: 'look', player: publicPlayer(me) });
        break;
      }
      case 'catch': {
        const a = room.animals.get(m.id | 0);
        const reach = (PAW.TOOLS[m.tool] || PAW.TOOLS.net).reach;
        if (!a || Math.hypot(a.x - me.x, a.y - me.y) > reach + 40) { send(ws, { t: 'miss', id: m.id }); break; }
        room.animals.delete(a.id);
        send(ws, { t: 'caught', id: a.id, b: a.b });
        broadcast(room, { t: 'gone', id: a.id, by: me.id, b: a.b }, ws);
        break;
      }
      case 'scoop': {
        const p = room.poops.get(m.id | 0);
        if (!p || Math.hypot(p.x - me.x, p.y - me.y) > 120) break;
        room.poops.delete(p.id);
        send(ws, { t: 'scooped', id: p.id, mine: true });
        broadcast(room, { t: 'scooped', id: p.id }, ws);
        break;
      }
      case 'chat': {
        me.chatTimes = me.chatTimes.filter(t => now - t < 10000); me.chatTimes.push(now);
        if (me.chatTimes.length > 6) { send(ws, { t: 'system', text: 'Slow down! Wait a few seconds before chatting again.' }); break; }
        const text = clean(m.text, 120);
        if (text) broadcast(room, { t: 'chat', id: me.id, name: me.name, text });
        break;
      }
      case 'emote': {
        if (EMOTES.includes(m.e)) broadcast(room, { t: 'emote', id: me.id, e: m.e });
        break;
      }
    }
  });
  ws.on('close', leave);
  ws.on('error', leave);
});

// ---------- Whereby video rooms ----------
const videoHits = new Map();
app.post('/api/video', async (req, res) => {
  const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;
  const now = Date.now();
  const hits = (videoHits.get(ip) || []).filter(t => now - t < 60000); hits.push(now); videoHits.set(ip, hits);
  if (hits.length > 10) return res.status(429).json({ error: 'Too many requests. Try again in a minute.' });
  if (!WHEREBY_API_KEY) return res.status(503).json({ error: 'Video chat is not set up on this server yet.' });

  const code = validCode(req.body && req.body.room);
  const room = rooms.get(code);
  if (code === LOBBY) return res.status(403).json({ error: 'Video chat only works in private rooms with friends.' });
  if (!room || room.players.size === 0) return res.status(404).json({ error: 'Join the room first.' });

  // reuse the room's meeting while it is still valid
  if (room.video && room.video.ends - now > 10 * 60000) return res.json({ url: room.video.url });
  try {
    const ends = now + 4 * 3600000;
    const r = await fetch((process.env.WHEREBY_API_BASE || 'https://api.whereby.dev/v1') + '/meetings', {
      method: 'POST',
      headers: { Authorization: `Bearer ${WHEREBY_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ endDate: new Date(ends).toISOString(), roomMode: 'normal', roomNamePrefix: 'pawville', fields: [] }),
    });
    if (!r.ok) { console.error('Whereby error', r.status, await r.text()); return res.status(502).json({ error: 'Could not start video chat. Try again soon.' }); }
    const data = await r.json();
    room.video = { url: data.roomUrl, ends };
    res.json({ url: data.roomUrl });
  } catch (e) {
    console.error('Whereby request failed', e);
    res.status(502).json({ error: 'Could not reach the video service.' });
  }
});

makeRoom(LOBBY);
server.listen(PORT, () => console.log(`Pawville running on http://localhost:${PORT}`));
