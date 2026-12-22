// Optional multiplayer host. Run with "node server.cjs" beside the bundled index.html.
// Sessions, invite codes and recent messages exist only in memory.
'use strict';
const http = require('node:http');
const { readFile } = require('node:fs');
const { join } = require('node:path');
const { randomUUID, randomInt } = require('node:crypto');

const rooms = new Map();
const attempts = new Map();
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const idleTime = 120000;
const rateWindow = 60000;
const makeCode = () => Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]).join('');
const rules = import('./room-engine.mjs');
function prune(room, now) {
  room.players=room.players.filter(p=>p.active>now-idleTime);
  const refs=new Set(room.players.map(p=>p.ref));
  for(const ref of room.poses.keys())if(!refs.has(ref))room.poses.delete(ref);
  if(!room.players.length)rooms.delete(room.code)
}
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) prune(room, now);
  for (const [ip, a] of attempts) if (now - a.start > rateWindow) attempts.delete(ip);
}, 30000).unref();

async function handle(op, data, ip, res) {
  const {default:playRoom}=await rules;
  const reply = (body, status = 200) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(body));
  };
  const fail = (status, error) => reply({ error }, status);
  if (!data || typeof data !== 'object' || Array.isArray(data)) return fail(400, 'Invalid request.');
  const now = Date.now();
  let room = rooms.get(data.code);
  if (room) {
    prune(room, now);
    if (!room.players.length) room = null;
  }
  if (op === 'create' || op === 'join') {
    let a = attempts.get(ip);
    if (!a || now - a.start > rateWindow) attempts.set(ip, a = { start: now, count: 0 });
    if (++a.count > 60) return fail(429, 'Take a short break before joining another room.');
    if (op === 'create') {
      if (rooms.size >= 300) return fail(503, 'All rooms are busy. Try again soon.');
      let code;
      do { code = makeCode(); } while (rooms.has(code));
      room = { code, players: [], messages: [], last: 0, poses: new Map() };
    } else if (!room) return fail(404, 'Check the code. The room may have closed.');
  }
  if (!room) return fail(410, 'This room has closed. Join again to keep playing.');
  const joining = op==='create'||op==='join';
  const result = playRoom(room, room.poses, {...data, code:room.code}, op, now, joining?randomUUID():data.token);
  if (!result.status && op==='create') rooms.set(room.code, room);
  if (op==='leave') prune(room,now);
  reply(result.body,result.status||200);
}

const server = http.createServer({ requestTimeout: 10000, headersTimeout: 10000 }, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  const path = req.url.split('?')[0];
  if ((req.method === 'GET' || req.method === 'HEAD') && (path === '/' || path === '/index.html')) {
    readFile(join(__dirname, 'index.html'), (err, file) => {
      if (err) return res.writeHead(404).end('Place index.html beside server.cjs.');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': file.length });
      res.end(req.method === 'HEAD' ? undefined : file);
    });
    return;
  }
  if ((req.method === 'GET' || req.method === 'HEAD') && (path === '/Animal-Rescue.zip' || path === '/Animal-Rescue-source.zip')) {
    const filename = path.slice(1);
    const archive = filename === 'Animal-Rescue.zip' ? join(__dirname, filename) : join(__dirname, '..', 'dist', filename);
    readFile(archive, (err, file) => {
      if (err) return res.writeHead(404).end('Archive unavailable');
      res.writeHead(200, { 'Content-Type': 'application/zip','Content-Disposition':'attachment; filename="' + filename + '"','Content-Length': file.length });
      res.end(req.method === 'HEAD' ? undefined : file);
    });
    return;
  }
  const route = /^\/rooms\/(create|join|poll|leave|send|claim|sky)$/.exec(path);
  const limit = 2048;
  if (!route || req.method !== 'POST') return res.writeHead(404).end();
  // Browser callers must originate on this host. No cross-origin preflights.
  const site = req.headers['sec-fetch-site'];
  if ((site && site !== 'same-origin') || req.headers['x-room-client'] !== '1' ||
      !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''))
    return res.writeHead(403).end();
  let size = 0;
  const chunks = [];
  req.on('data', chunk => {
    if (size > limit) return;
    size += chunk.length;
    if (size > limit) return res.writeHead(413).end();
    chunks.push(chunk);
  });
  req.on('end', () => {
    if (size > limit) return;
    let data;
    try { data = JSON.parse(Buffer.concat(chunks).toString()); }
    catch { return res.writeHead(400).end(); }
    handle(route[1], data, req.socket.remoteAddress, res).catch(()=>res.writeHead(500).end());
  });
});
const portIndex = process.argv.indexOf('--port');
const port = Number(portIndex > 0 ? process.argv[portIndex+1] : process.env.PORT || 3000);
server.listen(port, '0.0.0.0');
