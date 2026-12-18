// Sound effects, synthesised with Web Audio so nothing needs downloading.
// Test mute: open with ?mute=1 and no sound plays in this tab, reloads included (?mute=0 turns it off).
// Sounds that would have played are listed in window.__mutedSounds, so a test can still check them.
const TEST_MUTE = (() => {
  try {
    const q = new URLSearchParams(location.search).get('mute');
    if (q === '1') sessionStorage.setItem('testMute', '1');
    if (q === '0') sessionStorage.removeItem('testMute');
    return sessionStorage.getItem('testMute') === '1';
  } catch { return false; }
})();
if (TEST_MUTE) { window.__mutedSounds = []; console.info('Test mute is on: no sound will play (?mute=0 to undo).'); }

let ac = null, out = null, muted = TEST_MUTE, noiseBuf = null;

export function setMuted(v) {
  muted = !!v || TEST_MUTE;
  if (out) out.gain.value = muted ? 0 : 0.55;
}

// Browsers (iOS especially) only allow audio after a tap, so this runs on the first touch/click.
export function unlock() {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    ac = new C();
    out = ac.createGain();
    out.gain.value = muted ? 0 : 0.55;
    const comp = ac.createDynamicsCompressor();
    out.connect(comp);
    comp.connect(ac.destination);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}

function tone(f, d, o = {}) {
  if (!ac || muted) return;
  const t = ac.currentTime + (o.at || 0);
  const osc = ac.createOscillator();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + d);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.vol ?? 0.2, t + (o.a || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  osc.connect(g); g.connect(out);
  osc.start(t); osc.stop(t + d + 0.03);
}

function noise(d, o = {}) {
  if (!ac || muted) return;
  noiseBuf ??= (() => {
    const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const ch = b.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    return b;
  })();
  const t = ac.currentTime + (o.at || 0);
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  const fl = ac.createBiquadFilter();
  fl.type = o.ft || 'lowpass';
  fl.frequency.setValueAtTime(o.f || 1000, t);
  if (o.fto) fl.frequency.exponentialRampToValueAtTime(o.fto, t + d);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.vol ?? 0.2, t + (o.a || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  src.connect(fl); fl.connect(g); g.connect(out);
  src.start(t, Math.random() * 0.4); src.stop(t + d + 0.03);
}

const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const bell = (f, at = 0, vol = 0.15, d = 0.9) => {
  tone(f, d, { at, vol });
  tone(f * 2.76, d * 0.5, { at, vol: vol * 0.3 });
  tone(f * 5.4, d * 0.25, { at, vol: vol * 0.12 });
};

export const sfx = {
  click: () => tone(900, 0.04, { type: 'square', vol: 0.035 }),
  spin: () => noise(0.35, { f: 400, fto: 2500, ft: 'bandpass', vol: 0.1 }),
  stop: () => { tone(120, 0.12, { to: 55, vol: 0.3 }); noise(0.05, { f: 2500, vol: 0.07 }); },
  antic: () => { for (let i = 0; i < 8; i++) tone(hz(60 + i * 2), 0.12, { at: i * 0.1, vol: 0.05, type: 'triangle' }); },
  tick: () => tone(1500 + Math.random() * 300, 0.03, { type: 'square', vol: 0.02 }),
  win: (lvl = 1) => {
    const seq = [72, 76, 79, 84, 88, 91];
    for (let i = 0; i < Math.min(seq.length, 2 + lvl); i++) tone(hz(seq[i]), 0.25, { at: i * 0.07, vol: 0.11, type: 'triangle' });
  },
  big: () => {
    const ch = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79, 84]];
    ch.forEach((c, i) => c.forEach((n) => tone(hz(n), i === 3 ? 1.3 : 0.3, { at: i * 0.22, vol: 0.06, type: 'sawtooth' })));
  },
  trigger: () => {
    tone(300, 0.6, { to: 1200, type: 'triangle', vol: 0.1 });
    [84, 88, 91, 96].forEach((n, i) => bell(hz(n), 0.35 + i * 0.1, 0.11));
  },
  land: (k = 0) => bell(hz(76 + Math.min(k, 16)), 0, 0.15, 0.7),
  respin: () => noise(0.5, { f: 600, fto: 1800, ft: 'bandpass', vol: 0.05 }),
  reset: () => { bell(hz(84), 0, 0.1); bell(hz(91), 0.09, 0.1); },
  coin: () => { tone(hz(88), 0.08, { vol: 0.08, type: 'square' }); tone(hz(93), 0.25, { at: 0.06, vol: 0.08, type: 'square' }); },
  jackpot: () => {
    [0, 4, 7, 12, 16, 19, 24, 19, 16, 12, 16, 24].forEach((n, i) => bell(hz(72 + n), i * 0.11, 0.12, 1.2));
  },
  wheel: () => tone(2200, 0.02, { type: 'square', vol: 0.04 }),
  stomp: () => { tone(70, 0.35, { to: 35, vol: 0.4 }); noise(0.3, { f: 300, vol: 0.22 }); },
  gem: () => { bell(hz(96), 0, 0.1); bell(hz(100), 0.05, 0.1); },
  boost: () => tone(500, 0.3, { to: 1500, type: 'sawtooth', vol: 0.05 }),
  lose: () => { [67, 63, 58].forEach((n, i) => tone(hz(n), 0.32, { at: i * 0.16, vol: 0.09, type: 'triangle' })); },
};

if (TEST_MUTE) for (const k of Object.keys(sfx)) { const f = sfx[k]; sfx[k] = (...a) => { window.__mutedSounds.push(k); return f(...a); }; }
