// Pawville server: serves the game, runs the shared towns and chat,
// and creates Whereby video rooms (the API key never reaches the browser).
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const { WebSocketServer } = require('ws');
const { playRoom } = require('./room-rules.js');

const PORT = process.env.PORT || 3000;
const WHEREBY_API_KEY = process.env.WHEREBY_API_KEY || '';
const FULL = 8, QUIET = 120000, MAX_ROOMS = 2000;

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '4kb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
// Browsers check for a newer version each time, so a deploy never mixes old and new files.
app.use(express.static(path.join(__dirname, 'public'), { setHeaders: res => res.setHeader('Cache-Control', 'no-cache') }));
app.get('/healthz', (req, res) => res.send('ok'));

// ---------- Chat filter (kid-safe) ----------
const BAD = ['fuck', 'shit', 'bitch', 'cunt', 'dick', 'pussy', 'asshole', 'bastard', 'slut', 'whore', 'nigger', 'nigga', 'faggot', 'retard', 'porn', 'sex', 'kill yourself', 'kys'];
const BAD_WORDS = BAD.map(w => new RegExp('(?<!\\p{L})' + w.split('').join('[^\\p{L}]?'), 'giu'));
function clean(text) {
  let t = String(text || '');
  t = t.replace(/\S+@\S+\.\S+/g, '[email removed]');
  t = t.replace(/https?:\/\/\S+|www\.\S+|\S+\.(com|net|org|io|gg|ly|me|tv|xyz)\b\S*/gi, '[link removed]');
  t = t.replace(/(\d[\s-.()]*){7,}/g, '[number removed]');
  for (const w of BAD_WORDS) t = t.replace(w, m => '*'.repeat(m.length));
  return Array.from(t).slice(0, 100).join('');
}
const cleanName = name => (typeof name === 'string' && clean(name) !== name ? 'Friend' : name);

// ---------- Towns and rooms ----------
const rooms = new Map(); // code -> { code, public, state, poses, video }
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode() {
  for (;;) {
    const code = Array.from(crypto.randomBytes(8), n => ALPHABET[n % 32]).join('');
    if (!rooms.has(code)) return code;
  }
}
function makeRoom(isPublic) {
  const code = newCode();
  const room = { code, state: { public: isPublic, last: 0, messages: [], players: [] }, poses: new Map(), video: null };
  rooms.set(code, room);
  return room;
}
const here = (room, now = Date.now()) => room.state.players.filter(p => p.active > now - QUIET).length;
// Fill the busiest public town that still has a seat, so nobody walks around alone.
function openTown() {
  return [...rooms.values()].filter(r => r.state.public && here(r) < FULL).sort((a, b) => here(b) - here(a))[0] || makeRoom(true);
}
setInterval(() => {
  for (const [code, room] of rooms) if (!here(room)) rooms.delete(code);
}, 15000).unref();

const no = (status, error) => ({ status, body: { error } });
function handle(op, data, who) {
  const now = Date.now();
  if (!data || typeof data !== 'object' || Array.isArray(data)) return no(400, 'Something went wrong. Try again.');
  let room, token = data.token;
  if (op === 'create' || op === 'join' || op === 'town') {
    if (!allow('enter' + who, 40, 60000)) return no(429, 'Too many tries. Wait a minute and try again.');
    if (op !== 'join' && rooms.size >= MAX_ROOMS) return no(503, 'The server is full right now. Try again soon.');
    room = op === 'create' ? makeRoom(false) : op === 'town' ? openTown() : rooms.get(data.code);
    if (!room) return no(404, 'That room isn’t open. Check the code with your friend.');
    token = crypto.randomBytes(24).toString('base64url');
    data = { ...data, code: room.code, name: cleanName(data.name) };
    op = here(room, now) ? 'join' : 'create';
  } else {
    room = rooms.get(data.code);
    if (!room || typeof token !== 'string') return no(410, 'Your room session ended. Join again to keep playing.');
    if (op === 'send') {
      if (!allow('chat' + token, 6, 10000)) return no(429, 'Slow down! Wait a few seconds before chatting again.');
      data = { ...data, text: clean(data.text) };
    }
  }
  const out = playRoom(room.state, room.poses, data, op, now, token);
  if (out.body.world) out.body.world.video = !!WHEREBY_API_KEY && !room.state.public;
  if (op === 'leave') {
    const seats = new Set(room.state.players.map(p => p.ref));
    for (const ref of room.poses.keys()) if (!seats.has(ref)) room.poses.delete(ref);
    if (!room.state.players.length) rooms.delete(room.code);
  }
  if (out.body.error && !here(room)) rooms.delete(room.code);
  return out;
}

// Simple counters: at most `max` hits per key in `span` milliseconds.
const hits = new Map();
function allow(key, max, span) {
  const now = Date.now(), list = (hits.get(key) || []).filter(t => now - t < span);
  if (list.length >= max) return false;
  list.push(now); hits.set(key, list);
  return true;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, list] of hits) if (now - list[list.length - 1] > 60000) hits.delete(k);
}, 60000).unref();

const address = req => String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
// Only pages from this site may talk to it.
function sameSite(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}
const OPS = ['create', 'join', 'town', 'poll', 'leave', 'send', 'claim', 'sky'];

// Plain requests, for networks that block WebSockets.
app.post('/rooms/:op', (req, res) => {
  if (!sameSite(req) || req.headers['x-room-client'] !== '1') return res.status(403).json({ error: 'Open the game from its own page to play together.' });
  if (!OPS.includes(req.params.op)) return res.status(404).json({ error: 'Unknown action.' });
  if (!allow('http' + address(req), 1200, 10000)) return res.status(429).json({ error: 'Please slow down.' });
  const out = handle(req.params.op, req.body, address(req));
  res.setHeader('Cache-Control', 'no-store');
  res.status(out.status || 200).json(out.body);
});

// ---------- WebSocket: the same actions over one open connection ----------
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096, verifyClient: ({ req }) => sameSite(req) });
wss.on('connection', (ws, req) => {
  const who = address(req);
  let times = [], seat = null;
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', raw => {
    const now = Date.now();
    times = times.filter(t => now - t < 1000); times.push(now);
    if (times.length > 45) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || !Number.isSafeInteger(m.n) || !OPS.includes(m.op)) return;
    const out = handle(m.op, m.data, who);
    if (out.body.token) seat = { code: out.body.code, token: out.body.token };
    if (m.op === 'leave') seat = null;
    if (ws.readyState === 1) ws.send(JSON.stringify({ n: m.n, status: out.status || 200, body: out.body }));
  });
  // Keep a dropped player's seat for ten seconds in case they come right back.
  ws.on('close', () => {
    const p = seat && rooms.get(seat.code)?.state.players.find(p => p.token === seat.token);
    if (p) p.active = Math.min(p.active, Date.now() - QUIET + 10000);
  });
  ws.on('error', () => {});
});
setInterval(() => {
  for (const ws of wss.clients) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; ws.ping(); }
}, 30000).unref();

// ---------- Whereby video rooms ----------
app.post('/api/video', async (req, res) => {
  if (!sameSite(req)) return res.status(403).json({ error: 'Open the game from its own page.' });
  if (!allow('video' + address(req), 10, 60000)) return res.status(429).json({ error: 'Too many requests. Try again in a minute.' });
  if (!WHEREBY_API_KEY) return res.status(503).json({ error: 'Video chat is not set up on this server yet.' });

  const now = Date.now(), { code, token } = req.body || {}, room = rooms.get(code);
  if (!room || !room.state.players.some(p => p.token === token)) return res.status(404).json({ error: 'Join the room first.' });
  if (room.state.public) return res.status(403).json({ error: 'Video chat only works in private rooms with friends.' });

  // reuse the room's meeting while it is still valid, and never start two at once
  if (room.video && room.video.ends - now > 10 * 60000) return res.json({ url: room.video.url });
  try {
    room.starting ||= startMeeting(now).finally(() => { room.starting = null; });
    const video = await room.starting;
    if (!video) return res.status(502).json({ error: 'Could not start video chat. Try again soon.' });
    room.video = video;
    res.json({ url: video.url });
  } catch (e) {
    console.error('Whereby request failed', e);
    res.status(502).json({ error: 'Could not reach the video service.' });
  }
});
async function startMeeting(now) {
  const ends = now + 4 * 3600000;
  const r = await fetch((process.env.WHEREBY_API_BASE || 'https://api.whereby.dev/v1') + '/meetings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${WHEREBY_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ endDate: new Date(ends).toISOString(), roomMode: 'normal', roomNamePrefix: 'pawville', fields: [] }),
  });
  if (!r.ok) { console.error('Whereby error', r.status, await r.text()); return null; }
  return { url: (await r.json()).roomUrl, ends };
}

app.use((err, req, res, next) => { res.status(err.status || 500).json({ error: 'Something went wrong. Try again.' }); });

server.listen(PORT, () => console.log(`Pawville running on http://localhost:${PORT}`));
