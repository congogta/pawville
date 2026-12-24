// Sound: short and soft, made with Web Audio, and only after the player has touched something.
const Sound = (() => {
let ac, on = true;
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880];
function note(f, at, len, v, to, type = 'triangle') {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len * 0.8);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
}
const PLAY = {
  tap: () => note(520, 0, 0.06, 0.05),
  blow: () => note(240, 0, 0.16, 0.08, 520, 'sine'),
  land: () => note(210, 0, 0.09, 0.08, 150, 'sine'),
  bounce: () => note(330, 0, 0.06, 0.04, 260, 'sine'),
  // pops climb a cheerful scale, so bigger groups play a longer tune
  pop: n => { for (let i = 0; i < Math.min(n, 14); i++) { note(SCALE[i % 10] * (i > 9 ? 2 : 1), i * 0.055, 0.16, 0.08); note(700 + i * 30, i * 0.055, 0.04, 0.05, 1300, 'sine'); } },
  fall: n => { for (let i = 0; i < Math.min(n, 8); i++) note(SCALE[9 - i], 0.3 + i * 0.07, 0.14, 0.05); },
  bird: () => [[1300, 1750], [1500, 2000], [1300, 1750], [1650, 2100], [1900, 1500]].forEach(([a, b], i) => note(a, 0.15 + i * 0.12, 0.1, 0.05, b, 'sine')),
  gift: () => [523, 659, 784, 1047].forEach((f, i) => note(f, 0.25 + i * 0.09, 0.3, 0.07)),
  row: () => [196, 175].forEach((f, i) => note(f, i * 0.13, 0.2, 0.09)),
  lost: () => [392, 349, 330].forEach((f, i) => note(f, i * 0.18, 0.35, 0.07)),
  win: () => { [262, 330, 392, 523, 392, 523, 659, 784].forEach((f, i) => note(f, 0.2 + i * 0.13, 0.35, 0.08)); [262, 392, 523, 659].forEach(f => note(f, 1.3, 1.4, 0.06)); },
};
return {
  set: v => { on = v; },
  play(k, n) { if (!on) return; try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.(); PLAY[k](n); } catch { /* no sound here */ } },
};
})();
