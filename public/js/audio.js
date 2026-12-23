// Sound: a cheerful tune, animal voices and sound effects, all made with Web Audio (no files).
(function () {
let ac = null, master, musicBus, sfxBus, noiseBuf;
const st = { sound: true, music: true, night: false, fast: false };
function init() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return true; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
    master = ac.createGain(); master.connect(comp);
    musicBus = ac.createGain(); musicBus.connect(master); sfxBus = ac.createGain(); sfxBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    apply(); setInterval(schedule, 60);
  } catch (e) { ac = null; return false; }
  return true;
}
function apply() { if (!ac) return; master.gain.value = st.sound ? 0.9 : 0; musicBus.gain.value = st.music ? 0.5 : 0; }
function set(o) { Object.assign(st, o); apply(); }

// one note. o: { type, to (slide), v (volume), a (attack), bus, lp (low-pass) }
function tone(f, t, d, o) {
  o = o || {}; const g = ac.createGain(), os = ac.createOscillator(); os.type = o.type || 'triangle'; os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + d * (o.slide || 1));
  const v = o.v || 0.15, a = o.a || 0.006; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  let out = os; if (o.lp) { const fl = ac.createBiquadFilter(); fl.type = o.band ? 'bandpass' : 'lowpass'; fl.frequency.setValueAtTime(o.lp, t); if (o.lpTo) fl.frequency.exponentialRampToValueAtTime(o.lpTo, t + d); fl.Q.value = o.q || 1; os.connect(fl); out = fl; }
  out.connect(g); g.connect(o.bus || sfxBus); os.start(t); os.stop(t + d + 0.03);
}
function noise(t, d, o) { o = o || {}; const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noiseBuf; s.loop = true; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 2000, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + d); f.Q.value = o.q || 0.8; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.v || 0.1, t + (o.a || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(o.bus || sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.03); }
const arp = (t, fs, step, o) => fs.forEach((f, i) => tone(f, t + i * step, (o && o.d) || 0.22, o));

const FXS = {
  catch: t => { noise(t, 0.14, { f: 900, to: 3200, v: 0.12 }); arp(t + 0.05, [660, 880, 1320], 0.07, { v: 0.16 }); },
  coin: t => arp(t, [988, 1319], 0.07, { type: 'square', v: 0.05, d: 0.2 }), ding: t => tone(1568, t, 0.16, { type: 'sine', v: 0.07 }),
  pick: t => { tone(420, t, 0.09, { to: 820, v: 0.15 }); tone(980, t + 0.08, 0.13, { v: 0.1 }); }, scoop: t => { noise(t, 0.16, { f: 500, to: 1200, v: 0.14 }); tone(300, t, 0.15, { to: 180, v: 0.1 }); },
  quest: t => arp(t, [523, 659, 784, 1047], 0.09, { v: 0.15, d: 0.3 }), level: t => { arp(t, [523, 659, 784, 1047, 1319, 1568], 0.08, { v: 0.15, d: 0.4 }); arp(t + 0.5, [1047, 1319, 1568], 0, { v: 0.1, d: 0.8 }); },
  newpet: t => { arp(t, [784, 988, 1175, 1568], 0.1, { v: 0.15, d: 0.35 }); arp(t + 0.45, [784, 1175, 1568], 0, { v: 0.1, d: 0.9 }); for (let i = 0; i < 6; i++) tone(2093 + i * 210, t + 0.5 + i * 0.06, 0.2, { type: 'sine', v: 0.04 }); },
  jump: t => tone(260, t, 0.17, { to: 620, type: 'sine', v: 0.16 }), land: t => noise(t, 0.08, { f: 260, v: 0.14, type: 'lowpass' }), boing: t => { tone(170, t, 0.42, { to: 720, type: 'triangle', v: 0.24, slide: 0.5 }); tone(340, t + 0.03, 0.3, { to: 1200, type: 'sine', v: 0.08 }); },
  dash: t => noise(t, 0.28, { f: 700, to: 3800, v: 0.17, q: 1.4 }), toss: t => tone(500, t, 0.24, { to: 1100, type: 'sine', v: 0.1, slide: 0.6 }), pop: t => { noise(t, 0.05, { f: 1800, v: 0.26, type: 'highpass' }); tone(700, t, 0.08, { to: 200, v: 0.16 }); arp(t + 0.06, [1047, 1568], 0.05, { v: 0.08, d: 0.15 }); },
  splash: t => { noise(t, 0.22, { f: 1500, to: 500, v: 0.16 }); tone(500, t + 0.02, 0.1, { to: 900, type: 'sine', v: 0.06 }); }, gift: t => { noise(t, 0.12, { f: 3000, v: 0.08 }); arp(t + 0.05, [784, 1047, 1319, 1568], 0.06, { v: 0.13 }); },
  fanfare: t => { arp(t, [523, 523, 523, 698], 0.12, { type: 'square', v: 0.06, d: 0.18 }); arp(t + 0.48, [698, 880, 1047], 0, { type: 'square', v: 0.05, d: 0.55 }); arp(t, [262, 262, 262, 349], 0.12, { v: 0.14, d: 0.2 }); },
  beep: t => tone(523, t, 0.16, { type: 'square', v: 0.07 }), go: t => tone(1047, t, 0.5, { type: 'square', v: 0.08 }), bump: t => { tone(180, t, 0.2, { to: 70, v: 0.26 }); noise(t, 0.1, { f: 500, v: 0.14 }); }, boost: t => arp(t, [660, 990, 1320], 0.04, { type: 'square', v: 0.045, d: 0.12 }),
  thunder: t => { noise(t, 1.7, { f: 190, to: 50, v: 0.34, type: 'lowpass', a: 0.04 }); noise(t + 0.25, 1.2, { f: 120, to: 45, v: 0.24, type: 'lowpass', a: 0.1 }); }, bus: t => { tone(330, t, 0.2, { type: 'square', v: 0.07 }); tone(415, t, 0.2, { type: 'square', v: 0.07 }); tone(330, t + 0.26, 0.32, { type: 'square', v: 0.07 }); tone(415, t + 0.26, 0.32, { type: 'square', v: 0.07 }); },
  ring: t => { for (const d of [0, 0.42]) { tone(880, t + d, 0.2, { type: 'square', v: 0.055 }); tone(1175, t + d + 0.2, 0.2, { type: 'square', v: 0.055 }); } },
  sad: t => arp(t, [392, 349, 311], 0.15, { v: 0.12, d: 0.3 }), click: t => tone(700, t, 0.05, { v: 0.08 }), buy: t => { arp(t, [784, 988, 1319], 0.06, { type: 'square', v: 0.05, d: 0.16 }); noise(t + 0.18, 0.14, { f: 6000, v: 0.05 }); }, munch: t => { for (let i = 0; i < 3; i++) noise(t + i * 0.13, 0.07, { f: 1100 + i * 200, v: 0.16 }); }, bath: t => { for (let i = 0; i < 6; i++) tone(500 + Math.random() * 700, t + i * 0.07, 0.09, { to: 1500, type: 'sine', v: 0.07 }); },
};
const VOICES = {
  dog: t => { for (const d of [0, 0.19]) { tone(420, t + d, 0.13, { to: 190, type: 'sawtooth', v: 0.16, lp: 1300 }); noise(t + d, 0.07, { f: 800, v: 0.07 }); } },
  cat: t => { tone(560, t, 0.2, { to: 860, type: 'sawtooth', v: 0.09, lp: 1700, a: 0.04 }); tone(850, t + 0.17, 0.32, { to: 470, type: 'sawtooth', v: 0.09, lp: 1900, lpTo: 700, a: 0.03 }); },
  rabbit: t => { for (const d of [0, 0.14]) tone(150, t + d, 0.09, { to: 80, type: 'sine', v: 0.26 }); }, guineapig: t => { for (const d of [0, 0.22]) tone(900, t + d, 0.2, { to: 2100, type: 'triangle', v: 0.1 }); }, hamster: t => { for (const d of [0, 0.09, 0.18]) tone(1900, t + d, 0.07, { to: 2500, type: 'sine', v: 0.09 }); },
  ferret: t => { for (let i = 0; i < 4; i++) tone(480 + (i % 2) * 130, t + i * 0.09, 0.07, { type: 'square', v: 0.05, lp: 1600 }); }, bird: t => { for (const d of [0, 0.13, 0.22]) tone(2300, t + d, 0.09, { to: 3300, type: 'sine', v: 0.08 }); }, turtle: t => tone(230, t, 0.5, { to: 170, type: 'triangle', v: 0.15, a: 0.1 }),
  frog: t => { for (const d of [0, 0.2]) { tone(150, t + d, 0.07, { type: 'sawtooth', v: 0.14, lp: 800 }); tone(250, t + d + 0.07, 0.1, { type: 'sawtooth', v: 0.14, lp: 1000 }); } }, axolotl: t => { for (let i = 0; i < 4; i++) tone(300 + i * 90, t + i * 0.09, 0.1, { to: 760 + i * 60, type: 'sine', v: 0.12 }); }, penguin: t => { for (const d of [0, 0.2]) tone(330, t + d, 0.16, { to: 270, type: 'sawtooth', v: 0.12, lp: 900, band: 1, q: 3 }); },
  fox: t => { for (const d of [0, 0.15]) tone(800, t + d, 0.11, { to: 1350, type: 'triangle', v: 0.13 }); }, hedgehog: t => { for (let i = 0; i < 4; i++) noise(t + i * 0.1, 0.06, { f: 1400, v: 0.1 }); }, redpanda: t => tone(600, t, 0.3, { to: 900, type: 'triangle', v: 0.12, a: 0.05 }), capybara: t => { tone(260, t, 0.4, { to: 230, type: 'triangle', v: 0.14, a: 0.08 }); tone(390, t, 0.4, { to: 350, type: 'sine', v: 0.06, a: 0.08 }); }, crab: t => { for (let i = 0; i < 4; i++) tone(1500, t + i * 0.08, 0.03, { type: 'square', v: 0.07 }); },
  unicorn: t => { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, t + i * 0.07, 0.4, { type: 'sine', v: 0.09 })); },
};
function play(k) { if (!st.sound || !init()) return; try { (FXS[k] || FXS.click)(ac.currentTime + 0.005); } catch (e) {} }
function voice(sp) { if (!st.sound || !init()) return; try { (VOICES[sp] || VOICES.dog)(ac.currentTime + 0.01); } catch (e) {} }

// ---------- the tune ----------
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, hz = s => (s === '.' ? 0 : 440 * 2 ** ((N[s[0]] + (+s[1] + 1) * 12 - 69) / 12));
const tune = s => s.trim().split(/\s+/).map(hz);
const PA = tune('E5 . G5 . A5 G5 . E5  C5 . E5 . D5 C5 . A4  A4 . C5 . F5 E5 . C5  D5 . . B4 D5 . G5 .  E5 . G5 . A5 G5 . C6  B5 . A5 . G5 E5 . C5  F5 . A5 G5 . E5 D5 .  C5 . . G4 C5 . . .');
const PB = tune('A5 . A5 . C6 . A5 .  G5 . G5 . B5 . G5 .  E5 . G5 . B5 A5 G5 .  A5 . . E5 C5 . . .  F5 . A5 . C6 . A5 .  G5 . B5 . D6 . B5 .  C6 . G5 . E5 . G5 .  D5 . E5 . F5 . B4 .');
const CH = { C: ['C3', 'E4', 'G4'], Am: ['A2', 'E4', 'A4'], F: ['F2', 'F4', 'A4'], G: ['G2', 'D4', 'G4'], Em: ['E3', 'E4', 'B4'] };
const HA = ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'C'], HB = ['F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'G'], FORM = [[PA, HA], [PA, HA], [PB, HB], [PA, HA]];
let step = 0, next = 0;
function schedule() {
  if (!ac || ac.state !== 'running' || !st.sound || !st.music || document.hidden) { next = 0; return; }
  if (!next) next = ac.currentTime + 0.1;
  while (next < ac.currentTime + 0.22) { note(step, next); next += 60 / (st.fast ? 134 : st.night ? 84 : 110) / 2; step = (step + 1) % 256; }
}
function note(i, t) {
  const [mel, har] = FORM[Math.floor(i / 64)], s = i % 64, bar = Math.floor(s / 8), k = s % 8, ch = CH[har[bar]].map(hz), f = mel[s], B = { bus: musicBus };
  if (f) { if (st.night) { tone(f, t, 1.1, { ...B, type: 'sine', v: 0.13 }); tone(f * 2, t, 0.5, { ...B, type: 'sine', v: 0.035 }); } else { tone(f, t, 0.36, { ...B, type: 'triangle', v: 0.17 }); tone(f * 4, t, 0.09, { ...B, type: 'sine', v: 0.05 }); } }
  if (k === 0 || k === 5 || (st.fast && k === 3)) tone(ch[0], t, 0.42, { ...B, type: 'triangle', v: 0.24 }); if (k === 4) tone(ch[0] * 1.5, t, 0.3, { ...B, type: 'triangle', v: 0.17 });
  if (k % 4 === 2) for (const q of ch.slice(1)) tone(q, t, st.night ? 0.7 : 0.17, { ...B, type: st.night ? 'sine' : 'triangle', v: 0.06 });
  if (!st.night) { if (k % 2) noise(t, 0.045, { ...B, f: 7000, v: 0.022, type: 'highpass' }); if (k === 2 || k === 6) noise(t, 0.07, { ...B, f: 1900, v: 0.045 }); if (k === 0 || k === 4) tone(120, t, 0.12, { ...B, to: 50, type: 'sine', v: 0.26 }); }
}
window.SND = { init, set, play, voice, state: st };
})();

