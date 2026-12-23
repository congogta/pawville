let coop;
// Friends rooms need the game's own server. A page shown inside another site can't reach one.
const framed=(()=>{try{return self!==top}catch{return true}})(),online=location.protocol.startsWith('http')&&!framed;
// Shared towns and private rooms. The game keeps working alone when no server answers.
(() => {
  'use strict';
  const needServer = 'Playing together needs the Pawville server. You can still play alone.';
  const lost = 'Couldn’t reach the Pawville server. Check your connection and try again.';
  let current = null, pending = null, timer;
  const clean = value => typeof value === 'string'
    ? value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ').trim()
    : '';
  const auth = s => ({ code: s.code, token: s.token });
  // One open connection carries every action. Plain requests take over where it can't open.
  let sock = null, count = 0, retry = 0;
  const calls = new Map();
  function connect() {
    if (sock?.readyState === 1) return Promise.resolve();
    if (performance.now() < retry || typeof WebSocket !== 'function') return Promise.resolve();
    return new Promise(done => {
      let s;
      const quit = () => { clearTimeout(limit); if (sock === s) sock = null; for (const [n, c] of calls) if (c.s === s) { calls.delete(n); c.no(new Error(lost)); } done(); };
      const limit = setTimeout(() => { retry = performance.now() + 60000; s?.close(); done(); }, 4000);
      try { s = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'); } catch { clearTimeout(limit); return done(); }
      s.onopen = () => { clearTimeout(limit); sock = s; done(); };
      s.onerror = () => { retry = performance.now() + 5000; };
      s.onclose = quit;
      s.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } const c = calls.get(m.n); if (c) { calls.delete(m.n); c.yes(m); } };
    });
  }
  function viaSocket(op, data) {
    const s = sock, n = ++count;
    return new Promise((yes, no) => {
      calls.set(n, { s, yes, no }); s.send(JSON.stringify({ n, op, data }));
      setTimeout(() => { if (calls.delete(n)) no(new Error(lost)); }, 8000);
    });
  }
  async function request(op, data) {
    if (!/^https?:$/.test(location.protocol)) throw new Error(needServer);
    if (sock?.readyState === 1 && op !== 'leave') {
      const { status, body } = await viaSocket(op, data);
      if (status !== 200) throw Object.assign(new Error(body?.error || lost), { status });
      return body;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      let res, body;
      try {
        res = await fetch('/rooms/' + op, {
          method: 'POST', mode: 'same-origin', keepalive: op === 'leave',
          headers: { 'Content-Type': 'application/json', 'X-Room-Client': '1' },
          signal: controller.signal, body: JSON.stringify(data)
        });
      } catch { throw new Error(lost); }
      try { body = await res.json(); } catch { throw new Error(needServer); }
      if (!res.ok) throw Object.assign(new Error(body?.error || lost), { status: res.status });
      return body;
    } finally {
      clearTimeout(timeout);
    }
  }

  function disconnect(s, message) {
    if (s !== current) return;
    clearTimeout(timer);
    current = null;
    const wasPublic = !!coop.info?.public;
    coop.stop();
    api.onchange?.();
    if (wasPublic && message) api.ondrop?.(); else if (message) api.onerror?.(message);
  }
  function leave() {
    pending = null;
    if (!current) return;
    request('leave', auth(current)).catch(() => {});
    disconnect(current);
  }

  function schedule(s) {
    if (current !== s) return;
    clearTimeout(timer);
    timer = setTimeout(() => poll(s), document.hidden ? 6000 : s.errors ? 650*s.errors : s.members.length>1 ? 120 : 780);
  }
  async function poll(s) {
    if (s !== current || s.polling) return;
    s.polling = true;
    if (sock?.readyState !== 1) connect();
    let data;
    try {
      const pose=coop.pose(), stamp=JSON.stringify(pose), t=performance.now();
      const moving=stamp!==s.pose||t-s.lastPose>12000;
      data = await request('poll', { ...auth(s), last: s.last, ...(moving?{pose,seq:++s.seq}:{}) });
      if(current!==s)return;
      if(moving){s.pose=stamp;s.lastPose=t}
      coop.update(data.world,performance.now()-t);
      if (current !== s) return;
      if (!Array.isArray(data?.messages) || !Array.isArray(data?.members))
        return disconnect(s, needServer);
      s.errors = 0;
    } catch (err) {
      if (err.status === 410 || ++s.errors >= 3) disconnect(s, err.message);
      return;
    } finally {
      s.polling = false;
      schedule(s);
    }
    s.last = data.last;
    if (data.members.join(',') !== s.members.join(',')) {
      s.members = data.members;
      api.onchange?.();
    }
    for (const message of data.messages) {
      if (s !== current) break;
      api.onmessage?.(message);
    }
  }

  async function enter(op, name, code = '') {
    if (!/^https?:$/.test(location.protocol)) throw new Error(needServer);
    if (current) throw new Error('Leave your room first.');
    if (pending) throw new Error('Still connecting. Give it a moment.');
    name = clean(name);
    code = clean(code).toUpperCase().replace(/[\s-]/g, '');
    if (!/^\p{L}{1,12}$/u.test(name)) throw new Error('Pick a nickname with 1–12 letters.');
    if (op === 'join' && !/^[A-HJ-NP-Z2-9]{8}$/.test(code))
      throw new Error('Enter the 8-character code from your friend.');
    const ticket = pending = {};
    try {
      await connect();
      const t=performance.now();
      const s = await request(op, { name, code,pose:coop.pose(),weather:S.weather,auto:S.autoWeather });
      if (!s?.code || !s?.token || !Array.isArray(s.members)) throw new Error(needServer);
      if (pending !== ticket) {
        request('leave', auth(s)).catch(() => {});
        throw new Error('Chat canceled.');
      }
      if(!s.world){request('leave', auth(s)).catch(()=>{});throw new Error('Update the game server to play on a shared map.')}
      current = Object.assign(s, { errors: 0, polling: false, sent: 0,seq:0,lastPose:0 });
      coop.start(s.world,performance.now()-t);
      schedule(s);
      api.onchange?.();
      return s.code;
    } finally {
      if (pending === ticket) pending = null;
    }
  }

  function send(text, emote = '') {
    const s = current, now = Date.now();
    text = clean(text);
    emote = clean(emote);
    if (!s || now - s.sent < 250 || (!text && !emote) || text.length > 100 || emote.length > 24)
      return false;
    s.sent = now;
    request('send', { ...auth(s), text, emote }).catch(err => {
      if (s !== current) return;
      if (err.status === 410) disconnect(s, err.message);
      else api.onerror?.('Message didn’t send. ' + err.message);
    });
    return true;
  }
  const api = window.rooms = {
    create: name => enter('create', name),
    join: (code, name) => enter('join', name, code),
    town: name => enter('town', name),
    async video() {
      const s = current; if (!s) throw new Error('Join a room first.');
      const res = await fetch('/api/video', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(auth(s)) });
      const body = await res.json(); if (!res.ok) throw new Error(body.error || lost);
      return body.url;
    },
    send, leave,
    async action(op,payload){
      const s=current,start=performance.now();
      if(!s)throw Error('Your room closed.');
      try{
        const out=await request(op,{...payload,...auth(s)});
        if(current!==s)throw Error('Your room changed.');
        coop.update(out.world,performance.now()-start);
        return out
      }catch(e){if(e.status===410)disconnect(s,e.message);throw e}
    },
    get code() { return current?.code || ''; },
    get name() { return current?.name || ''; },
    get members() { return current ? current.members.slice() : []; },
    onmessage: null, onchange: null, onerror: null, ondrop: null
  };
  addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && current) poll(current);
  });
})();
